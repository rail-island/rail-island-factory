// The CSD 386.001 "Fricek" (2'C1' h3, Skoda 1927, works number 386), the only streamlined
// steam locomotive of the CSD: cased in the Moravska Ostrava works in the winter of
// 1937-1938, scrapped in 1949. Drawn as it ran from Bratislava from 1939, when the casing
// over the motion had been cut away so that the rod bearings would run cooler: green, five
// orange stripes a side running together into an arrow on the nose, red between them.
//
// Measured on a side drawing of the casing (40.9 px/m by the published 23,260 mm of the
// uncased engine and tender) and on three photographs whose cameras were solved together
// with it (assets/steam-386/SOURCES.md; none is free, so none is stored). Heights and
// lengths are good to about 5 cm. The casing measures 3.2 - 3.4 m across and 4.75 m high
// there; it is drawn 3.05 m wide and 4.66 m high, inside the game's gauge.
//   axles 2.10, 4.60, 6.16, 8.14, 10.12 and 13.37 m; ledge 2.36; nose 0.28 at 1 m, 0.60 at
//   the ledge, 0.90 at the lamp, its crown 1.83; cut-out 3.98 - 11.27 up to 2.10; plates
//   beside the chimney from 1.8; cab 12.49 - 14.23, roof to 15.2; stripes 3.46 - 3.27,
//   3.06, 2.80 and 2.53 on the casing, 2.36 - 2.19 on the skirt.
// See docs/models/recognisable-steam.md.
//
// Every length is in metres along the locomotive from its front buffer heads,
// y up from the rail top, z to its right.

import { csdNumberPlate, csdPalette, grabRail } from "./csdSteamParts.ts";
import { csd386Tender, csd386TenderFar } from "./csd386Tender.ts";
import { at, back, farModel, FLANK, HALF, LEDGE, quad, SHEET, strip, type Table } from "./csd386Shell.ts";
import { hoop, line, lying, onSide, pipe, sheet, turned, type Place } from "./fr241pParts.ts";
import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { LOD_GLASS } from "./lodKit.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";

export const CSD386_NUMBER = "386.001";
/** The joint to the tender, under the rear edge of the cab's roof. */
export const CSD386_JOINT = 15.22;

const LEAD = [2.1, 4.6];
const COUPLED = [6.16, 8.14, 10.12];
const TRAIL = 13.37;

export const CSD386_PAINT = "#3c6b3e";
export const CSD386_COLOURS: Record<string, MaterialSpec> = {
  lining: { color: "#e2921c", roughness: 0.5 },
  red: { color: "#ad3121", roughness: 0.5 },
  seam: { color: "#2a4d2d", roughness: 0.6 },
  shutter: { color: "#2f5633", roughness: 0.6 },
  beam: { color: "#2b2d2f", roughness: 0.6 },
  paint: { color: CSD386_PAINT, roughness: 0.42 },
};

// --- the sheets ---------------------------------------------------------------------------------

/** The skirt's nose: how far back its tip and the lines where it runs into the flanks stand. */
const TIP: Table = [[0.26, 0.62], [0.42, 0.46], [0.62, 0.35], [0.86, 0.28], [1.17, 0.27], [1.6, 0.37], [2.0, 0.49], [LEDGE, 0.6]];
const BASE: Table = [[0.26, 1.42], [0.42, 1.36], [0.62, 1.3], [0.86, 1.25], [1.17, 1.3], [1.6, 1.46], [2.0, 1.66], [LEDGE, 1.85]];
/** The casing's nose above it: a leaning cone to 3.53, a dome over it. */
const DOME_X = 1.83;
const CONE: Table = [[LEDGE, 0.605], [2.9, 0.75], [3.53, 0.9], [3.7, 0.95], [3.9, 1.05], [4.08, 1.2], [4.22, 1.36], [4.32, 1.56], [4.38, DOME_X - 0.02]];
const ARCH: Table = [[LEDGE, 1.18], [2.9, 1.095], [3.53, 1.0], [3.7, 0.965], [3.9, 0.88], [4.08, 0.76], [4.22, 0.61], [4.32, 0.42], [4.38, 0.03]];
/** Behind the nose: the flank, the fold at the handrail, the plate leaning in to the crown. */
const FOLD: Pt = [3.74, 0.955];
const CROWN: Pt = [4.6, 0.62];
const CASING: Table = [[LEDGE, 1.18], [2.9, 1.095], [3.53, 1.0], FOLD, CROWN, [4.66, 0.55]];

/** A point of a nose at angle a (0 ahead, 90 to the right) and height y. */
type Nose = (a: number, y: number) => Vec3;
const nose = (tip: Table, base: (y: number) => number, half: Table, n: number): Nose => (a, y) => {
  const r = (a * Math.PI) / 180;
  const c = Math.abs(a) >= 90 ? 0 : Math.cos(r) ** (2 / n);
  const s = Math.sign(r) * Math.abs(Math.sin(r)) ** (2 / n);
  return [base(y) - (base(y) - at(tip, y)) * c, y, at(half, y) * s];
};
export const skirtNose = nose(TIP, (y) => at(BASE, y), FLANK, 1.75);
export const casingNose = nose(CONE, () => DOME_X, ARCH, 1.9);

