// The Titlis Rotair's first cabins (1992, since renewed), Engelberg (docs/models/world-cabins.md), drawn
// in their own shape on the cabin kit's datums (cabinKit.ts `own`): the rope at 7.20, the door
// sill at 0.45, the underside at 0, the top at 7.745. Cabin no. 8 in blue and white.
//
// Measured on assets/titlis-rotair (axes as the kit's: rope along x, platform side +z). One round
// shape and two cameras were solved together over photo-mount-titlis-cable-car.jpg (from below, along
// the rope, 55 px a unit) and photo-up-in-the-snowy-alps.jpg (from above), 1 to 2 px off at the posts, the
// roof frame and the mast; photo-titlis-rotair.jpg, solved after them, agrees within 2 px. At the scale
// that puts the rope at 7.20 the real sill stands 0.45 to 0.6 up and the doors are 1.9 m high, so the
// cabin is 4.3 m across, not the 6.2 m first guessed. In metres:
// - radius 2.04 at the seam over the belly, 2.15 at the windows' foot (1.19), 2.07 at their head (2.45),
//   1.80 at the roof's edge (2.80), 1.34 round the grating;
// - posts 27.8 degrees apart, four panes at each end of the cabin, the doors from 58 to 122 degrees (+z and -z);
// - the roof frame: beams 0.88 either side of the middle, 2.0 long, their top at 3.62;
// - the mast 0.41 x 0.54, its inner face 0.70 from the rope's plane, bent at 4.79; rungs 0.24 apart;
// - the guard loops 1.05 either side of the door's middle, 2.17 out, 0.09 thick;
// - TITLIS from -27 to 26 degrees, rising 0.2 in 1, 0.47 tall.
// The floor is 0.1 higher than photographed, to leave room for the two bars under it above y 0.

import type { CabinSpec } from "./cabinKit.ts";
import { bar, disc } from "./cableCabins.ts";
import { lodBar } from "./lodAir.ts";
import { LOD_GLASS, LOD_PALETTE, lerp, lodBlock, lodPolygon } from "./lodKit.ts";
import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { strokeText } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

type Pt = readonly [number, number];

const ROPE = 7.2;
const SILL = 0.45;
const TOP = 7.745;
/** Half the track ropes' spacing, and how far the haul rope runs under them (the game's). */
const TRACK = 0.55;
const HAUL = 0.3;

const PALETTE: Record<string, MaterialSpec> = {
  blue: { color: "#2470b4", metallic: 0.25, roughness: 0.34 },
  white: { color: "#eef1f2", metallic: 0.08, roughness: 0.42 },
  belly: { color: "#d5e6ee", metallic: 0.08, roughness: 0.45 },
  sky: { color: "#94cbe6", metallic: 0.08, roughness: 0.45 },
  lake: { color: "#589fca", metallic: 0.08, roughness: 0.45 },
  deep: { color: "#3873a6", metallic: 0.08, roughness: 0.45 },
  navy: { color: "#1d2c5e", metallic: 0.1, roughness: 0.45 },
  red: { color: "#d42a1b", metallic: 0.08, roughness: 0.45 },
  yellow: { color: "#e8b81c", metallic: 0.05, roughness: 0.55 },
  mast: { color: "#a7aaaa", metallic: 0.3, roughness: 0.5 },
  carriage: { color: "#8d9090", metallic: 0.3, roughness: 0.55 },
  guard: { color: "#5b5f62", metallic: 0.35, roughness: 0.45 },
  grating: { color: "#837d70", metallic: 0.15, roughness: 0.8 },
  glass: { color: "#26313a", metallic: 0.3, roughness: 0.06, glass: true },
};

// ---------------------------------------------------------------------------
// the round skin: height and radius, the panes' and doors' edges by angle

/** Radius by height, straight between the points: belly, the seam, body, glazing, the roof's rounded edge. */
export const PROFILE: readonly Pt[] = [[0.14, 1.91], [0.2, 2.02], [0.3, 2.07], [0.4, 2.045], [0.8, 2.12], [1.19, 2.15], [2.45, 2.07], [2.58, 2.045], [2.69, 1.975], [2.77, 1.88], [2.81, 1.79]];
const SEAM = 0.4;
const FOOT = 1.19;
const HEAD = 2.45;
const EDGE = 2.81;

/** The grid's angles over a quarter, degrees from the cabin's end (-x) toward the door (+z); the panes' and doors' edges are among them. */
const QUARTER: readonly number[] = [2, 9.9, 17.9, 25.8, 29.8, 37.3, 44.8, 52.3, 57, 59.5, 63, 75.2, 87.5];
/** All the way round, from -87.5 to 272.5: the quarter mirrored about the end, and that half turned about the axis. */
const GRID: readonly number[] = (() => {
  const all: number[] = [];
  for (const turn of [0, 180]) {
    for (let i = QUARTER.length - 1; i >= 0; i--) all.push(turn - QUARTER[i]!);
    for (const a of QUARTER) all.push(turn + a);
  }
  all.push(360 - QUARTER[QUARTER.length - 1]!);
  return all;
})();

/** The panes: two either side of the end's middle post, and a door leaf's (for the door toward +z). */
const PANES: readonly Pt[] = [[-52.3, -29.8], [-25.8, -2], [2, 25.8], [29.8, 52.3]];
const LEAVES: readonly Pt[] = [[63, 87.5], [92.5, 117]];

/** Where the white ends and the blue begins, by angle over half a turn: the snowy ridge, read off cabin 8. */
export const RIDGE: readonly Pt[] = [
  [-54, 0.86], [-49, 0.79], [-45, 0.77], [-40, 0.79], [-34, 0.88], [-30, 0.98], [-26, 1.05], [-25.8, 1.4], [-21.2, 1.47], [-14, 1.48], [-8, 1.42], [-3.4, 1.31], [1.1, 1.21],
  [6.9, 1.09], [11.5, 1.06], [17.8, 1.11], [22.9, 1.17], [28, 1.17], [31.5, 1.14], [36.7, 1.02], [41.3, 1.0], [46, 1.07], [49.8, 1.14], [55, 1.16],
  [60, 1.17], [64, 1.1], [70, 0.97], [76, 0.93], [84, 0.99], [92, 1.02], [100, 1.12], [107, 1.16], [113, 1.1], [119, 0.96], [126, 0.86],
];

