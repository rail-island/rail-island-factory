// China Railways' DF11 (Dongfeng 11), the 170 km/h Co-Co passenger diesel-electric that
// Qishuyan built from 1992 to 2005 (0001 - 0458 and 1898), drawn as DF11 0010 of the Beijing bureau's Beijing
// depot. Published: 21.25 m over the couplers, 20.15 m over the body, 3.304 m wide, 4.736 m high,
// bogie wheelbase 2 x 2.0 m, 1.05 m wheels, 138 t; the bogie centres are 11.8 m apart in every photograph measured.
//
// A cab at each end (cnDf11Cab.ts, where the cameras behind all measurements are described) and the running
// gear (cnDf11Gear.ts). Here: the machine room between the cabs, its windows, louvres and grilles, and
// the roof. No. 1 cab at +x, the radiator and its two louvres toward it. The two sides differ: the
// -z side (DF11 0377) has the pair of windows and the pair of grilles the other way round, no window in the
// No. 1 cab's door, and its roof vent at the other end. Lengths are 0.992 of the measured ones,
// like the cab's, widths 1.6 / 1.652.
//
// Metres, wheel contact at y = 0. See docs/models/china-locos.md "The DF11's body".

import type { MaterialSpec, Ring } from "./meshBuilder.ts";
import { MeshBuilder, ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { KIT_PALETTE, c, rect, roundRect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { boxLocoLod, type LocoSpec, type SideItem } from "./boxLocoKit.ts";
import { louvre, sideWall } from "./cnDf12Parts.ts";
import { DEPOT, emblem } from "./cnDf8b.ts";
import {
  DF11_CAB_EAVE, DF11_EAVE, DF11_FOOT, DF11_JOINT, DF11_LINES, DF11_NUMBER, DF11_PLAN, DF11_ROOF, DF11_STRIPE, DF11_W, DF11_Y0,
  df11DomeAt, df11CabFittings, df11CabShell, df11CabSide, df11RoofEnd, type Pt,
} from "./cnDf11Cab.ts";
import { DF11_COUPLER_Y, DF11_GEAR_PALETTE, DF11_HALF, DF11_PIVOT, df11Front, df11Underframe } from "./cnDf11Gear.ts";

export { DF11_NUMBER } from "./cnDf11Cab.ts";
/** Length over the coupler faces (21.25 m). */
export const DF11_LENGTH = 2 * DF11_HALF;
type Span = readonly [number, number];
const spanRect = ([a, b]: Span, y0: number, y1: number): Ring => rect(a, y0, b, y1);

const BLUE = "#0d2d86", CREAM = "#f0ead0", ROOF = "#8f9796";

const palette: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  ...DF11_GEAR_PALETTE,
  blue: c(BLUE, 0.45),
  // the thin line at the waist is darker than the panels
  line: c("#0a2266", 0.5),
  blueDark: c("#0b1c4c", 0.7),
  slatBlue: c("#1a3c8e", 0.55),
  slatLine: c("#0a2266", 0.55),
  slatCream: c("#e2dab9", 0.55),
  cream: c(CREAM, 0.5),
  creamDark: c("#9d9472", 0.7),
  barCream: c("#d8cfae", 0.5),
  roof: { color: ROOF, roughness: 0.7 },
  roofLight: { color: "#a3aaa8", roughness: 0.65 },
  lid: c("#5c5f5f", 0.75),
  roofDark: c("#35383a", 0.8),
  gutter: c("#4a4c49", 0.7),
  mesh: c("#6b5a45", 0.8),
  plate: c("#c9262b", 0.5),
  letter: c("#f1efe6", 0.5),
  rubber: c("#232524", 0.7),
  bezel: c("#4d5254", 0.6),
  ring: c("#2c3033", 0.55),
  lampHead: { color: "#dfe4e2", roughness: 0.2, lamp: { role: "head" } },
  lampBig: { color: "#98a29f", roughness: 0.15, lamp: { role: "head" } },
  lampRed: { color: "#6e1a20", roughness: 0.25, lamp: { role: "tail" } },
  rail: { color: "#8d8878", metallic: 0.3, roughness: 0.45 },
  wiperArm: c("#1d1f20", 0.7),
  exhaust: c("#2a2826", 0.9),
  horn: c("#3b3d3c", 0.6),
};

// ---------------------------------------------------------------------------
// The machine room's sides

const WINDOW_Y: Span = [2.798, 3.418];
/** The windows [x0, x1] of the +z and the -z side: one each behind the cab doors and between the radiator's louvres; the wide and the narrow one. */
const COMMON: readonly Span[] = [[-7.63, -7.18], [4.3, 4.9], [7.22, 7.67]];
export const DF11_WINDOWS: Readonly<Record<"right" | "left", readonly Span[]>> = {
  right: [...COMMON, [-2.21, -1.61], [-0.88, -0.42]],
  left: [...COMMON, [1.56, 2.16], [0.37, 0.83]],
};
/** The two brown mesh grilles beside them. */
export const DF11_GRILLES: Readonly<Record<"right" | "left", readonly Span[]>> = { right: [[0.05, 0.51], [1.42, 1.88]], left: [[-0.51, -0.05], [-1.88, -1.42]] };
const GRILLE_Y: Span = [2.977, 3.408];
/** The radiator room's two louvres and the three of the No. 2 end: pressed slats through both paint lines. */
export const DF11_LOUVRES: readonly Span[] = [[2.96, 4.08], [5.87, 6.99], [-6.94, -5.83], [-5.6, -4.5], [-4.27, -3.15]];
export const DF11_LOUVRE_Y: Span = [1.79, 3.42];
/** The three of the No. 2 end stand open above this height. */
const OPEN_FROM = 2.85;

const slatPaint = (u0: number, u1: number, y: number): ReadonlyArray<readonly [number, number, string]> =>
  [[u0, u1, y > DF11_LINES[2] ? "slatCream" : y > DF11_LINES[1] ? "slatLine" : y > DF11_LINES[0] ? "slatCream" : "slatBlue"]];

function roomSide(m: MeshBuilder, s: number): void {
  const pl: Place = (x, y, d) => [x, y, s * (DF11_W + d)];
  const n: Vec3 = [0, 0, s];
  const w = sideWall(s, DF11_W);
  const key = s > 0 ? "right" : "left";
  const put = (mat: string, polys: readonly Ring[], d: number): void => surfaceDecal(m, mat, pl, n, polys, d);
  const ring = (pts: ReadonlyArray<Pt>, e = 1): Ring => pts.map(([x, y]): [number, number] => [e * x, y]);
  m.scope("windows", () => {
    for (const [a, b] of DF11_WINDOWS[key]) {
      put("rubber", [roundRect(a, b, ...WINDOW_Y, 0.1, 2)], 0.006);
      put("glass", [roundRect(a + 0.035, b - 0.035, WINDOW_Y[0] + 0.035, WINDOW_Y[1] - 0.035, 0.075, 2)], 0.012);
    }
  });
  m.scope("grilles", () => {
    for (const [a, b] of DF11_GRILLES[key]) {
      put("creamDark", [rect(a, GRILLE_Y[0], b, GRILLE_Y[1])], 0.006);
      const mid = (a + b) / 2;
      for (const [p, q] of [[a + 0.03, mid - 0.018], [mid + 0.018, b - 0.03]] as const) {
        put("mesh", [rect(p, GRILLE_Y[0] + 0.03, q, GRILLE_Y[1] - 0.03)], 0.01);
        put("creamDark", [0.11, 0.18, 0.25, 0.32].map((h) => rect(p, GRILLE_Y[0] + h, q, GRILLE_Y[0] + h + 0.012)), 0.014);
      }
    }
  });
  m.scope("louvres", () => {
    const [y0, y1] = DF11_LOUVRE_Y, [l0, l1, l2] = DF11_LINES;
    for (const [i, [a, b]] of DF11_LOUVRES.entries())
      m.scope(`louvre ${i + 1}`, () => {
        louvre(m, w, a, b, y0, l0, 9, "blueDark", "blueDark", slatPaint, 0.2, 0.016, 0.006);
        louvre(m, w, a, b, l0, l1, 1, "creamDark", "creamDark", slatPaint, 0.2, 0.016, 0.006);
        louvre(m, w, a, b, l1, l2, 1, "blueDark", "blueDark", slatPaint, 0.2, 0.016, 0.006);
        if (i < 2) louvre(m, w, a, b, l2, y1, 9, "creamDark", "creamDark", slatPaint, 0.16, 0.016, 0.006);
        else {
          louvre(m, w, a, b, l2, OPEN_FROM, 2, "creamDark", "creamDark", slatPaint, 0.2, 0.016, 0.006);
          louvre(m, w, a, b, OPEN_FROM, y1, 7, "black", "black", slatPaint, 0.55, 0.03, 0.006);
        }
        // the door's own joint a hand's breadth outside, with its studs
        const [p, q] = [a - 0.07, b + 0.07];
        put("creamDark", [rect(p, l2, p + 0.01, 3.5), rect(q - 0.01, l2, q, 3.5), rect(p + 0.01, 3.49, q - 0.01, 3.5)], 0.005);
        put("blueDark", [rect(p, 1.73, p + 0.01, l0), rect(q - 0.01, 1.73, q, l0), rect(p + 0.01, 1.73, q - 0.01, 1.74)], 0.005);
        put("creamDark", [2.84, 3.37].flatMap((y) => [a - 0.035, b + 0.035].map((x): Ring => ngon(4, 0.018, 0, x, y))), 0.008);
      });
  });
  m.scope("markings", () => {
    const x0 = 0.015;
    put("letter", emblem(x0, 2.03, 0.42), 0.006);
    // "Jing ju Jing duan" (Beijing bureau, Beijing depot), read from the left as seen from outside
    const strokes: Ring[] = [];
    for (const [i, g] of [0, 1, 0, 3].entries())
      for (const [a, b, p, q] of DEPOT[g]!) {
        const X = (u: number): number => x0 + s * (-0.33 + i * 0.17 + u * 0.14), Y = (v: number): number => 1.745 + v * 0.165;
        const [xa, ya, xb, yb] = [X(a), Y(b), X(p), Y(q)], l = Math.hypot(xb - xa, yb - ya), h = 0.008;
        const [nx, ny] = [(-(yb - ya) / l) * h, ((xb - xa) / l) * h];
        strokes.push([[xa - nx, ya - ny], [xb - nx, yb - ny], [xb + nx, yb + ny], [xa + nx, ya + ny]]);
      }
    put("letter", strokes, 0.006);
    // the maker's plate under the cab at the viewer's left, the speed and the jacking marks beside it
    const e = -s;
    put("plate", [spanRect(side(e, 7.22, 7.72), 1.34, 1.535)], 0.006);
    put("letter", [1.45, 1.38].map((y): Ring => spanRect(side(e, 7.3, 7.64), y, y + 0.03)), 0.01);
    put("letter", [0, 1, 2, 3, 4, 5].map((i): Ring => spanRect(side(e, 6.8 + i * 0.068, 6.845 + i * 0.068), 1.212, 1.262)), 0.006);
    put("letter", [-6.35, -5.84, 5.84, 6.35].map((x): Ring => rect(x - 0.012, 1.215, x + 0.012, 1.3)), 0.006);
    for (const g of [-1, 1]) put("letter", [spanRect(side(g, 8.78, 8.9), 1.235, 1.262)], 0.006);
  });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "No. 1 cab door" : "No. 2 cab door", () => {
      const [a, b] = [8.27, 8.72], t = 0.012;
      const blind = s < 0 && e > 0;
      // the leaf's joint: cream above the lines, blue below them
      put("creamDark", [ring([[a - t, 2.72], [a, 2.72], [a, 3.45], [a - t, 3.45]], e), ring([[b, 2.72], [b + t, 2.72], [b + t, 3.45], [b, 3.45]], e), ring([[a - t, 3.45], [a, 3.45], [a + 0.08, 3.52], [a + 0.08, 3.532]], e), ring([[b, 3.45], [b + t, 3.45], [b - 0.08, 3.532], [b - 0.08, 3.52]], e), spanRect(side(e, a + 0.08, b - 0.08), 3.52, 3.532)], 0.005);
      put("blueDark", [ring([[a - t, 1.9], [a, 1.9], [a, 2.53], [a - t, 2.53]], e), ring([[b, 1.9], [b + t, 1.9], [b + t, 2.53], [b, 2.53]], e), ring([[a - t, 1.9], [a + 0.05, 1.84], [a + 0.05, 1.852], [a, 1.9]], e), ring([[b + t, 1.9], [b, 1.9], [b - 0.05, 1.852], [b - 0.05, 1.84]], e), spanRect(side(e, a + 0.05, b - 0.05), 1.84, 1.852)], 0.005);
      if (!blind) {
        put("rubber", [roundRect(...side(e, 8.3, 8.69), 2.735, 3.405, 0.09, 2)], 0.008);
        put("glass", [roundRect(...side(e, 8.33, 8.66), 2.765, 3.375, 0.07, 2)], 0.014);
      }
      put("rail", [spanRect(side(e, 8.64, 8.68), 2.44, 2.62)], 0.012);
      // the step cut into the skirt
      put("blueDark", [roundRect(...side(e, 8.26, 8.68), 1.375, 1.555, 0.06, 3)], 0.005);
      put("black", [roundRect(...side(e, 8.29, 8.65), 1.4, 1.53, 0.045, 3)], 0.01);
      m.scope("handrails", () => {
        for (const x of [8.185, 8.765]) {
          const p = (y: number, d: number): Vec3 => pl(e * x, y, d);
          m.rod("rail", p(1.42, 0.033), p(3.12, 0.033), 0.0155, 4);
          for (const y of [1.42, 3.08]) m.rod("rail", p(y, -0.005), p(y, 0.045), 0.022, 4);
        }
      });
    });
}

