// The semi-submersible crane vessel: SSCV Sleipnir (IMO 9781425, Sembcorp Marine, 2019), 220 x 102 m over all, in her red,
// white and dark blue (assets/ship-crane-vessel/). She carries no name, port, number or mark of a company here.
//
// Metres from the deck box's stern (u), over the keel (y) and to starboard (z). Measured by one fit of ten photographs (cameras
// and 40 shared points; the 102 m beam, the 23.75 m columns and the 12 m draught given), good to about 1.5 m. The published
// 220 m is the length from the crane houses' counterweights to the helideck: a broadside photograph gives 927 px for it,
// 762 px (182 m) for the deck box and 56 px for its 13 m of depth:
//   deck box u 0 - 182, y 36.5 - 49.5, rounded at the bow, 10 m ahead of the columns; four columns a side at u 0 - 27.5,
//   45 - 78.7, 93.4 - 126 and 144 - 172, z 23 - 51, the inner two waisted under y 29; the stern ones' corner cut away below;
//   pontoons awash at the transit draught, a thruster dome on each nose, tubes across between them;
//   cranes at u 21, z 33.2: black tub (radius 12.4), red drum (17) y 59 - 70, counterweight to u -7, y 56.5 - 74;
//   the A-frame: back legs upright at u 4.5, front legs raked from u 36 on the drum's front, both pairs leaning together from
//   26 m apart to a cap of 15 x 10 m at y 137.5; boom foot u 36, y 75.5; the boom's two lattice legs 27 m apart at the foot meet
//   at 90 m, a plated head to 119 m, the red jib bent down to 144 m; tie truss at 32 m;
//   port bow: the house u 114 - 179, z -10 to -38, nine levels to y 77, its wheelhouse at the after end looking aft at the
//   cranes; three freefall boats over the bow and three on each side; helideck u 184 - 213, y 73.5;
//   starboard: two funnel walls u 111 - 135.5, y 86, z 27 - 33 and 44.5 - 51; port one lower, u 113.5 - 129.5, y 78.
// Both booms stand raised as in photo-sleipnir-50504958661.jpg; the starboard one steeper, which keeps the model's height.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { shipLod, worldShip, type Item, type ShipSpec } from "./hullKit.ts";
import { lodBar, lodStack } from "./lodAir.ts";
import { lodPolygon } from "./lodKit.ts";

type P2 = [number, number];

const L = 182;
const PT = 13;
const BOX = 36.5;
const DECK = 49.5;
const SIDE = 51;
/** The cranes' slewing axis. */
const CU = 21;
const CZ = 33.2;
const X = (u: number): number => u - L / 2;
const at = (u: number, y: number, z: number): Vec3 => [X(u), y, z];
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const spread = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / Math.max(1, n - 1));

// --- shapes (u, y, z) ----------------------------------------------------------------

/** A closed box: u, y, z spans. */
function solid(m: MeshBuilder, mat: string, u0: number, u1: number, y0: number, y1: number, z0: number, z1: number): void {
  m.sweep(mat, "x", [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], X(u0), [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], X(u1));
}

/** A box standing on something: no underside. */
function block(m: MeshBuilder, mat: string, u0: number, u1: number, y0: number, y1: number, z0: number, z1: number): void {
  m.box(mat, X((u0 + u1) / 2), (z0 + z1) / 2, u1 - u0, z1 - z0, y0, y1);
}

/** A three-sided strut (or `n`), its ends open: both stand in something. */
function strut(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, r: number, n = 3): void {
  m.rod(mat, at(a[0], a[1], a[2]), at(b[0], b[1], b[2]), r, n, false);
}

/** A box beam from a to b: `w` wide across the ship, `t` thick in the ship's length plane. */
function beam(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, w: number, t: number): void {
  const du = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(du, dy);
  const nu = (-dy / l) * (t / 2);
  const ny = (du / l) * (t / 2);
  const h = w / 2;
  m.slab(mat, [at(a[0] - nu, a[1] - ny, a[2] - h), at(a[0] + nu, a[1] + ny, a[2] - h), at(a[0] + nu, a[1] + ny, a[2] + h), at(a[0] - nu, a[1] - ny, a[2] + h)], [du, dy, b[2] - a[2]]);
}

/** One face seen from the side `n` points to. */
function face(m: MeshBuilder, mat: string, p: Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) {
    pts.push(at(p[0]![0], p[0]![1], p[0]![2]), at(p[i]![0], p[i]![1], p[i]![2]), at(p[i + 1]![0], p[i + 1]![1], p[i + 1]![2]));
  }
  m.facets(mat, pts, n);
}

/** A flat rectangle on the ship's side, z = p, seen from outboard (s 1 starboard, -1 port). */
function sidePane(m: MeshBuilder, mat: string, s: number, z: number, u0: number, u1: number, y0: number, y1: number): void {
  face(m, mat, [[u0, y0, s * z], [u1, y0, s * z], [u1, y1, s * z], [u0, y1, s * z]], [0, 0, s]);
}

/** A flat rectangle across the ship at u, seen from forward (d 1) or aft (-1). */
function endPane(m: MeshBuilder, mat: string, d: number, u: number, z0: number, z1: number, y0: number, y1: number): void {
  face(m, mat, [[u, y0, z0], [u, y0, z1], [u, y1, z1], [u, y1, z0]], [d, 0, 0]);
}

/** A plan ring (u, z) as the builder wants it: model x, wound the way its walls face outwards. */
function plan(pts: P2[]): Ring {
  const ring: Ring = pts.map((p): P2 => [X(p[0]), p[1]]);
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    area += a[0] * b[1] - b[0] * a[1];
  }
  if (area < 0) return ring;
  const back: Ring = [];
  for (let i = ring.length - 1; i >= 0; i--) back.push(ring[i]!);
  return back;
}

/** A rectangle in plan with its corners rounded: [along u, along z] at (u0, z0), (u1, z0), (u1, z1), (u0, z1), `n` pieces each. */
function rounded(u0: number, u1: number, z0: number, z1: number, cut: P2[], n: number): P2[] {
  const corner: P2[] = [[u0, z0], [u1, z0], [u1, z1], [u0, z1]];
  const du = [1, -1, -1, 1];
  const dz = [1, 1, -1, -1];
  const out: P2[] = [];
  for (let k = 0; k < 4; k++) {
    const c = corner[k]!;
    const r = cut[k]!;
    for (let i = 0; i <= n; i++) {
      // round the corner from the side it is reached on: along z at corners 0 and 2, along u at 1 and 3
      const t = (k % 2 === 0 ? n - i : i) / n;
      const a = (t * Math.PI) / 2;
      out.push([c[0] + du[k]! * r[0] * (1 - Math.sin(a)), c[1] + dz[k]! * r[1] * (1 - Math.cos(a))]);
    }
  }
  return out;
}

const circle = (u: number, z: number, r: number, n: number): P2[] => Array.from({ length: n }, (_, k): P2 => {
  const a = ((k + 0.5) / n) * Math.PI * 2;
  return [u + Math.cos(a) * r, z + Math.sin(a) * r];
});

function post(m: MeshBuilder, mat: string, u: number, z: number, y0: number, y1: number, r0: number, r1: number, n: number, top = true): void {
  m.loft(mat, plan(circle(u, z, r0, n)), y0, plan(circle(u, z, r1, n)), y1, top);
}

/** A slab in plan with its underside: a deck, a platform. */
function deckSlab(m: MeshBuilder, mat: string, pts: P2[], y0: number, y1: number, top = mat): void {
  const ring = plan(pts);
  m.prism(mat, ring, y0, y1, false);
  m.cap(mat, ring, y0, false);
  m.cap(top, ring, y1);
}

/** A railing along (u, z) at height y: its bars (two) seen from both sides, posts at the points and `pitch` between. */
function rail(m: MeshBuilder, mat: string, line: P2[], y: number, pitch: number, h = 1.3, bars = 2): void {
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!;
    const b = line[i + 1]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 1e-6) continue;
    const nu = -(b[1] - a[1]) / len;
    const nz = (b[0] - a[0]) / len;
    for (let row = 0; row < bars; row++) {
      const v = row === 0 ? h : h * 0.55;
      for (const s of [1, -1]) {
        const o = 0.05 * s;
        face(m, mat, [[a[0] + nu * o, y + v - 0.16, a[1] + nz * o], [b[0] + nu * o, y + v - 0.16, b[1] + nz * o], [b[0] + nu * o, y + v, b[1] + nz * o], [a[0] + nu * o, y + v, a[1] + nz * o]], [nu * s, 0, nz * s]);
      }
    }
    const n = Math.max(1, Math.round(len / pitch));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const pu = lerp(a[0], b[0], k / n);
      const pz = lerp(a[1], b[1], k / n);
      strut(m, mat, [pu, y - 0.02, pz], [pu, y + h - 0.03, pz], 0.1);
    }
  }
}

const closed = (pts: P2[]): P2[] => pts.concat([pts[0]!]);

/** A square lattice mast or boom between two frames of four corners: chords, and a zigzag on every face. */
function lattice(m: MeshBuilder, mat: string, a: Vec3[], b: Vec3[], panels: number, chord: number, lace: number): void {
  for (let k = 0; k < 4; k++) strut(m, mat, a[k]!, b[k]!, chord, 4);
  for (let k = 0; k < 4; k++) {
    const j = (k + 1) % 4;
    for (let i = 0; i < panels; i++) {
      const t0 = i / panels;
      const t1 = (i + 0.5) / panels;
      const t2 = (i + 1) / panels;
      strut(m, mat, mix(a[k]!, b[k]!, t0), mix(a[j]!, b[j]!, t1), lace);
      strut(m, mat, mix(a[j]!, b[j]!, t1), mix(a[k]!, b[k]!, t2), lace);
    }
  }
}

const square = (u: number, y: number, z: number, h: number): Vec3[] => [[u - h, y, z - h], [u + h, y, z - h], [u + h, y, z + h], [u - h, y, z + h]];

// --- pontoons, columns and the deck box ------------------------------------------------

/** A column's plan at a height: how far its two ends stand in, how its outer after corner is cut. */
interface Level { y: number; waist: number; cut: P2 }

