// The Giruno's cars behind the nose (sbbGirunoNose.ts): the black window band with panes of unlike
// widths, the red door leaves with their class strip, the company's mark, the restaurant car's red band,
// the red stripe along the dark roof with the raised covers over the car ends, the black skirts and the
// bogies with the long dampers across the joints.
//
// Measured on the photographs in assets/sbb-giruno/SOURCES.md: the end car and the first two first-class
// cars through the nose's cameras (joints at 22.25 and 17.5 m), a car with doors at two heights and the
// restaurant car square from the side at Erstfeld. End cars by d behind the coupling plane at the nose,
// middle cars by d behind their front wall, the front the first-class end.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { ARROWS } from "./sbbIcnNose.ts";
import { BODY, JOIN, ROOF, sideZ } from "./sbbGirunoNose.ts";

type At = (d: number) => number;
/** The kinds of car: `end`; `coach` with one door behind its middle; `blank` the same with a closed wall ahead (behind the first-class end car); `twoDoor` with a low and a high door and the pantograph; `restaurant`. */
export type GirunoCar = "end" | "coach" | "blank" | "twoDoor" | "restaurant";

// ---------------------------------------------------------------------------
// layout

/** The end car's and a middle car's rear wall. */
export const END_LENGTH = 22.0, MIDDLE_LENGTH = 17.0;
/** The band the windows stand in. */
export const BAND: Pt = [1.66, 2.74];
/** The panes, frames included: the tall ones, the shorter ones. */
export const TALL: Pt = [1.75, 2.66], SHORT: Pt = [2.0, 2.66];
/** A door leaf's sill for the 76 cm platform and for the 55 cm one, its head, its width, its window: sill, head, width. */
export const SILL = 0.85, LOW_SILL = 0.7, HEAD = 3.13, LEAF = 1.12;
export const LEAF_GLASS = [1.69, 2.66, 0.76] as const;
const STRIP = 0.24;
interface Openings { doors: Pt[]; tall: Pt[]; short: Pt[]; /** The class strips: the door each stands beside, -1 ahead of it, 1 behind it. */ strips: ReadonlyArray<readonly [number, -1 | 1]> }
const rear: Pt[] = [[12.2, 13.5], [14.1, 14.6]];
/** The openings of each kind of car, photographed on both sides alike. */
export const OPENINGS: Record<GirunoCar, Openings> = {
  end: { doors: [[14.62, 14.62 + LEAF]], tall: [[17.26, 17.74], [18.32, 19.62]], short: [[7.14, 8.46], [9.13, 10.47], [11.14, 12.46], [13.11, 13.48], [20.32, 21.4]], strips: [[0, 1]] },
  coach: { doors: [[10.5, 10.5 + LEAF]], tall: [[2.55, 3.87], [4.58, 5.9], [6.62, 7.94], [8.56, 9.08], ...rear], short: [[0.65, 1.77], [15.25, 16.37]], strips: [[0, -1]] },
  blank: { doors: [[10.5, 10.5 + LEAF]], tall: [[3.48, 3.98], [4.6, 5.9], [6.64, 7.94], [8.68, 9.98], ...rear], short: [[15.25, 16.37]], strips: [[0, -1]] },
  twoDoor: { doors: [[5.4, 5.4 + LEAF], [9.88, 9.88 + LEAF]], tall: [[3.4, 4.74], [7.5, 8.8], [11.66, 13.0]], short: [[0.9, 2.1], [14.0, 15.2]], strips: [[0, -1], [1, 1]] },
  restaurant: { doors: [[4.27, 4.27 + LEAF]], tall: [], short: [[2.44, 3.78], [5.96, 7.46], [7.97, 9.53], [10.05, 11.62], [12.15, 13.74], [14.25, 15.86]], strips: [] },
};
/** The pantograph's place, beside the joint behind the car. */
export const PANTOGRAPH = 14.75;
/** The length of the covers over a car's joint end. */
const COVER = 4.35;

// ---------------------------------------------------------------------------
// paint on the sides

const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const fan = (poly: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!); return out; };
/** A convex polygon [d, y] on side s, `proud` off the side (between its folds). */
function flat(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number): void {
  m.facets(mat, fan(poly).map((p): Vec3 => [X(p[0]), p[1], s * (sideZ(p[1]) + proud)]), [0, 0, s]);
}
/** Triangles read from the left, [u, v] from (d, y) on side s of a car whose front lies at e. */
function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud: number): void {
  m.facets(mat, tris.map((t): Vec3 => [X(d - s * e * t[0]), y + t[1], s * (sideZ(y + t[1]) + proud)]), [0, 0, s]);
}
const letters = (text: string, h: number, w: number, gap: number, stroke: number): Pt[] => strokeText(text, 0, 0, h, w, gap, false, stroke).map((t): Pt => [t[0], t[1]]);