function room(m: MeshBuilder): void {
  const X = DF11_JOINT;
  const bands: ReadonlyArray<readonly [number, number, string]> = [[DF11_Y0, DF11_STRIPE[0], "blue"], [...DF11_STRIPE, "cream"], [DF11_STRIPE[1], DF11_LINES[0], "blue"], [DF11_LINES[0], DF11_LINES[1], "cream"], [DF11_LINES[1], DF11_LINES[2], "line"], [DF11_LINES[2], DF11_EAVE, "cream"]];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right wall" : "left wall", () => {
      const z = s * DF11_W;
      for (const [a, b, mat] of bands) m.facets(mat, [[-X, a, z], [X, a, z], [X, b, z], [-X, a, z], [X, b, z], [-X, b, z]], [0, 0, s]);
    });
  m.scope("roof", () => {
    const up = DF11_ROOF.map(([y, z]): [number, number] => [z, y]);
    const sec: Ring = [[-DF11_W, DF11_EAVE], [DF11_W, DF11_EAVE], ...up, ...up.slice(0, -1).reverse().map(([z, y]): [number, number] => [-z, y])];
    m.sweep("roof", "x", sec, -X, sec, X);
  });
  m.scope("floor", () => m.facets("gearDark", [[-X, DF11_Y0, -DF11_W], [X, DF11_Y0, -DF11_W], [X, DF11_Y0, DF11_W], [-X, DF11_Y0, -DF11_W], [X, DF11_Y0, DF11_W], [-X, DF11_Y0, DF11_W]], [0, -1, 0]));
  // the gutter, a step lower than the cab's drip edge
  m.scope("gutters", () => { for (const s of [-1, 1]) sweepZ(m, "gutter", rect(-X + 0.03, 3.535, X - 0.03, 3.572), side(s, DF11_W - 0.02, DF11_W + 0.035)); });
}

