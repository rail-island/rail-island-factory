// The Regio 2N (Bombardier, later Alstom "Omneo", SNCF Z 55500 / Z 56300 / Z 57000 ...): the world's
// first articulated double-deck EMU, double-deck cars alternating with short single-deck "access" cars,
// every car joint on a Jacobs bogie. On the series kit's cars (shinkansen.ts): the cab of
// frRegio2nNose.ts, the paint, roof, underfloor and layouts of frRegio2nCar.ts, the bogies of the
// Regiolis (frRegiolisCar.ts), measured on the photographs in assets/sncf-regio2n/SOURCES.md. Four
// kinds of car (Bombardier's data sheet):
//
// - the double-deck end car (19.215 m over its couplers; `endCar`): the cab over the motor bogie, the cab
//   door, a small window and the access door of the single-level vestibule, then the double deck in the
//   well;
// - the double-deck intermediate car (15.445 m; `middleCar`): no doors, six windows on each deck, the
//   window over the bogie at one end, the stairs' blank wall at the other;
// - the single-deck intermediate car (10.02 m; `singleDeckCar`): the low floor at the platform (600 mm),
//   two double doors a side with a window outside each, the equipment and the pantograph on the low roof;
// - the single-deck end car (14.3 m; `singleDeckEnd`): the same cab, then the single-level saloon (the
//   deep window, the frosted toilet, one door, a window), a pantograph among its roof equipment.
//
// A train alternates them (`regio2nTrain`): with an even number of cars the double-deck end car leads
// and the single-deck one closes it (the 6-car "courte" 82.7 m, the 8-car "longue" 109.9 m); an odd
// number has a single-deck end car at both ends (the 7-car "moyenne" 95.0 m).
//
// Two schemes: `ter`, Hauts-de-France's (003XL at Longueau): the dark blue mask from the smile under the
// bonnet over the fins to the cab door's head and on along the roof's edge, the green block round the
// first door; `transilien`, Ile-de-France Mobilites' (008R at Montereau, 050R): white cab with light blue
// fins, two anthracites under a light blue line. See docs/models/france-trains.md.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import {
  buildSeries, buildSeriesLod, drawSeriesCar, SERIES_GAP, seriesCarLod, seriesCarPalette, mergePalettes,
  type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries,
} from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { SliceBody } from "./sliceBody.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { articulate } from "./tramKit.ts";
import { EMU_CATALOG, enumParam } from "./emuParts.ts";
import { fitUnit } from "./lodUnits.ts";
import type { LodSections } from "./lodKit.ts";
import { between } from "./frRegiolisNose.ts";
import { jacobsBogie, jointAxle, motorBogie, WHEEL_R, WHEELBASE } from "./frRegiolisCar.ts";
import { ARC, BODY, drawRegio2nNose, FOLD, JOIN, REACH, sncfPlate, type NosePaint } from "./frRegio2nNose.ts";
import { carFittings, DOOR, LAYOUTS, LENGTHS, LOWER, OVER, PANTOGRAPH, pictogram, regionName, SINGLE, spanOf, TALL, VESTIBULE, WELL, type Kind, type Scheme } from "./frRegio2nCar.ts";

/** The car lengths over the couplers (Bombardier: the double-deck end car, the 15.445 m double-deck intermediate, the single-deck intermediate and end car). */
export const REGIO2N_LENGTHS = LENGTHS;
/** The leading motor bogie behind the nose's tip: its axles stand 2.55 and 5.05 m behind it. */
const LEADING = 3.8;

// ---------------------------------------------------------------------------
// The cab's paint

