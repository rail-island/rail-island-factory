// The two ends of the DR double-deck coach (drDoubleDeck.ts), each one painted
// surface (cabNose.ts through seriesCab.ts `drawCabFace`), and its Goerlitz bogie:
//
// - `drawDbmqCab`: the driving trailer's upright cab. Measured by one projective fit of
//   photo-dbmq-berlin-livery-calau-1997.jpg and photo-hp-industriegelande-ost-dbmq-2.jpg
//   together (0.7 px mean error, the published 2.78 m width as scale), checked head-on
//   on photo-19950310a-konigs-wusterhausen.jpg: two rounded windscreens 0.09 to 1.15 m
//   out, 2.23 to 3.09 m up; the dark red gable from 3.30 m at the corners to 3.69 m;
//   a centre lamp 3.40 m, tail lamps 1.77 m, head lamps 1.47 m up, 0.82 m out; the
//   orange beam 1.29 to 1.61 m; plate buffers 0.32 m high. Widths across are drawn
//   8 % wider, as the 3.0 m body is.
// - `drawEnd`: a coach's plain end with its rubber gangway.
//
// `lat` is metres from the centre line (the viewer's right positive, seen from ahead
// of the end), `d` metres back from the wall. See docs/models/german-coaches.md.

import { ngon, type Ring, type Vec3 } from "./meshCore.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import { drawCabFace, type FacePaint, type SeriesCabFace } from "./seriesCab.ts";
import { block, side } from "./vehicleParts.ts";
import { Coach, type Volume } from "./csdCoachParts.ts";
import { coil } from "./cd163.ts";

/** Heights of the paint: the floor over the bogies, the cream line, the split, the red band under the eave. */
export const PAINT = { floor: 1.0, line0: 1.17, line1: 1.26, split: 2.09, band0: 3.11, eave: 3.28, top: 4.6 };
/** The ends' joins to the body, back from the wall. */
export const CAB_JOIN = 0.38;
export const END_JOIN = 0.3;

const SIDES: Array<[number, number, string]> = [
  [PAINT.floor, PAINT.line0, "sole"], [PAINT.line0, PAINT.line1, "cream"], [PAINT.line1, PAINT.split, "darkRed"],
  [PAINT.split, PAINT.band0, "cream"], [PAINT.band0, PAINT.eave, "darkRed"],
];
const FRONT: Array<[number, number, string]> = [[PAINT.floor, 1.15, "sole"], [1.15, PAINT.split, "darkRed"], [PAINT.split, PAINT.band0, "cream"], [PAINT.band0, PAINT.eave, "darkRed"]];
const paint: FacePaint = { sides: SIDES, face: FRONT, roof: "roof", skirt: "underframe", S: PAINT.eave, A: PAINT.floor, number: "" };

/** The body's half width by height above its floor over the bogies, crown last. */
const halfOf = (v: Volume): Pt[] => {
  const right = v.section.filter((p) => p[0] >= -1e-9 && p[1] > PAINT.floor).map(([z, y]): Pt => [y, Math.max(0, z)]).sort((a, b) => a[0] - b[0]);
  return [[PAINT.floor, right[0]![1]], ...right];
};
/** Mirrors the right half of an outline (from the foot's centre up to the head's). */
const both = (right: Pt[]): Pt[] => [...right, ...[...right].reverse().filter((p) => p[0] > 1e-9).map(([l, y]): Pt => [-l, y])];
const box = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];
const tri = (p: Pt[]): Pt[] => p.slice(1, -1).flatMap((_, i): Pt[] => [p[0]!, p[i + 1]!, p[i + 2]!]);
const local = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

/** The gable: from the corners in a hollow slope to a broad crown over the centre lamp. */
const GABLE = both([[0, PAINT.band0], [1.5, PAINT.band0], [1.5, 3.285], [1.4, 3.3], [1.15, 3.37], [0.92, 3.445], [0.65, 3.55], [0.45, 3.615], [0.28, 3.663], [0.12, 3.687], [0, 3.692]]);

