// The body of the China Railways QJ's engine (cnQj.ts): smokebox and door set back between the big
// ribbed smoke deflectors, the open trough round the chimney and the long casing behind it, the
// headlamp on its shelf, the red front plate, and everything that fills the space from the running
// board down to the wheels - steam pipes, reservoirs, frames, the firebox with its sloping ash pan.
//
// Lengths are metres from the front coupler face, y up from the rail top. They come from the works
// diagram (138.9 px/m at 5x) and from cameras fitted together over the seven axles and the points the
// photographs of QJ 2204, the unnumbered engine at Datong and QJ 1997 share (assets/cr-qj/SOURCES.md).

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { END, OUT, QJ_NUMBER, QIANJIN_WIDTH, RB, annulus, beam, coupler, disc, emblem, figures, headlamp, onEnd, onSide, pilot, pipe, qianjin, sideField, sidePlate, turned } from "./cnQjParts.ts";

type P3 = readonly [number, number, number];

/** The boiler's axis and cladding radius; the smokebox: its set back front, its rear, its own radius and axis. */
export const BOILER = { y: 3.05, r: 1.1 };
export const SMOKE = { x0: 1.42, x1: 4.0, y: 3.09, r: 1.05 };
/** The cab from its front wall to the rear wall, 0.5 m over the tender's front deck; the round roof from the eaves. */
export const CAB = { x0: 14.16, x1: 16.65 };
export const CAB_HALF: Pt[] = [[1.56, 1.96], [1.56, 3.84], [1.44, 4.12], [1.12, 4.34], [0.6, 4.47], [0, 4.5]];
/** The side windows (x0, x1): the pane ahead, the pair in one frame, the door's. */
export const CAB_WINDOWS: ReadonlyArray<readonly [number, number, number, number]> = [[14.36, 14.83, 2.88, 3.62], [15.02, 15.4, 2.86, 3.66], [15.47, 15.86, 2.86, 3.66], [16.14, 16.48, 3.08, 3.6]];

// --- the smoke deflectors ---

/**
 * Plates 1.6 m from the centre line, upright to 3.9 m; from there their tops lean in on a 0.62 m
 * radius through 68 degrees, to a lip 1.21 m out and 4.47 m high, still well clear of the smokebox.
 * The front edge runs back as it turns in (0.65 m to 1.27 m), so the top corner is cut away. Below the
 * running board the foot slopes from 2.04 m down to the beam.
 */
export const DEF = { x0: 0.65, x1: 3.92, y: 3.9, R: 0.62, sweep: (68 * Math.PI) / 180, kink: 2.04, toe: [0.98, 1.24] as Pt, t: 0.03 };
const RISE = DEF.R * Math.sin(DEF.sweep);
const defFront = (h: number): number => DEF.x0 + 0.62 * Math.pow(Math.max(0, h) / RISE, 1.5);
const defRear = (h: number): number => DEF.x1 - 0.22 * Math.pow(Math.max(0, h) / RISE, 3);
/** The ribs in close pairs, from the works diagram. */
const RIBS = [3.72, 3.59, 3.32, 3.19, 2.92, 2.79, 2.5, 2.37, 2.1, 1.97, 1.72, 1.59];
const footX = (y: number): number => (y >= RB ? DEF.x1 : DEF.toe[0] + ((y - DEF.toe[1]) / (RB - DEF.toe[1])) * (DEF.kink - DEF.toe[0]));

/** The deflector in side view, for the distant model. */
export function deflectorOutline(): Pt[] {
  return [[DEF.x0, DEF.toe[1]], [DEF.x0, DEF.y], [defFront(RISE * 0.7), DEF.y + RISE * 0.7], [defFront(RISE), DEF.y + RISE], [DEF.x1, DEF.y + RISE], [DEF.x1, RB], [DEF.kink, RB], [DEF.toe[0], DEF.toe[1]]];
}

/** A pressed rib along y: two sloped faces meeting at |z| = z1, seen from side `out` of the sheet. */
function bead(t: Steam, mt: string, s: number, x0: number, x1: number, y: number, z0: number, z1: number, out: number): void {
  for (const e of [-1, 1]) {
    const P = (x: number, h: number, z: number): Vec3 => [t.X(x), y + h, s * z];
    t.m.facets(mt, [P(x0, e * 0.028, z0), P(x1, e * 0.028, z0), P(x1, 0, z1), P(x0, e * 0.028, z0), P(x1, 0, z1), P(x0, 0, z1)], [0, e, s * out]);
  }
}

