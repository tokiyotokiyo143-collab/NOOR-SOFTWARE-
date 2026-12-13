// v59 combined patch: the v58 page plus every fix and feature since.
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch59c.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');

// ---- patch58
h=(function(h){
const OLD=String.raw`children:[(0,ne.jsx)("strong",{children:"Cloud Sync Error:"})," ",fe||"Cloud sync blocked - check Firestore rules"]`;
const NEW=String.raw`children:[(0,ne.jsx)("strong",{children:"Cloud Sync Error: "}),(typeof fe==="string"&&fe.trim()?fe.trim():"Cloud sync blocked - check Firestore rules")+". Your bills and stock are still saved on this phone. Tap Retry; if it stays red, check the internet."]`;
const c=h.split(OLD).length-1;
if(c!==1) throw new Error('banner anchor count '+c);
h=h.split(OLD).join(NEW);
if(h.indexOf('still saved on this phone')<0) throw new Error('banner fix missing');
return h})(h);

// ---- patch59
h=(function(h){
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,60));
  return h.split(from).join(to);
}

// 1) placement: right after the Net Profit card, checked on every paint
h = rep(h, String.raw`  if(!host.parentNode){
    var shopCard=null, all=document.querySelectorAll('#root div');
    for(var ai=0;ai<all.length;ai++){
      if((all[ai].innerText||'').indexOf('Tap to record opening time')>=0){ shopCard=all[ai]; break }
    }
    var main=document.querySelector('#root main')||wrap;
    var node=shopCard;
    while(node&&node.parentElement&&node.parentElement!==main)node=node.parentElement;
    if(node&&node.parentElement===main){ main.insertBefore(host,node) }
    else if(wrap.firstChild){ wrap.insertBefore(host,wrap.firstChild) }
    else wrap.appendChild(host);
  }`,
String.raw`  var npCard=null, npLen=1e9, allDivs=document.querySelectorAll('#root div');
  for(var ai=0;ai<allDivs.length;ai++){
    var atx=allDivs[ai].innerText||'';
    if(atx.indexOf('Net Profit')>=0&&atx.length<npLen){ npCard=allDivs[ai]; npLen=atx.length }
  }
  while(npCard&&npCard.className&&String(npCard.className).indexOf('glass-card')<0&&npCard.parentElement&&npCard.parentElement.id!=='root'){npCard=npCard.parentElement}
  if(npCard&&npCard.parentElement){
    if(npCard.nextSibling!==host)npCard.parentElement.insertBefore(host,npCard.nextSibling);
  } else if(!host.parentNode){
    if(wrap.firstChild)wrap.insertBefore(host,wrap.firstChild); else wrap.appendChild(host);
    setTimeout(paintCard,700);
  }`, 1);

// 2) same card look as the other Home cards
h = rep(h, String.raw`host.innerHTML='<div class="glass-card" style="margin:12px 0;padding:12px 14px">'+
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">'+
      '<div style="font:900 12px/1 inherit;letter-spacing:.06em;text-transform:uppercase;color:var(--text-secondary,#aaa)">Website Orders</div>'+
      '<div style="font:800 11px/1 inherit;color:var(--accent,#FF1F8E)">'+(function(){var n=0;orders.forEach(function(o){if(String(o.status||'new')==='new')n++});return n+(n===1?' new order':' new orders')})()+'</div></div>'+
    '<div style="margin-top:6px">'+(rows||'<div style="font:600 12px/1.5 inherit;color:var(--text-muted,#8e929e);padding:6px 0">No website orders yet. New orders from your site will show here.</div>')+'</div></div>';`,
String.raw`host.innerHTML='<div class="glass-card" style="margin:12px 0;padding:16px">'+
    '<div style="font:700 11px/1.2 inherit;letter-spacing:.06em;text-transform:uppercase;color:var(--text-muted,#8e929e)">Website Orders</div>'+
    '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:10px;margin-top:6px">'+
      '<div style="font:900 22px/1.1 inherit;color:var(--text-primary,#fff)">'+(function(){var n=0;orders.forEach(function(o){if(String(o.status||'new')==='new')n++});return n})()+'</div>'+
      '<div style="font:700 11px/1.2 inherit;color:var(--text-muted,#8e929e);padding-bottom:2px">new orders</div></div>'+
    '<div style="margin-top:8px">'+(rows||'<div style="font:600 12px/1.5 inherit;color:var(--text-muted,#8e929e);padding:2px 0">No website orders yet. New orders from your site will show here.</div>')+'</div></div>';`, 1);
return h})(h);

// ---- patch60
h=(function(h){
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,60));
  return h.split(from).join(to);
}

// 1) expose the category list to the editor script
h = rep(h, String.raw`window.__anCatSet=function(nm,p,t){`,
String.raw`window.__anCatList=function(){
  try{
    if(!D.games)D.games={};
    var arr=D.games.categories;
    if(!Array.isArray(arr)||!arr.length){
      var seen={},seed=[];
      (D.items||[]).forEach(function(it){var c=String(it.category||'').trim();if(c&&!seen[c.toLowerCase()]){seen[c.toLowerCase()]=1;seed.push({name:c,photo:'',photoThumb:''})}});
      D.games.categories=arr=seed;
    }
    return arr;
  }catch(e){return []}
};
window.__anCatApply=function(arr){
  try{ D.games.categories=arr; paint(); }catch(e){}
};
window.__anCatSet=function(nm,p,t){`, 1);

// 2) drop the fixed six from the Games tab
const FIXED_START = String.raw`      card('Category photos',`;
const FIXED_END = String.raw`      card('Game settings',`;
const i = h.indexOf(FIXED_START);
const j = h.indexOf(FIXED_END, i);
if(i<0||j<0) throw new Error('fixed six block not found');
h = h.slice(0,i) + h.slice(j);

// 3) the editor card, at the end of the Shop tab
h = rep(h, String.raw`'<div id="w_list" style="margin-top:10px;max-height:280px;overflow:auto"></div>');`,
String.raw`'<div id="w_list" style="margin-top:10px;max-height:280px;overflow:auto"></div>')+
      card('Categories',
        '<div style="font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e)">Your own groups for the website. Add a name and a photo; drag the arrows to order them.</div>'+
        '<div id="w_cats"></div>');`, 1);

// 4) the editor script
const EDITOR = String.raw`<script>/* category editor (name + photo, his own list) */
(function(){
'use strict';
function esc(v){return String(v==null?'':v).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function list(){ return (window.__anCatList&&window.__anCatList())||[] }
function apply(a){ if(window.__anCatApply)window.__anCatApply(a) }
function box(){ return document.getElementById('w_cats') }
function render(){
  var host=box(); if(!host)return;
  var arr=list();
  var rows=arr.map(function(c,i){
    var ph=c.photo||c.photoThumb||'';
    return '<div style="display:flex;align-items:center;gap:8px;margin-top:8px">'+
      '<button type="button" data-catpick="'+i+'" style="width:44px;height:44px;flex:none;border-radius:12px;border:1px solid var(--border-subtle,#333);background:'+(ph?'url('+ph+') center/cover':'var(--bg-input,#111)')+';color:var(--accent,#FF1F8E);display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer">'+(ph?'':'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>')+'</button>'+
      '<input data-catname="'+i+'" value="'+esc(c.name||'')+'" placeholder="Category name" style="flex:1;min-width:0;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:10px 12px;font:700 13px/1.2 inherit">'+
      '<button type="button" data-catup="'+i+'" style="width:34px;height:34px;flex:none;border-radius:10px;border:1px solid var(--border-subtle,#333);background:transparent;color:var(--text-secondary,#aaa);font:800 14px/1 inherit;cursor:pointer">\u2191</button>'+
      '<button type="button" data-catdown="'+i+'" style="width:34px;height:34px;flex:none;border-radius:10px;border:1px solid var(--border-subtle,#333);background:transparent;color:var(--text-secondary,#aaa);font:800 14px/1 inherit;cursor:pointer">\u2193</button>'+
      '<button type="button" data-catdel="'+i+'" style="width:34px;height:34px;flex:none;border-radius:10px;border:1px solid #ef4444;background:transparent;color:#ef4444;font:800 14px/1 inherit;cursor:pointer">\u00D7</button>'+
    '</div>';
  }).join('');
  host.innerHTML=(rows||'<div style="font:600 12px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:8px">No categories yet.</div>')+
    '<div style="display:flex;gap:8px;margin-top:12px">'+
      '<input id="w_newcat" placeholder="New category name" style="flex:1;min-width:0;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:10px 12px;font:700 13px/1.2 inherit">'+
      '<button type="button" id="w_catadd" style="min-height:44px;padding:0 16px;border-radius:12px;border:0;background:#FF1F8E;color:#fff;font:800 13px/1 inherit;cursor:pointer">Add</button>'+
    '</div>';
  var add=document.getElementById('w_catadd');
  if(add)add.onclick=function(){
    var inp=document.getElementById('w_newcat');
    var nm=String((inp&&inp.value)||'').trim();
    if(!nm)return;
    var arr=list().slice();
    arr.push({name:nm,photo:'',photoThumb:''});
    apply(arr); render();
  };
  host.querySelectorAll('[data-catname]').forEach(function(el){
    el.onchange=function(){
      var arr=list().slice(), i=+el.getAttribute('data-catname');
      if(!arr[i])return; arr[i]=Object.assign({},arr[i],{name:String(el.value||'').trim()||arr[i].name});
      apply(arr); render();
    };
  });
  host.querySelectorAll('[data-catup]').forEach(function(b){
    b.onclick=function(){var arr=list().slice(),i=+b.getAttribute('data-catup');if(i>0){var t=arr[i-1];arr[i-1]=arr[i];arr[i]=t;apply(arr);render()}};
  });
  host.querySelectorAll('[data-catdown]').forEach(function(b){
    b.onclick=function(){var arr=list().slice(),i=+b.getAttribute('data-catdown');if(i<arr.length-1){var t=arr[i+1];arr[i+1]=arr[i];arr[i]=t;apply(arr);render()}};
  });
  host.querySelectorAll('[data-catdel]').forEach(function(b){
    b.onclick=function(){var arr=list().slice(),i=+b.getAttribute('data-catdel');arr.splice(i,1);apply(arr);render()};
  });
}
setInterval(function(){ var host=box(); if(host&&!host.getAttribute('data-built')){ host.setAttribute('data-built','1'); render() } if(host&&host.getAttribute('data-built')==='1'&&!host.querySelector('[data-catname]')&&!host.querySelector('#w_newcat'))render() },900);
window.__anCatRender=render;
})();</script>`;

const CLOSE=String.raw`</body>`;
const c=h.split(CLOSE).length-1;
if(c!==1) throw new Error('body close count '+c);
h=h.split(CLOSE).join(EDITOR+'\n'+CLOSE);

if(h.indexOf('w_cats')<0) throw new Error('editor missing');
if(h.indexOf('Category photos')>=0) throw new Error('fixed six still present');
return h})(h);

// ---- patch61
h=(function(h){
const OLD=String.raw`logo:S(s.logoDataUrl||''), bannerImage:S(w.bannerImage||''), upiId:S(s.upiId||''),`;
const NEW=String.raw`logo:S(s.logoDataUrl||''), bannerImage:S(w.bannerImage||''), upiId:S(s.upiId||''), upiQr:S(s.upiQr||''),`;
const c=h.split(OLD).length-1;
if(c!==1) throw new Error('publish anchor count '+c);
h=h.split(OLD).join(NEW);
if(h.indexOf('upiQr:S(')<0) throw new Error('upiQr not published');
return h})(h);

// ---- patch62
h=(function(h){
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,60));
  return h.split(from).join(to);
}

// remember which shop key we asked for
h = rep(h, String.raw`var host=null, rows=[], st='loading', errText='', wonOnly=false;`,
           String.raw`var host=null, rows=[], st='loading', errText='', wonOnly=false, lastShop='';`, 1);

// force a fresh token, and say exactly what failed
h = rep(h, String.raw`  var shop=keyOf(u.email);
  Promise.resolve(u.getIdToken()).then(function(tok){
    return fetch(BASE+'publicShops/'+shop+'/plays?pageSize=300',{headers:{'Authorization':'Bearer '+tok}});
  }).then(function(r){
    if(!r.ok)throw new Error('status '+r.status);
    return r.json();
  }).then(function(j){`,
String.raw`  var shop=keyOf(u.email);
  lastShop=shop;
  Promise.resolve(u.getIdToken(true)).then(function(tok){
    return fetch(BASE+'publicShops/'+shop+'/plays?pageSize=300',{headers:{'Authorization':'Bearer '+tok}});
  }).then(function(r){
    if(!r.ok)throw new Error('HTTP '+r.status+' on publicShops/'+shop+'/plays');
    return r.json();
  }).then(function(j){`, 1);

// the error text already carries the reason; make sure it is shown in full
h = rep(h, String.raw`    st='error';errText='Could not load plays'+(e&&e.message?' ('+e.message+')':'')+'.';paint();`,
String.raw`    st='error';errText='Could not load plays: '+(e&&e.message?e.message:'unknown error')+'.';paint();`, 1);

// empty state names the shop key so an empty read is never mistaken for a failure
h = rep(h, String.raw`      '<div style="font:600 12px/1.5 inherit;color:var(--text-muted,#8b8b99);margin-top:6px">When a customer finishes the game on your website, their name, phone and score appear here.</div></div>';`,
String.raw`      '<div style="font:600 12px/1.5 inherit;color:var(--text-muted,#8b8b99);margin-top:6px">Read OK from publicShops/'+esc(lastShop)+'/plays, and it came back empty. When a customer finishes the game on your website, their name, phone and score appear here.</div></div>';`, 1);
return h})(h);

// ---- patch63
h=(function(h){
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,60));
  return h.split(from).join(to);
}

// helper, defined just before the sync module
h = rep(h, String.raw`function dte(t,e,r,a,n,i,o){`,
String.raw`function anSyncWhy(raw){
  try{
    var fb=window.__anOh&&window.__anOh();
    var u=fb&&fb.auth&&fb.auth.currentUser;
    if(!u)return 'You are signed out. Sign in again to load and save your shop.';
    if(u.getIdToken){ try{ Promise.resolve(u.getIdToken(true)).catch(function(){}) }catch(e){} }
    if(/permission|insufficient/i.test(String(raw||'')))return 'This phone is signed in but the server refused the request. Tap Retry; if it stays red, sign out and sign in again with the same email.';
    return String(raw||'Sync failed. Tap Retry.');
  }catch(e){ return 'Sync failed. Tap Retry.' }
}
function dte(t,e,r,a,n,i,o){`, 1);

h = rep(h, String.raw`p=y=>{d.add(y),i.onSyncStatusChange?.("error","Cloud sync blocked - check Firestore rules")}`,
String.raw`p=y=>{d.add(y),i.onSyncStatusChange?.("error",anSyncWhy("permission-denied"))}`, 1);

h = rep(h, String.raw`m=(y,b)=>{if(d.delete(y),d.size>0){i.onSyncStatusChange?.("error","Cloud sync blocked - check Firestore rules");return}`,
String.raw`m=(y,b)=>{if(d.delete(y),d.size>0){i.onSyncStatusChange?.("error",anSyncWhy("permission-denied"));return}`, 1);

h = rep(h, String.raw`Vn("error",`+"`onSnapshot.${y}`"+String.raw`,"Cloud sync blocked - check Firestore rules",B),p(y);return}`,
String.raw`Vn("error",`+"`onSnapshot.${y}`"+String.raw`,anSyncWhy(B),B),p(y);return}`, 1);

if(h.indexOf('anSyncWhy')<0) throw new Error('helper missing');
return h})(h);

// ---- patch64
h=(function(h){
const OLD=String.raw`function questionsCard(){
  var list=gamesQ().map(function(q,i){`;
const NEW=String.raw`function questionsCard(){
  var pool=gamesQ().length;
  var poolNote='<div style="margin-top:4px;font:800 12px/1.45 inherit;color:var(--text-secondary,#aaa)">Pool: '+pool+' question'+(pool===1?'':'s')+' - '+pool+' player'+(pool===1?'':'s')+' can play, no question repeats.</div>';
  var list=gamesQ().map(function(q,i){`;
const c=h.split(OLD).length-1;
if(c!==1) throw new Error('questions card anchor '+c);
h=h.split(OLD).join(NEW);
// show the pool note under the existing one-question-per-player line
const L2=String.raw`<div style="font:400 11px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:6px">Each player gets one question. The answer you type here is what the site checks against.</div>'+`;
const c2=h.split(L2).length-1;
if(c2!==1) throw new Error('pool note anchor '+c2);
h=h.split(L2).join(L2+'\n    poolNote+');
return h})(h);

// ---- patch65
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
// 1. remove the standalone module tile
rep(',...(me?[{id:"__gamehistory",label:"Game History",icon:lw}]:[])','','module tile');
// 2. Game History row at the top of the Games screen
rep(
"    var g=D.games;\n    body+=\n      card('Game settings',",
"    var g=D.games;\n    body+=\n      '<button type=\"button\" id=\"g_gh\" style=\"width:100%;margin-top:14px;padding:14px;border-radius:16px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left\">'+\n        '<span><span style=\"display:block;font:900 12px/1 inherit;letter-spacing:.06em;text-transform:uppercase;color:var(--text-secondary,#aaa)\">Game History</span>'+\n        '<span style=\"display:block;font:400 11px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:6px\">Players, winners and scores from the website</span></span>'+\n        '<span style=\"font:900 20px/1 inherit;color:#FF1F8E\">\\u203a</span></button>'+\n      card('Game settings',",
'games history row');
// 3. wire the row
rep(
"function wire(){\n  var c=document.getElementById('w_close'); if(c)c.addEventListener('click',close);",
"function wire(){\n  var c=document.getElementById('w_close'); if(c)c.addEventListener('click',close);\n  var ghb=document.getElementById('g_gh');\n  if(ghb)ghb.addEventListener('click',function(){ grab(); var cc=document.getElementById('w_close'); if(cc)cc.click(); setTimeout(function(){ if(window.__anGH)window.__anGH.open(null); },120); });",
'wire');
return h})(h);

// ---- patch66
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
rep(
"      var seen={},seed=[];\n      (D.items||[]).forEach(function(it){var c=String(it.category||'').trim();if(c&&!seen[c.toLowerCase()]){seen[c.toLowerCase()]=1;seed.push({name:c,photo:'',photoThumb:''})}});\n      D.games.categories=arr=seed;",
"      var seen={},seed=[];\n      function addCat(raw){var c=String(raw==null?'':(raw&&raw.name!=null?raw.name:raw)).trim();if(!c)return;var k=c.toLowerCase();if(seen[k])return;seen[k]=1;seed.push({name:c,photo:'',photoThumb:''})}\n      (D.categories||[]).forEach(addCat);\n      (D.items||[]).forEach(function(it){addCat(it&&it.category)});\n      D.games.categories=arr=seed;",
'seed');
return h})(h);

// ---- patch67
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
rep(
"function atHome(){return (document.body.innerText||'').indexOf('Quick Actions')>=0}\nfunction goHome(){\n  var b=document.querySelectorAll('button,a'),i;\n  for(i=0;i<b.length;i++){if(/^(home|dashboard)$/i.test(txt(b[i]))){b[i].click();return true}}\n  return false;\n}",
"function atHome(){\n  var t=document.body.innerText||'';\n  return t.indexOf('Quick Workspace')>=0||t.indexOf('Quick Actions')>=0||t.indexOf('Today\\u2019s Net Profit')>=0||t.indexOf(\"Today's Net Profit\")>=0;\n}\nfunction goHome(){\n  var b=document.querySelectorAll('button,a'),i;\n  for(i=0;i<b.length;i++){\n    if(!b[i].offsetParent){continue}\n    var al=b[i].getAttribute('aria-label')||'';\n    if(/^(home|dashboard)\\b/i.test(al)||/^(home|dashboard)$/i.test(txt(b[i]))){b[i].click();return true}\n  }\n  return false;\n}",
'atHome/goHome');
rep(
"function arm(){if(armed)return;armed=true;try{history.pushState({an:'guard'},'')}catch(e){}}",
"function arm(){try{history.pushState({an:'guard'},'')}catch(e){}}",
'arm');
rep(
"window.addEventListener('popstate',function(){\n  var ov=topOverlay();\n  if(ov){leave(ov);arm();return}\n  if(!atHome()){if(goHome()){arm();return}}\n});",
"window.addEventListener('popstate',function(){\n  setTimeout(arm,60);\n  var tries=0;\n  function fix(){\n    var ov=topOverlay();\n    if(ov){leave(ov)}\n    if(!atHome()){goHome()}\n    tries++;\n    if(tries<4&&!atHome()){setTimeout(fix,220)}\n  }\n  fix();\n});",
'popstate');
return h})(h);

// ---- patch68
h=(function(h){
const A='"flex items-center gap-2 overflow-x-auto pb-0.5"';
const c=h.split(A).length-1;
if(c!==1) throw new Error('filter row anchor count '+c);
h=h.split(A).join('"flex flex-wrap items-center gap-2 pb-0.5"');
return h})(h);

// ---- patch69
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
// 1. the Home card is called "Website Order"
rep('letter-spacing:.06em;text-transform:uppercase;color:var(--text-muted,#8e929e)">Website Orders</div>',
    'letter-spacing:.06em;text-transform:uppercase;color:var(--text-muted,#8e929e)">Website Order</div>',
    'card title');
// 2. tapping the card (not a row) opens the full list
rep("host.querySelectorAll('[data-oid]').forEach(function(b){ b.addEventListener('click',function(){ openOrder(b.getAttribute('data-oid')) }) });",
"host.querySelectorAll('[data-oid]').forEach(function(b){ b.addEventListener('click',function(e){ e.stopPropagation(); openOrder(b.getAttribute('data-oid')) }) });\n  host.style.cursor='pointer';\n  host.onclick=function(e){ if(e.target&&e.target.closest&&e.target.closest('[data-oid]'))return; openList() };",
'card tap');
// 3. billed orders stay in the list (only cancelled leaves)
rep("}).filter(function(o){return o.status!=='billed'&&o.status!=='cancelled'});",
    "}).filter(function(o){return o.status!=='cancelled'});",'poll filter');
rep("    orders=orders.filter(function(o){return o.id!==id});\n    paintCard();",
    "    orders=orders.map(function(o){ return o.id===id?Object.assign({},o,{status:'billed'}):o });\n    paintCard();",'mark billed');
rep("  orders=orders.filter(function(x){return x.status!=='cancelled'&&x.status!=='billed'});",
    "  orders=orders.filter(function(x){return x.status!=='cancelled'});",'status filter');
// 4. Confirm makes the bill, then reopens the order for the delivery promise and the WhatsApp send
rep("    b.onclick=function(){ setOrderStatus(o,b.getAttribute('data-ost'),0,host2) };",
"    b.onclick=function(){\n      var ns=b.getAttribute('data-ost');\n      if(ns==='confirmed'){\n        bill(o,null);\n        setOrderStatus(o,'confirmed',0,host2);\n        setTimeout(function(){ openOrder(o.id) },700);\n        return;\n      }\n      setOrderStatus(o,ns,0,host2);\n    };",'confirm handler');
// 5. no separate bill button any more - Confirm is the bill
rep("    '<button type=\"button\" id=\"anOrderBill\" class=\"accent-btn\" style=\"width:100%;min-height:52px;border-radius:14px;border:0;margin-top:14px;font:900 15px/1 inherit\">Bill it and send on WhatsApp</button>'+","",'bill button');
rep("  document.getElementById('anOrderBill').onclick=function(){ bill(o,host2) };\n","",'bill click');
// 6. the full Website Orders screen
rep("window.__anOrders={poll:poll,list:function(){return orders}};",
"window.__anOrders={poll:poll,list:function(){return orders},openList:openList,openOrder:openOrder};\nfunction openList(){\n  var old=document.getElementById('anOrdersList'); if(old)old.remove();\n  var host3=document.createElement('div'); host3.id='anOrdersList';\n  host3.style.cssText='position:fixed;inset:0;z-index:2147483500;background:var(--bg-app,#08080b);overflow-y:auto;-webkit-overflow-scrolling:touch';\n  function draw(){\n    var rows=orders.map(function(o){\n      var n=(o.lines||[]).length;\n      return '<button type=\"button\" data-loid=\"'+esc(o.id)+'\" style=\"width:100%;display:flex;align-items:center;gap:10px;text-align:left;background:var(--bg-input,#111);border:1px solid var(--border-subtle,#333);border-radius:14px;padding:12px;margin-top:8px;cursor:pointer\">'+\n        '<span style=\"flex:1;min-width:0\"><span style=\"display:block;font:800 13px/1.3 inherit;color:var(--text-primary,#fff)\">'+esc(o.name||'Customer')+'</span>'+\n        '<span style=\"display:block;font:400 11px/1.35 inherit;color:var(--text-muted,#8e929e);margin-top:2px\">'+esc(o.phone||'no phone')+' \\u00B7 '+n+' item'+(n===1?'':'s')+' \\u00B7 '+statusLabel(o)+'</span></span>'+\n        '<span style=\"font:900 13px/1 inherit;color:var(--accent,#FF1F8E)\">'+inr(o.total)+'</span></button>';\n    }).join('');\n    host3.innerHTML='<div style=\"padding:16px 16px calc(20px + env(safe-area-inset-bottom))\">'+\n      '<div style=\"display:flex;align-items:center;gap:10px\">'+\n        '<button type=\"button\" id=\"anOLBack\" aria-label=\"Back\" style=\"width:40px;height:40px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);font:900 16px/1 inherit;cursor:pointer\">\\u2190</button>'+\n        '<div style=\"flex:1\"><div style=\"font:900 18px/1.15 inherit;color:var(--text-primary,#fff)\">Website Orders</div>'+\n        '<div style=\"font:400 12px/1.3 inherit;color:var(--text-muted,#8e929e);margin-top:2px\">Orders placed on your website</div></div></div>'+\n      '<div style=\"margin-top:14px\">'+(rows||'<div style=\"font:600 12px/1.5 inherit;color:var(--text-muted,#8e929e);padding:10px 0\">No website orders yet. New orders from your site will show here.</div>')+'</div></div>';\n    document.getElementById('anOLBack').onclick=function(){ host3.remove() };\n    host3.querySelectorAll('[data-loid]').forEach(function(b){ b.onclick=function(){ openOrder(b.getAttribute('data-loid')) } });\n  }\n  document.body.appendChild(host3);\n  draw();\n  poll().then(draw);\n  setTimeout(draw,1200);\n}\nfunction openListOnce(){}",'openList');
// 7. Website Orders as its own menu option
rep('...(me?[{id:"__games",label:"Games",icon:lw}]:[])]',
    '...(me?[{id:"__games",label:"Games",icon:lw}]:[]),...(me?[{id:"__weborders",label:"Website Orders",icon:lw}]:[])]','menu tile');
rep('if(U==="__games"){et(!1),window.__anGames&&window.__anGames.open(t);return}',
    'if(U==="__games"){et(!1),window.__anGames&&window.__anGames.open(t);return}if(U==="__weborders"){et(!1),window.__anOrders&&window.__anOrders.openList&&window.__anOrders.openList();return}','menu route');
return h})(h);

// ---- patch70
h=(function(h){
const A='</body>';
if(h.split(A).length-1!==1) throw new Error('body anchor');
const SCRIPT=String.raw`<script>/* Website Orders row inside Settings */
(function(){
'use strict';
function paint(){
  var h2=null, all=document.querySelectorAll('h2'), i;
  for(i=0;i<all.length;i++){ if(/^Settings & Safety/.test(all[i].innerText||'')){ h2=all[i]; break } }
  var card=document.getElementById('anWoSet');
  if(!h2){ if(card&&card.parentNode)card.parentNode.removeChild(card); return }
  var after=h2.closest('.space-y-4>*')||h2.parentElement;
  if(!after||!after.parentNode)return;
  if(!card){ card=document.createElement('div'); card.id='anWoSet' }
  if(card.previousElementSibling!==after) after.parentNode.insertBefore(card,after.nextSibling);
  if(card.getAttribute('data-h')==='1')return;
  card.setAttribute('data-h','1');
  card.innerHTML='<div class="glass-card" style="padding:0;overflow:hidden">'+
    '<button type="button" id="anWoOpen" style="width:100%;display:flex;align-items:center;gap:12px;text-align:left;background:transparent;border:0;padding:16px;cursor:pointer">'+
      '<span style="flex:1"><span style="display:block;font:900 13px/1.2 inherit;color:var(--text-primary,#fff)">Website Orders</span>'+
      '<span style="display:block;font:400 11px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:3px">Orders placed on your website - confirm, set delivery, bill and message the customer</span></span>'+
      '<span style="font:900 20px/1 inherit;color:#FF1F8E">\u203a</span></button></div>';
  var b=document.getElementById('anWoOpen');
  if(b)b.onclick=function(){ if(window.__anOrders&&window.__anOrders.openList)window.__anOrders.openList() };
}
setInterval(paint,1500);
if(document.readyState==='complete')setTimeout(paint,1500); else window.addEventListener('load',function(){setTimeout(paint,1500)});
})();
</script>`;
h=h.split(A).join(SCRIPT+A);
return h})(h);

// ---- patch71
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
// 1. no automatic WhatsApp share when a website order is billed
rep("  if(window.__noorSend){ try{ window.__noorSend(inv,st.settings) }catch(e){} }\n","",'auto share');
// 2. the bill is recorded on the order without changing its status
rep("async function markBilled(id){\n  try{\n    var t=await tok(); if(!t)return;\n    await fetch(BASE+'publicShops/'+shopKey+'/orders/'+id+'?updateMask.fieldPaths=status',{\n      method:'PATCH',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},\n      body:JSON.stringify({fields:{status:{stringValue:'billed'}}})\n    });\n    orders=orders.map(function(o){ return o.id===id?Object.assign({},o,{status:'billed'}):o });\n    paintCard();\n  }catch(e){}\n}",
"function markBilled(id){\n  orders=orders.map(function(o){ return o.id===id?Object.assign({},o,{billed:true}):o });\n  paintCard();\n}",'markBilled');
// 3. status changes land on the order object the list shows
rep("  o.status=status;\n  if(days){ o.deliveryDays=days; o.deliveryDate=fields.deliveryDate.stringValue }\n",
"  o.status=status;\n  if(days){ o.deliveryDays=days; o.deliveryDate=fields.deliveryDate.stringValue }\n  orders=orders.map(function(x){ return x.id===o.id?Object.assign({},x,{status:o.status,deliveryDays:o.deliveryDays,deliveryDate:o.deliveryDate,billed:x.billed}):x });\n",'status sync');
return h})(h);

// ---- patch72
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
rep("function markBilled(id){\n  orders=orders.map(function(o){ return o.id===id?Object.assign({},o,{billed:true}):o });\n  paintCard();\n}",
"function markBilled(id,billNo){\n  orders=orders.map(function(o){ return o.id===id?Object.assign({},o,{billed:true,billNo:billNo||o.billNo||''}):o });\n  paintCard();\n}",'markBilled');
rep("  markBilled(o.id);","  markBilled(o.id,inv.invoiceNumber);",'markBilled call');
rep("  var d=o.deliveryDate?'\\n\\u0b9f\\u0bc6\\u0bb2\\u0bbf\\u0bb5\\u0bb0\\u0bbf: '+o.deliveryDate",
"  var bl=o.billNo?'\\nBill: '+o.billNo:'';\n  var d=o.deliveryDate?'\\n\\u0b9f\\u0bc6\\u0bb2\\u0bbf\\u0bb5\\u0bb0\\u0bbf: '+o.deliveryDate",'wa text');
rep("'\\u0bae\\u0bca\\u0ba4\\u0bcd\\u0ba4\\u0bae\\u0bcd: \\u20B9'+(Math.round(+o.total||0).toLocaleString('en-IN'))+d+'\\n'+",
"'\\u0bae\\u0bca\\u0ba4\\u0bcd\\u0ba4\\u0bae\\u0bcd: \\u20B9'+(Math.round(+o.total||0).toLocaleString('en-IN'))+bl+d+'\\n'+",'wa text 2');
return h})(h);

