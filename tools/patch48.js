// v48 patch (on the v47 page): the purchase photo control is a single small camera
// icon (thumbnail when a photo is set) that opens a tiny Gallery / Camera / Remove sheet.
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch48.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');

// 1) rebuild the tile as one icon button
const S = "    box=el('div','display:flex;align-items:center;gap:8px;flex-wrap:wrap;";
const i = h.indexOf(S);
if(i < 0) throw new Error('tile start not found');
const E = "    slot.appendChild(box);paint();";
const j = h.indexOf(E, i);
if(j < 0) throw new Error('tile end not found');
const NEW = [
"    box=el('div','display:flex;align-items:center;gap:8px');",
"    var icon=el('button','width:44px;height:44px;flex:none;border-radius:12px;border:1px solid var(--border-subtle,#2a2a33);background:var(--bg-elevated,#16161c);display:flex;align-items:center;justify-content:center;padding:0;background-size:cover;background-position:center;color:var(--accent,#FF1F8E);cursor:pointer');",
"    icon.type='button';icon.setAttribute('aria-label','Purchase photo');",
"    icon.innerHTML='<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z\"></path><circle cx=\"12\" cy=\"13\" r=\"4\"></circle></svg>';",
"    icon.addEventListener('click',function(){sheet()});",
"    img=icon;note=null;",
"    box.appendChild(icon);",
""].join("\n");
h = h.slice(0, i) + NEW + h.slice(j);

// 2) paint: thumbnail in place of the icon when a photo is set
const P_OLD = h.slice(h.indexOf("  function paint(){"), h.indexOf("  function build(slot){"));
const P_NEW = [
"  function paint(){",
"    if(!img)return;",
"    var cur=(window.__anPurGet&&window.__anPurGet())||{};",
"    if(cur.photo){",
"      img.style.backgroundImage='url('+cur.photo+')';",
"      img.style.backgroundSize='cover';img.style.backgroundPosition='center';",
"      img.style.borderStyle='solid';img.innerHTML='';",
"    }else{",
"      img.style.backgroundImage='none';",
"      img.style.borderStyle='solid';",
"      img.innerHTML='<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z\"></path><circle cx=\"12\" cy=\"13\" r=\"4\"></circle></svg>';",
"    }",
"  }",
"  function sheet(){",
"    var old=document.getElementById('anPurPhSheet');if(old)old.remove();",
"    var host=el('div','position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center');",
"    host.id='anPurPhSheet';",
"    var panel=el('div','width:100%;max-width:520px;background:var(--bg-card-solid,#0E0E12);border:1px solid var(--border-subtle,#2a2a33);border-radius:20px 20px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom))');",
"    var t=el('div','font:800 14px/1.2 inherit;color:var(--text-primary,#fff);margin-bottom:10px','Purchase photo');",
"    panel.appendChild(t);",
"    function opt(label,fn,primary){",
"      var b=el('button','width:100%;min-height:48px;border-radius:14px;margin-top:8px;font:800 14px/1 inherit;border:1px solid var(--border-subtle,#2a2a33);'+(primary?'background:#FF1F8E;color:#fff;border-color:transparent;':'background:transparent;color:var(--text-primary,#fff);'),label);",
"      b.type='button';b.addEventListener('click',fn);panel.appendChild(b);",
"    }",
"    opt('Gallery',function(){host.remove();pick(false)});",
"    opt('Camera',function(){host.remove();pick(true)});",
"    opt('Remove',function(){host.remove();if(window.__anPurSet)window.__anPurSet('','');paint()});",
"    var c=el('button','width:100%;min-height:44px;border-radius:14px;margin-top:8px;font:700 13px/1 inherit;border:0;background:transparent;color:var(--text-muted,#8b8b99)','Cancel');",
"    c.type='button';c.addEventListener('click',function(){host.remove()});panel.appendChild(c);",
"    host.appendChild(panel);",
"    host.addEventListener('click',function(e){if(e.target===host)host.remove()});",
"    document.body.appendChild(host);",
"  }",
""].join("\n");
h = h.slice(0, h.indexOf("  function paint(){")) + P_NEW + h.slice(h.indexOf("  function build(slot){"));

// 3) row cells: explicit 1fr/1fr placement so each input owns exactly half
const ROW_OLD = "(0,H.jsxs)(\"div\",{style:{display:\"grid\",gridTemplateColumns:\"minmax(0,1fr) minmax(0,1fr)\",gap:\"10px\",width:\"100%\"},children:[(0,H.jsx)(au,{value:U.model,onChange:Be=>Dn(U.id,\"model\",Be),options:tg(t.items,U.brand),ariaLabel:`Row ${be+1} model`,placeholder:\"Model Name *\",style:{minWidth:0,width:\"100%\",boxSizing:\"border-box\",overflow:\"hidden\",textOverflow:\"ellipsis\"},className:\"min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 text-xs text-[var(--text-primary)]\"}),(0,H.jsx)(\"input\",{type:\"text\",value:U.color,onChange:Be=>Dn(U.id,\"color\",Be.target.value),placeholder:\"Color\",style:{minWidth:0,width:\"100%\",boxSizing:\"border-box\",overflow:\"hidden\",textOverflow:\"ellipsis\"},className:\"min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 text-xs text-[var(--text-primary)]\"}),";
const ROW_NEW = "(0,H.jsxs)(\"div\",{style:{display:\"grid\",gridTemplateColumns:\"1fr 1fr\",gap:\"10px\",width:\"100%\"},children:[(0,H.jsx)(au,{value:U.model,onChange:Be=>Dn(U.id,\"model\",Be),options:tg(t.items,U.brand),ariaLabel:`Row ${be+1} model`,placeholder:\"Model Name *\",style:{gridColumn:\"1\",minWidth:0,width:\"100%\",maxWidth:\"100%\",boxSizing:\"border-box\",overflow:\"hidden\",textOverflow:\"ellipsis\"},className:\"min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 text-xs text-[var(--text-primary)]\"}),(0,H.jsx)(\"input\",{type:\"text\",value:U.color,onChange:Be=>Dn(U.id,\"color\",Be.target.value),placeholder:\"Color\",style:{gridColumn:\"2\",minWidth:0,width:\"100%\",maxWidth:\"100%\",boxSizing:\"border-box\",overflow:\"hidden\",textOverflow:\"ellipsis\"},className:\"min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 text-xs text-[var(--text-primary)]\"})";
if(h.split(ROW_OLD).length-1 !== 1) throw new Error('row anchor count');
h = h.split(ROW_OLD).join(ROW_NEW);

if(h.indexOf('anPurPhSheet')<0) throw new Error('sheet missing');
fs.writeFileSync(out,h);
console.log('v48 patch applied.');
