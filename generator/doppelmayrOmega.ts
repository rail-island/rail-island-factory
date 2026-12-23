// The Doppelmayr (CWA) Omega IV-10 gondola cabin, drawn for `buildCabin` through the kit's
// `draw` hook (cabinKit.ts, docs/models/world-cabins.md). Axes as the kit's: the rope along x at
// z 0, the door side +z, y up, the guide rail's underside at y 0.
//
// Measured on the photographs in assets/doppelmayr-omega/ (px/m from the 4.45 m between the
// underside and the rope, a datum the game's lines are built to):
// - end, head-on (Disney Skyliner, 178 px/m): the shell is 415 px high and 420 px wide at its widest,
//   45 % up; 300 px at the floor and 292 px at the roof, so the barrel narrows to 0.74 at both. The
//   La Paz cabin narrows the same way seen from its side: the ends are barrels too.
// - the arm (same photograph): a beam 0.36 m over the roof from z -0.5, held by two brackets at z -0.2
//   and +0.2, a quarter turn of 0.52 m radius to z +0.4 on the door side, then up, leaning back in.
// - Yllas (304 px/m): frame 0.15 m wide, ribbed panel to 0.35 m over the floor line, black bar
//   0.90-1.14, bumpers 0.6 m high; the grip's raised roller 0.41 m over the rope.
// The whole cabin is symmetric about the rope in its extents (the game recentres it on them): the
// corner bumpers are its widest points, the boarding step and the ski racks stay inside them.

import type { MaterialSpec, MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { bar, disc, roundRect } from "./cableCabins.ts";
import { lodBlock, LOD_GLASS, lodPolygon } from "./lodKit.ts";
import { strokeText } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** The heights the cabin is drawn to, metres: the rope and the sill are the game's datums. */
export const OMEGA = { rope: 4.45, sill: 0.4, floor: 0.16, roof: 2.48, top: 0.415, hx: 1.1, hz: 1.08 } as const;

/** What one colour's cabins carry, as photographed: Yllas (red), La Paz (orange), the Skyliner (green, blue). */
export interface OmegaFit {
  /** The pane below the waist bar: glass, or a panel in the body colour with a white line. */
  low: "glass" | "panel";
  /** The Yllas emblem and lettering on the ends, and the ski racks on the door leaves. */
  resort?: boolean;
  number?: string;
  /** La Paz: the solar panels on the roof over both ends, the T of Mi Teleferico. */
  solar?: boolean;
}

/** The barrel: half width by height, as a fraction of the widest. */
const BARREL: ReadonlyArray<readonly [number, number]> = [
  [0.16, 0.745], [0.35, 0.815], [0.55, 0.882], [0.75, 0.94], [0.95, 0.978], [1.15, 0.997], [1.35, 1],
  [1.6, 0.985], [1.85, 0.948], [2.1, 0.888], [2.3, 0.822], [2.48, 0.75],
];
const barrel = (y: number): number => {
  for (let i = 0; i + 1 < BARREL.length; i++) {
    const [y0, v0] = BARREL[i]!;
    const [y1, v1] = BARREL[i + 1]!;
    if (y <= y1) return v0 + ((v1 - v0) * (y - y0)) / (y1 - y0);
  }
  return BARREL[BARREL.length - 1]![1];
};
/** Half length and half width of the frame at height y. */
export const omegaHalf = (y: number): [number, number] => [OMEGA.hx * barrel(y), OMEGA.hz * barrel(y)];

/** The corner posts: their width on each face, the corner's radius, and how deep they stand. */
const POST = 0.14;
const DEPTH = 0.07;

type Face = "+x" | "-x" | "+z" | "-z";
const FACES: readonly Face[] = ["+x", "-x", "+z", "-z"];

/** A point of a face: `u` to the right as read from outside, height y, `out` metres proud of the frame. */
function at(f: Face, u: number, y: number, out: number): Vec3 {
  const [hx, hz] = omegaHalf(y);
  switch (f) {
    case "+x": return [hx + out, y, -u];
    case "-x": return [-hx - out, y, u];
    case "+z": return [u, y, hz + out];
    case "-z": return [-u, y, -hz - out];
  }
}
const normal = (f: Face): Vec3 => (f === "+x" ? [1, 0, 0] : f === "-x" ? [-1, 0, 0] : f === "+z" ? [0, 0, 1] : [0, 0, -1]);
/** Half the opening between a face's corner posts at height y. */
const opening = (f: Face, y: number): number => omegaHalf(y)[f === "+x" || f === "-x" ? 1 : 0] - POST;

const heights = (y0: number, y1: number): number[] => [y0, ...BARREL.map(([y]) => y).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6), y1];

