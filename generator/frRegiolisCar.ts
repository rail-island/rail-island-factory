// The Regiolis' cars behind the cab (frRegiolisNose.ts), from the same photographs
// (assets/sncf-regiolis/SOURCES.md): the paint of the sides, one layer cut along its outlines, the
// slope over them, the roof fairings with the equipment between them, the skirts' cases and the
// bogies. An end car is measured by d behind the bumper's face (the fitted cameras of B 84549 and
// B 83559), an intermediate one by d behind its front coupling plane (B 85075 side-on, by a camera
// fitted to its windows and its 1.455 m door).
//
// The two schemes' units differ in more than paint: B 84549 has one door a side in every car, B 83559
// (the suburban layout) two in each end car.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { between, BODY, EDGE, JOIN, laid, painted, put, rect, ribbon, SHELL_END, word, type Face, type Field, type Poly } from "./frRegiolisNose.ts";

type At = (d: number) => number;
/** The leading and the rear end car, the car with the pantograph and the others between. */
export type RegiolisCar = "end" | "pantograph" | "middle";
export type Scheme = "ter" | "grandEst";

// ---------------------------------------------------------------------------
// layout

/** The windows' sill and head: the low floor's, the raised ones over the bogies. */
export const LOW: Pt = [1.2, 2.42];
export const HIGH: Pt = [1.67, 2.42];
/** The doors' sill and head, their leaves' windows; the way in is 1.3 m wide, the leaves 1.455 m. */
export const DOOR = [0.6, 2.95, 1.69, 2.52] as const;
export interface Layout { doors: Pt[]; low: Pt[]; high: Pt[] }
export const END: Record<Scheme, Layout> = {
  ter: { doors: [[8.99, 10.45]], low: [[7.25, 8.72], [10.88, 12.21], [12.68, 13.94], [14.45, 15.64], [16.12, 17.37]], high: [[5.44, 6.9], [17.99, 19.19]] },
  grandEst: { doors: [[8.99, 10.45], [14.6, 16.06]], low: [[7.25, 8.72], [11.1, 12.36], [12.65, 13.91], [16.45, 17.6]], high: [[5.44, 6.9], [17.99, 19.19]] },
};
export const MIDDLE: Layout = { doors: [[5.35, 6.81]], low: [[3.75, 5.08], [7.07, 8.41], [8.77, 10.1], [10.49, 11.85], [12.22, 13.56]], high: [[1.95, 3.37], [13.92, 15.3]] };
/** The joints lie this far beyond an intermediate car's body. */
export const GAP = 0.25;
/** The pantograph behind the front coupling plane of its car. */
export const PANTOGRAPH = 10.4;

// ---------------------------------------------------------------------------
// the sides' paint

const par = (d0: number, d1: number, y0: number, y1: number, lean: number): Pt[] => [[d0, y0], [d1, y0], [d1 + lean, y1], [d0 + lean, y1]];
const fieldOf = (mat: string, ...polys: Poly[]): Field => ({ mat, polys });
/** The dark sole bar rising over a bogie between a and b, its ends' slants. */
const arch = (a: number, b: number, sa: number, sb: number): Poly => [[a - sa, 0.82], [b + sb, 0.82], [b, 1.045], [a, 1.045]];

function terFields(car: RegiolisCar): Field[] {
  if (car === "end") return [
    fieldOf("yellow", [[8.76, 0.83], [8.97, 0.83], [8.97, 3.28], [8.76, 3.28]], [[8.36, 2.44], [8.76, 2.44], [8.76, 3.28], [8.22, 3.28]], [[8.6, 0.83], [8.76, 0.83], [8.76, 1.17], [8.6, 1.17]]),
    fieldOf("magenta", rect(10.47, 10.66, 0.83, 2.76), [[10.47, 2.76], [10.92, 2.76], [10.66, 3.28], [10.47, 3.28]]),
    fieldOf("glazing", [[5.36, 1.62], [7.2, 1.15], [8.76, 1.15], [8.76, 2.76], [5.36, 2.76]], [[10.66, 1.15], [17.55, 1.15], [19.3, 1.62], [19.3, 2.76], [10.66, 2.76]]),
    fieldOf("skirtG", arch(0, 6.3, 0, 1.05), arch(18.6, 20, 1.3, 0)),
  ];
  const front = car === "pantograph";
  // the stripes stand before the door on the second car, behind it on the third
  const stripes = front
    ? [fieldOf("yellow", rect(4.72, 4.98, 2.44, 3.28), rect(4.72, 4.98, 0.83, 1.17)), fieldOf("cyan", rect(4.98, 5.33, 2.44, 3.28), rect(4.98, 5.33, 0.83, 1.17))]
    : [fieldOf("yellow", rect(6.83, 7.07, 2.44, 3.28), rect(6.83, 7.07, 0.83, 1.17)), fieldOf("cyan", rect(7.07, 7.36, 2.44, 3.28), rect(7.07, 7.36, 0.83, 1.17))];
  return [
    ...stripes,
    fieldOf("glazing", [[1.85, 1.62], [3.65, 1.15], [5.2, 1.15], [5.2, 2.76], [1.85, 2.76]], [[6.92, 1.15], [13.6, 1.15], [15.4, 1.62], [15.4, 2.76], [6.92, 2.76]]),
    fieldOf("skirtG", arch(0, 1.6, 0, 0.9), arch(14.3, 16, 0.9, 0)),
  ];
}