function cabFittings(m: MeshBuilder, n: CabNose): void {
  const strip = (mat: string, a: Pt, b: Pt, t: number, proud: number) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const q: Pt = [(-(b[1] - a[1]) / l) * t, ((b[0] - a[0]) / l) * t];
    n.decal(mat, tri([[a[0] + q[0], a[1] + q[1]], [b[0] + q[0], b[1] + q[1]], [b[0] - q[0], b[1] - q[1]], [a[0] - q[0], a[1] - q[1]]]), proud);
  };
  m.scope("lamps", () => {
    m.scope("centre lamp", () => n.lamp(0, 3.396, 0.115, "lampHead", "lampRim", 16));
    for (const [k, sg] of [-1, 1].entries())
      m.scope(`lamp ${k + 1}`, () => {
        m.scope("head", () => n.lamp(sg * 0.885, 1.467, 0.165, "lampHead", "lampRim", 18, 0.012));
        m.scope("tail", () => n.lamp(sg * 0.888, 1.774, 0.105, "lampRed", "lampRim", 14));
        // the small bracket for a tail disc beside it
        n.plate("shade", sg * 1.05, 1.76, local(0.06, 0.06), 0.03, 0.04);
      });
  });
  m.scope("rails", () => {
    n.plate("darkRed", 0, 3.262, local(1.8, 0.03), 0.06, 0.02);
    n.plate("shade", 0, 3.2, local(2.7, 0.04), 0.05, 0.055);
    n.plate("shade", 0, 2.112, local(1.82, 0.038), 0.06, 0.03);
    for (const l of [-0.7, 0.7]) for (const y of [3.262, 2.112]) n.plate("shade", l, y, local(0.03, 0.028), 0.05, 0.06);
  });
  m.scope("wipers", () => {
    for (const sg of [-1, 1]) {
      n.plate("rubber", sg * 0.57, 3.15, local(0.11, 0.07), 0.054, 0.06);
      strip("steel", [sg * 0.56, 3.14], [sg * 0.31, 2.76], 0.012, 0.05);
      strip("rubber", [sg * 0.375, 2.9], [sg * 0.2, 2.54], 0.014, 0.035);
    }
    n.plate("shade", 0, 3.14, local(0.09, 0.09), 0.06, 0.07);
    n.plate("shade", 0, 2.42, local(0.04, 0.09), 0.05, 0.06);
  });
  // the heated panes' wires show as light lines
  m.scope("heating wires", () => {
    for (const sg of [-1, 1]) for (const l of [0.35, 0.98]) strip("wire", [sg * l, 2.29], [sg * l, 3.03], 0.006, 0.008);
  });
  m.scope("hatch", () => {
    const [l0, l1, y0, y1] = [0.536, 0.945, 3.45, 3.925];
    for (const [a, b] of [[[l0, y0], [l1, y0]], [[l0, y1], [l1, y1]], [[l0, y0], [l0, y1]], [[l1, y0], [l1, y1]]] as Array<[Pt, Pt]>) strip("shade", a, b, 0.008, 0.006);
  });
  // the recess over the drawgear, in its own shadow
  m.scope("beam recess", () => n.decal("orangeShade", tri([[-0.6, 1.29], [0.6, 1.29], [0.645, 1.39], [-0.645, 1.39]]), 0.004));
  m.scope("warning signs", () => { for (const sg of [-1, 1]) n.decal("warning", [[sg * 1.36 - 0.045, 2.7], [sg * 1.36 + 0.045, 2.7], [sg * 1.36, 2.78]], 0.006); });
}

