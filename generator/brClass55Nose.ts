// The cabs of the British Rail Class 55 Deltic (brClass55.ts), two painted surfaces an end (cabNose.ts).
// The nose is 1.7 m long, as wide as the body and high - it stops only 0.7 m under the roof: its plan is
// one broad bow running into the sides, its section a rounded slab. Over it stands the cab front: two big
// curved windscreens under an arch, swept back to a point low on the side. On the nose the headcode box,
// with its blind or plated over with two marker lamps; the skirt hangs down round the buffers, cut away
// between them. Measured on photographs (assets/br-class-55/SOURCES.md).
//
// Metres; d is the distance behind the surface's own tip, lat the lateral position seen from ahead.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { roundRect } from "./czElectricKit.ts";
import { drawCabFace, type SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE, type CabNose, type NoseLayer, type Pt } from "./cabNose.ts";
import { ahead, boss, face, off, within } from "./brClass37Nose.ts";
import { BAND, CAB_BACK, CROWN, FOOT, GREY, SECTION, WAIST, box, lay, louvre, strip, type C55Livery } from "./brClass55Body.ts";

/** The nose's tip, its foot round the buffers, and its section: the body's below the waist, a rounded slab over it. */
export const TIP = 10.16, NOSE_FOOT = 0.91;
export const NOSE_HALF: Pt[] = [[NOSE_FOOT, 1.2], ...SECTION.filter(([y]) => y < WAIST - 0.01), [WAIST, 1.315], [2.78, 1.28], [2.9, 1.235], [3.02, 1.14], [3.11, 0.98], [3.17, 0.78], [3.21, 0.54], [3.245, 0.28], [3.285, 0.05]];
/** Its centre line: upright, leaning back a little, rolled over at the top, then the long crown. */
const NOSE_LINE: Pt[] = [[NOSE_FOOT, 0.01], [1.3, 0], [2.1, 0.02], [2.6, 0.055], [2.78, 0.08], [2.9, 0.115], [3.02, 0.18], [3.11, 0.27], [3.17, 0.39], [3.21, 0.56], [3.245, 0.85], [3.285, 1.8]];
/** The yellow end runs back round the corners to here (d behind the tip). */
const END = 0.41;
/** The opening between the buffers: its half width by height, below `top`. */
const CUT = { top: 1.3, hw: [0.7, 0.57] } as const;

/** Behind the buffers the skirt's foot runs up to the body's, between these d. */
const STEP = [0.5, 0.64] as const;

/** The cab front's own tip (hidden in the nose) and its centre line. */
const CAB_TIP = 8.86;
const CAB_LINE: Pt[] = [[WAIST, 0], [3.35, 0.415], [3.77, 0.62], [3.84, 0.69], [3.9, 0.82], [CROWN, 1.04]];
/** The cream's front edge on the nose's flank, |x|. */
const EDGE = 8.375;
/** The seam between the cab front and the side, u by height, down to the point on the nose's flank. */
const SEAM: Pt[] = [[8.375, 2.7], [8.265, 2.9], [8.14, 3.11], [8.04, 3.33], [7.985, 3.5]];

/** A windscreen's outline, |lat| and height. */
export const PANE: Pt[] = [[0.075, 3.42], [0.13, 3.38], [0.53, 3.335], [0.84, 3.285], [1.0, 3.25], [1.045, 3.265], [1.055, 3.33], [0.97, 3.465], [0.79, 3.6], [0.55, 3.7], [0.33, 3.755], [0.13, 3.785], [0.085, 3.765]];

