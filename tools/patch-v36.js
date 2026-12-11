// v36 patch (on the v35 page): Website screen photo pickers + game questions/results,
// public catalogue sync, and website orders reaching the app. One step, three parts.
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch-v36.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
function rep(a,b){const n=h.split(a).length-1;if(n!==1)throw new Error('anchor x'+n+': '+a.slice(0,70));h=h.replace(a,b);}

// ---- part 1: the Website screen gets the app theme, photo pickers, game questions and results
const OVERLAY = String.raw`/* ===== v32: Website menu screen (owner only) ===== */
(function(){
'use strict';
var DEF_LINK='https://tokiyotokiyo143-collab.github.io/annoor-shop-preview/';
var S=null, D=null, tab='shop', q='', host=null;
var FB_P='hale-thought-sk4jk';
var FB_DB='ai-studio-annoormobileserv-79e2d0fb-f5a5-466e-ba26-e8e1b8bb698a';
var FB_BASE='https://firestore.googleapis.com/v1/projects/'+FB_P+'/databases/'+FB_DB+'/documents/';
async function fbCtx(){
  var fb=window.__anOh&&window.__anOh();
  var u=fb&&fb.auth&&fb.auth.currentUser;
  if(!u||!u.email)return null;
  var shop=String(u.email).toLowerCase().split('@').join('-at-').split('.').join('-');
  var tok=await u.getIdToken();
  return {shop:shop,tok:tok};
}
async function publishGame(g){
  var c=await fbCtx(); if(!c)return;
  var H={'Authorization':'Bearer '+c.tok,'Content-Type':'application/json'};
  var base=FB_BASE+'publicShops/'+c.shop;
  var now=new Date().toISOString();
  try{
    await fetch(base+'/game/config',{method:'PATCH',headers:H,body:JSON.stringify({fields:{
      open:{booleanValue:!!g.open},
      seconds:{integerValue:String(Math.max(5,Math.min(600,+g.seconds||30)))},
      maxPlayers:{integerValue:String(Math.max(1,Math.min(200,+g.maxPlayers||10)))},
      showPoints:{booleanValue:g.points!==false},
      updatedAt:{timestampValue:now}
    }})});
    var list=(g.questions||[]).filter(function(x){return String(x.text||'').trim()});
    var want={}; list.forEach(function(x){want[x.id]=1});
    var r=await fetch(base+'/questions?pageSize=300',{headers:H});
    if(r.ok){ var j=await r.json(); (j.documents||[]).forEach(function(d){ var id=String(d.name||'').split('/').pop(); if(id&&!want[id])fetch(base+'/questions/'+id,{method:'DELETE',headers:H}) }) }
    for(var i=0;i<list.length;i++){
      var x=list[i];
      await fetch(base+'/questions/'+x.id,{method:'PATCH',headers:H,body:JSON.stringify({fields:{
        text:{stringValue:String(x.text||'')}, correct:{stringValue:String(x.correct||'')},
        link:{stringValue:String(x.link||'')}, image:{stringValue:String(x.image||'')},
        updatedAt:{timestampValue:now}
      }})});
    }
  }catch(e){}
}
async function loadResults(){
  var c=await fbCtx(); if(!c)return;
  try{
    var r=await fetch(FB_BASE+'publicShops/'+c.shop+'/plays?pageSize=30',{headers:{Authorization:'Bearer '+c.tok}});
    if(!r.ok)return;
    var j=await r.json();
    D.results=(j.documents||[]).map(function(d){
      var f=d.fields||{};
      return {name:(f.name||{}).stringValue||'Player', won:!!(f.won||{}).booleanValue,
        question:(f.questionText||{}).stringValue||'', at:(f.answeredAt||{}).timestampValue||''};
    });
    if(tab==='games')paint();
  }catch(e){}
}

function esc(v){return String(v==null?'':v).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function num(v,d){v=+v;return isFinite(v)?v:(d||0)}
function inr(n){return '\u20B9'+Math.round((+n||0)).toLocaleString('en-IN')}
function isOwner(st){
  try{
    var us=(st.settings&&st.settings.users)||[], id=st.settings&&st.settings.activeUserId;
    var u=null; for(var i=0;i<us.length;i++) if(us[i].id===id) u=us[i];
    if(u) return u.role==='owner';
    for(var j=0;j<us.length;j++) if(us[j].role==='owner') return false;
    return true;
  }catch(e){return false}
}
function mk(tag,css,html){var e=document.createElement(tag);if(css)e.style.cssText=css;if(html!=null)e.innerHTML=html;return e}

/* Read the app's own theme values and copy them onto this screen, so it always
   looks exactly like the rest of the app (dark or light). */
var THEME_VARS=['--bg-app','--bg-card','--bg-card-solid','--bg-input','--bg-elevated','--bg-header',
  '--text-primary','--text-secondary','--text-muted','--border-subtle','--border-neon',
  '--accent','--accent-hover','--accent-soft','--accent-glow','--card-shadow'];
function themeSnapshot(){
  var out={}, root=document.getElementById('root');
  var src=(root&&root.firstElementChild)||document.body;
  var cs=getComputedStyle(src), rs=getComputedStyle(document.documentElement);
  for(var i=0;i<THEME_VARS.length;i++){
    var n=THEME_VARS[i], v=cs.getPropertyValue(n).trim()||rs.getPropertyValue(n).trim();
    if(v) out[n]=v;
  }
  var bg=cs.backgroundColor, rgb=getComputedStyle(document.body).backgroundColor;
  if(!bg||bg==='rgba(0, 0, 0, 0)') bg=rgb;
  if(!bg||bg==='rgba(0, 0, 0, 0)') bg=rs.getPropertyValue('--bg-app').trim()||'#000';
  out['--an-bg']=out['--bg-app']||bg;
  out['--an-fg']=out['--text-primary']||cs.color||'#fff';
  return out;
}
function themeCss(t){
  var out='';
  for(var k in t){ if(Object.prototype.hasOwnProperty.call(t,k)) out+=k+':'+t[k]+';'; }
  return out;
}
function val(id){var e=document.getElementById(id);return e?e.value:''}
function setv(id,v){var e=document.getElementById(id);if(e)e.value=v}

function stats(){
  var items=(S.items||[]).filter(function(i){return !i.isService});
  var pieces=0, withPhoto=0;
  items.forEach(function(i){pieces+=num(i.pieces);if(i.photo||i.photoThumb)withPhoto++});
  var sold=0, bills=0;
  (S.invoices||[]).forEach(function(v){
    if(v.status!=='active')return;
    var dt=v.docType||'invoice';
    if(dt!=='invoice'&&dt!=='return')return;
    bills++; var sign=dt==='return'?-1:1;
    (v.items||[]).forEach(function(li){sold+=sign*num(li.qty)});
  });
  return {skus:items.length,pieces:pieces,live:withPhoto,bills:bills,sold:sold};
}

function field(label,id,value,ph,type){
  return '<div style="margin-top:12px">'+
    '<label style="display:block;font:700 12px/1.2 inherit;color:var(--text-secondary,#aaa);margin-bottom:6px">'+esc(label)+'</label>'+
    '<input id="'+id+'" type="'+(type||'text')+'" value="'+esc(value)+'" placeholder="'+esc(ph||'')+'" style="width:100%;box-sizing:border-box;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:11px 12px;font:400 14px/1.2 inherit">'+
  '</div>';
}
function card(title,inner){
  return '<div class="glass-card" style="margin-top:14px;padding:14px">'+
    '<div style="font:900 12px/1 inherit;letter-spacing:.06em;text-transform:uppercase;color:var(--text-secondary,#aaa);margin-bottom:4px">'+esc(title)+'</div>'+inner+'</div>';
}
function btn(label,id,primary){
  if(primary) return '<button type="button" id="'+id+'" class="accent-btn" style="min-height:42px;padding:0 16px;border-radius:12px;border:0;font:800 13px/1 inherit;cursor:pointer">'+esc(label)+'</button>';
  return '<button type="button" id="'+id+'" style="min-height:42px;padding:0 14px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-elevated,#16161c);color:var(--text-primary,#fff);font:800 13px/1 inherit;cursor:pointer">'+esc(label)+'</button>';
}
function imgRow(label,id,data,size){
  return '<div style="margin-top:12px">'+
    '<label style="display:block;font:700 12px/1.2 inherit;color:var(--text-secondary,#aaa);margin-bottom:6px">'+esc(label)+'</label>'+
    '<div style="display:flex;align-items:center;gap:12px">'+
      '<div id="'+id+'_box" style="width:'+size+'px;height:'+size+'px;border-radius:14px;border:1px dashed var(--border-subtle,#333);background:var(--bg-input,#111);display:flex;align-items:center;justify-content:center;overflow:hidden;flex:none">'+
        (data?'<img src="'+esc(data)+'" style="width:100%;height:100%;object-fit:cover">':'<span style="font:800 20px/1 inherit;color:var(--accent,#FF1F8E)">+</span>')+
      '</div>'+
      '<div style="display:flex;flex-direction:column;gap:8px">'+btn('Upload',id+'_up')+btn('Remove',id+'_rm')+
        '<input type="file" accept="image/*" id="'+id+'_file" style="position:absolute;width:1px;height:1px;opacity:0;overflow:hidden"></div>'+
    '</div>'+
  '</div>';
}


function qEmpty(){ return {id:'q'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),text:'',image:'',link:'',correct:''} }
function gamesQ(){ if(!D.games.questions||!D.games.questions.length)D.games.questions=[qEmpty()]; return D.games.questions }

function questionsCard(){
  var list=gamesQ().map(function(q,i){
    return '<div style="margin-top:10px;padding:10px;border-radius:14px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111)">'+
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">'+
        '<span style="font:900 11px/1 inherit;letter-spacing:.06em;text-transform:uppercase;color:var(--text-muted,#8e929e)">Question '+(i+1)+'</span>'+
        '<button type="button" data-qdel="'+i+'" style="min-height:30px;padding:0 10px;border-radius:9px;border:1px solid var(--border-subtle,#333);background:transparent;color:var(--text-secondary,#aaa);font:800 11px/1 inherit">Remove</button></div>'+
      '<textarea data-qf="text" data-qi="'+i+'" placeholder="Question the customer sees" style="width:100%;box-sizing:border-box;margin-top:8px;min-height:64px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-elevated,#16161c);color:var(--text-primary,#fff);padding:10px 11px;font:400 13px/1.4 inherit">'+esc(q.text||'')+'</textarea>'+
      '<input data-qf="correct" data-qi="'+i+'" type="text" value="'+esc(q.correct||'')+'" placeholder="Correct answer (typed exactly)" style="width:100%;box-sizing:border-box;margin-top:8px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-elevated,#16161c);color:var(--text-primary,#fff);padding:10px 11px;font:400 13px/1.3 inherit">'+
      '<input data-qf="link" data-qi="'+i+'" type="text" value="'+esc(q.link||'')+'" placeholder="Link to show under the question (optional)" style="width:100%;box-sizing:border-box;margin-top:8px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-elevated,#16161c);color:var(--text-primary,#fff);padding:10px 11px;font:400 13px/1.3 inherit">'+
      '<div style="margin-top:8px">'+imgRow('Question image','qimg_'+i,q.image,64)+'</div>'+
    '</div>';
  }).join('');
  return '<div class="glass-card" style="margin-top:14px;padding:14px">'+
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">'+
      '<div style="font:900 12px/1 inherit;letter-spacing:.06em;text-transform:uppercase;color:var(--text-secondary,#aaa)">Questions</div>'+
      '<button type="button" id="q_add" class="accent-btn" style="min-height:34px;padding:0 12px;border-radius:10px;border:0;font:800 12px/1 inherit">Add question</button></div>'+
    '<div style="font:400 11px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:6px">Each player gets one question. The answer you type here is what the site checks against.</div>'+
    list+'</div>';
}

function resultsCard(){
  var rows=(D.results||[]).map(function(r){
    var ok=r.won;
    return '<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border-subtle,#222)">'+
      '<span style="flex:1;min-width:0"><span style="display:block;font:800 12px/1.3 inherit;color:var(--text-primary,#fff)">'+esc(r.name||'Player')+'</span>'+
      '<span style="display:block;font:400 11px/1.3 inherit;color:var(--text-muted,#8e929e)">'+esc(r.question||'')+'</span></span>'+
      '<span style="font:900 11px/1 inherit;color:'+(ok?'#10B981':'#EF4444')+'">'+(ok?'WON':'LOST')+'</span></div>';
  }).join('');
  return '<div class="glass-card" style="margin-top:14px;padding:14px">'+
    '<div style="font:900 12px/1 inherit;letter-spacing:.06em;text-transform:uppercase;color:var(--text-secondary,#aaa)">Game results</div>'+
    (rows?'<div style="margin-top:6px">'+rows+'</div>':'<div style="font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:6px">No plays yet.</div>')+'</div>';
}

function paint(){
  var st=stats();
  var body='';
  if(tab==='shop'){
    body+=
      card('Shop site link',
        '<div style="display:flex;gap:8px;margin-top:8px">'+
          '<input id="w_link" type="text" value="'+esc(D.link)+'" style="flex:1;min-width:0;box-sizing:border-box;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:11px 12px;font:400 13px/1.2 inherit">'+
          btn('Copy','w_copy',true)+
        '</div>'+
        '<div style="font:400 11px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:8px">This is the link customers open. Change it when the site moves.</div>')+
      card('Shop details',
        field('Shop name','w_name',D.name,'e.g. AN-NOOR Mobile Service Point')+
        field('Address line','w_addr',D.address,'e.g. Salem Junction, Post Office Main Road')+
        field('Banner line','w_banner',D.banner,'e.g. All models available - call 8015563261')+
        field('Delivery charge (\u20B9)','w_deliv',D.delivery,'0','text')+
        field('UPI ID','w_upi',D.upi,'e.g. shop@upi')+

        imgRow('Shop logo','w_logo',D.logo,64)+
        imgRow('Banner image','w_bimg',D.bannerImg,72)+
        imgRow('UPI QR image','w_qr',D.qr,64))+
      card('Accent colour',
        '<div id="w_acc" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px">'+
          ['#FF1F8E','#22D3EE','#F59E0B','#10B981','#8B5CF6','#EF4444'].map(function(c){
            var on=c.toLowerCase()===String(D.accent).toLowerCase();
            return '<button type="button" data-acc="'+c+'" style="width:40px;height:40px;border-radius:12px;border:2px solid '+(on?'#fff':'transparent')+';background:'+c+';cursor:pointer"></button>';
          }).join('')+
        '</div>')+
      card('Cash on delivery',
        '<div style="font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:6px">Turn COD on only for the items you can deliver with cash on delivery.</div>'+
        '<input id="w_q" type="text" value="'+esc(q)+'" placeholder="Search model, colour or brand" style="width:100%;box-sizing:border-box;margin-top:10px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:10px 12px;font:400 13px/1.2 inherit">'+
        '<div id="w_list" style="margin-top:10px;max-height:280px;overflow:auto"></div>');
  } else {
    var g=D.games;
    body+=
      card('Game settings',
        field('Seconds per question','g_sec',g.seconds,'30','text')+
        field('Max players','g_players',g.maxPlayers,'10','text')+
        '<div style="margin-top:12px;display:flex;align-items:center;gap:10px">'+
          '<input type="checkbox" id="g_points" '+(g.points?'checked':'')+' style="width:20px;height:20px;accent-color:#FF1F8E">'+
          '<label for="g_points" style="font:700 13px/1.2 inherit;color:var(--text-primary,#fff)">Show points</label>'+
        '</div>'+
        '<div style="margin-top:12px;display:flex;align-items:center;gap:10px">'+
          '<input type="checkbox" id="g_open" '+(g.open?'checked':'')+' style="width:20px;height:20px;accent-color:#FF1F8E">'+
          '<label for="g_open" style="font:700 13px/1.2 inherit;color:var(--text-primary,#fff)">Game open on the website</label>'+
        '</div>')+
      questionsCard()+
      resultsCard();
  }
  var head=
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px">'+
      '<div><div style="font:900 19px/1.1 inherit;color:var(--text-primary,#fff)">Website</div>'+
      '<div style="font:400 12px/1.3 inherit;color:var(--text-muted,#8e929e);margin-top:3px">Owner only</div></div>'+
      '<button type="button" id="w_close" style="width:40px;height:40px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);font:800 16px/1 inherit;cursor:pointer">\u00D7</button>'+
    '</div>'+
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px">'+
      [['Products live',st.live],['Stock pieces',st.pieces],['Items sold',st.sold]].map(function(x){
        return '<div class="glass-card" style="border-radius:14px;padding:10px">'+
          '<div style="font:900 18px/1 inherit;color:var(--accent,#FF1F8E)">'+esc(x[1])+'</div>'+
          '<div style="font:600 10px/1.3 inherit;color:var(--text-muted,#8e929e);margin-top:4px">'+esc(x[0])+'</div></div>';
      }).join('')+
    '</div>'+
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px">'+
      [['Orders',0],['Pending',0],['Cancelled',0]].map(function(x){
        return '<div class="glass-card" style="border-radius:14px;padding:10px">'+
          '<div style="font:900 18px/1 inherit;color:var(--text-primary,#fff)">'+esc(x[1])+'</div>'+
          '<div style="font:600 10px/1.3 inherit;color:var(--text-muted,#8e929e);margin-top:4px">'+esc(x[0])+'</div></div>';
      }).join('')+
    '</div>'+
    '<div style="font:400 11px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:8px">Orders, pending and cancelled show 0 until the shop site is live and taking orders.</div>'+
    '<div style="display:flex;gap:8px;margin-top:14px">'+
      (tab==='shop'?'<button type="button" data-tab="shop" class="accent-btn" style="flex:1;min-height:40px;border-radius:12px;border:0;font:800 13px/1 inherit;cursor:pointer">Shop</button>':'<button type="button" data-tab="shop" style="flex:1;min-height:40px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-elevated,#16161c);color:var(--text-primary,#fff);font:800 13px/1 inherit;cursor:pointer">Shop</button>')+
      (tab==='games'?'<button type="button" data-tab="games" class="accent-btn" style="flex:1;min-height:40px;border-radius:12px;border:0;font:800 13px/1 inherit;cursor:pointer">Games</button>':'<button type="button" data-tab="games" style="flex:1;min-height:40px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-elevated,#16161c);color:var(--text-primary,#fff);font:800 13px/1 inherit;cursor:pointer">Games</button>')+
    '</div>';
  var TH=themeSnapshot();
  host.innerHTML=
    '<div style="position:fixed;inset:0;z-index:2147483600;'+themeCss(TH)+'background:var(--an-bg,#0b0b0f);color:var(--an-fg,#fff);color-scheme:'+(function(){try{return getComputedStyle(document.documentElement).colorScheme||'dark'}catch(e){return 'dark'}})()+';display:flex;flex-direction:column">'+
      '<div style="padding:16px 16px 10px">'+head+'</div>'+
      '<div id="w_body" style="flex:1;overflow-y:auto;padding:0 16px 90px">'+body+'</div>'+
      '<div style="position:absolute;left:0;right:0;bottom:0;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(to top,var(--an-bg,#0b0b0f) 60%,transparent);display:flex;gap:8px">'+
        '<div style="flex:1"></div>'+btn('Save','w_save',true)+
      '</div>'+
    '</div>';
  wire();
}

function refreshList(){
  var box=document.getElementById('w_list'); if(!box)return;
  var s=(q||'').trim().toLowerCase();
  var items=(S.items||[]).filter(function(i){return !i.isService});
  if(s)items=items.filter(function(i){return (String(i.model||'')+' '+String(i.color||'')+' '+String(i.brand||'')+' '+String(i.category||'')).toLowerCase().indexOf(s)>=0});
  var shown=items.slice(0,60);
  box.innerHTML=shown.length? shown.map(function(i){
    var on=!!(D.cod[i.id]);
    return '<label style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--border-subtle,#222)">'+
      '<input type="checkbox" data-cod="'+esc(i.id)+'" '+(on?'checked':'')+' style="width:20px;height:20px;accent-color:#FF1F8E;flex:none">'+
      '<span style="flex:1;min-width:0;font:600 12px/1.35 inherit;color:var(--text-primary,#fff)">'+esc([i.model,i.color,i.brand].filter(Boolean).join(' \u00B7 '))+
      '<span style="display:block;font:400 11px/1.3 inherit;color:var(--text-muted,#8e929e)">'+esc(i.category||'')+' \u00B7 '+inr(i.sellingPrice)+' \u00B7 '+num(i.pieces)+' pc</span></span>'+
    '</label>';
  }).join('') : '<div style="font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e);padding:8px 0">No items match.</div>';
  if(items.length>shown.length)box.innerHTML+='<div style="font:400 11px/1.4 inherit;color:var(--text-muted,#8e929e);padding:8px 0">Showing first '+shown.length+' of '+items.length+' - type to narrow it down.</div>';
  box.querySelectorAll('input[data-cod]').forEach(function(cb){
    cb.addEventListener('change',function(){var id=cb.getAttribute('data-cod');if(cb.checked)D.cod[id]=true;else delete D.cod[id]});
  });
}

function compressFile(file,maxDim,capChars,cb){
  var rd=new FileReader();
  rd.onload=function(){
    var im=new Image();
    im.onload=function(){
      try{
        var sc=Math.min(1,maxDim/Math.max(im.width||1,im.height||1));
        var cv=document.createElement('canvas');
        cv.width=Math.max(1,Math.round((im.width||1)*sc)); cv.height=Math.max(1,Math.round((im.height||1)*sc));
        var cx=cv.getContext('2d');
        if(!cx){cb('');return}
        cx.fillStyle='#fff'; cx.fillRect(0,0,cv.width,cv.height); cx.drawImage(im,0,0,cv.width,cv.height);
        var qy=0.82,du=cv.toDataURL('image/jpeg',qy),g=0;
        while(du.length>capChars&&qy>0.4&&g<10){qy-=0.06;du=cv.toDataURL('image/jpeg',qy);g++}
        cb(du);
      }catch(e){cb('')}
    };
    im.onerror=function(){cb('')};
    im.src=String(rd.result||'');
  };
  rd.readAsDataURL(file);
}

/* Same Camera / Gallery sheet the item photos use; falls back to a plain picker. */
function pickImage(cb,maxDim,capChars){
  var done=function(file){ if(!file){return} compressFile(file,maxDim,capChars,function(du){ if(du)cb(du); else toast('Could not read that photo.') }) };
  if(window.__anPhotoSrc){ window.__anPhotoSrc(done); return; }
  var inp=document.createElement('input');inp.type='file';inp.accept='image/*';
  inp.style.cssText='position:fixed;width:1px;height:1px;opacity:0';
  document.body.appendChild(inp);
  inp.addEventListener('change',function(){
    var f=inp.files&&inp.files[0]; try{inp.value=''}catch(e){}
    inp.remove(); done(f);
  });
  inp.click();
}

function wire(){
  var c=document.getElementById('w_close'); if(c)c.addEventListener('click',close);
  host.querySelectorAll('[data-tab]').forEach(function(b){b.addEventListener('click',function(){grab();tab=b.getAttribute('data-tab');paint();refreshList();if(tab==='games')loadResults()})});
  host.querySelectorAll('[data-acc]').forEach(function(b){b.addEventListener('click',function(){grab();D.accent=b.getAttribute('data-acc');paint();refreshList()})});
  var cp=document.getElementById('w_copy');
  if(cp)cp.addEventListener('click',function(){
    var v=val('w_link')||D.link; D.link=v;
    var done=function(){cp.textContent='Copied';setTimeout(function(){cp.textContent='Copy'},1200)};
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(v).then(done).catch(fallback)}else fallback();
    function fallback(){try{var t=document.createElement('textarea');t.value=v;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();done()}catch(e){}}
  });
  var lq=document.getElementById('w_q');
  if(lq)lq.addEventListener('input',function(){q=lq.value;refreshList()});
  [['w_logo','logo',256],['w_bimg','bannerImg',800],['w_qr','qr',380]].forEach(function(cfg){
    var up=document.getElementById(cfg[0]+'_up'), rm=document.getElementById(cfg[0]+'_rm'), box=document.getElementById(cfg[0]+'_box');
    var put=function(du){ grab(); if(cfg[1]==='gQuestionImage'){ D.games.questionImage=du } else { D[cfg[1]]=du } paint(); refreshList(); };
    if(up)up.addEventListener('click',function(){pickImage(put,cfg[2],140000)});
    if(rm)rm.addEventListener('click',function(){put('')});
  });
  host.querySelectorAll('[data-qf]').forEach(function(el){
    el.addEventListener('input',function(){
      var i=+el.getAttribute('data-qi'), f=el.getAttribute('data-qf'), q=gamesQ()[i];
      if(q)q[f]=el.value;
    });
  });
  host.querySelectorAll('[data-qdel]').forEach(function(b){
    b.addEventListener('click',function(){
      var i=+b.getAttribute('data-qdel');
      D.games.questions.splice(i,1);
      if(!D.games.questions.length)D.games.questions=[qEmpty()];
      paint(); refreshList();
    });
  });
  var qa=document.getElementById('q_add');
  if(qa)qa.addEventListener('click',function(){ D.games.questions.push(qEmpty()); paint(); refreshList(); });
  gamesQ().forEach(function(q,i){
    var up=document.getElementById('qimg_'+i+'_up'), rm=document.getElementById('qimg_'+i+'_rm');
    var put=function(du){ q.image=du||''; paint(); refreshList(); };
    if(up)up.addEventListener('click',function(){ pickImage(put,800,140000) });
    if(rm)rm.addEventListener('click',function(){ put('') });
  });
  var sv=document.getElementById('w_save'); if(sv)sv.addEventListener('click',save);
  refreshList();
}

function grab(){
  if(!D)return;
  if(tab==='shop'){
    var v;
    v=document.getElementById('w_link'); if(v)D.link=v.value.trim();
    v=document.getElementById('w_name'); if(v)D.name=v.value;
    v=document.getElementById('w_addr'); if(v)D.address=v.value;
    v=document.getElementById('w_banner'); if(v)D.banner=v.value;
    v=document.getElementById('w_deliv'); if(v)D.delivery=v.value;
    v=document.getElementById('w_upi'); if(v)D.upi=v.value.trim();
  }else{
    var g=D.games;
    var e;
    e=document.getElementById('g_sec'); if(e)g.seconds=Math.max(5,Math.min(600,num(e.value,30)));
    e=document.getElementById('g_players'); if(e)g.maxPlayers=Math.max(1,Math.min(200,num(e.value,10)));
    e=document.getElementById('g_points'); if(e)g.points=!!e.checked;
    e=document.getElementById('g_open'); if(e)g.open=!!e.checked;
    e=document.getElementById('g_link'); if(e)g.questionLink=e.value.trim();
  }
}

function save(){
  grab();
  var website={
    link:D.link||DEF_LINK, bannerLine:D.banner||'', bannerImage:D.bannerImg||'',
    accent:D.accent||'#FF1F8E', deliveryCharge:num(D.delivery,0),
    cod:D.cod||{}, updatedAt:new Date().toISOString()
  };
  var games=D.games||{};
  if(!window.__anSetState){toast('Could not save - open this from the app menu.');return}
  window.__anSetState(function(s){
    var st=Object.assign({},s);
    st.settings=Object.assign({},s.settings,{
      shopName:D.name||s.settings.shopName,
      address:D.address||s.settings.address,
      upiId:D.upi||s.settings.upiId,
      logoDataUrl:D.logo||s.settings.logoDataUrl,
      upiQrDataUrl:D.qr||s.settings.upiQrDataUrl,
      website:website,
      games:games
    });
    S=st;
    return st;
  });
  try{ publishGame(games) }catch(e){}
  toast('Website settings saved');
}

function toast(msg){
  var t=document.getElementById('w_toast');
  if(!t){t=document.createElement('div');t.id='w_toast';t.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:96px;z-index:2147483601;background:var(--bg-card-solid,#0E0E12);color:var(--text-primary,#fff);border:1px solid var(--border-neon,#FF1F8E);border-radius:14px;padding:10px 16px;font:700 13px/1.2 inherit;max-width:88%';document.body.appendChild(t)}
  t.textContent=msg; t.style.display='block';
  clearTimeout(t.__h); t.__h=setTimeout(function(){t.style.display='none'},1800);
}

function open(state){
  if(!state||!state.settings){toast('Open this from the app menu.');return}
  if(!isOwner(state)){toast('Only the shop owner can open Website settings.');return}
  S=state;
  var s=state.settings||{}, w=s.website||{}, g=s.games||{};
  D={
    link:w.link||DEF_LINK, name:w.shopName||s.shopName||'', address:w.address||s.address||'',
    banner:w.bannerLine||'', bannerImg:w.bannerImage||'', accent:w.accent||'#FF1F8E',
    delivery:w.deliveryCharge!=null?w.deliveryCharge:0, upi:w.upiId||s.upiId||'',
    logo:s.logoDataUrl||'', qr:s.upiQrDataUrl||'', cod:Object.assign({},w.cod||{}),
    games:{seconds:g.seconds||30,maxPlayers:g.maxPlayers||10,points:g.points!==false,
      question:g.question||'',questionImage:g.questionImage||'',questionLink:g.questionLink||'',open:!!g.open}
  };
  q=''; tab='shop';
  if(!host){host=document.createElement('div');host.id='anweb';document.body.appendChild(host)}
  paint(); refreshList();
}
function close(){ if(host)host.innerHTML=''; }

window.__anWeb={open:open,close:close};
})();`;
{
  const START='/* ===== v32: Website menu screen (owner only) ===== */';
  const ENDM='window.__anWeb={open:open,close:close};';
  const TAIL='})();';
  const i=h.indexOf(START);
  if(i<0) throw new Error('v32 overlay marker not found');
  const j=h.indexOf(ENDM,i);
  if(j<0) throw new Error('v32 overlay end marker not found');
  const k=h.indexOf(TAIL,j);
  if(k<0) throw new Error('v32 overlay tail not found');
  const end=k+TAIL.length;
  const oldLen=end-i;
  if(oldLen<15000||oldLen>40000) throw new Error('unexpected overlay size '+oldLen);
  h=h.slice(0,i)+OVERLAY+h.slice(end);
}

