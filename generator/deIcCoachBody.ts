// The DB Intercity coaches' drawing (deIcCoach.ts says which coach each value of `unit` is): the
// Avmz 111/109 compartment coach (UIC-X) and the Bpmz 291/294 open coach (UIC-Z), one body shell,
// one end and one bogie, each with its own doors, windows, steps, roof and marks.
//
// Measured with cameras solved over the photographs in assets/db-ic-coach (d = metres along the
// coach from the reader's left buffer face, y over the rail, z off the centre line):
//   end (photo-bpmz-basel-end.jpg, camera over the buffers, the body's width and the crown): the wall 0.15
//     behind the buffer faces, dark grey to 1.16 off the centre, down to 1.19; rubber tubes 0.57 - 0.85 off
//     the centre, up to 3.12 under the roller (3.12 - 3.38, 0.9 half long, its ends slanted); lamps 0.17
//     across in a 0.28 ring at 2.05, 0.95 off the centre; the bridge plate up to 1.70; buffer plates
//     0.60 - 1.21 off the centre, 0.89 - 1.245 high
//   heights, alike on both coaches (TEE, Stralsund, Berlin and the 1987 side view): window frames 2.01 -
//     3.01, the red band 1.41 - 1.68, the side's foot 1.00, TEE's colour edge 1.967, its beige line 1.19 -
//     1.245, its gutter 3.12, the white up to 3.36 on the roof's shoulder, the skirt's foot 0.58
//   Avmz (TEE camera; Berlin and Harburg by the windows' pitch): door 0.32 - 1.32, small window 1.69 -
//     2.55, nine windows of 1.43 at 2.322 (published), the skirt from 4.98 (head) and 5.18 (foot)
//   Bpmz (Stralsund and the 1987 view): door 0.91 - 1.85 behind a black strip, down to 0.74, toilet window
//     1.99 - 2.87, narrow window 3.80 - 4.70, nine windows of 1.455 at 1.85, logo 3.14 - 3.49, the air
//     grille at the other end 3.2 - 3.9, the wide grille of the other side under the middle window
//   bogie (photo-bpmz-basel-bogie.jpg, Minden-Deutz MD 36): an I-beam frame 0.70 - 0.93, two coils and an
//     upright damper at every axle box, leaf blades from the box to the frame's end posts and their drums
// The right side (+Z) is the reader's side with the DB logo at its left end (the Avmz's compartments),
// the left side the other one (its corridor). Both ends are alike, one drawn, then turned.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side as zs } from "./vehicleParts.ts";
import { Coach, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { coachWindow } from "./coachCabin.ts";
import { letters } from "./letters.ts";

/** Length over buffers, half of it, and the body's half width, m. */
const L = 26.4;
const MID = L / 2;
const HALF = 1.4125;
/** The end wall behind the buffer faces, where its corners reach the full section, its flat part's half width and its foot. */
const WALL = 0.15;
const FULL: Record<IcUnit, number> = { avmz: 0.3, bpmz: 0.45 };
const FLAT = 1.16;
const WALL_FOOT = 1.19;
/** The foot of the sides, the seam under the roof. */
const FOOT = 1.0;
const SEAM = 3.1;
/** The window frames' sill and head. */
export const IC_ROW: Pt = [2.01, 3.01];
/** Intercity's red band. */
export const IC_RED: Pt = [1.41, 1.68];
/** The bogie centres (19.0 m apart), its wheelbase and wheel radius. */
export const IC_BOGIES: readonly [number, number] = [3.7, 22.7];
const WB = 2.5;
const R = 0.475;

/** The right half of the roof from the upright side to the crown: [z, y]. */
const ARCH: readonly Pt[] = [[1.4125, SEAM], [1.396, 3.2], [1.362, 3.31], [1.338, 3.36], [1.305, 3.43], [1.225, 3.545], [1.12, 3.65], [0.985, 3.755], [0.82, 3.85], [0.62, 3.935], [0.38, 4.005], [0.17, 4.04], [0, 4.05]];
/** The body's outline over its foot y0: right side up, over the roof, left side down. */
export const icOutline = (y0: number): Pt[] => [[HALF, y0], ...ARCH, ...ARCH.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y]), [-HALF, y0]];

export type IcUnit = "avmz" | "bpmz";

/** What a livery paints: materials by name (deIcCoach.ts gives their colours). */
export interface IcPaint {
  /** The sides' bands from the foot to the roof. */
  bands: Array<[number, number, string]>;
  /** Refurbished (Intercity since 2001): the ends painted `endGrey` with the hood, windows without drop lights. */
  modern: boolean;
  /** The end door's paint. */
  endDoor: string;
  roof: string;
  skirt: string;
  /** The windows' frame and the rubber round it (none: a ring in the body's own colour). */
  frame: string;
  rim: string;
  mark: string;
  number: string;
}

interface Layout {
  /** The entrance: the leaf d0..d1, its foot and head, its pane, the way it opens. */
  door: Box;
  pane: Box;
  /** The windows from the near end: the small one by the door (a toilet, frosted), a narrow one, the wide ones. */
  small: Pt;
  narrow: Pt | null;
  wide: Pt[];
  /** The class sign's place. */
  sign: Pt;
  logo: number;
  /** Where the band is cut round the logo. */
  gap: Pt;
  /** The skirt's head and foot at its near end. */
  skirt: Pt;
  number: number;
}

const row = (pitch: number, w: number): Pt[] => Array.from({ length: 9 }, (_, k): Pt => [MID + (k - 4) * pitch - w / 2, MID + (k - 4) * pitch + w / 2]);

export const IC_LAYOUT: Record<IcUnit, Layout> = {
  avmz: {
    door: { x0: 0.323, x1: 1.316, y0: 1.2, y1: 3.04 }, pane: { x0: 0.715, x1: 1.175, y0: 2.0, y1: 2.97 },
    small: [1.69, 2.55], narrow: null, wide: row(2.322, 1.43), sign: [2.67, 2.98], logo: 2.85, gap: [2.52, 3.18], skirt: [4.98, 5.2], number: 8.72,
  },
  bpmz: {
    door: { x0: 0.91, x1: 1.85, y0: 0.74, y1: 3.05 }, pane: { x0: 1.06, x1: 1.68, y0: 1.97, y1: 2.89 },
    small: [1.99, 2.87], narrow: [3.8, 4.7], wide: row(1.85, 1.455), sign: [3.2, 3.45], logo: 3.31, gap: [2.99, 3.63], skirt: [5.15, 5.36], number: 8.9,
  },
};

/** Factory x of the distance d from the reader's left end (right side; the left is drawn turned). */
const X = (d: number): number => d - MID;
const mirror = ([a, b]: Pt): Pt => [L - b, L - a];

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
      if (!ring.some((p) => sign * (p[axis]! - h) > 1e-7)) continue;
      for (let k = 1; k + 1 < ring.length; k++) out.push([ring[0]!, ring[k]!, ring[k + 1]!]);
    }
  }
  return out;
}

/** A flat polygon as a fan of triangles facing `n`. */
export function fan(m: MeshBuilder, mat: string, pts: readonly Vec3[], n: Vec3): void {
  const out: Vec3[] = [];
  for (let k = 1; k + 1 < pts.length; k++) out.push(pts[0]!, pts[k]!, pts[k + 1]!);
  m.facets(mat, out, n);
}

/** A flat ring between two outlines of as many points. */
export function ringFace(m: MeshBuilder, mat: string, outer: readonly Vec3[], inner: readonly Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let k = 0; k < outer.length; k++) {
    const j = (k + 1) % outer.length;
    pts.push(outer[k]!, outer[j]!, inner[j]!, outer[k]!, inner[j]!, inner[k]!);
  }
  m.facets(mat, pts, n);
}

/** A disc standing out of another part along x or z: its rim and the face at `a1`. */
export function plug(m: MeshBuilder, mat: string, axis: "x" | "z", n: number, r: number, u: number, y: number, a0: number, a1: number): void {
  const ring = ngon(n, r, Math.PI / n, u, y);
  m.sweep(mat, axis, ring, a0, ring, a1, false);
  const out = Math.sign(a1 - a0);
  if (axis === "z") fan(m, mat, ring.map(([x, h]): Vec3 => [x, h, a1]), [0, 0, out]);
  else fan(m, mat, ring.map(([z, h]): Vec3 => [a1, h, z]), [out, 0, 0]);
}

/** A box with its corners rounded by `r` in `n` steps, counter-clockwise. */
export function rounded(b: Box, r: number, n = 2): Pt[] {
  const corners: ReadonlyArray<readonly [number, number, number]> = [[b.x1 - r, b.y0 + r, -0.5], [b.x1 - r, b.y1 - r, 0], [b.x0 + r, b.y1 - r, 0.5], [b.x0 + r, b.y0 + r, 1]];
  return corners.flatMap(([cx, cy, a0]) => Array.from({ length: n + 1 }, (_, k): Pt => {
    const a = Math.PI * (a0 + k / (2 * n));
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  }));
}

