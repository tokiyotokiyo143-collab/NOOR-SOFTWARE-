// v28 patch (on the v27 page): fix the Home "Opening balance" figure. Approved scope only.
// Bug: the shop-day strip on Home computes today's opening cash with its own partial copy
// of the cash maths. It counted cash_in/cash_out/bank_deposit/bank_withdraw but NOT
// "Owner Money In / Owner Money Out" entries, while the Cash & Bank ledger (and the
// Cash in Hand card, and the Accounts Check screen) all include those. So whenever the
// owner had added or taken cash, the strip's opening balance drifted from every other
// figure - e.g. it could show "Opening balance Rs.-813" while Cash in Hand showed a
// different, correct number, making today's sales/profit look wrong next to it.
// Fix: the strip's opening-cash function now counts owner_in/owner_out (cash drawer
// only) exactly like the main ledger does. No other number, screen, feature or theme
// changes. Existing data untouched; no migration.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b){const n=h.split(a).length-1;if(n!==1)throw new Error('anchor x'+n+': '+a.slice(0,60));h=h.replace(a,b);}

rep("if(t.type==='cash_in'||t.type==='bank_withdraw')e+=f;else if(t.type==='cash_out'||t.type==='bank_deposit')e-=f});",
    "if(t.type==='cash_in'||t.type==='bank_withdraw')e+=f;else if(t.type==='cash_out'||t.type==='bank_deposit')e-=f;else if(t.type==='owner_in'&&t.into==='cash')e+=f;else if(t.type==='owner_out'&&t.into==='cash')e-=f});");

fs.writeFileSync(out,h);
console.log('v28 patch applied: opening balance now counts owner money in/out (cash drawer), matching Cash & Bank.');
