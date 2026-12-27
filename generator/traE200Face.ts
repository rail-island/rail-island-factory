// The cab front of Taiwan Railway's E200, E300 and E400 (traE200.ts): the painted surface (cabNose.ts) with
// its crease, screens and V, what stands on it, and the striped plough with the coupler, hoses and jumpers.
// The jumpers tell the E200 and E400, which feed the coaches, from the E300.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, NoseQuery, Pt } from "./cabNose.ts";
import { drawCabFace, type SeriesCabFace } from "./seriesCab.ts";
import { rect, roundRect } from "./czElectricKit.ts";
import { block } from "./vehicleParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { along, at, CAB, COUPLER, CROWN, cut, fan, FOOT, JOIN, LEDGE, LINE, PROFILE, quad, ROOF_EDGE, SCREEN, TIP, V_FOOT, V_TOP, vee, type GeClass, type GeStripes } from "./traE200Shape.ts";

/** Inside a windscreen (s its side, seen by the viewer) grown by g: a rounded box whose outer edge leans in upward. */
function inScreen(q: NoseQuery, s: number, g: number): boolean {
  const l = q.lat * s, [y0, y1] = [SCREEN.y[0] - g, SCREEN.y[1] + g];
  if (l < SCREEN.lat[0] - g || q.y < y0 || q.y > y1 || Math.abs(q.u) > 2) return false;
  const outer = SCREEN.lat[1] + g + ((SCREEN.head - SCREEN.lat[1]) * (q.y - SCREEN.y[0])) / (SCREEN.y[1] - SCREEN.y[0]);
  if (l > outer) return false;
  const r = SCREEN.r + g;
  const dx = Math.max(SCREEN.lat[0] - g + r - l, l - (outer - r)), dy = Math.max(y0 + r - q.y, q.y - (y1 - r));
  return dx <= 0 || dy <= 0 || dx * dx + dy * dy <= r * r;
}

const LAYERS: NoseLayer[] = [
  { mat: "roofTan", name: "roof", where: { y: [ROOF_EDGE, CROWN] }, inside: (q) => q.y >= ROOF_EDGE && q.d >= 0.96 },
  { mat: "cream", name: "stripe", where: { y: [V_FOOT[0]![1], LINE.thin] }, inside: (q) => { const l = Math.abs(q.lat); return Math.abs(q.u) >= 2 ? q.y >= LINE.cream && q.y <= LINE.thin : q.y >= at(V_FOOT, l) && q.y <= at(V_TOP, l); } },
  ...[-1, 1].flatMap((s): NoseLayer[] => [
    { mat: "rubber", name: "windscreen rubber", where: { face: true, y: [SCREEN.y[0] - 0.03, SCREEN.y[1] + 0.03] }, inside: (q) => inScreen(q, s, SCREEN.rubber) },
    { mat: "screenGlass", name: "windscreen", where: { face: true, y: [SCREEN.y[0], SCREEN.y[1]] }, inside: (q) => inScreen(q, s, 0) },
  ]),
];

const PLATE_INK = { width: 0.78, weight: 0.19, gap: 0.17 };