// ---- patch73
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
rep("  document.body.appendChild(host3);\n  draw();\n  poll().then(draw);\n  setTimeout(draw,1200);",
"  document.body.appendChild(host3);\n  window.__anListDraw=draw;\n  draw();\n  poll().then(draw);\n  setTimeout(draw,1200);",'draw hook');
rep("function markBilled(id,billNo){\n  orders=orders.map(function(o){ return o.id===id?Object.assign({},o,{billed:true,billNo:billNo||o.billNo||''}):o });\n  paintCard();\n}",
"function markBilled(id,billNo){\n  orders=orders.map(function(o){ return o.id===id?Object.assign({},o,{billed:true,billNo:billNo||o.billNo||''}):o });\n  paintCard();\n  if(window.__anListDraw&&document.getElementById('anOrdersList'))window.__anListDraw();\n}",'markBilled redraw');
rep("  orders=orders.map(function(x){ return x.id===o.id?Object.assign({},x,{status:o.status,deliveryDays:o.deliveryDays,deliveryDate:o.deliveryDate,billed:x.billed}):x });\n",
"  orders=orders.map(function(x){ return x.id===o.id?Object.assign({},x,{status:o.status,deliveryDays:o.deliveryDays,deliveryDate:o.deliveryDate,billed:x.billed}):x });\n  if(window.__anListDraw&&document.getElementById('anOrdersList'))window.__anListDraw();\n",'status redraw');
return h})(h);

// ---- patch74
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
// Game History: plays
rep("return fetch(BASE+'publicShops/'+shop+'/plays?pageSize=300',{headers:{'Authorization':'Bearer '+tok}});",
"return fetch(BASE+':runQuery',{method:'POST',headers:{'Authorization':'Bearer '+tok,'Content-Type':'application/json'},body:JSON.stringify({structuredQuery:{from:[{collectionId:'plays'}],limit:300},parent:'projects/'+FB_P+'/databases/'+FB_DB+'/documents/publicShops/'+shop})});",'plays fetch');
rep("    var docs=(j&&j.documents)||[];",
"    var docs=(Array.isArray(j)?j:[]).map(function(x){return x&&x.document}).filter(Boolean);",'plays docs');
// Website Orders: orders
rep("    var r=await fetch(BASE+'publicShops/'+shopKey+'/orders?pageSize=25',{headers:{Authorization:'Bearer '+t}});",
"    var r=await fetch(BASE+':runQuery',{method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({structuredQuery:{from:[{collectionId:'orders'}],limit:25},parent:'projects/'+P+'/databases/'+DB+'/documents/publicShops/'+shopKey})});",'orders fetch');
rep("    var list=(j.documents||[]).map(function(d){",
"    var list=(Array.isArray(j)?j:[]).map(function(x){return x&&x.document}).filter(Boolean).map(function(d){",'orders docs');
return h})(h);

// ---- patch75
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
rep("{structuredQuery:{from:[{collectionId:'plays'}],limit:300}",
    "{structuredQuery:{from:[{collectionId:'plays',allDescendants:true}],limit:300}",'plays query');
rep("{structuredQuery:{from:[{collectionId:'orders'}],limit:25}",
    "{structuredQuery:{from:[{collectionId:'orders',allDescendants:true}],limit:25}",'orders query');
return h})(h);

// ---- patch76
h=(function(h){
const A="((g.categories||[]).filter(function(c){return c&&c.name&&(c.photo||c.photoThumb)}))";
const c=h.split(A).length-1;
if(c!==1) throw new Error('publish filter anchor '+c);
const B="((g.categories||[]).filter(function(c){var n=c&&c.name!=null?String(c.name).trim():'';return n&&!/^[0-9]+$/.test(n)&&(c.photo||c.photoThumb)}).map(function(c){return {name:String(c.name).trim(),photo:c.photo||'',photoThumb:c.photoThumb||''}}))";
h=h.split(A).join(B);
return h})(h);

// ---- patch77
h=(function(h){
const A="host.innerHTML='<div class=\"glass-card\" style=\"margin:12px 0;padding:16px\">'+\n    '<div style=\"font:700 11px/1.2 inherit;letter-spacing:.06em;text-transform:uppercase;color:var(--text-muted,#8e929e)\">Website Order</div>'+\n    '<div style=\"display:flex;align-items:flex-end;justify-content:space-between;gap:10px;margin-top:6px\">'+\n      '<div style=\"font:900 22px/1.1 inherit;color:var(--text-primary,#fff)\">'+(function(){var n=0;orders.forEach(function(o){if(String(o.status||'new')==='new')n++});return n})()+'</div>'+\n      '<div style=\"font:700 11px/1.2 inherit;color:var(--text-muted,#8e929e);padding-bottom:2px\">new orders</div></div>'+\n    '<div style=\"margin-top:8px\">'+(rows||'<div style=\"font:600 12px/1.5 inherit;color:var(--text-muted,#8e929e);padding:2px 0\">No website orders yet. New orders from your site will show here.</div>')+'</div></div>';";
const B="var __nw=0,__sum=0;orders.forEach(function(o){if(String(o.status||'new')==='new'){__nw++;__sum+=Number(o.total)||0}});\n  host.innerHTML='<div class=\"glass-card\" style=\"margin:12px 0;padding:16px\">'+\n    '<div style=\"display:flex;align-items:center;justify-content:space-between;gap:8px\">'+\n      '<div style=\"font:700 13px/1.2 inherit;color:var(--text-secondary,#aaa)\">Website Order</div>'+\n      '<span style=\"font:900 14px/1 inherit;color:var(--accent,#FF1F8E)\">\\u2192</span></div>'+\n    '<div style=\"font:800 26px/1.2 inherit;color:var(--text-primary,#fff);margin-top:8px\">'+__nw+'</div>'+\n    '<div style=\"font:600 12px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:4px\">'+(__nw===1?'1 new order':'')+((__nw===1)?' \\u00b7 ':'')+(__nw?inr(__sum)+' to collect':'No new website orders')+'</div>'+\n    '<div style=\"margin-top:10px\">'+(rows||'<div style=\"font:600 12px/1.5 inherit;color:var(--text-muted,#8e929e);padding:2px 0\">Orders placed on your site will show here.</div>')+'</div></div>';";
const c=h.split(A).length-1;
if(c!==1) throw new Error('card markup anchor '+c);
h=h.split(A).join(B);
return h})(h);

// ---- patch78
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
// 1. publish categories derived from stock items
rep("categories:{arrayValue:{values:((g.categories||[]).filter(function(c){var n=c&&c.name!=null?String(c.name).trim():'';return n&&!/^[0-9]+$/.test(n)&&(c.photo||c.photoThumb)}).map(function(c){return {name:String(c.name).trim(),photo:c.photo||'',photoThumb:c.photoThumb||''}})).map(function(c){return {mapValue:{fields:{name:S(String(c.name)),photo:S(c.photo||''),photoThumb:S(c.photoThumb||'')}}}})}},",
"categories:{arrayValue:{values:(function(){var seen={},out=[];((s.items)||[]).forEach(function(it){var n=it&&it.category!=null?String(it.category).trim():'';if(!n)return;var k=n.toLowerCase();if(seen[k])return;seen[k]=1;var ph=(window.__anCatPhoto?window.__anCatPhoto(n):{})||{};out.push({mapValue:{fields:{name:S(n),photo:S(ph.photo||''),photoThumb:S(ph.thumb||'')}}})});return out})()}},",'publish categories');
// 2. the Shop tab shows the derived list, with no editor
rep("      card('Categories',\n        '<div style=\"font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e)\">Your own groups for the website. Add a name and a photo; drag the arrows to order them.</div>'+\n        '<div id=\"w_cats\"></div>');",
"      card('Categories',\n        '<div style=\"font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e)\">These come from your stock. Add stock with a category name and it appears on your site by itself.</div>'+\n        '<div id=\"w_cats\" data-readonly=\"1\"></div>');",'categories card');
return h})(h);

// ---- patch79
h=(function(h){
const A="function render(){\n  var host=box(); if(!host)return;\n  var arr=list();";
const B="function render(){\n  var host=box(); if(!host)return;\n  if(host.getAttribute('data-readonly')==='1'){ renderReadOnly(host); return }\n  var arr=list();";
const c=h.split(A).length-1;
if(c!==1) throw new Error('render anchor '+c);
h=h.split(A).join(B);
// read-only renderer + derived list from stock
const R="function renderReadOnly(host){\n  var seen={},rows='';\n  var st=(window.__anStateGet&&window.__anStateGet())||{};\n  (st.items||[]).forEach(function(it){\n    var n=it&&it.category!=null?String(it.category).trim():'';\n    if(!n)return;var k=n.toLowerCase();if(seen[k])return;seen[k]=1;\n    var ph=(window.__anCatPhoto?window.__anCatPhoto(n):{})||{};\n    var img=ph.thumb||ph.photo||'';\n    rows+='<div style=\"display:flex;align-items:center;gap:10px;margin-top:8px\">'+\n      '<span style=\"width:40px;height:40px;flex:none;border-radius:12px;border:1px solid var(--border-subtle,#333);background:'+(img?'url('+img+') center/cover':'var(--bg-input,#111)')+'\"></span>'+\n      '<span style=\"flex:1;min-width:0;font:700 13px/1.3 inherit;color:var(--text-primary,#fff)\">'+esc(n)+'</span></div>';\n  });\n  var n=Object.keys(seen).length;\n  host.innerHTML=(rows||'<div style=\"font:600 12px/1.5 inherit;color:var(--text-muted,#8e929e);margin-top:6px\">No stock categories yet.</div>')+\n    '<div style=\"font:400 11px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:10px\">'+n+' categor'+(n===1?'y':'ies')+' on your site.</div>';\n}\nfunction render(){";
const c2=h.split("function render(){\n  var host=box(); if(!host)return;\n  if(host.getAttribute('data-readonly')==='1')").length-1;
if(c2!==1) throw new Error('render head anchor '+c2);
h=h.split("function render(){\n  var host=box(); if(!host)return;\n  if(host.getAttribute('data-readonly')==='1')").join(R+"\n  var host=box(); if(!host)return;\n  if(host.getAttribute('data-readonly')==='1')");
return h})(h);

// ---- patch80
h=(function(h){
const A="</body>";
if(h.split(A).length-1!==1) throw new Error('body anchor');
const SCRIPT=String.raw`<script>/* category photos: name -> {photo, thumb} */
(function(){
'use strict';
window.__anCatPhotos=window.__anCatPhotos||{};
function norm(s){return String(s==null?'':s).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
window.__anCatPhoto=function(name){
  var m=window.__anCatPhotos||{};
  var k=norm(name);
  if(m[k])return m[k];
  var alias={'silicon':'silicon','silicone':'silicon','printed':'printed','ipak':'ipak','matte finish':'matte finish',
    'transparent case':'transparent case','ferrari silicon':'ferrari silicon','air buds':'air buds','airbuds':'air buds',
    'temper glass':'temper glass','tempered glass':'temper glass','leather finishing case':'leather finishing case',
    'outside part':'outside part','charger':'charger','cable':'cable','adapter':'adapter','battery':'battery',
    'display':'display','accessories':'accessories','back cover':'back cover','cover':'back cover'};
  var a=alias[k];
  return (a&&m[a])?m[a]:{};
};
})();
</script>`;
h=h.split(A).join(SCRIPT+A);
return h})(h);

// ---- patch81
h=(function(h){
const A="var __nw=0,__sum=0;orders.forEach(function(o){if(String(o.status||'new')==='new'){__nw++;__sum+=Number(o.total)||0}});\n  host.innerHTML='<div class=\"glass-card\" style=\"margin:12px 0;padding:16px\">'+\n    '<div style=\"display:flex;align-items:center;justify-content:space-between;gap:8px\">'+\n      '<div style=\"font:700 13px/1.2 inherit;color:var(--text-secondary,#aaa)\">Website Order</div>'+\n      '<span style=\"font:900 14px/1 inherit;color:var(--accent,#FF1F8E)\">\\u2192</span></div>'+\n    '<div style=\"font:800 26px/1.2 inherit;color:var(--text-primary,#fff);margin-top:8px\">'+__nw+'</div>'+\n    '<div style=\"font:600 12px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:4px\">'+(__nw===1?'1 new order':'')+((__nw===1)?' \\u00b7 ':'')+(__nw?inr(__sum)+' to collect':'No new website orders')+'</div>'+\n    '<div style=\"margin-top:10px\">'+(rows||'<div style=\"font:600 12px/1.5 inherit;color:var(--text-muted,#8e929e);padding:2px 0\">Orders placed on your site will show here.</div>')+'</div></div>';";
const B="var __nw=0;orders.forEach(function(o){if(String(o.status||'new')==='new')__nw++});\n  host.innerHTML='<div class=\"glass-card glass-card-glow p-5\" style=\"margin:12px 0\">'+\n    '<div class=\"flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]\">'+\n      '<span>Website Order</span>'+\n      '<svg class=\"w-5 h-5 text-[var(--accent)]\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z\"></path><path d=\"M3 6h18\"></path><path d=\"M16 10a4 4 0 0 1-8 0\"></path></svg></div>'+\n    '<div class=\"mt-2.5 text-3xl font-extrabold text-[var(--text-primary)]\">'+__nw+'</div></div>';";
const c=h.split(A).length-1;
if(c!==1) throw new Error('card anchor '+c);
h=h.split(A).join(B);
return h})(h);

