// v106: no shop owner email is written into the code. The default shop's owner is
// read at runtime from Firestore (shopConfig/main.ownerEmail, then the shop's own
// owner record) and matched against the verified Firebase Auth email.
const fs=require('fs');const [,,inp,out]=process.argv;let h=fs.readFileSync(inp,'utf8');
function rep(a,b){if(h.split(a).length!==2)throw Error('Bad anchor '+a.slice(0,90));h=h.replace(a,()=>b)}
function repAll(a,b,n){if(h.split(a).length-1!==n)throw Error('Bad anchor count '+a.slice(0,60));h=h.split(a).join(b)}
function opt(a,b){if(h.split(a).length===2)h=h.replace(a,()=>b);else if(h.split(b).length!==2)throw Error('Bad optional anchor '+a.slice(0,90))}

// 1) The default shop owner is resolved from the server, never from a literal.
const RUNTIME_HEAD=`var f4=1,LEG="",jr=window.__ANSHOP||"",__anDefOwner=(function(){try{return Mr(localStorage.getItem('noor_def_owner_v1')||'')}catch(e){return""}})(),__anResolveDef=(function(){
  let busy=null;
  function remember(oe){
    if(!oe)return "";
    LEG=oe;try{localStorage.setItem('noor_def_owner_v1',oe)}catch(e){}
    if(!jr)jr=oe;
    try{if(PN&&PN.users&&PN.users[0]&&!PN.users[0].email)PN.users[0].email=oe}catch(e){}
    return LEG;
  }
  return function(force){
    if(!force&&LEG)return Promise.resolve(LEG);
    if(busy)return busy;
    busy=(async function(){
      try{
        if(navigator.onLine!==false){
          try{const d=await Xee(ah(gI(),'shopConfig','main'));if(d&&d.exists()){const oe=remember(Mr((d.data()||{}).ownerEmail));if(oe)return oe}}catch(e){}
          try{const d=await Xee(ah(gI(),'users','usr_owner'));if(d&&d.exists()){const o=d.data()||{};if(String(o.role||'')==='owner'){const oe=remember(Mr(o.email));if(oe)return oe}}}catch(e){}
        }
      }catch(e){}
      LEG=LEG||__anDefOwner;
      if(!jr)jr=LEG;
      return LEG;
    })();
    busy.then(function(){busy=null},function(){busy=null});
    return busy;
  };
})(),`;
const headRe=/var f4=1,LEG="[^"]*",jr=window\.__ANSHOP\|\|LEG,/;
if(headRe.test(h)){h=h.replace(headRe,()=>RUNTIME_HEAD)}else if(h.split(RUNTIME_HEAD).length!==2){throw Error('owner prelude not found')}

// 2) The gate asks the server who the default shop's owner is before it answers.
rep('async function confirm(t){\n    const email=Mr(t&&t.email); if(!email||t.emailVerified!==true||!t.uid)return false;\n    ',
    'async function confirm(t){\n    const email=Mr(t&&t.email); if(!email||t.emailVerified!==true||!t.uid)return false;\n    try{await __anResolveDef()}catch(e){}\n    ');

// 3) Collection names follow the shop that is actually open, and the default shop
//    is the one whose owner came back from the server.
rep(`__ns=c=>{const u=oh().auth.currentUser, legacy=!!(u&&u.emailVerified===true&&Mr(u.email)===Mr(LEG));
    const owner=legacy?LEG:jr;
    let b=c==="members"||owner===LEG?c:c+"__"+window.__anSK(owner);
    if(c!=="members"&&c!=="users"&&c!=="test"&&!(legacy&&jr!==LEG))b+=(window.__ANCO&&window.__ANCO.sfx)||"";
    return b}`,
`__ns=c=>{const u=oh().auth.currentUser, def=Mr(LEG), legacy=!!(u&&u.emailVerified===true&&Mr(u.email)&&Mr(u.email)===def);
    const owner=legacy?def:(Mr(jr)||def);
    let b=(c==="members"||!owner||owner===def)?c:c+"__"+window.__anSK(owner);
    if(c!=="members"&&c!=="users"&&c!=="test"&&!(legacy&&Mr(jr)!==def))b+=(window.__ANCO&&window.__ANCO.sfx)||"";
    return b}`);

// 4) A separate shop's own Firebase config is only used when a different shop is open.
rep('if(jr!==LEG){','if(Mr(jr)!==Mr(LEG)){');

