// The Siemens Vectron MS, the Bo'Bo' multi-system electric locomotive of 2010
// on (UIC class 193 in Germany and Austria, where most of the Czech operators'
// units are registered), in the liveries of its Czech operators as one
// `livery` enum: the CD Eurocity scheme of the ELL lease units 193 289-298, the
// RegioJet yellow of the ELL units 193 205-227, the plain white of the RSL
// units in CD service (193 574 and others), and the freight operators' own
// class 383 of CD Cargo and Metrans. The cab ends are vectronFace.ts, everything
// between them vectronBody.ts; this module holds the liveries and the design.
//
// Dimensions (assets/vectron/SOURCES.md): 18.98 m over the buffers, 3.01 m
// wide, 4.25 m high with the collectors down, 9.5 m between the bogie pivots,
// 3.0 m bogie wheelbase, 1.25 m wheels; the shape measured by a camera fit over
// five photographs. See docs/models/vectron.md.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Pt } from "./cabNose.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { ELECTRIC_LOCO_CATALOG, emblem, runningNumber } from "./cd163.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { boxLocoLod, type LocoSpec } from "./boxLocoKit.ts";
import { wordmarkAt, type LetterStyle, type Wordmark } from "./letters.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { HW, SEAM, TIP, noseText, vectronFace, type VectronEnd } from "./vectronFace.ts";
import { FRAME_TOP, LIP, SILL, sideMark, vectronBody, type SideArea, type SideMark } from "./vectronBody.ts";

export const BUFFERS = 18.98 / 2;

// ---------------------------------------------------------------------------
// Marks

/** The CD emblem `h` high, its left edge and foot at (u, y). */
const cdEmblem = (name: string, mat: string, u: number, y: number, h: number): SideMark & { tris: Pt[] } => ({ name, mat, tris: emblem(u, y, h, false) });
/** Lettering in the thin upright strokes, its left edge at u, `h` the capitals' height. */
const words = (name: string, mat: string, text: string, u: number, y: number, h: number, w = 0.5, weight = 0.13, gap = 0.12): SideMark => ({ name, mat, tris: strokeText(text, u, y, h, w * h, gap * h, false, weight * h) });
/** A wordmark's runs in the broad capitals, centred at u. */
const wordmark = (name: string, runs: Wordmark["runs"], u: number, y: number, h: number, style: LetterStyle, layer = 0): SideMark[] =>
  wordmarkAt(runs, u, y, h, false, style, "centre").map((r, i) => ({ name: `${name} ${i + 1}`, mat: r.mat, tris: r.tris, layer }));
/** Convex outlines as triangles. */
const shapes = (polys: ReadonlyArray<ReadonlyArray<Pt>>): Pt[] => polys.flatMap((p) => p.slice(2).flatMap((_, i): Pt[] => [p[0]!, p[i + 1]!, p[i + 2]!]));

/**
 * The CD Cargo mark: two square brackets facing each other, a leaning gap between them, the C
 * (dark) and the D (white); 1 high and 1.55 wide.
 */
const CARGO_C = shapes([[[0, 0.76], [0.13, 0.76], [0.83, 0.76], [0.92, 1], [0, 1]], [[0.13, 0], [0.47, 0], [0.47, 0.76], [0.13, 0.76]], [[0.47, 0], [0.66, 0], [0.78, 0.28], [0.47, 0.28]]]);
const CARGO_D = shapes([[[0.99, 1], [0.89, 0.72], [1.2, 0.72], [1.2, 1]], [[1.2, 0], [1.53, 0], [1.55, 1], [1.2, 1]], [[0.8, 0], [1.2, 0], [1.2, 0.3], [0.93, 0.3]]]);
/** A rectangle in columns narrow enough to follow the hatch's curve. */
const plate = (x0: number, x1: number, y0: number, y1: number, n = 4): Pt[] =>
  Array.from({ length: n }, (_, i) => [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n] as const).flatMap(([a, b]): Pt[] => [[a, y0], [b, y0], [b, y1], [a, y0], [b, y1], [a, y1]]);

