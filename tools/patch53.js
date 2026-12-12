// v54 patch (on the v51 page): "Game History" screen in the app.
// Reads publicShops/{shop}/plays with the owner's signed-in account and shows
// newest first: name, phone, WON/LOST, correct/total, points, date/time,
// with a summary (plays, wins, losses) and an empty state.
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch53.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,60));
  return h.split(from).join(to);
}

// 1) menu entry beside Games
h = rep(h, String.raw`...(me?[{id:"__games",label:"Games",icon:lw}]:[])`,
           String.raw`...(me?[{id:"__games",label:"Games",icon:lw}]:[]),...(me?[{id:"__gamehistory",label:"Game History",icon:lw}]:[])`, 1);

// 2) open handler
h = rep(h, String.raw`if(U==="__games"){et(!1),window.__anGames&&window.__anGames.open(t);return}`,
           String.raw`if(U==="__games"){et(!1),window.__anGames&&window.__anGames.open(t);return}if(U==="__gamehistory"){et(!1),window.__anGH&&window.__anGH.open(t);return}`, 1);

// 3) the screen itself, appended after the Games bridge
const ANCHOR = String.raw`    if(b)b.click();
  },60);
}};`;
const SCREEN = String.raw`    if(b)b.click();
  },60);
}};
/* ===== Game History screen (reads the shop's plays) ===== */
(function(){
'use strict';
var FB_P='hale-thought-sk4jk';
var FB_DB='ai-studio-annoormobileserv-79e2d0fb-f5a5-466e-ba26-e8e1b8bb698a';
var BASE='https://firestore.googleapis.com/v1/projects/'+FB_P+'/databases/'+FB_DB+'/documents/';
var host=null, rows=[], st='loading', errText='';

function esc(v){return String(v==null?'':v).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function keyOf(email){return String(email||'').toLowerCase().split('@').join('-at-').split('.').join('-')}
function el(tag,css,html){var e=document.createElement(tag);if(css)e.style.cssText=css;if(html!=null)e.innerHTML=html;return e}
function num(v){v=+v;return isFinite(v)?v:0}
function when(iso){
  if(!iso)return '';
  var d=new Date(iso);
  if(isNaN(d.getTime()))return String(iso).slice(0,16);
  try{return d.toLocaleString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:true})}catch(e){return d.toISOString().slice(0,16).replace('T',' ')}
}

function load(){
  st='loading';errText='';paint();
  var fb=window.__anOh&&window.__anOh();
  var u=fb&&fb.auth&&fb.auth.currentUser;
  if(!u||!u.email){st='error';errText='Sign in with the shop account to load game history.';paint();return}
  var shop=keyOf(u.email);
  Promise.resolve(u.getIdToken()).then(function(tok){
    return fetch(BASE+'publicShops/'+shop+'/plays?pageSize=300',{headers:{'Authorization':'Bearer '+tok}});
  }).then(function(r){
    if(!r.ok)throw new Error('status '+r.status);
    return r.json();
  }).then(function(j){
    var docs=(j&&j.documents)||[];
    rows=docs.map(function(d){
      var f=d.fields||{};
      return {
        name:(f.name&&f.name.stringValue)||'',
        phone:(f.phone&&f.phone.stringValue)||'',
        won:!!(f.won&&f.won.booleanValue),
        correct:num(f.correct&&f.correct.integerValue),
        total:num(f.total&&f.total.integerValue),
        points:num(f.points&&f.points.integerValue),
        at:(f.at&&(f.at.timestampValue||f.at.stringValue))||''
      };
    }).sort(function(a,b){return String(b.at).localeCompare(String(a.at))});
    st='ready';paint();
  }).catch(function(e){
    st='error';errText='Could not load plays'+(e&&e.message?' ('+e.message+')':'')+'.';paint();
  });
}

function chip(label,value,color){
  return '<div style="flex:1;min-width:0;border:1px solid var(--border-subtle,#2a2a33);background:var(--bg-card-solid,#0E0E12);border-radius:16px;padding:10px 12px">'+
    '<div style="font:700 10px/1.2 inherit;letter-spacing:.06em;color:var(--text-muted,#8b8b99);text-transform:uppercase">'+esc(label)+'</div>'+
    '<div style="font:800 18px/1.2 inherit;margin-top:4px;color:'+(color||'var(--text-primary,#fff)')+'">'+esc(value)+'</div></div>';
}

function rowHtml(p){
  var badge=p.won?'<span style="font:800 10px/1 inherit;color:#0b0b0f;background:#22c55e;border-radius:999px;padding:4px 8px">WON</span>'
                 :'<span style="font:800 10px/1 inherit;color:#fff;background:#ef4444;border-radius:999px;padding:4px 8px">LOST</span>';
  return '<div style="border:1px solid var(--border-subtle,#2a2a33);background:var(--bg-card-solid,#0E0E12);border-radius:16px;padding:12px;margin-top:10px">'+
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px">'+
      '<div style="min-width:0">'+
        '<div style="font:800 14px/1.2 inherit;color:var(--text-primary,#fff);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(p.name||'No name')+'</div>'+
        '<div style="font:600 12px/1.3 inherit;color:var(--text-secondary,#b9b9c6);margin-top:2px">'+esc(p.phone||'-')+'</div>'+
      '</div>'+badge+
    '</div>'+
    '<div style="display:flex;gap:14px;margin-top:8px;font:700 12px/1.3 inherit;color:var(--text-secondary,#b9b9c6)">'+
      '<span>'+p.correct+'/'+p.total+' correct</span><span>'+p.points+' pts</span>'+
    '</div>'+
    '<div style="font:600 11px/1.3 inherit;color:var(--text-muted,#8b8b99);margin-top:4px">'+esc(when(p.at))+'</div>'+
  '</div>';
}

function paint(){
  if(!host)return;
  var wins=0;for(var i=0;i<rows.length;i++)if(rows[i].won)wins++;
  var losses=rows.length-wins;
  var body='';
  if(st==='loading')body='<div style="padding:26px 0;text-align:center;font:600 13px/1.4 inherit;color:var(--text-muted,#8b8b99)">Loading plays...</div>';
  else if(st==='error')body='<div style="padding:22px 0;text-align:center;font:600 13px/1.4 inherit;color:#ef4444">'+esc(errText)+'</div>';
  else if(!rows.length)body='<div style="border:1px dashed var(--border-subtle,#2a2a33);border-radius:16px;padding:26px 16px;margin-top:12px;text-align:center">'+
      '<div style="font:800 14px/1.3 inherit;color:var(--text-primary,#fff)">No plays yet</div>'+
      '<div style="font:600 12px/1.5 inherit;color:var(--text-muted,#8b8b99);margin-top:6px">When a customer finishes the game on your website, their name, phone and score appear here.</div></div>';
  else body=rows.map(rowHtml).join('');
  host.innerHTML='';
  var wrap=el('div','min-height:100%;max-width:640px;margin:0 auto;padding:16px 14px 40px');
  var head=el('div','display:flex;align-items:center;gap:10px;margin-bottom:12px');
  var back=el('button','min-height:44px;min-width:44px;border-radius:14px;border:1px solid var(--border-subtle,#2a2a33);background:var(--bg-input,#111);color:var(--text-primary,#fff);font:800 16px/1 inherit;cursor:pointer','&#8592;');
  back.type='button';back.setAttribute('aria-label','Back');back.onclick=function(){close()};
  var title=el('div','font:800 18px/1.2 inherit;color:var(--text-primary,#fff);flex:1','Game History');
  var ref=el('button','min-height:40px;padding:0 12px;border-radius:12px;border:1px solid var(--border-neon,rgba(255,31,142,.5));background:var(--accent-soft,rgba(255,31,142,.15));color:var(--accent,#FF1F8E);font:800 12px/1 inherit;cursor:pointer','Refresh');
  ref.type='button';ref.onclick=function(){load()};
  head.appendChild(back);head.appendChild(title);head.appendChild(ref);
  wrap.appendChild(head);
  wrap.appendChild(el('div','display:flex;gap:8px;margin-bottom:6px',chip('Plays',String(rows.length))+chip('Wins',String(wins),'#22c55e')+chip('Losses',String(losses),'#ef4444')));
  wrap.appendChild(el('div','',body));
  host.appendChild(wrap);
}

function open(state){
  if(host&&host.parentNode)host.parentNode.removeChild(host);
  host=el('div','position:fixed;inset:0;z-index:2147483600;background:var(--bg-app,#08080b);overflow-y:auto;-webkit-overflow-scrolling:touch');
  host.id='anGHHost';
  document.body.appendChild(host);
  rows=[];st='loading';
  paint();
  load();
}
function close(){
  if(host&&host.parentNode)host.parentNode.removeChild(host);
  host=null;
}
window.__anGH={open:open,close:close,reload:load};
})();`;
h = rep(h, ANCHOR, SCREEN, 1);

if(h.indexOf('__anGH')<0) throw new Error('game history screen missing');
if(h.indexOf('__gamehistory')<0) throw new Error('game history menu missing');
fs.writeFileSync(out,h);
console.log('v54 patch applied: Game History screen.');
