// The CKD T 478.x Bo'Bo' diesel-electric locomotives of CSD / CD: the T 478.3
// "Brejlovec" (CD 753, rebuilt with electric train heating as the 750) and the
// T 478.4 (CD 754) on one body -- this design, `livery` -- and the T 478.1
// "Bardotka" or "Zamracena" (CD 751, rebuilt as the 749) on its own body, its
// own design in cd749.ts, drawn by `buildT478` here.
//
// The Brejlovec is drawn by cd750Loco.ts from the body and running gear of cd750Body.ts and
// cd750Under.ts, measured on photographs; this module holds its liveries, each read from a
// photograph of the engine whose number it carries (assets/cd-750/SOURCES.md).
//
// The Bardotka is reconstructed from the native JT7 XML and BMPs of vlakosimdb
// (assets/cd-750/native). Its source coordinates: x along the body from the end the side BMP
// draws at its left, y up, z across; Factory X = x - centre, so a side BMP column c lies at
// X = c / 10 - centre and a front BMP column u at z = 1.5 - u / 10 (seen from ahead).
// 16.50 m over the buffers, body 0.6 .. 15.9 with its noses to 0.2 and 16.3, 9.0 m
// between the pivots, 2.4 m bogie wheelbase, 1.0 m wheels (assets/cd-750/SOURCES.md).

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { bandAt, emblem, lettering, runningNumber } from "./cd163.ts";
import { wordmarkAt, type Wordmark } from "./letters.ts";
import {
  DIESEL_PALETTE, block, bogie, buffers, coupling, endPanel, endSurface, exhaust, extrude, horn, lerpTable, paint, planBody, plough,
  rect, roofFan, roundRect, side, sideDecal, sideGrille, sideHandrail, sidePlate, sideWindow, tankX,
  type Band, type BogieSpec, type PlanBody, type Wall,
} from "./dieselParts.ts";
import { locoLod, overlay, planBodyLod, screen as lodScreen, sideWindows } from "./lodLocos.ts";
import { cdCargo7537, cdCargo7537Lod } from "./cdCargo7537.ts";
import type { BrejlovecLivery } from "./cd750Body.ts";
import { brejlovecLod, buildBrejlovec } from "./cd750Loco.ts";

/** The Bardotka's body, read from the vlakosimdb XML profiles (source metres from the left end). */
interface T478Geometry {
  /** Half the source canvas: Factory x = source x - centre. */
  centre: number;
  /** The source x of the left end's skin at height y (the right end mirrors). */
  endX: (y: number) => number;
  /** The plan's points from the centre line: z and the source x at that z for a height. */
  plan: (y: number) => Array<[number, number]>;
  half: (y: number) => number;
  heights: number[];
  /** The frame's ends (source x) and its plan chamfer. */
  frameEnd: number;
  frameChamfer: [number, number];
  /** The cab sections: source x where the machine room begins. */
  cabX: number;
  /** Buffer heads' faces (Factory |x|). */
  overBuffers: number;
}

/** A livery of the T 478.1 "Bardotka" (cd749.ts): its paint by height. */
export interface Cd750Livery {
  title: string;
  /** The vlakosimdb directory under db/train/loco/diesel; a livery read from photographs names its photo instead. */
  source?: string;
  /** The reference photograph a livery without a vlakosimdb model is read from (assets/cd-750/). */
  photo?: string;
  body: "bardotka";
  number: string;
  numberSource: string;
  palette: Record<string, MaterialSpec>;
  /** The ends (face) and sides by height from the frame's top (1.6 m) to the roof; `cab` the cab sections of the sides. */
  face: readonly Band[];
  side: readonly Band[];
  cab?: readonly Band[];
  roof: string;
  /** The frame (1.1 to 1.6 m) and the buffer beam below it. */
  frame: string;
  plough: string;
  /** Diagonal hazard stripes on the plough. */
  ploughStripes?: string;
  /** The windscreen's surround (the "glasses") and the headlight housing. */
  screen: string;
  housing: string;
  /** The CD emblem on the face and the side, and its colour. */
  emblem?: string;
  /** The side emblem's centre (source x), where a livery moves it (4.15 m). */
  emblemX?: number;
  /** The running numbers' colour on the plates (white). */
  numberInk?: string;
  /** The operator's lettered wordmark (letters.ts) on the sides, after the emblem in reading order (`side.u` is not used). */
  wordmark?: Wordmark;
}

const C = (hex: string) => paint(hex);

