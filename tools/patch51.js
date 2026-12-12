// v51 patch (on the v50 page): categories belong on the card itself, not inside game.
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch51.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
const GAME_BLOCK = String.raw`
    categories:{arrayValue:{values:((g.categories||[]).filter(function(c){return c&&c.name&&(c.photo||c.photoThumb)})).map(function(c){return {mapValue:{fields:{name:S(String(c.name)),photo:S(c.photo||''),photoThumb:S(c.photoThumb||'')}}}})}},`;
if(h.indexOf(GAME_BLOCK) < 0) throw new Error('game-level categories not found');
h = h.split(GAME_BLOCK).join('');

const CARD_OLD = String.raw`questions:{arrayValue:{values:qs}},topSelling:topSelling`;
const CARD_NEW = String.raw`questions:{arrayValue:{values:qs}},topSelling:topSelling,
    categories:{arrayValue:{values:((g.categories||[]).filter(function(c){return c&&c.name&&(c.photo||c.photoThumb)})).map(function(c){return {mapValue:{fields:{name:S(String(c.name)),photo:S(c.photo||''),photoThumb:S(c.photoThumb||'')}}}})}}`;
if(h.split(CARD_OLD).length-1 !== 1) throw new Error('card anchor');
h = h.split(CARD_OLD).join(CARD_NEW);
fs.writeFileSync(out,h);
console.log('v51 patch applied.');
