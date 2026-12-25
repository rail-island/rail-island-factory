// The parts that make the Renfe 141F look like 141F 2413 (es141f.ts states its specs): the smokebox front, smoke
// deflectors, oval chimney, sand casing and steam dome, footplate, cylinders, cab and trailing truck, and the tender
// with the cab's rear wall on it.
//
// Measured with cameras fitted together to eight photographs in assets/renfe-141f (axles, rail, beam, footplate,
// deflector, cab and tender corners of 2413 from the left, the right, ahead and above, the side of 2295 and the
// tender of 2348), residuals mostly 1 - 5 px. The scale is the published wheels: 1.56 m drivers 1.707 m apart.
//
// Every length is in metres from the vehicle's front buffer heads, y up from the rail top.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

// --- the engine's measures ---

/** Boiler centre; the front courses' radius and the rear ones' behind the cone; the running board's top and half width. */
export const BY = 3.0;
export const BR = 0.92;
export const BR2 = 0.97;
const CONE = [7.4, 7.9] as const;
export const RB = 2.36;
export const HALF = 1.5;
/** The front deck's top and the board's slope down to it. */
export const DECK = 1.395;
export const SLOPE = [1.2, 2.03] as const;
/** The smokebox behind its front ring; the door bulges 0.35 m ahead of it. */
export const SMOKEBOX = [1.81, 4.1] as const;
/** The smoke deflectors: thin plates clear of the smokebox, their front corner cut from (x0, cut) to (cutX, top). */
export const DEF = { x0: 1.2, x1: 3.79, cut: 3.08, cutX: 1.715, top: 3.55, z: 1.28, t: 0.02 };
/** The cylinder: ends, axis and radius, and the piston valve's axis over it, one casing round both. */
export const CYL = { x0: 2.5, x1: 3.68, y: 0.8, z: 1.12, r: 0.36, valveY: 1.37 };
/** The cab from its front wall to the pillar ahead of the entrance. */
export const CAB = [12.42, 14.3] as const;
/** The cab's right half section: the side sheet to the gutter, then the round roof. */
export const CAB_HALF: Pt[] = [[1.47, 1.85], [1.47, 3.74], [1.42, 3.9], [1.24, 4.06], [0.92, 4.21], [0.48, 4.32], [0, 4.36]];
/** The coupled axles (the wheel centres' red caps). */
export const COUPLED = [4.93, 6.637, 8.344, 10.051];

// --- shared shapes ---

/** A plan ring (x, z) wound the way a loft's walls face out. */
function wound(ring: Ring): Ring {
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    area += a[0] * b[1] - b[0] * a[1];
  }
  return area > 0 ? [...ring].reverse() : ring;
}

/** A rounded rectangle in (x, y), each corner of radius r cut by `seg` facets. */
function rounded(x0: number, x1: number, y0: number, y1: number, r: number, seg = 3): Pt[] {
  const out: Pt[] = [];
  const corners: Array<[number, number, number]> = [[x1 - r, y0 + r, -Math.PI / 2], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, Math.PI / 2], [x0 + r, y0 + r, Math.PI]];
  for (const c of corners) for (let i = 0; i <= seg; i++) {
    const a = c[2] + (i / seg) * (Math.PI / 2);
    out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]);
  }
  return out;
}

/** A flat convex plate on side s: (x, y) points, its outer face at |z| = z, `thick` deep. */
function sidePlate(t: Steam, mat: string, s: number, pts: Pt[], z: number, thick: number): void {
  t.m.slab(mat, pts.map(([x, y]): Vec3 => [t.X(x), y, s * z]), [0, 0, -s * thick]);
}

/** A one-sided flat decal on side s through convex (x, y) points at |z| = z. */
function decal(t: Steam, mat: string, s: number, pts: Pt[], z: number): void {
  const p = pts.map(([x, y]): Vec3 => [t.X(x), y, s * z]);
  t.m.facets(mat, p.slice(1, -1).flatMap((q, i): Vec3[] => [p[0]!, q, p[i + 2]!]), [0, 0, s]);
}

/** A pipe along points given as [x, y, z]. */
function pipe(t: Steam, mat: string, pts: Vec3[], r: number, n = 5): void {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    t.m.rod(mat, [t.X(a[0]), a[1], a[2]], [t.X(b[0]), b[1], b[2]], r, n);
  }
}

/** An oval plan ring about source x, half axes a along and b across. */
function oval(t: Steam, x: number, a: number, b: number, n = 16): Ring {
  return wound(ngon(n, 1, Math.PI / n).map(([u, v]): [number, number] => [t.X(x) + u * a, v * b]));
}

/** The barrel's radius at source x. */
const barrelR = (x: number): number => (x <= CONE[0] ? BR : x >= CONE[1] ? BR2 : BR + ((x - CONE[0]) / (CONE[1] - CONE[0])) * (BR2 - BR));

/** |z| on the barrel's flank at source x and height y, `off` clear of it. */
const flank = (x: number, y: number, off: number): number => Math.sqrt(Math.max(0, barrelR(x) ** 2 - (y - BY) ** 2)) + off;

/** The red number plate with its brass figures on a side: centre x and y, the face's |z|. */
function numberPlate(t: Steam, x: number, y: number, z: number, h: number): void {
  const w = h * 0.5;
  const gap = h * 0.17;
  const width = strokeWidth("141F2413", w, gap);
  for (const s of [-1, 1]) {
    t.sideBox("brass", s, x - width / 2 - 0.055, x + width / 2 + 0.055, y - h / 2 - 0.045, y + h / 2 + 0.045, z - 0.01, z + 0.008);
    t.sideBox("plate", s, x - width / 2 - 0.043, x + width / 2 + 0.043, y - h / 2 - 0.033, y + h / 2 + 0.033, z - 0.006, z + 0.012);
    const u0 = t.X(x) + (s > 0 ? -width / 2 : width / 2);
    t.m.facets("plateText", strokeText("141F2413", u0, y - h / 2, h, w, gap, s < 0).map(([u, v]): Vec3 => [u, v, s * (z + 0.016)]), [0, 0, s]);
  }
}

// --- the boiler and its top ---