function deflectors(t: Steam): void {
  const m = t.m;
  const n = 6;
  // the arc's rings: (|z|, y) outside and inside, and the run of x there
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const a = (DEF.sweep * i) / n;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (r: number): Pt => [OUT - DEF.R + r * c, DEF.y + r * s];
    return { o: at(DEF.R), i: at(DEF.R - DEF.t), x0: defFront(DEF.R * s), x1: defRear(DEF.R * s), a };
  });
  m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      sidePlate(t, "sheet", s, [[DEF.x0, RB], [DEF.x1, RB], [DEF.x1, DEF.y], [DEF.x0, DEF.y]], OUT - DEF.t, OUT);
      sidePlate(t, "sheet", s, [[DEF.x0, DEF.toe[1]], [DEF.toe[0], DEF.toe[1]], [DEF.kink, RB], [DEF.x0, RB]], OUT - DEF.t, OUT);
      const P = (x: number, q: Pt): Vec3 => [t.X(x), q[1], s * q[0]];
      const quad = (p: Vec3[], out: Vec3): void => m.facets("sheet", [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], out);
      for (let k = 0; k < n; k++) {
        const [p, q] = [rows[k]!, rows[k + 1]!];
        const mid = (p.a + q.a) / 2;
        const nz = Math.cos(mid), ny = Math.sin(mid);
        quad([P(p.x0, p.o), P(p.x1, p.o), P(q.x1, q.o), P(q.x0, q.o)], [0, ny, s * nz]);
        quad([P(p.x0, p.i), P(p.x1, p.i), P(q.x1, q.i), P(q.x0, q.i)], [0, -ny, -s * nz]);
        quad([P(p.x0, p.o), P(q.x0, q.o), P(q.x0, q.i), P(p.x0, p.i)], [1, 0, 0]);
        quad([P(p.x1, p.o), P(q.x1, q.o), P(q.x1, q.i), P(p.x1, p.i)], [-1, 0, 0]);
      }
      const lip = rows[n]!;
      quad([P(lip.x0, lip.o), P(lip.x1, lip.o), P(lip.x1, lip.i), P(lip.x0, lip.i)], [0, Math.cos(DEF.sweep), -s * Math.sin(DEF.sweep)]);
      // the pressed ribs, proud outside and showing inside
      for (const y of RIBS) {
        const xb = Math.min(DEF.x1 - 0.12, footX(y - 0.02) - 0.1);
        bead(t, "rib", s, DEF.x0 + 0.1, xb, y, OUT - 0.003, OUT + 0.02, 1);
        bead(t, "seam", s, DEF.x0 + 0.1, xb, y, OUT - DEF.t + 0.003, OUT - DEF.t - 0.02, -1);
      }
      // the stiffener and foot angle inside, the three stays from the lip down to the smokebox
      for (const x of [1.35, 2.7]) t.sideBox("black", s, x, x + 0.05, x < DEF.kink ? 1.85 : RB + 0.02, DEF.y, OUT - DEF.t - 0.05, OUT - DEF.t - 0.004);
      for (const x of [1.55, 1.85, 2.15, 3.5]) pipe(t, "seam", [[x, lip.i[1] - 0.02, s * (lip.i[0] + 0.02)], [x, SMOKE.y + 0.74, s * 0.74]], 0.026, 4);
      // the white front edge, the short rail ahead of it, the footholds climbing inside
      t.sideBox("white", s, DEF.x0 - 0.012, DEF.x0 + 0.03, DEF.toe[1], DEF.y - 0.02, OUT - DEF.t - 0.008, OUT + 0.01);
      const z = OUT - 0.05;
      pipe(t, "white", [[DEF.x0, 1.42, s * z], [DEF.x0 - 0.09, 1.5, s * z], [DEF.x0 - 0.09, 2.44, s * z], [DEF.x0, 2.52, s * z]], 0.021, 6);
      for (let i = 0; i < 3; i++) t.sideBox("fitting", s, 0.86 + i * 0.17, 1.22 + i * 0.17, 1.52 + i * 0.34, 1.55 + i * 0.34, 1.24, OUT - DEF.t - 0.01);
      pipe(t, "fitting", [[0.9, 1.3, s * 1.24], [1.42, 2.4, s * 1.24]], 0.022, 5);
    }
  });
}

