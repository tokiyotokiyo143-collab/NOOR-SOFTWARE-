// v21 patch (on the v20 page): approved changes only, nothing else bundled.
// 1) KEEP the v19 feature: Bought Outside lines on NEW sales auto-record a paid Cash purchase. Untouched.
// 2) REMOVE the v19 pink "Review old bills & fix" card and its old-bill correction helpers entirely.
//    REMOVE the v20 Restore bill button and its helper (v20 dropped).
//    KEEP the harmless "Check: how the totals are built" button (already in v19).
// 3) Speed: the app-state save (v4) no longer blocks the screen - it lets the page paint first and
//    collapses rapid repeat saves into one (the last save always contains everything).
// The PDF-to-WhatsApp reliability fix is native: tools/patch-java.js (FileProvider share, no text fallback).
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b,n=1){const c=h.split(a).length-1;if(c!==n)throw new Error('anchor count '+c+' (want '+n+'): '+a.slice(0,90));h=h.split(a).join(b);}
function cut(startMarker,endMarker){const a=h.indexOf(startMarker);if(a<0)throw new Error('cut start missing: '+startMarker.slice(0,60));const b=h.indexOf(endMarker,a);if(b<0)throw new Error('cut end missing after '+a+': '+endMarker.slice(0,60));h=h.slice(0,a)+h.slice(b);}

/* ---- 2a) remove the Restore button from cancelled bill cards (back to the v19 badge) ---- */
rep("te.status!==\"active\"?(0,re.jsxs)(\"div\",{className:\"flex items-center justify-end gap-2\",children:[(0,re.jsx)(\"div\",{className:\"text-[11px] font-bold uppercase text-red-400\",children:te.status}),te.status===\"cancelled\"&&a?(0,re.jsx)(\"button\",{type:\"button\",onClick:()=>anRestoreBill(te),className:\"text-[11px] font-bold uppercase px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/40 active:bg-emerald-500/30\",children:\"Restore\"}):null]}):","te.status!==\"active\"?(0,re.jsx)(\"div\",{className:\"text-[11px] font-bold uppercase text-red-400\",children:te.status}):");

/* ---- 2b) remove the Restore helper ---- */
cut(",anRestoreBill=(te)=>{",",Fn=\"block text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)] mb-1.5\"");

/* ---- 2c) remove the pink old-bill fix card ---- */
rep("(()=>{let fx=anOutsideFixScan(t);if(fx.length===0)return null;let ft=J(fx.reduce((s,f)=>s+f.cost,0));return(0,Se.jsxs)(\"div\",{className:\"glass-card rounded-[20px] p-5 space-y-2.5 border border-pink-500/40\",children:[(0,Se.jsx)(\"p\",{className:\"text-sm font-bold text-pink-300\",children:\"Fix old Bought Outside bills (\"+fx.length+\")\"}),(0,Se.jsx)(\"p\",{className:\"text-xs text-[var(--text-secondary)]\",children:\"These bills sold an outside part but never recorded its buying cost, so Cash is \"+z(ft)+\" too high. Tap below to see the exact bills and total first. The fix runs only after you confirm, and only once.\"}),(0,Se.jsx)(\"button\",{type:\"button\",onClick:()=>{let fx2=anOutsideFixScan(t);if(fx2.length===0)return;let ft2=J(fx2.reduce((s,f)=>s+f.cost,0));let lines=fx2.map(f=>{let iv=f.inv;return (iv.invoiceNumber||\"Bill\")+\" \\xB7 \"+iv.date+\" \\xB7 \"+(iv.customerName||\"Customer\")+\" \\xB7 \"+z(f.cost)}).join(\"\\n\");if(!window.confirm(\"Add the missing purchase entries for these old bills?\\n\\n\"+lines+\"\\n\\nTotal \"+z(ft2)+\" will go out of Cash, as paid Cash purchases dated on each bill date. The bills are then linked, so this can never run twice.\"))return;e(anOutsideFixApply)},className:\"w-full min-h-[42px] rounded-xl bg-pink-500/15 hover:bg-pink-500/25 border border-pink-500/40 text-pink-300 text-sm font-bold transition-colors\",children:\"Review old bills & fix\"})]})})(),",'');

/* ---- 2d) remove the old-bill correction helpers (anOutsideFixScan + anOutsideFixApply) ---- */
cut("function anOutsideFixScan(t){","function anCheckBuild(t,a){");

/* ---- 3) speed: v4 lets the UI paint first; rapid repeat saves collapse into one ---- */
rep('async function v4(t,e=!1){let r=new Date().toISOString(),',
'var __anPv=0;async function v4(t,e=!1){let __anMe=++__anPv;if(!e){await new Promise(__anR=>setTimeout(__anR,120));if(__anMe!==__anPv)return new Date().toISOString()}let r=new Date().toISOString(),');

fs.writeFileSync(out,h);
console.log('v21 ok', h.length);
