// The CD 150 / 151 (Skoda 65E, 66E) and its liveries: the body is cd150Body.ts, what it stands on and carries
// on the roof cd150Under.ts, both measured on photographs (assets/cd-150/SOURCES.md). The ZSR 350's liveries are
// drawn on the same body. The native vlakosimdb drawing stays for the comparison (cd150Comparison.ts).
import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import { side } from "./vehicleParts.ts";
import {
  LOD_GLASS, fitLod, lodBands, lodBogie, lodRoofBox, lodSideBox, windowBands,
  type LodBand, type LodPart, type LodRect, type LodShell,
} from "./lodKit.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { CD163_PALETTE, bandAt, runningNumber, type Band } from "./cd163.ts";
import { rollWheels } from "./rolling.ts";
import type { Wordmark } from "./letters.ts";
import { cd150End, cd150Hood, cd150Shell, cd150Side, CAB_X, FOOT, GUTTER, HOOD, W, WINDOWS, WINDOW_Y, DOOR_WINDOW, FILTERS, FILTER_ROWS, FILTER_ROWS_350, noseX, type Cd150Paint } from "./cd150Body.ts";
import { cd150Bogies, cd150Roof, cd150Under, HALF_BASE, PIVOT, WHEEL_R } from "./cd150Under.ts";

const PALETTE: Record<string, MaterialSpec> = {
  ...CD163_PALETTE,
  green: { color: "#1b6a4d", roughness: 0.6 },
  cream: { color: "#d8cba2", roughness: 0.6 },
  rib: { color: "#cfc197", roughness: 0.65 },
  roof: { color: "#6d6c67", roughness: 0.75 },
  roofSeam: { color: "#4b4b48", roughness: 0.8 },
  cooler: { color: "#62615a", roughness: 0.75 },
  pantograph: { color: "#3c3d3f", metallic: 0.2, roughness: 0.6 },
  seam: { color: "#4a4a42", roughness: 0.8 },
  channel: { color: "#4d4a42", roughness: 0.8 },
  pocket: { color: "#1b1d1e", roughness: 0.9 },
  filter: { color: "#23282b", roughness: 0.85 },
  filterLine: { color: "#33393c", roughness: 0.8 },
  louvre: { color: "#1c1e20", roughness: 0.9 },
  slat: { color: "#4a4b48", roughness: 0.7 },
  bar: { color: "#35373a", roughness: 0.75 },
  handrail: { color: "#a3a7aa", metallic: 0.2, roughness: 0.45 },
  plateRim: { color: "#cfcfc8", roughness: 0.5 },
  ink: { color: "#17181c", roughness: 0.6 },
  treadEdge: { color: "#d9a92c", roughness: 0.6 },
  ploughYellow: { color: "#d6a92c", roughness: 0.65 },
  hoseRed: { color: "#b52a2a", roughness: 0.6 },
  bufferBlack: { color: "#26282b", roughness: 0.75 },
  bufferRim: { color: "#c9c9c4", roughness: 0.6 },
  insulator: { color: "#4d2f27", roughness: 0.6 },
  lampTail: { color: "#bcc3c6", roughness: 0.35 },
  boxCover: { color: "#55575a", roughness: 0.7 },
  spoke: { color: "#5b5c5e", roughness: 0.65 },
  console: { color: "#77797a", roughness: 0.7 },
  damper: { color: "#a8a496", roughness: 0.6 },
  tank: { color: "#8d8f8c", roughness: 0.65 },
  deckRail: { color: "#3f4246", roughness: 0.75 },
  breaker: { color: "#a8231c", roughness: 0.6 },
};

// Running number in the 1988 CSD/CD scheme: class 150, serial 222 (the CD-era
// 150.2 subclass), check digit 8 (see docs/models/vehicles.md, "Running numbers").
export const CD150_NUMBER = "150 222-8";

/**
 * A livery of the CD 150 body. The CD 151 and the ZSR 350 (Skoda 66E and 55E)
 * share the 150's body and are drawn on it in their own paint; see
 * docs/models/loco-liveries.md.
 */