// --- the smokebox, its door and lamp ---

function smokebox(t: Steam): void {
  const m = t.m;
  const { x0, x1, y, r } = SMOKE;
  m.scope("smokebox", () => {
    turned(t, "smokebox", [[x0, r], [x1, r]], 0, y, 28, [false, false]);
    turned(t, "seam", [[x0, r], [x0 + 0.1, r + 0.014]], 0, y, 28, [false, false]);
    // the saddle and the cast box it stands on
    t.section("black", 1.9, 3.9, mirrored([[0.62, 1.2], [0.62, 1.7], [0.95, 2.1], [0.95, 2.45]]));
  });
  m.scope("smokebox front", () => {
    disc(t, "smokebox", x0, 0, y, r, 28, 1);
    // the row of bolts round the edge, the five stiffening ribs, the hinge blocks
    for (let k = 0; k < 22; k++) {
      const a = ((k + 0.5) * Math.PI) / 11;
      const [z, h] = [Math.cos(a) * (r - 0.05), y + Math.sin(a) * (r - 0.05)];
      m.facets("rib", ngon(4, 0.022, 0, z, h).flatMap((_q, i, o) => (i === 1 || i === 2 ? [o[0]!, o[i]!, o[i + 1]!] : [])).map(([p, q]): Vec3 => [t.X(x0) + 0.006, q, p]), [1, 0, 0]);
    }
    for (const a of [0, 42, 90, 138, 180, 270]) {
      const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
      m.rod("rib", [t.X(x0 - 0.01), y + 0.58 * s, 0.58 * c], [t.X(x0 - 0.01), y + 0.9 * s, 0.9 * c], 0.022, 4);
    }
    for (const dy of [0.5, -0.52]) t.box("fitting", x0 - 0.09, x0 + 0.02, y + dy - 0.06, y + dy + 0.06, -1.06, -0.72);
    // the bulging door, its clamps
    turned(t, "door", [[x0 + 0.004, 0.6], [x0 - 0.05, 0.6], [x0 - 0.13, 0.46], [x0 - 0.17, 0.2]], 0, y - 0.04, 22, [false, true]);
    annulus(t, "seam", x0 - 0.004, 0, y - 0.04, 0.64, 0.6, 22, 1);
    for (let k = 0; k < 10; k++) {
      const a = ((k + 0.5) * Math.PI) / 5;
      m.rod("fitting", [t.X(x0 - 0.03), y - 0.04 + 0.62 * Math.sin(a), 0.62 * Math.cos(a)], [t.X(x0 - 0.075), y - 0.04 + 0.54 * Math.sin(a), 0.54 * Math.cos(a)], 0.03, 4, false);
    }
    // the white rail low across the front
    pipe(t, "white", [[x0 + 0.01, 2.41, 0.56], [x0 - 0.07, 2.41, 0.53], [x0 - 0.07, 2.41, -0.53], [x0 + 0.01, 2.41, -0.56]], 0.018, 5);
  });
  m.scope("lamp shelf", () => {
    // the shelf on its two brackets, the lamp's box behind the drum, its cable
    t.box("black", 0.8, x0 - 0.05, 3.15, 3.18, -0.26, 0.26);
    for (const z of [-0.24, 0.24]) m.slab("black", [[t.X(x0 + 0.01), 3.15, z - 0.012], [t.X(0.86), 3.15, z - 0.012], [t.X(x0 + 0.01), 2.78, z - 0.012]], [0, 0, 0.024]);
    t.box("black", 1.1, x0 + 0.01, 3.18, 3.6, -0.17, 0.17);
    t.box("fitting", 0.86, 1.02, 3.58, 3.66, -0.05, 0.05);
    pipe(t, "seam", [[1.2, 3.35, -0.17], [1.32, 3.1, -0.34], [1.36, 3.0, -0.55], [1.38, 3.2, -0.72]], 0.02, 5);
  });
  headlamp(t, 1, 0.76, 3.41, 0.225, 0.42);
  m.scope("door plate", () => {
    // the small red plate under the lamp
    t.box("plate", 0.79, 0.81, 2.95, 3.14, -0.3, 0.3);
    onEnd(t, "plateText", 1, 0.784, 3.045, figures(QJ_NUMBER, 0, 0.135));
  });
}

