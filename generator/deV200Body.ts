// The body of the DB V 200.0 (deV200.ts) on its skin (deV200Skin.ts): the nose with the silver trim's V, the door with the horns'
// slots, the grilled ovals over the lamp pairs, the two windscreens either side of one post, the walls with the cab doors in
// their handrails, the slatted windows, the engine rooms' panes and the grilles in the leaning band above, the skirt's
// recesses and the roof. Both ends and both sides are alike. Positions are measured on photographs through solved cameras
// (assets/db-v200/SOURCES.md). Metres, +X forward, +Y up, +Z right. No `node:` imports.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rect, roundRect } from "./czElectricKit.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import { CROWN, drawRoof, drawSkin, drawUnderside, facePoint, onFace, onWall, roofY, skinPoint, type P2 } from "./deV200Skin.ts";

/** The two silver trims' heights on the wall. */
export const LOW_TRIM: P2 = [1.39, 1.48], WAIST: P2 = [3.15, 3.22];
/** The upper trim's lower edge on the face [lateral, y], from the V's point out to the corner, and its width along it. */
export const VEE: readonly P2[] = [[0, 2.41], [0.13, 2.57], [0.3, 2.75], [0.5, 2.92], [0.72, 3.055], [0.95, 3.135], [1.17, 3.165], [1.4, 3.15]];
/** A windscreen's corners [lateral, y]: the inner and outer foot, the outer and inner head. */
export const SCREEN: readonly P2[] = [[0.105, 3.555], [1.188, 3.425], [0.966, 3.944], [0.105, 3.955]];
/** The face's lamps: the lateral place of their middles, and for each its height and half axes. */
export const LAMPS = { lat: 0.872, oval: { y: 2.124, a: 0.125, b: 0.235 }, tail: { y: 1.795, a: 0.108, b: 0.092 }, head: { y: 1.59, a: 0.132, b: 0.108 } } as const;
/** The wall's openings on the +X half, mirrored to the other: [rear, front] along x, [foot, head]. */
export const DOOR = { x: [5.277, 5.865], y: [1.48, 3.1] } as const;
export const SLATTED = { x: [3.78, 4.52], y: [2.405, 3.07] } as const;
export const PANE = { x: [0.68, 2.667], y: [2.388, 3.07] } as const;
export const GRILLES = { y: [3.3, 3.905], single: [3.79, 4.54], double: [0.765, 2.617] } as const;
/** The cab's side windows: the pair ahead of the post with its raked front edge, and the single one behind. */
export const CAB = { y: [3.312, 3.942], rear: 5.92, foot: 7.4, head: 7.165, post: 6.47, back: [5.255, 5.81] } as const;

export interface Look {
  /** Where the nose door's handle and the bracket stand: the reader's right (1) or left (-1). */
  grip: 1 | -1;
  /** The grilled ovals of the series engines, which the pre-series had not. */
  ovals: boolean;
  /** The DB emblem over the nose number; without it the number stands higher. */
  emblem: boolean;
  number: string;
  /** The material of the pointed field under the windscreens, where it is not the hood's. */
  vee?: string;
}

const INK: LetterStyle = { width: 0.62, weight: 0.17, gap: 0.2 };
const RAISED: LetterStyle = { width: 0.72, weight: 0.15, gap: 1.17 };

type Polys = ReadonlyArray<readonly P2[]>;
type Put = (mat: string, polys: Polys, d: number) => void;

