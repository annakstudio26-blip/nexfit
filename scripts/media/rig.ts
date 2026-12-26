/**
 * NEXFIT motion rig.
 * Draws an articulated figure as SVG from a small set of joint parameters.
 * Limbs are solved with two-bone inverse kinematics so hands and feet stay
 * planted on bars, benches and the floor for the whole repetition.
 *
 * Angles are degrees clockwise from straight up: 0 up, 90 right, 180 down.
 * Side-view figures face right.
 */
export type P = [number, number];
export type Arm = { at?: P; rel?: P; ang?: [number, number]; bend?: 1 | -1; /** foreshortening of [upper, lower] when the limb points at the camera */ s?: [number, number] };
export type Leg = { at?: P; ang?: [number, number]; foot?: number; bend?: 1 | -1; s?: [number, number] };
export type Pose = {
  hip: P; torso: number; curl?: number; neck?: number;
  armN: Arm; armF?: Arm; legN: Leg; legF?: Leg;
  /** free channel for equipment (e.g. sled position) */
  k?: number;
};
export type Muscle =
  | "chest" | "back" | "lowerback" | "abs" | "shoulders" | "biceps" | "triceps"
  | "forearms" | "glutes" | "quads" | "hamstrings" | "calves";
export type Joints = ReturnType<typeof solve>;
export type Spec = {
  view?: "side" | "front";
  /** [pose, hold seconds, seconds to move to the next pose] */
  seq?: [Pose, number, number][];
  cycle?: { seconds: number; fn: (p: number) => Pose };
  primary: Muscle[]; secondary?: Muscle[];
  camera?: [number, number, number];
  behind?: (j: Joints, pose: Pose) => string;
  between?: (j: Joints, pose: Pose) => string;
  front?: (j: Joints, pose: Pose) => string;
};

const L = { ua: 84, fa: 80, th: 122, sh: 116, foot: 46, torso: 142, neck: 26, head: 29 };
const C = {
  near: "#8b9088", far: "#4d524b", torso: "#949990", head: "#a0a59c", shorts: "#2f342e",
  shoe: "#F7F8F4", shoeFar: "#92978F", hot: "#B7D99A", bg: "#171917", steel: "#92978F", dark: "#2b2f2a", floor: "#2b2f2a",
};
const rad = (d: number) => (d * Math.PI) / 180;
export const dir = (a: number): P => [Math.sin(rad(a)), -Math.cos(rad(a))];
export const add = (p: P, q: P, s = 1): P => [p[0] + q[0] * s, p[1] + q[1] * s];
const perp = (d: P): P => [-d[1], d[0]];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const n = (v: number) => v.toFixed(1);

function ik(base: P, target: P, l1: number, l2: number, bend: number): [P, P] {
  const dx = target[0] - base[0], dy = target[1] - base[1];
  const d = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(l1 - l2) + 1), l1 + l2 - 0.5);
  const a = (Math.atan2(dx, -dy) * 180) / Math.PI;
  const off = (Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))) * 180) / Math.PI;
  return [add(base, dir(a + bend * off), l1), add(base, dir(a), d)];
}

export function solve(pose: Pose, view: "side" | "front" = "side") {
  const mid = add(pose.hip, dir(pose.torso), L.torso * 0.5);
  const top = pose.torso + (pose.curl ?? 0);
  const neckBase = add(mid, dir(top), L.torso * 0.5);
  const head = add(neckBase, dir(top + (pose.neck ?? 0)), L.neck + L.head);
  const across = perp(dir(pose.torso));
  const topAcross = perp(dir(top));
  const w = view === "front" ? [48, 21] : [0, 0];
  const limb = (side: 1 | -1, arm: Arm, leg: Leg) => {
    const sho = add(add(neckBase, topAcross, side * w[0]), dir(top), view === "front" ? -8 : -6);
    const hipJ = add(pose.hip, across, side * w[1]);
    const mirror = view === "front" ? side : 1;
    const [au, al] = arm.s ?? [1, 1], [lt, ls] = leg.s ?? [1, 1];
    let elb: P, hand: P, knee: P, ank: P;
    if (arm.ang) {
      elb = add(sho, dir(arm.ang[0] * mirror), L.ua * au);
      hand = add(elb, dir(arm.ang[1] * mirror), L.fa * al);
    } else {
      const t = arm.at ?? add(sho, [arm.rel![0] * mirror, arm.rel![1]]);
      [elb, hand] = ik(sho, t, L.ua * au, L.fa * al, (arm.bend ?? 1) * mirror);
    }
    if (leg.ang) {
      knee = add(hipJ, dir(leg.ang[0] * mirror), L.th);
      ank = add(knee, dir(leg.ang[1] * mirror), L.sh);
    } else [knee, ank] = ik(hipJ, leg.at!, L.th * lt, L.sh * ls, (leg.bend ?? -1) * mirror);
    return { sho, elb, hand, hip: hipJ, knee, ank, foot: leg.foot ?? 90 };
  };
  const mirrorAt = <T extends { at?: P }>(v: T): T => (v.at ? { ...v, at: [2 * pose.hip[0] - v.at[0], v.at[1]] as P } : v);
  const near = limb(1, pose.armN, pose.legN);
  const far = view === "front"
    ? limb(-1, pose.armF ?? mirrorAt(pose.armN), pose.legF ?? mirrorAt(pose.legN))
    : limb(-1, pose.armF ?? pose.armN, pose.legF ?? pose.legN);
  return { hip: pose.hip, mid, neckBase, head, near, far, torsoA: pose.torso, topA: top, grip: [(near.hand[0] + far.hand[0]) / 2, (near.hand[1] + far.hand[1]) / 2] as P };
}