// ---- part 2: the app publishes its public catalogue by itself
rep('return{app:pB,auth:hI,db:LP}}', 'return{app:pB,auth:hI,db:LP}}window.__anOh=oh;');
rep('try{await phWrite(__anSp.photos,__anSp.ids)}catch(i){Vn("warn","persistAppState.photos","Photo store write failed",String(i))}return r}',
    'try{await phWrite(__anSp.photos,__anSp.ids)}catch(i){Vn("warn","persistAppState.photos","Photo store write failed",String(i))}try{window.__anCatPing&&window.__anCatPing(t)}catch(__e){}return r}');
const CAT = String.raw`(function(){
'use strict';
var P='hale-thought-sk4jk';
var DB='ai-studio-annoormobileserv-79e2d0fb-f5a5-466e-ba26-e8e1b8bb698a';
var BASE='https://firestore.googleapis.com/v1/projects/'+P+'/databases/'+DB+'/documents/';
function keyOf(email){return String(email||'').toLowerCase().split('@').join('-at-').split('.').join('-')}
function S(v){return {stringValue:String(v==null?'':v)}}
function N(v){return {doubleValue:Number(v)||0}}
function I(v){return {integerValue:String(Math.max(0,Math.round(Number(v)||0)))}}
function TS(){return {timestampValue:new Date().toISOString()}}

/* Only what a customer may see. Nothing else leaves the app. */
function buildItems(st){
  var out=[];
  ((st&&st.items)||[]).forEach(function(it){
    if(!it||it.isService)return;
    var price=Number(it.sellingPrice)||0;
    if(!(price>0))return;                       // no price, not on the site
    var f={
      model:S(it.model||''), color:S(it.color||''), alsoFits:S(it.alsoFits||''),
      category:S(it.category||''), price:N(price), pieces:I(it.pieces),
      updatedAt:TS()
    };
    if(it.photo)f.photo=S(it.photo);
    if(it.photoThumb)f.photoThumb=S(it.photoThumb);
    out.push({id:String(it.id||'').replace(/[^A-Za-z0-9_-]/g,''), fields:f});
  });
  return out;
}
function buildShop(st){
  var s=(st&&st.settings)||{}, w=s.website||{};
  return {fields:{
    shopName:S(s.shopName||''), address:S(s.address||''), bannerLine:S(w.bannerLine||''),
    logo:S(s.logoDataUrl||''), bannerImage:S(w.bannerImage||''), upiId:S(s.upiId||''),
    deliveryCharge:N(w.deliveryCharge||0), updatedAt:TS()
  }};
}

var lastHash='', timer=null, running=false;
function hashOf(st){
  try{return JSON.stringify(buildItems(st)).length+':'+buildItems(st).map(function(x){return x.id+x.fields.pieces.integerValue+(x.fields.price.doubleValue)}).join(',')}catch(e){return ''}
}

async function push(st){
  if(running)return false;
  running=true;
  try{
    var fb=window.__anOh&&window.__anOh();
    if(!fb||!fb.auth||!fb.auth.currentUser||!fb.auth.currentUser.email)return false;
    var shop=keyOf(fb.auth.currentUser.email);
    var tok=await fb.auth.currentUser.getIdToken();
    var H={'Authorization':'Bearer '+tok,'Content-Type':'application/json'};
    var base=BASE+'publicShops/'+shop;

    await fetch(base,{method:'PATCH',headers:H,body:JSON.stringify(buildShop(st))});

    var items=buildItems(st);
    var want={};
    items.forEach(function(x){if(x.id)want[x.id]=1});

    var listed=await fetch(base+'/items?pageSize=300',{headers:H});
    var have=[];
    if(listed.ok){
      var j=await listed.json();
      (j.documents||[]).forEach(function(d){
        var id=String(d.name||'').split('/').pop();
        if(id)have.push(id);
      });
    }
    for(var k=0;k<have.length;k++){
      if(!want[have[k]]) await fetch(base+'/items/'+have[k],{method:'DELETE',headers:H});
    }
    for(var m=0;m<items.length;m++){
      if(!items[m].id)continue;
      await fetch(base+'/items/'+items[m].id,{method:'PATCH',headers:H,body:JSON.stringify({fields:items[m].fields})});
    }
    lastHash=hashOf(st);
    return true;
  }catch(e){
    return false;
  }finally{
    running=false;
  }
}

/* Called after every app save. Debounced so a burst of edits costs one push. */
window.__anCatPing=function(st){
  if(timer)clearTimeout(timer);
  timer=setTimeout(function(){
    var h=hashOf(st);
    if(h===lastHash)return;
    push(st);
  },15000);
};
window.__anCatalogue={push:push,build:function(st){return {shop:buildShop(st),items:buildItems(st)}}};
})();`;
rep('</body>', '<script>\n'+CAT+'\n</script>\n</body>');

