// v12 patch: applied on the v11 page. Cross-device app PIN lock (owner sets it, every phone enforces it).
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b,n=1){const c=h.split(a).length-1;if(c!==n)throw new Error('anchor count '+c+' (want '+n+'): '+a.slice(0,90));h=h.split(a).join(b);}
// settings defaults + sanitizer
rep('pinEnabled:!1,pinCode:"",activeUserId','pinEnabled:!1,pinCode:"",lockSync:!1,lockSalt:"",lockHash:"",activeUserId');
rep(String.raw`s.pinCode=typeof s.pinCode=="string"?s.pinCode.replace(/\D/g,"").slice(0,6):"",`,String.raw`s.pinCode=typeof s.pinCode=="string"?s.pinCode.replace(/\D/g,"").slice(0,6):"",s.lockSync=!!s.lockSync,s.lockSalt=typeof s.lockSalt=="string"?s.lockSalt.slice(0,64):"",s.lockHash=typeof s.lockHash=="string"?s.lockHash.slice(0,128):"",`);
// cloud write: PIN digits never leave the phone; hash + on/off do
rep('return{...i,pinEnabled:!1,pinCode:"",logoDataUrl:e,upiQrDataUrl:r}','return{...i,pinEnabled:!!(a&&i.lockHash),pinCode:"",logoDataUrl:e,upiQrDataUrl:r}');
// cloud read: take lock state from the cloud once the owner has used the synced lock
rep('pinEnabled:E.settings.pinEnabled,pinCode:E.settings.pinCode,','pinEnabled:(S.lockSync===!0?!!S.pinEnabled:E.settings.pinEnabled),pinCode:(S.lockSync===!0&&S.lockHash&&S.lockHash!==E.settings.lockHash?"":E.settings.pinCode),lockSync:S.lockSync===!0?!0:E.settings.lockSync,lockSalt:S.lockSync===!0?(S.lockSalt||""):E.settings.lockSalt,lockHash:S.lockSync===!0?(S.lockHash||""):E.settings.lockHash,');
rep('return S?{...E,categories:N,settings:{','return S?(S.lockSync===!0&&S.pinEnabled&&S.lockHash&&!E.settings.pinEnabled&&setTimeout(()=>window.__lkEngage&&window.__lkEngage(),0),{...E,categories:N,settings:{');
// close the S?{...}:{...} expression: find the end of that settings object
rep('activeUserId:E.settings.activeUserId}}:{...E,categories:N}','activeUserId:E.settings.activeUserId}}):{...E,categories:N}');
// startup: lock if this phone has a lock (own PIN or synced hash); let the cloud engage it later
rep('be.state.settings.pinEnabled&&be.state.settings.pinCode.length>=4&&rt(!0)','window.__lkEngage=()=>rt(!0),window.__lkOn(be.state.settings)&&rt(!0)');
// unlock: hash check when a synced hash exists, else the phone's own digits
rep('$n=U=>{U.preventDefault(),va.trim()===t.settings.pinCode?(rt(!1),$r(""),br(!1)):(br(!0),$r(""))},ar=!!(t.settings.pinEnabled&&t.settings.pinCode.length>=4);','$n=U=>{U.preventDefault();let __p=va.trim(),__s=t.settings;(__s.lockHash?window.__lkVerify(__p,__s.lockSalt,__s.lockHash):Promise.resolve(__p===__s.pinCode)).then(__ok=>__ok?(rt(!1),$r(""),br(!1)):(br(!0),$r("")))},ar=window.__lkOn(t.settings);');
// Settings screen: Lock Now button, enable button, PIN input
rep('t.settings.pinEnabled&&t.settings.pinCode.length>=4&&I&&','window.__lkOn(t.settings)&&I&&');
rep(String.raw`if(_e&&t.settings.pinCode.length<4){O({type:"err",text:"Enter a 4\u20136 digit PIN code first."});return}ot({pinEnabled:_e})}`,String.raw`if(_e&&t.settings.pinCode.length<4&&!t.settings.lockHash){O({type:"err",text:"Enter a 4\u20136 digit PIN code first."});return}if(_e&&t.settings.pinCode.length>=4&&!t.settings.lockHash){window.__lkHash(t.settings.pinCode).then(__h=>ot({pinEnabled:!0,lockSync:!0,lockSalt:__h.salt,lockHash:__h.hash}));return}ot({pinEnabled:_e,lockSync:!!(t.settings.lockSync||t.settings.lockHash)})}`);
rep(String.raw`onChange:_e=>{let ut=_e.target.value.replace(/\D/g,"").slice(0,6);ot({pinCode:ut,pinEnabled:ut.length<4?!1:t.settings.pinEnabled})}`,String.raw`onChange:_e=>{let ut=_e.target.value.replace(/\D/g,"").slice(0,6);ot({pinCode:ut,pinEnabled:ut.length<4?!1:t.settings.pinEnabled,lockSync:!!(t.settings.lockSync||ut.length>=4)});if(ut.length>=4){let __q=window.__lkSeq=(window.__lkSeq||0)+1;window.__lkHash(ut).then(__h=>{window.__lkSeq===__q&&ot({lockSalt:__h.salt,lockHash:__h.hash})})}}`);
rep('Device App PIN Lock','App PIN Lock (all devices)');
rep(String.raw`Optional quick register lock with a 4\u20136 digit PIN on this device.`,String.raw`Optional lock with a 4\u20136 digit PIN. The owner sets it; it applies on every phone signed in to this shop.`);
const helper=fs.readFileSync(__dirname+'/lock-helper.js','utf8');
rep('<head>','<head><script>'+helper+'</script>');
fs.writeFileSync(out,h);
console.log('ok',h.length);
