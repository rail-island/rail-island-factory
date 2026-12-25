// The parts that make the Prussian P 8 look like its two photographed engines (deSteamP8.ts states the specs): the
// green 2455 Posen and the black 38 2267 of the DGEG. The smokebox front with its domed door, the lanterns on the
// platform, the cylinder blocks with the valve chests over them, the open plate frames, the motion bracket, the domes,
// the cab, and the box tender with its rim, its low coal boards set inside and its truss trucks.
//
// Measured with cameras fitted together to eight photographs in assets/kpev-p8 (2455 from both sides, ahead and
// behind, 38 2267 from both sides and head-on), residuals mostly 1 - 5 px. The scale is the published wheelbase
// (2.2 m bogie, 8.35 m engine, 15.565 m with the tender) and the 4.55 m chimney.
//
// Every length is in metres from the vehicle's own front buffer heads, y up from the rail top.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

// --- the engine's measures ---

/** The engine's rear heads. */
export const END = 11.15;
/** The bogie's axles 2.2 m apart; the coupled axles 1.87 and 2.71 m apart, the last clear of the firebox. */
export const LEAD: readonly number[] = [1.47, 3.67];
export const COUPLED: readonly number[] = [5.24, 7.11, 9.82];
/** Boiler centre, barrel and smokebox radius, and the riveted ring round the door. */
export const BY = 2.75;
export const BR = 0.87;
const SR = 0.9;
const RING = 0.945;
export const SMOKEBOX: readonly [number, number] = [1.17, 3.14];
/** The running board's top, the front platform's top. */
export const RB = 1.88;
export const DECK = 1.45;
export const HALF = 1.42;
/** The cab's side sheets, reaching below the running board; the pointed front this far ahead at the centre line. */
export const CAB: readonly [number, number] = [9.7, 11.1];
const CAB_FOOT = 1.52;
export const WEDGE = 0.36;
export const CAB_HALF: Pt[] = [[1.45, CAB_FOOT], [1.45, 3.54], [1.37, 3.72], [1.08, 3.92], [0.62, 4.06], [0, 4.1]];
const ROOF_OUT: Pt[] = [[1.52, 3.53], [1.43, 3.76], [1.12, 3.975], [0.64, 4.115], [0, 4.155]];
const ROOF_IN: Pt[] = [[1.5, 3.5], [1.39, 3.715], [1.09, 3.93], [0.62, 4.065], [0, 4.105]];
/** The cylinder block: its ends, the cylinder's and the piston valve's axes. */
export const CYL = { x0: 2.1, x1: 3.1, y: 0.86, z: 1.08, r: 0.36, valveY: 1.38 };
/** The domes: 2455 has one at each end of the square sand box, 38 2267 only the rear one. */
const DOME_FRONT = { x: 3.94, r: 0.485, top: 4.31 };
const DOME_REAR = { x: 5.87, r: 0.5, top: 4.32 };
const SAND = { x0: 4.5, x1: 5.27, top: 4.06, half: 0.36 };
/** 38 2267's large Wagner plates: the outline over the board and the lower front corner down to the platform. */
export const PLATE = { x0: 0.84, x1: 2.2, foot: 1.76, front: 1.4, toe: 1.36, top: 3.2, z: 1.445 };

// --- shared shapes ---

/** A flat convex plate on side s: (x, y) points, its outer face at |z| = z, `thick` deep. */
function sheet(t: Steam, mat: string, s: number, pts: Pt[], z: number, thick: number): void {
  t.m.slab(mat, pts.map(([x, y]): Vec3 => [t.X(x), y, s * z]), [0, 0, -s * thick]);
}

/** A one-sided convex decal on side s at |z| = z. */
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

/** A flat disc's triangles about the origin, as (z, y) points. */
function disc(n: number, r: number): Pt[] {
  const p = ngon(n, r, 0);
  return p.slice(1, -1).flatMap(([a, b], i): Pt[] => [[p[0]![0], p[0]![1]], [a, b], [p[i + 2]![0], p[i + 2]![1]]]);
}

/** One-triangle rivet heads on side s along (x, y) points. */
function rivets(t: Steam, s: number, from: Pt, to: Pt, pitch: number, z: number): void {
  const n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / pitch));
  for (let i = 0; i <= n; i++) {
    const x = from[0] + ((to[0] - from[0]) * i) / n;
    const y = from[1] + ((to[1] - from[1]) * i) / n;
    decal(t, "rivet", s, [[x - 0.015, y - 0.012], [x + 0.015, y - 0.012], [x, y + 0.017]], z);
  }
}

/** |z| on a round of radius r about the boiler's centre at height y, `off` clear of it. */
const flank = (r: number, y: number, off: number): number => Math.sqrt(Math.max(0, r * r - (y - BY) * (y - BY))) + off;

/** A dome of rounded cap on the barrel: its flared foot, the drum and three rings of cap. */
function dome(t: Steam, x: number, top: number, r: number): void {
  const m = t.m;
  const n = 18;
  const ring = (k: number): Ring => ngon(n, k, Math.PI / n, t.X(x), 0);
  const y0 = BY + BR * 0.78;
  const cap = 0.2;
  const shoulder = top - cap;
  m.loft("paint", ring(r + 0.06), y0, ring(r), BY + BR + 0.03, false);
  m.loft("paint", ring(r), BY + BR + 0.03, ring(r), shoulder, false);
  const steps: Pt[] = [[1, 0], [0.96, 0.4], [0.82, 0.72], [0.5, 0.93], [0.14, 1]];
  for (let i = 1; i < steps.length; i++) {
    const a = steps[i - 1]!;
    const b = steps[i]!;
    m.loft("paint", ring(r * a[0]), shoulder + cap * a[1], ring(r * b[0]), shoulder + cap * b[1], i === steps.length - 1);
  }
}

/**
 * A round lantern at end e (+1 looking forward), its lens at x: the drum, the bright rim and lens, the foot down to
 * `foot`; `oil` adds 2455's chimney and carrying hoop, otherwise 38 2267's flat hood.
 */
function lantern(t: Steam, e: number, x: number, y: number, z: number, foot: number, oil: boolean): void {
  const m = t.m;
  const r = 0.135;
  const k = (d: number): number => x + e * d;
  const lo = (a: number, b: number): number => Math.min(t.X(k(a)), t.X(k(b)));
  const hi = (a: number, b: number): number => Math.max(t.X(k(a)), t.X(k(b)));
  t.cylX("lampBody", Math.min(k(0.03), k(0.22)), Math.max(k(0.03), k(0.22)), z, y, r, 12);
  m.tube("rim", "x", z, y, r * 1.1, r * 0.9, lo(0, 0.05), hi(0, 0.05), 12);
  const lens = ngon(12, r * 0.92, 0, z, y);
  m.sweep("lampHead", "x", lens, lo(0.015, 0.04), lens, hi(0.015, 0.04));
  // the low pair's pale core lights red at the tail (docs/models/lamps.md)
  if (z !== 0) m.facets("lampTail", disc(8, r * 0.36).map(([dz, dy]): Vec3 => [t.X(k(0.015)) + e * 0.004, y + dy, z + dz]), [e, 0, 0]);
  if (oil) {
    t.cylY("lampBody", k(0.12), z, y + r * 0.8, y + 0.27, 0.05, 8);
    m.loft("lampBody", ngon(8, 0.045, 0, t.X(k(0.12)), z), y + 0.2, ngon(8, 0.068, 0, t.X(k(0.12)), z), y + 0.235);
    pipe(t, "lampBody", [[k(0.12), y + 0.1, z - 0.1], [k(0.12), y + 0.3, z - 0.075], [k(0.12), y + 0.36, z], [k(0.12), y + 0.3, z + 0.075], [k(0.12), y + 0.1, z + 0.1]], 0.009, 3);
  } else t.box("lampBody", k(0.02), k(0.2), y + r * 0.72, y + r + 0.035, z - 0.11, z + 0.11);
  if (y - r - foot > 0.02) t.box("black", k(0.07), k(0.18), foot, y - r * 0.8, z - 0.07, z + 0.07);
}