function fluoFields(car: RegiolisCar): Field[] {
  if (car === "end") return [
    // the blue behind the cab door, its rounded rear end, its foot sweeping up to the door
    fieldOf("blue",
      ...between([[3.38, 2.5], [5.41, 2.5]], [[3.38, 3.28], [5.41, 3.28]]), [[3.38, 1.87], [5.41, 1.44], [5.41, 2.5], [3.38, 2.5]],
      [[5.41, 2.48], [6.07, 2.48], [6.03, 2.7], [5.95, 2.92], [5.82, 3.13], [5.62, 3.28], [5.41, 3.28]],
      [[5.41, 1.44], [5.8, 1.355], [6.05, 1.335], [6.18, 1.39], [6.24, 1.5], [6.25, 1.62], [5.41, 1.62]]),
    fieldOf("lightBlue", rect(8.74, 8.97, 0.83, 1.62), [[8.45, 0.83], [8.74, 0.83], [8.74, 1.17], [8.37, 1.17]], rect(10.47, 10.95, 0.83, 1.62), [[10.95, 0.83], [12.5, 0.83], [12.6, 1.17], [10.95, 1.17]]),
    fieldOf("lime", [[12.7, 2.48], [13.9, 2.48], [13.98, 2.9], [12.78, 2.9]]),
    fieldOf("yellow", [[17.86, 2.48], [19.32, 2.48], [19.4, 2.9], [17.94, 2.9]]),
    fieldOf("navy", rect(5.41, 8.8, 1.17, 2.48), rect(10.95, 14.38, 1.17, 2.48), rect(16.27, 19.4, 1.17, 2.48)),
    fieldOf("skirtG", arch(0, 7.3, 0, 0.26), arch(18.3, 20, 0.24, 0)),
  ];
  const lower = car === "pantograph" ? "lime" : "lightBlue";
  return [
    // the "fluo Grand Est" plate, the yellow over the last window, the blocks beside the door
    fieldOf("plate", par(7.77, 10.8, 2.53, 3.1, 0.09)),
    fieldOf("yellow", par(13.76, 15.4, 2.48, 2.88, 0.08), [[13.72, 2.28], [13.86, 2.28], [13.9, 2.48], [13.76, 2.48]], [[15.32, 2.28], [15.46, 2.28], [15.44, 2.48], [15.3, 2.48]]),
    fieldOf(lower, rect(6.83, 7.03, 0.83, 1.62), [[7.03, 0.83], [8.5, 0.83], [8.62, 1.17], [7.03, 1.17]], [[8.45, 1.17], [8.62, 1.17], [8.66, 1.62], [8.45, 1.62]], rect(5.12, 5.33, 0.83, 1.62), [[4.67, 0.83], [5.12, 0.83], [5.12, 1.17], [4.72, 1.17]]),
    fieldOf("navy", rect(0.9, 5.2, 1.17, 2.48), rect(6.95, 15.5, 1.17, 2.48)),
    fieldOf("skirtG", arch(0, 3.72, 0, 0.24), arch(13.57, 16, 0.24, 0)),
  ];
}

