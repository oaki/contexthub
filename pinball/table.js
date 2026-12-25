// The engine of Orbit Pinball: the physics and the rules, with no page and no drawing, so that a test can play it.
// Units are table units (440 x 860) and seconds. y points down the table, z points up from it.
// The tables of the worlds are data in levels.js.

export const WIDTH = 440;
export const HEIGHT = 860;
export const BALL = 10;
export const BALLS = 3;

const GRAVITY = 720;
const RAMP_GRAVITY = 900;
const STEP = 1 / 600;
const MAX_SPEED = 1650;
const WALL = 3;
const SAVE_SECONDS = 12;
const RAMP_WALL_TOP = 27; // Above this height of a ramp, a ball on the table rolls below it.

export const POINTS = { bumper: 100, sling: 10, target: 250, drop: 300, coin: 200, spin: 50, hole: 1000, ramp: 1000, boss: 1000, goal: 5000, world: 10000 };

export const mirror = (x) => 407 - x;
export const DOME = { x: 220, y: 220, r: 208 };
export const LANE = { x: 413, wall: 398, top: 252, rest: 796 };
export const GATE = [[428, 218], [398, 252]];
export const FLIPPER = { length: 73, base: 10, tip: 7, rest: 0.48, up: -0.55, speed: 21, y: 746, x: 118 };

const bothSides = (points) => [points, points.map(([x, y]) => [mirror(x), y])];
export const SLINGS = bothSides([[80, 562], [80, 640], [115, 676]]);
/** The wall between the side trap and the way to the flipper. */
export const GUIDES = bothSides([[42, 602], [42, 664], [112, 738]]);
/** They send a ball that falls along the side wall away from the side trap. */
export const DEFLECTORS = bothSides([[12, 470], [44, 516], [12, 560]]);

const lines = (points) => points.slice(1).map((b, i) => ({ a: points[i], b }));

const commonWalls = [
  { a: [12, 220], b: [12, HEIGHT + 60] },
  { a: [428, 220], b: [428, HEIGHT + 60] },
  { a: [LANE.wall, LANE.top], b: [LANE.wall, HEIGHT + 60] },
  ...GUIDES.flatMap(lines),
  ...GUIDES.map((g) => ({ a: g[1], b: [g[1][0], HEIGHT + 60] })),
  ...DEFLECTORS.flatMap(lines),
  ...SLINGS.flatMap(([top, corner, low], sling) => [{ a: top, b: corner }, { a: corner, b: low }, { a: top, b: low, sling }]),
];

/** A smooth way through the points of a ramp, with the distance from the mouth in each sample. */
export function buildRamp({ path, width = 42 }) {
  const samples = [];
  const at = (i) => path[Math.max(0, Math.min(path.length - 1, i))];
  for (let i = 0; i < path.length - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 24; k++) {
      const t = k / 24;
      samples.push([0, 1, 2].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t)));
    }
  }
  samples.push([...path.at(-1)]);
  let s = 0;
  const rail = samples.map((p, i) => {
    if (i) s += Math.hypot(...p.map((v, c) => v - samples[i - 1][c]));
    return { x: p[0], y: p[1], z: Math.max(0, p[2]), s };
  });
  const energy = (p) => RAMP_GRAVITY * p.z - GRAVITY * p.y;
  const need = Math.sqrt(2 * (Math.max(...rail.map(energy)) - energy(rail[0])));
  const [m, n] = [rail[0], rail[4]];
  const d = Math.hypot(n.x - m.x, n.y - m.y);
  const dir = [(n.x - m.x) / d, (n.y - m.y) / d];
  const low = rail.slice(0, rail.findIndex((p) => p.z >= RAMP_WALL_TOP) + 1);
  const side = (sign) => low.filter((_, i) => i % 6 === 0 || i === low.length - 1).map((p, i, list) => {
    const q = list[Math.min(i + 1, list.length - 1)];
    const o = list[Math.max(0, i - 1)];
    const l = Math.hypot(q.x - o.x, q.y - o.y);
    return [p.x + (sign * -(q.y - o.y) * width) / 2 / l, p.y + (sign * (q.x - o.x) * width) / 2 / l];
  });
  const [left, right] = [side(-1), side(1)];
  return { rail, length: s, need, mouth: [m.x, m.y], dir, width, walls: [...lines(left), ...lines(right), { a: left.at(-1), b: right.at(-1) }] };
}