// --- boiler, casing and what stands on them ---

const skin = (a: number, off: number): readonly [number, number] => [BOILER.y + (BOILER.r + off) * Math.sin((a * Math.PI) / 180), (BOILER.r + off) * Math.cos((a * Math.PI) / 180)];
function hoop(t: Steam, mt: string, s: number, xa: number, xb: number, a: number, b: number, off: number, r: number, k = 4): void {
  const pts = Array.from({ length: k + 1 }, (_, i): P3 => { const [y, z] = skin(a + ((b - a) * i) / k, off); return [xa + ((xb - xa) * i) / k, y, s * z]; });
  pipe(t, mt, pts, r, 5);
}

/** The casing's trough with its open top and the closed stretch behind it. */
export const CASING = { x0: 1.5, mid: 3.86, x1: 8.65, half: 0.5, top: 4.66, foot: 3.85 };

function casing(t: Steam): void {
  const m = t.m;
  const { x0, mid, x1, half, top, foot } = CASING;
  m.scope("chimney trough", () => {
    // the side sheets, their front corners cut back; the lower front sheet leaning in; the floor
    for (const s of [-1, 1]) {
      sidePlate(t, "sheet", s, [[x0, foot], [mid, foot], [mid, 4.79], [x0 + 0.3, 4.79], [x0, 4.6]], half - 0.025, half);
    }
    m.slab("sheet", [[t.X(x0 + 0.012), foot, -half + 0.026], [t.X(x0 + 0.012), foot, half - 0.026], [t.X(x0 + 0.012), 4.4, half - 0.026], [t.X(x0 + 0.012), 4.4, -half + 0.026]], [-0.02, 0, 0]);
    m.slab("sheet", [[t.X(x0 + 0.012), 4.4, -half + 0.026], [t.X(x0 + 0.012), 4.4, half - 0.026], [t.X(x0 + 0.13), 4.6, half - 0.026], [t.X(x0 + 0.13), 4.6, -half + 0.026]], [-0.02, -0.01, 0]);
    t.box("dark", x0 + 0.05, mid - 0.002, 4.4, 4.45, -half + 0.026, half - 0.026);
    pipe(t, "seam", [[x0 + 0.34, 4.77, -half + 0.01], [x0 + 0.34, 4.77, half - 0.01]], 0.022, 5);
  });
  m.scope("top casing", () => {
    const sec = (h: number): Pt[] => mirrored([[half, foot], [half, h - 0.12], [half - 0.04, h - 0.04], [half - 0.14, h]]);
    m.sweep("paint", "x", sec(top), t.X(x1 - 0.3), sec(top), t.X(mid), true);
    m.sweep("paint", "x", sec(top - 0.28), t.X(x1), sec(top - 0.1), t.X(x1 - 0.12), true);
    m.sweep("paint", "x", sec(top - 0.1), t.X(x1 - 0.12), sec(top), t.X(x1 - 0.3), false);
    for (const x of [5.2, 6.6]) for (const s of [-1, 1]) t.sideBox("seam", s, x, x + 0.02, foot + 0.1, top - 0.13, half - 0.01, half + 0.006);
    // the red works plates on the casing's rear end
    for (const s of [-1, 1]) {
      t.sideBox("plateText", s, 7.66, 8.26, 4.18, 4.43, half - 0.01, half + 0.012);
      t.sideBox("plate", s, 7.69, 8.23, 4.21, 4.4, half, half + 0.018);
      pipe(t, "white", [[7.05, 3.82, s * 0.86], [7.05, 4.1, s * 0.66], [7.05, 4.62, s * (half + 0.05)], [7.05, 4.68, s * 0.42]], 0.02, 5);
    }
  });
}

