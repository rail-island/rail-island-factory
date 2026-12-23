// The CKD hood locomotives of the T 448.0 / T 466.2 family: CD 742 (T 466.2,
// "kocour"), its industrial sister 740 (T 448.0) and the ten 743 (T 466.3) for
// the Korenov line. One design with a `variant` parameter: the Viamont 742 507
// (the default), the Viamont 740 627 and the CD Cargo 743 002. The shape is
// measured on photographs (assets/cd-742/PHOTOS.md): the body in cd742Body.ts,
// what it stands on in cd742Under.ts; this file holds the versions, their
// paint and lettering, and the distant model. The variants and numbers come
// from vlakosimdb (assets/cd-742/native), whose low short hood, three slanted
// cab windows and swapped 743 paint the photographs contradict
// (assets/cd-742/SOURCES.md, "Where the photographs win").

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { runningNumber, type Band } from "./cd163.ts";
import { rect, surfaceDecal, type Place } from "./czElectricKit.ts";
import { DIESEL_PALETTE, c, faceAt, numberText, plate, span, wallAt } from "./smallDieselKit.ts";
import { cd742Body, cd742Shells, DECK, HOOD_X, type Cd742Class, type Cd742Paint, type Field } from "./cd742Body.ts";
import { cd742Under, FRAME, PIVOT, type Cd742UnderPaint } from "./cd742Under.ts";
import { czShellLod, locoLod, screen, windowBands } from "./lodLocos.ts";

export interface Cd742Variant {
  title: string;
  /** The vlakosimdb directory under db/train/loco/diesel. */
  source: string;
  number: string;
  numberSource: string;
  palette: Record<string, MaterialSpec>;
  paint: Cd742Paint;
  under: Cd742UnderPaint;
  shape: Cd742Class;
}

// --- Viamont yellow and black (740 534, 740 550) -----------------------------------------------

const VIAMONT_PALETTE = {
  body: c("#f0d80c"), black: c("#1b1b20", 0.6), green: c("#1f9a5c"), roofDark: c("#46444a", 0.8),
  frame: c("#ecd40c", 0.6), rail: c("#1d1d20", 0.6), bogie: c("#26272a", 0.8), tank: c("#232428", 0.75),
  flap: c("#17171a", 0.7), step: c("#e8cc10", 0.6), plateRed: c("#b52a30"), rubberRim: c("#6d7074", 0.5),
};
// measured on 740 550: a black foot, yellow to 3.06 m, black to 3.74 m, yellow up to the roof edge at 4.04 m
const VIAMONT_BANDS: Band[] = [[DECK, 2.07, "black"], [2.07, 3.06, "body"], [3.06, 3.74, "black"], [3.74, 4.04, "body"], [4.04, 4.4, "roofDark"]];
const VIAMONT_END: Band[] = [[DECK, 2.07, "black"], [2.07, 3.06, "body"], [3.06, 3.74, "black"], [3.74, 4.4, "body"]];
const VIAMONT_CAB_END: Band[] = [[DECK, 2.07, "black"], [2.07, 2.98, "body"], [2.98, 3.7, "black"], [3.7, 4.4, "body"]];
const VIAMONT_CAB: Band[] = [[DECK, 2.07, "black"], [2.07, 2.98, "body"], [2.98, 4.4, "black"]];