function drawColumns(m: MeshBuilder): void {
  const inner: Level[] = [{ y: PT - 0.3, waist: 0.6, cut: [0.8, 0.8] }, { y: 17, waist: 3.2, cut: [0.8, 0.8] }, { y: 23.5, waist: 3.2, cut: [0.8, 0.8] }, { y: 29.5, waist: 0, cut: [0.8, 0.8] }, { y: BOX + 0.2, waist: 0, cut: [0.8, 0.8] }];
  const stern: Level[] = [{ y: PT - 0.3, waist: 0, cut: [9, 15] }, { y: 29, waist: 0, cut: [4, 6] }, { y: BOX + 0.2, waist: 0, cut: [3, 4] }];
  const bow: Level[] = [{ y: PT - 0.3, waist: 0, cut: [3, 3] }, { y: BOX + 0.2, waist: 0, cut: [3, 3] }];
  const cols: Array<{ u: P2; levels: Level[] }> = [{ u: [0.35, 27.5], levels: stern }, { u: [45, 78.7], levels: inner }, { u: [93.4, 126], levels: inner }, { u: [144, 172], levels: bow }];
  for (const s of [1, -1]) {
    cols.forEach((c, k) => m.scope(`column ${s > 0 ? "S" : "P"}${k + 1}`, () => {
      const ring = (l: Level): Ring => {
        const r = k === 0 || k === 3 ? 3 : 0.8;
        // outboard is the ring's z1 side to starboard: corner 3 is the outer after one, corner 2 the outer forward one
        const pts = rounded(c.u[0] + l.waist, c.u[1] - l.waist, 23.2, 50.7, [[0.8, 0.8], [0.8, 0.8], [r, r], k === 0 ? l.cut : [r, r]], 3);
        return plan(pts.map((p): P2 => [p[0], s * p[1]]));
      };
      for (let i = 0; i + 1 < c.levels.length; i++) m.loft("hull", ring(c.levels[i]!), c.levels[i]!.y, ring(c.levels[i + 1]!), c.levels[i + 1]!.y, false);
    }));
    m.scope(s > 0 ? "column fittings S" : "column fittings P", () => {
      // the ribbed fender grids on the outer faces
      const grid = (u0: number, u1: number, y0: number, y1: number): void => {
        sidePane(m, "gridBack", s, 50.76, u0, u1, y0, y1);
        for (const u of spread(u0 + 0.2, u1 - 0.2, 6)) sidePane(m, "grid", s, 50.86, u - 0.16, u + 0.16, y0, y1);
        for (const y of spread(y0 + 0.2, y1 - 0.2, 8)) sidePane(m, "grid", s, 50.82, u0, u1, y - 0.16, y + 0.16);
      };
      grid(10.5, 21.5, 14, 33);
      grid(54.1, 65.9, 14, 33);
      grid(101.4, 114.3, 14, 33);
      grid(149.9, 167.5, 14, 33);
      // the one on the stern narrows with the corner cut away
      const out = (y: number): number => (y > 29 ? 44 : 44 - ((29 - y) / 16.3) * 9.6);
      for (const y of spread(14.2, 32.8, 9)) endPane(m, "grid", -1, 0.26, s * 26.4, s * out(y), y - 0.16, y + 0.16);
      for (const z of spread(26.6, 43.8, 8)) endPane(m, "grid", -1, 0.3, s * z - 0.16, s * z + 0.16, z < 34.4 ? 14 : 29 - ((44 - z) / 9.6) * 16.3, 33);
      for (const u of [23.4, 148.7]) solid(m, "yellow", u - 0.3, u + 0.3, 13.6, 34.6, s > 0 ? 50.6 : -50.95, s > 0 ? 50.95 : -50.6);
      // the bow columns' round corners, flaring out under the deck box, the thruster domes on the pontoons' noses, the winch gear by them
      for (const z of [47.4, 26.8]) {
        post(m, "hull", 171.4, s * z, PT - 0.3, 30, 2.7, 2.7, 12, false);
        post(m, "hull", 171.4, s * z, 30, BOX + 0.1, 2.7, 3.3, 12, false);
      }
      post(m, "hull", 176.6, s * 34, PT - 0.2, 16.4, 4.3, 4.3, 14, false);
      m.loft("hull", plan(circle(176.6, s * 34, 4.3, 14)), 16.4, plan(circle(176.6, s * 34, 3, 14)), 17.8, true);
      for (const z of [41.5, 44, 46.5]) {
        block(m, "house", 174.4, 175.8, PT - 0.05, 15.6, s * z - 0.45, s * z + 0.45);
        solid(m, "black", 173.7, 176.1, 15.5, 16.1, s * z - 0.6, s * z + 0.6);
      }
      // the white fairleads at the stern corner's foot, and the draught marks
      for (const z of [38.5, 41, 43.5]) block(m, "house", 0.9 + (z - 38.5) * 0.6, 2.3 + (z - 38.5) * 0.6, PT - 0.05, 15.4, s * z - 0.4, s * z + 0.4);
      for (const u of [30, 43, 80.5, 91.5, 128, 142]) {
        const v = u < 40 ? 26 : u < 60 ? 46.5 : u < 85 ? 77.2 : u < 100 ? 94.9 : u < 135 ? 124.5 : 146;
        for (const y of [31.5, 34.6]) sidePane(m, "mark", s, 50.77, v - 0.5, v + 0.5, y - 0.12, y + 0.12);
      }
    });
  }
  m.scope("tubes between the pontoons", () => {
    for (const u of [24, 162]) strut(m, "hull", [u, 16.2, -24], [u, 16.2, 24], 1.9, 10);
  });
}

/** The deck box's outline. */
const OUTLINE = (): P2[] => rounded(0, L, -SIDE, SIDE, [[3, 3], [6.5, 6.5], [6.5, 6.5], [3, 3]], 5);

function drawBox(m: MeshBuilder): void {
  const ring = plan(OUTLINE());
  m.scope("deck box", () => {
    m.prism("box", ring, BOX, DECK, false);
    m.cap("box", ring, BOX, false);
    m.cap("floor", ring, DECK);
  });
  m.scope("deck edge railing", () => rail(m, "yellow", closed(rounded(0.3, L - 0.3, -SIDE + 0.3, SIDE - 0.3, [[3, 3], [6.4, 6.4], [6.4, 6.4], [3, 3]], 2)), DECK, 13, 1.5));
  for (const s of [1, -1]) {
    m.scope(s > 0 ? "mooring decks S" : "mooring decks P", () => {
      // the openings of the mooring deck along the side, lit and white inside, seven low and two high; [aft, forward, what stands in it]
      const low: Array<[number, number, number]> = [[51.3, 60.2, 0], [62.6, 72.8, 0], [78.6, 84.3, 1], [86, 93.1, 1], [96.7, 108.2, 0], [110.6, 121.8, 2], [124.9, 133, 0], [133.9, 142.1, 0]];
      const high: Array<[number, number, number]> = [[65.7, 73.1, 2], [85.7, 93.6, 2]];
      const hole = (h: [number, number, number], y0: number, y1: number): void => {
        const z = SIDE + 0.03;
        sidePane(m, "recess", s, z, h[0], h[1], y0, y1);
        // the mooring deck's lit back, seen under the lintel, and its railing
        sidePane(m, "inside", s, z + 0.02, h[0] + 0.4, h[1] - 0.4, y0 + 0.25, y0 + 1.5);
        for (const v of [1.1, 1.9]) sidePane(m, "house", s, z + 0.06, h[0] + 0.1, h[1] - 0.1, y0 + v - 0.1, y0 + v + 0.1);
        for (const u of spread(h[0] + 0.15, h[1] - 0.15, 4)) sidePane(m, "house", s, z + 0.08, u - 0.1, u + 0.1, y0 + 0.1, y0 + 1.95);
        const mid = (h[0] + h[1]) / 2;
        if (h[2] === 1) for (const d of [-1.6, 0, 1.6]) sidePane(m, "steel", s, z + 0.04, mid + d - 0.5, mid + d + 0.5, y0 + 0.4, y1 - 0.3);
        if (h[2] === 2) solid(m, "house", mid - 2.1, mid + 2.1, y0 + 0.4, y1 - 0.25, s > 0 ? SIDE - 1 : -SIDE - 0.3, s > 0 ? SIDE + 0.3 : -SIDE + 1);
      };
      for (const h of low) hole(h, 39.4, 42.7);
      for (const h of high) hole(h, 44.2, 47.6);
      for (const u of [29, 31, 45, 47.5, 58, 60, 62, 77, 79.5, 104, 106, 118]) sidePane(m, "recess", s, SIDE + 0.03, u - 0.6, u + 0.6, 47.7, 48.7);
      // the platforms by the stern corner
      sidePane(m, "recess", s, SIDE + 0.03, 4, 9, 44.3, 47.6);
      solid(m, "yellow", 3.8, 9.4, 43.7, 44.2, s > 0 ? SIDE - 0.5 : -SIDE - 0.05, s > 0 ? SIDE + 0.05 : -SIDE + 0.5);
      for (const y of [44.9, 45.6]) sidePane(m, "yellow", s, SIDE + 0.06, 3.8, 9.4, y - 0.1, y + 0.1);
      for (const z of [44, 14]) {
        endPane(m, "recess", -1, -0.03, s * z - 2.4, s * z + 2.4, 44.4, 47);
        for (const y of [44.9, 45.6]) endPane(m, "yellow", -1, -0.06, s * z - 2.6, s * z + 2.6, y - 0.1, y + 0.1);
      }
    });
  }
  m.scope("bow opening", () => {
    endPane(m, "recess", 1, L + 0.03, -2.4, 2.4, 44.2, 47.8);
    endPane(m, "red", 1, L + 0.06, -0.7, 0.7, 44.5, 47.6);
    for (const y of [44.8, 45.7]) endPane(m, "house", 1, L + 0.09, -2.3, 2.3, y - 0.1, y + 0.1);
  });
}

// --- the cranes ------------------------------------------------------------------------

const FOOT: Vec3 = [36, 75.5, 0];
const CAP = 134;
/** The boom's frames: the distance from the foot, the legs' centres off the middle, half their width and half the depth. */
const FRAMES: Array<[number, number, number, number]> = [[0, 12.2, 1.3, 1.2], [32, 9.4, 2.6, 3.2], [90, 4.9, 2.6, 3.2]];