export const inset = (b: Box, e: number): Box => ({ x0: b.x0 + e, x1: b.x1 - e, y0: b.y0 + e, y1: b.y1 - e });

/** A box between two distances from the reader's left end, whichever way they run. */
export const across = (m: MeshBuilder, mat: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(a, b), Math.max(a, b), y0, y1, z0, z1);

/** A pipe through `pts`. */
export function pipe(m: MeshBuilder, mat: string, r: number, pts: readonly Vec3[], n = 5): void {
  for (let k = 0; k + 1 < pts.length; k++) m.rod(mat, pts[k]!, pts[k + 1]!, r, n, k === 0 || k + 2 === pts.length);
}

// --- the end ------------------------------------------------------------------------------

/** The facets of the rounded corners and the hood. */
const END_STEPS = 3;

/** The roof falls to its end over this length, by HOOD_DROP at the wall (the TEE and Stralsund photographs' silhouettes). */
const HOOD = 1.35;
const HOOD_DROP = 0.25;

/** The outline over y0 at the distance d, its roof lowered above `base`. */
function hoodRing(d: number, base: number, y0: number): Pt[] {
  const t = Math.max(0, (HOOD - d) / (HOOD - WALL));
  const k = 1 - (HOOD_DROP * (1 - Math.sqrt(1 - 0.96 * t * t))) / (0.8 * (4.05 - base));
  return icOutline(y0).map(([z, y]): Pt => [z, y > base ? base + (y - base) * k : y]);
}

/** The outline of the rounded end at step a (0 the full section, 1 the wall): its d and its ring. */
function endRing(full: number, base: number, a: number): { d: number; ring: Pt[] } {
  const t = (a * Math.PI) / 2;
  const back = 1 - Math.cos(t);
  const kz = 1 - (back * (HALF - FLAT)) / HALF;
  const d = full - (full - WALL) * Math.sin(t);
  return { d, ring: hoodRing(d, base, WALL_FOOT).map(([z, y]): Pt => [z * kz, y]) };
}

/** A point on the rounded corner of the right side, a along it (0 the side, 1 the wall), `proud` off it. */
export function cornerPoint(full: number, a: number, y: number, proud: number): Vec3 {
  const t = (a * Math.PI) / 2;
  return [X(full - (full - WALL) * Math.sin(t) - proud * Math.sin(t)), y, HALF - (HALF - FLAT) * (1 - Math.cos(t)) + proud * Math.cos(t)];
}

/** The doorway in the end wall: half width, sill and head. */
export const RECESS = { half: 0.5, y0: 1.26, y1: 3.06 } as const;

const bandAt = (p: IcPaint, y: number): string => p.bands.find(([a, b]) => y >= a && y < b)?.[2] ?? p.roof;

/** The rounded shell of the end: the wall round its doorway, the corners, the roof's hood. */
export function endShell(m: MeshBuilder, full: number, p: IcPaint): void {
  const strips: Tri[] = [];
  const base = p.bands[p.bands.length - 1]![0];
  const rings = Array.from({ length: END_STEPS + 1 }, (_, k) => endRing(full, base, k / END_STEPS));
  const at = (r: { d: number; ring: Pt[] }, j: number): Vec3 => [X(r.d), r.ring[j]![1], r.ring[j]![0]];
  for (let k = 0; k < END_STEPS; k++) {
    const [a, b] = [rings[k]!, rings[k + 1]!];
    for (let i = 0; i + 1 < a.ring.length; i++) strips.push([at(a, i), at(a, i + 1), at(b, i + 1)], [at(a, i), at(b, i + 1), at(b, i)]);
  }
  // the roof's fall before the corners
  const falls = [HOOD, 0.9, full].map((d) => ({ d, ring: hoodRing(d, base, base).filter(([, y]) => y >= base) }));
  for (let k = 0; k + 1 < falls.length; k++) {
    const [a, b] = [falls[k]!, falls[k + 1]!];
    for (let i = 1; i + 2 < a.ring.length; i++) strips.push([at(a, i), at(a, i + 1), at(b, i + 1)], [at(a, i), at(b, i + 1), at(b, i)]);
  }
  const ring = rings[END_STEPS]!.ring;
  // the wall beside the doorway, over it and under its sill
  const wall: Tri[] = [];
  const flat = (pts: readonly Pt[]) => {
    for (let k = 1; k + 1 < pts.length; k++) wall.push([pts[0]!, pts[k]!, pts[k + 1]!].map(([z, y]): Vec3 => [X(WALL), y, z]) as unknown as Tri);
  };
  const h = RECESS.half;
  const k = ring.findIndex(([z]) => z < h);
  const [u, v] = [ring[k - 1]!, ring[k]!];
  const cut = u[1] + ((v[1] - u[1]) * (u[0] - h)) / (u[0] - v[0]);
  for (const s of [1, -1]) flat([[h, WALL_FOOT] as Pt, ...ring.slice(0, k), [h, cut] as Pt].map(([z, y]): Pt => [s * z, y]));
  flat([[0, RECESS.y1], [h, RECESS.y1], [h, cut], ...ring.slice(k, ring.length - k), [-h, cut], [-h, RECESS.y1]]);
  flat([[-h, WALL_FOOT], [h, WALL_FOOT], [h, RECESS.y0], [-h, RECESS.y0]]);
  const paint = new Map<string, Vec3[]>();
  const lay = (tris: readonly Tri[], isWall: boolean) => {
    let cutUp = tris.slice();
    for (const [, top] of p.bands) if (top < 4) cutUp = split(cutUp, 1, top);
    for (const t of cutUp) {
      const y = (t[0][1] + t[1][1] + t[2][1]) / 3;
      const mat = p.modern && isWall ? "endGrey" : bandAt(p, y);
      if (!paint.has(mat)) paint.set(mat, []);
      paint.get(mat)!.push(...t);
    }
  };
  lay(strips, false);
  lay(wall, true);
  m.scope("shell", () => {
    for (const [mat, pts] of paint)
      for (let i = 0; i + 2 < pts.length; i += 3) {
        const t = [pts[i]!, pts[i + 1]!, pts[i + 2]!];
        const g: Vec3 = [(t[0]![0] + t[1]![0] + t[2]![0]) / 3, (t[0]![1] + t[1]![1] + t[2]![1]) / 3, (t[0]![2] + t[1]![2] + t[2]![2]) / 3];
        const onWall = t.every((q) => Math.abs(q[0] - X(WALL)) < 1e-6);
        m.facets(mat, t, onWall ? [-1, 0, 0] : [g[0] - X(1.0), g[1] - Math.min(g[1], 2.9), g[2]]);
      }
    // its underside, back to the straight body
    for (let j = 0; j < END_STEPS; j++) {
      const [a, b] = [rings[j]!, rings[j + 1]!];
      const [za, zb] = [a.ring[0]![0], b.ring[0]![0]];
      fan(m, "dark", [[X(a.d), WALL_FOOT, za], [X(b.d), WALL_FOOT, zb], [X(b.d), WALL_FOOT, -zb], [X(a.d), WALL_FOOT, -za]], [0, -1, 0]);
    }
    // the seam between the wall and the hood
    if (p.modern) for (const s of [-1, 1]) { const [a, b] = zs(s, 0.9, 1.14); fan(m, "dark", [[X(WALL - 0.002), SEAM - 0.004, a], [X(WALL - 0.002), SEAM - 0.004, b], [X(WALL - 0.002), SEAM + 0.004, b], [X(WALL - 0.002), SEAM + 0.004, a]], [-1, 0, 0]); }
  });
}

