// The body of the OBB 1040 (obb1040.ts), measured on photographs of 1040 013 and
// 009 (assets/obb-1040/SOURCES.md, "Measurements"): upright ends in a slight V with
// wide rounded corners, two low windscreens well under a dark domed roof, big round
// headlamps on red drums, one round lamp on the roof, the emblem and the number on
// the nose, a cream line right round, six louvre panels and two windows a side, and
// the cab doors between long handrails. Metres, +X forward, +Y up, +Z right.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { drawCabFace, type FaceRect, type SeriesCabFace } from "./seriesCab.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import { letters, wordWidth } from "./letters.ts";

/** The nose's tip, how far back of it the face meets the straight cab side, and the cab's foot. */
export const TIP = 5.75, JOIN = 1.25, FOOT = 1.62;
/** The cream line, the red's top edge under the roof, the roof's crown. */
export const STRIPE = [2.573, 2.68] as const, EAVES = 3.7, CROWN = 3.91;
/** The machine room: its half width, foot, the crease over which the side leans in, and half its length. */
export const HALF = 1.484, ROOM_FOOT = 1.56, CREASE = 3.46, ROOM = 3.6;
/** The cabs stand inside the machine room's sides. */
export const CAB_HALF = 1.42;
/** How much narrower than at the door the cab is where its corners begin. */
const TAPER = 0.05;
const CAB: Pt[] = [[FOOT, CAB_HALF], [EAVES, CAB_HALF], [3.76, 1.38], [3.83, 1.2], [3.885, 0.8], [CROWN, 0.4]];
const ROOM_SECTION: Pt[] = [[ROOM_FOOT, HALF], [CREASE, HALF], [EAVES + 0.02, 1.4], [3.785, 1.33], [3.845, 1.12], [3.895, 0.72], [CROWN + 0.005, 0.4]];

/** The windscreens on the face, by the viewer's right: lateral span, foot and head; a black rubber frame round each. */
export const SCREEN = { lat: [0.1, 0.95], y: [2.86, 3.55], r: 0.08 } as const;
/** The headlamps: |z|, height, the red drum's radius, the chrome rim's and the lens's. */
export const LAMP = { z: 0.772, y: 2.03, drum: 0.235, rim: 0.212, lens: 0.16, x: 5.77 } as const;
/** The lamp on the roof: its lens plane, height and radius. */
export const ROOF_LAMP = { x: 5.7, y: 3.875, r: 0.135 } as const;

/** The V in plan: metres back per metre from the centre line, by height. */
const vee = (y: number): number => 0.13 + 0.034 * Math.min(1, Math.max(0, (y - 2.86) / 0.69));
/** The face's centre line, d behind the tip; no knee on an edge of the stripe, which would leave slivers there. */
export const PROFILE: Pt[] = [[FOOT, 0], [2.7, 0], [2.86, 0.043], [3.55, 0.118], [EAVES, 0.135], [3.76, 0.17], [3.83, 0.29], [3.885, 0.55], [CROWN, 0.95]];

const FRAMES: FaceRect[] = [-1, 1].map((s): FaceRect => ({ lat: s > 0 ? [SCREEN.lat[0] - 0.035, SCREEN.lat[1] + 0.035] : [-SCREEN.lat[1] - 0.035, -SCREEN.lat[0] + 0.035], y: [SCREEN.y[0] - 0.035, SCREEN.y[1] + 0.035], r: SCREEN.r + 0.03, mat: "rubber" }));
const PANES: FaceRect[] = [-1, 1].map((s): FaceRect => ({ lat: s > 0 ? [SCREEN.lat[0], SCREEN.lat[1]] : [-SCREEN.lat[1], -SCREEN.lat[0]], y: [SCREEN.y[0], SCREEN.y[1]], r: SCREEN.r, mat: "glass" }));

/** The number's strokes: broad and close, as painted. */
const INK = { width: 0.84, weight: 0.18, gap: 0.2 };

