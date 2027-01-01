// The China Railways SY's tender (cnSy.ts), SY 1702's own, photographed from both rear corners
// (assets/cr-sy/SOURCES.md): the side tanks whose top slopes down behind the tall coal box and
// rolls over at the rear, the narrower water tank rising between them, the white railings that
// follow the tanks' edge, the reversing lamp on its open frame, red sole bars and deep red beam.
//
// Lengths are metres from the tender's front head, where the engine's drawbar ends, y up from the
// rail top, z across; 8.54 m long, which makes the published 21.643 m over both.

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { OUT, SY_PALETTE, annulus, beamRail, disc, emblem, headlamp, onSide, pipe, sideField, sidePlate, syCoupler, turned } from "./cnSyParts.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";

export const T_END = 8.54;
const T_AXLES = [1.07, 2.82, 5.1, 6.85];
const HALF = OUT;
/** The side tank's top edge (x, y): level to 5 m, down to 2.4 m, rolled over the rear. */
const EDGE: readonly Pt[] = [[0.75, 2.76], [5.0, 2.76], [7.42, 2.42], [7.6, 2.34], [7.7, 2.2], [7.74, 2.02]];
const FOOT = 1.24;
/** The water tank between the sheets, higher and narrower; the coal space and the tall box on it. */
const WELL = { x0: 5.0, x1: 7.86, top: 2.78, half: 1.1 };
const LOW = { x0: 0.24, x1: 3.0, top: 3.84, half: 0.97 };
const BOX = { x0: 3.0, x1: 4.44, top: 4.0, half: 0.97 };
const BEAM_X = 7.94;
/** The running rail over the tanks' edge and its posts. */
const RAIL: readonly Pt[] = [[0.77, 3.47], [5.0, 3.47], [7.4, 3.17]];
const POSTS = [0.77, 1.75, 2.75, 3.74, 4.74, 5.7, 6.62, 7.48];

const at = (line: readonly Pt[], x: number): number => {
  for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i]!, line[i + 1]!]; if (x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); }
  return line[line.length - 1]![1];
};