/** A framed plate with raised figures on side s about (x, y). */
function framed(t: Steam, s: number, text: string, x: number, y: number, h: number, z: number, under = ""): void {
  const w = h * 0.58;
  const gap = h * 0.18;
  const width = strokeWidth(text, w, gap);
  const foot = y - h / 2 - 0.04 - (under === "" ? 0 : 0.05);
  t.sideBox("plateText", s, x - width / 2 - 0.06, x + width / 2 + 0.06, foot - 0.015, y + h / 2 + 0.055, z - 0.02, z);
  t.sideBox("plate", s, x - width / 2 - 0.045, x + width / 2 + 0.045, foot, y + h / 2 + 0.04, z - 0.01, z + 0.006);
  if (under !== "") {
    const wu = strokeWidth(under, 0.026, 0.01);
    t.m.facets("plateText", strokeText(under, t.X(x) + (s > 0 ? -wu / 2 : wu / 2), foot + 0.018, 0.045, 0.026, 0.01, s < 0).map(([u, v]): Vec3 => [u, v, s * (z + 0.01)]), [0, 0, s]);
  }
  t.m.facets("plateText", strokeText(text, t.X(x) + (s > 0 ? -width / 2 : width / 2), y - h / 2, h, w, gap, s < 0).map(([u, v]): Vec3 => [u, v, s * (z + 0.01)]), [0, 0, s]);
}

/** The buffers' flanged sleeves and dished heads round the kit's, the screw coupling and the brake hoses at a beam. */
function drawGear(t: Steam, e: number, head: number, sleeve: string): void {
  const m = t.m;
  const k = (d: number): number => head + e * d;
  const span = (mat: string, a: number, b: number, z: number, r: number, n: number): void => t.cylX(mat, Math.min(k(a), k(b)), Math.max(k(a), k(b)), z, 1.06, r, n);
  m.scope("buffer sleeves", () => {
    for (const z of [-0.875, 0.875]) {
      span("bufferHead", 0.006, 0.04, z, 0.225, 16);
      span(sleeve, 0.26, 0.58, z, 0.15, 10);
      t.box(sleeve, k(0.565), k(0.612), 0.87, 1.25, z - 0.19, z + 0.19);
    }
  });
  m.scope("coupling and hoses", () => {
    for (const z of [-0.07, 0.07]) pipe(t, "steel", [[k(0.32), 1.04, z], [k(0.36), 0.62, z]], 0.02, 4);
    t.box("steel", k(0.3), k(0.4), 0.58, 0.65, -0.1, 0.1);
    for (const z of [-0.46, 0.46]) pipe(t, "black", [[k(0.6), 1.02, z], [k(0.47), 1.0, z], [k(0.4), 0.8, z], [k(0.42), 0.58, z * 0.94]], 0.03, 5);
    pipe(t, "black", [[k(0.6), 0.9, e * 0.22], [k(0.48), 0.86, e * 0.22], [k(0.45), 0.56, e * 0.2], [k(0.6), 0.4, e * 0.1]], 0.045, 6);
  });
}

// --- the boiler and the smokebox front ---

function boiler(t: Steam, dr: boolean): void {
  const m = t.m;
  const n = 24;
  m.scope("smokebox", () => {
    t.cylX("smokebox", SMOKEBOX[0], SMOKEBOX[1], 0, BY, SR, n);
    // the saddle and the slanting side plates between the smokebox and the running board
    t.box("smokebox", 1.32, 3.0, 1.46, 2.25, -0.66, 0.66);
    for (const s of [-1, 1]) {
      m.slab("smokebox", [[t.X(1.3), RB - 0.02, s * 1.14], [t.X(2.12), RB - 0.02, s * 1.14], [t.X(2.12), 2.36, s * 0.86], [t.X(1.42), 2.36, s * 0.86]], [0, -0.03, -s * 0.04]);
      sheet(t, "smokebox", s, [[1.3, RB - 0.02], [1.42, 2.36], [1.5, 2.36], [1.5, RB - 0.02]], 0.84, 0.3);
    }
  });
  m.scope("barrel", () => t.cylX("paint", SMOKEBOX[1], CAB[0] - 0.1, 0, BY, BR, n, false));
  m.scope("boiler bands", () => {
    const at = dr ? [3.2, 5.0, 6.35, 7.4, 8.55] : [3.2, 4.72, 6.55, 8.1];
    for (const x of at) t.cylX(dr ? "band" : "seam", x - 0.02, x + 0.02, 0, BY, BR + 0.007, n, false);
  });
  m.scope("firebox", () => {
    // the narrow firebox under the barrel's rear, its foot over the ashpan between the frames
    t.section("paint", 8.0, CAB[0], mirrored([[0.8, RB - 0.04], [0.86, 2.3], [0.868, BY]]));
    t.box("black", 7.95, 8.98, 1.1, RB - 0.03, -0.45, 0.45);
  });
  m.scope("wash-out plugs", () => {
    for (const s of [-1, 1]) for (const x of [8.25, 8.72, 9.18]) {
      const y = 3.17;
      const z = flank(BR, y, -0.02);
      m.rod("steel", [t.X(x), y, s * z], [t.X(x), y + 0.028, s * (z + 0.055)], 0.07, 8);
    }
  });
  m.scope("domes", () => {
    if (!dr) dome(t, DOME_FRONT.x, DOME_FRONT.top, DOME_FRONT.r);
    dome(t, DOME_REAR.x, DOME_REAR.top, DOME_REAR.r);
    // the square sand box between them, its lid a little wider
    t.box("paint", SAND.x0, SAND.x1, BY + BR * 0.8, SAND.top - 0.05, -SAND.half, SAND.half);
    t.box("paint", SAND.x0 - 0.025, SAND.x1 + 0.025, SAND.top - 0.05, SAND.top, -SAND.half - 0.025, SAND.half + 0.025);
  });
}

function chimney(t: Steam): void {
  const m = t.m;
  const x = 1.98;
  m.emit("smoke", [t.X(x), 4.55, 0], 0.22);
  m.scope("chimney", () => {
    const ring = (r: number): Ring => ngon(18, r, Math.PI / 18, t.X(x), 0);
    m.loft("smokebox", ring(0.36), 3.56, ring(0.235), 3.74, false);
    m.loft("smokebox", ring(0.225), 3.74, ring(0.24), 4.47, false);
    m.loft("smokebox", ring(0.23), 4.18, ring(0.262), 4.2, false);
    m.loft("smokebox", ring(0.262), 4.2, ring(0.23), 4.24, false);
    m.loft("smokebox", ring(0.24), 4.47, ring(0.27), 4.52, false);
    m.loft("smokebox", ring(0.27), 4.52, ring(0.27), 4.55);
    m.loft("coal", ring(0.215), 4.54, ring(0.215), 4.555);
  });
}

