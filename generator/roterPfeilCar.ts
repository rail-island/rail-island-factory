// The "Roter Pfeil" railcar behind its two cabs (roterPfeilNose.ts): the mouldings, lettering and
// two-leaf aluminium doors of the sides, the roof's vents and seams, its three resistor grids, the
// diamond pantograph between two fairings, and the bogies, from the works drawing L 56926 and the
// photographs in assets/sbb-roter-pfeil/SOURCES.md. d is measured behind the tip of cab II's bonnet
// (+X, the end without the pantograph); the car is 21.5 m long over its bonnets and alike at both ends.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import { doorLeaves, openable } from "./doors.ts";
import { diamond, insulator } from "./czElectricKit.ts";
import { extrude } from "./dieselParts.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { BODY, CREASE, HEM, JOIN, ROOF } from "./roterPfeilNose.ts";

type At = (d: number) => number;

/** Over the two bonnets. */
export const LENGTH = 21.5;
/** The doorway behind each cab and its heights. */
export const DOOR: Pt = [4.52, 5.34];
export const DOOR_Y: Pt = [0.74, 2.65];
/** Seven windows between the doors. */
export const PANES: readonly Pt[] = Array.from({ length: 7 }, (_, i): Pt => [5.655 + 1.5 * i, 6.845 + 1.5 * i]);
export const PANE_Y: Pt = [1.64, 2.61];
/** Bogie centres behind the nearer tip, and the pantograph's axis behind the tip of cab I. */
export const BOGIE = { d: 2.6, half: 1.25, r: 0.45 } as const;
export const PANTOGRAPH = 4.2;
const DOORS: readonly Pt[] = [DOOR, [LENGTH - DOOR[1], LENGTH - DOOR[0]]];

const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
function rounded(d0: number, d1: number, y0: number, y1: number, r: number): Pt[] {
  const out: Pt[] = [], c: ReadonlyArray<readonly [number, number, number]> = [[d1 - r, y0 + r, -90], [d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180]];
  for (const k of c) for (let i = 0; i <= 2; i++) { const a = ((k[2] + 45 * i) * Math.PI) / 180; out.push([k[0] + r * Math.cos(a), k[1] + r * Math.sin(a)]); }
  return out;
}
/** A convex polygon [d, y] on the upright side s, `proud` off it. */
function flat(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number): void {
  const z = s * (BODY.W + proud), pts: Vec3[] = [];
  for (let i = 1; i + 1 < poly.length; i++) for (const k of [0, i, i + 1]) pts.push([X(poly[k]![0]), poly[k]![1], z]);
  m.facets(mat, pts, [0, 0, s]);
}
const cube = (m: MeshBuilder, X: At, mat: string, d0: number, d1: number, y0: number, y1: number, z: readonly [number, number]): void =>
  block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z[0], z[1]);

// ---------------------------------------------------------------------------
// the sides