const RAD = Math.PI / 180;

/** The skin at angle `a` (degrees) and height y, `d` proud of it, on the flat facet between the grid's lines. */
function skin(a: number, y: number, d = 0): Vec3 {
  let w = a;
  while (w < GRID[0]!) w += 360;
  while (w > GRID[GRID.length - 1]!) w -= 360;
  let i = 0;
  while (i + 2 < GRID.length && w > GRID[i + 1]!) i++;
  const a0 = GRID[i]! * RAD, a1 = GRID[i + 1]! * RAD;
  const r = lerp(PROFILE, y) + d;
  // the share of the facet's chord the angle cuts off
  const t = Math.sin(w * RAD - a0) / (Math.sin(w * RAD - a0) + Math.sin(a1 - w * RAD));
  return [-r * (Math.cos(a0) + (Math.cos(a1) - Math.cos(a0)) * t), y, r * (Math.sin(a0) + (Math.sin(a1) - Math.sin(a0)) * t)];
}

/** The part of a convex polygon whose coordinate `axis` is at least (k 1) or at most (k -1) `at`. */
function cut(poly: readonly Pt[], axis: 0 | 1, at: number, k: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!;
    const a = k * (p[axis] - at), b = k * (q[axis] - at);
    if (a >= -1e-9) out.push(p);
    if ((a > 1e-9 && b < -1e-9) || (a < -1e-9 && b > 1e-9)) {
      const t = a / (a - b);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
}

/** A convex field of paint [angle, y] on the skin, cut along the facets it crosses; `turn` 180 puts it on the other half. */
function field(m: MeshBuilder, mat: string, poly: readonly Pt[], d: number, turn = 0): void {
  let a0 = Infinity, a1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of poly) { a0 = Math.min(a0, p[0]); a1 = Math.max(a1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  for (let i = 0; i + 1 < GRID.length; i++) {
    const g0 = GRID[i]!, g1 = GRID[i + 1]!;
    if (g1 <= a0 + 1e-9 || g0 >= a1 - 1e-9) continue;
    const column = cut(cut(poly, 0, g0, 1), 0, g1, -1);
    if (column.length < 3) continue;
    for (let j = 0; j + 1 < PROFILE.length; j++) {
      const h0 = PROFILE[j]![0], h1 = PROFILE[j + 1]![0];
      if (h1 <= y0 + 1e-9 || h0 >= y1 - 1e-9) continue;
      const f = cut(cut(column, 1, h0, 1), 1, h1, -1);
      if (f.length < 3) continue;
      const mid = ((g0 + g1) / 2 + turn) * RAD;
      const pts: Vec3[] = [];
      for (const p of f) {
        // stay on this column's own facet at its edges
        const a = Math.min(g1 - 1e-7, Math.max(g0 + 1e-7, p[0]));
        pts.push(skin(a + turn, p[1], d));
      }
      const n: Vec3 = [-Math.cos(mid), 0, Math.sin(mid)];
      const tri: Vec3[] = [];
      for (let k = 1; k + 1 < pts.length; k++) {
        const [p, q, r] = [pts[0]!, pts[k]!, pts[k + 1]!];
        const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
        if (Math.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!) > 1e-7) tri.push(p, q, r);
      }
      m.facets(mat, tri, n);
    }
  }
}

const rect = (a0: number, a1: number, y0: number, y1: number): Pt[] => [[a0, y0], [a1, y0], [a1, y1], [a0, y1]];

/** A line of paint round a pane, `w` wide, inside its edges. */
function frameOf(m: MeshBuilder, mat: string, a0: number, a1: number, y0: number, y1: number, w: number, d: number, turn: number): void {
  const wa = w / 2.1 / RAD;
  field(m, mat, rect(a0, a1, y0, y0 + w), d, turn);
  field(m, mat, rect(a0, a1, y1 - w, y1), d, turn);
  field(m, mat, rect(a0, a0 + wa, y0 + w, y1 - w), d, turn);
  field(m, mat, rect(a1 - wa, a1, y0 + w, y1 - w), d, turn);
}

const paneAt = (a: number): boolean => PANES.some((p) => a > p[0] && a < p[1]) || LEAVES.some((p) => a > p[0] && a < p[1]);

function shell(m: MeshBuilder): void {
  const ringAt = (y: number): Vec3[] => { const out: Vec3[] = []; for (let i = 0; i + 1 < GRID.length; i++) out.push(vertex(i, y)); return out; };
  const quad = (mat: string, i: number, y0: number, y1: number, y2: number, y3: number): void => {
    // from y0/y1 at the grid lines i and i + 1 up to y3/y2
    const mid = ((GRID[i]! + GRID[i + 1]!) / 2) * RAD;
    const p = [vertex(i, y0), vertex(i + 1, y1), vertex(i + 1, y2), vertex(i, y3)];
    const tri: Vec3[] = [];
    if (y2 > y1 + 1e-9) tri.push(p[0]!, p[1]!, p[2]!);
    if (y3 > y0 + 1e-9) tri.push(p[0]!, p[2]!, p[3]!);
    m.facets(mat, tri, [-Math.cos(mid), 0, Math.sin(mid)]);
  };
  for (let i = 0; i + 1 < GRID.length; i++) {
    const a = (GRID[i]! + GRID[i + 1]!) / 2;
    const half = a > 126 ? a - 180 : a < -54 ? a + 180 : a;
    for (let j = 0; j + 1 < PROFILE.length; j++) {
      const y0 = PROFILE[j]![0], y1 = PROFILE[j + 1]![0];
      if (y0 >= SEAM - 1e-9 && y1 <= FOOT + 1e-9) continue;
      if (y1 <= SEAM + 1e-9) { quad("belly", i, y0, y0, y1, y1); continue; }
      if (y0 >= HEAD - 1e-9) { quad("blue", i, y0, y0, y1, y1); continue; }
      quad(paneAt(half) ? "glass" : "blue", i, y0, y0, y1, y1);
    }
  }
  // under the glazing, the white ridge and the blue over it
  for (let i = 0; i + 1 < RIDGE.length; i++) {
    const [a0, w0] = RIDGE[i]!, [a1, w1] = RIDGE[i + 1]!;
    const white = cut([[a0, SEAM], [a1, SEAM], [a1, w1], [a0, w0]], 1, FOOT, -1);
    const blue = cut([[a0, w0], [a1, w1], [a1, 1.6], [a0, 1.6]], 1, FOOT, -1);
    for (const turn of [0, 180]) {
      field(m, "white", white, 0, turn);
      if (blue.length > 2) field(m, "blue", blue, 0, turn);
    }
  }
  // the floor and the roof
  const bottom = PROFILE[0]![0];
  lodPolygon(m, "sky", ringAt(bottom), [0, -1, 0]);
  lodPolygon(m, "frame", ringAt(EDGE), [0, 1, 0]);
}

/** The grid's vertex i at height y. */
function vertex(i: number, y: number): Vec3 {
  const a = GRID[i % (GRID.length - 1)]! * RAD, r = lerp(PROFILE, y);
  return [-r * Math.cos(a), y, r * Math.sin(a)];
}

/** A flat or sloping ring round the y axis from radius r0 at y0 to r1 at y1. */
function annulus(m: MeshBuilder, mat: string, r0: number, y0: number, r1: number, y1: number, n: number, up: number): void {
  const at = (r: number, y: number, i: number): Vec3 => { const a = (2 * Math.PI * (i % n)) / n; return [r * Math.cos(a), y, r * Math.sin(a)]; };
  for (let i = 0; i < n; i++) {
    const p = [at(r0, y0, i), at(r0, y0, i + 1), at(r1, y1, i + 1), at(r1, y1, i)];
    m.facets(mat, r1 > 1e-9 ? [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!] : [p[0]!, p[1]!, p[2]!], [0, up, 0]);
  }
}

// ---------------------------------------------------------------------------
// the lettering, each letter at the angles the photograph has it

/** Letter, from and to, degrees. */
export const LETTERS: ReadonlyArray<readonly [string, number, number]> = [["T", -26.9, -16.4], ["I", -15.4, -11.5], ["T", -10.7, -0.4], ["L", 0.7, 9.8], ["I", 10.8, 14.6], ["S", 15.6, 26.5]];
const LETTER_H = 0.47;
/** The baseline of the red word: it climbs 0.2 in 1. */
const baseline = (a: number): number => 0.3 + ((a + 22.9) * 0.31) / 43.5;

/** The blue word's small letters. */
const SMALL_H = 0.18;

/** A mitred ribbon `s` wide along a line, as quads. */
function ribbon(line: readonly Pt[], s: number): Pt[][] {
  const side: Array<[Pt, Pt]> = [];
  for (let i = 0; i < line.length; i++) {
    const a = line[Math.max(0, i - 1)]!, b = line[i]!, d = line[Math.min(line.length - 1, i + 1)]!;
    const l0 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l1 = Math.hypot(d[0] - b[0], d[1] - b[1]) || 1;
    const nx = -((b[1] - a[1]) / l0 + (d[1] - b[1]) / l1), ny = (b[0] - a[0]) / l0 + (d[0] - b[0]) / l1;
    const l = Math.hypot(nx, ny);
    side.push([[b[0] + (nx / l) * (s / 2), b[1] + (ny / l) * (s / 2)], [b[0] - (nx / l) * (s / 2), b[1] - (ny / l) * (s / 2)]]);
  }
  const out: Pt[][] = [];
  for (let i = 0; i + 1 < side.length; i++) out.push([side[i]![0], side[i + 1]![0], side[i + 1]![1], side[i]![1]]);
  return out;
}

/** A small bold letter, w wide. */
function smallLetter(c: string, w: number): Pt[][] {
  const h = SMALL_H, t = 0.045;
  const box = (x0: number, x1: number, y0: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  if (c === "T") return [box(0, w, h - t, h), box((w - t) / 2, (w + t) / 2, 0, h - t)];
  if (c === "I") return [box(0, w, 0, h)];
  if (c === "A") return [[[0, 0], [t, 0], [w / 2 + 0.008, h], [w / 2 - 0.024, h]], [[w - t, 0], [w, 0], [w / 2 + 0.024, h], [w / 2 - 0.008, h]], box(w * 0.3, w * 0.7, 0.03, 0.065)];
  if (c === "O") return ribbon([[w / 2, t / 2], [w * 0.8, h * 0.24], [w - t / 2, h / 2], [w * 0.8, h * 0.76], [w / 2, h - t / 2], [w * 0.2, h * 0.76], [t / 2, h / 2], [w * 0.2, h * 0.24], [w / 2, t / 2]], t);
  // R: the stem, the bowl and the leg
  const bowl = ribbon([[t, h - t / 2 + 0.004], [w * 0.66, h - t / 2 + 0.004], [w - t / 2, h * 0.7], [w * 0.66, h * 0.42], [t, h * 0.42]], t * 0.9);
  return [box(0, t, 0, h), ...bowl, [[w * 0.42, h * 0.4], [w * 0.42 + t, h * 0.4], [w, 0], [w - t * 1.1, 0]]];
}

function letter(c: string, w: number): Pt[][] {
  const t = 0.135, h = LETTER_H;
  const box = (x0: number, x1: number, y0: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  if (c === "T") return [box(0, w, h - 0.115, h), box((w - t) / 2, (w + t) / 2, 0, h - 0.115)];
  if (c === "I") return [box(0, w, 0, h)];
  if (c === "L") return [box(0, t, 0, h), box(t, w, 0, 0.115)];
  // the S: a mitred ribbon along its centre line
  const s = 0.112;
  const line: Pt[] = [[w - 0.055, h * 0.665], [w - 0.075, h * 0.8], [w * 0.62, h - s / 2], [w * 0.36, h - s / 2], [0.07, h * 0.81], [0.075, h * 0.65], [w * 0.36, h * 0.545], [w * 0.64, h * 0.455], [w - 0.075, h * 0.35], [w - 0.07, h * 0.19], [w * 0.64, s / 2], [w * 0.38, s / 2], [0.075, h * 0.2], [0.055, h * 0.335]];
  return ribbon(line, s);
}

function lettering(m: MeshBuilder, turn: number): void {
  const deg = 1 / 2.1 / RAD;
  const lay = (mat: string, a0: number, poly: readonly Pt[], base: (a: number) => number): void => {
    const out: Pt[] = [];
    for (const p of poly) { const a = a0 + p[0] * deg; out.push([a, base(a) + p[1]]); }
    field(m, mat, out, 0.006, turn);
  };
  for (const l of LETTERS) for (const p of letter(l[0], (l[2] - l[1]) / deg)) lay("red", l[1], p, baseline);
  // the small word: each letter's width, and where it starts along the word
  const small: ReadonlyArray<readonly [string, number, number]> = [["R", 0, 0.145], ["O", 0.163, 0.18], ["T", 0.355, 0.15], ["A", 0.51, 0.18], ["I", 0.705, 0.048], ["R", 0.775, 0.15]];
  for (const l of small) for (const p of smallLetter(l[0], l[2])) lay("navy", -51.8 + l[1] * deg, p, (a) => 0.225 + ((a + 50) * 0.185) / 25);
  const eight = strokeText("8", 0, 0, 0.11, 0.07, 0.02, false, 0.022);
  for (let i = 0; i + 2 < eight.length; i += 3) lay("navy", -53.2, [eight[i]!, eight[i + 1]!, eight[i + 2]!], () => 0.62);
  // the Swiss cross over the second I
  field(m, "red", rect(10.6, 14.9, 1.125, 1.265), 0.012, turn);
  field(m, "white", rect(12.2, 13.3, 1.145, 1.245), 0.016, turn);
  field(m, "white", rect(11.4, 12.2, 1.18, 1.21), 0.016, turn);
  field(m, "white", rect(13.3, 14.1, 1.18, 1.21), 0.016, turn);
}

// ---------------------------------------------------------------------------
// the cabin

function cabinEnd(m: MeshBuilder, turn: number): void {
  m.scope("windows", () => {
    for (const p of PANES) {
      frameOf(m, "frame", p[0], p[1], FOOT, HEAD, 0.022, 0.008, turn);
      // the two hinged vents in their pale frames, over a black bar
      const mid = (p[0] + p[1]) / 2;
      field(m, "frame", rect(p[0] + 0.6, p[1] - 0.6, 2.26, 2.282), 0.008, turn);
      for (const v of [[p[0] + 1.2, mid - 0.5], [mid + 0.5, p[1] - 1.2]] as Pt[]) frameOf(m, "trim", v[0], v[1], 2.292, 2.418, 0.013, 0.008, turn);
      // the handrail inside, as it shows through the pane
      field(m, "guard", rect(p[0] + 0.6, p[1] - 0.6, 1.79, 1.81), 0.004, turn);
    }
  });
  m.scope("paint", () => {
    // the ridge's white runs up over the second pane; its foot shows as a line
    const top: Pt[] = [[-25.8, 1.4], [-21.2, 1.47], [-14, 1.48], [-8, 1.42], [-3.4, 1.31], [-2, 1.28]];
    for (let i = 0; i + 1 < top.length; i++) field(m, "white", [[top[i]![0], FOOT + 0.02], [top[i + 1]![0], FOOT + 0.02], top[i + 1]!, top[i]!], 0.012, turn);
    field(m, "white", [[-2, FOOT], [1.6, FOOT], [-2, 1.28]], 0.012, turn);
    // the pennant at the ridge's left end
    field(m, "navy", [[-27, 1.36], [-28, 1.05], [-17.8, 1.04], [-20.6, 1.22]], 0.017, turn);
    lettering(m, turn);
    // the door latches either side
    for (const a of [-50.2, 51]) field(m, "frame", rect(a - 1.1, a + 1.1, a < 0 ? 0.87 : 0.96, a < 0 ? 0.93 : 1.02), 0.02, turn);
  });
}

/** The plan of the cabin's side at height y: how far out it stands at x. */
const outAt = (x: number, y: number): number => Math.sqrt(Math.max(0, lerp(PROFILE, y) * lerp(PROFILE, y) - x * x));

function doorSide(m: MeshBuilder, s: number): void {
  // the leaves: angle 90 is the door's middle on +z, 270 on -z
  const turn = s > 0 ? 0 : 180;
  m.scope("leaves", () => {
    for (const p of LEAVES) frameOf(m, "frame", p[0], p[1], FOOT, HEAD, 0.022, 0.008, turn);
    // the black seals at both ends and between the leaves
    for (const r of [[57, 59.5], [120.5, 123]] as Pt[]) field(m, "frame", rect(r[0], r[1], 0.47, 2.5), 0.01, turn);
    field(m, "frame", rect(89.7, 90.3, 0.47, HEAD), 0.01, turn);
    for (const r of [[59.5, 89.7], [90.3, 120.5]] as Pt[]) {
      field(m, "frame", rect(r[0], r[1], 2.485, 2.5), 0.01, turn);
      field(m, "frame", rect(r[0], r[1], 0.47, 0.5), 0.01, turn);
    }
  });
  m.scope("step", () => {
    // the grating between the guards, its blue lip and brackets: the plate's top is the sill
    const outer = 2.15, x0 = 1.02;
    const xs = [-x0, -0.55, 0, 0.55, x0];
    for (let i = 0; i + 1 < xs.length; i++) {
      const [a, b] = [xs[i]!, xs[i + 1]!];
      const inner = (x: number): number => outAt(x, SILL) - 0.03;
      if (inner(a) > outer - 0.05 && inner(b) > outer - 0.05) continue;
      m.slab("steel", [[a, SILL, s * inner(a)], [b, SILL, s * inner(b)], [b, SILL, s * outer], [a, SILL, s * outer]], [0, -0.035, 0]);
    }
    block(m, "blue", -x0, x0, SILL - 0.07, SILL - 0.005, Math.min(s * outer, s * (outer + 0.035)), Math.max(s * outer, s * (outer + 0.035)));
    for (const k of [-1, 1]) {
      const z0 = outAt(1.0, 0.37) - 0.04;
      block(m, "guard", k > 0 ? 0.98 : -1.03, k > 0 ? 1.03 : -0.98, 0.33, SILL - 0.036, Math.min(s * z0, s * outer), Math.max(s * z0, s * outer));
    }
  });
  m.scope("guards", () => {
    for (const k of [-1, 1]) tubeAlong(m, "guard", GUARD.map((p): Vec3 => [k * p[0], p[1], s * p[2]]), 0.046, 6);
  });
}

/** A guard loop beside the door, from its root in the roof's edge out, down past the step and back under the seam. */
export const GUARD: ReadonlyArray<readonly [number, number, number]> = [
  [1.1, 2.62, 1.6], [1.09, 2.64, 1.78], [1.08, 2.59, 1.93], [1.07, 2.47, 2.03], [1.06, 2.28, 2.09], [1.05, 1.85, 2.145], [1.05, 1.3, 2.17], [1.05, 0.42, 2.17], [1.06, 0.32, 2.14], [1.08, 0.265, 2.06], [1.12, 0.255, 1.66],
];

/** A bent tube through the points: one ring at each, square to the bend, closed at both ends. */
function tubeAlong(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n: number): void {
  const rings: Vec3[][] = [];
  const unit = (v: Vec3): Vec3 => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
  for (let i = 0; i < pts.length; i++) {
    const p = pts[Math.max(0, i - 1)]!, q = pts[Math.min(pts.length - 1, i + 1)]!, c = pts[i]!;
    const t = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
    // the loop lies nearly in a plane across the rope: x is square enough to it everywhere
    const e = unit([1 - t[0] * t[0], -t[0] * t[1], -t[0] * t[2]]);
    const f: Vec3 = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]];
    const ring: Vec3[] = [];
    for (let k = 0; k < n; k++) {
      const a = (2 * Math.PI * k) / n;
      const u = Math.cos(a) * r, v = Math.sin(a) * r;
      ring.push([c[0] + u * e[0] + v * f[0], c[1] + u * e[1] + v * f[1], c[2] + u * e[2] + v * f[2]]);
    }
    rings.push(ring);
  }
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    const a = rings[i]![k]!, b = rings[i]![j]!, c = rings[i + 1]![j]!, d = rings[i + 1]![k]!;
    const o = pts[i]!, w = pts[i + 1]!;
    const out: Vec3 = [(a[0] + b[0] + c[0] + d[0]) / 4 - (o[0] + w[0]) / 2, (a[1] + b[1] + c[1] + d[1]) / 4 - (o[1] + w[1]) / 2, (a[2] + b[2] + c[2] + d[2]) / 4 - (o[2] + w[2]) / 2];
    m.facets(mat, [a, b, c, a, c, d], out);
  }
  const last = pts.length - 1;
  const back = (p: Vec3, q: Vec3): Vec3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
  lodPolygon(m, mat, rings[0]!, back(pts[0]!, pts[1]!));
  lodPolygon(m, mat, rings[last]!, back(pts[last]!, pts[last - 1]!));
}

