// The cab ends of the CSD M 240.0 (dmuM240.ts), both alike, read from photographs of M 240.0113 and
// M 240.0100 (assets/csd-m240/SOURCES.md): an end rounded in plan like half an ellipse, two large
// windscreens wrapped round it to the sides, a small rounded window between them over the luggage
// door's two leaves, two round lamps in domed housings, the big headlight on the roof's own dome.
//
// Three cameras (photo-m240-0113-fotojizda, -12 and photo-m-240-0100-2013-luzna) solved together from
// the buffers, wheels, windows and doors, about 1.5 px rms; features triangulated, metres, d behind
// the tip plane (|x| 8.82), lat from the centre line:
//   plan: 0.4 m flat, full width 0.95 m back; leaning back 0.15 m from the door's foot to the gutter
//   windscreens lat 0.38..1.48, d 0.17..0.82, y 1.98..2.87; middle window +-0.225, y 2.45..2.90
//   door leaves +-0.34, y 1.16..2.42; lamps lat 0.89, y 1.475, r 0.115; headlight y 3.30, r 0.165
//   the skin tucks in under 1.1 m; its foot at 0.545 m; gutter 3.03 m; crown 3.69 m

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import { CabNose, NOSE_HOLE, inRoundRect, type NoseLayer, type NoseQuery, type Pt } from "./cabNose.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

/** |x| of the end's tip plane, and how far behind it the face and the roof's dome meet the body. */
export const TIP = 8.82, FACE_JOIN = 0.985, DOME_JOIN = 2.3;
/** Heights: the red's edges, the shadow under the gutter, the gutter, the crown. */
export const RED0 = 0.91, RED1 = 1.785, SHADE = 3.0, GUTTER = 3.03, CROWN = 3.69;
/** The skin's foot and its half width by height: upright, tucked in under the floor. */
export const FOOT = 0.545;
export const TUCK: Pt[] = [[0.41, 1.255], [FOOT, 1.375], [0.6, 1.415], [0.745, 1.48], [RED0, 1.5]];
export const HALF: Pt[] = [...TUCK.slice(1), [GUTTER, 1.5]];
/** The roof's half width by height over the gutter. */
export const ROOF_HALF: Pt[] = [[GUTTER, 1.53], [3.1, 1.525], [3.2, 1.475], [3.3, 1.38], [3.4, 1.225], [3.5, 0.99], [3.58, 0.73], [3.64, 0.45], [CROWN, 0.02]];

/** The face's lean, and the corners. */
export const PROFILE: Pt[] = [[FOOT, 0.2], [0.6, 0.14], [0.7, 0.085], [0.85, 0.035], [1.05, 0.012], [1.16, 0.015], [GUTTER, 0.18]];
export const CORNER: Pt[] = [[FOOT, 1.2], [1.1, 1.3], [GUTTER, 1.3]];
export const CORNER_DEPTH: Pt[] = [[FOOT, 0.72], [1.1, 0.8], [GUTTER, 0.8]];
export const DOME_PROFILE: Pt[] = [[GUTTER, 0.15], [3.2, 0.225], [3.3, 0.33], [3.4, 0.49], [3.5, 0.75], [3.58, 1.08], [3.64, 1.5], [CROWN, 2.28]];

/** The arch over the bogie: its edge's x by height (the nose side), and the red's edge beside it. */
const ARCH: Pt[] = [[0.41, 8.2], [FOOT, 8.07], [0.62, 7.96], [0.69, 7.85], [0.725, 7.76], [0.745, 7.6]];
const CREAM: Pt[] = [[0.4, 8.42], [FOOT, 8.29], [0.68, 8.13], [0.79, 8.0], [0.86, 7.89], [0.895, 7.78], [RED0, 7.6]];
const edge = (t: Pt[], y: number): number => {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) if (y <= t[i]![0]) return t[i - 1]![1] + ((y - t[i - 1]![0]) / (t[i]![0] - t[i - 1]![0])) * (t[i]![1] - t[i - 1]![1]);
  return t[t.length - 1]![1];
};
export const archEdge = (y: number): number => edge(ARCH, y);

