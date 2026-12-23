// The parts that make the Renfe 242F look like 242F 2009 (es242f.ts states its specs): the engine's front, smoke
// deflectors, chimney, boiler, footplate, cylinders, cab and trailing truck, and the oil tender.
//
// Measured with cameras fitted together to the photographs in assets/renfe-242f (45 points: axles, rail, footplate,
// deflector, cab and tender corners), residuals mostly 1 - 5 px. The scale is the 1.9 m drivers standing on the
// rail: 2.08 m apart, which puts the engine's rear end at the stated 17.48 m. The tender's lengths are stretched by
// about 1.11 from its front to the stated 9.5 m over buffers.
//
// Every length is in metres from the vehicle's front buffer heads, y up from the rail top.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

// --- the engine's measures ---

/** Boiler centre and radius; the footplate's top; its half width. */
export const BY = 3.18;
export const BR = 0.98;
export const RB = 2.03;
export const HALF = 1.5;
/** The smokebox; the barrel runs on to the cab. */
export const SMOKEBOX = [1.8, 6.04] as const;
/** The cab's pointed front, its side sheets' front and rear edge. */
export const CAB = [14.98, 15.3, 16.92] as const;
/** The footplate's front wall, where the steep drop ends, and the foot of its slope (the beam's top). */
export const DROP = { x: 1.79, y: 1.765, footX: 0.81, footY: 1.33 };
/** The smoke deflectors: front and rear edge, foot and top; upright to `bend`, above it leaning in to `zTop`. */
export const DEF = { x0: 0.89, x1: 3.95, y0: 2.47, y1: 3.87, bend: 3.2, z: 1.49, zTop: 1.35, r: 0.2 };
/** The cylinder: its ends, axis and radius; the steam chest's casing over it (front edge, foot). */
export const CYL = { x0: 2.66, x1: 3.83, y: 0.86, z: 1.07, r: 0.415, chest: 2.47, step: 1.26 };

/** The cab's right half section and its pointed front's: foot, waist, gutter, then the roof's arch. */
export const CAB_HALF: Pt[] = [[1.485, 1.7], [1.485, 2.93], [1.41, 3.66], [1.22, 3.83], [0.85, 3.98], [0.45, 4.07], [0, 4.1]];
const POINT_HALF: Pt[] = [[1.1, 1.7], [1.1, 2.93], [1.06, 3.6], [0.95, 3.77], [0.7, 3.91], [0.38, 4.0], [0, 4.03]];

/** |z| of a half section's side at height y. */
function sideAt(half: Pt[], y: number): number {
  for (let i = 1; i < half.length; i++) {
    const a = half[i - 1]!;
    const b = half[i]!;
    if (y <= b[1]) return a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]);
  }
  return 0;
}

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

/** The part of a convex (x, y) polygon above (or below) height h. */
function cutAt(poly: Pt[], h: number, above: boolean): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    const inA = above ? a[1] >= h : a[1] <= h;
    const inB = above ? b[1] >= h : b[1] <= h;
    if (inA) out.push(a);
    if (inA !== inB) out.push([a[0] + ((h - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), h]);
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
function pipe(t: Steam, mat: string, pts: Vec3[], r: number, n = 6): void {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    t.m.rod(mat, [t.X(a[0]), a[1], a[2]], [t.X(b[0]), b[1], b[2]], r, n);
  }
}

/** The number plate and the maker's oval on a side: centre x, the plate's and the oval's centre y, the face's |z|. */
function plates(t: Steam, x: number, yPlate: number, yOval: number, z: number): void {
  const m = t.m;
  const h = 0.105;
  const w = h * 0.44;
  const gap = h * 0.16;
  for (const s of [-1, 1]) {
    t.sideBox("brass", s, x - 0.29, x + 0.29, yPlate - 0.095, yPlate + 0.095, z - 0.01, z + 0.01);
    t.sideBox("plate", s, x - 0.275, x + 0.275, yPlate - 0.08, yPlate + 0.08, z - 0.006, z + 0.014);
    const width = strokeWidth("242F2009", w, gap);
    const u0 = t.X(x) + (s > 0 ? -width / 2 : width / 2);
    m.facets("plateText", strokeText("242F2009", u0, yPlate - h / 2, h, w, gap, s < 0).map(([u, v]): Vec3 => [u, v, s * (z + 0.018)]), [0, 0, s]);
    // the oval works plate: brass rim, red field, a brass bar for its lettering
    for (const [mat, k, off] of [["brass", 1, 0.008], ["plate", 0.86, 0.014]] as const) {
      const oval = ngon(12, 1, 0).map(([a, b]): [number, number] => [t.X(x) + a * 0.17 * k, yOval + b * 0.1 * k]);
      m.sweep(mat, "z", oval, s * (z - off), oval, s * (z + off));
    }
    decal(t, "plateText", s, [[x - 0.1, yOval - 0.018], [x + 0.1, yOval - 0.018], [x + 0.1, yOval + 0.018], [x - 0.1, yOval + 0.018]], z + 0.018);
  }
}

/** The yellow "125" diamond and the framed yellow weights beside it. */
function yellowMarks(t: Steam, xd: number, yd: number, xt: number, yt: number, z: number): void {
  for (const s of [-1, 1]) {
    const diamond = (k: number): Pt[] => [[xd - 0.09 * k, yd], [xd, yd - 0.13 * k], [xd + 0.09 * k, yd], [xd, yd + 0.13 * k]];
    decal(t, "yellow", s, diamond(1), z + 0.004);
    decal(t, "paint", s, diamond(0.72), z + 0.007);
    decal(t, "yellow", s, [[xd - 0.045, yd - 0.025], [xd + 0.045, yd - 0.025], [xd + 0.045, yd + 0.025], [xd - 0.045, yd + 0.025]], z + 0.01);
    const box = (k: number, h: number): Pt[] => [[xt - k, yt - h], [xt + k, yt - h], [xt + k, yt + h], [xt - k, yt + h]];
    decal(t, "yellow", s, box(0.27, 0.095), z + 0.004);
    decal(t, "paint", s, box(0.258, 0.083), z + 0.007);
    for (const dy of [0.05, 0.017, -0.017, -0.05]) decal(t, "yellow", s, [[xt - 0.23, yt + dy - 0.007], [xt + 0.1, yt + dy - 0.007], [xt + 0.1, yt + dy + 0.007], [xt - 0.23, yt + dy + 0.007]], z + 0.01);
  }
}

// --- the boiler and its top ---

function boiler(t: Steam): void {
  const m = t.m;
  m.scope("smokebox", () => t.cylX("smokebox", SMOKEBOX[0], SMOKEBOX[1], 0, BY, BR, 24));
  m.scope("barrel", () => t.cylX("paint", SMOKEBOX[1], CAB[1], 0, BY, BR, 24, false));
  m.scope("cladding seams", () => {
    t.cylX("smokebox", SMOKEBOX[1] - 0.05, SMOKEBOX[1] + 0.02, 0, BY, BR + 0.012, 24, false);
    for (const x of [8.2, 10.75]) t.cylX("seam", x - 0.012, x + 0.012, 0, BY, BR + 0.006, 24, false);
  });
  m.scope("firebox", () => {
    // the firebox casing's upright sides from the footplate into the barrel, its foot showing under the footplate
    t.section("paint", 13.02, CAB[0] + 0.1, mirrored([[1.02, RB - 0.02], [1.02, BY + 0.05], [0.8, BY + 0.5]]));
    // the frames' dark stays between the drivers and the barrel
    t.box("black", 4.3, 13.0, 1.2, 2.36, -0.42, 0.42);
    for (const s of [-1, 1]) t.sideBox("paint", s, 13.35, 14.2, 1.62, RB - 0.05, 0.7, 0.96);
  });
  m.scope("dome casing", () => {
    // the long green casing over the regulator and the domes: a ramp at its front, an upright rear end
    const ring = (k: number): Pt[] => mirrored([[0.56, 3.9], [0.54, 3.98 + 0.05 * k], [0.4, 4.1 + 0.13 * k], [0.24, 4.13 + 0.15 * k]]);
    m.sweep("paint", "x", ring(0), t.X(6.75), ring(1), t.X(7.5));
    m.sweep("paint", "x", ring(1), t.X(7.5), ring(1), t.X(10.3));
    // the regulator gear on its rear corner and the round cover behind it
    for (const x of [9.55, 10.0]) t.sideBox("black", 1, x - 0.09, x + 0.09, 4.0, 4.32, 0.36, 0.52);
    t.dome(11.15, 4.0, 4.3, 0.36);
  });
  m.scope("valves and whistle", () => {
    for (const x of [12.6, 13.1]) {
      t.cylY("iron", x, 0.16, 4.05, 4.24, 0.09, 6);
      t.cylY("brass", x, 0.16, 4.24, 4.36, 0.06, 6);
    }
    t.cylY("brass", 14.75, 0.72, 3.8, 4.12, 0.075, 8);
    t.cylY("brass", 14.75, 0.72, 4.12, 4.24, 0.045, 8);
  });
}

