// v59 combined patch: the v58 page plus every fix since.
// 58 sync banner always readable, 59 card below Net Profit, 60 his own category editor under
// Website > Shop, 61 publish upiQr, 62 Game History forced token + honest empty/failure text,
// 63 sync banner names the cause, 64 question pool note, 65 Game History inside Games,
// 66 category list seeded from his stock categories.
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch59.js <in.html> <out.html>');process.exit(1);}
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

fs.writeFileSync(out,h);
console.log('v59 page built.');