// ---- patch82
h=(function(h){
const A="window.__anCatPhotos=window.__anCatPhotos||{};";
const c=h.split(A).length-1;
if(c!==1) throw new Error('photo map anchor '+c);
const PHOTOS=JSON.parse("{\"back cover\":{\"photo\":\"data:image/jpeg;base64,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\",\"thumb\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQsJCAwLCgsODQwOEh4UEhEREiUbHBYeLCcuLisnKyoxN0Y7MTRCNCorPVM+QkhKTk9OLztWXFVMW0ZNTkv/2wBDAQ0ODhIQEiQUFCRLMisyS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0v/wAARCABgAGADASIAAhEBAxEB/8QAGwABAQEAAwEBAAAAAAAAAAAAAAIGAQMFBAf/xAA4EAABAwAGBwUHAwUAAAAAAAABAAIDBAURMlFxBhITIWGRsRYiMbLRNDZTdHWSlFJV4RQjJTNB/8QAFwEBAQEBAAAAAAAAAAAAAAAAAAECA//EAB0RAQEAAgEFAAAAAAAAAAAAAAAREiETAQJBUWH/2gAMAwEAAhEDEQA/APzlrdbgB4nBc6wbdaMzvR/da1vC0qVoVtHYjkE2jsRyClEFbR2I5BNo7EcgpRBW0diOQTaOxHIKUQVtHYjkE2jsRyClEFawdeaMxuXDm6vEHwOK4VM7zXN4WhAlvnIdFKqW+ch0UoCIiD7qoqan11O6Gr6OZXMFrzaA1gxJO4L1+wlcfqoP5bPVfRWTnUPRKpaJR3GKKlxyUmklu4yuDrADiAFnP7Hw3/cPRB7fYSuP1UH8tnqvKrio6wqSRjKfAYxILY3tcHMeOBG5dlHiorKK+lPhdIGuDAwu3ZnctJVgjpujNbQEH+lFEdSYo3G3YyMI3twtt3qzTvwdcM74s+WX0w6IijgKor4yPRSqivjI9ECW+ch0Uqpb5yHRSgIiINZXvu/o58hJ51mVpq9939HPkJPOsyg76NSpKMXamqWu3Oa4WgrSaPTvpFDr1z7B/iJLGtFgHe/4FlFptF/YK8+kSeZW6b5O/HC6ZNERRgVRXxkeilVFfGR6IEt85DopVS3zkOilAREQayvfd/Rz5CTzrMrTV77v6OfISedZlAWm0X9grz6RJ5lmVptF/YK8+kSeZEZNERFFUV8ZHopVRXxkeiBLfOQ6KVUt85DopQEREGsrYGkaJ1DS4gXwQRSUact8Y361otw3LO2Q/FP2fyu+pa8p1SSyOoUjdSUWSRSND2SDi0r1O2tJ/aam/CHqg8SyH4p+z+Vo9HhsKjr6nSAsopoRosb3bteRztwGK+ftrSf2mpvwh6rza6r+nV2YxS3sbDD/AKoIWBkbMgEHmIiICqK+Mj0Uqor4yPRAf3mtdwsKlctdq8QfEYrnVDrrhkdyCUVbN2A5hNm7AcwglFWzdgOYTZuwHMIJRVs3YDmE2bsBzCCUVbN2A5hNm7AcwglUzutc7hYE1Q284ZDeuHO1uAHgMEH/2Q==\"},\"silicon\":{\"photo\":\"data:image/jpeg;base64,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\",\"thumb\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQsJCAwLCgsODQwOEh4UEhEREiUbHBYeLCcuLisnKyoxN0Y7MTRCNCorPVM+QkhKTk9OLztWXFVMW0ZNTkv/2wBDAQ0ODhIQEiQUFCRLMisyS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0v/wAARCABgAGADASIAAhEBAxEB/8QAGwABAQEAAwEBAAAAAAAAAAAAAAIFAQQGAwf/xAA0EAABAwEFBQYFBAMAAAAAAAABAAIDBAURMlFxEhMxkbEhIkFhdLIGFiU0NUJTkuFSctH/xAAYAQEBAQEBAAAAAAAAAAAAAAAAAwIBBP/EAB4RAQEAAQQDAQAAAAAAAAAAAAABAgMRITISkbGB/9oADAMBAAIRAxEAPwD85a3a8gOJyXO0G4WjU9qP7rWt8rypWhW8dmOQTeOzHIKUQVvHZjkE3jsxyClEFbx2Y5BN47McgpRBW8dmOQTeOzHIKUQVtB2Jo1HYuHN2fMHgc1wqZ3mub5XhAlxnQdFKqXGdB0UoCIiC4YZJ5WxQsdJI43Na0XkrVHwvadw22Qxk/pfM0ELtUf0uxYpYTsVVcHOdIMTI2m64ZXrMc6NxJc2Qk+JcP+LuytmGHbmu0fhe0rjstgef8WzNJKyqiCWmmdDPG6ORvFrhcQt74eoKW0LQ3UpewNaXAB9xccuC0fiGjjmp6um2zLNQxiaJ7je4MJ7zCfG7iu7cKTSmWHnjx+vGIiLLzCqLGND0UqosY0PRAlxnQdFKqXGdB0UoCIiD0Vb+Jsr0r/csla1b+Jsr0r/cslaqmr29fAEtIIJBHAha9lkmktEk3k0D+0/7LIWvZX2do+gf7kho9484iIspiqLGND0UqosY0PRAlxnQdFKqXGdB0UoCIiD0Vb+Jsr0r/csla1b+Jsr0r/cslaqmr29fBa9lfZ2j6B/uWQteyvs7R9A/3JDR7x5xERZTFUWMaHopVRYxoeiBLjOg6KVUuM6DopQEREHo6f6lYcIhBfPQhzJI24jG43hwHjcsvZj/AHD/AB/tdSmqJqSZs1PI6ORvBzStb5mq3dstNRSv8XvgBJ1Xd1bcc+bdq6mzF+4f4/2tQ/TbFqJZgWS1ce4gY4dpbfe5xHgF1vmaqb2x0tDG/wAHNgF4WXV1c9bO6apldLI7iXJuS44cy718URFxIVRYxoeilVFjGh6ID+81rvK4qVy12z5g8RmudkOwuGh7EEoq3bshzCbt2Q5hBKKt27Icwm7dkOYQSirduyHMJu3ZDmEEoq3bshzCbt2Q5hBKpnda53lcE2Q3E4aDtXDnbXkBwGSD/9k=\"},\"printed\":{\"photo\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQoJBwwKCQoNDAwOER0TERAQESMZGxUdKiUsKyklKCguNEI4LjE/MigoOk46P0RHSktKLTdRV1FIVkJJSkf/2wBDAQwNDREPESITEyJHMCgwR0dHR0dHR0dHR0dHR0dHR0dHR0dHR0dHR0dHR0dHR0dHR0dHR0dHR0dHR0dHR0dHR0f/wAARCADwAPADASIAAhEBAxEB/8QAGwABAQADAQEBAAAAAAAAAAAAAAMEBQYBAgf/xABCEAABAwEBCwcJBwUBAQAAAAAAAQIDEQQFBhITITRBVIKisTE1UXFzwdEUFTJDRFNhkeEWIiRCUmJkgZKho/Aj8f/EABkBAQADAQEAAAAAAAAAAAAAAAACAwUEAf/EAC4RAQABAgMGAwkBAQAAAAAAAAABAgMEERIFMTRCccEhobETIjJBUoGR0fBRYf/aAAwDAQACEQMRAD8A/OAAiKq0RKqpICrLPI9uEtGN/U5aIfSYFnouR8qLyaG/Ui97nuwnuVV+IFcGzNyK+R/xalOIxkGr76kQBbGQavvqMZBq++pEAWxkGr76jGQavvqRAFsZBq++oxkGr76kQBbGQavvqMZBq++pEAWxkGr76jGQavvqRAFsZBq++oxkGr76kQBbGQavvqMZBq++pEAWxkGr76jGQavvqRAFsZBq++oxkGr76kQBbGQavvqMGzOyI+RnxcleBEAVfZ5GNwko9v6mrVCR6x7mOwmOVF+BZcC0VXIyVV5NDvqBABUVFoqUVAAL08njyoqSuTJ+1PE+bMxr5av9FqYS9SE3vV71c7lVQPAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABenlEeRFWVqZf3J4kD1j1Y9HN5UUpaWNZLVnouTCTqUD1v3bE9U/M9Gr/TKRLS5rBtcSIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACzvvWJir+V6tT+uUiWizWfZ4gJc1g2uJEtLmsG1xIgAAAAAAAAAAAPWtVzka1Fc5VoiImVVPYYpJpWxRNVz3LREQ6ayWezXGs+HO5FmemVUSqr8E+BKmnN2YXCTfmapnKmN8tJHci3yMRzbM5EX9So1fkqn15lujq++3xNjJdyZXf+cLGpTkdVfA+fPdp93D8l8SWVLq9ns6PDXVP90YHmW6Or77fEeZbo6vvt8TP892n3cPyXxHnu0+7h+S+IypeaNm/VV5fpgeZbo6vvt8Tx1x7oNarls60RK5HNVflU2Hnu0+7h+S+J6y7c6OTDijc3SiVRRlS90bNnmq/vs0UjHxvVkjHMcnK1yUVD5Opf5Jdqy4tVwJWpVOli96f9kObtVmlsk6wzNo5ORdCp0oRmnJzYrCexiK6J1UTuntKQAIuIAAAAAAAALRZrPs8SJaLNZ9niAlzWDa4kS0uawbXEiAAAAAAAAAAAG5vZhR9plmWirG1ERFTSun/H+Ty6s7prc9KrgRrgtRdHT/AJLXre1bHeSY1HXaejkqmNcvyqpZyw1r06dn24j5zOfmklmY1E8onbE5eRtFcqdfQMTZdc/1KQc5XuVzlqqrVTwiyGRibLrn+pRibLrn+pTHAGRibLrn+pR5NE/JDaWvf+lzVbXqrpMcAWssz7Lamvq5uCtHonKqaUM6+eFFhhnyI5HYC5MqouXl+FF+Zh27LJE9fSfE1zl6VNjfNzdH2qcFJR8MtfCTqwd6md0ZT/fhzQAK2SAAAAAAAAFos1n2eJEtFms+zxAS5rBtcSJaXNYNriRAAAAAAAAAAADfXre1bHeTi57f2j+8pet7Vsd5OLnt/aP7yzlhq4jgLXWfWWCACDJAAAAAGRbfUdi02N83N0fapwU11t9R2LTY3zc3R9qnBScbpa2C4W/0ju5oAFbKAAAAAAAAC0Waz7PEiWizWfZ4gJc1g2uJEtLmsG1xIgAAAAAAAAAABvr1vatjvJxc9v7R/eUvW9q2O8nFz2/tH95Zyw1cRwFrrPrLBOgtVpuc642AzBpg0jjT0mu6tHXxqc+CLJDubp3RuBJeniocWrFZSCBPTY/LRVStUotarpy8tcvDALbdyaImIjeHQWq03OdcbAZg0waRxp6TXdWjr41OfAVMi2+o7Fpsb5ubo+1Tgprrb6jsWmxvm5uj7VOCko3S1sFwt/pHdzQAK2UAAAAAAAAFos1n2eJEtFms+zxAS5rBtcSJaXNYNriRAAAAAAAAAAADfXre1bHeTi57f2j+8pet7Vsd5OLnt/aP7yzlhq4jgLXWfWWCdFa70LZZbjrbHTMdKxuHLBT0W6aOrlVE76V086be0Xy3TtFy0sEkqYFMF0iIuG9vQq1+q6dNYs63NvKdf2ag2c1xZ4rEs6var2phPj6E69JrDNkura5bJ5O56UpRXfmcnQqhUwjorXehbLLcdbY6ZjpWNw5YKei3TR1cqonfSunnTb2i+W6douWlgklTApgukRFw3t6FWv1XTpqW25t5Tr+zAtvqOxabG+bm6PtU4Ka62+o7Fpsb5ubo+1TgpKN0tHBcLf6R3c0ACtlAAAAAAAABaLNZ9niRLRZrPs8QEuawbXEiWlzWDa4kQAAAAAAAAAAA3163tWx3k4ue39o/vKXre1bHeTi57f2j+8s5YauI4C11n1lggHQWq03OdcbAZg0waRxp6TXdWjr41Islz4B3N07o3AkvTxUOLVispBAnpsfloqpWqUWtV05eWuUtt24riZmcsnDAHQWq03OdcbAZg0waRxp6TXdWjr41Cpp7b6jsWmxvm5uj7VOCmutvqOxabG+bm6PtU4KSjdLWwXC3+kd3NAArZQAAAAAAAAWizWfZ4kS0Waz7PEBLmsG1xIlpc1g2uJEAAAAAAAAAAAN9et7Vsd5OLnt/aP7yl63tWx3k4ue39o/vLOWGriOAtdZ9ZYIB0VrvQtlluOtsdMx0rG4csFPRbpo6uVUTvpXTBmU0VV56Y3OdANnNcWeKxLOr2q9qYT4+hOvSeoNYAdFa70LZZbjrbHTMdKxuHLBT0W6aOrlVE76V0+J00VV56Y3NLbfUdi02N83N0fapwU11t9R2LTY3zc3R9qnBScbpaeC4W/0ju5oAFbKAAAAAAAAC0Waz7PEiWizWfZ4gJc1g2uJEtLmsG1xIgAAAAAAAAAABvr1vatjvJxqiXbeqqif+r+89vXkRJp4qLhOajk6KJ/8AUJXSjdBdGXKuV2G1aU5cuT/tBZyw1r8Z7PtTHyme7FVFRVRUVFTlRTb2i+W6douWlgklTApgukRFw3t6FWv1XTprgY2zy/enY9r9Lo6fe60XkH4H+RukWVTVVTuljmbJdW1y2Tydz0pSiu/M5OhVJfgf5G6PwP8AI3Qixzb2i+W6douWlgklTApgukRFw3t6FWv1XTprgfgf5G6MOyR/ejjkkdoSRUony5QlTVVTukt2R0LV5WxNRU6FNjfNzdH2qcFNXG19qtTWqqq6RyIq0rT4mxvnkRLLDFRcJz8JOiiJ9UJR8MtXBxlhL9U7vD+83OgArZIAAAAAAAAWizWfZ4kS0Waz7PEBLmsG1xIlpc1g2uJEAAAAAAAAAAAKWaeSy2hk0VMNi5KpVDpWrZrt2Rr0crJGcqVytVenpQ5Y+4J5bPIkkMjmOTSikqasndhcX7GJt1xnRO+O7byXItjHUaxr0pytcnfQ+fNVt9zvt8Scd8FtYxGuSJ6p+ZzVqvyVD6+0Ns93B/aviS91fp2bPjnVH4/T681W33O+3xHmq2+532+J8/aG2e7g/tXxH2htnu4P7V8R7po2b9VXl+n15qtvud9viesuTbHORFjRidKuSifI+PtDbPdwf2r4njr4bYrVRGQtVU5UatU/yPdNGzY8dVXl+m0hgs9yLO60zvVX4NFppXoRP+5NBz1vtklutKzSIjclGtTQnQfFptU9qfhWiVz1TkryJ1JoJEaqs/CFOKxcXKYtWo00R8v9/wCyAAi4AAAAAAAAAtFms+zxIlos1n2eICXNYNriRLN+9Ynon5Xo5f65CIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC0Waz7PEiWd92xMRfzPVyf0yAeWZ7WS0f6LkwV6lJvYrHq13KinhevlEeVVWVqZP3J4gQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHrGK96NbyqpS0va+WjPRamCnUh9V8njyKqSuTL+1PEgACKqLVFoqAAXTAtFEyMlVeXQ76kXscx2C9qovxPCrLRIxuCtHt/S5KoBIFsKzOyqyRnwateIxcGsbigRBbFwaxuKMXBrG4oEQWxcGsbijFwaxuKBEFsXBrG4oxcGsbigRBbFwaxuKMXBrG4oEQWxcGsbijFwaxuKBEFsXBrG4oxcGsbigRBbFwaxuKMXBrG4oEQWxcGsbijFwaxuKBEFsXBrG4oxcGsbigRBbFwaxuKMKzNyoyR/wctOAEmMc92CxqqvwLLgWeqZHyovLob9T5faJHtwUoxv6WpRCQBVVVqq1VQAB/9k=\",\"thumb\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQsJCAwLCgsODQwOEh4UEhEREiUbHBYeLCcuLisnKyoxN0Y7MTRCNCorPVM+QkhKTk9OLztWXFVMW0ZNTkv/2wBDAQ0ODhIQEiQUFCRLMisyS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0v/wAARCABgAGADASIAAhEBAxEB/8QAGgABAQADAQEAAAAAAAAAAAAAAAIBAwQFB//EADIQAAEDAgQFAQYGAwAAAAAAAAEAAgMEERITMlEhMXGRsWEVIjRzgZMFUlRjktEUQUL/xAAYAQEBAQEBAAAAAAAAAAAAAAAAAgQBA//EACYRAQEAAQIEBQUAAAAAAAAAAAABEQIDBCExsRITM3GBIiNBUcH/2gAMAwEAAhEDEQA/APnLW4vQDmdlnEG6WjqeKP8Ada1vpcqVQrMduOwTMduOwUogrMduOwTMduOwUogrMduOwTMduOwUogrMduOwTMduOwUogrEHamjqOCw5uH1B5HdYVM95rm+lwgS6z0HhSql1noPClAREQbaalmqnlkLC4jiTyAXV7Hqv2vuBdAGD8Opo2HC2RrpJCObuK57xfkf/ACH9KsSNOqbW3jTqlt5fnHXn+qex6r9r7gXNVUk1I4CZmHFyINwfqum8X5H/AMh/S6YxmUVTE4l0YizWX5tIKYlNM2t2+HTLL75/keOiIpZhVFrHQ+FKqLWOh8IEus9B4UqpdZ6DwpQEREHsO+BpPkO8rmdDIyNkjmODH6SRzXS74Gk+Q7ytU0NUylgklZIIH3yi7Sd7Kq9+In3PidoTUVTBUNglgeyZwBDCOJB5LfE1zIalrgQ5tM4EH/XEqHtr5q2Nj859U6wZcku9LLa1kkbKtkwcJW07g8O5g4je6Tq7w/qzHTn2rw0RFLOKotY6HwpVRax0PhAl1noPClVLrPQeFKAiIg9h3wNJ8h3laZTUmmhEpkMAvlBxOEb2W53wNJ8h3lapoaplLBJKyQQPvlF2k72VVo4jPmfE7Rslir6etjbI2aOqs0suSHelltbmGOrzi4yf47sWLnfEb3Wp7a+atjY/OfVOsGXJLvSy2tZJGyrZMHCVtO4PDuYOI3uk6u8P6sx059nhoiKWYVRax0PhSqi1jofCBLrPQeFKqXWeg8KUBERB65OL8OpZBxY1ro32/wCTda3ymSJkT6mR0cd8DSODb87C646WrmpHExOFnamkXB+i6fa8v6em+2qzK1art7n1XVi4k6Z6cliYiZswqZBKy2F9jcW5cbre2QmmrJ5HOLTEWYnc3OJXL7Xl/T0321zVdbNVluaQGt0taLAfRMyGm7e1fFNWb7YaERFLKKotY6HwpVRax0PhAf7zWu9LFSstdh9QeY3WcIdpcOh4IJRVlu2HcJlu2HcIJRVlu2HcJlu2HcIJRVlu2HcJlu2HcIJRVlu2HcJlu2HcIJVM91rnelgmEN1OHQcVhzsXoByGyD//2Q==\"},\"ipak\":{\"photo\":\"data:image/jpeg;base64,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\",\"thumb\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQsJCAwLCgsODQwOEh4UEhEREiUbHBYeLCcuLisnKyoxN0Y7MTRCNCorPVM+QkhKTk9OLztWXFVMW0ZNTkv/2wBDAQ0ODhIQEiQUFCRLMisyS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0v/wAARCABgAGADASIAAhEBAxEB/8QAGwABAQEBAQEBAQAAAAAAAAAAAAIEAQUDBgf/xAA1EAACAQIDBQQJAwUAAAAAAAAAAQIDBDJRsRESE3GRITE0YQUVIlRzdIGSk1Nj4UFCUqHR/8QAGQEBAQEBAQEAAAAAAAAAAAAAAAIDBAEF/8QAIxEBAAIBAgYDAQAAAAAAAAAAAAERAgMEEiExM4GxE0FRcf/aAAwDAQACEQMRAD8A/nMY73kl3vI7vKOGK5vtE/ZjGPltZJQriSzXRDiSzXREgCuJLNdEOJLNdESAK4ks10Q4ks10RIAriSzXRDiSzXREgCt5SxRXNdhyUd3zT7nmcKh7UZR8tqAVcb5LQkqrjfJaEgAAB9ba1rXU3CjBya7W+5I1ep7r9r8iNCW56OtqcHuxqRlUqNd8u0z7aX+E/uX/AAqoh05RpadY5RMzy+668/yT1PdftfkRmurStaSSrQ3d7uae1P6np+jre3urjcnvRSW3ZvLt/wBH3ureNOneWyblSjS4sE+3daPeG4tvjtsdTS+TGK/Od86vpUPz4AIfPCqWNcnoSVSxrk9AFXG+S0JKq43yWhIAAAexLwNp8CWpjNkvA2nwJamMqW+57niPUCbT2p7GbaHbb3G33WWrMRtt/DXHystWI6m27sefUvGABLAKpY1yehJVLGuT0AVcb5LQkqrjfJaEgAAB7EvA2nwJamM2S8DafAlqYypb7nueI9QG238NcfKy1ZiNtv4a4+VlqxHU23djz6l4wAJYBVLGuT0JKpY1yegCrjfJaElVcb5LQkAAAPXb3vR1rUXbCMZU57P7XtM+7S/Uf2/yZ7W7rWkm6Ulslii1tT+hp9b1fd7b8ZVxLpynS1aynKpqPq+kU5u0v1H9v8mmk1Gzuqj2qmqXDi3/AFbZn9b1fd7b8Zmu72tduPFaUY4YxWxL6C4h7jOlpTxRlc/ynwABLlCqWNcnoSVSxrk9AE/ajGXlsZJ2Mt3zT71md3VLDJcn2ASCuHLJdUOHLJdUBIK4csl1Q4csl1QEgrhyyXVDhyyXVASCuHLJdUOHLJdUBJUPZjKXlsQ3VHFJcl2nJS3vJLuWQH//2Q==\"},\"matte finish\":{\"photo\":\"data:image/jpeg;base64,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\",\"thumb\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQsJCAwLCgsODQwOEh4UEhEREiUbHBYeLCcuLisnKyoxN0Y7MTRCNCorPVM+QkhKTk9OLztWXFVMW0ZNTkv/2wBDAQ0ODhIQEiQUFCRLMisyS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0v/wAARCABgAGADASIAAhEBAxEB/8QAGwABAQEBAQEBAQAAAAAAAAAAAAIEAQUDBgf/xAA1EAACAQIDBQQJAwUAAAAAAAAAAQIDBDJRsRESE3GRITE0YQUVIlRzdIGSk1Nj4UFCUqHR/8QAGQEBAQEBAQEAAAAAAAAAAAAAAAIDBAEF/8QAIxEBAAIBAgYDAQAAAAAAAAAAAAERAgMEEiExM4GxE0FRcf/aAAwDAQACEQMRAD8A/nMY73kl3vI7vKOGK5vtE/ZjGPltZJQriSzXRDiSzXREgCuJLNdEOJLNdESAK4ks10Q4ks10RIAriSzXRDiSzXREgCt5SxRXNdhyUd3zT7nmcKh7UZR8tqAVcb5LQkqrjfJaEgAAB9ba1rXU3CjBya7W+5I1ep7r9r8iNCW56OtqcHuxqRlUqNd8u0z7aX+E/uX/AAqoh05RpadY5RMzy+668/yT1PdftfkRmurStaSSrQ3d7uae1P6np+jre3urjcnvRSW3ZvLt/wBH3ureNOneWyblSjS4sE+3daPeG4tvjtsdTS+TGK/Od86vpUPz4AIfPCqWNcnoSVSxrk9AFXG+S0JKq43yWhIAAAexLwNp8CWpjNkvA2nwJamMqW+57niPUCbT2p7GbaHbb3G33WWrMRtt/DXHystWI6m27sefUvGABLAKpY1yehJVLGuT0AVcb5LQkqrjfJaEgAAB7EvA2nwJamM2S8DafAlqYypb7nueI9QG238NcfKy1ZiNtv4a4+VlqxHU23djz6l4wAJYBVLGuT0JKpY1yegCrjfJaElVcb5LQkAAAPXb3vR1rUXbCMZU57P7XtM+7S/Uf2/yZ7W7rWkm6Ulslii1tT+hp9b1fd7b8ZVxLpynS1aynKpqPq+kU5u0v1H9v8mmk1Gzuqj2qmqXDi3/AFbZn9b1fd7b8Zmu72tduPFaUY4YxWxL6C4h7jOlpTxRlc/ynwABLlCqWNcnoSVSxrk9AE/ajGXlsZJ2Mt3zT71md3VLDJcn2ASCuHLJdUOHLJdUBIK4csl1Q4csl1QEgrhyyXVDhyyXVASCuHLJdUOHLJdUBJUPZjKXlsQ3VHFJcl2nJS3vJLuWQH//2Q==\"},\"temper glass\":{\"photo\":\"data:image/jpeg;base64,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\",\"thumb\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQsJCAwLCgsODQwOEh4UEhEREiUbHBYeLCcuLisnKyoxN0Y7MTRCNCorPVM+QkhKTk9OLztWXFVMW0ZNTkv/2wBDAQ0ODhIQEiQUFCRLMisyS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0v/wAARCABgAGADASIAAhEBAxEB/8QAGwAAAgMBAQEAAAAAAAAAAAAAAAIBBAUDBgf/xAA6EAABAgMDCQUFCAMAAAAAAAABAAIDBAUGEXESEyExMlFhkbEiJDZ0oRU1QVKyFFVWcpSk0eEjgYL/xAAXAQEBAQEAAAAAAAAAAAAAAAAAAQMC/8QAGREBAQEBAQEAAAAAAAAAAAAAAAIBETFR/9oADAMBAAIRAxEAPwD5y1uVwA1ncpyg3ZaMTpQ/sta3heUq6DZx28cgjOO3jkEqEDZx28cgjOO3jkEqEDZx28cgjOO3jkEqEDZx28cgjOO3jkEqEDZQdtNGI0KHNyeIOo71CZnaa5vC8ICLtnAdEqaLtnAdEqAQhXaI1r61T2uALXTMMEH4jKCDXbZeUk4cP27WYNPmIjQ8S7YTor2g6sq7ZwR7Fs3+Kf2L/wCV2rdShS1pa4JiGYrnzLwHa7wDcGngsClyzZ2owoLuzDc4l9x1NGk+ivGtxMxNZXd33PjZ9i2b/FP7F/8AKkWYkZ4Oh0SuQZ6baC4S74LoLngfLfrPBY1OlYc7U4cHtCA55JN+kMGk+gXezzXvtDJmULmlscPYb9IAN/QKMmYQWkhwIINxB1hC07UNyLSVRtwF0y+8AXC+9ZiATQtsYHolTQtsYHogIu2cB0Spou2cB0SoBXqD78p3moX1hUVeoPvyneahfWEFi13imrebidVzpnd5CoTeo5sQGYv1+gK6Wu8U1bzcTquc73ejyMvqdGLph4x0N9AUwFM7vIVCb1EQxAZi/X6Aq9Y7u86JvUc9BgMxe8X+gKozvd6PIy+p0YumHjHQ30BV+n93iUCX1OjTbJh4xeA30BVFS13imreaidVkrWtd4pq3m4nVZKgE0LbGB6JU0LbGB6ICLtnAdEqaLtnAdEqAV6g+/Kd5qF9YVFXqD78p3moX1hBbtPCdHtfUoLBe6JOvaP8Ablwq3fK0ZeBpa1zZeHduHZV6tzTJK21SmHsL83NRS0D5rzceayabNtlJ5k1EYYhZe4AfNdoPPSgsVbvlaMvA0ta5svDu3Dsq2IrYtr5NsM/44M1BhMwa4D+VmU2bbKTzJqIwxCy9wA+a7QeeldKES6u08k3kzUMk/wDYQWLXeKat5uJ1WSta13imrebidVkoBNC2xgeiVNC2xgeiAi7ZwHRKmi7ZwHRKgFdoZDa3Ty4gATMIkn4doKkgEg3g3EfFBr2vBbaqrAgg/annTishemdaKl1NrH1+kOmZxjQ0zMvHMN0UAXDLHxPFL7Qsl9xz/wCs/pB5tX6A0ur1NDQSTNQtA/MFq+0LJfcc/wDrP6Tw7Q0ilkx6HRnwZ24hkeZjmJmuLW7+KDNtYQ61FWLSCDNRNI/MVlKXuc97nvcXOcbyTrJ3qEAmhbYwPRKmhbYwPRAP7TWu4XFKpa7J4g6xvU5IdsuGB0IFQmzbtw5hGbduHMIFQmzbtw5hGbduHMIFQmzbtw5hGbduHMIFQmzbtw5hGbduHMIFTM7LXO4XBGSG7ThgNKhzsrgBqG5B/9k=\"},\"charger\":{\"photo\":\"data:image/jpeg;base64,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\",\"thumb\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQsJCAwLCgsODQwOEh4UEhEREiUbHBYeLCcuLisnKyoxN0Y7MTRCNCorPVM+QkhKTk9OLztWXFVMW0ZNTkv/2wBDAQ0ODhIQEiQUFCRLMisyS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0v/wAARCABgAGADASIAAhEBAxEB/8QAGwABAQADAQEBAAAAAAAAAAAAAgABBAUDBgf/xAA6EAABAgIIBAMFBQkAAAAAAAABAAIDBAUREhMyUXGxITFhkQYiNRVBcsHRN2OCkqIUIzNSc4GDs8L/xAAYAQEAAwEAAAAAAAAAAAAAAAAAAQIDBP/EACcRAAIBAgMHBQAAAAAAAAAAAAABAgMRITFxBBIzYbHh8BMiQVGR/9oADAMBAAIRAxEAPwD85a210A5nJZtBuFo1PFT/ACta3pWUVYCvHZjsFXjsx2CKkArx2Y7BV47MdgipAK8dmOwVeOzHYIqQCvHZjsFXjsx2CKkArQdiaNRwWHNs9QeRzWEmeZrm9KwgKLjOg2RSi4zoNkUBKUpAS7U54ZmpTw5K02+NBdLzLg1sMV2xXXz4Ve5cVfoVPfZRQ/8AUZ/2gPl6L8MzVJ0HPUtCjQWQZK1bY6u06poPDhV71xV+heDvs68Rf5P9YX56gJSlICShYxodkUoWMaHZAUXGdBsilFxnQbIoCWWNc9wa0VucagMysLbogV0nL1/zfJFiy9OO/NR+2bJlJOV8kxbjRhiDHVNacuq7M54jl5vw7LUK+RcIEu4Oa8ReJqr+q4EUkxXk8TaO6Ktc1nWxtGKSXLy59DRniSXo2hJ2ioUi50GctW3GLxFbQOHZcYS0jM/u4N5AinCXOtNJyK11A1EEZpciNbH3RTWnljViQ3QojobxU5pqIRW9Tfqkb+2wWioeDKVoenUlBfDaJKFjGh2RShYxodlBmUXGdBsilFxnQbIoCW3RHqcv8XyWotuiPU5f4vkpWZts/Ghquo4v8V/xHdFeghmLMljebnkcVu+yvvv0oZSzZzlDmF0fZX336VoxoRgxjDcQS08whBinPVI34dgtFb1OeqRvw7BaKPM6Nq489X1JKFjGh2RShYxodlBzlFxnQbIpRcZ0GyKAl6S8Z0vHhxW82OBXmpCU3F3R2hCbMRP2iSjMBJtFjnVOYVs1z2cv+cfVfNqqVro3dSlJ3lDHk+zPpK57OX/OPqtZ8EQ4pjz0aGADXZa6tzugC4lSkugqlKLuofr7I9puOZqZiRnCovNdWQ9y8lKVTCUnJuTzZJQsY0OyKULGNDshBP8AM1rulRRWWus9QeYzWbIdhcNDwQBUlduyHcKu3ZDuEAVJXbsh3Crt2Q7hAFSV27Idwq7dkO4QBUlduyHcKu3ZDuEAUmeVrndKgqyG4nDQcVhzrXQDkMkB/9k=\"},\"cable\":{\"photo\":\"data:image/jpeg;base64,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\",\"thumb\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQsJCAwLCgsODQwOEh4UEhEREiUbHBYeLCcuLisnKyoxN0Y7MTRCNCorPVM+QkhKTk9OLztWXFVMW0ZNTkv/2wBDAQ0ODhIQEiQUFCRLMisyS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0v/wAARCABgAGADASIAAhEBAxEB/8QAGwABAQEBAQEBAQAAAAAAAAAAAAIHBgEDBQT/xAA1EAABAgIIBQEGBgMAAAAAAAABAAIDBAUREhMyUXGRBiExYbFBBxQXIlKhJ0Jjc4GzFVTB/8QAGAEBAAMBAAAAAAAAAAAAAAAAAAECAwT/xAAdEQEBAAMBAAMBAAAAAAAAAAAAAQIDEQQxMlFx/9oADAMBAAIRAxEAPwDOWttdgOpyXtoNwtGp5o/5Wtb2rKlWFXjsxsEvHZjYKUQVeOzGwS8dmNgpRBV47MbBLx2Y2ClEFXjsxsEvHZjYKUQVaDsTRqOS8c2z3B6HNeKmfM1ze1YQIuM6DwpVRcZ0HhSgIrl2CLHhwzXU94aau5XWCiZEAD3dp1rVscbXb5fFs9UtxsnP1yCL9uNQEzO0t7pRMq+K4sDiG9Gak8gNV0Ur7L5sQhEpKk5aUr/K0W6v5JAVbOXjm267qzuGXzHBIu+mPZfMOhF9HUrLTRH5XNs1/wAglc9D4dm5CmIcpS0q+ECC4fS+rIjkQjN+Ei7X/D0f/qs+65CdhNgTkeEyuyx5aK8lNnB8VULGND4UqoWMaHwoCLjOg8KVUXGdB4UoAJBrBqI9V0XDUOluIKThyUvHLW1WosUsBENg6nVc6tAoGeluGuApmflY8J9Jzr7ADXAuh9Q2selQrdqU7Y0w27Nf0ys/lf1cS8WweHGPobh9rfeGco804AkO/wCu79B0Wdzk5Mz0UxZyYix4h6uiPLvK+JJcSXEkk1kn1RFLbb2vrKzUxJxRFlY8SBEHR0N5afstB4X40h0yGURxGGvdENmDNVAEO6CvI991nKIh1PFcOl+HKUdKxJkvgvFqDFsNFtu3Ueq5dzi5xc4kuJrJPqu/nqQluJfZ4Is9MQmUlR77LC9wDohAHSvrW37hZ+gKoWMaHwpVQsY0PhAi4zoPClVFxnQeFKAtBlQPhBMmoV3x51fqtWfLQpUfg9M/vH+1qDPUREBERBoMqB8H5k1Cu+POr9Vqz5aFKj8Hpn94/wBrVnqAqhYxofClVCxjQ+ECLjOg8KVUXGdB4UoCu+iCHdiI+7+i0bOyhEBERAREQXfRBDuxEfd/RaNnZQiICqFjGh8KVULGND4QH/M1ru1RUr1rrPcHqM17ZDsLhoeSCUVXbshuEu3ZDcIJRVduyG4S7dkNwglFV27IbhLt2Q3CCUVXbshuEu3ZDcIJVM+VrndqglkNxOGg5rxzrXYDoMkH/9k=\"},\"adapter\":{\"photo\":\"data:image/jpeg;base64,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\",\"thumb\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQsJCAwLCgsODQwOEh4UEhEREiUbHBYeLCcuLisnKyoxN0Y7MTRCNCorPVM+QkhKTk9OLztWXFVMW0ZNTkv/2wBDAQ0ODhIQEiQUFCRLMisyS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0v/wAARCABgAGADASIAAhEBAxEB/8QAGwABAQADAQEBAAAAAAAAAAAAAgABBAUDBgf/xAA6EAABAgIIBAMFBQkAAAAAAAABAAIDBAUREhMyUXGxITFhkQYiNRVBcsHRN2OCkqIUIzNSc4GDs8L/xAAYAQEAAwEAAAAAAAAAAAAAAAAAAQIDBP/EACcRAAIBAgMHBQAAAAAAAAAAAAABAgMRITFxBBIzYbHh8BMiQVGR/9oADAMBAAIRAxEAPwD85a210A5nJZtBuFo1PFT/ACta3pWUVYCvHZjsFXjsx2CKkArx2Y7BV47MdgipAK8dmOwVeOzHYIqQCvHZjsFXjsx2CKkArQdiaNRwWHNs9QeRzWEmeZrm9KwgKLjOg2RSi4zoNkUBKUpAS7U54ZmpTw5K02+NBdLzLg1sMV2xXXz4Ve5cVfoVPfZRQ/8AUZ/2gPl6L8MzVJ0HPUtCjQWQZK1bY6u06poPDhV71xV+heDvs68Rf5P9YX56gJSlICShYxodkUoWMaHZAUXGdBsilFxnQbIoCWWNc9wa0VucagMysLbogV0nL1/zfJFiy9OO/NR+2bJlJOV8kxbjRhiDHVNacuq7M54jl5vw7LUK+RcIEu4Oa8ReJqr+q4EUkxXk8TaO6Ktc1nWxtGKSXLy59DRniSXo2hJ2ioUi50GctW3GLxFbQOHZcYS0jM/u4N5AinCXOtNJyK11A1EEZpciNbH3RTWnljViQ3QojobxU5pqIRW9Tfqkb+2wWioeDKVoenUlBfDaJKFjGh2RShYxodlBmUXGdBsilFxnQbIoCW3RHqcv8XyWotuiPU5f4vkpWZts/Ghquo4v8V/xHdFeghmLMljebnkcVu+yvvv0oZSzZzlDmF0fZX336VoxoRgxjDcQS08whBinPVI34dgtFb1OeqRvw7BaKPM6Nq489X1JKFjGh2RShYxodlBzlFxnQbIpRcZ0GyKAl6S8Z0vHhxW82OBXmpCU3F3R2hCbMRP2iSjMBJtFjnVOYVs1z2cv+cfVfNqqVro3dSlJ3lDHk+zPpK57OX/OPqtZ8EQ4pjz0aGADXZa6tzugC4lSkugqlKLuofr7I9puOZqZiRnCovNdWQ9y8lKVTCUnJuTzZJQsY0OyKULGNDshBP8AM1rulRRWWus9QeYzWbIdhcNDwQBUlduyHcKu3ZDuEAVJXbsh3Crt2Q7hAFSV27Idwq7dkO4QBUlduyHcKu3ZDuEAUmeVrndKgqyG4nDQcVhzrXQDkMkB/9k=\"},\"battery\":{\"photo\":\"data:image/jpeg;base64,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\",\"thumb\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQsJCAwLCgsODQwOEh4UEhEREiUbHBYeLCcuLisnKyoxN0Y7MTRCNCorPVM+QkhKTk9OLztWXFVMW0ZNTkv/2wBDAQ0ODhIQEiQUFCRLMisyS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0v/wAARCABgAGADASIAAhEBAxEB/8QAGwABAQACAwEAAAAAAAAAAAAAAAIEBQEDBgf/xAA3EAABAgIIBAQCCgMAAAAAAAABAAIDBAUREzJRcZGxBhIhYRUiMUFycwczNDVVZIGSsvA2oeH/xAAYAQEBAQEBAAAAAAAAAAAAAAAAAQIEA//EACoRAQACAgAEAwgDAAAAAAAAAAABAgMRBBIhMVGRoRMUM0FTcYGxssHR/9oADAMBAAIRAxEAPwD5y1vN2A9TgueYNutGZ6o/yta3tWVK0KtHYjQJaOxGgUogq0diNAlo7EaBSiCrR2I0CWjsRoFKIKtHYjQJaOxGgUogrmDrzRmOi4c3l7g+hxXCpnma5vasIEW+chspVRb5yGylAREQEREBERAREQFUK+MjspVQr4yOyBFvnIbKVUW+chspQF2ystFm4ohwW1u9TgBiupbKjSW0dSLm9HcjRXqrEbl7YKRkyat26z5Rs8II6GdlQfjXHhH52V/evWcH8CSFPUHDn5iZmYcR0R7S2Hy1dDV7harizhCNRFKNlqMl52bgGE15iWRd5iTWK2ir2Cbjwb9rh+n6y1HhH52V/euuYouLBgmMyJCjQ23jDdXUsIgtJBFRBqIPstnw+C+aiw6+j4TgR7H0VjU9HpijDmvGOKa389tYizKQoyLIMY6I9juc1DlrWGszGnLkx3x25bxqRVCvjI7KVUK+MjsjBFvnIbKVUW+chspQFsaP+7KR+Fu5WuWxo4V0bSIHU8jTVqrXu6eF+J+Lfxl9V+i//EIHzon8l61p6jNfLuC+N6LoKgIcjOMmTGbEe4mHDBFRNY91rOLONpmfpRsahZ6dlpUQmtLObk81ZrNQOSjmeWnvt0z81/8AIrO4b+8D8s7haxzi9xc4kucayT7lbLh8lk5EfV0ZCcT/AKVr3dfBdOIp92bxR9VL/Edl59Z1I0m+kGQ2uhNZyGvoa1gq2ncrx2ambPN6dun6FUK+MjspVQr4yOyy4yLfOQ2Uqot85DZSgLulJqJKRbSER1FRB9CMCulEaraazzVnUtj4nAPU0dL15f8AE8Tgfhsv/f0WuRXml7+95fGPKP8AGx8Tgfhsv/f0UR6Tc+C6DAgQpdj73IOpWCic0pPFZZjW/SI/oREUc4qhXxkdlKqFfGR2QH+ZrXdqipXLXcvcH1GK55Q664ZHoglFVm7AahLN2A1CCUVWbsBqEs3YDUIJRVZuwGoSzdgNQglFVm7AahLN2A1CCVTPK1zu1QTlDbzhkOq4c7m7AegwQf/Z\"},\"air buds\":{\"photo\":\"data:image/jpeg;base64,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\",\"thumb\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQsJCAwLCgsODQwOEh4UEhEREiUbHBYeLCcuLisnKyoxN0Y7MTRCNCorPVM+QkhKTk9OLztWXFVMW0ZNTkv/2wBDAQ0ODhIQEiQUFCRLMisyS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0v/wAARCABgAGADASIAAhEBAxEB/8QAHAABAQADAQEBAQAAAAAAAAAAAgABBAcDBQgG/8QAOxAAAQMBBgQDAwgLAAAAAAAAAQACAwQFERMyUXESMZGxIUFhBgciFBUzNVRyc5M0N1KBgoOys8HC8P/EABcBAQEBAQAAAAAAAAAAAAAAAAACAQP/xAAiEQEAAgICAgEFAAAAAAAAAAAAAQIDESFBEjFhUXHB4fD/2gAMAwEAAhEDEQA/AOctbxegHM6LPEG5Wjc+Kn/C1rfS8oqgsR2o6BWI7UdAipAsR2o6BWI7UdAipAsR2o6BWI7UdAipAsR2o6BWI7UdAipAuIOzNG48FhzeH1B5HVYSZ8TXN9Lwgpc52HZFKXOdh2RQSlKQS+o72atplH8rdZdUILr+LDPLW7nct73fQU1R7W0LKsNc0cTmNcPAvDSW/wDei7ig/Plm2FalqxuloKCeojbzexvw7X+a06iCWmmfDURPilYbnMe0gg+oX6Lhhjp4mxQxsjjbyaxtwH7lzf3wwUzZLNnAaKp/G113NzBddfsSg5wpSkElFnGx7IpRZxseyClznYdkUpc52HZFBKUpAo5HxSNkie5j2EOa5puII8wuvVdt2g33aMtRtQRXOhbfKGi+8v4SdL7lx9dRrP1Pxfgs/uhA/dJaVXWU1dTVM75YqcsMYeby3i4r/Hn5Lndv2jVWna1RPWTOlkD3MF/JrQTcAPIL+69zfO1f5X+y53Xfp1T+K/8AqKDxUpSCSizjY9kUos42PZBS5zsOyKUuc7Dsigkoo3TSsjZmeQAituyPrOn+9/hI9umKsXyVrPcw3XTMoHGGka3ib4PlcL3OPndoFvu9rLVdZLbNMrMBpvvwxxXX33X6Xr40v0r/ALx7oqpleTPebcTqIniI6/vq+1ZXtXalkulNNLGcVtxD4wbtCPVaXyptc/DrmtcXn6UABzSfNaShzCbZXPki3lM7373392vUQup53xPzMNxXmt63PrOb+HsForJ4lmakUy2pHUykos42PZFKLONj2WOSlznYdkUpc52HZFBL2oZhT1cMrsrHAnZeKkVW01tFo6fTrYDDM4843niY7yIK11imtCopmYbXNfH+w8cQXt87y/Z6b8tVw72jDefKLTHxrf5eS9qWB1RMGtyjxc7yaNVj53l+z035a8qi0aiojwyWsjPNkbeEFOGRXDWdzaZ+NfsbSnbU10srMpNw9QPBaylKXG95vabT7lJRZxseyKUWcbHsiU/4mtd6XFFZa7h9QeY1WeEOyuGx8EBUlhu0HUKw3aDqEBUlhu0HUKw3aDqEBUlhu0HUKw3aDqEBUlhu0HUKw3aDqEBSZ8LXO9LgrhDczhsPFYc7i9AOQ0Qf/9k=\"},\"outside part\":{\"photo\":\"data:image/jpeg;base64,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\",\"thumb\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQsJCAwLCgsODQwOEh4UEhEREiUbHBYeLCcuLisnKyoxN0Y7MTRCNCorPVM+QkhKTk9OLztWXFVMW0ZNTkv/2wBDAQ0ODhIQEiQUFCRLMisyS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0v/wAARCABgAGADASIAAhEBAxEB/8QAGwABAQADAQEBAAAAAAAAAAAAAAIBBAYFAwf/xAA8EAABAwEECAQCBQ0AAAAAAAABAAIDBAURElEGEyExMnGRsRQiQWEV0SM2oaTBFjM0UlVWcnN0gYSUsv/EABgBAQEBAQEAAAAAAAAAAAAAAAABAwQC/8QAHhEBAQADAAIDAQAAAAAAAAAAAAECAxESIRMx0UH/2gAMAwEAAhEDEQA/APzlrcXsBvOSziDeFo5naj/K1rfa8qV6Fax2Y6BNY7MdApRBWsdmOgTWOzHQKUQVrHZjoE1jsx0ClEFax2Y6BNY7MdApRBWIO4mjmNiw5uH3B3HNYVM8zXN9rwgS8Z5DspVS8Z5DspQEREBERAW/T2TO9wdLhihBF73OFxHstajgFRUMjdI2MOO9x+xbNtyudWuh4YobmsaNw2Kyeu11asMJru3ZOzvJP1mosiZji+AtmgvNzw8bB7rz1u2PM6KujYNrJTge30IK+VoU7aaqfGx7XtBN2E7tu4+6X67Dbhhlr+XXOe+WfjXVRcY5HspVRcY5Hso5SXjPIdlKqXjPIdlKAiL07CsWS2Jpvpo6amp2ayoqJeGNv4k+gQeYi6T4Jo6djNJ8TjuHgX7T1QWJo+0YZtJtXINj2eCecJ9Rfeg5u+43jevYmNHar2/TGKpuDb3N2SLc+C6N/vT9xf8ANaFu2I+yDTzRVMdXR1TS6nqYrwHXHaCPQjJWXjbVu8JcbOy/cXC2jsqYufOZqlt4Aa3YwryHOLnFzjeSbyVgkk3k3lEt6u3d5yY4zkn8FUXGOR7KVUXGOR7KMCXjPIdlKqXjPIdlKAuq0Xjhl0V0jZUT+HiPh8UmAvu859BvXKrpLC+pukv+N/2UGnFQWSJWFtt4iHC4eDeL/tVVVDZTqmZ0ls4Hl7i5vhHnCb919+1eRB+fj/jHdfSu/Tqj+a7uUG/8Psj9ufcn/Nerb0UEOhFjMpqnxMXi57pNWWX7vQrlF0lpfUGxf6yf8EHNoiICqLjHI9lKqLjHI9kCXjPIdlKqXjPIdlKAuk0Ulp6mz7Xsaaojppa9kZgllNzMbHX4SfS/Nc2iDpmaEWvE9r3OocLCHG6rZuH91U2hdq1Mz543UWrlcXtvq2A3HaNl65a4ZBLhkEHTfkLbH61D/uM+aaSmCgsSzLEbUxVNTTPkmqHQuxMY525oPqQuZuGQWUBERAVRcY5HspVRcY5HsgP8zWu9ripWWuw+4O8ZrOEO4XDkdiCUVat2Q6hNW7IdQglFWrdkOoTVuyHUIJRVq3ZDqE1bsh1CCUVat2Q6hNW7IdQglUzytc72uCYQ3icOQ2rDnYvYDcMkH//Z\"},\"accessories\":{\"photo\":\"data:image/jpeg;base64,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\",\"thumb\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQsJCAwLCgsODQwOEh4UEhEREiUbHBYeLCcuLisnKyoxN0Y7MTRCNCorPVM+QkhKTk9OLztWXFVMW0ZNTkv/2wBDAQ0ODhIQEiQUFCRLMisyS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0v/wAARCABgAGADASIAAhEBAxEB/8QAGwAAAwEBAQEBAAAAAAAAAAAAAAIGAQUEAwf/xAA9EAABAwEECAMEBQ0AAAAAAAABAAIDBAURUXEGEhMhMTKRsRQiYQcVQXQWUoGy0RcjMzQ1NkVic3WTlMH/xAAYAQEAAwEAAAAAAAAAAAAAAAAAAQIEA//EAB4RAQEBAAICAwEAAAAAAAAAAAABAgMRITESE4HB/9oADAMBAAIRAxEAPwD85a3W9AOJwW6wbytGZ3of5Wtb6XlKrBto7EdAjaOxHQJUIG2jsR0CNo7EdAlQgbaOxHQI2jsR0CVCBto7EdAjaOxHQJUIG1g7maMxuWObq+oPA4rEzPM1zfS8ICXnOQ7JU0vOch2SoBCEIBfemoqqrv8AC00893HZxl13Rd7RmyaJtBUW7bTS+z6Z2pHCDcaiX4NyW1mnltSuDKGVlnUzd0cFNG1oaM7t6Ccmglp5DHPE+J44te0tPQpFW0Omb60Ci0nhjtGif5TKWASxfzNIw6rk6UWIbCtMwMk2tLK0S00v14zw+1ByEIQgE0XOMj2SpoucZHsgJec5DslTS85yHZKgFi1YeBQV2l4FBo9o9ZTCT+YNW8gXBxed32jepJVvtBBvsHd/C4v+qSQCra+61tAKGrvIlsmU0zy4c4cQRdkLuKkgCeAJyVZQg/k0tMXG/wB4R/D0agk0III4gjMIQCaLnGR7JU0XOMj2QEvOch2Sppec5DslQC6tVVy0DKeGlLY2mJr3eUEuJxvXJXvtf9JT/LsUz01cOtY496zer4a627QddrVBdcLhe0G4dE1TK6rsvxEwaZo5dQPAuJF1+9c5e4fsKT5gfdUy2rcfNyck1nerZ1fdVFs23W6MQ2ZQWM6OlhfQxzyERNc6R7xeSSQcFzfp7pHdd7wF39CP8Funf65ZX9rp+xU0qsa40et6u0lqqiy7ZfHVUstNI8AxNaWOa28OaQBcVDDgFTez394XfKT/AHCplvAZINTRc4yPZKmi5xkeyAl5zkOyVNLznIdkqAXVqKZ1oMglp3xkNiaxzXOALSFylimV14+SZlzqdy/j3+6KrGL/ACBPVR+Eszw0j2GZ8uvqtN9wuu3rm3LU7i/28eZfhnq3x77/AJFratkS6UwWbXWVUUr2xUcdPLHLMI3xvYLjeDjeuf8AQW2PrUP+4z8VM3A8Qi4YBQzriwrFm0XqKi1LWqKSOGOmkY1sc7ZHyPc24AAKHG4BFwHwWoBNFzjI9kqaLnGR7IB/ma13pcUq1rtX1B4jFbqh3K4ZHcgVCbZuwHUI2bsB1CBUJtm7AdQjZuwHUIFQm2bsB1CNm7AdQgVCbZuwHUI2bsB1CBUzPK1zvS4I1Q3mcMhvWOdregHAYIP/2Q==\"},\"transparent case\":{\"photo\":\"data:image/jpeg;base64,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\",\"thumb\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQsJCAwLCgsODQwOEh4UEhEREiUbHBYeLCcuLisnKyoxN0Y7MTRCNCorPVM+QkhKTk9OLztWXFVMW0ZNTkv/2wBDAQ0ODhIQEiQUFCRLMisyS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0v/wAARCABgAGADASIAAhEBAxEB/8QAGwAAAgMBAQEAAAAAAAAAAAAAAAIBBAUDBgf/xAA6EAABAgMDCQUFCAMAAAAAAAABAAIDBAUGEXESEyExMlFhkbEiJDZ0oRU1QVKyFFVWcpSk0eEjgYL/xAAXAQEBAQEAAAAAAAAAAAAAAAAAAQMC/8QAGREBAQEBAQEAAAAAAAAAAAAAAAIBETFR/9oADAMBAAIRAxEAPwD5y1uVwA1ncpyg3ZaMTpQ/sta3heUq6DZx28cgjOO3jkEqEDZx28cgjOO3jkEqEDZx28cgjOO3jkEqEDZx28cgjOO3jkEqEDZQdtNGI0KHNyeIOo71CZnaa5vC8ICLtnAdEqaLtnAdEqAQhXaI1r61T2uALXTMMEH4jKCDXbZeUk4cP27WYNPmIjQ8S7YTor2g6sq7ZwR7Fs3+Kf2L/wCV2rdShS1pa4JiGYrnzLwHa7wDcGngsClyzZ2owoLuzDc4l9x1NGk+ivGtxMxNZXd33PjZ9i2b/FP7F/8AKkWYkZ4Oh0SuQZ6baC4S74LoLngfLfrPBY1OlYc7U4cHtCA55JN+kMGk+gXezzXvtDJmULmlscPYb9IAN/QKMmYQWkhwIINxB1hC07UNyLSVRtwF0y+8AXC+9ZiATQtsYHolTQtsYHogIu2cB0Spou2cB0SoBXqD78p3moX1hUVeoPvyneahfWEFi13imrebidVzpnd5CoTeo5sQGYv1+gK6Wu8U1bzcTquc73ejyMvqdGLph4x0N9AUwFM7vIVCb1EQxAZi/X6Aq9Y7u86JvUc9BgMxe8X+gKozvd6PIy+p0YumHjHQ30BV+n93iUCX1OjTbJh4xeA30BVFS13imreaidVkrWtd4pq3m4nVZKgE0LbGB6JU0LbGB6ICLtnAdEqaLtnAdEqAV6g+/Kd5qF9YVFXqD78p3moX1hBbtPCdHtfUoLBe6JOvaP8Ablwq3fK0ZeBpa1zZeHduHZV6tzTJK21SmHsL83NRS0D5rzceayabNtlJ5k1EYYhZe4AfNdoPPSgsVbvlaMvA0ta5svDu3Dsq2IrYtr5NsM/44M1BhMwa4D+VmU2bbKTzJqIwxCy9wA+a7QeeldKES6u08k3kzUMk/wDYQWLXeKat5uJ1WSta13imrebidVkoBNC2xgeiVNC2xgeiAi7ZwHRKmi7ZwHRKgFdoZDa3Ty4gATMIkn4doKkgEg3g3EfFBr2vBbaqrAgg/annTishemdaKl1NrH1+kOmZxjQ0zMvHMN0UAXDLHxPFL7Qsl9xz/wCs/pB5tX6A0ur1NDQSTNQtA/MFq+0LJfcc/wDrP6Tw7Q0ilkx6HRnwZ24hkeZjmJmuLW7+KDNtYQ61FWLSCDNRNI/MVlKXuc97nvcXOcbyTrJ3qEAmhbYwPRKmhbYwPRAP7TWu4XFKpa7J4g6xvU5IdsuGB0IFQmzbtw5hGbduHMIFQmzbtw5hGbduHMIFQmzbtw5hGbduHMIFQmzbtw5hGbduHMIFTM7LXO4XBGSG7ThgNKhzsrgBqG5B/9k=\"},\"ferrari silicon\":{\"photo\":\"data:image/jpeg;base64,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\",\"thumb\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQsJCAwLCgsODQwOEh4UEhEREiUbHBYeLCcuLisnKyoxN0Y7MTRCNCorPVM+QkhKTk9OLztWXFVMW0ZNTkv/2wBDAQ0ODhIQEiQUFCRLMisyS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0v/wAARCABgAGADASIAAhEBAxEB/8QAGgABAQEBAQEBAAAAAAAAAAAAAAIFBAEDB//EADUQAAIBAQYDBAgHAQEAAAAAAAABAgMEEzJRcbEREpEhMWF0BRUiNDWSk+EjQlJTVGPRQYH/xAAZAQEBAQEBAQAAAAAAAAAAAAAAAwQFAQL/xAAiEQEBAAAFBAMBAAAAAAAAAAAAAQIDERMxMnGBsSFRkeH/2gAMAwEAAhEDEQA/APzmMebwS73ke8yjhitX2ifsxjHw4sk+hV5LNdELyWa6IkAVeSzXRC8lmuiJAFXks10QvJZroiQBV5LNdELyWa6IkAVzKWKK1XYeSjy+Kfc8zwqHtRlHw4oBVxvRbElVcb0WxIAAAfex2KvbajhZ6bm0uLfHglqzs9Q23+j6qOmSuvRNjpU3ywqxlVqtd8nxOL8L9E/mX+E9beGzay8MkxS29/vw+nqG2/0fVRyWyw2iwyjG0U+XmwtPinoz7/hfon8y/wAO6zq99H22hNuVJUb6nx74tP8A4NbHu1l4/jDLL3/jCABRiCqWNaPYkqljWj2AVcb0WxJVXG9FsSAAAG5W+HWDy8tzPNCt8OsHl5bmeSnDoY+rxPUDRsXuts8nLczjRsXuts8nLcXgy+r99MIAFXPCqWNaPYkqljWj2AVcb0WxJVXG9FsSAAAG5W+HWDy8tzPNCt8OsHl5bmeSnDoY+rxPUDRsXuts8nLczjRsXuts8nLcXgy+r99MIAFXPCqWNaPYkqljWj2AVcb0WxJVXG9FsSAAAG5N8/omw1Y+1ThCVKfD8r4nFy0/3H8v3PhYrdXsM5OhJcJdkoyXGMtUdnr2t/Fsf0fuT0sbdzLxyW3S9vp8+Wn+4/l+522ZqFgt1Z8VSuLqLf5pNnN69rfxbH9H7nJbfSFotzjfSShDDCC4Rj/4NLTdy8HzLrezmABRiCqWNaPYkqljWj2AT9qMZeHBknsZcvin3rM95VLDJaPsAkFXcsl1Qu5ZLqgJBV3LJdULuWS6oCQVdyyXVC7lkuqAkFXcsl1Qu5ZLqgJKh7MZS8OCHKo4pLRdp5KXN4JdyyA//9k=\"},\"leather finishing case\":{\"photo\":\"data:image/jpeg;base64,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\",\"thumb\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQsJCAwLCgsODQwOEh4UEhEREiUbHBYeLCcuLisnKyoxN0Y7MTRCNCorPVM+QkhKTk9OLztWXFVMW0ZNTkv/2wBDAQ0ODhIQEiQUFCRLMisyS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0v/wAARCABgAGADASIAAhEBAxEB/8QAGwABAQADAQEBAAAAAAAAAAAAAAIBBAUGAwf/xAA2EAABAgIHBQcCBgMAAAAAAAABAAIDBQQREhMyUXEhMWGRsRYiIzQ1dLKT0UFSVGSBkpShwf/EABcBAQEBAQAAAAAAAAAAAAAAAAADAgH/xAAZEQEBAQEBAQAAAAAAAAAAAAAAATECERL/2gAMAwEAAhEDEQA/APzlrbXADeclm0G4WjU7Uf3WtbwrKlaFXjsxyCXjsxyClEFXjsxyCXjsxyClEFXjsxyCXjsxyClEFXjsxyCXjsxyClEFWg7E0ajYsObZ4g7jmsKmd5rm8KwgRcZ0HRSqi4zoOilAREQbNBoFJmEUw6LCLy0VuNdQaOJW92ZmH7f67VtRfAkcvgwiWMjsdGjEb3muoVrm+D+R/wDYfZT9txvyTWx2ZmH7f67VpU+XUqXPa2lQrFra1wNbXaEL6+D+R/8AYfZdKh+NK5hRohL4LYF/DDt7HA/gnvU08leeREVGBVCxjQ9FKqFjGh6IEXGdB0UqouM6DopQEREHoaX6VK/av+S5S6tL9KlftX/JcpS5xS6Lqy3ycw9i/wCS5S6st8nMPYv+SdYTXnkRFVMVQsY0PRSqhYxoeiBFxnQdFKqLjOg6KUBERB6Gl+lSv2r/AJLlLq0v0qV+1f8AJcpS5xS6Lqy3ycw9i/5LlLqy3ycw9i/5J1hNeeREVUxVCxjQ9FKqFjGh6IEXGdB0UqouM6DopQEREHpBdRZVKo0UvNGhtdBjmGAXMNda0A2h3MSuLFvrQu+4LNn8a9u9asvmVJlz3Oo7xZeKnscLTXahbvaOP+joH0B91L5sxv2UDZdfw641IubAvKmC1aq21bd1a3qDcQ5JMqQ4xAbq5YSBZdX/ANr/ANLR7Rx/0dA/xx91pzCZ0mYlgjuaGMwQ2Nstb/CfPVd9kaaIiqmKoWMaHopVQsY0PRAf3mtdwqKlZa6zxB3jNZsh2Fw0OxBKKrt2Q5hLt2Q5hBKKrt2Q5hLt2Q5hBKKrt2Q5hLt2Q5hBKKrt2Q5hLt2Q5hBKpnda53CoJZDcThoNqw51rgBuGSD/2Q==\"},\"display\":{\"photo\":\"data:image/jpeg;base64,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\",\"thumb\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAwICQsJCAwLCgsODQwOEh4UEhEREiUbHBYeLCcuLisnKyoxN0Y7MTRCNCorPVM+QkhKTk9OLztWXFVMW0ZNTkv/2wBDAQ0ODhIQEiQUFCRLMisyS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0v/wAARCABgAGADASIAAhEBAxEB/8QAGgABAQADAQEAAAAAAAAAAAAAAAIBAwQFB//EAC8QAAECAgcGBgMBAAAAAAAAAAEAAgMEERMyUXGRsRIhIjFhcwUVMzSBk0JUYyP/xAAXAQEBAQEAAAAAAAAAAAAAAAAAAgME/8QAJBEBAAECBAcBAQAAAAAAAAAAAAECEQMEgbESEyExM0FxUcH/2gAMAwEAAhEDEQA/APnLW7XQDmblnaDbLRid6P4Wtb0pKlUKrHXjIJWOvGQUogqsdeMglY68ZBSiCqx14yCVjrxkFKIKrHXjIJWOvGQUograDrTRiNyw5uz1B5G9YVM4mub0pCBFtnAaKVUW2cBopQEREG2WlY008sgsLiN5PIBdXk81/L7AtzzU+GyrGcIigvfR+RpXLuVWh01RhYVqaomZ6e7d+v5LZ5PNfy+wLmmpSNKOAjM2drkQaQflbdy65c1slNwn72Nh1jafxIuS0FEYWLPDTExP2/8AIeSiIpcwqhWxgdFKqFbGB0QIts4DRSqi2zgNFKAiIg9SY9jI9s6rS2BGcA5sKI4HkQwkLdMexke2dVUGY8RZCa2DFmxDA4QxzqPihbUrznk0jaHOZeM0EugxABzJYVvkvQnOw5I05P7JZHmJrZcKC173UEYFJL0JzsOSTJ35sa7PKREWKBVCtjA6KVUK2MDogRbZwGilVFtnAaKUBERB6kx7GR7Z1VQZjxFkJrYMWbEMDhDHOo+KFMx7GR7Z1Uw5+bhMDIc1HYxvJrYhAC2pXnPJpG0Ey6cigPmTMPDeTom0aM1cl6E52HKIs9NxmFkWajvYebXRCQfhXJehOdhySZPyxrs8pERYoFUK2MDopVQrYwOiBFtnAaKVUW2cBopQEREHqxBWeGykRu9rAWO6Glcu5a5WbjSjiYThQ600ikH4XT5vF/XlvrVXdNXKxbVVTabR6v26NW5dct/nJzkV25hh7AN5K0+bxf15b61zTc7Gmy2tIDW2WtFAHwlyjlYU8VM3n5ZoREUuYVQrYwOilVCtjA6ID+JrXdKCpWWu2eoPMXrOyHWXDA7kEoqq3XDMJVuuGYQSiqrdcMwlW64ZhBKKqt1wzCVbrhmEEoqq3XDMJVuuGYQSqZwtc7pQE2Q204YDesOdtdAOQuQf/9k=\"}}");
h=h.split(A).join("window.__anCatPhotos="+JSON.stringify(PHOTOS)+";");
return h})(h);

