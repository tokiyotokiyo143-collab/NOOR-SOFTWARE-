// v30 patch (on the v29 page): photo for a stock item. Approved scope only.
// He asked (Dec 11): in the stock entry screen there is no way to add a photo. He wants a small
// plus icon, neatly placed, that lets him take a photo or pick one from the gallery for that item.
// The photo is saved with the item and must show on the shop website once the catalogue is on.
// What this does:
//  - A compact "+ Photo" tile at the top of the Add/Edit Item form. Tap it: the phone's own picker
//    opens (camera or gallery). The chosen photo is downscaled to 600 px on the long edge and
//    re-encoded as JPEG, quality stepped down until it is about 50-80 KB, then kept on the item.
//  - The item keeps the photo in a new "photo" field, so it is saved in the item's own Firestore
//    document (cloud storage is a paid plan now, so the photo lives inside the item document).
//  - The phone's localStorage fallback copy leaves item photos out (they stay in IndexedDB and in
//    the cloud). Without that, a handful of photos would fill the small localStorage quota and the
//    app would start warning about storage on every save. Nothing else about saving changes.
// Theme, screens, billing, stock maths and existing data untouched. No data migration.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b){const n=h.split(a).length-1;if(n!==1)throw new Error('anchor x'+n+': '+a.slice(0,70));h=h.replace(a,b);}

// (1) Head helper: the localStorage fallback copy is written without item photos.
rep('window.__noorStrip=function s(v){',
    'window.__anLSstrip=function(st){try{if(!st||!Array.isArray(st.items))return st;var it=st.items.map(function(x){if(!x||typeof x!=="object"||typeof x.photo!=="string"||!x.photo)return x;var c={};for(var k in x){if(Object.prototype.hasOwnProperty.call(x,k)&&k!=="photo")c[k]=x[k]}return c});return Object.assign({},st,{items:it})}catch(e){return st}};\n'+
    'window.__noorStrip=function s(v){');

// (2) Use it for the localStorage copy only (IndexedDB keeps the full state, photos included).
rep('localStorage.setItem(_N,JSON.stringify(a)),n=!0,d4(null)',
    'localStorage.setItem(_N,JSON.stringify(window.__anLSstrip(a))),n=!0,d4(null)');

// (3) Item form state: the photo being edited plus a ref for the hidden file input.
rep(',[Ht,er]=(0,ea.useState)(!1);',
    ',[Ht,er]=(0,ea.useState)(!1),[__ph,__setPh]=(0,ea.useState)(""),__phRef=(0,ea.useRef)(null);');

// (4) Opening a blank form clears the photo.
rep('ie(String(t.settings.lowStockDefault||3)),Ie(!1),b(!0)},vs=ee=>{',
    'ie(String(t.settings.lowStockDefault||3)),Ie(!1),__setPh(""),b(!0)},vs=ee=>{');

// (5) Opening an existing item shows its photo, and the picker/compressor lives here.
rep('Ie(ee.isService),b(!0)},Wu=ee=>{',
    'Ie(ee.isService),__setPh(typeof ee.photo=="string"?ee.photo:""),b(!0)},'+
    '__phPick=ee=>{let pf=ee.target.files&&ee.target.files[0];try{ee.target.value=""}catch{}if(!pf){return}if(!/^image\\//.test(pf.type||"")){x("Please choose a photo.");return}'+
    'let enc=(im,w,ht)=>{try{let mx=600,sc=Math.min(1,mx/Math.max(w||1,ht||1)),cw=Math.max(1,Math.round((w||1)*sc)),ch=Math.max(1,Math.round((ht||1)*sc)),cv=document.createElement("canvas");cv.width=cw;cv.height=ch;let cx=cv.getContext("2d");if(!cx){x("Could not process that photo.");return}cx.fillStyle="#fff";cx.fillRect(0,0,cw,ch);cx.drawImage(im,0,0,cw,ch);let q=.72,du=cv.toDataURL("image/jpeg",q),g=0;while(du.length>100000&&q>.4&&g<8){q-=.06;du=cv.toDataURL("image/jpeg",q);g+=1}__setPh(du),x("Photo added ("+Math.round(du.length*3/4/1024)+" KB)")}catch(err){x("Could not process that photo.")}},'+
    'legacy=()=>{let rd=new FileReader;rd.onload=()=>{let im=new Image;im.onload=()=>enc(im,im.width,im.height);im.onerror=()=>x("Could not read that photo.");im.src=String(rd.result||"")};rd.readAsDataURL(pf)};'+
    'if(window.createImageBitmap){try{window.createImageBitmap(pf,{imageOrientation:"from-image"}).then(bm=>enc(bm,bm.width,bm.height)).catch(legacy);return}catch(err){}}legacy()},Wu=ee=>{');