/** A windscreen pane, g inside its rubber: rounded, from its inner edge beside the door round to the side. */
function screen(q: NoseQuery, g: number): boolean {
  const u = Math.abs(q.u);
  if (u >= 2) return false;
  // along the skin: about 1.7 m of it round the corner; the inner edge leans out to the sill
  const s = u <= 1 ? Math.abs(q.lat) - 0.2 : (u - 1) * 1.7;
  const s0 = 0.165 + (2.87 - q.y) * 0.035;
  return inRoundRect(s, q.y, (s0 + 1.55) / 2, 2.42, (1.55 - s0) / 2 - g, 0.465 - g, 0.09 - g / 2);
}
const pane = (q: NoseQuery, g: number) => Math.abs(q.u) < 1.6 && inRoundRect(q.lat, q.y, 0, 2.675, 0.25 - g, 0.245 - g, 0.075 - g / 2);

/** Paint of the face, later over earlier; the base is the red. */
const LAYERS: NoseLayer[] = [
  { mat: "cream", where: { y: [RED1, 3.1] }, inside: (q) => q.y >= RED1 },
  { mat: "cream", name: "skirt edge", where: { y: [0, RED0] }, inside: (q) => q.y <= RED0 && TIP - q.d <= edge(CREAM, q.y) },
  { mat: NOSE_HOLE, name: "arch", where: { y: [0, 0.745] }, inside: (q) => q.y <= 0.745 && TIP - q.d <= archEdge(q.y) },
  ...[-1, 1].flatMap((k, i): NoseLayer[] => [
    { mat: "rubber", name: `windscreen ${i + 1} rubber`, where: { y: [1.9, 2.95] }, inside: (q) => q.u * k > 0 && screen(q, 0) },
    { mat: "glass", name: `windscreen ${i + 1} glass`, where: { y: [1.9, 2.95] }, inside: (q) => q.u * k > 0 && screen(q, 0.028) },
  ]),
  { mat: "rubber", name: "middle window rubber", where: { face: true, y: [2.4, 2.95] }, inside: (q) => pane(q, 0) },
  { mat: "glass", name: "middle window glass", where: { face: true, y: [2.4, 2.95] }, inside: (q) => pane(q, 0.025) },
];

const uniq = (ys: number[]): number[] => [...new Set(ys)].sort((a, b) => a - b);
const FACE_ROWS = uniq([FOOT, 0.6, 0.7, 0.85, 1.1, RED1, GUTTER]);

type P3 = [number, number, number];
const round = (n: number, r: number, z: number, y: number): Ring => ngon(n, r, Math.PI / n, z, y);

/** A solid of revolution about a line along x at (y, z): stations [d behind the tip, radius], foremost last. */
function turned(m: MeshBuilder, mat: string, e: number, y: number, z: number, st: ReadonlyArray<readonly [number, number]>, n = 16): void {
  const X = (d: number) => e * (TIP - d);
  for (let i = 0; i + 1 < st.length; i++) {
    const [[da, ra], [db, rb]] = [st[i]!, st[i + 1]!];
    const [a, b] = [[X(da), ra], [X(db), rb]].sort((p, q) => p[0]! - q[0]!) as [number[], number[]];
    m.sweep(mat, "x", round(n, a[1]!, z, y), a[0]!, round(n, b[1]!, z, y), b[0]!, false);
  }
  const [d, r] = st[st.length - 1]!;
  m.facets(mat, fan(round(n, r, z, y), X(d)), [e, 0, 0]);
}
const fan = (ring: Ring, x: number): Array<[number, number, number]> => {
  const out: Array<[number, number, number]> = [];
  for (let i = 1; i + 1 < ring.length; i++) for (const p of [ring[0]!, ring[i]!, ring[i + 1]!]) out.push([x, p[1], p[0]]);
  return out;
};

/** A hairline on the skin between two points, w wide, cut finely enough to follow it. */
function line(n: CabNose, mat: string, a: Pt, b: Pt, w: number, proud = 0.004): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const k = Math.max(1, Math.ceil(len / 0.25)), [nx, ny] = [(-(b[1] - a[1]) / len) * (w / 2), ((b[0] - a[0]) / len) * (w / 2)];
  const at = (t: number, s: number): Pt => [a[0] + (b[0] - a[0]) * t + s * nx, a[1] + (b[1] - a[1]) * t + s * ny];
  const tris: Pt[] = [];
  for (let i = 0; i < k; i++) {
    const [t, u] = [i / k, (i + 1) / k];
    tris.push(at(t, -1), at(u, -1), at(u, 1), at(t, -1), at(u, 1), at(t, 1));
  }
  n.decal(mat, tris, proud);
}

