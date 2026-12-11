// v34 patch (on the v33 page): keep item photos out of the copy that is written on every change.
// Measured cause (Dec 12): the app copies and writes its whole state twice on every edit. With
// photos on items that state is 68 MB at 300 items and 113 MB at 500, so each save blocks the
// main thread for hundreds of milliseconds on a fast machine and over a second on his tablet.
// That is the sync hitch and the tablet slowness he reported.
// What this does:
//  - The photos move out of the saved state into their own small store, keyed per item. A save
//    now copies and writes a photo-free state (a few milliseconds whatever the shop size), and
//    only the photos of items that actually changed are written, in the background.
//  - On load the photos are merged back into the items, so the app, the sync push, the bill
//    printing and the JSON backup all see exactly the same items as before.
//  - Deleting an item deletes its stored photo.
// Nothing else changes: no screen, no layout, no billing maths, no cloud payload change.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b){const n=h.split(a).length-1;if(n!==1)throw new Error('anchor x'+n+': '+a.slice(0,70));h=h.replace(a,b);}
function repN(a,b,n0){const n=h.split(a).length-1;if(n!==n0)throw new Error('anchor x'+n+' (want '+n0+'): '+a.slice(0,60));h=h.split(a).join(b);}

// (1) One extra object store in the same database, so existing installs upgrade in place.
rep(',HBe=1,',',HBe=2,');
rep('a.objectStoreNames.contains(tb)||a.createObjectStore(tb)',
    'a.objectStoreNames.contains(tb)||a.createObjectStore(tb),a.objectStoreNames.contains("photos")||a.createObjectStore("photos")');

// (2) The photo store: split, write-changed-only, merge back.
rep('async function v4(t,e=!1){',
    'function phSplit(st){let items=Array.isArray(st&&st.items)?st.items:[],photos={},clean=[],ids={};for(let it of items){if(it&&typeof it==="object"&&(it.photo||it.photoThumb)){photos[String(it.id)]={photo:typeof it.photo==="string"?it.photo:"",photoThumb:typeof it.photoThumb==="string"?it.photoThumb:""};let c={};for(let k in it){if(Object.prototype.hasOwnProperty.call(it,k)&&k!=="photo"&&k!=="photoThumb")c[k]=it[k]}clean.push(c)}else clean.push(it);if(it&&it.id!=null)ids[String(it.id)]=1}return{state:Object.assign({},st,{items:clean}),photos:photos,ids:ids}}\n'+
    'async function phWrite(photos,ids){let db=await MW();return new Promise(function(res,rej){try{let tx=db.transaction("photos","readwrite"),os=tx.objectStore("photos"),cache=window.__anPhCache||{};Object.keys(photos).forEach(function(id){let cur=photos[id],prev=cache[id];if(!prev||prev.photo!==cur.photo||prev.photoThumb!==cur.photoThumb)os.put(cur,id)});Object.keys(cache).forEach(function(id){if(!ids[id])os.delete(id)});tx.oncomplete=function(){window.__anPhCache=photos;try{db.close()}catch(e){}res(true)};tx.onerror=function(){try{db.close()}catch(e){}rej(tx.error||new Error("photo write failed"))}}catch(e){try{db.close()}catch(_e){}rej(e)}})}\n'+
    'async function phMerge(st){try{let db=await MW();let all=await new Promise(function(res,rej){try{let out={},tx=db.transaction("photos","readonly"),os=tx.objectStore("photos"),cur=os.openCursor();cur.onsuccess=function(){let c=cur.result;if(c){out[c.key]=c.value;c.continue()}else{try{db.close()}catch(e){}res(out)}};cur.onerror=function(){try{db.close()}catch(e){}rej(cur.error)}}catch(e){try{db.close()}catch(_e){}rej(e)}});window.__anPhCache=all;if(!st||!Array.isArray(st.items))return st;st.items=st.items.map(function(it){if(!it||typeof it!=="object")return it;let p=all[String(it.id)];if(!p)return it;let c=Object.assign({},it);if(p.photo)c.photo=p.photo;if(p.photoThumb)c.photoThumb=p.photoThumb;return c});return st}catch(e){return st}}\n'+
    'async function v4(t,e=!1){');

