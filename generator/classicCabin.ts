// The classic cable car cabin proc-vehicle-cabin-classic: cabin 2 of the Predigtstuhlbahn at Bad Reichenhall
// (Adolf Bleichert & Co., 1928, 25 places and a conductor), still running in its first shape: a
// twelve-sided pavilion, red below an ivory window band. See docs/models/cable-cabins.md.
//
// Measured on assets/cabin-classic: one shape and three cameras solved together over photo-predigtstuhl-bergbahn.jpg
// (from below), photo-seilbahn-kabine.jpg (level, close) and photo-predigtstuhlbahn-kabine-bergfahrt.jpg
// (from above), about 1 px off at the 36 corners used. It gives proportions; no size is published, so the
// half length is set to 1.70 m, which makes the rail under the panes breast high. In metres over the
// panels' lower edge, x along the rope, z across it:
// - corners (1.70, 0.47) (1.16, 1.06) (0.42, 1.33), the same in all four quarters: 3.40 long, 2.67 wide;
// - the red ends at 1.23, the eave stands at 2.40; panes 1.34 to 2.23, the posts 0.14 to 0.20 wide;
// - the roof plate at 2.65, 1.34 across; the A-frame's feet 1.1 apart, its legs z -0.47 to -0.19, its knee at 5.1;
// - the haul rope's pin at 5.52 on the centre line, the brake housing's rail at 6.6, z -0.16 to 0.49;
// - a red box 0.66 x 0.8 and 0.4 deep under both long sides, a bar under each number panel;
// - eight wheels, 0.34 apart in two groups.
// The game's rope and door sill are kept as far apart as they were, so the hanger is an eighth shorter than
// the real one. The real cabin rides a track rope with the haul rope 0.2 under it: here its wheels
// stand on the game's one rope, and the haul rope's socket is clamped to it.
//
// Axes: the rope along x, the door toward +z, y up, the boxes' underside at y 0.

import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import { seeThrough, type Vec3 } from "./meshCore.ts";
import { disc } from "./cableCabins.ts";
import { LOD_GLASS, LOD_PALETTE, lodBlock, lodPolygon } from "./lodKit.ts";
import { block } from "./vehicleParts.ts";

const PALETTE: Record<string, MaterialSpec> = {
  ivory: { color: "#e5dfcc", metallic: 0.05, roughness: 0.5 },
  frame: { color: "#efeadb", metallic: 0.05, roughness: 0.45 },
  red: { color: "#b3261f", metallic: 0.1, roughness: 0.35 },
  lining: { color: "#d3ccb8", metallic: 0, roughness: 0.75 },
  floor: { color: "#6d655a", metallic: 0, roughness: 0.9 },
  under: { color: "#4a2320", metallic: 0.05, roughness: 0.8 },
  roof: { color: "#67615a", metallic: 0.15, roughness: 0.7 },
  rim: { color: "#2b2b2c", metallic: 0.2, roughness: 0.6 },
  iron: { color: "#43474a", metallic: 0.35, roughness: 0.5 },
  black: { color: "#2d3033", metallic: 0.25, roughness: 0.6 },
  steel: { color: "#b6babb", metallic: 0.4, roughness: 0.4 },
  pole: { color: "#8b9294", metallic: 0.3, roughness: 0.5 },
  box: { color: "#c9cbc6", metallic: 0.1, roughness: 0.6 },
  glass: seeThrough({ color: "#3b4c55", metallic: 0.3, roughness: 0.08, glass: true }, 0.45),
};

/** The datums the game hangs the cabin by, and the body's levels. */
export const CLASSIC = { rope: 5.8, sill: 0.42, top: 6.68, foot: 0.4, waist: 1.634, pane: 1.745, head: 2.63, eave: 2.8, plate: 3.06 };

type P2 = readonly [x: number, z: number];

/** The plan's corners, number panel first: face k runs from corner k to corner k + 1; 0 and 6 are the ends, 3 the door. */
const PLAN: readonly P2[] = [
  [1.7, -0.4675], [1.7, 0.4675], [1.1645, 1.0574], [0.4165, 1.3345], [-0.4165, 1.3345], [-1.1645, 1.0574],
  [-1.7, 0.4675], [-1.7, -0.4675], [-1.1645, -1.0574], [-0.4165, -1.3345], [0.4165, -1.3345], [1.1645, -1.0574],
];
const SIDES = PLAN.length;
const DOOR = 3;

