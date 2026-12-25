// The six worlds of Orbit Pinball. Positions are in table units, see table.js.
// A ramp is a path of [x, y, height]. A goal counts hits of one type, and the goals of a world go one after the other.

const mirror = (x) => 407 - x;
const flip = (path) => path.map(([x, y, z]) => [mirror(x), y, z]);

const RIGHT_RAMP = [[314, 432, 0], [314, 345, 32], [316, 250, 64], [334, 188, 72], [364, 190, 70], [374, 250, 64], [374, 400, 48], [366, 500, 36], [346, 586, 24]];
const LEFT_RAMP = flip(RIGHT_RAMP);
/** These two go across the table, one above the other. */
const HIGH_CROSS = [[304, 436, 0], [306, 350, 34], [300, 250, 76], [262, 150, 104], [180, 96, 106], [96, 130, 98], [44, 230, 82], [36, 400, 54], [44, 500, 38], [61, 586, 24]];
const LOW_CROSS = flip([[304, 436, 0], [306, 350, 32], [302, 260, 56], [276, 176, 64], [190, 138, 64], [104, 160, 62], [50, 240, 56], [38, 400, 46], [44, 500, 36], [61, 586, 24]]);

/** The names of the goals on the display of the table. */
export const GOAL_NAMES = { bumper: "BUMPERS", target: "LIGHTS", ramp: "RAMP", drop: "STONES", coin: "STARS", spin: "SPINNERS", hole: "BLACK HOLE", boss: "ROBOT KING" };