function drawCrane(m: MeshBuilder, s: number, degrees: number, drop: number): void {
  const zc = s * CZ;
  const p = (u: number, y: number, z: number): Vec3 => [u, y, zc + z];
  m.scope("slewing tub", () => {
    post(m, "box", CU, zc, DECK - 0.1, 57.4, 12.4, 12.4, 20, false);
    m.loft("box", plan(circle(CU, zc, 12.4, 20)), 57.4, plan(circle(CU, zc, 17.4, 20)), 58.7, false);
    m.prism("yellow", plan(circle(CU, zc, 17.5, 20)), 58.7, 59.2);
    for (const a of [0.4, 1.5, 2.6, 3.6, 4.7, 5.8]) {
      const c = Math.cos(a);
      const n = Math.sin(a);
      const o = (t: number, y: number): Vec3 => [CU + c * 12.45 - n * t, y, zc + n * 12.45 + c * t];
      face(m, "inside", [o(-0.8, 53), o(0.8, 53), o(0.8, 54.8), o(-0.8, 54.8)], [c, 0, n]);
    }
    rail(m, "yellow", closed(circle(CU, zc, 17.4, 12)), 59.2, 12, 1.2);
  });
  m.scope("red drum", () => {
    post(m, "red", CU, zc, 59.2, 69.8, 16.9, 16.9, 20, false);
    m.cap("floor", plan(circle(CU, zc, 16.9, 20)), 69.8);
    rail(m, "yellow", circle(CU, zc, 16.6, 14).filter((q) => q[0] > 11), 69.8, 12, 1.2, 1);
    // the machinery house and the winches between the A-frame's legs
    block(m, "house", 11, 25, 69.7, 73.4, zc - 7, zc + 7);
    for (const z of [-4.6, 0, 4.6]) endPane(m, "glass", 1, 25.03, zc + z - 1.6, zc + z + 1.6, 71, 72.4);
    for (const z of [-4, 4]) m.sweep("steel", "z", winch(28.6, 71.4, 1.5), zc + z - 2.6, winch(28.6, 71.4, 1.5), zc + z + 2.6);
    // the zigzag stair down its side
    for (const e of [1, -1]) beam(m, "yellow", p(14, 70, e * 16.2), p(26, 60.6, e * 17), 0.9, 0.5);
  });
  m.scope("counterweight", () => {
    // its underside hangs lowest at the back and rises over the tub's rim
    const low = plan(rounded(-7, -1, zc - 14.6, zc + 14.6, [[2.6, 2.6], [0.4, 0.4], [0.4, 0.4], [2.6, 2.6]], 3));
    const mid = plan(rounded(-7, 9.5, zc - 14.6, zc + 14.6, [[2.6, 2.6], [0.4, 0.4], [0.4, 0.4], [2.6, 2.6]], 3));
    m.cap("box", low, 56.5, false);
    m.loft("red", low, 56.5, mid, 60, false);
    m.prism("red", mid, 60, 74, false);
    m.cap("floor", mid, 74);
    rail(m, "yellow", closed(rounded(-6.6, 9.1, zc - 14.2, zc + 14.2, [[2.4, 2.4], [0.4, 0.4], [0.4, 0.4], [2.4, 2.4]], 1)), 74, 9, 1.3);
    for (const z of [-9, 9]) block(m, "house", 6.2, 8.6, 73.95, 76, zc + z - 1.6, zc + z + 1.6);
  });
  m.scope("A-frame", () => {
    const front = (y: number): Vec3 => p(lerp(36, 8.2, (y - 73) / (CAP - 73)), y, lerp(13, 5, (y - 73) / (CAP - 73)));
    const back = (y: number): Vec3 => p(4.5, y, lerp(9.8, 5, (y - 73) / (CAP - 73)));
    const side = (q: Vec3, e: number): Vec3 => [q[0], q[1], zc + e * (q[2] - zc)];
    for (const e of [1, -1]) {
      beam(m, "crane", side(front(72), e), side(front(CAP + 0.4), e), 3, 4.2);
      beam(m, "crane", side(back(73.8), e), side(back(CAP + 0.4), e), 2.4, 3.3);
      // struts between the back and the front leg
      beam(m, "crane", side(back(107), e), side(front(107), e), 1, 1.5);
      strut(m, "crane", side(back(120), e), side(front(110), e), 0.5, 4);
      strut(m, "crane", side(back(92), e), side(front(105), e), 0.5, 4);
      // the ladders' landings up the raked leg's upper face, and up the back leg
      for (const y of [79, 92, 98, 109, 115, 126]) {
        const q = side(front(y), e);
        block(m, "crane", q[0] + 1.6, q[0] + 4.4, y - 0.4, y, q[2] - 1.3, q[2] + 1.3);
        for (const d of [1, -1]) endPane(m, "yellow", d, q[0] + 4.38 + d * 0.05, q[2] - 1.3, q[2] + 1.3, y - 0.02, y + 1.2);
        strut(m, "yellow", [q[0] + 2.4, y + 0.2, q[2] + e * 1.2], [q[0] - 0.4, y + 6, q[2] + e * 1.2], 0.25);
      }
    }
    // the beams across: the raked pair's deep ones with their gangways, the lowest reaching out both sides
    const across = (y: number, half: number, u: number, t: number, h: number, walk: number): void => {
      solid(m, "crane", u - t / 2, u + t / 2, y - h, y, zc - half, zc + half);
      if (walk > 0) {
        solid(m, "crane", u + t / 2 - 0.1, u + t / 2 + walk, y - 0.6, y - 0.1, zc - half + 0.3, zc + half - 0.3);
        rail(m, "yellow", [[u + t / 2 + walk - 0.2, zc - half + 0.4], [u + t / 2 + walk - 0.2, zc + half - 0.4]], y - 0.1, 4, 1.3);
      }
    };
    across(86.5, 16.4, front(85)[0], 2.6, 3.2, 1.6);
    across(103, front(101.5)[2] - zc + 1, front(101.5)[0], 2.4, 3, 1.8);
    across(118.5, front(117)[2] - zc + 1, front(117)[0], 2.2, 2.6, 1.6);
    across(82, back(80.5)[2] - zc, 4.5, 2, 2.8, 0);
    across(108, back(107)[2] - zc, 4.5, 1.8, 2, 0);
    // the lowest beam's lamps at its ends
    for (const e of [1, -1]) block(m, "yellow", front(85)[0] - 1, front(85)[0] + 1, 86.45, 87.9, zc + e * 15.6 - 0.7, zc + e * 15.6 + 0.7);
    // the open grating behind the back legs
    for (const u of [0.4, -1.6, -3.6]) solid(m, "crane", u - 0.4, u + 0.4, 107.2, 107.8, zc - 8.4, zc + 8.4);
    for (const z of [-7, 0, 7]) solid(m, "crane", -4.2, 3.4, 106.6, 107.25, zc + z - 0.35, zc + z + 0.35);
    rail(m, "yellow", [[3, zc - 8.3], [-4, zc - 8.3], [-4, zc + 8.3], [3, zc + 8.3]], 107.8, 8, 1.3);
  });
  m.scope("A-frame cap", () => {
    const low = plan(rounded(2.4, 10.4, zc - 6.4, zc + 6.4, [[1, 1], [1, 1], [1, 1], [1, 1]], 1));
    const top = plan(rounded(0.4, 11.4, zc - 7.4, zc + 7.4, [[1, 1], [1, 1], [1, 1], [1, 1]], 1));
    m.loft("crane", low, 130.5, top, CAP, false);
    m.cap("crane", low, 130.5, false);
    m.prism("crane", top, CAP, 136, true);
    rail(m, "yellow", closed([[0.6, zc - 7.2], [11.2, zc - 7.2], [11.2, zc + 7.2], [0.6, zc + 7.2]]), 136, 6, 1.4);
    for (const z of spread(-5, 5, 4)) m.sweep("black", "z", winch(8, 136.4, 1.5), zc + z - 0.5, winch(8, 136.4, 1.5), zc + z + 0.5);
    for (const z of [-3, 3]) block(m, "steel", 2, 4.6, 135.9, 137.7, zc + z - 1.4, zc + z + 1.4);
  });
  m.scope("boom foot", () => {
    // the gangway over the drum's front edge, the feet's black yokes astride it
    solid(m, "crane", 33, 38.4, 71, 72.6, zc - 15.6, zc + 15.6);
    rail(m, "yellow", [[33.4, zc - 15.4], [38.2, zc - 15.4], [38.2, zc + 15.4], [33.4, zc + 15.4]], 72.6, 8, 1.3);
    for (const e of [1, -1]) {
      beam(m, "crane", p(35.7, 72, e * 13), p(33.4, 61.5, e * 12), 3.4, 2.8);
      beam(m, "crane", p(33.6, 72, e * 14.6), p(24, 63.6, e * 16.6), 1.8, 2.6);
      for (const d of [-2, 2]) solid(m, "crane", 34.2, 37.8, 72.5, 77.2, zc + e * 12.2 + d - 0.4, zc + e * 12.2 + d + 0.4);
      m.rod("steel", at(36, 75.5, zc + e * 12.2 - 2.8), at(36, 75.5, zc + e * 12.2 + 2.8), 0.9, 8);
    }
    // the driver's cab under the gangway, outboard
    const [z0, z1] = s > 0 ? [zc + 10.4, zc + 15] : [zc - 15, zc - 10.4];
    solid(m, "house", 36.4, 41.4, 66.6, 70.6, z0, z1);
    solid(m, "glass", 38, 41.6, 67.8, 69.8, z0 - 0.15, z1 + 0.15);
    solid(m, "crane", 35, 38, 70.5, 71.2, z0 + 0.1, z1 - 0.1);
  });
  drawBoom(m, zc, degrees, drop);
}

const winch = (u: number, y: number, r: number): Ring => Array.from({ length: 8 }, (_, k): P2 => [X(u) + Math.cos((k / 8) * Math.PI * 2) * r, y + Math.sin((k / 8) * Math.PI * 2) * r]);