/** TER: the mask's edge from the lamp's tip up to the cab door's head; silver under it. */
const MASK: Pt[] = [[0.2, 2.1], [0.97, 2.28], [1.25, 2.38], [1.47, 2.52], [1.67, 2.67], [1.88, 2.83], [2.08, 2.98], [2.305, 3.15]];
const TER_NOSE: NosePaint = {
  number: "003XL",
  fields: [{ mat: "blue", polys: between(MASK, MASK.map((p): Pt => [p[0], 5])) }],
  marks: (lay) => {
    sncfPlate(lay.bonnet, -0.02, 1.77, 0.5, 0.235);
    sncfPlate((mat, polys, proud) => lay.flank(mat, polys, 1.7, proud), 0, 1.93, 0.56, 0.31);
  },
};
/** IDFM: the anthracite's edge rising from the skirt over the cab door to the round corner behind it; the fins light blue over their fold. */
const RISE: Pt[] = [[0.8, 0.9], [0.95, 1.02], [1.24, 1.13], [1.58, 1.28], [1.9, 1.47], [2.2, 1.7], [2.48, 1.93], [2.78, 2.15], [3.1, 2.33], [3.41, 2.44]];
const IDFM_NOSE: NosePaint = {
  number: "008R",
  fields: [
    { mat: "blue", polys: between(FOLD, FOLD.map((p): Pt => [p[0], 5])) },
    { mat: "blue", polys: [[[0.2, 2.1], [0.55, 2.2], [0.55, 5], [0.2, 5]]] },
    { mat: "anthraciteLow", polys: between(RISE.map((p): Pt => [p[0], 0.8]), RISE.map((p): Pt => [p[0], Math.min(1.46, p[1])])) },
    { mat: "anthracite", polys: between(RISE.map((p): Pt => [p[0], 0.8]), RISE) },
  ],
  marks: (lay) => {
    regionName(lay.bonnet, -0.35, 1.89, 0.09, 0.5);
    pictogram(lay.bonnet, -0.02, 1.825, 0.17);
    sncfPlate(lay.bonnet, 0.27, 1.79, 0.42, 0.215);
    sncfPlate((mat, polys, proud) => lay.flank(mat, polys, 1.72, proud), 0, 2.37, 0.66, 0.36);
  },
};

/** The kit's cab face left open: it draws the cab as its fitting. The distant model keeps a face of its own. */
const faceOf = (scheme: Scheme): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: 6.0, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [3.25, JOIN]], corner: [[BODY.B, 0.5], [3.25, 0.5]], rows: [BODY.B, 3.25],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.85, y: [2.4, 3.7] },
  fittings: (m, n) => drawRegio2nNose(m, (d) => n.s.e * (n.s.xTip - d), scheme === "ter" ? TER_NOSE : IDFM_NOSE),
  lodBands: [[0, 0.95, "skirtG"], [0.95, 1.6, scheme === "ter" ? "body" : "white"], [1.6, 2.4, "bonnet"], [2.4, 3.75, "blue"], [3.75, 9, "dome"]],
  lod: { profile: [[BODY.B, 0.05], [1.6, 0.05], [3.75, 1.6], [4.28, 2.6]], corner: [[BODY.B, 0.75], [1.6, 0.85], [2.4, 0.9], [4.28, 0.9]], cornerDepth: [[BODY.B, 1.2], [2.4, 1.2], [4.28, 0.5]], rows: [BODY.B, 0.95, 1.6, 2.4, 3.75, 4.28] },
});

