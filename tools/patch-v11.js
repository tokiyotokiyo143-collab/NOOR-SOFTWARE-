// v11 patch: applied on the v10 page. Each anchor must match exactly once (unless n given).
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b,n=1){const c=h.split(a).length-1;if(c!==n)throw new Error('anchor count '+c+' (want '+n+'): '+a.slice(0,90));h=h.split(a).join(b);}
/* ===== 2. Bought-Outside info stays internal ===== */
rep('name:`${D} (Outside: ${_})`','name:D');
rep('anOut&&(te=te+" (Bought outside"+(anSup.trim()?": "+anSup.trim():"")+")");','');
rep('category:anOut?"Outside Part":"Repair Service",brand:"Service",model:te,','category:anOut?"Outside Part":"Repair Service",outsideSupplier:anOut?anSup.trim():void 0,brand:"Service",model:te,');
rep('function rs(t,e,r,a,n,i,o){','function rs(t,e,r,a,n,i,o){t=window.__noorBill(t);');
rep('async function EHe(t,e){','async function EHe(t,e){t=window.__noorBill(t);');
rep('=({invoice:t,settings:e,onClose:r,onEdit:a,onReturn:n,onCancel:i,onRequestPrint:o,suppressPrint:s=!1})=>{','=({invoice:t,settings:e,onClose:r,onEdit:a,onReturn:n,onCancel:i,onRequestPrint:o,suppressPrint:s=!1})=>{t=window.__noorBill(t);');
rep('age=({invoice:t,settings:e,onClose:r})=>{','age=({invoice:t,settings:e,onClose:r})=>{t=window.__noorBill(t);');
/* ===== 3. UPI: QR for UPI and Cash+UPI bills, bigger so it scans ===== */
rep('d=t.paymentMode==="UPI",f=d&&c?','d=window.__noorUpi(t),f=d&&c?');
rep('&am=${encodeURIComponent(String(t.balanceDue>0?t.balanceDue:t.grandTotal))}&cu=INR','&am=${encodeURIComponent(String(window.__noorUpiAmt(t)))}&cu=INR');
rep('t.paymentMode==="UPI"&&e.upiQrDataUrl?tge','window.__noorUpi(t)&&e.upiQrDataUrl?tge');
rep('d=t.paymentMode==="UPI"&&!!(o||e.upiId),f=d?250:0','d=window.__noorUpi(t)&&!!(o||e.upiId),f=d?370:0');
rep('m=Math.max(1684,720+c+260+f+p)','m=Math.max(1684,720+c+260+f+p+(t.cashGiven>0?80:0))');
rep('g.roundRect(68,x,O,210,18)','g.roundRect(68,x,O,330,18)');
rep('g.roundRect(90,x+22,166,166,12),g.fill(),g.drawImage(o,96,x+28,154,154),et=284','g.roundRect(90,x+22,286,286,12),g.fill(),g.drawImage(o,100,x+32,266,266),et=414');
rep('et,x+66)','et,x+136)');rep('et,x+106)','et,x+176)');rep('et,x+144)','et,x+214)');rep('x+=236}','x+=356}');
rep('Pay ${z(t.balanceDue>0?t.balanceDue:t.grandTotal,!0)} to','Pay ${z(window.__noorUpiAmt(t),!0)} to');
h=h.replace(/(\?\(0,Ke\.jsxs\)\("div",\{className:"p-3 round)/,'$1');
/* printable-bill QR block (preview) */
{const a='children:t.paymentMode==="UPI"?(0,Ke.jsxs)("div",{className:"p-3 round';const c=h.split(a).length-1;if(c!==1)throw new Error('preview QR anchor '+c);h=h.replace(a,'children:window.__noorUpi(t)?(0,Ke.jsxs)("div",{className:"p-3 round');}
rep('[s,l]=(0,qx.useState)(t.paymentMode==="UPI")','[s,l]=(0,qx.useState)(window.__noorUpi(t))');
/* cash given / change printed on the bill */
rep('x=Math.max(x+110,L+18),d)','t.cashGiven>0&&($("Cash Given",z(t.cashGiven,!0)),$("Change Returned",z(t.changeReturned||0,!0))),x=Math.max(x+110,L+18),d)');
/* ===== 1/3. PDF goes to WhatsApp (customer chat) through the Android app ===== */
rep('async function qL(t,e){','window.__noorQL=qL;window.__noorRS=rs;window.__noorHF=Hf;async function qL(t,e){');
rep('u=navigator;if(typeof u.share=="function"){','u=navigator;if(window.AndroidBridge&&typeof window.AndroidBridge.shareFile==="function"){try{let b64=await window.__noorB64(n);window.AndroidBridge.shareFile(a,"application/pdf",b64,window.__noorCaption(t,e,l),$i(t.customerPhone||""));return{status:"shared_pdf",message:`PDF bill ${a} sent to WhatsApp chooser.`,waTextUrl:r,fileName:a}}catch(_x){}}if(typeof u.share=="function"){');
{const re=/Hf\(rs\((\w+),t\.settings\.shopName,t\.settings\.phone,t\.settings\.website,t\.settings\.address,t\.settings\.upiId,!!t\.settings\.upiQrDataUrl\)\)/g;const n=(h.match(re)||[]).length;if(n!==5)throw new Error('Hf(rs count '+n);h=h.replace(re,'window.__noorSend($1,t.settings)');}
rep('Hf(U)&&nr(','(window.__noorSend(ar,t.settings),!0)&&nr(');
rep('WhatsApp opened automatically for','WhatsApp PDF bill ready for');
/* ===== 4. Service billing: Cash + UPI split, cash given / change ===== */
rep('billingPaymentMode:mt(t.billingPaymentMode||"",16),','billingPaymentMode:mt(t.billingPaymentMode||"",16),billingSplitCash:Pa(t.billingSplitCash),billingSplitUpi:Pa(t.billingSplitUpi),cashGiven:Pa(t.cashGiven),');
rep('returnedAt:mt(t.returnedAt||"",40),cancelledAt:mt(t.cancelledAt||"",40)}}function rte','returnedAt:mt(t.returnedAt||"",40),cancelledAt:mt(t.cancelledAt||"",40),cashGiven:Pa(t.cashGiven),changeReturned:Pa(t.changeReturned)}}function rte');
rep('billingPaymentMode:e.billingPaymentMode||n?.billingPaymentMode||"Cash",partStockDeducted:!','billingPaymentMode:e.billingPaymentMode||n?.billingPaymentMode||"Cash",billingSplitCash:e.billingSplitCash??n?.billingSplitCash,billingSplitUpi:e.billingSplitUpi??n?.billingSplitUpi,cashGiven:e.cashGiven??n?.cashGiven,partStockDeducted:!');
rep('ve=Z<=0?"Credit":G.billingPaymentMode||"Cash",ae={','ve=Z<=0?"Credit":window.__noorMode(G),ae={');
rep('paymentMode:ve,amountPaid:Z,balanceDue:fe,status:"active",notes:G.problem}','paymentMode:ve,amountPaid:Z,balanceDue:fe,status:"active",notes:G.problem,cashGiven:G.cashGiven>0&&Z>0?G.cashGiven:void 0,changeReturned:G.cashGiven>0&&Z>0?J(Math.max(0,G.cashGiven-(G.billingPaymentMode==="Split"?(G.billingSplitCash||0):Z))):void 0}');
rep('billingPaymentMode:r?.paymentMode||a.billingPaymentMode||"Cash",notes:a.notes}','billingPaymentMode:r?.paymentMode||a.billingPaymentMode||"Cash",billingSplitCash:a.billingSplitCash,billingSplitUpi:a.billingSplitUpi,cashGiven:a.cashGiven,notes:a.notes}');
rep('paymentMode:R.billingPaymentMode||"Cash"','paymentMode:R.billingPaymentMode||"Cash"');
rep('[Lt,ot]=(0,ta.useState)(r?.billingPaymentMode||"Cash")','[Lt,ot]=(0,ta.useState)(r?.billingPaymentMode||"Cash"),[svC,svSC]=(0,ta.useState)(r?.billingSplitCash?String(r.billingSplitCash):""),[svU,svSU]=(0,ta.useState)(r?.billingSplitUpi?String(r.billingSplitUpi):""),[svG,svSG]=(0,ta.useState)(r?.cashGiven?String(r.cashGiven):"")');
rep('(0,xe.jsx)("option",{value:"UPI",children:"UPI"}),(0,xe.jsx)("option",{value:"Card",children:"Card"})','(0,xe.jsx)("option",{value:"UPI",children:"UPI"}),(0,xe.jsx)("option",{value:"Split",children:"Cash + UPI (Split)"}),(0,xe.jsx)("option",{value:"Card",children:"Card"})');
rep('yr=J(Math.max(0,Oe(pe,0)))','yr=Lt==="Split"?J(Math.max(0,Oe(svC,0))+Math.max(0,Oe(svU,0))):J(Math.max(0,Oe(pe,0)))');
{
const inp='"w-full min-h-[48px] rounded-2xl bg-[var(--bg-card-solid)] border border-[var(--border-subtle)] px-3.5 text-sm font-mono font-bold text-[var(--text-primary)]"';
const box=(label,val,set)=>`(0,xe.jsxs)("div",{children:[(0,xe.jsx)("label",{className:gr,children:${label}}),(0,xe.jsx)("input",{type:"text",inputMode:"decimal",value:${val},onChange:me=>${set}(me.target.value.replace(/[^0-9.]/g,"")),placeholder:"0",className:${inp}})]})`;
const cashPart='(Lt==="Split"?Oe(svC,0):yr)';
const NEW=
 `Lt==="Split"&&(0,xe.jsxs)("div",{className:"grid grid-cols-2 gap-3",children:[${box('"Cash Amount (\\u20B9)"','svC','svSC')},${box('"UPI Amount (\\u20B9)"','svU','svSU')}]}),`+
 `Lt==="Split"&&(0,xe.jsx)("div",{className:"text-xs font-semibold text-[var(--accent)]",children:"Cash "+z(Oe(svC,0))+" + UPI "+z(Oe(svU,0))+" = Paid "+z(yr)+(_e>0?" \\xB7 Balance due "+z(_e):"")}),`+
 `(Lt==="Cash"||Lt==="Split")&&(0,xe.jsxs)("div",{className:"grid grid-cols-2 gap-3",children:[${box('"Cash Given by Customer (\\u20B9)"','svG','svSG')},(0,xe.jsxs)("div",{children:[(0,xe.jsx)("label",{className:gr,children:"Change to Return (\\u20B9)"}),(0,xe.jsx)("div",{className:"min-h-[48px] rounded-2xl border border-[var(--border-subtle)] px-3.5 flex items-center text-sm font-mono font-extrabold "+(Oe(svG,0)>0&&Oe(svG,0)<${cashPart}?"text-red-400":"text-emerald-500 dark:text-emerald-300"),children:Oe(svG,0)>0?(Oe(svG,0)>=${cashPart}?z(J(Oe(svG,0)-${cashPart})):"Short by "+z(J(${cashPart}-Oe(svG,0)))):"\\u2014"})]})]}),`;
rep('children:"Credit"})]})]})]}),(0,xe.jsxs)("div",{className:`rounded-2xl bg-[var(--bg-card-solid)] border border-[var(--border-subtle)] p-3.5 grid','children:"Credit"})]})]})]}),'+NEW+'(0,xe.jsxs)("div",{className:`rounded-2xl bg-[var(--bg-card-solid)] border border-[var(--border-subtle)] p-3.5 grid');
}
rep('let _r=me!==void 0?me:yt;a({','if(Lt==="Split"&&Oe(svC,0)+Oe(svU,0)>Pt+.005){rt("Cash + UPI amount is more than the total charged.");return}let _r=me!==void 0?me:yt;a({');
rep('billingPaymentMode:Lt,notes:kr.trim()||void 0','billingPaymentMode:Lt,billingSplitCash:Lt==="Split"?Oe(svC,0):void 0,billingSplitUpi:Lt==="Split"?Oe(svU,0):void 0,cashGiven:(Lt==="Cash"||Lt==="Split")&&Oe(svG,0)>0?Oe(svG,0):void 0,notes:kr.trim()||void 0');
{const re=/paymentMode:(\w)\.billingPaymentMode\|\|"Cash"/g;const n=(h.match(re)||[]).length;if(n!==3)throw new Error('gx paymentMode '+n);h=h.replace(re,'paymentMode:window.__noorModeKey($1)');}
/* ===== helper script ===== */
const helper=`window.__noorUpi=function(t){var m=String((t&&t.paymentMode)||'');if(m==='UPI')return true;var r=/UPI\\s*\\u20B9\\s*([\\d.]+)/.exec(m);return !!r&&parseFloat(r[1])>0};
window.__noorUpiAmt=function(t){var m=String((t&&t.paymentMode)||'');var r=/UPI\\s*\\u20B9\\s*([\\d.]+)/.exec(m);if(r&&/^Cash/.test(m))return parseFloat(r[1]);return t.balanceDue>0?t.balanceDue:t.grandTotal};
window.__noorClean=function(s){return String(s==null?'':s).replace(/\\s*\\((?:Outside:|Bought outside)[^)]*\\)/gi,'').replace(/\\s*\\u00B7\\s*Outside\\b[^)]*$/i,'').trim()};
window.__noorBill=function(t){if(!t||!t.items)return t;var ch=false,it=t.items.map(function(l){var n=window.__noorClean(l.name);var oc=l.category==='Outside Part';if(n!==l.name||oc){ch=true;var c={};for(var k in l)c[k]=l[k];c.name=n;if(oc)c.category='Spare Part';return c}return l});return ch?Object.assign({},t,{items:it}):t};
window.__noorMode=function(j){if(j&&j.billingPaymentMode==='Split')return 'Cash \\u20B9'+(+j.billingSplitCash||0)+' + UPI \\u20B9'+(+j.billingSplitUpi||0);return (j&&j.billingPaymentMode)||'Cash'};
window.__noorModeKey=function(j){return (j&&j.billingPaymentMode)||'Cash'};
window.__noorB64=function(b){return new Promise(function(ok,no){var r=new FileReader();r.onloadend=function(){ok(String(r.result).split(',')[1]||'')};r.onerror=no;r.readAsDataURL(b)})};
window.__noorCaption=function(t,e,l){var s=l+' ';if(window.__noorUpi(t)&&e.upiId){s+='\\nPay via UPI: upi://pay?pa='+encodeURIComponent(e.upiId)+'&pn='+encodeURIComponent(e.shopName||'')+'&am='+window.__noorUpiAmt(t)+'&cu=INR\\nUPI ID: '+e.upiId}return s};
window.__noorSend=async function(inv,settings){try{var r=await window.__noorQL(inv,settings);if(r&&r.status==='error')throw new Error(r.message)}catch(x){try{window.__noorHF(window.__noorRS(inv,settings.shopName,settings.phone,settings.website,settings.address,settings.upiId,!!settings.upiQrDataUrl))}catch(y){}}};`;
rep('</body>','<script>'+helper+'</script></body>');
fs.writeFileSync(out,h);
console.log('ok',h.length);
