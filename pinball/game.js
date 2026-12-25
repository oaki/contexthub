// Orbit Pinball on the page: drawing, controls and sound. The physics and the rules are in table.js.
// The game keeps nothing on the device: the best score lasts until the page closes.
import { advance, BALL_RADIUS, BALLS_PER_GAME, createGame, DOME, FLIPPER, flipperTip, GATE, GUIDES, HEIGHT, LANE, launch, PLANETS, SLINGS, STARS, TARGETS, WIDTH } from "./table.js";

const $ = (id) => document.getElementById(id);
const canvas = $("table");
const ctx = canvas.getContext("2d");
const mainButton = $("main-button");
const pauseButton = $("pause");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const INK = "#171714";
const PAPER = "#f3f0e8";
const LIME = "#c9ff45";
const CORAL = "#ff795f";
const VIOLET = "#a66cff";
const YELLOW = "#ffcd3c";
const NIGHT = "#1d2660";
const NIGHT_LINE = "#3a478f";
const PLANET_COLOURS = [LIME, CORAL, YELLOW];

let game = createGame();
let started = false;
let paused = false;
let slow = false;
let best = 0;
let charge = null; // the time when the player started to pull the spring
let overAt = 0;
const glow = { planet: [0, 0, 0], sling: [0, 0] };
let pops = [];

// Sound: short tones made in the browser, so there is no file to load.
let audio = null;
let soundOn = true;
function tone(from, to, seconds, type = "triangle", volume = 0.12, delay = 0) {
  if (!soundOn) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume();
    const start = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds);
  } catch {
    soundOn = false;
  }
}
const tune = (notes) => notes.forEach((note, i) => tone(note, note, 0.18, "triangle", 0.12, i * 0.1));

function count(name) {
  try {
    window.umami?.track(name);
  } catch {}
}

function say(text) {
  $("status").textContent = text;
}

function showScore() {
  best = Math.max(best, game.score);
  $("score").textContent = game.score.toLocaleString("en-GB");
  $("best").textContent = best.toLocaleString("en-GB");
  $("ball").textContent = `${game.ballNumber} of ${BALLS_PER_GAME}`;
}

function showPhase() {
  mainButton.textContent = game.phase === "over" ? "Play again" : "Launch";
  mainButton.setAttribute("aria-disabled", String(game.phase === "play" || paused));
  pauseButton.textContent = paused ? "Carry on" : "Pause";
  pauseButton.setAttribute("aria-disabled", String(game.phase !== "play"));
  canvas.dataset.phase = game.phase;
}

function react(event) {
  if (event.points) pops.push({ x: event.x, y: event.y, text: `+${event.points}`, age: 0 });
  switch (event.type) {
    case "planet":
      glow.planet[event.index] = 1;
      tone([523, 659, 784][event.index], [784, 988, 1175][event.index], 0.16);
      break;
    case "sling":
      glow.sling[event.index] = 1;
      tone(220, 330, 0.09, "square", 0.04);
      break;
    case "target":
      tone(880, 880, 0.1);
      break;
    case "star":
      tone(1047, 1568, 0.2, "sine");
      break;
    case "level":
      pops.push({ x: event.x, y: event.y, text: `Planets: ${game.level * 100}`, age: 0, large: true });
      tune([523, 659, 784, 1047]);
      say(`All three stars. A planet now gives ${game.level * 100} points.`);
      break;
    case "two-balls":
      pops.push({ x: event.x, y: event.y + 34, text: "Two balls!", age: 0, large: true });
      tune([659, 784, 988, 1319]);
      say("All six lights are on. Now you have two balls.");
      break;
    case "saved":
      tune([392, 523]);
      say("The ball came back. Launch it again.");
      break;
    case "next-ball":
      tone(330, 165, 0.35, "sine");
      say(`Ball ${game.ballNumber} of ${BALLS_PER_GAME}. ${game.score} points.`);
      break;
    case "over":
      overAt = performance.now();
      tune([523, 494, 440, 523]);
      say(`The game is over. You have ${game.score} points.`);
      count("pinball_game_finished");
      break;
  }
}

// Controls. Each finger and each key holds a flipper by itself.
const holds = new Map();
function hold(id, side) {
  if (paused) return;
  if (!holds.has(id)) tone(140, 90, 0.05, "square", 0.05);
  holds.set(id, side);
  moveFlippers();
}
function release(id) {
  holds.delete(id);
  moveFlippers();
}
function moveFlippers() {
  const sides = [...holds.values()];
  game.flippers[0].pressed = sides.includes("left");
  game.flippers[1].pressed = sides.includes("right");
}

