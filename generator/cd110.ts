// The Skoda centre-cab shunters, the "zehlicka" (flat iron): CSD E 458.0 / CD
// 110 (3 kV DC, resistor control), E 458.1 / CD 111 (DC, pulse control) and
// S 458.0 / CD 210 (25 kV AC) share the mechanical part -- frame, hoods, cab
// and bogies -- so they are one design with a `livery` parameter; the 210 adds
// its breaker on the cab roof, the grille beside the hood's end and the cover
// on one hood. Each livery is one photographed locomotive (assets/cd-110/PHOTOS.md).
//
// 14.40 m over the buffers, 6.30 m between the pivots, 2.80 m bogie wheelbase,
// 1.05 m wheels (assets/cd-110/SOURCES.md); the rest is measured on the
// photographs. The body is drawn in cd110Body.ts, the frame and the bogies in
// cd110Under.ts, the roof's equipment in cd110Roof.ts, on cd110Parts.ts.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { runningNumber, type Band } from "./cd163.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { CAB_HW, CAB_TIP, CAB_W, EAVE, HOOD_TOP, HOOD_W, ROOF, WAIST, cab, hood, hoodSpec } from "./cd110Body.ts";
import { DECK, HEAD, PIVOT, SILL, SILL_W, BUFFERS as FACE } from "./cd110Parts.ts";
import { roofEquipment } from "./cd110Roof.ts";
import { bogies, frame } from "./cd110Under.ts";
import { czShellLod, locoLod, screen, sideWindows } from "./lodLocos.ts";
import type { LodShell } from "./lodKit.ts";

export interface Cd110Livery {
  title: string;
  /** The vlakosimdb directory under db/train/loco/electric whose drawing the class is compared with. */
  source?: string;
  /** The reference photograph the livery is read from (assets/cd-110/). */
  photo: string;
  number: string;
  numberSource: string;
  palette: Record<string, MaterialSpec>;
  /** The hoods' bands, their ends and sides alike. */
  hood: readonly Band[];
  /** The bands of the cabinets, the tall blocks and the cab under its windows. */
  lower: readonly Band[];
  /** The upper cab. */
  cabTop: string;
  /** The hoods' tops, the ramps of the cabinets, and the slats where they do not take the paint of their wall. */
  hoodRoof: string;
  ramp: string;
  slat?: string;
  /** Grip strips across the ramp (110, 210) instead of the 111's one cover. */
  rampGrips?: boolean;
  /** The maker's round badge: its rim and its face. */
  badge: readonly [string, string];
  /** The hood end's emblem's foot, where it is not 2.635 m; the yellow signs on the door. */
  emblemY?: number;
  signs?: boolean;
  /** The plate round the headlamps, where it differs from the hood. */
  lampPanel?: string;
  /** The white bars on the hood end's door: [bottom, top, half the width below, half the width above]. */
  chevrons?: ReadonlyArray<readonly [number, number, number, number]>;
  /** The lower lamps: one upright lamp each side (110, 210) or two round ones over each other (111). */
  lamps: "single" | "pairs";
  /** The diode sign of the pulse-controlled engine: its middle. */
  diode?: { w: number; y: number };
  /** The 210's tall grille beside the hood's end and the cover on its front hood. */
  endGrille?: boolean;
  hoodBox?: boolean;
  /** The 210's breaker and air tank on the roof, instead of the DC engines' equipment. */
  acRoof: boolean;
  /** How far the roof plate stands out over the front windscreen (|x|), and its underside. */
  visor: number;
  visorMat: string;
  roof: string;
  /** The sill, its shadow lines, the lower deck and the wedge plates at the hood's foot. */
  frame: string;
  frameSeam: string;
  deck: string;
  footPlate?: string;
  tank: string;
  tread: string;
  /** The end rails, the heights of their middle bars, the knobbed poles, the cab's grab rails and the hood's. */
  rail: string;
  midRails: readonly number[];
  pole: string;
  grab: string;
  topRail: string;
  /** The white border of the buffer plates, the plough's painted edge. */
  bufferRim?: boolean;
  ploughEdge?: boolean;
  /** The strip that joins the plough's halves under the coupling. */
  ploughStrip?: boolean;
  /** The number plate on the end rail, its middle and its text where that is not the number. */
  endPlate: { w: number; y: number; text?: string };
  /** The plate on the cab's side: its face, its rim and its text where that is not the number. */
  sidePlate?: readonly [string, string];
  plateText?: string;
  /** The emblem, "Ceske drahy" and the number lettered on the sill: the number. */
  frameMarks?: string;
}

