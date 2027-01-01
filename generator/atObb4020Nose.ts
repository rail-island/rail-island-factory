// The cab end of the OBB class 4020 (atObb4020.ts): the 4020 motor car's and the 6020 driving
// trailer's face, drawn on the series kit's cab face (seriesCab.ts). What makes it: an upright lamp
// band with a flat chamfer at each corner, a flat front above it leaning back 17 degrees to a sharp
// edge with the roof, the long facet between that front and the cab side widening upward to the
// gutter, the windscreen sunk in a trapezoid frame that deepens toward the display over it, the lamp
// on the roof edge in its upright box, the skirt set back under the lamp band round the
// Scharfenberg coupler's opening and the plough under it.
//
// Measured with one camera per photograph solved over the car's known lengths (assets/obb-4020,
// residual about 2 px): 6020 276, 4020 254, 4020 246, 6020 314, 4020 310 and 6020 095. Heights over
// the rail, d behind the lamp band's front on the centre line, lat to the viewer's right from ahead.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { CabNose, NoseLayer, NoseQuery } from "./cabNose.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { edgeAt } from "./seriesCab.ts";
import { ngon } from "./meshBuilder.ts";
import { extrude } from "./dieselParts.ts";
import { strokeText } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** Half width; the sides' lower edge, the gutter the roof starts from and the crown. */
export const W = 1.436;
export const FOOT = 0.81;
export const GUTTER = 3.315;
export const CROWN = 3.75;
/** The roof over the gutter: a flat cant and a shallow arc, [half width, y]. */
export const ROOF: readonly Pt[] = [[1.349, 3.476], [1.09, 3.56], [0.81, 3.64], [0.43, 3.716]];
/** The face meets the body behind the cab panel's leaning edge. */
export const JOIN = 1.22;
/** The coupling plane ahead of the tip. */
export const REACH = 0.4;
/** The window band: its foot is the lamp band's top. */
export const BAND: Pt = [1.755, 3.07];
/** The stripe low on the sides. */
export const STRIPE: Pt = [0.95, 1.12];

/** The lamp band's foot and top (the knee). */
const LAMPS: Pt = [1.283, 1.733];
const SILL = 1.27;
const PROFILE: Pt[] = [[FOOT, 0.45], [SILL, 0.23], [LAMPS[0], 0], [LAMPS[1], 0], [1.753, 0.03], [2.08, 0.13], [3.29, 0.5], [3.476, 0.565], [3.56, 0.6], [3.64, 0.635], [3.716, 0.69], [CROWN, 0.72]];
/** The front's bow (0.155 m at the half width) cut by the roof's arc. */
const BOW: Pt[] = [[FOOT, 0], [SILL, 0], [LAMPS[0], 0.051], [LAMPS[1], 0.051], [1.753, 0.153], [GUTTER, 0.139], [3.476, 0.137], [3.56, 0.089], [3.64, 0.049], [3.716, 0.014], [CROWN, 0]];
const CORNER: Pt[] = [[FOOT, 0.02], [SILL, 0.02], [LAMPS[0], 0.197], [LAMPS[1], 0.197], [1.753, 0.012], [GUTTER, 0.078], [3.476, 0.006], [CROWN, 0.003]];
const DEPTH: Pt[] = [[FOOT, 0.01], [SILL, 0.01], [LAMPS[0], 0.139], [LAMPS[1], 0.139], [1.753, 0.012], [GUTTER, 0.215], [3.476, 0.006], [CROWN, 0.003]];

/** The windscreen's frame: half width by height, its foot flush with the front, its head sunk. */
const FRAME: Pt[] = [[2.081, 1.195], [3.294, 0.996]];
/** How far the frame's floor lies behind the front's edge there. */
const SUNK: Pt[] = [[2.081, 0.015], [3.294, 0.13]];
/** The coupler's opening in the skirt. */
const MOUTH = 0.52;

/** The cab panel's leaning rear edge on the delivery livery, d by height. */
const PANEL_BACK: Pt[] = [[FOOT, 0.86], [BAND[0], 1.18]];

