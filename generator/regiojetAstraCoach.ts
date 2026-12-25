// RegioJet's Astra coach: the 26.4 m air-conditioned open second class coach (Bmpz 61 81
// 20-90) that Astra Vagoane Calatori of Arad built for RegioJet from 2014 (2+2 seats, 80 of
// them, a screen at every seat). Not to be mixed with RegioJet's second-hand coaches in the
// same yellow (uicZCoach.ts): this one has flush panes without frames, three grooves along the
// eave, a blank wall behind every door and bogies with radius arms and air springs.
//
// Measured on the Commons photographs of A-RJ 61 81 20-90 013-8 (assets/regiojet-astra-coach/):
// the cameras of the three-quarter view (...-01), the head-on end (...-02) and the bogie
// close-up (...-04) were solved together over the stencilled 19.00 m bogie centres and 2.56 m
// wheelbase, to within about a pixel; every position below is read through them. m:
//   end wall 0.13 behind the buffers, its flat part to 1.16 off the centre, corners 0.29 deep
//   roof: upright to 3.23, half width 1.35 at 3.40, 1.22 at 3.64, 1.02 at 3.84, 0.72 at 4.03
//   paint: yellow from 0.965, window band 1.995 - 3.10, yellow eave to 3.60, dark roof
//   light grey roof panel 0.48 - 1.52 from each end; roof and eave grooved from there on
//   door 0.456 - 1.527, 0.67 - 3.18, its pane 0.66 - 1.31, 2.03 - 2.93
//   windows 2.07 - 3.06: a narrow one 3.53 - 4.35, nine of 1.385 at a 1.917 pitch, a narrow one
//   gangway: tubes 0.24 wide 0.73 off the centre, roller to 3.42, end door 0.25 behind the wall
//   end door panes 0.33 by 1.10, half round at both ends; bridge plate 1.25 - 1.73
//   buffer plates 0.545 - 1.22 off the centre, 0.86 - 1.225 high, the inner edge slanted
//   lamps 0.21 across at 1.98, 0.95 off the centre
// Both long sides read alike from outside: the coach is the same turned by 180 degrees (the
// first coach's photographs at Faurei show the other corner: the blank wall, the display and
// the brake panel stand where the reader sees them on the photographed side). So one side and
// one end are drawn, twice. See docs/models/regiojet-astra-coach.md.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import { block, side as zs } from "./vehicleParts.ts";
import type { Vec3 } from "./meshCore.ts";
import type { GameProperties, ProceduralDesign } from "./design.ts";
import type { PxBox } from "./csdCoaches.ts";
import { COACH_CATALOG } from "./csdCoaches.ts";
import { Coach, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import type { LiveryCoachSpec, LiverySide } from "./liveryCoach.ts";
import { coachWindow } from "./coachCabin.ts";
import { liveryCoachLod } from "./lodTrams.ts";
import { letters } from "./letters.ts";

/** Length over buffers (stencilled 26.40 m), m. */
export const RJ_ASTRA_LENGTH = 26.4;
/** The photographed coach's running number (photo ...-06.jpg: A-RJ 61 81 20-90 013-8 Bmpz). */
export const RJ_ASTRA_NUMBER = "61 81 20-90 013-8";
/** The paint heights, m. */
export const RJ_ASTRA_BANDS = { foot: 0.965, band: 1.995, bandTop: 3.1, eave: 3.6 } as const;
/** The Astra bogie's wheelbase (stencilled 2.56 m) and wheel radius (920 mm wheels), m. */
export const RJ_ASTRA_BOGIE = { wb: 2.56, r: 0.46 } as const;
/** The bogie centres (19.00 m apart), source x. */
export const RJ_ASTRA_BOGIES: readonly [number, number] = [3.7, 22.7];

const L = RJ_ASTRA_LENGTH;
const MID = L / 2;
const HALF = 1.411;
const { foot: FOOT, band: BAND, bandTop: BAND_TOP, eave: EAVE } = RJ_ASTRA_BANDS;
/** The end wall behind the buffer faces, and where its rounded corners reach the full section. */
const WALL = 0.13;
const FULL = 0.42;
/** The train line's socket opens the corner from the wall to here. */
const SOCKET = 0.27;
/** The end wall's foot and the half width of its flat part. */
const WALL_FOOT = 1.19;
const FLAT = 1.161;

/** The right half of the roof from the upright side to the crown: [z, y]. */
const ARCH: readonly Pt[] = [[1.411, 3.23], [1.387, 3.31], [1.35, 3.4], [1.295, 3.51], [1.241, 3.6], [1.135, 3.72], [1.016, 3.84], [0.885, 3.94], [0.72, 4.03], [0.53, 4.096], [0.27, 4.14], [0, 4.153]];
/** The body's outline over its foot `y0`, right side up, over the roof, left side down. */
const outline = (y0: number): Pt[] => [[HALF, y0], ...ARCH, ...ARCH.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y]), [-HALF, y0]];

/** A side window's span from the reader's left end, m. */
export interface AstraWindow {
  d0: number;
  d1: number;
}
/** The windows of either side: narrow, nine wide ones about the middle, narrow. */
export const RJ_ASTRA_WINDOWS: readonly AstraWindow[] = [
  { d0: 3.53, d1: 4.35 },
  ...Array.from({ length: 9 }, (_, k): AstraWindow => ({ d0: MID + (k - 4) * 1.917 - 0.6925, d1: MID + (k - 4) * 1.917 + 0.6925 })),
  { d0: L - 4.35, d1: L - 3.53 },
];
const WINDOW_Y: Pt = [2.07, 3.06];
/** The entrance doors: the box from the nearer end, and the pane in the leaf. */
export const RJ_ASTRA_DOOR = { x0: 0.456, x1: 1.527, y0: 0.67, y1: 3.18 } as const;
const DOOR_PANE = { x0: 0.66, x1: 1.31, y0: 2.03, y1: 2.93 } as const;
/** The wordmark: its left edge from the reader's left end, cap height and baseline (photo ...-09.jpg). */
export const RJ_ASTRA_WORDMARK = { d: 18.0, h: 0.22, y: 1.585 } as const;

const PALETTE: Record<string, MaterialSpec> = {
  // the yellow of the RegioJet UIC-Z coaches (uicZCoach.ts), between the 162's and the Vectron's
  rjYellow: { color: "#f0b21c", roughness: 0.5 },
  rjGroove: { color: "#a86f10", roughness: 0.7 },
  grey: { color: "#4a525a", roughness: 0.5 },
  doorGrey: { color: "#8b919b", metallic: 0.1, roughness: 0.5 },
  roof: { color: "#4f5762", roughness: 0.65 },
  roofGroove: { color: "#2e343c", roughness: 0.8 },
  roofLight: { color: "#b6babf", metallic: 0.1, roughness: 0.5 },
  skirt: { color: "#454a50", roughness: 0.7 },
  dark: { color: "#212326", roughness: 0.85 },
  bellows: { color: "#35302d", roughness: 0.8 },
  frame: { color: "#1b1d20", roughness: 0.6 },
  marking: { color: "#8b8790", roughness: 0.5 },
  white: { color: "#d3d7dc", roughness: 0.5 },
  rjRed: { color: "#d2202a", roughness: 0.5 },
  rjNavy: { color: "#243a8c", roughness: 0.5 },
  galvanised: { color: "#b9bfc5", metallic: 0.3, roughness: 0.45 },
  bracket: { color: "#6b7580", metallic: 0.1, roughness: 0.55 },
  bufferPlate: { color: "#6f6a60", metallic: 0.2, roughness: 0.6 },
  grease: { color: "#3c3936", roughness: 0.35 },
  coupler: { color: "#5a5b5e", metallic: 0.4, roughness: 0.5 },
  hose: { color: "#b5402a", roughness: 0.7 },
  buttonGreen: { color: "#2fa35a", roughness: 0.4 },
  cock: { color: "#c4282d", roughness: 0.5 },
  cockYellow: { color: "#d9992b", roughness: 0.5 },
  // the clear lens of a lamp that shines red (docs/models/lamps.md)
  tailLens: { color: "#d6d3c4", roughness: 0.25, lamp: { role: "tail" } },
};

/** Factory x of the distance `d` from the reader's left end (the right side; the left is drawn turned). */
const X = (d: number): number => d - MID;

type Tri = readonly [Vec3, Vec3, Vec3];

/** `tris` cut along the plane where coordinate `axis` is `h`. */
function split(tris: readonly Tri[], axis: number, h: number): Tri[] {
  const out: Tri[] = [];
  for (const t of tris) {
    for (const sign of [1, -1]) {
      const ring: Vec3[] = [];
      for (let i = 0; i < 3; i++) {
        const a = t[i]!;
        const b = t[(i + 1) % 3]!;
        const da = sign * (a[axis]! - h);
        const db = sign * (b[axis]! - h);
        if (da >= -1e-7) ring.push(a);
        if ((da > 1e-7 && db < -1e-7) || (da < -1e-7 && db > 1e-7)) {
          const f = da / (da - db);
          ring.push([a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]), a[2] + f * (b[2] - a[2])]);
        }
      }
      // a triangle lying on one side only touches the plane: nothing on the other
      if (!ring.some((p) => sign * (p[axis]! - h) > 1e-7)) continue;
      for (let k = 1; k + 1 < ring.length; k++) out.push([ring[0]!, ring[k]!, ring[k + 1]!]);
    }
  }
  return out;
}

const centroid = (t: Tri): Vec3 => [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3, (t[0][2] + t[1][2] + t[2][2]) / 3];

