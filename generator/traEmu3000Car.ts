// The TRA EMU3000's cars behind the nose (traEmu3000Nose.ts): the coloured strip under the dark roof's
// edge, displays, small windows, marks and numbers, the air conditioners and aerials, the high-voltage gear
// of the pantograph car and the underfloor equipment, measured on the side photographs of set 3011 and its
// sisters (assets/tra-emu3000/SOURCES.md). End cars are measured by d behind the tip, the others by d
// behind their front end wall.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { BODY, HALF, JOIN, ROOF_EDGE, roofHeight } from "./traEmu3000Nose.ts";

type At = (d: number) => number;
/** The kinds of car: the driving trailer ED, the motor car EM, the pantograph trailer EP, the plain trailer ET and the business car, a motor car. */
export type Emu3000Car = "ed" | "em" | "ep" | "et" | "ms";

// ---------------------------------------------------------------------------
// layout

type Look = "panel" | "louvre" | "pale";
interface CarSpec {
  doors: readonly Pt[];
  windows: readonly Pt[];
  /** The small windows of the toilets, the side displays, the coloured strips. */
  small: readonly Pt[];
  displays: readonly Pt[];
  /** The strips on the car's left side; `stripsRight` those on its right: from either side the short one is on the viewer's left. */
  strips: readonly Pt[];
  stripsRight: readonly Pt[];
  /** The number's letters, its place, the TRA emblem's middle and the low hatches with their red stopcock squares. */
  letters: string;
  numberAt: number;
  emblem: number;
  hatches: readonly Pt[];
  squares: readonly number[];
  /** On the roof: the air conditioners' rear ends, low boxes with their tops. */
  coolers: readonly number[];
  boxes: ReadonlyArray<readonly [number, number, number, number]>;
  /** Under the floor: cases (from, to, foot, panels, look) and round tanks. */
  cases: ReadonlyArray<readonly [number, number, number, number, Look]>;
  tanks: readonly number[];
}
const row = (d: number, pitch: number, w: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [d + i * pitch, d + i * pitch + w]);
const FRONT_DOOR: Pt = [2.6, 3.54], REAR_DOOR: Pt = [18.5, 19.42];

