// The body of the SNCF 141 R 1199 (fr141r.ts): smokebox, chimney and heater,
// deflectors with their ladders, front deck and red beam, running board, boiler
// and firebox, pipes, cab. Source coordinates: metres rearward from the front
// buffer heads, y up from the rail, z to the right (docs/models/france-trains.md).
//
// Measured through nine cameras fitted together over the photographs of
// assets/sncf-141r (buffers 1.75 m apart, wheels 0.914 and 1.651 m, 24.13 m over
// all); the measures stand beside each part.

import { ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { emblem, endText, hoop, line, lying, onSide, panel, pipe, rounded, sheet, sideText, turned, type Place } from "./fr241pParts.ts";
import type { Pt, Steam } from "./steamParts.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });
const metal = (hex: string, r: number, k = 0.35): MaterialSpec => ({ color: hex, metallic: k, roughness: r });

export const GREEN = "#2b4e34";
/** 141 R 1199 as preserved: green lined in red, smokebox and running gear black, bright rods, the beam red. */
export const PALETTE: Record<string, MaterialSpec> = {
  paint: mat(GREEN, 0.4),
  // the rivets catch the light
  rivet: mat("#4e7055", 0.45),
  // the deflectors' insides, the cab front below the board
  inside: mat("#17181a", 0.85),
  roof: mat("#47584d", 0.55),
  // the boiler's pipes, a shade darker so that they stand off the cladding
  pipe: mat("#223c2a", 0.5),
  black: mat("#1d1e20", 0.6),
  frame: mat("#202123", 0.7),
  wheel: mat("#303236", 0.5),
  // the ground behind the wheels' openings
  coal: mat("#0f1011", 0.95),
  cast: mat("#2a2c2f", 0.55),
  castEdge: mat("#3c3f43", 0.5),
  smokebox: mat("#26272a", 0.55),
  door: mat("#282a2f", 0.3),
  // the door's ring, clamps and bolts, worn a little brighter
  ring: mat("#2f3136", 0.5),
  bolt: metal("#4b4e54", 0.45, 0.25),
  tread: mat("#3a3b3d", 0.85),
  lining: mat("#d2452c", 0.5),
  beam: mat("#cf3421", 0.5),
  white: mat("#ecebe5", 0.5),
  plate: mat("#cc3a26", 0.45),
  gilt: metal("#c9a15a", 0.4, 0.4),
  yellow: mat("#d9ae2c", 0.5),
  aluRivet: metal("#d4d6d7", 0.45, 0.3),
  alu: metal("#a6a8a9", 0.5, 0.3),
  tyre: metal("#3c3e41", 0.45),
  rod: metal("#7f7768", 0.4),
  flute: metal("#5a5346", 0.5),
  steel: metal("#6f7072", 0.45),
  bronze: metal("#a07a35", 0.45, 0.4),
  can: metal("#8a7f6b", 0.5, 0.25),
  chrome: metal("#a3a8ac", 0.25, 0.5),
  lagging: mat("#39413b", 0.85),
  // the fr241pParts lamps' and emblems' own names
  fitting: metal("#34363a", 0.5),
};

export const HALF = 1.49;
const DECK = 1.27;
const BEAM = 0.7;
/** The running board's top: 2.48 m behind the deflectors, 2.41 m at the cab. */
export const boardAt = (x: number): number => 2.48 - (Math.max(0, x - 3.5) / 9.4) * 0.07;
/** The boiler's axis; the smokebox front's plane and the end of the black. */
const AXIS = 2.93;
const FRONT = 2.05;
const SMOKE_END = 4.5;
export const CAB0 = 12.9;
export const CAB1 = 14.6;
const FIREBOX = 10.6;
const N = 24;

const circle = (r: number): Ring => ngon(N, r, 0, 0, AXIS);

/** The barrel's radius: the conical second course from 0.97 to 1.0 m. */
const barrelR = (x: number): number => 0.96 + Math.min(1, Math.max(0, (x - SMOKE_END) / 1.6)) * 0.04;

/** The boiler's right half width at height y on the firebox, where the cladding runs straight down to the board. */
function fireboxRing(grow: number): Ring {
  return circle(1.0 + grow).map(([z, y]): [number, number] => {
    if (y >= AXIS) return [z, y];
    const f = Math.atan2(AXIS - y, Math.abs(z)) / (Math.PI / 4);
    return f <= 1 ? [Math.sign(z) * (1.0 + grow + 0.08 * f), AXIS - 0.62 * f] : [Math.sign(z) * (1.08 + grow) * Math.max(0, 2 - f), AXIS - 0.62];
  });
}

// --- the smokebox front ---

/** The domed door's (radius, source x) from its rim to the middle; the ring's front stands at 2.05 m. */
const DOME: Pt[] = [[0.775, FRONT - 0.005], [0.745, FRONT - 0.045], [0.58, FRONT - 0.135], [0.32, FRONT - 0.2], [0.08, FRONT - 0.22]];

function smokeboxFront(t: Steam): void {
  const m = t.m;
  const at = (a: number, r: number): Pt => [r * Math.cos(a), AXIS + r * Math.sin(a)];
  m.scope("smokebox", () => {
    hoop(t, "smokebox", FRONT + 0.05, circle(0.94), SMOKE_END, circle(0.94));
    // the front ring, 1.96 m across, standing round the drum
    hoop(t, "ring", FRONT + 0.06, circle(0.98), FRONT, circle(0.98), true);
    for (const x of [3.75]) hoop(t, "smokebox", x, circle(0.952), x + 0.06, circle(0.952));
    // the saddle
    t.box("smokebox", 2.6, 4.0, 0.95, 2.2, -0.72, 0.72);
  });
  m.scope("smokebox door", () => {
    for (let i = 0; i + 1 < DOME.length; i++) hoop(t, "door", DOME[i]![1], circle(DOME[i]![0]), DOME[i + 1]![1], circle(DOME[i + 1]![0]), i + 2 === DOME.length);
    // the door's rounded edge on the ring
    hoop(t, "ring", FRONT, circle(0.8), FRONT - 0.03, circle(0.77));
    // the bars: one from the hand wheel on the right, two spreading to the hinges on the left
    const hub: Pt = [0, AXIS];
    for (const e of [[0.86, AXIS + 0.01], [-0.84, AXIS + 0.36], [-0.84, AXIS - 0.37]] as Pt[]) {
      const d = Math.hypot(e[0] - hub[0], e[1] - hub[1]);
      const n: Pt = [(-(e[1] - hub[1]) / d) * 0.035, ((e[0] - hub[0]) / d) * 0.035];
      const [xa, xb] = [t.X(FRONT) + 0.265, t.X(FRONT) + 0.13];
      m.slab("bolt", [[xa, hub[1] - n[1], hub[0] - n[0]], [xa, hub[1] + n[1], hub[0] + n[0]], [xb, e[1] + n[1], e[0] + n[0]], [xb, e[1] - n[1], e[0] - n[0]]], [-0.045, 0, 0]);
    }
    // the hinges
    for (const y of [AXIS + 0.36, AXIS - 0.37]) {
      t.box("ring", FRONT - 0.11, FRONT + 0.02, y - 0.09, y + 0.09, -0.93, -0.84);
    }
    // the red hand wheel
    m.tube("beam", "x", 0.88, AXIS + 0.01, 0.085, 0.055, t.X(FRONT) + 0.14, t.X(FRONT) + 0.165, 9);
    m.rod("beam", [t.X(FRONT), AXIS + 0.01, 0.88], [t.X(FRONT) + 0.168, AXIS + 0.01, 0.88], 0.028, 5);
    for (const a of [0.3, 0.3 + (Math.PI * 2) / 3, 0.3 + (Math.PI * 4) / 3]) m.rod("beam", [t.X(FRONT) + 0.152, AXIS + 0.01, 0.88], [t.X(FRONT) + 0.152, AXIS + 0.01 + 0.07 * Math.sin(a), 0.88 + 0.07 * Math.cos(a)], 0.01, 4, false);
  });
  m.scope("ring bolts", () => {
    // thirty-two bolts round the ring, and the eight clamps that hold the door
    const x = t.X(FRONT);
    for (let k = 0; k < 32; k++) {
      const [z, y] = at(((k + 0.5) / 32) * Math.PI * 2, 0.925);
      if (z > -0.3 && z < 0.3 && y > AXIS) continue;
      const q: Pt[] = [[-1.2, -0.8], [1.2, -0.8], [0, 1.3]];
      for (let i = 0; i < 3; i++) {
        const [a, b] = [q[i]!, q[(i + 1) % 3]!];
        m.facets("bolt", [[x + 0.002, y + a[1] * 0.021, z + a[0] * 0.021], [x + 0.002, y + b[1] * 0.021, z + b[0] * 0.021], [x + 0.034, y, z]], [0.3, a[1] + b[1], a[0] + b[0]]);
      }
    }
    for (const g of [90, 47, 133, -28, -58, -90, -122, -150]) {
      const a = (g * Math.PI) / 180;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const p = (r: number, w: number, dx: number): Vec3 => [x + dx, AXIS + r * d + w * c, r * c - w * d];
      m.slab("ring", [p(0.88, -0.055, 0.045), p(0.88, 0.055, 0.045), p(0.7, 0.035, 0.075), p(0.7, -0.035, 0.075)], [-0.045, 0, 0]);
      m.rod("bolt", p(0.8, 0, 0.05), p(0.8, 0, 0.125), 0.024, 4);
      m.rod("bolt", p(0.8, -0.05, 0.105), p(0.8, 0.05, 0.105), 0.013, 3, false);
    }
  });
  m.scope("lifting lug", () => {
    const X = t.X(FRONT) + 0.03;
    const lug: Pt[] = [[-0.27, 3.7], [-0.2, 3.64], [0.2, 3.64], [0.27, 3.7], [0.25, 3.78], [0.07, 4.08], [0.03, 4.12], [-0.03, 4.12], [-0.07, 4.08], [-0.25, 3.78]];
    m.slab("ring", lug.map(([z, y]): Vec3 => [X, y, z]), [-0.045, 0, 0]);
    sheet(t, "chrome", ([u, v]) => [X + 0.003, v, u], ngon(6, 0.03, 0, 0, 4.05) as Pt[], [1, 0, 0]);
  });
  m.scope("door rails", () => {
    for (const s of [-1, 1]) pipe(t, "bolt", [[FRONT - 0.03, AXIS + 0.6, s * 0.76], [FRONT - 0.1, AXIS + 0.62, s * 0.8], [FRONT - 0.07, AXIS + 0.83, s * 0.82], [FRONT + 0.4, AXIS + 0.9, s * 0.62]], 0.02, 4);
  });
  m.scope("emblem", () => {
    // the SNCF roundel, 0.36 m, at the middle of the door
    lying(t, "beam", 0, AXIS, [[0.18, FRONT - 0.315], [0.08, FRONT - 0.19]], 16);
    emblem(t, 1, FRONT - 0.318, 0, AXIS, 0.175, "gilt", "plate", "gilt");
  });
}

function chimney(t: Steam): void {
  const m = t.m;
  m.emit("smoke", [t.X(3.33), 4.35, 0], 0.3);
  m.scope("feed water heater", () => {
    // the mixing heater's box sunk in the smokebox top ahead of the chimney
    const ring = (k: number): Ring => ([[-0.36, 0.44], [0.4, 0.44], [0.4, -0.44], [-0.36, -0.44]] as Pt[]).map(([x, z]): [number, number] => [t.X(2.56) + x * k, z * k]);
    m.loft("smokebox", ring(1), 3.62, ring(1), 4.0, false);
    m.loft("ring", ring(1), 4.0, ring(1.07), 4.03, false);
    m.loft("ring", ring(1.07), 4.03, ring(1.07), 4.06, true);
    m.loft("smokebox", ring(0.7), 4.05, ring(0.6), 4.13, true);
    for (const [x, z] of [[2.42, -0.14], [2.42, 0.14], [2.66, 0.05]] as Pt[]) turned(t, "bolt", x, z, [[0.05, 4.1], [0.05, 4.2], [0.025, 4.24]], 5);
    // the pipe back past the chimney with its hand wheel
    pipe(t, "black", [[2.9, 3.86, 0.42], [3.3, 3.9, 0.5], [3.9, 3.86, 0.5], [4.4, 3.6, 0.62]], 0.06, 5);
    m.tube("plate", "x", 0.55, 4.02, 0.08, 0.045, t.X(2.98), t.X(2.95), 8);
  });
  m.scope("chimney", () => {
    // the wide double chimney, flared to a 0.72 m lip
    turned(t, "smokebox", 3.33, 0, [[0.4, 3.75], [0.31, 3.96], [0.3, 4.16], [0.36, 4.3], [0.36, 4.35]], 16);
    sheet(t, "inside", ([u, v]) => [u, 4.353, v], ngon(16, 0.31, 0, t.X(3.33), 0) as Pt[], [0, 1, 0]);
  });
}

// --- the smoke deflectors ---

/**
 * The deflectors: upright at |z| 1.47 from the board to the fold at 3.33 m, its
 * foot a leg narrowing down to the deck; above the fold the sheet leans in over
 * the smokebox to 1.0 m at 4.12 m, its corners rounded and its rear edge cut back.
 */
const DEF = { z: 1.47, fold: 3.33, lean: 0.58, t: 0.02 };
const LOWER: Pt[][] = [
  [[1.37, DECK], [1.52, DECK], [2.2, 2.45], [1.555, 2.45]],
  [[1.555, 2.45], [4.4, 2.5], [4.42, DEF.fold], [1.64, DEF.fold]],
];
/** The leaning sheet's outline, (x, y), unrolled onto its plane by `leanAt`. */
const UPPER: Pt[] = [[1.64, 3.33], [4.42, 3.33], [4.5, 3.74], [4.4, 3.98], [4.12, 4.1], [3.5, 4.14], [2.45, 4.08], [2.07, 3.99], [1.79, 3.81], [1.67, 3.57]];

function deflectors(t: Steam): void {
  const m = t.m;
  const lean = Math.hypot(1, DEF.lean);
  m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      const at = onSide(t, s, DEF.z);
      const inner = onSide(t, s, DEF.z - DEF.t);
      for (const o of LOWER) {
        sheet(t, "paint", at, o, [0, 0, s]);
        sheet(t, "inside", inner, o, [0, 0, -s]);
      }
      const edge = (a: Pt, b: Pt, n: Vec3, pa: Place, pb: Place) => m.facets("paint", [pa(a), pa(b), pb(b), pa(a), pb(b), pb(a)], n);
      edge(LOWER[0]![0]!, LOWER[0]![3]!, [1, 0, 0], at, inner);
      edge(LOWER[1]![0]!, LOWER[1]![3]!, [1, 0, 0], at, inner);
      edge(LOWER[0]![1]!, LOWER[0]![2]!, [-1, 0, 0], at, inner);
      edge(LOWER[1]![1]!, LOWER[1]![2]!, [-1, 0, 0], at, inner);
      edge([2.2, 2.4547], LOWER[1]![1]!, [0, -1, 0], at, inner);
      const up: Place = ([x, y]) => [t.X(x), y, s * (DEF.z - (y - DEF.fold) * DEF.lean)];
      const under: Place = ([x, y]) => [t.X(x), y - (DEF.t * DEF.lean) / lean, s * (DEF.z - (y - DEF.fold) * DEF.lean - DEF.t / lean)];
      sheet(t, "paint", up, UPPER, [0, DEF.lean, s]);
      sheet(t, "inside", under, UPPER, [0, -DEF.lean, -s]);
      for (let i = 1; i < UPPER.length; i++) {
        const [a, b] = [UPPER[i]!, UPPER[(i + 1) % UPPER.length]!];
        edge(a, b, [a[1] - b[1], a[0] - b[0], 0], up, under);
      }
      // the tube along the front edge, the grab slots beside it
      pipe(t, "paint", [[1.35, DECK, s * 1.46], [1.535, 2.45, s * 1.46], [1.62, 3.32, s * 1.46]], 0.018, 4);
      const face = onSide(t, s, DEF.z + 0.004);
      sheet(t, "inside", face, [[1.62, 2.34], [1.68, 2.34], [1.75, 3.2], [1.69, 3.2]], [0, 0, s]);
      sheet(t, "inside", face, [[1.46, 1.55], [1.52, 1.55], [1.57, 2.1], [1.51, 2.1]], [0, 0, s]);
      // the ribs stiffening the inside
      for (const y of [2.78, 3.31]) m.rod("inside", [t.X(1.75), y, s * 1.44], [t.X(4.38), y, s * 1.44], 0.02, 3, false);
      for (const x of [2.55, 3.45]) {
        m.rod("black", [t.X(x), 3.45, s * 0.75], [t.X(x), 3.75, s * 1.18], 0.022, 4, false);
        m.rod("black", [t.X(x), 2.95, s * 0.92], [t.X(x), 3.05, s * 1.44], 0.022, 4, false);
      }
      // the red lines: a V down the leg closed by the front edge's, a second along the foot
      line(t, "lining", face, [0, 0, s], [[4.38, 2.68], [2.2, 2.66], [1.53, 1.5], [1.83, 3.28]], 0.022);
      line(t, "lining", face, [0, 0, s], [[4.38, 2.53], [2.17, 2.48], [1.49, 1.3]], 0.022);
      // the depot's shield and the overhead line warning
      panel(t, "gilt", s, [[3.24, 2.73], [3.46, 2.73], [3.46, 2.92], [3.35, 3.06], [3.24, 2.92]], DEF.z + 0.012, 0.012);
      panel(t, "white", s, [[1.71, 1.98], [1.82, 1.98], [1.85, 2.3], [1.74, 2.3]], DEF.z + 0.012, 0.012);
      line(t, "lining", onSide(t, s, DEF.z + 0.016), [0, 0, s], [[1.79, 2.24], [1.755, 2.13], [1.81, 2.15], [1.77, 2.04]], 0.016);
    }
  });
  m.scope("deflector ladders", () => {
    for (const s of [-1, 1]) {
      // two raked stringers from the deck to the platform, open behind, with chequered treads
      const [a, b]: [Pt, Pt] = [[1.36, DECK], [2.42, 2.45]];
      for (const z of [1.0, 1.4]) m.slab("black", ([[a[0], a[1]], [a[0] + 0.15, a[1]], [b[0] + 0.15, b[1]], [b[0], b[1]]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, s * z]), [0, 0, -s * 0.03]);
      for (const k of [0.27, 0.52, 0.77]) {
        const [x, y] = [a[0] + k * (b[0] - a[0]), a[1] + k * (b[1] - a[1])];
        t.sideBox("tread", s, x - 0.02, x + 0.18, y - 0.03, y, 0.99, 1.38);
      }
      t.sideBox("tread", s, 2.36, 2.95, 2.43, 2.46, 0.78, 1.445);
      // the braces from the frame to the smokebox
      for (const x of [1.95, 2.2]) m.rod("black", [t.X(x - 0.6), DECK, s * 0.62], [t.X(x), 2.42, s * 0.85], 0.024, 4, false);
    }
  });
}

