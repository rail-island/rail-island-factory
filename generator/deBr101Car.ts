// The DB 101 between its faces (deBr101.ts, deBr101Body.ts): the sides, the roof and the running gear.
// Positions from the cameras fitted over the photographs (assets/db-101/SOURCES.md). Everything turns
// about the vertical axis, so a side reads alike from its own viewpoint:
//
// - sides: smooth; the cab door 6.34 - 6.93 m (1.575 - 3.26 m) between rails at 6.30 and 7.04 m; ahead of it
//   the window from 7.10 m, its front edge slanting with the crease from 7.86 to 7.43 m, a bar at 7.64 m;
//   a drip moulding over both, turning down the crease; the skirt's joint at 1.06 m, its panels' joints,
//   the step openings at 1.19 and 0.82 m with a hung step below, the sockets' hatches;
// - roof: grey slopes between the cabs (5.94 m) in three sections, joints at 1.35 m; filter windows at
//   5.20 and 3.17 m toward one cab and at 5.30 m toward the other; over them lids up to 4.08 m ending at
//   5.03 m, where the pantographs stand on the open deck, knees inward (folded, the published 4.39 m is
//   the collector's height; the kit's linkage lies 0.08 m higher); a pair of red horns on each cab roof;
// - bogies 11.0 m apart, 2.65 m wheelbase, 1.25 m wheels with plain discs, half hidden by the skirt: under it
//   show the axle boxes with their links and springs, the cradle inboard of the bogie's middle, cable
//   loops and a guard arm reaching for the rail at either end.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rect, roundRect, singleArm, sweepZ, type Place } from "./czElectricKit.ts";
import { coil } from "./cd163.ts";
import { block, side } from "./vehicleParts.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import { CAB_X, CHIN, CREST, CREST_W, EAVES, FLOOR, FOOT, JOINT, NUMERALS, SHOULDER, SHOULDER_W, W, between, corners, creaseX, emblem, lay, outline, tube, type Emblem } from "./deBr101Body.ts";

/** The bogies' centres, half their wheelbase, the wheels' radius. */
export const BOGIE_X = 5.5;
export const HALF_BASE = 1.325;
export const WHEEL_R = 0.625;
/** The cab door; the cab window's rear edge, foot and head, its front edge at the foot and at the head. */
export const DOOR = { x: [6.345, 6.93], y: [1.575, 3.26] } as const;
export const WINDOW = { x: 7.1, y: [2.64, 3.265], front: [7.86, 7.432], bar: [7.615, 7.655] } as const;

const wall = (s: number): Place => (x, y, d) => [x, y, s * (W + d)];
const span = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
const mirrorX = (q: Ring): Ring => q.map(([x, y]): [number, number] => [-x, y]).reverse();
const towards = (e: number, q: Ring): Ring => (e > 0 ? q : mirrorX(q));

export interface SidePaint {
  /** The body's paint and its seams', the skirt's seams, the steel of the rails. */
  shade: string;
  skirtShade: string;
  /** Lettering: the running number's prefix, number and country, and their colour. */
  digits: string;
  number: string;
  /** The number's foot and height. */
  numberAt: readonly [y: number, h: number];
  emblem: Emblem;
  /** The red skirt line's start: the corner behind the crease is the body's colour (traffic red). */
  nose?: string;
  /** The Intercity's stripe with the emblem in it, and its big letters. */
  stripe?: string;
  word?: { text: string; mat: string };
}

/**
 * Closes the forward edges of a field lying d off side s near the crease at end k: seen along the side from
 * ahead, a field there stands against the sky. `q` runs as on the +x end, forward edges upward.
 */
function frontEdge(m: MeshBuilder, mat: string, s: number, k: number, q: Ring, d: number): void {
  const at = wall(s), pts: Vec3[] = [];
  q.forEach(([x, y], i) => {
    const [x1, y1] = q[(i + 1) % q.length]!;
    if (y1 - y < 1e-4) return;
    const c: readonly Vec3[] = [at(k * x, y, 0), at(k * x1, y1, 0), at(k * x1, y1, d), at(k * x, y, d)];
    pts.push(c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!);
  });
  m.facets(mat, pts, [k, 0, 0]);
}