/** A flat polygon as a fan of triangles facing `n`. */
function fan(m: MeshBuilder, mat: string, pts: readonly Vec3[], n: Vec3): void {
  const out: Vec3[] = [];
  for (let k = 1; k + 1 < pts.length; k++) out.push(pts[0]!, pts[k]!, pts[k + 1]!);
  m.facets(mat, out, n);
}

/** A disc standing out of another part: its rim and the face at `a1` (its root is inside that part). */
function plug(m: MeshBuilder, mat: string, axis: "x" | "z", n: number, r: number, u: number, y: number, a0: number, a1: number): void {
  const ring = ngon(n, r, Math.PI / n, u, y);
  m.sweep(mat, axis, ring, a0, ring, a1, false);
  const out = Math.sign(a1 - a0);
  if (axis === "z") fan(m, mat, ring.map(([x, h]): Vec3 => [x, h, a1]), [0, 0, out]);
  else fan(m, mat, ring.map(([z, h]): Vec3 => [a1, h, z]), [out, 0, 0]);
}

/** An upright prism with a bottom, its top left open against the part over it. */
function drumRing(m: MeshBuilder, mat: string, ring: Pt[], y0: number, y1: number): void {
  m.prism(mat, ring, y0, y1, false);
  fan(m, mat, ring.map(([u, w]): Vec3 => [u, y0, w]), [0, -1, 0]);
}

/** An upright drum with a bottom, open at its top (which stands in another part) unless `top`. */
function drum(m: MeshBuilder, mat: string, n: number, r: number, x: number, z: number, y0: number, y1: number, top = false): void {
  const ring = ngon(n, r, 0, x, z);
  m.prism(mat, ring, y0, y1, top);
  fan(m, mat, ring.map(([u, w]): Vec3 => [u, y0, w]), [0, -1, 0]);
}

/** A box of the side view with its corners rounded by `r` in `n` steps, counter-clockwise. */
function rounded(b: Box, r: number, n = 3): Pt[] {
  const corners: ReadonlyArray<readonly [number, number, number]> = [[b.x1 - r, b.y0 + r, -0.5], [b.x1 - r, b.y1 - r, 0], [b.x0 + r, b.y1 - r, 0.5], [b.x0 + r, b.y0 + r, 1]];
  return corners.flatMap(([cx, cy, a0]) => Array.from({ length: n + 1 }, (_, k): Pt => {
    const a = Math.PI * (a0 + k / (2 * n));
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  }));
}

// --- the end ------------------------------------------------------------------------------

/** The outline of the rounded end at step `a` (0 the full section, 1 the wall): its source x and its ring. */
function endRing(a: number): { x: number; ring: Pt[] } {
  const t = (a * Math.PI) / 2;
  const inset = 0.25 * (1 - Math.cos(t));
  const kz = 1 - inset / HALF;
  const ky = 1 - inset / 1.053;
  return { x: FULL - (FULL - WALL) * Math.sin(t), ring: outline(WALL_FOOT).map(([z, y]): Pt => [z * kz, y > BAND_TOP ? BAND_TOP + (y - BAND_TOP) * ky : y]) };
}

/** The facets of the rounded corners and hood. */
const END_STEPS = 4;

/** A point on the rounded corner `a` along it (0 the side, 1 the wall), on side s, `proud` off it. */
function cornerPoint(a: number, y: number, s: number, proud: number): Vec3 {
  const t = (a * Math.PI) / 2;
  return [X(FULL - (FULL - WALL) * Math.sin(t) - proud * Math.sin(t)), y, s * (HALF - 0.25 * (1 - Math.cos(t)) + proud * Math.cos(t))];
}

/** The doorway in the end wall: half width, sill and head; the end door stands in it at source x `back`. */
const RECESS = { half: 0.55, y0: 1.24, y1: 3.2, back: 0.36 } as const;

/** The rounded shell of the end: the wall round its doorway, the corners, the hood of the roof. */
function endShell(m: MeshBuilder): void {
  const steps = END_STEPS;
  const strips: Tri[] = [];
  for (let k = 0; k < steps; k++) {
    const [p, q] = [endRing(k / steps), endRing((k + 1) / steps)];
    for (let i = 0; i + 1 < p.ring.length; i++) {
      const at = (r: { x: number; ring: Pt[] }, j: number): Vec3 => [X(r.x), r.ring[j]![1], r.ring[j]![0]];
      const [a, b, c, d] = [at(p, i), at(p, i + 1), at(q, i + 1), at(q, i)];
      strips.push([a, b, c], [a, c, d]);
    }
  }
  // the yellow corner stops higher over the train line's socket (the reader's left end of a side)
  let cut = split(strips, 2, FLAT);
  cut = split(cut, 2, -FLAT);
  cut = split(cut, 0, X(SOCKET));
  for (const y of [1.465, BAND, BAND_TOP, EAVE]) cut = split(cut, 1, y);
  const paint = new Map<string, Vec3[]>([["rjYellow", []], ["grey", []], ["dark", []]]);
  for (const t of cut) {
    const g = centroid(t);
    const side = Math.abs(g[2]) > FLAT;
    const mat = side && g[2] > 0 && g[1] < 1.465 && g[0] < X(SOCKET) ? "dark" : side && (g[1] < BAND || (g[1] > BAND_TOP && g[1] < EAVE)) ? "rjYellow" : "grey";
    paint.get(mat)!.push(...t);
  }
  m.scope("corners", () => {
    for (const [mat, pts] of paint)
      for (let i = 0; i + 2 < pts.length; i += 3) {
        const g = centroid([pts[i]!, pts[i + 1]!, pts[i + 2]!]);
        // out of the body: from a spine inside it
        m.facets(mat, [pts[i]!, pts[i + 1]!, pts[i + 2]!], [g[0] - X(1.0), g[1] - Math.min(g[1], 2.9), g[2]]);
      }
  });
  m.scope("end wall", () => {
    const ring = endRing(1).ring;
    // beside the doorway, over it and under its sill; the ring runs from the right foot over the roof
    const flat = (pts: readonly Pt[]) => fan(m, "grey", pts.map(([z, y]): Vec3 => [X(WALL), y, z]), [-1, 0, 0]);
    const h = RECESS.half;
    const k = ring.findIndex(([z]) => z < h);
    const [p, q] = [ring[k - 1]!, ring[k]!];
    const cut = p[1] + ((q[1] - p[1]) * (p[0] - h)) / (p[0] - q[0]);
    for (const s of [1, -1]) flat([...ring.slice(0, k), [h, cut] as Pt, [h, WALL_FOOT] as Pt].map(([z, y]): Pt => [s * z, y]));
    flat([[h, RECESS.y1], [h, cut], ...ring.slice(k, ring.length - k), [-h, cut], [-h, RECESS.y1]]);
    flat([[-h, WALL_FOOT], [h, WALL_FOOT], [h, RECESS.y0], [-h, RECESS.y0]]);
    // its underside, back to the headstock
    const foot = Array.from({ length: END_STEPS + 1 }, (_, k): Vec3 => { const e = endRing(k / END_STEPS); return [X(e.x), WALL_FOOT, e.ring[0]![0]]; });
    for (let k = 0; k < END_STEPS; k++) {
      const [a, b] = [foot[k]!, foot[k + 1]!];
      fan(m, "dark", [a, b, [b[0], b[1], -b[2]], [a[0], a[1], -a[2]]], [0, -1, 0]);
    }
  });
}