/** A small rivet or bolt head on side s: a low pyramid at source x, y on the face at |z| = z. */
export function stud(t: Steam, mt: string, s: number, x: number, y: number, z: number, r = 0.012): void {
  const q: Pt[] = [[-1.2, -0.8], [1.2, -0.8], [0, 1.3]];
  for (let i = 0; i < 3; i++) {
    const [a, b] = [q[i]!, q[(i + 1) % 3]!];
    t.m.facets(mt, [[t.X(x) + a[0] * r, y + a[1] * r, s * (z + 0.001)], [t.X(x) + b[0] * r, y + b[1] * r, s * (z + 0.001)], [t.X(x), y, s * (z + r)]], [a[0] + b[0], a[1] + b[1], s * 0.5]);
  }
}

// --- the deck and the buffer beam ---

/** A buffer at end e: the bolted base, the stepped case and the broad head, flat above and below, its white rim worn black in the middle. */
export function buffer(t: Steam, e: number, face: number, head: number, z: number, rim: string): void {
  const y = 1.06;
  const D = Math.abs(face - head);
  const out = (d: number) => face - e * d;
  t.box("black", face + e * 0.01, out(0.035), y - 0.15, y + 0.15, z - 0.17, z + 0.17);
  const rows = ([[0.15, 0.03], [0.125, D * 0.6], [0.095, D - 0.05]] as Pt[]).map(([r, d]): Pt => [r, out(d)]);
  lying(t, "black", z, y, e > 0 ? rows.reverse() : rows, 8);
  for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]].slice(0, e > 0 ? 4 : 2) as Pt[]) t.box("bolt", out(0.03), out(0.06), y + b * 0.11 - 0.022, y + b * 0.11 + 0.022, z + a * 0.135 - 0.022, z + a * 0.135 + 0.022);
  const ring = (k: number): Pt[] => ([[-0.19, -1], [0.19, -1], [0.26, -0.66], [0.28, 0], [0.26, 0.66], [0.19, 1], [-0.19, 1], [-0.26, 0.66], [-0.28, 0], [-0.26, -0.66]] as Pt[]).map(([u, v]): Pt => [z + u * k, y + v * 0.205 * k]);
  hoop(t, rim, out(D - 0.045), ring(1), head, ring(0.98), true);
  const X = t.X(head) + e * 0.003;
  sheet(t, "black", ([u, v]) => [X, v, u], ngon(10, 1, 0, 0, 0).map(([a, b]): Pt => [z + a * 0.2, y + b * 0.15]), [e, 0, 0]);
}