function boiler(t: Steam): void {
  const m = t.m;
  const { y, r } = BOILER;
  m.scope("barrel", () => turned(t, "paint", [[SMOKE.x1, r], [CAB.x0 + 0.01, r]], 0, y, 26, [true, false]));
  m.scope("boiler bands", () => {
    // the cladding's joints: not picked out in white on this engine
    for (const x of [5.05, 6.3, 7.8, 9.3, 10.8, 12.3]) turned(t, "seam", [[x - 0.025, r + 0.01], [x + 0.025, r + 0.01]], 0, y, 26, [false, false]);
  });
  casing(t);
  m.scope("boiler rails", () => {
    for (const s of [-1, 1]) {
      const [h, z] = skin(43, 0.075);
      pipe(t, "white", [[4.1, h, s * z], [CAB.x0, h, s * z]], 0.022, 6);
      const [hi, zi] = skin(43, -0.01);
      for (const x of [4.8, 7.6, 10.4, 13.2]) pipe(t, "fitting", [[x, hi, s * zi], [x, h, s * z]], 0.026, 4);
      const [h2, z2] = skin(52, 0.05);
      pipe(t, "conduit", [[8.7, h2, s * z2], [CAB.x0, h2, s * z2]], 0.026, 5);
    }
  });
  m.scope("feed and sand pipes", () => {
    for (const s of [-1, 1]) {
      // the heater's two thick pipes behind the deflector, the four sand pipes fanning out
      hoop(t, "pipe", s, 4.3, 4.24, 60, -26, 0.075, 0.075, 5);
      hoop(t, "pipe", s, 4.62, 4.72, 60, -26, 0.075, 0.062, 5);
      ([[5.6, 5.0], [6.3, 6.0], [7.0, 7.8]] as const).forEach(([a, b]) => hoop(t, "pipe", s, a, b, 50, -28, 0.034, 0.022, 3));
      // washout plugs and handhole covers
      for (const [x, a] of [[9.4, 8], [11.0, 20], [12.9, 10]] as const) {
        const [h, z] = skin(a, 0);
        t.cylZ("fitting", x, h, Math.min(s * (z - 0.04), s * (z + 0.05)), Math.max(s * (z - 0.04), s * (z + 0.05)), 0.065, 6);
      }
    }
  });
  const top = y + r;
  m.scope("safety valves", () => {
    for (const [x, q] of [[9.25, 0.42], [9.7, 0.46], [10.7, 0.36]] as const) {
      t.cylY("fitting", x, 0, top - 0.03, top + q * 0.55, 0.085, 8);
      t.cylY("steel", x, 0, top + q * 0.55, top + q, 0.05, 6);
    }
  });
  m.scope("turbo generator", () => {
    turned(t, "fitting", [[11.72, 0.1], [11.8, 0.19], [12.2, 0.19], [12.26, 0.13], [12.6, 0.13]], 0.12, top + 0.17, 9);
    t.box("black", 11.8, 12.6, top - 0.1, top + 0.02, -0.1, 0.3);
    t.cylY("pipe", 12.75, -0.2, top - 0.1, top + 0.42, 0.045, 6);
    pipe(t, "pipe", [[12.6, top + 0.17, 0.12], [13.0, top + 0.2, 0.1], [13.3, top + 0.1, 0.1]], 0.04, 6);
  });
  m.scope("steam turret hood", () => {
    // the hood carried on ahead of the cab at nearly its roof's height
    t.section("roof", 13.22, CAB.x0 + 0.02, mirrored([[0.8, 3.7], [0.8, 4.12], [0.66, 4.32], [0.36, 4.43], [0, 4.46]]));
    for (const s of [-1, 1]) pipe(t, "conduit", [[13.6, 3.95, s * 0.86], [13.72, 3.6, s * 1.1], [13.74, 3.0, s * 1.2], [13.74, RB, s * 1.22]], 0.045, 6);
  });
}

// --- the front end ---

const PLATE = { x: 0.5, half: 0.99, y0: 1.31, y1: 1.93 };