/** The window's outline grown by g: the rear corners rounded, the front edge along the crease. */
function windowRing(g: number, x0: number, x1: number): Ring {
  const [y0, y1] = [WINDOW.y[0] - g, WINDOW.y[1] + g], a = x0 - g;
  const [fb, ft] = WINDOW.front, sl = (ft - fb) / (WINDOW.y[1] - WINDOW.y[0]);
  const front = (y: number): number => fb + sl * (y - WINDOW.y[0]) + g * 1.2;
  const r = 0.07;
  const out: Ring = [[a, y0 + r], [a + 0.3 * r, y0 + 0.3 * r], [a + r, y0]];
  if (x1 >= front(y0)) out.push([front(y0), y0]);
  else {
    const yc = WINDOW.y[0] + (x1 - g * 1.2 - fb) / sl;
    out.push([x1 - r, y0], [x1 - 0.3 * r, y0 + 0.3 * r], [x1, y0 + r], [x1, yc]);
  }
  out.push([front(y1 - 0.05), y1 - 0.05], [front(y1) - 0.05, y1], [a + r, y1], [a + 0.3 * r, y1 - 0.3 * r], [a, y1 - r]);
  return out;
}

/** The cab end k of side s: window, door, rails, steps. */
function cabSide(m: MeshBuilder, s: number, k: number, p: SidePaint): void {
  const at = wall(s), n: Vec3 = [0, 0, s];
  m.scope("window", () => {
    m.scope("frame", () => { const q = windowRing(0.028, WINDOW.x, 9); lay(m, "rubber", at, n, [towards(k, q)], 0.006, []); frontEdge(m, "rubber", s, k, q, 0.006); });
    const [b0, b1] = WINDOW.bar, [fb, ft] = WINDOW.front, sl = (ft - fb) / (WINDOW.y[1] - WINDOW.y[0]);
    m.scope("panes", () => {
      const panes: readonly Ring[] = [windowRing(0, WINDOW.x, b0), [[b1, WINDOW.y[0]], [fb, WINDOW.y[0]], [b1, WINDOW.y[0] + (b1 - fb) / sl]]];
      lay(m, "glass", at, n, panes.map((q) => towards(k, q)), 0.011, []);
      for (const q of panes) frontEdge(m, "rubber", s, k, q, 0.011);
    });
  });
  const [d0, d1] = DOOR.x, [y0, y1] = DOOR.y;
  m.scope("door", () => {
    const [a, b] = span(k, d0, d1);
    m.scope("seam", () => lay(m, p.shade, at, n, outline(a, b, y0, y1, 0.07, 0.014, 2), 0.004, []));
    m.scope("handles", () => {
      for (const [y, h] of [[2.3, 0.24], [1.84, 0.2]] as const) {
        block(m, "rail", ...span(k, 6.945, 6.985), y - h / 2, y + h / 2, ...side(s, W - 0.01, W + 0.025));
        block(m, "rail", ...span(k, 6.81, 6.95), y + h / 2 - 0.05, y + h / 2 - 0.015, ...side(s, W + 0.02, W + 0.045));
      }
    });
  });
  m.scope("handrails", () => {
    for (const x of [6.297, 7.04]) {
      const P = (y: number, d: number): Vec3 => [k * x, y, s * (W + d)];
      tube(m, "rail", [P(1.24, -0.005), P(1.24, 0.027), P(1.255, 0.042), P(2.785, 0.042), P(2.8, 0.027), P(2.8, -0.005)], 0.017, 5);
      m.scope("feet", () => lay(m, "rubber", at, n, [1.24, 2.8].map((y) => ngon(6, 0.035, 0, k * x, y)), 0.005, []));
    }
  });
  // the moulding over door and window, turned down along the crease
  m.scope("drip moulding", () => {
    block(m, p.shade, ...span(k, 6.25, 7.44), EAVES - 0.022, EAVES - 0.004, ...side(s, W - 0.01, W + 0.016));
    const q: Ring = [[creaseX(3.13) - 0.03, 3.13], [creaseX(3.13) - 0.008, 3.13], [7.432, EAVES - 0.022], [7.41, EAVES - 0.022]];
    lay(m, p.shade, at, n, [towards(k, q)], 0.0045, []);
    frontEdge(m, p.shade, s, k, q, 0.0045);
  });
  m.scope("steps", () => {
    const [a, b] = span(k, 6.415, 6.915);
    for (const [v0, v1] of [[1.19, 1.35], [0.82, 0.985]] as const) {
      lay(m, "hole", at, n, [roundRect(a, b, v0, v1, 0.045, 2)], 0.005, []);
      block(m, "steel", a + 0.02, b - 0.02, v0 + 0.015, v0 + 0.04, ...side(s, W - 0.01, W + 0.014));
    }
    // the lowest step hung under the skirt
    for (const x of [6.43, 6.885]) block(m, "stepIron", ...span(k, x, x + 0.025), 0.5, FOOT + 0.02, ...side(s, W - 0.05, W - 0.02));
    block(m, "stepIron", a, b, 0.485, 0.515, ...side(s, W - 0.14, W - 0.005));
  });
}