/** The painted floor's rings, outside in: outer radius and paint. */
const FLOOR: ReadonlyArray<readonly [number, string]> = [[1.8, "white"], [1.71, "sky"], [1.36, "white"], [1.27, "lake"], [1.0, "white"], [0.93, "lake"], [0.7, "white"], [0.64, "deep"], [0.5, "white"], [0.46, "deep"], [0.35, "white"], [0.315, "deep"], [0.22, "white"], [0.19, "deep"]];

function underside(m: MeshBuilder): void {
  const y = PROFILE[0]![0];
  m.scope("painted floor", () => {
    for (let i = 0; i < FLOOR.length; i++) {
      const r0 = FLOOR[i]![0], r1 = i + 1 < FLOOR.length ? FLOOR[i + 1]![0] : 0;
      annulus(m, FLOOR[i]![1], r0, y - 0.005, r1, y - 0.005, r0 > 1.1 ? 32 : r0 > 0.4 ? 24 : 16, -1);
    }
  });
  m.scope("guide bars", () => {
    // the two bars across the rope that settle the cabin in its dock, on short feet
    for (const x of [-1.3, 1.3]) {
      const p: Pt[] = [[-1.06, 0.012], [-1.03, 0], [1.03, 0], [1.06, 0.012], [1.06, 0.085], [0.88, 0.085], [0.82, 0.07], [-0.82, 0.07], [-0.88, 0.085], [-1.06, 0.085]];
      m.slab("guard", [p[0]!, p[1]!, p[2]!, p[3]!, [1.06, 0.07], [-1.06, 0.07]].map((q): Vec3 => [x - 0.05, q[1]!, q[0]!]), [0.1, 0, 0]);
      for (const z of [-0.58, 0.58]) disc2(m, "guard", x, z, 0.045, 0.069, y - 0.003);
    }
  });
}

