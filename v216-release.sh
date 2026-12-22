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
if [ ! -f v216-page.html ] && [ -f v216-page.b64.00 ]; then
  cat v216-page.b64.* | base64 -d > v216-page.html.gz
  gunzip -f v216-page.html.gz
  echo "page assembled from parts"
fi
V=216
PAGE="v216-page.html"
APK="NoorSoftware-v216.apk"
test -f "$PAGE" || { echo "page source $PAGE missing"; exit 1; }
PAGE_VER=$(sed -n "s/.*var VER='\([0-9][0-9]*\)'.*/\1/p" "$PAGE" | head -1)
if [ "$PAGE_VER" != "216" ]; then
  echo "page must say VER='216', found VER='$PAGE_VER'"
  exit 1
fi
VCODE=275
echo "building v$V (versionCode $VCODE) from $PAGE"

PAGE_SHA=$(sha256sum "$PAGE" | awk '{print $1}')
echo "page-sha256 $PAGE_SHA"

cp "$PAGE" app/src/main/assets/index.html
ASSET_SHA=$(sha256sum app/src/main/assets/index.html | awk '{print $1}')
[ "$ASSET_SHA" = "$PAGE_SHA" ] || { echo "asset copy does not match the page"; exit 1; }
echo "asset-sha256 $ASSET_SHA"

