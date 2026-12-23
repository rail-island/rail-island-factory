// The end of the DR VT 18.16 power car (drVt1816.ts; docs/models/dr-vt1816.md): the
// full, rounded bonnet, the grey bulb hanging under it, the lamps in their chrome
// housings, the winged emblem, the coupler in its black opening, and the raised cab
// with its bowed two-pane windscreen and the red fairing running back into the roof.
//
// The nose is one surface from the join (JOIN behind the tip) forward: every point of
// the body's half slice there travels round an ellipse in plan to its own point on the
// centre line (`FACE` and `CROWN`), so the paint edges, the crease over the red belt
// and the shoulder's upper crease all run round the nose as they do on the car.
//
// `d` is metres back from the tip, `u` metres from the centre line, the viewer's right
// positive as seen from ahead (z = -u).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { add, cross, dot, lerp, mul, sub, unit, type Pt } from "./sliceLoft.ts";

/** Where the lofted body takes over: the plan is full width there. */
export const NOSE_JOIN = 2.4;
/** The lower edge of the black band: the bulb's rim. */
export const RIM_Y = 1.01;

/** The face's lean on the centre line, [y, d]: upright over the stripes, leaning back over the red. */
const FACE: Pt[] = [[RIM_Y, 0], [1.3, 0.008], [1.62, 0.04], [2.0, 0.1], [2.25, 0.155], [2.33, 0.185]];
/** The bonnet's crown on the centre line, [d, y]. */
const CROWN: Pt[] = [[0.185, 2.33], [0.27, 2.5], [0.4, 2.66], [0.62, 2.82], [0.95, 2.97], [1.35, 3.09], [1.7, 3.17], [2.05, 3.245], [NOSE_JOIN, 3.31]];
/** The heights on the centre line of the red's top edge and of the crease over it. */
const RED_TOP = 2.25;
/** Columns of the surface from the centre line to one side. */
const COLS = 15;

export interface NoseBody {
  /** Model x of a point `d` behind the tip. */
  X: (d: number) => number;
  /** The body's half slice at the join from the rim up: [z, y], and each edge's paint. */
  rows: Pt[];
  mats: string[];
  /** Index in `rows` of the red's top edge; the next one is the crease. */
  redRow: number;
  /** The body's half width. */
  W: number;
  /** The bonnet: the crown's height, and the upper crease (the shoulder's upper edge) at d. */
  crown: (d: number) => number;
  crease: (d: number) => Pt;
}

/** A row of the surface: where it starts on the centre line [d, y], where it meets the join's slice [z, y], and the paint up to the next. */
interface Row {
  q: Pt;
  end: Pt;
  mat: string;
}

/** The body's rows, with one more between each two over the crease: on the centre line a smooth curve through CROWN, at the join halfway along the slice's edge. */
function noseRows(b: NoseBody): Row[] {
  const crown = (t: number): Pt => {
    const i = Math.min(CROWN.length - 2, Math.floor(t));
    const P = (k: number) => CROWN[Math.min(CROWN.length - 1, Math.max(0, k))]!;
    const f = t - i;
    const at = (c: 0 | 1) => {
      const [p0, p1, p2, p3] = [P(i - 1)[c], P(i)[c], P(i + 1)[c], P(i + 2)[c]];
      return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
    };
    return [at(0), at(1)];
  };
  const crease = b.redRow + 1;
  return b.rows.flatMap((end, j): Row[] => {
    const mat = b.mats[j] ?? "";
    if (j < crease) {
      const y = j === b.redRow ? RED_TOP : end[1];
      return [{ q: [lerp(FACE, y), y], end, mat }];
    }
    const row: Row = { q: crown(j - crease), end, mat };
    if (j + 1 >= b.rows.length) return [row];
    const next = b.rows[j + 1]!;
    return [row, { q: crown(j - crease + 0.5), end: [(end[0] + next[0]) / 2, (end[1] + next[1]) / 2], mat }];
  });
}

/** The nose's surface: points [d, y, z] by row and column, z >= 0. */
function surface(rows: Row[]): Vec3[][] {
  return rows.map(({ q, end: [z, y] }) => {
    return Array.from({ length: COLS + 1 }, (_, k): Vec3 => {
      const a = ((Math.PI / 2) * k) / COLS;
      const back = 1 - Math.cos(a);
      return [q[0] + (NOSE_JOIN - q[0]) * back, q[1] + (y - q[1]) * back, z * Math.sin(a)];
    });
  });
}