// ---- patch83
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
// 1. keep the invoice with the order, plus the delivery promise on the bill
rep("  markBilled(o.id,inv.invoiceNumber);",
"  try{ inv.websiteOrderCode=orderCode(o); inv.deliveryDays=o.deliveryDays||0; inv.deliveryDate=o.deliveryDate||''; inv.notes=(inv.notes||'')+' | delivery '+(o.deliveryDate||'') }catch(e){}\n  markBilled(o.id,inv.invoiceNumber);\n  o.inv=inv;\n  orders=orders.map(function(x){return x.id===o.id?Object.assign({},x,{inv:inv}):x});",'bill attach');
// 2. Send shares the PDF bill
rep("  if(waBtn)waBtn.onclick=function(){ window.open(waLink(o),'_blank') };",
"  if(waBtn)waBtn.onclick=function(){\n    var st2=null; try{ st2=window.__anStateGet&&window.__anStateGet() }catch(e){}\n    var inv=o.inv||null;\n    if(inv&&window.__noorSend){ window.__noorSend(inv,(st2&&st2.settings)||{}); return }\n    window.open(waLink(o),'_blank');\n  };",'send handler');
// 3. say what the button sends
rep("Order code #'+esc(orderCode(o))+' \\u00B7 opens WhatsApp with the message ready",
"PDF bill #'+esc((o.inv&&o.inv.invoiceNumber)||orderCode(o))+' \\u00B7 opens WhatsApp with the bill attached",'send caption');
return h})(h);

// ---- patch84
h=(function(h){
const A="  orders=orders.map(function(x){ return x.id===o.id?Object.assign({},x,{status:o.status,deliveryDays:o.deliveryDays,deliveryDate:o.deliveryDate,billed:x.billed}):x });\n";
const B="  orders=orders.map(function(x){ return x.id===o.id?Object.assign({},x,{status:o.status,deliveryDays:o.deliveryDays,deliveryDate:o.deliveryDate,billed:x.billed,inv:o.inv}):x });\n  if(days&&o.inv){ try{\n    o.inv.deliveryDays=days; o.inv.deliveryDate=o.deliveryDate;\n    var __iid=o.inv.id;\n    if(window.__anSetState)window.__anSetState(function(s){ return Object.assign({},s,{invoices:(s.invoices||[]).map(function(v){ return v.id===__iid?Object.assign({},v,{deliveryDays:days,deliveryDate:o.deliveryDate,notes:((v.notes||'')+' | delivery '+o.deliveryDate)}):v })}); });\n  }catch(e){} }\n";
const c=h.split(A).length-1;
if(c!==1) throw new Error('status sync anchor '+c);
h=h.split(A).join(B);
return h})(h);

// ---- patch85
h=(function(h){
const A="'display':'display','accessories':'accessories','back cover':'back cover','cover':'back cover'};";
const B="'display':'display','accessories':'accessories','back cover':'back cover','cover':'back cover',\n    'mat transparent case':'transparent case','matte transparent case':'transparent case','back pouch':'back cover',\n    'matte case':'matte finish','mat finish':'matte finish','tempered':'temper glass','glass':'temper glass',\n    'charger head':'charger','adaptor':'adapter','airbud':'air buds','airdopes':'air buds','earbuds':'air buds',\n    'battery health':'battery','folder':'display','screen':'display','lcd':'display','spare':'outside part',\n    'parts':'outside part','repair':'outside part','service':'outside part','silicone case':'silicon',\n    'printed case':'printed','glass case':'temper glass','leather case':'leather finishing case',\n    'red silicon':'ferrari silicon','ferrari':'ferrari silicon'};";
const c=h.split(A).length-1;
if(c!==1) throw new Error('alias anchor '+c);
h=h.split(A).join(B);
return h})(h);

// ---- patch86
h=(function(h){
const A='</body>';
if(h.split(A).length-1!==1) throw new Error('body anchor');
const SCRIPT=String.raw`<script>/* one text style, from Home */
(function(){
'use strict';
var HOSTS=['anOrders','anOrdersList','anOrderSheet','anGHHost','anweb','anWoSet','anps'];
function snap(el){
  var st=el.style; if(!st||!st.font)return;
  var m=/^\s*(\d+)?\s*(\d+)?\s*([\d.]+)px/.exec(st.font);
  var size=parseFloat(st.fontSize||0)||(m?parseFloat(m[3]):0);
  var weight=parseInt(st.fontWeight,10)||(m&&m[1]?parseInt(m[1],10):0);
  if(!size)return;
  var ns = size<=11.5 ? 12 : size<=13.5 ? 13 : size<=15 ? 13 : size<=17 ? 15 : size<=21 ? 19 : size<=26 ? 22 : 30;
  var nw = weight>=800 ? 800 : weight>=700 ? 700 : 600;
  if(parseFloat(st.fontSize)!==ns) st.fontSize=ns+'px';
  if(parseInt(st.fontWeight,10)!==nw) st.fontWeight=String(nw);
  if(!st.fontFamily) st.fontFamily='inherit';
  if(!st.lineHeight||st.lineHeight==='normal') st.lineHeight=(ns>=19?'1.2':'1.35');
}
function pass(){
  for(var i=0;i<HOSTS.length;i++){
    var host=document.getElementById(HOSTS[i]);
    if(!host)continue;
    var all=host.querySelectorAll('*');
    for(var j=0;j<all.length;j++) snap(all[j]);
  }
}
setInterval(pass,1500);
if(document.readyState==='complete')setTimeout(pass,1500); else window.addEventListener('load',function(){setTimeout(pass,1500)});
})();
</script>`;
h=h.split(A).join(SCRIPT+A);
return h})(h);

// ---- patch87
h=(function(h){
const A="host2.style.cssText='position:fixed;inset:0;z-index:2147483400;background:rgba(0,0,0,.72);display:flex;align-items:flex-end;justify-content:center';";
const B="host2.style.cssText='position:fixed;inset:0;z-index:2147483640;background:rgba(0,0,0,.72);display:flex;align-items:flex-end;justify-content:center';";
const c=h.split(A).length-1;
if(c!==1) throw new Error('sheet z-index anchor '+c);
h=h.split(A).join(B);
return h})(h);

// ---- patch88
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
// --- list rows and header
rep("      return '<button type=\"button\" data-loid=\"'+esc(o.id)+'\" style=\"width:100%;display:flex;align-items:center;gap:10px;text-align:left;background:var(--bg-input,#111);border:1px solid var(--border-subtle,#333);border-radius:14px;padding:12px;margin-top:8px;cursor:pointer\">'+\n        '<span style=\"flex:1;min-width:0\"><span style=\"display:block;font:800 13px/1.3 inherit;color:var(--text-primary,#fff)\">'+esc(o.name||'Customer')+'</span>'+\n        '<span style=\"display:block;font:400 11px/1.35 inherit;color:var(--text-muted,#8e929e);margin-top:2px\">'+esc(o.phone||'no phone')+' \\u00B7 '+n+' item'+(n===1?'':'s')+' \\u00B7 '+statusLabel(o)+'</span></span>'+\n        '<span style=\"font:900 13px/1 inherit;color:var(--accent,#FF1F8E)\">'+inr(o.total)+'</span></button>';",
"      return '<button type=\"button\" data-loid=\"'+esc(o.id)+'\" class=\"w-full min-h-[56px] px-4 py-3 rounded-[16px] bg-[var(--bg-input)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-left flex items-center gap-3.5 transition-all tap-tile mt-2.5\">'+\n        '<span class=\"flex-1 min-w-0\"><span class=\"block text-sm font-bold text-[var(--text-primary)] truncate\">'+esc(o.name||'Customer')+'</span>'+\n        '<span class=\"block text-xs text-[var(--text-muted)] mt-0.5 truncate\">'+esc(o.phone||'no phone')+' \\u00B7 '+n+' item'+(n===1?'':'s')+' \\u00B7 '+statusLabel(o)+'</span></span>'+\n        '<span class=\"text-sm font-extrabold text-[var(--accent)] font-mono tabular-nums\">'+inr(o.total)+'</span></button>';",
'list row');
rep("    host3.innerHTML='<div style=\"padding:16px 16px calc(20px + env(safe-area-inset-bottom))\">'+\n      '<div style=\"display:flex;align-items:center;gap:10px\">'+\n        '<button type=\"button\" id=\"anOLBack\" aria-label=\"Back\" style=\"width:40px;height:40px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);font:900 16px/1 inherit;cursor:pointer\">\\u2190</button>'+\n        '<div style=\"flex:1\"><div style=\"font:900 18px/1.15 inherit;color:var(--text-primary,#fff)\">Website Orders</div>'+\n        '<div style=\"font:400 12px/1.3 inherit;color:var(--text-muted,#8e929e);margin-top:2px\">Orders placed on your website</div></div></div>'+\n      '<div style=\"margin-top:14px\">'+(rows||'<div style=\"font:600 12px/1.5 inherit;color:var(--text-muted,#8e929e);padding:10px 0\">No website orders yet. New orders from your site will show here.</div>')+'</div></div>';",
"    host3.innerHTML='<div class=\"px-4 py-4 pb-[calc(20px+env(safe-area-inset-bottom))]\">'+\n      '<div class=\"flex items-center gap-3\">'+\n        '<button type=\"button\" id=\"anOLBack\" aria-label=\"Back\" class=\"w-10 h-10 rounded-2xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] flex items-center justify-center text-lg font-bold\">\\u2190</button>'+\n        '<div class=\"flex-1 min-w-0\"><h2 class=\"text-xl font-extrabold text-[var(--text-primary)] tracking-tight\">Website Orders</h2>'+\n        '<p class=\"text-xs text-[var(--text-muted)] mt-0.5\">Orders placed on your website</p></div></div>'+\n      '<div class=\"mt-3.5\">'+(rows||'<div class=\"glass-card p-5 text-sm text-[var(--text-secondary)]\">No website orders yet. New orders from your site will show here.</div>')+'</div></div>';",
'list header');
return h})(h);

// ---- patch89
h=(function(h){
const A=h.slice(h.indexOf("  host2.innerHTML='<div style=\"width:100%;max-width:520px"), h.indexOf("document.body.appendChild(host2);"));
if(!A) throw new Error('sheet markup not found');
const B="  host2.innerHTML='<div class=\"w-full max-w-[520px] max-h-[88vh] overflow-auto bg-[var(--bg-card-solid)] border border-[var(--border-subtle)] rounded-t-[20px] px-4 pt-4 pb-[calc(16px+env(safe-area-inset-bottom))]\">'+\n    '<h2 class=\"text-xl font-extrabold text-[var(--text-primary)] tracking-tight truncate\">'+esc(o.name||'Website order')+'</h2>'+\n    '<p class=\"text-xs text-[var(--text-muted)] mt-0.5\">'+esc(o.phone||'')+(o.address?' \\u00B7 '+esc(o.address):'')+'</p>'+\n    '<div class=\"mt-3\">'+lines+'</div>'+\n    (o.note?'<p class=\"text-sm text-[var(--text-secondary)] mt-2.5\">Note: '+esc(o.note)+'</p>':'')+\n    '<div class=\"flex items-center justify-between mt-3\"><span class=\"text-sm font-bold text-[var(--text-primary)]\">Total</span><span class=\"text-2xl font-extrabold text-[var(--accent)] font-mono tabular-nums\">'+inr(o.total)+'</span></div>'+\n    '<div class=\"mt-3.5 pt-3 border-t border-[var(--border-subtle)]\">'+\n      '<div class=\"text-xs text-[var(--text-muted)]\">Order status <span class=\"font-bold text-[var(--accent)]\">'+statusLabel(o)+'</span></div>'+\n      (o.deliveryDate?'<div class=\"text-sm text-[var(--text-secondary)] mt-1.5\">Delivery by '+esc(o.deliveryDate)+'</div>':'')+\n      '<div class=\"flex gap-2 mt-2.5\">'+\n        '<button type=\"button\" data-ost=\"confirmed\" class=\"accent-btn flex-1 min-h-[48px] rounded-[16px] text-sm font-bold\">Confirm order</button>'+\n        '<button type=\"button\" data-ost=\"cancelled\" class=\"flex-1 min-h-[48px] rounded-[16px] border border-[var(--border-subtle)] bg-transparent text-sm font-bold text-[var(--text-secondary)]\">Cancel order</button>'+\n      '</div>'+\n      '<div class=\"flex gap-2 mt-2\">'+\n        '<button type=\"button\" data-odays=\"2\" class=\"flex-1 min-h-[46px] rounded-[16px] border border-[var(--border-neon)] bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent)]\">Deliver in 2 days</button>'+\n        '<button type=\"button\" data-odays=\"3\" class=\"flex-1 min-h-[46px] rounded-[16px] border border-[var(--border-neon)] bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent)]\">Deliver in 3 days</button>'+\n      '</div>'+\n    '</div>'+\n    (String(o.status||'new')==='confirmed'?'<button type=\"button\" id=\"anOrderWa\" class=\"accent-btn w-full min-h-[52px] rounded-[16px] mt-3 text-base font-extrabold\">Send WhatsApp to customer</button>'+'<p class=\"text-xs text-[var(--text-muted)] mt-1.5 text-center\">PDF bill #'+esc((o.inv&&o.inv.invoiceNumber)||orderCode(o))+' \\u00B7 opens WhatsApp with the bill attached</p>':'')+\n    '<button type=\"button\" id=\"anOrderClose\" class=\"w-full min-h-[46px] rounded-[16px] border border-[var(--border-subtle)] bg-transparent text-sm font-bold text-[var(--text-secondary)] mt-2\">Close</button></div>';\n  ";
h=h.replace(A,B);
return h})(h);

// ---- patch90
h=(function(h){
const A="  o.status=status;\n  if(days){ o.deliveryDays=days; o.deliveryDate=fields.deliveryDate.stringValue }";
const ADD="  try{\n    var lf={status:{stringValue:status}};\n    var lm='updateMask.fieldPaths=status';\n    if(days){ lf.deliveryDate={stringValue:fields.deliveryDate.stringValue}; lm+='&updateMask.fieldPaths=deliveryDate' }\n    await fetch(BASE+'publicShops/'+shopKey+'/orderLookup/'+o.id+'?'+lm,{\n      method:'PATCH',\n      headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},\n      body:JSON.stringify({fields:lf})\n    });\n  }catch(e){}\n";
const c=h.split(A).length-1;
if(c!==1) throw new Error('status anchor count '+c);
h=h.split(A).join(ADD+A);
if(h.indexOf('/orderLookup/')<0) throw new Error('lookup write missing');
return h})(h);

// ---- patch91
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
// 1. bill() takes an optional delivery charge
rep('function bill(o,sheet){','function bill(o,sheet,charge){','bill signature');
// 2. put the charge into the existing extraCharges field
rep('  inv.subtotal=sub; inv.grandTotal=sub; inv.amountPaid=sub; inv.balanceDue=0;',
    '  var chg=Math.max(0,Number(charge)||0);\n  inv.subtotal=sub; inv.extraCharges=chg; inv.grandTotal=sub+chg; inv.amountPaid=sub+chg; inv.balanceDue=0;',
    'bill totals');
// 3. bill() hands the new total back
rep("  if(sheet)sheet.remove();\n  if(window.__noorToast) window.__noorToast('Bill '+inv.invoiceNumber+' saved');\n}",
    "  if(sheet)sheet.remove();\n  if(window.__noorToast) window.__noorToast('Bill '+inv.invoiceNumber+' saved');\n  return inv.grandTotal;\n}",
    'bill return');
// 4. setOrderStatus can carry the new total
rep('function setOrderStatus(o,status,days,sheet){','function setOrderStatus(o,status,days,sheet,total){','setOrderStatus signature');
rep('  var fields={status:{stringValue:status},statusUpdatedAt:{timestampValue:now.toISOString()}};',
    '  var fields={status:{stringValue:status},statusUpdatedAt:{timestampValue:now.toISOString()}};\n  if(total!=null){ fields.total={doubleValue:String(total)} }',
    'status fields');
// 5. the lookup doc carries the total too
rep("    var lm='updateMask.fieldPaths=status';\n    if(days){ lf.deliveryDate={stringValue:fields.deliveryDate.stringValue}; lm+='&updateMask.fieldPaths=deliveryDate' }",
    "    var lm='updateMask.fieldPaths=status';\n    if(days){ lf.deliveryDate={stringValue:fields.deliveryDate.stringValue}; lm+='&updateMask.fieldPaths=deliveryDate' }\n    if(total!=null){ lf.total={doubleValue:String(total)}; lm+='&updateMask.fieldPaths=total' }",
    'lookup mask');
// 6. keep the local order in step
rep('  o.status=status;\n  if(days){ o.deliveryDays=days; o.deliveryDate=fields.deliveryDate.stringValue }',
    '  o.status=status;\n  if(total!=null){ o.total=total }\n  if(days){ o.deliveryDays=days; o.deliveryDate=fields.deliveryDate.stringValue }',
    'local order');
rep('Object.assign({},x,{status:o.status,deliveryDays:o.deliveryDays,deliveryDate:o.deliveryDate,billed:x.billed,inv:o.inv})',
    'Object.assign({},x,{status:o.status,total:o.total,deliveryDays:o.deliveryDays,deliveryDate:o.deliveryDate,billed:x.billed,inv:o.inv})',
    'orders map');
// 7. the box in the order sheet, above Confirm
rep("      '<div class=\"flex gap-2 mt-2.5\">'+",
    "      '<div class=\"flex items-center gap-2 mt-2.5\">'+\n        '<label for=\"anOrderDel\" class=\"text-xs font-bold text-[var(--text-muted)]\">Delivery charge</label>'+\n        '<input id=\"anOrderDel\" type=\"number\" inputmode=\"decimal\" min=\"0\" step=\"1\" value=\"'+esc(o.deliveryCharge!=null?String(o.deliveryCharge):'')+'\" placeholder=\"0\" class=\"flex-1 min-h-[42px] rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] px-3 text-xs font-bold text-[var(--text-primary)] text-right\">'+\n      '</div>'+\n      '<div class=\"flex gap-2 mt-2.5\">'+",
    'sheet delivery box');
// 8. Confirm reads the box
rep("        bill(o,null);\n        setOrderStatus(o,'confirmed',0,host2);",
    "        var __chg=Number((document.getElementById('anOrderDel')||{}).value)||0;\n        var __nt=bill(o,null,__chg);\n        setOrderStatus(o,'confirmed',0,host2,__nt);",
    'confirm handler');
// 9. the PDF bill prints the charge as its own line
rep('t.gstAmount&&t.gstAmount>0&&$(`GST (${t.gstRatePercent||0}%)`,`+ ${z(t.gstAmount,!0)}`),',
    't.gstAmount&&t.gstAmount>0&&$(`GST (${t.gstRatePercent||0}%)`,`+ ${z(t.gstAmount,!0)}`),t.extraCharges>0&&$((t.source==="website"?"Delivery charge":"Extra charges"),`+ ${z(t.extraCharges,!0)}`,{color:"#0F172A"}),',
    'pdf totals');
// 10. the invoice validator must keep the field, or the bill loses it on save
rep('discountAmount:Pa(t.discountAmount),gstRatePercent:Pa(t.gstRatePercent),',
    'discountAmount:Pa(t.discountAmount),extraCharges:Pa(t.extraCharges),source:mt(t.source||"",20),websiteOrderCode:mt(t.websiteOrderCode||"",40),gstRatePercent:Pa(t.gstRatePercent),',
    'invoice validator');