// ---------------------------------------------------------------------------
// The roof

/** The roof's skin on side s as its section unrolled: t metres up from the eave, d off it. */
const ARC: ReadonlyArray<readonly [number, number, number]> = (() => {
  const out: Array<readonly [number, number, number]> = [];
  let t = 0;
  for (let i = 0; i < DF11_ROOF.length; i++) {
    const [y, z] = DF11_ROOF[i]!;
    if (i > 0) t += Math.hypot(y - DF11_ROOF[i - 1]![0], z - DF11_ROOF[i - 1]![1]);
    out.push([t, y, z]);
  }
  return out;
})();
/** How far up the arc the height y lies. */
const arcAt = (y: number): number => { let i = 1; while (i < ARC.length - 1 && ARC[i]![1] < y) i++; const [t0, y0] = ARC[i - 1]!, [t1, y1] = ARC[i]!; return t0 + ((t1 - t0) * (y - y0)) / (y1 - y0); };
function onRoof(s: number, x: number, t: number, d: number): Vec3 {
  let i = 1;
  while (i < ARC.length - 1 && ARC[i]![0] < t) i++;
  const [t0, y0, z0] = ARC[i - 1]!, [t1, y1, z1] = ARC[i]!, k = (t - t0) / (t1 - t0), l = t1 - t0;
  return [x, y0 + (y1 - y0) * k + ((z0 - z1) / l) * d, s * (z0 + (z1 - z0) * k + ((y1 - y0) / l) * d)];
}

