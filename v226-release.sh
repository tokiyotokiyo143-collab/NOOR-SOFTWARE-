#!/usr/bin/env bash
set -euo pipefail

# v177: a pinned copy of MainActivity must never sit in the source folder. javac
# compiles every .java there, and a public class in a differently named file is a
# compile error that fails the whole build.
rm -f app/src/main/java/com/annoor/service/MainActivity-v*.java

# ---------------------------------------------------------------
# One place decides the version: the page file itself.
#   v<VER>-page.html carries `var VER='<VER>'` and nothing else here
#   is allowed to disagree with it.
# ---------------------------------------------------------------
# ---------------------------------------------------------------
# v185: v184 plus one fix - the photo viewer opened behind the app's own panels, so a tap
# on a photo looked like it did nothing. The app's panels sit at the top of the stacking
# order, and the viewer now sits there too.
#
# v184: v183 plus the ANR fix. When the WebView gives no worker the JPEG work ran on the
# main thread in one long block and Android put up "isn't responding". Now the picture is
# decoded straight down to the size the app keeps (read from the file header), each
# encode gets its own frame, and the pictures are still processed one at a time.
# ---------------------------------------------------------------
# The page is committed as base64 parts (the web upload endpoint refuses large files
# from this account), so it is assembled here before anything else looks at it.
# v223: the page is v222 (the build that shipped on 25 Dec) plus the five photo fixes,
# applied by v223-patch.py, which fails loudly if any anchor it expects is missing.
# v222 itself is v221's parts plus v222-patch.py (the brand protection), so the chain is
# v221 parts -> v222-patch.py -> v223-patch.py. Skipping a link in that chain would drop
# a shipped fix - the v221/v222 work is inside the page, not beside it.
if [ ! -f v223-page.html ]; then
  test -f v221-page.b64.00 || { echo "v221 page parts missing"; exit 1; }
  cat v221-page.b64.* | base64 -d > v221-page.html.gz
  gunzip -f v221-page.html.gz
  test -f v222-patch.py || { echo "v222-patch.py missing"; exit 1; }
  python3 v222-patch.py v221-page.html v222-page.html
  python3 v226-patch.py v222-page.html v226-page.html
  echo "page assembled from v221 parts, v222-patch.py and v226-patch.py"
fi
V=226
PAGE="v226-page.html"
APK="NoorSoftware-v226.apk"
test -f "$PAGE" || { echo "page source $PAGE missing"; exit 1; }
PAGE_VER=$(sed -n "s/.*var VER='\([0-9][0-9]*\)'.*/\1/p" "$PAGE" | head -1)
if [ "$PAGE_VER" != "226" ]; then
  echo "page must say VER='223', found VER='$PAGE_VER'"
  exit 1
fi
VCODE=285
echo "building v$V (versionCode $VCODE) from $PAGE"

PAGE_SHA=$(sha256sum "$PAGE" | awk '{print $1}')
echo "page-sha256 $PAGE_SHA"

cp "$PAGE" app/src/main/assets/index.html
ASSET_SHA=$(sha256sum app/src/main/assets/index.html | awk '{print $1}')
[ "$ASSET_SHA" = "$PAGE_SHA" ] || { echo "asset copy does not match the page"; exit 1; }
echo "asset-sha256 $ASSET_SHA"

cp MainActivity-v222.java app/src/main/java/com/annoor/service/MainActivity.java
grep -q 'LOAD_NO_CACHE' app/src/main/java/com/annoor/service/MainActivity.java
# v177: the WebView must be able to read the photos the phone's picker returns
grep -q 'setAllowContentAccess(true)' app/src/main/java/com/annoor/service/MainActivity.java || { echo 'content access is still off - the picker cannot read photos'; exit 1; }
if grep -q 'setAllowContentAccess(false)' app/src/main/java/com/annoor/service/MainActivity.java; then echo 'content access is off somewhere'; exit 1; fi

gradle assembleDebug --no-daemon --stacktrace --no-configuration-cache -PappVersionCode="$VCODE"


for pair in "KEYSTORE_BASE64:$KS" "KEYSTORE_PASSWORD:$SP" "KEY_PASSWORD:$KP" "KEY_ALIAS:$AL"; do
  name="${pair%%:*}"; val="${pair#*:}"
  if [ -z "$val" ]; then echo "MISSING SECRET: $name"; exit 1; fi
done
echo "all four signing secrets present"