/** The end door in its recess (before the straight body's closed end) and the bridge plate raised before it. */
export function endDoor(m: MeshBuilder, full: number, p: IcPaint): void {
  const { half, y0, y1 } = RECESS;
  const back = Math.min(0.38, full - 0.012);
  const [xa, xb] = [X(WALL), X(back)];
  m.scope("doorway", () => {
    for (const s of [-1, 1]) fan(m, "dark", [[xa, y0, s * half], [xb, y0, s * half], [xb, y1, s * half], [xa, y1, s * half]], [0, 0, -s]);
    fan(m, "dark", [[xa, y1, -half], [xb, y1, -half], [xb, y1, half], [xa, y1, half]], [0, -1, 0]);
    fan(m, "steelDark", [[xa, y0, -half], [xb, y0, -half], [xb, y0, half], [xa, y0, half]], [0, 1, 0]);
  });
  m.scope("end door", () => {
    const flat = (mat: string, pts: readonly Pt[], proud: number) => fan(m, mat, pts.map(([z, y]): Vec3 => [xb - proud, y, z]), [-1, 0, 0]);
    const box = (z0: number, z1: number, a: number, b: number): Pt[] => [[z0, a], [z1, a], [z1, b], [z0, b]];
    flat(p.endDoor, box(-half, half, y0, y1), 0);
    flat("dark", box(-0.03, 0.03, y0 + 0.02, 3.02), 0.006);
    for (const s of [-1, 1]) {
      const [a, b] = zs(s, 0.075, 0.43);
      m.scope(s > 0 ? "window 1" : "window 2", () => {
        m.scope("frame", () => flat("rubber", rounded({ x0: a, x1: b, y0: 2.2, y1: 2.97 }, 0.05), 0.006));
        m.scope("glass", () => flat("glass", rounded({ x0: a + 0.025, x1: b - 0.025, y0: 2.225, y1: 2.945 }, 0.04), 0.01));
      });
      m.rod("steel", [xb - 0.035, 2.42, s * 0.055], [xb - 0.035, 2.62, s * 0.055], 0.012, 5);
    }
  });
  m.scope("bridge plate", () => {
    const plate: Pt[] = [[-0.47, 1.27], [0.47, 1.27], [0.47, 1.65], [0.42, 1.7], [-0.42, 1.7], [-0.47, 1.65]];
    m.slab("plate", plate.map(([z, y]): Vec3 => [X(0.13) + (y - 1.27) * 0.05, y, z]), [0.014, 0, 0]);
    across(m, "steelDark", X(0.09), X(0.36), 1.2, 1.255, -0.52, 0.52);
    m.rod("steelDark", [X(0.115), 1.275, -0.47], [X(0.115), 1.275, 0.47], 0.018, 6);
    for (const z of [-0.33, 0.33]) across(m, "steelDark", X(0.09), X(0.12), 1.24, 1.34, z - 0.025, z + 0.025);
  });
}

/** The gangway's rubber, close to the wall: two upright tubes under the roller, the frame's lip behind them. */
export function gangway(m: MeshBuilder): void {
  const n = 14;
  const on = (a: number, rx: number, rz: number): Pt => [rx * Math.cos((a / n) * 2 * Math.PI), rz * Math.sin((a / n) * 2 * Math.PI)];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "tube 1" : "tube 2", () => {
      const ring = (y: number): Vec3[] => Array.from({ length: n }, (_, k): Vec3 => { const q = on(k, 0.12, 0.135); return [X(0.15) + q[0], y, s * 0.71 + q[1]]; });
      const [lo, hi] = [ring(1.27), ring(3.2)];
      for (let k = 0; k < n; k++) {
        const j = (k + 1) % n;
        m.facets("bellows", [lo[k]!, lo[j]!, hi[j]!, lo[k]!, hi[j]!, hi[k]!], [(lo[k]![0] + lo[j]![0]) / 2 - X(0.15), 0, (lo[k]![2] + lo[j]![2]) / 2 - s * 0.71]);
      }
      fan(m, "dark", lo, [0, -1, 0]);
      across(m, "rubber", X(0.05), X(WALL + 0.01), 1.27, 3.08, ...zs(s, 0.505, 0.57));
    });
  m.scope("roller", () => {
    // the lying tube, its ends cut under a slant, open as the photographs show them
    const [yc, r] = [3.225, 0.115];
    const at = (k: number, s: number): Vec3 => { const q = on(k, r, r); return [X(0.135) + q[0], yc + q[1], s * (0.9 - 0.55 * (q[1] + r))]; };
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const mid = on(k + 0.5, 1, 1);
      m.facets("bellows", [at(k, -1), at(j, -1), at(j, 1), at(k, -1), at(j, 1), at(k, 1)], [mid[0], mid[1], 0]);
    }
    for (const s of [-1, 1]) fan(m, "dark", Array.from({ length: n }, (_, k) => at(k, s)), [0, 0.5, s]);
    // the gutter along its top
    across(m, "rubber", X(0.06), X(WALL + 0.02), 3.325, 3.365, -0.74, 0.74);
    across(m, "rubber", X(0.05), X(WALL + 0.01), 3.066, 3.13, -0.6, 0.6);
  });
}

/** Lamps, buffers, draw gear, hoses and the train line's cable. */
function endGear(m: MeshBuilder, full: number, p: IcPaint): void {
  tailLamps(m);
  drawGear(m);
  cornerMarks(m, full, p);
}

/** The two tail lamps on the end wall. */
export function tailLamps(m: MeshBuilder): void {
  m.scope("tail lamps", () => {
    for (const [i, z] of [-0.99, 0.99].entries())
      m.scope(`lamp ${i + 1}`, () => {
        plug(m, "lampRing", "x", 14, 0.14, z, 2.05, X(WALL + 0.01), X(WALL - 0.014));
        fan(m, "dark", ngon(14, 0.105, 0, z, 2.05).map(([a, b]): Vec3 => [X(WALL - 0.018), b, a]), [-1, 0, 0]);
        plug(m, "tailLens", "x", 12, 0.083, z, 2.05, X(WALL - 0.016), X(WALL - 0.032));
      });
    for (const z of [-1.05, 1.05]) across(m, "lampRing", X(WALL - 0.05), X(WALL + 0.01), 1.73, 1.79, z - 0.035, z + 0.035);
  });
}

/** The headstock, the buffers, the screw coupling, the hoses and the train line's cable. */
export function drawGear(m: MeshBuilder): void {
  m.scope("headstock", () => {
    across(m, "underframe", X(0.32), X(0.62), 0.76, WALL_FOOT + 0.02, -1.2, 1.2);
    across(m, "dark", X(0.22), X(0.325), 0.86, 1.17, -0.5, 0.5);
    // the plates slanting down from the wall to the buffer stocks
    for (const s of [-1, 1]) {
      const web: Pt[] = [[X(0.22), WALL_FOOT + 0.01], [X(0.34), WALL_FOOT + 0.01], [X(0.34), 0.8], [X(0.3), 0.8]];
      m.sweep("underframe", "z", web, s * 0.62, web, s * 0.66);
    }
  });
  m.scope("buffers", () => {
    for (const [i, s] of [-1, 1].entries())
      m.scope(`buffer ${i + 1}`, () => {
        const plate: Pt[] = [[0.6, 0.905], [0.635, 0.89], [1.16, 0.89], [1.21, 0.94], [1.21, 1.18], [1.15, 1.245], [0.73, 1.245], [0.69, 1.22]];
        const ring = plate.map(([z, y]): Pt => [s * z, y]);
        m.sweep("bufferPlate", "x", ring, X(0.002), ring, X(0.045));
        // the smear of grease round the worn middle
        const worn = (k: number) => ngon(12, 0.15, 0, 0, 0).map(([a, b]): Vec3 => [X(0), 1.065 + b * 0.8 * k, s * 0.915 + a * 1.18 * k]);
        ringFace(m, "grease", worn(1), worn(0.84), [-1, 0, 0]);
        const rod = ngon(8, 0.105, 0, s * 0.875, 1.05);
        m.sweep("underframe", "x", rod, X(0.04), rod, X(0.2), false);
        plug(m, "underframe", "x", 9, 0.14, s * 0.875, 1.05, X(0.34), X(0.17));
      });
  });
  m.scope("coupling", () => {
    const hook: Pt[] = [[X(0.06), 1.1], [X(0.1), 1.13], [X(0.24), 1.11], [X(0.24), 0.97], [X(0.12), 0.95], [X(0.07), 1.0]];
    m.sweep("underframe", "z", hook, -0.03, hook, 0.03);
    for (const z of [-0.06, 0.06]) m.rod("coupler", [X(0.12), 1.06, z], [X(0.13), 0.72, z * 1.25], 0.017, 6);
    m.rod("coupler", [X(0.12), 1.06, -0.085], [X(0.12), 1.06, 0.085], 0.03, 6);
    m.rod("coupler", [X(0.13), 0.72, -0.1], [X(0.13), 0.72, 0.1], 0.028, 6);
    m.rod("underframe", [X(0.13), 0.73, 0], [X(0.14), 0.5, 0], 0.03, 6);
    m.rod("coupler", [X(0.14), 0.5, 0], [X(0.12), 0.34, 0.01], 0.01, 6);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1])
      for (const [k, z] of [0.33, 0.43].entries()) {
        pipe(m, "rubber", 0.026, [[X(0.2), 0.95, s * z], [X(0.12), 0.8, s * (z + 0.015)], [X(0.14), 0.53, s * (z + 0.02)], [X(0.33), 0.47 + k * 0.03, s * z]]);
        across(m, "underframe", X(0.16), X(0.33), 0.92, 0.99, s * z - 0.03, s * z + 0.03);
        m.rod("cock", [X(0.15), 0.96, s * (z + (k ? 0.04 : -0.04))], [X(0.13), 1.09, s * (z + (k ? 0.05 : -0.055))], 0.011, 5);
      }
    // the train line at the reader's left corner: its socket under the warning sign, the cable bowed back
    m.rod("dark", [X(0.24), 1.43, 1.34], [X(0.22), 1.24, 1.335], 0.05, 8);
    pipe(m, "rubber", 0.027, [[X(0.22), 1.26, 1.335], [X(0.18), 0.98, 1.33], [X(0.17), 0.7, 1.26], [X(0.2), 0.53, 1.12], [X(0.25), 0.56, 0.98], [X(0.33), 0.78, 0.92]]);
  });
}