/** A moulding along the side between two d, its top edge sloped as on the cab. */
function moulding(m: MeshBuilder, X: At, s: number, d0: number, d1: number, y: Pt, proud: number): void {
  const slope = Math.min(0.012, (y[1] - y[0]) / 3), a = s * (BODY.W + proud), b = s * (BODY.W - 0.012), c = s * (BODY.W - 0.004);
  const strip = (y0: number, z0: number, y1: number, z1: number, out: Vec3): void => m.facets("red", [[X(d0), y0, z0], [X(d1), y0, z0], [X(d1), y1, z1], [X(d0), y0, z0], [X(d1), y1, z1], [X(d0), y1, z1]], out);
  strip(y[0], a, y[1] - slope, a, [0, 0, s]);
  strip(y[1] - slope, a, y[1], b, [0, 1, 0]);
  strip(y[0], a, y[0], c, [0, -1, 0]);
  for (const k of [[d0, d1], [d1, d0]] as readonly Pt[]) {
    const x = X(k[0]), p: Vec3[] = [[x, y[0], c], [x, y[0], a], [x, y[1] - slope, a], [x, y[1], b]];
    m.facets("red", [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [x - X(k[1]), 0, 0]);
  }
}
/** Raised metal letters spaced out along the side, read from the left, their middle at d. */
function words(m: MeshBuilder, X: At, e: number, s: number, text: string, d: number, y: number, h: number, w: number, gap: number): void {
  const t = strokeText(text, -strokeWidth(text, w, gap) / 2, 0, h, w, gap, false, h * 0.17);
  m.facets("letterMetal", t.map((p): Vec3 => [X(d - s * e * p[0]), y + p[1], s * (BODY.W + 0.01)]), [0, 0, s]);
}
function sides(m: MeshBuilder, X: At, e: number): void {
  const [near, far] = [JOIN, LENGTH - JOIN], jamb = 0.05;
  for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => {
    m.scope("mouldings", () => {
      for (const k of [0, 1]) {
        const y = k === 0 ? CREASE : HEM, proud = k === 0 ? 0.018 : 0.016;
        moulding(m, X, s, near, DOORS[0]![0] - jamb, y, proud);
        moulding(m, X, s, DOORS[0]![1] + jamb, DOORS[1]![0] - jamb, y, proud);
        moulding(m, X, s, DOORS[1]![1] + jamb, far, y, proud);
      }
    });
    // a fine bright frame round every window
    m.scope("window frames", () => { for (const w of PANES) flat(m, X, s, "paneEdge", rounded(w[0] - 0.014, w[1] + 0.014, PANE_Y[0] - 0.014, PANE_Y[1] + 0.014, 0.085), 0.003); });
    m.scope("window rails", () => { for (const w of PANES) flat(m, X, s, "paneEdge", rect(w[0] + 0.05, w[1] - 0.05, 2.3, 2.318), 0.016); });
    // "SBB - CFF" spaced out under the middle windows, the third class's numerals by the doors
    m.scope("company", () => { words(m, X, e, s, "SBB-CFF", LENGTH / 2, 1.07, 0.2, 0.15, 0.13); });
    m.scope("class", () => { for (const d of [6.05, LENGTH - 6.05]) words(m, X, e, s, "3", d, 1.07, 0.2, 0.13, 0.05); });
    m.scope("side covers", () => {
      for (const d of [7.9, 10.75, 13.6]) flat(m, X, s, "seam", rect(d - 0.005, d + 0.005, 0.745, 1.54), 0.003);
      for (const d of [6.5, 9.4, 12.1, 15.0]) flat(m, X, s, "plateWhite", rect(d, d + 0.1, 0.775, 0.795), 0.004);
    });
    DOORS.forEach((d, i) => m.scope(`doorway ${i + 1}`, () => surround(m, X, s, d)));
  });
}
/** Round a doorway: the aluminium posts, the recess down the skirt to the step, the hand rails, the rain strip. */
function surround(m: MeshBuilder, X: At, s: number, d: Pt): void {
  for (const k of [[d[0] - 0.045, d[0] - 0.004], [d[1] + 0.004, d[1] + 0.045]] as readonly Pt[]) cube(m, X, "alu", k[0], k[1], 0.745, DOOR_Y[1] + 0.03, side(s, BODY.W - 0.02, BODY.W + 0.007));
  cube(m, X, "alu", d[0] - 0.045, d[1] + 0.045, 0.69, 0.738, side(s, BODY.W - 0.03, BODY.W + 0.022));
  cube(m, X, "red", d[0] - 0.07, d[1] + 0.07, 2.69, 2.712, side(s, BODY.W - 0.01, BODY.W + 0.03));
  // the kick plate, splayed out to the step board
  const p = (k: number, y: number, z: number): Vec3 => [X(d[k]!), y, s * z];
  m.facets("stepPlate", [p(0, 0.69, BODY.W + 0.004), p(1, 0.69, BODY.W + 0.004), p(1, 0.37, BODY.W + 0.012), p(0, 0.69, BODY.W + 0.004), p(1, 0.37, BODY.W + 0.012), p(0, 0.37, BODY.W + 0.012)], [0, 0, s]);
  cube(m, X, "stepPlate", d[0] - 0.04, d[1] + 0.04, 0.335, 0.368, side(s, 1.24, 1.545));
  for (const k of [d[0] - 0.02, d[1] + 0.02]) m.rod("under", [X(k), 0.345, s * 1.27], [X(k), 0.52, s * 1.2], 0.018, 4, false);
  for (const k of [d[0] - 0.1, d[1] + 0.1]) {
    const z = s * (BODY.W + 0.075);
    m.rod("rail", [X(k), 1.07, z], [X(k), 1.86, z], 0.015, 6);
    for (const y of [1.09, 1.84]) m.rod("rail", [X(k), y, z], [X(k), y, s * (BODY.W - 0.01)], 0.012, 4, false);
  }
}