function smokeboxFront(t: Steam, dr: boolean, number: string): void {
  const m = t.m;
  const x0 = SMOKEBOX[0];
  const X0 = t.X(x0);
  m.scope("front ring", () => {
    m.tube("smokebox", "x", 0, BY, RING, 0.7, X0 - 0.05, X0 + 0.03, 28, Math.PI / 28);
    for (let i = 0; i < 40; i++) {
      const a = ((i + 0.5) / 40) * Math.PI * 2;
      const [y, z] = [BY + 0.875 * Math.sin(a), 0.875 * Math.cos(a)];
      m.facets("bolt", [[X0 + 0.036, y - 0.02, z], [X0 + 0.036, y, z + 0.02], [X0 + 0.036, y + 0.02, z], [X0 + 0.036, y - 0.02, z], [X0 + 0.036, y + 0.02, z], [X0 + 0.036, y, z - 0.02]], [1, 0, 0]);
    }
  });
  m.scope("smokebox door", () => {
    // the domed door, 1.52 m across, bulging 0.22 m ahead of the ring
    const rings: Pt[] = [[0.0, 0.765], [0.035, 0.76], [0.09, 0.68], [0.15, 0.52], [0.195, 0.32], [0.215, 0.1]];
    for (let i = 0; i + 1 < rings.length; i++) {
      const a = rings[i]!;
      const b = rings[i + 1]!;
      m.sweep("door", "x", ngon(24, a[1], Math.PI / 24, 0, BY), X0 + 0.03 + a[0], ngon(24, b[1], Math.PI / 24, 0, BY), X0 + 0.03 + b[0], i === rings.length - 2);
    }
    m.tube("doorRim", "x", 0, BY, 0.78, 0.74, X0 + 0.02, X0 + 0.062, 24, Math.PI / 24);
    // the hand wheel on its spindle
    const hx = x0 - 0.33;
    pipe(t, "steel", [[x0 - 0.22, BY, 0], [hx - 0.03, BY, 0]], 0.03, 6);
    m.tube("steel", "x", 0, BY, 0.115, 0.09, t.X(hx) - 0.012, t.X(hx) + 0.012, 12);
    for (let i = 0; i < 4; i++) {
      const a = 0.5 + (i * Math.PI) / 2;
      pipe(t, "steel", [[hx, BY, 0], [hx, BY + 0.1 * Math.sin(a), 0.1 * Math.cos(a)]], 0.011, 3);
    }
    pipe(t, "steel", [[hx - 0.03, BY + 0.01, 0], [hx - 0.05, BY - 0.17, 0.02]], 0.014, 4);
    // the clamps round the rim
    for (const deg of [35, 90, 145, 180, 235, 270, 305]) {
      const a = (deg * Math.PI) / 180;
      const at = (r: number, d: number): Vec3 => [x0 - d, BY + r * Math.sin(a), r * Math.cos(a)];
      pipe(t, "steel", [at(0.86, 0.05), at(0.68, 0.11)], 0.024, 4);
    }
    // the two hinge straps on the engine's left, their post
    for (const y of [BY - 0.24, BY + 0.24]) {
      m.slab("steel", [[X0 + 0.055, y - 0.03, -0.86], [X0 + 0.055, y + 0.03, -0.86], [X0 + 0.195, y + 0.03, -0.42], [X0 + 0.195, y - 0.03, -0.42]], [-0.05, 0, 0]);
    }
    pipe(t, "steel", [[x0 - 0.06, BY - 0.33, -0.85], [x0 - 0.06, BY + 0.33, -0.85]], 0.022, 5);
    // the handrail bent over the door
    pipe(t, "rail", [[x0 - 0.13, BY + 0.27, 0.72], [x0 - 0.2, BY + 0.3, 0.5], [x0 - 0.22, BY + 0.47, 0.22], [x0 - 0.22, BY + 0.47, -0.22], [x0 - 0.2, BY + 0.3, -0.5], [x0 - 0.13, BY + 0.27, -0.72]], 0.015, 4);
  });
  if (dr) m.scope("door number", () => {
    // the gilt number on its plate under the hand wheel, on two lugs
    t.endPlate(1, x0 - 0.262, BY - 0.355, number, 0.14);
    for (const z of [-0.25, 0.25]) t.box("black", x0 - 0.262, x0 - 0.1, BY - 0.4, BY - 0.36, z - 0.02, z + 0.02);
  });
  m.scope("lamps", () => {
    for (const z of [-0.9, 0.9]) lantern(t, 1, 0.7, DECK + 0.33, z, DECK, !dr);
    if (dr) {
      lantern(t, 1, 0.82, BY + 0.48, 0, BY + 0.34, false);
      t.box("black", 0.88, 1.02, BY + 0.3, BY + 0.35, -0.06, 0.06);
    } else {
      lantern(t, 1, 0.98, 3.87, 0, 3.73, true);
      t.box("black", 1.04, 1.3, 3.6, 3.72, -0.05, 0.05);
    }
  });
}

/** The running board's side line: the platform, the curved apron up to the board, and the drop under the cab. */
const LINE: Pt[] = [[0.56, DECK], [1.02, DECK], [1.16, 1.49], [1.26, 1.58], [1.32, 1.72], [1.35, RB], [9.42, RB], [9.55, 1.8], [9.64, 1.66], [9.76, 1.57], [CAB[1], 1.55]];

function footplate(t: Steam, dr: boolean): void {
  const m = t.m;
  m.scope("front platform", () => {
    t.box("deck", 0.56, 1.34, DECK - 0.03, DECK, -HALF + 0.03, HALF - 0.03);
    // the curved chequer aprons either side of the saddle, and the wall behind the platform
    for (const s of [-1, 1]) for (let i = 1; i < 5; i++) {
      const a = LINE[i]!;
      const b = LINE[i + 1]!;
      m.slab("deck", [[t.X(a[0]), a[1], s * 0.6], [t.X(b[0]), b[1], s * 0.6], [t.X(b[0]), b[1], s * (HALF - 0.028)], [t.X(a[0]), a[1], s * (HALF - 0.028)]], [-0.03, -0.012, 0]);
    }
    t.box("smokebox", 1.2, 1.33, DECK, 1.95, -0.62, 0.62);
  });
  m.scope("running board", () => {
    for (const s of [-1, 1]) t.sideBox("deck", s, 1.36, CAB[0] - 0.02, RB - 0.035, RB, 0.55, HALF - 0.028);
  });
  m.scope("red edge", () => {
    // the angle under the platform, up the apron, along the board and down below the cab
    const d = 0.095;
    const low = LINE.map(([x, y], i): Pt => {
      const a = LINE[Math.max(0, i - 1)]!;
      const b = LINE[Math.min(LINE.length - 1, i + 1)]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [x + ((b[1] - a[1]) / l) * d, y - ((b[0] - a[0]) / l) * d];
    });
    for (const s of [-1, 1]) for (let i = 1; i < LINE.length; i++) sheet(t, "red", s, [LINE[i - 1]!, LINE[i]!, low[i]!, low[i - 1]!], i > 8 ? 1.435 : HALF, 0.026);
  });
  m.scope("frame ends", () => {
    for (const s of [-1, 1]) {
      // the frame's front end from the beam over the bogie's leading wheel to the cylinders
      sheet(t, "frame", s, [[0.76, 1.42], [0.76, 1.0], [1.2, 1.12], [1.2, 1.42]], 0.6, 0.06);
      sheet(t, "frame", s, [[1.2, 1.42], [1.2, 1.12], [2.12, 1.14], [2.12, 1.86], [1.4, 1.84]], 0.6, 0.06);
      // the tapering rail guard and the step on its strap
      sheet(t, "red", s, [[0.66, 0.9], [0.9, 0.9], [0.82, 0.2], [0.72, 0.2]], 0.78, 0.04);
      if (!dr) continue;
      sheet(t, "red", s, [[0.8, 1.4], [0.92, 1.4], [0.9, 0.5], [0.84, 0.5]], 1.27, 0.03);
      t.sideBox("steel", s, 0.74, 1.0, 0.47, 0.5, 1.16, 1.42);
      t.sideBox("steel", s, 0.76, 0.98, 0.94, 0.965, 1.18, 1.4);
    }
  });
}

/** 38 2267's large Wagner plates, their rolled edge and the stays to the smokebox. */
function deflectors(t: Steam): void {
  const m = t.m;
  const p = PLATE;
  const r = 0.12;
  m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      const top: Pt[] = [[p.x1, p.foot], [p.x1, p.top - r], [p.x1 - 0.035, p.top - 0.035], [p.x1 - r, p.top], [p.x0 + r, p.top], [p.x0 + 0.035, p.top - 0.035], [p.x0, p.top - r], [p.x0, p.foot]];
      sheet(t, "sheet", s, top, p.z, 0.02);
      sheet(t, "sheet", s, [[p.x0, p.foot], [p.toe, p.foot], [p.toe, p.front + 0.06], [p.toe - 0.08, p.front], [p.x0, p.front]], p.z, 0.02);
      // the half-round bead along the front, the top and the rear
      for (let i = 1; i < top.length; i++) {
        const [a, b] = [top[i - 1]!, top[i]!];
        pipe(t, "sheet", [[a[0], a[1], s * (p.z - 0.01)], [b[0], b[1], s * (p.z - 0.01)]], 0.02, 5);
      }
      for (const [x, y] of [[1.3, 3.05], [2.05, 3.05]] as const) pipe(t, "black", [[x, y, s * (p.z - 0.02)], [x, y, s * flank(SR, y, -0.02)]], 0.016, 4);
      pipe(t, "black", [[2.05, RB + 0.14, s * (p.z - 0.02)], [2.05, RB + 0.14, s * 1.1]], 0.02, 4);
    }
  });
}

