// v26 patch (on the v25 page): the four approved sync fixes only, nothing else bundled.
// (a) Pull-merge: never let an older cloud copy replace a newer unsynced local record.
// (b) Push guard: skip writing a local record over a NEWER cloud version (stale device
//     cannot wipe newer data); the pull brings the newer cloud version down instead.
// (c) Quota hold: after a quota/resource-exhausted error, stop auto-retrying on every
//     edit; retry on the next manual Sync tap (or after the daily reset).
// (d) Startup gate: do not push until the first cloud snapshot has arrived, so an empty
//     "already synced" baseline can never trigger a full-database rewrite.
// Theme, features and existing data untouched. No data migration.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b){const n=h.split(a).length-1;if(n!==1)throw new Error('anchor x'+n+': '+a.slice(0,60));h=h.replace(a,b);}

// (a) Merge: local record newer than the cloud copy always wins and stays pending upload.
rep('if(N&&N.updatedAt&&S.updatedAt&&N.updatedAt>S.updatedAt){let O=`${y}/${an(S.id)}`,T=f.get(O),G=_d.get(O);if(!T||T!==G){E.push(N);continue}}',
    'if(N&&N.updatedAt&&S.updatedAt&&N.updatedAt>S.updatedAt){E.push(N);continue}');

// (b) Push guard: if the last-seen cloud version is NEWER than our local copy, do not write;
//     the listener will pull the newer cloud version down.
rep('_d.get(x)!==y&&u.push({kind:"set",path:x,col:p,docId:g,payload:v})',
    '{let _p=_d.get(x),_skip=!1;if(_p&&v&&v.updatedAt){try{let _b=JSON.parse(_p);if(_b&&_b.updatedAt&&String(_b.updatedAt)>String(v.updatedAt))_skip=!0}catch(_e){}}!_skip&&_p!==y&&u.push({kind:"set",path:x,col:p,docId:g,payload:v})}');

// (c1) Auto-sync: respect the startup gate and the quota hold; set the hold on quota errors.
rep('Wt=(0,$t.useCallback)(U=>{if(!(!M?.authorized||!M.email)){if(Et.current&&window.clearTimeout(Et.current),me){let be=cte(U.settings);ie(be.length>0?be.join(" "):null)}Z(navigator.onLine?"syncing":"offline"),Et.current=window.setTimeout(()=>{VP(U,M.email,me,je).then(()=>{Z(navigator.onLine?"synced":"offline"),ve(null)}).catch(be=>{Z(navigator.onLine?"error":"offline"),ve(be instanceof Error?be.message:"Cloud sync error")})},450)}},[M,me,je])',
    'Wt=(0,$t.useCallback)(U=>{if(!(!M?.authorized||!M.email)){if(!window.__anSnapOK)return;if(window.__anQH){Z("error"),ve(window.__anQH);return}if(Et.current&&window.clearTimeout(Et.current),me){let be=cte(U.settings);ie(be.length>0?be.join(" "):null)}Z(navigator.onLine?"syncing":"offline"),Et.current=window.setTimeout(()=>{VP(U,M.email,me,je).then(()=>{Z(navigator.onLine?"synced":"offline"),ve(null)}).catch(be=>{Z(navigator.onLine?"error":"offline");let _m=be instanceof Error?be.message:"Cloud sync error";if(/quota|resource-exhausted/i.test(_m))window.__anQH=_m;ve(_m)})},450)}},[M,me,je])');

// (c2) Manual Sync button: clear the quota hold before retrying; re-set it if still exhausted.
rep('Zi=(0,$t.useCallback)(()=>{!M?.authorized||!M.email||(Z("syncing"),VP(Nt.current,M.email,me,je).then(()=>{Z("synced"),ve(null)}).catch(U=>{Z(navigator.onLine?"error":"offline"),ve(U instanceof Error?U.message:"Sync failed")}))},[M,me,je])',
    'Zi=(0,$t.useCallback)(()=>{!M?.authorized||!M.email||(window.__anQH=false,Z("syncing"),VP(Nt.current,M.email,me,je).then(()=>{Z("synced"),ve(null)}).catch(U=>{Z(navigator.onLine?"error":"offline");let _m=U instanceof Error?U.message:"Sync failed";if(/quota|resource-exhausted/i.test(_m))window.__anQH=_m;ve(_m)}))},[M,me,je])');

// (d1) Mark that the first cloud snapshot has arrived (any collection).
rep('I=pI(A,w=>{let B=[],E=new Set,S=ih(y);',
    'I=pI(A,w=>{window.__anSnapOK=!0;let B=[],E=new Set,S=ih(y);');

// (d2) Startup push runs only after the first cloud snapshot.
rep('be=window.setTimeout(()=>{VP(Nt.current,M.email,me,je).catch(()=>{})},1800)',
    'be=window.setTimeout(()=>{window.__anSnapOK&&VP(Nt.current,M.email,me,je).catch(()=>{})},1800)');

fs.writeFileSync(out,h);
console.log('v26 ok', h.length);