/** The lessor's mark, "ELL European Locomotive Leasing" between two arrowheads: its left end at u, 2.07 m long, 0.49 m high on y (photo-193-227-regiojet-side.jpg). */
const ellMark = (u: number, y: number): SideMark[] => {
  const h = 0.49, lean = 0.1;
  const at = (polys: ReadonlyArray<ReadonlyArray<Pt>>) => shapes(polys).map(([a, b]): Pt => [u + a + lean * (b - 0.5), y + b * h]);
  const text = (t: string, row: number) => strokeText(t, u + 0.78, y + h * (0.68 - 0.33 * row), 0.13, 0.075, 0.022, false, 0.018);
  return [
    { name: "lessor's mark", mat: "ell", tris: at([
      [[0, 0.5], [0.2, 0], [0.2, 1]],
      [[0.23, 0], [0.41, 0], [0.41, 0.2], [0.23, 0.2]], [[0.23, 0.4], [0.41, 0.4], [0.41, 0.6], [0.23, 0.6]], [[0.23, 0.8], [0.41, 0.8], [0.41, 1], [0.23, 1]],
      [[0.45, 0], [0.56, 0], [0.56, 1], [0.45, 1]], [[0.6, 0], [0.71, 0], [0.71, 1], [0.6, 1]],
      [[1.7, 0], [1.87, 0], [2.07, 0.5], [1.9, 0.5]], [[1.9, 0.5], [2.07, 0.5], [1.87, 1], [1.7, 1]],
    ]) },
    { name: "lessor's name", mat: "ell", tris: ["EUROPEAN", "LOCOMOTIVE", "LEASING"].flatMap(text) },
  ];
};
const cargoMark = (u: number, y: number, h: number): SideMark[] =>
  ([["cargo mark c", "cargoNavy", CARGO_C], ["cargo mark d", "white", CARGO_D]] as const).map(([name, mat, t]) => ({ name, mat, tris: t.map(([a, b]): Pt => [u + a * h, y + b * h]) }));

// ---------------------------------------------------------------------------
// The liveries

interface Livery {
  title: string;
  /** The unit the livery is modelled on and where its number comes from. */
  numberSource: string;
  number: string;
  palette: Record<string, MaterialSpec>;
  /** The colour of the sides and cab ends over every area. */
  base: string;
  /** Areas of the sides below an edge over |x| ([|x|, y], ascending |x|), carried round the cab's corners; later over earlier. */
  areas: readonly SideArea[];
  /** The cab roofs' slopes, and the dome over the windscreen with the roof's crown behind it. */
  cabRoof: string;
  dome: string;
  /** The roof fairings. */
  fairing: string;
  /** The cab end's own paint and lettering. */
  end: Omit<VectronEnd, "base" | "below" | "dome">;
  /** Lettering on the sides, in the reader's coordinates. */
  marks: readonly SideMark[];
  /** The cab numbers' and the frame number's colour. */
  numbers: string;
}

/** The hatch's running number: its centre 0.75 m to the reader's right, 0.11 m high (193 298's and 383 004's photographs). */
const NUMBER = { lat: 0.75, y: 2.155, h: 0.112 };
const number = (text: string, mat: string) => noseText("number", mat, text, NUMBER.lat, NUMBER.y, NUMBER.h);

