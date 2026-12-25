// The Renfe 252 (proc-vehicle-renfe-252): Siemens / Krauss-Maffei's Bo'Bo' of the Eurosprinter family (1991, 75
// built, the first 15 for the standard-gauge AVE line, a sister of the CP 5600). Published figures: 20.38 m over the
// buffers, 3.0 m wide, bogie centres 10.5 m, 3.0 m wheelbase, 1.25 m wheels. Its liveries, lettering and distant model;
// the cab end is drawn in es252Nose.ts, the walls and the roof in es252Body.ts, the running gear in es252Under.ts, each
// with its measurements (assets/renfe-252/SOURCES.md; docs/models/spain-trains.md). Double-ended: one end and one side,
// each drawn again turned half round.
//
// Two liveries, each with the number of a photographed unit:
// - `ave` (252-003-9, photo-bf-sevilla-s-j-252-003.jpg): white, the graphite cap round the windscreen with its rounded
//   lower corners, the navy line over the grey skirt, the AVE bird on the face, the AVE wordmark and Renfe's roundel;
// - `mercancias` (252-024-5, photo-252-024-252-025-teco-uic-camallera-jordi-verdugo.jpg): the Operadora's ivory under a
//   grey arch from cab to cab, two purple lines, the lamps and the number in one black band, the green domes, the purple
//   "renfe" on the sides and "renfe Mercancias" on the face.

import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { c, KIT_PALETTE } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { RENFE_WIDTH, renfeLetters } from "./esRenfeMark.ts";
import { fitLod, LOD_GLASS, lodBogie, lodSideBox, type LodBand, type LodPart, type LodShell } from "./lodKit.ts";
import { word, type Poly } from "./atRailjetSkin.ts";
import { EAVES, es252End, FOOT, TIP, W, type EndPaint } from "./es252Nose.ts";
import { es252RoofGear, es252Side, type SidePaint } from "./es252Body.ts";
import { BOGIE, es252Under } from "./es252Under.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Pt = [number, number];

// --- lettering ---------------------------------------------------------------------

/** A stroke along a (u, v) polyline, `t` wide, as convex quads mitred at the joints (counter-clockwise). */
function strokeQuads(pts: ReadonlyArray<Pt>, t: number): Ring[] {
  const n = pts.length;
  const normal = (a: Pt, b: Pt) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    return [-dy / len, dx / len] as const;
  };
  const off = pts.map((p, i) => {
    const n0 = i > 0 ? normal(pts[i - 1]!, p) : normal(p, pts[i + 1]!);
    const n1 = i < n - 1 ? normal(p, pts[i + 1]!) : n0;
    const mx = n0[0] + n1[0], my = n0[1] + n1[1], ml = Math.hypot(mx, my);
    const k = t / 2 / Math.max(0.35, (mx * n1[0] + my * n1[1]) / ml);
    return [[p[0] + (mx / ml) * k, p[1] + (my / ml) * k], [p[0] - (mx / ml) * k, p[1] - (my / ml) * k]] as const;
  });
  const quads: Ring[] = [];
  for (let i = 0; i + 1 < n; i++) {
    const [l0, r0] = off[i]!, [l1, r1] = off[i + 1]!;
    quads.push([[r0[0], r0[1]], [r1[0], r1[1]], [l1[0], l1[1]], [l0[0], l0[1]]]);
  }
  return quads;
}

/**
 * The lower-case strokes of Renfe's wordmark and "Mercancias", in units of the
 * x-height (u right, v up from the baseline): each glyph's width and its centre lines.
 * The "f" runs from below the baseline to above the ascender, as in the logo.
 */