// The company's bold letters, 0.24 m high: strokes [u, v] of one width, mitred at their corners.
const HEAVY = 0.026;
const GLYPHS: Record<string, ReadonlyArray<readonly Pt[]>> = {
  S: [[[0.137, 0.165], [0.137, 0.18], [0.105, 0.214], [0.058, 0.214], [0.026, 0.185], [0.026, 0.158], [0.055, 0.131], [0.108, 0.111], [0.137, 0.083], [0.137, 0.056], [0.105, 0.026], [0.058, 0.026], [0.026, 0.06], [0.026, 0.075]]],
  B: [[[0.026, 0], [0.026, 0.24]], [[0.052, 0.214], [0.1, 0.214], [0.128, 0.19], [0.128, 0.156], [0.1, 0.131], [0.052, 0.131]], [[0.118, 0.105], [0.118, 0.1], [0.135, 0.08], [0.135, 0.052], [0.105, 0.026], [0.052, 0.026]]],
  C: [[[0.137, 0.158], [0.137, 0.176], [0.102, 0.214], [0.062, 0.214], [0.026, 0.176], [0.026, 0.064], [0.062, 0.026], [0.102, 0.026], [0.137, 0.064], [0.137, 0.082]]],
  F: [[[0.026, 0], [0.026, 0.24]], [[0.052, 0.214], [0.155, 0.214]], [[0.052, 0.117], [0.142, 0.117]]],
};
function bold(word: string, u0: number): Pt[] {
  const out: Pt[] = [];
  [...word].forEach((ch, i) => {
    for (const line of GLYPHS[ch]!) {
      const unit = (k: number): Pt => { const a = line[k]!, b = line[k + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
      const edge = line.map((q, k): readonly [Pt, Pt] => {
        const a = unit(Math.max(0, k - 1)), b = unit(Math.min(line.length - 2, k)), f = HEAVY / (1 + a[0] * b[0] + a[1] * b[1]), nx = -(a[1] + b[1]) * f, ny = (a[0] + b[0]) * f, x = u0 + i * 0.193;
        return [[x + (q[0] + nx) * 1.08, q[1] + ny], [x + (q[0] - nx) * 1.08, q[1] - ny]];
      });
      for (let k = 0; k + 1 < edge.length; k++) out.push(edge[k]![0], edge[k]![1], edge[k + 1]![1], edge[k]![0], edge[k + 1]![1], edge[k + 1]![0]);
    }
  });
  return out;
}

/** The railway's red field with its white arrows and "SBB CFF FFS", at the end on the reader's left; on the nose's side behind the cab door. */
function company(m: MeshBuilder, X: At, e: number, s: number, car: GirunoCar): void {
  m.scope("company", () => {
    const length = car === "end" ? END_LENGTH : MIDDLE_LENGTH, y = 1.195, d = s * e > 0 ? length - 0.95 : car === "end" ? 7.52 : 1.0;
    read(m, X, e, s, "red", fan(rect(0, 1.0, 0, 0.32)), d, y, 0.004);
    for (const p of ARROWS) for (const k of [1, -1]) read(m, X, e, s, "white", fan(p.map((q): Pt => [0.7 + k * q[0] * 1.08, 0.16 + q[1] * 1.25])), d, y, 0.008);
    ["SBB", "CFF", "FFS"].forEach((word, i) => read(m, X, e, s, "letterBlack", bold(word, 1.09 + i * 0.67), d, y + 0.04, 0.005));
  });
}

/** The blue strip beside a door: the class's figure, the pictograms, the yellow eye, the buttons under it. */
function classStrip(m: MeshBuilder, X: At, e: number, s: number, d0: number, d1: number, figure: string): void {
  flat(m, X, s, "signBlue", rect(d0, d1, BODY.Y, BAND[1]), 0.0065);
  const left = (d0 + d1) / 2 + s * e * 0.085, at = (mat: string, u0: number, u1: number, v0: number, v1: number, y: number, proud: number): void => read(m, X, e, s, mat, fan(rect(u0, u1, v0, v1)), left, y, proud);
  read(m, X, e, s, "signWhite", letters(figure, 0.24, 0.17, 0, 0.044), left, 2.46, 0.0095);
  at("signWhite", 0, 0.17, 0, 0.17, 2.06, 0.0095);
  at("signBlue", 0.015, 0.155, 0.015, 0.155, 2.06, 0.0125);
  at("signWhite", 0.06, 0.105, 0.03, 0.14, 2.06, 0.0155);
  at("yellow", 0, 0.078, 0, 0.078, 1.87, 0.0095);
  for (const [u, v] of [[0.092, 1.87], [0, 1.963], [0.092, 1.963]] as const) at("signWhite", u, u + 0.078, 0, 0.078, v, 0.0095);
  flat(m, X, s, "slotDark", rect((d0 + d1) / 2 - 0.05, (d0 + d1) / 2 + 0.05, 1.7, 1.84), 0.0095);
  // on the white below: the call button's plate
  flat(m, X, s, "seamPale", rect((d0 + d1) / 2 - 0.05, (d0 + d1) / 2 + 0.05, 1.12, 1.58), 0.004);
  for (const y of [1.17, 1.3, 1.45]) flat(m, X, s, "slotDark", rect((d0 + d1) / 2 - 0.03, (d0 + d1) / 2 + 0.03, y, y + 0.06), 0.007);
}

/** Everything on one side of a car; `first` its class. */
function sidePaint(m: MeshBuilder, X: At, e: number, s: number, car: GirunoCar, first: boolean): void {
  const o = OPENINGS[car], end = car === "end", length = end ? END_LENGTH : MIDDLE_LENGTH;
  const mat = car === "restaurant" ? "red" : "frameBlack";
  m.scope("window band", () => {
    // broken at the doors; cut at the side's fold a hand over its foot
    let from = end ? 6.7 : 0;
    for (const d of [...o.doors, [length, length] as const]) {
      flat(m, X, s, mat, rect(from, d[0], BAND[0], BODY.Y), 0.004);
      flat(m, X, s, mat, rect(from, d[0], BODY.Y, BAND[1]), 0.004);
      from = d[1];
    }
  });
  m.scope("doorways", () => o.doors.forEach((d, i) => {
    // the gutter over the door
    const z = side(s, sideZ(3.16) - 0.02, sideZ(3.16) + 0.03);
    block(m, "gutter", Math.min(X(d[0] - 0.12), X(d[1] + 0.12)), Math.max(X(d[0] - 0.12), X(d[1] + 0.12)), 3.15, 3.175, z[0], z[1]);
    if (car === "restaurant") return;
    const k = o.strips.find((q) => q[0] === i)![1], edge = k < 0 ? d[0] : d[1], a = Math.min(edge, edge + k * STRIP), b = Math.max(edge, edge + k * STRIP);
    m.scope("class strip", () => classStrip(m, X, e, s, a, b, first ? "1" : "2"));
    if (first) m.scope("first class", () => {
      // the yellow bar runs a little past the door on both sides
      flat(m, X, s, "yellow", rect(a, b, BAND[1], 2.835), 0.005);
      const far = k < 0 ? d[1] : d[0];
      flat(m, X, s, "yellow", rect(Math.min(far, far - k * 0.2), Math.max(far, far - k * 0.2), BAND[1], 2.835), 0.005);
    });
    // the red box of the emergency release beside the strip
    const c = edge + k * (STRIP + 0.34);
    m.scope("release", () => { flat(m, X, s, "red", rect(c - 0.16, c + 0.16, 1.13, 1.25), 0.004); flat(m, X, s, "redSeam", rect(c - 0.12, c - 0.06, 1.16, 1.22), 0.007); });
  }));
  if (car === "restaurant") m.scope("restaurant", () => read(m, X, e, s, "red", letters("Restaurant", 0.4, 0.3, 0.16, 0.034), s * e > 0 ? length - 1.15 : 1.15, 2.8, 0.005));
  m.scope("small lettering", () => {
    // the data panel in white on the skirt, the lifting marks
    const d = s * e > 0 ? (end ? 9.6 : 7.6) : length - (end ? 5.6 : 7.6);
    for (let i = 0; i < 3; i++) flat(m, X, s, "lettering", rect(d - 0.35, d + (i % 2 ? 0.05 : 0.35), 0.78 - i * 0.06, 0.8 - i * 0.06), 0.004);
    for (const q of end ? [10.5, 13.2, 16.2] : [6.6, 8.5, 10.4]) flat(m, X, s, "lettering", [[q, 0.6], [q + 0.03, 0.655], [q - 0.03, 0.655]], 0.004);
  });
  m.scope("skirt joints", () => {
    const [a, b] = end ? [8.0, 17.0] : [4.42, 12.58];
    flat(m, X, s, "slotDark", rect(a, b, 0.555, 0.567), 0.003);
    for (let d = a + 1.4; d < b; d += 1.55) { flat(m, X, s, "slotDark", rect(d, d + 0.012, 0.44, 0.555), 0.003); flat(m, X, s, "slotDark", rect(d, d + 0.012, 0.567, 1.07), 0.003); }
  });
}

// ---------------------------------------------------------------------------
// the roof

/** The roof's height at a half width. */
const roofY = (z: number): number => { for (let i = 0; i + 1 < ROOF.length; i++) { const p = ROOF[i]!, q = ROOF[i + 1]!; if (z >= q[1]) return q[0] + ((p[0] - q[0]) * (z - q[1])) / (p[1] - q[1]); } return ROOF[ROOF.length - 1]![0]; };
/** Paint on the roof between two half widths, its spans at the lower and at the upper edge; cut where the roof folds. */
function onRoof(m: MeshBuilder, X: At, s: number, mat: string, low: Pt, high: Pt, zLow: number, zHigh: number, proud: number): void {
  const cuts = [zLow, ...ROOF.map((p) => p[1]).filter((z) => z < zLow - 1e-4 && z > zHigh + 1e-4), zHigh];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i]!, b = cuts[i + 1]!, ya = roofY(a), yb = roofY(b), l = Math.hypot(yb - ya, a - b), ny = (a - b) / l, nz = (yb - ya) / l;
    const at = (z: number, k: 0 | 1): Vec3 => { const t = (zLow - z) / (zLow - zHigh); return [X(low[k] + (high[k] - low[k]) * t), roofY(z) + ny * proud, s * (z + nz * proud)]; };
    const p = at(a, 0), q = at(a, 1), r = at(b, 1), t = at(b, 0);
    m.facets(mat, [p, q, r, p, r, t], [0, ny, s * nz]);
  }
}
/** The covers' section over a car's end, 20 mm off the roof: their red foot lies lower than the stripe between them. */
const SHELL: readonly Pt[] = [[3.565, 1.293], [3.585, 1.288], [3.715, 1.181], [3.825, 1.09], [4.02, 0.877], [4.15, 0.59], [4.22, 0]];
const shellY = (z: number): number => { for (let i = 0; i + 1 < SHELL.length; i++) { const p = SHELL[i]!, q = SHELL[i + 1]!; if (z >= q[1]) return q[0] + ((p[0] - q[0]) * (z - q[1])) / (p[1] - q[1]); } return SHELL[SHELL.length - 1]![0]; };
/** The covers over one end: `wall` the end's d, `k` the way into the car; `grille` the big mesh, else a pair of small ones. */
function covers(m: MeshBuilder, X: At, s: number, wall: number, k: number, grille: boolean): void {
  const D: At = (a) => X(wall + k * a), out = Math.sign(D(1) - D(0));
  m.scope("covers", () => {
    const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
    for (let i = 0; i + 1 < SHELL.length; i++) {
      const p = SHELL[i]!, q = SHELL[i + 1]!, back = (y: number): number => COVER + (y < 3.6 ? -0.2 : y < 3.75 ? -0.05 : 0.12);
      quad(i < 2 ? "red" : "roofCap", [D(0.004), p[0], s * p[1]], [D(back(p[0])), p[0], s * p[1]], [D(back(q[0])), q[0], s * q[1]], [D(0.004), q[0], s * q[1]], [0, p[1] - q[1], s * (q[0] - p[0])]);
      // the cover's edge toward the car's middle
      const inY = (z: number): number => roofY(Math.max(0, z - 0.02)) - 0.02;
      quad("slotDark", [D(back(p[0])), p[0], s * p[1]], [D(back(q[0])), q[0], s * q[1]], [D(back(q[0])), inY(q[1]), s * Math.max(0, q[1] - 0.02)], [D(back(p[0])), Math.min(p[0], inY(p[1])), s * (p[1] - 0.04)], [out, 0, 0]);
      // and the one at the joint
      quad("slotDark", [D(0.004), p[0], s * p[1]], [D(0.004), q[0], s * q[1]], [D(0.004), inY(q[1]), s * Math.max(0, q[1] - 0.02)], [D(0.004), Math.min(p[0], inY(p[1])), s * (p[1] - 0.04)], [-out, 0, 0]);
    }
    quad("slotDark", [D(0.004), SHELL[0]![0], s * SHELL[0]![1]], [D(COVER - 0.2), SHELL[0]![0], s * SHELL[0]![1]], [D(COVER - 0.2), 3.55, s * 1.26], [D(0.004), 3.55, s * 1.26], [0, -1, 0]);
    /** A flat patch on the covers between two half widths of one of their facets. */
    const on = (mat: string, a0: number, a1: number, z0: number, z1: number, proud: number): void => {
      const y0 = shellY(z0), y1 = shellY(z1), l = Math.hypot(y1 - y0, z0 - z1), ny = (z0 - z1) / l, nz = (y1 - y0) / l;
      const at = (a: number, z: number, y: number): Vec3 => [D(a), y + ny * proud, s * (z + nz * proud)];
      quad(mat, at(a0, z0, y0), at(a1, z0, y0), at(a1, z1, y1), at(a0, z1, y1), [0, ny, s * nz]);
    };
    /** The same over the fold between the two dark facets. */
    const both = (mat: string, a0: number, a1: number, z0: number, z1: number, proud: number): void => { on(mat, a0, a1, z0, 0.885, proud); on(mat, a0, a1, 0.875, z1, proud); };
    for (const a of [0.88, 2.24, 2.62, 3.86]) { both("slotDark", a, a + 0.018, 1.08, 0.6, 0.004); on("redSeam", a, a + 0.012, 1.3, 1.2, 0.004); }
    if (grille) {
      both("slotDark", 1.02, 2.14, 1.05, 0.64, 0.004);
      // the mesh: bars along and across
      for (const z of [1.03, 0.975, 0.92, 0.85, 0.78, 0.71]) on("roofMesh", 1.05, 2.11, z, z - 0.02, 0.009);
      for (let i = 0; i < 8; i++) for (const z of [[1.005, 0.98], [0.95, 0.925]] as const) on("roofMesh", 1.1 + i * 0.13, 1.13 + i * 0.13, z[0], z[1], 0.009);
    } else for (const [a0, a1] of [[1.1, 1.62], [1.74, 2.14]] as const) for (const z of [[1.04, 0.93], [0.84, 0.7]] as const) on("slotDark", a0, a1, z[0], z[1], 0.004);
    // the glossy lid over the equipment, its fasteners
    both("roofGloss", 2.7, 3.8, 1.05, 0.64, 0.004);
    for (const a of [0.3, 0.7, 1.4, 1.9, 2.45, 3.0, 3.5]) on("bolt", a, a + 0.03, 1.115, 1.09, 0.004);
  });
}