/** The screw coupling and hook at end e, and two hoses beside it. */
export function coupling(t: Steam, e: number, face: number): void {
  const m = t.m;
  const out = (d: number) => face - e * d;
  t.box("black", face + e * 0.01, out(0.04), 0.93, 1.17, -0.1, 0.1);
  pipe(t, "black", [[out(0), 1.05, 0], [out(0.16), 1.03, 0], [out(0.25), 1.1, 0], [out(0.21), 1.18, 0]], 0.045, 5);
  for (const z of [-0.065, 0.065]) m.rod("black", [t.X(out(0.19)), 1.08, z], [t.X(out(0.16)), 0.74, z], 0.024, 4, false);
  m.rod("black", [t.X(out(0.16)), 0.75, -0.13], [t.X(out(0.16)), 0.75, 0.13], 0.034, 5);
  m.rod("black", [t.X(out(0.16)), 0.76, 0], [t.X(out(0.13)), 0.42, 0], 0.036, 5);
  m.rod("black", [t.X(out(0.16)), 0.58, 0], [t.X(out(0.2)), 0.42, -e * 0.14], 0.016, 3);
}

function front(t: Steam): void {
  const m = t.m;
  m.scope("buffer beam", () => {
    // 3.0 m wide, deeper between the buffers, its ends boxed back with a slot in each
    const outline: Pt[][] = [[[-0.62, 1.23], [0.62, 1.23], [0.58, 0.79], [-0.58, 0.79]], [[0.62, 1.23], [HALF, 1.23], [HALF, 0.95], [0.72, 0.93], [0.58, 0.79]], [[-0.62, 1.23], [-HALF, 1.23], [-HALF, 0.95], [-0.72, 0.93], [-0.58, 0.79]]];
    for (const o of outline) m.slab("beam", o.map(([z, y]): Vec3 => [t.X(BEAM), y, z]), [-0.05, 0, 0]);
    for (const s of [-1, 1]) {
      t.sideBox("beam", s, BEAM + 0.05, 1.0, 0.95, 1.23, HALF - 0.05, HALF);
      sheet(t, "inside", onSide(t, s, HALF + 0.003), rounded(0.8, 0.88, 1.0, 1.18, 0.03), [0, 0, s]);
    }
  });
  m.scope("beam lettering", () => {
    const X = BEAM - 0.004;
    endText(t, "white", 1, "141 R", X, 0.475, 1.035, 0.14, 0.062, 0.012, 0.02);
    endText(t, "white", 1, "1199", X, -0.5, 1.035, 0.14, 0.07, 0.014, 0.022);
    line(t, "white", ([u, v]) => [t.X(X), v, u], [1, 0, 0], [[1.33, 1.01], [1.21, 1.01], [1.21, 1.18], [1.33, 1.18]], 0.012, { closed: true });
    endText(t, "white", 1, "3", X, 1.27, 1.04, 0.11, 0.075, 0.01, 0.02);
    emblem(t, 1, BEAM - 0.003, -1.27, 1.09, 0.075, "white", "beam", "white");
  });
  m.scope("buffers", () => { for (const z of [-0.875, 0.875]) buffer(t, 1, BEAM, 0, z, "white"); });
  m.scope("coupling", () => {
    coupling(t, 1, BEAM);
    // the white-necked brake hose and the black one, their red cocks; the lagged heating hose below
    for (const [z, mt] of [[0.19, "white"], [-0.24, "black"]] as const) {
      pipe(t, mt, [[BEAM + 0.05, 1.22, z], [BEAM - 0.03, 1.35, z], [BEAM - 0.12, 1.26, z - 0.01]], 0.03, 5);
      pipe(t, "black", [[BEAM - 0.12, 1.27, z - 0.01], [BEAM - 0.17, 0.95, z - 0.02], [BEAM - 0.11, 0.5, z - 0.02]], 0.035, 5);
      m.rod("beam", [t.X(BEAM - 0.035), 1.2, z + 0.06], [t.X(BEAM - 0.035), 0.72, z + 0.06], 0.03, 5);
    }
    pipe(t, "lagging", [[BEAM + 0.05, 0.84, 0.38], [BEAM - 0.1, 0.7, 0.38], [BEAM - 0.11, 0.38, 0.4], [BEAM - 0.08, 0.34, 0.74]], 0.055, 6);
  });
  m.scope("front deck", () => {
    t.box("tread", BEAM + 0.05, 2.75, DECK - 0.04, DECK, -1.44, 1.44);
    t.box("tread", BEAM + 0.15, 2.0, DECK - 0.01, DECK + 0.05, -0.55, 0.02);
    t.box("frame", BEAM + 0.05, 2.7, 0.66, DECK - 0.04, -0.6, 0.6);
    for (const s of [-1, 1]) {
      // the bracket behind the beam's end, the red lamp irons and the shunter's posts
      m.slab("black", ([[1.0, 1.22], [1.65, 1.22], [1.0, 0.98]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, s * 1.44]), [0, 0, -s * 0.05]);
      turned(t, "beam", BEAM + 0.09, s * 0.57, [[0.04, DECK], [0.022, DECK + 0.14]], 4);
      turned(t, "black", BEAM + 0.18, s * 1.38, [[0.028, DECK], [0.02, DECK + 0.52]], 5);
      // the shunter's step under the deflector's foot: two stiles, chequered treads
      for (const x of [1.16, 1.62]) t.sideBox("black", s, x - 0.02, x + 0.02, 0.42, DECK - 0.04, 1.34, 1.43);
      for (const y of [0.45, 0.78]) t.sideBox("tread", s, 1.16, 1.62, y, y + 0.03, 1.2, 1.43);
    }
    // the hand grip under the left buffer
    pipe(t, "black", [[BEAM, 0.95, -0.72], [BEAM - 0.25, 0.66, -0.74], [BEAM - 0.25, 0.66, -1.08], [BEAM, 0.95, -1.1]], 0.02, 4);
  });
  m.scope("air pump", () => {
    // the tall drum with its domed top on the right, 0.46 m across, and the riveted box beside it
    turned(t, "black", 1.1, 0.9, [[0.23, DECK], [0.23, 2.24], [0.205, 2.36], [0.12, 2.46]], 14);
    t.box("black", 1.0, 1.55, DECK, 2.1, 0.12, 0.64);
    turned(t, "bolt", 0.9, 0.42, [[0.05, 1.54], [0.095, 1.56], [0.095, 1.76], [0.04, 1.82]], 8);
    pipe(t, "black", [[0.98, 1.44, 0.72], [0.86, 1.44, 0.64], [0.87, 1.48, 0.42]], 0.035, 5);
    t.box("black", 1.35, 1.75, 1.75, 2.28, 0.72, 1.12);
    for (const z of [0.8, 1.04]) turned(t, "black", 1.55, z, [[0.07, 2.28], [0.05, 2.38]], 6);
    pipe(t, "black", [[1.1, 2.12, 0.68], [1.02, 2.12, 0.55], [1.5, 2.13, 0.4], [1.9, 2.0, 0.35]], 0.04, 5);
    pipe(t, "black", [[0.75, 1.3, 0.72], [0.8, 1.31, 0.3], [0.78, 1.31, -0.95]], 0.016, 4);
  });
  m.scope("lamps", () => {
    for (const z of [-1.09, 1.09]) {
      t.box("black", 0.72, 0.86, DECK, 1.36, z - 0.05, z + 0.05);
      lying(t, "black", z, 1.47, [[0.145, 0.66], [0.125, 0.78], [0.07, 0.86]], 10);
      const X = t.X(0.62);
      lying(t, "chrome", z, 1.47, [[0.155, 0.62], [0.155, 0.68]], 14);
      sheet(t, "lampHead", ([u, v]) => [X + 0.003, v, u], ngon(12, 0.128, 0, z, 1.47) as Pt[], [1, 0, 0]);
    }
  });
}