/** Lettering on the skin, its left edge at lat. */
function text(n: CabNose, s: string, lat: number, y: number, h: number, k = 0.55): void {
  n.decal("yellow", strokeText(s, lat, y, h, h * k, h * 0.13, false, h * 0.17), 0.006);
}
const width = (s: string, h: number, k = 0.55) => strokeWidth(s, h * k, h * 0.13);

/** One cab end: +1 the small compartment's (+X), -1 the luggage compartment's. */
export function m240Cab(m: MeshBuilder, e: number): void {
  const n = new CabNose(m, {
    e, xTip: TIP, dJoin: FACE_JOIN, dSide: FACE_JOIN - 0.01, profile: PROFILE, half: HALF, corner: CORNER, cornerDepth: CORNER_DEPTH,
    rows: FACE_ROWS, base: "red", layers: LAYERS, cols: [2, 9, 1, 1], tolerance: 0.012, noBottomCap: true, capTop: "gutterShade",
  });
  m.scope("skin", () => n.draw());
  // the shadow line under the gutter, on from the sides'
  const g = [0, 0.3, 0.6, 0.9, 1.15, 1.32, 1.42, 1.475, 1.498];
  m.scope("gutter line", () => { for (const s of [-1, 1]) for (let i = 0; i + 1 < g.length; i++) line(n, "gutterShade", [s * g[i]!, (SHADE + GUTTER) / 2], [s * g[i + 1]!, (SHADE + GUTTER) / 2], GUTTER - SHADE, 0.006); });
  m.scope("roof dome", () => new CabNose(m, {
    e, xTip: TIP, dJoin: DOME_JOIN, dSide: 1.3, profile: DOME_PROFILE, half: ROOF_HALF, corner: [[GUTTER, 1.33], [3.3, 1.22], [CROWN, 0.6]],
    cornerDepth: [[GUTTER, 0.82], [3.3, 0.95], [3.58, 0.9], [CROWN, 0.1]],
    rows: ROOF_HALF.map(([y]) => y), base: "roofCream", layers: [], cols: [2, 9, 1, 1], capBottom: "gutterShade",
  }).draw());

  m.scope("door", () => {
    // the frame's joint round the small window, the slot over the leaves, the two leaves' joints
    const R: Pt[] = [[-0.33, 2.43], [-0.33, 2.9], [-0.31, 2.955], [-0.26, 2.975], [0.26, 2.975], [0.31, 2.955], [0.33, 2.9], [0.33, 2.43]];
    for (let i = 0; i + 1 < R.length; i++) line(n, "creamSeam", R[i]!, R[i + 1]!, 0.011);
    line(n, "black", [-0.36, 2.42], [0.36, 2.42], 0.018, 0.005);
    for (const s of [-1, 1]) {
      line(n, "creamSeam", [s * 0.34, 2.41], [s * 0.35, RED1], 0.012);
      line(n, "redSeam", [s * 0.35, RED1], [s * 0.36, 1.16], 0.012);
      m.scope("handle", () => {
        const p = (y: number, out: number) => { const f = n.frameAt(s * 0.085, y); return [f.p[0] + f.n[0] * out, f.p[1], f.p[2]] as [number, number, number]; };
        m.rod("red", p(1.2, 0.05), p(1.36, 0.05), 0.011, 4);
        for (const y of [1.205, 1.355]) m.rod("red", p(y, -0.01), p(y, 0.05), 0.011, 4, false);
      });
    }
    line(n, "black", [0, 2.41], [0, 1.16], 0.016);
    line(n, "redSeam", [-0.36, 1.16], [0.36, 1.16], 0.012);
  });

  for (const [i, s] of [1, -1].entries()) {
    m.scope(`lamp ${i + 1}`, () => {
      const [y, z] = [1.475, s * 0.89];
      // the dome grows out of the corner; its lamp looks straight ahead
      m.scope("housing", () => turned(m, "red", e, y, z, [[0.5, 0.18], [0.17, 0.187], [0.09, 0.165], [0.05, 0.13]], 14));
      m.scope("rim", () => turned(m, "lampRim", e, y, z, [[0.09, 0.124], [0.02, 0.118]], 14));
      m.scope("lens", () => turned(m, "lampWarm", e, y, z, [[0.03, 0.1], [0.012, 0.1], [-0.004, 0.06]], 14));
    });
    m.scope("side marker", () => n.plate("wellRed", s * 1.2, 1.53, [[-0.045, -0.05], [0.045, -0.05], [0.045, 0.05], [-0.045, 0.05]], 0.055, 0.075));
    m.scope("wiper", () => {
      n.plate("cream", s * 0.88, 2.945, [[-0.115, -0.06], [0.115, -0.06], [0.115, 0.06], [-0.115, 0.06]], 0.055, 0.09);
      const p = (lat: number, y: number, out: number): [number, number, number] => { const f = n.frameAt(s * lat, y); return [f.p[0] + f.n[0] * out, f.p[1] + f.n[1] * out, f.p[2] + f.n[2] * out]; };
      m.rod("black", p(0.9, 2.875, 0), p(0.9, 2.875, 0.05), 0.016, 6);
      m.rod("black", p(0.9, 2.875, 0.045), p(0.62, 2.54, 0.04), 0.011, 5);
      m.rod("black", p(0.72, 2.7, 0.022), p(0.5, 2.3, 0.022), 0.011, 5);
    });
  }

  m.scope("top lamp", () => {
    m.scope("housing", () => turned(m, "roofCream", e, 3.3, 0, [[0.95, 0.12], [0.3, 0.158]], 14));
    m.scope("rim", () => turned(m, "lampRim", e, 3.3, 0, [[0.31, 0.172], [0.16, 0.172], [0.145, 0.162]], 16));
    m.scope("lens", () => turned(m, "lampWhite", e, 3.3, 0, [[0.16, 0.138], [0.138, 0.138], [0.12, 0.08]], 16));
  });

  m.scope("lettering", () => {
    m.scope("front number", () => {
      text(n, "M240", -1.47, 1.215, 0.105, 0.5);
      text(n, "0113", -1.47 + width("M240", 0.105, 0.5) + 0.035, 1.215, 0.07);
    });
    for (const [s, y] of [["V\u016eZ SM\u00cd B\u00ddT ZA\u0158AZEN", 1.555], ["JEN NA KONCI VLAKU", 1.475]] as const) {
      const t = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      text(n, t, -width(t, 0.05, 0.36) / 2, y, 0.05, 0.36);
    }
  });

  endGear(m, n, e);
}