/** A closed plate over the crown between two d, its sides at `hw`. */
const cube = (m: MeshBuilder, X: At, mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
function roof(m: MeshBuilder, X: At, car: GirunoCar, collector: boolean): void {
  const end = car === "end", from = end ? JOIN : 0, length = end ? END_LENGTH : MIDDLE_LENGTH;
  for (const s of [1, -1]) m.scope(s > 0 ? "slope right" : "slope left", () => {
    for (let i = 0; i + 1 < ROOF.length; i++) {
      const p = ROOF[i]!, q = ROOF[i + 1]!, a: Vec3 = [X(from), p[0], s * p[1]], b: Vec3 = [X(length), p[0], s * p[1]], c: Vec3 = [X(length), q[0], s * q[1]], d: Vec3 = [X(from), q[0], s * q[1]];
      m.facets(i < 2 ? "white" : i === 2 ? "red" : "roofCap", [a, b, c, a, c, d], [0, p[1] - q[1], s * (q[0] - p[0])]);
    }
    covers(m, X, s, length, -1, car === "restaurant" || end);
    if (!end) covers(m, X, s, 0, 1, car !== "restaurant");
    m.scope("middle", () => {
      // the long smooth roof between the covers: the shadow over the stripe, its panels' joints
      const a = end ? 7.0 : COVER + 0.2, b = length - COVER - 0.2, n = end ? 6 : 4;
      onRoof(m, X, s, "slotDark", [a, b], [a, b], 1.078, 1.055, 0.004);
      for (let i = 1; i < n; i++) { const d = a + ((b - a) * i) / n; onRoof(m, X, s, "slotDark", [d, d + 0.018], [d, d + 0.018], 1.05, 0, 0.004); }
      if (end) for (const d of [8.1, 9.4]) onRoof(m, X, s, "slotDark", [d, d + 0.7], [d, d + 0.7], 1.0, 0.88, 0.006);
    });
  });
  for (const d of end ? [length] : [0, length]) m.scope("end wall", () => endWall(m, X, d, d === 0 ? -1 : 1));
  if (collector) m.scope("pantograph bed", () => {
    cube(m, X, "roofCap", PANTOGRAPH - 1.7, PANTOGRAPH + 1.7, 4.0, 4.232, -0.8, 0.8);
    for (const s of [1, -1]) m.prism("insulatorRed", ngon(8, 0.07, 0, X(PANTOGRAPH - 2.0), s * 0.35), 4.1, 4.36);
    m.rod("cable", [X(PANTOGRAPH - 2.0), 4.36, 0.35], [X(PANTOGRAPH - 2.0), 4.36, -0.35], 0.02, 6);
  });
  // the white hood of the aerials over the first covers
  if (car === "coach" || car === "blank") if (!collector) m.scope("aerial hood", () => {
    const lo: Pt[] = [[-0.36, 4.15], [0.36, 4.15], [0.29, 4.268], [-0.29, 4.268]], sm: Pt[] = [[-0.2, 4.15], [0.2, 4.15], [0.16, 4.225], [-0.16, 4.225]];
    const at = [1.7, 2.1, 3.9, 4.3].map((d) => X(d)), up = at[0]! < at[1]!;
    const xs = up ? at : at.map((_, i) => at[3 - i]!);
    m.sweep("aerial", "x", sm, xs[0]!, lo, xs[1]!); m.sweep("aerial", "x", lo, xs[1]!, lo, xs[2]!); m.sweep("aerial", "x", lo, xs[2]!, sm, xs[3]!);
  });
}

/** A car's square end closed up to the roof, dark, the bundles of cables hanging at its corners, the white panels' lower corners drawn down beside the bogie. */
function endWall(m: MeshBuilder, X: At, d: number, out: number): void {
  const e = Math.sign(X(0) - X(1)), n: Vec3 = [-out * e, 0, 0], x = X(d + out * 0.004);
  const half: Pt[] = [[BODY.A + 0.002, sideZ(BODY.A)], [BODY.Y, BODY.W], ...ROOF];
  const ring: Pt[] = [...half, ...half.slice(0, half.length - 1).reverse().map((p): Pt => [p[0], -p[1]])], pts: Vec3[] = [];
  for (let i = 1; i + 1 < ring.length; i++) pts.push([x, ring[0]![0], ring[0]![1]], [x, ring[i]![0], ring[i]![1]], [x, ring[i + 1]![0], ring[i + 1]![1]]);
  m.facets("endDark", pts, n);
  for (const s of [1, -1]) {
    for (let i = 0; i < 3; i++) {
      const z = s * (1.375 - i * 0.045), a = X(d + out * 0.05), b = X(d + out * (0.12 + 0.02 * i));
      m.rod("cable", [a, 2.75, z], [b, 2.2, z], 0.017, 5); m.rod("cable", [b, 2.2, z], [a, 1.72 - i * 0.04, z], 0.017, 5);
    }
    // the lower corner: a white panel drawn 0.1 m further down, its foot bent in
    const p = (k: number, y: number, z: number): Vec3 => [X(d - out * k), y, s * z], z0 = sideZ(BODY.A), y0 = BODY.A - 0.1;
    m.facets("white", [p(0, BODY.A, z0), p(0.98, BODY.A, z0), p(0.9, y0, z0 - 0.012), p(0, BODY.A, z0), p(0.9, y0, z0 - 0.012), p(0, y0, z0 - 0.012)], [0, 0, s]);
    m.facets("white", [p(0, BODY.A, z0 - 0.04), p(0.98, BODY.A, z0 - 0.04), p(0.9, y0, z0 - 0.04), p(0, BODY.A, z0 - 0.04), p(0.9, y0, z0 - 0.04), p(0, y0, z0 - 0.04)], [0, 0, -s]);
    m.facets("white", [p(0, y0, z0 - 0.012), p(0.9, y0, z0 - 0.012), p(0.9, y0, z0 - 0.04), p(0, y0, z0 - 0.012), p(0.9, y0, z0 - 0.04), p(0, y0, z0 - 0.04)], [0, -1, 0]);
    m.facets("white", [p(0.9, y0, z0 - 0.012), p(0.98, BODY.A, z0), p(0.98, BODY.A, z0 - 0.04), p(0.9, y0, z0 - 0.012), p(0.98, BODY.A, z0 - 0.04), p(0.9, y0, z0 - 0.04)], [out * e, -0.5, 0]);
    m.facets("white", [p(0, y0, z0 - 0.012), p(0, BODY.A, z0), p(0, BODY.A, z0 - 0.04), p(0, y0, z0 - 0.012), p(0, BODY.A, z0 - 0.04), p(0, y0, z0 - 0.04)], n);
  }
}

export interface CarLook { car: GirunoCar; first: boolean; collector: boolean; /** Standing with its front to the rear. */ turned?: boolean }
/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, look: CarLook, trucks: readonly number[]): void {
  const { car, turned } = look, end = car === "end", from = end ? JOIN : 0, length = end ? END_LENGTH : MIDDLE_LENGTH;
  const X0: At = (d) => XB(d - from), X: At = turned ? (d) => X0(length - d) : X0, e = Math.sign(X(0) - X(1)), e0 = Math.sign(X0(0) - X0(1));
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => { sidePaint(m, X, e, s, car, look.first); company(m, X0, e0, s, car); }); });
  m.scope("roof", () => roof(m, X, car, look.collector));
  m.scope("underfloor", () => {
    // the closed pan of the equipment cases between the skirts, its foot drawn in
    const a = trucks[0]! + from + OPENING, b = trucks[1]! + from - OPENING, y = BODY.B, z = sideZ(BODY.B) - 0.01;
    const pan: Pt[] = [[-1.1, 0.24], [1.1, 0.24], [z, y - 0.03], [z, y + 0.004], [-z, y + 0.004], [-z, y - 0.03]];
    m.sweep("under", "x", pan, Math.min(X0(a), X0(b)), pan, Math.max(X0(a), X0(b)));
  });
}