// ---------------------------------------------------------------------------
// Liveries

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
/** What both schemes share: glass, lamps, the dark parts, the roof's and the running gear's greys. */
const SHARED: Record<string, MaterialSpec> = {
  glass: pane("#1f252a"), cabGlass: pane("#1b2025"), domeGlass: pane("#4a565f"), lampGlass: pane("#c9d5dc"),
  maskBlack: c("#17191c", 0.3), blind: c("#6d8089", 0.5), bonnet: c("#3f4246", 0.4), dome: c("#4a4d51", 0.4), trim: c("#3a3d41", 0.45), cheek: c("#66686b", 0.45), wiper: c("#0d0e10", 0.6), rubber: c("#1c1d1f", 0.85),
  lampSeal: c("#14161a", 0.35), lampRing: c("#3c4248", 0.35), lampBowl: c("#eef1f2", 0.25), lampDull: c("#8f8a84", 0.35),
  lampHead: { color: "#fbf3d6", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#c98f86", roughness: 0.25, lamp: { role: "tail" } },
  seamDark: c("#303337", 0.7), recessDark: c("#131416", 0.9), recessLow: c("#4a4d51", 0.6), pocket: c("#5b6065", 0.6), white: c("#f0f2f3", 0.45), print: c("#2a2d31", 0.6), lettering: c("#e4e5e4", 0.5),
  sncfRed: c("#cf1a34", 0.45), sncfPlum: c("#8d1d63", 0.45), lime: c("#7ec636", 0.45), handrail: c("#b9bdbf", 0.35),
  couplerSteel: c("#70736f", 0.55), couplerDark: c("#1e2022", 0.75), couplerPale: c("#b9bdbe", 0.4), plateYellow: c("#e6b01e", 0.5), plateBlue: c("#2a5fb4", 0.5), hose: c("#17181a", 0.8),
  cabInside: c("#2b2f33", 0.85), cabSeat: c("#24272b", 0.9), frosted: c("#53585c", 0.4), header: c("#d5d8d9", 0.5), headerRail: c("#5d6266", 0.5),
  roofE: c("#8d9194", 0.6), roofBox: c("#7b7f82", 0.6), roofDark: c("#34373a", 0.7), gapDark: c("#1f2123", 0.85), roofPipe: c("#9a9ea0", 0.5), insulator: c("#6b3a30", 0.5), pantograph: c("#4a4e52", 0.5), jointDark: c("#24262a", 0.8),
  under: c("#232528", 0.85), caseDark: c("#33373a", 0.75), caseGrey: c("#4d5255", 0.7), damper: c("#8b8f8f", 0.5), skirtSeam: c("#3c3f42", 0.7),
  bogieFrame: c("#494a4d", 0.75), bogieLight: c("#636568", 0.7), rubberSpring: c("#1a1b1d", 0.9), spring: c("#7c7d7e", 0.6), tread: c("#5a5552", 0.6), wheelPlate: c("#4f4e4c", 0.65), wheel: c("#43423f", 0.65),
};
const TER_PALETTE: Record<string, MaterialSpec> = {
  ...SHARED, screenGlass: pane("#425862"),
  flank: c("#bfc3c8", 0.35), body: c("#bfc3c8", 0.35), jamb: c("#8f959b", 0.4), cabDoor: c("#c6cace", 0.4), sill: c("#8b8f93", 0.5), lintel: c("#2b3fb0", 0.35),
  blue: c("#2b3fb0", 0.35), smile: c("#2638a6", 0.35), rim: c("#2638a6", 0.35), green: c("#7bc436", 0.4), winBand: c("#53565a", 0.4), doorLeaf: c("#2b3fb0", 0.35),
  skirtG: c("#83878b", 0.55), skirtLip: c("#a3a7aa", 0.5), recessG: c("#6e7276", 0.6), frameLight: c("#c5c9cb", 0.4), frameUpper: c("#c5c9cb", 0.4), roofG: c("#a9adb0", 0.55),
};
const IDFM_PALETTE: Record<string, MaterialSpec> = {
  ...SHARED, screenGlass: pane("#26343b"),
  flank: c("#e9ebec", 0.35), body: c("#54575b", 0.4), jamb: c("#c3c6c8", 0.4), cabDoor: c("#e6e8e9", 0.4), sill: c("#6a6d70", 0.5), lintel: c("#e9ebec", 0.35),
  blue: c("#2aa5e6", 0.35), smile: c("#e4e6e7", 0.35), rim: c("#dfe1e3", 0.35), anthracite: c("#5b5e62", 0.4), anthraciteLow: c("#44474b", 0.4), doorLeaf: c("#e9ebec", 0.4),
  skirtG: c("#66696c", 0.55), skirtLip: c("#83868a", 0.5), recessG: c("#5b5f64", 0.6), frameLight: c("#8d9194", 0.4), frameUpper: c("#dde0e2", 0.4), roofG: c("#5c5f62", 0.55),
};

function livery(kind: Kind, idfm: boolean): ShinkansenLivery {
  const deck = kind === "dEnd" || kind === "dMid";
  if (!idfm) return {
    title: "TER", number: "Z 55505", palette: TER_PALETTE, roof: "roofG", skirt: "skirtG",
    bands: deck ? [[0, 0.82, "skirtG"], [0.82, 9, "body"]] : [[0, 0.82, "skirtG"], [0.82, SINGLE.S, "body"], [SINGLE.S, 9, "roofG"]], doors: [[0, 9, "doorLeaf"]],
    // far off: the green block round the first door (or at a middle car's ends) on the blue deck over the window band
    lodSides: deck ? [[0, 1.83, "winBand"], [1.83, 9, "blue"]] : [[0, 0.82, "skirtG"], [0.82, 3.13, "body"], [3.13, 9, "blue"]],
    ...(kind === "dEnd" ? { lodSideFields: { end: [{ d: [0, 5.6] as Pt, bands: [[0, 3.0, "green"], [3.0, 9, "blue"]] as Array<[number, number, string]> }] } } : {}),
    ...(kind === "dMid" ? { lodSideFields: { middle: [{ d: [0, 2.2] as Pt, bands: [[0, 9, "green"]] as Array<[number, number, string]> }, { d: [12.7, 14.945] as Pt, bands: [[0, 9, "green"]] as Array<[number, number, string]> }] } } : {}),
  };
  return {
    title: "Transilien", number: "Z 57015", palette: IDFM_PALETTE, roof: "roofG", skirt: "skirtG",
    bands: [[0, 0.82, "skirtG"], [0.82, 1.46, "anthraciteLow"], [1.46, 2.86, "anthracite"], [2.86, 2.96, "blue"], [2.96, deck ? 9 : SINGLE.S, "white"], ...(deck ? [] : [[SINGLE.S, 9, "roofG"] as [number, number, string]])],
    doors: [[0, 9, "doorLeaf"]], leafEdgeStripe: { w: 0.2, mat: "blue" },
    lodSides: [[0, 0.82, "skirtG"], [0.82, 2.86, "anthracite"], [2.86, 9, "white"]],
  };
}

// ---------------------------------------------------------------------------
// The series: one a kind of car, layout and roof

const spans = (list: readonly Pt[], from: number): Array<[number, number]> => list.map((w): [number, number] => [w[0] - from, w[1] - from]);
/** A car's layout on its body: each doorway two leaves sliding apart. */
const layoutOf = (kind: Kind, scheme: Scheme): SeriesLayout => {
  const l = LAYOUTS[scheme][kind], from = spanOf(kind)[0];
  return {
    doors: l.doors.flatMap((d): Array<[number, number, number]> => { const a = d[0] - from, b = d[1] - from, mid = (a + b) / 2; return [[a, mid, -1], [mid, b, 1]]; }),
    windows: [], rows: kind === "dEnd" || kind === "dMid" ? [spans(l.lower, from), spans(l.over, from), spans(l.vestibule, from)] : [spans(l.over, from), spans(l.tall, from), spans(l.vestibule, from)],
  };
};
/** The shoulder's section on the double-deck body; a single-deck end car keeps its foot under a flat low roof. */
const ROUNDED: Pt[] = ARC.slice(1).map((p): Pt => [p[1], p[0]]);
const LOW_ROOF: Pt[] = [...ARC.filter((p) => p[0] > 3 && p[0] < 3.5).map((p): Pt => [p[1], p[0]]), [1.25, SINGLE.C - 0.02]];

function seriesFor(kind: Kind, scheme: Scheme, panto: boolean): ShinkansenSeries {
  const end = kind === "dEnd" || kind === "sEnd", deck = kind === "dEnd" || kind === "dMid", wide = kind === "sMid";
  const from = spanOf(kind)[0], layout = layoutOf(kind, scheme), L = LENGTHS[kind];
  const well = (k: "dEnd" | "dMid", f: number): readonly [number, number] => [WELL[k][0] - f, WELL[k][1] - f];
  return {
    endLength: end ? L : LENGTHS.dEnd, midLength: end ? LENGTHS.dMid : L,
    W: wide ? SINGLE.W : BODY.W, Y: 0.95, S: wide ? SINGLE.S : BODY.S, C: deck ? BODY.C : SINGLE.C, lean: 1, B: BODY.B, A: BODY.A, arc: 3, tiltSection: { wa: 1, wl: 1 },
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: faceOf(scheme),
    ...(wide ? {} : { reshape: (b: SliceBody): SliceBody => ({ ...b, arcProfile: () => (deck ? ROUNDED : LOW_ROOF) }) }),
    windows: deck ? [LOWER, OVER, VESTIBULE] : [OVER, TALL, VESTIBULE], windowW: 1.4, pitch: 1.65, windowCornerR: 0.1, windowFrameMat: "frameLight",
    door: [DOOR[0], DOOR[1], DOOR[2], DOOR[3]], doorW: 1.6, doorGlassW: 0.36, doorGlassR: 0.12,
    layout: { end: layout, middle: layout },
    ...(deck ? { lowWell: { end: well("dEnd", JOIN), middle: well("dMid", SERIES_GAP), Y: 0.48, A: 0.4, B: 0.3, lodMat: "skirtG" } } : {}),
    // the set's number on the sole bar
    numberAt: [(kind === "dEnd" ? 14.2 : kind === "dMid" ? 7.9 : kind === "sMid" ? 5.0 : 6.6) - from - (spanOf(kind)[1] - from) / 2, 0.64, 0.1],
    // Jacobs bogies under every joint, 840 mm wheels; the end car's motor bogie under its cab door
    jacobs: true, endBogies: [LEADING - JOIN, L - REACH - JOIN], bogieCentres: 0, wheelR: WHEEL_R, wheelbase: WHEELBASE,
    drawBogie: motorBogie, drawJacobsBogie: jacobsBogie, drawLoneAxle: jointAxle,
    pantograph: "single", ...(deck ? { traction: "none" as const } : { pantographAt: (kind === "sEnd" ? PANTOGRAPH.sEnd : PANTOGRAPH.sMid) - from, ...(kind === "sEnd" ? { endPantograph: true } : {}) }),
    liveries: { ter: livery(kind, false), transilien: livery(kind, true) },
    fittings: (m, _b, X, at) => carFittings(m, X, kind, scheme, at.trucks, panto),
    weight: { end: 40, middle: 34 }, power: 720, maxspeed: 160,
  };
}
const kindsOf = (scheme: Scheme, panto: boolean): Record<Kind, ShinkansenSeries> => ({ dEnd: seriesFor("dEnd", scheme, false), dMid: seriesFor("dMid", scheme, false), sMid: seriesFor("sMid", scheme, panto), sEnd: seriesFor("sEnd", scheme, panto) });
const BARE: Record<Scheme, Record<Kind, ShinkansenSeries>> = { ter: kindsOf("ter", false), transilien: kindsOf("transilien", false) };
const WIRED: Record<Scheme, Record<Kind, ShinkansenSeries>> = { ter: kindsOf("ter", true), transilien: kindsOf("transilien", true) };
/** The double-deck end car. */
export const REGIO2N_DD: ShinkansenSeries = WIRED.ter.dEnd;

// ---------------------------------------------------------------------------
// The train

export type Regio2nKind = Kind;
export interface Regio2nSlot { kind: Kind; lo: number; hi: number; turned: boolean; pantograph: false | "raised" | "lowered" }

const LENGTH: Record<Kind, number> = REGIO2N_LENGTHS;

/**
 * The cars of an n-car train, front first, centred on x = 0: double-deck and single-deck cars
 * alternating; an even train led by the double-deck end car and closed by the single-deck one (the
 * 6-car "courte", the 8-car "longue"), an odd one with a single-deck end car at each end (the 7-car
 * "moyenne"). Two pantographs on the single-deck cars - the first and the last of them -, the rear
 * one raised.
 */
export function regio2nTrain(n: number): Regio2nSlot[] {
  const even = n % 2 === 0;
  const kinds: Kind[] = Array.from({ length: n }, (_, k): Kind => {
    if (k === n - 1) return "sEnd";
    if (k === 0) return even ? "dEnd" : "sEnd";
    return (k % 2 === 1) === even ? "sMid" : "dMid";
  });
  const singles = kinds.map((kd, k) => (kd === "sMid" || kd === "sEnd" ? k : -1)).filter((k) => k >= 0);
  const [first, last] = [singles[0]!, singles[singles.length - 1]!];
  let hi = kinds.reduce((a, kd) => a + LENGTH[kd], 0) / 2;
  return kinds.map((kind, k) => {
    const lo = hi - LENGTH[kind];
    const slot: Regio2nSlot = { kind, lo, hi, turned: k === n - 1, pantograph: k === last ? "raised" : k === first ? "lowered" : false };
    hi = lo;
    return slot;
  });
}

/** The series and end flag drawing a car kind; `panto` with the pantograph's gear on its roof. */
const seriesOf = (kind: Kind, key: string, panto: boolean): { s: ShinkansenSeries; end: boolean } => ({ s: (panto ? WIRED : BARE)[key === "transilien" ? "transilien" : "ter"][kind], end: kind === "dEnd" || kind === "sEnd" });
const KINDS: readonly Kind[] = ["dEnd", "dMid", "sMid", "sEnd"];

/** The gangways' bellows: wide, from the access floor up past the mezzanine. */
const BELLOWS: Array<[number, number]> = [[-0.95, 0.62], [0.95, 0.62], [0.95, 3.1], [-0.95, 3.1]];
const HINGE_Y = 1.0;
const MAX_BEND = 10;

function drawTrain(m: MeshBuilder, key: string, n: number): MeshBuilder {
  const slots = regio2nTrain(n);
  const sections = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const { s, end } = seriesOf(slot.kind, key, slot.pantograph !== false);
    // a car keeps its cab's bogie (an end car) and the joint's bogie behind it; the rear end car only its cab's
    const trucks = [end, !slot.turned];
    const draw = () => drawSeriesCar(m, s, key, { end, pantograph: slot.pantograph === "raised" ? true : slot.pantograph, rear: slot.turned, trucks, inside: [1, -1] });
    const placed = () => m.moved(([x, y, z]) => [x + cx, y, z], draw);
    return {
      x0: slot.lo + SERIES_GAP, x1: slot.hi - (k === 0 ? 0 : SERIES_GAP),
      draw: () => m.scope(`car ${k + 1}`, () => {
        if (slot.turned) m.turned(cx, placed);
        else placed();
        if (k + 1 < slots.length) m.scope("jacobs bogie", () => m.bogie(() => jacobsBogie(m, slot.lo), { sections: [k, k + 1] }));
      }),
    };
  });
  articulate({ m }, sections, HINGE_Y, { profile: BELLOWS, folds: 4, depth: 0.03 }, MAX_BEND, slots.slice(0, -1).map((x) => x.lo));
  return m;
}