/** A louvre wrapped over the roof's shoulder: a dark ground and `k` slats leaning out downward. */
function roofLouvre(m: MeshBuilder, s: number, x0: number, x1: number, ta: number, tb: number, k: number, open: number, reach: number, ends = true): void {
  const n = (t: number): Vec3 => { const p = onRoof(s, 0, t, 0), q = onRoof(s, 0, t, 1); return [0, q[1] - p[1], q[2] - p[2]]; };
  const quad = (mat: string, t0: number, d0: number, t1: number, d1: number, dir: Vec3): void => {
    const q = [onRoof(s, x0, t0, d0), onRoof(s, x1, t0, d0), onRoof(s, x1, t1, d1), onRoof(s, x0, t1, d1)];
    m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], dir);
  };
  const cuts = [ta, ...ARC.map(([t]) => t).filter((t) => t > ta + 0.01 && t < tb - 0.01), tb];
  for (let i = 1; i < cuts.length; i++) quad("black", cuts[i - 1]!, 0.006, cuts[i]!, 0.006, n((cuts[i - 1]! + cuts[i]!) / 2));
  const h = (tb - ta) / k;
  for (let i = 0; i < k; i++) {
    const lo = ta + (i + open) * h, hi = ta + (i + 1) * h;
    quad("roofLight", lo, reach, hi, 0.012, n((lo + hi) / 2));
    quad("black", lo, 0.012, lo, reach, [0, -1, 0]);
    if (ends) for (const [x, g] of [[x0, -1], [x1, 1]] as const) m.facets("roofLight", [onRoof(s, x, lo, 0.012), onRoof(s, x, lo, reach), onRoof(s, x, hi, 0.012)], [g, 0, 0]);
  }
}