const EM: CarSpec = {
  doors: [FRONT_DOOR, REAR_DOOR], windows: row(4.18, 1.028, 0.77, 13), small: [[0.48, 0.96]],
  displays: [[4.13, 4.92], [16.5, 17.28]], strips: [[0, 1.64], [13.2, 19.8]], stripsRight: [[0, 6.6], [18.16, 19.8]],
  letters: "45EM", numberAt: 10.05, emblem: 17.9, hatches: [[1.72, 2.2], [17.72, 18.14]], squares: [1.45, 17.36],
  coolers: [8.78, 16.67], boxes: [[16.95, 18.3, 0.5, 0.12]],
  cases: [[4.92, 6.55, 0.3, 2, "panel"], [7.6, 9.75, 0.46, 1, "pale"], [9.9, 10.62, 0.33, 1, "panel"], [10.72, 12.62, 0.3, 2, "louvre"], [13.1, 14.2, 0.34, 1, "louvre"]], tanks: [7.1],
};
export const CARS: Record<Emu3000Car, CarSpec> = {
  ed: {
    doors: [[4.92, 5.84], [17.58, 18.5]], windows: row(7.1, 1.013, 0.76, 10), small: [[20.05, 20.53]],
    displays: [[7.06, 7.88], [16.17, 16.98]], strips: [[14.5, 20.95]], stripsRight: [[19.31, 20.95]],
    letters: "45ED", numberAt: 11.8, emblem: 19.37, hatches: [[6.28, 6.78]], squares: [7.05],
    coolers: [10.5, 18.35], boxes: [[5.3, 5.8, 0.3, 0.26], [18.55, 20.0, 0.5, 0.2]],
    cases: [[7.4, 9.5, 0.33, 2, "panel"], [9.78, 11.44, 0.29, 2, "panel"], [11.64, 12.93, 0.41, 1, "pale"]], tanks: [14.7, 15.6],
  },
  em: EM,
  et: { ...EM, letters: "45ET", cases: [[5.17, 6.84, 0.3, 2, "panel"], [8.87, 10.29, 0.42, 1, "pale"], [11.3, 12.9, 0.45, 2, "panel"]], tanks: [7.37, 13.9] },
  // the business car: twelve windows at a wider pitch before the 2+1 seats
  ms: {
    ...EM, windows: [...row(4.23, 1.099, 0.77, 11), [16.42, 17.19]], displays: [[4.2, 4.98], [14.12, 14.9]],
    cases: [[4.92, 6.6, 0.3, 2, "panel"], [8.15, 9.69, 0.44, 1, "pale"], [9.93, 11.9, 0.3, 2, "louvre"], [12.0, 14.23, 0.32, 2, "louvre"]], tanks: [7.2],
  },
  // the pantograph car: the wide toilet pushes its door back from the end, the gear stands over it
  ep: {
    ...EM, doors: [[3.64, 4.56], REAR_DOOR], windows: row(5.21, 1.024, 0.79, 12), small: [[1.69, 2.17]],
    displays: [[5.18, 6.0], [16.5, 17.3]], letters: "45EP", hatches: [[2.72, 3.2], [17.72, 18.14]], squares: [2.45, 17.36],
    coolers: [10.8, 16.97], boxes: [[10.95, 11.35, 0.28, 0.42], [17.2, 18.5, 0.5, 0.12]],
    cases: [[4.98, 6.79, 0.3, 2, "panel"], [8.95, 10.32, 0.42, 1, "pale"], [10.75, 12.0, 0.5, 1, "panel"]], tanks: [7.4, 13.5],
  },
};
/** The windows' sill and head; the doors' sill and head and their windows. */
export const PANE_Y: Pt = [2.0, 2.67];
export const DOOR_Y: readonly [number, number, number, number] = [1.15, 3.1, 2.34, 3.0];
const DISPLAY_Y: Pt = [2.96, 3.21];

// ---------------------------------------------------------------------------
// paint on the sides

const facing = (i: number): Pt => { const [[y0, z0], [y1, z1]] = [HALF[i]!, HALF[i + 1]!], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
/** At fold i the offset that keeps paint on both its facets joined. */
const foldAt = (i: number): Pt => {
  const a = facing(Math.max(0, i - 1)), b = facing(Math.min(HALF.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
/** A convex polygon [d, y] painted on side s of the coach body, `proud` off it, cut where the side folds, its edges closed down to the side. */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number): void {
  for (let i = 0; i + 1 < HALF.length; i++) {
    const y0 = HALF[i]![0], z0 = HALF[i]![1], y1 = HALF[i + 1]![0], z1 = HALF[i + 1]![1];
    let p: Pt[] = poly.map((q) => q);
    for (const up of [1, -1]) {
      const lim = up > 0 ? y0 : y1, q: Pt[] = [];
      for (let k = 0; k < p.length; k++) {
        const a = p[k]!, b = p[(k + 1) % p.length]!, f = (a[1] - lim) * up, g = (b[1] - lim) * up;
        if (f >= -1e-9) q.push(a);
        if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
      }
      p = q;
    }
    if (p.length < 3) continue;
    const n = facing(i), n0 = foldAt(i), n1 = foldAt(i + 1);
    const at = (q: Pt, off: number = proud): Vec3 => {
      const k = (q[1] - y0) / (y1 - y0);
      return [X(q[0]), q[1] + (n0[0] + (n1[0] - n0[0]) * k) * off, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * off)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) {
      const a = p[0]!, b = p[k]!, c = p[k + 1]!;
      if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) > 1e-7) pts.push(at(a), at(b), at(c));
    }
    if (pts.length) m.facets(mat, pts, [0, n[0], s * n[1]]);
    if (proud <= 0) continue;
    const mid: Pt = [p.reduce((t, q) => t + q[0], 0) / p.length, p.reduce((t, q) => t + q[1], 0) / p.length];
    for (let k = 0; k < p.length; k++) {
      const a = p[k]!, b = p[(k + 1) % p.length]!, flat = Math.abs(a[1] - b[1]) < 1e-9;
      // not along a fold, where the paint runs on
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6 || (flat && ((Math.abs(a[1] - y0) < 1e-9 && poly.some((q) => q[1] < y0 - 1e-9)) || (Math.abs(a[1] - y1) < 1e-9 && poly.some((q) => q[1] > y1 + 1e-9))))) continue;
      const u = (a[0] + b[0]) / 2 - mid[0], v = (a[1] + b[1]) / 2 - mid[1];
      m.facets(mat, [at(a), at(b), at(b, 0), at(a), at(b, 0), at(a, 0)], flat ? [0, v * n[1], -s * v * n[0]] : [X(u) - X(0), 0, 0]);
    }
  }
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
/** A rectangle with rounded corners. */
function rounded(d0: number, d1: number, y0: number, y1: number, r: number): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cy, a] of [[d1 - r, y1 - r, 0], [d0 + r, y1 - r, 1], [d0 + r, y0 + r, 2], [d1 - r, y0 + r, 3]] as ReadonlyArray<readonly [number, number, number]>)
    for (let k = 0; k <= 2; k++) { const t = ((a + k / 2) * Math.PI) / 2; out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  return out;
}

