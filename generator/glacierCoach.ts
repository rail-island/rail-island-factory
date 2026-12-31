// The Glacier Express panorama coach: Stadler's cars of 2006, 2009 and 2011 for the Matterhorn Gotthard Bahn and
// the Rhaetian Railway (first class Ap/Api, second class Bp). Not drawn: their service car WRp, the older panorama
// cars of 1993 in the same livery (a louvre in the roof, a wide window by the end) and the Excellence Class.
//
// Measured on the builder's drawing (datasheet WGEX0123, 98.5 px/m) and with cameras solved over the photographs in
// assets/glacier-express. d = metres from the wall of the door end, e = metres from the wall of the plain end:
// - body 17.7 m, 2.68 m wide, 3.695 m high, foot 0.305 m, floor 0.95 m; pivots 12.83 m, wheelbase 1.8 m, wheels 685 mm
// - section: upright to 1.6 m, 1.306 m half wide at 2.93 m, a rounded shoulder at 3.07 m, a flat slope at 45 degrees
//   to 0.70 m half width at 3.635 m, a nearly flat crown
// - six side panes 1.97 m wide at a 2.05 m pitch from d 3.15, 1.61 - 2.95 m high, in one flush black field d 3.07 -
//   15.45; six roof panes over them on the slope, 3.09 - 3.60 m; the black runs on over the shoulder between the rows
// - door d 0.15 - 1.21 to 2.89 m, down to the foot; its pane d 0.35 - 0.97, 1.60 - 2.60 m; the toilet's window on the
//   right side only, e 0.82 - 1.54, 1.56 - 2.92 m; destination display d 2.23 - 2.74
// - paint: red to 0.72 m and at both ends, pale blue between. Every edge leans like "/" seen from either side (about
//   0.39 m a metre), so the two sides differ. The white is half a Swiss cross at the door end and its fourth arm at
//   the plain end: two coupled coaches make the whole cross.
// - wheel arches 1.96 m wide at the foot, 1.40 m at their top, 0.56 m high

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { MeshBuilder as Builder } from "./meshBuilder.ts";
import { block, side as zs } from "./vehicleParts.ts";
import { Coach, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { coachCabin, coachWindow } from "./coachCabin.ts";
import { fan, pipe, plug, ringFace, rounded } from "./deIcCoachBody.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { LOD_GLASS, LOD_PALETTE, lodBogie } from "./lodKit.ts";
import type { WorldCoach } from "./worldCoaches.ts";

type GlacierUnit = "first" | "second";

/** Body length; the coupling plane stands GAP beyond each wall. */
const L = 17.7;
const GAP = 0.35;
const FOOT = 0.305;
const FLOOR = 0.95;
const SHOULDER = 3.08;
const SLOPE = 3.635;
const CROWN = 3.695;
const BOGIES = [2.435, 15.265] as const;
const WB = 1.8;
const R = 0.3425;

/** Half the section, foot to crown: [half width, height]. */
const PROFILE: readonly Pt[] = [[1.29, FOOT], [1.335, 0.72], [1.34, FLOOR], [1.34, 1.6], [1.306, 2.93], [1.294, 3.01], [1.262, SHOULDER], [0.7, SLOPE], [0.35, 3.68], [0, CROWN]];

/** Factory x of the distance d from the door end's wall: the door end leads (+X). */
const X = (d: number): number => L / 2 - d;

// --- paint laid out flat: convex pieces in (d, y), each side its own ------------------------------------------

/** A convex polygon in (d, y) and its paint; "" is a hole. */
interface Patch {
  mat: string;
  poly: Pt[];
}

const area = (p: readonly Pt[]): number => {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length]!;
    a += p[i]![0] * q[1] - q[0] * p[i]![1];
  }
  return a / 2;
};

/** `poly` on the left of the line from a to b (`keep` 1) or on its right (-1). */
function halfPlane(poly: readonly Pt[], a: Pt, b: Pt, keep: number): Pt[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const at = (p: Pt): number => (keep * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]))) / len;
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    const dp = at(p);
    const dq = at(q);
    if (dp >= -1e-6) out.push(p);
    if ((dp > 1e-6 && dq < -1e-6) || (dp < -1e-6 && dq > 1e-6)) {
      const t = dp / (dp - dq);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return out;
}

const solid = (p: readonly Pt[]): boolean => p.length > 2 && Math.abs(area(p)) > 1e-5;

/** Paints `over` one after another on `base`: every piece stays convex and none lies on another. */
function painted(base: readonly Patch[], over: readonly Patch[]): Patch[] {
  let pieces = base.slice();
  for (const o of over) {
    const ring = area(o.poly) > 0 ? o.poly : o.poly.slice().reverse();
    const next: Patch[] = [];
    for (const piece of pieces) {
      let inside: Pt[] = piece.poly;
      for (let i = 0; i < ring.length && inside.length > 2; i++) inside = halfPlane(inside, ring[i]!, ring[(i + 1) % ring.length]!, 1);
      if (!solid(inside)) {
        next.push(piece);
        continue;
      }
      let rest: Pt[] = piece.poly;
      for (let i = 0; i < ring.length; i++) {
        const outside = halfPlane(rest, ring[i]!, ring[(i + 1) % ring.length]!, -1);
        if (solid(outside)) next.push({ mat: piece.mat, poly: outside });
        rest = halfPlane(rest, ring[i]!, ring[(i + 1) % ring.length]!, 1);
      }
      next.push({ mat: o.mat, poly: inside });
    }
    pieces = next;
  }
  return pieces.filter((p) => p.mat !== "");
}

const box = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

