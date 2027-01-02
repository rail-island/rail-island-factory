// The China Railways DF8B "Dongfeng 8B" (Qishuyan and Ziyang, 1997 on; some 1,200 built), the
// 100 km/h Co-Co diesel-electric freight locomotive, drawn as DF8B 5620 of the Beijing bureau's Fengtai depot.
// Published: 22.0 m over the couplers, frame 20.9 m, body 3.304 m wide, 4.736 m high, two
// three-axle bogies of 2 x 1.8 m on 12.0 m centres, 1.05 m wheels, 138 t, 3,100 kW.
//
// A cab at each end (cnDf8bCab.ts) and the DF8 family's running gear (cnDf8bGear.ts). Here: the
// machine room between the cabs, its louvres and windows, and the roof's equipment, measured
// through the cameras described in cnDf8bCab.ts on 5620 and 5458, whose sides are the same (within
// 4 cm of each other): body foot 1.15 m, red line 2.17 - 2.25, blue panel 2.32 - 3.40, eave 3.555. 5034
// is another sub-type (two square grilles, no slot windows, wider louvre gaps) and served for the roof
// seen from above and the running gear only; 0154 has the first cabs. No. 1 cab at -x. Every photograph shows
// the +z side; the other is drawn alike.
//
// Metres, wheel contact at y = 0. See docs/models/china-locos.md.