export const CD750_LIVERIES = {
  // 750 330-3 in Plzen, 1997: the grey nose over a yellow foot, everything above the windows and the
  // frame a green that is nearly black, the plough black and white, light strips on the buffer heads
  cd750: {
    title: "CD 750",
    source: "cd_750",
    photo: "photo-16-05-97-plzen-hl-n-750-330-33326198386.jpg",
    body: "brejlovec",
    cls: "750",
    number: runningNumber("750", "330"),
    numberSource: "750 330-3, photographed in this livery (photo-16-05-97-plzen-hl-n-750-330-33326198386.jpg)",
    palette: { green: C("#2a463d"), greenDark: C("#24352f"), greenRoof: paint("#2b3834", 0.7), grey: C("#c3c4c6"), yellow: C("#f1c62a") },
    face: [[1.65, 2.0, "yellow"], [2.0, 2.7, "grey"], [2.7, 3.5, "green"]],
    cab: [[1.65, 2.0, "yellow"], [2.0, 2.7, "grey"], [2.7, 3.46, "green"], [3.46, 3.5, "greenRoof"]],
    side: [[1.65, 2.7, "grey"], [2.7, 3.34, "green"], [3.34, 3.5, "greenRoof"]],
    dome: "greenRoof",
    roof: "greenRoof",
    hood: "greenRoof",
    screen: "white",
    field: "black",
    fairing: "greenRoof",
    frame: "greenDark",
    plough: "white",
    ploughStripes: "black",
    sweep: "yellow",
    shutters: "open",
    emblem: "black",
    plate: "plate",
    plateInk: "white",
    gear: "gearDark",
    tank: "tankDark",
    bufferEdge: "white",
  },
  // 750 308-9: red with the yellow sweep, a stone-coloured roof and light grey running gear
  cd750No308: {
    title: "CD 750 308",
    source: "cd_750_308",
    body: "brejlovec",
    cls: "750",
    number: runningNumber("750", "308"),
    numberSource: "750 308-9, photographed in this livery (railpictures.net 217363, looked at only) and the vlakosimdb model's name",
    palette: { red: C("#cb2114"), stone: paint("#b8ae95", 0.65), yellow: C("#f3da33"), gearGrey: paint("#b5ad93", 0.7) },
    face: [[1.65, 2.0, "yellow"], [2.0, 3.5, "red"]],
    cab: [[1.65, 2.0, "yellow"], [2.0, 3.46, "red"], [3.46, 3.5, "stone"]],
    side: [[1.65, 3.34, "red"], [3.34, 3.5, "stone"]],
    dome: "stone",
    roof: "stone",
    hood: "stone",
    screen: "white",
    field: "black",
    fairing: "white",
    frame: "red",
    plough: "red",
    sweep: "yellow",
    redOutside: true,
    shutters: "shut",
    emblem: "black",
    noseEmblem: "white",
    emblemPanel: "yellow",
    plate: "red",
    plateInk: "white",
    gear: "gearGrey",
    tank: "gearGrey",
    bogieEdge: "white",
    badge: "red",
    rails: "red",
  },
  // 753 286-4: red with one orange-yellow band under the windows, a white frame, a red plough
  // with its yellow foot in two pieces, the plate red like the frame and no emblem yet (1994)
  cd753: {
    title: "CD 753",
    source: "cd_753",
    photo: "photo-753-286-front.jpg",
    body: "brejlovec",
    cls: "753",
    number: runningNumber("753", "286"),
    numberSource: "753 286-4, photographed in this livery (photo-753-286-front.jpg)",
    palette: { red: C("#c01f27"), redFrame: C("#ad1f27"), cream: C("#eda62b"), roofBrown: paint("#83796d", 0.7), redField: C("#8a1c24") },
    face: [[1.65, 1.98, "red"], [1.98, 2.64, "cream"], [2.64, 3.5, "red"]],
    cab: [[1.65, 1.98, "red"], [1.98, 2.64, "cream"], [2.64, 3.46, "red"], [3.46, 3.5, "roofBrown"]],
    side: [[1.65, 1.98, "red"], [1.98, 2.64, "cream"], [2.64, 3.34, "red"], [3.34, 3.5, "roofBrown"]],
    dome: "roofBrown",
    roof: "roofBrown",
    hood: "roofBrown",
    screen: "white",
    field: "redField",
    fairing: "white",
    frame: "redFrame",
    plough: "redFrame",
    ploughFoot: "hazard",
    ploughFootSplit: true,
    redOutside: true,
    shutters: "open",
    plate: "redFrame",
    bufferEdge: "white",
    plateInk: "white",
    gear: "gearDark",
    tank: "tankDark",
  },
  // 754 046-1 at Nedvedice: red, a yellow band and a yellow windscreen frame, a brown-grey cab roof
  // against the grey of the machine room's, the plough striped over a yellow foot
  cd754: {
    title: "CD 754",
    source: "cd_754",
    photo: "photo-754-046-three-quarter.jpg",
    body: "brejlovec",
    cls: "754",
    number: runningNumber("754", "046"),
    numberSource: "754 046-1, photographed in this livery (photo-754-046-three-quarter.jpg)",
    palette: { red: C("#c4232b"), redFrame: C("#b2262f"), yellow: C("#f2bb1d"), slate: paint("#5a504c", 0.7), roofGrey: paint("#8f9293", 0.65), hoodGrey: paint("#5b5a59", 0.7) },
    face: [[1.65, 2.0, "red"], [2.0, 2.64, "yellow"], [2.64, 3.5, "red"]],
    cab: [[1.65, 2.0, "red"], [2.0, 2.64, "yellow"], [2.64, 3.46, "red"], [3.46, 3.5, "slate"]],
    side: [[1.65, 2.0, "red"], [2.0, 2.7, "yellow"], [2.7, 3.34, "red"], [3.34, 3.5, "roofGrey"]],
    dome: "slate",
    roof: "roofGrey",
    hood: "hoodGrey",
    screen: "yellow",
    field: "red",
    fairing: "yellow",
    frame: "redFrame",
    plough: "white",
    ploughStripes: "black",
    ploughFoot: "hazard",
    rails: "red",
    redOutside: true,
    shutters: "open",
    emblem: "black",
    plate: "black",
    plateInk: "white",
    gear: "gearDark",
    tank: "tankDark",
  },
  // 754 013-1 at Bucovice: two blues round a cream band, the emblem on a cream panel, a blue plough
  cd754No013: {
    title: "CD 754 013",
    source: "cd_754_013",
    photo: "photo-lokomotiva-754-013-1-v-bucovicich.jpg",
    body: "brejlovec",
    cls: "754",
    number: runningNumber("754", "013"),
    numberSource: "754 013-1, photographed in this livery (photo-lokomotiva-754-013-1-v-bucovicich.jpg)",
    palette: { blue: C("#2b7dbb"), navy: C("#1d4a8f"), cream: C("#dcd6c4"), roofNavy: paint("#2c466c", 0.6) },
    face: [[1.65, 2.0, "blue"], [2.0, 2.66, "cream"], [2.66, 3.5, "blue"]],
    cab: [[1.65, 2.0, "blue"], [2.0, 2.66, "cream"], [2.66, 3.46, "blue"], [3.46, 3.5, "roofNavy"]],
    side: [[1.65, 2.0, "blue"], [2.0, 2.7, "cream"], [2.7, 3.34, "blue"], [3.34, 3.5, "roofNavy"]],
    dome: "roofNavy",
    roof: "roofNavy",
    hood: "roofNavy",
    screen: "white",
    field: "blue",
    fairing: "white",
    frame: "navy",
    plough: "blue",
    ploughFoot: "white",
    redOutside: true,
    shutters: "open",
    emblem: "black",
    emblemPanel: "cream",
    plate: "plate",
    plateInk: "white",
    gear: "gearDark",
    tank: "tankDark",
    bogieEdge: "white",
    badge: "plate",
    frameText: "CZ-\u010CD 92 54 2 754 013-1",
  },
  // CD's current blue on 754 045-3: light blue over a white band (1.65 - 1.95 m, round the noses too),
  // the navy frame, plough and roof, a white line under the machine room's gutter, the white windscreen
  // frame; the white emblem on the noses and with the "Ceske drahy" lettering on the sides; white front
  // plates with blue figures and none on the sides, whose number stands on the frame
  cd754Blue: {
    title: "CD 754 blue",
    photo: "photo-754-045-cd-blue.jpg",
    body: "brejlovec",
    cls: "754",
    number: runningNumber("754", "045"),
    numberSource: "754 045-3, photographed in this livery (photo-754-045-cd-blue.jpg)",
    palette: { skyBlue: C("#2f97e0"), navy: C("#1f3a7a"), cdWhite: C("#eef0f2"), roofNavy: paint("#2c4274", 0.6), domeNavy: paint("#4a4d5c", 0.7) },
    face: [[1.65, 1.95, "cdWhite"], [1.95, 3.5, "skyBlue"]],
    cab: [[1.65, 1.95, "cdWhite"], [1.95, 3.46, "skyBlue"], [3.46, 3.5, "domeNavy"]],
    side: [[1.65, 1.95, "cdWhite"], [1.95, 3.34, "skyBlue"], [3.34, 3.5, "roofNavy"]],
    dome: "domeNavy",
    roof: "roofNavy",
    hood: "roofNavy",
    screen: "cdWhite",
    field: "black",
    fairing: "domeNavy",
    frame: "navy",
    plough: "navy",
    ploughFoot: "cdWhite",
    shutters: "open",
    emblem: "cdWhite",
    plate: "cdWhite",
    plateInk: "navy",
    sidePlate: false,
    gear: "gearDark",
    tank: "tankDark",
    bogieEdge: "white",
    badge: "plate",
    gutter: "cdWhite",
    frameText: "CZ-\u010CD 92 54 2 754 045-3",
    rails: "skyBlue",
    wordmark: { text: "\u010Cesk\u00E9 dr\u00E1hy", mat: "cdWhite", h: 0.17, v: 2.14 },
  },
} as const satisfies Record<string, BrejlovecLivery>;

