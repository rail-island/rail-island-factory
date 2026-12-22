// The Blackpool Balloon's own shape (docs/models/recognisable-trams.md): car 717 as restored to its
// green and cream of the 1930s. Both ends are the same bus face (busFace.ts) over both decks: a shallow
// vee leaning back from the belt into the roof, a deep curved corner on each side with its curved
// glasses, the cream bands sweeping round them. The car is alike seen from either side: each side has
// three windows and a blind panel to the right of the centre door, four windows to its left.
//
// Measured on the photographs in assets/blackpool-balloon/: u is metres from the nose, y above the
// rail, d metres in from the nearer end.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { NOSE_HOLE, type CabNose, type Pt } from "./cabNose.ts";
import type { BusFace } from "./busFace.ts";
import { disc, doorSills, letter, patch, rail, rounded, toU, wipers } from "./facePatch.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";
import { bogies, doubleDeck } from "./worldTramShapes.ts";
import type { EndShape, TramCtx, TramWindow, WorldTramSpec } from "./worldTramKit.ts";

const [FLOOR, SKIRT, BELT, EAVE, CROWN] = [0.25, 0.68, 1.62, 4.22, 4.75];
/** Half the body's width, its length, and where the ends' faces join it. */
const [HW, LENGTH, JOIN] = [1.145, 12.8, 2.1];

/** Upright to the upper deck, a little tumblehome there, then the cove up to the roof. */
const SECTION: Pt[] = [[HW, FLOOR], [HW, 2.6], [1.11, 3.54], [1.06, EAVE], [0.975, 4.43], [0.8, 4.6], [0.5, 4.71], [0.15, CROWN]];
const halfAt = (y: number): number => edgeAt(SECTION.map(([z, h]): Pt => [h, z]), y);

const DOOR = [5.8, 7.0] as const;
/** The side windows to the right of the door as seen from outside, and to its left, metres from the end on that hand; the first of each lies in the end's face. */
const RIGHT: Pt[] = [[0.98, 2.03], [2.16, 3.22], [3.34, 4.4]];
const LEFT: Pt[] = [[0.98, 2.03], [2.15, 3.13], [3.25, 4.23], [4.35, 5.33]];
const PANEL = [4.52, 5.6] as const;
const LOWER = [1.7, 2.46] as const;
const UPPER = [3.56, 4.17] as const;

// ---------------------------------------------------------------------------
// the ends

/** The vee: how far the face falls back from its middle to its corner post. */
const VEE = 0.11;
const PROFILE: Pt[] = [[FLOOR, 0.05], [0.62, 0], [1.56, 0.03], [2.52, 0.33], [2.6, 0.31], [3.54, 0.65], [EAVE, 1.02], [4.43, 1.2], [4.6, 1.44], [4.71, 1.75], [CROWN, JOIN]];
const CORNER: Pt[] = [[FLOOR, 0.375], [EAVE, 0.375], [4.6, 0.36], [CROWN, 0.12]];
const CORNER_DEPTH: Pt[] = [[FLOOR, 0.72], [BELT, 0.75], [2.5, 0.56], [3.6, 0.62], [EAVE, 0.58], [4.43, 0.5], [4.6, 0.34], [4.71, 0.14], [CROWN, 0]];

/** The cream round the upper windows drops round the corner to the band under the front ones, [u, y]. */
const UPPER_FOOT: Pt[] = [[1, 3.25], [1.25, 3.4], [1.5, 3.47], [1.75, 3.5]];
const UPPER_HEAD: Pt[] = [[1, 3.57], [1.125, 3.84], [1.25, 3.98], [1.5, 4.14], [1.75, EAVE]];
/** The cream band between the decks runs out in a point over the corner glass. */
const BAND_FOOT: Pt[] = [[1.03, 2.5], [1.25, 2.7], [1.5, 2.79], [1.75, 2.81]];
const BAND_HEAD: Pt[] = [[1.03, 2.5], [1.25, 2.86], [1.5, 3.01], [1.75, 3.08]];