/** The high voltage sign on the rounded corner and the bay under it. */
export function cornerMarks(m: MeshBuilder, full: number, p: Pick<IcPaint, "modern">): void {
  m.scope("corner marks", () => {
    // the high voltage sign, and the bay the cable comes out of (Intercity: open under the red band)
    const y = p.modern ? 1.5 : 1.52;
    const k = 1 / 0.45;
    const at = (u: number, v: number, proud: number): Vec3 => cornerPoint(full, 0.45 - u * k, y + v, proud);
    m.facets("signYellow", [at(-0.07, -0.02, 0.002), at(0, -0.02, 0.007), at(0, 0.115, 0.007), at(0, -0.02, 0.007), at(0.07, -0.02, 0.002), at(0, 0.115, 0.007)], [-1, 0, 1]);
    m.facets("signYellow", [at(-0.075, -0.075, 0.002), at(0, -0.075, 0.007), at(0, -0.032, 0.007), at(-0.075, -0.075, 0.002), at(0, -0.032, 0.007), at(-0.075, -0.032, 0.002), at(0, -0.075, 0.007), at(0.075, -0.075, 0.002), at(0.075, -0.032, 0.002), at(0, -0.075, 0.007), at(0.075, -0.032, 0.002), at(0, -0.032, 0.007)], [-1, 0, 1]);
    m.facets("dark", [at(0.012, 0.075, 0.011), at(-0.022, 0.028, 0.011), at(0.004, 0.028, 0.011), at(-0.004, 0.034, 0.011), at(0.022, 0.034, 0.011), at(-0.012, -0.008, 0.011)], [-1, 0, 1]);
    const bay: Pt = [0.25, 0.8];
    for (let j = 0; j < 3; j++) {
      const [a, b] = [bay[0] + ((bay[1] - bay[0]) * j) / 3, bay[0] + ((bay[1] - bay[0]) * (j + 1)) / 3];
      m.facets("bay", [cornerPoint(full, a, 1.2, 0.006), cornerPoint(full, b, 1.2, 0.006), cornerPoint(full, b, 1.405, 0.006), cornerPoint(full, a, 1.2, 0.006), cornerPoint(full, b, 1.405, 0.006), cornerPoint(full, a, 1.405, 0.006)], [-1, 0, 1]);
    }
  });
}

// --- the side -----------------------------------------------------------------------------

/** A flat rectangle on the right side, `proud` metres off the skin (no walls). */
export function patch(m: MeshBuilder, mat: string, d0: number, d1: number, y0: number, y1: number, proud: number): void {
  const z = HALF + proud;
  fan(m, mat, [[X(d0), y0, z], [X(d1), y0, z], [X(d1), y1, z], [X(d0), y1, z]], [0, 0, 1]);
}

/** A thin outline round a box on the right side. */
function outlineOf(m: MeshBuilder, mat: string, b: Box, r: number, t: number, proud: number): void {
  const at = (q: Pt): Vec3 => [X(q[0]), q[1], HALF + proud];
  ringFace(m, mat, rounded(b, r).map(at), rounded(inset(b, t), Math.max(0.004, r - t)).map(at), [0, 0, 1]);
}

/** Text on the right side: its left edge at d, baseline y, cap height h. */
export function text(m: MeshBuilder, mat: string, str: string, d: number, y: number, h: number, width = 0.6, weight = 0.14, proud = 0.005): void {
  m.facets(mat, letters(str, X(d), y, h, false, { width, weight, gap: 0.16 }).map(([u, v]): Vec3 => [u, v, HALF + proud]), [0, 0, 1]);
}

/**
 * A pane flush with side s: the rubber rim, the frame's ring and the glass, a few millimetres off the
 * skin without walls; `bar` the lower edge of a drop light's rail across it.
 */
export function pane(m: MeshBuilder, s: number, b: Box, r: number, p: { rim: string; frame: string }, glass: string, proud: number, bar?: number): void {
  const at = (q: Pt): Vec3 => [X(q[0]), q[1], s * (HALF + proud)];
  const n: Vec3 = [0, 0, s];
  const [o, f, g] = [rounded(b, r), rounded(inset(b, 0.018), r - 0.012), rounded(inset(b, 0.052), r - 0.036)];
  m.scope("frame", () => {
    ringFace(m, p.rim, o.map(at), f.map(at), n);
    ringFace(m, p.frame, f.map(at), g.map(at), n);
    if (bar !== undefined) fan(m, glass === "frosted" ? "seam" : p.frame, [[b.x0 + 0.05, bar], [b.x1 - 0.05, bar], [b.x1 - 0.05, bar + 0.036], [b.x0 + 0.05, bar + 0.036]].map(([x, y]): Vec3 => [X(x!), y!, s * (HALF + proud + 0.004)]), n);
  });
  m.scope("glass", () => fan(m, glass, g.map(at), n));
}

/** The DB logo: letters in a frame, `h` high about (d, y); the older one with a thinner frame. */
export function dbLogo(m: MeshBuilder, mat: string, ground: string | null, d: number, y: number, h: number): void {
  const w = h * 1.22;
  const b: Box = { x0: d - w / 2, x1: d + w / 2, y0: y - h / 2, y1: y + h / 2 };
  if (ground) { const z = HALF + 0.004; fan(m, ground, rounded(b, h * 0.14).map(([x, v]): Vec3 => [X(x), v, z]), [0, 0, 1]); }
  outlineOf(m, mat, b, h * 0.16, h * 0.085, 0.006);
  const lh = h * 0.56;
  text(m, mat, "DB", d - lh * 0.79, y - lh / 2, lh, 0.7, 0.22, 0.006);
}

/** The lettering and signs of one side. */
function marks(m: MeshBuilder, unit: IcUnit, p: IcPaint, reader: "logo" | "other"): void {
  const y = IC_LAYOUT[unit];
  const cls = unit === "avmz" ? "1" : "2";
  // the emblem over the number, near the middle; beside the open coach's wide grille on the other side (a guess)
  const mid = unit === "bpmz" && reader === "other" ? 11.1 : MID - 0.17;
  m.scope("class signs", () => {
    if (p.modern)
      for (const [a, b] of [y.sign, mirror(y.sign)]) {
        // a slim panel's outline, the numeral over a line, the seat numbers' box at its foot
        outlineOf(m, "mark", { x0: a, x1: b, y0: 2.12, y1: 2.87 }, 0.004, 0.008, 0.003);
        text(m, "mark", cls, (a + b) / 2 - 0.07, 2.57, 0.26, 0.55, 0.15);
        patch(m, "mark", a + 0.02, b - 0.02, 2.53, 2.538, 0.003);
        patch(m, "mark", a + 0.02, b - 0.02, 2.215, 2.223, 0.003);
        outlineOf(m, "mark", { x0: a + 0.04, x1: a + 0.12, y0: 2.4, y1: 2.5 }, 0.004, 0.008, 0.003);
        for (const [e, f] of [[0.05, 0.07], [0.1, 0.13], [0.16, 0.2]] as const) patch(m, "mark", a + e, a + f, 2.15, 2.19, 0.003);
      }
    else
      // the Avmz's compartment side: between door and toilet window; else past the small window
      for (const d of unit === "avmz" && reader === "logo" ? [1.505, L - 1.505] : [(y.sign[0] + y.sign[1]) / 2, L - (y.sign[0] + y.sign[1]) / 2]) {
        text(m, "classMark", cls, d - 0.055, 2.53, 0.2, 0.55, 0.16);
        patch(m, "smokeRed", d - 0.075, d + 0.075, 2.44, 2.48, 0.004);
      }
  });
  if (p.modern) {
    m.scope("logo", () => {
      patch(m, "white", y.gap[0], y.gap[1], IC_RED[0] - 0.004, IC_RED[1] + 0.004, 0.002);
      dbLogo(m, "icRed", null, y.logo, 1.545, 0.285);
      // DB BAHN on the door leaf's place is drawn with the leaf
    });
    m.scope("seams", () => {
      const from = y.door.x1 + 0.03;
      patch(m, "seam", from, L - from, 1.16, 1.166, 0.0015);
      patch(m, "seam", FULL[unit] + 0.01, L - FULL[unit] - 0.01, SEAM - 0.02, SEAM - 0.013, 0.0015);
    });
  } else
    m.scope("emblem", () => dbLogo(m, p.mark, null, mid, 1.72, 0.29));
  m.scope("running number", () => {
    if (p.modern) {
      const t = `D-DB ${p.number} ${unit.toUpperCase()}`;
      text(m, "mark", t, y.number, 1.05, 0.075, 0.56, 0.13);
      frames(m, "mark", y.number + 1.76, 1.04, [0.5, 0.12, 0.12, 0.12, 0.12]);
      patch(m, "mark", y.number + 1.8, y.number + 2.0, 1.08, 1.1, 0.0035);
      patch(m, "mark", 13.4, 13.75, 1.06, 1.068, 0.003);
      frames(m, "mark", 14.6, 1.04, [0.11, 0.11]);
      for (const d of [16.3, 17.2, 18.4]) patch(m, "mark", d, d + 0.22, 1.055, 1.065, 0.003);
      for (const d of IC_BOGIES) { patch(m, "mark", d - 0.06, d + 0.06, 1.075, 1.083, 0.003); patch(m, "mark", d - 0.006, d + 0.006, 1.03, 1.075, 0.003); }
    } else {
      text(m, p.mark, p.number, mid - 0.62, 1.44, 0.075, 0.6, 0.13);
      text(m, p.mark, unit.toUpperCase(), mid - 0.13, 1.33, 0.065, 0.6, 0.13);
      frames(m, "stencil", 9.0, 1.075, [0.42, 0.14, 0.14, 0.14, 0.14, 0.14]);
      patch(m, "stencil", 9.05, 9.36, 1.105, 1.145, 0.0045);
      for (const [d, w] of [[13.25, 0.2], [13.6, 0.13], [14.05, 0.22], [15.0, 0.28], [16.2, 0.3], [17.6, 0.18]] as const) patch(m, "stencil", d, d + w, 1.08, 1.13, 0.004);
      for (const d of [1.6, 1.95, 2.35, ...IC_BOGIES]) patch(m, "stencil", d, d + 0.06, 1.09, 1.14, 0.004);
    }
  });
}