/** The stripes on the nose, bottom to top: the edges between paint and stripe by angle, and the paint above each. */
const EDGES: Array<{ over: string; y: Table }> = [
  { over: "lining", y: [[0, 0.55], [2, 0.75], [6, 1.07], [10.5, 1.2], [16, 1.34], [24, 1.56], [32, 1.71], [43, 1.9], [57, 2.07], [73, 2.15], [90, 2.19]] },
  { over: "red", y: [[0, 1.44], [2, 1.445], [6, 1.45], [10.5, 1.47], [16, 1.6], [24, 1.81], [32, 1.98], [43, 2.17], [57, 2.29], [73, 2.34], [90, LEDGE]] },
  { over: "lining", y: [[0, 1.45], [2, 1.46], [6, 1.5], [10.5, 1.6], [16, 1.75], [24, 1.96], [32, 2.16], [43, 2.3], [57, 2.38], [73, 2.47], [90, 2.5]] },
  { over: "red", y: [[0, 1.46], [2, 1.475], [6, 1.53], [10.5, 1.65], [16, 1.8], [24, 2.01], [32, 2.21], [43, 2.36], [57, 2.445], [73, 2.535], [90, 2.565]] },
  { over: "lining", y: [[0, 1.47], [2, 1.495], [6, 1.575], [10.5, 1.68], [16, 1.84], [24, 2.09], [32, 2.31], [43, 2.46], [57, 2.65], [73, 2.75], [90, 2.77]] },
  { over: "red", y: [[0, 1.48], [2, 1.51], [6, 1.61], [10.5, 1.73], [16, 1.89], [24, 2.145], [32, 2.36], [43, 2.515], [57, 2.71], [73, 2.81], [90, 2.83]] },
  { over: "lining", y: [[0, 1.49], [2, 1.53], [6, 1.65], [10.5, 1.8], [16, 2.04], [24, 2.26], [32, 2.46], [43, 2.69], [57, 2.89], [73, 3.0], [90, 3.03]] },
  { over: "red", y: [[0, 1.5], [2, 1.545], [6, 1.69], [10.5, 1.85], [16, 2.1], [24, 2.32], [32, 2.52], [43, 2.75], [57, 2.95], [73, 3.06], [90, 3.09]] },
  { over: "lining", y: [[0, 1.52], [2, 1.57], [6, 1.79], [10.5, 2.03], [16, 2.29], [24, 2.47], [32, 2.68], [43, 2.92], [57, 3.12], [73, 3.23], [90, 3.27]] },
  { over: "paint", y: [[0, 1.6], [2, 1.86], [6, 2.12], [10.5, 2.35], [16, 2.52], [24, 2.76], [32, 2.97], [43, 3.18], [57, 3.33], [73, 3.42], [90, 3.46]] },
];
const ANGLES = EDGES[0]!.y.map(([a]) => a);

/** A convex polygon of (angle, height) cut at the straight line `f`: the part below it and the part above. */
function cut(poly: Pt[], f: (a: number) => number): [Pt[], Pt[]] {
  const [low, high]: [Pt[], Pt[]] = [[], []];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]!;
    const [dp, dq] = [p[1] - f(p[0]), q[1] - f(q[0])];
    if (dp <= 1e-9) low.push(p);
    if (dp >= -1e-9) high.push(p);
    if ((dp < -1e-9 && dq > 1e-9) || (dp > 1e-9 && dq < -1e-9)) {
      const k = dp / (dp - dq);
      const r: Pt = [p[0] + k * (q[0] - p[0]), p[1] + k * (q[1] - p[1])];
      low.push(r);
      high.push(r);
    }
  });
  return [low, high];
}

