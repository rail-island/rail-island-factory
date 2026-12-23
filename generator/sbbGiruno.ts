// The SBB's low-floor high-speed train RABe 501 "Giruno" (Stadler SMILE, 2017 on): eleven cars on Jacobs
// bogies, both end cars with a cab, on the series kit's cars (shinkansen.ts): the nose of
// sbbGirunoNose.ts, the sides, roofs and bogies of sbbGirunoCar.ts, measured on the photographs in
// assets/sbb-giruno/SOURCES.md. Set 501 029.
// Used by chUnits.ts. See docs/models/switzerland-trains.md, "Giruno".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import type { LeafShape } from "./usTransit.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeries, buildSeriesLod, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawGirunoNose, JOIN, NOSE_BOGIE } from "./sbbGirunoNose.ts";
import { BAND, BOGIE, carFittings, END_LENGTH, girunoBogie, type GirunoCar, girunoJacobsBogie, HEAD, LEAF, LEAF_GLASS, LOW_SILL, MIDDLE_LENGTH, OPENINGS, PANTOGRAPH, SHORT, SILL, TALL } from "./sbbGirunoCar.ts";

/** The kit's cab face left open: it draws the nose as its fitting. The distant model keeps a face of its own. */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: 8.0, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [4.15, JOIN]], corner: [[BODY.B, 0.5], [4.15, 0.5]], rows: [BODY.B, 4.15],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.8, y: [2.75, 3.5] },
  fittings: (m, n) => drawGirunoNose(m, (d) => n.s.e * (n.s.xTip - d)),
  lodBands: [[0, 1.3, "white"], [1.3, 2.4, "red"], [2.4, 9, "roofCap"]],
  lod: {
    profile: [[BODY.B, 0.4], [1.3, 0.08], [1.75, 0.42], [2.4, 1.2], [3.3, 2.6], [4.15, 5.0]],
    corner: [[BODY.B, 0.9], [2.4, 1.0], [4.15, 0.9]], cornerDepth: [[BODY.B, 2.0], [2.4, 1.6], [3.3, 1.2], [4.15, 0.4]],
    rows: [BODY.B, 1.3, 1.75, 2.4, 3.3, 4.15],
  },
};

const pane = (color: string, roughness = 0.1): MaterialSpec => ({ color, metallic: 0.3, roughness, glass: true });
const PAINT: Record<string, MaterialSpec> = {
  white: c("#edecea", 0.32), red: c("#d81e28", 0.3), skirt: c("#1d1f22", 0.5), yellow: c("#f2c21a"), signBlue: c("#2546a8", 0.45), signWhite: c("#f4f4f0"), lettering: c("#d9dad6", 0.6), letterBlack: c("#1a1b1e", 0.6),
  glass: pane("#33404b"), cabGlass: pane("#1d242c"), cabPaneGlass: pane("#26303a"), screenGlass: pane("#5d6f78", 0.08), roofLampGlass: pane("#4a545d", 0.1),
  mask: c("#15181c", 0.22), maskSeam: c("#040506", 0.5), roofCap: c("#1e2836", 0.28), roofGloss: c("#28354a", 0.12), roofMesh: c("#4a525c", 0.6), frameBlack: c("#15171a", 0.2), frameDark: c("#2b2f35", 0.4), paneRim: c("#2c2f33", 0.35),
  chrome: c("#c9ced2", 0.25), bolt: c("#55595d", 0.5), aerial: c("#dfe1e1", 0.5),
  lampPod: c("#16191d", 0.12), lampRim: c("#3a3d41", 0.4), lampHead: { color: "#f3efe2", roughness: 0.15, lamp: { role: "head" } }, lampRed: { color: "#7e8488", roughness: 0.2, lamp: { role: "tail" } },
  seam: c("#5c5d5d", 0.6), seamPale: c("#a9aaa7", 0.6), redSeam: c("#7d1117", 0.5), coverJoint: c("#160f10", 0.7), gutter: c("#8d9091", 0.5),
  slotDark: c("#0b0c0e", 0.8), insulatorRed: c("#8b3029", 0.5), cable: c("#1f2124", 0.6), endDark: c("#1a1c1f", 0.8), rubber: c("#1b1d1f", 0.85), wiper: c("#0b0c0e", 0.5), rail: c("#aeb4b9", 0.3), bellows: c("#26282b", 0.85),
  under: c("#1a1b1d", 0.85), caseDark: c("#26292c", 0.75), caseGrey: c("#585d62", 0.7),
  bogieFrame: c("#2b2c2e", 0.8), bogieLight: c("#45484b", 0.7), damper: c("#8f979e", 0.35), spring: c("#17181a", 0.85), tread: c("#4c4946", 0.55), wheelPlate: c("#3b3938", 0.7), discSteel: c("#7b7d7e", 0.45),
};