function chimney(t: Steam): void {
  const m = t.m;
  /** Two half rounds joined by straight flanks: both chimneys of the double exhaust in one casing. */
  const oval = (x0: number, x1: number, hz: number): Ring => {
    const out: Ring = [];
    for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * Math.PI; out.push([t.X(x0 + hz) + hz * Math.cos(a), hz * Math.sin(a)]); }
    for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 + (i / 6) * Math.PI; out.push([t.X(x1 - hz) + hz * Math.cos(a), hz * Math.sin(a)]); }
    return wound(out);
  };
  m.scope("chimney", () => {
    m.emit("smoke", [t.X(3.2), 4.46, 0], 0.4);
    m.loft("smokebox", oval(2.1, 4.02, 0.5), 3.95, oval(2.1, 4.02, 0.5), 4.2);
    m.loft("smokebox", oval(2.45, 3.92, 0.42), 4.2, oval(2.5, 3.9, 0.38), 4.4);
    m.loft("smokebox", oval(2.46, 3.94, 0.42), 4.4, oval(2.46, 3.94, 0.42), 4.46);
    // the dark mouth
    m.loft("coal", oval(2.56, 3.84, 0.32), 4.45, oval(2.56, 3.84, 0.32), 4.466);
    // the flange's bolts
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) t.box("iron", 2.4 + i * 0.42, 2.46 + i * 0.42, 4.19, 4.235, s * 0.46 - 0.025, s * 0.46 + 0.025);
  });
  m.scope("exhaust cowl", () => {
    // the sheet hood that lifts off the smokebox toward its open rear end, and the round cover ahead of it
    const arch = (r: number, a: number): Pt[] => Array.from({ length: 9 }, (_, i): Pt => { const k = a + ((Math.PI - 2 * a) * i) / 8; return [r * Math.cos(k), BY + r * Math.sin(k)]; });
    m.sweep("smokebox", "x", arch(1.12, 0.75), t.X(6.3), arch(1.0, 0.95), t.X(5.0));
    const mouth = arch(1.075, 0.8);
    m.facets("coal", mouth.slice(1, -1).flatMap((p, i): Vec3[] => {
      const q = mouth[i + 2]!;
      return [[t.X(6.306), mouth[0]![1], mouth[0]![0]], [t.X(6.306), p[1], p[0]], [t.X(6.306), q[1], q[0]]];
    }), [-1, 0, 0]);
    t.cylY("smokebox", 4.72, 0, 4.0, 4.27, 0.36, 14);
    t.cylY("smokebox", 4.72, 0, 4.27, 4.31, 0.39, 14);
  });
}

// --- the front ---

/** A round lamp looking forward: a black drum `len` long, a white-metal rim and the lens; its front at x. */
function lamp(t: Steam, x: number, y: number, z: number, r: number, len: number): void {
  t.cylX("black", x + 0.02, x + len, z, y, r * 0.95, 10);
  t.m.tube("rim", "x", z, y, r * 1.1, r * 0.72, t.X(x + 0.05), t.X(x), 10);
  const lens = ngon(10, r * 0.76, 0, z, y);
  t.m.sweep("lampHead", "x", lens, t.X(x + 0.03), lens, t.X(x + 0.012));
}

/** A round lamp looking back, its lens at x. */
function rearLamp(t: Steam, x: number, y: number, z: number, r: number): void {
  t.cylX("black", x - 0.24, x - 0.02, z, y, r * 0.95, 10);
  t.m.tube("rim", "x", z, y, r * 1.1, r * 0.66, t.X(x), t.X(x - 0.05), 10);
  const lens = ngon(10, r * 0.7, 0, z, y);
  t.m.sweep("lampHead", "x", lens, t.X(x - 0.012), lens, t.X(x - 0.03));
}