/** Tapered limb: a smooth outline through radii sampled along p0→p1. */
function taper(p0: P, p1: P, radii: number[], fill: string, extra = "") {
  const d: P = [p1[0] - p0[0], p1[1] - p0[1]];
  const len = Math.hypot(...d) || 1;
  const u: P = [d[0] / len, d[1] / len], v = perp(u);
  const pts = (s: number) => radii.map((r, i) => add(add(p0, u, (len * i) / (radii.length - 1)), v, r * s));
  const a = pts(1), b = pts(-1).reverse();
  const smooth = (q: P[]) => q.slice(1).map((pt, i) => {
    const m: P = [(q[i][0] + pt[0]) / 2, (q[i][1] + pt[1]) / 2];
    return i === 0 ? `L${n(m[0])} ${n(m[1])}` : `Q${n(q[i][0])} ${n(q[i][1])} ${n(m[0])} ${n(m[1])}`;
  }).join("") + `L${n(q[q.length - 1][0])} ${n(q[q.length - 1][1])}`;
  const r0 = radii[0], r1 = radii[radii.length - 1];
  return `<path d="M${n(a[0][0])} ${n(a[0][1])}${smooth(a)}A${r1} ${r1} 0 0 0 ${n(b[0][0])} ${n(b[0][1])}${smooth(b)}A${r0} ${r0} 0 0 0 ${n(a[0][0])} ${n(a[0][1])}Z" fill="${fill}" ${extra}/>`;
}
export const line = (a: P, b: P, w: number, c = C.steel, o = 1) =>
  `<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
export const circle = (c: P, r: number, fill: string, extra = "") => `<circle cx="${n(c[0])}" cy="${n(c[1])}" r="${r}" fill="${fill}" ${extra}/>`;
export const rect = (x: number, y: number, w: number, h: number, r = 8, fill = C.dark) => `<rect x="${n(x)}" y="${n(y)}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;