/** The Eurocity's edges, measured on the 193 298 and 193 289: the white strip's top and the light blue's. */
const EC_WHITE: Pt[] = [[7.28, 3.08], [7.75, 3.04], [7.92, 2.975], [8.13, 2.8], [8.3, 2.6], [8.5, 2.39], [8.625, 2.27], [8.71, 2.14], [8.78, 1.492], [9.05, 1.492]];
const EC_BLUE: Pt[] = [[7.3, 2.4], [7.64, 2.385], [7.95, 2.3], [8.13, 2.17], [8.29, 1.98], [8.45, 1.8], [8.57, 1.67], [8.65, 1.54], [8.7, 1.492], [9.05, 1.492]];
/** RegioJet's yellow under the white cap. */
const RJ_YELLOW: Pt[] = [[7.8, 3.37], [8.2, 3.2], [8.5, 2.75], [8.75, 2.42], [9.05, 2.36]];

export type VectronLivery = "cdEurocity" | "regiojet" | "cdWhite" | "cdCargo383" | "metrans383";

export const VECTRON_LIVERIES: Readonly<Record<VectronLivery, Livery>> = {
  // 193 298 (photo-193-298-cd-eurocity.jpg; photo-193-289-, 193-295-cd-eurocity-side.jpg, photo-193-293-cd-eurocity.jpg):
  // navy over the white strip over the light blue, the strip turning down forward over the cab side to the
  // lamp units; the navy hatch and centre panel, white louvres, a light blue strip under them
  cdEurocity: {
    title: "CD Eurocity",
    numberSource: "photo-193-298-cd-eurocity.jpg (91 80 6193 298-7 D-ELOC)",
    number: runningNumber("193", "298"),
    palette: { navy: c("#243a86"), skyBlue: c("#1f95de"), white: c("#eef0f2"), cabGrey: c("#7f8a9c", 0.6) },
    base: "navy",
    areas: [{ mat: "white", edge: EC_WHITE }, { mat: "skyBlue", edge: EC_BLUE }],
    cabRoof: "navy", dome: "navy", fairing: "fairing",
    end: {
      panel: "navy", louvre: "white",
      marks: [cdEmblem("emblem", "white", -0.143, 2.0, 0.225), number("193 298", "white")],
    },
    marks: [
      cdEmblem("emblem", "navy", -5.35, 2.56, 0.33),
      words("wordmark", "skyBlue", "\u010cesk\u00e9 dr\u00e1hy", -4.74, 2.66, 0.2),
      words("slogan", "navy", "We connect people and places", -0.1, 2.6, 0.25, 0.42, 0.1, 0.15),
    ],
    numbers: "white",
  },
  // 193 205 (photo-193-205-regiojet.jpg): golden yellow, the white cap over the cab's shoulders and
  // the ledge under the windscreen, the dome over it grey, black grille bars; "|| REGIO" in red and "JET" in navy
  regiojet: {
    title: "RegioJet",
    numberSource: "photo-193-205-regiojet.jpg; 193 205-2 is on the Commons file of 27.06.2016",
    number: runningNumber("193", "205"),
    palette: { yellow: c("#f2b318"), white: c("#eceeee"), red: c("#c8202c"), rjNavy: c("#2a3585"), dome: c("#6d7070", 0.7), faint: c("#8a7434"), ell: c("#25272a") },
    base: "white",
    areas: [{ mat: "yellow", edge: RJ_YELLOW }],
    cabRoof: "white", dome: "dome", fairing: "fairing",
    end: {
      louvre: "yellow",
      marks: [
        ...wordmark("wordmark", [["|| REGIO", "red"], ["JET", "rjNavy"]], -0.25, 2.14, 0.15, { width: 0.7, weight: 0.2, slant: 0.2, gap: 0.14 }) as Array<SideMark & { tris: Pt[] }>,
        number("193 205", "faint"),
      ],
    },
    marks: [
      ...wordmark("wordmark", [["|| REGIO", "red"], ["JET", "rjNavy"]], -3.3, 2.3, 0.72, { width: 0.62, weight: 0.2, slant: 0.16, gap: 0.13 }),
      ...ellMark(3.68, 1.64),
    ],
    numbers: "white",
  },
  // 193 574-1 (photo-193-574-cd-white.jpg): RSL's white with the grey frame, the black
  // grille bars and the dark number on the hatch
  cdWhite: {
    title: "CD white",
    numberSource: "photo-193-574-cd-white.jpg",
    number: runningNumber("193", "574"),
    palette: { white: c("#e4e5e2"), ink: c("#26282b") },
    base: "white",
    areas: [],
    cabRoof: "white", dome: "white", fairing: "fairingDark",
    end: { louvre: "white", marks: [noseText("number", "ink", "6193 574", 0.62, NUMBER.y, NUMBER.h)] },
    marks: [],
    numbers: "ink",
  },
  // 383 004-9 (photo-383-004-cd-vectron.jpg; photo-cd-383-019-...jpg, photo-vectron-383-009-...jpg): CD Cargo's own
  // Vectron MS (383 001 - 022, 2016 on): dark blue over light blue, the edge at the ledge under the
  // windscreen, white louvres; the units' anniversary and portrait artwork is left out
  cdCargo383: {
    title: "CD Cargo 383",
    numberSource: "photo-383-004-cd-vectron.jpg (383 004-9)",
    number: runningNumber("383", "004"),
    palette: { cargoBlue: c("#26367c"), cargoLight: c("#2b86d3"), cargoNavy: c("#1b2656"), white: c("#eef0f2"), frame: c("#4d5257", 0.7) },
    base: "cargoBlue",
    areas: [{ mat: "cargoLight", edge: [[7.86, 2.45], [8.4, 2.45], [8.8, 2.365], [9.05, 2.365]] }],
    cabRoof: "cargoBlue", dome: "cargoBlue", fairing: "fairing",
    end: { louvre: "white", marks: [...cargoMark(-0.235, 2.0, 0.265) as Array<SideMark & { tris: Pt[] }>, noseText("number", "white", "383 004-9", NUMBER.lat, NUMBER.y, NUMBER.h)] },
    marks: [
      // beside the cab door: 383 004's side is photographed on the reader's right; the other side is set the same way round its own cab
      ...[...cargoMark(2.05, 1.5, 0.62), words("wordmark", "white", "Cargo", 3.2, 1.6, 0.44, 0.55, 0.17)].map((k): SideMark => ({ ...k, side: 1 })),
      ...[...cargoMark(-5.0, 1.5, 0.62), words("wordmark", "white", "Cargo", -3.85, 1.6, 0.44, 0.55, 0.17)].map((k): SideMark => ({ ...k, side: -1 })),
    ],
    numbers: "white",
  },
  // 383 409-0 (photo-metrans-383-409-dresden-neustadt.jpg; photo-lokomotiva-383-405-8-metrans.jpg): the Vectron MS of
  // METRANS, the HHLA's rail arm (383 401 - 440, 2019 on; its class 386 are TRAXX): silver all over with
  // the frame in the same silver, black grille bars, the blue HHLA plate on the hatch; on each side the
  // white-edged grey panel with the navy and red bars and "METRANS" in navy
  metrans383: {
    title: "Metrans 383",
    numberSource: "photo-metrans-383-409-dresden-neustadt.jpg (383 409-0)",
    number: runningNumber("383", "409"),
    palette: {
      silver: { color: "#b9bcbe", metallic: 0.3, roughness: 0.45 }, frame: c("#a4a7a8", 0.6), ink: c("#1e1f21", 0.7),
      panelWhite: c("#eceeef"), panelGrey: c("#7d8691"), mtNavy: c("#2f3f93"), red: c("#cc2230"), hhlaBlue: c("#1d3f86"), hhlaWhite: c("#f2f3f4"),
    },
    base: "silver",
    areas: [],
    cabRoof: "silver", dome: "silver", fairing: "fairing",
    end: {
      louvre: "silver",
      marks: [
        { name: "hhla plate", mat: "hhlaBlue", tris: plate(-0.62, -0.1, 2.12, 2.3), proud: 0.007 },
        { ...noseText("hhla", "hhlaWhite", "HHLA", -0.42, 2.16, 0.1), proud: 0.01 },
        { name: "hhla mark", mat: "hhlaWhite", tris: plate(-0.2, -0.15, 2.14, 2.28, 1), proud: 0.01 },
        noseText("number", "ink", "383 409-0", 0.64, NUMBER.y, NUMBER.h),
      ],
    },
    marks: [
      { name: "name panel edge", mat: "panelWhite", tris: shapes([[[-3.75, 1.72], [4.45, 1.72], [4.45, 3.2], [-3.75, 3.2]]]) },
      { name: "name panel", mat: "panelGrey", tris: shapes([[[-3.63, 1.84], [4.33, 1.84], [4.33, 3.08], [-3.63, 3.08]]]), layer: 1 },
      ...wordmark("wordmark", [["|", "mtNavy"], ["|", "red"], [" METRANS", "mtNavy"]], 0.35, 1.98, 0.96, { width: 0.88, weight: 0.24, gap: 0.12 }, 2),
    ],
    numbers: "ink",
  },
};

