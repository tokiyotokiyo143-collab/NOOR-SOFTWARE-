// v125: two fixes only.
// 1. React error #31 crash on the sales screen: the shop's Website setting is stored as an object
//    (link + banner settings), but seven places rendered that object straight into the page as text.
//    React refuses to draw an object and throws, so the whole screen falls over. Every one of those
//    places now prints the link as text.
// 2. A Delete action on each sales entry, next to Edit, with the same behaviour as the delete on
//    Stock items: it removes the entry and puts the sold pieces back on the shelf.
const fs=require('fs');const [,,inp,out]=process.argv;let h=fs.readFileSync(inp,'utf8');
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}
function repAll(a,b,n){const c=h.split(a).length-1;if(c!==n)throw Error('Bad anchor count '+c+' (want '+n+') for '+a.slice(0,90));h=h.split(a).join(b)}

// ---- helpers, defined once before the components that use them ----
rep(`var rg=Q(ye(),1);var $u=Q(gt(),1),bo=({children:t,onEdit:e,onDelete:r,`,
`var rg=Q(ye(),1);
/* v125: the shop's Website setting is an object ({link, banner...}), not a line of text.
   Printing that object directly is what made React throw error #31 and kill the screen,
   so every place that shows the website goes through this and gets the link as text. */
window.__anWsText=function(v){if(v&&typeof v==="object")return String(v.link||v.url||"");return v==null?"":String(v)};
/* v125: delete one sales entry. Same stock handling as cancelling a bill (the sold pieces go
   back on the shelf), then the entry itself is removed from the list instead of being marked. */
window.__anDeleteSale=function(te){
  if(!te||te.status!=="active")return;
  var Tt=new Date().toISOString();
  window.__anSetState(function(ir){
    var Cr=te.docType||"invoice",ra=new Map;
    if(Cr==="invoice")for(var ar of (te.items||[])){if(ar.itemId&&!ar.isService)ra.set(ar.itemId,(ra.get(ar.itemId)||0)+ar.qty)}
    var aa=(ir.items||[]).map(function(ar){var U=ra.get(ar.id);return U?Object.assign({},ar,{pieces:ar.pieces+U,updatedAt:Tt}):ar});
    return Object.assign({},ir,{items:aa,invoices:(ir.invoices||[]).filter(function(x){return x.id!==te.id})});
  });
};
var $u=Q(gt(),1),bo=({children:t,onEdit:e,onDelete:r,`);

// ---- the row wrapper learns a third swipe action ----
rep(`bo=({children:t,onEdit:e,onDelete:r,editLabel:a="Edit",deleteLabel:n="Delete",className:i=""})=>{let o=!!(e||r),s=(e?74:0)+(r?74:0),`,
`bo=({children:t,onEdit:e,onDelete:r,onRemove:x2,removeLabel:n2="Delete",editLabel:a="Edit",deleteLabel:n="Delete",className:i=""})=>{let o=!!(e||r||x2),s=(e?74:0)+(r?74:0)+(x2?74:0),`);

rep(`"aria-label":a,children:[(0,$u.jsx)(Ba,{className:"w-5 h-5"}),(0,$u.jsx)("span",{children:a})]}),r&&`,
`"aria-label":a,children:[(0,$u.jsx)(Ba,{className:"w-5 h-5"}),(0,$u.jsx)("span",{children:a})]}),x2&&(0,$u.jsxs)("button",{type:"button",onClick:()=>{u(0),x2()},className:"w-[74px] flex flex-col items-center justify-center gap-1 bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors",tabIndex:l===0?-1:0,"aria-label":n2,children:[(0,$u.jsx)(Or,{className:"w-5 h-5"}),(0,$u.jsx)("span",{children:n2})]}),r&&`);

// ---- the sales list gets the Delete action, beside Edit ----
rep(`onEdit:a&&te.status==="active"?()=>qn(te):void 0,onDelete:a&&te.status==="active"?()=>{window.__anConfirm("Cancel this bill?`,
`onEdit:a&&te.status==="active"?()=>qn(te):void 0,onRemove:a&&te.status==="active"?()=>window.__anDeleteSale(te):void 0,onDelete:a&&te.status==="active"?()=>{window.__anConfirm("Cancel this bill?`);

// ---- every place the website object could reach the screen as text ----
repAll(`children:e.website})`,`children:window.__anWsText(e.website)})`,4);
repAll(`children:e.website||e.phone||e.address}`,`children:window.__anWsText(e.website)||e.phone||e.address}`,2);
repAll(`value:t.settings.website`,`value:window.__anWsText(t.settings.website)`,1);

// ---- the same object also reached two text spots and two share messages ----
rep('children:["Visit again \\xB7 ",e.website||e.address]','children:["Visit again \\xB7 ",window.__anWsText(e.website)||e.address]');
repAll('e.website||""].filter(Boolean)','window.__anWsText(e.website)||""].filter(Boolean)',1);
rep('function sh(t,e,r,a){let n=$i(t.customerPhone)','function sh(t,e,r,a){a=window.__anWsText(a);let n=$i(t.customerPhone)');
rep('function rs(t,e,r,a,n,i,o){t=window.__noorBill(t);','function rs(t,e,r,a,n,i,o){a=window.__anWsText(a);t=window.__noorBill(t);');

fs.writeFileSync(out,h);
console.log('page built.');