/** "iamont" and the logo's green dot in convex pieces: u along the reading, y; yellow on layer 1, the counters on 2. */
function viamontWord(ink: string, ground: string): Array<Field & { layer: number }> {
  const out: Array<Field & { layer: number }> = [];
  const add = (mat: string, layer: number, ...polys: Ring[]) => { for (const poly of polys) out.push({ mat, layer, poly }); };
  const oval = (u: number, y: number, ru: number, ry: number, n = 16): Ring => ngon(n, 1).map(([a, b]) => [u + a * ru, y + b * ry]);
  /** A block with rounded upper corners. */
  const arch = (u0: number, u1: number, y0: number, y1: number, r = 0.14): Ring => [[u0, y0], [u1, y0], [u1, y1 - r], [u1 - r * 0.35, y1 - r * 0.35], [u1 - r, y1], [u0 + r * 0.5, y1], [u0, y1 - r * 0.5]];
  add("green", 1, oval(-2.34, 3.25, 0.17, 0.21));
  add(ink, 1, [[-2.5, 2.42], [-2.34, 2.24], [-2.34, 2.96], [-2.5, 2.96]]);
  add(ink, 1, [[-2.28, 2.3], [-2.12, 2.12], [-1.62, 2.1], [-1.62, 2.76], [-1.78, 2.94], [-2.1, 2.96], [-2.28, 2.86]]);
  add(ground, 2, oval(-1.96, 2.38, 0.11, 0.14, 12), [[-2.29, 2.62], [-1.92, 2.62], [-1.92, 2.7], [-2.29, 2.7]]);
  add(ink, 1, arch(-1.57, -0.5, 2.1, 2.96));
  add(ground, 2, rect(-1.27, 2.09, -1.19, 2.72), rect(-0.89, 2.09, -0.81, 2.72));
  add(ink, 1, oval(0.05, 2.53, 0.52, 0.45, 20));
  add("green", 2, oval(0.05, 2.5, 0.2, 0.3));
  add(ink, 1, arch(0.62, 1.44, 2.1, 2.96));
  add(ground, 2, rect(0.99, 2.09, 1.07, 2.72));
  add(ink, 1, rect(1.66, 2.1, 1.9, 3.02), rect(1.5, 2.76, 1.66, 2.92), rect(1.9, 2.76, 2.12, 2.92), rect(1.9, 2.1, 2.1, 2.24));
  return out;
}
/** The word along u laid on side s, reading left to right from outside. */
const readOn = (s: number, poly: Ring, k = 1, u0 = 0, v0 = 0, y0 = 0): Ring => poly.map(([u, y]) => [u0 + s * u * k, y0 + (y - v0) * k]);

const viamontFields = (s: number): Field[] => [
  { mat: "black", poly: rect(-2.56, 2.07, 3.7, 3.06) },
  ...viamontWord("body", "black").sort((a, b) => a.layer - b.layer).map((f): Field => ({ mat: f.mat, layer: f.layer, poly: readOn(s, f.poly) })),
];
const VIAMONT_PAINT: Cd742Paint = {
  longSide: VIAMONT_BANDS, longEnd: VIAMONT_END, shortSide: VIAMONT_BANDS, shortEnd: VIAMONT_END, cabSide: VIAMONT_CAB, cabEnd: VIAMONT_CAB_END,
  fields: viamontFields, cabRoof: "roofDark", flap: "flap",
};
const VIAMONT_UNDER: Cd742UnderPaint = {
  frame: "frame", bogie: "bogieFrame", tank: "tank", edge: "body", buffer: "buffer", bufferEdge: true, step: "step",
  plough: "ploughBlack", stripe: "body", chevron: false,
};

// --- CD Cargo 743 002 in blue and white (Liberec 2017) -------------------------------------------