/** The `livery` value of the CD Cargo 753.7, the rebuild drawn by cdCargo7537.ts. */
export const CD_CARGO_7537 = "cdCargo7537";

export const CD750_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "cd750",
  values: [
    ...Object.entries(CD750_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
    // the CZ LOKO rebuild for CD Cargo: the same body with its own roof, sides and paint (cdCargo7537.ts)
    { value: CD_CARGO_7537, title: "CD Cargo 753.7" },
  ],
}];


/** The default livery's running number. */
export const CD750_NUMBER = CD750_LIVERIES.cd750.number;

// ---------------------------------------------------------------------------
// The Bardotka (XML alongz / alongx / alongy, source metres from the left end)

/** The T 478.1 "Bardotka": the V nose leaning out under the windscreen, the roof's brow overhanging it. */
const BARDOTKA: T478Geometry = {
  centre: 8.25,
  // XML alongz "front", "cab" and "light": the nose from 0.7 at 1.6 m out to 0.2 at 2.7 m, the
  // sill back to 0.6, the windscreen raked back to 0.8 at 3.7 m, the brow overhanging to 0.6
  endX: (y) => lerpTable([[1.6, 0.7], [2.7, 0.2], [2.9, 0.6], [3.7, 0.8], [3.72, 0.6], [3.9, 0.6], [4.1, 0.9], [4.2, 1.3], [4.3, 2.6]], y),
  plan: (y) => {
    const tip = BARDOTKA.endX(y);
    // the nose's V plan (XML alongy "front") below the windscreen, the cab's above
    const v = (z: number) => (y < 2.9 - 1e-9 ? lerpTable([[0, 0.2], [1.1, 0.3], [1.5, 0.8]], z) : lerpTable([[0, 0.6], [1.4, 0.7], [1.5, 0.8]], z));
    return [0, 1.1, 1.4, 1.5].map((z): [number, number] => [z, Math.max(tip, v(z))]);
  },
  half: (y) => lerpTable([[1.6, 1.5], [3.7, 1.5], [3.9, 1.4], [4.1, 1.0], [4.3, 0.2]], y),
  heights: [1.6, 2.7, 2.9, 3.7, 3.72, 3.9, 4.1, 4.2, 4.3],
  frameEnd: 0.6,
  frameChamfer: [0.3, 0.3],
  cabX: 2.45,
  overBuffers: 8.25,
};