/** A convex polygon's part right (k = 1) or left (k = -1) of the nose's crease. */
function half(poly: readonly Pt[], k: number): Pt[] {
  const out: Pt[] = [];
  poly.forEach((q, i) => {
    const r = poly[(i + 1) % poly.length]!, a = k * q[0] >= 0, b = k * r[0] >= 0;
    if (a) out.push(q);
    if (a !== b) out.push([0, q[1] + ((0 - q[0]) / (r[0] - q[0])) * (r[1] - q[1])]);
  });
  return out;
}
const fan = (poly: readonly Pt[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!);
  return out;
};
/**
 * The OBB emblem as painted here, traced on the nose of 1040 013 (photo-1040-013-front.jpg): a hook
 * round a small open bow, as convex pieces on a height of 1; the other hook is it turned half round.
 */
const HOOK: ReadonlyArray<readonly Pt[]> = [
  [[-0.49, -0.072], [-0.1, -0.072], [-0.111, 0.004], [-0.485, 0.062]],
  [[-0.485, 0.062], [-0.111, 0.004], [-0.082, 0.079], [-0.437, 0.225]],
  [[-0.437, 0.225], [-0.082, 0.079], [-0.35, 0.354]],
  [[-0.35, 0.354], [-0.082, 0.079], [0.006, 0.132], [-0.222, 0.447]],
  [[-0.222, 0.447], [0.006, 0.132], [-0.058, 0.5]],
  [[-0.058, 0.5], [0.006, 0.132], [0.467, 0.132], [0.784, 0.5]],
];
/** The emblem's pieces h high about (cu, cv), u to the reader's right. */
const sign = (cu: number, cv: number, h: number): Pt[][] =>
  [1, -1].flatMap((k) => HOOK.map((p) => p.map(([u, v]): Pt => [cu + k * u * h, cv + k * v * h])));