function front(t: Steam): void {
  const m = t.m;
  smokebox(t);
  m.scope("front plate", () => {
    t.box("red", PLATE.x, PLATE.x + 0.02, PLATE.y0, PLATE.y1, -PLATE.half, PLATE.half);
    for (const z of [-0.8, 0.8]) t.box("black", PLATE.x + 0.02, 0.9, 1.4, 1.46, z - 0.03, z + 0.03);
    const [x, y] = [PLATE.x - 0.005, (PLATE.y0 + PLATE.y1) / 2];
    onEnd(t, "white", 1, x, y + 0.01, emblem(0.22));
    onEnd(t, "white", 1, x, y - 0.06, qianjin(-0.78, -0.09, 0.17));
    onEnd(t, "white", 1, x, y - 0.06, figures(QJ_NUMBER, 0.62, 0.19));
  });
  m.scope("front deck", () => {
    t.box("black", 0.72, 2.3, 1.16, 1.22, -1.5, 1.5);
    // the feed pump and its pipes between the plate and the smokebox
    t.box("fitting", 0.95, 1.55, 1.22, 1.88, -0.5, 0.42);
    for (const [z, h] of [[0.72, 2.06], [-0.78, 2.12]] as const) {
      t.cylY("fitting", 1.25, z, 1.22, h, 0.17, 9);
    }
    for (const s of [-1, 1]) {
      pipe(t, "pipe", [[1.05, 1.95, s * 0.35], [1.05, 1.98, s * 0.85], [1.35, 2.15, s * 1.0], [1.95, 2.35, s * 1.02]], 0.075, 5);
      // the tall white rails either side: from the smokebox down and out to the beam
      pipe(t, "white", [[SMOKE.x0 + 0.05, 3.04, s * 1.03], [0.68, 2.34, s * 1.15], [0.68, 1.42, s * 1.15], [0.64, 1.31, s * 1.04], [0.64, 1.23, s * 1.04]], 0.024, 6);
    }
  });
  beam(t, 1, 0.6);
  pilot(t);
  coupler(t, 1, 0, 0.6);
}

// --- running board and below ---

function board(t: Steam): void {
  const m = t.m;
  m.scope("running board", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, DEF.kink, CAB.x0 - 0.004, RB - 0.05, RB, 0.95, OUT - 0.04);
      t.sideBox("white", s, DEF.kink + 0.01, CAB.x0 - 0.004, RB - 0.06, RB - 0.004, OUT - 0.05, OUT - 0.006);
      // the pipes hung under its edge on straps
      const rows = [2.47, 2.39, 2.31];
      for (const [i, y] of rows.entries()) pipe(t, i === 1 ? "pipe" : "conduit", [[2.25 + i * 0.12, y + 0.02, s * 1.5], [13.7 - i * 0.2, y, s * 1.5], [CAB.x0 - 0.05, y - 0.16, s * 1.5]], 0.024, 5);
      for (const x of [3.6, 5.9, 8.2, 10.5, 12.8]) t.sideBox("fitting", s, x, x + 0.04, 2.28, RB - 0.05, 1.47, 1.535);
      // the lubricator's boxes on the board
      t.sideBox("black", s, 9.95, 10.75, RB, RB + 0.4, 1.12, 1.44);
      t.sideBox("fitting", s, 12.9, 13.3, RB, RB + 0.24, 1.18, 1.44);
    }
  });
}