import type { MaterialSpec, Ring } from "./meshBuilder.ts";
import { MeshBuilder, ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { KIT_PALETTE, c, rect, roundRect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { boxLocoLod, type LocoSpec, type SideItem } from "./boxLocoKit.ts";
import { louvre, sideWall } from "./cnDf12Parts.ts";
import {
  DF8B_CREAM, DF8B_EAVE, DF8B_FOOT, DF8B_JOINT, DF8B_NUMBER, DF8B_PLAN, DF8B_ROOF, DF8B_W, DF8B_Y0,
  df8bCabFittings, df8bCabShell, type Pt,
} from "./cnDf8bCab.ts";
import { DF8B_COUPLER_Y, DF8B_GEAR_PALETTE, DF8B_HALF, DF8B_PIVOT, df8bFront, df8bUnderframe } from "./cnDf8bGear.ts";

export { DF8B_NUMBER } from "./cnDf8bCab.ts";
/** Length over the coupler faces (22.0 m). */
export const DF8B_LENGTH = 2 * DF8B_HALF;
type Span = readonly [number, number];

const BLUE = "#26499a", CREAM = "#f3e2b2", ROOF = "#8d8d88";

const palette: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  ...DF8B_GEAR_PALETTE,
  blue: c(BLUE, 0.5),
  blueDark: c("#152c62", 0.7),
  // the louvres' paint is dustier than the panels'
  slatBlue: c("#40588f", 0.6),
  slatCream: c("#e0ce9d", 0.6),
  slatRed: c("#a93038", 0.55),
  cream: c(CREAM, 0.5),
  creamDark: c("#a5976d", 0.7),
  gapCream: c("#5d5238", 0.8),
  red: c("#c8242e", 0.5),
  notice: c("#c23b32", 0.6),
  roof: { color: ROOF, roughness: 0.7 },
  roofLight: { color: "#9b9a94", roughness: 0.65 },
  roofDark: c("#45443f", 0.8),
  mesh: c("#5b4d42", 0.8),
  plate: c("#c8242a", 0.5),
  maker: c("#857f70", 0.6),
  rubber: c("#4c5049", 0.7),
  bezel: { color: "#8d9092", metallic: 0.3, roughness: 0.4 },
  lampHead: { color: "#cfd5d1", roughness: 0.2, lamp: { role: "head" } },
  lampRed: { color: "#7a2a2c", roughness: 0.25, lamp: { role: "tail" } },
  rail: { color: "#c9c5b4", metallic: 0.3, roughness: 0.4 },
  wiperArm: c("#3f3a34", 0.7),
  exhaust: c("#2a2826", 0.9),
  horn: c("#8f897b", 0.55),
  latch: c("#5e3a34", 0.6),
};

// ---------------------------------------------------------------------------
// The machine room's sides, x along the body (+ toward the No. 2, cooling, cab)

const RED: Span = [2.17, 2.25];
/** The blue panel with its leaning ends. */
const PANEL: ReadonlyArray<Pt> = [[-8.46, 2.317], [8.42, 2.317], [8.03, 3.397], [-8.1, 3.397]];
/** The cab blue's rear edge: x at the cream band and at the eave. */
const CAB_EDGE: Span = [9.19, 8.55];
/** The five windows [x0, x1, sill, head]. */
export const DF8B_WINDOWS: ReadonlyArray<readonly [number, number, number, number]> = [
  [-8.09, -7.61, 2.78, 3.4], [-5.01, -4.5, 2.845, 3.37], [-2.8, -2.35, 2.79, 3.41], [2.34, 2.8, 2.8, 3.41], [7.49, 7.95, 2.79, 3.4],
];
/** The six slot windows of the engine room, across the cream band and the red line. */
export const DF8B_SLOTS: readonly number[] = [-1.79, -1.07, -0.35, 0.365, 1.07, 1.76];
/** The electrical room's two louvres and the cooling room's three, from the sill of the cream band to the blue panel's top. */
export const DF8B_LOUVRES: ReadonlyArray<Span> = [[-7.36, -6.235], [-4.255, -3.15]];
export const DF8B_COOLING: ReadonlyArray<Span> = [[2.98, 4.3], [4.48, 5.78], [5.98, 7.28]];
export const DF8B_LOUVRE_Y: Span = [1.78, 3.39];
/** The cooling louvres stand open above this height. */
const OPEN_FROM = 2.855;

/** The slats' paint: the panel's, with the red line running on across them. */
function slatPaint(u0: number, u1: number, y: number): ReadonlyArray<readonly [number, number, string]> {
  return [[u0, u1, y > 2.3 ? "slatBlue" : y > RED[0] - 0.01 && y < RED[1] + 0.01 ? "slatRed" : "slatCream"]];
}

/** The China Railway emblem as 5620 carries it: a ring open at its foot with a knob on top, a rail's section in it. */
export function emblem(cu: number, y0: number, h: number): Ring[] {
  const out: Ring[] = [];
  const cy = y0 + h * 0.52, k = 14, rx = h * 0.42, ry = h * 0.43, t = 0.76;
  for (let i = 0; i < k; i++) {
    const [a, b] = [i, i + 1].map((j) => ((-55 + (290 * j) / k) * Math.PI) / 180);
    const p = (q: number, f: number): [number, number] => [cu + rx * f * Math.cos(q), cy + ry * f * Math.sin(q)];
    out.push([p(a!, 1), p(b!, 1), p(b!, t), p(a!, t)]);
  }
  const x = (f: number): number => cu + f * h;
  out.push([[x(-0.1), cy + ry * 0.96], [x(0.1), cy + ry * 0.96], [x(0.05), y0 + h], [x(-0.05), y0 + h]]);
  out.push(rect(x(-0.15), cy - h * 0.02, x(0.15), cy + h * 0.13), rect(x(-0.045), y0 + h * 0.08, x(0.045), cy - h * 0.02), rect(x(-0.27), y0, x(0.27), y0 + h * 0.08));
  return out;
}

// "Jing ju Feng duan" (Beijing bureau, Fengtai depot) under the emblem: strokes in a unit cell.
export const DEPOT: ReadonlyArray<ReadonlyArray<readonly [number, number, number, number]>> = [
  [[0.5, 1, 0.5, 0.82], [0, 0.8, 1, 0.8], [0.2, 0.62, 0.8, 0.62], [0.2, 0.4, 0.8, 0.4], [0.2, 0.62, 0.2, 0.4], [0.8, 0.62, 0.8, 0.4], [0.5, 0.4, 0.5, 0], [0.25, 0.28, 0.1, 0.06], [0.75, 0.28, 0.9, 0.06]],
  [[0.15, 0.95, 0.9, 0.95], [0.9, 0.95, 0.9, 0.72], [0.15, 0.72, 0.9, 0.72], [0.15, 0.95, 0.05, 0], [0.2, 0.52, 0.95, 0.52], [0.95, 0.52, 0.9, 0], [0.35, 0.34, 0.7, 0.34], [0.35, 0.12, 0.7, 0.12]],
  [[0.1, 0.85, 0.9, 0.85], [0.15, 0.6, 0.85, 0.6], [0, 0.35, 1, 0.35], [0.5, 1, 0.5, 0]],
  [[0.1, 0.9, 0.1, 0], [0.1, 0.9, 0.4, 0.95], [0.1, 0.6, 0.4, 0.6], [0, 0.25, 0.45, 0.35], [0.6, 0.95, 0.85, 0.95], [0.6, 0.95, 0.5, 0.6], [0.85, 0.95, 0.95, 0.62], [0.55, 0.48, 0.9, 0.48], [0.9, 0.48, 0.5, 0], [0.6, 0.35, 1, 0]],
];

function roomSide(m: MeshBuilder, s: number): void {
  const pl: Place = (x, y, d) => [x, y, s * (DF8B_W + d)];
  const n: Vec3 = [0, 0, s];
  const w = sideWall(s, DF8B_W);
  const put = (mat: string, polys: readonly Ring[], d: number): void => surfaceDecal(m, mat, pl, n, polys, d);
  const ring = (pts: ReadonlyArray<Pt>, e = 1): Ring => pts.map(([x, y]): [number, number] => [e * x, y]);
  m.scope("paint", () => {
    // the cream behind each cab door, leaning back with the panel's end
    for (const e of [-1, 1]) put("cream", [ring([[DF8B_JOINT - 0.02, DF8B_CREAM[1] - 0.01], [CAB_EDGE[0], DF8B_CREAM[1] - 0.01], [CAB_EDGE[1], DF8B_EAVE - 0.028], [DF8B_JOINT - 0.02, DF8B_EAVE - 0.028]], e)], 0.004);
    put("blue", [ring(PANEL)], 0.008);
    put("red", [rect(-8.52, RED[0], 8.48, RED[1])], 0.008);
  });
  m.scope("windows", () => {
    for (const [a, b, y0, y1] of DF8B_WINDOWS) {
      put("rubber", [roundRect(a, b, y0, y1, 0.13, 2)], 0.013);
      put("glass", [roundRect(a + 0.035, b - 0.035, y0 + 0.035, y1 - 0.035, 0.1, 2)], 0.018);
    }
  });
  m.scope("slot windows", () => {
    for (const x of DF8B_SLOTS) {
      // a pressed rim round a deep narrow pane, blue where it reaches into the blue panel
      const a = x - 0.16, b = x + 0.16, k = 0.06;
      put("slatBlue", [[[a, 2.317], [b, 2.317], [b, 2.47 - k], [b - k, 2.47], [a + k, 2.47], [a, 2.47 - k]]], 0.013);
      put("slatCream", [[[a, 2.317], [a, 1.89 + k], [a + k, 1.89], [b - k, 1.89], [b, 1.89 + k], [b, 2.317]]], 0.013);
      put("rubber", [roundRect(x - 0.12, x + 0.12, 1.945, 2.415, 0.06, 1)], 0.018);
      put("glass", [roundRect(x - 0.1, x + 0.1, 1.965, 2.395, 0.05, 1)], 0.023);
    }
  });
  m.scope("louvres", () => {
    const [y0, y1] = DF8B_LOUVRE_Y;
    const foot = (a: number, b: number): void => louvre(m, w, a, b, y0, PANEL[0]![1], 7, "gapCream", "gapCream", slatPaint, 0.22, 0.014, 0.013);
    for (const [a, b] of DF8B_LOUVRES) { foot(a, b); louvre(m, w, a, b, PANEL[0]![1], y1, 15, "blueDark", "blueDark", slatPaint, 0.2, 0.014, 0.013); }
    for (const [a, b] of DF8B_COOLING) {
      // the upper third stands open, black between seven tilted slats
      foot(a, b);
      louvre(m, w, a, b, PANEL[0]![1], OPEN_FROM, 7, "blueDark", "blueDark", slatPaint, 0.18, 0.014, 0.013);
      louvre(m, w, a, b, OPEN_FROM, y1, 7, "black", "black", slatPaint, 0.6, 0.026, 0.013);
    }
    // the louvre doors' edges run up to the eave
    const edges = [-7.42, -4.31, 2.92, 4.39, 5.88];
    put("blueDark", edges.map((x) => rect(x - 0.007, 2.32, x + 0.007, 3.5)), 0.012);
    put("creamDark", edges.map((x) => rect(x - 0.007, 1.75, x + 0.007, 2.165)), 0.012);
  });
  m.scope("markings", () => {
    put("white", emblem(-0.045, 2.55, 0.45), 0.013);
    const strokes: Ring[] = [];
    for (const [i, g] of DEPOT.entries())
      for (const [a, b, p, q] of g) {
        // read from the left as seen from outside
        const X = (u: number): number => -0.045 + s * (-0.31 + i * 0.165 + u * 0.125), Y = (v: number): number => 1.53 + v * 0.17;
        const [xa, ya, xb, yb] = [X(a), Y(b), X(p), Y(q)], l = Math.hypot(xb - xa, yb - ya), h = 0.0075;
        const [nx, ny] = [(-(yb - ya) / l) * h, ((xb - xa) / l) * h];
        strokes.push([[xa - nx, ya - ny], [xb - nx, yb - ny], [xb + nx, yb + ny], [xa + nx, ya + ny]]);
      }
    put("white", strokes, 0.005);
    put("maker", [rect(-7.94, 1.425, -7.48, 1.575)], 0.005);
    put("creamDark", [ngon(12, 0.13, 0, -2.68, 2.0)], 0.005);
    put("cream", [ngon(12, 0.117, 0, -2.68, 2.0)], 0.009);
  });
  m.scope("sill", () => {
    // the ballast plates' lower edge, stepping up before the cab steps
    put("blueDark", [rect(-8.14, 1.262, 8.14, 1.278), ...[-1, 1].map((e) => ring([[8.14, 1.262], [8.32, 1.345], [8.32, 1.361], [8.14, 1.278]], e)), ...[-1, 1].map((e) => ring([[8.32, 1.345], [8.42, 1.345], [8.42, 1.361], [8.32, 1.361]], e))], 0.005);
  });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "No. 2 cab door" : "No. 1 cab door", () => {
      const [a, b] = [8.62, 9.04], t = 0.012;
      put("creamDark", [rect(e > 0 ? a : -b, 1.82, e > 0 ? b : -a, 1.82 + t), ring([[a - t, 1.82], [a, 1.82], [a, 3.35], [a - t, 3.35]], e), ring([[b, 1.82], [b + t, 1.82], [b + t, 2.25], [b, 2.25]], e)], 0.009);
      put("blueDark", [ring([[b, 2.4], [b + t, 2.4], [b + t, 3.44], [b, 3.44]], e), ring([[8.63, 3.44], [b, 3.44], [b, 3.44 + t], [8.63, 3.44 + t]], e)], 0.009);
      put("black", [roundRect(...side(e, 8.74, 9.06), 1.365, 1.49, 0.045, 2)], 0.006);
      m.scope("handrails", () => {
        for (const x of [8.44, 9.1]) {
          const p = (y: number, d: number): Vec3 => pl(e * x, y, d);
          m.rod("rail", p(1.33, 0.03), p(3.46, 0.03), 0.0145, 5);
          for (const y of [1.33, 3.46]) m.rod("rail", p(y, -0.005), p(y, 0.043), 0.018, 4);
        }
      });
    });
}

