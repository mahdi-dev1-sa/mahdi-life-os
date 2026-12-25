#!/usr/bin/env bash
# يُشغَّل من جذر المستودع: يضيف كود أندرويد الأصلي والصلاحيات إلى المشروع المُنشَأ
set -e

cp android-native/*.java android/app/src/main/java/com/mahdidev/lifeos/

M=android/app/src/main/AndroidManifest.xml

# الصلاحيات
PERMS=""
for p in FOREGROUND_SERVICE FOREGROUND_SERVICE_MEDIA_PLAYBACK WAKE_LOCK USE_BIOMETRIC RECORD_AUDIO MODIFY_AUDIO_SETTINGS RECEIVE_BOOT_COMPLETED; do
  PERMS="${PERMS}<uses-permission android:name=\"android.permission.${p}\"/>"
done
sed -i "s#<application#${PERMS}<application#" "$M"

# مستقبِلات الأذان والخدمة الصوتية
RECV='<receiver android:name=".AdhanReceiver" android:exported="false"/>'
RECV="${RECV}"'<receiver android:name=".AdhanBootReceiver" android:exported="true"><intent-filter><action android:name="android.intent.action.BOOT_COMPLETED"/><action android:name="android.intent.action.MY_PACKAGE_REPLACED"/></intent-filter></receiver>'
RECV="${RECV}"'<service android:name=".AdhanService" android:exported="false" android:foregroundServiceType="mediaPlayback"/>'
sed -i "s#</application>#${RECV}</application>#" "$M"

# فحص أن ملف الـManifest ما زال سليماً
python3 -c "import xml.dom.minidom as m; m.parse('$M'); print('Manifest OK')"