const box = (u0: number, u1: number, y0: number, y1: number): Pt[] => [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
/** A leaf's paint: the bar between the two panes of its window, the red handle; a low door's own foot. Drawn for a leaf sliding either way. */
function leafPaint(doors: ReadonlyArray<{ low?: boolean }>): LeafShape[] {
  const both = (mat: string, pts: Pt[], o: { door?: number; proud?: number } = {}): LeafShape[] => [true, false].map((inner): LeafShape => ({ mat, inner, pts, ...o }));
  const g = (LEAF - LEAF_GLASS[2]) / 2;
  return [
    ...both("frameBlack", box(g + 0.005, LEAF - g - 0.005, 2.17, 2.23), { proud: 0.0155 }),
    ...both("redSeam", box(LEAF - 0.14, LEAF - 0.07, 1.28, 1.4)),
    ...doors.flatMap((d, i) => (d.low ? both("red", box(0.02, LEAF - 0.02, LOW_SILL, SILL + 0.03), { door: i }) : [])),
  ];
}
type Bands = NonNullable<ShinkansenLivery["doors"]>;
const doorBands = (first: boolean): Bands => [[0, BAND[1], "red"], ...(first ? [[BAND[1], 2.835, "yellow"] as const] : []), [first ? 2.835 : BAND[1], 9, "white"]];
const LIVERY: ShinkansenLivery = {
  title: "SBB", number: "501 029", palette: PAINT,
  bands: [[0, BODY.A, "skirt"], [BODY.A, 9, "white"]], doors: doorBands(false), leafShapes: leafPaint([{}]),
  roof: "roofCap", skirt: "skirt",
  lodSides: [[0, BODY.A, "skirt"], [BODY.A, BAND[0], "white"], [BAND[0], BAND[1], "frameBlack"], [BAND[1], BODY.S, "white"]],
  lodSideFields: { end: [{ d: [0, 6.7], bands: [[0, BODY.A, "skirt"], [BODY.A, BODY.S, "white"]] }] },
};
const LOW_DOOR = leafPaint([{ low: true }, {}]), LOW_DOOR_TURNED = leafPaint([{}, { low: true }]);

/** A car's doors and windows on its body, turned end for end if it stands so. */
function layoutOf(car: GirunoCar, turned = false): SeriesLayout {
  const o = OPENINGS[car], from = car === "end" ? JOIN : 0, length = car === "end" ? END_LENGTH : MIDDLE_LENGTH;
  const place = (list: readonly Pt[]): Pt[] => (turned ? list.map((_, i): Pt => { const p = list[list.length - 1 - i]!; return [length - p[1], length - p[0]]; }) : list.map((p): Pt => [p[0] - from, p[1] - from]));
  // every leaf slides away from its class strip
  const away = o.doors.map((_, i) => -(o.strips.find((q) => q[0] === i)?.[1] ?? -1));
  const slides = turned ? away.map((_, i) => -away[away.length - 1 - i]!) : away;
  const tall = place(o.tall), short = place(o.short);
  return { doors: place(o.doors).map((p, i): readonly [number, number, number] => [p[0], p[1], slides[i]!]), windows: car === "restaurant" ? short : tall, rows: car === "restaurant" ? [short] : [tall, short] };
}

export interface GirunoPlace { car: GirunoCar; first: boolean; turned: boolean }
/**
 * The cars between the ends of an n-car train, by the eleven-car set A B C D E F G H J K L seen from its
 * first-class end L: K, J and H first class, the restaurant G, F and C second class. A shorter train
 * leaves out C, K, J, then F, then G; H with the raised pantograph stays the longest.
 */
export function girunoCarAt(n: number, k: number): GirunoPlace {
  const K: GirunoPlace = { car: "blank", first: true, turned: false }, J: GirunoPlace = { car: "coach", first: true, turned: false }, H: GirunoPlace = { car: "twoDoor", first: true, turned: false };
  const G: GirunoPlace = { car: "restaurant", first: false, turned: false }, F: GirunoPlace = { car: "twoDoor", first: false, turned: true }, C: GirunoPlace = { car: "coach", first: false, turned: true };
  const row = n === 3 ? [H] : n === 4 ? [H, G] : n === 5 ? [H, G, F] : n === 6 ? [K, H, G, F] : n === 7 ? [K, J, H, G, F] : [K, J, H, G, F, C];
  return row[Math.min(k, row.length) - 1]!;
}

type Own = Partial<ShinkansenSeries>;
function own({ car, first, turned }: GirunoPlace): Own {
  const collector = car === "twoDoor", low = collector ? (turned ? LOW_DOOR_TURNED : LOW_DOOR) : undefined;
  return {
    layout: { end: layoutOf("end"), middle: layoutOf(car, turned) },
    ...(car === "restaurant" ? { windows: [SHORT] } : {}),
    // between the two doors, the lower of which hides the usual place
    ...(car === "twoDoor" ? { numberAt: [0.2, 0.74, 0.09] as const } : {}),
    fittings: (m, _b, X, at) => carFittings(m, X, { car, first, turned, collector }, at.trucks),
    pantographAt: turned ? MIDDLE_LENGTH - PANTOGRAPH : PANTOGRAPH, pantographKneeForward: !turned,
    liveries: { sbb: { ...LIVERY, doors: car === "restaurant" ? SERVICE_DOOR : doorBands(first), ...(low ? { leafShapes: low } : {}) } },
  };
}
/** The restaurant's loading door in the side's own paint. */
const SERVICE_DOOR: Bands = [[0, BODY.A, "skirt"], [BODY.A, BAND[0], "white"], [BAND[0], BAND[1], "red"], [BAND[1], 9, "white"]];

export const GIRUNO: ShinkansenSeries = {
  // RABe 501: 22.25 m end cars and 17.5 m intermediate cars over the joints, 2.9 m wide, 4.255 m high over the roof's fittings (de.wikipedia, Wagenreihung)
  endLength: 22.25, midLength: 17.5, W: BODY.W, Y: BODY.Y, S: BODY.S, C: 4.15, lean: BODY.lean, B: BODY.B, A: BODY.A, arc: 2, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: 1 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  windows: [TALL, SHORT], windowW: 1.3, pitch: 2.03, windowFrameMat: "paneRim", windowCornerR: 0.08,
  door: [SILL, HEAD, LEAF_GLASS[0], LEAF_GLASS[1]], doorW: LEAF, doorGlassW: LEAF_GLASS[2],
  layout: { end: layoutOf("end"), middle: layoutOf("coach") },
  middleCarAt: (n, k) => own(girunoCarAt(n, k)),
  // the leading end car is the first class's, the rear one the second's
  leadEnd: {
    liveries: { sbb: { ...LIVERY, doors: doorBands(true) } },
    fittings: (m, _b, X, at) => carFittings(m, X, { car: "end", first: true, collector: false }, at.trucks),
  },
  // a rear end car behind another one alone raises the pantograph over its inner end
  rearEnd: { layout: layoutOf("end"), rearPantographD: 19.7 },
  // on the skirt between the doors' sills and the bogie
  numberAt: [3.15, 0.74, 0.09],
  // Jacobs bogies under the joints; the leading bogie under the cab door
  endBogies: [NOSE_BOGIE - JOIN, END_LENGTH - JOIN - 2.3], bogieCentres: 13.4, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, jacobsInset: 2.3, jacobsOpenEnds: true, drawBogie: girunoBogie, drawJacobsBogie: girunoJacobsBogie, bolster: BODY.A,
  pantographAt: PANTOGRAPH, pantographKneeForward: true, pantographSeat: 4.235,
  // H's pantograph up, F's folded
  pantographSlots: (n) => Array.from({ length: n - 2 }, (_, i) => i + 1).filter((k) => girunoCarAt(n, k).car === "twoDoor").map((k) => (girunoCarAt(n, k).first ? { k } : { k, lowered: true })),
  jointShroudProfile: [[-1.24, 0.62], [1.24, 0.62], [1.3, 1.7], [1.27, 3.25], [1.02, 3.72], [0.6, 4.02], [-0.6, 4.02], [-1.02, 3.72], [-1.27, 3.25], [-1.3, 1.7]],
  cars: [4, 8],
  // a middle car standing alone is the second-class coach with the pantograph (the B and D cars)
  fittings: (m, _b, X, at) => carFittings(m, X, at.end ? { car: "end", first: false, collector: false } : { car: "coach", first: false, collector: true }, at.trucks),
  liveries: { sbb: LIVERY },
  weight: { end: 48, middle: 36 }, power: 750, maxspeed: 250,
};
const P = seriesParams(GIRUNO);

export function sbbGiruno(v?: ParamValues): MeshBuilder { return buildSeries(GIRUNO, P, v); }
export function sbbGirunoLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(GIRUNO, P, v); }