/** A side's paint (s = +1 the right side, the door end to its right): the pale field, the half cross and the cross's fourth arm. */
function livery(s: number): Patch[] {
  const e = (p: readonly Pt[]): Pt[] => p.map(([x, y]): Pt => [L - x, y]);
  const right = s > 0;
  // the pale field's edges: at 0.72 m, the shoulder, the slope's top and the crown's middle
  const door = right ? [2.86, 1.93, 1.68, 2.4] : [1.84, 2.71, 3.1, 2.4];
  const plain = right ? [0.22, 1.055, 1.35, 0.8] : [1.32, 0.45, 0.24, 0.8];
  const ys = [0.72, SHOULDER, SLOPE, CROWN];
  const pale = [0, 1, 2].map((k): Patch => ({ mat: "pale", poly: [[door[k]!, ys[k]!], [L - plain[k]!, ys[k]!], [L - plain[k + 1]!, ys[k + 1]!], [door[k + 1]!, ys[k + 1]!]] }));
  const cross: Pt[][] = right
    ? [
        [[0.38, 0.71], [1.35, 0.78], [1.06, 1.56], [0.04, 1.56]],
        [[0, 1.56], [1.06, 1.56], [0.5, SHOULDER], [0, SHOULDER]],
        [[0, SHOULDER], [0.5, SHOULDER], [0.36, 3.31], [0, 3.28]],
        [[1.03, 1.66], [2.03, 1.74], [1.68, 2.64], [0.7, 2.54]],
        e([[0, 1.5], [0.16, 1.5], [0.49, 2.36], [0, 2.42]]),
      ]
    : [
        [[0, 0.76], [0.33, 0.74], [1.036, 2.55], [0, 2.55]],
        [[0.04, 2.55], [1.036, 2.55], [1.243, SHOULDER], [0.21, SHOULDER]],
        [[0.21, SHOULDER], [1.243, SHOULDER], [1.32, 3.24], [0.35, 3.3]],
        [[0.654, 1.57], [1.7, 1.5], [2.01, 2.36], [1.005, 2.47]],
        e([[0, 1.75], [0.51, 1.81], [0.16, 2.68], [0, 2.68]]),
      ];
  return [...pale, ...cross.map((poly): Patch => ({ mat: "white", poly }))];
}

/** The black field the panes stand in, and one row's panes. */
const FIELD = [3.07, 15.45] as const;
const SILL = 1.56;
const PITCH = 2.05;
const PANES = [0, 1, 2, 3, 4, 5].map((i): Pt => [3.15 + i * PITCH, 5.12 + i * PITCH]);
const SIDE_PANE = [1.615, 2.93] as const;
const WC = [L - 1.54, L - 0.82] as const;

function glazing(s: number): Patch[] {
  const out: Patch[] = [
    { mat: "blackGlaze", poly: box(FIELD[0], FIELD[1], SILL, 2.965) },
    { mat: "shoulderGlaze", poly: box(FIELD[0], FIELD[1], 2.965, SHOULDER) },
    { mat: "blackGlaze", poly: box(FIELD[0], FIELD[1], SHOULDER, 3.6) },
  ];
  for (const [a, b] of PANES) {
    out.push({ mat: "glass", poly: rounded({ x0: a + 0.01, x1: b - 0.01, y0: SIDE_PANE[0], y1: SIDE_PANE[1] }, 0.07) });
    out.push({ mat: "roofGlass", poly: box(a - 0.025, b + 0.025, 3.095, 3.585) });
  }
  if (s > 0) {
    out.push({ mat: "blackGlaze", poly: box(WC[0], WC[1], 1.56, 2.92) });
    out.push({ mat: "glass", poly: rounded({ x0: WC[0] + 0.07, x1: WC[1] - 0.07, y0: 1.65, y1: 2.58 }, 0.08) });
    out.push({ mat: "glass", poly: box(WC[0] + 0.07, WC[1] - 0.07, 2.62, 2.87) });
  }
  return out;
}

// --- the shell ------------------------------------------------------------------------------------------------

const zAt = (y: number): number => {
  for (let i = 0; i + 1 < PROFILE.length; i++) {
    const a = PROFILE[i]!;
    const b = PROFILE[i + 1]!;
    if (y <= b[1] + 1e-9) return a[0] + ((b[0] - a[0]) * (Math.max(y, a[1]) - a[1])) / (b[1] - a[1]);
  }
  return 0;
};

/** The rounded corner into the end wall, and the roof's bevel over it. */
const CORNER = 0.045;
const BEVEL = 0.13;

/** The skin at (d, y) on side s, `proud` off it. */
function skin(d: number, y: number, s: number, proud = 0): Vec3 {
  const e = Math.max(0, Math.min(d, L - d));
  const k = e < CORNER ? 1 - 0.028 * (1 - e / CORNER) : 1;
  const fall = e < BEVEL ? 0.1 * (1 - e / BEVEL) * Math.min(1, Math.max(0, (y - SHOULDER) / (SLOPE - SHOULDER))) : 0;
  const up = y > SHOULDER ? 0.707 * proud : 0;
  return [X(d), y - fall + up, s * (zAt(y) * k + (y > SHOULDER ? 0.707 * proud : proud))];
}

const D_CUTS = [CORNER, BEVEL, L - BEVEL, L - CORNER] as const;

/** Lays `patches` on side s, cut where the section or the corners bend. */
function lay(m: MeshBuilder, patches: readonly Patch[], s: number, proud = 0): void {
  for (const patch of patches) {
    let cells: Pt[][] = [patch.poly];
    const cut = (a: Pt, b: Pt): void => {
      const next: Pt[][] = [];
      for (const c of cells) for (const keep of [1, -1]) { const half = halfPlane(c, a, b, keep); if (solid(half)) next.push(half); }
      cells = next;
    };
    for (const d of D_CUTS) cut([d, 0], [d, 1]);
    for (let i = 1; i + 1 < PROFILE.length; i++) cut([0, PROFILE[i]![1]], [1, PROFILE[i]![1]]);
    for (const c of cells) {
      const y = c.reduce((t, p) => t + p[1], 0) / c.length;
      const n: Vec3 = y > SLOPE ? [0, 1, 0.1 * s] : y > SHOULDER ? [0, 1, s] : [0, 0, s];
      fan(m, patch.mat, c.map((p) => skin(p[0], p[1], s, proud)), n);
    }
  }
}

/** A wheel arch about the pivot at c. */
const arch = (c: number): Pt[] => [[c - 0.98, FOOT], [c + 0.98, FOOT], [c + 0.7, 0.56], [c - 0.7, 0.56]];