function below(t: Steam): void {
  const m = t.m;
  m.scope("frame stretcher", () => {
    // the frames, ash chute and pipes seen dark over and between the drivers
    t.box("black", 3.9, 11.5, 1.52, 2.0, -0.6, 0.6);
    t.box("dark", 4.0, 12.04, 0.5, 1.52, -0.4, 0.4);
  });
  for (const s of [-1, 1]) {
    m.scope("steam pipes", () => {
      // the thick pipe leaning from the smokebox down to the cylinder
      const st: ReadonlyArray<readonly [number, number, number, number]> = [[2.98, 1.55, 1.28, 0.27], [2.92, 1.76, 1.22, 0.24], [2.74, 2.6, 0.98, 0.19]];
      for (let i = 0; i + 1 < st.length; i++) {
        const [a, b] = [st[i]!, st[i + 1]!];
        m.loft("pipe", ngon(12, a[3], 0, t.X(a[0]), s * a[2]), a[1], ngon(12, b[3], 0, t.X(b[0]), s * b[2]), b[1], false);
      }
      // the drain valve and pipes about it
      t.sideBox("fitting", s, 2.26, 2.44, 2.1, 2.38, 1.2, 1.4);
      pipe(t, "pipe", [[2.0, 2.2, s * 1.3], [2.0, 1.5, s * 1.42], [1.95, 0.75, s * 1.46], [2.15, 0.42, s * 1.4]], 0.032, 5);
    });
    m.scope("lubricator", () => {
      t.sideBox("fitting", s, 3.7, 4.3, 1.62, 1.96, 1.08, 1.42);
      pipe(t, "pipe", [[3.75, 1.98, s * 1.2], [3.7, 2.2, s * 1.15], [3.85, RB - 0.04, s * 1.15]], 0.035, 5);
      pipe(t, "pipe", [[4.2, 2.0, s * 1.3], [4.6, 2.25, s * 1.3], [6.2, 2.25, s * 1.34]], 0.03, 5);
    });
    m.scope("air reservoirs", () => {
      turned(t, "sheet", [[5.95, 0.12], [6.08, 0.275], [9.54, 0.275], [9.67, 0.12]], s * 1.25, 2.02, 12);
      for (const x of [6.7, 8.9]) {
        turned(t, "seam", [[x, 0.285], [x + 0.06, 0.285]], s * 1.25, 2.02, 12, [false, false]);
        t.sideBox("fitting", s, x, x + 0.06, 2.25, RB - 0.04, 1.2, 1.3);
      }
    });
    m.scope("firebox pipes", () => {
      // the two thick pipes along the ash pan, the injector and its bends, the drop pipe ahead of the firebox
      pipe(t, "conduit", [[11.95, 1.42, s * 1.36], [15.0, 1.78, s * 1.36], [15.25, 1.95, s * 1.34]], 0.05, 5);
      pipe(t, "conduit", [[12.0, 1.28, s * 1.38], [14.9, 1.62, s * 1.38], [15.3, 1.45, s * 1.34], [15.35, 0.85, s * 1.2]], 0.045, 5);
      pipe(t, "pipe", [[11.18, RB - 0.08, s * 1.34], [11.2, 2.0, s * 1.34], [11.62, 1.42, s * 1.34], [11.95, 1.3, s * 1.36]], 0.055, 5);
      turned(t, "fitting", [[14.58, 0.08], [14.62, 0.13], [15.0, 0.13], [15.28, 0.09]], s * 1.24, 1.22, 8);
      pipe(t, "pipe", [[14.6, 1.22, s * 1.24], [14.2, 1.34, s * 1.26], [13.0, 1.22, s * 1.28]], 0.04, 4);
      // the ash pan's hinged shutter standing out along its foot
      m.slab("sheet", [[t.X(12.15), 1.3, s * 1.26], [t.X(14.4), 1.56, s * 1.26], [t.X(14.4), 1.34, s * 1.5], [t.X(12.15), 1.08, s * 1.5]], [0, -0.03, 0]);
    });
  }
  m.scope("firebox", () => {
    // wide over the trailing truck, its front upright behind the last drivers, the ash pan rising to the cab
    const o: Pt[] = [[11.3, 2.55], [11.36, 1.9], [11.92, 1.18], [15.45, 1.6], [15.45, 2.0], [CAB.x0 + 0.01, 2.55]];
    m.slab("paint", o.map(([x, y]): Vec3 => [t.X(x), y, 1.27]), [0, 0, -2.54]);
    for (const s of [-1, 1]) {
      t.sideBox("seam", s, 12.6, 12.63, 1.32, 2.5, 1.26, 1.276);
      t.sideBox("seam", s, 13.8, 13.83, 1.45, 2.5, 1.26, 1.276);
      // the firebox's shoulder up to the boiler
      sidePlate(t, "paint", s, [[11.3, 2.55], [CAB.x0 + 0.01, 2.55], [CAB.x0 + 0.01, 3.0], [11.5, 3.0]], 0.9, 1.13);
    }
  });
  m.scope("rear frame", () => {
    t.box("frame", 12.0, 15.98, 0.68, 1.3, -0.62, 0.62);
    t.box("frame", 15.3, 16.05, 0.8, 1.94, -0.95, 0.95);
    t.box("frame", 15.9, END - 0.008, 0.82, 1.0, -0.16, 0.16);
  });
}

// --- the cab ---