function smokeboxFront(t: Steam): void {
  const m = t.m;
  const X0 = t.X(SMOKEBOX[0]);
  m.scope("front ring", () => m.tube("ring", "x", 0, BY, BR + 0.012, 0.73, X0 - 0.03, X0 + 0.07, 24, Math.PI / 24));
  m.scope("smokebox door", () => {
    // the domed door, 1.5 m across, standing 0.38 m out of the smokebox
    const rings: Pt[] = [[0, 0.755], [0.08, 0.74], [0.19, 0.6], [0.28, 0.38], [0.33, 0.12]];
    const n = 20;
    for (let i = 0; i + 1 < rings.length; i++) {
      const a = rings[i]!;
      const b = rings[i + 1]!;
      m.sweep("door", "x", ngon(n, a[1], Math.PI / n, 0, BY), X0 + 0.05 + a[0], ngon(n, b[1], Math.PI / n, 0, BY), X0 + 0.05 + b[0], i === rings.length - 2);
    }
    // the brass hand wheel on its spindle, with the long handle hanging from it
    const hx = SMOKEBOX[0] - 0.47;
    const wy = BY - 0.11;
    pipe(t, "iron", [[SMOKEBOX[0] - 0.3, wy, 0], [hx, wy, 0]], 0.035);
    m.tube("brass", "x", 0, wy, 0.125, 0.095, t.X(hx) - 0.012, t.X(hx) + 0.018, 12);
    for (let k = 0; k < 4; k++) { const a = 0.4 + (k * Math.PI) / 2; pipe(t, "brass", [[hx, wy, 0], [hx, wy + 0.1 * Math.sin(a), 0.1 * Math.cos(a)]], 0.012, 4); }
    pipe(t, "brass", [[hx - 0.03, wy, 0], [hx - 0.03, wy - 0.23, 0]], 0.014, 4);
    // the clamps round the rim, the two hinges on the right and the grab iron on the left
    for (const a of [-1.571, -0.72, -2.42, 0.62, 2.3]) {
      const y = BY + 0.78 * Math.sin(a);
      const z = 0.78 * Math.cos(a);
      pipe(t, "steel", [[SMOKEBOX[0] - 0.05, y, z], [SMOKEBOX[0] - 0.17, y, z]], 0.022, 4);
      pipe(t, "steel", [[SMOKEBOX[0] - 0.15, y - 0.07, z - 0.02], [SMOKEBOX[0] - 0.15, y + 0.05, z + 0.03]], 0.014, 4);
    }
    for (const y of [BY + 0.28, BY - 0.24]) {
      t.box("steel", SMOKEBOX[0] - 0.13, SMOKEBOX[0] - 0.06, y - 0.05, y + 0.05, 0.66, 0.93);
      t.cylY("steel", SMOKEBOX[0] - 0.12, 0.84, y - 0.075, y + 0.075, 0.03, 6);
    }
    pipe(t, "steel", [[1.66, BY + 0.09, -0.68], [1.58, BY + 0.09, -0.68], [1.58, BY - 0.05, -0.68], [1.66, BY - 0.05, -0.68]], 0.012, 4);
  });
  m.scope("pipe over the smokebox", () => {
    // the pipe bent round the top of the ring
    const at = (a: number): Vec3 => [1.72, BY + 1.0 * Math.sin(a), 1.0 * Math.cos(a)];
    pipe(t, "black", Array.from({ length: 7 }, (_, i) => at(0.45 + ((Math.PI - 0.9) * i) / 6)), 0.026, 5);
    for (const a of [0.45, Math.PI - 0.45]) { const p = at(a); t.box("black", p[0] - 0.05, p[0] + 0.05, p[1] - 0.05, p[1] + 0.05, p[2] - 0.05, p[2] + 0.05); }
    // the thin pipe rising from the lamp over the chimney's front
    pipe(t, "black", [[1.55, 4.02, 0.06], [1.55, 4.4, 0.06], [1.62, 4.44, 0.06], [2.5, 4.44, 0.06]], 0.014, 5);
  });
  m.scope("headlamp", () => {
    // on its bracket over the door: the brass-rimmed lamp, the number box behind it
    const y = 3.87;
    m.slab("black", [[t.X(0.98), 3.62, -0.16], [t.X(0.98), 3.62, 0.16], [t.X(1.8), 3.68, 0.16], [t.X(1.8), 3.68, -0.16]], [0, -0.025, 0]);
    for (const s of [-1, 1]) sidePlate(t, "black", s, [[1.05, 3.6], [1.75, 3.42], [1.75, 3.65]], 0.13, 0.02);
    t.cylX("black", 1.08, 1.28, 0, y, 0.2, 14);
    m.tube("brass", "x", 0, y, 0.215, 0.185, t.X(1.16), t.X(1.05), 16);
    const lens = ngon(16, 0.188, 0, 0, y);
    m.sweep("lampHead", "x", lens, t.X(1.09), lens, t.X(1.07));
    t.box("black", 1.22, 1.64, y - 0.17, y + 0.17, -0.155, 0.155);
    t.box("black", 1.24, 1.62, 3.64, y - 0.16, -0.1, 0.1);
    const h = 0.16;
    const w = h * 0.46;
    const gap = h * 0.16;
    const width = strokeWidth("2009", w, gap);
    for (const s of [-1, 1]) {
      t.sideBox("numBox", s, 1.25, 1.61, y - 0.125, y + 0.125, 0.15, 0.16);
      const u0 = t.X(1.43) - (s * width) / 2;
      m.facets("numText", strokeText("2009", u0, y - h / 2, h, w, gap, s < 0).map(([u, v]): Vec3 => [u, v, s * 0.164]), [0, 0, s]);
    }
  });
  m.scope("door lamp", () => lamp(t, 1.14, 3.41, 0, 0.09, 0.4));
  m.scope("marker lamps", () => {
    for (const z of [-1.12, 1.12]) {
      lamp(t, 0.72, 1.61, z, 0.11, 0.22);
      t.box("black", 0.76, 0.9, DROP.footY - 0.01, 1.54, z - 0.06, z + 0.06);
    }
  });
}

function footplateFront(t: Steam): void {
  const m = t.m;
  const { x, y, footX, footY } = DROP;
  /** The slope's height at u. */
  const at = (u: number): number => footY + ((u - footX) / (x - footX)) * (y - footY);
  m.scope("front wall", () => {
    // the chequer-plate wall across the footplate's front edge, the smokebox standing on its middle
    t.box("deck", x - 0.02, x + 0.03, y - 0.06, RB + 0.012, -HALF + 0.01, HALF - 0.01);
    t.box("deck", x - 0.05, x + 0.35, RB - 0.1, BY - 0.76, -0.51, 0.51);
    t.box("deck", footX - 0.18, footX + 0.06, footY - 0.03, footY + 0.006, -HALF + 0.01, HALF - 0.01);
  });
  m.scope("sloping footplates", () => {
    // each side slope has two openings cut through it; the inner cheek with its round hole closes it to the middle
    const plate = (u0: number, u1: number, a: number, b: number, s: number): void => m.slab("deck",
      [[t.X(u0), at(u0), s * a], [t.X(u1), at(u1), s * a], [t.X(u1), at(u1), s * b], [t.X(u0), at(u0), s * b]], [0, -0.03, 0]);
    for (const s of [-1, 1]) {
      plate(footX, x, 0.53, 0.78, s);
      plate(footX, x, 1.12, HALF - 0.01, s);
      for (const [a, b] of [[footX, 1.05], [1.25, 1.42], [1.62, x]] as const) plate(a, b, 0.78, 1.12, s);
      m.slab("deck", [[t.X(footX), footY, s * 0.534], [t.X(x), footY, s * 0.534], [t.X(x), at(x), s * 0.534]], [0, 0, s * 0.03]);
      m.slab("black", [[t.X(footX), at(footX) - 0.14, s * 0.6], [t.X(x), at(x) - 0.14, s * 0.6], [t.X(x), at(x) - 0.14, s * 1.42], [t.X(footX), at(footX) - 0.14, s * 1.42]], [0, -0.02, 0]);
      const hole = ngon(10, 0.085, 0, t.X(1.55), 1.49);
      m.sweep("black", "z", hole, s * 0.54, hole, s * 0.526);
      m.tube("deck", "z", t.X(1.55), 1.49, 0.115, 0.08, s * 0.515, s * 0.538, 10);
    }
  });
  m.scope("middle apron", () => {
    // the floor between the slopes, sweeping up to the wall under the smokebox door
    const run: Pt[] = [[0.84, footY], [1.18, footY], [1.42, 1.4], [1.6, 1.55], [1.71, 1.78], [x - 0.04, 2.16]];
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1]!;
      const b = run[i]!;
      m.slab("deck", [[t.X(a[0]), a[1], -0.515], [t.X(a[0]), a[1], 0.515], [t.X(b[0]), b[1], 0.515], [t.X(b[0]), b[1], -0.515]], [-0.02, -0.02, 0]);
    }
    // the bracketed step and the two grips over it
    t.box("black", 1.5, 1.72, 1.8, 1.82, -0.2, 0.2);
    for (const z of [-0.18, 0.2]) sidePlate(t, "black", 1, [[1.5, 1.8], [1.74, 1.8], [1.72, 1.62]], z, 0.02);
    for (const z of [-0.12, 0.12]) pipe(t, "steel", [[1.7, 2.02, z], [1.7, 1.93, z]], 0.012, 4);
  });
  m.scope("handrail posts", () => {
    for (const s of [-1, 1]) {
      t.cylY("copper", 0.7, s * 1.38, footY, 2.12, 0.026, 6);
      t.cylY("copper", 0.7, s * 1.38, 2.12, 2.19, 0.045, 8);
    }
  });
  m.scope("frame plates under the slope", () => {
    for (const s of [-1, 1]) {
      // the riveted plate over the bogie wheel, its foot arched
      sidePlate(t, "black", s, [[footX + 0.05, 1.22], [footX + 0.05, 1.05], [1.4, 1.02], [x + 0.08, 1.02], [x + 0.08, y - 0.13]], 0.98, 0.03);
      sidePlate(t, "black", s, [[x + 0.08, 1.02], [2.5, 1.02], [2.5, RB - 0.05], [x + 0.08, RB - 0.05]], 0.98, 0.03);
      sidePlate(t, "black", s, [[footX, 0.95], [footX + 0.06, 0.62], [1.2, 0.62], [1.42, 1.03], [footX, 1.06]], 0.97, 0.03);
      // the hanging step at the corner: its plate, the tread half way and the broad one at the foot
      sidePlate(t, "black", s, [[0.8, 0.26], [1.08, 0.26], [1.08, 1.24], [0.8, 1.24]], 1.3, 0.04);
      t.sideBox("iron", s, 0.76, 1.12, 0.68, 0.71, 1.18, 1.46);
      t.sideBox("iron", s, 0.74, 1.14, 0.23, 0.27, 1.14, 1.48);
      // the rail guard ahead of the wheel
      sidePlate(t, "black", s, [[0.68, 0.72], [1.0, 0.72], [0.98, 0.16], [0.88, 0.16]], 0.74, 0.04);
    }
  });
}