/** The end door in its recess, the bridge plate before it. */
function endDoor(m: MeshBuilder): void {
  const { half, y0, y1, back } = RECESS;
  const [xa, xb] = [X(WALL), X(back)];
  m.scope("doorway", () => {
    for (const s of [-1, 1]) fan(m, "rjYellow", [[xa, y0, s * half], [xb, y0, s * half], [xb, y1, s * half], [xa, y1, s * half]], [0, 0, -s]);
    fan(m, "rjYellow", [[xa, y1, -half], [xb, y1, -half], [xb, y1, half], [xa, y1, half]], [0, -1, 0]);
    fan(m, "galvanised", [[xa, y0, -half], [xb, y0, -half], [xb, y0, half], [xa, y0, half]], [0, 1, 0]);
  });
  const face = (d: number) => (p: Pt): Vec3 => [xb - d, p[1], p[0]];
  const flat = (mat: string, pts: readonly Pt[], d: number) => fan(m, mat, pts.map(face(d)), [-1, 0, 0]);
  m.scope("end door", () => {
    flat("rjYellow", [[-half, y0], [half, y0], [half, y1], [-half, y1]], 0);
    // the leaves meet in a rubber seal between two steel strips
    flat("frame", [[-0.026, y0 + 0.01], [0.026, y0 + 0.01], [0.026, 3.16], [-0.026, 3.16]], 0.006);
    for (const s of [-1, 1]) flat("galvanised", [[s * 0.026, y0 + 0.01], [s * 0.044, y0 + 0.01], [s * 0.044, 3.16], [s * 0.026, 3.16]], 0.008);
    for (const [i, s] of [-1, 1].entries())
      m.scope(`window ${i + 1}`, () => {
        const oval = (z0: number, z1: number, a: number, b: number): Pt[] => rounded({ x0: Math.min(s * z0, s * z1), x1: Math.max(s * z0, s * z1), y0: a, y1: b }, (z1 - z0) / 2 - 1e-4, 5);
        const outer = oval(0.135, 0.467, 1.945, 3.045);
        const inner = oval(0.157, 0.445, 1.967, 3.023);
        m.scope("frame", () => outer.forEach((p, k) => {
          const j = (k + 1) % outer.length;
          m.facets("frame", [face(0.014)(p), face(0.014)(outer[j]!), face(0.01)(inner[j]!), face(0.014)(p), face(0.01)(inner[j]!), face(0.01)(inner[k]!)], [-1, 0, 0]);
          m.facets("frame", [face(0.014)(p), face(0.014)(outer[j]!), face(0)(outer[j]!), face(0.014)(p), face(0)(outer[j]!), face(0)(p)], [0, (p[1] + outer[j]![1]) / 2 - 2.495, (p[0] + outer[j]![0]) / 2 - s * 0.301]);
        }));
        m.scope("glass", () => flat("glass", inner, 0.01));
        // the leaf's handle, bowed off it
        m.scope("handle", () => {
          const bow: ReadonlyArray<readonly [number, number]> = [[2.2, 0.004], [2.24, 0.045], [2.58, 0.045], [2.62, 0.004]];
          for (let k = 0; k + 1 < bow.length; k++) m.rod("galvanised", [xb - bow[k]![1], bow[k]![0], s * 0.088], [xb - bow[k + 1]![1], bow[k + 1]![0], s * 0.088], 0.011, 5, false);
        });
      });
    // the round lock plate on one leaf, the rail over both
    const lock = ngon(12, 0.05, 0, 0.09, 2.73);
    m.sweep("galvanised", "x", lock, xb - 0.012, lock, xb + 0.01);
    m.rod("galvanised", [xb - 0.03, 3.168, -0.42], [xb - 0.03, 3.168, 0.42], 0.008, 6);
    block(m, "white", xb - 0.05, xb + 0.01, 3.07, 3.19, -0.52, -0.45);
  });
  m.scope("bridge plate", () => {
    // raised against the door: the wide foot, its hinge bar, the plate with cut corners
    const lean = (p: Pt): Vec3 => [X(0.075) + (p[1] - 1.25) * 0.06, p[1], p[0]];
    m.slab("galvanised", ([[-0.53, 1.25], [0.53, 1.25], [0.53, 1.41], [0.46, 1.46], [-0.46, 1.46], [-0.53, 1.41]] as Pt[]).map(lean), [0.012, 0, 0]);
    m.slab("steel", ([[-0.46, 1.462], [0.46, 1.462], [0.46, 1.66], [0.39, 1.732], [-0.39, 1.732], [-0.46, 1.66]] as Pt[]).map(lean), [0.012, 0, 0]);
    m.slab("steel", ([[-0.46, 1.385], [0.46, 1.385], [0.46, 1.405], [-0.46, 1.405]] as Pt[]).map((p): Vec3 => { const q = lean(p); return [q[0] - 0.02, q[1], q[2]]; }), [0.019, 0, 0]);
    block(m, "frame", X(0.058), X(0.09), 1.345, 1.375, -0.06, 0.06);
    // the sill it hangs on, with its row of holes
    block(m, "galvanised", X(0.05), X(0.3), 1.185, 1.238, -0.54, 0.54);
    for (let k = 0; k < 11; k++) fan(m, "frame", [[X(0.047), 1.2, -0.42 + k * 0.08], [X(0.047), 1.2, -0.38 + k * 0.08], [X(0.047), 1.218, -0.38 + k * 0.08], [X(0.047), 1.218, -0.42 + k * 0.08]], [-1, 0, 0]);
    for (const z of [-0.28, 0.28]) block(m, "galvanised", X(0.045), X(0.07), 1.21, 1.31, z - 0.03, z + 0.03);
  });
}

/** The gangway's rubber: two upright tubes under the roller, a dark flange behind them. */
function gangway(m: MeshBuilder): void {
  const n = 12;
  const tube = (a: number, rx: number, rz: number): Pt => [rx * Math.cos((a / n) * 2 * Math.PI), rz * Math.sin((a / n) * 2 * Math.PI)];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "tube 1" : "tube 2", () => {
      const ring = (y: number): Vec3[] => Array.from({ length: n }, (_, k): Vec3 => { const p = tube(k, 0.118, 0.12); return [X(0.13) + p[0], y, s * 0.735 + p[1]]; });
      const [lo, hi] = [ring(1.235), ring(3.29)];
      for (let k = 0; k < n; k++) {
        const j = (k + 1) % n;
        m.facets("bellows", [lo[k]!, lo[j]!, hi[j]!, lo[k]!, hi[j]!, hi[k]!], [(lo[k]![0] + lo[j]![0]) / 2 - X(0.13), 0, (lo[k]![2] + lo[j]![2]) / 2 - s * 0.735]);
      }
      fan(m, "dark", lo, [0, -1, 0]);
      // the flange between the tube and the doorway
      block(m, "frame", X(0.03), X(WALL + 0.01), 1.25, 3.2, ...zs(s, 0.551, 0.63));
    });
  m.scope("roller", () => {
    // the lying tube, its ends cut under a slant, open as the photographs show them
    const [yc, r] = [3.315, 0.112];
    const at = (k: number, s: number): Vec3 => { const p = tube(k, r, r); return [X(0.116) + p[0], yc + p[1], s * (0.87 - 0.5 * (p[1] + r))]; };
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const mid = tube(k + 0.5, 1, 1);
      m.facets("bellows", [at(k, -1), at(j, -1), at(j, 1), at(k, -1), at(j, 1), at(k, 1)], [mid[0], mid[1], 0]);
    }
    for (const s of [-1, 1]) fan(m, "dark", Array.from({ length: n }, (_, k) => at(k, s)), [0, 0.5 * s * s, s]);
    // the clamping strip along its top
    block(m, "frame", X(0.05), X(WALL + 0.01), 3.415, 3.44, -0.72, 0.72);
    block(m, "frame", X(0.03), X(WALL + 0.01), 3.194, 3.25, -0.62, 0.62);
  });
}

/** Lamps, buffers, draw gear, hoses and the train line's cable. */
function endGear(m: MeshBuilder): void {
  m.scope("tail lamps", () => {
    for (const [i, z] of [-0.95, 0.95].entries())
      m.scope(`lamp ${i + 1}`, () => {
        plug(m, "frame", "x", 14, 0.112, z, 1.982, X(WALL + 0.01), X(WALL - 0.02));
        plug(m, "tailLens", "x", 14, 0.09, z, 1.982, X(WALL - 0.015), X(WALL - 0.027));
      });
    // the little brackets for a lantern under them
    for (const z of [-1.0, 1.0]) block(m, "grey", X(WALL - 0.05), X(WALL + 0.01), 1.52, 1.585, z - 0.04, z + 0.04);
  });
  m.scope("headstock", () => {
    block(m, "dark", X(0.3), X(0.62), 0.74, WALL_FOOT + 0.02, -1.2, 1.2);
    block(m, "dark", X(0.2), X(0.31), 0.84, 1.18, -0.52, 0.52);
  });
  m.scope("buffers", () => {
    for (const [i, s] of [-1, 1].entries())
      m.scope(`buffer ${i + 1}`, () => {
        // the wide plate, its inner edge slanted; the grease in its middle
        const plate: Pt[] = [[0.555, 0.86], [1.19, 0.86], [1.222, 0.89], [1.222, 1.17], [1.18, 1.218], [0.8, 1.228], [0.76, 1.205], [0.545, 0.9]];
        const ring = plate.map(([z, y]): Pt => [s * z, y]);
        m.sweep("bufferPlate", "x", ring, X(0.002), ring, X(0.045));
        const smear: Pt[] = [[0.72, 0.91], [1.08, 0.9], [1.11, 1.0], [1.09, 1.17], [0.86, 1.18], [0.78, 1.08]];
        fan(m, "grease", smear.map(([z, y]): Vec3 => [X(0), y, s * z]), [-1, 0, 0]);
        const rod = ngon(10, 0.105, 0, s * 0.875, 1.045);
        m.sweep("underframe", "x", rod, X(0.04), rod, X(0.2), false);
        plug(m, "dark", "x", 10, 0.14, s * 0.875, 1.045, X(0.32), X(0.17));
      });
  });
  m.scope("coupling", () => {
    // the hook, the shackle's two links and the screw hanging from it
    const hook: Pt[] = [[X(0.06), 1.1], [X(0.1), 1.13], [X(0.24), 1.11], [X(0.24), 0.97], [X(0.12), 0.95], [X(0.07), 1.0]];
    m.sweep("underframe", "z", hook, -0.03, hook, 0.03);
    for (const z of [-0.06, 0.06]) m.rod("coupler", [X(0.12), 1.06, z], [X(0.13), 0.7, z * 1.25], 0.017, 6);
    m.rod("coupler", [X(0.12), 1.06, -0.085], [X(0.12), 1.06, 0.085], 0.03, 8);
    m.rod("coupler", [X(0.13), 0.7, -0.1], [X(0.13), 0.7, 0.1], 0.028, 8);
    m.rod("underframe", [X(0.13), 0.71, 0], [X(0.14), 0.5, 0], 0.03, 8);
    m.rod("coupler", [X(0.14), 0.5, 0], [X(0.12), 0.33, 0.01], 0.01, 6);
  });
  m.scope("hoses", () => {
    const pipe = (mat: string, r: number, pts: readonly Vec3[]) => { for (let k = 0; k + 1 < pts.length; k++) m.rod(mat, pts[k]!, pts[k + 1]!, r, 6, k === 0 || k + 2 === pts.length); };
    // two brake hoses on either side of the hook, hung up in a bow
    for (const s of [-1, 1])
      for (const [k, z] of [0.35, 0.42].entries()) {
        pipe("hose", 0.026, [[X(0.18), 0.92, s * z], [X(0.12), 0.78, s * (z + 0.015)], [X(0.15), 0.6, s * (z + 0.01)], [X(0.24), 0.5 + k * 0.02, s * z]]);
        block(m, "underframe", X(0.15), X(0.26), 0.9, 0.97, s * z - 0.03, s * z + 0.03);
        m.rod(k ? "cockYellow" : "cock", [X(0.15), 0.94, s * (z + (k ? 0.04 : -0.04))], [X(0.13), 1.08, s * (z + (k ? 0.05 : -0.055))], 0.011, 5);
      }
    // the train line: a grey socket under the yellow corner, its cable bowed back under the buffer
    m.rod("bracket", [X(0.2), 1.46, 1.29], [X(0.17), 1.28, 1.29], 0.055, 8);
    pipe("rubber", 0.026, [[X(0.17), 1.3, 1.29], [X(0.12), 1.0, 1.3], [X(0.13), 0.72, 1.24], [X(0.17), 0.58, 1.13], [X(0.21), 0.6, 1.0], [X(0.24), 0.75, 0.96]]);
  });
}

