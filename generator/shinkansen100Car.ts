// The Shinkansen 100 series' cars behind the nose (shinkansen100Nose.ts): the wide windows of the coaches,
// one to two seat rows, the doors and signs, the shallow aprons with the grey equipment covers under them,
// the bogies, the roof and the diamond pantograph between its two side shields. Places measured with the
// cameras fitted to 123-1 (set X2) and 121-5055 (K55), whose sides are alike
// (assets/shinkansen-100/SOURCES.md). Body d runs from the coach body's front end: the end car's JOIN behind
// its tip, an intermediate car's 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesLayout } from "./shinkansen.ts";
import { edgeAt } from "./seriesCab.ts";
import { extrude } from "./dieselParts.ts";
import { diamond, insulator } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { APRON, arcOf, BODY, bodyHalf, JOIN } from "./shinkansen100Shape.ts";

type At = (d: number) => number;

// ---------------------------------------------------------------------------
// paint on the side

/** The side by height: the apron from its lowest edge up to the body's foot, the body over it, the roof's first facets. */
const SIDE: readonly Pt[] = [APRON[0]!, APRON[1]!, APRON[2]!, [BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], arcOf(1), arcOf(2), arcOf(3), arcOf(4), arcOf(5)];
/** The outward normal [y, z] of facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const a = SIDE[i]!, b = SIDE[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; };
const foldAt = (i: number): Pt => {
  const a = facing(Math.max(0, i - 1)), b = facing(Math.min(SIDE.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};

/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side folds; `inward` faces it in. */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004, inward = false): void {
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const [y0, z0] = SIDE[i]!, [y1, z1] = SIDE[i + 1]!;
    let p: Pt[] = [...poly];
    for (const [lim, up] of [[y0, 1], [y1, -1]] as const) {
      const q: Pt[] = [];
      p.forEach((a, k) => {
        const b = p[(k + 1) % p.length]!, f = (a[1] - lim) * up, g = (b[1] - lim) * up;
        if (f >= -1e-9) q.push(a);
        if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
      });
      p = q;
    }
    if (p.length < 3) continue;
    const n = facing(i), n0 = foldAt(i), n1 = foldAt(i + 1), w = inward ? -1 : 1;
    const at = (q: Pt): Vec3 => {
      const k = (q[1] - y0) / (y1 - y0);
      return [X(q[0]), q[1] + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, [0, n[0] * w, s * n[1] * w]);
  }
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const zAt = (y: number): number => edgeAt(SIDE, y);
const r4 = (v: number): number => Math.round(v * 1e4) / 1e4;
/** A line of letters about d0 on side s, read from outside: `w` wide, h high from the foot y. */
function letters(m: MeshBuilder, X: At, s: number, mat: string, what: string, d0: number, w: number, y: number, h: number, bold = 0.15, proud = 0.006): void {
  const cw = w / (what.length * 1.3 - 0.3);
  m.facets(mat, strokeText(what, -w / 2, y, h, cw, cw * 0.3, false, h * bold).map((p): Vec3 => [X(d0 - s * p[0]), p[1], s * (zAt(p[1]) + proud)]), [0, 0, s]);
}

// ---------------------------------------------------------------------------
// layout (body d)

/** A place on the end car measured behind the tip in the photographs' fit, on the kit's car: its 25.92 m of body are 25.80 m here. */
const D = (d: number): number => r4(d + 0.067 - (0.183 * Math.max(0, d - 6)) / 19.9 - JOIN);
/** Window heights; a wide window spans two seat rows (2.08 m). */
export const WINDOW_Y: Pt = [2.14, 2.75];
const WIDE = 1.665, PITCH = 2.08;
export const DOOR_Y: Pt = [1.27, 3.16];
export const DOOR_GLASS: Pt = [2.38, 2.95];
/** One car: its doors and windows, its number, its small windows and displays (spans), the letters on its side. */
interface Car100 { doors: readonly Pt[]; windows: readonly Pt[]; number: string; sign: number; small: readonly Pt[]; display: Pt; hatches: readonly Pt[]; roof: readonly Pt[]; drop: Pt; letters: string; lettersAt: number }
/** The two trains: the front end car, the rear one, an intermediate car. */
export interface Kind100 { west: boolean; end: Car100; rear: Car100; middle: Car100 }

const wides = (d0: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [d0 + i * PITCH, d0 + i * PITCH + WIDE]);
const ends = (n: number): Pt[] => [[D(8.05), D(8.84)], ...wides(9.16, n).map((p): Pt => [D(p[0]), D(p[1])])];
const BASE = { sign: D(7.42), hatches: [[D(7.57), D(8.09)]] as Pt[], drop: [D(15.0), D(19.4)] as Pt };
/** Car 1 (123-1, 121-5055): 65 seats in thirteen rows, the washrooms behind the rear door. */
const FRONT: Car100 = { ...BASE, doors: [[D(6.4), D(7.19)], [D(21.8), D(22.6)]], windows: ends(6), number: "1", small: [[D(8.2), D(8.5)], [D(20.62), D(20.87)]], display: [D(24.57), D(25.17)], roof: [[D(6.75), D(12.2)], [D(13.6), D(18.2)], [D(19.6), D(21.9)]], letters: "123-1", lettersAt: D(20.95) };
/** The car at the other end (124-1, 122-5055): 75 seats in fifteen rows, no washrooms. */
const REAR: Car100 = { ...BASE, doors: [[D(6.4), D(7.19)], [D(23.88), D(24.68)]], windows: ends(7), number: "16", small: [[D(8.2), D(8.5)], [D(22.7), D(22.95)]], display: [D(25.0), D(25.4)], roof: [[D(6.75), D(12.2)], [D(13.6), D(18.2)], [D(20.6), D(23.6)]], letters: "124-1", lettersAt: D(22.95) };
/** An ordinary car: a hundred seats in twenty rows, a door hard by each end. */
const MIDDLE: Car100 = { doors: [[0.36, 1.15], [23.35, 24.14]], windows: wides(2.4, 10), number: "2", sign: 1.32, small: [[2.0, 2.25]], display: [22.35, 22.75], hatches: [[1.5, 2.02]], roof: [[4.6, 10.0], [11.2, 16.0], [17.4, 21.2]], drop: [12.6, 17.0], letters: "", lettersAt: 0 };
export const KIND_X2: Kind100 = { west: false, end: FRONT, rear: REAR, middle: MIDDLE };
export const KIND_K55: Kind100 = { west: true, end: { ...FRONT, letters: "121-5055" }, rear: { ...REAR, number: "6", letters: "122-5055" }, middle: MIDDLE };
/** The kit's layout of a car. */
export const layoutOf = (c: Car100): SeriesLayout => ({ doors: c.doors.map((d): readonly [number, number, number] => [d[0], d[1], -1]), windows: c.windows.map((w): readonly [number, number] => [w[0], w[1]]) });

// ---------------------------------------------------------------------------
// aprons and what hangs under the floor

const TOP = BODY.B, EDGE = 0.82, DROP = 0.67, NOSE_EDGE = 0.6, T = 0.03;
/** The apron's lower edge along a car [d, y]: low over the leading bogie, shallow behind it, a deeper panel ahead of the rear bogie. */
function edgeOf(end: boolean, length: number, car: Car100): Pt[] {
  const lead: Pt[] = end ? [[0, NOSE_EDGE], [D(6.45), NOSE_EDGE], [D(6.9), EDGE]] : [[0, EDGE]];
  return [...lead, [car.drop[0] - 0.22, EDGE], [car.drop[0], DROP], [car.drop[1], DROP], [car.drop[1] + 0.62, EDGE], [length, EDGE]];
}
function aprons(m: MeshBuilder, X: At, end: boolean, length: number, car: Car100): void {
  const t = edgeOf(end, length, car), e = Math.sign(X(0) - X(1));
  m.scope("aprons", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < t.length; i++) {
      const [a, ya] = t[i]!, [b, yb] = t[i + 1]!;
      paint(m, X, s, "skirtG", [[a, ya], [b, yb], [b, TOP], [a, TOP]], 0);
      paint(m, X, s, "under", [[a, ya - 0.006], [b, yb - 0.006], [b, TOP], [a, TOP]], -T, true);
      const p: Vec3 = [X(a), ya, s * zAt(ya)], q: Vec3 = [X(b), yb, s * zAt(yb)], pi: Vec3 = [X(a), ya, s * (zAt(ya) - T)], qi: Vec3 = [X(b), yb, s * (zAt(yb) - T)];
      m.facets("skirtG", [p, q, qi, p, qi, pi], [0, -1, 0]);
    }
    // their ends at the joints
    for (const [d, w] of end ? [[length, -1]] : [[0, 1], [length, -1]]) for (const s of [1, -1]) {
      const y0 = EDGE, z0 = zAt(y0), z1 = zAt(TOP), x = X(d!);
      m.facets("skirtG", [[x, y0, s * z0], [x, TOP, s * z1], [x, TOP, s * (z1 - T)], [x, y0, s * z0], [x, TOP, s * (z1 - T)], [x, y0, s * (z0 - T)]], [w! * e, 0, 0]);
    }
  });
}