function fittings(m: MeshBuilder, n: CabNose, e: number, g: GeClass): void {
  const on = (lat: number, y: number, off: number): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * off, f.p[1] + f.n[1] * off, f.p[2] + f.n[2] * off]; };
  const line = (mat: string, pts: readonly Vec3[], r: number, k = 4): void => { for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, k, i === 1 || i === pts.length - 1); };
  const disc = (r: number, k: number): Pt[] => ngon(k, r, 0, 0, 0) as Pt[];
  m.scope("number plates", () => {
    for (const s of [-1, 1]) {
      n.decal("plateRim", fan(roundRect(-0.226, 0.226, -0.107, 0.107, 0.055, 2) as Pt[]).map(([l, y]): Pt => [s * 0.685 + l, 2.596 + y]), 0.005);
      n.plate("plateBlack", s * 0.685, 2.596, roundRect(-0.202, 0.202, -0.083, 0.083, 0.035, 2) as Pt[], 0.026, 0.03);
      const h = 0.122, w = wordWidth(g.number, h, PLATE_INK);
      n.decal("white", letters(g.number, s * 0.685 - w / 2, 2.596 - h / 2, h, false, PLATE_INK) as Pt[], 0.031);
      // the little rain bar over the plate
      line("orange", [on(s * 0.4, 2.714, 0.03), on(s * 0.95, 2.714, 0.03)], 0.012);
    }
  });
  m.scope("headlamps", () => {
    const x = 7.6, box = (r: number, a: number, b: number): Pt[] => roundRect(-a, a, 3.705 - b, 3.705 + b, r, 2) as Pt[];
    const ring = (q: readonly Pt[], xx: number): Vec3[] => q.map(([z, y]): Vec3 => [e * xx, y, z]);
    m.slab("cream", ring(box(0.055, 0.247, 0.155), x - 0.02), [-e * 0.46, 0, 0]);
    m.slab("caseCream", ring(box(0.045, 0.232, 0.14), x), [-e * 0.03, 0, 0]);
    for (const s of [-1, 1]) {
      const o = ngon(14, 0.094, 0, s * 0.102, 3.712) as Pt[], i = ngon(14, 0.08, 0, s * 0.102, 3.712) as Pt[];
      m.facets("lampRim", fan(ring(o, x + 0.006)), [e, 0, 0]);
      m.facets("lampHead", fan(ring(i, x + 0.012)), [e, 0, 0]);
    }
  });
  m.scope("marker lamps", () => {
    for (const s of [-1, 1]) {
      n.plate("cream", s * 0.773, 3.605, disc(0.084, 8), 0.03, 0.09);
      n.plate(g.rim ? "caseCream" : "lampRing", s * 0.773, 3.605, disc(0.064, 8), 0.045, 0.03);
      n.decal("lampRed", fan(disc(0.047, 8)).map(([l, y]): Pt => [s * 0.773 + l, 3.605 + y]), 0.051);
    }
  });
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      const arms: ReadonlyArray<readonly [Pt, Pt, Pt, Pt]> = [[[0.934, 3.545], [0.56, 3.36], [0.74, 3.375], [0.385, 3.345]], [[0.385, 3.55], [0.165, 3.215], [0.18, 3.37], [0.145, 3.065]]];
      for (const [a, b, c, d] of arms) {
        const p = (q: Pt, off: number): Vec3 => on(s * q[0], q[1], off);
        n.plate("lampBox", s * a[0], a[1], disc(0.022, 4), 0.05, 0.06);
        m.rod("wiperArm", p(a, 0.045), p(b, 0.045), 0.0095, 3);
        m.rod("rubber", p(c, 0.028), p(d, 0.028), 0.009, 3);
      }
    }
  });
  // the round latch with its bar under each outer screen corner
  m.scope("latches", () => {
    for (const s of [-1, 1]) {
      n.plate("cream", s * 1.075, 2.795, disc(0.055, 6), 0.03, 0.03);
      line("creamDark", [on(s * 0.95, 2.812, 0.035), on(s * 1.215, 2.8, 0.035)], 0.014);
    }
  });
  m.scope("brow bead", () => {
    // the roof sheet's edge over the brow
    const ys = [3.59, 3.7, 3.78, 3.84];
    const edge = (s: number): Vec3[] => ys.map((y): Vec3 => {
      let lat = at(CAB, y);
      for (let k = 0; k < 24; k++) { const q = n.at(n.uAt(lat, y), y); if (q.d <= 0.96) break; lat -= 0.03; }
      const p = n.at(n.uAt(s * lat, y), y).p;
      return [p[0], p[1] + 0.004, p[2]];
    });
    const l = edge(-1), r = edge(1).reverse();
    line(g.rim ? "cream" : "roofTan", [...l, ...r], g.rim ? 0.03 : 0.014, 4);
  });
  m.scope("brackets", () => {
    for (const s of [-1, 1]) {
      n.plate("orange", s * 1.125, 1.668, rect(-0.028, -0.065, 0.028, 0.065) as Pt[], 0.075, 0.09);
      line("orangeDark", [on(s * 0.59, 1.588, 0), on(s * 0.59, 1.588, 0.075), on(s * 0.925, 1.588, 0.075), on(s * 0.925, 1.588, 0)], 0.011, 3);
    }
  });
  // the uncoupling rod on four brackets, its cranks at the coupler and the corners, the cable between
  m.scope("uncoupling rod", () => {
    for (const s of [-1, 1]) {
      const y = 1.468;
      line("orangeDark", [on(s * 1.33, 1.06, 0.1), on(s * 1.33, y - 0.03, 0.115), on(s * 1.3, y, 0.115), on(s * 0.36, y, 0.115), on(s * 0.3, y - 0.05, 0.115), on(s * 0.38, y - 0.09, 0.115)], 0.014, 3);
      for (const l of [1.13, 0.44]) n.plate("orangeDark", s * l, y + 0.025, rect(-0.035, -0.05, 0.035, 0.05) as Pt[], 0.125, 0.13);
    }
    line("seam", [on(0.33, 1.435, 0.12), on(0.2, 1.345, 0.13), on(0.07, 1.302, 0.135), on(-0.07, 1.302, 0.135), on(-0.2, 1.345, 0.13), on(-0.33, 1.435, 0.12)], 0.012, 3);
    const c = e * (TIP + 0.13);
    line("seam", [[c, 1.0, 0.03], [c, 1.4, 0.03], [c, 1.42, 0], [c, 1.4, -0.03], [c, 1.0, -0.03]], 0.009, 3);
  });
  m.scope("hatches", () => {
    const t = 0.006;
    for (const s of [-1, 1]) {
      const [a, b] = s > 0 ? [0.812, 1.228] : [-1.228, -0.812], [y0, y1] = [1.172, 1.37];
      n.decal("seam", [rect(a, y0, b, y0 + t), rect(a, y1 - t, b, y1), rect(a, y0 + t, a + t, y1 - t), rect(b - t, y0 + t, b, y1 - t)].flatMap((r) => fan(r as Pt[])), 0.004);
      n.plate("orangeDark", s * 1.082, 1.262, disc(0.044, 8), 0.008, 0.012);
      n.decal("seam", fan(disc(0.03, 8)).map(([l, y]): Pt => [s * 1.082 + l, 1.262 + y]), 0.013);
      const ink = { width: 0.8, weight: 0.16, gap: 0.25 }, word = (txt: string, c: number): void => n.decal("white", letters(txt, c - wordWidth(txt, 0.03, ink) / 2, 1.232, 0.03, false, ink) as Pt[], 0.004);
      word("MR", s * 0.72);
    }
  });
}