/** The skirt's joints, hatches and labels. */
function skirt(m: MeshBuilder, s: number, p: SidePaint): void {
  const at = wall(s), n: Vec3 = [0, 0, s];
  const t = 0.007;
  m.scope("joints", () => {
    const q: Ring[] = [rect(-8.21, JOINT - t, 8.21, JOINT + t)];
    for (const x of [3.8, 1.335, 5.735]) for (const k of [1, -1]) q.push(rect(k * x - t, FOOT + 0.005, k * x + t, JOINT - t));
    lay(m, p.skirtShade, at, n, q, 0.004, []);
  });
  m.scope("hatches", () => {
    for (const k of [1, -1])
      for (const [x0, x1, main] of [[7.745, 8.225, true], [2.735, 3.11, false]] as const) {
        const [a, b] = span(k, x0, x1), c = (a + b) / 2;
        block(m, p.skirtShade, a, a + 0.012, 0.645, JOINT, ...side(s, W - 0.04, W + 0.008));
        block(m, p.skirtShade, b - 0.012, b, 0.645, JOINT, ...side(s, W - 0.04, W + 0.008));
        lay(m, "hole", at, n, [rect(c - 0.1, 0.8, c + 0.1, JOINT - 0.012)], 0.005, []);
        lay(m, p.skirtShade, at, n, [ngon(10, 0.065, 0, c, 0.945)], 0.009, []);
        lay(m, "label", at, n, [ngon(6, 0.022, 0, c, 0.725), ...(main ? [rect(c - 0.02, 1.13, c + 0.02, 1.21)] : [rect(c - 0.02, 1.13, c + 0.02, 1.2)])], 0.005, []);
      }
    // the joint of the corner over the front hatch
    for (const k of [1, -1]) lay(m, p.skirtShade, at, n, [rect(k * 8.225 - t, JOINT + t, k * 8.225 + t, CHIN)], 0.004, []);
  });
  if (p.nose !== undefined) m.scope("red corner", () => {
    // the skirt's grey gives way to the corner fairing's red along a line that falls back to the foot
    const q: Ring = [[8.365, FOOT + 0.001], [8.47, FOOT + 0.001], [8.47, CHIN - 0.014], [8.468, CHIN - 0.014], [8.462, JOINT], [8.415, 0.79]];
    lay(m, p.nose!, at, n, [1, -1].map((k) => towards(k, q)), 0.003, [0.79, JOINT]);
  });
  m.scope("labels", () => {
    // the brake table and the small notes toward one end, the address plate toward the other (101 104)
    const r = (x0: number, x1: number, y0: number, y1: number): Ring => { const [a, b] = span(s, x0, x1); return rect(a, y0, b, y1); };
    const q: Ring[] = [r(3.26, 3.6, 1.3, 1.315), r(3.26, 3.5, 1.345, 1.36), r(3.66, 4.15, 1.318, 1.348), r(-5.35, -5.0, 1.34, 1.355), r(-5.35, -5.1, 1.3, 1.315), r(-3.6, -2.9, 1.34, 1.355)];
    for (const y of [1.34, 1.285, 1.23, 1.175]) for (const x of [4.62, 4.8, 5.02, 5.14]) q.push(r(x, x + 0.07, y, y + 0.014));
    lay(m, p.digits, at, n, q, 0.005, []);
  });
}