/** Everything on one side of a car. */
function sidePaint(m: MeshBuilder, X: At, e: number, s: number, car: RegiolisCar, scheme: Scheme, from: number, to: number): void {
  const layout = car !== "end" ? MIDDLE : scheme === "ter" ? END.ter : END.grandEst;
  const W = BODY.W, S = BODY.S, [ys, zs] = BODY.slope;
  const n = Math.hypot(ys - S, W - zs), up: Vec3 = [0, (W - zs) / n, (ys - S) / n];
  const wall = (y0: number, y1: number): Face[] => [
    { mat: "", p: [[from, y0, W], [to, y0, W], [to, y1, W]], n: [0, 0, 1] },
    { mat: "", p: [[from, y0, W], [to, y1, W], [from, y1, W]], n: [0, 0, 1] },
  ];
  // the slope runs a little below the kink, under the wall's paint: no gap between the two
  const sl = S - 0.006, wl = W + (0.006 * (W - zs)) / (ys - S);
  const slope: Face[] = [
    { mat: "sideSlope", p: [[from, sl, wl], [to, sl, wl], [to, ys, zs]], n: up },
    { mat: "sideSlope", p: [[from, sl, wl], [to, ys, zs], [from, ys, zs]], n: up },
  ];
  const off = (faces: readonly Face[], k: number): Face[] => faces.map((t): Face => ({ mat: t.mat, p: t.p.map((p): Vec3 => [p[0], p[1] + t.n[1] * k, p[2] + t.n[2] * k]), n: t.n }));
  const fields = scheme === "ter" ? terFields(car) : fluoFields(car);
  // the doorways stay open
  const doorway = fieldOf("", ...layout.doors.map((d): Poly => rect(d[0], d[1], 0, S)));
  m.scope("paint", () => {
    put(m, X, e, off(painted(wall(BODY.A - 0.02, S), "side", [doorway, ...fields]).filter((t) => t.mat !== ""), 0.003), s);
    put(m, X, e, off(painted(slope, "side", fields.filter((f) => f.mat !== "navy" && f.mat !== "glazing" && f.mat !== "skirtG")), 0.001), s);
  });
  const all = [...wall(BODY.B, S), ...slope];
  const flat = (mat: string, polys: readonly Poly[], proud: number): void => put(m, X, e, laid(all, "side", mat, polys, proud), s);
  /** Outlines read from the left, u from d. */
  const read = (mat: string, polys: readonly Poly[], d: number, proud = 0.006): void => flat(mat, polys.map((p): Poly => { const q = p.map((t): Pt => [d - s * e * t[0], t[1]]); return s * e > 0 ? q.map((_, i): Pt => q[q.length - 1 - i]!) : q; }), proud);
  const line = (d0: number, d1: number, y0: number, y1: number): void => { for (const p of ribbon([[d0, y0], [d1, y0], [d1, y1], [d0, y1], [d0, y0]], 0.012)) flat("seamSide", [p], 0.005); };
  m.scope("door headers", () => {
    // the grey housing over each door with its cameras and loudspeakers
    for (const d of layout.doors) {
      const a = Math.min(X(d[0] - 0.13), X(d[1] + 0.13)), b = Math.max(X(d[0] - 0.13), X(d[1] + 0.13)), z = side(s, 1.3, 1.438);
      block(m, "header", a, b, 2.972, 3.2, z[0], z[1]);
      const mid = (d[0] + d[1]) / 2, face = s * 1.441;
      for (const k of [-0.5, 0.42]) block(m, "seamDark", X(mid + k) - 0.05, X(mid + k) + 0.05, 3.06, 3.17, ...side(s, 1.437, 1.45));
      const holes: Vec3[] = [];
      for (const k of [-0.16, 0, 0.16]) { const r = ngon(8, 0.045, 0, X(mid + k), 3.09); for (let i = 1; i + 1 < 8; i++) for (const j of [0, i, i + 1]) holes.push([r[j]![0], r[j]![1], face]); }
      m.facets("seamSide", holes, [0, 0, s]);
    }
  });
  const display = (d0: number, d1: number, y: number): void => {
    flat("maskBlack", [[[d0 + 0.08, y], [d1 - 0.08, y], [d1, y + 0.08], [d1, y + 0.16], [d1 - 0.08, y + 0.24], [d0 + 0.08, y + 0.24], [d0, y + 0.16], [d0, y + 0.08]]], 0.007);
    flat("displayLit", [rect(d0 + 0.12, d1 - 0.12, y + 0.08, y + 0.16)], 0.01);
  };
  if (car === "end") {
    m.scope("cab section", () => {
      // the exterior camera, the tall locker, the narrow one before it
      block(m, "header", X(3.78) - 0.1, X(3.78) + 0.1, 2.5, 2.62, ...side(s, 1.42, 1.5));
      line(3.62, 4.08, 1.09, 1.92);
      if (scheme === "ter") {
        line(4.45, 5.02, 1.09, 2.08); flat("header", [rect(4.55, 4.92, 1.2, 1.5), rect(4.55, 4.92, 1.6, 1.92)], 0.005);
        flat("yellow", [[[3.88, 1.98], [3.95, 1.98], [3.97, 2.24], [3.9, 2.24]], [[3.9, 2.24], [3.97, 2.24], [3.95, 2.5], [3.88, 2.5]]], 0.005);
        read("print", word("PAYS DE LA LOIRE", 0, 2.12, 0.13, 0.057, 0.017, 0.018), 4.64);
      }
      display(5.68, 6.72, scheme === "ter" ? 2.49 : 2.52);
      // the charging socket's covers under the raised window
      for (const d of [6.98, 7.38]) block(m, "header", X(d) - 0.05, X(d) + 0.05, 1.0, d < 7.2 ? 1.18 : 1.24, ...side(s, 1.42, 1.455));
    });
  } else {
    m.scope("display", () => display(2.25, 3.24, 2.5));
  }
  m.scope("marks", () => {
    const end = car === "end";
    if (scheme === "ter") {
      read("print", word("REGION DES PAYS DE LA LOIRE", 0, 2.78, 0.19, 0.105, 0.045, 0.02), end ? 17.1 : 13.2);
      read("print", word("TER", 0, 0.93, 0.12, 0.07, 0.02, 0.016), end ? 13.6 : 9.6);
    } else {
      // "Voyagez en grand avec la Region", the z drawn here: the stroke font has none
      const slogan = "Voyage  en grand avec la Region", z0 = -strokeWidth(slogan, 0.068, 0.022) / 2 + 6 * 0.09;
      const blueLine = [...word(slogan, 0, 0.945, 0.13, 0.068, 0.022, 0.017), rect(z0, z0 + 0.062, 0.945, 0.961), rect(z0, z0 + 0.062, 1.012, 1.028), [[z0, 0.961], [z0 + 0.022, 0.961], [z0 + 0.062, 1.012], [z0 + 0.04, 1.012]] as Poly];
      if (!end) read("lettersBlue", blueLine, 10.95);
      const at = end ? 4.55 : 9.3, y = end ? 2.55 : 2.7, k = end ? 1.75 : 1;
      if (end) {
        read("lime", word("fluo", 0, y - 0.05, 0.36, 0.2, 0.055, 0.052, 0.2).map((p): Poly => p.map((t): Pt => [t[0], t[1] > 2.96 ? 2.96 : t[1]])), at);
        read("white", word("Grand Est", 0, y - 0.31, 0.17, 0.105, 0.03, 0.028), at - 0.05);
      } else {
        read("lime", word("fluo", -0.95, y, 0.2 * k, 0.12, 0.035, 0.032, 0.2), at);
        read("white", word("Grand Est", 0.42, y, 0.19 * k, 0.115, 0.034, 0.03), at);
      }
      // the class's figure between the first windows
      read("white", word("2", 0, 2.07, 0.3, 0.17, 0, 0.05), end ? 7.08 : 3.56);
    }
    read("lettering", word("94 87 0" + (scheme === "ter" ? "84 549" : "83 559") + " F-SNCF", 0, 0.68, 0.075, 0.045, 0.016, 0.01), end ? 12.4 : 9.6);
    // the case in the skirt behind the doors, small covers
    line(end ? 7.1 : 4.02, end ? 7.75 : 4.68, 0.56, 0.79);
  });
}

