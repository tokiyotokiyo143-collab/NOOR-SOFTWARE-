// v17 patch (on the v16 page): one user-requested fix only.
// Bug: a company created via Companies > New company showed the old company's
// data. Cause: Firestore collection names were spaced per shop only, not per
// company, so a fresh company subscribed to the same cloud collections and the
// old company's data (stock, sales, services, customers, settings...) poured in.
// Fix: append the active company's suffix to every per-company collection name.
// The original company has an empty suffix, so its collection names are exactly
// what they were: its local and cloud data stays untouched and keeps loading.
// Account-level collections stay shared as before: members, users, test.
// Local per-company storage (IndexedDB, backup keys) was already suffixed and
// is unchanged. No other changes. Theme, features and data untouched.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b,n=1){const c=h.split(a).length-1;if(c!==n)throw new Error('anchor count '+c+' (want '+n+'): '+a.slice(0,90));h=h.split(a).join(b);}

rep('__ns=c=>c==="members"||jr===LEG?c:c+"__"+window.__anSK(jr)',
    '__ns=c=>{var b=c==="members"||jr===LEG?c:c+"__"+window.__anSK(jr);if(c!=="members"&&c!=="users"&&c!=="test")b+=(window.__ANCO&&window.__ANCO.sfx)||"";return b}');

fs.writeFileSync(out,h);
console.log('v17 ok',h.length);