// ---------------------------------------------------------------------------
// the bogies: 2.75 m between the axles under a joint, 920 mm wheels, yellow-ended axle boxes

export const BOGIE = { half: 1.375, r: 0.46 } as const;
/** Half the kit's opening in the skirts over a bogie. */
const OPENING = BOGIE.half + BOGIE.r + 0.25;

function wheelset(m: MeshBuilder, x: number): void {
  const N = 20, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.09, 0, x, ay);
    m.sweep("steel", "z", axle, -0.92, axle, 0.92);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheelPlate", "z", ngon(16, r * 0.8, 0, x, ay), side(s, 0.8, 0.82));
      extrude(m, "wheel", "z", ngon(10, 0.2, 0, x, ay), side(s, 0.82, 0.86));
      extrude(m, "discSteel", "z", ngon(12, 0.31, 0, x, ay), side(s, 0.36, 0.46));
    }
  });
}
/** The axle box at x with its arm toward `k`, the coil on it, its yellow-ringed end, the upright damper outside. */
function axleBox(m: MeshBuilder, x: number, s: number, k: number, top: number): void {
  const ay = BOGIE.r * Math.cos(Math.PI / 20);
  m.scope("axle box", () => {
    extrude(m, "bogieLight", "z", ngon(12, 0.18, 0, x, ay), side(s, 0.865, 1.12));
    extrude(m, "yellow", "z", ngon(12, 0.115, 0, x, ay), side(s, 1.12, 1.145));
    extrude(m, "discSteel", "z", ngon(8, 0.06, 0, x, ay), side(s, 1.145, 1.175));
    const arm: Array<[number, number]> = [[x + k * 0.1, ay - 0.11], [x + k * 0.1, ay + 0.11], [x + k * 0.72, 0.55], [x + k * 0.72, 0.38]];
    extrude(m, "bogieLight", "z", k < 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 0.9, 1.06));
    m.prism("spring", ngon(10, 0.125, 0, x, s * 0.99), ay + 0.13, top - 0.12, false);
    const xd = x - k * 0.29;
    m.rod("damper", [xd, 0.36, s * 1.13], [xd, 0.62, s * 1.13], 0.05, 8);
    m.rod("rail", [xd, 0.62, s * 1.13], [xd, top - 0.04, s * 1.13], 0.028, 6);
    block(m, "bogieLight", Math.min(x, xd - k * 0.04), Math.max(x, xd - k * 0.04), 0.31, 0.39, ...side(s, 1.0, 1.18));
    block(m, "bogieFrame", xd - 0.05, xd + 0.05, top - 0.07, top + 0.02, ...side(s, 1.0, 1.18));
  });
}

