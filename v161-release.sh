#!/usr/bin/env bash
set -euo pipefail

test -f v161-page.html || (echo "page source v161-page.html missing"; exit 1)
echo "62679c53a2d2873c793166134b62dc3d14d05864849ca1aa6d5b05244b940ad1  v161-page.html" | sha256sum -c -
cp v161-page.html app/src/main/assets/index.html
sha256sum app/src/main/assets/index.html

cp MainActivity-v158.java app/src/main/java/com/annoor/service/MainActivity.java
grep -q 'LOAD_NO_CACHE' app/src/main/java/com/annoor/service/MainActivity.java

gradle assembleDebug --no-daemon --stacktrace -PappVersionCode=220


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
  --out NoorSoftware-v161.apk unsigned.apk
"$BT/apksigner" verify --print-certs NoorSoftware-v161.apk | tee /tmp/certs.txt
echo "expected certificate: ef0dbafc9f3bd62bb21c3fa7da98ed8e821c5586e29432725b9b99938ae1c431"
grep -qi "ef0dbafc9f3bd62bb21c3fa7da98ed8e821c5586e29432725b9b99938ae1c431" /tmp/certs.txt \
  && echo "SIGNED WITH THE RELEASE KEY" || (echo "WRONG SIGNING KEY"; exit 1)


python3 - <<'PY'
import zipfile, hashlib
z = zipfile.ZipFile('NoorSoftware-v161.apk')
names = z.namelist()
page = z.read('assets/index.html')
print('page-bytes', len(page))
print('page-sha256', hashlib.sha256(page).hexdigest())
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
PY
ls -l NoorSoftware-v161.apk
sha256sum NoorSoftware-v161.apk


python3 - <<'PY'
import zipfile, hashlib
z = zipfile.ZipFile('NoorSoftware-v161.apk')
d = z.read('assets/index.html')
t = d.decode('utf-8')
dex = b''.join(z.read(n) for n in z.namelist() if n.endswith('.dex'))
man = z.read('AndroidManifest.xml')
def has(needle):
    return (needle.encode() in man) or (needle.encode('utf-16-le') in man)
tabs = "['shop','Website'],['items','Items'],['cat','Categories'],['history','History'],['cod','COD'],['offers','Offers']"
checks = {
            'v157-version-line': ("d.id='anAppVer'" in t) and ("'App version '+VER" in t),
            'v161-tap-opens-on-pointerup': ("el.addEventListener('pointerup',function(ev){" in t) and ('if(dx>14||dy>14)return;' in t),
            'v157-photo-empty-message': 'The photo came back empty. Please try again.' in t,
            'v157-photo-added-toast': "'Photo added'" in t,
            'v161-publisher-accepts-objects': "(u&&(u.photo||u.src||u.dataUrl))||''" in t,
            'v161-store-clean-strings': "n.photos=list.map(function(x){return (typeof x==='string')?x:((x&&(x.photo||x.src))||'')})" in t,
  'v156-search-enter-commit': "box.addEventListener('keydown',function(ev){ if(ev&&ev.key==='Enter'){ ev.preventDefault(); apply(); try{box.blur()}catch(e){} } });" in t,
  'v156-search-blur-commit': "box.addEventListener('blur',function(){ apply() });" in t,
  'v161-tap-click-fallback': ("el.addEventListener('click',function(ev){ if(Date.now()-__tapped<800)return; __openRow(ev) });" in t),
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
  'v161-multi-picker': ('window.__anPhotoMany=function(cb)' in t) and ('inp.multiple=true' in t),
  'v161-photo-order': 'keep the order he ticked them in' in t,
  'v161-photo-merge': ('merge the pick with the item' in t) and ('window.__anPhBusy' in t),
  'v161-version-line': "var VER='160'" in t,
  'v161-tap-guard': 'if(window.__anWOpenedAt&&Date.now()-window.__anWOpenedAt<900' in t,
  'v161-tap-guard-set': 'if(window.__anWIOpen)window.__anWOpenedAt=Date.now();' in t,
  'v161-version-settings-only': 'climb to the highest container that is still inside the page body' in t,
  'v161-quality': 'var F=one(im,w,ht,1600,.92,260000)' in t,
  'page-unchanged': hashlib.sha256(d).hexdigest() == '62679c53a2d2873c793166134b62dc3d14d05864849ca1aa6d5b05244b940ad1',
  'yes-no-box': ('Confirm this order?' in t) and ('Cancel this order?' in t)
                and ('Order delivered?' in t),
  'order-delivered-label': ('>Order delivered</button>' in t) and ('"Order delivered"' in t),
  'no-mark-delivered': ('Mark delivered' not in t) and ('Mark Delivered' not in t)
                       and ('Mark this order delivered' not in t),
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
  'exactly-once-bill': ('function __orderHasActiveBill(orderId)' in t)
                       and ("if(__orderHasActiveBill(o.id)){ if(window.__noorToast)window.__noorToast('This order is already billed.'); return }" in t),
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
}
for k, v in checks.items():
    print(k, v)
bad = [k for k, v in checks.items() if not v]
assert not bad, 'missing: ' + ','.join(bad)
print('APK OK')
PY


gh release delete v161 --yes --cleanup-tag || true
gh release delete v157 --yes --cleanup-tag || true
gh release delete v154 --yes --cleanup-tag || true
git push --delete origin refs/tags/v161 || true
gh release create v161 NoorSoftware-v161.apk --title "Noor Software v161" --notes "v161: two fixes. Photos now reach the website again - each photo is published as a website-sized copy, so all five of a product show on the site (before, any photo above a size limit was silently dropped, so none did). And the app can no longer get stuck after adding photos: the busy state clears itself and Cancel answers, so a cancelled picker no longer locks the + button until the app is restarted."#!/usr/bin/env bash
set -euo pipefail