export interface Cd150Livery {
  title: string;
  /** The vlakosimdb directory under db/train/loco/electric; a livery read from photographs names its photo instead. */
  source?: string;
  /** The reference photograph a livery without a vlakosimdb model is read from (assets/cd-150/). */
  photo?: string;
  number: string;
  numberSource: string;
  palette?: Record<string, MaterialSpec>;
  /** The body's colour bands from its foot to the gutter, low first; a band's fourth entry is its ribs' material. */
  bands: readonly Band[];
  /** Bands painted over the cab sections and the ends, when they differ from the machine room's. */
  cabBands?: readonly Band[];
  /** Bands on the ends below the screens, when they differ from the cabs' sides. */
  noseBands?: readonly Band[];
  /** The cab doors' own paint. */
  door?: string;
  /** The field round the screens, the narrow facet beside it, the first of the cab roof behind it; the first two are the top band's paint, the third the roof's, unless given. */
  crown?: string;
  facet?: string;
  dome?: string;
  /** The frames of the grilles on the hood's slope (the hood's own paint unless given). */
  hoodFrame?: string;
  /** The number painted on the ends and the lower band instead of the red plates. */
  painted?: boolean;
  /** The number painted white on the lower band, after `prefix`, its middle at `at`. */
  bandNumber?: { prefix: string; at: readonly [number, number] };
  /** The figures' paint on the ends of a painted livery. */
  ink?: string;
  /** The side plates low on the skirt; the emblem on the lower band. */
  skirtPlates?: boolean;
  /** The side emblem under the bank of filters by the viewer's left cab, without lettering after it. */
  emblemInField?: boolean;
  /** The 350's three rows of filters; the filters' frames in a paint of their own. */
  threeRows?: boolean;
  filterFrame?: string;
  /** An air conditioner over each cab. */
  airCon?: boolean;
  /** Teeth of paint over the bands (cd150Body.ts) and the bands seen from afar instead. */
  teeth?: Cd150Paint["teeth"];
  lodBands?: readonly Band[];
  /** The plough's plates, yellow unless given. */
  plough?: string;
  /** The side skirt and the apron over the buffer beam. */
  skirt: string;
  sideEmblem: boolean;
  frontEmblem: boolean;
  /** The operator's lettered wordmark (letters.ts), on the sides and the ends. */
  wordmark?: Wordmark;
}

const c = (color: string, roughness = 0.6): MaterialSpec => ({ color, roughness });

/** The CEZ engine's teeth as a viewer sees them (x to the right): the first and last run out over the cabs. */
const CEZ_TEETH: ReadonlyArray<Ring> = [
  [[-7.95, 0.98], [-3.51, 0.98], [-7.95, 2.67]],
  ...[0, 1, 2, 3, 4].map((k): Ring => [[-3.51 + 2.25 * k, 0.98], [k === 4 ? 7.95 : -1.26 + 2.25 * k, 0.98], [-3.85 + 2.25 * k, 2.06]]),
  ...[0, 1, 2, 3, 4].map((k): Ring => [[-4.87 + 2.25 * k, 2.45], [-5.3 + 2.21 * k, 3.48], [k === 0 ? -7.72 : -5.3 + 2.21 * (k - 1), 3.48]]),
  [[7.95, 1.8], [7.95, 3.48], [3.54, 3.48]],
];