const CARGO_BLUE: Band[] = [[DECK, 2.7, "body"], [2.7, 2.83, "redLine"], [2.83, 2.95, "body"], [2.95, 3.72, "white"], [3.72, 4.4, "darkBlue"]];
const CARGO_WHITE: Band[] = [[DECK, 2.5, "white"], [2.5, 2.7, "body"], [2.7, 2.83, "redLine"], [2.83, 3.72, "body"], [3.72, 4.4, "darkBlue"]];
const CARGO_CAB: Band[] = [[DECK, 2.7, "body"], [2.7, 2.83, "redLine"], [2.83, 4.4, "body"]];
/** White over blue beside the cab, blue over white beyond, the two changing places across leaning bars. */
const cargoFields = (): Field[] => {
  const lean = (x: number) => (y: number) => x + (3.72 - y) * 0.55;
  const a = lean(1.1), b = lean(-0.05), cc = lean(-1.47), d = lean(-2.66);
  const bar = (mat: string, from: (y: number) => number, to: (y: number) => number, y0: number, y1: number, layer = 0): Field =>
    ({ mat, layer, poly: [[from(y0), y0], [to(y0), y0], [to(y1), y1], [from(y1), y1]] });
  const end = () => 3.7;
  return [
    bar("body", b, end, DECK, 2.7), bar("white", a, end, 2.95, 3.72), bar("white", cc, b, DECK, 3.72), bar("body", d, cc, DECK, 2.5),
    bar("redLine", (y) => cc(y) - 0.17, cc, 2.83, 3.72),
    bar("redLine", (y) => b(y) + 0.1, (y) => b(y) + 0.27, DECK, 2.7, 1),
  ];
};

export const CD742_VARIANTS = {
  viamont742: {
    title: "Viamont 742",
    source: "viamont_742.507",
    number: runningNumber("742", "507"),
    numberSource: "the vlakosimdb model's name; the check digit by the 1988 scheme",
    palette: VIAMONT_PALETTE, paint: VIAMONT_PAINT, under: { ...VIAMONT_UNDER, edge: "white" }, shape: { plain: false, twinLamp: false },
  },
  viamont740: {
    title: "Viamont 740",
    source: "viamont_740.627",
    number: runningNumber("740", "627"),
    numberSource: "the vlakosimdb model's name; the check digit by the 1988 scheme",
    palette: VIAMONT_PALETTE, paint: VIAMONT_PAINT, under: VIAMONT_UNDER, shape: { plain: true, twinLamp: false },
  },
  cd743: {
    title: "CD 743",
    source: "cd_743_002",
    number: runningNumber("743", "002"),
    numberSource: "the vlakosimdb model's name and the photographs; the check digit by the 1988 scheme",
    palette: {
      body: c("#3f93d6"), darkBlue: c("#1f5aa6"), white: c("#ece9e0"), redLine: c("#d8432f"), roofDark: c("#23508f", 0.7),
      frame: c("#1f6247", 0.65), rail: c("#1d1d20", 0.6), bogie: c("#3a3a38", 0.8), tank: c("#226a4a", 0.7),
      flap: c("#2a5f42", 0.75), step: c("#e0b414", 0.6), plateRed: c("#a8242e"), rubberRim: c("#2a2c30", 0.6), black: c("#1b1b20", 0.6),
    },
    paint: {
      longSide: CARGO_WHITE, longEnd: CARGO_WHITE, shortSide: CARGO_BLUE, shortEnd: CARGO_BLUE, cabSide: CARGO_CAB, cabEnd: CARGO_BLUE,
      fields: cargoFields, cabRoof: "roofDark", flap: "flap",
    },
    under: { frame: "frame", bogie: "bogieFrame", tank: "tank", edge: "white", buffer: "buffer", bufferEdge: false, step: "step", plough: "ploughWhite", stripe: "hazardRed", chevron: true },
    shape: { plain: false, twinLamp: true },
  },
} as const satisfies Record<string, Cd742Variant>;

export const CD742_PARAMS: readonly ParamSpec[] = [{
  name: "variant",
  title: "Variant",
  default: "viamont742",
  values: Object.entries(CD742_VARIANTS).map(([value, v]) => ({ value, title: v.title })),
}];
export const CD742_NUMBER = CD742_VARIANTS.viamont742.number;

