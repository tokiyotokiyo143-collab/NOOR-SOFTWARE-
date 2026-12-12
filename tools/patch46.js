// v46 patch (on the v45 page): the purchase table's columns are locked so a long
// model name cannot widen its column and squeeze the colour box.
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch46.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,70));
  return h.split(from).join(to);
}
const T_OLD = String.raw`(0,H.jsxs)("table",{className:"w-full min-w-[820px] text-left border-collapse text-xs",children:[`;
const T_NEW = String.raw`(0,H.jsxs)("table",{style:{tableLayout:"fixed",width:"100%"},className:"w-full min-w-[820px] text-left border-collapse text-xs",children:[`;
h = rep(h, T_OLD, T_NEW, 1);

// model header gets a real share, and its cell clips instead of growing
const M_OLD = String.raw`(0,H.jsx)("th",{className:"py-3 px-1.5",children:"Model Name *"})`;
const M_NEW = String.raw`(0,H.jsx)("th",{className:"py-3 px-1.5",style:{width:"26%"},children:"Model Name *"})`;
h = rep(h, M_OLD, M_NEW, 1);

const MC_OLD = String.raw`(0,H.jsx)("td",{className:"py-2 px-1.5",children:(0,H.jsx)(au,{value:U.model`;
const MC_NEW = String.raw`(0,H.jsx)("td",{className:"py-2 px-1.5",style:{overflow:"hidden"},children:(0,H.jsx)(au,{value:U.model`;
h = rep(h, MC_OLD, MC_NEW, 1);

const MO_OLD = String.raw`ariaLabel:` + "`Row ${be+1} model`" + String.raw`,placeholder:"e.g. Y20, Note 12",className:"w-full min-h-[40px]`;
const MO_NEW = String.raw`ariaLabel:` + "`Row ${be+1} model`" + String.raw`,placeholder:"e.g. Y20, Note 12",style:{minWidth:0,maxWidth:"100%"},className:"w-full min-h-[40px]`;
h = rep(h, MO_OLD, MO_NEW, 1);

if(h.indexOf('tableLayout:"fixed"')<0) throw new Error('table fix missing');
fs.writeFileSync(out,h);
console.log('v46 patch applied.');
