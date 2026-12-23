// The Taurus between its cabs (atObb1116.ts; docs/models/austria-locos.md): the flat side in its paint,
// the slope of the roof with the filter grilles, the engine-room door, the grey sill, the bogies and the
// tank between them, and the roof's high-voltage gear.
//
// Measured with atObb1116Nose.ts. The side with the door is the same on both sides turned about: places
// [X, y] are given for the -Z side and lie at -X on the other. The Railjet's paint starts behind the same
// cab on both sides, so its places [x, y] are the model's own.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block, side } from "./vehicleParts.ts";
import { singleArm, sweepZ } from "./czElectricKit.ts";
import { disc, laid, painted, put, railjetWord, rect, ribbon, rounded, strip, word, type Face, type Field, type Poly } from "./atRailjetSkin.ts";
import { ARCH, BEAM, BEAM_END, EAVES, HEAD_END, obbMark, railjetMark, SILL, W } from "./atObb1116Nose.ts";

/** The machine room's roof: its flat top, the slope's upper edge. */
export const ROOF = 4.03;
const SLOPE: readonly Pt[] = [[EAVES, W], [3.985, 1.01], [ROOF, 0.93], [ROOF, 0]];
/** The bogies: centres, half wheelbase (9.9 m between centres, 3.0 m wheelbase), wheel radius. */
export const BOGIE = { x: 4.95, half: 1.5, R: 0.575 } as const;

const same = (d: number): number => d;
const back = (d: number): number => -d;
/** The turned-about places on side s. */
const turn = (s: number): ((d: number) => number) => (s < 0 ? same : back);

/** The flat side as triangles [x, y, z]: rows between the arch's points, so that it meets the head point for point. */
function wall(): Face[] {
  const out: Face[] = [], n: Vec3 = [0, 0, 1];
  const quad = (a: Pt, b: Pt, c: Pt, d: Pt): void => {
    const p = (q: Pt): Vec3 => [q[0], q[1], W];
    out.push({ mat: "side", p: [p(a), p(b), p(c)], n }, { mat: "side", p: [p(a), p(c), p(d)], n });
  };
  for (let i = 0; i + 1 < ARCH.length; i++) {
    const a = ARCH[i]!, b = ARCH[i + 1]!;
    if (b[1] - a[1] > 1e-6) quad([-a[0], a[1]], [a[0], a[1]], [b[0], b[1]], [-b[0], b[1]]);
  }
  // the sill: level between the bogies' outer wheels, down to the beam at the ends
  const y = BEAM[1], x = HEM[0]![0];
  quad([-x, HEM[0]![1]], [x, HEM[0]![1]], [x, y], [-x, y]);
  for (const e of [-1, 1]) for (let i = 0; i + 1 < HEM.length; i++) {
    const a = HEM[i]!, b = HEM[i + 1]!;
    quad([e * a[0], a[1]], [e * b[0], b[1]], [e * b[0], y], [e * a[0], y]);
  }
  return out;
}
/** The hem from the middle to the beam, [|x|, y]. */
const HEM: readonly Pt[] = [[6.96, SILL[0]], [7.6, 0.88], [BEAM_END, BEAM[0]]];

/** What is painted on the sides. */
export interface SidePaint {
  /** Fields in the model's own x, the first holding a place wins; the rest is "side". */
  fields: readonly Field[];
  railjet: boolean;
  number: string;
}