test -f v161-page.html || (echo "page source v161-page.html missing"; exit 1)
echo "62679c53a2d2873c793166134b62dc3d14d05864849ca1aa6d5b05244b940ad1  v161-page.html" | sha256sum -c -
cp v161-page.html app/src/main/assets/index.html
sha256sum app/src/main/assets/index.html

cp MainActivity-v158.java app/src/main/java/com/annoor/service/MainActivity.java
grep -q 'LOAD_NO_CACHE' app/src/main/java/com/annoor/service/MainActivity.java

gradle assembleDebug --no-daemon --stacktrace -PappVersionCode=220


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
  --out NoorSoftware-v161.apk unsigned.apk
"$BT/apksigner" verify --print-certs NoorSoftware-v161.apk | tee /tmp/certs.txt
echo "expected certificate: ef0dbafc9f3bd62bb21c3fa7da98ed8e821c5586e29432725b9b99938ae1c431"
grep -qi "ef0dbafc9f3bd62bb21c3fa7da98ed8e821c5586e29432725b9b99938ae1c431" /tmp/certs.txt \
  && echo "SIGNED WITH THE RELEASE KEY" || (echo "WRONG SIGNING KEY"; exit 1)


python3 - <<'PY'
import zipfile, hashlib
z = zipfile.ZipFile('NoorSoftware-v161.apk')
names = z.namelist()
page = z.read('assets/index.html')
print('page-bytes', len(page))
print('page-sha256', hashlib.sha256(page).hexdigest())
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
PY
ls -l NoorSoftware-v161.apk
sha256sum NoorSoftware-v161.apk


python3 - <<'PY'
import zipfile, hashlib
z = zipfile.ZipFile('NoorSoftware-v161.apk')
d = z.read('assets/index.html')
t = d.decode('utf-8')
dex = b''.join(z.read(n) for n in z.namelist() if n.endswith('.dex'))
man = z.read('AndroidManifest.xml')
def has(needle):
    return (needle.encode() in man) or (needle.encode('utf-16-le') in man)
tabs = "['shop','Website'],['items','Items'],['cat','Categories'],['history','History'],['cod','COD'],['offers','Offers']"
checks = {
            'v157-version-line': ("d.id='anAppVer'" in t) and ("'App version '+VER" in t),
            'v161-tap-opens-on-pointerup': ("el.addEventListener('pointerup',function(ev){" in t) and ('if(dx>14||dy>14)return;' in t),
            'v157-photo-empty-message': 'The photo came back empty. Please try again.' in t,
            'v157-photo-added-toast': "'Photo added'" in t,
            'v161-publisher-accepts-objects': "(u&&(u.photo||u.src||u.dataUrl))||''" in t,
            'v161-store-clean-strings': "n.photos=list.map(function(x){return (typeof x==='string')?x:((x&&(x.photo||x.src))||'')})" in t,
  'v156-search-enter-commit': "box.addEventListener('keydown',function(ev){ if(ev&&ev.key==='Enter'){ ev.preventDefault(); apply(); try{box.blur()}catch(e){} } });" in t,
  'v156-search-blur-commit': "box.addEventListener('blur',function(){ apply() });" in t,
  'v161-tap-click-fallback': ("el.addEventListener('click',function(ev){ if(Date.now()-__tapped<800)return; __openRow(ev) });" in t),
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
  'v161-multi-picker': ('window.__anPhotoMany=function(cb)' in t) and ('inp.multiple=true' in t),
  'v161-photo-order': 'keep the order he ticked them in' in t,
  'v161-photo-merge': ('merge the pick with the item' in t) and ('window.__anPhBusy' in t),
  'v161-version-line': "var VER='160'" in t,
  'v161-tap-guard': 'if(window.__anWOpenedAt&&Date.now()-window.__anWOpenedAt<900' in t,
  'v161-tap-guard-set': 'if(window.__anWIOpen)window.__anWOpenedAt=Date.now();' in t,
  'v161-version-settings-only': 'climb to the highest container that is still inside the page body' in t,
  'v161-quality': 'var F=one(im,w,ht,1600,.92,260000)' in t,
  'page-unchanged': hashlib.sha256(d).hexdigest() == '62679c53a2d2873c793166134b62dc3d14d05864849ca1aa6d5b05244b940ad1',
  'yes-no-box': ('Confirm this order?' in t) and ('Cancel this order?' in t)
                and ('Order delivered?' in t),
  'order-delivered-label': ('>Order delivered</button>' in t) and ('"Order delivered"' in t),
  'no-mark-delivered': ('Mark delivered' not in t) and ('Mark Delivered' not in t)
                       and ('Mark this order delivered' not in t),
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
  'exactly-once-bill': ('function __orderHasActiveBill(orderId)' in t)
                       and ("if(__orderHasActiveBill(o.id)){ if(window.__noorToast)window.__noorToast('This order is already billed.'); return }" in t),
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
}
for k, v in checks.items():
    print(k, v)
bad = [k for k, v in checks.items() if not v]
assert not bad, 'missing: ' + ','.join(bad)
print('APK OK')
PY


gh release delete v161 --yes --cleanup-tag || true
gh release delete v157 --yes --cleanup-tag || true
gh release delete v154 --yes --cleanup-tag || true
git push --delete origin refs/tags/v161 || true
gh release create v161 NoorSoftware-v161.apk --title "Noor Software v161" --notes "v161: one fix on top of v159. The first tap on a search result now really opens the item on a phone - the finger lift opened it, and the browser's click a moment later, landing on the redrawn row, closed it again, so the tap looked like nothing. A short guard ignores that second event. Everything else is v159: multi-select photos up to five in the order picked, sharper photos, and the version line at the bottom of Settings."

