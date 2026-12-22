// The ends of the InterCity 225 (brIc225.ts): the raked wedge a Class 91's No 1
// end and the Mark 4 driving van trailer share, and the Class 91's blunt No 2
// end. The wedge is one flat plane from the windscreen's head to the lamp band,
// between sharp edges, a flat facet sweeping back from each edge to the body's
// side; measured in px/m from photo-91-cab-ends and photo-rail-vehicle-91008
// (assets/br-ic225/SOURCES.md). See docs/models/recognisable-trains.md.

import { CabNose, type NoseLayer, type NoseQuery } from "./cabNose.ts";
import type { Pt } from "./csdCoachParts.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import { strokeText } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** What the ends' paint reads of a livery (material names). */
export interface EndPaint {
  /** The body's own colour, the panel round the cab's windows. */
  body: string;
  dark: string;
  /** The lamp band on the wedge's face, on its corner facets and back along the sides. */
  lampBand: string;
  lampCorner: string;
  lampSide: string;
  /** The cab roof's dome. */
  dome: string;
  /** The roof, and the No 2 end's dome with it. */
  roof: string;
  /** The apron under the wedge's chin. */
  apron: string;
}

/** The section above the chin: the sides lean in from the waist, the roof rounds from the cantrail to the crown. */
export const HALF: Pt[] = [[1.125, 1.25], [1.25, 1.31], [1.4, 1.35], [1.6, 1.365], [2.2, 1.365], [3.36, 1.255], [3.5, 1.18], [3.62, 1.0], [3.71, 0.72], [3.76, 0.35], [3.78, 0]];
/** The cantrail: the orange line's foot; the wedge's lower part ends just over it, the dome starts just under. */
export const CANTRAIL = 3.36;
const CROWN = 3.78;

export const interp = (pts: readonly Pt[], y: number): number => {
  if (y <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const [ya, va] = pts[i - 1]!;
    const [yb, vb] = pts[i]!;
    if (y <= yb + 1e-9) return yb - ya < 1e-9 ? vb : va + ((y - ya) / (yb - ya)) * (vb - va);
  }
  return pts[pts.length - 1]![1];
};

/** Is (x, y) in the convex polygon? */
const inPoly = (poly: readonly Pt[], x: number, y: number): boolean => {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const [xa, ya] = poly[i]!;
    const [xb, yb] = poly[(i + 1) % poly.length]!;
    const k = (xb - xa) * (y - ya) - (yb - ya) * (x - xa);
    if (Math.abs(k) < 1e-12) continue;
    if (sign && Math.sign(k) !== sign) return false;
    sign = Math.sign(k);
  }
  return true;
};

// ---------------------------------------------------------------------------
// The wedge

/** Where the wedge meets the body, behind the nose's tip. */
export const WEDGE_JOIN = 2.24;
/** The face, [y, d behind the tip]: the chin raked under, the upright lamp band, one plane to the screen's head, the dome's lip. */
export const WEDGE: Pt[] = [[1.125, 0.37], [1.57, 0], [1.88, 0], [2.68, 0.8], [3.35, 1.44], [3.37, 1.44]];
const DOME: Pt[] = [[3.355, 1.36], [3.4, 1.38], [3.5, 1.52], [3.61, 1.74], [3.69, 1.96], [3.75, 2.14], [CROWN, WEDGE_JOIN]];
/** Half the flat face; the corner facets take the rest of the body's width, half a metre back. */
const FLAT = 1.05;
const FACET = 0.5;
const wedgeHalf: Pt[] = [...HALF.filter(([y]) => y < 3.3), [3.37, interp(HALF, 3.37)]];
const wedgeCorner: Pt[] = wedgeHalf.map(([y, h]): Pt => [y, h - FLAT + (y < 1.5 ? (1.57 - y) * 0.12 : 0)]);
/** The roof ends' section: a hair wider than the sides at its foot, the gutter's lip. */
const domeHalf = (y0: number): Pt[] => [[y0, interp(HALF, CANTRAIL) + 0.012], [3.385, interp(HALF, 3.385) + 0.01], ...HALF.filter(([y]) => y > 3.4)];
const BAND: Pt = [1.57, 1.88];
const SCREEN: Pt = [2.68, 3.34];
/** The cab's side window as [d, y]: its foot longer than its head, the front edge along the screen's rake; the DVT's reaches further back. */
const SIDE_WINDOW = {
  loco: [[2.1, 3.29], [1.95, 3.29], [1.36, 2.72], [1.95, 2.72]] as Pt[],
  dvt: [[2.2, 3.29], [1.95, 3.29], [1.36, 2.72], [2.2, 2.72]] as Pt[],
};
const inset = (p: readonly Pt[], k: number): Pt[] => {
  const cx = p.reduce((a, q) => a + q[0], 0) / p.length;
  const cy = p.reduce((a, q) => a + q[1], 0) / p.length;
  return p.map(([x, y]): Pt => [x - Math.sign(x - cx) * k * (y < cy && x < cx ? 2.2 : 1), y - Math.sign(y - cy) * k]);
};

