// The 3D picture of the table. It only reads the game from table.js and never changes it.
// Table units are scene units: x goes right, y of the table is z of the scene, and the height is y of the scene.
import * as THREE from "./vendor/three.js?v=2";
import { BALL, currentGoal, DEFLECTORS, DOME, FLIPPER, GATE, GUIDES, HEIGHT, LANE, mirror, railAt, SLINGS, WIDTH } from "./table.js?v=2";

const at = (x, y, z = 0) => new THREE.Vector3(x - WIDTH / 2, z, y - HEIGHT / 2);
const RING = { x: 203, y: 506, r: 56, lamps: 20 };
const FLOOR_END = HEIGHT + 6;
const TAU = Math.PI * 2;

function canvasTexture(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const glowTexture = canvasTexture(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.5)");
  g.addColorStop(0.6, "rgba(255,255,255,0.12)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});

/** A flat shape of table points, pulled up to a height. */
function solid(points, height, material, { base = 0, bevel = 1.2 } = {}) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x - WIDTH / 2, HEIGHT / 2 - y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.1, height - 2 * bevel), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, base + bevel, 0);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** The outline of a line with round ends. */
function pill([ax, ay], [bx, by], ra, rb = ra) {
  const angle = Math.atan2(by - ay, bx - ax);
  const points = [];
  for (let i = 0; i <= 8; i++) points.push([bx + Math.cos(angle - Math.PI / 2 + (i * Math.PI) / 8) * rb, by + Math.sin(angle - Math.PI / 2 + (i * Math.PI) / 8) * rb]);
  for (let i = 0; i <= 8; i++) points.push([ax + Math.cos(angle + Math.PI / 2 + (i * Math.PI) / 8) * ra, ay + Math.sin(angle + Math.PI / 2 + (i * Math.PI) / 8) * ra]);
  return points;
}

function domeOutline(offset, end = FLOOR_END) {
  const r = DOME.r + offset;
  const points = [[DOME.x - r, end]];
  for (let i = 0; i <= 48; i++) points.push([DOME.x - Math.cos((i / 48) * Math.PI) * r, DOME.y - Math.sin((i / 48) * Math.PI) * r]);
  points.push([DOME.x + r, end]);
  return points;
}

const inside = (points, amount) => {
  const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
  const cy = points.reduce((s, p) => s + p[1], 0) / points.length;
  return points.map(([x, y]) => [cx + (x - cx) * amount, cy + (y - cy) * amount]);
};

const tube = (points, r, material, steps = points.length * 4) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), steps, r, 8), material);

function starShape(r) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const l = i % 2 ? r * 0.46 : r;
    shape[i ? "lineTo" : "moveTo"](Math.cos(a) * l, Math.sin(a) * l);
  }
  shape.closePath();
  return shape;
}

/** Random numbers that are the same each time, so that a world always looks the same. */
const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

// The printed picture of the table.
function paintFloor(level, number) {
  const c1 = level.colours;
  return canvasTexture(1024, 2016, (c, w, h) => {
    const k = w / WIDTH;
    c.scale(k, h / FLOOR_END);
    const random = seeded(number * 977 + 5);
    const base = c.createRadialGradient(RING.x, 420, 40, RING.x, 420, 560);
    base.addColorStop(0, c1.floor[1]);
    base.addColorStop(0.42, c1.floor[0]);
    base.addColorStop(1, "#03040a");
    c.fillStyle = base;
    c.fillRect(0, 0, WIDTH, FLOOR_END);
    c.fillStyle = "rgba(2, 3, 14, 0.42)";
    c.fillRect(0, 0, WIDTH, FLOOR_END);
    // Clouds of light and stars.
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 16; i++) {
      const [x, y, r] = [random() * WIDTH, random() * 640, 50 + random() * 110];
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, i % 3 ? c1.floor[1] : c1.neon);
      g.addColorStop(1, "transparent");
      c.globalAlpha = i % 3 ? 0.26 : 0.12;
      c.fillStyle = g;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    c.fillStyle = "#fff";
    for (let i = 0; i < 260; i++) {
      c.globalAlpha = 0.2 + random() * 0.7;
      c.beginPath();
      c.arc(random() * WIDTH, random() * FLOOR_END, 0.3 + random() * random() * 1.5, 0, TAU);
      c.fill();
    }
    c.globalCompositeOperation = "source-over";
    paintTheme(c, level, random);

    // Rays that go from the flippers to the middle of the table.
    c.save();
    c.translate(RING.x, 806);
    for (let i = -4; i <= 4; i++) {
      c.save();
      c.rotate(i * 0.16);
      const g = c.createLinearGradient(0, 0, 0, -250);
      g.addColorStop(0, i % 2 ? c1.neon : c1.accent);
      g.addColorStop(1, "transparent");
      c.fillStyle = g;
      c.globalAlpha = i % 2 ? 0.55 : 0.75;
      c.beginPath();
      c.moveTo(-15, 0);
      c.lineTo(0, i % 2 ? -210 : -250);
      c.lineTo(15, 0);
      c.fill();
      c.restore();
    }
    c.restore();

    // The big ring, where the lamps show the progress of the goal.
    c.globalAlpha = 1;
    const ring = c.createRadialGradient(RING.x - 14, RING.y - 18, 4, RING.x, RING.y, RING.r + 14);
    ring.addColorStop(0, c1.floor[1]);
    ring.addColorStop(0.75, c1.floor[0]);
    ring.addColorStop(1, "#060814");
    c.fillStyle = ring;
    c.beginPath();
    c.arc(RING.x, RING.y, RING.r + 14, 0, TAU);
    c.fill();
    for (const [r, width] of [[RING.r + 14, 2.4], [RING.r - 13, 1.2]]) {
      c.lineWidth = width;
      c.strokeStyle = c1.line;
      c.beginPath();
      c.arc(RING.x, RING.y, r, 0, TAU);
      c.stroke();
    }
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#fff";
    c.font = "700 44px 'Chakra Petch', sans-serif";
    c.fillText(number, RING.x, RING.y - 7);
    c.font = "700 9.5px 'Chakra Petch', sans-serif";
    c.fillStyle = c1.line;
    c.fillText(level.name.toUpperCase(), RING.x, RING.y + 21);

    // Lines along the walls, and strips in the ways to the flippers and in the lane.
    c.lineWidth = 1.6;
    c.strokeStyle = c1.line;
    c.globalAlpha = 0.65;
    c.beginPath();
    domeOutline(-9).forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](Math.min(x, 440), y));
    c.stroke();
    c.globalAlpha = 0.9;
    for (let y = 300; y < 780; y += 26) {
      c.fillStyle = y % 52 ? c1.neon : c1.accent;
      c.beginPath();
      c.moveTo(403, y + 12);
      c.lineTo(413, y);
      c.lineTo(423, y + 12);
      c.lineTo(423, y + 18);
      c.lineTo(413, y + 6);
      c.lineTo(403, y + 18);
      c.fill();
    }
    for (const x of [27, 61, mirror(61), mirror(27)]) {
      c.fillStyle = x === 27 || x === mirror(27) ? "#ff3b3b" : c1.neon;
      c.globalAlpha = 0.28;
      c.beginPath();
      c.roundRect(x - 8, 606, 16, 74, 8);
      c.fill();
    }
    c.globalAlpha = 1;
  });
}

