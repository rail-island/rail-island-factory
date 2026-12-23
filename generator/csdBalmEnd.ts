// The ends of the CSD Balm (csdBalm.ts), both alike: the end of the M 240.0 railcar it ran with
// (m240Cab.ts holds the measured surface) without its cab. Rounded in plan like half an ellipse under a
// roof domed down to it; one large pane wrapped round each corner; a small rounded window over the end
// door's two flat leaves, which stand off the rounded skin; the red skin drawn down round the buffers to
// an apron and cut away over the bogie behind a cream edge.
//
// Read from 28-05 676-0 (photo-praha-hostivar-vuz-balm.jpg, -01.jpg, -a-jednotka-471.jpg; csdBalm.ts
// tells the cameras), metres, d behind the tip plane, lat from the centre line:
//   corner panes lat 0.38 round to the side, y 2.00..2.87, a chrome bar across at y 2.36
//   middle window +-0.225, y 2.44..2.88; door leaves +-0.35, y 1.17..2.42
//   tail lamps lat 0.875, y 1.505: a red housing 0.23 m across, a white rim of 0.16 m, foremost at d 0.04
//   buffers y 1.04, 0.47 m beyond the tip; the skin's foot 0.545 m over the rail

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { CabNose, NOSE_HOLE, inRoundRect, type NoseLayer, type NoseQuery, type Pt } from "./cabNose.ts";
import { CORNER, FOOT, GUTTER, HALF, PROFILE, RED0, TUCK } from "./m240Cab.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

/** |x| of the end's tip plane, and how far behind it the face and the roof's dome meet the body. */
export const TIP = 8.78, FACE_JOIN = 0.87, DOME_JOIN = 2.33;
export const CROWN = 3.7;
/** The moulding under the windows, from the foot up: a grey strip, a chrome one; the red below, the cream above. */
export const GREY0 = 1.737, CHROME0 = 1.77, CREAM0 = 1.8;
/** The roof's half width by height: it runs into the side without a gutter. */
export const ROOF_HALF: Pt[] = [[GUTTER, 1.5], [3.1, 1.492], [3.2, 1.455], [3.3, 1.37], [3.4, 1.25], [3.5, 1.05], [3.58, 0.8], [3.64, 0.5], [CROWN, 0.02]];
export const CORNER_DEPTH: Pt[] = [[FOOT, 0.72], [1.1, 0.77], [GUTTER, 0.77]];
export const DOME_PROFILE: Pt[] = [[GUTTER, 0.18], [3.1, 0.195], [3.2, 0.23], [3.3, 0.3], [3.4, 0.43], [3.5, 0.65], [3.58, 0.95], [3.64, 1.37], [CROWN, 2.3]];

/** The arch over the bogie: its edge's |x| by height, and the red's edge beside it. */
const ARCH: Pt[] = [[0.47, 8.145], [FOOT, 8.08], [0.62, 8.01], [0.69, 7.925], [0.73, 7.84], [0.755, 7.715]];
/** Where the red's edge leaves the straight line over the skirt: at the body's end. */
const SIDE_BEND = TIP - FACE_JOIN;
const CREAM: Pt[] = [[0.47, 8.295], [0.58, 8.21], [0.7, 8.115], [0.8, 8.025], [0.87, 7.965], [RED0, SIDE_BEND]];
/** The strip of the skirt left over the bogies: its foot. */
export const ARCH_TOP = 0.755;
const at = (t: Pt[], y: number): number => {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) if (y <= t[i]![0]) return t[i - 1]![1] + ((y - t[i - 1]![0]) / (t[i]![0] - t[i - 1]![0])) * (t[i]![1] - t[i - 1]![1]);
  return t[t.length - 1]![1];
};
export const balmArch = (y: number): number => at(ARCH, y);

