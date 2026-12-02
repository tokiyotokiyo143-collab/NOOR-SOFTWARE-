// v16 patch (on the v15 page): three user-requested fixes only.
// 1) Service job modal ("New Service & Part Billing"): add multiple items to one service -
//    stock parts, outside-bought parts, and extra labour lines, like the sales bill.
// 2) Bill "Share on WhatsApp": when a customer phone exists, open that chat directly
//    (skip the share-sheet / picker path that lands inside WhatsApp with no chat chosen).
// 3) Shop Day open/close: sync to cloud (new shopDays collection) so other phones see it.
// No other changes. Theme, features and data untouched.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b,n=1){const c=h.split(a).length-1;if(c!==n)throw new Error('anchor count '+c+' (want '+n+'): '+a.slice(0,90));h=h.split(a).join(b);}

/* ================= FIX 1: multi-item service ================= */

/* ---- yo(): label for mixed part source ---- */
rep('f="Service / Labour Only";if(a==="stock")',
    'f="Service / Labour Only";if(a==="mixed")f="Multiple Parts \\xB7 "+(t.partsUsed||[]).length+" items";if(a==="stock")');

/* ---- fHe(): one bill line per part + per labour line ---- */
rep('function fHe(t,e){let r=yo(t),a=[];if(r.partSource!=="none"){let n=t.partsUsed?.[0],i=n?.itemId?e.find(c=>c.id===n.itemId):void 0,o=n?.name||t.outsidePartName||i?.model||`${t.phoneModel} Part`,s=Math.max(1,Oe(n?.qty,1)),l=J(r.partSellingPrice/s),u=J(r.partBuyingCost/s);a.push({id:n?.id||_t("ln"),itemId:n?.itemId||t.outsideItemId,name:o,category:i?.category||t.outsidePartCategory||"Display",brand:i?.brand||"",model:i?.model||t.outsidePartName||o,color:i?.color||"",qty:s,costPrice:u,sellingPrice:l,total:J(r.partSellingPrice),isService:!1})}return(r.serviceCharge>0||a.length===0)&&a.push({id:_t("ln"),name:`Service / Labour \\xB7 ${t.problem} (${t.phoneModel})`,category:"Repair Service",brand:"Service",model:`${t.phoneModel} Repair`,color:"",qty:1,costPrice:0,sellingPrice:r.serviceCharge,total:r.serviceCharge,isService:!0}),a}',
    'function fHe(t,e){let r=yo(t),a=[];if(r.partSource!=="none"){let PL=(t.partsUsed||[]).filter(n2=>n2&&n2.name);if(PL.length>1||t.partSource==="mixed"){for(let n of PL){let i=n?.itemId?e.find(c=>c.id===n.itemId):void 0,s=Math.max(1,Oe(n?.qty,1));a.push({id:n?.id||_t("ln"),itemId:n?.itemId||void 0,name:n?.name||i?.model||`${t.phoneModel} Part`,category:i?.category||t.outsidePartCategory||"Display",brand:i?.brand||"",model:i?.model||n?.name||"",color:i?.color||"",qty:s,costPrice:J(Oe(n?.costPrice,0)),sellingPrice:J(Oe(n?.sellingPrice,0)),total:J(Oe(n?.total,J(s*Oe(n?.sellingPrice,0)))),isService:!1})}}else{let n=t.partsUsed?.[0],i=n?.itemId?e.find(c=>c.id===n.itemId):void 0,o=n?.name||t.outsidePartName||i?.model||`${t.phoneModel} Part`,s=Math.max(1,Oe(n?.qty,1)),l=J(r.partSellingPrice/s),u=J(r.partBuyingCost/s);a.push({id:n?.id||_t("ln"),itemId:n?.itemId||t.outsideItemId,name:o,category:i?.category||t.outsidePartCategory||"Display",brand:i?.brand||"",model:i?.model||t.outsidePartName||o,color:i?.color||"",qty:s,costPrice:u,sellingPrice:l,total:J(r.partSellingPrice),isService:!1})}}let LL=Array.isArray(t.labourLines)?t.labourLines:[],lsum=J(LL.reduce((p,m2)=>p+J(Oe(m2.amount,0)),0));for(let m2 of LL)Oe(m2.amount,0)>0&&a.push({id:m2.id||_t("ln"),name:`${m2.name||"Service / Labour"} (${t.phoneModel})`,category:"Repair Service",brand:"Service",model:`${t.phoneModel} Repair`,color:"",qty:1,costPrice:0,sellingPrice:J(Oe(m2.amount,0)),total:J(Oe(m2.amount,0)),isService:!0});let rem=J(r.serviceCharge-lsum);return(rem>0||a.length===0)&&a.push({id:_t("ln"),name:`Service / Labour \\xB7 ${t.problem} (${t.phoneModel})`,category:"Repair Service",brand:"Service",model:`${t.phoneModel} Repair`,color:"",qty:1,costPrice:0,sellingPrice:rem>0?rem:r.serviceCharge,total:rem>0?rem:r.serviceCharge,isService:!0}),a}');