/** The nose's point and outward normal at (u, y), on the drawn facets; for its upright part (up to the crease). */
type OnNose = (u: number, y: number) => { p: Vec3; n: Vec3 };

function onNose(b: NoseBody, rows: Vec3[][]): OnNose {
  const at = (u: number, y: number): Vec3 => {
    const lat = Math.abs(u);
    const line = rows.map((row): Pt => {
      let k = 0;
      while (k + 2 < row.length && row[k + 1]![2] < lat) k++;
      const [a, c] = [row[k]!, row[k + 1]!];
      const t = Math.min(1, (lat - a[2]) / Math.max(1e-9, c[2] - a[2]));
      return [a[1] + t * (c[1] - a[1]), a[0] + t * (c[0] - a[0])];
    });
    return [b.X(lerp(line.slice(0, b.redRow + 3), y)), y, -u];
  };
  return (u, y) => {
    const e = 0.03;
    let n = unit(cross(sub(at(u + e, y), at(u - e, y)), sub(at(u, y + e), at(u, y - e))));
    if (n[0] * (b.X(0) - b.X(1)) < 0) n = mul(n, -1);
    return { p: at(u, y), n };
  };
}

/** Quads between two lines of points, on both sides, facing away from `axis`. */
function strip(m: MeshBuilder, mat: string, a: Vec3[], c: Vec3[], X: (d: number) => number, axis: Vec3): void {
  const O: Vec3 = [X(axis[0]), axis[1], 0];
  for (const s of [1, -1])
    for (let k = 0; k + 1 < a.length; k++) {
      const q = [a[k]!, a[k + 1]!, c[k + 1]!, c[k]!].map(([d, y, z]): Vec3 => [X(d), y, s * z]) as [Vec3, Vec3, Vec3, Vec3];
      let n = cross(sub(q[2], q[0]), sub(q[3], q[1]));
      if (Math.hypot(...n) < 1e-12) continue;
      if (dot(n, sub(mul(add(q[0], q[2]), 0.5), O)) < 0) n = mul(n, -1);
      m.facets(mat, [q[0], q[1], q[2], q[0], q[2], q[3]], n);
    }
}

/** The bulb under the nose: a bowl from the rim to its keel, rounded at its back too. */
const BULB_END = 1.92;
const KEEL: Pt = [1.0, 0.31];
const BULB_RINGS = 9;

function drawBulb(m: MeshBuilder, b: NoseBody, rim: Vec3[]): void {
  // the rim: the nose's lowest row as far as the bulb's back, then across
  const zEnd = b.W * Math.sqrt(1 - (1 - BULB_END / NOSE_JOIN) ** 2);
  const ring: Vec3[] = [...rim.filter((p) => p[0] < BULB_END - 0.05), [BULB_END, RIM_Y, zEnd], [BULB_END, RIM_Y, zEnd * 0.66], [BULB_END, RIM_Y, zEnd * 0.33], [BULB_END, RIM_Y, 0]];
  const at = (i: number): Vec3[] => {
    const a = ((Math.PI / 2) * i) / BULB_RINGS;
    // a full, slightly squared curve
    const [h, v] = [Math.cos(a) ** 0.72, Math.sin(a) ** 0.72];
    return ring.map(([d, y, z]): Vec3 => (i === BULB_RINGS ? [KEEL[0], KEEL[1], 0] : [KEEL[0] + (d - KEEL[0]) * h, y - (y - KEEL[1]) * v, z * h]));
  };
  for (let i = 0; i < BULB_RINGS; i++) strip(m, "skirt", at(i), at(i + 1), b.X, [KEEL[0], RIM_Y, 0]);
  // the floor behind it, and the ends of the white skirt plates standing proud of the bulb
  const zf = b.W - 0.08;
  m.facets("equipment", ([[1.7, -1], [NOSE_JOIN, -1], [NOSE_JOIN, 1], [1.7, -1], [NOSE_JOIN, 1], [1.7, 1]] as Pt[]).map(([d, s]): Vec3 => [b.X(d), RIM_Y - 0.004, s * zf]), [0, -1, 0]);
  for (const s of [1, -1]) block(m, "skirt", b.X(NOSE_JOIN), b.X(BULB_END - 0.08), 0.735, RIM_Y + 0.006, ...side(s, b.W - 0.12, b.W + 0.004));
}

