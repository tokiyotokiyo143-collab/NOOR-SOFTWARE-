// v126: move the app to the shop's own Firebase project.
// The shop now lives in project annoor-mobile-service-point (Firestore database "(default)"),
// under the neutral shop id annoor-mobile-service-point. Nothing else changes.
const fs=require('fs');const [,,inp,out]=process.argv;let h=fs.readFileSync(inp,'utf8');
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}
function repAll(a,b,n){const c=h.split(a).length-1;if(c!==n)throw Error('Bad anchor count '+c+' (want '+n+') for '+a.slice(0,90));h=h.split(a).join(b)}

const OLD_P='hale-thought-sk4jk';
const OLD_DB='ai-studio-annoormobileserv-79e2d0fb-f5a5-466e-ba26-e8e1b8bb698a';
const NEW_P='annoor-mobile-service-point';
const NEW_DB='(default)';

// ---- 1. the Firebase config the page initialises the SDK with ----
rep(`projectId:"${OLD_P}",appId:"1:749103154741:web:21e69547e916034679937c",apiKey:"AIzaSyC7EqZZ9_Qi-eSOov24va3VNHEWYXtoagI",authDomain:"${OLD_P}.firebaseapp.com",firestoreDatabaseId:"${OLD_DB}",storageBucket:"${OLD_P}.firebasestorage.app",messagingSenderId:"749103154741"`,
`projectId:"${NEW_P}",appId:"1:45930637498:web:675c6afa51a8b645243a83",apiKey:"AIzaSyBdIJgTxDSOC8sw6Nceq0TULKRWBsR8c7Y",authDomain:"${NEW_P}.firebaseapp.com",firestoreDatabaseId:"${NEW_DB}",storageBucket:"${NEW_P}.firebasestorage.app",messagingSenderId:"45930637498"`);

// ---- 2. the two game/plays blocks that talk to Firestore over REST ----
repAll(`var FB_P='${OLD_P}';\nvar FB_DB='${OLD_DB}';`,`var FB_P='${NEW_P}';\nvar FB_DB='${NEW_DB}';`,2);

// ---- 3. the two website-orders blocks that talk to Firestore over REST ----
repAll(`var P='${OLD_P}';\nvar DB='${OLD_DB}';`,`var P='${NEW_P}';\nvar DB='${NEW_DB}';`,2);

// ---- 4. the shop id: no longer derived from the signed-in email ----
rep(`var shop=keyOf(u.email);`,`var shop='${NEW_P}';`);
rep(`var shop=keyOf(fb.auth.currentUser.email);`,`var shop='${NEW_P}';`);
rep(`shopKey=keyOf(u.email);`,`shopKey='${NEW_P}';`);

fs.writeFileSync(out,h);
console.log('page built.');
