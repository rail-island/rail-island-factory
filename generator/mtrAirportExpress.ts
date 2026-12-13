// The MTR Airport Express train, the Adtranz-CAF electric unit of Hong Kong's Lantau Airport
// Railway (built 1996-1997 at Beasain, in service since 1998), on the series kit (shinkansen.ts)
// with its own cab face (seriesCab.ts). One design `proc-vehicle-mtr-airport-express`: the E car
// with the driving cab (a motor car with the pantograph, the default), an intermediate passenger
// car, or the whole train (4 .. 8 cars; the line runs eight, seven until 2005).
//
// Published figures (assets/mtr-airport-express/SOURCES.md): the E car 24.6 m and the intermediate
// cars 22.5 m long (184.2 m for eight), 3,096 mm wide, 3.7 m high without the pantograph, platforms
// 1.25 m; 1,500 V DC overhead, the pantograph on the E car and the H car; 24 traction motors of
// 265 kW (6.36 MW) in six motor cars; 140 km/h, 135 km/h in service. Two doors a side on the
// passenger cars. The glass-fibre cab bonnet: a rounded blue bumper, the red band with the MTR
// emblem between the lamp clusters, the dark mask holding three windscreen panes (the outer two
// wrapping round the corners) raked back to the dark roof cap. The livery is the current one: deep
// blue upper body and cab, the windows in it, a white line and a teal stripe under them, the light
// silver lower body; the white and teal chevrons where the cab's blue ends.
// See docs/models/mtr-airport-express.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import type { MaterialSpec } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";

/** Lengths over the couplers: the E car and an intermediate car (184.2 m for eight). */
export const AEL_END_LENGTH = 24.6;
export const AEL_MID_LENGTH = 22.5;
/** Where the cab bonnet meets the body's own section, behind the tip. */
const JOIN = 2.2;
/** Body bottom, skirt top, belly, shoulder and crown (3.7 m); half width (3,096 mm drawn 3.08 m). */
const [B, A, Y, S, C] = [0.5, 0.95, 1.0, 3.25, 3.7];
export const AEL_W = 1.535;

/** The windows' sill and head; the stripes under them. */
export const AEL_WINDOWS: readonly [number, number] = [1.74, 2.66];
const SILVER_TOP = 1.4;
const TEAL_TOP = 1.6;
const WHITE_TOP = 1.67;

/** Face heights: the bumper's lip, the red band, the windscreen's foot and head, the mask's top. */
const LIP = 1.08;
const BAND: readonly [number, number] = [1.1, 1.48];
const SCREEN: readonly [number, number] = [1.62, 3.02];
const MASK_TOP = 3.28;

/**
 * The centre line [y, d]: the bumper rounding out to its front 0.85 m up, its lip, the red band
 * leaning back a little, then the mask and windscreen raked about 25 degrees to the roof cap, which
 * curves over to the crown 2.2 m behind the tip (photo-e101, photo-k411 side on).
 */
export const AEL_PROFILE: Pt[] = [
  [B, 0.26], [0.6, 0.12], [0.72, 0.04], [0.85, 0], [0.98, 0.02], [LIP, 0.08], [BAND[0], 0.14], [1.3, 0.18], [BAND[1], 0.22], [SCREEN[0], 0.27],
  [2.0, 0.44], [2.5, 0.66], [SCREEN[1], 0.9], [MASK_TOP, 1.06], [3.45, 1.32], [3.58, 1.62], [3.66, 1.92], [C, JOIN],
];
const ROWS = [...new Set([...AEL_PROFILE.map(([y]) => y), 0.9, 1.2, 1.4, 1.55, 1.7, 2.3, 2.8, 2.95])].sort((a, b) => a - b);

const mirror = (half: Pt[]): Pt[] => [...half, ...half.slice(1, -1).reverse().map(([l, y]): Pt => [-l, y])];
const flip = (pts: readonly Pt[]): Pt[] => pts.map(([l, y]): Pt => [-l, y]).reverse();
const rect = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];
/** A disc, [lat, y]. */
const disc = (cl: number, cy: number, r: number, n = 14): Pt[] => Array.from({ length: n }, (_, i): Pt => [Math.round((cl + r * Math.cos((2 * Math.PI * i) / n)) * 1e4) / 1e4, Math.round((cy + r * Math.sin((2 * Math.PI * i) / n)) * 1e4) / 1e4]);