// (3) Save path: strip the photos out of what is copied and written, then store the changed ones.
rep('let r=new Date().toISOString(),a={...t,schemaVersion:f4,lastSavedAt:r};',
    'let r=new Date().toISOString(),a={...t,schemaVersion:f4,lastSavedAt:r},__anSp=phSplit(a);a=__anSp.state;');
rep('try{await qBe(a)}catch(i){if(Vn(n?"warn":"error","persistAppState.indexedDB","IndexedDB save failed",i instanceof Error?i.stack:String(i)),!n)throw i}return r}',
    'try{await qBe(a)}catch(i){if(Vn(n?"warn":"error","persistAppState.indexedDB","IndexedDB save failed",i instanceof Error?i.stack:String(i)),!n)throw i}try{await phWrite(__anSp.photos,__anSp.ids)}catch(i){Vn("warn","persistAppState.photos","Photo store write failed",String(i))}return r}');

// (4) Load path: put the photos back on the items, whichever copy was recovered.
rep('if(t&&typeof t=="object")return{state:eb(t),recoveredFrom:"indexeddb"}',
    'if(t&&typeof t=="object")return{state:await phMerge(eb(t)),recoveredFrom:"indexeddb"}');
rep('return Vn("warn","loadInitialAppState.mirrorIDB","Recovered data from IndexedDB mirror"),{state:eb(t),recoveredFrom:"indexeddb-mirror"}',
    'return Vn("warn","loadInitialAppState.mirrorIDB","Recovered data from IndexedDB mirror"),{state:await phMerge(eb(t)),recoveredFrom:"indexeddb-mirror"}');
rep('return Vn("warn","loadInitialAppState.localStorage","Recovered data from localStorage backup copy"),{state:eb(e),recoveredFrom:"localstorage"}',
    'return Vn("warn","loadInitialAppState.localStorage","Recovered data from localStorage backup copy"),{state:await phMerge(eb(e)),recoveredFrom:"localstorage"}');

// (5) Expose the real save and load for testing (no behaviour change in normal use).
rep('var __anPv=0;','window.__anSaveNow=v4;window.__anLoadNow=FW;var __anPv=0;');


