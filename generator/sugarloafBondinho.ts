// The Sugarloaf cable car (bondinho), Rio de Janeiro: the CWA cabins of 2008
// (docs/models/world-cabins.md), drawn in their own shape on the cabin kit's datums
// (cabinKit.ts `own`): the rope at 6.60, the door sill at 0.45, the underside at 0, the
// top at 7.145.
//
// Measured on assets/sugarloaf-bondinho by one solve of the cameras of four photographs over
// 45 marked points (axes as the kit's: rope along x, platform side +z), then brought to the
// game's 6.15 m from sill to rope (0.946 of the solved size):
// - Viajando com Cristo.JPG, the side: the bulging ends (END), the door joint in the middle, the
//   posts 0.82 and 1.69 m either side of it, the rail at mid-height, the frames' feet;
// - Morro da Urca - Leo Balter (1).jpg and At Rio de Janeiro 2019 580.jpg, from below: the white
//   floor, its six guide wheels 1.86 m apart, the platforms and the four wheels a bogie;
// - At Rio de Janeiro 2019 830.jpg, from above: the frames, the roof's hatches and gratings;
// - Pao de Acucar (3427827148).jpg, close up: the red wheels, their rockers and the hoops.
// The guide wheels hang about 0.3 m deeper in the photographs: the game's sill height is kept.

import type { CabinSpec } from "./cabinKit.ts";
import { bar, disc } from "./cableCabins.ts";
import { lodBar } from "./lodAir.ts";
import { LOD_GLASS, LOD_PALETTE, lodBlock, lodPolygon } from "./lodKit.ts";
import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";

type Pt = readonly [number, number];

const ROPE = 6.6;
const SILL = 0.45;
const TOP = 7.145;
/** Half the track ropes' spacing. */
const TRACK = 0.17;
/** The straight sides' half length: the doors, their neighbours and the white rail over them. */
const L = 1.69;
/** The outer posts of the door leaves. */
const LEAF = 0.82;
const FLOOR = 0.2;
const GLASS0 = 0.58;
const GLASS1 = 2.43;
/** The rail between the upper and the lower panes. */
const RAIL = [1.5, 1.59] as const;

const PALETTE: Record<string, MaterialSpec> = {
  hull: { color: "#e9e8e1", metallic: 0.08, roughness: 0.42 },
  floor: { color: "#dfddd2", metallic: 0.05, roughness: 0.65 },
  frame: { color: "#101214", metallic: 0.25, roughness: 0.45 },
  hanger: { color: "#23272d", metallic: 0.35, roughness: 0.48 },
  wheel: { color: "#b62e1f", metallic: 0.15, roughness: 0.45 },
  tread: { color: "#8a4a26", metallic: 0.25, roughness: 0.6 },
  grating: { color: "#a99a7c", metallic: 0.2, roughness: 0.75 },
  white: { color: "#f3f3f0", metallic: 0.02, roughness: 0.55 },
  glass: { color: "#24313a", metallic: 0.3, roughness: 0.06, glass: true },
  handrail: { color: "#66717a", metallic: 0.35, roughness: 0.4 },
};

/** The body by height: half width on the straight sides, half length at the ends' middle. */
const BODY: ReadonlyArray<readonly [y: number, w: number, e: number]> = [
  [FLOOR, 1.24, 2.25], [0.23, 1.38, 2.42], [0.3, 1.5, 2.6], [0.4, 1.565, 2.68], [GLASS0, 1.62, 2.76],
  [0.95, 1.68, 2.83], [1.28, 1.705, 2.86], [1.5, 1.705, 2.86], [1.59, 1.7, 2.855], [1.95, 1.675, 2.81], [2.22, 1.64, 2.74], [GLASS1, 1.6, 2.65],
  [2.57, 1.54, 2.56], [2.67, 1.44, 2.4], [2.73, 1.28, 2.18], [2.75, 1.08, 1.95],
];