const LOWER: Record<string, { w: number; lines: ReadonlyArray<ReadonlyArray<Pt>> }> = {
  r: { w: 0.5, lines: [[[0, 0], [0, 1]], [[0, 0.58], [0.14, 0.86], [0.32, 0.99], [0.5, 0.98]]] },
  e: { w: 0.78, lines: [[[0.04, 0.5], [0.78, 0.5], [0.76, 0.74], [0.6, 0.95], [0.38, 1], [0.15, 0.9], [0.02, 0.66], [0.02, 0.36], [0.14, 0.1], [0.38, 0], [0.62, 0.03], [0.78, 0.14]]] },
  n: { w: 0.74, lines: [[[0, 0], [0, 1]], [[0, 0.64], [0.18, 0.92], [0.42, 1], [0.64, 0.9], [0.74, 0.64], [0.74, 0]]] },
  f: { w: 0.56, lines: [[[0.16, -0.95], [0.2, -0.2], [0.2, 1.5], [0.28, 1.76], [0.46, 1.86], [0.62, 1.8]], [[0, 0.98], [0.52, 0.98]]] },
  c: { w: 0.72, lines: [[[0.72, 0.84], [0.54, 0.99], [0.3, 0.98], [0.08, 0.8], [0, 0.5], [0.08, 0.2], [0.3, 0.02], [0.54, 0], [0.72, 0.15]]] },
  a: { w: 0.72, lines: [[[0.08, 0.86], [0.28, 1], [0.52, 1], [0.7, 0.86], [0.7, 0]], [[0.7, 0.55], [0.3, 0.55], [0.04, 0.4], [0.04, 0.15], [0.24, 0], [0.48, 0.02], [0.7, 0.2]]] },
  i: { w: 0.14, lines: [[[0.07, 0], [0.07, 1]], [[0.0, 1.22], [0.2, 1.42]]] },
  s: { w: 0.62, lines: [[[0.6, 0.88], [0.44, 1], [0.18, 1], [0.03, 0.86], [0.05, 0.66], [0.3, 0.55], [0.54, 0.45], [0.63, 0.28], [0.58, 0.1], [0.4, 0], [0.15, 0], [0, 0.12]]] },
  M: { w: 1.1, lines: [[[0, 0], [0, 1.4], [0.55, 0.55], [1.1, 1.4], [1.1, 0]]] },
};
const LOWER_GAP = 0.2;

export function lowerWidth(text: string, h: number): number {
  return [...text].reduce((a, ch) => a + LOWER[ch]!.w * h, 0) + Math.max(0, text.length - 1) * LOWER_GAP * h;
}

/** `text` as stroke quads in the reader's (u, v): x-height h, the baseline at v0, centred on u0 (or starting there). */
export function lowerQuads(text: string, u0: number, v0: number, h: number, weight: number, centre = true): Ring[] {
  const t = weight * h;
  let u = centre ? u0 - lowerWidth(text, h) / 2 : u0;
  const out: Ring[] = [];
  for (const ch of text) {
    const g = LOWER[ch]!;
    for (const line of g.lines) out.push(...strokeQuads(line.map(([a, b]) => [u + a * h, v0 + b * h] as const), t));
    u += (g.w + LOWER_GAP) * h;
  }
  return out;
}

type Mark = { mat: string; polys: readonly Poly[] };
type SideMark = { mat: string; polys: readonly Poly[]; proud: number };

/** Loose triangles as outlines. */
function threes(t: ReadonlyArray<Pt>): Poly[] {
  const out: Poly[] = [];
  for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!]);
  return out;
}
const asPolys = (q: readonly Ring[]): Poly[] => q.map((r): Pt[] => r.map((p): Pt => [p[0], p[1]]));
/** A running number, its middle at (u, v), h high. */
function figures(text: string, u: number, v: number, h: number): Poly[] {
  return word(text, u, v - h / 2, h, h * 0.5, h * 0.17, h * 0.135);
}
/** "renfe" with its small letters h high and its foot at v, leaning a little, `wide` times as broad. */
function renfe(u: number, v: number, h: number, wide: number, reach: number, pen: number): Poly[] {
  return threes(renfeLetters(pen, reach).map((p): Pt => [u + ((p[0] - RENFE_WIDTH / 2) * wide + p[1] * 0.1) * h, v + p[1] * h]));
}

