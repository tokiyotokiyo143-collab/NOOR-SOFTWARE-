// Adds a native "send PDF to WhatsApp customer chat" bridge to MainActivity.java (run in the build, before gradle).
const fs=require('fs');
const f='app/src/main/java/com/annoor/service/MainActivity.java';
let j=fs.readFileSync(f,'utf8');
function rep(a,b){const c=j.split(a).length-1;if(c!==1)throw new Error('java anchor '+c+': '+a);j=j.replace(a,()=>b);}
const helpers=`
    private Uri saveForShare(String name, String mime, byte[] bytes) {
        try {
            if (Build.VERSION.SDK_INT < 29) return null;
            ContentValues cv = new ContentValues();
            cv.put(MediaStore.Downloads.DISPLAY_NAME, name);
            cv.put(MediaStore.Downloads.MIME_TYPE, mime == null ? "application/octet-stream" : mime);
            cv.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
            Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
            if (uri == null) return null;
            try (OutputStream os = getContentResolver().openOutputStream(uri)) {
                os.write(bytes);
            }
            return uri;
        } catch (Exception e) {
            return null;
        }
    }

    private void launchShare(Uri uri, String mime, String text, String phone) {
        String[] wapps = {"com.whatsapp", "com.whatsapp.w4b"};
        if (phone != null && phone.length() >= 10) {
            for (String pkg : wapps) {
                try {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType(mime);
                    i.putExtra(Intent.EXTRA_STREAM, uri);
                    i.setClipData(android.content.ClipData.newRawUri("bill", uri));
                    if (text != null && text.length() > 0) i.putExtra(Intent.EXTRA_TEXT, text);
                    i.putExtra("jid", phone + "@s.whatsapp.net");
                    i.setPackage(pkg);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                    return;
                } catch (Exception ignored) {
                }
            }
            try {
                String url = "https://wa.me/" + phone + (text != null && text.length() > 0 ? "?text=" + android.net.Uri.encode(text) : "");
                Intent w = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                w.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(w);
                Toast.makeText(this, "PDF saved in Downloads - attach it in this chat", Toast.LENGTH_LONG).show();
                return;
            } catch (Exception ignored) {
            }
        }
        String[] pkgs = {"com.whatsapp", "com.whatsapp.w4b"};
        for (String pkg : pkgs) {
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
        try {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType(mime);
            i.putExtra(Intent.EXTRA_STREAM, uri);
            i.setClipData(android.content.ClipData.newRawUri("bill", uri));
            if (text != null && text.length() > 0) i.putExtra(Intent.EXTRA_TEXT, text);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent ch = Intent.createChooser(i, "Send bill");
            ch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(ch);
        } catch (Exception e) {
            Toast.makeText(this, "No app found to share the bill", Toast.LENGTH_LONG).show();
        }
    }

    private class Bridge {
        @JavascriptInterface
        public void shareFile(String name, String mime, String base64, String text, String phone) {
            try {
                final byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                final Uri uri = saveForShare(name, mime, bytes);
                if (uri == null) {
                    saveBytes(name, mime, bytes);
                    return;
                }
                final String m = mime;
                final String t = text;
                final String p = phone;
                runOnUiThread(() -> launchShare(uri, m, t, p));
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Could not share the bill", Toast.LENGTH_LONG).show());
            }
        }
`;
rep('\n    private class Bridge {\n',helpers);
fs.writeFileSync(f,j);console.log('java patched');