const face = (q: NoseQuery) => Math.abs(q.u) <= 1;
const facet = (q: NoseQuery) => Math.abs(q.u) > 1 && Math.abs(q.u) <= 2;

function wedgeLayers(p: EndPaint, dvt: boolean): NoseLayer[] {
  const sideWin = dvt ? SIDE_WINDOW.dvt : SIDE_WINDOW.loco;
  const glass = inset(sideWin, 0.045);
  const F = { where: { face: true } };
  const out: NoseLayer[] = [
    { mat: p.dark, name: "cab side panel", inside: (q) => !face(q) && q.y >= 2.69 },
    { mat: "warning", name: "warning panel", ...F, inside: (q) => face(q) && q.y >= BAND[1] && q.y <= SCREEN[0] },
    { mat: "warning", name: "warning chin", ...F, inside: (q) => face(q) && q.y <= BAND[0] },
    { mat: p.lampSide, name: "band side", inside: (q) => Math.abs(q.u) > 2 && q.y >= BAND[0] && q.y <= BAND[1] },
    { mat: p.lampCorner, name: "band corner", ...F, inside: (q) => facet(q) && q.y >= BAND[0] && q.y <= BAND[1] },
    { mat: p.lampBand, name: "band", ...F, inside: (q) => face(q) && q.y >= BAND[0] && q.y <= BAND[1] },
    { mat: "rubber", name: "windscreen surround", ...F, inside: (q) => face(q) && q.y >= SCREEN[0] },
    { mat: "rubber", name: "cab window frame", inside: (q) => !face(q) && inPoly(sideWin, q.d, q.y) },
    { mat: "glass", name: "cab window", inside: (q) => !face(q) && inPoly(glass, q.d, q.y) },
  ];
  if (dvt) out.push({ mat: "rubber", name: "cab window bar", inside: (q) => !face(q) && q.y > 2.72 && q.y < 3.29 && q.d > 1.9 && q.d < 1.95 });
  for (const [i, s] of [-1, 1].entries())
    out.push({ mat: "glass", name: `windscreen ${i + 1}`, ...F, inside: (q) => face(q) && q.y >= 2.75 && q.y <= 3.28 && s * q.lat >= 0.035 && s * q.lat <= 0.985 });
  return out;
}

const rect = (x0: number, x1: number, y0: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const disc = (r: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]);

/**
 * The wedge end at the +X end, its tip at model x `xTip`: the skin, the lamp band's rectangular
 * units and the slatted grille between them, the wipers; the apron, buffer beam and buffers under it.
 */
