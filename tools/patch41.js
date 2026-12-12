// v41 patch (on the v40 page):
//  - remove the floating Reports filter pill
//  - "Website Sales" tab inside Reports
//  - question fields are read from the screen on save (typed answer always lands)
//  - photo sheet above every modal, picker before the sheet closes
//  - purchase photo tile above the Cancel / Save buttons
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch41.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,70));
  return h.split(from).join(to);
}

// 1) delete the floating pill script entirely
const pillStart = h.indexOf("/* Reports: sales category filter pill");
if(pillStart < 0) throw new Error('pill not found');
const pillScriptOpen = h.lastIndexOf("<script>", pillStart);
const pillScriptClose = h.indexOf("</script>", pillStart);
if(pillScriptOpen < 0 || pillScriptClose < 0) throw new Error('pill script bounds');
h = h.slice(0, pillScriptOpen) + h.slice(pillScriptClose + "</script>".length);
if(h.indexOf("anRepFilter") >= 0) throw new Error('pill still present');

// 2) Reports: Website Sales tab
const W_OLD = String.raw`{id:"sales",label:"Sales"},{id:"purchases",label:"Purchases"}`;
const W_NEW = String.raw`{id:"sales",label:"Sales"},{id:"websales",label:"Website Sales"},{id:"purchases",label:"Purchases"}`;
h = rep(h, W_OLD, W_NEW, 1);

const R_OLD = String.raw`a==="sales"&&(0,j.jsxs)("div",{className:"glass-card rounded-[20px] p-4 sm:p-5 space-y-3 p`;
const R_NEW = String.raw`a==="websales"&&(()=>{var __w=x.filter(function(i){return i.source==="website"});var __rev=__w.reduce(function(s,i){return s+(i.grandTotal||0)},0);var __cost=__w.reduce(function(s,i){return s+(i.items||[]).reduce(function(t,l){return t+(l.costPrice||0)*(l.qty||0)},0)},0);return (0,j.jsxs)("div",{className:"space-y-4",children:[(0,j.jsxs)("div",{className:"glass-card rounded-[20px] p-4 sm:p-5",children:[(0,j.jsx)("h3",{className:"text-sm font-extrabold text-[var(--text-primary)] print:text-black",children:"Website Sales"}),(0,j.jsx)("p",{className:"text-xs text-[var(--text-muted)] mt-1",children:"Orders placed from the website in this period."})]}),(0,j.jsxs)("div",{className:"grid grid-cols-1 sm:grid-cols-3 gap-3",children:[(0,j.jsxs)("div",{className:"glass-card rounded-[20px] p-4",children:[(0,j.jsx)("div",{className:"text-[11px] font-bold text-[var(--text-muted)] uppercase",children:"Sales Revenue"}),(0,j.jsx)("div",{className:"font-mono font-bold text-lg text-[var(--text-primary)] mt-1",children:z(__rev)})]}),(0,j.jsxs)("div",{className:"glass-card rounded-[20px] p-4",children:[(0,j.jsx)("div",{className:"text-[11px] font-bold text-[var(--text-muted)] uppercase",children:"Item Cost"}),(0,j.jsx)("div",{className:"font-mono font-bold text-lg text-[var(--text-primary)] mt-1",children:z(__cost)})]}),(0,j.jsxs)("div",{className:"glass-card rounded-[20px] p-4",children:[(0,j.jsx)("div",{className:"text-[11px] font-bold text-[var(--text-muted)] uppercase",children:"Profit"}),(0,j.jsx)("div",{className:"font-mono font-bold text-lg "+(__rev-__cost>=0?"text-[var(--accent)]":"text-red-500"),children:z(__rev-__cost)})]})]}),(0,j.jsxs)("div",{className:"glass-card rounded-[20px] p-4 sm:p-5 space-y-2",children:[(0,j.jsx)("h3",{className:"text-sm font-extrabold text-[var(--text-primary)] print:text-black",children:"Website Orders"}),(__w.length===0?(0,j.jsx)("p",{className:"text-xs text-[var(--text-muted)]",children:"No website orders in this period."}):(0,j.jsx)("div",{className:"space-y-2",children:__w.map(function(o){return (0,j.jsxs)("div",{className:"flex items-center justify-between gap-3 text-xs border-b border-[var(--border-subtle)] pb-2",children:[(0,j.jsxs)("div",{className:"min-w-0",children:[(0,j.jsx)("div",{className:"font-bold text-[var(--text-primary)] truncate",children:o.invoiceNumber}),(0,j.jsx)("div",{className:"text-[var(--text-muted)] truncate",children:o.customerName||"Website customer"})]}),(0,j.jsx)("div",{className:"font-mono font-bold text-[var(--text-primary)]",children:z(o.grandTotal)})]},o.id)})}))]})]})})()||` + R_OLD.slice(0,0) + R_OLD;
h = rep(h, R_OLD, R_NEW, 1);