/** A band of paint round the face between two edges by |u|, laid on the skin piece by piece between the edges' corners; its ends at |u| `from` and 4. */
function sweep(m: MeshBuilder, n: CabNose, mat: string, foot: readonly Pt[], head: readonly Pt[], from: number, proud = 0.006): void {
  const us = [...new Set([from, ...foot.map((p) => p[0]), ...head.map((p) => p[0]), 4])].filter((u) => u >= from).sort((a, b) => a - b);
  for (const s of [1, -1]) for (let i = 0; i + 1 < us.length; i++) {
    const [a, b] = [us[i]!, us[i + 1]!];
    const q: Pt[] = [[a, edgeAt(foot, a)], [b, edgeAt(foot, b)], [b, edgeAt(head, b)], [a, edgeAt(head, a)]];
    patch(m, n, mat, q.filter((p, j) => j === 0 || p[1] !== q[0]![1] || p[0] !== q[0]![0]).map(([u, y]): Pt => [s * u, y]), proud, a < 1);
  }
}

/** The face's u at `d` behind the tip on the side of the car `s` is on, at height y. */
function uAtDepth(n: CabNose, s: number, d: number, y: number): number {
  let [lo, hi] = [1, 4];
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (n.at(mid, y).d < d) lo = mid;
    else hi = mid;
  }
  return s * lo;
}

/** An outline in a rim, on the face's own [u, y] or, mirrored to side `s`, on its corner. */
function glazed(m: MeshBuilder, n: CabNose, pts: readonly Pt[], rim: Pt[], mat: string, walls = false): void {
  patch(m, n, mat, rim, 0.005, walls);
  patch(m, n, "glass", pts, 0.009);
}

const grow = (pts: readonly Pt[], gu: number, gy: number): Pt[] => {
  const [cu, cy] = [0, 1].map((k) => (Math.min(...pts.map((p) => p[k]!)) + Math.max(...pts.map((p) => p[k]!))) / 2) as [number, number];
  const [hu, hy] = [0, 1].map((k) => (Math.max(...pts.map((p) => p[k]!)) - Math.min(...pts.map((p) => p[k]!))) / 2) as [number, number];
  return pts.map(([u, y]): Pt => [cu + ((u - cu) * (hu + gu)) / hu, cy + ((y - cy) * (hy + gy)) / hy]);
};

/** The cab's corner glass: upright at the post behind it, a quarter of an ellipse at the front. */
const CAB_GLASS: Pt[] = [[1.12, 1.73], [1.9, 1.73], [1.95, 1.79], [1.95, 2.42], [1.87, 2.47], [1.62, 2.45], [1.34, 2.31], [1.14, 2.06], [1.07, 1.84]];