/** A closed strip on a face that follows its curve, from `back` to `out`; u edges fixed or by height. */
function strip(m: MeshBuilder, mat: string, f: Face, u0: number | ((y: number) => number), u1: number | ((y: number) => number), y0: number, y1: number, out: number, back = -0.05): void {
  const e = (u: number | ((y: number) => number), y: number): number => (typeof u === "number" ? u : u(y));
  const ys = heights(y0, y1);
  for (let i = 0; i + 1 < ys.length; i++) {
    const [a, b] = [ys[i]!, ys[i + 1]!];
    const p = (u: typeof u0, y: number, o: number): Vec3 => at(f, e(u, y), y, o);
    m.quad(mat, p(u0, a, out), p(u1, a, out), p(u1, b, out), p(u0, b, out));
    m.quad(mat, p(u1, a, out), p(u1, a, back), p(u1, b, back), p(u1, b, out));
    m.quad(mat, p(u0, a, back), p(u0, a, out), p(u0, b, out), p(u0, b, back));
  }
  const q = (u: typeof u0, y: number, o: number): Vec3 => at(f, e(u, y), y, o);
  m.quad(mat, q(u0, y1, out), q(u1, y1, out), q(u1, y1, back), q(u0, y1, back));
  m.quad(mat, q(u0, y0, back), q(u1, y0, back), q(u1, y0, out), q(u0, y0, out));
}

/** The section of a corner post (or its bumper) for the +x +z corner: flush faces, a round corner, a chamfered back. */
function postRing(y: number, sx: number, sz: number, out: number, w: number, depth: number): Ring {
  const [hx, hz] = omegaHalf(y);
  const [X, Z] = [hx + out, hz + out];
  const r = 0.09;
  const pts: Ring = [];
  for (let i = 0; i <= 4; i++) {
    const t = (i / 4) * (Math.PI / 2);
    pts.push([X - r + r * Math.cos(t), Z - r + r * Math.sin(t)]);
  }
  pts.push([hx - w, Z], [hx - w, hz - depth], [hx - depth, hz - w], [X, hz - w]);
  const ring = pts.map(([x, z]): [number, number] => [sx * x, sz * z]);
  // counter-clockwise seen from above is x toward -z
  return sx * sz > 0 ? ring.reverse() : ring;
}

function lofted(m: MeshBuilder, mat: string, rings: ReadonlyArray<readonly [number, Ring]>): void {
  m.cap(mat, rings[0]![1], rings[0]![0], false);
  for (let i = 0; i + 1 < rings.length; i++) m.loft(mat, rings[i]![1], rings[i]![0], rings[i + 1]![1], rings[i + 1]![0], i + 2 === rings.length);
}

/** Lettering on a face, following its curve. */
function letters(m: MeshBuilder, mat: string, f: Face, text: string, mid: number, y: number, h: number, w: number, gap: number, stroke: number, out: number): void {
  const width = text.length * w + (text.length - 1) * gap;
  const pts = strokeText(text, mid - width / 2, y, h, w, gap, false, stroke).map(([u, v]) => at(f, u, v, out));
  m.facets(mat, pts, normal(f));
}

const LOW = 0.53; // the lower pane's foot, over the ribbed panel
const BAR: readonly [number, number] = [0.9, 1.14]; // the black waist bar
const HEAD = 2.36; // the panes' head

