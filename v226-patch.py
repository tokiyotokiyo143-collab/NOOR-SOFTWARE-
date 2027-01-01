import sys, re

src, out = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8', errors='replace').read()
problems = []

def rep(old, new, label):
    global s
    c = s.count(old)
    if c != 1:
        problems.append('%s: expected 1, found %d' % (label, c))
        return
    s = s.replace(old, new)

HELPERS = r"""window.__anPhUrl=function(x){return typeof x==='string'?x:((x&&(x.photo||x.src||x.dataUrl))||'')};
window.__anPhKey=function(u){var h=2166136261;for(var i=0;i<u.length;i++){h^=u.charCodeAt(i);h=Math.imul(h,16777619)}return u.length+'-'+(h>>>0).toString(36)};
/* v224: this helper must never take the name __anPhMerge - the app already has a
   function of that name that merges the whole shop state, and shadowing it stopped the
   app at startup. It is also shape-tolerant: stored data may hold a single photo object,
   a map keyed by name, or nothing at all. */
window.__anPhPhotoMerge=function(lists,removed){
  var gone={},seen={},out=[];
  if(!Array.isArray(removed))removed=(removed&&typeof removed==='object')?Object.keys(removed):[];
  if(!Array.isArray(lists))lists=(lists==null)?[]:[lists];
  removed.forEach(function(k){if(k!=null)gone[String(k)]=1});
  lists.forEach(function(l){
    if(!Array.isArray(l))l=(l==null)?[]:(typeof l==='object'?[l]:[]);
    l.forEach(function(x){
    var u=window.__anPhUrl(x);
    if(typeof u!=='string'||u.length<9)return;
    var k=window.__anPhKey(u);
    if(gone[k]||seen[k])return;
    seen[k]=1;
    out.push({photo:u,photoThumb:(x&&x.photoThumb)||''});
    });
  });
  return out;
};
window.__anPhCommit=function(id,add,remove,userPick){
  id=String(id);
  return MW().then(function(db){return new Promise(function(res,rej){
    var tx=db.transaction('photos','readwrite'),os=tx.objectStore('photos'),rec;
    var rq=os.get(id);
    rq.onsuccess=function(){
      var old=rq.result||{};
      var base=Array.isArray(old.photos)?old.photos:((old.photos&&typeof old.photos==='object')?Object.keys(old.photos).map(function(k){return old.photos[k]}):(old.photo?[old]:[]));
      var removed=Array.isArray(old.removed)?old.removed.slice():((old.removed&&typeof old.removed==='object')?Object.keys(old.removed):[]);
      if(userPick)(Array.isArray(add)?add:(add?[add]:[])).forEach(function(x){
        var k=window.__anPhKey(window.__anPhUrl(x));
        removed=removed.filter(function(r){return r!==k});
      });
      (Array.isArray(remove)?remove:(remove?[remove]:[])).forEach(function(x){
        var u=window.__anPhUrl(x);if(u)removed.push(window.__anPhKey(u));
      });
      var all=window.__anPhPhotoMerge([base,add],removed);
      rec={photos:all,photo:all.length?all[0].photo:'',photoThumb:all.length?all[0].photoThumb:'',removed:removed};
      os.put(rec,id);
    };
    tx.oncomplete=function(){window.__anPhCache=window.__anPhCache||{};window.__anPhCache[id]=rec;res(rec)};
    tx.onerror=tx.onabort=function(){rej(tx.error)};
  })});
};
"""

NEW_MIGRATE = r"""window.__anPhMigrate=function(){
  if(window.__anPhMigrated)return 0;
  var st=(typeof window.__anStateGet==='function')?window.__anStateGet():null;
  if(!st||!Array.isArray(st.items))return 0;
  window.__anPhMigrated=1;
  st.items.forEach(function(it){
    if(!it||!it.id)return;
    var rec=(Array.isArray(it.photos)&&it.photos.length)?it.photos.slice():[];
    if(!rec.length&&it.photo)rec=[{photo:it.photo,photoThumb:it.photoThumb||''}];
    if(!rec.length)return;
    window.__anPhCommit(it.id,rec,[],false).then(function(r){
      window.__anSetStateSoon(function(prev){
        return Object.assign({},prev,{items:(prev.items||[]).map(function(x){
          if(!x||String(x.id)!==String(it.id))return x;
          var n=Object.assign({},x);
          delete n.photo;delete n.photos;delete n.photoThumb;
          n.hasPhoto=r.photos.length>0;n.photoCount=Math.min(5,r.photos.length);
          return n;
        })});
      });
    }).catch(function(){window.__anPhMigrated=0});
  });
  return 0;
};"""

