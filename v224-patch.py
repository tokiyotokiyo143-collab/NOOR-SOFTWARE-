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
      window.__anSetState(function(prev){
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
    (r"var VER='\d+';", "var VER='224';", 'VER'),
    (r"var PV='\d+', PB='\d+';", "var PV='224', PB='283';", 'PV/PB'),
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

if problems:
    print('v223-patch: ANCHOR PROBLEMS')
    for p in problems:
        print('  -', p)
    sys.exit(1)
open(out, 'w', encoding='utf-8').write(s)
print('v223-patch: wrote', out, len(s), 'chars')
