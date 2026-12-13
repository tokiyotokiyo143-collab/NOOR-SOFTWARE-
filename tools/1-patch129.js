
// v129: item 17 (Add Stock gone everywhere, an Expenses card in its place) and the
// Website Order card sizing. Built from v128. Anchored edits only, nothing else.
const fs=require('fs');
const [,,inp,out]=process.argv;
let h=fs.readFileSync(inp,'utf8');
let counts={};
function rep(name,from,to){
  const n=h.split(from).length-1;
  counts[name]=n;
  if(n!==1)throw new Error('anchor '+name+' count '+n);
  h=h.split(from).join(to);
}
/* A: the plus sheet loses its Add Stock entry; New expense already covers it */
rep('qa-entry',"['Add Stock','@stock'],",'');
/* A2: the dashboard's own quick-action list carries the same entry; it goes too */
rep('quick-list','...(t||(e?e.stockEdit:!1)?[{id:"new-item",label:"Add Stock",subtitle:"Add SKU or update qty",icon:ri,accentClass:"text-violet-400 bg-violet-500/15 border-violet-500/40"}]:[]),','');
/* B: the dashboard card becomes an Expenses card, gated on the expenses permission */
rep('card-gate','v&&(0,se.jsxs)("button",{type:"button",onClick:()=>n("new-item"),className:"min-h-[64px]',
                'y&&(0,se.jsxs)("button",{type:"button",onClick:()=>a("expenses"),className:"min-h-[64px]');
rep('card-text','leading-tight",children:"Add Stock"}),(0,se.jsx)("div",{className:"text-xs text-[var(--text-muted)] mt-0.5",children:"Add SKU or update qty"})',
               'leading-tight",children:"Expenses"}),(0,se.jsx)("div",{className:"text-xs text-[var(--text-muted)] mt-0.5",children:"Shop expenses"})');
/* C: the tile grid loses its Add Stock tile; it already has an Expenses tile */
rep('tile',',{id:"tile-add-stock",label:"Add Stock",subtitle:"New SKU / Item",icon:Ir,iconTint:"text-emerald-400 bg-emerald-500/15 border-emerald-500/35",onClick:()=>n("new-item"),hidden:!v}','');
/* the Website Order card lives inside its own wrapper div, so the grid rule never reached it */
rep('card-size',"'#root main .grid{align-items:stretch}',",
 "'#root main .grid{align-items:stretch}',\n    '#anOrders{height:100%}',\n    '#anOrders > .glass-card{height:100%;display:flex;flex-direction:column;justify-content:space-between}',");
fs.writeFileSync(out,h);
console.log(JSON.stringify({anchors:counts,bytes:h.length}));