function shellFaces(m: MeshBuilder, fit: OmegaFit): void {
  const { floor, roof } = OMEGA;
  for (const f of FACES) m.scope(`face ${f}`, () => {
    const u1 = (y: number): number => opening(f, y) + 0.02;
    const u0 = (y: number): number => -u1(y);
    const glazed = -0.018;
    // the frame's foot and head, and the ribbed panel between the foot and the panes
    strip(m, "body", f, u0, u1, floor, 0.235, 0);
    // narrower than its slats, so that their side walls never share a plane
    strip(m, "groove", f, (y) => u0(y) + 0.006, (y) => u1(y) - 0.006, 0.235, LOW, -0.026);
    for (let i = 0; i < 4; i++) strip(m, "panel", f, u0, u1, 0.262 + i * 0.066, 0.306 + i * 0.066, -0.005, -0.04);
    // the town cabins have a black band under the frame's head (the vent flaps)
    const head = fit.resort || f === "+z" ? HEAD : 2.19;
    if (head < HEAD) strip(m, "bar", f, u0, u1, head, HEAD, -0.008);
    const end = f === "+x" || f === "-x";
    if (fit.low === "panel") {
      strip(m, "body", f, u0, u1, LOW, 0.98, -0.01);
      strip(m, "white", f, u0, u1, 0.98, 1.05, -0.01);
      strip(m, "body", f, u0, u1, 1.05, 1.1, -0.01);
      strip(m, "glass", f, u0, u1, 1.1, head, glazed);
    } else if (end) {
      strip(m, "dimGlass", f, u0, u1, LOW, BAR[0], glazed);
      strip(m, "bar", f, u0, u1, BAR[0], BAR[1], -0.006);
      strip(m, "glass", f, u0, u1, BAR[1], head, glazed);
    } else {
      strip(m, "side", f, u0, u1, LOW, BAR[1], glazed);
      strip(m, "glass", f, u0, u1, BAR[1], head, glazed);
    }
    strip(m, "body", f, u0, u1, HEAD, roof, 0);
  });
  m.scope("corner posts", () => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) lofted(m, "body", BARREL.map(([y]) => [y, postRing(y, sx, sz, 0.006, POST, DEPTH)] as const));
  });
  m.scope("bumpers", () => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      lofted(m, "rubber", ([[0.93, 0.012, 0.15], [0.98, 0.038, 0.19], [1.35, 0.045, 0.2], [1.5, 0.038, 0.19], [1.56, 0.012, 0.15]] as const)
        .map(([y, out, w]) => [y, postRing(y, sx, sz, out, w, 0.03)] as const));
    }
  });
}

/** The two plug-door leaves: black frames proud of the side, two window bars, the hinged meeting rubbers. */
function doors(m: MeshBuilder, fit: OmegaFit): void {
  const [y0, y1] = [0.42, 2.33];
  const f: Face = "+z";
  for (const s of [-1, 1]) m.scope(s > 0 ? "right leaf" : "left leaf", () => {
    const u = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
    const leaf = fit.low === "panel" ? "body" : "frame";
    const low = fit.low === "panel" ? "body" : "side";
    strip(m, low, f, ...u(0.07, 0.55), y0 + 0.05, BAR[1], 0.012);
    strip(m, "glass", f, ...u(0.07, 0.55), BAR[1], y1 - 0.06, 0.008);
    strip(m, leaf, f, ...u(0.012, 0.07), y0, y1, 0.03, -0.052);
    strip(m, leaf, f, ...u(0.55, 0.61), y0, y1, 0.03, -0.052);
    strip(m, leaf, f, ...u(0.07, 0.55), y0, y0 + 0.05, 0.03);
    strip(m, leaf, f, ...u(0.07, 0.55), y1 - 0.06, y1, 0.03);
    strip(m, leaf, f, ...u(0.068, 0.552), BAR[1] - 0.02, BAR[1] + 0.04, 0.026);
    strip(m, leaf, f, ...u(0.068, 0.552), 1.68, 1.72, 0.026);
    // the black rubber round the leaf, against the fixed pane
    strip(m, "frame", f, ...u(0.61, 0.635), y0, y1, 0.012);
    if (fit.resort) m.scope("ski rack", () => {
      const [x0, x1] = u(0.08, 0.56);
      const sec: Ring = [[0.9, 0.5], [1.06, 0.5], [1.12, 0.93], [1.04, 0.93]];
      m.sweep("rack", "x", sec, x0, sec, x1);
      for (const x of [x0 + 0.16, x0 + 0.32]) bar(m, "frame", [x, 0.52, 1.0615], [x, 0.92, 1.1175], 0.004);
      block(m, "frame", x0 + 0.03, x1 - 0.03, 0.9, 0.935, 1.085, 1.108);
    });
  });
  m.scope("meeting rubber", () => strip(m, "rubber", f, -0.012, 0.012, y0, y1, 0.018));
  m.scope("door track", () => strip(m, "frame", f, -0.62, 0.62, 2.335, 2.4, 0.03));
}