/** The bow of the plan, so that the nose and the parts on it stand at the right depth (cabNose.ts). */
const noseFace = (l: C55Livery): SeriesCabFace => {
  const green = l.mark === "roundel";
  return {
    dJoin: TIP - CAB_BACK,
    dSide: 0.53,
    profile: NOSE_LINE,
    corner: [[NOSE_FOOT, 0.75], [2.78, 0.75], [3.02, 0.62], [3.11, 0.5], [3.17, 0.36], [3.245, 0.12], [3.285, 0.02]],
    cornerDepth: [[NOSE_FOOT, 0.45], [2.78, 0.45], [3.02, 0.41], [3.11, 0.36], [3.17, 0.26], [3.245, 0.1], [3.285, 0.02]],
    bulge: [[NOSE_FOOT, 0.035], [3.02, 0.04], [3.17, 0.05], [3.285, 0.02]],
    cols: [2, 5, 1, 1],
    tolerance: 0.04,
    rows: [NOSE_FOOT, 1.04, 1.3, BAND, 1.67, 2.1, WAIST, 2.78, 2.9, 3.02, 3.11, 3.17, 3.21, 3.245, 3.285],
    roofFrom: 9,
    wrap: true,
    panes: [],
    layers: [
      ...(green
        ? [
          { mat: "band", name: "lime band", where: { y: [0, BAND] as const }, inside: (q) => q.y < BAND },
          { mat: "yellow", name: "yellow panel", where: { face: true, y: [1.645, 2.785] as const }, inside: (q) => q.y > 1.645 && q.y < 2.785 && Math.abs(q.lat) < 0.8 - Math.max(0, 0.05 - Math.min(q.y - 1.645, 2.785 - q.y)) },
          // the cream comes down onto the nose behind the seam
          { mat: "cream", name: "cream behind the seam", where: { side: true, y: [2.71, 3.02] as const }, inside: (q) => q.side && q.y >= 2.71 && q.y < 3.02 && q.d >= TIP - EDGE },
        ] satisfies NoseLayer[]
        : [{ mat: "yellow", name: "yellow end", inside: (q) => q.d <= END }] satisfies NoseLayer[]),
      { mat: NOSE_HOLE, name: "between the buffers", where: { face: true, y: [0, CUT.top] }, inside: (q) => q.y < CUT.top && Math.abs(q.lat) < CUT.hw[0] + ((CUT.hw[1] - CUT.hw[0]) * (q.y - NOSE_FOOT)) / (CUT.top - NOSE_FOOT) },
      { mat: NOSE_HOLE, name: "over the bogie", where: { y: [0, FOOT] }, inside: (q) => q.d > STEP[0] && q.y < NOSE_FOOT + ((FOOT - NOSE_FOOT) * (q.d - STEP[0])) / (STEP[1] - STEP[0]) },
    ],
    wheelCut: { d: STEP[1], y: FOOT },
    fittings: (m, n) => m.scope("nose fittings", () => noseFittings(m, n, l)),
  };
};

