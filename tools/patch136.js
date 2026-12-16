// v136: three fixes.
// 1. Home: the Website Order card was injected as its own block after the Net Profit tile
//    (nested div with margin:12px 0), so it was a different size and left a gap, and it only
//    appeared ~3s after load because the module starts 3s late. It is now the fourth tile of
//    the same highlights grid: same classes, no margin, painted with a cached count as soon as
//    the dashboard exists.
// 2. Website: the header's close (x) only blanked the overlay, so the screen behind it (Home)
//    showed. It is now a real Back that returns to All Shop Modules.
// 3. Games: the Games entry opens the same overlay with the Website title and Website tabs.
//    In games mode the header now reads "Games", the Website/History tabs are hidden, and Back
//    returns to All Shop Modules - so Games is its own screen.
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

/* ---- 1. the orders card becomes the fourth tile of the highlights grid ---- */
rep('tile-open',
  'host.innerHTML=\'<div class="glass-card glass-card-glow p-5" style="margin:12px 0">\'+',
  'host.className=\'text-left glass-card-glow p-5 hover:border-[var(--accent)] transition-all tap-tile\';'+
  'host.style.cssText=\'margin:0;cursor:pointer\';'+
  'host.innerHTML=\'\'+');

rep('tile-close',
  '\'<div class="mt-2.5 text-3xl font-extrabold text-[var(--text-primary)]">\'+__nw+\'</div></div>\';',
  '\'<div class="mt-2.5 text-3xl font-extrabold text-[var(--text-primary)]">\'+__nw+\'</div>\';');

rep('tile-label',
  '\'<span>Website Order</span>\'+',
  '\'<span>Website Orders</span>\'+');

/* never drop the tile outside the grid when the dashboard is not there yet */
rep('no-stray-block',
  '  } else if(!host.parentNode){\n    if(wrap.firstChild)wrap.insertBefore(host,wrap.firstChild); else wrap.appendChild(host);\n    setTimeout(paintCard,700);\n  }',
  '  } else {\n    setTimeout(paintCard,700); return;\n  }');

/* the tile has data at once: last known orders are cached and used before the fetch returns */
rep('cache-write',
  '    orders=list;',
  '    orders=list;try{localStorage.setItem(\'an136oc\',JSON.stringify(list.slice(0,8)))}catch(e){}');
rep('cache-read',
  'var rows=orders.slice(0,3).map(function(o){',
  'if(!orders.length){try{orders=JSON.parse(localStorage.getItem(\'an136oc\')||\'[]\')||[]}catch(e){orders=[]}}\n  var rows=orders.slice(0,3).map(function(o){');

/* paint from the start, in step with the other cards, not 3 s later */
rep('start-early',
  "if(document.readyState==='complete')setTimeout(start,3000);\nelse window.addEventListener('load',function(){setTimeout(start,3000)});",
  "function __an136kick(){setTimeout(start,200);var __n=0,__t=setInterval(function(){paintCard();if(++__n>20)clearInterval(__t)},400)}\nif(document.readyState==='complete')__an136kick();\nelse window.addEventListener('load',__an136kick);");

/* four tiles must fill the tab in two rows of two, not leave a hole after the third */
rep('grid-two',
  '"Glowing Business Highlights",className:"grid grid-cols-1 sm:grid-cols-3 gap-3.5"',
  '"Glowing Business Highlights",className:"grid grid-cols-1 sm:grid-cols-2 gap-3.5"');