const DOOR: Box = { x0: 0.15, x1: 1.21, y0: 0.932, y1: 2.89 };
const SEAM = 0.018;

/** One side's skin with its glass, arches and doorway cut in. */
function sideSkin(m: MeshBuilder, s: number): void {
  const doorway = box(DOOR.x0 + SEAM, DOOR.x1 - SEAM, DOOR.y0 + SEAM, DOOR.y1 - SEAM);
  const base: Patch[] = [{ mat: "red", poly: box(0, L, FOOT, CROWN) }];
  lay(m, painted(base, [
    ...livery(s), ...glazing(s), ...BOGIES.map((c): Patch => ({ mat: "", poly: arch(c) })),
    // the rubber round the leaf, and behind its foot the step well's dark front
    { mat: "seam", poly: box(DOOR.x0, DOOR.x1, 0.33, DOOR.y1) }, { mat: "", poly: doorway },
  ]), s);
}

// --- the underside --------------------------------------------------------------------------------------------

/** The bogie bays behind the skirts and the closed belly between them. */
function belly(m: MeshBuilder): void {
  const HALF_BAY = 1.31;
  const IN = 1.25;
  const TOP = 0.9;
  const foot = PROFILE[0]![0];
  const edges = [0, ...BOGIES.flatMap((c) => [c - HALF_BAY, c + HALF_BAY]), L];
  for (let i = 0; i < edges.length; i += 2) {
    const [a, b] = [Math.max(edges[i]!, CORNER), Math.min(edges[i + 1]!, L - CORNER)];
    fan(m, "dark", [[X(a), FOOT, -foot], [X(b), FOOT, -foot], [X(b), FOOT, foot], [X(a), FOOT, foot]], [0, -1, 0]);
  }
  const tip = foot * 0.972;
  for (const [a, b] of [[0, CORNER], [L, L - CORNER]] as const) fan(m, "dark", [[X(a), FOOT, -tip], [X(b), FOOT, -foot], [X(b), FOOT, foot], [X(a), FOOT, tip]], [0, -1, 0]);
  BOGIES.forEach((c, i) =>
    m.scope(`bogie bay ${i + 1}`, () => {
      const [a, b] = [c - HALF_BAY, c + HALF_BAY];
      fan(m, "dark", [[X(a), TOP, -IN], [X(b), TOP, -IN], [X(b), TOP, IN], [X(a), TOP, IN]], [0, -1, 0]);
      for (const [d, n] of [[a, -1], [b, 1]] as const) fan(m, "dark", [[X(d), FOOT, -IN], [X(d), FOOT, IN], [X(d), TOP, IN], [X(d), TOP, -IN]], [n, 0, 0]);
      const hole = arch(c);
      for (const s of [1, -1]) {
        for (const p of painted([{ mat: "dark", poly: box(a, b, FOOT, TOP) }], [{ mat: "", poly: hole }])) fan(m, "dark", p.poly.map(([d, y]): Vec3 => [X(d), y, s * IN]), [0, 0, -s]);
        // the skirt's edge round the arch and along its foot
        const run: Pt[] = [[a, FOOT], hole[0]!, hole[3]!, hole[2]!, hole[1]!, [b, FOOT]];
        for (let k = 0; k + 1 < run.length; k++) {
          const p = run[k]!;
          const q = run[k + 1]!;
          const n: Vec3 = k === 1 ? [-1, -1, 0] : k === 3 ? [1, -1, 0] : [0, -1, 0];
          fan(m, k === 0 || k === 4 ? "dark" : "red", [skin(p[0], p[1], s), skin(q[0], q[1], s), [X(q[0]), q[1], s * IN], [X(p[0]), p[1], s * IN]], n);
        }
      }
    }),
  );
}

// --- the ends (drawn at +X; the other end is the same turned) ---------------------------------------------------

/** The end wall's doorway and the shallow bay round the buffer: [half width, foot, head]. */
const PASSAGE = [0.4, 0.98, 2.96] as const;
const BAY = [1.1, 0.345, 0.79] as const;

