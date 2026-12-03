// v22 patch (on the v21 page): one user-approved change set only, nothing else bundled.
// 1. Cash & Bank screen now shows, in order: Cash in Hand, Bank/UPI, a NEW "Total (Cash + UPI)"
//    box (cash + bank/UPI only), Service Advance, Pending Amount, Pending Cheques.
//    The old grand "Total (Cash + Advance + Bank/UPI)" box leaves this screen.
// 2. The "Check: how the totals are built" button and panel are removed from Cash & Bank.
// 3. That grand total moves to its own Menu entry "Total Money" (owner only), showing the
//    same number the old box showed plus the 3 parts it sums.
// Theme, features, data and the Reports screens are untouched.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b){const n=h.split(a).length-1;if(n!==1)throw new Error('anchor x'+n+': '+a.slice(0,60));h=h.replace(a,b);}

// A) Lift the Service Advance card out (it moves below the new total box).
const advStart=' Cash Out"]})]})]}),';
const advEnd='children:"Repair advances not yet billed. Moves to Cash or UPI when the job is billed."})]}),';
let ai=h.indexOf(advStart); if(ai<0)throw new Error('advStart missing');
let aj=h.indexOf(advEnd,ai); if(aj<0)throw new Error('advEnd missing');
if(h.split(advStart).length-1!==1||h.split(advEnd).length-1!==1)throw new Error('advance markers not unique');
const advCard=h.slice(ai+advStart.length,aj+advEnd.length);
if(!advCard.includes('"Service Advance"'))throw new Error('lifted card is not Service Advance');
h=h.slice(0,ai+advStart.length)+h.slice(aj+advEnd.length);

// B) Turn the old grand Total box into the new "Total (Cash + UPI)" box (cash + bank/UPI only).
rep('children:[(0,Se.jsx)(ff,{className:"w-4 h-4 text-[#FF1F8E]"}),"Total (Cash + Advance + Bank/UPI)"]',
    'children:[(0,Se.jsx)(ff,{className:"w-4 h-4 text-[#FF1F8E]"}),"Total (Cash + UPI)"]');
rep('value:a.cashInHand+(a.advanceTotal||0)+a.totalBankBalance','value:a.cashInHand+a.totalBankBalance');
rep('children:"Everything received: cash in hand plus service advances plus bank and UPI."',
    'children:"Cash in hand plus bank and UPI."');

// C) Put the Service Advance card back, right after the new total box.
rep('children:"Cash in hand plus bank and UPI."})]}),',
    'children:"Cash in hand plus bank and UPI."})]}),'+advCard);

// D) Remove the "Check: how the totals are built" button and panel from Cash & Bank.
const chkStart='(()=>{return(0,Se.jsxs)("div",{className:"space-y-2",children:[(0,Se.jsx)("button",{type:"button",onClick:()=>anSChk(!anChk)';
const chkEnd='children:"Read-only check. These match the cards above."})]})})()]})})(),';
let ci=h.indexOf(chkStart); if(ci<0)throw new Error('check start missing');
let cj=h.indexOf(chkEnd,ci); if(cj<0)throw new Error('check end missing');
if(h.split(chkStart).length-1!==1||h.split(chkEnd).length-1!==1)throw new Error('check markers not unique');
const chkRegion=h.slice(ci,cj+chkEnd.length);
if(!chkRegion.includes('Check: how the totals are built'))throw new Error('cut region is not the check panel');
h=h.slice(0,ci)+h.slice(cj+chkEnd.length);

// E) Menu entry "Total Money", right after Cash & Bank. Same wallet icon; owner only (staff filter hides unknown ids).
rep('{id:"cashbank",label:ql(Ia,"cashbank"),icon:ff}',
    '{id:"cashbank",label:ql(Ia,"cashbank"),icon:ff},{id:"totalmoney",label:"Total Money",icon:ff}');

// F) The "Total Money" screen: the grand total the old box showed (Cash + Advance + Bank/UPI), plus the 3 parts.
rep('pe==="cashbank"&&zt("cashbank")&&(0,ne.jsx)(xge,{state:t,onNavigateParties:zt("parties")?()=>aa("parties"):void 0,onUpdateState:U=>vr(U)})',
    'pe==="cashbank"&&zt("cashbank")&&(0,ne.jsx)(xge,{state:t,onNavigateParties:zt("parties")?()=>aa("parties"):void 0,onUpdateState:U=>vr(U)}),' +
    'pe==="totalmoney"&&zt("totalmoney")&&(()=>{let a=yI(t);return(0,ne.jsxs)("div",{className:"space-y-5",children:[' +
    '(0,ne.jsxs)("div",{children:[(0,ne.jsx)("h2",{className:"text-xl font-extrabold text-[var(--text-primary)] tracking-tight",children:"Total Money"}),' +
    '(0,ne.jsx)("p",{className:"text-sm text-[var(--text-muted)]",children:"Cash in hand plus service advances plus bank and UPI."})]}),' +
    '(0,ne.jsxs)("div",{className:"glass-card rounded-[20px] p-5 space-y-2.5",children:[' +
    '(0,ne.jsxs)("div",{className:"flex items-center justify-between text-xs text-[var(--text-secondary)]",children:[' +
    '(0,ne.jsxs)("span",{className:"flex items-center gap-2 font-bold",children:[(0,ne.jsx)(ff,{className:"w-4 h-4 text-[#FF1F8E]"}),"Total (Cash + Advance + Bank/UPI)"]})]}),' +
    '(0,ne.jsx)("div",{className:"text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#FF1F8E]",children:(0,ne.jsx)(rr,{value:a.cashInHand+(a.advanceTotal||0)+a.totalBankBalance,mode:"currency"})}),' +
    '(0,ne.jsx)("p",{className:"text-xs text-[var(--text-muted)]",children:"Everything received: cash in hand plus service advances plus bank and UPI."})]}),' +
    '(0,ne.jsx)("div",{className:"glass-card rounded-[20px] p-4 space-y-2 text-sm",children:' +
    '[["Cash in Hand",a.cashInHand],["Service Advance",a.advanceTotal||0],["Bank / UPI",a.totalBankBalance]].map(x=>' +
    '(0,ne.jsxs)("div",{className:"flex justify-between gap-2",children:[' +
    '(0,ne.jsx)("span",{className:"text-[var(--text-secondary)]",children:x[0]}),' +
    '(0,ne.jsx)("span",{className:"font-mono font-bold text-[var(--text-primary)]",children:(0,ne.jsx)(rr,{value:x[1],mode:"currency"})})]},x[0]))})' +
    ']})})()');

// G) Phone swipe navigation: include the new section so swiping reaches it too.
rep('/^(Home|Billing|Items|Search|Repairs|Service Status|Purchases|Parties|Cash & Bank|Expenses|Reports|Settings)$/',
    '/^(Home|Billing|Items|Search|Repairs|Service Status|Purchases|Parties|Cash & Bank|Expenses|Reports|Settings|Total Money)$/');

fs.writeFileSync(out,h);
console.log('v22 ok', h.length);