function fittings(m: MeshBuilder, n: CabNose, e: number, number: string): void {
  const at = (lat: number, y: number, off: number): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * off, f.p[1] + f.n[1] * off, f.p[2] + f.n[2] * off]; };
  /** An open drum, rim or cone about a level axis along the car, and the disc that closes one. */
  const drum = (mat: string, lat: number, y: number, r0: number, x0: number, r1: number, x1: number, k: number): void => {
    const z = -e * lat;
    m.sweep(mat, "x", ngon(k, e > 0 ? r0 : r1, 0, z, y), e > 0 ? x0 : -x1, ngon(k, e > 0 ? r1 : r0, 0, z, y), e > 0 ? x1 : -x0, false);
  };
  const disc = (mat: string, lat: number, y: number, r: number, x: number, k: number): void =>
    m.facets(mat, fan(ngon(k, r, 0, -e * lat, y) as Pt[]).map(([z, v]): Vec3 => [e * x, v, z]), [e, 0, 0]);
  const bar = (mat: string, a: Vec3, b: Vec3, r: number, k = 4): void => m.rod(mat, a, b, r, k, false);
  // each half of the V takes its own part of the sign and the number
  m.scope("emblem", () => {
    for (const p of sign(-0.017, 2.21, 0.405)) for (const k of [-1, 1]) {
      const q = half(p, k);
      if (q.length > 2) n.decal("white", fan(q), 0.008);
    }
  });
  m.scope("number", () => {
    const h = 0.12, w = wordWidth(number, h, INK), t = letters(number, -0.025 - w / 2, 1.842, h, false, INK) as Pt[];
    n.decal("white", t, 0.008);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) m.scope(s < 0 ? "left" : "right", () => {
      const lat = s * LAMP.z;
      m.scope("drum", () => drum("red", lat, LAMP.y, LAMP.drum, 5.5, LAMP.drum, LAMP.x - 0.06, 16));
      m.scope("seat", () => {
        drum("rubber", lat, LAMP.y, LAMP.drum + 0.006, LAMP.x - 0.064, LAMP.drum + 0.004, LAMP.x - 0.036, 16);
        drum("rubber", lat, LAMP.y, LAMP.drum + 0.004, LAMP.x - 0.036, LAMP.rim - 0.01, LAMP.x - 0.034, 16);
      });
      m.scope("rim", () => drum("chrome", lat, LAMP.y, LAMP.rim, LAMP.x - 0.038, LAMP.rim - 0.008, LAMP.x, 16));
      m.scope("rim face", () => drum("chrome", lat, LAMP.y, LAMP.rim - 0.008, LAMP.x, LAMP.lens, LAMP.x + 0.004, 16));
      m.scope("lens", () => {
        drum("lampHead", lat, LAMP.y, LAMP.lens, LAMP.x + 0.004, LAMP.lens * 0.6, LAMP.x + 0.018, 16);
        disc("lampHead", lat, LAMP.y, LAMP.lens * 0.6, LAMP.x + 0.018, 16);
      });
      m.scope("bulb", () => disc("light", lat, LAMP.y, 0.03, LAMP.x + 0.022, 8));
    });
    // one tail lamp, over the headlamp on the viewer's right
    m.scope("tail lamp", () => {
      drum("red", 0.765, 2.42, 0.105, 5.5, 0.1, LAMP.x - 0.07, 12);
      drum("chrome", 0.765, 2.42, 0.1, LAMP.x - 0.07, 0.066, LAMP.x - 0.035, 12);
      drum("lampTail", 0.765, 2.42, 0.066, LAMP.x - 0.035, 0.034, LAMP.x - 0.012, 12);
      disc("lampTail", 0.765, 2.42, 0.034, LAMP.x - 0.012, 12);
    });
  });
  m.scope("roof lamp", () => {
    const { x, y, r } = ROOF_LAMP;
    drum("roof", 0, y, 0.07, x - 0.95, r - 0.012, x - 0.3, 14);
    drum("roof", 0, y, r - 0.012, x - 0.3, r, x - 0.03, 14);
    drum("chrome", 0, y, r + 0.004, x - 0.032, r - 0.004, x, 14);
    drum("chrome", 0, y, r - 0.004, x, r - 0.028, x + 0.003, 14);
    drum("lampHead", 0, y, r - 0.028, x + 0.003, 0.06, x + 0.014, 14);
    disc("lampHead", 0, y, 0.06, x + 0.014, 14);
  });
  // hung from over each pane's inner third, the arms leaning to the viewer's right
  m.scope("wipers", () => {
    for (const lat of [-0.58, 0.49]) {
      const [a, b] = [at(lat, 3.635, 0.05), at(lat + 0.4, 3.27, 0.045)], c = at(lat - 0.05, 3.62, 0.05);
      m.rod("chrome", at(lat - 0.02, 3.635, -0.01), a, 0.02, 5);
      m.rod("chrome", a, b, 0.014, 4);
      bar("chrome", c, at(lat + 0.36, 3.25, 0.05), 0.009, 3);
      bar("chrome", at(lat + 0.38, 3.46, 0.026), at(lat + 0.37, 3.05, 0.026), 0.009, 3);
    }
  });
  // round the whole end: the gutter's bead under the roof and the handrail over the cream line
  const run = (mat: string, lats: readonly number[], y: number, r: number, off: number, k: number): void => {
    const pts = lats.map((l) => at(l, y, off));
    for (let i = 1; i < pts.length; i++) bar(mat, pts[i - 1]!, pts[i]!, r, k);
  };
  const lats = [0.92, 1.12, 1.28, CAB_HALF - TAPER - 0.002];
  const round = [...lats.map((l) => -l).reverse(), 0, ...lats];
  m.scope("gutter", () => {
    run("red", round, EAVES - 0.012, 0.02, 0.006, 4);
    for (const s of [-1, 1]) { const p = at(s * lats[3]!, EAVES - 0.012, 0.006); bar("red", p, [e * 4.55, p[1], p[2]], 0.02); }
    n.decal("redDark", fan([[-0.97, 3.645], [0, 3.645], [0, 3.657], [-0.97, 3.657]]), 0.004);
    n.decal("redDark", fan([[0, 3.645], [0.97, 3.645], [0.97, 3.657], [0, 3.657]]), 0.004);
  });
  m.scope("handrail", () => {
    run("red", round, 2.72, 0.014, 0.06, 4);
    for (const l of [-0.97, -0.02, 0.97]) bar("red", at(l, 2.72, -0.01), at(l, 2.72, 0.06), 0.012, 3);
    for (const s of [-1, 1]) {
      const p = at(s * lats[3]!, 2.72, 0.06), z = p[2];
      m.rod("red", p, [e * 4.95, 2.72, z], 0.014, 4);
      m.rod("red", [e * 4.95, 2.72, z], [e * 4.95, 2.72, z - Math.sign(z) * 0.08], 0.012, 3, false);
      // the long grip down the cab's corner
      bar("red", [e * 5.0, 2.72, z], [e * 5.0, 1.72, z], 0.014);
      bar("red", [e * 5.0, 1.72, z], [e * 5.06, 1.66, z - Math.sign(z) * 0.08], 0.014);
    }
  });
  // a D-shaped grip standing off each corner beside the headlamp
  m.scope("corner grips", () => {
    for (const s of [-1, 1]) {
      const p = [at(s * 1.25, 2.2, -0.01), at(s * 1.25, 2.2, 0.13), at(s * 1.25, 2.13, 0.17), at(s * 1.25, 1.82, 0.17), at(s * 1.25, 1.75, 0.13), at(s * 1.25, 1.75, -0.01)];
      for (let i = 1; i < p.length; i++) bar("red", p[i - 1]!, p[i]!, 0.013);
    }
  });
  // the red sheet's lip along its foot, standing over the grey beam
  m.scope("lip", () => run("red", round, FOOT + 0.012, 0.018, 0.01, 4));
}