function body(t: Steam): void {
  const m = t.m;
  m.scope("side tanks", () => {
    const sec = (y: number): Pt[] => mirrored([[HALF, FOOT], [HALF, y - 0.02], [HALF - 0.02, y]]);
    for (let i = 0; i + 1 < EDGE.length; i++) m.sweep("paint", "x", sec(EDGE[i]![1]), t.X(EDGE[i]![0]), sec(EDGE[i + 1]![1]), t.X(EDGE[i + 1]![0]), false);
    t.section("paint", EDGE[0]![0] - 0.02, EDGE[0]![0] + 0.001, sec(EDGE[0]![1]));
    t.section("paint", EDGE[5]![0] - 0.001, EDGE[5]![0] + 0.02, sec(EDGE[5]![1]));
    for (const s of [-1, 1]) {
      // the sheets' joints, the foot's angle, the hatch low at the front
      for (const x of [2.5, 5.0]) sideField(t, "seam", s, [[x, FOOT + 0.05], [x + 0.014, FOOT + 0.05], [x + 0.014, 2.7], [x, 2.7]], HALF + 0.004);
      t.sideBox("seam", s, 0.74, 7.75, FOOT + 0.004, FOOT + 0.03, HALF - 0.01, HALF + 0.02);
      t.sideFrame("seam", s, 0.85, 1.22, 1.32, 1.72, HALF - 0.01, HALF + 0.006);
    }
  });
  m.scope("water tank", () => {
    t.section("paint", WELL.x0, WELL.x1, mirrored([[WELL.half, FOOT - 0.01], [WELL.half, WELL.top - 0.03], [WELL.half - 0.03, WELL.top]]));
    t.cylY("fitting", 5.9, 0, WELL.top - 0.01, WELL.top + 0.1, 0.27, 12);
    t.cylY("seam", 5.9, 0, WELL.top + 0.1, WELL.top + 0.13, 0.22, 12);
  });
  m.scope("coal space", () => {
    for (const s of [-1, 1]) {
      t.sideBox("paint", s, LOW.x0, LOW.x1, 2.74, LOW.top, LOW.half - 0.05, LOW.half);
      for (const x of [0.5, 1.15, 1.8, 2.45, 2.93]) t.sideBox("seam", s, x, x + 0.03, 2.77, LOW.top - 0.02, LOW.half - 0.01, LOW.half + 0.035);
      t.sideBox("seam", s, LOW.x0 + 0.012, LOW.x1 - 0.015, LOW.top - 0.04, LOW.top + 0.012, LOW.half - 0.06, LOW.half + 0.03);
    }
    t.box("paint", LOW.x0, LOW.x0 + 0.05, 2.9, 3.7, -LOW.half + 0.05, LOW.half - 0.05);
    const w = LOW.half - 0.052;
    const st: ReadonlyArray<readonly [number, number, number]> = [[0.3, 3.5, 0.06], [0.9, 3.64, 0.22], [1.6, 3.7, 0.34], [2.3, 3.72, 0.3], [2.98, 3.7, 0.16]];
    const ring = (i: number): Pt[] => { const [, y, h] = st[i]!; const j = i % 2 ? 0.1 : -0.06; return [[-w, 2.9], [w, 2.9], [w, y], [w * 0.5, y + h * (0.8 + j)], [j, y + h], [-w * 0.55, y + h * (0.8 - j)], [-w, y]]; };
    for (let i = 0; i + 1 < st.length; i++) m.sweep("coal", "x", ring(i), t.X(st[i]![0]), ring(i + 1), t.X(st[i + 1]![0]), i === 0 || i + 2 === st.length);
  });
  m.scope("coal box", () => {
    t.section("paint", BOX.x0, BOX.x1, mirrored([[BOX.half, 2.74], [BOX.half, BOX.top - 0.05], [0.5, BOX.top + 0.04]]));
    t.box("seam", BOX.x1 - 0.02, BOX.x1 + 0.03, BOX.top - 0.075, BOX.top - 0.045, -BOX.half - 0.02, BOX.half + 0.02);
    for (const s of [-1, 1]) {
      t.sideBox("seam", s, BOX.x0 - 0.01, BOX.x1 + 0.02, BOX.top - 0.08, BOX.top - 0.04, BOX.half - 0.01, BOX.half + 0.033);
      // the doors in its back with their rounded panels, hinges and handles; the panel on its side
      t.box("fitting", BOX.x1 - 0.01, BOX.x1 + 0.025, 2.84, 3.86, Math.min(s * 0.03, s * 0.88), Math.max(s * 0.03, s * 0.88));
      t.box("seam", BOX.x1 + 0.02, BOX.x1 + 0.04, 3.4, 3.74, Math.min(s * 0.34, s * 0.78), Math.max(s * 0.34, s * 0.78));
      for (const y of [3.0, 3.68]) t.box("seam", BOX.x1 + 0.02, BOX.x1 + 0.05, y, y + 0.06, Math.min(s * 0.82, s * 0.94), Math.max(s * 0.82, s * 0.94));
      t.box("seam", BOX.x1 + 0.02, BOX.x1 + 0.07, 3.22, 3.28, Math.min(s * 0.06, s * 0.24), Math.max(s * 0.06, s * 0.24));
      t.sideBox("fitting", s, 3.2, 4.2, 2.9, 3.8, BOX.half - 0.01, BOX.half + 0.014);
    }
  });
  m.scope("tender railings", () => {
    for (const s of [-1, 1]) {
      const z = s * 1.43;
      for (const x of POSTS.slice(0, 7)) m.rod("white", [t.X(x), at(EDGE, x) - 0.02, z], [t.X(x), at(RAIL, x), z], 0.022, 5, false);
      pipe(t, "white", [[0.77, 3.47, z], [5.0, 3.47, z], [7.38, 3.175, z], [7.46, 3.14, z], [7.48, 3.06, z], [7.48, at(EDGE, 7.48) - 0.02, z]], 0.024, 5);
      // the short rail round the water tank's rear corner
      pipe(t, "white", [[7.0, WELL.top - 0.01, s * 1.04], [7.0, 2.98, s * 1.04], [7.68, 2.98, s * 1.04], [7.78, 2.94, s * 1.04], [7.8, WELL.top - 0.01, s * 1.04]], 0.018, 4);
    }
  });
  m.scope("lamp frame", () => {
    // four posts with their cross bars and braces, the lamp on the top plate
    for (const x of [7.36, 7.72]) for (const z of [-0.24, 0.24]) t.box("fitting", x - 0.022, x + 0.022, WELL.top - 0.02, 3.42, z - 0.022, z + 0.022);
    t.box("fitting", 7.3, 7.78, 3.415, 3.45, -0.28, 0.28);
    for (const x of [7.36, 7.72]) t.box("fitting", x - 0.02, x + 0.02, 2.86, 2.9, -0.52, 0.52);
    for (const z of [-0.5, 0.5]) t.box("fitting", 7.0, 7.74, 2.82, 2.865, z - 0.02, z + 0.02);
    for (const s of [-1, 1]) m.rod("fitting", [t.X(7.72), 2.9, s * 0.48], [t.X(7.72), 3.3, s * 0.25], 0.018, 4);
  });
  headlamp(t, -1, 7.84, 3.66, 0.2, 0.52);
  m.scope("front bulkhead", () => {
    // the gangway behind the cab: the plate, its opening, the fall plate, the drawbar
    t.box("black", 0.68, 0.74, 1.3, 2.74, -1.3, 1.3);
    t.box("dark", 0.66, 0.682, 1.72, 2.7, -0.5, 0.5);
    t.box("black", 0.02, 0.69, 1.64, 1.69, -1.2, 1.2);
    t.box("frame", 0.3, 0.885, 0.99, 1.3, -0.95, 0.95);
    t.box("frame", 0.008, 0.91, 0.82, 0.98, -0.14, 0.14);
    for (const s of [-1, 1]) t.sideBox("black", s, 0.26, 0.7, 2.6, 2.74, 0.86, 0.96);
  });
}