/** Face k's outward normal in plan, and its length. */
function normalOf(k: number): P2 {
  const a = PLAN[k]!;
  const b = PLAN[(k + 1) % SIDES]!;
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
}
const lengthOf = (k: number): number => Math.hypot(PLAN[(k + 1) % SIDES]![0] - PLAN[k]![0], PLAN[(k + 1) % SIDES]![1] - PLAN[k]![1]);

/** Corner k moved out by `d` along its mitre, so that neighbouring faces meet at every depth. */
function corner(k: number, d: number): P2 {
  const p = PLAN[k % SIDES]!;
  const u = normalOf((k + SIDES - 1) % SIDES);
  const v = normalOf(k % SIDES);
  const s = d / (1 + u[0] * v[0] + u[1] * v[1]);
  return [p[0] + (u[0] + v[0]) * s, p[1] + (u[1] + v[1]) * s];
}

/** A point of face k: `u` metres from its first corner, height y, `d` proud of the skin. */
function on(k: number, u: number, y: number, d: number): Vec3 {
  const a = corner(k, d);
  const b = corner(k + 1, d);
  const t = u / lengthOf(k);
  return [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t];
}
const outward = (k: number, s = 1): Vec3 => [normalOf(k)[0] * s, 0, normalOf(k)[1] * s];
const along = (k: number, s: number): Vec3 => [-normalOf(k)[1] * s, 0, normalOf(k)[0] * s];

/** A rectangle of face k at depth d, seen from outside (s 1) or inside (s -1). */
function pane(m: MeshBuilder, mat: string, k: number, u0: number, u1: number, y0: number, y1: number, d: number, s = 1): void {
  lodPolygon(m, mat, [on(k, u0, y0, d), on(k, u1, y0, d), on(k, u1, y1, d), on(k, u0, y1, d)], outward(k, s));
}

/** A strip laid on face k: its front `d` proud of the skin, its four edges reaching back to `back`. */
function strip(m: MeshBuilder, mat: string, k: number, u0: number, u1: number, y0: number, y1: number, d: number, back = -0.004): void {
  pane(m, mat, k, u0, u1, y0, y1, d);
  for (const s of [-1, 1]) {
    const u = s < 0 ? u0 : u1;
    const y = s < 0 ? y0 : y1;
    lodPolygon(m, mat, [on(k, u, y0, back), on(k, u, y0, d), on(k, u, y1, d), on(k, u, y1, back)], along(k, s));
    lodPolygon(m, mat, [on(k, u0, y, back), on(k, u0, y, d), on(k, u1, y, d), on(k, u1, y, back)], [0, s, 0]);
  }
}

/** A solid between two rings of as many points, closed at both ends. */
function solid(m: MeshBuilder, mat: string, a: readonly Vec3[], b: readonly Vec3[]): void {
  const mid = (r: readonly Vec3[]): Vec3 => [0, 1, 2].map((i) => r.reduce((s, p) => s + p[i]!, 0) / r.length) as Vec3;
  const less = (p: Vec3, q: Vec3): Vec3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
  const ca = mid(a);
  const cb = mid(b);
  const c = mid([ca, cb]);
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length;
    const q: Vec3[] = [a[i]!, a[j]!, b[j]!, b[i]!];
    lodPolygon(m, mat, q, less(mid(q), c));
  }
  lodPolygon(m, mat, a, less(ca, cb));
  lodPolygon(m, mat, b, less(cb, ca));
}
const rect = (x0: number, x1: number, y: number, z0: number, z1: number): Vec3[] => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
/** An upright plate across z: a convex (x, y) section between two z. */
const cheek = (m: MeshBuilder, mat: string, s: Ring, z0: number, z1: number): void => m.sweep(mat, "z", s, Math.min(z0, z1), s, Math.max(z0, z1));

// ---------------------------------------------------------------------------
// the twelve faces

const WALL = -0.05; // the lining's depth
const FRAME = 0.012; // a pane's frame stands this proud

/** The posts beside a face's pane: narrow on the ends, broad riveted ones beside the door. */
const marginOf = (k: number): number => {
  const q = k % 6;
  return q === 0 ? 0.075 : q === 1 || q === 5 ? 0.07 : q === DOOR ? 0.09 : 0.1;
};

