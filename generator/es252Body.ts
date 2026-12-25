// The Renfe 252 between its cab ends (es252.ts, es252Nose.ts): the walls with their paint, the doors and the cab's
// side windows, the machine room's filters along the cant, the roof and its gear. Measured on 252 066's side through
// the fitted camera (assets/renfe-252/SOURCES.md), checked on 055, 005 and 003:
// - the walls 1.0 to 3.31 up; their ends come down to 0.80 in a slow curve from 5.9 out;
// - the cab door 6.95 - 7.58 out and 1.55 - 3.27 up with two round grips at its front edge, twin handrails at 6.83 and
//   7.72 from 1.23 to 2.76, the step slot under it; the side window right ahead of the door, 7.92 - 8.58 at its sill
//   (2.66), its front edge leaning back to 8.40 at 3.27, and the mirror's hatch ahead of that;
// - six filters, the grille and two filters along the cant, 3.36 - 3.84, of unequal lengths; the other side is this
//   one turned round;
// - the roof is lower than the cabs' domes: the line on its insulators runs at 4.33.
// The +z side is drawn, the front cab on the right; the other is it turned round.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { roundRect, singleArm } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { edgeAt } from "./seriesCab.ts";
import { painted, rect, ribbon, type Face, type Field, type Poly } from "./atRailjetSkin.ts";
import { DOME_END, EAVES, FOOT, HALF, PANEL_X, ROOF_SECTION, TIP, W, wallEnd } from "./es252Nose.ts";

export interface SidePaint {
  wall: string;
  /** Bands along the whole wall: heights and paint. */
  bands: ReadonlyArray<readonly [number, number, string]>;
  /** The grey arch over the wall: its lower edge [|x|, y] from the middle to the cab's corner, or none. */
  arch: ReadonlyArray<Pt>;
  /** The cab's cap on the cant and what frames the filters. */
  cap: string;
  roof: string;
  door: string;
  /** Marks at the middle, [u, y] with u to the reader's right. */
  marks: ReadonlyArray<{ mat: string; polys: readonly Poly[]; proud: number }>;
  /** The round emblem and its word under each cab window. */
  emblem: boolean;
}

/** The walls' lower edge towards the cabs. */
export const HEM: ReadonlyArray<Pt> = [[5.9, 1.0], [6.6, 0.98], [7.4, 0.91], [8.2, 0.815], [PANEL_X, 0.8]];
/** The filters' ends along the side seen in 066's photograph, turned to the +z side; the grille is the third span. */
const FILTERS: readonly number[] = [6.39, 5.06, 3.83, 1.37, -0.01, -1.32, -2.52, -3.84, -5.17, -6.39];
const FILTER_Y = [3.36, 3.835] as const;
const GRILLE = 2;

/** Outlines [x, y] flat on the +z wall. */
function onWall(m: MeshBuilder, mat: string, polys: readonly Poly[], proud: number): void {
  const t: Vec3[] = [];
  for (const q of polys) for (let k = 1; k + 1 < q.length; k++) for (const v of [q[0]!, q[k]!, q[k + 1]!]) t.push([v[0], v[1], W + proud]);
  m.facets(mat, t, [0, 0, 1]);
}
/** Mirrored to the rear cab. */
const flip = (q: Poly, e: number): Pt[] => q.map((v): Pt => [e * v[0], v[1]]);

