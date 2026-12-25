// Plays Orbit Pinball without a page:  node --test tests/
import assert from "node:assert/strict";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

// The page has no package.json, so Node gets the modules from a folder that has one.
const folder = mkdtempSync(join(tmpdir(), "pinball-"));
writeFileSync(join(folder, "package.json"), '{"type":"module"}');
for (const file of ["table.js", "levels.js"]) copyFileSync(new URL(`../../public/pinball/${file}`, import.meta.url), join(folder, file));
const { advance, BALL, createGame, currentGoal, FLIPPER, HEIGHT, launch, starsOf } = await import(join(folder, "table.js"));
const { LEVELS } = await import(join(folder, "levels.js"));

const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const copy = (game) => {
  const items = Object.fromEntries(["targets", "drops", "coins", "spinners", "holes", "flippers"].map((k) => [k, game[k].map((i) => ({ ...i }))]));
  items.kicks = [...game.kicks];
  return { ...game, ...items, random: () => 0.5, timers: { ...game.timers }, boss: game.boss && { ...game.boss }, balls: game.balls.map((b) => ({ ...b, rail: b.rail && { ...b.rail } })) };
};

/** Does a stroke now help the current goal, and does it not lose the ball? */
function helps(game, side) {
  const trial = copy(game);
  trial.flippers[side].pressed = true;
  for (let i = 0; i < 14; i++) if (advance(trial, 0.1).some((e) => ["progress", "won"].includes(e.type))) return true;
  return false;
}

/** A player that waits for a good moment to lift a flipper, and is a little late as a person is. With no flippers it does nothing. */
function play(level, seed, plays, limit = 500) {
  const random = seeded(seed * 7919);
  const game = createGame(level, { random });
  const log = { events: {}, seconds: 0, game };
  const late = [null, null];
  while (!["won", "lost"].includes(game.phase) && log.seconds < limit) {
    if (game.phase === "ready") launch(game, random());
    if (plays) game.flippers.forEach((f, i) => {
      const on = game.balls.filter((b) => !b.rail && b.y > 715 && b.y < 800 && (b.x - f.x) * f.side > 2 && (b.x - f.x) * f.side < 84);
      if (!on.length) f.pressed = false;
      else if (!f.pressed) {
        const last = on.some((b) => (b.x - f.x) * f.side > 56);
        if (late[i] === null && (last || helps(game, i))) late[i] = Math.floor(random() * 3);
        if (late[i] !== null && late[i]-- === 0) f.pressed = true;
      }
      if (f.pressed || !on.length) late[i] = null;
    });
    for (const e of advance(game, 1 / 60)) log.events[e.type] = (log.events[e.type] ?? 0) + 1;
    log.seconds += 1 / 60;
    for (const b of game.balls) {
      assert.ok(Number.isFinite(b.x) && Number.isFinite(b.y), "the ball has a position");
      assert.ok(b.x > 12 && b.x < 428 && b.y > 10 && b.y < HEIGHT + 40, `the ball left the table at ${b.x}, ${b.y}`);
      if (!b.inLane && !b.rail) assert.ok(b.x < 399 || b.y < 260, "the ball did not go back into the lane");
    }
  }
  return log;
}

// One world for each process, when the variable is set: WORLD=0 node --test tests/
const worlds = process.env.WORLD ? [LEVELS[process.env.WORLD]] : LEVELS;
for (const level of worlds) {
  test(`${level.name}: each launch power brings the ball to the table`, () => {
    for (let power = 0; power <= 1; power += 0.1) {
      const game = createGame(level);
      assert.ok(launch(game, power));
      for (let i = 0; i < 180 && game.balls[0]?.inLane; i++) advance(game, 1 / 60);
      assert.equal(game.balls[0].inLane, false, `power ${power}`);
    }
  });

  test(`${level.name}: a game without a player ends`, () => {
    for (let seed = 1; seed <= 12; seed++) assert.equal(play(level, seed, false).game.phase, "lost", `seed ${seed}`);
  });

  test(`${level.name}: a player can finish the world`, () => {
    const logs = Array.from({ length: 12 }, (_, i) => play(level, i + 1, true));
    const won = logs.filter((l) => l.game.phase === "won").length;
    if (process.env.SHOW) {
      const events = {};
      const goals = {};
      for (const l of logs) {
        for (const k in l.events) events[k] = (events[k] ?? 0) + l.events[k];
        goals[l.game.goal] = (goals[l.game.goal] ?? 0) + 1;
      }
      console.log(level.name, "won", won, "seconds", Math.round(logs.reduce((s, l) => s + l.seconds, 0) / 12), "goal reached", JSON.stringify(goals), JSON.stringify(events));
    }
    assert.ok(won >= 1, "no player finished the world");
    assert.ok(logs.every((l) => l.seconds < 500), "a ball did not stop");
  });
}

