// The engine of the NS 3700 as 3737 stands in the Spoorwegmuseum (nl3700.ts).
// Its measures come from cameras fitted to four side and three-quarter
// photographs (assets/ns-3700/SOURCES.md), which agree within 2 cm and put the
// axles on Beyer Peacock's round figures: 7'3" in the bogie, 8'0", 7'0" and 6'10"
// behind it. All four cylinders drive the LEADING coupled axle; the valve gear is
// inside the frames, and only the lever its crosshead works shows outside.
//
// Source metres: x from the front buffer heads rearward, y up from the rail top.

import { ngon } from "./meshBuilder.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { bar, type RodName, type SteamWheel } from "./steamGear.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { arcPts, endText, face, NUMBER, oilLamp, ovalPlate, PALETTE, sheet, sideFace, sideText, type Station } from "./nl3700Kit.ts";

/** The cab roof's rear edge, where the tender begins: 18.48 m with its 6.30 m. */
export const END = 12.18;
const LEAD = [1.61, 3.82];
const COUPLED = [6.258, 8.392, 10.475];
/** The barrel; the smokebox wrapper round the same axis. */
const BY = 2.76;
const BR = 0.865;
const SR = 0.93;
const SMOKEBOX = [1.95, 3.56] as const;
const FIREBOX0 = 7.68;
const CHIMNEY = { x: 2.8, top: 4.52 };
const DOME = { x: 5.6, top: 4.36, r: 0.45 };
const VALVES_X = 9.3;
/** The running board's top along the engine, and its half width. */
const RB = 1.68;
const HALF = 1.37;
const DECK = 1.42;
/** The cab: its front, the rear edge of its side sheets, its side and eaves. */
const CAB0 = 9.92;
const CAB1 = 11.56;
const CAB_W = 1.43;
const EAVES = 3.58;
const SIDE_WINDOWS = [[10.15, 10.72], [10.8, 11.38]] as const;
const SILL = 2.83;
const LINTEL = 3.51;
/** The roof's arch, right half from the eaves to the crown. */
const ROOF: Pt[] = [[1.49, 3.55], [1.4, 3.72], [1.2, 3.87], [0.9, 3.99], [0.5, 4.08], [0, 4.11]];
const CYL = { x0: 2.25, x1: 3.35, y: 0.97, r: 0.3, z: 1.06 };
const CRANK = 0.33;
/** The slide bars' heights and the plane they stand in. */
const BARS = [1.2, 0.79] as const;
const BAR_Z = [1.0, 1.09] as const;

/** A turned shape about the vertical axis at source x: the (radius, y) profile, listed so its outside lies on its right going up. */
function lathe(t: Steam, mt: string, x: number, z: number, profile: readonly Pt[], n: number): void {
  const X = t.X(x);
  for (let i = 0; i + 1 < profile.length; i++) {
    const [r0, y0] = profile[i]!;
    const [r1, y1] = profile[i + 1]!;
    for (let k = 0; k < n; k++) {
      const a = ((k - 0.5) / n) * Math.PI * 2;
      const b = ((k + 0.5) / n) * Math.PI * 2;
      const mid = (k / n) * Math.PI * 2;
      const P = (r: number, w: number, y: number): Vec3 => [X + r * Math.cos(w), y, z + r * Math.sin(w)];
      const pts: Vec3[] = [];
      if (r0 > 1e-6) pts.push(P(r0, a, y0), P(r0, b, y0), P(r1, b, y1));
      if (r1 > 1e-6) pts.push(P(r0, a, y0), P(r1, b, y1), P(r1, a, y1));
      t.m.facets(mt, pts, [(y1 - y0) * Math.cos(mid), r0 - r1, (y1 - y0) * Math.sin(mid)]);
    }
  }
}

/** An upright cylinder closed at both ends. */
function drum(t: Steam, mt: string, x: number, z: number, y0: number, y1: number, r: number, n = 10): void {
  lathe(t, mt, x, z, [[0, y0], [r, y0], [r, y1], [0, y1]], n);
}

/** A pipe through source points (x, y, z). */
function pipe(t: Steam, mt: string, pts: readonly Vec3[], r: number, n = 4): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    t.m.rod(mt, [t.X(a[0]), a[1], a[2]], [t.X(b[0]), b[1], b[2]], r, n);
  }
}

// --- boiler ---

/**
 * The smokebox's right half from the crown down: round to 35 degrees under the
 * axis, then the sides sweep inward in one concave curve to the foot on the board.
 */
const SMOKEBOX_HALF: Pt[] = [
  ...Array.from({ length: 12 }, (_, i): Pt => {
    const a = ((90 - (i * 125) / 11) * Math.PI) / 180;
    return [SR * Math.cos(a), BY + SR * Math.sin(a)];
  }),
  [0.69, 2.11], [0.638, 1.99], [0.61, 1.86], [0.605, 1.76], [0.64, RB - 0.01],
];

/** The smokebox's skin `off` proud of its section, from source x0 to x1. */
function wrapper(t: Steam, mt: string, x0: number, x1: number, off: number): void {
  const out = SMOKEBOX_HALF.map(([z, y], i): Pt => {
    const p = SMOKEBOX_HALF[Math.max(0, i - 1)]!;
    const q = SMOKEBOX_HALF[Math.min(SMOKEBOX_HALF.length - 1, i + 1)]!;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return i === 0 ? [0, y + off] : [z + (off * (p[1] - q[1])) / l, y + (off * (q[0] - p[0])) / l];
  });
  const [Xa, Xb] = [t.X(x0), t.X(x1)];
  for (const s of [-1, 1]) {
    for (let i = 0; i + 1 < out.length; i++) {
      const a = out[i]!;
      const b = out[i + 1]!;
      const n: Vec3 = [0, b[0] - a[0], s * (a[1] - b[1])];
      t.m.facets(mt, [[Xa, a[1], s * a[0]], [Xb, a[1], s * a[0]], [Xb, b[1], s * b[0]], [Xa, a[1], s * a[0]], [Xb, b[1], s * b[0]], [Xa, b[1], s * b[0]]], n);
      // the two ends: the whole plate of the smokebox, a narrow rim of a strip
      for (const [X, e] of [[Xa, 1], [Xb, -1]] as const) {
        if (off === 0) t.m.facets(mt, [[X, BY, 0], [X, a[1], s * a[0]], [X, b[1], s * b[0]]], [e, 0, 0]);
        else {
          const c = SMOKEBOX_HALF[i]!;
          const d = SMOKEBOX_HALF[i + 1]!;
          t.m.facets(mt, [[X, a[1], s * a[0]], [X, b[1], s * b[0]], [X, d[1], s * d[0]], [X, a[1], s * a[0]], [X, d[1], s * d[0]], [X, c[1], s * c[0]]], [e, 0, 0]);
        }
      }
    }
    if (off === 0) {
      const foot = out[out.length - 1]!;
      for (const [X, e] of [[Xa, 1], [Xb, -1]] as const) t.m.facets(mt, [[X, BY, 0], [X, foot[1], 0], [X, foot[1], s * foot[0]]], [e, 0, 0]);
    }
  }
}