function noseFittings(m: MeshBuilder, n: CabNose, l: C55Livery): void {
  const e = n.s.e, lamps = l.form === "lamps", skin = lamps ? "yellow" : "body", edge = lamps ? "yellowDark" : "fitting", low = lamps ? "yellow" : "band";
  const O = (w: number, y0: number, y1: number, r: number, k = 3): Pt[] => roundRect(-w, w, y0, y1, r, k) as Pt[];
  m.scope("skirt underside", () => {
    // closed from below, but for the opening between the buffers and its two cheeks
    const edge: Vec3[] = [];
    for (let i = 0; i <= 24; i++) { const p = n.at(1 + i / 12, NOSE_FOOT).p; if (Math.abs(p[2]) > CUT.hw[0] && e * p[0] > TIP - STEP[0]) edge.push(p); }
    const xb = e * (TIP - STEP[0]), xf = e * n.at(n.uAt(CUT.hw[0], NOSE_FOOT), NOSE_FOOT).p[0], xt = TIP - 0.005, y = NOSE_FOOT - 0.001;
    for (const s of [-1, 1]) {
      const at = (x: number, z: number): Vec3 => [e * x, y, s * z], q = edge.map((p) => at(e * p[0] + 0.004, Math.abs(p[2]) + 0.006));
      const ring = [at(TIP - STEP[0], CUT.hw[0]), at(xf, CUT.hw[0]), ...q, at(TIP - STEP[0], 1.205)], t: Vec3[] = [];
      for (let i = 1; i + 1 < ring.length; i++) t.push(ring[0]!, ring[i]!, ring[i + 1]!);
      m.facets("under", t, [0, -1, 0]);
      const [a, b, c, d]: Vec3[] = [[e * 9.93, y, s * CUT.hw[0]], [e * xf, y, s * CUT.hw[0]], [e * xt, CUT.top, s * CUT.hw[1]], [e * 9.93, CUT.top, s * CUT.hw[1]]];
      m.facets("under", [a!, b!, c!, a!, c!, d!], [0, 0, -s]);
    }
    m.facets("under", [[e * 9.93, CUT.top, -0.58], [e * (TIP + 0.005), CUT.top, -0.58], [e * (TIP + 0.005), CUT.top, 0.58], [e * 9.93, CUT.top, -0.58], [e * (TIP + 0.005), CUT.top, 0.58], [e * 9.93, CUT.top, 0.58]], [0, -1, 0]);
    const x2 = e * (TIP - STEP[1]), y2 = FOOT + 0.002;
    m.facets("under", [[xb, y, -1.199], [xb, y, 1.199], [x2, y2, 1.214], [xb, y, -1.199], [x2, y2, 1.214], [x2, y2, -1.214]], [-e, -1, 0]);
  });
  m.scope("headcode box", () => {
    const x = TIP + 0.06;
    m.scope("housing", () => boss(m, "yellow", e, O(0.7, 2.21, 2.745, 0.1), TIP - 0.12, x - 0.03));
    m.scope("front", () => boss(m, "yellow", e, O(0.67, 2.235, 2.72, 0.09), x - 0.03, x));
    if (lamps)
      for (const s of [-1, 1])
        m.scope("marker lamp", () => {
          m.scope("rim", () => boss(m, "black", e, ngon(16, 0.105, 0, s * 0.44, 2.47) as Pt[], x - 0.01, x + 0.01));
          m.scope("lens", () => face(m, "lampHead", e, ngon(16, 0.086, 0, s * 0.44, 2.47) as Pt[], x + 0.014));
        });
    else {
      m.scope("rim", () => face(m, "winFrame", e, O(0.605, 2.25, 2.665, 0.07), x + 0.005));
      m.scope("blind", () => face(m, "black", e, O(0.565, 2.29, 2.63, 0.05), x + 0.01));
      m.scope("code", () => [...l.code].forEach((ch, i) => ahead(m, "white", e, ch, -0.405 + i * 0.27, 2.325, 0.265, x + 0.015)));
    }
  });
  m.scope("grab rail", () => { for (const s of [-1, 1]) m.rod(edge, off(n, s * 0.3, 2.785, -0.01), off(n, s * 0.3, 2.785, 0.05), 0.012, 4, false); m.rod(edge, off(n, -0.31, 2.785, 0.05), off(n, 0.31, 2.785, 0.05), 0.012, 5); });
  m.scope("top lamp iron", () => { n.plate(edge, 0, 2.865, box(-0.09, 0.09, -0.018, 0.018), 0.02, 0.04); m.rod(edge, off(n, 0, 2.86, 0.04), [e * (TIP - 0.05), 3.06, 0], 0.018, 4); });
  m.scope("tail lamps", () => {
    for (const s of [-1, 1]) {
      const f = n.frameAt(s * 0.885, 1.88), at = (k: number): Vec3 => [f.p[0] + e * k, f.p[1], f.p[2]];
      m.rod(skin, at(-0.09), at(0.05), 0.125, 10);
      m.rod(skin, at(0.05), at(0.1), 0.075, 8);
      m.rod("lampRed", at(0.1), at(0.115), 0.045, 6);
    }
  });
  m.scope("lamp boxes", () => { for (const s of [-1, 1]) boss(m, "yellow", e, box(Math.min(s * 0.56, s * 0.65), Math.max(s * 0.56, s * 0.65), 1.785, 1.965), TIP - 0.08, TIP + 0.03); });
  m.scope("handrails", () => {
    for (const s of [-1, 1]) for (const [z, y0, y1] of [[0.885, 2.19, 2.75], [1.12, 1.34, 1.71]] as const) {
      const mat = lamps ? "yellow" : "rail";
      m.rod(mat, off(n, s * z, y0, 0.055), off(n, s * z, y1, 0.055), 0.015, 3);
      for (const y of [y0 + 0.01, y1 - 0.01]) m.rod(mat, off(n, s * z, y, -0.01), off(n, s * z, y, 0.055), 0.012, 3, false);
    }
  });
  m.scope("headlight", () => {
    boss(m, "yellow", e, box(-0.105, 0.105, 1.485, 1.715), TIP - 0.05, TIP + 0.045);
    face(m, "black", e, ngon(14, 0.088, 0, 0, 1.605) as Pt[], TIP + 0.049);
    face(m, "lampHead", e, ngon(14, 0.074, 0, 0, 1.605) as Pt[], TIP + 0.053);
  });
  m.scope("slot", () => { n.plate(low, 0, 1.41, box(-0.19, 0.19, -0.055, 0.055), 0.006, 0.02); n.plate(lamps ? "yellowDark" : "deep", 0, 1.41, box(-0.165, 0.165, -0.04, 0.032), 0.01, 0.02); });
  m.scope("jumper socket", () => {
    // on the reader's right only
    boss(m, "sockets", e, box(0.545, 0.66, 1.49, 1.69), TIP - 0.05, TIP + 0.1);
    boss(m, "white", e, box(0.565, 0.64, 1.56, 1.63), TIP + 0.1, TIP + 0.115);
    m.rod("sockets", [e * (TIP + 0.05), 1.49, -e * 0.6], [e * (TIP + 0.05), 1.36, -e * 0.6], 0.035, 6);
    m.rod("black", [e * (TIP + 0.05), 1.36, -e * 0.6], [e * (TIP + 0.03), 1.05, -e * 0.56], 0.02, 5);
  });
  m.scope("lamp irons", () => { for (const s of [-1, 1]) n.plate(low, s * 0.85, 1.42, box(-0.02, 0.02, -0.07, 0.1), 0.045, 0.06); });
  m.scope("hatch seal", () => {
    // the two flaps of the nose's top meet along the middle
    const top = (d: number): number => { for (let i = 1; i < NOSE_LINE.length; i++) { const [ya, a] = NOSE_LINE[i - 1]!, [yb, b] = NOSE_LINE[i]!; if (d <= b) return ya + ((yb - ya) * (d - a)) / (b - a); } return 3.285; };
    const ds = [0.45, 0.85, 1.45];
    for (let i = 1; i < ds.length; i++) m.rod("rubber", [e * (TIP - ds[i - 1]!), top(ds[i - 1]!) + 0.006, 0], [e * (TIP - ds[i]!), top(ds[i]!) + 0.006, 0], 0.016, 4, false);
    for (const d of [0.62, 1.3]) block(m, "rubber", Math.min(e * (TIP - d), e * (TIP - d - 0.08)), Math.max(e * (TIP - d), e * (TIP - d - 0.08)), top(d), top(d) + 0.028, -0.05, 0.05);
  });
}