// 5) Login: resolve the shop owner first, then use it for the owner and shop checks.
rep('if(r===LEG&&jr!==LEG&&t.emailVerified===true){\n  ','await __anResolveDef();\nif(r===Mr(LEG)&&Mr(jr)!==Mr(LEG)&&t.emailVerified===true){\n  ');
rep('if(r===jr&&r!==LEG&&t.emailVerified&&navigator.onLine)','if(r===Mr(jr)&&r!==Mr(LEG)&&t.emailVerified&&navigator.onLine)');
rep('return await window.__anSwitch(Mr(__mem.ownerEmail)===LEG?"":Mr(__mem.ownerEmail))',
    'return await window.__anSwitch(Mr(__mem.ownerEmail)===(Mr(LEG)||jr)?"":Mr(__mem.ownerEmail))');

// 6) The "use my own Firebase" panel recognises the default shop by the resolved owner.
if(/var OWN='[^']*';\nfunction mine\(\)\{return \(window\.__ANSHOP\|\|''\)!==''&&window\.__ANSHOP!==OWN\}/.test(h)){h=h.replace(/var OWN='[^']*';\nfunction mine\(\)\{return \(window\.__ANSHOP\|\|''\)!==''&&window\.__ANSHOP!==OWN\}/,()=>`var OWN='';
try{OWN=String(localStorage.getItem('noor_def_owner_v1')||'').toLowerCase()}catch(e){}
function mine(){var s=String(window.__ANSHOP||'').toLowerCase();return s!==''&&(!OWN||s!==OWN)}`)}

// 7) With no literal, "the open shop" can be empty until the server answers. An empty
//    value must never equal an empty email on a user record, so shop comparisons go
//    through one helper that requires both sides to be real.
rep('function Mr(t){return String(t||"").trim().toLowerCase()}',
    'function Mr(t){return String(t||"").trim().toLowerCase()}function __anSameShop(e){const v=Mr(e);return !!v&&!!jr&&v===Mr(jr)}');
rep('function Iw(t){return t?t.role==="owner"||Mr(t.email)===jr?{...ji}:{...gu,...t.permissions||{}}:{...gu}}',
    'function Iw(t){return t?t.role==="owner"||__anSameShop(t.email)?{...ji}:{...gu,...t.permissions||{}}:{...gu}}');
rep('f=c.role==="owner"||d===jr','f=c.role==="owner"||__anSameShop(d)');
rep('me=nr.role==="owner"||Mr(nr.email)===jr','me=nr.role==="owner"||__anSameShop(nr.email)');
rep('if(U===jr||M.isOwner)','if(__anSameShop(U)||M.isOwner)');
rep('Ht=be===jr;','Ht=__anSameShop(be);');
rep('if(r===jr)return t.emailVerified?','if(__anSameShop(r))return t.emailVerified?');
rep('let __mem=null;if(r!==jr&&navigator.onLine){','let __mem=null;if(!__anSameShop(r)&&navigator.onLine){');
rep('if(__mem.enabled!==!1&&__mem.ownerEmail&&Mr(__mem.ownerEmail)!==jr)','if(__mem.enabled!==!1&&__mem.ownerEmail&&!__anSameShop(__mem.ownerEmail))');
rep('n=s=>r([jr,','n=s=>r([...(jr?[jr]:[]),');
rep('C!==jr&&E&&c("members"','!__anSameShop(C)&&jr&&E&&c("members"');
rep('if(vt===jr||t.settings.users.some(Nt=>Mr(Nt.email)===vt))','if(__anSameShop(vt)||t.settings.users.some(Nt=>Mr(Nt.email)===vt))');
rep('vt.id!==_e||Mr(vt.email)===jr?vt:','vt.id!==_e||__anSameShop(vt.email)?vt:');
rep('ut.id!==_e||Mr(ut.email)===jr?ut:','ut.id!==_e||__anSameShop(ut.email)?ut:');
rep('vt.id!==_e||vt.role==="owner"||Mr(vt.email)===jr','vt.id!==_e||vt.role==="owner"||__anSameShop(vt.email)');
rep('if(Mr(ut.email)===jr)','if(__anSameShop(ut.email))');
rep('vt=ut===jr,','vt=__anSameShop(ut),');
repAll('ownerEmail:jr,','ownerEmail:jr||Mr(LEG),',14);

fs.writeFileSync(out,h);
console.log('page built.');