/** The end: `v` runs to the reader's right as it is seen from the track. */
function endWall(m: MeshBuilder): void {
  const x = X(0);
  const at = (v: number, y: number, out: number): Vec3 => [x + out, y, -v];
  const flat = (mat: string, pts: readonly Pt[], out: number): void => fan(m, mat, pts.map(([v, y]) => at(v, y, out)), [1, 0, 0]);
  const bar = (mat: string, v0: number, v1: number, y0: number, y1: number, a: number, b: number): void => block(m, mat, x + a, x + b, y0, y1, -v1, -v0);
  const hose = (mat: string, r: number, pts: readonly Vec3[]): void => pipe(m, mat, r, pts.map(([v, y, out]) => at(v, y, out)), 5);
  m.scope("wall", () => {
    const half = PROFILE.map((p): Pt => { const q = skin(0, p[1], 1); return [q[2], q[1]]; });
    const ring: Pt[] = [...half, ...half.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y])];
    const [h, y0, y1] = PASSAGE;
    const [w, b0, b1] = BAY;
    // the hollow round the gangway, dark under its lip
    const arched: Pt[] = [[-0.62, 0.82], [0.62, 0.82], [0.62, 2.96], [0.51, 3.12], [0.35, 3.17], [-0.35, 3.17], [-0.51, 3.12], [-0.62, 2.96]];
    for (const p of painted([{ mat: "red", poly: ring }], [{ mat: "redShade", poly: arched }, { mat: "", poly: box(-h, h, y0, y1) }, { mat: "", poly: box(-w, w, b0, b1) }])) flat(p.mat, p.poly, 0);
    // the reveals of the passage and of the buffer's bay
    for (const [hw, lo, hi, deep] of [[h, y0, y1, 0.14], [w, b0, b1, 0.16]] as const) {
      for (const s of [1, -1]) fan(m, "redShade", [at(s * hw, lo, 0), at(s * hw, lo, -deep), at(s * hw, hi, -deep), at(s * hw, hi, 0)], [0, 0, s]);
      fan(m, "redShade", [at(-hw, hi, 0), at(hw, hi, 0), at(hw, hi, -deep), at(-hw, hi, -deep)], [0, -1, 0]);
      fan(m, "redShade", [at(-hw, lo, 0), at(hw, lo, 0), at(hw, lo, -deep), at(-hw, lo, -deep)], [0, 1, 0]);
    }
    flat("redShade", box(-w, w, b0, b1), -0.16);
    // the ribs either side of the bay
    for (const s of [1, -1]) for (const v of [0.8, 0.89, 0.98]) bar("redFitting", s * v - 0.018, s * v + 0.018, 0.4, 0.72, -0.17, -0.1);
  });
  m.scope("end door", () => {
    const [h, y0, y1] = PASSAGE;
    flat("doorFrame", box(-h, h, y0, y1), -0.14);
    flat("doorPanel", box(-0.345, 0.345, 1.0, 2.89), -0.135);
    flat("glass", box(-0.3, 0.3, 1.9, 2.85), -0.13);
    m.rod("steel", at(0.27, 1.75, -0.1), at(0.27, 2.15, -0.1), 0.014, 5);
    // the bridge plate raised before the door
    m.slab("treadPlate", ([[-0.33, 1.0], [0.33, 1.0], [0.33, 1.36], [0.27, 1.43], [-0.27, 1.43], [-0.33, 1.36]] as Pt[]).map(([v, y]) => at(v, y, -0.03 - (y - 1) * 0.1)), [-0.012, 0, 0]);
    for (const v of [-0.22, 0.22]) bar("steel", v - 0.02, v + 0.02, 0.99, 1.13, -0.025, 0.0);
  });
  m.scope("gangway", () => {
    // the bellows' outline, `o` outside its inner edge: upright sides, a round-shouldered head
    const loop = (o: number): Pt[] => {
      const [w, lo, hi, r] = [0.43 + o, 0.85 - o, 3.04 + o, 0.17 + o * 0.6];
      return [[-w, lo], [w, lo], [w, hi - r], [w - 0.3 * r, hi - 0.3 * r], [w - r, hi], [-w + r, hi], [-w + 0.3 * r, hi - 0.3 * r], [-w, hi - r]];
    };
    const wall = (mat: string, o0: number, a: number, o1: number, b: number, inward: boolean): void => {
      const p = loop(o0);
      const q = loop(o1);
      for (let k = 0; k < p.length; k++) {
        const j = (k + 1) % p.length;
        const mid: Pt = [(p[k]![0] + p[j]![0]) / 2, (p[k]![1] + p[j]![1]) / 2 - 1.95];
        const sgn = inward ? -1 : 1;
        // the outline's own normal: across for the upright sides, up for the head
        const nv = k === 2 || k === 6 || k === 1 || k === 7 || k === 3 || k === 5 ? Math.sign(mid[0]) : 0;
        const ny = k === 1 || k === 7 ? 0 : Math.sign(mid[1]);
        fan(m, mat, [at(p[k]![0], p[k]![1], a), at(p[j]![0], p[j]![1], a), at(q[j]![0], q[j]![1], b), at(q[k]![0], q[k]![1], b)], [0, sgn * ny, -sgn * nv]);
      }
    };
    m.scope("bellows", () => {
      const folds = 5;
      const step = 0.285 / folds;
      for (let i = 0; i < folds; i++) {
        wall("bellows", 0.025, i * step, 0.065, (i + 0.5) * step, false);
        wall("bellows", 0.065, (i + 0.5) * step, 0.025, (i + 1) * step, false);
      }
      wall("bellowsIn", 0.012, 0, 0.012, 0.29, true);
      ringFace(m, "bellows", loop(0.025).map(([v, y]) => at(v, y, 0.285)), loop(0.012).map(([v, y]) => at(v, y, 0.285)), [1, 0, 0]);
    });
    m.scope("face frame", () => {
      wall("frameSteel", 0.07, 0.287, 0.07, 0.325, false);
      wall("frameSteel", 0.0, 0.287, 0.0, 0.325, true);
      ringFace(m, "frameSteel", loop(0.07).map(([v, y]) => at(v, y, 0.325)), loop(0).map(([v, y]) => at(v, y, 0.325)), [1, 0, 0]);
      ringFace(m, "frameSteel", loop(0.07).map(([v, y]) => at(v, y, 0.287)), loop(0).map(([v, y]) => at(v, y, 0.287)), [-1, 0, 0]);
    });
    // the red lip over the head, the straps that hold the frame up
    const lip: Pt[] = [[-0.63, 2.72], [-0.63, 2.98], [-0.52, 3.15], [-0.36, 3.2], [0.36, 3.2], [0.52, 3.15], [0.63, 2.98], [0.63, 2.72]];
    for (let k = 0; k + 1 < lip.length; k++) {
      const [p, q] = [lip[k]!, lip[k + 1]!];
      const c = (t: Pt, o: number): Pt => [t[0] * (1 - o * 0.06), t[1] - o * 0.035];
      m.slab("red", [at(p[0], p[1], 0.1), at(q[0], q[1], 0.1), at(...c(q, 1), 0.1), at(...c(p, 1), 0.1)], [-0.11, 0, 0]);
    }
    for (const s of [1, -1]) {
      bar("red", s * 0.66 - 0.035, s * 0.66 + 0.035, 3.15, 3.25, 0, 0.13);
      hose("steel", 0.011, [[s * 0.66, 3.16, 0.12], [s * 0.64, 2.36, 0.29], [s * 0.53, 2.35, 0.3]]);
      hose("steel", 0.022, [[s * 0.66, 3.12, 0.13], [s * 0.655, 2.98, 0.16]]);
    }
  });
  m.scope("buffer", () => {
    // the centre buffer coupling: two dark bars on a block, its shank out of the bay
    m.rod("couplerDark", [x - 0.16, 0.54, 0], [x + 0.28, 0.54, 0], 0.13, 10);
    for (const [y0, y1] of [[0.615, 0.725], [0.33, 0.45]] as const) {
      const bev: Pt[] = [[-0.36, y0 + 0.02], [-0.34, y0], [0.34, y0], [0.36, y0 + 0.02], [0.36, y1 - 0.02], [0.34, y1], [-0.34, y1], [-0.36, y1 - 0.02]];
      m.sweep("couplerDark", "x", bev, x + 0.24, bev, x + GAP - 0.006);
    }
    bar("couplerWorn", -0.17, 0.17, 0.44, 0.625, 0.22, GAP);
    // the link beside it
    hose("steel", 0.016, [[0.45, 0.4, 0.05], [0.45, 0.6, 0.08], [0.53, 0.6, 0.08], [0.53, 0.4, 0.05]]);
    bar("couplerDark", 0.4, 0.58, 0.36, 0.42, -0.16, 0.08);
  });
  m.scope("hoses", () => {
    // the heating cable and the control cable on the reader's left
    bar("redFitting", -0.92, -0.78, 2.4, 2.5, 0, 0.09);
    hose("cable", 0.019, [[-0.85, 2.42, 0.08], [-0.8, 2.15, 0.11], [-0.62, 1.78, 0.13], [-0.61, 1.45, 0.13], [-0.72, 1.29, 0.13], [-0.88, 1.28, 0.13], [-1.0, 1.42, 0.12], [-1.03, 1.66, 0.1]]);
    bar("redFitting", -1.12, -0.96, 1.66, 1.87, 0, 0.13);
    bar("redFitting", -1.17, -0.92, 1.7, 1.75, 0.13, 0.17);
    hose("redFitting", 0.034, [[-1.06, 1.62, 0.09], [-1.08, 1.32, 0.1]]);
    hose("amber", 0.036, [[-1.063, 1.56, 0.094], [-1.073, 1.42, 0.097]]);
    hose("cable", 0.019, [[-1.08, 1.32, 0.1], [-1.12, 0.92, 0.12], [-1.1, 0.62, 0.13], [-0.98, 0.45, 0.13], [-0.8, 0.43, 0.1], [-0.68, 0.48, 0.02]]);
    // the sockets on the right
    bar("redFitting", 0.79, 0.93, 1.66, 1.87, 0, 0.13);
    bar("redFitting", 0.75, 0.97, 1.63, 1.67, 0.1, 0.17);
    bar("boxGrey", 0.88, 0.97, 1.36, 1.5, 0, 0.06);
    bar("redFitting", 0.86, 1.04, 0.95, 1.12, 0, 0.11);
    plug(m, "redFitting", "x", 8, 0.07, -0.95, 1.035, x + 0.1, x + 0.17);
    hose("redFitting", 0.026, [[0.98, 0.98, 0.12], [1.0, 0.72, 0.09], [1.01, 0.5, 0.05]]);
    for (const v of [-1.08, 1.13]) { bar("redFitting", v - 0.05, v + 0.05, 0.86, 0.94, 0, 0.03); }
    bar("redFitting", 1.02, 1.15, 1.12, 1.27, 0, 0.018);
    // the brake pipes: a cock and two hoses each side of the gangway
    for (const s of [1, -1]) {
      m.rod("steel", at(s * 0.6, 1.2, 0.06), at(s * 0.83, 1.2, 0.06), 0.03, 6);
      for (const [v, y] of [[0.66, 0.6], [0.76, 0.52]] as const) hose("cable", 0.026, [[s * v, 1.2, 0.08], [s * v, 0.95, 0.15], [s * (v - 0.04), 0.72, 0.14], [s * (v - 0.1), y, -0.15]]);
      m.rod("steel", at(s * 0.62, 1.255, 0.05), at(s * 0.78, 1.275, 0.12), 0.009, 5);
    }
  });
}

