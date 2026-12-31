// The ICE 4 (DB classes 412 and 812, Siemens with Bombardier, 2017) on the series kit's cars (shinkansen.ts):
// the nose of deIce4Nose.ts, the doors, skirts, bogies and roof of deIce4Car.ts, the paints here. Two sets, one a
// livery: 9026 in the red stripe and 9034 with the green one, which only its end cars carry. Registered in
// deUnits.ts. See docs/models/germany-trains.md and assets/db-ice4/SOURCES.md.

import type { MaterialSpec } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, JOIN, ROOF, roofOf } from "./deIce4Shape.ts";
import { BAND, drawIce4Nose, NOSE_9026, NOSE_9034, STRIPE, type NoseKind } from "./deIce4Nose.ts";
import { BELLOWS, carFittings, type CarIce4, DOOR_GLASS, DOOR_W, DOOR_Y, drawBogieIce4, drawPantographIce4, END_BOGIES, END_CAR, END_CROWN, END_LENGTH, layoutOf, MID_BOGIES, MID_LENGTH, PANTOGRAPH_CAR, PANTOGRAPH_D, POWER_BOGIE, POWERED_CAR, reshape, RESTAURANT_CAR, TRAILER_BOGIE, WELL, WINDOW_W, WINDOW_Y } from "./deIce4Car.ts";

const { W, Y, S, C, FRONT_C, lean, B, A, wa, wl } = BODY;

/** The distant model's section goes down to the skirt's edge. */
const LOW = { B: 0.34, A: 0.92, wa: 0.985, wl: 0.9 } as const;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const face = (kind: NoseKind): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.6, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [FRONT_C, JOIN]], corner: [[B, 0.5], [FRONT_C, 0.5]], rows: [B, FRONT_C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.62, y: [2.3, 3.35] },
  fittings: (m, n) => drawIce4Nose(m, (d) => n.s.e * (n.s.xTip - d), kind),
  // the distant model's nose: the blunt hatch with the stripe, the bonnet, the windscreen's rake, the dome
  lodBands: [[0, 0.98, "body"], [0.98, 1.3, kind.stripe], [1.3, 9, "body"]],
  lod: {
    profile: [[LOW.B, 0.75], [0.98, 0], [1.3, 0.1], [3.35, 3.05], [3.82, 5], [C, JOIN]],
    corner: [[LOW.B, 0.55], [0.98, 0.55], [1.3, 0.5], [3.35, 0.35], [3.82, 0.35], [C, 0.3]],
    cornerDepth: [[LOW.B, 1.6], [0.98, 1.9], [1.3, 2.0], [3.35, 1.8], [3.82, 1.4], [C, 0.02]],
    rows: [LOW.B, 0.98, 1.3, 3.35, 3.82, C],
  },
});

const glass = (color: string, roughness = 0.08): MaterialSpec => ({ color, metallic: 0.3, roughness, glass: true });
const palette: Record<string, MaterialSpec> = {
  body: c("#e6e9e8", 0.32), stripe: c("#ec0a1e", 0.38), green: c("#4fae45", 0.4), roofG: c("#e6e9e8", 0.32), roofPlate: c("#c9cdcf", 0.55), skirtG: c("#939b9e", 0.5), skirtEnd: c("#3d4346", 0.55), fairingTop: c("#a4adb0", 0.4),
  glass: glass("#252b31"), sideGlass: glass("#1f262d", 0.06), screenGlass: glass("#39464f", 0.06), lampClear: glass("#8b969d", 0.1),
  mask: c("#15171c", 0.22), band: c("#3b3d41", 0.28), bandG: c("#7f8893", 0.4), frameG: c("#6a6f73", 0.4), rubberN: c("#16181a", 0.5), louvre: c("#26282b", 0.7),
  lampG: c("#767c82", 0.35), lampRim: c("#17191c", 0.4), slatG: c("#9ea5ab", 0.45), slatDark: c("#4d5356", 0.6), slot: c("#1b1d1f", 0.75),
  lampHead: { color: "#fff6dc", roughness: 0.15, lamp: { role: "head" } }, lampTail: { color: "#a9aeb1", roughness: 0.2, lamp: { role: "tail" } },
  iceGrey: c("#a1b0b7", 0.45), logoRed: c("#e2061c", 0.4), darkText: c("#4c5257", 0.5), signWhite: c("#f3f4f3", 0.45), signPlate: c("#d4d7d7", 0.45), yellow: c("#f0b400", 0.45),
  handleRed: c("#c8101c", 0.45), buttonG: c("#2f8f4a", 0.4), displayG: c("#1c1712", 0.35), displayLit: c("#ff9726", 0.4),
  seam: c("#74797c", 0.6), seamBlack: c("#17191b", 0.6), seamDark: c("#3a3f42", 0.6), crease: c("#bcc1c1", 0.45), bolt: c("#4a4f52", 0.55), stepG: c("#b7bbbb", 0.45), wiperArm: c("#14161a", 0.5),
  under: c("#232527", 0.85), bogieFrame: c("#474b4d", 0.7), wheelDisc: c("#6d6963", 0.55), brakeDisc: c("#77736c", 0.5), tread: c("#55524d", 0.5), springG: c("#33373a", 0.6), damperG: c("#5b6063", 0.5), yawD: c("#8d9496", 0.45), rubberSpring: c("#1b1c1e", 0.9),
  bellows: c("#24272a", 0.8),
};

