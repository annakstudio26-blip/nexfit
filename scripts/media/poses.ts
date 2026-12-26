import { add, bar, bench, C, cable, circle, dbEnd, dbSide, dir, floorMat, kettle, L, line, plate, rect, tower, type Arm, type Joints, type Leg, type P, type Pose, type Spec } from "./rig";

/* ---------- pose helpers ---------- */
const stand = (x = 480, extra: Partial<Pose> = {}): Pose => ({ hip: [x - 2, 382], torso: 0, armN: { ang: [182, 176] }, legN: { at: [x, 618] }, legF: { at: [x + 10, 616] }, ...extra });
/** straight body from ankle to shoulder, face down */
const prone = (ankle: P, shoulder: P, arm: Arm, extra: Partial<Pose> = {}): Pose => {
  const dx = shoulder[0] - ankle[0], dy = shoulder[1] - ankle[1], d = Math.hypot(dx, dy);
  return { hip: add(ankle, [(dx / d) * 237, (dy / d) * 237]), torso: (Math.atan2(dx, -dy) * 180) / Math.PI, neck: -8, armN: arm, legN: { at: ankle, foot: 160 }, ...extra };
};
const both = (f: (h: P, side: "near" | "far", j: Joints) => string) => (j: Joints) => f(j.near.hand, "near", j);
const farDb = (f: (h: P) => string) => (j: Joints) => `<g opacity=".45">${f(j.far.hand)}</g>`;
const rack = (ang: number, hip: P) => {
  const d = dir(ang), under = 32;
  const o: P = [d[1], -d[0]];
  const a = add(add(hip, o, under), d, -10), b = add(a, d, 215);
  return line(a, b, 20, "#3a403a") + line(add(hip, [-8, 44]), add(hip, [70, 44]), 20, "#3a403a") + line(add(hip, [20, 50]), [hip[0] + 20, 636], 10, C.dark) + line(add(a, d, 120), [a[0] + d[0] * 120 - 6, 636], 10, C.dark);
};
const TAU = Math.PI * 2;
const sin = (p: number, o = 0) => Math.sin((p + o) * TAU);
const squatHands = (h: Arm, h2: Arm, lean: number, x = 395, y = 498): [Pose, number, number][] => [
  [stand(470, { armN: h }), 0.25, 1.3],
  [{ hip: [x, y], torso: lean, neck: -lean * 0.5, armN: h2, legN: { at: [470, 618] }, legF: { at: [480, 616] } }, 0.15, 1.0],
];
const walk = (p: number, stride: number, lift: number, x: number): Leg => {
  const s = Math.cos(p * TAU), up = Math.max(0, -Math.sin(p * TAU));
  return { at: [x + s * stride, 618 - up * lift], foot: 90 + up * 38 - (s > 0.6 ? 12 : 0) };
};
const benchPress = bench(300, 530, 290);
const lyingLegs: Leg = { at: [690, 620] };

