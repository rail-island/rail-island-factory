// The body of the British Rail Class 37 (brClass37.ts), measured through the solved cameras of nine
// photographs of the class (assets/br-class-37/SOURCES.md, "Measured on photographs"): the arched section
// with sides leaning in and a round cantrail, the row of louvres in the cantrail over the engine room, the
// radiator window with its brace behind the -X cab, the deep door recess behind each cab, the ribbed roof
// hatches and the radiator fan. The two sides mirror each other: every opening stands at the same x on both
// but the cantrail louvres, five on the left side and six on the right. The cabs are brClass37Nose.ts.
//
// Metres, +X forward (the end away from the radiator), +Y up, +Z right, rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { lerpTable, rect, roundRect, surfacePanel, type Place } from "./czElectricKit.ts";
import { letters, wordWidth } from "./letters.ts";

type Pt = [number, number];

/** The form of the nose: headcode boxes at the corners, one centre panel, or the boxes taken off. */
export type NoseForm = "split" | "centre" | "flush";

export interface C37Livery {
  number: string;
  form: NoseForm;
  /** The nose end: a small yellow panel on the body colour, or all yellow back round the corners. */
  yellow: "panel" | "end";
  /** How far down the nose's side louvres reach at the -X (radiator) end and at the +X end. */
  louvreFoot: readonly [number, number];
  /** The buffer beam's cowl under the nose (cut away on later locomotives). */
  cowl: boolean;
  /** A miniature snowplough. */
  plough: boolean;
  /** The number under both cabs, or under the cab on the reader's left only. */
  numbers: "both" | "left";
  mark: "roundel" | "arrow" | "distribution";
}

/** The half width by height. The bottom tucks in; the cantrail and the roof are one curve. */
export const SECTION: Pt[] = [[1.1, 1.27], [1.2, 1.325], [1.5, 1.35], [1.62, 1.35], [2.6, 1.335], [3.0, 1.3], [3.2, 1.255], [3.37, 1.178], [3.5, 1.07], [3.65, 0.87], [3.8, 0.57], [3.88, 0.32], [3.93, 0.1]];
export const FOOT = 1.1, WAIST = 2.6, CANT = 3.37, CROWN = 3.93;
export const half = (y: number): number => lerpTable(SECTION, y);

/** The nose's tip, the door recess behind the cab, and where the cabs meet the straight body (below the waist, above it). */
export const TIP = 9.05, NOSE_BACK = 7.0, CAB_BACK = 6.3;
export const DOOR = { x: [5.66, 6.3], y: [1.62, CANT] } as const;
/** The door leaf stands this far from the centre line. */
const LEAF = 1.17;

/** The openings of the sides, the same x on both. */
export const RADIATOR = { x: [-5.43, -3.95], y: [1.8, 2.86] } as const;
export const TALL = { x: [4.83, 5.35], y: [1.61, 2.455] } as const;
export const PAIR = { x: [[-0.36, 0.53], [0.58, 1.46]], y: [2.32, 2.85] } as const;
export const LOWER = { x: [0.58, 1.46], y: [1.68, 2.21] } as const;
export const SIDE_WINDOWS: ReadonlyArray<{ x: readonly [number, number]; y: readonly [number, number] }> = [{ x: [4.81, 5.25], y: [2.51, 2.87] }, { x: [-1.88, -1.41], y: [2.46, 2.86] }];
/** The cantrail louvres' edges by side: the right side has one more, next to the +X cab. */
export const CANTRAIL = { right: [-0.35, 0.2, 1.32, 2.44, 3.57, 4.33, 5.42], left: [-0.46, 0.17, 1.3, 2.43, 3.57, 4.64], y: [3.04, 3.32] } as const;

export const wall = (s: number): Place => (x, y, d) => [x, y, s * (half(y) + d)];
/** Off the roof's own slope at side s. */
export const roofAt = (s: number): Place => (x, y, d) => {
  const k = (half(y - 0.015) - half(y + 0.015)) / 0.03, l = Math.hypot(1, k);
  return [x, y + (k / l) * d, s * (half(y) + d / l)];
};

