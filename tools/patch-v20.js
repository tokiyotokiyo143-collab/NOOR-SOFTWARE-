// v20 patch (on the v19 page): one user-approved change only, nothing else bundled.
// "Restore bill" button on cancelled sales bills (Sales screen, Cancelled filter).
// Tapping it asks first (window.confirm, same style as the v19 fix card): the bill
// becomes Active again with the SAME bill number, the money counts in the totals
// again, and the stock is taken out again (floored at 0, same as a normal sale).
// If any line's current stock is lower than the bill needs, the confirm lists the
// shortage first. After a restore the bill is Active, so the button disappears and
// a double restore is impossible. Nothing else changes: theme, features, data.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b,n=1){const c=h.split(a).length-1;if(c!==n)throw new Error('anchor count '+c+' (want '+n+'): '+a.slice(0,90));h=h.split(a).join(b);}

/* ================= helper, inserted next to the existing cancel function ================= */
rep('A?.id===te.id&&I({...te,status:at})},Fn="block text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)] mb-1.5"',
'A?.id===te.id&&I({...te,status:at})},anRestoreBill=(te)=>{if(te.status!=="cancelled")return;let Cr=te.docType||"invoice",ra=new Map;if(Cr==="invoice")for(let ar of te.items)ar.itemId&&!ar.isService&&ra.set(ar.itemId,(ra.get(ar.itemId)||0)+ar.qty);let short=[];for(let[gid,gq]of ra){let it=t.items.find(x=>x.id===gid),hv=it?it.pieces:0;if(hv<gq)short.push((it?it.name:"Item")+": only "+hv+" left, bill needs "+gq)}let msg="Restore bill "+(te.invoiceNumber||"")+"?\\n\\nThe bill becomes Active again. The money counts in the totals again, and the stock is taken out again. Same bill number.";if(short.length)msg+="\\n\\nWarning - low stock:\\n"+short.join("\\n")+"\\nThose items will go down to 0.";if(!window.confirm(msg))return;let Tt=new Date().toISOString();o(ir=>{let aa=ir.items.map(ar=>{let U=ra.get(ar.id);return U?{...ar,pieces:Math.max(0,ar.pieces-U),updatedAt:Tt}:ar}),$n=ir.invoices.map(ar=>ar.id===te.id?{...ar,status:"active",updatedAt:Tt}:ar);return{...ir,items:aa,invoices:$n}}),b?.id===te.id&&C({...te,status:"active"}),A?.id===te.id&&I({...te,status:"active"})},Fn="block text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)] mb-1.5"');

/* ================= Restore button on cancelled bill cards in the sales list ================= */
rep('te.status!=="active"?(0,re.jsx)("div",{className:"text-[11px] font-bold uppercase text-red-400",children:te.status}):',
'te.status!=="active"?(0,re.jsxs)("div",{className:"flex items-center justify-end gap-2",children:[(0,re.jsx)("div",{className:"text-[11px] font-bold uppercase text-red-400",children:te.status}),te.status==="cancelled"&&a?(0,re.jsx)("button",{type:"button",onClick:()=>anRestoreBill(te),className:"text-[11px] font-bold uppercase px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/40 active:bg-emerald-500/30",children:"Restore"}):null]}):');

fs.writeFileSync(out,h);
console.log('v20 ok', h.length);