const CAB_FACE: SeriesCabFace = {
  dJoin: CAB_JOIN, dSide: 0.36,
  profile: [[1.0, 0], [4.32, 0], [4.42, 0.015], [4.5, 0.05], [4.555, 0.11], [4.588, 0.21], [4.6, CAB_JOIN]],
  corner: [[1.0, 0.13], [3.28, 0.13], [3.7, 0.17], [4.2, 0.2], [4.6, 0.15]],
  cornerDepth: [[1.0, 0.16], [3.28, 0.16], [3.7, 0.26], [4.2, 0.32], [4.6, 0.3]],
  cols: [2, 4, 1, 1], tolerance: 0.02,
  rows: [1.0, 1.15, 2.09, 3.11, 3.28, 3.5, 3.7, 3.88, 4.05, 4.16, 4.28, 4.38, 4.46, 4.53, 4.58, 4.6],
  roofFrom: PAINT.eave,
  masks: [
    { lat: [0.1, 1.237], y: [2.232, 3.088], r: 0.13, mat: "rubber" },
    { lat: [-1.237, -0.1], y: [2.232, 3.088], r: 0.13, mat: "rubber" },
  ],
  panes: [{ lat: [0.145, 1.192], y: [2.277, 3.043], r: 0.09 }, { lat: [-1.192, -0.145], y: [2.277, 3.043], r: 0.09 }],
  fields: [
    { mat: "darkRed", pts: GABLE },
    { mat: "sole", pts: box(-1.06, 1.06, 0.95, 1.285) },
    { mat: "orange", pts: box(-0.83, 0.83, 1.285, 1.613) },
  ],
  fittings: cabFittings,
};

/** A hose hanging from the end: rods through `pts` (metres ahead of the wall, y, z). */
function hose(m: MeshBuilder, mat: string, wall: number, e: number, pts: Vec3[], r: number): void {
  const q = pts.map(([d, y, z]): Vec3 => [wall + e * d, y, z]);
  for (let i = 0; i + 1 < q.length; i++) m.rod(mat, q[i]!, q[i + 1]!, r, 5);
}

/** The hook and the screw coupling hanging on it, a brake and a main pipe hose on each side. */
function drawgear(m: MeshBuilder, wall: number, e: number): void {
  const at = (mat: string, p: number, q: number, y0: number, y1: number, z0: number, z1: number) => {
    const [a, b] = [wall + e * p, wall + e * q].sort((g, h) => g - h) as [number, number];
    block(m, mat, a, b, y0, y1, z0, z1);
  };
  at("underframe", -0.02, 0.05, 0.86, 1.14, -0.2, 0.2);
  at("bogie", 0.05, 0.17, 0.96, 1.08, -0.055, 0.055);
  for (const z of [-0.075, 0.075]) at("bogie", 0.1, 0.155, 0.72, 1.05, z - 0.02, z + 0.02);
  at("steel", 0.09, 0.165, 0.66, 0.74, -0.11, 0.11);
  m.rod("steel", [wall + e * 0.125, 0.7, 0], [wall + e * 0.115, 0.46, 0], 0.035, 6);
  at("bogie", 0.075, 0.155, 0.4, 0.48, -0.09, 0.09);
  for (const s of [-1, 1])
    for (const [z, foot] of [[0.3, 0.5], [0.43, 0.44]] as const) {
      at("steel", 0.0, 0.08, 0.92, 0.99, s * z - 0.025, s * z + 0.025);
      hose(m, "rubber", wall, e, [[0.05, 0.94, s * z], [0.13, 0.8, s * z], [0.13, foot + 0.1, s * (z - 0.02)], [0.05, foot, s * (z - 0.08)]], 0.026);
    }
}