const BARS_110: ReadonlyArray<readonly [number, number, number, number]> = [[1.965, 2.06, 0.415, 0.46], [1.82, 1.9, 0.335, 0.375], [1.65, 1.75, 0.225, 0.275]];
const PLAIN: readonly Band[] = [[1.3, 3.1, "body"]];

export const CD110_LIVERIES = {
  // 110 038-7, "Lok Buegeleisen": the red of the 1990s, the cream band on the hoods only
  cd110: {
    title: "CD 110",
    source: "cd_110 046-0",
    photo: "photo-110-038-three-quarter.jpg",
    number: runningNumber("110", "038"),
    numberSource: "photo-110-038-three-quarter.jpg",
    palette: {
      body: c("#b5261d"), cream: c("#dcd5c0"), hoodTop: c("#7e2620", 0.75), ramp: c("#5e3a33", 0.8), slatPaint: c("#6d3029", 0.7), louvre: c("#1d1413", 0.8),
      beam: c("#c99a1c"), plate: c("#c4231c"), sidePlate: c("#1d1e20"), plateRim: c("#8d8a80"), roof: { color: "#6b5b4c", roughness: 0.85 },
      sill: c("#393534", 0.75), sillSeam: c("#232121", 0.8), deck: c("#4a3f3b", 0.85), rail: c("#b9b4a4", 0.6),
    },
    hood: [[1.3, 2.1, "body"], [2.1, 2.41, "cream"], [2.41, 3.1, "body"]],
    lower: PLAIN,
    cabTop: "cream", hoodRoof: "hoodTop", ramp: "ramp", slat: "slatPaint", rampGrips: true, badge: ["slatPaint", "sillSeam"],
    chevrons: BARS_110, lamps: "single",
    acRoof: false, visor: 1.33, visorMat: "cream", roof: "roof",
    frame: "sill", frameSeam: "sillSeam", deck: "deck", tank: "underframe", tread: "stepEdge",
    rail: "rail", midRails: [1.54], pole: "rail", grab: "rail", topRail: "sillSeam",
    bufferRim: true, ploughStrip: true,
    endPlate: { w: 0.05, y: 1.56 },
    sidePlate: ["sidePlate", "plateRim"],
  },
  // 111 011-3 under its first number, E 458.1011: all green, the frame grey, the pantograph orange
  cd111: {
    title: "CD 111",
    source: "cd_111",
    photo: "photo-111-011-three-quarter.jpg",
    number: runningNumber("111", "011"),
    numberSource: "photo-111-011-three-quarter.jpg (the plates read E 458.1011, the sill 111 011-3)",
    palette: {
      body: c("#0d4a38"), cream: c("#e4dfc6"), louvre: c("#071c16", 0.8), pantograph: c("#d9521a"),
      beam: c("#f2d40c"), plate: c("#cf2028"), sidePlate: c("#cf2028"), roof: { color: "#7c755f", roughness: 0.8 },
      sill: c("#85888a", 0.65), sillSeam: c("#55585a", 0.75), deck: c("#7e8183", 0.75), rail: c("#eceef0"), signal: c("#efc80e"),
    },
    hood: PLAIN,
    lower: PLAIN,
    cabTop: "cream", hoodRoof: "body", ramp: "body", badge: ["cream", "plate"], signs: true,
    lamps: "pairs", diode: { w: -0.2, y: 1.75 },
    acRoof: false, visor: 1.33, visorMat: "roof", roof: "roof",
    frame: "sill", frameSeam: "sillSeam", deck: "deck", tank: "underframe", tread: "stepEdge",
    rail: "rail", midRails: [1.85, 1.53], pole: "signal", grab: "signal", topRail: "body", ploughStrip: true,
    endPlate: { w: 0.05, y: 1.47, text: "E 458.1011" },
    sidePlate: ["sidePlate", "sidePlate"], plateText: "111 011-3",
    frameMarks: "111 011-3",
  },
  // 210 021-2 at Plzen: blue with a white band round the hood's end, the cab pale green
  cd210: {
    title: "CD 210",
    source: "cd_210",
    photo: "photo-210-021-three-quarter.jpg",
    number: runningNumber("210", "021"),
    numberSource: "photo-210-021-three-quarter.jpg",
    palette: {
      body: c("#3a8fd0"), cream: c("#e3e6e0"), green: c("#9fb3a4"), ramp: c("#5d5651", 0.85), slatPaint: c("#5b5350", 0.75), louvre: c("#1f1d1d", 0.8),
      beam: c("#3a80b6"), buffer: c("#4b5357", 0.7), plate: c("#c8402c"), sidePlate: c("#c8402c"), roof: { color: "#5c645c", roughness: 0.85 },
      sill: c("#3b3d3d", 0.75), sillSeam: c("#242626", 0.8), deck: c("#494846", 0.85), rail: c("#d5d6d0", 0.6), ploughEdge: c("#c8a11d"),
    },
    hood: [[1.3, 2.24, "body"], [2.24, 2.43, "cream"], [2.43, 3.1, "body"]],
    lower: PLAIN,
    cabTop: "green", hoodRoof: "body", ramp: "ramp", slat: "slatPaint", rampGrips: true, badge: ["cream", "plate"],
    chevrons: [[2.13, 2.23, 0.55, 0.6], [2.01, 2.1, 0.48, 0.53]], lamps: "single",
    endGrille: true, hoodBox: true,
    acRoof: true, visor: 1.55, visorMat: "green", roof: "roof",
    frame: "sill", frameSeam: "sillSeam", deck: "deck", tank: "underframe", tread: "stepEdge",
    rail: "rail", midRails: [1.54], pole: "rail", grab: "rail", topRail: "sillSeam",
    ploughEdge: true,
    endPlate: { w: -0.3, y: 1.5 },
    sidePlate: ["sidePlate", "plateRim"],
  },
  // 111 006-3 in CD's current blue (the Najbrt scheme, from 2008): the hoods, the cabinets and the
  // lower cab white to 1.89 m, light blue to 2.64 m, a white band to 2.78 m and navy above it
  cd111Blue: {
    title: "CD 111 blue",
    photo: "photo-111-006-cd-blue.jpg",
    number: runningNumber("111", "006"),
    numberSource: "photo-111-006-cd-blue.jpg",
    palette: {
      body: c("#1e86cc"), cream: c("#eceff1"), navy: c("#22305a"), louvre: c("#10182c", 0.8),
      beam: c("#d9ac16"), buffer: c("#5a6267", 0.7), plate: c("#c4231c"), roof: { color: "#2b3656", roughness: 0.75 },
      sill: c("#2a365c", 0.6), sillSeam: c("#172040", 0.7), deck: c("#3b4560", 0.8), rail: c("#e6e9ec"),
    },
    hood: [[1.3, 1.89, "cream"], [1.89, 2.64, "body"], [2.64, 2.78, "cream"], [2.78, 3.1, "navy"]],
    lower: [[1.3, 1.89, "cream"], [1.89, 2.64, "body"], [2.64, 2.78, "cream"], [2.78, 3.1, "navy"]],
    cabTop: "navy", hoodRoof: "navy", ramp: "body", badge: ["cream", "plate"], signs: true, emblemY: 2.5,
    lamps: "pairs",
    acRoof: false, visor: 1.33, visorMat: "navy", roof: "roof",
    frame: "sill", frameSeam: "sillSeam", deck: "deck", tank: "underframe", tread: "stepEdge",
    rail: "rail", midRails: [1.85, 1.53], pole: "rail", grab: "rail", topRail: "navy",
    endPlate: { w: 0.05, y: 1.5 },
    frameMarks: "111 006-3",
  },
} as const satisfies Record<string, Cd110Livery>;