const BANDS = [[FOOT, LINE.belt, "orange"], [LINE.belt, CROWN + 1, "cream"]] as const;
const face = (e: number, g: GeClass): SeriesCabFace => ({
  dJoin: JOIN, dSide: 1.02,
  profile: PROFILE,
  corner: [[FOOT, 0.17], [SCREEN.y[1], 0.16], [CROWN, 0.05]],
  cornerDepth: [[FOOT, 0.2], [2.7, 0.22], [SCREEN.y[1], 0.26], [ROOF_EDGE, 0.22], [CROWN, 0.02]],
  cols: [1, 3, 1, 1], tolerance: 0.025,
  rows: [FOOT, LEDGE, LEDGE + 0.012, LINE.belt, 2.95, 3.46, ROOF_EDGE, 3.7, 3.8, CROWN],
  roofFrom: CROWN + 1, wrap: true,
  reshape: (lat, y, d) => d + vee(y) * lat,
  layers: LAYERS, panes: [],
  fittings: (m, n) => fittings(m, n, e, g),
});

// --- the plough -----------------------------------------------------------------------

/** The plough's plate: its foot, the height its corners are cut off from, how far behind the face it stands. */
export const PLOUGH = { y: [0.19, 0.34], half: 1.36, corner: [1.45, 0.13], back: 0.1 } as const;
const PLOUGH_X = TIP - PLOUGH.back;
/** Nothing yellow is painted behind the coupler's hoses: under this height, this near the middle. */
const BARE = { y: 0.55, z: 0.76 } as const;