function face(m: MeshBuilder, k: number): void {
  const { foot, waist, pane: y0, head: y1, eave, sill } = CLASSIC;
  const l = lengthOf(k);
  const a = marginOf(k);
  const b = l - a;
  const cols: ReadonlyArray<readonly [number, number]> = [[0, a], [a, b], [b, l]];
  m.scope("skin", () => {
    cols.forEach(([p, q], c) => {
      pane(m, "red", k, p, q, foot, waist, 0);
      pane(m, "ivory", k, p, q, waist, y0, 0);
      if (c !== 1) pane(m, "ivory", k, p, q, y0, y1, 0);
      pane(m, "ivory", k, p, q, y1, eave, 0);
    });
  });
  m.scope("lining", () => {
    cols.forEach(([p, q], c) => {
      pane(m, "lining", k, p, q, sill - 0.005, y0, WALL, -1);
      if (c !== 1) pane(m, "lining", k, p, q, y0, y1, WALL, -1);
      pane(m, "lining", k, p, q, y1, eave - 0.02, WALL, -1);
    });
  });
  m.scope("window", () => {
    // the frame round the pane, its inner edge running back to the lining
    const w = 0.032;
    for (const s of [-1, 1]) {
      const u = s < 0 ? a : b;
      const y = s < 0 ? y0 : y1;
      pane(m, "frame", k, Math.min(u, u + s * w), Math.max(u, u + s * w), y0 - w, y1 + w, FRAME);
      pane(m, "frame", k, a, b, Math.min(y, y + s * w), Math.max(y, y + s * w), FRAME);
      lodPolygon(m, "frame", [on(k, u + s * w, y0 - w, 0), on(k, u + s * w, y0 - w, FRAME), on(k, u + s * w, y1 + w, FRAME), on(k, u + s * w, y1 + w, 0)], along(k, s));
      lodPolygon(m, "frame", [on(k, a - w, y + s * w, 0), on(k, a - w, y + s * w, FRAME), on(k, b + w, y + s * w, FRAME), on(k, b + w, y + s * w, 0)], [0, s, 0]);
      lodPolygon(m, "rim", [on(k, u, y0, FRAME), on(k, u, y0, WALL), on(k, u, y1, WALL), on(k, u, y1, FRAME)], along(k, -s));
      lodPolygon(m, "rim", [on(k, a, y, FRAME), on(k, a, y, WALL), on(k, b, y, WALL), on(k, b, y, FRAME)], [0, -s, 0]);
    }
    pane(m, "glass", k, a, b, y0, y1, -0.02);
    // the panes next to the ends slide down behind a cross rail
    if (k % 6 === 1 || k % 6 === 5) {
      strip(m, "frame", k, a, b, y0 + 0.175, y0 + 0.2, 0.004, -0.045);
      pane(m, "frame", k, a, b, y0 + 0.175, y0 + 0.2, -0.045, -1);
    }
  });
  m.scope("waist rail", () => strip(m, "rim", k, 0, l, waist - 0.012, waist + 0.01, 0.008));
}

/** The rivets down both sides of the window posts: small pyramids. */
function rivets(m: MeshBuilder): void {
  for (let k = 0; k < SIDES; k++) {
    const l = lengthOf(k);
    const r = 0.0085;
    const n = outward(k);
    const stud = (mat: string, u: number, y: number): void => {
      const ring: Vec3[] = [on(k, u - r, y - r, 0), on(k, u + r, y - r, 0), on(k, u + r, y + r, 0), on(k, u - r, y + r, 0)];
      const tip = on(k, u, y, 0.008);
      const e = along(k, 1);
      const side: Vec3[] = [[0, -1, 0], e, [0, 1, 0], [-e[0], 0, -e[2]]];
      for (let i = 0; i < 4; i++) lodPolygon(m, mat, [ring[i]!, ring[(i + 1) % 4]!, tip], [n[0] + side[i]![0], side[i]![1], n[2] + side[i]![2]]);
    };
    for (const u of [0.022, l - 0.022]) for (let i = 0; i < 9; i++) stud("ivory", u, CLASSIC.waist + 0.06 + i * 0.13);
    // the plates between the door and the ends are riveted at their common corner
    const q = k % 6;
    if (q === 1 || q === 2 || q === 4 || q === 5) for (let i = 0; i < 9; i++) stud("red", q === 1 || q === 4 ? l - 0.022 : 0.022, 0.47 + i * 0.135);
  }
}

/** The figure 2 as the line its stroke follows, metres from the middle of its foot: a round head, a straight back, a flat foot. */
const TWO: ReadonlyArray<readonly [x: number, y: number]> = [
  [-0.11, 0.36], [-0.1, 0.415], [-0.06, 0.465], [0, 0.48], [0.06, 0.465], [0.1, 0.415], [0.108, 0.35], [0.09, 0.285], [-0.108, 0.027], [0.13, 0.027],
];
const STROKE = 0.034; // half its width