/** White over the grey skirts, the stripe along every car. */
const bandsOf = (stripe: string): ShinkansenLivery["bands"] => [[0, STRIPE[0], "body"], [STRIPE[0], STRIPE[1], stripe], [STRIPE[1], 9, "body"]];
const lodBands = (stripe: string): ShinkansenLivery["bands"] => [[0, 0.9, "skirtG"], [0.9, STRIPE[0], "body"], [STRIPE[0], STRIPE[1], stripe], [STRIPE[1], 9, "body"]];
const RED: ShinkansenLivery = { title: "DB ICE", number: "9026", palette, bands: bandsOf("stripe"), doors: bandsOf("stripe"), lodSides: lodBands("stripe"), roof: "roofG", skirt: "skirtG" };
const GREEN: ShinkansenLivery = {
  ...RED, title: "Green stripe", number: "9034", endBands: bandsOf("green"), endCarDoorsEach: [bandsOf("green"), bandsOf("stripe")],
  lodSideFields: { end: [{ d: [0, 19.6], bands: lodBands("green") }] },
};

/** What an intermediate car of its own kind changes on the series. */
const middle = (car: CarIce4): Partial<ShinkansenSeries> => ({
  layout: { end: layoutOf(END_CAR), middle: layoutOf(car) }, reshape: (b, end) => reshape(b, end, false),
  fittings: (m, _b, X, at) => carFittings(m, X, at.length, at.trucks, car, false),
  ...(car.kind === "powered" ? { wheelR: POWER_BOGIE.r, wheelbase: 2 * POWER_BOGIE.half, drawBogie: (m, xc) => drawBogieIce4(m, xc, true) } : {}),
});
const POWERED = middle(POWERED_CAR), RESTAURANT = middle(RESTAURANT_CAR);

const series = (kind: NoseKind): ShinkansenSeries => ({
  // 29.106 m end cars and 28.75 m intermediate cars over the couplers, 2.852 m wide, 4.11 m high (the end car's
  // front 3.87 m) (de.wikipedia "DB-Baureihe 412", DB Einsatzmerkblatt)
  endLength: END_LENGTH, midLength: MID_LENGTH, W, Y, S, C, lean, B, A, tiltSection: { wa, wl, roof: ROOF }, reshape: (b, end) => reshape(b, end, true),
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(kind), endCrown: END_CROWN, endCrownStep: 2, bodyStep: 3,
  windows: [[WINDOW_Y[0], WINDOW_Y[1]]], windowW: WINDOW_W, pitch: 2.5, windowFrameMat: "rubberN", windowCornerR: 0.12,
  door: [DOOR_Y[0], DOOR_Y[1], DOOR_GLASS.y[0], DOOR_GLASS.y[1]], doorW: DOOR_W, doorGlassW: DOOR_GLASS.w, noDoorStep: true,
  layout: { end: layoutOf(END_CAR), middle: layoutOf(PANTOGRAPH_CAR) },
  // bogie centres 19.5 m; the trailer bogies (FLEXX Eco: 2.3 m wheelbase, 825 mm wheels), the powered 2.6 m and 920 mm
  bogieCentres: 19.5, wheelR: TRAILER_BOGIE.r, wheelbase: 2 * TRAILER_BOGIE.half, endBogies: END_BOGIES, midBogies: MID_BOGIES, wholeSkirt: true,
  drawBogie: (m, xc) => drawBogieIce4(m, xc, false),
  fittings: (m, _b, X, at) => carFittings(m, X, at.length, at.trucks, at.end ? END_CAR : PANTOGRAPH_CAR, kind.stripe === "green"),
  // the pantograph in the lowered roof of the second car, a long train's second one folded; the restaurant
  // car in the third place, powered cars between
  pantographAt: PANTOGRAPH_D, pantographSeat: WELL.floor, drawPantograph: drawPantographIce4,
  pantographSlots: (n) => (n < 3 ? [] : n < 7 ? [{ k: 1 }] : [{ k: 1 }, { k: n - 2, lowered: true }]),
  middleCarAt: (n, k) => (k === 1 || (n >= 7 && k === n - 2) ? {} : k === 2 ? RESTAURANT : POWERED),
  jointShroudProfile: BELLOWS, ownNumbers: true,
  liveries: { dbIce: RED, greenStripe: GREEN },
  weight: { end: 55, middle: 53 }, power: 825, maxspeed: 250,
});
export const ICE4 = series(NOSE_9026);
const ICE4_GREEN = series(NOSE_9034);
const green = (v?: ParamValues): boolean => v !== undefined && v.livery === "greenStripe";
/** The series drawn for a livery. */
export const ice4Of = (v?: ParamValues): ShinkansenSeries => (green(v) ? ICE4_GREEN : ICE4);
/** The distant model: its section goes down to the skirts' edge, over the bogies; its bellows a plain outline. */
const distant = (s: ShinkansenSeries): ShinkansenSeries => ({
  ...s, B: LOW.B, A: LOW.A, tiltSection: { wa: LOW.wa, wl: LOW.wl, roof: roofOf(C).slice(2) }, reshape: undefined, endCrown: undefined, windows: [[BAND[0], BAND[1]]],
  jointShroudProfile: [[-1.28, 0.5], [1.28, 0.5], [1.28, 3.2], [0.7, 3.7], [-0.7, 3.7], [-1.28, 3.2]],
});
const DISTANT = distant(ICE4), DISTANT_GREEN = distant(ICE4_GREEN);
export const ice4DistantOf = (v?: ParamValues): ShinkansenSeries => (green(v) ? DISTANT_GREEN : DISTANT);