function paintTheme(c, level, random) {
  const { line, neon, accent } = level.colours;
  c.save();
  c.lineCap = c.lineJoin = "round";
  if (level.prop === "rocket" || level.prop === "gears") {
    // Lines of an electric circuit.
    for (let i = 0; i < 46; i++) {
      let [x, y] = [Math.round(random() * 19) * 20 + 14, Math.round(random() * 27) * 20 + 40];
      c.strokeStyle = i % 5 ? line : accent;
      c.globalAlpha = 0.3;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x, y);
      const way = random() < 0.5 ? 1 : -1;
      y += 20 + random() * 40;
      c.lineTo(x, y);
      x += way * 16;
      c.lineTo(x, y + 16);
      c.lineTo(x, y + 40);
      c.stroke();
      c.beginPath();
      c.arc(x, y + 43, 3, 0, TAU);
      c.stroke();
    }
  }
  if (level.prop === "gears") {
    for (const [x, y, r] of [[90, 210, 60], [310, 300, 74], [130, 420, 44], [203, 170, 96]]) {
      c.globalAlpha = 0.32;
      c.strokeStyle = line;
      c.lineWidth = 5;
      c.beginPath();
      for (let i = 0; i <= 72; i++) {
        const l = i % 6 < 3 ? r : r - 9;
        c.lineTo(x + Math.cos((i / 72) * TAU) * l, y + Math.sin((i / 72) * TAU) * l);
      }
      c.stroke();
      c.beginPath();
      c.arc(x, y, r * 0.45, 0, TAU);
      c.stroke();
    }
  }
  if (level.prop === "rocket") {
    // Ways of the planets around the bumpers.
    c.strokeStyle = line;
    for (const [r, a] of [[84, 0.6], [120, 0.45], [156, 0.3]]) {
      c.globalAlpha = a;
      c.lineWidth = 1.5;
      c.beginPath();
      c.ellipse(182, 238, r, r * 0.82, -0.3, 0, TAU);
      c.stroke();
    }
  }
  if (level.prop === "jungle") {
    for (let i = 0; i < 74; i++) {
      c.save();
      c.translate(random() * WIDTH, random() * 640);
      c.rotate(random() * TAU);
      const l = 24 + random() * 44;
      c.globalAlpha = 0.2 + random() * 0.3;
      c.fillStyle = i % 6 ? (i % 2 ? "#1fae6a" : "#0c5a3c") : neon;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(l * 0.5, -l * 0.34, l, 0);
      c.quadraticCurveTo(l * 0.5, l * 0.34, 0, 0);
      c.fill();
      c.strokeStyle = "#063a2c";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(2, 0);
      c.lineTo(l * 0.85, 0);
      c.stroke();
      c.restore();
    }
  }
  if (level.prop === "ice" || level.prop === "crystals") {
    // Flat facets of ice or crystal.
    for (let i = 0; i < 60; i++) {
      const [x, y, r] = [random() * WIDTH, random() * 640, 20 + random() * 56];
      const turn = random() * TAU;
      const points = [0, 1, 2, 3].map((n) => [x + Math.cos(turn + n * 1.7) * r * (0.4 + random() * 0.6), y + Math.sin(turn + n * 1.7) * r * (0.4 + random() * 0.6)]);
      c.globalAlpha = 0.07 + random() * 0.15;
      c.fillStyle = i % 4 ? line : accent;
      c.beginPath();
      points.forEach((p, n) => c[n ? "lineTo" : "moveTo"](...p));
      c.fill();
      c.globalAlpha = 0.35;
      c.strokeStyle = line;
      c.lineWidth = 0.7;
      c.stroke();
    }
  }
  if (level.prop === "volcano") {
    // Cracks with lava.
    for (let i = 0; i < 34; i++) {
      let [x, y, a] = [random() * WIDTH, random() * 640, random() * TAU];
      const points = [[x, y]];
      for (let n = 0; n < 8; n++) {
        a += (random() - 0.5) * 1.5;
        x += Math.cos(a) * 16;
        y += Math.sin(a) * 16;
        points.push([x, y]);
      }
      for (const [width, colour, alpha] of [[9, "#ff3a0a", 0.22], [4, "#ff6a14", 0.6], [1.5, "#ffe08a", 0.9]]) {
        c.globalAlpha = alpha;
        c.lineWidth = width;
        c.strokeStyle = colour;
        c.beginPath();
        points.forEach((p, n) => c[n ? "lineTo" : "moveTo"](...p));
        c.stroke();
      }
    }
  }
  c.restore();
}

// The figures in the corners next to the dome.
function buildProp(level, m) {
  const group = new THREE.Group();
  const add = (geometry, material, x, y, z, scale) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    if (scale) mesh.scale.set(...scale);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };
  const standard = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.2, ...more });
  const [L, R, Z] = [-192, 192, -388];
  const spin = [];
  const { colours } = level;
  if (level.prop === "rocket") {
    const rocket = new THREE.Group();
    const part = (geometry, material, y) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.y = y;
      mesh.castShadow = true;
      rocket.add(mesh);
      return mesh;
    };
    const profile = [[0, 0], [9, 0], [15, 14], [16, 34], [13, 56], [6, 74], [0, 82]].map(([r, y]) => new THREE.Vector2(r, y));
    part(new THREE.LatheGeometry(profile, 24), standard("#f4f6ff", { roughness: 0.25 }), 8);
    part(new THREE.LatheGeometry([[12.6, 56], [6.2, 74.6], [0, 83]].map(([r, y]) => new THREE.Vector2(r + 0.4, y)), 24), standard(colours.accent), 8);
    const pane = part(new THREE.SphereGeometry(6, 16, 12), m.neon, 50);
    pane.position.z = 13;
    for (let i = 0; i < 3; i++) {
      const fin = part(new THREE.BoxGeometry(3, 24, 16), standard(colours.accent), 18);
      fin.position.set(Math.sin((i * TAU) / 3 + 0.5) * 19, 16, Math.cos((i * TAU) / 3 + 0.5) * 19);
      fin.rotation.y = (i * TAU) / 3 + 0.5;
    }
    rocket.position.set(L, 0, Z);
    group.add(rocket);
    group.userData.rocket = rocket;
    const planet = add(new THREE.SphereGeometry(24, 32, 20), standard("#4e8dff", { emissive: "#16346e" }), R, 34, Z + 4);
    const belt = add(new THREE.TorusGeometry(36, 3, 8, 48), standard(colours.accent), R, 34, Z + 4, [1, 1, 0.3]);
    belt.rotation.x = 1.2;
    spin.push(planet);
  }
  if (level.prop === "jungle") {
    for (const [x, s] of [[L, 1], [L + 26, 0.6], [R, 1.05], [R - 24, 0.65], [L - 20, 0.55]]) {
      add(new THREE.CylinderGeometry(3 * s, 5 * s, 40 * s, 8), standard("#7a4a2a"), x, 20 * s, Z);
      for (let i = 0; i < 7; i++) {
        const leaf = add(new THREE.SphereGeometry(1, 10, 6), standard(i % 2 ? "#23c46d" : "#8be04e"), x, 42 * s, Z, [20 * s, 2.5, 6 * s]);
        leaf.rotation.set(0, (i * TAU) / 7, -0.45);
        leaf.position.x += Math.cos((i * TAU) / 7) * 14 * s;
        leaf.position.z -= Math.sin((i * TAU) / 7) * 14 * s;
      }
    }
  }
  if (level.prop === "ice" || level.prop === "crystals") {
    const material = standard(level.prop === "ice" ? "#d5f6ff" : colours.neon, { transparent: true, opacity: 0.86, roughness: 0.08, metalness: 0.1, emissive: level.prop === "ice" ? "#2a7fb5" : "#7a0f8a", emissiveIntensity: 0.6, flatShading: true });
    const other = material.clone();
    other.color.set(colours.accent);
    for (const [x, z, h, a, i] of [[L, Z, 78, 0, 0], [L + 20, Z - 10, 52, -0.35, 1], [L - 16, Z + 14, 44, 0.4, 0], [L + 4, Z + 26, 34, -0.2, 1], [R, Z, 70, 0.1, 1], [R - 22, Z - 8, 48, 0.4, 0], [R + 16, Z + 16, 42, -0.35, 0], [R, Z + 28, 30, 0.2, 1]]) {
      const crystal = add(new THREE.CylinderGeometry(h * 0.09, h * 0.17, h * 0.78, 6), i ? other : material, x, h * 0.39, z);
      const top = new THREE.Mesh(new THREE.ConeGeometry(h * 0.09, h * 0.24, 6), crystal.material);
      top.position.y = h * 0.51;
      crystal.add(top);
      crystal.rotation.z = a;
    }
  }
  if (level.prop === "volcano") {
    for (const [x, s] of [[L, 1], [R, 0.8]]) {
      add(new THREE.CylinderGeometry(13 * s, 42 * s, 58 * s, 11, 3), standard("#4a2019", { flatShading: true, roughness: 0.9 }), x, 29 * s, Z);
      add(new THREE.CylinderGeometry(12 * s, 12 * s, 3, 16), new THREE.MeshBasicMaterial({ color: "#ffb53a", toneMapped: false }), x, 58 * s, Z);
      for (let i = 0; i < 3; i++) {
        const flow = add(new THREE.CylinderGeometry(2.5 * s, 5 * s, 44 * s, 6), new THREE.MeshBasicMaterial({ color: "#ff5a14", toneMapped: false }), x + (i - 1) * 15 * s, 38 * s, Z + 22 * s);
        flow.rotation.set(0.5, 0, (i - 1) * -0.42);
        flow.scale.z = 0.6;
      }
    }
    group.userData.embers = [[L, 60], [R, 50]];
  }
  if (level.prop === "gears") {
    for (const [x, z, r, turn] of [[L, Z, 34, 1], [L + 36, Z - 26, 18, -1.9], [R, Z, 34, -1], [R - 36, Z - 26, 18, 1.9]]) {
      const shape = new THREE.Shape();
      for (let i = 0; i < 40; i++) {
        const l = i % 4 < 2 ? r : r * 0.82;
        shape[i ? "lineTo" : "moveTo"](Math.cos((i / 40) * TAU) * l, Math.sin((i / 40) * TAU) * l);
      }
      shape.holes.push(new THREE.Path().absarc(0, 0, r * 0.35, 0, TAU, true));
      const gear = add(new THREE.ExtrudeGeometry(shape, { depth: 9, bevelSize: 1, bevelThickness: 1, bevelSegments: 1 }), r > 20 ? m.metal : standard(colours.accent, { metalness: 0.8 }), x, 14, z);
      gear.rotation.x = -Math.PI / 2 + 0.25;
      gear.userData.turn = turn;
      spin.push(gear);
    }
  }
  group.userData.spin = spin;
  return group;
}