function fittings(m: MeshBuilder, n: CabNose): void {
  m.scope("cream bands", () => {
    sweep(m, n, "cream", UPPER_FOOT, UPPER_HEAD, 0);
    sweep(m, n, "cream", BAND_FOOT, BAND_HEAD, 1.03);
    sweep(m, n, "line", [[1, 1.48]], [[1, 1.51]], 0, 0.002);
  });
  m.scope("bumper", () => rail(m, n, "rubber", [[0.55, -0.02], [0.565, 0.045], [0.66, 0.045], [SKIRT, -0.02]], 2));
  m.scope("coupler slot", () => patch(m, n, "black", toU(n, rounded([-0.055, 0.055], [0.36, 0.53], 0.02, 0.02, 1)), 0.004));
  m.scope("windscreens", () => {
    for (const s of [1, -1]) {
      const at = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      patch(m, n, "frameSilver", toU(n, rounded(at(0.02, 0.76), [1.8, 2.5], 0.05, 0.05, 2)), 0.006);
      patch(m, n, "glass", toU(n, rounded(at(0.055, 0.725), [2.05, 2.48], 0.03, 0.03, 1)), 0.012);
      patch(m, n, "glass", toU(n, rounded(at(0.055, 0.725), [1.835, 2.01], 0.04, 0.04, 1)), 0.012);
    }
  });
  wipers(m, n, [[[-0.34, 2.5], [-0.17, 2.18]], [[0.36, 2.5], [0.53, 2.18]]]);
  // the cream canopy standing out over the screens, following the vee
  m.scope("canopy", () => {
    const e = n.s.e;
    for (const s of [1, -1]) {
      const [a, b] = [n.at(0, 2.59).p, n.at(s, 2.59).p];
      const out = (p: Vec3, x: number, y: number): Vec3 => [p[0] + e * x, y, p[2]];
      m.slab("cream", [out(a, -0.03, 2.605), out(b, -0.03, 2.605), out(b, 0.12, 2.535), out(a, 0.12, 2.535)], [0, -0.03, 0]);
    }
  });
  m.scope("corner glasses", () => {
    for (const s of [1, -1]) {
      const on = (pts: readonly Pt[]): Pt[] => pts.map(([u, y]): Pt => [s * u, y]);
      glazed(m, n, on(CAB_GLASS), on(grow(CAB_GLASS, 0.035, 0.028)), "black");
      const back = (y: number, d = 2.02): number => Math.abs(uAtDepth(n, s, d, y));
      const upper: Pt[] = [[1.42, UPPER[0]], [back(UPPER[0]), UPPER[0]], [back(UPPER[1]), UPPER[1]], [2.0, UPPER[1]], [1.62, 4.1], [1.32, 3.95], [1.16, 3.76], [1.22, 3.62]];
      patch(m, n, "glass", on(upper), 0.011);
      const bar = (y: number, d: number): Pt => [back(y, d), y];
      patch(m, n, "cream", on([bar(UPPER[0], 1.36), bar(UPPER[0], 1.42), bar(4.13, 1.42), bar(4.13, 1.36)]), 0.015, false);
      // the saloon's first window, as far as the face reaches
      const box = (g: number): Pt[] => [bar(LOWER[0] - g, 0.98 - g), bar(LOWER[0] - g, 2.03 + g), bar(LOWER[1] + g, 2.03 + g), bar(LOWER[1] + g, 0.98 - g)];
      glazed(m, n, on(box(0)), on(box(0.02)), "black", true);
      patch(m, n, "black", on([bar(2.1, 0.98), bar(2.1, 2.03), bar(2.125, 2.03), bar(2.125, 0.98)]), 0.013, false);
    }
  });
  m.scope("upper windows", () => {
    for (const s of [1, -1]) {
      const pane = (g: number): Pt[] => {
        const q: Pt[] = [[0.045 - g, 3.67 - g], [0.72 + g, 3.67 - g], [0.665 + g, 4.19 + g], [0.045 - g, 4.19 + g]];
        return s > 0 ? q : q.map(([l, y]): Pt => [-l, y]).reverse();
      };
      glazed(m, n, toU(n, pane(0)), toU(n, pane(0.018)), "black", true);
    }
  });
  m.scope("blinds", () => {
    for (const s of [1, -1]) {
      patch(m, n, "black", toU(n, rounded(s > 0 ? [0.07, 0.71] : [-0.71, -0.07], [2.97, 3.15], 0.015, 0.015, 1)), 0.008);
      letter(m, n, "lettering", "RESERVED", s * 0.39, 3.015, 0.09, 0.012);
    }
  });
  // the name it ran under, seen on one end only
  if (n.s.e > 0) m.scope("name", () => letter(m, n, "gold", "PHILLIP R THORPE", 0, 2.74, 0.09, 0.004));
  m.scope("fleet number", () => letter(m, n, "black", "717", 0.6, 1.32, 0.12, 0.004));
  m.scope("badge", () => {
    const pts: Pt[] = [[-0.085, 0.07], [-0.06, -0.02], [0, -0.13], [0.06, -0.02], [0.085, 0.07], [0, 0.1]];
    n.plate("frameSilver", 0, 1.57, pts, 0.03, 0.09);
  });
  m.scope("lamps", () => {
    for (const s of [1, -1]) {
      n.plate("body", s * 0.6, 1.13, disc(0.145, 9), 0.075, 0.14);
      n.plate("frameSilver", s * 0.6, 1.13, disc(0.125, 9), 0.082, 0.02);
      n.plate("lampHead", s * 0.6, 1.13, disc(0.105, 9), 0.088, 0.02);
      n.plate("body", s * 0.6, 0.85, disc(0.1, 8), 0.055, 0.12);
      n.plate("lampRed", s * 0.6, 0.85, disc(0.075, 8), 0.062, 0.02);
    }
  });
  underside(m, n);
}

/** The green skirt's back edge leans forward to its foot, ahead of the bogie. */
const skirtEnd = (y: number): number => 1.5 + (y - FLOOR) * 0.8;
const CUT = 0.74;

