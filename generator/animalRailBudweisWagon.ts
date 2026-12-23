// The goods wagon of the Budweis-Linz horse railway (animalRail.ts registers it;
// docs/models/animal-drawn-vehicles.md): the salt wagon rebuilt at Kerschbaum.
//
// Measured from assets/animal-rail-budweis-wagon: the cameras of the two Kerschbaum photographs
// (three-quarter and head on) solved together from the wheels, sills, rails and beams, scaled by the
// 1106 mm gauge, to about 3 px:
//   wheels 0.90 m, 12 spokes, axles 1.08 m apart (0.18 m between the tyres), the hub 0.085 m proud;
//   sills 3.67 m long, 1.68 m over their faces, 1.145-1.27 m up; the end beams 0.05 m behind their ends;
//   eleven stakes a side, 0.334 m apart, standing out of the sill and leaning 10 degrees outward to a
//   round rail 1.63 m up, two wide boards inside them; the ends open but for one iron bar;
//   two cross beams at x 0.69 whose ends show under the sills, on two longitudinal beams 2.22 m long just
//   inside the wheels, on a double bolster over each axle with a pair of axle guards;
//   the brake lever: its grip at the corner (x 1.69, 1.08 m up), through an iron loop under the sill, over the
//   front wheel, then bent down to a block between the wheels.
// The salt wagon at Maxlhaid (bare timber, no boards) shows the same parts without load and sheet.
//
// The prototype's gauge is 1106 mm. The game has one track (docs/models/loading-gauge.md), whose wheels stand
// 0.16 m further out a side: everything over and between them is set out by about 0.12 m (`OUT`), so the
// body still overhangs the wheels as it does in the photographs.
//
// Axes as animalRail.ts: metres, +X forward, +Y up, +Z right, the treads on y 0.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon, type MaterialSpec, type Ring, type Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { TAU } from "./characterKit.ts";
import { lodBlock, lodPolygon, lodWheel } from "./lodKit.ts";

export const WAGON_PALETTE: Record<string, MaterialSpec> = {
  tyre: { color: "#2f2d2b", metallic: 0.25, roughness: 0.55 },
  felloe: { color: "#4b443c", roughness: 0.85 },
  spoke: { color: "#6b675d", roughness: 0.85 },
  hub: { color: "#3f3a34", roughness: 0.85 },
  iron: { color: "#232426", metallic: 0.15, roughness: 0.6 },
  sill: { color: "#87857c", roughness: 0.9 },
  sillSeam: { color: "#55534d", roughness: 0.95 },
  stake: { color: "#74716a", roughness: 0.9 },
  sideBoard: { color: "#643e26", roughness: 0.85 },
  deck: { color: "#5d4a38", roughness: 0.9 },
  deckDark: { color: "#51402f", roughness: 0.9 },
  bolster: { color: "#4a453d", roughness: 0.9 },
  beam: { color: "#38332d", roughness: 0.9 },
  beamDark: { color: "#2a2622", roughness: 0.9 },
};

const R = 0.45;
export const WAGON_WHEEL_D = 2 * R;
const AXLE_X = 0.541;
/** How far the body is set out for the game's gauge. */
const OUT = 0.12;
/** The wheel: its flange's inner face, the tread's, the outer one, past the outer edge of the game's rail head. */
const WHEEL_Z = [0.665, 0.6875, 0.7925] as const;

const SILL_X = 1.834;
const SILL_Z = 0.841 + OUT;
const SILL_IN = SILL_Z - 0.105;
const SILL_FOOT = 1.145;
const SILL_TOP = 1.275;
const DECK_TOP = 1.268;
const DECK_X = 1.785;

/** The stakes: their number a side, pitch, and the middle of their section where they leave the sill. */
const STAKES = 11;
const PITCH = 0.334;
const STAKE_Z = SILL_Z - 0.05;
const LEAN = 0.18;
const RAIL_Y = 1.627;
const RAIL_X = 1.8;
const RAIL_R = 0.047;
/** The middle of the stakes at the height y, they lean outward. */
const stakeZ = (y: number): number => STAKE_Z + LEAN * (y - SILL_TOP);
const RAIL_Z = stakeZ(RAIL_Y);