/** The Railjet's swoosh: the grey field's and the bright stripe's top edges [x, y] from the train's end to the cab. */
const RJ_GREY: Pt[] = [[-8.6, 2.05], [-3.48, 2.08], [0.43, 2.05], [2.96, 2.01], [3.9, 1.965], [4.5, 1.89], [4.95, 1.77], [5.37, 1.6], [5.68, 1.44], [5.76, 1.37]];
const RJ_LOW: Pt[] = [[-0.5, 1.6], [2.0, 1.1], [3.5, 1.185], [5.0, 1.28], [5.65, 1.325], [5.76, 1.36]];
const RJ_DARK: Pt[] = [[-8.6, 2.05], [-3.48, 2.08], [-0.6, 2.06], [-0.1, 1.99], [0.35, 1.86], [0.8, 1.68], [1.3, 1.43], [2.0, 1.09]];
const RJ_STRIPE: Pt[] = [[-8.6, 2.27], [-3.48, 2.29], [0.15, 2.31], [2.88, 2.33], [3.7, 2.29], [4.5, 2.18], [5.05, 2.05], [5.5, 1.89], [6.0, 1.68], [6.6, 1.42], [7.1, 1.3], [7.64, 1.2], [BEAM_END, 1.14]];
const FOOT = 0.8;
export const RAILJET_FIELDS: readonly Field[] = [
  { mat: "greyDark", polys: strip([[-8.6, FOOT], [2.0, FOOT]], RJ_DARK) },
  { mat: "greyLight", polys: strip(RJ_LOW, RJ_GREY.map((p): Pt => p)) },
  { mat: "stripe", polys: strip([[-8.6, FOOT], [BEAM_END, FOOT]], RJ_STRIPE) },
];
export const RED_FIELDS: readonly Field[] = [{ mat: "grey", polys: [rect(-BEAM_END - 0.01, BEAM_END + 0.01, FOOT, SILL[1])] }];

/** The door's leaf and its two rails (X, y). */
const DOOR = { x: [2.1, 2.8] as const, y: [1.63, 3.32] as const, rails: [2.04, 2.9] as const };

function sides(m: MeshBuilder, p: SidePaint): void {
  const base = wall(), skin = painted(base, "side", p.fields), D = turn;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      m.scope("wall", () => put(m, same, skin, s));
      const lay = (name: string, mat: string, polys: readonly Poly[], proud: number): void => m.scope(name, () => flat(m, mat, s, D(s), polys, proud));
      // read from the left: u to the reader's right of X
      const text = (name: string, mat: string, polys: readonly Poly[], X: number, proud: number): void => lay(name, mat, polys.map((q) => q.map((v): Pt => [X - v[0], v[1]])), proud);
      const [x0, x1] = DOOR.x, [y0, y1] = DOOR.y;
      lay("door", "seam", [rect(x0, x0 + 0.014, y0, y1), rect(x1 - 0.014, x1, y0, y1), rect(x0 + 0.014, x1 - 0.014, y0, y0 + 0.014), rect(x0 + 0.014, x1 - 0.014, y1 - 0.014, y1)], 0.003);
      lay("hatch in the door", "seam", ribbon([[2.54, 1.72], [2.54, 2.6], [2.63, 2.71], [2.755, 2.71], [2.755, 1.72], [2.54, 1.72]], 0.011), 0.003);
      lay("lock", "recess", [rect(2.68, 2.74, 1.86, 1.96), rect(2.68, 2.74, 2.4, 2.5)], 0.0045);
      m.scope("door rails", () => {
        for (const X of DOOR.rails) {
          const x = D(s)(X), z = s * (W + 0.05);
          m.rod("handrail", [x, 1.4, z], [x, 3.36, z], 0.015, 6);
          for (const y of [1.42, 2.35, 3.34]) m.rod("handrail", [x, y, s * (W - 0.01)], [x, y, z], 0.012, 4);
        }
        const x = D(s)(2.71), z = s * (W + 0.035);
        for (const y of [1.98, 2.52]) { m.rod("handrail", [D(s)(2.62), y, z], [x, y, z], 0.014, 5); m.rod("handrail", [x, y, s * (W - 0.01)], [x, y, z], 0.018, 5); }
      });
      // the flap at the other end, the split of the side's long plates
      lay("flap", "seam", ribbon([...rounded(-7.05, -6.49, 1.62, 2.48, 0.1), rounded(-7.05, -6.49, 1.62, 2.48, 0.1)[0]!], 0.01), 0.003);
      // the sill: the doorstep's recess, the lifting holes
      lay("step rim", "sillEdge", [rounded(2.17, 2.79, 1.215, 1.425, 0.09)], 0.003);
      lay("step recess", "recess", [rounded(2.2, 2.76, 1.24, 1.4, 0.075)], 0.006);
      for (const e of [-1, 1]) {
        lay("lifting hole rim", "sillEdge", [disc(e * 5.59, 1.355, 0.085, 0.085, 10)], 0.003);
        lay("lifting hole", "recess", [disc(e * 5.59, 1.355, 0.06, 0.06, 8)], 0.006);
      }
      if (p.railjet) railjetMarks(m, s, skin, p.number);
      else redMarks(s, text, lay, p.number);
    });
}
/** Outlines [d, y] flat on side s, `proud` off the wall. */
function flat(m: MeshBuilder, mat: string, s: number, X: (d: number) => number, polys: readonly Poly[], proud: number): void {
  const t: Vec3[] = [], z = s * (W + proud);
  for (const q of polys) for (let k = 1; k + 1 < q.length; k++) for (const v of [q[0]!, q[k]!, q[k + 1]!]) t.push([X(v[0]), v[1], z]);
  m.facets(mat, t, [0, 0, s]);
}
type Lay = (name: string, mat: string, polys: readonly Poly[], proud: number) => void;
type Text = (name: string, mat: string, polys: readonly Poly[], X: number, proud: number) => void;

