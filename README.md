# Jonny's Shield

A custom home screen for the Nvidia Shield.

## Install
1. On the Shield, install **Downloader** (by AFTVnews) from the Play Store.
2. In Downloader, enter: `https://raw.githubusercontent.com/jonstrong2/jonnys-shield/main/JonnysShield.apk`
3. Allow Downloader to install unknown apps when asked, then choose **Install**.

## Phone remote
On the Shield, open **Phone remote** and scan the QR code. Both devices need to be on the same Wi-Fi. From your phone you can add photos, set up a slideshow, and add YouTube links and web apps.

## Games
Snake, Number Merge, Brick Breaker, Dodge and Memory Match, all played with the Shield remote. Hold **Back** to leave.

## Make it always on
Open the app, choose **Customize > Turn on the 'always on' service**, then turn on **Jonny's Shield: always on**.

## Screensaver
Open **Create screensaver**, choose the style, preview it, and set **Start after**. It starts by itself while the home screen is idle. **Also use in other apps** opens the Shield's own screensaver list, if it offers one.

## Controller lag test
Open **Games > Controller lag test** and scan the QR code with up to two phones on the same Wi-Fi.

## Animated backgrounds
Prism, Nebula, Aurora, Synthwave, Aquarium, Fireflies and Digital rain. Set them in **Customize** for the home screen, and in **Create screensaver** for the screensaver.

## Emulator
**Customize > Emulator** opens RetroArch, or its Play Store page if it is not installed.

## Updates
Choose **Customize > Update**, then confirm **Install**.

## Build
Run `./build.sh` (needs the packages listed at the top of the script). The signing key `signing.jks` is not stored here. An update only installs over the old app if it is signed with the same key.

## Credits
QR codes use [ZXing](https://github.com/zxing/zxing) (Apache License 2.0).