function walls(m: MeshBuilder, p: SidePaint): void {
  const tops: number[] = [0];
  for (const b of p.bands) tops.push(b[1]);
  const over = Math.max(FOOT, ...tops), Q = (x0: number, x1: number, y0: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  m.scope("wall", () => {
    // the bands from end to end, the wall's paint between them
    let y = 1.0;
    for (const b of p.bands) {
      if (b[0] > y + 1e-6) onWall(m, p.wall, [Q(-PANEL_X, PANEL_X, y, b[0])], 0);
      onWall(m, b[2], [Q(-PANEL_X, PANEL_X, b[0], b[1])], 0);
      y = b[1];
    }
    // above them: the middle under and over the arch, column by column
    const X = 8.6, low: Pt[] = [], xs: number[] = [];
    for (const a of p.arch) if (a[0] < X) xs.push(a[0]);
    const at = (x: number): number => (p.arch.length ? edgeAt(p.arch, x) : EAVES);
    for (const x of xs.length ? [...xs, X] : [0, X]) low.push([x, at(x)]);
    for (const e of [-1, 1]) {
      for (let i = 0; i + 1 < low.length; i++) {
        const a = low[i]!, b = low[i + 1]!;
        onWall(m, p.wall, [[[e * a[0], over], [e * b[0], over], [e * b[0], b[1]], [e * a[0], a[1]]]], 0);
        if (p.arch.length) onWall(m, p.cap, [[[e * a[0], a[1]], [e * b[0], b[1]], [e * b[0], EAVES], [e * a[0], EAVES]]], 0);
      }
      // the ends follow the face's corner
      const ys: number[] = [over], base: Face[] = [], n: Vec3 = [0, 0, 1], V = (x: number, v: number): Vec3 => [HALF - x, v, W];
      for (const t of TIP) if (t[0] > over && t[0] <= EAVES) ys.push(t[0]);
      for (let i = 0; i + 1 < ys.length; i++) {
        const u = ys[i]!, v = ys[i + 1]!, a = wallEnd(u), b = wallEnd(v);
        base.push({ mat: p.wall, p: [V(X, u), V(a, u), V(b, v)], n }, { mat: p.wall, p: [V(X, u), V(b, v), V(X, v)], n });
      }
      const fields: Field[] = [], arch: Poly[] = [];
      for (let i = 0; i + 1 < p.arch.length; i++) {
        const a = p.arch[i]!, b = p.arch[i + 1]!;
        if (b[0] > X) arch.push([[HALF - a[0], a[1]], [HALF - b[0], b[1]], [HALF - b[0], EAVES + 0.01], [HALF - a[0], EAVES + 0.01]]);
      }
      if (arch.length) fields.push({ mat: p.cap, polys: arch });
      for (const t of painted(base, "side", fields)) m.facets(t.mat, t.p.map((q): Vec3 => [e * (HALF - q[0]), q[1], q[2]]), t.n);
      if (over > FOOT) onWall(m, p.wall, [[[e * PANEL_X, FOOT], [e * wallEnd(over), over], [e * PANEL_X, over]]], 0);
    }
  });
  m.scope("hem", () => {
    for (const e of [-1, 1])
      for (let i = 0; i + 1 < HEM.length; i++) {
        const a = HEM[i]!, b = HEM[i + 1]!;
        if (a[1] < 1 || b[1] < 1) onWall(m, "skirt", [[[e * a[0], a[1]], [e * b[0], b[1]], [e * b[0], 1.0], [e * a[0], 1.0]]], 0);
        // its return over the lower panels
        const q: Vec3[] = [[e * a[0], a[1], W], [e * b[0], b[1], W], [e * b[0], b[1], 1.3], [e * a[0], a[1], W], [e * b[0], b[1], 1.3], [e * a[0], a[1], 1.3]];
        m.facets("recess", q, [0, -1, 0]);
      }
  });
}

/** The cant and the roof between the cabs' domes. */
function roof(m: MeshBuilder, p: SidePaint): void {
  const X = DOME_END;
  for (let i = 0; i + 1 < ROOF_SECTION.length; i++) {
    const a = ROOF_SECTION[i]!, b = ROOF_SECTION[i + 1]!;
    m.facets(i < 1 ? p.cap : p.roof, [[-X, a[1], a[0]], [X, a[1], a[0]], [X, b[1], b[0]], [-X, a[1], a[0]], [X, b[1], b[0]], [-X, b[1], b[0]]], [0, b[0] - a[0] === 0 ? 1 : a[0] - b[0], b[1] - a[1]]);
  }
  const l = ROOF_SECTION[ROOF_SECTION.length - 1]!;
  m.facets(p.roof, [[-X, l[1], 0], [X, l[1], 0], [X, l[1], l[0]], [-X, l[1], 0], [X, l[1], l[0]], [-X, l[1], l[0]]], [0, 1, 0]);
}

/** Filters and grille on the cant, `off` proud of it. */
function filters(m: MeshBuilder, p: SidePaint): void {
  const a = ROOF_SECTION[0]!, b = ROOF_SECTION[1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Vec3 = [0, (a[0] - b[0]) / l, (b[1] - a[1]) / l];
  const at = (x: number, y: number, off: number): Vec3 => [x, y + n[1] * off, a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + n[2] * off];
  const lay = (mat: string, q: Poly, off: number): void => { const t: Vec3[] = []; for (let k = 1; k + 1 < q.length; k++) for (const v of [q[0]!, q[k]!, q[k + 1]!]) t.push(at(v[0], v[1], off)); m.facets(mat, t, n); };
  for (let i = 0; i + 1 < FILTERS.length; i++) {
    const x1 = FILTERS[i]! - 0.035, x0 = FILTERS[i + 1]! + 0.035, y0 = FILTER_Y[0], y1 = FILTER_Y[1];
    if (i === GRILLE)
      m.scope("grille", () => {
        lay("recess", rect(x0, x1, y0, y1), 0.006);
        for (let k = 0; k < 7; k++) lay("grilleBar", rect(x0 + 0.03, x1 - 0.03, y0 + 0.03 + k * 0.062, y0 + 0.056 + k * 0.062), 0.01);
        for (let k = 1; k < 8; k++) { const x = x0 + ((x1 - x0) * k) / 8; lay("grilleBar", rect(x - 0.012, x + 0.012, y0 + 0.02, y1 - 0.02), 0.013); }
      });
    else
      m.scope(`filter ${i + 1}`, () => {
        lay("filterEdge", rect(x0, x1, y0, y1), 0.006);
        lay("filter", rect(x0 + 0.03, x1 - 0.03, y0 + 0.03, y1 - 0.03), 0.01);
        // the mesh's folds
        const k = Math.max(3, Math.round((x1 - x0) / 0.17));
        for (let j = 1; j < k; j++) { const x = x0 + ((x1 - x0) * j) / k; lay("filterEdge", rect(x - 0.01, x + 0.01, y0 + 0.03, y1 - 0.03), 0.013); }
        // the catch on the upright beside it
        lay(p.cap === "cap" ? "rubber" : p.cap, rect(x1 - 0.02, x1 + 0.05, y1 - 0.14, y1 - 0.06), 0.03);
      });
  }
}

/** The cab door, its rails and grips, the slot, the window ahead of it, for the cab at end e. */
function cabSide(m: MeshBuilder, e: number, p: SidePaint): void {
  const put = (name: string, mat: string, polys: readonly Poly[], proud: number): void => m.scope(name, () => onWall(m, mat, polys.map((q) => flip(q, e)), proud));
  const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  // the door is a hairline round a flush leaf
  const d = roundRect(6.955, 7.575, 1.55, 3.265, 0.07, 3), line: Pt[] = [];
  for (const q of d) line.push([q[0], q[1]]);
  line.push([d[0]![0], d[0]![1]]);
  put("door line", "seam", ribbon(line, 0.014), 0.004);
  for (const y of [1.8, 2.38]) {
    const cup: Pt[] = [];
    for (let i = 0; i <= 8; i++) { const t = Math.PI / 2 + (Math.PI * i) / 8; cup.push([7.565 + 0.15 * Math.cos(t), y + 0.165 * Math.sin(t)]); }
    put("grip cup", p.door, [cup], 0.006);
    put("grip shade", "seam", ribbon(cup, 0.014), 0.009);
    put("grip", "steel", [rect(7.425, 7.56, y - 0.012, y + 0.012)], 0.013);
  }
  m.scope("handrails", () => {
    for (const x of [6.83, 7.72]) {
      for (const k of [-0.032, 0.032]) m.prism("rail", ngon(5, 0.017, 0, e * (x + k), W + 0.026), 1.23, 2.76);
      for (const y of [1.26, 2.7]) block(m, "rail", ...X(x - 0.045, x + 0.045), y, y + 0.025, W - 0.01, W + 0.03);
    }
  });
  put("slot rim", "slotRim", [roundRect(6.955, 7.545, 1.11, 1.35, 0.09, 3).map((q): Pt => [q[0], q[1]])], 0.006);
  put("slot", "recess", [roundRect(6.985, 7.515, 1.135, 1.325, 0.08, 3).map((q): Pt => [q[0], q[1]])], 0.01);
  m.scope("step in the slot", () => block(m, "rail", ...X(7.02, 7.48), 1.15, 1.17, W - 0.01, W + 0.014));
  put("socket rim", "slotRim", [ngon(12, 0.1, 0, 8.26, 1.14).map((q): Pt => [q[0], q[1]])], 0.006);
  put("socket", "recess", [ngon(10, 0.075, 0, 8.26, 1.14).map((q): Pt => [q[0], q[1]])], 0.01);
  put("socket valve", "cockRed", [rect(8.245, 8.275, 1.08, 1.2)], 0.014);
  // the window: an upright pane, its front edge leaning with the face
  const frame: Pt[] = [[7.95, 2.65], [8.55, 2.65], [8.59, 2.665], [8.6, 2.71], [8.43, 3.24], [8.4, 3.275], [8.35, 3.29], [7.95, 3.29], [7.91, 3.25], [7.91, 2.69]];
  const pane: Pt[] = [[7.97, 2.685], [8.53, 2.685], [8.555, 2.7], [8.56, 2.73], [8.405, 3.215], [8.38, 3.245], [8.34, 3.255], [7.97, 3.255], [7.945, 3.23], [7.945, 2.71]];
  put("cab window rim", "rubber", [frame], 0.006);
  put("cab window", "glass", [pane], 0.011);
  put("slider bar", "rubber", [rect(8.17, 8.195, 2.69, 3.25)], 0.015);
  const h: Pt[] = [[8.655, 2.79], [8.92, 2.79], [8.87, 3.23], [8.655, 3.23], [8.655, 2.79]];
  put("mirror hatch", "seam", ribbon(h, 0.012), 0.004);
  put("mirror arm", "rubber", [rect(8.66, 8.78, 3.16, 3.2), rect(8.66, 8.7, 3.0, 3.16)], 0.02);
  if (p.emblem) {
    // the mark reads the same way on both sides
    const u = e * 8.36, y = 2.24, r = 0.165, at = (a: number, b: number): Pt => [u + a * r, y + b * r];
    m.scope("roundel", () => {
      onWall(m, "ink", [ngon(20, r, 0, u, y).map((q): Pt => [q[0], q[1]])], 0.005);
      onWall(m, p.wall, [[at(-1, 0.18), at(0.12, 0.18), at(0.12, 0.42), at(-0.92, 0.42)], [at(0.12, 0.42), at(-0.34, -0.42), at(-0.12, -0.42), at(0.34, 0.42)], [at(-0.12, -0.42), at(0.92, -0.42), at(1, -0.18), at(-0.12, -0.18)]], 0.009);
    });
  }
}

export function es252Side(m: MeshBuilder, p: SidePaint): void {
  walls(m, p);
  m.scope("roof", () => roof(m, p));
  m.scope("filters", () => filters(m, p));
  for (const e of [-1, 1]) m.scope(e > 0 ? "front cab" : "rear cab", () => cabSide(m, e, p));
  m.scope("ports", () => {
    for (const x of [-2.27, 2.27]) {
      onWall(m, "slotRim", [ngon(12, 0.085, 0, x, 1.34).map((q): Pt => [q[0], q[1]])], 0.006);
      onWall(m, "recess", [ngon(8, 0.045, 0, x, 1.34).map((q): Pt => [q[0], q[1]])], 0.01);
    }
  });
  m.scope("marks", () => { for (const k of p.marks) onWall(m, k.mat, k.polys, k.proud); });
}

/** The pantographs' middle |x|, the top of their frames, their arms. */
export const PANTO = { x: 5.55, base: 4.02, lower: 1.85, upper: 1.65 } as const;

/** An insulator of the roof line: its foot, the column, two sheds. */
function post(m: MeshBuilder, x: number, y0: number, y1: number): void {
  const q = (r: number): Ring => ngon(6, r, 0, x, 0), h = y1 - y0;
  m.prism("insulator", q(0.045), y0, y1, false);
  for (const k of [0.12, 0.42, 0.72]) m.loft("insulator", q(0.1), y0 + h * k, q(0.05), y0 + h * (k + 0.16), false);
}

/** The roof's gear: the pantographs with their knees toward the cabs, the rear one raised; the red line, the arrester. */
export function es252RoofGear(m: MeshBuilder): void {
  const y0 = 3.89, bus = 4.33;
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front" : "rear", () => singleArm(m, { xc: e * PANTO.x, roofY: y0, baseY: PANTO.base, h: -e, raised: e < 0, lower: PANTO.lower, upper: PANTO.upper, ownInsulators: true }));
    for (const e of [-1, 1]) for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) m.prism("insulator", ngon(6, 0.055, 0, e * PANTO.x + dx, z), y0, PANTO.base);
  });
  m.scope("line", () => {
    for (const x of [4.0, 3.03, 2.24, 1.28, 0.31, -0.43, -1.45, -3.6, -4.4]) post(m, x, y0, bus - 0.01);
    m.rod("busRed", [-4.75, bus, 0], [4.75, bus, 0], 0.018, 6);
    for (const e of [-1, 1]) m.rod("busRed", [e * 4.75, bus, 0], [e * 5.0, PANTO.base + 0.05, 0.2 * e], 0.016, 5);
  });
  m.scope("arrester", () => {
    // the pale ribbed column of the voltage transformer, the breaker beside the line
    const q = (r: number) => ngon(10, r, 0, -2.54, 0);
    m.prism("arrester", q(0.17), y0, 4.5, true);
    for (let i = 0; i < 4; i++) { const y = 4.0 + i * 0.11; m.prism("arrester", q(0.25), y, y + 0.045); m.cap("arrester", q(0.25), y, false); }
    block(m, "roofBox", 1.55, 1.98, y0, 4.06, 0.3, 0.75);
    block(m, "roofBox", -0.2, 0.75, y0, 4.0, -0.8, -0.35);
    block(m, "roofBox", -3.35, -2.95, y0, 4.08, ...side(1, 0.25, 0.7));
  });
  m.scope("cab roofs", () => {
    // the raised seat on each dome that the folded pantograph's knee lies toward
    const q = (x: number, dx: number, z: number): Ring => [[x - dx, -z], [x + dx, -z], [x + dx, z], [x - dx, z]];
    for (const e of [-1, 1]) m.loft("dome", q(e * 7.36, 0.2, 0.26), 4.12, q(e * 7.36, 0.12, 0.17), 4.33);
  });
}