function room(m: MeshBuilder): void {
  const X = DF8B_JOINT;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right wall" : "left wall", () => {
      const z = s * DF8B_W;
      for (const [a, b, mat] of [[DF8B_Y0, DF8B_CREAM[0], "blue"], [DF8B_CREAM[0], DF8B_EAVE, "cream"]] as const)
        m.facets(mat, [[-X, a, z], [X, a, z], [X, b, z], [-X, a, z], [X, b, z], [-X, b, z]], [0, 0, s]);
    });
  m.scope("roof", () => {
    const sec: Ring = [[-DF8B_W, DF8B_EAVE], [DF8B_W, DF8B_EAVE], ...DF8B_ROOF.map(([y, z]): [number, number] => [z, y]), ...DF8B_ROOF.slice(0, -1).reverse().map(([y, z]): [number, number] => [-z, y])];
    m.sweep("roof", "x", sec, -X, sec, X);
  });
  m.scope("floor", () => m.facets("gearDark", [[-X, DF8B_Y0, -DF8B_W], [X, DF8B_Y0, -DF8B_W], [X, DF8B_Y0, DF8B_W], [-X, DF8B_Y0, -DF8B_W], [X, DF8B_Y0, DF8B_W], [-X, DF8B_Y0, DF8B_W]], [0, -1, 0]));
  m.scope("gutters", () => { for (const s of [-1, 1]) sweepZ(m, "roofDark", rect(-8.56, 3.527, 8.56, 3.556), side(s, DF8B_W - 0.02, DF8B_W + 0.03)); });
}