const profile = (y: number): readonly [number, number] => {
  for (let i = 0; i + 1 < BODY.length; i++) {
    const [a, b] = [BODY[i]!, BODY[i + 1]!];
    if (y <= b[0]) { const t = (y - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  }
  const l = BODY[BODY.length - 1]!;
  return [l[1], l[2]];
};
export const halfWidthAt = (y: number): number => profile(y)[0];
export const halfLengthAt = (y: number): number => profile(y)[1];

/** The end's plan: how square its corners are. */
const SQUARE = 2.35;
/**
 * A point of the plan at height y, q from 0 (where the straight side ends) to 1 (the middle of
 * the end), in the quarter x > 0, z > 0, `d` proud of the skin.
 */
function corner(q: number, y: number, d = 0): Pt {
  const [w, e] = profile(y);
  const a = ((1 - q) * Math.PI) / 2;
  return [L + (e + d - L) * Math.cos(a) ** (2 / SQUARE), (w + d) * Math.sin(a) ** (2 / SQUARE)];
}

/** The corner's places: the big post by the doors, the thin joint, the bent pane, the end's post. */
const Q = [0, 0.03, 0.115, 0.14, 0.26, 0.37, 0.49, 0.61, 0.72, 0.76, 0.88] as const;

const ringAt = (y: number): Ring => {
  const quarter = Q.map((q) => corner(q, y));
  const [a, b] = [quarter, [...quarter].reverse()];
  // counter-clockwise from above, as the kit's rings: the front end's far half first
  return [...b.map(([x, z]): [number, number] => [x, -z]), ...a.map(([x, z]): [number, number] => [-x, -z]), ...b.map(([x, z]): [number, number] => [-x, z]), ...a.map(([x, z]): [number, number] => [x, z])];
};

/** Heights from y0 to y1 with the body's own stations between. */
const rows = (y0: number, y1: number): number[] => [y0, ...BODY.map(([y]) => y).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6), y1];

type Skin = (i: number, y: number) => Vec3;

/** A field on the skin: `n` columns of points, a row per height, facing out. */
function field(m: MeshBuilder, mat: string, n: number, ys: readonly number[], at: Skin): void {
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < ys.length; j++) {
    const q = [at(i, ys[j]!), at(i + 1, ys[j]!), at(i + 1, ys[j + 1]!), at(i, ys[j + 1]!)];
    m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [(q[0]![0] + q[1]![0]) / 2 - Math.sign(q[0]![0] + q[1]![0]) * Math.min(L, Math.abs(q[0]![0] + q[1]![0]) / 2), 0, q[0]![2] + q[1]![2]]);
  }
}
const onSide = (s: number, xs: readonly number[], d: number): Skin => (i, y) => [xs[i]!, y, s * (halfWidthAt(y) + d)];
const onCorner = (e: number, s: number, qs: readonly number[], d: number): Skin => (i, y) => { const [x, z] = corner(qs[i]!, y, d); return [e * x, y, s * z]; };
/** Across an end's middle, from the z < 0 post to the z > 0 one. */
const onEnd = (e: number, d: number): Skin => (i, y) => {
  const [q, s] = [[0.76, -1], [0.88, -1], [0.88, 1], [0.76, 1]][i] as [number, number];
  const [x, z] = corner(q, y, d);
  return [e * x, y, s * z];
};

/** The two rows of panes. */
const PANE_ROWS = [[GLASS0 + 0.03, RAIL[0]], [RAIL[1], GLASS1 - 0.03]] as const;

/** The operator's emblem, a line over the two hills: [across, up] in a 1 x 0.6 box. */
const HILLS: readonly Pt[] = [[-0.5, 0], [-0.3, 0.38], [-0.17, 0.56], [-0.08, 0.6], [0.0, 0.55], [0.05, 0.33], [0.13, 0.31], [0.24, 0.42], [0.34, 0.38], [0.43, 0.22], [0.5, 0]];

/** The emblem as a ribbon and, unless `name` is false, the name's line under it; `at` puts [across, up] on the surface. */
function emblem(m: MeshBuilder, mat: string, w: number, at: (u: number, v: number) => Vec3, n: Vec3, name = true): void {
  const t = Math.max(0.014, w * 0.022) / w;
  const strip = (p: Pt, q: Pt): void => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [dx, dy] = [(-(q[1] - p[1]) / l) * t, ((q[0] - p[0]) / l) * t];
    const c = [[p[0] - dx, p[1] - dy], [q[0] - dx, q[1] - dy], [q[0] + dx, q[1] + dy], [p[0] + dx, p[1] + dy]].map(([u, v]) => at(u! * w, v! * w));
    m.facets(mat, [c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!], n);
  };
  for (let i = 0; i + 1 < HILLS.length; i++) strip(HILLS[i]!, HILLS[i + 1]!);
  if (name) strip([-0.52, -0.09], [0.52, -0.09]);
}

