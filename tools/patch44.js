// v44 patch (on the v43 page):
//  - no per-item sold number in the public card; one topSelling id list instead
//  - a removed photo stays removed: removal is recorded and the photo merge respects it
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch44.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,70));
  return h.split(from).join(to);
}

// 1) private sold tally inside buildItems, never published per item
const B_OLD = String.raw`function buildItems(st,photos){
  var out=[];`;
const B_NEW = String.raw`function buildItems(st,photos){
  var out=[];
  var __sold={};
  try{
    ((st&&st.invoices)||[]).forEach(function(inv){
      if(!inv||inv.status==="cancelled")return;
      var sgn=inv.docType==="return"?-1:1;
      (inv.items||[]).forEach(function(l){
        var id=l&&(l.itemId||l.id);
        if(!id)return;
        __sold[id]=(__sold[id]||0)+sgn*(Number(l.qty)||0);
      });
    });
  }catch(e){}
  window.__anSoldMap=__sold;`;
h = rep(h, B_OLD, B_NEW, 1);

// 2) one ranked id list on the card, public and priced items only
const I_OLD = String.raw`  var g=s.games||{};`;
const I_NEW = String.raw`  var topSelling={arrayValue:{values:items.map(function(x){return {id:x.id,n:Number((window.__anSoldMap||{})[x.id]||0)}}).filter(function(o){return o.n>0}).sort(function(p,q){return q.n-p.n}).slice(0,20).map(function(o){return S(o.id)})}};
  var g=s.games||{};`;
h = rep(h, I_OLD, I_NEW, 1);

const Q_OLD = String.raw`questions:{arrayValue:{values:qs}}`;
h = rep(h, Q_OLD, String.raw`questions:{arrayValue:{values:qs}},topSelling:topSelling`, 1);

// 3) explicit removal wins over the merge
const D_OLD = String.raw`window.__anPhMerge=function(st){
  try{
    var c=window.__anPhCache||{};`;
const D_NEW = String.raw`window.__anPhDel=(function(){try{return JSON.parse(localStorage.getItem('anPhDel')||'{}')||{}}catch(e){return {}}})();
window.__anPhDelSet=function(id,on){try{if(on)window.__anPhDel[String(id)]=1;else delete window.__anPhDel[String(id)];localStorage.setItem('anPhDel',JSON.stringify(window.__anPhDel))}catch(e){}};
window.__anPhMerge=function(st){
  try{
    var c=window.__anPhCache||{};`;
h = rep(h, D_OLD, D_NEW, 1);

const E_OLD = String.raw`      var p=it&&it.id!=null?c[String(it.id)]:null;
      if(p&&p.photo&&!it.photo){`;
const E_NEW = String.raw`      var p=it&&it.id!=null?c[String(it.id)]:null;
      if(it&&it.id!=null&&window.__anPhDel&&window.__anPhDel[String(it.id)])return it;
      if(p&&p.photo&&!it.photo){`;
h = rep(h, E_OLD, E_NEW, 1);

const R_OLD = String.raw`onClick:()=>{__setPh(""),__setPht("")}`;
const R_NEW = String.raw`onClick:()=>{__setPh(""),__setPht(""),window.__anPhDelSet&&window.__anPhDelSet(C||"",true)}`;
h = rep(h, R_OLD, R_NEW, 1);

const P_OLD = String.raw`__setPh(F.du),__setPht(T.du),`;
const P_NEW = String.raw`__setPh(F.du),__setPht(T.du),window.__anPhDelSet&&window.__anPhDelSet(C||"",false),`;
h = rep(h, P_OLD, P_NEW, 1);

if(h.indexOf('sold:I(')>=0) throw new Error('sold still published');
if(h.indexOf('topSelling:topSelling')<0) throw new Error('topSelling missing');
fs.writeFileSync(out,h);
console.log('v44 patch applied.');