/** Traffic red: the OBB mark on the rear half, the sill's data as at Penzing (1116 005), the number. */
function redMarks(s: number, text: Text, lay: Lay, number: string): void {
  text("OBB mark", "markWhite", obbMark(0, 2.23, 0.65), -3.66, 0.004);
  text("running number", "markWhite", word(number, 0, 1.29, 0.115, 0.066, 0.024, 0.02), -4.03, 0.004);
  text("sill OBB", "markWhite", obbMark(0, 1.42, 0.085, 0.4), 5.14, 0.004);
  const rows: Poly[] = [];
  for (let i = 0; i < 6; i++) { const y = 1.47 - i * 0.062; rows.push(rect(6.1, i % 2 ? 6.17 : 6.2, y, y + 0.03)); rows.push(rect(5.78, i % 2 ? 5.86 : 5.89, y, y + 0.03)); }
  rows.push(rect(7.62, 7.73, 1.245, 1.32), rect(3.14, 3.19, 1.16, 1.21));
  for (const x of [5.59, 4.28, -5.59, -4.28]) rows.push([[x - 0.04, 1.185], [x + 0.04, 1.185], [x, 1.145]]);
  rows.push(rect(3.66, 4.05, 1.46, 1.485), rect(3.68, 4.0, 1.4, 1.425), rect(3.66, 4.05, 1.355, 1.37));
  rows.push(rect(-1.05, -0.75, 1.42, 1.445), rect(-1.02, -0.78, 1.375, 1.395), rect(0.1, 0.42, 1.42, 1.44), rect(0.1, 0.36, 1.375, 1.395));
  lay("sill data", "markWhite", rows, 0.004);
  lay("brake plate", "cockRed", [rect(3.13, 3.57, 1.36, 1.49)], 0.004);
  lay("brake plate arrows", "recess", [[[3.17, 1.375], [3.32, 1.375], [3.32, 1.45]], [[3.53, 1.375], [3.38, 1.375], [3.38, 1.45]]], 0.006);
  lay("yellow marks", "markYellow", [[[5.32, 1.19], [5.37, 1.24], [5.42, 1.19], [5.37, 1.14]], rect(4.68, 4.77, 1.145, 1.235), disc(4.85, 1.19, 0.045, 0.045, 8)], 0.004);
  // the cabs keep their numbers on both sides, while the rest is turned about
  text("cab number", "markWhite", word(s < 0 ? "1" : "2", 0, 1.235, 0.1, 0.05, 0.02, 0.018), 7.47, 0.004);
  text("other cab number", "markWhite", word(s < 0 ? "2" : "1", 0, 1.235, 0.1, 0.05, 0.02, 0.018), -7.47, 0.004);
}

