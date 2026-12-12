// v50 patch (on the v49 page):
//  - category photos: six group tiles in the Games screen, published as categories
//  - the app always opens on Home
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch50.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,60));
  return h.split(from).join(to);
}

// 1) open on Home
h = rep(h, String.raw`(0,$t.useEffect)(()=>{M&&(zt(pe)||At("dashboard"))},[zt,pe,M]);`,
           String.raw`(0,$t.useEffect)(()=>{M&&(zt(pe)||At("dashboard"))},[zt,pe,M]);(0,$t.useEffect)(()=>{At("dashboard")},[]);`, 1);

// 2) category photo list lives with the game settings
h = rep(h, String.raw`chances:(g.chances!=null?Math.max(1,Math.min(9,+g.chances)):1),`,
           String.raw`chances:(g.chances!=null?Math.max(1,Math.min(9,+g.chances)):1),
      categories:(Array.isArray(g.categories)?g.categories:[]).map(function(c){return {name:String(c&&c.name||''),photo:(c&&c.photo)||'',photoThumb:(c&&c.photoThumb)||''}}),`, 1);

// 3) the six tiles in the Games screen
const CARD_OLD = String.raw`      card('Game settings',`;
const CARD_NEW = String.raw`      card('Category photos',
        '<div style="font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e);margin-bottom:8px">One photo per group. It shows on that tile on the website.</div>'+
        ['Back Covers','Tempered Glass','Airbuds','Chargers','Cables','Mobile Accessories'].map(function(nm){
          var cur=null;var arr=(D.games&&D.games.categories)||[];
          for(var i2=0;i2<arr.length;i2++){if(arr[i2]&&arr[i2].name===nm){cur=arr[i2];break}}
          var ph=cur&&cur.photo?cur.photo:'';
          return '<div style="display:flex;align-items:center;gap:10px;margin-top:8px">'+
            '<button type="button" data-catpick="'+esc(nm)+'" style="width:44px;height:44px;flex:none;border-radius:12px;border:1px solid var(--border-subtle,#333);background:'+(ph?'url('+ph+') center/cover':'var(--bg-input,#111)')+';color:var(--accent,#FF1F8E);display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer">'+(ph?'':'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>')+'</button>'+
            '<div style="font:700 13px/1.2 inherit;color:var(--text-primary,#fff)">'+esc(nm)+'</div>'+
          '</div>';
        }).join(''))+
      card('Game settings',`;
h = rep(h, CARD_OLD, CARD_NEW, 1);

// 4) publish them on the card
h = rep(h, String.raw`    chances:{integerValue:String(Math.max(1,Math.min(9,+g.chances||1)))},`,
           String.raw`    chances:{integerValue:String(Math.max(1,Math.min(9,+g.chances||1)))},
    categories:{arrayValue:{values:((g.categories||[]).filter(function(c){return c&&c.name&&(c.photo||c.photoThumb)})).map(function(c){return {mapValue:{fields:{name:S(String(c.name)),photo:S(c.photo||''),photoThumb:S(c.photoThumb||'')}}}})}},`, 1);

// 5) hooks the tile buttons use
h = rep(h, String.raw`window.__anWeb={open:open,close:close};`,
String.raw`window.__anWeb={open:open,close:close};
window.__anCatSet=function(nm,p,t){
  try{
    if(!D||!D.games)return;
    var arr=D.games.categories||(D.games.categories=[]);
    var found=null;
    for(var i=0;i<arr.length;i++){if(arr[i]&&arr[i].name===nm){found=arr[i];break}}
    if(!found){found={name:nm,photo:'',photoThumb:''};arr.push(found)}
    found.photo=p||'';found.photoThumb=t||'';
    paint();
  }catch(e){}
};`, 1);

// 6) tap handler for the tiles
const SCRIPT = String.raw`/* category photo tiles */
(function(){
  document.addEventListener('click',function(e){
    var b=e.target&&e.target.closest?e.target.closest('[data-catpick]'):null;
    if(!b)return;
    e.preventDefault();
    var nm=b.getAttribute('data-catpick');
    if(!window.__anPhotoCompressed)return;
    window.__anPhotoCompressed(function(p){
      if(!p||!window.__anCatSet)return;
      window.__anCatSet(nm,p.photo,p.thumb);
    });
  },true);
})();`;
const bi=h.lastIndexOf('</body>');
if(bi<0) throw new Error('body end');
h=h.slice(0,bi)+'<script>'+SCRIPT+'</script>\n'+h.slice(bi);

if(h.indexOf('data-catpick')<0) throw new Error('tiles missing');
fs.writeFileSync(out,h);
console.log('v50 patch applied: category photos + Home on open.');