function boiler(t: Steam): void {
  const m = t.m;
  const n = 24;
  m.scope("smokebox", () => t.cylX("smokebox", SMOKEBOX[0], SMOKEBOX[1], 0, BY, BR + 0.03, n));
  m.scope("barrel", () => {
    t.cylX("paint", SMOKEBOX[1], CONE[0], 0, BY, BR, n, false);
    m.sweep("paint", "x", ngon(n, BR2, Math.PI / n, 0, BY), t.X(CONE[1]), ngon(n, BR, Math.PI / n, 0, BY), t.X(CONE[0]), false);
    t.cylX("paint", CONE[1], CAB[0], 0, BY, BR2, n, false);
  });
  m.scope("cladding seams", () => {
    for (const x of [5.4, 6.7, 8.75, 9.85]) t.cylX("seam", x - 0.018, x + 0.018, 0, BY, barrelR(x) + 0.008, n, false);
  });
  m.scope("firebox", () => {
    // the firebox's upright flanks over the board, and its deep foot sloping down behind the last driver
    t.section("paint", 10.2, CAB[0], mirrored([[0.99, RB - 0.02], [0.99, BY + 0.28], [0.8, BY + 0.62]]));
    for (const s of [-1, 1]) {
      sidePlate(t, "cast", s, [[10.25, 2.3], [10.72, 1.6], [12.4, 1.6], [12.4, 2.3]], 0.98, 0.3);
      t.sideBox("iron", s, 10.75, 12.38, 1.56, 1.66, 0.7, 1.02);
      // the frame's riveted plate from the last driver back over the trailing wheel
      sidePlate(t, "cast", s, [[10.95, 0.95], [12.35, 1.12], [12.35, 1.57], [10.95, 1.57]], 0.9, 0.03);
    }
    // the frame stays between the drivers and the barrel, the smokebox's saddle
    t.box("black", 4.04, 10.6, 1.1, 2.12, -0.42, 0.42);
    t.box("black", 1.95, 4.05, 1.3, 2.3, -0.62, 0.62);
  });
  m.scope("sand casing", () => {
    // the long casing ahead of the dome: its front swells out of the barrel, its rear end stands upright
    const at = (w: number, h: number): Pt[] => mirrored([[w, 3.7], [w, h - 0.17], [w * 0.86, h - 0.06], [w * 0.5, h], [0, h + 0.012]]);
    const run: Array<[number, number, number]> = [[4.25, 0.26, 3.9], [4.45, 0.36, 4.06], [4.75, 0.43, 4.22], [5.15, 0.46, 4.33], [5.6, 0.47, 4.38], [6.45, 0.47, 4.37]];
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1]!;
      const b = run[i]!;
      m.sweep("casing", "x", at(b[1], b[2]), t.X(b[0]), at(a[1], a[2]), t.X(a[0]), false);
    }
    m.slab("casing", at(0.47, 4.37).map(([z, y]): Vec3 => [t.X(6.45), y, z]), [0.01, 0, 0]);
    t.box("casing", 5.3, 6.1, 4.37, 4.41, -0.16, 0.16);
    // the sanding valves on its rear corners and their pipes down the barrel
    for (const s of [-1, 1]) {
      for (const x of [6.16, 6.4]) {
        t.sideBox("black", s, x - 0.075, x + 0.075, 3.86, 4.3, 0.46, 0.6);
        t.cylY("black", x, s * 0.53, 4.3, 4.44, 0.028, 5);
      }
      for (const [x, xb] of [[6.12, 5.6], [6.29, 6.3], [6.45, 6.95]] as const) {
        pipe(t, "black", [[x, 3.88, s * 0.56], [(x * 2 + xb) / 3, 3.4, s * flank(x, 3.4, 0.03)], [(x + xb * 2) / 3, 2.8, s * flank(x, 2.8, 0.05)], [xb, RB, s * 1.02]], 0.022, 4);
      }
    }
  });
  m.scope("steam dome", () => {
    // the round dome apart behind it, a little longer than wide
    const levels: Pt[] = [[3.7, 1], [4.08, 1], [4.24, 0.93], [4.36, 0.78], [4.44, 0.54], [4.475, 0.2]];
    for (let i = 1; i < levels.length; i++) {
      const [ya, a] = levels[i - 1]!;
      const [yb, b] = levels[i]!;
      m.loft("casing", oval(t, 8.05, 0.6 * a, 0.47 * a), ya, oval(t, 8.05, 0.6 * b, 0.47 * b), yb, i === levels.length - 1);
    }
  });
  m.scope("valves and whistle", () => {
    for (const x of [9.2, 9.46]) {
      t.cylY("iron", x, 0, 3.9, 4.12, 0.085, 8);
      t.cylY("iron", x, 0, 4.12, 4.28, 0.055, 8);
    }
    // the turbo-generator on the left of the firebox's top, the whistle by the cab
    t.cylX("iron", 10.2, 10.62, -0.34, 4.08, 0.13, 10);
    t.cylX("iron", 10.62, 10.75, -0.34, 4.08, 0.08, 8);
    t.box("black", 10.28, 10.54, 3.8, 3.98, -0.44, -0.24);
    t.cylY("brassDull", 11.75, 0.2, 3.9, 4.26, 0.05, 8);
    t.box("black", 11.9, CAB[0] + 0.02, 3.86, 4.06, -0.4, 0.4);
  });
}

function chimney(t: Steam): void {
  const m = t.m;
  const x = 2.93;
  m.emit("smoke", [t.X(x), 4.52, 0], 0.35);
  m.scope("chimney", () => {
    // the broad oval chimney of the double exhaust, flaring to a lip
    m.loft("smokebox", oval(t, x, 0.56, 0.33), 3.84, oval(t, x, 0.49, 0.25), 3.99, false);
    m.loft("smokebox", oval(t, x, 0.49, 0.25), 3.99, oval(t, x, 0.48, 0.245), 4.36, false);
    m.loft("smokebox", oval(t, x, 0.48, 0.245), 4.36, oval(t, x, 0.56, 0.3), 4.48, false);
    m.loft("smokebox", oval(t, x, 0.56, 0.3), 4.48, oval(t, x, 0.56, 0.3), 4.52);
    m.loft("coal", oval(t, x, 0.47, 0.22), 4.51, oval(t, x, 0.47, 0.22), 4.526);
  });
  m.scope("feed water heater", () => {
    // the upright box ahead of the chimney with the row of bolts along its cover, its two pipes down the left flank
    t.box("smokebox", 1.92, 2.36, 3.6, 4.02, -0.6, 0.6);
    t.box("black", 1.89, 2.39, 4.02, 4.055, -0.63, 0.63);
    for (let i = 0; i < 7; i++) t.box("black", 1.908, 1.952, 4.055, 4.095, -0.57 + i * 0.19 - 0.025, -0.57 + i * 0.19 + 0.025);
    for (const dz of [0, 0.075]) pipe(t, "black", [[2.36, 3.94, -0.4 - dz], [2.55, 3.96, -0.5 - dz], [2.74, 3.8, -0.63 - dz], [2.86, 3.5, -0.88 - dz * 0.3], [2.88, 3.1, -0.99]], 0.026, 5);
  });
}

// --- the front ---

/** A round lamp at end e (+1 looking forward): a black drum, a dull rim and the lens; its front at x. */
function lamp(t: Steam, e: number, x: number, y: number, z: number, r: number, len: number): void {
  const k = (d: number): number => x + e * d;
  t.cylX("black", Math.min(k(0.02), k(len)), Math.max(k(0.02), k(len)), z, y, r * 0.95, 10);
  t.m.tube("rim", "x", z, y, r * 1.08, r * 0.74, Math.min(t.X(x), t.X(k(0.05))), Math.max(t.X(x), t.X(k(0.05))), 10);
  const lens = ngon(10, r * 0.78, 0, z, y);
  t.m.sweep("lampHead", "x", lens, Math.min(t.X(k(0.03)), t.X(k(0.012))), lens, Math.max(t.X(k(0.03)), t.X(k(0.012))));
}

function smokeboxFront(t: Steam): void {
  const m = t.m;
  const X0 = t.X(SMOKEBOX[0]);
  m.scope("front ring", () => m.tube("ring", "x", 0, BY, BR + 0.045, 0.77, X0 - 0.04, X0 + 0.055, 24, Math.PI / 24));
  m.scope("smokebox door", () => {
    // the domed door, 1.56 m across
    const rings: Pt[] = [[0, 0.785], [0.09, 0.75], [0.2, 0.62], [0.29, 0.42], [0.34, 0.16]];
    const n = 20;
    for (let i = 0; i + 1 < rings.length; i++) {
      const a = rings[i]!;
      const b = rings[i + 1]!;
      m.sweep("door", "x", ngon(n, a[1], Math.PI / n, 0, BY), X0 + 0.02 + a[0], ngon(n, b[1], Math.PI / n, 0, BY), X0 + 0.02 + b[0], i === rings.length - 2);
    }
    // the brass hand wheel, its rim on six spokes round a red boss
    const hx = SMOKEBOX[0] - 0.47;
    pipe(t, "iron", [[SMOKEBOX[0] - 0.33, BY, 0], [hx, BY, 0]], 0.03);
    m.tube("brass", "x", 0, BY, 0.145, 0.112, t.X(hx) - 0.012, t.X(hx) + 0.018, 14);
    for (let k = 0; k < 6; k++) { const a = 0.3 + (k * Math.PI) / 3; pipe(t, "brass", [[hx, BY, 0], [hx, BY + 0.12 * Math.sin(a), 0.12 * Math.cos(a)]], 0.012, 4); }
    t.cylX("red", hx - 0.035, hx, 0, BY, 0.035, 6);
    // the clamps round the rim, the two foot irons, the red grip on the left and the red lamp iron over the door
    for (let k = 0; k < 8; k++) {
      const a = 0.39 + (k * Math.PI) / 4;
      const [cy, cz] = [BY + 0.8 * Math.sin(a), 0.8 * Math.cos(a)];
      t.box("steelDark", SMOKEBOX[0] - 0.13, SMOKEBOX[0] - 0.04, cy - 0.025, cy + 0.025, cz - 0.045, cz + 0.045);
    }
    for (const z of [-0.41, 0.41]) t.box("black", SMOKEBOX[0] - 0.42, SMOKEBOX[0] - 0.14, 2.7, 2.72, z - 0.1, z + 0.1);
    pipe(t, "red", [[1.66, 3.1, -0.68], [1.54, 3.1, -0.7], [1.54, 2.92, -0.7], [1.66, 2.92, -0.68]], 0.014, 4);
    t.box("red", 1.55, 1.62, 3.5, 3.62, -0.045, 0.045);
    // the red grab irons over the ring
    for (const s of [-1, 1]) pipe(t, "red", [[1.72, BY + 0.8, s * 0.6], [1.72, BY + 0.94, s * 0.36]], 0.018, 5);
  });
  m.scope("headlamp", () => {
    // the big lamp on its table over the door, a framed number plate on each flank and the sun shade's rod behind it
    const y = 4.2;
    m.slab("black", [[t.X(1.02), 3.95, -0.24], [t.X(1.02), 3.95, 0.24], [t.X(1.95), 3.99, 0.36], [t.X(1.95), 3.99, -0.36]], [0, -0.025, 0]);
    for (const s of [-1, 1]) sidePlate(t, "black", s, [[1.1, 3.93], [1.88, 3.78], [1.88, 3.97]], 0.22, 0.02);
    t.cylX("black", 1.13, 1.7, 0, y, 0.195, 14);
    m.tube("rim", "x", 0, y, 0.215, 0.175, t.X(1.19), t.X(1.1), 14);
    const lens = ngon(14, 0.18, 0, 0, y);
    m.sweep("lampHead", "x", lens, t.X(1.14), lens, t.X(1.12));
    t.box("black", 1.25, 1.6, 3.97, y - 0.1, -0.13, 0.13);
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 1.27, 1.62, y - 0.13, y + 0.13, 0.12, 0.215);
      t.sideBox("pipe", s, 1.29, 1.6, y - 0.11, y + 0.11, 0.21, 0.225);
      t.sideBox("casing", s, 1.315, 1.575, y - 0.085, y + 0.085, 0.215, 0.23);
    }
    pipe(t, "black", [[1.68, y + 0.13, 0], [2.02, y + 0.13, 0]], 0.012, 4);
  });
  m.scope("marker lamps", () => {
    for (const z of [-0.93, 0.93]) {
      lamp(t, 1, 0.78, 1.63, z, 0.1, 0.22);
      t.box("black", 0.82, 0.96, DECK - 0.01, 1.56, z - 0.07, z + 0.07);
    }
  });
}

