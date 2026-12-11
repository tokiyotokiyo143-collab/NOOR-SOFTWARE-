// v37 patch (on the v36 page): the shop card carries the item index the site reads.
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch-v37.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
function rep(a,b){const n=h.split(a).length-1;if(n!==1)throw new Error('anchor x'+n+': '+a.slice(0,70));h=h.replace(a,b);}

const OLD = "function buildShop(st){\n  var s=(st&&st.settings)||{}, w=s.website||{};\n  return {fields:{";
if(h.indexOf(OLD)<0) throw new Error('buildShop anchor not found');
const NEW = "function buildShop(st){\n  var s=(st&&st.settings)||{}, w=s.website||{};\n  var __idx=buildItems(st).map(function(x){return {mapValue:{fields:{id:S(x.id),model:x.fields.model,color:x.fields.color,alsoFits:x.fields.alsoFits,category:x.fields.category,price:x.fields.price,pieces:x.fields.pieces,hasPhoto:{booleanValue:!!x.fields.photo}}}}});\n  return {fields:{ items:{arrayValue:{values:__idx}},";
h=h.replace(OLD,NEW);
if(h.indexOf('items:{arrayValue:{values:__idx}}')<0) throw new Error('index not injected');

fs.writeFileSync(out,h);
console.log('v37 patch applied: shop card carries the items index.');