/** Under the floor: the pan with its drain holes, the boarding step on the door side, the guide rail on the other. */
function underside(m: MeshBuilder): void {
  const [hx, hz] = omegaHalf(OMEGA.floor);
  m.scope("pan", () => {
    const upper = roundRect(hx - 0.02, hz - 0.02, 0.08, 3);
    const lower = roundRect(hx - 0.1, hz - 0.1, 0.06, 3);
    m.loft("body", lower, 0.11, upper, OMEGA.floor + 0.01, false);
    m.cap("body", lower, 0.11, false);
    for (const sz of [-1, 1]) for (let i = 0; i < 7; i++) {
      const c: [number, number] = [-0.54 + i * 0.18, sz * (hz - 0.2)];
      m.cap("frame", Array.from({ length: 6 }, (_, k): [number, number] => [c[0] + 0.03 * Math.cos((k * Math.PI) / 3), c[1] - 0.03 * Math.sin((k * Math.PI) / 3)]), 0.106, false);
    }
  });
  m.scope("boarding step", () => {
    const s = OMEGA.sill;
    const slab = (hw: number, z1: number, c: number): Ring => [[-hw, 0.8], [-hw, z1 - c], [-hw + c, z1], [hw - c, z1], [hw, z1 - c], [hw, 0.8]];
    lofted(m, "rubber", [[0.25, slab(0.6, 1.07, 0.1)], [0.28, slab(0.63, 1.1, 0.12)], [s - 0.03, slab(0.63, 1.1, 0.12)], [s - 0.008, slab(0.61, 1.085, 0.12)]]);
    for (const z of [0.93, 1.02]) block(m, "steel", -0.5, 0.5, s - 0.03, s, z, z + 0.035);
    // its carrier and the door's closing gear under the floor's edge
    block(m, "frame", -0.5, 0.5, 0.13, 0.26, 0.74, 0.98);
    for (const x of [-0.42, 0.42]) block(m, "dark", x - 0.05, x + 0.05, 0.1, 0.27, 0.66, 1.03);
  });
  m.scope("guide rail", () => {
    const path: Vec3[] = [[-0.74, 0.14, -0.7], [-0.8, 0.05, -0.84], [-0.72, 0.017, -0.9], [0.72, 0.017, -0.9], [0.8, 0.05, -0.84], [0.74, 0.14, -0.7]];
    for (let i = 0; i + 1 < path.length; i++) m.rod("arm", path[i]!, path[i + 1]!, 0.017, 8);
  });
}

