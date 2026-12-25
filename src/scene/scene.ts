// 3D layer of the home page: one set of objects, five poses. This file only draws.
// The rules of the abacus, the memory game, the scroll and the poses are in their own modules.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { readNumber, START, tapBead, type Digits } from './abacus';
import { createDeck, flip, settleMiss } from './memory';
import { blend, fadeAt, progressAt } from './progress';
import { beadPose, cardPosition, COL, RIG, TILT, type Pose } from './poses';

export type SceneApi = {
  /** Jumps to pose p, draws one still frame and stops the loop (for tests). */
  snap(p: number): void;
  release(): void;
  dispose(): void;
  readonly state: { p: number; fade: number; number: string; cards: boolean[] };
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export async function initScene({ canvas, stops, reduced, onNumber, onFade }: {
  canvas: HTMLCanvasElement;
  stops: HTMLElement[];
  reduced: boolean;
  onNumber(n: string): void;
  onFade(v: number): void;
}): Promise<SceneApi> {
  const listeners = new AbortController();
  const listen = { signal: listeners.signal };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.NeutralToneMapping; // keeps the bead colours saturated

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.set(4, 8, 9);
  scene.add(key);

  const FOV = 32;
  const CAM = new THREE.Vector3(0, 2.6, 13.8);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.copy(CAM);
  camera.lookAt(0, 0, 0);

  const rig = new THREE.Group(); // everything that moves together
  scene.add(rig);

  // ---------- Abacus frame ----------
  const frame = new THREE.Group();
  frame.position.y = 0.1;
  rig.add(frame);
  const wood = new THREE.MeshStandardMaterial({ color: COL.wood, roughness: 0.55 });
  const inkMat = new THREE.MeshStandardMaterial({ color: COL.ink, roughness: 0.5 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9d2de, roughness: 0.25, metalness: 1 });
  const bar = (w: number, h: number, d: number, x: number, y: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, 0);
    frame.add(m);
  };
  bar(5.9, 0.3, 0.55, 0, 2.2, wood);
  bar(5.9, 0.3, 0.55, 0, -2.4, wood);
  bar(0.3, 4.9, 0.55, -2.8, -0.1, wood);
  bar(0.3, 4.9, 0.55, 2.8, -0.1, wood);
  bar(5.3, 0.14, 0.42, 0, 0.9, inkMat);
  for (let r = 0; r < 5; r++) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.5, 12), steel);
    rod.position.set(r - 2, -0.1, 0);
    frame.add(rod);
  }

  // ---------- Beads ----------
  const profile = [[0.13, -0.2], [0.3, -0.16], [0.42, -0.03], [0.42, 0.03], [0.3, 0.16], [0.13, 0.2], [0.13, -0.2]]
    .map((p) => new THREE.Vector2(p[0], p[1]));
  const beadGeo = new THREE.LatheGeometry(profile, 40);
  const beads = Array.from({ length: 25 }, (_, i) => {
    const mesh = new THREE.Mesh(beadGeo, new THREE.MeshPhysicalMaterial({ color: COL.cobalt, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.2 }));
    mesh.userData.bead = i;
    rig.add(mesh);
    return { mesh, rate: 5 + (i % 7) * 0.55, col: new THREE.Color(COL.cobalt) };
  });
  let digits: Digits = [...START];

  // ---------- Sum: plus sign and the line of a column addition ----------
  const ops = new THREE.Group();
  rig.add(ops);
  const plusH = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.15, 0.15), inkMat);
  const plusV = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.62, 0.15), inkMat);
  plusH.position.set(-0.5, 1.05, 0);
  plusV.position.copy(plusH.position);
  const line = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.1, 0.1), inkMat);
  line.position.set(0, -0.5, 0);
  ops.add(plusH, plusV, line);

  // ---------- Memory cards ----------
  const cardsGroup = new THREE.Group();
  rig.add(cardsGroup);
  const CW = 1.2, CH = 1.6, CR = 0.14;
  const shape = new THREE.Shape();
  shape.moveTo(-CW / 2 + CR, -CH / 2);
  shape.lineTo(CW / 2 - CR, -CH / 2); shape.quadraticCurveTo(CW / 2, -CH / 2, CW / 2, -CH / 2 + CR);
  shape.lineTo(CW / 2, CH / 2 - CR); shape.quadraticCurveTo(CW / 2, CH / 2, CW / 2 - CR, CH / 2);
  shape.lineTo(-CW / 2 + CR, CH / 2); shape.quadraticCurveTo(-CW / 2, CH / 2, -CW / 2, CH / 2 - CR);
  shape.lineTo(-CW / 2, -CH / 2 + CR); shape.quadraticCurveTo(-CW / 2, -CH / 2, -CW / 2 + CR, -CH / 2);
  const cardGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 8 });
  cardGeo.translate(0, 0, -0.025);
  const cardMat = new THREE.MeshStandardMaterial({ color: COL.white, roughness: 0.6 });
  const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
  type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
  const tex = (draw: Draw) => {
    const c = document.createElement('canvas');
    c.width = 216;
    c.height = 296;
    draw(c.getContext('2d')!, c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const backTex = tex((g, w, h) => {
    g.fillStyle = hex(COL.cobalt); g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.28)';
    for (let y = 22; y < h; y += 36) for (let x = 18 + ((y / 36) % 2 ? 18 : 0); x < w; x += 36) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  });
  const SYMBOLS: [number, Draw][] = [
    [COL.coral, (g, w, h) => { g.beginPath(); g.arc(w / 2, h / 2, 62, 0, 7); g.fill(); }],
    [COL.mint, (g, w, h) => { g.beginPath(); g.moveTo(w / 2, h / 2 - 72); g.lineTo(w / 2 + 70, h / 2 + 56); g.lineTo(w / 2 - 70, h / 2 + 56); g.closePath(); g.fill(); }],
    [COL.sun, (g, w, h) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 32 : 76; g.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } g.closePath(); g.fill(); }],
    [COL.ink, (g, w, h) => { g.fillRect(w / 2 - 58, h / 2 - 58, 116, 116); }],
  ];
  const faceTex = SYMBOLS.map(([colour, draw]) => tex((g, w, h) => { g.fillStyle = '#F4F7FB'; g.fillRect(0, 0, w, h); g.fillStyle = hex(colour); draw(g, w, h); }));
  const faceGeo = new THREE.PlaneGeometry(CW - 0.16, CH - 0.16);
  const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.5 });
  let deck = createDeck();
  let picked: number[] = [];
  let cardTimer: ReturnType<typeof setTimeout> | undefined;
  const cards = deck.map((card, i) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(cardGeo, cardMat);
    const back = new THREE.Mesh(faceGeo, backMat);
    back.position.z = 0.042;
    const face = new THREE.Mesh(faceGeo, new THREE.MeshStandardMaterial({ map: faceTex[card.sym], roughness: 0.5 }));
    face.position.z = -0.042;
    face.rotation.y = Math.PI;
    g.add(body, back, face);
    const at = cardPosition(i);
    g.position.set(at.x, at.y, 0);
    body.userData.card = back.userData.card = face.userData.card = i;
    cardsGroup.add(g);
    return { g, turn: 0 };
  });
  const flipCard = (i: number) => {
    const next = flip(deck, picked, i);
    ({ deck, picked } = next);
    if (next.result === 'miss') cardTimer = setTimeout(() => { ({ deck, picked } = settleMiss(deck, picked)); wake(); }, 900);
    if (next.result === 'complete') cardTimer = setTimeout(() => { deck = createDeck(); wake(); }, 1600);
  };

  // ---------- Pinball ----------
  const pin = new THREE.Group();
  pin.rotation.x = TILT;
  rig.add(pin);
  const ringMat = new THREE.MeshStandardMaterial({ color: COL.ink, roughness: 0.4 });
  for (const R of [2.75, 1.55]) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(R, 0.035, 10, 96), ringMat);
    t.rotation.x = Math.PI / 2;
    pin.add(t);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.4, 40), new THREE.MeshPhysicalMaterial({ color: COL.coral, roughness: 0.3, clearcoat: 1 }));
  hub.position.y = 0.2;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 40), new THREE.MeshStandardMaterial({ color: COL.white, roughness: 0.4 }));
  cap.position.y = 0.43;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.34, 40, 28), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.08 }));
  const flipMat = new THREE.MeshPhysicalMaterial({ color: COL.cobalt, roughness: 0.3, clearcoat: 1 });
  const flipGeo = new THREE.CapsuleGeometry(0.16, 0.9, 6, 16);
  flipGeo.rotateZ(Math.PI / 2);
  flipGeo.translate(0.45, 0, 0); // pivot at one end
  const flipL = new THREE.Mesh(flipGeo, flipMat);
  const flipR = new THREE.Mesh(flipGeo, flipMat);
  flipL.position.set(-1.25, 0.16, 3.25);
  flipR.position.set(1.25, 0.16, 3.25);
  pin.add(hub, cap, ball, flipL, flipR);
  let ballAngle = 0.6, ballSpeed = 0.9, flap = 0;

  // ---------- Soft shadow under the object ----------
  const shadowTex = tex((g, w, h) => {
    const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    grd.addColorStop(0, 'rgba(22,35,59,.34)');
    grd.addColorStop(1, 'rgba(22,35,59,0)');
    g.setTransform(1, 0, 0, h / w, 0, 0);
    g.fillStyle = grd;
    g.fillRect(0, 0, w, w);
  });
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 3.6), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -3.05;
  rig.add(shadow);

  // ---------- Layout and scroll ----------
  let baseX = 0, baseY = 0, baseS = 1, centres: number[] = [], lastBottom = 1;
  const dist = CAM.length();
  const layout = () => {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const visH = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * dist;
    const visW = visH * camera.aspect;
    if (w >= 860) { baseX = visW * 0.215; baseY = 0; baseS = Math.min(0.9, (visW * 0.5) / 7.6); }
    else { baseX = 0; baseY = visH * 0.235; baseS = Math.min(0.72, (visW * 0.92) / 7.6, (visH * 0.4) / 5.6); }
    centres = stops.map((el) => { const r = el.getBoundingClientRect(); return r.top + window.scrollY + r.height / 2; });
    lastBottom = stops[stops.length - 1].getBoundingClientRect().bottom + window.scrollY;
    wake();
  };
  let forced: number | null = null;
  const progress = () => forced ?? progressAt(centres, window.scrollY + window.innerHeight / 2);
  const fade = () => (forced !== null ? 1 : fadeAt(lastBottom, window.scrollY + window.innerHeight, window.innerHeight));

  // ---------- Pointer ----------
  const ptr = { x: 0, y: 0 };
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const hit = (cx: number, cy: number, list: THREE.Object3D[]) => {
    ndc.set((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(list, true)[0];
  };
  const beadMeshes = beads.map((b) => b.mesh);
  const overControl = (e: Event) => e.target instanceof Element && e.target.closest('a,button,summary,details,table,nav');
  type Target = { bead: number } | { card: number } | { table: true };
  const targetAt = (cx: number, cy: number): Target | null => {
    const p = cur.p;
    if (p < 1.5) { const h = hit(cx, cy, beadMeshes); return h ? { bead: h.object.userData.bead } : null; }
    if (p > 2.5 && p < 3.5) { const h = hit(cx, cy, cardsGroup.children); return h ? { card: h.object.userData.card } : null; }
    if (p >= 3.5) return hit(cx, cy, pin.children) ? { table: true } : null;
    return null;
  };
  window.addEventListener('click', (e) => {
    if (overControl(e) || cur.fade < 0.5) return;
    const side = window.innerWidth >= 860 ? window.innerWidth * 0.45 : 0;
    const t = targetAt(e.clientX, e.clientY) ?? (cur.p >= 3.5 && e.clientX > side ? { table: true as const } : null);
    if (!t) return;
    if ('bead' in t) { digits = tapBead(digits, t.bead); onNumber(readNumber(digits)); }
    else if ('card' in t) flipCard(t.card);
    else { ballSpeed = Math.min(ballSpeed + 6, 11); flap = 1; }
    wake();
  }, listen);
  let hoverQueued = false;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    ptr.x = (e.clientX / window.innerWidth) * 2 - 1;
    ptr.y = (e.clientY / window.innerHeight) * 2 - 1;
    if (hoverQueued) return;
    hoverQueued = true;
    requestAnimationFrame(() => {
      hoverQueued = false;
      document.body.style.cursor = !overControl(e) && cur.fade > 0.5 && targetAt(e.clientX, e.clientY) ? 'pointer' : '';
    });
    wake();
  }, listen);

  // ---------- Frame loop ----------
  const cur = { p: 0, fade: 1, ry: RIG[0][0], rx: RIG[0][1], s: 1, sh: 1 };
  const tmpC = new THREE.Color();
  let first = true, running = false, disposed = false, lastT = 0, time = 0, raf = 0;
  const step = (dt: number, snap: boolean) => {
    const p = progress();
    cur.p = p;
    const { from, to, t } = blend(p);
    const d = (rate: number) => (snap ? 1 : 1 - Math.exp(-dt * rate));
    const weight = (n: number) => (n === from ? 1 - t : n === to ? t : 0);

    const A = RIG[from], B = RIG[to];
    const px = reduced ? 0 : ptr.x, py = reduced ? 0 : ptr.y;
    cur.ry += (mix(A[0], B[0], t) + px * 0.12 - cur.ry) * d(4);
    cur.rx += (mix(A[1], B[1], t) + py * 0.07 - cur.rx) * d(4);
    cur.s += (mix(A[2], B[2], t) - cur.s) * d(5);
    cur.sh += (mix(A[3], B[3], t) - cur.sh) * d(5);
    rig.rotation.set(cur.rx, cur.ry, 0);
    rig.scale.setScalar(baseS * cur.s);
    rig.position.set(baseX, baseY + (reduced || snap ? 0 : Math.sin(time * 0.9) * 0.05), 0);
    shadowMat.opacity = cur.sh;

    beads.forEach((b, i) => {
      const a = beadPose(from as Pose, i, digits);
      const q = beadPose(to as Pose, i, digits);
      const k = d(b.rate), m = b.mesh;
      m.position.x += (mix(a.x, q.x, t) - m.position.x) * k;
      m.position.y += (mix(a.y, q.y, t) - m.position.y) * k;
      m.position.z += (mix(a.z, q.z, t) - m.position.z) * k;
      m.rotation.x += (mix(a.rx, q.rx, t) - m.rotation.x) * k;
      const s = m.scale.x + (mix(a.s, q.s, t) - m.scale.x) * k;
      m.scale.setScalar(Math.max(s, 0.0001));
      m.visible = s > 0.01;
      tmpC.setHex(a.c).lerp(b.col.setHex(q.c), t);
      m.material.color.lerp(tmpC, snap ? 1 : Math.min(1, k * 1.5));
    });

    const grow = (obj: THREE.Object3D, w: number) => {
      const s = obj.scale.x + (w - obj.scale.x) * d(6);
      obj.scale.setScalar(Math.max(s, 0.0001));
      obj.visible = s > 0.01;
    };
    grow(frame, weight(0) + weight(1));
    grow(ops, weight(2));
    grow(cardsGroup, weight(3));
    grow(pin, weight(4));

    cards.forEach((c, i) => { c.turn += ((deck[i].up ? Math.PI : 0) - c.turn) * d(9); c.g.rotation.y = c.turn; });

    // With reduced motion nothing moves by itself: only a ball that the visitor launched rolls, then stops.
    if (forced === null && dt > 0 && (!reduced || ballSpeed > 1)) {
      ballSpeed += (0.9 - ballSpeed) * (1 - Math.exp(-dt * 0.8));
      ballAngle += ballSpeed * dt;
      flap += (0 - flap) * (1 - Math.exp(-dt * 7));
    }
    ball.position.set(Math.cos(ballAngle) * 2.15, 0.34, Math.sin(ballAngle) * 2.15);
    flipL.rotation.y = -0.35 + flap * 0.9;
    flipR.rotation.y = Math.PI + 0.35 - flap * 0.9;

    const f = fade();
    if (f !== cur.fade || first) { cur.fade = f; onFade(Number(f.toFixed(3))); }
    first = false;
    renderer.render(scene, camera);
  };
  const tick = (now: number) => {
    raf = 0;
    if (!running) return;
    const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
    lastT = now;
    time += dt;
    step(dt, reduced);
    if (cur.fade <= 0 || document.hidden) { running = false; return; } // nothing to draw: stop until woken
    raf = requestAnimationFrame(tick);
  };
  function wake() {
    if (running || disposed || forced !== null) return;
    running = true;
    lastT = performance.now();
    raf = requestAnimationFrame(tick);
  }

  window.addEventListener('scroll', wake, { ...listen, passive: true });
  window.addEventListener('resize', layout, listen);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); }, listen);
  void document.fonts?.ready.then(() => { if (!disposed) layout(); });
  layout();
  step(0, true); // first frame without easing so nothing flies in from the origin

  return {
    snap(p) { forced = p; running = false; if (raf) cancelAnimationFrame(raf); step(0, true); },
    release() { forced = null; wake(); },
    dispose() {
      disposed = true;
      running = false;
      if (raf) cancelAnimationFrame(raf);
      clearTimeout(cardTimer);
      listeners.abort();
      document.body.style.cursor = '';
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat() as THREE.Material[]) m.dispose();
      });
      for (const t of [backTex, shadowTex, ...faceTex]) t.dispose();
      scene.environment?.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
    get state() { return { p: cur.p, fade: cur.fade, number: readNumber(digits), cards: deck.map((c) => c.up) }; },
  };
}