function pull() {
  if (paused || charge !== null) return;
  if (game.phase === "ready") charge = performance.now();
}
function letGo() {
  if (charge === null) return;
  shoot(power());
}
const power = () => (charge === null ? 0 : Math.min(1, (performance.now() - charge) / 900));
function shoot(strength) {
  charge = null;
  if (!launch(game, strength)) return;
  if (!started) count("pinball_game_started");
  started = true;
  tone(180, 720, 0.3, "sawtooth", 0.05);
  say("");
  showPhase();
}
function again() {
  // A child who still taps when the last ball falls does not lose sight of the result.
  if (performance.now() - overAt < 800) return;
  game = createGame();
  started = false;
  pops = [];
  moveFlippers();
  say(`Ball 1 of ${BALLS_PER_GAME}.`);
  showScore();
  showPhase();
}

function setPaused(value) {
  paused = value && game.phase === "play";
  if (value) {
    charge = null;
    holds.clear();
    moveFlippers();
  }
  if (paused) say("The game waits.");
  else if (game.phase === "play") say("");
  showPhase();
}

const FLIPPER_KEYS = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const side = FLIPPER_KEYS[event.code];
  if (side) {
    event.preventDefault();
    if (!event.repeat) hold(event.code, side);
    return;
  }
  // On a button or a link, Space does what the browser does.
  if (event.code === "Space" && !event.target.closest?.("button, a, input, summary")) {
    event.preventDefault();
    if (event.repeat) return;
    if (paused) setPaused(false);
    else if (game.phase === "over") again();
    else pull();
  }
  if (event.code === "KeyP" && !event.repeat) setPaused(!paused);
});
addEventListener("keyup", (event) => {
  if (FLIPPER_KEYS[event.code]) release(event.code);
  if (event.code === "Space") letGo();
});

for (const [id, side] of [["left", "left"], ["right", "right"]]) {
  const button = $(id);
  button.addEventListener("pointerdown", (event) => hold(event.pointerId, side));
  // A keyboard or a switch gives a click with no pointer: one short stroke.
  button.addEventListener("click", (event) => {
    if (event.detail !== 0) return;
    hold(id, side);
    setTimeout(() => release(id), 180);
  });
}
canvas.addEventListener("pointerdown", (event) => {
  if (paused) return setPaused(false);
  if (game.phase === "ready") {
    canvas.setPointerCapture(event.pointerId);
    pull();
  } else if (game.phase === "play") {
    const box = canvas.getBoundingClientRect();
    hold(event.pointerId, event.clientX < box.left + box.width * 0.46 ? "left" : "right");
  }
});
mainButton.addEventListener("pointerdown", (event) => {
  mainButton.setPointerCapture(event.pointerId);
  pull();
});
mainButton.addEventListener("click", (event) => {
  if (game.phase === "over") again();
  else if (event.detail === 0 && !paused && game.phase === "ready") shoot(0.5);
});
addEventListener("pointerup", (event) => {
  release(event.pointerId);
  letGo();
});
addEventListener("pointercancel", (event) => {
  release(event.pointerId);
  charge = null;
});
for (const element of [canvas, mainButton, $("left"), $("right")]) element.addEventListener("contextmenu", (event) => event.preventDefault());

pauseButton.addEventListener("click", () => setPaused(!paused));
$("sound").addEventListener("change", (event) => {
  soundOn = event.target.checked;
});
$("slow").addEventListener("change", (event) => {
  slow = event.target.checked;
});
// Some browsers keep the state of a checkbox after a reload.
soundOn = $("sound").checked;
slow = $("slow").checked;
addEventListener("blur", () => setPaused(true));
document.addEventListener("visibilitychange", () => document.hidden && setPaused(true));

// Drawing
function fitCanvas() {
  const scale = Math.min(3, devicePixelRatio || 1);
  const width = Math.round(canvas.clientWidth * scale);
  if (width && canvas.width !== width) {
    canvas.width = width;
    canvas.height = Math.round((width * HEIGHT) / WIDTH);
  }
  ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.width / WIDTH, 0, 0);
}
function line(points, width, colour) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.lineWidth = width;
  ctx.strokeStyle = colour;
  ctx.stroke();
}
function circle(x, y, r, fill, stroke, width = 3) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.lineWidth = width;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}
function shape(points, fill) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function star(x, y, r, lit) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const size = i % 2 ? r * 0.48 : r;
    ctx.lineTo(x + Math.cos(a) * size, y + Math.sin(a) * size);
  }
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.lineWidth = 3;
  ctx.fillStyle = lit ? YELLOW : NIGHT;
  ctx.strokeStyle = lit ? PAPER : YELLOW;
  ctx.fill();
  ctx.stroke();
}