anchor = 'window.__anPhMigrate=function(){'
if s.count(anchor) != 1:
    problems.append('migrate anchor count %d' % s.count(anchor))
else:
    # v223: the previous migrate body stays exactly as it was, renamed and never called,
    # so its braces still close and nothing of the shipped code is lost. The new one runs.
    s = s.replace(anchor, HELPERS + NEW_MIGRATE + '\nwindow.__anPhMigrateOld=function(){', 1)

rep("""__anWPhotosToItem=function(id,list){
  try{""",
    """__anWPhotosToItem=function(id,list){
  try{
    window.__anPhCommit(id,list||[],[],false).catch(function(){window.__noorToast&&window.__noorToast('Photo not saved. Add it again.')});""",
    'photosToItem commit')

rep('__anWSetPhotos=function(id,list){', '__anWSetPhotos=function(id,list,removed){', 'setPhotos signature')
# v224: stored shapes are not guaranteed to be arrays; normalise before filtering.
rep('var next=(list||[]).filter(function(p){return p&&p.photo}).slice(0,5);',
    'var next=(Array.isArray(list)?list:(list?[list]:[])).filter(function(p){return p&&p.photo}).slice(0,5);',
    'setPhotos list shape')
rep("try{ if(next.length)window.__anPhStorePut(id,window.__anPhCache[id]) }catch(e){}",
    "try{ window.__anPhCommit(id,next,removed?[removed]:[],false) }catch(e){}", 'setPhotos commit')
rep('__anWSetPhotos(id,next);', '__anWSetPhotos(id,next,base[ix]);', 'delete-one removed')
rep("try{window.__anWPhotosToItem(id,list)}catch(e){ try{ if(window.__anDiag)window.__anDiag('photos-to-item-fail'",
    "try{ window.__anPhCommit(id,__got,[],true) }catch(e){}\n        try{window.__anWPhotosToItem(id,list)}catch(e){ try{ if(window.__anDiag)window.__anDiag('photos-to-item-fail'",
    'picker commit')
rep("}else{__setPh(F.du);__setPht(T.du)}",
    """}else if(__phSlot.current===0){__setPh(F.du);__setPht(T.du)}else{__setPh(function(p){if(!p){__setPht(T.du);return F.du}__setPhs(function(prev){var q=(prev||[]).filter(Boolean);if(p===F.du||q.indexOf(F.du)>=0)return q;if(q.length>=4){x("Five photos is the limit for one item.");return q}return q.concat(F.du)});return p})}""",
    'react add')
rep("""var __arr=(function(){
      var a=(it.photos&&it.photos.length)?it.photos:((photos&&photos[it.id]&&photos[it.id].photos)||[]);
      a=(a||[]).map(function(u){return (typeof u==='string')?u:((u&&(u.photo||u.src||u.dataUrl))||'')}).filter(function(u){return typeof u==='string'&&u.length>8}).slice(0,5);
      if(!a.length&&__p)a=[__p];
      return a;
    })();""",
    """var __rs=(window.__anPhCache&&window.__anPhCache[it.id])||(photos&&photos[it.id])||{};
    var __full=window.__anPhPhotoMerge([__rs.photos,it.photos,it.photo?[it.photo]:[]],__rs.removed);
    var __arr=__full.slice(0,5).map(function(x){return x.photo});
    __p=__arr[0]||'';
    __t=__full.length?(__full[0].photoThumb||__t):'';""",
    'publish merge')
rep('}else if(window.__anPhDel&&window.__anPhDel[it.id]){',
    '}else if(window.__anPhDel&&window.__anPhDel[it.id]&&window.__anPhCache&&window.__anPhCache[it.id]&&!(window.__anPhCache[it.id].photos||[]).length){',
    'empty condition')
