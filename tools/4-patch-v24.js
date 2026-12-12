// v24 patch (on the v23 page): one user-approved change only, nothing else bundled.
// Any shop other than the default one can connect its OWN Firebase project,
// so that shop's data is stored in that person's own Google account, never in the default one.
// The default shop ALWAYS uses the built-in Firebase config - untouched.
// Adds: (A) runtime Firebase config switch (only active for non-default shops),
//       (B) a "Use my own Firebase" panel on the login screen, shown ONLY for non-default shops.
// Theme, features and existing data untouched.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b){const n=h.split(a).length-1;if(n!==1)throw new Error('anchor x'+n+': '+a.slice(0,60));h=h.replace(a,b);}

// A1) Resolve the effective Firebase config: built-in for the default shop, custom (if saved) for others.
rep('var pB=null,hI=null,LP=null;function oh(){',
    'var pB=null,hI=null,LP=null;var __anFbC=mI;try{if(jr!==LEG){var __fc=JSON.parse(localStorage.getItem(\'noor_fb_cfg_v1\')||\'null\');if(__fc&&__fc.apiKey&&__fc.projectId&&__fc.appId)__anFbC=__fc}}catch(__e){}function oh(){');

// A2) Main app init uses the effective config.
rep('||VN(mI)),hI||','||VN(__anFbC)),hI||');

// A3) Firestore database id comes from the effective config (custom projects use their default database).
rep('mI.firestoreDatabaseId)}catch{LP=Yj(pB,mI.firestoreDatabaseId)}',
    '__anFbC.firestoreDatabaseId)}catch{LP=Yj(pB,__anFbC.firestoreDatabaseId)}');

// A4) The Secondary auth app (sign-up helper) uses the effective config too.
rep('VN(mI,"Secondary")','VN(__anFbC,"Secondary")');