/** An upright cylinder at (x, z). */
function disc2(m: MeshBuilder, mat: string, x: number, z: number, r: number, y0: number, y1: number): void {
  const ring: Array<[number, number]> = [];
  for (let i = 0; i < 8; i++) { const a = -(2 * Math.PI * i) / 8; ring.push([x + r * Math.cos(a), z + r * Math.sin(a)]); }
  m.prism(mat, ring, y0, y1);
}

function roof(m: MeshBuilder): void {
  // inside the black gutter: blue panels rising to the walkable grating, dotted seams between them
  annulus(m, "blue", 1.745, EDGE + 0.004, 1.38, 2.9, 48, 1);
  annulus(m, "frame", 1.38, 2.9, 1.31, 2.905, 48, 1);
  annulus(m, "grating", 1.31, 2.905, 0, 2.93, 48, 1);
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) * Math.PI) / 8, c = Math.cos(a), s = Math.sin(a), w = 0.035;
    const at = (r: number, y: number, k: number): Vec3 => [r * c - k * w * s, y, r * s + k * w * c];
    m.facets("dark", [at(1.72, 2.83, -1), at(1.72, 2.83, 1), at(1.4, 2.906, 1), at(1.72, 2.83, -1), at(1.4, 2.906, 1), at(1.4, 2.906, -1)], [0, 1, 0]);
    m.facets("dark", [at(1.28, 2.918, -1), at(1.28, 2.918, 1), at(0.5, 2.933, 1), at(1.28, 2.918, -1), at(0.5, 2.933, 1), at(0.5, 2.933, -1)], [0, 1, 0]);
  }
}