export function railAt(ramp, s) {
  const { rail } = ramp;
  let low = 0;
  let high = rail.length - 1;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (rail[mid].s <= s) low = mid;
    else high = mid;
  }
  const [p, q] = [rail[low], rail[high]];
  const l = q.s - p.s;
  const t = Math.max(0, Math.min(1, (s - p.s) / l));
  return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, z: p.z + (q.z - p.z) * t, dx: (q.x - p.x) / l, dy: (q.y - p.y) / l, dz: (q.z - p.z) / l };
}

export function createGame(level, { random = Math.random } = {}) {
  const ramps = (level.ramps ?? []).map(buildRamp);
  const game = {
    level,
    random,
    phase: "ready", // ready: a ball waits in the lane. Then play, and at the end won or lost.
    score: 0,
    ball: 1,
    time: 0,
    saveLeft: 0,
    saveUsed: false,
    kicks: [], // the springs in the side traps: a lit one sends the ball back one time
    combo: 0,
    comboLeft: 0,
    balls: [],
    ramps,
    walls: [...commonWalls, ...(level.walls ?? []).flatMap(lines), ...ramps.flatMap((r) => r.walls)],
    bumpers: (level.bumpers ?? []).map(([x, y, r]) => ({ x, y, r })),
    targets: (level.targets ?? []).map(([ax, ay, bx, by]) => ({ a: [ax, ay], b: [bx, by], on: false })),
    drops: (level.drops ?? []).map(([ax, ay, bx, by]) => ({ a: [ax, ay], b: [bx, by], on: false })),
    coins: (level.coins ?? []).map(([x, y]) => ({ x, y, on: false })),
    spinners: (level.spinners ?? []).map(([ax, ay, bx, by]) => ({ a: [ax, ay], b: [bx, by], angle: 0, speed: 0 })),
    holes: (level.holes ?? []).map((h) => ({ ...h, wait: 0 })),
    boss: level.boss ? { ...level.boss, x0: level.boss.x, shield: true, pause: 0, hits: 0 } : null,
    goal: 0,
    done: 0,
    timers: { targets: 0, drops: 0, coins: 0 },
    flippers: [
      { side: 1, x: FLIPPER.x, y: FLIPPER.y, angle: FLIPPER.rest, omega: 0, pressed: false },
      { side: -1, x: mirror(FLIPPER.x), y: FLIPPER.y, angle: FLIPPER.rest, omega: 0, pressed: false },
    ],
    rest: 0,
  };
  game.balls.push(laneBall());
  game.kicks = [true, !level.hard];
  startGoal(game);
  return game;
}

let ids = 0;
function laneBall(vy = 0) {
  return { id: ++ids, x: LANE.x, y: LANE.rest, z: 0, vx: 0, vy, vz: 0, inLane: true, rail: null, held: 0, still: 0 };
}

export const currentGoal = (game) => game.level.goals[game.goal] ?? null;
/** One star for the finished world, and one more for each ball that is left. */
export const starsOf = (game) => (game.phase === "won" ? BALLS + 1 - game.ball : 0);

function startGoal(game) {
  game.done = 0;
  const goal = currentGoal(game);
  if (!goal) return;
  if (goal.type === "target") for (const t of game.targets) t.on = false;
  if (goal.type === "drop") for (const d of game.drops) d.on = false;
  if (goal.type === "coin") for (const c of game.coins) c.on = false;
  if (game.boss) game.boss.shield = goal.type !== "boss";
}