function roofGear(m: MeshBuilder, fit: OmegaFit): void {
  const [hx, hz] = omegaHalf(OMEGA.roof);
  const y = OMEGA.roof;
  m.scope("roof", () => {
    const foot = roundRect(hx - 0.02, hz - 0.02, 0.07, 3);
    m.loft("roof", foot, y - 0.01, roundRect(hx - 0.16, hz - 0.16, 0.05, 3), y + 0.06);
  });
  m.scope("suspension", () => {
    const beam: Ring = [[-0.76, y + 0.07], [0.76, y + 0.07], [0.76, y + 0.14], [0.28, y + 0.25], [-0.28, y + 0.25], [-0.76, y + 0.14]];
    for (const s of [-1, 1]) {
      const z = s * 0.63;
      m.sweep("gear", "z", beam, z - 0.05, beam, z + 0.05);
      for (const x of [-0.68, 0.68]) {
        m.prism("dark", roundRectAt(x, z, 0.07), y - 0.02, y + 0.08);
        m.prism("gear", roundRectAt(x, z, 0.06), y + 0.1, y + 0.2);
        m.prism("dark", roundRectAt(x, z, 0.025), y + 0.2, y + 0.24);
      }
    }
    if (fit.solar) for (const s of [-1, 1]) {
      const sec: Ring = [[s * 0.46, y + 0.29], [s * 0.88, y + 0.05], [s * 0.88, y + 0.08], [s * 0.46, y + 0.32]];
      m.sweep("solar", "z", sec, -0.5, sec, 0.5);
    }
    block(m, "gear", -0.13, 0.13, y + 0.09, y + 0.21, -0.6, 0.6);
    block(m, "gear", -0.19, 0.19, y + 0.05, y + 0.28, -0.3, 0.3);
  });
}

const roundRectAt = (x: number, z: number, r: number): Ring => Array.from({ length: 10 }, (_, i): [number, number] => [x + r * Math.cos((i * Math.PI) / 5), z - r * Math.sin((i * Math.PI) / 5)]);

/** The hanger arm's centre line across the rope [z, y], its depth in that plane: beam, quarter turn, upright. */
export const OMEGA_ARM: ReadonlyArray<readonly [z: number, y: number, depth: number]> = [
  [-0.52, 2.93, 0.15], [-0.12, 2.93, 0.18],
  ...Array.from({ length: 7 }, (_, i): [number, number, number] => {
    const t = ((i + 1) / 7) * (Math.PI / 2);
    return [-0.12 + 0.52 * Math.sin(t), 3.45 - 0.52 * Math.cos(t), 0.19];
  }),
  [0.35, 3.9, 0.165], [0.24, 4.34, 0.14],
];

function hangerArm(m: MeshBuilder): void {
  const hw = 0.07; // half its width along the rope
  const c = 0.022;
  // the section square to the path at each point
  const ring = (i: number): Vec3[] => {
    const [z, y, d] = OMEGA_ARM[i]!;
    const p = OMEGA_ARM[Math.max(0, i - 1)]!;
    const q = OMEGA_ARM[Math.min(OMEGA_ARM.length - 1, i + 1)]!;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [nz, ny] = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
    const h = d / 2;
    return ([[-hw, -h + c], [-hw, h - c], [-hw + c, h], [hw - c, h], [hw, h - c], [hw, -h + c], [hw - c, -h], [-hw + c, -h]] as const)
      .map(([x, o]): Vec3 => [x, y + ny * o, z + nz * o]);
  };
  m.scope("arm", () => {
    const rings = OMEGA_ARM.map((_, i) => ring(i));
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < 8; k++) {
      const j = (k + 1) % 8;
      m.quad("arm", rings[i]![k]!, rings[i]![j]!, rings[i + 1]![j]!, rings[i + 1]![k]!);
    }
    for (const [r, out] of [[rings[0]!, -1], [rings[rings.length - 1]!, 1]] as const) for (let k = 1; k < 7; k++) {
      if (out < 0) m.tri("arm", r[0]!, r[k + 1]!, r[k]!);
      else m.tri("arm", r[0]!, r[k]!, r[k + 1]!);
    }
  });
  m.scope("brackets", () => {
    for (const z of [-0.2, 0.2]) {
      for (const s of [-1, 1]) block(m, "gear", s > 0 ? 0.074 : -0.11, s > 0 ? 0.11 : -0.074, 2.72, 3.06, z - 0.045, z + 0.045);
      block(m, "gear", -0.125, 0.125, 3.045, 3.09, z - 0.055, z + 0.055);
      m.rod("dark", [-0.14, 2.8, z], [0.14, 2.8, z], 0.022, 8);
    }
  });
  m.scope("fittings", () => {
    // the clamps of the door cable on the upright, their stub, and the cable down to the roof
    for (const [y, z] of [[3.5, 0.395], [3.82, 0.358]] as const) block(m, "gear", -0.085, 0.085, y - 0.04, y + 0.04, z - 0.11, z + 0.11);
    m.rod("gear", [0, 3.82, 0.45], [0, 3.84, 0.58], 0.016, 6);
    disc(m, "dark", "z", 0, 3.84, 0.035, 0.55, 0.61, 8);
    const cable: Vec3[] = [[0.09, 3.48, 0.48], [0.1, 3.14, 0.47], [0.1, 2.86, 0.4], [0.12, 2.7, 0.4], [0.14, 2.52, 0.5]];
    for (let i = 0; i + 1 < cable.length; i++) m.rod("frame", cable[i]!, cable[i + 1]!, 0.012, 5);
  });
}

