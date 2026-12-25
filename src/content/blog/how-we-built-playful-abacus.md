---
title: "Playful Abacus and the one bead too many"
description: "Our Hint once put five beads where only four fit. How we built a small abacus game, what broke and what we would do now."
pubDate: 2026-12-25
kind: making
game: abacus
---

[Playful Abacus](https://abakus.contexthub.uk/) is a free game in the browser. A child learns to add on a soroban, a Japanese abacus, by moving its beads. We built it with React 19.2.5 (a library for screens that change) and Vite 8.0.10 (a tool that packs code for the web).

For a while, our abacus also did something no real abacus can do. For 45 + 55, the Hint put five lower beads in a column that has four.

## What is inside

The code is plain JavaScript. The game draws three columns of beads. Each upper bead counts 5 and each lower bead counts 1.

There are five levels, from totals of 4 or less to two-digit sums. The Hint button shows the steps one at a time. Two of them have friendly names: the Small Friend (help with 5) and the Big Friend (help with 10).

The tool vite-plugin-pwa 1.2.0 adds a service worker, a small helper that keeps a copy of the game in the browser. You can also install the game like an app.

## Where it lives

The game is on a DigitalOcean server. When new code arrives on GitHub, a robot called GitHub Actions builds it and puts it on the server.

There is no sign-in, and the game keeps no names or scores on your device. We count visits with our own Umami server, without cookies. The game tells it when a sum starts and ends, the level, and if the child used Hint.

## How we check it

ESLint, a tool that reads code and complains, reads ours. Three tests run with the test runner that comes with Node. One of them asks for a Hint on every sum from 0 + 1 to 99 + 99 and looks for impossible beads. No child has that much patience.

The Privacy link has a big touch area. If your device asks for less motion, the game calms its animation.

## The timeline

- **1 May 2026:** the first commit. It has one line. Every empire starts somewhere.
- **13 October:** we add the game and translate it to British English.
- **20 November:** the game moves to a new server.
- **7 December:** we let people zoom. Before that, the page did not allow it, which is rude to anyone with tired eyes.
- **9 December:** visit counts, links to our other games and a part for grown-ups.
- **11 December:** we fix a sneaky timer. If a child changed the level just after a correct answer, a sum from the old level could arrive.
- **13 December:** we fix the Hint and take back the bonus bead. We also add the big test.
- **16 December:** the Privacy link.
- **25 December:** a link to Orbit Pinball.

## What we learned

A team of AI agents does a lot of our work now, with a reviewer that says PASS or FAIL. That reviewer found the timer bug and the extra bead by reading the code. Nobody had to add 45 and 55 by hand.

We also learned that a task can be too big. We asked the team to make the beads work with a keyboard. Three runs later we had no commit at all. We split the task into small steps, and it still waits. Next time we would make each bead a real button on day one.

One more thing. If you install the game, its name is "Hravý Abakus". That is Slovak for "playful abacus". We translated the game and forgot the name of the app. Next time we would translate both on the same day.

Want to see how another game went? Read [how we built SaskaMath](/blog/how-we-built-saskamath/).