/** The body corner's marks and controls at the reader's left end of a side. */
function cornerMarks(m: MeshBuilder): void {
  m.scope("warning triangle", () => {
    // a rounded triangle and its bolt, laid round the corner
    const c = { a: 0.56, y: 1.61 };
    const k = 1 / 0.42; // the corner's length along its arc, about 0.42 m
    const at = (u: number, v: number): Vec3 => cornerPoint(c.a - u * k, c.y + v, 1, 0.009);
    const line = (p: Pt, q: Pt, t: number) => {
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const [nx, ny] = [(-(q[1] - p[1]) / len) * (t / 2), ((q[0] - p[0]) / len) * (t / 2)];
      const steps = Math.abs(q[0] - p[0]) > 0.1 ? 4 : 2;
      for (let i = 0; i < steps; i++) {
        const [f, g] = [i / steps, (i + 1) / steps];
        const a: Pt = [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])];
        const b: Pt = [p[0] + g * (q[0] - p[0]), p[1] + g * (q[1] - p[1])];
        m.facets("frame", [at(a[0] + nx, a[1] + ny), at(b[0] + nx, b[1] + ny), at(b[0] - nx, b[1] - ny), at(a[0] + nx, a[1] + ny), at(b[0] - nx, b[1] - ny), at(a[0] - nx, a[1] - ny)], [-1, 0, 1]);
      }
    };
    line([-0.108, -0.09], [0.108, -0.09], 0.016);
    line([-0.108, -0.09], [0, 0.1], 0.016);
    line([0.108, -0.09], [0, 0.1], 0.016);
    line([0.018, 0.045], [-0.02, -0.01], 0.011);
    line([-0.02, -0.01], [0.022, -0.008], 0.011);
    line([0.022, -0.008], [-0.004, -0.065], 0.011);
  });
}

// --- the side -----------------------------------------------------------------------------

/** A flat rectangle on the right side, `proud` metres off the skin (no walls). */
function patch(m: MeshBuilder, mat: string, d0: number, d1: number, y0: number, y1: number, proud: number): void {
  const z = HALF + proud;
  fan(m, mat, [[X(d0), y0, z], [X(d1), y0, z], [X(d1), y1, z], [X(d0), y1, z]], [0, 0, 1]);
}

/**
 * A pane flush with side s of the body: a dark rubber rim and the glass in it, both `proud` off the skin,
 * without walls (the coach has no window frames; photos ...-04.jpg, ...-09.jpg).
 */
function pane(m: MeshBuilder, s: number, b: Box, r: number, rim: number, proud: number): void {
  const outer = rounded(b, r);
  const g: Box = { x0: b.x0 + rim, x1: b.x1 - rim, y0: b.y0 + rim, y1: b.y1 - rim };
  const inner = rounded(g, r - rim * 0.6);
  const at = (p: Pt): Vec3 => [X(p[0]), p[1], s * (HALF + proud)];
  m.scope("frame", () => {
    const pts: Vec3[] = [];
    for (let k = 0; k < outer.length; k++) {
      const j = (k + 1) % outer.length;
      pts.push(at(outer[k]!), at(outer[j]!), at(inner[j]!), at(outer[k]!), at(inner[j]!), at(inner[k]!));
    }
    m.facets("frame", pts, [0, 0, s]);
  });
  m.scope("glass", () => fan(m, "glass", inner.map(at), [0, 0, s]));
}

/** Strokes between the points of `lines`, `t` thick, at (d, y) of the right side. */
function strokes(m: MeshBuilder, mat: string, d: number, y: number, h: number, t: number, lines: ReadonlyArray<ReadonlyArray<Pt>>): void {
  const out: Vec3[] = [];
  for (const line of lines)
    for (let k = 0; k + 1 < line.length; k++) {
      const [p, q] = [line[k]!, line[k + 1]!];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const [ex, ey] = [((q[0] - p[0]) / len) * (t / 2), ((q[1] - p[1]) / len) * (t / 2)];
      const at = (r: Pt, a: number, b: number): Vec3 => [X(d + r[0] * h + a * ex - b * ey), y + r[1] * h + a * ey + b * ex, HALF + 0.004];
      const [A, B, C, D] = [at(p, -1, 1), at(q, 1, 1), at(q, 1, -1), at(p, -1, -1)];
      out.push(A, B, C, A, C, D);
    }
  m.facets(mat, out, [0, 0, 1]);
}

/** Text on the right side: its left edge at `d`, baseline y, cap height h. */
function text(m: MeshBuilder, mat: string, str: string, d: number, y: number, h: number, width = 0.62, weight = 0.14): void {
  m.facets(mat, letters(str, X(d), y, h, false, { width, weight, gap: 0.16 }).map(([u, v]): Vec3 => [u, v, HALF + 0.004]), [0, 0, 1]);
}

/** An arc of a circle about (cx, cy), from `a0` to `a1` turns. */
const arc = (cx: number, cy: number, r: number, a0 = 0, a1 = 1, n = 12): Pt[] => Array.from({ length: n + 1 }, (_, k): Pt => { const a = 2 * Math.PI * (a0 + ((a1 - a0) * k) / n); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });

/** The five service signs under the first windows (photo ...-05.jpg): coffee, meals, papers, air conditioning, WiFi. */
function serviceSigns(m: MeshBuilder): void {
  const [y, h, t] = [1.19, 0.23, 0.014];
  const s = (d: number, lines: ReadonlyArray<ReadonlyArray<Pt>>) => strokes(m, "marking", d, y, h, t, lines);
  s(6.42, [[[0.12, 0.55], [0.85, 0.55], [0.72, 0.2], [0.27, 0.2], [0.12, 0.55]], [[0.85, 0.5], [1.0, 0.42], [0.8, 0.28]], [[0, 0.16], [0.2, 0.04], [0.8, 0.04], [0.95, 0.16]], [[0.42, 0.62], [0.62, 0.78], [0.5, 0.92], [0.66, 1.05]]]);
  s(6.79, [arc(0.58, 0.5, 0.45, 0, 1, 14), arc(0.58, 0.5, 0.31, 0, 1, 12), [[0.02, 0], [0.02, 1]], [[1.14, 0], [1.14, 1]]]);
  s(7.21, [[[0, 0.6], [0.55, 1], [1.05, 0.52], [0.45, 0.06], [0, 0.6]], [[0.4, 0.06], [1.12, 0.0], [0.95, 0.4]], [[0.32, 0.55], [0.6, 0.75]], [[0.42, 0.4], [0.75, 0.62]]]);
  s(7.62, [[[0.4, 0], [0.4, 1]], [[0, 0.25], [0.8, 0.75]], [[0, 0.75], [0.8, 0.25]], [[0.28, 0.92], [0.4, 0.8], [0.52, 0.92]], [[0.28, 0.08], [0.4, 0.2], [0.52, 0.08]]]);
  // the WiFi sign: a filled roundel behind its lozenge
  const disc = arc(0.55, 0.5, 0.5, 0, 1, 14).map((p): Vec3 => [X(7.86 + p[0] * h), y + p[1] * h, HALF + 0.003]);
  fan(m, "marking", disc.slice(0, -1), [0, 0, 1]);
  m.facets("rjYellow", letters("WIFI", X(7.875), y + 0.083, 0.062, false, { width: 0.6, weight: 0.2, gap: 0.2 }).map(([u, v]): Vec3 => [u, v, HALF + 0.005]), [0, 0, 1]);
}