function footplateFront(t: Steam): void {
  const m = t.m;
  const [xa, xb] = SLOPE;
  const at = (u: number): number => DECK + ((u - xa) / (xb - xa)) * (RB - DECK);
  m.scope("front deck", () => t.box("deck", 0.625, xa + 0.45, DECK - 0.04, DECK, -HALF + 0.029, HALF - 0.029));
  m.scope("sloping footplates", () => {
    // the chequer plates either side, each with a foot hole, and the cheek with its round hole that closes them inside
    const plate = (u0: number, u1: number, a: number, b: number, s: number): void => m.slab("deck",
      [[t.X(u0), at(u0), s * a], [t.X(u1), at(u1), s * a], [t.X(u1), at(u1), s * b], [t.X(u0), at(u0), s * b]], [0, -0.03, 0]);
    for (const s of [-1, 1]) {
      plate(xa, xb, 0.72, DEF.z - 0.02, s);
      plate(xa, 1.62, DEF.z - 0.02, HALF - 0.029, s);
      plate(1.62, 1.86, DEF.z - 0.02, 1.32, s);
      plate(1.62, 1.86, 1.44, HALF - 0.029, s);
      plate(1.86, xb, DEF.z - 0.02, HALF - 0.029, s);
      t.sideBox("black", s, 1.68, 1.86, 1.93, 1.96, 0.9, 1.12);
      // the plate behind the foot hole
      m.slab("coal", [[t.X(1.6), at(1.6) - 0.1, s * 1.29], [t.X(1.88), at(1.88) - 0.1, s * 1.29], [t.X(1.88), at(1.88) - 0.1, s * 1.47], [t.X(1.6), at(1.6) - 0.1, s * 1.47]], [0, -0.02, 0]);
      sidePlate(t, "black", s, [[0.78, DECK], [1.62, DECK], [1.62, 1.9], [1.3, 1.73], [0.98, 1.55]], 0.73, 0.03);
      sidePlate(t, "black", s, [[1.62, DECK], [xb, DECK], [xb, at(xb) + 0.012], [1.62, 1.9]], 0.73, 0.03);
      m.tube("deck", "z", t.X(1.16), 1.52, 0.08, 0.055, Math.min(s * 0.698, s * 0.735), Math.max(s * 0.698, s * 0.735), 10);
    }
  });
  m.scope("middle apron", () => {
    // the riveted wall under the smokebox door and what stands on the deck before it
    m.slab("black", [[t.X(1.42), DECK, -0.71], [t.X(1.42), DECK, 0.71], [t.X(1.84), 2.3, 0.71], [t.X(1.84), 2.3, -0.71]], [-0.03, 0, 0]);
    t.cylY("iron", 1.12, 0, DECK, 1.56, 0.12, 10);
    t.cylY("iron", 1.12, 0, 1.56, 1.66, 0.07, 8);
    for (const z of [-0.13, 0.13]) t.cylY("brass", 1.2, z, DECK, 1.62, 0.022, 5);
    for (const z of [-0.33, 0.33]) t.box("brassDull", 0.86, 0.98, DECK, 1.45, z - 0.055, z + 0.055);
  });
  m.scope("handrail posts", () => {
    for (const s of [-1, 1]) {
      t.cylY("brassDull", 0.7, s * 1.3, DECK, 2.1, 0.02, 6);
      t.cylY("red", 0.7, s * 1.3, 2.1, 2.17, 0.045, 8);
    }
  });
  m.scope("frames under the deck", () => {
    for (const s of [-1, 1]) {
      // the frame plate over the pony wheel, the corner step's plate and its three treads, the rail guard
      sidePlate(t, "black", s, [[0.8, 1.35], [0.8, 1.06], [2.45, 1.06], [2.45, 2.24], [2.0, 2.24], [xa + 0.02, 1.33]], 0.96, 0.03);
      sidePlate(t, "black", s, [[0.86, 0.36], [1.12, 0.36], [1.12, 1.35], [0.86, 1.35]], 1.32, 0.035);
      for (const y of [0.4, 0.74, 1.08]) t.sideBox("iron", s, 0.8, 1.18, y, y + 0.025, 1.2, 1.47);
      sidePlate(t, "black", s, [[0.74, 0.7], [1.04, 0.7], [0.96, 0.12], [0.84, 0.12]], 0.72, 0.04);
    }
  });
}

/** The deflector's outline from its rear foot over the top to its front foot (x, y), its rear corner rounded. */
const DEF_LINE: Pt[] = [
  [DEF.x1, RB + 0.01], [DEF.x1, DEF.top - 0.14], [DEF.x1 - 0.04, DEF.top - 0.04], [DEF.x1 - 0.14, DEF.top],
  [DEF.cutX, DEF.top], [DEF.x0, DEF.cut], [DEF.x0, DECK + 0.01],
];