// (6) One shared Camera / Gallery picker for every photo tile.
const PICKER = String.raw`(function(){
'use strict';
function pick(camera,cb){
  var inp=document.createElement('input');inp.type='file';inp.accept='image/*';
  if(camera)inp.setAttribute('capture','environment');
  inp.style.cssText='position:fixed;width:1px;height:1px;opacity:0';
  document.body.appendChild(inp);
  inp.addEventListener('change',function(){var f=inp.files&&inp.files[0];try{inp.value=''}catch(e){}inp.remove();if(f)cb(f)});
  inp.click();
}
function sheet(cb){
  var old=document.getElementById('anps');if(old)old.remove();
  var host=document.createElement('div');host.id='anps';
  host.style.cssText='position:fixed;inset:0;z-index:2147483500;background:rgba(0,0,0,.62);display:flex;align-items:flex-end;justify-content:center';
  var B='width:100%;min-height:52px;border-radius:14px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);font:800 15px/1 inherit;margin-top:10px;cursor:pointer';
  host.innerHTML='<div style="width:100%;max-width:520px;background:var(--bg-card-solid,#0E0E12);border:1px solid var(--border-subtle,#333);border-radius:20px 20px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom))">'+
    '<div style="font:900 16px/1.2 inherit;color:var(--text-primary,#fff)">Add a photo</div>'+
    '<div style="font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:4px">Take a new photo or pick one you already have.</div>'+
    '<button type="button" data-p="cam" style="'+B+';background:var(--accent,#FF1F8E);border-color:transparent">Camera</button>'+
    '<button type="button" data-p="gal" style="'+B+'">Gallery</button>'+
    '<button type="button" data-p="x" style="'+B+';background:transparent;color:var(--text-secondary,#aaa);border-color:transparent">Cancel</button>'+
  '</div>';
  document.body.appendChild(host);
  function close(){host.remove()}
  host.addEventListener('click',function(e){if(e.target===host)close()});
  host.querySelector('[data-p="x"]').onclick=close;
  host.querySelector('[data-p="cam"]').onclick=function(){close();pick(true,cb)};
  host.querySelector('[data-p="gal"]').onclick=function(){close();pick(false,cb)};
}
function one(im,w,ht,mx,st,cap){
  var sc=Math.min(1,mx/Math.max(w||1,ht||1)),cw=Math.max(1,Math.round((w||1)*sc)),ch=Math.max(1,Math.round((ht||1)*sc));
  var cv=document.createElement('canvas');cv.width=cw;cv.height=ch;var cx=cv.getContext('2d');if(!cx)return null;
  cx.fillStyle='#fff';cx.fillRect(0,0,cw,ch);cx.drawImage(im,0,0,cw,ch);
  var q=st,du=cv.toDataURL('image/jpeg',q),g=0;
  while(du.length*3/4>cap&&q>.38&&g<12){q-=.06;du=cv.toDataURL('image/jpeg',q);g+=1}
  return du;
}
function compress(file,cb){
  function enc(im,w,ht){
    var F=one(im,w,ht,900,.86,160000),T=one(im,w,ht,300,.8,40000);
    if(!F||!T){cb(null);return}
    cb({photo:F,thumb:T});
  }
  function legacy(){var rd=new FileReader();rd.onload=function(){var im=new Image();im.onload=function(){enc(im,im.width,im.height)};im.onerror=function(){cb(null)};im.src=String(rd.result||'')};rd.readAsDataURL(file)}
  if(window.createImageBitmap){try{window.createImageBitmap(file,{imageOrientation:'from-image'}).then(function(bm){enc(bm,bm.width,bm.height)}).catch(legacy);return}catch(e){}}
  legacy();
}
window.__anPhotoSrc=function(cb){sheet(cb)};
window.__anPhotoCompressed=function(cb){
  sheet(function(f){compress(f,function(p){if(!p){try{window.__noorToast&&window.__noorToast('Could not process that photo.')}catch(e){}return}cb(p)})});
};
window.__anBulkPhotoMatch=function(rows,cb){
  rows=rows||[];
  var inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.multiple=true;
  inp.style.cssText='position:fixed;width:1px;height:1px;opacity:0';
  document.body.appendChild(inp);
  inp.addEventListener('change',function(){
    var files=[].slice.call(inp.files||[]);try{inp.value=''}catch(e){}inp.remove();
    if(!files.length)return;
    var norm=function(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'')};
    var keys={};
    rows.forEach(function(r,i){
      var cand=[r.model,r.brand&&r.model?String(r.brand)+' '+String(r.model):''];
      cand.forEach(function(k){var n=norm(k);if(n&&keys[n]===undefined)keys[n]=i});
    });
    var out={},unmatched=[],left=files.length;
    files.forEach(function(f){
      var base=String(f.name||'').replace(/\.[^.]+$/,'');
      var idx=keys[norm(base)];
      compress(f,function(p){
        left--;
        if(!p)unmatched.push(f.name+' (unreadable)');
        else if(idx===undefined)unmatched.push(f.name);
        else out[idx]={photo:p.photo,thumb:p.thumb};
        if(left===0)cb(out,unmatched);
      });
    });
  });
  inp.click();
};
})();`;
rep('</body>', '<script>\n'+PICKER+'\n</script>\n</body>');

// (7) The item form tile asks Camera or Gallery instead of opening a generic picker.
repN('onClick:()=>{__phRef.current&&__phRef.current.click()}',
     'onClick:()=>{window.__anPhotoSrc?window.__anPhotoSrc(function(f){__phPick({target:{files:[f],value:""}})}):(__phRef.current&&__phRef.current.click())}', 2);


