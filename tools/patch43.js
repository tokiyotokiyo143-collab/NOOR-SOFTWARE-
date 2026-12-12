// v43 patch (on the v42 page): the photo is put back whenever the shop is re-read,
// and the item form falls back to the stored photo when the record has none.
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch43.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,70));
  return h.split(from).join(to);
}

// 1) every state patch (including the cloud copy that lands after a save) gets photos merged back
const A_OLD = String.raw`onRemoteStatePatch:Be=>{window.__anDefer(function(){e(Ze=>{let nt=Be(Ze);`;
const A_NEW = String.raw`onRemoteStatePatch:Be=>{window.__anDefer(function(){e(Ze=>{let nt=window.__anPhMerge(Be(Ze));`;
h = rep(h, A_OLD, A_NEW, 1);

const M_OLD = String.raw`async function phMerge(st){`;
const M_NEW = String.raw`window.__anPhMerge=function(st){
  try{
    var c=window.__anPhCache||{};
    if(!st||!Array.isArray(st.items))return st;
    var changed=false;
    var items=st.items.map(function(it){
      var p=it&&it.id!=null?c[String(it.id)]:null;
      if(p&&p.photo&&!it.photo){changed=true;return Object.assign({},it,{photo:p.photo,photoThumb:p.photoThumb||it.photoThumb||""})}
      return it;
    });
    return changed?Object.assign({},st,{items:items}):st;
  }catch(e){return st}
};
async function phMerge(st){`;
h = rep(h, M_OLD, M_NEW, 1);

// 2) opening an item for edit reads the stored photo when the record carries none
const B_OLD = String.raw`__setPh(typeof ee.photo=="string"?ee.photo:"")`;
const B_NEW = String.raw`__setPh(typeof ee.photo=="string"&&ee.photo?ee.photo:((window.__anPhCache&&window.__anPhCache[String(ee.id)]&&window.__anPhCache[String(ee.id)].photo)||""))`;
h = rep(h, B_OLD, B_NEW, 1);

const C_OLD = String.raw`__setPht(typeof ee.photoThumb=="string"?ee.photoThumb:"")`;
const C_NEW = String.raw`__setPht(typeof ee.photoThumb=="string"&&ee.photoThumb?ee.photoThumb:((window.__anPhCache&&window.__anPhCache[String(ee.id)]&&window.__anPhCache[String(ee.id)].photoThumb)||""))`;
h = rep(h, C_OLD, C_NEW, 1);

if(h.indexOf('window.__anPhMerge')<0) throw new Error('merge hook missing');
fs.writeFileSync(out,h);
console.log('v43 patch applied.');
