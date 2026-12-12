// v45 patch (on the v44 page):
//  - purchase photo becomes one compact row inside the supplier section
//  - opening the website screen keeps the saved questions (they were being dropped)
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch45.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,70));
  return h.split(from).join(to);
}

// 1) move the slot out of the footer into the supplier section
h = rep(h, String.raw`(0,H.jsx)("div",{id:"anPurPhotoSlot",style:{padding:"10px 16px",borderTop:"1px solid var(--border-subtle)",background:"var(--bg-elevated)"}}),`, '', 1);

const A_OLD = String.raw`(0,H.jsx)("input",{type:"text",value:sAd,onChange:U=>sSAd(U.target.value),"aria-label":"Supplier Address"`;
const A_NEW = String.raw`(0,H.jsx)("div",{id:"anPurPhotoSlot",style:{marginTop:"8px"}}),(0,H.jsx)("input",{type:"text",value:sAd,onChange:U=>sSAd(U.target.value),"aria-label":"Supplier Address"`;
h = rep(h, A_OLD, A_NEW, 1);

// 2) compact row look
const C_OLD = String.raw`    box=el('div','border:1px solid var(--border-subtle,#2a2a33);border-radius:14px;padding:10px;background:var(--bg-elevated,#16161c)');
    var head=el('div','font:700 11px/1.2 inherit;color:var(--text-secondary,#b9b9c6);letter-spacing:.02em','PURCHASE PHOTO');
    note=el('div','font:400 11px/1.3 inherit;color:var(--text-muted,#8b8b99);margin-top:3px','');
    img=el('img','display:none;margin-top:8px;max-height:120px;border-radius:10px;border:1px solid var(--border-subtle,#2a2a33)');
    var row=el('div','display:flex;gap:6px;margin-top:8px;flex-wrap:wrap');`;
const C_NEW = String.raw`    box=el('div','display:flex;align-items:center;gap:8px;border:1px solid var(--border-subtle,#2a2a33);border-radius:12px;padding:6px 8px;background:var(--bg-elevated,#16161c)');
    var head=el('div','font:700 10px/1.1 inherit;color:var(--text-secondary,#b9b9c6);letter-spacing:.02em;flex:none','PHOTO');
    note=el('div','font:400 10px/1.2 inherit;color:var(--text-muted,#8b8b99);flex:1;min-width:0','One photo for every model');
    img=el('img','display:none;width:34px;height:34px;object-fit:cover;border-radius:8px;border:1px solid var(--border-subtle,#2a2a33);flex:none');
    var row=el('div','display:flex;gap:4px;flex:none');`;
h = rep(h, C_OLD, C_NEW, 1);

const S_OLD = String.raw`      var b=el('button',(primary?'background:#FF1F8E;color:#fff;':'background:transparent;color:var(--text-secondary,#b9b9c6);border:1px solid var(--border-subtle,#2a2a33);')+'border:0;border-radius:10px;padding:8px 12px;font:700 11px/1 inherit;min-height:36px',label);`;
const S_NEW = String.raw`      var b=el('button',(primary?'background:#FF1F8E;color:#fff;':'background:transparent;color:var(--text-secondary,#b9b9c6);border:1px solid var(--border-subtle,#2a2a33);')+'border:0;border-radius:9px;padding:6px 9px;font:700 10px/1 inherit;min-height:28px',label);`;
h = rep(h, S_OLD, S_NEW, 1);

const O_OLD = String.raw`    box.appendChild(head);box.appendChild(note);box.appendChild(img);box.appendChild(row);`;
const O_NEW = String.raw`    box.appendChild(head);box.appendChild(img);box.appendChild(note);box.appendChild(row);`;
h = rep(h, O_OLD, O_NEW, 1);

// 3) the website screen keeps the saved question list when it opens
const G_OLD = String.raw`    games:{seconds:g.seconds||30,maxPlayers:g.maxPlayers||10,points:g.points!==false,
      question:g.question||'',questionImage:g.questionImage||'',questionLink:g.questionLink||'',open:!!g.open}`;
const G_NEW = String.raw`    games:{seconds:g.seconds||30,maxPlayers:g.maxPlayers||10,points:g.points!==false,
      question:g.question||'',questionImage:g.questionImage||'',questionLink:g.questionLink||'',open:!!g.open,
      questions:(Array.isArray(g.questions)?g.questions:[]).map(function(q,i){
        return {id:(q&&q.id)||('q'+i+Date.now().toString(36)),text:(q&&q.text)||'',options:(q&&q.options)||[],
                image:(q&&q.image)||'',link:(q&&q.link)||'',correct:(q&&q.correct)||''};
      })}`;
h = rep(h, G_OLD, G_NEW, 1);

if(h.indexOf('questions:(Array.isArray(g.questions)')<0) throw new Error('questions carry missing');
fs.writeFileSync(out,h);
console.log('v45 patch applied.');