// --- the running board and what hangs at it ---

function board(t: Steam): void {
  const m = t.m;
  m.scope("running board", () => {
    for (const s of [-1, 1]) {
      const [a, b] = s > 0 ? [0.82, HALF - 0.053] : [-(HALF - 0.053), -0.82];
      const deck: Ring = [[t.X(3.5), 2.44], [t.X(CAB0), boardAt(CAB0) - 0.04], [t.X(CAB0), boardAt(CAB0)], [t.X(3.5), 2.48]];
      m.sweep("tread", "z", deck, a, deck, b);
      t.box("tread", 2.96, 3.5, 2.44, 2.48, a, b);
      // the edge angle, black over red
      const strips: Pt[][] = [[[2.25, 2.46], [3.5, 2.48], [3.5, 2.405], [2.21, 2.39]], [[3.5, 2.48], [CAB0, boardAt(CAB0)], [CAB0, boardAt(CAB0) - 0.075], [3.5, 2.405]]];
      for (const o of strips) m.slab("black", o.map(onSide(t, s, HALF - 0.03)), [0, 0, -s * 0.02]);
      line(t, "lining", onSide(t, s, HALF - 0.026), [0, 0, s], [[4.42, 2.452], [CAB0, boardAt(CAB0) - 0.022]], 0.034);
      // hangers from the board to the frames
      for (const x of [5.6, 10.75]) t.sideBox("black", s, x - 0.03, x + 0.03, boardAt(x) - 0.14, boardAt(x) - 0.03, 0.7, HALF - 0.06);
    }
  });
  m.scope("board pipes", () => {
    // the black conduit under the right edge; on the left four pipes one under the other (1108, the works photograph)
    pipe(t, "black", [[1.98, 2.32, 1.42], [2.5, 2.36, 1.42], [10.6, 2.33, 1.42], [11.0, 1.95, 1.3]], 0.03, 4);
    for (let k = 0; k < 4; k++) pipe(t, "black", [[2.95 + k * 0.03, 2.0, -1.4], [3.1, 2.36 - k * 0.075, -1.42], [12.6 - k * 0.05, 2.31 - k * 0.075, -1.42]], 0.02, 4);
  });
  m.scope("reservoirs", () => {
    // the long green air reservoir under the right board; a short one and the feed pump on the left
    lying(t, "paint", 1.12, 2.04, [[0.14, 7.46], [0.25, 7.6], [0.25, 10.42], [0.14, 10.56]], 12);
    for (const x of [8.05, 9.7]) t.cylX("black", x - 0.02, x + 0.02, 1.12, 2.04, 0.26, 12, false);
    lying(t, "paint", -1.12, 1.96, [[0.1, 8.92], [0.18, 9.0], [0.18, 9.48], [0.1, 9.56]], 10);
    t.box("black", 8.1, 8.8, 1.82, 2.12, -1.32, -0.95);
    for (const x of [8.2, 8.7]) t.cylX("bolt", x - 0.03, x + 0.03, -1.14, 1.97, 0.2, 8);
  });
  m.scope("lubricators and valves", () => {
    for (const s of [-1, 1]) {
      // the drum and its box ahead of the first driver
      lying(t, "black", s * 1.2, 2.08, [[0.17, 4.74], [0.17, 4.98], [0.1, 5.05]], 10);
      t.sideBox("black", s, 4.22, 4.68, 1.94, 2.3, 1.02, 1.36);
      t.sideBox("bolt", s, 4.3, 4.6, 2.02, 2.24, 1.36, 1.385);
      // the brake valves' cluster over the second and third drivers
      t.sideBox("black", s, 6.75, 7.4, 1.98, 2.3, 1.0, 1.34);
      for (const x of [6.82, 7.02, 7.22]) t.sideBox("bolt", s, x - 0.06, x + 0.06, 1.72, 1.99, 1.18, 1.3);
      pipe(t, "black", [[7.4, 2.1, s * 1.2], [7.6, 1.7, s * 1.1], [7.6, 1.45, s * 0.8]], 0.03, 4);
    }
  });
}