export const CD150_LIVERIES = {
  cd150: {
    title: "CD 150",
    source: "cd_150",
    number: CD150_NUMBER,
    numberSource: "photo-150-222-front-three-quarter.jpg",
    // photo-150-222-front-three-quarter.jpg: the edge at 1.77 m; the facet beside the screens in the roof's grey
    photo: "photo-150-222-front-three-quarter.jpg",
    bands: [[0, 1.77, "green"], [1.77, 3.7, "cream", "rib"]],
    facet: "roof",
    skirt: "green",
    sideEmblem: true,
    frontEmblem: true,
  },
  cd151: {
    title: "CD 151",
    source: "cd_151",
    // photo-151-023-green-three-quarter.jpg: brighter paints, steel frames round the filters, plates and a painted number
    photo: "photo-151-023-green-three-quarter.jpg",
    number: runningNumber("151", "023"),
    numberSource: "photo-151-023-green-three-quarter.jpg",
    palette: { green: c("#0f7d5f", 0.5), cream: c("#e3d9b4", 0.5), rib: c("#ddd2ab", 0.55), roof: c("#8a8c88", 0.7), cooler: c("#8a8c88", 0.7) },
    bands: [[0, 1.77, "green"], [1.77, 3.7, "cream", "rib"]],
    facet: "roof",
    filterFrame: "handrail",
    bandNumber: { prefix: "91547", at: [2.1, 1.28] },
    skirt: "green",
    sideEmblem: true,
    emblemInField: true,
    frontEmblem: true,
  },
  cd151Cez: {
    title: "CD 151 CEZ",
    source: "cd_151_cez",
    // photo-151-019-cez-side.jpg: orange teeth into silver from both edges, over windows' height and filters alike;
    // the other side repeats them and the ends are plain orange, no photograph shows either
    photo: "photo-151-019-cez-side.jpg",
    number: runningNumber("151", "019"),
    numberSource: "photo-151-019-cez-side.jpg; the advertiser's own mark and lettering are not modelled",
    palette: {
      cezOrange: c("#e8701c", 0.5), silver: c("#9ba6ab", 0.45), logo: c("#2a2f45", 0.5), roof: c("#ea7f3c", 0.6), roofSeam: c("#b85a22", 0.7),
      cooler: c("#ea7f3c", 0.6), cezFilter: c("#8a3d17", 0.8), filter: c("#3b4650", 0.8), channel: c("#6f7a80", 0.6), handrail: c("#7d8890", 0.5),
    },
    bands: [[0, 0.98, "cezOrange"], [0.98, 3.48, "silver"], [3.48, 3.7, "cezOrange"]],
    noseBands: [[0, 3.7, "cezOrange"]],
    lodBands: [[0, 1.5, "cezOrange"], [1.5, 2.8, "silver"], [2.8, 3.7, "cezOrange"]],
    teeth: { mat: "cezOrange", filter: "cezFilter", tris: CEZ_TEETH },
    skirtPlates: true,
    skirt: "cezOrange",
    sideEmblem: true,
    frontEmblem: true,
  },
  // The 350 on the same body: three rows of filters; photographs of the engines named, no operator's mark drawn
  zsr350: {
    title: "ZSR 350",
    source: "zsr_350",
    // photo-350-020-retro-front.jpg, the first livery put back on: blue to the crease, cream above it
    photo: "photo-350-020-retro-front.jpg",
    number: runningNumber("350", "020"),
    numberSource: "photo-350-020-retro-front.jpg",
    palette: { zsrBlue: c("#1d3a78", 0.5), cream: c("#e2d9b8"), rib: c("#d9cfac", 0.65), blueRib: c("#1f3e80", 0.55) },
    bands: [[0, 2.56, "zsrBlue", "blueRib"], [2.56, 3.7, "cream", "rib"]],
    facet: "roof",
    threeRows: true,
    airCon: true,
    skirt: "zsrBlue",
    sideEmblem: false,
    frontEmblem: false,
  },
  zsr350No001: {
    title: "ZSR 350 001",
    source: "zsr_350_001",
    // photo-350-001-three-quarter.jpg: pale grey over slate, the screens' field between the two
    photo: "photo-350-001-three-quarter.jpg",
    number: runningNumber("350", "001"),
    numberSource: "photo-350-001-three-quarter.jpg, by the photograph's title",
    palette: { slate: c("#5f6d77", 0.55), pearl: c("#b7c4cd", 0.5), fog: c("#8294a2", 0.5), roof: c("#8b949b", 0.7), cooler: c("#8b949b", 0.7), handrail: c("#33383d", 0.5) },
    bands: [[0, 1.6, "slate"], [1.6, 3.7, "pearl"]],
    crown: "fog",
    facet: "fog",
    dome: "fog",
    threeRows: true,
    airCon: true,
    skirt: "slate",
    sideEmblem: false,
    frontEmblem: false,
  },
  zsr350No002: {
    title: "ZSR 350 002",
    source: "zsr_350_002",
    // photo-350-002-three-quarter.jpg: red, a white band from the lamps to the crease, a white facet, red ploughs
    photo: "photo-350-002-three-quarter.jpg",
    number: runningNumber("350", "002"),
    numberSource: "photo-350-002-three-quarter.jpg",
    palette: { red: c("#b3222e", 0.5), pearl: c("#e2e2de", 0.5), roof: c("#a7a49c", 0.7), cooler: c("#a7a49c", 0.7) },
    bands: [[0, 1.77, "red"], [1.77, 2.56, "pearl"], [2.56, 3.7, "red"]],
    facet: "pearl",
    threeRows: true,
    airCon: true,
    plough: "red",
    skirt: "red",
    sideEmblem: false,
    frontEmblem: false,
  },
  zsr350No003: {
    title: "ZSR 350 003",
    source: "zsr_350_003",
    // photo-350-003-three-quarter.jpg: a red machine room over white and grey; the cabs red, white and silver
    photo: "photo-350-003-three-quarter.jpg",
    number: runningNumber("350", "003"),
    numberSource: "photo-350-003-three-quarter.jpg",
    palette: {
      red: c("#a01c28", 0.5), pearl: c("#e6e3d8", 0.5), slate: c("#5d666c", 0.55), silver: c("#a9b0b8", 0.45), roof: c("#969ca0", 0.65), cooler: c("#a9aba8", 0.65),
      filter: c("#6d1720", 0.8), filterLine: c("#7f1c27", 0.8), pantograph: c("#7a2630", 0.6), handrail: c("#d9dad8", 0.45), channel: c("#a5a8aa", 0.6),
    },
    bands: [[0, 1.2, "slate"], [1.2, 1.77, "pearl"], [1.77, 3.7, "red"]],
    cabBands: [[0, 1.2, "slate"], [1.2, 1.77, "red"], [1.77, 2.56, "pearl"], [2.56, 3.7, "silver"]],
    dome: "silver",
    painted: true,
    ink: "white",
    bandNumber: { prefix: "91566", at: [-2.6, 1.06] },
    threeRows: true,
    airCon: true,
    skirt: "slate",
    sideEmblem: false,
    frontEmblem: false,
  },
  zsr350No004: {
    title: "ZSR 350 004",
    source: "zsr_350_004",
    // photo-350-004-front.jpg: brighter blue to the crease under white, grey ploughs, ochre pantographs
    photo: "photo-350-004-front.jpg",
    number: runningNumber("350", "004"),
    numberSource: "photo-350-004-front.jpg",
    palette: { navy: c("#2f3f92", 0.5), blueRib: c("#35469a", 0.55), pearl: c("#e6e4da", 0.5), rib: c("#dbd9cf", 0.6), greyPlough: c("#6f7278", 0.7), pantograph: c("#a08335", 0.6) },
    bands: [[0, 2.56, "navy", "blueRib"], [2.56, 3.7, "pearl", "rib"]],
    facet: "roof",
    threeRows: true,
    plough: "greyPlough",
    skirt: "navy",
    sideEmblem: false,
    frontEmblem: false,
  },
  // CD's current blue (the Najbrt scheme, from 2008), read from photo-150-226-side.jpg and
  // photo-150-203-side.jpg: no plates, the number black on the ends and white on the navy band; the
  // white emblem and the "Ceske drahy" lettering after it
  cdBlue: {
    title: "CD 150 blue",
    photo: "photo-150-226-side.jpg",
    number: runningNumber("150", "226"),
    numberSource: "photo-150-226-side.jpg",
    palette: {
      navy: c("#1d2f6c", 0.5),
      skyBlue: c("#328cdc", 0.5),
      skyRib: c("#3994e4", 0.5),
      white: c("#e6e8e6", 0.5),
      logo: c("#eef0f2", 0.5),
      roof: { color: "#4b5688", roughness: 0.65 },
      roofSeam: { color: "#30395f", roughness: 0.7 },
      cooler: { color: "#4b5688", roughness: 0.65 },
      pantograph: { color: "#262e52", metallic: 0.2, roughness: 0.6 },
      deckRail: { color: "#2b3358", roughness: 0.7 },
      filter: { color: "#13294c", roughness: 0.8 },
      filterLine: { color: "#1f3b66", roughness: 0.8 },
      channel: { color: "#1f62a6", roughness: 0.7 },
      seam: { color: "#1f5c9c", roughness: 0.7 },
      handrail: { color: "#d4d8da", metallic: 0.2, roughness: 0.4 },
    },
    // navy to 1.50 m, white to 1.80, blue to the white strip under the gutter; the ends white above the crease
    bands: [[0, 1.5, "navy"], [1.5, 1.8, "white"], [1.8, 3.4, "skyBlue", "skyRib"], [3.4, 3.7, "white"]],
    crown: "white",
    facet: "white",
    dome: "white",
    hoodFrame: "white",
    painted: true,
    bandNumber: { prefix: "91547", at: [2.115, 1.28] },
    skirt: "navy",
    sideEmblem: true,
    frontEmblem: true,
    wordmark: { runs: [["\u010Cesk\u00E9 dr\u00E1hy", "logo"]], side: { h: 0.17, v: 2.02 } },
  },
} as const satisfies Record<string, Cd150Livery>;

