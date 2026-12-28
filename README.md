# Jonny's Shield

A custom home screen for the Nvidia Shield.

## Install
1. On the Shield, install **Downloader** (by AFTVnews) from the Play Store.
2. In Downloader, enter: `https://raw.githubusercontent.com/jonstrong2/jonnys-shield/main/JonnysShield.apk`
3. Allow Downloader to install unknown apps when asked, then choose **Install**.

## Phone remote
On the Shield, choose **Customize > Phone remote > Show QR code**, or scan the code on the screensaver, then add the page to your phone's home screen. It controls home, volume, playback, app launching and every customization. Arrows and OK work only on Jonny's Shield screens. Turn on the always-on service so it is available while you use other apps. Anyone with the code on your Wi-Fi can use it; **Customize > Phone remote > Disconnect all phones** makes a new one.

The screensaver shows a small QR code for the remote, moving every 30 seconds. Scanning it also rings a lost remote, using the finder app installed on your Shield (also **Find my remote** on the phone page). Turn it off in **Customize > Screensaver > Remote QR code**.

## Games
**Eleanor’s Crib Life Adventure** is a gentle 3D platformer: a playroom and ten open worlds with friends, jobs, rides and secrets, with original dolls, a 1-2-3 jump, a stomp, a foam dart blaster, toy enemies, five stars per level, a doll to free in each, outfits to unlock and a claw machine boss. A missed jump floats you back a little way in a bubble. Gamepad: stick moves, A jumps, B shoots (stomps in the air), right stick or L/R turns the view, Start pauses. Hold Back to leave. Progress saves by itself.

**Elsie’s Number Blocks** is a bright 3D world for a 4 year old: start as one block, collect blocks to grow to twelve, and catch giant friendly bugs with a bubble gun. A new town, fields and sky each time, with a cheery voice. Gamepad: stick walks, A shoots bubbles, B jumps, right stick or L/R turns the view. A phone can scan the code on the start screen. Hold Back to leave.

**Block Buddies** is a counting game for little ones: build a number one block at a time, say how many there are, and hug two buddies together to add them. It talks, uses the select button (or A), and never ends in a loss. Hold Back to leave.

**Neon Drift** is an original hover racer for one or two players: three tracks, rivals, a time trial with a ghost, electric rails, a healing lane, speed pads and boost. Play with the Shield remote, gamepads, or phones that scan the code on its menu. Start or Play/Pause pauses; Back pauses, then leaves from the pause screen.

Snake, Number Merge, Brick Breaker, Dodge and Memory Match, all played with the Shield remote. Hold **Back** to leave.

## Make it always on
Open the app, choose **Customize > Turn on the 'always on' service**, then turn on **Jonny's Shield: always on**.

## Screensaver
Open **Customize > Screensaver**, choose the style, preview it, and set **Start after**. It starts by itself while the home screen is idle. **Also use in other apps** opens the Shield's own screensaver list, if it offers one.

## Controller lag test
Open **Games > Controller lag test** and scan the QR code with up to two phones on the same Wi-Fi.

## Animated backgrounds
Prism, Nebula, Aurora, Synthwave, Aquarium, Fireflies and Digital rain. Set them in **Customize** for the home screen, and in **Customize > Screensaver** for the screensaver.

## Emulator
**Customize > Emulator** opens RetroArch, or its Play Store page if it is not installed.

## Updates
Choose **Customize > Update**, then confirm **Install**.

## Build
Run `./build.sh` (needs the packages listed at the top of the script). The signing key `signing.jks` is not stored here. An update only installs over the old app if it is signed with the same key.

## Credits
QR codes use [ZXing](https://github.com/zxing/zxing) (Apache License 2.0).