function drawBoom(m: MeshBuilder, zc: number, degrees: number, drop: number): void {
  const c = Math.cos((degrees * Math.PI) / 180);
  const n = Math.sin((degrees * Math.PI) / 180);
  /** Along the boom, over its axis, across. */
  const q = (d: number, a: number, b: number): Vec3 => [FOOT[0] + c * d - n * a, FOOT[1] + n * d + c * a, zc + b];
  const v = (d: number, a: number, b: number): Vec3 => at(q(d, a, b)[0], q(d, a, b)[1], q(d, a, b)[2]);
  const over: Vec3 = [-n, c, 0];
  const under: Vec3 = [n, -c, 0];
  m.scope("boom legs", () => {
    for (const e of [1, -1]) {
      const frame = (f: [number, number, number, number]): Vec3[] => {
        const b = e * f[1];
        return [q(f[0], -f[3], b - f[2]), q(f[0], f[3], b - f[2]), q(f[0], f[3], b + f[2]), q(f[0], -f[3], b + f[2])];
      };
      lattice(m, "crane", frame(FRAMES[0]!), frame(FRAMES[1]!), 3, 0.62, 0.3);
      lattice(m, "crane", frame(FRAMES[1]!), frame(FRAMES[2]!), 6, 0.62, 0.3);
    }
    // the truss that ties them a quarter of the way up
    for (const d of [31, 34.5]) for (const a of [-2.8, 2.8]) strut(m, "crane", q(d, a, -10.4), q(d, a, 10.4), 0.6, 4);
    for (const a of [-2.8, 2.8]) for (const b of [-6, -2, 2]) strut(m, "crane", q(31, a, b), q(34.5, a, b + 4), 0.3);
    for (const d of [31, 34.5]) for (const b of [-6, -2, 2]) strut(m, "crane", q(d, -2.8, b), q(d, 2.8, b + 4), 0.3);
    beam(m, "yellow", q(31.6, 3.6, -5), q(34, 3.6, -5), 5, 0.4);
  });
  m.scope("boom head", () => {
    // the frame the luffing ropes pull at, then one tapering girder: plated below, lattice on the sides and the top
    m.slab("crane", [v(88.6, -3.9, -8.1), v(88.6, 4, -8.1), v(88.6, 4, 8.1), v(88.6, -3.9, 8.1)], [c * 2.4, n * 2.4, 0]);
    for (const e of [1, -1]) {
      m.slab("yellow", [v(86.2, 4.1, e * 7.6 - 0.9), v(86.2, 4.5, e * 7.6 - 0.9), v(86.2, 4.5, e * 7.6 + 0.9), v(86.2, 4.1, e * 7.6 + 0.9)], [c * 5.6, n * 5.6, 0]);
      m.slab("crane", [v(87, 3.9, e * 5.2 - 1.4), v(90.6, 3.9, e * 5.2 - 1.4), v(89.6, 6.2, e * 5.2 - 1.4), v(87.8, 6.2, e * 5.2 - 1.4)], [0, 0, 2.8]);
    }
    const a0: Vec3[] = [q(91, -2.9, -7.4), q(91, 3, -7.4), q(91, 3, 7.4), q(91, -2.9, 7.4)];
    const a1: Vec3[] = [q(119, -2.2, -3), q(119, 2.2, -3), q(119, 2.2, 3), q(119, -2.2, 3)];
    lattice(m, "crane", a0, a1, 5, 0.62, 0.34);
    m.slab("plate", [v(90.6, -3.6, -7.7), v(90.6, -3.6, 7.7), v(119, -2.8, 3.3), v(119, -2.8, -3.3)], [over[0] * 0.8, over[1] * 0.8, 0]);
    for (const b of [-3.6, 3.6]) m.slab("steel", [v(101, -3.75, b - 0.5), v(103, -3.7, b - 0.5), v(103, -3.7, b + 0.5), v(101, -3.75, b + 0.5)], [under[0] * 0.25, under[1] * 0.25, 0]);
  });
  // the red jib, bent down off the boom's line
  const bend = ((degrees - 24) * Math.PI) / 180;
  const root = q(118.4, 0, 0);
  const j = (d: number, a: number, b: number): Vec3 => [root[0] + Math.cos(bend) * d - Math.sin(bend) * a, root[1] + Math.sin(bend) * d + Math.cos(bend) * a, zc + b];
  m.scope("jib", () => {
    const ring = (d: number, lo: number, hi: number, w: number): Vec3[] => [j(d, lo, -w), j(d, hi, -w), j(d, hi, w), j(d, lo, w)];
    const st: Vec3[][] = [ring(-0.6, -3, 3.4, 3.5), ring(4.5, -2.6, 2.8, 2.9), ring(26, 0.4, 2.2, 1)];
    for (let i = 0; i + 1 < st.length; i++) {
      const a = st[i]!;
      const b = st[i + 1]!;
      face(m, "red", [a[0]!, b[0]!, b[1]!, a[1]!], [0, 0, -1]);
      face(m, "red", [a[3]!, b[3]!, b[2]!, a[2]!], [0, 0, 1]);
      face(m, "red", [a[1]!, b[1]!, b[2]!, a[2]!], [-Math.sin(bend), Math.cos(bend), 0]);
      face(m, i === 0 ? "red" : "plate", [a[0]!, b[0]!, b[3]!, a[3]!], [Math.sin(bend), -Math.cos(bend), 0]);
    }
    face(m, "red", st[0]!, [-1, 0, 0]);
    face(m, "red", st[2]!, [1, 0, 0]);
    const tip = j(26, 1, 0);
    m.rod("black", at(tip[0], tip[1], zc - 1.3), at(tip[0], tip[1], zc + 1.3), 1.5, 10);
    solid(m, "yellow", root[0] - 1.6, root[0] + 1.6, root[1] + 3.6, root[1] + 4.6, zc - 3.6, zc + 3.6);
  });
  m.scope("main hoist", () => {
    // four blocks side by side under the plated head's foot
    const o = q(89, -4, 0);
    solid(m, "steel", o[0] - 1, o[0] + 2.4, o[1] - 2, o[1] - 0.2, zc - 7.6, zc + 7.6);
    solid(m, "house", o[0] - 0.6, o[0] + 2, o[1] - 5, o[1] - 1.9, zc - 7.2, zc + 7.2);
    for (const b of [-5.6, -1.9, 1.9, 5.6]) {
      solid(m, "yellow", o[0] - 1, o[0] + 2.4, o[1] - 7, o[1] - 4.9, zc + b - 1.5, zc + b + 1.5);
      solid(m, "black", o[0] + 0.3, o[0] + 1.1, o[1] - 8.6, o[1] - 6.9, zc + b - 0.5, zc + b + 0.5);
    }
    for (const b of [-3.8, 0, 3.8]) solid(m, "black", o[0] - 0.7, o[0] + 2.1, o[1] - 4.7, o[1] - 2.2, zc + b - 0.35, zc + b + 0.35);
  });
  m.scope("auxiliary hoist", () => {
    const o = j(2.6, -2.9, 0);
    for (const b of [-1.6, 1.6]) strut(m, "rope", [o[0], o[1], zc + b], [o[0], o[1] - 4, zc + b], 0.2);
    solid(m, "steel", o[0] - 1.2, o[0] + 1.2, o[1] - 1.2, o[1] + 0.6, zc - 2.8, zc + 2.8);
    solid(m, "yellow", o[0] - 1.3, o[0] + 1.3, o[1] - 7.2, o[1] - 3.8, zc - 2.4, zc + 2.4);
    solid(m, "black", o[0] - 0.4, o[0] + 0.4, o[1] - 9.4, o[1] - 7.1, zc - 1.1, zc + 1.1);
  });
  m.scope("whip hoist", () => {
    const o = j(27.2, 0.6, 0);
    for (const b of [-0.5, 0.5]) strut(m, "rope", [o[0], o[1], zc + b], [o[0], o[1] - drop, zc + b * 0.5], 0.13);
    post(m, "yellow", o[0], zc, o[1] - drop - 2.6, o[1] - drop, 0.5, 0.95, 6);
    solid(m, "black", o[0] - 0.25, o[0] + 0.25, o[1] - drop - 4, o[1] - drop - 2.5, zc - 0.5, zc + 0.5);
  });
  m.scope("ropes", () => {
    const h = q(88.6, 5.6, 0);
    for (const b of spread(-5.6, 5.6, 10)) strut(m, "rope", [10, 137.4, zc + b], [h[0], h[1], zc + b * 1.05], 0.2);
    // the falls down inside and behind the A-frame, and the hoists' ropes up the boom
    for (const b of [-5, -2, 2, 5]) strut(m, "rope", [1, CAP, zc + b], [-2.6, 74, zc + b * 1.3], 0.13);
    for (const b of [-3.6, -1.2, 1.2, 3.6]) strut(m, "rope", [7.4, 131, zc + b], [28.6, 71.4, zc + b * 1.4], 0.13);
    for (const b of [-2, 0.7, 2]) strut(m, "rope", q(6, 2, b * 1.6), q(88.7, 2.8, b), 0.14);
  });
}

// --- the house ---------------------------------------------------------------------------

/** The house's levels: after and forward end, inboard and outboard side (to port), floor, and the forward inboard corner's radius. */
const LEVELS: Array<[number, number, number, number, number, number]> = [
  [121, 175.5, -12.6, -37.6, DECK - 0.05, 2.5],
  [120.4, 175.5, -12.2, -37.6, 52.8, 2.5],
  [119.6, 175.8, -11.6, -38.2, 56.1, 3],
  [118.4, 176.4, -11, -39, 59.4, 3.5],
  [117, 178.2, -10.2, -41.5, 62.7, 5],
  [116.2, 178.6, -9.8, -41.5, 66, 5],
  [118, 174.5, -11.6, -39.5, 69.3, 5],
];
const STEP = 3.3;

