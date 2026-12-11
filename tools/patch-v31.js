// v31 patch (on the v30 page): sharper item photo, two sizes. Approved scope only.
// His follow-up (Dec 12): the 600 px photo is too soft for a shop catalogue. Save two sizes with
// the item instead of one - a full image at 900 px (about 120-160 KB) and a thumbnail at 300 px
// (about 30-40 KB) - so the website can show a clear product photo but load fast in a grid.
// What this does:
//  - The photo picker now writes two JPEGs from the same picture: "photo" (900 px long edge, kept
//    at or under 160 KB) and "photoThumb" (300 px long edge, kept at or under 40 KB). Total per
//    item stays under about 200 KB.
//  - Both fields live on the item, so both are inside the item's own synced Firestore document.
//  - The tile preview shows the small thumbnail (lighter on the phone), the full image is kept
//    for the catalogue.
//  - The phone's localStorage emergency copy leaves both photo fields out (IndexedDB and the cloud
//    keep them). Unchanged from v30 otherwise.
// Theme, screens, billing, stock maths and existing data untouched. No data migration: an item
// saved before this keeps its single photo field until it is edited and saved again.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b){const n=h.split(a).length-1;if(n!==1)throw new Error('anchor x'+n+': '+a.slice(0,70));h=h.replace(a,b);}

// (1) localStorage emergency copy: drop both photo fields.
rep('window.__anLSstrip=function(st){try{if(!st||!Array.isArray(st.items))return st;var it=st.items.map(function(x){if(!x||typeof x!=="object"||typeof x.photo!=="string"||!x.photo)return x;var c={};for(var k in x){if(Object.prototype.hasOwnProperty.call(x,k)&&k!=="photo")c[k]=x[k]}return c});return Object.assign({},st,{items:it})}catch(e){return st}};',
    'window.__anLSstrip=function(st){try{if(!st||!Array.isArray(st.items))return st;var it=st.items.map(function(x){if(!x||typeof x!=="object"||(!x.photo&&!x.photoThumb))return x;var c={};for(var k in x){if(!Object.prototype.hasOwnProperty.call(x,k)||k==="photo"||k==="photoThumb")continue;c[k]=x[k]}return c});return Object.assign({},st,{items:it})}catch(e){return st}};');

// (2) A second piece of form state: the thumbnail.
rep(',[__ph,__setPh]=(0,ea.useState)(""),__phRef=(0,ea.useRef)(null);',
    ',[__ph,__setPh]=(0,ea.useState)(""),[__pht,__setPht]=(0,ea.useState)(""),__phRef=(0,ea.useRef)(null);');

// (3) Blank form clears both.
rep('__setPh(""),b(!0)},vs=ee=>{',
    '__setPh(""),__setPht(""),b(!0)},vs=ee=>{');

// (4) Editing an item loads both.
rep('__setPh(typeof ee.photo=="string"?ee.photo:""),b(!0)},',
    '__setPh(typeof ee.photo=="string"?ee.photo:""),__setPht(typeof ee.photoThumb=="string"?ee.photoThumb:""),b(!0)},');

// (5) The compressor: one canvas helper, called twice (900 px full, 300 px thumbnail).
rep('let enc=(im,w,ht)=>{try{let mx=600,sc=Math.min(1,mx/Math.max(w||1,ht||1)),cw=Math.max(1,Math.round((w||1)*sc)),ch=Math.max(1,Math.round((ht||1)*sc)),cv=document.createElement("canvas");cv.width=cw;cv.height=ch;let cx=cv.getContext("2d");if(!cx){x("Could not process that photo.");return}cx.fillStyle="#fff";cx.fillRect(0,0,cw,ch);cx.drawImage(im,0,0,cw,ch);let q=.72,du=cv.toDataURL("image/jpeg",q),g=0;while(du.length>100000&&q>.4&&g<8){q-=.06;du=cv.toDataURL("image/jpeg",q);g+=1}__setPh(du),x("Photo added ("+Math.round(du.length*3/4/1024)+" KB)")}catch(err){x("Could not process that photo.")}}',
    'let one=(im,w,ht,mx,st,cap)=>{let sc=Math.min(1,mx/Math.max(w||1,ht||1)),cw=Math.max(1,Math.round((w||1)*sc)),ch=Math.max(1,Math.round((ht||1)*sc)),cv=document.createElement("canvas");cv.width=cw;cv.height=ch;let cx=cv.getContext("2d");if(!cx)return null;cx.fillStyle="#fff";cx.fillRect(0,0,cw,ch);cx.drawImage(im,0,0,cw,ch);let q=st,du=cv.toDataURL("image/jpeg",q),g=0;while(du.length*3/4>cap&&q>.38&&g<12){q-=.06;du=cv.toDataURL("image/jpeg",q);g+=1}return{du:du,kb:Math.round(du.length*3/4/1024)}},'+
    'enc=(im,w,ht)=>{try{let F=one(im,w,ht,900,.86,160000),T=one(im,w,ht,300,.8,40000);if(!F||!T){x("Could not process that photo.");return}__setPh(F.du),__setPht(T.du),x("Photo added ("+F.kb+" KB, thumbnail "+T.kb+" KB)")}catch(err){x("Could not process that photo.")}}');

// (6) Save paths carry both fields.
rep('isService:Ae,photo:__ph||void 0,updatedAt:ei}:cn)',
    'isService:Ae,photo:__ph||void 0,photoThumb:__pht||void 0,updatedAt:ei}:cn)');
rep('photo:__ph||ro.photo,updatedAt:ei}',
    'photo:__ph||ro.photo,photoThumb:__pht||ro.photoThumb,updatedAt:ei}');
rep('isService:Ae,photo:__ph||void 0,createdAt:ei',
    'isService:Ae,photo:__ph||void 0,photoThumb:__pht||void 0,createdAt:ei');

// (7) The synced item document carries both fields.
rep('photo:typeof t.photo=="string"?t.photo:""',
    'photo:typeof t.photo=="string"?t.photo:"",photoThumb:typeof t.photoThumb=="string"?t.photoThumb:""');

// (8) The tile previews the small thumbnail.
rep('__ph?(0,V.jsxs)("div",{style:{position:"relative",width:74,height:74,flex:"none"},children:[',
    '(__ph||__pht)?(0,V.jsxs)("div",{style:{position:"relative",width:74,height:74,flex:"none"},children:[');
rep('src:__ph,alt:"Item photo"',
    'src:__pht||__ph,alt:"Item photo"');

// (9) Removing the photo clears both.
rep('onClick:()=>__setPh(""),style:{position:"absolute",right:-7,top:-7',
    'onClick:()=>{__setPh(""),__setPht("")},style:{position:"absolute",right:-7,top:-7');

fs.writeFileSync(out,h);
console.log('v31 patch applied: 900px photo + 300px thumbnail saved with the item.');
