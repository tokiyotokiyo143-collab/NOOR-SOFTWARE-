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

/* ---- 3: the Pending Amounts tile must list who owes what ---- */
const oldDues = "function duesRows(){\n  var s=state()||{};\n  var rows=[];\n  (s.parties||[]).forEach(function(p){\n    var bal=Number(p.balance!=null?p.balance:(p.outstanding||0))||0;\n    var due=Number(p.due!=null?p.due:0)||0;\n    var amt=bal>0?bal:(due>0?due:0);\n    if(amt>0)rows.push({id:p.id,name:p.name||'Customer',phone:p.phone||'',amount:amt});\n  });\n  if(!rows.length){\n    (s.invoices||[]).forEach(function(v){\n      if(v.status!=='active')return;\n      var bal=Number(v.balance!=null?v.balance:(Number(v.total||0)-Number(v.paidAmount||0)))||0;\n      if(bal>0)rows.push({id:'inv:'+v.id,name:v.customerName||'Customer',phone:v.customerPhone||'',amount:bal});\n    });\n  }\n  rows.sort(function(a,b){return b.amount-a.amount});\n  return rows;\n}";
const newDues = "function duesRows(){\n  var s=state()||{};\n  var rows=[];\n  function addRow(name,phone,amt,id){\n    if(!(amt>0))return;\n    var k=String(name||'')+'|'+String(phone||''),r=null;\n    for(var i=0;i<rows.length;i++){if(rows[i].key===k){r=rows[i];break}}\n    if(!r){r={key:k,id:id,name:name||'Customer',phone:phone||'',amount:0,bills:0};rows.push(r)}\n    r.amount=Math.round((r.amount+amt)*100)/100;r.bills++;\n  }\n  /* dues come from the bills themselves: total minus what was paid on that bill */\n  (s.invoices||[]).forEach(function(v){\n    if(!v||v.status!=='active')return;\n    var dt=v.docType||'invoice';\n    if(dt!=='invoice')return;\n    var total=Number(v.grandTotal!=null?v.grandTotal:(v.total||0))||0;\n    var paid=Number(v.amountPaid!=null?v.amountPaid:(v.paidAmount||0))||0;\n    var due=Number(v.balanceDue!=null?v.balanceDue:Math.max(0,total-paid))||0;\n    due=Math.round(due*100)/100;\n    addRow(v.customerName,v.customerPhone,due,'inv:'+v.id);\n  });\n  /* only if no bill carries a due, fall back to a balance kept on the party */\n  if(!rows.length){\n    (s.parties||[]).forEach(function(p){\n      var amt=Number(p.balance!=null?p.balance:(p.due!=null?p.due:(p.outstanding||0)))||0;\n      if(amt>0)rows.push({id:p.id,name:p.name||'Customer',phone:p.phone||'',amount:amt});\n    });\n  }\n  rows.sort(function(a,b){return b.amount-a.amount});\n  return rows;\n}";
rep('dues-rows', oldDues, newDues);