function deflectors(t: Steam): void {
  const m = t.m;
  const lean = (DEF.z - DEF.zTop) / (DEF.y1 - DEF.bend);
  const zAt = (y: number): number => (y <= DEF.bend ? DEF.z : DEF.z - (y - DEF.bend) * lean);
  const outline = rounded(DEF.x0, DEF.x1, DEF.y0, DEF.y1, DEF.r);
  const lower = cutAt(outline, DEF.bend, false);
  const upper = cutAt(outline, DEF.bend, true);
  m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      const at = (p: Pt, off: number): Vec3 => [t.X(p[0]), p[1], s * (zAt(p[1]) + off)];
      for (const poly of [lower, upper]) {
        const k = poly === upper ? lean : 0;
        const fan = (off: number): Vec3[] => poly.slice(1, -1).flatMap((p, i): Vec3[] => [at(poly[0]!, off), at(p, off), at(poly[i + 2]!, off)]);
        // green outside, black inside
        m.facets("paint", fan(0.02), [0, k, s]);
        m.facets("black", fan(-0.004), [0, -k, -s]);
        // the green edge round the sheet (not along the bend the halves share)
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i]!;
          const b = poly[(i + 1) % poly.length]!;
          if (Math.abs(a[1] - DEF.bend) < 1e-9 && Math.abs(b[1] - DEF.bend) < 1e-9) continue;
          const [p, q, u, v] = [at(a, -0.004), at(b, -0.004), at(b, 0.02), at(a, 0.02)];
          m.facets("paint", [p, q, u, p, u, v], [(DEF.x0 + DEF.x1) / 2 - (a[0] + b[0]) / 2, ((a[1] + b[1]) / 2 - (DEF.y0 + DEF.y1) / 2) * 2, 0]);
        }
      }
      // the bead pressed into the sheet along its edge
      const inner = rounded(DEF.x0 + 0.045, DEF.x1 - 0.045, DEF.y0 + 0.045, DEF.y1 - 0.045, DEF.r - 0.045);
      const outerLine = rounded(DEF.x0 + 0.03, DEF.x1 - 0.03, DEF.y0 + 0.03, DEF.y1 - 0.03, DEF.r - 0.03);
      for (let i = 0; i < inner.length; i++) {
        const j = (i + 1) % inner.length;
        for (const above of [false, true]) {
          const q = cutAt([outerLine[i]!, outerLine[j]!, inner[j]!, inner[i]!], DEF.bend, above).map((p) => at(p, 0.024));
          if (q.length > 2) m.facets("seam", q.slice(1, -1).flatMap((p, k): Vec3[] => [q[0]!, p, q[k + 2]!]), [0, above ? lean : 0, s]);
        }
      }
      // the posts under them with their gussets, and the stays to the smokebox
      for (const x of [1.92, 3.9]) {
        t.sideBox("steel", s, x - 0.022, x + 0.022, RB, DEF.y0 + 0.06, DEF.z - 0.07, DEF.z - 0.02);
        sidePlate(t, "steel", s, [[x - 0.09, DEF.y0 + 0.04], [x + 0.09, DEF.y0 + 0.04], [x + 0.02, DEF.y0 - 0.12], [x - 0.02, DEF.y0 - 0.12]], DEF.z - 0.007, 0.012);
      }
      for (const x of [1.85, 3.6]) {
        pipe(t, "black", [[x, 3.72, s * (zAt(3.72) - 0.01)], [x, 3.72, s * 0.8]], 0.02, 4);
        pipe(t, "black", [[x, 2.55, s * (DEF.z - 0.01)], [x, 2.55, s * 0.74]], 0.02, 4);
        pipe(t, "black", [[x, 3.72, s * 1.3], [x, 2.55, s * 1.42]], 0.018, 4);
      }
    }
  });
}

// --- the footplate and what stands on it ---

function footplate(t: Steam): void {
  const m = t.m;
  m.scope("running board", () => {
    for (const s of [-1, 1]) t.sideBox("board", s, DROP.x + 0.03, CAB[0], RB - 0.045, RB, 0.66, HALF - 0.03);
  });
  m.scope("red edge", () => {
    // the footplate's red edge: level from the cab, a steep drop at the front wall, then the slope to the beam;
    // at the firebox it steps down to run along the cab's foot and down its steps
    const { x, y, footX, footY } = DROP;
    const d = 0.105;
    const quads: Pt[][] = [
      [[x, RB], [14.41, RB], [14.41, RB - d], [x + d, RB - d]],
      [[x, RB], [x + d, RB - d], [x + d, y + 0.02], [x, y + 0.05]],
      [[x, y + 0.05], [x + d, y + 0.02], [x + 0.05, y - 0.09], [x - 0.05, y - 0.02]],
      [[x - 0.05, y - 0.02], [x + 0.05, y - 0.09], [footX + 0.03, footY - d], [footX, footY]],
      [[footX, footY], [footX + 0.03, footY - d], [0.62, footY - d], [0.62, footY]],
      [[14.41, RB], [14.46, RB], [14.46, 1.63], [14.41, 1.63]],
      [[14.46, 1.735], [CAB[2] + 0.17, 1.735], [CAB[2] + 0.17, 1.63], [14.46, 1.63]],
      [[CAB[2] + 0.1, 1.63], [CAB[2] + 0.17, 1.63], [CAB[2] + 0.17, 1.36], [CAB[2] + 0.1, 1.36]],
    ];
    for (const s of [-1, 1]) for (const q of quads) sidePlate(t, "red", s, q, HALF, 0.03);
    // the dark red panel between the footplate and the cab's lower foot
    for (const s of [-1, 1]) t.sideBox("redDark", s, 14.45, CAB[1] + 0.05, 1.72, RB - 0.05, 1.42, 1.45);
  });
  m.scope("steam pipe casings", () => {
    // the sloping black casings over the footplate that lead the steam pipes out of the smokebox
    for (const s of [-1, 1]) {
      const ring = (x0: number, x1: number, a: number, b: number): Ring => wound([[t.X(x0), s * a], [t.X(x1), s * a], [t.X(x1), s * b], [t.X(x0), s * b]]);
      m.loft("casing", ring(2.46, 3.87, 0.6, 1.4), RB, ring(2.56, 3.8, 0.6, 1.1), 2.66);
    }
  });
  m.scope("pumps and lubricators", () => {
    // right: two lubricators, a small pump and the round turbo-generator; left: the feed pump
    const z = 1.2;
    for (const x of [6.35, 7.02]) {
      t.box("black", x - 0.27, x + 0.27, RB, RB + 0.22, z - 0.14, z + 0.14);
      t.box("iron", x - 0.23, x + 0.23, RB + 0.22, RB + 0.36, z - 0.11, z + 0.1);
      t.cylZ("iron", x + 0.14, RB + 0.12, z + 0.14, z + 0.19, 0.07, 8);
    }
    t.cylX("black", 7.7, 8.4, z, RB + 0.2, 0.13, 10);
    t.cylX("iron", 7.6, 7.7, z, RB + 0.2, 0.08, 8);
    for (const x of [7.85, 8.25]) t.box("black", x - 0.05, x + 0.05, RB, RB + 0.12, z - 0.12, z + 0.12);
    t.cylX("black", 9.95, 10.5, z, RB + 0.31, 0.2, 12);
    t.cylX("iron", 9.85, 9.95, z, RB + 0.31, 0.15, 10);
    t.box("black", 10.0, 10.45, RB, RB + 0.16, z - 0.12, z + 0.12);
    t.box("iron", 5.45, 5.75, RB, RB + 0.18, z - 0.1, z + 0.1);
    t.box("iron", 4.35, 4.6, RB, RB + 0.24, 1.02, 1.2);
    t.box("black", 9.9, 10.75, RB, RB + 0.5, -1.38, -1.02);
    for (const x of [10.1, 10.55]) t.cylZ("iron", x, RB + 0.27, -1.44, -1.38, 0.15, 10);
  });
}