// --- what the sides carry --------------------------------------------------------------------------------------

function writing(m: MeshBuilder, s: number, mat: string, text: string, d: number, y: number, h: number, stroke: number): void {
  const w = h * 0.55;
  const gap = h * 0.15;
  const width = strokeWidth(text, w, gap);
  const x0 = X(d) - (s * width) / 2;
  m.facets(mat, strokeText(text, x0, y, h, w, gap, s < 0, stroke).map(([u, v]): Vec3 => [u, v, s * (zAt(v) + 0.004)]), [0, 0, s]);
}

function sideMarks(m: MeshBuilder, s: number, unit: GlacierUnit): void {
  const mark = (mat: string, d0: number, d1: number, y0: number, y1: number, proud = 0.003): void => lay(m, [{ mat, poly: box(d0, d1, y0, y1) }], s, proud);
  m.scope("class numeral", () => writing(m, s, "red", unit === "first" ? "1" : "2", s > 0 ? 2.62 : 2.66, 2.11, 0.31, 0.04));
  m.scope("destination display", () => {
    mark("blackGlaze", 2.22, 2.74, 1.62, 1.8);
    for (const [a, b, y] of [[2.27, 2.6, 1.745], [2.27, 2.66, 1.7], [2.27, 2.5, 1.655]] as const) mark("amber", s > 0 ? 4.96 - b : a, s > 0 ? 4.96 - a : b, y, y + 0.018, 0.005);
  });
  m.scope("number", () => {
    const d = s > 0 ? 13.95 : 13.1;
    writing(m, s, "letterW", unit === "first" ? "Ap 4044" : "Bp 4064", d, 0.42, 0.125, 0.018);
    writing(m, s, "letterW", "MGB", d + s * 0.21, 0.585, 0.05, 0.008);
    // the data plate beside it: a framed grid, two signs
    const a = d - s * 0.38;
    const at = (o: number): number => a - s * o;
    const span = (o0: number, o1: number, y0: number, y1: number): void => mark("letterW", Math.min(at(o0), at(o1)), Math.max(at(o0), at(o1)), y0, y1);
    for (const y of [0.42, 0.475, 0.53]) span(0, 0.26, y, y + 0.008);
    span(0, 0.008, 0.428, 0.53);
    span(0.252, 0.26, 0.428, 0.53);
    span(0.31, 0.5, 0.5, 0.514);
    span(0.31, 0.53, 0.44, 0.454);
    span(0.57, 0.62, 0.49, 0.53);
    span(0.57, 0.62, 0.425, 0.465);
  });
  m.scope("joints", () => {
    // the roof panels' lower joint, the skirt's panels, the slots over the arches
    for (const [a, b] of [[BEVEL, FIELD[0]], [FIELD[1], L - BEVEL]] as const) mark("joint", a, b, 3.112, 3.121);
    for (const d of [5.45, 7.2, 9.1, 11.0]) mark("joint", d, d + 0.01, 0.33, 0.7);
    mark("joint", 16.35, L - 0.06, 0.668, 0.677);
    for (const c of BOGIES) mark("dark", c - 0.2, c + 0.05, 0.695, 0.712);
    mark("dark", 7.85, 8.05, 0.44, 0.56);
    mark("amber", 7.87, 7.96, 0.46, 0.53, 0.005);
    mark("letterW", L - 0.42, L - 0.33, 0.44, 0.56);
    mark("amber", L - 0.4, L - 0.35, 0.475, 0.525, 0.005);
    // the door's button on the post beside it
    mark("letterW", 0.052, 0.12, 1.34, 1.42);
  });
}

