// v135: two fixes.
// 24 (app speed): the page runs seven whole-document watchers, each re-walking the page after
//     any change, plus one that repaints on every single change. This coalesces them so a burst
//     of changes produces one pass, and makes the row scanner look only at row strips instead of
//     every button in the document. Nothing visible changes.
// 25 (search clear): the clear in the stock search reset the typed text, the status filter, the
//     selection and the row count. It now clears only the typed text.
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

/* ---- 24: one pass per burst, not one per change ---- */
rep('obs-render',
  'setTimeout(function(){tmr=0;try{render()}catch(e){}},250)',
  'setTimeout(function(){tmr=0;try{render()}catch(e){}},800)');
rep('obs-ensure-200',
  'setTimeout(function(){pend=false;try{ensure()}catch(e){}},200)',
  'setTimeout(function(){pend=false;try{ensure()}catch(e){}},800)');
rep('obs-ensure-250',
  'setTimeout(function(){pend=false;try{ensure()}catch(e){}},250)',
  'setTimeout(function(){pend=false;try{ensure()}catch(e){}},800)');
rep('obs-scan-120',
  'setTimeout(function(){t=null;try{scan()}catch(e){}},120)',
  'setTimeout(function(){t=null;try{scan()}catch(e){}},700)');
rep('obs-scan-300',
  'setTimeout(function(){t=null;try{scan()}catch(e){}},300)',
  'setTimeout(function(){t=null;try{scan()}catch(e){}},700)');
rep('obs-rows',
  'setTimeout(function(){rowT=null;try{scanRows()}catch(e){}},200)',
  'setTimeout(function(){rowT=null;try{scanRows()}catch(e){}},700)');
rep('obs-cam',
  'setTimeout(function(){tc=null;try{moveCam()}catch(e){}},350)',
  'setTimeout(function(){tc=null;try{moveCam()}catch(e){}},900)');
rep('obs-snapshot',
  'setTimeout(function(){snapshot(o)},350)',
  'setTimeout(function(){snapshot(o)},900)');
/* the games bar repainted on every single change; now at most once every 800 ms */
rep('obs-gamebar',
  'new MutationObserver(function(){try{gameBarPaint()}catch(e){}})',
  'new MutationObserver(function(){var __n=Date.now();if(__n-(window.__gbT||0)<800)return;window.__gbT=__n;try{gameBarPaint()}catch(e){}})');
/* the row scanner looked at every button on the page; now only at row strips */
rep('rows-scope',
  "function scanRows(){\n  var btns=$$('button');",
  "function scanRows(){\n  var btns=$$('[data-anstrip] button, [data-anrow] button');");

/* ---- 25: the clear clears the typed text only ---- */
rep('search-clear',
  'w=()=>{a(""),i("all"),s([]),d(80)}',
  'w=()=>{a("")}');

/* ---- guards ---- */
if(h.indexOf('w=()=>{a("")}')<0)throw new Error('search clear not patched');
if(h.indexOf('w=()=>{a(""),i("all")')>=0)throw new Error('old clear still present');
if(h.indexOf("$$('[data-anstrip] button, [data-anrow] button')")<0)throw new Error('row scan not scoped');
if(h.indexOf('try{render()}catch(e){}},800)')<0)throw new Error('render coalescing missing');
/* the sale and stock paths must be untouched */
if(h.indexOf('let Ht=W==="invoice"?-1:W==="return"?1:0;')<0)throw new Error('sale path missing');
if(h.indexOf('pieces:C.pieces+A,updatedAt:r}')<0)throw new Error('stock fix missing');
fs.writeFileSync(out,h);
console.log('patched ->',out,h.length,'bytes');
console.log(JSON.stringify(counts));