// --- the boiler ---

function boiler(t: Steam): void {
  const m = t.m;
  m.scope("boiler", () => {
    hoop(t, "paint", SMOKE_END, circle(0.96), 6.1, circle(1.0));
    hoop(t, "paint", 6.1, circle(1.0), FIREBOX, circle(1.0));
    hoop(t, "paint", FIREBOX, circle(1.0), 11.3, fireboxRing(0));
    hoop(t, "paint", 11.3, fireboxRing(0), CAB0, fireboxRing(0));
    // the cladding's front edge on the smokebox
    const [a, b] = [circle(0.96), circle(0.9)];
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const P = (r: Ring, k: number): Vec3 => [t.X(SMOKE_END), r[k]![1], r[k]![0]];
      m.facets("paint", [P(a, i), P(a, j), P(b, j), P(a, i), P(b, j), P(b, i)], [1, 0, 0]);
    }
  });
  m.scope("boiler bands", () => {
    // the clothing's joints, upper three quarters only: below the board nobody sees them
    for (const x of [6.1, 7.7, 9.2]) {
      const r = circle(barrelR(x) + 0.008);
      for (let k = N - 14; k < N + 2; k++) {
        const [p, q] = [r[k % N]!, r[(k + 1) % N]!];
        m.facets("rivet", [[t.X(x), p[1], p[0]], [t.X(x), q[1], q[0]], [t.X(x + 0.035), q[1], q[0]], [t.X(x), p[1], p[0]], [t.X(x + 0.035), q[1], q[0]], [t.X(x + 0.035), p[1], p[0]]], [0, p[1] + q[1] - 2 * AXIS, p[0] + q[0]]);
      }
    }
    for (const x of [FIREBOX + 0.7, 12.1]) {
      const r = fireboxRing(0.008);
      for (let k = N - 14; k < N + 2; k++) {
        const [p, q] = [r[k % N]!, r[(k + 1) % N]!];
        m.facets("rivet", [[t.X(x), p[1], p[0]], [t.X(x), q[1], q[0]], [t.X(x + 0.03), q[1], q[0]], [t.X(x), p[1], p[0]], [t.X(x + 0.03), q[1], q[0]], [t.X(x + 0.03), p[1], p[0]]], [0, p[1] + q[1] - 2 * AXIS, p[0] + q[0]]);
      }
    }
  });
  m.scope("washout plugs", () => {
    // five dark openings along each shoulder
    for (const s of [-1, 1]) for (const x of [9.55, 10.35, 11.05, 11.65, 12.3]) {
      const a = 0.62;
      const at = (r: number, u: number, v: number): Vec3 => [t.X(x) + u, AXIS + r * Math.sin(a) + v * Math.cos(a), s * (r * Math.cos(a) - v * Math.sin(a))];
      sheet(t, "inside", ([u, v]) => at(1.012, u, v), ngon(9, 0.085, 0, 0, 0) as Pt[], [0, Math.sin(a), s * Math.cos(a)]);
    }
  });
  m.scope("firebox", () => {
    // the aluminium-painted sheets below the board, studded, their edges raised
    const low: Pt[][] = [[[10.88, 2.38], [11.02, 1.38], [12.15, 1.46], [CAB0 - 0.02, 1.52], [CAB0 - 0.02, 2.36]], [[CAB0 - 0.03, 1.52], [13.7, 1.58], [13.7, 1.9], [CAB0 - 0.03, 1.9]]];
    low.forEach((o, i) => m.slab(i ? "fitting" : "alu", o.map(onSide(t, 1, i ? 1.05 : 1.06)), [0, 0, i ? -2.1 : -2.12]));
    for (const s of [-1, 1]) {
      for (let k = 0; k < 10; k++) stud(t, "aluRivet", s, 11.12 + k * 0.18, 1.43 + k * 0.0125, 1.06, 0.022);
      for (let j = 0; j < 5; j++) stud(t, "aluRivet", s, 11.04 - j * 0.025, 1.56 + j * 0.17, 1.06, 0.022);
      t.sideBox("frame", s, 10.95, 13.8, 1.26, 1.37, 0.7, 1.0);
    }
  });
  m.scope("domes", () => {
    // the sand dome ahead, a little longer, and the steam dome: upright sides under a flat rounded crown
    const rows = (r: number, top: number): Pt[] => [[r + 0.09, 3.76], [r, 4.0], [r - 0.005, top - 0.14], [r - 0.07, top - 0.045], [r - 0.22, top]];
    turned(t, "paint", 6.4, 0, rows(0.47, 4.34), 15, 0.12);
    turned(t, "paint", 8.35, 0, rows(0.44, 4.3), 15, 0.06);
  });
  m.scope("safety valves", () => {
    for (const z of [-0.16, 0.16]) turned(t, "chrome", 9.35, z, [[0.085, 3.88], [0.085, 4.12], [0.045, 4.18]], 8);
    turned(t, "bolt", 8.92, 0.28, [[0.05, 3.86], [0.05, 4.2], [0.075, 4.21], [0.075, 4.3]], 6);
  });
  m.scope("turbo generator", () => {
    // the generator across the firebox top ahead of the cab
    t.box("black", 11.2, 11.85, 3.86, 3.98, -0.16, 0.2);
    lying(t, "fitting", 0.02, 4.09, [[0.14, 11.16], [0.14, 11.38], [0.085, 11.4], [0.085, 11.54], [0.15, 11.56], [0.13, 11.74]], 8);
    pipe(t, "black", [[11.75, 4.05, 0.1], [12.0, 4.14, 0.25], [CAB0 + 0.02, 3.98, 0.42]], 0.03, 4);
  });
  m.scope("turret", () => {
    t.box("black", 12.35, CAB0, 3.8, 4.02, -0.3, 0.3);
    for (const s of [-1, 1]) for (const k of [0, 1]) pipe(t, "lagging", [[12.45 + k * 0.17, 3.7, s * 0.72], [12.5 + k * 0.17, 3.3, s * 1.0], [12.5 + k * 0.17, 2.95, s * 1.08], [12.5 + k * 0.17, 2.4, s * 1.17]], 0.045, 5);
  });
}