/** Counts a hit for the current goal of the world. */
function progress(game, type, events, amount = 1) {
  const goal = currentGoal(game);
  if (!goal || goal.type !== type) return;
  game.done = Math.min(goal.count, game.done + amount);
  events.push({ type: "progress" });
  if (game.done < goal.count) return;
  game.score += POINTS.goal;
  game.goal += 1;
  if (game.goal === game.level.goals.length) {
    game.score += POINTS.world + (BALLS - game.ball) * POINTS.goal;
    game.phase = "won";
    events.push({ type: "won" });
    return;
  }
  startGoal(game);
  events.push({ type: "goal", points: POINTS.goal, multiball: Boolean(goal.multiball) });
  if (goal.multiball && game.balls.length < 3) {
    game.balls.push(laneBall(-1280 - 100 * game.random()));
    game.saveLeft = SAVE_SECONDS;
  }
}

/** Sends the waiting ball up the lane. The lowest power is also sufficient to reach the table. */
export function launch(game, power = 0.5) {
  if (game.phase !== "ready") return false;
  game.balls[0].vy = -(1200 + 280 * Math.min(1, Math.max(0, power)));
  game.phase = "play";
  game.saveLeft = game.saveUsed ? 0 : (game.level.save ?? SAVE_SECONDS);
  return true;
}

/** Moves the game forward and returns what happened, for the sounds and the drawing. */
export function advance(game, seconds) {
  const events = [];
  game.rest += seconds;
  while (game.rest >= STEP) {
    game.rest -= STEP;
    step(game, events);
  }
  return events;
}

function step(game, events) {
  for (const f of game.flippers) {
    const goal = f.pressed ? FLIPPER.up : FLIPPER.rest;
    const before = f.angle;
    const most = FLIPPER.speed * STEP * (f.pressed ? 1 : 0.6);
    f.angle += Math.max(-most, Math.min(most, goal - f.angle));
    f.omega = (f.angle - before) / STEP;
  }
  game.time += STEP;
  if (game.boss) {
    game.boss.pause = Math.max(0, game.boss.pause - STEP);
    game.boss.x = game.boss.x0 + Math.sin(game.time * game.boss.speed) * game.boss.range;
  }
  if (game.phase !== "play") return;

  if (!game.balls.some((b) => b.inLane)) game.saveLeft = Math.max(0, game.saveLeft - STEP);
  game.comboLeft = Math.max(0, game.comboLeft - STEP);
  if (!game.comboLeft) game.combo = 0;
  for (const [kind, items] of [["targets", game.targets], ["drops", game.drops], ["coins", game.coins]]) {
    if (!game.timers[kind]) continue;
    game.timers[kind] -= STEP;
    if (game.timers[kind] > 0) continue;
    game.timers[kind] = 0;
    for (const item of items) item.on = false;
    events.push({ type: "reset", kind });
  }
  for (const spinner of game.spinners) {
    if (!spinner.speed) continue;
    const before = Math.floor(spinner.angle / Math.PI);
    spinner.angle += spinner.speed * STEP;
    spinner.speed *= 1 - 0.9 * STEP;
    if (spinner.speed < 2) spinner.speed = 0;
    if (Math.floor(spinner.angle / Math.PI) === before) continue;
    game.score += POINTS.spin;
    events.push({ type: "spin", speed: spinner.speed });
    progress(game, "spin", events);
  }

  for (const ball of [...game.balls]) {
    if (game.phase !== "play") return;
    if (ball.held > 0) holdBall(game, ball, events);
    else if (ball.rail) rideRamp(game, ball, events);
    else moveBall(game, ball, events);
  }
  for (let i = 0; i < game.balls.length; i++) for (let k = i + 1; k < game.balls.length; k++) hitEachOther(game.balls[i], game.balls[k]);

  const left = game.balls.filter((b) => b.y <= HEIGHT);
  for (const b of game.balls) if (b.y > HEIGHT) events.push({ type: b.x < 45 || b.x > 362 ? "side-drain" : "drain", x: b.x });
  if (left.length === game.balls.length || game.phase !== "play") return;
  game.balls = left;
  if (left.length > 0) return void events.push({ type: "one-less" });
  if (game.saveLeft > 0) {
    game.saveUsed = true;
    events.push({ type: "saved" });
  } else if (game.ball < BALLS) {
    game.ball += 1;
    game.saveUsed = false;
    game.kicks = [true, !game.level.hard];
    events.push({ type: "next-ball" });
  } else {
    game.phase = "lost";
    return void events.push({ type: "lost" });
  }
  game.phase = "ready";
  game.balls = [laneBall()];
}