/** The numbers, the emblem, the Intercity's stripe and letters. */
function lettering(m: MeshBuilder, s: number, p: SidePaint): void {
  const at = wall(s), n: Vec3 = [0, 0, s];
  // the reader's u runs toward +x on the right side, -x on the left; (x, y) is a text's middle and foot
  const word = (mat: string, text: string, x: number, y: number, h: number, style: LetterStyle) => {
    const w = wordWidth(text, h, style);
    m.facets(mat, letters(text, x - (s * w) / 2, y, h, s < 0, style).map(([a, b]) => at(a, b, 0.007)), n);
  };
  m.scope("number", () => {
    const [y, h] = p.numberAt;
    const half = wordWidth(p.number, h, NUMERALS) / 2, k = h * 0.5;
    word(p.digits, p.number, s * 0.05, y, h, NUMERALS);
    word(p.digits, "91 80 6", s * (0.05 - half - 0.05 - wordWidth("91 80 6", k, NUMERALS) / 2), y, k, NUMERALS);
    word(p.digits, "D-DB", s * (0.05 + half + 0.05 + wordWidth("D-DB", k, NUMERALS) / 2), y, k, NUMERALS);
  });
  m.scope("end figures", () => { for (const k of [1, -1]) word(p.digits, k > 0 ? "1" : "2", k * 7.25, 1.225, 0.125, NUMERALS); });
  if (p.stripe === undefined) { emblem(m, at, n, p.emblem, 0, 2.13, 0.6, 0.42, [], s < 0); return; }
  m.scope("stripe", () => {
    // from crease to crease, broken by the emblem behind the door of the nearer cab (101 013)
    const [y0, y1] = [1.445, 1.72];
    const cut = 5.8, on = 5.12;
    lay(m, p.stripe!, at, n, [
      towards(-s, [[cut, y0], [creaseX(y0) - 0.004, y0], [creaseX(y1) - 0.004, y1], [cut, y1]]),
      towards(s, [[-on, y0], [creaseX(y0) - 0.004, y0], [creaseX(y1) - 0.004, y1], [-on, y1]]),
    ], 0.003, []);
    for (const k of [1, -1]) frontEdge(m, p.stripe!, s, k, [[7, y0], [creaseX(y0) - 0.004, y0], [creaseX(y1) - 0.004, y1], [7, y0 + 1e-5]], 0.003);
  });
  emblem(m, at, n, p.emblem, -s * 5.45, 1.582, 0.37, 0.275, [], s < 0);
  if (p.word) m.scope("word", () => word(p.word!.mat, p.word!.text, 0, 2.01, 0.85, { weight: 0.14, width: 0.8, gap: 0.2, slant: 0.09 }));
}

/** The two sides. */
export function sides(m: MeshBuilder, p: SidePaint): void {
  for (const s of [1, -1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      for (const k of [1, -1]) m.scope(k > 0 ? "front cab" : "rear cab", () => cabSide(m, s, k, p));
      m.scope("skirt", () => skirt(m, s, p));
      // the joint of the side sheet under the eaves
      m.scope("sheet joint", () => lay(m, p.shade, wall(s), [0, 0, s], [rect(-5.9, 3.15, 5.9, 3.158)], 0.003, []));
      m.scope("lettering", () => lettering(m, s, p));
    });
}

// --- the roof -----------------------------------------------------------------------

/** The sections of the grey roof: their joints, |x|; the lids' ends, |x|. */
const SECTION = 1.35;
export const LID_X = 5.03;
/** The filter windows' middles on the +z side (turned about on the other). */
export const FILTERS: readonly number[] = [5.2, 3.17, -5.3];
/** The pantographs: the base's middle (its hinge toward the cab), the base's top, the arms. */
export const PANTO = { x: 4.8, baseY: 4.06, lower: 1.95, upper: 2.05 } as const;

/** The slope of side s by x and the share t of its rise. */
const slope = (s: number): Place => (x, t, d) => {
  const rise = SHOULDER - EAVES, run = W - SHOULDER_W, l = Math.hypot(rise, run);
  return [x, EAVES + rise * t + (d * run) / l, s * (W - run * t + (d * rise) / l)];
};