function planBodyOf(g: T478Geometry, l: Cd750Livery): PlanBody {
  return {
    tip: (y) => g.centre - g.endX(y),
    half: g.half,
    end: (y) => {
      const pts = g.plan(y);
      const x0 = pts[0]![1];
      return pts.map(([z, x]): [number, number] => [x - x0, z === 1.5 ? g.half(y) : Math.min(z, g.half(y) - 0.01)]);
    },
    heights: g.heights,
    face: l.face,
    side: l.side,
    ...(l.cab ? { cab: l.cab, cabX: g.centre - g.cabX } : {}),
    top: l.roof,
  };
}

// ---------------------------------------------------------------------------

/** The CD 750 / 753 / 754 in one of its liveries; the default is a CD 750 in green and grey. */
export function cd750(params?: ParamValues): MeshBuilder {
  const { livery: key } = resolveParams(CD750_PARAMS, params);
  if (key === CD_CARGO_7537) return cdCargo7537();
  return buildBrejlovec(CD750_LIVERIES[key as keyof typeof CD750_LIVERIES]);
}

/** The CD 750 / 753 / 754 for distant views (docs/models/lod.md). */
export function cd750Lod(params?: ParamValues, budget = 100): MeshBuilder {
  const { livery: key } = resolveParams(CD750_PARAMS, params);
  if (key === CD_CARGO_7537) return cdCargo7537Lod(params, budget);
  const l: BrejlovecLivery = CD750_LIVERIES[key as keyof typeof CD750_LIVERIES];
  return brejlovecLod({
    palette: l.palette, face: l.face, side: l.side, dome: l.dome, hood: l.hood, screen: l.screen, frame: l.frame, plough: l.plough, tank: l.tank, exhaust: true,
    ...(l.sweep ? { sweep: l.sweep } : {}),
  }, budget);
}

/**
 * A Bardotka for distant views (lodLocos.ts): the plan body with the windscreen's
 * painted surround as an end band, the headlight housings, the frame, ploughs,
 * fuel tank and bogies.
 */