// ---------------------------------------------------------------------------
// the roof

/** The fairing's top edge along an end car, [d, y, z], down from the cab's shell. */
const END_EDGE: Vec3[] = [EDGE[3]!, [3.9, 3.81, 1.03], [4.5, 3.735, 1.105], [5.2, 3.69, 1.15], [6.0, BODY.top[0], BODY.top[1]], [19.65, BODY.top[0], BODY.top[1]]];
const MIDDLE_EDGE: Vec3[] = [[GAP, BODY.top[0], BODY.top[1]], [15.55, BODY.top[0], BODY.top[1]]];
/** Louvre groups in the fairing over the door, their spans. */
const LOUVRES = { end: [[8.55, 10.35], [10.75, 12.6]] as Pt[], middle: [[4.95, 6.9], [7.25, 8.35]] as Pt[] };
const SEAMS = { end: [7.9, 13.3, 16.4], middle: [3.2, 9.3, 12.1, 14.0] };

function fairing(m: MeshBuilder, X: At, e: number, s: number, edge: readonly Vec3[], car: RegiolisCar): void {
  const v = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z], [yf, zf] = BODY.foot, [ys, zs] = BODY.slope;
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const a = edge[0]![0], b = edge[edge.length - 1]![0];
  // the dark joint between the slope and the fairing
  quad("seamDark", v(a, ys, zs), v(b, ys, zs), v(b, yf, zf), v(a, yf, zf), [0, 0.1, s]);
  const faces: Face[] = [];
  for (let i = 0; i + 1 < edge.length; i++) {
    const p = edge[i]!, q = edge[i + 1]!;
    const n = Math.hypot(p[1] - yf, zf - p[2]), nn: Vec3 = [0, (zf - p[2]) / n, (p[1] - yf) / n];
    faces.push({ mat: "fairing", p: [[p[0], yf, zf], [q[0], yf, zf], q], n: nn }, { mat: "fairing", p: [[p[0], yf, zf], q, p], n: nn });
    quad("fairing", v(p[0], p[1], p[2]), v(q[0], q[1], q[2]), v(q[0], q[1], q[2] - 0.05), v(p[0], p[1], p[2] - 0.05), [0, 1, 0]);
    quad("roofG", v(p[0], p[1], p[2] - 0.05), v(q[0], q[1], q[2] - 0.05), v(q[0], BODY.floor, q[2] - 0.05), v(p[0], BODY.floor, p[2] - 0.05), [0, 0, -s]);
  }
  put(m, X, e, faces, s);
  // the ends of the hollow fairing and of the slope under it
  for (const k of car === "end" ? [1] : [0, 1]) {
    const p = edge[k ? edge.length - 1 : 0]!, n: Vec3 = [k ? -e : e, 0, 0];
    const ring: Pt[] = [[S0, BODY.W], [ys, zs], [yf, zf], [p[1], p[2]], [p[1], p[2] - 0.05], [BODY.floor, 1.0]];
    for (let i = 0; i + 1 < ring.length; i++) m.facets("fairing", [v(p[0], 3.2, 1.0), v(p[0], ring[i]![0], ring[i]![1]), v(p[0], ring[i + 1]![0], ring[i + 1]![1])], n);
    // and behind the body's own end wall, where that falls away under the slope
    const c = p[0] + (k ? -0.004 : 0.004);
    m.facets("fairing", [v(c, 2.9, 1.0), v(c, 2.9, BODY.W), v(c, S0, BODY.W), v(c, 2.9, 1.0), v(c, S0, BODY.W), v(c, 3.25, 1.0)], n);
  }
  const lay = (mat: string, polys: readonly Poly[], proud: number): void => put(m, X, e, laid(faces, "side", mat, polys, proud), s);
  const groups = car === "end" ? LOUVRES.end : LOUVRES.middle;
  const slots: Poly[] = [];
  for (const g of groups) for (let r = 0; r < 3; r++) {
    const y = 3.42 + r * 0.06, k = Math.max(2, Math.round((g[1] - g[0]) / 0.3)), w = (g[1] - g[0]) / k;
    for (let i = 0; i < k; i++) slots.push(rect(g[0] + i * w + 0.02, g[0] + (i + 1) * w - 0.02, y, y + 0.032));
  }
  lay("louvre", slots, 0.004);
  lay("seamDark", (car === "end" ? SEAMS.end : SEAMS.middle).map((d): Poly => rect(d, d + 0.014, yf + 0.002, BODY.top[0] - 0.003)), 0.005);
  if (car === "end") lay("slotDark", [rect(4.05, 4.4, 3.5, 3.6)], 0.004);
}
const S0 = BODY.S;