/** The ridge where the slope meets the crown, in the paint below it. */
function ridges(m: MeshBuilder): void {
  for (const s of [1, -1]) {
    const cuts = s > 0 ? [0.14, 1.68, L - 1.35, L - 0.14] : [0.14, 3.1, L - 0.24, L - 0.14];
    const ring: Pt[] = [[s * 0.725, 3.6], [s * 0.735, 3.635], [s * 0.712, 3.662], [s * 0.675, 3.655], [s * 0.67, 3.62]];
    (["red", "pale", "red"] as const).forEach((mat, i) => m.sweep(mat, "x", ring, X(cuts[i]!), ring, X(cuts[i + 1]!), i !== 1));
  }
}

// --- the running gear --------------------------------------------------------------------------------------------

function bogieSide(m: MeshBuilder, x: number): void {
  const bar = (mat: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, x + a, x + b, y0, y1, z0, z1);
  m.scope("frame", () => {
    // the low middle under the air spring, a rocking arm out to each axle
    const mid: Pt[] = [[x - 0.66, 0.44], [x - 0.42, 0.3], [x + 0.42, 0.3], [x + 0.66, 0.44], [x + 0.66, 0.53], [x - 0.66, 0.53]];
    m.sweep("bogie", "z", mid, 0.9, mid, 1.07);
    bar("bogieLight", -0.29, 0.29, 0.2, 0.42, 0.95, 1.13);
    for (const d of [-0.2, 0.2]) bar("bogie", d - 0.02, d + 0.02, 0.185, 0.43, 1.12, 1.15);
  });
  for (const s of [-1, 1])
    m.scope(s < 0 ? "axle box 1" : "axle box 2", () => {
      const c = x + (s * WB) / 2;
      const arm: Pt[] = [[x + s * 0.5, 0.36], [x + s * 0.56, 0.51], [c + s * 0.06, 0.5], [c + s * 0.2, 0.36], [c + s * 0.12, 0.21], [c - s * 0.12, 0.2]];
      m.sweep("bogie", "z", arm, 0.925, arm, 1.095);
      plug(m, "bogieLight", "z", 12, 0.135, c, R, 1.09, 1.16);
      plug(m, "steelDark", "z", 8, 0.08, c, R, 1.155, 1.185);
      // the rubber spring leaning between the arm and the frame
      m.rod("rubberSpring", [c - s * 0.06, 0.47, 1.01], [c - s * 0.2, 0.68, 1.01], 0.085, 8);
      bar("bogie", s * 0.62 - 0.17, s * 0.62 + 0.17, 0.64, 0.75, 0.88, 1.1);
      // the brake block and its hanger before the wheel
      bar("bogieLight", s * 0.5 - 0.035, s * 0.5 + 0.035, 0.24, 0.475, 0.67, 0.79);
    });
  m.scope("air spring", () => {
    const at = (r: number) => ngon(12, r, 0, x, 0.98);
    m.cap("rubberSpring", at(0.17), 0.53, false);
    m.loft("rubberSpring", at(0.17), 0.53, at(0.215), 0.6, false);
    m.loft("rubberSpring", at(0.215), 0.6, at(0.17), 0.69, true);
    bar("bogie", -0.24, 0.24, 0.685, 0.87, 0.82, 1.14);
    m.rod("damper", [x + 0.34, 0.45, 1.12], [x + 0.34, 0.82, 1.12], 0.035, 6);
  });
  m.scope("track brake", () => {
    bar("dark", -0.42, 0.42, 0.075, 0.165, 0.68, 0.79);
    for (const d of [-0.3, 0.3]) bar("bogieLight", d - 0.03, d + 0.03, 0.16, 0.36, 0.7, 0.78);
  });
}

function wheelset(m: MeshBuilder, x: number): void {
  // a flat of the tread on the rail
  const y = R * Math.cos(Math.PI / 24);
  const axle = ngon(8, 0.07, 0, x, y);
  m.sweep("steelDark", "z", axle, -1.0, axle, 1.0, false);
  for (const s of [-1, 1]) {
    const tyre = ngon(24, R, Math.PI / 24, x, y);
    const [a, b] = zs(s, 0.665, 0.8);
    m.sweep("steelDark", "z", tyre, a, tyre, b);
    fan(m, "wheel", ngon(14, R * 0.84, 0, x, y).map(([u, h]): Vec3 => [u, h, s * 0.803]), [0, 0, s]);
    const disc = ngon(12, 0.24, 0, x, y);
    const [e, f] = zs(s, 0.36, 0.44);
    m.sweep("steelDark", "z", disc, e, disc, f);
  }
}

function bogie(m: MeshBuilder, x: number): void {
  m.bogie(() => {
    for (const d of [-WB / 2, WB / 2]) m.scope("wheelset", () => wheelset(m, x + d));
    m.scope("side 1", () => bogieSide(m, x));
    m.scope("side 2", () => m.turned(x, () => bogieSide(m, x)));
    m.scope("cross beams", () => {
      block(m, "bogie", x - 0.27, x + 0.27, 0.32, 0.5, -0.91, 0.91);
      for (const d of [-0.44, 0.44]) block(m, "bogie", x + d - 0.05, x + d + 0.05, 0.34, 0.46, -0.93, 0.93);
      block(m, "dark", x - 0.16, x + 0.16, 0.48, 0.88, -0.3, 0.3);
    });
  });
}