/** The detachable grip: its casting round the rope, tapered rope guides, springs, guide wheels and the two rollers. */
function grip(m: MeshBuilder): void {
  const r = OMEGA.rope;
  m.scope("head", () => {
    disc(m, "gear", "x", 0.23, r - 0.1, 0.1, -0.13, 0.13, 12);
    disc(m, "dark", "x", 0.23, r - 0.1, 0.045, -0.16, 0.16, 8);
  });
  m.scope("casting", () => {
    const sec: Ring = [[-0.07, r - 0.13], [0.2, r - 0.15], [0.25, r - 0.02], [0.17, r + 0.1], [0, r + 0.13], [-0.1, r + 0.06], [-0.1, r - 0.08]];
    m.sweep("grip", "x", sec, -0.27, sec, 0.27);
    // the rope guides that lead the rope over a tower's wheels
    const round = (n: number, h: number, w: number): Ring => Array.from({ length: n }, (_, i): [number, number] => [w * Math.cos((i / n) * 2 * Math.PI), r + h * Math.sin((i / n) * 2 * Math.PI)]);
    for (const s of [-1, 1]) {
      m.sweep("grip", "x", round(10, 0.07, 0.065), s * 0.27, round(10, 0.055, 0.05), s * 0.36);
      m.sweep("grip", "x", round(10, 0.055, 0.05), s * 0.36, round(10, 0.034, 0.034), s * 0.54);
    }
  });
  m.scope("springs", () => {
    for (const [z, y] of [[0.13, r + 0.1], [0.25, r + 0.02]] as const) {
      disc(m, "gear", "x", z, y, 0.055, -0.33, 0.33, 10);
      for (const s of [-1, 1]) disc(m, "dark", "x", z, y, 0.065, s * 0.2 - 0.03, s * 0.2 + 0.03, 10);
    }
  });
  m.scope("guide wheels", () => {
    for (const x of [-0.22, 0.22]) {
      block(m, "gear", x - 0.03, x + 0.03, r - 0.22, r - 0.1, -0.02, 0.03);
      disc(m, "roller", "z", x, r - 0.22, 0.065, -0.1, -0.02, 12);
    }
  });
  m.scope("rollers", () => {
    // the roller out to the door side that runs on the station's rail, and the one on the raised clamping lever
    m.rod("grip", [0, r - 0.05, 0.22], [0, r - 0.05, 0.5], 0.035, 8);
    disc(m, "roller", "z", 0, r - 0.05, 0.08, 0.48, 0.59, 14);
    disc(m, "gear", "z", 0, r - 0.05, 0.03, 0.59, 0.61, 8);
    const top = r + OMEGA.top - 0.07;
    for (const x of [-0.035, 0.035]) m.rod("arm", [x * 2, r + 0.1, 0.12], [x, top, 0.33], 0.022, 6);
    m.rod("grip", [0, top, 0.29], [0, top, 0.36], 0.03, 8);
    disc(m, "roller", "z", 0, top, 0.07, 0.34, 0.44, 12);
  });
}