/** The equipment under the floor between the bogies: grey-brown covers with louvres and doors, a dark spine behind them. */
function underfloor(m: MeshBuilder, X: At, length: number, bogies: readonly number[]): void {
  const lo = Math.min(...bogies) + 2.15, hi = Math.max(...bogies) - 2.15, n = 7, z = 1.43;
  const span = (a: number, b: number): readonly [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  m.scope("underfloor", () => {
    block(m, "under", ...span(lo, hi), 0.45, TOP + 0.02, -1.2, 1.2);
    // the cars' floor over the bogies and the ends
    for (const [a, b] of [[Math.max(0.02, Math.min(...bogies) - 2.6), lo - 0.01], [hi + 0.01, length - 0.02]]) if (b! > a! + 0.1) block(m, "under", ...span(a!, b!), 0.9, TOP + 0.015, -1.4, 1.4);
    // widths and depths in turn, as the transformers, the blowers and the tanks hang one behind the other
    const shares = [0.15, 0.17, 0.11, 0.19, 0.12, 0.15, 0.11], feet = [0.38, 0.3, 0.44, 0.34, 0.4, 0.31, 0.42];
    let d = lo;
    for (let i = 0; i < n; i++) {
      const w = (hi - lo) * shares[i]!, a = d + 0.05, b = d + w - 0.05, y = feet[i]!;
      d += w;
      for (const s of [1, -1]) {
        block(m, i % 3 === 2 ? "gear" : "cover", ...span(a, b), y, 0.88, ...side(s, 1.1, z));
        const flat = (mat: string, d0: number, d1: number, y0: number, y1: number, o: number): void => m.facets(mat, [[X(d0), y0, s * (z + o)], [X(d1), y0, s * (z + o)], [X(d1), y1, s * (z + o)], [X(d0), y0, s * (z + o)], [X(d1), y1, s * (z + o)], [X(d0), y1, s * (z + o)]], [0, 0, s]);
        if (i % 2 === 1) {
          // a louvred blower grille
          flat("louvreFrame", a + 0.18, b - 0.18, y + 0.07, 0.78, 0.004);
          for (let k = 1; k < 6; k++) { const h = y + 0.07 + ((0.71 - y) * k) / 6; flat("cover", a + 0.2, b - 0.2, h - 0.016, h + 0.016, 0.009); }
        } else {
          // doors with their seams and a handle
          const c = (a + b) / 2;
          flat("louvreFrame", c - 0.008, c + 0.008, y + 0.03, 0.8, 0.004);
          for (const q of [-0.14, 0.14]) flat("gear", c + q - 0.05, c + q + 0.05, y + 0.2, y + 0.24, 0.006);
        }
      }
    }
  });
}

// ---------------------------------------------------------------------------
// the sides' fittings

const corner = (cd: number, cy: number, r: number, from: number, n = 4): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const t = (from + i / n) * (Math.PI / 2); return [cd + r * Math.cos(t), cy + r * Math.sin(t)]; });
/** A closed outline as a line w wide drawn inside it. */
function outline(m: MeshBuilder, X: At, s: number, mat: string, ring: readonly Pt[], w: number, proud: number): void {
  const inner = ring.map((p, i): Pt => { const a = ring[(i + ring.length - 1) % ring.length]!, b = ring[(i + 1) % ring.length]!, x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [p[0] - (y / l) * w, p[1] + (x / l) * w]; });
  ring.forEach((p, i) => { const j = (i + 1) % ring.length; paint(m, X, s, mat, [p, ring[j]!, inner[j]!, inner[i]!], proud); });
}
const roundRect = (d0: number, d1: number, y0: number, y1: number, r: number, foot = r): Pt[] => [...corner(d1 - r, y1 - r, r, 0), ...corner(d0 + r, y1 - r, r, 1), ...corner(d0 + foot, y0 + foot, foot, 2, 2), ...corner(d1 - foot, y0 + foot, foot, 3, 2)];