// --- the coach -----------------------------------------------------------------------------------------------------

const paint = (color: string, roughness = 0.4, metallic?: number): MaterialSpec => ({ color, ...(metallic === undefined ? {} : { metallic }), roughness });

const RED = "#d0121e";
const PALE = "#d6e8ed";
const PALETTE: Record<string, MaterialSpec> = {
  red: paint(RED, 0.32), redShade: paint("#7d0c14", 0.6), redFitting: paint("#a30d18", 0.45), pale: paint(PALE, 0.32), white: paint("#f3f4f2", 0.32), letterW: paint("#f2f3f1"),
  // the black glaze round the panes and the roof panes, as smooth as they are
  blackGlaze: paint("#12161a", 0.18), shoulderGlaze: paint("#2a3038", 0.2), glass: { color: "#1e2a31", metallic: 0.2, roughness: 0.12, glass: true },
  roofGlass: { color: "#2b4058", metallic: 0.25, roughness: 0.1, glass: true }, frosted: { color: "#a4acb6", roughness: 0.3, glass: true },
  joint: paint("#5f666a", 0.7), dark: paint("#1b1d1f", 0.85), amber: paint("#d98a24", 0.5), seam: paint("#17191b", 0.85),
  bellows: paint("#6b7073", 0.8), bellowsIn: paint("#3c4043", 0.85), frameSteel: paint("#a0a19a", 0.55, 0.2), doorFrame: paint("#8b0f18", 0.5), doorPanel: paint("#9aa1a8", 0.5), treadPlate: paint("#b3b1a6", 0.5, 0.2),
  couplerDark: paint("#2f3337", 0.6), couplerWorn: paint("#6d7074", 0.5, 0.25), cable: paint("#1a1b1d", 0.8), boxGrey: paint("#777c80", 0.6),
  steel: paint("#9aa0a5", 0.45, 0.3), steelDark: paint("#5a5d60", 0.55, 0.2), wheel: paint("#4a4644", 0.7),
  bogie: paint("#34373a", 0.75), bogieLight: paint("#474b4e", 0.7), rubberSpring: paint("#1d1e20", 0.9), damper: paint("#5b5e61", 0.5),
};

/** One coach at full detail. */
function glacierFull(unit: GlacierUnit): MeshBuilder {
  // the coach kit's own frame runs with x: u = L - d
  const c = new Coach(PALETTE, L / 2);
  const m = c.m;
  const flip = (b: Box): Box => ({ x0: L - b.x1, x1: L - b.x0, y0: b.y0, y1: b.y1 });
  const leafBox = flip(DOOR);
  const half = PROFILE.map((p): Pt => [p[0], p[1]]);
  const body: Volume = {
    name: "body",
    section: [...half, ...half.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y])],
    plan: [[0, 1.34], [L, 1.34]],
    bands: [[FOOT, CROWN, "red"]],
    openings: [1, -1].map((s) => c.doorOpening(s, leafBox, SEAM)),
  };
  m.scope("body", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right skin" : "left skin", () => sideSkin(m, s));
    m.scope("belly", () => belly(m));
    m.scope("roof ridges", () => ridges(m));
    coachCabin(c, body);
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        for (const [a, b] of PANES) coachWindow(c, s, flip({ x0: a, x1: b, y0: SIDE_PANE[0], y1: SIDE_PANE[1] }));
        m.scope("door", () => {
          // the leaf in the side's own paint, its foot down to the skirt's edge
          const [d0, d1] = [DOOR.x0 + SEAM, DOOR.x1 - SEAM];
          const face = painted([{ mat: "red", poly: box(d0, d1, 0.335, DOOR.y1 - SEAM) }], [
            ...livery(s).filter((p) => p.mat === "white"),
            { mat: "blackGlaze", poly: rounded({ x0: 0.35, x1: 0.97, y0: 1.6, y1: 2.6 }, 0.03, 1) },
            { mat: "frosted", poly: box(0.375, 0.945, 1.625, 2.575) },
          ]);
          c.door(body, s, leafBox, "red", {
            seam: SEAM,
            opens: { kind: "plug", leaves: 1, toward: "low" },
            leafPaint: (b) => {
              c.sidePanel(body, "seam", s, b, 0.0085, 0.004);
              lay(c.m, face, s, 0.012);
              // the leaf's edge below the threshold, its rubber on the end's side
              lay(c.m, [{ mat: "seam", poly: box(d1 - 0.004, d1, 0.336, DOOR.y1 - SEAM - 0.001) }], s, 0.015);
              lay(c.m, [{ mat: "seam", poly: box(d0, d0 + 0.042, 0.336, DOOR.y1 - SEAM - 0.001) }], s, 0.015);
              // and its edges, back to the skin
              const ys = [0.336, 0.72, FLOOR, 1.6, DOOR.y1 - SEAM - 0.001];
              for (const [d, n] of [[d0, 1], [d1, -1]] as const) for (let k = 0; k + 1 < ys.length; k++) fan(c.m, "seam", [skin(d, ys[k]!, s, -0.004), skin(d, ys[k + 1]!, s, -0.004), skin(d, ys[k + 1]!, s, 0.015), skin(d, ys[k]!, s, 0.015)], [n, 0, 0]);
            },
            leafWork: () => {
              const mm = c.m;
              mm.scope("handle", () => {
                lay(mm, [{ mat: "dark", poly: box(0.255, 0.285, 1.02, 1.2) }], s, 0.0145);
                plug(mm, "steelDark", "z", 8, 0.022, X(0.88), 1.2, s * 1.35, s * 1.362);
              });
            },
          });
        });
        sideMarks(m, s, unit);
      });
  });
  m.scope("front end", () => endWall(m));
  m.scope("rear end", () => m.turned(0, () => endWall(m)));
  m.scope("running gear", () => BOGIES.forEach((d, i) => m.scope(`bogie ${i + 1}`, () => bogie(m, X(d)))));
  return m;
}