// ---------------------------------------------------------------------------
// the hanger: the frame on four posts, the bent mast beside the ropes, its ladder

const BEAM_X = 0.88;
const BEAM_TOP = 3.62;
export const MAST_X = 0.205;
/** The mast's inner and outer edge by height, [z, y], from its head down past the bend to the roof. */
export const MAST: ReadonlyArray<readonly [number, number, number]> = [[7.63, 0.7, 1.24], [4.79, 0.7, 1.235], [3.78, 0.28, 0.87], [3.05, -0.02, 0.57]];

function frame(m: MeshBuilder): void {
  m.scope("beams", () => {
    for (const k of [-1, 1]) {
      const x = k * BEAM_X;
      // deeper at the middle, where the mast's foot comes in
      m.slab("mast", ([[-1.02, 3.42], [-0.35, 3.36], [0.55, 3.36], [1.02, 3.42], [1.02, BEAM_TOP], [-1.02, BEAM_TOP]] as Pt[]).map((p): Vec3 => [x - 0.08, p[1], p[0]]), [0.16, 0, 0]);
      for (const z of [-0.9, 0.9]) {
        disc2(m, "mast", x, z, 0.078, 2.86, 3.425);
        disc2(m, "dark", x, z, 0.105, 2.86, 2.95);
        disc2(m, "white", x, z, 0.055, BEAM_TOP - 0.01, BEAM_TOP + 0.02);
      }
      // the stays from the beam's ends down to the grating
      for (const z of [-1, 1]) bar(m, "dark", [k * 0.8, 3.44, z * 0.86], [k * 0.45, 2.94, z * 0.55], 0.016);
    }
  });
  m.scope("cross beam", () => {
    const p: Pt[] = [[-0.12, 3.24], [0.6, 3.24], [0.74, 3.56], [0.12, 3.56]];
    for (const k of [-1, 1]) m.slab("mast", p.map((q): Vec3 => [k * (MAST_X - 0.01), q[1], q[0]]), [k * (BEAM_X - 0.075 - MAST_X), 0, 0]);
    // the gussets on it, leaning on the mast
    for (const k of [-1, 1]) for (const z of [0.25, 0.62]) m.slab("mast", [[k * (MAST_X - 0.01), 3.55, z], [k * 0.72, 3.55, z], [k * (MAST_X - 0.01), 3.74, z]], [0, 0, 0.03]);
  });
  m.scope("turntable", () => {
    disc2(m, "carriage", 0, 0, 0.5, 2.925, 3.06);
    disc2(m, "dark", 0, 0, 0.36, 3.05, 3.2);
    block(m, "grating", -0.72, -0.4, 2.915, 3.03, 0.62, 0.9);
    block(m, "carriage", 0.42, 0.86, 2.915, 3.1, -0.62, -0.4);
  });
}