/** A nose's sheet between the rows `ys`, each facet cut along the stripes, so that the paint lies in the sheet itself. */
function paintedNose(t: Steam, f: Nose, ys: readonly number[]): void {
  for (const s of [-1, 1]) for (let i = 0; i + 1 < ANGLES.length; i++) {
    const [a, b] = [ANGLES[i]!, ANGLES[i + 1]!];
    for (let j = 0; j + 1 < ys.length; j++) {
      const [y0, y1] = [ys[j]!, ys[j + 1]!];
      for (const tri of [[[a, y0], [b, y0], [b, y1]], [[a, y0], [b, y1], [a, y1]]] as Pt[][]) {
        const p = tri.map(([u, v]) => { const [x, y, z] = f(u, v); return [t.X(x), y, s * z] as Vec3; });
        // the facet is flat, so its corners' weights place every point of it
        const [A, B, C] = tri as [Pt, Pt, Pt];
        const det = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
        const place = ([u, v]: Pt): Vec3 => {
          const k = ((u - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (v - A[1])) / det;
          const l = ((B[0] - A[0]) * (v - A[1]) - (u - A[0]) * (B[1] - A[1])) / det;
          return p[0]!.map((c, q) => c + k * (p[1]![q]! - c) + l * (p[2]![q]! - c)) as Vec3;
        };
        const mid = f((a + b) / 2, (y0 + y1) / 2);
        const n: Vec3 = [DOME_X + 0.3 - mid[0], y0 >= 3.7 ? 1 : 0, s * mid[2]];
        const lay = (mt: string, poly: Pt[]) => { if (poly.length > 2) { const q = poly.map(place); t.m.facets(mt, q.slice(2).flatMap((r, m) => [q[0]!, q[m + 1]!, r]), n); } };
        let rest: Pt[] = tri;
        let mt = "paint";
        for (const e of EDGES) {
          const [low, high] = cut(rest, (u) => at(e.y, u));
          lay(mt, low);
          rest = high;
          mt = e.over;
        }
        lay(mt, rest);
      }
    }
  }
}

/** The stripes on the flank of the casing and the cab: foot, head, and how far back the red under each reaches. */
const STRIPES: Array<{ y0: number; y1: number; red: number }> = [
  { y0: 2.5, y1: 2.565, red: 0 },
  { y0: 2.77, y1: 2.83, red: 2.73 },
  { y0: 3.03, y1: 3.09, red: 3.26 },
  { y0: 3.27, y1: 3.46, red: 3.9 },
];

const CUT = { x0: 3.98, x1: 11.27, top: 2.1, r: 0.32 };
const CAB = { slant: 11.78, x0: 12.49, x1: 14.23, sill: 3.05, eave: 3.76 };
const END = CSD386_JOINT;

/** Marks on the skirt: a dark opening that follows the flank. */
function slot(t: Steam, mt: string, s: number, x0: number, x1: number, y0: number, y1: number, off = 0.006): void {
  strip(t, mt, s, FLANK.map(([y, z]): Pt => [y, z + off]), y0, y1, () => x0, () => x1);
}

function skirts(t: Steam): void {
  const m = t.m;
  m.scope("skirts", () => {
    m.scope("nose", () => paintedNose(t, skirtNose, FLANK.map((p) => p[0])));
    for (const s of [-1, 1]) {
      const base = (y: number) => at(BASE, y);
      const c = (x: number) => () => x;
      strip(t, "paint", s, FLANK, 0.26, CUT.top, base, c(CUT.x0));
      strip(t, "paint", s, FLANK, 0.26, CUT.top, c(CUT.x1), c(CAB.x1));
      strip(t, "paint", s, FLANK, CUT.top, 2.19, base, c(CAB.x1));
      strip(t, "lining", s, FLANK, 2.19, LEDGE, base, c(CAB.x1));
      // the opening's rounded upper corners
      for (const [x, d] of [[CUT.x0, 1], [CUT.x1, -1]] as const) {
        const arc = [0, 1, 2, 3, 4].map((i): Pt => { const a = (i * Math.PI) / 8; return [x + d * CUT.r * (1 - Math.sin(a)), CUT.top - CUT.r * (1 - Math.cos(a))]; });
        const on = (p: Pt): Vec3 => [t.X(p[0]), p[1], s * HALF];
        m.facets("paint", arc.slice(1).flatMap((q, i) => [on([x, CUT.top]), on(arc[i]!), on(q)]), [0, 0, s]);
      }
      // the edge of the sheet round the opening, the dark ends behind it
      t.sideBox("inside", s, 3.9, CUT.x0 - 0.004, 0.5, 2.3, 0.62, 1.5);
      t.sideBox("inside", s, CUT.x1 + 0.004, 11.34, 0.5, 2.3, 0.62, 1.5);
      t.sideBox("inside", s, 3.9, 11.34, 2.25, 2.33, 0.5, 1.51);
      t.sideBox("seam", s, CUT.x0 + CUT.r, CUT.x1 - CUT.r, CUT.top - 0.012, CUT.top + 0.02, HALF - 0.05, HALF - 0.004);
      // the ledge, narrowing to nothing round the nose
      for (let i = 0; i + 1 < ANGLES.length; i++) {
        const [a, b] = [ANGLES[i]!, ANGLES[i + 1]!];
        const [p, q, r, u] = [skirtNose(a, LEDGE), skirtNose(b, LEDGE), casingNose(b, LEDGE), casingNose(a, LEDGE)];
        quad(t, "paint", s, [p, q, r, u], [0, 1, 0]);
      }
      quad(t, "paint", s, [[1.85, LEDGE, HALF], [CAB.slant, LEDGE, HALF], [CAB.slant, LEDGE, 1.17], [DOME_X, LEDGE, 1.18]], [0, 1, 0]);
      quad(t, "paint", s, [[CAB.slant, LEDGE, HALF], [CAB.x0, LEDGE, HALF], [CAB.x0, LEDGE, HALF - 0.01], [CAB.slant, LEDGE, 1.17]], [0, 1, 0]);
      // the open shutter ahead of the cylinders, the closed one over the trailing wheel
      slot(t, "inside", s, 2.15, 2.8, 0.62, 1.86);
      slot(t, "shutter", s, 12.7, 13.52, 0.56, 1.22);
      for (const y of [0.9, 1.01, 1.12]) sheet(t, "seam", onSide(t, s, HALF + 0.009), [[12.7, y], [13.52, y], [13.52, y + 0.015], [12.7, y + 0.015]], [0, 0, s]);
      // the riveted joints of the sheets
      for (const x of [3.0, 11.36, 12.5]) slot(t, "seam", s, x, x + 0.016, 0.42, 2.17, 0.004);
      for (const x of [5.23, 7.18, 9.21]) slot(t, "seam", s, x, x + 0.016, CUT.top + 0.02, 2.17, 0.004);
      // the riveted joint round the nose under the doors
      const ring = ANGLES.filter((a) => a >= 6).map((a) => skirtNose(a, 1.17));
      for (let i = 0; i + 1 < ring.length; i++) {
        const [p, q] = [ring[i]!, ring[i + 1]!];
        const d: Vec3 = [-(q[2] - p[2]), 0, q[0] - p[0]];
        const l = Math.hypot(d[0], d[2]);
        const o = (v: Vec3, y: number): Vec3 => [v[0] + (d[0] / l) * 0.005, y, v[2] + (d[2] / l) * 0.005];
        quad(t, "seam", s, [o(p, 1.17), o(q, 1.17), o(q, 1.185), o(p, 1.185)], [d[0] > 0 ? -1 : 1, 0, 1]);
      }
    }
    // the backs of the sheets, seen through the opening and from low down
    for (const s of [-1, 1]) {
      back(t, s, FLANK, 0.26, LEDGE - 0.02, 1.86, CUT.x0);
      back(t, s, FLANK, 0.26, LEDGE - 0.02, CUT.x1, CAB.x1);
      const ys = FLANK.map((p) => p[0]);
      const inner = (a: number, y: number): Vec3 => {
        const [p, q] = [skirtNose(a, y), Math.min(1, (90 - a) / 20)];
        return [p[0] + SHEET * q, y, p[2] - SHEET * Math.min(1, a / 20)];
      };
      for (let i = 0; i + 1 < ANGLES.length; i++) {
        const [a, b] = [ANGLES[i]!, ANGLES[i + 1]!];
        const away = inner((a + b) / 2, 1.2);
        for (let j = 0; j + 2 < ys.length; j++) quad(t, "inside", s, [inner(a, ys[j]!), inner(b, ys[j]!), inner(b, ys[j + 1]!), inner(a, ys[j + 1]!)], [away[0] - 1.9, 0, -away[2]]);
        const y = ys[0]!;
        quad(t, "seam", s, [skirtNose(a, y), skirtNose(b, y), inner(b, y), inner(a, y)], [0, -1, 0]);
      }
      for (let j = 0; j + 2 < ys.length; j++) quad(t, "inside", s, [inner(90, ys[j]!), [1.87, ys[j]!, inner(90, ys[j]!)[2]], [1.87, ys[j + 1]!, inner(90, ys[j + 1]!)[2]], inner(90, ys[j + 1]!)], [0, 0, -1]);
      quad(t, "seam", s, [skirtNose(90, ys[0]!), [1.87, ys[0]!, FLANK[0]![1]], [1.87, ys[0]!, FLANK[0]![1] - SHEET], inner(90, ys[0]!)], [0, -1, 0]);
      // the skirt's top closed from below between the flank's joint with the nose and the frames
      const z = HALF - SHEET;
      quad(t, "inside", s, [[1.86, 2.0, 0], [CUT.x0, 2.0, 0], [CUT.x0, 2.0, z], [1.86, 2.0, z]], [0, -1, 0]);
      for (let i = 0; i + 1 < ANGLES.length; i++) quad(t, "inside", s, [inner(ANGLES[i]!, 2.0), inner(ANGLES[i + 1]!, 2.0), [1.86, 2.0, z], [1.86, 2.0, 0]], [0, -1, 0]);
    }
  });
}

function casing(t: Steam): void {
  const m = t.m;
  const c = (x: number) => () => x;
  m.scope("boiler casing", () => {
    m.scope("nose", () => paintedNose(t, casingNose, CONE.map((p) => p[0])));
    m.scope("flanks", () => {
      for (const s of [-1, 1]) {
        const end = c(CAB.slant);
        const row = (mt: string, y0: number, y1: number, a = DOME_X, b?: number) => strip(t, mt, s, CASING, y0, y1, c(a), b ? c(b) : end);
        let y = LEDGE;
        for (const k of STRIPES) {
          if (k.red) row("red", y, k.y0, DOME_X, k.red);
          row("paint", y, k.y0, k.red || DOME_X);
          row("lining", k.y0, k.y1);
          y = k.y1;
        }
        row("paint", y, FOLD[0]);
      }
    });
    m.scope("chimney plates", () => {
      // the flanks' upper sheets, leaning in to the crown; ahead of 4.74 m they stand free
      // either side of the chimney, black inside
      const front: Table = [[FOLD[0], 1.86], [4.1, 1.78], [4.35, 1.82], [4.5, 1.92], CROWN.map((v, i) => (i ? 2.06 : v)) as Pt, [4.66, 2.2]];
      const edge = (y: number) => at(front, y);
      const inner: Table = CASING.map(([y, z]): Pt => [y, z - 0.035]);
      const ys = front.map((p) => p[0]);
      const back = 4.74;
      for (const s of [-1, 1]) {
        for (let i = 0; i + 1 < ys.length; i++) {
          const [a, b] = [ys[i]!, ys[i + 1]!];
          const [za, zb] = [at(CASING, a), at(CASING, b)];
          const n: Vec3 = [0, za - zb, b - a];
          quad(t, "paint", s, [[edge(a), a, za], [12.4, a, za], [12.4, b, zb], [edge(b), b, zb]], n);
          const [ia, ib] = [at(inner, a), at(inner, b)];
          quad(t, "black", s, [[edge(a), a, ia], [back, a, ia], [back, b, ib], [edge(b), b, ib]], [0, -n[1], -n[2]]);
          quad(t, "black", s, [[edge(a), a, za], [edge(b), b, zb], [edge(b), b, ib], [edge(a), a, ia]], [1, 0.2, 0]);
        }
        quad(t, "black", s, [[2.2, 4.66, 0.55], [back, 4.66, 0.55], [back, 4.66, 0.515], [2.2, 4.66, 0.515]], [0, 1, 0]);
        // the closed crown behind
        quad(t, "paint", s, [[back, 4.66, 0.55], [12.4, 4.66, 0.55], [12.4, 4.66, 0], [back, 4.66, 0]], [0, 1, 0]);
        // the shaft's floor: the nose's arch run on, and its rear wall
        const arch = ARCH.filter(([y]) => y >= 3.7);
        for (let i = 0; i + 1 < arch.length; i++) {
          const [[a, za], [b, zb]] = [arch[i]!, arch[i + 1]!];
          quad(t, "smokebox", s, [[DOME_X, a, za], [back, a, za], [back, b, zb], [DOME_X, b, zb]], [0, za - zb, b - a]);
        }
        quad(t, "smokebox", s, [[DOME_X, 4.38, 0.03], [back, 4.38, 0.03], [back, 4.38, 0], [DOME_X, 4.38, 0]], [0, 1, 0]);
        quad(t, "black", s, [[back, 4.0, 0], [back, 4.0, 0.86], [back, 4.66, 0.515], [back, 4.66, 0]], [1, 0, 0]);
        quad(t, "black", s, [[DOME_X, 3.7, 0.93], [DOME_X, 3.7, 0.96], [2.0, FOLD[0], 0.95], [2.0, FOLD[0], 0.92]], [0.3, 1, 0]);
        quad(t, "black", s, [[1.81, 3.69, 0.91], [1.81, 3.69, 0.98], [2.01, 3.735, 0.96], [2.01, 3.735, 0.91]], [-0.3, -1, 0]);
      }
      const rear: Pt[] = [[0.7, 4.38], [CROWN[1], CROWN[0]], [0.55, 4.66]];
      sheet(t, "paint", ([z, y]) => [t.X(12.4), y, z], mirrored(rear), [-1, 0, 0]);
    });
    m.scope("chimney", () => {
      m.emit("smoke", [t.X(3.2), 4.64, 0], 0.24);
      turned(t, "smokebox", 3.2, 0, [[0.36, 4.3], [0.3, 4.4], [0.29, 4.56], [0.32, 4.6], [0.31, 4.64]], 16);
      sheet(t, "inside", ([u, v]) => [t.X(3.2) + u, 4.644, v], ngon(12, 0.23, 0, 0, 0) as Pt[], [0, 1, 0]);
    });
    m.scope("joints", () => {
      const low = CASING.filter((p) => p[0] <= FOLD[0]).map(([y, z]): Pt => [y, z + 0.004]);
      const high = CASING.map(([y, z]): Pt => [y, z + 0.005]);
      for (const s of [-1, 1]) {
        for (const x of [4.53, 5.78, 7.18, 8.63, 10.29]) strip(t, "seam", s, low, 3.46, FOLD[0], c(x), c(x + 0.014));
        for (const x of [3.36, 4.53, 5.78, 7.18, 8.63, 10.29]) strip(t, "seam", s, high, FOLD[0] + 0.06, 4.6, c(x), c(x + 0.014));
        // the lower sheets' upper edge
        strip(t, "seam", s, low, 3.69, 3.706, c(DOME_X), end386);
        // the dome's riveted edge and the joint of the two doors
        const ring = ANGLES.map((a) => casingNose(a, 3.53));
        for (let i = 0; i + 1 < ring.length; i++) {
          const [p, q] = [ring[i]!, ring[i + 1]!];
          const o = (v: Vec3, y: number): Vec3 => [v[0] - 0.012 * Math.max(0.2, 1 - v[2]), y, v[2] + 0.012 * Math.min(1, v[2])];
          quad(t, "seam", s, [o(p, 3.52), o(q, 3.52), o(q, 3.536), o(p, 3.536)], [-1, 0, 1].map((v, k) => (k ? v : 1)) as Vec3);
        }
      }
      for (const [y0, y1] of [[LEDGE, 2.9], [2.9, 3.51]] as const) {
        const f = (y: number, z: number): Vec3 => [t.X(at(CONE, y) - (z ? -0.002 : 0.006)), y, z];
        for (const g of [-0.013, 0.013]) m.facets("seam", [f(y0, 0), f(y0, g), f(y1, g), f(y0, 0), f(y1, g), f(y1, 0)], [1, 0, 0]);
      }
    });
  });
}
const end386 = (): number => CAB.slant;

// --- what stands out of the casing --------------------------------------------------------------

function fittings(t: Steam): void {
  const m = t.m;
  const skin = (y: number) => at(CASING, y);
  m.scope("headlight", () => {
    const [x, y] = [0.93, 3.66];
    hoop(t, "black", x + 0.12, ngon(16, 0.165, 0, 0, y), x - 0.05, ngon(16, 0.155, 0, 0, y));
    hoop(t, "chrome", x - 0.05, ngon(16, 0.155, 0, 0, y), x - 0.07, ngon(16, 0.13, 0, 0, y), true);
    hoop(t, "lampHead", x - 0.07, ngon(14, 0.12, 0, 0, y), x - 0.08, ngon(14, 0.11, 0, 0, y), true);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      // set in the skirt behind glass, a broad white ring round each
      const [a, y] = [34.5, 1.5];
      const c = skirtNose(a, y);
      const [u, v] = [skirtNose(a + 6, y), skirtNose(a - 6, y)];
      const w = skirtNose(a, y + 0.2);
      const E = [u[0] - v[0], 0, u[2] - v[2]];
      const el = Math.hypot(E[0]!, E[2]!);
      const e: Vec3 = [E[0]! / el, 0, E[2]! / el];
      const g: Vec3 = [w[0] - c[0], w[1] - c[1], w[2] - c[2]];
      const gl = Math.hypot(...g);
      const h = g.map((q) => q / gl) as Vec3;
      // e runs outward and back, h up: their product looks out of the nose
      const n: Vec3 = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]];
      const ring = (r: number, off: number): Vec3[] => ngon(18, r, 0, 0, 0).map(([p, q]) => [0, 1, 2].map((k) => c[k]! + p * e[k]! + q * h[k]! + off * n[k]!) as Vec3).map(([X, Y, Z]): Vec3 => [t.X(X), Y, s * Z]);
      const out: Vec3 = [-n[0], n[1], s * n[2]];
      const band = (mt: string, p: Vec3[], q: Vec3[], dir: (i: number) => Vec3) => p.forEach((_, i) => { const j = (i + 1) % p.length; m.facets(mt, [p[i]!, p[j]!, q[j]!, p[i]!, q[j]!, q[i]!], dir(i)); });
      const [rim, face, lip, glass] = [ring(0.22, -0.14), ring(0.215, 0.035), ring(0.148, 0.035), ring(0.148, 0.02)];
      const C: Vec3 = [t.X(c[0]), c[1], s * c[2]];
      const away = (i: number, k = 1): Vec3 => face[i]!.map((q, d) => k * (q - C[d]!)) as Vec3;
      band("white", rim, face, (i) => away(i));
      band("white", face, lip, () => out);
      band("white", lip, glass, (i) => away(i, -1));
      m.facets("lampHead", glass.slice(2).flatMap((q, i) => [glass[0]!, glass[i + 1]!, q]), out);
    }
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.875;
      const o = (r: number, n = 14) => ngon(n, r, 0, z, 1.06);
      hoop(t, "headMetal", 0.05, o(0.215), 0, o(0.2), true);
      hoop(t, "headMetal", 0.05, o(0.215), 0.065, o(0.1), false);
      hoop(t, "black", 0.2, o(0.15, 10), 0.05, o(0.15, 10));
      // the cased sleeve running back into the skirt
      m.sweep("paint", "x", o(0.23), t.X(0.74), o(0.215), t.X(0.36), true);
      hoop(t, "paint", 0.36, o(0.215), 0.2, o(0.195), true);
    }
  });
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      const [y, z] = [3.83, skin(3.83) + 0.075];
      m.rod("steel", [t.X(2.15), y, s * z], [t.X(11.8), y, s * z], 0.024, 6);
      for (const x of [2.4, 4.4, 6.3, 8.2, 10.1, 11.6]) m.rod("fitting", [t.X(x), y, s * z], [t.X(x), y - 0.04, s * (z - 0.1)], 0.018, 4, false);
    }
  });
  m.scope("valve covers", () => {
    for (const s of [-1, 1]) {
      // the drop-shaped covers: blunt ahead, pointed behind
      const drop = (x0: number, x1: number, y: number, h: number, w: number) => {
        const z = skin(y);
        const k: Array<[number, number, number]> = [[0, 0.45, 0.4], [0.12, 0.85, 0.85], [0.35, 1, 1], [0.7, 0.6, 0.6], [1, 0.12, 0.05]];
        for (let i = 0; i + 1 < k.length; i++) {
          const o = ([f, a, b]: [number, number, number]) => [t.X(x0 + f * (x1 - x0)), ([[-0.02, -h], [w * 0.55, -h * 0.8], [w, -h * 0.2], [w * 0.9, h * 0.45], [w * 0.4, h * 0.95], [-0.14, h]] as Pt[]).map(([p, q]): Pt => [s * (z - 0.04 + p * b), y + q * a])] as const;
          const [[xa, ra], [xb, rb]] = [o(k[i]!), o(k[i + 1]!)];
          m.sweep("paint", "x", rb, xb, ra, xa, i === 0);
        }
      };
      drop(6.5, 7.12, 3.24, 0.15, 0.2);
      drop(6.38, 7.05, 4.3, 0.12, 0.17);
      m.rod("fitting", [t.X(6.75), 3.26, s * (skin(3.26) + 0.1)], [t.X(6.75), 3.27, s * (skin(3.26) + 0.24)], 0.02, 5);
      // the window beside the whistle, the grille low on the flank
      strip(t, "inside", s, CASING.map(([y, q]): Pt => [y, q + 0.007]), 4.16, 4.5, () => 10.4, () => 10.75);
      strip(t, "inside", s, CASING.map(([y, q]): Pt => [y, q + 0.007]), LEDGE + 0.1, 3.05, () => 3.95, () => 4.72);
      for (const [x, y] of [[5.1, 2.66], [5.45, 2.66], [8.1, 2.9], [8.9, 2.66], [9.3, 2.66], [10.2, 2.66]] as const) m.rod("fitting", [t.X(x), y, s * skin(y)], [t.X(x), y, s * (skin(y) + 0.03)], 0.022, 5);
    }
  });
  m.scope("compressor cover", () => {
    // on the engine's right only: a sloping hood behind the nose
    const [a, b] = [1.95, 2.84];
    const o: Pt[] = [[skin(3.44) - 0.03, 3.44], [1.36, 3.08], [1.36, 3.03], [skin(3.03) - 0.03, 3.03]];
    t.section("paint", a, b, o);
    sheet(t, "seam", onSide(t, 1, 1.364), [[a + 0.03, 3.04], [b - 0.03, 3.04], [b - 0.03, 3.07], [a + 0.03, 3.07]], [0, 0, 1]);
  });
  m.scope("reversing rod", () => {
    // on the engine's right only: the box on the ledge, the rod to the cab, its bearing
    t.sideBox("paint", 1, 6.58, 7.18, LEDGE - 0.01, 2.64, 1.1, 1.4);
    m.rod("steel", [t.X(7.17), 2.55, 1.3], [t.X(11.9), 2.68, 1.3], 0.032, 6);
    t.sideBox("black", 1, 9.42, 9.72, 2.56, 2.82, 1.12, 1.36);
    t.sideBox("fitting", 1, 9.5, 9.58, LEDGE - 0.01, 2.56, 1.24, 1.32);
  });
}