/** A roof case with slanting ends, its lid darker, slats over it. */
function roofCase(m: MeshBuilder, X: At, mat: string, d0: number, d1: number, y1: number, hw: number, a: number, b: number, slats = 0, y0 = BODY.floor): void {
  const zt = hw - 0.13, ring = (d: number, y: number, z: number): Vec3 => [X(d), y, z];
  const p = [d0, d1], q = [d0 + a, d1 - b], e = Math.sign(X(0) - X(1));
  const quad = (t: string, f: Vec3, g: Vec3, h: Vec3, i: Vec3, n: Vec3): void => m.facets(t, [f, g, h, f, h, i], n);
  for (const s of [1, -1]) quad(mat, ring(p[0]!, y0, s * hw), ring(p[1]!, y0, s * hw), ring(q[1]!, y1, s * zt), ring(q[0]!, y1, s * zt), [0, 0.13 / (y1 - y0), s]);
  quad(mat, ring(p[0]!, y0, -hw), ring(p[0]!, y0, hw), ring(q[0]!, y1, zt), ring(q[0]!, y1, -zt), [e * (y1 - y0), a, 0]);
  quad(mat, ring(p[1]!, y0, -hw), ring(p[1]!, y0, hw), ring(q[1]!, y1, zt), ring(q[1]!, y1, -zt), [-e * (y1 - y0), b, 0]);
  quad(mat, ring(q[0]!, y1, -zt), ring(q[1]!, y1, -zt), ring(q[1]!, y1, zt), ring(q[0]!, y1, zt), [0, 1, 0]);
  // the lid's joints down the slanting sides, a rail along their foot
  const h = y1 - y0, l = Math.hypot(h, 0.13), n = Math.max(1, Math.round((q[1]! - q[0]!) / 0.55)), w = (q[1]! - q[0]! - 0.08) / n;
  for (const s of [1, -1]) {
    const at = (d: number, t: number): Vec3 => [X(d), y0 + h * t + (0.13 / l) * 0.005, s * (hw - 0.13 * t + (h / l) * 0.005)];
    for (let i = 0; i <= n; i++) {
      const d = q[0]! + 0.04 + w * i;
      quad("slotDark", at(d - 0.012, 0.3), at(d + 0.012, 0.3), at(d + 0.012, 0.97), at(d - 0.012, 0.97), [0, 0.13, s * h]);
      if (i < n) quad("casePlate", at(d + 0.1, 0.52), at(d + w - 0.15, 0.52), at(d + w - 0.15, 0.8), at(d + 0.1, 0.8), [0, 0.13, s * h]);
    }
  }
  for (let i = 0; i < slats; i++) {
    const w = (q[1]! - q[0]! - 0.1) / slats, u = q[0]! + 0.05 + i * w;
    block(m, "slotDark", Math.min(X(u + w * 0.2), X(u + w * 0.75)), Math.max(X(u + w * 0.2), X(u + w * 0.75)), y1 - 0.01, y1 + 0.008, -zt + 0.08, zt - 0.08);
  }
}

