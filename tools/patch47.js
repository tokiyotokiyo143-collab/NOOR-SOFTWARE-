// v47 patch (on the v46 page): the purchase photo control is one compact line -
// thumbnail, PHOTO, then Camera / Gallery / Remove. No sentence, nothing wrapping.
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch47.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
const START = "    box=el('div','display:flex;align-items:center;gap:8px;";
const END = "    slot.appendChild(box);paint();";
const i = h.indexOf(START);
if(i < 0) throw new Error('tile build not found');
const j = h.indexOf(END, i);
if(j < 0) throw new Error('tile build end not found');
const NEW = [
"    box=el('div','display:flex;align-items:center;gap:8px;flex-wrap:wrap;border:1px solid var(--border-subtle,#2a2a33);border-radius:12px;padding:6px 8px;background:var(--bg-elevated,#16161c)');",
"    img=el('div','width:34px;height:34px;flex:none;border-radius:8px;border:1px dashed var(--border-subtle,#3a3a44);background:var(--bg-input,#111);display:flex;align-items:center;justify-content:center;font:700 9px/1 inherit;color:var(--text-muted,#8b8b99);overflow:hidden','');",
"    var head=el('div','font:700 10px/1 inherit;color:var(--text-secondary,#b9b9c6);letter-spacing:.06em;flex:none','PHOTO');",
"    note=el('div','display:none','');",
"    var row=el('div','display:flex;gap:6px;flex:none;margin-left:auto');",
"    function btn(label,primary,fn){",
"      var b=el('button',(primary?'background:#FF1F8E;color:#fff;':'background:transparent;color:var(--text-secondary,#b9b9c6);border:1px solid var(--border-subtle,#2a2a33);')+'border:0;border-radius:9px;padding:7px 10px;font:700 10px/1 inherit;min-height:30px;white-space:nowrap',label);",
"      if(!primary)b.style.border='1px solid var(--border-subtle,#2a2a33)';",
"      b.type='button';b.addEventListener('click',fn);row.appendChild(b);return b;",
"    }",
"    btn('Camera',true,function(){pick(true)});",
"    btn('Gallery',false,function(){pick(false)});",
"    btn('Remove',false,function(){if(window.__anPurSet){window.__anPurSet('','')}paint()});",
"    box.appendChild(img);box.appendChild(head);box.appendChild(row);",
""].join("\n");
h = h.slice(0, i) + NEW + h.slice(j);

// paint() draws the thumbnail inside the small box
const P_OLD = String.raw`    var cur=(window.__anPurGet&&window.__anPurGet())||{};
    if(cur.photo){img.src=cur.photo;img.style.display='block';if(note)note.textContent='One photo for every model in this entry.'}
    else{img.removeAttribute('src');img.style.display='none';if(note)note.textContent='Add one photo for this entry - it goes on every model in it.'}`;
const P_NEW = String.raw`    var cur=(window.__anPurGet&&window.__anPurGet())||{};
    if(cur.photo){
      img.style.backgroundImage='url('+cur.photo+')';img.style.backgroundSize='cover';img.style.backgroundPosition='center';img.style.borderStyle='solid';img.textContent='';
    }else{
      img.style.backgroundImage='none';img.style.borderStyle='dashed';img.textContent='+';
    }`;
if(h.indexOf(P_OLD) >= 0) h = h.split(P_OLD).join(P_NEW);
else throw new Error('paint block not found');

if(h.indexOf('One photo for every model') >= 0) throw new Error('sentence still present');
fs.writeFileSync(out,h);
console.log('v47 patch applied.');