/** The stroke's two edges at its point i. */
function mitre(i: number): [readonly [number, number], readonly [number, number]] {
  const dir = (a: readonly [number, number], b: readonly [number, number]): readonly [number, number] => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  };
  const p = TWO[i]!;
  const u = dir(TWO[Math.max(0, i - 1)]!, TWO[Math.max(1, i)]!);
  const v = dir(TWO[Math.min(TWO.length - 2, i)]!, TWO[Math.min(TWO.length - 1, i + 1)]!);
  const s = STROKE / (1 + u[0] * v[0] + u[1] * v[1]);
  return [[p[0] - (u[0] + v[0]) * s, p[1] - (u[1] + v[1]) * s], [p[0] + (u[0] + v[0]) * s, p[1] + (u[1] + v[1]) * s]];
}

/** The number in the middle of each end panel, and the panel's catches. */
function numbers(m: MeshBuilder): void {
  for (const k of [0, 6]) {
    const l = lengthOf(k);
    // seen from outside a face's u runs to the left
    for (let i = 0; i + 1 < TWO.length; i++) {
      const [a, b] = [mitre(i), mitre(i + 1)];
      const q = [a[0], b[0], b[1], a[1]].map(([x, y]): Vec3 => on(k, l / 2 - x, 0.84 + y, 0.005));
      lodPolygon(m, "ivory", q, outward(k));
    }
    for (const u of [0.02, l - 0.06]) for (const y of [0.78, 1.28]) strip(m, "rim", k, u, u + 0.04, y, y + 0.022, 0.012);
  }
}

/** The door between its bright guide strips: the dark joints, the handle, the sill plate. */
function door(m: MeshBuilder): void {
  const { foot, waist, sill, eave, head } = CLASSIC;
  const l = lengthOf(DOOR);
  m.scope("guide strips", () => {
    for (const u of [0.002, l - 0.044]) {
      strip(m, "steel", DOOR, u, u + 0.042, foot + 0.004, waist - 0.014, 0.022);
      strip(m, "frame", DOOR, u, u + 0.042, waist + 0.012, eave - 0.02, 0.02);
    }
  });
  m.scope("joints", () => {
    for (const u of [0.0445, l - 0.0535]) {
      strip(m, "rim", DOOR, u, u + 0.009, sill + 0.03, waist - 0.014, 0.004);
      strip(m, "rim", DOOR, u, u + 0.009, waist + 0.012, head + 0.07, 0.004);
    }
    strip(m, "rim", DOOR, 0.055, l - 0.055, head + 0.06, head + 0.07, 0.004);
  });
  m.scope("handle", () => {
    strip(m, "black", DOOR, 0.085, 0.125, 1.36, 1.54, 0.008);
    for (const y of [1.39, 1.51]) m.rod("steel", on(DOOR, 0.105, y, 0), on(DOOR, 0.105, y, 0.022), 0.008, 6);
    m.rod("steel", on(DOOR, 0.105, 1.37, 0.022), on(DOOR, 0.105, 1.53, 0.022), 0.011, 6);
  });
  // the threshold: its top is the sill
  m.scope("sill plate", () => block(m, "steel", -0.37, 0.37, sill - 0.03, sill, 1.27, 1.358));
}

/** What shows through the panes: the floor, the two poles under the hanger, the ceiling's ribs, a rail at the sides. */
function interior(m: MeshBuilder): void {
  const ring = (d: number, y: number): Vec3[] => PLAN.map((_, k): Vec3 => [corner(k, d)[0], y, corner(k, d)[1]]);
  const roof = CLASSIC.eave - 0.02;
  lodPolygon(m, "floor", ring(WALL, CLASSIC.sill - 0.005), [0, 1, 0]);
  lodPolygon(m, "lining", ring(WALL, roof), [0, -1, 0]);
  m.scope("poles", () => {
    for (const x of [-0.3, 0.3]) m.rod("pole", [x, CLASSIC.sill, 0], [x, roof, 0], 0.045, 8, false);
    m.rod("pole", [-0.95, 2.42, 0], [0.95, 2.42, 0], 0.05, 8);
    for (const x of [-0.3, 0.3]) for (const s of [-1, 1]) m.rod("frame", [x, 2.44, s * 0.05], [x, roof, s * 0.4], 0.02, 4);
  });
  m.scope("ceiling ribs", () => {
    for (let k = 0; k < SIDES; k++) {
      const p = corner(k, WALL);
      m.rod("frame", [p[0], roof - 0.012, p[1]], [p[0] * 0.08, roof - 0.012, p[1] * 0.08], 0.022, 4);
    }
  });
  m.scope("hand rail", () => {
    for (let k = 0; k < SIDES; k++) {
      if (k === DOOR) continue;
      const a = corner(k, -0.12);
      const b = corner(k + 1, -0.12);
      m.rod("pole", [a[0], 1.52, a[1]], [b[0], 1.52, b[1]], 0.018, 5);
    }
  });
}