// ---- part 3: website orders reach the app
rep('window.__anSetState=vr;', 'window.__anSetState=vr;window.__anStateGet=function(){return t};');
const ORD = String.raw`(function(){
'use strict';
var P='hale-thought-sk4jk';
var DB='ai-studio-annoormobileserv-79e2d0fb-f5a5-466e-ba26-e8e1b8bb698a';
var BASE='https://firestore.googleapis.com/v1/projects/'+P+'/databases/'+DB+'/documents/';
var orders=[], shopKey='', pollTimer=null, host=null, seenKey='';

function keyOf(e){return String(e||'').toLowerCase().split('@').join('-at-').split('.').join('-')}
function val(f){ if(!f)return ''; return f.stringValue!==undefined?f.stringValue:(f.integerValue!==undefined?f.integerValue:(f.doubleValue!==undefined?f.doubleValue:(f.timestampValue||''))) }
function inr(n){return '\u20B9'+Math.round(+n||0).toLocaleString('en-IN')}
function esc(v){return String(v==null?'':v).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function tok(){var fb=window.__anOh&&window.__anOh();var u=fb&&fb.auth&&fb.auth.currentUser;return u&&u.email?u.getIdToken().then(function(t){shopKey=keyOf(u.email);return t}):Promise.resolve(null)}
function state(){ try{ return window.__anStateGet?window.__anStateGet():null }catch(e){ return null } }

function loadSeen(){
  try{ return JSON.parse(localStorage.getItem('anOrdersSeen__'+shopKey)||'{}') }catch(e){ return {} }
}
function saveSeen(o){ try{ localStorage.setItem('anOrdersSeen__'+shopKey,JSON.stringify(o)) }catch(e){} }

async function poll(){
  if(!shopKey){ try{ await tok() }catch(e){} }
  if(!shopKey) return;
  var t; try{ t=await tok() }catch(e){ return }
  if(!t) return;
  try{
    var r=await fetch(BASE+'publicShops/'+shopKey+'/orders?pageSize=25',{headers:{Authorization:'Bearer '+t}});
    if(!r.ok) return;
    var j=await r.json();
    var list=(j.documents||[]).map(function(d){
      var f=d.fields||{}, id=String(d.name||'').split('/').pop();
      var lines=(f.lines&&f.lines.arrayValue&&f.lines.arrayValue.values)||[];
      return {
        id:id,
        name:val(f.customerName), phone:val(f.customerPhone), address:val(f.address), note:val(f.note),
        total:Number(val(f.total))||0, status:val(f.status)||'new',
        createdAt:val(f.createdAt),
        lines:lines.map(function(l){
          var m=(l.mapValue&&l.mapValue.fields)||{};
          return {itemId:val(m.itemId), model:val(m.model), color:val(m.color), qty:Number(val(m.qty))||1, price:Number(val(m.price))||0};
        })
      };
    }).filter(function(o){return o.status!=='billed'&&o.status!=='cancelled'});
    list.sort(function(a,b){return String(b.createdAt).localeCompare(String(a.createdAt))});
    var seen=loadSeen(), fresh=0;
    list.forEach(function(o){ if(!seen[o.id]){ seen[o.id]=Date.now(); fresh++ } });
    saveSeen(seen);
    orders=list;
    if(fresh>0&&window.__noorToast) window.__noorToast(fresh===1?'New website order':fresh+' new website orders');
    paintCard();
  }catch(e){}
}

function onDash(){ return (document.body.innerText||'').indexOf('Quick Actions')>=0 }

function paintCard(){
  if(!host){ host=document.createElement('div'); host.id='anOrders'; }
  if(!orders.length){ if(host.parentNode)host.parentNode.removeChild(host); return }
  if(!onDash()){ if(host.parentNode)host.parentNode.removeChild(host); return }
  var st=state();
  var wrap=document.querySelector('#root main, #root');
  if(!wrap)return;
  if(!host.parentNode){
    var anchor=document.querySelector('#root .space-y-4, #root .space-y-3, #root .space-y-5');
    var target=anchor||wrap;
    if(target.firstChild) target.insertBefore(host,target.firstChild); else target.appendChild(host);
  }
  var rows=orders.slice(0,3).map(function(o){
    return '<button type="button" data-oid="'+esc(o.id)+'" style="display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:transparent;border:0;padding:8px 0;border-bottom:1px solid var(--border-subtle,#222);cursor:pointer">'+
      '<span style="flex:1;min-width:0"><span style="display:block;font:800 13px/1.3 inherit;color:var(--text-primary,#fff)">'+esc(o.name||'Customer')+'</span>'+
      '<span style="display:block;font:400 11px/1.3 inherit;color:var(--text-muted,#8e929e)">'+esc(o.phone||'')+' \u00B7 '+(o.lines||[]).length+' item'+((o.lines||[]).length===1?'':'s')+'</span></span>'+
      '<span style="font:900 13px/1 inherit;color:var(--accent,#FF1F8E)">'+inr(o.total)+'</span></button>';
  }).join('');
  host.innerHTML='<div class="glass-card" style="margin:0 0 12px;padding:12px 14px">'+
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">'+
      '<div style="font:900 12px/1 inherit;letter-spacing:.06em;text-transform:uppercase;color:var(--text-secondary,#aaa)">Website Order'+(orders.length>1?'s':'')+'</div>'+
      '<div style="font:800 11px/1 inherit;color:var(--accent,#FF1F8E)">'+orders.length+' waiting</div></div>'+
    '<div style="margin-top:6px">'+rows+'</div></div>';
  host.querySelectorAll('[data-oid]').forEach(function(b){ b.addEventListener('click',function(){ openOrder(b.getAttribute('data-oid')) }) });
}

function openOrder(id){
  var o=orders.filter(function(x){return x.id===id})[0];
  if(!o)return;
  var old=document.getElementById('anOrderSheet'); if(old)old.remove();
  var host2=document.createElement('div'); host2.id='anOrderSheet';
  host2.style.cssText='position:fixed;inset:0;z-index:2147483400;background:rgba(0,0,0,.72);display:flex;align-items:flex-end;justify-content:center';
  var lines=(o.lines||[]).map(function(l){
    return '<div style="display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid var(--border-subtle,#222)">'+
      '<span style="font:600 12px/1.35 inherit;color:var(--text-primary,#fff)">'+esc([l.model,l.color].filter(Boolean).join(' \u00B7 ')||'Item')+' \u00D7 '+l.qty+'</span>'+
      '<span style="font:700 12px/1 inherit;color:var(--text-primary,#fff)">'+inr(l.price*l.qty)+'</span></div>';
  }).join('');
  host2.innerHTML='<div style="width:100%;max-width:520px;max-height:88vh;overflow:auto;background:var(--bg-card-solid,#0E0E12);border:1px solid var(--border-subtle,#333);border-radius:20px 20px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom))">'+
    '<div style="font:900 17px/1.2 inherit;color:var(--text-primary,#fff)">'+esc(o.name||'Website order')+'</div>'+
    '<div style="font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:3px">'+esc(o.phone||'')+(o.address?' \u00B7 '+esc(o.address):'')+'</div>'+
    '<div style="margin-top:12px">'+lines+'</div>'+
    (o.note?'<div style="margin-top:10px;font:400 12px/1.4 inherit;color:var(--text-secondary,#aaa)">Note: '+esc(o.note)+'</div>':'')+
    '<div style="display:flex;justify-content:space-between;margin-top:12px;font:900 15px/1 inherit;color:var(--accent,#FF1F8E)"><span>Total</span><span>'+inr(o.total)+'</span></div>'+
    '<button type="button" id="anOrderBill" class="accent-btn" style="width:100%;min-height:52px;border-radius:14px;border:0;margin-top:14px;font:900 15px/1 inherit">Bill it and send on WhatsApp</button>'+
    '<button type="button" id="anOrderClose" style="width:100%;min-height:46px;border-radius:14px;border:1px solid var(--border-subtle,#333);background:transparent;color:var(--text-secondary,#aaa);margin-top:8px;font:800 13px/1 inherit">Close</button></div>';
  document.body.appendChild(host2);
  host2.addEventListener('click',function(e){ if(e.target===host2)host2.remove() });
  document.getElementById('anOrderClose').onclick=function(){ host2.remove() };
  document.getElementById('anOrderBill').onclick=function(){ bill(o,host2) };
}

function bill(o,sheet){
  var st=state();
  if(!st||!window.__anSetState){ if(window.__noorToast)window.__noorToast('Open this from the app to bill it.'); return }
  var now=new Date().toISOString(), seq=(st.settings.nextInvoiceSeq||1), prefix=st.settings.invoicePrefix||'AN-';
  var inv={
    id:'inv_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
    docType:'invoice', invoiceNumber:prefix+String(seq).padStart(4,'0'),
    date:now.slice(0,10), createdAt:now, updatedAt:now,
    customerId:'', customerName:o.name||'Website customer', customerPhone:o.phone||'',
    billType:'invoice', items:[], subtotal:0, discountType:'amount', discountValue:0, discountAmount:0,
    gstRatePercent:0, gstAmount:0, grandTotal:0, paymentMode:'Cash', amountPaid:0, balanceDue:0,
    status:'active', source:'website', websiteOrderId:o.id||'', notes:'Website order '+(o.id||'')
  };
  var sub=0;
  (o.lines||[]).forEach(function(l){
    var it=(st.items||[]).filter(function(x){return x.id===l.itemId})[0]||
           (st.items||[]).filter(function(x){return !x.isService&&String(x.model||'').toLowerCase()===String(l.model||'').toLowerCase()&&String(x.color||'').toLowerCase()===String(l.color||'').toLowerCase()})[0];
    var qty=Math.max(1,Number(l.qty)||1), price=Number(l.price)||(it?Number(it.sellingPrice)||0:0), total=price*qty;
    sub+=total;
    inv.items.push({id:'pln_'+Math.random().toString(36).slice(2,10), itemId:it?it.id:'', name:[it?it.brand:'',it?it.model:l.model,it?it.color:l.color].filter(Boolean).join(' '),
      category:it?it.category:'', brand:it?it.brand:'', model:it?it.model:l.model, color:it?it.color:l.color, qty:qty,
      costPrice:it?Number(it.costPrice)||0:0, sellingPrice:price, total:total});
  });
  inv.subtotal=sub; inv.grandTotal=sub; inv.amountPaid=sub; inv.balanceDue=0;
  window.__anSetState(function(s){
    var items=(s.items||[]).map(function(it){
      var line=inv.items.filter(function(l){return l.itemId===it.id})[0];
      return line?Object.assign({},it,{pieces:Math.max(0,(Number(it.pieces)||0)-line.qty),updatedAt:now}):it;
    });
    return Object.assign({},s,{
      settings:Object.assign({},s.settings,{nextInvoiceSeq:seq+1}),
      items:items,
      invoices:[inv].concat(s.invoices||[])
    });
  });
  if(window.__noorSend){ try{ window.__noorSend(inv,st.settings) }catch(e){} }
  markBilled(o.id);
  if(sheet)sheet.remove();
  if(window.__noorToast) window.__noorToast('Bill '+inv.invoiceNumber+' saved');
}

async function markBilled(id){
  try{
    var t=await tok(); if(!t)return;
    await fetch(BASE+'publicShops/'+shopKey+'/orders/'+id+'?updateMask.fieldPaths=status',{
      method:'PATCH',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},
      body:JSON.stringify({fields:{status:{stringValue:'billed'}}})
    });
    orders=orders.filter(function(o){return o.id!==id});
    paintCard();
  }catch(e){}
}

function start(){
  if(pollTimer)return;
  poll();
  pollTimer=setInterval(poll,25000);
  setInterval(paintCard,5000);
}
if(document.readyState==='complete')setTimeout(start,3000);
else window.addEventListener('load',function(){setTimeout(start,3000)});
window.__anOrders={poll:poll,list:function(){return orders}};
})();`;
rep('</body>', '<script>\n'+ORD+'\n</script>\n</body>');

fs.writeFileSync(out,h);
console.log('v36 patch applied: website screen, catalogue sync and website orders.');