/** Points about every `pitch` metres down the smokebox's right half, `inset` inside it, with the outward normal. */
function rivetLine(inset: number, pitch: number): Array<{ z: number; y: number }> {
  const out: Array<{ z: number; y: number }> = [];
  let left = pitch / 2;
  for (let i = 0; i + 1 < SMOKEBOX_HALF.length; i++) {
    const a = SMOKEBOX_HALF[i]!;
    const b = SMOKEBOX_HALF[i + 1]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [dz, dy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    while (left < l) {
      out.push({ z: a[0] + dz * left + dy * inset, y: a[1] + dy * left - dz * inset });
      left += pitch;
    }
    left -= l;
  }
  return out;
}

function boiler(t: Steam): void {
  const m = t.m;
  m.scope("smokebox", () => {
    wrapper(t, "smokebox", SMOKEBOX[0], SMOKEBOX[1], 0);
    // the flanges at both ends, and their rivets
    wrapper(t, "smokebox", SMOKEBOX[0] + 0.03, SMOKEBOX[0] + 0.1, 0.012);
    wrapper(t, "brass", SMOKEBOX[1] - 0.025, SMOKEBOX[1] + 0.01, 0.01);
  });
  m.scope("smokebox rivets", () => {
    const X = t.X(SMOKEBOX[0]);
    const heads: Vec3[] = [];
    for (const { z, y } of rivetLine(0.045, 0.135)) for (const s of [-1, 1]) heads.push([X, y, s * z]);
    for (const [x, y, z] of heads) {
      const k = 0.014;
      const ring: Vec3[] = [[x, y - k, z - k], [x, y - k, z + k], [x, y + k, z + k], [x, y + k, z - k]];
      for (let i = 0; i < 4; i++) m.facets("doorRing", [ring[i]!, ring[(i + 1) % 4]!, [x + 0.014, y, z]], [1, 0, 0]);
    }
    for (const x of [SMOKEBOX[0] + 0.14, SMOKEBOX[1] - 0.07]) for (const { z, y } of rivetLine(-0.001, 0.25)) for (const s of [-1, 1]) {
      const k = 0.014;
      const n: Vec3 = y > 2.2 ? [0, (y - BY) / SR, (s * z) / SR] : [0, 0, s];
      const u: Vec3 = [0, n[2], -n[1]];
      const at = (a: number, b: number, h: number): Vec3 => [t.X(x) + a, y + u[1] * b + n[1] * h, s * z + u[2] * b + n[2] * h];
      const ring: Vec3[] = [at(-k, -k, 0), at(k, -k, 0), at(k, k, 0), at(-k, k, 0)];
      for (let i = 0; i < 4; i++) m.facets("smokebox", [ring[i]!, ring[(i + 1) % 4]!, at(0, 0, 0.014)], n);
    }
  });
  m.scope("barrel", () => {
    t.cylX("paint", SMOKEBOX[1], FIREBOX0 + 0.02, 0, BY - 0.005, BR, 28, false);
    for (const x of [4.96, 6.32]) t.cylX("band", x - 0.022, x + 0.022, 0, BY - 0.005, BR + 0.003, 28, false);
  });
  m.scope("firebox", () => {
    // the square-shouldered Belpaire box over the narrow lower part between the wheels
    t.section("paint", FIREBOX0, CAB0 + 0.03, mirrored([[0.72, 2.0], [0.89, 2.3], [0.9, 3.3], [0.87, 3.5], [0.77, 3.64], [0.62, 3.69], [0, 3.7]]));
    t.section("paint", FIREBOX0 + 0.03, CAB0 + 0.03, mirrored([[0.6, RB - 0.02], [0.6, 2.1]]));
    t.section("band", FIREBOX0 + 0.05, FIREBOX0 + 0.09, mirrored([[0.72, 1.995], [0.896, 2.298], [0.907, 3.3], [0.877, 3.505], [0.774, 3.646], [0.622, 3.697], [0, 3.707]]), false);
    t.section("copper", CAB0 - 0.045, CAB0 - 0.015, mirrored([[0.72, 1.99], [0.9, 2.295], [0.912, 3.3], [0.882, 3.508], [0.778, 3.652], [0.624, 3.703], [0, 3.713]]), false);
  });
}

function smokeboxDoor(t: Steam): void {
  const m = t.m;
  m.scope("smokebox door", () => {
    const y = BY + 0.02;
    const X = t.X(SMOKEBOX[0]);
    const n = 24;
    const ring = (r: number) => ngon(n, r, Math.PI / n, 0, y);
    m.tube("doorRing", "x", 0, y, 0.745, 0.705, X - 0.01, X + 0.035, n, Math.PI / n);
    // the door, domed
    for (const [r0, d0, r1, d1] of [[0.708, 0.01, 0.69, 0.045], [0.69, 0.045, 0.45, 0.085], [0.45, 0.085, 0.2, 0.1]] as const) m.sweep("smokebox", "x", ring(r0), X + d0, ring(r1), X + d1, r1 === 0.2);
    const at = X + 0.1;
    // the hinge: two straps on the engine's left, the post between them
    for (const dy of [0.25, -0.29]) {
      m.slab("doorRing", [[X + 0.098, y + dy - 0.032, -0.3], [X + 0.05, y + dy - 0.032, -0.735], [X + 0.05, y + dy + 0.032, -0.735], [X + 0.098, y + dy + 0.032, -0.3]], [-0.05, 0, 0]);
      t.box("steel", SMOKEBOX[0] - 0.06, SMOKEBOX[0] + 0.01, y + dy - 0.045, y + dy + 0.045, -0.79, -0.735);
    }
    m.rod("steel", [X + 0.045, y - 0.32, -0.765], [X + 0.045, y + 0.28, -0.765], 0.014, 6);
    // the door's rail, the dart's wheel and handle
    m.rod("doorRing", [X + 0.135, y + 0.2, 0.6], [X + 0.135, y + 0.2, -0.56], 0.016, 5);
    for (const z of [0.55, -0.5]) m.rod("steel", [X + 0.06, y + 0.2, z], [X + 0.135, y + 0.2, z], 0.014, 4);
    m.rod("steel", [at - 0.01, y + 0.02, 0], [at + 0.12, y + 0.02, 0], 0.035, 8);
    m.tube("doorRing", "x", 0, y + 0.02, 0.125, 0.1, at + 0.06, at + 0.085, 10);
    for (const a of [0, 1, 2]) {
      const [c, s] = [Math.cos((a * Math.PI) / 3) * 0.11, Math.sin((a * Math.PI) / 3) * 0.11];
      m.rod("doorRing", [at + 0.072, y + 0.02 - s, -c], [at + 0.072, y + 0.02 + s, c], 0.009, 4);
    }
    m.rod("doorRing", [at + 0.11, y + 0.03, 0], [at + 0.11, y - 0.31, 0], 0.015, 6);
    // the lamp's bracket, and the irons beside the smokebox
    t.box("black", SMOKEBOX[0] - 0.33, SMOKEBOX[0] + 0.02, 3.33, 3.36, -0.12, 0.12);
    for (const s of [-1, 1]) {
      m.rod("black", [X - 0.04, 3.32, s * 0.68], [X - 0.04, 3.36, s * 0.98], 0.014, 4);
      t.sideBox("black", s, SMOKEBOX[0] + 0.01, SMOKEBOX[0] + 0.07, 3.32, 3.43, 0.97, 1.03);
    }
  });
  oilLamp(t, 1, 1.63, 3.36, 0, false);
}

function chimneyDomeValves(t: Steam): void {
  const m = t.m;
  m.emit("smoke", [t.X(CHIMNEY.x), CHIMNEY.top, 0], 0.2);
  m.scope("chimney", () => {
    // the black stem on its flared foot, and the wide copper cap
    lathe(t, "smokebox", CHIMNEY.x, 0, [[0.33, 3.6], [0.29, 3.7], [0.238, 3.79], [0.214, 3.92], [0.21, 4.26]], 18);
    lathe(t, "copper", CHIMNEY.x, 0, [[0.205, 4.235], [0.222, 4.24], [0.222, 4.31], [0.24, 4.37], [0.275, 4.415], [0.318, 4.447], [0.326, 4.475], [0.305, 4.505], [0.22, CHIMNEY.top], [0.185, 4.48]], 18);
    lathe(t, "black", CHIMNEY.x, 0, [[0.185, 4.48], [0.17, 4.3], [0, 4.3]], 18);
  });
  m.scope("dome", () => {
    lathe(t, "brass", DOME.x, 0, [
      [0.53, 3.36], [0.5, 3.58], [0.465, 3.68], [DOME.r, 3.78], [DOME.r, 4.08],
      ...arcPts(DOME.r - 0.25, 4.08, 0.25, 0.22, 20, 76, 3), [0, 4.325],
    ], 16);
    t.cylY("brass", DOME.x, 0, 4.315, DOME.top, 0.035, 8);
  });
  m.scope("safety valves", () => {
    lathe(t, "brass", VALVES_X, 0, [[0.37, 3.66], [0.33, 3.72], [0.27, 3.8], [0.245, 3.9], [0.25, 4.0], [0.285, 4.09], [0.31, 4.12], [0.3, 4.145], [0.26, 4.145], [0.24, 4.1]], 16);
    lathe(t, "black", VALVES_X, 0, [[0.24, 4.1], [0, 4.1]], 16);
    for (const d of [-0.1, 0.1]) t.cylY("brass", VALVES_X + d, 0, 4.09, 4.19, 0.05, 8);
    // the whistle ahead of the cab
    drum(t, "brass", 9.76, 0.3, 3.66, 3.96, 0.025, 6);
    drum(t, "brass", 9.76, 0.3, 3.96, 4.13, 0.045, 7);
  });
}

// --- the board and what stands on it ---

function splasher(t: Steam, x: number, plate: boolean): void {
  const m = t.m;
  const [cy, r, n] = [1.07, 1.03, 10];
  const a0 = Math.asin((RB - 0.02 - cy) / r);
  const at = (i: number, k: number): Pt => {
    const a = a0 + ((Math.PI - 2 * a0) * i) / n;
    return [x + k * Math.cos(a), cy + k * Math.sin(a)];
  };
  const arc = Array.from({ length: n + 1 }, (_, i) => at(i, r)).map(([a, y]): [number, number] => [t.X(a), y]);
  for (const s of [-1, 1]) {
    m.sweep("paint", "z", arc, s * 0.58, arc, s * 0.95);
    // the polished beading round the edge and the second, thinner one inside it
    const strip = (mt: string, k0: number, k1: number, z: number) => {
      const face: Vec3[] = [];
      for (let i = 0; i < n; i++) {
        const q = [at(i, k0), at(i + 1, k0), at(i + 1, k1), at(i, k1)].map(([a, y]): Vec3 => [t.X(a), Math.max(y, RB), s * z]);
        face.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
      }
      m.facets(mt, face, [0, 0, s]);
    };
    strip("brass", r, r - 0.085, 0.958);
    strip("brass", r - 0.19, r - 0.225, 0.958);
    // the maker's name on the leading pair
    if (plate) strip("plateText", r - 0.1, r - 0.175, 0.956);
  }
}

function board(t: Steam): void {
  const m = t.m;
  m.scope("splashers", () => {
    splasher(t, COUPLED[0]!, true);
    splasher(t, COUPLED[1]!, false);
  });
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      t.cylX("steel", 2.18, CAB0 - 0.02, s * 0.985, 2.87, 0.018, 6);
      for (const x of [2.3, 3.5, 5.0, 6.6, 8.6]) m.rod("steel", [t.X(x), 2.87, s * 0.84], [t.X(x), 2.87, s * 0.985], 0.026, 4);
      // the ejector pipe under it
      pipe(t, "copper", [[2.96, 2.55, s * 0.9], [3.05, 2.63, s * 0.94], [6.9, 2.63, s * 0.94]], 0.022);
    }
  });
  m.scope("air pump", () => {
    // right side: the ribbed air cylinder through the board, the steam cylinder on it
    const [x, z] = [7.17, 1.15];
    drum(t, "black", x, z, 1.42, 1.5, 0.1);
    drum(t, "black", x, z, 1.5, 2.16, 0.145);
    for (let i = 0; i < 4; i++) drum(t, "black", x, z, 1.76 + i * 0.1, 1.785 + i * 0.1, 0.172);
    drum(t, "black", x, z, 2.16, 2.3, 0.08, 8);
    drum(t, "black", x, z, 2.3, 2.34, 0.16);
    drum(t, "paint", x, z, 2.34, 2.66, 0.135);
    drum(t, "black", x, z, 2.66, 2.72, 0.16);
    drum(t, "black", x, z, 2.72, 2.83, 0.085, 8);
    drum(t, "brass", x, z, 2.83, 2.9, 0.03, 6);
    for (const y of [1.72, 2.31]) t.box("black", x - 0.07, x + 0.07, y, y + 0.05, 0.8, 1.05);
    for (const d of [-0.1, 0.1]) pipe(t, "steel", [[x + d, 2.16, z + 0.08], [x + d, 2.3, z + 0.08]], 0.018, 5);
    pipe(t, "copper", [[x - 0.13, 2.5, z + 0.02], [x - 0.3, 2.45, 1.05], [x - 0.3, 2.9, 1.03], [x - 0.3, 3.1, 0.8]], 0.022);
    pipe(t, "copper", [[x + 0.13, 2.42, z], [x + 0.28, 2.38, 1.06], [x + 0.28, 1.7, 1.06]], 0.022);
  });
  m.scope("reversing gear", () => {
    // right side: the long rod from the box at the cab to the lever on the board
    const Z = [0.925, 0.95] as const;
    m.slab("doorRing", ([[8.64, 2.625], [8.64, 2.675], [5.08, 2.285], [5.08, 2.235]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, Z[1]]), [0, 0, Z[0] - Z[1]]);
    m.slab("doorRing", ([[5.07, 1.8], [5.17, 1.8], [5.14, 2.31], [5.08, 2.31]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, 0.985]), [0, 0, -0.03]);
    t.cylZ("steel", 5.11, 2.26, 0.92, 1.0, 0.035, 8);
    t.cylZ("steel", 5.11, 1.83, 0.7, 1.03, 0.05, 8);
    t.sideBox("steel", 1, 4.9, 5.2, RB - 0.005, 1.8, 0.88, 1.04);
    t.sideBox("paint", 1, 8.62, 9.39, 2.43, 2.82, 0.89, 0.962);
  });
  m.scope("feedwater heater", () => {
    // left side: the heater over the leading driver, the feed pump against the middle splasher
    const z = -1.165;
    t.cylX("paint", 5.28, 6.78, z, 2.02, 0.19, 14, false);
    for (const [a, b, r] of [[5.24, 5.3, 0.212], [6.76, 6.83, 0.212], [5.9, 5.94, 0.196], [6.52, 6.56, 0.196]] as const) t.cylX("black", a, b, z, 2.02, r, 14, r > 0.2);
    for (const x of [5.5, 6.56]) t.box("black", x - 0.05, x + 0.05, RB - 0.005, 1.88, z - 0.12, z + 0.12);
    for (const x of [5.55, 6.5]) t.cylY("black", x, z, 2.19, 2.24, 0.06, 8);
    pipe(t, "copper", [[5.55, 2.23, z], [5.57, 2.38, z + 0.01], [5.66, 2.44, z + 0.05], [5.76, 2.38, z + 0.12], [5.8, 2.2, -0.97]], 0.032);
    pipe(t, "copper", [[6.5, 2.23, z], [6.52, 2.4, z + 0.01], [6.6, 2.46, z + 0.05], [6.69, 2.4, z + 0.12], [6.72, 2.22, -0.97]], 0.032);
    pipe(t, "copper", [[5.3, 2.1, z + 0.08], [5.3, 2.34, -1.04], [5.5, 2.5, -1.0], [5.52, 2.78, -0.97]], 0.032);
    drum(t, "brass", 5.52, -0.97, 2.7, 2.98, 0.045, 7);
    const pump = (x: number, parts: ReadonlyArray<readonly [string, number, number, number]>) => { for (const [mt, y0, y1, r] of parts) drum(t, mt, x, -1.15, y0, y1, r, 9); };
    pump(7.55, [["paint", RB - 0.005, 2.12, 0.13], ["black", 2.12, 2.3, 0.06], ["black", 2.3, 2.35, 0.15], ["paint", 2.35, 2.62, 0.13], ["black", 2.62, 2.67, 0.15], ["black", 2.67, 2.8, 0.085]]);
    pump(7.89, [["paint", 1.76, 2.32, 0.16], ["black", 2.32, 2.36, 0.175], ["paint", 2.36, 2.84, 0.14], ["paint", 2.84, 2.9, 0.1], ["black", RB - 0.005, 1.76, 0.1]]);
    pipe(t, "copper", [[8.04, 2.1, -1.15], [8.25, 2.12, -1.15], [8.27, 1.95, -1.1], [8.27, 1.7, -1.1]], 0.035);
    pipe(t, "copper", [[7.42, 2.5, -1.13], [7.32, 2.45, -1.02], [7.3, 2.7, -0.97], [7.3, 3.2, -0.82], [7.3, 3.42, -0.58]], 0.025);
  });
  m.scope("lubricators", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 3.72, 4.02, RB - 0.005, 1.93, 0.82, 1.06);
      t.cylX("steel", 3.68, 3.72, s * 0.94, 1.82, 0.075, 10);
      // the oil pipes lie along the smokebox's foot on the right
      if (s > 0) for (const [dz, y] of [[0.72, 1.86], [0.78, 1.8], [0.84, 1.75]] as const) pipe(t, "copper", [[3.72, y, s * 0.9], [3.5, y, s * dz], [2.35, y, s * dz], [2.3, RB - 0.01, s * dz]], 0.014, 4);
    }
  });
}