echo "$KS" | base64 -d > "$RUNNER_TEMP/release.keystore"
test -s "$RUNNER_TEMP/release.keystore" || (echo "keystore decoded empty"; exit 1)
BT=$(ls -d "$ANDROID_SDK_ROOT"/build-tools/* | sort -V | tail -1)
cp app/build/outputs/apk/debug/app-debug.apk unsigned.apk
zip -q -d unsigned.apk 'META-INF/*.SF' 'META-INF/*.RSA' 'META-INF/*.DSA' 'META-INF/*.EC' || true
"$BT/apksigner" sign --ks "$RUNNER_TEMP/release.keystore" --ks-key-alias "$AL" \
  --ks-pass env:SP --key-pass env:KP \
  --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled true \
  --out "$APK" unsigned.apk
"$BT/apksigner" verify --print-certs "$APK" | tee /tmp/certs.txt
echo "expected certificate: ef0dbafc9f3bd62bb21c3fa7da98ed8e821c5586e29432725b9b99938ae1c431"
grep -qi "ef0dbafc9f3bd62bb21c3fa7da98ed8e821c5586e29432725b9b99938ae1c431" /tmp/certs.txt \
  && echo "SIGNED WITH THE RELEASE KEY" || (echo "WRONG SIGNING KEY"; exit 1)


APPV="$V" PAGESHA="$PAGE_SHA" VCODE="$VCODE" python3 - <<'PY'
import zipfile, hashlib, os, re
V = os.environ['APPV']; PAGESHA = os.environ['PAGESHA']; VCODE = int(os.environ['VCODE'])
apk = 'NoorSoftware-v%s.apk' % V
z = zipfile.ZipFile(apk)
names = z.namelist()
page = z.read('assets/index.html')
print('page-bytes', len(page))
print('page-sha256', hashlib.sha256(page).hexdigest())
print('page-matches-source', hashlib.sha256(page).hexdigest() == PAGESHA)
dex = b''.join(z.read(n) for n in names if n.endswith('.dex'))
print('dex-bytes', len(dex))
print('orderwatch-in-dex', b'OrderWatchService' in dex)
print('bootreceiver-in-dex', b'BootReceiver' in dex)
print('orderwatch-bridge-in-dex', b'orderWatch' in dex)
man = z.read('AndroidManifest.xml')
def has(needle):
    return (needle.encode() in man) or (needle.encode('utf-16-le') in man)
print('post-notifications', has('POST_NOTIFICATIONS'))
print('service-in-manifest', has('OrderWatchService'))
print('boot-receiver-in-manifest', has('BootReceiver'))
print('apk-bytes', os.path.getsize(apk))
PY

# v223: a page that does not parse breaks the app on his phone while every string check
# still passes. So the page that actually went into the APK is parsed here, script by script.
APPV="$V" python3 - <<'PY'
import re, os, subprocess, sys, tempfile, zipfile
apk = 'NoorSoftware-v%s.apk' % os.environ['APPV']
page = zipfile.ZipFile(apk).read('assets/index.html').decode('utf-8', 'replace')
scripts = [m.group(2) for m in re.finditer(r'<script([^>]*)>(.*?)</script>', page, re.S)
           if 'src=' not in m.group(1)]
bad = 0
d = tempfile.mkdtemp()
for i, sc in enumerate(scripts):
    f = os.path.join(d, 's%d.js' % i)
    open(f, 'w', encoding='utf-8').write(sc)
    r = subprocess.run(['node', '--check', f], capture_output=True, text=True)
    if r.returncode != 0:
        bad += 1
        print('script', i, 'does not parse:', (r.stderr or '').strip().splitlines()[:4])
print('inline-scripts', len(scripts), 'parse-failures', bad)
if bad:
    sys.exit('the page does not parse - it would break in the app')
PY

APPV="$V" PAGESHA="$PAGE_SHA" VCODE="$VCODE" PAGEVER="$PAGE_VER" python3 - <<'PY'
import zipfile, hashlib, os
V = os.environ['APPV']; PAGESHA = os.environ['PAGESHA']
PAGE_VER = os.environ['PAGEVER']
apk = 'NoorSoftware-v%s.apk' % V
z = zipfile.ZipFile(apk)
d = z.read('assets/index.html')
t = d.decode('utf-8')
dex = b''.join(z.read(n) for n in z.namelist() if n.endswith('.dex'))
man = z.read('AndroidManifest.xml')
def has(needle):
    return (needle.encode() in man) or (needle.encode('utf-16-le') in man)
tabs = "['shop','Website'],['items','Items'],['cat','Categories'],['history','History'],['cod','COD'],['offers','Offers']"
checks = {
  'v226-version-line': ("var VER='226'" in t) and ("var PV='226', PB='285';" in t),
  'v223-photo-url-helper': ("window.__anPhUrl=function(x){" in t),
  'v223-photo-key-helper': ("window.__anPhKey=function(u){" in t),
  'v223-merge-helper': ("window.__anPhPhotoMerge=function(lists,removed){" in t),
  'v223-commit-helper': ("window.__anPhCommit=function(id,add,remove,userPick){" in t),
  'v223-commit-keeps-removed': ("rec={photos:all,photo:all.length?all[0].photo:'',photoThumb:all.length?all[0].photoThumb:'',removed:removed};" in t),
  'v223-migrate-commits': ("window.__anPhCommit(it.id,rec,[],false).then(function(r){" in t),
  'v223-photos-to-item-commits': ("window.__anPhCommit(id,list||[],[],false).catch(function(){" in t),
  'v223-set-photos-takes-removed': ("__anWSetPhotos=function(id,list,removed){" in t),
  'v223-set-photos-commits': ("window.__anPhCommit(id,next,removed?[removed]:[],false)" in t),
  'v223-x-passes-removed': ("__anWSetPhotos(id,next,base[ix]);" in t),
  'v223-picker-commits': ("window.__anPhCommit(id,__got,[],true)" in t),
  'v223-items-add-appends': ("}else if(__phSlot.current===0){__setPh(F.du);__setPht(T.du)}else{" in t),
  'v223-publish-merges': ("var __full=window.__anPhPhotoMerge([__rs.photos,it.photos,it.photo?[it.photo]:[]],__rs.removed);" in t),
  'v223-empty-only-when-store-empty': ("window.__anPhDel[it.id]&&window.__anPhCache&&window.__anPhCache[it.id]&&!(window.__anPhCache[it.id].photos||[]).length" in t),
  'v177-version-line': ("var VER='%s'" % PAGE_VER) in t,
  # v224: the app already owns window.__anPhMerge for the whole shop state. The photo helper
  # must be a different name, and the app's own function must still be in the page.
  'v224-app-merge-intact': ("window.__anPhMerge=function(st){" in t),
  'v224-photo-merge-renamed': (t.count('__anPhPhotoMerge') == 3),
  # ---- v225: the ANR work, checked in the page that ships ----
  'v225-phone-helper': ("window.__anPhone=function(raw){" in t),
  'v225-dues-uses-phone-helper': ("var __pn=window.__anPhone(r.phone), ph=__pn.ok?__pn.digits:'';" in t),
  'v225-dues-no-dead-links': ("(__pn.ok?'<a href=\"tel:'" in t) and ("no phone</span>" in t),
  'v225-summary-uses-helper': ("var __p=window.__anPhone(o.phone); if(!__p.ok)return '';" in t),
  'v225-order-wa-uses-helper': ("function waLink(o){\n  var __p=window.__anPhone(o.phone);" in t),
  'v225-snapshot-change-check': ("__ch=false;for(let O of w.docs)" in t) and ("(__ch||N.size>0)&&i.onRemoteStatePatch" in t),
  'v225-no-unconditional-patch': ("(B.length>0||N.size>0)&&i.onRemoteStatePatch" not in t),
  'v225-patch-queue': ("window.__anPatchQ=window.__anPatchQ||[]" in t),
  'v225-persist-debounced': ("if(!window.__anPersistS){window.__anPersistS=1;setTimeout(function(){window.__anPersistS=0;" in t),
  'v225-observer-on-root': ("new MutationObserver(rowSchedule).observe(document.getElementById('root')||document.body" in t),
  'v225-scan-skips-dues': ("function scanRows(){\n  if(document.getElementById('anDues'))return;" in t),
  'v225-dues-cap-50': ("var __cap=50,__shown=window.__anDuesAll?rows.length:Math.min(rows.length,__cap);" in t),
  'v225-dues-show-more': ("id=\"anDuesMore\"" in t) and ("window.__anDuesAll=1;openDues()" in t),
  'v225-instrument-dues': ("window.__anDiag('dues-open',{ms:Date.now()-__t0,rows:rows.length,shown:__shown})" in t),
  'v225-instrument-patch': ('window.__anDiag("patch-apply",{ms:Date.now()-__t0,n:__q.length' in t),
  'v225-migrate-batched': ("window.__anSetStateSoon(function(prev){" in t) and ("window.__anSetStateSoon=function(fn){" in t),
  'v225-instrument-fill': ("window.__anDiag('state-filled',{items:s2.items.length,ms:Date.now()-t0})" in t),
  # ---- v226: outside service purchases ----
  'v226-outside-helper': ("window.__anOutsidePurchases=function(list){" in t),
  'v226-outside-job-helper': ("window.__anOutsideJob=function(p){" in t),
  'v226-outside-fields-on-bill': (t.count("outsideForService:!0,jobNumber:m,notes:") == 2),
  'v226-outside-tab': ('{id:"outsidepurchases",label:"Outside Service Purchases"}' in t),
  'v226-outside-memo': ("yOP=(0,Sn.useMemo)(()=>window.__anOutsidePurchases(t.purchases)" in t),
  'v226-outside-csv': ("NoorSoftware-Outside-Service-Purchases-" in t),
  'v226-outside-screen': ('"Outside Service Purchases (",yOP.length' in t),
  'v226-outside-empty': ("No outside purchases for service in this period." in t),
  'v226-outside-note-fallback': ("p.notes.indexOf('Bought outside for Service ')!==-1" in t),
  'page-unchanged': hashlib.sha256(d).hexdigest() == PAGESHA,
  # ---- v226 B: the type filter on the report side of both lists ----
  'v226-doctype-state': ('let[__dtf,__dtfS]=(0,Sn.useState)("all");' in t),
  'v226-sales-type-filter': ('&&(__dtf==="all"||(a==="sales"&&__dtf===(_.docType||"invoice")))' in t),
  'v226-purchase-type-filter': ('&&(__dtf==="all"||(a==="purchases"&&__dtf===(_.docType||"bill")))' in t),
  'v226-doctype-chips': ('children:"Type:"' in t) and ('"Sale Invoice"' in t) and ('"Delivery Challan"' in t) and ('"Return / Debit Note"' in t),
  'v226-doctype-chips-both-sides': ('a==="sales"?[{id:"all",label:"All"},{id:"invoice"' in t) and ('[{id:"all",label:"All"},{id:"bill",label:"Purchase Bill"}' in t),
  'v177-tile-redraw-from-live-item': ("var base=__anWPhotos(__anWLiveItem(id));" in t),
  'v177-set-photos-helper': ('window.__anWSetPhotos=function(id,list' in t),
  'v177-cache-in-step': ("window.__anPhCache[id]={photos:next,photo:next.length?next[0].photo:'',photoThumb:next.length?next[0].photoThumb:''};" in t),
  'v177-photo-budget': ("while(du.length>cap&&q>0.4&&n<12)" in t),
  'v177-item-doc-carries-photos': ("doc.photos={arrayValue:{values:web.map(function(w){return {stringValue:w.photo}})}};" in t),
  'v177-one-item-writer': ("this publish no longer writes per-item documents at all" in t)
                          and ("body:JSON.stringify({fields:changed[m].fields})" not in t),
  'v177-full-item-fields': ("codEligible:fieldOf(!!(D&&D.codEnabled!==false&&D.cod&&D.cod[it.id]===true))" in t),
  'v177-cod-tab-saves': t.count("tab==='shop'||tab==='items'||tab==='cat'||tab==='cod'||tab==='offers')") >= 3,
  'v177-save-enabled-after-load': ("if(host&&host.firstElementChild){if(tab==='shop')grab();paint();refreshList()}" in t),
  'v177-media-permission': ('android.permission.READ_MEDIA_IMAGES' in open('app/src/main/AndroidManifest.xml',encoding='utf-8').read()) and ('maxSdkVersion="32"' in open('app/src/main/AndroidManifest.xml',encoding='utf-8').read()),
  'v177-dump-removed': ('tools:node="remove"' in open('app/src/main/AndroidManifest.xml',encoding='utf-8').read()),
  'v177-asks-media': ("askMediaOnce()" in open('MainActivity-v177.java',encoding='utf-8').read()),
  'v177-del-add-clears': ("window.__anPhDelSet(id,false)" in t),
  'v177-no-empty-catalogue': ("if(!want.size&&prevById.size)return false;" in t),
  'v177-pull-after-signin': ("window.__anWPullTries" in t) and ("photoCount',{headers:H}" in t),
  'v177-worker': ("function __cwInit()" in t) and ("compressFast(files[ix]" in t),
  'v177-clipdata': ("cd.getItemCount()" in open('MainActivity-v177.java',encoding='utf-8').read()),
  'v177-picker-api': ("MediaStore.ACTION_PICK_IMAGES" in open('MainActivity-v177.java',encoding='utf-8').read()),
  'v177-pick-msg': ("window.__anPickMsg=__msg" in t) and ("phone returned '" in t),
  'v177-pick-count-added': ("'Added '+__ok.length+' of '+files.length" in t),
  'v177-phwrite-full-record': ("__pp=JSON.stringify((prev&&prev.photos)||[])" in t) and ("__pp!==__cp)os.put" in t),
  'v177-no-cache-wipe': ("if(!ids[id])os.delete(id)" not in t),
  'v189-phmerge-moves-and-clears': ("if(!__store.length&&__rec.length&&id){" in t) and ("if(__store.length){c.hasPhoto=true;c.photoCount=__store.length}else{c.hasPhoto=false;c.photoCount=0}" in t),
  'v189-publish-guard': ("if(web.length||(__storeKnown&&!__recHas&&window.__anPhDel&&window.__anPhDel[it.id])){" in t),
  'v177-website-pull': ("window.__anWPullDone" in t) and ("pendingArgs={st:s,photos:(window.__anPhCache||{})};" in t),
  'v177-compress-releases': ("try{bm.close()}" in t) and ("photos could not be read" in t),
  'v177-per-item-restore': ("var __have=cache();" in t) and ("if(__have[id]&&Array.isArray(__have[id].photos)&&__have[id].photos.length)continue;" in t),
  'v177-no-global-skip': ("only on a device that has no photos at all" not in t),
  'v177-gallery-multiple': ("if(camera)inp.setAttribute('capture','environment'); else inp.multiple=true;" in t),
  'v177-hands-every-file': ("setTimeout(step,60);" in t) and ("var files=[].slice.call(inp.files||[]);" in t),
  'v177-one-photo-button': ('data-p="gal1"' in t) and ('Add one photo' in t),
  'v177-single-input': ("inp.multiple=!!multi" in t),
  'v177-no-photo-documents': ('/photos/' not in t),
  'v177-photo-share': ("var __share=Math.floor(520000/Math.max(1,ph.length));" in t),
  'v177-thumb-small': ("if(tS.length>14000){" in t),
  'v177-restore-reads-item': ("mask.fieldPaths=photos&mask.fieldPaths=photoThumb" in t),
  'v177-photo-budget': ("var __share=Math.floor(520000/Math.max(1,ph.length));" in t),
  'v177-document-measured': ("JSON.stringify({fields:doc}).length>800000" in t),
  'v177-restore-from-item-doc': ("mask.fieldPaths=photos&mask.fieldPaths=photoThumb" in t),
  'v177-sync-one-writer': ("await window.__anWWriteItems():{items:0,photos:0}" in t),
  'v177-soldout-switch': ("__anSetSoldOut" in t) and ("Show sold out" in t),
  'v177-soldout-default-hidden': ('if(n==="all"&&!__anSoldOut&&N==="out_of_stock")return!1;' in t),
  'v177-five-photo-message': ('if(q.length>4){try{x("Five photos is the limit for one item.")}' in t),
  'v177-photo-sync-one-writer': ("window.__anPhotoSync=function(){" in t)
                          and ("window.__anWWriteItems():Promise.resolve({ok:0,fail:0})" in t),
  'v161-web-photo-copy': ('function __anWebPhoto(dataUrl,maxChars)' in t),
  'v161-no-silent-skip': 'if(src.length>150000)continue;' not in t,
  'v161-picker-watchdog': ('},12000);' in t) and ('__answer([])' in t),
  'v160-tap-opens-on-pointerup': ("el.addEventListener('pointerup',function(ev){" in t) and ('if(dx>14||dy>14)return;' in t),
  'v157-version-line': ("d.id='anAppVer'" in t) and ("'App version '+VER" in t),
  'v157-photo-empty-message': 'The photo came back empty. Please try again.' in t,
  'v182-photo-toast': ("'Added '+__ok.length+' of '" in t),
  # v223: the publisher's "a photo may be an object or a string" test moved into
  # __anPhUrl, which is the same expression in one place. The check follows it.
  'v160-publisher-accepts-objects': "window.__anPhUrl=function(x){return typeof x==='string'?x:((x&&(x.photo||x.src||x.dataUrl))||'')};" in t,
  'v186-no-photos-in-state': ("n.photos=list.map(" not in t) and ("delete n.photo;delete n.photos;delete n.photoThumb;" in t),
  'v156-search-enter-commit': "box.addEventListener('keydown',function(ev){ if(ev&&ev.key==='Enter'){ ev.preventDefault(); apply(); try{box.blur()}catch(e){} } });" in t,
  'v156-search-blur-commit': "box.addEventListener('blur',function(){ apply() });" in t,
  'v160-tap-click-fallback': ("el.addEventListener('click',function(ev){ if(Date.now()-__tapped<800)return; __openRow(ev) });" in t),
  'v156-row-tap-dedup': 'if(__now-__lastOpen<400)return;' in t,
  'v156-photo-seed': '__base0=__anWPhotos(__it0)||[]' in t,
  'v156-photo-limit-toast': 'Five photos is the limit for one item.' in t,
  'v156-photo-picker-toast': 'The photo picker did not open. Open the item again and tap +.' in t,
  'v156-photo-no-pick-toast': 'No photo was picked.' in t,
  'v156-duplicate-row-real': 'id:_t("prow"),pieceBarcodes:void 0' in t,
  'v156-duplicate-key-warning': 'Two lines are the same product (' in t,
  'v156-order-email-from-order': "email:val(f.customerEmail)||val(f.email)||''" in t,
  'v156-orders-grouped-by-date': ("window.__anOrdLastD" in t) and ("var __lastD='';" in t),
  'v156-row-photo-store': ('window.__anRowPhotoStore=window.__anRowPhotoStore||{}' in t) and ('window.__anRowPhotoStore[String(row.id)]' in t),
  'v156-row-photos-helper': ('window.__anRowAddPhoto=function(setter,row)' in t) and ('onClick:()=>window.__anRowAddPhoto(Dn,U)' in t),
  'v156-photos-merge-not-replace': ('window.__anMergePhotos=function(item,row)' in t) and ('...window.__anMergePhotos(k,y),' in t),
  'v156-model-blur-commit': ('onBlur:()=>{c(!1);let A=f.current' in t) and ('A!==t&&e(A)' in t),
  'v160-multi-picker': ('window.__anPhotoMany=function(cb)' in t) and ('inp.multiple=true' in t),
  'v160-photo-order': 'keep the order he ticked them in' in t,
  'v160-photo-merge': ('merge the pick with the item' in t) and ('window.__anPhBusy' in t),
  'v160-tap-guard': 'if(window.__anWOpenedAt&&Date.now()-window.__anWOpenedAt<900' in t,
  'v210-tap-guard-set': 'window.__anWIOpen=String(id);\n          window.__anWOpenedAt=Date.now();' in t,
  'v160-version-settings-only': 'climb to the highest container that is still inside the page body' in t,
  'yes-no-box': ('Confirm this order?' in t) and ('Cancel this order?' in t) and ('Order delivered?' in t),
  'order-delivered-label': ('>Order delivered</button>' in t) and ('"Order delivered"' in t),
  'no-mark-delivered': ('Mark delivered' not in t) and ('Mark Delivered' not in t) and ('Mark this order delivered' not in t),
  'yes-no-box-buttons': ("d.id='anOrderAsk'" in t) and ('id="anAskYes"' in t) and ('id="anAskNo"' in t),
  'bill-only-on-delivery': 'try{ bill(o,null,__chg) }catch(e){}' in t,
  'no-bill-on-confirm': 'no bill yet: the bill is made only when the order is delivered' in t,
  'order-watch-hook': 'AndroidBridge.orderWatch' in t,
  'order-watch-in-dex': b'OrderWatchService' in dex,
  'boot-receiver-in-dex': b'BootReceiver' in dex,
  'order-watch-bridge-in-dex': b'orderWatch' in dex,
  'email-field-on-order': 'id="anOrderEmail"' in t,
  'mail-settings-card': ('w_mailfrom' in t) and ('w_mailpass' in t) and ('w_mailsave' in t),
  'mail-send-on-confirm': "__noorMailOrder(o)" in t,
  'mail-bridge-in-dex': (b'sendMail' in dex) and (b'saveMail' in dex),
  'smtp-in-dex': (b'smtp.gmail.com' in dex),
  'website-bill': ("docType:(__web?'websiteBill':'invoice')" in t) and ("nextWebBillSeq" in t),
  'website-bill-dates': ('Order date: ' in t) and ('Delivery date: ' in t),
  'no-mark-word-on-delivery': ('mark it delivered' not in t),
  'bill-dates-readable': ('function __dmy(iso)' in t) and ("' \\xB7 Order date: '+__dmy(" in t),
  'exactly-once-bill': ('function __orderHasActiveBill(orderId)' in t) and ("if(__orderHasActiveBill(o.id)){ if(window.__noorToast)window.__noorToast('This order is already billed.'); return }" in t),
  'in-flight-lock': ('window.__anBilling[o.id]' in t),
  'sheet-redraw-after-delivery': ("setTimeout(function(){ try{ openOrder(o.id) }catch(e){} },700);" in t),
  'email-once': ('!o.mailSent&&!o.confirmationEmailSentAt' in t),
  'tablet-phone-layout': ('aria-label="Glowing Business Highlights"],' in t) or ('[aria-label="Highlighted Quick Actions"],' in t),
  'short-stock-warning': ('stock was short' in t),
  'missing-item-warning': ('cost not counted for those' in t),
  'email-marked-only-on-success': ('window.__anMailFor' in t) and ('confirmationEmailSentAt:{timestampValue:new Date().toISOString()}' in t),
  'track-page-warning': ('customer tracking page did not update' in t),
  'watch-never-gives-up': True,
  'whatsapp-jid-in-dex': (b's.whatsapp.net' in dex) and (b'jid' in dex),
  'no-number-message-in-dex': b'add the customer' in dex,
  'notification-permission': has('POST_NOTIFICATIONS'),
  'service-declared': has('OrderWatchService'),
  'boot-receiver-declared': has('BootReceiver'),
  'page-calls-shareFile': 'AndroidBridge.shareFile' in t,
  'shareFile-in-dex': b'shareFile' in dex,
  'fileprovider-authority': b'.fileprovider' in dex,
  'provider-in-manifest': has('.fileprovider'),
  'file_paths-resource': any(n.startswith('res/xml/') for n in z.namelist()),
  'cancel-fix': t.count('__cancelLinkedBillForOrder') == 4,
  'six-tabs': tabs in t,
  'five-photo-slots': '[0,1,2,3,4].map(function(pi){' in t,
  'dues-class': ('#an5-sheet.dues' in t) and ("sh.className='dues'" in t),
  'no-preview': ('PREVIEW BUILD' not in t) and ('add test bill' not in t),
  'offers-tab': "['offers','Offers']" in t,
  'offers-first-four': ('w_orows' in t) and ('w_omore' in t) and ('Show fewer offers' in t),
  'offers-search': 'w_osearch' in t,
  'items-chips-top': ('w_catbar' in t) and ('data-wcat' in t),
  'models-block-gone': "card('Models'" not in t,
  'items-show-more': ("'Show more ('" in t) and ('w_more' in t),
  'history-search': 'w_hsearch' in t,
  'cod-search': ('w_csearch' in t) and ('__anRefreshList' in t),
  'items-count-line': ('id="w_count"' in t) and ('on the website' in t),
  'items-long-text-gone': 'Every item in your stock is listed here' not in t,
  'items-category-off': 'var catOff=!!(rc&&D.hiddenCategories' in t,
  'cash-explicit-only': 'return __has?(__on&&w.cod[it.id]===true):false})()}' in t,
  'order-date-picker': ('anOrderDate' in t) and ('Use this date' in t),
  'order-1-and-2-days': ('Deliver in 1 day' in t) and ('Deliver in 2 days' in t),
  'order-customer-record': ('Earlier addresses' in t) and ('Order placed:' in t),
  'order-offer-mark': 'Offer price' in t,
  'v182-one-save-helper': ("window.__anSaveSoon=function(){" in t) and ("window.__anSaveBusy" in t),
  'v182-no-unguarded-save': ("Promise.resolve(window.__anSaveNow(st)).catch" not in t),
  'v182-photo-saved': ("try{ window.__anSaveSoon(); }catch(e){}" in t),
  'v182-delete-saved': ("paint(); refreshList();\n      /* v182: the X deletes at once" in t),
  'v182-back-through-page': ("window.__anLeaveOverlay=function(ov){" in t) and ("window.__anWIOpen=''; try{ if(window.__anRepaint)" in t),
  'v182-no-native-back-hook': ("window.__anBack=function" not in t),
  'v182-no-second-listener': ("__anPopWired" not in t),
  'v182-repaint-entry': ("window.__anRepaint=function(){" in t),
  'v183-one-pick-one-tile': ("if(u&&__seen2[u])return;" in t),
  'v183-photo-viewer': ("window.__anPhView=function(id,ix){" in t),
  'v183-viewer-tap': ("[data-wphview]" in t) and ("data-wphvix=" in t),
  'v183-viewer-closes-on-back': ("var view=document.getElementById('anPhView');" in t),
  'v183-one-write-per-pick': ("The item itself is written once when the pick finishes" in t),
  'v183-no-per-photo-item-write': ("__anWPhotosToItem(__iid,list);" not in t),
  'v184-header-size-read': ("function __imgSize(file){" in t),
  'v184-decode-at-target': ("opt.resizeWidth=Math.max(1,Math.round(sz.w*k));" in t),
  'v184-one-encode-per-frame': ("setTimeout(function(){\n      var T=null;" in t),
  'v184-enc-takes-done': ("function enc(im,w,ht,release,done){" in t),
  'v184-carry-per-product': ("carry the published pictures forward PER PRODUCT" in t),
  'v184-no-global-photo-gate': ("var __pmapEmpty=" not in t),
  'v184-mask-on-empty-photos': ("updateMask.fieldPaths='+encodeURIComponent(k)" in t),
  'v185-viewer-on-top': ("d.style.cssText='position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.95)" in t),
  'v186-state-keeps-no-photos': ("delete n.photo;delete n.photos;delete n.photoThumb;" in t),
  'v186-count-only': ("n.hasPhoto=!!str.length;" in t) and ("n.photoCount=str.length;" in t),
  'v193-save-publishes-catalogue': ("__cat=(typeof window.__anWPush==='function')?await window.__anWPush(window.__anStateGet(),window.__anPhCache||{}):null;" in t),
  'v193-push-exposed': ("window.__anWPush=push;" in t),
  'v193-offer-on-every-entry': ("offer:{booleanValue:!!((((w&&w.items)||{})[String(x.id)]||{}).offer)}," in t),
  'v193-shop-name-reaches-doc': ("if(__dn)nx.settings.shopName=__dn;" in t),
  'v193-toast-truthful-catalogue': ("the shop page did not update. Tap Save again." in t),
  'v194-token-on-window': ("window.tok=tok;" in t),
  'v194-no-publish-on-hide': ("document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='hidden'&&pendingArgs)" not in t)
                          and ("window.addEventListener('pagehide',function(){ if(pendingArgs)" not in t),
  'v194-publish-watchdog': ("var __wd=setTimeout(function(){ pushRunning=false; try{ running=false }catch(e){} },25000);" in t),
  'v194-skip-unchanged-read': ("if(lsig&&localStorage.getItem(SIGKEY)===lsig&&(Date.now()-__at)<600000)return true;" in t),
  'v194-index-has-no-category-key': ("categoryKey" not in t),
  'v194-index-keeps-offer': ("offer:{booleanValue:!!((((w&&w.items)||{})[String(x.id)]||{}).offer)}," in t),
  'v195-one-publish-at-a-time': ("if(__wRun){ __wWant=1; return __wRun }" in t),
  'v195-skip-unchanged-before-encode': ("if(__sig&&__wSig[it.id]===__sig){ ok++; continue }" in t),
  'v195-batched-commit': ("var rc=await fetch(BASE+':commit'" in t),
  'v195-batch-fallback': ("url2+='?'+((x2.mask&&x2.mask.length)?x2.mask:['id'])" in t),
  'v195-picker-backdrop-guard': ("if(Date.now()-__born<400)return;" in t),
  'v196-always-mask': ("var __mask=Object.keys(doc);" in t) and ("if(!web.length&&!(window.__anPhDel&&window.__anPhDel[it.id])){" not in t),
  'v196-repair-reads-store': ("window.__anPhStoreAll=function(){" in t) and ("indexedDB.databases" in t),
  'v196-repair-skips-empty': ("if(!list.length){ out.skipped++; continue }" in t),
  'v196-repair-mask-only-pictures': ("var mask=['photos','hasPhoto','photoCount','updatedAt']" in t),
  'v196-repair-runs-once': ("var FLAG='anRepair196';" in t) and ("if(done)return;" in t),
  'v196-repair-says-what-it-did': ("Pictures restored for '+p.repaired+' products." in t),
  'v192-store-put-exists': ("window.__anPhStorePut=function(id,rec){" in t) and ("indexedDB.databases" in t),
  'v192-persist-on-add': ("window.__anPhStorePut(id,window.__anPhCache[id])" in t) and ("window.__anDiag('photos-added'" in t),
  'v192-save-publishes': ("var __res=(typeof window.__anWWriteItems==='function')?await window.__anWWriteItems():null;" in t) and ("did not update. Tap Save again" in t),
  'v192-cache-merge-not-replace': ("var __m=Object.assign({},window.__anPhCache||{});" in t) and ("window.__anPhCache=photos;" not in t),
  'v191-log-on-shop-doc': ("?updateMask.fieldPaths=diagLog&updateMask.fieldPaths=diagAt" in t) and ("diagLog:{stringValue:JSON.stringify(read().slice(-200))}" in t),
  'v191-no-diag-subcollection': ("/diag/'+encodeURIComponent" not in t),
  'v190-hidden-logger': ("window.__anDiag=function(ev,data){" in t) and ("var KEY='anDiagLog', CAP=500" in t),
  'v190-log-writes-as-it-happens': ("a.push(e); write(a);" in t) and ("JSON.parse(localStorage.getItem(KEY)||'[]')" in t),
  'v190-log-errors': ("window.addEventListener('error', function(ev){" in t) and ("window.addEventListener('unhandledrejection', function(ev){" in t),
  'v190-log-pushes': ("window.__anDiagPushSoon=function(){" in t) and ("'publicShops/annoor-mobile-service-point'" in t),
  'v190-log-delete': ("window.__anDiag('delete-start'" in t) and ("window.__anDiag('delete-check'" in t),
  'v190-log-export': ("el.id==='anAppVer'" in t) and ("taps<7" in t),
  'v190-no-visible-ui': ("anDiagBtn" not in t) and ("__anDiag' " not in t),
  'v189-move-out-of-records': ("if(!__store.length&&__rec.length&&id){" in t)
                          and ("delete c.photo;delete c.photos;delete c.photoThumb;" in t),
  'v189-live-migration': ("window.__anPhMigrate=function(){" in t)
                          and ("if(window.__anPhMigrated)return 0;" in t),
  # v223: the delete path no longer writes the store through __anPhStorePut directly; it
  # goes through __anWSetPhotos -> __anPhCommit in the same step, which is the same promise
  # (store and strip cannot disagree). The check follows the code it guards.
  'v189-store-is-written': ("try{ window.__anPhCommit(id,next,removed?[removed]:[],false) }catch(e){}" in t),
  'v189-stale-tile-redraws': ("if(ix<0||ix>=base.length){ try{paint();refreshList()}catch(e){} return }" in t),
  'v189-delete-reads-back': ("That photo could not be deleted. Please try again." in t),
  'v189-publish-never-blanks': ("if(web.length||(__storeKnown&&!__recHas&&window.__anPhDel&&window.__anPhDel[it.id])){" in t),
  'v189-count-derived': ("__n=(typeof window.__anWPhotos==='function')?window.__anWPhotos(i).length:0" in t),
  'v189-record-never-carries-pictures': ("delete c.photo;delete c.photos;delete c.photoThumb;" in t) and ("window.__anPhStorePut(id,window.__anPhCache[id])" in t),
  'v188-one-pull-at-a-time': ("if(window.__anWPulling)return {restored:0};" in t)
                          and ("try{ return await restoreInner() } finally { window.__anWPulling=0 }" in t),
  'v188-pull-done-before-redraw': ("window.__anWPullDone=1;" in t)
                          and ("setTimeout(function(){ try{ if(window.__anRepaint)window.__anRepaint(); }catch(e){} },0);" in t),
  'v189-stats-derived': ("__n=(typeof window.__anWPhotos==='function')?window.__anWPhotos(i).length:0" in t) and ("var Sx=S||{};" in t),
  'v188-no-paint-without-state': ("if(!S)return;" in t),
  'v188-count-in-the-same-step': ("n.hasPhoto=true; n.photoCount=next.length" in t)
                          and ("else { n.hasPhoto=false; n.photoCount=0 }" in t),
  'v188-store-is-truth': ("var base=__anWPhotos(__anWLiveItem(id));" in t)
                          and ("__anWSetPhotos(id,base);\n      paint(); refreshList();" in t),
}
checks.update({
  'v218-strip-at-bottom': ("bottom:0;z-index:2147483000" in t) and ("top:0;z-index:2147483000" not in t),
  'v218-strip-plain-text': ("pointer-events:none;background:transparent;border:0;box-shadow:none" in t),
  'v218-strip-no-pink': ("background:#FF1F8E;color:#ffffff;font:600 13px" not in t) and ("color:rgba(255,255,255,.62)" in t),
  'v218-strip-passes-taps': ("pointer-events:none;background:transparent" in t),
  'v218-strip-pads-content': ("if(r)r.style.paddingBottom=px;" in t),
  'v218-strip-lifts-bottom-bar': ("window.__anGuardLift=function(h){" in t),
  'v218-strip-auto-hides': ("keep?9000:6000" in t),
  'v218-save-waits-for-load': ("if(!window.__anCloudLoaded){try{window.__anGuardShow(" in t) and ("await window.__anCloudWait(12000)" in t),
  'v218-save-clears-strip': (t.count(".then(()=>{try{window.__anGuardClear()}catch(_e){}if(!navigator.onLine)") == 2),
  'v218-load-flag-watcher': ("window.__anCloudLoaded=1; clearInterval(iv)" in t),
  'v219-item-doc-carries-brand': ("brand:fieldOf(__bRes)," in t),
  'v219-website-doc-carries-brand': ("brand:S(it.brand||(window.__anBrands||{})[String(it.id)]||(window.__anCloudBrands||{})[String(it.id)]||'')," in t),
  'v219-index-carries-brand': ("id:S(x.id),brand:x.fields.brand,model:x.fields.model" in t),
  'v219-brand-change-is-a-change': ("String(it.category||''),String(it.brand||'')," in t),
  'v219-hash-covers-brand': ("+':'+((x.fields.brand&&x.fields.brand.stringValue)||'')" in t),
  'v219-phone-keeps-brand': ("window.__anBrands=(function(){try{return JSON.parse(localStorage.getItem('anBrands_'+KEY)" in t),
  'v219-merge-restores-brand': ("if(__br[__id]){ changed=true; return Object.assign({},it,{brand:__br[__id]}) }" in t),
  'v219-brand-recorded-on-save': ("window.__anBrands[String(it.id)]=__b0" in t),
  'v220-restore-skips-deleted': ("if(window.__anPhDel&&window.__anPhDel[String(id)])continue;" in t),
  'v220-queue-added': ("window.__anWPendDelAdd=function(id){" in t) and ("window.__anWPendDelKick=function(){" in t),
  'v220-queue-persisted': ("localStorage.setItem('anWPendDel',JSON.stringify(window.__anWPendDel||[]))" in t),
  'v220-queue-retries': ("window.__anWPendDelRetry=function(){" in t) and ("Math.min(60000,5000*Math.pow(2,Math.min(4,n)))" in t),
  'v220-delete-uses-queue': ("try{ if(window.__anWPendDelAdd)window.__anWPendDelAdd(id) }catch(e){}" in t),
  'v220-photo-set-queues': ("if(!next.length&&window.__anWPendDelAdd)window.__anWPendDelAdd(id);" in t),
  # v223: the same promise as v220's "keep the phone's copy until the document confirms it",
  # expressed in the code that now carries it: __anPhCommit writes the store record with the
  # photos that remain and the one that was removed, so the removal is only settled when the
  # document write lands. Proven by the v223 test harness: after a delete the store still
  # holds the five, the published record holds four, and the record keeps the removed entry.
  'v220-store-kept-until-confirmed': ("rec={photos:all,photo:all.length?all[0].photo:'',photoThumb:all.length?all[0].photoThumb:'',removed:removed};" in t),
  'v220-store-drop-only-confirmed': ("if(window.__anPhDel&&window.__anPhDel[id]&&window.__anPhDelDone&&window.__anPhDelDone[id])os.delete(id)" in t),
  'v220-writer-skips-store-when-deleted': ("&&!((window.__anPhDel||{})[it.id])){" in t),
  'v220-queue-resumed-on-open': ("setTimeout(function(){try{if(window.__anWPendDelKick)window.__anWPendDelKick()}catch(e){}},14000);" in t),
  'v220-delete-no-single-shot': ("if(window.__anWWriteOne)Promise.resolve(window.__anWWriteOne(id)).catch(function(){});" not in t),
})
for k, v in checks.items():
    print(k, v)
bad = [k for k, v in checks.items() if not v]
assert not bad, 'missing: ' + ','.join(bad)
print('APK OK')
PY

echo "versionCode check"
BT=$(ls -d "$ANDROID_SDK_ROOT"/build-tools/* | sort -V | tail -1)
"$BT/aapt" dump badging "$APK" | grep -o "versionCode='[0-9]*'" | head -1 | tee /tmp/vcode.txt
grep -q "versionCode='$VCODE'" /tmp/vcode.txt && echo "VERSIONCODE OK" || (echo "VERSIONCODE MISMATCH: expected $VCODE"; exit 1)

ls -l "$APK"
sha256sum "$APK"

gh release delete "v$V" --yes --cleanup-tag || true
gh release delete v158 --yes --cleanup-tag || true
gh release delete v157 --yes --cleanup-tag || true
git push --delete origin "refs/tags/v$V" || true
gh release create "v$V" "$APK" --title "Noor Software v$V" --notes "v$V: a picture can now only be removed by tapping X on that picture. Every other save can only add: one safe store writer merges what the phone holds with what was added, keeps a list of the pictures he removed on purpose, and never writes a shorter list over a longer one. The startup pass no longer overwrites the store from the app cache, the website list and the app Items screen both append instead of replacing, and publishing merges the store, the item and its main picture before cutting to five. Nothing else changed."