for _pat, _new, _lab in [
    (r"var VER='\d+';", "var VER='226';", 'VER'),
    (r"var PV='\d+', PB='\d+';", "var PV='226', PB='285';", 'PV/PB'),
]:
    _m = re.findall(_pat, s)
    if len(_m) != 1:
        problems.append('%s: expected 1, found %d' % (_lab, len(_m)))
    else:
        s = re.sub(_pat, _new, s, count=1)

# v224: the app already defines window.__anPhMerge for the shop state. Overwriting it with a
# photo helper is what stopped the app at startup, so this is now checked, not assumed.
if 'window.__anPhMerge=function(st)' not in s:
    problems.append("the app's own __anPhMerge is gone")
if s.count('__anPhPhotoMerge') != 3:
    problems.append('photo merge helper count %d' % s.count('__anPhPhotoMerge'))

# ---------------------------------------------------------------- v225: the ANR work
PHONE = r"""/* v225: one phone formatter for the whole app. Digits only, a leading zero dropped,
   91 added for a ten-digit number. Anything that cannot reach ten digits is not a phone:
   the row says so and Call and WhatsApp are disabled instead of opening a dead link. */
window.__anPhone=function(raw){
  var d=String(raw==null?'':raw).replace(/\D/g,'');
  while(d.length&&d.charAt(0)==='0')d=d.slice(1);
  var ok=(d.length===10),intl=ok?('91'+d):'';
  if(d.length===12&&d.slice(0,2)==='91'){ok=true;intl=d;d=d.slice(2)}
  return {ok:ok,digits:ok?d:'',intl:intl,tel:ok?('+'+intl):'',wa:ok?('https://wa.me/'+intl):''};
};
/* v225: a state update that lands once per frame instead of once per item. */
window.__anSetStateSoon=function(fn){
  window.__anQ=window.__anQ||[];window.__anQ.push(fn);
  if(window.__anQS)return;window.__anQS=1;
  (window.requestAnimationFrame||function(f){setTimeout(f,16)})(function(){
    window.__anQS=0;var q=window.__anQ||[];window.__anQ=[];
    if(!q.length)return;
    try{ window.__anSetState(function(prev){var st=prev;for(var i=0;i<q.length;i++){try{st=q[i](st)}catch(e){}}return st}) }catch(e){}
  });
};
"""

rep("function duesRows(){",
    PHONE + "function duesRows(){",
    'phone helper before duesRows')
rep("  var rows=duesRows();\n  var body=rows.length?rows.map(function(r){",
    "  var __t0=Date.now();\n  var rows=duesRows();\n  var __cap=50,__shown=window.__anDuesAll?rows.length:Math.min(rows.length,__cap);\n  var body=rows.length?rows.slice(0,__shown).map(function(r){",
    'dues rows cap')
rep("    var ph=String(r.phone||'').replace(/[^0-9+]/g,'');",
    "    var __pn=window.__anPhone(r.phone), ph=__pn.ok?__pn.digits:'';",
    'dues phone format')
rep("""        (ph?'<a href="tel:'+esc(ph)+'" style="flex:1;min-height:42px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);font:800 13px/42px inherit;text-align:center;text-decoration:none">Call</a>':'')+""",
    """        (__pn.ok?'<a href="tel:'+esc(__pn.tel)+'" style="flex:1;min-height:42px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);font:800 13px/42px inherit;text-align:center;text-decoration:none">Call</a>':'<span style="flex:1;min-height:42px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-muted,#8e929e);font:800 13px/42px inherit;text-align:center;opacity:.5">no phone</span>')+""",
    'dues tel link')
rep("""        (ph?'<a href="https://wa.me/'+(ph.length===10?'91'+ph:ph.replace('+',''))+'" target="_blank" rel="noopener" style="flex:1;min-height:42px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);font:800 13px/42px inherit;text-align:center;text-decoration:none">WhatsApp</a>':'')+""",
    """        (__pn.ok?'<a href="'+esc(__pn.wa)+'" target="_blank" rel="noopener" style="flex:1;min-height:42px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);font:800 13px/42px inherit;text-align:center;text-decoration:none">WhatsApp</a>':'')+""",
    'dues whatsapp link')