export const CD150_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "cd150",
  values: Object.entries(CD150_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];

/** The livery as the body's builder takes it (cd150Body.ts). */
function paintOf(l: Cd150Livery): Cd150Paint {
  const bands = l.bands, nose = l.noseBands ?? l.cabBands ?? bands;
  const top = (b: readonly Band[]): string => bandAt(b, 3.4)[2];
  return {
    number: l.number, bands, ...(l.cabBands ? { cabBands: l.cabBands } : {}), noseBands: nose, ...(l.door ? { door: l.door } : {}),
    crown: l.crown ?? top(nose), facet: l.facet ?? top(nose), dome: l.dome ?? "roof", hoodFrame: l.hoodFrame ?? "cooler",
    skirt: l.skirt, plates: !l.painted, ink: l.ink ?? "ink", sideEmblem: l.sideEmblem, emblemInField: l.emblemInField ?? l.wordmark?.side !== undefined, frontEmblem: l.frontEmblem,
    ...(l.bandNumber ? { bandNumber: l.bandNumber } : {}), ...(l.skirtPlates ? { skirtPlates: true } : {}), filterRows: l.threeRows ? FILTER_ROWS_350 : FILTER_ROWS,
    ...(l.filterFrame ? { filterFrame: l.filterFrame } : {}), ...(l.airCon ? { airCon: true } : {}), ...(l.teeth ? { teeth: l.teeth } : {}),
    ...(l.wordmark ? { wordmark: l.wordmark } : {}), rail: "handrail", tread: "treadEdge",
  };
}