/** An elliptical ring, wall and glass on the nose: a lamp, its glass sunk in a chrome housing. */
function lamp(m: MeshBuilder, on: OnNose, u: number, y: number, a: number, h: number, glass: string, bulb: boolean): void {
  const { p, n } = on(u, y);
  const t = unit([n[2], 0, -n[0]]);
  const up = cross(n, t);
  const v = up[1] < 0 ? mul(up, -1) : up;
  const N = 20;
  const ring = (k: number, out: number): Vec3[] =>
    Array.from({ length: N }, (_, i) => {
      const w = (2 * Math.PI * i) / N;
      return add(add(p, mul(n, out)), add(mul(t, a * k * Math.cos(w)), mul(v, h * k * Math.sin(w))));
    });
  const band = (mat: string, r0: Vec3[], r1: Vec3[], face: (mid: Vec3) => Vec3) =>
    r0.forEach((q, i) => {
      const [q2, s2, s1] = [r0[(i + 1) % N]!, r1[(i + 1) % N]!, r1[i]!];
      m.facets(mat, [q, q2, s2, q, s2, s1], face(mul(add(q, s2), 0.5)));
    });
  const [foot, rim, lip, seat] = [ring(1.02, -0.09), ring(1, 0.035), ring(0.84, 0.035), ring(0.79, 0.012)];
  m.scope("housing", () => {
    band("chrome", foot, rim, (q) => sub(q, p));
    band("chrome", rim, lip, () => n);
    band("chrome", lip, seat, (q) => sub(p, q));
  });
  const disc = (mat: string, r: Vec3[]) => m.facets(mat, r.slice(1, -1).flatMap((q, i): Vec3[] => [r[0]!, q, r[i + 2]!]), n);
  m.scope("glass", () => {
    disc(glass, seat);
    if (bulb) disc("chrome", ring(0.2, 0.02));
  });
}

/** Flat triangles (u, y) laid `proud` off the nose. */
function decal(m: MeshBuilder, on: OnNose, mat: string, tris: Pt[], proud = 0.01): void {
  m.facets(mat, tris.map(([u, y]): Vec3 => {
    const q = on(u, y);
    return add(q.p, mul(q.n, proud));
  }), [on(0, 1.6).n[0], 0, 0]);
}

const quad = (a: Pt, b: Pt, c: Pt, d: Pt): Pt[] => [a, b, c, a, c, d];

/** The winged emblem: two bars down the middle, a wing of three feathers each side whose root runs down to them, "D" and "R" under it, on a dark mesh. */
function emblem(m: MeshBuilder, on: OnNose): void {
  const wings: Pt[] = [];
  for (const s of [1, -1]) {
    const f = (...p: Pt[]): Pt[] => quad(...(p.map(([u, y]): Pt => [s * u, y]) as [Pt, Pt, Pt, Pt]));
    // the feathers, the top one the longest, split so they follow the nose's curve
    for (const [y, tip] of [[1.755, 0.46], [1.712, 0.425], [1.669, 0.39]] as const) {
      const slant = 0.022;
      const cuts = [0.19, 0.28, 0.36, tip];
      for (let i = 0; i + 1 < cuts.length; i++) {
        const last = i + 2 === cuts.length ? slant : 0;
        wings.push(...f([cuts[i]!, y], [cuts[i + 1]! - last, y], [cuts[i + 1]!, y + 0.034], [cuts[i]!, y + 0.034]));
      }
    }
    // the root, running down to the bars
    wings.push(...f([0.075, 1.635], [0.13, 1.635], [0.195, 1.789], [0.13, 1.789]));
    wings.push(...f([0.012, 1.53], [0.05, 1.53], [0.05, 1.8], [0.012, 1.8]));
  }
  m.scope("mesh", () => decal(m, on, "mesh", [...quad([-0.33, 1.64], [-0.22, 1.51], [-0.22, 1.78], [-0.33, 1.78]), ...quad([-0.22, 1.51], [0, 1.51], [0, 1.78], [-0.22, 1.78]), ...quad([0, 1.51], [0.22, 1.51], [0.22, 1.78], [0, 1.78]), ...quad([0.22, 1.51], [0.33, 1.64], [0.33, 1.78], [0.22, 1.78])], 0.004));
  decal(m, on, "silver", wings, 0.01);
  const [w, h] = [0.075, 0.1];
  decal(m, on, "silver", [...strokeText("D", -0.16 - w / 2, 1.52, h, w, 0.02, false, 0.022), ...strokeText("R", 0.16 - w / 2, 1.52, h, w, 0.02, false, 0.022)], 0.01);
}