export const poses: Record<string, Spec> = {
  /* ===== CHEST ===== */
  "barbell-bench-press": {
    primary: ["chest"], secondary: ["triceps", "shoulders"], camera: [490, 420, 1.12], behind: () => benchPress, front: bar(56),
    seq: [
      [{ hip: [560, 498], torso: -90, armN: { at: [430, 338], s: [1, 1] }, legN: lyingLegs }, 0.3, 1.3],
      [{ hip: [560, 498], torso: -90, armN: { at: [450, 442], s: [0.52, 0.96] }, legN: lyingLegs }, 0.1, 0.9],
    ],
  },
  "push-up": {
    primary: ["chest"], secondary: ["triceps", "shoulders", "abs"], camera: [450, 470, 1.3], behind: () => floorMat(170, 560),
    seq: [
      [prone([259, 592], [612, 468], { at: [620, 624] }), 0.2, 1.1],
      [prone([259, 592], [630, 566], { at: [620, 624] }), 0.1, 0.8],
    ],
  },
  "incline-push-up": {
    primary: ["chest"], secondary: ["triceps", "shoulders"], camera: [480, 420, 1.1], behind: () => rect(576, 504, 150, 136, 8, "#3a403a"),
    seq: [
      [prone([300, 592], [576, 340], { at: [606, 494] }), 0.2, 1.1],
      [prone([300, 592], [612, 386], { at: [606, 494] }), 0.1, 0.8],
    ],
  },
  "incline-dumbbell-press": {
    primary: ["chest"], secondary: ["shoulders", "triceps"], camera: [500, 400, 1.1], behind: () => rack(-45, [510, 510]), front: both(dbEnd),
    seq: [
      [{ hip: [510, 510], torso: -45, armN: { at: [428, 256], s: [1, 1] }, legN: { at: [650, 618] } }, 0.25, 1.3],
      [{ hip: [510, 510], torso: -45, armN: { at: [452, 372], s: [0.5, 0.95] }, legN: { at: [650, 618] } }, 0.1, 0.9],
    ],
  },
  "chest-dip": {
    primary: ["chest"], secondary: ["triceps", "shoulders"], camera: [490, 370, 1],
    behind: () => line([400, 396], [640, 396], 12) + line([620, 396], [620, 636], 12, C.dark) + line([420, 396], [420, 636], 12, C.dark),
    seq: [
      [{ hip: [476, 360], torso: 10, armN: { at: [502, 388] }, legN: { ang: [172, 248], foot: 200 } }, 0.2, 1.2],
      [{ hip: [462, 452], torso: 30, neck: -12, armN: { at: [502, 388] }, legN: { ang: [176, 256], foot: 205 } }, 0.1, 0.9],
    ],
  },
  "standing-cable-fly": {
    view: "front", primary: ["chest"], secondary: ["shoulders"],
    behind: () => rect(110, 60, 18, 580, 4) + rect(832, 60, 18, 580, 4),
    front: (j) => line([128, 150], j.far.hand, 3) + line([832, 150], j.near.hand, 3) + circle(j.near.hand, 9, C.shoe) + circle(j.far.hand, 9, C.shoe),
    seq: [
      [{ hip: [480, 380], torso: 0, armN: { ang: [104, 82], s: [1, 1] }, legN: { at: [522, 618] } }, 0.2, 1.1],
      [{ hip: [480, 380], torso: 0, armN: { ang: [158, 236], s: [0.8, 0.8] }, legN: { at: [522, 618] } }, 0.35, 1.2],
    ],
  },
  /* ===== BACK ===== */
  "barbell-deadlift": {
    primary: ["back", "glutes", "hamstrings"], secondary: ["lowerback", "quads", "forearms"], front: bar(), camera: [480, 390, 1.05],
    seq: [
      [{ hip: [394, 458], torso: 67, neck: -24, armN: { at: [508, 572] }, legN: { at: [480, 618] }, legF: { at: [488, 616] } }, 0.25, 1.1],
      [stand(480, { torso: -2, armN: { at: [496, 402] } }), 0.35, 1.2],
    ],
  },
  "bent-over-row": {
    primary: ["back"], secondary: ["biceps", "lowerback"], front: bar(46), camera: [500, 420, 1.12],
    seq: [
      [{ hip: [428, 424], torso: 64, neck: -14, armN: { at: [552, 526] }, legN: { at: [480, 618] }, legF: { at: [490, 616] } }, 0.2, 0.8],
      [{ hip: [428, 424], torso: 61, neck: -14, armN: { at: [506, 436] }, legN: { at: [480, 618] }, legF: { at: [490, 616] } }, 0.2, 1.2],
    ],
  },
  "pull-up": {
    view: "front", primary: ["back"], secondary: ["biceps", "forearms"], camera: [480, 345, 0.94],
    behind: () => line([250, 88], [710, 88], 12) + line([250, 88], [250, 660], 12, C.dark) + line([710, 88], [710, 660], 12, C.dark),
    seq: [
      [{ hip: [480, 372], torso: 0, armN: { at: [586, 90] }, legN: { ang: [179, 181] } }, 0.25, 1.0],
      [{ hip: [480, 268], torso: 0, armN: { at: [586, 90] }, legN: { ang: [177, 183] } }, 0.2, 1.3],
    ],
  },
  "lat-pulldown": {
    view: "front", primary: ["back"], secondary: ["biceps"], camera: [480, 380, 1.02],
    behind: () => rect(400, 496, 160, 22, 8, "#3a403a") + rect(470, 518, 20, 122, 2),
    front: (j) => line([j.far.hand[0] - 40, j.far.hand[1] + 10], j.far.hand, 9) + line(j.far.hand, j.near.hand, 9) + line(j.near.hand, [j.near.hand[0] + 40, j.near.hand[1] + 10], 9) + line([480, 10], [480, j.near.hand[1]], 3) + rect(410, 452, 140, 22, 11, "#4b5548"),
    seq: [
      [{ hip: [480, 478], torso: 0, armN: { at: [594, 196] }, legN: { at: [522, 618], s: [0.42, 1] } }, 0.2, 1.0],
      [{ hip: [480, 478], torso: 0, armN: { at: [594, 332] }, legN: { at: [522, 618], s: [0.42, 1] } }, 0.25, 1.4],
    ],
  },
  "seated-cable-row": {
    primary: ["back"], secondary: ["biceps", "forearms"], camera: [540, 430, 1.1],
    behind: () => rect(330, 552, 230, 18, 8, "#3a403a") + rect(420, 570, 12, 70, 2) + tower(770, 440) + line([634, 500], [600, 620], 14, C.steel), front: cable([770, 440]),
    seq: [
      [{ hip: [400, 520], torso: 14, armN: { at: [582, 430] }, legN: { at: [604, 556], foot: 12 } }, 0.2, 0.9],
      [{ hip: [400, 520], torso: -6, armN: { at: [444, 446] }, legN: { at: [604, 556], foot: 12 } }, 0.25, 1.3],
    ],
  },
  "one-arm-dumbbell-row": {
    primary: ["back"], secondary: ["biceps"], camera: [490, 440, 1.2], behind: () => bench(300, 556, 330), front: both((h) => dbSide(h, 90)),
    seq: [
      [{ hip: [420, 424], torso: 78, neck: -10, armN: { at: [553, 548] }, armF: { at: [588, 542] }, legN: { at: [410, 618] }, legF: { ang: [168, 268], foot: 262 } }, 0.2, 0.8],
      [{ hip: [420, 424], torso: 76, neck: -10, armN: { at: [496, 440] }, armF: { at: [588, 542] }, legN: { at: [410, 618] }, legF: { ang: [168, 268], foot: 262 } }, 0.25, 1.2],
    ],
  },
  /* ===== SHOULDERS ===== */
  "overhead-press": {
    primary: ["shoulders"], secondary: ["triceps", "abs"], camera: [480, 335, 0.92], front: bar(50),
    seq: [
      [stand(480, { armN: { rel: [32, -10], s: [0.85, 0.95] } }), 0.2, 1.0],
      [stand(480, { torso: 1, armN: { rel: [6, -162], s: [1, 1] } }), 0.25, 1.3],
    ],
  },
  "lateral-raise": {
    view: "front", primary: ["shoulders"], front: (j) => dbEnd(j.near.hand) + dbEnd(j.far.hand),
    seq: [
      [{ hip: [480, 380], torso: 0, armN: { ang: [172, 176] }, legN: { at: [516, 618] } }, 0.2, 1.0],
      [{ hip: [480, 380], torso: 0, armN: { ang: [94, 88] }, legN: { at: [516, 618] } }, 0.15, 1.5],
    ],
  },
  "front-raise": {
    primary: ["shoulders"], secondary: ["chest"], front: both(dbEnd), between: farDb(dbEnd),
    seq: [[stand(450, { armN: { ang: [178, 174] } }), 0.2, 1.0], [stand(450, { torso: -1, armN: { ang: [92, 88] } }), 0.15, 1.4]],
  },
  "pike-push-up": {
    primary: ["shoulders"], secondary: ["triceps"], camera: [480, 470, 1.25], behind: () => floorMat(300, 420),
    seq: [
      [{ hip: [470, 372], torso: 140, armN: { at: [604, 626] }, legN: { at: [374, 590], foot: 140 } }, 0.2, 1.1],
      [{ hip: [488, 406], torso: 138, armN: { at: [604, 626] }, legN: { at: [374, 590], foot: 140 } }, 0.1, 0.9],
    ],
  },
  "face-pull": {
    primary: ["shoulders", "back"], secondary: ["biceps"], camera: [560, 370, 1], behind: () => tower(800, 190), front: cable([800, 190]),
    seq: [
      [stand(470, { torso: -4, armN: { rel: [156, -34], s: [1, 1] } }), 0.2, 0.9],
      [stand(470, { torso: -6, armN: { rel: [58, -40], s: [0.62, 0.55] } }), 0.3, 1.3],
    ],
  },
  /* ===== BICEPS ===== */
  "barbell-curl": {
    primary: ["biceps"], secondary: ["forearms"], front: bar(42), camera: [490, 370, 1.05],
    seq: [[stand(470, { armN: { ang: [180, 168] } }), 0.2, 1.0], [stand(470, { torso: -1, armN: { ang: [172, 36] } }), 0.2, 1.4]],
  },
  "hammer-curl": {
    primary: ["biceps", "forearms"], camera: [490, 370, 1.05],
    front: (j) => dbSide(j.near.hand, (Math.atan2(j.near.hand[0] - j.near.elb[0], -(j.near.hand[1] - j.near.elb[1])) * 180) / Math.PI + 90),
    seq: [[stand(470, { armN: { ang: [181, 172] } }), 0.2, 1.0], [stand(470, { armN: { ang: [175, 32] } }), 0.2, 1.4]],
  },
  "chin-up": {
    primary: ["biceps", "back"], secondary: ["forearms"], camera: [490, 355, 0.96],
    front: () => circle([504, 92], 13, C.steel), behind: () => line([300, 92], [300, 640], 12, C.dark) + line([300, 92], [504, 92], 8, C.dark),
    seq: [
      [{ hip: [488, 390], torso: 2, armN: { at: [504, 94] }, legN: { ang: [172, 206], foot: 150 } }, 0.2, 1.0],
      [{ hip: [492, 282], torso: -8, neck: -4, armN: { at: [504, 94] }, legN: { ang: [165, 210], foot: 150 } }, 0.2, 1.3],
    ],
  },
  "cable-curl": {
    primary: ["biceps"], secondary: ["forearms"], camera: [540, 370, 1.02], behind: () => tower(740, 606), front: cable([740, 606]),
    seq: [[stand(450, { torso: -2, armN: { ang: [176, 150] } }), 0.2, 1.0], [stand(450, { torso: -2, armN: { ang: [172, 40] } }), 0.25, 1.4]],
  },
  "incline-dumbbell-curl": {
    primary: ["biceps"], secondary: ["forearms"], camera: [500, 420, 1.12], behind: () => rack(-32, [500, 506]), front: both(dbEnd),
    seq: [
      [{ hip: [500, 506], torso: -32, armN: { ang: [184, 180] }, legN: { at: [640, 618] } }, 0.2, 1.0],
      [{ hip: [500, 506], torso: -32, armN: { ang: [180, 40] }, legN: { at: [640, 618] } }, 0.2, 1.4],
    ],
  },
  /* ===== TRICEPS ===== */
  "triceps-pushdown": {
    primary: ["triceps"], camera: [500, 360, 1], behind: () => tower(640, 86) + line([640, 72], [556, 72], 12, C.dark) + circle([556, 86], 12, C.steel), front: cable([556, 86]),
    seq: [[stand(460, { torso: 8, armN: { ang: [170, 48] } }), 0.2, 0.9], [stand(460, { torso: 8, armN: { ang: [175, 165] } }), 0.3, 1.3]],
  },
  "overhead-triceps-extension": {
    primary: ["triceps"], secondary: ["shoulders"], camera: [470, 335, 0.92],
    front: (j) => dbSide(add(j.near.hand, dir((Math.atan2(j.near.hand[0] - j.near.elb[0], -(j.near.hand[1] - j.near.elb[1])) * 180) / Math.PI), 22), (Math.atan2(j.near.hand[0] - j.near.elb[0], -(j.near.hand[1] - j.near.elb[1])) * 180) / Math.PI),
    seq: [[stand(480, { armN: { ang: [8, -142] } }), 0.2, 1.1], [stand(480, { armN: { ang: [4, 2] } }), 0.2, 1.4]],
  },
  "skull-crusher": {
    primary: ["triceps"], camera: [470, 420, 1.12], behind: () => benchPress, front: bar(38),
    seq: [
      [{ hip: [560, 498], torso: -90, armN: { ang: [-4, 0] }, legN: lyingLegs }, 0.25, 1.3],
      [{ hip: [560, 498], torso: -90, armN: { ang: [-10, -108] }, legN: lyingLegs }, 0.1, 1.0],
    ],
  },
  "bench-dip": {
    primary: ["triceps"], secondary: ["shoulders", "chest"], camera: [480, 440, 1.15], behind: () => bench(270, 480, 180),
    seq: [
      [{ hip: [476, 446], torso: -2, armN: { at: [436, 470] }, legN: { at: [656, 606], foot: 40 } }, 0.2, 1.1],
      [{ hip: [486, 540], torso: 0, armN: { at: [436, 470] }, legN: { at: [656, 606], foot: 40 } }, 0.1, 0.9],
    ],
  },
  "close-grip-push-up": {
    primary: ["triceps"], secondary: ["chest", "shoulders"], camera: [450, 470, 1.3], behind: () => floorMat(170, 560),
    seq: [
      [prone([259, 592], [612, 468], { at: [600, 624] }), 0.2, 1.2],
      [prone([259, 592], [630, 566], { at: [600, 624] }), 0.1, 0.9],
    ],
  },
  /* ===== LEGS ===== */
  "barbell-back-squat": {
    primary: ["quads", "glutes"], secondary: ["hamstrings", "lowerback"], camera: [480, 390, 1.03],
    between: (j) => plate(add(j.neckBase, dir(j.torsoA - 90), 26), 60).replace("<circle", '<circle data-far="1"'),
    front: (j) => plate(add(j.neckBase, dir(j.torsoA - 90), 26), 60),
    seq: squatHands({ rel: [-6, 6], s: [0.62, 0.62] }, { rel: [-14, -4], s: [0.62, 0.62] }, 37),
  },
  "goblet-squat": {
    primary: ["quads", "glutes"], secondary: ["abs"], camera: [480, 390, 1.05], front: (j) => dbSide(add(j.near.hand, [4, 18]), 0),
    seq: squatHands({ rel: [50, 34] }, { rel: [52, 26] }, 24, 408, 500),
  },
  "bodyweight-squat": {
    primary: ["quads", "glutes"], camera: [500, 390, 1.05],
    seq: [[stand(470, { armN: { ang: [170, 160] } }), 0.2, 1.1], [{ hip: [398, 498], torso: 34, neck: -18, armN: { ang: [92, 88] }, legN: { at: [470, 618] }, legF: { at: [480, 616] } }, 0.15, 0.9]],
  },
  "reverse-lunge": {
    primary: ["quads", "glutes"], secondary: ["hamstrings"], camera: [440, 390, 1.05], front: both((h) => dbSide(h, 90)),
    seq: [
      [{ hip: [506, 382], torso: 0, armN: { ang: [182, 178] }, legN: { at: [508, 618], foot: 90 }, legF: { at: [518, 616], foot: 90 } }, 0.25, 1.1],
      [{ hip: [442, 484], torso: 4, armN: { ang: [182, 178] }, legN: { at: [508, 618], foot: 90 }, legF: { at: [296, 592], foot: 142 } }, 0.15, 1.0],
    ],
  },
  "romanian-deadlift": {
    primary: ["hamstrings", "glutes"], secondary: ["lowerback", "back"], front: bar(50), camera: [480, 390, 1.05],
    seq: [
      [stand(480, { armN: { at: [494, 404] } }), 0.25, 1.5],
      [{ hip: [420, 400], torso: 72, neck: -14, armN: { at: [524, 518] }, legN: { at: [480, 618] }, legF: { at: [490, 616] } }, 0.15, 1.1],
    ],
  },
  "leg-press": {
    primary: ["quads", "glutes"], secondary: ["hamstrings"], camera: [470, 430, 1.15],
    behind: (j) => { const d = dir(50), o = dir(-40), c = add(j.near.ank, d, 26); return line([420, 636], [760, 350], 12, C.dark) + line(add(c, o, -40), add(c, o, 76), 18, C.steel) + plate(add(c, d, 62), 46) + line(c, add(c, d, 62), 12) + line(add([392, 516], dir(-140), 34), add(add([392, 516], dir(-140), 34), dir(-50), 210), 22, "#3a403a") + line([376, 552], [440, 560], 22, "#3a403a") + line([370, 560], [370, 636], 12, C.dark); },
    seq: [
      [{ hip: [392, 516], torso: -50, armN: { at: [420, 546] }, legN: { at: [570, 370], foot: -40 } }, 0.2, 1.4],
      [{ hip: [392, 516], torso: -50, armN: { at: [420, 546] }, legN: { at: [500, 429], foot: -40 } }, 0.1, 1.0],
    ],
  },
  "leg-extension": {
    primary: ["quads"], camera: [470, 410, 1.12],
    behind: () => rect(370, 470, 150, 22, 8, "#3a403a") + line([376, 470], [350, 300], 22, "#3a403a") + rect(430, 492, 14, 148, 2),
    front: (j) => circle(add(j.near.ank, dir(Math.atan2(j.near.ank[0] - j.near.knee[0], -(j.near.ank[1] - j.near.knee[1])) * 180 / Math.PI - 90), 22), 14, C.steel),
    seq: [
      [{ hip: [410, 440], torso: -8, armN: { at: [440, 462] }, legN: { ang: [91, 178], foot: 92 } }, 0.15, 0.9],
      [{ hip: [410, 440], torso: -8, armN: { at: [440, 462] }, legN: { ang: [91, 96], foot: 14 } }, 0.3, 1.4],
    ],
  },
  "standing-calf-raise": {
    primary: ["calves"], camera: [480, 390, 1.05], front: both((h) => dbSide(h, 90)),
    seq: [
      [stand(470, { armN: { ang: [182, 178] }, legN: { at: [470, 618], foot: 90 }, legF: { at: [478, 616], foot: 90 } }), 0.2, 0.8],
      [stand(470, { hip: [482, 346], armN: { ang: [182, 178] }, legN: { at: [482, 582], foot: 134 }, legF: { at: [490, 580], foot: 134 } }), 0.4, 1.2],
    ],
  },
  "bulgarian-split-squat": {
    primary: ["quads", "glutes"], secondary: ["hamstrings"], camera: [420, 390, 1.05], behind: () => bench(190, 528, 130), front: both((h) => dbSide(h, 90)),
    seq: [
      [{ hip: [456, 400], torso: 6, armN: { ang: [182, 178] }, legN: { at: [506, 618] }, legF: { at: [276, 506], foot: 258 } }, 0.2, 1.2],
      [{ hip: [436, 488], torso: 14, armN: { ang: [182, 178] }, legN: { at: [506, 618] }, legF: { at: [276, 506], foot: 258 } }, 0.15, 1.0],
    ],
  },
  "wall-sit": {
    primary: ["quads"], secondary: ["glutes"], camera: [470, 410, 1.1], behind: () => rect(330, -200, 34, 840, 0, "#3a403a"),
    seq: [
      [{ hip: [398, 502], torso: 0, armN: { ang: [172, 112] }, legN: { at: [520, 618] } }, 0.4, 1.1],
      [{ hip: [398, 505], torso: 0, neck: 2, armN: { ang: [171, 113] }, legN: { at: [520, 618] } }, 0.4, 1.1],
    ],
  },
  /* ===== GLUTES ===== */
  "barbell-hip-thrust": {
    primary: ["glutes"], secondary: ["hamstrings"], camera: [470, 460, 1.3], behind: () => rect(250, 492, 130, 148, 8, "#3a403a"),
    front: (j) => plate(add(j.hip, dir(j.torsoA + 90), 38), 54),
    seq: [
      [{ hip: [476, 566], torso: -54, neck: 24, armN: { at: [482, 520] }, legN: { at: [620, 618] } }, 0.2, 0.9],
      [{ hip: [506, 476], torso: -88, neck: 34, armN: { at: [490, 440] }, legN: { at: [620, 618] } }, 0.45, 1.2],
    ],
  },
  "glute-bridge": {
    primary: ["glutes"], secondary: ["hamstrings", "abs"], camera: [450, 500, 1.45], behind: () => floorMat(230, 420),
    seq: [
      [{ hip: [468, 604], torso: -90, neck: 0, armN: { ang: [96, 91] }, legN: { at: [576, 618] } }, 0.2, 0.9],
      [{ hip: [450, 528], torso: -122, neck: 34, armN: { ang: [96, 91] }, legN: { at: [576, 618] } }, 0.5, 1.2],
    ],
  },
  "donkey-kick": {
    primary: ["glutes"], secondary: ["hamstrings", "abs"], camera: [450, 480, 1.3], behind: () => floorMat(280, 420),
    seq: [
      [{ hip: [450, 496], torso: 82, neck: -4, armN: { at: [596, 626] }, legN: { ang: [178, 268], foot: 262 }, legF: { ang: [180, 268], foot: 262 } }, 0.2, 0.9],
      [{ hip: [450, 496], torso: 82, neck: -4, armN: { at: [596, 626] }, legN: { ang: [274, 354], foot: 264 }, legF: { ang: [180, 268], foot: 262 } }, 0.35, 1.1],
    ],
  },
  "dumbbell-step-up": {
    primary: ["glutes", "quads"], secondary: ["hamstrings"], camera: [490, 350, 0.9], behind: () => rect(490, 516, 170, 124, 8, "#3a403a"), front: both((h) => dbSide(h, 90)),
    seq: [
      [{ hip: [452, 386], torso: 10, armN: { ang: [182, 178] }, legN: { at: [546, 494], foot: 90 }, legF: { at: [440, 616], foot: 90 } }, 0.2, 1.2],
      [{ hip: [546, 258], torso: 0, armN: { ang: [182, 178] }, legN: { at: [546, 494], foot: 90 }, legF: { at: [558, 492], foot: 90 } }, 0.3, 1.3],
    ],
  },
  /* ===== ABS ===== */
  plank: {
    primary: ["abs"], secondary: ["shoulders", "glutes"], camera: [450, 480, 1.35], behind: () => floorMat(170, 560),
    seq: [
      [prone([250, 592], [622, 544], { ang: [178, 94] }), 0.4, 1.1],
      [prone([250, 592], [622, 547], { ang: [178, 94] }), 0.4, 1.1],
    ],
  },
  crunch: {
    primary: ["abs"], camera: [470, 500, 1.4], behind: () => floorMat(220, 440),
    seq: [
      [{ hip: [500, 604], torso: -90, curl: 0, armN: { ang: [-28, -112], s: [0.75, 0.8] }, legN: { at: [612, 618] } }, 0.2, 0.9],
      [{ hip: [500, 604], torso: -84, curl: 42, neck: 8, armN: { ang: [18, -66], s: [0.75, 0.8] }, legN: { at: [612, 618] } }, 0.3, 1.2],
    ],
  },
  "hanging-leg-raise": {
    primary: ["abs"], secondary: ["forearms"], camera: [510, 355, 0.96], front: () => circle([504, 92], 13, C.steel),
    behind: () => line([300, 92], [300, 640], 12, C.dark) + line([300, 92], [504, 92], 8, C.dark),
    seq: [
      [{ hip: [494, 390], torso: 2, armN: { at: [504, 94] }, legN: { ang: [177, 182], foot: 140 } }, 0.2, 1.1],
      [{ hip: [490, 386], torso: -8, armN: { at: [504, 94] }, legN: { ang: [86, 90], foot: 52 } }, 0.2, 1.4],
    ],
  },
  "dead-bug": {
    primary: ["abs"], secondary: ["quads"], camera: [470, 480, 1.25], behind: () => floorMat(200, 480),
    seq: (() => {
      const home: Pose = { hip: [470, 604], torso: -90, armN: { ang: [2, 0] }, armF: { ang: [2, 0] }, legN: { ang: [4, 92], foot: 12 }, legF: { ang: [4, 92], foot: 12 } };
      return [
        [home, 0.1, 1.0], [{ ...home, armF: { ang: [-76, -80] }, legN: { ang: [78, 86], foot: 12 } }, 0.15, 0.9],
        [home, 0.1, 1.0], [{ ...home, armN: { ang: [-76, -80] }, legF: { ang: [78, 86], foot: 12 } }, 0.15, 0.9],
      ] as [Pose, number, number][];
    })(),
  },
  "lying-leg-raise": {
    primary: ["abs"], secondary: ["quads"], camera: [480, 480, 1.2], behind: () => floorMat(190, 540),
    seq: [
      [{ hip: [470, 604], torso: -90, armN: { ang: [96, 91] }, legN: { ang: [86, 88], foot: 30 } }, 0.15, 1.2],
      [{ hip: [470, 604], torso: -90, armN: { ang: [96, 91] }, legN: { ang: [6, 4], foot: -80 } }, 0.15, 1.5],
    ],
  },
  /* ===== FULL BODY ===== */
  burpee: {
    primary: ["quads", "chest"], secondary: ["shoulders", "abs", "triceps"], camera: [430, 370, 0.92],
    seq: (() => {
      const st: Pose = { hip: [448, 382], torso: 0, neck: 0, armN: { at: [462, 402] }, legN: { at: [450, 618], foot: 90 } };
      const sq: Pose = { hip: [408, 540], torso: 62, neck: -14, armN: { at: [548, 624] }, legN: { at: [450, 612], foot: 100 } };
      const hi = prone([186, 592], [542, 468], { at: [548, 624] });
      const lo = prone([186, 592], [556, 566], { at: [548, 624] });
      const jump: Pose = { hip: [452, 318], torso: 0, neck: 0, armN: { at: [478, 24] }, legN: { at: [452, 552], foot: 150 } };
      return [[st, 0.1, 0.5], [sq, 0.05, 0.4], [hi, 0.05, 0.4], [lo, 0.05, 0.4], [hi, 0.02, 0.4], [sq, 0.05, 0.35], [jump, 0.08, 0.4]] as [Pose, number, number][];
    })(),
  },
  "kettlebell-swing": {
    primary: ["glutes", "hamstrings"], secondary: ["back", "shoulders", "abs"], camera: [500, 380, 1.03],
    front: (j) => kettle(j.near.hand, (Math.atan2(j.near.hand[0] - j.near.elb[0], -(j.near.hand[1] - j.near.elb[1])) * 180) / Math.PI),
    seq: [
      [{ hip: [414, 424], torso: 62, neck: -20, armN: { ang: [212, 214] }, legN: { at: [480, 618] }, legF: { at: [490, 616] } }, 0.05, 0.65],
      [stand(480, { torso: -3, neck: 0, armN: { ang: [94, 90] } }), 0.05, 0.75],
    ],
  },
  "barbell-thruster": {
    primary: ["quads", "shoulders"], secondary: ["glutes", "triceps"], camera: [480, 335, 0.92], front: bar(50),
    seq: [
      [stand(470, { neck: 0, armN: { rel: [32, -10], s: [0.85, 0.95] } }), 0.1, 0.9],
      [{ hip: [404, 498], torso: 24, neck: -14, armN: { rel: [32, -10], s: [0.85, 0.95] }, legN: { at: [470, 618] }, legF: { at: [480, 616] } }, 0.1, 0.65],
      [stand(470, { neck: 0, armN: { rel: [32, -10], s: [0.85, 0.95] } }), 0, 0.5],
      [stand(470, { neck: 0, armN: { rel: [6, -162], s: [1, 1] } }), 0.2, 0.8],
    ],
  },
  "farmers-carry": {
    primary: ["forearms", "back"], secondary: ["abs", "calves"], front: both((h) => dbSide(h, 90)), between: farDb((h) => dbSide(h, 90)), camera: [480, 390, 1.05],
    cycle: { seconds: 1.3, fn: (p) => ({ hip: [480, 392 - 5 * Math.abs(sin(p))], torso: 1, armN: { ang: [182, 179] }, armF: { ang: [178, 176] }, legN: walk(p, 62, 34, 484), legF: walk(p + 0.5, 62, 34, 484) }) },
  },
  /* ===== CARDIO ===== */
  "jumping-jack": {
    view: "front", primary: ["calves", "shoulders"], secondary: ["quads"], camera: [480, 340, 0.92],
    seq: [
      [{ hip: [480, 382], torso: 0, armN: { ang: [170, 174] }, legN: { at: [504, 618] } }, 0.03, 0.42],
      [{ hip: [480, 398], torso: 0, armN: { ang: [32, 12] }, legN: { at: [596, 618] } }, 0.03, 0.42],
    ],
  },
  "high-knees": {
    primary: ["quads", "abs"], secondary: ["calves"], camera: [480, 380, 1],
    cycle: { seconds: 0.8, fn: (p) => {
      const l = (q: number): Leg => { const u = Math.max(0, sin(q)); return { at: [470 + u * 50, 618 - u * 190], foot: 90 + u * 24 }; };
      const a = (q: number): Arm => ({ ang: [180 - 46 * sin(q), 84 - 46 * sin(q)] });
      return { hip: [470, 380 - 8 * Math.abs(sin(p))], torso: 2, armN: a(p + 0.5), armF: a(p), legN: l(p), legF: l(p + 0.5) };
    } },
  },
  "mountain-climber": {
    primary: ["abs", "quads"], secondary: ["shoulders"], camera: [450, 470, 1.3], behind: () => floorMat(170, 560),
    cycle: { seconds: 0.9, fn: (p) => {
      const l = (q: number): Leg => { const u = 0.5 - 0.5 * Math.cos(q * TAU); return { ang: [241 - 125 * u, 241 + 8 * u + 16 * Math.sin(u * Math.PI)], foot: 158 + 10 * u }; };
      return { hip: [478, 474], torso: 88, neck: -8, armN: { at: [618, 626] }, legN: l(p), legF: l(p + 0.5) };
    } },
  },
  "treadmill-run": {
    primary: ["quads", "calves"], secondary: ["glutes", "hamstrings"], camera: [500, 370, 0.98],
    behind: () => rect(250, 622, 480, 18, 9, "#4b5548") + line([690, 622], [740, 330], 14, C.dark) + line([740, 330], [676, 322], 14, C.steel),
    cycle: { seconds: 0.75, fn: (p) => {
      const l = (q: number): Leg => { const s = Math.cos(q * TAU), u = Math.max(0, -Math.sin(q * TAU)); return { at: [452 + s * 84, 596 - u * (s < 0 ? 128 : 92)], foot: 90 + u * 62 * (s < 0.3 ? 1 : 0.2) + (s < -0.5 ? 26 : 0) }; };
      const a = (q: number): Arm => ({ ang: [184 - 48 * Math.cos(q * TAU), 88 - 40 * Math.cos(q * TAU)] });
      return { hip: [450, 364 - 9 * Math.abs(sin(p))], torso: 9, neck: -4, armN: a(p + 0.5), armF: a(p), legN: l(p), legF: l(p + 0.5) };
    } },
  },
  "jump-rope": {
    view: "front", primary: ["calves"], secondary: ["shoulders", "forearms"], camera: [480, 350, 0.92],
    cycle: { seconds: 0.6, fn: (p) => { const u = Math.max(0, sin(p)); return { hip: [480, 388 - u * 30], torso: 0, armN: { ang: [168, 132] }, legN: { at: [502, 618 - u * 28] }, k: p }; } },
    front: (j, pose) => {
      const y = 370 + 300 * Math.sin((pose.k! + 0) * TAU), a = j.far.hand, b = j.near.hand, w = 60;
      return `<path d="M${a[0]} ${a[1]} C${a[0] - w} ${y} ${b[0] + w} ${y} ${b[0]} ${b[1]}" fill="none" stroke="#F7F8F4" stroke-width="5" opacity="${Math.cos(pose.k! * TAU) > 0 ? 0.9 : 0.4}"/>`;
    },
  },
  "stationary-bike": {
    primary: ["quads", "glutes"], secondary: ["calves", "hamstrings"], camera: [500, 390, 1.05],
    behind: () => circle([660, 540], 84, "none", `stroke="${C.steel}" stroke-width="8"`) + line([400, 372], [450, 530], 14, C.dark) + line([450, 530], [660, 540], 14, C.dark) + line([600, 330], [660, 540], 14, C.dark) + line([600, 330], [630, 318], 14, C.steel) + rect(366, 362, 84, 16, 8, "#4b5548") + line([360, 634], [720, 634], 12, C.dark) + line([450, 530], [430, 634], 12, C.dark) + circle([450, 530], 40, "none", `stroke="#5b6158" stroke-width="5"`),
    cycle: { seconds: 1, fn: (p) => {
      const l = (q: number): Leg => ({ at: [446 + 42 * Math.cos(q * TAU), 514 + 42 * Math.sin(q * TAU)], foot: 98 - 12 * Math.sin(q * TAU) });
      return { hip: [404, 332], torso: 38, neck: -18, armN: { at: [612, 314] }, legN: l(p), legF: l(p + 0.5) };
    } },
  },
  "rowing-machine": {
    primary: ["back", "quads"], secondary: ["glutes", "biceps", "hamstrings"], camera: [520, 430, 1.05],
    behind: (j) => rect(250, 590, 540, 14, 7, "#4b5548") + rect(j.hip[0] - 38, 574, 80, 16, 8, C.steel) + circle([780, 520], 64, "#0B0B0B", `stroke="${C.steel}" stroke-width="6"`) + line([640, 500], [612, 590], 14, C.steel) + line([290, 600], [290, 636], 12, C.dark) + line([740, 600], [740, 636], 12, C.dark),
    front: cable([780, 490]),
    seq: (() => {
      const foot: Leg = { at: [610, 558], foot: 20 };
      const c: Pose = { hip: [496, 544], torso: 26, armN: { at: [700, 488] }, legN: foot };
      const d: Pose = { hip: [384, 544], torso: 12, armN: { at: [560, 480] }, legN: foot };
      const f: Pose = { hip: [376, 544], torso: -20, armN: { at: [406, 482] }, legN: foot };
      return [[c, 0.05, 0.6], [d, 0, 0.4], [f, 0.15, 0.5], [d, 0, 0.8]] as [Pose, number, number][];
    })(),
  },
};
export { L };