/** The AVE bird, its beak at (u, v): the two feathered wings, `s` from tip to tip, and the yellow under them. */
function bird(u: number, v: number, s: number, tall: number): { wings: Poly[]; tip: Poly[] } {
  const p = (a: number, b: number): Pt => [u + a * s, v + b * s * tall];
  return {
    wings: [
      [p(0, -0.02), p(0.05, 0.12), p(-0.03, 0.17), p(-0.09, 0.1)], [p(-0.09, 0.1), p(-0.03, 0.17), p(-0.15, 0.33), p(-0.23, 0.27)], [p(-0.23, 0.27), p(-0.15, 0.33), p(-0.28, 0.42), p(-0.41, 0.45), p(-0.36, 0.39)],
      [p(0, -0.02), p(0.1, 0.12), p(0.02, 0.21), p(-0.03, 0.1)], [p(0.1, 0.12), p(0.27, 0.29), p(0.17, 0.39), p(0.02, 0.21)], [p(0.27, 0.29), p(0.44, 0.41), p(0.59, 0.55), p(0.36, 0.5), p(0.17, 0.39)],
    ],
    tip: [[p(-0.05, -0.14), p(0.06, -0.14), p(0.02, -0.03), p(-0.01, -0.03)], [p(0.06, -0.14), p(0.17, 0.11), p(0.12, 0.09), p(0.02, -0.03)], [p(-0.05, -0.14), p(-0.01, -0.03), p(-0.1, 0.08), p(-0.16, 0.09)]],
  };
}

// --- liveries ----------------------------------------------------------------------

interface Es252Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  end: EndPaint;
  side: SidePaint;
}

function aveMarks(): SideMark[] {
  // where 252 005 carries it: ahead of the middle
  const u = -2.5, v = 1.95, h = 0.5, style = { weight: 0.18 };
  const b = bird(u, v, 0.66, 1.4), aw = wordWidth("A", h, style);
  return [
    { mat: "aveGrey", polys: [...threes(letters("A", u - 0.36 - aw, v, h, false, style)), ...threes(letters("E", u + 0.33, v, h, false, style))], proud: 0.004 },
    { mat: "bird", polys: b.wings, proud: 0.006 },
    { mat: "birdTip", polys: b.tip, proud: 0.008 },
    { mat: "white", polys: figures("252-003-9", 0.35, 1.1, 0.075), proud: 0.004 },
    { mat: "ink", polys: [-1, 1].flatMap((e) => threes(letters("RENFE", e * 8.36 - wordWidth("RENFE", 0.075, { weight: 0.18 }) / 2, 1.9, 0.075, false, { weight: 0.18 }))), proud: 0.004 },
  ];
}
function mercanciasMarks(): SideMark[] {
  return [
    { mat: "purple", polys: renfe(0, 2.03, 0.65, 1.1, 0.95, 0.23), proud: 0.004 },
    { mat: "fadedInk", polys: asPolys(lowerQuads("Mercancias", 1.0, 1.74, 0.11, 0.16, false)), proud: 0.004 },
    { mat: "ink", polys: figures("252-024-5", 0.35, 1.08, 0.075), proud: 0.004 },
  ];
}
function aveFace(): Mark[] {
  const b = bird(-0.03, 1.98, 0.6, 1);
  return [{ mat: "birdTip", polys: b.tip }, { mat: "bird", polys: b.wings }, { mat: "ink", polys: figures("252-003-9", 0, 1.69, 0.125) }];
}
function mercanciasFace(): Mark[] {
  return [
    { mat: "ink", polys: renfe(0, 2.095, 0.105, 1.08, 0.62, 0.2) },
    { mat: "ink", polys: asPolys(lowerQuads("Mercancias", 0.16, 1.895, 0.077, 0.17, false)) },
    { mat: "white", polys: figures("252-024-5", 0, 1.7, 0.11) },
  ];
}

