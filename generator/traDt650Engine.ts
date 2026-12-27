// The engine of the Taiwan Railway DT668 (traDt650.ts): the D51's boiler, dome casing, board and
// motion from jnrD51.ts, with what the photographs of DT668 show in Taiwan's way - the plain
// feedwater heater with rounded ends, copper bands, sand pipes fanned out as Kawasaki laid them,
// the lubricator up on the board, the compound compressor, and the cab with one wide window, a
// tall front light, a free-standing rear handrail and the wire-mesh gable over its open back.

import type { LocoSpec } from "./steamLoco.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { pipe, sideField, sidePlate, turned } from "./deSteam01Parts.ts";
import { BOILER, CAB_HALF, LOOKS, board, casing, d51Lod, feedwaterPump, firebox, hoop, ringedDrum, runningBoard, skin, underBoard, type Look } from "./jnrD51.ts";
import { ENGINE, RB, d51Gear } from "./jnrD51Parts.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { DEFLECTOR, cabInner, deflectors, dtPalette, dtTruck, flankPlate, frontDeck, hoodedLamp, pilot, rearWarning, smokeboxFront } from "./traDt650Parts.ts";

/** The stack over its flared foot: four solved cameras put its rim at 4.06 - 4.18 m and its break at 3.6. */
const CHIMNEY = { break: 3.6, top: 4.11 } as const;
/** Half the width of the board, its white edge as wide as the beam. */
const BOARD = 1.344;
const CAB = { x0: 10.76, x1: 12.26 } as const;
const LOOK: Look = { hump: LOOKS.standard.hump, humpY: LOOKS.standard.humpY, cab: { x0: CAB.x0, x1: CAB.x1, windows: [[10.98, 11.98]] } };
const TOP = BOILER.y + BOILER.r;

function boiler(t: Steam): void {
  const m = t.m;
  const { x0, sb, y, r } = BOILER;
  m.scope("barrel", () => turned(t, "paint", [[sb, r], [CAB.x0 + 0.01, r]], 0, y, 28, [false, false]));
  m.scope("boiler bands", () => {
    for (const x of [2.75, 4.52, 6.68, 8.1]) turned(t, "band", [[x - 0.02, r + 0.008], [x + 0.02, r + 0.008]], 0, y, 28, [false, false]);
  });
  m.scope("smokebox", () => {
    turned(t, "smokebox", [[x0, r + 0.004], [sb, r + 0.004]], 0, y, 28, [false, false]);
    t.box("black", 0.95, 2.4, 1.05, 1.9, -0.62, 0.62);
    // the short rail on either side of it
    for (const s of [-1, 1]) {
      const [h, z] = skin(22, 0.055), [hi, zi] = skin(22, -0.01);
      pipe(t, "handrail", [[1.6, hi, s * zi], [1.6, h, s * z], [2.6, h, s * z], [2.6, hi, s * zi]], 0.016, 5);
    }
  });
  m.scope("lagging ring", () => {
    // the joint behind the smokebox, its wash-out handles on the left
    turned(t, "seam", [[3.02, r + 0.012], [3.09, r + 0.012]], 0, y, 28, [false, false]);
    for (const a of [6, 24]) { const [h, z] = skin(a, 0.03); t.sideBox("fitting", -1, 2.96, 3.2, h - 0.015, h + 0.015, z - 0.04, z + 0.02); }
  });
  smokeboxFront(t);
  firebox(t, CAB.x0);
}

