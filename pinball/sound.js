// The sounds and the music of Orbit Pinball. The browser makes all of them, so there is no file to load.

export function createSound() {
  let audio = null;
  let effects = null;
  let band = null;
  let noise = null;
  let timer = 0;
  let song = null;
  let next = 0;
  let beat = 0;
  const on = { effects: true, music: true };

  /** A browser starts the sound only after a touch or a key. */
  function unlock() {
    try {
      if (!audio) {
        audio = new (window.AudioContext ?? window.webkitAudioContext)();
        const limiter = audio.createDynamicsCompressor();
        limiter.connect(audio.destination);
        effects = audio.createGain();
        band = audio.createGain();
        effects.connect(limiter);
        band.connect(limiter);
        noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        mix();
      }
      if (audio.state !== "running") audio.resume();
    } catch {
      audio = null;
    }
  }
  function mix() {
    if (!audio) return;
    effects.gain.value = on.effects ? 0.75 : 0;
    band.gain.value = on.music ? 0.32 : 0;
  }

  function tone(from, to, seconds, { type = "triangle", volume = 0.25, when = audio.currentTime, out = effects, cut = 0 } = {}) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, when);
    oscillator.frequency.exponentialRampToValueAtTime(to, when + seconds);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(volume, when + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
    let last = oscillator;
    if (cut) {
      const filter = audio.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(cut, when);
      filter.frequency.exponentialRampToValueAtTime(cut / 4, when + seconds);
      last = last.connect(filter);
    }
    last.connect(gain).connect(out);
    oscillator.start(when);
    oscillator.stop(when + seconds + 0.02);
  }
  function hiss(seconds, frequency, volume, { when = audio.currentTime, out = effects, type = "bandpass" } = {}) {
    const source = audio.createBufferSource();
    source.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(volume, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
    source.connect(filter).connect(gain).connect(out);
    source.start(when, Math.random() * 0.5, seconds + 0.02);
  }
  const tune = (notes, gap = 0.08, more = {}) => notes.forEach((n, i) => tone(n, n, 0.22, { type: "square", volume: 0.1, when: audio.currentTime + i * gap, cut: 4200, ...more }));

  const sounds = {
    flipper: () => { tone(150, 60, 0.07, { type: "square", volume: 0.18 }); hiss(0.04, 2400, 0.25); },
    launch: (e) => { tone(120, 900 + 500 * (e.power ?? 0.5), 0.4, { type: "sawtooth", volume: 0.12, cut: 3000 }); hiss(0.35, 1200, 0.3); },
    wall: (e) => hiss(0.04, 3200, Math.min(0.22, e.force / 5000)),
    bumper: (e) => { tone([330, 392, 494][e.index % 3] * 2, [330, 392, 494][e.index % 3], 0.2, { type: "square", volume: 0.16, cut: 5000 }); tone(180, 50, 0.13, { type: "sine", volume: 0.5 }); },
    sling: () => { tone(260, 90, 0.09, { type: "square", volume: 0.14 }); hiss(0.05, 1800, 0.2); },
    target: () => tune([784, 1175], 0.06),
    drop: () => { tone(420, 120, 0.12, { type: "square", volume: 0.16 }); tune([660, 880], 0.06); },
    coin: () => tune([1319, 1760], 0.055, { type: "triangle", volume: 0.18 }),
    spin: (e) => hiss(0.03, 3800, Math.min(0.2, 0.05 + e.speed / 220)),
    "ramp-in": () => tone(240, 1100, 0.5, { type: "sawtooth", volume: 0.09, cut: 2600 }),
    ramp: (e) => tune([523, 659, 784, 1047, 1319].slice(0, 2 + (e.combo ?? 1)), 0.06),
    hole: () => tone(900, 70, 0.85, { type: "sawtooth", volume: 0.16, cut: 2400 }),
    eject: () => { tone(80, 500, 0.2, { type: "square", volume: 0.18 }); hiss(0.18, 900, 0.4); },
    boss: () => { tone(200, 40, 0.35, { type: "sawtooth", volume: 0.3, cut: 1600 }); hiss(0.2, 700, 0.5); tune([196, 156], 0.09); },
    shield: () => tone(1400, 1900, 0.16, { type: "sine", volume: 0.16 }),
    kick: () => { tone(90, 620, 0.22, { type: "square", volume: 0.2 }); hiss(0.15, 1000, 0.4); },
    "kicks-on": () => tune([880, 1109, 1319], 0.06),
    goal: () => tune([523, 659, 784, 1047, 784, 1047, 1319], 0.085, { volume: 0.14 }),
    saved: () => tune([392, 523, 659], 0.09),
    "next-ball": () => tone(420, 90, 0.7, { type: "triangle", volume: 0.3 }),
    lost: () => tune([494, 440, 370, 294], 0.17),
    won: () => { tune([523, 523, 523, 698, 880, 784, 698, 784, 1047], 0.12, { volume: 0.16 }); tune([262, 330, 392, 523], 0.24, { volume: 0.12 }); },
    tap: () => tone(660, 880, 0.07, { volume: 0.14 }),
  };
  const lastPlayed = {};
  function play(name, event = {}) {
    if (!audio || !on.effects || !sounds[name]) return;
    // The ball can touch a wall many times in one moment.
    if (audio.currentTime - (lastPlayed[name] ?? -1) < 0.035) return;
    lastPlayed[name] = audio.currentTime;
    sounds[name](event);
  }

  // The music: bass, drums and a quiet melody from the notes of the world.
  const hertz = (note) => 440 * 2 ** ((note - 69) / 12);
  function schedule() {
    if (!audio || !song || !on.music || audio.state !== "running") return;
    const length = 60 / song.tempo / 4;
    if (next < audio.currentTime) next = audio.currentTime + 0.05;
    while (next < audio.currentTime + 0.25) {
      const step = beat % 16;
      const bar = Math.floor(beat / 16);
      const root = song.root + song.bass[bar % song.bass.length];
      const out = band;
      if (step % 4 === 0) tone(130, 42, 0.16, { type: "sine", volume: 0.75, when: next, out });
      if (step % 8 === 4) hiss(0.13, 1700, 0.4, { when: next, out });
      if (step % 2 === 0) hiss(0.03, 7500, step % 4 === 2 ? 0.2 : 0.09, { when: next, out, type: "highpass" });
      if ([0, 3, 6, 8, 11, 14].includes(step)) tone(hertz(root), hertz(root), length * 2, { type: "sawtooth", volume: 0.42, when: next, out, cut: 700 });
      const pick = (beat * 7 + bar * 3 + (step >> 2)) % (song.scale.length * 2);
      if ((beat * 5 + bar) % 8 < (bar % 8 < 2 ? 3 : 5)) {
        const note = hertz(root + 24 + song.scale[pick % song.scale.length] + (pick >= song.scale.length ? 12 : 0));
        tone(note, note, length * 1.8, { type: "square", volume: 0.09, when: next, out, cut: 2600 });
      }
      next += length;
      beat += 1;
    }
  }
  function music(data) {
    song = data;
    beat = 0;
    clearInterval(timer);
    if (data) timer = setInterval(schedule, 60);
  }

  return {
    unlock,
    play,
    music,
    set(kind, value) {
      on[kind] = value;
      mix();
    },
    suspend: () => audio?.suspend(),
  };
}