function deflectors(t: Steam): void {
  const m = t.m;
  const { x0, x1, z } = DEF;
  const zi = z - DEF.t;
  // the rear stretch over the board, the front one down the slope to the deck; they share the edge at the slope's head
  const rear: Pt[] = [[SLOPE[1], RB + 0.01], DEF_LINE[0]!, DEF_LINE[1]!, DEF_LINE[2]!, DEF_LINE[3]!, [SLOPE[1], DEF.top]];
  const front: Pt[] = [[x0, DECK + 0.01], [SLOPE[1], RB + 0.01], [SLOPE[1], DEF.top], [DEF.cutX, DEF.top], [x0, DEF.cut]];
  m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      const at = (p: Pt, k: number): Vec3 => [t.X(p[0]), p[1], s * k];
      for (const poly of [front, rear]) {
        const fan = (k: number): Vec3[] => poly.slice(1, -1).flatMap((p, i): Vec3[] => [at(poly[0]!, k), at(p, k), at(poly[i + 2]!, k)]);
        m.facets("sheet", fan(z), [0, 0, s]);
        m.facets("black", fan(zi), [0, 0, -s]);
      }
      // the red bead round the free edge: its rim and a narrow band on both faces
      const c: Pt = [2.5, 2.7];
      const inward = (i: number): Pt => {
        const p = DEF_LINE[i]!;
        if (i === 0) return [p[0] - 0.028, p[1]];
        if (i === DEF_LINE.length - 1) return [p[0] + 0.028, p[1]];
        const a = DEF_LINE[i - 1]!;
        const b = DEF_LINE[i + 1]!;
        const [la, lb] = [Math.hypot(p[0] - a[0], p[1] - a[1]), Math.hypot(b[0] - p[0], b[1] - p[1])];
        let nx = (p[1] - a[1]) / la + (b[1] - p[1]) / lb;
        let ny = -(p[0] - a[0]) / la - (b[0] - p[0]) / lb;
        const l = Math.hypot(nx, ny);
        const k = (nx * (c[0] - p[0]) + ny * (c[1] - p[1]) < 0 ? -0.03 : 0.03) / l;
        nx *= k;
        ny *= k;
        return [p[0] + nx, p[1] + ny];
      };
      const [zo, zb] = [z + 0.012, zi - 0.01];
      for (let i = 0; i + 1 < DEF_LINE.length; i++) {
        const [a, b, u, v] = [DEF_LINE[i]!, DEF_LINE[i + 1]!, inward(i + 1), inward(i)];
        m.facets("red", [at(a, zo), at(b, zo), at(u, zo), at(a, zo), at(u, zo), at(v, zo)], [0, 0, s]);
        m.facets("red", [at(a, zb), at(b, zb), at(u, zb), at(a, zb), at(u, zb), at(v, zb)], [0, 0, -s]);
        const out: Vec3 = [-((a[0] + b[0]) / 2 - (u[0] + v[0]) / 2), (a[1] + b[1]) / 2 - (u[1] + v[1]) / 2, 0];
        m.facets("red", [at(a, zb), at(b, zb), at(b, zo), at(a, zb), at(b, zo), at(a, zo)], out);
        m.facets("red", [at(v, z), at(u, z), at(u, zo), at(v, z), at(u, zo), at(v, zo)], [-out[0], -out[1], 0]);
      }
      // the riveted joint of the two sheets, the red hook at the front, the foot angle on the board
      t.sideBox("seam", s, 2.33, 2.36, RB + 0.03, DEF.top - 0.03, z - 0.002, z + 0.006);
      t.sideBox("black", s, 1.29, 1.36, 2.02, 2.1, z - 0.002, z + 0.04);
      t.sideBox("red", s, 1.3, 1.35, 1.88, 2.02, z - 0.002, z + 0.025);
      t.sideBox("black", s, SLOPE[1], x1, RB, RB + 0.04, z - 0.09, zi - 0.012);
      // the thin stays across the gap to the smokebox
      for (const [x, y] of [[1.95, 3.2], [3.5, 3.2], [3.5, 2.62]] as const) pipe(t, "black", [[x, y, s * (zi + 0.002)], [x, y, s * (flank(x, y, 0.0))]], 0.016, 4);
    }
  });
}

// --- the footplate and what stands on it ---

function footplate(t: Steam): void {
  const m = t.m;
  const d = 0.1;
  m.scope("running board", () => {
    for (const s of [-1, 1]) t.sideBox("board", s, SLOPE[1] + 0.005, CAB[0] + 0.02, RB - 0.04, RB, 0.6, HALF - 0.028);
  });
  m.scope("red edge", () => {
    // level from the cab, down the steep slope and along the deck to the beam
    const [xa, xb] = SLOPE;
    const quads: Pt[][] = [
      [[xb, RB], [CAB[0], RB], [CAB[0], RB - d], [xb + 0.075, RB - d]],
      [[xa, DECK], [xb, RB], [xb + 0.075, RB - d], [xa + 0.06, DECK - d]],
      [[0.62, DECK], [xa, DECK], [xa + 0.06, DECK - d], [0.62, DECK - d]],
      [[0.62, DECK - d], [0.72, DECK - d], [0.72, 0.66], [0.62, 0.66]],
    ];
    for (const s of [-1, 1]) for (const q of quads) sidePlate(t, "red", s, q, HALF, 0.026);
  });
  m.scope("board brackets", () => {
    for (const s of [-1, 1]) for (const x of [4.3, 7.3, 9.4, 11.3]) sidePlate(t, "black", s, [[x, RB - 0.05], [x + 0.05, RB - 0.05], [x + 0.05, 2.0], [x, 2.0]], 1.2, 0.03);
  });
  m.scope("cylinder steam pipes", () => {
    // the thick pipes that slant out of the smokebox under the board to the valve chests
    for (const s of [-1, 1]) {
      m.rod("smokebox", [t.X(3.0), 2.42, s * 0.66], [t.X(3.14), 1.56, s * 1.1], 0.155, 10);
      m.rod("iron", [t.X(3.105), 1.76, s * 1.0], [t.X(3.13), 1.6, s * 1.08], 0.2, 10);
    }
  });
}

function pipework(t: Steam): void {
  const m = t.m;
  const run = (mat: string, s: number, x0: number, x1: number, y: number, r: number, off: number): void => {
    t.cylX(mat, x0, CONE[0], s * flank(5, y, off + 0.05), y, r, 5, false);
    t.cylX(mat, CONE[0], x1, s * flank(9, y, off), y, r, 5, false);
  };
  m.scope("boiler pipes", () => {
    for (const s of [-1, 1]) {
      run("pipe", s, 4.0, CAB[0], 3.52, 0.034, 0.045);
      run("black", s, 4.3, CAB[0], 3.7, 0.018, 0.04);
      run("black", s, 6.5, CAB[0], 3.82, 0.018, 0.04);
      for (const x of [5.4, 8.75, 11.2]) t.sideBox("black", s, x - 0.025, x + 0.025, 3.44, 3.6, flank(x, 3.52, -0.03), flank(x, 3.52, 0.1));
      // the check valve on the front course and its feed pipe
      t.cylY("black", 4.95, s * 1.0, 2.88, 3.14, 0.055, 8);
      t.sideBox("casing", s, 4.87, 5.03, 2.96, 3.06, 0.86, 1.09);
      pipe(t, "black", [[4.95, 2.9, s * 1.02], [4.85, 2.6, s * 1.05], [4.6, RB, s * 1.12]], 0.032, 5);
    }
  });
  m.scope("reversing rod", () => {
    // right: the pale tube falling from the cab to its bell crank on the board
    pipe(t, "rodPale", [[CAB[0], 2.8, 1.26], [5.5, 2.56, 1.26], [5.38, 2.5, 1.26], [5.35, RB, 1.26]], 0.042, 6);
    for (const x of [7.9, 10.6]) t.box("black", x - 0.04, x + 0.04, 2.6, 2.72, 0.85, 1.22);
    t.cylZ("iron", 11.9, 2.79, 1.2, 1.31, 0.07, 8);
  });
  m.scope("ladder", () => {
    // left: the ladder from the board up to the dome
    const foot = (y: number): number => -(1.24 - ((y - RB) / 1.35) * 0.5);
    const xr = (y: number): number => 7.32 - ((y - RB) / 1.35) * 0.3;
    for (const dx of [0, 0.32]) pipe(t, "black", [[xr(RB) + dx, RB, foot(RB)], [xr(3.05) + dx, 3.05, foot(3.05) - 0.06], [xr(3.71) + dx, 3.71, foot(3.71) - 0.03]], 0.018, 4);
    for (const y of [2.6, 2.85, 3.1, 3.35, 3.58]) pipe(t, "black", [[xr(y), y, foot(y) - 0.05], [xr(y) + 0.32, y, foot(y) - 0.05]], 0.013, 4);
    t.cylX("pipe", 7.9, CAB[0], -1.12, 2.74, 0.018, 4);
    for (const x of [8.3, 12.0]) t.box("pipe", x - 0.014, x + 0.014, 2.728, 2.752, -1.12, -0.9);
  });
  m.scope("pipes under the board", () => {
    for (const s of [-1, 1]) {
      pipe(t, "black", [[4.0, 2.2, s * 1.38], [11.9, 2.2, s * 1.38]], 0.022, 4);
      pipe(t, "black", [[4.1, 2.12, s * 1.3], [11.0, 2.12, s * 1.3], [12.0, 1.42, s * 1.3], [13.3, 1.36, s * 1.3]], 0.036, 5);
    }
  });
}