/** A corner pane, g inside its rubber: from beside the door round to the side, its corners little rounded. */
function cornerPane(q: NoseQuery, g: number): boolean {
  const u = Math.abs(q.u);
  if (u >= 2) return false;
  // along the skin: about 1.7 m of it round the corner; the inner edge leans out to the sill
  const s = u <= 1 ? Math.abs(q.lat) - 0.2 : (u - 1) * 1.7;
  const s0 = 0.17 + (2.87 - q.y) * 0.025;
  return inRoundRect(s, q.y, (s0 + 1.62) / 2, 2.435, (1.62 - s0) / 2 - g, 0.435 - g, 0.06 - g / 2);
}
const middlePane = (q: NoseQuery, g: number) => Math.abs(q.u) < 1.6 && inRoundRect(q.lat, q.y, 0, 2.66, 0.23 - g, 0.22 - g, 0.075 - g / 2);

const LAYERS: NoseLayer[] = [
  { mat: "cream", where: { y: [CREAM0, 3.1] }, inside: (q) => q.y >= CREAM0 },
  { mat: "chrome", name: "moulding chrome", where: { y: [CHROME0, CREAM0] }, inside: (q) => q.y >= CHROME0 && q.y <= CREAM0 },
  { mat: "moulding", where: { y: [GREY0, CHROME0] }, inside: (q) => q.y >= GREY0 && q.y <= CHROME0 },
  { mat: "cream", name: "skirt edge", where: { y: [0, RED0] }, inside: (q) => q.y <= RED0 && TIP - q.d <= at(CREAM, q.y) },
  { mat: NOSE_HOLE, name: "arch", where: { y: [0, ARCH_TOP] }, inside: (q) => q.y <= ARCH_TOP && TIP - q.d <= balmArch(q.y) },
  ...[-1, 1].flatMap((k): NoseLayer[] => [
    { mat: "rubber", name: `corner window ${k > 0 ? 2 : 1} rubber`, where: { y: [1.95, 2.92] }, inside: (q) => q.u * k > 0 && cornerPane(q, 0) },
    { mat: "glass", name: `corner window ${k > 0 ? 2 : 1} glass`, where: { y: [1.95, 2.92] }, inside: (q) => q.u * k > 0 && cornerPane(q, 0.022) },
  ]),
  { mat: "rubber", name: "middle window rubber", where: { face: true, y: [2.4, 2.95] }, inside: (q) => middlePane(q, 0) },
  { mat: "glass", name: "middle window glass", where: { face: true, y: [2.4, 2.95] }, inside: (q) => middlePane(q, 0.022) },
];
const FACE_ROWS = [FOOT, 0.6, 0.7, 0.85, 1.1, 1.8, GUTTER];

const round = (n: number, r: number, z: number, y: number): Ring => ngon(n, r, Math.PI / n, z, y);

/** A solid of revolution about a line along x at (y, z): stations [d behind the tip, radius], foremost last. */
function turned(m: MeshBuilder, mat: string, e: number, y: number, z: number, st: ReadonlyArray<readonly [number, number]>, n: number): void {
  const X = (d: number) => e * (TIP - d);
  for (let i = 0; i + 1 < st.length; i++) {
    const [p, q] = [st[i]!, st[i + 1]!];
    const [a, b] = X(p[0]) < X(q[0]) ? [p, q] : [q, p];
    m.sweep(mat, "x", round(n, a[1], z, y), X(a[0]), round(n, b[1], z, y), X(b[0]), false);
  }
  const last = st[st.length - 1]!;
  const ring = round(n, last[1], z, y);
  const cap: Vec3[] = [];
  for (let i = 1; i + 1 < ring.length; i++) for (const p of [ring[0]!, ring[i]!, ring[i + 1]!]) cap.push([X(last[0]), p[1], p[0]]);
  m.facets(mat, cap, [e, 0, 0]);
}

