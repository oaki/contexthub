// Orbit Pinball on the page: the screens, the controls and the saved progress.
// table.js has the rules, levels.js the worlds, view.js the 3D picture, sound.js the sounds, music.js the songs, display.js the dot display.
import { createDisplay } from "./display.js?v=3";
import { GOAL_NAMES, LEVELS } from "./levels.js?v=3";
import { MENU_SONG, SONGS } from "./music.js?v=3";
import { createSound } from "./sound.js?v=3";
import { advance, BALLS, createGame, currentGoal, launch, starsOf } from "./table.js?v=3";
import { createView } from "./view.js?v=3";

const $ = (id) => document.getElementById(id);
const stage = $("stage");
const canvas = $("table");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const number = (n) => n.toLocaleString("en-GB");

// Progress. It stays only in this browser. Without storage, the game works and forgets it at the end.
const KEY = "orbit-pinball";
const saved = { open: 1, stars: [], best: [], effects: true, music: true, slow: false };
try {
  const data = JSON.parse(localStorage.getItem(KEY) ?? "{}");
  if (Number.isInteger(data.open)) saved.open = Math.max(1, Math.min(LEVELS.length, data.open));
  for (const key of ["stars", "best"]) if (Array.isArray(data[key])) saved[key] = LEVELS.map((_, i) => (Number.isFinite(data[key][i]) ? data[key][i] : 0));
  for (const key of ["effects", "music", "slow"]) if (typeof data[key] === "boolean") saved[key] = data[key];
} catch {}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {}
}
function count(name) {
  try {
    window.umami?.track(name);
  } catch {}
}
const say = (text) => ($("status").textContent = text);

let view = null;
let state = "menu"; // menu, play, pause or end
let index = Math.min(saved.open, LEVELS.length) - 1;
let game = createGame(LEVELS[index]);
let charge = null;
let endTimer = 0;
let wake = null;
let hinted = false;
const sound = createSound();
const display = createDisplay($("display"));
sound.set("effects", saved.effects);
sound.set("music", saved.music);
sound.music(MENU_SONG);

function show(name) {
  state = name;
  stage.dataset.state = name;
  document.documentElement.classList.toggle("playing", name !== "menu");
  for (const id of ["menu", "pause", "end"]) $(id).hidden = id !== name;
  fit();
}

/** Leaves room for the panels of the screen around the table. */
function fit() {
  if (!view) return;
  const box = stage.getBoundingClientRect();
  const wide = box.width > box.height * 1.15;
  const edge = (id, side) => {
    const r = $(id).getBoundingClientRect();
    return r.width ? r[side] : null;
  };
  let insets;
  if (state === "menu") {
    insets = wide
      ? { left: (edge("menu-panel", "right") ?? 0) - box.left + 10, top: 16, bottom: 20, right: 20 }
      : { top: (edge("logo", "bottom") ?? 0) - box.top + 6, bottom: box.bottom - (edge("menu-panel", "top") ?? box.bottom) + 6, left: 8, right: 8 };
  } else {
    const hud = $("hud").getBoundingClientRect();
    insets = wide ? { top: 10, bottom: 12, left: Math.min(hud.width + 20, box.width * 0.3), right: Math.min(hud.width + 20, box.width * 0.3) } : { top: hud.bottom - box.top + Math.min(26, box.height * 0.03), bottom: 8, left: 2, right: 2 };
  }
  view.resize(insets);
}

