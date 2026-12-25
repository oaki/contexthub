// The table of Orbit Pinball: the physics and the rules, with no page and no drawing, so that a test can play it.
// Units are table units (400 x 700) and seconds. The y axis points down.

export const WIDTH = 400;
export const HEIGHT = 700;
export const BALL_RADIUS = 9;
export const BALLS_PER_GAME = 3;

const GRAVITY = 560;
const STEP = 1 / 600;
const MAX_SPEED = 1250;
const WALL = 3;
const SAVE_SECONDS = 12;

export const DOME = { x: 200, y: 200, r: 190 };
export const LANE = { x: 376.5, wallX: 360, top: 232, restY: 640 };

// a and b are the ends. The kick is the lowest speed at which the ball leaves the part.
export const SLINGS = [
  { points: [[46, 450], [46, 506], [92, 544]] },
  { points: [[321, 450], [321, 506], [275, 544]] },
];
export const GUIDES = [
  [[10, 520], [108, 602]],
  [[357, 520], [259, 602]],
];
export const GATE = [[390, 200], [360, 232]];

const walls = [
  { a: [10, 200], b: [10, 520] },
  { a: [390, 200], b: [390, 700] },
  { a: [LANE.wallX, LANE.top], b: [LANE.wallX, 700] },
  ...GUIDES.map(([a, b]) => ({ a, b })),
  ...SLINGS.flatMap(({ points: [top, corner, low] }, sling) => [
    { a: top, b: corner },
    { a: corner, b: low },
    { a: top, b: low, sling },
  ]),
];

export const PLANETS = [
  { x: 128, y: 226, r: 25 },
  { x: 240, y: 226, r: 25 },
  { x: 184, y: 318, r: 28 },
];
export const STARS = [
  { x: 98, y: 118 },
  { x: 184, y: 82 },
  { x: 270, y: 118 },
];
export const TARGETS = [300, 338, 376].flatMap((y) => [
  { x: 14, y, length: 24 },
  { x: 353, y, length: 24 },
]);

export const FLIPPER = { length: 60, r: 6, rest: 0.5, up: -0.52, speed: 17 };

export const POINTS = { planet: 100, star: 50, target: 50, sling: 10, twoBalls: 1000 };

export function createGame({ random = Math.random } = {}) {
  const game = {
    phase: "ready", // ready: a ball waits in the lane; play; over
    score: 0,
    ballNumber: 1,
    level: 1,
    saveLeft: 0,
    saveUsed: false, // one ball comes back only once, so that each game ends
    balls: [],
    stars: STARS.map(() => false),
    targets: TARGETS.map(() => false),
    flippers: [
      { side: 1, x: 112, y: 608, angle: FLIPPER.rest, omega: 0, pressed: false },
      { side: -1, x: 255, y: 608, angle: FLIPPER.rest, omega: 0, pressed: false },
    ],
    random,
    rest: 0,
  };
  game.balls.push(laneBall());
  return game;
}

function laneBall(vy = 0) {
  return { x: LANE.x, y: LANE.restY, vx: 0, vy, inLane: true, still: 0 };
}

/** Sends the waiting ball up the lane. The lowest power is also sufficient to reach the table. */
export function launch(game, power = 0.5) {
  if (game.phase !== "ready") return false;
  game.balls[0].vy = -(1000 + 220 * Math.min(1, Math.max(0, power)));
  game.phase = "play";
  game.saveLeft = game.saveUsed ? 0 : SAVE_SECONDS;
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
    const most = FLIPPER.speed * STEP;
    f.angle += Math.max(-most, Math.min(most, goal - f.angle));
    f.omega = (f.angle - before) / STEP;
  }
  if (game.phase !== "play") return;
  if (!game.balls.some((ball) => ball.inLane)) game.saveLeft = Math.max(0, game.saveLeft - STEP);

  for (const ball of [...game.balls]) moveBall(game, ball, events);
  if (game.balls.length === 2) hitEachOther(...game.balls);

  const lost = game.balls.filter((ball) => ball.y > HEIGHT + 20);
  if (lost.length === 0) return;
  game.balls = game.balls.filter((ball) => !lost.includes(ball));
  if (game.balls.length > 0) return void events.push({ type: "one-ball-left" });
  if (game.saveLeft > 0) {
    game.phase = "ready";
    game.saveUsed = true;
    game.balls = [laneBall()];
    events.push({ type: "saved" });
  } else if (game.ballNumber < BALLS_PER_GAME) {
    game.phase = "ready";
    game.ballNumber += 1;
    game.saveUsed = false;
    game.balls = [laneBall()];
    events.push({ type: "next-ball" });
  } else {
    game.phase = "over";
    events.push({ type: "over" });
  }
}