function frontEnd(t: Steam): void {
  const m = t.m;
  m.scope("front deck", () => {
    for (const s of [-1, 1]) {
      // the frames' front ends under the deck, the handrail posts, the lamps
      sheet(t, "frame", s, [{ x: 0.78, lo: 0.95, hi: DECK - 0.045 }, { x: 1.3, lo: 0.95, hi: DECK - 0.045 }, { x: 1.5, lo: 1.0, hi: 1.52 }], 1.2, 0.03);
      m.rod("steel", [t.X(0.69), DECK - 0.01, s * 1.22], [t.X(0.69), 2.16, s * 1.22], 0.02, 6);
            oilLamp(t, 1, 0.64, DECK, s * 0.87);
      // the buffers' base plates
      t.sideBox("black", s, 0.585, 0.63, 0.89, 1.26, 0.68, 1.07);
      // the steps at the beam's ends, the shunters' handrail under the buffers
      t.sideBox("black", s, 0.84, 1.02, 0.34, 0.96, 1.18, 1.205);
      for (const y of [0.33, 0.66]) t.sideBox("tyre", s, 0.8, 1.06, y, y + 0.03, 1.06, 1.34);
      m.rod("steel", [t.X(0.5), 0.83, s * 0.58], [t.X(0.5), 0.83, s * 1.14], 0.014, 4);
      for (const z of [0.58, 1.14]) m.rod("steel", [t.X(0.5), 0.826, s * z], [t.X(0.64), 0.95, s * z], 0.014, 3);
      // the brake and heating hoses
      pipe(t, "black", [[0.62, 1.12, s * 0.32], [0.5, 1.12, s * 0.33], [0.45, 0.95, s * 0.37], [0.5, 0.64, s * 0.43]], 0.03);
    }
    // the screw coupling hanging from the hook
    for (const z of [-0.05, 0.05]) m.rod("black", [t.X(0.3), 1.05, z], [t.X(0.36), 0.72, z], 0.018, 5);
    t.box("black", 0.3, 0.42, 0.66, 0.73, -0.1, 0.1);
    m.rod("black", [t.X(0.36), 0.68, 0], [t.X(0.4), 0.4, 0], 0.03, 6);
  });
  m.scope("beam number", () => {
    const x = 0.6;
    endText(t, "white", 1, "N", x, 0.38, 1.17, 0.14);
    endText(t, "white", 1, "o", x, 0.275, 1.22, 0.1);
    t.m.facets("white", ([[1.19, 0.24], [1.19, 0.31], [1.205, 0.31], [1.19, 0.24], [1.205, 0.31], [1.205, 0.24]] as Pt[]).map(([y, z]): Vec3 => [t.X(x), y, z]), [1, 0, 0]);
    endText(t, "white", 1, NUMBER, x, -0.27, 1.17, 0.14);
  });
}

