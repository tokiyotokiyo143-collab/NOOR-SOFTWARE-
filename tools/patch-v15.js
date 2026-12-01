// v15 patch (on the v14 page): supplier address in purchase form, customer address in
// billing form, Party/Supplier column in Paste + CSV import, trailing blank cells = 0,
// blank sell/buy shows a warning only (never blocks). No other changes.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b,n=1){const c=h.split(a).length-1;if(c!==n)throw new Error('anchor count '+c+' (want '+n+'): '+a.slice(0,90));h=h.split(a).join(b);}
const INP='"w-full min-h-[48px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"';

/* ---------- Purchase form: supplier address ---------- */
rep('[y,b]=Ct("purch:notes",a?.notes||""),',
    '[y,b]=Ct("purch:notes",a?.notes||""),[sAd,sSAd]=Ct("purch:supplierAddress",(a?.supplierId?(t.parties.find(P0=>P0.id===a.supplierId)||{}).address:r?.address)||""),');
rep('be&&(u(be.id),p(be.phone))},qs=','be&&(u(be.id),p(be.phone),sSAd(be.address||""))},qs=');
rep('onClick:()=>{u(U.id),d(U.name),p(U.phone)}','onClick:()=>{u(U.id),d(U.name),p(U.phone),sSAd(U.address||"")}');
rep('be?(u(be.id),d(be.name),p(be.phone)):(u(""),d(U.detectedPartyName))','be?(u(be.id),d(be.name),p(be.phone),sSAd(be.address||"")):(u(""),d(U.detectedPartyName))');
rep(']}),qs.length>0&&(0,H.jsxs)("div",{className:"flex flex-wrap items-center gap-1.5",children:[(0,H.jsx)("span",{className:"text-[11px] font-semibold text-[var(--text-muted)]",children:"Saved Suppliers:"',
    ']}),(0,H.jsx)("input",{type:"text",value:sAd,onChange:U=>sSAd(U.target.value),"aria-label":"Supplier Address",placeholder:"Supplier Address / Town (optional)",className:'+INP+'}),qs.length>0&&(0,H.jsxs)("div",{className:"flex flex-wrap items-center gap-1.5",children:[(0,H.jsx)("span",{className:"text-[11px] font-semibold text-[var(--text-muted)]",children:"Saved Suppliers:"');
rep('supplierPhone:f.trim(),supplierBillNo:m.trim()||void 0,','supplierPhone:f.trim(),supplierAddress:sAd.trim(),supplierBillNo:m.trim()||void 0,');
rep('s?s.type==="customer"&&(s={...s,type:"both",updatedAt:r},l=l.map(y=>y.id===s.id?s:y)):(s={id:_t("pty"),name:a,phone:n,type:"supplier",',
    's?(s.type==="customer"&&(s={...s,type:"both",updatedAt:r}),(e.supplierAddress||"").trim()&&(e.supplierAddress||"").trim()!==(s.address||"")&&(s={...s,address:e.supplierAddress.trim(),updatedAt:r}),l=l.map(y=>y.id===s.id?s:y)):(s={id:_t("pty"),name:a,phone:n,address:(e.supplierAddress||"").trim()||void 0,type:"supplier",');

/* ---------- Billing form: customer address ---------- */
rep('[gr,nr]=(0,hr.useState)(null);(0,hr.useEffect)(()=>{n&&r?(Ti()','[gr,nr]=(0,hr.useState)(null),[cAd,sCAd]=(0,hr.useState)("");(0,hr.useEffect)(()=>{n&&r?(Ti()');
rep('G(null),k("invoice"),D("sale"),M(""),$(""),','G(null),k("invoice"),D("sale"),M(""),$(""),sCAd(""),');
rep('M(te.customerName),$(te.customerPhone),ae(te.date);','M(te.customerName),$(te.customerPhone),sCAd((t.parties.find(P0=>P0.phone.replace(/\\D/g,"")===String(te.customerPhone||"").replace(/\\D/g,"")&&P0.phone)||{}).address||""),ae(te.date);');
rep('onClick:()=>{M(te.name),$(te.phone),fe(!1)}','onClick:()=>{M(te.name),$(te.phone),sCAd(te.address||""),fe(!1)}');
rep('placeholder:"10-digit WhatsApp number",className:`${Ia} font-mono`})]}),Z&&_r.length>0&&',
    'placeholder:"10-digit WhatsApp number",className:`${Ia} font-mono`})]}),(0,re.jsxs)("div",{className:"sm:col-span-2",children:[(0,re.jsx)("label",{className:Fn,children:"Customer Address (optional)"}),(0,re.jsx)("input",{type:"text",value:cAd,onChange:te=>sCAd(te.target.value),"aria-label":"Customer Address",placeholder:"Address / Town",className:Ia})]}),Z&&_r.length>0&&');
rep('Be?Be.type==="supplier"&&(Be={...Be,type:"both",updatedAt:$n},Ze=Ze.map(fa=>fa.id===Be.id?Be:fa)):(Be={id:_t("pty"),name:at,phone:Tt,type:"customer",',
    'Be?(Be.type==="supplier"&&(Be={...Be,type:"both",updatedAt:$n}),cAd.trim()&&cAd.trim()!==(Be.address||"")&&(Be={...Be,address:cAd.trim(),updatedAt:$n}),Ze=Ze.map(fa=>fa.id===Be.id?Be:fa)):(Be={id:_t("pty"),name:at,phone:Tt,address:cAd.trim()||void 0,type:"customer",');

