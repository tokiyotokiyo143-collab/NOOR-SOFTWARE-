// v33 patch (on the v32 page): the app opens on Home. Approved scope only.
// His report (Dec 12): opening Noor Software lands inside Search instead of Home, and the screen
// jumps about before settling.
// Cause: the current screen was saved to the phone (localStorage key activeTab) and restored on
// every launch, so the app reopened wherever he last was - Search, if that is where he left it.
// The first render also painted that saved screen and then the permission check pushed him to
// Home, which is the jumping he saw.
// Fix: the screen is no longer remembered across launches; the app always starts on Home.
// Tapping around inside the app works exactly as before. Nothing else changes.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b){const n=h.split(a).length-1;if(n!==1)throw new Error('anchor x'+n+': '+a.slice(0,60));h=h.replace(a,b);}

rep('[pe,At]=Ct("activeTab","dashboard")','[pe,At]=(0,$t.useState)("dashboard")');

fs.writeFileSync(out,h);
console.log('v33 patch applied: app always opens on Home.');