export const LEVELS = [
  {
    name: "Launch Pad",
    prop: "rocket",
    save: 25,
    bumpers: [[128, 214, 27], [234, 200, 27], [178, 300, 27]],
    ramps: [{ path: RIGHT_RAMP }],
    targets: [[44, 374, 62, 360], [73, 354, 93, 348], [104, 346, 124, 348]],
    coins: [[96, 118], [190, 76], [284, 104]],
    goals: [
      { type: "bumper", count: 10, text: "Hit the bumpers to fill the tank" },
      { type: "target", count: 3, text: "Switch on the three lights on the left", multiball: true },
      { type: "ramp", count: 2, text: "Shoot the ramp to start the rocket" },
    ],
    colours: { sky: ["#071236", "#1c4c9c"], floor: ["#0c1f5c", "#1f63c9"], line: "#7fd4ff", neon: "#22c8ff", accent: "#ff8a1f", bumper: "#ff5a1f", ramp: "#38d6ff", solid: "#24448f" },
    music: { tempo: 116, root: 45, scale: [0, 3, 5, 7, 10], bass: [0, 0, 3, 5] },
  },
  {
    name: "Jungle Moon",
    prop: "jungle",
    save: 18,
    bumpers: [[160, 332, 25], [262, 348, 25]],
    ramps: [{ path: LEFT_RAMP }],
    walls: [[[140, 196], [203, 142], [268, 196], [140, 196]]],
    drops: [[142, 206, 166, 206], [174, 206, 198, 206], [206, 206, 230, 206], [238, 206, 262, 206]],
    coins: [[338, 250], [356, 320], [338, 390], [340, 130]],
    goals: [
      { type: "drop", count: 4, text: "Knock down the four stones of the temple" },
      { type: "coin", count: 4, text: "Collect the four golden stars", multiball: true },
      { type: "ramp", count: 3, text: "Shoot the ramp three times" },
    ],
    colours: { sky: ["#03211c", "#0d6b4a"], floor: ["#063a2c", "#12845a"], line: "#a8ffb0", neon: "#3dff8a", accent: "#ffd23d", bumper: "#ff3d9a", ramp: "#c6ff3d", solid: "#1b5e45" },
    music: { tempo: 104, root: 43, scale: [0, 2, 5, 7, 9], bass: [0, 5, 0, 7] },
  },
  {
    name: "Frozen Comet",
    prop: "ice",
    bumpers: [[203, 170, 26], [150, 256, 24], [257, 256, 24]],
    walls: [[[58, 262], [58, 400]], [[349, 262], [349, 400]]],
    spinners: [[14, 330, 56, 330], [351, 330, 396, 330]],
    targets: [[178, 372, 194, 360], [213, 360, 229, 372]],
    coins: [[203, 90], [100, 160], [306, 160], [110, 440], [203, 460], [297, 440]],
    goals: [
      { type: "spin", count: 60, text: "Shoot the side lanes to turn the spinners" },
      { type: "coin", count: 6, text: "Collect the six snow stars", multiball: true },
      { type: "bumper", count: 25, text: "Hit the bumpers to break the ice" },
    ],
    colours: { sky: ["#0a1f3d", "#5fb4dd"], floor: ["#123a6b", "#4fa9d6"], line: "#ffffff", neon: "#d8f7ff", accent: "#ff5db1", bumper: "#7a5cff", ramp: "#c9f3ff", solid: "#3f7fb8" },
    music: { tempo: 96, root: 48, scale: [0, 2, 4, 7, 9], bass: [0, 7, 5, 4] },
  },
  {
    name: "Lava Planet",
    prop: "volcano",
    hard: true,
    bumpers: [[203, 232, 28], [203, 330, 24]],
    ramps: [{ path: HIGH_CROSS }, { path: LOW_CROSS }],
    targets: [[16, 412, 16, 438], [154, 384, 174, 374], [232, 374, 252, 384], [391, 412, 391, 438]],
    coins: [[120, 86], [203, 60], [290, 86]],
    goals: [
      { type: "target", count: 4, name: "VALVES", text: "Close the four lava valves" },
      { type: "ramp", count: 6, text: "Shoot the two ramps above the lava", multiball: true },
      { type: "bumper", count: 30, text: "Hit the bumpers to cool the volcano" },
      { type: "ramp", count: 5, text: "Shoot the ramps five more times to escape" },
    ],
    colours: { sky: ["#1f0508", "#8a1c0c"], floor: ["#3a0a0a", "#a02a0c"], line: "#ffb347", neon: "#ff5a1f", accent: "#ffd23d", bumper: "#ffb400", ramp: "#ff8a3d", solid: "#5b1a12" },
    music: { tempo: 128, root: 41, scale: [0, 3, 5, 6, 10], bass: [0, 0, 6, 5] },
  },
  {
    name: "Crystal Galaxy",
    prop: "crystals",
    hard: true,
    bumpers: [[100, 236, 24], [306, 236, 24], [128, 330, 22], [278, 330, 22]],
    ramps: [],
    walls: [[[164, 128], [164, 196]], [[242, 128], [242, 196]], [[164, 128], [203, 104], [242, 128]]],
    holes: [{ x: 203, y: 152, eject: [110, 240] }],
    spinners: [[14, 380, 50, 380]],
    targets: [[391, 300, 391, 326], [391, 340, 391, 366], [391, 380, 391, 406], [16, 250, 16, 276], [16, 290, 16, 316]],
    coins: [[80, 140], [326, 140], [110, 430], [297, 430]],
    goals: [
      { type: "target", count: 5, name: "CRYSTALS", text: "Light the five crystals on the walls" },
      { type: "hole", count: 2, text: "Send the ball into the black hole", multiball: true },
      { type: "coin", count: 8, text: "Collect eight stars" },
      { type: "hole", count: 3, text: "Go through the black hole three more times" },
    ],
    colours: { sky: ["#12052e", "#6b1fa8"], floor: ["#210a52", "#7a26c9"], line: "#ff9df2", neon: "#ff3df0", accent: "#3dfff0", bumper: "#3d8bff", ramp: "#ff8af5", solid: "#43208a" },
    music: { tempo: 110, root: 46, scale: [0, 2, 3, 7, 8], bass: [0, 8, 3, 7] },
  },
  {
    name: "Robot King",
    prop: "gears",
    hard: true,
    boss: { x: 203, y: 176, r: 44, range: 62, speed: 0.9, life: 15 },
    ramps: [{ path: RIGHT_RAMP }],
    bumpers: [[70, 300, 23], [230, 392, 23]],
    drops: [[118, 290, 144, 290], [156, 290, 182, 290], [194, 290, 220, 290]],
    coins: [[64, 180], [203, 60], [70, 400]],
    goals: [
      { type: "drop", count: 3, name: "PLATES", text: "Knock down the three plates of the shield" },
      { type: "boss", count: 5, text: "Hit the Robot King", multiball: true },
      { type: "ramp", count: 3, text: "Shoot the ramp to switch off the shield" },
      { type: "boss", count: 10, text: "Hit the Robot King until it falls" },
    ],
    colours: { sky: ["#0d0d1a", "#3a3f66"], floor: ["#17182e", "#40466f"], line: "#ff5c6c", neon: "#ff2e4d", accent: "#35f0c0", bumper: "#ff2e4d", ramp: "#35f0c0", solid: "#3b4063" },
    music: { tempo: 134, root: 40, scale: [0, 3, 5, 7, 10], bass: [0, 0, 1, 0] },
  },
];