/** A row of stencil boxes from d, of these widths, 0.1 m high. */
function frames(m: MeshBuilder, mat: string, d: number, y: number, widths: readonly number[]): void {
  const t = 0.007;
  const total = widths.reduce((a, b) => a + b, 0);
  patch(m, mat, d, d + total, y, y + t, 0.003);
  patch(m, mat, d, d + total, y + 0.1 - t, y + 0.1, 0.003);
  let at = d;
  for (const w of [...widths, 0]) {
    patch(m, mat, at, at + t, y + t, y + 0.1 - t, 0.003);
    at += w;
  }
}

/** The air intakes: a framed grille, its slats upright. */
function grille(m: MeshBuilder, frame: string, b: Box, slats: number, r: number): void {
  const at = (proud: number) => (q: Pt): Vec3 => [X(q[0]), q[1], HALF + proud];
  const inner = inset(b, 0.035);
  ringFace(m, frame, rounded(b, r).map(at(0.008)), rounded(inner, Math.max(0.01, r - 0.03)).map(at(0.008)), [0, 0, 1]);
  fan(m, "dark", rounded(inner, Math.max(0.01, r - 0.03)).map(at(0.006)), [0, 0, 1]);
  const w = (inner.x1 - inner.x0) / slats;
  for (let k = 0; k < slats; k++) patch(m, "slat", inner.x0 + w * (k + 0.3), inner.x0 + w * (k + 0.75), inner.y0 + 0.02, inner.y1 - 0.02, 0.009);
}

/** One side's fittings: grilles, marks, the entrances' steps, struts and rails. */
function sideFittings(m: MeshBuilder, unit: IcUnit, p: IcPaint, reader: "logo" | "other"): void {
  m.scope("grilles", () => {
    if (reader === "logo") {
      // under the class sign of the reader's right end (Amsterdam, Berlin): the refurbished coaches' cooling
      if (p.modern) grille(m, "white", unit === "bpmz" ? { x0: L - 3.98, x1: L - 3.22, y0: 1.3, y1: 1.7 } : { x0: L - 2.5, x1: L - 1.78, y0: 1.32, y1: 1.78 }, 7, 0.02);
    } else if (unit === "bpmz") {
      if (p.modern) patch(m, "white", 12.38, 14.02, IC_RED[0] - 0.004, IC_RED[1] + 0.004, 0.002);
      grille(m, "rubber", { x0: MID - 0.69, x1: MID + 0.69, y0: 1.25, y1: 1.62 }, 11, 0.08);
    } else grille(m, "dark", { x0: 15.13, x1: 15.93, y0: 1.42, y1: 1.76 }, 8, 0.02);
  });
  marks(m, unit, p, reader);
  // the gutter along the roof's foot; Intercity keeps a short one over each door
  m.scope("gutters", () => {
    const sec: Pt[] = [[1.39, 3.105], [1.428, 3.11], [1.43, 3.14], [1.385, 3.152]];
    if (p.modern) for (const s of [1, -1]) { const [a, b] = unit === "avmz" ? [0.3, 1.4] : [0.66, 3.02]; const [q, w] = [X(s > 0 ? a : L - b), X(s > 0 ? b : L - a)]; m.sweep("white", "x", sec, q, sec, w); }
    else m.sweep("gutter", "x", sec, X(FULL[unit]), sec, X(L - FULL[unit]));
  });
  for (const s of [1, -1])
    m.scope(s > 0 ? "entrance 1" : "entrance 2", () => {
      const at = (d: number) => X(s > 0 ? d : L - d);
      const deck = (mat: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number) => across(m, mat, at(a), at(b), y0, y1, z0, z1);
      if (unit === "avmz") {
        // the well: the post beside the wall, two treads, the lower one's perforated riser, the outer low step
        deck("skirt", 0.31, 0.5, 0.56, WALL_FOOT + 0.005, 1.08, 1.392);
        deck("dark", 0.51, 1.32, 0.62, 1.185, 0.98, 1.0);
        deck("dark", 1.318, 1.34, 0.62, FOOT + 0.02, 1.0, 1.385);
        deck("tread", 0.5, 1.32, 0.985, 1.012, 1.0, 1.24);
        deck("tread", 0.5, 1.345, 0.765, 0.79, 1.0, 1.375);
        deck("riser", 0.505, 1.335, 0.565, 0.765, 1.335, 1.36);
        for (let k = 0; k < 9; k++) { const a = 0.54 + k * 0.088; fan(m, "dark", [[at(a), 0.59, 1.3625], [at(a + 0.05), 0.59, 1.3625], [at(a + 0.05), 0.742, 1.3625], [at(a), 0.742, 1.3625]], [0, 0, 1]); }
        deck("tread", 1.36, 1.86, 0.6, 0.625, 1.16, 1.36);
        for (const d of [1.36, 1.82]) deck("skirt", d, d + 0.04, 0.62, FOOT + 0.02, 1.2, 1.3);
        if (!p.modern) {
          pipe(m, "steel", 0.014, [[at(1.4), 1.3, HALF - 0.005], [at(1.4), 1.32, HALF + 0.045], [at(1.4), 2.04, HALF + 0.045], [at(1.4), 2.07, HALF - 0.005]], 6);
        }
        if (p.modern) deck("skirt", 0.323, 0.345, WALL_FOOT, 1.2, HALF - 0.03, HALF + 0.004);
      } else {
        // the skirt panel behind the door, the black strip before it, the folded step
        const panel: Pt[] = [[at(1.92), 0.703], [at(2.58), 0.74], [at(2.58), FOOT + 0.004], [at(1.92), FOOT + 0.004]];
        m.sweep("lowGrey", "z", panel, HALF - 0.1, panel, HALF - 0.002);
        deck("dark", 0.79, 0.823, 0.71, FOOT + 0.01, 0, HALF - 0.004);
        const [a, b] = [Math.min(at(0.83), at(0.905)), Math.max(at(0.83), at(0.905))];
        fan(m, "rubber", [[a, 0.75, HALF + 0.003], [b, 0.75, HALF + 0.003], [b, 3.05, HALF + 0.003], [a, 3.05, HALF + 0.003]], [0, 0, 1]);
        deck("dark", 0.84, 1.92, 0.635, 0.705, 0.95, 1.34);
        deck("tread", 0.92, 1.85, 0.655, 0.685, 1.3, 1.4);
        deck("dark", 0.95, 1.79, 0.43, 0.64, 1.16, 1.2);
        deck("tread", 0.94, 1.83, 0.42, 0.445, 1.02, 1.3);
        for (const d of [0.95, 1.79]) deck("dark", d, d + 0.03, 0.44, 0.64, 1.0, 1.28);
        // the door's lamp and the emergency cock on the body beside it
        if (p.modern) {
          const cx = at(0.62);
          plug(m, "dark", "z", 12, 0.045, cx, 1.545, HALF - 0.01, HALF + 0.006);
          fan(m, "stencil", [[cx - 0.055, 1.22, HALF + 0.004], [cx + 0.055, 1.22, HALF + 0.004], [cx + 0.055, 1.36, HALF + 0.004], [cx - 0.055, 1.36, HALF + 0.004]], [0, 0, 1]);
          plug(m, "signYellow", "z", 10, 0.035, cx, 1.285, HALF, HALF + 0.008);
        }
      }
    });
}