/** The distant cars: the painted side up to the roof's edge; the single-deck cars' equipment as part of their roof. */
const farOf = (s: ShinkansenSeries, kind: Kind): ShinkansenSeries => ({ ...s, S: kind === "dEnd" || kind === "dMid" ? 3.75 : 3.4, C: kind === "dEnd" || kind === "dMid" ? BODY.C : 4.1, lean: kind === "dEnd" || kind === "dMid" ? 0.92 : 1 });

function trainLod(key: string, n: number): MeshBuilder {
  const slots = regio2nTrain(n);
  const built = slots.map((slot, k) => {
    const { s, end } = seriesOf(slot.kind, key, false);
    return seriesCarLod(farOf(s, slot.kind), key, { end, cx: (slot.lo + slot.hi) / 2, turned: slot.turned, section: k });
  });
  const palette = mergePalettes(KINDS.map((kd) => seriesCarPalette(seriesOf(kd, key, false).s, key)));
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, HINGE_Y, 0])),
    joints: slots.slice(0, -1).map((slot, i) => ({ sections: [i, i + 1] as [number, number], front: slot.lo + SERIES_GAP, rear: slots[i + 1]!.hi - SERIES_GAP, profile: BELLOWS })),
    maxBendDeg: MAX_BEND,
  };
  return fitUnit({ palette, bodies: built.map((x) => x.body), parts: built.flatMap((x) => x.parts), sections }, Math.min(500, 100 * n));
}