function marks(t: Steam): void {
  const m = t.m;
  m.scope("tender lettering", () => {
    for (const s of [-1, 1]) {
      const z = HALF + 0.004;
      onSide(t, "white", s, 3.95, 2.02, z, emblem(0.32));
      // the two small lines giving its water and coal, too small to read: a row of short strokes each
      for (const [y, n] of [[1.5, 9], [1.4, 8]] as const) for (let k = 0; k < n; k++) {
        const x = 1.48 + k * 0.058;
        sideField(t, "white", s, [[x, y], [x + 0.036, y], [x + 0.036, y + 0.055], [x, y + 0.055]], z);
      }
    }
  });
  m.scope("rear fittings", () => {
    const x = WELL.x1;
    // the gauge pipe up one corner, the ladder at the other, hand holds on the side tanks' backs
    pipe(t, "pipe", [[x + 0.05, 1.5, -0.98], [x + 0.05, 2.6, -0.98], [x - 0.02, 2.82, -0.94], [x - 0.3, 2.82, -0.5]], 0.028, 5);
    for (const z of [0.62, 0.98]) pipe(t, "fitting", [[x + 0.07, 1.34, z], [x + 0.07, 2.8, z], [x - 0.1, 2.9, z], [x - 0.1, WELL.top - 0.01, z]], 0.018, 4);
    for (let k = 0; k < 5; k++) t.box("fitting", x + 0.055, x + 0.085, 1.5 + k * 0.28, 1.525 + k * 0.28, 0.62, 0.98);
    for (const s of [-1, 1]) {
      pipe(t, "fitting", [[7.75, 1.98, s * 1.36], [7.82, 1.95, s * 1.36], [7.82, 1.42, s * 1.36], [7.75, 1.38, s * 1.36]], 0.018, 4);
      t.box("seam", x - 0.01, x + 0.04, 1.3, 1.4, Math.min(s * 0.3, s * 0.38), Math.max(s * 0.3, s * 0.38));
    }
  });
}