// --- the cab ---

/** A window's outline: upright sides, the top corners rounded by r. */
const roundTop = (a: number, b: number, y0: number, y1: number, r: number): Pt[] => [[a, y0], [b, y0], ...arcPts(b - r, y1 - r, r, r, 0, 90, 3), ...arcPts(a + r, y1 - r, r, r, 90, 180, 3)];

function cab(t: Steam): void {
  const m = t.m;
  // the sheet's lower edge: on the board, then curved down behind it to the low sole
  const drop = (x: number): number => {
    if (x <= 10.72) return RB - 0.01;
    if (x >= 10.96) return 1.29;
    const k = (x - 10.72) / 0.24;
    return 1.29 + (RB - 0.01 - 1.29) * 0.5 * (1 + Math.cos(Math.PI * k));
  };
  const bend = [10.72, 10.78, 10.84, 10.9, 10.96];
  m.scope("cab sheets", () => {
    const stations: Station[] = [{ x: CAB0, lo: RB - 0.01, hi: EAVES }, ...bend.map((x) => ({ x, lo: drop(x), hi: EAVES })), { x: CAB1, lo: 1.29, hi: EAVES }];
    // behind the pillar only the curved corner under the roof
    for (const [x, lo] of [[CAB1, 3.02], [11.63, 3.2], [11.74, 3.34], [11.9, 3.45], [12.14, 3.52]] as const) stations.push({ x, lo, hi: EAVES });
    for (const s of [-1, 1]) {
      sheet(t, "paint", s, stations, CAB_W, 0.035);
      // the dark sole along the sheet's foot, carrying on from the board's edge
      sheet(t, "black", s, [{ x: CAB0 - 0.02, lo: RB - 0.1, hi: RB + 0.005 }, ...bend.map((x) => ({ x, lo: drop(x) - 0.09, hi: drop(x) + 0.015 })), { x: 11.7, lo: 1.2, hi: 1.305 }], CAB_W + 0.018, 0.06);
      // the rear pillar's edge and its grab rail
      t.sideBox("band", s, CAB1 - 0.03, CAB1 + 0.008, 1.305, 3.02, CAB_W - 0.04, CAB_W + 0.01);
      m.rod("doorRing", [t.X(CAB1 + 0.05), 1.55, s * (CAB_W + 0.01)], [t.X(CAB1 + 0.05), 2.75, s * (CAB_W + 0.01)], 0.017, 4);
      for (const y of [1.57, 2.73]) m.rod("doorRing", [t.X(CAB1 - 0.01), y, s * (CAB_W - 0.01)], [t.X(CAB1 + 0.05), y, s * (CAB_W + 0.01)], 0.017, 4);
    }
    // the front sheet
    const half: Pt[] = [[CAB_W - 0.036, RB - 0.02], [CAB_W - 0.036, EAVES], ...ROOF.slice(1).map(([z, y]): Pt => [z - 0.05, y - 0.02])];
    half[half.length - 1] = [0, ROOF[ROOF.length - 1]![1] - 0.02];
    m.slab("paint", mirrored(half).map(([z, y]): Vec3 => [t.X(CAB0), y, z]), [-0.03, 0, 0]);
    // the floor, and the boiler's back with its fittings
    t.box("black", CAB0 + 0.03, 11.95, 1.5, 1.56, -CAB_W + 0.05, CAB_W - 0.05);
    t.section("interior", CAB0 + 0.03, 10.3, mirrored([[0.8, 1.56], [0.85, 2.9], [0.6, 3.3], [0, 3.38]]));
    t.cylX("steel", 10.3, 10.34, 0, 2.05, 0.2, 12);
    for (const z of [-0.5, 0, 0.5]) t.cylX("brass", 10.3, 10.36, z, 2.9, 0.09, 10);
    for (const z of [-0.3, 0.3]) pipe(t, "copper", [[10.33, 2.3, z], [10.33, 3.2, z * 1.2]], 0.025);
    pipe(t, "steel", [[10.42, 3.0, -0.35], [10.42, 2.6, 0.2]], 0.022);
    // the boxes over the trailing wheels, a seat on each
    for (const s of [-1, 1]) {
      t.sideBox("band", s, CAB0 + 0.045, 11.4, 1.555, 1.95, 0.6, 1.05);
      t.sideBox("teak", s, 10.95, 11.45, 1.95, 2.02, 0.75, CAB_W - 0.045);
    }
  });
  m.scope("cab roof", () => {
    const [x0, x1] = [CAB0 - 0.08, END];
    const P = (x: number, z: number, y: number): Vec3 => [t.X(x), y, z];
    const d = 0.035;
    const quad = (mt: string, p: Vec3[], n: Vec3) => m.facets(mt, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], n);
    for (const s of [-1, 1]) {
      for (let i = 0; i + 1 < ROOF.length; i++) {
        const [a, b] = [ROOF[i]!, ROOF[i + 1]!];
        const n: Vec3 = [0, a[0] - b[0], s * (b[1] - a[1])];
        quad("roof", [P(x0, s * a[0], a[1]), P(x1, s * a[0], a[1]), P(x1, s * b[0], b[1]), P(x0, s * b[0], b[1])], n);
        quad("interior", [P(x0, s * a[0], a[1] - d), P(x1, s * a[0], a[1] - d), P(x1, s * b[0], b[1] - d), P(x0, s * b[0], b[1] - d)], [0, -n[1], -n[2]]);
        for (const [x, e] of [[x0, 1], [x1, -1]] as const) quad("roof", [P(x, s * a[0], a[1]), P(x, s * b[0], b[1]), P(x, s * b[0], b[1] - d), P(x, s * a[0], a[1] - d)], [e, 0, 0]);
      }
      const e = ROOF[0]!;
      quad("roof", [P(x0, s * e[0], e[1]), P(x1, s * e[0], e[1]), P(x1, s * e[0], e[1] - d), P(x0, s * e[0], e[1] - d)], [0, 0, s]);
      // the rain strip curved over the side windows
      for (let i = 0; i < 4; i++) {
        const y = (k: number) => 3.645 + 0.05 * Math.sin((Math.PI * k) / 4);
        const z = s * 1.466;
        m.rod("roof", P(10.1 + i * 0.345, z, y(i)), P(10.1 + (i + 1) * 0.345, z, y(i + 1)), 0.014, 3);
      }
    }
    // the ventilator on the crown
    t.box("roof", 10.75, 11.5, 4.07, 4.17, -0.32, 0.32);
  });
  m.scope("cab windows", () => {
    for (const s of [-1, 1]) {
      for (const [a, b] of SIDE_WINDOWS) {
        const frame = roundTop(a - 0.03, b + 0.03, SILL - 0.03, LINTEL + 0.03, 0.2);
        const pane = roundTop(a + 0.015, b - 0.015, SILL + 0.015, LINTEL - 0.015, 0.17);
        sideFace(t, "band", s, frame, CAB_W + 0.006);
        sideFace(t, "glass", s, pane, CAB_W + 0.011);
        // the pane seen from inside the cab
        face(t, "glass", pane, (x, y) => [t.X(x), y, s * (CAB_W - 0.041)], [0, 0, -s]);
      }
      // the teak doors beside the firebox, glazed above
      const X = t.X(CAB0);
      face(t, "teak", roundTop(0.96, 1.35, 1.95, 3.55, 0.16), (z, y) => [X + 0.006, y, s * z], [1, 0, 0]);
      face(t, "glass", roundTop(1.02, 1.29, 2.75, 3.47, 0.12), (z, y) => [X + 0.011, y, s * z], [1, 0, 0]);
    }
  });
  m.scope("number plates", () => {
    // the oval NEDERLANDSCHE / 3737 / SPOORWEGEN plate
    const [x, y] = [10.8, 2.27];
    for (const s of [-1, 1]) {
      ovalPlate(t, s, x, y, 0.275, 0.165, CAB_W, "brass", "plate");
      const z = CAB_W + 0.015;
      sideText(t, "plateText", s, NUMBER, x, y - 0.06, 0.12, z);
      // the words round the number, 3 cm high, as two strips
      for (const [dy, hx] of [[0.092, 0.15], [-0.102, 0.13]] as const) sideFace(t, "plateText", s, [[x - hx, y + dy - 0.007], [x + hx, y + dy - 0.007], [x + hx, y + dy + 0.007], [x - hx, y + dy + 0.007]], z);
    }
  });
  m.scope("under the cab", () => {
    // the narrow side plates between cab and tank: the tender's on the real one, drawn here where the two
    // models meet, as the tender's own length starts at its tank
    for (const s of [-1, 1]) {
      t.sideBox("paint", s, 11.64, 12.15, 1.47, 2.66, 1.25, 1.28);
      t.sideBox("black", s, 11.63, 12.16, 2.66, 2.69, 1.24, 1.29);
    }
    t.box("frame", 11.45, 11.97, 0.75, 1.25, -0.5, 0.5);
    t.box("black", 11.35, 12.0, 1.24, 1.5, -1.3, 1.3);
    t.box("steel", 12.0, 12.16, 0.98, 1.12, -0.08, 0.08);
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 11.62, 11.99, 0.46, 1.25, 1.24, 1.27);
      for (const y of [0.45, 0.82]) t.sideBox("tyre", s, 11.6, 12.02, y, y + 0.03, 1.12, 1.42);
      // the injectors and their pipes
      t.cylX("brass", 11.3, 11.58, s * 1.0, 1.02, 0.06, 6);
      pipe(t, "copper", [[11.3, 1.02, s * 1.0], [11.02, 1.25, s * 1.08]], 0.03);
    }
    // the ashpan between the frames
    t.box("black", 8.55, 11.3, 0.42, 1.2, -0.46, 0.46);
    t.box("black", 7.8, 10.2, 1.2, RB - 0.06, -0.48, 0.48);
  });
}

