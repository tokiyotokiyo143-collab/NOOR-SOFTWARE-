// v18 patch (on the v17 page): two user-requested fixes only, nothing else bundled.
// 1) New Customer Invoice screen: item picker rows and Bill Items rows showed only
//    long model names cut off with "...". Now the model/brand stays on the first
//    line and the case details (category/type + colour) show in small text under
//    it, in BOTH the picker list and the Bill Items rows, so they match.
// 2) Service advance payment mode: the service job form gains an "Advance Mode"
//    choice (Cash / UPI-Bank) next to Advance Paid. A UPI advance now goes to
//    Total Bank/UPI instead of Cash in Hand on the Cash & Bank screen. When the
//    bill is later generated, the advance part keeps its own mode and only the
//    newly collected part uses the bill's payment mode (split shown like the
//    existing "Cash Rs x + UPI Rs y" format). Old jobs without a mode behave
//    exactly as before (counted as cash).
// Theme, features and data untouched.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b,n=1){const c=h.split(a).length-1;if(c!==n)throw new Error('anchor count '+c+' (want '+n+'): '+a.slice(0,90));h=h.split(a).join(b);}

/* ================= FIX 1: item details under the model ================= */

/* ---- picker dropdown rows: name on line 1, category + colour small on line 2 ---- */
rep('truncate",children:oa(te)}),te.alsoFits&&',
    'truncate",children:[te.brand,te.model].filter(Boolean).join(" ")||oa(te)}),[te.category,te.color].filter(Boolean).join("")!==""&&(0,re.jsxs)("div",{className:"text-[11px] text-[var(--text-muted)] truncate",children:[[te.category,te.color].filter(Boolean).join(" \\xB7 ")]}),te.alsoFits&&');

/* ---- Bill Items rows: same small details line under the name ---- */
rep('truncate",children:te.name}),e&&(0,re.jsxs)("div",{className:"text-[11px] text-[var(--text-muted)] font-mono",children:["Private Cost: "',
    'truncate",children:te.name}),[te.category,te.color].filter(Boolean).join("")!==""&&(0,re.jsxs)("div",{className:"text-[11px] text-[var(--text-muted)] truncate",children:[[te.category,te.color].filter(Boolean).join(" \\xB7 ")]}),e&&(0,re.jsxs)("div",{className:"text-[11px] text-[var(--text-muted)] font-mono",children:["Private Cost: "');

/* ================= FIX 2: service advance payment mode ================= */

/* ---- form state: advance mode (default Cash) ---- */
rep('[pe,At]=(0,ta.useState)(r?String(r.advancePaid):"0")',
    '[pe,At]=(0,ta.useState)(r?String(r.advancePaid):"0"),[anAM,anSAM]=(0,ta.useState)(r&&r.advanceMode||"Cash")');

/* ---- form UI: "Advance Mode" select right after the Advance Paid input ---- */
rep('value:pe,onChange:me=>At(me.target.value),placeholder:"0",className:"w-full min-h-[48px] rounded-2xl bg-[var(--bg-card-solid)] border border-[var(--border-subtle)] px-3.5 text-sm font-mono font-bold text-[var(--text-primary)]"})]}),',
    'value:pe,onChange:me=>At(me.target.value),placeholder:"0",className:"w-full min-h-[48px] rounded-2xl bg-[var(--bg-card-solid)] border border-[var(--border-subtle)] px-3.5 text-sm font-mono font-bold text-[var(--text-primary)]"})]}),(0,xe.jsxs)("div",{children:[(0,xe.jsx)("label",{className:gr,children:"Advance Mode"}),(0,xe.jsxs)("select",{value:anAM,onChange:me=>anSAM(me.target.value),className:"w-full min-h-[48px] rounded-2xl bg-[var(--bg-card-solid)] border border-[var(--border-subtle)] px-3 text-xs font-bold text-[var(--text-primary)]",children:[(0,xe.jsx)("option",{value:"Cash",children:"Cash"}),(0,xe.jsx)("option",{value:"UPI",children:"UPI / Bank"})]})]}),');

/* ---- form submit: pass the chosen mode ---- */
rep('advancePaid:yr,generateBillNow:_r,',
    'advancePaid:yr,advanceMode:anAM,generateBillNow:_r,');