export const VECTRON_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "cdEurocity",
  values: Object.entries(VECTRON_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];

/** The colours every livery shares: the frame, the black surrounds, the roof and what stands on it. */
const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  frame: c("#494c4f", 0.75),
  seam: c("#17181a", 0.8),
  grilleBlack: c("#141517", 0.7),
  screenBlack: c("#17191b", 0.55),
  lampCase: { color: "#a9b0b0", metallic: 0.2, roughness: 0.4 },
  lampPanel: { color: "#8f9a9c", metallic: 0.2, roughness: 0.3 },
  lampRim: { color: "#7f8888", metallic: 0.3, roughness: 0.35 },
  hook: c("#4a4d50", 0.7),
  handrail: { color: "#c9ccce", metallic: 0.3, roughness: 0.4 },
  recess: c("#121314", 0.9),
  tyre: c("#69645d", 0.7),
  tread: c("#54585b", 0.85),
  bufferPlate: c("#292b2e", 0.6),
  plough: c("#666866", 0.8),
  hoseRed: c("#b5202a"),
  hoseYellow: c("#d9b01f"),
  fairing: { color: "#7c8388", roughness: 0.65 },
  fairingDark: { color: "#565c63", roughness: 0.6 },
  fairFrame: c("#5c6368", 0.7),
  louvre: c("#25282b", 0.85),
  slat: c("#4b5055", 0.7),
  flange: c("#2b2e31", 0.8),
  bolt: c("#b9bdbf", 0.5),
  roofRed: c("#7c2426", 0.65),
  roofGear: c("#55595d", 0.65),
  busbar: { color: "#8d9296", metallic: 0.4, roughness: 0.5 },
  apparatus: c("#74797c", 0.7),
  damper: { color: "#8b8f92", metallic: 0.3, roughness: 0.5 },
  axleCap: c("#5d6164", 0.6),
  wheelDisc: c("#5a5249", 0.8),
};