// ---------------------------------------------------------------------------
// The roof

/** The roof's skin on side s as its section unrolled: t metres up from y = 3.575, d off it. */
const ARC: ReadonlyArray<readonly [number, number, number]> = (() => {
  const out: Array<readonly [number, number, number]> = [];
  let t = 0;
  for (let i = 0; i < DF8B_ROOF.length - 1; i++) {
    const [y, z] = DF8B_ROOF[i]!;
    if (i > 0) t += Math.hypot(y - DF8B_ROOF[i - 1]![0], z - DF8B_ROOF[i - 1]![1]);
    out.push([t, y, z]);
  }
  return out;
})();
const T_END = ARC[ARC.length - 1]![0];
function onRoof(s: number, x: number, t: number, d: number): Vec3 {
  let i = 1;
  while (i < ARC.length - 1 && ARC[i]![0] < t) i++;
  const [t0, y0, z0] = ARC[i - 1]!, [t1, y1, z1] = ARC[i]!, k = (t - t0) / (t1 - t0), l = t1 - t0;
  return [x, y0 + (y1 - y0) * k + ((z0 - z1) / l) * d, s * (z0 + (z1 - z0) * k + ((y1 - y0) / l) * d)];
}

/** A louvre wrapped over the roof's shoulder: a dark ground and `k` slats leaning out downward. */
function roofLouvre(m: MeshBuilder, s: number, x0: number, x1: number, ta: number, tb: number, k: number, open: number, reach: number): void {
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
  }
}