/* ---- 2 + 3. Website Back, and Games as its own screen ---- */
const inject = `
/* v136: Website Back returns to All Shop Modules; Games opens as its own screen */
(function(){
'use strict';
function overlay(){ return document.getElementById('anweb') }
function openMods(){
  var b=document.querySelector('button[aria-label^="Menu (All Shop Modules)"]');
  if(!b){
    var all=document.querySelectorAll('button');
    for(var i=0;i<all.length;i++){
      var t=(all[i].getAttribute('aria-label')||'')+(all[i].getAttribute('title')||'');
      if(t.indexOf('All Shop Modules')>=0){ b=all[i]; break }
    }
  }
  if(b){ try{ b.click(); return true }catch(e){} }
  return false;
}
function goBack(){
  var o=overlay();
  if(o) o.innerHTML='';
  openMods();
}
document.addEventListener('click',function(e){
  var t=e.target;
  if(!t||!t.closest)return;
  if(!t.closest('#anweb'))return;
  var b=t.closest('#w_close');
  if(!b)return;
  e.preventDefault(); e.stopPropagation();
  goBack();
},true);
function dress(){
  var o=overlay();
  if(!o||!o.firstElementChild)return;
  var tab=null;
  try{ tab=(window.__anW&&window.__anW.get)?window.__anW.get().tab:null }catch(e){}
  var games=(tab==='games');
  var c=document.getElementById('w_close');
  if(c){
    if(c.textContent!=='\\u2190'){ c.textContent='\\u2190' }
    if(c.getAttribute('aria-label')!=='Back'){ c.setAttribute('aria-label','Back'); c.title='Back to All Shop Modules' }
  }
  var heads=o.querySelectorAll('div[style*="font:900 19px"]');
  if(heads.length){
    var ttl=heads[0], want=games?'Games':'Website';
    if((ttl.textContent||'').trim()!==want) ttl.textContent=want;
    var box=ttl.parentElement, sub=box&&box.children?box.children[1]:null;
    if(sub&&sub!==ttl){
      var sw=games?'Game History and Questions':'Owner only';
      if((sub.textContent||'').trim()!==sw) sub.textContent=sw;
    }
  }
  var tr=o.querySelector('[data-an128tabs]');
  if(tr) tr.style.display=games?'none':'';
}
setInterval(dress,400);
document.addEventListener('click',function(){ setTimeout(dress,80) },true);
})();
`;
rep('inject', '})();</script></body>', '})();'+inject+'</script></body>');

/* ---- guards ---- */
if(h.indexOf("host.className='text-left glass-card-glow p-5")<0)throw new Error('tile class missing');
if(h.indexOf("__nw+'</div></div>';")>=0)throw new Error('old outer div still closes the tile');
if(h.indexOf('<span>Website Orders</span>')<0)throw new Error('tile label missing');
if(h.indexOf("localStorage.setItem('an136oc'")<0)throw new Error('order cache write missing');
if(h.indexOf("localStorage.getItem('an136oc'")<0)throw new Error('order cache read missing');
if(h.indexOf('__an136kick')<0)throw new Error('early start missing');
if(h.indexOf('"Glowing Business Highlights",className:"grid grid-cols-1 sm:grid-cols-2 gap-3.5"')<0)throw new Error('highlights grid not set to two columns');
if(h.indexOf('Back to All Shop Modules')<0)throw new Error('website back missing');
if(h.indexOf("want=games?'Games':'Website'")<0)throw new Error('games header missing');
if(h.indexOf('setTimeout(start,3000)')>=0)throw new Error('old 3s start still present');
/* earlier fixes must still be there */
if(h.indexOf('w=()=>{a("")}')<0)throw new Error('v135 search clear missing');
if(h.indexOf("$$('[data-anstrip] button, [data-anrow] button')")<0)throw new Error('v135 row scope missing');
if(h.indexOf('let Ht=W==="invoice"?-1:W==="return"?1:0;')<0)throw new Error('sale path missing');
if(h.indexOf('pieces:C.pieces+A,updatedAt:r')<0)throw new Error('stock fix missing');
if(h.indexOf('data-an128tabs')<0)throw new Error('website tabs injector missing');
fs.writeFileSync(out,h);
console.log('patched ->',out,h.length,'bytes');
console.log(JSON.stringify(counts));