/* ---- w1(): job object carries the advance mode ---- */
rep('advancePaid:b,postBillPaid:n?.postBillPaid||0,',
    'advancePaid:b,advanceMode:e.advanceMode||n?.advanceMode||"Cash",postBillPaid:n?.postBillPaid||0,');

/* ---- Gx() (bill at delivery): tell w1 how much of the paid amount is the old advance ---- */
rep('advancePaid:o,generateBillNow:!0,',
    'advancePaid:o,advPart:a.advancePaid,generateBillNow:!0,');

/* ---- w1(): invoice payment mode keeps the advance in its own bucket ---- */
rep('ve=Z<=0?"Credit":window.__noorMode(G)',
    've=Z<=0?"Credit":window.__anAdvMix(G,Z,e.advPart!=null?J(e.advPart):b)');

/* ---- Cash & Bank ledger: bucket the advance by its mode ---- */
rep('let f=J(d.advancePaid||0);f<=0||(e=J(e+f),o.push({id:`rep_${d.id}`,date:d.date,source:`Repair Advance \\xB7 ${d.jobNumber}`,channel:"Cash",direction:"in",amount:f,notes:`${d.customerName} (${d.phoneModel})`}))}',
    'let f=J(d.advancePaid||0);if(f>0){let am=d.advanceMode||"Cash";am==="UPI"||am==="Bank"||am==="Card"?(i(void 0,f),o.push({id:`rep_${d.id}`,date:d.date,source:`Repair Advance \\xB7 ${d.jobNumber} (${am})`,channel:"Bank",direction:"in",amount:f,notes:`${d.customerName} (${d.phoneModel})`})):(e=J(e+f),o.push({id:`rep_${d.id}`,date:d.date,source:`Repair Advance \\xB7 ${d.jobNumber}`,channel:"Cash",direction:"in",amount:f,notes:`${d.customerName} (${d.phoneModel})`}))}}');

/* ---- wrapper day cash summary: only cash advances count as cash ---- */
rep("(st.repairs||[]).forEach(function(r){if(r.billedInvoiceId&&billed[r.billedInvoiceId])return;var f=+r.advancePaid||0;if(f>0&&b(r.date))e+=f});",
    "(st.repairs||[]).forEach(function(r){if(r.billedInvoiceId&&billed[r.billedInvoiceId])return;var f=+r.advancePaid||0;var am=r.advanceMode||'Cash';if(f>0&&b(r.date)&&am==='Cash')e+=f});");

/* ---- wrapper helper: compose the bill's payment mode from advance mode + bill mode ---- */
rep("window.__noorModeKey=function(j){return (j&&j.billingPaymentMode)||'Cash'};",
    "window.__noorModeKey=function(j){return (j&&j.billingPaymentMode)||'Cash'}; window.__anAdvMix=function(j,paid,advAmt){try{var am=(j&&j.advanceMode)||'';var bm=window.__noorMode(j);var sp0=window.__anSp?window.__anSp(bm):null;if(bm!=='Cash'&&bm!=='UPI'&&bm!=='Card'&&bm!=='Bank'&&!sp0)return bm;var adv=Math.max(0,Math.min(+paid||0,advAmt==null?(+j.advancePaid||0):+advAmt||0));if(!am||adv<=0)return bm;var now=Math.max(0,(+paid||0)-adv);if(now<=0)return(am==='UPI'||am==='Bank'||am==='Card')?'UPI':'Cash';var cash=0,upi=0;if(am==='UPI'||am==='Bank'||am==='Card')upi+=adv;else cash+=adv;if(sp0){cash+=sp0[0];upi+=sp0[1]}else if(bm==='UPI'||bm==='Card'||bm==='Bank')upi+=now;else cash+=now;cash=Math.round(cash*100)/100;upi=Math.round(upi*100)/100;if(cash>0&&upi>0)return 'Cash \\u20B9'+cash+' + UPI \\u20B9'+upi;return upi>0?'UPI':'Cash'}catch(e){return window.__noorMode(j)}};");

fs.writeFileSync(out,h);
console.log('v18 ok',h.length);