// --- the skirt and the underframe ----------------------------------------------------------------

/** The skirt between the bogies, set back under the side: its section. */
const SKIRT: readonly Pt[] = [[1.385, FOOT + 0.005], [1.38, 0.8], [1.335, 0.67], [1.24, 0.585]];

function skirt(m: MeshBuilder, unit: IcUnit): void {
  const [head, foot] = IC_LAYOUT[unit].skirt;
  const end = (y: number): number => head + ((FOOT - y) * (foot - head)) / 0.415;
  /** A patch on the skirt over d0..d1, y1 down to y0. */
  const lay = (mat: string, d0: number, d1: number, y1: number, y0: number, proud: number) => {
    for (let i = 0; i + 1 < SKIRT.length; i++) {
      const [p, q] = [SKIRT[i]!, SKIRT[i + 1]!];
      const [hi, lo] = [Math.min(p[1], y1), Math.max(q[1], y0)];
      if (hi - lo < 1e-4) continue;
      const len = Math.hypot(p[0] - q[0], p[1] - q[1]);
      const n: Vec3 = [0, (q[0] - p[0]) / len, (p[1] - q[1]) / len];
      const at = (d: number, y: number): Vec3 => [X(d), y + n[1] * proud, p[0] + ((q[0] - p[0]) * (p[1] - y)) / (p[1] - q[1]) + n[2] * proud];
      fan(m, mat, [at(d0, hi), at(d1, hi), at(d1, lo), at(d0, lo)], n);
    }
  };
  m.scope("skirt", () => {
    for (let i = 0; i + 1 < SKIRT.length; i++) {
      const [p, q] = [SKIRT[i]!, SKIRT[i + 1]!];
      fan(m, "skirt", [[X(end(p[1])), p[1], p[0]], [X(L - end(p[1])), p[1], p[0]], [X(L - end(q[1])), q[1], q[0]], [X(end(q[1])), q[1], q[0]]], [0, q[0] - p[0], p[1] - q[1]]);
    }
    // the slanted ends, the bottom in to the centre line
    const low = SKIRT[SKIRT.length - 1]!;
    for (const s of [1, -1]) {
      const ring = SKIRT.map(([z, y]): Vec3 => [X(s > 0 ? end(y) : L - end(y)), y, z]);
      const [a, b] = [ring[0]!, ring[ring.length - 1]!];
      fan(m, "dark", [[a[0], a[1], 0], [b[0], b[1], 0], ...ring.slice().reverse()], [-s, 0.45 * -1, 0]);
    }
    fan(m, "dark", [[X(end(low[1])), low[1], 0], [X(L - end(low[1])), low[1], 0], [X(L - end(low[1])), low[1], low[0]], [X(end(low[1])), low[1], low[0]]], [0, -1, 0]);
  });
  m.scope("skirt fittings", () => {
    // jacking hooks in their pockets, the lids' joints
    for (const d of [5.85, 12.55, L - 5.85]) {
      lay("dark", d - 0.14, d + 0.14, 0.95, 0.76, 0.003);
      const z = 1.4;
      const bow = Array.from({ length: 5 }, (_, k): Vec3 => { const a = Math.PI + (Math.PI * k) / 4; return [X(d) + 0.075 * Math.cos(a), 0.87 + 0.085 * Math.sin(a), z]; });
      pipe(m, "steel", 0.013, bow, 4);
    }
    for (const d of [7.05, 9.6, 11.3, 16.6, 18.4]) lay("dark", d, d + 0.012, 0.985, 0.64, 0.002);
    for (const d of [8.35, 10.7, unit === "avmz" ? 15.2 : 14.05, 16.95]) lay("signYellow", d - 0.03, d + 0.03, 0.9, 0.83, 0.003);
    lay("dark", 6.95, 7.03, 0.94, 0.72, 0.003);
    if (unit === "avmz") {
      // the louvred lid and the open tap bay
      lay("louvre", 12.78, 13.52, 0.95, 0.68, 0.003);
      for (let k = 0; k < 6; k++) lay("dark", 12.83, 13.47, 0.93 - k * 0.042, 0.913 - k * 0.042, 0.005);
      lay("dark", 13.72, 14.88, 0.95, 0.68, 0.003);
      for (const [d, w] of [[13.8, 0.14], [14.05, 0.1], [14.5, 0.2]] as const) lay("stencil", d, d + w, 0.92, 0.82, 0.005);
      lay("cock", 14.27, 14.4, 0.87, 0.82, 0.005);
    } else {
      // two dark gratings side by side
      for (const d of [14.14, 14.96]) {
        lay("dark", d, d + 0.64, 0.95, 0.7, 0.003);
        for (let k = 0; k < 4; k++) lay("louvre", d + 0.04, d + 0.6, 0.93 - k * 0.055, 0.917 - k * 0.055, 0.005);
      }
      lay("dark", 17.3, 17.55, 0.95, 0.76, 0.003);
    }
  });
  // the lifting eyes over the bogies, the dampers against yaw before the skirt
  for (const s of [1, -1])
    m.scope(s > 0 ? "over bogie 1" : "over bogie 2", () => {
      const at = (d: number) => X(s > 0 ? d : L - d);
      across(m, "skirt", at(2.68), at(3.02), 0.9, FOOT + 0.004, 1.3, 1.386);
      across(m, "skirt", at(3.42), at(3.68), 0.86, FOOT + 0.004, 1.3, 1.386);
      plug(m, "dark", "z", 8, 0.05, at(3.55), 0.93, 1.38, 1.389);
      across(m, "skirt", at(4.22), at(4.5), 0.84, FOOT + 0.004, 1.3, 1.386);
      m.rod("damper", [at(4.3), 0.86, 1.31], [at(4.85), 0.86, 1.31], 0.055, 7);
      m.rod("steel", [at(4.85), 0.86, 1.31], [at(5.02), 0.86, 1.31], 0.025, 5);
      m.rod("damper", [at(4.95), 0.86, 1.31], [at(4.95), 0.99, 1.31], 0.04, 6);
    });
}

// --- the running gear -----------------------------------------------------------------------------

/** A coil spring: its turns seen from outside (five of eight facets, bulging), a dark plate closing the back. */
export function coil(m: MeshBuilder, x: number, z: number, r: number, y0: number, y1: number, turns: number): void {
  const step = (y1 - y0) / turns;
  const at = (k: number, q: number, y: number): Vec3 => { const a = Math.PI * (-0.125 + k / 4); return [x + q * Math.cos(a), y, z + q * Math.sin(a)]; };
  const thin = r * 0.7;
  for (let t = 0; t < turns; t++) {
    const y = y0 + step * t;
    for (let k = 0; k < 5; k++) {
      const [a, b] = [at(k, thin, y), at(k + 1, thin, y)];
      const [c, d] = [at(k, r, y + step * 0.4), at(k + 1, r, y + step * 0.4)];
      const [g, h] = [at(k, thin, y + step), at(k + 1, thin, y + step)];
      const out: Vec3 = [Math.cos((Math.PI * k) / 4), 0, Math.sin((Math.PI * k) / 4)];
      m.facets("dark", [a, b, d, a, d, c], out);
      m.facets("spring", [c, d, h, c, h, g], out);
    }
  }
  const [a, b] = [at(0, thin, y0), at(5, thin, y0)];
  fan(m, "dark", [[a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y1, b[2]], [a[0], y1, a[2]]], [0, 0, -1]);
}

/**
 * One side of an MD 36 bogie at Factory x, on the right; `outer` the end towards the coach's end (-1 or 1),
 * where the frame's post and drum show (the inner one stands behind the skirt's end: TEE, Stralsund).
 */