// --- the running gear ---

/** A bright rod from a to b with a dark flute along its outer face. */
function fluted(m: MeshBuilder, s: number, a: Pt, b: Pt, wa: number, wb: number, z0: number, z1: number): void {
  bar(m, "rod", s, a, b, wa, wb, z0, z1, false, true);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const u: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const P = (k: number, w: number): Vec3 => [a[0] + u[0] * k - u[1] * w, a[1] + u[1] * k + u[0] * w, s * (z1 + 0.003)];
  const [k0, k1, v0, v1] = [0.17, l - 0.17, wa * 0.5, wb * 0.5];
  m.facets("black", [P(k0, -v0), P(k1, -v1), P(k1, v1), P(k0, -v0), P(k1, v1), P(k0, v0)], [0, 0, s]);
}

function rodShape(m: MeshBuilder, s: number, name: RodName, at: ReadonlyArray<readonly [number, number]>, z0: number, z1: number): void {
  const boss = (mt: string, p: readonly [number, number], r: number, a: number, b: number, n = 12) => {
    const ring = ngon(n, r, Math.PI / n, p[0], p[1]);
    m.sweep(mt, "z", ring, s * a, ring, s * b);
  };
  const block = (mt: string, p: readonly [number, number], hx: number, hy: number, a: number, b: number) => {
    const ring: Array<[number, number]> = [[p[0] - hx, p[1] - hy], [p[0] + hx, p[1] - hy], [p[0] + hx, p[1] + hy], [p[0] - hx, p[1] + hy]];
    m.sweep(mt, "z", ring, s * a, ring, s * b);
  };
  if (name === "coupling-rod") {
    const pins = at.map(([x, y]): Pt => [x, y]);
    fluted(m, s, pins[0]!, pins[1]!, 0.062, 0.062, z0, z1);
    fluted(m, s, pins[1]!, pins[2]!, 0.062, 0.062, z0, z1);
    block("rod", pins[0]!, 0.13, 0.12, z0 - 0.003, z1 + 0.006);
    // the knuckle joint stands behind the middle pin
    boss("rod", pins[1]!, 0.125, z0 - 0.003, z1 + 0.03);
    block("rod", [pins[1]![0] - 0.13, pins[1]![1]], 0.13, 0.066, z0 - 0.002, z1 + 0.018);
    boss("rod", [pins[1]![0] - 0.27, pins[1]![1]], 0.085, z0 - 0.003, z1 + 0.03);
    boss("rod", pins[2]!, 0.125, z0 - 0.003, z1 + 0.03);
    for (const p of [pins[1]!, pins[2]!]) boss("steel", p, 0.05, z1 + 0.02, z1 + 0.045, 8);
    return;
  }
  if (name === "main-rod") {
    const a: Pt = [at[0]![0], at[0]![1]];
    const b: Pt = [at[1]![0], at[1]![1]];
    fluted(m, s, a, b, 0.055, 0.075, z0, z1);
    boss("rod", a, 0.09, z0 - 0.003, z1 + 0.006);
    block("rod", b, 0.14, 0.135, z0 - 0.003, z1 + 0.03);
    block("steel", [b[0], b[1] + 0.15], 0.045, 0.03, z0 + 0.005, z1 + 0.02);
    block("steel", [b[0], b[1] - 0.15], 0.045, 0.03, z0 + 0.005, z1 + 0.02);
    boss("steel", b, 0.07, z1 + 0.02, z1 + 0.05, 10);
    return;
  }
  // the crosshead: a waisted upright between its two black slippers
  const c = at[0]!;
  const [top, foot] = [BARS[0] - 0.026, BARS[1] + 0.026];
  const mid = (top + foot) / 2;
  block("rod", [c[0], mid], 0.085, (top - foot) / 2 - 0.045, z1 - 0.07, z1);
  boss("steel", c, 0.085, z1 - 0.01, z1 + 0.022, 10);
  for (const y of [top - 0.024, foot + 0.024]) block("black", [c[0], y], 0.17, 0.023, 0.985, z1 + 0.006);
}