/** What stands on the running boards and along the barrel. */
function fittings(t: Steam, dr: boolean, number: string): void {
  const m = t.m;
  const pump = (s: number, x: number, r: number): void => {
    // the Knorr pump: the ribbed air cylinder below, the lagged steam cylinder over it, its head and valves
    t.cylY("black", x, s * 1.08, RB, 2.12, r + 0.02, 10);
    for (const y of [1.94, 2.03]) m.loft("steel", ngon(10, r + 0.01, 0, t.X(x), s * 1.08), y - 0.012, ngon(10, r + 0.045, 0, t.X(x), s * 1.08), y + 0.012);
    t.cylY("black", x, s * 1.08, 2.14, 2.3, r * 0.55, 8);
    m.loft("black", ngon(10, r * 0.5, 0, t.X(x), s * 1.08), 2.27, ngon(10, r, 0, t.X(x), s * 1.08), 2.3, false);
    t.cylY("paint", x, s * 1.08, 2.3, 2.62, r, 10);
    t.cylY("black", x, s * 1.08, 2.62, 2.68, r * 0.94, 10);
    t.cylY("steel", x, s * 1.08, 2.68, 2.84, r * 0.45, 6);
    t.sideBox("steel", s, x - 0.13, x + 0.13, 2.7, 2.76, 1.04, 1.12);
  };
  const tank = (s: number): void => {
    // the long drum on the board, rounded ends, two straps, two bent pipes over it
    const [a, b, y, z] = [3.05, 5.15, 2.36, 1.06];
    t.cylX("paint", a + 0.07, b - 0.07, s * z, y, 0.25, 14, false);
    const [e0, e1] = [ngon(14, 0.16, Math.PI / 14, s * z, y), ngon(14, 0.25, Math.PI / 14, s * z, y)];
    m.sweep("paint", "x", e0, t.X(b), e1, t.X(b - 0.07));
    m.sweep("paint", "x", e1, t.X(a + 0.07), e0, t.X(a));
    for (const x of [3.5, 4.75]) {
      t.cylX("black", x - 0.03, x + 0.03, s * z, y, 0.262, 14, false);
      t.sideBox("black", s, x - 0.06, x + 0.06, RB, y - 0.18, z - 0.16, z + 0.16);
      pipe(t, "black", [[x + 0.1, y + 0.2, s * z], [x + 0.14, y + 0.36, s * (z - 0.05)], [x + 0.38, y + 0.38, s * (z - 0.12)], [x + 0.44, y + 0.2, s * (z - 0.16)]], 0.026, 5);
    }
  };
  m.scope("drums", () => {
    // 2455 has the drum and the pump on its right only, 38 2267 a drum on both sides
    tank(1);
    if (dr) {
      tank(-1);
      t.cylX("steel", 3.0, 3.06, -1.06, 2.36, 0.275, 14);
    }
  });
  m.scope("air pumps", () => {
    pump(1, 6.68, 0.13);
    if (dr) {
      pump(-1, 6.9, 0.14);
      pump(-1, 7.32, 0.1);
    }
  });
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      const y = 3.17;
      const z = flank(SR, y, 0.075);
      pipe(t, "rail", [[1.35, y, s * z], [CAB[0] - 0.15, y, s * z]], 0.016, 5);
      for (const x of [1.6, 2.9, 4.6, 6.4, 8.0]) pipe(t, "rail", [[x, y, s * (z - 0.1)], [x, y, s * z]], 0.013, 3);
      // the thin conduit below it and the rod along the top
      pipe(t, "black", [[3.2, 2.6, s * (BR + 0.03)], [9.3, 2.6, s * (BR + 0.03)]], 0.012, 4);
      pipe(t, "rail", [[4.2, 3.42, s * flank(BR, 3.42, 0.05)], [9.5, 3.42, s * flank(BR, 3.42, 0.05)]], 0.014, 4);
    }
  });
  m.scope("sand pipes", () => {
    for (const s of [-1, 1]) {
      t.sideBox("steel", s, 4.62, 5.14, 3.68, 3.8, 0.34, 0.5);
      for (const [x, foot] of [[4.68, 4.3], [4.94, 5.0], [5.6, 5.9]] as const) {
        const w = (k: number): number => x + (foot - x) * k;
        pipe(t, "black", [[x, 3.7, s * 0.4], [w(0.1), 3.45, s * flank(BR, 3.45, 0.03)], [w(0.25), 3.1, s * flank(BR, 3.1, 0.03)], [w(0.5), 2.72, s * (BR + 0.03)], [w(0.8), 2.3, s * flank(BR, 2.3, 0.03)], [foot, RB, s * 0.98]], 0.018, 4);
      }
    }
  });
  m.scope("steam and feed pipes", () => {
    // the lagged pipe along the crown and down to the board
    for (const s of [-1, 1]) {
      const f = (y: number, off: number): number => s * flank(BR, y, off);
      const end = s > 0 ? 6.62 : 6.3;
      pipe(t, "lagging", [[4.12, 3.6, f(3.6, 0.0)], [4.3, 3.28, f(3.28, 0.06)], [end - 0.12, 3.3, f(3.3, 0.06)], [end, 3.12, f(3.12, 0.05)], [end + 0.02, 2.75, f(2.75, 0.05)], [end, 2.3, f(2.3, 0.08)], [end, RB, s * 0.95]], 0.036, 6);
      // the check valve on the front course
      m.rod("steel", [t.X(4.1), 2.98, f(2.98, -0.02)], [t.X(4.1), 3.0, f(2.98, 0.07)], 0.085, 8);
    }
    // the exhaust pipe from beside the chimney down the smokebox's crown
    if (!dr) pipe(t, "black", [[2.3, 4.5, -0.1], [2.3, 3.78, -0.14], [2.42, 3.7, -0.2], [3.05, 3.68, -0.22], [3.18, 3.45, -0.58]], 0.03, 5);
  });
  m.scope("reversing rod", () => {
    // right: the flat rod falling from the cab to its bearing behind the pump
    m.slab("rail", [[t.X(9.6), 2.66, 1.2], [t.X(8.1), 2.42, 1.2], [t.X(8.1), 2.34, 1.2], [t.X(9.6), 2.6, 1.2]], [0, 0, -0.02]);
    m.slab("rail", [[t.X(8.1), 2.42, 1.2], [t.X(7.0), 2.18, 1.2], [t.X(7.0), 2.13, 1.2], [t.X(8.1), 2.34, 1.2]], [0, 0, -0.02]);
    t.box("black", 8.06, 8.14, RB, 2.36, 1.1, 1.18);
  });
  m.scope("valves and whistle", () => {
    for (const dx of [0, 0.2]) {
      t.cylY("steel", 8.85 + dx, 0.0, 3.55, 3.85, 0.1, 8);
      t.cylY("steel", 8.85 + dx, 0.0, 3.85, 4.14, 0.055, 8);
    }
    t.box("black", 9.12, 9.4, 3.5, 3.8, -0.4, 0.4);
    t.cylY("steel", 9.2, 0.28, 3.8, 4.12, 0.035, 6);
    if (dr) {
      // the turbo-generator with its bell behind the chimney, on the left
      t.box("black", 2.62, 2.95, 3.5, 3.72, -0.5, -0.32);
      t.cylX("steel", 2.62, 3.1, -0.42, 3.83, 0.105, 10);
      const ring = (r: number): Ring => ngon(10, r, 0, t.X(2.5), -0.42);
      m.loft("black", ring(0.15), 3.78, ring(0.13), 3.9, false);
      m.loft("black", ring(0.13), 3.9, ring(0.05), 4.03);
      m.loft("black", ring(0.03), 3.74, ring(0.15), 3.78, false);
    }
  });
  if (!dr) m.scope("numbers", () => { for (const s of [-1, 1]) framed(t, s, number.slice(0, 4), 1.86, 2.78, 0.17, SR + 0.03, number.slice(5)); });
  m.scope("makers' plates", () => {
    for (const s of [-1, 1]) if (!dr) {
      const at = (x: number, y: number): Vec3 => [t.X(x), y, s * (1.14 - ((y - RB + 0.02) / 0.5) * 0.28 + 0.004)];
      const p = ngon(10, 1, 0).map(([a, b]): Vec3 => at(1.72 + a * 0.1, 2.14 + b * 0.065));
      m.facets("plateText", p.slice(1, -1).flatMap((q, i): Vec3[] => [p[0]!, q, p[i + 2]!]), [0, 0.5, s]);
    }
  });
}

// --- the cab ---

/** The cab front's source x at |z|: its two faces meet at the centre line, WEDGE ahead of the side sheets. */
const cabFront = (z: number): number => CAB[0] - WEDGE * (1 - Math.min(1, Math.abs(z) / CAB_HALF[0]![0]));

/** A convex face wound to look along `out`. */
function face(m: MeshBuilder, mat: string, p: Vec3[], out: Vec3): void {
  m.facets(mat, p.slice(1, -1).flatMap((q, i): Vec3[] => [p[0]!, q, p[i + 2]!]), out);
}