// ---------------------------------------------------------------------------
// The design

/** The train lengths: two end cars back to back up to the 8-car "longue" (the 10-car XL is longer than the game's eight). */
const CARS = [2, 3, 4, 5, 6, 7, 8];
const UNITS = { endCar: "End car", middleCar: "Middle car", singleDeckCar: "Single-deck car", singleDeckEnd: "Single-deck end", train: "Full train" };

export const REGIO2N_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", UNITS),
  { ...enumParam("cars", "Cars", Object.fromEntries(CARS.map((k) => [String(k), `${k} cars`]))), default: "4", when: { name: "unit", values: ["train"] } },
  enumParam("livery", "Livery", { ter: "TER", transilien: "Transilien" }),
];

const LONE: Record<string, Kind> = { endCar: "dEnd", middleCar: "dMid", singleDeckCar: "sMid", singleDeckEnd: "sEnd" };
/** A lone car is its series' lone end or intermediate car: the kit's own builder (its lone Jacobs axles, its pantograph). */
const loneValues = (kind: Kind, key: string): ParamValues => ({ unit: kind === "dEnd" || kind === "sEnd" ? "endCar" : "middleCar", livery: key });

export function sncfRegio2n(v?: ParamValues): MeshBuilder {
  const p = resolveParams(REGIO2N_PARAMS, v);
  const key = p.livery!;
  if (p.unit !== "train") {
    const kind = LONE[p.unit!]!;
    return buildSeries(seriesOf(kind, key, true).s, KIT_PARAMS, loneValues(kind, key));
  }
  const palette = mergePalettes(KINDS.map((kd) => seriesCarPalette(seriesOf(kd, key, false).s, key)));
  return drawTrain(new MeshBuilder(palette), key, Number(p.cars));
}