/** The feedwater heater across the smokebox: plain black, its ends rounded, the right one studded with bolts. */
function heater(t: Steam): void {
  const m = t.m;
  const [x, y, r] = [1.22, 3.465, 0.255];
  m.scope("feedwater heater", () => {
    const ring = (q: number) => ngon(16, q, 0, t.X(x), y);
    const st: Pt[] = [[-0.84, r - 0.07], [-0.81, r - 0.02], [-0.74, r], [0.74, r], [0.81, r - 0.02], [0.84, r - 0.07]];
    for (let i = 0; i + 1 < st.length; i++) m.sweep("paint", "z", ring(st[i]![1]), st[i]![0], ring(st[i + 1]![1]), st[i + 1]![0], i === 0 || i + 2 === st.length);
    for (let i = 0; i < 9; i++) {
      const [q, a] = i ? [0.14, ((i - 1) * Math.PI) / 4] : [0, 0];
      const o = ngon(5, 0.024, 0, t.X(x) + q * Math.cos(a), y + q * Math.sin(a));
      m.facets("edge", o.slice(1, -1).flatMap((p, k): Vec3[] => [o[0]!, p, o[k + 2]!].map(([u, v]): Vec3 => [u, v, 0.846])), [0, 0, 1]);
    }
    for (const s of [-1, 1]) {
      hoop(t, "pipe", s, x + 0.12, x + 0.35, 47, 8, 0.04, 0.045, 3);
      hoop(t, "pipe", s, x - 0.1, x + 0.05, 45, -10, 0.035, 0.03, 3);
    }
    for (const z of [-0.36, 0.36]) t.box("black", x - 0.12, x + 0.12, TOP - 0.16, y - 0.18, z - 0.05, z + 0.05);
  });
}

