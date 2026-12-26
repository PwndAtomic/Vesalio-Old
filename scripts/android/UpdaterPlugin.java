// Android: downloads the new APK of Vesalio (only from the releases of PwndAtomic/Vesalio), checks its SHA-256 against the value GitHub lists for the file,
// and hands it to the Android installer, which asks the user to confirm. Nothing happens until the page calls download() after the user said yes,
// and install() after the user taps "Install". The package name is filled in by the build (scripts/android/patch-android.mjs and the workflow).
package __PACKAGE__;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

@CapacitorPlugin(name = "Updater")
public class UpdaterPlugin extends Plugin {
    private static final String PREFIX = "https://github.com/PwndAtomic/Vesalio/releases/download/";

    private volatile String state = "idle";
    private volatile long done = 0;
    private volatile long total = 0;
    private volatile String error = "";
    private volatile File apk = null;

    @PluginMethod
    public void status(PluginCall call) {
        JSObject o = new JSObject();
        o.put("state", state);
        o.put("done", done);
        o.put("total", total);
        o.put("error", error);
        call.resolve(o);
    }

    @PluginMethod
    public void download(final PluginCall call) {
        final String url = call.getString("url", "");
        final String sha = call.getString("sha256", "");
        if (url == null || !url.startsWith(PREFIX) || !url.endsWith(".apk")) {
            call.reject("This address is not allowed.");
            return;
        }
        if (sha == null || !sha.matches("[0-9a-fA-F]{64}")) {
            call.reject("The checksum is missing.");
            return;
        }
        if ("downloading".equals(state)) {
            call.resolve();
            return;
        }
        state = "downloading";
        done = 0;
        total = 0;
        error = "";
        apk = null;
        final Context ctx = getContext();
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    File dir = new File(ctx.getCacheDir(), "updates");
                    dir.mkdirs();
                    File[] old = dir.listFiles();
                    if (old != null) {
                        for (File f : old) {
                            f.delete();
                        }
                    }
                    File out = new File(dir, "Vesalio-update.apk");
                    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                    c.setConnectTimeout(15000);
                    c.setReadTimeout(30000);
                    c.setInstanceFollowRedirects(true);
                    int code = c.getResponseCode();
                    if (code != 200) {
                        throw new Exception("HTTP " + code);
                    }
                    total = c.getContentLengthLong();
                    MessageDigest md = MessageDigest.getInstance("SHA-256");
                    InputStream in = c.getInputStream();
                    FileOutputStream fo = new FileOutputStream(out);
                    try {
                        byte[] buf = new byte[65536];
                        int n;
                        long soFar = 0;
                        while ((n = in.read(buf)) > 0) {
                            fo.write(buf, 0, n);
                            md.update(buf, 0, n);
                            soFar += n;
                            done = soFar;
                        }
                    } finally {
                        fo.close();
                        in.close();
                        c.disconnect();
                    }
                    StringBuilder hex = new StringBuilder();
                    for (byte b : md.digest()) {
                        hex.append(String.format("%02x", b));
                    }
                    if (!hex.toString().equalsIgnoreCase(sha)) {
                        out.delete();
                        throw new Exception("The checksum does not match.");
                    }
                    apk = out;
                    state = "ready";
                } catch (Exception e) {
                    error = String.valueOf(e.getMessage());
                    state = "error";
                }
            }
        }).start();
        call.resolve();
    }

    @PluginMethod
    public void install(PluginCall call) {
        File file = apk;
        if (!"ready".equals(state) || file == null || !file.exists()) {
            call.reject("The update is not ready.");
            return;
        }
        Context ctx = getContext();
        JSObject o = new JSObject();
        if (Build.VERSION.SDK_INT >= 26 && !ctx.getPackageManager().canRequestPackageInstalls()) {
            // the user has to allow installing from this app once: Android shows its own settings page
            Intent s = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + ctx.getPackageName()));
            s.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(s);
            o.put("needsPermission", true);
            call.resolve(o);
            return;
        }
        Uri uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".updatefileprovider", file);
        Intent i = new Intent(Intent.ACTION_VIEW);
        i.setDataAndType(uri, "application/vnd.android.package-archive");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        ctx.startActivity(i);
        o.put("needsPermission", false);
        call.resolve(o);
    }
}