/** Lettering, stencils and signs of one side. */
function lettering(m: MeshBuilder): void {
  m.scope("wordmark", () => {
    const w = RJ_ASTRA_WORDMARK;
    const lean = 0.17;
    // two slanted bars reaching under the line, then REGIO and JET (photo ...-09.jpg)
    for (const u of [0, 0.105]) {
      const foot = (a: number, v: number): Vec3 => [X(w.d + u + a + lean * v), w.y - 0.065 + v, HALF + 0.004];
      m.facets("rjRed", [foot(0, 0), foot(0.058, 0), foot(0.058, 0.285), foot(0, 0), foot(0.058, 0.285), foot(0, 0.285)], [0, 0, 1]);
    }
    const x0 = w.d + 0.285;
    const at = (p: Pt): Vec3 => [X(x0 + (p[0] + lean * p[1]) * w.h), w.y + p[1] * w.h, HALF + 0.004];
    /** A stroke 0.2 of the cap height wide between two outlines, the outer and the inner edge. */
    const ribbon = (outer: readonly Pt[], inner: readonly Pt[]) => {
      const pts: Vec3[] = [];
      for (let k = 0; k + 1 < outer.length; k++) pts.push(at(outer[k]!), at(outer[k + 1]!), at(inner[k + 1]!), at(outer[k]!), at(inner[k + 1]!), at(inner[k]!));
      return pts;
    };
    const bar = (a: number, b: number, y0: number, y1: number) => ribbon([[a, y0], [b, y0]], [[a, y1], [b, y1]]);
    const oval = (cx: number, a0: number, a1: number, n: number) => {
      const ring = (rx: number, ry: number) => arc(0, 0, 1, a0, a1, n).map(([c, q]): Pt => [cx + rx * c, 0.5 + ry * q]);
      return ribbon(ring(0.4, 0.515), ring(0.19, 0.335));
    };
    const letterE = (u: number) => [...bar(u, u + 0.21, 0, 1), ...bar(u + 0.21, u + 0.58, 0, 0.17), ...bar(u + 0.21, u + 0.55, 0.42, 0.59), ...bar(u + 0.21, u + 0.58, 0.83, 1)];
    m.facets("rjRed", [
      // R: the stem, the bowl round to it, the leg
      ...bar(0, 0.21, 0, 1),
      ...ribbon([[0.21, 1], [0.4, 1], [0.54, 0.95], [0.62, 0.84], [0.62, 0.62], [0.54, 0.5], [0.4, 0.42], [0.21, 0.4]], [[0.21, 0.83], [0.34, 0.83], [0.39, 0.81], [0.41, 0.77], [0.41, 0.67], [0.38, 0.6], [0.33, 0.57], [0.21, 0.57]]),
      ...ribbon([[0.22, 0.4], [0.5, 0]], [[0.44, 0.45], [0.74, 0]]),
      ...letterE(0.93),
      ...oval(2.18, 0.12, 0.86, 10), ...bar(2.24, 2.55, 0.4, 0.55), ...bar(2.36, 2.55, 0.08, 0.4),
      ...bar(2.77, 2.98, 0, 1),
      ...oval(3.62, 0, 1, 12),
    ], [0, 0, 1]);
    // the J reaches under the line and hooks beneath the O
    const j: readonly Pt[] = [[4.36, 1], [4.63, 1], [4.44, 0.08], [4.33, -0.14], [4.06, -0.26], [4.05, -0.1], [4.17, -0.02]];
    const jx = (p: Pt): Vec3 => [X(w.d + 0.285 + p[0] * w.h), w.y + p[1] * w.h, HALF + 0.004];
    m.facets("rjNavy", [[0, 1, 2], [0, 2, 6], [6, 2, 3], [6, 3, 5], [5, 3, 4]].flatMap((t) => t.map((k) => jx(j[k]!))), [0, 0, 1]);
    m.facets("rjNavy", [...letterE(4.7), ...bar(5.36, 6.0, 0.83, 1), ...bar(5.575, 5.785, 0, 0.83)], [0, 0, 1]);
    text(m, "rjRed", "STUDENT", w.d + 0.325, 1.39, 0.062, 0.76, 0.17);
    text(m, "rjNavy", "AGENCY", w.d + 0.77, 1.39, 0.062, 0.76, 0.17);
    for (const [mat, u] of [["rjRed", 0.283], ["rjRed", 0.733], ["rjNavy", 1.125]] as const) patch(m, mat, w.d + u, w.d + u + 0.008, 1.37, 1.468, 0.004);
  });
  m.scope("service signs", () => serviceSigns(m));
  m.scope("class marks", () => {
    for (const d of [4.6, L - 4.6]) {
      strokes(m, "white", d - 0.115, 2.62, 0.34, 0.056, [[[0.09, 0.7], [0.11, 0.8], [0.19, 0.89], [0.31, 0.92], [0.44, 0.9], [0.53, 0.82], [0.56, 0.71], [0.53, 0.6], [0.45, 0.5], [0.24, 0.32], [0.14, 0.2], [0.1, 0.08]], [[0.09, 0.082], [0.62, 0.082]]]);
      // no smoking, the seats for the disabled
      strokes(m, "white", d - 0.11, 2.47, 0.075, 0.009, [[[0, 0], [1, 1]], [[0.1, 0.4], [1.1, 0.4]], [[2, 0.1], [2.6, 0.1], [2.9, 1]], [[1.8, 0.65], [2.4, 0.65]], [[2.1, 0.35], [2.1, 0.95]]]);
    }
  });
  m.scope("running number", () => {
    // the plate "Bm 013" cut out of grey, then the full number on the strip under the seam
    patch(m, "marking", 9.0, 9.48, 0.985, 1.108, 0.0025);
    m.facets("rjYellow", letters("BM013", X(9.055), 1.003, 0.088, false, { width: 0.74, weight: 0.15, gap: 0.16 }).map(([u, v]): Vec3 => [u, v, HALF + 0.0045]), [0, 0, 1]);
    text(m, "marking", `A-RJ ${RJ_ASTRA_NUMBER} BMPZ`, 9.62, 1.002, 0.088, 0.62, 0.13);
  });
  m.scope("stencils", () => {
    const frame = (d0: number, d1: number, cols: number) => {
      const [a, b, t] = [1.0, 1.1, 0.007];
      patch(m, "marking", d0, d1, a, a + t, 0.003);
      patch(m, "marking", d0, d1, b - t, b, 0.003);
      for (let k = 0; k <= cols; k++) patch(m, "marking", d0 + ((d1 - d0 - t) * k) / cols, d0 + ((d1 - d0 - t) * k) / cols + t, a + t, b - t, 0.003);
    };
    frame(11.98, 12.5, 4);
    text(m, "marking", "200", 12.0, 1.024, 0.052);
    frame(12.98, 13.42, 1);
    frame(13.54, 13.72, 1);
    text(m, "marking", "46T 51T", 13.74, 1.05, 0.045);
    patch(m, "marking", 13.98, 14.1, 0.995, 1.105, 0.003);
    patch(m, "marking", 14.62, 15.0, 0.995, 1.105, 0.003);
    frame(15.98, 16.28, 5);
    // the lifting point over each bogie
    for (const d of RJ_ASTRA_BOGIES) strokes(m, "marking", d - 0.62, 0.995, 0.05, 0.008, [[[0, 0.9], [2.6, 0.9]], [[0.4, 0.8], [0.4, 0.2]], [[2.2, 0.8], [2.2, 0.2]], [[1.3, 0.7], [1.05, 0.1], [1.55, 0.1], [1.3, 0.7]]]);
  });
}