test("all goals of a world count a part that the world has", () => {
  const parts = { bumper: "bumpers", target: "targets", drop: "drops", coin: "coins", spin: "spinners", hole: "holes", ramp: "ramps", boss: "boss" };
  for (const level of LEVELS) for (const goal of level.goals) assert.ok(level[parts[goal.type]], `${level.name}: ${goal.type}`);
});

test("a ball on a lifted flipper can reach each ramp", () => {
  for (const level of LEVELS) for (let index = 0; index < (level.ramps ?? []).length; index++) {
    let reached = false;
    for (const side of [0, 1]) for (let along = 16; along < 70 && !reached; along += 1) {
      const game = createGame(level);
      launch(game);
      const f = game.flippers[side];
      game.balls = [{ id: 0, x: f.x + f.side * along * Math.cos(f.angle), y: f.y + along * Math.sin(f.angle) - FLIPPER.base - BALL - 2, z: 0, vx: 0, vy: 0, vz: 0, inLane: false, rail: null, held: 0, still: 0 }];
      advance(game, 0.02);
      f.pressed = true;
      for (let i = 0; i < 240 && !reached; i++) reached = advance(game, 1 / 60).some((e) => e.type === "ramp" && e.index === index);
    }
    assert.ok(reached, `${level.name}, ramp ${index}`);
  }
});

test("a ball that is lost early comes back one time, and a world has three balls", () => {
  const game = createGame(LEVELS[0]);
  const lose = () => {
    game.balls = [{ ...game.balls[0], x: 203, y: HEIGHT + 5, inLane: false }];
    return advance(game, 1 / 60).map((e) => e.type).filter((type) => type !== "drain");
  };
  launch(game);
  assert.deepEqual(lose(), ["saved"]);
  launch(game);
  assert.deepEqual(lose(), ["next-ball"]);
  for (const expected of ["next-ball", "lost"]) {
    launch(game);
    game.saveLeft = 0;
    assert.deepEqual(lose(), [expected]);
  }
});

test("the goals follow each other, and the last one wins the world", () => {
  const game = createGame(LEVELS[0]);
  launch(game);
  const b = game.bumpers[0];
  for (let i = 0; i < 10; i++) {
    assert.equal(currentGoal(game).type, "bumper");
    game.balls = [{ ...game.balls[0], x: b.x, y: b.y + b.r + 12, vx: 0, vy: -300, inLane: false, rail: null }];
    advance(game, 0.03);
  }
  assert.equal(currentGoal(game).type, "target");
  game.goal = game.level.goals.length - 1;
  game.done = 1;
  const ramp = game.ramps[0];
  game.balls = [{ ...game.balls[0], rail: { ramp, s: ramp.length - 1, v: 300 }, held: 0 }];
  advance(game, 0.03);
  assert.equal(game.phase, "won");
  assert.equal(starsOf(game), 3);
});

test("a lit spring sends the ball out of a side trap one time", () => {
  for (const [side, x] of [[0, 27], [1, 380]]) {
    const game = createGame(LEVELS[0]);
    launch(game);
    game.saveLeft = 0;
    const fall = () => {
      game.balls = [{ ...game.balls[0], x, y: 690, vx: 0, vy: 200, inLane: false }];
      for (let i = 0; i < 60 && game.phase === "play" && game.ball === 1; i++) advance(game, 1 / 60);
    };
    fall();
    assert.equal(game.ball, 1);
    assert.equal(game.kicks[side], false);
    fall();
    assert.equal(game.ball, 2);
    assert.deepEqual(game.kicks, [true, true]);
  }
});

