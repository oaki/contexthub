// The sounds of Orbit Pinball and the volume of its music. The browser makes all of them, so there is no file to load.
import { chord, createBand, hertz, MENU_SONG } from "./music.js?v=3";

const LEVEL = { effects: 0.8, music: 0.54 };
// Short knocks need more volume, so that the player hears them over the music on a phone. Measured, not guessed.
const BOOST = { flipper: 2.3, pull: 2, launch: 1.8, wall: 2.6, bumper: 1.35, sling: 1.9, spin: 2.4, "ramp-in": 2.2, ramp: 1.2, kick: 1.5, "one-less": 1.4, tap: 2.2, best: 1.8, saved: 1.4 };

/** `context` gives a different audio context, so that a test can record the sound. */
export function createSound(context) {
  let audio = null;
  let effects = null;
  let volume = null; // the volume of the music
  let dip = null; // the music goes down for a short time when something important sounds
  let band = null;
  let noise = null;
  let rolling = null;
  let timer = 0;
  let song = null;
  const places = new Map(); // where each song continues
  let scale = [];
  let boost = 1;
  const on = { effects: true, music: true };

  /** A browser starts the sound only after a touch or a key. */
  function unlock() {
    try {
      if (!audio) {
        audio = context ?? new (window.AudioContext ?? window.webkitAudioContext)();
        const limiter = audio.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.ratio.value = 8;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.16;
        const master = audio.createGain();
        master.gain.value = 0.85;
        limiter.connect(master).connect(audio.destination);
        effects = audio.createGain();
        volume = audio.createGain();
        dip = audio.createGain();
        effects.connect(limiter);
        dip.connect(volume).connect(limiter);
        noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        band = createBand(audio, dip, noise);
        mix();
        if (song) begin();
      }
      if (audio.state !== "running") audio.resume()?.catch?.(() => {});
    } catch {
      audio = null;
    }
  }
  function mix() {
    // Without this, the silent mode of an iPhone and an iPad also stops the sound of a web game. The game has its own switches.
    try {
      if (!context && navigator.audioSession) navigator.audioSession.type = on.effects || on.music ? "playback" : "ambient";
    } catch {}
    if (!audio) return;
    effects.gain.value = on.effects ? LEVEL.effects : 0;
    volume.gain.value = on.music ? LEVEL.music : 0;
  }

  function tone(from, to, seconds, { type = "triangle", volume: v = 0.25, when = audio.currentTime, cut = 0 } = {}) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, when);
    oscillator.frequency.exponentialRampToValueAtTime(to, when + seconds);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(v * boost, when + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
    let last = oscillator;
    if (cut) {
      const filter = audio.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(cut, when);
      filter.frequency.exponentialRampToValueAtTime(cut / 4, when + seconds);
      last = last.connect(filter);
    }
    last.connect(gain).connect(effects);
    oscillator.start(when);
    oscillator.stop(when + seconds + 0.02);
  }
  function hiss(seconds, frequency, v, { when = audio.currentTime, type = "bandpass", to = frequency } = {}) {
    const source = audio.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(frequency, when);
    filter.frequency.exponentialRampToValueAtTime(to, when + seconds);
    const gain = audio.createGain();
    gain.gain.setValueAtTime(v * boost, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
    source.connect(filter).connect(gain).connect(effects);
    source.start(when, Math.random() * 0.5);
    source.stop(when + seconds + 0.02);
  }
  /** Metal and glass: some high parts that are not in tune. */
  function bell(frequency, seconds, v, when = audio.currentTime) {
    tone(frequency, frequency, seconds, { type: "sine", volume: v, when });
    tone(frequency * 2.76, frequency * 2.75, seconds * 0.5, { type: "sine", volume: v * 0.4, when });
    tone(frequency * 5.4, frequency * 5.38, seconds * 0.22, { type: "sine", volume: v * 0.22, when });
  }
  // The notes come from the key of the song, so the sounds and the music agree.
  const pitch = (i) => hertz(72 + scale[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5));
  const tune = (steps, gap = 0.08, more = {}) => steps.forEach((s, i) => tone(pitch(s), pitch(s), more.long ?? 0.22, { type: "square", volume: 0.1, when: audio.currentTime + i * gap, cut: 5200, ...more }));
  const chime = (steps, gap = 0.06, v = 0.2) => steps.forEach((s, i) => bell(pitch(s), 0.5, v, audio.currentTime + i * gap));
  function quieter(seconds, share = 0.4) {
    const t = audio.currentTime;
    dip.gain.cancelScheduledValues(t);
    dip.gain.setTargetAtTime(share, t, 0.03);
    dip.gain.setTargetAtTime(1, t + seconds, 0.25);
  }

  const sounds = {
    flipper: () => { tone(190, 62, 0.075, { type: "square", volume: 0.2 }); hiss(0.035, 2600, 0.34); },
    pull: (e) => { tone(260 + 520 * e.power, 230 + 480 * e.power, 0.045, { type: "square", volume: 0.09, cut: 3400 }); hiss(0.02, 3000, 0.16); },
    launch: (e) => { tone(130, 900 + 600 * (e.power ?? 0.5), 0.5, { type: "sawtooth", volume: 0.14, cut: 3600 }); hiss(0.6, 700, 0.4, { to: 3800 }); tone(95, 48, 0.16, { type: "sine", volume: 0.5 }); },
    wall: (e) => { const v = Math.min(1, e.force / 1100); hiss(0.035, 3400, 0.2 * v); tone(1900, 1750, 0.06, { type: "sine", volume: 0.07 * v + 0.001 }); },
    bumper: (e) => {
      const p = pitch([0, 2, 4][e.index % 3]);
      tone(p * 2, p, 0.18, { type: "square", volume: 0.15, cut: 6000 });
      bell(p * 2, 0.32, 0.12);
      tone(210, 52, 0.15, { type: "sine", volume: 0.55 });
      hiss(0.03, 2200, 0.3);
    },
    sling: () => { tone(330, 95, 0.1, { type: "square", volume: 0.16 }); hiss(0.06, 1900, 0.3); tone(140, 60, 0.09, { type: "sine", volume: 0.4 }); },
    target: (e) => { chime([5 + (e.index ?? 0) % 3, 7 + (e.index ?? 0) % 3], 0.055, 0.22); hiss(0.03, 2800, 0.2); },
    drop: (e) => { tone(420, 95, 0.14, { type: "square", volume: 0.18 }); hiss(0.07, 1300, 0.4); chime([4 + (e.index ?? 0)], 0, 0.2); },
    coin: () => chime([7, 9, 10], 0.05, 0.2),
    spin: (e) => { hiss(0.025, 4200, Math.min(0.24, 0.06 + e.speed / 200)); tone(760 + Math.min(700, e.speed * 14), 600, 0.03, { type: "square", volume: 0.05 }); },
    "ramp-in": () => { tone(240, 1300, 0.6, { type: "sawtooth", volume: 0.09, cut: 3200 }); hiss(0.6, 600, 0.24, { to: 4200 }); },
    ramp: (e) => { const c = Math.min(5, e.combo ?? 1); tune([0, 2, 3, 5, 7, 8, 10].slice(0, 3 + c), 0.055, { volume: 0.12 }); bell(pitch(5 + c), 0.7, 0.18, audio.currentTime + 0.055 * (3 + c)); },
    hole: () => { quieter(0.9); tone(900, 55, 0.95, { type: "sawtooth", volume: 0.18, cut: 2800 }); hiss(0.9, 3600, 0.3, { to: 160 }); },
    eject: () => { tone(80, 560, 0.2, { type: "square", volume: 0.2 }); hiss(0.22, 700, 0.5, { to: 2600 }); },
    boss: () => { quieter(0.4, 0.5); tone(210, 38, 0.4, { type: "sawtooth", volume: 0.34, cut: 1900 }); hiss(0.25, 800, 0.6); [311, 467, 739].forEach((f) => bell(f, 0.55, 0.11)); },
    shield: () => { bell(1480, 0.35, 0.16); tone(1400, 2300, 0.18, { type: "sine", volume: 0.12 }); },
    kick: () => { tone(90, 700, 0.24, { type: "square", volume: 0.22 }); hiss(0.18, 900, 0.5, { to: 2800 }); },
    "kicks-on": () => chime([5, 7, 10], 0.07, 0.2),
    goal: (e) => {
      quieter(1);
      tune([0, 2, 3, 5, 3, 5, 7], 0.085, { volume: 0.16 });
      chime([10], 0, 0.2);
      // Two calls of a siren tell that there is one more ball.
      if (e.multiball) for (const i of [0, 1, 2]) tone(520, 1040, 0.26, { type: "sawtooth", volume: 0.13, cut: 4200, when: audio.currentTime + 0.65 + i * 0.28 });
    },
    saved: () => { quieter(0.5); tune([0, 3, 5], 0.09, { volume: 0.14 }); },
    "one-less": () => tone(300, 85, 0.4, { type: "triangle", volume: 0.3 }),
    "next-ball": () => { quieter(1.1); tone(440, 70, 0.8, { type: "sawtooth", volume: 0.2, cut: 2200 }); tone(110, 40, 0.6, { type: "sine", volume: 0.5 }); },
    lost: () => { quieter(2); tune([5, 3, 2, 0], 0.2, { volume: 0.16, long: 0.34 }); tone(pitch(-5), pitch(-10), 1.1, { type: "sawtooth", volume: 0.16, cut: 1400, when: audio.currentTime + 0.8 }); },
    won: () => {
      const root = pitch(0) / 2;
      const note = (n, at, long, v = 0.15) => tone(root * 2 ** (n / 12), root * 2 ** (n / 12), long, { type: "sawtooth", volume: v, when: audio.currentTime + at, cut: 6000 });
      [[12, 0, 0.12], [12, 0.13, 0.12], [12, 0.26, 0.12], [17, 0.4, 0.34], [21, 0.76, 0.34], [19, 1.12, 0.18], [21, 1.32, 0.18], [24, 1.52, 1.1]].forEach((n) => note(...n));
      [[5, 0.4], [9, 0.4], [7, 1.12], [11, 1.12], [12, 1.52], [16, 1.52], [19, 1.52]].forEach(([n, at]) => note(n, at, at > 1.5 ? 1.1 : 0.5, 0.08));
      hiss(1.4, 5200, 0.24, { type: "highpass", when: audio.currentTime + 1.52 });
    },
    star: (e) => bell(pitch(5 + e.index * 2), 0.9, 0.26, audio.currentTime + e.index * 0.24),
    best: () => tune([5, 7, 8, 10], 0.07, { volume: 0.12 }),
    tap: () => { tone(pitch(3), pitch(5), 0.08, { volume: 0.16 }); hiss(0.015, 3600, 0.12); },
  };
  const lastPlayed = {};
  function play(name, event = {}) {
    if (!audio || !on.effects || !sounds[name]) return;
    // The ball can touch a wall many times in one moment.
    if (name !== "star" && audio.currentTime - (lastPlayed[name] ?? -1) < 0.035) return;
    lastPlayed[name] = audio.currentTime;
    boost = BOOST[name] ?? 1;
    sounds[name](event);
  }

  /** The metal ball on the wood of the table, or on the steel of a ramp. Call it for each picture. */
  function roll(speed, steel = false) {
    if (!audio || (!rolling && !speed)) return;
    if (!rolling) {
      const source = audio.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      rolling = { filter: audio.createBiquadFilter(), gain: audio.createGain() };
      rolling.filter.type = "bandpass";
      rolling.filter.Q.value = 0.9;
      rolling.gain.gain.value = 0;
      source.connect(rolling.filter).connect(rolling.gain).connect(effects);
      source.start();
    }
    const share = Math.min(1, speed / 1500);
    rolling.gain.gain.setTargetAtTime(share * (steel ? 0.3 : 0.2), audio.currentTime, 0.04);
    rolling.filter.frequency.setTargetAtTime((steel ? 1500 : 380) + share * 900, audio.currentTime, 0.05);
  }

  function setKey(data) {
    const [root, third] = chord(data.chords[0]);
    scale = (third - root === 3 ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]).map((n) => n + (root > 6 ? root - 12 : root));
  }
  setKey(MENU_SONG);
  function begin() {
    band.start(song, places.get(song) ?? 0);
    clearInterval(timer);
    const next = () => audio.state === "running" && on.music && band.fill();
    next();
    timer = setInterval(next, 60);
  }
  /** Starts a song, or stops the music with `null`. After a pause, a song continues from its bar. */
  function music(data, again = false) {
    if (data === song) return;
    if (band && song) places.set(song, band.stop());
    clearInterval(timer);
    song = data;
    if (!data) return;
    if (!again) places.delete(data);
    setKey(data);
    if (audio) begin();
  }

  return {
    unlock,
    play,
    music,
    roll,
    /** More drums and higher notes, for multiball and the last goal. */
    energy: (n) => band?.energy(n),
    fill: (seconds) => band.fill(seconds),
    set(kind, value) {
      on[kind] = value;
      mix();
    },
    suspend: () => audio?.suspend(),
  };
}
