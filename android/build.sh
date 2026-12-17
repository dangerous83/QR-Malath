#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
mkdir -p downloads tools build/classes build/dex build/stubs build/stub-src/java/lang/invoke output private
chmod 700 private
fetch_android_tool() {
 local filename="$1" source_url="$2" checksum="$3"
 if [ ! -f "downloads/$filename" ]; then curl -fL --retry 2 "$source_url" -o "downloads/$filename"; fi
 echo "$checksum  downloads/$filename" | sha256sum --check --status
}
fetch_android_tool platform.zip https://dl.google.com/android/repository/platform-35_r02.zip 0988cacad01b38a18a47bac14a0695f246bc76c1b06c0eeb8eb0dc825ab0c8e0
fetch_android_tool build-tools.zip https://dl.google.com/android/repository/build-tools_r35_linux.zip bd3a4966912eb8b30ed0d00b0cda6b6543b949d5ffe00bea54c04c81e1561d88
fetch_android_tool ecj.jar https://repo.maven.apache.org/maven2/org/eclipse/jdt/ecj/3.41.0/ecj-3.41.0.jar 47bda183cd94a8bdb704f5b35690224f75b7d2fb563c8b8f9bbcfab987c3029b
if [ ! -f tools/android-35/android.jar ]; then unzip -q -o downloads/platform.zip -d tools; fi
if [ ! -f tools/android-15/aapt2 ]; then unzip -q -o downloads/build-tools.zip -d tools; fi
# The Android stubs omit the compile-time lambda bootstrap class. D8 rewrites
# lambdas for Android. This stub is used only by the compiler, never in the APK.
cat > build/stub-src/java/lang/invoke/LambdaMetafactory.java <<'JAVA'
package java.lang.invoke;
public final class LambdaMetafactory {
 public static CallSite metafactory(MethodHandles.Lookup lookup,String name,MethodType type,MethodType sam,MethodHandle impl,MethodType instantiated) throws LambdaConversionException {return null;}
 public static CallSite altMetafactory(MethodHandles.Lookup lookup,String name,MethodType type,Object... args) throws LambdaConversionException {return null;}
}
JAVA
java -jar downloads/ecj.jar -1.8 -proc:none -warn:none -bootclasspath tools/android-35/android.jar -d build/stubs build/stub-src/java/lang/invoke/LambdaMetafactory.java
java -jar downloads/ecj.jar -1.8 -proc:none -warn:none -bootclasspath tools/android-35/android.jar:build/stubs -d build/classes app/src/com/malath/helmetzone/MainActivity.java
find build/classes -name '*.class' -print0 | xargs -0 java -cp tools/android-15/lib/d8.jar com.android.tools.r8.D8 --release --min-api 26 --lib tools/android-35/android.jar --output build/dex
tools/android-15/aapt2 compile --dir app/res -o build/resources.zip
tools/android-15/aapt2 link -o build/unsigned.apk -I tools/android-35/android.jar --manifest app/AndroidManifest.xml build/resources.zip
python3 - <<'PY'
import zipfile
with zipfile.ZipFile('build/unsigned.apk','a') as z:z.write('build/dex/classes.dex','classes.dex',compress_type=zipfile.ZIP_DEFLATED)
PY
tools/android-15/zipalign -f -p 4 build/unsigned.apk build/aligned.apk
# Restore the original signing backup before producing an update. A different
# key cannot update the installed APK. Never commit private signing files.
if [ ! -f private/malath-release.p12 ] || [ ! -f private/signing-password.txt ]; then
 echo 'Restore the private signing backup into android/private before signing.' >&2
 exit 1
fi
tools/android-15/apksigner sign --ks private/malath-release.p12 --ks-key-alias malath-helmet-zone --ks-pass file:private/signing-password.txt --out output/Malath-Helmet-Zone-1.0.0.apk build/aligned.apk
tools/android-15/apksigner verify --verbose --print-certs output/Malath-Helmet-Zone-1.0.0.apk > output/signature-verification.txt
tools/android-15/zipalign -c 4 output/Malath-Helmet-Zone-1.0.0.apk
printf 'Built and verified output/Malath-Helmet-Zone-1.0.0.apk\n'