function boilerFittings(t: Steam): void {
  const m = t.m;
  const end = CAB.x0;
  hoodedLamp(t);
  heater(t);
  m.scope("chimney flare", () => {
    const ring = (q: number) => ngon(16, q, 0, t.X(1.86), 0);
    m.loft("smokebox", ring(0.42), TOP - 0.18, ring(0.33), TOP + 0.06, false);
    m.loft("smokebox", ring(0.33), TOP + 0.06, ring(0.262), CHIMNEY.break, false);
    m.loft("smokebox", ring(0.252), CHIMNEY.break, ring(0.264), CHIMNEY.top - 0.1, false);
    m.loft("smokebox", ring(0.264), CHIMNEY.top - 0.1, ring(0.287), CHIMNEY.top - 0.078, false);
  });
  m.scope("dome fittings", () => {
    // the lid's handle on the ridge, the joint across the casing, the sand and steam valves at its feet
    t.cylY("fitting", 4.42, 0, 3.94, 4.03, 0.02, 6);
    t.box("fitting", 4.27, 4.57, 4.03, 4.055, -0.03, 0.03);
    for (const s of [-1, 1]) {
      t.cylZ("fitting", 5.17, 3.42, Math.min(s * 0.52, s * 0.74), Math.max(s * 0.52, s * 0.74), 0.05, 6);
    }
  });
  m.scope("safety valves", () => {
    for (const x of [7.67, 8.0]) {
      t.cylY("fitting", x, 0, TOP - 0.02, TOP + 0.05, 0.095, 6);
      m.loft("valve", ngon(8, 0.055, 0, t.X(x), 0), TOP + 0.05, ngon(8, 0.08, 0, t.X(x), 0), TOP + 0.23, false);
      t.cylY("valve", x, 0, TOP + 0.23, TOP + 0.31, 0.08, 8);
    }
    // the whistle right behind the casing on the engine's right
    t.cylY("fitting", 6.66, 0.28, TOP - 0.08, TOP + 0.12, 0.06, 6);
    t.cylY("valve", 6.66, 0.28, TOP + 0.12, TOP + 0.38, 0.055, 6);
  });
  m.scope("turbo generator", () => {
    // a drum facing forward on the right shoulder ahead of the cab, its exhaust standing over it
    turned(t, "fitting", [[end - 0.62, 0.13], [end - 0.58, 0.19], [end - 0.3, 0.19], [end - 0.26, 0.12], [end - 0.06, 0.12]], 0.5, TOP + 0.08, 10);
    t.box("black", end - 0.56, end - 0.14, TOP - 0.3, TOP - 0.06, 0.38, 0.62);
    pipe(t, "fitting", [[end - 0.44, TOP + 0.2, 0.42], [end - 0.44, TOP + 0.42, 0.42]], 0.035, 6);
    // the steam stand's valves and their pipes across the firebox
    t.box("fitting", end - 0.9, end - 0.4, TOP - 0.02, TOP + 0.14, -0.18, 0.0);
    pipe(t, "pipe", [[end - 1.0, TOP - 0.03, -0.3], [end - 0.4, TOP + 0.1, -0.35], [end - 0.35, 3.0, -0.86], [end - 0.35, 2.2, -0.96], [end - 0.35, RB, -1.0]], 0.032, 6);
  });
  m.scope("boiler rails", () => {
    for (const s of [-1, 1]) {
      // a black rail and over it the bundle of thin copper pipes to the cab
      for (const [a, mt, xa, xb, r] of [[31, "handrail", 3.45, end - 0.9, 0.02], [40, "conduit", 3.5, end - 0.02, 0.024]] as const) {
        const [y, z] = skin(a, 0.055), [yi, zi] = skin(a, -0.01);
        pipe(t, mt, [[xa, y, s * z], [xb, y, s * z]], r, 5);
        for (let q = 0; q < 4; q++) { const x = xa + 0.2 + ((xb - xa - 0.4) * q) / 3; pipe(t, "fitting", [[x, yi, s * zi], [x, y, s * z]], 0.022, 4); }
      }
    }
    // the steam pipe high on the left, stepping up at its valve
    pipe(t, "fitting", [[5.3, 3.38, -0.6], [6.95, 3.38, -0.6]], 0.026, 6);
    t.box("fitting", 6.95, 7.12, 3.2, 3.54, -0.68, -0.54);
    pipe(t, "fitting", [[7.12, 3.5, -0.6], [end + 0.01, 3.5, -0.6]], 0.034, 6);
  });
  m.scope("sand pipes", () => {
    // Kawasaki's fan: from the row of valves under the casing's front the pipes part to three drivers
    for (const s of [-1, 1]) {
      const foot = [4.2, 5.15, 6.0];
      [3.98, 4.3, 4.62].forEach((x, i) => {
        hoop(t, "pipe", s, x, foot[i]!, 56, -32, 0.022, 0.0195, 4);
        const [y, z] = skin(57, 0.04);
        t.sideBox("fitting", s, x - 0.06, x + 0.06, y - 0.03, y + 0.08, z - 0.06, z + 0.06);
      });
      const [y, z] = skin(57, 0.03);
      pipe(t, "fitting", [[3.85, y + 0.03, s * z], [4.85, y + 0.03, s * z]], 0.036, 6);
    }
  });
  m.scope("board pipes", () => {
    for (const s of [-1, 1]) {
      pipe(t, "pipe", [[2.75, 2.06, s * 1.08], [6.95, 2.06, s * 1.08]], 0.032, 4);
      pipe(t, "fitting", [[3.1, 2.14, s * 0.98], [5.6, 2.14, s * 0.98], [5.9, 2.2, s * 0.96], [7.1, 2.2, s * 0.96]], 0.045, 5);
    }
    // the lubricator standing on the board behind the right deflector, a box on the left
    t.box("fitting", 2.5, 2.78, RB, RB + 0.34, 1.0, 1.3);
    t.box("edge", 2.48, 2.8, RB + 0.34, RB + 0.37, 0.98, 1.32);
    t.cylZ("seam", 2.64, RB + 0.17, 1.3, 1.36, 0.08, 7);
    t.box("black", 1.95, 2.2, RB, RB + 0.42, -1.22, -0.95);
  });
  m.scope("reach rod", () => {
    // the long flat bar on the left, bending down through the board
    const o: Pt[] = [[4.78, 1.97], [5.95, 2.45], [6.25, 2.57], [6.6, 2.62], [end, 2.63]];
    for (let i = 0; i + 1 < o.length; i++) {
      const [p, q] = [o[i]!, o[i + 1]!];
      sidePlate(t, "fitting", -1, [[p[0], p[1] - 0.09], [q[0], q[1] - 0.09], q, p], 1.05, 1.08);
    }
    t.box("fitting", 7.3, 7.42, 2.42, 2.62, -1.05, -0.86);
    for (const x of [7.18, 7.54]) t.cylZ("rail", x, 2.575, -1.09, -1.075, 0.018, 5);
  });
}

