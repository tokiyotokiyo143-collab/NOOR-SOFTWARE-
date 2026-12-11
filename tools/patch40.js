// v40 patch (on the v39 page): one photo on a purchase entry, applied to every
// stock item created from that entry.
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch40.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,70));
  return h.split(from).join(to);
}

// 1) purchase form: entry-level photo state (fresh per entry, pre-filled when editing)
const QL_OLD = String.raw`QL=({state:t,isOwner:e=!0,initialSupplier:r,editingPurchase:a,onSave:n,onClose:i})=>{let[o,s]=Ct("purch:docType"`;
const QL_NEW = String.raw`QL=({state:t,isOwner:e=!0,initialSupplier:r,editingPurchase:a,onSave:n,onClose:i})=>{let __pph=(0,Di.useState)(a?.photo||""),__ppv=__pph[0],__ppset=__pph[1],__pth=(0,Di.useState)(a?.photoThumb||""),__ptv=__pth[0],__ptset=__pth[1];window.__anPurSet=function(p,th){__ppset(p||"");__ptset(th||"")};window.__anPurGet=function(){return {photo:__ppv,thumb:__ptv}};let[o,s]=Ct("purch:docType"`;
h=rep(h,QL_OLD,QL_NEW,1);

// 2) the save payload carries it
const PL_OLD = String.raw`rows:Be,discountAmount:`;
const PL_NEW = String.raw`rows:Be,photo:__ppv||void 0,photoThumb:__ptv||void 0,discountAmount:`;
h=rep(h,PL_OLD,PL_NEW,1);

// 2b) expose the purchase reducer for verification (same style as the other debug hooks)
h=rep(h,'function VL(t,e){','window.__anPurApply=VL;function VL(t,e){',1);

// 3) the reducer puts that photo on every row that has none
const RD_OLD = String.raw`,o=e.rows.filter(y=>y.qty>0&&(y.model.trim().length>0||y.brand.trim().length>0));`;
const RD_NEW = String.raw`,o=e.rows.filter(y=>y.qty>0&&(y.model.trim().length>0||y.brand.trim().length>0));if(e.photo){o=o.map(function(y){return y.photo?y:Object.assign({},y,{photo:e.photo,photoThumb:e.photoThumb||""})});}`;
h=rep(h,RD_OLD,RD_NEW,1);

// 4) a place for the picker in the purchase form, next to Notes
const SLOT_OLD = String.raw`(0,H.jsx)("input",{type:"text",value:y,onChange:U=>b(U.target.value),placeholder:"Notes (optional)"`;
const SLOT_NEW = String.raw`(0,H.jsx)("div",{id:"anPurPhotoSlot",style:{marginTop:"10px"}}),(0,H.jsx)("input",{type:"text",value:y,onChange:U=>b(U.target.value),placeholder:"Notes (optional)"`;
h=rep(h,SLOT_OLD,SLOT_NEW,1);

// 5) the picker itself
const UI = String.raw`/* Purchase entry photo: one image for every model in this entry */
(function(){
  function el(tag,css,txt){var e=document.createElement(tag);if(css)e.style.cssText=css;if(txt!=null)e.textContent=txt;return e}
  function shrink(file,cb){
    var rd=new FileReader();
    rd.onload=function(){
      var im=new Image();
      im.onload=function(){
        function one(max,q){
          var r=Math.min(1,max/Math.max(im.width,im.height)),w=Math.max(1,Math.round(im.width*r)),ht=Math.max(1,Math.round(im.height*r));
          var c=document.createElement('canvas');c.width=w;c.height=ht;
          var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,ht);g.drawImage(im,0,0,w,ht);
          return c.toDataURL('image/jpeg',q);
        }
        cb({photo:one(900,0.86),thumb:one(300,0.8)});
      };
      im.onerror=function(){cb(null)};
      im.src=rd.result;
    };
    rd.onerror=function(){cb(null)};
    rd.readAsDataURL(file);
  }
  function pick(camera){
    var inp=document.createElement('input');inp.type='file';inp.accept='image/*';
    if(camera)inp.setAttribute('capture','environment');
    inp.style.cssText='position:fixed;width:1px;height:1px;opacity:0';
    document.body.appendChild(inp);
    inp.addEventListener('change',function(){
      var f=inp.files&&inp.files[0];
      try{inp.remove()}catch(e){}
      if(!f)return;
      shrink(f,function(p){
        if(!p||!window.__anPurSet){return}
        window.__anPurSet(p.photo,p.thumb);paint();
      });
    });
    inp.click();
  }
  var box=null,img=null,note=null;
  function paint(){
    if(!img)return;
    var cur=(window.__anPurGet&&window.__anPurGet())||{};
    if(cur.photo){img.src=cur.photo;img.style.display='block';if(note)note.textContent='One photo for every model in this entry.'}
    else{img.removeAttribute('src');img.style.display='none';if(note)note.textContent='Add one photo for this entry - it goes on every model in it.'}
  }
  function build(slot){
    slot.setAttribute('data-built','1');
    box=el('div','border:1px solid var(--border-subtle,#2a2a33);border-radius:14px;padding:10px;background:var(--bg-elevated,#16161c)');
    var head=el('div','font:700 11px/1.2 inherit;color:var(--text-secondary,#b9b9c6);letter-spacing:.02em','PURCHASE PHOTO');
    note=el('div','font:400 11px/1.3 inherit;color:var(--text-muted,#8b8b99);margin-top:3px','');
    img=el('img','display:none;margin-top:8px;max-height:120px;border-radius:10px;border:1px solid var(--border-subtle,#2a2a33)');
    var row=el('div','display:flex;gap:6px;margin-top:8px;flex-wrap:wrap');
    function btn(label,primary,fn){
      var b=el('button',(primary?'background:#FF1F8E;color:#fff;':'background:transparent;color:var(--text-secondary,#b9b9c6);border:1px solid var(--border-subtle,#2a2a33);')+'border:0;border-radius:10px;padding:8px 12px;font:700 11px/1 inherit;min-height:36px',label);
      if(!primary)b.style.border='1px solid var(--border-subtle,#2a2a33)';
      b.type='button';b.addEventListener('click',fn);row.appendChild(b);return b;
    }
    btn('Camera',true,function(){pick(true)});
    btn('Gallery',false,function(){pick(false)});
    btn('Remove',false,function(){if(window.__anPurSet){window.__anPurSet('','')}paint()});
    box.appendChild(head);box.appendChild(note);box.appendChild(img);box.appendChild(row);
    slot.appendChild(box);paint();
  }
  function tick(){
    var slot=document.getElementById('anPurPhotoSlot');
    if(!slot)return;
    if(slot.getAttribute('data-built')!=='1')build(slot);else paint();
  }
  setInterval(tick,1200);tick();
})();`;
const BODY='</body>';
const bi=h.lastIndexOf(BODY);
if(bi<0) throw new Error('body end not found');
h=h.slice(0,bi)+'<script>'+UI+'</script>\n'+h.slice(bi);

if(h.indexOf('__anPurSet')<0) throw new Error('picker hook missing');
if(h.indexOf('anPurPhotoSlot')<0) throw new Error('slot missing');
if(h.indexOf('if(e.photo){o=o.map(')<0) throw new Error('reducer merge missing');
fs.writeFileSync(out,h);
console.log('v40 patch applied.');
