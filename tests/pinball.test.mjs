// Plays Orbit Pinball without a page:  node --test tests/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const source = readFileSync(new URL("../pinball/table.js", import.meta.url), "utf8");
const { advance, createGame, HEIGHT, launch, TARGETS, PLANETS } = await import(`data:text/javascript,${encodeURIComponent(source)}`);

function seeded(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

/** A simple player: it lifts a flipper when a ball is near it. With skill 0 it does nothing. */
function play(seed, skill, limit = 600) {
  const random = seeded(seed);
  const game = createGame({ random });
  const log = { events: {}, seconds: 0, ballSeconds: [], game };
  let ballStart = 0;
  while (game.phase !== "over" && log.seconds < limit) {
    if (game.phase === "ready") {
      launch(game, random());
      ballStart = log.seconds;
    }
    for (const f of game.flippers) {
      const near = game.balls.some((b) => b.y > 585 && b.y < 640 && b.vy > -50 && Math.abs(b.x - f.x - f.side * 38) < 24);
      if (near && random() < skill) f.pressed = true;
      else if (!near) f.pressed = false;
    }
    for (const e of advance(game, 1 / 60)) {
      log.events[e.type] = (log.events[e.type] ?? 0) + 1;
      if (["next-ball", "over", "saved"].includes(e.type)) log.ballSeconds.push(log.seconds - ballStart);
    }
    log.seconds += 1 / 60;
    for (const b of game.balls) {
      assert.ok(Number.isFinite(b.x) && Number.isFinite(b.y), "the ball has a position");
      assert.ok(b.x > 10 && b.x < 390 && b.y > 10 && b.y < HEIGHT + 40, `the ball left the table at ${b.x}, ${b.y}`);
      if (!b.inLane) assert.ok(b.x < 361 || b.y < 232, "the ball did not go back into the lane");
    }
  }
  return log;
}

test("each launch power brings the ball to the table", () => {
  for (let power = 0; power <= 1; power += 0.05) {
    const game = createGame();
    assert.ok(launch(game, power));
    for (let i = 0; i < 150 && game.balls[0]?.inLane; i++) advance(game, 1 / 60);
    assert.equal(game.balls[0].inLane, false, `power ${power}`);
  }
});

test("games without a player end, and the ball does not stop or leave the table", () => {
  for (let seed = 1; seed <= 60; seed++) assert.equal(play(seed, 0).game.phase, "over", `seed ${seed}`);
});

test("a player who moves the flippers plays longer and gets more points", () => {
  const sum = (skill) => {
    const logs = Array.from({ length: 20 }, (_, i) => play(i + 1, skill));
    return { score: logs.reduce((s, l) => s + l.game.score, 0) / 20, seconds: logs.reduce((s, l) => s + l.seconds, 0) / 20, logs };
  };
  const idle = sum(0);
  const active = sum(0.3);
  if (process.env.SHOW) for (const [n, x] of [["idle", idle], ["active", active]]) console.log(n, Math.round(x.score), Math.round(x.seconds), x.logs.reduce((a, l) => { for (const k in l.events) a[k] = (a[k] ?? 0) + l.events[k]; return a; }, {}));
  assert.ok(active.score > idle.score * 1.3, `${active.score} against ${idle.score}`);
  assert.ok(active.seconds > idle.seconds);
});

test("a flipper sends a ball that lies on it to the planets", () => {
  let highest = HEIGHT;
  for (let x = 130; x <= 160; x += 5) {
    const game = createGame();
    launch(game);
    game.balls = [{ x, y: 585, vx: 0, vy: 0, inLane: false, still: 0 }];
    advance(game, 0.12);
    game.flippers[0].pressed = true;
    for (let i = 0; i < 90; i++) {
      advance(game, 1 / 60);
      if (game.balls[0]) highest = Math.min(highest, game.balls[0].y);
    }
  }
  assert.ok(highest < PLANETS[2].y, `highest point ${highest}`);
});

test("six lit targets bring a second ball", () => {
  const game = createGame();
  launch(game);
  game.targets.fill(true);
  game.targets[0] = false;
  const t = TARGETS[0];
  game.balls = [{ x: t.x + 20, y: t.y + 12, vx: -200, vy: 0, inLane: false, still: 0 }];
  const events = advance(game, 0.1).map((e) => e.type);
  assert.ok(events.includes("two-balls"));
  assert.equal(game.balls.length, 2);
  assert.ok(game.targets.every((lit) => !lit));
});

test("a ball that is lost early comes back, and a game has three balls", () => {
  const game = createGame();
  const lose = () => {
    game.balls = [{ x: 184, y: HEIGHT + 30, vx: 0, vy: 0, inLane: false, still: 0 }];
    return advance(game, 1 / 60).map((e) => e.type);
  };
  launch(game);
  assert.deepEqual(lose(), ["saved"]);
  launch(game);
  assert.equal(game.saveLeft, 0, "the same ball does not come back again");
  game.phase = "ready";
  assert.equal(game.ballNumber, 1);
  for (const expected of ["next-ball", "next-ball", "over"]) {
    launch(game);
    game.saveLeft = 0;
    assert.deepEqual(lose(), [expected]);
  }
});