/**
 * A wheel: the tyre, slender spokes and the large plain boss of the class, more than a
 * quarter of a driver's radius; a driver's crank pin boss stands out of it.
 */
function wheel(m: MeshBuilder, s: number, w: SteamWheel, X: number, ay: number, phi: number | null): void {
  const R = w.d / 2;
  const n = w.spokes * 2;
  const ri = R - 0.075;
  const hub = phi === null ? 0.145 : 0.25;
  m.tube("tyre", "z", X, ay, R, ri, s * 0.68, s * 0.815, n, -Math.PI / 2 + Math.PI / n);
  const boss = ngon(phi === null ? 10 : 14, hub, 0, X, ay);
  m.sweep("wheel", "z", boss, s * 0.69, boss, s * 0.86);
  for (let k = 0; k < w.spokes; k++) {
    const a = ((k + 0.5) / w.spokes) * Math.PI * 2;
    const [c, d] = [Math.cos(a), Math.sin(a)];
    const at = (r: number, h: number, z: number): Vec3 => [X + c * r - d * h, ay + d * r + c * h, s * z];
    const [r0, r1, h0, h1] = [hub - 0.02, ri + 0.01, phi === null ? 0.036 : 0.034, 0.024];
    for (const [z, e] of [[0.795, 1], [0.71, -1]] as const) m.facets("wheel", [at(r0, -h0, z), at(r1, -h1, z), at(r1, h1, z), at(r0, -h0, z), at(r1, h1, z), at(r0, h0, z)], [0, 0, s * e]);
    for (const e of [-1, 1]) m.facets("wheel", [at(r0, e * h0, 0.71), at(r1, e * h1, 0.71), at(r1, e * h1, 0.795), at(r0, e * h0, 0.71), at(r1, e * h1, 0.795), at(r0, e * h0, 0.795)], [-d * e, c * e, 0]);
  }
  if (phi === null) return;
  const pin = ngon(10, 0.12, Math.PI / 10, X + CRANK * Math.cos(phi), ay + CRANK * Math.sin(phi));
  m.sweep("wheel", "z", pin, s * 0.71, pin, s * 0.885);
}

