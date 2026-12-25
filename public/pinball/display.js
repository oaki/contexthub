// The dot display of the table, with letters of 5 x 7 dots.

const COLUMNS = 128;
const ROWS = 32;
const FONT = {
  " ": "0000000000", "!": "00005f0000", "%": "2313086462", "+": "08083e0808", ",": "0050300000", "-": "0808080808", ".": "0000606000", "/": "2010080402", ":": "0036360000",
  0: "3e5149453e", 1: "00427f4000", 2: "4261514946", 3: "2141454b31", 4: "1814127f10", 5: "2745454539", 6: "3c4a494930", 7: "0171090503", 8: "3649494936", 9: "064949291e",
  A: "7e1111117e", B: "7f49494936", C: "3e41414122", D: "7f4141221c", E: "7f49494941", F: "7f09090101", G: "3e41415132", H: "7f0808087f", I: "00417f4100", J: "2040413f01", K: "7f08142241", L: "7f40404040", M: "7f0204027f", N: "7f0408107f", O: "3e4141413e", P: "7f09090906", Q: "3e4151215e", R: "7f09192946", S: "4649494931", T: "01017f0101", U: "3f4040403f", V: "1f2040201f", W: "7f2018207f", X: "6314081463", Y: "0304780403", Z: "6151494543",
};

export function createDisplay(canvas) {
  const c = canvas.getContext("2d");
  const dots = new Uint8Array(COLUMNS * ROWS);
  let message = null;
  let scroll = 0;
  let drawn = "";

  function write(text, x, y, scale = 1, power = 3) {
    for (const letter of text.toUpperCase()) {
      const data = FONT[letter] ?? FONT[" "];
      for (let i = 0; i < 5; i++) {
        const bits = parseInt(data.slice(i * 2, i * 2 + 2), 16);
        for (let j = 0; j < 7; j++) if (bits & (1 << j)) for (let a = 0; a < scale; a++) for (let b = 0; b < scale; b++) {
          const [px, py] = [Math.round(x) + i * scale + a, y + j * scale + b];
          if (px >= 0 && px < COLUMNS && py >= 0 && py < ROWS) dots[py * COLUMNS + px] = power;
        }
      }
      x += 6 * scale;
    }
  }
  const middle = (text, y, scale = 1, power = 3) => write(text, (COLUMNS + scale - text.length * 6 * scale) / 2, y, scale, power);

  function paint(colour) {
    const key = `${colour}${canvas.width}${dots.join("")}`;
    if (key === drawn) return;
    drawn = key;
    const size = canvas.width / COLUMNS;
    c.clearRect(0, 0, canvas.width, canvas.height);
    for (const [power, alpha] of [[0, 0.09], [1, 0.4], [3, 1]]) {
      c.globalAlpha = alpha;
      c.fillStyle = colour;
      c.beginPath();
      dots.forEach((v, i) => {
        if (v !== power) return;
        const [x, y] = [(i % COLUMNS) * size, Math.floor(i / COLUMNS) * size];
        c.rect(x + size * 0.1, y + size * 0.1, size * 0.8, size * 0.8);
      });
      c.fill();
    }
    c.globalAlpha = 1;
  }

  return {
    /** Shows a big message for a short time. */
    flash(big, small = "", seconds = 1.5) {
      message = { big, small, left: seconds, seconds };
    },
    clear() {
      message = null;
    },
    draw({ left, right, score, goal, share, colour }, seconds) {
      const width = Math.round((canvas.clientWidth || 256) * Math.min(3, window.devicePixelRatio || 1));
      if (canvas.width !== width) {
        canvas.width = width;
        canvas.height = Math.round((width * ROWS) / COLUMNS);
      }
      dots.fill(0);
      if (message) {
        message.left -= seconds;
        const blink = message.seconds - message.left < 0.5 && Math.floor(message.left * 12) % 2;
        middle(message.big, message.small ? 4 : 9, message.big.length > 10 ? 1 : 2, blink ? 1 : 3);
        if (message.small) middle(message.small, 23);
        if (message.left <= 0) message = null;
      } else {
        write(left, 1, 0, 1, 1);
        write(right, COLUMNS - right.length * 6, 0, 1, 1);
        middle(score, 9, 2);
        if (goal.length * 6 <= COLUMNS) middle(goal, 24);
        else {
          scroll = (scroll + seconds * 26) % (goal.length * 6 + 30);
          write(goal, 4 - scroll, 24);
          write(goal, 4 - scroll + goal.length * 6 + 30, 24);
        }
        for (let x = 0; x < COLUMNS * share; x++) dots[31 * COLUMNS + x] = 3;
      }
      paint(colour);
    },
  };
}