/* ---- 4: the one-time paid-amount repair (asks before it writes) ---- */
rep('repair-inject', '</script></body>', '\n/* v138: one-time repair of a paid amount that disagrees with a recorded cash/change pair.\n   It never runs silently: it counts the bills, shows the count and each change, and only writes\n   when he taps Fix. Bills without a cash-given/change pair are never touched. */\n(function(){\n\'use strict\';\nvar KEY=\'an138repair\';\nfunction state(){try{return window.__anStateGet?window.__anStateGet():null}catch(e){return null}}\nfunction num(v){var n=Number(v);return isFinite(n)?n:0}\nfunction r2(v){return Math.round(v*100)/100}\nfunction scan(){\n  var s=state()||{},out=[];\n  (s.invoices||[]).forEach(function(v){\n    if(!v||v.status!==\'active\')return;\n    var cg=num(v.cashGiven),ch=v.changeReturned;\n    if(!(cg>0)||ch===null||ch===undefined)return;\n    var want=Math.max(0,r2(cg-num(ch))),paid=num(v.amountPaid);\n    if(Math.abs(paid-want)>0.009)out.push({id:v.id,inv:String(v.invoiceNumber||\'\'),was:paid,want:want});\n  });\n  return out;\n}\nfunction apply(list){\n  var map={};list.forEach(function(r){map[r.id]=r.want});\n  try{window.__anSetState(function(s){\n    return Object.assign({},s,{invoices:(s.invoices||[]).map(function(v){\n      if(map[v.id]===undefined)return v;\n      var total=num(v.grandTotal!=null?v.grandTotal:v.total),w=map[v.id];\n      return Object.assign({},v,{amountPaid:w,balanceDue:Math.max(0,r2(total-w))});\n    })});\n  })}catch(e){}\n}\nfunction run(){\n  try{if(localStorage.getItem(KEY))return}catch(e){}\n  var list=scan();\n  if(!list.length){try{localStorage.setItem(KEY,\'none\')}catch(e){}return}\n  var host=document.createElement(\'div\');host.id=\'an138repair\';\n  host.style.cssText=\'position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center;padding:18px\';\n  var rowsHtml=list.slice(0,40).map(function(r){\n    return \'<div style="font:600 12px/1.6 inherit;color:#fff">\'+String(r.inv||r.id)+\' &middot; paid &#8377;\'+r.was+\' &rarr; &#8377;\'+r.want+\'</div>\';\n  }).join(\'\');\n  host.innerHTML=\'<div class="glass-card" style="max-width:440px;width:100%;padding:16px">\'+\n    \'<div style="font:900 15px/1.3 inherit;color:#fff">\'+list.length+\' bill\'+(list.length>1?\'s\':\'\')+\' to correct</div>\'+\n    \'<div style="font:400 12px/1.45 inherit;color:#a1a1aa;margin-top:6px">These bills recorded a cash amount and change that do not match the amount paid. Fixing sets paid to cash minus change, and due to total minus paid. Nothing is saved until you tap Fix.</div>\'+\n    \'<div style="margin-top:10px;max-height:180px;overflow:auto">\'+rowsHtml+\'</div>\'+\n    \'<div style="display:flex;gap:8px;margin-top:14px">\'+\n    \'<button type="button" id="an138no" style="flex:1;min-height:44px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-elevated,#16161c);color:#fff;font:800 13px/1 inherit">Not now</button>\'+\n    \'<button type="button" id="an138yes" style="flex:1;min-height:44px;border-radius:12px;border:0;background:var(--accent,#FF1F8E);color:#fff;font:800 13px/1 inherit">Fix \'+list.length+\'</button>\'+\n    \'</div></div>\';\n  document.body.appendChild(host);\n  document.getElementById(\'an138no\').onclick=function(){try{localStorage.setItem(KEY,\'skipped\')}catch(e){}host.remove()};\n  document.getElementById(\'an138yes\').onclick=function(){\n    apply(list);\n    try{localStorage.setItem(KEY,\'done\')}catch(e){}\n    host.remove();\n    try{if(window.__noorToast)window.__noorToast(\'Fixed \'+list.length+\' bill\'+(list.length>1?\'s\':\'\'))}catch(e){}\n  };\n}\nsetTimeout(run,3000);\n})();\n'+'</script></body>');
/* ---- 5: the Website Orders tile is on the page from the first paint ---- */
rep('adopt-tile',
  "if(!host){ host=document.createElement('div'); host.id='anOrders'; }",
  "if(!host){ host=document.getElementById('anOrders')||document.createElement('div'); host.id='anOrders'; }");