function frame(t: Steam): void {
  const m = t.m;
  m.scope("sole bars", () => {
    for (const s of [-1, 1]) {
      t.sideBox("red", s, 0.42, BEAM_X - 0.145, 0.94, FOOT - 0.004, 1.352, 1.434);
      for (const y of [0.932, 1.2]) t.sideBox("red", s, 0.42, BEAM_X - 0.145, y, y + 0.028, 1.425, 1.49);
      for (const x of [2.3, 4.0, 5.7]) t.sideBox("beam", s, x, x + 0.03, 0.95, 1.21, 1.43, 1.47);
      // the grease pipe's fittings at its front
      t.sideBox("red", s, 1.0, 1.14, 1.02, 1.12, 1.43, 1.5);
    }
  });
  m.scope("underframe", () => {
    t.box("black", 0.9, BEAM_X - 0.145, 1.03, FOOT - 0.006, -1.35, 1.35);
    t.box("frame", 0.92, BEAM_X - 0.16, 0.84, 1.032, -0.32, 0.32);
    t.box("black", 3.6, 4.3, 0.42, 1.02, -0.72, 0.72);
    for (const s of [-1, 1]) turned(t, "fitting", [[3.5, 0.08], [3.56, 0.15], [4.34, 0.15], [4.4, 0.08]], s * 0.98, 0.84, 10);
    pipe(t, "black", [[0.72, 0.9, 1.16], [0.5, 0.7, 1.12], [0.2, 0.62, 1.0], [0.02, 0.68, 0.92]], 0.035, 5);
  });
  m.scope("rear beam", () => {
    const x = BEAM_X;
    t.box("beam", x - 0.14, x, 0.78, 1.24, -1.44, 1.44);
    for (const s of [-1, 1]) {
      sidePlate(t, "beam", s, [[x - 0.52, 1.232], [x - 0.13, 1.232], [x - 0.13, 0.8], [x - 0.2, 0.8]], 1.4, 1.446);
      // the marker, the steps' arms
      annulus(t, "red", x + 0.014, s * 1.12, 1.06, 0.1, 0.075, 12, -1);
      disc(t, "marker", x + 0.012, s * 1.12, 1.06, 0.077, 12, -1);
      t.sideBox("red", s, x - 0.02, x + 0.03, 0.3, 1.1, 0.9, 1.0);
      for (const y of [0.9, 1.0]) t.box("red", x + 0.028, x + 0.045, y - 0.02, y + 0.02, s * 0.95 - 0.02, s * 0.95 + 0.02);
    }
    // the broad step board across the rear
    t.box("black", x - 0.08, x + 0.2, 0.25, 0.3, -1.26, 1.26);
    t.box("black", x - 0.075, x - 0.045, 0.295, 0.42, -1.1, 1.1);
    beamRail(t, -1, x, 1.24, 1.22, 0.1);
    syCoupler(t, -1, T_END, x);
  });
}

/** A bogie: the cast side frame bowed between the axles, its spring nest, the boxes with their red lids, the red tie. */
function tenderTruck(t: Steam, b: { x0: number; x1: number }): void {
  const [a, c] = T_AXLES.filter((x) => x > b.x0 && x < b.x1) as [number, number];
  const mid = (a + c) / 2;
  t.box("frame", a - 0.5, c + 0.5, 0.58, 0.8, -0.56, 0.56);
  t.box("black", mid - 0.2, mid + 0.2, 0.42, 0.86, -1.1, 1.1);
  for (const s of [-1, 1]) {
    for (const [x, e] of [[a, 1], [c, -1]] as const) {
      // the arms from over the box down to the spring's seat, and the one over them
      const P = (mt: string, o: readonly Pt[], z0: number, z1: number): void => sidePlate(t, mt, s, o.map(([k, y]): Pt => [x + e * k, y]), z0, z1);
      P("fitting", [[-0.18, 0.62], [0.18, 0.62], [0.18, 0.76], [-0.14, 0.76]], 0.92, 1.1);
      P("fitting", [[0.16, 0.64], [0.62, 0.8], [0.62, 0.9], [0.16, 0.76]], 0.94, 1.08);
      P("fitting", [[0.14, 0.3], [0.6, 0.18], [0.6, 0.27], [0.14, 0.44]], 0.94, 1.08);
      P("fitting", [[0.58, 0.2], [0.66, 0.2], [0.66, 0.86], [0.58, 0.86]], 0.95, 1.07);
      t.sideBox("fitting", s, x - 0.15, x + 0.15, 0.26, 0.63, 0.9, 1.1);
      t.sideBox("red", s, x - 0.08, x + 0.08, 0.29, 0.55, 1.1, 1.135);
      t.cylZ("seam", x, 0.66, Math.min(s * 1.1, s * 1.125), Math.max(s * 1.1, s * 1.125), 0.035, 6);
      // the shoe beside the wheel
      P("black", [[-0.5, 0.24], [-0.44, 0.24], [-0.43, 0.62], [-0.5, 0.62]], 0.7, 0.8);
    }
    t.sideBox("fitting", s, a + 0.55, c - 0.55, 0.82, 0.91, 0.92, 1.12);
    t.sideBox("fitting", s, a + 0.55, c - 0.55, 0.18, 0.26, 0.92, 1.1);
    t.sideBox("red", s, mid - 0.24, mid + 0.24, 0.46, 0.52, 1.13, 1.165);
    for (const dx of [-0.1, 0.1]) {
      const ring = (r: number) => ngon(8, r, 0, t.X(mid + dx), s * 1.02);
      for (let k = 0; k < 4; k++) {
        const y = 0.26 + k * 0.14;
        t.m.loft("seam", ring(0.085), y, ring(0.1), y + 0.06, false);
        t.m.loft("dark", ring(0.1), y + 0.06, ring(0.085), y + 0.14, false);
      }
    }
  }
}

