// v58 patch (on the v57 page): put the Website Orders card at the TOP of Home.
// It was being inserted into a lower section, so it rendered below the fold and
// he never saw it.
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch57.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,60));
  return h.split(from).join(to);
}

h = rep(h, String.raw`  if(!host.parentNode){
    var anchor=document.querySelector('#root .space-y-4, #root .space-y-3, #root .space-y-5');
    var target=anchor||wrap;
    if(target.firstChild) target.insertBefore(host,target.firstChild); else target.appendChild(host);
  }`,
String.raw`  if(!host.parentNode){
    var shopCard=null, all=document.querySelectorAll('#root div');
    for(var ai=0;ai<all.length;ai++){
      if((all[ai].innerText||'').indexOf('Tap to record opening time')>=0){ shopCard=all[ai]; break }
    }
    var main=document.querySelector('#root main')||wrap;
    var node=shopCard;
    while(node&&node.parentElement&&node.parentElement!==main)node=node.parentElement;
    if(node&&node.parentElement===main){ main.insertBefore(host,node) }
    else if(wrap.firstChild){ wrap.insertBefore(host,wrap.firstChild) }
    else wrap.appendChild(host);
  }`, 1);

// 2) a little air above the card when it sits at the very top
h = rep(h, String.raw`host.innerHTML='<div class="glass-card" style="margin:0 0 12px;padding:12px 14px">'+`,
           String.raw`host.innerHTML='<div class="glass-card" style="margin:12px 0;padding:12px 14px">'+`, 1);

fs.writeFileSync(out,h);
console.log('v58 patch applied: orders card at the top of Home.');