return h})(h);

// ---- patch92
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
// 1. expose the screen setter the app already has
rep('[pe,At]=(0,$t.useState)("dashboard"),',
    '[pe,At]=(0,$t.useState)("dashboard"),__anTabX=(window.__anTab=function(t){At(t)}),',
    'tab setter');
// 2. go back to Home when the app is opened again
const A='</body>';
if(h.split(A).length-1!==1) throw new Error('body anchor');
const SCRIPT=String.raw`<script>/* open on Home */
(function(){
  var hiddenAt=0;
  function closeOurs(){
    ['anOrdersList','anOrderSheet','anweb','angh','angames','anSettings'].forEach(function(id){
      var e=document.getElementById(id); if(e) e.remove();
    });
  }
  function goHome(){
    try{
      closeOurs();
      if(window.__anTab) window.__anTab('dashboard');
      window.scrollTo(0,0);
    }catch(e){}
  }
  document.addEventListener('visibilitychange',function(){
    if(document.visibilityState==='hidden'){ hiddenAt=Date.now(); return }
    if(hiddenAt && Date.now()-hiddenAt>60000){ hiddenAt=0; setTimeout(goHome,250) }
  });
  window.addEventListener('pageshow',function(){ setTimeout(goHome,250) });
})();
</script>`;
h=h.split(A).join(SCRIPT+A);
return h})(h);

// ---- patch93
h=(function(h){
const A='categories:{arrayValue:{values:(function(){var seen={},out=[];((s.items)||[]).forEach(function(it){var n=it&&it.category!=null?String(it.category).trim():\'\';if(!n)return;var k=n.toLowerCase();if(seen[k])return;seen[k]=1;var ph=(window.__anCatPhoto?window.__anCatPhoto(n):{})||{};out.push({mapValue:{fields:{name:S(n),photo:S(ph.photo||\'\'),photoThumb:S(ph.thumb||\'\')}}})});return out})()}},';
const B='categories:{arrayValue:{values:(function(){var seen={},out=[];((s.items)||[]).forEach(function(it){var n=it&&it.category!=null?String(it.category).trim():\'\';if(!n)return;var k=n.toLowerCase();if(seen[k])return;seen[k]=1;var ph=(window.__anCatPhoto?window.__anCatPhoto(n):{})||{};out.push({mapValue:{fields:{name:S(n),photo:S(ph.photo||\'\'),photoThumb:S(ph.thumb||\'\')}}})});if(!out.length){try{var prev=JSON.parse(localStorage.getItem(\'noor_cat_cache_v1\')||\'[]\');if(prev&&prev.length)return prev}catch(e){}}try{localStorage.setItem(\'noor_cat_cache_v1\',JSON.stringify(out))}catch(e){}return out})()}},';
const c=h.split(A).length-1;
if(c!==1) throw new Error('categories anchor count '+c);
h=h.split(A).join(B);
if(h.indexOf('noor_cat_cache_v1')<0) throw new Error('guard missing');
return h})(h);

// ---- patch94
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
// 1a. expose the Website screen's tab setter
rep('window.__anWeb={open:open,close:close};',
    'window.__anWeb={open:open,close:close};\nwindow.__anWebTab=function(t){tab=t;paint()};',
    'web tab setter');
// 1b. Games switches tab directly
rep("  setTimeout(function(){\n    var b=document.querySelector('[data-tab=\"games\"]');\n    if(b)b.click();\n  },60);",
    "  try{ if(window.__anWebTab) window.__anWebTab('games'); else setTimeout(function(){var b=document.querySelector('[data-tab=\"games\"]');if(b)b.click()},300) }catch(e){}",
    'games open');
// 2. publish with a mask and never send an empty categories array
rep("    await fetch(base,{method:'PATCH',headers:H,body:JSON.stringify(buildShop(st,photos))});",
    "    var shopBody=buildShop(st,photos);\n    try{\n      var cv=(shopBody.fields.categories||{}).arrayValue||{};\n      if(!((cv.values||[]).length)){ delete shopBody.fields.categories }\n    }catch(e){}\n    var smask=Object.keys(shopBody.fields||{}).map(function(k){return 'updateMask.fieldPaths='+k}).join('&');\n    await fetch(base+'?'+smask,{method:'PATCH',headers:H,body:JSON.stringify(shopBody)});",
    'publish mask');
// 3. Home on every return
rep("    if(hiddenAt && Date.now()-hiddenAt>60000){ hiddenAt=0; setTimeout(goHome,250) }",
    "    if(!hiddenAt)return;\n    hiddenAt=0;\n    try{ if(document.querySelector('[role=\"dialog\"]')||document.querySelector('[aria-modal=\"true\"]'))return }catch(e){}\n    setTimeout(goHome,250)",
    'home on every return');
// 4. the real bug: the categories derive read settings.items, which never exists
rep('((s.items)||[]).forEach(function(it){var n=it&&it.category',
    '((st.items)||[]).forEach(function(it){var n=it&&it.category',
    'categories derive source');
return h})(h);

// ---- patch95
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
// 1. expose the drawer setter
rep('_anOM=(window.__anOM=()=>et(!0)),',
    '_anOM=(window.__anOM=()=>et(!0)),__anMenuX=(window.__anMenu=function(v){et(!!v)}),',
    'menu setter');
// 2. closing the drawer is part of going Home
rep("      closeOurs();\n      if(window.__anTab) window.__anTab('dashboard');",
    "      closeOurs();\n      if(window.__anMenu) window.__anMenu(false);\n      if(window.__anTab) window.__anTab('dashboard');",
    'goHome menu');
// 3. run the reset the moment the page is restored, then again just after
rep("  window.addEventListener('pageshow',function(){ setTimeout(goHome,250) });",
    "  window.addEventListener('pageshow',function(){ goHome(); setTimeout(goHome,250); setTimeout(goHome,900) });",
    'pageshow');
return h})(h);

// ---- patch96
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
// 1. owner check: only an explicitly active non-owner blocks the screen
rep("    if(u) return u.role==='owner';\n    for(var j=0;j<us.length;j++) if(us[j].role==='owner') return false;\n    return true;",
    "    if(u) return u.role==='owner';\n    return true;",
    'isOwner');
// 2. watchdog in the startup script
rep("  window.addEventListener('pageshow',function(){ goHome(); setTimeout(goHome,250); setTimeout(goHome,900) });",
    "  window.addEventListener('pageshow',function(){ goHome(); setTimeout(goHome,250); setTimeout(goHome,900) });\n  var touched=false;\n  ['pointerdown','touchstart','keydown','wheel'].forEach(function(ev){ window.addEventListener(ev,function(){touched=true},{passive:true,capture:true}) });\n  var watchUntil=Date.now()+4000;\n  var iv=setInterval(function(){\n    if(Date.now()>watchUntil||touched){ clearInterval(iv); return }\n    var drawer=document.querySelector('.fixed.inset-0.z-50');\n    if(drawer){ goHome() }\n  },300);",
    'watchdog');
return h})(h);

// ---- patch97
h=(function(h){
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' anchor count '+c);
  h=h.split(a).join(b);
}
// 1. boot guard in the head: hide any full-screen drawer while the app mounts
const HEAD='<head>';
rep(HEAD, HEAD+'<script>try{document.documentElement.setAttribute("data-anboot","1");setTimeout(function(){try{document.documentElement.removeAttribute("data-anboot")}catch(e){}},3000)}catch(e){}</script><style>html[data-anboot] .fixed.inset-0.z-50{display:none!important}</style>','boot guard');
// 2. re-assert Home while the app mounts
rep("  var watchUntil=Date.now()+4000;",
    "  [0,300,1000,2000,3000].forEach(function(ms){ setTimeout(function(){ if(!touched){ try{goHome()}catch(e){} } }, ms) });\n  var watchUntil=Date.now()+4000;",
    'boot resets');
return h})(h);

// ---- patch98
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor: '+a.slice(0,90)); h=h.replace(a,()=>b)}
rep('jr=window.__ANSHOP||LEG,__ns=', 'jr=window.__ANSHOP||LEG,__anOwnerGate=(window.__anVerifiedShopOwner=function(){try{const u=oh().auth.currentUser;return !!(u&&u.emailVerified===true&&Mr(u.email)&&Mr(u.email)===Mr(jr))}catch(e){return false}}),__ns=');
const a=h.indexOf('function isOwner(st){'); const b=h.indexOf('\nfunction mk(',a); if(a<0||b<=a)throw Error('owner anchor');
h=h.slice(0,a)+"function isOwner(){\n  return typeof window.__anVerifiedShopOwner==='function'&&window.__anVerifiedShopOwner()===true;\n}"+h.slice(b);
rep('async function fbCtx(){\n  var fb=',"async function fbCtx(){\n  if(!isOwner())return null;\n  var fb=");
rep('function open(state){\n  if(!state||!state.settings)', 'function open(state,initialTab){\n  if(!state||!state.settings)');
rep("  q=''; tab='shop';", "  q=''; tab=initialTab==='games'?'games':'shop';");
rep('  paint(); refreshList();\n}\nfunction close(){ if(host)host.innerHTML',"  paint(); refreshList(); if(tab==='games')loadResults();\n}\nfunction close(){ if(host)host.innerHTML");
rep("window.__anWebTab=function(t){tab=t;paint()};\n",'');
const start=h.indexOf('window.__anGames={open:function(st){'),end=h.indexOf('/* ===== Game History screen',start);
if(start<0||end<start)throw Error('games anchor');
h=h.slice(0,start)+"window.__anGames={open:function(st){open(st||(window.__anStateGet&&window.__anStateGet()),'games')}};\n"+h.slice(end);
rep("function save(){\n  grab();","function save(){\n  if(!isOwner()){toast('Only the verified shop owner can save Website settings.');return}\n  grab();");
rep('    cod:D.cod||{}, updatedAt:', '    cod:D.cod||{}, codEnabled:D.codEnabled, hiddenItems:{...D.hiddenItems}, hiddenCategories:{...D.hiddenCategories}, updatedAt:');
rep('cod:Object.assign({},w.cod||{}),\n    games:', 'cod:Object.assign(Object.create(null),w.cod||{}), codEnabled:w.codEnabled!==false,\n    hiddenItems:Object.assign(Object.create(null),w.hiddenItems||{}), hiddenCategories:Object.assign(Object.create(null),w.hiddenCategories||{}),\n    games:');
rep("      card('Cash on delivery',\n",`      card('Cash on delivery',
        websiteSwitch('w_cod_master','Cash on delivery',D.codEnabled)+
`);
rep("        '<div id=\"w_list\" style=\"margin-top:10px;max-height:280px;overflow:auto\"></div>')+",`        '<div id="w_list" style="margin-top:10px;max-height:280px;overflow:auto"></div>')+
      card('Show on website',
        '<div style="color:var(--text-muted);margin-top:6px">Switch off a category to hide all its items, or switch off individual items.</div>'+
        '<div id="w_vis_cats" style="max-height:240px;overflow:auto"></div>'+
        '<input id="w_vq" type="search" value="'+esc(q)+'" placeholder="Search model, colour, brand or category" class="w-full min-h-[42px] rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] px-3 text-xs font-bold text-[var(--text-primary)] mt-2">'+
        '<div id="w_vis_items" style="max-height:280px;overflow:auto"></div>')+`);
rep('function refreshList(){\n  var box=',`function websiteSwitch(id,label,on,attr){
  return '<label style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--border-subtle,#222)">'+
    '<input type="checkbox" id="'+id+'" '+(attr||'')+' '+(on?'checked':'')+' style="width:20px;height:20px;accent-color:#FF1F8E;flex:none">'+
    '<span style="flex:1;min-width:0;font:600 12px/1.35 inherit;color:var(--text-primary,#fff)">'+esc(label)+'</span></label>';
}
function refreshVisibility(){
  var cb=document.getElementById('w_vis_cats'), ib=document.getElementById('w_vis_items');
  if(!cb||!ib)return;
  var all=(S.items||[]).filter(function(i){return i&&!i.isService}), cats=new Map(), term=String(q||'').trim().toLowerCase();
  all.forEach(function(i){var c=String(i.category||'').trim(); if(c&&!cats.has(c.toLowerCase()))cats.set(c.toLowerCase(),c)});
  cb.innerHTML=Array.from(cats).map(function(p,k){return websiteSwitch('w_vcat_'+k,p[1],!D.hiddenCategories[p[0]],'data-vcat="'+esc(p[0])+'"')}).join('');
  var list=all.filter(function(i){return [i.model,i.color,i.brand,i.category].join(' ').toLowerCase().includes(term)});
  ib.innerHTML=list.slice(0,60).map(function(i,k){var catOff=!!D.hiddenCategories[String(i.category||'').trim().toLowerCase()];return websiteSwitch('w_vi_'+k,[i.model,i.color,i.brand,i.category,catOff?'Category off':''].filter(Boolean).join(' · '),!D.hiddenItems[i.id],'data-vitem="'+esc(i.id)+'"')}).join('')+(list.length>60?'<p class="text-xs text-[var(--text-muted)]">Use search to find more items.</p>':'');
  cb.querySelectorAll('[data-vcat]').forEach(function(e){e.onchange=function(){var k=e.getAttribute('data-vcat');if(e.checked)delete D.hiddenCategories[k];else D.hiddenCategories[k]=true;refreshVisibility()}});
  ib.querySelectorAll('[data-vitem]').forEach(function(e){e.onchange=function(){var k=e.getAttribute('data-vitem');if(e.checked)delete D.hiddenItems[k];else D.hiddenItems[k]=true}});
}
function refreshList(){
  refreshVisibility();
  var box=`);
rep("  if(lq)lq.addEventListener('input',function(){q=lq.value;refreshList()});",`  if(lq)lq.addEventListener('input',function(){q=lq.value;var x=document.getElementById('w_vq');if(x)x.value=q;refreshList()});
  var vq=document.getElementById('w_vq');if(vq)vq.addEventListener('input',function(){q=vq.value;if(lq)lq.value=q;refreshList()});
  var cm=document.getElementById('w_cod_master');if(cm)cm.onchange=function(){D.codEnabled=cm.checked};`);
rep('function buildItems(st,photos){\n  var out=[];',`function websiteHidden(it,w){
  return !!((w.hiddenItems&&Object.prototype.hasOwnProperty.call(w.hiddenItems,it.id)&&w.hiddenItems[it.id]===true)||(w.hiddenCategories&&Object.prototype.hasOwnProperty.call(w.hiddenCategories,String(it.category||'').trim().toLowerCase())&&w.hiddenCategories[String(it.category||'').trim().toLowerCase()]===true));
}
function publicItemId(id){return String(id||'').replace(/[^A-Za-z0-9_-]/g,'')}
function buildItems(st,photos){
  var out=[], w=(st&&st.settings&&st.settings.website)||{};`);
rep("    if(!it||it.isService)return;\n    var price=Number(it.sellingPrice)||0;", "    if(!it||it.isService||websiteHidden(it,w))return;\n    var price=Number(it.sellingPrice)||0;");
rep("      category:S(it.category||''), price:N(price), pieces:I(it.pieces),\n      updatedAt:TS()", "      category:S(it.category||''), price:N(price), pieces:I(it.pieces),\n      codEligible:{booleanValue:!!(w.cod&&Object.prototype.hasOwnProperty.call(w.cod,it.id)&&w.cod[it.id]===true)},\n      updatedAt:TS()");
rep("out.push({id:String(it.id||'').replace(/[^A-Za-z0-9_-]/g,''), fields:f});",'if(publicItemId(it.id))out.push({id:publicItemId(it.id), fields:f});');
rep('      pieces:x.fields.pieces,hasPhoto:', '      pieces:x.fields.pieces,codEligible:x.fields.codEligible,hasPhoto:');
rep('    deliveryCharge:N(w.deliveryCharge||0),\n    items:', '    deliveryCharge:N(w.deliveryCharge||0),\n    codEnabled:{booleanValue:w.codEnabled!==false},\n    items:');
const cs=h.indexOf('    categories:{arrayValue:{values:(function(){var seen={},out=[]'); const ce=h.indexOf('\n    game:',cs);
if(cs<0||ce<0)throw Error('categories anchor');
h=h.slice(0,cs)+`    categories:{arrayValue:{values:(function(){
      var seen=new Set(),out=[];
      items.forEach(function(it){var n=String(it.fields.category.stringValue||'').trim(), k=n.toLowerCase();if(!k||seen.has(k))return;seen.add(k);
        var ph=(window.__anCatPhoto?window.__anCatPhoto(n):{})||{};out.push({mapValue:{fields:{name:S(n),photo:S(ph.photo||''),photoThumb:S(ph.thumb||'')}}})});
      return out;
    })()}},`+h.slice(ce);
rep("+'|q'+qs+'|g'+JSON.stringify((st&&st.settings&&st.settings.games)||{});", "+'|q'+qs+'|g'+JSON.stringify((st&&st.settings&&st.settings.games)||{})+'|w'+JSON.stringify((st&&st.settings&&st.settings.website)||{});");
rep("  if(running)return false;\n  running=true;", "  if(running||!window.__anVerifiedShopOwner||!window.__anVerifiedShopOwner())return false;\n  running=true;");
const ps=h.indexOf('    var shopBody=buildShop(st,photos);'); const pe=h.indexOf('    lastHash=hashOf(st);',ps);
if(ps<0||pe<0)throw Error('publisher anchor');
h=h.slice(0,ps)+`    if(!st||!Array.isArray(st.items))return false;
    var w=(st.settings&&st.settings.website)||{}, items=buildItems(st,photos), want=new Set(items.map(function(x){return x.id}));
    var old=await fetch(base,{headers:H});
    if(!old.ok&&old.status!==404)throw Error('Could not read current catalogue');
    var previous=old.ok?(await old.json()).fields||{}:{};
    var oldItems=((previous.items||{}).arrayValue||{}).values||[];
    var shopBody=buildShop(st,photos);
    var have=new Set();
    var hideIds=new Set(Object.keys(w.hiddenItems||{}).filter(function(id){return w.hiddenItems[id]===true}).map(publicItemId));
    oldItems.forEach(function(d){var f=(d.mapValue||{}).fields||{}, id=(f.id||{}).stringValue;if(id){have.add(publicItemId(id)); if(websiteHidden({id:id,category:(f.category||{}).stringValue},w))hideIds.add(publicItemId(id))}});
    st.items.forEach(function(it){if(it&&websiteHidden(it,w))hideIds.add(publicItemId(it.id))});
    if(st.items.length===0&&oldItems.length&&hideIds.size)throw Error('Stock has not loaded');
    // Explicit hidden IDs are deleted directly, even when listing is unavailable.
    for(var id of hideIds){
      if(!id||want.has(id))continue;
      var deleted=await fetch(base+'/items/'+id,{method:'DELETE',headers:H});
      if(!deleted.ok&&deleted.status!==404)throw Error('Could not remove hidden item');
      have.delete(id);
    }
    // Do not replace a nonempty public catalogue from an empty local state.
    if(st.items.length===0&&oldItems.length){
      delete shopBody.fields.items;delete shopBody.fields.categories;delete shopBody.fields.topSelling;have.clear();
    }
    for(var id of have){
      if(!id||want.has(id))continue;
      var removed=await fetch(base+'/items/'+id,{method:'DELETE',headers:H});
      if(!removed.ok&&removed.status!==404)throw Error('Could not remove stale item');
    }
    var smask=Object.keys(shopBody.fields).map(function(k){return 'updateMask.fieldPaths='+encodeURIComponent(k)}).join('&');
    var updated=await fetch(base+'?'+smask,{method:'PATCH',headers:H,body:JSON.stringify(shopBody)});
    if(!updated.ok)throw Error('Could not publish catalogue');
    for(var m=0;m<items.length;m++){
      var saved=await fetch(base+'/items/'+items[m].id,{method:'PATCH',headers:H,body:JSON.stringify({fields:items[m].fields})});
      if(!saved.ok)throw Error('Could not publish item');
    }
`+h.slice(pe);
rep("    push(st,photos);\n  },15000);", "    push(st,photos).then(function(ok){if(!ok&&window.__noorToast)window.__noorToast('Website changes could not be published. Open Website and save again.');});\n  },15000);");

return h})(h);

// ---- patch99
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor: '+a.slice(0,90));h=h.replace(a,()=>b)}
rep("        '<div style=\"font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e)\">These come from your stock. Add stock with a category name and it appears on your site by itself.</div>'+\n        '<div id=\"w_cats\" data-readonly=\"1\"></div>');",`        '<div style="font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e)">Categories come from your stock. Change the name or photo customers see without changing your stock.</div>'+websiteCategoryRows());`);
rep('function websiteSwitch(id,label,on,attr){',`function safeCategoryPhoto(s){return /^data:image\\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(String(s||''))?String(s):''}
function websiteCategoryRows(){
  var seen=new Set();
  return (S.items||[]).filter(function(i){if(!i||i.isService)return false;var k=String(i.category||'').trim().toLowerCase();if(!k||seen.has(k))return false;seen.add(k);return true}).map(function(i,n){
    var name=String(i.category).trim(), key=name.toLowerCase(), ed=D.categoryDisplay[key]||{}, base=(window.__anCatPhoto&&window.__anCatPhoto(name))||{};
    return '<div class="mt-3 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3" data-category-editor="'+esc(key)+'">'+
      '<div class="text-xs text-[var(--text-muted)]">Stock category: '+esc(name)+'</div>'+
      field('Website category name','w_cn_'+n,ed.name||'',name,'text')+
      imgRow('Category photo','w_cp_'+n,safeCategoryPhoto(ed.photo)||base.thumb||'',64)+
    '</div>';
  }).join('');
}
function websiteSwitch(id,label,on,attr){`);
rep("  var cm=document.getElementById('w_cod_master');if(cm)cm.onchange=function(){D.codEnabled=cm.checked};",`  var cm=document.getElementById('w_cod_master');if(cm)cm.onchange=function(){D.codEnabled=cm.checked};
  host.querySelectorAll('[data-category-editor]').forEach(function(row,n){
    var key=row.getAttribute('data-category-editor'), original=row.querySelector('input[type=text]'), base='w_cp_'+n;
    var picker=document.getElementById(base+'_file'), preview=document.getElementById(base+'_box');
    var ed=D.categoryDisplay[key]||{name:'',photo:'',thumb:''};
    original.maxLength=80;
    original.oninput=function(){ed.name=original.value.trim();if(ed.name||ed.photo)D.categoryDisplay[key]=ed;else delete D.categoryDisplay[key]};
    document.getElementById(base+'_up').onclick=function(){picker.click()};
    document.getElementById(base+'_rm').onclick=function(){grab();ed.photo='';ed.thumb='';if(ed.name)D.categoryDisplay[key]=ed;else delete D.categoryDisplay[key];paint()};
    picker.onchange=function(){var f=picker.files&&picker.files[0];if(!f)return;
      compressFile(f,384,20000,function(pic){if(!safeCategoryPhoto(pic)||pic.length>20000){toast('Try a smaller category photo.');return}
        compressFile(f,128,4500,function(thumb){if(!safeCategoryPhoto(thumb)||thumb.length>4500){toast('Try a smaller category photo.');return}
          ed.photo=pic;ed.thumb=thumb;D.categoryDisplay[key]=ed;
          preview.innerHTML='<img src="'+esc(thumb)+'" style="width:100%;height:100%;object-fit:cover" alt="Category photo">';
        });
      });
    };
  });`);
rep('hiddenCategories:{...D.hiddenCategories}, updatedAt:', 'hiddenCategories:{...D.hiddenCategories}, categoryDisplay:{...D.categoryDisplay}, updatedAt:');
rep('hiddenCategories:Object.assign(Object.create(null),w.hiddenCategories||{}),\n    games:', 'hiddenCategories:Object.assign(Object.create(null),w.hiddenCategories||{}), categoryDisplay:Object.assign(Object.create(null),w.categoryDisplay||{}),\n    games:');
rep("      items.forEach(function(it){var n=String(it.fields.category.stringValue||'').trim(), k=n.toLowerCase();if(!k||seen.has(k))return;seen.add(k);\n        var ph=(window.__anCatPhoto?window.__anCatPhoto(n):{})||{};out.push({mapValue:{fields:{name:S(n),photo:S(ph.photo||''),photoThumb:S(ph.thumb||'')}}})});",`      items.forEach(function(it){var n=String(it.fields.category.stringValue||'').trim(), k=n.toLowerCase();if(!k||seen.has(k))return;seen.add(k);
        var ph=(window.__anCatPhoto?window.__anCatPhoto(n):{})||{}, edits=w.categoryDisplay||{}, ed=Object.prototype.hasOwnProperty.call(edits,k)?edits[k]||{}:{};
        var label=String(ed.name||'').trim().slice(0,80)||n;
        out.push({mapValue:{fields:{key:S(k),name:S(n),displayName:S(label),photo:S(ed.photo||ph.photo||''),photoThumb:S(ed.thumb||ph.thumb||'')}}})});`);

return h})(h);

// ---- patch100
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor: '+a.slice(0,90));h=h.replace(a,()=>b)}
const common=`
function policyFields(w){
  var sm=function(s){return {stringValue:String(s||'')}};
  var arr=function(a){return {arrayValue:{values:a}}};
  var keys=function(o){return Object.keys(o||{}).filter(function(k){return o[k]===true})};
  var display=Object.entries(w.categoryDisplay||{}).map(function(e){var c=e[1]||{};return {mapValue:{fields:{key:sm(e[0]),name:sm(c.name),photo:sm(c.photo),photoThumb:sm(c.thumb)}}}});
  return {codEnabled:{booleanValue:w.codEnabled!==false},codDefault:{booleanValue:!w.cod||!keys(w.cod).length},codItemIds:arr(keys(w.cod).map(sm)),hiddenItemIds:arr(keys(w.hiddenItems).map(sm)),hiddenCategories:arr(keys(w.hiddenCategories).map(sm)),categoryOverrides:arr(display),updatedAt:{timestampValue:new Date().toISOString()}};
}
function unpackPolicy(f){
  var m=function(x){return ((x||{}).mapValue||{}).fields||{}};
  var arr=function(x){return ((x||{}).arrayValue||{}).values||[]};
  var val=function(x){return (x||{}).stringValue||''};
  var bmap=function(x){return Object.fromEntries(arr(x).map(function(v){return [val(v),true]}))};
  var display=Object.fromEntries(arr(f.categoryOverrides).map(function(v){var c=m(v);return [val(c.key),{name:val(c.name),photo:val(c.photo),thumb:val(c.photoThumb)}]}));
  return {codEnabled:!f.codEnabled||f.codEnabled.booleanValue!==false,cod:bmap(f.codItemIds),hiddenItems:bmap(f.hiddenItemIds),hiddenCategories:bmap(f.hiddenCategories),categoryDisplay:display};
}
async function readPolicy(base,H){
  var r=await fetch(base+'/siteSettings/current',{headers:H});
  if(r.status===404)return null;
  if(!r.ok)throw Error('Could not read website policy');
  var j=await r.json();if(!j.updateTime)throw Error('Policy revision unavailable');return {value:unpackPolicy(j.fields||{}),updateTime:j.updateTime};
}
async function writePolicy(base,H,w,previous){
  var p=previous&&previous.updateTime?'currentDocument.updateTime='+encodeURIComponent(previous.updateTime):'currentDocument.exists=false';
  var r=await fetch(base+'/siteSettings/current?'+p,{method:'PATCH',headers:H,body:JSON.stringify({fields:policyFields(w)})});
  if(!r.ok)throw Error('Could not save website policy');
  var j=await r.json();if(!j.updateTime)throw Error('Policy revision unavailable');return {value:unpackPolicy(j.fields||{}),updateTime:j.updateTime};
}
`;
rep('function websiteHidden(it,w){',common+`\nwindow.__anWebsitePolicy={read:readPolicy,write:writePolicy};
function websiteHidden(it,w){`);
const a="    var w=(st.settings&&st.settings.website)||{}, items=buildItems(st,photos), want=new Set(items.map(function(x){return x.id}));";
rep(a,`    var w=(st.settings&&st.settings.website)||{}, policy=await readPolicy(base,H);
    if(policy){w=Object.assign({},w,policy.value);st=Object.assign({},st,{settings:Object.assign({},st.settings,{website:w})})}
    var items=buildItems(st,photos), want=new Set(items.map(function(x){return x.id}));`);
rep("var S=null, D=null, tab='shop', q='', host=null;", "var S=null, D=null, tab='shop', q='', host=null, policySnapshot=null, policyReady=false, policyLoading=false, policyLoadSeq=0;");
rep("function save(){\n  if(!isOwner()", "async function save(){\n  if(!isOwner()");
rep('  harvestQuestions();\n  var games=D.games||{};',`  harvestQuestions();
  var games=D.games||{};
  if(tab==='shop'){
    if(!policyReady||policyLoading){toast('Website controls are not ready. Reopen Website and try again.');return}
    var saveBtn=document.getElementById('w_save');if(saveBtn)saveBtn.disabled=true;
    try{
      var c=await fbCtx();if(!c)throw Error('No verified owner session');
      var H={'Authorization':'Bearer '+c.tok,'Content-Type':'application/json'};
      policySnapshot=await window.__anWebsitePolicy.write(FB_BASE+'publicShops/'+c.shop,H,website,policySnapshot);
    }catch(e){toast('Website controls could not be saved. Reopen Website and try again.');return}
    finally{if(saveBtn)saveBtn.disabled=false}
  }`);
rep("  paint(); refreshList(); if(tab==='games')loadResults();",`  policySnapshot=null;policyReady=false;policyLoading=true;var seq=++policyLoadSeq;
  paint(); refreshList(); if(tab==='games')loadResults();
  (async function(){try{
    var c=await fbCtx();if(!c)throw Error('No verified owner session');
    var p=await window.__anWebsitePolicy.read(FB_BASE+'publicShops/'+c.shop,{'Authorization':'Bearer '+c.tok});
    if(seq!==policyLoadSeq)return;
    policySnapshot=p; if(p){Object.assign(D,p.value);['cod','hiddenItems','hiddenCategories','categoryDisplay'].forEach(function(k){D[k]=Object.assign(Object.create(null),D[k])})}
    policyReady=true;
  }catch(e){if(seq===policyLoadSeq)toast('Could not load website controls.')}
  finally{if(seq===policyLoadSeq){policyLoading=false;if(host&&host.firstElementChild&&tab==='shop'){grab();paint()}}}})();`);
rep("function close(){ if(host)host.innerHTML=''; }", "function close(){ policyLoadSeq++;if(host)host.innerHTML=''; }");
rep("var sv=document.getElementById('w_save'); if(sv)sv.addEventListener('click',save);", "var sv=document.getElementById('w_save'); if(sv){sv.disabled=tab==='shop'&&!policyReady;sv.addEventListener('click',save)}");

return h})(h);

// ---- patch101
h=(function(h){
for(const [collection,id,limit] of [['plays','shop',300],['orders','shopKey',25]]){
const old=`fetch(BASE+':runQuery',{method:'POST',`;
const tail=`{collectionId:'${collection}',allDescendants:true}],limit:${limit}},parent:'projects/'+${id==='shop'?'FB_P':'P'}+'/databases/'+${id==='shop'?'FB_DB':'DB'}+'/documents/publicShops/'+${id}})`;
const lines=h.split('\n'); const i=lines.findIndex(l=>l.includes(old)&&l.includes(tail));if(i<0)throw Error(collection);
lines[i]=lines[i].replace(old,`fetch(BASE+'publicShops/'+encodeURIComponent(${id})+':runQuery',{method:'POST',`).replace(tail,`{collectionId:'${collection}'}],limit:${limit}}})`);h=lines.join('\n');
}

return h})(h);

// ---- patch102
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}
rep('function Hhe(t){',`function noorStockCategory(a,n){var k=String(n||'').trim().toLowerCase();return (a||[]).find(function(x){return typeof x==='string'&&x.trim().toLowerCase()===k})||n}
function Hhe(t){`);
rep('let s=o.category.trim()||"Accessories",l=o.brand.trim()', 'let s=noorStockCategory(e,o.category.trim()||"Accessories"),l=o.brand.trim()');
rep('let We=I.trim()||"Accessories",Bt=B.trim()', 'let We=noorStockCategory(t.categories,I.trim()||"Accessories"),Bt=B.trim()');
rep('let ua=Zn.category.trim()||"Accessories",ei=Zn.brand.trim()', 'let ua=noorStockCategory(Kn,Zn.category.trim()||"Accessories"),ei=Zn.brand.trim()');
rep('let Bt=va.trim()||"Copy Cover",dt=dr.trim()', 'let Bt=noorStockCategory(t.categories,va.trim()||"Copy Cover"),dt=dr.trim()');
rep("category:S(it.category||''), price:N(price), pieces:I(it.pieces),", "category:S((st.categories||[]).find(function(c){return typeof c==='string'&&c.trim().toLowerCase()===String(it.category||'').trim().toLowerCase()})||it.category||''), price:N(price), pieces:I(it.pieces),");

