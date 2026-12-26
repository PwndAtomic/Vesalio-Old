// Run by .github/workflows/build-apk.yml after "npx cap add android": lets the app ask Android to install an APK (permission and a file provider for the downloaded update),
// and signs the debug build with the stable key from the secrets, so that a new APK can be installed OVER the old one (Android refuses an update that is signed with another key).
// SIGN=1 in the environment means the key was written to android/app/vesalio-signing.p12 and the password is in ANDROID_KS_PASS.
import fs from 'node:fs';

const M = 'android/app/src/main/AndroidManifest.xml';
let m = fs.readFileSync(M, 'utf8');
if (!m.includes('REQUEST_INSTALL_PACKAGES')) m = m.replace('<application', '<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n    <application');
if (!m.includes('updatefileprovider')) {
  m = m.replace('</application>', '        <provider android:name="androidx.core.content.FileProvider" android:authorities="${applicationId}.updatefileprovider" android:exported="false" android:grantUriPermissions="true">\n'
    + '            <meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/update_paths" />\n'
    + '        </provider>\n    </application>');
}
fs.writeFileSync(M, m);
console.log('manifest: install permission and update file provider ' + (m.includes('updatefileprovider') ? 'present' : 'MISSING'));

if (process.env.SIGN === '1') {
  const G = 'android/app/build.gradle';
  let g = fs.readFileSync(G, 'utf8');
  if (!g.includes('vesalioSigning')) {
    g = g.replace(/android\s*\{/, (x) => x + "\n    signingConfigs {\n        vesalioSigning {\n            storeFile file('vesalio-signing.p12')\n            storePassword System.getenv('ANDROID_KS_PASS')\n            keyAlias 'vesalio'\n            keyPassword System.getenv('ANDROID_KS_PASS')\n            storeType 'pkcs12'\n        }\n    }");
    g = g.replace(/buildTypes\s*\{/, (x) => x + '\n        debug {\n            signingConfig signingConfigs.vesalioSigning\n        }');
    fs.writeFileSync(G, g);
  }
  console.log('gradle: the debug build is signed with the stable key ' + (g.includes('vesalioSigning') ? '(patched)' : '(NOT patched)'));
} else {
  console.log('gradle: no stable signing key, the default debug key of this runner is used');
}
