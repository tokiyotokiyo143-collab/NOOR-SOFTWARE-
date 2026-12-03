// v23 patch (on the v22 page): one user-approved change only, nothing else bundled.
// Cash & Bank Book: the cost of Bought-Outside items (auto-created cash purchases) now shows
// as ONE separate expense line per day, "Purchase expense (outside items)", instead of
// individual "Purchase PUR-n" lines, so daily cash math reads: sales - expenses - that day's
// purchase cost = real cash. Cash totals are unchanged (same amounts, merged per day).
// Normal purchases still show per bill. Theme, features and data untouched.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b){const n=h.split(a).length-1;if(n!==1)throw new Error('anchor x'+n+': '+a.slice(0,60));h=h.replace(a,b);}

// 1) Tag outside-purchase cash entries when they are pushed into the ledger.
rep('direction:f>0?"out":"in",amount:Math.abs(p),notes:d.supplierName})):',
    'direction:f>0?"out":"in",amount:Math.abs(p),notes:d.supplierName,__outSide:f>0&&!!(d.notes&&String(d.notes).indexOf("Bought outside for sale")===0)})):');

// 2) Merge the tagged entries into one daily expense line before the ledger is sorted and returned.
rep('let c=J(Object.values(r).reduce((d,f)=>d+f,0)+n);return o.sort(',
    'let __op={};o=o.filter(d=>{if(d.__outSide){__op[d.date]=J((__op[d.date]||0)+d.amount);return!1}return!0});' +
    'for(let __od in __op)o.push({id:"outp_"+__od,date:__od,source:"Purchase expense (outside items)",channel:"Cash",direction:"out",amount:__op[__od],notes:"Bought Outside items paid cash"});' +
    'let c=J(Object.values(r).reduce((d,f)=>d+f,0)+n);return o.sort(');

fs.writeFileSync(out,h);
console.log('v23 ok', h.length);
