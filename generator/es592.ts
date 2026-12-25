// Renfe 592 "camello" (MAN design, Macosa and Ateinsa, 1981 - 1984; 70 units): a three-car diesel-hydraulic
// unit, two motor cars (each with two MAN engines under the floor) and a trailer between them, on the series
// kit's cars (shinkansen.ts). Two builds, by livery: the original 592.0 in the Regionales paint of 592 015
// (1997) and the rebuilt 592.2 in the Media Distancia paint of 239M (2018), each with its own front
// (es592Nose.ts); the humps, doors, sides, floor and bogies in es592Car.ts, the paint and the formation
// here. Matched to the photographs in assets/renfe-592/ (SOURCES.md). See docs/models/spain-trains.md.
//
// Figures (es.wikipedia "Serie 592 de Renfe"): 70.214 m over the couplers for three cars, 2.86 m wide,
// 3.965 m high, 130.4 t, four MAN D2866 engines (840 kW), 120 km/h, 200 - 228 seats. Car lengths are not
// published: the motor cars are drawn 23.66 m, the trailer 22.9 m over the couplers (70.22 m).

import type { ParamValues } from "./design.ts";
import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, draw592Nose, type Front, FRONT_0, FRONT_2, JOIN, MD, REGIONAL as LINES, SKIRT_W } from "./es592Nose.ts";
import { BOGIE, DOOR, door592, drawBogie592, fittings592, HUMP, M_DOORS, M_HUMPS, M_LEFT, M_RIGHT, M_WINDOWS, R_DOORS, R_HUMPS, R_WINDOWS, type SideLook, tip, WINDOW_Y } from "./es592Car.ts";

const { W, Y, S, C, lean, A, B } = BODY;
/** The coupling plane ahead of the face: the automatic coupler's head. */
const REACH = 0.35;

const pane = (color: string, roughness = 0.1): MaterialSpec => ({ color, metallic: 0.35, roughness, glass: true });

/** What both builds share: glass, lamps, metal, the machinery under the floor. */
const SHARED: Record<string, MaterialSpec> = {
  cabGlass: pane("#2c363c"), sideGlass: pane("#232c33"), glass: pane("#2b3135", 0.12), rubber: c("#24272a", 0.6), frame: c("#bfc3c1", 0.4), slot: c("#17191b", 0.75), recess: c("#121416", 0.85), gap: c("#26292b", 0.7),
  lampRim: c("#2f3234", 0.45), lampHead: { color: "#f3eee0", roughness: 0.15, lamp: { role: "head" } }, lampRed: { color: "#a51e1b", roughness: 0.2, lamp: { role: "tail" } }, marker: c("#4a1716", 0.2), reflector: c("#c8432a", 0.4),
  pad: c("#4a5254", 0.65), coupler: c("#45494b", 0.5), couplerPlate: c("#6b7073", 0.4), hose: c("#2a2c2e", 0.75), hoseEnd: c("#c9ccca", 0.5), lever: c("#d06a5c", 0.5), horn: c("#e2e3df", 0.35), handrail: c("#d3d6d4", 0.35),
  mirrorG: c("#202325", 0.5), mirrorFace: c("#9ba5aa", 0.15), plough: c("#33373a", 0.7), under: c("#25282a", 0.85), step: c("#83888a", 0.6), louvre: c("#4c5255", 0.6),
  engine: c("#3b3d3d", 0.8), crate: c("#43474a", 0.75), gear: c("#303335", 0.75), silencer: c("#6d6557", 0.75), drum: c("#75705f", 0.7), tank: c("#3d4144", 0.7), steelDark: c("#5a5e60", 0.5), exhaust: c("#1e2022", 0.7),
  bogieFrame: c("#4a4843", 0.8), axleBox: c("#3d3b37", 0.8), damper: c("#5f5a50", 0.65), spring: c("#6a655b", 0.6), springDark: c("#201f1e", 0.85), wheel: c("#56514a", 0.7), tread: c("#4a4540", 0.5), fan: c("#3a4043", 0.6),
};

/**
 * Regionales (UN Regionales; photo-renfe-592-bobadilla-..., 592 015 at Bobadilla in 1997): the slate window
 * band between a white cantrail and the white lower body, the red line, the slate sill; on the face the
 * slate field round the windscreens under a white strip and the slate dome, the Andalucia Expres mark on the
 * gangway door. The doors carry the slate band, not the red line.
 */