const CROSS_X = 0.69;
const CROSS_Z = SILL_Z + 0.025;
const BEAM_X = 1.11;
const BEAM_Z = [0.5, 0.625] as const;
const BEAM_Y = [0.885, 1.035] as const;

/** The pin the traces hook on (the size over couplings is twice its x). */
export const WAGON_HITCH: Vec3 = [1.91, 0.88, 0];

/** Round iron along a line of points. */
function rods(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n: number): void {
  for (let i = 0; i + 1 < pts.length; i++) m.rod(mat, pts[i]!, pts[i + 1]!, r, n);
}

/** One wheel on the side s: an iron tyre and flange on a wooden rim, twelve flat spokes, the turned hub. */
function wheel(m: MeshBuilder, x: number, s: number): void {
  const n = 24;
  const [zf, zi, zo] = WHEEL_Z;
  // the flange no deeper than the tread: nothing below the rail head
  m.tube("tyre", "z", x, R, R, R - 0.05, ...side(s, zf, zi), n);
  m.tube("tyre", "z", x, R, R, R - 0.02, ...side(s, zi, zo), n);
  m.tube("felloe", "z", x, R, R - 0.02, R - 0.082, ...side(s, zi, zo - 0.006), n);
  m.scope("spokes", () => {
    const [z0, z1] = side(s, zi + 0.012, zi + 0.052);
    for (let k = 0; k < 12; k++) {
      const a = (TAU * (k + 0.5)) / 12;
      const at = (r: number, h: number): [number, number] => [x + r * Math.cos(a) - h * Math.sin(a), R + r * Math.sin(a) + h * Math.cos(a)];
      const sec: Ring = [at(0.07, -0.026), at(0.375, -0.02), at(0.375, 0.02), at(0.07, 0.026)];
      m.sweep("spoke", "z", sec, z0, sec, z1);
    }
  });
  m.scope("hub", () => {
    const wide = ngon(12, 0.1, 0, x, R);
    const slim = ngon(12, 0.086, 0, x, R);
    const [b0, b1] = side(s, zf - 0.02, zo - 0.01);
    m.sweep("hub", "z", wide, b0, wide, b1);
    const [n0, n1] = side(s, zo - 0.01, zo + 0.07);
    m.sweep("hub", "z", s > 0 ? wide : slim, n0, s > 0 ? slim : wide, n1);
    // the iron band round the nose, the axle's end and its nut
    m.tube("iron", "z", x, R, 0.096, 0.07, ...side(s, zo + 0.05, zo + 0.078), 12);
    const nut = ngon(6, 0.045, 0, x, R);
    const [c0, c1] = side(s, zo + 0.065, zo + 0.098);
    m.sweep("iron", "z", nut, c0, nut, c1);
  });
}

function wheelset(m: MeshBuilder, name: string, x: number): void {
  m.spin(name, [x, R, 0], () => m.scope("wheelset", () => {
    const axle = ngon(12, 0.058, 0, x, R);
    m.sweep("iron", "z", axle, -0.66, axle, 0.66);
    for (const s of [-1, 1]) m.scope(s > 0 ? "right wheel" : "left wheel", () => wheel(m, x, s));
  }));
}