export function t478Lod(l: Cd750Livery, budget = 100): MeshBuilder {
  const g = BARDOTKA;
  const X = (sx: number) => sx - g.centre;
  const pb = planBodyOf(g, l);
  const [s0, s1] = [2.82, 3.69];
  const cabWindows = [[1.05, 1.75, 2.9, 3.55], [1.88, 2.32, 3.0, 3.45]];
  const shell = planBodyLod(pb, {
    end: overlay(pb.face, s0, s1, l.screen),
    endWindows: lodScreen(0.1, 1.4, 2.9, 3.6),
    sideWindows: sideWindows(cabWindows.map(([a, b, y0, y1]) => ({ u: [X(a!), X(b!)] as const, y: [y0!, y1!] as const })), 0.2, true),
  });
  const beam = g.centre - g.frameEnd;
  const [ta, tb] = [6.9, 10.5];
  // the headlight housing on the brow
  const housing = (e: number) => {
    const tip = 8.25 - 0.6;
    const [x0, x1] = [tip - 0.9, tip + 0.06];
    return { name: "headlight housing", mat: bandAt(l.face, 3.9)[2], x: e > 0 ? [x0, x1] as const : [-x1, -x0] as const, y: [3.75, 4.3] as const, w: [0.4, 0.25] as const, optional: 20 };
  };
  return locoLod({
    palette: { ...DIESEL_PALETTE, ...l.palette, grey: C("#9da2a4"), cream: C("#efe7bf"), ...l.palette },
    shells: [shell],
    boxes: [
      { name: "frame", mat: l.frame, x: [-beam, beam], y: [1.1, 1.6], w: 1.5 },
      ...[-1, 1].map((e) => ({ name: "plough", mat: l.plough, x: e > 0 ? [beam - 0.6, beam] as const : [-beam, -beam + 0.6] as const, y: [0.15, 1.1] as const, w: 1.4, top: false as const, optional: 30 })),
      { name: "fuel tank", mat: "tank", x: [X(ta), X(tb)], y: [0.2, 1.1], w: 1.25, top: false, optional: 35 },
      housing(1), housing(-1),
    ],
    gear: [-1, 1].map((e) => ({ xc: e * 4.5, half: 1.2 + 0.5 + 0.2, top: 1.1 })),
  }, budget);
}

/** A Bardotka in livery `l` (the CD 749's design, cd749.ts). */
export function buildT478(l: Cd750Livery): MeshBuilder {
  const g = BARDOTKA;
  const m = new MeshBuilder({ ...DIESEL_PALETTE, ...l.palette, grey: C("#9da2a4"), cream: C("#efe7bf"), ...l.palette });
  const X = (sx: number) => sx - g.centre;
  const pb = planBodyOf(g, l);
  const wall: Wall = { half: g.half, breaks: [3.6, 3.7] };
  m.scope("body", () => {
    m.scope("shell", () => planBody(m, pb));
    m.scope("frame", () => frame(m, g, l));
    m.scope("roof", () => roof(m, g, l));
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front cab" : "rear cab", () => {
      m.scope("face", () => bardotkaFace(m, pb, e, l));
      m.scope("lower end", () => lowerEnd(m, g, e, l));
    });
  m.scope("sides", () => sides(m, g, wall, l, X));
  const spec: BogieSpec = {
    axles: [-1.2, 1.2], wheelR: 0.5, frameHalf: 1.8, frameTop: 0.98, frameBottom: 0.62, frameZ: [0.92, 1.06],
    primary: "coil", secondary: [-0.35, 0.35], secondaryZ: 1.18, bolster: 1.1,
  };
  m.scope("bogies", () => {
    m.scope("rear bogie", () => bogie(m, -4.5, spec));
    m.scope("front bogie", () => bogie(m, 4.5, spec));
  });
  m.scope("underframe", () => underframe(m, l, X));
  return m;
}

function frame(m: MeshBuilder, g: T478Geometry, l: Cd750Livery): void {
  const t = g.centre - g.frameEnd;
  const [cx, cz] = g.frameChamfer;
  const r: Ring = [[t, -(1.5 - cz)], [t - cx, -1.5], [-(t - cx), -1.5], [-t, -(1.5 - cz)], [-t, 1.5 - cz], [-(t - cx), 1.5], [t - cx, 1.5], [t, 1.5 - cz]];
  m.prism(l.frame, r, 1.1, 1.6, false);
  m.cap("underframe", r, 1.1, false);
  // the frame's top ledge where the body stands back from it
  m.cap(l.frame, r, 1.6, true);
}