return h})(h);

// ---- patch103
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}
rep('window.__anVerifiedShopOwner=function(){try{const u=oh().auth.currentUser;return !!(u&&u.emailVerified===true&&Mr(u.email)&&Mr(u.email)===Mr(jr))}catch(e){return false}}',`window.__anVerifiedShopOwner=(function(){
  let proof=null;
  async function confirm(t){
    const email=Mr(t&&t.email); if(!email||t.emailVerified!==true||!t.uid)return false;
    if(email===Mr(LEG))return true;
    const u=oh().auth.currentUser;if(!u||u.uid!==t.uid||Mr(u.email)!==email)return false;
    try{
      const conf=await Xee(ah(gI(),'shopConfig__'+window.__anSK(email),'main'));
      const now=oh().auth.currentUser;
      if(!now||now.uid!==t.uid||now.emailVerified!==true||Mr(now.email)!==email)return false;
      if(conf.exists()&&Mr(conf.data().ownerEmail)===email){proof={uid:now.uid,email};return true}
    }catch(e){}
    return false;
  }
  function gate(){try{
    const u=oh().auth.currentUser, email=Mr(u&&u.email);
    return !!(u&&u.uid&&u.emailVerified===true&&email&&(email===Mr(LEG)||(proof&&proof.uid===u.uid&&proof.email===email)));
  }catch(e){return false}}
  gate.confirm=confirm;
  // A verified owner can open the screen; writes also require the matching local dataset.
  gate.canPublish=function(){try{return gate()&&Mr(oh().auth.currentUser.email)===Mr(jr)}catch(e){return false}};
  return gate;
})()`);
rep('if(r===LEG&&jr!==LEG)return await window.__anSwitch("");let __mem=null;', 'if(r===LEG&&jr!==LEG)return await window.__anSwitch("");if(r===jr&&r!==LEG&&t.emailVerified&&navigator.onLine)await Promise.race([window.__anVerifiedShopOwner.confirm(t),new Promise(res=>setTimeout(res,2000))]);let __mem=null;');
rep("  if(!isOwner()){toast('Only the verified shop owner can save Website settings.');return}","  if(!isOwner()||!window.__anVerifiedShopOwner.canPublish()){toast('Open the matching shop before saving Website settings.');return}");
rep("if(running||!window.__anVerifiedShopOwner||!window.__anVerifiedShopOwner())return false;", "if(running||!window.__anVerifiedShopOwner||!window.__anVerifiedShopOwner.canPublish())return false;");
rep("out.push({mapValue:{fields:{key:S(k),name:S(n),displayName:S(label),photo:S(ed.photo||ph.photo||''),photoThumb:S(ed.thumb||ph.thumb||'')}}})", "out.push({mapValue:{fields:{key:S(k),name:S(label),photo:S(ed.photo||ph.photo||''),photoThumb:S(ed.thumb||ph.thumb||'')}}})");
rep('      alsoFits:x.fields.alsoFits,category:x.fields.category,price:x.fields.price,','      alsoFits:x.fields.alsoFits,category:x.fields.category,categoryKey:S(String(x.fields.category.stringValue||\'\').trim().toLowerCase()),price:x.fields.price,');
rep('__ns=c=>{var b=c==="members"||jr===LEG?c:c+"__"+window.__anSK(jr);if(c!=="members"&&c!=="users"&&c!=="test")b+=(window.__ANCO&&window.__ANCO.sfx)||"";return b',`__ns=c=>{const u=oh().auth.currentUser, legacy=!!(u&&u.emailVerified===true&&Mr(u.email)===Mr(LEG));
    const owner=legacy?LEG:jr;
    let b=c==="members"||owner===LEG?c:c+"__"+window.__anSK(owner);
    if(c!=="members"&&c!=="users"&&c!=="test"&&!(legacy&&jr!==LEG))b+=(window.__ANCO&&window.__ANCO.sfx)||"";
    return b`);
rep('if(r===LEG&&jr!==LEG)return await window.__anSwitch("");if(r===jr&&r!==LEG&&t.emailVerified&&navigator.onLine)',`if(r===LEG&&jr!==LEG&&t.emailVerified===true){
  try{localStorage.removeItem('noor_shop_v10');if(localStorage.getItem('noor_shop_v10'))throw Error('Could not select owner shop');}
  catch(e){return {authorized:false,isOwner:false,uid:a,email:r,emailVerified:true,shopUser:null,offlineFallback:false,reason:'Could not select your shop on this device. Close and reopen the app.'}}
  return await window.__anSwitch("");
}if(r===jr&&r!==LEG&&t.emailVerified&&navigator.onLine)`);

return h})(h);

// ---- patch104
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}
function repAll(a,b,n){if(h.split(a).length-1!==n)throw Error('Bad anchor count '+a.slice(0,60));h=h.split(a).join(b)}
function opt(a,b){if(h.split(a).length===2)h=h.replace(a,()=>b);else if(h.split(b).length!==2)throw Error('Bad optional anchor '+a.slice(0,90))}

// 1) The default shop owner is resolved from the server, never from a literal.
const RUNTIME_HEAD=`var f4=1,LEG="",jr=window.__ANSHOP||"",__anDefOwner=(function(){try{return Mr(localStorage.getItem('noor_def_owner_v1')||'')}catch(e){return""}})(),__anResolveDef=(function(){
  let busy=null;
  function remember(oe){
    if(!oe)return "";
    LEG=oe;try{localStorage.setItem('noor_def_owner_v1',oe)}catch(e){}
    if(!jr)jr=oe;
    try{if(PN&&PN.users&&PN.users[0]&&!PN.users[0].email)PN.users[0].email=oe}catch(e){}
    return LEG;
  }
  return function(force){
    if(!force&&LEG)return Promise.resolve(LEG);
    if(busy)return busy;
    busy=(async function(){
      try{
        if(navigator.onLine!==false){
          try{const d=await Xee(ah(gI(),'shopConfig','main'));if(d&&d.exists()){const oe=remember(Mr((d.data()||{}).ownerEmail));if(oe)return oe}}catch(e){}
          try{const d=await Xee(ah(gI(),'users','usr_owner'));if(d&&d.exists()){const o=d.data()||{};if(String(o.role||'')==='owner'){const oe=remember(Mr(o.email));if(oe)return oe}}}catch(e){}
        }
      }catch(e){}
      LEG=LEG||__anDefOwner;
      if(!jr)jr=LEG;
      return LEG;
    })();
    busy.then(function(){busy=null},function(){busy=null});
    return busy;
  };
})(),`;
const headRe=/var f4=1,LEG="[^"]*",jr=window\.__ANSHOP\|\|LEG,/;
if(headRe.test(h)){h=h.replace(headRe,()=>RUNTIME_HEAD)}else if(h.split(RUNTIME_HEAD).length!==2){throw Error('owner prelude not found')}

// 2) The gate asks the server who the default shop's owner is before it answers.
rep('async function confirm(t){\n    const email=Mr(t&&t.email); if(!email||t.emailVerified!==true||!t.uid)return false;\n    ',
    'async function confirm(t){\n    const email=Mr(t&&t.email); if(!email||t.emailVerified!==true||!t.uid)return false;\n    try{await __anResolveDef()}catch(e){}\n    ');

// 3) Collection names follow the shop that is actually open, and the default shop
//    is the one whose owner came back from the server.
rep(`__ns=c=>{const u=oh().auth.currentUser, legacy=!!(u&&u.emailVerified===true&&Mr(u.email)===Mr(LEG));
    const owner=legacy?LEG:jr;
    let b=c==="members"||owner===LEG?c:c+"__"+window.__anSK(owner);
    if(c!=="members"&&c!=="users"&&c!=="test"&&!(legacy&&jr!==LEG))b+=(window.__ANCO&&window.__ANCO.sfx)||"";
    return b}`,
`__ns=c=>{const u=oh().auth.currentUser, def=Mr(LEG), legacy=!!(u&&u.emailVerified===true&&Mr(u.email)&&Mr(u.email)===def);
    const owner=legacy?def:(Mr(jr)||def);
    let b=(c==="members"||!owner||owner===def)?c:c+"__"+window.__anSK(owner);
    if(c!=="members"&&c!=="users"&&c!=="test"&&!(legacy&&Mr(jr)!==def))b+=(window.__ANCO&&window.__ANCO.sfx)||"";
    return b}`);

// 4) A separate shop's own Firebase config is only used when a different shop is open.
rep('if(jr!==LEG){','if(Mr(jr)!==Mr(LEG)){');

// 5) Login: resolve the shop owner first, then use it for the owner and shop checks.
rep('if(r===LEG&&jr!==LEG&&t.emailVerified===true){\n  ','await __anResolveDef();\nif(r===Mr(LEG)&&Mr(jr)!==Mr(LEG)&&t.emailVerified===true){\n  ');
rep('if(r===jr&&r!==LEG&&t.emailVerified&&navigator.onLine)','if(r===Mr(jr)&&r!==Mr(LEG)&&t.emailVerified&&navigator.onLine)');
rep('return await window.__anSwitch(Mr(__mem.ownerEmail)===LEG?"":Mr(__mem.ownerEmail))',
    'return await window.__anSwitch(Mr(__mem.ownerEmail)===(Mr(LEG)||jr)?"":Mr(__mem.ownerEmail))');

// 6) The "use my own Firebase" panel recognises the default shop by the resolved owner.
if(/var OWN='[^']*';\nfunction mine\(\)\{return \(window\.__ANSHOP\|\|''\)!==''&&window\.__ANSHOP!==OWN\}/.test(h)){h=h.replace(/var OWN='[^']*';\nfunction mine\(\)\{return \(window\.__ANSHOP\|\|''\)!==''&&window\.__ANSHOP!==OWN\}/,()=>`var OWN='';
try{OWN=String(localStorage.getItem('noor_def_owner_v1')||'').toLowerCase()}catch(e){}
function mine(){var s=String(window.__ANSHOP||'').toLowerCase();return s!==''&&(!OWN||s!==OWN)}`)}

// 7) With no literal, "the open shop" can be empty until the server answers. An empty
//    value must never equal an empty email on a user record, so shop comparisons go
//    through one helper that requires both sides to be real.
rep('function Mr(t){return String(t||"").trim().toLowerCase()}',
    'function Mr(t){return String(t||"").trim().toLowerCase()}function __anSameShop(e){const v=Mr(e);return !!v&&!!jr&&v===Mr(jr)}');
rep('function Iw(t){return t?t.role==="owner"||Mr(t.email)===jr?{...ji}:{...gu,...t.permissions||{}}:{...gu}}',
    'function Iw(t){return t?t.role==="owner"||__anSameShop(t.email)?{...ji}:{...gu,...t.permissions||{}}:{...gu}}');
rep('f=c.role==="owner"||d===jr','f=c.role==="owner"||__anSameShop(d)');
rep('me=nr.role==="owner"||Mr(nr.email)===jr','me=nr.role==="owner"||__anSameShop(nr.email)');
rep('if(U===jr||M.isOwner)','if(__anSameShop(U)||M.isOwner)');
rep('Ht=be===jr;','Ht=__anSameShop(be);');
rep('if(r===jr)return t.emailVerified?','if(__anSameShop(r))return t.emailVerified?');
rep('let __mem=null;if(r!==jr&&navigator.onLine){','let __mem=null;if(!__anSameShop(r)&&navigator.onLine){');
rep('if(__mem.enabled!==!1&&__mem.ownerEmail&&Mr(__mem.ownerEmail)!==jr)','if(__mem.enabled!==!1&&__mem.ownerEmail&&!__anSameShop(__mem.ownerEmail))');
rep('n=s=>r([jr,','n=s=>r([...(jr?[jr]:[]),');
rep('C!==jr&&E&&c("members"','!__anSameShop(C)&&jr&&E&&c("members"');
rep('if(vt===jr||t.settings.users.some(Nt=>Mr(Nt.email)===vt))','if(__anSameShop(vt)||t.settings.users.some(Nt=>Mr(Nt.email)===vt))');
rep('vt.id!==_e||Mr(vt.email)===jr?vt:','vt.id!==_e||__anSameShop(vt.email)?vt:');
rep('ut.id!==_e||Mr(ut.email)===jr?ut:','ut.id!==_e||__anSameShop(ut.email)?ut:');
rep('vt.id!==_e||vt.role==="owner"||Mr(vt.email)===jr','vt.id!==_e||vt.role==="owner"||__anSameShop(vt.email)');
rep('if(Mr(ut.email)===jr)','if(__anSameShop(ut.email))');
rep('vt=ut===jr,','vt=__anSameShop(ut),');
repAll('ownerEmail:jr,','ownerEmail:jr||Mr(LEG),',14);


return h})(h);

// ---- patch105
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}

// 1) One owner check: the live verified session, or the locally kept record of a
//    verified sign-in that matches the resolved shop owner. No record, no access.
rep('})()),__ns=c=>{',
`})()),__anShopOwner=(function(){
  function owner(){return Mr(jr)||Mr(LEG)}
  function cached(){
    try{
      const o=owner(); if(!o)return false;
      const r=PW();
      return !!(r&&Mr(r.email)===o);
    }catch(e){return false}
  }
  function f(){
    try{if(window.__anVerifiedShopOwner()===true)return true}catch(e){}
    return cached();
  }
  try{window.__anShopOwner=f}catch(e){}
  return f;
})(),__ns=c=>{`);

// 2) The menu uses that one check.
rep('me=nr.role==="owner"||__anSameShop(nr.email)','me=window.__anShopOwner()');

// 3) Every owner screen uses it.
rep("function isOwner(){\n  return typeof window.__anVerifiedShopOwner==='function'&&window.__anVerifiedShopOwner()===true;\n}",
    "function isOwner(){\n  return typeof window.__anShopOwner==='function'&&window.__anShopOwner()===true;\n}");

// 4) Saving uses the same check - no second guard.
rep("if(!isOwner()||!window.__anVerifiedShopOwner.canPublish()){toast('Open the matching shop before saving Website settings.');return}",
    "if(!isOwner()){toast('Only the shop owner can save Website settings.');return}");
rep('if(running||!window.__anVerifiedShopOwner||!window.__anVerifiedShopOwner.canPublish())return false;',
    'if(running||typeof window.__anShopOwner!==\'function\'||!window.__anShopOwner())return false;');

return h})(h);

// ---- patch106
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}

rep(`(function(){
  var hiddenAt=0;
  function closeOurs(){`,
`(function(){
  var hiddenAt=0,touchedAt=0,resumeAt=0;
  var OURS=['anOrdersList','anOrderSheet','anweb','angh','angames','anSettings'];
  function present(){var o={};for(var i=0;i<OURS.length;i++){if(document.getElementById(OURS[i]))o[OURS[i]]=1}return o}
  function openedSince(b){for(var i=0;i<OURS.length;i++){if(document.getElementById(OURS[i])&&!b[OURS[i]])return true}return false}
  function dialogOpen(){try{return !!(document.querySelector('[role="dialog"]')||document.querySelector('[aria-modal="true"]'))}catch(e){return false}}
  function drawerOpen(){try{return !!document.querySelector('.fixed.inset-0.z-50')}catch(e){return false}}
  ['pointerdown','mousedown','touchstart','keydown','wheel','click'].forEach(function(ev){
    window.addEventListener(ev,function(){touchedAt=Date.now()},{passive:true,capture:true});
  });
  function closeOurs(){`);

rep(`  document.addEventListener('visibilitychange',function(){
    if(document.visibilityState==='hidden'){ hiddenAt=Date.now(); return }
    if(!hiddenAt)return;
    hiddenAt=0;
    try{ if(document.querySelector('[role="dialog"]')||document.querySelector('[aria-modal="true"]'))return }catch(e){}
    setTimeout(goHome,250)
  });
  window.addEventListener('pageshow',function(){ goHome(); setTimeout(goHome,250); setTimeout(goHome,900) });`,
`  document.addEventListener('visibilitychange',function(){
    if(document.visibilityState==='hidden'){ hiddenAt=Date.now(); return }
    if(!hiddenAt)return;
    hiddenAt=0;
    resumeAt=Date.now();
    var before=present();
    setTimeout(function(){
      if(dialogOpen())return;
      if(touchedAt>=resumeAt)return;
      if(drawerOpen())return;
      if(openedSince(before))return;
      goHome();
    },250)
  });
  window.addEventListener('pageshow',function(){
    goHome();
    var before=present();
    setTimeout(function(){ if(!dialogOpen()&&!drawerOpen()&&!openedSince(before))goHome() },250);
    setTimeout(function(){ if(!dialogOpen()&&!drawerOpen()&&!openedSince(before))goHome() },900)
  });`);

// 2) The Games/Website panel keeps its host element in a closure. When the "open on Home"
//    helper removed that element, every later open rendered into a detached node and
//    nothing appeared. Re-create the host whenever it is no longer in the page.
rep("if(!host){host=document.createElement('div');host.id='anweb';document.body.appendChild(host)}",
    "if(!host||!document.body.contains(host)){host=document.createElement('div');host.id='anweb';document.body.appendChild(host)}");


return h})(h);

// ---- patch107
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}

// 1) On the Games tab, an empty pool stops the save with a plain message.
rep(`  harvestQuestions();
  var games=D.games||{};
  if(tab==='shop'){`,
`  harvestQuestions();
  var games=D.games||{};
  if(tab==='games'){
    var __pool=(games.questions||[]).filter(function(x){return String(x.text||'').trim()});
    if(!__pool.length){toast('The question pool is empty, so nothing was saved. Add a question first, or leave the existing questions alone.');return}
  }
  if(tab==='shop'){`);

// 2) The Website tab writes website settings only, then stops. No games in state, no publishGame.
rep(`    finally{if(saveBtn)saveBtn.disabled=false}
  }
  if(!window.__anSetState){toast('Could not save - open this from the app menu.');return}`,
`    finally{if(saveBtn)saveBtn.disabled=false}
    if(!window.__anSetState){toast('Could not save - open this from the app menu.');return}
    window.__anSetState(function(s){
      var st=Object.assign({},s);
      st.settings=Object.assign({},s.settings,{website:website});
      S=st;
      return st;
    });
    toast('Website settings saved');
    return;
  }
  if(!window.__anSetState){toast('Could not save - open this from the app menu.');return}`);

// 3) Removing the only question asks first (second tap within 6 seconds), so it cannot go by accident.
rep(`    b.addEventListener('click',function(){
      var i=+b.getAttribute('data-qdel');
      D.games.questions.splice(i,1);`,
`    b.addEventListener('click',function(){
      var i=+b.getAttribute('data-qdel');
      if((D.games.questions||[]).length<=1){
        if(!(window.__anQDelArm&&Date.now()-window.__anQDelArm<6000)){
          window.__anQDelArm=Date.now();
          toast('That is the only question. Tap delete again to remove it, or add another question first.');
          return;
        }
      }
      window.__anQDelArm=0;
      D.games.questions.splice(i,1);`);

return h})(h);

// ---- patch108
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}

// 1) phSplit keeps the photos array beside photo/photoThumb, out of the saved state.
rep(`if(it&&typeof it==="object"&&(it.photo||it.photoThumb)){photos[String(it.id)]={photo:typeof it.photo==="string"?it.photo:"",photoThumb:typeof it.photoThumb==="string"?it.photoThumb:""};let c={};for(let k in it){if(Object.prototype.hasOwnProperty.call(it,k)&&k!=="photo"&&k!=="photoThumb")c[k]=it[k]}clean.push(c)}`,
`if(it&&typeof it==="object"&&(it.photo||it.photoThumb||(Array.isArray(it.photos)&&it.photos.length))){photos[String(it.id)]={photo:typeof it.photo==="string"?it.photo:"",photoThumb:typeof it.photoThumb==="string"?it.photoThumb:"",photos:Array.isArray(it.photos)?it.photos.slice(0,4):[]};let c={};for(let k in it){if(Object.prototype.hasOwnProperty.call(it,k)&&k!=="photo"&&k!=="photoThumb"&&k!=="photos")c[k]=it[k]}clean.push(c)}`);

// 2) phMerge puts the photos array back on load, like the single photo today.
rep(`      if(p&&p.photo&&!it.photo){changed=true;return Object.assign({},it,{photo:p.photo,photoThumb:p.photoThumb||it.photoThumb||""})}`,
`      if(p&&(p.photo||(p.photos&&p.photos.length))){
        var add={};
        if(p.photo&&!it.photo){add.photo=p.photo;add.photoThumb=p.photoThumb||it.photoThumb||""}
        if(p.photos&&p.photos.length&&!(it.photos&&it.photos.length))add.photos=p.photos;
        if(Object.keys(add).length){changed=true;return Object.assign({},it,add)}
      }`);

// 3) The public item carries photos[], and photo/photoThumb stay the first photo.
rep(`    var __p=it.photo||(photos&&photos[it.id]&&photos[it.id].photo)||'';
    var __t=it.photoThumb||(photos&&photos[it.id]&&photos[it.id].photoThumb)||'';
    if(__p)f.photo=S(__p);`,
`    var __p=it.photo||(photos&&photos[it.id]&&photos[it.id].photo)||'';
    var __t=it.photoThumb||(photos&&photos[it.id]&&photos[it.id].photoThumb)||'';
    var __arr=(function(){
      var a=(it.photos&&it.photos.length)?it.photos:((photos&&photos[it.id]&&photos[it.id].photos)||[]);
      a=(a||[]).filter(function(u){return typeof u==='string'&&u}).slice(0,4);
      if(!a.length&&__p)a=[__p];
      return a;
    })();
    if(__arr.length){ __p=__p||__arr[0]; f.photos={arrayValue:{values:__arr.map(function(u){return {stringValue:u}})}}; }
    if(__p)f.photo=S(__p);`);

// 4) The card's items index reports how many photos to expect; hasPhoto stays for old readers.
rep(`hasPhoto:{booleanValue:!!x.fields.photo}}}};`,
`hasPhoto:{booleanValue:!!(x.fields.photo||(x.fields.photos&&x.fields.photos.arrayValue&&x.fields.photos.arrayValue.values&&x.fields.photos.arrayValue.values.length))},photoCount:{integerValue:String(((x.fields.photos&&x.fields.photos.arrayValue&&x.fields.photos.arrayValue.values)||[]).length||(x.fields.photo?1:0))}}}};`);

return h})(h);

// ---- patch109
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}

// 1) State for the extra photos and which slot the picker is filling.
rep(`[__ph,__setPh]=(0,ea.useState)(""),[__pht,__setPht]=(0,ea.useState)(""),__phRef=(0,ea.useRef)(null);`,
`[__ph,__setPh]=(0,ea.useState)(""),[__pht,__setPht]=(0,ea.useState)(""),[__phs,__setPhs]=(0,ea.useState)([]),__phSlot=(0,ea.useRef)(-1),__phRef=(0,ea.useRef)(null);`);

// 2) Helpers: the whole photo list in order, and a setter that keeps slot 0 in photo/photoThumb.
rep(`__phPick=ee=>{let pf=ee.target.files&&ee.target.files[0];`,
`__phAll=()=>[__ph||""].concat(__phs||[]).filter(Boolean).slice(0,4),
__phSet=ar=>{ar=(ar||[]).filter(Boolean).slice(0,4);__setPh(ar[0]||"");__setPhs(ar.slice(1));if(!ar.length)__setPht("");window.__anPhDelSet&&window.__anPhDelSet(C||"",!ar.length)},
__phPick=ee=>{let pf=ee.target.files&&ee.target.files[0];`);

// 3) The encoder fills the slot the picker was opened for; cap each photo at 150,000 base64 chars.
rep(`let F=one(im,w,ht,900,.86,160000),T=one(im,w,ht,300,.8,40000);if(!F||!T){x("Could not process that photo.");return}__setPh(F.du),__setPht(T.du),window.__anPhDelSet&&window.__anPhDelSet(C||"",false),x("Photo added ("+F.kb+" KB, thumbnail "+T.kb+" KB)")`,
`let F=one(im,w,ht,900,.86,112500),T=one(im,w,ht,300,.8,40000);if(!F||!T){x("Could not process that photo.");return}if(F.du.length>150000){x("That photo is too large even after shrinking. Try a different photo.");__phSlot.current=-1;return}if(__phSlot.current>=0){let sl=__phSlot.current;__setPhs(function(prev){let n=(prev||[]).slice();n[sl-1]=F.du;return n.filter(function(v,k){return k<3}).slice(0,3)})}else{__setPh(F.du);__setPht(T.du)}__phSlot.current=-1,window.__anPhDelSet&&window.__anPhDelSet(C||"",false),x("Photo added ("+F.kb+" KB)")`);

// 4) Opening an existing product fills the extra slots too.
rep(`__setPht(typeof ee.photoThumb=="string"&&ee.photoThumb?ee.photoThumb:((window.__anPhCache&&window.__anPhCache[String(ee.id)]&&window.__anPhCache[String(ee.id)].photoThumb)||"")),b(!0)`,
`__setPht(typeof ee.photoThumb=="string"&&ee.photoThumb?ee.photoThumb:((window.__anPhCache&&window.__anPhCache[String(ee.id)]&&window.__anPhCache[String(ee.id)].photoThumb)||"")),__setPhs(((Array.isArray(ee.photos)&&ee.photos.length?ee.photos:(window.__anPhCache&&window.__anPhCache[String(ee.id)]&&window.__anPhCache[String(ee.id)].photos)||[]).slice(1,4))||[]),b(!0)`);

// 5) Saving keeps photos[] in order on update, on the duplicate merge and on create.
rep(`photo:__ph||void 0,photoThumb:__pht||void 0,updatedAt:ei}:cn)};`,
`photo:__ph||void 0,photoThumb:__pht||void 0,photos:__phAll().length?__phAll():void 0,updatedAt:ei}:cn)};`);
rep(`photo:__ph||ro.photo,photoThumb:__pht||ro.photoThumb,updatedAt:ei}:ro)}}`,
`photo:__ph||ro.photo,photoThumb:__pht||ro.photoThumb,photos:__phAll().length?__phAll():(ro.photos||void 0),updatedAt:ei}:ro)}}`);
rep(`photo:__ph||void 0,photoThumb:__pht||void 0,createdAt:ei,updatedAt:ei}`,
`photo:__ph||void 0,photoThumb:__pht||void 0,photos:__phAll().length?__phAll():void 0,createdAt:ei,updatedAt:ei}`);

// 6a) Stack the photo area so the gallery gets the full width of the form.
rep(`(0,V.jsxs)("div",{style:{display:"flex",alignItems:"center",gap:14},children:[(0,V.jsx)("input",{type:"file",accept:"image/*",ref:__phRef`,
`(0,V.jsxs)("div",{style:{display:"flex",flexDirection:"column",alignItems:"flex-start",gap:10},children:[(0,V.jsx)("input",{type:"file",accept:"image/*",ref:__phRef`);

// 6) The gallery: four slots, thumbnails, remove, and "make first" to reorder.
const oldBlock=`(__ph||__pht)?(0,V.jsxs)("div",{style:{position:"relative",width:74,height:74,flex:"none"},children:[(0,V.jsx)("img",{src:__pht||__ph,alt:"Item photo",style:{width:74,height:74,borderRadius:16,objectFit:"cover",border:"1px solid var(--border-subtle)",background:"var(--bg-input)",display:"block"}}),(0,V.jsx)("button",{type:"button","aria-label":"Change photo",onClick:()=>{window.__anPhotoSrc?window.__anPhotoSrc(function(f){__phPick({target:{files:[f],value:""}})}):(__phRef.current&&__phRef.current.click())},style:{position:"absolute",right:-7,bottom:-7,width:26,height:26,borderRadius:"50%",border:0,background:"var(--accent)",color:"#fff",fontSize:15,fontWeight:800,lineHeight:1,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 2px 8px rgba(0,0,0,.5)",padding:0,cursor:"pointer"},children:"+"}),(0,V.jsx)("button",{type:"button","aria-label":"Remove photo",onClick:()=>{__setPh(""),__setPht(""),window.__anPhDelSet&&window.__anPhDelSet(C||"",true)},style:{position:"absolute",right:-7,top:-7,width:22,height:22,borderRadius:"50%",border:"1px solid var(--border-subtle)",background:"var(--bg-card-solid)",color:"var(--text-secondary)",fontSize:12,fontWeight:700,lineHeight:1,display:"flex",alignItems:"center",justifyContent:"center",padding:0,cursor:"pointer"},children:"\\u00D7"})]}):(0,V.jsxs)("button",{type:"button",onClick:()=>{window.__anPhotoSrc?window.__anPhotoSrc(function(f){__phPick({target:{files:[f],value:""}})}):(__phRef.current&&__phRef.current.click())},style:{width:74,height:74,flex:"none",borderRadius:16,background:"var(--bg-input)",border:"1.5px dashed var(--border-subtle)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:2,padding:0,cursor:"pointer"},children:[(0,V.jsx)("span",{style:{fontSize:22,fontWeight:800,lineHeight:1,color:"var(--accent)"},children:"+"}),(0,V.jsx)("span",{style:{fontSize:9,fontWeight:600,color:"var(--text-muted)"},children:"Photo"})]})`;
const newBlock=`(0,V.jsx)("div",{style:{display:"flex",gap:8,flexWrap:"wrap",flex:"1 1 100%",minWidth:0},children:[0,1,2,3].map(function(pi){
            var u=pi===0?(__ph||""):((__phs||[])[pi-1]||"");
            var openSlot=function(){__phSlot.current=pi;window.__anPhotoSrc?window.__anPhotoSrc(function(f){__phPick({target:{files:[f],value:""}})}):(__phRef.current&&__phRef.current.click())};
            if(!u)return (0,V.jsxs)("button",{type:"button","aria-label":"Add photo "+(pi+1),onClick:openSlot,style:{width:64,height:64,flex:"none",borderRadius:16,background:"var(--bg-input)",border:"1.5px dashed var(--border-subtle)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:2,padding:0,cursor:"pointer"},children:[(0,V.jsx)("span",{style:{fontSize:20,fontWeight:800,lineHeight:1,color:"var(--accent)"},children:"+"}),(0,V.jsx)("span",{style:{fontSize:9,fontWeight:600,color:"var(--text-muted)"},children:"Photo "+(pi+1)})]},"ps"+pi);
            return (0,V.jsxs)("div",{style:{position:"relative",width:64,height:64,flex:"none"},children:[
              (0,V.jsx)("img",{src:u,alt:"Photo "+(pi+1),style:{width:64,height:64,borderRadius:16,objectFit:"cover",border:pi===0?"2px solid var(--accent)":"1px solid var(--border-subtle)",background:"var(--bg-input)",display:"block"}}),
              (0,V.jsx)("button",{type:"button","aria-label":"Remove photo "+(pi+1),onClick:function(){__phSet(__phAll().filter(function(_,k){return k!==pi}))},style:{position:"absolute",right:-6,top:-6,width:26,height:26,borderRadius:"50%",border:"1px solid var(--border-subtle)",zIndex:3,background:"var(--bg-card-solid)",color:"var(--text-secondary)",fontSize:12,fontWeight:700,lineHeight:1,display:"flex",alignItems:"center",justifyContent:"center",padding:0,cursor:"pointer"},children:"\\u00D7"}),
              pi>0?(0,V.jsx)("button",{type:"button","aria-label":"Make photo "+(pi+1)+" the first photo",onClick:function(){var a=__phAll(),t=a.splice(pi,1)[0];a.unshift(t);__phSet(a)},style:{position:"absolute",right:-6,bottom:-6,width:26,height:26,borderRadius:"50%",border:0,background:"var(--accent)",zIndex:3,color:"#fff",fontSize:11,fontWeight:800,lineHeight:1,display:"flex",alignItems:"center",justifyContent:"center",padding:0,cursor:"pointer"},children:"\\u2605"}):null
            ]},"ps"+pi);
          })})`;
rep(oldBlock,newBlock);