function cab(t: Steam, number: string | null): void {
  const m = t.m;
  const [xa, xb] = CAB;
  const P = (x: number, z: number, y: number): Vec3 => [t.X(x), y, z];
  const w = CAB_HALF[0]![0];
  const nl = Math.hypot(w, WEDGE);
  m.scope("cab", () => {
    m.scope("sheets", () => {
      for (const s of [-1, 1]) {
        for (let i = 0; i + 1 < CAB_HALF.length; i++) {
          const [a, b] = [CAB_HALF[i]!, CAB_HALF[i + 1]!];
          face(m, "cabPaint", [P(cabFront(a[0]), s * a[0], a[1]), P(xb, s * a[0], a[1]), P(xb, s * b[0], b[1]), P(cabFront(b[0]), s * b[0], b[1])], [0, a[0] - b[0], s * (b[1] - a[1])]);
        }
        // the pointed front's face on this side, over the running board
        face(m, "cabPaint", [[0, RB] as Pt, [w, RB] as Pt, ...CAB_HALF.slice(1)].map(([z, y]) => P(cabFront(z), s * z, y)), [w, 0, s * WEDGE]);
      }
      face(m, "cabPaint", [P(xa, -w, CAB_FOOT), P(xa, w, CAB_FOOT), P(xa, w, RB), P(xa, -w, RB)], [1, 0, 0]);
      face(m, "black", [P(xa, -w, CAB_FOOT), P(xb, -w, CAB_FOOT), P(xb, w, CAB_FOOT), P(xa, w, CAB_FOOT)], [0, -1, 0]);
      face(m, "cabPaint", mirrored(CAB_HALF).map(([z, y]) => P(xb, z, y)), [-1, 0, 0]);
      // the open back, seen into the dark cab
      face(m, "opening", ([[-0.92, 1.62], [0.92, 1.62], [0.92, 3.55], [0.6, 3.72], [-0.6, 3.72], [-0.92, 3.55]] as Pt[]).map(([z, y]) => P(xb + 0.006, z, y)), [-1, 0, 0]);
    });
    m.scope("roof", () => {
      const front = (z: number): number => cabFront(z) - 0.12;
      const rear = 11.5;
      for (const s of [-1, 1]) {
        for (let i = 0; i + 1 < ROOF_OUT.length; i++) {
          const [a, b, c, d] = [ROOF_OUT[i]!, ROOF_OUT[i + 1]!, ROOF_IN[i]!, ROOF_IN[i + 1]!];
          const up: Vec3 = [0, a[0] - b[0], s * (b[1] - a[1])];
          face(m, "roof", [P(front(a[0]), s * a[0], a[1]), P(rear, s * a[0], a[1]), P(rear, s * b[0], b[1]), P(front(b[0]), s * b[0], b[1])], up);
          face(m, "roof", [P(front(c[0]), s * c[0], c[1]), P(rear, s * c[0], c[1]), P(rear, s * d[0], d[1]), P(front(d[0]), s * d[0], d[1])], [0, -up[1], -up[2]]);
          face(m, "roof", [P(front(a[0]), s * a[0], a[1]), P(front(b[0]), s * b[0], b[1]), P(front(d[0]), s * d[0], d[1]), P(front(c[0]), s * c[0], c[1])], [w, 0, s * WEDGE]);
          face(m, "roof", [P(rear, s * a[0], a[1]), P(rear, s * b[0], b[1]), P(rear, s * d[0], d[1]), P(rear, s * c[0], c[1])], [-1, 0, 0]);
        }
        const [a, c] = [ROOF_OUT[0]!, ROOF_IN[0]!];
        face(m, "roof", [P(front(a[0]), s * a[0], a[1]), P(rear, s * a[0], a[1]), P(rear, s * c[0], c[1]), P(front(c[0]), s * c[0], c[1])], [0, -0.4, s]);
      }
      // the flat ventilator along the crown, with its slots
      t.box("roof", 9.36, 11.42, 4.06, 4.27, -0.52, 0.52);
      t.box("roof", 9.32, 11.46, 4.27, 4.295, -0.56, 0.56);
      for (const s of [-1, 1]) for (const x of [9.75, 10.4, 11.05]) t.sideBox("opening", s, x - 0.14, x + 0.14, 4.18, 4.24, 0.5, 0.528);
    });
    m.scope("windows", () => {
      const pane = (s: number, pts: Pt[], mat: string, off: number): void => face(m, mat, pts.map(([z, y]): Vec3 => [t.X(cabFront(z)) + (w / nl) * off, y, s * (z + (WEDGE / nl) * off)]), [w, 0, s * WEDGE]);
      for (const s of [-1, 1]) {
        // two panes a side in one frame, the ledge under them
        t.sideBox("cabTrim", s, 9.86, 11.03, 2.76, 3.45, w - 0.01, w + 0.014);
        for (const [a, b] of [[9.91, 10.41], [10.48, 10.98]] as const) decal(t, "glass", s, [[a, 2.81], [b, 2.81], [b, 3.4], [a, 3.4]], w + 0.019);
        t.sideBox("cabPaint", s, 9.68, 11.1, 2.69, 2.725, w - 0.01, w + 0.05);
        // the tall round-topped look-out in the front beside the boiler, the small one over the boiler
        const oval = (k: number): Pt[] => [[1.02 + k, 2.88 + k], [1.36 - k, 2.88 + k], [1.36 - k, 3.38 - k], [1.3 - k, 3.52 - k], [1.19, 3.57 - k], [1.08 + k, 3.52 - k], [1.02 + k, 3.38 - k]];
        const small = (k: number): Pt[] => [[0.42 + k, 3.74 + k], [0.86 - k, 3.74 + k], [0.9 - k, 3.8], [0.84 - k, 3.93 - k], [0.42 + k, 3.98 - k], [0.38 + k, 3.86]];
        pane(s, oval(0), "cabTrim", 0.006);
        pane(s, oval(0.03), "glass", 0.012);
        pane(s, small(0), "cabTrim", 0.006);
        pane(s, small(0.025), "glass", 0.012);
        // the entrance's grab rail on the rear edge
        pipe(t, "rail", [[xb - 0.04, 1.75, s * (w + 0.05)], [xb - 0.04, 3.3, s * (w + 0.05)]], 0.016, 5);
      }
    });
    m.scope("cab plates", () => {
      for (const s of [-1, 1]) {
        if (number) framed(t, s, number, 10.42, 2.38, 0.14, w + 0.012);
        t.sideBox("plate", s, 10.3, 10.42, 1.92, 2.04, w - 0.01, w + 0.01);
        decal(t, "yellow", s, [[10.1, 1.64], [10.9, 1.64], [10.9, 1.658], [10.1, 1.658]], w + 0.006);
      }
    });
    m.scope("cab steps", () => {
      for (const s of [-1, 1]) {
        for (const x of [10.72, 11.0]) sheet(t, "red", s, [[x, 0.45], [x + 0.04, 0.45], [x + 0.04, 1.5], [x, 1.5]], 1.24, 0.03);
        for (const y of [0.446, 0.82, 1.2]) t.sideBox("steel", s, 10.68, 11.06, y, y + 0.03, 1.2, 1.44);
        // the injector and its pipes under the cab
        t.cylY("steel", 10.45, s * 1.12, 0.95, 1.4, 0.075, 8);
        pipe(t, "lagging", [[10.45, 1.0, s * 1.12], [10.4, 0.72, s * 1.12], [10.7, 0.68, s * 1.05], [11.1, 0.7, s * 1.0]], 0.045, 6);
        pipe(t, "steel", [[10.1, 1.5, s * 1.18], [10.1, 1.2, s * 1.18], [10.45, 1.12, s * 1.14]], 0.03, 5);
      }
    });
  });
}

/** Everything of the engine's body the steam kit does not draw. */
export function engineBody(t: Steam, dr: boolean, number: string): void {
  boiler(t, dr);
  chimney(t);
  smokeboxFront(t, dr, number);
  footplate(t, dr);
  if (dr) deflectors(t);
  fittings(t, dr, number);
  cab(t, dr ? number : null);
  t.m.scope("draw gear", () => drawGear(t, 1, 0, dr ? "red" : "black"));
}

// --- the engine unit: cylinders, motion bracket, frames ---