/** The S-Bahn's sign: two hooks, one the other turned about the eye between them (6020 095 in 1988). */
const S_SIGN: Pt[][] = (() => {
  const hook: Pt[][] = [
    [[440, 210], [735, 210], [630, 340], [470, 343]],
    [[440, 210], [470, 343], [432, 375], [335, 290], [385, 235]],
    [[335, 290], [432, 375], [427, 415], [300, 415], [305, 360]],
  ];
  const at = (x: number, y: number, k: number): Pt => [0.02 + k * (x - 467) * 0.00129, 1.505 - k * (y - 392) * 0.00111];
  return [1, -1].flatMap((k) => hook.map((p) => p.map(([x, y]): Pt => at(x, y, k))));
})();

const box = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];

/** A convex outline with its corners rounded at radius r. */
function soft(p: readonly Pt[], r: number, k = 3): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[(i + p.length - 1) % p.length]!, b = p[i]!, c = p[(i + 1) % p.length]!;
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const s: Pt = [b[0] + ((a[0] - b[0]) * r) / la, b[1] + ((a[1] - b[1]) * r) / la], e: Pt = [b[0] + ((c[0] - b[0]) * r) / lc, b[1] + ((c[1] - b[1]) * r) / lc];
    for (let j = 0; j <= k; j++) {
      const t = j / k, u = 1 - t;
      out.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]);
    }
  }
  return out;
}

/** The part of a convex outline between two laterals. */
function between(p: readonly Pt[], l0: number, l1: number): Pt[] {
  let q: Pt[] = p.map((a): Pt => [a[0], a[1]]);
  for (const [l, s] of [[l0, 1], [l1, -1]] as const) {
    const out: Pt[] = [];
    for (let i = 0; i < q.length; i++) {
      const a = q[i]!, b = q[(i + 1) % q.length]!, fa = s * (a[0] - l), fb = s * (b[0] - l);
      if (fa >= 0) out.push(a);
      if ((fa > 0 && fb < 0) || (fa < 0 && fb > 0)) { const t = fa / (fa - fb); out.push([l, a[1] + (b[1] - a[1]) * t]); }
    }
    q = out;
  }
  return q;
}

/** The sunken windscreen: the frame's cheeks and head, its floor, the rubber, the glass, the display and the wiper. */
function windscreen(m: MeshBuilder, n: CabNose, wide: boolean): void {
  const skin = (lat: number, y: number): Vec3 => n.at(n.uAt(lat, y), y).p;
  // the floor bows half as much as the front
  const floor = (lat: number, y: number, up = 0): Vec3 => {
    const w = edgeAt(FRAME, y), e = n.at(n.uAt(w, y), y).d;
    return [n.s.e * (n.s.xTip - e - edgeAt(SUNK, y) + 0.05 * (1 - (lat / w) ** 2) + up), y, -n.s.e * lat];
  };
  /** The cheek's front edge, tucked behind the skin round the opening. */
  const lap = (k: number, y: number): Vec3 => { const p = skin(k * (edgeAt(FRAME, y) + 0.025), y); return [p[0] - n.s.e * 0.003, p[1], p[2]]; };
  const [y0, y1] = [FRAME[0]![0], FRAME[1]![0]], ahead: Vec3 = [n.s.e, 0.25, 0];
  const strip = (mat: string, a: Vec3[], b: Vec3[], normal: Vec3) => {
    for (let i = 0; i + 1 < a.length; i++) m.facets(mat, [a[i]!, a[i + 1]!, b[i + 1]!, a[i]!, b[i + 1]!, b[i]!], normal);
  };
  const ys = [y0, 2.5, 2.9, BAND[1], y1];
  // the skin's own columns across the frame's head and foot, so that its edge and the reveal meet
  const across = (y: number): number[] => { const w = edgeAt(FRAME, y); return [-w - 0.025, ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => n.at(k / 5, y).lat).filter((l) => Math.abs(l) < w - 0.01), w + 0.025]; };
  m.scope("frame", () => {
    for (const k of [-1, 1]) strip("frame", ys.map((y) => lap(k, y)), ys.map((y) => floor(k * edgeAt(FRAME, y), y, -0.01)), [0, 0, n.s.e * k]);
    for (const [y, up] of [[y1, -1], [y0, 1]] as const) {
      const ls = across(y);
      strip("frame", ls.map((l) => skin(l, y)), ls.map((l) => floor(l, y, -0.01)), [0, up, 0]);
    }
    const cut = [-1, -0.5, 0, 0.5, 1];
    for (let i = 0; i + 1 < cut.length; i++) strip("frame", ys.map((y) => floor(cut[i]! * edgeAt(FRAME, y), y)), ys.map((y) => floor(cut[i + 1]! * edgeAt(FRAME, y), y)), ahead);
  });
  /** An outline laid on the floor in strips that follow its bow. */
  const lay = (mat: string, outline: readonly Pt[], up: number) => {
    const c = [-1.3, -0.6, 0, 0.6, 1.3];
    for (let i = 0; i + 1 < c.length; i++) {
      const p = between(outline, c[i]!, c[i + 1]!), t: Vec3[] = [];
      for (let k = 1; k + 1 < p.length; k++) for (const q of [p[0]!, p[k]!, p[k + 1]!]) t.push(floor(q[0], q[1], up));
      if (t.length) m.facets(mat, t, ahead);
    }
  };
  m.scope("rubber", () => lay("rubber", soft([[-1.13, 2.1], [1.13, 2.1], [0.985, 2.985], [-0.985, 2.985]], 0.13), 0.012));
  m.scope("glass", () => lay("cabGlass", soft([[-1.08, 2.135], [1.08, 2.135], [0.945, 2.95], [-0.945, 2.95]], 0.1), 0.02));
  m.scope("display", () => {
    // the roller blind of 1988 in its narrow box; the matrix display of the later years fills the frame
    const [w, a, b] = wide ? [0.82, 3.025, 3.255] : [0.66, 3.03, 3.2];
    lay("rubber", soft(box(-w, w, a, b), 0.03, 1), 0.03);
    lay(wide ? "display" : "blind", box(-w + 0.035, w - 0.035, a + 0.035, b - 0.035), 0.036);
  });
  m.scope("wiper", () => {
    m.rod("rubber", floor(0.0, 2.05, 0.075), floor(0.44, 2.42, 0.05), 0.017, 5);
    m.rod("carbon", floor(0.22, 2.2, 0.038), floor(0.68, 2.64, 0.038), 0.014, 4);
  });
}