/** The -z side's vent near the No. 1 end lies on the dome over the cab door, ahead of the joint (0377, 0013). */
function cabVent(m: MeshBuilder): void {
  const xs = [8.28, 8.39, 8.5, 8.6], ys = [3.82, 3.87, 3.94, 4.01, 4.08, 4.15];
  const p = (x: number, y: number, d: number): Vec3 => { const q = df11DomeAt(x, y, -1); return [q[0] + d * 0.3, q[1] + d * 0.45, q[2] - d]; };
  const quad = (mat: string, y0: number, d0: number, y1: number, d1: number, n: Vec3): void => {
    m.facets(mat, xs.slice(1).flatMap((x1, i): Vec3[] => { const x0 = xs[i]!; return [p(x0, y0, d0), p(x1, y0, d0), p(x1, y1, d1), p(x0, y0, d0), p(x1, y1, d1), p(x0, y1, d1)]; }), n);
  };
  for (let i = 1; i < ys.length; i++) {
    const [a, b] = [ys[i - 1]!, ys[i]!], mid = a + (b - a) * 0.55;
    quad("black", a, 0.016, b, 0.016, [0, 0.5, -1]);
    quad("roofLight", mid, 0.028, b, 0.02, [0, 0.5, -1]);
    quad("black", mid, 0.016, mid, 0.028, [0, -1, 0]);
    for (const [x, g] of [[xs[0]!, -1], [xs[xs.length - 1]!, 1]] as const) m.facets("roofLight", [p(x, mid, 0.016), p(x, mid, 0.028), p(x, b, 0.02), p(x, a, -0.02), p(x, a, 0.016), p(x, b, 0.016), p(x, a, -0.02), p(x, b, 0.016), p(x, b, -0.02)], [g, 0, 0]);
  }
}