const face = (e: number, number: string): SeriesCabFace => ({
  dJoin: JOIN,
  dSide: 1.1,
  planInset: [[FOOT, TAPER], [EAVES, TAPER], [CROWN, 0]],
  profile: PROFILE,
  corner: [[FOOT, 0.45], [EAVES, 0.45], [CROWN, 0.25]],
  cornerDepth: [[FOOT, 0.46], [EAVES, 0.46], [CROWN, 0.25]],
  cols: [1, 4, 1, 1],
  tolerance: 0.04,
  rows: [FOOT, 2.7, 2.86, 3.55, EAVES, 3.76, 3.83, 3.885, CROWN],
  roofFrom: EAVES,
  wrap: true,
  reshape: (lat, y, d) => d + vee(y) * lat,
  layers: [...FRAMES, ...PANES].map((r, i) => ({
    mat: r.mat!, name: `windscreen ${i % 2 ? "right" : "left"}${i < 2 ? " frame" : ""}`, where: { face: true, y: [r.y[0], r.y[1]] as const },
    inside: (q) => {
      const cx = (r.lat[0] + r.lat[1]) / 2, cy = (r.y[0] + r.y[1]) / 2;
      const dx = Math.abs(q.lat - cx) - (r.lat[1] - r.lat[0]) / 2 + r.r, dy = Math.abs(q.y - cy) - (r.y[1] - r.y[0]) / 2 + r.r;
      if (Math.abs(q.u) > 2) return false;
      if (dx <= 0 || dy <= 0) return q.lat >= r.lat[0] && q.lat <= r.lat[1] && q.y >= r.y[0] && q.y <= r.y[1];
      return dx * dx + dy * dy <= r.r * r.r;
    },
  })),
  panes: [],
  fittings: (m, n) => fittings(m, n, e, number),
});

const BANDS = [[FOOT, STRIPE[0], "red"], [STRIPE[0], STRIPE[1], "cream"], [STRIPE[1], EAVES, "red"]] as const;

// --- the machine room and the cabs' straight sides ------------------------------------

/** Louvre panels and windows of a machine-room side, |x| (both halves alike) and heights. */
export const LOUVRE = { x: [[0.08, 0.76], [0.9, 1.86], [2.8, 3.46]], y: [2.71, 3.41], rows: 11 } as const;
export const SIDE_WINDOW = { x: [2.0, 2.62], y: [2.7, 3.4] } as const;
/** The cab door, shut: its leaf and its window, |x| and heights. */
export const DOOR = { x: [3.82, 4.44], y: [1.78, 3.56], window: [3.92, 4.33], sill: 2.74, head: 3.48 } as const;
/** The long handrails either side of the door, |x|. */
export const RAILS = [3.85, 4.5] as const;

const onWall = (s: number, w: number): Place => (x, y, d) => [x, y, s * (w + d)];