function sideFittings(m: MeshBuilder, X: At, s: number, end: boolean, kind: Kind100, car: Car100): void {
  const [y0, y1] = DOOR_Y;
  m.scope("door frames", () => car.doors.forEach(([a, b]) => {
    const r = 0.13, k = 0.012, o = 0.034;
    // the leaf's rubber, rounded at its top; the body's paint over the kit's square corners outside it
    outline(m, X, s, "rubber", roundRect(a - k, b + k, y0 - k, y1 + k, r, 0.05), 0.026, o);
    for (const [cd, q] of [[b + k - r, 0], [a - k + r, 1]] as const) {
      const arc = corner(cd, y1 + k - r, r, q), tip: Pt = [q === 0 ? b + k : a - k, y1 + k];
      for (let i = 0; i + 1 < arc.length; i++) paint(m, X, s, "body", [tip, arc[i]!, arc[i + 1]!], o - 0.004);
    }
    paint(m, X, s, "sill", rect(a + 0.03, b - 0.03, y0 - 0.075, y0 - 0.03), 0.03);
  }));
  m.scope("signs", () => {
    // the small windows over the band, the train's display, the car's number
    for (const [a, b] of car.small) { paint(m, X, s, "rubber", rect(a, b, 2.92, 3.075), 0.005); paint(m, X, s, "sideGlass", rect(a + 0.018, b - 0.018, 2.938, 3.057), 0.009); }
    const [p, q] = car.display;
    paint(m, X, s, "rubber", rect(p, q, 2.9, 3.08), 0.005);
    paint(m, X, s, "display", rect(p + 0.018, q - 0.018, 2.918, 3.062), 0.009);
    paint(m, X, s, "signPlate", rect(car.sign - 0.07, car.sign + 0.07, 2.92, 3.06), 0.005);
    letters(m, X, s, "sign", car.number, car.sign, car.number.length === 1 ? 0.045 : 0.09, 2.945, 0.09, 0.16, 0.01);
    for (const [a, b] of car.hatches) outline(m, X, s, "seam", rect(b, a, 1.27, 1.475), 0.012, 0.004);
    if (car.letters !== "") {
      letters(m, X, s, kind.west ? "jrMark" : "darkText", "JR", car.lettersAt - s * -0.36, 0.13, 1.33, 0.1, 0.2);
      letters(m, X, s, "darkText", car.letters, car.lettersAt - s * (car.letters.length > 5 ? 0.12 : -0.02), car.letters.length * 0.082, 1.335, 0.085, 0.17);
    }
  });
  // the narrow dark gap under the body's foot and the step holes ahead of the doors
  m.scope("side seams", () => {
    if (end) paint(m, X, s, "slot", rect(0.02, 0.14, 0.72, 0.9), 0.004);
    for (const [a, b] of car.doors) paint(m, X, s, "slot", rect((a + b) / 2 - 0.16, (a + b) / 2 + 0.16, 0.845, 0.9), 0.004);
  });
}