/** The radiator's louvre on both shoulders. */
export const DF11_RADIATOR: Span = [3.38, 5.38];
/** The small vents [x0, x1] of the two shoulders: one near the middle, one over a cab door. */
const VENTS: Readonly<Record<"right" | "left", readonly Span[]>> = { right: [[-7.97, -7.64], [-2.9, -2.58]], left: [[-3.22, -2.9]] };
/** The exhaust stacks, x from and to, and the height of their mouths. */
export const DF11_EXHAUSTS: readonly Span[] = [[-1.94, -1.5], [1.26, 1.74]];
export const DF11_EXHAUST_Y = 4.77;
/** The raised lids along the crown, and the hood over the radiator: [z, y]. */
const LID: Ring = [[-1.17, 4.22], [1.17, 4.22], [1.13, 4.31], [0.82, 4.45], [0.34, 4.535], [-0.34, 4.535], [-0.82, 4.45], [-1.13, 4.31]];
const HOOD: Ring = [[-1.16, 4.22], [1.16, 4.22], [1.12, 4.41], [0.8, 4.6], [0.34, 4.69], [-0.34, 4.69], [-0.8, 4.6], [-1.12, 4.41]];

function roofEquipment(m: MeshBuilder): void {
  m.scope("radiator louvres", () => {
    const [a, b] = DF11_RADIATOR;
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const [t0, t1] = [arcAt(3.66), arcAt(4.29)];
        roofLouvre(m, s, a, b, t0, t1, 11, 0.5, 0.045, false);
        for (const x of [a - 0.02, b + 0.02]) {
          const at = [t0, ...ARC.map(([t]) => t).filter((t) => t > t0 + 0.01 && t < t1 - 0.01), t1];
          for (let i = 1; i < at.length; i++) {
            const q = [onRoof(s, x - 0.02, at[i - 1]!, 0.05), onRoof(s, x + 0.02, at[i - 1]!, 0.05), onRoof(s, x + 0.02, at[i]!, 0.05), onRoof(s, x - 0.02, at[i]!, 0.05)];
            const p = onRoof(s, x, at[i - 1]!, 0), o = onRoof(s, x, at[i - 1]! + 0.001, -0.07);
            m.slab("roof", q, [0, o[1] - p[1], o[2] - p[2]]);
          }
        }
      });
  });
  m.scope("vents", () => { for (const s of [-1, 1]) for (const [a, b] of VENTS[s > 0 ? "right" : "left"]) roofLouvre(m, s, a, b, arcAt(3.72), arcAt(4.1), 5, 0.45, 0.025); cabVent(m); });
  m.scope("crown lids", () => {
    m.sweep("lid", "x", LID, -8.0, LID, 2.4);
    m.sweep("lid", "x", LID, 6.45, LID, 7.85);
    // both ends draw in over the domes, a dark edge round them
    const end = LID.map(([z, y]): [number, number] => [z * 0.78, y > 4.25 ? y - 0.01 : 4.2]);
    for (const [e, x] of [[1, 7.85], [-1, -8.0]] as const) m.sweep("lid", "x", LID, x, end, e * 8.32);
    const up = (dz: number, dy: number): Ring => LID.map(([z, y]): [number, number] => [z * dz, y > 4.25 ? y + dy : y - dy]);
    // the lids' joints and lifting loops
    for (const x of [-7.3, -3.4, -2.45, -1.2, 0.3, 1.05, 7.1]) m.sweep("roofDark", "x", up(1.006, 0.012), x - 0.014, up(1.006, 0.012), x + 0.014);
    for (const x of [-7.75, -2.95, 0.65, 7.35])
      for (const s of [-1, 1]) {
        const y = 4.4, z = s * 0.9;
        m.rod("roofDark", [x, y, z], [x + 0.03, y + 0.1, z], 0.013, 3, false);
        m.rod("roofDark", [x + 0.2, y, z], [x + 0.17, y + 0.1, z], 0.013, 3, false);
        m.rod("roofDark", [x + 0.02, y + 0.1, z], [x + 0.18, y + 0.1, z], 0.013, 3, false);
      }
    // the dark joint along both edges
    for (const s of [-1, 1]) block(m, "roofDark", -8.0, 7.85, 4.2, 4.245, ...side(s, 1.172, 1.2));
  });
  m.scope("brake resistor", () => {
    // the grid over the No. 2 end's machine room: a dark frame with cross bars
    block(m, "roofDark", -7.0, -3.65, 4.44, 4.56, -0.72, 0.72);
    for (let i = 0; i < 7; i++) block(m, "lid", -6.94 + i * 0.53, -6.86 + i * 0.53, 4.55, 4.59, -0.72, 0.72);
    for (const s of [-1, 1]) block(m, "lid", -7.02, -3.63, 4.47, 4.585, ...side(s, 0.7, 0.76));
  });
  m.scope("radiator hood", () => {
    const [a, b] = [3.6, 5.45];
    m.sweep("lid", "x", HOOD, a, HOOD, b);
    const foot = LID.map(([z, y]): [number, number] => [z * 0.998, y - 0.004]);
    m.sweep("lid", "x", foot, 2.4, HOOD, a, false);
    m.sweep("lid", "x", HOOD, b, foot, 6.45, false);
    const rim = HOOD.map(([z, y]): [number, number] => [z * 1.008, y > 4.25 ? y + 0.014 : y + 0.004]);
    for (const x of [a, (a + b) / 2, b]) m.sweep("roofDark", "x", rim, x - 0.016, rim, x + 0.016);
    // the fans' openings under mesh on top
    for (const x of [4.06, 5.0]) {
      m.prism("roofDark", ngon(16, 0.36, 0, x, 0), 4.6, 4.702);
      m.prism("lid", ngon(8, 0.09, 0, x, 0), 4.69, 4.712);
      for (const z of [-0.18, 0.18]) block(m, "lid", x - 0.31, x + 0.31, 4.7, 4.71, z - 0.012, z + 0.012);
    }
  });
  m.scope("exhausts", () => {
    for (const [a, b] of DF11_EXHAUSTS) {
      const x = (a + b) / 2, Y = DF11_EXHAUST_Y, hx = (b - a) / 2, hz = 0.36;
      m.emit("smoke", [x, Y, 0], 0.18);
      m.scope("exhaust", () => {
        const r = (k: number): Ring => [[x + hx * k, hz * k], [x + hx * k, -hz * k], [x - hx * k, -hz * k], [x - hx * k, hz * k]];
        m.loft("exhaust", r(0.94), 4.5, r(1), Y, false);
        m.loft("black", r(0.82), 4.64, r(0.82), 4.641);
        // the rim round the open mouth
        const q = (k: number, i: number): Vec3 => { const p = r(k)[i]!; return [p[0], Y, p[1]]; };
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4;
          m.facets("exhaust", [q(1, i), q(1, j), q(0.84, j), q(1, i), q(0.84, j), q(0.84, i)], [0, 1, 0]);
          const d = (k: number): Vec3 => { const p = r(0.84)[k]!; return [p[0], 4.64, p[1]]; };
          const nx = x - (q(0.84, i)[0] + q(0.84, j)[0]) / 2, nz = -(q(0.84, i)[2] + q(0.84, j)[2]) / 2;
          m.facets("black", [q(0.84, i), q(0.84, j), d(j), q(0.84, i), d(j), d(i)], [nx, 0, nz]);
        }
      });
    }
  });
  m.scope("silencers", () => {
    // the round one lying across before the No. 1 stack, the flat box behind the No. 2 one
    const r = ngon(10, 0.13, Math.PI / 10, 2.06, 4.58);
    m.sweep("lid", "z", r, -0.62, r, 0.62);
    block(m, "exhaust", -2.36, -1.98, 4.5, 4.62, -0.45, 0.45);
  });
}