function pipework(t: Steam): void {
  const m = t.m;
  /** A pipe straight along the boiler's flank at height y, `off` clear of it. */
  const flank = (mat: string, s: number, x0: number, x1: number, y: number, r: number, off = 0.05): void => {
    const z = s * (Math.sqrt(Math.max(0, BR * BR - (y - BY) * (y - BY))) + off);
    t.cylX(mat, x0, x1, z, y, r, 5, false);
  };
  m.scope("boiler pipes", () => {
    for (const s of [-1, 1]) {
      flank("black", s, 4.0, 14.95, 3.62, 0.038, 0.06);
      flank("pipe", s, 4.0, 14.95, 3.44, 0.024);
      flank("black", s, 7.6, 14.6, 3.86, 0.022, 0.04);
      flank("black", s, 4.1, 13.0, 2.52, 0.028, 0.25);
      for (const x of [5.4, 9.0, 12.2]) t.sideBox("black", s, x - 0.03, x + 0.03, 3.36, 3.68, 0.86, 0.97);
      // the feed pipes that cross the flank
      pipe(t, "black", [[8.75, 3.6, s * 0.95], [8.45, 3.2, s * 1.03], [8.1, 2.6, s * 1.02], [8.0, 2.2, s * 1.05]], 0.03, 5);
      pipe(t, "black", [[7.75, 3.72, s * 0.88], [7.75, 3.25, s * 1.03], [7.3, 2.75, s * 1.05], [5.6, 2.12, s * 1.2]], 0.03, 5);
    }
    // the injector's steam pipe down the front of the cab, the check valve
    pipe(t, "iron", [[14.75, 3.78, 0.78], [14.9, 3.5, 1.06], [14.9, RB, 1.14]], 0.035, 6);
    t.cylY("iron", 7.05, 1.03, 2.85, 3.25, 0.05, 8);
    t.box("iron", 6.92, 7.18, 3.02, 3.14, 0.96, 1.1);
  });
  m.scope("reversing rod", () => {
    // the pale flat rod along the right side from the cab to its post ahead of the drivers
    t.box("rodPale", 5.1, 14.95, 2.665, 2.75, 1.21, 1.24);
    t.cylZ("iron", 5.1, 2.71, 1.15, 1.27, 0.075, 10);
    t.box("black", 5.04, 5.14, RB, 2.7, 1.14, 1.2);
    for (const x of [8.7, 11.2, 13.4]) t.box("black", x - 0.04, x + 0.04, 2.6, 2.82, 0.8, 1.215);
    // the left side's handrail
    t.cylX("pipe", 5.1, 14.95, -1.1, 2.78, 0.02, 6);
    for (const x of [6.5, 9.2, 12.0, 14.2]) t.box("pipe", x - 0.015, x + 0.015, 2.765, 2.795, -1.1, -0.85);
  });
  m.scope("pipes under the footplate", () => {
    for (const s of [-1, 1]) for (const [y, z] of [[1.87, 1.36], [1.79, 1.3]] as const) {
      pipe(t, "black", [[6.1, y, s * z], [13.75, y, s * z], [14.36, y - 0.32, s * z]], 0.03, 4);
    }
    for (const s of [-1, 1]) for (const x of [7.05, 9.1, 11.2, 13.3]) t.sideBox("black", s, x - 0.02, x + 0.02, 1.76, RB - 0.04, 1.32, 1.4);
  });
}

// --- the cylinders and motion girder (drawn with the engine's turning unit) ---

/** Draws one side's cylinder: c in model coordinates (x1 the front end). */
export function cylinder(m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void {
  const X = (x: number): number => c.x1 + (CYL.x0 - x);
  const { y, r } = c;
  const zc = c.z;
  const out = Math.abs(zc) + r;
  // a round belly under upright sides: the sheet wraps the cylinder and rises to the footplate
  const belly: Ring = [];
  for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; belly.push([zc + r * Math.cos(a), y + r * Math.sin(a)]); }
  belly.push([zc + r, CYL.step], [zc - r, CYL.step]);
  m.sweep("casing", "x", belly, c.x0, belly, c.x1);
  // the tall flat casing over it, reaching further forward
  block(m, "casing", c.x0, X(CYL.chest), CYL.step, RB - 0.1, ...side(s, 0.7, out));
  // its inspection door with the round boss, hinges and seams
  const face = (mat: string, x0: number, x1: number, y0: number, y1: number, z: number): void => {
    const a = X(x0);
    const b = X(x1);
    m.facets(mat, [[a, y0, s * z], [b, y0, s * z], [b, y1, s * z], [a, y0, s * z], [b, y1, s * z], [a, y1, s * z]], [0, 0, s]);
  };
  for (const [x0, x1, y0, y1] of [[2.86, 3.52, 1.83, 1.84], [2.86, 3.52, 1.3, 1.31], [2.86, 2.87, 1.31, 1.83], [3.51, 3.52, 1.31, 1.83], [3.52, 3.83, 1.5, 1.51]] as const) face("seamDark", x0, x1, y0, y1, out + 0.003);
  for (const x of [2.98, 3.32]) for (const yh of [1.31, 1.83]) face("steelDark", x, x + 0.1, yh - 0.03, yh + 0.03, out + 0.006);
  m.tube("casing", "z", X(3.17), 1.57, 0.15, 0.115, s * (out - 0.01), s * (out + 0.028), 14);
  const boss = ngon(14, 0.118, 0, X(3.17), 1.57);
  m.sweep("casing", "z", boss, s * (out - 0.01), boss, s * (out + 0.009));
  // the worn iron cover, domed, its flange and the piston's tail rod in a long tube over the bogie wheel
  const cover: Pt[] = [[0, r - 0.01], [0.06, r - 0.03], [0.14, 0.2]];
  for (let i = 0; i + 1 < cover.length; i++) {
    const a = cover[i]!;
    const b = cover[i + 1]!;
    m.sweep("cover", "x", ngon(14, a[1], Math.PI / 14, zc, y), c.x1 + a[0], ngon(14, b[1], Math.PI / 14, zc, y), c.x1 + b[0], i === cover.length - 2);
  }
  const drum = (mat: string, x0: number, x1: number, rad: number, n: number): void => { const g = ngon(n, rad, Math.PI / n, zc, y); m.sweep(mat, "x", g, X(x1), g, X(x0)); };
  drum("iron", 2.4, 2.53, 0.135, 10);
  drum("casing", 2.3, 2.4, 0.095, 8);
  drum("casing", 1.5, 2.3, 0.066, 8);
  // the drain cock at its foot
  m.rod("brassDull", [X(2.5), y - 0.25, zc + s * 0.08], [X(2.16), y - 0.31, zc + s * 0.1], 0.035, 6);
  // the valve's front cover ahead of the casing
  block(m, "iron", X(2.47), X(2.36), 1.38, 1.66, ...side(s, 0.97, 1.31));
  const nose = ngon(10, 0.1, 0, s * 1.14, 1.47);
  m.sweep("iron", "x", nose, X(2.36), nose, X(2.14));
  block(m, "black", X(2.42), X(2.34), 1.66, 1.8, ...side(s, 1.09, 1.19));
  // the rear covers
  const rear = ngon(14, r * 0.8, 0, zc, y);
  m.sweep("iron", "x", rear, X(3.9), rear, X(3.82));
  const gland = ngon(10, 0.16, 0, zc, 1.56);
  m.sweep("iron", "x", gland, X(3.9), gland, X(3.82));
  // the motion girder: the tall plate outside the rods from the footplate to below the slide bars
  const g0 = 1.235;
  const g1 = 1.275;
  const strip = (pts: Pt[]): void => m.slab("black", pts.map(([x, v]): Vec3 => [X(x), v, s * g1]), [0, 0, -s * (g1 - g0)]);
  strip([[5.06, RB - 0.1], [5.13, RB - 0.1], [5.13, 0.5], [5.06, 0.62]]);
  strip([[5.13, RB - 0.1], [5.36, RB - 0.1], [5.36, 1.2], [5.13, 1.2]]);
  strip([[5.13, 1.2], [5.3, 1.2], [5.3, 0.5], [5.22, 0.42], [5.13, 0.42]]);
  for (const v of [1.4, 1.72]) { const g = ngon(6, 0.045, 0, X(5.25), v); m.sweep("iron", "z", g, s * (g1 - 0.01), g, s * (g1 + 0.012)); }
  block(m, "black", X(5.36), X(5.06), RB - 0.18, RB - 0.1, ...side(s, 0.75, g0));
}