export function render(spec: Spec, pose: Pose) {
  const view = spec.view ?? "side";
  const j = solve(pose, view);
  const lvl = (m: Muscle) => (spec.primary.includes(m) ? 1 : spec.secondary?.includes(m) ? 0.42 : 0);
  /** muscle belly between two fractions of a segment, offset to one side */
  const belly = (m: Muscle, p0: P, p1: P, t0: number, t1: number, side: number, r: number[], dim = 1) => {
    const o = lvl(m) * dim; if (!o) return "";
    const a: P = [mix(p0[0], p1[0], t0), mix(p0[1], p1[1], t0)], b: P = [mix(p0[0], p1[0], t1), mix(p0[1], p1[1], t1)];
    const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
    const v = perp([(p1[0] - p0[0]) / l, (p1[1] - p0[1]) / l]);
    return taper(add(a, v, side), add(b, v, side), r, C.hot, `opacity="${o}"`);
  };
  const front = view === "front";
  const arm = (s: typeof j.near, far: boolean, sgn = 1) => {
    const c = far && !front ? C.far : C.near, dim = far && !front ? 0.4 : 1;
    return taper(s.elb, s.hand, [14, 15, 12, 9], c) + circle(s.hand, 12, c) + belly("forearms", s.elb, s.hand, 0.1, 0.6, 0, [8, 10, 6], dim)
      + taper(s.sho, s.elb, [22, 20, 18, 14], c)
      + (front ? belly("biceps", s.sho, s.elb, 0.35, 0.8, 0, [8, 12, 8], dim) + belly("triceps", s.sho, s.elb, 0.3, 0.8, -7 * sgn, [6, 9, 6], dim)
        : belly("biceps", s.sho, s.elb, 0.36, 0.84, 6, [7, 11, 7], dim) + belly("triceps", s.sho, s.elb, 0.3, 0.84, -7, [7, 11, 6], dim))
      + (lvl("shoulders") ? circle(add(s.sho, dir(0), 0), 21, C.hot, `opacity="${lvl("shoulders") * dim}"`) : "");
  };
  const leg = (s: typeof j.near, far: boolean) => {
    const c = far && !front ? C.far : C.near, dim = far && !front ? 0.4 : 1;
    const f = front ? dir(180) : dir(s.foot), toe = add(s.ank, f, front ? 12 : L.foot - 10);
    const heel = add(s.ank, f, front ? 0 : -10);
    const down = front ? ([0, 0] as P) : perp(f);
    const shoe = taper(add(heel, down, 9), add(toe, down, 11), front ? [14, 17, 16] : [11, 12, 9], far && !front ? C.shoeFar : C.shoe);
    const shortEnd: P = [mix(s.hip[0], s.knee[0], 0.5), mix(s.hip[1], s.knee[1], 0.5)];
    return shoe + taper(s.knee, s.ank, [18, 20, 16, 11, 10], c) + (front ? belly("calves", s.knee, s.ank, 0.1, 0.55, 0, [10, 15, 8], dim) : belly("calves", s.knee, s.ank, 0.06, 0.52, -8, [8, 13, 6], dim))
      + taper(s.hip, s.knee, [31, 30, 24, 18], c)
      + taper(s.hip, shortEnd, [33, 32, 29], far && !front ? "#242824" : C.shorts)
      + (front ? belly("quads", s.hip, s.knee, 0.28, 0.9, 0, [15, 19, 11], dim) + belly("hamstrings", s.hip, s.knee, 0.3, 0.85, 0, [12, 15, 9], dim)
        : belly("quads", s.hip, s.knee, 0.2, 0.92, 10, [12, 18, 9], dim) + belly("hamstrings", s.hip, s.knee, 0.26, 0.9, -11, [9, 15, 7], dim));
  };
  const tw = front ? { lo: [31, 31, 35], hi: [35, 46, 44] } : { lo: [30, 25, 28], hi: [28, 34, 26] };
  const neckTop = add(j.head, [j.neckBase[0] - j.head[0], j.neckBase[1] - j.head[1]], 0.3);
  const fwd = perp(dir(j.torsoA));
  let body = taper(j.neckBase, neckTop, [15, 13], C.head)
    + taper(j.hip, j.mid, tw.lo, C.torso) + taper(j.mid, j.neckBase, tw.hi, C.torso) + circle(j.mid, tw.lo[2], C.torso);
  if (front) {
    body += taper(j.far.sho, j.near.sho, [20, 26, 20], C.torso);
    const across = perp(dir(j.topA));
    for (const s of [1, -1]) {
      body += belly("back", add(j.mid, across, s * 20), add(j.neckBase, across, s * 30), 0, 0.85, 0, [8, 20, 17]);
      body += belly("chest", add(j.neckBase, across, s * 8), add(j.neckBase, across, s * 32), 0, 1, 0, [14, 15, 12]).replace("<path", `<path transform="translate(0 26)"`);
      body += belly("abs", add(j.hip, across, s * 10), add(j.mid, across, s * 10), 0.2, 1.1, 0, [7, 8, 8]);
    }
    body += taper(add(j.hip, dir(j.torsoA), 6), j.hip, [33, 34], C.shorts);
  } else {
    body += belly("chest", j.mid, j.neckBase, 0.12, 0.72, 17, [9, 17, 11]) + belly("back", j.mid, j.neckBase, -0.25, 0.75, -17, [7, 16, 13])
      + belly("lowerback", j.hip, j.mid, 0.3, 1, -15, [8, 10, 8]) + belly("abs", j.hip, j.mid, 0.25, 1.1, 14, [8, 11, 9])
      + taper(j.hip, add(j.hip, dir(j.torsoA), 14), [32, 29], C.shorts);
  }
  const headShape = `<ellipse cx="${n(j.head[0])}" cy="${n(j.head[1])}" rx="25" ry="31" fill="${C.head}" transform="rotate(${n(j.topA + (pose.neck ?? 0))} ${n(j.head[0])} ${n(j.head[1])})"/>`;
  const glute = !front && lvl("glutes") ? circle(add(add(j.hip, fwd, -13), dir(j.torsoA), -3), 23, C.hot, `opacity="${lvl("glutes")}"`) : "";
  const [cx, cy, z] = spec.camera ?? [480, 360, 1];
  const w = 960 / z, h = 720 / z;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720" viewBox="${cx - w / 2} ${cy - h / 2} ${w} ${h}">
<defs><radialGradient id="g" cx="50%" cy="46%" r="62%"><stop offset="0" stop-color="#262a25"/><stop offset="1" stop-color="${C.bg}"/></radialGradient></defs>
<rect x="-2000" y="-2000" width="5000" height="5000" fill="${C.bg}"/><rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" fill="url(#g)"/>
<rect x="-2000" y="640" width="5000" height="3" fill="${C.floor}"/>
${spec.behind?.(j, pose) ?? ""}
${front ? leg(j.far, true) + leg(j.near, false) + body + headShape + arm(j.far, true, -1) + arm(j.near, false)
    : arm(j.far, true) + leg(j.far, true) + (spec.between?.(j, pose) ?? "") + headShape + body + leg(j.near, false) + glute + arm(j.near, false)}
${spec.front?.(j, pose) ?? ""}
</svg>`;
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
function lerp<T>(a: T, b: T, t: number): T {
  if (typeof a === "number") return mix(a, b as number, t) as T;
  if (Array.isArray(a)) return a.map((v, i) => lerp(v, (b as unknown[])[i], t)) as T;
  if (a && typeof a === "object") return Object.fromEntries(Object.entries(a).map(([k, v]) => {
    const o = (b as Record<string, unknown>)[k];
    return [k, k === "bend" || o === undefined ? v : lerp(v, o, t)];
  })) as T;
  return a;
}
export const duration = (s: Spec) => s.cycle?.seconds ?? s.seq!.reduce((t, [, h, m]) => t + h + m, 0);
export function poseAt(spec: Spec, time: number): Pose {
  if (spec.cycle) return spec.cycle.fn((time / spec.cycle.seconds) % 1);
  let t = time % duration(spec);
  const seq = spec.seq!;
  for (let i = 0; i < seq.length; i++) {
    const [p, hold, move] = seq[i];
    if (t < hold) return p;
    t -= hold;
    if (t < move) return lerp(p, seq[(i + 1) % seq.length][0], ease(t / move));
    t -= move;
  }
  return seq[0][0];
}

/* ---------- equipment ---------- */
export const plate = (c: P, r = 58) => circle(c, r, "#0B0B0B", `fill-opacity=".55" stroke="${C.steel}" stroke-width="5"`) + circle(c, r * 0.62, "none", `stroke="#5b6158" stroke-width="2"`) + circle(c, 9, C.shoe);
export const bar = (r = 58) => (j: Joints) => plate(j.grip, r);
export const dbEnd = (c: P) => circle(c, 21, "#0B0B0B", `fill-opacity=".75" stroke="${C.steel}" stroke-width="5"`) + circle(c, 6, C.shoe);
export const dbSide = (c: P, a: number) => { const d = dir(a); return line(add(c, d, -26), add(c, d, 26), 8) + line(add(c, d, -30), add(c, d, -26), 30, C.shoe).replace(/round/, "butt") + [-1, 1].map((s) => line(add(add(c, d, s * 30), perp(d), -12), add(add(c, d, s * 30), perp(d), 12), 16, C.steel)).join(""); };
export const kettle = (c: P, a: number) => { const d = dir(a); return circle(add(c, d, 40), 27, "#0B0B0B", `stroke="${C.steel}" stroke-width="5"`) + circle(add(c, d, 8), 14, "none", `stroke="${C.steel}" stroke-width="7"`); };
export const tower = (x: number, y: number) => rect(x - 9, 60, 18, 580, 4) + circle([x, y], 12, C.steel) + circle([x, y], 4, C.bg);
export const cable = (from: P) => (j: Joints) => line(from, j.grip, 3) + line(add(j.grip, [0, 0]), j.grip, 16, C.shoe);
export const bench = (x: number, y: number, w: number) => rect(x, y, w, 20, 8, "#3a403a") + rect(x + 26, y + 20, 10, 640 - y - 20, 2) + rect(x + w - 36, y + 20, 10, 640 - y - 20, 2);
export const floorMat = (x: number, w: number) => rect(x, 634, w, 8, 4, "#4b5548");
export { C, L };