// ---------------------------------------------------------------------------
// roof and joints

const crownAt = (z: number): number => BODY.S + (BODY.C - BODY.S) * (1 - (Math.abs(z) / (BODY.W * BODY.lean)) ** BODY.roofPower) ** (1 / BODY.roofPower);
/** A low cover on the roof: its foot sunk in the crown, sloping sides and ends (`slope` long). */
function cover(m: MeshBuilder, X: At, mat: string, d0: number, d1: number, hw: number, y: number, slope: number, topHw: number): void {
  const at = (d: number, yy: number, z: number): Vec3 => [X(d), yy, z], e = Math.sign(X(0) - X(1)), foot = crownAt(hw) - 0.03;
  const f = [at(d0, foot, -hw), at(d0, foot, hw), at(d1, foot, hw), at(d1, foot, -hw)] as const, t = [at(d0 + slope, y, -topHw), at(d0 + slope, y, topHw), at(d1 - slope, y, topHw), at(d1 - slope, y, -topHw)] as const;
  const q = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  q(t[0], t[1], t[2], t[3], [0, 1, 0]);
  q(f[1], f[2], t[2], t[1], [0, 0.5, 1]);
  q(f[0], f[3], t[3], t[0], [0, 0.5, -1]);
  q(f[0], f[1], t[1], t[0], [e, 0.5, 0]);
  q(f[3], f[2], t[2], t[3], [-e, 0.5, 0]);
}

