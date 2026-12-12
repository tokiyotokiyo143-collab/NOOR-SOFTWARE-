// v25 patch (on the v24 page): one user-approved change only, nothing else bundled.
// The own-Firebase setup panel now shows a SAFER Firestore rule: only the owner's own
// Only the owner email can read/write their project (was: any signed-in user). Instruction text only -
// no app logic, data, theme or feature changes. The default shop is untouched.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b){const n=h.split(a).length-1;if(n!==1)throw new Error('anchor x'+n+': '+a.slice(0,60));h=h.replace(a,b);}

// 1) Intro line of the Rules step: tell the person to put their own email address in first.
rep('In Firestore open the <b>Rules</b> tab, replace everything with this, and tap <b>Publish</b>:',
    'In Firestore open the <b>Rules</b> tab, replace everything with the text below, and tap <b>Publish</b>. IMPORTANT: in the 5th line, first change <b>you@example.com</b> to your own email address (the one you use to log into this app):');

// 2) The rule block itself: only the owner's own email can read/write their project.
rep('rules_version = \\u00272\\u0027;<br>service cloud.firestore {<br>&nbsp;&nbsp;match /{document=**} {<br>&nbsp;&nbsp;&nbsp;&nbsp;allow read, write: if request.auth != null;<br>&nbsp;&nbsp;}<br>}',
    'rules_version = \\u00272\\u0027;<br>service cloud.firestore {<br>&nbsp;&nbsp;match /{document=**} {<br>&nbsp;&nbsp;&nbsp;&nbsp;allow read, write: if request.auth != null<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&amp;&amp; request.auth.token.email in [\\u0027you@example.com\\u0027];<br>&nbsp;&nbsp;}<br>}');

fs.writeFileSync(out,h);
console.log('v25 ok', h.length);