const ROOF_LOUVRE: Span = [-5.7, -3.77];
/** The exhaust stacks. */
const EXHAUSTS: readonly number[] = [-2.05, 1.35];
/** The two cooling fans, 1.6 m across. */
const FANS: readonly number[] = [3.5, 5.5];
/** The raised lids along the crown, and the high arched hood over the electrical room's louvre: [z, y]. */
const SPINE: Ring = [[-1.06, 4.325], [1.06, 4.325], [1.02, 4.385], [0.72, 4.45], [0.36, 4.485], [0, 4.495], [-0.36, 4.485], [-0.72, 4.45], [-1.02, 4.385]];
const HOOD: Ring = [[-1.13, 4.31], [1.13, 4.31], [1.1, 4.42], [0.84, 4.57], [0.44, 4.67], [0, 4.7], [-0.44, 4.67], [-0.84, 4.57], [-1.1, 4.42]];

function roofEquipment(m: MeshBuilder): void {
  m.scope("wrap-over louvres", () => {
    const [a, b] = ROOF_LOUVRE, c0 = (a + b) / 2;
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        for (const [x0, x1] of [[a, c0 - 0.03], [c0 + 0.03, b]] as const) roofLouvre(m, s, x0, x1, 0.02, T_END - 0.01, 13, 0.42, 0.05);
        // the curved ribs at its ends and middle
        for (const x of [a - 0.025, c0, b + 0.025]) {
          const at = [0.0, ...ARC.map(([t]) => t).slice(1, -1), T_END];
          for (let i = 1; i < at.length; i++) {
            const q = [onRoof(s, x - 0.028, at[i - 1]!, 0.046), onRoof(s, x + 0.028, at[i - 1]!, 0.046), onRoof(s, x + 0.028, at[i]!, 0.046), onRoof(s, x - 0.028, at[i]!, 0.046)];
            const p = onRoof(s, x, at[i - 1]!, 0), o = onRoof(s, x, at[i - 1]! + 0.001, -0.07);
            m.slab("roofLight", q, [0, o[1] - p[1], o[2] - p[2]]);
          }
        }
      });
  });
  m.scope("small louvres", () => { for (const s of [-1, 1]) roofLouvre(m, s, 2.38, 2.67, 0.1, 0.5, 6, 0.4, 0.03); });
  m.scope("crown lids", () => {
    m.sweep("roof", "x", SPINE, -8.05, SPINE, 2.35);
    m.sweep("roof", "x", SPINE, 6.65, SPINE, 8.05);
    // the lids' joints and lifting loops
    const lap = (x: number): void => {
      const up = SPINE.map(([z, y]): [number, number] => [z * 1.004, y > 4.33 ? y + 0.014 : y + 0.004]);
      m.sweep("roofDark", "x", up, x - 0.018, up, x + 0.018);
    };
    for (const x of [-7.7, -2.55, -1.55, -0.6, 0.35, 0.95, 1.85, 7.25]) lap(x);
    for (const x of [-7.1, 0.55])
      for (const s of [-1, 1]) {
        const y = 4.43, z = s * 0.72;
        m.rod("roofDark", [x, y, z], [x + 0.03, y + 0.09, z], 0.012, 3);
        m.rod("roofDark", [x + 0.24, y, z], [x + 0.21, y + 0.09, z], 0.012, 3);
        m.rod("roofDark", [x + 0.02, y + 0.09, z], [x + 0.22, y + 0.09, z], 0.012, 3);
      }
  });
  m.scope("arched hood", () => {
    const [a, b] = [-6.05, -3.95];
    m.sweep("roof", "x", HOOD, a, HOOD, b);
    // it falls away to the lids in a long slope at either end
    const foot = SPINE.map(([z, y]): [number, number] => [z * 1.012, y > 4.33 ? y + 0.004 : 4.312]);
    m.sweep("roof", "x", foot, -7.45, HOOD, a, false);
    m.sweep("roof", "x", HOOD, b, foot, -2.75, false);
    const rim = HOOD.map(([z, y]): [number, number] => [z * 1.012, y > 4.32 ? y + 0.016 : y + 0.004]);
    for (const x of [a, (a + b) / 2, b]) m.sweep("roofDark", "x", rim, x - 0.02, rim, x + 0.02);
  });
  m.scope("radiator well", () => {
    // an open frame over the cooling room: dark radiators and two fans between its side rails
    block(m, "roofDark", 2.3, 6.7, 4.3, 4.39, -0.96, 0.96);
    for (const s of [-1, 1]) block(m, "roof", 2.29, 6.71, 4.31, 4.47, ...side(s, 0.93, 1.06));
    for (const x of [2.36, 4.5, 6.6]) block(m, "roof", x - 0.05, x + 0.05, 4.38, 4.5, -0.93, 0.93);
    for (const x of FANS) {
      m.prism("black", ngon(18, 0.8, Math.PI / 18, x, 0), 4.38, 4.44);
      m.prism("roof", ngon(8, 0.16, 0, x, 0), 4.43, 4.5);
      for (let i = 0; i < 6; i++) {
        const t = (i * Math.PI) / 3, [cx, cz] = [Math.cos(t), Math.sin(t)];
        m.slab("gear", [[x + cx * 0.14 - cz * 0.06, 4.45, cz * 0.14 + cx * 0.06], [x + cx * 0.76 - cz * 0.15, 4.45, cz * 0.76 + cx * 0.15], [x + cx * 0.76 + cz * 0.15, 4.485, cz * 0.76 - cx * 0.15], [x + cx * 0.14 + cz * 0.06, 4.485, cz * 0.14 - cx * 0.06]], [0, -0.01, 0]);
      }
      for (const z of [-0.45, 0, 0.45]) block(m, "roofDark", x - 0.88, x + 0.88, 4.51, 4.525, z - 0.012, z + 0.012);
    }
    for (const x of [2.78, 4.5]) block(m, "exhaust", x - 0.28, x + 0.28, 4.49, 4.6, -0.42, 0.42);
  });
  m.scope("exhausts", () => {
    for (const x of EXHAUSTS) {
      m.emit("smoke", [x, 4.74, 0], 0.2);
      m.scope("exhaust", () => {
        block(m, "exhaust", x - 0.29, x + 0.29, 4.46, 4.72, -0.4, 0.4);
        block(m, "black", x - 0.23, x + 0.23, 4.719, 4.73, -0.34, 0.34);
      });
    }
  });
}