function mast(m: MeshBuilder): void {
  m.scope("box", () => {
    const X = MAST_X;
    for (let i = 0; i + 1 < MAST.length; i++) {
      const [y0, a0, b0] = MAST[i]!, [y1, a1, b1] = MAST[i + 1]!;
      for (const k of [-1, 1]) lodPolygon(m, "mast", [[k * X, y0, a0], [k * X, y0, b0], [k * X, y1, b1], [k * X, y1, a1]], [k, 0, 0]);
      lodPolygon(m, "mast", [[-X, y0, a0], [X, y0, a0], [X, y1, a1], [-X, y1, a1]], [0, a1 - a0, a0 === a1 ? -1 : -(y0 - y1)]);
      lodPolygon(m, "mast", [[-X, y0, b0], [X, y0, b0], [X, y1, b1], [-X, y1, b1]], [0, b1 - b0, y0 - y1]);
    }
    const top = MAST[0]!, low = MAST[MAST.length - 1]!;
    lodPolygon(m, "mast", [[-X, top[0], top[1]], [X, top[0], top[1]], [X, top[0], top[2]], [-X, top[0], top[2]]], [0, 1, 0]);
    lodPolygon(m, "mast", [[-X, low[0], low[1]], [X, low[0], low[1]], [X, low[0], low[2]], [-X, low[0], low[2]]], [0, -1, 0]);
    // the pin through its foot, the line's emblem at its head
    disc(m, "white", "x", 0.55, 3.93, 0.065, -X - 0.015, X + 0.015, 12);
    disc(m, "dark", "x", 0.55, 3.93, 0.035, -X - 0.022, X + 0.022, 8);
    disc(m, "white", "z", 0, 7.2, 0.13, 1.2, 1.25, 16);
    disc(m, "blue", "z", 0, 7.2, 0.075, 1.22, 1.256, 12);
  });
  m.scope("ladder", () => {
    // on the face toward the lettered end, straight on down past the bend
    const x = -MAST_X - 0.13;
    for (const z of [0.88, 1.22]) bar(m, "trim", [x, 3.7, z], [x, 7.72, z], 0.021);
    for (let i = 0; i < 16; i++) lodBar(m, "trim", [x, 3.82 + i * 0.24, 0.89], [x, 3.82 + i * 0.24, 1.21], 0.016, 3);
    for (const y of [4.95, 6.05, 7.4]) for (const z of [0.88, 1.21]) block(m, "dark", x, -MAST_X + 0.01, y - 0.02, y + 0.02, z - 0.015, z + 0.015);
    block(m, "yellow", -MAST_X - 0.012, -MAST_X + 0.01, 5.08, 5.21, 0.94, 1.16);
  });
  m.scope("panel", () => {
    // the plate held before the bend on the ropes' side
    const at = (x: number, y: number, z: number): Vec3 => [x, y, z];
    m.slab("carriage", [at(-0.46, 3.92, 0.13), at(0.46, 3.92, 0.13), at(0.46, 4.72, 0.46), at(-0.46, 4.72, 0.46)], [0, -0.012, 0.03]);
    for (const x of [-0.46, 0.43]) m.slab("dark", [at(x, 3.92, 0.13), at(x + 0.03, 3.92, 0.13), at(x + 0.03, 4.72, 0.46), at(x, 4.72, 0.46)], [0, 0.005, -0.013]);
    for (const [y, z] of [[4.1, 0.22], [4.55, 0.41]] as Pt[]) block(m, "dark", -0.12, 0.12, y - 0.025, y + 0.025, z, z + 0.24);
  });
}