/** The CD 150 in one of its liveries (CD 150, CD 151, ZSR 350); the default is 150 222-8. */
export function cd150(params?: ParamValues): MeshBuilder {
  const { livery: key } = resolveParams(CD150_PARAMS, params);
  const livery: Cd150Livery = CD150_LIVERIES[key as keyof typeof CD150_LIVERIES];
  const m = new MeshBuilder({ ...PALETTE, ...livery.palette });
  const p = paintOf(livery);
  m.scope("body", () => {
    m.scope("shell", () => cd150Shell(m, p));
    for (const s of [-1, 1] as const) m.scope(s > 0 ? "right side" : "left side", () => cd150Side(m, s, p));
    m.scope("cooler", () => cd150Hood(m, p));
  });
  for (const e of [-1, 1] as const) m.scope(e > 0 ? "front cab" : "rear cab", () => cd150End(m, e, p));
  let wheelsets: string[] = [];
  m.scope("bogies", () => { wheelsets = cd150Bogies(m); });
  m.scope("underframe", () => cd150Under(m, { beam: livery.skirt, plough: livery.plough ?? "ploughYellow", tread: "treadEdge" }));
  m.scope("roof equipment", () => cd150Roof(m));
  // the spoked wheelsets roll with the distance travelled
  rollWheels(m, wheelsets, 2 * WHEEL_R);
  return m;
}