rep("    '<div id=\"anDuesList\">'+body+'</div></div>';",
    "    '<div id=\"anDuesList\">'+body+'</div>'+(rows.length>__shown?'<button type=\"button\" id=\"anDuesMore\" style=\"margin:14px 0 0;width:100%;min-height:44px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-input,#111);color:var(--text-primary,#fff);font:800 13px/1 inherit;cursor:pointer\">Show all '+rows.length+'</button>':'')+'</div>';",
    'dues show more')
rep("  document.getElementById('anDuesBack').onclick=function(){host.remove()};",
    "  document.getElementById('anDuesBack').onclick=function(){host.remove()};\n  var __more=document.getElementById('anDuesMore'); if(__more)__more.onclick=function(){window.__anDuesAll=1;openDues()};",
    'dues more handler')
rep("    };\n  });\n  return true;\n}",
    "    };\n  });\n  try{ window.__anDiag&&window.__anDiag('dues-open',{ms:Date.now()-__t0,rows:rows.length,shown:__shown}) }catch(e){}\n  return true;\n}",
    'dues timing')
rep("function scanRows(){\n  var btns=$$('[data-anstrip] button, [data-anrow] button');",
    "function scanRows(){\n  if(document.getElementById('anDues'))return;\n  var btns=$$('[data-anstrip] button, [data-anrow] button');",
    'scanRows skip on dues')
rep("try{new MutationObserver(rowSchedule).observe(document.body,{childList:true,subtree:true})}catch(e){}",
    "try{new MutationObserver(rowSchedule).observe(document.getElementById('root')||document.body,{childList:true,subtree:true})}catch(e){}",
    'observer scope')
rep("""let B=[],E=new Set,S=ih(y);for(let O of w.docs){let T=O.data(),G=C?C(T):T,W=G.id||O.id;E.add(W);let{serverCreatedAt:k,serverUpdatedAt:_,...D}=T,R=`${y}/${an(W)}`;f.set(R,_d.get(R)||""),_d.set(R,window.__anCanon(D)),B.push(G)}let N=new Set;for(let O of S)E.has(O)||N.add(O);MP.set(y,E),(B.length>0||N.size>0)&&i.onRemoteStatePatch(O=>b(O,B,N)),m(y,w.metadata.fromCache)""",
    """let B=[],E=new Set,S=ih(y),__ch=false;for(let O of w.docs){let T=O.data(),G=C?C(T):T,W=G.id||O.id;E.add(W);let{serverCreatedAt:k,serverUpdatedAt:_,...D}=T,R=`${y}/${an(W)}`,__pv=_d.get(R)||"",__nv=window.__anCanon(D);if(__pv!==__nv)__ch=true;_d.set(R,__nv),B.push(G)}let N=new Set;for(let O of S)E.has(O)||N.add(O);MP.set(y,E),(__ch||N.size>0)&&i.onRemoteStatePatch(O=>b(O,B,N)),m(y,w.metadata.fromCache)""",
    'snapshot change check')
rep("""onRemoteStatePatch:Be=>{window.__anDefer(function(){e(Ze=>{let nt=window.__anPhMerge(Be(Ze));return v4(nt,!1).catch(Ht=>{Vn("warn","cloudSync.persistLocal",String(Ht))}),nt})})}""",
    """onRemoteStatePatch:Be=>{window.__anDefer(function(){window.__anPatchQ=window.__anPatchQ||[];window.__anPatchQ.push(Be);if(window.__anPatchS)return;window.__anPatchS=1;(window.requestAnimationFrame||function(f){setTimeout(f,16)})(function(){window.__anPatchS=0;var __q=window.__anPatchQ||[];window.__anPatchQ=[];if(!__q.length)return;var __t0=Date.now();e(Ze=>{var nt=Ze;for(var __i=0;__i<__q.length;__i++){try{nt=window.__anPhMerge(__q[__i](nt))}catch(__e){}}try{window.__anDiag&&window.__anDiag("patch-apply",{ms:Date.now()-__t0,n:__q.length,items:(nt&&nt.items?nt.items.length:-1)})}catch(__e){}if(!window.__anPersistS){window.__anPersistS=1;setTimeout(function(){window.__anPersistS=0;try{var __st=(window.__anStateGet?window.__anStateGet():nt);v4(__st,!1).catch(function(Ht){Vn("warn","cloudSync.persistLocal",String(Ht))})}catch(__e){}},500)}return nt})})})}""",
    'patch coalesce + persist debounce')