/** The driving trailer's cab on end `e`, its wall at source x `wall`, the buffer heads at `head`. */
export function drawDbmqCab(c: Coach, v: Volume, e: number, wall: number, head: number): void {
  const m = c.m;
  const w = c.X(wall), xh = c.X(head);
  m.scope("cab", () => drawCabFace(m, CAB_FACE, e, e * w, halfOf(v), paint));
  const at = (mat: string, p: number, q: number, y0: number, y1: number, z0: number, z1: number) => {
    const [a, b] = [w + e * p, w + e * q].sort((g, h) => g - h) as [number, number];
    block(m, mat, a, b, y0, y1, z0, z1);
  };
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      const x = w - e * 0.14;
      m.rod("darkRed", [x, 1.44, s * 1.532], [x, 2.47, s * 1.532], 0.016, 6);
      for (const y of [1.46, 2.45]) m.rod("darkRed", [x, y, s * 1.47], [x, y, s * 1.54], 0.014, 5);
    }
  });
  m.scope("sockets", () => {
    // the control cable's box on the viewer's right, the round heating socket on the left (source z)
    const k = -e;
    at("shade", -0.03, 0.09, 1.4, 1.6, ...side(k, 1.2, 1.3));
    hose(m, "rubber", w, e, [[0.05, 1.42, k * 1.25], [0.07, 1.0, k * 1.24], [0.06, 0.62, k * 1.16], [0.0, 0.5, k * 1.05]], 0.026);
    const drum = ngon(10, 0.095, 0, -k * 1.17, 1.36);
    m.sweep("shade", "x", drum, w - e * 0.03, drum, w + e * 0.14);
    at("steel", 0.02, 0.1, 1.2, 1.28, ...side(-k, 1.12, 1.22));
    hose(m, "rubber", w, e, [[0.06, 1.22, -k * 1.17], [0.09, 0.85, -k * 1.2], [0.09, 0.55, -k * 1.12], [0.05, 0.48, -k * 0.98], [0.02, 0.66, -k * 0.86]], 0.028);
  });
  m.scope("headstock", () => {
    at("underframe", -0.5, -0.02, 0.62, 0.998, -1.36, 1.36);
    at("underframe", -0.02, 0.012, 0.84, 1.24, -1.0, 1.0);
  });
  m.scope("buffers", () => {
    for (const [i, z] of [-0.875, 0.875].entries())
      m.scope(`buffer ${i + 1}`, () => {
        const s = Math.sign(z);
        // plate heads: upright outside, cut away toward the hook below
        const plate: Ring = [[s * 1.115, 0.87], [s * 1.13, 0.9], [s * 1.13, 1.2], [s * 1.1, 1.215], [s * 0.62, 1.215], [s * 0.45, 0.91], [s * 0.48, 0.87]];
        m.sweep("buffer", "x", plate, xh, plate, xh - e * 0.035);
        const plunger = ngon(10, 0.1, 0, s * 0.875, 1.04), stock = ngon(12, 0.15, 0, s * 0.875, 1.04);
        m.sweep("bogie", "x", plunger, xh - e * 0.035, plunger, xh - e * 0.14);
        m.sweep("underframe", "x", stock, xh - e * 0.14, stock, w);
      });
  });
  m.scope("coupling", () => drawgear(m, w + e * 0.012, e));
}

const END_FACE: SeriesCabFace = {
  dJoin: END_JOIN, dSide: 0.27,
  profile: [[1.0, 0], [4.4, 0], [4.5, 0.03], [4.56, 0.1], [4.59, 0.18], [4.6, END_JOIN]],
  corner: [[1.0, 0.1], [3.28, 0.1], [4.2, 0.14], [4.6, 0.12]],
  cols: [2, 3, 1, 1], tolerance: 0.02,
  rows: [1.0, 1.15, 2.09, 3.11, 3.28, 3.6, 3.88, 4.05, 4.16, 4.28, 4.38, 4.46, 4.53, 4.58, 4.6],
  roofFrom: PAINT.eave, panes: [],
};