function roof(m: MeshBuilder, g: T478Geometry, l: Cd750Livery): void {
  const X = (sx: number) => sx - g.centre;
  // the raised radiator roof (XML "tank" clip, source x 6.9 .. 11.1) and the exhaust (5.4 .. 5.6, to 4.6 m)
  const q: Ring = [[-0.5, 4.25], [0.5, 4.25], [0.4, 4.4], [-0.4, 4.4]];
  m.scope("hatch", () => m.sweep(l.roof, "x", q, X(6.9), q, X(11.1)));
  m.scope("fans", () => {
    for (const x of [12.2, 13.3]) for (const z of [-0.45, 0.45]) roofFan(m, X(x), z, 4.27, 0.38);
  });
  exhaust(m, X(5.5), 0, 4.25, 4.6, 0.22, 0.4);
  horn(m, 1, X(14.4), 0.3, 4.38);
  horn(m, -1, X(2.1), -0.3, 4.38);
}

// ---------------------------------------------------------------------------
// The faces (native x_both rows: y = 5 - row / 10; columns: u = column / 10)

function screen(m: MeshBuilder, pb: PlanBody, e: number, l: Cd750Livery, y0: number, y1: number, frameY: [number, number]): void {
  m.scope("windscreen", () => {
    m.scope("surround", () => endPanel(m, pb, l.screen, e, roundRect(-1.5, 1.5, frameY[0], frameY[1], 0.08), -0.02, 0.02));
    for (const [name, a, b] of [["left pane", -1.4, -0.1], ["right pane", 0.1, 1.4]] as const)
      m.scope(name, () => {
        m.scope("rubber", () => endPanel(m, pb, "rubber", e, roundRect(a, b, y0, y1, 0.06), -0.01, 0.028));
        m.scope("glass", () => endPanel(m, pb, "glass", e, roundRect(a + 0.03, b - 0.03, y0 + 0.03, y1 - 0.03, 0.05), -0.005, 0.034));
      });
  });
}

function bardotkaFace(m: MeshBuilder, pb: PlanBody, e: number, l: Cd750Livery): void {
  // rows 13..21: the surround 2.8 .. 3.7 m; glass rows 14..20, 2.9 .. 3.6 m
  screen(m, pb, e, l, 2.9, 3.6, [2.82, 3.69]);
  m.scope("headlight", () => {
    // the housing on the brow (XML "light": +-0.4, 3.7 .. 4.2 m, to the face at source 0.6)
    const tip = 8.25 - 0.6;
    const sec: Ring = [[-0.4, 3.75], [0.4, 3.75], [0.4, 4.15], [0.25, 4.3], [-0.25, 4.3], [-0.4, 4.15]];
    m.scope("housing", () => m.sweep(bandAt(l.face, 3.9)[2], "x", sec, e * (tip - 0.9), sec, e * (tip + 0.06)));
    const lens = ngon(14, 0.2, 0, 0, 4.02);
    m.scope("lens", () => m.sweep("lampHead", "x", lens, e * (tip + 0.06), lens, e * (tip + 0.08)));
    const rim = ngon(14, 0.3, 0, 0, 4.02);
    m.scope("rim", () => m.sweep(l.housing, "x", rim, e * (tip + 0.05), rim, e * (tip + 0.07)));
  });
  faceCommon(m, pb, e, l, 2.1);
}

/** The CD emblem h tall, its lower edge at v0, centred on u = 0. */
function centredEmblem(v0: number, h: number, flipU: boolean): Array<[number, number]> {
  const tris = emblem(0, v0, h, flipU);
  const us = tris.map(([u]) => u);
  const mid = (Math.min(...us) + Math.max(...us)) / 2;
  return tris.map(([u, v]) => [u - mid, v]);
}

/** The emblem, lamps and number plate common to both faces. */
function faceCommon(m: MeshBuilder, pb: PlanBody, e: number, l: Cd750Livery, emblemY: number): void {
  if (l.emblem)
    m.scope("emblem", () => {
      // x_both columns 12..17, rows 25..28: 0.6 by 0.4 m, centred
      const tris = centredEmblem(emblemY, 0.4, false);
      const pts = tris.map(([u, v]): Vec3 => {
        const z = -e * u;
        const s = endSurface(pb, z, v);
        return [e * (s.x + 0.006 * s.n[0]), v + 0.006 * s.n[1], z + 0.006 * s.n[2]];
      });
      m.facets(l.emblem!, pts, [e, 0, 0]);
    });
  // the lower face, frame 1.1 .. 1.6 m: white lamps at u 0.6 .. 0.8, red ones at 0.3 .. 0.5 (rows 35..36)
  m.scope("lamps", () => {
    for (const [u, mat, r] of [[0.7, "lampHead", 0.1], [2.3, "lampHead", 0.1], [0.4, "lampRed", 0.075], [2.6, "lampRed", 0.075]] as const)
      m.scope(mat === "lampRed" ? "tail lamp" : "head lamp", () => frameLamp(m, e, beamOf(), u, 1.4, r, mat));
  });
  m.scope("number plate", () => {
    const xb = beamOf() + 0.02;
    block(m, "plate", ...along(e, xb - 0.03, xb + 0.01), 1.3, 1.5, -0.4, 0.4);
    const pts = numberTris(l.number, 1.33, 0.13, 0.055, 0.016).map(([u, v]): Vec3 => [e * (xb + 0.012), v, -e * u]);
    m.facets(l.numberInk ?? "white", pts, [e, 0, 0]);
  });
}