/* ---- w1(): restore previously deducted stock for every stock line (not only single-source) ---- */
rep('if(i=d.nextParties,n?.partStockDeducted&&n.partSource==="stock")for(let _ of n.partsUsed||[])_.itemId&&(o=o.map(D=>D.id===_.itemId?{...D,pieces:D.pieces+_.qty,updatedAt:r}:D));',
    'if(i=d.nextParties,n?.partStockDeducted)for(let _ of n.partsUsed||[])(_.src||(n.partSource==="outside"?"outside":"stock"))==="stock"&&_.itemId&&(o=o.map(D=>D.id===_.itemId?{...D,pieces:D.pieces+_.qty,updatedAt:r}:D));');

/* ---- w1(): track all outside purchase ids ---- */
rep(',C=[],A=n?.outsidePurchaseId,I=n?.outsideItemId,w=x;',
    ',C=[],A=n?.outsidePurchaseId,AIds=n?.outsidePurchaseIds?[...n.outsidePurchaseIds]:[],I=n?.outsideItemId,w=x;');

/* ---- w1(): multi-line branch before the legacy single-part branch ---- */
rep('if(e.partSource==="stock"&&e.stockItemId){',
    'if(Array.isArray(e.lines)&&e.lines.length>0){let mlOld=n?.outsidePurchaseIds||(n?.outsidePurchaseId?[n.outsidePurchaseId]:[]);w=0;AIds=[];let mlGroups={};for(let mlLn of e.lines){if(mlLn.src==="stock"&&mlLn.itemId){let mlIt=o.find($2=>$2.id===mlLn.itemId),mlQ=Math.max(1,Math.floor(Oe(mlLn.qty,1))),mlC=J(Math.max(0,Oe(mlLn.costPrice,0))),mlS=J(Math.max(0,Oe(mlLn.sellingPrice,0)));mlC<=0&&mlIt&&(mlC=J((mlIt.costPrice||0)*mlQ));mlS<=0&&mlIt&&(mlS=J((mlIt.sellingPrice||0)*mlQ));C.push({id:_t("rpl"),itemId:mlLn.itemId,name:mlLn.name||(mlIt?oa(mlIt):"Stock Spare Part"),qty:mlQ,costPrice:J(mlC/mlQ),sellingPrice:J(mlS/mlQ),total:mlS,src:"stock"});w=J(w+mlC)}else if(mlLn.src==="outside"&&(mlLn.name||"").trim()){let mlSup=(mlLn.supplier||"").trim()||"Local Market Supplier";(mlGroups[mlSup.toLowerCase()]||(mlGroups[mlSup.toLowerCase()]={name:mlSup,lines:[]})).lines.push(mlLn)}}for(let mlKey in mlGroups){let mlGrp=mlGroups[mlKey],mlP=_z(i,mlGrp.name,"","supplier",r),mlParty=mlP.party;i=mlP.nextParties;let mlItems=[],mlTotal=0,mlVe=mlOld.map(mlId=>s.find(mlP2=>mlP2&&mlP2.id===mlId)).find(mlP2=>mlP2&&mlP2.supplierName===mlGrp.name);for(let mlLn of mlGrp.lines){let mlCat=(mlLn.category||"").trim()||"Display",mlNm=(mlLn.name||"").trim();if(!mlNm)continue;u.some(mlC2=>mlC2.toLowerCase()===mlCat.toLowerCase())||u.push(mlCat);let mlZ=ui(mlCat,"",mlNm,""),mlFi=o.findIndex(mlI2=>!mlI2.isService&&ui(mlI2.category,mlI2.brand,mlI2.model,mlI2.color)===mlZ),mlItemId,mlC=J(Math.max(0,Oe(mlLn.costPrice,0))),mlS=J(Math.max(0,Oe(mlLn.sellingPrice,0)));if(mlC<=0&&mlVe){let mlOldIt=(mlVe.items||[]).find(mlI2=>mlI2.model===mlNm);mlOldIt&&(mlC=J(Oe(mlOldIt.costPrice,0)))}if(mlFi!==-1){let mlI2=o[mlFi];mlItemId=mlI2.id;o[mlFi]={...mlI2,costPrice:mlC>0?mlC:mlI2.costPrice,sellingPrice:mlS>0?mlS:mlI2.sellingPrice,updatedAt:r}}else{let mlI2={id:_t("itm"),category:mlCat,brand:"",model:mlNm,color:"",alsoFits:e.phoneModel.trim(),unit:"pcs",costPrice:mlC,sellingPrice:mlS,pieces:0,lowStockAlert:c.lowStockDefault||3,isService:!1,createdAt:r,updatedAt:r};o.unshift(mlI2);mlItemId=mlI2.id}I||(I=mlItemId);mlItems.push({id:_t("pln"),itemId:mlItemId,name:`${mlNm} \\xB7 ${mlCat}`,category:mlCat,brand:"",model:mlNm,color:"",qty:1,costPrice:mlC,sellingPrice:mlS,total:mlC});mlTotal=J(mlTotal+mlC);C.push({id:_t("rpl"),itemId:mlItemId,name:mlNm,qty:1,costPrice:mlC,sellingPrice:mlS,total:mlS,src:"outside",supplier:mlGrp.name});w=J(w+mlC)}if(mlItems.length){let mlM=mlGrp.lines[0].payMode||"Cash",mlSeq=mlVe?{seq:c.nextPurchaseSeq||1,formatted:mlVe.billNumber}:hB(s.map(mlI2=>mlI2.billNumber),"PUR-",c.nextPurchaseSeq||1),mlPur={id:mlVe?mlVe.id:_t("pur"),docType:"bill",billNumber:mlSeq.formatted,date:mlVe?mlVe.date:a,createdAt:mlVe?mlVe.createdAt:r,updatedAt:r,supplierId:mlParty.id,supplierName:mlGrp.name,supplierPhone:mlParty.phone||"",items:mlItems,subtotal:mlTotal,discountAmount:0,extraCharges:0,grandTotal:mlTotal,paymentMode:mlM,amountPaid:mlM==="Credit"?0:mlTotal,balanceDue:mlM==="Credit"?mlTotal:0,status:"active",notes:`Bought outside for Service ${m} (${e.phoneModel.trim()})`};A||(A=mlPur.id);AIds.push(mlPur.id);mlVe?s=s.map(mlI2=>mlI2.id===mlVe.id?mlPur:mlI2):s=[mlPur,...s]}}for(let mlOid of mlOld)AIds.includes(mlOid)||(s=s.filter(mlP2=>mlP2.id!==mlOid));g=J(C.reduce((mlT2,mlL2)=>mlT2+J(Oe(mlL2.total,Oe(mlL2.sellingPrice,0)*Oe(mlL2.qty,1))),0)),y=J(v+g)}else if(e.partSource==="stock"&&e.stockItemId){');

