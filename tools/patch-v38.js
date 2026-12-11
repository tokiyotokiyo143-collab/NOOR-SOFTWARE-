// v38 patch (on the v37 page): catalogue keeps photos, and the shop card carries questions + game settings.
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch-v38.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
function rep(a,b){const n=h.split(a).length-1;if(n!==1)throw new Error('anchor x'+n+': '+a.slice(0,70));h=h.replace(a,b);}

// the save hook hands the photo map to the catalogue (photos are stripped from the state copy before the hook runs)
rep('try{window.__anCatPing&&window.__anCatPing(t)}catch(__e){}',
    'try{window.__anCatPing&&window.__anCatPing(t,__anSp.photos)}catch(__e){}');

// replace the catalogue module with the photo-aware version
const NEWCAT = String.raw`(function(){
'use strict';
var P='hale-thought-sk4jk';
var DB='ai-studio-annoormobileserv-79e2d0fb-f5a5-466e-ba26-e8e1b8bb698a';
var BASE='https://firestore.googleapis.com/v1/projects/'+P+'/databases/'+DB+'/documents/';
function keyOf(email){return String(email||'').toLowerCase().split('@').join('-at-').split('.').join('-')}
function S(v){return {stringValue:String(v==null?'':v)}}
function N(v){return {doubleValue:Number(v)||0}}
function I(v){return {integerValue:String(Math.max(0,Math.round(Number(v)||0)))}}
function TS(){return {timestampValue:new Date().toISOString()}}

/* Only what a customer may see. Nothing else leaves the app. */
function buildItems(st,photos){
  var out=[];
  ((st&&st.items)||[]).forEach(function(it){
    if(!it||it.isService)return;
    var price=Number(it.sellingPrice)||0;
    if(!(price>0))return;                       // no price, not on the site
    var f={
      model:S(it.model||''), color:S(it.color||''), alsoFits:S(it.alsoFits||''),
      category:S(it.category||''), price:N(price), pieces:I(it.pieces),
      updatedAt:TS()
    };
    var __p=it.photo||(photos&&photos[it.id]&&photos[it.id].photo)||'';
    var __t=it.photoThumb||(photos&&photos[it.id]&&photos[it.id].photoThumb)||'';
    if(__p)f.photo=S(__p);
    if(__t)f.photoThumb=S(__t);
    out.push({id:String(it.id||'').replace(/[^A-Za-z0-9_-]/g,''), fields:f});
  });
  return out;
}
function buildShop(st,photos){
  var s=(st&&st.settings)||{}, w=s.website||{};
  var items=buildItems(st,photos);
  var idx=items.map(function(x){
    return {mapValue:{fields:{id:S(x.id),model:x.fields.model,color:x.fields.color,
      alsoFits:x.fields.alsoFits,category:x.fields.category,price:x.fields.price,
      pieces:x.fields.pieces,hasPhoto:{booleanValue:!!x.fields.photo}}}};
  });
  var g=s.games||{};
  var qs=((g.questions||[]).filter(function(q){return String(q.text||'').trim()})).map(function(q){
    return {mapValue:{fields:{id:S(q.id),text:S(q.text),correct:S(q.correct||''),
      image:S(q.image||''),link:S(q.link||'')}}};
  });
  var gameFields={
    open:{booleanValue:!!g.open},
    seconds:{integerValue:String(Math.max(5,Math.min(600,+g.seconds||30)))},
    maxPlayers:{integerValue:String(Math.max(1,Math.min(200,+g.maxPlayers||10)))},
    showPoints:{booleanValue:g.points!==false},
    questionCount:{integerValue:String(qs.length)}
  };
  return {fields:{
    shopName:S(s.shopName||''), address:S(s.address||''), bannerLine:S(w.bannerLine||''),
    logo:S(s.logoDataUrl||''), bannerImage:S(w.bannerImage||''), upiId:S(s.upiId||''),
    deliveryCharge:N(w.deliveryCharge||0),
    items:{arrayValue:{values:idx}},
    questions:{arrayValue:{values:qs}},
    game:{mapValue:{fields:gameFields}},
    updatedAt:TS()
  }};
}

var lastHash='', timer=null, running=false;
function hashOf(st){
  try{
    var it=buildItems(st);
    var qs=((st&&st.settings&&st.settings.games&&st.settings.games.questions)||[]).length;
    return it.map(function(x){return x.id+':'+x.fields.pieces.integerValue+':'+x.fields.price.doubleValue+':'+(x.fields.photo?'1':'0')}).join(',')+'|q'+qs+'|g'+JSON.stringify((st&&st.settings&&st.settings.games)||{});
  }catch(e){return ''}
}

async function push(st,photos){
  if(running)return false;
  running=true;
  try{
    var fb=window.__anOh&&window.__anOh();
    if(!fb||!fb.auth||!fb.auth.currentUser||!fb.auth.currentUser.email)return false;
    var shop=keyOf(fb.auth.currentUser.email);
    var tok=await fb.auth.currentUser.getIdToken();
    var H={'Authorization':'Bearer '+tok,'Content-Type':'application/json'};
    var base=BASE+'publicShops/'+shop;

    await fetch(base,{method:'PATCH',headers:H,body:JSON.stringify(buildShop(st,photos))});

    var items=buildItems(st,photos);
    var want={};
    items.forEach(function(x){if(x.id)want[x.id]=1});

    var listed=await fetch(base+'/items?pageSize=300',{headers:H});
    var have=[];
    if(listed.ok){
      var j=await listed.json();
      (j.documents||[]).forEach(function(d){
        var id=String(d.name||'').split('/').pop();
        if(id)have.push(id);
      });
    }
    for(var k=0;k<have.length;k++){
      if(!want[have[k]]) await fetch(base+'/items/'+have[k],{method:'DELETE',headers:H});
    }
    for(var m=0;m<items.length;m++){
      if(!items[m].id)continue;
      await fetch(base+'/items/'+items[m].id,{method:'PATCH',headers:H,body:JSON.stringify({fields:items[m].fields})});
    }
    lastHash=hashOf(st);
    return true;
  }catch(e){
    return false;
  }finally{
    running=false;
  }
}

/* Called after every app save. Debounced so a burst of edits costs one push. */
window.__anCatPing=function(st,photos){
  if(timer)clearTimeout(timer);
  timer=setTimeout(function(){
    var h=hashOf(st);
    if(h===lastHash)return;
    push(st,photos);
  },15000);
};
window.__anCatPush=function(st,photos){lastHash='';return push(st,photos)};
window.__anCatalogue={push:push,build:function(st,photos){return {shop:buildShop(st,photos),items:buildItems(st,photos)}}};
})();`;
const START='(function(){\n\'use strict\';\nvar P=\'hale-thought-sk4jk\';';
const i=h.indexOf(START);
if(i<0) throw new Error('catalogue block not found');
const ENDM='window.__anCatalogue={push:push,build:function(st){return {shop:buildShop(st),items:buildItems(st)}}};';
const j=h.indexOf(ENDM,i);
if(j<0) throw new Error('catalogue end not found');
const TAIL='\n})();';
const k=h.indexOf(TAIL,j);
if(k<0) throw new Error('catalogue tail not found');
const end=k+TAIL.length;
h=h.slice(0,i)+NEWCAT+h.slice(end);
if(h.indexOf('questions:{arrayValue:{values:qs}}')<0) throw new Error('questions not injected');
if(h.indexOf('__anSp.photos)}')<0) throw new Error('photo map hook missing');

fs.writeFileSync(out,h);
console.log('v38 patch applied: catalogue photos + questions in the shop card.');