function moveBall(game, ball, events) {
  ball.vy += GRAVITY * STEP;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > MAX_SPEED) {
    ball.vx *= MAX_SPEED / speed;
    ball.vy *= MAX_SPEED / speed;
  }
  ball.x += ball.vx * STEP;
  ball.y += ball.vy * STEP;

  // The spring holds a ball that comes back down the lane, and sends it up again.
  if (ball.inLane && ball.y > LANE.restY) {
    ball.y = LANE.restY;
    ball.vy = -1100;
  }
  // The gate lets the ball out of the lane and does not let it in again.
  if (ball.inLane && ball.x < 346) ball.inLane = false;
  if (!ball.inLane) hitLine(ball, GATE[0], GATE[1], WALL, 0.4);

  if (ball.y < DOME.y) {
    const dx = ball.x - DOME.x;
    const dy = ball.y - DOME.y;
    const d = Math.hypot(dx, dy);
    const most = DOME.r - BALL_RADIUS;
    if (d > most) bounce(ball, -dx / d, -dy / d, d - most, 0.25);
  }
  for (const wall of walls) {
    const hit = hitLine(ball, wall.a, wall.b, WALL, 0.45, 0, 0, wall.sling === undefined ? 0 : 330);
    if (hit > 30 && wall.sling !== undefined) {
      game.score += POINTS.sling;
      events.push({ type: "sling", index: wall.sling, points: POINTS.sling, x: ball.x, y: ball.y });
    }
  }
  PLANETS.forEach((planet, index) => {
    const dx = ball.x - planet.x;
    const dy = ball.y - planet.y;
    const d = Math.hypot(dx, dy) || 1;
    const least = planet.r + BALL_RADIUS;
    if (d >= least) return;
    bounce(ball, dx / d, dy / d, least - d, 0.8, 0, 0, 400);
    const points = POINTS.planet * game.level;
    game.score += points;
    events.push({ type: "planet", index, points, x: planet.x, y: planet.y - planet.r });
  });
  TARGETS.forEach((target, index) => {
    const hit = hitLine(ball, [target.x, target.y], [target.x, target.y + target.length], WALL, 0.6);
    if (hit < 20 || game.targets[index]) return;
    game.targets[index] = true;
    game.score += POINTS.target;
    events.push({ type: "target", index, points: POINTS.target, x: target.x < 200 ? 40 : 328, y: target.y });
    if (!game.targets.every(Boolean)) return;
    game.targets.fill(false);
    game.score += POINTS.twoBalls;
    if (game.balls.length === 1) game.balls.push(laneBall(-1120 - 60 * game.random()));
    events.push({ type: "two-balls", points: POINTS.twoBalls, x: 184, y: 400 });
  });
  STARS.forEach((star, index) => {
    if (game.stars[index] || Math.hypot(ball.x - star.x, ball.y - star.y) > BALL_RADIUS + 13) return;
    game.stars[index] = true;
    game.score += POINTS.star;
    events.push({ type: "star", index, points: POINTS.star, x: star.x, y: star.y });
    if (!game.stars.every(Boolean)) return;
    game.stars.fill(false);
    game.level = Math.min(5, game.level + 1);
    events.push({ type: "level", x: 184, y: 160 });
  });
  for (const flipper of game.flippers) hitFlipper(ball, flipper);

  // A ball that stands still gets a small push. A child who holds it on a flipper does so on purpose.
  const held = game.flippers.some((f) => f.pressed);
  ball.still = !held && !ball.inLane && Math.hypot(ball.vx, ball.vy) < 12 ? ball.still + STEP : 0;
  if (ball.still > 1.5) {
    ball.vx += (game.random() - 0.5) * 300;
    ball.vy -= 200;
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
  const surfaceX = -f.side * Math.sin(f.angle) * f.omega * along;
  const surfaceY = Math.cos(f.angle) * f.omega * along;
  hitLine(ball, [f.x, f.y], flipperTip(f), FLIPPER.r, 0.35, surfaceX, surfaceY);
}

/** The ball against a line with round ends. Returns the speed of the impact, or 0 when they do not touch. */
function hitLine(ball, a, b, thickness, restitution, surfaceX = 0, surfaceY = 0, kick = 0) {
  const lx = b[0] - a[0];
  const ly = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((ball.x - a[0]) * lx + (ball.y - a[1]) * ly) / (lx * lx + ly * ly)));
  const dx = ball.x - (a[0] + t * lx);
  const dy = ball.y - (a[1] + t * ly);
  const d = Math.hypot(dx, dy);
  const least = thickness + BALL_RADIUS;
  if (d >= least || d === 0) return 0;
  return bounce(ball, dx / d, dy / d, least - d, restitution, surfaceX, surfaceY, kick);
}

function bounce(ball, nx, ny, depth, restitution, surfaceX = 0, surfaceY = 0, kick = 0) {
  ball.x += nx * depth;
  ball.y += ny * depth;
  const toward = -((ball.vx - surfaceX) * nx + (ball.vy - surfaceY) * ny);
  if (toward <= 0) return 0;
  // A soft touch does not bounce, so that the ball rolls and does not shake.
  let away = toward < 25 ? 0 : toward * restitution;
  if (kick && toward > 30) away = Math.max(away, kick);
  ball.vx += (toward + away) * nx;
  ball.vy += (toward + away) * ny;
  return toward;
}

function hitEachOther(one, two) {
  const dx = two.x - one.x;
  const dy = two.y - one.y;
  const d = Math.hypot(dx, dy);
  if (d === 0 || d >= 2 * BALL_RADIUS) return;
  const nx = dx / d;
  const ny = dy / d;
  const push = (2 * BALL_RADIUS - d) / 2;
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