/** What hangs in the skirt's opening and under it: the dark well, the Scharfenberg coupler in its guide, the hoses and the plough. */
function coupler(m: MeshBuilder, n: CabNose): void {
  const at = (d: number): number => n.s.e * (n.s.xTip - d);
  const b = (mat: string, d0: number, d1: number, y0: number, y1: number, l0: number, l1: number) => block(m, mat, Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1)), y0, y1, l0, l1);
  m.scope("opening", () => {
    b("under", 0.2, 0.95, SILL - 0.004, SILL + 0.04, -MOUTH - 0.05, MOUTH + 0.05);
    b("under", 0.5, 0.95, FOOT + 0.006, FOOT + 0.03, -MOUTH, MOUTH);
    b("under", 0.95, 1.0, FOOT + 0.004, SILL + 0.04, -MOUTH - 0.05, MOUTH + 0.05);
    // the bulkhead between the skirt and the floor of the body behind it
    b("under", JOIN - 0.03, JOIN - 0.005, FOOT + 0.004, 1.1, -W + 0.035, W - 0.035);
    for (const k of [-1, 1]) {
      const l: Pt = k > 0 ? [MOUTH, MOUTH + 0.05] : [-MOUTH - 0.05, -MOUTH];
      // following the skirt's lean just inside it
      const q: Pt[] = [[at(0.452), FOOT + 0.004], [at(0.95), FOOT + 0.004], [at(0.95), SILL - 0.004], [at(0.234), SILL - 0.004]];
      m.sweep("under", "z", q, l[0], q, l[1]);
    }
  });
  m.scope("coupler", () => {
    const shank = ngon(8, 0.085, 0, 0, 1.0);
    m.sweep("steel", "x", shank, Math.min(at(0.95), at(-0.2)), shank, Math.max(at(0.95), at(-0.2)));
    // the flat head with its cone and funnel
    b("carbon", -0.36, -0.12, 0.87, 1.15, -0.235, 0.235);
    b("steel", -0.375, -0.36, 0.89, 1.13, -0.215, 0.215);
    for (const [l, r, mat] of [[-0.1, 0.075, "knob"], [0.11, 0.08, "carbon"]] as const) {
      const z = -n.s.e * l, c = ngon(10, r, 0, z, 1.01), t = ngon(10, r * 0.55, 0, z, 1.01), [x0, x1] = [at(-0.374), at(-REACH)];
      if (x0 < x1) m.sweep(mat, "x", c, x0, t, x1); else m.sweep(mat, "x", t, x1, c, x0);
    }
    // the guide: a bar over the head on two posts
    b("guide", -0.3, 0.02, 1.16, 1.2, -0.5, 0.5);
    for (const k of [-1, 1]) {
      const l: Pt = k > 0 ? [0.335, 0.455] : [-0.455, -0.335];
      b("guide", -0.29, -0.02, 0.88, 1.16, l[0], l[1]);
    }
    m.rod("guide", [at(-0.2), 0.9, -n.s.e * 0.02], [at(-0.33), 0.74, -n.s.e * 0.24], 0.016, 5);
  });
  m.scope("hoses", () => {
    for (const [l, l2] of [[-0.42, -0.3], [-0.28, -0.2], [0.3, 0.24], [0.44, 0.33]] as const) {
      const p: Vec3[] = [[at(0.3), 0.92, l], [at(0.1), 0.72, l], [at(0.06), 0.52, (l + l2) / 2], [at(0.16), 0.37, l2], [at(0.34), 0.34, l2]];
      for (let i = 0; i + 1 < p.length; i++) m.rod("carbon", p[i]!, p[i + 1]!, 0.022, 5);
    }
    // the brake and heating cocks beside them
    for (const k of [-1, 1]) {
      b("under", 0.5, 0.62, 0.62, FOOT + 0.01, k > 0 ? 0.78 : -0.86, k > 0 ? 0.86 : -0.78);
      b("steel", 0.4, 0.52, 0.64, 0.73, k > 0 ? 0.74 : -0.9, k > 0 ? 0.9 : -0.74);
    }
  });
  m.scope("plough", () => {
    // a deep blade to the rail's top, swept back to both sides
    const zs = [-1.34, -0.72, 0, 0.72, 1.34], back = [0.8, 0.24, 0, 0.24, 0.8];
    for (let i = 0; i + 1 < zs.length; i++) {
      const p = (k: number, y: number, d: number): Vec3 => [at(d + back[k]!), y, zs[k]!];
      m.slab("plough", [p(i, 0.12, 0.74), p(i + 1, 0.12, 0.74), p(i + 1, 0.56, 0.92), p(i, 0.56, 0.92)], [-n.s.e * 0.03, 0, 0]);
    }
    for (const z of [-0.7, 0.7]) b("under", 1.15, 1.27, 0.4, FOOT + 0.01, z - 0.05, z + 0.05);
  });
}