const REGIONAL: ShinkansenLivery = {
  title: "Regionales", number: "592 015",
  palette: {
    ...SHARED, white: c("#ecedea", 0.4), slate: c("#46524f", 0.45), red: c("#df4a30", 0.4), dome: c("#3f4a48", 0.5), roofG: c("#5d6a70", 0.55), skirtG: c("#4c5555", 0.6), seam: c("#8b9090", 0.55), green: c("#2e9a47", 0.45),
    padBox: c("#4c5555", 0.6), gutter: c("#3c4445", 0.6), hump: c("#4c585b", 0.55), humpSide: c("#58656a", 0.55), humpTop: c("#4f5a5e", 0.6), duct: c("#8d979b", 0.5), vent: c("#39403f", 0.5), lettering: c("#2a2c30"), purple: c("#6e2a73", 0.4),
  },
  bands: [[0, LINES.sill, "skirtG"], [LINES.sill, LINES.red[0], "white"], [LINES.red[0], LINES.red[1], "red"], [LINES.red[1], LINES.slate[0], "white"], [LINES.slate[0], LINES.slate[1], "slate"], [LINES.slate[1], 9, "white"]],
  doors: [[0, LINES.sill, "skirtG"], [LINES.sill, LINES.slate[0], "white"], [LINES.slate[0], LINES.slate[1], "slate"], [LINES.slate[1], 9, "white"]],
  roof: "roofG", skirt: "skirtG",
  lodSides: [[0, LINES.sill, "skirtG"], [LINES.sill, LINES.red[0], "white"], [LINES.red[0], LINES.red[1], "red"], [LINES.red[1], LINES.slate[0], "white"], [LINES.slate[0], LINES.slate[1], "slate"], [LINES.slate[1], 9, "white"]],
};

/** A dark panel joining a group of windows. */
const group = (a: number, b: number): { mat: string; pts: readonly Pt[] } => ({ mat: "groupG", pts: [[a, 1.825], [b, 1.825], [b, 2.905], [a, 2.905]] });

/**
 * Media Distancia (Renfe Operadora, from 2005; photo-renfe-serie-592-atocha-200118, 239M in 2018, and
 * photo-s-592-dmu): white, the orange and the purple line along the lower side and round the front to the
 * coupler, the dark grey sill, roof and hood, the windows in dark panels, "renfe" in purple on the front and
 * behind the cab. The doors are plain white.
 */
const MEDIA_DISTANCIA: ShinkansenLivery = {
  title: "Media Distancia", number: "592 239",
  palette: {
    ...SHARED, white: c("#efefec", 0.38), orange: c("#e2661c", 0.4), purple: c("#6b2a68", 0.4), cabMask: c("#101315", 0.2), smoked: c("#25282b", 0.2), paneRim: c("#3d4346", 0.3), hood: c("#4a525a", 0.5), hoodRim: c("#6d7680", 0.4), roofG: c("#5a6269", 0.55),
    lampRim: c("#dfe1df", 0.35), skirtG: c("#4b5052", 0.65), seam: c("#a9acab", 0.5), padBox: c("#303437", 0.65), hoseEnd: c("#5f6568", 0.5), plough: c("#2b2f32", 0.7), gutter: c("#3f454a", 0.6), hump: c("#4a5259", 0.55), humpSide: c("#5e666d", 0.55), humpTop: c("#535b62", 0.6),
    duct: c("#8f989f", 0.5), groupG: c("#4d5154", 0.4), vent: c("#4d5154", 0.4), lettering: c("#55595c"), handrail: c("#dfe1df", 0.35),
  },
  bands: [[0, MD.sill, "skirtG"], [MD.sill, MD.purple[0], "white"], [MD.purple[0], MD.purple[1], "purple"], [MD.purple[1], MD.orange[0], "white"], [MD.orange[0], MD.orange[1], "orange"], [MD.orange[1], 9, "white"]],
  doors: [[0, 9, "white"]],
  sideFields: { end: [group(tip(4.0), tip(7.1)), group(tip(8.36), tip(14.95)), group(tip(16.1), tip(22.98))], middle: [group(0.08, 6.7), group(7.95, 14.49), group(15.74, 22.32)] },
  roof: "roofG", skirt: "skirtG",
  lodSides: [[0, MD.sill, "skirtG"], [MD.sill, MD.purple[1], "purple"], [MD.purple[1], MD.orange[1], "orange"], [MD.orange[1], 9, "white"]],
};

/**
 * The front stands where the kit puts a cab face: the face itself is left open (a flat plane at the join, all
 * of it a hole) and draws the front as its fitting. The distant model keeps a face of its own.
 */
