# Jonny's Shield

A custom home screen for the Nvidia Shield.

## Install
1. On the Shield, install **Downloader** (by AFTVnews) from the Play Store.
2. In Downloader, enter: `https://raw.githubusercontent.com/jonstrong2/jonnys-shield/main/JonnysShield.apk`
3. Allow Downloader to install unknown apps when asked, then choose **Install**.

## Phone remote
On the Shield, choose **Customize > Phone remote > Show QR code**, or scan the code on the screensaver, then add the page to your phone's home screen. It controls home, volume, playback, app launching and every customization. Arrows and OK work only on Jonny's Shield screens. Turn on the always-on service so it is available while you use other apps. Anyone with the code on your Wi-Fi can use it; **Customize > Phone remote > Disconnect all phones** makes a new one.

The home screen shows a small QR code for a minute after start-up or waking (turn it off in **Customize > Phone remote**). The screensaver shows one too, moving every 30 seconds. Scanning it also rings a lost remote, using the finder app installed on your Shield (also **Find my remote** on the phone page). Turn it off in **Customize > Screensaver > Remote QR code**.

## Games
Sort the Games screen with the bar at the top: All, Kids, Multiplayer, Single player and Recently played.

**Eleanor’s Crib Life Adventure** is a gentle 3D platformer: a playroom and ten open worlds with friends, jobs, rides and secrets, with original dolls, a 1-2-3 jump, a stomp, a foam dart blaster, toy enemies, five stars per level, a doll to free in each, outfits to unlock and a claw machine boss. A missed jump floats you back a little way in a bubble. Gamepad: stick moves, A jumps, B shoots (stomps in the air), right stick or L/R turns the view, Collect carrots and apples for Juniper on the ride. Start pauses. Hold Back to leave. Progress saves by itself.

**Kids Pop Demon Slayers** is a sword-swinging game for one or two players, with two modes. **Stage Battle** is a room crawler, and **Tour Run** is a side-on run through six freshly built levels (A jumps twice, Y or RB dashes, B in the air slams; a fall floats you in a bubble, and one level floods with lava). Both have: original pop-star heroes, silly demons, trapped fans, a present after each room and a boss at the end. Nobody can lose. Each player picks Free Step (move any way, right stick slashes) or Easy Step (either stick goes left, right, up or down, and the sword swings by itself). A jumps, X or the right stick swings, B spins or sets off the Golden Song, Collect carrots and apples for Juniper on the ride. Start pauses. Hold Back to leave. Each tour visits five rooms before the Grand Stage and its crowd, drawn from eleven places so new ones keep turning up. In one of them, unannounced, an alarm starts a ten second scramble onto the little stages and pianos before the floor turns to lava; anyone left on the floor goes into a bubble, and the fight carries on from platform to platform. The music is in `assets/games/songs`: the action song pauses when a room is cleared and carries on in the next.

**Freezing** has two games. **Queen Elsie** is a 2.5D adventure through six lands to rescue Olive the snowman, for one or two players: A jumps, B throws ice, and a fall just floats you back in a bubble. **Reindeer Run** is a four-lane endless ride: left and right change lanes, A jumps (twice), B throws a snowball. Collect carrots and apples for Juniper on the ride. Start pauses. Hold Back to leave.

**Elsie’s Number Blocks** is a bright 3D world for a 4 year old: start as one block, collect blocks to grow to twelve, and catch giant friendly bugs with a bubble gun. A new town, fields and sky each time, with a cheery voice. Gamepad: stick walks, A shoots bubbles, B jumps, right stick or L/R turns the view. A phone can scan the code on the start screen. Hold Back to leave.

**Neon Drift** is an original hover racer for one or two players: three tracks, rivals, a time trial with a ghost, electric rails, a healing lane, speed pads and boost. Play with the Shield remote, gamepads, or phones that scan the code on its menu. Start or Play/Pause pauses; Back pauses, then leaves from the pause screen.

Eleanor’s Crib Life Adventure, Elsie’s Number Blocks and Block Adventure, Pepper Pig, Reggie Raccoon 64, Kids Pop Demon Slayers and Neon Drift. In the kids’ games, hold **Back** to leave.

## Make it always on
Open the app, choose **Customize > Advanced > Always-on service**, then turn on **Jonny's Shield: always on**.

## Screensaver
Open **Customize > Screensaver**, choose the style, preview it, and set **Start after**. It starts by itself while the home screen is idle. **Also use in other apps** opens the Shield's own screensaver list, if it offers one.

## Animated backgrounds
Prism, Nebula, Aurora, Synthwave, Aquarium, Fireflies and Digital rain. Set them in **Customize** for the home screen, and in **Customize > Screensaver** for the screensaver.

## Emulator
**Customize > Emulator** opens RetroArch, or its Play Store page if it is not installed.

## Controllers
**Customize > Pair a controller** opens the Shield's add-accessory screen.

## Updates
Choose **Customize > Update**, then confirm **Install**.

## Build
Run `./build.sh` (needs the packages listed at the top of the script). The signing key `signing.jks` is not stored here. An update only installs over the old app if it is signed with the same key.

## Credits
QR codes use [ZXing](https://github.com/zxing/zxing) (Apache License 2.0).

**Be Kind, Rewind** is grown-up trivia (1985 to 2010) for one to eight players, with phones as buzzers: scan the code on the TV, on the same Wi-Fi. It has crude roasts. Music rounds need the internet and play from YouTube. The game lives in `assets/games/rewind/`.