function pipes(t: Steam): void {
  const m = t.m;
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      pipe(t, "pipe", [[4.45, 3.74, s * 0.94], [12.5, 3.64, s * 0.94]], 0.018, 4);
      for (const x of [5.1, 6.75, 8.6, 10.2, 11.5]) m.rod("black", [t.X(x), 3.6, s * 0.72], [t.X(x), 3.7, s * 0.94], 0.026, 4, false);
    }
  });
  m.scope("boiler pipes", () => {
    for (const s of [-1, 1]) {
      // the delivery pipe on the board, up to the sand dome's front; the clip rings on it
      pipe(t, "pipe", [[10.95, 2.35, s * 1.24], [10.6, 2.62, s * 1.14], [5.75, 2.65, s * 1.08], [5.36, 2.86, s * 1.06], [5.32, 3.2, s * 1.02], [5.5, 3.6, s * 0.78], [5.9, 3.86, s * 0.44]], 0.045, 5);
      for (const x of [6.4, 8.3, 10.2]) t.sideBox("bolt", s, x - 0.025, x + 0.025, 2.58, 2.7, 1.04, 1.16);
      // the sand pipes raking back from the dome, a third dropping forward
      pipe(t, "pipe", [[6.8, 3.95, s * 0.36], [6.95, 3.62, s * 0.76], [7.55, 3.12, s * 1.02], [8.4, 2.5, s * 1.04]], 0.03, 4);
      pipe(t, "pipe", [[6.6, 3.95, s * 0.36], [6.65, 3.62, s * 0.76], [6.95, 3.12, s * 1.02], [7.5, 2.5, s * 1.04]], 0.03, 4);
      pipe(t, "pipe", [[6.3, 3.95, s * 0.36], [6.25, 3.62, s * 0.76], [6.2, 3.12, s * 1.02], [6.45, 2.5, s * 1.04]], 0.024, 4);
      // the check valve
      t.sideBox("pipe", s, 5.2, 5.5, 2.62, 2.86, 0.94, 1.14);
    }
  });
  m.scope("pipes under the cab", () => {
    // right: the lagged pipe down the firebox to the injector, the bright green one below it, the level one to the reservoir
    pipe(t, "lagging", [[12.58, 2.42, 1.18], [12.55, 1.75, 1.2], [12.7, 1.6, 1.22], [13.3, 1.52, 1.25], [13.8, 1.4, 1.27], [14.2, 1.1, 1.28]], 0.055, 5);
    pipe(t, "paint", [[10.98, 2.36, 1.24], [10.99, 2.0, 1.22], [11.25, 1.76, 1.2], [11.65, 1.68, 1.2], [11.95, 1.42, 1.2], [12.4, 1.34, 1.22], [13.6, 1.28, 1.25], [13.85, 1.0, 1.25]], 0.038, 5);
    pipe(t, "lagging", [[CAB0 - 0.02, 1.98, 1.24], [10.55, 2.0, 1.14]], 0.045, 5);
    // the bronze injector
    turned(t, "bronze", 14.24, 1.24, [[0.12, 0.48], [0.13, 0.68], [0.09, 0.7], [0.09, 0.93], [0.14, 0.95], [0.1, 1.13]], 8);
    m.rod("bronze", [t.X(14.0), 1.02, 1.24], [t.X(14.5), 1.02, 1.24], 0.07, 6);
    m.rod("bronze", [t.X(13.98), 0.6, 1.24], [t.X(14.44), 0.6, 1.24], 0.06, 6);
    pipe(t, "black", [[14.42, 1.02, 1.24], [14.5, 0.8, 1.2], [14.5, 0.46, 0.95]], 0.05, 5);
    // left: the lagged exhaust pipe and the turbopump
    pipe(t, "lagging", [[12.58, 2.42, -1.18], [12.5, 1.5, -1.2], [12.7, 1.3, -1.2], [13.6, 1.3, -1.2]], 0.05, 5);
    lying(t, "black", -1.2, 1.1, [[0.17, 13.57], [0.19, 13.95], [0.12, 14.0], [0.12, 14.27], [0.17, 14.3], [0.15, 14.46]], 10);
    pipe(t, "black", [[13.78, 1.25, -1.2], [13.7, 1.8, -1.1]], 0.05, 5);
  });
}