/** A convex polygon cut to y0..y1. */
function slab(poly: readonly Pt[], y0: number, y1: number): Pt[] {
  let ring: Pt[] = [...poly];
  for (const [h, up] of [[y0, 1], [y1, -1]] as const) {
    const out: Pt[] = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!, b = ring[(i + 1) % ring.length]!, da = (a[1] - h) * up, db = (b[1] - h) * up;
      if (da >= 0) out.push(a);
      if (da >= 0 !== db >= 0) out.push([a[0] + ((b[0] - a[0]) * da) / (da - db), h]);
    }
    ring = out;
  }
  return ring;
}

/** A flat convex figure laid `d` off the side, cut where the section bends so that it follows the wall. */
export function lay(m: MeshBuilder, mat: string, s: number, polys: ReadonlyArray<readonly Pt[]>, d: number, roof = false): void {
  const at = roof ? roofAt(s) : wall(s), pts: Vec3[] = [];
  for (const q of polys)
    for (let i = 1; i < SECTION.length; i++) {
      const [a, b] = [SECTION[i - 1]![0], SECTION[i]![0]], p = slab(q, a, b).map(([x, y]) => at(x, y, d));
      if (p.length < 3) continue;
      for (let k = 1; k + 1 < p.length; k++) {
        const [u, v, w] = [p[0]!, p[k]!, p[k + 1]!];
        const nx = (v[1] - u[1]) * (w[2] - u[2]) - (v[2] - u[2]) * (w[1] - u[1]), ny = (v[2] - u[2]) * (w[0] - u[0]) - (v[0] - u[0]) * (w[2] - u[2]), nz = (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
        if (nx * nx + ny * ny + nz * nz > 1e-12) pts.push(u, v, w);
      }
    }
  m.facets(mat, pts, [0, 0.3, s]);
}

export const mirror = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** A louvred panel: a frame, the dark behind it and leaning slats, each foot standing off the wall. */
export function louvre(m: MeshBuilder, s: number, x0: number, x1: number, y0: number, y1: number, o: { mat: string; frame?: string; n: number; bar?: boolean }): void {
  const at = wall(s), t = 0.03;
  m.scope("behind", () => lay(m, "louvre", s, [rect(x0, y0, x1, y1) as Pt[]], 0.005));
  const slats: Vec3[] = [], p = (y1 - y0 - 0.02) / o.n;
  for (let i = 0; i < o.n; i++) {
    const a = y0 + 0.01 + i * p, b = a + p * 0.7, [q, r, u, v] = [at(x0 + 0.012, a, 0.017), at(x1 - 0.012, a, 0.017), at(x1 - 0.012, b, 0.008), at(x0 + 0.012, b, 0.008)];
    slats.push(q, r, u, q, u, v);
  }
  m.scope("slats", () => m.facets(o.mat, slats, [0, 0.4, s]));
  if (o.frame) {
    const f = o.frame;
    m.scope("rim", () => {
      for (const a of [x0 - t, x1]) surfacePanel(m, f, at, [0, 0, s], rect(a, y0 - t, a + t, y1 + t), 0, 0.026);
      lay(m, f, s, [rect(x0, y1, x1, y1 + t) as Pt[]], 0.01);
      surfacePanel(m, f, wall(s), [0, 0, s], rect(x0, y0 - t, x1, y0), 0, 0.026);
      if (o.bar) lay(m, f, s, [rect((x0 + x1) / 2 - 0.012, y0, (x0 + x1) / 2 + 0.012, y1) as Pt[]], 0.019);
    });
  }
}

/** Lettering on side s, centred at x, read from outside. */
export function word(m: MeshBuilder, mat: string, s: number, text: string, x: number, y: number, h: number, style: { width: number; weight: number; gap: number }): void {
  const w = wordWidth(text, h, style), at = wall(s);
  m.facets(mat, letters(text, x - (s * w) / 2, y, h, s < 0, style).map(([u, v]) => at(u, v, 0.007)), [0, 0, s]);
}

// --- the shell -----------------------------------------------------------------------

function shell(m: MeshBuilder): void {
  const quad = (mat: string, s: number, a: number, b: number, i: number) => {
    const [y0, w0] = SECTION[i - 1]!, [y1, w1] = SECTION[i]!;
    m.facets(mat, [[a, y0, s * w0], [b, y0, s * w0], [b, y1, s * w1], [a, y0, s * w0], [b, y1, s * w1], [a, y1, s * w1]], [0, (w0 - w1) / (y1 - y0), s]);
  };
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right wall" : "left wall", () => {
      for (let i = 1; i < SECTION.length; i++) {
        const y0 = SECTION[i - 1]![0], end = y0 < WAIST ? NOSE_BACK : CAB_BACK, mat = y0 < WAIST ? "body" : y0 < CANT ? "upper" : "roofPaint";
        m.scope(y0 < WAIST ? "side" : y0 < CANT ? "side top" : "roof", () => {
          if (y0 < DOOR.y[0] - 1e-6 || y0 >= CANT - 1e-6) { quad(mat, s, -end, end, i); return; }
          quad(mat, s, -DOOR.x[0], DOOR.x[0], i);
          if (end > DOOR.x[1]) for (const e of [-1, 1]) { const [a, b] = mirror(e, DOOR.x[1], end); quad(mat, s, a, b, i); }
        });
      }
    });
  m.scope("crown", () => m.cap("roofPaint", [[-CAB_BACK, -0.1], [-CAB_BACK, 0.1], [CAB_BACK, 0.1], [CAB_BACK, -0.1]], CROWN));
  m.scope("floor", () => m.cap("under", [[-NOSE_BACK, -1.27], [-NOSE_BACK, 1.27], [NOSE_BACK, 1.27], [NOSE_BACK, -1.27]], FOOT, false));
}