/** The timber under the deck: cross beams, longitudinal beams, a double bolster and the axle guards at each axle. */
function underframe(m: MeshBuilder): void {
  m.scope("cross beams", () => {
    for (const x of [-CROSS_X, CROSS_X]) {
      block(m, "beam", x - 0.064, x + 0.064, BEAM_Y[1] - 0.005, SILL_FOOT + 0.005, -CROSS_Z + 0.03, CROSS_Z - 0.03);
      // the weathered ends under the sills
      for (const s of [-1, 1]) block(m, "sill", x - 0.066, x + 0.066, BEAM_Y[1] - 0.007, SILL_FOOT, ...side(s, CROSS_Z - 0.03, CROSS_Z));
    }
  });
  m.scope("longitudinal beams", () => {
    for (const s of [-1, 1]) {
      block(m, "beam", -BEAM_X, BEAM_X, BEAM_Y[0], BEAM_Y[1], ...side(s, BEAM_Z[0], BEAM_Z[1]));
      // the bearers on them that the deck lies on, between the cross beams
      block(m, "beamDark", -CROSS_X + 0.06, CROSS_X - 0.06, BEAM_Y[1] - 0.005, 1.205, ...side(s, BEAM_Z[0] + 0.01, BEAM_Z[1] - 0.01));
      // iron bands round their ends
      for (const e of [-1, 1]) block(m, "iron", ...side(e, BEAM_X - 0.09, BEAM_X - 0.05), BEAM_Y[0] - 0.008, BEAM_Y[1] + 0.008, ...side(s, BEAM_Z[0] - 0.008, BEAM_Z[1] + 0.008));
    }
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front bolster" : "rear bolster", () => {
    const x = e * AXLE_X;
    block(m, "bolster", x - 0.1, x + 0.1, 0.77, BEAM_Y[0] + 0.012, -0.64, 0.64);
    block(m, "beamDark", x - 0.09, x + 0.09, 0.67, 0.76, -0.63, 0.63);
    // the packing between the two
    for (const z of [-0.45, 0, 0.45]) block(m, "beamDark", x - 0.07, x + 0.07, 0.755, 0.775, z - 0.1, z + 0.1);
    for (const s of [-1, 1]) {
      // the axle guard: a block astride the axle between iron plates
      block(m, "beamDark", x - 0.085, x + 0.085, 0.36, 0.675, ...side(s, 0.46, 0.55));
      block(m, "iron", x - 0.1, x + 0.1, 0.38, 0.52, ...side(s, 0.448, 0.562));
    }
    // the plate and eye of the draw iron
    block(m, "iron", ...side(e, AXLE_X + 0.09, AXLE_X + 0.125), 0.82, 0.93, -0.12, 0.12);
  });
  m.scope("ties", () => {
    // from guard to guard between the axles
    for (const s of [-1, 1]) block(m, "beamDark", -AXLE_X + 0.08, AXLE_X - 0.08, 0.52, 0.64, ...side(s, 0.47, 0.54));
  });
}

/** The deck between two sills, the end beams under its boards' ends, the ironwork on the sills. */
function deck(m: MeshBuilder): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right sill" : "left sill", () => {
    block(m, "sill", -SILL_X, SILL_X, SILL_FOOT, SILL_TOP, ...side(s, SILL_IN, SILL_Z));
    block(m, "sillSeam", -SILL_X + 0.1, SILL_X - 0.1, 1.213, 1.218, ...side(s, SILL_Z, SILL_Z + 0.002));
    for (const e of [-1, 1]) {
      block(m, "iron", ...side(e, 1.735, 1.775), SILL_FOOT - 0.006, SILL_TOP + 0.006, ...side(s, SILL_Z - 0.05, SILL_Z + 0.008));
      for (const x of [1.63, 0.668]) {
        // a spade-shaped foot below each stake iron
        const z = s * (SILL_Z + 0.01);
        const foot: Vec3[] = [[e * x, 1.155, z], [e * x + 0.034, 1.205, z], [e * x + 0.016, 1.26, z], [e * x - 0.016, 1.26, z], [e * x - 0.034, 1.205, z]];
        m.slab("iron", foot, [0, 0, -s * 0.014]);
      }
    }
  });
  m.scope("boards", () => {
    const n = 8;
    const w = (2 * SILL_IN) / n;
    for (let k = 0; k < n; k++) {
      const z = -SILL_IN + k * w;
      block(m, k % 2 ? "deckDark" : "deck", -DECK_X, DECK_X, 1.232, DECK_TOP, z + 0.003, z + w - 0.003);
    }
    block(m, "beamDark", -DECK_X + 0.09, DECK_X - 0.09, 1.2, 1.233, -SILL_IN, SILL_IN);
  });
  for (const e of [-1, 1]) block(m, "sill", ...side(e, 1.69, DECK_X - 0.006), 1.152, 1.236, -SILL_IN, SILL_IN);
}