// 7) Label, hint and the under-three warning.
rep(`(0,V.jsx)("div",{style:{fontSize:14,fontWeight:700,color:"var(--text-primary)"},children:"Item Photo"}),(0,V.jsx)("div",{style:{fontSize:12,color:"var(--text-muted)",marginTop:3},children:__ph?"Tap + to change, \\u00D7 to remove":"Tap + to take a photo or pick from gallery"})`,
`(0,V.jsx)("div",{style:{fontSize:14,fontWeight:700,color:"var(--text-primary)"},children:"Item Photos"}),(0,V.jsx)("div",{style:{fontSize:12,color:"var(--text-muted)",marginTop:3},children:__ph?"Tap a box to add another. \\u00D7 removes, \\u2605 makes it the first photo customers see.":"Tap + to take a photo or pick from gallery. Three or four photos let customers swipe."}),__phAll().length<3?(0,V.jsx)("div",{style:{fontSize:12,fontWeight:700,color:"#FFB020",marginTop:4},children:"Add "+((__phAll().length===0)?3:(3-__phAll().length))+" more photo"+((3-__phAll().length)===1?"":"s")+" so customers can swipe through this item. You can still save."}):null`);

return h})(h);

// ---- patch110
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}

// 1) State for the option rows and the details text.
rep(`[__phs,__setPhs]=(0,ea.useState)([]),__phSlot=(0,ea.useRef)(-1),`,
`[__phs,__setPhs]=(0,ea.useState)([]),__phSlot=(0,ea.useRef)(-1),[__opts,__setOpts]=(0,ea.useState)([]),[__det,__setDet]=(0,ea.useState)(""),`);

// 2) Opening an existing product fills the rows and the details box.
rep(`.slice(1,4))||[]),b(!0)},`,
`.slice(1,4))||[]),__setOpts(Array.isArray(ee.options)?ee.options.map(function(o){return {label:String((o&&o.label)||""),price:(o&&o.price)!=null?String(o.price):""}}).slice(0,30):[]),__setDet(typeof ee.details==="string"?ee.details.slice(0,600):""),b(!0)},`);

// 3) Helpers: the cleaned option list and the capped details text.
rep(`__phAll=()=>[__ph||""].concat(__phs||[]).filter(Boolean).slice(0,4),`,
`__optList=()=>(__opts||[]).map(function(o){return {label:String((o&&o.label)||"").trim().slice(0,60),price:Math.max(0,Number((o&&o.price)||0))}}).filter(function(o){return o.label&&o.price>0}).slice(0,30),
__detText=()=>String(__det||"").trim().slice(0,600),
__phAll=()=>[__ph||""].concat(__phs||[]).filter(Boolean).slice(0,4),`);

// 4) Saving carries them on update, on the duplicate merge and on create.
rep(`photos:__phAll().length?__phAll():void 0,updatedAt:ei}:cn)};`,
`photos:__phAll().length?__phAll():void 0,options:__optList().length?__optList():void 0,details:__detText()||void 0,updatedAt:ei}:cn)};`);
rep(`photos:__phAll().length?__phAll():(ro.photos||void 0),updatedAt:ei}:ro)}}`,
`photos:__phAll().length?__phAll():(ro.photos||void 0),options:__optList().length?__optList():(ro.options||void 0),details:__detText()||ro.details,updatedAt:ei}:ro)}}`);
rep(`photos:__phAll().length?__phAll():void 0,createdAt:ei,updatedAt:ei}`,
`photos:__phAll().length?__phAll():void 0,options:__optList().length?__optList():void 0,details:__detText()||void 0,createdAt:ei,updatedAt:ei}`);

// 5) The public product carries them, so the site can show options and details.
rep(`    if(__p)f.photo=S(__p);`,
`    var __op=(it.options||[]).filter(function(o){return o&&String(o.label||"").trim()&&Number(o.price)>0}).slice(0,30);
    if(__op.length)f.options={arrayValue:{values:__op.map(function(o){return {mapValue:{fields:{label:S(String(o.label).trim()),price:N(Number(o.price))}}}})}};
    var __dt=String(it.details||"").trim().slice(0,600);
    if(__dt)f.details=S(__dt);
    if(__p)f.photo=S(__p);`);

// 6) The form: an Options section (label + price + remove, add a row) and a Details box.
rep(`(0,V.jsx)(qd,{label:"Category",value:I,onChange:ee=>{`,
`(0,V.jsxs)("div",{style:{border:"1px solid var(--border-subtle)",borderRadius:14,padding:12,background:"var(--bg-card-solid)"},children:[
              (0,V.jsx)("div",{style:{fontSize:13,fontWeight:800,color:"var(--text-primary)",marginBottom:2},children:"Options"}),
              (0,V.jsx)("div",{style:{fontSize:11,color:"var(--text-muted)",marginBottom:8},children:"One row per choice, like Red or 128GB. The price is that option's full selling price, not an extra amount. Leave empty to sell it as a single item."}),
              (__opts||[]).map(function(o,oi){
                return (0,V.jsxs)("div",{style:{display:"flex",gap:6,alignItems:"center",marginBottom:6},children:[
                  (0,V.jsx)("input",{value:o.label||"",placeholder:"Label (Red, 128GB)",onChange:function(ev){var v=ev.target.value;__setOpts(function(prev){var n=(prev||[]).slice();n[oi]=Object.assign({},n[oi],{label:v.slice(0,60)});return n})},style:{flex:"1 1 auto",minWidth:0,minHeight:42,borderRadius:12,background:"var(--bg-input)",border:"1px solid var(--border-subtle)",color:"var(--text-primary)",padding:"0 10px",fontSize:13}}),
                  (0,V.jsx)("input",{value:o.price||"",placeholder:"Price",inputMode:"decimal",onChange:function(ev){var v=ev.target.value;__setOpts(function(prev){var n=(prev||[]).slice();n[oi]=Object.assign({},n[oi],{price:v});return n})},style:{width:86,flex:"none",minHeight:42,borderRadius:12,background:"var(--bg-input)",border:"1px solid var(--border-subtle)",color:"var(--text-primary)",padding:"0 10px",fontSize:13,textAlign:"right"}}),
                  (0,V.jsx)("button",{type:"button","aria-label":"Remove option "+(oi+1),onClick:function(){__setOpts(function(prev){return (prev||[]).filter(function(_,k){return k!==oi})})},style:{width:34,height:34,flex:"none",borderRadius:10,border:"1px solid var(--border-subtle)",background:"var(--bg-card-solid)",color:"var(--text-secondary)",fontSize:15,fontWeight:700,lineHeight:1,padding:0,cursor:"pointer"},children:"\\u00D7"})
                ]},"op"+oi);
              }),
              (0,V.jsxs)("button",{type:"button",onClick:function(){__setOpts(function(prev){return (prev||[]).concat([{label:"",price:""}]).slice(0,30)})},style:{marginTop:2,minHeight:40,padding:"0 14px",borderRadius:12,border:"1.5px dashed var(--border-subtle)",background:"transparent",color:"var(--accent)",fontSize:13,fontWeight:800,cursor:"pointer"},children:["+ Add option"]})
            ]}),
            (0,V.jsxs)("div",{children:[
              (0,V.jsx)("div",{style:{fontSize:13,fontWeight:800,color:"var(--text-primary)",marginBottom:4},children:"Details"}),
              (0,V.jsx)("textarea",{value:__det||"",placeholder:"Longer description customers will read on the site",rows:4,maxLength:600,onChange:function(ev){__setDet(String(ev.target.value||"").slice(0,600))},style:{width:"100%",borderRadius:14,background:"var(--bg-input)",border:"1px solid var(--border-subtle)",color:"var(--text-primary)",padding:10,fontSize:13,lineHeight:1.45,resize:"vertical"}}),
              (0,V.jsxs)("div",{style:{fontSize:11,color:"var(--text-muted)",marginTop:3,textAlign:"right"},children:[String((__det||"").length)+" / 600"]})
            ]}),
            (0,V.jsx)(qd,{label:"Category",value:I,onChange:ee=>{`);

return h})(h);

// ---- patch111
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}

// 1) Cash on delivery: per-item flag follows the shop setting instead of defaulting to false.
rep(`codEligible:{booleanValue:!!(w.cod&&Object.prototype.hasOwnProperty.call(w.cod,it.id)&&w.cod[it.id]===true)},`,
`codEligible:{booleanValue:(function(){var __on=(w.codEnabled!==false);var __has=!!(w.cod&&Object.prototype.hasOwnProperty.call(w.cod,it.id));return __has?(__on&&w.cod[it.id]===true):__on})()},`);

// 2) Per-product website overrides drive the published product.
rep(`    if(!it||it.isService||websiteHidden(it,w))return;
    var price=Number(it.sellingPrice)||0;
    if(!(price>0))return;                       // no price, not on the site`,
`    if(!it||it.isService||websiteHidden(it,w))return;
    var __wp=(w.items&&w.items[it.id])||{};
    if(__wp.on===false)return;                  // switched off for the site only
    var price=Number(it.sellingPrice)||0;
    if(__wp.price!=null&&String(__wp.price).trim()!==''&&Number(__wp.price)>0)price=Number(__wp.price);
    if(!(price>0))return;                       // no price, not on the site`);
rep(`      model:S(it.model||''), color:S(it.color||''), alsoFits:S(it.alsoFits||''),`,
`      model:S(it.model||''), color:S((__wp.color!=null&&String(__wp.color).trim()!=='')?String(__wp.color).trim():(it.color||'')), alsoFits:S(it.alsoFits||''),`);
rep(`    if(__arr.length){ __p=__p||__arr[0]; f.photos={arrayValue:{values:__arr.map(function(u){return {stringValue:u}})}}; }`,
`    if(__arr.length){ __p=__p||__arr[0]; f.photos={arrayValue:{values:__arr.map(function(u){return {stringValue:u}})}}; }
    if(__wp.delivery!=null&&String(__wp.delivery).trim()!==''&&Number(__wp.delivery)>=0)f.delivery=N(Number(__wp.delivery));`);

// 3) The panel keeps the per-product map in its working copy.
rep(`hiddenItems:Object.assign(Object.create(null),w.hiddenItems||{}), hiddenCategories:`,
`items:Object.assign({},w.items||{}),
    hiddenItems:Object.assign(Object.create(null),w.hiddenItems||{}), hiddenCategories:`);

// 4) Reading the rows back when he saves the shop tab.
rep(`    v=document.getElementById('w_upi'); if(v)D.upi=v.value.trim();
  }else{`,
`    v=document.getElementById('w_upi'); if(v)D.upi=v.value.trim();
    if(!D.items)D.items={};
    host.querySelectorAll('[data-wi]').forEach(function(el){
      var id=el.getAttribute('data-wi'), k=el.getAttribute('data-wf');
      var cur=D.items[id]||(D.items[id]={});
      if(k==='on')cur.on=!!el.checked; else cur[k]=el.value;
    });
  }else{`);

// 5) Saving keeps the map on the website settings.
rep(`    cod:D.cod||{}, codEnabled:D.codEnabled, hiddenItems:{...D.hiddenItems},`,
`    cod:D.cod||{}, codEnabled:D.codEnabled, items:{...(D.items||{})}, hiddenItems:{...D.hiddenItems},`);

// 6) The card that lists every stocked item with its website state.
rep(`      card('Shop details',`,
`      card('Products on the website',
        '<div style="font:400 11px/1.4 inherit;color:var(--text-muted,#8e929e);margin-bottom:8px">Every item in your stock is listed here. Switch one off to hide it from the site only - it stays in the app and in your stock. The price and colour here change what customers see on the site; your bill and stock price do not change. Leave delivery blank to use the shop delivery charge above.</div>'+
        ((S.items||[]).filter(function(x){return x&&!x.isService}).map(function(x){
          var wi=(D.items&&D.items[x.id])||{};
          var nm=esc([x.model||x.name||'',x.color||''].filter(Boolean).join(' '));
          return '<div style="border-top:1px solid var(--border-subtle,#262630);padding:9px 0">'+
            '<div style="display:flex;align-items:center;gap:8px">'+
              '<div style="flex:1;min-width:0;font:700 12px/1.3 inherit;color:var(--text-primary,#fff);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+nm+'</div>'+
              '<label style="display:flex;align-items:center;gap:6px;font:700 11px/1 inherit;color:var(--text-secondary,#aaa)"><input type="checkbox" data-wi="'+esc(x.id)+'" data-wf="on"'+(wi.on===false?'':' checked')+' style="width:18px;height:18px;accent-color:#FF1F8E">Show</label>'+
            '</div>'+
            '<div style="display:flex;gap:6px;margin-top:6px">'+
              '<input type="text" inputmode="decimal" data-wi="'+esc(x.id)+'" data-wf="price" value="'+esc(wi.price!=null?wi.price:'')+'" placeholder="Site price '+esc(String(x.sellingPrice||0))+'" style="flex:1;min-width:0;border-radius:10px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:8px 9px;font:400 12px/1.2 inherit">'+
              '<input type="text" data-wi="'+esc(x.id)+'" data-wf="color" value="'+esc(wi.color!=null?wi.color:'')+'" placeholder="Site colour" style="flex:1;min-width:0;border-radius:10px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:8px 9px;font:400 12px/1.2 inherit">'+
              '<input type="text" inputmode="decimal" data-wi="'+esc(x.id)+'" data-wf="delivery" value="'+esc(wi.delivery!=null?wi.delivery:'')+'" placeholder="Delivery" style="width:86px;flex:none;border-radius:10px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:8px 9px;font:400 12px/1.2 inherit">'+
            '</div>'+
          '</div>';
        }).join('')||'<div style="font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e)">No items in stock yet.</div>'))+
      card('Shop details',`);

return h})(h);

// ---- patch112
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}

// 1) Replace the always-open rows with compact rows plus a panel for the open one.
const start=`      card('Products on the website',`;
const endMarker=`      card('Shop details',`;
const i=h.indexOf(start), j=h.indexOf(endMarker);
if(i<0||j<0||j<i)throw Error('card bounds not found');
const newCard=`      card('Products on the website',
        '<div style="font:400 12px/1.5 inherit;color:var(--text-muted,#8e929e);margin-bottom:6px">Every item in your stock is listed here. Tap a product to set its site price, colour, delivery, options and details. The Show switch hides it from the site only - it stays in the app and in your stock.</div>'+
        ((S.items||[]).filter(function(x){return x&&!x.isService}).map(function(x){
          var wi=(D.items&&D.items[x.id])||{};
          var nm=esc([x.model||x.name||'',x.color||''].filter(Boolean).join(' '));
          var op=(window.__anWIOpen===String(x.id));
          var head='<div data-wopen="'+esc(x.id)+'" style="display:flex;align-items:center;gap:10px;padding:14px 2px;cursor:pointer">'+
              '<div style="flex:1;min-width:0;font:700 13px/1.35 inherit;color:var(--text-primary,#fff);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+nm+'</div>'+
              '<label style="display:flex;align-items:center;gap:6px;font:700 11px/1 inherit;color:var(--text-secondary,#aaa)" onclick="event.stopPropagation()"><input type="checkbox" data-wi="'+esc(x.id)+'" data-wf="on"'+(wi.on===false?'':' checked')+' style="width:20px;height:20px;accent-color:#FF1F8E">Show</label>'+
              '<div style="width:18px;text-align:center;font:800 13px/1 inherit;color:var(--accent)">'+(op?'\\u2212':'+')+'</div>'+
            '</div>';
          var panel='';
          if(op){
            var opts=(wi.options||[]);
            panel='<div style="padding:2px 0 14px">'+
              '<div style="display:flex;gap:8px">'+
                '<input type="text" inputmode="decimal" data-wi="'+esc(x.id)+'" data-wf="price" value="'+esc(wi.price!=null?wi.price:'')+'" placeholder="Site price '+esc(String(x.sellingPrice||0))+'" style="flex:1;min-width:0;min-height:44px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:10px;font:400 13px/1.2 inherit">'+
                '<input type="text" data-wi="'+esc(x.id)+'" data-wf="color" value="'+esc(wi.color!=null?wi.color:'')+'" placeholder="Site colour" style="flex:1;min-width:0;min-height:44px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:10px;font:400 13px/1.2 inherit">'+
              '</div>'+
              '<div style="display:flex;gap:8px;margin-top:8px">'+
                '<input type="text" inputmode="decimal" data-wi="'+esc(x.id)+'" data-wf="delivery" value="'+esc(wi.delivery!=null?wi.delivery:'')+'" placeholder="Delivery (blank = shop charge)" style="flex:1;min-width:0;min-height:44px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:10px;font:400 13px/1.2 inherit">'+
              '</div>'+
              '<div style="font:800 12px/1 inherit;color:var(--text-primary,#fff);margin:14px 0 4px">Options</div>'+
              '<div style="font:400 11px/1.45 inherit;color:var(--text-muted,#8e929e);margin-bottom:8px">One row per choice, like Red or 128GB. The price is that option\\u2019s full selling price.</div>'+
              opts.map(function(o,oi){
                return '<div style="display:flex;gap:6px;align-items:center;margin-bottom:6px">'+
                  '<input type="text" data-woi="'+esc(x.id)+'" data-wok="'+oi+'" data-wof="label" value="'+esc(o.label||'')+'" placeholder="Label" style="flex:1;min-width:0;min-height:42px;border-radius:11px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:9px;font:400 13px/1.2 inherit">'+
                  '<input type="text" inputmode="decimal" data-woi="'+esc(x.id)+'" data-wok="'+oi+'" data-wof="price" value="'+esc(o.price!=null?o.price:'')+'" placeholder="Price" style="width:88px;flex:none;min-height:42px;border-radius:11px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:9px;font:400 13px/1.2 inherit;text-align:right">'+
                  '<button type="button" data-wodel="'+esc(x.id)+'" data-wok="'+oi+'" style="width:36px;height:36px;flex:none;border-radius:10px;border:1px solid var(--border-subtle,#333);background:var(--bg-card-solid,#16161c);color:var(--text-secondary,#aaa);font:700 15px/1 inherit;padding:0;cursor:pointer">\\u00D7</button>'+
                '</div>';
              }).join('')+
              '<button type="button" data-woadd="'+esc(x.id)+'" style="min-height:40px;padding:0 14px;border-radius:11px;border:1.5px dashed var(--border-subtle,#333);background:transparent;color:var(--accent);font:800 12px/1 inherit;cursor:pointer">+ Add option</button>'+
              '<div style="font:800 12px/1 inherit;color:var(--text-primary,#fff);margin:14px 0 6px">Details</div>'+
              '<textarea data-wi="'+esc(x.id)+'" data-wf="details" rows="3" maxlength="600" placeholder="Longer description customers will read on the site" style="width:100%;box-sizing:border-box;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:10px;font:400 13px/1.45 inherit;resize:vertical">'+esc(wi.details||'')+'</textarea>'+
              '<div style="font:400 11px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:4px;text-align:right">'+String((wi.details||'').length)+' / 600</div>'+
            '</div>';
          }
          return '<div style="border-top:1px solid var(--border-subtle,#262630)">'+head+panel+'</div>';
        }).join('')||'<div style="font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e)">No items in stock yet.</div>'))+
`;
h=h.slice(0,i)+newCard+h.slice(j);

// 2) Reading the rows back: the per-product fields plus the option rows and details.
rep(`    if(!D.items)D.items={};
    host.querySelectorAll('[data-wi]').forEach(function(el){
      var id=el.getAttribute('data-wi'), k=el.getAttribute('data-wf');
      var cur=D.items[id]||(D.items[id]={});
      if(k==='on')cur.on=!!el.checked; else cur[k]=el.value;
    });`,
`    if(!D.items)D.items={};
    host.querySelectorAll('[data-wi]').forEach(function(el){
      var id=el.getAttribute('data-wi'), k=el.getAttribute('data-wf');
      var cur=D.items[id]||(D.items[id]={});
      if(k==='on')cur.on=!!el.checked; else cur[k]=el.value;
    });
    host.querySelectorAll('[data-woi]').forEach(function(el){
      var id=el.getAttribute('data-woi'), k=el.getAttribute('data-wof'), ix=+el.getAttribute('data-wok');
      var cur=D.items[id]||(D.items[id]={});
      if(!Array.isArray(cur.options))cur.options=[];
      cur.options[ix]=cur.options[ix]||{label:'',price:''};
      cur.options[ix][k]=el.value;
    });`);

// 3) Wiring: open/close a row, remove an option, add an option.
rep(`  var sv=document.getElementById('w_save'); if(sv){sv.disabled=tab==='shop'&&!policyReady;sv.addEventListener('click',save)}`,
`  host.querySelectorAll('[data-wopen]').forEach(function(el){
    el.addEventListener('click',function(ev){
      if(ev.target&&ev.target.closest&&ev.target.closest('input,textarea,button,label'))return;
      var id=el.getAttribute('data-wopen');
      grab();
      window.__anWIOpen=(window.__anWIOpen===id?null:id);
      paint(); refreshList();
    });
  });
  host.querySelectorAll('[data-wodel]').forEach(function(el){
    el.addEventListener('click',function(){
      var id=el.getAttribute('data-wodel'), ix=+el.getAttribute('data-wok');
      grab();
      var cur=D.items[id]||(D.items[id]={});
      if(Array.isArray(cur.options))cur.options.splice(ix,1);
      paint(); refreshList();
    });
  });
  host.querySelectorAll('[data-woadd]').forEach(function(el){
    el.addEventListener('click',function(){
      var id=el.getAttribute('data-woadd');
      grab();
      var cur=D.items[id]||(D.items[id]={});
      if(!Array.isArray(cur.options))cur.options=[];
      cur.options.push({label:'',price:''});
      paint(); refreshList();
    });
  });
  var sv=document.getElementById('w_save'); if(sv){sv.disabled=tab==='shop'&&!policyReady;sv.addEventListener('click',save)}`);

// 4) Saving also carries the options and details onto the product itself.
rep(`    window.__anSetState(function(s){
      var st=Object.assign({},s);
      st.settings=Object.assign({},s.settings,{website:website});
      S=st;
      return st;
    });`,
`    window.__anSetState(function(s){
      var st=Object.assign({},s);
      st.settings=Object.assign({},s.settings,{website:website});
      st.items=(s.items||[]).map(function(it){
        var wi=(D.items||{})[it.id];
        if(!wi)return it;
        var add={};
        if(Array.isArray(wi.options)){var op=wi.options.map(function(o){return {label:String((o&&o.label)||'').trim().slice(0,60),price:Math.max(0,Number((o&&o.price)||0))}}).filter(function(o){return o.label&&o.price>0}).slice(0,30);add.options=op.length?op:null}
        if(typeof wi.details==='string')add.details=String(wi.details).trim().slice(0,600)||null;
        if(!Object.keys(add).length)return it;
        var nx=Object.assign({},it);
        if(add.options)nx.options=add.options; else delete nx.options;
        if(add.details)nx.details=add.details; else delete nx.details;
        return nx;
      });
      S=st;
      return st;
    });`);

// 5) "Products live" now counts what will actually appear on the site.
rep(`  var sold=0, bills=0;`,
`  var live=0, wsite=(S.settings&&S.settings.website)||{}, wmap=((D&&D.items)||wsite.items||{});
  items.forEach(function(i){
    var wi=wmap[i.id]||{};
    if(wi.on===false)return;
    var pr=Number(String(wi.price!=null?wi.price:"").trim()!==""?wi.price:i.sellingPrice)||0;
    if(!(pr>0))return;
    if(wsite.hiddenItems&&Object.prototype.hasOwnProperty.call(wsite.hiddenItems,i.id)&&wsite.hiddenItems[i.id]===true)return;
    var _hc=String(i.category||"").trim().toLowerCase();
    if(_hc&&wsite.hiddenCategories&&Object.prototype.hasOwnProperty.call(wsite.hiddenCategories,_hc)&&wsite.hiddenCategories[_hc]===true)return;
    live++;
  });
  var sold=0, bills=0;`);
rep(`  return {skus:items.length,pieces:pieces,live:withPhoto,bills:bills,sold:sold};`,
`  return {skus:items.length,pieces:pieces,live:live,bills:bills,sold:sold};`);

// 6) Only real settings are stored; empty boxes are not written at all.
rep(`    cod:D.cod||{}, codEnabled:D.codEnabled, items:{...(D.items||{})}, hiddenItems:{...D.hiddenItems},`,
`    cod:D.cod||{}, codEnabled:D.codEnabled, items:(function(){var out={};Object.keys(D.items||{}).forEach(function(id){var w=D.items[id]||{},o={};
      if(w.on===false)o.on=false;
      if(String(w.price!=null?w.price:'').trim()!=='')o.price=String(w.price).trim();
      if(String(w.color!=null?w.color:'').trim()!=='')o.color=String(w.color).trim();
      if(String(w.delivery!=null?w.delivery:'').trim()!=='')o.delivery=String(w.delivery).trim();
      if(Object.keys(o).length)out[id]=o});return out})(), hiddenItems:{...D.hiddenItems},`);

// 7) The price hint says what it is, so it never reads as a saved value.
rep(`placeholder="Site price '+esc(String(x.sellingPrice||0))+'"`,
`placeholder="Same as app price ('+esc(String(x.sellingPrice||0))+')"`);


return h})(h);

// ---- patch114
h=(function(h){

const A=`'<div style="display:flex;gap:8px">'+`;
const B=`'<div style="font:800 12px/1 inherit;color:var(--text-primary,#fff);margin:14px 0 4px">Options</div>'+`;
const i=h.indexOf(A), j=h.indexOf(B);
if(i<0||j<0||j<i)throw Error('panel bounds not found');
const STY='style="width:100%;box-sizing:border-box;min-height:44px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:10px;font:400 13px/1.2 inherit"';
const LBL='style="font:700 11px/1 inherit;color:var(--text-secondary,#aaa);margin:12px 2px 5px"';
const mid=`'<div ${LBL}">Site price (blank = app price)</div>'+
              '<input type="text" inputmode="decimal" data-wi="'+esc(x.id)+'" data-wf="price" value="'+esc(wi.price!=null?wi.price:'')+'" placeholder="App price '+esc(String(x.sellingPrice||0))+'" ${STY}>'+
              '<div style="font:700 11px/1 inherit;color:var(--text-secondary,#aaa);margin:12px 2px 5px">Site colour</div>'+
              '<input type="text" data-wi="'+esc(x.id)+'" data-wf="color" value="'+esc(wi.color!=null?wi.color:'')+'" placeholder="Same as the app" ${STY}>'+
              '<div style="font:700 11px/1 inherit;color:var(--text-secondary,#aaa);margin:12px 2px 5px">Delivery</div>'+
              '<input type="text" inputmode="decimal" data-wi="'+esc(x.id)+'" data-wf="delivery" value="'+esc(wi.delivery!=null?wi.delivery:'')+'" placeholder="Blank = shop charge" ${STY}>'+
              `;
h=h.slice(0,i)+mid+h.slice(j);

return h})(h);

// ---- patch115
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}

// 1) a search box under the intro line
rep(`The Show switch hides it from the site only - it stays in the app and in your stock.</div>'+
        ((S.items||[]).filter(function(x){return x&&!x.isService}).map(function(x){`,
`The Show switch hides it from the site only - it stays in the app and in your stock.</div>'+
        '<input id="w_psearch" type="text" autocomplete="off" placeholder="Search products by name" value="'+esc(window.__anWSearch||'')+'" style="width:100%;box-sizing:border-box;min-height:42px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:10px;font:400 13px/1.2 inherit;margin-bottom:8px">'+
        '<div id="w_rows">'+
        ((S.items||[]).filter(function(x){return x&&!x.isService}).map(function(x){`);

// 2) close the rows container and add a no-match line
rep(`No items in stock yet.</div>'))+`,
`No items in stock yet.</div>')+'</div>'+
        '<div id="w_none" style="display:none;font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e);padding:6px 2px">No product matches that name.</div>')+`);

// 3) opening a row keeps the list exactly where it was
rep(`      var id=el.getAttribute('data-wopen');
      grab();
      window.__anWIOpen=(window.__anWIOpen===id?null:id);
      paint(); refreshList();`,
`      var id=el.getAttribute('data-wopen');
      var __sc=(function(){var all=[].slice.call(host.querySelectorAll('*')),best=-1,bt=0;
        all.forEach(function(e,n){if(e.scrollTop>bt){bt=e.scrollTop;best=n}});return {n:best,t:bt}})();
      grab();
      window.__anWIOpen=(window.__anWIOpen===id?null:id);
      paint(); refreshList();
      (function(){if(__sc.n<0||!__sc.t)return;var all=[].slice.call(host.querySelectorAll('*')),e=all[__sc.n];if(e)e.scrollTop=__sc.t})();`);

// 4) the search box filters the rows in place
rep(`  host.querySelectorAll('[data-wopen]').forEach(function(el){`,
`  (function(){
    var box=document.getElementById('w_psearch'); if(!box)return;
    var apply=function(){
      var s=String(box.value||'').trim().toLowerCase();
      window.__anWSearch=s;
      var rows=document.getElementById('w_rows'), none=document.getElementById('w_none'), shown=0;
      if(rows)[].slice.call(rows.children).forEach(function(row){
        var head=row.querySelector?row.querySelector('[data-wopen]'):null; if(!head)return;
        var hit=!s||(head.textContent||'').toLowerCase().indexOf(s)>=0;
        row.style.display=hit?'':'none'; if(hit)shown++;
      });
      if(none)none.style.display=shown?'none':'';
    };
    box.addEventListener('input',apply);
    if(window.__anWSearch)apply();
  })();
  host.querySelectorAll('[data-wopen]').forEach(function(el){`);


return h})(h);

// ---- patch116
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}

// 1) three photo slots at the bottom of the open panel
rep(`              '<div style="font:400 11px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:4px;text-align:right">'+String((wi.details||'').length)+' / 600</div>'+
            '</div>';`,
`              '<div style="font:400 11px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:4px;text-align:right">'+String((wi.details||'').length)+' / 600</div>'+
              '<div style="font:700 11px/1 inherit;color:var(--text-secondary,#aaa);margin:14px 2px 6px">Item Photos</div>'+
              '<div style="display:flex;gap:8px;flex-wrap:wrap">'+
                (function(){
                  var ph=__anWPhotos(x);
                  var out='';
                  for(var i=0;i<ph.length;i++){
                    out+='<div style="position:relative;width:64px;height:64px;border-radius:12px;overflow:hidden;border:1px solid var(--border-subtle,#333)">'+
                      '<img src="'+esc(ph[i].thumb||ph[i].photo||'')+'" style="width:100%;height:100%;object-fit:cover">'+
                      '<button type="button" data-wphdel="'+esc(x.id)+'" data-wphix="'+i+'" style="position:absolute;top:2px;right:2px;width:20px;height:20px;border-radius:50%;border:0;background:rgba(0,0,0,.65);color:#fff;font:700 12px/1 inherit;padding:0;cursor:pointer">\\u00D7</button>'+
                    '</div>';
                  }
                  if(ph.length<4){
                    out+='<button type="button" data-wphadd="'+esc(x.id)+'" style="width:64px;height:64px;border-radius:12px;border:1.5px dashed var(--border-subtle,#333);background:transparent;color:var(--accent);font:800 20px/1 inherit;cursor:pointer">+</button>';
                  }
                  return out;
                })()+
              '</div>'+
              '<div style="font:400 11px/1.45 inherit;color:var(--text-muted,#8e929e);margin:6px 2px 0">Tap + to take a photo or pick from gallery. Three or four photos let customers swipe.</div>'+
            '</div>';`);

// 2) a small helper that reads the photos an item has now, including ones added in this session
rep(`function toast(msg){`,
`function __anWPhotos(it){
  var id=String(it&&it.id||''), out=[];
  var add=function(p){ if(!p)return; var src=p.photo||p.src||''; if(!src)return; out.push({photo:src,thumb:p.photoThumb||p.thumb||src}) };
  var cache=(window.__anPhCache||{})[id];
  var list=(cache&&Array.isArray(cache.photos)&&cache.photos.length)?cache.photos:((it&&Array.isArray(it.photos)&&it.photos.length)?it.photos:[(it&&it.photo)?{photo:it.photo,photoThumb:it.photoThumb||''}:null]);
  (list||[]).forEach(function(p){ if(p) add({photo:(p.photo||p.src||''),photoThumb:(p.photoThumb||p.thumb||'')}) });
  return out.slice(0,4);
}

function toast(msg){`);