function buildRobot(boss, m, colours) {
  const group = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: "#aeb6d6", metalness: 0.85, roughness: 0.28 });
  const dark = new THREE.MeshStandardMaterial({ color: "#23263d", metalness: 0.6, roughness: 0.4 });
  const gold = new THREE.MeshStandardMaterial({ color: "#ffc933", metalness: 0.9, roughness: 0.2 });
  const eye = new THREE.MeshBasicMaterial({ color: colours.neon, toneMapped: false });
  const add = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };
  add(new THREE.CylinderGeometry(boss.r, boss.r + 2, 12, 40), dark, 0, 6, 0);
  add(new THREE.TorusGeometry(boss.r, 2.2, 8, 48), m.accent, 0, 13, 0).rotation.x = Math.PI / 2;
  const head = new THREE.Shape();
  head.moveTo(-32, 0);
  head.lineTo(32, 0);
  head.quadraticCurveTo(38, 24, 30, 44);
  head.quadraticCurveTo(0, 60, -30, 44);
  head.quadraticCurveTo(-38, 24, -32, 0);
  add(new THREE.ExtrudeGeometry(head, { depth: 44, bevelSize: 4, bevelThickness: 4, bevelSegments: 3 }), steel, 0, 18, -24);
  add(new THREE.BoxGeometry(56, 18, 4), dark, 0, 46, 24);
  const eyes = [-14, 14].map((x) => add(new THREE.SphereGeometry(7.5, 16, 12), eye, x, 46, 25));
  for (const side of [-1, 1]) {
    const brow = add(new THREE.BoxGeometry(24, 5, 6), steel, side * 14, 56, 28);
    brow.rotation.z = side * 0.35;
    const ear = add(new THREE.CylinderGeometry(9, 9, 8, 20), gold, side * 41, 42, 0);
    ear.rotation.z = Math.PI / 2;
  }
  add(new THREE.BoxGeometry(40, 12, 4), dark, 0, 27, 24);
  for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(4, 8, 4), eye, (i - 2) * 7.5, 27, 26);
  add(new THREE.CylinderGeometry(24, 22, 8, 24), gold, 0, 74, 0);
  for (let i = 0; i < 7; i++) add(new THREE.ConeGeometry(5, 17, 8), gold, Math.sin((i * TAU) / 7) * 21, 85, Math.cos((i * TAU) / 7) * 21);
  const shield = new THREE.Mesh(new THREE.IcosahedronGeometry(68, 2), new THREE.MeshBasicMaterial({ color: colours.accent, wireframe: true, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
  shield.position.y = 34;
  group.add(shield);
  group.userData = { shield, eye, eyes };
  return group;
}

/** The see-through track of a ramp, with arrows that move and a rail on each side. */
function buildRampMesh(ramp, m, colours) {
  const group = new THREE.Group();
  const every = ramp.rail.filter((_, i) => i % 3 === 0 || i === ramp.rail.length - 1);
  const positions = [];
  const uvs = [];
  const index = [];
  const edges = [[], []];
  every.forEach((p, i) => {
    const q = railAt(ramp, Math.min(ramp.length - 0.01, p.s + 0.01));
    const flat = Math.hypot(q.dx, q.dy) || 1;
    const [nx, ny] = [-q.dy / flat, q.dx / flat];
    const half = Math.max(15, ramp.width / 2 - 1 - p.s * 0.06);
    const side = p.s < 40 ? 8 + p.s * 0.1 : 12;
    [[-half - 1, side], [-half, 0], [half, 0], [half + 1, side]].forEach(([o, up], n) => {
      const v = at(p.x + nx * o, p.y + ny * o, p.z + up + 0.8);
      positions.push(v.x, v.y, v.z);
      uvs.push([0, 0.2, 0.8, 1][n], p.s / 46);
      if (n === 0) edges[0].push(v);
      if (n === 3) edges[1].push(v);
    });
    if (i) for (let n = 0; n < 3; n++) index.push((i - 1) * 4 + n, i * 4 + n, (i - 1) * 4 + n + 1, (i - 1) * 4 + n + 1, i * 4 + n, i * 4 + n + 1);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const arrows = canvasTexture(128, 128, (c) => {
    c.fillStyle = colours.ramp;
    c.globalAlpha = 0.24;
    c.fillRect(0, 0, 128, 128);
    c.globalAlpha = 0.95;
    c.beginPath();
    [[26, 84], [64, 30], [102, 84], [102, 118], [64, 64], [26, 118]].forEach((p, i) => c[i ? "lineTo" : "moveTo"](...p));
    c.fill();
  });
  arrows.wrapS = arrows.wrapT = THREE.RepeatWrapping;
  arrows.anisotropy = 4;
  const track = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: arrows, emissive: "#ffffff", emissiveMap: arrows, emissiveIntensity: 0.6, transparent: true, opacity: 0.9, roughness: 0.15, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
  track.castShadow = true;
  track.renderOrder = 2;
  group.add(track);
  for (const edge of edges) {
    const rail = tube(edge.filter((_, i) => i % 2 === 0 || i === edge.length - 1), 1.7, m.metal, 90);
    rail.castShadow = true;
    group.add(rail);
  }
  // Posts hold the high part, next to the side walls, where no ball goes.
  for (const p of ramp.rail.filter((r, i) => i % 40 === 20 && r.z > 34 && (r.x < 52 || r.x > 355))) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, p.z, 8), m.metal);
    post.position.copy(at(p.x < 200 ? 15 : 393, p.y, p.z / 2));
    group.add(post);
  }
  group.userData.arrows = arrows;
  return group;
}

const stripes = canvasTexture(256, 32, (c) => {
  for (let i = 0; i < 16; i++) {
    c.fillStyle = i % 2 ? "#ffffff" : "#d8202f";
    c.fillRect(i * 16, 0, 16, 32);
  }
});

export function createView(canvas, { calm = () => false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 50, 6000);
  const pmrem = new THREE.PMREMGenerator(renderer);

  scene.add(new THREE.HemisphereLight("#cfe0ff", "#20203a", 0.55));
  const sun = new THREE.DirectionalLight("#fff3e0", 2.3);
  sun.position.set(-190, 620, 210);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -330, right: 330, top: 520, bottom: -520, near: 100, far: 1500 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 1.2;
  scene.add(sun);
  const flash = new THREE.PointLight("#ffffff", 0, 420, 1.2);
  flash.position.y = 60;
  scene.add(flash);

  // Balls: the model is ready for more than one.
  const ballMaterial = new THREE.MeshStandardMaterial({ color: "#ffffff", metalness: 0.92, roughness: 0.1, envMapIntensity: 2.6, emissive: "#8a94b8", emissiveIntensity: 0.35 });
  const balls = Array.from({ length: 4 }, () => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(BALL, 32, 20), ballMaterial);
    mesh.castShadow = true;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  });
  const TRAIL = 14;
  const trailMaterial = new THREE.SpriteMaterial({ map: glowTexture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const trails = balls.map(() => Array.from({ length: TRAIL }, () => {
    const sprite = new THREE.Sprite(trailMaterial.clone());
    sprite.visible = false;
    scene.add(sprite);
    return sprite;
  }));

  // Sparks: one set of points for all bursts.
  const SPARKS = 420;
  const sparks = { next: 0, position: new Float32Array(SPARKS * 3).fill(-9999), colour: new Float32Array(SPARKS * 3), speed: new Float32Array(SPARKS * 3), life: new Float32Array(SPARKS), base: Array.from({ length: SPARKS }, () => new THREE.Color()) };
  const sparkGeometry = new THREE.BufferGeometry();
  sparkGeometry.setAttribute("position", new THREE.BufferAttribute(sparks.position, 3));
  sparkGeometry.setAttribute("color", new THREE.BufferAttribute(sparks.colour, 3));
  const sparkPoints = new THREE.Points(sparkGeometry, new THREE.PointsMaterial({ size: 11, map: glowTexture, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  sparkPoints.frustumCulled = false;
  scene.add(sparkPoints);

  function burst(x, y, z, colour, count, speed = 170) {
    if (calm()) count = Math.min(count, 5);
    for (let i = 0; i < count; i++) {
      const n = sparks.next++ % SPARKS;
      const a = Math.random() * TAU;
      const v = speed * (0.3 + Math.random());
      sparks.position.set([x - WIDTH / 2, z, y - HEIGHT / 2], n * 3);
      sparks.speed.set([Math.cos(a) * v, v * (0.5 + Math.random()), Math.sin(a) * v], n * 3);
      sparks.life[n] = 0.5 + Math.random() * 0.5;
      sparks.base[n].set(colour);
    }
  }

  let world = null;
  let shake = 0;
  let clock = 0;
  let flashLeft = 0;

  function clear() {
    if (!world) return;
    scene.remove(world.root);
    const seen = new Set();
    world.root.traverse((o) => {
      o.geometry?.dispose();
      for (const material of [o.material].flat().filter(Boolean)) {
        if (seen.has(material)) continue;
        seen.add(material);
        for (const key of ["map", "emissiveMap"]) if (material[key] && material[key] !== glowTexture && material[key] !== stripes) material[key].dispose();
        material.dispose();
      }
    });
    world.environment.dispose();
    scene.background?.dispose?.();
    world = null;
  }

  function lightRoom(colours) {
    const room = new THREE.Scene();
    room.add(new THREE.Mesh(new THREE.SphereGeometry(50, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(colours.sky[1]).multiplyScalar(0.5), side: THREE.BackSide })));
    const panel = (colour, power, x, y, z, w, h) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide }));
      mesh.position.set(x, y, z);
      mesh.lookAt(0, 0, 0);
      room.add(mesh);
    };
    panel("#ffffff", 9, 0, 34, -6, 34, 8);
    panel("#ffffff", 5, 0, 30, 18, 26, 4);
    panel(colours.neon, 6, -34, 14, 0, 8, 40);
    panel(colours.accent, 5, 34, 14, 0, 8, 40);
    panel("#0a0c18", 1, 0, -30, 0, 80, 80);
    const target = pmrem.fromScene(room, 0.02);
    room.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    return target;
  }

  function setLevel(level, number, game) {
    clear();
    const { colours } = level;
    const root = new THREE.Group();
    const environment = lightRoom(colours);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.75;
    scene.background = canvasTexture(16, 512, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, colours.sky[0]);
      g.addColorStop(0.55, colours.sky[1]);
      g.addColorStop(1, colours.sky[0]);
      c.fillStyle = g;
      c.fillRect(0, 0, 16, 512);
    });
    const m = {
      metal: new THREE.MeshStandardMaterial({ color: "#dfe6f7", metalness: 1, roughness: 0.18 }),
      solid: new THREE.MeshStandardMaterial({ color: new THREE.Color(colours.solid).multiplyScalar(0.5), metalness: 0.45, roughness: 0.34 }),
      dark: new THREE.MeshStandardMaterial({ color: "#12142a", metalness: 0.5, roughness: 0.42 }),
      neon: new THREE.MeshBasicMaterial({ color: colours.neon, toneMapped: false }),
      accent: new THREE.MeshBasicMaterial({ color: colours.accent, toneMapped: false }),
      rubber: new THREE.MeshStandardMaterial({ color: "#d8202f", roughness: 0.6 }),
      white: new THREE.MeshStandardMaterial({ color: "#f8f8ff", roughness: 0.35 }),
    };
    const add = (mesh) => {
      root.add(mesh);
      return mesh;
    };

    // Stars and planets far below the table.
    const random = seeded(number * 131 + 7);
    const far = new Float32Array(500 * 3).map((_, i) => (i % 3 === 1 ? -500 - random() * 900 : (random() - 0.5) * 3600));
    const farGeometry = new THREE.BufferGeometry();
    farGeometry.setAttribute("position", new THREE.BufferAttribute(far, 3));
    add(new THREE.Points(farGeometry, new THREE.PointsMaterial({ size: 13, map: glowTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    const floating = [[-620, -500, -260, 120, colours.accent], [640, -420, 120, 90, colours.neon], [-560, -640, 420, 70, colours.solid], [560, -700, -560, 150, colours.floor[1]]].map(([x, y, z, r, colour]) => {
      const planet = add(new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), new THREE.MeshStandardMaterial({ roughness: 0.9, envMapIntensity: 0.2, map: canvasTexture(256, 128, (c) => {
        const base = new THREE.Color(colour).multiplyScalar(0.55);
        c.fillStyle = `#${base.getHexString()}`;
        c.fillRect(0, 0, 256, 128);
        for (let i = 0; i < 16; i++) {
          c.globalAlpha = 0.1 + random() * 0.25;
          c.fillStyle = i % 2 ? "#000" : "#fff";
          c.fillRect(0, random() * 128, 256, 2 + random() * 11);
        }
      }) })));
      planet.position.set(x, y, z);
      return planet;
    });

    // The floor and the cabinet.
    const shape = new THREE.Shape(domeOutline(0).map(([x, y]) => new THREE.Vector2(x - WIDTH / 2, HEIGHT / 2 - y)));
    const floorGeometry = new THREE.ShapeGeometry(shape, 1);
    const p = floorGeometry.attributes.position;
    for (let i = 0; i < p.count; i++) floorGeometry.attributes.uv.setXY(i, (p.getX(i) + WIDTH / 2) / WIDTH, 1 - (HEIGHT / 2 - p.getY(i)) / FLOOR_END);
    floorGeometry.rotateX(-Math.PI / 2);
    const print = paintFloor(level, number);
    print.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const floor = add(new THREE.Mesh(floorGeometry, new THREE.MeshStandardMaterial({ map: print, emissive: "#ffffff", emissiveMap: print, emissiveIntensity: 0.34, roughness: 0.34, metalness: 0.05, envMapIntensity: 0.3 })));
    floor.receiveShadow = true;
    const cabinet = [[-14, 8], [-6, -14], [446, -14], [454, 8], [454, 880], [-14, 880]];
    add(solid(cabinet, 60, m.solid, { base: -63, bevel: 3 }));
    const edge = cabinet.concat([cabinet[0]]).map(([x, y]) => at(x, y, -8));
    for (let i = 1; i < edge.length; i++) add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(edge[i - 1], edge[i]), 1, 2, 6), m.neon));

    // The outer wall with a light on its inner side.
    const outer = domeOutline(13, HEIGHT + 18);
    const inner = domeOutline(0, HEIGHT + 18);
    add(solid([...outer, ...inner.reverse()], 36, m.dark, { bevel: 2 }));
    add(tube(domeOutline(6.5, HEIGHT + 14).filter((_, i) => i % 2 === 1 || i === 0 || i === 50).map(([x, y]) => at(x, y, 37)), 2, m.neon, 160));

    const wall = (points, height = 26) => {
      for (let i = 1; i < points.length; i++) {
        add(solid(pill(points[i - 1], points[i], 3.4), height, m.metal, { bevel: 0.8 }));
        add(solid(pill(points[i - 1], points[i], 1.3), 1.4, m.neon, { base: height, bevel: 0 }));
      }
    };
    const post = (x, y, r = 5) => {
      const rubber = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 14, 16), m.rubber));
      rubber.position.copy(at(x, y, 13));
      const cap = add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r * 0.9, 28, 16), m.metal));
      cap.position.copy(at(x, y, 14));
      rubber.castShadow = cap.castShadow = true;
    };
    wall([[LANE.wall, LANE.top], [LANE.wall, HEIGHT + 14]], 30);
    wall(GATE, 12);
    for (const guide of GUIDES) {
      wall(guide);
      post(...guide[0]);
      const [low, end] = [guide[1], guide[2]];
      const block = [low, end, [end[0], HEIGHT + 14], [low[0], HEIGHT + 14]];
      add(solid(block, 24, m.solid));
      for (const [amount, material] of [[0.72, m.neon], [0.68, m.dark], [0.42, m.accent], [0.36, m.dark]]) add(solid(inside(block, amount), 0.5, material, { base: 24 + (0.72 - amount) * 3, bevel: 0 }));
    }
    for (const deflector of DEFLECTORS) {
      add(solid(deflector, 22, m.solid));
      add(solid(inside(deflector, 0.5), 1.4, m.accent, { base: 22, bevel: 0 }));
      wall(deflector, 26);
      post(...deflector[1], 5);
    }
    for (const points of level.walls ?? []) {
      const closed = points.length > 3 && points[0].every((v, i) => v === points.at(-1)[i]);
      if (closed && level.prop === "jungle") {
        // The temple: steps of stone with a jewel on the top.
        const stone = new THREE.MeshStandardMaterial({ color: "#c9a765", roughness: 0.85 });
        [1, 0.74, 0.5, 0.28].forEach((scale, i) => add(solid(inside(points.slice(0, -1), scale), 13, stone, { base: i * 12 })));
        const jewel = add(new THREE.Mesh(new THREE.OctahedronGeometry(9), m.neon));
        jewel.position.copy(at(203, 178, 62));
        jewel.userData.turn = 1.2;
      } else {
        wall(points);
        for (const point of closed ? points.slice(0, -1) : [points[0], points.at(-1)]) post(...point, 4.4);
      }
    }

    // The sling shots with a lightning on the top.
    const slings = SLINGS.map((points) => {
      const lit = new THREE.MeshStandardMaterial({ color: colours.solid, emissive: colours.neon, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.2 });
      add(solid(inside(points, 0.94), 20, lit, { base: 3 }));
      add(solid(inside(points, 0.55), 1.5, m.accent, { base: 23, bevel: 0 }));
      for (const point of points) post(...point, 5);
      const [a, , c] = points;
      const band = add(tube([at(...a, 13), at((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 13), at(...c, 13)], 3, m.white, 12));
      return { lit, band, power: 0 };
    });

    const bumpers = game.bumpers.map((b, i) => {
      const group = new THREE.Group();
      group.position.copy(at(b.x, b.y));
      const part = (geometry, material, y) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.y = y;
        mesh.castShadow = true;
        group.add(mesh);
        return mesh;
      };
      part(new THREE.CylinderGeometry(b.r * 0.62, b.r * 0.7, 26, 28), m.white, 13);
      part(new THREE.CylinderGeometry(b.r * 0.98, b.r * 0.66, 9, 36, 1, true), new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.4, side: THREE.DoubleSide }), 23);
      const ring = part(new THREE.TorusGeometry(b.r * 0.97, 2.4, 10, 40), m.metal, 29);
      ring.rotation.x = Math.PI / 2;
      const colour = i % 2 ? colours.neon : colours.bumper;
      const lamp = new THREE.MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.7, roughness: 0.12, metalness: 0 });
      const cap = part(new THREE.SphereGeometry(b.r * 0.84, 32, 12, 0, TAU, 0, Math.PI / 2), lamp, 29);
      cap.scale.y = 0.62;
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color: colour, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.position.y = 40;
      halo.scale.setScalar(b.r * 4);
      group.add(halo);
      add(group);
      return { group, ring, lamp, cap, halo, colour, power: 0 };
    });

    const plates = (items, colour) => items.map((item) => {
      const lit = new THREE.MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.1, roughness: 0.35 });
      const mesh = add(solid(pill(item.a, item.b, 3.4), 24, lit, { bevel: 0.8 }));
      return { mesh, lit, down: 0 };
    });
    const targets = plates(game.targets, colours.accent);
    const drops = plates(game.drops, level.prop === "jungle" ? "#e2b866" : colours.accent);

    const gold = new THREE.MeshStandardMaterial({ color: "#ffcf3a", metalness: 0.85, roughness: 0.22, emissive: "#a35c00", emissiveIntensity: 0.6 });
    const starGeometry = new THREE.ExtrudeGeometry(starShape(13), { depth: 3, bevelSize: 1.2, bevelThickness: 1.2, bevelSegments: 2 });
    const coins = game.coins.map((c) => {
      const mesh = add(new THREE.Mesh(starGeometry, gold));
      mesh.position.copy(at(c.x, c.y, 18));
      mesh.castShadow = true;
      return mesh;
    });

    const spinners = game.spinners.map((s) => {
      const width = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
      const pivot = new THREE.Group();
      pivot.position.copy(at((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2, 22));
      const plate = new THREE.Mesh(new THREE.BoxGeometry(width - 8, 26, 2), new THREE.MeshStandardMaterial({ map: canvasTexture(128, 96, (c) => {
        for (let i = -2; i < 8; i++) {
          c.fillStyle = i % 2 ? colours.accent : "#14162c";
          c.beginPath();
          [[i * 24, 0], [i * 24 + 24, 0], [i * 24 - 16, 96], [i * 24 - 40, 96]].forEach((q, n) => c[n ? "lineTo" : "moveTo"](...q));
          c.fill();
        }
      }), metalness: 0.4, roughness: 0.3 }));
      plate.castShadow = true;
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, width, 8), m.metal);
      axle.rotation.z = Math.PI / 2;
      pivot.add(plate, axle);
      add(pivot);
      return plate;
    });

    const holes = game.holes.map((hole) => {
      const swirl = add(new THREE.Mesh(new THREE.CircleGeometry(24, 40), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTexture(256, 256, (c) => {
        c.translate(128, 128);
        for (let i = 0; i < 6; i++) {
          c.rotate(TAU / 6);
          c.strokeStyle = i % 2 ? colours.neon : colours.accent;
          c.lineWidth = 13;
          c.beginPath();
          for (let t = 0; t < 1; t += 0.05) c.lineTo(Math.cos(t * 3.4) * t * 124, Math.sin(t * 3.4) * t * 124);
          c.stroke();
        }
        const g = c.createRadialGradient(0, 0, 40, 0, 0, 128);
        g.addColorStop(0, "#000");
        g.addColorStop(0.45, "rgba(0,0,0,0.25)");
        g.addColorStop(1, "transparent");
        c.fillStyle = g;
        c.beginPath();
        c.arc(0, 0, 128, 0, TAU);
        c.fill();
      }) })));
      swirl.rotation.x = -Math.PI / 2;
      swirl.position.copy(at(hole.x, hole.y, 0.8));
      const rim = add(new THREE.Mesh(new THREE.TorusGeometry(24, 2, 8, 48), m.neon));
      rim.rotation.x = Math.PI / 2;
      rim.position.copy(at(hole.x, hole.y, 1));
      return swirl;
    });

    const ramps = game.ramps.map((ramp) => add(buildRampMesh(ramp, m, colours)));
    const robot = game.boss ? add(buildRobot(game.boss, m, colours)) : null;
    const prop = add(buildProp(level, m));

    const flippers = game.flippers.map((f) => {
      const group = new THREE.Group();
      group.position.copy(at(f.x, f.y));
      const tip = [WIDTH / 2 + FLIPPER.length, HEIGHT / 2];
      const pivot = [WIDTH / 2, HEIGHT / 2];
      group.add(solid(pill(pivot, tip, FLIPPER.base - 2, FLIPPER.tip - 2), 20, m.white, { base: 4 }));
      group.add(solid(pill(pivot, tip, FLIPPER.base, FLIPPER.tip), 9, m.rubber, { base: 8, bevel: 0.8 }));
      group.add(solid(pill(pivot, tip, 3.6, 2), 1.2, m.accent, { base: 24, bevel: 0 }));
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 4, 20), m.metal);
      bolt.position.y = 26;
      group.add(bolt);
      add(group);
      return group;
    });

    add(solid([[-1, 868], [441, 868], [441, 880], [-1, 880]], 34, m.dark, { bevel: 2 }));
    // The plate in front of the flippers hides a ball that is lost.
    add(solid([[112, 822], [295, 822], [318, 874], [89, 874]], 8, m.dark, { base: 24, bevel: 2 }));
    const label = add(new THREE.Mesh(new THREE.PlaneGeometry(168, 36), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTexture(1024, 220, (c) => {
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "italic 700 118px 'Chakra Petch', sans-serif";
      c.fillStyle = colours.line;
      c.fillText("ORBIT PINBALL", 512, 112);
    }) })));
    label.rotation.x = -Math.PI / 2;
    label.position.copy(at(203.5, 850, 33));

    const plunger = add(new THREE.Group());
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 60, 12), m.metal);
    rod.rotation.x = Math.PI / 2;
    rod.position.z = 34;
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 7, 20), m.rubber);
    knob.rotation.x = Math.PI / 2;
    plunger.add(rod, knob);
    for (let i = 0; i < 6; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(7, 1.2, 6, 20), m.metal);
      coil.position.z = 8 + i * 8;
      plunger.add(coil);
    }

    // Lamps in the floor: all of them are one mesh, and each frame gives them their colours.
    const lamps = [];
    const lamp = (kind, x, y, colour, more = {}) => lamps.push({ kind, x, y, r: 5, colour: new THREE.Color(colour), level: 0, ...more });
    for (let i = 0; i < RING.lamps; i++) {
      const a = (i / RING.lamps) * TAU - Math.PI / 2;
      lamp("ring", RING.x + Math.cos(a) * RING.r, RING.y + Math.sin(a) * RING.r, i % 5 ? colours.neon : colours.accent, { n: i });
    }
    for (let i = 0; i <= 18; i++) {
      const a = Math.PI + (i / 18) * Math.PI;
      lamp("chase", DOME.x + Math.cos(a) * 184, DOME.y + Math.sin(a) * 184, i % 3 ? colours.accent : colours.neon, { n: i, r: 4 });
    }
    for (const [i, x] of [27, mirror(27)].entries()) lamp("kick", x, 700, "#ff4a3d", { n: i, r: 7 });
    for (const x of [61, mirror(61)]) for (let i = 0; i < 3; i++) lamp("lane", x, 616 + i * 22, colours.neon, { n: i, r: 4 });
    for (let i = 0; i < 5; i++) for (const side of [-1, 1]) lamp("lane", 203.5 + side * (18 + i * 15), 790 - i * 34, i % 2 ? colours.accent : colours.neon, { n: i, r: 4 });
    game.ramps.forEach((ramp) => {
      for (let i = 1; i <= 4; i++) lamp("ramp", ramp.mouth[0] - ramp.dir[0] * i * 17, ramp.mouth[1] - ramp.dir[1] * i * 17, colours.accent, { n: 4 - i, r: 7 - i * 0.7 });
    });
    const around = (kind, x, y, r, count, colour) => {
      for (let i = 0; i < count; i++) lamp(kind, x + Math.cos((i / count) * TAU) * r, y + Math.sin((i / count) * TAU) * r, colour, { n: i, r: 3.6 });
    };
    game.bumpers.forEach((b, i) => around("bumper", b.x, b.y, b.r + 9, 10, i % 2 ? colours.neon : colours.bumper));
    game.holes.forEach((h) => {
      for (let i = 1; i <= 4; i++) lamp("hole", h.x, h.y + 44 + i * 19, colours.accent, { n: 4 - i, r: 7 - i * 0.6 });
    });
    game.coins.forEach((c) => around("coin", c.x, c.y, 17, 6, "#ffcf3a"));
    for (const [kind, items] of [["target", game.targets], ["drop", game.drops]]) items.forEach((t, i) => {
      const mid = [(t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2];
      const upright = Math.abs(t.a[1] - t.b[1]) > Math.abs(t.a[0] - t.b[0]);
      lamp(kind, mid[0] + (upright ? (mid[0] < 200 ? 18 : -18) : 0), mid[1] + (upright ? 0 : 19), colours.accent, { n: 0, item: i, r: 6 });
    });
    game.spinners.forEach((s) => {
      for (let i = 1; i <= 3; i++) lamp("spin", (s.a[0] + s.b[0]) / 2, s.a[1] + 26 + i * 20, colours.accent, { n: 3 - i, r: 6 });
    });
    if (game.boss) for (let i = 0; i < 9; i++) lamp("boss", 203 + (i - 4) * 27, 246 + Math.abs(i - 4) * -4, colours.neon, { n: i, r: 6 });

    const instanced = (geometry, material) => {
      geometry.rotateX(-Math.PI / 2);
      const mesh = add(new THREE.InstancedMesh(geometry, material, lamps.length));
      mesh.frustumCulled = false;
      return mesh;
    };
    const discs = instanced(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ toneMapped: false }));
    const halos = instanced(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: glowTexture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    const matrix = new THREE.Matrix4();
    lamps.forEach((l, i) => {
      const v = at(l.x, l.y);
      matrix.makeScale(l.r, 1, l.r).setPosition(v.x, 0.5, v.z);
      discs.setMatrixAt(i, matrix);
      halos.setMatrixAt(i, matrix.setPosition(v.x, 1.4, v.z));
    });

    scene.add(root);
    for (const row of trails) for (const sprite of row) sprite.material.color.set(colours.neon);
    world = { level, root, environment, floating, slings, bumpers, targets, drops, coins, spinners, holes, ramps, robot, prop, flippers, plunger, lamps, discs, halos, colours, winTime: 0 };
    renderer.compile(scene, camera);
  }

  // The camera. It finds the angle and the distance that show the whole table as large as possible.
  const size = { w: 1, h: 1 };
  let fit = { e: 0.9, d: 1500, ox: 0, oy: 0 };
  let shown = null;
  const corners = [];
  for (const x of [-228, 228]) for (const [z, y] of [[-440, 0], [-440, 34], [445, 0], [445, 36], [0, 36]]) corners.push(new THREE.Vector3(x, y, z));
  const probe = new THREE.PerspectiveCamera(30, 1, 50, 6000);
  const place = (cam, e, d, yaw = 0) => {
    cam.position.set(Math.sin(yaw) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(yaw) * Math.cos(e) * d);
    cam.lookAt(0, 0, 0);
  };
  function bounds(e, d) {
    place(probe, e, d);
    probe.updateMatrixWorld();
    const box = { l: 9, r: -9, t: -9, b: 9 };
    for (const corner of corners) {
      const v = corner.clone().project(probe);
      box.l = Math.min(box.l, v.x);
      box.r = Math.max(box.r, v.x);
      box.b = Math.min(box.b, v.y);
      box.t = Math.max(box.t, v.y);
    }
    return { w: ((box.r - box.l) / 2) * size.w, h: ((box.t - box.b) / 2) * size.h, x: (((box.r + box.l) / 2 + 1) / 2) * size.w, y: ((1 - (box.t + box.b) / 2) / 2) * size.h };
  }
  // A change of the size clears the canvas, so it always waits for the next frame. If not, the picture blinks.
  let waiting = null;
  /** Fits the table into the part of the canvas inside the insets, in CSS pixels. */
  function resize(insets = {}) {
    waiting = insets;
  }
  function resizeNow({ top = 0, right = 0, bottom = 0, left = 0 }) {
    size.w = canvas.clientWidth || 1;
    size.h = canvas.clientHeight || 1;
    renderer.setPixelRatio(quality.ratio);
    renderer.setSize(size.w, size.h, false);
    camera.aspect = probe.aspect = size.w / size.h;
    probe.updateProjectionMatrix();
    const [w, h] = [Math.max(60, size.w - left - right), Math.max(60, size.h - top - bottom)];
    let best = null;
    for (let degrees = 44; degrees <= 66; degrees += 2) {
      const e = (degrees * Math.PI) / 180;
      let [near, distant] = [700, 5500];
      for (let i = 0; i < 18; i++) {
        const d = (near + distant) / 2;
        const box = bounds(e, d);
        if (box.w > w || box.h > h) near = d;
        else distant = d;
      }
      const box = bounds(e, distant);
      const score = box.w * box.h * (1 - (degrees - 44) * 0.004);
      if (!best || score > best.score) best = { score, e, d: distant, ox: box.x - left - w / 2, oy: box.y - top - h / 2 };
    }
    fit = best;
    if (!shown || calm()) shown = { ...fit, yaw: 0, lean: 0 };
  }

  // A slow device gets fewer pixels, and at the end no shadows, so that the ball always moves smoothly.
  const quality = { ratio: Math.min(2, window.devicePixelRatio || 1), sum: 0, frames: 0 };
  function watchSpeed(seconds) {
    quality.sum += seconds;
    if (++quality.frames < 90) return;
    const average = quality.sum / quality.frames;
    quality.sum = quality.frames = 0;
    if (average < 1 / 47) return;
    if (quality.ratio > 1) {
      quality.ratio = Math.max(1, quality.ratio - 0.35);
      renderer.setPixelRatio(quality.ratio);
      renderer.setSize(size.w, size.h, false);
    } else if (renderer.shadowMap.enabled) {
      renderer.shadowMap.enabled = false;
      sun.castShadow = false;
      scene.traverse((o) => o.material && [o.material].flat().forEach((material) => (material.needsUpdate = true)));
    }
  }

  const light = (x, y, colour, power) => {
    flash.position.copy(at(x, y, 60));
    flash.color.set(colour);
    flashLeft = power;
  };

  /** Shows something that happened in the game. */
  function react(event) {
    if (!world) return;
    const { colours } = world;
    const hit = (item) => (item.power = 1);
    switch (event.type) {
      case "bumper":
        hit(world.bumpers[event.index]);
        burst(event.x, event.y, 34, world.bumpers[event.index].colour, 12);
        light(event.x, event.y, world.bumpers[event.index].colour, 1);
        shake = Math.max(shake, 2.2);
        break;
      case "sling":
        hit(world.slings[event.index]);
        burst(event.x, event.y, 14, colours.neon, 6);
        break;
      case "coin":
        burst(event.x, event.y, 18, "#ffcf3a", 16, 120);
        break;
      case "target":
      case "drop":
        burst(event.x, event.y, 16, colours.accent, 14);
        light(event.x, event.y, colours.accent, 0.8);
        break;
      case "ramp-in":
        burst(event.x, event.y, 10, colours.ramp, 10);
        break;
      case "ramp":
        burst(event.x, event.y, event.z, colours.ramp, 26);
        light(event.x, event.y, colours.ramp, 1);
        break;
      case "hole":
      case "eject":
        burst(event.x, event.y, 8, colours.neon, 30, 200);
        light(event.x, event.y, colours.neon, 1.4);
        shake = 3;
        break;
      case "boss":
        burst(event.x, event.y, 50, "#ffcf3a", 34, 240);
        light(event.x, event.y, "#ffffff", 2);
        shake = 6;
        break;
      case "shield":
        burst(event.x, event.y, 40, colours.accent, 18, 200);
        shake = 2;
        break;
      case "kick":
        burst(event.x, event.y, 8, "#ff4a3d", 22, 220);
        light(event.x, event.y, "#ff4a3d", 1.2);
        break;
      case "goal":
      case "won":
        for (let i = 0; i < 6; i++) burst(70 + Math.random() * 270, 120 + Math.random() * 380, 30, [colours.neon, colours.accent, "#ffffff"][i % 3], 26, 260);
        light(203, 300, colours.accent, 2.4);
        break;
    }
  }

  const colour = new THREE.Color();
  function paintLamps(game, state) {
    const goal = currentGoal(game);
    const blink = calm() ? 1 : 0.35 + 0.65 * (Math.sin(clock * 7) > 0 ? 1 : 0.15);
    const step = Math.floor(clock * 9);
    const share = goal ? game.done / goal.count : 1;
    world.lamps.forEach((l, i) => {
      let on = 0.12;
      const wanted = goal?.type === l.kind;
      if (state === "menu") on = (step + l.n + (l.kind === "ring" ? 0 : i)) % 7 < 2 ? 1 : 0.15;
      else if (l.kind === "ring") on = (l.n + 1) / RING.lamps <= share + 0.001 ? 1 : l.n / RING.lamps <= share ? blink * 0.6 : 0.12;
      else if (l.kind === "chase") on = (step + l.n) % 6 < 2 ? 0.95 : 0.12;
      else if (l.kind === "lane") on = (step + l.n) % 5 === 0 ? 0.9 : 0.16;
      else if (l.kind === "kick") on = game.kicks[l.n] ? 1 : 0.06;
      else if (l.kind === "bumper") on = wanted ? ((step + l.n) % 5 < 2 ? 1 : 0.25) : 0.22;
      else if (l.kind === "boss") on = l.n / 9 < 1 - game.boss.hits / game.boss.life ? 1 : 0.06;
      else if (l.kind === "target" || l.kind === "drop") on = (l.kind === "target" ? game.targets : game.drops)[l.item].on ? 1 : wanted ? blink : 0.15;
      else if (wanted) on = (step - l.n + 40) % 5 === 0 || l.kind === "coin" ? blink : 0.3;
      l.level += (on - l.level) * 0.35;
      world.discs.setColorAt(i, colour.copy(l.colour).multiplyScalar(0.18 + l.level * 1.1));
      world.halos.setColorAt(i, colour.copy(l.colour).multiplyScalar(Math.max(0, l.level - 0.2) * 0.75));
    });
    world.discs.instanceColor.needsUpdate = world.halos.instanceColor.needsUpdate = true;
  }

  /** Draws one frame. The state is menu, play, pause or end. The charge goes from 0 to 1. */
  function draw(game, seconds, { state = "play", charge = 0 } = {}) {
    if (!world) return;
    if (seconds < 0.2) watchSpeed(seconds);
    if (waiting) resizeNow(waiting);
    waiting = null;
    clock += seconds;
    const fade = Math.exp(-seconds * 9);
    const still = calm();

    game.balls.forEach((b, i) => {
      const mesh = balls[i];
      if (!mesh) return;
      mesh.visible = b.y < HEIGHT + 20;
      const pulled = b.inLane && game.phase === "ready" ? charge * 30 : 0;
      mesh.position.copy(at(b.x, b.y + pulled, BALL + b.z + (b.rail ? 1.5 : 0)));
      const fast = Math.hypot(b.vx, b.vy) > 420 && !still;
      const row = trails[i];
      const last = row.pop();
      row.unshift(last);
      last.position.copy(mesh.position);
      last.userData.life = fast && mesh.visible ? 1 : 0;
    });
    for (let i = game.balls.length; i < balls.length; i++) balls[i].visible = false;
    for (const row of trails) row.forEach((sprite) => {
      const life = (sprite.userData.life = Math.max(0, (sprite.userData.life ?? 0) - seconds * 4.5));
      sprite.visible = life > 0;
      sprite.material.opacity = life * 0.3;
      sprite.scale.setScalar(8 + life * 20);
    });

    game.flippers.forEach((f, i) => (world.flippers[i].rotation.y = f.side > 0 ? -f.angle : Math.PI + f.angle));
    world.plunger.position.copy(at(LANE.x, LANE.rest + BALL + 4 + charge * 30, 11));
    world.bumpers.forEach((b) => {
      b.power *= fade;
      b.ring.position.y = 29 - b.power * 9;
      b.lamp.emissiveIntensity = 0.55 + b.power * 2.6;
      b.halo.material.opacity = 0.22 + b.power * 0.75;
      b.cap.scale.set(1 + b.power * 0.12, 0.62 - b.power * 0.12, 1 + b.power * 0.12);
    });
    world.slings.forEach((s) => {
      s.power *= fade;
      s.lit.emissiveIntensity = 0.3 + s.power * 2.4;
      s.band.scale.setScalar(1 + s.power * 0.012);
    });
    world.targets.forEach((t, i) => (t.lit.emissiveIntensity = game.targets[i].on ? 1.5 : 0.12));
    world.drops.forEach((d, i) => {
      d.down += ((game.drops[i].on ? 1 : 0) - d.down) * (1 - Math.exp(-seconds * 16));
      d.mesh.position.y = -23 * d.down;
      d.lit.emissiveIntensity = 0.25;
    });
    world.coins.forEach((mesh, i) => {
      const goal = game.coins[i].on ? 0.001 : 1;
      mesh.scale.setScalar(mesh.scale.x + (goal - mesh.scale.x) * (1 - Math.exp(-seconds * 12)));
      mesh.rotation.y = still ? 0.4 : clock * 2.2 + i;
    });
    world.spinners.forEach((plate, i) => (plate.rotation.x = game.spinners[i].angle));
    world.holes.forEach((swirl) => (swirl.rotation.z = still ? 0 : clock * 2.4));
    world.ramps.forEach((r) => (r.userData.arrows.offset.y = still ? 0 : -clock * 0.7));
    world.floating.forEach((planet, i) => (planet.rotation.y = clock * 0.05 * (i + 1)));
    for (const o of world.prop.userData.spin) o.rotation[o.userData.turn ? "z" : "y"] = still ? 0 : clock * 0.5 * (o.userData.turn ?? 1);
    if (world.prop.userData.embers && !still && Math.random() < seconds * 14) {
      const [x, y] = world.prop.userData.embers[Math.random() < 0.5 ? 0 : 1];
      burst(x + WIDTH / 2, HEIGHT / 2 - 388, y, "#ff7a1f", 1, 90);
    }
    if (world.robot) {
      const { boss } = game;
      const { shield, eye } = world.robot.userData;
      const dead = boss.hits >= boss.life;
      const hurt = boss.pause * 4;
      world.robot.position.copy(at(boss.x + (still ? 0 : Math.sin(clock * 90) * hurt * 3), boss.y));
      world.robot.rotation.set(dead ? Math.min(1.1, (world.winTime += seconds) * 1.6) : 0, still ? 0 : Math.sin(clock * 1.3) * 0.16, 0);
      shield.visible = boss.shield && !dead;
      shield.rotation.y = clock * 0.5;
      eye.color.set(dead ? "#333344" : hurt > 0 ? "#ffffff" : world.colours.neon);
    }
    if (game.phase === "won" && world.prop.userData.rocket) {
      world.winTime += seconds;
      const { rocket } = world.prop.userData;
      rocket.position.y = 260 * world.winTime ** 2;
      if (rocket.position.y < 1500 && !still) burst(rocket.position.x + WIDTH / 2, rocket.position.z + HEIGHT / 2, rocket.position.y, world.colours.accent, 4, 80);
    }
    paintLamps(game, state);

    for (let i = 0; i < SPARKS; i++) {
      if (sparks.life[i] <= 0) continue;
      sparks.life[i] -= seconds;
      sparks.speed[i * 3 + 1] -= 420 * seconds;
      for (let k = 0; k < 3; k++) sparks.position[i * 3 + k] += sparks.speed[i * 3 + k] * seconds;
      const power = Math.max(0, sparks.life[i]) * 1.5;
      sparks.colour.set([sparks.base[i].r * power, sparks.base[i].g * power, sparks.base[i].b * power], i * 3);
      if (sparks.life[i] <= 0) sparks.position[i * 3 + 1] = -9999;
    }
    sparkGeometry.attributes.position.needsUpdate = sparkGeometry.attributes.color.needsUpdate = true;

    flashLeft *= Math.exp(-seconds * 7);
    flash.intensity = flashLeft * 5200;

    // The camera turns slowly in the menu, and in the game it leans a little to the ball.
    const goalYaw = still ? 0 : state === "menu" ? Math.sin(clock * 0.35) * 0.2 : state === "end" ? Math.sin(clock * 0.4) * 0.12 : 0;
    const lead = game.balls[0];
    const goalLean = still || state !== "play" || !lead ? 0 : (lead.x - 210) * 0.035;
    const ease = 1 - Math.exp(-seconds * 4);
    for (const [key, goal] of [["e", fit.e], ["d", fit.d], ["ox", fit.ox], ["oy", fit.oy], ["yaw", goalYaw], ["lean", goalLean]]) shown[key] += (goal - shown[key]) * ease;
    place(camera, shown.e, shown.d, shown.yaw);
    camera.position.x += shown.lean;
    camera.lookAt(shown.lean * 0.3, 0, 0);
    shake = still ? 0 : shake * Math.exp(-seconds * 11);
    camera.setViewOffset(size.w, size.h, shown.ox + (Math.random() - 0.5) * shake, shown.oy + (Math.random() - 0.5) * shake, size.w, size.h);
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
  }

  /** Where a point of the table is on the canvas, in CSS pixels. */
  function project(x, y, z = 0) {
    const v = at(x, y, z).project(camera);
    return [((v.x + 1) / 2) * size.w, ((1 - v.y) / 2) * size.h];
  }

  return { setLevel, resize, draw, react, project, quality };
}