/** The deep recess behind a cab: the leaf with its round-cornered window, the step, the foothole and the rails. */
function doorway(m: MeshBuilder, s: number, e: number): void {
  const [a, b] = mirror(e, DOOR.x[0], DOOR.x[1]), [y0, y1] = DOOR.y, w = half(y1);
  const leaf: Place = (x, y, d) => [x, y, s * (LEAF + ((w - LEAF) * (y - y0)) / (y1 - y0) + d)], n: Vec3 = [0, 0, s];
  const flat = (mat: string, q: Ring, d: number) => { const p = q.map(([x, y]) => leaf(x, y, d)), t: Vec3[] = []; for (let i = 1; i + 1 < p.length; i++) t.push(p[0]!, p[i]!, p[i + 1]!); m.facets(mat, t, n); };
  m.scope("door", () => {
    flat("doorPaint", rect(a, y0, b, y1), 0);
    const [p, q] = mirror(e, 5.79, 6.13);
    flat("rubber", roundRect(p - 0.03, q + 0.03, 2.5, 3.21, 0.1, 3), 0.004);
    flat("glass", roundRect(p, q, 2.53, 3.18, 0.08, 3), 0.008);
    flat("rubber", rect(a, y0, a + 0.03, y1), 0.005);
    flat("rubber", rect(b - 0.03, y0, b, y1), 0.005);
  });
  m.scope("recess", () => {
    const side: Vec3[] = [];
    const ring = SECTION.filter(([y]) => y >= y0 - 1e-6 && y <= y1 + 1e-6);
    for (const x of [a, b]) {
      const pts: Vec3[] = [[x, y0, s * LEAF], ...ring.map(([y, z]): Vec3 => [x, y, s * z])];
      side.length = 0;
      for (let i = 1; i + 1 < pts.length; i++) side.push(pts[0]!, pts[i]!, pts[i + 1]!);
      m.facets("recess", side, [x === a ? 1 : -1, 0, 0]);
    }
    m.facets("recess", [[a, y0, s * LEAF], [b, y0, s * LEAF], [b, y0, s * half(y0)], [a, y0, s * LEAF], [b, y0, s * half(y0)], [a, y0, s * half(y0)]], [0, 1, 0]);
  });
  m.scope("step", () => {
    surfacePanel(m, "stepPlate", wall(s), n, rect(a, 1.38, b, 1.5), 0, 0.014);
    surfacePanel(m, "stepPlate", wall(s), n, rect(a, 1.5, b, 1.615), 0, 0.014);
    lay(m, "recess", s, [rect(a, 1.2, b, 1.365) as Pt[]], 0.006);
  });
  m.scope("handrails", () => {
    for (const x of [DOOR.x[0] - 0.045, DOOR.x[1] + 0.06]) {
      const at = wall(s), p = (y: number, d: number): Vec3 => at(e * x, y, d);
      m.rod("railWhite", p(1.72, 0.04), p(2.72, 0.04), 0.014, 6);
      for (const y of [1.74, 2.7]) m.rod("railWhite", p(y, -0.01), p(y, 0.04), 0.012, 4, false);
    }
  });
}