function roofSide(m: MeshBuilder, s: number): void {
  const at = slope(s), n: Vec3 = [0, 0.5, s];
  m.scope("joints", () => {
    const q: Ring[] = [rect(-CAB_X, 0.0, CAB_X, 0.045)];
    for (const x of [-CAB_X + 0.012, -SECTION, SECTION, CAB_X - 0.012]) q.push(rect(x - 0.012, 0.045, x + 0.012, 0.99));
    lay(m, "hoodShade", at, n, q, 0.004, []);
  });
  m.scope("trims", () => {
    // the light edges of the three panels
    const q: Ring[] = [];
    for (const [a, b] of [[-CAB_X + 0.03, -SECTION - 0.02], [-SECTION + 0.02, SECTION - 0.02], [SECTION + 0.02, CAB_X - 0.03]] as const) q.push(rect(a, 0.05, b, 0.085), rect(a, 0.085, a + 0.03, 0.985), rect(b - 0.03, 0.085, b, 0.985));
    lay(m, "hoodLight", at, n, q, 0.005, []);
  });
  for (const [i, x0] of FILTERS.entries())
    m.scope(`filter ${i + 1}`, () => {
      const x = s * x0;
      lay(m, "hoodShade", at, n, between(rect(x - 0.69, 0.15, x + 0.69, 0.93), rect(x - 0.68, 0.17, x + 0.68, 0.915)), 0.004, []);
      lay(m, "hoodLight", at, n, [rect(x - 0.61, 0.34, x + 0.61, 0.87)], 0.008, []);
      lay(m, "louvre", at, n, [rect(x - 0.555, 0.405, x + 0.555, 0.815)], 0.013, []);
      lay(m, "mesh", at, n, [0.52, 0.61, 0.7].map((t) => rect(x - 0.54, t, x + 0.54, t + 0.018)), 0.017, []);
      lay(m, "hoodShade", at, n, [-0.48, -0.24, 0, 0.24, 0.48].map((u) => rect(x + u - 0.055, 0.23, x + u + 0.055, 0.265)), 0.006, []);
    });
}

/** The lids over the slopes, with the channel between them. */
function lids(m: MeshBuilder): void {
  const IN = 0.6, A = SHOULDER_W - 0.004;
  m.scope("flank", () => corners(m, "lid", [[[0, SHOULDER, A], [LID_X, SHOULDER, A], [LID_X, CREST, CREST_W], [0, CREST, CREST_W]]], [0, 0.8, 0.6]));
  m.scope("top", () => corners(m, "lid", [[[0, CREST, IN], [0, CREST, CREST_W], [LID_X, CREST, CREST_W], [LID_X, CREST, IN]]], [0, 1, 0]));
  m.scope("inner wall", () => corners(m, "deck", [[[0, SHOULDER, IN], [LID_X, SHOULDER, IN], [LID_X, CREST, IN], [0, CREST, IN]]], [0, 0, -1]));
  m.scope("ends", () => corners(m, "louvre", [[[LID_X, SHOULDER, IN], [LID_X, SHOULDER, A], [LID_X, CREST, CREST_W], [LID_X, CREST, IN]]], [1, 0, 0]));
  const rise = CREST - SHOULDER, run = A - CREST_W, l = Math.hypot(rise, run);
  for (const s of [1, -1])
    m.scope(s > 0 ? "right joints" : "left joints", () => {
      lay(m, "hoodShade", (x, t, d) => [x, SHOULDER + rise * t + (d * run) / l, s * (A - run * t + (d * rise) / l)], [0, 1, s * 0.6], [-SECTION, SECTION].map((x) => rect(x - 0.012, 0, x + 0.012, 1)), 0.004, []);
      lay(m, "hoodShade", (x, u, d) => [x, CREST + d, s * u], [0, 1, 0], [-SECTION, SECTION].map((x) => rect(x - 0.012, IN, x + 0.012, CREST_W)), 0.004, []);
    });
}