/** Behind the headlight: the square air conditioner with its mesh sides, and the horns and aerial ahead of it. */
function roofEnd(m: MeshBuilder): void {
  m.scope("air conditioner", () => {
    const [x0, x1, w] = [8.4, 9.18, 0.52];
    const sec: Ring = [[-w, 4.25], [w, 4.25], [w, 4.62], [w - 0.07, 4.7], [-w + 0.07, 4.7], [-w, 4.62]];
    m.sweep("roofLight", "x", sec, x0, sec, x1);
    for (const s of [-1, 1]) {
      const pl: Place = (x, y, d) => [x, y, s * (w + d)];
      surfaceDecal(m, "mesh", pl, [0, 0, s], [rect(x0 + 0.05, 4.4, x1 - 0.06, 4.585)], 0.004);
      surfaceDecal(m, "roofDark", pl, [0, 0, s], [4.44, 4.48, 4.52, 4.56].map((y) => rect(x0 + 0.05, y, x1 - 0.06, y + 0.012)), 0.008);
    }
    block(m, "roofDark", x0 - 0.02, x1 + 0.02, 4.33, 4.375, -w - 0.02, w + 0.02);
  });
  m.scope("horns", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.56, y = 4.47;
      // two trumpets back to back on one post
      const a = ngon(8, 0.028, 0, z, y), b = ngon(8, 0.082, 0, z, y);
      m.sweep("horn", "x", a, 9.36, b, 9.55, false);
      m.sweep("horn", "x", b, 9.12, a, 9.3, false);
      m.sweep("horn", "x", b, 9.545, b, 9.55);
      m.sweep("horn", "x", b, 9.115, b, 9.12);
      for (const [x, f] of [[9.555, 1], [9.11, -1]] as const) m.facets("black", ngon(8, 0.06, 0, z, y).flatMap((p, i, q): Vec3[] => { const k = q[(i + 1) % q.length]!; return [[x, y, z], [x, p[1], p[0]], [x, k[1], k[0]]]; }), [f, 0, 0]);
      block(m, "horn", 9.27, 9.39, 4.26, y + 0.05, z - 0.055, z + 0.055);
    }
  });
  m.scope("aerial", () => {
    m.rod("roofDark", [9.3, 4.28, -0.86], [9.3, 4.38, -0.86], 0.05, 6);
    m.rod("horn", [9.3, 4.38, -0.86], [9.3, 4.62, -0.86], 0.027, 6);
  });
}

