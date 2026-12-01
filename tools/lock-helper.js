// Cross-device app lock helpers. The PIN itself is never stored in the cloud, only a salted PBKDF2 hash.
window.__lkOn=function(s){return !!(s&&s.pinEnabled&&((s.pinCode&&s.pinCode.length>=4)||s.lockHash))};
function __lkHex(b){var a=new Uint8Array(b),o='';for(var i=0;i<a.length;i++)o+=('0'+a[i].toString(16)).slice(-2);return o}
function __lkUnhex(h){var a=new Uint8Array(h.length/2);for(var i=0;i<a.length;i++)a[i]=parseInt(h.substr(i*2,2),16);return a}
function __lkDerive(pin,saltBytes){var enc=new TextEncoder();return crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveBits']).then(function(k){return crypto.subtle.deriveBits({name:'PBKDF2',salt:saltBytes,iterations:150000,hash:'SHA-256'},k,256)})}
window.__lkHash=function(pin){var s=crypto.getRandomValues(new Uint8Array(16));return __lkDerive(String(pin),s).then(function(b){return {salt:__lkHex(s),hash:__lkHex(b)}})};
window.__lkVerify=function(pin,salt,hash){try{return __lkDerive(String(pin),__lkUnhex(salt)).then(function(b){return __lkHex(b)===hash},function(){return false})}catch(e){return Promise.resolve(false)}};
