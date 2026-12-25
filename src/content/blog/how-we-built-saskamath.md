---
title: "SaskaMath: why we took away the timer"
description: "Our maths game told slow children off. We removed the countdown. What else we got wrong, and how we built it."
pubDate: 2026-12-25
kind: making
game: saskamath
---

[SaskaMath](https://math.contexthub.uk/) is a free set of maths games for children aged about 4 to 7. We built it with React 19.2.4, TypeScript 5.9.3 (JavaScript that checks your types) and Vite 7.3.1.

Some of its quests used to have a countdown of 7 to 15 seconds, and messages like "Too slow this time!". We removed both on 15 December 2026. A small child who is counting apples does not need a stopwatch.

## What is inside

A child counts, adds and takes away with apples, stars and balloons. There are 11 quests with 10 questions each, from counting to 10 to sums up to 30. There is also Number Flowers, with 12 levels of 10 puzzles, and six small games.

A few helpers do the fancy work. framer-motion 12.35.1 makes things move. canvas-confetti 1.9.4 throws confetti. lucide-react 0.577.0 draws the icons.

## Voice, movement and data

The voice comes from the speech feature of your browser. The game picks an English voice that lives on your device, a British one first. If your device has no such voice, the browser uses its own default, and that one may need the internet. A Voice button stops the talking, and the game remembers your choice.

If your device asks for less motion, the confetti stays in the box.

There is no account. Your browser keeps the score and the Number Flowers progress. We count visits with our own Umami server, without cookies. It gets the game name, the level and the number of correct answers.

## How we check it

GitHub Actions checks the code, runs the tests, builds the game and then publishes it on a DigitalOcean server.

We have 58 tests in Vitest 5.0.5, plus ESLint. The tests check that each puzzle has one solution and that progress survives a restart. One test reads our text for grown-ups and fails if it promises too much. Yes, we test our own marketing.

## The timeline

- **13 October 2026:** the first version, then British English on the same day.
- **31 October:** we add Number Flowers and repair it on the same day. The arcade button opened a training path with three numbers, and the five-number puzzle was hidden.
- **1 November:** 12 levels. Before that, the main game ended after one puzzle. A short adventure.
- **20 November:** a new server.
- **9 December:** we remove the Google font, add visit counts and write a page for grown-ups.
- **11 to 16 December:** the big clean-up.
- **25 December:** a link to Orbit Pinball.

## Other things we got wrong

**The button that said its own name.** When you pressed "Listen again", the game said "Listen again!" and nothing else. Now it repeats the lesson.

**The voice with a name.** The game preferred a voice with "Google" in its name, and that kind of voice can send the text to a server.

**The lessons that did not exist.** The page told parents that each quest starts with a lesson. Only the first three do. The other eight get a short introduction. We fixed the sentence and wrote a test for it.

**The screen that opened too low.** A child who scrolled down the map could land below the next game. Now each screen starts at the top.

**The font that did nothing.** On 25 December we found a nice font that we had installed and never used, like a gym card in January.

## What we would do now

We would write the rules for children before the first quest: no countdown, sound you can turn off, calm motion. We got there, but only after the timer was already ticking.

We would also check each sentence on the page against the code from day one.

Next stop: [how we built Memory Puzzle](/blog/how-we-built-memory-puzzle/).