/** The right side's fittings, from the reader's left end: ledges, grille, display, controls, valances, drip rails. */
function sideFittings(m: MeshBuilder): void {
  m.scope("seam", () => patch(m, "rjGroove", 2.42, L - 2.42, 1.146, 1.155, 0.0015));
  m.scope("grille", () => {
    const [d0, d1, y0, y1] = [12.6, 13.96, 1.35, 1.84];
    block(m, "rjYellow", X(d0), X(d1), y0, y1, HALF - 0.01, HALF + 0.022);
    // its slats: dark gaps between them
    for (let k = 0; k < 11; k++) {
      const y = y0 + 0.055 + k * 0.0355;
      fan(m, "rjGroove", [[X(d0 + 0.05), y, HALF + 0.0235], [X(d1 - 0.05), y, HALF + 0.0235], [X(d1 - 0.05), y + 0.016, HALF + 0.0235], [X(d0 + 0.05), y + 0.016, HALF + 0.0235]], [0, 0, 1]);
    }
  });
  m.scope("display", () => {
    const b: Box = { x0: X(22.95), x1: X(23.6), y0: 1.35, y1: 1.79 };
    block(m, "grey", b.x0, b.x1, b.y0, b.y1, HALF - 0.01, HALF + 0.012);
    block(m, "dark", b.x0 + 0.055, b.x1 - 0.055, b.y0 + 0.08, b.y1 - 0.07, HALF, HALF + 0.015);
  });
  // the plug doors' lower guides beside each door: a steel rail on a yellow wedge
  m.scope("door guides", () => {
    for (const s of [1, -1]) {
      const at = (d: number) => X(s > 0 ? d : L - d);
      const [a, b, e] = [at(1.56), at(2.36), at(2.43)];
      const wedge = (x: number, z: number): Vec3[] => [[x, 1.02, HALF - 0.005], [x, 1.155, HALF - 0.005], [x, 1.155, z], [x, 1.09, z]];
      const [p, q] = [wedge(a, HALF + 0.05), wedge(b, HALF + 0.05)];
      fan(m, "rjYellow", [p[0]!, q[0]!, q[3]!, p[3]!], [0, -1, 0.5]);
      fan(m, "rjYellow", [q[0]!, [e, 1.1, HALF - 0.005], q[3]!], [s, -1, 0.5]);
      fan(m, "rjYellow", [q[1]!, [e, 1.1, HALF - 0.005], q[2]!], [s, 1, 0.5]);
      fan(m, "rjYellow", [q[2]!, [e, 1.1, HALF - 0.005], q[3]!], [s, 0, 0.5]);
      fan(m, "rjYellow", [p[0]!, p[1]!, p[2]!, p[3]!], [-s, 0, 0]);
      fan(m, "rjYellow", [p[1]!, q[1]!, q[2]!, p[2]!], [0, 1, 0]);
      block(m, "bracket", Math.min(a, b), Math.max(a, b), 1.09, 1.155, HALF + 0.049, HALF + 0.062);
    }
  });
  m.scope("door controls", () => {
    // on the body beside each door, toward the end: the recess, the green button, the emergency handle
    for (const s of [1, -1]) {
      const at = (d0: number, d1: number): Pt => (s > 0 ? [X(d0), X(d1)] : [X(L - d1), X(L - d0)]);
      // the strip lies on the rounded corner's last facet: it stands level with the side
      const [a, b] = at(0.31, 0.415);
      block(m, "rjYellow", a, b, 1.46, 1.68, HALF - 0.04, HALF + 0.004);
      plug(m, "buttonGreen", "z", 10, 0.036, (a + b) / 2, 1.555, HALF, HALF + 0.016);
      block(m, "frame", (a + b) / 2 - 0.022, (a + b) / 2 + 0.022, 1.605, 1.665, HALF - 0.01, HALF + 0.0065);
      block(m, "dark", (a + b) / 2 - 0.022, (a + b) / 2 + 0.022, 1.24, 1.43, HALF - 0.04, HALF + 0.002);
    }
  });
  // the drip rail over each door
  m.scope("drip rails", () => {
    for (const s of [1, -1]) {
      const [a, b] = s > 0 ? [X(0.44), X(2.47)] : [X(L - 2.47), X(L - 0.44)];
      const sec: Pt[] = [[1.392, 3.218], [1.44, 3.21], [1.44, 3.232], [1.392, 3.262]];
      m.sweep("rjYellow", "x", sec, a, sec, b);
      const lip: Pt[] = [[1.4, 3.2105], [1.438, 3.2035], [1.438, 3.2095], [1.4, 3.2165]];
      m.sweep("rjGroove", "x", lip, a + 0.01, lip, b - 0.01);
    }
  });
  m.scope("valances", () => {
    for (const s of [1, -1]) {
      const at = (d: number) => X(s > 0 ? d : L - d);
      // under the corner: the side runs down beside the door, yellow to the foot of the band
      const plan: Pt[] = [0.42, 0.2, 0].map((a): Pt => { const [x, , z] = cornerPoint(a, 0, 1, -0.002); return [s * x, z]; });
      const around: Pt[] = [...plan, [at(0.4535), HALF - 0.002], [at(0.4535), HALF - 0.16], [plan[0]![0], HALF - 0.16]];
      const ring = s > 0 ? around : around.slice().reverse();
      m.prism("rjYellow", ring, 0.985, WALL_FOOT + 0.002, false);
      drumRing(m, "grey", ring, 0.62, 0.985);
      // behind the door, down to 0.74 m, its end slanted over the bogie
      const poly: Pt[] = [[at(1.53), 0.74], [at(2.38), 0.74], [at(2.53), FOOT + 0.004], [at(1.53), FOOT + 0.004]];
      m.sweep("skirt", "z", poly, HALF - 0.12, poly, HALF - 0.004);
    }
  });
  m.scope("steps", () => {
    for (const s of [1, -1]) {
      const at = (d: number) => X(s > 0 ? d : L - d);
      // the folding step, raised to a slant, between two brackets
      const tread = (d: number, o: number): Vec3[] => [[at(d), 0.44 + o, 1.2 + o], [at(d), 0.62 + o, 1.385 + o]];
      const [a, b] = [tread(0.45, 0), tread(1.45, 0)];
      m.slab("galvanised", [a[0]!, b[0]!, b[1]!, a[1]!], [0, 0.02, -0.02]);
      for (let k = 0; k < 9; k++) {
        const d = 0.5 + k * 0.1;
        fan(m, "bracket", [[at(d), 0.458, 1.2205], [at(d + 0.035), 0.458, 1.2205], [at(d + 0.035), 0.6, 1.3665], [at(d), 0.6, 1.3665]].map(([x, y, z]): Vec3 => [x!, y! - 0.003, z! + 0.003]), [0, -1, 1]);
      }
      for (const d of [0.36, 1.5]) {
        const plate: Pt[] = [[at(d), 0.72], [at(d + 0.035), 0.72], [at(d + 0.035), 0.42], [at(d), 0.42]];
        m.sweep("bracket", "z", plate, 1.12, plate, 1.31);
        const pin = ngon(8, 0.03, 0, at(d + 0.0175), 0.46);
        m.sweep("galvanised", "z", pin, 1.3, pin, 1.36);
      }
    }
  });
}

/** The skirt between the bogies: a tube of a side, its ends cut slanting over the wheels. */
const SKIRT: readonly Pt[] = [[1.405, FOOT + 0.004], [1.402, 0.82], [1.365, 0.67], [1.28, 0.55], [1.15, 0.47], [0.95, 0.44]];
/** The skirt's end (from either end of the coach) at height y. */
const skirtEnd = (y: number): number => 4.91 + (FOOT - y) * 0.54;

/** A patch on the skirt between d0..d1 at its head and e0..e1 at its foot, over the rows y1 down to y0. */
function skirtPatch(m: MeshBuilder, mat: string, d0: number, d1: number, e0: number, e1: number, y1: number, y0: number, proud: number): void {
  for (let i = 0; i + 1 < SKIRT.length; i++) {
    const [p, q] = [SKIRT[i]!, SKIRT[i + 1]!];
    const [hi, lo] = [Math.min(p[1], y1), Math.max(q[1], y0)];
    if (hi - lo < 1e-4) continue;
    const len = Math.hypot(p[0] - q[0], p[1] - q[1]);
    const n: Vec3 = [0, (q[0] - p[0]) / len, (p[1] - q[1]) / len];
    const at = (y: number, f: number): Vec3 => {
      const t = (y1 - y) / (y1 - y0);
      const g = (p[1] - y) / (p[1] - q[1]);
      const [a, b] = [d0 + (e0 - d0) * t, d1 + (e1 - d1) * t];
      return [X(a + (b - a) * f), y + n[1] * proud, p[0] + (q[0] - p[0]) * g + n[2] * proud];
    };
    fan(m, mat, [at(hi, 0), at(hi, 1), at(lo, 1), at(lo, 0)], n);
  }
}

function skirt(m: MeshBuilder): void {
  m.scope("skirt", () => {
    for (let i = 0; i + 1 < SKIRT.length; i++) {
      const [p, q] = [SKIRT[i]!, SKIRT[i + 1]!];
      fan(m, "skirt", [[X(skirtEnd(p[1])), p[1], p[0]], [X(L - skirtEnd(p[1])), p[1], p[0]], [X(L - skirtEnd(q[1])), q[1], q[0]], [X(skirtEnd(q[1])), q[1], q[0]]], [0, q[0] - p[0] - 1e-6, p[1] - q[1]]);
    }
    // its underside to the middle, and its open ends, dark
    const f = SKIRT[SKIRT.length - 1]!;
    fan(m, "dark", [[X(skirtEnd(f[1])), f[1], f[0]], [X(L - skirtEnd(f[1])), f[1], f[0]], [X(L - skirtEnd(f[1])), f[1], 0], [X(skirtEnd(f[1])), f[1], 0]], [0, -1, 0]);
    for (const s of [1, -1]) {
      const ring = [...SKIRT, [0, f[1]] as Pt, [0, FOOT + 0.004] as Pt].map(([z, y]): Vec3 => [X(s > 0 ? skirtEnd(y) : L - skirtEnd(y)), y, z]);
      fan(m, "dark", ring, [-s, -0.4, 0]);
    }
  });
  m.scope("equipment", () => {
    // the brake panel's opening and its handles (photos ...-06.jpg, ...-12.jpg)
    skirtPatch(m, "dark", 10.5, 12.0, 10.36, 12.14, 0.935, 0.56, 0.003);
    skirtPatch(m, "bracket", 10.36, 12.14, 10.35, 12.15, 0.562, 0.545, 0.0045);
    skirtPatch(m, "white", 11.4, 11.62, 11.4, 11.62, 0.9, 0.79, 0.006);
    skirtPatch(m, "white", 11.82, 11.96, 11.82, 11.96, 0.89, 0.77, 0.006);
    skirtPatch(m, "cock", 11.42, 11.5, 11.42, 11.5, 0.865, 0.83, 0.008);
    skirtPatch(m, "buttonGreen", 11.52, 11.6, 11.52, 11.6, 0.865, 0.83, 0.008);
    skirtPatch(m, "cock", 11.0, 11.02, 11.0, 11.02, 0.9, 0.82, 0.008);
    skirtPatch(m, "cock", 11.7, 11.725, 11.7, 11.725, 0.85, 0.72, 0.008);
    skirtPatch(m, "cockYellow", 11.28, 11.33, 11.15, 11.2, 0.91, 0.79, 0.008);
    // the lifting and filling openings
    skirtPatch(m, "dark", 14.86, 15.2, 14.76, 15.3, 0.935, 0.6, 0.003);
    skirtPatch(m, "bracket", 14.94, 15.16, 14.94, 15.16, 0.615, 0.59, 0.0045);
    for (const d of [5.78, L - 5.96]) skirtPatch(m, "dark", d + 0.03, d + 0.2, d - 0.08, d + 0.1, 0.88, 0.6, 0.003);
    // the lids' seams
    for (const d of [8.0, 9.2, 10.2, 12.3, 14.62, 15.44, 17.2, 19.0]) skirtPatch(m, "dark", d, d + 0.008, d, d + 0.008, 0.95, 0.5, 0.0015);
  });
}

// --- the running gear ---------------------------------------------------------------------