/** Lettering centred on u = 0 (u to the viewer's right), baseline y. */
function numberTris(text: string, y: number, h: number, w: number, gap: number): Array<[number, number]> {
  const n = text.length * w + (text.length - 1) * gap;
  return lettering(text, -n / 2, y, h, w, gap, false);
}

const along = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** A round lamp set into the buffer beam's face at x = beam, at u (front BMP column / 10), height y. */
function frameLamp(m: MeshBuilder, e: number, beam: number, u: number, y: number, r: number, lens: string): void {
  const z = -e * (u - 1.5);
  const rim = ngon(10, r + 0.03, 0, z, y), glass = ngon(10, r, 0, z, y);
  m.scope("rim", () => extrude(m, "black", "x", rim, along(e, beam - 0.01, beam + 0.04)));
  m.scope("lens", () => extrude(m, lens, "x", glass, along(e, beam + 0.04, beam + 0.06)));
}
const beamOf = (): number => BARDOTKA.centre - BARDOTKA.frameEnd;

function lowerEnd(m: MeshBuilder, g: T478Geometry, e: number, l: Cd750Livery): void {
  const beam = g.centre - g.frameEnd; // the buffer beam's face
  // the buffer beam's lower part, 0.8 .. 1.1 m (XML base clip), and the plough under it (0.1 .. 0.8 m)
  m.scope("buffer beam", () => block(m, l.frame, ...along(e, beam - 0.9, beam), 0.8, 1.1, -1.45, 1.45));
  buffers(m, e, beam, g.overBuffers, 1.03, "round");
  coupling(m, e, beam, 1.03);
  plough(m, e, l.plough, beam - 0.05, 0.6, 0.15, 0.8, 1.3, 1.45);
  if (l.ploughStripes)
    m.scope("plough stripes", () => {
      const qs: Vec3[] = [];
      const x = e * (beam - 0.05 + 0.006);
      for (let i = -4; i <= 4; i++) {
        const z = i * 0.3;
        const quad: Vec3[] = [[x, 0.2, z - 0.06], [x, 0.2, z + 0.06], [x, 0.75, z + 0.06 + 0.12 * Math.sign(z || 1)], [x, 0.75, z - 0.06 + 0.12 * Math.sign(z || 1)]];
        // the plough leans back 0.15 m toward its foot
        const lean = (p: Vec3): Vec3 => [p[0] - e * 0.15 * ((0.8 - p[1]) / 0.65), p[1], p[2]];
        const [a, b, cc, d] = quad.map(lean) as [Vec3, Vec3, Vec3, Vec3];
        qs.push(a, b, cc, a, cc, d);
      }
      m.facets(l.ploughStripes!, qs, [e, 0.2, 0]);
    });
}

// ---------------------------------------------------------------------------
// The sides (native z_both: column c is source x = c / 10, row r is y = 5 - r / 10)