// --- the engine room -----------------------------------------------------------------

function pane(m: MeshBuilder, s: number, x: readonly [number, number], y: readonly [number, number]): void {
  m.scope("seal", () => lay(m, "rubber", s, [roundRect(x[0] - 0.03, x[1] + 0.03, y[0] - 0.03, y[1] + 0.03, 0.09, 3) as Pt[]], 0.005));
  m.scope("pane", () => lay(m, "glass", s, [roundRect(x[0], x[1], y[0], y[1], 0.07, 3) as Pt[]], 0.009));
}

function radiator(m: MeshBuilder, s: number): void {
  const [x0, x1] = RADIATOR.x, [y0, y1] = RADIATOR.y, at = wall(s), n: Vec3 = [0, 0, s];
  m.scope("radiator", () => {
    m.scope("behind", () => lay(m, "deep", s, [rect(x0, y0, x1, y1) as Pt[]], 0.004));
    m.scope("fins", () => lay(m, "fin", s, Array.from({ length: 19 }, (_, i) => { const x = x0 + 0.075 * (i + 1); return rect(x - 0.009, y0, x + 0.009, y1) as Pt[]; }), 0.012));
    m.scope("bars", () => {
      const mid = (x0 + x1) / 2, t = 0.03;
      lay(m, "bracePaint", s, [rect(mid - t, y0, mid + t, y1) as Pt[]], 0.02);
      // the brace leans toward the middle of the locomotive
      lay(m, "bracePaint", s, [[[mid - 0.42, y0], [mid - 0.34, y0], [x1 - 0.17, y1], [x1 - 0.25, y1]]], 0.026);
    });
    m.scope("rim", () => {
      surfacePanel(m, "bracePaint", at, n, rect(x0 - 0.03, y0 - 0.035, x1 + 0.03, y0), 0, 0.03);
      for (const [a, b] of [[x0 - 0.03, x0], [x1, x1 + 0.03]] as const) surfacePanel(m, "body", at, n, rect(a, y0, b, y1), 0, 0.02);
    });
  });
}

function cantrail(m: MeshBuilder, s: number): void {
  const xs: readonly number[] = s > 0 ? CANTRAIL.right : CANTRAIL.left, [y0, y1] = CANTRAIL.y, g = 0.055;
  m.scope("cantrail louvres", () => {
    const [x0, x1] = [xs[0]!, xs[xs.length - 1]!];
    // the pale rib between two louvres is the plate they are cut in
    m.scope("plate", () => lay(m, "ribPaint", s, [rect(x0 - 0.05, y0 - 0.03, x1 + 0.05, y1 + 0.03) as Pt[]], 0.004, true));
    for (let i = 1; i < xs.length; i++)
      m.scope("louvre", () => {
        const [a, b] = [xs[i - 1]! + (i > 1 ? g : 0), xs[i]! - (i + 1 < xs.length ? g : 0)];
        lay(m, "louvre", s, [rect(a, y0, b, y1) as Pt[]], 0.008, true);
        const at = roofAt(s), t: Vec3[] = [];
        for (let k = 0; k < 5; k++) { const y = y0 + 0.012 + (k * (y1 - y0 - 0.01)) / 5, [p, q, r, u] = [at(a + 0.02, y, 0.012), at(b - 0.02, y, 0.012), at(b - 0.02, y + 0.034, 0.011), at(a + 0.02, y + 0.034, 0.011)]; t.push(p, q, r, p, r, u); }
        m.facets("grille", t, [0, 0.5, s]);
      });
  });
}