rep("function waSummaryLink(o){ var ph=String(o.phone||'').replace(/\D/g,''); if(ph.length===10)ph='91'+ph; return 'https://wa.me/'+ph+'?text='+encodeURIComponent(waSummaryText(o)); }",
    "function waSummaryLink(o){ var __p=window.__anPhone(o.phone); if(!__p.ok)return ''; return 'https://wa.me/'+__p.intl+'?text='+encodeURIComponent(waSummaryText(o)); }",
    'summary whatsapp formatter')
rep("function waLink(o){\n  var ph=String(o.phone||'').replace(/\D/g,'');\n  if(ph.length===10)ph='91'+ph;\n  return 'https://wa.me/'+ph+'?text='+encodeURIComponent(waText(o));\n}",
    "function waLink(o){\n  var __p=window.__anPhone(o.phone);\n  if(!__p.ok)return '';\n  return 'https://wa.me/'+__p.intl+'?text='+encodeURIComponent(waText(o));\n}",
    'order whatsapp formatter')

FILL_OLD = "        window.__anDiag('state-loaded',{items:st.items.length,kb:kb});"
FILL_NEW = ("        window.__anDiag('state-loaded',{items:st.items.length,kb:kb});\n"
            "        /* v225: the state-loaded line fires on the empty first render. This one\n"
            "           fires when the catalogue is actually in place - from the local copy or\n"
            "           from the cloud - and says how long it took, so a launch can be judged\n"
            "           from the log instead of guessed at. */\n"
            "        if(!window.__anFillWatch){window.__anFillWatch=1;(function(){var t0=Date.now();\n"
            "          var iv=setInterval(function(){var s2=null;try{s2=window.__anStateGet?window.__anStateGet():null}catch(e){}\n"
            "            if(s2&&Array.isArray(s2.items)&&s2.items.length>0){clearInterval(iv);\n"
            "              try{window.__anDiag('state-filled',{items:s2.items.length,ms:Date.now()-t0})}catch(e){}}} ,500);\n"
            "          setTimeout(function(){try{clearInterval(iv)}catch(e){}},120000)})()}")
rep(FILL_OLD, FILL_NEW, 'state-filled instrumentation')

# ---------------------------------------------------------------- v226: outside service purchases
HELPER_OP = r"""/* v226: the bills that a repair creates when the part was bought outside. New bills carry
   outsideForService and the job number; bills made before this build only have the note, so
   the note is read as the fallback and his history shows up too. */
window.__anOutsidePurchases=function(list){
  return (Array.isArray(list)?list:[]).filter(function(p){
    if(!p)return false;
    if(p.outsideForService===true)return true;
    return typeof p.notes==='string' && p.notes.indexOf('Bought outside for Service ')!==-1;
  });
};
window.__anOutsideJob=function(p){
  if(!p)return '';
  if(p.jobNumber)return String(p.jobNumber);
  var m=/^Bought outside for Service (\S+)/.exec(String(p.notes||''));
  return m?m[1]:'';
};
"""
rep("function duesRows(){", HELPER_OP + "function duesRows(){", 'outside purchase helper')

# 1. the three fields on a bill created from a repair
# two places create this bill (single part, and a list of parts); both get the fields
if s.count('status:"active",notes:`Bought outside for Service ${m} (${e.phoneModel.trim()})`}') != 2:
    problems.append('outside purchase bill sites: %d' % s.count('status:"active",notes:`Bought outside for Service ${m} (${e.phoneModel.trim()})`}'))
else:
    s = s.replace('status:"active",notes:`Bought outside for Service ${m} (${e.phoneModel.trim()})`}',
                  'status:"active",outsideForService:!0,jobNumber:m,notes:`Bought outside for Service ${m} (${e.phoneModel.trim()})`}')