/** A bogie at xc: the frame dropped between its axles, the air springs and the body's beam on it. */
export function girunoBogie(m: MeshBuilder, xc: number): void {
  const { half, r } = BOGIE, top = r + 0.4, under = BODY.A - 0.008;
  for (const k of [-1, 1]) wheelset(m, xc + k * half);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const hi: readonly Pt[] = [[0, 0.64], [0.52, 0.64], [0.78, top], [half + 0.4, top]], lo: readonly Pt[] = [[half + 0.4, top - 0.15], [half - 0.24, top - 0.2], [0.58, 0.34], [0, 0.34]];
      for (const k of [-1, 1]) {
        const p = [...hi, ...lo].map((q): [number, number] => [xc + k * q[0], q[1]]);
        extrude(m, "bogieFrame", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.88, 1.08));
        axleBox(m, xc + k * half, s, -k, top);
        // the brake's calliper, the sand pipe ahead of the wheel, the cable to the axle box
        block(m, "caseDark", xc + k * (half - 0.64) - 0.09, xc + k * (half - 0.64) + 0.09, 0.34, 0.66, ...side(s, 0.3, 0.87));
        m.rod("caseGrey", [xc + k * (half + 0.48), 0.7, s * 0.9], [xc + k * (half + 0.53), 0.22, s * 0.76], 0.02, 6);
        m.rod("caseGrey", [xc + k * (half + 0.53), 0.22, s * 0.76], [xc + k * (half + 0.44), 0.09, s * 0.74], 0.02, 6);
        const x = xc + k * (half + 0.1), loop: Vec3[] = [[x, top - 0.02, s * 1.1], [x + k * 0.17, 0.58, s * 1.2], [x + k * 0.04, 0.47, s * 1.17]];
        for (let i = 0; i < 2; i++) m.rod("cable", loop[i]!, loop[i + 1]!, 0.017, 5);
      }
      // the air spring between the beam and the body
      m.prism("spring", ngon(14, 0.27, 0, xc, s * 0.98), 0.64, under - 0.12);
      m.prism("bogieLight", ngon(14, 0.3, 0, xc, s * 0.98), under - 0.12, under);
      for (const k of [-0.46, 0.4]) block(m, "bogieFrame", xc + k, xc + k + 0.06, 0.18, 0.36, ...side(s, 0.7, 0.92));
      block(m, "caseDark", xc - 0.58, xc + 0.58, 0.07, 0.18, ...side(s, 0.68, 0.8));
      // the short damper low on the frame
      m.rod("damper", [xc - 0.62, 0.47, s * 1.13], [xc + 0.05, 0.47, s * 1.13], 0.05, 8);
      m.rod("rail", [xc + 0.05, 0.47, s * 1.13], [xc + 0.58, 0.47, s * 1.13], 0.028, 6);
      for (const k of [-0.62, 0.58]) block(m, "bogieLight", xc + k - 0.05, xc + k + 0.05, 0.4, 0.62, ...side(s, 1.07, 1.19));
    }
    // the cross beams and motors fill the frame, so that no daylight shows under the floor
    block(m, "caseDark", xc - 0.86, xc + 0.86, 0.62, 0.98, -0.72, 0.72);
    for (const x of [-0.3, 0.3]) block(m, "bogieFrame", xc + x - 0.13, xc + x + 0.13, 0.36, 0.6, -0.885, 0.885);
    for (const k of [-1, 1]) block(m, "bogieFrame", xc + k * (half + 0.35) - 0.04, xc + k * (half + 0.35) + 0.04, top - 0.14, top - 0.02, -0.885, 0.885);
  });
  m.scope("motors", () => { for (const k of [-1, 1]) { const c = ngon(10, 0.25, 0, xc + k * (half - 0.44), 0.52); m.sweep("caseDark", "z", c, -0.3, c, 0.3); } });
}
/** The Jacobs bogie under a joint: with it the long silver dampers from car to car, over the short ones. */
export function girunoJacobsBogie(m: MeshBuilder, xc: number): void {
  girunoBogie(m, xc);
  m.scope("joint dampers", () => {
    for (const s of [-1, 1]) {
      m.rod("damper", [xc - 0.85, 0.86, s * 1.2], [xc + 0.1, 0.86, s * 1.2], 0.052, 8);
      m.rod("rail", [xc + 0.1, 0.86, s * 1.2], [xc + 0.85, 0.86, s * 1.2], 0.03, 8);
      for (const k of [-0.85, 0.85]) block(m, "bogieLight", xc + k - 0.05, xc + k + 0.05, 0.78, 0.97, ...side(s, 1.09, 1.26));
    }
  });
}