const pane = (name: string, s: number): NoseLayer => {
  const ys = PANE.map((p) => p[1]);
  return { mat: "glass", name, where: { face: true, y: [Math.min(...ys), Math.max(...ys)] }, inside: (q) => Math.abs(q.u) <= 2 && within(PANE, s * q.lat, q.y) };
};
/** The rubber round a windscreen: a flat strip along its outline, just off the skin. */
function seal(m: MeshBuilder, n: CabNose, s: number): void {
  const cx = 0.5, cy = 3.5, out: Vec3[] = [];
  const P = (i: number, g: number): Vec3 => { const [x, y] = PANE[i % PANE.length]!, l = Math.hypot(x - cx, y - cy); return off(n, s * (x + ((x - cx) / l) * g), y + ((y - cy) / l) * g, 0.004); };
  for (let i = 0; i < PANE.length; i++) { const [a, b, c, d] = [P(i, -0.012), P(i + 1, -0.012), P(i + 1, 0.022), P(i, 0.022)]; out.push(a, b, c, a, c, d); }
  m.facets("rubber", out, n.normal(n.uAt(s * cx, cy), cy));
}

const cabFront = (l: C55Livery): SeriesCabFace => ({
  dJoin: CAB_TIP - CAB_BACK,
  dSide: 0.95,
  profile: CAB_LINE,
  corner: [[WAIST, 0.25], [3.35, 0.25], [3.65, 0.22], [3.77, 0.15], [CROWN, 0.03]],
  cornerDepth: [[WAIST, 0.19], [3.35, 0.17], [3.55, 0.12], [3.77, 0.05], [CROWN, 0.01]],
  bulge: [[WAIST, 0.3], [3.0, 0.29], [3.35, 0.24], [3.55, 0.165], [3.65, 0.113], [3.77, 0.07], [3.84, 0.04], [CROWN, 0]],
  cols: [2, 2, 1, 1],
  tolerance: 0.07,
  rows: [WAIST, 3.0, 3.2, 3.35, 3.46, 3.55, 3.65, 3.77, 3.84, 3.9, CROWN],
  roofFrom: 9,
  wrap: true,
  panes: [],
  layers: [
    ...(l.mark === "roundel"
      ? [{ mat: "cream", name: "cream surround", inside: (q) => q.y >= 2.71 }, { mat: "roofPaint", name: "cab roof", inside: (q) => q.y >= GREY && Math.abs(q.u) >= 3 }] satisfies NoseLayer[]
      : []),
    pane("left windscreen", -1), pane("right windscreen", 1),
    { mat: NOSE_HOLE, name: "inside the nose", where: { face: true, y: [0, 3.07] }, inside: (q) => q.y < 3.07 && (Math.abs(q.u) <= 1 || q.d < CAB_TIP - EDGE) },
  ],
  fittings: (m, n) => {
    m.scope("seals", () => { for (const s of [-1, 1]) seal(m, n, s); });
    m.scope("wipers", () => {
      for (const s of [-1, 1]) for (const [a, b] of [[0.27, 0.56], [0.66, 0.84]] as const) {
        const p = 3.36 - a * 0.1;
        m.rod("black", off(n, s * a, p, 0), off(n, s * a, p, 0.04), 0.018, 3);
        m.rod("black", off(n, s * a, p, 0.035), off(n, s * b, p + 0.2, 0.026), 0.009, 4);
      }
    });
    m.scope("horns", () => {
      const e = n.s.e;
      for (const s of [-1, 1]) {
        const y = 3.2, z = -e * s * 1.06, a = 8.27;
        m.rod("horn", [e * a, y - 0.12, z], [e * (a + 0.03), y, z], 0.018, 4);
        m.sweep("horn", "x", ngon(6, 0.03, 0, z, y), e * (a - 0.08), ngon(6, 0.022, 0, z, y), e * (a + 0.17));
        m.sweep("horn", "x", ngon(8, 0.022, 0, z, y), e * (a + 0.17), ngon(8, 0.065, 0, z, y), e * (a + 0.26));
        m.scope("mouth", () => face(m, "deep", e, ngon(8, 0.05, 0, s * 1.06, y) as Pt[], a + 0.264));
      }
    });
  },
});