// The menu
const stars = (n) => `<span class="stars" aria-hidden="true">${[1, 2, 3].map((i) => `<i class="${i <= n ? "on" : ""}">★</i>`).join("")}</span>`;
function drawMenu() {
  $("worlds").innerHTML = LEVELS.map((level, i) => {
    const locked = i >= saved.open;
    const n = saved.stars[i] ?? 0;
    const label = locked ? `World ${i + 1}, ${level.name}, locked` : `World ${i + 1}, ${level.name}, ${n} of 3 stars`;
    return `<li><button type="button" class="world" data-world="${i}" aria-label="${label}" aria-pressed="${i === index}" ${locked ? 'aria-disabled="true"' : ""} style="--a:${level.colours.sky[1]};--b:${level.colours.floor[0]};--c:${level.colours.neon}"><b>${locked ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1v11H6V10zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>' : i + 1}</b><span>${level.name}</span>${stars(n)}</button></li>`;
  }).join("");
  $("play").textContent = `Play world ${index + 1}`;
  $("play-best").textContent = saved.best[index] ? `Best score ${number(saved.best[index])}` : LEVELS[index].goals[0].text;
}
function choose(i, focus = false) {
  if (i < 0 || i >= saved.open) return;
  index = i;
  load();
  drawMenu();
  const button = $("worlds").querySelector(`[data-world="${i}"]`);
  // Only the row of worlds moves, not the page.
  const row = $("worlds");
  row.scrollTo({ left: button.offsetLeft - (row.clientWidth - button.offsetWidth) / 2, behavior: calm.matches || state !== "menu" || !stage.classList.contains("ready") ? "auto" : "smooth" });
  if (focus) button.focus({ preventScroll: true });
}
function load() {
  game = createGame(LEVELS[index]);
  stage.style.setProperty("--neon", LEVELS[index].colours.neon);
  stage.style.setProperty("--accent", LEVELS[index].colours.accent);
  view?.setLevel(LEVELS[index], index + 1, game);
}

function start() {
  if (!view) return;
  clearTimeout(endTimer);
  window.scrollTo(0, 0);
  load();
  holds.clear();
  charge = null;
  show("play");
  $("goal").textContent = game.level.goals[0].text;
  display.flash(`WORLD ${index + 1}`, LEVELS[index].name, 1.8);
  sound.music(SONGS[index]);
  say(`World ${index + 1}, ${LEVELS[index].name}. ${game.level.goals[0].text}.`);
  count("pinball_game_started");
  document.activeElement?.blur();
  navigator.wakeLock?.request("screen").then((lock) => (wake = lock), () => {});
  waitForLaunch();
}
function toMenu() {
  clearTimeout(endTimer);
  sound.music(MENU_SONG, true);
  wake?.release().catch(() => {});
  wake = null;
  show("menu");
  choose(index);
  $("play").focus({ preventScroll: true });
}
function pause() {
  if (state !== "play" || !["ready", "play"].includes(game.phase)) return;
  charge = null;
  holds.clear();
  moveFlippers();
  sound.music(null);
  show("pause");
  $("resume").focus({ preventScroll: true });
}
function resume() {
  if (state !== "pause") return;
  show("play");
  sound.music(SONGS[index], true);
  document.activeElement?.blur();
}

function finish(won) {
  const before = saved.best[index] ?? 0;
  const n = starsOf(game);
  saved.best[index] = Math.max(before, game.score);
  saved.stars[index] = Math.max(saved.stars[index] ?? 0, n);
  if (won) saved.open = Math.max(saved.open, Math.min(LEVELS.length, index + 2));
  save();
  count(won ? `pinball_world_${index + 1}_completed` : "pinball_game_finished");
  sound.music(null);
  const last = index === LEVELS.length - 1;
  const goal = currentGoal(game);
  $("end-title").textContent = won ? (last ? "You beat the Robot King!" : "World complete!") : "Out of balls";
  $("end-stars").innerHTML = won ? stars(n) : "";
  $("end-score").textContent = number(game.score);
  $("end-best").textContent = game.score > before ? "New best score" : `Best score ${number(before)}`;
  $("end-text").textContent = won ? (last ? "The galaxy is safe. Play a world again to get all three stars." : `World ${index + 2} is open: ${LEVELS[index + 1].name}.`) : `Goal ${game.goal + 1} of ${game.level.goals.length}: ${goal.text} (${game.done} of ${goal.count}).`;
  $("next").hidden = !won || last;
  $("again").textContent = won ? "Play again" : "Try again";
  $("again").classList.toggle("main", !won || last);
  say(`${$("end-title").textContent} ${number(game.score)} points. ${$("end-text").textContent}`);
  // A player who still taps when the game ends does not press a button by mistake.
  endTimer = setTimeout(() => {
    show("end");
    sound.music(MENU_SONG, true);
    if (won) for (let i = 0; i < n; i++) sound.play("star", { index: i });
    else if (game.score > before) sound.play("best");
    (won && !last ? $("next") : $("again")).focus({ preventScroll: true });
  }, won ? 2600 : 1300);
}