function roof(m: MeshBuilder, X: At, e: number, car: RegiolisCar, to: number): void {
  const F = BODY.floor, from = car === "end" ? JOIN : GAP;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  for (const s of [1, -1]) m.scope("fairing", () => fairing(m, X, e, s, car === "end" ? END_EDGE : MIDDLE_EDGE, car));
  m.scope("roof well", () => cube("roofG", from + 0.01, to - 0.01, F - 0.2, F, -1.13, 1.13));
  const post = (d: number, z: number, h: number): void => {
    m.rod("insulator", [X(d), F - 0.01, z], [X(d), F + h, z], 0.035, 8);
    for (let k = 0; k < 3; k++) m.rod("insulator", [X(d), F + 0.06 + k * 0.08, z], [X(d), F + 0.085 + k * 0.08, z], 0.065, 8);
  };
  /** A round cooler standing across the roof, its fan's dark mouth on either side. */
  const drum = (d: number, r: number, hw: number): void => { const c = ngon(12, r, 0, X(d), F + r + 0.02); m.sweep("roofE", "z", c, -hw, c, hw); const i = ngon(10, r * 0.72, 0, X(d), F + r + 0.02); m.sweep("slotDark", "z", i, -hw - 0.006, i, hw + 0.006); };
  const pipe = (d0: number, d1: number, y: number, z: number, r = 0.03): void => m.rod("roofPipe", [X(d0), y, z], [X(d1), y, z], r, 6);
  if (car === "end") m.scope("roof equipment", () => {
    // behind the dome the louvred cooler falling back from its height, then the converter, the air conditioning, the brake resistors
    roofCase(m, X, "roofE", SHELL_END, 4.75, 4.08, 0.94, 0.12, 0.42, 9);
    roofCase(m, X, "roofE", 4.85, 5.55, 3.86, 0.98, 0.05, 0.05);
    cube("warnYellow", 5.0, 5.12, 3.855, 3.875, 0.3, 0.42);
    roofCase(m, X, "roofCase", 5.85, 7.9, 4.08, 1.0, 0.5, 0.35, 0);
    cube("slotDark", 6.65, 7.35, 4.075, 4.088, -0.5, 0.5);
    drum(8.25, 0.27, 0.72);
    roofCase(m, X, "roofE", 8.65, 9.9, 4.05, 0.96, 0.12, 0.3, 5);
    roofCase(m, X, "roofCase", 10.3, 13.0, 4.08, 1.0, 0.35, 0.55);
    cube("slotDark", 10.9, 11.5, 4.075, 4.088, -0.42, 0.42); cube("slotDark", 11.7, 12.25, 4.075, 4.088, -0.42, 0.42);
    for (const d of [13.35, 13.75, 14.15]) for (const z of [0.5, -0.5]) post(d, z, 0.38);
    for (const z of [0.5, -0.5]) pipe(13.25, 15.2, F + 0.37, z, 0.02);
    roofCase(m, X, "roofE", 14.5, 15.9, 3.78, 0.42, 0.1, 0.1, 5);
    roofCase(m, X, "roofCase", 16.2, 18.9, 3.95, 1.0, 0.45, 0.45);
    cube("slotDark", 16.9, 18.2, 3.945, 3.958, -0.5, 0.5);
    for (const z of [0.8, -0.8]) pipe(13.2, 16.1, F + 0.06, z);
  });
  else m.scope("roof equipment", () => {
    const panto = car === "pantograph";
    roofCase(m, X, "roofCase", 0.7, 3.5, 3.93, 1.0, 0.45, 0.4);
    cube("slotDark", 1.3, 2.9, 3.925, 3.938, -0.5, 0.5);
    roofCase(m, X, "roofE", 3.75, 4.75, 3.85, 0.92, 0.1, 0.1, 4);
    drum(5.15, 0.22, 0.7);
    roofCase(m, X, "roofCase", 5.6, 8.0, 4.02, 1.0, 0.25, 0.35);
    cube("slotDark", 6.2, 7.2, 4.015, 4.028, -0.5, 0.5);
    if (panto) {
      // the high-voltage gear round the collector: posts, the breaker's drum, the line down to the converter
      for (const z of [0.72, -0.72]) { post(8.35, z, 0.34); post(12.55, z, 0.34); pipe(8.35, 12.55, F + 0.34, z, 0.018); }
      m.rod("roofPipe", [X(12.95), F + 0.2, 0.5], [X(12.95), F + 0.2, -0.5], 0.13, 10);
      post(13.5, 0.35, 0.36); post(13.5, -0.35, 0.36); pipe(12.95, 14.6, F + 0.35, 0.35, 0.018);
    } else {
      roofCase(m, X, "roofE", 8.4, 10.6, 3.88, 0.95, 0.15, 0.15, 7);
      roofCase(m, X, "roofCase", 10.95, 13.2, 3.96, 1.0, 0.45, 0.4);
      for (const z of [0.6, -0.6]) pipe(13.3, 14.4, F + 0.12, z, 0.05);
    }
    roofCase(m, X, "roofE", 14.0, 15.25, 3.8, 0.9, 0.12, 0.12, 4);
  });
}

// ---------------------------------------------------------------------------
// under the floor

function underfloor(m: MeshBuilder, X: At, car: RegiolisCar, trucks: readonly number[], length: number): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const r = 1.98, a = trucks[0]! + r, b = trucks[1]! - r, H = BODY.A;
  m.scope("frame", () => {
    cube("under", a, b, 0.5, H, -1.25, 1.25);
    // the floor over the bogies between its two sole bars
    for (const s of [1, -1]) {
      const z = side(s, 1.27, 1.4);
      cube("under", (car === "end" ? JOIN : GAP) + 0.02, a, H - 0.05, H + 0.02, z[0], z[1]);
      cube("under", b, length - 0.02, H - 0.05, H + 0.02, z[0], z[1]);
    }
  });
  m.scope("cases", () => {
    // flat cases in the skirt's shadow
    const n = Math.floor((b - a - 0.4) / 1.5), w = (b - a - 0.4) / n;
    for (let i = 0; i < n; i++) if (i % 3 !== 2) cube(i % 2 ? "caseDark" : "caseGrey", a + 0.2 + i * w, a + 0.2 + (i + 0.82) * w, 0.32, 0.5, -1.12, 1.12);
  });
  for (const s of [1, -1]) m.scope("bogie cases", () => {
    // the cases of isolating cocks hung at the skirt's ends beside the bogies
    const box = (d: number): void => {
      cube("skirtG", d, d + 0.62, 0.53, 0.85, ...side(s, 1.26, 1.44));
      for (const k of [0.12, 0.38]) cube("cockRed", d + k, d + k + 0.1, 0.72, 0.77, ...side(s, 1.438, 1.445));
    };
    if (car === "end") box(a - 0.63); else box(trucks[0]! + 1.35);
  });
}

