// v138: two fixes to editing a sale bill.
//
// 1. Editing a bill that carries an outside purchase (the part bought outside for a service job,
//    which the app adds as a purchase) created a SECOND purchase for the same amount, so his 630
//    purchase became 1260. Cause: the app remembers which purchases belong to a bill in
//    outsidePurchaseIds, and the invoice sanitizer that runs on every save/sync rebuilds the
//    invoice from a fixed field list that does not include that field. The link is lost, so on the
//    next edit the old purchase is never removed and a new one is added. Fixed by keeping the field
//    in the sanitizer, and by also matching the purchase by its "Bought outside for sale <bill>"
//    note when the ids are missing, so bills already carrying duplicates heal on the next edit.
//
// 2. The due on an edited bill is now always the new total minus what was already paid. Two
//    changes: the totals function no longer clamps the paid amount down to the total (that clamp
//    could cut the recorded payment and leave a larger due), and the save path recomputes
//    amountPaid/balanceDue from the amount already on the bill when the form's paid is empty.
const fs=require('fs');
const [,,inp,out]=process.argv;
let h=fs.readFileSync(inp,'utf8');
let counts={};
function rep(name,from,to,expect){
  const n=h.split(from).length-1;
  counts[name]=n;
  const want=expect===undefined?1:expect;
  if(n!==want)throw new Error('anchor '+name+' count '+n+' expected '+want);
  h=h.split(from).join(to);
}

/* ---- 1a: the invoice keeps the link to its outside purchases ---- */
rep('sanitize-keep-link',
  'cancelledAt:mt(t.cancelledAt||"",40),cashGiven:Pa(t.cashGiven),changeReturned:Pa(t.changeReturned)}}function rte(',
  'cancelledAt:mt(t.cancelledAt||"",40),outsidePurchaseIds:(t.outsidePurchaseIds||[]).slice(0,20).map(s=>mt(s||"",128)),cashGiven:Pa(t.cashGiven),changeReturned:Pa(t.changeReturned)}}function rte(');

/* ---- 1b: even without the ids, find the purchase this bill already made ---- */
rep('dedupe-by-note',
  'let ps=purs,pt=parties,sq=seq,old=oldInv&&Array.isArray(oldInv.outsidePurchaseIds)?oldInv.outsidePurchaseIds:[];if(old.length)ps=ps.filter(p=>old.indexOf(p.id)<0);',
  'let ps=purs,pt=parties,sq=seq,old=oldInv&&Array.isArray(oldInv.outsidePurchaseIds)?oldInv.outsidePurchaseIds.slice():[];'+
  'if(!old.length&&inv&&inv.invoiceNumber){var __anTag="Bought outside for sale "+inv.invoiceNumber;'+
  'ps.forEach(function(p){if(p&&String(p.notes||"").indexOf(__anTag)===0&&old.indexOf(p.id)<0)old.push(p.id)})}'+
  'if(old.length)ps=ps.filter(p=>old.indexOf(p.id)<0);');

/* ---- 2a: never clamp the paid amount down to the total ---- */
rep('no-paid-clamp',
  'a==="Credit"&&n===void 0&&(m=0),m=Math.min(p,m);let v=J(Math.max(0,p-m));',
  'a==="Credit"&&n===void 0&&(m=0);let v=J(Math.max(0,p-m));');

/* ---- 2b: on an edit, due = new total minus what was already paid ---- */
rep('edit-due',
  'let xOP=anMkOutPur(U.purchases,Ze,U.settings.nextPurchaseSeq||1,ar,T),',
  'if(T&&!ng){var __anOldPaid=J(Math.max(0,Oe(T.amountPaid,0))),__anPaid=J(Math.max(0,Oe(ar.amountPaid,0)));'+
  'if(__anPaid<=0&&__anOldPaid>0)__anPaid=__anOldPaid;'+
  'ar.amountPaid=__anPaid;ar.balanceDue=J(Math.max(0,J(ar.grandTotal)-__anPaid))}'+
  'let xOP=anMkOutPur(U.purchases,Ze,U.settings.nextPurchaseSeq||1,ar,T),');

/* ---- guards ---- */
if(h.indexOf('outsidePurchaseIds:(t.outsidePurchaseIds||[]).slice(0,20)')<0)throw new Error('invoice link not kept');
if(h.indexOf('__anTag="Bought outside for sale "+inv.invoiceNumber')<0)throw new Error('note dedupe missing');
if(h.indexOf('m=Math.min(p,m);let v=')>=0)throw new Error('paid clamp still present');
if(h.indexOf('ar.balanceDue=J(Math.max(0,J(ar.grandTotal)-__anPaid))')<0)throw new Error('edit due not recomputed');
/* v137 and earlier must still be intact */
if(h.indexOf('id="an137fit"')<0)throw new Error('v137 home fit missing');
if(h.indexOf("host.className='text-left glass-card-glow p-5")<0)throw new Error('v136 tile missing');
if(h.indexOf('Back to All Shop Modules')<0)throw new Error('v136 website back missing');
if(h.indexOf('w=()=>{a("")}')<0)throw new Error('v135 search clear missing');
if(h.indexOf('pieces:C.pieces+A,updatedAt:r}')<0)throw new Error('v134 stock fix missing');
if(h.indexOf('let Ht=W==="invoice"?-1:W==="return"?1:0;')<0)throw new Error('sale path missing');
if(h.indexOf('Lock App')<0)throw new Error('lock label missing');
fs.writeFileSync(out,h);
console.log('patched ->',out,h.length,'bytes');
console.log(JSON.stringify(counts));