export const CD110_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "cd110",
  values: Object.entries(CD110_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];
export const CD110_NUMBER = CD110_LIVERIES.cd110.number;

/** The materials all four share; a livery's palette comes after them. */
const SHARED: Record<string, MaterialSpec> = {
  lampTail: { color: "#95231d", roughness: 0.25, lamp: { role: "tail" } }, glassPale: { color: "#5b6468", metallic: 0.2, roughness: 0.2, glass: true },
  // the photographs show these lenses unlit: grey over dark red
  lampHead: { color: "#e9ebe4", roughness: 0.2, lamp: { role: "head" } }, lampRing: c("#6f7272", 0.4),
  lampLow: { color: "#b9ae98", roughness: 0.25, lamp: { role: "head" } }, lampLowTail: { color: "#7d211c", roughness: 0.25, lamp: { role: "tail" } },
  glass: { color: "#36434d", metallic: 0.2, roughness: 0.15, glass: true }, insulator: c("#4a2c22", 0.5), steel: c("#7e7a74", 0.55), horn: c("#c9cac4"),
  logo: c("#f1f2f0"), bars: c("#ece6d4"), joint: c("#241d1c", 0.8), ledge: c("#55504c", 0.7), slot: c("#0f1011", 0.9), plateRim: c("#cfcabc"),
  underframe: c("#33312f", 0.85), frameDark: c("#1c1c1d", 0.85), equipment: c("#4a4845", 0.8), stepEdge: c("#d8ae1a"),
  buffer: c("#2b2b2c", 0.8), bufferRim: c("#d9d8d2"), bufferWear: c("#18191a", 0.6), cockRed: c("#c02a1e"), cockYellow: c("#dfb516"),
  bogie: c("#3a3734", 0.85), bogieBox: c("#4b4743", 0.8), bogieLight: c("#5c5752", 0.8), spring: c("#6a6661", 0.7), wheel: c("#4b4744", 0.7),
  roofMetal: c("#8d8a80", 0.6), roofDark: c("#38342f", 0.8), coil: c("#5b4a3c", 0.7), choke: c("#c9bd97", 0.7), tankBlack: c("#1c1d1f", 0.6),
};