/** The face of one scheme with the car's own number. */
export function face(red: boolean, number: string): SeriesCabFace {
  const cab = red ? "red" : "blue", side = red ? "red" : "ivory";
  const foot = edgeAt(PANEL_BACK, STRIPE[0]);
  const layers: NoseLayer[] = [
    // the long facet between the front and the cab side, over the lamp band
    { mat: "facet", name: "facet", where: { face: true, y: [1.743, GUTTER + 0.2] }, inside: (q: NoseQuery) => Math.abs(q.u) >= 1 && Math.abs(q.u) <= 2 && q.y >= 1.743 && q.y <= 3.477 },
    // the sides under the band: the cab panel in front of its leaning edge, the lower panel and the stripe behind it
    { mat: cab, name: "cab side", where: { side: true, y: [0, GUTTER] }, inside: (q: NoseQuery) => q.side && q.y <= GUTTER },
    ...(red ? [] : [
      { mat: side, name: "panel", where: { side: true, y: [0, BAND[0]] as const }, inside: (q: NoseQuery) => q.side && q.y <= BAND[0] && q.d >= edgeAt(PANEL_BACK, q.y) },
      { mat: cab, name: "stripe", where: { side: true, y: [STRIPE[0], STRIPE[1]] as const }, inside: (q: NoseQuery) => q.side && q.y >= STRIPE[0] && q.y <= STRIPE[1] && q.d >= foot + 0.12 },
      { mat: side, name: "strip", where: { side: true, y: [BAND[1], 3.28] as const }, inside: (q: NoseQuery) => q.side && q.y >= BAND[1] && q.y <= 3.28 && q.d >= 0.9 },
    ] satisfies NoseLayer[]),
    // open: the windscreen's frame and the coupler's mouth
    { mat: NOSE_HOLE, name: "frame opening", where: { face: true, y: [FRAME[0]![0], FRAME[1]![0]] }, inside: (q: NoseQuery) => q.y >= FRAME[0]![0] && q.y <= FRAME[1]![0] && Math.abs(q.lat) <= edgeAt(FRAME, q.y) },
    { mat: NOSE_HOLE, name: "mouth", where: { face: true, y: [0, SILL] }, inside: (q: NoseQuery) => q.y <= SILL && Math.abs(q.lat) <= MOUTH },
  ];
  return {
    dJoin: JOIN, dSide: 0.9, reach: REACH, roofFrom: CROWN + 0.01, first: 6.3, tolerance: 0.012, cols: [5, 1, 1, 2],
    profile: PROFILE, bulge: BOW, corner: CORNER, cornerDepth: DEPTH,
    lowerHalf: [[FOOT, W]],
    rows: [FOOT, STRIPE[0], STRIPE[1], SILL, LAMPS[0], LAMPS[1], 1.753, 2.081, 2.5, 2.9, BAND[1], 3.294, GUTTER, 3.476, 3.56, 3.64, 3.716, CROWN],
    bands: () => [[0, LAMPS[0], "frontSkirt"], [LAMPS[0], 1.743, cab], [1.743, 9, "front"]],
    lodBands: [[0, LAMPS[0], "frontSkirt"], [LAMPS[0], 1.743, cab], [1.743, 9, "front"]],
    panes: [], layers,
    lodGlass: { hw: 1.1, y: [2.12, 2.96] },
    decals: red
      // the accent of the lettering's O and its trade mark
      ? [{ mat: "lettering", pts: [[-0.185, 1.6], [-0.14, 1.6], [-0.09, 1.65], [-0.135, 1.65]], fine: 1 }]
      : S_SIGN.map((pts) => ({ mat: "lettering", pts, fine: 2 })),
    
    fittings: (m, n) => {
      m.scope("lamps", () => {
        // the upper one upright in its box on the leaning front
        const at = (d: number): number => n.s.e * (n.s.xTip - d);
        const bar = (mat: string, r: number, d0: number, d1: number) => { const q = ngon(14, r, 0, 0, 3.56); m.sweep(mat, "x", q, Math.min(at(d0), at(d1)), q, Math.max(at(d0), at(d1))); };
        block(m, "lampBox", Math.min(at(0.465), at(1.0)), Math.max(at(0.465), at(1.0)), 3.375, 3.75, -0.185, 0.185);
        bar("frameSilver", 0.148, 0.43, 0.464);
        bar("lampHead", 0.116, 0.422, 0.43);
        for (const k of [-1, 1]) {
          m.scope(`head ${k}`, () => n.lamp(k * 1.04, 1.508, 0.15, "lampHead", "frameSilver", 14));
          m.scope(`tail ${k}`, () => n.lamp(k * 0.79, 1.512, 0.09, "lampRed", "rubber", 12));
        }
      });
      m.scope("lettering", () => {
        // the wide painted figures, [centre, foot, height, width, gap, stroke]
        const put = (t: string, lat: number, y: number, h: number, w: number, gap: number, stroke: number, mat: string) => n.decal(mat, strokeText(t, lat - (t.length * (w + gap) - gap) / 2, y, h, w, gap, false, stroke), 0.006);
        if (red) { put(number, 0.9, 1.79, 0.08, 0.052, 0.012, 0.014, "faceNo"); put("OBB", 0, 1.43, 0.155, 0.142, 0.028, 0.032, "lettering"); }
        else put(number, 0, 1.8, 0.115, 0.084, 0.02, 0.017, "faceNo");
      });
      m.scope("windscreen", () => windscreen(m, n, red));
      coupler(m, n);
    },
  };
}

/** A disc's prism along z, for the wheels of both bogies. */
export const disc = (m: MeshBuilder, mat: string, k: number, r: number, x: number, y: number, z: [number, number]): void => { extrude(m, mat, "z", ngon(k, r, 0, x, y), z); };