/** The cylinder block on side s with what turns with the drivers under the body. */
export function cylinder(m: MeshBuilder, s: number): void {
  const X = (x: number): number => END / 2 - x;
  const box = (mat: string, xa: number, xb: number, y0: number, y1: number, za: number, zb: number): void => block(m, mat, X(xb), X(xa), y0, y1, ...side(s, za, zb));
  const plate = (mat: string, pts: Pt[], z: number, thick: number): void => m.slab(mat, pts.map(([x, y]): Vec3 => [X(x), y, s * z]), [0, 0, -s * thick]);
  const round = (mat: string, y: number, r: number, xa: number, xb: number, n = 16): void => {
    const g = ngon(n, r, Math.PI / n, s * CYL.z, y);
    m.sweep(mat, "x", g, X(xb), g, X(xa));
  };
  const spot = (mat: string, x: number, y: number, rx: number, ry: number, z: number): void => {
    const p = ngon(10, 1, Math.PI / 10).map(([a, b]): Vec3 => [X(x) + a * rx, y + b * ry, s * z]);
    face(m, mat, p, [0, 0, s]);
  };
  m.scope("cylinder casing", () => {
    // the flat-sided block: upright from the shoulder, curving in under the cylinder, and the steam chest's cover above the board
    const swept = (mat: string, xa: number, xb: number, half: Pt[]): void => {
      const ring = half.map(([z, y]): Pt => [s * z, y]);
      m.sweep(mat, "x", ring, X(xb), ring, X(xa));
    };
    swept("cylinder", CYL.x0, CYL.x1, [[0.68, 1.68], [0.68, 0.62], [0.84, 0.5], [1.06, 0.45], [1.26, 0.52], [1.4, 0.68], [1.465, 0.92], [1.465, 1.52], [1.37, 1.68]]);
    swept("chest", CYL.x0 + 0.03, CYL.x1 - 0.03, [[0.72, 1.68], [1.37, 1.68], [1.435, 1.74], [1.435, 1.9], [1.36, 1.98], [0.9, 2.0], [0.72, 2.0]]);
    // the strap round it, the round lid and the works plate
    box("black", CYL.x0 - 0.004, CYL.x1 + 0.004, 1.24, 1.275, 1.44, 1.471);
    spot("black", 2.6, 1.27, 0.125, 0.155, 1.474);
    spot("cylinder", 2.6, 1.27, 0.1, 0.13, 1.478);
    spot("plateText", 2.6, 1.83, 0.085, 0.055, 1.44);
    // the lifting lugs on the shoulder
    for (const x of [CYL.x0 + 0.1, CYL.x1 - 0.1]) plate("black", [[x - 0.045, 1.48], [x + 0.045, 1.48], [x + 0.05, 1.6], [x - 0.05, 1.6]], 1.475, 0.02);
  });
  m.scope("cylinder covers", () => {
    round("cover", CYL.y, 0.385, CYL.x0 - 0.05, CYL.x0 + 0.02, 18);
    round("cover", CYL.y, 0.27, CYL.x0 - 0.11, CYL.x0 - 0.05, 14);
    round("steel", CYL.y, 0.12, CYL.x0 - 0.24, CYL.x0 - 0.11, 10);
    // the piston tail rod's long sleeve beside the leading wheel
    round("cover", CYL.y, 0.055, 1.26, CYL.x0 - 0.24, 8);
    round("cover", CYL.valveY, 0.235, CYL.x0 - 0.06, CYL.x0 + 0.02, 14);
    round("steel", CYL.valveY, 0.15, CYL.x0 - 0.22, CYL.x0 - 0.06, 10);
    round("steel", CYL.valveY, 0.045, CYL.x0 - 0.34, CYL.x0 - 0.22, 6);
    round("cover", CYL.y, 0.37, CYL.x1 - 0.02, CYL.x1 + 0.05, 16);
    round("steel", CYL.y, 0.13, CYL.x1 + 0.05, CYL.x1 + 0.17, 10);
    round("cover", CYL.valveY, 0.22, CYL.x1 - 0.02, CYL.x1 + 0.06, 14);
    round("steel", CYL.valveY, 0.09, CYL.x1 + 0.06, CYL.x1 + 0.2, 8);
    // the drain and relief valves low on the front
    for (const y of [0.56]) round("steel", y, 0.05, CYL.x0 - 0.2, CYL.x0, 6);
  });
  m.scope("slide bar", () => {
    // one bar over the crosshead, and the plate it ends at
    box("steel", CYL.x1 + 0.05, 4.86, 1.095, 1.165, 1.0, 1.13);
    box("frame", 4.82, 4.88, 1.16, 1.757, 0.98, 1.12);
  });
  m.scope("motion bracket", () => {
    // the girder with its two round holes hanging from the running board outside the link
    const z = 1.3;
    plate("red", [[4.3, 1.42], [4.62, 1.35], [5.2, 1.35], [5.45, 1.42], [6.16, 1.42], [6.16, 1.56], [5.35, 1.6], [4.3, 1.6]], z, 0.03);
    plate("red", [[4.3, 1.6], [4.4, 1.6], [4.36, 1.79], [4.3, 1.79]], z, 0.03);
    plate("red", [[6.06, 1.56], [6.16, 1.56], [6.16, 1.79], [6.1, 1.79]], z, 0.03);
    box("red", 4.3, 6.16, 1.755, 1.79, 0.64, z);
    for (const x of [4.66, 4.92]) {
      spot("redLight", x, 1.48, 0.085, 0.085, z + 0.004);
      spot("opening", x, 1.48, 0.062, 0.062, z + 0.008);
    }
    // the link's bearing on it
    const g = ngon(8, 0.07, 0, X(5.5), 1.5);
    m.sweep("steel", "z", g, Math.min(s * 1.135, s * 1.268), g, Math.max(s * 1.135, s * 1.268));
  });
  m.scope("frames", () => {
    // the plate frame over the axles, its horn guides down to the boxes and daylight between the wheels under it
    plate("frame", [[2.95, 1.16], [10.7, 1.16], [10.7, 1.5], [9.5, 1.78], [2.95, 1.78]], 0.6, 0.06);
    for (const x of COUPLED) {
      plate("frame", [[x - 0.44, 1.17], [x - 0.3, 0.52], [x + 0.3, 0.52], [x + 0.44, 1.17]], 0.598, 0.055);
      box("steel", x - 0.15, x + 0.15, 0.6, 1.1, 0.55, 0.66);
      // the leaf spring over the box
      for (const [k, y] of [[0.42, 1.36], [0.3, 1.32], [0.18, 1.28]] as const) box("steel", x - k, x + k, y - 0.018, y + 0.018, 0.59, 0.66);
    }
    box("frame", 8.0, 9.0, 0.86, 1.17, 0.4, 0.6);
    box("steel", 3.0, 9.7, 0.36, 0.4, 0.4, 0.45);
  });
  m.scope("brake gear", () => {
    // a hanger and shoe ahead of each driver, close to its tread
    for (const x of [COUPLED[1]! + 1.02, COUPLED[2]! - 1.02]) {
      plate("red", [[x - 0.045, 0.42], [x + 0.045, 0.42], [x + 0.05, 1.3], [x - 0.05, 1.3]], 0.8, 0.05);
      box("steel", x - 0.06, x + 0.06, 0.7, 1.04, 0.69, 0.752);
    }
  });
}

/** The crosshead's block reaching up round its single bar. */
export function crosshead(m: MeshBuilder, s: number, at: (k: number, off?: number, dz?: number) => Vec3): void {
  const p = at(0);
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, "steel", p[0] + x0, p[0] + x1, p[1] + y0, p[1] + y1, ...side(s, z0, z1));
  box(-0.19, 0.19, 0.085, 0.23, 0.965, 1.15);
  box(-0.19, 0.19, 0.31, 0.38, 0.965, 1.15);
  box(-0.17, 0.17, 0.23, 0.31, 1.136, 1.155);
}

/** The leading bogie's plate frame inside its wheels, with the spring over it. */
export function leadingTruck(t: Steam): void {
  const [a, b] = [LEAD[0]!, LEAD[1]!];
  for (const s of [-1, 1]) {
    sheet(t, "red", s, [[a - 0.2, 0.3], [a + 0.25, 0.3], [a + 0.55, 0.48], [b - 0.55, 0.48], [b - 0.25, 0.3], [b + 0.2, 0.3], [b + 0.2, 0.72], [a - 0.2, 0.72]], 0.6, 0.05);
    for (const x of [a, b]) t.sideBox("steel", s, x - 0.12, x + 0.12, 0.38, 0.62, 0.56, 0.65);
    t.sideBox("steel", s, (a + b) / 2 - 0.5, (a + b) / 2 + 0.5, 0.72, 0.8, 0.53, 0.63);
  }
  t.box("red", (a + b) / 2 - 0.2, (a + b) / 2 + 0.2, 0.5, 0.72, -0.545, 0.545);
}

// --- the 2'2' T 21.5 tender ---

/** The tank: ends, foot, its lid, the sides' rim over it, half width; the coal boards set inside it and their top. */
export const TANK = { x0: 1.05, x1: 6.42, foot: 1.25, lid: 2.8, rim: 3.08, half: 1.45 };
export const BOARDS = { x0: 1.4, x1: 5.72, half: 1.08, top: 3.42 };
/** 38 2267's planks over the boards' front half. */
export const PLANKS = { x0: 1.62, x1: 3.98, top: 3.8 };
/** The axles: 1.65 m in a truck. */
export const T_AXLES: readonly number[] = [1.31, 2.96, 4.24, 5.885];
export const T_END = 18.585 - END;