function drawHouse(m: MeshBuilder): void {
  LEVELS.forEach((l, k) => m.scope(`level ${k + 1}`, () => {
    const cut: P2[] = [[1.5, 1.5], [1.5, 1.5], [l[5], l[5]], [4.5, 6]];
    // the ring's z1 side is inboard: its after corner is cut wide, its forward one rounded
    const wall = plan(rounded(l[0], l[1], l[3], l[2], cut, 3));
    const top = l[4] + STEP;
    m.prism("house", wall, l[4], top - 0.25, false);
    // the deck over it runs out past the walls all round, railed
    const lip = k >= 6 ? 0.6 : 2.1;
    const edge = rounded(l[0] - lip, l[1] + (k < 3 ? 0.3 : lip), l[3] - (k < 4 ? 1 : lip), l[2] + lip, cut, 3);
    deckSlab(m, "house", edge, top - 0.3, top, k === 6 ? "roof" : "house");
    rail(m, "house", closed(rounded(l[0] - lip + 0.2, l[1] + (k < 3 ? 0.1 : lip - 0.2), l[3] - (k < 4 ? 0.8 : lip - 0.2), l[2] + lip - 0.2, cut, 1)), top, 13, 1.15, 1);
    // cabin windows: small and square, in the two long sides, forward and aft
    const y = l[4] + 1.35;
    for (const u of spread(l[0] + 8, l[1] - l[5] - 2, 12)) {
      face(m, "glass", [[u - 0.45, y, l[2] + 0.04], [u + 0.45, y, l[2] + 0.04], [u + 0.45, y + 1, l[2] + 0.04], [u - 0.45, y + 1, l[2] + 0.04]], [0, 0, 1]);
      if (u > 152 || k > 4) face(m, "glass", [[u - 0.45, y, l[3] - 0.04], [u + 0.45, y, l[3] - 0.04], [u + 0.45, y + 1, l[3] - 0.04], [u - 0.45, y + 1, l[3] - 0.04]], [0, 0, -1]);
    }
    for (const z of spread(l[3] + 3, l[2] - l[5] - 1.5, 7)) endPane(m, "glass", 1, l[1] + 0.04, z - 0.45, z + 0.45, y, y + 1);
    for (const z of spread(l[3] + 3, l[2] - 8, 6)) endPane(m, "glass", -1, l[0] - 0.04, z - 0.45, z + 0.45, y, y + 1);
  }));
  m.scope("wheelhouse", () => {
    // at the after end, over the working deck: rounded in facets, tall panes leaning out all round under a broad roof
    const r: P2[] = [[4.5, 5], [1, 1], [1, 1], [6.5, 9]];
    const ring = (g: number): P2[] => rounded(113 - g, 131 + g * 0.3, -39 - g, -8.4 + g, r, 3);
    const y0 = 69.3 + STEP;
    deckSlab(m, "house", ring(1.2), y0 - 0.1, y0 + 0.5);
    m.loft("house", plan(ring(0)), y0 + 0.4, plan(ring(0.3)), y0 + 1.7, false);
    m.loft("house", plan(ring(0.3)), y0 + 1.7, plan(ring(0.9)), y0 + 4.1, false);
    const lo = ring(0.36);
    const hi = ring(0.96);
    for (let i = 0; i < lo.length; i++) {
      const k = (i + 1) % lo.length;
      const a = lo[i]!;
      const b = lo[k]!;
      const c = hi[k]!;
      const d = hi[i]!;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 1.2) continue;
      const mu = (a[0] + b[0]) / 2 - 122;
      const mz = (a[1] + b[1]) / 2 + 23.7;
      const nn = Math.max(1, Math.round(len / 2.6));
      for (let w = 0; w < nn; w++) {
        const t0 = (w + 0.09) / nn;
        const t1 = (w + 0.91) / nn;
        const pt = (t: number, v: number): Vec3 => {
          const pu = lerp(lerp(a[0], b[0], t), lerp(d[0], c[0], t), v);
          const pz = lerp(lerp(a[1], b[1], t), lerp(d[1], c[1], t), v);
          return [pu, lerp(y0 + 1.7, y0 + 4.1, v), pz];
        };
        face(m, "glass", [pt(t0, 0.06), pt(t1, 0.06), pt(t1, 0.94), pt(t0, 0.94)], [mu, 0, mz]);
      }
    }
    m.prism("house", plan(ring(1.3)), y0 + 4, y0 + 4.7, false);
    m.cap("house", plan(ring(1.3)), y0 + 4, false);
    m.loft("house", plan(ring(1.3)), y0 + 4.7, plan(ring(-0.6)), y0 + 5.4, false);
    m.cap("roof", plan(ring(-0.6)), y0 + 5.4);
    rail(m, "house", closed(rounded(114.5, 130, -37.5, -10, [[4, 4], [0.5, 0.5], [0.5, 0.5], [6, 8]], 1)), y0 + 5.4, 12, 1.15, 1);
  });
  m.scope("masts", () => {
    const roof = 72.6;
    // the lattice mast with its radars, the dome on its tower, the vent tower, the small domes
    lattice(m, "house", square(155, roof, -24, 2.6), square(155, 88, -24, 1.4), 3, 0.24, 0.13);
    lattice(m, "house", square(155, 88, -24, 1.4), square(155, 99, -24, 0.8), 2, 0.2, 0.12);
    for (const y of [81, 88, 94]) {
      const h = y > 90 ? 2 : 3.2;
      solid(m, "house", 155 - h, 155 + h, y, y + 0.3, -24 - h, -24 + h);
      rail(m, "house", closed([[155 - h, -24 - h], [155 + h, -24 - h], [155 + h, -24 + h], [155 - h, -24 + h]]), y + 0.3, 9, 1.1, 1);
    }
    solid(m, "house", 157.6, 158, 89.6, 90.1, -28.4, -19.6);
    solid(m, "house", 151.8, 152.2, 83, 83.5, -27.6, -20.4);
    for (const z of [-25.6, -22.4]) post(m, "house", 155, z, 99, 102.6, 0.12, 0.08, 4);
    post(m, "red", 155, -24, 99, 100, 0.5, 0.5, 6);
    lattice(m, "house", square(146, roof, -33, 1.3), square(146, 85, -33, 1), 3, 0.2, 0.12);
    ball(m, "house", 146, 87.3, -33, 2.5);
    lattice(m, "house", square(143, roof, -15.5, 2), square(143, 89, -15.5, 2), 3, 0.24, 0.13);
    for (const d of [-1, 1]) for (const e of [-1, 1]) post(m, "house", 143 + d, -15.5 + e, roof, 91.4, 0.45, 0.45, 5);
    for (const y of [80, 88.6]) solid(m, "house", 140.4, 145.6, y, y + 0.3, -18.1, -12.9);
    for (const w of [[166, -16, 1.2], [170, -35, 1.2], [160, -36, 1.5], [136, -35, 1]] as number[][]) {
      post(m, "house", w[0]!, w[1]!, roof, roof + 2, 0.4, 0.4, 6, false);
      ball(m, "house", w[0]!, roof + 2.6, w[1]!, w[2]!);
    }
    block(m, "house", 134, 141, roof - 0.05, roof + 3.4, -34, -20);
    block(m, "house", 161, 170, roof - 0.05, roof + 2.6, -32, -18);
    block(m, "steel", 149, 151.4, roof - 0.05, roof + 2, -20, -14);
  });
  m.scope("outboard side", () => {
    // the store and lift trunk against the ship's side, balconies and the zigzag stair, the rescue boat
    block(m, "house", 161, 171, DECK - 0.05, 60.4, -44.5, -37.4);
    for (const u of spread(162, 170, 6)) solid(m, "steel", u - 0.4, u + 0.4, 55.4, 59.6, -44.75, -44.4);
    solid(m, "house", 152, 175, 62.4, 62.75, -46, -40.4);
    rail(m, "house", [[175, -41], [175, -45.8], [152, -45.8]], 62.75, 5, 1.15);
    for (let i = 0; i < 4; i++) {
      const y = DECK + i * STEP;
      const [a, b] = i % 2 ? [159, 154] : [154, 159];
      beam(m, "house", [a, y, -46.6], [b, y + STEP, -46.6], 1.4, 0.5);
      solid(m, "house", 152.4, 160.6, y + STEP - 0.3, y + STEP, -47.5, -39);
    }
    boat(m, "boat", [163.5, 52.4, -47.8], [170.5, 52.4, -47.8], 1.1);
    for (const u of [164.5, 169.5]) solid(m, "house", u - 0.2, u + 0.2, DECK - 0.1, 51.7, -48.4, -47.2);
    block(m, "yellow", 151, 153, DECK - 0.05, 53.6, -49, -45);
  });
}

function ball(m: MeshBuilder, mat: string, u: number, y: number, z: number, r: number): void {
  const ring = (f: number): Ring => plan(circle(u, z, r * f, 8));
  m.loft(mat, ring(0.5), y - r * 0.86, ring(1), y - r * 0.05, false);
  m.loft(mat, ring(1), y - r * 0.05, ring(0.74), y + r * 0.66, false);
  m.loft(mat, ring(0.74), y + r * 0.66, ring(0.2), y + r, true);
}

/** A closed boat from its stern a to its nose b, r its half-breadth: a rounded hull, pointed forward, a dark window band aft. */
function boat(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, r: number): void {
  const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  const t: Vec3 = [d[0] / len, d[1] / len, d[2] / len];
  // across: level, square to the boat's plan
  const l = Math.hypot(t[0], t[2]);
  const w: Vec3 = [-t[2] / l, 0, t[0] / l];
  const up: Vec3 = [w[1] * t[2] - w[2] * t[1], w[2] * t[0] - w[0] * t[2], w[0] * t[1] - w[1] * t[0]];
  const e = up[1] < 0 ? -1 : 1;
  const st: Array<[number, number]> = [[0, 0.62], [0.1, 0.95], [0.55, 1], [0.82, 0.72], [1, 0.12]];
  const ring = (f: number, k: number): Vec3[] => Array.from({ length: 8 }, (_, i): Vec3 => {
    const v = ((i + 0.5) / 8) * Math.PI * 2;
    const cw = Math.cos(v) * r * k;
    const cu = Math.sin(v) * r * 1.08 * k * e;
    return [a[0] + d[0] * f + w[0] * cw + up[0] * cu, a[1] + d[1] * f + w[1] * cw + up[1] * cu, a[2] + d[2] * f + w[2] * cw + up[2] * cu];
  });
  for (let i = 0; i + 1 < st.length; i++) {
    const r0 = ring(st[i]![0], st[i]![1]);
    const r1 = ring(st[i + 1]![0], st[i + 1]![1]);
    const c = mix(a, b, (st[i]![0] + st[i + 1]![0]) / 2);
    for (let k = 0; k < 8; k++) {
      const h = (k + 1) % 8;
      const p = mix(r0[k]!, r1[h]!, 0.5);
      face(m, mat, [r0[k]!, r0[h]!, r1[h]!, r1[k]!], [p[0] - c[0], p[1] - c[1], p[2] - c[2]]);
    }
  }
  face(m, mat, ring(0, 0.62), [-t[0], -t[1], -t[2]]);
  face(m, mat, ring(1, 0.12), t);
  // the coxswain's hump near the stern, glazed forward
  const h0 = mix(a, b, 0.16);
  const h1 = mix(a, b, 0.3);
  const g = (q: Vec3, x: number, y: number): Vec3 => [q[0] + w[0] * x + up[0] * y * e, q[1] + w[1] * x + up[1] * y * e, q[2] + w[2] * x + up[2] * y * e];
  const o = r * 0.85;
  const v = r * 1.42;
  const n = r * 0.5;
  const f0 = [g(h0, -n, o), g(h0, n, o), g(h0, n, v), g(h0, -n, v)];
  const f1 = [g(h1, -n, o), g(h1, n, o), g(h1, n * 0.8, v * 0.94), g(h1, -n * 0.8, v * 0.94)];
  face(m, mat, [f0[3]!, f0[2]!, f1[2]!, f1[3]!], [up[0] * e, up[1] * e, up[2] * e]);
  face(m, mat, [f0[0]!, f0[3]!, f1[3]!, f1[0]!], [-w[0], 0, -w[2]]);
  face(m, mat, [f0[1]!, f0[2]!, f1[2]!, f1[1]!], w);
  face(m, mat, f0, [-t[0], -t[1], -t[2]]);
  face(m, "glass", f1, t);
}