/** The skirt closed behind: its foot, the leaning bulkhead ahead of the bogie, the ceiling over it back to the join. */
function underside(m: MeshBuilder, n: CabNose): void {
  const X = (d: number): number => n.s.e * (n.s.xTip - d);
  const hw = HW;
  const rim = [-2, -1.75, -1.5, -1.25, -1, 0, 1, 1.25, 1.5, 1.75, 2].map((u) => n.at(u, FLOOR).p);
  const [a, b, c] = [X(skirtEnd(FLOOR)), X(skirtEnd(CUT)), X(JOIN)];
  const foot: Vec3[] = [...rim, [a, FLOOR, rim[rim.length - 1]![2] > 0 ? hw : -hw], [a, FLOOR, rim[0]![2] > 0 ? hw : -hw]];
  m.scope("underside", () => {
    m.facets("underframe", foot.slice(2).flatMap((p, i) => [foot[0]!, foot[i + 1]!, p]), [0, -1, 0]);
    m.facets("underframe", [[a, FLOOR, -hw], [a, FLOOR, hw], [b, CUT, hw], [a, FLOOR, -hw], [b, CUT, hw], [b, CUT, -hw]], [-n.s.e, -0.6, 0]);
    m.facets("underframe", [[b, CUT, -hw], [b, CUT, hw], [c, CUT, hw], [b, CUT, -hw], [c, CUT, hw], [c, CUT, -hw]], [0, -1, 0]);
  });
}

const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: 1.8, profile: PROFILE, corner: CORNER, cornerDepth: CORNER_DEPTH, bulge: VEE,
  // straight halves meeting in the vee's edge, where `bulge` alone would bow
  reshape: (lat, y, d) => {
    const a = halfAt(y) - Math.min(edgeAt(CORNER, y), halfAt(y) * 0.98);
    const t = lat / a;
    return t < 1 ? d + VEE * (t - t * t) : d;
  },
  cols: [1, 4, 1, 1], tolerance: 0.03, rows: PROFILE.slice(1, -1).map(([y]) => y),
  roofFrom: EAVE, panes: [], wheelCut: { d: JOIN - 0.001, y: FLOOR + 0.001 },
  layers: [
    { mat: NOSE_HOLE, name: "bogie opening", where: { side: true, y: [FLOOR, CUT] }, inside: (q) => q.y < CUT && q.d > skirtEnd(q.y) },
  ],
  fittings,
};

const END: BusFace = { face: FACE, bands: [[FLOOR, SKIRT, "body"], [SKIRT, BELT, "cream"], [BELT, EAVE, "body"]], roof: "body" };

// ---------------------------------------------------------------------------
// the sides

/** Metres from the nose of a place `d` from the end on the right hand of side `s`, or on its left hand. */
const onRight = (s: number, d: number): number => (s > 0 ? d : LENGTH - d);
const onLeft = (s: number, d: number): number => LENGTH - onRight(s, d);
const span = (f: (s: number, d: number) => number, s: number, [a, b]: readonly [number, number]): [number, number] => [Math.min(f(s, a), f(s, b)), Math.max(f(s, a), f(s, b))];

/** The upper deck's eight windows, evenly spaced about the middle. */
const UPPER_ROW: Pt[] = Array.from({ length: 8 }, (_, i): Pt => { const c = LENGTH / 2 + (i - 3.5) * 1.085; return [c - 0.485, c + 0.485]; });

function windows(s: 1 | -1): readonly TramWindow[] {
  const low = (u: [number, number]): TramWindow => ({ u, y: LOWER, frame: "black", fw: 0.02 });
  return [
    ...RIGHT.slice(1).map((d) => low(span(onRight, s, d))),
    ...LEFT.slice(1).map((d) => low(span(onLeft, s, d))),
    { u: span(onRight, s, PANEL), y: LOWER, frame: "line", mat: "body", fw: 0.012 },
    ...UPPER_ROW.map((u, i): TramWindow => ({ u, y: UPPER, frame: "black", fw: 0.015, ...([2, 5].includes(i) ? { sash: 3.83 } : {}) })),
  ];
}

/** Lettering flat on side `s`, centred at `u`, its foot at y. */
function sideText(k: TramCtx, s: number, mat: string, text: string, u: number, y: number, h: number, proud: number): void {
  const [w, gap] = [h * 0.6, h * 0.18];
  k.m.facets(mat, strokeText(text, -strokeWidth(text, w, gap) / 2, y, h, w, gap, false, h * 0.17).map(([a, b]): Vec3 => [k.X(u) + s * a, b, s * (halfAt(b) + proud)]), [0, 0, s]);
}