# 2. the report tab, straight after Purchases
rep('{id:"purchases",label:"Purchases"},{id:"pricehistory"',
    '{id:"purchases",label:"Purchases"},{id:"outsidepurchases",label:"Outside Service Purchases"},{id:"pricehistory"',
    'outside purchases tab')

# 3. the filtered list, using the same range test as the other tabs
rep('y=(0,Sn.useMemo)(()=>t.purchases.filter(_=>zi(_)!==0&&Ds(_.date,p.start,p.end)).sort((_,D)=>D.date>_.date?1:-1),[t.purchases,p]),',
    'y=(0,Sn.useMemo)(()=>t.purchases.filter(_=>zi(_)!==0&&Ds(_.date,p.start,p.end)).sort((_,D)=>D.date>_.date?1:-1),[t.purchases,p]),yOP=(0,Sn.useMemo)(()=>window.__anOutsidePurchases(t.purchases).filter(_=>Ds(_.date,p.start,p.end)).sort((_,D)=>D.date>_.date?1:-1),[t.purchases,p]),',
    'outside purchases memo')

# 4. CSV export
rep('if(a==="pricehistory"&&r){',
    'if(a==="outsidepurchases"){bn(`NoorSoftware-Outside-Service-Purchases-${_}.csv`,["Date","Supplier","Part","Job","Cost"],yOP.map(__opD=>{var __opL=(__opD.items&&__opD.items[0])||{};return[__opD.date,__opD.supplierName||"",__opL.name||"",window.__anOutsideJob(__opD),Number(__opL.costPrice)||Number(__opD.grandTotal)||0]}));return}if(a==="pricehistory"&&r){',
    'outside purchases csv')

# 5. the screen itself
rep('a==="purchases"&&(0,j.jsxs)("div",{className:"glass-card rounded-[20px] p-4 sm:p-5 space-y-3 print:bg-white print:text-black print:border-neutral-300",children:[(0,j.jsxs)("div",{className:"flex items-center justify-between",children:[(0,j.jsxs)("h3",{className:"text-sm font-extrabold text-[var(--text-primary)] print:text-black",children:["Purchases (",y.length,")"]})',
    'a==="outsidepurchases"&&(0,j.jsxs)("div",{className:"glass-card rounded-[20px] p-4 sm:p-5 space-y-3 print:bg-white print:text-black print:border-neutral-300",children:[(0,j.jsxs)("div",{className:"flex items-center justify-between",children:[(0,j.jsxs)("h3",{className:"text-sm font-extrabold text-[var(--text-primary)] print:text-black",children:["Outside Service Purchases (",yOP.length,")"]}),(0,j.jsx)("span",{className:"text-base font-black font-mono text-amber-500 dark:text-amber-400",children:(0,j.jsx)(rr,{value:yOP.reduce((__opS,__opR)=>__opS+(Number(__opR.grandTotal)||0),0)})})]}),yOP.length===0?(0,j.jsx)("p",{className:"text-xs text-[var(--text-muted)]",children:"No outside purchases for service in this period."}):(0,j.jsx)("div",{className:"overflow-x-auto",children:(0,j.jsxs)("table",{className:"w-full text-left text-xs",children:[(0,j.jsx)("thead",{children:(0,j.jsxs)("tr",{className:"border-b border-[var(--border-subtle)] text-[var(--text-muted)]",children:[(0,j.jsx)("th",{className:"py-2 pr-3",children:"Date"}),(0,j.jsx)("th",{className:"py-2 px-2",children:"Supplier"}),(0,j.jsx)("th",{className:"py-2 px-2",children:"Part"}),(0,j.jsx)("th",{className:"py-2 px-2",children:"Job"}),(0,j.jsx)("th",{className:"py-2 pl-2 text-right",children:"Cost"})]})}),(0,j.jsx)("tbody",{className:"divide-y divide-[var(--border-subtle)] font-mono tabular-nums",children:yOP.map(__opD=>{var __opL=(__opD.items&&__opD.items[0])||{};return (0,j.jsxs)("tr",{children:[(0,j.jsx)("td",{className:"py-2.5 pr-3",children:__opD.date}),(0,j.jsx)("td",{className:"py-2.5 px-2 font-sans",children:__opD.supplierName||"-"}),(0,j.jsx)("td",{className:"py-2.5 px-2 font-sans",children:__opL.name||"-"}),(0,j.jsx)("td",{className:"py-2.5 px-2",children:window.__anOutsideJob(__opD)||"-"}),(0,j.jsx)("td",{className:"py-2.5 pl-2 text-right",children:z(Number(__opL.costPrice)||Number(__opD.grandTotal)||0)})]},__opD.id)})})]})})]}),a==="purchases"&&(0,j.jsxs)("div",{className:"glass-card rounded-[20px] p-4 sm:p-5 space-y-3 print:bg-white print:text-black print:border-neutral-300",children:[(0,j.jsxs)("div",{className:"flex items-center justify-between",children:[(0,j.jsxs)("h3",{className:"text-sm font-extrabold text-[var(--text-primary)] print:text-black",children:["Purchases (",y.length,")"]})',
    'outside purchases screen')