// --- the cab ---

/** A pane on the cab's side sheet: a rounded outline laid on the leaning sheet, `off` clear of it. */
function sheetPane(t: Steam, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, r: number, off: number): void {
  const p = rounded(x0, x1, y0, y1, r, 3).map(([x, y]): Vec3 => [t.X(x), y, s * (sideAt(CAB_HALF, y) + off)]);
  t.m.facets(mat, p.slice(1, -1).flatMap((q, i): Vec3[] => [p[0]!, q, p[i + 2]!]), [0, 0, s]);
}

function cab(t: Steam): void {
  const m = t.m;
  m.scope("cab", () => {
    t.section("paint", CAB[1], CAB[2], mirrored(CAB_HALF));
    // the pointed front: each side turns in toward the firebox
    m.sweep("paint", "x", mirrored(CAB_HALF), t.X(CAB[1]), mirrored(POINT_HALF), t.X(CAB[0]));
    // the open back: the dark inside behind the side sheets
    t.section("black", CAB[2], CAB[2] + 0.012, mirrored(CAB_HALF.map(([z, y]): Pt => [z * 0.95, Math.min(4.05, y + 0.03)])));
  });
  m.scope("cab roof", () => {
    const arch: Pt[] = [[1.45, 3.65], [1.25, 3.845], [0.87, 4.005], [0.46, 4.098], [0, 4.13]];
    t.section("roof", CAB[1] - 0.12, CAB[2] + 0.02, mirrored(arch));
    // the canopy over the footplate behind, open below, on two posts
    const all = mirrored(arch);
    for (let i = 0; i + 1 < all.length; i++) {
      const a = all[i]!;
      const b = all[i + 1]!;
      m.slab("roof", [[t.X(CAB[2] + 0.02), a[1], a[0]], [t.X(CAB[2] + 0.02), b[1], b[0]], [t.X(17.44), b[1], b[0]], [t.X(17.44), a[1], a[0]]], [0, -0.03, 0]);
    }
    for (const s of [-1, 1]) {
      pipe(t, "black", [[17.36, 3.7, s * 1.38], [17.36, 1.6, s * 1.38]], 0.022, 6);
      // the green gutter along the sides
      t.sideBox("paint", s, CAB[1] - 0.05, 17.4, 3.62, 3.67, 1.41, 1.462);
    }
    t.box("roof", 15.75, 16.45, 4.05, 4.16, -0.3, 0.3);
  });
  m.scope("cab windows", () => {
    for (const s of [-1, 1]) {
      // the rear window and the front one in its metal frame
      sheetPane(t, "trim", s, 16.27, 16.88, 2.97, 3.55, 0.12, 0.004);
      sheetPane(t, "glass", s, 16.305, 16.845, 3.005, 3.515, 0.1, 0.009);
      sheetPane(t, "frameMetal", s, 15.51, 16.14, 2.96, 3.56, 0.13, 0.004);
      sheetPane(t, "glass", s, 15.55, 16.1, 3.0, 3.52, 0.1, 0.009);
      t.sideBox("black", s, 15.6, 16.78, 2.8, 2.825, 1.48, 1.51);
      // the tall rounded pane in the pointed front, on the plane that turns in
      const at = (k: number, y: number): Vec3 => [t.X(CAB[1] + k * (CAB[0] - CAB[1])), y, s * (sideAt(CAB_HALF, y) + k * (sideAt(POINT_HALF, Math.min(3.6, y)) - sideAt(CAB_HALF, y)))];
      const n: Vec3 = [0.76, 0, s * 0.65];
      for (const [mat, k0, k1, y0, y1, off] of [["frameMetal", 0.1, 0.9, 2.95, 3.6, 0.012], ["glass", 0.17, 0.83, 3.0, 3.55, 0.02]] as const) {
        const pts = rounded(k0, k1, y0, y1, 0.28, 3).map(([k, y]): Vec3 => { const p = at(k, y); return [p[0] + n[0] * off, p[1], p[2] + n[2] * off]; });
        m.facets(mat, pts.slice(1, -1).flatMap((q, i): Vec3[] => [pts[0]!, q, pts[i + 2]!]), n);
      }
    }
  });
  m.scope("cab plates", () => {
    plates(t, 16.12, 2.16, 2.43, 1.485);
    yellowMarks(t, 16.64, 1.92, 16.17, 1.89, 1.485);
  });
  m.scope("cab steps", () => {
    t.box("black", CAB[2], 17.3, 1.6, 1.66, -1.4, 1.4);
    // no buffer beam faces the tender: a black cross member and the drawbar
    t.box("black", 17.0, 17.18, 0.78, 1.3, -1.1, 1.1);
    t.box("steelDark", 17.18, 17.48, 0.95, 1.07, -0.12, 0.12);
    for (const s of [-1, 1]) {
      for (const y of [0.46, 0.95, 1.4]) t.sideBox("iron", s, 16.86, 17.16, y, y + 0.03, 1.12, 1.44);
      for (const x of [16.88, 17.14]) t.sideBox("black", s, x - 0.015, x + 0.015, 0.45, 1.62, 1.11, 1.16);
      // the injector and its pipes under the cab
      t.cylX("iron", 16.1, 16.75, s * 1.3, 1.38, 0.05, 8);
      t.cylY("iron", 16.42, s * 1.3, 1.2, 1.56, 0.07, 8);
      pipe(t, "iron", [[16.45, 1.3, s * 1.3], [16.6, 1.0, s * 1.28], [16.78, 0.6, s * 1.2]], 0.045, 6);
      t.sideBox("black", s, 14.9, 16.3, 1.36, 1.42, 1.2, 1.32);
    }
  });
}