/* ---- w1(): tag legacy single-line partsUsed entries with src ---- */
rep('name:L,qty:D,costPrice:R,sellingPrice:M,total:g}]',
    'name:L,qty:D,costPrice:R,sellingPrice:M,total:g,src:"stock"}]');
rep('C=[{id:n?.partsUsed?.[0]?.id||_t("rpl"),itemId:I,name:D,qty:1,costPrice:x,sellingPrice:g,total:g}]',
    'C=[{id:n?.partsUsed?.[0]?.id||_t("rpl"),itemId:I,name:D,qty:1,costPrice:x,sellingPrice:g,total:g,src:"outside"}]');

/* ---- w1(): keep AIds consistent on single-source paths ---- */
rep('A&&(s=s.filter($=>$.id!==A),A=void 0,I=void 0)}else if(e.partSource==="outside"',
    'A&&(s=s.filter($=>$.id!==A),A=void 0,I=void 0,AIds=[])}else if(e.partSource==="outside"');
rep('A=Ae.id,ve?s=s.map(Ie=>Ie.id===ve.id?Ae:Ie):s=[Ae,...s],',
    'A=Ae.id,AIds=[Ae.id],ve?s=s.map(Ie=>Ie.id===ve.id?Ae:Ie):s=[Ae,...s],');
rep('}else A&&(s=s.filter(_=>_.id!==A),A=void 0,I=void 0),w=0;',
    '}else A&&(s=s.filter(_=>_.id!==A),A=void 0,I=void 0),(n?.outsidePurchaseIds||[]).forEach(mlOid=>{s=s.filter(_=>_.id!==mlOid)}),AIds=[],w=0;');