/** The tank's plan from the right front corner back round the rear to the left front corner, corners rounded, as [x, z]. */
function tankPlan(): Pt[] {
  const { x0, x1, half } = TANK;
  const out: Pt[] = [];
  const corner = (cx: number, cz: number, r: number, from: number, to: number): void => {
    for (let i = 0; i <= 4; i++) {
      const a = from + ((to - from) * i) / 4;
      out.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
    }
  };
  const H = Math.PI / 2;
  corner(x0 + 0.16, half - 0.16, 0.16, 2 * H, H);
  corner(x1 - 0.26, half - 0.26, 0.26, H, 0);
  corner(x1 - 0.26, -half + 0.26, 0.26, 0, -H);
  corner(x0 + 0.16, -half + 0.16, 0.16, -H, -2 * H);
  return out;
}

function tank(t: Steam): void {
  const m = t.m;
  const { x0, x1, foot, lid, rim, half } = TANK;
  const plan = tankPlan();
  m.scope("tank", () => {
    const ring: Ring = plan.map((_, i): [number, number] => { const [x, z] = plan[plan.length - 1 - i]!; return [t.X(x), z]; });
    m.prism("tank", ring, foot, lid);
    m.slab("tank", ring.map(([X, z]): Vec3 => [X, foot, z]), [0, 0.01, 0]);
  });
  m.scope("tank rim", () => {
    // the sides stand over the lid, and dip in a curve to the rear wall between the lamps
    const dip: Pt[] = [[half - 0.26, rim], [1.12, rim], [1.09, rim - 0.12], [1.02, rim - 0.2], [0.92, lid + 0.02]];
    const wall = (a: Pt, b: Pt, ya: number, yb: number): void => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n: Vec3 = [(-(b[1] - a[1]) / l) * 0.022, 0, (-(b[0] - a[0]) / l) * 0.022];
      const p: Vec3[] = [[t.X(a[0]), lid, a[1]], [t.X(b[0]), lid, b[1]], [t.X(b[0]), yb, b[1]], [t.X(a[0]), ya, a[1]]];
      m.slab("tank", p, n);
    };
    const N = plan.length;
    for (let i = 1; i < N; i++) if (Math.abs(plan[i]![0] - x1) > 1e-6 || Math.abs(plan[i - 1]![0] - x1) > 1e-6) wall(plan[i - 1]!, plan[i]!, rim, rim);
    for (let i = 1; i < dip.length; i++) {
      const [a, b] = [dip[i - 1]!, dip[i]!];
      wall([x1, a[0]], [x1, b[0]], a[1], b[1]);
      wall([x1, -b[0]], [x1, -a[0]], b[1], a[1]);
    }
    // the bead along the sides' top
    for (const s of [-1, 1]) t.sideBox("tank", s, x0 + 0.16, x1 - 0.26, rim - 0.012, rim + 0.012, half - 0.03, half + 0.014);
  });
  m.scope("tank rivets", () => {
    for (const s of [-1, 1]) {
      const z = half + 0.004;
      rivets(t, s, [x0 + 0.2, foot + 0.04], [x1 - 0.3, foot + 0.04], 0.12, z);
      // the slanting seam: low at the front, up to the level one under the rim
      rivets(t, s, [x0 + 0.2, 2.22], [x0 + 0.62, 2.22], 0.09, z);
      rivets(t, s, [x0 + 0.68, 2.24], [x0 + 1.85, 2.78], 0.09, z);
      rivets(t, s, [x0 + 1.95, 2.8], [x1 - 0.3, 2.8], 0.09, z);
      for (const x of [x0 + 0.19, 2.6, 3.5, 4.4, 5.3, x1 - 0.28]) rivets(t, s, [x, foot + 0.16], [x, 2.72], x < 1.3 || x > 6 ? 0.12 : 0.17, z);
    }
  });
}

/** The low plate boards set in from the tank's sides, open above and with the bare lid behind them; the coal in them. */
function bunker(t: Steam, dr: boolean): void {
  const m = t.m;
  const { x0, x1, half, top } = BOARDS;
  const y0 = TANK.lid - 0.01;
  m.scope("coal boards", () => {
    for (const s of [-1, 1]) {
      t.sideBox("board", s, x0, x1, y0, top, half - 0.03, half);
      t.sideBox("board", s, x0, x1 + 0.015, top - 0.015, top + 0.015, half - 0.045, half + 0.015);
      for (const x of [2.2, 3.35, 4.5]) t.sideBox("board", s, x - 0.02, x + 0.02, y0, top - 0.03, half, half + 0.05);
      // the slanting stay at the rear end
      pipe(t, "board", [[x1 - 0.55, y0 + 0.02, s * (half + 0.12)], [x1 - 0.2, top - 0.05, s * (half + 0.012)]], 0.018, 4);
    }
    t.box("board", x1 - 0.03, x1, y0, top, -half + 0.03, half - 0.03);
    t.box("board", x1 - 0.045, x1 + 0.015, top - 0.015, top + 0.015, -half + 0.045, half - 0.045);
    // the coal door toward the cab
    t.box("board", x0, x0 + 0.03, y0, 3.1, -half + 0.03, half - 0.03);
  });
  if (dr) m.scope("planks", () => {
    // three planks a side over the boards' front half, held by iron posts
    const p = PLANKS;
    const h = (p.top - top - 0.02) / 2;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 2; i++) t.sideBox("plank", s, p.x0, p.x1, top + 0.02 + i * h, top + 0.008 + (i + 1) * h, half - 0.05, half - 0.005);
      for (const x of [1.95, 2.8, 3.7]) t.sideBox("black", s, x - 0.03, x + 0.03, top - 0.2, p.top + 0.01, half - 0.004, half + 0.022);
    }
  });
  m.scope("coal", () => {
    // a heap over the grid: highest toward the cab on 2455, behind the planks on 38 2267
    const [nx, nz] = [12, 6];
    const hz = half - 0.032;
    const [xa, xb] = [x0 + 0.032, x1 - 0.032];
    const lump = (i: number, j: number): number => (((i * 7 + j * 11 + i * j * 3) % 9) / 8 - 0.5) * 0.11;
    const crest: Pt[] = dr ? [[0, 3.04], [0.16, 3.4], [0.32, 3.72], [0.52, 3.86], [0.66, 3.76], [0.85, 3.4], [1, 3.15]] : [[0, 3.04], [0.2, 3.36], [0.45, 3.3], [0.7, 3.08], [1, 2.92]];
    const top0 = (u: number): number => {
      for (let i = 1; i < crest.length; i++) if (u <= crest[i]![0] + 1e-9) return crest[i - 1]![1] + ((u - crest[i - 1]![0]) / (crest[i]![0] - crest[i - 1]![0])) * (crest[i]![1] - crest[i - 1]![1]);
      return crest[crest.length - 1]![1];
    };
    const at = (i: number, j: number): Vec3 => {
      const u = i / nx;
      const v = (j / nz) * 2 - 1;
      const x = xa + (xb - xa) * u;
      // at the sides the coal stays under the boards' (or the planks') edge
      const inPlanks = dr && x > PLANKS.x0 + 0.36 && x < PLANKS.x1 - 0.36;
      const edge = Math.min(top0(u) - 0.03, inPlanks ? PLANKS.top - 0.06 : BOARDS.top - 0.07);
      const k = 1 - v * v;
      return [t.X(x), Math.max(TANK.lid + 0.06, edge + (top0(u) - edge) * k + lump(i, j) * (Math.abs(v) > 0.99 ? 0.3 : 1)), v * hz];
    };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const flip = (i + j) % 2 === 0;
      m.facets("coal", flip ? [a, b, c, a, c, d] : [a, b, d, b, c, d], [0, 1, 0]);
    }
    for (let i = 1; i < nx; i++) for (let j = 1; j < nz; j++) {
      const p = at(i, j);
      const r = 0.07 + ((i * 3 + j * 5) % 4) * 0.015;
      m.spire("coalLump", ngon(4, r, (i + j) * 0.7, p[0], p[2]), p[1] - 0.13, p[1] + r * 0.35);
    }
  });
}

/** The entrance's side screens ahead of the tank, their grab rails, the shovelling plate. */
function tenderFront(t: Steam): void {
  t.m.scope("entrance screens", () => {
    for (const s of [-1, 1]) {
      t.sideBox("tank", s, 0.42, TANK.x0 + 0.02, TANK.foot, 2.62, 1.36, 1.39);
      pipe(t, "rail", [[0.44, 1.45, s * 1.42], [0.44, 2.95, s * 1.42]], 0.018, 5);
      t.sideBox("wood", s, 0.56, 0.62, 1.5, 2.55, 1.385, 1.42);
      pipe(t, "rail", [[0.44, 2.66, s * 1.38], [TANK.x0 + 0.04, 2.7, s * 1.38]], 0.016, 4);
      // the steps under them
      for (const x of [0.5, 0.78]) sheet(t, "red", s, [[x, 0.5], [x + 0.04, 0.5], [x + 0.04, 1.14], [x, 1.14]], 1.24, 0.03);
      for (const y of [0.5, 0.82]) t.sideBox("steel", s, 0.46, 0.86, y - 0.004, y + 0.03, 1.2, 1.44);
    }
    t.box("deck", 0.32, TANK.x0 + 0.02, 1.2, 1.24, -1.4, 1.4);
    // the front wall's dark coal opening and two tool lockers over it
    t.box("opening", TANK.x0 - 0.012, TANK.x0 + 0.02, 1.4, 2.5, -0.45, 0.45);
  });
}