/** What rides the engine's turning unit with each cylinder: the cylinder, guides, brackets and the drivers' brakes. */
function cylinder(m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void {
  const X = (x: number) => END / 2 - x;
  const ring = (r: number, n = 16) => ngon(n, r, Math.PI / n, c.z, c.y);
  const box = (mt: string, x0: number, x1: number, y0: number, y1: number, a: number, b: number) => {
    const sec: Array<[number, number]> = [[s * a, y0], [s * b, y0], [s * b, y1], [s * a, y1]];
    m.sweep(mt, "x", sec, X(x1), sec, X(x0));
  };
  m.sweep("casing", "x", ring(c.r), c.x0 + 0.05, ring(c.r), c.x1 - 0.05);
  for (const [a, b] of [[c.x0, c.x0 + 0.055], [c.x1 - 0.055, c.x1]] as const) m.sweep("doorRing", "x", ring(c.r + 0.022), a, ring(c.r + 0.022), b);
  m.sweep("black", "x", ring(0.16, 12), c.x0 - 0.05, ring(0.16, 12), c.x0 + 0.01);
  m.sweep("steel", "x", ring(0.08, 10), c.x0 - 0.1, ring(0.08, 10), c.x0 - 0.04);
  // the tail rod's tube ahead of the cylinder
  m.sweep("steel", "x", ring(0.055, 10), c.x1 - 0.01, ring(0.055, 10), X(1.42));
  // the casing's flat sheet up to the board, over the steam chest
  const chest: Array<[number, number]> = [[s * 0.84, 1.0], [s * 1.33, 1.06], [s * 1.31, 1.3], [s * 1.22, 1.6], [s * 0.84, 1.6]];
  const wide = chest.map(([z, y]): [number, number] => [z, y]);
  m.sweep("casing", "x", wide, X(3.2), wide, X(2.44));
  m.sweep("black", "x", ngon(12, 0.13, 0, s * 1.0, 1.42), X(3.42), ngon(12, 0.13, 0, s * 1.0, 1.42), X(2.25));
  // the slide bars, and the bracket at their end with the main rod's gap
  for (const y of BARS) box("rod", 3.33, 4.74, y - 0.025, y + 0.025, BAR_Z[0], BAR_Z[1]);
  box("black", 4.74, 4.8, 1.16, 1.6, 0.6, 1.11);
  box("black", 4.74, 4.8, 0.72, 1.16, 0.6, 0.9);
  box("black", 4.74, 4.8, 0.72, 0.83, 0.9, 1.11);
  // the lever's pivot under the board, and its short arm toward the valve
  box("black", 3.86, 3.94, 1.5, 1.6, 0.9, 1.1);
  m.rod("rod", [X(3.9), 1.55, s * 1.12], [X(3.42), 1.44, s * 1.0], 0.02, 6);
  // the drivers' brake blocks, hangers and sand pipes
  for (const x of COUPLED) {
    const f = x - 0.925;
    box("black", f - 0.085, f - 0.015, 0.72, 1.12, 0.7, 0.8);
    box("black", f - 0.06, f - 0.02, 0.55, 1.58, 0.62, 0.7);
    m.rod("steel", [X(f - 0.1), 1.5, s * 0.75], [X(f + 0.12), 0.18, s * 0.75], 0.016, 3);
  }
  // the brake's pull rod inside the wheels, and the frame's stretchers
  m.rod("black", [X(5.0), 0.34, s * 0.6], [X(9.55), 0.34, s * 0.6], 0.025, 6);
  box("frame", 7.27, 7.38, 0.5, 1.5, 0, 0.53);
  box("frame", 4.95, 5.1, 0.5, 1.5, 0, 0.53);
}

/** The bogie: plate frames inside the wheels, the brake cylinder between them, the rods outside. */
function bogie(t: Steam): void {
  const m = t.m;
  for (const s of [-1, 1]) {
    sheet(t, "frame", s, [
      { x: 1.02, lo: 0.52, hi: 0.66 }, { x: 1.3, lo: 0.42, hi: 0.74 }, { x: 2.1, lo: 0.36, hi: 0.78 }, { x: 2.35, lo: 0.24, hi: 0.86 },
      { x: 3.08, lo: 0.24, hi: 0.86 }, { x: 3.33, lo: 0.36, hi: 0.78 }, { x: 4.1, lo: 0.42, hi: 0.74 }, { x: 4.45, lo: 0.5, hi: 0.68 },
    ], 0.66, 0.045);
    // the brake gear: cylinder, blocks on both wheels and the long rod outside them
    t.cylX("black", 2.42, 3.0, s * 0.78, 0.5, 0.115, 12);
    t.cylX("steel", 3.0, 3.05, s * 0.78, 0.5, 0.06, 8);
    for (const [x, e] of [[LEAD[0]!, 1], [LEAD[1]!, -1]] as const) {
      const f = x + e * 0.465;
      t.sideBox("black", s, Math.min(f, f + e * 0.06), Math.max(f, f + e * 0.06), 0.3, 0.62, 0.7, 0.8);
      m.rod("black", [t.X(f + e * 0.07), 0.34, s * 0.64], [t.X(f + e * 0.07), 0.34, s * 0.9], 0.03, 6);
    }
    t.sideBox("black", s, 1.12, 4.5, 0.25, 0.3, 0.865, 0.895);
    for (const x of [1.14, 4.48]) t.cylZ("steel", x, 0.275, s * 0.83, s * 0.92, 0.055, 8);
    // the guard irons ahead of the leading wheels
    m.slab("black", ([[0.98, 0.72], [1.06, 0.72], [1.06, 0.3], [1.0, 0.1], [0.93, 0.1]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, s * 0.76]), [0, 0, -s * 0.09]);
  }
  t.box("frame", 2.5, 2.95, 0.38, 0.8, -0.62, 0.62);
  for (const x of [1.04, 4.36]) t.box("frame", x, x + 0.06, 0.54, 0.65, -0.62, 0.62);
  t.cylY("black", 2.72, 0, 0.8, 1.0, 0.25, 12);
}

export function engineSpec(): LocoSpec {
  return {
    title: "NS 3700",
    palette: PALETTE,
    heads: [0, END],
    beams: { rear: false, y0: 0.88, y1: DECK - 0.041, length: [0.62, 0.62], half: 1.28 },
    runningBoard: { profile: [[0.66, DECK], [1.3, DECK], [1.39, 1.45], [1.46, 1.53], [1.5, 1.62], [1.56, RB], [CAB0 + 0.02, RB]], half: HALF, valance: 0.06 },
    frame: { x0: 0.78, x1: 11.5, top: 1.58 },
    ownTruckFrames: true,
    drawOnTruckFrame: bogie,
    bogies: [{ x0: LEAD[0]! - 0.55, x1: LEAD[1]! + 0.55, y: 0.5 }],
    gear: {
      wheels: [
        ...LEAD.map((x) => ({ x, d: 0.915, spokes: 9 })),
        ...COUPLED.map((x) => ({ x, d: 1.85, spokes: 18 })),
      ],
      engines: [{
        coupled: [2, 3, 4], main: 2, cylinder: { x0: CYL.x0, x1: CYL.x1, y: CYL.y, r: CYL.r }, crank: CRANK, phase: 2.9, valveGear: false, gap: 0.5,
        swing: { x: 3.9, y: 1.55, length: 0.58, link: 0.32, z: [1.118, 1.142] },
      }],
      cylinderZ: CYL.z, reference: 2, wheelMaterial: "wheel", 
      ownCylinders: true, ownGuides: true, cylinderDressing: cylinder, rodShape, ownWheel: wheel, noCounterweights: true, noBuriedFaces: true,
    },
    extras: (t) => {
      boiler(t);
      smokeboxDoor(t);
      chimneyDomeValves(t);
      board(t);
      frontEnd(t);
      cab(t);
    },
  };
}

/** What the distant model is drawn from: the kit's round boiler run on to the cab, the brass dome, the cab. */
export function engineLodSpec(): LocoSpec {
  const s = engineSpec();
  return {
    ...s,
    boiler: { x0: SMOKEBOX[0], x1: CAB0, y: BY, r: BR, smokebox: SMOKEBOX[1] - SMOKEBOX[0] },
    chimney: { x: CHIMNEY.x, top: CHIMNEY.top, r: 0.22, base: BY + SR - 0.07 },
    domes: [{ ...DOME, mat: "brass" }],
    runningBoard: { profile: [[0.66, DECK], [1.24, DECK], [1.5, RB], [CAB0, RB]], half: HALF },
    cab: { x0: CAB0, x1: END, half: [[CAB_W, 1.3], [CAB_W, EAVES], [0.95, 3.98], [0, 4.11]], roofY: EAVES, windows: SIDE_WINDOWS.map(([x0, x1]) => ({ x0, x1, y0: SILL, y1: LINTEL })) },
  };
}