// ---------------------------------------------------------------------------

/** The DF8B. */
export function buildDf8b(): MeshBuilder {
  const m = new MeshBuilder(palette);
  m.scope("body", () => room(m));
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => roomSide(m, s));
  const cab = (): void => {
    m.scope("shell", () => df8bCabShell(m));
    df8bCabFittings(m);
    m.scope("lower end", () => df8bFront(m));
    roofEnd(m);
  };
  m.scope("front cab", cab);
  m.scope("rear cab", () => m.turned(0, cab));
  m.scope("roof equipment", () => roofEquipment(m));
  m.scope("underframe", () => df8bUnderframe(m));
  return m;
}

// ---------------------------------------------------------------------------
// The distant model: the box locomotive kit's, from this body's own tables

export function df8bSpec(): LocoSpec {
  const [c0, c1] = DF8B_CREAM;
  return {
    palette: { ...palette, frame: c("#34332f", 0.85), underframe: c("#8c9088", 0.7), bogie: c("#5d5b52", 0.8) },
    y0: DF8B_FOOT,
    tip: [[DF8B_FOOT, 10.13], [c1, 10.45], [2.34, 10.45], [DF8B_EAVE, 10.15], [4.1, 9.95], [4.4, 9.1]],
    hw: [[DF8B_FOOT, DF8B_W], [DF8B_EAVE, DF8B_W], [4.1, 1.42], [4.4, 0.9]],
    endPlan: (_y, w) => DF8B_PLAN.filter((_, i) => i !== 2 && i !== 4).map(([z, b]): readonly [number, number] => [(z * w) / DF8B_W, b]),
    corner: "end",
    side: [[DF8B_FOOT, c0, "blue"], [c0, 2.317, "cream"], [2.317, 3.397, "blue"], [3.397, DF8B_EAVE, "cream"], [DF8B_EAVE, 5, "roof"]],
    end: [[DF8B_FOOT, c0, "blue"], [c0, c1, "cream"], [c1, DF8B_EAVE, "blue"], [DF8B_EAVE, 5, "roof"]],
    roof: "roof",
    buffers: DF8B_HALF,
    beam: 10.1,
    centreCoupler: DF8B_COUPLER_Y,
    frame: { y0: 0.95, y1: DF8B_FOOT, half: 10.0, hw: DF8B_W - 0.15, mat: "frame" },
    bogies: [-DF8B_PIVOT, DF8B_PIVOT].map((xc) => ({ xc, axles: [-1.8, 0, 1.8], wheelR: 0.525, frameTop: 0.92 })),
    sideItems: [
      { kind: "window", name: "cab window", x: [9.3, 9.95], y: [2.75, 3.45], mirror: true },
      ...DF8B_COOLING.map(([a, b], i): SideItem => ({ kind: "window", name: `open louvre ${i + 1}`, x: [a, b], y: [OPEN_FROM, DF8B_LOUVRE_Y[1]] })),
    ],
    endItems: [
      { kind: "window", name: "windscreen left", z: [0.135, 1.26], y: [2.757, 3.495] },
      { kind: "window", name: "windscreen right", z: [-1.26, -0.135], y: [2.757, 3.495] },
    ],
    roofItems: [
      { name: "arched hood", x: [-6.6, -3.4], w: [1.1, 0.6], y: [4.38, 4.68], mat: "roof" },
      { name: "air conditioner 2", x: [8.4, 9.17], w: [0.5, 0.45], y: [4.3, 4.69], mat: "roof" },
      { name: "air conditioner 1", x: [-9.17, -8.4], w: [0.5, 0.45], y: [4.3, 4.69], mat: "roof" },
    ],
    underItems: [[-2.95, 2.95, 0.3, 0.95, 1.38]],
    number: DF8B_NUMBER,
  };
}

/** The same locomotive for distant views (docs/models/lod.md). */
export function buildDf8bLod(): MeshBuilder {
  return boxLocoLod(df8bSpec());
}
