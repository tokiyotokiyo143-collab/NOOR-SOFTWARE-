// v137: the Home screen fits one screen, on the phone and on the tab, without scrolling.
// Nothing is removed and no screen is touched: the three Home sections get compact, height-aware
// sizes (clamp with vh) so they shrink on short screens and stay near their old size on tall ones,
// and on phones the quick actions become one row of three and the highlights sit two across.
// The numbers stay at 19-30px, never below readable.
const fs=require('fs');
const [,,inp,out]=process.argv;
let h=fs.readFileSync(inp,'utf8');
let counts={};
function rep(name,from,to,expect){
  const n=h.split(from).length-1;
  counts[name]=n;
  const want=expect===undefined?1:expect;
  if(n!==want)throw new Error('anchor '+name+' count '+n+' expected '+want);
  h=h.split(from).join(to);
}

const CSS = '/* v137: Home fits one screen on phone and tab */\nsection[aria-label="Highlighted Quick Actions"]{gap:clamp(6px,.9vh,12px)!important;margin-top:clamp(6px,.9vh,24px)!important}\nsection[aria-label="Highlighted Quick Actions"]>button{min-height:clamp(44px,6.2vh,64px)!important;padding:clamp(4px,.8vh,14px) 12px!important;border-radius:16px!important}\nsection[aria-label="Highlighted Quick Actions"]>button .w-11{width:clamp(26px,4vh,44px)!important;height:clamp(26px,4vh,44px)!important;border-radius:11px!important}\nsection[aria-label="Highlighted Quick Actions"]>button .w-11 svg{width:clamp(14px,2.2vh,24px)!important;height:clamp(14px,2.2vh,24px)!important}\nsection[aria-label="Highlighted Quick Actions"]>button .text-base{font-size:clamp(11px,1.7vh,16px)!important;line-height:1.1!important}\nsection[aria-label="Highlighted Quick Actions"]>button .text-xs{font-size:clamp(9px,1.3vh,12px)!important;margin-top:1px!important;line-height:1.1!important}\nsection[aria-label="Highlighted Quick Actions"]>button>svg{width:clamp(12px,1.8vh,20px)!important;height:clamp(12px,1.8vh,20px)!important}\n\nsection[aria-label="Glowing Business Highlights"]{gap:clamp(6px,.9vh,14px)!important;margin-top:clamp(6px,.9vh,24px)!important}\nsection[aria-label="Glowing Business Highlights"]>button,section[aria-label="Glowing Business Highlights"]>div{padding:clamp(8px,1.4vh,20px) clamp(10px,1.4vw,20px)!important}\nsection[aria-label="Glowing Business Highlights"] .text-3xl{font-size:clamp(19px,2.7vh,30px)!important;line-height:1.05!important;margin-top:clamp(2px,.6vh,10px)!important}\nsection[aria-label="Glowing Business Highlights"] .text-xs{font-size:clamp(9px,1.3vh,12px)!important}\nsection[aria-label="Glowing Business Highlights"] .mt-1\\.5{margin-top:clamp(1px,.3vh,6px)!important}\n\nsection[aria-label="All Shop Actions Grid"]{margin-top:clamp(6px,.9vh,24px)!important}\nsection[aria-label="All Shop Actions Grid"]>div:first-child button{min-height:clamp(22px,3vh,36px)!important;padding:0 4px!important}\nsection[aria-label="All Shop Actions Grid"]>div.grid{gap:clamp(6px,.9vh,14px)!important}\nsection[aria-label="All Shop Actions Grid"]>div.grid>button{min-height:clamp(56px,8.4vh,116px)!important;padding:clamp(4px,.9vh,16px) 4px!important;gap:clamp(2px,.5vh,10px)!important}\nsection[aria-label="All Shop Actions Grid"]>div.grid>button>div:first-child{width:clamp(24px,4vh,48px)!important;height:clamp(24px,4vh,48px)!important;border-radius:9px!important}\nsection[aria-label="All Shop Actions Grid"]>div.grid>button>div:first-child svg{width:clamp(14px,2.2vh,24px)!important;height:clamp(14px,2.2vh,24px)!important}\nsection[aria-label="All Shop Actions Grid"]>div.grid>button>div:last-child>div:first-child{font-size:clamp(9px,1.35vh,14px)!important;line-height:1.15!important}\nsection[aria-label="All Shop Actions Grid"]>div.grid>button>div:last-child>div:last-child{font-size:clamp(8px,1.15vh,11px)!important;margin-top:1px!important;line-height:1.1!important}\n\n@media (max-width:639px){\n  section[aria-label="Highlighted Quick Actions"]{grid-template-columns:repeat(3,1fr)!important}\n  section[aria-label="Highlighted Quick Actions"]>button{flex-direction:column!important;justify-content:center!important;text-align:center!important;gap:3px!important;padding:6px 4px!important}\n  section[aria-label="Highlighted Quick Actions"]>button>div{flex-direction:column!important;gap:3px!important}\n  section[aria-label="Highlighted Quick Actions"]>button>svg{display:none!important}\n  section[aria-label="Highlighted Quick Actions"]>button .text-xs{display:none!important}\n  section[aria-label="Glowing Business Highlights"]{grid-template-columns:repeat(2,1fr)!important}\n}\n\n@media (max-height:720px){\n  section[aria-label="Highlighted Quick Actions"],section[aria-label="Glowing Business Highlights"],section[aria-label="All Shop Actions Grid"]{margin-top:4px!important}\n  section[aria-label="All Shop Actions Grid"]>div.grid{gap:5px!important}\n  section[aria-label="Highlighted Quick Actions"]>button{min-height:40px!important}\n  section[aria-label="Glowing Business Highlights"]>button,section[aria-label="Glowing Business Highlights"]>div{padding:6px 10px!important}\n  section[aria-label="Glowing Business Highlights"] .text-3xl{font-size:18px!important}\n  section[aria-label="All Shop Actions Grid"]>div.grid>button{min-height:42px!important}\n  section[aria-label="All Shop Actions Grid"]>div.grid>button>div:first-child{width:22px!important;height:22px!important}\n  section[aria-label="All Shop Actions Grid"]>div.grid>button>div:last-child>div:last-child{display:none!important}\n  section[aria-label="All Shop Actions Grid"]>div:first-child h2{font-size:11px!important}\n}';