/** A length of body of one section from x0 to x1, painted by height, closed at the ends asked for. */
function length(m: MeshBuilder, sec: readonly Pt[], x0: number, x1: number, ends: readonly number[], paint: (y: number) => string): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
    for (let i = 1; i < sec.length; i++) {
      const [y0, w0] = sec[i - 1]!, [y1, w1] = sec[i]!;
      const cuts = i === 1 ? [y0, STRIPE[0], STRIPE[1], y1] : [y0, y1];
      for (let k = 1; k < cuts.length; k++) {
        const [a, b] = [cuts[k - 1]!, cuts[k]!], w = (y: number): number => w0 + ((w1 - w0) * (y - y0)) / (y1 - y0);
        const q: Vec3[] = [[x0, a, s * w(a)], [x1, a, s * w(a)], [x1, b, s * w(b)], [x0, b, s * w(b)]];
        m.scope(`band ${i}.${k}`, () => m.facets(paint((a + b) / 2), [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, i > 1 ? 1 : 0, s]));
      }
    }
  });
  const top = sec[sec.length - 1]!;
  m.cap("roof", [[x0, -top[1]], [x0, top[1]], [x1, top[1]], [x1, -top[1]]], top[0]);
  for (const x of ends) {
    // the end's red below the eaves, its dark roof over them
    const red: Vec3[] = [], dark: Vec3[] = [];
    for (let i = 1; i < sec.length; i++) {
      const [y0, w0] = sec[i - 1]!, [y1, w1] = sec[i]!, out = y0 < EAVES ? red : dark;
      out.push([x, y0, -w0], [x, y0, w0], [x, y1, w1], [x, y0, -w0], [x, y1, w1], [x, y1, -w1]);
    }
    const dir = x === x0 ? -1 : 1;
    m.scope(dir > 0 ? "front end" : "rear end", () => { m.facets("red", red, [dir, 0, 0]); m.facets("roof", dark, [dir, 0, 0]); });
  }
}
const paintAt = (y: number): string => (y > EAVES + 0.021 ? "roof" : y > STRIPE[0] && y < STRIPE[1] ? "cream" : "red");

function louvre(m: MeshBuilder, s: number, a: number, b: number): void {
  const at = onWall(s, HALF), n: Vec3 = [0, 0, s], [y0, y1] = LOUVRE.y, p = (y1 - y0) / LOUVRE.rows;
  surfaceDecal(m, "redDark", at, n, [roundRect(a - 0.018, b + 0.018, y0 - 0.018, y1 + 0.018, 0.05, 2)], 0.003);
  const blades: Vec3[] = [], under: Vec3[] = [];
  for (let i = 0; i < LOUVRE.rows; i++) {
    const lo = y0 + i * p + 0.018, hi = y0 + (i + 1) * p;
    const [u, v, w, t] = [at(a, lo, 0.026), at(b, lo, 0.026), at(b, hi, 0.006), at(a, hi, 0.006)];
    blades.push(u, v, w, u, w, t);
    const [q, r] = [at(b, lo, 0.004), at(a, lo, 0.004)];
    under.push(u, v, q, u, q, r);
  }
  m.facets("red", blades, [0, 0.3, s]);
  m.facets("redDark", under, [0, -1, 0]);
}