export const FRAME = HEAD;
export const BUFFERS = FACE;

/** The centre-cab shunter in one of its liveries (CD 110, 111, 210); the default is 110 038-7. */
export function cd110(params?: ParamValues): MeshBuilder {
  const { livery: key } = resolveParams(CD110_PARAMS, params);
  const l: Cd110Livery = CD110_LIVERIES[key as keyof typeof CD110_LIVERIES];
  const m = new MeshBuilder({ ...KIT_PALETTE, ...SHARED, ...l.palette });
  m.scope("cab", () => cab(m, l));
  for (const s of [1, -1]) m.scope(s > 0 ? "front hood" : "rear hood", () => hood(m, s, l));
  m.scope("underframe", () => frame(m, l));
  m.scope("bogies", () => bogies(m));
  m.scope("roof equipment", () => roofEquipment(m, l));
  return m;
}

/**
 * The same shunter for distant views (docs/models/lod.md, lodLocos.ts): the
 * tall blocks and the lower cab as one box, the upper cab on it, the narrow
 * hoods either side; the cabinets with their ramps give way first.
 */
export function cd110Lod(params?: ParamValues, budget = 100): MeshBuilder {
  const { livery: key } = resolveParams(CD110_PARAMS, params);
  const l: Cd110Livery = CD110_LIVERIES[key as keyof typeof CD110_LIVERIES];
  const lowerCab: LodShell = {
    y0: DECK, tip: [[DECK, 2.45], [HOOD_TOP, 2.45]], hw: [[DECK, CAB_W], [HOOD_TOP, CAB_W]],
    side: l.lower, end: l.lower, roof: l.hoodRoof,
  };
  const upperCab: LodShell = {
    y0: WAIST, tip: [...CAB_TIP, [ROOF, 1.12]], hw: [...CAB_HW, [ROOF, 1.12]], side: [[WAIST, EAVE, l.cabTop], [EAVE, 4.1, l.roof]], end: [[WAIST, EAVE, l.cabTop], [EAVE, 4.1, l.roof]], roof: l.roof,
    endWindows: screen(0.06, 1.2, 3.08, 3.8),
    sideWindows: sideWindows([{ u: [-1.1, 1.1], y: [3.01, 3.76] }]),
  };
  const end = (s: number) => czShellLod(hoodSpec(s, l), { xc: s * 3.9, tip: [[DECK, 2.08], [HOOD_TOP, 2.22]], hw: [[DECK, HOOD_W], [HOOD_TOP, HOOD_W]] });
  const cabinet = (s: number): LodShell => ({
    y0: DECK, xc: s * 3, tip: [[DECK, 2.13], [1.88, 2.13], [2.41, 0.8]], hw: [[DECK, 1.44], [2.41, 1.44]],
    side: l.lower, end: l.lower, roof: l.ramp,
  });
  return locoLod({
    palette: { ...KIT_PALETTE, ...SHARED, ...l.palette },
    shells: [lowerCab, upperCab, end(-1), end(1)],
    optionalShells: [-1, 1].map((s) => ({ shell: cabinet(s), optional: 30 + s })),
    boxes: [{ name: "frame", mat: l.frame, x: [-HEAD, HEAD], y: [SILL, DECK], w: SILL_W, top: l.deck }],
    gear: [-1, 1].map((s) => ({ xc: s * PIVOT, half: 1.4 + 0.525 + 0.2, top: SILL })),
  }, budget);
}