/** A curved glass in the roof's cove from u0 to u1: a dark rim and the pane on it, its ends rounded. */
function coveGlass(k: TramCtx, s: number, u0: number, u1: number): void {
  const strip = (mat: string, ys: readonly number[], g: number, proud: number): void => {
    for (let j = 0; j + 1 < ys.length; j++) {
      const inset = (i: number): number => g + (i === 0 || i === ys.length - 1 ? 0.07 : 0);
      const p = (u: number, i: number): Vec3 => {
        const y = ys[i]!;
        const [dz, dy] = [halfAt(y - 0.02) - halfAt(y + 0.02), 0.04];
        const l = Math.hypot(dz, dy);
        return [k.X(u), y + (dz / l) * proud, s * (halfAt(y) + (dy / l) * proud)];
      };
      const q = [p(u0 + inset(j), j), p(u1 - inset(j), j), p(u1 - inset(j + 1), j + 1), p(u0 + inset(j + 1), j + 1)];
      const [dz, dy] = [halfAt(ys[j]!) - halfAt(ys[j + 1]!), ys[j + 1]! - ys[j]!];
      const l = Math.hypot(dz, dy);
      k.m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, dz / l, (s * dy) / l]);
      if (mat !== "glass") continue;
      // its two ends, down to the skin
      const foot = (v: Vec3): Vec3 => [v[0], v[1] - (dz / l) * proud, v[2] - ((s * dy) / l) * proud];
      for (const [a, b, e] of [[q[0]!, q[3]!, 1], [q[1]!, q[2]!, -1]] as const) k.m.facets(mat, [a, b, foot(b), a, foot(b), foot(a)], [e, 0, 0]);
    }
  };
  strip("black", [4.265, 4.43, 4.6], 0, 0.006);
  strip("glass", [4.285, 4.43, 4.59], 0.03, 0.014);
}

/** A small box on side `s` from u0 to u1, its back (inside the skin) left out. */
function stud(k: TramCtx, mat: string, u0: number, u1: number, y0: number, y1: number, s: number, z0: number, z1: number): void {
  const p = (u: number, y: number, z: number): Vec3 => [k.X(u), y, s * z];
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3) => k.m.facets(mat, [a, b, c, a, c, d], n);
  quad(p(u0, y0, z1), p(u1, y0, z1), p(u1, y1, z1), p(u0, y1, z1), [0, 0, s]);
  quad(p(u0, y1, z0), p(u1, y1, z0), p(u1, y1, z1), p(u0, y1, z1), [0, 1, 0]);
  quad(p(u0, y0, z0), p(u1, y0, z0), p(u1, y0, z1), p(u0, y0, z1), [0, -1, 0]);
  for (const [u, n] of [[u0, 1], [u1, -1]] as const) quad(p(u, y0, z0), p(u, y1, z0), p(u, y1, z1), p(u, y0, z1), [n, 0, 0]);
}

function extras(k: TramCtx): void {
  const { m, X } = k;
  doorSills(k);
  // and under the leaves on the left
  block(m, "underframe", X(DOOR[1]), X(DOOR[0]), 0.39, 0.51, 0.07 - HW, 0.03 - HW);
  const box = (mat: string, u0: number, u1: number, y0: number, y1: number, s: number, z0: number, z1: number) => stud(k, mat, u0, u1, y0, y1, s, z0, z1);
  m.scope("roof windows", () => { for (const s of [1, -1]) for (const i of [0, 1, 2, 5, 6, 7]) coveGlass(k, s, UPPER_ROW[i]![0] - 0.01, UPPER_ROW[i]![1] + 0.01); });
  for (const s of [1, -1]) m.scope(s > 0 ? "right side fittings" : "left side fittings", () => {
    const groups = [span(onRight, s, [2.12, 5.62]), span(onLeft, s, [2.12, 5.4])];
    m.scope("gutters", () => {
      for (const [a, b] of groups) box("frameSilver", a, b, 2.49, 2.55, s, HW - 0.02, HW + 0.029);
      box("frameSilver", UPPER_ROW[0]![0], UPPER_ROW[7]![1], 4.185, 4.215, s, 1.03, 1.1);
    });
    m.scope("sashes", () => {
      for (const [a, b] of [span(onRight, s, RIGHT[2]!), span(onLeft, s, LEFT[2]!)]) box("black", a, b, 2.07, 2.1, s, HW, HW + 0.028);
    });
    m.scope("vents", () => {
      for (const [a, b] of groups) for (let i = 0; i < 6; i++) { const u = a + 0.28 + (i * (b - a - 0.56)) / 5; box("body", u - 0.09, u + 0.09, 2.62, 2.71, s, HW - 0.02, HW + 0.029); }
      for (const u of [5.86, 6.94]) box("body", u - 0.1, u + 0.1, 4.33, 4.41, s, 0.95, 1.05);
    });
    m.scope("handrails", () => {
      const pole = (u: number, y0: number, y1: number): void => {
        m.rod("steel", [X(u), y0, s * (HW + 0.013)], [X(u), y1, s * (HW + 0.013)], 0.016, 6);
      };
      pole(DOOR[0] - 0.07, 1.05, 2.05);
      pole(DOOR[1] + 0.07, 1.05, 2.05);
      pole((DOOR[0] + DOOR[1]) / 2, 0.36, 2.62);
    });
    m.scope("destination", () => {
      box("black", 5.98, 6.82, 2.85, 3.05, s, HW - 0.03, HW + 0.012);
      const [w, h] = [strokeWidth("PROMENADE", 0.6, 0.18), 0.1];
      sideText(k, s, "lettering", "PROMENADE", 6.4, 2.9, Math.min(h, 0.76 / w), 0.03);
    });
    m.scope("fleet number", () => sideText(k, s, "black", "717", onRight(s, 5.5), 1.32, 0.12, 0.004));
    m.scope("crests", () => {
      for (const u of [onRight(s, 3.45), onLeft(s, 3.2)]) {
        const oval = (mat: string, r: number, proud: number): void => {
          const ring = disc(r, 8).map(([a, b]): Vec3 => [X(u) + a, 1.12 + b * 1.6, s * (HW + proud)]);
          m.facets(mat, ring.slice(2).flatMap((q, i) => [ring[0]!, ring[i + 1]!, q]), [0, 0, s]);
        };
        oval("black", 0.1, 0.005);
        oval("gold", 0.055, 0.01);
      }
    });
  });
}