/* ---- w1(): job object carries the new fields ---- */
rep('outsidePurchaseId:A,outsideItemId:I,advancePaid:b,',
    'outsidePurchaseId:A,outsidePurchaseIds:AIds.length?AIds:void 0,outsideItemId:I,labourLines:Array.isArray(e.labourLines)&&e.labourLines.length?e.labourLines.map(ml=>({id:ml.id||_t("ln"),name:String(ml.name||"").slice(0,140),amount:J(Math.max(0,Oe(ml.amount,0)))})):void 0,advancePaid:b,');

/* ---- w1(): bill generation deducts only stock lines ---- */
rep('if(G.partSource==="stock"){for(let Ce of G.partsUsed)Ce.itemId&&(o=o.map(Qe=>Qe.id===Ce.itemId?{...Qe,pieces:Math.max(0,Qe.pieces-Ce.qty),updatedAt:r}:Qe));S=!0}',
    'for(let Ce of G.partsUsed)(Ce.src||(G.partSource==="outside"?"outside":"stock"))==="stock"&&Ce.itemId&&(o=o.map(Qe=>Qe.id===Ce.itemId?{...Qe,pieces:Math.max(0,Qe.pieces-Ce.qty),updatedAt:r}:Qe),S=!0);');

/* ---- Gx(): billing at delivery carries all lines ---- */
rep('partSource:n.partSource,stockItemId:a.partsUsed?.[0]?.itemId,stockPartQty:a.partsUsed?.[0]?.qty||1,',
    'partSource:n.partSource,lines:(a.partsUsed||[]).map(ml=>({src:ml.src||(a.partSource==="outside"?"outside":"stock"),itemId:ml.itemId,name:ml.name,qty:ml.qty||1,costPrice:J(Oe(ml.costPrice,0)*(ml.qty||1)),sellingPrice:J(Oe(ml.total,Oe(ml.sellingPrice,0)*(ml.qty||1))),supplier:ml.supplier||a.outsideShopName,category:a.outsidePartCategory,payMode:a.outsidePaymentMode})),labourLines:a.labourLines||[],stockItemId:a.partsUsed?.[0]?.itemId,stockPartQty:a.partsUsed?.[0]?.qty||1,');

/* ---- ML(): delete job restores every stock line and removes every outside purchase ---- */
rep('if(a.partStockDeducted&&a.partSource==="stock"){let s=new Map;for(let l of a.partsUsed||[])l.itemId&&s.set(l.itemId,(s.get(l.itemId)||0)+l.qty);',
    'if(a.partStockDeducted){let s=new Map;for(let l of a.partsUsed||[])(l.src||(a.partSource==="outside"?"outside":"stock"))==="stock"&&l.itemId&&s.set(l.itemId,(s.get(l.itemId)||0)+l.qty);');
rep('purchases:o&&a.outsidePurchaseId?t.purchases.filter(s=>s.id!==a.outsidePurchaseId):t.purchases,',
    'purchases:o&&(a.outsidePurchaseId||(a.outsidePurchaseIds||[]).length)?t.purchases.filter(s=>s.id!==a.outsidePurchaseId&&!(a.outsidePurchaseIds||[]).includes(s.id)):t.purchases,');

/* ---- repairs cloud sanitizer keeps the new fields ---- */
rep('partsUsed:(t.partsUsed||[]).slice(0,50).map(s=>({...s,costPrice:0})),notes:',

    'partsUsed:(t.partsUsed||[]).slice(0,50).map(s=>({...s,costPrice:0})),labourLines:(t.labourLines||[]).slice(0,50).map(s=>({id:mt(s.id||"",40),name:mt(s.name||"",140),amount:Pa(s.amount)})),outsidePurchaseIds:(t.outsidePurchaseIds||[]).slice(0,20).map(s=>mt(s||"",128)),notes:');

/* ---- modal: extra-lines state + labour extras state ---- */
rep('[Qt,rt]=(0,ta.useState)(null);(0,ta.useEffect)(()=>{let me=je=>{je.key==="Escape"&&n()};',
    '[Qt,rt]=(0,ta.useState)(null),[xL,xA]=(0,ta.useState)(()=>{if(!r||(r.partsUsed||[]).length<=1&&r.partSource!=="mixed"&&!(r.labourLines||[]).length)return[];let XL=[];(r.partsUsed||[]).forEach(p2=>{let src2=p2.src||(r.partSource==="outside"?"outside":"stock");XL.push({id:p2.id||_t("ln"),src:src2,itemId:p2.itemId,name:p2.name,qty:p2.qty||1,costPrice:J(Oe(p2.costPrice,0)*(p2.qty||1)),sellingPrice:J(Oe(p2.total,Oe(p2.sellingPrice,0)*(p2.qty||1))),supplier:p2.supplier||r.outsideShopName,category:r.outsidePartCategory,payMode:r.outsidePaymentMode})});(r.labourLines||[]).forEach(m2=>XL.push({id:m2.id||_t("ln"),src:"labour",name:m2.name,amount:J(Oe(m2.amount,0))}));return XL}),[xLbN,xSLbN]=(0,ta.useState)(""),[xLbA,xSLbA]=(0,ta.useState)("");(0,ta.useEffect)(()=>{let me=je=>{je.key==="Escape"&&n()};');