export function wedgeEnd(m: MeshBuilder, xTip: number, p: EndPaint, dvt: boolean, digits: string): void {
  const n = new CabNose(m, {
    e: 1, xTip, dJoin: WEDGE_JOIN, dSide: 2.05, profile: WEDGE, half: wedgeHalf, corner: wedgeCorner, cornerDepth: [[1, FACET], [4, FACET]],
    rows: [1.125, 1.25, 1.4, 1.57, 1.88, 2.2, 2.68, 3.35, 3.37], base: p.body, layers: wedgeLayers(p, dvt), cols: [2, 1, 1, 1], capTop: "black", capBottom: "black",
  });
  m.scope("skin", () => n.draw());
  m.scope("cab roof", () => new CabNose(m, {
    e: 1, xTip, dJoin: WEDGE_JOIN, dSide: 2.05, profile: DOME, half: domeHalf(3.355),
    corner: [[3.355, 0.24], [3.4, 0.26], [3.5, 0.38], [3.61, 0.45], [CROWN, 0.1]], cornerDepth: [[3.355, 0.5], [3.61, 0.4], [CROWN, 0.02]], bulge: 0.02,
    rows: [3.355, 3.39, 3.5, 3.61, 3.69, 3.75, CROWN], base: p.dome, layers: [{ mat: "cantrail", name: "cantrail line", inside: (q) => q.y <= 3.39 }], cols: [3, 3, 1, 1], capTop: p.dome, capBottom: "black",
  }).draw());
  m.scope("lamp band", () => {
    const y = (BAND[0] + BAND[1]) / 2;
    const half = (BAND[1] - BAND[0]) / 2;
    const at = (lat: number) => ({ lat, y });
    // the grille's frame and slats; the DVT's is narrower and leaves a gap to its wider lamp units
    const g = dvt ? 0.27 : 0.42;
    const [l0, l1] = dvt ? [0.38, 1.0] : [0.47, 1.03];
    m.scope("grille", () => {
      n.plate("lampSteel", 0, y, rect(-g, g, -half + 0.01, half - 0.01), 0.022, 0.03, at(0));
      n.plate("black", 0, y, rect(-g + 0.03, g - 0.03, -half + 0.035, half - 0.035), 0.026, 0.006, at(0));
      for (let i = 0; i < 6; i++) n.plate("lampSteel", 0, y - half + 0.062 + i * 0.037, rect(-g + 0.03, g - 0.03, -0.01, 0.01), 0.04, 0.016, { lat: 0, y: y });
    });
    for (const s of [-1, 1]) m.scope(s < 0 ? "left lamps" : "right lamps", () => {
      const c = (s * (l0 + l1)) / 2, w = (l1 - l0) / 2;
      n.plate("lampSteel", c, y, rect(-w, w, -half + 0.01, half - 0.01), 0.022, 0.03, at(c));
      n.plate("lampLens", c, y, rect(-w + 0.035, w - 0.035, -half + 0.045, half - 0.045), 0.026, 0.006, at(c));
      // the tail lamp inboard, the headlamp and the marker outboard, behind one rectangular glass
      n.plate("lampRed", c - s * w * 0.52, y, disc(0.048, 10), 0.032, 0.008, at(c));
      n.plate("lampWhite", c + s * w * 0.22, y, disc(0.085, 12), 0.032, 0.008, at(c));
      n.plate("lampWhite", c + s * w * 0.66, y, disc(0.05, 8), 0.032, 0.008, at(c));
    });
  });
  m.scope("panel edge", () => n.plate("panelLine", 0, 2.6, rect(-1.03, 1.03, -0.012, 0.012), 0.006, 0.004));
  if (dvt) m.scope("hatches", () => {
    for (const s of [-1, 1]) for (const r of [rect(-0.2, 0.2, -0.19, -0.175), rect(-0.2, 0.2, 0.175, 0.19), rect(-0.2, -0.185, -0.175, 0.175), rect(0.185, 0.2, -0.175, 0.175)]) n.plate("panelLine", s * 0.55, 2.35, r, 0.005, 0.003);
    n.plate("black", 0, 1.36, rect(-0.2, 0.2, -0.09, 0.09), 0.008, 0.006);
  });
  m.scope("number on the chin", () => n.decal("inkDark", digitsOn(digits, -0.72, 1.33, 0.13), 0.006));
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      const [a, b]: [Pt, Pt] = [[s * 0.42, 2.7], [s * 0.1, 3.16]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), [nx, ny] = [-(b[1] - a[1]) / l * 0.014, (b[0] - a[0]) / l * 0.014];
      const q: Pt[] = [[a[0] - nx, a[1] - ny], [a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny]];
      n.decal("wiper", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], 0.02);
    }
  });
  m.scope("apron", () => apron(m, xTip, p.apron, dvt));
}

const digitsOn = (text: string, lat: number, y: number, h: number): Pt[] => strokeText(text, lat, y, h, h * 0.62, h * 0.16, false, h * 0.14);

/** A ring wound the way MeshCore.loft walls outward from. */
const wound = (r: Ring): Ring => (r.reduce((t, [x, z], i) => { const [u, v] = r[(i + 1) % r.length]!; return t + x * v - u * z; }, 0) > 0 ? [...r].reverse() : r);

