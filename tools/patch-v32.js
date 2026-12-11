// v32 patch (on the v31 page): Website menu screen for the owner. Approved scope only.
// His ask (Dec 12): a Website entry in the app menu, owner only, with the settings he controls
// (shop name, address line, logo, banner line and image, accent colour presets, UPI QR and UPI ID,
// delivery charge, per-item cash-on-delivery), the site link with a copy button, stats read from
// his own data, and a games settings screen that saves.
// What this does:
//  - Adds a "Website" item to the app menu, built inside the owner-only block, so a staff account
//    never sees it.
//  - Opens a full-screen Website screen: stats from his own items and bills (products live, stock
//    pieces, items sold) plus orders / pending / cancelled showing 0 with a plain line saying they
//    stay 0 until the site is live. Shop settings, accent presets, logo, banner and UPI QR uploads,
//    the per-item COD switch, and a Games tab (seconds, max players, points, question, image link,
//    extra link, open switch) that saves.
//  - Everything saves through the app's own state setter, so the values land in his synced shop
//    settings and reach his other devices.
// Not in this build: the public catalogue write (needs a Firestore rule that is not published yet)
// and the game itself. Nothing else changes: no other screen, no billing maths, no theme change.
const fs=require('fs');
const [src,out]=process.argv.slice(2);
let h=fs.readFileSync(src,'utf8');
function rep(a,b){const n=h.split(a).length-1;if(n!==1)throw new Error('anchor x'+n+': '+a.slice(0,70));h=h.replace(a,b);}

// (1) Expose the app's own state setter so the Website screen saves through the normal path
// (which persists and syncs to the cloud).
rep('window.__noorShopDaySet=(U,be)=>{',
    'window.__anSetState=vr;window.__noorShopDaySet=(U,be)=>{');

// (2) Owner-only "Website" entry in the app menu, next to Companies.
rep('...(me?[{id:"__co",label:"Companies",icon:lw}]:[])].filter(U=>U.id[0]==="_"||zt(U.id))',
    '...(me?[{id:"__co",label:"Companies",icon:lw}]:[]),...(me?[{id:"__website",label:"Website",icon:lw}]:[])].filter(U=>U.id[0]==="_"||zt(U.id))');

// (3) Menu tap opens the Website screen.
rep('if(U==="__co"){et(!1),window.__anCo&&window.__anCo();return}',
    'if(U==="__co"){et(!1),window.__anCo&&window.__anCo();return}if(U==="__website"){et(!1),window.__anWeb&&window.__anWeb.open(t);return}');