/** What stands on the deck and the cab roof at end e. */
function deckEnd(m: MeshBuilder, e: number): void {
  const at = (x: number, y: number, z: number): Vec3 => [e * x, y, e * z];
  const shed = (mat: string, x: number, z: number, y0: number, y1: number, r: number): void => coil(m, mat, e * x, e * z, y0, y1, r, 4, 6);
  m.scope("grilles", () => lay(m, "louvre", (x, z, d) => [x, SHOULDER + d, z], [0, 1, 0], [-0.28, 0.28].map((z): Ring => { const [a, b] = span(e, 2.9, 4.1); return rect(a, z - 0.24, b, z + 0.24); }), 0.006, []));
  m.scope("arresters", () => {
    // the pale arrester and the cable's end beside the cab roof
    for (const [z, mat] of [[0.86, "insulator"], [-0.86, "porcelain"]] as const) {
      shed(mat, 5.66, z, SHOULDER, 4.24, 0.075);
      m.rod("gearDark", at(5.66, 4.23, z), at(5.66, 4.29, z), 0.04, 6);
      const q: Vec3[] = [at(5.66, 4.27, z), at(5.5, 4.33, z * 0.82), at(5.3, 4.13, z * 0.5)];
      tube(m, "conductor", q, 0.014, 4);
    }
  });
  m.scope("spring", () => {
    // the raising gear beside the hinge (the pantograph's close-up)
    m.rod("gearDark", at(5.34, 4.17, -0.2), at(5.34, 4.17, 0.2), 0.1, 8);
    m.rod("damper", at(4.5, 4.15, 0.16), at(4.78, 4.15, 0.16), 0.032, 6);
    m.rod("gearDark", at(4.78, 4.15, 0.16), at(5.2, 4.16, 0.16), 0.04, 6);
  });
  m.scope("horns", () => {
    for (const z of [0.05, -0.21]) {
      const y = 4.17, x0 = 6.02, x1 = 6.44;
      m.rod("horn", at(x0, y, z), at(x0 + 0.07, y, z), 0.062, 8);
      m.rod("horn", at(x0 + 0.07, y, z), at(x1 - 0.14, y, z), 0.027, 6, false);
      const t = ngon(8, 0.027, 0, e * z, y), b = ngon(8, 0.08, 0, e * z, y), [p, q] = span(e, x1 - 0.15, x1);
      m.sweep("horn", "x", e > 0 ? t : b, p, e > 0 ? b : t, q);
      for (const x of [x0 + 0.1, x1 - 0.17]) m.rod("gearDark", at(x, 4.02, z), at(x, y, z), 0.016, 4, false);
    }
  });
}

/** The roof between the cabs: slopes, lids, the pantographs (the rear raised, the front folded), the roof line. */
export function roof(m: MeshBuilder): void {
  m.scope("slopes", () => corners(m, "hood", [[[0, EAVES, W], [CAB_X, EAVES, W], [CAB_X, SHOULDER, SHOULDER_W], [0, SHOULDER, SHOULDER_W]]], [0, 0.5, 1]));
  m.scope("deck", () => corners(m, "deck", [[[0, SHOULDER, 0], [CAB_X, SHOULDER, 0], [CAB_X, SHOULDER, SHOULDER_W], [0, SHOULDER, SHOULDER_W]]], [0, 1, 0]));
  for (const s of [1, -1]) m.scope(s > 0 ? "right slope" : "left slope", () => roofSide(m, s));
  m.scope("lids", () => lids(m));
  for (const e of [1, -1]) m.scope(e > 0 ? "front deck" : "rear deck", () => deckEnd(m, e));
  m.scope("pantographs", () => {
    for (const e of [1, -1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) coil(m, "insulatorRed", e * PANTO.x + dx, z, SHOULDER, PANTO.baseY - 0.002, 0.075, 2, 6);
        singleArm(m, { ownInsulators: true, xc: e * PANTO.x, roofY: SHOULDER, baseY: PANTO.baseY, h: e, raised: e < 0, lower: PANTO.lower, upper: PANTO.upper });
      });
  });
  m.scope("roof line", () => {
    for (const x of [-2.4, 0, 2.4]) coil(m, "insulator", x, 0.1, SHOULDER, 4.0, 0.06, 2, 6);
    m.rod("conductor", [-4.2, 4.02, 0.1], [4.2, 4.02, 0.1], 0.02, 5);
  });
}

// --- the running gear ---------------------------------------------------------------

function wheelset(m: MeshBuilder, x: number, ay: number): void {
  const axle = ngon(6, 0.09, 0, x, ay);
  m.sweep("tyre", "z", axle, -0.9, axle, 0.9);
  for (const s of [1, -1]) {
    sweepZ(m, "tyre", ngon(24, WHEEL_R, Math.PI / 24, x, ay), side(s, 0.665, 0.8));
    const at: Place = (u, v, d) => [u, v, s * (0.8 + d)];
    lay(m, "wheel", at, [0, 0, s], [ngon(18, WHEEL_R * 0.88, 0, x, ay)], 0.005, []);
    // the brake disc on the wheel
    lay(m, "disc", at, [0, 0, s], between(ngon(12, WHEEL_R * 0.72, 0, x, ay), ngon(12, WHEEL_R * 0.42, 0, x, ay)), 0.01, []);
  }
}