const triples = (t: ReadonlyArray<readonly [number, number]>): P2[][] => {
  const out: P2[][] = [];
  for (let i = 0; i + 2 < t.length; i += 3) out.push([[t[i]![0], t[i]![1]], [t[i + 1]![0], t[i + 1]![1]], [t[i + 2]![0], t[i + 2]![1]]]);
  return out;
};
/** A convex outline with rounded corners. */
function rounded(q: readonly P2[], r: number, n = 3): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < q.length; i++) {
    const p = q[i]!, a = q[(i + q.length - 1) % q.length]!, b = q[(i + 1) % q.length]!;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ra = Math.min(r, la / 2), rb = Math.min(r, lb / 2);
    const s: P2 = [p[0] + ((a[0] - p[0]) * ra) / la, p[1] + ((a[1] - p[1]) * ra) / la], t: P2 = [p[0] + ((b[0] - p[0]) * rb) / lb, p[1] + ((b[1] - p[1]) * rb) / lb];
    for (let k = 0; k <= n; k++) {
      const u = k / n, v = 1 - u;
      out.push([v * v * s[0] + 2 * u * v * p[0] + u * u * t[0], v * v * s[1] + 2 * u * v * p[1] + u * u * t[1]]);
    }
  }
  return out;
}
/** A convex counter-clockwise outline drawn in by g. */
function inset(q: readonly P2[], g: number): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < q.length; i++) {
    const a = q[(i + q.length - 1) % q.length]!, p = q[i]!, b = q[(i + 1) % q.length]!;
    const la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const n1: P2 = [-(p[1] - a[1]) / la, (p[0] - a[0]) / la], n2: P2 = [-(b[1] - p[1]) / lb, (b[0] - p[0]) / lb], k = g / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
    out.push([p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k]);
  }
  return out;
}
const mirrored = (q: readonly P2[]): P2[] => { const out: P2[] = []; for (let i = q.length - 1; i >= 0; i--) out.push([-q[i]![0], q[i]![1]]); return out; };
const box = (a: number, b: number, c: number, d: number): P2[] => [[a, c], [b, c], [b, d], [a, d]];
const soft = (a: number, b: number, c: number, d: number, r: number, n = 2): P2[] => roundRect(a, b, c, d, r, n).map(([u, v]): P2 => [u, v]);
const oval = (u: number, v: number, a: number, b: number, n = 10): P2[] => { const out: P2[] = []; for (let i = 0; i < n; i++) { const t = (2 * Math.PI * i) / n; out.push([u + a * Math.cos(t), v + b * Math.sin(t)]); } return out; };
/** A polygon of the +X half as the half at end e shows it. */
const at = (e: number, q: readonly P2[]): P2[] => (e > 0 ? q.map((p): P2 => [p[0], p[1]]) : mirrored(q));

/** The DB's old emblem, h high about (u, v): the rounded frame and the two serifed letters; k the reader's right. */
function emblem(put: Put, ground: string, ink: string, u: number, v: number, k: number, h: number): void {
  const w = h * 1.5, place = (q: readonly P2[]): P2[] => (k > 0 ? q : mirrored(q)).map(([a, b]): P2 => [u + a, v + b]);
  const plate = (g: number, r: number): P2[] => place(soft(-w / 2 + g, w / 2 - g, -h / 2 + g, h / 2 - g, r, 3));
  put(ink, [plate(0, h * 0.2)], 0.004);
  put(ground, [plate(h * 0.11, h * 0.12)], 0.008);
  const H = h * 0.52, b = H * 0.22, t = H * 0.13, polys: P2[][] = [];
  const bowl = (x: number, y0: number, y1: number, reach: number, n: number): void => {
    const r = Math.min((y1 - y0) / 2, reach), cx = x + reach - r, cy = (y0 + y1) / 2, hy = (y1 - y0) / 2;
    const o: P2[] = [[x, y1]], i: P2[] = [[x, y1 - t]];
    for (let j = 0; j <= n; j++) {
      const th = Math.PI / 2 - (j * Math.PI) / n;
      o.push([cx + r * Math.cos(th), cy + hy * Math.sin(th)]);
      i.push([cx + Math.max(0, r - b) * Math.cos(th), cy + (hy - t) * Math.sin(th)]);
    }
    o.push([x, y0]); i.push([x, y0 + t]);
    for (let j = 0; j + 1 < o.length; j++) polys.push([o[j]!, i[j]!, i[j + 1]!, o[j + 1]!]);
  };
  const stem = (x: number): void => { polys.push(box(x, x + b, -H / 2, H / 2)); for (const y of [-H / 2, H / 2 - t]) polys.push(box(x - b * 0.5, x, y, y + t)); };
  const x0 = -H * 0.84, x1 = H * 0.13;
  stem(x0); bowl(x0 + b, -H / 2, H / 2, H * 0.58, 5);
  stem(x1); bowl(x1 + b, -t / 2, H / 2, H * 0.46, 4); bowl(x1 + b, -H / 2, t / 2, H * 0.52, 4);
  put(ink, polys.map((q) => place(q)), 0.012);
}
function lettering(put: Put, mat: string, text: string, u: number, v: number, h: number, k: number, d: number, style: LetterStyle = INK): void {
  put(mat, triples(letters(text, u - (k * wordWidth(text, h, style)) / 2, v - h / 2, h, k < 0, style)), d);
}