/**
 * A freefall boat on its ramp, nose down and outward: the foot of the ramp at (u, y, z), the way it falls (du, dz), `run` long in
 * plan and `rise` high; white guides each side, their hangers over it and the struts down to the deck.
 */
function freefall(m: MeshBuilder, u: number, y: number, z: number, du: number, dz: number, run: number, rise: number, floor: number): void {
  const q = (t: number, h: number, w: number): Vec3 => [u - du * run * t - dz * w, y + rise * t + h, z - dz * run * t + du * w];
  boat(m, "boat", q(0.93, 2.2, 0), q(0.08, 2.2, 0), 1.75);
  for (const e of [1, -1]) {
    strut(m, "house", q(0, 0, e * 2), q(1, 0, e * 2), 0.34);
    strut(m, "house", q(0.02, 0, e * 2.3), q(0.34, 5, e * 2.3), 0.36);
    strut(m, "house", q(0.34, 5, e * 2.3), q(1, 4.4, e * 2.3), 0.36);
    strut(m, "house", q(1, 0, e * 2.1), q(1, 4.5, e * 2.3), 0.32);
    strut(m, "house", q(0.4, 0, e * 2), q(0.62, 4.7, e * 2.3), 0.18);
    // the feet of the ramp
    const a = q(0.25, 0, e * 2);
    const b = q(0.95, 0, e * 2);
    const c = q(0.6, 0, e * 2);
    strut(m, "house", a, [c[0], floor, c[2]], 0.24);
    strut(m, "house", [c[0], floor, c[2]], c, 0.24);
    strut(m, "house", b, [b[0], floor, b[2]], 0.24);
  }
  strut(m, "house", q(1, 4.4, -2.3), q(1, 4.4, 2.3), 0.28, 4);
  strut(m, "house", q(0.36, 5, -2.3), q(0.36, 5, 2.3), 0.24, 4);
  const h = q(0.8, 4.5, 0);
  solid(m, "yellow", h[0] - 0.7, h[0] + 0.7, h[1] - 0.6, h[1] + 0.5, h[2] - 0.7, h[2] + 0.7);
}

function drawBoats(m: MeshBuilder): void {
  // three over the bow, their ramps' feet out ahead of the deck box; three on each side in the gap by the funnel walls
  for (const z of [-17, -25, -33]) freefall(m, 190.5, 50.6, z, 1, 0, 15, 11, 50.4);
  m.scope("bow boats' platform", () => {
    for (const z of [-20, -28, -36, -12.5]) {
      strut(m, "house", [175, 50.6, z], [190.5, 50.6, z], 0.35, 4);
      strut(m, "house", [181.6, 47, z], [190.5, 50.4, z], 0.28, 4);
    }
    for (const u of [184, 187.3, 190.5]) strut(m, "house", [u, 50.6, -36], [u, 50.6, -12.5], 0.28, 4);
    rail(m, "yellow", [[182.4, -12.2], [190.4, -12.2]], 50.8, 3, 1.2);
    rail(m, "yellow", [[182.4, -36.3], [190.4, -36.3]], 50.8, 3, 1.2);
  });
  for (const s of [1, -1]) for (const u of [133.4, 139.2, 145]) freefall(m, u + (s > 0 ? 4.5 : 0), 52, s * 50.4, 0, s, 11, 11, DECK);
}

function drawHelideck(m: MeshBuilder): void {
  const U = 198.2;
  const Z = -34;
  const Y = 73.5;
  const oct = (r: number): P2[] => circle(U, Z, r, 8);
  const flat = 14.6 / Math.cos(Math.PI / 8);
  m.scope("floor", () => {
    deckSlab(m, "truss", oct(flat), Y - 0.8, Y, "pad");
    // the painted ring, the yellow edge and the letter every helicopter deck carries
    const band = (r0: number, r1: number, mat: string, y: number, n: number): void => {
      const a = circle(U, Z, r0, n);
      const b = circle(U, Z, r1, n);
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        face(m, mat, [[a[i]![0], y, a[i]![1]], [a[k]![0], y, a[k]![1]], [b[k]![0], y, b[k]![1]], [b[i]![0], y, b[i]![1]]], [0, 1, 0]);
      }
    };
    band(flat - 1.1, flat - 0.5, "house", Y + 0.04, 8);
    band(6, 7.2, "yellow", Y + 0.04, 20);
    for (const d of [-1.7, 1.7]) face(m, "house", [[U - 2.2, Y + 0.04, Z + d - 0.4], [U + 2.2, Y + 0.04, Z + d - 0.4], [U + 2.2, Y + 0.04, Z + d + 0.4], [U - 2.2, Y + 0.04, Z + d + 0.4]], [0, 1, 0]);
    face(m, "house", [[U - 0.4, Y + 0.04, Z - 1.3], [U + 0.4, Y + 0.04, Z - 1.3], [U + 0.4, Y + 0.04, Z + 1.3], [U - 0.4, Y + 0.04, Z + 1.3]], [0, 1, 0]);
    rail(m, "steel", closed(oct(flat + 0.1)), Y - 0.1, 7, 0.9);
    for (const z of [Z - 13.4, Z + 13.4]) block(m, "red", U - 9.5, U - 7.5, Y - 0.1, Y + 1.4, z - 0.8, z + 0.8);
  });
  m.scope("trusses", () => {
    const low = Y - 5;
    for (const z of [Z - 10.5, Z - 3.6, Z + 3.6, Z + 10.5]) {
      const w = Math.abs(z - Z) > 8 ? 9.5 : 13.2;
      solid(m, "truss", U - w, U + w, Y - 1.7, Y - 0.75, z - 0.3, z + 0.3);
      strut(m, "truss", [U - w - 2, low, z], [U + 5, low, z], 0.4, 4);
      strut(m, "truss", [U + 5, low, z], [U + w, Y - 1.2, z], 0.36, 4);
      const k = [U - w, U - 5, U, U + 5];
      for (let i = 0; i + 1 < k.length; i++) {
        const mid = (k[i]! + k[i + 1]!) / 2;
        strut(m, "truss", [k[i]!, low, z], [mid, Y - 1.2, z], 0.24);
        strut(m, "truss", [mid, Y - 1.2, z], [k[i + 1]!, low, z], 0.24);
      }
    }
    for (const u of [U - 9, U, U + 5]) {
      strut(m, "truss", [u, low, Z - 10.5], [u, low, Z + 10.5], 0.36, 4);
      solid(m, "truss", u - 0.3, u + 0.3, Y - 1.9, Y - 0.85, Z - 13, Z + 13);
      for (const z of [-5, 5]) {
        strut(m, "truss", [u, low, Z + z - 3.5], [u, Y - 1.2, Z + z], 0.22);
        strut(m, "truss", [u, Y - 1.2, Z + z], [u, low, Z + z + 3.5], 0.22);
      }
    }
  });
  m.scope("legs", () => {
    // two thick legs lean out from the bow's edge, thinner ones back to the house
    for (const z of [Z - 7.6, Z + 7.6]) {
      strut(m, "house", [181, DECK - 0.4, z], [U + 5, Y - 5, z], 0.95, 8);
      strut(m, "house", [178.4, 64, z], [U + 5, Y - 5, z], 0.42, 5);
      strut(m, "house", [178.4, 64, z], [U - 9, Y - 5, z], 0.42, 5);
      strut(m, "house", [190.6, 59.8, z], [U - 4, Y - 5, z], 0.36, 5);
    }
    strut(m, "house", [192, 61, Z - 7.6], [192, 61, Z + 7.6], 0.36, 5);
    strut(m, "house", [186, 53.9, Z - 7.6], [192, 61, Z + 7.6], 0.26, 4);
    solid(m, "steel", 177, 185.4, Y - 1.4, Y - 0.9, Z + 3, Z + 6);
    rail(m, "steel", [[177, Z + 3.1], [184.4, Z + 3.1]], Y - 0.9, 4, 1.1);
    rail(m, "steel", [[177, Z + 5.9], [184.4, Z + 5.9]], Y - 0.9, 4, 1.1);
  });
}

// --- funnels and the deck ------------------------------------------------------------------

/** An exhaust pipe standing on y0 and bent aft at the top. */
function pipe(m: MeshBuilder, u: number, z: number, y0: number, y1: number): void {
  strut(m, "pipe", [u, y0, z], [u, y1, z], 0.75, 6);
  m.rod("pipe", at(u + 0.2, y1 - 0.5, z), at(u - 1.7, y1 + 1.3, z), 0.75, 6);
}