// ---------------------------------------------------------------------------

/** The DF11 0010 as photographed in the 2010s: blue and cream, both cabs alike. */
export function buildDf11(): MeshBuilder {
  const m = new MeshBuilder(palette);
  m.scope("body", () => room(m));
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => roomSide(m, s));
  const cab = (): void => {
    m.scope("shell", () => df11CabShell(m));
    df11CabFittings(m);
    for (const g of [-1, 1]) m.scope(g > 0 ? "right side" : "left side", () => df11CabSide(m, g));
    m.scope("lower end", () => df11Front(m));
    df11RoofEnd(m);
  };
  m.scope("front cab", cab);
  m.scope("rear cab", () => m.turned(0, cab));
  m.scope("roof equipment", () => roofEquipment(m));
  m.scope("underframe", () => df11Underframe(m));
  return m;
}

// ---------------------------------------------------------------------------
// The distant model: the box locomotive kit's, from this body's own tables

export function df11Spec(): LocoSpec {
  const [l0] = DF11_LINES, d = 0.21;
  return {
    palette: { ...palette, frame: c("#2b2a28", 0.85), underframe: c("#626a6d", 0.7), bogie: c("#45474a", 0.8) },
    y0: DF11_FOOT,
    tip: [[DF11_FOOT, 9.72], [2.0, 10.075], [2.28, 10.075], [DF11_CAB_EAVE, 9.545], [4.05, 9.19], [4.45, 8.5]],
    hw: [[DF11_FOOT, DF11_W], [DF11_CAB_EAVE, DF11_W], [4.05, 1.437], [4.45, 0.75]],
    endPlan: (_y, w) => DF11_PLAN.filter((_, i) => i !== 2 && i !== 4).map(([z, b]): readonly [number, number] => [(z * w) / DF11_W, b]),
    corner: "end",
    side: [[DF11_FOOT, l0, "blue"], [l0, DF11_CAB_EAVE, "cream"], [DF11_CAB_EAVE, 5, "roof"]],
    end: [[DF11_FOOT, l0 - d, "blue"], [l0 - d, DF11_CAB_EAVE, "cream"], [DF11_CAB_EAVE, 5, "roof"]],
    roof: "roof",
    buffers: DF11_HALF,
    beam: 9.8,
    centreCoupler: DF11_COUPLER_Y,
    frame: { y0: 0.95, y1: DF11_FOOT, half: 9.7, hw: DF11_W - 0.15, mat: "frame" },
    bogies: [-DF11_PIVOT, DF11_PIVOT].map((xc) => ({ xc, axles: [-2, 0, 2], wheelR: 0.525, frameTop: 0.95 })),
    sideItems: [
      { kind: "window", name: "cab window", x: [8.9, 9.6], y: [2.78, 3.36], mirror: true },
      ...DF11_LOUVRES.slice(2).map(([a, b], i): SideItem => ({ kind: "window", name: `open louvre ${i + 1}`, x: [a, b], y: [OPEN_FROM, DF11_LOUVRE_Y[1]] })),
    ],
    endItems: [
      { kind: "window", name: "windscreen left", z: [0.06, 1.2], y: [2.78, 3.53] },
      { kind: "window", name: "windscreen right", z: [-1.2, -0.06], y: [2.78, 3.53] },
    ],
    roofItems: [
      { name: "radiator hood", x: [2.9, 6.0], w: [1.05, 0.6], y: [4.4, 4.68], mat: "lid" },
      { name: "crown lid", x: [-8.0, 2.4], w: [1.0, 0.6], y: [4.4, 4.53], mat: "lid" },
    ],
    underItems: [[-2.2, 2.2, 0.25, 0.95, 1.4]],
    number: DF11_NUMBER,
  };
}

/** The same locomotive for distant views (docs/models/lod.md). */
export function buildDf11Lod(): MeshBuilder {
  return boxLocoLod(df11Spec());
}