/* ---- modal: base labour field excludes prefilled labour lines when editing ---- */
rep('[ae,Ce]=(0,ta.useState)(i?String(i.serviceCharge):""),',
    '[ae,Ce]=(0,ta.useState)(i?String(J(Math.max(0,i.serviceCharge-(r?.labourLines||[]).reduce((s2,m2)=>s2+J(Oe(m2.amount,0)),0)))):""),');

/* ---- modal: totals include the added lines ---- */
rep('Pe=J(Math.max(0,Oe(ae,0))),Ot=B==="none"?0:J(Math.max(0,Oe(Qe,0))),St=B==="none"?0:J(Math.max(0,Oe(Ae,0))),Pt=J(Pe+Ot),',
    'Pe=J(Math.max(0,Oe(ae,0))+J(xL.filter(me=>me.src==="labour").reduce((s2,me)=>s2+J(Oe(me.amount,0)),0))),Ot=(B==="none"?0:J(Math.max(0,Oe(Qe,0))))+J(xL.filter(me=>me.src!=="labour").reduce((s2,me)=>s2+J(Oe(me.sellingPrice,0)),0)),St=(B==="none"?0:J(Math.max(0,Oe(Ae,0))))+J(xL.filter(me=>me.src!=="labour").reduce((s2,me)=>s2+J(Oe(me.costPrice,0)),0)),Pt=J(Pe+Ot),');

/* ---- modal: add-line helpers ---- */
rep('rt(null)},Et=me=>{if(rt(null),!l.trim())',
    'rt(null)},xAddStock=()=>{if(!Br){rt("Select a spare part first.");return}let uc=J(Math.max(0,Oe(Ae,Br.costPrice))),us=J(Math.max(0,Oe(Qe,Br.sellingPrice)));xA(ir=>{let ex=ir.find(cr=>cr.src==="stock"&&cr.itemId===G);return ex?ir.map(cr=>cr===ex?{...cr,qty:cr.qty+k,costPrice:J(cr.costPrice+uc),sellingPrice:J(cr.sellingPrice+us)}:cr):[...ir,{id:_t("ln"),src:"stock",itemId:G,name:oa(Br),qty:k,costPrice:uc,sellingPrice:us}]}),W(""),rt(null)},xAddOutside=()=>{if(!D.trim()){rt("Enter the outside shop / supplier name.");return}if(!M.trim()){rt("Enter the outside part name / model.");return}xA(ir=>[...ir,{id:_t("ln"),src:"outside",name:M.trim(),supplier:D.trim(),category:$.trim()||"Display",payMode:fe,qty:1,costPrice:J(Math.max(0,Oe(Ae,0))),sellingPrice:J(Math.max(0,Oe(Qe,0)))}]),L(""),Ie(""),ie(""),rt(null)},xAddLab=()=>{let nm=xLbN.trim();if(!nm){rt("Enter the extra work name.");return}xA(ir=>[...ir,{id:_t("ln"),src:"labour",name:nm,amount:J(Math.max(0,Oe(xLbA,0)))}]),xSLbN(""),xSLbA(""),rt(null)},Et=me=>{if(rt(null),!l.trim())');