function rideRamp(game, ball, events) {
  const { ramp } = ball.rail;
  const p = railAt(ramp, ball.rail.s);
  ball.rail.v += (GRAVITY * p.dy - RAMP_GRAVITY * p.dz) * STEP;
  ball.rail.s += ball.rail.v * STEP;
  const q = railAt(ramp, Math.max(0, Math.min(ramp.length, ball.rail.s)));
  Object.assign(ball, { x: q.x, y: q.y, z: q.z, vx: q.dx * ball.rail.v, vy: q.dy * ball.rail.v });
  if (ball.rail.s <= 0) {
    ball.rail = null;
    ball.x -= ramp.dir[0] * 2;
    ball.y -= ramp.dir[1] * 2;
    return;
  }
  if (ball.rail.s < ramp.length) return;
  const index = game.ramps.indexOf(ramp);
  ball.rail = null;
  const speed = Math.min(220, Math.hypot(ball.vx, ball.vy));
  ball.vx = q.dx * speed;
  ball.vy = q.dy * speed;
  game.combo = Math.min(5, game.combo + 1);
  game.comboLeft = 7;
  const points = POINTS.ramp * game.combo;
  game.score += points;
  events.push({ type: "ramp", index, points, combo: game.combo, x: q.x, y: q.y, z: q.z });
  progress(game, "ramp", events);
}

function holdBall(game, ball, events) {
  ball.held -= STEP;
  const hole = game.holes[ball.hole];
  ball.x += (hole.x - ball.x) * 0.03;
  ball.y += (hole.y - ball.y) * 0.03;
  ball.z = Math.max(-14, ball.z - 60 * STEP);
  if (ball.held > 0) return;
  ball.held = 0;
  ball.z = 0;
  [ball.vx, ball.vy] = hole.eject;
  ball.vx += (game.random() - 0.5) * 60;
  hole.wait = 0.8;
  events.push({ type: "eject", x: hole.x, y: hole.y });
}

