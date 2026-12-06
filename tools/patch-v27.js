// v27 patch (on the v26 page): changed-only sync + honest sync status. Approved scope only.
// (a) Changed-only push: the old "is this doc already in the cloud?" check compared two
//     JSON strings built in different key orders (cloud sends fields alphabetically, the
//     app writes them in its own order), so it NEVER matched and every sync rewrote the
//     whole shop (~80+ writes per tap, ~10-16K/day), exhausting the free daily quota.
//     Now both sides are compared through one canonical (key-sorted) form, so only docs
//     that actually changed are written. This also keeps existing data intact: a doc whose
//     content did not change is simply not rewritten.
// (b) Honest status: the app writes through Firestore's on-device cache, so commit()
//     resolves when the write is saved on the device, not when it reaches the cloud, and
//     background upload failures (quota, offline) were never shown - the badge always said
//     "Cloud Synced". Now the listeners watch each collection's hasPendingWrites flag; if
//     anything is still waiting to reach the cloud, the badge says "Not in Cloud Yet"
//     (amber) with an explanatory line, and flips to "Cloud Synced" only when the cloud
//     has actually acknowledged everything.
// Theme, features and existing data untouched. No data migration. No other behavior change.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b){const n=h.split(a).length-1;if(n!==1)throw new Error('anchor x'+n+': '+a.slice(0,60));h=h.replace(a,b);}

// (a0) Helpers: canonical key-sorted stringify, pending-write flags, any-pending check.
rep('window.__noorToast=function(msg){',
    'window.__anCanon=function c(v){if(Array.isArray(v))return"["+v.map(c).join(",")+"]";if(v&&typeof v==="object"){var p=Object.getPrototypeOf(v);if(p!==Object.prototype&&p!==null)return JSON.stringify(v);var ks=Object.keys(v).sort(),o=[];for(var i=0;i<ks.length;i++){var k=ks[i];o.push(JSON.stringify(k)+":"+c(v[k]))}return"{"+o.join(",")+"}"}return JSON.stringify(v)};\n'+
    'window.__anPW={};\n'+
    'window.__anAnyP=function(){try{return Object.keys(window.__anPW).some(function(k){return window.__anPW[k]})}catch(e){return false}};\n'+
    'window.__anPWT=null;\n'+
    'window.__noorToast=function(msg){');

// (a1) Push side: compare the canonical form of the exact (stripped) payload being written.
rep('y=JSON.stringify(v);',
    'y=window.__anCanon(window.__noorStrip(v));');

// (a2) After a successful commit, remember the baseline in the same canonical form.
rep('_d.set(g.path,JSON.stringify(g.payload))',
    '_d.set(g.path,window.__anCanon(window.__noorStrip(g.payload)))');

// (a3) Collection snapshot baseline in canonical form (cloud doc minus server timestamps).
rep('_d.set(R,JSON.stringify(D))',
    '_d.set(R,window.__anCanon(D))');

// (a4) shopConfig listener baseline in canonical form.
rep('_d.set("shopConfig/main",JSON.stringify(B))',
    '_d.set("shopConfig/main",window.__anCanon(B))');

// (a5) ownerCosts listener baseline in canonical form.
rep('_d.set("ownerCosts/main",JSON.stringify(w))',
    '_d.set("ownerCosts/main",window.__anCanon(w))');

// (b1) Collection listeners: receive metadata events and record pending-write state.
rep('I=pI(A,w=>{window.__anSnapOK=!0;',
    'I=pI(A,{includeMetadataChanges:!0},w=>{window.__anSnapOK=!0;window.__anPW[y]=!!(w.metadata&&w.metadata.hasPendingWrites);window.__anPWT&&window.__anPWT();');

// (b2) shopConfig listener: same pending tracking.
rep('c.push(pI(g,y=>{if(m("shopConfig/main",y.metadata.fromCache),!y.exists())return;',
    'c.push(pI(g,{includeMetadataChanges:!0},y=>{window.__anPW["shopConfig/main"]=!!(y.metadata&&y.metadata.hasPendingWrites);window.__anPWT&&window.__anPWT();if(m("shopConfig/main",y.metadata.fromCache),!y.exists())return;');

// (b3) ownerCosts listener: same pending tracking.
rep('c.push(pI(y,b=>{if(m("ownerCosts/main",b.metadata.fromCache),!b.exists())return;',
    'c.push(pI(y,{includeMetadataChanges:!0},b=>{window.__anPW["ownerCosts/main"]=!!(b.metadata&&b.metadata.hasPendingWrites);window.__anPWT&&window.__anPWT();if(m("ownerCosts/main",b.metadata.fromCache),!b.exists())return;');

// (b4) Auto-sync: after the push, show "Not in Cloud Yet" if anything is still pending.
rep('.then(()=>{Z(navigator.onLine?"synced":"offline"),ve(null)})',
    '.then(()=>{if(!navigator.onLine){Z("offline")}else if(window.__anAnyP&&window.__anAnyP()){Z("pending"),ve("Saved on this device. Not in cloud yet - it will keep trying automatically.")}else{Z("synced"),ve(null)}})');

// (b5) Manual Sync button: same honest result.
rep('VP(Nt.current,M.email,me,je).then(()=>{Z("synced"),ve(null)})',
    'VP(Nt.current,M.email,me,je).then(()=>{if(!navigator.onLine){Z("offline")}else if(window.__anAnyP&&window.__anAnyP()){Z("pending"),ve("Saved on this device. Not in cloud yet - it will keep trying automatically.")}else{Z("synced"),ve(null)}})');

// (b6) When the cloud acknowledges the pending writes, flip the badge back to synced.
rep('let Zi=(0,$t.useCallback)(()=>{',
    'window.__anPWT=()=>{if(!window.__anAnyP||!window.__anAnyP()){Z(s2=>s2==="pending"?"synced":s2),ve(m2=>m2&&m2.indexOf("Not in cloud yet")>=0?null:m2)}};let Zi=(0,$t.useCallback)(()=>{');

// (b7) Badge styles: pending gets the amber treatment (same as offline, no theme change).
rep('shrink-0 ${n==="synced"?"bg-emerald-500/15 text-emerald-400":n==="offline"?"bg-amber-500/15 text-amber-400"',
    'shrink-0 ${n==="synced"?"bg-emerald-500/15 text-emerald-400":n==="offline"||n==="pending"?"bg-amber-500/15 text-amber-400"');
rep('uppercase ${n==="synced"?"bg-emerald-500/15 text-emerald-400":n==="syncing"?"bg-sky-500/15 text-sky-400":n==="offline"?"bg-amber-500/15 text-amber-400"',
    'uppercase ${n==="synced"?"bg-emerald-500/15 text-emerald-400":n==="syncing"?"bg-sky-500/15 text-sky-400":n==="offline"||n==="pending"?"bg-amber-500/15 text-amber-400"');

// (b8) Badge label for pending.
rep('children:n==="synced"?"Cloud Synced":n==="syncing"?"Syncing...":n==="offline"?"Offline Queue Active":n==="error"?"Sync Attention":"Local Ready"',
    'children:n==="synced"?"Cloud Synced":n==="syncing"?"Syncing...":n==="offline"?"Offline Queue Active":n==="pending"?"Not in Cloud Yet":n==="error"?"Sync Attention":"Local Ready"');

fs.writeFileSync(out,h);
console.log('v27 patch applied OK');