/** The dark mask round the windscreens, head-on (right half): from over the red band to the roof cap, narrowing a little to the top. */
const MASK: Pt[] = mirror([[0, BAND[1] + 0.04], [1.3, BAND[1] + 0.04], [1.36, 1.7], [1.34, 2.6], [1.26, 3.1], [1.12, MASK_TOP], [0, MASK_TOP]]);
/** The lamp clusters at the ends of the red band: a dark housing, the head lamp inboard and the red tail lamp outboard. */
const LAMP_BOX: Pt[] = rect(0.72, 1.36, BAND[0] + 0.02, BAND[1] - 0.02);

export const AEL_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: 1.2, first: 6.0, roofFrom: S, reach: 0.12, cols: [6, 4, 1, 1], tolerance: 0.02, bulge: 0.08, wrap: true,
  profile: AEL_PROFILE,
  corner: [[B, 0.55], [LIP, 0.5], [BAND[1], 0.45], [SCREEN[1], 0.5], [MASK_TOP, 0.5], [3.45, 0.45], [3.58, 0.32], [3.66, 0.18], [C, 0.08]],
  cornerRatio: [[B, 1.6], [LIP, 1.5], [BAND[1], 1.4], [SCREEN[1], 1.5], [MASK_TOP, 1.4], [3.58, 1.2], [C, 1.0]],
  // the corners reach the full width ahead of the join at every height (no wall left standing at the join)
  rows: ROWS,
  // the bonnet blue below the mask, the red band across it; the mask, glass and lamps are fields
  bands: () => [[0, BAND[0], "blue"], [BAND[0], BAND[1], "red"], [BAND[1], 9, "blue"]],
  lodBands: [[0, BAND[0], "blue"], [BAND[0], BAND[1], "red"], [BAND[1], 9, "cabMask"]],
  paint: [],
  fields: [
    { mat: "cabMask", pts: MASK },
    // the centre pane and the two side panes wrapping round the corners, black pillars between them
    { mat: "screen", pts: rect(-0.52, 0.52, SCREEN[0], SCREEN[1]) },
    { mat: "screen", pts: [[0.66, SCREEN[0]], [1.28, SCREEN[0]], [1.27, 2.6], [1.2, SCREEN[1] - 0.04], [0.66, SCREEN[1] - 0.04]] },
    { mat: "screen", pts: flip([[0.66, SCREEN[0]], [1.28, SCREEN[0]], [1.27, 2.6], [1.2, SCREEN[1] - 0.04], [0.66, SCREEN[1] - 0.04]]) },
    { mat: "lampBox", pts: LAMP_BOX }, { mat: "lampBox", pts: flip(LAMP_BOX) },
  ],
  decals: [
    // the MTR emblem: a white disc on the red band (its red symbol drawn as two strokes)
    { mat: "white", pts: disc(0, 1.29, 0.15), fine: 2 },
    { mat: "red", pts: rect(-0.02, 0.02, 1.18, 1.4), fine: 2 },
    { mat: "red", pts: rect(-0.1, 0.1, 1.27, 1.31), fine: 2 },
    // the white destination board halfway up the centre pane (photo-e101)
    { mat: "display", pts: rect(-0.4, 0.4, 2.2, 2.44), fine: 2 },
    // a wiper on each side pane, parked upright along its inner edge by the pillar: the blade and
    // its arm as one dark strip over most of the pane's height (photo-e101)
    { mat: "wiper", pts: rect(0.72, 0.76, 1.7, 2.92), fine: 2 },
    { mat: "wiper", pts: rect(-0.76, -0.72, 1.7, 2.92), fine: 2 },
  ],
  panes: [],
  lodGlass: { hw: 1.2, y: [SCREEN[0], SCREEN[1]] },
  lamps: [[0.9, 1.29, 0.1, "lampHead"], [-0.9, 1.29, 0.1, "lampHead"], [1.2, 1.29, 0.08, "lampRed"], [-1.2, 1.29, 0.08, "lampRed"]],
};

/** The light blue glass of every window, the windscreens included. */
const AEL_GLASS: MaterialSpec = { color: "#86aac4", metallic: 0.3, roughness: 0.08, glass: true };