function moveBall(game, ball, events) {
  ball.vy += GRAVITY * STEP;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > MAX_SPEED) {
    ball.vx *= MAX_SPEED / speed;
    ball.vy *= MAX_SPEED / speed;
  }
  const from = [ball.x, ball.y];
  ball.x += ball.vx * STEP;
  ball.y += ball.vy * STEP;
  if (ball.z > 0) {
    ball.vz -= 1400 * STEP;
    ball.z = Math.max(0, ball.z + ball.vz * STEP);
  } else ball.vz = 0;

  // The spring holds a ball that comes back down the lane, and sends it up again.
  if (ball.inLane && ball.y > LANE.rest) {
    ball.y = LANE.rest;
    ball.vy = -1300;
  }
  // The gate lets the ball out of the lane and does not let it in again.
  if (ball.inLane && ball.x < LANE.wall - 14) ball.inLane = false;
  if (!ball.inLane) hitLine(ball, GATE[0], GATE[1], WALL, 0.35);

  if (ball.y < DOME.y) {
    const dx = ball.x - DOME.x;
    const dy = ball.y - DOME.y;
    const d = Math.hypot(dx, dy);
    if (d > DOME.r - BALL) bounce(ball, -dx / d, -dy / d, d - DOME.r + BALL, 0.25);
  }
  for (const wall of game.walls) {
    const hit = hitLine(ball, wall.a, wall.b, WALL, 0.42, 0, 0, wall.sling === undefined ? 0 : 340);
    if (hit > 40 && wall.sling !== undefined) {
      game.score += POINTS.sling;
      events.push({ type: "sling", index: wall.sling, x: ball.x, y: ball.y });
    } else if (hit > 160) events.push({ type: "wall", force: hit, x: ball.x, y: ball.y });
  }
  for (const ramp of game.ramps) {
    const along = (x, y) => (x - ramp.mouth[0]) * ramp.dir[0] + (y - ramp.mouth[1]) * ramp.dir[1];
    const across = Math.abs((ball.x - ramp.mouth[0]) * ramp.dir[1] - (ball.y - ramp.mouth[1]) * ramp.dir[0]);
    if (across > ramp.width / 2 || along(...from) >= 0 || along(ball.x, ball.y) < 0) continue;
    let v = ball.vx * ramp.dir[0] + ball.vy * ramp.dir[1];
    // A good shot always gets to the top. A weak one rolls back.
    if (v > ramp.need * 0.74) v = Math.max(v, ramp.need * 1.08);
    ball.rail = { ramp, s: 0.01, v };
    events.push({ type: "ramp-in", index: game.ramps.indexOf(ramp), x: ball.x, y: ball.y });
    return;
  }

  game.bumpers.forEach((b, index) => {
    if (!hitRound(ball, b.x, b.y, b.r, 560)) return;
    game.score += POINTS.bumper;
    events.push({ type: "bumper", index, points: POINTS.bumper, x: b.x, y: b.y });
    progress(game, "bumper", events);
  });
  const { boss } = game;
  if (boss && boss.hits < boss.life && hitRound(ball, boss.x, boss.y, boss.r, 620) && !boss.pause) {
    boss.pause = 0.25;
    if (boss.shield) events.push({ type: "shield", x: boss.x, y: boss.y });
    else {
      boss.hits += 1;
      game.score += POINTS.boss;
      events.push({ type: "boss", points: POINTS.boss, x: boss.x, y: boss.y });
      progress(game, "boss", events);
    }
  }
  for (const [kind, single, items] of [["targets", "target", game.targets], ["drops", "drop", game.drops]]) {
    items.forEach((item, index) => {
      if (kind === "drops" && item.on) return;
      const hit = hitLine(ball, item.a, item.b, WALL, 0.5);
      if (hit < 30 || item.on) return;
      item.on = true;
      game.score += POINTS[single];
      events.push({ type: single, index, points: POINTS[single], x: (item.a[0] + item.b[0]) / 2, y: (item.a[1] + item.b[1]) / 2 });
      if (items.every((i) => i.on)) game.timers[kind] = 1.6;
      progress(game, single, events);
    });
  }
  game.coins.forEach((coin, index) => {
    if (coin.on || Math.hypot(ball.x - coin.x, ball.y - coin.y) > BALL + 13) return;
    coin.on = true;
    game.score += POINTS.coin;
    events.push({ type: "coin", index, points: POINTS.coin, x: coin.x, y: coin.y });
    if (game.coins.every((c) => c.on)) {
      game.timers.coins = 1.2;
      game.kicks = [true, true];
      events.push({ type: "kicks-on" });
    }
    progress(game, "coin", events);
  });
  for (const s of game.spinners) {
    const nx = s.b[1] - s.a[1];
    const ny = -(s.b[0] - s.a[0]);
    const l2 = nx * nx + ny * ny;
    const sideOf = (x, y) => (x - s.a[0]) * nx + (y - s.a[1]) * ny;
    const t = ((ball.x - s.a[0]) * -ny + (ball.y - s.a[1]) * nx) / l2;
    if (t < 0 || t > 1 || sideOf(...from) > 0 === sideOf(ball.x, ball.y) > 0) continue;
    s.speed = Math.min(46, s.speed + Math.abs(ball.vx * nx + ball.vy * ny) / Math.sqrt(l2) / 24);
  }
  game.holes.forEach((hole, index) => {
    hole.wait = Math.max(0, hole.wait - STEP);
    if (hole.wait || Math.hypot(ball.x - hole.x, ball.y - hole.y) > 12 || Math.hypot(ball.vx, ball.vy) > 1100) return;
    Object.assign(ball, { held: 1, hole: index, vx: 0, vy: 0 });
    game.score += POINTS.hole;
    events.push({ type: "hole", index, points: POINTS.hole, x: hole.x, y: hole.y });
    progress(game, "hole", events);
  });
  const trap = ball.x < GUIDES[0][1][0] ? 0 : ball.x > GUIDES[1][1][0] ? 1 : -1;
  if (trap >= 0 && !ball.inLane && ball.y > 720 && ball.vy > 0 && game.kicks[trap]) {
    game.kicks[trap] = false;
    ball.vx = 0;
    ball.vy = -1050;
    events.push({ type: "kick", index: trap, x: ball.x, y: ball.y });
  }
  for (const flipper of game.flippers) hitFlipper(ball, flipper);

  // A ball that stands still gets a small push. A player who holds it on a flipper does so on purpose.
  const cradled = ball.y > 660 && game.flippers.some((f) => f.pressed);
  ball.still = !cradled && !ball.inLane && Math.hypot(ball.vx, ball.vy) < 15 ? ball.still + STEP : 0;
  if (ball.still > 0.8) {
    ball.vx += (game.random() - 0.5) * 400;
    ball.vy -= 260;
    ball.still = 0;
  }
}