function waitForLaunch() {
  $("launch").hidden = game.phase !== "ready";
}

function react(event) {
  view.react(event);
  sound.play(event.type, event);
  if (event.points && event.x !== undefined) pop(`+${number(event.points)}`, event);
  switch (event.type) {
    case "bumper":
    case "boss":
      navigator.vibrate?.(12);
      break;
    case "ramp":
      display.flash(event.combo > 1 ? `RAMP X${event.combo}` : "RAMP", number(event.points), 1.1);
      break;
    case "shield":
      display.flash("SHIELD", "", 0.8);
      break;
    case "kick":
      display.flash("KICKBACK", "", 1);
      break;
    case "kicks-on":
      display.flash("KICKBACK", "Both springs are on", 1.3);
      break;
    case "goal": {
      const { text } = currentGoal(game);
      $("goal").textContent = text;
      display.flash(event.multiball ? "MULTIBALL" : "GOAL", `GOAL ${game.goal + 1} OF ${game.level.goals.length}`, 2);
      say(`Goal complete. Next: ${text}.${event.multiball ? " You have one more ball." : ""}`);
      break;
    }
    case "saved":
      display.flash("BALL SAVED", "Shoot again", 1.8);
      say("The ball came back. Launch it again.");
      waitForLaunch();
      break;
    case "next-ball":
      display.flash(`BALL ${game.ball}`, `${number(game.score)}`, 1.8);
      say(`Ball ${game.ball} of ${BALLS}. ${number(game.score)} points.`);
      waitForLaunch();
      break;
    case "won":
      display.flash("COMPLETE", LEVELS[index].name, 9);
      navigator.vibrate?.([40, 60, 40]);
      finish(true);
      break;
    case "lost":
      display.flash("GAME OVER", number(game.score), 9);
      finish(false);
      break;
  }
}

// Points that fly up from the place of the hit.
const popped = Array.from({ length: 8 }, () => {
  const element = document.createElement("span");
  element.className = "pop";
  $("pops").append(element);
  return element;
});
let popNext = 0;
function pop(text, event) {
  const element = popped[popNext++ % popped.length];
  const [x, y] = view.project(event.x, event.y, (event.z ?? 0) + 44);
  element.textContent = text;
  element.classList.toggle("large", event.points >= 1000);
  element.style.left = `${x}px`;
  element.style.top = `${y}px`;
  element.getAnimations().forEach((a) => a.cancel());
  element.animate([{ opacity: 1, transform: "translate(-50%, -50%) scale(0.7)" }, { opacity: 1, transform: "translate(-50%, -90%) scale(1.1)", offset: 0.25 }, { opacity: 0, transform: `translate(-50%, ${calm.matches ? -90 : -220}%) scale(1)` }], { duration: 800, easing: "ease-out" });
}