function engineRoom(m: MeshBuilder, s: number): void {
  radiator(m, s);
  cantrail(m, s);
  m.scope("tall louvre", () => louvre(m, s, TALL.x[0], TALL.x[1], TALL.y[0], TALL.y[1], { mat: "slat", frame: "body", n: 12 }));
  m.scope("louvres", () => {
    for (const [a, b] of PAIR.x) m.scope("upper", () => louvre(m, s, a, b, PAIR.y[0], PAIR.y[1], { mat: "slat", n: 9 }));
    m.scope("lower", () => louvre(m, s, LOWER.x[0], LOWER.x[1], LOWER.y[0], LOWER.y[1], { mat: "slat", n: 9 }));
  });
  for (const w of SIDE_WINDOWS) m.scope("engine room pane", () => pane(m, s, w.x, w.y));
  m.scope("panel joints", () => {
    const line = (x: number, a: number, b: number) => rect(x - 0.005, a, x + 0.005, b) as Pt[];
    lay(m, "joint", s, [
      line(-0.93, 1.56, 2.86), line(-0.47, 1.56, 2.86), rect(-0.93, 2.855, -0.47, 2.865) as Pt[], rect(-0.93, 1.555, -0.47, 1.565) as Pt[],
      rect(-5.6, 1.393, 5.6, 1.403) as Pt[],
      line(3.62, 1.41, 3.0),
    ], 0.005);
  });
  m.scope("steps and slots", () => {
    lay(m, "recess", s, [
      rect(2.17, 1.46, 2.32, 1.7) as Pt[], rect(-2.32, 1.49, -2.17, 1.71) as Pt[],
      ...[[-1.18, 2.42], [-1.18, 1.95], [-0.27, 2.12], [-0.27, 1.77], [1.74, 1.63]].flatMap(([x, y]) => [rect(x! - 0.055, y! + 0.012, x! + 0.055, y! + 0.045) as Pt[], rect(x! - 0.055, y! - 0.045, x! + 0.055, y! - 0.012) as Pt[]]),
      rect(-0.88, 1.24, -0.52, 1.36) as Pt[], rect(3.48, 1.1, 3.8, 1.19) as Pt[], rect(-1.88, 1.1, -1.5, 1.24) as Pt[],
    ], 0.006);
  });
}

// --- the paint's marks ---------------------------------------------------------------

/** The British Rail double arrow, centred at (x, y), `h` high: two bars and the arrows' barbs, read alike on both sides. */
function doubleArrow(m: MeshBuilder, mat: string, s: number, x: number, y: number, h: number): void {
  // drawn on a 100 x 62 field: the upper bar's barb strikes up to the left, the lower one's down to the right
  const k = h / 62, P = (u: number, v: number): Pt => [x + s * (u - 50) * k, y + (v - 31) * k];
  const polys: Pt[][] = [
    [P(0, 36), P(100, 36), P(100, 45), P(0, 45)],
    [P(0, 17), P(100, 17), P(100, 26), P(0, 26)],
    [P(33, 62), P(20, 62), P(58, 36), P(71, 36)],
    [P(42, 26), P(29, 26), P(67, 0), P(80, 0)],
    [P(29, 26), P(42, 26), P(71, 36), P(58, 36)],
  ];
  lay(m, mat, s, polys.map((q) => (s > 0 ? q : [...q].reverse())), 0.007);
}

/** The 1956 roundel: the lion on red over a cream ring, two lettered bars. */
function roundel(m: MeshBuilder, s: number, x: number, y: number): void {
  const oval = (rx: number, ry: number, cy = y): Pt[] => ngon(14, 1, 0, 0, 0).map(([a, b]): Pt => [x + a * rx, cy + b * ry]);
  lay(m, "crestCream", s, [rect(x - 0.47, y - 0.085, x + 0.47, y + 0.085) as Pt[]], 0.006);
  const line = (a: number, b: number, v: number) => rect(x + a, v, x + b, v + 0.034) as Pt[];
  lay(m, "crestDark", s, [line(-0.44, -0.24, y + 0.018), line(-0.44, -0.24, y - 0.052), line(0.24, 0.44, y + 0.018), line(0.24, 0.44, y - 0.052)], 0.01);
  lay(m, "crestCream", s, [oval(0.22, 0.3)], 0.013);
  lay(m, "crestRed", s, [oval(0.185, 0.262)], 0.017);
  // the wheel below, the crown above it
  lay(m, "crestCream", s, [oval(0.11, 0.115, y - 0.13)], 0.021);
  lay(m, "crestRed", s, [oval(0.05, 0.052, y - 0.13)], 0.025);
  lay(m, "crestCream", s, [[[x - 0.08, y + 0.03], [x + 0.08, y + 0.03], [x + 0.11, y + 0.12], [x - 0.11, y + 0.12]], [[x - 0.07, y + 0.13], [x + 0.07, y + 0.13], [x + 0.03, y + 0.19], [x - 0.03, y + 0.19]]], 0.021);
}

