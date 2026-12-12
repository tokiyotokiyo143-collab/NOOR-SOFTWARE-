// v49 patch (on the v48 page): chances per person - a setting in the Games screen,
// published on the card as game.chances.
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch49.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,60));
  return h.split(from).join(to);
}

// 1) carry it in the working copy
h = rep(h, String.raw`games:{seconds:g.seconds||30,maxPlayers:g.maxPlayers||10,points:g.points!==false,`,
           String.raw`games:{seconds:g.seconds||30,maxPlayers:g.maxPlayers||10,points:g.points!==false,chances:(g.chances!=null?Math.max(1,Math.min(9,+g.chances)):1),`, 1);

// 2) a field in the Games screen
h = rep(h, String.raw`field('Max players','g_players',g.maxPlayers,'10','text')+`,
           String.raw`field('Max players','g_players',g.maxPlayers,'10','text')+
        field('Chances per person','g_chances',g.chances||1,'1','text')+`, 1);

// 3) read it on save
h = rep(h, String.raw`e=document.getElementById('g_players'); if(e)g.maxPlayers=Math.max(1,Math.min(200,num(e.value,10)));`,
           String.raw`e=document.getElementById('g_players'); if(e)g.maxPlayers=Math.max(1,Math.min(200,num(e.value,10)));
    e=document.getElementById('g_chances'); if(e)g.chances=Math.max(1,Math.min(9,num(e.value,1)));`, 1);

// 4) publish it on the card
h = rep(h, String.raw`    questionCount:{integerValue:String(qs.length)}`,
           String.raw`    chances:{integerValue:String(Math.max(1,Math.min(9,+g.chances||1)))},
    questionCount:{integerValue:String(qs.length)}`, 1);

if(h.indexOf('game.chances')>=0) throw new Error('unexpected');
if(h.indexOf('chances:{integerValue')<0) throw new Error('publish missing');
fs.writeFileSync(out,h);
console.log('v49 patch applied: chances per person.');