/** The coupler in its opening: the black surround, the cover over it, the head's two cones, the hoses hanging either side. `reach` is how far it may stand ahead of the tip. */
function coupler(m: MeshBuilder, X: (d: number) => number, y: number, reach: number): void {
  m.scope("opening", () => {
    block(m, "black", X(0.35), X(-0.05), 0.9, 1.4, -0.4, 0.4);
    for (const s of [1, -1]) block(m, "black", X(0.35), X(-0.12), 0.88, 1.37, ...side(s, 0.41, 0.47));
  });
  m.scope("cover", () => {
    const f: Pt[] = [[X(0.06), 1.27], [X(-reach + 0.09), 1.27], [X(-reach + 0.05), 1.33], [X(-reach + 0.05), 1.42], [X(-reach + 0.12), 1.49], [X(0.06), 1.49]];
    m.sweep("coupler", "z", f, -0.35, f, 0.35);
  });
  m.scope("head", () => {
    block(m, "coupler", X(-0.03), X(-reach + 0.03), y - 0.14, y + 0.17, -0.27, 0.27);
    // the cone on the one side, the funnel on the other, the hook under them
    const [x0, x1] = [X(-reach + 0.035), X(-reach)];
    m.sweep("bogie", "x", ngon(12, 0.1, 0, 0.12, y + 0.02), x0 - 0.01, ngon(12, 0.05, 0, 0.12, y + 0.02), x1);
    m.sweep("bogie", "x", ngon(12, 0.115, 0, -0.13, y + 0.02), x0 - 0.01, ngon(12, 0.115, 0, -0.13, y + 0.02), X(-reach + 0.012));
    const cup = ngon(12, 0.085, 0, -0.13, y + 0.02);
    m.sweep("black", "x", cup, X(-reach + 0.02), cup, X(-reach + 0.006));
    block(m, "coupler", X(-0.12), X(-reach + 0.05), y - 0.24, y - 0.13, -0.08, 0.08);
  });
  m.scope("hoses", () => {
    for (const s of [1, -1]) {
      const line: Vec3[] = [[X(0.06), 1.12, s * 0.57], [X(-0.07), 1.09, s * 0.6], [X(-0.12), 0.94, s * 0.66], [X(-0.11), 0.76, s * 0.67], [X(-0.03), 0.63, s * 0.6], [X(0.1), 0.6, s * 0.5]];
      for (let i = 0; i + 1 < line.length; i++) m.rod("rubber", line[i]!, line[i + 1]!, 0.022, 6);
    }
  });
}

export interface NoseFittings {
  number: string;
  couplerY: number;
  couplerReach: number;
}

/** The nose from the join forward, with everything on it. */
export function drawVt1816Nose(m: MeshBuilder, b: NoseBody, f: NoseFittings): void {
  const plan = noseRows(b);
  const rows = surface(plan);
  m.scope("surface", () => {
    for (let j = 0; j + 1 < rows.length; j++) strip(m, plan[j]!.mat, rows[j]!, rows[j + 1]!, b.X, [NOSE_JOIN, 1.9, 0]);
  });
  m.scope("bulb", () => drawBulb(m, b, rows[0]!));
  const on = onNose(b, rows);
  m.scope("headlights", () => {
    for (const u of [-0.68, 0.68])
      m.scope(u < 0 ? "left lamps" : "right lamps", () => {
        m.scope("headlight", () => lamp(m, on, u, 1.585, 0.255, 0.21, "lampWhite", true));
        m.scope("upper lamp", () => lamp(m, on, u, 1.945, 0.155, 0.12, "lampRed", false));
      });
  });
  m.scope("emblem", () => emblem(m, on));
  m.scope("running number", () => {
    const [h, w, gap] = [0.13, 0.062, 0.022];
    decal(m, on, "lettering", strokeText(f.number, -strokeWidth(f.number, w, gap) / 2, 1.9, h, w, gap, false, 0.024), 0.006);
  });
  m.scope("coupler", () => coupler(m, b.X, f.couplerY, f.couplerReach));
}