function drawFunnels(m: MeshBuilder): void {
  m.scope("starboard funnel walls", () => {
    // the outer wall: straight down to y 61, then its after edge and its face draw in to the deck
    for (const w of [{ z: 44.4, o: 50.9, i: 0 }, { z: 26.8, o: 33.2, i: 1 }]) {
      const top = plan([[111, w.z], [135.4, w.z], [135.4, w.o], [111, w.o]]);
      const foot = w.i ? top : plan([[116, w.z], [133, w.z], [133, w.o - 3.4], [116, w.o - 3.4]]);
      m.loft("red", foot, DECK - 0.05, top, 61, false);
      m.prism("red", top, 61, 86, false);
      m.cap("redDark", top, 86);
      for (const u of [113, 115.6, 118.2, 125.4, 128, 130.6, 133.2]) pipe(m, u, (w.z + w.o) / 2, 85.9, 88.8);
      for (const u of [112.8, 115.2, 117.6, 126.6, 129, 131.4]) sidePane(m, "steel", 1, w.o + 0.04, u, u + 1.7, 82, 84.4);
    }
    for (const u of spread(112.2, 131.8, 8)) sidePane(m, "steel", 1, 50.94, u, u + 2, 66.4, 69.6);
    // between them: the red base, the dark gap over it with its yellow gangways and the silencers
    block(m, "red", 113, 135, DECK - 0.05, 57.5, 33, 44.6);
    block(m, "redDark", 121, 134.6, 57.4, 74, 33.1, 44.5);
    block(m, "red", 114.5, 121.2, 57.4, 63.3, 33.05, 36.8);
    for (const y of [63.5, 69.6, 75.4]) {
      solid(m, "yellow", 114, 122, y, y + 0.4, 33.05, 44.45);
      rail(m, "yellow", [[114.2, 33.4], [114.2, 44.2]], y + 0.4, 5, 1.3);
    }
    for (const z of [36, 41]) m.rod("steel", at(123, 77.6, z), at(134, 77.6, z), 1.7, 8);
    endPane(m, "recess", -1, 112.96, 36, 41.4, 50.4, 56);
    solid(m, "yellow", 121, 126, 77.5, 78, 20.4, 26.9);
    rail(m, "yellow", [[121, 26.6], [121, 20.6], [126, 20.6], [126, 26.6]], 78, 4, 1.3);
  });
  m.scope("starboard deck house", () => {
    block(m, "house", 135.3, 156, DECK - 0.05, 71.4, 27.2, 38.6);
    block(m, "house", 152.4, 156, DECK - 0.05, 71.4, 38.5, 50.4);
    for (const z of spread(39.5, 49.5, 5)) endPane(m, "steel", 1, 156.04, z - 0.12, z + 0.12, 50.5, 70.8);
    for (const y of [56, 62, 68]) endPane(m, "steel", 1, 156.05, 39, 50, y - 0.1, y + 0.1);
    rail(m, "house", closed([[136, 27.6], [155.6, 27.6], [155.6, 38.2], [136, 38.2]]), 71.4, 6, 1.2);
    solid(m, "steel", 144, 148, 71.3, 74.6, 30, 35);
    // the open stair tower forward of it
    for (const y of [54, 58.5, 63, 67.5]) {
      solid(m, "house", 156, 163, y, y + 0.35, 28.4, 37);
      rail(m, "house", [[156, 28.6], [162.8, 28.6], [162.8, 36.8], [156, 36.8]], y + 0.35, 8, 1.2, 1);
    }
    for (const z of [28.8, 36.6]) for (const u of [159.4, 162.6]) solid(m, "house", u - 0.2, u + 0.2, DECK - 0.1, 67.6, z - 0.2, z + 0.2);
    for (const y of [49.5, 54, 58.5, 63]) beam(m, "house", [157, y + 0.2, 30.5], [162, y + 4.6, 30.5], 1.6, 0.4);
    block(m, "red", 157, 162.6, 63.3, 66, 30, 36);
  });
  m.scope("port funnel wall", () => {
    // the tall wall forward, a step down aft to the low engine casing with its open bays
    solid(m, "red", 124.6, 129.6, DECK - 0.05, 78.4, -50.9, -39.6);
    m.slab("red", [at(124.8, DECK, -50.9), at(113.5, DECK, -50.9), at(113.5, 66.4, -50.9), at(118, 69.8, -50.9), at(124.8, 69.8, -50.9)], [0, 0, 11.3]);
    for (const y of [57.6, 61.9]) for (const u of [114.4, 117.9, 121.4]) {
      sidePane(m, "recess", -1, 50.94, u, u + 2.8, y, y + 3.4);
      sidePane(m, "steel", -1, 50.98, u + 0.5, u + 1.2, y + 0.3, y + 2.4);
      sidePane(m, "steel", -1, 50.98, u + 1.6, u + 2.3, y + 0.3, y + 2.4);
    }
    sidePane(m, "recess", -1, 50.94, 114.4, 123.4, 50.6, 55);
    for (const y of [55, 58, 64]) sidePane(m, "recess", -1, 50.94, 126, 127.2, y, y + 1.2);
    for (const z of [-48, -43.5]) sidePaneAft(m, z);
    solid(m, "steel", 114.6, 124.7, 72.65, 73.2, -50.6, -40);
    rail(m, "yellow", [[124.6, -50.4], [114.8, -50.4], [114.8, -40.2], [124.6, -40.2]], 73.2, 3.4, 1.4);
    rail(m, "yellow", [[118.4, -50.4], [114, -50.4]], 66.4, 3, 1.2);
    block(m, "yellow", 116.5, 123.6, 73.1, 76, -48, -42);
    for (const u of [115, 119.6, 124]) solid(m, "red", u - 0.3, u + 0.3, 69.7, 72.7, -50, -49.4);
    // the canopy over the boats, and the white wall forward of them
    solid(m, "house", 147.6, 150, DECK - 0.05, 71.8, -50.8, -37.6);
    solid(m, "canopy", 129.5, 147.7, 70.6, 71.6, -50.6, -41.6);
    rail(m, "house", [[129.8, -50.4], [149.8, -50.4]], 71.8, 4, 1.2);
    strut(m, "house", [158, DECK, -50.2], [150, 58.5, -50.2], 0.32, 4);
    solid(m, "house", 150, 156, 54.6, 55, -50.4, -47.4);
  });
}

/** The engine casing's fans, seen from aft. */
function sidePaneAft(m: MeshBuilder, z: number): void {
  for (const y of [52, 57, 62]) endPane(m, "recess", -1, 113.46, z - 1.3, z + 1.3, y, y + 2.6);
}

function drawAuxCrane(m: MeshBuilder): void {
  const U = 183.4;
  const Z = 46.8;
  m.scope("pedestal", () => {
    m.loft("box", plan(circle(U, Z, 1.6, 12)), 41.6, plan(circle(U, Z, 2.7, 12)), 43.4, false);
    m.cap("box", plan(circle(U, Z, 1.6, 12)), 41.6, false);
    post(m, "box", U, Z, 43.4, 62.4, 2.7, 2.7, 12, false);
    for (const y of [53, 62.2]) {
      const r = y > 60 ? 4.1 : 3.8;
      deckSlab(m, "steel", circle(U, Z, r, 10), y, y + 0.35);
      rail(m, "yellow", closed(circle(U, Z, r - 0.1, 8)), y + 0.35, 9, 1.2, 1);
    }
    beam(m, "yellow", [U - 3, 53.5, Z - 3.2], [U + 2.6, 62.2, Z - 3.2], 1, 0.4);
  });
  m.scope("column", () => {
    post(m, "red", U, Z, 62.5, 66.6, 2.3, 3.1, 12);
    deckSlab(m, "steel", circle(U, Z, 4, 10), 66.5, 66.9);
    rail(m, "yellow", closed(circle(U, Z, 3.9, 8)), 66.9, 9, 1.2, 1);
    // a slab-sided tower, upright forward, its after edge raked
    m.slab("red", [at(U + 2.6, 66.8, Z - 1.9), at(U - 3, 66.8, Z - 1.9), at(U - 2.6, 72, Z - 1.9), at(U + 0.2, 88.4, Z - 1.9), at(U + 2.2, 88.4, Z - 1.9)], [0, 0, 3.8]);
    strut(m, "red", [U + 1.2, 88, Z], [U - 2, 91.2, Z], 0.6, 6);
    solid(m, "house", U - 5.2, U - 2.6, 67, 69.6, Z + 1.95, Z + 3.9);
    solid(m, "glass", U - 5.35, U - 4, 68, 69.2, Z + 1.8, Z + 4);
  });
  m.scope("jib", () => {
    const a = 62;
    const c = Math.cos((a * Math.PI) / 180);
    const n = Math.sin((a * Math.PI) / 180);
    const q = (d: number, o: number, b: number): Vec3 => [U - 3 - c * d - n * o, 69.4 + n * d - c * o, Z + b - d * 0.05];
    const f = (d: number, h: number): Vec3[] => [q(d, -h, -h), q(d, h, -h), q(d, h, h), q(d, -h, h)];
    lattice(m, "crane", f(0, 0.8), f(9, 1.7), 1, 0.28, 0.15);
    lattice(m, "crane", f(9, 1.7), f(48, 1.2), 8, 0.28, 0.15);
    const e = q(48, 0, 0);
    const h = q(50.6, 0, 0);
    const tip: Vec3 = [h[0] - 7.4, h[1] + 6.4, h[2] - 0.4];
    beam(m, "red", e, h, 3, 3);
    beam(m, "red", h, tip, 1.5, 1.5);
    for (const b of [-0.8, 0.8]) strut(m, "rope", [U - 1.6, 90.8, Z + b], q(47, -1.3, b), 0.12);
    strut(m, "rope", tip, [tip[0], tip[1] - 26, tip[2]], 0.12);
    solid(m, "yellow", tip[0] - 0.6, tip[0] + 0.6, tip[1] - 28.6, tip[1] - 26, tip[2] - 0.6, tip[2] + 0.6);
  });
}