/* ---- modal: save validations allow added lines ---- */
rep('if(B==="stock"){if(!G){rt("Select a spare part from stock or switch to Service Only / Bought Outside.");return}let Wt=t.items.find(vr=>vr.id===G),Rr=r?.partStockDeducted&&r?.partSource==="stock"&&r?.partsUsed?.[0]?.itemId===G?r.partsUsed[0].qty:0,zt=(Wt?.pieces||0)+Rr;if(zt<k){rt(`Selected part has ${zt} pcs in stock. Choose "Bought outside today" if you purchased it from another shop.`);return}}if(B==="outside"){if(!D.trim()){rt("Enter the outside shop / supplier name.");return}if(!M.trim()){rt("Enter the outside part name / model.");return}if(St<=0&&Oe(Ae,-1)<0){rt("Enter valid buying cost for the outside part.");return}}',
    'if(B==="stock"&&!G&&xL.length===0){rt("Select a spare part from stock or switch to Service Only / Bought Outside.");return}if(B==="stock"&&G){let Wt=t.items.find(vr=>vr.id===G),Rr=r?.partStockDeducted?(r.partsUsed||[]).filter(vr=>vr.itemId===G&&(vr.src||(r.partSource==="outside"?"outside":"stock"))==="stock").reduce((s2,vr)=>s2+(vr.qty||0),0):0,zt=(Wt?.pieces||0)+Rr;if(zt<k){rt(`Selected part has ${zt} pcs in stock. Choose "Bought outside today" if you purchased it from another shop.`);return}}if(B==="outside"&&(M.trim()||!xL.some(me=>me.src==="outside"))){if(!D.trim()){rt("Enter the outside shop / supplier name.");return}if(!M.trim()){rt("Enter the outside part name / model.");return}if(Oe(Ae,-1)<0){rt("Enter valid buying cost for the outside part.");return}}');

/* ---- modal: save builds the lines and sends them ---- */
rep('let _r=me!==void 0?me:yt;a({editingJobId:',
    'let xPart=xL.filter(me=>me.src!=="labour");if(B==="stock"&&G)xPart=[...xPart,{id:_t("ln"),src:"stock",itemId:G,name:Br?oa(Br):"Stock Part",qty:k,costPrice:J(Math.max(0,Oe(Ae,0))),sellingPrice:J(Math.max(0,Oe(Qe,0)))}];else if(B==="outside"&&M.trim())xPart=[...xPart,{id:_t("ln"),src:"outside",name:M.trim(),supplier:D.trim(),category:$.trim()||"Display",payMode:fe,qty:1,costPrice:J(Math.max(0,Oe(Ae,0))),sellingPrice:J(Math.max(0,Oe(Qe,0)))}];let xLabArr=xL.filter(me=>me.src==="labour").map(me=>({id:me.id,name:me.name,amount:me.amount})),firstP=xPart[0],pSrc=xPart.length===0?"none":xPart.every(me=>me.src==="stock")?"stock":xPart.every(me=>me.src==="outside")?"outside":"mixed",xPartCost=J(xPart.reduce((s2,me)=>s2+J(Oe(me.costPrice,0)),0)),xPartSell=J(xPart.reduce((s2,me)=>s2+J(Oe(me.sellingPrice,0)),0));let _r=me!==void 0?me:yt;a({editingJobId:');
rep('serviceCharge:Pe,partSource:B,stockItemId:B==="stock"?G:void 0,stockPartQty:B==="stock"?k:void 0,outsideShopName:B==="outside"?D.trim():void 0,outsidePartName:B==="outside"?M.trim():void 0,outsidePartCategory:B==="outside"?$:void 0,outsidePaymentMode:B==="outside"?fe:void 0,partBuyingCost:St,partSellingPrice:Ot,advancePaid:yr,',
    'serviceCharge:Pe,partSource:pSrc,stockItemId:firstP&&firstP.src==="stock"?firstP.itemId:void 0,stockPartQty:firstP&&firstP.src==="stock"?firstP.qty:void 0,outsideShopName:firstP&&firstP.src==="outside"?firstP.supplier:void 0,outsidePartName:firstP&&firstP.src==="outside"?firstP.name:void 0,outsidePartCategory:firstP&&firstP.src==="outside"?firstP.category:void 0,outsidePaymentMode:firstP&&firstP.src==="outside"?firstP.payMode:void 0,partBuyingCost:xPartCost,partSellingPrice:xPartSell,lines:xPart,labourLines:xLabArr,advancePaid:yr,');

/* ---- modal UI: "+ Add to list" on the selected stock part ---- */
rep('children:"Change Part"})]}):',
    'children:"Change Part"}),(0,xe.jsx)("button",{type:"button",onClick:xAddStock,className:"min-h-[38px] px-3 rounded-xl accent-btn text-xs font-bold",children:"+ Add to list"})]}):');

/* ---- modal UI: "+ Add this part to the list" on the outside-purchase form ---- */
rep('and adds part cost into Service Bill."]})]})]})]}),',
    'and adds part cost into Service Bill."]})]}),B==="outside"&&(0,xe.jsx)("button",{type:"button",onClick:xAddOutside,className:"w-full min-h-[44px] rounded-xl accent-btn text-xs font-bold",children:"+ Add this part to the list"})]})]}),');