/** The outlined word's pens: the pale strokes and the paint inside them. */
const WORD = { x: -2.92, y: 1.9, h: 1.03, slant: 0.1, wide: 1.4, outer: 0.275, inner: 0.222 } as const;
/** The Railjet's marks: the outlined word over the swoosh with the wall's own paint in its strokes, the small mark behind the window. */
function railjetMarks(m: MeshBuilder, s: number, skin: readonly Face[], number: string): void {
  const at = (polys: readonly Poly[], x: number): Poly[] => polys.map((q) => q.map((v): Pt => [x + s * v[0], v[1]]));
  const own = (pen: number, past: number): Poly[] => at(railjetWord("railjet", 0, WORD.y, WORD.h, pen, WORD.slant, WORD.wide, past), WORD.x);
  m.scope("railjet word", () => {
    flat(m, "outlinePale", s, same, own(WORD.outer, (WORD.outer - WORD.inner) / 2), 0.0055);
    const inner = own(WORD.inner, 0);
    for (const mat of ["side", "stripe", "greyLight", "greyDark"]) put(m, same, laid(skin.filter((t) => t.mat === mat), "side", mat, inner, 0.0075), s);
  });
  const mark = railjetMark(0, 3.275, 0.1);
  m.scope("small mark", () => {
    flat(m, "markRed", s, same, at(mark.red, 4.72), 0.004);
    flat(m, "markWhite", s, same, at(mark.pale, 4.72), 0.004);
  });
  m.scope("running number", () => flat(m, "markWhite", s, same, at(word(number, 0, 1.29, 0.1, 0.06, 0.022, 0.018), -4.4), 0.004));
  m.scope("sill data", () => {
    const rows: Poly[] = [];
    for (let i = 0; i < 4; i++) rows.push(rect(4.3, 4.62, 1.57 - i * 0.07, 1.59 - i * 0.07), rect(3.0, 3.7, 1.5 - i * 0.07, 1.515 - i * 0.07));
    flat(m, "outlinePale", s, same, rows, 0.004);
    flat(m, "markYellow", s, same, [rect(4.98, 5.06, 1.17, 1.24), disc(4.86, 1.205, 0.04, 0.04, 8)], 0.004);
  });
  // the black panes behind the cab windows, at both ends
  for (const e of [-1, 1])
    m.scope("window band", () => flat(m, "screenBlack", s, e > 0 ? same : back, [[[6.36, 3.41], [6.59, 3.0], [7.17, 2.862], [7.17, 3.41]], [[5.5, 3.41], [5.71, 3.05], [6.19, 2.99], [6.12, 3.41]]], 0.004));
}

/** A place on the roof's slope on side s: `t` 0 at the eaves, 1 at its upper edge, `off` metres off it. */
const onSlope = (x: number, t: number, s: number, off: number): Vec3 => {
  const a = SLOPE[0]!, b = SLOPE[1]!, l = Math.hypot(b[0] - a[0], a[1] - b[1]);
  return [x, a[0] + (b[0] - a[0]) * t + ((a[1] - b[1]) / l) * off, s * (a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / l) * off)];
};
/** The filter grilles in the slope: the pair over the door, the long one at the other end [X0, X1]. */
export const GRILLES: ReadonlyArray<Pt> = [[3.73, 4.87], [2.82, 3.58], [-6.11, -4.97]];

