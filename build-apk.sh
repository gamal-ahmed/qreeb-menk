#!/usr/bin/env bash
# Standalone preview build. Production signing must use your own stable key.
set -euo pipefail
cd "$(dirname "$0")"
BT=${BT:-"$ANDROID_HOME/build-tools/35.0.0"}
JAR=${JAR:-"$ANDROID_HOME/platforms/android-35/android.jar"}
S=app/src/main
OUT=build/preview
mkdir -p "$OUT"
D=$(mktemp -d)
trap 'rm -rf "$D"' EXIT
mkdir -p "$D"/{classes,generated,dex}
sed 's/<manifest /<manifest package="eg.qareeb.parents" /' "$S/AndroidManifest.xml" > "$D/AndroidManifest.xml"
"$BT/aapt2" compile --dir "$S/res" -o "$D/resources.zip"
"$BT/aapt2" link --manifest "$D/AndroidManifest.xml" -I "$JAR" --min-sdk-version 26 --target-sdk-version 35 \
  --version-code 4 --version-name 1.2.0 --java "$D/generated" -A "$S/assets" "$D/resources.zip" -o "$D/app.apk"
compiler=(javac)
if [[ -n "${ECJ:-}" ]]; then compiler=(java -jar "$ECJ" -proc:none); fi
mapfile -t src < <(find "$D/generated" "$S/java" -name '*.java')
"${compiler[@]}" -source 8 -target 8 -encoding UTF-8 -bootclasspath "$JAR:$BT/core-lambda-stubs.jar" -d "$D/classes" "${src[@]}"
mapfile -t classes < <(find "$D/classes" -name '*.class')
"$BT/d8" --min-api 26 --lib "$JAR" --output "$D/dex" "${classes[@]}"
(cd "$D/dex" && zip -q ../app.apk classes.dex)
"$BT/zipalign" -f 4 "$D/app.apk" "$D/aligned.apk"
if [[ ! -f "$OUT/test.jks" ]]; then
  keytool -genkeypair -keystore "$OUT/test.jks" -storepass android -keypass android -alias preview \
   -keyalg RSA -keysize 3072 -validity 3650 -dname "CN=Qareeb Preview"
fi
APK="$OUT/Qareeb-Menk.apk"
"$BT/apksigner" sign --ks "$OUT/test.jks" --ks-pass pass:android --out "$APK" "$D/aligned.apk"
"$BT/apksigner" verify --verbose "$APK"
"$BT/aapt" dump badging "$APK" | head -10 || true
sha256sum "$APK"
