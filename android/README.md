# Malath Connect Android app

A signed Android launcher for the live Malath Connect platform at https://qr-malath.vercel.app/. The website and its server remain the source of the content and data. Internet access is required. No staff password is bundled in the APK.

## Installed experience

- Android 8.0 or later, with a current Android System WebView.
- White Malath mark on a dark navy adaptive app icon.
- Arabic or English app name based on the device language. The website language switch works inside the app.
- Android back navigation, embedded media and video fullscreen support.
- QR PNG, SVG and PDF files, ZIP exports and CSV records save through Android's document picker. No broad storage permission is requested.
- External websites and contact links open in the appropriate external application.
- Staff use the same live login and can select PDF, audio, video and image attachments using the system picker. Long-press the launcher icon for a staff-access shortcut.
- Offline connection message and retry control.

The only requested permission is INTERNET. Cleartext traffic, local file access, automatic backup and release WebView debugging are disabled. The native export interface saves only allowed file formats after the user chooses a destination. No native notification or offline synchronization feature is included.

## Build

The build script runs on Linux x86_64 or WSL with Java 21, Python 3, curl, unzip and sha256sum. It downloads checksum-pinned Android SDK 35 tools and the Eclipse Java compiler from official repositories. There are no runtime libraries beyond Android's system APIs.

Restore the private signing backup into `android/private`, then run `bash android/build.sh` from the repository root. Do not upload the private signing backup to GitHub. It is preserved separately in the owner's saved files.

For an app update, retain the package ID and original signing key, and increment `android:versionCode` and the release version/file name. The public website can be updated independently of the APK. If the website host changes, update `HOME` and `HOST` in MainActivity and issue a new signed APK.

## Verification

The APK compiles against Android API 35 with a minimum API of 26. ZIP integrity, launch activity, permissions, v2/v3 signatures and zip alignment are checked. QR export payloads are exercised against the actual web platform in a browser. Physical Android installation and native playback have not yet been tested. This APK is for direct installation and has not been submitted to Google Play.