/** A coach's plain end `e`: the wall at source x `wall`, the buffer heads at `head`. `whole`: the body run on to its walls. */
export function drawEnd(c: Coach, v: Volume, whole: Volume, e: number, wall: number, head: number): void {
  const m = c.m;
  const w = c.X(wall);
  m.scope("end wall", () => drawCabFace(m, END_FACE, e, e * w, halfOf(v), paint));
  const at = (mat: string, p: number, q: number, y0: number, y1: number, z0: number, z1: number) => {
    const [a, b] = [w + e * p, w + e * q].sort((g, h) => g - h) as [number, number];
    block(m, mat, a, b, y0, y1, z0, z1);
  };
  m.scope("gangway", () => {
    // rubber rollers round the doorway on their black plates
    const x = w + e * 0.07;
    for (const s of [-1, 1]) {
      at("rubber", -0.02, 0.04, 1.36, 3.2, ...side(s, 0.56, 0.78));
      const roll = ngon(12, 0.1, 0, x, s * 0.69);
      m.prism("rubber", roll, 1.32, 3.1);
      m.cap("rubber", roll, 1.32, false);
    }
    const top = ngon(12, 0.1, 0, x, 3.19);
    m.sweep("rubber", "z", top, -0.79, top, 0.79);
    at("rubber", -0.02, 0.04, 3.1, 3.27, -0.559, 0.559);
  });
  m.scope("end door", () => {
    c.door(whole, e, { x0: -0.55, y0: 1.3, x1: 0.55, y1: 3.09 }, "darkRed", { end: true });
    at("seam", 0.0, 0.0125, 1.34, 3.05, -0.012, 0.012);
    for (const [k, z] of [e * 0.27, e * -0.27].entries())
      m.scope(`window ${k + 1}`, () => c.window(whole, e, { x0: z - 0.15, y0: 1.95, x1: z + 0.15, y1: 2.85 }, { end: true, fw: 0.035, frame: "rubber" }));
    m.scope("bridge plate", () => at("underframe", 0.02, 0.09, 1.2, 1.62, -0.5, 0.5));
  });
  m.scope("tail lamps", () => {
    for (const [k, z] of [-1, 1].entries())
      m.scope(`lamp ${k + 1}`, () => {
        const rim = ngon(14, 0.12, 0, z * 1.12, 1.68), lens = ngon(14, 0.085, 0, z * 1.12, 1.68);
        m.sweep("lampRim", "x", rim, w - e * 0.03, rim, w + e * 0.03);
        m.sweep("lampRed", "x", lens, w + e * 0.03, lens, w + e * 0.045);
      });
  });
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      m.rod("darkRed", [w + e * 0.06, 1.35, s * 0.95], [w + e * 0.06, 2.4, s * 0.95], 0.015, 6);
      for (const y of [1.37, 2.38]) m.rod("darkRed", [w - e * 0.02, y, s * 0.95], [w + e * 0.06, y, s * 0.95], 0.013, 5);
    }
  });
  m.scope("headstock", () => at("underframe", -0.5, 0.012, 0.64, 1.14, -1.3, 1.3));
  m.scope("buffers", () => c.buffers(e, head, wall));
  m.scope("coupling", () => drawgear(m, w + e * 0.012, e));
}

/**
 * The Goerlitz bogie as the 1974 coaches carry it (photo-hp-industriegelande-ost-dbmq-2.jpg,
 * photo-dbmq-leipzig-1993.jpg at 192 px/m): a long straight side frame high over the axles,
 * each axle box between two coil springs under it, the bolster's springs on their plank and
 * two dampers amidships, brackets hanging at both ends.
 */