/** Buffers in their red sockets, horns, the coupling in its slot, hoses, rail guards. */
function endGear(m: MeshBuilder, n: CabNose, e: number): void {
  const X = (d: number) => e * (TIP - d);
  const bar = (mat: string, d0: number, d1: number, ring: Ring, ring2 = ring) => {
    const [a, b] = [X(d0), X(d1)];
    if (a < b) m.sweep(mat, "x", ring, a, ring2, b);
    else m.sweep(mat, "x", ring2, b, ring, a);
  };
  m.scope("buffers", () => {
    for (const z of [-0.875, 0.875]) m.scope(z < 0 ? "buffer 1" : "buffer 2", () => {
      const y = 1.05;
      // the socket: a round fairing out of the corner
      m.scope("socket", () => bar("red", 0.6, -0.06, round(12, 0.19, z, y), round(12, 0.165, z, y)));
      m.scope("mouth", () => bar("black", 0.01, -0.064, round(8, 0.138, z, y)));
      m.scope("plunger", () => { bar("bufferBlack", -0.02, -0.25, round(8, 0.122, z, y)); bar("bufferBlack", -0.2, -0.38, round(8, 0.1, z, y)); });
      // the head: a wide disc cut level above and below
      const head = (r: number, h: number): Ring => { const a = Math.asin(h / r); return [...[0, 1, 2, 3, 4].map((k) => -a + (2 * a * k) / 4), ...[0, 1, 2, 3, 4].map((k) => Math.PI - a + (2 * a * k) / 4)].map((t) => [z + r * Math.cos(t), y + r * Math.sin(t)]); };
      m.scope("head", () => { bar("bufferBlack", -0.37, -0.405, head(0.25, 0.185)); bar("bufferBlack", -0.4, -0.43, head(0.235, 0.18), head(0.15, 0.12)); });
    });
  });
  m.scope("horns", () => { for (const s of [-1, 1]) n.plate("black", s * 0.89, 0.755, ngon(8, 0.1, 0, 0, 0), 0.012, 0.04); });
  m.scope("coupling", () => {
    m.scope("slot", () => n.plate("black", 0, 0.86, [[-0.1, -0.26], [0.1, -0.26], [0.1, 0.24], [0.06, 0.28], [-0.06, 0.28], [-0.1, 0.24]], 0.012, 0.05));
    const hook: Ring = [[-0.035, 0.93], [0.035, 0.93], [0.035, 1.12], [-0.035, 1.12]];
    bar("steelDark", 0.05, -0.2, hook);
    bar("steelDark", -0.14, -0.2, [[-0.035, 1.1], [0.035, 1.1], [0.035, 1.17], [-0.035, 1.17]]);
    // the screw coupling hung back on the hook
    for (const z of [-0.05, 0.05]) m.rod("steelDark", [X(-0.15), 1.02, z], [X(-0.1), 0.78, z], 0.018, 6);
    m.rod("steelDark", [X(-0.1), 0.78, -0.09], [X(-0.1), 0.78, 0.09], 0.03, 6);
    m.rod("steelDark", [X(-0.1), 0.78, 0], [X(-0.08), 0.62, 0], 0.028, 6);
    for (const z of [-0.055, 0.055]) m.rod("steelDark", [X(-0.09), 0.66, z], [X(-0.07), 0.5, z * 0.8], 0.016, 6);
    m.rod("steelDark", [X(-0.07), 0.5, -0.06], [X(-0.07), 0.5, 0.06], 0.02, 6);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) {
      const p = (d: number, y: number, z: number): [number, number, number] => [X(d), y, s * z];
      m.scope("cock", () => { n.plate("black", s * 0.42, 0.82, ngon(8, 0.09, 0, 0, 0), 0.011, 0.04); m.rod("red", p(0.12, 0.83, 0.42), p(-0.09, 0.86, 0.42), 0.032, 6); });
      const run = [p(-0.08, 0.86, 0.42), p(-0.19, 0.7, 0.45), p(-0.13, 0.46, 0.44), p(-0.02, 0.38, 0.36)];
      for (let i = 0; i + 1 < run.length; i++) m.rod("hose", run[i]!, run[i + 1]!, 0.026, 6, false);
      m.rod("red", run[3]!, p(0.04, 0.36, 0.28), 0.034, 6);
    }
  });
  // the apron's dark inner side under a floor of its own plan, so that nothing shows through the arches
  m.scope("apron lining", () => {
    const LATS = [-1.2, -0.95, -0.55, 0, 0.55, 0.95, 1.2];
    // the row of points at height y, `off` inside the skin, its ends at the arches' edges
    const row = (y: number, off: number): P3[] => {
      const mid = LATS.map((lat): P3 => { const f = n.frameAt(lat, y); return [f.p[0] - f.n[0] * off, y, f.p[2] - f.n[2] * off]; });
      const end = (z: number): P3 => [e * Math.max(archEdge(y) + 0.004, 7.79), y, Math.sign(z) * (edge(TUCK, y) - off)];
      return [end(mid[0]![2]), ...mid, end(mid[mid.length - 1]![2])];
    };
    const rows = [row(0.552, 0), row(0.556, 0.03), row(0.7, 0.03), row(0.88, 0.03)];
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < rows[j]!.length; i++) {
      const [a, b, c, d] = [rows[j]![i]!, rows[j]![i + 1]!, rows[j + 1]![i + 1]!, rows[j + 1]![i]!];
      m.facets("underframe", [a, b, c, a, c, d], j === 0 ? [0, -1, 0] : [-e, 0, -(a[2] + b[2]) / 2]);
    }
    const top = rows[3]!.map((p): [number, number] => [p[0], p[2]]);
    m.facets("underframe", top.slice(1, -1).flatMap((p, i) => [top[0]!, p, top[i + 2]!]).map(([x, z]): P3 => [x, 0.88, z]), [0, -1, 0]);
  });
  m.scope("rail guards", () => {
    for (const s of [-1, 1]) {
      const b = (d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, "bogieFrame", Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, ...side(s, z0, z1));
      b(0.62, 0.67, 0.31, 0.87, 0.68, 0.8);
      b(0.56, 0.6, 0.12, 0.34, 0.62, 0.88);
      b(0.59, 0.63, 0.25, 0.32, 0.7, 0.78);
    }
  });
}