// ---------------------------------------------------------------------------
// the carriage: a girder on the pin, and at each end a hooded group of eight wheels, four a rope

/** The wheels' places along the rope either side of the pin, in pairs on their rockers. */
export const WHEELS = [0.45, 0.83, 1.41, 1.79] as const;
const WHEEL_R = 0.17;

function wheelGroup(m: MeshBuilder, k: number): void {
  const yc = ROPE + 0.02 + WHEEL_R;
  const xs = (a: number, b: number): [number, number] => [Math.min(k * a, k * b), Math.max(k * a, k * b)];
  for (const s of [-1, 1]) {
    const zs = (a: number, b: number): [number, number] => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
    m.scope(s > 0 ? "platform side rope" : "far side rope", () => {
      for (const x of WHEELS) {
        disc(m, "dark", "z", k * x, yc, WHEEL_R, ...zs(TRACK - 0.05, TRACK + 0.05), 12);
        disc(m, "carriage", "z", k * x, yc, 0.06, ...zs(TRACK - 0.09, TRACK + 0.09), 6);
      }
      // a rocker over each pair, pinned at its middle; the longer rocker over both
      for (const x of [0.64, 1.6]) {
        const cheek: Pt[] = [[-0.27, yc - 0.06], [0.27, yc - 0.06], [0.27, yc + 0.03], [0.09, yc + 0.15], [-0.09, yc + 0.15], [-0.27, yc + 0.03]];
        m.slab("carriage", cheek.map((p): Vec3 => [k * x + p[0], p[1], s * (TRACK + 0.065)]), [0, 0, s * 0.02]);
        disc(m, "frame", "z", k * x, yc + 0.09, 0.04, ...zs(TRACK - 0.12, TRACK + 0.1), 8);
      }
      m.slab("carriage", ([[0.56, 7.4], [0.86, 7.3], [1.38, 7.3], [1.68, 7.4], [1.68, 7.5], [0.56, 7.5]] as Pt[]).map((p): Vec3 => [k * p[0], p[1], s * 0.37]), [0, 0, s * 0.06]);
      // the rope catch ahead of the last wheel
      block(m, "dark", ...xs(1.9, 2.02), 7.13, 7.4, ...zs(TRACK - 0.08, TRACK + 0.08));
    });
  }
  m.scope("hood", () => {
    // a folded cover over both ropes' wheels: a low wall and four slopes to a flat top
    const lo = [k > 0 ? 0.5 : -1.74, k > 0 ? 1.74 : -0.5] as const, hi = [k > 0 ? 0.82 : -1.42, k > 0 ? 1.42 : -0.82] as const;
    const ring = (x0: number, x1: number, z: number, y: number): Vec3[] => [[x0, y, -z], [x1, y, -z], [x1, y, z], [x0, y, z]];
    const a = ring(lo[0], lo[1], 0.64, 7.47), b = ring(lo[0], lo[1], 0.64, 7.58), c = ring(hi[0], hi[1], 0.3, TOP);
    const n: readonly Vec3[] = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      lodPolygon(m, "mast", [a[i]!, a[j]!, b[j]!, b[i]!], n[i]!);
      lodPolygon(m, "mast", [b[i]!, b[j]!, c[j]!, c[i]!], n[i]!);
    }
    lodPolygon(m, "mast", c, [0, 1, 0]);
    lodPolygon(m, "dark", a, [0, -1, 0]);
    // the yoke that carries the group on the girder
    block(m, "carriage", ...xs(0.98, 1.26), 7.12, 7.475, -0.38, 0.38);
    disc(m, "dark", "z", k * 1.12, 7.4, 0.07, -0.47, 0.47, 10);
  });
}

