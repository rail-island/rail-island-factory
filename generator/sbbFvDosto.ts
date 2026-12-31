// SBB's FV-Dosto (RABe 502 and RABDe 502, Bombardier's Twindexx Swiss Express, 2018 on), the long-distance
// double-deck unit, drawn on the series kit (shinkansen.ts) with a nose, cars and bogies of its own
// (sbbFvDostoNose.ts, sbbFvDostoCar.ts). Unit 502 405, a four-car IR 100, in SBB's long-distance
// paint, matched to assets/sbb-fv-dosto/ (SOURCES.md).
// Used by chUnits.ts. See docs/models/switzerland-trains.md, "FV-Dosto".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { buildSeries, buildSeriesLod, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { singleArm } from "./czElectricKit.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, CAB_C, DARK, drawDostoNose, JOIN, lowered, NUMBER, ROOF, WHITE } from "./sbbFvDostoNose.ts";
import { BOGIE, carFittings, crownAt, DOOR_Y, drawBogie, END_BOGIES, END_DOORS, END_LENGTH, END_LOWER, GAP, HUMP, LEAF_GLASS, LOWER_Y, MID_BOGIES, MID_DOORS, MID_LENGTH, MID_LOWER } from "./sbbFvDostoCar.ts";

/** The shoulder and the bands of the distant model, whose sides are flat: the upper windows as one dark band. */
const LOD_S = 3.72;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: 12, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [CAB_C, JOIN]], corner: [[BODY.B, 0.5], [CAB_C, 0.5]], rows: [BODY.B, CAB_C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.78, y: [2.25, 3.4] },
  fittings: (m, n) => drawDostoNose(m, (d) => n.s.e * (n.s.xTip - d)),
  lodBands: [[0, 2.2, "red"], [2.2, 9, "dome"]],
  lod: { profile: [[BODY.B, 0.4], [1.0, 0], [2.2, 0.5], [3.5, 1.65], [CAB_C, JOIN]], corner: [[BODY.B, 0.7], [2.2, 0.75], [CAB_C, 0.3]], cornerDepth: [[BODY.B, 1.1], [2.2, 1.1], [CAB_C, 0.1]], rows: [BODY.B, 1.0, 2.2, 3.5, CAB_C] },
};

/** Window and door spans d behind the body's front end; the doors slide away from the car's middle. */
const row = (w: readonly Pt[], d0: number): Array<[number, number]> => w.map(([a, b]): [number, number] => [a - d0, b - d0]);
const layoutOf = (doors: readonly Pt[], lower: { right: readonly Pt[]; left: readonly Pt[] }, d0: number): SeriesLayout => ({
  doors: [[doors[0]![0] - d0, doors[0]![1] - d0, -1], [doors[1]![0] - d0, doors[1]![1] - d0, 1]],
  windows: row(lower.right, d0), rows: [row(lower.right, d0), row(lower.left, d0)], rowSides: [1, -1],
});

const glass = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.12, glass: true });
/** The long-distance paint: white over anthracite under a dark roof, red doors with blue heads, the red nose with its silver rim, black dome and black sweep. */
const SBB: ShinkansenLivery = {
  title: "SBB", number: NUMBER,
  palette: {
    glass: glass("#3a454e"), upperGlass: glass("#3f4b56"), cabGlass: glass("#2d3840"), screenGlass: glass("#3b4b57"), lampGlass: glass("#343b41"), lampClear: glass("#8c979d"),
    white: c("#efeeea"), dark: c("#33373d", 0.5), red: c("#e0141b", 0.45), black: c("#15171a", 0.4), dome: c("#1b1e23", 0.3), chin: c("#1d2024", 0.45), cabMask: c("#101215", 0.3), silver: c("#d3d7da", 0.35),
    blue: c("#24408e"), yellow: c("#f0c21c"), roofG: c("#3f454b", 0.6), roofLid: c("#383d43", 0.65), frameBlack: c("#1a1d21", 0.4), seal: c("#0c0d0f", 0.6),
    lampRing: c("#c3c9cc", 0.25), lampHead: { color: "#fbf6e2", roughness: 0.2, lamp: { role: "head" } }, lampTail: { color: "#b98f86", roughness: 0.25, lamp: { role: "tail" } }, led: c("#d8cf9a", 0.35), lampOval: c("#8b9092", 0.4),
    displayG: c("#1b1a16", 0.35), displayLit: c("#ff9a2e", 0.4), mark: c("#f6f5f1"), ink: c("#1c1e21", 0.5), lettering: c("#eceae4"),
    seam: c("#6d7072", 0.6), seamN: c("#33363a", 0.6), seamDark: c("#17191c", 0.6), jointG: c("#a9adae", 0.55), slot: c("#1d2023", 0.75), slat: c("#c9cac6", 0.55), mesh: c("#8b8c87", 0.75), fin: c("#565b60", 0.5), rail: c("#d5d8d9", 0.35), wiper: c("#1d2023", 0.6),
    endBlack: c("#1b1e22", 0.8), gangway: c("#9aa1a5", 0.55), sole: c("#24272b", 0.75), soleLid: c("#2e3236", 0.7), stepY: c("#b9b19a", 0.6),
    under: c("#17191b", 0.85), bogieFrame: c("#35383b", 0.75), bracket: c("#52575b", 0.6), boxLid: c("#56595b", 0.6), boxYellow: c("#b7a34a", 0.6), springG: c("#4a4d50", 0.6), rubberSpring: c("#1b1c1e", 0.9), brakeDisc: c("#6f6a63", 0.6), tread: c("#5b5a58", 0.5), damperG: c("#3f4347", 0.5), yaw: c("#8f9aa3", 0.35), motor: c("#2f3337", 0.7), insulatorB: c("#40322c", 0.5),
  },
  bands: [[0, DARK, "dark"], [DARK, 9, "white"]], doors: [[0, 9, "red"]], roof: "roofG", skirt: "dark",
  lodSides: [[0, DARK, "dark"], [DARK, 3.18, "white"], [3.18, WHITE, "frameBlack"], [WHITE, 9, "roofG"]],
  lodSideFields: { end: [{ d: [0, 4.2], bands: [[0, DARK, "dark"], [DARK, 9, "red"]] }] },
};