/** One side: the leaning stakes, their irons, the two boards inside them, the round rail on top. */
function flank(m: MeshBuilder, s: number): void {
  // a flat piece leaning with the stakes: x0..x1, y0..y1, its outer face `off` from their middle, t thick
  const lean = (mat: string, x0: number, x1: number, y0: number, y1: number, off: number, t: number): void => {
    const [a, b] = [s * (stakeZ(y0) + off), s * (stakeZ(y1) + off)];
    m.slab(mat, [[x0, y0, a], [x1, y0, a], [x1, y1, b], [x0, y1, b]], [0, 0, -s * t]);
  };
  m.scope("stakes", () => {
    for (let k = 0; k < STAKES; k++) {
      const x = (k - (STAKES - 1) / 2) * PITCH;
      lean("stake", x - 0.05, x + 0.05, SILL_TOP - 0.02, RAIL_Y, 0.03, 0.055);
    }
  });
  m.scope("stake irons", () => {
    for (const x of [-1.63, -0.668, 0.668, 1.63]) lean("iron", x - 0.018, x + 0.018, SILL_TOP - 0.02, RAIL_Y, 0.04, 0.02);
  });
  m.scope("side boards", () => {
    lean("sideBoard", -1.71, 1.71, SILL_TOP + 0.006, 1.442, -0.027, 0.024);
    lean("sideBoard", -1.71, 1.71, 1.454, 1.6, -0.027, 0.024);
    // the shadow in the joint
    lean("beamDark", -1.705, 1.705, 1.436, 1.46, -0.035, 0.008);
  });
  m.scope("rail", () => {
    const pole = ngon(10, RAIL_R, 0, s * RAIL_Z, RAIL_Y);
    m.sweep("stake", "x", pole, -RAIL_X, pole, RAIL_X);
    for (const e of [-1, 1]) m.tube("iron", "x", s * RAIL_Z, RAIL_Y, RAIL_R + 0.007, RAIL_R - 0.007, ...side(e, RAIL_X - 0.03, RAIL_X + 0.008), 10);
  });
}

/** One end, drawn at +x: the bar between the rails, the stays under the deck, the draw iron and the chain it hangs on. */
function end(m: MeshBuilder): void {
  m.scope("end bar", () => {
    block(m, "iron", 1.735, 1.76, RAIL_Y - 0.03, RAIL_Y + 0.026, -RAIL_Z + 0.03, RAIL_Z - 0.03);
  });
  m.scope("stays", () => {
    for (const s of [-1, 1]) m.rod("iron", [1.72, 1.16, s * 0.82], [BEAM_X - 0.03, 0.99, s * (BEAM_Z[1] - 0.02)], 0.016, 6);
  });
  m.scope("draw iron", () => {
    const [px, py] = WAGON_HITCH;
    m.rod("iron", [AXLE_X + 0.11, py, 0], [px, py, 0], 0.022, 8);
    m.rod("iron", [px, py + 0.055, 0], [px, py - 0.055, 0], 0.02, 8);
  });
  m.scope("chain", () => {
    const x = 1.803;
    block(m, "iron", DECK_X - 0.01, x + 0.012, 1.19, 1.212, -0.02, 0.02);
    // six long links, each a quarter turn from the last
    const h = 0.055;
    for (let k = 0; k < 6; k++) {
      const top = 1.198 - k * (h - 0.004);
      const w = 0.015;
      const u: Vec3 = k % 2 ? [w, 0, 0] : [0, 0, w];
      const ring: Vec3[] = [[x - u[0], top - 0.008, -u[2]], [x, top, 0], [x + u[0], top - 0.008, u[2]], [x + u[0], top - h + 0.008, u[2]], [x, top - h, 0], [x - u[0], top - h + 0.008, -u[2]]];
      for (let i = 0; i < ring.length; i++) m.rod("iron", ring[i]!, ring[(i + 1) % ring.length]!, 0.0055, 4, false);
    }
  });
}