/** The left side's cross-compound compressor: two steam drums side by side, their air cylinders below, the governor on top. */
function compressor(t: Steam): void {
  const m = t.m;
  m.scope("air compressor", () => {
    const [a, b, z] = [7.86, 8.24, -1.16];
    ringedDrum(t, "fitting", "seam", a, z, 1.66, 2.12, 0.21, [2.08], 12);
    ringedDrum(t, "fitting", "seam", b, z, 1.66, 2.16, 0.165, [2.12], 10);
    for (const x of [a, b]) t.cylY("black", x, z, 1.46, 1.66, 0.075, 6, false);
    ringedDrum(t, "fitting", "edge", a, z, 0.98, 1.46, 0.155, [1.0], 10);
    ringedDrum(t, "fitting", "edge", b, z, 1.04, 1.46, 0.2, [1.1, 1.24], 12);
    t.cylZ("fitting", 8.16, 2.27, -1.3, -1.1, 0.1, 9);
    // the copper oil pipes and the delivery pipe
    for (const x of [8.04]) pipe(t, "conduit", [[x, 1.7, -1.34], [x + 0.04, 1.55, -1.38], [x + 0.02, 0.86, -1.37]], 0.011, 4);
    pipe(t, "pipe", [[7.68, 2.0, -1.2], [7.3, 2.0, -1.2]], 0.05, 6);
    // the separator behind it on its pipe
    ringedDrum(t, "fitting", "edge", 8.86, z, 0.98, 1.4, 0.13, [1.34], 10);
    pipe(t, "pipe", [[8.44, 1.62, z], [8.86, 1.6, z], [8.86, 1.4, z]], 0.04, 6);
  });
}

const WIN = { x0: LOOK.cab.windows[0]![0], x1: LOOK.cab.windows[0]![1], y0: 2.72, y1: 3.24 };