export function flipperTip(f) {
  return [f.x + f.side * Math.cos(f.angle) * FLIPPER.length, f.y + Math.sin(f.angle) * FLIPPER.length];
}

function hitFlipper(ball, f) {
  const dirX = f.side * Math.cos(f.angle);
  const dirY = Math.sin(f.angle);
  const along = Math.max(0, Math.min(FLIPPER.length, (ball.x - f.x) * dirX + (ball.y - f.y) * dirY));
  const thickness = FLIPPER.base + ((FLIPPER.tip - FLIPPER.base) * along) / FLIPPER.length;
  hitLine(ball, [f.x, f.y], flipperTip(f), thickness, 0.3, -f.side * Math.sin(f.angle) * f.omega * along, Math.cos(f.angle) * f.omega * along);
}

function hitRound(ball, x, y, r, kick) {
  const dx = ball.x - x;
  const dy = ball.y - y;
  const d = Math.hypot(dx, dy) || 1;
  if (d >= r + BALL) return false;
  bounce(ball, dx / d, dy / d, r + BALL - d, 0.7, 0, 0, kick);
  return true;
}

/** The ball against a line with round ends. Returns the speed of the impact, or 0 when they do not touch. */
function hitLine(ball, a, b, thickness, restitution, surfaceX = 0, surfaceY = 0, kick = 0) {
  const lx = b[0] - a[0];
  const ly = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((ball.x - a[0]) * lx + (ball.y - a[1]) * ly) / (lx * lx + ly * ly)));
  const dx = ball.x - (a[0] + t * lx);
  const dy = ball.y - (a[1] + t * ly);
  const d = Math.hypot(dx, dy);
  const least = thickness + BALL;
  if (d >= least || d === 0) return 0;
  return bounce(ball, dx / d, dy / d, least - d, restitution, surfaceX, surfaceY, kick);
}

function bounce(ball, nx, ny, depth, restitution, surfaceX = 0, surfaceY = 0, kick = 0) {
  ball.x += nx * depth;
  ball.y += ny * depth;
  const toward = -((ball.vx - surfaceX) * nx + (ball.vy - surfaceY) * ny);
  if (toward <= 0) return 0;
  // A soft touch does not bounce, so that the ball rolls and does not shake.
  let away = toward < 30 ? 0 : toward * restitution;
  if (kick && toward > 25) away = Math.max(away, kick);
  ball.vx += (toward + away) * nx;
  ball.vy += (toward + away) * ny;
  return toward;
}

function hitEachOther(one, two) {
  if (one.rail || two.rail || one.held || two.held) return;
  const dx = two.x - one.x;
  const dy = two.y - one.y;
  const d = Math.hypot(dx, dy);
  if (d === 0 || d >= 2 * BALL) return;
  const nx = dx / d;
  const ny = dy / d;
  const push = (2 * BALL - d) / 2;
  one.x -= nx * push;
  one.y -= ny * push;
  two.x += nx * push;
  two.y += ny * push;
  const toward = (one.vx - two.vx) * nx + (one.vy - two.vy) * ny;
  if (toward <= 0) return;
  one.vx -= toward * nx;
  one.vy -= toward * ny;
  two.vx += toward * nx;
  two.vy += toward * ny;
}