/** The cab's side window: the seal, the panes, and on the green locomotive the raked quarter light ahead of them. */
export const CAB_WINDOW: Pt[] = [[6.74, 2.8], [6.78, 2.76], [7.88, 2.76], [7.88, 3.46], [7.86, 3.52], [6.86, 3.52], [6.77, 3.46], [6.74, 3.36]];
const QUARTER_LIGHT: Pt[] = [[7.915, 2.79], [8.095, 2.79], [8.145, 2.85], [8.125, 2.98], [8.0, 3.36], [7.965, 3.47], [7.915, 3.51]];

function cabSides(m: MeshBuilder, l: C55Livery, end: number): void {
  for (const s of [-1, 1]) {
    // the reader sees the end at the right (e = 1) or at the left
    const e = end * s, X = (q: readonly Pt[]): Pt[] => q.map(([u, y]): Pt => [e * u, y]), green = l.mark === "roundel";
    m.scope(s > 0 ? "right cab side" : "left cab side", () => {
      m.scope("window", () => {
        const c: Pt = [7.3, 3.14], grow = (k: number): Pt[] => CAB_WINDOW.map(([u, y]): Pt => [u + Math.sign(u - c[0]) * k, y + Math.sign(y - c[1]) * k]);
        m.scope("frame", () => lay(m, green ? "rubber" : "winFrame", s, [X(grow(0.022))], 0.003));
        m.scope("pane", () => lay(m, "glass", s, [X(grow(-0.012))], 0.0045));
        m.scope("bar", () => lay(m, "winFrame", s, [X(box(7.2, 7.225, 2.775, 3.505))], 0.009));
        if (green) m.scope("quarter light", () => { lay(m, "rubber", s, [X(QUARTER_LIGHT)], 0.003); lay(m, "glass", s, [X(QUARTER_LIGHT.map(([u, y]): Pt => [8.02 + (u - 8.02) * 0.86, 3.12 + (y - 3.12) * 0.95]))], 0.0045); });
      });
      m.scope("seam", () => lay(m, "warn", s, strip(X(SEAM), 0.018), 0.003));
      if (!green) m.scope("works plate", () => lay(m, "joint", s, [X(box(7.43, 7.71, 2.515, 2.62))], 0.006));
      if (e < 0)
        m.scope("nose louvre", () => {
          m.scope("frame", () => lay(m, "noseFrame", s, [X(box(8.315, 9.595, 1.56, 2.71))], 0.0015));
          for (const [a, b] of [[8.345, 8.93], [8.98, 9.55]] as const) m.scope("panel", () => louvre(m, "noseSlat", s, e * b, e * a, 1.59, 2.68, 22));
        });
      else if (l.hatch) m.scope("filter hatch", () => lay(m, "joint", s, strip(X([[8.76, 1.93], [8.76, 2.54], [9.665, 2.54], [9.665, 1.93], [8.76, 1.93]]), 0.012), 0.004));
      if (e > 0) m.scope("cap", () => { lay(m, "capRim", s, [ngon(12, 0.08, 0, l.cap, 1.6) as Pt[]], 0.006); lay(m, "capFace", s, [ngon(12, 0.052, 0, l.cap, 1.6) as Pt[]], 0.011); });
      m.scope("warning flash", () => {
        // on the corner beside the end
        const u = 9.62;
        lay(m, "white", s, [X(box(u - 0.06, u + 0.06, 2.0, 2.24))], 0.006);
        lay(m, "yellow", s, [X([[u - 0.05, 2.1], [u + 0.05, 2.1], [u, 2.21]]), X(box(u - 0.05, u + 0.05, 2.015, 2.08))], 0.01);
      });
    });
  }
}

/** One cab: the nose, the cab front over it, the windows and louvres of its sides. */
export function brClass55Cab(m: MeshBuilder, l: C55Livery, e: number): void {
  const paint = (roof: string) => ({ sides: [[0, 0, "body"]] as const, face: [], roof, skirt: "under", S: 9, A: 0, number: "" });
  m.scope("nose", () => drawCabFace(m, noseFace(l), e, TIP, NOSE_HALF, paint("body")));
  m.scope("cab front", () => drawCabFace(m, cabFront(l), e, CAB_TIP, SECTION.filter(([y]) => y >= WAIST - 1e-9), paint("roofPaint")));
  cabSides(m, l, e);
}
