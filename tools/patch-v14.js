// v14 patch: applied on the v13 page. Adds "Owner Money In (Investment)" and
// "Owner Money Out (Taken Back)" entry types to Record Cash / Bank Entry.
// Owner Money In adds to Bank (default) or Cash (his pick) without touching the
// other side; Owner Money Out is the mirror. Shown in the book as his own-money
// entries, deletable like other manual entries. No other changes.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b,n=1){const c=h.split(a).length-1;if(c!==n)throw new Error('anchor count '+c+' (want '+n+'): '+a.slice(0,90));h=h.split(a).join(b);}

// 1) form state: destination for owner entries, default Bank
rep('[W,k]=(0,Pi.useState)(""),[_,D]=(0,Pi.useState)("ledger")',
    '[W,k]=(0,Pi.useState)(""),[__oin,__oinS]=(0,Pi.useState)("bank"),[_,D]=(0,Pi.useState)("ledger")');

// 2) reset destination when the entry form opens
rep('M=ae=>{y(ae),C(""),I(Dt()),','M=ae=>{y(ae),C(""),I(Dt()),__oinS("bank"),');

// 3) the two new dropdown options
rep('(0,Se.jsx)("option",{value:"cheque",children:"Cheque Received"})',
    '(0,Se.jsx)("option",{value:"cheque",children:"Cheque Received"}),(0,Se.jsx)("option",{value:"owner_in",children:"Owner Money In (Investment)"}),(0,Se.jsx)("option",{value:"owner_out",children:"Owner Money Out (Taken Back)"})');

// 4) keep the Bank Account picker for owner entries only when Into = Bank
rep('t.bankAccounts.length>0&&x!=="cash_in"&&x!=="cash_out"&&',
    't.bankAccounts.length>0&&x!=="cash_in"&&x!=="cash_out"&&((x!=="owner_in"&&x!=="owner_out")||__oin==="bank")&&');

// 5) the "Into" selector, shown only for owner entries
rep('t.bankAccounts.length>0&&x!=="cash_in"&&x!=="cash_out"&&((x!=="owner_in"&&x!=="owner_out")||__oin==="bank")&&',
    '(x==="owner_in"||x==="owner_out")&&(0,Se.jsxs)("div",{children:[(0,Se.jsx)("label",{className:"block text-sm font-semibold text-[var(--text-secondary)] mb-1.5",children:"Into"}),(0,Se.jsxs)("select",{value:__oin,onChange:ae=>__oinS(ae.target.value),className:"w-full min-h-[50px] rounded-2xl bg-[var(--bg-input)] border border-[var(--border-subtle)] px-3.5 text-sm text-[var(--text-primary)]",children:[(0,Se.jsx)("option",{value:"bank",children:"Bank / UPI"}),(0,Se.jsx)("option",{value:"cash",children:"Cash in Hand"})]})]}),t.bankAccounts.length>0&&x!=="cash_in"&&x!=="cash_out"&&((x!=="owner_in"&&x!=="owner_out")||__oin==="bank")&&');

// 6) save the destination on the entry
rep('let Qe={id:_t("cbtx"),type:x,amount:Ce,date:A||Dt()',
    'let Qe={id:_t("cbtx"),type:x,amount:Ce,date:A||Dt(),into:x==="owner_in"||x==="owner_out"?__oin:void 0');

// 7) balance math + book labels for the two new types
rep('source:"Cash Withdrawn from Bank",channel:"Cash",direction:"transfer",amount:f,notes:d.notes||""})):d.type==="cheque"',
    'source:"Cash Withdrawn from Bank",channel:"Cash",direction:"transfer",amount:f,notes:d.notes||""})):d.type==="owner_in"?(d.into==="cash"?e=J(e+f):i(d.accountId,f),o.push({id:d.id,date:d.date,source:"Owner Money In (Investment)",channel:d.into==="cash"?"Cash":"Bank",direction:"in",amount:f,notes:d.notes||d.partyName||""})):d.type==="owner_out"?(d.into==="cash"?e=J(e-f):i(d.accountId,-f),o.push({id:d.id,date:d.date,source:"Owner Money Out (Taken Back)",channel:d.into==="cash"?"Cash":"Bank",direction:"out",amount:f,notes:d.notes||d.partyName||""})):d.type==="cheque"');

// 8) keep the destination when the entry syncs to the cloud
rep('accountId:mt(t.accountId||"",128),partyName:mt(t.partyName||"",120)',
    'accountId:mt(t.accountId||"",128),into:mt(t.into||"",8),partyName:mt(t.partyName||"",120)');

fs.writeFileSync(out,h);
console.log('ok',h.length);