/** The ends' markings: the cabin's number by the door-side post, and the Yllas emblem over the waist bar. */
function markings(m: MeshBuilder, fit: OmegaFit): void {
  for (const f of ["+x", "-x"] as const) {
    const door = f === "+x" ? -1 : 1; // the door side as read from outside
    if (fit.number) letters(m, "white", f, fit.number, door * 0.72, 1.25, 0.1, 0.06, 0.03, 0.02, -0.013);
    if (fit.solar) {
      // Mi Teleferico's T and its name
      const t = (u0: number, u1: number, v0: number, v1: number): Vec3[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]].map(([u, v]) => at(f, u!, v!, 0));
      m.facets("gear", [...t(-0.13, 0.13, 1.06, 1.12), ...t(-0.035, 0.035, 0.84, 1.06)], normal(f));
      letters(m, "white", f, "MI TELEFERICO", 0, 0.68, 0.05, 0.035, 0.014, 0.01, -0.012);
    }
    if (!fit.resort) continue;
    letters(m, "logo", f, "YLLAS", 0, 0.665, 0.165, 0.16, 0.055, 0.036, -0.012);
    for (const u of [0.185, 0.245]) letters(m, "logo", f, ".", u, 0.868, 0.1, 0.03, 0, 0.034, -0.003);
    // "On Ykkonen" with its umlaut: the lettering has no such glyph, so the dots are drawn as the A's above
    letters(m, "white", f, "ON YKKONEN", 0, 0.575, 0.042, 0.042, 0.024, 0.01, -0.012);
    for (const u of [0.089, 0.109]) letters(m, "white", f, ".", u, 0.6265, 0.026, 0.009, 0, 0.01, -0.012);
    // the orange fell with its yellow slopes
    const fan = (mat: string, out: number, c: [number, number], pts: ReadonlyArray<readonly [number, number]>): void => {
      const tri: Vec3[] = [];
      for (let i = 0; i + 1 < pts.length; i++) for (const [u, v] of [c, pts[i]!, pts[i + 1]!]) tri.push(at(f, u, v, out));
      m.facets(mat, tri, normal(f));
    };
    fan("emblem", -0.0015, [0, 0.93], [[-0.3, 0.915], [-0.25, 1.01], [-0.17, 1.05], [-0.13, 1.13], [-0.04, 1.2], [0.06, 1.15], [0.1, 1.07], [0.2, 1.03], [0.31, 0.915]]);
    fan("yellow", 0.002, [-0.06, 0.985], [[-0.2, 0.96], [-0.13, 1.06], [-0.04, 1.14], [0.02, 1.07], [0.1, 0.96]]);
  }
}