function roof(m: MeshBuilder, X: At, end: boolean, length: number, car: Car100): void {
  // the air conditioning's low covers with their dark grilles
  m.scope("roof covers", () => {
    const y = BODY.C + 0.11;
    for (const [a, b] of car.roof) {
      cover(m, X, "roofPlate", a, b, 0.84, y, 0.12, 0.76);
      // the slit along each side under its lid
      const foot = crownAt(0.84) - 0.03, up = (k: number, s: number, d: number): Vec3 => [X(d), foot + (y - foot) * k + 0.003, s * (0.84 - 0.08 * k + 0.006)];
      for (const s of [1, -1]) m.facets("louvreFrame", [up(0.5, s, a + 0.3), up(0.5, s, b - 0.3), up(0.72, s, b - 0.3), up(0.5, s, a + 0.3), up(0.72, s, b - 0.3), up(0.72, s, a + 0.3)], [0, 0.4, s]);
      const n = Math.max(1, Math.round((b - a) / 1.7)), w = (b - a - 0.5) / n;
      for (let i = 0; i < n; i++) for (const z of [-0.4, 0.4]) {
        const d = a + 0.25 + i * w + 0.18, h = d + w - 0.36, o = y + 0.006;
        m.facets("lip", [[X(d), o, z - 0.24], [X(h), o, z - 0.24], [X(h), o, z + 0.24], [X(d), o, z - 0.24], [X(h), o, z + 0.24], [X(d), o, z + 0.24]], [0, 1, 0]);
      }
    }
  });
  // the gutters along the roof's edges
  m.scope("gutters", () => {
    const runs: Pt[] = end ? [[D(7.07), D(10.66)], [D(20.18), length - 0.02]] : [[0.02, 5.6], [length - 5.6, length - 0.02]];
    for (const s of [1, -1]) for (const [a, b] of runs) paint(m, X, s, "louvreFrame", rect(a, b, 3.625, 3.645), 0.006);
  });
}