function plough(m: MeshBuilder, e: number, { lean, yellow }: GeStripes): void {
  const X = (z: number): number => (z <= PLOUGH.half ? PLOUGH_X - vee(0) * z : PLOUGH_X - vee(0) * PLOUGH.half - ((z - PLOUGH.half) / (PLOUGH.corner[0] - PLOUGH.half)) * PLOUGH.corner[1]);
  const back = (y: number): number => 7.2 - ((y - 0.21) / 0.93) * 0.53;
  const top = FOOT + 0.02, [y0, y1] = PLOUGH.y, h = 1.17;
  const side = (y: number): number => (y >= y1 ? PLOUGH.corner[0] : h + ((y - y0) / (y1 - y0)) * (PLOUGH.corner[0] - h));
  const P = (s: number, z: number, y: number, d = 0): Vec3 => [e * (X(z) + d), y, s * z];
  // one half's front: the flat plate and its short corner facet, as [z, y] outlines
  const flat: Pt[] = [[0, y0], [h, y0], [PLOUGH.half, y0 + ((PLOUGH.half - h) / (PLOUGH.corner[0] - h)) * (y1 - y0)], [PLOUGH.half, top], [0, top]];
  const corner: Pt[] = [[PLOUGH.half, flat[2]![1]], [PLOUGH.corner[0], y1], [PLOUGH.corner[0], top], [PLOUGH.half, top]];
  for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
    m.facets("black", fan(flat).map(([z, y]) => P(s, z, y)), [e, 0, 0.28 * s]);
    m.facets("black", fan(corner).map(([z, y]) => P(s, z, y)), [e, 0, s]);
    const z = PLOUGH.corner[0];
    m.scope("side", () => m.facets("black", fan<Vec3>([P(s, z, y1), P(s, z, top), [e * back(top), top, s * z], [e * back(y1), y1, s * z]]), [0, 0, s]));
    m.scope("chamfer", () => m.facets("black", fan<Vec3>([P(s, h, y0), P(s, PLOUGH.half, flat[2]![1]), P(s, z, y1), [e * back(y1), y1, s * z], [e * back(y0), y0, s * h]]), [0, -1, s]));
    m.scope("stripes", () => {
      const middle = cut(cut(flat, 1, 0, BARE.z), 0, -1, -BARE.y), outer = cut(flat, -1, 0, -BARE.z);
      for (const [a, b] of yellow) for (const part of [middle, outer, corner]) {
        // z - lean * y between the stripe's edges
        let q = cut(part, 1, -lean, b - lean * FOOT);
        q = cut(q, -1, lean, -(a - lean * FOOT));
        q = cut(cut(q, 0, 1, FOOT - 0.012), 0, -1, -(y0 + 0.07));
        if (q.length > 2) m.facets("hazard", fan(q).map(([zz, y]) => P(s, zz, y, 0.006)), [e, 0, part === corner ? s : 0.28 * s]);
      }
    });
  });
  m.scope("back", () => {
    const w = [y0, y1, top].map((y): [number, number] => [y, side(y)]);
    for (let i = 1; i < w.length; i++) { const [a, b] = [w[i - 1]!, w[i]!]; m.facets("black", quad([e * back(a[0]), a[0], -a[1]], [e * back(a[0]), a[0], a[1]], [e * back(b[0]), b[0], b[1]], [e * back(b[0]), b[0], -b[1]]), [-e, -0.5, 0]); }
    m.facets("black", fan<Vec3>([P(1, 0, y0), P(1, h, y0), [e * back(y0), y0, h], [e * back(y0), y0, -h], P(-1, h, y0)]), [0, -1, 0]);
  });
  // the footboard, its thicker middle under the coupler
  m.scope("footboard", () => {
    const board = (zz: number, a: number, b: number, front: number, y: number, yy: number): void => {
      for (const s of [-1, 1]) slab(m, "beam", [[front, 0], [front - 0.3 * zz, s * zz], [front - 0.3 * zz - a, s * zz], [front - b, 0]].map(([x, z]) => [e * x!, z!]), y, yy);
    };
    board(1.17, 0.3, 0.34, 8.16, 0.115, 0.265);
    board(0.68, 0.26, 0.3, 8.13, 0.255, 0.39);
  });
}

/** An upright solid over a convex [x, z] outline of either winding, closed at its top and foot. */
function slab(m: MeshBuilder, mat: string, q: readonly Pt[], y0: number, y1: number): void {
  let area = 0;
  q.forEach(([x, z], i) => { const n = q[(i + 1) % q.length]!; area += x * n[1] - n[0] * z; });
  const r = (area > 0 ? q.slice().reverse() : q.slice()).map(([x, z]): [number, number] => [x, z]);
  m.prism(mat, r, y0, y1);
  m.cap(mat, r, y0, false);
}

/** The knuckle coupler with its guard, pin and pocket. */
function coupler(m: MeshBuilder, e: number): void {
  const { x, y } = COUPLER, X = (a: number, b: number): [number, number] => along(e, a, b);
  block(m, "iron", ...X(7.75, x - 0.36), y - 0.09, y + 0.09, -0.085, 0.085);
  block(m, "ironDark", ...X(7.78, 7.96), y - 0.2, y + 0.24, -0.21, 0.21);
  // the head in two convex pieces, the knuckle swung across it
  const R = (q: readonly Pt[]): Pt[] => q.map(([a, z]) => [e * a, e * z]);
  slab(m, "iron", R([[x - 0.38, -0.1], [x - 0.24, -0.2], [x - 0.04, -0.2], [x, -0.13], [x - 0.03, -0.03], [x - 0.38, 0.1]]), y - 0.165, y + 0.165);
  slab(m, "iron", R([[x - 0.38, 0.09], [x - 0.15, 0.005], [x - 0.14, 0.17], [x - 0.24, 0.2]]), y - 0.16, y + 0.16);
  slab(m, "ironDark", R([[x - 0.145, 0.05], [x - 0.02, 0.09], [x - 0.02, 0.2], [x - 0.2, 0.26], [x - 0.24, 0.2]]), y - 0.13, y + 0.13);
  m.rod("iron", [e * (x - 0.13), y - 0.24, e * 0.14], [e * (x - 0.13), y + 0.21, e * 0.14], 0.03, 6);
}

