// v42 patch (on the v41 page):
//  - purchase line keeps its photo (create and update), and the edit form reloads it
//  - purchase row: model and colour each get a fixed half, no overlap with long names
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch42.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,70));
  return h.split(from).join(to);
}

// 1) edit form reloads the row photo
const ROW_OLD = String.raw`total:U.total,pieceBarcodes:U.pieceBarcodes}))`;
const ROW_NEW = String.raw`total:U.total,pieceBarcodes:U.pieceBarcodes,photo:U.photo||"",photoThumb:U.photoThumb||""}))`;
h = rep(h, ROW_OLD, ROW_NEW, 1);

// 2) purchase lines carry their photo in the saved record (both branches)
const L1_OLD = String.raw`total:N,pieceBarcodes:O}}else{`;
const L1_NEW = String.raw`total:N,pieceBarcodes:O,photo:y.photo||void 0,photoThumb:y.photoThumb||void 0}}else{`;
h = rep(h, L1_OLD, L1_NEW, 1);

const L2_OLD = String.raw`alsoFits:D.alsoFits,qty:B,costPrice:E,sellingPrice:S,total:N,piece`;
const L2_NEW = String.raw`alsoFits:D.alsoFits,qty:B,costPrice:E,sellingPrice:S,total:N,photo:y.photo||void 0,photoThumb:y.photoThumb||void 0,piece`;
h = rep(h, L2_OLD, L2_NEW, 1);

// 3) row layout: two equal halves that cannot overlap, long model names wrap instead of pushing
const G_OLD = String.raw`(0,H.jsxs)("div",{className:"grid grid-cols-2 gap-2.5",children:[(0,H.jsx)(au,{value:U.model,`;
const G_NEW = String.raw`(0,H.jsxs)("div",{style:{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)",gap:"10px",width:"100%"},children:[(0,H.jsx)(au,{value:U.model,`;
h = rep(h, G_OLD, G_NEW, 1);

const C_OLD = String.raw`className:"min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 text-xs text-[var(--text-primary)]"`;
const C_NEW = String.raw`style:{minWidth:0,width:"100%",boxSizing:"border-box",overflow:"hidden",textOverflow:"ellipsis"},className:"min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 text-xs text-[var(--text-primary)]"`;
h = rep(h, C_OLD, C_NEW, 4);

if(h.indexOf('photo:U.photo||""')<0) throw new Error('row reload missing');
fs.writeFileSync(out,h);
console.log('v42 patch applied.');