/** The dark apron under the chin: each side sweeps down and back from the chin's corner to a narrow foot ahead of the wheel. */
function apron(m: MeshBuilder, xTip: number, mat: string, dvt: boolean): void {
  const X = (d: number) => xTip - d;
  const back = dvt ? 1.35 : 1.45;
  for (const s of [-1, 1]) m.scope(s < 0 ? "left" : "right", () => {
    const ring = (f: number, c: number, b: number, zf: number, zs: number): Ring => wound([[X(f), s * 0.35], [X(f), s * zf], [X(c), s * zs], [X(b), s * zs], [X(b), s * 0.35]]);
    const top = ring(0.4, 0.9, back + 0.32, 1.0, 1.235);
    const mid = ring(0.62, 1.05, back, 0.97, 1.21);
    const foot = ring(0.87, 1.18, back, 0.94, 1.17);
    m.loft(mat, mid, 0.76, top, 1.135, false);
    m.loft(mat, foot, 0.3, mid, 0.76, false);
    m.cap(mat, foot, 0.3, false);
  });
  m.scope("buffer beam", () => {
    block(m, "beam", X(0.95), X(0.34), 0.86, 1.1, -1.03, 1.03);
    block(m, "black", X(1.3), X(0.75), 0.42, 0.87, -0.36, 0.36);
    block(m, "underframe", X(0.5), X(-0.02), 0.93, 1.06, -0.09, 0.09);
    block(m, "steel", X(0.06), X(-0.04), 0.72, 1.0, -0.035, 0.035);
  });
  buffers(m, 1, X(-0.23), X(0.36), dvt);
  m.scope("hoses", () => {
    for (const [z, mat] of [[-0.5, "cock"], [-0.32, "hose"], [0.32, "hose"], [0.5, "cock"]] as const) {
      const x = X(0.3);
      block(m, mat, x - 0.03, x + 0.05, 0.78, 0.92, z - 0.04, z + 0.04);
      m.rod("hose", [x + 0.03, 0.8, z], [x + 0.08, 0.5, z * 0.92], 0.025, 6);
      m.rod("hose", [x + 0.08, 0.5, z * 0.92], [x - 0.1, 0.42, z * 0.8], 0.025, 6);
    }
  });
}

/** Two buffers on end e: the 91's wide heads with their corners cut, the DVT's round ones. */
export function buffers(m: MeshBuilder, e: number, head: number, beam: number, round = false): void {
  for (const [i, z] of [-0.875, 0.875].entries()) m.scope(`buffer ${i + 1}`, () => {
    const at = (r: number, k: number, n: number): Ring => Array.from({ length: n }, (_, j): [number, number] => { const a = ((j + 0.5) * 2 * Math.PI) / n; return [z + r * k * Math.cos(a), 1.04 + r * Math.sin(a)]; });
    const plate = round ? at(0.23, 1, 16) : at(0.255, 1.12, 8);
    m.sweep("bufferHead", "x", plate, head, plate, head - e * 0.05);
    const ram = at(0.1, 1, 10);
    m.sweep("steel", "x", ram, head - e * 0.05, ram, head - e * 0.3);
    const stock = at(0.145, 1, 12);
    m.sweep("beam", "x", stock, head - e * 0.3, stock, beam);
  });
}

// ---------------------------------------------------------------------------
// The blunt No 2 end

/** Where the blunt end meets the body, behind its brow. */
export const BLUNT_JOIN = 0.75;
/** The upright face stands this far behind the brow. */
export const BLUNT_FACE = 0.19;
const BLUNT: Pt[] = [[1.125, BLUNT_FACE], [2.68, BLUNT_FACE], [2.7, 0.25], [3.37, 0.25]];
/** The roof's end, a brow overhanging the recessed windscreen. */
const BROW: Pt[] = [[3.34, 0.03], [3.42, 0], [3.52, 0.03], [3.62, 0.12], [3.71, 0.3], [3.76, 0.5], [CROWN, BLUNT_JOIN]];