/** The kit's body with the unit's own roof: on the end car the cab's lower crown back to the hump behind the pantograph. */
const section = (b: SliceBody, end: boolean): SliceBody => (end ? { ...b, arcProfile: (d) => ROOF.map(([z, y]): Pt => [z, lowered(y, crownAt(d + JOIN))]) } : b);

/**
 * The RABe 502: 2.8 m wide, 4.59 m high, 920 mm wheels in bogies of 2.5 m, the doors between them at the
 * low floor; a single-arm pantograph on each end car's lowered roof behind the cab, one raised. 500 kW a car for the
 * game, 200 km/h. The model's cars are 26.8 and 25.0 m over the couplers (the four real ones make 100.6 m).
 */
export const FV_DOSTO: ShinkansenSeries = {
  endLength: END_LENGTH, midLength: MID_LENGTH,
  W: BODY.W, Y: BODY.Y, S: BODY.S, C: BODY.C, lean: 1, B: BODY.B, A: BODY.A, tiltSection: { wa: 1, wl: 1, roof: ROOF }, reshape: section,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  endCrown: [[0, CAB_C], [HUMP[0] - JOIN, CAB_C], [HUMP[1] - JOIN, BODY.C]], endCrownStep: 4, bodyStep: 3,
  // the lower deck's windows, right and left; the upper deck's bend with the sides (sbbFvDostoCar.ts)
  windows: [LOWER_Y, LOWER_Y], windowW: 1.33, pitch: 1.8, windowFrameMat: "frameBlack", windowCornerR: 0.11,
  door: [DOOR_Y[0], DOOR_Y[1], LEAF_GLASS.y[0], LEAF_GLASS.y[1]], doorW: 1.66, doorGlassW: LEAF_GLASS.w, doorGlassR: 0.15, noDoorStep: true,
  layout: { end: layoutOf(END_DOORS, END_LOWER, JOIN), middle: layoutOf(MID_DOORS, MID_LOWER, GAP) },
  ownNumbers: true,
  bogieCentres: 18.0, endBogies: [END_BOGIES[0] - JOIN, END_BOGIES[1] - JOIN], midBogies: [MID_BOGIES[0] - GAP, MID_BOGIES[1] - GAP], wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie,
  jointShroudProfile: [[-1.2, 0.6], [1.2, 0.6], [1.2, 3.75], [0.55, 4.45], [-0.55, 4.45], [-1.2, 3.75]],
  // folded it lies in the lowered roof, its head no higher than the hump
  endPantograph: true, trailingLowered: true, pantographAt: 5.5 - JOIN, pantographSeat: CAB_C,
  drawPantograph: (m, x, _y, up) => singleArm(m, { xc: x, roofY: CAB_C - 0.02, baseY: CAB_C + 0.2, h: 1, raised: up }),
  cars: [4, 8], liveries: { sbb: SBB }, weight: { end: 64, middle: 55 }, power: 500, maxspeed: 200,
  fittings: (m, _b, X, car) => {
    const d0 = car.end ? JOIN : GAP;
    carFittings(m, (d) => X(d - d0), car.end, car.end ? END_LENGTH : MID_LENGTH, car.trucks.map((t) => t + d0));
  },
};

const P = seriesParams(FV_DOSTO);
/** The distant model: flat sides up to the upper windows' heads. */
const FAR: ShinkansenSeries = { ...FV_DOSTO, S: LOD_S, lean: 0.95, reshape: undefined as unknown as NonNullable<ShinkansenSeries["reshape"]>, endCrown: undefined as unknown as Pt[], tiltSection: { wa: 1, wl: 1 } };

/** A car alone: its gangway stands on the upper deck (carFittings), not in the kit's frame at the doors' height. */
const LONE: ShinkansenSeries = { ...FV_DOSTO, noGangways: true };

export function sbbFvDosto(v?: ParamValues): MeshBuilder { return buildSeries(resolveParams(P, v).unit === "train" ? FV_DOSTO : LONE, P, v); }
export function sbbFvDostoLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(FAR, P, v); }