/** The door of two aluminium leaves folding in against the jamb away from the cab, each with a tall window (the kit's `drawDoor`). */
export function drawArrowDoor(m: MeshBuilder, X: At, s: number, d0: number, d1: number, i: number): boolean {
  const y0 = DOOR_Y[0] + 0.015, y1 = DOOR_Y[1] - 0.015, z = BODY.W - 0.014;
  m.scope("jamb", () => {
    for (const k of [[d0 - 0.004, d0 + 0.016], [d1 - 0.016, d1 + 0.004]] as readonly Pt[]) cube(m, X, "rubber", k[0], k[1], DOOR_Y[0], DOOR_Y[1], side(s, BODY.W - 0.045, BODY.W - 0.003));
    for (const k of [[DOOR_Y[0], y0], [y1, DOOR_Y[1]]] as readonly Pt[]) cube(m, X, "rubber", d0 + 0.016, d1 - 0.016, k[0], k[1], side(s, BODY.W - 0.045, BODY.W - 0.005));
  });
  const a = Math.min(X(d0 + 0.018), X(d1 - 0.018)), b = Math.max(X(d0 + 0.018), X(d1 - 0.018));
  // the cab's side of the doorway: the first doorway's +x jamb
  const leaves = doorLeaves(a, b, s, { kind: "fold", leaves: 2, from: i === 0 ? "low" : "high" });
  openable(m, (mm, o) => leaves.forEach((l, k) => mm.moved(l.move(o, s * z), () => {
    mm.scope("leaf", () => {
      block(mm, "alu", l.x0, l.x1, y0, y1, ...side(s, z - 0.022, z));
      // a strip behind the joint of the two leaves: no light through it
      if (k === 0) block(mm, "rubber", l.x1 - 0.004, l.x1 + 0.016, y0 + 0.002, y1 - 0.002, ...side(s, z - 0.027, z - 0.0235));
      const xm = (l.x0 + l.x1) / 2, face = (mat: string, w: number, v0: number, v1: number, r: number, proud: number): void => {
        const p = rounded(xm - w, xm + w, v0, v1, r), pts: Vec3[] = [];
        for (let j = 1; j + 1 < p.length; j++) for (const q of [0, j, j + 1]) pts.push([p[q]![0], p[q]![1], s * (z + proud)]);
        mm.facets(mat, pts, [0, 0, s]);
      };
      face("rubber", 0.135, 1.5, 2.56, 0.05, 0.003);
      face("glass", 0.118, 1.517, 2.543, 0.04, 0.006);
      if (k === (i === 0 ? 1 : 0)) mm.rod("rail", [xm - 0.09, 1.32, s * (z + 0.03)], [xm + 0.06, 1.34, s * (z + 0.03)], 0.012, 5);
    });
  })));
  return true;
}

// ---------------------------------------------------------------------------
// the roof

/** Height of the roof's section at half width z over the eave's edge. */
function roofY(z: number): number {
  const sec: readonly Pt[] = [...ROOF.slice(2), [0, BODY.C]];
  let i = 0;
  while (i + 2 < sec.length && sec[i + 1]![0] > z) i++;
  const a = sec[i]!, b = sec[i + 1]!;
  return a[1] + ((b[1] - a[1]) * (a[0] - z)) / (a[0] - b[0]);
}
const SEAMS: readonly number[] = [JOIN + 0.012, ...Array.from({ length: 8 }, (_, i) => 5.5 + 1.5 * i), LENGTH - JOIN - 0.012];
/** The three grids of the electric brake's resistors, d spans. */
const GRIDS: readonly Pt[] = [[3.75, 5.7], [6.73, 8.73], [9.77, 11.71]];