# ---- v226 B: a type filter row on the report side of both lists ----
rep('let[__rc,__sc]=(0,Sn.useState)("all");',
    'let[__rc,__sc]=(0,Sn.useState)("all");let[__dtf,__dtfS]=(0,Sn.useState)("all");',
    'doc type state')

rep('x=(0,Sn.useMemo)(()=>t.invoices.filter(_=>Ta(_)!==0&&Ds(_.date,p.start,p.end)&&(__rc==="all"||(__rc==="website"?_.source==="website":_.source!=="website"))).sort((_,D)=>D.date>_.date?1:-1),[t.invoices,p,__rc]),',
    'x=(0,Sn.useMemo)(()=>t.invoices.filter(_=>Ta(_)!==0&&Ds(_.date,p.start,p.end)&&(__rc==="all"||(__rc==="website"?_.source==="website":_.source!=="website"))&&(__dtf==="all"||(a==="sales"&&__dtf===(_.docType||"invoice")))).sort((_,D)=>D.date>_.date?1:-1),[t.invoices,p,__rc,__dtf,a]),',
    'sales type filter')

rep('y=(0,Sn.useMemo)(()=>t.purchases.filter(_=>zi(_)!==0&&Ds(_.date,p.start,p.end)).sort((_,D)=>D.date>_.date?1:-1),[t.purchases,p]),',
    'y=(0,Sn.useMemo)(()=>t.purchases.filter(_=>zi(_)!==0&&Ds(_.date,p.start,p.end)&&(__dtf==="all"||(a==="purchases"&&__dtf===(_.docType||"bill")))).sort((_,D)=>D.date>_.date?1:-1),[t.purchases,p,__dtf,a]),',
    'purchase type filter')

CHIPS = ('(a==="sales"||a==="purchases")&&(0,j.jsxs)("div",{className:"flex flex-wrap items-center gap-1.5",children:['
 '(0,j.jsx)("span",{className:"text-xs text-[var(--text-muted)] mr-1",children:"Type:"}),'
 '[...(a==="sales"?[{id:"all",label:"All"},{id:"invoice",label:"Sale Invoice"},{id:"estimate",label:"Estimate / Quote"},{id:"order",label:"Sale Order"},{id:"challan",label:"Delivery Challan"},{id:"return",label:"Sale Return"}]:[{id:"all",label:"All"},{id:"bill",label:"Purchase Bill"},{id:"order",label:"Purchase Order"},{id:"return",label:"Return / Debit Note"}])].map(__dtp=>'
 '(0,j.jsx)("button",{type:"button",onClick:()=>__dtfS(__dtp.id),className:`min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${__dtf===__dtp.id?"accent-btn text-white":"bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"}`,children:__dtp.label},__dtp.id))]}),')

rep('a==="outsidepurchases"&&(0,j.jsxs)("div"',
    CHIPS + 'a==="outsidepurchases"&&(0,j.jsxs)("div"',
    'doc type chips row')


if problems:
    print('v226-patch: ANCHOR PROBLEMS')
    for p in problems:
        print('  -', p)
    sys.exit(1)
open(out, 'w', encoding='utf-8').write(s)
print('v226-patch: wrote', out, len(s), 'chars')