const liveryOf = (params?: ParamValues): Livery => VECTRON_LIVERIES[resolveParams(VECTRON_PARAMS, params).livery as VectronLivery];

/** The Vectron in one of its Czech operators' liveries; the default is CD's Eurocity 193 298. */
export function vectron(params?: ParamValues): MeshBuilder {
  const l = liveryOf(params);
  const m = new MeshBuilder({ ...PALETTE, ...l.palette });
  vectronBody(m, l);
  for (const e of [1, -1] as const)
    m.scope(e > 0 ? "front cab" : "rear cab", () => vectronFace(m, e, { ...l.end, base: l.base, below: l.areas, ...(l.dome !== l.base ? { dome: l.dome } : {}) }));
  m.scope("lettering", () => {
    for (const sd of [-1, 1])
      m.scope(sd > 0 ? "right" : "left", () => {
        for (const k of l.marks) if ((k.side ?? sd) === sd) sideMark(m, k, sd);
        // the running number on the frame, as the photographed units' UIC numbers
        const h = 0.1, w = h * 0.56, gap = h * 0.2;
        sideMark(m, { name: "number", mat: l.numbers, tris: strokeText(l.number, 0.9 - strokeWidth(l.number, w, gap) / 2, 1.27, h, w, gap, false, h * 0.15) }, sd);
      });
  });
  return m;
}