function roof(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const n: Vec3 = [0, 0.67, s * 0.74];
      const quad = (mat: string, x0: number, x1: number, t0: number, t1: number, off: number): void => {
        const a = onSlope(x0, t0, s, off), b = onSlope(x1, t0, s, off), c = onSlope(x1, t1, s, off), d = onSlope(x0, t1, s, off);
        m.facets(mat, [a, b, c, a, c, d], n);
      };
      m.scope("slope", () => {
        for (let i = 0; i + 1 < SLOPE.length; i++) {
          const a = SLOPE[i]!, b = SLOPE[i + 1]!, p = (x: number, q: Pt): Vec3 => [x, q[0], s * q[1]], X = HEAD_END;
          m.facets(i === 2 ? "roofTop" : "fairing", [p(-X, a), p(X, a), p(X, b), p(-X, a), p(X, b), p(-X, b)], [0, 1, s * 0.2]);
        }
      });
      m.scope("slope seams", () => {
        quad("fairSeam", -HEAD_END, HEAD_END, 0.012, 0.03, 0.003);
        for (const X of [5.02, 2.67, 0.35, -2.3, -4.82]) { const x = turn(s)(X); quad("fairSeam", x - 0.007, x + 0.007, 0.04, 0.98, 0.003); }
      });
      m.scope("grilles", () => {
        for (const g of GRILLES) {
          const a = turn(s)(g[0]), b = turn(s)(g[1]), x0 = Math.min(a, b), x1 = Math.max(a, b);
          quad("grilleRim", x0 - 0.03, x1 + 0.03, 0.12, 0.9, 0.003);
          quad("grille", x0, x1, 0.16, 0.86, 0.006);
          for (let i = 0; i < 6; i++) quad("grilleSlat", x0, x1, 0.2 + i * 0.11, 0.24 + i * 0.11, 0.009);
          const k = Math.round((x1 - x0) / 0.19);
          for (let i = 0; i <= k; i++) { const x = x0 + ((x1 - x0) * i) / k; quad("fairSeam", x - 0.012, x + 0.012, 0.055, 0.085, 0.003); }
        }
      });
    });
}

/** The pantographs: the base's middle |x|, its top, the arms; the hinge toward the middle, the knee over the cab. */
export const PANTO = { x: 5.65, base: 4.2, lower: 2.05, upper: 1.85 } as const;
/** The busbar's height over the insulators. */
const BUS = 4.4;

/** A post insulator from y0 to y1: the core with two sheds. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  m.prism("insulator", ngon(6, 0.045, 0, x, z), y0, y1);
  for (const f of [0.28, 0.66]) { const y = y0 + (y1 - y0) * f; m.loft("insulator", ngon(6, 0.085, 0, x, z), y, ngon(6, 0.055, 0, x, z), y + 0.05); m.cap("insulator", ngon(6, 0.085, 0, x, z), y, false); }
}

function roofGear(m: MeshBuilder): void {
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front" : "rear", () => {
        for (const x of [5.15, 6.12]) for (const z of [-0.45, 0.45]) post(m, e * x, z, ROOF - 0.01, PANTO.base);
        singleArm(m, { xc: e * PANTO.x, roofY: ROOF, baseY: PANTO.base, h: -e, raised: e < 0, lower: PANTO.lower, upper: PANTO.upper, armMat: "pantoRed", upperMat: "pantoArm", ownInsulators: true });
        // the lead down to the busbar
        m.rod("busRed", [e * 5.12, PANTO.base + 0.03, 0.2], [e * 4.75, BUS, 0], 0.016, 5);
      });
  });
  m.scope("busbar", () => {
    m.rod("busRed", [-4.75, BUS, 0], [4.75, BUS, 0], 0.02, 6);
    for (const x of [-4.4, -2.7, -1.2, 0.3, 1.4]) post(m, x, 0, ROOF - 0.01, BUS - 0.015);
  });
  m.scope("main switch", () => {
    // the breaker, the arrester and the voltage transformer behind the front pantograph: ribbed black columns
    for (const c of [[4.25, 0.42, 0.13, 4.5], [3.75, 0.1, 0.17, 4.42], [3.15, -0.32, 0.15, 4.5]] as ReadonlyArray<readonly [number, number, number, number]>) {
      const x = c[0]!, z = c[1]!, r = c[2]!, top = c[3]!;
      m.prism("insulator", ngon(8, r * 0.7, 0, x, z), ROOF - 0.01, top - 0.05);
      for (let k = 0; k < 3; k++) { const y = 4.1 + (k * (top - 4.18)) / 3; const q = ngon(8, r, 0, x, z); m.prism("insulator", q, y, y + 0.055); m.cap("insulator", q, y, false); }
      const lid = ngon(8, r * 0.75, 0, x, z);
      m.prism("roofMetal", lid, top - 0.05, top);
      m.cap("roofMetal", lid, top - 0.05, false);
      m.rod("busRed", [x, top - 0.03, z], [x - 0.12, BUS, 0], 0.014, 5);
    }
    block(m, "roofMetal", 3.55, 4.45, ROOF - 0.01, ROOF + 0.05, -0.55, -0.12);
  });
  m.scope("roof boxes", () => {
    block(m, "roofMetal", -4.0, -3.1, ROOF - 0.01, ROOF + 0.1, 0.35, 0.75);
    block(m, "roofMetal", -2.2, -1.7, ROOF - 0.01, ROOF + 0.07, -0.7, -0.35);
    block(m, "roofMetal", 1.9, 2.5, ROOF - 0.01, ROOF + 0.08, 0.35, 0.7);
    // the antennas on the cab roofs
    for (const e of [-1, 1]) m.prism("roofMetal", ngon(8, 0.055, 0, e * 7.35, 0.55), 4.02, 4.17);
  });
}

/**
 * A two-axle bogie (Penzing, Zurich): the wheels stand clear, their boxes on arms from the frame; between
 * them the frame's deep trough with chamfered ends, the bolster springs, the inclined dampers.
 */