/** A colour darkened to `f` of its channels. */
const shade = (hex: string, f: number): string => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, "0")).join("")}`;

/** The palette's colours by the paint and the fit. */
export function omegaPalette(color: string, name: string, fit: OmegaFit): Record<string, MaterialSpec> {
  const body: MaterialSpec = { color, metallic: 0.2, roughness: 0.35 };
  const black: MaterialSpec = { color: "#17191c", metallic: 0.2, roughness: 0.25 };
  return {
    body,
    roof: { color, metallic: 0.15, roughness: 0.55 },
    // La Paz: only the frame is painted, the ribbed panels are black
    panel: name === "orange" ? black : body,
    groove: { color: name === "orange" ? "#07080a" : shade(color, 0.55), metallic: 0.1, roughness: 0.6 },
    side: fit.resort ? { color: "#83888b", metallic: 0.45, roughness: 0.4 } : black,
    bar: black,
    glass: { color: "#33434f", metallic: 0.3, roughness: 0.08, glass: true },
    dimGlass: { color: "#1b2329", metallic: 0.3, roughness: 0.08, glass: true }, // the pane below the bar, before the seats
    arm: { color: "#c9cdca", metallic: 0.3, roughness: 0.45 },
    gear: { color: "#93989a", metallic: 0.35, roughness: 0.5 },
    grip: { color: "#4a4f54", metallic: 0.45, roughness: 0.45 },
    roller: { color: "#d9d3bd", metallic: 0.05, roughness: 0.6 },
    white: { color: "#f1f2f0", metallic: 0, roughness: 0.5 },
    ...(fit.solar ? { solar: { color: "#aab4be", metallic: 0.4, roughness: 0.25 } } : {}),
    ...(fit.resort ? {
      rack: { color: "#b9bfc2", metallic: 0.5, roughness: 0.35 },
      logo: { color: "#e8281c", metallic: 0, roughness: 0.5 },
      emblem: { color: "#ee7a1b", metallic: 0, roughness: 0.5 },
      yellow: { color: "#f6bf2c", metallic: 0, roughness: 0.5 },
    } : {}),
  };
}

export function drawOmega(m: MeshBuilder, fit: OmegaFit): void {
  m.scope("body", () => {
    shellFaces(m, fit);
    doors(m, fit);
    markings(m, fit);
    underside(m);
  });
  m.scope("roof", () => roofGear(m, fit));
  m.scope("hanger", () => {
    hangerArm(m);
    grip(m);
  });
}

/** The low level: the barrel in four levels with its painted corners, the step, the bent arm and the grip (100 triangles). */
export function drawOmegaLod(m: MeshBuilder, fit: OmegaFit): void {
  const { rope, floor, roof } = OMEGA;
  const low = fit.low === "panel" ? 1.1 : LOW;
  const ys = [floor, low, 1.35, roof];
  const ring = (y: number): Array<[number, number]> => {
    const [x, z] = omegaHalf(y);
    const c = 0.15;
    return [[x, z - c], [x - c, z], [-x + c, z], [-x, z - c], [-x, -z + c], [-x + c, -z], [x - c, -z], [x, -z + c]];
  };
  const p = (y: number, k: number): Vec3 => { const [x, z] = ring(y)[k % 8]!; return [x, y, z]; };
  for (let i = 0; i < 3; i++) for (let k = 0; k < 8; k++) {
    const a = p(ys[i]!, k), b = p(ys[i]!, k + 1);
    lodPolygon(m, k % 2 === 0 ? "body" : i === 0 ? (fit.low === "panel" ? "body" : "panel") : LOD_GLASS, [a, b, p(ys[i + 1]!, k + 1), p(ys[i + 1]!, k)], [a[0] + b[0], 0, a[2] + b[2]]);
  }
  lodPolygon(m, "roof", ring(roof).map(([x, z]): Vec3 => [x, roof, z]), [0, 1, 0]);
  lodPolygon(m, "body", ring(floor).map(([x, z]): Vec3 => [x, floor, z]), [0, -1, 0]);
  lodBlock(m, -0.6, 0.6, 0, OMEGA.sill, 0.76, 1.1, { side: "frame", bottom: "frame" });
  // the arm: a three-sided bar from the roof out to the door side and up to the grip
  const path: ReadonlyArray<readonly [number, number]> = [[-0.05, roof], [0.1, 2.93], [0.4, 3.4], [0.24, rope - 0.1]];
  for (let i = 0; i < 3; i++) {
    const s = ([z, y]: readonly [number, number]): Vec3[] => [[-0.09, y, z - 0.08], [0.09, y, z - 0.08], [0, y, z + 0.1]];
    const [a, b] = [s(path[i]!), s(path[i + 1]!)];
    for (let k = 0; k < 3; k++) {
      const j = (k + 1) % 3;
      m.quad("arm", a[k]!, b[k]!, b[j]!, a[j]!);
    }
  }
  // the grip along the rope, a wedge rising to the raised roller
  const [y0, z0, z1] = [rope - 0.12, -0.08, 0.32];
  const e = (x: number): [Vec3, Vec3, Vec3] => [[x, y0, z0], [x, y0, z1], [x, rope + OMEGA.top, z1]];
  const [a, b] = [e(-0.36), e(0.36)];
  lodPolygon(m, "grip", a, [-1, 0, 0]);
  lodPolygon(m, "grip", b, [1, 0, 0]);
  ([[0, -1, 0], [0, 0, 1], [0, 0.3, -1]] as const).forEach((n, k) => lodPolygon(m, "grip", [a[k]!, b[k]!, b[(k + 1) % 3]!, a[(k + 1) % 3]!], [...n]));
}