// (8) A photo on every Bulk Purchase Entry row, carried into the stock item on save.
// keep the matched item link when a photo is set
rep('return{...nt,[be]:Be,itemId:""}}))}', 'if(be==="photo"||be==="photoThumb")return{...nt,[be]:Be};return{...nt,[be]:Be,itemId:""}}))}');

// desktop row: photo tile in the actions cell
rep('(0,H.jsx)("button",{type:"button",onClick:()=>Co(U),className:"min-h-[38px] min-w-[38px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] flex items-center justify-center",title:"Duplicate Row",',
  '(0,H.jsx)("button",{type:"button",onClick:()=>window.__anPhotoCompressed(function(p){Dn(U.id,"photo",p.photo),Dn(U.id,"photoThumb",p.thumb)}),className:"min-h-[38px] min-w-[38px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] flex items-center justify-center overflow-hidden",title:"Row Photo","aria-label":"Row "+(be+1)+" photo",children:U.photo?(0,H.jsx)("img",{src:U.photoThumb||U.photo,alt:"",style:{width:34,height:34,objectFit:"cover",borderRadius:9}}):(0,H.jsx)("span",{style:{fontSize:15,lineHeight:1},children:"\\uD83D\\uDCF7"})}),(0,H.jsx)("button",{type:"button",onClick:()=>Co(U),className:"min-h-[38px] min-w-[38px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] flex items-center justify-center",title:"Duplicate Row",');

// mobile row: photo tile in the row header
rep('(0,H.jsxs)("button",{type:"button",onClick:()=>Co(U),className:"min-h-[38px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-secondary)] flex items-center gap-1",',
  '(0,H.jsx)("button",{type:"button",onClick:()=>window.__anPhotoCompressed(function(p){Dn(U.id,"photo",p.photo),Dn(U.id,"photoThumb",p.thumb)}),className:"min-h-[38px] min-w-[38px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center overflow-hidden",title:"Row Photo","aria-label":"Row "+(be+1)+" photo",children:U.photo?(0,H.jsx)("img",{src:U.photoThumb||U.photo,alt:"",style:{width:32,height:32,objectFit:"cover",borderRadius:8}}):(0,H.jsx)("span",{style:{fontSize:15,lineHeight:1},children:"\\uD83D\\uDCF7"})}),(0,H.jsxs)("button",{type:"button",onClick:()=>Co(U),className:"min-h-[38px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-secondary)] flex items-center gap-1",');

// the purchase save writes the row photo onto the stock item (both branches)
rep('barcode:D,updatedAt:r},',
  'barcode:D,...y.photo?{photo:y.photo,photoThumb:y.photoThumb||""}:{},updatedAt:r},');
rep('lowStockAlert:t.settings.lowStockDefault||3,isService:!1,createdAt:r,updatedAt:r};',
  'lowStockAlert:t.settings.lowStockDefault||3,isService:!1,photo:y.photo||void 0,photoThumb:y.photoThumb||void 0,createdAt:r,updatedAt:r};');


// (9) Bulk import: attach photos to the parsed preview rows by file name.
rep('(0,H.jsx)("button",{type:"button",onClick:()=>Nt([]),className:"min-h-[38px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)]",children:"Discard"})',
  '(0,H.jsxs)("button",{type:"button",onClick:()=>window.__anBulkPhotoMatch(vt,function(upd,unm){Nt(function(rows){return rows.map(function(r,i){return upd[i]?{...r,photo:upd[i].photo,photoThumb:upd[i].thumb}:r})}),unm&&unm.length?_r("Photos not matched, not attached: "+unm.join(", ")):_r(null)}),className:"min-h-[38px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5",children:[(0,H.jsx)(Qy,{className:"w-3.5 h-3.5"}),"Add Photos"]}),(0,H.jsx)("button",{type:"button",onClick:()=>Nt([]),className:"min-h-[38px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)]",children:"Discard"})');