function carriage(m: MeshBuilder): void {
  for (const k of [1, -1]) m.scope(k > 0 ? "front wheels" : "rear wheels", () => wheelGroup(m, k));
  m.scope("girder", () => {
    const p: Pt[] = [[-1.4, 7.17], [-1.1, 7.02], [1.1, 7.02], [1.4, 7.17], [1.4, 7.27], [-1.4, 7.27]];
    // convex halves and the hub between them
    for (const s of [-1, 1]) {
      const z = s * 0.24;
      m.slab("carriage", p.map((q): Vec3 => [q[0], q[1], z]), [0, 0, -s * 0.09]);
      m.slab("carriage", ([[-0.45, 7.26], [0.45, 7.26], [0.24, 7.46], [-0.24, 7.46]] as Pt[]).map((q): Vec3 => [q[0], q[1], z]), [0, 0, -s * 0.09]);
    }
    for (const x of [-0.6, 0.6]) block(m, "dark", x - 0.05, x + 0.05, 7.05, 7.24, -0.155, 0.155);
    // the pin the mast hangs from, across to its head
    disc(m, "mast", "z", 0, 7.33, 0.15, -0.34, 0.72, 16);
    disc(m, "dark", "z", 0, 7.33, 0.07, -0.38, -0.33, 8);
    // the track rope brakes either side of the hub
    for (const s of [-1, 1]) {
      block(m, "dark", -0.33, 0.33, 7.1, 7.31, Math.min(s * 0.47, s * 0.63), Math.max(s * 0.47, s * 0.63));
      block(m, "carriage", -0.2, 0.2, 7.12, 7.2, Math.min(s * 0.23, s * 0.48), Math.max(s * 0.23, s * 0.48));
    }
    // hoses from the mast's head to the brakes
    bar(m, "frame", [-0.12, 7.6, 0.74], [-0.2, 7.52, 0.3], 0.03, 6);
    bar(m, "frame", [-0.2, 7.52, 0.3], [-0.5, 7.27, 0.1], 0.03, 6);
  });
  m.scope("haul rope clamp", () => {
    const y = ROPE - HAUL;
    for (const x of [-0.42, 0, 0.42]) block(m, "carriage", x - 0.07, x + 0.07, y + 0.06, 7.06, -0.13, 0.13);
    block(m, "dark", -0.62, 0.62, y - 0.075, y + 0.075, -0.09, 0.09);
    for (const x of [-0.42, 0.42]) block(m, "carriage", x - 0.12, x + 0.12, y - 0.1, y + 0.1, -0.115, 0.115);
    for (const k of [-1, 1]) m.tube("dark", "x", 0, y, 0.12, 0.09, k * 0.72, k * 0.75, 12);
    for (const k of [-1, 1]) block(m, "dark", Math.min(k * 0.61, k * 0.74), Math.max(k * 0.61, k * 0.74), y + 0.092, y + 0.118, -0.02, 0.02);
  });
}

export function drawTitlisRotair(m: MeshBuilder): void {
  m.scope("body", () => {
    m.scope("shell", () => shell(m));
    m.scope("seam", () => {
      // the thin dark joint between the body and the belly, all the way round
      field(m, "frame", rect(-87.5, 92.5, SEAM - 0.009, SEAM + 0.009), 0.003);
      field(m, "frame", rect(-87.5, 92.5, SEAM - 0.009, SEAM + 0.009), 0.003, 180);
    });
    for (const t of [0, 180]) m.scope(t === 0 ? "ladder end" : "far end", () => cabinEnd(m, t));
    for (const s of [1, -1]) m.scope(s > 0 ? "platform doors" : "far doors", () => doorSide(m, s));
    m.scope("underside", () => underside(m));
  });
  m.scope("roof", () => roof(m));
  m.scope("hanger", () => {
    m.scope("roof frame", () => frame(m));
    m.scope("mast", () => mast(m));
    m.scope("carriage", () => carriage(m));
  });
}

/** The distant model: the round cabin in its white, blue and glass, the bent mast beside the ropes, the two hoods. */
export function titlisRotairLodOf(palette: Record<string, MaterialSpec>): MeshBuilder {
  const m = new MeshBuilder({ ...LOD_PALETTE, ...palette });
  const n = 8;
  const at = (r: number, y: number, i: number): Vec3 => { const a = ((i + 0.5) * 2 * Math.PI) / n; return [r * Math.cos(a), y, r * Math.sin(a)]; };
  const rings: ReadonlyArray<readonly [number, number, string]> = [[0, 1.95, "white"], [1.13, 2.2, LOD_GLASS], [2.42, 2.12, "blue"], [2.86, 1.7, "blue"]];
  m.scope("body", () => {
    for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < n; i++) {
      const [y0, r0, mat] = rings[j]!, [y1, r1] = rings[j + 1]!;
      const a = ((i + 1) * 2 * Math.PI) / n;
      lodPolygon(m, mat, [at(r0, y0, i), at(r0, y0, i + 1), at(r1, y1, i + 1), at(r1, y1, i)], [Math.cos(a), 0, Math.sin(a)]);
    }
    const cap = (j: number): Vec3[] => { const out: Vec3[] = []; for (let i = 0; i < n; i++) out.push(at(rings[j]![1], rings[j]![0], i)); return out; };
    // the red word on both ends
    const c = Math.cos(Math.PI / n);
    for (const k of [-1, 1]) lodPolygon(m, "red", [[k * (1.95 * c + 0.09), 0.36, k * 0.78], [k * (1.95 * c + 0.15), 0.62, k * -0.72], [k * (1.95 * c + 0.25), 1.04, k * -0.72], [k * (1.95 * c + 0.19), 0.78, k * 0.78]], [k, 0, 0]);
    lodPolygon(m, "sky", cap(0), [0, -1, 0]);
    lodPolygon(m, "blue", cap(3), [0, 1, 0]);
  });
  m.scope("hanger", () => {
    lodBar(m, "mast", [0, 2.85, 0.25], [0, 4.79, 0.97], 0.33);
    lodBar(m, "mast", [0, 4.79, 0.97], [0, 7.5, 0.97], 0.33);
    lodBlock(m, -1.95, 1.95, 7.05, TOP - 0.02, -0.6, 0.6, { side: "carriage", bottom: "carriage" });
  });
  return m;
}

/** The cabin's spec: its datums and ropes as every kit cabin states them, its drawing this module's own. */
export function titlisRotairSpec(): CabinSpec {
  return {
    hx: 2.15, hz: 2.15, corner: 2.15, sill: SILL,
    stations: [[0, 0.24, "white"], [EDGE, 0.36, "blue"]],
    glass: { y0: FOOT, y1: HEAD },
    posts: { xs: [], zs: [], mat: "blue" },
    doors: { x: [[-1.1, 1.1]], y1: 2.5, mat: "frame", both: true },
    hanger: { kind: "carriage", rope: ROPE, track: TRACK, length: 4.04, sheaves: 8, arm: { w: 0.41, d: 0.54, top: 0.41 } },
    palette: { ...PALETTE, trim: { color: "#c3c2b8", metallic: 0.15, roughness: 0.5 } },
    own: { draw: drawTitlisRotair, lod: titlisRotairLodOf },
  };
}