function sides(m: MeshBuilder, g: T478Geometry, w: Wall, l: Cd750Livery, X: (sx: number) => number): void {
  for (const s of [1, -1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      // cab windows: columns 11..16 and the door's 19..22, rows 15..20
      const cabWindows: Array<[number, number, number, number]> = [[1.05, 1.75, 2.9, 3.55], [1.88, 2.32, 3.0, 3.45]];
      for (const [end, mirror] of [["left cab", false], ["right cab", true]] as const)
        m.scope(end, () => {
          const sx = (x: number) => X(mirror ? 2 * g.centre - x : x);
          const span = (a: number, b: number): [number, number] => [Math.min(sx(a), sx(b)), Math.max(sx(a), sx(b))];
          cabWindows.forEach(([a, b, y0, y1], i) =>
            m.scope(`window ${i + 1}`, () => sideWindow(m, w, s, ...span(a, b), y0, y1, "rubber", 0.04)),
          );
          // the door: 1.8 .. 2.4 (the native door lines)
          const [d0, d1] = span(1.8, 2.4);
          m.scope("door", () => sideDecal(m, w, "rubber", s, [rect(d0, 1.7, d1, 1.72), rect(d0, 3.55, d1, 3.57), rect(d0, 1.72, d0 + 0.02, 3.55), rect(d1 - 0.02, 1.72, d1, 3.55)], 0.004));
          m.scope("handrails", () => {
            for (const x of [d0 - 0.08, d1 + 0.08]) sideHandrail(m, w, s, x, 1.75, 3.2);
          });
          m.scope("steps", () => {
            for (const y of [0.55, 0.85]) block(m, "steel", d0 + 0.02, d1 - 0.02, y, y + 0.04, ...side(s, 1.28, 1.48));
            for (const x of [d0 + 0.02, d1 - 0.05]) block(m, "steel", x, x + 0.03, 0.55, 1.1, ...side(s, 1.44, 1.48));
          });
        });
      // the machine room's small windows: columns 47, 63, 80, 96 (rows 19..22)
      m.scope("windows", () => {
        const xs = [4.7, 6.3, 8.0, 9.6];
        xs.forEach((x, i) => m.scope(`window ${i + 1}`, () => sideWindow(m, w, s, X(x), X(x + 0.55), 2.7, 3.1, "rubber", 0.03)));
      });
      // the radiator shutters: columns 113..136, rows 19..31
      m.scope("radiator", () => {
        const [a, b, y0, y1] = [11.3, 13.6, 1.8, 3.1];
        const mid = (a + b) / 2;
        m.scope("left panel", () => sideGrille(m, w, s, X(a), X(mid), y0, y1, "grille", 11));
        m.scope("right panel", () => sideGrille(m, w, s, X(mid), X(b), y0, y1, "grille", 11));
      });
      // the louvres along the cant (rows 9..12, columns 57..109)
      m.scope("cant louvres", () => {
        const runs: Array<[number, number]> = [[5.7, 10.9]];
        const [y0, y1] = [3.72, 3.85];
        for (const [a, b] of runs) {
          const qs: Ring[] = [];
          for (let x = a; x < b - 0.05; x += 0.25) qs.push(rect(X(x), y0, X(Math.min(b, x + 0.18)), y1));
          sideDecal(m, cantWall(g), "louvre", s, qs, 0.006);
        }
      });
      if (l.emblem)
        m.scope("emblem", () => {
          // z_both: columns 39..44, rows 26..29 (2.0 .. 2.4 m); read from outside on both sides
          const xc = X(l.emblemX ?? 4.15);
          const tris = centredEmblem(2.04, 0.36, s < 0);
          m.facets(l.emblem!, tris.map(([u, y]): Vec3 => [xc + u, y, s * (g.half(y) + 0.004)]), [0, 0, s]);
        });
      const wm = l.wordmark;
      if (wm?.side)
        m.scope("wordmark", () => {
          // after the side emblem to the reader's right (+x on the right side, -x on the left), a 0.1 m gap
          const { h, v } = wm.side!;
          const us = centredEmblem(2.04, 0.36, false).map(([u]) => u);
          const start = X(l.emblemX ?? 4.15) + (s > 0 ? 1 : -1) * (Math.max(...us) + 0.1);
          for (const r of wordmarkAt(wm.runs, start, v, h, s < 0, wm.style))
            m.facets(r.mat, r.tris.map(([x, y]): Vec3 => [x, y, s * (g.half(y) + 0.004)]), [0, 0, s]);
        });
      // z_both: the plate at columns 80..87, rows 27..29 (2.0 .. 2.3 m)
      m.scope("number plate", () => sidePlate(m, w, s, l.number, X(8.4), 2.07, "plate", l.numberInk ?? "white"));
    });
}

/** The roof's cant: the side wall rolled in above 3.6 m (for decals laid on it). */
const cantWall = (g: T478Geometry): Wall => ({ half: g.half, breaks: [3.7, 3.9] });

function underframe(m: MeshBuilder, l: Cd750Livery, X: (sx: number) => number): void {
  // the fuel tank between the bogies (XML "tank" 7.2 .. 10.5)
  const [a, b] = [6.3 + 0.6, 10.5];
  m.scope("fuel tank", () => {
    const sec: Ring = [[-1.25, 0.4], [-1.1, 0.2], [1.1, 0.2], [1.25, 0.4], [1.25, 1.1], [-1.25, 1.1]];
    m.sweep("tank", "x", sec, X(a), sec, X(b));
    // filler and gauge on each side
    for (const s of [-1, 1]) block(m, "steel", X((a + b) / 2) - 0.15, X((a + b) / 2) + 0.15, 0.7, 0.9, ...side(s, 1.25, 1.29));
  });
  m.scope("air reservoirs", () => {
    for (const s of [-1, 1]) tankX(m, "spring", X(b + 0.05), X(b + 0.6), s * 0.75, 0.75, 0.22);
  });
  m.scope("battery boxes", () => {
    for (const s of [-1, 1]) block(m, l.frame, X(a - 0.55), X(a - 0.05), 0.55, 1.08, ...side(s, 0.6, 1.3));
  });
}