function cabinSide(m: MeshBuilder, s: number): void {
  const plate = (mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void =>
    block(m, mat, x0, x1, y0, y1, Math.min(s * z0, s * z1), Math.max(s * z0, s * z1));
  m.scope("panes", () => {
    for (const [y0, y1] of PANE_ROWS) for (const k of [-1, 1]) {
      field(m, "glass", 2, rows(y0, y1), onSide(s, [k * 0.045, k * (LEAF - 0.05)], 0.012));
      field(m, "glass", 2, rows(y0, y1), onSide(s, [k * (LEAF + 0.05), k * (L - 0.04)], 0.012));
    }
    // the opening tops of the outer panes, let down behind their bar
    for (const k of [-1, 1]) {
      const xs = [k * (LEAF + 0.05), k * (L - 0.04)];
      field(m, "rubber", 2, rows(2.13, GLASS1 - 0.05), onSide(s, xs, 0.016));
      field(m, "frame", 2, [2.09, 2.13], onSide(s, xs, 0.018));
    }
    // the handrail behind the lower panes, as it shows through them
    for (const k of [-1, 1]) for (const [a, b] of [[0.045, LEAF - 0.05], [LEAF + 0.05, L - 0.04]] as const) field(m, "handrail", 2, [1.06, 1.085], onSide(s, [k * a, k * b], 0.016));
  });
  m.scope("doors", () => {
    // the leaves' meeting stiles and the outer posts stand proud, bowed as the side is
    for (const [x, w, d] of [[-0.024, 0.017, 0.035], [0.024, 0.017, 0.035], [-LEAF, 0.035, 0.03], [LEAF, 0.035, 0.03], [-L + 0.01, 0.036, 0.028], [L - 0.01, 0.036, 0.028]] as const) {
      const ys = [0.46, 0.95, 1.5, 1.95, GLASS1];
      field(m, "frame", 2, ys, onSide(s, [x - w, x + w], d));
      for (const k of [-1, 1]) for (let i = 0; i + 1 < ys.length; i++) {
        const [a, b] = [ys[i]!, ys[i + 1]!];
        const p = (y: number, o: number): Vec3 => [x + k * w, y, s * (halfWidthAt(y) + o)];
        const q = [p(a, 0), p(a, d), p(b, d), p(b, 0)];
        m.facets("frame", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [k, 0, 0]);
      }
    }
    for (const k of [-1, 1]) emblem(m, "white", 0.42, (u, v) => { const y = 0.8 + v; return [s * (k * 0.42 + u), y, s * (halfWidthAt(y) + 0.02)]; }, [0, 0, s]);
  });
  m.scope("sill", () => {
    plate("steel", -LEAF, LEAF, SILL - 0.025, SILL, 1.55, 1.665);
    plate("rubber", -L, L, SILL - 0.065, SILL - 0.025, 1.55, 1.665);
    // the hull's straight panel under it, rounding in to the floor
    const p: Pt[] = [[1.3, SILL - 0.065], [1.655, SILL - 0.065], [1.66, 0.345], [1.615, 0.27], [1.51, 0.215], [1.3, FLOOR - 0.012]];
    m.sweep("hull", "x", p.map(([z, y]): [number, number] => [s * z, y]), -L, p.map(([z, y]): [number, number] => [s * z, y]), L);
  });
  // the white rail over the doors, squarer than the rounded roof behind it
  m.scope("roof rail", () => {
    const p: Pt[] = [[1.4, 2.4], [1.7, 2.4], [1.7, 2.52], [1.63, 2.63], [1.4, 2.72]];
    m.sweep("hull", "x", p.map(([z, y]): [number, number] => [s * z, y]), -L - 0.03, p.map(([z, y]): [number, number] => [s * z, y]), L + 0.03);
  });
}

function cabinEnd(m: MeshBuilder, e: number): void {
  m.scope("panes", () => {
    for (const s of [-1, 1]) {
      for (const [y0, y1] of PANE_ROWS) {
        field(m, "glass", 2, rows(y0, y1), onCorner(e, s, [0.03, 0.115], 0.012));
        field(m, "glass", 6, rows(y0, y1), onCorner(e, s, [0.14, 0.26, 0.37, 0.49, 0.61, 0.72], 0.012));
      }
      field(m, "handrail", 6, [1.06, 1.085], onCorner(e, s, [0.14, 0.26, 0.37, 0.49, 0.61, 0.72], 0.016));
    }
    field(m, "glass", 4, rows(PANE_ROWS[0][0], PANE_ROWS[0][1]), onEnd(e, 0.012));
    field(m, "glass", 4, rows(RAIL[1], 1.9), onEnd(e, 0.012));
    // the opening behind the vent
    field(m, "rubber", 4, rows(1.96, GLASS1 - 0.03), onEnd(e, 0.012));
  });
  m.scope("vent", () => {
    // the top pane, hinged at its head and held open
    const at = (y: number, out: number, z: number): Vec3 => [e * (halfLengthAt(GLASS1) + out), y, z];
    const w = 0.52;
    const [t, b] = [[2.42, 0.02], [2.0, 0.36]] as const;
    m.slab("frame", [at(t[0], t[1], -w), at(t[0], t[1], w), at(b[0], b[1], w), at(b[0], b[1], -w)], [-e * 0.022, -0.02, 0]);
    const p = (v: number, z: number): Vec3 => { const o = at(t[0] + (b[0] - t[0]) * v, t[1] + (b[1] - t[1]) * v, z); return [o[0] + e * 0.006, o[1] + 0.006, o[2]]; };
    m.facets("glass", [p(0.07, -w + 0.04), p(0.07, w - 0.04), p(0.93, w - 0.04), p(0.07, -w + 0.04), p(0.93, w - 0.04), p(0.93, -w + 0.04)], [e, 1, 0]);
    for (const z of [-0.42, 0.42]) bar(m, "frame", [e * (halfLengthAt(2.05) - 0.03), 2.05, z], at(2.05, 0.3, z), 0.011);
  });
  emblem(m, "white", 0.62, (u, v) => { const y = 0.82 + v; const z = -e * u; return [e * (halfLengthAt(y) + 0.02 - 0.09 * z * z), y, z]; }, [e, 0, 0]);
}

/** A guide wheel lying nearly flat outside its stand: its lowest edge is the model's underside. */
const TYRE = { z: 1.63, r: 0.14, t: 0.055, tilt: 0.16 };
export const STANDS = [-1.86, 0, 1.86] as const;
const STAND_Z = 0.945;

function underside(m: MeshBuilder): void {
  const face = (mat: string, x0: number, x1: number, z0: number, z1: number): void => lodPolygon(m, mat, [[x0, FLOOR - 0.004, z0], [x1, FLOOR - 0.004, z0], [x1, FLOOR - 0.004, z1], [x0, FLOOR - 0.004, z1]], [0, -1, 0]);
  m.scope("floor plates", () => {
    for (const z of [-0.62, 0.62]) face("handrail", -1.6, 1.6, z - 0.006, z + 0.006);
    for (const x of [-0.42, 0.42]) face("handrail", x - 0.006, x + 0.006, -1.2, 1.2);
    for (const k of [-1, 1]) emblem(m, "frame", 1.2, (u, v) => [k * (1.25 - v), FLOOR - 0.008, -k * u], [0, -1, 0], false);
  });
  m.scope("guide wheels", () => {
    const { z, r, t, tilt } = TYRE;
    const [c, sn] = [Math.cos(tilt), Math.sin(tilt)];
    const n = 10;
    const yc = r * sn + (t / 2) * c;
    block(m, "floor", -0.05, 0.05, 0.14, FLOOR, -1.1, 1.1);
    for (const s of [-1, 1]) {
      for (const x of STANDS) {
        block(m, "floor", x - 0.08, x + 0.08, 0.17, FLOOR + 0.03, Math.min(s * 0.87, s * 1.02), Math.max(s * 0.87, s * 1.02));
        block(m, "hull", x - 0.035, x + 0.035, 0.045, 0.18, Math.min(s * 0.91, s * 0.98), Math.max(s * 0.91, s * 0.98));
        bar(m, "hull", [x, 0.1, s * 0.93], [x, yc + 0.02, s * (z - 0.03)], 0.034, 6);
        // the tyre, its axle leaning out: an n-gon turned so that a corner is its lowest point
        const ring = Array.from({ length: n }, (_, i): Vec3 => {
          const a = (i / n) * Math.PI * 2;
          const u = r * Math.cos(a);
          return [x + r * Math.sin(a), yc - u * sn - (t / 2) * c, s * (z + u * c - (t / 2) * sn)];
        });
        m.slab("rubber", ring, [0, t * c, s * t * sn]);
        disc3(m, "handrail", [x, yc + (t / 2 + 0.004) * c, s * (z + (t / 2 + 0.004) * sn)], 0.06, [0, c, s * sn]);
      }
      // the tubes tying the stands together
      bar(m, "hull", [STANDS[0], 0.075, s * STAND_Z], [STANDS[2], 0.075, s * STAND_Z], 0.018);
    }
    for (const x of [STANDS[0], STANDS[2]]) {
      for (const d of [-0.05, 0.05]) bar(m, "hull", [x + d, 0.09, -STAND_Z], [x + d, 0.09, STAND_Z], 0.014);
      for (const s of [-1, 1]) bar(m, "hull", [x, 0.12, s * STAND_Z], [0, 0.12, -s * STAND_Z], 0.013);
    }
  });
}

/** A small six-sided plate facing `n` (n has no x). */
function disc3(m: MeshBuilder, mat: string, c: Vec3, r: number, n: Vec3): void {
  const p = Array.from({ length: 6 }, (_, i): Vec3 => { const [a, b] = [Math.cos((i * Math.PI) / 3) * r, Math.sin((i * Math.PI) / 3) * r]; return [c[0] + a, c[1] - b * n[2], c[2] + b * n[1]]; });
  lodPolygon(m, mat, p, n);
}

function cabin(m: MeshBuilder): void {
  m.scope("shell", () => {
    m.cap("floor", ringAt(FLOOR), FLOOR, false);
    for (let i = 0; i + 1 < BODY.length; i++) {
      const [y0, y1] = [BODY[i]![0], BODY[i + 1]![0]];
      m.loft(y0 >= GLASS0 && y0 < GLASS1 ? "frame" : "hull", ringAt(y0), y0, ringAt(y1), y1, false);
    }
    const y = BODY[BODY.length - 1]![0];
    m.cap("hull", ringAt(y), y);
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "platform side" : "far side", () => cabinSide(m, s));
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => cabinEnd(m, e));
  m.scope("underside", () => underside(m));
}

/** The frames' feet: along the rope and across it. */
const FOOT = [1.18, 1.36] as const;

function roof(m: MeshBuilder): void {
  const y = BODY[BODY.length - 1]![0];
  m.scope("gratings", () => { for (const s of [-1, 1]) for (const [x0, x1] of [[-1.5, -0.03], [0.03, 1.5]] as const) block(m, "grating", x0, x1, y - 0.04, y + 0.025, Math.min(s * 0.83, s * 1.17), Math.max(s * 0.83, s * 1.17)); });
  m.scope("hatches", () => {
    // white lids standing open over their dark frames
    const lid = (x: number, z: number): void => {
      block(m, "frame", x - 0.3, x + 0.3, y - 0.04, y + 0.07, z - 0.22, z + 0.22);
      const h = (dx: number, dz: number): Vec3 => [x + dx, y + 0.06 + (z * dz < 0 ? 0.08 : 0), z + dz];
      m.slab("hull", [h(-0.33, -0.25), h(0.33, -0.25), h(0.33, 0.25), h(-0.33, 0.25)], [0, 0.03, 0]);
    };
    for (const x of [-1.72, 0, 1.72]) for (const z of [-0.55, 0.55]) lid(x, z);
  });
  m.scope("base frame", () => {
    const [fx, fz] = FOOT;
    for (const s of [-1, 1]) {
      bar(m, "hanger", [-fx, 2.95, s * (fz - 0.06)], [fx, 2.95, s * (fz - 0.06)], 0.055);
      bar(m, "hanger", [s * fx, 2.95, -fz], [s * fx, 2.95, fz], 0.055);
      for (const k of [-1, 1]) {
        // the long shoe under each foot, tapering to its tips
        const p: Pt[] = [[-0.46, 2.6], [0.46, 2.6], [0.46, 2.71], [0.2, 2.84], [-0.2, 2.84], [-0.46, 2.71]];
        m.slab("hanger", p.map(([x, v]): Vec3 => [k * fx + x, v, s * 1.5]), [0, 0, -s * 0.24]);
        disc(m, "hanger", "x", s * (fz + 0.0), 2.95, 0.12, k * fx - 0.13, k * fx + 0.13, 8);
      }
    }
  });
}

// ---------------------------------------------------------------------------
// the hanger: two A-frames leaning together under the carriage

/** Convex plates that meet edge to edge, extruded along x by +-t: walls only where no other plate joins. */
function plates(m: MeshBuilder, mat: string, polys: ReadonlyArray<readonly Pt[]>, at: (p: Pt) => Vec3, t: number): void {
  const key = (p: Pt): string => `${p[0].toFixed(4)},${p[1].toFixed(4)}`;
  const seen = new Map<string, number>();
  const edges = polys.flatMap((p) => p.map((a, i) => [a, p[(i + 1) % p.length]!, p] as const));
  const id = (a: Pt, b: Pt): string => [key(a), key(b)].sort().join("|");
  for (const [a, b] of edges) seen.set(id(a, b), (seen.get(id(a, b)) ?? 0) + 1);
  const off = (p: Pt, k: number): Vec3 => { const o = at(p); return [o[0] + k * t, o[1], o[2]]; };
  for (const p of polys) for (const k of [-1, 1]) lodPolygon(m, mat, p.map((q) => off(q, k)), [k, 0, 0]);
  for (const [a, b, p] of edges) if (seen.get(id(a, b)) === 1) {
    const mid = [p.reduce((v, q) => v + q[0], 0) / p.length, p.reduce((v, q) => v + q[1], 0) / p.length];
    const n: Pt = [b[1] - a[1], a[0] - b[0]];
    const out = n[0] * (a[0] - mid[0]!) + n[1] * (a[1] - mid[1]!) >= 0 ? 1 : -1;
    lodPolygon(m, mat, [off(a, -1), off(b, -1), off(b, 1), off(a, 1)], [0, out * n[1], out * n[0]]);
  }
}

/** One half of an A-frame, [z, y]: the leg, the web between crotch and fork, the neck. */
const HALF: ReadonlyArray<readonly Pt[]> = [
  [[1.49, 2.82], [1.45, 3.04], [1.2, 3.04], [1.2, 2.82]],
  [[1.45, 3.04], [0.62, 4.42], [0.45, 4.24], [1.2, 3.04]],
  [[0.62, 4.42], [0.42, 4.82], [0.165, 4.8], [0.1, 4.67], [0.29, 4.38], [0.45, 4.24]],
  [[0.1, 4.67], [0, 4.64], [0, 4.45], [0.13, 4.44]],
  [[0.1, 4.67], [0.13, 4.44], [0.29, 4.38]],
  [[0.42, 4.82], [0.35, 5.02], [0.175, 5.0], [0.165, 4.8]],
  [[0.35, 5.02], [0.33, 5.66], [0.18, 5.66], [0.175, 5.0]],
];
/** How the frames lean: their middle's x at height y. */
export const frameX = (y: number): number => FOOT[0] + ((0.29 - FOOT[0]) * (y - 2.85)) / (5.62 - 2.85);

function frames(m: MeshBuilder): void {
  const both = [...HALF, ...HALF.map((p) => p.map(([z, y]): Pt => [-z, y]))];
  for (const k of [-1, 1]) m.scope(k > 0 ? "front A-frame" : "rear A-frame", () => {
    plates(m, "hanger", both, ([z, y]) => [k * frameX(y), y, z], 0.08);
    // the cable down one leg and the head's cross pin
    bar(m, "handrail", [k * (frameX(3.1) + 0.093), 3.1, 1.28], [k * (frameX(4.4) + 0.093), 4.4, 0.52], 0.013, 3);
    disc(m, "frame", "x", 0, 5.5, 0.1, k * 0.12, k * 0.5, 8);
  });
}

// ---------------------------------------------------------------------------
// the carriage: its platforms and the bogies on the track ropes

const WHEEL_R = 0.155;
/** The wheels' axle: their tread on the rope. */
const AXLE = ROPE + 0.03 + WHEEL_R;
/** The wheels' places either side of the middle. */
export const WHEELS = [0.52, 1.06, 1.68, 2.22] as const;

function bogie(m: MeshBuilder, k: number, s: number): void {
  const z = (a: number, b: number): [number, number] => [Math.min(s * (TRACK + a), s * (TRACK + b)), Math.max(s * (TRACK + a), s * (TRACK + b))];
  m.scope("wheels", () => {
    for (const x of WHEELS) {
      disc(m, "wheel", "z", k * x, AXLE, WHEEL_R + 0.025, ...z(0.03, 0.055), 14);
      disc(m, "tread", "z", k * x, AXLE, WHEEL_R, ...z(-0.03, 0.03), 10);
      disc(m, "wheel", "z", k * x, AXLE, WHEEL_R + 0.025, ...z(-0.055, -0.03), 10);
      disc(m, "frame", "z", k * x, AXLE, 0.045, ...z(0.055, 0.105), 6);
    }
  });
  m.scope("rocker", () => {
    // deep between the middle wheels, a slim arm out to each end wheel's hub
    const p: Pt[] = [[0.47, AXLE - 0.045], [0.8, AXLE - 0.06], [1.08, ROPE + 0.035], [1.66, ROPE + 0.035], [1.94, AXLE - 0.06], [2.27, AXLE - 0.045], [2.27, AXLE + 0.045], [1.9, AXLE + 0.085], [0.84, AXLE + 0.085], [0.47, AXLE + 0.045]];
    m.slab("hanger", p.map(([x, y]): Vec3 => [k * x, y, s * (TRACK + 0.1)]), [0, 0, -s * 0.03]);
    // the box and the bent tube guards on top of it
    const b: Pt[] = [[1.2, AXLE + 0.06], [1.54, AXLE + 0.06], [1.49, AXLE + 0.2], [1.37, AXLE + 0.24], [1.24, AXLE + 0.16]];
    m.slab("hanger", b.map(([x, y]): Vec3 => [k * x, y, s * (TRACK + 0.06)]), [0, 0, -s * 0.13]);
    const h = (x: number, y: number): Vec3 => [k * x, y, s * (TRACK + 0.03)];
    const top = TOP - 0.012 * Math.SQRT1_2;
    bar(m, "hanger", h(1.56, AXLE + 0.08), h(1.68, top), 0.012);
    bar(m, "hanger", h(1.68, top), h(1.74, top), 0.012);
    bar(m, "hanger", h(1.74, top), h(1.98, AXLE + 0.06), 0.012);
    bar(m, "hanger", h(1.98, AXLE + 0.06), h(2.3, AXLE + 0.27), 0.012);
    bar(m, "hanger", h(2.3, AXLE + 0.27), h(2.43, AXLE + 0.1), 0.012);
  });
}

/** A maintenance platform on side `s`: a grating in a frame, posts, two rails. */
function platform(m: MeshBuilder, s: number, x0: number, x1: number, y: number, z0: number, z1: number, h: number): void {
  const zz = (a: number, b: number): [number, number] => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
  block(m, "hanger", x0, x1, y - 0.09, y, ...zz(z0, z1));
  const zr = s * (z1 - 0.03);
  const r = 0.017;
  const xs = [x0 + 0.03, (x0 * 2 + x1) / 3, (x0 + x1 * 2) / 3, x1 - 0.03];
  for (const x of xs) bar(m, "hanger", [x, y - 0.02, zr], [x, y + h, zr], r);
  for (const v of [h * 0.52, h]) {
    bar(m, "hanger", [xs[0]! - r, y + v, zr], [xs[3]! + r, y + v, zr], r);
    for (const x of [xs[0]!, xs[3]!]) bar(m, "hanger", [x, y + v, zr], [x, y + v - (v === h ? 0.0 : 0), s * (z0 + 0.06)], r);
  }
  for (const x of [xs[0]!, xs[3]!]) bar(m, "hanger", [x, y - 0.02, s * (z0 + 0.06)], [x, y + h, s * (z0 + 0.06)], r);
}

function carriage(m: MeshBuilder): void {
  m.scope("head", () => {
    // the block the frames hang from, the yoke arms out to the bogies, the haul rope's clamps
    block(m, "hanger", -0.5, 0.5, 5.6, 6.2, -0.3, 0.3);
    block(m, "frame", -0.36, 0.36, 5.28, 5.62, -0.15, 0.15);
    for (const s of [-1, 1]) {
      const p: Pt[] = [[-1.55, 6.3], [-1.2, 6.12], [-0.5, 5.95], [0.5, 5.95], [1.2, 6.12], [1.55, 6.3], [1.55, 6.5], [-1.55, 6.5]];
      m.slab("hanger", p.map(([x, y]): Vec3 => [x, y, s * 0.345]), [0, 0, -s * 0.05]);
      for (const k of [-1, 1]) {
        // the yoke round the rope's outside up to the bogie's pivot
        const q: Pt[] = [[1.16, 6.4], [1.55, 6.4], [1.47, AXLE + 0.02], [1.27, AXLE + 0.02]];
        m.slab("hanger", q.map(([x, y]): Vec3 => [k * x, y, s * 0.33]), [0, 0, -s * 0.035]);
        disc(m, "frame", "z", k * 1.37, AXLE - 0.04, 0.055, Math.min(s * 0.32, s * 0.355), Math.max(s * 0.32, s * 0.355), 8);
      }
    }
    block(m, "frame", -1.45, 1.45, 6.2, 6.42, -0.13, 0.13);
    for (const k of [-1, 1]) m.slab("hanger", ([[1.4, 6.16], [1.8, 6.2], [2.1, 6.27], [2.1, 6.38], [1.4, 6.46]] as const).map(([x, y]): Vec3 => [k * x, y, 0.1]), [0, 0, -0.2]);
    // the cover between the bogies
    const c: Pt[] = [[-0.36, 6.46], [0.36, 6.46], [0.33, 6.82], [0.2, 6.91], [-0.2, 6.91], [-0.33, 6.82]];
    m.slab("hanger", c.map(([x, y]): Vec3 => [x, y, 0.29]), [0, 0, -0.58]);
  });
  for (const s of [1, -1]) for (const k of [1, -1]) m.scope(`${s > 0 ? "right" : "left"} ${k > 0 ? "front" : "rear"} bogie`, () => bogie(m, k, s));
  m.scope("platforms", () => {
    platform(m, 1, -1.02, 0.92, 5.62, 0.3, 0.95, 1.06);
    platform(m, -1, -0.52, 0.56, 5.52, 0.28, 0.74, 0.8);
    // the maker's sign on the wide platform's railing: an orange sail on white
    block(m, "white", -0.42, 0.18, 6.06, 6.72, 0.94, 0.965);
    for (const t of [[[-0.25, 6.24], [-0.13, 6.24], [-0.13, 6.6]], [[-0.11, 6.6], [-0.11, 6.24], [0.02, 6.24]]] as const) lodPolygon(m, "wheel", t.map(([x, y]): Vec3 => [x, y, 0.969]), [0, 0, 1]);
  });
  m.scope("ladder", () => {
    for (const x of [-0.32, -0.12]) bar(m, "hanger", [x, 2.74, 0.78], [x, 5.56, 0.78], 0.018);
    for (let i = 0; i < 9; i++) bar(m, "hanger", [-0.32, 2.98 + i * 0.29, 0.78], [-0.12, 2.98 + i * 0.29, 0.78], 0.011);
  });
}

export function drawSugarloafBondinho(m: MeshBuilder): void {
  m.scope("body", () => cabin(m));
  m.scope("roof", () => roof(m));
  m.scope("hanger", () => { frames(m); carriage(m); });
}

/** The distant model: the bulging body in white and dark glass, the four legs, platform and bogies. */
export function sugarloafBondinhoLod(palette: Record<string, MaterialSpec>): MeshBuilder {
  const m = new MeshBuilder({ ...LOD_PALETTE, ...palette });
  const ring = (w: number, e: number): Ring => [[e, -w * 0.45], [e - 0.75, -w], [0.75 - e, -w], [-e, -w * 0.45], [-e, w * 0.45], [0.75 - e, w], [e - 0.75, w], [e, w * 0.45]];
  m.scope("body", () => {
    const low = ring(1.36, 2.42);
    m.cap("hull", low, FLOOR, false);
    m.loft("hull", low, FLOOR, ring(1.62, 2.76), GLASS0, false);
    m.loft(LOD_GLASS, ring(1.62, 2.76), GLASS0, ring(1.62, 2.75), GLASS1, false);
    m.loft("hull", ring(1.62, 2.75), GLASS1, ring(1.3, 2.2), 2.75);
    for (const s of [-1, 1]) lodPolygon(m, "hull", [[-1.9, 0, s * STAND_Z], [1.9, 0, s * STAND_Z], [1.9, 0.07, s * STAND_Z], [-1.9, 0.07, s * STAND_Z]], [0, 0, s]);
  });
  m.scope("hanger", () => {
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) lodBar(m, "hanger", [k * FOOT[0], 2.65, s * FOOT[1]], [k * 0.36, 5.6, s * 0.2], 0.17, 3);
    }
    lodBlock(m, -1.02, 0.92, 5.53, 6.65, -0.45, 0.95, { side: "hanger", top: false });
    for (const s of [-1, 1]) lodPolygon(m, "hanger", [[-2.38, 6.62, s * 0.25], [2.38, 6.62, s * 0.25], [1.7, TOP - 0.02, s * 0.25], [-1.7, TOP - 0.02, s * 0.25]], [0, 0, s]);
  });
  return m;
}

/** The cabin's spec: its datums and ropes as every kit cabin states them, its drawing this module's own. */
export function sugarloafBondinhoSpec(): CabinSpec {
  return {
    hx: 2.86, hz: 1.705, corner: 1.2, sill: SILL,
    stations: [[0, 0, "hull"], [2.75, 0, "hull"]],
    glass: { y0: GLASS0, y1: GLASS1 },
    posts: { xs: [], zs: [], mat: "frame" },
    doors: { x: [[-LEAF, LEAF]], y1: GLASS1, mat: "frame", both: true },
    hanger: { kind: "carriage", rope: ROPE, track: TRACK, length: 4.8, sheaves: 8, arm: { w: 0.3, d: 0.2, top: 0.3 } },
    palette: PALETTE,
    own: { draw: drawSugarloafBondinho, lod: sugarloafBondinhoLod },
  };
}