/** The pantograph's middle on an intermediate car, from the end beside the end car. */
export const PANTOGRAPH_D = 1.86;
/** The diamond PS202 on its insulators. */
export function drawPantograph100(m: MeshBuilder, x: number, _roofY: number, raised: boolean): void {
  diamond(m, { xc: x, roofY: BODY.C + 0.02, baseY: BODY.C + 0.35, raised });
}
/** Round the pantograph: a shield on each roof edge, its low tail toward the joint, and the feeder's insulators there (`e` +1 where the joint is at +X). */
export function pantographShields(m: MeshBuilder, x: number, e: number): void {
  const Y0 = 3.68, T = 0.05, z0 = 1.43, z1 = 1.4, top = 4.46;
  m.scope("shields", () => {
    // [toward the joint, y]
    const ring: Pt[] = [[-1.62, Y0], [1.5, Y0], [1.5, 3.87], [0.96, 3.93], [0.88, top - 0.06], [0.8, top], [-0.84, top], [-0.94, top - 0.05]], z = (y: number): number => z0 + ((z1 - z0) * (y - Y0)) / (top - Y0);
    for (const s of [1, -1]) {
      const at = (p: Pt, o: number): Vec3 => [x + e * p[0], p[1], s * (z(p[1]) - o)];
      // the tail and the tall part, each convex
      for (const part of [[1, 2, 3], [0, 1, 3], [0, 3, 4], [0, 4, 5], [0, 5, 6], [0, 6, 7]]) for (const o of [0, T]) m.facets("shield", part.map((i) => at(ring[i]!, o)), [0, 0, o === 0 ? s : -s]);
      for (let i = 1; i < ring.length; i++) { const p = ring[i]!, q = ring[(i + 1) % ring.length]!, n: Vec3 = [(q[1] - p[1]) * e, p[0] - q[0], 0]; m.facets("shield", [at(p, 0), at(q, 0), at(q, T), at(p, 0), at(q, T), at(p, T)], n); }
      // its two struts to the roof
      for (const d of [-0.5, 0.45]) m.rod("fin", [x + e * d, 4.22, s * (z(4.22) - T + 0.005)], [x + e * d, crownAt(0.95) - 0.02, s * 0.95], 0.025, 6);
    }
  });
  m.scope("feeder", () => {
    for (const z of [-0.5, 0.5]) insulator(m, x + e * 1.66, z, BODY.C - 0.06, BODY.C + 0.3);
    m.rod("fin", [x + e * 1.66, BODY.C + 0.32, -0.58], [x + e * 1.66, BODY.C + 0.32, 0.58], 0.025, 6);
    m.rod("fin", [x + e * 1.66, BODY.C + 0.32, 0.42], [x + e * 0.76, BODY.C + 0.33, 0.42], 0.02, 6);
  });
}

/** The car's half of the joints at its inner ends: the coupler's dark gear, a damper low on each side, the jumper plate. */
function joints(m: MeshBuilder, X: At, end: boolean, length: number): void {
  m.scope("joints", () => {
    for (const [d, w] of [[0, -1], [length, 1]] as Pt[]) {
      if (end && w < 0) continue;
      const a = X(d - w * 0.004), b = X(d + w * 0.245), at = (o: number): number => X(d - w * o);
      block(m, "under", Math.min(a, b), Math.max(a, b), 0.62, 0.9, -0.8, 0.8);
      for (const s of [1, -1]) {
        m.rod("damperTube", [at(0.42), 0.7, s * 1.3], [X(d + w * 0.245), 0.7, s * 1.3], 0.05, 8);
        block(m, "damperBox", Math.min(at(0.44), at(0.2)), Math.max(at(0.44), at(0.2)), 0.6, 0.935, ...side(s, 1.21, 1.385));
        block(m, "gear", Math.min(at(0.12), at(0.08)), Math.max(at(0.12), at(0.08)), 0.42, 0.92, ...side(s, 0.75, 1.42));
      }
    }
  });
}