/** Hoses at the end; with `jumpers` the three-phase cables, their plugs and their sockets. `lat` is the viewer's right. */
function hoses(m: MeshBuilder, e: number, jumpers: GeClass["jumpers"]): void {
  const P = (lat: number, y: number, off: number): Vec3 => [e * (PLOUGH_X - vee(0) * Math.abs(lat) + off), y, -e * lat];
  const hose = (mat: string, pts: readonly Vec3[], r: number): void => { for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, r > 0.025 ? 5 : 3, i === 1 || i === pts.length - 1); };
  for (const s of [-1, 1]) m.scope("air hose", () => {
    m.rod("valve", P(s * 0.64, 1.08, 0.02), P(s * 0.64, 1.02, 0.15), 0.036, 6);
    hose("hose", [P(s * 0.64, 1.04, 0.13), P(s * 0.67, 0.92, 0.17), P(s * 0.75, 0.76, 0.16), P(s * 0.87, 0.6, 0.13), P(s * 0.99, 0.5, 0.09)], 0.022);
    hose("valve", [P(s * 0.99, 0.5, 0.09), P(s * 1.07, 0.46, 0.06)], 0.034);
  });
  m.scope("brake hose", () => {
    m.rod("hoseRed", P(0.4, 0.98, 0.03), P(0.41, 0.9, 0.16), 0.045, 6);
    hose("hose", [P(0.4, 0.92, 0.15), P(0.35, 0.72, 0.24), P(0.22, 0.56, 0.26), P(0.05, 0.505, 0.24), P(-0.1, 0.51, 0.2)], 0.03);
    hose("hoseRed", [P(-0.1, 0.51, 0.2), P(-0.24, 0.52, 0.16)], 0.036);
  });
  if (jumpers === "none") return;
  m.scope("jumpers", () => {
    [1.27, 1.15, 1.025].forEach((l, i) => {
      m.rod(jumpers, P(-l, 1.03, 0.08), P(-l, 1.03, 0.14), 0.056, 8);
      hose(jumpers, [P(-l, 0.98, 0.11), P(-l + 0.015, 0.84, 0.12)], 0.022);
      const low = 0.37 + i * 0.035, out = 0.14 + i * 0.05;
      hose("hose", [P(-l + 0.015, 0.84, 0.12), P(-1.0 + i * 0.04, low + 0.04, out)], 0.02);
      hose("cableYellow", [P(-1.0 + i * 0.04, low + 0.04, out), P(-0.82 + i * 0.02, low, out), P(-0.62, low + 0.07, out - 0.03), P(-0.5 + i * 0.03, 0.62, 0.07)], 0.02);
      hose("hose", [P(-0.5 + i * 0.03, 0.62, 0.07), P(-0.46 + i * 0.03, 0.76, 0.0)], 0.02);
    });
    // the three sockets under their lid, and the black control socket with its chain
    for (const l of [0.43, 0.55, 0.67]) m.rod("lidRed", P(l, 0.64, 0.0), P(l, 0.62, 0.13), 0.066, 7);
    m.rod("ironDark", P(0.38, 0.735, 0.08), P(0.72, 0.735, 0.08), 0.03, 6);
    m.rod("ironDark", P(0.96, 0.78, 0.0), P(0.96, 0.76, 0.14), 0.085, 8);
    m.rod("ironDark", P(0.85, 0.9, 0.05), P(1.05, 0.9, 0.05), 0.035, 5);
    hose("ironDark", [P(0.96, 0.7, 0.08), P(0.96, 0.52, 0.05)], 0.018);
  });
}

/** One whole cab end below and on the skin: e = 1 the front, -1 the rear. */
export function traE200End(m: MeshBuilder, e: number, g: GeClass): void {
  m.scope("face", () => drawCabFace(m, face(e, g), e, TIP, CAB, { sides: [], face: BANDS, roof: "roofTan", skirt: "orange", S: CROWN + 1, A: FOOT, number: "" }));
  m.scope("plough", () => plough(m, e, g.stripes));
  m.scope("coupler", () => coupler(m, e));
  m.scope("hoses", () => hoses(m, e, g.jumpers));
}
