// Native "send PDF to WhatsApp customer chat" bridge for MainActivity.java (runs in the build, before gradle).
// v21: share from the app cache through a FileProvider - reliable on every Android version (minSdk 26),
// no storage permission, no MediaStore/OEM quirks. The fallback is ALWAYS the PDF file itself
// (generic share sheet, or save the PDF to Downloads if nothing can share it) - never a text-only message.
const fs=require('fs');
const f='app/src/main/java/com/annoor/service/MainActivity.java';
let j=fs.readFileSync(f,'utf8');
function rep(a,b){const c=j.split(a).length-1;if(c!==1)throw new Error('java anchor '+c+': '+a);j=j.replace(a,()=>b);}
const helpers=`
    private Uri saveForShare(String name, String mime, byte[] bytes) {
        // Cache + FileProvider: readable by the receiving app through the URI grant on all API levels.
        try {
            File dir = new File(getCacheDir(), "shared_bills");
            if (!dir.exists()) dir.mkdirs();
            File[] old = dir.listFiles();
            if (old != null) {
                long now = System.currentTimeMillis();
                for (File f : old) {
                    if (now - f.lastModified() > 24L * 60 * 60 * 1000) f.delete();
                }
            }
            File f = new File(dir, name);
            try (FileOutputStream os = new FileOutputStream(f)) {
                os.write(bytes);
            }
            return androidx.core.content.FileProvider.getUriForFile(
                    this, "com.annoor.service.fileprovider", f);
        } catch (Exception e) {
            return null;
        }
    }

    private void launchShare(Uri uri, String mime, String text, String phone, String name, byte[] bytes) {
        String[] wapps = {"com.whatsapp", "com.whatsapp.w4b"};
        // 1) WhatsApp / WhatsApp Business directly; "jid" hints the customer chat when the number is known.
        for (String pkg : wapps) {
            try {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType(mime);
                i.putExtra(Intent.EXTRA_STREAM, uri);
                i.setClipData(android.content.ClipData.newRawUri("bill", uri));
                if (text != null && text.length() > 0) i.putExtra(Intent.EXTRA_TEXT, text);
                if (phone != null && phone.length() >= 10) i.putExtra("jid", phone + "@s.whatsapp.net");
                i.setPackage(pkg);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
                return;
            } catch (Exception ignored) {
            }
        }
        // 2) Any app that can send the PDF file. Never a text-only fallback.
        try {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType(mime);
            i.putExtra(Intent.EXTRA_STREAM, uri);
            i.setClipData(android.content.ClipData.newRawUri("bill", uri));
            if (text != null && text.length() > 0) i.putExtra(Intent.EXTRA_TEXT, text);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent ch = Intent.createChooser(i, "Send bill PDF");
            ch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(ch);
            return;
        } catch (Exception ignored) {
        }
        // 3) Nothing can share it: keep the PDF in Downloads and say so (toast comes from saveBytes).
        saveBytes(name, mime, bytes);
    }

    private class Bridge {
        @JavascriptInterface
        public void shareFile(final String name, final String mime, String base64, final String text, final String phone) {
            try {
                final byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                final Uri uri = saveForShare(name, mime, bytes);
                if (uri == null) {
                    saveBytes(name, mime, bytes);
                    return;
                }
                runOnUiThread(() -> launchShare(uri, mime, text, phone, name, bytes));
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Could not share the bill", Toast.LENGTH_LONG).show());
            }
        }
`;
rep('\n    private class Bridge {\n',helpers);

// FileProvider registration in the manifest.
const mf='app/src/main/AndroidManifest.xml';
let m=fs.readFileSync(mf,'utf8');
const anchor='        </activity>\n    </application>';
if(m.split(anchor).length-1!==1)throw new Error('manifest anchor');
m=m.replace(anchor,`        </activity>

        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="com.annoor.service.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/file_paths" />
        </provider>
    </application>`);
fs.writeFileSync(mf,m);

// FileProvider paths config.
fs.mkdirSync('app/src/main/res/xml',{recursive:true});
fs.writeFileSync('app/src/main/res/xml/file_paths.xml',
`<?xml version="1.0" encoding="utf-8"?>
<paths>
    <cache-path name="shared_bills" path="shared_bills/" />
</paths>
`);

// Pin androidx.core explicitly (FileProvider lives there; it already comes with androidx.webkit).
const bg='app/build.gradle.kts';
let g=fs.readFileSync(bg,'utf8');
const ga='implementation("androidx.webkit:webkit:1.12.1")';
if(!g.includes('androidx.core:core')){
  if(g.split(ga).length-1!==1)throw new Error('gradle anchor');
  g=g.replace(ga,ga+'\n    implementation("androidx.core:core:1.12.0")');
  fs.writeFileSync(bg,g);
}

fs.writeFileSync(f,j);console.log('java patched');