function bogie(m: MeshBuilder, e: number): void {
  const xc = e * BOGIE.x, R = BOGIE.R, N = 20, ay = R * Math.cos(Math.PI / N);
  const P = (q: readonly Pt[]): Ring => q.map((p): [number, number] => [xc + e * p[0], p[1]]);
  const bx = (mat: string, u0: number, u1: number, y0: number, y1: number, z: [number, number]): void => block(m, mat, Math.min(xc + e * u0, xc + e * u1), Math.max(xc + e * u0, xc + e * u1), y0, y1, z[0], z[1]);
  m.bogie(() => {
    for (const u of [-BOGIE.half, BOGIE.half])
      m.scope("wheelset", () => {
        const x = xc + e * u, axle = ngon(8, 0.09, 0, x, ay);
        m.sweep("steel", "z", axle, -0.7, axle, 0.7, false);
        for (const s of [-1, 1]) {
          sweepZ(m, "tyre", ngon(N, R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
          sweepZ(m, "wheel", ngon(12, R * 0.84, 0, x, ay), side(s, 0.795, 0.815));
          sweepZ(m, "tyre", ngon(10, R * 0.5, 0, x, ay), side(s, 0.81, 0.835));
        }
      });
    for (const u of [-BOGIE.half, BOGIE.half]) {
      const x = xc + e * u, k = -Math.sign(u);
      for (const s of [-1, 1])
        m.scope("axle box", () => {
          sweepZ(m, "bogieLight", ngon(8, 0.17, Math.PI / 8, x, ay), side(s, 0.83, 1.08));
          sweepZ(m, "axleCap", ngon(8, 0.1, 0, x, ay), side(s, 1.075, 1.13));
          // the arm that guides it from the trough
          sweepZ(m, "bogieLight", P([[u + k * 0.12, ay - 0.08], [u + k * 0.66, ay - 0.05], [u + k * 0.66, ay + 0.08], [u + k * 0.12, ay + 0.1]]), side(s, 0.885, 1.0));
          sweepZ(m, "bogieLight", ngon(8, 0.085, 0, xc + e * (u + k * 0.62), ay + 0.015), side(s, 0.84, 1.1));
          for (const d of [-0.2, 0.2]) { const q = ngon(6, 0.085, 0, x + d, s * 0.96); m.prism("spring", q, ay + 0.05, 0.88, false); m.cap("spring", q, ay + 0.05, false); }
          m.rod("damper", [x - e * k * 0.02, 0.62, s * 1.13], [x + e * k * 0.02, 0.93, s * 1.13], 0.04, 5);
        });
    }
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        // the longitudinal beam: high over the wheels, deep between them
        const beamAt = side(s, 0.88, 1.05);
        for (const q of [
          [[-2.2, 0.84], [-1.15, 0.84], [-1.0, 0.95], [-2.2, 0.95]], [[1.15, 0.84], [2.2, 0.84], [2.2, 0.95], [1.0, 0.95]],
          [[-0.72, 0.47], [0.72, 0.47], [1.0, 0.95], [-1.0, 0.95]], [[-1.0, 0.95], [-1.15, 0.84], [-0.86, 0.62], [-0.8125, 0.62]], [[0.8125, 0.62], [0.86, 0.62], [1.15, 0.84], [1.0, 0.95]],
        ] as ReadonlyArray<readonly Pt[]>) sweepZ(m, "bogie", P(q), beamAt);
        // the outer trough under the bolster springs
        sweepZ(m, "bogieLight", P([[-0.8, 0.47], [0.82, 0.47], [0.97, 0.6], [0.97, 0.76], [-0.95, 0.76], [-0.95, 0.6]]), side(s, 1.05, 1.33));
        for (const u of [-0.5, 0.42]) m.prism("spring", ngon(8, 0.13, 0, xc + e * u, s * 1.2), 0.75, 1.08);
        // the column and the track brake's foot under it
        bx("bogie", -0.45, -0.12, 0.44, 1.06, side(s, 1.29, 1.39));
        sweepZ(m, "underframe", P([[-0.58, 0.47], [-0.5, 0.25], [-0.18, 0.25], [-0.1, 0.47]]), side(s, 0.7, 1.1));
        // the end beams' brackets
        for (const u of [-2.16, 2.16]) {
          bx("bogie", u - 0.06, u + 0.06, 0.55, 0.9, side(s, 0.72, 0.98));
        }
      }
      for (const u of [-2.16, 2.16]) bx("bogie", u - 0.05, u + 0.05, 0.72, 0.9, [-0.74, 0.74]);
      bx("bogie", -0.6, 0.6, 0.5, 0.85, [-0.9, 0.9]);
      for (const u of [-0.88, 0.88]) { const g = ngon(10, 0.27, 0, xc + e * u, ay + 0.02); m.sweep("bogie", "z", g, -0.6, g, 0.6); }
    });
    m.scope("dampers", () => {
      for (const s of [-1, 1]) {
        const z = s * 1.37, x = (u: number): number => xc + e * u;
        // the yaw damper lies from its bracket on the frame, on the cab's side, to the column
        m.rod("damper", [x(0.62), 0.86, z], [x(0.05), 0.82, z], 0.06, 8);
        m.rod("steel", [x(0.9), 0.89, z], [x(0.62), 0.86, z], 0.03, 6);
        m.rod("steel", [x(0.05), 0.82, z], [x(-0.15), 0.8, z], 0.035, 6);
        // the upright damper beside the column
        m.rod("damper", [x(-0.62), 0.52, z], [x(-0.62), 0.85, z], 0.05, 6);
        m.rod("steel", [x(-0.62), 0.85, z], [x(-0.62), 1.04, z], 0.028, 6);
        bx("bogie", -0.7, -0.54, 0.46, 0.53, side(s, 1.3, 1.43));
      }
    });
  });
}