export function tenderSpec(): LocoSpec {
  return {
    title: "CR SY tender",
    palette: SY_PALETTE,
    heads: [0, T_END],
    beams: { front: false, rear: false },
    bogies: [{ x0: T_AXLES[0]! - 0.65, x1: T_AXLES[1]! + 0.65, y: 0.52 }, { x0: T_AXLES[2]! - 0.65, x1: T_AXLES[3]! + 0.65, y: 0.52 }],
    ownTruckFrames: true,
    drawOnTruckFrame: tenderTruck,
    gear: { wheels: T_AXLES.map((x) => ({ x, d: 0.84, spokes: 10 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "disc", outerFacesOnly: true, wheelBacks: true, treadMat: "tread", hubCap: "fitting" },
    extras: (t) => { body(t); marks(t); frame(t); visorRear(t); },
  };
}

/** The rear lamp's peak: the front one's, turned to look back. */
function visorRear(t: Steam): void {
  t.m.scope("lamp visor", () => {
    const n = 8, a0 = 0.42, r = 0.23, x = 7.8, y = 3.66;
    const P = (i: number, q: number, far: boolean): Vec3 => { const a = a0 + ((Math.PI - 2 * a0) * i) / n; return [t.X(x + (far ? 0.36 * Math.pow(Math.sin(a), 1.6) : 0)), y + q * Math.sin(a), q * Math.cos(a)]; };
    for (let i = 0; i < n; i++) {
      const mid = a0 + ((Math.PI - 2 * a0) * (i + 0.5)) / n;
      const up: Vec3 = [0, Math.sin(mid), Math.cos(mid)];
      t.m.facets("black", [P(i, r, false), P(i + 1, r, false), P(i + 1, r, true), P(i, r, false), P(i + 1, r, true), P(i, r, true)], up);
      const q = r - 0.012;
      t.m.facets("peak", [P(i, q, false), P(i + 1, q, false), P(i + 1, q, true), P(i, q, false), P(i + 1, q, true), P(i, q, true)], [0, -up[1], -up[2]]);
      t.m.facets("peak", [P(i, r, true), P(i + 1, r, true), P(i + 1, q, true), P(i, r, true), P(i + 1, q, true), P(i, q, true)], [-1, 0, 0]);
    }
  });
}

/** The tender as the distant model's adapter reads it. */
export function tenderLodSpec(): LocoSpec {
  const s = tenderSpec();
  return {
    ...s,
    coal: { x0: LOW.x0 + 0.1, x1: BOX.x0 - 0.02, y: LOW.top - 0.1, half: LOW.half - 0.05, rise: 0.2 },
    prisms: [
      { name: "side tanks", x0: EDGE[0]![0], x1: 6.3, half: [[HALF, FOOT], [HALF, 2.72]] },
      { name: "tank rear", x0: 6.3, x1: 7.72, half: [[HALF, FOOT], [HALF, 2.38], [WELL.half, 2.4], [WELL.half, WELL.top]] },
      { name: "coal space", x0: LOW.x0, x1: BOX.x0, half: [[LOW.half, 2.74], [LOW.half, LOW.top]] },
      { name: "coal box", x0: BOX.x0, x1: BOX.x1, half: [[BOX.half, 2.74], [BOX.half, BOX.top]] },
      { name: "sole bars", x0: 0.42, x1: BEAM_X, half: [[HALF - 0.01, 0.94], [HALF - 0.01, FOOT - 0.01]], mat: "red" },
    ],
  };
}