// --- the cab ------------------------------------------------------------------------------------

/** The cab's flank above the ledge, leaning in to the eave. */
const FLANK_CAB: Table = [[LEDGE, HALF], [CAB.sill, HALF], [CAB.eave + 0.02, 1.47]];
/** The roof's right half, eave to crown. */
const ROOF: Pt[] = [[1.53, 3.75], [1.47, 3.9], [1.3, 4.1], [1.0, 4.29], [0.6, 4.42], [0, 4.46]];

function cab(t: Steam): void {
  const m = t.m;
  const c = (x: number) => () => x;
  const { slant, x0, x1, sill, eave } = CAB;
  m.scope("cab", () => {
    m.scope("sheets", () => {
      for (const s of [-1, 1]) {
        // the walls slanting out from the casing, and the flanks, under the same stripes
        const rows: Array<[string, number, number]> = [];
        let y = LEDGE;
        for (const k of STRIPES.slice(0, 3)) { rows.push(["paint", y, k.y0], ["lining", k.y0, k.y1]); y = k.y1; }
        rows.push(["paint", y, eave + 0.02]);
        for (const [mt, a, b] of rows) {
          strip(t, mt, s, FLANK_CAB, a, b, c(x0), c(x1));
          const ys = [a, ...[2.9, sill, 3.53].filter((v) => v > a && v < b), b];
          for (let i = 0; i + 1 < ys.length; i++) {
            const [p, q] = [ys[i]!, ys[i + 1]!];
            const [A, B] = [[slant, p, at(CASING, p)], [x0, p, at(FLANK_CAB, p)]] as [Vec3, Vec3];
            const [C, D] = [[x0, q, at(FLANK_CAB, q)], [slant, q, at(CASING, q)]] as [Vec3, Vec3];
            t.m.facets(mt, [A, B, C].map(([x, v, z]): Vec3 => [t.X(x), v, s * z]), [1, 0, s]);
            t.m.facets(mt, [A, C, D].map(([x, v, z]): Vec3 => [t.X(x), v, s * z]), [1, 0, s]);
          }
        }
        // the closed rear end behind the doorway
        t.sideBox("inside", s, x1 - 0.03, x1 - 0.004, 0.86, 2.4, 1.0, HALF - SHEET - 0.002);
        t.sideBox("inside", s, x1 - 0.03, x1 - 0.004, 2.4, eave, 1.0, HALF - 0.1);
        quad(t, "paint", s, [[x1, LEDGE - 0.02, HALF], [x1, sill, HALF], [x1, sill, HALF - 0.12], [x1, LEDGE - 0.02, HALF - 0.12]], [-1, 0, 0]);
        quad(t, "paint", s, [[x1, sill, HALF], [x1, eave + 0.02, 1.47], [x1, eave + 0.02, HALF - 0.12], [x1, sill, HALF - 0.12]], [-1, 0, 0]);
        t.sideBox("inside", s, x1 - 0.004, END - 0.03, 1.9, eave, 0.9, 1.16);
      }
    });
    m.scope("roof", () => {
      // the solid arch, and the hood sweeping down from the casing over the slanting walls
      t.section("paint", x0 - 0.01, END, mirrored(ROOF));
      const on: Vec3[] = [[slant, 3.75, 0.95], [slant, 3.93, 0.882], [slant, 4.11, 0.812], [slant, 4.29, 0.742], [slant + 0.1, 4.43, 0.687]];
      for (const s of [-1, 1]) for (let i = 0; i + 1 < on.length; i++) {
        const [a, b] = [on[i]!, on[i + 1]!];
        const [p, q] = [ROOF[i]!, ROOF[i + 1]!];
        const P = (r: Vec3): Vec3 => [t.X(r[0]), r[1], s * r[2]];
        const [A, B, C, D] = [P(a), P([x0, p[1], p[0]]), P([x0, q[1], q[0]]), P(b)];
        m.facets("paint", [A, B, C, A, C, D], [0.6, 1, s]);
      }
      // the hood's lower edge over the wall
      for (const s of [-1, 1]) m.facets("seam", [[t.X(slant), 3.742, s * 0.94], [t.X(x0), 3.742, s * 1.53], [t.X(x0), 3.742, s * 1.3]], [0, -1, 0]);
    });
    m.scope("roof vents", () => {
      t.box("black", 12.42, 14.13, 4.38, 4.64, -0.44, 0.44);
      for (const s of [-1, 1]) for (const x of [12.62, 13.0, 13.38, 13.76]) sheet(t, "seam", onSide(t, s, 0.446), [[x, 4.47], [x + 0.27, 4.47], [x + 0.27, 4.61], [x, 4.61]], [0, 0, s]);
      for (const s of [-1, 1]) for (const x of [12.95, 13.95]) m.rod("fitting", [t.X(x), 4.22, s * 1.1], [t.X(x + 0.1), 4.3, s * 1.1], 0.02, 4);
    });
    m.scope("windows", () => {
      for (const s of [-1, 1]) {
        const f = (off: number): Place => ([x, y]) => [t.X(x), y, s * (at(FLANK_CAB, y) + off)];
        for (const [a, b] of [[12.72, 13.4], [13.55, 14.12]] as const) {
          const o: Pt[] = [[a, 3.12], [b, 3.12], [b, 3.58], [b - 0.09, 3.7], [a + 0.09, 3.7], [a, 3.58]];
          line(t, "black", f(0.006), [0, 0, s], o, 0.04, { closed: true });
          sheet(t, "glass", f(0.008), o, [0, 0, s]);
        }
        t.sideBox("black", s, 13.45, 13.5, 3.1, 3.7, 1.45, HALF - 0.01);
        // the big oval window in the slanting wall
        const w: Place = ([k, y]) => {
          const [a, b] = [at(CASING, y), at(FLANK_CAB, y)];
          return [t.X(slant + k * (x0 - slant)) + 0.03, y, s * (a + k * (b - a) + 0.03)];
        };
        const oval = (k: number): Pt[] => ngon(16, 1, 0, 0, 0).map(([u, v]): Pt => [0.52 + 0.33 * k * u, 3.41 + 0.31 * k * v]);
        const tilt = (o: Pt[], mt: string, off: number) => { const p = o.map(w).map(([X, Y, Z]): Vec3 => [X + off, Y, Z + s * off]); m.facets(mt, p.slice(2).flatMap((q, i) => [p[0]!, p[i + 1]!, q]), [1, 0, s]); };
        tilt(oval(1.14), "black", 0);
        tilt(oval(1), "glass", 0.008);
      }
    });
    m.scope("cab marks", () => {
      for (const s of [-1, 1]) {
        const g = onSide(t, s, HALF + 0.006);
        const n: Vec3 = [0, 0, s];
        // the slot under the windows with its rail, the gap at the floor
        sheet(t, "inside", g, [[12.6, 2.865], [14.1, 2.865], [14.1, 2.975], [12.6, 2.975]], n);
        m.rod("steel", [t.X(12.62), 2.92, s * (HALF + 0.012)], [t.X(14.08), 2.92, s * (HALF + 0.012)], 0.012, 4);
        sheet(t, "inside", g, [[12.56, 1.87], [x1 - 0.02, 1.87], [x1 - 0.02, 2.02], [12.56, 2.02]], n);
        // the state arms over the number, a pale plate under it whose lettering no photograph resolves
        sheet(t, "plate", g, [[13.3, 2.6], [13.42, 2.6], [13.42, 2.74], [13.3, 2.74]], n);
        sheet(t, "white", g, [[13.3, 2.05], [13.42, 2.05], [13.42, 2.17], [13.3, 2.17]], n);
      }
    });
  });
  m.scope("doorway", () => {
    for (const s of [-1, 1]) {
      for (const x of [14.4, 15.05]) grabRail(t, "steel", [x, 1.95, s * 1.44], [x, 3.0, s * 1.44], [0, 0, -s * 0.28], 0.018);
      for (const y of [0.5, 0.92, 1.36]) t.sideBox("fitting", s, 14.31, 15.11, y + 0.02, y + 0.055, 1.12, 1.46);
      for (const x of [14.3, 15.09]) t.sideBox("black", s, x, x + 0.03, 0.5, 1.9, 1.14, 1.4);
      t.sideBox("black", s, x1, END - 0.02, 1.84, 1.9, 0.9, 1.46);
      t.sideBox("inside", s, x1 - 0.004, END - 0.03, 0.75, 1.84, 0.9, 1.1);
    }
    t.box("inside", x1 - 0.2, END - 0.012, 0.75, 3.8, -0.9, 0.9);
  });
}