/** The cab: one wide window, the plate and louvre under it, the tall light ahead, the half-height back and the mesh gable. */
function cab(t: Steam): void {
  const m = t.m;
  const { x0, x1 } = CAB;
  const z = CAB_HALF[0]![0];
  m.scope("window frames", () => {
    for (const s of [-1, 1]) {
      const { x0: a, x1: b, y0: c, y1: d } = WIN;
      // the pressed frame with its cut corners, the glazed sash ahead, the open half behind it
      sidePlate(t, "fitting", s, [[a - 0.04, c], [a, c - 0.045], [b, c - 0.045], [b + 0.04, c], [b + 0.04, d], [b, d + 0.045], [a, d + 0.045], [a - 0.04, d]], z - 0.01, z + 0.008);
      const split = a + 0.36;
      sideField(t, "glass", s, [[a, c], [split - 0.045, c], [split - 0.045, d], [a, d]], z + 0.013);
      sideField(t, "wood", s, [[split - 0.045, c], [split, c], [split, d], [split - 0.045, d]], z + 0.013);
      sideField(t, "dark", s, [[split, c], [b, c], [b, d], [split, d]], z + 0.013);
      t.sideBox("fitting", s, a - 0.08, b + 0.08, d + 0.07, d + 0.09, z - 0.01, z + 0.07);
      // the tall light in the cab's front beside the boiler, under its hood
      const panel = (mt: string, p: number, q: number, y0: number, y1: number, off: number) => t.box(mt, x0 - off, x0 + 0.01, y0, y1, Math.min(s * p, s * q), Math.max(s * p, s * q));
      panel("fitting", 1.0, 1.34, 2.32, 3.32, 0.012);
      m.facets("glass", ([[1.035, 2.36], [1.305, 2.36], [1.305, 3.27], [1.035, 2.36], [1.305, 3.27], [1.035, 3.27]] as const).map(([q, y]): Vec3 => [t.X(x0 - 0.018), y, s * q]), [1, 0, 0]);
      panel("fitting", 0.98, 1.36, 3.32, 3.35, 0.2);
      // the inspection door round the front corner
      t.sideBox("fitting", s, x0 + 0.03, x0 + 0.17, 2.18, 2.62, z - 0.004, z + 0.012);
    }
  });
  m.scope("cab plates", () => {
    for (const s of [-1, 1]) {
      flankPlate(t, s, 11.38, 2.45, z);
      // the louvre behind the plate, the card box under it
      for (let i = 0; i < 5; i++) { const x = 11.86 + i * 0.045; sideField(t, "dark", s, [[x, 2.37], [x + 0.025, 2.37], [x + 0.025, 2.53], [x, 2.53]], z + 0.004); }
      t.sideBox("fitting", s, 11.04, 11.22, 1.98, 2.26, z - 0.004, z + 0.02);
      t.sideBox("lining", s, x0, x1 + 0.01, 1.783, 1.855, z - 0.004, z + 0.012);
    }
  });
  m.scope("cab back", () => {
    // dark behind the open doorway; half-height sheets either side of it, white at the foot
    m.facets("dark", cabInner.slice(1, -1).flatMap((p, i): Vec3[] => [cabInner[0]!, p, cabInner[i + 2]!].map(([a, b]): Vec3 => [t.X(x1 + 0.006), b, a])), [-1, 0, 0]);
    for (const s of [-1, 1]) {
      const [p, q] = [Math.min(s * 0.55, s * 1.372), Math.max(s * 0.55, s * 1.372)];
      t.box("paint", x1 - 0.01, x1 + 0.03, 1.86, 2.68, p, q);
      t.box("lining", x1 - 0.01, x1 + 0.036, 1.783, 1.86, p, q);
    }
    t.box("black", x1 - 0.3, ENGINE - 0.03, 1.12, 1.2, -1.2, 1.2);
    t.box("black", x1 - 0.3, x1 - 0.02, 0.85, 1.79, -0.9, 0.9);
    t.box("black", x1 - 0.05, ENGINE - 0.008, 0.8, 1.0, -0.15, 0.15);
  });
  m.scope("mesh gable", () => {
    // the arch over the opening filled with wire mesh between two posts, its yellow label at the middle
    const e = ENGINE - 0.016;
    const o: Pt[] = [[-1.2, 3.38], [1.2, 3.38], [1.06, 3.55], [0.78, 3.69], [0.42, 3.79], [0, 3.82], [-0.42, 3.79], [-0.78, 3.69], [-1.06, 3.55]];
    m.facets("dark", o.slice(1, -1).flatMap((p, i): Vec3[] => [o[0]!, p, o[i + 2]!].map(([a, b]): Vec3 => [t.X(e), b, a])), [-1, 0, 0]);
    const bar = (a: Pt, b: Pt, w: number, mt = "seam") => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (-(b[1] - a[1]) / l) * w, v = ((b[0] - a[0]) / l) * w; m.facets(mt, ([[a, 1], [b, 1], [b, -1], [a, 1], [b, -1], [a, -1]] as const).map(([p, k]): Vec3 => [t.X(e + 0.006), p[1] + v * k, p[0] + u * k]), [-1, 0, 0]); };
    const crown = (q: number): number => { for (let i = 2; i + 1 < o.length; i++) { const [p, r] = [o[i]!, o[i + 1]!]; if (q <= p[0] && q >= r[0]) return p[1] + ((q - p[0]) / (r[0] - p[0])) * (r[1] - p[1]); } return 3.55; };
    for (const q of [-0.9, -0.75, -0.6, -0.3, -0.15, 0, 0.15, 0.3, 0.6, 0.75, 0.9]) bar([q, 3.4], [q, crown(q)], 0.006);
    for (const q of [-0.45, 0.45]) bar([q, 3.4], [q, crown(q)], 0.022, "edge");
    for (const [y, w] of [[3.47, 1.1], [3.56, 1.02], [3.65, 0.84], [3.73, 0.62]] as const) for (const [p, q] of [[-w, -0.475], [-0.425, 0.425], [0.475, w]] as const) bar([p, y], [q, y], 0.005);
    bar([-1.18, 3.39], [1.18, 3.39], 0.018, "edge");
    rearWarning(t, e + 0.009, -0.08, 3.52);
  });
  m.scope("cab roof", () => {
    // the raised ventilator, the gutters high on the shoulders and the pipe that drains each
    t.box("roof", x0 + 0.3, x1 - 0.35, 3.88, 3.965, -0.42, 0.42);
    for (const s of [-1, 1]) {
      t.sideBox("fitting", s, x0 - 0.1, x1 + 0.1, 3.665, 3.7, 1.2, 1.27);
      pipe(t, "fitting", [[12.05, 3.67, s * 1.27], [12.1, 3.52, s * 1.36], [12.1, 3.3, s * 1.41], [12.1, 1.72, s * 1.41]], 0.018, 5);
    }
  });
  m.scope("cab footplate", () => {
    for (const s of [-1, 1]) {
      t.sideBox("fitting", s, 11.75, 12.3, 1.2, 1.24, 1.0, 1.36);
      // the handrail stands free of the gutter: from under the eaves down past the footplate
      pipe(t, "handrail", [[12.2, 3.02, s * 1.375], [12.2, 3.02, s * 1.43], [12.2, 1.5, s * 1.43], [12.06, 1.14, s * 1.4], [12.04, 0.72, s * 1.33]], 0.02, 5);
      // the injector and its valves hung under the footplate
      t.cylZ("fitting", 11.3, 1.42, Math.min(s * 0.98, s * 1.26), Math.max(s * 0.98, s * 1.26), 0.14, 8);
      t.sideBox("fitting", s, 11.42, 11.56, 1.3, 1.62, 1.06, 1.24);
    }
  });
}