/** The No 2 end at the -X end, its brow at model x `xTip` (negative): the upright yellow face, the recessed windscreen under the brow, the lamp housing standing off it. */
export function bluntEnd(m: MeshBuilder, xTip: number, p: EndPaint, bands: ReadonlyArray<readonly [number, number, string]>, digits: string): void {
  const F = { where: { face: true } };
  const layers: NoseLayer[] = [
    ...bands.map(([y0, y1, mat]): NoseLayer => ({ mat, name: `${mat} side`, inside: (q) => !face(q) && q.y >= y0 && q.y <= y1 })),
    { mat: "warning", name: "warning end", ...F, inside: (q) => face(q) && q.y <= 2.69 },
    { mat: "rubber", name: "windscreen surround", ...F, inside: (q) => face(q) && q.y >= 2.69 },
    ...[-1, 1].map((s, i): NoseLayer => ({ mat: "glass", name: `windscreen ${i + 1}`, ...F, inside: (q) => face(q) && q.y >= 2.76 && q.y <= 3.28 && s * q.lat >= 0.06 && s * q.lat <= 1.0 })),
  ];
  const n = new CabNose(m, {
    e: -1, xTip: -xTip, dJoin: BLUNT_JOIN, dSide: 0.5, profile: BLUNT, half: wedgeHalf, corner: [[1.125, 0.17]], bulge: 0.03,
    rows: [1.125, 1.25, 1.4, 1.6, 2.2, 2.68, 2.7, 3.37], base: p.body, layers, cols: [3, 3, 1, 1], capTop: "black", capBottom: "black",
  });
  m.scope("skin", () => n.draw());
  m.scope("roof end", () => new CabNose(m, {
    e: -1, xTip: -xTip, dJoin: BLUNT_JOIN, dSide: 0.5, profile: BROW, half: domeHalf(3.34), corner: [[3.34, 0.2], [3.42, 0.22], [3.5, 0.3], [3.62, 0.35], [CROWN, 0.1]], bulge: 0.03,
    rows: [3.34, 3.385, 3.42, 3.52, 3.62, 3.71, 3.76, CROWN], base: p.roof, layers: [{ mat: "cantrail", name: "cantrail line", inside: (q) => q.y <= 3.385 }], cols: [3, 3, 1, 1], capTop: p.roof, capBottom: "black",
  }).draw());
  const X = (d: number) => xTip + d;
  m.scope("lamp housing", () => {
    const zs = 0.99;
    const poly: Ring = [[X(0.24), 1.36], [X(-0.12), 1.4], [X(-0.15), 1.46], [X(-0.15), 1.94], [X(-0.11), 2.0], [X(0.24), 2.13]];
    m.sweep("warning", "z", poly, -zs, poly, zs);
    const f = X(-0.15);
    block(m, "lampSteel", f - 0.012, f + 0.01, 1.52, 1.9, -0.34, 0.34);
    for (let i = 0; i < 6; i++) block(m, "black", f - 0.018, f - 0.009, 1.55 + i * 0.056, 1.58 + i * 0.056, -0.31, 0.31);
    for (const s of [-1, 1]) {
      const [a, b] = s > 0 ? [0.42, 0.95] : [-0.95, -0.42];
      block(m, "black", f - 0.01, f + 0.01, 1.54, 1.88, a, b);
      block(m, "lampLens", f - 0.016, f - 0.008, 1.58, 1.84, a + 0.04, b - 0.04);
      for (const [mat, z, r] of [["lampRed", 0.56, 0.05], ["lampWhite", 0.77, 0.085]] as const) {
        const ring = disc(r, 10).map(([u, v]): Pt => [s * z + u, 1.71 + v]);
        m.sweep(mat, "x", ring, f - 0.022, ring, f - 0.013);
      }
    }
  });
  m.scope("number on the end", () => n.decal("inkDark", digitsOn(digits, -0.8, 2.3, 0.14), 0.006));
  m.scope("apron", () => {
    for (const s of [-1, 1]) {
      const ring = (f: number, b: number, z: number): Ring => wound([[X(f), s * 0.35], [X(f), s * (z - 0.1)], [X(f + 0.1), s * z], [X(b), s * z], [X(b), s * 0.35]]);
      const [top, mid, foot] = [ring(0.22, 1.24, 1.235), ring(0.26, 0.98, 1.21), ring(0.3, 0.94, 1.17)];
      m.loft("apron", mid, 0.7, top, 1.135, false);
      m.loft("apron", foot, 0.3, mid, 0.7, false);
      m.cap("apron", foot, 0.3, false);
    }
    block(m, "beam", X(0.18), X(0.9), 0.86, 1.1, -1.03, 1.03);
    block(m, "underframe", X(-0.2), X(0.3), 0.93, 1.06, -0.09, 0.09);
    buffers(m, -1, X(-0.35), X(0.2));
  });
}

/** A point `proud` off the side s at (x, y). */
export const onSide = (half: readonly Pt[], x: number, y: number, s: number, proud: number): Vec3 => [x, y, s * (interp(half, y) + proud)];