function drawDeck(m: MeshBuilder): void {
  m.scope("control cabin", () => {
    // the glazed white cabin by the port crane's tub, looking over the stern
    post(m, "box", 4.2, -46.4, DECK - 0.05, 53, 1, 1, 8, false);
    const o = (r: number): Ring => plan(circle(4.2, -46.4, r, 8));
    m.loft("house", o(2.6), 52.4, o(3.9), 53.6, false);
    m.cap("house", o(2.6), 52.4, false);
    m.prism("house", o(3.9), 53.6, 54.7, false);
    m.loft("glass", o(3.7), 54.7, o(4), 56.4, false);
    m.prism("house", o(4.2), 56.4, 57.2, false);
    m.cap("house", o(4.2), 56.4, false);
    m.cap("house", o(4.2), 57.2);
    rail(m, "house", closed(circle(4.2, -46.4, 4, 8)), 57.2, 9, 1.1);
    for (let k = 0; k < 8; k++) {
      const p = circle(4.2, -46.4, 3.85, 8)[k]!;
      m.box("house", X(p[0]), p[1], 0.35, 0.35, 54.65, 56.45, 0, false);
    }
  });
  m.scope("crawler crane", () => {
    const [u, z] = [96, 4];
    for (const e of [-3.4, 3.4]) block(m, "black", u - 5.5, u + 5.5, DECK, DECK + 1.6, z + e - 0.8, z + e + 0.8);
    block(m, "red", u - 7, u + 3, DECK + 1.5, DECK + 5, z - 2, z + 2);
    block(m, "yellow", u + 0.6, u + 3.6, DECK + 1.6, DECK + 4.4, z + 2.1, z + 4);
    const foot: Vec3[] = [[u + 2, DECK + 3, z - 1.5], [u + 4.4, DECK + 3, z - 1.5], [u + 4.4, DECK + 3, z + 1.5], [u + 2, DECK + 3, z + 1.5]];
    const top: Vec3[] = [[u + 20.4, 111, z - 0.9], [u + 22, 110.6, z - 0.9], [u + 22, 110.6, z + 0.9], [u + 20.4, 111, z + 0.9]];
    lattice(m, "jibRed", foot, top, 8, 0.26, 0.14);
    beam(m, "red", [u + 21.2, 110.6, z], [u + 25.4, 114.4, z], 1.3, 1.3);
    strut(m, "jibRed", [u - 2, DECK + 4.8, z], [u - 9, DECK + 12, z], 0.35, 4);
    for (const b of [-0.6, 0.6]) strut(m, "rope", [u - 9, DECK + 12, z + b], [u + 20.6, 110.8, z + b], 0.12);
    strut(m, "rope", [u + 25.3, 114, z], [u + 25.3, 88, z], 0.1);
    solid(m, "yellow", u + 24.8, u + 25.8, 86.4, 88, z - 0.5, z + 0.5);
  });
  m.scope("deck cargo", () => {
    // [u0, u1, z0, z1, height, material]: cabinets by the tubs, containers, the red tanks by the bow, stores
    const boxes: Array<[number, number, number, number, number, string]> = [
      [37, 41, -49, -45.6, 4.4, "house"], [41.6, 45, -49, -45.2, 5.6, "house"], [46, 52, -48.6, -44, 3.6, "yellow"], [53, 58, -48, -43, 6, "blue"],
      [38, 44, 40, 48, 4.2, "house"], [45.5, 51.5, 43.6, 48, 5.2, "yellow"], [53, 59, 42, 48, 4, "steel"], [60, 66, 45.4, 48, 2.6, "yellow"],
      [64, 76, -48.6, -46, 2.6, "steel"], [78, 90, -48.6, -46, 2.6, "red"], [92, 104, -48.6, -46, 2.6, "yellow"], [36, 46, -8, 8, 3.4, "steel"], [48, 54, -14, -4, 5.4, "yellow"],
      [160.4, 172.6, 6, 8.5, 2.6, "red"], [160.4, 172.6, 9, 11.5, 2.6, "red"], [160.4, 172.6, 12, 14.5, 5.2, "red"], [166, 172, 16, 18.6, 5.2, "yellow"], [166, 172, 20, 26, 2.6, "red"],
      [164, 176, 38, 42, 3.6, "house"], [166, 174, 43, 47, 2.8, "steel"], [160, 171, -3, 3.4, 4.6, "house"], [172.5, 177, -4, 2, 3.2, "blue"],
    ];
    for (const b of boxes) block(m, b[5], b[0], b[1], DECK - 0.05, DECK + b[4], b[2], b[3]);
    // the pipe racks and the dark lashing frames amidships
    for (const z of [-26, -10, 24]) {
      for (const u of spread(62, 90, 3)) {
        solid(m, "black", u - 0.4, u + 0.4, DECK - 0.05, DECK + 5.4, z - 5.4, z - 4.6);
        solid(m, "black", u - 0.4, u + 0.4, DECK - 0.05, DECK + 5.4, z + 4.6, z + 5.4);
        solid(m, "black", u - 0.35, u + 0.35, DECK + 1.4, DECK + 2, z - 4.7, z + 4.7);
      }
      for (const d of [-3, 0, 3]) m.rod("steel", at(59, DECK + 3.2, z + d), at(93, DECK + 3.2, z + d), 1.25, 6);
    }
    for (const u of [104, 108]) for (const z of [18, 38]) block(m, "yellow", u - 1, u + 1, DECK - 0.05, DECK + 4.4, z - 5, z + 5);
    // the mooring winches at the corners
    for (const s of [1, -1]) for (const u of [178.4]) {
      if (s > 0) continue;
      m.sweep("steel", "z", winch(u, DECK + 1.6, 1.4), -9, winch(u, DECK + 1.6, 1.4), -4);
    }
  });
}

// --- the spec ------------------------------------------------------------------------------

/** The booms' angles over the horizon, starboard and port, and how far their whip hooks hang. */
const BOOM_S = 51.9;
const BOOM_P = 38;

/** The head of a jib, u and y: 118.4 m up the boom from its foot, then 26 m bent down 24 degrees. */
function jibHead(degrees: number): P2 {
  const a = (degrees * Math.PI) / 180;
  const b = ((degrees - 24) * Math.PI) / 180;
  return [FOOT[0] + Math.cos(a) * 118.4 + Math.cos(b) * 26 - Math.sin(b), FOOT[1] + Math.sin(a) * 118.4 + Math.sin(b) * 26 + Math.cos(b)];
}

export function craneVesselSpec(): ShipSpec {
  const tip = jibHead(BOOM_S);
  return {
    kind: "service",
    // the two pontoons, awash at the transit draught; the columns and the deck box stand on them
    hull: { length: L, beam: SIDE * 2, depth: PT, draft: 12, twin: 28, bow: "barge", stern: "sternwheel", section: "flat", entry: 0.05, run: 0, transom: 1, rake: 0.03, boot: 0.6, stripe: 0, rudder: false, fine: true },
    livery: {
      hull: "#36423f", bottom: "#97291f", boot: "#2f3936", box: "#1c222c", deck: "#323d3a", floor: "#5f6260", house: "#f0efe9", roof: "#d5d7d3", crane: "#1f2936", red: "#d02a22", redDark: "#5c1e1c",
      yellow: "#e0a126", plate: "#e6e5dc", truss: "#777973", boat: "#e8601c", rope: "#23282e", recess: "#0d1014", inside: "#d9d6c6", grid: "#59655f", gridBack: "#29332f", mark: "#dfe2dd", steel: "#a3a9aa",
      pad: "#48705a", canopy: "#c9b9ae", pipe: "#2b2523", jibRed: "#b3303a", blue: "#2c5488", black: "#1b1f24", glass: "#1c2730",
    },
    // the ship's highest point, the light on the raised jib's head: the game's draftFrac is measured on this list
    items: [{ k: "box", u: [tip[0] - 0.4, tip[0] + 0.4], z: [CZ - 0.4, CZ + 0.4], y: [tip[1] + 1.2, tip[1] + 2.4], mat: "red", name: "jib head light" }, { k: "marks", at: [L * 0.09, L * 0.88], y: [8, 11], step: 1, s: 0.8, mat: "mark" }],
  };
}

export function shipCraneVessel(): MeshBuilder {
  const m = worldShip(craneVesselSpec());
  m.scope("columns", () => drawColumns(m));
  m.scope("deck box", () => drawBox(m));
  m.scope("starboard crane", () => drawCrane(m, 1, BOOM_S, 30));
  m.scope("port crane", () => drawCrane(m, -1, BOOM_P, 14));
  m.scope("house", () => drawHouse(m));
  m.scope("lifeboats", () => drawBoats(m));
  m.scope("helideck", () => drawHelideck(m));
  m.scope("funnels", () => drawFunnels(m));
  m.scope("auxiliary crane", () => drawAuxCrane(m));
  m.scope("working deck", () => drawDeck(m));
  return m;
}

/**
 * The distant model, 100 triangles: the twin pontoons' plan rings would take them all, so the ship is drawn from blocks: the
 * deck box on its corner columns (down to the pontoons' keels, under the water), the red crane houses, each A-frame a pair of
 * crossed triangles, the two booms at their angles, the house and the starboard funnel wall.
 */
export function shipCraneVesselLod(): MeshBuilder {
  const spec = craneVesselSpec();
  const box = (mat: string, u0: number, u1: number, z0: number, z1: number, y0: number, y1: number): Item => ({ k: "box", u: [u0, u1], z: [z0, z1], y: [y0, y1], mat });
  const m = shipLod({
    kind: spec.kind, hull: null, length: L, livery: spec.livery,
    items: [
      box("box", 0, L, -SIDE, SIDE, BOX, DECK),
      ...[1, -1].map((s) => box("red", -7, 36, s * CZ - 15, s * CZ + 15, 57, 72)),
      box("house", 116, 178, -40, -10, DECK, 76),
    ],
  }, 40);
  m.scope("columns", () => {
    for (const s of [1, -1]) for (const [a, b] of [[0.2, 30], [142, L - 0.2]] as number[][]) {
      const r: P2[] = [[a!, s * 23.2], [b!, s * 23.2], [b!, s * 50.8], [a!, s * 50.8]];
      lodStack(m, [[0, plan(r)], [BOX + 0.3, plan(r)]], ["hull"], null);
    }
  });
  m.scope("cranes", () => {
    for (const s of [1, -1]) {
      const zc = s * CZ;
      const deg = s > 0 ? BOOM_S : BOOM_P;
      const h = jibHead(deg);
      lodBar(m, "crane", at(FOOT[0], FOOT[1], zc), at(h[0], h[1], zc), 4.2, 3);
      const side: Vec3[] = [at(3, 71.9, zc), at(36, 71.9, zc), at(6, 137, zc)];
      const back: Vec3[] = [at(10, 71.9, zc - 12), at(10, 71.9, zc + 12), at(6, 137, zc)];
      for (const e of [1, -1]) {
        lodPolygon(m, "crane", side, [0, 0, e]);
        lodPolygon(m, "crane", back, [e, 0, 0]);
      }
    }
  });
  m.scope("funnel wall", () => {
    const r: P2[] = [[111, 51.02], [135, 51.02], [123, 27]];
    lodStack(m, [[DECK - 0.1, plan(r)], [86, plan(r)]], ["red"], "red");
  });
  return m;
}
