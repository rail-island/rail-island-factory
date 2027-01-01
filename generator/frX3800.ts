// SNCF X 3800 "Picasso" (Renault, De Dietrich, ANF, 1950-1961; 251 built, X 3801 - X 4051): a single diesel
// railcar on the series kit (shinkansen.ts). Its driver sits in a turret on one side of the roof, over the
// engine, and looks both ways along the car (frX3800Turret.ts); its two ends differ, four windows under the
// turret and three at the saloon end (frX3800Ends.ts); the sides, roof and bogies are in frX3800Car.ts.
//
// The model is X 3817, red below the windows and cream above as preserved by the CFTVA: its right side is on
// photo-p1190507, its sister X 3853's left side on photo-p1190506; the ends are X 3998's and X 4042's.
//
// Figures (fr.wikipedia "X 3800"): 21.851 m over buffers, 3.09 m wide, 3.952 m high over the turret, bogie
// centres 14.201 m, bogie wheelbase 2.6 m, wheels 860 mm, 31.5 t, 250 kW, 120 km/h, 62 seats.
//
// How it was measured: a full camera (position, direction, focal length) fitted to each photograph over points
// known from these figures (buffers, wheels on the rail, the ends, the window heights 1.66 - 2.48 m, the
// paint's edge at 1.62 m, the roof seam at 2.78 m), then each outline traced back onto the car's side. Four
// photographs and the drawing of X 3896 give the same spans within 0.05 m. See docs/models/france-trains.md.

import type { ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { A, B, C, EDGE, FRONT, REACH, S, W, Y } from "./frX3800Ends.ts";
import { TURRET_TOP } from "./frX3800Turret.ts";
import { DOOR_Y, picassoBogie, picassoFittings, platformLeaf, T, T_CAB, T_DOOR, T_FRONT, T_LOUVRE, T_REAR, WIN } from "./frX3800Car.ts";

/** Over the buffers (21.851 m), the body from tip to tip. */
const LENGTH = 21.85;
const TIPS = LENGTH - 2 * REACH;
/** The bogies' centres behind the tip: 14.2 m apart, centred on the body. */
const BOGIES: readonly [number, number] = [(TIPS - 14.2) / 2, (TIPS + 14.2) / 2];

export const X3800: ShinkansenSeries = {
  endLength: LENGTH, midLength: LENGTH, W, Y, S, C, lean: 0.99, B, A,
  // the red sides upright to their foot, uncut over the bogies; the roof turning in with a tight edge to a flat crown
  tiltSection: { wa: 1, wl: 1, roofPower: 2.7 }, wholeSkirt: true, arc: 9, bodyStep: 2.5,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0],
  // the distant model takes the turret end's face; the full one draws its two different ends in the fittings
  cabFace: { ...FRONT, own: () => {} },
  // the turret in the distant model, right of the crown
  lodRoof: { d: [2.2, 4.4], hw: 0.49, y: [C - 0.15, TURRET_TOP - 0.08], mat: "cream", centreZ: 0.95 },
  windows: [WIN], windowW: 1.0, pitch: 1.4, windowCornerR: 0.06,
  door: [DOOR_Y[0], DOOR_Y[1], DOOR_Y[2], DOOR_Y[3]], doorW: 0.75, noDoorStep: true, drawDoor: platformLeaf,
  layout: (() => {
    const [d0, d1] = [T(T_DOOR[0]), T(T_DOOR[1])], mid = (d0 + d1) / 2;
    const windows = [T_CAB, T_LOUVRE, ...T_FRONT, ...T_REAR].map(([a, e]): readonly [number, number] => [T(a), T(e)]);
    const doors: Array<readonly [number, number, number]> = [[d0, mid, -1], [mid, d1, 1]];
    return { end: { doors, windows }, middle: { doors, windows } };
  })(),
  ownNumbers: true,
  endBogies: [BOGIES[0], BOGIES[1]], drawBogie: picassoBogie,
  bogieCentres: 14.2, wheelR: 0.43, wheelbase: 2.6, traction: "diesel", single: true, endCoupler: "buffers", bufferBeam: false, ownCabCoupler: true, exhaustInFittings: true,
  fittings: (m, b, X, car) => picassoFittings(m, b, X, car.trucks),
  liveries: {
    redCream: {
      title: "Red and cream", number: "X 3817",
      palette: {
        red: c("#c6262a", 0.45), redDark: c("#8f1d20", 0.55), cream: c("#ebe2c0", 0.5), roofG: c("#e5dbb8", 0.55), skirtG: c("#2a2c2f", 0.8),
        seam: c("#b8ae8c", 0.6), joint: c("#4a3f36", 0.8), recess: c("#3b1416", 0.9), tread: c("#a7a8a5", 0.6), louvre: c("#2d2e30", 0.8), roofBox: c("#77756a", 0.6),
        sash: c("#c4c5c0", 0.4), frosted: c("#b9cdd0", 0.5), chrome: { color: "#d4d7da", metallic: 0.8, roughness: 0.2 }, wiper: c("#b3ac98", 0.5),
        vent: c("#e2d9b6", 0.55), horn: c("#d9cfa9", 0.5), exhaustPipe: c("#202124", 0.7), fanCowl: c("#3b3c3c", 0.7),
        bufferHead: c("#303234", 0.6), bufferIron: c("#3b3d40", 0.65), lettering: c("#f0ece0", 0.5), faceInk: c("#2a2c30", 0.5),
        lampTail: { color: "#dcd3ce", roughness: 0.25, lamp: { role: "tail" } },
        gear: c("#4b443d", 0.85), gearDark: c("#2e2b28", 0.85), plank: c("#7d7468", 0.8), tyre: c("#6a5f55", 0.6), wheelFace: c("#5c4e42", 0.75),
      },
      bands: [[0, EDGE, "red"], [EDGE, 9, "cream"]], roof: "roofG", skirt: "red",
    },
  },
  // 31.5 t, 250 kW, 120 km/h (fr.wikipedia)
  weight: { end: 31.5, middle: 31.5 }, power: 250, maxspeed: 120,
};