// --- the nose -------------------------------------------------------------------------------------

function face(m: MeshBuilder, e: number, look: Look): void {
  const low: Put = (mat, polys, d) => onFace(m, e, false, mat, polys, d), up: Put = (mat, polys, d) => onFace(m, e, true, mat, polys, d);
  const bar = (mat: string, pts: ReadonlyArray<readonly [number, number, number]>, r: number, n = 4, high = false): void => {
    for (let i = 1; i < pts.length; i++) {
      // each piece runs a little past the bend, so that the pieces close there
      const [a, b] = [pts[i - 1]!, pts[i]!], p = facePoint(e, high, a[0], a[1], a[2]), q = facePoint(e, high, b[0], b[1], b[2]);
      const g = (r * 0.6) / Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      m.rod(mat, p, [q[0] + (q[0] - p[0]) * g, q[1] + (q[1] - p[1]) * g, q[2] + (q[2] - p[2]) * g], r, n, high);
    }
  };
  const vee = look.vee ?? "upper";
  /** An upright bow handle standing off the face. */
  const handle = (mat: string, u: number, y0: number, y1: number, off: number, r: number): void => bar(mat, [[u, y0, -0.01], [u, y0 + 0.03, off], [u, y1 - 0.03, off], [u, y1, -0.01]], r);
  m.scope("hood and trim", () => {
    for (let i = 1; i < VEE.length; i++) {
      const [[u0, y0], [u1, y1]] = [VEE[i - 1]!, VEE[i]!], g0 = trimWidth(i - 1), g1 = trimWidth(i);
      for (const k of [1, -1]) {
        const lay = (mat: string, q: readonly P2[], d: number): void => low(mat, [k > 0 ? q : mirrored(q)], d);
        lay("trim", [[u0, y0], [u1, y1], [u1, y1 + g1], [u0, y0 + g0]], 0.004);
        lay(vee, [[u0, y0 + g0], [u1, y1 + g1], [u1, 3.6], [u0, 3.6]], 0.004);
      }
    }
  });
  m.scope("windscreens", () => {
    for (const k of [1, -1]) {
      const q = k > 0 ? SCREEN : mirrored(SCREEN), foot = inset(q, 0.012);
      up("rubber", [rounded(inset(q, -0.012), 0.1, 3)], 0.004);
      up("glass", [rounded(foot, 0.085, 3)], 0.009);
      up("wiperRest", [[[k * 0.42, 3.59], [k * 0.62, 3.565], [k * 0.62, 3.58], [k * 0.42, 3.605]]], 0.014);
    }
  });
  m.scope("wipers", () => {
    // hung over each pane's head, the arm down across it
    for (const k of [1, -1]) {
      bar("wiper", [[k * 0.6, 3.95, -0.01], [k * 0.59, 3.93, 0.035], [k * 0.42, 3.75, 0.035]], 0.013, 4, true);
      bar("wiper", [[k * 0.53, 3.85, 0.02], [k * 0.31, 3.62, 0.02]], 0.011, 4, true);
    }
  });
  m.scope("flashes", () => {
    const bolt = (u: number, y: number): P2[][] => [[[u + 0.03, y + 0.075], [u - 0.035, y - 0.01], [u, y - 0.01]], [[u - 0.005, y + 0.012], [u + 0.035, y + 0.012], [u - 0.03, y - 0.075]]].map((q) => q.map(([a, b]): P2 => [a!, b!]));
    up("flash", bolt(0, 3.8), 0.006);
    low("flash", bolt(0, 3.2), 0.009);
  });
  m.scope("hood handles", () => {
    bar("trim", [[-0.17, 3.33, -0.01], [-0.16, 3.34, 0.07], [0.16, 3.34, 0.07], [0.17, 3.33, -0.01]], 0.013);
    handle("trim", 0, 2.63, 2.95, 0.075, 0.017);
    m.rod("wiper", facePoint(e, false, 0, 3.1, -0.01), facePoint(e, false, 0, 3.1, 0.07), 0.022, 5);
  });
  m.scope("nose door", () => {
    const [a, y0, y1] = [0.485, LOW_TRIM[0], 2.376], g = 0.011, r = 0.11;
    const seam: P2[][] = [box(-a, -a + g, LOW_TRIM[1], y1 - r), box(a - g, a, LOW_TRIM[1], y1 - r), box(-a + r, a - r, y1 - g, y1)];
    for (const k of [1, -1]) for (let i = 0; i < 3; i++) {
      const p = (i * Math.PI) / 6, q = ((i + 1) * Math.PI) / 6, on = (t: number, d: number): P2 => [k * (a - r + (r - d) * Math.cos(t)), y1 - r + (r - d) * Math.sin(t)];
      seam.push([on(p, 0), on(q, 0), on(q, g), on(p, g)]);
    }
    low("bodySeam", seam, 0.005);
    low("trimSeam", [box(-a, -a + 0.01, y0, LOW_TRIM[1]), box(a - 0.01, a, y0, LOW_TRIM[1])], 0.004);
    // the horns' slots under their raised lips, two pairs, and the vents at the door's foot
    for (const k of [1, -1]) {
      for (const y of [2.285, 2.205]) { lip(m, e, k * 0.215, y, 0.165); low("hollow", [box(k * 0.215 - 0.155, k * 0.215 + 0.155, y - 0.034, y - 0.01)], 0.006); }
      lip(m, e, k * 0.215, 1.545, 0.16);
      for (const y of [1.56, 2.16]) low("bodyShade", [box(k * (a + 0.0) - 0.025, k * (a + 0.0) + 0.025, y - 0.035, y + 0.035)], 0.009);
    }
    handle("body", look.grip * 0.6, 1.97, 2.29, 0.06, 0.014);
    handle("body", look.grip * 0.44, 1.76, 1.95, 0.045, 0.011);
  });
  m.scope("bracket", () => {
    const u = -0.37;
    m.rod("bracket", facePoint(e, false, u, 2.62, -0.01), facePoint(e, false, u, 2.62, 0.05), 0.045, 6);
    m.rod("body", facePoint(e, false, u, 2.6, 0.04), facePoint(e, false, u, 2.6, 0.085), 0.032, 6);
  });
  m.scope("grips", () => { for (const k of [1, -1]) handle("trim", k * 1.23, 1.6, 1.95, 0.085, 0.016); });
  m.scope("number", () => {
    if (look.emblem) emblem(low, "body", "white", 0, 1.925, 1, 0.23);
    lettering(low, "white", look.number, look.emblem ? 0.015 : 0, look.emblem ? 1.68 : 2.05, look.emblem ? 0.135 : 0.15, 1, 0.006);
  });
  for (const k of [1, -1])
    m.scope(k > 0 ? "lamps right" : "lamps left", () => {
      const L = LAMPS;
      if (look.ovals) grilled(m, e, k * L.lat, L.oval.y, L.oval.a, L.oval.b);
      lamp(m, e, k * L.lat, L.tail.y, L.tail.a, L.tail.b, "lampRed", 0.62);
      lamp(m, e, k * L.lat, L.head.y, L.head.a, L.head.b, "lampHead", 0.68);
    });
}
/** The trim's width measured upright, growing where the V is steep. */
const trimWidth = (i: number): number => {
  const a = VEE[Math.max(0, i - 1)]!, b = VEE[Math.min(VEE.length - 1, i + 1)]!, s = i === 0 ? 1.13 : (b[1] - a[1]) / (b[0] - a[0]);
  return 0.07 * Math.hypot(1, s);
};
/** A pressed lip over a slot in the nose door. */
function lip(m: MeshBuilder, e: number, u: number, y: number, half: number): void {
  const P = (a: number, v: number, d: number): Vec3 => facePoint(e, false, a, v, d);
  for (const [a, b] of [[u - half, u], [u, u + half]] as P2[]) {
    m.facets("body", [P(a, y + 0.022, 0), P(b, y + 0.022, 0), P(b, y - 0.012, 0.028), P(a, y + 0.022, 0), P(b, y - 0.012, 0.028), P(a, y - 0.012, 0.028)], [e, 0.8, 0]);
    m.facets("bodyShade", [P(a, y - 0.012, 0.028), P(b, y - 0.012, 0.028), P(b, y - 0.018, 0), P(a, y - 0.012, 0.028), P(b, y - 0.018, 0), P(a, y - 0.018, 0)], [0, -1, 0]);
  }
}
/** A closed ring of the face's points: its wall from the skin out to d, and its front between the two outlines. */
function collar(m: MeshBuilder, e: number, mat: string, o: readonly P2[], i: readonly P2[], d: number, dish: number): void {
  const P = (q: P2, h: number): Vec3 => facePoint(e, false, q[0], q[1], h), n = o.length;
  let [cu, cy] = [0, 0];
  for (const q of o) { cu += q[0] / n; cy += q[1] / n; }
  const c = P([cu, cy], 0), front = facePoint(e, false, cu, cy, 1), dir: Vec3 = [front[0] - c[0], front[1] - c[1], front[2] - c[2]];
  for (let k = 0; k < n; k++) {
    const [a, b, f, g] = [o[k]!, o[(k + 1) % n]!, i[(k + 1) % n]!, i[k]!], w = P([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 0);
    const out: Vec3 = [w[0] - c[0], w[1] - c[1], w[2] - c[2]];
    m.facets(mat, [P(a, -0.01), P(b, -0.01), P(b, d), P(a, -0.01), P(b, d), P(a, d)], out);
    m.facets(mat, [P(a, d), P(b, d), P(f, d), P(a, d), P(f, d), P(g, d)], dir);
    if (d > dish + 0.03) m.facets(mat, [P(g, d), P(f, d), P(f, dish), P(g, d), P(f, dish), P(g, dish)], [-out[0], -out[1], -out[2]]);
  }
}
function lamp(m: MeshBuilder, e: number, u: number, y: number, a: number, b: number, lens: string, open: number): void {
  const i = oval(u, y, a * open, b * open);
  collar(m, e, "trim", oval(u, y, a, b), i, 0.05, 0.006);
  onFace(m, e, false, "hollow", [oval(u, y, a * open * 1.02, b * open * 1.02)], 0.004);
  onFace(m, e, false, lens, [oval(u, y, a * open * 0.86, b * open * 0.86)], 0.012);
}
/** The upright oval over the lamps: a dark grille in a dark rim. */
function grilled(m: MeshBuilder, e: number, u: number, y: number, a: number, b: number): void {
  const q = (g: number): P2[] => soft(u - a + g, u + a - g, y - b + g, y + b - g, a - g, 4);
  collar(m, e, "ovalRim", q(0), q(0.024), 0.022, 0.006);
  onFace(m, e, false, "ovalField", [q(0.02)], 0.017);
  const bars: P2[][] = [];
  for (let k = -3; k <= 3; k++) { const w = 0.0045, h = b - 0.03 - a + Math.sqrt(Math.max(0, (a - 0.03) ** 2 - (k * 0.026) ** 2)); bars.push(box(u + k * 0.026 - w, u + k * 0.026 + w, y - h, y + h)); }
  onFace(m, e, false, "ovalBar", bars, 0.021);
}

// --- the walls ----------------------------------------------------------------------------------------

function wall(m: MeshBuilder, s: number): void {
  const low: Put = (mat, polys, d) => onWall(m, s, false, mat, polys, d), up: Put = (mat, polys, d) => onWall(m, s, true, mat, polys, d);
  const P = (e: number, x: number, y: number, d: number): Vec3 => skinPoint("wall", e, s, false, x, y, d);
  m.scope("waist trim", () => low("trim", [box(-7.92, 7.92, WAIST[0], WAIST[1])], 0.004));
  for (const e of [1, -1]) {
    m.scope(e > 0 ? "front door" : "rear door", () => {
      const [x0, x1] = DOOR.x, [y0, y1] = DOOR.y, g = 0.01;
      low("bodySeam", [box(x0, x0 + g, y0, y1 - 0.1), box(x1 - g, x1, y0, y1 - 0.1), box(x0, x1, 1.51, 1.518)].map((q) => at(e, q)), 0.004);
      // the drip rail bent over the door's head
      const rail: P2[] = [[x0 - 0.02, y1 - 0.17], [x0 - 0.02, y1 - 0.08], [x0 + 0.05, y1 - 0.01], [x1 - 0.05, y1 - 0.01], [x1 + 0.02, y1 - 0.08], [x1 + 0.02, y1 - 0.17]];
      for (let i = 1; i < rail.length; i++) m.rod("trim", P(e, rail[i - 1]![0], rail[i - 1]![1], i === 1 ? -0.02 : 0.014), P(e, rail[i]![0], rail[i]![1], i === rail.length - 1 ? -0.02 : 0.014), 0.017, 4, false);
      // the handrails, each in its niche beside the door
      for (const [x, k] of [[x0 - 0.075, -1], [x1 + 0.055, 1]] as P2[]) {
        low("bodyShade", [at(e, box(x - 0.045, x + 0.045, y0 + 0.01, 2.54))], 0.004);
        m.rod("trim", P(e, x, y0 + 0.02, 0.022), P(e, x, 2.47, 0.022), 0.02, 4);
        m.rod("trim", P(e, x, 2.46, 0.022), P(e, x + k * 0.03, 2.53, -0.005), 0.018, 4, false);
      }
      low("trim", [at(e, soft(x1 - 0.17, x1 - 0.115, 1.98, 2.22, 0.026, 2))], 0.005);
      m.rod("trim", P(e, x1 - 0.14, 2.15, 0.03), P(e, x1 - 0.27, 2.2, 0.03), 0.014, 4);
      lettering(low, "white", e > 0 ? "1" : "2", e * 5.55, 1.74, 0.14, s, 0.005);
    });
    m.scope(e > 0 ? "front slatted window" : "rear slatted window", () => {
      const [x0, x1] = SLATTED.x, [y0, y1] = SLATTED.y, q = (g: number, r: number): P2[] => at(e, soft(x0 + g, x1 - g, y0 + g, y1 - g, r, 3));
      low("rubber", [q(-0.02, 0.11)], 0.004);
      low("trim", [q(0, 0.1)], 0.008);
      low("glass", [q(0.035, 0.075)], 0.012);
      low("trim", [1, 2, 3, 4].map((i) => { const y = y0 + ((y1 - y0) * i) / 5; return at(e, box(x0 + 0.03, x1 - 0.03, y - 0.021, y + 0.021)); }), 0.018);
    });
    m.scope(e > 0 ? "front engine room pane" : "rear engine room pane", () => {
      const q = (g: number, r: number): P2[] => at(e, soft(PANE.x[0] + g, PANE.x[1] - g, PANE.y[0] + g, PANE.y[1] - g, r, 3));
      low("paneRim", [q(0, 0.1)], 0.004);
      low("rubber", [q(0.03, 0.08)], 0.008);
      low("glass", [q(0.042, 0.07)], 0.012);
    });
    m.scope(e > 0 ? "front grilles" : "rear grilles", () => {
      const [y0, y1] = GRILLES.y;
      const slats = (a: number, b: number, n: number): void => {
        up("hollow", [at(e, box(a, b, y0, y1))], 0.004);
        const bars: P2[][] = [];
        for (let i = 0; i < n; i++) { const y = y0 + ((y1 - y0) * (i + 0.5)) / n; bars.push(at(e, box(a + 0.015, b - 0.015, y - 0.011, y + 0.011))); }
        up("slat", bars, 0.009);
      };
      slats(GRILLES.single[0], GRILLES.single[1], 13);
      const [a, b] = GRILLES.double, mid = (a + b) / 2;
      // the radiators' coarse mesh in two frames
      for (const [c, d] of [[a, mid - 0.018], [mid + 0.018, b]] as P2[]) {
        slats(c, d, 8);
        up("slatPost", [1, 2, 3, 4].map((i) => { const x = c + ((d - c) * i) / 5; return at(e, box(x - 0.008, x + 0.008, y0, y1)); }), 0.013);
      }
    });
    m.scope(e > 0 ? "front cab windows" : "rear cab windows", () => {
      const [y0, y1] = CAB.y, q: P2[] = [[CAB.rear, y0], [CAB.foot, y0], [CAB.head, y1], [CAB.rear, y1]], b: P2[] = box(CAB.back[0], CAB.back[1], y0, y1);
      for (const o of [q, b]) {
        up("trim", [at(e, rounded(o, 0.1, 3))], 0.004);
        up("rubber", [at(e, rounded(inset(o, 0.034), 0.075, 3))], 0.008);
        up("glass", [at(e, rounded(inset(o, 0.046), 0.065, 3))], 0.012);
      }
      up("trim", [at(e, box(CAB.post - 0.018, CAB.post + 0.018, y0 + 0.03, y1 - 0.03))], 0.017);
    });
    m.scope(e > 0 ? "front hatch" : "rear hatch", () => {
      const g = 0.009, [a, b, y] = [6.66, 7.43, 1.98];
      low("bodySeam", [box(a, a + g, LOW_TRIM[1], y), box(b - g, b, LOW_TRIM[1], y), box(a, b, y - g, y)].map((q) => at(e, q)), 0.004);
      for (const x of [6.9, 7.2]) { low("bodyShade", [at(e, box(x - 0.012, x + 0.012, 1.62, 1.86))], 0.004); low("hollow", [at(e, box(x - 0.055, x + 0.055, 1.515, 1.585))], 0.005); }
      low("trimSeam", [box(a, a + g, LOW_TRIM[0], LOW_TRIM[1]), box(b - g, b, LOW_TRIM[0], LOW_TRIM[1])].map((q) => at(e, q)), 0.004);
    });
    // the jacking eyes over the trim, and the slots under them
    m.scope("eyes", () => {
      low("hollow", [at(e, box(2.41, 2.51, 1.485, 1.73)), at(e, box(2.41, 2.5, 0.95, 1.2))], 0.005);
      low("eye", [at(e, box(2.43, 2.49, 1.73, 1.8))], 0.005);
      low("lampRed", [at(e, box(2.435, 2.485, 1.5, 1.58))], 0.009);
    });
    m.scope("skirt fittings", () => {
      // the step's recess under the door, the sand fillers' and sockets' covers
      low("hollow", [at(e, box(5.24, 5.7, 0.975, 1.165))], 0.005);
      low("stepEdge", [at(e, box(5.24, 5.7, 0.955, 0.985))], 0.009);
      for (const [x, w] of [[7.62, 0.16], [3.27, 0.11]] as P2[]) {
        low("skirtSeam", [at(e, soft(x - w, x + w, 1.12, 1.32, 0.02, 1))], 0.004);
        low("skirt", [at(e, soft(x - w + 0.012, x + w - 0.012, 1.132, 1.308, 0.015, 1))], 0.007);
        low("label", [at(e, box(x - 0.02, x + 0.02, 1.2, 1.27))], 0.011);
      }
      low("skirtSeam", [at(e, box(7.6, 9, 0.893, 0.904))], 0.004);
      const rows: P2[][] = [];
      for (const x of [0.35, 0.75, 1.45]) for (let i = 0; i < 4; i++) rows.push(at(e, box(x, x + 0.1 + 0.05 * ((i + (x > 1 ? 1 : 0)) % 3), 1.05 + i * 0.05, 1.068 + i * 0.05)));
      low("label", rows, 0.005);
    });
  }
  m.scope("lettering", () => lettering(low, "trimLetter", "DEUTSCHE BUNDESBAHN", -0.05 * s, 2.03, 0.19, s, 0.012, RAISED));
}

// --- the roof -----------------------------------------------------------------------------------------------

function roof(m: MeshBuilder): void {
  m.scope("dome", () => drawRoof(m, "roof"));
  const on = (x: number, z: number, d: number): Vec3 => [x, roofY(z) + d, z];
  for (const e of [1, -1])
    m.scope(e > 0 ? "front roof equipment" : "rear roof equipment", () => {
      const v = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      m.scope("top lamp", () => {
        const y = 4.035, r = 0.083, x = 7.55;
        m.sweep("roof", "x", ngon(12, r + 0.03, 0, 0, y), v(x - 0.45, x - 0.05)[0], ngon(12, r + 0.03, 0, 0, y), v(x - 0.45, x - 0.05)[1]);
        m.tube("trim", "x", 0, y, r + 0.035, r, ...v(x - 0.05, x), 14);
        const lens = ngon(14, r, 0, 0, y), pts: Vec3[] = [];
        for (let i = 1; i + 1 < lens.length; i++) for (const q of [lens[0]!, lens[i]!, lens[i + 1]!]) pts.push([e * (x - 0.018), q[1], q[0]]);
        m.facets("lampHead", pts, [e, 0, 0]);
      });
      m.scope("whistle", () => m.loft("whistle", ngon(8, 0.026, 0, e * 7.1, 0), 4.1, ngon(8, 0.02, 0, e * 7.1, 0), 4.31));
      m.scope("ventilator", () => {
        for (const x of [5.55, 5.88]) m.loft("roof", ngon(10, 0.16, 0, e * x, 0), CROWN - 0.02, ngon(10, 0.1, 0, e * x, 0), 4.29);
        m.sweep("roof", "x", roundRect(-0.07, 0.07, CROWN - 0.03, 4.27, 0.04, 1), v(5.55, 5.88)[0], roundRect(-0.07, 0.07, CROWN - 0.03, 4.27, 0.04, 1), v(5.55, 5.88)[1]);
      });
      m.scope("exhaust", () => {
        // a low square cowl with a dark mouth over each engine
        m.loft("exhaust", rect(e * 3.95 - 0.36, -0.36, e * 3.95 + 0.36, 0.36).reverse(), CROWN - 0.06, rect(e * 3.95 - 0.27, -0.27, e * 3.95 + 0.27, 0.27).reverse(), 4.31);
        m.cap("hollow", rect(e * 3.95 - 0.21, -0.21, e * 3.95 + 0.21, 0.21).reverse(), 4.314);
        m.emit("smoke", [e * 3.95, 4.32, 0], 0.19);
      });
      m.scope("fan", () => {
        const x = e * 1.62, r = 0.62, top = 4.225;
        m.loft("roof", ngon(16, r + 0.05, 0, x, 0), 4.07, ngon(16, r, 0, x, 0), top, false);
        m.cap("hollow", ngon(16, r, 0, x, 0), top);
        const ring = ngon(16, r, 0, x, 0), inner = ngon(16, r - 0.045, 0, x, 0), pts: Vec3[] = [];
        for (let i = 0; i < 16; i++) { const j = (i + 1) % 16, y = top + 0.004; pts.push([ring[i]![0], y, ring[i]![1]], [ring[j]![0], y, ring[j]![1]], [inner[j]![0], y, inner[j]![1]], [ring[i]![0], y, ring[i]![1]], [inner[j]![0], y, inner[j]![1]], [inner[i]![0], y, inner[i]![1]]); }
        m.facets("roof", pts, [0, 1, 0]);
        for (let k = -2; k <= 2; k++) { const h = Math.sqrt((r - 0.05) ** 2 - (k * 0.2) ** 2); m.cap("roofBar", rect(x + k * 0.2 - 0.014, -h, x + k * 0.2 + 0.014, h).reverse(), top + 0.008); }
        m.prism("roof", ngon(10, 0.13, 0, x, 0), top + 0.002, top + 0.03);
      });
      // the lifting bows and the joints of the removable roof
      m.scope("bows and joints", () => {
        for (const s of [1, -1]) {
          for (const x of [6.35, 4.75, 2.85]) { m.rod("roofBar", on(e * (x - 0.17), s * 0.5, 0.03), on(e * (x + 0.17), s * 0.5, 0.03), 0.013, 4); }
          for (const x of [5.05, 2.62]) for (const [a, b] of [[0.13, 0.36], [0.36, 0.63], [0.63, 0.86], [0.86, 1.02]] as P2[])
            m.facets("roofBar", [on(e * x, s * a, 0.004), on(e * (x + 0.016), s * a, 0.004), on(e * (x + 0.016), s * b, 0.004), on(e * x, s * a, 0.004), on(e * (x + 0.016), s * b, 0.004), on(e * x, s * b, 0.004)], [0, 1, 0]);
        }
      });
    });
  m.scope("middle hatch", () => { const q: Ring = rect(-0.42, -0.3, 0.42, 0.3).reverse(); m.loft("roof", q, CROWN - 0.05, rect(-0.39, -0.27, 0.39, 0.27).reverse(), CROWN + 0.05); });
}

export function v200Body(m: MeshBuilder, look: Look): void {
  m.scope("skin", () => drawSkin(m, [[0, LOW_TRIM[0], "skirt"], [LOW_TRIM[0], LOW_TRIM[1], "trim"], [LOW_TRIM[1], WAIST[1], "body"], [WAIST[1], 9, "upper"]], "upper"));
  m.scope("underside", () => drawUnderside(m, "underframe"));
  for (const e of [1, -1]) m.scope(e > 0 ? "front face" : "rear face", () => face(m, e, look));
  for (const s of [1, -1]) m.scope(s > 0 ? "right wall" : "left wall", () => wall(m, s));
  m.scope("roof", () => roof(m));
}