// Controls. Each finger and each key holds a flipper by itself.
const holds = new Map();
function moveFlippers() {
  const sides = [...holds.values()];
  game.flippers[0].pressed = sides.includes("left");
  game.flippers[1].pressed = sides.includes("right");
}
function hold(id, side) {
  if (state !== "play") return;
  if (!holds.has(id)) sound.play("flipper");
  holds.set(id, side);
  moveFlippers();
}
function release(id) {
  if (holds.delete(id)) moveFlippers();
}
let pulled = 0;
const power = () => (charge === null ? 0 : Math.min(1, (performance.now() - charge) / 1000));
function pull() {
  if (state === "play" && game.phase === "ready" && charge === null) {
    charge = performance.now();
    pulled = 0;
  }
}
function letGo() {
  if (charge === null) return;
  shoot(power());
}
function shoot(strength) {
  charge = null;
  if (state !== "play" || !launch(game, strength)) return;
  sound.play("launch", { power: strength });
  display.clear();
  waitForLaunch();
  // The first game shows where to tap.
  $("hint").hidden = hinted || saved.best.some(Boolean);
  hinted = true;
  setTimeout(() => ($("hint").hidden = true), 5000);
}

const FLIPPER_KEYS = { ArrowLeft: "left", KeyA: "left", ShiftLeft: "left", ArrowRight: "right", KeyD: "right", ShiftRight: "right" };
addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  sound.unlock();
  if (state === "menu") {
    if (event.target.closest?.("#worlds") && ["ArrowLeft", "ArrowRight"].includes(event.code)) {
      event.preventDefault();
      choose(index + (event.code === "ArrowRight" ? 1 : -1), true);
    }
    return;
  }
  if (["Escape", "KeyP"].includes(event.code) && !event.repeat) return state === "pause" ? resume() : pause();
  if (state !== "play") return;
  const side = FLIPPER_KEYS[event.code];
  if (side) {
    event.preventDefault();
    if (!event.repeat) hold(event.code, side);
  } else if (["Space", "ArrowDown", "Enter"].includes(event.code) && !event.target.closest?.("button")) {
    event.preventDefault();
    if (!event.repeat) pull();
  }
});
addEventListener("keyup", (event) => {
  if (FLIPPER_KEYS[event.code]) release(event.code);
  else if (["Space", "ArrowDown", "Enter"].includes(event.code)) letGo();
});

// The whole screen is the control: its left half and its right half move the flippers, and a long touch pulls the spring.
stage.addEventListener("pointerdown", (event) => {
  if (state !== "play" || event.target.closest("#hud button")) return;
  event.preventDefault();
  const box = stage.getBoundingClientRect();
  if (!event.target.closest("#launch")) hold(event.pointerId, event.clientX < box.left + box.width / 2 ? "left" : "right");
  pull();
});
addEventListener("pointerup", (event) => {
  sound.unlock();
  release(event.pointerId);
  if (state === "play") letGo();
});
addEventListener("pointercancel", (event) => {
  release(event.pointerId);
  charge = null;
});
// A keyboard or a switch gives a click with no pointer.
$("launch").addEventListener("click", (event) => event.detail === 0 && shoot(0.6));
// On an iPhone and an iPad, a fast double tap and a long touch have their own meaning. In the game they have none.
stage.addEventListener("touchstart", (event) => state === "play" && !event.target.closest("#hud button") && event.preventDefault(), { passive: false });
stage.addEventListener("contextmenu", (event) => event.preventDefault());

$("worlds").addEventListener("click", (event) => {
  const button = event.target.closest("[data-world]");
  if (!button) return;
  const i = Number(button.dataset.world);
  if (i >= saved.open) {
    $("play-best").textContent = `Finish world ${i} to open this one`;
    return say(`World ${i + 1} is locked. Finish world ${i} to open it.`);
  }
  sound.play("tap");
  choose(i, event.detail === 0);
});
const press = (id, action) => $(id).addEventListener("click", () => {
  sound.unlock();
  sound.play("tap");
  action();
});
press("play", start);
press("pause-button", pause);
press("resume", resume);
press("restart", start);
press("again", start);
press("pause-menu", toMenu);
press("end-menu", toMenu);
press("next", () => {
  index += 1;
  start();
});
for (const key of ["effects", "music", "slow"]) {
  const box = $(`set-${key}`);
  box.checked = saved[key];
  box.addEventListener("change", () => {
    saved[key] = box.checked;
    if (key !== "slow") sound.set(key, box.checked);
    save();
    drawMute();
  });
}
/** The button in the menu switches the sounds and the music together. */
function drawMute() {
  const on = saved.effects || saved.music;
  $("mute").setAttribute("aria-pressed", String(on));
}
$("mute").addEventListener("click", () => {
  const on = !(saved.effects || saved.music);
  for (const key of ["effects", "music"]) {
    saved[key] = on;
    $(`set-${key}`).checked = on;
    sound.set(key, on);
  }
  save();
  drawMute();
  sound.unlock();
  sound.play("tap");
});
drawMute();