/** The brake on the left side: the long bent lever, the loop it runs in and the block between the wheels. */
function brake(m: MeshBuilder): void {
  m.scope("lever", () => {
    rods(m, "iron", [
      [1.70, 1.09, -1.13], [1.63, 1.015, -1.125], [1.25, 0.985, -1.05], [0.94, 0.955, -0.85],
      [0.24, 0.85, -0.822], [0.13, 0.79, -0.822], [0.05, 0.62, -0.822], [0.02, 0.3, -0.822],
    ], 0.021, 8);
    // the pivot out of the longitudinal beam
    block(m, "iron", 0.18, 0.26, 0.8, 0.96, -0.655, -0.62);
    m.rod("iron", [0.22, 0.846, -0.63], [0.22, 0.846, -0.86], 0.018, 8);
  });
  m.scope("loop", () => {
    const x = 1.23;
    block(m, "iron", x - 0.02, x + 0.02, 0.945, 1.25, -SILL_Z - 0.022, -SILL_Z);
    block(m, "iron", x - 0.02, x + 0.02, 0.93, 0.95, -1.12, -SILL_Z);
    block(m, "iron", x - 0.02, x + 0.02, 0.93, 1.13, -1.135, -1.115);
    m.rod("iron", [x, 1.12, -1.125], [x - 0.02, 1.18, -1.16], 0.012, 6);
  });
  m.scope("block", () => {
    // wedge-shaped between the two tyres
    const sec: Ring = [[-0.07, 0.3], [0.07, 0.3], [0.066, 0.45], [0.09, 0.66], [-0.09, 0.66], [-0.066, 0.45]];
    const lower: Ring = [sec[0]!, sec[1]!, sec[2]!, sec[5]!];
    const upper: Ring = [sec[5]!, sec[2]!, sec[3]!, sec[4]!];
    for (const q of [lower, upper]) m.sweep("beam", "z", q, -0.81, q, -0.69);
  });
}

export function budweisWagonBody(m: MeshBuilder): void {
  m.scope("running gear", () => {
    wheelset(m, "wheelset-1", AXLE_X);
    wheelset(m, "wheelset-2", -AXLE_X);
    m.scope("underframe", () => underframe(m));
    m.scope("brake", () => brake(m));
  });
  m.scope("deck", () => deck(m));
  m.scope("right side", () => flank(m, 1));
  m.scope("left side", () => flank(m, -1));
  m.scope("front end", () => end(m));
  m.scope("rear end", () => m.turned(0, () => end(m)));
}

export function budweisWagonLod(m: MeshBuilder): void {
  lodBlock(m, -SILL_X, SILL_X, SILL_FOOT, SILL_TOP, -SILL_Z, SILL_Z, { side: "sill", top: "deck", bottom: "beamDark" });
  for (const s of [-1, 1]) {
    const [z0, z1] = [s * stakeZ(SILL_TOP), s * stakeZ(RAIL_Y)];
    const face = (mat: string, x0: number, x1: number, d: number, n: number): void => {
      lodPolygon(m, mat, [[x0, SILL_TOP, z0 + d], [x1, SILL_TOP, z0 + d], [x1, RAIL_Y, z1 + d], [x0, RAIL_Y, z1 + d]], [0, 0, n]);
    };
    face("sideBoard", -1.71, 1.71, -s * 0.03, -s);
    face("sideBoard", -1.71, 1.71, -s * 0.02, s);
    // every stake, a strip each
    for (let k = 0; k < STAKES; k++) {
      const x = (k - (STAKES - 1) / 2) * PITCH;
      face("stake", x - 0.05, x + 0.05, s * 0.03, s);
    }
    lodBlock(m, -RAIL_X, RAIL_X, RAIL_Y - 0.04, RAIL_Y + 0.04, ...side(s, RAIL_Z - 0.04, RAIL_Z + 0.04), { side: "stake", bottom: "stake" });
    lodBlock(m, -BEAM_X, BEAM_X, BEAM_Y[0], BEAM_Y[1], ...side(s, BEAM_Z[0], BEAM_Z[1]), { side: "beam", bottom: "beam" });
  }
  for (const e of [-1, 1]) {
    lodBlock(m, ...side(e, 1.735, 1.76), RAIL_Y - 0.03, RAIL_Y + 0.026, -RAIL_Z, RAIL_Z, { side: "iron", bottom: "iron" });
    lodBlock(m, ...side(e, CROSS_X - 0.064, CROSS_X + 0.064), BEAM_Y[1], SILL_FOOT, -CROSS_Z, CROSS_Z, { side: "beam", top: false });
    lodBlock(m, ...side(e, AXLE_X - 0.1, AXLE_X + 0.1), 0.6, BEAM_Y[0], -0.64, 0.64, { side: "beam", bottom: "beam", top: false });
    lodBlock(m, ...side(e, AXLE_X - 0.08, AXLE_X + 0.08), 0.38, 0.6, -0.55, 0.55, { side: "beamDark", bottom: "beamDark", top: false });
    for (const s of [-1, 1]) lodWheel(m, "felloe", e * AXLE_X, R, ...side(s, WHEEL_Z[0], WHEEL_Z[2]), 10);
  }
}