/** Railfreight Distribution: a red block, before it a yellow one with two red diamonds. */
function distribution(m: MeshBuilder, s: number): void {
  // read alike from both sides, over the same stretch of the wall
  const c = -2.965, X = (u: number) => c + s * (u - c), box = (a: number, b: number, y0: number, y1: number) => rect(Math.min(X(a), X(b)), y0, Math.max(X(a), X(b)), y1) as Pt[];
  lay(m, "markRed", s, [box(-3.72, -2.72, 1.98, 2.94)], 0.005);
  lay(m, "markYellow", s, [box(-3.37, -2.21, 1.41, 2.6)], 0.009);
  const x = X(-2.79);
  lay(m, "markRed", s, [2.3025, 1.7075].map((y): Pt[] => [[x - 0.52, y], [x, y - 0.285], [x + 0.52, y], [x, y + 0.285]]), 0.013);
}

const DIGITS = { width: 0.56, weight: 0.15, gap: 0.14 };

function marks(m: MeshBuilder, l: C37Livery, s: number): void {
  m.scope("running number", () => {
    const [h, y, ink] = l.mark === "roundel" ? [0.16, 1.965, "white"] as const : l.mark === "arrow" ? [0.17, 2.03, "white"] as const : [0.175, 2.15, "numberInk"] as const;
    for (const e of [-1, 1]) if (l.numbers === "both" || e === -s) word(m, ink, s, l.number, e * 6.84, y, h, DIGITS);
    if (l.numbers === "both") for (const e of [-1, 1]) lay(m, "stepPlate", s, [rect(e * 6.75 - 0.14, 2.34, e * 6.75 + 0.14, 2.45) as Pt[]], 0.007);
  });
  m.scope("emblem", () => {
    if (l.mark === "roundel") roundel(m, s, 2.7, 2.08);
    else if (l.mark === "arrow") doubleArrow(m, "white", s, 2.95, 2.05, 0.42);
    else distribution(m, s);
  });
}

// --- the roof ------------------------------------------------------------------------

/** A band across the roof at x0..x1 from one side to the other, down to half height y0. */
function arc(m: MeshBuilder, mat: string, x0: number, x1: number, y0: number, d: number): void {
  for (const s of [-1, 1]) lay(m, mat, s, [rect(x0, y0, x1, CROWN) as Pt[]], d, true);
  m.cap(mat, [[x0, -0.1], [x0, 0.1], [x1, 0.1], [x1, -0.1]], CROWN + d);
}

/** The roof's height at z. */
const roofY = (z: number): number => {
  const a = Math.abs(z);
  for (let i = 1; i < SECTION.length; i++) { const [y0, w0] = SECTION[i - 1]!, [y1, w1] = SECTION[i]!; if (y0 >= CANT && a <= w0 && a >= w1) return y0 + ((w0 - a) / (w0 - w1)) * (y1 - y0); }
  return CROWN;
};

/** A raised rib over the roof's crown: its top and its two flanks. */
function rib(m: MeshBuilder, mat: string, x0: number, x1: number, h: number): void {
  const pts: Vec3[] = [];
  for (const y of [3.57, 3.65, 3.8, 3.88, CROWN]) pts.push([0, y, half(y)]);
  const run = [...pts, ...[...pts].reverse().map(([x, y, z]): Vec3 => [x, y, -z])];
  for (let i = 1; i < run.length; i++) {
    const [a, b] = [run[i - 1]!, run[i]!], up = (p: Vec3): Vec3 => { const l = Math.hypot(p[1] - 2.7, p[2]); return [0, p[1] + ((p[1] - 2.7) / l) * h, p[2] + (p[2] / l) * h]; };
    const [c, d] = [up(a), up(b)], at = (x: number, p: Vec3): Vec3 => [x, p[1], p[2]];
    m.facets(mat, [at(x0, c), at(x1, c), at(x1, d), at(x0, c), at(x1, d), at(x0, d)], [0, 1, (a[2] + b[2]) / 2]);
    if (i === 1 || i === run.length - 1) { const [p, q] = i === 1 ? [a, c] : [b, d]; m.facets(mat, [at(x0, p), at(x1, p), at(x1, q), at(x0, p), at(x1, q), at(x0, q)], [0, -1, p[2]]); }
    for (const [x, n] of [[x0, -1], [x1, 1]] as const) m.facets(mat, [at(x, a), at(x, b), at(x, d), at(x, a), at(x, d), at(x, c)], [n, 0, 0]);
  }
}

