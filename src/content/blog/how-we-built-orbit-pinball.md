---
title: "Orbit Pinball: we built it twice in one day"
description: "Our first pinball table was flat. The same day we replaced it with six 3D worlds. Three.js, homemade music, a robot tester."
pubDate: 2026-12-25
kind: making
game: pinball
---

[Orbit Pinball](https://contexthub.uk/pinball/) is a free 3D pinball game in the browser, with six space worlds, for players aged about 10 and up. We built it with plain HTML, CSS and JavaScript, plus Three.js 0.187.0 (a library for 3D pictures). There is no framework and no build step.

On 25 December 2026 we made a pinball game, threw the table away and made a new one. Some people had turkey.

## What is inside

The physics and rules live in one file that knows nothing about the screen. Another file holds the six worlds as data. A third draws the table in 3D, and a fourth draws the little dot display. We cut Three.js down with esbuild (a tool that squeezes code) to only the parts we use.

There are no sound files. The browser makes each bump and each of the seven songs from notes we wrote in the code. One comment says the short knocks got more volume so you can hear them over the music on a phone. It ends: "Measured, not guessed." We are proud of that line.

## Where it lives

The game is on a DigitalOcean server with Nginx, a program that hands out web pages. There is no account. Your browser keeps your open worlds, stars, best scores and settings. We count visits and game events with our own Umami server, without cookies.

A service worker, a small helper in your browser, keeps a copy of the game. After your first visit it works without internet, and you can add it to your Home Screen.

## How we check it

Our favourite tester is a robot player inside the tests. It plays full games in each world, and it presses the flippers a little late, like a person. Other tests check that the ball stays on the table and the songs are in tune. They also look for files missing from the offline copy. All 26 tests passed when we ran them on 25 December.

For players we added a Slower ball setting, keyboard controls, messages for screen readers and a pause when you switch away. If your device asks for less motion, the game listens.

## The timeline

All of it happened on **25 December 2026**.

1. **First version:** a flat table with three planets, for children about 5 and up. It saved nothing on your device.
2. **Second version:** goodbye, flat table. Hello, six 3D worlds with ramps, several balls at once and a robot boss. The age went up to about 10.
3. **Third step:** music, sounds and the game as an app.
4. **Last step:** we told the privacy page that the browser keeps a copy of the game files.

## What gave us trouble

**Changing your mind is not free.** A new game meant a new age group, new texts and a new privacy sentence, because this one keeps your stars.

**Old code likes to stay.** The browser may keep a script for an hour. Change one file and a player can get a mix of old and new code. So each file carries a version number, and a test fails if the numbers do not match. We trust this more than our memory.

**The silent switch.** It can mute a web game on an iPhone or iPad. We ask the device to treat the game as sound you chose to play, and we gave the game its own sound buttons.

## What we would do now

We would decide the age of the player before drawing the first bumper. It changes the speed, the goals and the words.

We would also make the robot player run by itself before each release, so we cannot forget to ask it.

Curious about a calmer game? Read [how we built Playful Abacus](/blog/how-we-built-playful-abacus/).