/** A strip w wide on the skin through the points, cut finely enough to follow it. */
function strip(n: CabNose, mat: string, pts: Pt[], w: number, proud = 0.004): void {
  for (let j = 0; j + 1 < pts.length; j++) {
    const [a, b] = [pts[j]!, pts[j + 1]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const k = Math.max(1, Math.ceil(len / 0.25)), nx = (-(b[1] - a[1]) / len) * (w / 2), ny = ((b[0] - a[0]) / len) * (w / 2);
    const p = (t: number, s: number): Pt => [a[0] + (b[0] - a[0]) * t + s * nx, a[1] + (b[1] - a[1]) * t + s * ny];
    const tris: Pt[] = [];
    for (let i = 0; i < k; i++) tris.push(p(i / k, -1), p((i + 1) / k, -1), p((i + 1) / k, 1), p(i / k, -1), p((i + 1) / k, 1), p(i / k, 1));
    n.decal(mat, tris, proud);
  }
}

const LEAF: readonly [number, number] = [1.17, 2.42];
/** How far the leaves' flat face stands before the skin's centre line. */
const LEAF_OUT = 0.032;

/** The end door: the raised frame round the small window over two flat leaves standing off the rounded skin. It stays shut. */
function endDoor(m: MeshBuilder, n: CabNose, e: number): void {
  const p = (lat: number, y: number, out: number): Vec3 => [e * (TIP - at(PROFILE, y) + out), y, -e * lat];
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, nn: Vec3) => m.facets(mat, [a, b, c, a, c, d], nn);
  m.scope("frame joint", () => strip(n, "seam", [[-0.32, 2.44], [-0.32, 2.88], [-0.295, 2.945], [-0.24, 2.965], [0.24, 2.965], [0.295, 2.945], [0.32, 2.88], [0.32, 2.44]], 0.012));
  const bands: ReadonlyArray<readonly [number, number, string]> = [[LEAF[0], GREY0, "red"], [GREY0, CHROME0, "moulding"], [CHROME0, CREAM0, "chrome"], [CREAM0, LEAF[1], "cream"]];
  for (const k of [-1, 1])
    m.scope(k < 0 ? "leaf 1" : "leaf 2", () => {
      const [l0, l1] = k < 0 ? [-0.35, -0.007] : [0.007, 0.35];
      for (const [y0, y1, mat] of bands) {
        quad(mat, p(l0, y0, LEAF_OUT), p(l1, y0, LEAF_OUT), p(l1, y1, LEAF_OUT), p(l0, y1, LEAF_OUT), [e, 0, 0]);
        // the edges back into the skin; the moulding ends short of them on the prototype too
        const edge = mat === "red" ? "red" : "cream";
        for (const l of [l0, l1]) quad(edge, p(l, y0, LEAF_OUT), p(l, y1, LEAF_OUT), p(l, y1, -0.05), p(l, y0, -0.05), [0, 0, -e * (l === l0 ? -1 : 1)]);
      }
      quad("red", p(l0, LEAF[0], LEAF_OUT), p(l1, LEAF[0], LEAF_OUT), p(l1, LEAF[0], -0.05), p(l0, LEAF[0], -0.05), [0, -1, 0]);
      quad("cream", p(l0, LEAF[1], LEAF_OUT), p(l1, LEAF[1], LEAF_OUT), p(l1, LEAF[1], -0.05), p(l0, LEAF[1], -0.05), [0, 1, 0]);
      m.scope("handle", () => {
        m.rod("red", p(k * 0.06, 1.21, 0.08), p(k * 0.06, 1.42, 0.08), 0.011, 4);
        for (const y of [1.216, 1.414]) m.rod("red", p(k * 0.06, y, 0.02), p(k * 0.06, y, 0.08), 0.011, 4, false);
      });
    });
  // the dark slot over the leaves and the joint between them
  m.scope("joints", () => {
    strip(n, "seam", [[-0.37, 2.43], [0.37, 2.43]], 0.018, 0.005);
    for (const k of [-1, 1]) strip(n, "seam", [[k * 0.356, LEAF[0]], [k * 0.356, LEAF[1]]], 0.014, 0.004);
    strip(n, "seam", [[-0.363, LEAF[0] - 0.007], [0.363, LEAF[0] - 0.007]], 0.014, 0.004);
    quad("seam", p(-0.007, LEAF[0], 0.012), p(0.007, LEAF[0], 0.012), p(0.007, LEAF[1], 0.012), p(-0.007, LEAF[1], 0.012), [e, 0, 0]);
  });
  m.scope("lettering", () => {
    // "the car may only be placed at the end of a train", without the accents the stroke font lacks
    const h = 0.056, w = h * 0.36, gap = h * 0.13;
    for (const [t, lat, y] of [["VUZ SMI BYT", -0.3, 1.605], ["NA KONCI", -0.215, 1.515], ["ZARAZEN JEN", 0.04, 1.605], ["VLAKU", 0.04, 1.515]] as const)
      m.facets("marking", strokeText(t, lat, y, h, w, gap, false, h * 0.17).map(([u, v]): Vec3 => p(u, v, LEAF_OUT + 0.004)), [e, 0, 0]);
  });
}