const LIVERIES: Record<string, Es252Livery> = {
  ave: {
    title: "AVE",
    palette: {
      body: c("#eceeec", 0.45), skirt: c("#868b90", 0.55), navy: c("#22306e"), cap: c("#454d55", 0.55), dome: c("#4f575f", 0.6), roofGrey: c("#62676c", 0.7), tank: c("#80858a", 0.6),
      lampBox: c("#9a968a", 0.5), topBox: c("#565b60", 0.6), flag: c("#33363a", 0.8), socket: c("#8b8a84", 0.6), lampRim: c("#5d5c58", 0.6), ribGap: c("#6d6f70", 0.7), fitting: c("#dfe0dc", 0.5), rail: c("#c9ccca", 0.5), slotRim: c("#3a3d40", 0.6), cup: c("#d3d5d2", 0.5),
      ink: c("#232528", 0.6), bird: c("#36308a"), birdTip: c("#f0b416"), aveGrey: c("#7d8287", 0.5),
    },
    end: {
      face: "body", cap: "cap", dome: "dome", band: false, fitting: "fitting", marks: aveFace(),
      capEdge: [[0, 2.505], [0.8, 2.525], [1.0, 2.545], [1.13, 2.59], [1.21, 2.67], [1.27, 2.8], [1.35, 3.02], [1.42, 3.2], [1.46, 3.285], [W, 3.31], [1.51, 3.311]],
    },
    side: { wall: "body", bands: [[1.0, 1.392, "skirt"], [1.392, 1.468, "navy"]], arch: [], cap: "cap", roof: "roofGrey", door: "cup", marks: aveMarks(), emblem: true },
  },
  mercancias: {
    title: "Renfe Mercancias",
    palette: {
      body: c("#e9e4d6", 0.45), purple: c("#8a1f5c"), cap: c("#4b4f55", 0.55), dome: c("#3c9a62", 0.6), roofGrey: c("#4b4f55", 0.65), skirt: c("#6c7075", 0.6), tank: c("#666a6f", 0.6),
      lampBox: c("#1d1e20", 0.6), topBox: c("#1d1e20", 0.6), flag: c("#a8322c", 0.6), socket: c("#d8d6cf", 0.5), lampRim: c("#2c2d30", 0.5), ribGap: c("#3a3c3f", 0.7), fitting: c("#2c2e31", 0.6), rail: c("#cfcabd", 0.5), slotRim: c("#8d8779", 0.6), cup: c("#d2cdbf", 0.5),
      ink: c("#2a2b30", 0.6), fadedInk: c("#8e9094", 0.5),
    },
    end: {
      face: "body", cap: "cap", dome: "dome", band: true, fitting: "fitting", marks: mercanciasFace(),
      capEdge: [[0, 2.25], [1.3, 2.25], [1.41, 2.295], [1.475, 2.35], [W, 2.445], [1.51, 2.421]],
    },
    side: {
      wall: "body", bands: [[1.167, 1.335, "purple"], [1.39, 1.457, "purple"]], cap: "cap", roof: "roofGrey", door: "cup", marks: mercanciasMarks(), emblem: false,
      arch: [[0, 3.285], [2.6, 3.265], [4.0, 3.235], [5.2, 3.18], [6.2, 3.09], [7.0, 2.98], [7.9, 2.8], [8.55, 2.63], [9.1, 2.445], [9.7, 2.21]],
    },
  },
};

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  seam: c("#8b8d8c", 0.7), recess: c("#17181a", 0.85), beam: c("#33363a", 0.8), beamEdge: c("#474a4e", 0.75), tread: c("#6a6c6c", 0.75), bufferHead: c("#3b3c3e", 0.6), bufferWorn: c("#292a2d", 0.5), hook: c("#5d5b57", 0.6), lampRed: { ...c("#a3221f", 0.3), lamp: { role: "tail" } }, plough: c("#4a4d51", 0.75),
  cockRed: c("#b0282a", 0.5), cockBlue: c("#4c86b8", 0.5), wiper: c("#26282a", 0.6),
  filter: c("#2f3842", 0.7), filterEdge: c("#4b545d", 0.7), grilleBar: c("#565c63", 0.65), busRed: c("#a83a32", 0.5), arrester: c("#d6d4cc", 0.5), roofBox: c("#9a9d9c", 0.7),
  bogie: c("#43423f", 0.8), cast: c("#6b6861", 0.8), spring: c("#75716a", 0.7), springCore: c("#2b2926", 0.85), springPale: c("#85827b", 0.65), tyre: c("#5b5450", 0.6), wheel: c("#383a3b", 0.75), axleCap: c("#8a8a87", 0.6), damper: c("#7e8b98", 0.5),
};