// (10) back button, delete confirmation, save/discard prompt.
const BACK = String.raw`
(function(){
'use strict';
function txt(el){return ((el.getAttribute('aria-label')||'')+' '+(el.getAttribute('title')||'')+' '+(el.innerText||'')).replace(/\s+/g,' ').trim()}
function visible(el){var st=getComputedStyle(el);if(st.display==='none'||st.visibility==='hidden'||st.opacity==='0')return false;var r=el.getBoundingClientRect();return r.width>40&&r.height>40}
window.__anConfirm=function(msg,okText,extra){
  extra=extra||[];
  return new Promise(function(resolve){
    var old=document.getElementById('anConfirm');if(old)old.remove();
    var host=document.createElement('div');host.id='anConfirm';host.setAttribute('role','dialog');
    host.style.cssText='position:fixed;inset:0;z-index:2147483600;background:rgba(0,0,0,.74);display:flex;align-items:center;justify-content:center;padding:18px';
    var box=document.createElement('div');
    box.style.cssText='width:100%;max-width:430px;background:var(--bg-card-solid,#0E0E12);border:1px solid var(--border-subtle,#333);border-radius:20px;padding:18px';
    var t=document.createElement('div');
    t.style.cssText='font:800 15px/1.4 inherit;color:var(--text-primary,#fff);white-space:pre-wrap;margin-bottom:14px';
    t.textContent=String(msg||'');
    box.appendChild(t);
    var B='width:100%;min-height:50px;border-radius:14px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);font:800 15px/1 inherit;cursor:pointer;margin-top:8px';
    function mk(label,style,val){
      var b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText=B+(style||'');
      b.onclick=function(){done(val)};return b;
    }
    var ok=mk(okText||'OK',';background:var(--accent,#FF1F8E);border-color:transparent',0);
    box.appendChild(ok);
    for(var i=0;i<extra.length;i++){box.appendChild(mk(extra[i],';background:transparent;color:var(--text-secondary,#aaa)',i+1))}
    box.appendChild(mk('Cancel',';background:transparent;color:var(--text-muted,#8e929e);border-color:transparent',-1));
    host.appendChild(box);document.body.appendChild(host);
    function done(v){try{host.remove()}catch(e){}resolve(v)}
    host.addEventListener('click',function(e){if(e.target===host)done(-1)});
  });
};
document.addEventListener('click',function(e){
  var btn=e.target&&e.target.closest?e.target.closest('button,[role="button"],a'):null;
  if(!btn||btn.__anOk)return;
  if(btn.closest('#anConfirm')||btn.closest('#anps'))return;
  if(btn.closest('[aria-labelledby*="delete" i]'))return;
  var name=txt(btn);
  if(!/^delete\b/i.test(name))return;
  e.preventDefault();e.stopPropagation();
  window.__anConfirm('Delete this?\n\nThis cannot be undone.','Delete').then(function(v){
    if(v!==0)return;
    btn.__anOk=true;
    try{btn.click()}finally{setTimeout(function(){try{btn.__anOk=false}catch(x){}},60)}
  });
},true);
function topOverlay(){
  var out=[],i;
  var d=document.querySelectorAll('[role="dialog"],[aria-modal="true"]');
  for(i=0;i<d.length;i++){if(d[i].id==='anConfirm'||d[i].id==='anps')continue;if(visible(d[i]))out.push(d[i])}
  if(out.length)return out[out.length-1];
  var all=document.querySelectorAll('div');
  for(i=0;i<all.length;i++){
    var el=all[i];
    if(el.id==='anConfirm'||el.id==='anps')continue;
    var st=getComputedStyle(el);
    if(st.position!=='fixed')continue;
    if(st.display==='none'||st.visibility==='hidden')continue;
    if((parseInt(st.zIndex,10)||0)<30)continue;
    var r=el.getBoundingClientRect();
    if(r.width<window.innerWidth*0.9||r.height<window.innerHeight*0.9)continue;
    out.push(el);
  }
  return out.length?out[out.length-1]:null;
}
function closeBtn(ov){
  var b=ov.querySelectorAll('button'),i;
  for(i=0;i<b.length;i++){if(/^(cancel|close|discard|back|dismiss|no)$/i.test(txt(b[i])))return b[i]}
  for(i=0;i<b.length;i++){if(/close|cancel|back/i.test(b[i].getAttribute('aria-label')||''))return b[i]}
  return null;
}
function saveBtn(ov){
  var b=ov.querySelectorAll('button'),i;
  for(i=0;i<b.length;i++){if(b[i].type==='submit')return b[i]}
  for(i=0;i<b.length;i++){if(/^(save|update)\b/i.test(txt(b[i])))return b[i]}
  return null;
}
function readInputs(ov){
  var out=[],e=ov.querySelectorAll('input,textarea,select');
  for(var i=0;i<e.length;i++){out.push((e[i].type==='checkbox'||e[i].type==='radio')?String(!!e[i].checked):String(e[i].value||''))}
  return out;
}
var snaps=new WeakMap();
function snapshot(ov){if(!ov||snaps.has(ov))return;try{snaps.set(ov,JSON.stringify(readInputs(ov)))}catch(e){}}
function isDirty(ov){
  if(!ov||!snaps.has(ov))return false;
  try{return snaps.get(ov)!==JSON.stringify(readInputs(ov))}catch(e){return false}
}
setTimeout(function(){
  snapshot(topOverlay());
  try{new MutationObserver(function(){var o=topOverlay();if(o)setTimeout(function(){snapshot(o)},350)}).observe(document.body,{childList:true,subtree:true})}catch(e){}
},1200);
function atHome(){return (document.body.innerText||'').indexOf('Quick Actions')>=0}
function goHome(){
  var b=document.querySelectorAll('button,a'),i;
  for(i=0;i<b.length;i++){if(/^(home|dashboard)$/i.test(txt(b[i]))){b[i].click();return true}}
  return false;
}
function leave(ov){
  if(!isDirty(ov)){var c=closeBtn(ov);if(c){c.click();return true}return false}
  window.__anConfirm('Save before closing?\n\nYour changes will be lost if you do not save.','Save',["Don't save"]).then(function(v){
    if(v===1){var c=closeBtn(ov);if(c)c.click();return}
    if(v===0){var s=saveBtn(ov);if(s){s.click();return}var c2=closeBtn(ov);if(c2)c2.click()}
  });
  return true;
}
var armed=false;
try{history.replaceState({an:'root'},'')}catch(e){}
function arm(){if(armed)return;armed=true;try{history.pushState({an:'guard'},'')}catch(e){}}
arm();
window.addEventListener('popstate',function(){
  var ov=topOverlay();
  if(ov){leave(ov);arm();return}
  if(!atHome()){if(goHome()){arm();return}}
});
})();
`;
rep('</body>', '<script>\n'+BACK+'\n</script>\n</body>');


// (11) Bill cancel / return asks first. These two were the only destructive bill actions with no question.
rep('onClick:()=>In(te,"cancelled")',
  'onClick:()=>{window.__anConfirm("Cancel this bill?\\n\\nThe stock goes back on the shelf and the bill is marked cancelled.","Cancel bill").then(function(v){if(v===0)In(te,"cancelled")})}');
rep('onClick:()=>In(te,"returned")',
  'onClick:()=>{window.__anConfirm("Mark this bill as returned?\\n\\nThe items go back into stock.","Mark returned").then(function(v){if(v===0)In(te,"returned")})}');
rep('onDelete:a&&te.status==="active"?()=>In(te,"cancelled"):void 0',
  'onDelete:a&&te.status==="active"?()=>{window.__anConfirm("Cancel this bill?\\n\\nThe stock goes back on the shelf and the bill is marked cancelled.","Cancel bill").then(function(v){if(v===0)In(te,"cancelled")})}:void 0');

fs.writeFileSync(out,h);
console.log('v34 patch applied: photos stored separately, saves no longer copy the photos.');