function cab(t: Steam): void {
  const m = t.m;
  const z = CAB_HALF[0]![0];
  m.scope("cab windows", () => {
    for (const s of [-1, 1]) {
      const frame = (x0: number, x1: number, y0: number, y1: number) => t.sideBox("seam", s, x0 - 0.045, x1 + 0.045, y0 - 0.045, y1 + 0.045, z - 0.01, z + 0.01);
      const w = CAB_WINDOWS;
      frame(w[0]![0], w[0]![1], w[0]![2], w[0]![3]);
      frame(w[1]![0], w[2]![1], w[1]![2], w[1]![3]);
      frame(w[3]![0], w[3]![1], w[3]![2], w[3]![3]);
      for (const [x0, x1, y0, y1] of w) sideField(t, "glass", s, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z + 0.012);
      // the arm rest and the rain strip over the pair, the door's edges and handle
      t.sideBox("fitting", s, 14.96, 15.92, 2.76, 2.8, z - 0.01, z + 0.05);
      t.sideBox("fitting", s, 14.25, 16.6, 3.76, 3.785, z - 0.01, z + 0.05);
      for (const x of [16.03, 16.57]) t.sideBox("seam", s, x, x + 0.018, 2.05, 3.74, z - 0.01, z + 0.008);
      t.sideBox("steel", s, 16.4, 16.5, 2.74, 2.77, z - 0.01, z + 0.03);
      // the tall pane ahead beside the boiler
      t.box("seam", CAB.x0 - 0.012, CAB.x0 + 0.01, 2.96, 3.78, Math.min(s * 1.12, s * 1.5), Math.max(s * 1.12, s * 1.5));
      m.facets("glass", ([[1.16, 3.0], [1.46, 3.0], [1.46, 3.74], [1.16, 3.0], [1.46, 3.74], [1.16, 3.74]] as const).map(([q, h]): Vec3 => [t.X(CAB.x0 - 0.018), h, s * q]), [1, 0, 0]);
    }
  });
  m.scope("cab lettering", () => {
    for (const s of [-1, 1]) {
      const h = 0.2;
      const a = QIANJIN_WIDTH * h, b = strokeRun(h);
      const u = -(a + 0.1 + b) / 2;
      onSide(t, "white", s, 15.05, 2.3, z + 0.005, [...qianjin(u, -h / 2, h), ...figures(QJ_NUMBER, u + a + 0.1 + b / 2, h)]);
      t.sideBox("plateText", s, 15.84, 15.98, 2.24, 2.38, z - 0.004, z + 0.01);
    }
  });
  m.scope("cab back", () => {
    // the open back: dark behind the corner posts
    const o: Pt[] = mirrored([[1.36, 2.02], [1.36, 3.72], [1.2, 3.98], [0.9, 4.16], [0.4, 4.28]]);
    m.facets("dark", o.slice(1, -1).flatMap((p, i): Vec3[] => [o[0]!, p, o[i + 2]!].map(([a, b]): Vec3 => [t.X(CAB.x1 + 0.006), b, a])), [-1, 0, 0]);
    t.box("fitting", CAB.x1, CAB.x1 + 0.03, 1.98, 2.9, -0.7, 0.7);
  });
  m.scope("cab roof", () => {
    t.box("roof", 14.95, 15.95, 4.5, 4.6, -0.42, 0.42);
    for (const x of [14.4, 16.3]) t.box("fitting", x, x + 0.22, 4.49, 4.58, -0.14, 0.14);
    for (const s of [-1, 1]) t.sideBox("fitting", s, CAB.x0 - 0.1, CAB.x1 + 0.1, 3.86, 3.885, 1.58, 1.62);
  });
  m.scope("cab steps", () => {
    for (const s of [-1, 1]) {
      // the ladder leaning back, a string either side of its treads
      const at = (k: number, dx: number): Pt => [15.9 + dx + 0.28 * k, 1.98 - 1.66 * k];
      for (const dx of [0, 0.4]) {
        const [p, q] = [at(0, dx), at(1, dx)];
        sidePlate(t, "seam", s, [p, [p[0] + 0.05, p[1]], [q[0] + 0.05, q[1]], q], 1.44, 1.54);
      }
      for (const k of [0.2, 0.46, 0.72, 0.985]) { const [x, y] = at(k, 0.02); t.sideBox("fitting", s, x, x + 0.4, y, y + 0.03, 1.42, 1.55); }
      // the white rails at the entrance, bent in under the cab
      pipe(t, "white", [[16.62, 3.34, s * 1.57], [16.7, 3.28, s * 1.59], [16.7, 2.0, s * 1.59], [16.6, 1.3, s * 1.56], [16.54, 1.12, s * 1.52]], 0.022, 6);
    }
  });
}
const strokeRun = (h: number): number => QJ_NUMBER.length * h * 0.55 + (QJ_NUMBER.length - 1) * h * 0.2;

export function engineBody(t: Steam): void {
  boiler(t);
  deflectors(t);
  front(t);
  board(t);
  below(t);
  cab(t);
}