export function sncfRegio2nLod(v?: ParamValues): MeshBuilder {
  const p = resolveParams(REGIO2N_PARAMS, v);
  const key = p.livery!;
  if (p.unit !== "train") {
    const kind = LONE[p.unit!]!;
    return buildSeriesLod(farOf(seriesOf(kind, key, false).s, kind), KIT_PARAMS, loneValues(kind, key));
  }
  return trainLod(key, Number(p.cars));
}

/** The kit's parameters a lone car is built with: the car (end or intermediate) and the livery. */
const KIT_PARAMS: ParamSpec[] = [enumParam("unit", "Car", { endCar: "End car", middleCar: "Middle car" }), enumParam("livery", "Livery", { ter: "TER", transilien: "Transilien" })];

/** Weights (t; about 263 t empty for the 8-car "longue" on 18 axles) and power (kW: 2 x 360 kW a motor bogie, the cab bogies and those under the single-deck cars). */
const WEIGHT: Record<Kind, number> = { dEnd: 40, dMid: 34, sMid: 29, sEnd: 34 };
const POWER: Record<Kind, number> = { dEnd: 720, dMid: 0, sMid: 480, sEnd: 720 };

function game(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [];
  for (const key of ["ter", "transilien"]) {
    const base: ParamValues = key === "ter" ? {} : { livery: key };
    for (const [unit, kind] of Object.entries(LONE)) if (unit !== "endCar") variants.push({ params: { ...base, unit }, weight: WEIGHT[kind], power: POWER[kind] });
    for (const n of CARS) {
      const kinds = regio2nTrain(n).map((x) => x.kind);
      variants.push({ params: { ...(n === 4 ? {} : { cars: String(n) }), ...base, unit: "train" }, weight: kinds.reduce((a, kd) => a + WEIGHT[kd], 0), power: kinds.reduce((a, kd) => a + POWER[kd], 0) });
    }
  }
  return { weight: WEIGHT.dEnd, power: POWER.dEnd, maxspeed: 160, accel: null, variants };
}

export const REGIO2N_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-sncf-regio2n", title: "Regio 2N", build: sncfRegio2n, buildLod: sncfRegio2nLod, params: REGIO2N_PARAMS,
  lodTriangles: 500, game: game(), catalog: EMU_CATALOG, references: "sncf-regio2n",
};