// (4) The screen itself, as its own script block at the end of the page.
const OVERLAY=String.raw`/* ===== v32: Website menu screen (owner only) ===== */
(function(){
'use strict';
var DEF_LINK='https://tokiyotokiyo143-collab.github.io/annoor-shop-preview/';
var S=null, D=null, tab='shop', q='', host=null;

function esc(v){return String(v==null?'':v).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function num(v,d){v=+v;return isFinite(v)?v:(d||0)}
function inr(n){return '\u20B9'+Math.round((+n||0)).toLocaleString('en-IN')}
function isOwner(st){
  try{
    var us=(st.settings&&st.settings.users)||[], id=st.settings&&st.settings.activeUserId;
    var u=null; for(var i=0;i<us.length;i++) if(us[i].id===id) u=us[i];
    if(u) return u.role==='owner';
    for(var j=0;j<us.length;j++) if(us[j].role==='owner') return false;
    return true;
  }catch(e){return false}
}
function mk(tag,css,html){var e=document.createElement(tag);if(css)e.style.cssText=css;if(html!=null)e.innerHTML=html;return e}
function val(id){var e=document.getElementById(id);return e?e.value:''}
function setv(id,v){var e=document.getElementById(id);if(e)e.value=v}

function stats(){
  var items=(S.items||[]).filter(function(i){return !i.isService});
  var pieces=0, withPhoto=0;
  items.forEach(function(i){pieces+=num(i.pieces);if(i.photo||i.photoThumb)withPhoto++});
  var sold=0, bills=0;
  (S.invoices||[]).forEach(function(v){
    if(v.status!=='active')return;
    var dt=v.docType||'invoice';
    if(dt!=='invoice'&&dt!=='return')return;
    bills++; var sign=dt==='return'?-1:1;
    (v.items||[]).forEach(function(li){sold+=sign*num(li.qty)});
  });
  return {skus:items.length,pieces:pieces,live:withPhoto,bills:bills,sold:sold};
}

function field(label,id,value,ph,type){
  return '<div style="margin-top:12px">'+
    '<label style="display:block;font:700 12px/1.2 inherit;color:var(--text-secondary,#aaa);margin-bottom:6px">'+esc(label)+'</label>'+
    '<input id="'+id+'" type="'+(type||'text')+'" value="'+esc(value)+'" placeholder="'+esc(ph||'')+'" style="width:100%;box-sizing:border-box;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:11px 12px;font:400 14px/1.2 inherit">'+
  '</div>';
}
function card(title,inner){
  return '<div style="margin-top:14px;padding:14px;border-radius:16px;border:1px solid var(--border-subtle,#333);background:var(--bg-card-solid,#0E0E12)">'+
    '<div style="font:900 12px/1 inherit;letter-spacing:.06em;text-transform:uppercase;color:var(--text-secondary,#aaa);margin-bottom:4px">'+esc(title)+'</div>'+inner+'</div>';
}
function btn(label,id,primary){
  return '<button type="button" id="'+id+'" style="min-height:42px;padding:0 14px;border-radius:12px;border:1px solid '+(primary?'transparent':'var(--border-subtle,#333)')+';background:'+(primary?'var(--accent,#FF1F8E)':'var(--bg-input,#111)')+';color:'+(primary?'#fff':'var(--text-primary,#fff)')+';font:800 13px/1 inherit;cursor:pointer">'+esc(label)+'</button>';
}
function imgRow(label,id,data,size){
  return '<div style="margin-top:12px">'+
    '<label style="display:block;font:700 12px/1.2 inherit;color:var(--text-secondary,#aaa);margin-bottom:6px">'+esc(label)+'</label>'+
    '<div style="display:flex;align-items:center;gap:12px">'+
      '<div id="'+id+'_box" style="width:'+size+'px;height:'+size+'px;border-radius:14px;border:1px dashed var(--border-subtle,#333);background:var(--bg-input,#111);display:flex;align-items:center;justify-content:center;overflow:hidden;flex:none">'+
        (data?'<img src="'+esc(data)+'" style="width:100%;height:100%;object-fit:cover">':'<span style="font:800 20px/1 inherit;color:var(--accent,#FF1F8E)">+</span>')+
      '</div>'+
      '<div style="display:flex;flex-direction:column;gap:8px">'+btn('Upload',id+'_up')+btn('Remove',id+'_rm')+
        '<input type="file" accept="image/*" id="'+id+'_file" style="position:absolute;width:1px;height:1px;opacity:0;overflow:hidden"></div>'+
    '</div>'+
  '</div>';
}

function paint(){
  var st=stats();
  var body='';
  if(tab==='shop'){
    body+=
      card('Shop site link',
        '<div style="display:flex;gap:8px;margin-top:8px">'+
          '<input id="w_link" type="text" value="'+esc(D.link)+'" style="flex:1;min-width:0;box-sizing:border-box;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:11px 12px;font:400 13px/1.2 inherit">'+
          btn('Copy','w_copy',true)+
        '</div>'+
        '<div style="font:400 11px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:8px">This is the link customers open. Change it when the site moves.</div>')+
      card('Shop details',
        field('Shop name','w_name',D.name,'e.g. AN-NOOR Mobile Service Point')+
        field('Address line','w_addr',D.address,'e.g. Salem Junction, Post Office Main Road')+
        field('Banner line','w_banner',D.banner,'e.g. All models available - call 8015563261')+
        field('Delivery charge (\u20B9)','w_deliv',D.delivery,'0','text')+
        field('UPI ID','w_upi',D.upi,'e.g. shop@upi')+
        imgRow('Shop logo','w_logo',D.logo,64)+
        imgRow('Banner image','w_bimg',D.bannerImg,72)+
        imgRow('UPI QR image','w_qr',D.qr,64))+
      card('Accent colour',
        '<div id="w_acc" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px">'+
          ['#FF1F8E','#22D3EE','#F59E0B','#10B981','#8B5CF6','#EF4444'].map(function(c){
            var on=c.toLowerCase()===String(D.accent).toLowerCase();
            return '<button type="button" data-acc="'+c+'" style="width:40px;height:40px;border-radius:12px;border:2px solid '+(on?'#fff':'transparent')+';background:'+c+';cursor:pointer"></button>';
          }).join('')+
        '</div>')+
      card('Cash on delivery',
        '<div style="font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:6px">Turn COD on only for the items you can deliver with cash on delivery.</div>'+
        '<input id="w_q" type="text" value="'+esc(q)+'" placeholder="Search model, colour or brand" style="width:100%;box-sizing:border-box;margin-top:10px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:10px 12px;font:400 13px/1.2 inherit">'+
        '<div id="w_list" style="margin-top:10px;max-height:280px;overflow:auto"></div>');
  } else {
    var g=D.games;
    body+=
      card('Game settings',
        field('Seconds per question','g_sec',g.seconds,'30','text')+
        field('Max players','g_players',g.maxPlayers,'10','text')+
        '<div style="margin-top:12px;display:flex;align-items:center;gap:10px">'+
          '<input type="checkbox" id="g_points" '+(g.points?'checked':'')+' style="width:20px;height:20px;accent-color:#FF1F8E">'+
          '<label for="g_points" style="font:700 13px/1.2 inherit;color:var(--text-primary,#fff)">Show points</label>'+
        '</div>'+
        '<div style="margin-top:12px;display:flex;align-items:center;gap:10px">'+
          '<input type="checkbox" id="g_open" '+(g.open?'checked':'')+' style="width:20px;height:20px;accent-color:#FF1F8E">'+
          '<label for="g_open" style="font:700 13px/1.2 inherit;color:var(--text-primary,#fff)">Game open on the website</label>'+
        '</div>')+
      card('Question',
        '<textarea id="g_q" placeholder="Type the question customers will see" style="width:100%;box-sizing:border-box;margin-top:8px;min-height:88px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);padding:11px 12px;font:400 14px/1.4 inherit">'+esc(g.question)+'</textarea>'+
        field('Question image link (optional)','g_img',g.questionImage,'https://...')+
        field('Extra link (optional)','g_link',g.questionLink,'https://...')+
        '<div style="font:400 11px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:8px">Question upload with image is kept as a link for now - the game itself is not built yet.</div>');
  }
  var head=
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px">'+
      '<div><div style="font:900 19px/1.1 inherit;color:var(--text-primary,#fff)">Website</div>'+
      '<div style="font:400 12px/1.3 inherit;color:var(--text-muted,#8e929e);margin-top:3px">Owner only</div></div>'+
      '<button type="button" id="w_close" style="width:40px;height:40px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);font:800 16px/1 inherit;cursor:pointer">\u00D7</button>'+
    '</div>'+
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px">'+
      [['Products live',st.live],['Stock pieces',st.pieces],['Items sold',st.sold]].map(function(x){
        return '<div style="border-radius:14px;border:1px solid var(--border-subtle,#333);background:var(--bg-card-solid,#0E0E12);padding:10px">'+
          '<div style="font:900 18px/1 inherit;color:var(--accent,#FF1F8E)">'+esc(x[1])+'</div>'+
          '<div style="font:600 10px/1.3 inherit;color:var(--text-muted,#8e929e);margin-top:4px">'+esc(x[0])+'</div></div>';
      }).join('')+
    '</div>'+
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px">'+
      [['Orders',0],['Pending',0],['Cancelled',0]].map(function(x){
        return '<div style="border-radius:14px;border:1px solid var(--border-subtle,#333);background:var(--bg-card-solid,#0E0E12);padding:10px">'+
          '<div style="font:900 18px/1 inherit;color:var(--text-primary,#fff)">'+esc(x[1])+'</div>'+
          '<div style="font:600 10px/1.3 inherit;color:var(--text-muted,#8e929e);margin-top:4px">'+esc(x[0])+'</div></div>';
      }).join('')+
    '</div>'+
    '<div style="font:400 11px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:8px">Orders, pending and cancelled show 0 until the shop site is live and taking orders.</div>'+
    '<div style="display:flex;gap:8px;margin-top:14px">'+
      '<button type="button" data-tab="shop" style="flex:1;min-height:40px;border-radius:12px;border:1px solid '+(tab==='shop'?'transparent':'var(--border-subtle,#333)')+';background:'+(tab==='shop'?'var(--accent,#FF1F8E)':'var(--bg-input,#111)')+';color:#fff;font:800 13px/1 inherit;cursor:pointer">Shop</button>'+
      '<button type="button" data-tab="games" style="flex:1;min-height:40px;border-radius:12px;border:1px solid '+(tab==='games'?'transparent':'var(--border-subtle,#333)')+';background:'+(tab==='games'?'var(--accent,#FF1F8E)':'var(--bg-input,#111)')+';color:#fff;font:800 13px/1 inherit;cursor:pointer">Games</button>'+
    '</div>';
  host.innerHTML=
    '<div style="position:fixed;inset:0;z-index:2147483600;background:var(--bg-app,#0b0b0f);display:flex;flex-direction:column">'+
      '<div style="padding:16px 16px 10px">'+head+'</div>'+
      '<div id="w_body" style="flex:1;overflow-y:auto;padding:0 16px 90px">'+body+'</div>'+
      '<div style="position:absolute;left:0;right:0;bottom:0;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(to top,var(--bg-app,#0b0b0f) 60%,transparent);display:flex;gap:8px">'+
        '<div style="flex:1"></div>'+btn('Save','w_save',true)+
      '</div>'+
    '</div>';
  wire();
}

function refreshList(){
  var box=document.getElementById('w_list'); if(!box)return;
  var s=(q||'').trim().toLowerCase();
  var items=(S.items||[]).filter(function(i){return !i.isService});
  if(s)items=items.filter(function(i){return (String(i.model||'')+' '+String(i.color||'')+' '+String(i.brand||'')+' '+String(i.category||'')).toLowerCase().indexOf(s)>=0});
  var shown=items.slice(0,60);
  box.innerHTML=shown.length? shown.map(function(i){
    var on=!!(D.cod[i.id]);
    return '<label style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--border-subtle,#222)">'+
      '<input type="checkbox" data-cod="'+esc(i.id)+'" '+(on?'checked':'')+' style="width:20px;height:20px;accent-color:#FF1F8E;flex:none">'+
      '<span style="flex:1;min-width:0;font:600 12px/1.35 inherit;color:var(--text-primary,#fff)">'+esc([i.model,i.color,i.brand].filter(Boolean).join(' \u00B7 '))+
      '<span style="display:block;font:400 11px/1.3 inherit;color:var(--text-muted,#8e929e)">'+esc(i.category||'')+' \u00B7 '+inr(i.sellingPrice)+' \u00B7 '+num(i.pieces)+' pc</span></span>'+
    '</label>';
  }).join('') : '<div style="font:400 12px/1.4 inherit;color:var(--text-muted,#8e929e);padding:8px 0">No items match.</div>';
  if(items.length>shown.length)box.innerHTML+='<div style="font:400 11px/1.4 inherit;color:var(--text-muted,#8e929e);padding:8px 0">Showing first '+shown.length+' of '+items.length+' - type to narrow it down.</div>';
  box.querySelectorAll('input[data-cod]').forEach(function(cb){
    cb.addEventListener('change',function(){var id=cb.getAttribute('data-cod');if(cb.checked)D.cod[id]=true;else delete D.cod[id]});
  });
}

function pickImage(cb,maxDim,capChars){
  var inp=document.createElement('input');inp.type='file';inp.accept='image/*';
  inp.style.cssText='position:fixed;width:1px;height:1px;opacity:0';
  document.body.appendChild(inp);
  inp.addEventListener('change',function(){
    var f=inp.files&&inp.files[0]; try{inp.value=''}catch(e){}
    if(!f){inp.remove();return}
    var rd=new FileReader();
    rd.onload=function(){
      var im=new Image();
      im.onload=function(){
        try{
          var sc=Math.min(1,maxDim/Math.max(im.width||1,im.height||1));
          var cv=document.createElement('canvas');
          cv.width=Math.max(1,Math.round((im.width||1)*sc)); cv.height=Math.max(1,Math.round((im.height||1)*sc));
          var cx=cv.getContext('2d'); cx.fillStyle='#fff'; cx.fillRect(0,0,cv.width,cv.height); cx.drawImage(im,0,0,cv.width,cv.height);
          var qy=0.82,du=cv.toDataURL('image/jpeg',qy),g=0;
          while(du.length>capChars&&qy>0.4&&g<10){qy-=0.06;du=cv.toDataURL('image/jpeg',qy);g++}
          cb(du);
        }catch(e){}
        inp.remove();
      };
      im.onerror=function(){inp.remove()};
      im.src=String(rd.result||'');
    };
    rd.readAsDataURL(f);
  });
  inp.click();
}

function wire(){
  var c=document.getElementById('w_close'); if(c)c.addEventListener('click',close);
  host.querySelectorAll('[data-tab]').forEach(function(b){b.addEventListener('click',function(){grab();tab=b.getAttribute('data-tab');paint();refreshList()})});
  host.querySelectorAll('[data-acc]').forEach(function(b){b.addEventListener('click',function(){grab();D.accent=b.getAttribute('data-acc');paint();refreshList()})});
  var cp=document.getElementById('w_copy');
  if(cp)cp.addEventListener('click',function(){
    var v=val('w_link')||D.link; D.link=v;
    var done=function(){cp.textContent='Copied';setTimeout(function(){cp.textContent='Copy'},1200)};
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(v).then(done).catch(fallback)}else fallback();
    function fallback(){try{var t=document.createElement('textarea');t.value=v;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();done()}catch(e){}}
  });
  var lq=document.getElementById('w_q');
  if(lq)lq.addEventListener('input',function(){q=lq.value;refreshList()});
  [['w_logo','logo',256],['w_bimg','bannerImg',800],['w_qr','qr',380]].forEach(function(cfg){
    var up=document.getElementById(cfg[0]+'_up'), rm=document.getElementById(cfg[0]+'_rm'), box=document.getElementById(cfg[0]+'_box');
    if(up)up.addEventListener('click',function(){pickImage(function(du){grab();D[cfg[1]]=du;paint();refreshList()},cfg[2],140000)});
    if(rm)rm.addEventListener('click',function(){grab();D[cfg[1]]='';paint();refreshList()});
  });
  var sv=document.getElementById('w_save'); if(sv)sv.addEventListener('click',save);
  refreshList();
}

function grab(){
  if(!D)return;
  if(tab==='shop'){
    var v;
    v=document.getElementById('w_link'); if(v)D.link=v.value.trim();
    v=document.getElementById('w_name'); if(v)D.name=v.value;
    v=document.getElementById('w_addr'); if(v)D.address=v.value;
    v=document.getElementById('w_banner'); if(v)D.banner=v.value;
    v=document.getElementById('w_deliv'); if(v)D.delivery=v.value;
    v=document.getElementById('w_upi'); if(v)D.upi=v.value.trim();
  }else{
    var g=D.games;
    var e;
    e=document.getElementById('g_sec'); if(e)g.seconds=Math.max(5,Math.min(600,num(e.value,30)));
    e=document.getElementById('g_players'); if(e)g.maxPlayers=Math.max(1,Math.min(200,num(e.value,10)));
    e=document.getElementById('g_points'); if(e)g.points=!!e.checked;
    e=document.getElementById('g_open'); if(e)g.open=!!e.checked;
    e=document.getElementById('g_q'); if(e)g.question=e.value;
    e=document.getElementById('g_img'); if(e)g.questionImage=e.value.trim();
    e=document.getElementById('g_link'); if(e)g.questionLink=e.value.trim();
  }
}

function save(){
  grab();
  var website={
    link:D.link||DEF_LINK, bannerLine:D.banner||'', bannerImage:D.bannerImg||'',
    accent:D.accent||'#FF1F8E', deliveryCharge:num(D.delivery,0),
    cod:D.cod||{}, updatedAt:new Date().toISOString()
  };
  var games=D.games||{};
  if(!window.__anSetState){toast('Could not save - open this from the app menu.');return}
  window.__anSetState(function(s){
    var st=Object.assign({},s);
    st.settings=Object.assign({},s.settings,{
      shopName:D.name||s.settings.shopName,
      address:D.address||s.settings.address,
      upiId:D.upi||s.settings.upiId,
      logoDataUrl:D.logo||s.settings.logoDataUrl,
      upiQrDataUrl:D.qr||s.settings.upiQrDataUrl,
      website:website,
      games:games
    });
    S=st;
    return st;
  });
  toast('Website settings saved');
}

function toast(msg){
  var t=document.getElementById('w_toast');
  if(!t){t=document.createElement('div');t.id='w_toast';t.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:96px;z-index:2147483601;background:#0E0E12;color:#fff;border:1px solid #FF1F8E;border-radius:14px;padding:10px 16px;font:700 13px/1.2 inherit;max-width:88%';document.body.appendChild(t)}
  t.textContent=msg; t.style.display='block';
  clearTimeout(t.__h); t.__h=setTimeout(function(){t.style.display='none'},1800);
}

function open(state){
  if(!state||!state.settings){toast('Open this from the app menu.');return}
  if(!isOwner(state)){toast('Only the shop owner can open Website settings.');return}
  S=state;
  var s=state.settings||{}, w=s.website||{}, g=s.games||{};
  D={
    link:w.link||DEF_LINK, name:w.shopName||s.shopName||'', address:w.address||s.address||'',
    banner:w.bannerLine||'', bannerImg:w.bannerImage||'', accent:w.accent||'#FF1F8E',
    delivery:w.deliveryCharge!=null?w.deliveryCharge:0, upi:w.upiId||s.upiId||'',
    logo:s.logoDataUrl||'', qr:s.upiQrDataUrl||'', cod:Object.assign({},w.cod||{}),
    games:{seconds:g.seconds||30,maxPlayers:g.maxPlayers||10,points:g.points!==false,
      question:g.question||'',questionImage:g.questionImage||'',questionLink:g.questionLink||'',open:!!g.open}
  };
  q=''; tab='shop';
  if(!host){host=document.createElement('div');host.id='anweb';document.body.appendChild(host)}
  paint(); refreshList();
}
function close(){ if(host)host.innerHTML=''; }

window.__anWeb={open:open,close:close};
})();
`;
rep('</body>', '<script>\n'+OVERLAY+'\n</script>\n</body>');

fs.writeFileSync(out,h);
console.log('v32 patch applied: Website menu screen (owner only) + games settings.');