const faceOf = (f: Front, lod: { bands: SeriesCabFace["lodBands"]; profile: Pt[]; glass: SeriesCabFace["lodGlass"]; rows: number[] }): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.2, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], ...(lod.glass ? { lodGlass: lod.glass } : {}),
  fittings: (m: MeshBuilder, n) => draw592Nose(m, (d) => n.s.e * (n.s.xTip - d), f),
  ...(lod.bands ? { lodBands: lod.bands } : {}),
  lod: { profile: lod.profile, corner: [[B, 0.09], [C, 0.09]], cornerDepth: [[B, 0.09], [C, 0.09]], rows: lod.rows },
});
const FACE_0 = faceOf(FRONT_0, {
  bands: [[0, LINES.sill, "skirtG"], [LINES.sill, LINES.slate[0], "white"], [LINES.slate[0], 9, "slate"]],
  profile: [[B, 0.13], [1.4, 0], [1.65, 0], [3.07, 0.235], [3.53, 0.3], [C, 1.5]], glass: { hw: 1.3, y: [2.23, 3.04] }, rows: [B, LINES.sill, LINES.slate[0], 3.5, C],
});
const FACE_2 = faceOf(FRONT_2, {
  bands: [[0, MD.sill, "skirtG"], [MD.sill, 2.12, "white"], [2.12, 9, "hood"]],
  profile: [[B, 0.03], [1.6, -0.083], [2.12, 0.04], [3.06, 0.19], [3.54, 0.22], [C, 1.5]], glass: { hw: 1.33, y: [2.18, 3.1] }, rows: [B, MD.sill, 2.12, 3.5, C],
});

/** Half the hem's opening round a bogie, the series kit's rule. */
const OPENING = BOGIE.half + BOGIE.r + 0.25;
const doors = (list: ReadonlyArray<readonly [number, number]>): Array<readonly [number, number, number]> => list.map(([a, e]) => [a, e, 1] as const);
const series = (face: SeriesCabFace, look: SideLook, bands: ShinkansenLivery["bands"], frame: string): ShinkansenSeries => ({
  // 70.214 m over the couplers for M-R-M (es.wikipedia): the motor cars 23.66 m, the trailer 22.9 m; 2.86 m wide
  endLength: 23.66, midLength: 22.9, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { ...SKIRT_W, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face,
  // the windows of both sides, then those of the left and of the right side alone
  windows: [WINDOW_Y, WINDOW_Y, WINDOW_Y], windowW: 1.35, pitch: 1.9, windowFrameMat: frame, windowCornerR: 0.07,
  door: [DOOR.y[0], DOOR.y[1], DOOR.glass[0], DOOR.glass[1]], doorW: 1.05, doorGlassW: 0.8, drawDoor: door592(bands), noDoorStep: true,
  layout: {
    end: { doors: doors(M_DOORS), windows: M_WINDOWS, rows: [M_WINDOWS, M_LEFT, M_RIGHT], rowSides: [0, -1, 1] },
    middle: { doors: doors(R_DOORS), windows: R_WINDOWS, rows: [R_WINDOWS, [], []] },
  },
  endBogies: [tip(3.4), tip(19.5)], midBogies: [3.15, 19.25], drawBogie: drawBogie592,
  bogieCentres: 16.1, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, traction: "diesel", cars: [3], exhaustInFittings: true, couplerY: 1.03,
  jointShroudProfile: [[-1.34, 0.95], [1.34, 0.95], [1.36, 3.15], [1.16, 3.5], [0.6, 3.7], [-0.6, 3.7], [-1.16, 3.5], [-1.36, 3.15]],
  fittings: (m: MeshBuilder, _b, X, car) => fittings592(m, X, car, OPENING, look),
  endNumberOnly: true, numberAt: [-6.1, 1.0, 0.07],
  // the humps in the distant model: the end car's two, the trailer's two
  lodRoof: { d: [M_HUMPS[0]![0], M_HUMPS[0]![1]], hw: HUMP.topHalf + 0.07, y: [3.4, HUMP.top], mat: "hump" },
  lodEndPatches: [{ d: [M_HUMPS[1]![0], M_HUMPS[1]![1]], hw: HUMP.topHalf + 0.07, y: [3.4, HUMP.top], mat: "hump" }],
  lodMiddleRoofBlocks: R_HUMPS.map((d) => ({ d, hw: HUMP.topHalf + 0.07, y: [3.4, HUMP.top] as const, mat: "hump" })),
  liveries: { regional: REGIONAL, mediaDistancia: MEDIA_DISTANCIA },
  // 130.4 t for three cars: the motor cars 47 t, the trailer 36 t; 420 kW a motor car (two MAN D2866 of 210 kW)
  weight: { end: 47, middle: 36 }, power: 420, maxspeed: 120,
});

/** The original build with the gangway door, the default; the rebuilt 592.2 with its smooth front. */
export const R592: ShinkansenSeries = series(FACE_0, { leftDoor: true }, REGIONAL.doors!, "rubber");
const R592_2: ShinkansenSeries = series(FACE_2, { number: "239M" }, MEDIA_DISTANCIA.doors!, "rubber");

/** The build a livery belongs to. */
export function r592Series(v?: ParamValues): ShinkansenSeries { return v?.livery === "mediaDistancia" ? R592_2 : R592; }