// --- the cab --------------------------------------------------------------------------------

/** The windscreen's plane: d = FOOT_D + LEAN * (y - FOOT_Y) + BOW * |z|, two panes meeting at the centre post. */
const FOOT_D = 3.45, FOOT_Y = 3.42, LEAN = 0.52, BOW = 0.27;
const screen = (z: number, y: number): number => FOOT_D + LEAN * (y - FOOT_Y) + BOW * z;
/** The windscreen's outer foot and head (z, y): the corner pillars lean in. */
const PILLAR: [Pt, Pt] = [[1.15, 3.2], [0.77, 4.06]];
/** The roof's highest point: the cab stands 0.15 m over the car's roof. */
const CAB_TOP = 4.2;
/** The cab's roof edge behind the windscreen's plane: [d, half width, height], ending where the car's own roof takes over. */
const ROOF_EDGE: Array<[number, number, number]> = [[6.4, 0.9, 3.99], [8.2, 1.04, 3.88], [10.3, 1.175, 3.76]];
/** Where the fairing dips into the roof. */
export const CAB_END = 11.0;

/** The raised cab and its fairing. */
export function drawVt1816Cab(m: MeshBuilder, b: NoseBody): void {
  const X = b.X;
  const P = (d: number, y: number, z: number): Vec3 => [X(d), y, z];
  // the plane of the cab's sides: through the pillar and a point of the upper crease
  const SIDE_D = 4.95;
  const [zg, yg] = b.crease(SIDE_D);
  const foot: Vec3 = [screen(...PILLAR[0]), PILLAR[0][1], PILLAR[0][0]];
  const head: Vec3 = [screen(...PILLAR[1]), PILLAR[1][1], PILLAR[1][0]];
  const back: Vec3 = [SIDE_D, yg - 0.04, zg - 0.02];
  const n = cross(sub(head, foot), sub(back, foot));
  const sideZ = (d: number, y: number): number => foot[2] - (n[0] * (d - foot[0]) + n[1] * (y - foot[1])) / n[2];
  // the slices behind the windscreen: the foot under the crease, the roof edge, the roof's curve
  const FR = [0.72, 0.4, 0] as const;
  const roofRow = (zr: number, yr: number, top: number): Pt[] => [[zr, yr], ...FR.map((k): Pt => [zr * k, top - (top - yr) * k ** 2.2])];
  const slices: Array<Vec3[]> = [
    [foot, ...roofRow(head[2], head[1], CAB_TOP).map(([z, y]): Vec3 => [screen(z, y), y, z])],
    [back, ...roofRow(sideZ(SIDE_D, 4.05), 4.05, CAB_TOP).map(([z, y]): Vec3 => [SIDE_D, y, z])],
    ...ROOF_EDGE.map(([d, zr, yr]): Vec3[] => {
      const [zc, yc] = b.crease(d);
      return [[d, yc - 0.03, zc - 0.012], ...roofRow(zr, yr, CAB_TOP).map(([z, y]): Vec3 => [d, y, z])];
    }),
    [[CAB_END, 3.5, 1.1], ...roofRow(1.08, 3.62, b.crown(CAB_END) - 0.05).map(([z, y]): Vec3 => [CAB_END, y, z])],
  ];
  m.scope("shell", () => {
    for (let i = 0; i + 1 < slices.length; i++) {
      const [sa, sc] = [slices[i]!, slices[i + 1]!];
      const mid = (sa[0]![0] + sc[0]![0]) / 2;
      // the sides red; the roof light behind a red brow over the windscreen
      strip(m, "red", [sa[0]!, sa[1]!], [sc[0]!, sc[1]!], X, [mid, 3.3, 0]);
      const brow = 0.16;
      const front = i === 0 ? sa.slice(1).map((q, k): Vec3 => add(mul(q, 1 - brow), mul(sc[k + 1]!, brow))) : sa.slice(1);
      if (i === 0) strip(m, "red", sa.slice(1), front, X, [mid, 3.3, 0]);
      strip(m, "roof", front, sc.slice(1), X, [mid, 3.3, 0]);
    }
    // the windscreen's wall, in its two planes
    const roof = slices[0]!.slice(1);
    const c0: Vec3 = [screen(0, FOOT_Y - 0.06), FOOT_Y - 0.06, 0];
    for (const s of [1, -1]) {
      const ring = [c0, foot, ...roof].map(([d, y, z]) => P(d, y, s * z));
      m.facets("red", ring.slice(1, -1).flatMap((q, i): Vec3[] => [ring[0]!, q, ring[i + 2]!]), [X(0) - X(1), 0, 0]);
    }
  });
  // a pane given by its outline in the wall: the rubber round it and the glass
  const pane = (pts: Vec3[], out: Vec3) => {
    let k = unit(cross(sub(pts[1]!, pts[0]!), sub(pts[2]!, pts[0]!)));
    if (dot(k, out) < 0) k = mul(k, -1);
    const mid = mul(pts.reduce((t, q) => add(t, q), [0, 0, 0] as Vec3), 1 / pts.length);
    const grown = pts.map((q) => add(q, mul(unit(sub(q, mid)), 0.04)));
    m.slab("rubber", grown.map((q) => add(q, mul(k, 0.008))), mul(k, -0.02));
    m.slab("glass", pts.map((q) => add(q, mul(k, 0.016))), mul(k, -0.02));
  };
  // corners cut to a small radius
  const round = (ring: Pt[], r = 0.05): Pt[] =>
    ring.flatMap((p, i): Pt[] => {
      const [a, c] = [ring[(i + ring.length - 1) % ring.length]!, ring[(i + 1) % ring.length]!];
      const to = (q: Pt): Pt => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        return [p[0] + ((q[0] - p[0]) * r) / l, p[1] + ((q[1] - p[1]) * r) / l];
      };
      return [to(a), to(c)];
    });
  const ahead = X(0) - X(1);
  m.scope("windscreen", () => {
    for (const s of [1, -1]) pane(round([[0.055, 3.53], [0.99, 3.42], [0.74, 3.99], [0.055, 4.06]], 0.07).map(([z, y]) => P(screen(z, y), y, s * z)), [ahead, 0, 0]);
  });
  m.scope("side windows", () => {
    const on = (d: number, y: number, s: number) => P(d, y, s * sideZ(d, y));
    for (const s of [1, -1])
      for (const ring of [[[3.9, 3.53], [4.36, 3.57], [4.36, 3.99], [4.1, 3.99]], [[4.47, 3.58], [4.8, 3.61], [4.8, 3.99], [4.47, 3.99]]] as Pt[][]) pane(round(ring).map(([d, y]) => on(d, y, s)), [0, 0, s]);
  });
  m.scope("wipers", () => {
    for (const s of [1, -1]) {
      const at = (z: number, y: number, o: number) => P(screen(z, y) - o, y, s * z);
      m.rod("black", at(0.3, 4.1, 0.03), at(0.45, 3.68, 0.045), 0.012, 4);
    }
  });
  m.scope("roof lamp", () => {
    const [x0, x1] = [X(4.0), X(3.66)].sort((p, q) => p - q) as [number, number];
    const [r, y] = [0.1, 4.145];
    m.sweep("red", "x", ngon(12, r, 0, 0, y), x0, ngon(12, r, 0, 0, y), x1);
    const f = X(3.66);
    m.sweep("lampWhite", "x", ngon(12, 0.068, 0, 0, y), f, ngon(12, 0.068, 0, 0, y), f + Math.sign(ahead) * 0.012);
  });
  m.scope("cowl", () => {
    // the cream box at the windscreen's foot with its grab rail
    const y0 = b.crown(3.05) - 0.1;
    const f: Pt[] = [[X(3.55), y0], [X(3.1), y0], [X(3.13), 3.45], [X(3.24), 3.5], [X(3.55), 3.51]];
    m.sweep("cream", "z", f, -0.28, f, 0.28);
    m.rod("chrome", P(3.2, 3.55, -0.16), P(3.2, 3.55, 0.16), 0.012, 5);
    for (const z of [-0.15, 0.15]) m.rod("chrome", P(3.2, 3.46, z), P(3.2, 3.55, z), 0.012, 5, false);
  });
}