// (6) Saving an edited item keeps the photo with it.
rep('isService:Ae,updatedAt:ei}:cn)',
    'isService:Ae,photo:__ph||void 0,updatedAt:ei}:cn)');

// (7) Saving onto an item that already exists (duplicate add) keeps or replaces its photo.
rep('alsoFits:Yt||ro.alsoFits,updatedAt:ei}',
    'alsoFits:Yt||ro.alsoFits,photo:__ph||ro.photo,updatedAt:ei}');

// (8) A newly added item carries the photo.
rep('lowStockAlert:ua,isService:Ae,createdAt:ei,updatedAt:ei}',
    'lowStockAlert:ua,isService:Ae,photo:__ph||void 0,createdAt:ei,updatedAt:ei}');

// (9) The item's cloud document carries the photo, so it is saved with the item.
rep('isService:!!t.isService,createdAt:mt(t.createdAt',
    'isService:!!t.isService,photo:typeof t.photo=="string"?t.photo:"",createdAt:mt(t.createdAt');

// (10) The tile itself, at the top of the Add / Edit Item form.
// Everything here is inline-styled on purpose: the app ships a pre-compiled stylesheet, so new
// utility class names would simply not exist. Inline styles use the app's own colour variables.
const TILE = '(0,V.jsxs)("div",{style:{display:"flex",alignItems:"center",gap:14},children:[' +
   '(0,V.jsx)("input",{type:"file",accept:"image/*",ref:__phRef,style:{position:"absolute",width:1,height:1,opacity:0,overflow:"hidden",pointerEvents:"none"},onChange:__phPick}),' +
   '__ph?' +
     '(0,V.jsxs)("div",{style:{position:"relative",width:74,height:74,flex:"none"},children:[' +
       '(0,V.jsx)("img",{src:__ph,alt:"Item photo",style:{width:74,height:74,borderRadius:16,objectFit:"cover",border:"1px solid var(--border-subtle)",background:"var(--bg-input)",display:"block"}}),' +
       '(0,V.jsx)("button",{type:"button","aria-label":"Change photo",onClick:()=>{__phRef.current&&__phRef.current.click()},style:{position:"absolute",right:-7,bottom:-7,width:26,height:26,borderRadius:"50%",border:0,background:"var(--accent)",color:"#fff",fontSize:15,fontWeight:800,lineHeight:1,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 2px 8px rgba(0,0,0,.5)",padding:0,cursor:"pointer"},children:"+"}),' +
       '(0,V.jsx)("button",{type:"button","aria-label":"Remove photo",onClick:()=>__setPh(""),style:{position:"absolute",right:-7,top:-7,width:22,height:22,borderRadius:"50%",border:"1px solid var(--border-subtle)",background:"var(--bg-card-solid)",color:"var(--text-secondary)",fontSize:12,fontWeight:700,lineHeight:1,display:"flex",alignItems:"center",justifyContent:"center",padding:0,cursor:"pointer"},children:"\\u00D7"})' +
     ']})' +
   ':(0,V.jsxs)("button",{type:"button",onClick:()=>{__phRef.current&&__phRef.current.click()},style:{width:74,height:74,flex:"none",borderRadius:16,background:"var(--bg-input)",border:"1.5px dashed var(--border-subtle)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:2,padding:0,cursor:"pointer"},children:[' +
     '(0,V.jsx)("span",{style:{fontSize:22,fontWeight:800,lineHeight:1,color:"var(--accent)"},children:"+"}),' +
     '(0,V.jsx)("span",{style:{fontSize:9,fontWeight:600,color:"var(--text-muted)"},children:"Photo"})' +
   ']}),' +
   '(0,V.jsxs)("div",{style:{minWidth:0},children:[' +
     '(0,V.jsx)("div",{style:{fontSize:14,fontWeight:700,color:"var(--text-primary)"},children:"Item Photo"}),' +
     '(0,V.jsx)("div",{style:{fontSize:12,color:"var(--text-muted)",marginTop:3},children:__ph?"Tap + to change, \\u00D7 to remove":"Tap + to take a photo or pick from gallery"})' +
   ']})' +
 ']}),';
rep('children:[(0,V.jsx)(qd,{label:"Category",value:I,onChange:ee=>{w(ee),',
    'children:[' + TILE + '(0,V.jsx)(qd,{label:"Category",value:I,onChange:ee=>{w(ee),');

fs.writeFileSync(out,h);
console.log('v30 patch applied: item photo tile + compressed photo saved with the item.');