function roomSide(m: MeshBuilder, s: number, number: string): void {
  const at = onWall(s, HALF), n: Vec3 = [0, 0, s];
  const X = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  for (const e of [-1, 1]) {
    LOUVRE.x.forEach(([a, b], i) => m.scope(`${e > 0 ? "front" : "rear"} louvre ${i + 1}`, () => { const x = X(e, a, b); louvre(m, s, x[0], x[1]); }));
    m.scope(`${e > 0 ? "front" : "rear"} window`, () => {
      const [a, b] = X(e, ...SIDE_WINDOW.x), [y0, y1] = SIDE_WINDOW.y;
      m.scope("frame", () => surfacePanel(m, "rubber", at, n, roundRect(a, b, y0, y1, 0.07, 2), -0.01, 0.012));
      m.scope("pane", () => surfacePanel(m, "glass", at, n, roundRect(a + 0.03, b - 0.03, y0 + 0.03, y1 - 0.03, 0.05, 2), 0, 0.017));
    });
  }
  m.scope("crease", () => surfacePanel(m, "red", at, n, rect(-ROOM + 0.03, CREASE + 0.004, ROOM - 0.03, CREASE + 0.03), -0.02, 0.012));
  // the reader's right is +x on the right side, -x on the left
  const read: Place = (u, y, d) => at(s * u, y, d);
  m.scope("emblem", () => surfaceDecal(m, "white", read, n, sign(3.08, 2.155, 0.41), 0.004));
  m.scope("number", () => {
    const h = 0.125, w = wordWidth(number, h, INK);
    m.facets("white", letters(number, -w / 2, 1.79, h, false, INK).map(([u, y]) => read(u, y, 0.004)), n);
  });
  m.scope("initials", () => {
    const h = 0.088, w = wordWidth("OBB", h, INK);
    m.facets("white", letters("OBB", -w / 2, 2.012, h, false, INK).map(([u, y]) => read(u, y, 0.004)), n);
    surfaceDecal(m, "white", read, n, [-0.018, 0.018].map((d) => rect(-w / 2 + 0.03 + d - 0.008, 2.108, -w / 2 + 0.03 + d + 0.008, 2.124)), 0.004);
  });
  // the inspection table: five short rows of small lettering
  m.scope("inspection table", () => {
    const rows: ReadonlyArray<readonly number[]> = [[0, 0.15, 0.17, 0.225, 0.34, 0.45], [0.05, 0.07, 0.21, 0.225, 0.245, 0.33, 0.345, 0.45], [0.05, 0.07, 0.165, 0.225, 0.25, 0.4], [0.05, 0.075, 0.21, 0.225, 0.24, 0.355], [0.05, 0.09, 0.125, 0.225]];
    const marks: Ring[] = [];
    rows.forEach((r, i) => { for (let k = 0; k + 1 < r.length; k += 2) marks.push(rect(-3.36 + r[k]!, 1.985 - i * 0.05, -3.36 + r[k + 1]!, 2.006 - i * 0.05)); });
    surfaceDecal(m, "white", read, n, marks, 0.004);
  });
}