// 3) handlers: add and remove
rep(`  (function(){
    var box=document.getElementById('w_psearch'); if(!box)return;`,
`  host.querySelectorAll('[data-wphadd]').forEach(function(el){
    el.addEventListener('click',function(ev){
      ev.stopPropagation();
      var id=el.getAttribute('data-wphadd');
      var keep=(function(){var all=[].slice.call(host.querySelectorAll('*')),best=-1,bt=0;all.forEach(function(e,n){if(e.scrollTop>bt){bt=e.scrollTop;best=n}});return {n:best,t:bt}})();
      grab();
      if(!window.__anPhCache)window.__anPhCache={};
      var cur=window.__anPhCache[id]||(window.__anPhCache[id]={});
      if(!Array.isArray(cur.photos))cur.photos=[];
      if(cur.photos.length>=4)return;
      window.__anPhotoCompressed(function(p){
        if(!p)return;
        var list=window.__anPhCache[id].photos;
        list.push({photo:p.photo||p.src||'',photoThumb:p.photoThumb||p.thumb||''});
        window.__anPhCache[id].photo=list[0].photo;
        window.__anPhCache[id].photoThumb=list[0].photoThumb;
        paint(); refreshList();
        (function(){var all=[].slice.call(host.querySelectorAll('*')),e=all[keep.n];if(e&&keep.t)e.scrollTop=keep.t})();
      });
    });
  });
  host.querySelectorAll('[data-wphdel]').forEach(function(el){
    el.addEventListener('click',function(ev){
      ev.stopPropagation();
      var id=el.getAttribute('data-wphdel'), ix=+el.getAttribute('data-wphix');
      var keep=(function(){var all=[].slice.call(host.querySelectorAll('*')),best=-1,bt=0;all.forEach(function(e,n){if(e.scrollTop>bt){bt=e.scrollTop;best=n}});return {n:best,t:bt}})();
      grab();
      var it=(S.items||[]).filter(function(z){return String(z.id)===String(id)})[0]||{};
      var base=__anWPhotos(it);
      base.splice(ix,1);
      if(!window.__anPhCache)window.__anPhCache={};
      window.__anPhCache[id]={photos:base,photo:base.length?base[0].photo:'',photoThumb:base.length?base[0].photoThumb:''};
      if(!base.length)window.__anPhDel=Object.assign({},window.__anPhDel,{[String(id)]:true});
      paint(); refreshList();
      (function(){var all=[].slice.call(host.querySelectorAll('*')),e=all[keep.n];if(e&&keep.t)e.scrollTop=keep.t})();
    });
  });
  (function(){
    var box=document.getElementById('w_psearch'); if(!box)return;`);

// 4) saving carries the photos onto the item itself, through the app's own merge
rep(`    window.__anSetState(function(s){
      var st=Object.assign({},s);
      st.settings=Object.assign({},s.settings,{website:website});
      st.items=(s.items||[]).map(function(it){`,
`    window.__anSetState(function(s){
      var st=Object.assign({},s);
      st.settings=Object.assign({},s.settings,{website:website});
      try{ if(window.__anPhMerge) st=window.__anPhMerge(st) }catch(e){}
      st.items=(st.items||[]).map(function(it){`);


return h})(h);

// ---- patch117
h=(function(h){
function once(a,b){const n=h.split(a).length;if(n!==2)throw Error('Bad anchor ('+n+'): '+a.slice(0,80));h=h.replace(a,()=>b)}

// 1) the tab button
const gb=">Games</button>')";
const gi=h.indexOf(gb); if(gi<0)throw Error('games tab not found');
const btn="+"+
  "(tab==='cat'?'<button type=\"button\" data-tab=\"cat\" class=\"accent-btn\" style=\"flex:1;min-height:40px;border-radius:12px;border:0;font:800 13px/1 inherit;cursor:pointer\">Categories</button>':'<button type=\"button\" data-tab=\"cat\" style=\"flex:1;min-height:40px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-elevated,#16161c);color:var(--text-primary,#fff);font:800 13px/1 inherit;cursor:pointer\">Categories</button>')";
h=h.slice(0,gi+gb.length)+btn+h.slice(gi+gb.length);

// 2) the card and its helpers, in front of paint()
once(`function paint(){
  var st=stats();`,
`function __anCatNames(){
  var out=[], seen={};
  var add=function(n){n=String(n==null?'':n).trim();if(!n)return;var k=n.toLowerCase();if(seen[k])return;seen[k]=1;out.push(n)};
  ((S&&S.categories)||[]).forEach(add);
  (((S&&S.settings&&S.settings.games)||{}).categories||[]).forEach(function(c){add(c&&c.name)});
  ((S&&S.items)||[]).forEach(function(it){add(it&&it.category)});
  return out;
}
function __anCatCount(n){
  return ((S&&S.items)||[]).filter(function(it){return String(it&&it.category||'')===n}).length;
}
function __anCatCard(){
  var names=__anCatNames();
  var rows=names.map(function(n){
    var c=__anCatCount(n);
    return '<div style="padding:12px 0;border-bottom:1px solid var(--border-subtle,#262630)">'+
      '<div style="display:flex;gap:8px;align-items:center">'+
        '<input type="text" data-catname="'+esc(n)+'" value="'+esc(n)+'" maxlength="80" style="flex:1;min-width:0;min-height:42px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:10px;font:400 13px/1.2 inherit">'+
        '<button type="button" data-catren="'+esc(n)+'" onclick="event.stopPropagation();window.__anCatRename(this.dataset.catren,this.parentNode.firstElementChild.value)" style="min-height:42px;padding:0 12px;border-radius:11px;border:1.5px solid var(--accent,#FF1F8E);background:transparent;color:var(--accent,#FF1F8E);font:800 12px/1 inherit;cursor:pointer">Rename</button>'+
        '<button type="button" data-catdel="'+esc(n)+'" onclick="event.stopPropagation();window.__anCatDelete(this.dataset.catdel,null)" style="min-height:42px;padding:0 12px;border-radius:11px;border:1px solid var(--border-subtle,#333);background:var(--bg-card-solid,#16161c);color:var(--text-secondary,#aaa);font:800 12px/1 inherit;cursor:pointer">Delete</button>'+
      '</div>'+
      '<div style="font:400 11px/1.45 inherit;color:var(--text-muted,#8e929e);margin:6px 2px 0">'+c+(c===1?' product':' products')+' in this category</div>'+
      (window.__anCatDel===n?(
        c>0?
        '<div style="margin-top:8px;padding:10px;border-radius:12px;border:1px solid var(--border-neon,#ff1f8e5c)">'+
          '<div style="font:700 12px/1.4 inherit;color:var(--text-primary,#fff)">'+c+' product'+(c===1?'':'s')+' still in '+esc(n)+'. Move '+(c===1?'it':'them')+' to another category first, then delete it.</div>'+
          '<div style="display:flex;gap:8px;margin-top:8px">'+
            '<select data-catmove="'+esc(n)+'" style="flex:1;min-height:42px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:8px;font:400 13px/1.2 inherit">'+
              names.filter(function(x){return x!==n}).map(function(x){return '<option value="'+esc(x)+'">'+esc(x)+'</option>'}).join('')+
            '</select>'+
            '<button type="button" data-catmdel="'+esc(n)+'" onclick="event.stopPropagation();window.__anCatDelete(this.dataset.catmdel,this.parentNode.firstElementChild.value)" style="min-height:42px;padding:0 12px;border-radius:11px;border:0;background:var(--accent,#FF1F8E);color:#fff;font:800 12px/1 inherit;cursor:pointer">Move and delete</button>'+
          '</div>'+
        '</div>'
        :
        '<div style="margin-top:8px;display:flex;gap:8px;align-items:center">'+
          '<div style="font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e);flex:1">No products in this category. Delete it?</div>'+
          '<button type="button" data-catmdel="'+esc(n)+'" onclick="event.stopPropagation();window.__anCatDelete(this.dataset.catmdel,1)" style="min-height:40px;padding:0 12px;border-radius:11px;border:0;background:var(--accent,#FF1F8E);color:#fff;font:800 12px/1 inherit;cursor:pointer">Delete</button>'+
          '<button type="button" data-catcancel="1" onclick="event.stopPropagation();window.__anCatCancel()" style="min-height:40px;padding:0 12px;border-radius:11px;border:1px solid var(--border-subtle,#333);background:transparent;color:var(--text-secondary,#aaa);font:800 12px/1 inherit;cursor:pointer">Keep</button>'+
        '</div>'
      ):'')+
    '</div>';
  }).join('');
  return card('Categories',
    '<div style="font:400 12px/1.5 inherit;color:var(--text-muted,#8e929e);margin-bottom:8px">These are the categories your products and the shop site use. Rename one and its products move with it. A category that still has products cannot be deleted until you move them.</div>'+
    (rows||'<div style="font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e)">No categories yet.</div>')+
    '<div style="display:flex;gap:8px;margin-top:14px">'+
      '<input id="w_catnew" type="text" maxlength="80" placeholder="New category name" style="flex:1;min-width:0;min-height:44px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:10px;font:400 13px/1.2 inherit">'+
      '<button type="button" data-catnew="1" onclick="event.stopPropagation();window.__anCatNew()" style="min-height:44px;padding:0 14px;border-radius:12px;border:0;background:var(--accent,#FF1F8E);color:#fff;font:800 13px/1 inherit;cursor:pointer">Add</button>'+
    '</div>');
}
function __anCatRename(oldN,newN){
  var o=String(oldN||'').trim(), n=String(newN||'').trim().slice(0,80);
  if(!n)return toast('Type the new category name.');
  if(n===o)return toast('That is the same name.');
  if(__anCatNames().some(function(c){return c.toLowerCase()===n.toLowerCase()&&c!==o}))return toast('There is already a category called '+n+'.');
  window.__anSetState(function(s){
    var st=Object.assign({},s);
    var cat=(st.categories||[]).map(function(c){return String(c)===o?n:c});
    if(cat.indexOf(n)<0)cat.push(n);
    st.categories=cat;
    st.items=(st.items||[]).map(function(it){return String((it&&it.category)||'')===o?Object.assign({},it,{category:n}):it});
    var settings=Object.assign({},st.settings||{});
    var w=Object.assign({},settings.website||{});
    var cd=Object.assign({},w.categoryDisplay||{}), hc=Object.assign({},w.hiddenCategories||{});
    var ok=o.toLowerCase(), nk=n.toLowerCase();
    if(Object.prototype.hasOwnProperty.call(cd,ok)){cd[nk]=cd[ok];delete cd[ok]}
    if(Object.prototype.hasOwnProperty.call(hc,ok)){hc[nk]=hc[ok];delete hc[ok]}
    w.categoryDisplay=cd; w.hiddenCategories=hc; w.updatedAt=new Date().toISOString();
    settings.website=w;
    var g=Object.assign({},settings.games||{});
    if(Array.isArray(g.categories))g.categories=g.categories.map(function(c){return c&&String(c.name||'')===o?Object.assign({},c,{name:n}):c});
    settings.games=g;
    st.settings=settings;
    S=st; return st;
  });
  window.__anCatDel=null;
  paint(); refreshList();
  toast('Renamed to '+n+'. Its products moved with it.');
}
function __anCatDelete(n,moveTo){
  n=String(n||'').trim();
  var c=__anCatCount(n);
  if(!moveTo){window.__anCatDel=n;paint();refreshList();return}
  if(moveTo===1){
    if(c>0){window.__anCatDel=n;paint();refreshList();return}
  }
  if(c>0){
    if(!moveTo)return toast('Pick the category to move them to.');
    if(String(moveTo)===n)return toast('Pick a different category.');
    window.__anSetState(function(s){
      var st=Object.assign({},s);
      st.items=(st.items||[]).map(function(it){return String((it&&it.category)||'')===n?Object.assign({},it,{category:String(moveTo)}):it});
      S=st; return st;
    });
    toast(c+(c===1?' product':' products')+' moved to '+moveTo+'.');
  }
  window.__anSetState(function(s){
    var st=Object.assign({},s);
    st.categories=(st.categories||[]).filter(function(x){return String(x)!==n});
    var settings=Object.assign({},st.settings||{});
    var w=Object.assign({},settings.website||{});
    var cd=Object.assign({},w.categoryDisplay||{}), hc=Object.assign({},w.hiddenCategories||{});
    var k=n.toLowerCase();
    delete cd[k]; delete hc[k];
    w.categoryDisplay=cd; w.hiddenCategories=hc; w.updatedAt=new Date().toISOString();
    settings.website=w;
    var g=Object.assign({},settings.games||{});
    if(Array.isArray(g.categories))g.categories=g.categories.filter(function(x){return !(x&&String(x.name||'')===n)});
    settings.games=g;
    st.settings=settings;
    S=st; return st;
  });
  window.__anCatDel=null;
  paint(); refreshList();
  toast('Category deleted.');
}
function __anCatNew(){
  var box=document.getElementById('w_catnew'); if(!box)return;
  var n=String(box.value||'').trim().slice(0,80);
  if(!n)return toast('Type a name for the new category.');
  if(__anCatNames().some(function(c){return c.toLowerCase()===n.toLowerCase()}))return toast('There is already a category called '+n+'.');
  window.__anSetState(function(s){
    var st=Object.assign({},s);
    st.categories=(st.categories||[]).concat([n]);
    S=st; return st;
  });
  paint(); refreshList();
  toast('Category '+n+' added.');
}

function paint(){
  var st=stats();`);

// 3) render the card when its tab is active
once(`  if(tab==='shop'){
    body+=`,
`  if(tab==='cat'){
    body+=__anCatCard();
  }else if(tab==='shop'){
    body+=`);

// 5) the app's global guard turns any button whose text starts with "Delete" into a plain
// confirm. The category buttons handle their own confirmation, so they are marked as such.
once(`  host.querySelectorAll('[data-wphadd]').forEach(function(el){`,
`  host.querySelectorAll('[data-catdel],[data-catmdel]').forEach(function(b){try{b.__anOk=true}catch(e){}});
  host.querySelectorAll('[data-wphadd]').forEach(function(el){`);

// 6) expose the actions for testing from the console
once(`function paint(){
  var st=stats();`,
`window.__anCatRename=__anCatRename; window.__anCatDelete=__anCatDelete; window.__anCatNew=__anCatNew;
window.__anCatCancel=function(){window.__anCatDel=null;paint();refreshList()};
function paint(){
  var st=stats();`);


return h})(h);

// ---- patch118
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}

rep(`  return {codEnabled:{booleanValue:w.codEnabled!==false},codDefault:{booleanValue:!w.cod||!keys(w.cod).length},codItemIds:arr(keys(w.cod).map(sm)),hiddenItemIds:arr(keys(w.hiddenItems).map(sm)),hiddenCategories:arr(keys(w.hiddenCategories).map(sm)),categoryOverrides:arr(display),updatedAt:{timestampValue:new Date().toISOString()}};`,
`  return {codEnabled:{booleanValue:w.codEnabled!==false},codDefault:{stringValue:(w.codEnabled!==false?'Cash':'UPI')},hiddenItemIds:arr(keys(w.hiddenItems).map(sm)),hiddenCategories:arr(keys(w.hiddenCategories).map(sm)),categoryOverrides:arr(display),updatedAt:{timestampValue:new Date().toISOString()}};`);


return h})(h);

// ---- patch119
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}

rep(`    var lf={status:{stringValue:status}};
    var lm='updateMask.fieldPaths=status';
    if(days){ lf.deliveryDate={stringValue:fields.deliveryDate.stringValue}; lm+='&updateMask.fieldPaths=deliveryDate' }
    if(total!=null){ lf.total={doubleValue:String(total)}; lm+='&updateMask.fieldPaths=total' }`,
`    var lf={status:{stringValue:status}};
    var lm='updateMask.fieldPaths=status';
    if(days){ lf.deliveryDate={stringValue:fields.deliveryDate.stringValue}; lm+='&updateMask.fieldPaths=deliveryDate' }
    /* the lookup total is what the customer paid on the site and is never rewritten here;
       the app's own billed total goes on the order document above only */`);


return h})(h);

// ---- patch120
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}

rep(`        total:Number(val(f.total))||0, status:val(f.status)||'new',
        createdAt:val(f.createdAt),`,
`        total:Number(val(f.total))||0, status:val(f.status)||'new',
        itemTotal:Number(val(f.itemTotal))||0, deliveryCharge:Number(val(f.deliveryCharge))||0,
        deliveryDate:val(f.deliveryDate)||'', siteCode:val(f.orderCode)||'',
        createdAt:val(f.createdAt),`);

rep(`    '<div class="flex items-center justify-between mt-3"><span class="text-sm font-bold text-[var(--text-primary)]">Total</span><span class="text-2xl font-extrabold text-[var(--accent)] font-mono tabular-nums">'+inr(o.total)+'</span></div>'+`,
`    '<div class="mt-3">'+
      '<div class="flex items-center justify-between"><span class="text-xs font-semibold text-[var(--text-muted)]">Items</span><span id="anOrderItemTotal" class="text-sm font-bold text-[var(--text-primary)] font-mono tabular-nums">'+inr(__itemTotalOf(o))+'</span></div>'+
      '<div class="flex items-center justify-between mt-1"><span class="text-xs font-semibold text-[var(--text-muted)]">Delivery</span><span id="anOrderDelShow" class="text-sm font-bold text-[var(--text-primary)] font-mono tabular-nums">'+inr(__delOf(o))+'</span></div>'+
      '<div class="flex items-center justify-between mt-1.5 pt-1.5 border-t border-[var(--border-subtle)]"><span class="text-sm font-bold text-[var(--text-primary)]">Total</span><span id="anOrderTotal" class="text-2xl font-extrabold text-[var(--accent)] font-mono tabular-nums">'+inr(__itemTotalOf(o)+__delOf(o))+'</span></div>'+
    '</div>'+`);

rep(`      if(ns==='confirmed'){
        var __chg=Number((document.getElementById('anOrderDel')||{}).value)||0;
        var __nt=bill(o,null,__chg);
        setOrderStatus(o,'confirmed',0,host2,__nt);
        setTimeout(function(){ openOrder(o.id) },700);
        return;
      }
      setOrderStatus(o,ns,0,host2);`,
`      if(ns==='confirmed'){
        var __chg=Math.max(0,Number((document.getElementById('anOrderDel')||{}).value)||0);
        bill(o,null,__chg);
        setOrderStatus(o,'confirmed',0,host2,__chg);
        setTimeout(function(){ openOrder(o.id) },700);
        return;
      }
      setOrderStatus(o,ns,0,host2,Math.max(0,Number((document.getElementById('anOrderDel')||{}).value)||0));`);

rep(`    b.onclick=function(){ setOrderStatus(o,'confirmed',+b.getAttribute('data-odays'),host2) };`,
`    b.onclick=function(){ setOrderStatus(o,'confirmed',+b.getAttribute('data-odays'),host2,Math.max(0,Number((document.getElementById('anOrderDel')||{}).value)||0)) };`);

rep(`async function setOrderStatus(o,status,days,sheet,total){
  var t; try{ t=await tok() }catch(e){ t=null }
  if(!t){ if(window.__noorToast)window.__noorToast('Sign in to change this order.'); return }
  var now=new Date();
  var fields={status:{stringValue:status},statusUpdatedAt:{timestampValue:now.toISOString()}};
  if(total!=null){ fields.total={doubleValue:String(total)} }`,
`async function setOrderStatus(o,status,days,sheet,delivery){
  var t; try{ t=await tok() }catch(e){ t=null }
  if(!t){ if(window.__noorToast)window.__noorToast('Sign in to change this order.'); return }
  var now=new Date();
  var itemTotal=__itemTotalOf(o);
  var del=Math.max(0,Number(delivery!=null?delivery:__delOf(o))||0);
  var grand=itemTotal+del;
  var fields={status:{stringValue:status},statusUpdatedAt:{timestampValue:now.toISOString()},itemTotal:__numF(itemTotal),deliveryCharge:__numF(del),total:__numF(grand)};`);

rep(`    var lf={status:{stringValue:status}};
    var lm='updateMask.fieldPaths=status';
    if(days){ lf.deliveryDate={stringValue:fields.deliveryDate.stringValue}; lm+='&updateMask.fieldPaths=deliveryDate' }
    /* the lookup total is what the customer paid on the site and is never rewritten here;
       the app's own billed total goes on the order document above only */`,
`    var lf={status:{stringValue:status},itemTotal:__numF(itemTotal),deliveryCharge:__numF(del),total:__numF(grand)};
    var lm='updateMask.fieldPaths=status&updateMask.fieldPaths=itemTotal&updateMask.fieldPaths=deliveryCharge&updateMask.fieldPaths=total';
    if(days){ lf.deliveryDate={stringValue:fields.deliveryDate.stringValue}; lm+='&updateMask.fieldPaths=deliveryDate' }
    /* the track screen shows this total: the checkout item total plus the delivery charge he typed */`);

rep(`  o.status=status;
  if(total!=null){ o.total=total }`,
`  o.status=status;
  o.itemTotal=itemTotal; o.deliveryCharge=del; o.total=grand;`);

rep(`  orders=orders.map(function(x){ return x.id===o.id?Object.assign({},x,{status:o.status,total:o.total,deliveryDays:o.deliveryDays,deliveryDate:o.deliveryDate,billed:x.billed,inv:o.inv}):x });`,
`  orders=orders.map(function(x){ return x.id===o.id?Object.assign({},x,{status:o.status,total:o.total,itemTotal:o.itemTotal,deliveryCharge:o.deliveryCharge,deliveryDays:o.deliveryDays,deliveryDate:o.deliveryDate,billed:x.billed,inv:o.inv}):x });`);

rep(`    (String(o.status||'new')==='confirmed'?'<button type="button" id="anOrderWa" class="accent-btn w-full min-h-[52px] rounded-[16px] mt-3 text-base font-extrabold">Send WhatsApp to customer</button>'+'<p class="text-xs text-[var(--text-muted)] mt-1.5 text-center">PDF bill #'+esc((o.inv&&o.inv.invoiceNumber)||orderCode(o))+' \\u00B7 opens WhatsApp with the bill attached</p>':'')+`,
`    (String(o.status||'new')==='confirmed'?'<button type="button" id="anOrderWa" class="accent-btn w-full min-h-[52px] rounded-[16px] mt-3 text-base font-extrabold">Send WhatsApp to customer</button>'+'<p class="text-xs text-[var(--text-muted)] mt-1.5 text-center">PDF bill #'+esc((o.inv&&o.inv.invoiceNumber)||orderCode(o))+' \\u00B7 opens WhatsApp with the bill attached</p>'+'<button type="button" id="anOrderSumWa" class="w-full min-h-[48px] rounded-[16px] mt-2 border border-[var(--border-neon)] bg-[var(--accent-soft)] text-sm font-bold text-[var(--accent)]">Send order summary on WhatsApp</button>':'')+`);

rep(`  document.body.appendChild(host2);
  host2.addEventListener('click',function(e){ if(e.target===host2)host2.remove() });`,
`  document.body.appendChild(host2);
  host2.addEventListener('click',function(e){ if(e.target===host2)host2.remove() });
  var __delIn=document.getElementById('anOrderDel');
  function __syncTot(){
    var __d=Math.max(0,Number(__delIn&&__delIn.value)||0), __it=__itemTotalOf(o);
    var __a=document.getElementById('anOrderItemTotal'); if(__a)__a.textContent=inr(__it);
    var __b=document.getElementById('anOrderDelShow'); if(__b)__b.textContent=inr(__d);
    var __c=document.getElementById('anOrderTotal'); if(__c)__c.textContent=inr(__it+__d);
  }
  if(__delIn){ __delIn.addEventListener('input',__syncTot); __syncTot() }
  var __sumWa=document.getElementById('anOrderSumWa');
  if(__sumWa)__sumWa.onclick=function(){ window.open(waSummaryLink(o),'_blank') };`);

rep(`function waText(o){`,
`function __numF(n){ n=Math.round((Number(n)||0)*100)/100; return Math.round(n)===n?{integerValue:String(n)}:{doubleValue:n} }
function __itemTotalOf(o){
  var it=Number(o&&o.itemTotal)||0;
  if(it>0)return it;
  return Math.max(0,(Number(o&&o.total)||0)-(Number(o&&o.deliveryCharge)||0));
}
function __delOf(o){ return Math.max(0,Number(o&&o.deliveryCharge)||0) }
function waSummaryText(o){
  var lines=(o.lines||[]).map(function(l){ return '\\u2022 '+([l.model,l.color].filter(Boolean).join(' ')||'Item')+' \\u00D7 '+l.qty }).join('\\n');
  var it=__itemTotalOf(o), d=__delOf(o);
  return '\\u0BB5\\u0BA3\\u0B95\\u0BCD\\u0B95\\u0BAE\\u0BCD '+(o.name||'')+' \\u{1F64F}\\n'+'\\u0B89\\u0B99\\u0BCD\\u0B95\\u0BB3\\u0BCD \\u0B86\\u0BB0\\u0BCD\\u0B9F\\u0BB0\\u0BCD #'+(o.siteCode||orderCode(o))+'\\n'+lines+'\\n'+'\\u0BAA\\u0BCA\\u0BB0\\u0BC1\\u0B9F\\u0BCD\\u0B95\\u0BB3\\u0BCD \\u0BAE\\u0BCA\\u0BA4\\u0BCD\\u0BA4\\u0BAE\\u0BCD: \\u20B9'+Math.round(it).toLocaleString('en-IN')+'\\n'+'\\u0B9F\\u0BC6\\u0BB2\\u0BBF\\u0BB5\\u0BB0\\u0BBF \\u0B9A\\u0BBE\\u0BB0\\u0BCD\\u0B9C\\u0BCD: \\u20B9'+Math.round(d).toLocaleString('en-IN')+'\\n'+'\\u0BAE\\u0BCA\\u0BA4\\u0BCD\\u0BA4\\u0BAE\\u0BCD: \\u20B9'+Math.round(it+d).toLocaleString('en-IN')+'\\n'+'\\u2014 An Noor Mobiles';
}
function waSummaryLink(o){ var ph=String(o.phone||'').replace(/\\D/g,''); if(ph.length===10)ph='91'+ph; return 'https://wa.me/'+ph+'?text='+encodeURIComponent(waSummaryText(o)); }
function waText(o){`);

rep(`        '<button type="button" data-ost="confirmed" class="accent-btn flex-1 min-h-[48px] rounded-[16px] text-sm font-bold">Confirm order</button>'+`,
`        '<button type="button" data-ost="confirmed" class="accent-btn flex-1 min-h-[48px] rounded-[16px] text-sm font-bold">'+(String(o.status||'new')==='confirmed'?'Update delivery & total':'Confirm order')+'</button>'+`);

rep(`async function setOrderStatus(o,status,days,sheet,delivery){
  var t; try{ t=await tok() }catch(e){ t=null }`,
`function __orderStatusWord(s){
  s=String(s||'').toLowerCase();
  if(s==='new'||s==='confirmed'||s==='cancelled'||s==='delivered')return s;
  if(s==='canceled'||s==='cancel')return 'cancelled';
  return 'confirmed';
}
async function setOrderStatus(o,status,days,sheet,delivery){
  status=__orderStatusWord(status);
  var t; try{ t=await tok() }catch(e){ t=null }`);

rep(`  if(s==='cancelled')return 'Cancelled';
  if(s==='billed')return 'Billed';`,
`  if(s==='cancelled')return 'Cancelled';
  if(s==='delivered')return 'Delivered';
  if(s==='billed')return 'Billed';`);


return h})(h);

// ---- patch121
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}

rep(`    var smask=Object.keys(shopBody.fields).map(function(k){return 'updateMask.fieldPaths='+encodeURIComponent(k)}).join('&');`,
`    // Never replace a published photo with an empty local one: if this session has no photo map,
    // carry forward what the cloud already holds before anything is written.
    var __pmapEmpty=!(photos&&Object.keys(photos).length);
    if(__pmapEmpty){
      var __st2=Object.assign({},st,{items:(st.items||[]).slice()});
      for(var q=0;q<items.length;q++){
        var __f=items[q].fields;
        if(__f.photo||__f.photoThumb)continue;
        try{
          var __g=await fetch(base+'/items/'+items[q].id,{headers:H});
          if(__g.ok){
            var __gf=((await __g.json())||{}).fields||{};
            if(__gf.photo)__f.photo=__gf.photo;
            if(__gf.photoThumb)__f.photoThumb=__gf.photoThumb;
            if(__gf.photos)__f.photos=__gf.photos;
            if(__gf.photo||__gf.photoThumb||__gf.photos){
              var __pid=items[q].id;
              __st2.items=__st2.items.map(function(it){
                if(!it||publicItemId(it.id)!==__pid)return it;
                var ph=(__gf.photo||{}).stringValue||'', pt=(__gf.photoThumb||{}).stringValue||'';
                var pa=((__gf.photos||{}).arrayValue||{}).values;
                return Object.assign({},it,{photo:ph||it.photo,photoThumb:pt||it.photoThumb,
                  photos:pa?pa.map(function(v){return v.stringValue}):it.photos});
              });
            }
          }
        }catch(e){}
      }
      if(__st2.items.length)shopBody=buildShop(__st2,photos);
    }
    var smask=Object.keys(shopBody.fields).map(function(k){return 'updateMask.fieldPaths='+encodeURIComponent(k)}).join('&');`);


return h})(h);

// ---- patch122
h=(function(h){
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}

rep(`        deliveryDate:val(f.deliveryDate)||'', siteCode:val(f.orderCode)||'',`,
`        deliveryDate:val(f.deliveryDate)||'', siteCode:val(f.orderCode)||'',
        altPhone:val(f.altPhone)||'', customerEditedAt:val(f.customerEditedAt)||'',`);

rep(`    '<p class="text-xs text-[var(--text-muted)] mt-0.5">'+esc(o.phone||'')+(o.address?' \\u00B7 '+esc(o.address):'')+'</p>'+`,
`    '<p class="text-xs text-[var(--text-muted)] mt-0.5">'+esc(o.phone||'')+(o.altPhone?' / '+esc(o.altPhone):'')+(o.address?' \\u00B7 '+esc(o.address):'')+'</p>'+`);

rep(`    '<div class="mt-3">'+lines+'</div>'+`,
`    (o.customerEditedAt?'<div class="mt-2 rounded-xl border border-[var(--border-neon)] bg-[var(--accent-soft)] px-3 py-2">'+
      '<div class="text-xs font-extrabold text-[var(--accent)]">Customer changed the delivery details</div>'+
      '<div class="text-xs text-[var(--text-primary)] mt-1">Address: '+esc(o.address||'(not given)')+'</div>'+
      '<div class="text-xs text-[var(--text-primary)] mt-0.5">Phone: '+esc(o.customerPhone||o.phone||'')+(o.altPhone?' / '+esc(o.altPhone):'')+'</div>'+
    '</div>':'')+
    '<div class="mt-3">'+lines+'</div>'+`);

rep(`      '<div class="flex gap-2 mt-2">'+
        '<button type="button" data-odays="2" `,
`      (String(o.status||'new')!=='delivered'?'<button type="button" data-ost="delivered" class="w-full min-h-[48px] rounded-[16px] mt-2 border border-[var(--border-neon)] bg-[var(--accent-soft)] text-sm font-bold text-[var(--accent)]">Mark delivered</button>':'')+
      '<div class="flex gap-2 mt-2">'+
        '<button type="button" data-odays="2" `);

rep(`  var itemTotal=__itemTotalOf(o);
  var del=Math.max(0,Number(delivery!=null?delivery:__delOf(o))||0);
  var grand=itemTotal+del;
  var fields={status:{stringValue:status},statusUpdatedAt:{timestampValue:now.toISOString()},itemTotal:__numF(itemTotal),deliveryCharge:__numF(del),total:__numF(grand)};`,
`  var itemTotal=__itemTotalOf(o);
  var del=Math.max(0,Number(delivery!=null?delivery:__delOf(o))||0);
  var grand=itemTotal+del;
  // Marking an order delivered changes the status only: no money, no dates, nothing else.
  var __statusOnly=(status==='delivered');
  var fields=__statusOnly?{status:{stringValue:status},statusUpdatedAt:{timestampValue:now.toISOString()}}
    :{status:{stringValue:status},statusUpdatedAt:{timestampValue:now.toISOString()},itemTotal:__numF(itemTotal),deliveryCharge:__numF(del),total:__numF(grand)};`);

rep(`    var lf={status:{stringValue:status},itemTotal:__numF(itemTotal),deliveryCharge:__numF(del),total:__numF(grand)};
    var lm='updateMask.fieldPaths=status&updateMask.fieldPaths=itemTotal&updateMask.fieldPaths=deliveryCharge&updateMask.fieldPaths=total';`,
`    var lf=__statusOnly?{status:{stringValue:status}}:{status:{stringValue:status},itemTotal:__numF(itemTotal),deliveryCharge:__numF(del),total:__numF(grand)};
    var lm=__statusOnly?'updateMask.fieldPaths=status':'updateMask.fieldPaths=status&updateMask.fieldPaths=itemTotal&updateMask.fieldPaths=deliveryCharge&updateMask.fieldPaths=total';`);

rep(`  o.status=status;
  o.itemTotal=itemTotal; o.deliveryCharge=del; o.total=grand;`,
`  o.status=status;
  if(!__statusOnly){ o.itemTotal=itemTotal; o.deliveryCharge=del; o.total=grand; }`);


return h})(h);
fs.writeFileSync(out,h);
console.log('page built.');