/** A disc on the bogie's right side: facing out over z0..z1. */
function disc(m: MeshBuilder, mat: string, n: number, r: number, u: number, y: number, z0: number, z1: number): void {
  const ring = ngon(n, r, 0, u, y);
  m.sweep(mat, "z", ring, z0, ring, z1);
}

/** The air spring's bellows on the bogie's right side at Factory x `x`: folds of rubber up to the body's plate. */
function bellows(m: MeshBuilder, x: number): void {
  const n = 14;
  const folds: ReadonlyArray<readonly [number, number]> = [[0.68, 0.275], [0.735, 0.31], [0.79, 0.275], [0.845, 0.31], [0.9, 0.275]];
  for (let k = 0; k + 1 < folds.length; k++) {
    const [p, q] = [folds[k]!, folds[k + 1]!];
    m.loft("rubber", ngon(n, p[1], 0, x, 0.97), p[0], ngon(n, q[1], 0, x, 0.97), q[0], false);
  }
  drum(m, "underframe", n, 0.31, x, 0.97, 0.9, 0.96);
}

/**
 * One side of the Astra bogie at Factory x `x` (photos ...-04.jpg, ...-10.jpg): the gull-shaped frame falling
 * from over the wheels to the beam under the air spring, the radius arms from their pivots to the
 * axle boxes under rubber springs, the vertical damper left and the yaw damper right of the
 * spring on its grey body bracket, the magnetic track brake over the rail. `earthed`: the left hub is the
 * coach's outermost, with the bright flange of the earthing brush (photo ...-10.jpg shows the other end's black).
 */
function bogieSide(m: MeshBuilder, x: number, earthed: boolean): void {
  const { wb } = RJ_ASTRA_BOGIE;
  const slab = (mat: string, pts: Pt[], z0: number, z1: number) => { const r = pts.map(([u, y]): Pt => [x + u, y]); m.sweep(mat, "z", r, z0, r, z1); };
  m.scope("frame", () => {
    slab("bogie", [[-0.45, 0.33], [0.45, 0.33], [0.5, 0.7], [-0.5, 0.7]], 0.9, 1.1);
    for (const d of [-1, 1]) {
      slab("bogie", [[d * 0.42, 0.34], [d * 0.7, 0.42], [d * 0.98, 0.66], [d * 0.98, 0.93], [d * 0.86, 0.91], [d * 0.44, 0.7]], 0.99, 1.15);
      slab("bogie", [[d * 0.96, 0.67], [d * 1.45, 0.76], [d * 1.5, 0.87], [d * 1.4, 0.94], [d * 0.96, 0.93]], 0.99, 1.15);
      // the boss of the cross tube, the arm's pivot under it
      plug(m, "bogie", "z", 8, 0.085, x + d * 0.58, 0.62, 1.14, 1.165);
      slab("bogie", [[d * 0.62, 0.55], [d * 0.62, 0.36], [d * 0.9, 0.36], [d * 0.96, 0.62]], 1.0, 1.13);
      disc(m, "underframe", 10, 0.1, x + d * 0.8, 0.45, 1.05, 1.2);
      plug(m, "steel", "z", 6, 0.035, x + d * 0.8, 0.45, 1.19, 1.215);
    }
  });
  m.scope("axle boxes", () => {
    for (const d of [-1, 1]) {
      const u = d * (wb / 2);
      slab("underframe", [[d * 0.76, 0.36], [d * 1.2, 0.33], [d * 1.2, 0.59], [d * 0.78, 0.54]], 1.025, 1.118);
      disc(m, "underframe", 10, 0.155, x + u, 0.455, 0.98, 1.2);
      plug(m, d < 0 && earthed ? "steel" : "bogie", "z", 12, 0.12, x + u, 0.455, 1.19, 1.235);
      plug(m, "dark", "z", 8, d < 0 && earthed ? 0.075 : 0.05, x + u, 0.455, 1.23, 1.245);
      drum(m, "rubber", 10, 0.145, x + u, 1.07, 0.6, 0.78);
    }
  });
  m.scope("air spring", () => {
    drum(m, "underframe", 14, 0.285, x, 0.97, 0.32, 0.681, true);
    bellows(m, x);
  });
  m.scope("dampers", () => {
    m.rod("damper", [x - 0.35, 0.42, 1.26], [x - 0.35, 0.72, 1.26], 0.05, 7);
    m.rod("underframe", [x - 0.35, 0.72, 1.26], [x - 0.35, 0.93, 1.26], 0.034, 6, false);
    for (const y of [0.385, 0.9]) block(m, "bogie", x - 0.4, x - 0.3, y, y + 0.055, 1.12, 1.29);
    m.rod("damper", [x + 0.2, 0.468, 1.26], [x + 0.56, 0.496, 1.26], 0.055, 7);
    m.rod("damper", [x + 0.56, 0.496, 1.26], [x + 0.9, 0.523, 1.26], 0.045, 7, false);
    block(m, "bogie", x + 0.12, x + 0.22, 0.4, 0.56, 1.14, 1.28);
    // the body's bracket holding the yaw damper
    slab("bracket", [[0.7, FOOT], [1.07, FOOT], [1.01, 0.72], [1.0, 0.5], [0.9, 0.5], [0.8, 0.68]], 1.3, 1.325);
    for (const [u, y] of [[-0.35, 0.72], [0.56, 0.496]] as const) block(m, "white", x + u - 0.025, x + u + 0.025, y - 0.02, y + 0.03, 1.3, 1.313);
    // the inscription of the wheelbase on the beam's pod
fan(m, "white", [[x - 0.17, 0.555, 1.258], [x + 0.03, 0.555, 1.258], [x + 0.03, 0.585, 1.258], [x - 0.17, 0.585, 1.258]], [0, 0, 1]);
  });
  m.scope("track brake", () => {
    slab("underframe", [[-0.55, 0.085], [0.55, 0.085], [0.46, 0.2], [-0.46, 0.2]], 0.68, 0.81);
    for (let k = 0; k < 6; k++) fan(m, "damper", [[x - 0.4 + k * 0.14, 0.175, 0.813], [x - 0.385 + k * 0.14, 0.175, 0.813], [x - 0.385 + k * 0.14, 0.1, 0.813], [x - 0.4 + k * 0.14, 0.1, 0.813]], [0, 0, 1]);
    // hung from the beam on its web
    slab("bogie", [[-0.5, 0.14], [0.5, 0.14], [0.7, 0.44], [-0.7, 0.44]], 0.58, 0.67);
  });
}

/** One wheelset at Factory x: disc-braked axle, the treads' flat facets on the rail. */
function wheelset(m: MeshBuilder, x: number): void {
  const { r } = RJ_ASTRA_BOGIE;
  const y = r * Math.cos(Math.PI / 24);
  const axle = ngon(8, 0.085, 0, x, y);
  m.sweep("steel", "z", axle, -1.0, axle, 1.0, false);
  for (const s of [-1, 1]) {
    const wheel = ngon(24, r, Math.PI / 24, x, y);
    const [a, b] = zs(s, 0.665, 0.8);
    m.sweep("steel", "z", wheel, a, wheel, b);
    // the painted web inside the bright tyre
    fan(m, "wheel", ngon(14, r * 0.88, 0, x, y).map(([u, h]): Vec3 => [u, h, s * 0.803]), [0, 0, s]);
    const disc = ngon(10, 0.3, 0, x, y);
    const [e, f] = zs(s, 0.32, 0.4);
    m.sweep("steel", "z", disc, e, disc, f);
  }
}

function astraBogie(c: Coach, xc: number): void {
  const m = c.m;
  const { wb } = RJ_ASTRA_BOGIE;
  const x = c.X(xc);
  m.bogie(() => {
    for (const dx of [-wb / 2, wb / 2])
      m.scope("wheelset", () => wheelset(m, x + dx));
    m.scope("side 1", () => bogieSide(m, x, xc < MID));
    m.scope("side 2", () => m.turned(x, () => bogieSide(m, x, xc > MID)));
    m.scope("cross beams", () => {
      block(m, "bogie", x - 0.4, x + 0.4, 0.36, 0.6, -0.96, 0.96);
      for (const d of [-0.62, 0.62]) block(m, "bogie", x + d - 0.08, x + d + 0.08, 0.5, 0.66, -1.0, 1.0);
      block(m, "underframe", x - 0.22, x + 0.22, 0.6, 0.95, -0.5, 0.5);
    });
  });
}

// --- the roof -----------------------------------------------------------------------------