// --- the cylinders, guides and motion girder (drawn with the engine's turning unit) ---

/** The (|z|, y) section of the casing round the cylinder and the piston valve over it. */
export const CASING: Pt[] = [[0.74, 0.56], [0.9, 0.44], [1.12, 0.4], [1.32, 0.46], [1.45, 0.6], [1.495, 0.8], [1.495, 1.2], [1.46, 1.42], [1.36, 1.56], [1.2, 1.635], [1.03, 1.62], [0.88, 1.52], [0.74, 1.3]];

/** Draws one side's cylinder, slide bars, motion girder and wheel caps: c in model coordinates (x1 the front end). */
export function cylinder(m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void {
  const X = (x: number): number => c.x1 + (CYL.x0 - x);
  const zc = c.z;
  const vz = s * 1.18;
  const vy = CYL.valveY;
  const drum = (mat: string, x0: number, x1: number, z: number, y: number, r0: number, r1: number, n: number): void =>
    m.sweep(mat, "x", ngon(n, r1, Math.PI / n, z, y), X(x1), ngon(n, r0, Math.PI / n, z, y), X(x0));
  const plate = (mat: string, pts: Pt[], z: number, thick: number): void => m.slab(mat, pts.map(([x, y]): Vec3 => [X(x), y, s * z]), [0, 0, -s * thick]);
  m.scope("cylinder casing", () => {
    // one lagged block round the cylinder and the valve chest, taller than it is long, with a seam band at each end
    const sec = CASING.map(([z, y]): Pt => [s * z, y]);
    const grow = CASING.map(([z, y]): Pt => [s * (z + (z > 1.1 ? 0.008 : z < 0.8 ? 0.006 : 0)), y + (y > 1.5 ? 0.008 : y < 0.65 ? -0.008 : 0)]);
    m.sweep("cylinder", "x", sec, c.x0, sec, c.x1);
    for (const x of [CYL.x0 + 0.05, CYL.x1 - 0.05]) m.sweep("steelDark", "x", grow, X(x + 0.022), grow, X(x - 0.022));
    const boss = ngon(12, 0.13, 0, X(3.12), 1.04);
    m.sweep("steelDark", "z", boss, s * 1.48, boss, s * 1.507);
  });
  m.scope("valve chest", () => {
    // the valve's drum standing out ahead with its bolted cover, behind it the long tapered spindle guide
    drum("cylinder", 2.24, CYL.x0 + 0.01, vz, vy, 0.255, 0.255, 14);
    drum("cover", 2.17, 2.25, vz, vy, 0.19, 0.235, 14);
    drum("steelDark", 1.98, 2.18, vz, vy, 0.045, 0.045, 6);
    drum("cylinder", CYL.x1 - 0.01, 4.12, vz, vy, 0.2, 0.095, 10);
    drum("steelDark", 4.05, 4.14, vz, vy, 0.115, 0.115, 8);
  });
  m.scope("cylinder covers", () => {
    drum("cover", 2.43, CYL.x0 + 0.005, zc, c.y, 0.33, 0.35, 16);
    drum("steelDark", 2.28, 2.44, zc, c.y, 0.12, 0.15, 10);
    // the piston's tail rod in its tube past the pony wheel
    drum("steelDark", 1.24, 2.3, zc, c.y, 0.065, 0.065, 8);
    drum("cover", CYL.x1 - 0.005, 3.77, zc, c.y, 0.33, 0.3, 14);
    // the drain cocks and their pipe
    for (const x of [2.62, 3.56]) m.rod("iron", [X(x), 0.42, zc], [X(x), 0.3, zc], 0.03, 4);
    m.rod("iron", [X(2.1), 0.3, zc], [X(3.7), 0.3, zc], 0.018, 4);
  });
  m.scope("lubricators", () => {
    for (const x of [2.72, 3.5]) {
      block(m, "black", X(x + 0.085), X(x - 0.085), 1.6, 1.76, ...side(s, 1.1, 1.26));
      for (const dx of [-0.045, 0.045]) m.rod("iron", [X(x + dx), 1.75, s * 1.18], [X(x + dx), 1.87, s * 1.18], 0.03, 4);
    }
  });
  m.scope("slide bars", () => {
    // the two bars over the crosshead, and the motion plate they end at
    for (const y of [1.0, 1.125]) block(m, "steel", X(5.4), X(3.72), y - 0.03, y + 0.03, ...side(s, 0.95, 1.14));
    block(m, "cast", X(5.46), X(5.36), 0.93, 1.72, ...side(s, 0.62, 1.15));
  });
  m.scope("motion girder", () => {
    // the heavy girder outside the link: a floor, its flanged side plate with openings, and the deep plate back over the drivers
    block(m, "girder", X(7.1), X(5.1), 1.72, 1.78, ...side(s, 0.62, 1.25));
    plate("girder", [[5.1, 1.78], [7.1, 1.78], [7.1, 1.66], [5.1, 1.66]], 1.27, 0.035);
    plate("girder", [[5.2, 1.66], [5.42, 1.66], [5.42, 1.44], [5.36, 1.44]], 1.265, 0.03);
    plate("girder", [[6.35, 1.66], [6.48, 1.66], [6.48, 1.42], [6.35, 1.42]], 1.265, 0.03);
    plate("girder", [[6.35, 1.48], [7.1, 1.48], [7.1, 1.41], [6.35, 1.41]], 1.262, 0.03);
    plate("girder", [[7.08, 1.79], [8.55, 1.76], [8.55, 1.66], [7.08, 1.41]], 1.255, 0.05);
    block(m, "girder", X(8.5), X(7.12), 1.7, 1.76, ...side(s, 0.62, 1.2));
    // the trunnion's bearing on the girder
    drumZ(m, "steelDark", X(5.85), 1.55, 0.07, s * 1.13, s * 1.25);
    plate("girder", [[5.75, 1.68], [5.95, 1.68], [5.92, 1.5], [5.78, 1.5]], 1.26, 0.03);
    // the curved lifting arm with its red eye and the two mechanical lubricators behind it
    const arm: Pt[] = [[6.42, 2.2], [6.24, 2.24], [6.08, 2.17], [6.0, 2.02], [6.0, 1.84]];
    for (let i = 1; i < arm.length; i++) {
      const a = arm[i - 1]!;
      const b = arm[i]!;
      const w = 0.055;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n: Pt = [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w];
      plate("steel", [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], 1.2, 0.05);
    }
    drumZ(m, "red", X(6.0), 1.9, 0.06, s * 1.142, s * 1.215);
    block(m, "black", X(6.52), X(6.38), 1.78, 2.28, ...side(s, 1.0, 1.16));
    for (const x of [6.8, 7.02]) {
      block(m, "iron", X(x + 0.075), X(x - 0.075), 1.78, 1.96, ...side(s, 1.02, 1.2));
      block(m, "steelDark", X(x + 0.055), X(x - 0.055), 1.96, 2.2, ...side(s, 1.05, 1.17));
    }
    m.rod("red", [X(7.1), 1.86, s * 1.12], [X(7.75), 1.84, s * 1.12], 0.02, 4);
  });
  m.scope("red wheel centres", () => {
    for (const x of COUPLED) {
      const ring = ngon(12, 0.1, Math.PI / 12, X(x), 0.77);
      m.facets("red", ring.slice(1, -1).flatMap((p, i): Vec3[] => [[ring[0]![0], ring[0]![1], s * 0.868], [p[0], p[1], s * 0.868], [ring[i + 2]![0], ring[i + 2]![1], s * 0.868]]), [0, 0, s]);
    }
  });
}

/** A short round across the engine about (model X, y) from z0 to z1. */
function drumZ(m: MeshBuilder, mat: string, X: number, y: number, r: number, z0: number, z1: number): void {
  const g = ngon(10, r, 0, X, y);
  m.sweep(mat, "z", g, Math.min(z0, z1), g, Math.max(z0, z1));
}

/** The tall crosshead under its two bars. */
export function crosshead(m: MeshBuilder, s: number, at: (k: number, off?: number, dz?: number) => Vec3): void {
  const p = at(0);
  block(m, "steelDark", p[0] - 0.16, p[0] + 0.16, p[1] + 0.08, p[1] + 0.165, ...side(s, 0.955, 1.135));
  block(m, "steelDark", p[0] - 0.1, p[0] + 0.1, p[1] - 0.17, p[1] - 0.08, ...side(s, 0.99, 1.13));
}

// --- the cab ---

function cab(t: Steam): void {
  const m = t.m;
  const [xa, xb] = CAB;
  const z = CAB_HALF[0]![0];
  m.scope("cab", () => {
    t.section("paint", xa, xb, mirrored(CAB_HALF));
    // the open back: the dark inside
    t.section("opening", xb, xb + 0.012, mirrored(CAB_HALF.map(([a, y]): Pt => [a * 0.965, y > 2 ? y - 0.05 : y + 0.03])));
  });
  m.scope("cab roof", () => {
    const arch: Pt[] = [[1.485, 3.72], [1.445, 3.91], [1.255, 4.085], [0.93, 4.24], [0.485, 4.35], [0, 4.392]];
    t.section("roof", xa - 0.1, 14.42, mirrored(arch));
    const rib = arch.map(([a, y]): Pt => [a * 1.006, y + 0.014]);
    for (const x of [xa - 0.06, 13.4, 14.36]) t.section("seam", x - 0.02, x + 0.02, mirrored(rib));
    // the ventilator's flat lid
    t.box("roof", 13.55, 14.2, 4.3, 4.44, -0.42, 0.42);
    t.box("seam", 13.6, 14.15, 4.44, 4.455, -0.37, 0.37);
  });
  m.scope("cab windows", () => {
    for (const s of [-1, 1]) {
      for (const [a, b] of [[12.66, 13.34], [13.46, 14.18]] as const) {
        decal(t, "trim", s, rounded(a, b, 3.0, 3.69, 0.07, 2), z + 0.004);
        decal(t, "glass", s, rounded(a + 0.035, b - 0.035, 3.035, 3.655, 0.05, 2), z + 0.009);
      }
      // the tall round-cornered pane in the front wall beside the firebox
      const pane = (k: number, off: number, mat: string): void => {
        const p = rounded(1.02 + k, 1.4 - k, 3.0 + k, 3.72 - k, 0.09, 2).map(([a, y]): Vec3 => [t.X(xa) + off, y, s * a]);
        m.facets(mat, p.slice(1, -1).flatMap((q, i): Vec3[] => [p[0]!, q, p[i + 2]!]), [1, 0, 0]);
      };
      pane(0, 0.004, "trim");
      pane(0.03, 0.009, "glass");
      // the handrail under the windows, the riveted waist
      pipe(t, "pipe", [[12.6, 2.77, s * (z + 0.05)], [14.2, 2.77, s * (z + 0.05)]], 0.017, 6); // even: the widest point, alike on both sides
      t.sideBox("seam", s, xa + 0.02, xb - 0.01, 2.9, 2.925, z - 0.002, z + 0.007);
    }
  });
  m.scope("cab plates", () => {
    numberPlate(t, 13.2, 2.47, z, 0.115);
    // the yellow "90" diamond by the entrance
    for (const s of [-1, 1]) {
      const diamond = (k: number): Pt[] => [[14.0 - 0.1 * k, 2.08], [14.0, 2.08 - 0.13 * k], [14.0 + 0.1 * k, 2.08], [14.0, 2.08 + 0.13 * k]];
      decal(t, "yellow", s, diamond(1), z + 0.004);
      decal(t, "paint", s, diamond(0.78), z + 0.007);
      const w = strokeWidth("90", 0.035, 0.012);
      m.facets("yellow", strokeText("90", t.X(14.0) + (s > 0 ? -w / 2 : w / 2), 2.045, 0.07, 0.035, 0.012, s < 0).map(([u, v]): Vec3 => [u, v, s * (z + 0.01)]), [0, 0, s]);
    }
  });
  m.scope("under the cab", () => {
    t.box("black", 12.4, 14.3, 1.66, 1.84, -1.32, 1.32);
    t.box("black", 13.95, 14.1, 0.8, 1.66, -1.1, 1.1);
    t.box("steelDark", 14.1, 14.38, 0.95, 1.07, -0.12, 0.12);
    for (const s of [-1, 1]) {
      // the long foot board, the injector and its pipes
      t.sideBox("iron", s, 11.95, 14.2, 1.64, 1.68, 1.3, 1.48);
      t.cylX("iron", 13.0, 13.55, s * 1.22, 1.4, 0.07, 8);
      t.cylY("iron", 13.25, s * 1.22, 1.24, 1.62, 0.05, 6);
      // the steps up to the entrance on their bent plate
      sidePlate(t, "black", s, [[13.86, 0.42], [14.16, 0.42], [14.16, 1.7], [13.86, 1.7]], 1.24, 0.03);
      for (const y of [0.45, 0.93, 1.38]) t.sideBox("iron", s, 13.8, 14.2, y, y + 0.04, 1.1, 1.47);
      // the slanting stay under the running board
      pipe(t, "iron", [[11.3, 2.26, s * 1.42], [12.25, 1.68, s * 1.42]], 0.028, 5);
    }
  });
}

/** The trailing truck's cast outside frame: the arm to its pivot, the pedestals round a big box, the leaf spring over it. */
export function trailingTruck(t: Steam, x: number): void {
  const z = 1.17;
  for (const s of [-1, 1]) {
    sidePlate(t, "cast", s, [[x + 0.26, 0.8], [x + 0.95, 0.62], [x + 0.95, 0.4], [x + 0.26, 0.3]], z, 0.1);
    sidePlate(t, "coal", s, [[x + 0.4, 0.66], [x + 0.66, 0.59], [x + 0.66, 0.47], [x + 0.4, 0.44]], z + 0.004, 0.02);
    for (const k of [-1, 1]) sidePlate(t, "cast", s, [[x + k * 0.21, 0.24], [x + k * 0.3, 0.24], [x + k * 0.3, 0.88], [x + k * 0.21, 0.88]], z + 0.02, 0.16);
    t.sideBox("cast", s, x - 0.33, x + 0.33, 0.8, 0.9, z - 0.14, z + 0.045);
    t.sideBox("cast", s, x - 0.28, x + 0.28, 0.24, 0.31, z - 0.12, z + 0.03);
    t.sideBox("iron", s, x - 0.2, x + 0.2, 0.32, 0.8, 0.96, z - 0.02);
    const lid = ngon(12, 0.155, 0, t.X(x), 0.54);
    t.m.sweep("steelDark", "z", lid, s * (z - 0.03), lid, s * (z + 0.045));
    // the arm forward to the frame bracket
    sidePlate(t, "cast", s, [[x - 0.3, 0.76], [x - 1.45, 0.62], [x - 1.45, 0.42], [x - 0.3, 0.3]], z - 0.05, 0.1);
    sidePlate(t, "cast", s, [[x - 1.02, 1.05], [x - 0.8, 1.05], [x - 0.98, 0.5], [x - 1.24, 0.5]], z - 0.01, 0.06);
    // the leaf spring in its buckle, hangers at both ends
    for (const [k, y] of [[0.72, 1.16], [0.58, 1.115], [0.42, 1.07], [0.26, 1.025]] as const) t.sideBox("steelDark", s, x - k, x + k, y - 0.02, y + 0.02, z - 0.09, z + 0.01);
    t.sideBox("cast", s, x - 0.09, x + 0.09, 0.9, 1.21, z - 0.11, z + 0.03);
    for (const k of [-0.7, 0.7]) t.sideBox("cast", s, x + k - 0.035, x + k + 0.035, k < 0 ? 0.55 : 0.6, 1.26, z - 0.07, z - 0.01);
  }
}

function beamFace(t: Steam): void {
  const m = t.m;
  m.scope("square buffer heads", () => {
    for (const z of [-0.875, 0.875]) {
      t.box("cast", -0.003, 0.04, 0.85, 1.27, z - 0.21, z + 0.21);
      t.box("black", 0.57, 0.612, 0.87, 1.25, z - 0.21, z + 0.21);
      t.cylX("steelDark", 0.2, 0.58, z, 1.06, 0.155, 10);
    }
  });
  m.scope("rivets", () => {
    const head = (y: number, z: number): void => m.facets("rivet", [[t.X(0.606), y - 0.014, z - 0.016], [t.X(0.606), y - 0.014, z + 0.016], [t.X(0.606), y + 0.018, z]], [1, 0, 0]);
    for (const y of [1.3, 1.21]) for (let i = 0; i < 17; i++) head(y, -1.42 + i * 0.1775);
    for (const z of [-1.44, -0.6, 0.6, 1.44]) for (const y of [0.71, 0.84, 0.97, 1.1]) head(y, z);
  });
  m.scope("beam lettering", () => {
    // "RENFE" on the viewer's left of the coupling and "141F 2413" on the right
    const X = t.X(0.62) + 0.008;
    const h = 0.12;
    const w = h * 0.42;
    const gap = h * 0.14;
    for (const [text, zc] of [["RENFE", 0.36], ["141F 2413", -0.38]] as const) {
      const width = strokeWidth(text, w, gap);
      m.facets("plateText", strokeText(text, zc + width / 2, 0.96, h, w, gap, true).map(([u, v]): Vec3 => [X, v, u]), [1, 0, 0]);
    }
  });
  m.scope("brake hose", () => {
    pipe(t, "black", [[0.62, 0.84, -0.4], [0.46, 0.9, -0.4], [0.34, 0.8, -0.4], [0.32, 0.55, -0.38], [0.42, 0.4, -0.34], [0.55, 0.42, -0.32]], 0.036, 6);
    // the hook hanging under the drawbar
    pipe(t, "steelDark", [[0.28, 1.0, 0], [0.27, 0.62, 0], [0.33, 0.52, 0], [0.4, 0.56, 0]], 0.03, 5);
  });
}

/** Everything of the engine the steam kit does not draw. */
export function engineBody(t: Steam): void {
  boiler(t);
  chimney(t);
  smokeboxFront(t);
  footplateFront(t);
  deflectors(t);
  footplate(t);
  pipework(t);
  cab(t);
  beamFace(t);
}

// --- the tender ---

/**
 * The tender's measures: the tank's front and rear; the red edge's top; the sides' top and the lid's over it back to
 * `cut`, where they slope down to `low` at `lowX`; the half width.
 */
export const TANK = { x0: 1.75, x1: 8.35, edge: 1.7, side: 3.68, lid: 3.93, cut: 5.75, lowX: 6.6, low: 2.74, half: 1.47 };
/** The cab's rear wall on the tender: the sheet behind the arched entrance and the roof reaching forward over it. */
export const SHROUD = { x0: 0.95, x1: 1.66, roof0: 0.38 };
/** The round belly under the tank: its right half section, centre to edge. */
const BELLY: Pt[] = [[0.6, 1.16], [1.0, 1.2], [1.26, 1.32], [1.41, 1.48], [1.455, TANK.edge - 0.02]];

/** One tender truck's outside frame over its two axles: riveted plates, big round-lidded boxes, wedge-shaped spring seats and hangers. */
export function tenderTruck(t: Steam, axles: readonly number[]): void {
  const [a, b] = [axles[0]!, axles[1]!];
  const z = 1.13;
  for (const s of [-1, 1]) {
    sidePlate(t, "cast", s, [[a + 0.34, 0.74], [b - 0.34, 0.74], [b - 0.34, 0.34], [a + 0.34, 0.34]], z - 0.03, 0.1);
    for (const x of [a + 0.42, (a + b) / 2, b - 0.42]) for (const y of [0.41, 0.54, 0.67]) decal(t, "steelDark", s, [[x - 0.022, y - 0.02], [x + 0.022, y - 0.02], [x, y + 0.026]], z - 0.026);
    t.cylY("cast", (a + b) / 2, s * (z - 0.08), 0.74, 0.82, 0.07, 8);
    for (const [x, k] of [[a, -1], [b, 1]] as const) sidePlate(t, "cast", s, [[x + k * 0.34, 0.74], [x + k * 0.52, 0.72], [x + k * 0.52, 0.42], [x + k * 0.34, 0.4]], z - 0.03, 0.1);
    for (const x of axles) {
      // the box with its great round lid
      t.sideBox("cast", s, x - 0.25, x + 0.25, 0.23, 0.72, 0.92, z + 0.02);
      const lid = ngon(12, 0.2, Math.PI / 12, t.X(x), 0.475);
      t.m.sweep("steelDark", "z", lid, s * (z + 0.01), lid, s * (z + 0.1));
      const cap = ngon(10, 0.13, 0, t.X(x), 0.475);
      t.m.sweep("cast", "z", cap, s * (z + 0.09), cap, s * (z + 0.115));
      // the wedge between the box and the frame, stepped along its foot, and the block down its middle
      sidePlate(t, "cast", s, [[x - 0.36, 1.05], [x + 0.36, 1.05], [x + 0.36, 0.91], [x + 0.1, 0.68], [x - 0.1, 0.68], [x - 0.36, 0.91]], z + 0.03, 0.13);
      t.sideBox("steelDark", s, x - 0.055, x + 0.055, 0.66, 1.0, z + 0.02, z + 0.055);
      // the swing hangers either side
      for (const k of [-0.38, 0.38]) {
        t.cylY("steelDark", x + k, s * (z + 0.0), 0.5, 1.07, 0.045, 6);
        t.cylY("cast", x + k, s * (z + 0.0), 0.4, 0.54, 0.075, 8);
        t.cylY("cast", x + k, s * (z + 0.0), 1.0, 1.09, 0.07, 8);
      }
    }
  }
}

/** The cab's rear wall and roof, carried on the tender ahead of its tank. */
function shroud(t: Steam): void {
  const m = t.m;
  const { x0, x1, roof0 } = SHROUD;
  const [zs, zi] = [1.48, 1.44];
  m.scope("cab rear wall", () => {
    // the entrance's round rear corner: the sheet's edge curves forward to the roof
    const arch: Pt[] = [[x0, 3.18], [x0 - 0.02, 3.4], [x0 - 0.09, 3.54], [x0 - 0.22, 3.62], [roof0 + 0.05, 3.64]];
    for (const s of [-1, 1]) {
      const quads: Pt[][] = [[[x0, 1.94], [x1, 1.94], [x1, 3.72], [x0, 3.72]]];
      for (let i = 1; i < arch.length; i++) {
        const p = arch[i - 1]!;
        const q = arch[i]!;
        quads.push([[q[0], q[1]], [p[0], p[1]], [p[0], 3.72], [q[0], 3.72]]);
      }
      for (const q of quads) {
        sidePlate(t, "paint", s, q.filter((p, i, all) => all.findIndex((o) => o[0] === p[0] && o[1] === p[1]) === i), zs, zs - zi);
      }
      // the door's rail, the yellow brake table
      pipe(t, "pipe", [[x0 + 0.05, 2.0, s * (zs + 0.04)], [x0 + 0.05, 2.75, s * (zs + 0.04)]], 0.018, 6);
      decal(t, "yellow", s, [[1.08, 2.13], [1.5, 2.13], [1.5, 2.33], [1.08, 2.33]], zs + 0.004);
      decal(t, "black", s, [[1.095, 2.145], [1.485, 2.145], [1.485, 2.315], [1.095, 2.315]], zs + 0.007);
      for (const y of [2.18, 2.22, 2.26, 2.3]) decal(t, "yellow", s, [[1.12, y - 0.007], [1.45, y - 0.007], [1.45, y + 0.007], [1.12, y + 0.007]], zs + 0.01);
    }
    t.box("opening", x1 - 0.06, x1 - 0.02, 1.94, 3.72, -zi + 0.002, zi - 0.002);
    const roof = mirrored([[1.485, 3.7], [1.44, 3.92], [1.25, 4.1], [0.93, 4.26], [0.485, 4.37], [0, 4.412]]);
    for (let i = 0; i + 1 < roof.length; i++) {
      const a = roof[i]!;
      const b = roof[i + 1]!;
      m.slab("roof", [[t.X(roof0), a[1], a[0]], [t.X(roof0), b[1], b[0]], [t.X(x1 + 0.06), b[1], b[0]], [t.X(x1 + 0.06), a[1], a[0]]], [0, -0.035, 0]);
    }
    m.slab("opening", roof.map(([z, y]): Vec3 => [t.X(x1 - 0.02), y - 0.036, z * 0.985]), [0.02, 0, 0]);
  });
}

/** Everything of the tender the steam kit does not draw. */
export function tenderBody(t: Steam): void {
  const m = t.m;
  const { x0, x1, edge, side: top, lid, cut, lowX, low, half } = TANK;
  shroud(t);
  m.scope("tank", () => {
    const body = (pts: Pt[], mat: string, h: number): void => {
      const g = pts.map(([x, y]): [number, number] => [t.X(x), y]);
      m.sweep(mat, "z", g, -h, g, h);
    };
    // the lower tank over its whole length, the bunker over it with the sloping rear end
    body([[x0, edge - 0.03], [x1, edge - 0.03], [x1, low], [x0, low]], "paint", half);
    body([[x0, low], [lowX, low], [cut, top], [x0, top]], "paint", half);
    // the leaning lid on the bunker
    const [z1, xe] = [1.2, cut - 0.2];
    const v = (x: number, y: number, z: number): Vec3 => [t.X(x), y, z];
    for (const s of [-1, 1]) m.slab("lid", [v(x0 + 0.02, top, s * (half - 0.005)), v(cut - 0.02, top, s * (half - 0.005)), v(xe, lid, s * z1), v(x0 + 0.02, lid, s * z1)], [0, -0.03, -s * 0.02]);
    m.slab("lid", [v(x0 + 0.02, lid, -z1), v(x0 + 0.02, lid, z1), v(xe, lid, z1), v(xe, lid, -z1)], [0, -0.04, 0]);
    m.slab("lid", [v(cut - 0.02, top, -half + 0.005), v(cut - 0.02, top, half - 0.005), v(xe, lid, z1), v(xe, lid, -z1)], [0.03, -0.01, 0]);
    m.slab("lid", [v(x0 + 0.02, top, -half + 0.005), v(x0 + 0.02, top, half - 0.005), v(x0 + 0.02, lid, z1), v(x0 + 0.02, lid, -z1)], [-0.02, 0, 0]);
  });
  m.scope("tank top", () => {
    t.box("black", 2.3, 4.9, lid - 0.005, lid + 0.05, -0.75, 0.75);
    t.box("casing", 2.9, 3.6, lid + 0.05, lid + 0.09, -0.4, 0.4);
    // the lifting eyes at the lid's corners
    for (const x of [2.05, 5.2]) for (const s of [-1, 1]) m.tube("paint", "z", t.X(x), lid + 0.02, 0.1, 0.055, Math.min(s * 1.1, s * 1.14), Math.max(s * 1.1, s * 1.14), 10);
    // the hoops of the rear ladder over the slope, the water filler on the low rear part
    for (const z of [-0.62, -0.22]) pipe(t, "black", [[6.45, 2.95, z], [6.1, 4.1, z], [5.98, 4.2, z], [5.86, 4.1, z], [5.72, 3.72, z]], 0.018, 5);
    for (const y of [3.05, 3.3, 3.55]) { const x = lowX - ((y - low) / (top - low)) * (lowX - cut) + 0.09; pipe(t, "black", [[x, y, -0.62], [x, y, -0.22]], 0.014, 4); }
    t.cylY("casing", 7.5, 0.35, low, low + 0.14, 0.32, 14);
    t.cylY("black", 7.5, 0.35, low + 0.14, low + 0.17, 0.35, 14);
    t.box("black", 7.1, 7.9, low, low + 0.05, -1.1, -0.35);
    for (const s of [-1, 1]) t.sideBox("paint", s, lowX, x1, low - 0.005, low + 0.05, half - 0.03, half + 0.012);
  });
  m.scope("belly", () => {
    t.section("casing", x0 + 0.05, x1 - 0.12, mirrored(BELLY));
    for (const x of [3.0, 4.6, 6.3]) t.section("seam", x - 0.02, x + 0.02, mirrored(BELLY.map(([z, y]): Pt => [z + 0.006, y < 1.6 ? y - 0.006 : y - 0.004])));
  });
  m.scope("red edge", () => {
    // along the tank's foot, stepping up under the cab's rear wall and down the front steps; down the rear corners
    const quads: Pt[][] = [
      [[x0 + 0.05, edge], [x1 + 0.02, edge], [x1 + 0.02, edge - 0.09], [x0 + 0.05, edge - 0.09]],
      [[x0 - 0.05, 1.93], [x0 + 0.05, 1.93], [x0 + 0.05, edge - 0.09], [x0 - 0.05, edge]],
      [[0.7, 1.93], [x0 - 0.05, 1.93], [x0 - 0.05, 1.84], [0.7, 1.84]],
      [[0.7, 1.84], [0.79, 1.84], [0.79, 0.96], [0.7, 0.96]],
      [[x1 - 0.07, edge - 0.09], [x1 + 0.02, edge - 0.09], [x1 + 0.02, 0.86], [x1 - 0.07, 0.86]],
    ];
    for (const s of [-1, 1]) for (const q of quads) sidePlate(t, "red", s, q, half + 0.03, 0.045);
  });
  m.scope("front platform", () => {
    t.box("black", 0.3, x0 + 0.06, 1.78, 1.94, -1.42, 1.42);
    t.box("black", 0.45, 0.6, 0.8, 1.78, -1.0, 1.0);
    t.box("steelDark", 0, 0.46, 0.95, 1.07, -0.12, 0.12);
    for (const s of [-1, 1]) {
      sidePlate(t, "black", s, [[0.74, 0.42], [1.02, 0.42], [1.02, 1.8], [0.74, 1.8]], 1.24, 0.03);
      for (const y of [0.45, 0.93, 1.4]) t.sideBox("iron", s, 0.7, 1.06, y, y + 0.04, 1.1, 1.44);
      t.cylX("iron", 1.0, 1.6, s * 1.2, 1.62, 0.09, 8);
    }
  });
  m.scope("tank seams and fittings", () => {
    for (const s of [-1, 1]) {
      const z = half + 0.004;
      const line = (a: number, b: number, y0: number, y1: number): void => decal(t, "seam", s, [[a, y0], [b, y0], [b, y1], [a, y1]], z);
      line(x0 + 0.02, x1 - 0.02, low - 0.03, low - 0.008);
      for (const x of [2.55, 3.55, 4.75, 5.55]) line(x - 0.011, x + 0.011, edge + 0.01, top - 0.02);
      for (const x of [6.5, 7.4]) line(x - 0.011, x + 0.011, edge + 0.01, low - 0.04);
      pipe(t, "pipe", [[x0 + 0.02, 3.05, s * (half + 0.055)], [6.0, 3.05, s * (half + 0.055)]], 0.02, 6);
      for (const x of [1.95, 3.9, 5.9]) t.sideBox("pipe", s, x - 0.02, x + 0.02, 3.03, 3.07, half - 0.005, half + 0.055);
      // the oval works plate and the white tag under the number
      decal(t, "brassDull", s, ngon(10, 1, 0).map(([a, b]): Pt => [3.9 + a * 0.08, 2.45 + b * 0.1]), z + 0.002);
      t.sideBox("grey", s, 3.83, 3.97, 2.05, 2.25, half - 0.005, half + 0.008);
    }
    numberPlate(t, 3.9, 2.85, half, 0.085);
  });
  m.scope("rear wall", () => {
    // the frame's black end plate behind the red corner, the ladder and the two lamps
    t.box("black", x1 - 0.12, x1 - 0.002, 0.82, edge - 0.031, -half + 0.01, half - 0.01);
    for (const z of [-0.62, -0.22]) pipe(t, "black", [[x1 + 0.07, 1.62, z], [x1 + 0.07, low + 0.3, z], [x1 - 0.1, low + 0.36, z], [x1 - 0.2, low, z]], 0.018, 5);
    for (const y of [1.75, 2.02, 2.29, 2.56]) pipe(t, "black", [[x1 + 0.07, y, -0.62], [x1 + 0.07, y, -0.22]], 0.014, 4);
    t.box("seam", x1 - 0.01, x1 + 0.007, 2.2, 2.225, -half + 0.02, half - 0.02);
    lamp(t, -1, x1 + 0.2, low + 0.12, 0.95, 0.1, 0.22);
    for (const z of [-0.95, 0.95]) lamp(t, -1, x1 + 0.22, 1.72, z, 0.09, 0.22);
  });
  m.scope("square buffer heads", () => {
    for (const z of [-0.875, 0.875]) t.box("steelDark", 8.92, 8.963, 0.85, 1.27, z - 0.21, z + 0.21);
  });
}
