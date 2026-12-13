// v127: data-safety guard. Built from v126, no other change.
// 1. Bulk writers with delete permission refuse to run when the in-memory array is empty
//    but the cloud copy has rows (that is the "empty load saved over real data" case).
// 2. ownerCosts/main and shopConfig/main are merged with the cloud copy before writing:
//    an empty itemCosts/invoiceLineCosts/repairPartCosts map never replaces a non-empty one,
//    categories are unioned with the cloud list, settings keys the app does not have are kept.
// 3. When the guard trips, the app shows one line and reloads instead of saving.
const fs=require('fs');
const [,,inp,out]=process.argv;
let h=fs.readFileSync(inp,'utf8');
let counts={};
function rep(name,from,to){
  const n=h.split(from).length-1;
  counts[name]=n;
  if(n!==1) throw new Error('anchor '+name+' count '+n);
  h=h.split(from).join(to);
}
const HELPERS=`<script>
window.__anGuardTrips=[];
window.__anGuardTrip=function(tag){try{window.__anGuardTrips.push({t:String(tag),at:Date.now()});var d=document.getElementById("__anGuardBar");if(!d&&document.body){d=document.createElement("div");d.id="__anGuardBar";d.style.cssText="position:fixed;left:0;right:0;bottom:0;z-index:2147483647;background:#FF1F8E;color:#ffffff;font:600 13px/1.45 system-ui,-apple-system,sans-serif;padding:10px 14px;text-align:center;box-shadow:0 -2px 12px rgba(0,0,0,.4)";document.body.appendChild(d);}if(d)d.textContent="Cloud data not loaded - not saving. Your cloud copy is unchanged. Reloading...";setTimeout(function(){location.reload();},1500);}catch(e){}};
window.__anIsEmptyMap=function(m){return !m||typeof m!=="object"||Object.keys(m).length===0;};
window.__anMergeDerived=function(col,snap,payload){try{
  if(!payload)return payload;
  if(!snap||typeof snap.exists!=="function"||!snap.exists())return payload;
  var cur=snap.data()||{},changed=false;
  if(col==="ownerCosts"){
    ["itemCosts","invoiceLineCosts","repairPartCosts"].forEach(function(k){
      var c=cur[k]||{},p=payload[k]||{};
      if(window.__anIsEmptyMap(p)&&!window.__anIsEmptyMap(c)){delete payload[k];changed=true;return;}
      if(!window.__anIsEmptyMap(c)&&typeof p==="object"){var m=Object.assign({},c,p);if(Object.keys(m).length!==Object.keys(p).length){payload[k]=m;changed=true;}}
    });
  }
  if(col==="shopConfig"){
    var cc=Array.isArray(cur.categories)?cur.categories:[],pc=Array.isArray(payload.categories)?payload.categories:[];
    if(pc.length<cc.length){var seen={},u=[];cc.concat(pc).forEach(function(x){var k=String(x);if(!seen[k]){seen[k]=1;u.push(x);}});payload.categories=u;changed=true;}
    var cs=cur.settings||{},ps=payload.settings||{};
    if(cs&&ps&&typeof cs==="object"&&typeof ps==="object"){
      var sm=Object.assign({},cs,ps);
      ["games","website"].forEach(function(k){if(cs[k]&&ps[k]&&typeof cs[k]==="object"&&typeof ps[k]==="object")sm[k]=Object.assign({},cs[k],ps[k]);});
      payload.settings=sm;changed=true;
    }
  }
  if(changed)window.__anGuardTrip("merged:"+col);
  return payload;
}catch(e){return payload;}};
</script>`;
rep('helpers','</head>',HELPERS+'</head>');
rep('bulk-guard','let d=(p,m,v,g=!0)=>{let x=new Set;',
 'let d=(p,m,v,g=!0)=>{if(g&&(!Array.isArray(m)||m.length===0)&&ih(p).size>0){window.__anGuardTrip("bulk-empty:"+p);return;}let x=new Set;');
rep('commit-merge','?v.set(x,{...window.__noorStrip(g.payload),serverUpdatedAt:lI()},{merge:!0})',
 '?v.set(x,{...((g.col==="shopConfig"||g.col==="ownerCosts")?window.__anMergeDerived(g.col,(await Yee(x).catch(()=>null)),window.__noorStrip(g.payload)):window.__noorStrip(g.payload)),serverUpdatedAt:lI()},{merge:!0})');
fs.writeFileSync(out,h);
console.log(JSON.stringify({anchors:counts,bytes:h.length}));