/** Everything a body carries besides the kit's own. */
export function carFittings100(m: MeshBuilder, X: At, car: { end: boolean; length: number; trucks: readonly number[]; rearEndCar?: boolean }, kind: Kind100): void {
  const own = car.end ? (car.rearEndCar === true ? kind.rear : kind.end) : kind.middle;
  aprons(m, X, car.end, car.length, own);
  underfloor(m, X, car.length, car.trucks);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, car.end, kind, own));
  joints(m, X, car.end, car.length);
  m.scope("roof", () => roof(m, X, car.end, car.length, own));
}
/** The bellows round the gangway [z, y], well inside the cars' sides. */
export const BELLOWS: ReadonlyArray<readonly [number, number]> = [[1.05, 0.96], [1.2, 1.15], [1.2, 3.1], [1.05, 3.4], [0.75, 3.55], [-0.75, 3.55], [-1.05, 3.4], [-1.2, 3.1], [-1.2, 1.15], [-1.05, 0.96]];
/** The distant section's foot, down to the aprons' edge. */
export const DISTANT_FOOT = { wa: bodyHalf(BODY.A) / BODY.W, wl: edgeAt(APRON, 0.72) / BODY.W, B: 0.72, A: BODY.A } as const;

// ---------------------------------------------------------------------------
// the bogie (DT202), its wheels standing on a flat of their rim

export const BOGIE = { half: 1.25, r: 0.455 } as const;
export function drawBogie100(m: MeshBuilder, xc: number): void {
  const N = 16, { half, r } = BOGIE, ay = r * Math.cos(Math.PI / N);
  for (const e of [-1, 1]) {
    const x = xc + e * half;
    m.scope("wheelset", () => {
      m.rod("steel", [x, ay, -0.78], [x, ay, 0.78], 0.09, 8);
      for (const s of [-1, 1]) {
        extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        extrude(m, "brakeDisc", "z", ngon(12, r * 0.76, 0, x, ay), side(s, 0.8, 0.825));
        m.rod("axleBox", [x, ay, s * 0.82], [x, ay, s * 0.9], 0.12, 8);
      }
    });
    m.scope("axle boxes", () => {
      for (const s of [-1, 1]) {
        m.rod("bogieFrame", [x, ay, s * 0.9], [x, ay, s * 1.27], 0.17, 10);
        m.rod("steel", [x, ay, s * 1.27], [x, ay, s * 1.3], 0.1, 8);
        // the coil springs on the box either side, the leaf that guides it
        for (const q of [-0.23, 0.23]) { m.rod("rubberSpring", [x + q, 0.5, s * 1.08], [x + q, 0.76, s * 1.08], 0.085, 8); block(m, "axleBox", x + q - 0.1, x + q + 0.1, 0.44, 0.5, ...side(s, 0.98, 1.18)); }
        block(m, "axleBox", Math.min(x - e * 0.14, x - e * 0.62), Math.max(x - e * 0.14, x - e * 0.62), 0.37, 0.43, ...side(s, 1.0, 1.16));
      }
    });
    m.scope("motor", () => block(m, "axleBox", x - e * 0.78, x - e * 0.3, 0.24, 0.74, -0.5, 0.45));
  }
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const ring: Ring = ([[-1.72, 0.6], [-1.5, 0.63], [-0.92, 0.63], [-0.62, 0.42], [0.62, 0.42], [0.92, 0.63], [1.5, 0.63], [1.72, 0.6], [1.72, 0.79], [-1.72, 0.79]] as const).map(([dx, y]): [number, number] => [xc + dx, y]);
      extrude(m, "bogieFrame", "z", ring, side(s, 0.94, 1.22));
      // the yaw damper along the frame, its bracket, the air spring
      m.rod("damper", [xc - 0.55, 0.54, s * 1.3], [xc + 0.4, 0.54, s * 1.3], 0.055, 8);
      for (const q of [-0.6, 0.45]) block(m, "axleBox", xc + q - 0.06, xc + q + 0.06, 0.46, 0.64, ...side(s, 1.215, 1.36));
      m.rod("rubberSpring", [xc, 0.78, s * 1.0], [xc, 0.95, s * 1.0], 0.27, 12);
    }
    block(m, "bogieFrame", xc - 0.28, xc + 0.28, 0.45, 0.74, -0.95, 0.95);
  });
}