// --- the cab ---

/** The cab's side from its foot at 1.76 m to the eave at 3.35 m, and the roof's arch to 4.2 m, (z, y). */
const SIDE: Pt[] = [[1.475, 1.76], [1.475, 2.5], [1.43, 3.36]];
const ROOF: Pt[] = [[1.45, 3.35], [1.32, 3.6], [1.1, 3.83], [0.8, 4.02], [0.42, 4.15], [0, 4.2]];
const sideAt = (y: number): number => 1.475 - (Math.max(0, y - 2.5) / 0.86) * 0.045;
const WIN = { x0: 13.55, x1: 14.5, y0: 2.6, y1: 3.28, post: 13.8 };

function cab(t: Steam): void {
  const m = t.m;
  /** A flat piece of the leaning side sheet over x0..x1, y0..y1. */
  const piece = (mt: string, s: number, x0: number, x1: number, y0: number, y1: number, proud: number, depth: number) =>
    m.slab(mt, ([[x0, y0], [x1, y0], [x1, y1], [x0, y1]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, s * (sideAt(y) + proud)]), [0, 0, -s * depth]);
  m.scope("cab", () => {
    m.scope("sheets", () => {
      for (const s of [-1, 1]) {
        piece("paint", s, CAB0, CAB1, SIDE[0]![1], 2.5, 0, 0.03);
        piece("paint", s, CAB0, CAB1, 2.5, WIN.y0, 0, 0.03);
        piece("paint", s, CAB0, WIN.x0, WIN.y0, WIN.y1, 0, 0.03);
        piece("paint", s, WIN.x1, CAB1, WIN.y0, WIN.y1, 0, 0.03);
        piece("paint", s, CAB0, CAB1, WIN.y1, 3.36, 0, 0.03);
      }
      // the front sheet behind the boiler, black below the board, and the dark backhead behind it
      const arch: Pt[] = [...ROOF.slice(1), ...ROOF.slice(1, -1).reverse().map(([z, y]): Pt => [-z, y])];
      const wall = (x: number, low: number, mt: string, k: number, d: number) => m.slab(mt, ([[1.44, low], [1.44, 2.5], [1.4, 3.35], ...arch.map(([z, y]): Pt => [z, y - 0.02]), [-1.4, 3.35], [-1.44, 2.5], [-1.44, low]] as Pt[]).map(([z, y]): Vec3 => [t.X(x), y, z * k]), [-d, 0, 0]);
      wall(CAB0 + 0.01, 1.77, "paint", 1, 0.04);
      wall(CAB0 + 0.06, 1.9, "inside", 0.985, 0.4);
      t.box("inside", CAB0 + 0.02, CAB1 - 0.02, 1.8, 1.86, -1.43, 1.43);
      // gauges and hand wheels seen through the open window
      for (const [z, y] of [[1.1, 3.0], [0.7, 3.1], [-1.0, 3.0], [-0.6, 3.15]] as Pt[]) sheet(t, "white", ([u, v]) => [t.X(13.365), v, u], ngon(6, 0.07, 0, z, y) as Pt[], [-1, 0, 0]);
      for (const [z, y] of [[1.0, 2.75], [-0.9, 2.7]] as Pt[]) sheet(t, "plate", ([u, v]) => [t.X(13.365), v, u], ngon(6, 0.06, 0, z, y) as Pt[], [-1, 0, 0]);
    });
    m.scope("roof", () => {
      const half = ROOF.slice(1);
      const pts: Pt[] = [ROOF[0]!, ...half, ...ROOF.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y])];
      for (let i = 0; i + 1 < pts.length; i++) {
        const [a, b] = [pts[i]!, pts[i + 1]!];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n: Pt = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
        const [x0, x1] = [CAB0 - 0.06, CAB1 + 0.03];
        m.facets("roof", [[t.X(x0), a[1], a[0]], [t.X(x1), a[1], a[0]], [t.X(x1), b[1], b[0]], [t.X(x0), a[1], a[0]], [t.X(x1), b[1], b[0]], [t.X(x0), b[1], b[0]]], [0, n[1], n[0]]);
        const u = (p: Pt): Pt => [p[0] * 0.98, p[1] - 0.03];
        const [c, d] = [u(a), u(b)];
        m.facets("inside", [[t.X(x0), c[1], c[0]], [t.X(x1), c[1], c[0]], [t.X(x1), d[1], d[0]], [t.X(x0), c[1], c[0]], [t.X(x1), d[1], d[0]], [t.X(x0), d[1], d[0]]], [0, -n[1], -n[0]]);
        for (const [x, e] of [[x0, 1], [x1, -1]] as const) m.facets("roof", [[t.X(x), a[1], a[0]], [t.X(x), b[1], b[0]], [t.X(x), d[1], d[0]], [t.X(x), a[1], a[0]], [t.X(x), d[1], d[0]], [t.X(x), c[1], c[0]]], [e, 0, 0]);
      }
      for (const s of [-1, 1]) {
        // the eave's underside, the gutter over the window
        m.facets("roof", ([[CAB0 - 0.06, 1.45], [CAB1 + 0.03, 1.45], [CAB1 + 0.03, 1.4], [CAB0 - 0.06, 1.45], [CAB1 + 0.03, 1.4], [CAB0 - 0.06, 1.4]] as Pt[]).map(([x, z]): Vec3 => [t.X(x), 3.345, s * z]), [0, -1, 0]);
        t.sideBox("paint", s, 13.3, CAB1, 3.31, 3.335, 1.43, 1.475);
      }
      // the sliding ventilator
      t.box("roof", 13.2, 14.2, 4.14, 4.245, -0.36, 0.36);
    });
    m.scope("windows", () => {
      for (const s of [-1, 1]) {
        // the narrow fixed pane ahead, the sliding one behind it in a green frame
        piece("glass", s, WIN.x0 + 0.02, WIN.post - 0.01, WIN.y0, WIN.y1, -0.012, 0.01);
        piece("glass", s, WIN.post, WIN.x1, WIN.y0, WIN.y1, -0.018, 0.006);
        for (const x of [WIN.x0, WIN.post - 0.03]) piece("rivet", s, x, x + 0.045, WIN.y0, WIN.y1, 0.004, 0.03);
        // the narrow front window beside the firebox
        const X = t.X(CAB0) + 0.006;
        m.slab("glass", ([[1.14, 2.75], [1.36, 2.75], [1.36, 3.35], [1.14, 3.35]] as Pt[]).map(([z, y]): Vec3 => [X, y, s * z]), [-0.012, 0, 0]);
        line(t, "gilt", ([u, v]) => [X + 0.004, v, s * u], [1, 0, 0], [[1.14, 2.75], [1.36, 2.75], [1.36, 3.35], [1.14, 3.35]], 0.03, { closed: true });
      }
    });
    m.scope("lining and plate", () => {
      for (const s of [-1, 1]) {
        const at: Place = ([x, y]) => [t.X(x), y, s * (sideAt(y) + 0.004)];
        line(t, "lining", at, [0, 0, s], [[13.36, 3.3], [CAB0 + 0.07, 3.3], [CAB0 + 0.07, 2.5]], 0.022);
        line(t, "lining", at, [0, 0, s], [[CAB0 + 0.07, 2.5], [CAB0 + 0.07, 1.83], [CAB1 - 0.06, 1.83], [CAB1 - 0.06, 2.5]], 0.022);
        line(t, "lining", at, [0, 0, s], [[CAB1 - 0.06, 2.5], [CAB1 - 0.06, 3.3]], 0.022);
        numberPlate(t, s, 13.78, 1.97, "141 R 1199", 1.475);
        sideText(t, "white", s, "105t", s > 0 ? 14.33 : 13.2, 1.96, 0.09, 0.05, 0.012, 1.479, 0.014);
        const disc = ngon(10, 0.045, 0, 13.06, 1.93) as Pt[];
        sheet(t, "yellow", onSide(t, s, 1.479), disc, [0, 0, s]);
        // the rivet rows along the foot, the waist and the ends
        for (let k = 0; k < 9; k++) {
          stud(t, "rivet", s, CAB0 + 0.06 + k * 0.196, 1.79, 1.475);
          stud(t, "rivet", s, CAB0 + 0.06 + k * 0.196, 2.49, 1.475);
        }
      }
    });
    m.scope("cab rails", () => {
      for (const s of [-1, 1]) pipe(t, "paint", [[CAB1 + 0.005, 3.2, s * 1.45], [CAB1 + 0.02, 3.1, s * 1.5], [CAB1 + 0.02, 1.4, s * 1.5], [CAB1 - 0.12, 1.4, s * 1.42], [CAB1 - 0.12, 1.76, s * 1.4]], 0.02, 4);
    });
  });
  m.scope("rear end", () => {
    // the cast frame's end with the drawbar and the two short buffers against the tender
    t.box("frame", 13.9, 14.32, 0.8, 1.32, -0.85, 0.85);
    t.box("steel", 14.3, 14.64, 1.01, 1.11, -0.08, 0.08);
    for (const z of [-0.6, 0.6]) t.cylX("black", 14.3, 14.62, z, 1.06, 0.11, 8);
  });
}