/** The engine as drawn. */
export function dt668Spec(): LocoSpec {
  return {
    title: "TRA DT650", palette: dtPalette(), heads: [0, ENGINE],
    beams: { front: false, rear: false },
    chimney: { x: 1.86, top: CHIMNEY.top, r: 0.236, base: 3.3 },
    volumes: [casing("standard")],
    frame: { x0: 0.98, x1: 12.2, top: 1.6 },
    cab: { x0: CAB.x0, x1: CAB.x1, half: CAB_HALF, roofY: 3.6, windows: [] },
    bogies: [{ x0: 0.5, x1: 1.2, y: 0.55 }, { x0: 9.6, x1: 10.55, y: 0.6 }],
    ownTruckFrames: true, drawOnTruckFrame: dtTruck,
    gear: d51Gear(),
    extras: (t) => {
      boiler(t);
      boilerFittings(t);
      runningBoard(t, LOOK, false, BOARD);
      deflectors(t);
      frontDeck(t);
      pilot(t);
      feedwaterPump(t, LOOK.hump[1] + 0.2, "edge");
      compressor(t);
      for (const s of [-1, 1]) {
        underBoard(t, s, "standard", CAB.x0, false);
        // the drum behind the pumps shows its foot
        t.m.cap("fitting", ngon(8, 0.1, 0, t.X(9.32), s * 1.12), 1.35, false);
      }
      cab(t);
    },
  };
}

/** The engine as the distant model's adapter (lodSteam.ts) reads it: the D51's, with this cab, board and paint. */
export function dt668Lod(): LocoSpec {
  const far = d51Lod("standard");
  return {
    ...far, title: "TRA DT650", palette: dtPalette(),
    boiler: { ...far.boiler!, x1: CAB.x0 },
    runningBoard: { ...far.runningBoard!, profile: board(LOOK), half: BOARD },
    chimney: { ...far.chimney!, top: CHIMNEY.top },
    deflectors: { ...far.deflectors!, z: DEFLECTOR + 0.022 },
    cab: { x0: CAB.x0, x1: CAB.x1, half: CAB_HALF, roofY: 3.6, windows: [WIN] },
  };
}