// B) Login-screen panel to paste the own-Firebase config. Shown ONLY when the active shop
//    is not the default one, so the default shop's login screen never changes.
const ui = `<script>/* v24: "Use my own Firebase" on the login screen (non-default shops only).
   Their shop data goes to their own Firebase project; the default shop is untouched. */
(function(){
var OWN='';
try{OWN=String(localStorage.getItem('noor_def_owner_v1')||'').toLowerCase()}catch(e){}
function mine(){var s=String(window.__ANSHOP||'').toLowerCase();return s!==''&&(!OWN||s!==OWN)}
var css='#nfb-link{display:block;width:100%;margin:10px 0 0;padding:11px;border-radius:14px;border:1px dashed #FF1F8E55;background:transparent;color:#FF1F8E;font-weight:700;font-size:12px}'
+'#nfb{position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.82);display:flex;align-items:center;justify-content:center;padding:14px}'
+'#nfb .p{width:100%;max-width:26rem;max-height:92vh;overflow:auto;background:var(--bg-card-solid,#14141a);border:1px solid #FF1F8E55;border-radius:20px;padding:18px;color:var(--text-primary,#fff);font-family:inherit;font-size:13px;line-height:1.45}'
+'#nfb h3{margin:0 0 6px;font-size:17px;font-weight:900}#nfb ol{margin:8px 0 8px 18px;padding:0}#nfb li{margin:6px 0}'
+'#nfb textarea{width:100%;box-sizing:border-box;height:110px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#1a1a1f);color:var(--text-primary,#fff);font:12px monospace;padding:10px}'
+'#nfb .e{color:#f87171;font-size:12px;margin-top:8px;min-height:14px}'
+'#nfb button{width:100%;margin-top:10px;padding:12px;border-radius:14px;border:0;font-weight:800;font-size:14px}#nfb .go{background:#FF1F8E;color:#fff}#nfb .no{background:transparent;color:var(--text-muted,#999);border:1px solid var(--border-subtle,#333)}#nfb code{background:#0008;padding:1px 5px;border-radius:6px;font-size:11px;user-select:all}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
function loginForm(){var pw=document.querySelector('input[type=password]');if(!pw)return null;return pw.closest('form')}
function ensure(){var f=loginForm(),l=document.getElementById('nfb-link');
 if(!f||!mine()){if(l)l.remove();return}
 if(!l||l.parentNode!==f.parentNode){if(l)l.remove();l=document.createElement('button');l.type='button';l.id='nfb-link';
  l.textContent=(localStorage.getItem('noor_fb_cfg_v1')?'Own Firebase connected - change or remove':'Use my own Firebase (my data stays in my Google account)');
  l.onclick=open;f.insertAdjacentElement('afterend',l)}}
function parseCfg(t){var o={};try{var j=JSON.parse(t);if(j&&typeof j==='object')o=j}catch(_){}
 if(!o.apiKey){var re=/(\\w+)\\s*:\\s*"([^"]*)"/g,m;while((m=re.exec(t)))o[m[1]]=m[2]}
 return o}
function open(){var o=document.getElementById('nfb');if(o)o.remove();o=document.createElement('div');o.id='nfb';
 var cur='';try{cur=localStorage.getItem('noor_fb_cfg_v1')||''}catch(_){}
 o.innerHTML='<div class="p"><h3>Use my own Firebase</h3>'
 +'<div>After this, your shop data (items, bills, money) is saved in YOUR Google account\\u2019s free Firebase - not in anyone else\\u2019s. One-time setup on this phone:</div>'
 +'<ol><li>Open <code>console.firebase.google.com</code> in Chrome and sign in with your Google account.</li>'
 +'<li>Tap <b>Create a project</b>, give any name (example: my-shop), and continue (Google Analytics can stay off).</li>'
 +'<li>Left menu: <b>Build &gt; Authentication</b> &gt; <b>Get started</b> &gt; choose <b>Email/Password</b> &gt; Enable &gt; Save.</li>'
 +'<li>Left menu: <b>Build &gt; Firestore Database</b> &gt; <b>Create database</b> &gt; pick a location &gt; Enable.</li>'
 +'<li>In Firestore open the <b>Rules</b> tab, replace everything with this, and tap <b>Publish</b>:<br><code>rules_version = \\u00272\\u0027;<br>service cloud.firestore {<br>&nbsp;&nbsp;match /{document=**} {<br>&nbsp;&nbsp;&nbsp;&nbsp;allow read, write: if request.auth != null;<br>&nbsp;&nbsp;}<br>}</code></li>'
 +'<li>Open <b>Project settings</b> (top-left gear icon), scroll to <b>Your apps</b>, tap the <b>&lt;/&gt;</b> web icon, register with any nickname, and copy the <b>firebaseConfig</b> box shown.</li>'
 +'<li>Paste the whole box below and tap <b>Save &amp; reload</b>.</li></ol>'
 +'<textarea id="nfb-t" placeholder=\\u0027Paste the firebaseConfig box here, e.g. { apiKey: "AIza...", projectId: "my-shop", appId: "1:..." }\\u0027></textarea>'
 +'<div class="e" id="nfb-x"></div>'
 +'<button class="go" id="nfb-go">Save &amp; reload</button>'
 +(cur?'<button class="no" id="nfb-rm">Remove my Firebase (use the shared one again)</button>':'')
 +'<button class="no" id="nfb-no">Cancel</button></div>';
 document.body.appendChild(o);
 var q=function(i){return o.querySelector('#'+i)};
 if(cur)try{q('nfb-t').value=cur}catch(_){}
 q('nfb-no').onclick=function(){o.remove()};
 if(cur)q('nfb-rm').onclick=function(){try{localStorage.removeItem('noor_fb_cfg_v1')}catch(_){}location.reload()};
 q('nfb-go').onclick=function(){var t=q('nfb-t').value.trim(),x=q('nfb-x');x.textContent='';
  var c=parseCfg(t);
  if(!c.apiKey||!c.projectId||!c.appId){x.textContent='That does not look like a firebaseConfig. Copy the whole box from Project settings and paste it here.';return}
  try{localStorage.setItem('noor_fb_cfg_v1',JSON.stringify(c))}catch(_){x.textContent='Could not save on this phone.';return}
  location.reload()}}
var pend=false;function tick(){if(pend)return;pend=true;setTimeout(function(){pend=false;try{ensure()}catch(e){}},250)}
new MutationObserver(tick).observe(document.documentElement,{childList:true,subtree:true});tick();
})();
</`+`script>`;

rep('</body>', ui + '\n</body>');

fs.writeFileSync(out,h);
console.log('v24 ok', h.length);