/* ---- 6: first-paint orders tile + Home dues figure ---- */
rep('firstpaint-inject', '</script></body>', '\n/* v138: the Website Orders tile is drawn on the first paint, from the last known count, and the\n   Home Pending Amounts figure is recomputed from the bills so it matches the dues list. */\n(function(){\n\'use strict\';\nvar CACHE=\'an136oc\';\nfunction state(){try{return window.__anStateGet?window.__anStateGet():null}catch(e){return null}}\nfunction num(v){var n=Number(v);return isFinite(n)?n:0}\nfunction newCount(){\n  try{\n    var a=JSON.parse(localStorage.getItem(CACHE)||\'[]\')||[],n=0;\n    for(var i=0;i<a.length;i++){if(String((a[i]&&a[i].status)||\'new\')===\'new\')n++}\n    return n;\n  }catch(e){return 0}\n}\nfunction ordersTile(){\n  var t=document.createElement(\'div\');\n  t.id=\'anOrders\';\n  t.className=\'text-left glass-card-glow p-5 hover:border-[var(--accent)] transition-all tap-tile\';\n  t.style.cssText=\'margin:0;cursor:pointer\';\n  t.innerHTML=\'<div class="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">\'+\n    \'<span>Website Orders</span>\'+\n    \'<svg class="w-5 h-5 text-[var(--accent)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><path d="M3 6h18"></path><path d="M16 10a4 4 0 0 1-8 0"></path></svg></div>\'+\n    \'<div class="mt-2.5 text-3xl font-extrabold text-[var(--text-primary)]">\'+newCount()+\'</div>\';\n  t.onclick=function(){try{if(window.__anOrders&&window.__anOrders.openList)window.__anOrders.openList()}catch(e){}};\n  return t;\n}\nfunction duesTotal(){\n  var s=state()||{},by={},sum=0;\n  (s.invoices||[]).forEach(function(v){\n    if(!v||v.status!==\'active\')return;\n    if((v.docType||\'invoice\')!==\'invoice\')return;\n    var total=num(v.grandTotal!=null?v.grandTotal:v.total);\n    var paid=num(v.amountPaid!=null?v.amountPaid:v.paidAmount);\n    var due=num(v.balanceDue!=null?v.balanceDue:Math.max(0,total-paid));\n    if(!(due>0))return;\n    var k=String(v.customerName||\'\')+\'|\'+String(v.customerPhone||\'\');\n    by[k]=(by[k]||0)+due;\n  });\n  Object.keys(by).forEach(function(k){sum+=by[k]});\n  return Math.round(sum*100)/100;\n}\nfunction inr(n){\n  try{return \'\\u20B9\'+Number(n||0).toLocaleString(\'en-IN\')}catch(e){return \'\\u20B9\'+Math.round(n||0)}\n}\nfunction paint(){\n  var grid=document.querySelector(\'section[aria-label="Glowing Business Highlights"]\');\n  if(grid){\n    var t=document.getElementById(\'anOrders\');\n    if(!t)t=ordersTile();\n    if(t.parentNode!==grid||grid.children[3]!==t){ grid.insertBefore(t,grid.children[3]||null) }\n  }\n  var tiles=document.querySelectorAll(\'section[aria-label="Glowing Business Highlights"] button\');\n  for(var i=0;i<tiles.length;i++){\n    var tx=(tiles[i].innerText||\'\').replace(/\\s+/g,\' \');\n    if(tx.indexOf(\'Pending Amounts\')!==0)continue;\n    var box=tiles[i].querySelector(\'.text-3xl\');\n    if(!box)continue;\n    var want=inr(duesTotal());\n    if((box.textContent||\'\').trim()!==want)box.textContent=want;\n    break;\n  }\n}\nvar pend=null;\nfunction soon(){\n  if(pend)return;\n  pend=requestAnimationFrame(function(){pend=null;try{paint()}catch(e){}});\n}\ntry{new MutationObserver(soon).observe(document.documentElement,{childList:true,subtree:true})}catch(e){}\ndocument.addEventListener(\'DOMContentLoaded\',soon);\nsetInterval(function(){try{paint()}catch(e){}},1200);\nsoon();\n})();\n'+'</script></body>');

/* ---- guards ---- */
if(h.indexOf('outsidePurchaseIds:(t.outsidePurchaseIds||[]).slice(0,20)')<0)throw new Error('invoice link not kept');
if(h.indexOf('__anTag="Bought outside for sale "+inv.invoiceNumber')<0)throw new Error('note dedupe missing');
if(h.indexOf('m=Math.min(p,m);let v=')>=0)throw new Error('paid clamp still present');
if(h.indexOf('ar.balanceDue=J(Math.max(0,J(ar.grandTotal)-__anPaid))')<0)throw new Error('edit due not recomputed');
if(h.indexOf('dues come from the bills themselves')<0)throw new Error('dues rows not rewritten');
if(h.indexOf("v.paidAmount||0)))||0;")>=0)throw new Error('old dues fallback still present');
if(h.indexOf('an138repair')<0)throw new Error('repair sheet missing');
if(h.indexOf('function ordersTile()')<0)throw new Error('first-paint tile missing');
if(h.indexOf('function duesTotal()')<0)throw new Error('home dues figure missing');
if(h.indexOf("document.getElementById('anOrders')||document.createElement('div')")<0)throw new Error('tile adopt missing');
if(h.indexOf('Nothing is saved until you tap Fix')<0)throw new Error('repair confirm missing');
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