// ---------------------------------------------------------------------------
// The distant model

/** The same shape for the shared box-locomotive distant model (boxLocoKit.ts `boxLocoLod`). */
function lodSpec(l: Livery): LocoSpec {
  const top = (a: SideArea) => a.edge[0]![1];
  const levels: Array<[number, string]> = [...[...l.areas].reverse().map((a): [number, string] => [Math.min(top(a), 3.35), a.mat]), [3.35, l.base], [4.01, l.cabRoof]];
  const side: Array<[number, number, string]> = [[SILL, FRAME_TOP, "frame"]];
  for (const [y, mat] of levels) { const y0 = side[side.length - 1]![1]; if (y > y0 + 1e-6) side.push([y0, y, mat]); }
  const front = l.end.panel ?? (l.areas.length ? l.areas[l.areas.length - 1]!.mat : l.base);
  return {
    palette: { ...PALETTE, ...l.palette },
    y0: SILL,
    tip: [[SILL, 8.8], [1.4, TIP - 0.085], [2.36, TIP], [2.6, TIP - 0.1], [3.575, TIP - 0.49], [4.01, TIP - 1.17]],
    hw: [[SILL, HW], [3.37, HW], [3.9, 1.055], [4.01, 0.4]],
    endPlan: (y, w) => { const b = y < 2.4 ? 0.45 : 0.6; return [[0, 0], [w * 0.62, 0.05], [w, y > 3.95 ? 0.1 : b]]; },
    corner: "end",
    side, end: [[SILL, 1.4, "frame"], [1.4, 2.36, front], [2.36, 4.01, l.base]],
    roof: l.fairing,
    buffers: BUFFERS, beam: 8.8,
    frame: { y0: LIP, y1: SILL, half: 8.6, hw: 1.4, mat: "frame" },
    bogies: [-4.75, 4.75].map((xc) => ({ xc, axles: [-1.5, 1.5], wheelR: 0.625, frameTop: 0.97 })),
    sideItems: [], endItems: [{ kind: "window", name: "windscreen", z: [-1.13, 1.13], y: [2.62, 3.56] }],
    roofItems: [{ name: "fairing", x: [-SEAM + 2, SEAM - 2], w: [1.0, 0.8], y: [3.98, 4.1], mat: l.fairing }],
    underItems: [[-2.2, 2.2, 0.42, SILL, 1.2]],
    number: l.number,
  };
}

/** The same locomotive for distant views (docs/models/lod.md). */
export function vectronLod(params?: ParamValues): MeshBuilder {
  return boxLocoLod(lodSpec(liveryOf(params)));
}

export const VECTRON_DESIGNS: ProceduralDesign[] = [
  // the MS of the Czech operators' leases: 6.4 MW under AC, 200 km/h, 89 t (on the 193 227's data panel);
  // the freight operators' own units (CD Cargo and Metrans class 383) are the 160 km/h package, the same 6.4 MW
  { id: "proc-vehicle-vectron", game: { weight: 89, power: 6400, maxspeed: 200, accel: null, variants: [
    { params: { livery: "cdCargo383" }, maxspeed: 160 },
    { params: { livery: "metrans383" }, maxspeed: 160 },
  ] }, title: "Siemens Vectron", build: vectron, buildLod: vectronLod, params: VECTRON_PARAMS, catalog: ELECTRIC_LOCO_CATALOG, references: "vectron" },
];