/** The gangway's side of an inner end: corner posts, a ladder's rungs, the cables between the cars. */
function endWall(m: MeshBuilder, X: At, d: number, out: number): void {
  const cube = (mat: string, k0: number, k1: number, y0: number, y1: number, z0: number, z1: number): void => { const p = X(d + out * k0), q = X(d + out * k1); block(m, mat, Math.min(p, q), Math.max(p, q), y0, y1, z0, z1); };
  m.scope("end wall", () => {
    for (const s of [1, -1]) {
      cube("jointGrey", -0.02, 0.07, 0.86, 3.2, ...side(s, 1.24, 1.34));
      cube("caseDark", 0, 0.12, 1.1, 1.5, ...side(s, 0.88, 1.12)); cube("caseDark", 0, 0.12, 2.5, 2.9, ...side(s, 0.88, 1.12));
      const at = (k: number, y: number, z: number): Vec3 => [X(d + out * k), y, s * z];
      m.rod("hose", at(0.1, 2.5, 1.0), at(0.16, 2.0, 1.04), 0.02, 6); m.rod("hose", at(0.16, 2.0, 1.04), at(0.1, 1.5, 1.0), 0.02, 6);
      m.rod("damper", at(0, 0.98, 0.7), at(0.2, 0.98, 0.7), 0.05, 8);
    }
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, car: RegiolisCar, scheme: Scheme, bodyLength: number, trucks: readonly number[]): void {
  const from = car === "end" ? JOIN : GAP, X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1)), to = bodyLength + from;
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, car, scheme, from, to)); });
  m.scope("roof", () => roof(m, X, e, car, to));
  m.scope("underfloor", () => underfloor(m, X, car, trucks.map((d) => d + from), to));
  if (car !== "end") endWall(m, X, from, -1);
  endWall(m, X, to, 1);
}

// ---------------------------------------------------------------------------
// the bogies on 840 mm wheels: the motor bogie under the cab, the Jacobs bogies under the joints

export const WHEEL_R = 0.42;
export const WHEELBASE = 2.5;

/** One wheelset with its axle boxes, x its place; `k` the way its guiding arm reaches to the frame. */
function wheelset(m: MeshBuilder, x: number, ay: number): void {
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(20, WHEEL_R, Math.PI / 20, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheelPlate", "z", ngon(14, WHEEL_R * 0.8, 0, x, ay), side(s, 0.8, 0.818));
      extrude(m, "wheel", "z", ngon(8, 0.13, 0, x, ay), side(s, 0.818, 0.86));
    }
  });
}
const AY = WHEEL_R * Math.cos(Math.PI / 20);
/** The axle box with its cap, its rubber-and-steel spring up to the beam at `top`. */
function axleBox(m: MeshBuilder, x: number, s: number, top: number): void {
  m.scope("axle box", () => {
    extrude(m, "bogieLight", "z", ngon(8, 0.17, Math.PI / 8, x, AY), side(s, 0.87, 1.15));
    extrude(m, "bogieFrame", "z", ngon(8, 0.1, 0, x, AY), side(s, 1.15, 1.19));
    m.prism("rubberSpring", ngon(8, 0.125, Math.PI / 8, x, s * 1.0), AY + 0.12, top, false);
    plate(m, "spring", (q) => ngon(8, q, Math.PI / 8, x, s * 1.0), 0.15, AY + 0.15, AY + 0.185);
  });
}
const beam = (m: MeshBuilder, mat: string, p: Array<[number, number]>, z: [number, number]): void => {
  let sum = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
  extrude(m, mat, "z", sum > 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), z);
};

/** A round spring or its plate with its underside closed. */
function plate(m: MeshBuilder, mat: string, at: (q: number) => Ring, r: number, y0: number, y1: number): void {
  m.loft(mat, at(0.02), y0, at(r), y0 + 0.004, false);
  m.prism(mat, at(r), y0 + 0.004, y1);
}

