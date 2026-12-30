// The music of Orbit Pinball: one song for the menu and one for each world. The browser plays the notes, so there is no file to load.
// A melody is a list of bars. A note is "name and octave:length", a pause is "-:length", and a bar has 16 steps.

const NAMES = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
/** "A4" is 69, "Am" is the chord 9, 12, 16. */
export const midi = (name) => NAMES[name.slice(0, -1)] + 12 * (Number(name.at(-1)) + 1);
export function chord(name) {
  const minor = name.endsWith("m");
  const root = NAMES[minor ? name.slice(0, -1) : name];
  return [root, root + (minor ? 3 : 4), root + 7];
}
export const parseBar = (bar) => {
  let at = 0;
  return bar.split(" ").map((token) => {
    const [name, length] = token.split(":");
    const note = { at, length: Number(length), note: name === "-" ? null : midi(name) };
    at += note.length;
    return note;
  });
};

const DRUMS = {
  soft: { kick: "x.........x.....", snare: "................", hat: "..x...x...x...x." },
  four: { kick: "x...x...x...x...", snare: "....x.......x...", hat: "..x...x...x...x." },
  jungle: { kick: "x.....x.x.....x.", snare: "....x.......x..x", hat: "x.xxx.xxx.xxx.xx", tom: "...x.....xx....." },
  half: { kick: "x.....x...x.....", snare: "........x.......", hat: "x.x.x.x.x.x.x.x." },
  drive: { kick: "x..x..x.x..x..x.", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x." },
};
const BASS = {
  soft: "r.......r.....f.",
  pulse: "r.r.R.r.r.r.R.r.",
  skip: "r..r..R...r.f.R.",
  half: "r.....r...f...R.",
  gallop: "r.rrR.rrr.rrR.fR",
};

export const MENU_SONG = {
  tempo: 92, drums: "soft", bass: "soft", lead: "bell", arp: "up",
  chords: ["Dm", "A#", "F", "C", "Dm", "A#", "Gm", "A"],
  melody: ["A5:8 F5:4 D5:4", "D5:6 F5:2 A#5:8", "A5:6 G5:2 F5:4 C5:4", "E5:8 G5:8", "D5:4 F5:4 A5:8", "D6:6 C6:2 A#5:8", "A#5:4 A5:4 G5:8", "C#5:4 E5:4 A5:4 -:4"],
};
export const SONGS = [
  { // Launch Pad
    tempo: 116, drums: "four", bass: "pulse", lead: "saw", arp: "up",
    chords: ["Am", "F", "C", "G", "Am", "F", "Dm", "E"],
    melody: ["A4:3 C5:3 E5:6 D5:2 C5:2", "A4:3 C5:3 F5:6 E5:2 D5:2", "E5:3 D5:3 C5:4 G4:6", "B4:3 D5:3 G5:6 D5:4", "A5:6 G5:2 E5:4 C5:4", "A5:3 G5:3 F5:4 C5:6", "D5:3 E5:3 F5:4 A5:6", "G#5:6 E5:2 B4:4 -:4"],
  },
  { // Jungle Moon
    tempo: 104, drums: "jungle", bass: "skip", lead: "wood", arp: "skip",
    chords: ["G", "F", "C", "G", "G", "F", "C", "D"],
    melody: ["G4:2 B4:2 D5:3 B4:1 D5:2 E5:2 D5:4", "C5:2 A4:2 F4:3 A4:1 C5:2 D5:2 C5:4", "E5:3 D5:1 C5:4 G4:2 C5:2 E5:4", "D5:6 B4:2 G4:4 -:4", "G5:2 F5:2 D5:3 B4:1 D5:2 F5:2 G5:4", "F5:2 E5:2 C5:3 A4:1 C5:2 E5:2 F5:4", "E5:3 F5:1 E5:4 D5:2 C5:2 G4:4", "A4:3 D5:3 F#5:6 -:4"],
  },
  { // Frozen Comet
    tempo: 96, drums: "half", bass: "half", lead: "bell", arp: "up",
    chords: ["C", "G", "Am", "F", "C", "Em", "F", "G"],
    melody: ["G5:4 E5:4 C5:6 D5:2", "B4:4 D5:4 G5:8", "E5:4 C5:4 A4:6 B4:2", "C5:4 A4:4 F5:8", "E5:3 G5:3 C6:6 B5:2 A5:2", "G5:4 B5:4 E5:8", "F5:4 E5:4 C5:4 A4:4", "D5:6 B4:2 G4:4 -:4"],
  },
  { // Lava Planet
    tempo: 128, drums: "four", bass: "gallop", lead: "saw", arp: "pulse",
    chords: ["Fm", "C#", "D#", "Fm", "Fm", "C#", "A#m", "C"],
    melody: ["F5:2 F5:2 G#5:3 F5:3 C5:2 D#5:4", "F5:2 F5:2 G#5:3 F5:3 C#5:6", "G5:2 G5:2 A#5:3 G5:3 D#5:2 F5:4", "F5:6 C5:4 G#4:2 C5:4", "C6:3 A#5:3 G#5:4 F5:6", "C#6:3 C6:3 G#5:4 F5:6", "A#5:3 G#5:3 F5:4 C#5:6", "E5:4 G5:4 C6:4 -:4"],
  },
  { // Crystal Galaxy
    tempo: 110, drums: "half", bass: "skip", lead: "bell", arp: "skip",
    chords: ["A#m", "F#", "C#", "G#", "D#m", "A#m", "F#", "F"],
    melody: ["F5:6 C#5:2 A#4:4 C#5:4", "F#5:6 C#5:2 A#4:8", "G#5:6 F5:2 C#5:4 F5:4", "D#5:6 C5:2 G#4:8", "F#5:3 G#5:3 A#5:6 F#5:4", "F5:3 A#5:3 C#6:6 A#5:4", "A#5:4 G#5:2 F#5:2 C#5:8", "A5:6 F5:2 C5:4 -:4"],
  },
  { // Robot King
    tempo: 134, drums: "drive", bass: "gallop", lead: "saw", arp: "pulse",
    chords: ["Em", "F", "Em", "D", "Em", "C", "Am", "B"],
    melody: ["E5:2 E5:1 E5:1 G5:2 E5:2 B4:4 E5:4", "F5:2 F5:1 F5:1 A5:2 F5:2 C5:4 F5:4", "E5:2 E5:1 E5:1 B5:4 A5:2 G5:2 E5:4", "F#5:6 D5:2 A4:8", "G5:3 F#5:3 E5:4 B5:6", "E5:3 G5:3 C6:4 B5:2 G5:4", "A5:3 B5:3 C6:4 A5:6", "D#6:6 B5:2 F#5:4 -:4"],
  },
];

export const hertz = (note) => 440 * 2 ** ((note - 69) / 12);
// Intro of 4 bars, the melody, a part with no melody, and the melody with a second voice. Then the song starts again after the intro.
const INTRO = 4;
const LOOP = 24;
export const partOf = (bar) => (bar < INTRO ? "intro" : ["melody", "break", "full"][Math.floor(((bar - INTRO) % LOOP) / 8)]);

/** Plays songs into `out`. The caller calls `fill` often, and it plans the notes of the next moment. */
export function createBand(audio, out, noise) {
  const reverb = audio.createConvolver();
  const tail = audio.createBuffer(2, Math.floor(audio.sampleRate * 1.7), audio.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = tail.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  }
  reverb.buffer = tail;
  reverb.connect(out);
  let now = null; // the song that plays

  function voice(note, when, seconds, { type = "sawtooth", detune = 0, cut = 0, open = 1, attack = 0.005, release = 0.08, volume = 0.1, to, bend = 0, vibrato = 0 }) {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(volume, when + attack);
    gain.gain.setTargetAtTime(volume * 0.6, when + attack, seconds / 2);
    gain.gain.setTargetAtTime(0, when + seconds, release / 3);
    let input = gain;
    if (cut) {
      const filter = audio.createBiquadFilter();
      filter.type = "lowpass";
      filter.Q.value = 2;
      filter.frequency.setValueAtTime(cut * open, when);
      filter.frequency.setTargetAtTime(cut, when, seconds / 3);
      filter.connect(gain);
      input = filter;
    }
    const end = when + seconds + release * 2;
    for (const cents of detune ? [-detune, detune] : [0]) {
      const o = audio.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(hertz(note + bend), when);
      if (bend) o.frequency.exponentialRampToValueAtTime(hertz(note), when + 0.05);
      o.detune.value = cents;
      if (vibrato && seconds > 0.35) {
        const wave = audio.createOscillator();
        const depth = audio.createGain();
        wave.frequency.value = 5.5;
        depth.gain.setValueAtTime(0, when);
        depth.gain.linearRampToValueAtTime(vibrato, when + 0.4);
        wave.connect(depth).connect(o.detune);
        wave.start(when);
        wave.stop(end);
      }
      o.connect(input);
      o.start(when);
      o.stop(end);
    }
    gain.connect(to);
  }
  const decay = (when, seconds, volume, to) => {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(volume, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
    gain.connect(to);
    return gain;
  };
  function drop(when, from, to, seconds, volume, bus) {
    const o = audio.createOscillator();
    o.frequency.setValueAtTime(from, when);
    o.frequency.exponentialRampToValueAtTime(to, when + seconds * 0.6);
    o.connect(decay(when, seconds, volume, bus));
    o.start(when);
    o.stop(when + seconds);
  }
  function hiss(when, seconds, type, frequency, volume, bus) {
    const source = audio.createBufferSource();
    source.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    source.connect(filter).connect(decay(when, seconds, volume, bus));
    source.start(when, Math.random() * 0.4, seconds);
  }

  const LEADS = {
    saw: (n, t, s, to) => voice(n, t, s, { type: "sawtooth", detune: 9, cut: 2600, open: 1.7, volume: 0.13, release: 0.12, vibrato: 14, bend: -0.6, to }),
    wood: (n, t, s, to) => {
      drop(t, hertz(n) * 1.01, hertz(n), 0.42, 0.42, to);
      drop(t, hertz(n + 24), hertz(n + 24) * 0.99, 0.09, 0.2, to);
    },
    bell: (n, t, s, to) => {
      drop(t, hertz(n), hertz(n) * 0.999, Math.max(0.9, s), 0.3, to);
      drop(t, hertz(n + 12), hertz(n + 12) * 0.999, 0.6, 0.13, to);
      drop(t, hertz(n) * 5.4, hertz(n) * 5.39, 0.16, 0.05, to);
    },
  };

  function start(song, bar = 0) {
    stop();
    const step = 60 / song.tempo / 4;
    const bus = audio.createGain(); // all notes of this song
    const pump = audio.createGain(); // the chords go down for a moment at each kick
    const lead = audio.createGain();
    const room = audio.createGain();
    const echo = audio.createDelay(1.5);
    const again = audio.createGain();
    const dark = audio.createBiquadFilter();
    room.gain.value = 0.16;
    echo.delayTime.value = step * 3;
    again.gain.value = 0.34;
    dark.type = "lowpass";
    dark.frequency.value = 2400;
    pump.connect(bus);
    lead.connect(bus);
    lead.connect(echo);
    echo.connect(dark).connect(again).connect(echo);
    again.connect(bus);
    lead.connect(room);
    pump.connect(room);
    room.connect(reverb);
    bus.connect(out);
    now = { song, step, bus, pump, lead, room, beat: bar * 16, next: audio.currentTime + 0.06, chords: song.chords.map(chord), melody: song.melody.map(parseBar), energy: 0 };
  }
  /** Stops the song and gives the bar where it can continue. */
  function stop() {
    if (!now) return 0;
    const { bus, room, beat } = now;
    now = null;
    for (const g of [bus, room]) g.gain.setTargetAtTime(0, audio.currentTime, 0.06);
    setTimeout(() => [bus, room].forEach((g) => g.disconnect()), 1200);
    return Math.floor(beat / 16);
  }

  function play({ song, step, bus, pump, lead, beat, chords, melody, energy }, t) {
    const at = beat % 16;
    const bar = Math.floor(beat / 16);
    const part = partOf(bar);
    const inPart = bar < INTRO ? bar : (bar - INTRO) % 8;
    const tune = (bar < INTRO ? bar : bar - INTRO) % 8;
    const triad = chords[tune];
    const drums = DRUMS[song.drums];
    const last = inPart === (bar < INTRO ? INTRO : 8) - 1;
    const calm = song.drums === "soft";
    const fill = last && at >= 12 && !calm;
    const beats = !(part === "break" && inPart < 2 && !energy);

    // Drums
    if (at === 0 && inPart === 0 && bar > 0 && !calm) hiss(t, 1.3, "highpass", 5200, 0.2, bus);
    if (beats && drums.kick[at] === "x" && !fill) {
      drop(t, 165, 46, 0.24, calm ? 0.4 : 0.72, bus);
      hiss(t, 0.012, "highpass", 1800, 0.22, bus);
      pump.gain.setValueAtTime(0.5, t);
      pump.gain.linearRampToValueAtTime(1, t + Math.min(0.22, step * 3));
    }
    if (beats && (drums.snare[at] === "x" || fill)) {
      hiss(t, 0.16, "bandpass", 1900, fill ? 0.2 + (at - 12) * 0.07 : 0.42, bus);
      drop(t, 240, 170, 0.1, fill ? 0.2 : 0.3, bus);
    }
    if (drums.tom?.[at] === "x") drop(t, 260 - at * 6, 120, 0.2, 0.34, bus);
    if (drums.hat[at] === "x" || (energy && !calm)) hiss(t, at % 4 === 2 ? 0.07 : 0.03, "highpass", 7600, at % 4 === 2 ? 0.15 : 0.08, bus);

    // Bass: the high part of its sound makes it audible on the small speaker of a phone.
    const low = BASS[song.bass][at];
    if (low !== ".") {
      const root = 33 + ((triad[0] + 3) % 12); // from A1 to G#2
      const n = root + { r: 0, R: 12, f: 7 }[low];
      const s = step * (calm ? 5 : 1.5);
      voice(n, t, s, { type: "sawtooth", cut: 620, open: 3.2, volume: 0.3, to: bus });
      voice(n + 12, t, s, { type: "square", cut: 1100, open: 1.6, volume: 0.07, to: bus });
    }

    // Chords and the fast broken chord
    const mid = triad.map((n) => 57 + ((n + 3) % 12)); // near A3, so the voices move only a little
    if (at === 0) for (const n of mid) voice(n, t, step * 15, { type: "sawtooth", detune: 11, cut: 1150, attack: 0.09, release: 0.35, volume: calm ? 0.05 : 0.042, to: pump });
    const high = [...mid].sort((a, b) => a - b).map((n) => n + 12);
    const steps = { up: at % (calm ? 2 : 1) === 0, skip: "x.xx.xx.x.xx.xx."[at] === "x", pulse: at % 2 === 0 }[song.arp];
    if (steps) {
      const order = [high[0], high[1], high[2], high[0] + 12, high[2], high[1]];
      const n = song.arp === "pulse" ? high[(at / 2) % 3] : order[beat % 6];
      voice(n + (energy ? 12 : 0), t, step * 0.8, { type: "square", cut: 2100, open: 1.8, volume: part === "melody" || part === "full" ? 0.034 : 0.058, to: pump });
    }

    // Melody
    if (part === "melody" || part === "full") {
      const note = melody[tune].find((n) => n.at === at);
      if (note?.note) {
        LEADS[song.lead](note.note, t, note.length * step * 0.92, lead);
        if (part === "full") {
          // The second voice is the nearest note of the chord that is lower.
          const second = [3, 4, 5, 6, 7, 8, 9].map((d) => note.note - d).find((n) => triad.some((c) => (c - n) % 12 === 0));
          voice(second, t, note.length * step * 0.9, { type: "triangle", volume: 0.11, release: 0.1, to: lead });
        }
      }
    }
  }
  function fill(ahead = 0.28) {
    if (!now) return;
    if (now.next < audio.currentTime) now.next = audio.currentTime + 0.05;
    while (now.next < audio.currentTime + ahead) {
      play(now, now.next);
      now.next += now.step;
      now.beat += 1;
    }
  }
  return { start, stop, fill, energy: (n) => now && (now.energy = n) };
}