export function goerlitzBogie(c: Coach, xc: number): void {
  const m = c.m;
  const x = c.X(xc);
  const r = 0.45;
  const ay = r * Math.cos(Math.PI / 24);
  m.bogie(() => {
    for (const d of [-1.25, 1.25]) m.scope("wheelset", () => c.wheelset(x + d, r));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const plate = (mat: string, pts: Pt[], a: number, b: number) => {
          const q = pts.map(([u, y]): Pt => [x + u, y]);
          const [p0, p1] = side(s, a, b);
          m.sweep(mat, "z", q, p0, q, p1);
        };
        plate("bogie", [[-2.2, 0.62], [-1.75, 0.55], [1.75, 0.55], [2.2, 0.62], [2.2, 0.72], [1.55, 0.8], [-1.55, 0.8], [-2.2, 0.72]], 0.92, 1.08);
        // the flanges along the frame's head and foot
        block(m, "bogieLight", x - 1.55, x + 1.55, 0.801, 0.83, ...side(s, 0.89, 1.11));
        block(m, "bogieLight", x - 1.74, x + 1.74, 0.525, 0.549, ...side(s, 0.9, 1.11));
        for (const e of [-1, 1]) {
          const u = (a: number) => x + e * a;
          // the axle box, its cover, the arms its springs stand on
          const housing = ngon(12, 0.18, 0, u(1.25), ay);
          m.sweep("bogieLight", "z", housing, s * 0.86, housing, s * 1.14);
          const cover = ngon(8, 0.105, 0, u(1.25), ay);
          m.sweep("bogie", "z", cover, s * 1.14, cover, s * 1.19);
          block(m, "bogieLight", u(1.25) - 0.46, u(1.25) + 0.46, 0.27, 0.34, ...side(s, 0.92, 1.1));
          for (const d of [-0.31, 0.31])
            coil(m, "spring", u(1.25) + d, s * 1.01, 0.341, 0.53, 0.11, 2, 6);
          // the end bracket and its brake hanger
          plate("bogie", [[e * 1.98, 0.62], [e * 2.14, 0.62], [e * 2.1, 0.2], [e * 2.0, 0.2]], 0.94, 1.06);
          m.rod("bogieLight", [u(2.04), 0.24, s * 1.0], [u(1.72), 0.3, s * 1.0], 0.03, 5);
          // the damper beside the bolster spring, the brake cylinder over the frame's end
          m.rod("bogieLight", [u(0.4), 0.3, s * 1.17], [u(0.4), 0.58, s * 1.17], 0.05, 6);
          m.rod("steel", [u(0.4), 0.58, s * 1.17], [u(0.4), 0.76, s * 1.17], 0.026, 5);
          block(m, "bogieLight", u(0.4) - 0.05, u(0.4) + 0.05, 0.74, 0.8, ...side(s, 1.07, 1.21));
          block(m, "bogieLight", u(0.4) - 0.05, u(0.4) + 0.05, 0.26, 0.32, ...side(s, 1.0, 1.21));
          m.rod("bogieLight", [u(1.4), 0.9, s * 1.0], [u(1.75), 0.88, s * 1.0], 0.07, 8);
        }
        // the spring plank, the bolster's nest of coils between the dampers
        block(m, "bogie", x - 0.62, x + 0.62, 0.2, 0.27, ...side(s, 0.86, 1.12));
        coil(m, "spring", x, s * 1.02, 0.271, 0.53, 0.175, 2, 8);
        // a cable loop over the outer axle boxes
        const loop: Array<[number, number]> = [[-1.75, 0.86], [-1.62, 0.62], [-1.42, 0.52], [-1.25, 0.66]];
        for (let i = 0; i < 3; i++) m.rod("rubber", [x + loop[i]![0], loop[i]![1], s * 1.16], [x + loop[i + 1]![0], loop[i + 1]![1], s * 1.16], 0.015, 4);
      }
      // the transoms and the bolster up to the body
      block(m, "bogie", x - 0.3, x + 0.3, 0.42, 0.76, -0.915, 0.915);
      block(m, "bogie", x - 0.24, x + 0.24, 0.76, 0.985, -1.0, 1.0);
      for (const e of [-1, 1]) block(m, "bogie", x + e * 2.05 - 0.05, x + e * 2.05 + 0.05, 0.6, 0.7, -0.915, 0.915);
    });
  });
}