function bogieSide(m: MeshBuilder, x: number, outer: number): void {
  const [f0, f1] = outer < 0 ? [-1.95, 1.62] : [-1.62, 1.95];
  const bar = (mat: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, x + a, x + b, y0, y1, z0, z1);
  m.scope("frame", () => {
    bar("bogie", f0, f1, 0.905, 0.93, 0.98, 1.17);
    bar("bogie", f0, f1, 0.7, 0.725, 0.98, 1.17);
    bar("bogie", f0, f1, 0.72, 0.91, 1.04, 1.075);
    for (const s of [-1, 1]) {
      if (s === outer) {
        // the end post and its drum
        const post: Pt[] = [[x + s * 1.88, 0.36], [x + s * 2.04, 0.36], [x + s * 2.1, 0.93], [x + s * 1.82, 0.93]];
        m.sweep("bogie", "z", post, 0.97, post, 1.14);
        plug(m, "dark", "z", 11, 0.125, x + s * 1.97, 0.5, 1.1, 1.2);
        fan(m, "bogie", ngon(10, 0.1, 0, x + s * 1.97, 0.5).map(([u, h]): Vec3 => [u, h, 1.204]), [0, 0, 1]);
        bar("bogie", s * 1.96 - 0.1, s * 1.96 + 0.1, 0.32, 0.375, 0.99, 1.17);
      }
      // the stiffeners in the web, the bracket down to the inner blade
      bar("bogie", s * 1.6 - 0.012, s * 1.6 + 0.012, 0.72, 0.91, 1.07, 1.15);
      bar("bogie", s * 0.6 - 0.07, s * 0.6 + 0.07, 0.37, 0.71, 1.0, 1.13);
    }
  });
  for (const s of [-1, 1])
    m.scope(s < 0 ? "axle box 1" : "axle box 2", () => {
      const c = x + (s * WB) / 2;
      // the box with its lid, the wings that carry the coils
      plug(m, "bogie", "z", 12, 0.17, c, R, 0.84, 1.15);
      plug(m, "axleLid", "z", 10, 0.135, c, R, 1.14, 1.185);
      const wing: Pt[] = [[c - 0.4, 0.4], [c + 0.4, 0.4], [c + 0.4, 0.455], [c + 0.16, 0.56], [c - 0.16, 0.56], [c - 0.4, 0.455]];
      m.sweep("bogie", "z", wing, 0.97, wing, 1.12);
      for (const d of [-0.285, 0.285]) coil(m, c + d, 1.055, 0.098, 0.455, 0.7, 3);
      // the upright damper from its bracket on the beam to the box
      m.rod("damper", [c, 0.62, 1.215], [c, 0.872, 1.215], 0.058, 6);
      m.rod("steel", [c, 0.5, 1.215], [c, 0.63, 1.215], 0.026, 7);
      block(m, "bogie", c - 0.1, c + 0.1, 0.87, 0.925, 1.1, 1.28);
      // the blades out to the post and in to the frame's bracket
      for (const [a, b] of [[0.38, 0.72], [-0.38, -0.6]] as const) {
        if (a > 0 && s !== outer) continue;
        const [p, q] = [c + s * a, c + s * b];
        m.slab("blade", [[p, 0.425, 1.0], [q, 0.385, 1.0], [q, 0.385, 1.12], [p, 0.425, 1.12]], [0, 0.022, 0]);
      }
    });
  m.scope("bolster", () => {
    // the swing plank under two large coils, the damper leaning between them, the hangers
    const plank: Pt[] = [[x - 0.52, 0.31], [x - 0.4, 0.22], [x + 0.4, 0.22], [x + 0.52, 0.31], [x + 0.52, 0.36], [x - 0.52, 0.36]];
    m.sweep("bogie", "z", plank, 0.86, plank, 1.22);
    for (const d of [-0.28, 0.28]) coil(m, x + d, 1.13, 0.142, 0.36, 0.92, 5);
    m.rod("damper", [x - 0.05, 0.4, 1.24], [x + 0.02, 0.68, 1.24], 0.045, 6);
    m.rod("steel", [x + 0.02, 0.68, 1.24], [x + 0.06, 0.9, 1.24], 0.024, 6);
    for (const d of [-0.49, 0.49]) m.rod("steelDark", [x + d, 0.33, 1.18], [x + d, 0.74, 1.18], 0.028, 5);
    bar("bogie", -0.5, 0.5, 0.92, 0.985, 0.9, 1.2);
  });
  m.scope("track brake", () => {
    bar("dark", -0.52, 0.52, 0.085, 0.2, 0.68, 0.81);
    for (const d of [-0.42, 0.42]) bar("bogie", d - 0.04, d + 0.04, 0.19, 0.42, 0.7, 0.8);
  });
}

export function wheelset(m: MeshBuilder, x: number): void {
  const y = R * Math.cos(Math.PI / 20);
  const axle = ngon(8, 0.085, 0, x, y);
  m.sweep("steelDark", "z", axle, -1.0, axle, 1.0, false);
  for (const s of [-1, 1]) {
    const wheel = ngon(20, R, Math.PI / 20, x, y);
    const [a, b] = zs(s, 0.665, 0.8);
    m.sweep("steel", "z", wheel, a, wheel, b);
    fan(m, "wheel", ngon(14, R * 0.88, 0, x, y).map(([u, h]): Vec3 => [u, h, s * 0.803]), [0, 0, s]);
    const disc = ngon(7, 0.3, 0, x, y);
    const [e, f] = zs(s, 0.32, 0.4);
    m.sweep("steelDark", "z", disc, e, disc, f);
  }
}

function bogie(m: MeshBuilder, x: number): void {
  const outer = Math.sign(x);
  m.bogie(() => {
    for (const d of [-WB / 2, WB / 2]) m.scope("wheelset", () => wheelset(m, x + d));
    m.scope("side 1", () => bogieSide(m, x, outer));
    m.scope("side 2", () => m.turned(x, () => bogieSide(m, x, -outer)));
    m.scope("cross beams", () => {
      block(m, "bogie", x - 0.36, x + 0.36, 0.4, 0.62, -0.95, 0.95);
      for (const d of [-0.6, 0.6]) block(m, "bogie", x + d - 0.075, x + d + 0.075, 0.52, 0.72, -1.05, 1.05);
      block(m, "underframe", x - 0.2, x + 0.2, 0.62, 0.95, -0.5, 0.5);
    });
  });
}

// --- the roof --------------------------------------------------------------------------------------