/** A variant's materials: its own, the shared dark parts, and for each paint the darker shade its door seams are drawn in. */
function paletteOf(v: Cd742Variant): Record<string, MaterialSpec> {
  const own: Record<string, MaterialSpec> = {
    white: c("#f2f2ee"), ...v.palette, bogieFrame: v.palette.bogie!, bogie: c("#26272a", 0.8),
    slot: c("#17181a", 0.9), wheel: c("#36383a", 0.7), steel: c("#63676b", 0.55), spring: c("#3f4144", 0.7), lampRed: { ...c("#8e1d20", 0.4), lamp: { role: "tail" } }, blackSlat: c("#3c3c43", 0.6), deck: c("#3b3d3f", 0.85), hose: c("#1a1b1c", 0.8), cock: c("#c22a28"),
    buffer: c("#242528", 0.7), bufferWear: c("#4a4540", 0.8), lampRim: c("#1c1d1f", 0.6), lampPlate: c("#1e1e22", 0.7), lampDark: c("#2a2e33", 0.4),
    plateWhite: c("#e6e4de"), ploughBlack: c("#232428", 0.7), ploughWhite: c("#e8e4dc", 0.7), horn: c("#2a2b2d", 0.6), beacon: c("#2b62c0", 0.4),
  };
  const shade = (hex: string) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.55).toString(16).padStart(2, "0")).join("");
  const seams: Record<string, MaterialSpec> = {};
  for (const [k, m] of Object.entries(own)) seams[`${k}Seam`] = { ...m, color: k === "black" ? "#44444c" : shade(m.color) };
  return { ...DIESEL_PALETTE, ...seams, ...own };
}

/** CD Cargo's two brackets, `w` wide, its lower left corner at (u, y) as the reader sees it (dir: +1 when u grows to the reader's right). */
function cargoMark(m: MeshBuilder, at: Place, n: Vec3, u: number, y: number, w: number, dir: number, plated: boolean, d: number): void {
  const h = w * 0.5, t = w * 0.13, q = (a: number, b: number, e: number, f: number): Ring => rect(...([Math.min(u + dir * a, u + dir * e), b + y, Math.max(u + dir * a, u + dir * e), f + y] as [number, number, number, number]));
  if (plated) surfaceDecal(m, "white", at, n, [q(-0.05, -0.05, w + 0.05, h + 0.05)], d);
  const l = w * 0.4, r = w * 0.56;
  surfaceDecal(m, "darkBlue", at, n, [
    q(0, h - t, w * 0.5, h), q(0, 0, l, t), q(0, t, t, h - t),
    q(w * 0.62, h - t, w, h), q(r, 0, w, t), q(w - t, t, w, h - t), q(r, t, r + t, h * 0.62),
  ], d + 0.004);
}

function lettering(m: MeshBuilder, v: Cd742Variant): void {
  if (v.shape.twinLamp) {
    for (const s of [-1, 1]) {
      cargoMark(m, wallAt(s, 1.47), [0, 0, s], 3.12 + (s < 0 ? 0.17 : -0.17), 2.45, 0.34, s, true, 0.008);
      numberText(m, "white", wallAt(s, 1.5), [0, 0, s], `92 54 2 ${v.number}`, 1.0, 1.58, 0.12, 0.008, s < 0);
    }
    // seen from ahead the reader's left is +Z; seen from behind it is -Z
    cargoMark(m, faceAt(1, HOOD_X), [1, 0, 0], 0.46, 3.44, 0.3, -1, false, 0.006);
    cargoMark(m, faceAt(-1, HOOD_X), [-1, 0, 0], -0.62, 3.46, 0.22, 1, true, 0.006);
    return;
  }
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const at = wallAt(s, 1.47), n: Vec3 = [0, 0, s];
      const word = (ink: string, ground: string, x: number, y: number, k: number, d: number) => {
        for (const f of viamontWord(ink, ground)) surfaceDecal(m, f.mat, at, n, [readOn(s, f.poly, k, x, 2.1, y)], d + f.layer * 0.003);
        surfaceDecal(m, ink, at, n, [readOn(s, [[-3.0, 2.1], [-2.86, 2.1], [-2.6, 2.96], [-2.82, 2.96], [-2.93, 2.5], [-3.04, 2.96], [-3.26, 2.96]].slice(0, 7) as Ring, k, x, 2.1, y)].flatMap(vee), d + 0.003);
      };
      if (v.shape.plain) {
        plate(m, "black", at, n, 3.27, 3.97, 2.3, 2.84, 0.015);
        surfaceDecal(m, "body", at, n, [rect(3.29, 2.32, 3.95, 2.46), rect(3.29, 2.5, 3.95, 2.52), rect(3.29, 2.55, 3.95, 2.565)], 0.018);
        word("body", "black", 3.62 + s * 0.03, 2.62, 0.115, 0.016);
      } else {
        word("black", "body", 3.75 + s * 0.05, 2.2, 0.15, 0.006);
      }
    });
}
/** The word's v, a concave outline, as its two strokes. */
function vee(q: Ring): Ring[] {
  return [[q[0]!, q[4]!, q[5]!, q[6]!], [q[0]!, q[1]!, q[2]!, q[3]!, q[4]!]];
}