function underframe(m: MeshBuilder): void {
  m.scope("floor", () => {
    const t: Vec3[] = [];
    const q = (a: Pt, b: Pt): void => { t.push([a[0], a[1], -W], [b[0], b[1], -W], [b[0], b[1], W], [a[0], a[1], -W], [b[0], b[1], W], [a[0], a[1], W]); };
    q([-HEM[0]![0], HEM[0]![1]], [HEM[0]![0], HEM[0]![1]]);
    for (const e of [-1, 1]) for (let i = 0; i + 1 < HEM.length; i++) q([e * HEM[i]![0], HEM[i]![1]], [e * HEM[i + 1]![0], HEM[i + 1]![1]]);
    m.facets("underframe", t, [0, -1, 0]);
  });
  m.scope("bogies", () => { for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e)); });
  m.scope("transformer", () => {
    block(m, "tank", -1.2, 1.3, 0.45, 0.93, -1.24, 1.24);
    block(m, "underframe", -1.35, 1.45, 0.92, SILL[0] + 0.01, -1.12, 1.12);
    for (const s of [-1, 1]) {
      sweepZ(m, "tank", [[-1.24, 0.86], [1.34, 0.86], [1.34, 0.94], [-1.24, 0.94]], side(s, 1.2, 1.33));
      for (let i = 0; i < 7; i++) { const x = -1.1 + i * 0.384; block(m, "tank", x, x + 0.045, 0.48, 0.87, ...side(s, 1.235, 1.32)); }
    }
    for (const x of [-1.9, 1.98]) block(m, "underframe", x - 0.5, x + 0.5, 0.62, SILL[0] + 0.01, -0.95, 0.95);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right gear" : "left gear", () => {
      const X = turn(s);
      const box = (mat: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(a), X(b)), Math.max(X(a), X(b)), y0, y1, ...side(s, z0, z1));
      const hung = SILL[0] + 0.005;
      // the ladder under the engine-room door
      m.scope("ladder", () => {
        for (const x of [2.17, 2.62]) box("sillEdge", x, x + 0.05, 0.52, hung, 1.33, 1.43);
        for (const y of [0.52, 0.78]) box("sillEdge", 2.22, 2.62, y, y + 0.035, 1.24, 1.44);
      });
      m.scope("apparatus", () => {
        box("bogieLight", 1.5, 1.98, 0.58, hung, 0.9, 1.38);
        box("bogieLight", -2.02, -1.5, 0.55, hung, 0.9, 1.4);
        box("bogie", -2.38, -2.1, 0.7, hung, 0.9, 1.34);
        for (const x of [2.85, -2.62]) m.rod("bogie", [X(x), 0.7, s * 1.2], [X(x), hung, s * 1.2], 0.09, 8);
      });
      m.scope("hangers", () => {
        for (const e of [-1, 1]) {
          // the yaw damper's bracket on the sill, the boxes over the wheels
          const q: Pt[] = [[5.78, 0.84], [5.92, 0.84], [6.02, hung], [5.66, hung]];
          sweepZ(m, "sillEdge", q.map((p): [number, number] => [e * p[0], p[1]]), side(s, 1.34, 1.42));
          block(m, "bogie", e > 0 ? 6.76 : -6.9, e > 0 ? 6.9 : -6.76, 0.8, hung, ...side(s, 1.16, 1.4));
          block(m, "bogie", e > 0 ? 3.0 : -3.14, e > 0 ? 3.14 : -3.0, 0.78, hung, ...side(s, 1.16, 1.4));
          block(m, "bogieLight", e > 0 ? 3.2 : -3.38, e > 0 ? 3.38 : -3.2, 0.9, hung, ...side(s, 1.2, 1.42));
          // the sand box behind the plough
          block(m, "bogie", e > 0 ? 7.42 : -7.72, e > 0 ? 7.72 : -7.42, 0.48, 0.9, ...side(s, 0.86, 1.3));
        }
      });
    });
}

/** Everything between the cab ends. */
export function taurusBody(m: MeshBuilder, p: SidePaint): void {
  m.scope("sides", () => sides(m, p));
  m.scope("roof", () => roof(m));
  m.scope("roof gear", () => roofGear(m));
  m.scope("running gear", () => underframe(m));
}