/* ---------- Paste parser: fixed 8 columns, blank cells, party ---------- */
rep('for(let s of n){let l=[];s.includes("\t")','for(let s of n){while(PN.length<i.length)PN.push(cp);cp="";let l=[];s.includes("\t")');
rep('let i=[],o=0;for(let s of n){while','let i=[],o=0,PN=[],cp="";for(let s of n){while');
rep('if(l.length>=2){let d=[],f=l.length;for(let x=l.length-1;x>=1;x--)',
 'if(l.length>=7){for(let q=4;q<=6;q++)l[q]===""&&(l[q]="0");l.length>=8&&(cp=l[7]||"",l=l.slice(0,7));let nn=k=>{let z=Number.parseFloat(String(l[k]).replace(/[₹,\\s]/g,""));return Number.isFinite(z)?z:NaN};if(!isNaN(nn(4))&&!isNaN(nn(5))&&!isNaN(nn(6))){if(!l[0]&&!l[3]){o++;continue}let qy=Math.max(1,Math.floor(nn(4)||1)),cb=J(Math.max(0,nn(5))),sl=J(Math.max(0,nn(6)));i.push({id:_t("prow"),itemId:"",model:l[0]||l[3],color:l[1],category:l[2]||a,brand:l[3],alsoFits:"",qty:qy,costPrice:cb,sellingPrice:sl,total:J(qy*cb)});continue}}else l.length>=3&&l[l.length-1]===""&&(l[l.length-1]="0");if(l.length>=2){let d=[],f=l.length;for(let x=l.length-1;x>=1;x--)');
rep('total:0})}}return{rows:i,skippedLines:o}}function Qhe(','total:0})}}while(PN.length<i.length)PN.push(cp);return{rows:i,skippedLines:o,partyNames:PN}}function Qhe(');

/* ---------- CSV parser: party column, colors/buy names ---------- */
rep('c=l(["color","colour","variant"])','c=l(["color","colour","colors","colours","variant"])');
rep('m=l(["purchaseprice","costprice","cost","buyprice","rate","cp"])','m=l(["purchaseprice","costprice","cost","buy","buyprice","rate","cp"])');
rep('g=l(["alsofits","fits","compatible"]),x=[],y=0;','g=l(["alsofits","fits","compatible"]),hh=l(["party","partyname","supplier","suppliername","vendor"]),x=[],pn=[],y=0;');
rep('x.push({id:_t("prow"),itemId:"",model:I||w,','pn.push(A(hh)),x.push({id:_t("prow"),itemId:"",model:I||w,');
rep('total:J(B*E)})}return{rows:x,skippedLines:y}}','total:J(B*E)})}return{rows:x,skippedLines:y,partyNames:pn}}');
rep('"sellingprice","sellprice"].includes(b)))return Tz','"sellingprice","sellprice","buy","sell","party","partyname","supplier","suppliername","vendor"].includes(b)))return Tz');
rep('"model,color,category,brand,qty,purchasePrice,sellingPrice","Y20,Black,Silicon Cover,Vivo,5,45,150","Note 12,Clear 11D,Tempered Glass,Redmi,10,25,120","Type-C 65W Cable,White,Cable,Original,6,95,250"',
    '"model,color,category,brand,qty,purchasePrice,sellingPrice,party","Y20,Black,Silicon Cover,Vivo,5,45,150,Coimbatore Mobile Hub","Note 12,Clear 11D,Tempered Glass,Redmi,10,25,120,Coimbatore Mobile Hub","Type-C 65W Cable,White,Cable,Original,6,95,"');

/* ---------- Import hook: fill supplier from Party, warn on blanks (never block) ---------- */
rep('},In=()=>{_r(null);let U=Tz(',
 '},wpp=(P0,R0)=>{let q0=(P0||[]).find(Boolean)||"";if(q0&&!c.trim()){let be=t.parties.find(B0=>(B0.type==="supplier"||B0.type==="both")&&B0.name.trim().toLowerCase()===q0.trim().toLowerCase());be?(u(be.id),d(be.name),p(be.phone),sSAd(be.address||"")):(u(""),d(q0))}let ns=R0.filter(x0=>!(x0.sellingPrice>0)).length,nb=R0.filter(x0=>!(x0.costPrice>0)).length;(ns||nb)&&window.__noorToast("Warning: "+(ns?ns+" row(s) have no Sell price (saved as \\u20B90). ":"")+(nb?nb+" row(s) have no Buy price (saved as \\u20B90). ":"")+"You can still import and save; fill them in later.")},In=()=>{_r(null);let U=Tz(');
rep('Nt(U.rows),gr(U.skippedLines)}','Nt(U.rows),gr(U.skippedLines),wpp(U.partyNames,U.rows)}');
rep('Nt(nt.rows),gr(nt.skippedLines)}','Nt(nt.rows),gr(nt.skippedLines),wpp(nt.partyNames,nt.rows)}');

/* ---------- Help text ---------- */
rep('"Model | Color | Category | Brand | Qty | Buy | Sell"','"Model | Color | Category | Brand | Qty | Buy | Sell | Party/Supplier"');

fs.writeFileSync(out,h);
console.log('v15 ok',h.length);