export const ES252_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Es252Livery => LIVERIES[resolveParams(ES252_PARAMS, v).livery!]!;

/** The Renfe 252 in a livery. */
export function renfe252(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder({ ...PALETTE, ...l.palette });
  m.scope("front end", () => es252End(m, l.end));
  m.scope("rear end", () => m.turned(0, () => es252End(m, l.end)));
  m.scope("right side", () => es252Side(m, l.side));
  m.scope("left side", () => m.turned(0, () => es252Side(m, l.side)));
  m.scope("running gear", () => es252Under(m));
  m.scope("roof gear", () => es252RoofGear(m));
  return m;
}

// --- the distant model ----------------------------------------------------------------------

const LOD_TIP: Table = [[0.8, 9.6], [FOOT, 9.6], TIP[1]!, [2.62, 9.42], [3.44, 9.08], [3.97, 8.75], [4.18, 7.6]];
const LOD_HW: Table = [[0.8, W], [EAVES, W], [3.97, 1.2], [4.18, 0.7]];
const LOD_BACK: Table = [[0.8, 0.4], [FOOT, 0.42], [2.02, 0.45], [2.62, 0.45], [3.44, 0.45], [4.18, 0.3]];

/** The distant model: the measured profile in the livery's bands, within 100 triangles. */
export function renfe252Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), ave = !l.end.band;
  const wall: LodBand[] = ave
    ? [[0.8, 1.43, "skirt"], [1.43, EAVES, "body"], [EAVES, 4.3, "cap"]]
    : [[0.8, 1.0, "skirt"], [1.0, 1.17, "body"], [1.17, 1.4, "purple"], [1.4, 3.1, "body"], [3.1, 4.3, "cap"]];
  const shell: LodShell = {
    y0: 0.8, tip: LOD_TIP, hw: LOD_HW, setback: LOD_BACK, roof: "roofGrey",
    side: wall,
    end: [[0.8, FOOT, "beam"], [FOOT, ave ? 2.52 : 2.25, "body"], [ave ? 2.52 : 2.25, 4.3, "cap"]],
    sideWindows: [{ u: [7.92, 8.5], y: [2.66, 3.28], mat: LOD_GLASS, mirror: true, optional: 6 }],
    endWindows: [{ u: [-1.1, 1.1], y: [2.64, 3.42], mat: LOD_GLASS }],
  };
  const parts: LodPart[] = [
    { draw: (m) => m.scope("running gear", () => { for (const e of [-1, 1]) lodBogie(m, e * BOGIE.x, BOGIE.half + BOGIE.R + 0.1, 0.8); }) },
    { optional: 50, draw: (m) => m.scope("transformer tank", () => lodSideBox(m, "tank", [[-2.5, 0.35], [2.5, 0.35], [2.5, 0.8], [-2.5, 0.8]], -1.3, 1.3)) },
  ];
  return fitLod({ palette: { ...PALETTE, ...l.palette }, shells: [shell], parts }, 100);
}
