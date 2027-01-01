#!/bin/sh
# Needs: apt-get install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
set -e
cd "$(dirname "$0")"
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf build && mkdir -p build/classes
# the games cannot look inside a folder, so write down which songs are there
python3 - <<'LIST'
import json, os
d = 'assets/games/songs'
names = sorted(f for f in os.listdir(d) if f.lower().endswith(('.mp3', '.m4a', '.ogg', '.wav')))
open(d + '/list.js', 'w').write('window.TUNES = %s;\n' % json.dumps(names))
LIST
javac -nowarn --release 8 -cp $JAR:libs/zxing-core.jar -d build/classes src/com/myshield/home/*.java
dalvik-exchange --dex --output=build/classes.dex build/classes libs/zxing-core.jar
aapt package -f -M AndroidManifest.xml -S res -A assets -I $JAR -F build/raw.apk
(cd build && aapt add raw.apk classes.dex >/dev/null)
zipalign -f 4 build/raw.apk build/aligned.apk
[ -f signing.jks ] || keytool -genkeypair -keystore signing.jks -storepass android -keypass android -alias key -keyalg RSA -validity 10000 -dname CN=MyShieldHome
apksigner sign --ks signing.jks --ks-pass pass:android --out JonnysShield.apk build/aligned.apk
# the app compares this with its own version to offer updates
sed -n 's/.*android:versionCode="\([0-9]*\)".*/\1/p' AndroidManifest.xml > version.txt