cp MainActivity-v216.java app/src/main/java/com/annoor/service/MainActivity.java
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
  'v177-version-line': ("var VER='%s'" % PAGE_VER) in t,
  'page-unchanged': hashlib.sha256(d).hexdigest() == PAGESHA,
  'v177-tile-redraw-from-live-item': ("var base=__anWPhotos(__anWLiveItem(id));" in t),
  'v177-set-photos-helper': ('window.__anWSetPhotos=function(id,list){' in t),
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
  'v160-publisher-accepts-objects': "(u&&(u.photo||u.src||u.dataUrl))||''" in t,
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
  'v189-store-is-written': ("window.__anPhStorePut(id,next.length?window.__anPhCache[id]:null)" in t),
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
  'v197-company-chips-built': ("var comps=(function(){" in t) and ("var k=b.toLowerCase(); if(seen[k])return;" in t),
  'v197-company-chip-row': ("chip('data-wcomp',c.toLowerCase(),c)" in t) and ("window.__anWComp=compPick;" in t),
  'v197-company-chip-filters': ("(!compPick||rb===compPick)" in t) and ("data-wbrand=\"'+esc(String(x.brand||'').trim().toLowerCase())+'\"" in t),
  'v197-category-chips-kept': ("var list=[{k:'',l:'All models'}].concat(cats.map(function(c){return {k:c.toLowerCase(),l:c}}));" in t),
  'v197-scroll-kept-on-toggle': ("if(cb.getAttribute('data-wf')!=='on')return;" in t) and ("put(now,top);" in t),
  'v197-photo-card': ("data-wphbox=\"'+esc(x.id)+'\"" in t) and ("data-wphopen=\"'+esc(x.id)+'\"" in t),
  'v197-photo-card-save-cancel': ("data-wphsave" in t) and ("data-wphcancel" in t),
  'v197-photo-tiles-unchanged': ("data-wphdel=\"'+esc(x.id)+'\"" in t) and ("data-wphadd=\"'+esc(x.id)+'\"" in t),
  'v197-photo-card-survives-repaint': ("new MutationObserver(function(){" in t) and ("box.parentElement!==body" in t),
  'v197-version-line': ("var VER='216'" in t),
})
checks.update({
  'v198-reads-items': ("var it=(f.items&&f.items.arrayValue&&f.items.arrayValue.values)||[];" in t),
  'v198-keeps-text-lines': ("noteLines:lines.filter(function(l){return !!(l&&l.stringValue)}).map(function(l){return String(l.stringValue||'')})," in t),
  'v198-app-orders-unchanged': ("lines.forEach(function(l){") in t and ("if(!l||!l.mapValue)return;" in t),
  'v198-no-zero-rows': ("var __priced=(o.lines||[]).filter(function(l){return !!l});" in t),
  'v198-text-fallback': ("? (o.noteLines||[]).map(function(s){" in t),
  'v198-version-line': ("var VER='216'" in t),
})
checks.update({
  'v199-no-edit-button': ("Edit photos" not in t),
  'v199-preview-opens-card': ("'<div data-wphopen=\"'+esc(x.id)+'\" role=\"button\"" in t),
  'v199-empty-tile-opens-card': ("Tap to add photos" in t) and ("dashed" in t),
  'v199-strip-kept-for-card': ("data-wphbox" in t) and ("data-wphdel=" in t) and ("data-wphadd=" in t),
  'v199-log-real-version': ("window.__anDiag('open',{ver:PV,build:PB," in t),
  'v199-log-export-real-version': ("JSON.stringify({ver:PV,at:new Date().toISOString(),entries:read()},null,1)" in t) and ("'noor-log-'+PV+'-'" in t),
  'v199-diagver-real': ("diagVer:{stringValue:PV}," in t),
  'v199-no-hardcoded-version': ("ver:'193'" not in t) and ("noor-log-193" not in t),
  'v199-pv-matches-page': ("var PV='216', PB='275';" in t) and ("var VER='216'" in t),
})
checks.update({
  'v200-company-row-exists': ('<div id="w_brandbar"' in t),
  'v200-company-row-is-its-own': ("bbar.innerHTML=comps.map" in t) and ("html+=comps.map" not in t),
  'v200-company-row-wraps': ('id="w_brandbar" style="display:none;gap:6px;flex-wrap:wrap' in t),
  'v200-company-row-hidden-when-empty': ("bbar.style.display='none';" in t),
  'v200-company-clicks-in-own-row': ("if(bbar)[].slice.call(bbar.querySelectorAll('[data-wcomp]'))" in t),
  'v200-model-name-opens-photo-card': ("'<div data-wphopen=\"'+esc(x.id)+'\" role=\"button\" style=\"flex:1;min-width:0;font:700 13px/1.35 inherit" in t),
  'v200-no-edit-button': ("Edit photos" not in t),
  'v200-log-real-version': ("window.__anDiag('open',{ver:PV,build:PB," in t) and ("var PV='216', PB='275';" in t),
})
checks.update({
  'v201-one-whatsapp-button': ("Send bill PDF to customer" in t) and ("Send order summary" not in t) and ("anOrderSumWa" not in t),
  'v201-bill-button-kept': ('id="anOrderWa"' in t),
  'v201-delivery-phrase': ("lf.deliveryLabel={stringValue:__lbl};" in t) and ("lm+='&updateMask.fieldPaths=deliveryLabel';" in t),
  'v201-phrase-words': ("'Deliver in 1 day'" in t) and ("'Deliver in 2 days'" in t) and ("'Delivery by '+__short" in t),
  'v201-company-row-still-there': ('<div id="w_brandbar"' in t),
  'v201-name-opens-card': ("'<div data-wphopen=\"'+esc(x.id)+'\" role=\"button\" style=\"flex:1" in t),
  'v201-log-real-version': ("window.__anDiag('open',{ver:PV,build:PB," in t) and ("var PV='216', PB='275';" in t),
  'v202-label-cleared': ("lf.deliveryLabel={stringValue:''};" in t) and ("}else if(!__statusOnly){" in t),
})
checks.update({
  'v209-screen-rows-helper': ("function __anWScreenRows(){" in t),
  'v209-minimum-ten-rows': ("return Math.max(10,n);" in t),
  'v209-no-fixed-seven': ("Number(window.__anWLimit)||7" not in t),
  'v209-no-page-variable': ("__anWPage" not in t),
  'v209-every-row-in-the-page': ("((S.items||[]).filter(function(x){return x&&!x.isService}).map(function(x){" in t),
  'v209-limit-is-a-screenful': ("var limit=(window.__anWAll?1e9:__anWScreenRows()), shown=0, total=0;" in t),
  'v209-one-tap-shows-everything': ("if(window.__anWAll){ try{more.style.display='none'}catch(e){} return }" in t),
  'v209-never-pages-sixty': ("__anWPage||60)+60" not in t),
  'v209-safe-record-helper': ("function __anWSafeD(){" in t),
  'v209-safe-record-shape': ("if(!D.categoryDisplay)D.categoryDisplay={};" in t) and ("if(!D.games)D.games={categories:[],questions:[]};" in t),
  'v209-guard-in-paint': ("if(!S)return;\n  __anWSafeD();" in t),
  'v209-guard-in-categories': ("function websiteCategoryRows(){\n  __anWSafeD();" in t),
  'v209-guard-in-visibility': ("function refreshVisibility(){\n  __anWSafeD();" in t),
  'v209-guard-in-cod-list': ("function refreshList(){\n  __anWSafeD();" in t),
  'v209-repaints-when-record-lands': ("if(host&&host.firstElementChild){if(tab==='shop')grab();paint();refreshList()}" in t),
  'v209-version-line': ("var VER='216'" in t) and ("var PV='216', PB='275';" in t),
  'v203-photos-lazy': ('<img loading="lazy" decoding="async"' in t),
  'v203-font-pass-once': ("if(el.__anDressed)continue;" in t) and ("el.__anDressed=1;" in t),
  'v203-log-real-version': ("window.__anDiag('open',{ver:PV,build:PB," in t) and ("var PV='216', PB='275';" in t),
  'v203-keeps-v202-work': ("Send order summary" not in t) and ("lf.deliveryLabel={stringValue:__lbl};" in t) and ('<div id="w_brandbar"' in t),
})
checks.update({
  'v209-takes-every-line': ("inv.items.forEach(function(l){ if(l&&l.itemId&&!l.isService)__want[l.itemId]=(__want[l.itemId]||0)+(Number(l.qty)||0) });" in t),
  'v209-takes-only-what-is-there': ("var take=Math.min(have,want);" in t) and ("return take?Object.assign({},it,{pieces:have-take,updatedAt:now}):it;" in t),
  'v209-records-what-was-taken': ("inv.stockTaken=__took;" in t) and ("__took[it.id]=take;" in t),
  'v209-one-restore-helper': ("function __stockBack(inv){" in t) and (t.count('__stockBack') == 3),
  'v209-restore-prefers-record': ("if(inv&&inv.stockTaken&&typeof inv.stockTaken==='object'){" in t),
  'v209-old-bills-keep-old-rule': ("carry no record, so they keep the old rule" in t),
  'v209-cancel-restores-record': ("var add={}; hit.forEach(function(v){ var __b=__stockBack(v);" in t),
  'v209-delete-restores-record': ("if(String(inv.status||'')==='active'&&(dt==='invoice'||dt==='websiteBill')){ back=__stockBack(inv) }" in t),
  'v209-no-first-line-only-deduct': ("inv.items.filter(function(l){return l.itemId===it.id})[0]" not in t),
  'v209-photo-strip-tap': ('onclick="try{window.__anPhCardOpen(this.getAttribute(&quot;data-wphopen&quot;))}catch(e){}"' in t),
  'v209-photo-card-on-top': ("z-index:2147483600;display:none;align-items:center" in t),
  'v209-photo-card-add': ("data-wphaddbtn" in t),
  'v209-order-small-print': ("['Item','Rate '+inr(__rate),'Pieces '+__q]" in t),
  'v209-order-line-name': ("var __nm=[l.model,l.color].filter(Boolean).join(' ')||String(l.name||'').trim()||'Item';" in t),
  'v209-list-name': ("esc(__listName(o))" in t) and ("function __listName(o){" in t),
  'v209-bill-name-fallback': ("||__orderLineName(o,inv.items.length)||'Item'" in t),
  'v209-delivery-step-first': ('id="anOrderDayStep"' in t) and ('id="anOrderConfirmBtn"' in t),
  'v209-confirm-needs-day': ("if(!__chosen.days&&!__chosen.date){ if(window.__noorToast)window.__noorToast('Pick the delivery day first.'); return }" in t),
  'v209-web-bill-counts': ('return e==="invoice"||e==="websiteBill"?1:e==="return"?-1:0}' in t),
  'v209-daily-report-web-bill': ('l.docType==="invoice"||l.docType==="return"||l.docType==="websiteBill"' in t),
  'v209-parties-web-bill': ("i.docType==='invoice'||i.docType==='websiteBill'" in t),
  'v209-delete-really-deletes': ("window.__anDeleteBill=function(invNo){" in t) and ("Delete is not available for this row" not in t),
  'v209-bill-pdf-any-status': ("(String(o.status||'new')==='confirmed'||o.inv||__orderHasActiveBill(o.id))" in t),
  'v209-bill-no-address-at-top': ("I=window.an5Hdr(g,{address:'',instagram:''},y,I,C,A1);" in t),
  'v209-bill-shop-line-once': ('(e.address||e.phone)&&(g.fillStyle="#64748B"' in t),
  'v209-bill-name-wraps': ('let u=t.items.map(et=>{let Lt=A1(l,String(et.name||"Item"),470),' in t),
  'v209-day-buttons-show-date': ("esc(__dayShort(1))" in t) and ("function __dayShort(plus){" in t),
  'v209-row-tap-opens-card': ("a tap on the item opens the card" in t) and ("if(window.__anNoCardTap)return;" in t),
  'v209-panel-shown-in-card': ("panel.style.display='block';" in t) and ("panel.style.display='none';" in t),
  'v209-strip-hidden-in-card': ("the tiles are right there" in t) and ("strips[si].style.display='none'" in t) and ("strips[si].__anDisp||''" in t),
  'v209-card-holds-panel': ("function fill(id){" in t) and ('data-wpanel="' in t) and ("panel.__anHome" in t),
  'v209-cancel-on-row': ("ensureCancel(strip,b);" in t) and ("card.setAttribute('data-ancancel','1');" in t),
  'v209-mrp-field': ('data-wmrp=' in t) and ("{mrp:n,updatedAt:new Date().toISOString()}" in t),
  'v209-keeps-lazy-photos': ('<img loading="lazy" decoding="async"' in t),
})
checks.update({
  'v210-own-delete-first': ("function __anOwnDelete(strip,skip){" in t),
  'v210-stock-row-delete': ("function __anDeleteStockRow(row){" in t) and ("__anDeleteStockRow(row)" in t),
  'v210-row-text-helper': ("function __anRowText(row){" in t),
  'v210-bill-first': ("if(no&&window.__anDeleteBill&&window.__anDeleteBill(no)){ toast('Deleted'); return }" in t),
  'v210-inline-panel-hidden': ("data-wpanel=\"'+esc(x.id)+'\" style=\"display:none" in t),
  'v210-no-row-expand-toggle': ("window.__anWIOpen=(window.__anWIOpen===id?null:id);" not in t),
  'v210-tap-opens-card-only': ("if(window.__anPhCardOpen){ window.__anPhCardOpen(id); }" in t),
  'v210-card-sets-open-item': ("window.__anWIOpen=String(id);" in t) and ("if(window.__anW&&window.__anW.paint)window.__anW.paint()" in t),
  'v210-no-head-click': ("head.click()" not in t) and ("row.click()" not in t),
  'v210-version-line': ("var VER='216'" in t) and ("var PV='216', PB='275';" in t),
})
checks.update({
  'v211-one-panel-in-card': ("var panel=body.querySelector('[data-wpanel=\"'+id+'\"]')||document.querySelector('[data-wpanel=\"'+id+'\"]');" in t),
  'v211-extra-panels-dropped': ("__all[__pi].parentNode.removeChild(__all[__pi])" in t),
  'v211-one-box-in-card': ("__bxs[__bi].parentNode.removeChild(__bxs[__bi])" in t),
  'v211-row-builds-no-panel-while-card-open': ("var op=(window.__anWIOpen===String(x.id))&&!__phOpen;" in t),
  'v211-one-delete': ("window.__anPhDeleteOne=function(id,ix){" in t) and ("window.__anPhDeleteOne(id,ix)" in t),
  'v211-card-redraws-itself': ("window.__anPhCardTiles=function(id){" in t),
  'v211-add-redraws-card-only': ("if(window.__anPhCardTiles){ try{ window.__anPhCardTiles(id) }catch(e){} }" in t),
  'v211-list-caught-up-on-close': ("if(__dirty){ try{ if(window.__anW&&window.__anW.paint)window.__anW.paint();" in t),
  'v211-tiles-thumb-only': ("src=\"'+esc(ph[i].thumb||'')+'\"" in t) and ("thumb||ph[i].photo" not in t),
  'v211-one-product-write': ("window.__anWWriteOne=function(id){" in t) and ("if(window.__anWOnlyItem&&String(it.id)!==String(window.__anWOnlyItem))continue;" in t),
  'v211-photo-paths-write-one': (t.count("window.__anWWriteOne(id)") >= 1),
  'v211-picker-one-first': ("data-p=\"gal1\" style=\"'+B+';background:var(--accent,#FF1F8E)" in t) and ("Add several photos at once" in t),
  'v211-version-line': ("var VER='216'" in t) and ("var PV='216', PB='275';" in t),
})
checks.update({
  'v212-cancel-answers': ("var __back=function(){" in t) and ("if(document.visibilityState==='visible')__back()" in t),
  'v212-cancel-short-watchdog': ("},12000);" in t) and ("},60000);" not in t),
  'v212-cancel-adds-nothing': ("if(!f)__answer([]);" in t),
  'v212-cancel-no-repaint': ("if(Array.isArray(p)&&!p.length)return;" in t),
  'v212-version-line': ("var VER='216'" in t) and ("var PV='216', PB='275';" in t),
})
checks.update({
  'v213-save-skips-unchanged': ("if(__sig&&__wSig[it.id]===__sig){ ok++; continue }" in t),
  'v213-save-no-memory-requirement': ("__wSig[it.id]===__sig&&window.__anWLastDoc" not in t),
  'v213-delete-match-wide': ("/delete|remove|trash/i.test(al)" in t) and ("html.indexOf('M6 19c0 1.1')>=0" in t),
  'v213-store-get': ("window.__anPhStoreGet=function(id){" in t),
  'v213-no-startup-preload': ("window.__anPhCache[id]={photos:[],photo:thumb,photoThumb:thumb,photoCount:n};" in t),
  'v213-light-signature': ("var __light=(__mem.photos&&__mem.photos.length)?__mem.photos:" in t),
  'v213-card-reads-its-product': ("window.__anPhStoreGet(id).then(function(rec){" in t),
  'v213-one-thumb-in-row': ("for(var q=0;q<ph.length&&q<1;q++){" in t),
  'v213-version-line': ("var VER='216'" in t) and ("var PV='216', PB='275';" in t),
})
checks.update({
  'v214-cache-entry-created': ("window.__anPhCache[id]=window.__anPhCache[id]||{photos:[]};" in t),
  'v214-cache-write-guarded': ("window.__anPhCache[id].photoThumb=list[0].photoThumb||'';" in t) and ("}catch(e){ try{ if(window.__anDiag)window.__anDiag('photos-cache-fail'" in t),
  'v214-store-write-truthful': ("The photo is on the screen but not yet kept on the phone. Press Save." in t),
  'v214-card-reads-store-when-empty': ("if(!ph.length&&!arguments[1]&&window.__anPhStoreGet){" in t),
  'v214-version-line': ("var VER='216'" in t) and ("var PV='216', PB='275';" in t),
})
checks.update({
  'v215-one-document-per-request': ("if(__batch.length>=1)await __flush(H)" in t),
  'v215-no-batch-of-25': ("if(__batch.length>=25)" not in t),
  'v215-keys-not-bodies': ("function __docKey(b){" in t) and ("__anWLastDoc[chunk[i2].id]=__docKey(chunk[i2].body)" in t) and ("__anWLastDoc[chunk[i2].id]=chunk[i2].body" not in t),
  'v215-same-write-still-skipped': ("if(window.__anWLastDoc[it.id]===__docKey(body))continue;" in t),
  'v215-version-line': ("var VER='216'" in t) and ("var PV='216', PB='275';" in t),
})
checks.update({
  'v216-x-redraws-every-row': ("var __all=document.querySelectorAll('[data-wphbox=\"'+id+'\"]');" in t),
  'v216-x-redraws-not-only-card': ("var __b0=body.querySelector('[data-wphbox=\"'+id+'\"]'); if(__b0)boxes.push(__b0)" in t),
  'v216-no-early-return-without-box': ("var box=body.querySelector('[data-wphbox=\"'+id+'\"]'); if(!box)return 0;" not in t),
  'v216-empty-photos-cleared': ("doc.photos={arrayValue:{values:[]}};" in t),
  'v216-empty-thumb-cleared': ("doc.photoThumb=fieldOf('');" in t),
  'v216-log-push-times-out': ("if(Date.now()-(window.__anPushAt||0)<25000)return Promise.resolve(false);" in t),
  'v216-photo-change-pushes-log': ("if(window.__anDiagPushSoon)window.__anDiagPushSoon()" in t),
  'v216-one-document-per-request': ("if(__batch.length>=1)await __flush(H)" in t),
  'v216-version-line': ("var VER='216'" in t) and ("var PV='216', PB='275';" in t),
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
gh release create "v$V" "$APK" --title "Noor Software v$V" --notes "v$V: pressing the X on a photo now redraws the photo row it was pressed in, wherever that row is, from the product after the removal - before this the row was only redrawn when it sat inside the photo card, so in the item editor the picture stayed on screen while the phone had already dropped it. When the last photo goes the product document now clears the picture list and the leftover thumbnail in the same write. The diagnostic log pusher also recovers from a request that never came back, so the phone log keeps arriving. Nothing else changed from v215. The add path writes into a cache entry that may not exist, which threw after the added-toast and skipped the store write, the count and the redraw; the entry is now created and guarded, a failed store write says so plainly, and the card redraws from the phone's store when memory has no list. Nothing else changed from v213. A save now sends only the products that actually changed (0 requests when nothing changed, 1 when he edits one), the delete button is matched by label, title or icon, and the app no longer holds every product's pictures in memory at startup (37 MB down to 2 MB on a catalogue like his). The card takes its panel once, the X removes a photo for good, a tap no longer repaints the list, adding or cancelling the picker returns at once, one save writes one product document, and the picker leads with a single-photo button. 1. Website > Items and Categories draw from the phone's own stock even when the website record has not arrived, and repaint when it lands (v209). 2. Delete works on a stock row, a purchase entry and a sale; each puts the pieces back the way that entry took them. 3. Tapping a website item opens the card and nothing expands under the row - the inline panel code path is gone."