/** The bogie under end e; a point's x is given from the bogie's middle, outboard positive. */
function bogie(m: MeshBuilder, e: number): void {
  const ay = WHEEL_R * Math.cos(Math.PI / 24);
  const X = (o: number): number => e * (BOGIE_X + o);
  const xs = (a: number, b: number): [number, number] => span(e, BOGIE_X + a, BOGIE_X + b);
  const poly = (q: ReadonlyArray<readonly [number, number]>): Ring => towards(e, q.map(([o, y]): [number, number] => [BOGIE_X + o, y]));
  m.bogie(() => {
    for (const d of [-HALF_BASE, HALF_BASE]) m.scope("wheelset", () => wheelset(m, X(d), ay));
    m.scope("motors", () => {
      for (const d of [-0.68, 0.68]) { const q = ngon(10, 0.32, 0, X(d), ay + 0.06); m.sweep("bogie", "z", q, -0.62, q, 0.62); }
      block(m, "bogie", ...xs(-0.3, 0.3), 0.5, 1.02, -0.9, 0.9);
      for (const d of [-2.06, 2.06]) block(m, "bogie", ...xs(d - 0.07, d + 0.07), 0.66, 0.9, -1.0, 1.0);
    });
    for (const s of [1, -1])
      m.scope(s > 0 ? "right" : "left", () => {
        const P = (o: number, y: number, z: number): Vec3 => [X(o), y, s * z];
        m.scope("frame", () => {
          for (const k of [-1, 1]) {
            const q: ReadonlyArray<readonly [number, number]> = [[1.78, 0.96], [2.15, 0.8], [2.15, 1.0], [1.78, 1.12]];
            sweepZ(m, "bogieLight", poly(k > 0 ? q : q.map(([o, y]): [number, number] => [-o, y]).reverse()), side(s, 0.94, 1.12));
          }
          sweepZ(m, "bogieLight", poly([[-1.78, 0.96], [1.78, 0.96], [1.78, 1.12], [-1.78, 1.12]]), side(s, 0.94, 1.12));
          sweepZ(m, "bogieLight", poly([[-0.86, 0.96], [-0.62, 0.52], [0.62, 0.52], [0.86, 0.96]]), side(s, 0.94, 1.12));
        });
        m.scope("cradle", () => {
          // inboard of the bogie's middle: the frame's foot with the round end of the cross spring, a low cradle under it
          sweepZ(m, "bogieLight", poly([[-0.58, 0.34], [0.1, 0.34], [0.1, 0.74], [-0.58, 0.74]]), side(s, 1.1, 1.2));
          const at: Place = (x, y, d) => [x, y, s * (1.2 + d)];
          lay(m, "hole", at, [0, 0, s], [ngon(10, 0.145, 0, X(-0.2), 0.58)], 0.005, []);
          lay(m, "disc", at, [0, 0, s], [ngon(8, 0.075, 0, X(-0.2), 0.58)], 0.01, []);
          lay(m, "hole", at, [0, 0, s], [towards(e, [[BOGIE_X - 0.42, 0.37], [BOGIE_X - 0.06, 0.37], [BOGIE_X - 0.1, 0.43], [BOGIE_X - 0.38, 0.43]])], 0.005, []);
          sweepZ(m, "bogieLight", poly([[-0.5, 0.15], [0.02, 0.15], [0.02, 0.29], [-0.5, 0.29]]), side(s, 1.02, 1.22));
          sweepZ(m, "bogieLight", poly([[-0.62, 0.29], [0.14, 0.29], [0.14, 0.36], [-0.62, 0.36]]), side(s, 1.0, 1.23));
          m.rod("steel", P(-0.24, 0.3, 1.24), P(-0.24, 0.6, 1.24), 0.02, 4);
        });
        for (const d of [-HALF_BASE, HALF_BASE])
          m.scope(d > 0 ? "outer axle box" : "inner axle box", () => {
            const i = -Math.sign(d); // toward the bogie's middle
            const box: Ring = ([[-0.2, 0.44], [0.2, 0.44], [0.24, 0.6], [0.2, 0.82], [-0.2, 0.82], [-0.24, 0.6]] as Array<[number, number]>).map(([u, y]): [number, number] => [X(d) + u, y]);
            sweepZ(m, "bogie", box, side(s, 0.86, 1.1));
            sweepZ(m, "bogieLight", ngon(10, 0.15, 0, X(d), ay), side(s, 1.1, 1.17));
            lay(m, "steel", (x, y, q) => [x, y, s * (1.17 + q)], [0, 0, s], [ngon(6, 0.06, 0, X(d), ay)], 0.005, []);
            // the spring pots either side of the box, the link to the frame's foot, the upright damper
            for (const k of [-0.37, 0.37]) {
              block(m, "bogieLight", X(d) + k - 0.12, X(d) + k + 0.12, 0.47, 0.51, ...side(s, 0.9, 1.14));
              coil(m, "spring", X(d) + k, s * 1.02, 0.51, 0.962, 0.1, 2, 6);
            }
            m.rod("bogieLight", P(d + i * 0.18, 0.5, 1.13), P(d + i * 0.74, 0.6, 1.13), 0.042, 6);
            const o = d - i * 0.58;
            m.rod("damper", P(o, 0.4, 1.15), P(o, 0.68, 1.15), 0.045, 6);
            m.rod("steel", P(o, 0.66, 1.15), P(o, 0.9, 1.15), 0.024, 5, false);
            m.rod("bogieLight", P(o, 0.43, 1.13), P(d - i * 0.3, 0.49, 1.04), 0.03, 4, false);
            // the cable's loop hanging across the wheel
            const c: Vec3[] = [P(d + i * 0.3, 0.72, 1.24), P(d + i * 0.24, 0.5, 1.25), P(d + i * 0.05, 0.38, 1.25), P(d - i * 0.18, 0.46, 1.24), P(d - i * 0.22, 0.7, 1.22)];
            tube(m, "cable", c, 0.014, 4);
          });
        for (const k of [-1, 1])
          m.scope(k > 0 ? "outer guard arm" : "inner guard arm", () => {
            // down from the frame's end and forward to the rail (the bogie's close-up, 101 104)
            const piece = (q: ReadonlyArray<readonly [number, number]>): void => sweepZ(m, "bogieLight", poly(k > 0 ? q : q.map(([o, y]): [number, number] => [-o, y]).reverse()), side(s, 0.76, 0.86));
            piece([[2.1, 0.84], [2.12, 0.3], [2.25, 0.3], [2.27, 0.84]]);
            piece([[2.12, 0.3], [1.86, 0.17], [1.9, 0.08], [2.24, 0.2], [2.25, 0.3]]);
            m.rod("steel", P(k * 1.9, 0.12, 0.78), P(k * 1.72, 0.07, 0.74), 0.022, 5);
          });
      });
  });
}

