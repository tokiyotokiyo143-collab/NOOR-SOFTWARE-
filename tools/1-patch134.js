// v134: one fix. Editing a purchase no longer puts sold stock back.
//
// Cause: the purchase editor first reverses the old purchase line, then applies the new one.
// The reversal was clamped at zero (`Math.max(0, pieces + delta)`), so when the item had been
// sold below the reversed quantity the clamp swallowed the deficit, and the re-apply then added
// the whole quantity back. Bought 10, sold 1 (9), edit the purchase -> reverse to 0, re-apply
// +10 -> 10. The sale was correct; the purchase edit undid it.
//
// Fix: let the reversal keep its true value (no clamp), and clamp only once, on the final items
// list. The re-apply already clamps. Anchored edits only.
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

/* the reversal of the old purchase keeps its true value */
rep('purchase-reverse-unclamped',
  'pieces:Math.max(0,C.pieces+A),updatedAt:r}',
  'pieces:C.pieces+A,updatedAt:r}');

/* one clamp, on the finished items list, so nothing can end up negative */
rep('purchase-items-clamp',
  'parties:l,items:c,purchases:u?t.purchases.map(y=>y.id===u.id?x:y):[x,...t.purchases]}}',
  'parties:l,items:c.map(y=>y.pieces<0?{...y,pieces:0}:y),purchases:u?t.purchases.map(y=>y.id===u.id?x:y):[x,...t.purchases]}}');

if(h.indexOf('pieces:Math.max(0,C.pieces+A)')>=0)throw new Error('old clamped reversal still present');
if(h.indexOf('pieces:C.pieces+A,updatedAt:r}')<0)throw new Error('reversal patch missing');
if(h.indexOf('items:c.map(y=>y.pieces<0')<0)throw new Error('final clamp missing');
/* the sale path must be untouched */
if(h.indexOf('let Ht=W==="invoice"?-1:W==="return"?1:0;')<0)throw new Error('sale decrement missing');
if(h.indexOf('Math.max(0,fa.pieces+vs)')<0)throw new Error('sale clamp missing');
/* the purchase delete and cancel paths are single-clamp and stay as they are */
if(h.split('pieces:Math.max(0,s.pieces+l)').length-1!==1)throw new Error('purchase delete path changed');
if(h.split('pieces:Math.max(0,L.pieces+$)').length-1!==1)throw new Error('purchase cancel path changed');

fs.writeFileSync(out,h);
console.log('patched ->',out,h.length,'bytes');
console.log(JSON.stringify(counts));