/** One end: +1 at +X, -1 at -X. */
export function balmEnd(m: MeshBuilder, e: number): void {
  const n = new CabNose(m, {
    e, xTip: TIP, dJoin: FACE_JOIN, dSide: FACE_JOIN - 0.01, profile: PROFILE, half: HALF, corner: CORNER, cornerDepth: CORNER_DEPTH,
    rows: FACE_ROWS, base: "red", layers: LAYERS, cols: [2, 8, 1, 1], tolerance: 0.02, noBottomCap: true, capTop: "cream",
  });
  m.scope("skin", () => n.draw());
  m.scope("roof dome", () => new CabNose(m, {
    e, xTip: TIP, dJoin: DOME_JOIN, dSide: 1.3, profile: DOME_PROFILE, half: ROOF_HALF, corner: [[GUTTER, 1.3], [3.3, 1.22], [CROWN, 0.6]],
    cornerDepth: [[GUTTER, 0.77], [3.3, 0.92], [3.58, 0.9], [CROWN, 0.03]], rows: ROOF_HALF.map(([y]) => y), base: "cream", layers: [], cols: [2, 8, 1, 1], capBottom: "cream",
  }).draw());
  // the chrome bar inside each corner pane
  m.scope("window bars", () => { for (const s of [-1, 1]) strip(n, "chrome", [0.42, 0.62, 0.82, 1.0, 1.15, 1.28, 1.38, 1.45, 1.485].map((l): Pt => [s * l, 2.36]), 0.014); });
  m.scope("end door", () => endDoor(m, n, e));
  for (const [i, s] of [-1, 1].entries())
    m.scope(`lamp ${i + 1}`, () => {
      const [y, z] = [1.49, s * 0.855];
      m.scope("housing", () => turned(m, "red", e, y, z, [[0.5, 0.122], [0.13, 0.122], [0.08, 0.1]], 12));
      m.scope("rim", () => turned(m, "lampRim", e, y, z, [[0.1, 0.08], [0.04, 0.08]], 12));
      m.scope("lens", () => turned(m, "lampRed", e, y, z, [[0.045, 0.063], [0.036, 0.063]], 12));
      // the small bracket for the end signal beside it
      m.scope("signal bracket", () => n.plate("red", s * 1.19, 1.555, [[-0.045, -0.035], [0.045, -0.035], [0.045, 0.035], [-0.045, 0.035]], 0.07, 0.1));
    });
  m.scope("lettering", () => {
    // the mass table's lines and the boxed 11 under it, at the viewer's left of the door
    for (const [a, b, y] of [[-0.66, -0.44, 1.7], [-0.6, -0.44, 1.655]] as const) strip(n, "marking", [[a, y], [b, y]], 0.009, 0.005);
    for (const l of [-0.56, -0.52, -0.48]) strip(n, "marking", [[l, 1.62], [l, 1.725]], 0.008, 0.007);
    for (const [k, w] of [0.03, 0.022, 0.026, 0.02].entries()) strip(n, "marking", [[-0.555 - w, 1.59 - k * 0.045], [-0.555 + w, 1.59 - k * 0.045]], 0.02, 0.005);
    n.decal("marking", strokeText("11", -0.572, 1.375, 0.035, 0.014, 0.006, false, 0.006), 0.005);
    strip(n, "marking", [[-0.595, 1.36], [-0.525, 1.36], [-0.525, 1.425], [-0.595, 1.425], [-0.595, 1.36]], 0.007, 0.005);
  });
  endGear(m, n, e);
}