const NOSE: EndShape = {
  plan: [[0, 0.62], [0.35, 0.88], [0.9, 1]],
  top: [[0, 0], [0.7, 0.62], [1.1, 0.84], [2.1, 1]],
};

const COLORS: Record<string, string> = { body: "#1d6b36", cream: "#e6d5a8", line: "#14391f", skirt: "#1d6b36", upper: "#e6d5a8", roof: "#1d6b36", gold: "#c9a24a", lettering: "#f1efe6" };

/** The distant model's spec: the two window rows run into the ends, the cream bands in one. */
export function balloonFarSpec(): WorldTramSpec {
  const { section: _section, sideWindows: _windows, ...s } = balloonSpec();
  return { ...s, paint: [[BELT, "cream"], [3.1, "body"], [EAVE, "cream"]], windows: [BELT, 2.46], upper: [3.45, EAVE], screen: [BELT, 2.46], roofBoxes: [],
    // the bogies as two dark plates each: the triangles go to the paint on the ends
    trucks: bogies(1.45, 3.2, 9.6).map((t) => ({ ...t, shellLod: (m: MeshBuilder, x: number) => {
      for (const z of [1, -1]) m.facets("bogie", [[x - 1.2, 0.7, z], [x - 0.95, 0.06, z], [x + 0.95, 0.06, z], [x - 1.2, 0.7, z], [x + 0.95, 0.06, z], [x + 1.2, 0.7, z]], [0, 0, z]);
    } })),
  };
}

export function balloonSpec(): WorldTramSpec {
  return doubleDeck({
    sections: [LENGTH], width: 2 * HW, height: CROWN, front: "pcc", doubleEnded: true,
    doors: [DOOR],
    trucks: bogies(1.45, 3.2, 9.6).map((t, i) => ({ ...t, cut: i ? [2.05, 1.2] as const : [1.2, 2.05] as const })),
    collector: { kind: "diamond", at: LENGTH / 2, low: true },
    colors: COLORS,
    paint: [[1.48, "cream"], [1.51, "line"], [BELT, "cream"], [2.81, "body"], [3.08, "cream"], [3.5, "body"], [EAVE, "cream"]],
    // the raised middle of the roof under the pantograph
    roofBoxes: [[4.9, 7.9, 0.62, 0.05, "body", 0.4]],
    over: {
      floor: FLOOR, eave: EAVE, section: SECTION, sideWindows: windows,
      doorKind: "plug", doorSill: 0.42, doorTop: 2.44, doorPaint: "bands",
      doorLights: { y: [[1.72, 2.34]], inset: 0.07, round: 0.05, thin: true },
      faces: { front: END }, noCoupler: true, extra: extras,
      frontShape: NOSE, screen: [1.8, 2.5], sign: 0,
    },
  });
}