function cabSide(m: MeshBuilder, s: number, e: number): void {
  const at = onWall(s, CAB_HALF), n: Vec3 = [0, 0, s];
  const r4 = (a: number, b: number, y0: number, y1: number): Ring => (e > 0 ? rect(a, y0, b, y1) : rect(-b, y0, -a, y1));
  // the side sheet reaches lower beside the door than round the nose, and ends in an upright edge
  m.scope("skirt", () => surfacePanel(m, "red", at, n, r4(ROOM - 0.02, 4.6, ROOM_FOOT, FOOT + 0.02), -0.05, 0.006));
  m.scope("edge", () => surfacePanel(m, "red", at, n, r4(4.585, 4.61, ROOM_FOOT, EAVES - 0.03), -0.01, 0.03));
  // the cab door, shut: its leaf outlined by the joint, one tall window, the handle, the cab's number
  m.scope("door", () => {
    const [a, b] = DOOR.x, [y0, y1] = DOOR.y, t = 0.014;
    m.scope("seams", () => surfaceDecal(m, "redDark", at, n, [r4(a - t, a, y0 - t, STRIPE[0]), r4(a - t, a, STRIPE[1], y1 + t), r4(b, b + t, y0 - t, STRIPE[0]), r4(b, b + t, STRIPE[1], y1 + t), r4(a, b, y0 - t, y0), r4(a, b, y1, y1 + t)], 0.004));
    const [wa, wb] = DOOR.window;
    const w = r4(wa, wb, DOOR.sill, DOOR.head);
    m.scope("window frame", () => surfacePanel(m, "rubber", at, n, roundRect(w[0]![0], w[1]![0], DOOR.sill, DOOR.head, 0.05, 2), -0.01, 0.01));
    m.scope("window", () => surfacePanel(m, "glass", at, n, roundRect(w[0]![0] + 0.028, w[1]![0] - 0.028, DOOR.sill + 0.028, DOOR.head - 0.028, 0.035, 2), 0, 0.015));
    m.scope("handle", () => { surfacePanel(m, "chrome", at, n, r4(4.37, 4.4, 2.44, 2.62), 0, 0.02); surfacePanel(m, "chrome", at, n, r4(4.27, 4.41, 2.5, 2.52), 0.02, 0.04); });
    const h = 0.14, t0 = e > 0 ? "1" : "2", tw = wordWidth(t0, h, INK);
    m.scope("cab number", () => m.facets("white", letters(t0, e * s * 4.13 - tw / 2, 2.09, h, false, INK).map(([u, y]) => at(s * u, y, 0.004)), n));
    m.scope("lock", () => surfaceDecal(m, "redDark", at, n, [ngon(8, 0.035, 0, e * 4.13, 1.9)], 0.004));
  });
  // a small roof over the door and the two short grips beside it
  m.scope("door canopy", () => {
    const [z0, z1] = side(s, CAB_HALF - 0.02, CAB_HALF + 0.075);
    block(m, "red", ...(e > 0 ? [ROOM, 4.58] : [-4.58, -ROOM]) as [number, number], 3.62, 3.66, z0, z1);
    for (const x of [3.76, 4.52]) {
      const p: Vec3[] = [[e * x, 3.5, s * (CAB_HALF - 0.01)], [e * x, 3.4, s * (CAB_HALF + 0.1)], [e * x, 3.2, s * (CAB_HALF + 0.1)], [e * x, 3.1, s * (CAB_HALF - 0.01)]];
      for (let i = 1; i < 4; i++) m.rod("red", p[i - 1]!, p[i]!, 0.012, 4, false);
    }
  });
  m.scope("handrails", () => {
    for (const x of RAILS) {
      const z = CAB_HALF + 0.075;
      m.rod("rail", [e * x, 1.36, s * z], [e * x, 3.06, s * z], 0.016, 5);
      m.rod("rail", [e * x, 3.06, s * z], [e * x, 3.11, s * (CAB_HALF - 0.01)], 0.016, 4, false);
    }
  });
  m.scope("warning sign", () => {
    const bolt: Ring[] = [[[0.03, 0.1], [0.055, 0.1], [0.02, 0.0], [-0.01, 0.0]], [[-0.03, 0.02], [0.03, 0.02], [0.022, -0.004], [-0.03, 0.0]], [[0.0, 0.0], [0.025, 0.0], [-0.03, -0.11]]];
    surfaceDecal(m, "yellow", at, n, bolt.map((q) => q.map(([u, v]): [number, number] => [e * 4.72 + u, 3.37 + v])), 0.004);
  });
  // the rain pipe at the joint of cab and machine room, with its funnel
  m.scope("rain pipe", () => {
    const x = e * (ROOM + 0.025), z = s * (HALF + 0.002);
    m.rod("red", [x, 1.44, z], [x, 3.56, z], 0.021, 5);
    block(m, "red", x - 0.045, x + 0.045, 3.55, 3.66, ...side(s, 1.4, HALF + 0.03));
  });
}

export function obb1040Body(m: MeshBuilder, number: string): void {
  m.scope("machine room", () => length(m, ROOM_SECTION, -ROOM, ROOM, [-ROOM, ROOM], paintAt));
  // the walls' foot, closed in to the sill
  m.scope("foot", () => { const X = ROOM - 0.03; for (const s of [-1, 1]) m.facets("redDark", [[-X, ROOM_FOOT, s * 1.36], [-X, ROOM_FOOT, s * HALF], [X, ROOM_FOOT, s * HALF], [-X, ROOM_FOOT, s * 1.36], [X, ROOM_FOOT, s * HALF], [X, ROOM_FOOT, s * 1.36]], [0, -1, 0]); });
  for (const e of [1, -1]) {
    // the cab's side runs a little way into the machine room, closed there
    m.scope(e > 0 ? "front cab side" : "rear cab side", () => (e > 0 ? length(m, CAB, ROOM - 0.1, TIP - JOIN, [ROOM - 0.1], cabPaint) : length(m, CAB, JOIN - TIP, 0.1 - ROOM, [0.1 - ROOM], cabPaint)));
    m.scope(e > 0 ? "front cab" : "rear cab", () => drawCabFace(m, face(e, number), e, TIP, CAB, { sides: [], face: BANDS, roof: "roof", skirt: "red", S: EAVES, A: FOOT, number: "" }));
  }
  m.scope("sides", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
      roomSide(m, s, number);
      for (const e of [1, -1]) m.scope(e > 0 ? "cab front" : "cab rear", () => cabSide(m, s, e));
    });
  });
}
const cabPaint = (y: number): string => (y > EAVES ? "roof" : y > STRIPE[0] && y < STRIPE[1] ? "cream" : "red");