/** The radiator fan's centre and radius; the exhaust ports. */
export const FAN = { x: -4.55, r: 0.62 } as const;
export const EXHAUST = { x: 1.35, z: 0.3 } as const;

function roof(m: MeshBuilder): void {
  m.scope("seams", () => {
    for (const x of [-3.56, -2.52, 2.38, 3.34, 4.07, 4.88, 5.6]) arc(m, "roofDark", x - 0.014, x + 0.014, CANT + 0.02, 0.0015);
  });
  m.scope("gutter", () => { for (const s of [-1, 1]) surfacePanel(m, "gutter", wall(s), [0, 0, s], rect(-DOOR.x[0], CANT - 0.024, DOOR.x[0], CANT + 0.012), -0.02, 0.016); });
  m.scope("engine hatches", () => {
    // the hatches' long edges and the ribs across them, dark against the roof
    for (const s of [-1, 1]) lay(m, "roofDark", s, [rect(-2.5, 3.57, 2.3, 3.592) as Pt[]], 0.004, true);
    for (const x of [-2.3, -1.4, -0.5, 0.4, 1.95]) rib(m, "roofDark", x - 0.03, x + 0.03, 0.028);
  });
  m.scope("fan hatch", () => {
    for (const x of [-5.5, -3.66]) arc(m, "roofDark", x - 0.014, x + 0.014, 3.57, 0.002);
    for (const s of [-1, 1]) lay(m, "roofDark", s, [rect(-5.5, 3.57, -3.66, 3.588) as Pt[]], 0.004, true);
  });
  m.scope("radiator fan", () => {
    // the grille lies in the roof's own curve: discs cut in strips along x
    const at = (x: number, z: number, d: number): Vec3 => [x, roofY(z) + d, z];
    const disc = (mat: string, r: number, d: number, hub = false) => {
      const zs = [-1, -0.95, -0.78, -0.517, -0.161, 0.161, 0.517, 0.78, 0.95, 1].map((k) => k * (hub ? r : FAN.r)).filter((z) => Math.abs(z) <= r + 1e-9);
      const all = hub ? zs : [-r, ...zs.filter((z) => Math.abs(z) < r - 0.01), r], w = (z: number) => Math.sqrt(Math.max(0, r * r - z * z)), t: Vec3[] = [];
      for (let i = 1; i < all.length; i++) { const [a, b] = [all[i - 1]!, all[i]!], [p, q, u, v] = [at(FAN.x - w(a), a, d), at(FAN.x + w(a), a, d), at(FAN.x + w(b), b, d), at(FAN.x - w(b), b, d)]; if (w(a) > 1e-6) t.push(p, q, u); if (w(b) > 1e-6) t.push(p, u, v); }
      m.facets(mat, t, [0, 1, 0]);
    };
    disc("roofDark", FAN.r, 0.0015);
    m.scope("mesh", () => disc("deep", FAN.r - 0.05, 0.003));
    m.scope("guard", () => { disc("fin", 0.42, 0.006); disc("deep", 0.36, 0.008); disc("fin", 0.12, 0.01, true); });
  });
  m.scope("exhaust ports", () => {
    for (const z of [-EXHAUST.z, EXHAUST.z]) {
      block(m, "exhaust", EXHAUST.x - 0.24, EXHAUST.x + 0.24, 3.8, CROWN - 0.01, z - 0.09, z + 0.09);
      block(m, "deep", EXHAUST.x - 0.2, EXHAUST.x + 0.2, CROWN - 0.01, CROWN - 0.006, z - 0.055, z + 0.055);
      m.emit("smoke", [EXHAUST.x, CROWN + 0.04, z], 0.12);
    }
  });
}

export function brClass37Body(m: MeshBuilder, l: C37Livery): void {
  m.scope("shell", () => shell(m));
  m.scope("roof", () => roof(m));
  m.scope("sides", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        engineRoom(m, s);
        for (const e of [-1, 1]) m.scope(e > 0 ? "front doorway" : "rear doorway", () => doorway(m, s, e));
        marks(m, l, s);
      });
  });
}