function roof(m: MeshBuilder, X: At): void {
  m.scope("seams", () => {
    // standing seams across the roof from eave to eave
    const sec: readonly Pt[] = [...ROOF.slice(1), [0, BODY.C]];
    for (const d of SEAMS) for (const s of [1, -1]) for (let i = 0; i + 1 < sec.length; i++) {
      const a = sec[i]!, b = sec[i + 1]!, n: Vec3 = [0, a[0] - b[0] + 1e-4, s * (b[1] - a[1])], l = Math.hypot(n[1], n[2]), u = (0.008 * n[1]) / l, v = (0.008 * n[2]) / l;
      const P = (o: number, p: Pt): Vec3 => [X(d + o), p[1] + u, s * p[0] + v];
      m.facets("roofSeam", [P(-0.01, a), P(0.01, a), P(0.01, b), P(-0.01, a), P(0.01, b), P(-0.01, b)], n);
    }
  });
  m.scope("vents", () => {
    // one slotted field low on either side of every roof panel
    const a = ROOF[2]!, b = ROOF[3]!;
    for (const s of [1, -1]) for (let i = 0; i + 1 < SEAMS.length; i++) {
      const mid = (SEAMS[i]! + SEAMS[i + 1]!) / 2, half = Math.min(0.43, (SEAMS[i + 1]! - SEAMS[i]!) / 2 - 0.16);
      for (let k = 0; k < 3; k++) {
        const P = (d: number, v: number): Vec3 => [X(d), a[1] + (b[1] - a[1]) * v + 0.003, s * (a[0] + (b[0] - a[0]) * v + 0.005)], v0 = 0.16 + 0.24 * k, v1 = v0 + 0.13;
        m.facets("ventDark", [P(mid - half, v0), P(mid + half, v0), P(mid + half, v1), P(mid - half, v0), P(mid + half, v1), P(mid - half, v1)], [0, 0.085, s * 0.13]);
      }
    }
  });
  m.scope("resistors", () => {
    for (const g of GRIDS) for (const s of [1, -1]) for (const w of [[0.245, 0.61], [0.66, 1.03]] as readonly Pt[]) {
      const y0 = roofY(w[0]) + 0.045, y1 = roofY(w[1]) + 0.045, x0 = Math.min(X(g[0]), X(g[1])), x1 = Math.max(X(g[0]), X(g[1]));
      const sec: Ring = s > 0 ? [[w[0], y0], [w[1], y1], [w[1], y1 + 0.03], [w[0], y0 + 0.03]] : [[-w[1], y1], [-w[0], y0], [-w[0], y0 + 0.03], [-w[1], y1 + 0.03]];
      m.sweep("gridGrey", "x", sec, x0, sec, x1);
      for (let k = 0; k < 2; k++) {
        // on two feet, each a clamp across it
        const x = x0 + 0.1 + ((x1 - x0 - 0.24) * k), bar: Ring = s > 0 ? [[w[0] - 0.01, y0 - 0.06], [w[1] + 0.01, y1 - 0.06], [w[1] + 0.01, y1 + 0.04], [w[0] - 0.01, y0 + 0.04]] : [[-w[1] - 0.01, y1 - 0.06], [-w[0] + 0.01, y0 - 0.06], [-w[0] + 0.01, y0 + 0.04], [-w[1] - 0.01, y1 + 0.04]];
        m.sweep("roofSeam", "x", bar, x, bar, x + 0.04);
      }
    }
  });
  const at = (d: number): number => X(LENGTH - d), y = BODY.C;
  m.scope("pantograph fairings", () => {
    // two streamlined cowls either side of the pantograph, the main switch's gear on insulators behind it
    const st: ReadonlyArray<readonly [d: number, w: number, h: number]> = [[2.85, 0.02, 0.01], [2.95, 0.07, 0.1], [3.15, 0.115, 0.19], [3.5, 0.13, 0.235], [4.9, 0.13, 0.235], [5.2, 0.11, 0.18], [5.4, 0.07, 0.09], [5.5, 0.02, 0.01]];
    for (const s of [1, -1]) {
      const foot = 3.315, ring = (w: number, h: number): Ring => [-1, -0.92, -0.6, 0, 0.6, 0.92, 1].map((u, i): [number, number] => [s * 0.75 + u * w, foot - 0.05 + (i === 0 || i === 6 ? 0 : 0.05 + h * Math.sqrt(Math.max(0, 1 - u * u * 0.9)))]);
      for (let i = 0; i + 1 < st.length; i++) { const a = st[i]!, b = st[i + 1]!; m.sweep("roofS", "x", ring(a[1], a[2]), at(a[0]), ring(b[1], b[2]), at(b[0]), false); }
    }
  });
  m.scope("main switch", () => {
    for (const d of [5.75, 6.85]) insulator(m, at(d), 0, y - 0.03, y + 0.27);
    m.rod("copper", [at(4.95), 3.8, 0.2], [at(5.75), y + 0.28, 0], 0.016, 5);
    m.rod("copper", [at(5.75), y + 0.28, 0], [at(6.85), y + 0.28, 0], 0.02, 6);
    // the horns of the spark gap
    for (const k of [[6.3, 6.1], [6.85, 7.05]] as readonly Pt[]) m.rod("copper", [at(k[0]), y + 0.28, 0], [at(k[1]), y + 0.5, 0], 0.012, 5);
    cube(m, X, "gridGrey", LENGTH - 7.5, LENGTH - 7.1, y - 0.04, y + 0.12, [-0.2, 0.2]);
    m.rod("copper", [at(6.85), y + 0.28, 0], [at(7.3), y + 0.12, 0], 0.014, 5);
  });
}
/** The pantograph: 3.5 m wide folded, its base 3.86 m over the rail on four insulators (the kit's `drawPantograph`). */
export function arrowPantograph(m: MeshBuilder, x: number, _y: number, raised: boolean): void {
  diamond(m, { xc: x, roofY: BODY.C, baseY: 3.84, arm: 1.42, posts: false, raised });
  m.scope("insulators", () => {
    for (const d of [-0.6, 0.6]) for (const z of [-0.42, 0.42]) {
      m.prism("insulator", ngon(6, 0.055, 0, x + d, z), BODY.C - 0.03, 3.782, false);
      m.prism("insulator", ngon(8, 0.1, 0, x + d, z), 3.5, 3.54);
      m.prism("insulator", ngon(8, 0.1, 0, x + d, z), 3.64, 3.68);
    }
  });
}