/** The trailing truck's cast side frame over its two axles, and the arm that runs forward to its pivot. */
export function trailingFrame(t: Steam, axles: readonly number[]): void {
  const a = axles[0]!;
  const b = axles[1]!;
  const z = 1.13;
  const d = 0.14;
  for (const s of [-1, 1]) {
    sidePlate(t, "cast", s, [[a - 0.3, 1.1], [b + 0.3, 0.98], [b + 0.3, 0.74], [a - 0.3, 0.74]], z, d);
    for (const x of axles) {
      for (const k of [-1, 1]) sidePlate(t, "cast", s, [[x + k * 0.2, 0.3], [x + k * 0.36, 0.3], [x + k * 0.36, 0.76], [x + k * 0.2, 0.76]], z - 0.004, d);
      t.sideBox("steelDark", s, x - 0.19, x + 0.19, 0.34, 0.68, 0.97, 1.09);
      const lid = ngon(12, 0.13, 0, t.X(x), 0.51);
      t.m.sweep("iron", "z", lid, s * 1.08, lid, s * 1.17);
    }
    sidePlate(t, "cast", s, [[a + 0.34, 0.3], [b - 0.34, 0.3], [b - 0.34, 0.42], [a + 0.34, 0.42]], z - 0.012, d - 0.02);
    const boss = ngon(10, 0.1, 0, t.X((a + b) / 2), 0.55);
    t.m.sweep("cast", "z", boss, s * 1.0, boss, s * 1.16);
    t.sideBox("cast", s, a + 0.4, b - 0.4, 0.41, 0.75, 1.0, 1.04);
    // the swan-necked arm ahead
    sidePlate(t, "cast", s, [[a - 0.28, 1.09], [a - 0.28, 0.42], [a - 0.75, 0.42], [a - 0.72, 0.72]], z - 0.02, d - 0.04);
    sidePlate(t, "cast", s, [[a - 0.72, 0.72], [a - 0.75, 0.42], [a - 1.1, 0.34], [a - 1.12, 0.56]], z - 0.02, d - 0.04);
    sidePlate(t, "cast", s, [[b + 0.34, 0.95], [b + 0.62, 0.8], [b + 0.62, 0.5], [b + 0.34, 0.42]], z - 0.02, d - 0.04);
  }
}

function beamFace(t: Steam): void {
  const m = t.m;
  m.scope("square buffer heads", () => {
    for (const z of [-0.875, 0.875]) {
      t.box("bufferIron", -0.003, 0.04, 0.86, 1.26, z - 0.21, z + 0.21);
      t.box("steelDark", 0.57, 0.612, 0.87, 1.25, z - 0.21, z + 0.21);
    }
  });
  m.scope("rivets", () => {
    const head = (y: number, z: number): void => m.facets("rivet", [[t.X(0.608), y - 0.014, z - 0.016], [t.X(0.608), y - 0.014, z + 0.016], [t.X(0.608), y + 0.018, z]], [1, 0, 0]);
    for (let i = 0; i < 17; i++) head(1.283, -1.42 + i * 0.1775);
    for (const z of [-1.42, -0.52, 0.52, 1.42]) for (const y of [0.79, 0.95, 1.11]) head(y, z);
  });
  m.scope("beam lettering", () => {
    // "RENFE" on the viewer's left of the coupling and "242F 2009" on the right, brass on the red beam
    const X = t.X(0.62) + 0.008;
    const h = 0.12;
    const w = h * 0.42;
    const gap = h * 0.14;
    for (const [text, zc] of [["RENFE", 0.34], ["242F 2009", -0.37]] as const) {
      const width = strokeWidth(text, w, gap);
      m.facets("plateText", strokeText(text, zc + width / 2, 1.12, h, w, gap, true).map(([u, v]): Vec3 => [X, v, u]), [1, 0, 0]);
    }
  });
  m.scope("side chains and hose", () => {
    for (const s of [-1, 1]) pipe(t, "steelDark", [[0.58, 1.0, s * 0.6], [0.5, 0.82, s * 0.5], [0.45, 0.72, s * 0.32], [0.45, 0.78, s * 0.12]], 0.022, 4);
    pipe(t, "hose", [[0.6, 0.78, 0.24], [0.42, 0.66, 0.24], [0.36, 0.44, 0.22], [0.48, 0.34, 0.2]], 0.035, 6);
  });
}

/** Everything of the engine the steam kit does not draw. */
export function engineBody(t: Steam): void {
  boiler(t);
  chimney(t);
  smokeboxFront(t);
  deflectors(t);
  footplateFront(t);
  footplate(t);
  pipework(t);
  cab(t);
  beamFace(t);
}

// --- the tender ---

/** The tender's measures: the tank's front and rear; foot, side top, lid top, the low rear part's top; half width. */
export const TANK = { x0: 1.0, x1: 8.86, foot: 1.7, side: 3.3, top: 3.6, low: 2.56, half: 1.46 };
/** The side's curve down behind the oil bunker: from the full height to the low rear part. */
export const TANK_CURVE: Pt[] = [[6.06, 3.3], [6.4, 2.96], [6.75, 2.68], [7.12, 2.56]];

/** The side frame of a tender truck over its two axles. */
export function tenderTruck(t: Steam, axles: readonly number[]): void {
  const a = axles[0]!;
  const b = axles[1]!;
  for (const s of [-1, 1]) {
    // the plate between the axles and the pedestals round each box
    sidePlate(t, "cast", s, [[a + 0.3, 0.86], [b - 0.3, 0.86], [b - 0.3, 0.48], [a + 0.3, 0.48]], 1.08, 0.08);
    for (const x of axles) {
      for (const k of [-1, 1]) {
        sidePlate(t, "cast", s, [[x + k * 0.2, 0.26], [x + k * 0.32, 0.26], [x + k * 0.32, 1.02], [x + k * 0.2, 1.02]], 1.1, 0.12);
        t.cylY("steelDark", x + k * 0.42, s * 1.06, 0.5, 0.92, 0.075, 8);
      }
      t.sideBox("steelDark", s, x - 0.17, x + 0.17, 0.3, 0.66, 1.0, 1.12);
      const lid = ngon(10, 0.11, 0, t.X(x), 0.48);
      t.m.sweep("iron", "z", lid, s * 1.11, lid, s * 1.19);
      // the hanging triangle over the box
      sidePlate(t, "cast", s, [[x - 0.5, 1.16], [x + 0.5, 1.16], [x + 0.14, 0.76], [x - 0.14, 0.76]], 1.15, 0.05);
    }
    sidePlate(t, "cast", s, [[a - 0.55, 0.66], [a - 0.3, 0.66], [a - 0.3, 0.42], [a - 0.55, 0.42]], 1.06, 0.08);
    sidePlate(t, "cast", s, [[b + 0.3, 0.66], [b + 0.55, 0.66], [b + 0.55, 0.42], [b + 0.3, 0.42]], 1.06, 0.08);
  }
}