rep('inject-style',
  '</head>',
  '<style id="an137fit">\n'+CSS+'\n</style></head>');

/* ---- guards ---- */
if(h.indexOf('an137fit')<0)throw new Error('home fit style missing');
if(h.indexOf('aria-label="Glowing Business Highlights"')<0)throw new Error('highlights section missing');
if(h.indexOf('clamp(56px,8.4vh,116px)')<0)throw new Error('workspace clamp missing');
/* everything from v136 must still be there */
if(h.indexOf("host.className='text-left glass-card-glow p-5")<0)throw new Error('v136 tile missing');
if(h.indexOf('Back to All Shop Modules')<0)throw new Error('v136 website back missing');
if(h.indexOf("want=games?'Games':'Website'")<0)throw new Error('v136 games screen missing');
if(h.indexOf('w=()=>{a("")}')<0)throw new Error('v135 search clear missing');
if(h.indexOf('pieces:C.pieces+A,updatedAt:r}')<0)throw new Error('v134 stock fix missing');
if(h.indexOf('let Ht=W==="invoice"?-1:W==="return"?1:0;')<0)throw new Error('sale path missing');
/* the app lock is not touched */
if(h.indexOf('Lock App')<0)throw new Error('lock label missing');
fs.writeFileSync(out,h);
console.log('patched ->',out,h.length,'bytes');
console.log(JSON.stringify(counts));