/** Where the cab's blue ends on the E car's side, behind the tip, and the chevrons there. */
const BLUE_END = 6.2;
const AEL_LIVERY: ShinkansenLivery = {
  title: "Airport Express", number: "E101",
  palette: {
    blue: c("#1f63c4", 0.3), silver: c("#d7dbdc", 0.35), teal: c("#11a39a", 0.35), white: c("#f2f3f1", 0.35), red: c("#b5172b", 0.35),
    roofG: c("#3b3f45", 0.6), skirtG: c("#3a3d41", 0.7), cabMask: c("#15181c", 0.25),
    // light blue glass in the windscreens and the side windows (photo-e101)
    screen: AEL_GLASS, glass: AEL_GLASS,
    lampBox: c("#202328", 0.3), display: c("#e8ebe8", 0.4), wiper: c("#0d0f11", 0.5),
  },
  bands: [[0, SILVER_TOP, "silver"], [SILVER_TOP, TEAL_TOP, "teal"], [TEAL_TOP, WHITE_TOP, "white"], [WHITE_TOP, 9, "blue"]],
  roof: "roofG", skirt: "skirtG",
  endSweeps: [
    // the cab all blue, its back edge leaning forward at the foot (the chevrons' front)
    { mat: "blue", front: [[0, -9], [WHITE_TOP, -9]], back: [[0, BLUE_END - 0.6], [1.0, BLUE_END - 0.4], [WHITE_TOP, BLUE_END + 0.7]] },
    // the chevrons fanning back from the cab's blue: a teal wedge and two white lines over it
    { mat: "teal", front: [[0.95, BLUE_END - 0.42], [1.3, BLUE_END], [TEAL_TOP, BLUE_END + 0.55]], back: [[0.95, BLUE_END - 0.3], [1.3, BLUE_END + 0.9], [TEAL_TOP, BLUE_END + 1.4]], top: TEAL_TOP },
    { mat: "white", front: [[1.05, BLUE_END - 0.25], [1.5, BLUE_END + 0.6]], back: [[1.05, BLUE_END - 0.15], [1.5, BLUE_END + 0.85]], top: 1.5 },
    { mat: "white", front: [[1.2, BLUE_END + 0.1], [1.56, BLUE_END + 0.85]], back: [[1.2, BLUE_END + 0.25], [1.56, BLUE_END + 1.1]], top: 1.56 },
  ],
};

export const MTR_AIRPORT_EXPRESS: ShinkansenSeries = {
  endLength: AEL_END_LENGTH, midLength: AEL_MID_LENGTH, W: AEL_W, Y, S, C, lean: 0.97, B, A,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: AEL_FACE,
  // large windows with narrow blue pillars; two double doors a side, a narrow window in each leaf
  windows: [AEL_WINDOWS], windowW: 1.45, pitch: 1.62, door: [1.15, 3.0, 1.8, 2.66], doorW: 1.3, doorCount: 2, doorGlassW: 0.26, doorGlassPair: 0.62,
  // the crew door right behind the bonnet (d behind the tip), its tall window
  sidePanels: { end: [{ d: [2.4, 3.15], y: [1.15, 3.05], kind: "seam" }, { d: [2.52, 3.03], y: [1.8, 2.85], kind: "window" }] },
  bogieCentres: 15.9, wheelR: 0.43, wheelbase: 2.5, cars: [4, 7, 8],
  // the E car raises its pantograph near its inner end
  endPantograph: true, pantographD: 20.6,
  liveries: { airportExpress: AEL_LIVERY },
  // weights estimated (none published); 6.36 MW from six motor cars of eight, given as each car's share
  weight: { end: 46, middle: 41 }, power: 795, maxspeed: 135,
};

const P = seriesParams(MTR_AIRPORT_EXPRESS);

// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function mtrAirportExpress(v?: ParamValues): MeshBuilder { return buildSeries(MTR_AIRPORT_EXPRESS, P, v); }
export function mtrAirportExpressLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(MTR_AIRPORT_EXPRESS, P, v); }

export const MTR_AIRPORT_EXPRESS_DESIGNS: ProceduralDesign[] = [
  seriesDesign("proc-vehicle-mtr-airport-express", "MTR Airport Express", MTR_AIRPORT_EXPRESS, P, mtrAirportExpress, mtrAirportExpressLod, "mtr-airport-express", "uic"),
];