function bogie(m: MeshBuilder, xc: number, joint: boolean, wheelbase = WHEELBASE): void {
  const half = wheelbase / 2, top = 0.71, rest = BODY.A - 0.012;
  for (const k of [-1, 1]) wheelset(m, xc + k * half, AY);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.9, 1.11);
      // the welded side beam, dropped between the axles, one half and its mirror
      for (const k of [-1, 1]) {
        beam(m, "bogieFrame", [[xc, 0.52], [xc + k * 0.42, 0.52], [xc + k * 0.42, 0.27], [xc, 0.27]], z);
        beam(m, "bogieFrame", [[xc + k * 0.42, 0.52], [xc + k * 0.68, top], [xc + k * (half - 0.2), top], [xc + k * (half - 0.22), top - 0.19], [xc + k * 0.42, 0.27]], z);
        beam(m, "bogieFrame", [[xc + k * (half - 0.2), top], [xc + k * (half + 0.36), top - 0.02], [xc + k * (half + 0.36), top - 0.13], [xc + k * (half - 0.22), top - 0.17]], z);
        const x = xc + k * half;
        axleBox(m, x, s, top - 0.13);
        beam(m, "bogieLight", [[x - k * 0.1, AY - 0.1], [x - k * 0.1, AY + 0.1], [xc + k * 0.5, 0.45], [xc + k * 0.5, 0.33]], side(s, 0.94, 1.08));
        // the upright damper at the beam's end on its bracket, the calliper behind the wheel
        const xd = xc + k * (half + 0.31);
        m.rod("damper", [xd, 0.3, s * 1.16], [xd, 0.66, s * 1.16], 0.036, 8);
        block(m, "bogieFrame", xd - 0.045, xd + 0.045, 0.6, 0.69, ...side(s, 1.08, 1.2));
        block(m, "bogieFrame", Math.min(x, xd + k * 0.04), Math.max(x, xd + k * 0.04), 0.27, 0.34, ...side(s, 0.98, 1.18));
        block(m, "caseDark", xc + k * (half - 0.6) - 0.08, xc + k * (half - 0.6) + 0.08, 0.28, 0.6, ...side(s, 0.56, 0.89));
        if (!joint) {
          // sand pipes at the motor bogie's wheels
          m.rod("roofPipe", [xc + k * (half + 0.5), 0.66, s * 0.92], [xc + k * (half + 0.49), 0.22, s * 0.77], 0.02, 6);
          m.rod("roofPipe", [xc + k * (half + 0.49), 0.22, s * 0.77], [xc + k * (half + 0.4), 0.09, s * 0.745], 0.02, 6);
        }
      }
      // the magnetic brake between the wheels on its hangers, the yaw damper along the beam
      block(m, "caseGrey", xc - 0.55, xc + 0.55, 0.07, 0.17, ...side(s, 0.68, 0.8));
      for (const k of [-0.45, 0.39]) block(m, "bogieFrame", xc + k, xc + k + 0.06, 0.17, 0.3, ...side(s, 0.7, 0.92));
      m.rod("damper", [xc - 0.62, 0.41, s * 1.19], [xc + 0.28, 0.42, s * 1.19], 0.048, 8);
      block(m, "bogieLight", xc + 0.24, xc + 0.36, 0.33, 0.5, ...side(s, 1.1, 1.24));
      block(m, "bogieLight", xc - 0.7, xc - 0.58, 0.33, 0.5, ...side(s, 1.1, 1.24));
      // the car's weight: one air spring a side, on a Jacobs bogie one under each car's end
      for (const dx of joint ? [-0.44, 0.44] : [0]) m.scope("air spring", () => {
        const r = joint ? 0.24 : 0.3, foot = joint ? 0.5 : 0.51, at = (q: number): Ring => ngon(12, q, 0, xc + dx, s * (joint ? 0.98 : 1.0));
        plate(m, "spring", at, r * 0.8, foot, 0.56);
        m.loft("rubberSpring", at(r * 0.86), 0.56, at(r), 0.64, false);
        m.loft("rubberSpring", at(r), 0.64, at(r * 0.88), 0.73, false);
        plate(m, "spring", at, r, 0.73, rest);
      });
    }
    for (const x of [-0.28, 0.28]) block(m, "bogieFrame", xc + x - 0.13, xc + x + 0.13, 0.31, 0.51, -0.9, 0.9);
    for (const k of [-1, 1]) block(m, "bogieFrame", xc + k * (half + 0.31) - 0.045, xc + k * (half + 0.31) + 0.045, 0.6, 0.68, -0.9, 0.9);
  });
  m.scope(joint ? "discs" : "motors", () => {
    for (const k of [-1, 1]) {
      if (joint) for (const z of [-0.3, 0.3]) { const c = ngon(14, 0.31, 0, xc + k * half, AY); m.sweep("steel", "z", c, z - 0.05, c, z + 0.05); }
      else { const c = ngon(10, 0.22, 0, xc + k * (half - 0.42), 0.44); m.sweep("caseDark", "z", c, -0.52, c, 0.52); const g = ngon(10, 0.26, 0, xc + k * (half - 0.05), AY); m.sweep("caseDark", "z", g, 0.38, g, 0.58); }
    }
  });
}
export function motorBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, false); }
/** The motor bogie at another unit's wheelbase (the MI 09's 2.45 m). */
export function motorBogieOf(m: MeshBuilder, xc: number, wheelbase: number): void { bogie(m, xc, false, wheelbase); }
export function jacobsBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, true); }

/** A lone car's half of a joint's bogie: one wheelset in a short frame, the car's own air springs over it. */
export function jointAxle(m: MeshBuilder, x: number): void {
  const top = 0.71;
  wheelset(m, x, AY);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.9, 1.11);
      beam(m, "bogieFrame", [[x - 0.7, 0.58], [x - 0.56, top], [x + 0.56, top], [x + 0.7, 0.58], [x + 0.6, 0.5], [x - 0.6, 0.5]].map((p): [number, number] => [p[0]!, p[1]!]), z);
      axleBox(m, x, s, 0.51);
      for (const k of [-1, 1]) {
        plate(m, "spring", (q) => ngon(10, q, 0, x + k * 0.42, s * 1.0), 0.17, top + 0.001, BODY.A - 0.012);
        m.rod("damper", [x + k * 0.62, 0.3, s * 1.16], [x + k * 0.62, 0.6, s * 1.16], 0.036, 8);
        block(m, "bogieLight", Math.min(x + k * 0.1, x + k * 0.66), Math.max(x + k * 0.1, x + k * 0.66), 0.27, 0.34, ...side(s, 0.98, 1.18));
      }
    }
    for (const k of [-0.55, 0.55]) block(m, "bogieFrame", x + k - 0.05, x + k + 0.05, 0.53, 0.68, -0.9, 0.9);
  });
  m.scope("discs", () => { for (const z of [-0.3, 0.3]) { const c = ngon(14, 0.31, 0, x, AY); m.sweep("steel", "z", c, z - 0.05, c, z + 0.05); } });
}