// 3) question fields: read what is on screen at save time
const SV_OLD = String.raw`  var games=D.games||{};`;
const SV_NEW = String.raw`  harvestQuestions();
  var games=D.games||{};`;
h = rep(h, SV_OLD, SV_NEW, 1);

const HQ_OLD = String.raw`function questionsCard(){`;
const HQ_NEW = String.raw`function harvestQuestions(){
  try{
    var els=document.querySelectorAll('[data-qf]');
    for(var i=0;i<els.length;i++){
      var el=els[i], qi=+el.getAttribute('data-qi'), f=el.getAttribute('data-qf'), qq=gamesQ()[qi];
      if(!qq)continue;
      if(f==='options'){ qq.options=String(el.value||'').split('\n').map(function(v){return v.trim()}).filter(Boolean); }
      else qq[f]=el.value;
    }
  }catch(e){}
}
function questionsCard(){`;
h = rep(h, HQ_OLD, HQ_NEW, 1);

// 4) photo sheet above every modal, and pick before closing so the tap stays a gesture
const SZ_OLD = String.raw`position:fixed;inset:0;z-index:2147483500;background:rgba(0,0,0,.62)`;
const SZ_NEW = String.raw`position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.62)`;
h = rep(h, SZ_OLD, SZ_NEW, 1);

const CB_OLD = String.raw`host.querySelector('[data-p="cam"]').onclick=function(){close();pick(true,cb)};
  host.querySelector('[data-p="gal"]').onclick=function(){close();pick(false,cb)};`;
const CB_NEW = String.raw`host.querySelector('[data-p="cam"]').onclick=function(){pick(true,cb);close()};
  host.querySelector('[data-p="gal"]').onclick=function(){pick(false,cb);close()};`;
h = rep(h, CB_OLD, CB_NEW, 1);

// 5) purchase photo tile: move it above the Cancel / Save buttons
const OLD_SLOT = String.raw`(0,H.jsx)("div",{id:"anPurPhotoSlot",style:{marginTop:"10px"}}),`;
h = rep(h, OLD_SLOT, '', 1);

const FOOT_OLD = String.raw`(0,H.jsxs)("div",{className:"shrink-0 px-4 sm:px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex gap-3",children:[(0,H.jsx)("button",{type:"button",onClick:aa,`;
const FOOT_NEW = String.raw`(0,H.jsx)("div",{id:"anPurPhotoSlot",style:{padding:"10px 16px",borderTop:"1px solid var(--border-subtle)",background:"var(--bg-elevated)"}}),(0,H.jsxs)("div",{className:"shrink-0 px-4 sm:px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex gap-3",children:[(0,H.jsx)("button",{type:"button",onClick:aa,`;
h = rep(h, FOOT_OLD, FOOT_NEW, 1);


// 6) Games entry in the menu, beside Website
const NAV_OLD = String.raw`...(me?[{id:"__website",label:"Website",icon:lw}]:[])`;
const NAV_NEW = String.raw`...(me?[{id:"__website",label:"Website",icon:lw}]:[]),...(me?[{id:"__games",label:"Games",icon:lw}]:[])`;
h = rep(h, NAV_OLD, NAV_NEW, 1);

const NAVH_OLD = String.raw`if(U==="__website"){et(!1),window.__anWeb&&window.__anWeb.open(t);return}`;
const NAVH_NEW = String.raw`if(U==="__website"){et(!1),window.__anWeb&&window.__anWeb.open(t);return}if(U==="__games"){et(!1),window.__anGames&&window.__anGames.open(t);return}`;
h = rep(h, NAVH_OLD, NAVH_NEW, 1);

const WEBEX_OLD = String.raw`window.__anWeb={open:open,close:close};`;
const WEBEX_NEW = String.raw`window.__anWeb={open:open,close:close};
window.__anGames={open:function(st){
  if(!st){window.__anWeb.open(window.__anStateGet&&window.__anStateGet());}
  else window.__anWeb.open(st);
  setTimeout(function(){
    var b=document.querySelector('[data-tab="games"]');
    if(b)b.click();
  },60);
}};`;
h = rep(h, WEBEX_OLD, WEBEX_NEW, 1);

if(h.indexOf('anRepFilter')>=0) throw new Error('pill still present');
if(h.indexOf('websales')<0) throw new Error('website sales tab missing');
if(h.indexOf('harvestQuestions')<0) throw new Error('harvest missing');
if(h.indexOf('anPurPhotoSlot')<0) throw new Error('purchase tile missing');
if(h.indexOf('__anGames')<0) throw new Error('games menu missing');
fs.writeFileSync(out,h);
console.log('v41 patch applied.');