/** Under the floor: the soffit, a red box below each long side and a bar below each number panel. */
function underside(m: MeshBuilder): void {
  const { foot } = CLASSIC;
  lodPolygon(m, "under", PLAN.map(([x, z]): Vec3 => [x, foot, z]), [0, -1, 0]);
  for (const s of [-1, 1]) m.scope(s > 0 ? "door side box" : "far side box", () => {
    // full depth at the wall, shallower toward the middle
    const [zo, zi] = [s * 1.325, s * 0.5];
    const ring = (x: number): Vec3[] => [[x, foot + 0.01, zo], [x, 0, zo], [x, 0, s * 1.0], [x, 0.12, zi], [x, foot + 0.01, zi]];
    solid(m, "red", ring(-0.33), ring(0.33));
    block(m, "rim", -0.29, 0.29, 0.03, 0.045, Math.min(s * 1.32, s * 1.332), Math.max(s * 1.32, s * 1.332));
    block(m, "rim", -0.29, 0.29, 0.33, 0.345, Math.min(s * 1.32, s * 1.332), Math.max(s * 1.32, s * 1.332));
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "end bar" : "far end bar", () => {
    block(m, "red", Math.min(s * 1.36, s * 1.5), Math.max(s * 1.36, s * 1.5), 0.25, foot + 0.01, -0.36, 0.36);
  });
  m.scope("frame beams", () => {
    for (const x of [-0.62, 0.62]) block(m, "under", x - 0.05, x + 0.05, 0.31, foot + 0.01, -0.98, 0.98);
  });
}

// ---------------------------------------------------------------------------
// the roof

const LIP = 0.035; // the roof's edge stands this far over the window band

function roof(m: MeshBuilder): void {
  const { eave, plate } = CLASSIC;
  const y0 = eave + 0.04;
  const y1 = plate - 0.03;
  const inner = 0.4;
  m.scope("skin", () => {
    for (let k = 0; k < SIDES; k++) {
      const [a, b] = [corner(k, LIP), corner(k + 1, LIP)];
      const [c, d] = [corner(k, 0), corner(k + 1, 0)];
      const n = outward(k);
      lodPolygon(m, "rim", [[c[0], eave, c[1]], [d[0], eave, d[1]], [b[0], eave - 0.012, b[1]], [a[0], eave - 0.012, a[1]]], [0, -1, 0]);
      lodPolygon(m, "rim", [[a[0], eave - 0.012, a[1]], [b[0], eave - 0.012, b[1]], [b[0], y0, b[1]], [a[0], y0, a[1]]], n);
      const [p, q] = [PLAN[k]!, PLAN[(k + 1) % SIDES]!];
      lodPolygon(m, "roof", [[a[0], y0, a[1]], [b[0], y0, b[1]], [q[0] * inner, y1, q[1] * inner], [p[0] * inner, y1, p[1] * inner]], [n[0], 2, n[2]]);
    }
  });
  m.scope("seams", () => {
    for (let k = 0; k < SIDES; k++) {
      const a = corner(k, LIP - 0.02);
      m.rod("rim", [a[0], y0 + 0.004, a[1]], [PLAN[k]![0] * (inner + 0.02), y1 + 0.001, PLAN[k]![1] * (inner + 0.02)], 0.014, 5);
    }
  });
  m.scope("plate", () => {
    block(m, "iron", -0.72, 0.72, plate - 0.09, plate, -0.67, 0.67);
    for (const x of [-0.6, 0, 0.6]) for (const z of [-0.6, 0.6]) m.rod("steel", [x, plate - 0.01, z], [x, plate + 0.018, z], 0.02, 6);
  });
  m.scope("battery box", () => {
    block(m, "black", -0.6, 0.32, plate - 0.01, 3.4, -0.04, 0.55);
    block(m, "iron", -0.63, 0.35, 3.4, 3.43, -0.07, 0.58);
    for (const x of [-0.45, -0.14, 0.17]) block(m, "iron", x - 0.11, x + 0.11, 3.14, 3.33, 0.54, 0.565);
    // the lamp at each end of it
    disc(m, "iron", "x", 0.14, 3.25, 0.1, 0.31, 0.44, 12);
    disc(m, "box", "x", 0.14, 3.25, 0.08, 0.43, 0.452, 12);
    disc(m, "iron", "x", 0.14, 3.25, 0.1, -0.7, -0.59, 12);
    disc(m, "box", "x", 0.14, 3.25, 0.08, -0.712, -0.69, 12);
  });
  m.scope("guard rail", () => {
    // on the uphill corner away from the door
    const [xa, xb, z] = [-1.16, -0.42, -1.0];
    for (const x of [xa, xb]) m.rod("iron", [x, 2.82, z], [x - 0.06, 3.36, z - 0.06], 0.014, 5);
    for (const t of [0.35, 0.57, 0.79, 1]) m.rod("iron", [xa - 0.06 * t, 2.82 + 0.54 * t, z - 0.06 * t], [xb - 0.06 * t, 2.82 + 0.54 * t, z - 0.06 * t], 0.011, 4);
  });
}

// ---------------------------------------------------------------------------
// the hanger and the carriage

/** The A-frame beside the rope's plane, its knee leaning in to the pin under the carriage, and the stay. */
function hanger(m: MeshBuilder): void {
  const { plate } = CLASSIC;
  const [zo, zi] = [-0.47, -0.19];
  m.scope("legs", () => {
    for (const s of [-1, 1]) {
      const at = (x0: number, x1: number, y: number): Vec3[] => rect(Math.min(s * x0, s * x1), Math.max(s * x0, s * x1), y, zo, zi);
      block(m, "iron", Math.min(s * 0.26, s * 0.62), Math.max(s * 0.26, s * 0.62), plate - 0.01, plate + 0.05, zo - 0.05, zi + 0.05);
      solid(m, "iron", at(0.3, 0.55, plate + 0.04), at(0.27, 0.53, 3.45));
      solid(m, "iron", at(0.27, 0.53, 3.45), at(0.1, 0.28, 5.04));
      // the flange along the leg's outer edge
      const edge = (x: number, y: number): Vec3[] => rect(Math.min(s * x, s * (x + 0.022)), Math.max(s * x, s * (x + 0.022)), y, zo - 0.02, zi + 0.02);
      solid(m, "black", edge(0.521, 3.5), edge(0.277, 5.02));
    }
  });
  m.scope("head", () => {
    solid(m, "iron", rect(-0.285, 0.285, 5.0, zo - 0.012, zi + 0.012), rect(-0.255, 0.255, 5.21, zo - 0.012, zi + 0.012));
    solid(m, "iron", rect(-0.25, 0.25, 5.2, zo, zi), rect(-0.14, 0.14, 5.42, -0.25, -0.03));
    solid(m, "iron", rect(-0.13, 0.13, 5.4, -0.2, 0.0), rect(-0.07, 0.07, 5.6, -0.06, 0.06));
    for (const x of [-0.19, 0, 0.19]) m.rod("steel", [x, 5.1, zi], [x, 5.1, zi + 0.03], 0.018, 6);
  });
  m.scope("cross bars", () => {
    for (const [y, x] of [[3.36, 0.34], [3.72, 0.28], [4.42, 0.2]] as const) block(m, "iron", -x, x, y, y + 0.07, -0.4, -0.26);
    block(m, "box", -0.05, 0.25, 3.79, 3.97, -0.42, -0.22);
    // the steps up the inside of the downhill leg
    for (let i = 0; i < 6; i++) {
      const y = 3.95 + i * 0.17;
      const x = 0.27 - (0.17 * (y - 3.45)) / 1.59;
      block(m, "black", x - 0.06, x + 0.02, y, y + 0.022, -0.43, -0.23);
    }
  });
  m.scope("stay", () => {
    // the round stay from the roof up beside the carriage's downhill end, with its rope guide
    const z = -0.29;
    m.rod("iron", [0.95, 2.95, z], [1.6, 5.95, z], 0.062, 10);
    m.rod("black", [0.94, 2.96, z], [0.965, 3.09, z], 0.085, 10);
    m.rod("black", [1.465, 5.33, z], [1.5, 5.49, z], 0.082, 10);
    m.rod("iron", [1.48, 5.4, z + 0.03], [1.62, 5.62, 0], 0.035, 6);
    block(m, "steel", 1.56, 1.69, 5.6, 5.66, -0.09, 0.09);
  });
}

/** The carriage's wheels, metres from its middle on either side. */
const WHEELS = [0.45, 0.79, 1.13, 1.47];
const WHEEL_R = 0.15;

function carriage(m: MeshBuilder): void {
  const { rope } = CLASSIC;
  const axle = rope + WHEEL_R; // the tread on the rope
  for (const e of [-1, 1]) m.scope(e > 0 ? "downhill wheels" : "uphill wheels", () => {
    WHEELS.forEach((x) => {
      disc(m, "steel", "z", e * x, axle, WHEEL_R, -0.036, 0.036, 16);
      disc(m, "iron", "z", e * x, axle, 0.108, -0.046, 0.046, 12);
      disc(m, "steel", "z", e * x, axle, 0.035, -0.125, 0.125, 6);
    });
    const flip = (r: Ring): Ring => (e > 0 ? r : r.map(([x, y]): [number, number] => [-x, y]).reverse());
    for (const s of [-1, 1]) {
      // the long rocker's cheek, then a shorter one over each pair
      cheek(m, "iron", flip([[0.26, 5.81], [1.52, 5.81], [1.6, 5.87], [1.6, 5.99], [0.26, 5.99]]), s * 0.065, s * 0.09);
      for (const x of [0.62, 1.3]) cheek(m, "black", flip([[x - 0.21, 5.84], [x + 0.21, 5.84], [x + 0.1, 6.06], [x - 0.1, 6.06]]), s * 0.089, s * 0.108);
      disc(m, "steel", "z", e * 0.96, 5.915, 0.04, Math.min(s * 0.085, s * 0.12), Math.max(s * 0.085, s * 0.12), 8);
    }
  });
  m.scope("middle casting", () => {
    for (const s of [-1, 1]) {
      cheek(m, "iron", [[-0.13, 5.44], [0.13, 5.44], [0.4, 5.72], [0.4, 5.98], [0.28, 6.06], [-0.28, 6.06], [-0.4, 5.98], [-0.4, 5.72]], s * 0.12, s * 0.16);
      cheek(m, "black", [[-0.06, 5.52], [0.06, 5.52], [0.12, 5.98], [-0.12, 5.98]], s * 0.159, s * 0.19);
      disc(m, "steel", "z", 0, 5.56, 0.05, Math.min(s * 0.15, s * 0.215), Math.max(s * 0.15, s * 0.215), 10);
    }
    block(m, "iron", -0.27, 0.27, 5.97, 6.03, -0.13, 0.13);
  });
  m.scope("track brake", () => {
    // the long shoe under the rope and the links that lift it
    cheek(m, "black", [[-1.05, 5.56], [1.05, 5.56], [1.2, 5.62], [1.2, 5.67], [-1.2, 5.67], [-1.2, 5.62]], 0.03, 0.1);
    cheek(m, "black", [[-1.05, 5.56], [1.05, 5.56], [1.2, 5.62], [1.2, 5.67], [-1.2, 5.67], [-1.2, 5.62]], -0.1, -0.03);
    for (const x of [-0.96, 0.96]) for (const s of [-1, 1]) block(m, "iron", x - 0.03, x + 0.03, 5.6, 5.93, Math.min(s * 0.095, s * 0.118), Math.max(s * 0.095, s * 0.118));
  });
  m.scope("haul rope socket", () => {
    // the bright socket between the shoe's halves, its jaws on the rope
    m.rod("steel", [-0.52, 5.56, 0], [0.72, 5.56, 0], 0.05, 10);
    m.rod("steel", [0.71, 5.56, 0], [0.98, 5.57, 0], 0.03, 8);
    m.rod("steel", [-0.78, 5.57, 0], [-0.51, 5.56, 0], 0.03, 8);
    for (const x of [-0.2, 0.2]) disc(m, "black", "x", 0, rope, 0.13, x - 0.07, x + 0.07, 12);
    block(m, "black", -0.24, 0.24, 5.58, 5.72, -0.045, 0.045);
  });
  m.scope("brake housing", () => {
    // the tall housing over the middle, toward the door, and the bent rail round it
    const prism = (x0: number, x1: number, mat: string, grow: number): void => {
      const s: Array<[number, number]> = [[-0.12 - grow, 6.0 + grow], [0.3 + grow, 6.0 + grow], [0.36 + grow, 6.42], [0.29, 6.58 + grow], [-0.08, 6.58 + grow], [-0.12 - grow, 6.48]];
      solid(m, mat, s.map(([z, y]): Vec3 => [x0, y, z]), s.map(([z, y]): Vec3 => [x1, y, z]));
    };
    prism(-0.29, 0.29, "iron", 0);
    for (const x of [-0.3, 0, 0.3]) prism(x - 0.018, x + 0.018, "black", 0.018);
    const bend: ReadonlyArray<readonly [z: number, y: number]> = [[-0.16, 6.655], [0.36, 6.655], [0.43, 6.625], [0.46, 6.55], [0.46, 5.9], [0.15, 5.9]];
    for (const x of [-0.36, 0.36]) for (let i = 0; i + 1 < bend.length; i++) m.rod("pole", [x, bend[i]![1], bend[i]![0]], [x, bend[i + 1]![1], bend[i + 1]![0]], 0.025, 8);
    m.rod("pole", [-0.36, 6.655, 0.36], [0.36, 6.655, 0.36], 0.0249, 8);
  });
}

export function classicCabin(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => {
    for (let k = 0; k < SIDES; k++) m.scope(k === DOOR ? "door panel" : k % 6 === 0 ? `number panel ${k}` : `panel ${k}`, () => face(m, k));
    m.scope("rivets", () => rivets(m));
    m.scope("numbers", () => numbers(m));
    m.scope("door", () => door(m));
    m.scope("underside", () => underside(m));
    m.scope("interior", () => interior(m));
  });
  m.scope("roof", () => roof(m));
  m.scope("hanger", () => {
    hanger(m);
    m.scope("carriage", () => carriage(m));
  });
  return m;
}