/* ---- modal UI: extra-work quick add + added-items list before the totals card ---- */
rep('(0,xe.jsxs)("div",{className:`rounded-2xl bg-[var(--bg-card-solid)] border border-[var(--border-subtle)] p-3.5 grid gap-3 text-xs font-mono tabular-nums ${e?"grid-cols-2 sm:grid-cols-4":"grid-cols-3"}`,children:[(0,xe.jsxs)("div",{children:[(0,xe.jsx)("div",{className:"text-[11px] font-sans text-[var(--text-muted)]",children:"Total Charged"})',
    '(0,xe.jsxs)("div",{className:"rounded-2xl bg-[var(--bg-input)] border border-[var(--border-subtle)] p-4 space-y-3",children:[(0,xe.jsx)("div",{className:gr,children:"Add More Work / Parts (optional)"}),(0,xe.jsxs)("div",{className:"grid grid-cols-12 gap-2",children:[(0,xe.jsx)("input",{type:"text",value:xLbN,onChange:me=>xSLbN(me.target.value),placeholder:"Extra work (e.g. Mic change)",className:"col-span-7 min-h-[44px] rounded-xl bg-[var(--bg-card-solid)] border border-[var(--border-subtle)] px-3 text-xs text-[var(--text-primary)]"}),(0,xe.jsx)("input",{type:"text",inputMode:"decimal",value:xLbA,onChange:me=>xSLbA(me.target.value),placeholder:"\\u20B9",className:"col-span-3 min-h-[44px] rounded-xl bg-[var(--bg-card-solid)] border border-[var(--border-subtle)] px-2 text-xs font-mono text-[var(--text-primary)]"}),(0,xe.jsx)("button",{type:"button",onClick:xAddLab,className:"col-span-2 min-h-[44px] rounded-xl accent-btn text-xs font-bold",children:"+ Add"})]}),xL.length>0&&(0,xe.jsxs)("div",{className:"space-y-2",children:[(0,xe.jsxs)("div",{className:"text-[11px] font-bold uppercase tracking-wide text-[var(--text-muted)]",children:["Added Items (",xL.length,")"]}),xL.map(me=>(0,xe.jsxs)("div",{className:"rounded-xl bg-[var(--bg-card-solid)] border border-[var(--border-subtle)] px-3 py-2 flex items-center justify-between gap-2",children:[(0,xe.jsxs)("div",{className:"min-w-0",children:[(0,xe.jsx)("div",{className:"text-xs font-bold text-[var(--text-primary)] truncate",children:me.name}),(0,xe.jsx)("div",{className:"text-[11px] font-mono text-[var(--text-muted)]",children:(me.src==="stock"?"Stock":me.src==="outside"?"Outside":"Labour")+(me.src==="stock"?" \\xB7 Qty "+me.qty:"")+(me.supplier?" \\xB7 "+me.supplier:"")})]}),(0,xe.jsxs)("div",{className:"flex items-center gap-2 shrink-0",children:[(0,xe.jsx)("span",{className:"text-xs font-mono font-bold text-[var(--accent)]",children:z(me.src==="labour"?me.amount:me.sellingPrice)}),(0,xe.jsx)("button",{type:"button",onClick:()=>xA(ir=>ir.filter(cr=>cr.id!==me.id)),className:"min-h-[32px] min-w-[32px] rounded-lg bg-[var(--bg-input)] border border-[var(--border-subtle)] text-xs font-bold text-red-400",children:"\\u2715"})]})]},me.id))]})]}),(0,xe.jsxs)("div",{className:`rounded-2xl bg-[var(--bg-card-solid)] border border-[var(--border-subtle)] p-3.5 grid gap-3 text-xs font-mono tabular-nums ${e?"grid-cols-2 sm:grid-cols-4":"grid-cols-3"}`,children:[(0,xe.jsxs)("div",{children:[(0,xe.jsx)("div",{className:"text-[11px] font-sans text-[var(--text-muted)]",children:"Total Charged"})');

/* ================= FIX 2: WhatsApp share goes straight to the customer chat ================= */
rep('if(typeof u.share=="function"){try{if(!u.canShare||u.canShare({files:[i]}))return await u.share({files:[i],title:s,text:l}),{status:"shared_pdf",',
    'if(typeof u.share=="function"&&!$i(t.customerPhone||"")){try{if(!u.canShare||u.canShare({files:[i]}))return await u.share({files:[i],title:s,text:l}),{status:"shared_pdf",');

