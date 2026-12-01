// v13 patch: applied on the v12 page. Fixes "Unsupported field value: undefined" cloud sync error.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b,n=1){const c=h.split(a).length-1;if(c!==n)throw new Error('anchor count '+c+' (want '+n+'): '+a.slice(0,90));h=h.split(a).join(b);}
rep('{...g.payload,serverUpdatedAt:lI()}','{...window.__noorStrip(g.payload),serverUpdatedAt:lI()}');
rep('{...g.payload,serverCreatedAt:lI(),serverUpdatedAt:lI()}','{...window.__noorStrip(g.payload),serverCreatedAt:lI(),serverUpdatedAt:lI()}');
// blank selling price on a purchase line saves as 0
rep('sellingPrice:S||k.sellingPrice,total:N','sellingPrice:S||k.sellingPrice||0,total:N');
// small non-blocking notice when a purchase line has no selling price (it still saves, as 0)
rep('WL(),Rr(null),n({editingPurchaseId:','o==="bill"&&Be.some(__r=>Oe(__r.sellingPrice,0)<=0&&(String(__r.model||"")+String(__r.brand||"")).trim()!=="")&&window.__noorToast("Selling price is empty for some items. Saved with \\u20B90, add it later if needed."),WL(),Rr(null),n({editingPurchaseId:');
const helper=fs.readFileSync(__dirname+'/strip-helper.js','utf8');
rep('<head>','<head><script>'+helper+'</script>');
fs.writeFileSync(out,h);
console.log('ok',h.length);