/** The distant cabin (docs/models/lod.md): an eight-sided body in its bands under a flat cone, the boxes, the A-frame, the carriage and its housing. */
export function classicCabinLod(): MeshBuilder {
  const m = new MeshBuilder({ ...LOD_PALETTE, ...PALETTE });
  const { foot, pane: y0, head: y1, eave, rope, top, plate } = CLASSIC;
  const ring: readonly P2[] = [[1.72, -0.56], [1.72, 0.56], [0.64, 1.35], [-0.64, 1.35], [-1.72, 0.56], [-1.72, -0.56], [-0.64, -1.35], [0.64, -1.35]];
  const cap = (y: number): Vec3[] => ring.map(([x, z]): Vec3 => [x, y, z]);
  for (let k = 0; k < 8; k++) {
    const [a, b] = [ring[k]!, ring[(k + 1) % 8]!];
    const n: Vec3 = [b[1] - a[1], 0, a[0] - b[0]];
    const bands: ReadonlyArray<readonly [number, number, string]> = [[foot, y0, "red"], [y0, y1, LOD_GLASS], [y1, eave, "ivory"]];
    for (const [p, q, mat] of bands) lodPolygon(m, mat, [[a[0], p, a[1]], [b[0], p, b[1]], [b[0], q, b[1]], [a[0], q, a[1]]], n);
    lodPolygon(m, "roof", [[a[0], eave, a[1]], [b[0], eave, b[1]], [0, plate + 0.1, 0]], [n[0], 2, n[2]]);
  }
  lodPolygon(m, "under", cap(foot), [0, -1, 0]);
  const open = (mat: string, a: Vec3[], b: Vec3[]): void => {
    const c: Vec3 = [(a[0]![0] + a[2]![0] + b[0]![0] + b[2]![0]) / 4, 0, (a[0]![2] + a[2]![2] + b[0]![2] + b[2]![2]) / 4];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const q: Vec3[] = [a[i]!, a[j]!, b[j]!, b[i]!];
      lodPolygon(m, mat, q, [q.reduce((s, p) => s + p[0], 0) / 4 - c[0], 0, q.reduce((s, p) => s + p[2], 0) / 4 - c[2]]);
    }
  };
  // the two boxes as one across the floor
  open("red", rect(-0.33, 0.33, foot, -1.3, 1.3), rect(-0.33, 0.33, 0, -1.3, 1.3));
  lodPolygon(m, "under", rect(-0.33, 0.33, 0, -1.3, 1.3), [0, -1, 0]);
  open("iron", rect(-0.5, 0.5, plate - 0.05, -0.47, -0.15), rect(-0.12, 0.12, rope - 0.22, -0.2, 0.08));
  open("iron", rect(-1.6, 1.6, rope - 0.24, -0.12, 0.12), rect(-1.6, 1.6, rope + 0.28, -0.12, 0.12));
  lodPolygon(m, "iron", rect(-1.6, 1.6, rope - 0.24, -0.12, 0.12), [0, -1, 0]);
  lodBlock(m, -0.28, 0.28, rope + 0.24, top, -0.14, 0.48, { side: "iron" });
  return m;
}