/* ================= FIX 3: Shop Day open/close cloud sync ================= */

/* ---- push shopDays collection on every state sync ---- */
rep('d("cashBankTxns",t.cashBankTxns,p=>p1e(p,o.cashBankAllowedEmails,o.cashBankAllowedUids,i),r||a.cashBankAccess)),u.length===0)return;',
    'd("cashBankTxns",t.cashBankTxns,p=>p1e(p,o.cashBankAllowedEmails,o.cashBankAllowedUids,i),r||a.cashBankAccess)),d("shopDays",Array.isArray(t.shopDays)?t.shopDays:[],p=>({id:an(p.id),ownerEmail:jr,allowedEmails:s,allowedUids:l,updatedByEmail:i,date:mt(p.date||p.id||"",10),open:mt(p.open||"",5),close:mt(p.close||"",5),closed:!!p.closed,leave:!!p.leave,summary:p.summary?{bills:Pa(p.summary.bills),sales:Pa(p.summary.sales),paid:Pa(p.summary.paid),due:Pa(p.summary.due),expenses:Pa(p.summary.expenses)}:void 0,updatedAt:mt(p.updatedAt||"",40)}),!1),u.length===0)return;');

/* ---- subscribe to shopDays and merge into state ---- */
rep('v("cashBankTxns",(y,b,C)=>({...y,cashBankTxns:x("cashBankTxns",y.cashBankTxns,b,C)}))),()=>{for(let y of c)try{y()}catch{}}}',
    'v("cashBankTxns",(y,b,C)=>({...y,cashBankTxns:x("cashBankTxns",y.cashBankTxns,b,C)}))),v("shopDays",(y,b,C)=>({...y,shopDays:x("shopDays",Array.isArray(y.shopDays)?y.shopDays:[],b,C)})),()=>{for(let y of c)try{y()}catch{}}}');

/* ---- expose a setter the Shop Day module can call ---- */
rep('},[r,Wt]),Zi=(0,$t.useCallback)(()=>{!M?.authorized||!M.email||(Z("syncing"),VP(Nt.current',
    '},[r,Wt]);window.__noorShopDaySet=(U,be)=>{vr(Ze=>{let nt=Array.isArray(Ze.shopDays)?[...Ze.shopDays]:[],Ht=new Date().toISOString(),St2={...be,id:U,date:U,updatedAt:Ht},Kt=nt.findIndex(wn=>wn.id===U);return Kt>=0?nt[Kt]=St2:nt.push(St2),{...Ze,shopDays:nt}})};let Zi=(0,$t.useCallback)(()=>{!M?.authorized||!M.email||(Z("syncing"),VP(Nt.current');

/* ---- Shop Day module: write-through to cloud, read merged view, one-time seed ---- */
rep("function setDay(date,patch){var d=load();d.days[date]=Object.assign(d.days[date]||{},patch);save(d)}",
    "function setDay(date,patch){var d=load();d.days[date]=Object.assign(d.days[date]||{},patch);d.days[date].updatedAt=new Date().toISOString();save(d);try{window.__noorShopDaySet&&window.__noorShopDaySet(date,d.days[date])}catch(e){}}");
rep("function load(){try{return JSON.parse(ls(DAY_KEY))||{days:{}}}catch(e){return{days:{}}}}",
    "function load(){try{var d=JSON.parse(ls(DAY_KEY))||{days:{}};try{var st=JSON.parse(ls(BK)||'{}'),sd=st.shopDays||[];if(sd&&sd.length)sd.forEach(function(doc){if(!doc||!doc.id)return;var cur=d.days[doc.id];if(!cur||(doc.updatedAt&&(!cur.updatedAt||doc.updatedAt>cur.updatedAt)))d.days[doc.id]={open:doc.open,close:doc.close,closed:doc.closed,leave:doc.leave,summary:doc.summary,updatedAt:doc.updatedAt}})}catch(e){}return d}catch(e){return{days:{}}}}");
rep("function start(){new MutationObserver(sched).observe(document.getElementById('root')||document.body,{childList:true,subtree:true});render()}",
    "function start(){new MutationObserver(sched).observe(document.getElementById('root')||document.body,{childList:true,subtree:true});render();var tries=0,seedT=setInterval(function(){tries++;if(window.__noorShopDaySet){clearInterval(seedT);try{var all=load().days;Object.keys(all).forEach(function(k){window.__noorShopDaySet(k,all[k])})}catch(e){}}else if(tries>20)clearInterval(seedT)},1500)}");

fs.writeFileSync(out,h);
console.log('v16 ok',h.length);