/** The bogies, the transformer and the lockers between them. */
export function gear(m: MeshBuilder): void {
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e)); });
  m.scope("underframe", () => {
    m.scope("transformer", () => {
      const q: Ring = [[-1.35, 0.42], [-1.2, 0.3], [1.2, 0.3], [1.35, 0.42], [1.35, FLOOR], [-1.35, FLOOR]];
      m.sweep("tank", "z", q, -1.12, q, 1.12);
      for (const s of [1, -1])
        for (let i = -4; i <= 4; i++) block(m, "bogie", i * 0.27 - 0.03, i * 0.27 + 0.03, 0.44, 0.7, ...side(s, 1.11, 1.16));
    });
    for (const s of [1, -1])
      m.scope(s > 0 ? "right lockers" : "left lockers", () => {
        block(m, "locker", ...span(s, 1.5, 2.55), 0.46, FLOOR - 0.002, ...side(s, 0.5, 1.3));
        block(m, "locker", ...span(s, -2.3, -1.5), 0.5, FLOOR - 0.002, ...side(s, 0.5, 1.3));
        block(m, "bogie", ...span(s, 2.62, 2.95), 0.56, FLOOR - 0.002, ...side(s, 0.7, 1.2));
        const at: Place = (x, y, d) => [x, y, s * (1.3 + d)];
        lay(m, "hole", at, [0, 0, s], [rect(s * 2.02 - 0.008, 0.48, s * 2.02 + 0.008, 0.66), rect(s * -1.9 - 0.008, 0.52, s * -1.9 + 0.008, 0.66)], 0.004, []);
        m.rod("casing", [-2.9, 0.62, s * 1.34], [2.9, 0.62, s * 1.34], 0.022, 5);
      });
  });
}