function tenderRear(t: Steam, dr: boolean, number: string): void {
  const m = t.m;
  const x = TANK.x1;
  m.scope("tender lamps", () => {
    for (const z of [-1.24, 1.24]) lantern(t, -1, x + 0.3, 1.66, z, 1.27, !dr);
    lantern(t, -1, x + 0.24, 3.02, 0, 2.88, !dr);
    t.box("black", x - 0.02, x + 0.16, 2.72, 2.88, -0.04, 0.04);
  });
  m.scope("rear wall", () => {
    for (const y of [2.72, 2.78]) for (let i = 0; i < 20; i++) {
      const z = -1.14 + i * 0.12;
      m.facets("rivet", [[t.X(x + 0.004), y - 0.012, z - 0.015], [t.X(x + 0.004), y - 0.012, z + 0.015], [t.X(x + 0.004), y + 0.017, z]], [-1, 0, 0]);
    }
    // the shelf over the drum, the two standpipes at the corners
    t.box("tank", x - 0.01, x + 0.13, 2.47, 2.5, -1.02, 1.02);
    for (const z of [-1.17, 1.17]) pipe(t, "rail", [[x + 0.03, 2.82, z * 0.94], [x + 0.07, 2.7, z * 0.95], [x + 0.07, 2.05, z], [x + 0.07, 1.45, z]], 0.018, 5);
    t.box("deck", x - 0.01, 6.98, 1.22, 1.255, -1.42, 1.42);
    if (!dr) {
      // 2455: the long drum across the wall on two straps, the locker with the number under it
      t.cylZ("drum", x + 0.24, 2.2, -0.92, 0.92, 0.215, 16);
      for (const z of [-0.94, 0.92]) t.cylZ("drum", x + 0.24, 2.2, z, z + 0.02, 0.17, 12);
      for (const z of [-0.6, 0.6]) {
        t.box("black", x, x + 0.28, 1.95, 1.985, z - 0.025, z + 0.025);
        t.cylZ("black", x + 0.24, 2.2, z - 0.02, z + 0.02, 0.224, 16);
      }
      t.box("tank", x - 0.01, x + 0.2, 1.255, 1.9, -0.95, 0.95);
      for (const z of [-0.66, 0.66]) for (const y of [1.38, 1.7]) t.box("rail", x + 0.19, x + 0.214, y - 0.025, y + 0.025, z - 0.07, z + 0.07);
    } else {
      // 38 2267: the locker's low lid and the brake pipe across the wall
      t.box("tank", x - 0.01, x + 0.1, 1.255, 1.92, -1.0, 1.0);
      t.box("tank", x - 0.01, x + 0.13, 1.92, 1.945, -1.04, 1.04);
      for (const z of [-1.1, 1.1]) t.box("black", x - 0.01, x + 0.09, 2.1, 2.13, z - 0.1, z + 0.1);
      pipe(t, "rail", [[x + 0.03, 2.05, -0.95], [x + 0.03, 2.24, -0.8], [x + 0.03, 2.4, -0.45], [x + 0.03, 2.41, 0.1]], 0.014, 4);
    }
  });
  m.scope("numbers", () => {
    const X = dr ? x + 0.008 : x + 0.206;
    t.endPlate(-1, X, dr ? 2.02 : 1.62, number, 0.13);
  });
}

/** The frame under the tank and what hangs from it. */
function tenderFrame(t: Steam, dr: boolean): void {
  const m = t.m;
  m.scope("sole bars", () => {
    for (const s of [-1, 1]) {
      t.sideBox("frame", s, 0.32, 6.96, 1.0, 1.2, 1.06, 1.12);
      pipe(t, "red", [[0.9, 1.19, s * 1.4], [6.8, 1.19, s * 1.4]], 0.02, 4);
      for (const x of [1.0, 2.1, 3.75, 5.0, 6.3]) t.sideBox("red", s, x - 0.03, x + 0.03, 1.0, 1.2, 1.12, 1.4);
      // the locker between the trucks and the corner post of the rear beam
      t.sideBox(dr ? "red" : "tank", s, 2.38, 3.42, 0.82, 1.2, 1.16, 1.41);
      t.sideBox("rail", s, 2.62, 3.18, 0.8, 0.82, 1.2, 1.38);
      sheet(t, "red", s, [[6.72, 0.55], [6.8, 0.55], [6.8, 1.2], [6.72, 1.2]], 1.4, 0.03);
      t.sideBox("steel", s, 6.66, 6.9, 0.53, 0.555, 1.24, 1.43);
      sheet(t, "red", s, [[6.62, 0.85], [6.84, 0.85], [6.76, 0.18], [6.68, 0.18]], 0.78, 0.04);
    }
    t.box("frameDark", 0.34, 6.9, 0.98, 1.2, -0.98, 0.98);
    // the air reservoir across the middle
    t.cylX("frameDark", 3.0, 4.1, 0.35, 0.72, 0.2, 10);
  });
}

/** One truss truck: an axle box under a wedge-shaped housing at each wheel, bars down to a middle post with its springs. */
export function tenderTruck(t: Steam, axles: readonly number[]): void {
  const [a, b] = [axles[0]!, axles[1]!];
  const c = (a + b) / 2;
  for (const s of [-1, 1]) {
    const bar = (x0: number, y0: number, x1: number, y1: number): void => sheet(t, "red", s, [[x0, y0 - 0.03], [x1, y1 - 0.03], [x1, y1 + 0.03], [x0, y0 + 0.03]], 1.09, 0.05);
    for (const [x, k] of [[a, 1], [b, -1]] as const) {
      // the housing, thicker at its foot, its lid
      sheet(t, "red", s, [[x - 0.17, 0.36], [x + 0.17, 0.36], [x + 0.19, 0.5], [x + 0.13, 0.74], [x - 0.13, 0.74], [x - 0.19, 0.5]], 1.13, 0.2);
      t.m.slab("red", [[t.X(x - 0.14), 0.42, s * 1.19], [t.X(x + 0.14), 0.42, s * 1.19], [t.X(x + 0.1), 0.68, s * 1.135], [t.X(x - 0.1), 0.68, s * 1.135]], [0, 0, -s * 0.05]);
      t.sideBox("steel", s, x - 0.05, x + 0.05, 0.66, 0.78, 1.0, 1.16);
      // the truss from the box to the middle, and its stub outward
      bar(x + k * 0.14, 0.66, c - k * 0.2, 0.86);
      bar(x + k * 0.15, 0.48, c - k * 0.24, 0.27);
      bar(x - k * 0.14, 0.62, x - k * 0.36, 0.56);
    }
    for (const x of [c - 0.24, c + 0.24]) t.sideBox("red", s, x - 0.035, x + 0.035, 0.24, 0.98, 1.03, 1.1);
    t.sideBox("red", s, c - 0.42, c + 0.42, 0.86, 0.93, 1.0, 1.11);
    t.sideBox("red", s, c - 0.27, c + 0.27, 0.24, 0.3, 1.0, 1.1);
    // the coil springs between the posts
    for (const z of [1.02]) {
      t.cylX("steel", c - 0.16, c + 0.16, s * z, 0.6, 0.085, 8);
      for (const x of [c - 0.1, c, c + 0.1]) t.cylX("black", x - 0.018, x + 0.018, s * z, 0.6, 0.1, 8);
    }
    t.sideBox("red", s, c - 0.09, c + 0.09, 0.3, 0.5, 1.0, 1.08);
  }
  t.box("frameDark", c - 0.18, c + 0.18, 0.62, 0.9, -1.0, 1.0);
}

/** Everything of the tender's body the steam kit does not draw. */
export function tenderBody(t: Steam, dr: boolean, number: string): void {
  tank(t);
  bunker(t, dr);
  tenderFront(t);
  tenderRear(t, dr, number);
  tenderFrame(t, dr);
  t.m.scope("rear draw gear fittings", () => drawGear(t, -1, T_END, dr ? "red" : "black"));
}
