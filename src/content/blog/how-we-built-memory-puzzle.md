---
title: "Memory Puzzle: three years of small disasters"
description: "Cards, two players, your own pictures and a server that said no. How we built Memory Puzzle with Next.js."
pubDate: 2026-12-25
kind: making
game: memory
---

[Memory Puzzle](https://memory-puzzle-game3.contexthub.uk/) is a free card game for two players who look for pairs of the same picture. Play with a friend on one screen, or send a link and play on two devices. We built it with Next.js 16.2.12 (a framework that runs both the pages and the server part), React 19.2.7 and TypeScript 5.9.3.

It took us from 2023 to now, and it did not always cooperate. In December 2026, every uploaded picture answered with 403, which means "no".

## What is inside

MUI 9.2.0 and Emotion 11.14.0 give the buttons and colours. Jotai 2.20.1 remembers what happens during a game on one screen. Prisma 7.8.0 talks to a MySQL database. sharp 0.35.3 shrinks pictures. There are four colour themes, because one is never enough for a child.

In an online game, the server keeps the cards. A browser learns about a card only after somebody turns it. A memory game where your browser knows the answers is just a reading game. While a device waits, it asks the server "anything new?" about once a second.

## Where it lives

The game and uploaded pictures are on our own DigitalOcean server. The database is at Websupport. Sign-in uses Google through our own sign-in service, SanioAuth. You need it only to add your own pictures. Visit counts go to our Umami server, without cookies, and the private link of a game stays out of them.

GitHub Actions runs the tests and builds the game. Then it starts the finished package to see if it loads, publishes it and checks that the live site answers. We also have Vitest 4.1.10 tests, and Playwright 1.61.1 tests that click through the game like a very patient child.

## The timeline

- **23 October 2023:** the first commit. The same day we asked DALL·E for pictures of cards and screens.
- **October and November 2023:** a home page and a game page.
- **November 2024:** two players with names, and a winner page.
- **October 2025:** tests, picture collections, an admin area and video cards.
- **July and August 2026:** a big upgrade from Next.js 13 to 16, then themes and online play.
- **October to November 2026:** we move to DigitalOcean.
- **December 2026:** our own picture storage, visit counts, better footer links and a link to Orbit Pinball.

## Things that broke

**The big phone photo.** In August 2026, uploading one gave this: `Unexpected token 'A', "An error o"... is not valid JSON`. Our host at the time gave up and sent an error page, and our code tried to read it as data. Now your browser makes the picture small before it sends it.

**The library we left at home.** The same day, image uploads failed because a 17 MB library stayed behind when the app was packed. The code travelled. The thing it needed did not.

**The full storage.** In December, our picture storage passed the 1 GB limit of its plan and got blocked. That was the 403. New uploads now go to our own server.

**The eager packer.** That same day, a release could not load the database tool. We had told the packer to skip some folders, and the rule also skipped files inside the tools.

**The homesick login.** After sign-in, some people landed on "localhost", which is what a server calls itself. We now use the public address.

**The pretend links.** On 15 December we fixed four footer links that a keyboard could not reach. They looked like links and behaved like decoration.

## What we would do now

We would check the size of the picture storage before it fills up. We would test the packed app from the start, because "it works on my computer" is a famous last sentence. And we would keep the screenshot tests fresh: in December they still remembered the old home page.

Want a game with no database at all? Read [how we built Orbit Pinball](/blog/how-we-built-orbit-pinball/).