/** The frames' dark core behind the wheels, the motion's bracket. */
function core(t: Steam): void {
  t.m.scope("ashpan and frames", () => {
    t.box("inside", 3.9, 11.34, 1.42, 2.26, -0.5, 0.5);
    t.box("inside", 5.2, 11.0, 0.62, 1.42, -0.42, 0.42);
    // the feed pipe along the frames, the sand pipes down to the drivers
    for (const s of [-1, 1]) {
      pipe(t, "fitting", [[4.1, 2.05, s * 1.3], [5.1, 2.02, s * 1.3], [5.25, 1.9, s * 1.28], [5.3, 1.7, s * 1.2]], 0.03, 4);
      for (const x of COUPLED) pipe(t, "fitting", [[x - 0.7, 2.24, s * 0.95], [x - 0.8, 1.5, s * 0.92], [x - 0.93, 0.45, s * 0.78]], 0.024, 3);
      lying(t, "black", s * 1.12, 1.98, [[0.06, 10.75], [0.11, 10.8], [0.11, 11.2], [0.06, 11.24]], 8);
    }
  });
}

// --- the spec -----------------------------------------------------------------------------------

/** The cylinder behind the skirt: its rear cover and gland, seen through the opening. */
function dressing(m: MeshBuilder, _s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void {
  const ring = (r: number, y = c.y) => ngon(12, r, 0, c.z, y);
  m.sweep("black", "x", ring(c.r), c.x0, ring(c.r), c.x1, false);
  m.sweep("black", "x", ring(c.r * 0.99), c.x0 + 0.012, ring(c.r * 0.9), c.x0 - 0.05, true);
  m.sweep("black", "x", ring(0.2, 1.42), c.x0 - 0.1, ring(0.2, 1.42), c.x1, true);
}

function engine(): LocoSpec {
  return {
    title: "CSD 386.001",
    palette: csdPalette(CSD386_PAINT, CSD386_COLOURS),
    heads: [0, CSD386_JOINT],
    beams: { front: false, rear: false },
    frame: { x0: 1.6, x1: 14.6, top: 1.42 },
    bogies: [{ x0: 1.6, x1: 5.1, y: 0.5 }],
    gear: {
      wheels: [
        ...LEAD.map((x) => ({ x, d: 0.994, spokes: 10 })),
        ...COUPLED.map((x) => ({ x, d: 1.85, spokes: 17 })),
        { x: TRAIL, d: 1.08, spokes: 11 },
      ],
      engines: [{ coupled: [2, 3, 4], main: 3, cylinder: { x0: 2.98, x1: 3.84, y: 0.93, r: 0.33 }, crank: 0.34, phase: -0.75, valveGear: true, trunnion: { x: 5.9, y: 1.6, foot: 0.42 }, valve: { x: 4.3, y: 1.42 } }],
      leanWheels: true, hubCap: "cap", noBuriedFaces: true, ownCylinders: true,
      cylinderZ: 1.12, reference: 3, wheelMaterial: "wheel",
      cylinderDressing: dressing,
    },
    number: { text: CSD386_NUMBER },
    extras: (t) => {
      skirts(t);
      casing(t);
      fittings(t);
      cab(t);
      core(t);
      t.m.scope("numbers", () => { for (const s of [-1, 1]) csdNumberPlate(t, { side: s, x: 13.36, z: HALF }, 2.33, CSD386_NUMBER, { w: 0.62, h: 0.2 }); });
    },
  };
}

/** The engine's or the tender's spec, by the `unit` parameter's value. */
export function csd386Spec(unit: string): LocoSpec {
  return unit === "tender" ? csd386Tender(CSD386_PAINT, CSD386_COLOURS) : engine();
}

/** The distant model: the skirt open over red wheels, the casing's cone and dome, the stripes run together on the nose. */
export function csd386Far(unit: string): MeshBuilder {
  const palette = csdPalette(CSD386_PAINT, CSD386_COLOURS);
  if (unit === "tender") return csd386TenderFar(palette);
  const { x0, x1, eave } = CAB;
  const H = HALF, L = LEDGE;
  // the nose in plan: the tip, a corner, the flank; low and high
  const [tip, mid, flank]: Vec3[][] = [
    [[0.35, 0.3, 0], [0.32, 1.0, 0], [0.6, L, 0], [0.9, 3.5, 0]],
    [[0.75, 0.3, 0.95], [0.62, 1.75, 1.1], [0.85, L, 1.15], [1.2, 3.5, 0.75]],
    [[1.6, 0.3, 1.4], [1.7, 2.19, H], [1.8, L, H], [DOME_X, 3.46, 1.02]],
  ];
  const [n1, n2]: Vec3[] = [[-1, 0, 0.4], [-0.6, 0, 1]];
  const inner: Vec3 = [1.05, L, 0.78], foot: Vec3 = [DOME_X, L, 1.18];
  const crown: Vec3 = [DOME_X + 0.1, 4.4, 0];
  const top: Vec3 = [2.1, 4.64, 0.55];
  return farModel(palette, CSD386_JOINT, [
    ["paint", [tip![0]!, mid![0]!, mid![1]!, tip![1]!], n1!],
    ["lining", [tip![1]!, mid![1]!, mid![2]!, tip![2]!], n1!],
    ["paint", [mid![0]!, flank![0]!, flank![1]!, mid![1]!], n2!],
    ["lining", [mid![1]!, flank![1]!, flank![2]!, mid![2]!], n2!],
    // the cone: the stripes under a line rising from the tip, the green over it
    ["lining", [tip![2]!, inner, [1.12, 2.95, 0.76]], n1!],
    ["paint", [tip![2]!, [1.12, 2.95, 0.76], mid![3]!, tip![3]!], n1!],
    ["red", [inner, foot, flank![3]!, [1.12, 2.95, 0.76]], n2!],
    ["paint", [[1.12, 2.95, 0.76], flank![3]!, mid![3]!], n2!],
    ["paint", [tip![3]!, mid![3]!, crown], [-1, 1, 0.3]],
    ["paint", [mid![3]!, flank![3]!, crown], [-0.4, 1, 1]],
    ["black", [flank![3]!, top, crown], [-1, 0, 0]],
    ["paint", [mid![2]!, flank![2]!, foot, inner], [0, 1, 0]],
    // the flanks
    ["paint", [flank![0]!, [CUT.x0, 0.3, 1.4], [CUT.x0, 2.19, H], flank![1]!], [0, 0, 1]],
    ["paint", [[CUT.x1, 0.3, 1.4], [x1, 0.3, 1.4], [x1, 2.19, H], [CUT.x1, 2.19, H]], [0, 0, 1]],
    ["lining", [flank![1]!, [x1, 2.19, H], [x1, L, H], flank![2]!], [0, 0, 1]],
    ["inside", [[CUT.x0, 0.8, 1.2], [CUT.x1, 0.8, 1.2], [CUT.x1, 2.19, 1.2], [CUT.x0, 2.19, 1.2]], [0, 0, 1]],
    ["wheel", [[5.45, 0, 1.3], [10.85, 0, 1.3], [10.85, 1.75, 1.3], [5.45, 1.75, 1.3]], [0, 0, 1]],
    ["paint", [[1.8, L, H], [x0, L, H], [x0, L, 1.18], foot], [0, 1, 0]],
    ["paint", [foot, [x0, L, 1.18], [x0, 3.27, 1.05], [DOME_X, 3.27, 1.05]], [0, 0, 1]],
    ["lining", [[DOME_X, 3.27, 1.05], [x0, 3.27, 1.05], [x0, 3.46, 1.02], flank![3]!], [0, 0, 1]],
    ["paint", [flank![3]!, [x0, 3.46, 1.02], [x0, 4.64, 0.55], top], [0, 0.4, 1]],
    // the cab
    ["paint", [[x0 - 0.5, L, 1.17], [x0, L, H], [x0, eave, 1.5], [x0 - 0.5, eave, 0.97]], [-1, 0, 1]],
    ["paint", [[x0, L, H], [x1, L, H], [x1, eave, 1.5], [x0, eave, 1.5]], [0, 0, 1]],
    [LOD_GLASS, [[12.72, 3.12, H + 0.01], [14.12, 3.12, H + 0.01], [14.12, 3.68, 1.52], [12.72, 3.68, 1.52]], [0, 0, 1]],
    ["paint", [[x0 - 0.5, eave, 0.97], [CSD386_JOINT, eave, 1.5], [CSD386_JOINT, 4.4, 0.6], [x0, 4.4, 0.6]], [0, 1, 1]],
  ], [
    ["black", [[2.1, 4.64, -0.55], [2.1, 4.64, 0.55], [4.74, 4.64, 0.55], [4.74, 4.64, -0.55]], [0, 1, 0]],
    ["paint", [[4.74, 4.64, -0.55], [4.74, 4.64, 0.55], [x0, 4.64, 0.55], [x0, 4.64, -0.55]], [0, 1, 0]],
    ["paint", [[x0, 4.4, -0.6], [x0, 4.4, 0.6], [CSD386_JOINT, 4.4, 0.6], [CSD386_JOINT, 4.4, -0.6]], [0, 1, 0]],
    ["inside", [[x1, 0.3, -1.4], [x1, 0.3, 1.4], [x1, eave, 1.5], [x1, eave, -1.5]], [1, 0, 0]],
  ]);
}