// ---------------------------------------------------------------------------
// under the floor

function underfloor(m: MeshBuilder, X: At): void {
  cube(m, X, "under", 6.4, 9.3, 0.27, 0.42, [-0.95, 0.95]);
  cube(m, X, "under", 11.4, 14.6, 0.25, 0.42, [-0.9, 0.9]);
  for (const s of [1, -1]) {
    m.rod("caseGrey", [X(9.6), 0.36, s * 0.75], [X(11.1), 0.36, s * 0.75], 0.13, 10);
    for (const k of [0, 1]) {
      const D = (d: number): number => X(k === 0 ? d : LENGTH - d);
      // the plate hung under the skirt ahead of the front wheel
      const q: readonly Vec3[] = [[D(0.82), 0.43, s * 1.0], [D(1.75), 0.47, s * 1.262], [D(1.7), 0.3, s * 1.25], [D(0.95), 0.31, s * 1.03]];
      m.slab("skirtP", [...q], [0, 0, -s * 0.02]);
    }
  }
}
/** All of the car but its cabs; X maps d, behind the tip of cab II, to the model's x. */
export function arrowFittings(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("sides", () => sides(m, X, e));
  m.scope("roof", () => roof(m, X));
  m.scope("underfloor", () => underfloor(m, X));
}

/** A disc's outer face at z on side s. */
function disc(m: MeshBuilder, mat: string, x: number, y: number, r: number, n: number, z: number, s: number): void {
  const p = ngon(n, r, 0, x, y), pts: Vec3[] = [];
  for (let i = 1; i + 1 < n; i++) for (const k of [0, i, i + 1]) pts.push([p[k]![0], p[k]![1], s * z]);
  m.facets(mat, pts, [0, 0, s]);
}
/** A bogie at xc: what shows under the skirt - wheels, axle boxes, the spring plank, brakes, sand pipes and rail guards (the kit's `drawBogie`). */
export function arrowBogie(m: MeshBuilder, xc: number): void {
  const N = 18, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  for (const k of [-1, 1]) {
    const x = xc + k * BOGIE.half;
    m.scope("wheelset", () => {
      const axle = ngon(6, 0.08, 0, x, ay);
      m.sweep("steel", "z", axle, -0.98, axle, 0.98, false);
      for (const s of [-1, 1]) {
        extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
        disc(m, "wheelDisc", x, ay, r * 0.84, 14, 0.806, s);
        extrude(m, "tread", "z", ngon(8, 0.13, 0, x, ay), side(s, 0.808, 0.87));
      }
    });
    m.scope("axle box", () => {
      for (const s of [-1, 1]) {
        extrude(m, "bogieFrame", "z", ngon(8, 0.16, 0, x, ay), side(s, 0.88, 1.03));
        // the brake shoes either side of the wheel; ahead of it the sand pipe and the guard close over the rail
        for (const o of [-(r + 0.1), r + 0.08]) block(m, "under", x + k * o - 0.035, x + k * o + 0.035, 0.28, 0.6, ...side(s, 0.68, 0.79));
        m.rod("bogieFrame", [x + k * 0.74, 0.55, s * 0.76], [x + k * 0.6, 0.11, s * 0.73], 0.022, 5);
        block(m, "bogieFrame", x + k * 0.72 - 0.02, x + k * 0.72 + 0.02, 0.09, 0.6, ...side(s, 0.66, 0.83));
      }
    });
  }
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      extrude(m, "bogieFrame", "z", [[xc - 0.55, 0.3], [xc + 0.55, 0.3], [xc + 0.75, 0.5], [xc - 0.75, 0.5]], side(s, 0.9, 1.06));
      // the plank's leaf spring showing under the skirt
      for (const t of [[0.5, 0.26], [0.34, 0.225]] as readonly Pt[]) block(m, "caseGrey", xc - t[0], xc + t[0], t[1], t[1] + 0.03, ...side(s, 0.92, 1.04));
    }
    block(m, "bogieFrame", xc - 0.22, xc + 0.22, 0.28, 0.6, -0.89, 0.89);
    m.rod("under", [xc + 0.55, ay, -0.6], [xc + 0.55, ay, 0.6], 0.27, 8);
  });
}