// The game as an app: "Install" is on the browsers that offer it, and sw.js keeps the files for a game with no connection.
let offer = null;
addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  offer = event;
  $("install").hidden = false;
});
addEventListener("appinstalled", () => ($("install").hidden = true));
press("install", () => {
  offer?.prompt();
  offer = null;
  $("install").hidden = true;
});
if (document.fullscreenEnabled) {
  $("fullscreen").hidden = false;
  press("fullscreen", () => (document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen()).catch(() => {}));
}
addEventListener("blur", pause);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  pause();
  sound.suspend();
});

/** The sounds that follow the picture: the ball that rolls, the spring, and a faster song when there is more to do. */
function listen() {
  const live = state === "play" && game.phase === "play";
  let fast = 0;
  let steel = false;
  if (live) for (const ball of game.balls) {
    const speed = ball.rail ? Math.abs(ball.rail.v) : Math.hypot(ball.vx, ball.vy);
    if (speed > fast) [fast, steel] = [speed, Boolean(ball.rail)];
  }
  sound.roll(fast, steel);
  if (state === "play") sound.energy(game.balls.length > 1 || game.goal === game.level.goals.length - 1 ? 1 : 0);
  if (charge !== null && power() >= pulled + 0.09) {
    pulled = power();
    sound.play("pull", { power: pulled });
  }
}

let last = 0;
let seen = true;
function frame(now) {
  requestAnimationFrame(frame);
  const seconds = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!seen && state === "menu") return;
  if (state === "play") {
    for (const event of advance(game, seconds * (saved.slow ? 0.7 : 1))) react(event);
    const goal = currentGoal(game);
    display.draw({ left: `BALL ${game.ball}`, right: game.saveLeft > 0 && game.phase === "play" ? "SAFE" : `WORLD ${index + 1}`, score: String(game.score), goal: goal ? `${goal.name ?? GOAL_NAMES[goal.type]} ${game.done}/${goal.count}` : "", share: goal ? game.done / goal.count : 1, colour: LEVELS[index].colours.accent }, seconds);
  }
  listen();
  $("launch").style.setProperty("--power", power());
  view.draw(game, state === "pause" ? 0 : seconds, { state: state === "pause" ? "play" : state, charge: power() });
}

async function begin() {
  drawMenu();
  // The letters on the table need the font first.
  await Promise.race([Promise.all(["700 20px", "italic 700 20px"].map((f) => document.fonts.load(`${f} 'Chakra Petch'`))), new Promise((done) => setTimeout(done, 1500))]).catch(() => {});
  try {
    view = createView(canvas, { calm: () => calm.matches });
  } catch {
    $("play").disabled = true;
    $("play-best").textContent = "This browser cannot show 3D pictures (WebGL). Please try a different one.";
    return;
  }
  choose(index);
  show("menu");
  new ResizeObserver(fit).observe(stage);
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    // A person who reads the text below the game does not need the music.
    if (state === "menu") sound.music(seen ? MENU_SONG : null, true);
  }).observe(stage);
  stage.classList.add("ready");
  requestAnimationFrame(frame);
  navigator.serviceWorker?.register("/pinball/sw.js", { scope: "/pinball/" }).catch(() => {});
}
begin();