/** Everything of the tender the steam kit does not draw. */
export function tenderBody(t: Steam): void {
  const m = t.m;
  const { x0, x1, foot, top, low, half } = TANK;
  const sideTop = TANK.side;
  const rear = TANK_CURVE[3]![0];
  /** A stretch of the tank across its whole width, its top from ya to yb. */
  const stretch = (a: number, b: number, ya: number, yb: number): void => {
    const g: Ring = [[t.X(a), low], [t.X(b), low], [t.X(b), yb], [t.X(a), ya]];
    m.sweep("paint", "z", g, -half, g, half);
  };
  m.scope("tank", () => {
    // the full-length lower tank with its rounded rear corners, the bunker's sides over it
    const right: Ring = [[t.X(x0), half], [t.X(x1 - 0.16), half], [t.X(x1 - 0.05), half - 0.05], [t.X(x1), half - 0.16]];
    const plan: Ring = [...right, [t.X(x1), -half + 0.16], [t.X(x1 - 0.05), -half + 0.05], [t.X(x1 - 0.16), -half], [t.X(x0), -half]];
    m.prism("paint", wound(plan), foot, low);
    stretch(x0, TANK_CURVE[0]![0], sideTop, sideTop);
    for (let i = 1; i < TANK_CURVE.length; i++) {
      const a = TANK_CURVE[i - 1]!;
      const b = TANK_CURVE[i]!;
      if (i < TANK_CURVE.length - 1) stretch(a[0], b[0], a[1], b[1]);
      else { const g: Ring = [[t.X(a[0]), low], [t.X(b[0]), low], [t.X(a[0]), a[1]]]; m.sweep("paint", "z", g, -half, g, half); }
      // the dark bulkhead between the side sheets
      const v = (p: Pt, z: number): Vec3 => [t.X(p[0]) - 0.005, p[1] + 0.006, z];
      m.slab("roof", [v(a, -half + 0.05), v(a, half - 0.05), v(b, half - 0.05), v(b, -half + 0.05)], [0.003, -0.003, 0]);
    }
    t.box("roof", rear, x1 - 0.09, low - 0.01, low + 0.006, -half + 0.05, half - 0.05);
  });
  m.scope("oil bunker top", () => {
    // the dark lid: its sides lean in, a flat top with two long hatches
    t.section("roof", x0 + 0.02, TANK_CURVE[0]![0] - 0.02, mirrored([[half - 0.01, sideTop - 0.002], [half - 0.26, top], [0, top + 0.02]]));
    for (const [a, b] of [[1.7, 3.4], [3.7, 5.5]] as const) {
      t.box("lid", a, b, top - 0.01, top + 0.055, -0.95, 0.95);
      for (const z of [-0.5, 0.5]) t.box("steelDark", a + 0.1, b - 0.1, top + 0.05, top + 0.075, z - 0.025, z + 0.025);
    }
    // the lifting eyes along the edge
    for (const x of [1.35, 3.55, 5.75]) for (const s of [-1, 1]) m.tube("steelDark", "z", t.X(x), top + 0.02, 0.09, 0.05, s * 1.06, s * 1.1, 8);
  });
  m.scope("rear platform", () => {
    // the filler's hood, the lockers and the ladder's hoops on the low rear part
    t.cylY("black", 7.75, 0, low - 0.02, low + 0.34, 0.16, 10);
    t.cylY("black", 7.75, 0, low + 0.34, low + 0.44, 0.24, 10);
    for (const s of [-1, 1]) t.sideBox("black", s, 6.85, 7.3, low - 0.02, low + 0.42, 0.5, 1.15);
    for (const z of [-0.75, -0.35]) pipe(t, "black", [[8.55, low - 0.02, z], [8.55, 3.3, z], [8.4, 3.44, z], [8.25, 3.3, z], [8.25, low - 0.02, z]], 0.02, 5);
    for (const s of [-1, 1]) t.sideBox("paint", s, rear, x1 - 0.14, low - 0.01, low + 0.045, half - 0.04, half + 0.012);
    t.box("paint", x1 - 0.04, x1 + 0.012, low - 0.01, low + 0.045, -half + 0.16, half - 0.16);
  });
  m.scope("front shields", () => {
    // the side sheets reaching forward to the cab, cut out in a curve for the crew
    const pieces: Pt[][] = [
      [[0.05, 1.82], [x0, 1.82], [x0, 2.86], [0.05, 2.86]],
      [[0.5, 2.86], [x0, 2.86], [x0, 3.0], [0.64, 3.0]],
      [[0.64, 3.0], [x0, 3.0], [x0, 3.2], [0.72, 3.2]],
      [[0.72, 3.2], [x0, 3.2], [x0, 3.3], [0.82, 3.3]],
    ];
    for (const s of [-1, 1]) {
      for (const q of pieces) sidePlate(t, "paint", s, q, half, 0.03);
      pipe(t, "black", [[0.05, 2.88, s * (half - 0.015)], [0.5, 2.88, s * (half - 0.015)]], 0.018, 5);
    }
    t.box("black", x0 - 0.03, x0 + 0.035, 1.9, 3.5, -1.2, 1.2);
    t.box("black", 0.05, x0, 1.74, 1.8, -1.4, 1.4);
  });
  m.scope("red edge", () => {
    // along the tank's foot, up to the shield's foot, down the front steps and the rear corner
    const quads: Pt[][] = [
      [[1.16, 1.72], [x1 + 0.02, 1.72], [x1 + 0.02, 1.62], [1.18, 1.62]],
      [[1.0, 1.84], [1.16, 1.72], [1.18, 1.62], [0.95, 1.76]],
      [[0.03, 1.85], [1.0, 1.84], [0.95, 1.76], [0.03, 1.76]],
      [[0.03, 1.76], [0.11, 1.76], [0.11, 0.8], [0.03, 0.8]],
      [[x1 - 0.06, 1.62], [x1 + 0.02, 1.62], [x1 + 0.02, 0.84], [x1 - 0.06, 0.84]],
    ];
    for (const s of [-1, 1]) for (const q of quads) sidePlate(t, "red", s, q, half + 0.03, 0.05);
  });
  m.scope("tank bottom", () => {
    // the rounded black belly under the foot, the steps ahead and behind
    t.box("black", 0.3, 0.55, 0.78, 1.3, -1.1, 1.1);
    t.box("steelDark", 0, 0.3, 0.95, 1.07, -0.12, 0.12);
    t.section("black", 1.3, x1 - 0.25, mirrored([[0.62, 1.16], [1.0, 1.24], [1.24, 1.42], [1.28, foot + 0.02]]));
    for (const s of [-1, 1]) {
      for (const y of [0.55, 1.0, 1.42]) t.sideBox("iron", s, 0.14, 0.5, y, y + 0.03, 1.12, 1.45);
      for (const x of [0.16, 0.48]) t.sideBox("black", s, x - 0.015, x + 0.015, 0.54, 1.75, 1.11, 1.16);
      t.sideBox("iron", s, 8.3, 8.62, 0.5, 0.53, 1.12, 1.45);
      for (const x of [8.32, 8.6]) t.sideBox("black", s, x - 0.015, x + 0.015, 0.49, 1.62, 1.11, 1.16);
    }
  });
  m.scope("tank seams and fittings", () => {
    for (const s of [-1, 1]) {
      const z = half + 0.004;
      const line = (a: number, b: number, y0: number, y1: number): void => decal(t, "seam", s, [[a, y0], [b, y0], [b, y1], [a, y1]], z);
      line(x0, 8.5, 2.415, 2.43);
      for (const x of [1.78, 4.62]) line(x - 0.008, x + 0.008, foot + 0.03, sideTop);
      line(6.2, 6.216, foot + 0.03, 3.1);
      line(8.5, 8.516, foot + 0.03, low);
      // the water gauge by the shield, the handrail at the rear corner
      pipe(t, "paint", [[1.3, 1.85, s * (half + 0.03)], [1.3, 2.75, s * (half + 0.03)]], 0.02, 5);
      for (const y of [1.95, 2.3, 2.65]) t.sideBox("brassDull", s, 1.27, 1.33, y - 0.03, y + 0.03, half - 0.01, half + 0.06);
      pipe(t, "black", [[8.7, 1.4, s * (half + 0.04)], [8.7, 2.1, s * (half + 0.04)], [8.62, 2.16, s * (half + 0.04)], [8.54, 2.1, s * (half + 0.04)], [8.54, 1.75, s * (half + 0.04)]], 0.014, 5);
    }
    plates(t, 4.0, 2.58, 2.23, half);
    yellowMarks(t, 1.98, 1.93, 4.0, 1.9, half);
  });
  m.scope("rear wall", () => {
    for (const z of [-0.6, 0.6]) t.box("seam", x1 - 0.01, x1 + 0.006, foot + 0.02, low - 0.02, z - 0.012, z + 0.012);
    t.box("seam", x1 - 0.01, x1 + 0.008, 2.3, 2.324, -half + 0.18, half - 0.18);
    // the lamp at the rim and the lower pair by the beam
    rearLamp(t, x1 + 0.2, 2.47, 0.85, 0.1);
    for (const z of [-1.1, 1.1]) rearLamp(t, x1 + 0.17, 1.5, z, 0.09);
  });
  m.scope("square buffer heads", () => {
    for (const z of [-0.875, 0.875]) t.box("bufferIron", 9.46, 9.503, 0.86, 1.26, z - 0.21, z + 0.21);
  });
}