// --- low level of detail ------------------------------------------------------------

/**
 * The CD 150 for distant views (the shared kit, lodKit.ts): the shell from the
 * end's profile rolling over into the roof, painted in the livery's bands and
 * cab paint, the windscreens as one band per end, the machine room's windows and
 * the cab doors' (optional, the smallest first), the right side's filters and
 * shutters (optional), the frame and skirt, a block per bogie and the hood on the
 * roof; no pantograph. Within `budget` triangles for every livery.
 */
export function cd150Lod(params?: ParamValues, budget = 100): MeshBuilder {
  const { livery: key } = resolveParams(CD150_PARAMS, params);
  const livery: Cd150Livery = CD150_LIVERIES[key as keyof typeof CD150_LIVERIES];
  const p = paintOf(livery);
  const roofed = (bands: readonly Band[]): LodBand[] => [...lodBands(bands, FOOT, GUTTER), [GUTTER, 3.97, "roof"]];
  // the white strip under the gutter is left out from afar
  const plain = (bands: readonly Band[]): readonly Band[] => bands.filter(([y0]) => y0 < 3.3);
  const nose: LodBand[] = [...lodBands(p.noseBands!, FOOT, 2.56), [2.56, 3.86, p.crown], [3.86, 3.97, "roof"]];
  const small = (w: LodRect): LodRect => ({ ...w, optional: (w.u[1] - w.u[0]) * (w.y[1] - w.y[0]) });
  const shell: LodShell = {
    y0: FOOT,
    tip: [[FOOT, 7.74], [1.5, 7.77], [1.8, 7.95], [2.56, 7.95], [GUTTER, noseX(GUTTER)], [3.86, 6.98], [3.97, 5.95]],
    hw: [[FOOT, W], [GUTTER, W], [3.86, 1.03], [3.97, 0.9]],
    side: roofed(plain(livery.lodBands ?? livery.bands)),
    end: nose,
    ...(livery.cabBands ? { cab: { x: CAB_X, side: roofed(livery.cabBands) } } : {}),
    roof: "roof",
    endWindows: windowBands([-1, 1].map((s) => ({ u: side(s, 0.06, 1.31), y: [2.72, 3.52] as const })), 0.4),
    sideWindows: [
      ...WINDOWS.map(([a, b]) => small({ u: [a, b], y: WINDOW_Y, mat: LOD_GLASS, sides: [-1] })),
      small({ u: [DOOR_WINDOW[0], DOOR_WINDOW[1]], y: [DOOR_WINDOW[2], DOOR_WINDOW[3]], mat: LOD_GLASS, mirror: true }),
      { u: [FILTERS[0]![0], FILTERS[1]![1]], y: [p.filterRows[0]![0], p.filterRows[p.filterRows.length - 1]![1]], mat: "filter", sides: [1], mirror: true, optional: 20 },
      { u: [-1.96, 1.96], y: [2.74, 3.5], mat: "slat", sides: [1], optional: 25 },
    ],
  };
  const parts: LodPart[] = [
    { draw: (m) => m.scope("skirt", () => lodSideBox(m, livery.skirt, [[-1, 0.72], [1, 0.72], [1.84, FOOT], [-1.84, FOOT]], -W, W)) },
    { draw: (m) => m.scope("running gear", () => { for (const x of [-PIVOT, PIVOT]) lodBogie(m, x, HALF_BASE + WHEEL_R, FOOT, 1.1); }) },
    { draw: (m) => m.scope("cooler", () => lodRoofBox(m, "cooler", -HOOD, HOOD, 1.38, 0.8, 3.6, 4.45)) },
  ];
  return fitLod({ palette: { ...PALETTE, ...livery.palette }, shells: [shell], parts }, budget);
}