/** The roof's ribs along the Bpmz between its smooth end hoods, the vents. */
function roof(m: MeshBuilder, unit: IcUnit, p: IcPaint): void {
  if (unit === "bpmz")
    m.scope("roof ribs", () => {
      for (const [y, d] of [[3.6, 2.35], [3.71, 2.15], [3.81, 1.95], [3.895, 1.75], [3.965, 1.6], [4.022, 1.5]] as const) {
        const i = ARCH.findIndex((q, k) => k + 1 < ARCH.length && q[1] <= y && ARCH[k + 1]![1] > y);
        const [a, b] = [ARCH[i]!, ARCH[i + 1]!];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const [uz, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
        const z = a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
        for (const s of [1, -1]) {
          const at = (t: number, o: number): Pt => [s * (z + uz * t + uy * o), y + uy * t - uz * o];
          const ring: Pt[] = [at(-0.03, -0.01), at(-0.012, 0.018), at(0.012, 0.018), at(0.03, -0.01)];
          m.sweep("roofRib", "x", ring, X(d), ring, X(L - d));
        }
      }
    });
  m.scope("roof vents", () => {
    if (!p.modern) return;
    // low domes over the vestibule and the toilet
    for (const s of [1, -1])
      for (const d of unit === "bpmz" ? [1.0, 1.95] : [1.45]) {
        const x = X(s > 0 ? d : L - d);
        // the hood falls towards the wall under the outer one
        const lift = d < HOOD ? -0.035 : 0;
        const oval = (k: number): Pt[] => ngon(8, 1, 0, 0, 0).map(([u, w]): Pt => [x + u * 0.24 * k, w * 0.17 * k]);
        const [lo, hi] = [oval(1), oval(0.8)];
        const pts: Vec3[] = [];
        for (let k = 0; k < 8; k++) {
          const j = (k + 1) % 8;
          const [a, b, c, e]: Vec3[] = [[lo[k]![0], 4.0 + lift, lo[k]![1]], [lo[j]![0], 4.0 + lift, lo[j]![1]], [hi[j]![0], 4.1 + lift, hi[j]![1]], [hi[k]![0], 4.1 + lift, hi[k]![1]]];
          pts.length = 0;
          pts.push(a!, b!, c!, a!, c!, e!);
          m.facets("vent", pts, [(a![0] + b![0]) / 2 - x, 0.02, (a![2] + b![2]) / 2]);
        }
        fan(m, "vent", hi.map(([u, w]): Vec3 => [u, 4.1 + lift, w]), [0, 1, 0]);
      }
  });
}

// --- the coach ---------------------------------------------------------------------------------------

/** One coach in one livery; `palette` holds the paints `p` names over the shared ones. */
export function icCoach(unit: IcUnit, p: IcPaint, palette: Record<string, MaterialSpec>): MeshBuilder {
  const c = new Coach({ ...IC_PALETTE, ...palette }, MID);
  const m = c.m;
  const y = IC_LAYOUT[unit];
  const D = y.door;
  const boxes: Box[] = [{ ...D }, { x0: L - D.x1, x1: L - D.x0, y0: D.y0, y1: D.y1 }];
  // the foot: up at the ends (over the Avmz's step wells, in the Bpmz's rounded bay), else down to 1.0 m
  const near: Pt[] = unit === "avmz" ? [[FULL[unit], WALL_FOOT], [1.33, WALL_FOOT], [1.34, FOOT]] : [[FULL[unit], WALL_FOOT], [0.6, WALL_FOOT - 0.01], [0.7, 1.13], [0.78, 1.04], [0.82, FOOT], [0.83, 0.706], [1.93, 0.706], [1.94, FOOT]];
  // the grey foot of the Bpmz's door and of the panel beside it
  const low: Array<[number, number, string]> = unit === "bpmz" ? [[0.706, FOOT, "lowGrey"]] : [];
  const body: Volume = {
    name: "body",
    section: icOutline(unit === "bpmz" ? 0.706 : FOOT),
    plan: [[FULL[unit], HALF], [L - FULL[unit], HALF]],
    bottom: [...near, ...near.map(([d, h]): Pt => [L - d, h]).reverse()],
    bands: [...low, ...p.bands.slice(0, -1)],
    openings: [1, -1].flatMap((s) => boxes.map((b) => c.doorOpening(s, b, 0.018))),
  };
  const leaf: Volume = { ...body, bands: [...low, ...p.bands] };
  const frame = { rim: p.rim, frame: p.frame };
  const black = { rim: "rubber", frame: "rubber" };
  m.scope("body", () => {
    c.volume(body);
    // the roof apart, so the doorways do not cut it
    const [from, to, mat] = p.bands[p.bands.length - 1]!;
    c.volume({ name: "roof", section: body.section, plan: [[HOOD, HALF], [L - HOOD, HALF]], bands: [[from, to, mat]] });
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        const frosted = s > 0 || unit === "bpmz";
        const list: Array<{ w: Pt; bar: boolean; glass: string }> = [
          ...[y.small, mirror(y.small)].map((w) => ({ w, bar: true, glass: frosted ? "frosted" : "glass" })),
          ...(y.narrow ? [y.narrow, mirror(y.narrow)].map((w) => ({ w, bar: true, glass: "glass" })) : []),
          // drop lights in every compartment before the refurbishment; in the open coach in a few windows only
          ...y.wide.map((w, k) => ({ w, bar: !p.modern && (unit === "avmz" || k === 1 || k === 7), glass: "glass" })),
        ].sort((a, b) => a.w[0] - b.w[0]);
        list.forEach(({ w, bar, glass }, i) =>
          m.scope(`window ${i + 1}`, () => {
            const b: Box = { x0: w[0], x1: w[1], y0: IC_ROW[0], y1: IC_ROW[1] };
            pane(m, s, b, 0.11, frame, glass, 0.004, bar ? 2.745 : undefined);
            coachWindow(c, s, inset(b, 0.052));
          }),
        );
        boxes.forEach((b, i) => {
          const at = (d0: number, d1: number, y0: number, y1: number): Box => (i === 0 ? { x0: d0, x1: d1, y0, y1 } : { x0: L - d1, x1: L - d0, y0, y1 });
          m.scope(`door ${i + 1}`, () =>
            c.door(leaf, s, b, "bands", {
              seam: 0.018,
              // the Bpmz's leaf steps out and slides to the middle, the Avmz's folds in against the end wall
              opens: unit === "bpmz" ? { kind: "plug", leaves: 1, toward: i === 0 ? "high" : "low" } : { kind: "swing", leaves: 1, from: i === 0 ? "low" : "high" },
              leafWork: () => {
                const q = y.pane;
                const mm = c.m;
                mm.scope("window", () => pane(mm, s, at(q.x0, q.x1, q.y0, q.y1), unit === "bpmz" ? 0.13 : 0.12, p.modern || unit === "bpmz" ? black : frame, "glass", 0.0145));
                mm.scope("handle", () => {
                  if (unit === "avmz") {
                    c.sidePanel(body, "seam", s, at(0.68, 0.688, 1.24, 3.0), 0.0125, 0.002);
                    c.sidePanel(body, "steel", s, at(1.245, 1.28, 1.7, 1.9), 0.024, 0.014);
                    c.sidePanel(body, "steel", s, at(1.19, 1.285, 1.885, 1.92), 0.045, 0.014);
                  } else {
                    c.sidePanel(body, p.modern ? "white" : "beigeLight", s, at(1.0, 1.21, 1.42, 1.74), 0.0135, 0.003);
                    c.sidePanel(body, "dark", s, at(1.03, 1.18, 1.48, 1.68), 0.0155, 0.002);
                    c.sidePanel(body, "smokeRed", s, at(1.05, 1.13, 1.5, 1.66), 0.026, 0.01);
                    c.sidePanel(body, "steel", s, at(1.2, 1.23, 1.85, 1.88), 0.018, 0.008);
                  }
                });
                if (p.modern)
                  mm.scope("DB BAHN", () => {
                    const [d, v, h] = unit === "bpmz" ? [1.3, 1.24, 0.062] : [0.76, 1.28, 0.055];
                    const u0 = c.X(i === 0 ? d : L - d) + (i === 0 ? 0 : -0.42);
                    const put = (mat: string, t: string, o: number, hh: number, dy: number, w: number) => {
                      const start = s > 0 ? u0 + o : u0 + 0.42 - o;
                      mm.facets(mat, letters(t, start, v + dy, hh, s < 0, { width: 0.66, weight: w, gap: 0.16 }).map(([a, e]): Vec3 => [a, e, s * (HALF + 0.0135)]), [0, 0, s]);
                    };
                    put("icRed", "DB", 0.015, h * 0.9, 0.003, 0.22);
                    put("mark", "BAHN", 0.15, h, 0, 0.18);
                  });
              },
            }),
          );
        });
      });
  });
  const end = () => {
    endShell(m, FULL[unit], p);
    m.scope("gangway", () => { gangway(m); endDoor(m, FULL[unit], p); });
    endGear(m, FULL[unit], p);
  };
  m.scope("rear end", end);
  m.scope("front end", () => m.turned(0, end));
  m.scope("right fittings", () => { sideFittings(m, unit, p, "logo"); skirt(m, unit); });
  m.scope("left fittings", () => m.turned(0, () => { sideFittings(m, unit, p, "other"); skirt(m, unit); }));
  roof(m, unit, p);
  m.scope("underframe", () => {
    across(m, "underframe", X(1.95), X(L - 1.95), 0.985, FOOT + 0.03, -1.36, 1.36);
    // sole bars and draw gear over the bogies
    for (const s of [1, -1])
      m.scope(s > 0 ? "sole bars 1" : "sole bars 2", () => {
        const at = (d: number) => X(s > 0 ? d : L - d);
        across(m, "dark", at(0.61), at(2.0), 0.66, 0.99, -0.7, 0.7);
        across(m, "underframe", at(2.2), at(5.0), 0.93, 0.99, -0.86, 0.86);
      });
  });
  m.scope("running gear", () => IC_BOGIES.forEach((d, i) => m.scope(`bogie ${i + 1}`, () => bogie(m, X(d)))));
  return m;
}

const paint = (color: string, roughness = 0.5, metallic?: number): MaterialSpec => ({ color, ...(metallic === undefined ? {} : { metallic }), roughness });

/** The paints every livery shares. */
export const IC_PALETTE: Record<string, MaterialSpec> = {
  dark: paint("#1d1f21", 0.85), rubber: paint("#17181a", 0.8), bellows: paint("#32363c", 0.55), seam: paint("#5c6062", 0.8),
  underframe: paint("#2a2c2e", 0.85), bogie: paint("#3a3b3c", 0.75), axleLid: paint("#4a4a48", 0.7), blade: paint("#44464a", 0.6), spring: paint("#4a4d50", 0.55), damper: paint("#525457", 0.5),
  steel: paint("#9aa0a5", 0.45, 0.3), steelDark: paint("#5a5d60", 0.55, 0.2), wheel: paint("#4a4644", 0.7), tread: paint("#a3a7a8", 0.6), riser: paint("#54585b", 0.6), louvre: paint("#8d9192", 0.6), slat: paint("#4c4a45", 0.7),
  bufferPlate: paint("#3f4245", 0.55), grease: paint("#8c9092", 0.4), coupler: paint("#5a5b5e", 0.5, 0.3), cock: paint("#c4282d"), plate: paint("#2b2d2f", 0.75), bay: paint("#55575a", 0.8),
  signYellow: paint("#e3b11c"), stencil: paint("#d9dad6"), smokeRed: paint("#c02a22"), lampRing: paint("#46494c", 0.6), frosted: { color: "#c3cdce", roughness: 0.35, glass: true },
  // the lens that shines red (docs/models/lamps.md)
  tailLens: { color: "#7c1a1e", roughness: 0.25, lamp: { role: "tail" } },
};