/** The roof's grooves, the light panels at its ends, the vents (photo ...-01.jpg). */
function roof(m: MeshBuilder): void {
  const full = outline(FOOT);
  /** The outline point `i` moved out by `d` square to the roof. */
  const off = (i: number, d: number): Pt => {
    const [a, b] = [full[Math.max(1, i - 1)]!, full[Math.min(full.length - 2, i + 1)]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [full[i]![0] + ((b[1] - a[1]) / len) * d, full[i]![1] - ((b[0] - a[0]) / len) * d];
  };
  const top = full.map((_, i) => i).filter((i) => full[i]![1] >= EAVE - 1e-6);
  m.scope("light panels", () => {
    for (const [a, b] of [[0.48, 1.52], [L - 1.52, L - 0.48]] as const)
      for (let k = 0; k + 1 < top.length; k++) {
        const [p, q] = [off(top[k]!, 0.002), off(top[k + 1]!, 0.002)];
        fan(m, "roofLight", [[X(a), p[1], p[0]], [X(b), p[1], p[0]], [X(b), q[1], q[0]], [X(a), q[1], q[0]]], [0, p[1] + q[1] - 6, p[0] + q[0]]);
      }
  });
  // lines along the arch at the height y of a facet, on both sides
  const line = (mat: string, y: number, w: number, a: number, b: number) => {
    const i = ARCH.findIndex((p, k) => k + 1 < ARCH.length && p[1] <= y && ARCH[k + 1]![1] > y);
    const [p, q] = [ARCH[i]!, ARCH[i + 1]!];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [uz, uy] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    const f = (y - p[1]) / (q[1] - p[1]);
    const c: Pt = [p[0] + (q[0] - p[0]) * f + uy * 0.0025, y - uz * 0.0025];
    for (const s of [1, -1]) {
      const at = (x: number, t: number): Vec3 => [X(x), c[1] + uy * t, s * (c[0] + uz * t)];
      fan(m, mat, [at(a, -w / 2), at(b, -w / 2), at(b, w / 2), at(a, w / 2)], [0, -uz, s * uy]);
    }
  };
  m.scope("eave grooves", () => { for (const y of [3.17, 3.335, 3.45]) line("rjGroove", y < 3.23 ? 3.24 : y, 0.018, 1.62, L - 1.62); });
  m.scope("roof grooves", () => { for (const y of [3.66, 3.76, 3.87, 3.97, 4.055, 4.118]) line("roofGroove", y, 0.02, 1.56, L - 1.56); });
  m.scope("roof equipment", () => {
    // low aerial domes on the panels, a flat vent box behind each
    for (const s of [1, -1]) {
      const at = (d: number) => X(s > 0 ? d : L - d);
      m.prism("bracket", ngon(12, 0.11, 0, at(1.15), 0), 4.12, 4.185);
      m.prism("dark", ngon(8, 0.06, 0, at(1.15), 0), 4.18, 4.215);
      m.prism("bracket", ngon(10, 0.08, 0, at(1.72), 0), 4.12, 4.18);
      block(m, "bracket", at(2.95) - 0.17, at(2.95) + 0.17, 4.1, 4.205, -0.17, 0.17);
      block(m, "dark", at(2.95) - 0.13, at(2.95) + 0.13, 4.2, 4.215, -0.13, 0.13);
    }
  });
}

/** RegioJet's Astra coach. */
export function regiojetAstraCoach(): MeshBuilder {
  const c = new Coach({ ...PALETTE, damper: { color: "#3a3d41", roughness: 0.4 } }, MID);
  const m = c.m;
  const D = RJ_ASTRA_DOOR;
  const boxes: Box[] = [{ ...D }, { x0: L - D.x1, x1: L - D.x0, y0: D.y0, y1: D.y1 }];
  // the straight body between the rounded ends
  const body: Volume = {
    name: "body",
    section: outline(FOOT),
    plan: [[FULL, HALF], [L - FULL, HALF]],
    bands: [[FOOT, BAND, "rjYellow"], [BAND, BAND_TOP, "grey"], [BAND_TOP, EAVE, "rjYellow"], [EAVE, 4.2, "roof"]],
    openings: [1, -1].flatMap((s) => boxes.map((b) => c.doorOpening(s, b, 0.02))),
  };
  const leaf: Volume = { ...body, bands: [[D.y0, FOOT + 0.01, "doorGrey"], [FOOT + 0.01, BAND, "rjYellow"], [BAND, BAND_TOP, "doorGrey"], [BAND_TOP, 3.4, "rjYellow"]] };
  m.scope("body", () => {
    c.volume(body);
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        RJ_ASTRA_WINDOWS.forEach((w, i) =>
          m.scope(`window ${i + 1}`, () => {
            const b: Box = { x0: w.d0, x1: w.d1, y0: WINDOW_Y[0], y1: WINDOW_Y[1] };
            pane(m, s, b, 0.1, 0.03, 0.004);
            coachWindow(c, s, { x0: b.x0 + 0.03, x1: b.x1 - 0.03, y0: b.y0 + 0.03, y1: b.y1 - 0.03 });
            // the narrow ones' tilting top light
            if (b.x1 - b.x0 < 1) c.sidePanel(body, "frame", s, { x0: b.x0 + 0.02, x1: b.x1 - 0.02, y0: 2.745, y1: 2.77 }, 0.007, 0.002);
          }),
        );
        boxes.forEach((b, i) => {
          // from the nearer end inward: x0 + d at the low end, x1 - d at the high one
          const near = (d0: number, d1: number, y0: number, y1: number): Box => (i === 0 ? { x0: d0, x1: d1, y0, y1 } : { x0: L - d1, x1: L - d0, y0, y1 });
          m.scope(`door ${i + 1}`, () =>
            c.door(leaf, s, b, "bands", {
              seam: 0.02,
              // the leaf steps out and slides toward the coach's middle, along its guide rail
              opens: { kind: "plug", leaves: 1, toward: i === 0 ? "high" : "low" },
              leafWork: () => {
                c.m.scope("window", () => pane(c.m, s, near(DOOR_PANE.x0, DOOR_PANE.x1, DOOR_PANE.y0, DOOR_PANE.y1), 0.12, 0.035, 0.0145));
                c.m.scope("handle", () => {
                  c.sidePanel(body, "rjYellow", s, near(0.52, 0.66, 1.45, 1.68), 0.024, 0.02);
                  c.sidePanel(body, "frame", s, near(0.585, 0.612, 1.53, 1.655), 0.0265, 0.004);
                  c.sidePanel(body, "steel", s, near(1.235, 1.265, 1.575, 1.605), 0.016, 0.01);
                });
              },
            }),
          );
        });
      });
  });
  // one end and one side, then the same turned by 180 degrees
  const end = () => {
    endShell(m);
    m.scope("gangway", () => { gangway(m); endDoor(m); });
    endGear(m);
    cornerMarks(m);
  };
  m.scope("rear end", end);
  m.scope("front end", () => m.turned(0, end));
  const details = () => { sideFittings(m); lettering(m); skirt(m); };
  m.scope("right fittings", details);
  m.scope("left fittings", () => m.turned(0, details));
  roof(m);
  m.scope("underframe", () => {
    block(m, "underframe", X(0.6), X(L - 0.6), 0.85, FOOT + 0.02, -1.24, 1.24);
    // the draw gear's box behind each headstock
    for (const s of [1, -1]) block(m, "dark", Math.min(s * X(0.61), s * X(1.9)), Math.max(s * X(0.61), s * X(1.9)), 0.62, 0.8, -0.7, 0.7);
  });
  m.scope("running gear", () => RJ_ASTRA_BOGIES.forEach((x, i) => m.scope(`bogie ${i + 1}`, () => astraBogie(c, x))));
  return m;
}

// --- from afar ----------------------------------------------------------------------------

/** A box in metres (x along the coach, y up) as the livery coach's native pixels. */
const CANVAS = 4.2;
const M = (x0: number, y0: number, x1: number, y1: number): PxBox => [x0 * 10, (CANVAS - y1) * 10, x1 * 10, (CANVAS - y0) * 10];

/** The coach as the distant model's adapter reads it (`liveryCoachLod`): body, bands, windows, skirt. */
function farSpec(): LiveryCoachSpec {
  const far: Pt[] = [[1.411, FOOT], [1.411, 3.23], [1.241, 3.6], [0.8, 3.99], [0.35, 4.14]];
  const side: LiverySide = {
    windows: RJ_ASTRA_WINDOWS.map((w) => M(w.d0, WINDOW_Y[0], w.d1, WINDOW_Y[1])),
    doors: [],
    numberAt: 104,
  };
  return {
    body: {
      length: L,
      section: [...far, ...[...far].reverse().map(([z, y]): Pt => [-z, y])],
      plan: [[WALL, FLAT], [FULL, HALF], [L - FULL, HALF], [L - WALL, FLAT]],
      top: [[WALL, 3.95], [FULL, 4.14], [L - FULL, 4.14], [L - WALL, 3.95]],
      bogies: RJ_ASTRA_BOGIES,
      canvas: CANVAS,
    },
    palette: PALETTE,
    bands: [[FOOT, BAND, "rjYellow"], [BAND, BAND_TOP, "grey"], [BAND_TOP, EAVE, "rjYellow"], [EAVE, 4.2, "roof"]],
    endPaint: "grey",
    endDoor: "rjYellow",
    end: { gangway: [7, 7, 23, 30], door: [9, 9, 21, 30], doorWindows: [], lampY: 1.98, lampZ: 0.95 },
    number: RJ_ASTRA_NUMBER,
    numberMat: "marking",
    numberY: 1.0,
    vents: [],
    ventMat: "steel",
    underframe: [],
    skirt: { x0: 5.0, x1: L - 5.0, mat: "skirt" },
    steps: "plug",
    entrances: { rear: true, front: true },
    handrails: [],
    right: side,
    left: side,
  };
}

/** The coach from afar (docs/models/lod.md): the livery coach adapter of lodTrams.ts. */
export function regiojetAstraCoachLod(): MeshBuilder {
  return liveryCoachLod(farSpec());
}

/** The stencilled figures (photos ...-07.jpg, ...-08.jpg): 46 t empty, 200 km/h. */
const GAME: GameProperties = { weight: 46, power: 0, maxspeed: 200, accel: null };

export const REGIOJET_ASTRA_COACH: ProceduralDesign = {
  id: "proc-vehicle-regiojet-astra-coach",
  title: "RegioJet Astra Coach",
  build: regiojetAstraCoach,
  buildLod: regiojetAstraCoachLod,
  game: GAME,
  catalog: COACH_CATALOG,
  references: "regiojet-astra-coach",
};