/** Buffers in their red sockets, the coupling in its slot, hoses, the heating pipe's opening, rail guards. */
function endGear(m: MeshBuilder, n: CabNose, e: number): void {
  const X = (d: number) => e * (TIP - d);
  const bar = (mat: string, d0: number, d1: number, ring: Ring, ring2 = ring) => {
    if (X(d0) < X(d1)) m.sweep(mat, "x", ring, X(d0), ring2, X(d1));
    else m.sweep(mat, "x", ring2, X(d1), ring, X(d0));
  };
  m.scope("buffers", () => {
    for (const z of [-0.875, 0.875]) m.scope(z < 0 ? "buffer 1" : "buffer 2", () => {
      const y = 1.04;
      // the socket: a red fairing grown out of the corner, a flat-sided oval
      const oval = (w: number, h: number): Ring => ngon(12, 1, Math.PI / 12, 0, 0).map(([a, b]): [number, number] => [z + w * Math.sign(a) * Math.pow(Math.abs(a), 0.7), y + h * Math.sign(b) * Math.pow(Math.abs(b), 0.7)]);
      m.scope("socket", () => bar("red", 0.62, -0.03, oval(0.19, 0.172), oval(0.165, 0.152)));
      m.scope("mouth", () => bar("black", 0.02, -0.034, oval(0.143, 0.13)));
      m.scope("plunger", () => { bar("bufferBlack", -0.02, -0.42, round(10, 0.115, z, y), round(10, 0.095, z, y)); });
      // the head: a wide disc cut level above and below
      const head = (r: number, h: number): Ring => { const a = Math.asin(h / r); return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => (k < 5 ? -a + (a * k) / 2 : Math.PI - a + (a * (k - 5)) / 2)).map((t): [number, number] => [z + r * Math.cos(t), y + r * Math.sin(t)]); };
      m.scope("head", () => { bar("bufferBlack", -0.41, -0.445, head(0.25, 0.185)); bar("bufferBlack", -0.44, -0.47, head(0.25, 0.185), head(0.232, 0.172)); });
      m.scope("step", () => {
        // the shunter's red grab rail under the socket
        const s = Math.sign(z);
        const q = (d: number, dy: number, l: number): Vec3 => [X(d), dy, s * l];
        m.rod("red", q(0.1, 0.83, 0.72), q(-0.06, 0.8, 0.74), 0.012, 5, false);
        m.rod("red", q(-0.06, 0.8, 0.74), q(-0.06, 0.8, 0.98), 0.012, 5);
        m.rod("red", q(-0.06, 0.8, 0.98), q(0.22, 0.83, 1.0), 0.012, 5, false);
      });
    });
  });
  m.scope("coupling", () => {
    m.scope("slot", () => {
      n.plate("black", 0, 0.8, [[-0.1, -0.1], [0.1, -0.1], [0.1, 0.095], [-0.1, 0.095]], 0.012, 0.05);
      n.plate("black", 0, 1.0, [[-0.1, -0.1], [0.1, -0.1], [0.17, -0.05], [0.17, 0.07], [0.1, 0.12], [-0.1, 0.12], [-0.17, 0.07], [-0.17, -0.05]], 0.012, 0.05);
    });
    const hook = (y0: number, y1: number): Ring => [[-0.035, y0], [0.035, y0], [0.035, y1], [-0.035, y1]];
    bar("steelDark", 0.05, -0.2, hook(0.93, 1.1));
    bar("steelDark", -0.14, -0.2, hook(1.08, 1.15));
    for (const z of [-0.05, 0.05]) m.rod("steelDark", [X(-0.15), 1.02, z], [X(-0.1), 0.78, z], 0.018, 6);
    m.rod("steelDark", [X(-0.1), 0.78, -0.09], [X(-0.1), 0.78, 0.09], 0.03, 6);
    m.rod("steelDark", [X(-0.1), 0.78, 0], [X(-0.08), 0.62, 0], 0.028, 6);
    for (const z of [-0.055, 0.055]) m.rod("steelDark", [X(-0.09), 0.66, z], [X(-0.07), 0.47, z * 0.8], 0.016, 6);
    m.rod("steelDark", [X(-0.07), 0.47, -0.06], [X(-0.07), 0.47, 0.06], 0.02, 6);
  });
  m.scope("heating pipe", () => {
    // the oval opening at the viewer's left of the coupling, its red cock
    n.plate("black", -0.3, 0.75, ngon(10, 1, 0, 0, 0).map(([a, b]): Pt => [a * 0.1, b * 0.085]), 0.01, 0.04);
    m.rod("red", [X(0.12), 0.79, e * 0.36], [X(-0.02), 0.66, e * 0.34], 0.018, 6);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) {
      const p = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z];
      m.scope("cock", () => {
        m.rod("red", p(0.12, 0.85, 0.5), p(-0.07, 0.87, 0.5), 0.034, 6);
        m.rod("red", p(-0.04, 0.87, 0.5), p(-0.05, 0.99, 0.48), 0.013, 5);
      });
      const run = [p(-0.06, 0.86, 0.5), p(-0.17, 0.74, 0.52), p(-0.18, 0.56, 0.5), p(-0.09, 0.42, 0.44), p(0.0, 0.38, 0.36)];
      for (let i = 0; i + 1 < run.length; i++) m.rod("hose", run[i]!, run[i + 1]!, 0.027, 5);
      m.rod("red", run[4]!, p(0.05, 0.36, 0.28), 0.034, 6);
    }
  });
  // the apron's dark inner side under a floor of its own plan, so that nothing shows through the arches
  m.scope("apron lining", () => {
    const LATS = [-1.34, -1.24, -1.08, -0.86, -0.58, -0.3, 0, 0.3, 0.58, 0.86, 1.08, 1.24, 1.34];
    // the row of points at height y, `off` inside the skin, its ends at the arches' edges
    const row = (y: number, off: number): Vec3[] => {
      const mid = LATS.map((lat): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] - f.n[0] * off, y, f.p[2] - f.n[2] * off]; });
      const end = (z: number): Vec3 => [e * Math.max(balmArch(y) + 0.004, 7.865), y, Math.sign(z) * (at(TUCK, y) - off)];
      return [end(mid[0]![2]), ...mid, end(mid[mid.length - 1]![2])];
    };
    const rows = [row(0.55, -0.003), row(0.556, 0.02), row(0.62, 0.02), row(0.72, 0.02), row(0.88, 0.02)];
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < rows[j]!.length; i++) {
      const [a, b, c, d] = [rows[j]![i]!, rows[j]![i + 1]!, rows[j + 1]![i + 1]!, rows[j + 1]![i]!];
      m.facets("underframe", [a, b, c, a, c, d], j === 0 ? [0, -1, 0] : [-e, 0, -(a[2] + b[2]) / 2]);
    }
    const top = rows[4]!;
    const cap: Vec3[] = [];
    for (let i = 1; i + 1 < top.length; i++) cap.push(top[0]!, top[i]!, top[i + 1]!);
    m.facets("underframe", cap, [0, -1, 0]);
  });
  m.scope("rail guards", () => {
    for (const s of [-1, 1]) {
      const b = (d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, "bogieFrame", Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, ...side(s, z0, z1));
      b(0.62, 0.67, 0.31, 0.87, 0.7, 0.79);
      b(0.56, 0.6, 0.15, 0.32, 0.68, 0.81);
      b(0.59, 0.63, 0.25, 0.31, 0.71, 0.78);
    }
  });
}