/** Loose triangles read from the left, [u, v] from (d, y): on side s of a car whose front lies at e. */
function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud = 0.005): void {
  m.facets(mat, tris.map(([u, v]): Vec3 => { const dd = d - s * e * u, yy = y + v; return [X(dd), yy, s * (edgeAt(HALF, yy) + proud)]; }), [0, 0.05, s]);
}
/** Letters centred on u = 0, sheared by `lean`. */
function letters(text: string, h: number, w: number, gap: number, stroke: number, lean = 0): Pt[] {
  const half = strokeWidth(text, w, gap) / 2;
  return strokeText(text, -half, 0, h, w, gap, false, stroke).map(([u, v]): Pt => [u + v * lean, v]);
}
/** Lines of width t through points, as loose triangles. */
function lines(paths: ReadonlyArray<ReadonlyArray<Pt>>, t: number): Pt[] {
  const out: Pt[] = [];
  for (const line of paths) for (let k = 0; k + 1 < line.length; k++) {
    const a = line[k]!, b = line[k + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * (t / 2), ny = ((b[0] - a[0]) / l) * (t / 2);
    out.push([a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [a[0] + nx, a[1] + ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]);
  }
  return out;
}
/** The railway's round emblem: a ring parted at both sides about the bar with the wheel and rail over and under it. */
function emblem(): Pt[] {
  const arc = (a0: number, a1: number): Pt[] => Array.from({ length: 7 }, (_, i): Pt => { const t = a0 + ((a1 - a0) * i) / 6; return [0.145 * Math.cos(t), 0.155 * Math.sin(t)]; });
  return lines([arc(0.18, Math.PI - 0.18), arc(Math.PI + 0.18, 2 * Math.PI - 0.18), [[-0.145, 0], [0.145, 0]], [[-0.08, 0.06], [0.08, 0.06]], [[0, 0.015], [0, 0.14]], [[-0.075, -0.07], [0.075, -0.07]], [[0, -0.14], [0, -0.015]]], 0.02);
}

function marks(m: MeshBuilder, X: At, e: number, s: number, car: Emu3000Car, digits: string, place: string): void {
  const c = CARS[car];
  m.scope("number", () => {
    // the class small, the set's figures large behind it
    read(m, X, e, s, "ink", letters(c.letters, 0.055, 0.04, 0.02, 0.011).map(([u, v]): Pt => [u - 0.24, v]), c.numberAt, 1.36);
    read(m, X, e, s, "ink", letters(digits, 0.125, 0.082, 0.032, 0.018).map(([u, v]): Pt => [u + 0.14, v]), c.numberAt, 1.36);
  });
  m.scope("emblem", () => read(m, X, e, s, "ink", emblem(), c.emblem, 2.325));
  m.scope("door marks", () => {
    // the car's place in the train and the notices beside each door
    c.doors.forEach((d) => {
      const at = car === "ed" ? d[1] + 0.3 : d[0] - 0.24;
      read(m, X, e, s, "ink", letters(place, 0.13, 0.075, 0.03, 0.02), at, 2.85);
      read(m, X, e, s, "inkPale", lines([[[-0.04, -0.09], [0.05, -0.09]], [[-0.05, -0.19], [0.04, -0.19]]], 0.05), at, 2.8);
    });
  });
}

/** Everything painted on one side of a car. */
function sidePaint(m: MeshBuilder, X: At, s: number, car: Emu3000Car, from: number, length: number): void {
  const c = CARS[car];
  m.scope("coloured strip", () => {
    // the sides' white carried up the shoulder to the dark roof's edge, the strip on it
    const y = roofHeight(ROOF_EDGE);
    paint(m, X, s, "white", rect(from, length, BODY.S, y), 0.003);
    for (const [a, b] of s * Math.sign(X(0) - X(1)) < 0 ? c.strips : c.stripsRight) paint(m, X, s, "strip", rect(a, Math.min(b, length), y - 0.089, y - 0.004), 0.007);
  });
  m.scope("small windows", () => {
    for (const [a, b] of c.small) {
      paint(m, X, s, "gasket", rounded(a - 0.03, b + 0.03, 2.33, 2.81, 0.11), 0.004);
      paint(m, X, s, "smallGlass", rounded(a, b, 2.36, 2.78, 0.09), 0.008);
    }
  });
  m.scope("displays", () => {
    for (const [a, b] of c.displays) {
      paint(m, X, s, "display", rect(a, b, DISPLAY_Y[0], DISPLAY_Y[1]), 0.005);
      const w = b - a;
      for (const [p, q, y0, y1, mat] of [[0.05, 0.36, 3.1, 3.17, "displayRed"], [0.4, 0.62, 3.1, 3.17, "displayWhite"], [0.67, 0.95, 3.1, 3.17, "displayRed"], [0.05, 0.95, 3.0, 3.06, "displayRed"]] as ReadonlyArray<readonly [number, number, number, number, string]>) {
        const n = Math.max(2, Math.round((q - p) * 8));
        for (let i = 0; i < n; i++) paint(m, X, s, mat, rect(a + w * (p + ((q - p) * i) / n) + 0.012, a + w * (p + ((q - p) * (i + 1)) / n) - 0.012, y0, y1), 0.009);
      }
    }
  });
  m.scope("doors", () => {
    for (const d of c.doors) {
      // the rubber seal behind the leaf's edges
      for (const at of [d[0] - 0.03, d[1] - 0.225]) paint(m, X, s, "seam", rect(at, at + 0.255, 1.1, 3.13), -0.002);
      for (const y of [DOOR_Y[0], DOOR_Y[1]]) paint(m, X, s, "seam", rect(d[0] + 0.225, d[1] - 0.225, y - 0.03, y + 0.03), -0.002);
      // the pressed frame, the rain strip over it and the tread plate
      for (const at of [d[0] - 0.05, d[1] + 0.035]) paint(m, X, s, "seamPale", rect(at, at + 0.015, 1.15, 3.13), 0.004);
      paint(m, X, s, "seamPale", rect(d[0] - 0.05, d[1] + 0.05, 3.13, 3.145), 0.004);
      paint(m, X, s, "seamPale", rect(d[0] - 0.12, d[1] + 0.12, 3.225, 3.245), 0.004);
      block(m, "stepGrey", Math.min(X(d[0]), X(d[1])) - 0.03, Math.max(X(d[0]), X(d[1])) + 0.03, 1.1, 1.14, ...side(s, 1.4, 1.475));
    }
  });
  m.scope("hatches", () => {
    const y0 = 1.14, y1 = 1.36, w = 0.009;
    for (const [a, b] of c.hatches) for (const r of [rect(a, b, y0, y0 + w), rect(a, b, y1 - w, y1), rect(a, a + w, y0 + w, y1 - w), rect(b - w, b, y0 + w, y1 - w)]) paint(m, X, s, "seamPale", r, 0.003);
    for (const d of c.squares) { paint(m, X, s, "seam", rect(d - 0.045, d + 0.045, 1.2, 1.29), 0.004); paint(m, X, s, "cockRed", rect(d - 0.03, d + 0.03, 1.215, 1.275), 0.008); }
    // the two small vents over the middle windows
    for (const y of [3.02, 3.12]) paint(m, X, s, "seam", rounded(c.numberAt - 0.03, c.numberAt + 0.03, y, y + 0.05, 0.02), 0.004);
  });
}

// ---------------------------------------------------------------------------
// roof

/**
 * The air conditioner's length, one unit in every car: 45EM3351, taken almost square-on, shows 3.8 m. The oblique photographs of
 * 45EM3011 and 45EM3013 show the unit's flat end face beside its side as well, which makes it look up to 5.4 m long.
 */
const COOLER = 3.85;
/** A plan rectangle between two places along the car, w half wide. */
const plan = (a: number, b: number, w: number): Ring => [[a, w], [b, w], [b, -w], [a, -w]];

function roof(m: MeshBuilder, X: At, car: Emu3000Car): void {
  const c = CARS[car], C = BODY.C, e = Math.sign(X(0) - X(1));
  const span = (d0: number, d1: number): Pt => [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  m.scope("air conditioners", () => {
    for (const d1 of c.coolers) {
      const d0 = d1 - COOLER, [a, b] = span(d0, d1), w = 0.98, base = roofHeight(w) - 0.05;
      m.scope("unit", () => {
        // a skirt on the roof, then the pale cover: both ends flat with their corners cut and leaning in, the sides leaning in too
        m.prism("coolerFoot", plan(a + 0.4, b - 0.4, w - 0.03), base, C + 0.07, false);
        const ring = (tip: number, tipW: number, corner: number, rear: number, hw: number): Ring => {
          const r: Array<[number, number]> = [[X(d1 - rear), hw], [X(d0 + corner), hw], [X(d0 + tip), tipW], [X(d0 + tip), -tipW], [X(d0 + corner), -hw], [X(d1 - rear), -hw]];
          return e > 0 ? r : r.map((_, i) => r[r.length - 1 - i]!);
        };
        const low = ring(0, 0.88, 0.1, 0, w), high = ring(0.24, 0.72, 0.32, 0.2, 0.8);
        m.prism("coolerSide", low, C + 0.05, C + 0.13, false);
        m.cap("coolerSide", low, C + 0.05, false);
        m.loft("coolerSide", low, C + 0.13, high, C + 0.42, false);
        m.cap("coolerTop", high, C + 0.42);
        // the joint between its front cover and the machine, the grille by its rear end
        for (const s of [1, -1]) {
          const on = (u0: number, u1: number, v0: number, v1: number, mat: string, out: number): void => {
            const at = (u: number, v: number): Vec3 => [X(u), C + 0.13 + 0.29 * v + out * 0.5, s * (w - 0.18 * v + out)];
            m.facets(mat, [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v0), at(u1, v1), at(u0, v1)], [0, 0.18, s * 0.29]);
          };
          on(d0 + 0.72, d0 + 0.745, 0.02, 0.98, "seam", 0.004);
          on(d1 - 1.45, d1 - 0.3, 0.3, 0.88, "grille", 0.004);
          for (let k = 0; k < 7; k++) on(d1 - 1.4 + k * 0.155, d1 - 1.325 + k * 0.155, 0.36, 0.82, "seamPale", 0.008);
        }
        for (const d of [d0 + 0.67, d1 - 0.35]) for (const s of [1, -1]) { const p = span(d - 0.08, d + 0.08); block(m, "aerialGrey", p[0], p[1], C - 0.1, C + 0.03, ...side(s, 0.93, 1.04)); }
      });
    }
  });
  m.scope("boxes", () => {
    for (const [d0, d1, w, h] of c.boxes) {
      const [a, b] = span(d0, d1), t = Math.min(0.1, h * 0.6);
      m.prism("boxGrey", plan(a, b, w), C - 0.07, C + h - t, false);
      m.loft("boxGrey", plan(a, b, w), C + h - t, plan(a + t, b - t, w - t), C + h, true);
    }
  });
}

/** A post insulator from y0 to y1, its sheds closed below. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  m.prism("insulator", ngon(8, 0.045, 0, x, z), y0, y1 - 0.02, false);
  for (const f of [0.25, 0.5, 0.75]) {
    const r = ngon(8, 0.075, Math.PI / 8, x, z), y = y0 + (y1 - y0) * f;
    m.cap("insulator", r, y - 0.015, false);
    m.prism("insulator", r, y - 0.015, y + 0.015);
  }
  m.cap("steel", ngon(8, 0.05, 0, x, z), y1 - 0.02, false);
  m.prism("steel", ngon(8, 0.05, 0, x, z), y1 - 0.02, y1);
}
/** The single-arm pantograph on four such posts. */
export function drawPantograph(m: MeshBuilder, x: number, roofY: number, raised: boolean): void {
  const baseY = roofY + 0.25;
  m.scope("insulators", () => { for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) post(m, x + dx, z, roofY - 0.08, baseY); });
  singleArm(m, { xc: x, roofY, baseY, h: 1, raised, ownInsulators: true });
}
/** The pantograph car's high-voltage gear: x the pantograph's centre, its front end toward f. */
export function pantographGear(m: MeshBuilder, x: number, C: number): void {
  // measured from the body's front end, the pantograph's centre at PANTO
  const X = (d: number): number => x + (PANTO - d);
  const plinth = (d0: number, d1: number, w: number, h: number): void => m.loft("boxGrey", plan(X(d1), X(d0), w), C - 0.05, plan(X(d1) + 0.05, X(d0) - 0.05, w - 0.05), C + h, true);
  const cable = (a: Vec3, b: Vec3): void => m.rod("lead", a, b, 0.018, 5);
  m.scope("gear", () => {
    plinth(0.12, 0.72, 0.42, 0.13);
    post(m, X(0.36), 0, C + 0.12, C + 0.55);
    plinth(0.86, 1.3, 0.5, 0.08);
    post(m, X(0.98), 0.25, C + 0.07, C + 0.42); post(m, X(1.18), -0.25, C + 0.07, C + 0.42);
    // the vacuum breaker on its base, the arrester behind it
    plinth(1.36, 1.95, 0.6, 0.08);
    for (const z of [0.2, -0.2]) m.prism("breaker", ngon(10, 0.15, 0, X(1.66), z), C + 0.07, C + 0.36);
    m.rod("breaker", [X(1.66), C + 0.42, -0.32], [X(1.66), C + 0.42, 0.32], 0.06, 8);
    cable([X(0.36), C + 0.55, 0], [X(0.98), C + 0.42, 0.25]);
    cable([X(0.98), C + 0.42, 0.25], [X(1.66), C + 0.44, 0.3]);
    cable([X(1.18), C + 0.42, -0.25], [X(1.66), C + 0.44, -0.3]);
    cable([X(1.66), C + 0.44, 0.3], [X(2.15), C + 0.34, 0.45]);
  });
  m.scope("louvred box", () => {
    const a = X(4.93), b = X(4.45), w = 0.55;
    block(m, "boxGrey", a, b, C - 0.06, C + 0.44, -w, w);
    for (const s of [1, -1]) for (let k = 0; k < 5; k++) { const y = C + 0.06 + k * 0.075, z = s * (w + 0.004); m.facets("seam", [[a + 0.05, y, z], [b - 0.05, y, z], [b - 0.05, y + 0.03, z], [a + 0.05, y, z], [b - 0.05, y + 0.03, z], [a + 0.05, y + 0.03, z]], [0, 0, s]); }
  });
}
/** The pantograph's centre behind the car's front end. */
export const PANTO = 3.0;

// ---------------------------------------------------------------------------
// under the floor

const HEM = BODY.B - 0.006;
/** A case from d0 to d1 hung at the hem, chamfered below, its face in lids with locks or in framed louvres. */
function equipment(m: MeshBuilder, x0: number, x1: number, y0: number, panels: number, look: Look): void {
  const hw = 1.33, w = (x1 - x0) / panels;
  const ring: Ring = [[-hw + 0.06, y0], [hw - 0.06, y0], [hw, y0 + 0.06], [hw, HEM - 0.03], [-hw, HEM - 0.03], [-hw, y0 + 0.06]];
  const mat = look === "pale" ? "casePale" : "caseGrey";
  m.sweep(mat, "x", ring, x0, ring, x1);
  for (const s of [1, -1]) for (let i = 0; i < panels; i++) {
    const a = x0 + i * w + 0.03, b = x0 + (i + 1) * w - 0.03, zf = s * (hw + 0.021);
    const mark = (mt: string, u0: number, u1: number, v0: number, v1: number): void => m.facets(mt, [[u0, v0, zf], [u1, v0, zf], [u1, v1, zf], [u0, v0, zf], [u1, v1, zf], [u0, v1, zf]], [0, 0, s]);
    block(m, `${mat}Lid`, a, b, y0 + 0.09, HEM - 0.06, ...side(s, hw - 0.02, hw + 0.016));
    if (look === "louvre") for (const [u0, u1] of [[0.08, 0.46], [0.54, 0.92]] as readonly Pt[]) {
      const p = a + (b - a) * u0, q = a + (b - a) * u1;
      mark("slot", p, q, y0 + 0.17, HEM - 0.13);
      for (let k = 0; k < 4; k++) { const x = p + ((q - p) * (k + 0.6)) / 4.2; m.facets("caseBar", [[x, y0 + 0.17, zf + s * 0.004], [x + 0.03, y0 + 0.17, zf + s * 0.004], [x + 0.03, HEM - 0.13, zf + s * 0.004], [x, y0 + 0.17, zf + s * 0.004], [x + 0.03, HEM - 0.13, zf + s * 0.004], [x, HEM - 0.13, zf + s * 0.004]], [0, 0, s]); }
    }
    else {
      const c = (a + b) / 2, y = (y0 + HEM) / 2;
      for (const x of [a + 0.16, b - 0.16]) mark("slot", x - 0.012, x + 0.012, y - 0.03, y + 0.07);
      if (look === "pale") mark("plateWhite", c - 0.17, c + 0.17, y - 0.05, y + 0.07); else mark("plateYellow", c - 0.04, c + 0.04, y - 0.02, y + 0.05);
    }
  }
}
function underfloor(m: MeshBuilder, X: At, c: CarSpec, trucks: readonly number[], length: number, end: boolean): void {
  const span = (d0: number, d1: number): Pt => [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  const bar = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => { const x = span(d0, d1); block(m, mat, x[0], x[1], y0, y1, z0, z1); };
  const a = trucks[0]! + 1.75, e = trucks[1]! - 1.75;
  // the frame's middle beam with the ducts and pipes along it, headstocks over the bogies
  bar("under", a, e, 0.56, HEM - 0.004, -0.9, 0.9);
  for (const s of [1, -1]) {
    const p = side(s, 1.3, 1.36), q = side(s, 0.95, 1.05);
    bar("under", a - 1.6, e + 1.6, 0.88, HEM + 0.001, p[0], p[1]);
    bar("under", trucks[1]! + 1.62, length - 0.16, 0.86, HEM + 0.001, p[0], p[1]);
    bar("caseDark", a, e, 0.74, 0.82, q[0], q[1]);
  }
  c.cases.forEach((k) => { const x = span(k[0], k[1]); equipment(m, x[0], x[1], k[2], k[3], k[4]); });
  // the round air tanks across the car, their domed ends pale
  const tank = (d: number, y: number, r: number, z: number): void => {
    const x = X(d), big = ngon(12, r, 0, x, y), mid = ngon(12, r * 0.8, 0, x, y), small = ngon(12, r * 0.35, 0, x, y);
    for (const s of [1, -1]) {
      extrude(m, "tank", "z", big, side(s, 0.7, z - 0.13));
      if (s > 0) { m.sweep("tank", "z", big, z - 0.13, mid, z - 0.04, false); m.sweep("tank", "z", mid, z - 0.04, small, z); }
      else { m.sweep("tank", "z", mid, -z + 0.04, big, -z + 0.13, false); m.sweep("tank", "z", small, -z, mid, -z + 0.04); }
      for (const dx of [-0.13, 0.13]) block(m, "under", x + dx - 0.02, x + dx + 0.02, y, HEM, ...side(s, 0.8, z - 0.14));
    }
  };
  for (const d of c.tanks) tank(d, 0.62, 0.26, 1.28);
  // the grey dome under each inner end, the steps beside it
  for (const d of end ? [length - 0.5] : [0.5, length - 0.5]) tank(d, 0.62, 0.21, 1.2);
  for (const s of [1, -1]) {
    const x = X(length - 0.95), z = side(s, 1.2, 1.32);
    for (const dx of [-0.14, 0.14]) block(m, "under", x + dx - 0.015, x + dx + 0.015, 0.4, 0.87, z[0], z[1]);
    for (const yy of [0.4, 0.62]) block(m, "under", x - 0.125, x + 0.125, yy, yy + 0.03, z[0], z[1]);
  }
}

/** The pale shields standing off the end walls beside the gangway, louvred at their feet. */
function endShields(m: MeshBuilder, X: At, ds: ReadonlyArray<Pt>): void {
  m.scope("end shields", () => {
    for (const d of ds) for (const s of [1, -1]) {
      const a = Math.min(X(d[0]), X(d[0] + d[1] * 0.11)), b = Math.max(X(d[0]), X(d[0] + d[1] * 0.11));
      block(m, "shield", a, b, 1.32, 3.02, ...side(s, 1.14, 1.4));
      block(m, "shield", a, b, 0.96, 1.26, ...side(s, 1.14, 1.4));
      for (let k = 0; k < 3; k++) { const y = 1.02 + k * 0.075, z = s * 1.404; m.facets("seam", [[a + 0.02, y, z], [b - 0.02, y, z], [b - 0.02, y + 0.03, z], [a + 0.02, y, z], [b - 0.02, y + 0.03, z], [a + 0.02, y + 0.03, z]], [0, 0, s]); }
    }
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, car: Emu3000Car, digits: string, place: string, bodyLength: number, trucks: readonly number[]): void {
  const c = CARS[car], end = car === "ed", from = end ? JOIN : 0;
  const X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1)), length = bodyLength + from;
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => { sidePaint(m, X, s, car, from, length); marks(m, X, e, s, car, digits, place); }); });
  m.scope("roof", () => roof(m, X, car));
  m.scope("underfloor", () => underfloor(m, X, c, trucks.map((d) => d + from), length, end));
  endShields(m, X, end ? [[length, 1]] : [[0, -1], [length, 1]]);
}