/** The hood locomotive in one of its variants; the default is Viamont 742 507. */
export function cd742(params?: ParamValues): MeshBuilder {
  const { variant } = resolveParams(CD742_PARAMS, params);
  const v: Cd742Variant = CD742_VARIANTS[variant as keyof typeof CD742_VARIANTS];
  const m = new MeshBuilder(paletteOf(v));
  m.scope("body", () => cd742Body(m, v.paint, v.shape, v.number));
  m.scope("lettering", () => lettering(m, v));
  m.scope("underframe", () => cd742Under(m, v.under, v.shape, "rail", v.number));
  return m;
}

/** The 740 / 742 / 743 for distant views (docs/models/lod.md, lodLocos.ts): the full-height hoods and the cab standing out of them. */
export function cd742Lod(params?: ParamValues, budget = 100): MeshBuilder {
  const { variant } = resolveParams(CD742_PARAMS, params);
  const v: Cd742Variant = CD742_VARIANTS[variant as keyof typeof CD742_VARIANTS];
  const { long, short, cab } = cd742Shells(v.paint);
  // the change of paint along the 743's side and Viamont's black field read as one colour change at the radiators
  const longSide: readonly Band[] = v.shape.twinLamp ? long.side : [[DECK, 3.74, "black"], [3.74, 4.4, "body"]];
  const shortBands: readonly Band[] = v.shape.twinLamp ? short.side : [[DECK, 3.06, "body"], [3.06, 3.74, "black"], [3.74, 4.4, "body"]];
  return locoLod({
    palette: paletteOf(v),
    shells: [
      czShellLod({ ...long, side: longSide, end: v.shape.twinLamp ? long.end : shortBands }), czShellLod({ ...short, side: shortBands, end: shortBands }),
      czShellLod({ ...cab, side: [...v.paint.cabSide.map(([a, b, mat]): Band => [a, Math.min(b, 3.8), mat]), [3.8, 4.4, v.paint.cabRoof]] }, { sideWindows: windowBands([{ u: [2.9, 4.5], y: [2.89, 3.7] }], 0.1), endWindows: screen(1.02, 1.37, 2.92, 3.64, [1]) }),
    ],
    boxes: [
      { name: "frame", mat: v.under.frame, x: [-FRAME, FRAME], y: [1.25, DECK], w: 1.49 },
      ...[-1, 1].map((e) => ({ name: "plough", mat: v.under.plough, x: span(e * 6.0, e * 6.35), y: [0.14, 0.86] as const, w: 1.42, top: false as const, optional: 30 })),
      { name: "fuel tank", mat: "tank", x: [-1.35, 0.95], y: [0.42, 1.25], w: 1.3, top: false, optional: 35 },
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 1.7, top: 1.25 })),
  }, budget);
}