// --- from afar -----------------------------------------------------------------------------------------------------

/** The section from afar: a flat side, the slope, a flat crown. */
const FAR: readonly Pt[] = [[1.34, FOOT], [1.29, SHOULDER], [0.72, 3.66]];

/** The coach from afar (docs/models/lod.md): each side's leaning paint, the glass band with the plain blue roof panes over it. */
function glacierFar(): MeshBuilder {
  const m = new Builder({ ...LOD_PALETTE, ...PALETTE, panorama: paint("#2e4b78", 0.3) });
  m.scope("body", () => {
    for (const s of [1, -1]) {
      const at = (d: number, y: number): Vec3 => {
        const k = y > SHOULDER ? 1 : 0;
        const [a, b] = [FAR[k]!, FAR[k + 1]!];
        return [X(d), y, s * (a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]))];
      };
      const face = (mat: string, p: readonly Pt[], n: Vec3): void => fan(m, mat, p.map(([d, y]) => at(d, y)), n);
      const [a0, a1, a2, b0, b1, b2] = s > 0 ? [2.86, 1.93, 1.68, L - 0.22, L - 1.055, L - 1.35] : [1.84, 2.71, 3.05, L - 1.32, L - 0.45, L - 0.24];
      const edge = (p: number, q: number, y: number): number => p + ((q - p) * (y - 0.72)) / (SHOULDER - 0.72);
      const out: Vec3 = [0, 0, s];
      const [g0, g1] = FIELD;
      // the side: the red foot and ends, the pale field round the glass
      face("red", box(0, L, FOOT, 0.72), out);
      face("red", [[0, 0.72], [a0!, 0.72], [a1!, SHOULDER], [0, SHOULDER]], out);
      face("red", [[b0!, 0.72], [L, 0.72], [L, SHOULDER], [b1!, SHOULDER]], out);
      face("pale", [[a0!, 0.72], [b0!, 0.72], [edge(b0!, b1!, SILL), SILL], [edge(a0!, a1!, SILL), SILL]], out);
      face("pale", [[edge(a0!, a1!, SILL), SILL], [g0, SILL], [g0, SHOULDER], [a1!, SHOULDER]], out);
      face("pale", [[g1, SILL], [edge(b0!, b1!, SILL), SILL], [b1!, SHOULDER], [g1, SHOULDER]], out);
      face(LOD_GLASS, box(g0, g1, SILL, SHOULDER), out);
      // the cross's upright and arm
      const cross: Pt[][] = s > 0 ? [[[0.38, 0.75], [1.35, 0.78], [0.5, 3.05], [0.03, 3.05]], [[1.1, 1.66], [2.03, 1.74], [1.68, 2.64], [0.76, 2.54]]] : [[[0.03, 0.76], [0.33, 0.76], [1.23, 3.05], [0.2, 3.05]], [[0.72, 1.57], [1.7, 1.5], [2.01, 2.36], [1.06, 2.47]]];
      for (const p of cross) fan(m, "white", p.map(([d, y]): Vec3 => { const q = at(d, y); return [q[0], q[1], q[2] + s * 0.012]; }), out);
      // the slope
      const top = 3.66;
      const up: Vec3 = [0, 1, s];
      face("red", [[0, SHOULDER], [a1!, SHOULDER], [a2!, top], [0, top]], up);
      face("pale", [[a1!, SHOULDER], [g0, SHOULDER], [g0, top], [a2!, top]], up);
      face("panorama", box(g0, g1, SHOULDER, top), up);
      face("pale", [[g1, SHOULDER], [b1!, SHOULDER], [b2!, top], [g1, top]], up);
      face("red", [[b1!, SHOULDER], [L, SHOULDER], [L, top], [b2!, top]], up);
    }
    // the crown between the sides' edges
    const w = FAR[2]![0];
    const crown = (mat: string, r0: number, l0: number, r1: number, l1: number): void => fan(m, mat, [[X(r0), 3.66, w], [X(l0), 3.66, -w], [X(l1), 3.66, -w], [X(r1), 3.66, w]], [0, 1, 0]);
    crown("red", 0, 0, 1.68, 3.05);
    crown("pale", 1.68, 3.05, L - 1.35, L - 0.24);
    crown("red", L - 1.35, L - 0.24, L, L);
    for (const e of [1, -1]) fan(m, "red", [...FAR.map(([z, y]): Vec3 => [(e * L) / 2, y, z]), ...FAR.slice().reverse().map(([z, y]): Vec3 => [(e * L) / 2, y, -z])], [e, 0, 0]);
  });
  m.scope("running gear", () => { for (const d of BOGIES) lodBogie(m, X(d), WB / 2 + R, 0.5, 1.1, "bogie"); });
  return m;
}

export function glacierCoach(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder { return glacierFull(resolveParams(params, v).unit as GlacierUnit); }
export function glacierCoachLod(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder { resolveParams(params, v); return glacierFar(); }

/** What the coach family's registry reads (parameters, weights, speed): the drawing is this module's own. */
export const GLACIER: WorldCoach = {
  length: L + 2 * GAP, W: 1.34, Y: 1.2, S: SHOULDER, C: CROWN, B: 0.75, A: FLOOR, rows: [SIDE_PANE], doorIn: DOOR.x0, doorW: DOOR.x1 - DOOR.x0, door: [DOOR.y0, DOOR.y1],
  bogieCentres: 12.83, wheelR: R, wheelbase: WB, coupler: "centre", maxspeed: 90,
  types: {
    first: { title: "First class", windows: 6, windowW: 1.97, number: "Ap 4044", weight: 21, first: true },
    second: { title: "Second class", windows: 6, windowW: 1.97, number: "Bp 4064", weight: 20 },
  },
  liveries: { glacier: { title: "Glacier Express", palette: PALETTE, bands: [[0, 0.72, "red"], [0.72, 9, "pale"]], roof: "pale", skirt: "red" } },
};