/** A planet looks at the nearest ball, and closes its eyes when the ball hits it. */
function planet(p, index) {
  const hit = glow.planet[index];
  const r = p.r + (calm.matches ? 0 : hit * 4);
  circle(p.x + 4, p.y + 5, r, INK);
  circle(p.x, p.y, r, hit > 0.5 ? PAPER : PLANET_COLOURS[index], INK);
  const ball = game.balls.reduce((near, b) => (!near || Math.hypot(b.x - p.x, b.y - p.y) < Math.hypot(near.x - p.x, near.y - p.y) ? b : near), null);
  const angle = ball ? Math.atan2(ball.y - p.y, ball.x - p.x) : Math.PI / 2;
  for (const side of [-1, 1]) {
    const x = p.x + side * r * 0.36;
    const y = p.y - r * 0.12;
    if (hit > 0.2) {
      ctx.beginPath();
      ctx.arc(x, y + 2, r * 0.17, Math.PI, 0);
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else {
      circle(x, y, r * 0.24, "#fff", INK, 2);
      circle(x + Math.cos(angle) * r * 0.1, y + Math.sin(angle) * r * 0.1, r * 0.11, INK);
    }
  }
  ctx.beginPath();
  ctx.arc(p.x, p.y + r * 0.26, r * (hit > 0.2 ? 0.3 : 0.22), 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function words(text, x, y, size, fill = PAPER) {
  ctx.font = `800 ${size}px Inter, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.lineWidth = size / 4;
  ctx.strokeStyle = INK;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

const SPECKS = [[52, 180], [330, 90], [150, 40], [66, 268], [310, 290], [120, 400], [250, 400], [220, 150], [150, 160], [300, 440], [184, 470], [70, 420], [184, 560], [140, 510], [236, 500]];

function draw() {
  fitCanvas();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  const outline = new Path2D();
  outline.moveTo(7, HEIGHT + 5);
  outline.lineTo(7, DOME.y);
  outline.arc(DOME.x, DOME.y, DOME.r + 3, Math.PI, 0);
  outline.lineTo(393, HEIGHT + 5);
  ctx.fillStyle = NIGHT;
  ctx.fill(outline);

  for (const [x, y] of SPECKS) circle(x, y, 1.6, "#8f9be0");
  for (const r of [62, 96]) circle(184, 252, r, null, NIGHT_LINE, 2);

  for (const [[a, b], edge] of [[GUIDES[0], 7], [GUIDES[1], LANE.wallX]]) {
    shape([a, b, [b[0], HEIGHT + 5], [edge, HEIGHT + 5], [edge, a[1]]], VIOLET);
    line([a, b], 6, PAPER);
  }
  line([[LANE.wallX, LANE.top], [LANE.wallX, HEIGHT + 5]], 6, PAPER);
  line(GATE, 4, NIGHT_LINE);
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke(outline);

  // The spring gets shorter while the player pulls it.
  const pullBy = power() * 26;
  const top = LANE.restY + BALL_RADIUS + pullBy;
  line(Array.from({ length: 7 }, (_, i) => [LANE.x + (i % 2 ? 7 : -7), top + ((HEIGHT - top) * i) / 6]), 3, YELLOW);
  line([[LANE.x - 9, top], [LANE.x + 9, top]], 5, CORAL);

  STARS.forEach((s, i) => star(s.x, s.y, 14, game.stars[i]));
  TARGETS.forEach((t, i) => line([[t.x, t.y], [t.x, t.y + t.length]], 8, game.targets[i] ? LIME : "#6573c4"));
  SLINGS.forEach(({ points }, i) => {
    shape(points, glow.sling[i] > 0.3 ? PAPER : CORAL);
    line([...points, points[0]], 6, PAPER);
  });
  PLANETS.forEach(planet);

  for (const f of game.flippers) {
    const reach = [[f.x, f.y], flipperTip(f)];
    line(reach, FLIPPER.r * 2 + 6, INK);
    line(reach, FLIPPER.r * 2, LIME);
    circle(f.x, f.y, 3, INK);
  }
  for (const b of game.balls) {
    const y = b.inLane && game.phase === "ready" ? b.y + pullBy : b.y;
    circle(b.x, y, BALL_RADIUS - 1, "#fff", INK, 2.5);
    circle(b.x - 2.5, y - 2.5, 2.2, "#c9cbe0");
  }
  for (const pop of pops) {
    ctx.globalAlpha = Math.min(1, (pop.large ? 1.6 : 0.8) - pop.age);
    words(pop.text, pop.x, pop.y - (calm.matches ? 0 : pop.age * 30), pop.large ? 27 : 17, pop.large ? YELLOW : PAPER);
    ctx.globalAlpha = 1;
  }
  if (game.phase === "over") {
    words("Well played!", 184, 440, 34, YELLOW);
    words(`${game.score.toLocaleString("en-GB")} points`, 184, 474, 22);
  } else if (paused) words("Paused", 184, 440, 34, YELLOW);
  else if (game.phase === "play" && game.saveLeft > 0) words("Safe ball", 184, 690, 15);
}

let last = 0;
function frame(now) {
  const seconds = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!paused) {
    const events = advance(game, seconds * (slow ? 0.65 : 1));
    events.forEach(react);
    if (events.length) {
      showScore();
      showPhase();
    }
    for (const list of Object.values(glow)) list.forEach((v, i) => (list[i] = Math.max(0, v - seconds * 4)));
    pops = pops.filter((pop) => (pop.age += seconds) < (pop.large ? 1.6 : 0.8));
  }
  draw();
  requestAnimationFrame(frame);
}

showScore();
showPhase();
requestAnimationFrame(frame);