/** The cast plate: gilt frame and figures on red, "S.N.C.F." over the number, the depot's tab above. */
export function numberPlate(t: Steam, s: number, x: number, y: number, number: string, z: number): void {
  const [w, h] = [0.56, 0.3];
  t.m.scope("number plate", () => {
    panel(t, "plate", s, rounded(x - w / 2, x + w / 2, y, y + h, 0.035, 1), z + 0.02, 0.03);
    panel(t, "plate", s, [[x - 0.14, y + h], [x + 0.14, y + h], [x + 0.12, y + h + 0.075], [x - 0.12, y + h + 0.075]], z + 0.018, 0.028);
    sheet(t, "white", onSide(t, s, z + 0.021), rounded(x - 0.08, x + 0.08, y + h + 0.008, y + h + 0.055, 0.01, 1), [0, 0, s]);
    line(t, "gilt", onSide(t, s, z + 0.023), [0, 0, s], rounded(x - w / 2 + 0.03, x + w / 2 - 0.03, y + 0.03, y + h - 0.03, 0.02, 1), 0.012, { closed: true });
    sideText(t, "gilt", s, "SNCF", x, y + 0.185, 0.06, 0.038, 0.012, z + 0.024, 0.012);
    sideText(t, "gilt", s, number, x, y + 0.055, 0.105, 0.043, 0.007, z + 0.024, 0.015);
  });
}

/** Everything of the engine that rides its body. */
export function engineBody(t: Steam): void {
  smokeboxFront(t);
  chimney(t);
  deflectors(t);
  front(t);
  board(t);
  boiler(t);
  pipes(t);
  cab(t);
}