// Browsers keep a script for one hour. One changed file without a new number gives a mix of old and new files.
test("all files of the game have the same version number", () => {
  const read = (file) => readFileSync(new URL(`../../public/pinball/${file}`, import.meta.url), "utf8");
  const page = [...read("index.html").matchAll(/(?:src|href)="\/pinball\/[\w/]+\.(?:js|css)(|\?[^"]*)"/g)];
  const modules = ["game.js", "view.js", "sound.js", "music.js", "display.js", "levels.js", "table.js"].flatMap((file) => [...read(file).matchAll(/from "\.\/[\w/]+\.js([^"]*)"/g)]);
  assert.ok(page.length >= 5 && modules.length >= 7);
  assert.match(page[0][1], /^\?v=\d+$/);
  assert.deepEqual([...new Set([...page, ...modules].map((m) => m[1]))], [page[0][1]]);
});

test("the songs are in time and in tune", async () => {
  copyFileSync(new URL("../../public/pinball/music.js", import.meta.url), join(folder, "music.js"));
  const { MENU_SONG, SONGS, chord, parseBar, partOf } = await import(join(folder, "music.js"));
  assert.equal(SONGS.length, LEVELS.length);
  for (const [i, song] of [MENU_SONG, ...SONGS].entries()) {
    assert.equal(song.chords.length, 8);
    assert.equal(song.melody.length, 8);
    song.melody.forEach((bar, n) => {
      const notes = parseBar(bar);
      const where = `song ${i}, bar ${n + 1}`;
      assert.equal(notes.reduce((sum, note) => sum + note.length, 0), 16, where);
      for (const { note, length } of notes) assert.ok(length > 0 && (note === null || (note >= 60 && note <= 90)), where);
      assert.ok(chord(song.chords[n]).some((c) => (c - notes[0].note) % 12 === 0), `${where}: the first note is not in the chord`);
      // The long notes agree with the chord. A sixth, a seventh and a ninth are allowed, a half step above a chord note is not.
      for (const { note, length } of notes) if (note && length >= 4) for (const c of chord(song.chords[n])) assert.notEqual((((note - c) % 12) + 12) % 12, 1, `${where}: a long note is a half step above a chord note`);
    });
  }
  assert.deepEqual([0, 4, 12, 20, 28, 36].map(partOf), ["intro", "melody", "break", "full", "melody", "break"]);
});

// A file that is not in the list of sw.js is missing when there is no connection.
test("the app keeps each file that the game uses", () => {
  const read = (file) => readFileSync(new URL(`../../public/pinball/${file}`, import.meta.url), "utf8");
  const worker = read("sw.js");
  const version = worker.match(/const VERSION = (\d+);/)[1];
  assert.ok(read("index.html").includes(`/pinball/game.js?v=${version}"`), "sw.js and the page have the same version number");
  const list = (name) => JSON.parse(worker.match(new RegExp(`const ${name} = (\\[.*?\\])\\.map`))[1]);
  const kept = new Set([...list("SCRIPTS"), ...list("OTHERS")]);
  for (const file of kept) assert.ok(existsSync(new URL(`../../public/pinball/${file}`, import.meta.url)), `${file} does not exist`);
  const used = ["pinball.css", "game.js", "manifest.json"];
  for (const file of ["game.js", "view.js", "sound.js"]) used.push(...[...read(file).matchAll(/from "\.\/([\w/]+\.js)/g)].map((m) => m[1]));
  used.push(...[...read("pinball.css").matchAll(/url\("?(?:\/pinball\/|\.\/)?([^")]+\.woff2)/g)].map((m) => m[1]));
  used.push(...JSON.parse(read("manifest.json")).icons.map((icon) => icon.src.replace("/pinball/", "")));
  assert.ok(used.length > 14);
  for (const file of used) assert.ok(kept.has(file), `${file} is not in the list of sw.js`);
});
