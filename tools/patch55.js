// v56 patch (on the v55 page): list rows show EDIT only; Cancel and Delete
// appear when the row is swiped left. The "Swipe left to edit or delete"
// sentence is removed. Theme, layout and data untouched.
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch55.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');

const SCRIPT = String.raw`<script>/* row actions: Edit up front, Cancel / Delete on swipe */
(function(){
'use strict';
var STYLE='[data-anstrip] [data-anhide]{display:none !important}'+
          '[data-anstrip][data-anopen] [data-anhide]{display:inline-flex !important}'+
          '[data-anchev]{opacity:.45;font-size:15px;line-height:1;margin-right:2px}';
function injectCss(){
  if(document.getElementById('anSwipeCss'))return;
  var s=document.createElement('style');s.id='anSwipeCss';s.textContent=STYLE;
  (document.head||document.documentElement).appendChild(s);
}
function cardOf(node){
  var n=node;
  while(n&&n!==document.body){
    if(n.classList&&(n.classList.contains('glass-card')||n.getAttribute('data-anrow')))return n;
    n=n.parentElement;
  }
  return null;
}
function reveal(strip,open){
  if(!strip)return;
  if(open)strip.setAttribute('data-anopen','1');
  else strip.removeAttribute('data-anopen');
}
function wire(card,strip){
  if(!card||!strip||card.getAttribute('data-anwired'))return;
  card.setAttribute('data-anwired','1');
  var sx=0,sy=0,tracking=false;
  card.addEventListener('touchstart',function(e){
    if(!e.touches||!e.touches.length)return;
    sx=e.touches[0].clientX;sy=e.touches[0].clientY;tracking=true;
  },{passive:true});
  card.addEventListener('touchend',function(e){
    if(!tracking)return;tracking=false;
    var t=(e.changedTouches&&e.changedTouches[0])||null;
    if(!t)return;
    var dx=t.clientX-sx, dy=t.clientY-sy;
    if(Math.abs(dx)<40||Math.abs(dx)<Math.abs(dy))return;
    reveal(strip,dx<0);
  },{passive:true});
}
function scan(){
  injectCss();
  var buttons=[].slice.call(document.querySelectorAll('button'));
  for(var i=0;i<buttons.length;i++){
    var b=buttons[i], t=(b.textContent||'').trim();
    if(t!=='Edit')continue;
    var strip=b.parentElement;
    if(!strip||strip.getAttribute('data-anstrip'))continue;
    var hasDel=false, hasCancel=false;
    [].slice.call(strip.querySelectorAll('button')).forEach(function(x){
      var xt=(x.textContent||'').trim();
      if(xt==='Delete'){x.setAttribute('data-anhide','1');hasDel=true}
      if(xt==='Cancel'){x.setAttribute('data-anhide','1');hasCancel=true}
    });
    if(!hasDel&&!hasCancel)continue;
    strip.setAttribute('data-anstrip','1');
    var chev=document.createElement('span');
    chev.setAttribute('data-anchev','1');chev.setAttribute('aria-hidden','true');chev.textContent='\u2039';
    b.insertBefore(chev,b.firstChild);
    wire(cardOf(strip),strip);
  }
  var spans=[].slice.call(document.querySelectorAll('span,div'));
  for(var j=0;j<spans.length;j++){
    var el=spans[j];
    if(el.children.length)continue;
    var tx=(el.textContent||'').trim();
    if(tx.indexOf('Swipe left')>=0)el.style.display='none';
  }
}
var t=null;
function schedule(){ if(t)return; t=setTimeout(function(){t=null;try{scan()}catch(e){}},120) }
function start(){
  scan();
  try{ new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true}) }catch(e){}
  setInterval(scan,4000);
}
if(document.readyState==='complete')setTimeout(start,2500);
else window.addEventListener('load',function(){setTimeout(start,2500)});
window.__anSwipe={scan:scan};
})();</script>`;

// put it at the very end of the document body
const CLOSE = String.raw`</body>`;
const c = h.split(CLOSE).length-1;
if(c!==1) throw new Error('body close count '+c);
h = h.split(CLOSE).join(SCRIPT + '\n' + CLOSE);

if(h.indexOf('__anSwipe')<0) throw new Error('swipe script missing');
fs.writeFileSync(out,h);
console.log('v56 patch applied: row actions on swipe.');
