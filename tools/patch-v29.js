// v29 patch (on the v28 page): make the Home "Opening balance" equal Cash & Bank. Approved scope only.
// His ask (Dec 9, 11:32-11:33 PM voice notes): the top-screen "Opening balance" must show
// exactly the amount the Cash & Bank page shows, so the accounts add up, and it must keep
// updating as entries change.
// Cause: the strip computed a START-OF-DAY opening (it ignored today's entries), while the
// Cash & Bank figure is the CURRENT cash in hand. After any sale today the two differed.
// Fix: the strip's cash function no longer cuts off at start of day - it now runs over all
// entries, so its result is identical to the Cash & Bank "Cash in Hand" figure (same inputs:
// opening setting, cash sales/returns, cash purchases, cash payments, cash expenses,
// cash in/out, bank deposit/withdraw, owner money in/out). It still refreshes on every
// screen update, so it always matches. Only the date cutoff is removed; nothing else changes.
// Theme, features and existing data untouched. No data migration.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b){const n=h.split(a).length-1;if(n!==1)throw new Error('anchor x'+n+': '+a.slice(0,60));h=h.replace(a,b);}

rep("var e=+((st.settings||{}).openingCashBalance)||0,b=function(d){return d&&d<T};",
    "var e=+((st.settings||{}).openingCashBalance)||0,b=function(d){return !!d};");

fs.writeFileSync(out,h);
console.log('v29 patch applied: Home opening-balance line now equals the Cash & Bank cash-in-hand figure (no start-of-day cutoff).');
