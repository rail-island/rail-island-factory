// NS DE-I "Blauwe Engel" (Allan, 1953-1955; motor coaches 21 - 50): a single diesel-electric railcar with the
// same streamlined cab at both ends, on the series kit (shinkansen.ts) with its own face (nlDe1Face.ts) and
// car (nlDe1Car.ts). Museum unit 41 in its petrol blue: the noses' orange-red bands end at the cab doors, a
// thin red line runs along the side's foot and dips at the double door; white window frames, a white roof,
// silver skirts between the bogies. 27.05 m over the couplers, 2.78 m wide, 3.45 m high, bogies 18.35 m apart
// with a 3.0 m wheelbase, 57 t, 73 seats (nl.wikipedia "Blauwe Engel", Spoorwegmuseum); the rest measured on
// the photographs in assets/ns-de1/SOURCES.md. See docs/models/netherlands-trains.md.

import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import type { Pt } from "./sliceLoft.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { apron, ARC, BELLY, coupler, COUPLER_Y, CROWN, crownAt, DE1_FACE, FOOT, HALF_W, HIGH_RED, JOIN, LEAN, LOW_RED, REACH, SHOULDER } from "./nlDe1Face.ts";
import { BOGIE, bogie, cabStep, DOOR, DOOR_Y, LINE, roof, sideFittings, skirt, TIPS, WHEEL_R, WHEELBASE, WINDOWS, WINDOW_Y } from "./nlDe1Car.ts";

const LENGTH = TIPS + 2 * REACH;
/** A distance behind the leading tip as the body's d. */
const T = (d: number): number => d - JOIN;
const MID = (DOOR[0] + DOOR[1]) / 2;

const DE1_BLUE: ShinkansenLivery = {
  title: "Blue Angel", number: "41",
  palette: {
    blue: c("#1d5d70", 0.35), blueDark: c("#16414e", 0.45), red: c("#e2482b", 0.35), silver: c("#b0ab9c", 0.5), silverDark: c("#8a8678", 0.6), white: c("#eef0ed", 0.4),
    roofG: c("#dcdfde", 0.45), roofShade: c("#a9adac", 0.5), exhaustPipe: c("#2b2c2e", 0.6), rubber: c("#20282b", 0.6), seam: c("#133844", 0.6), frameLight: c("#c3c8c8", 0.35), emblem: c("#b9bdbe", 0.3),
    glass: { color: "#2c3639", metallic: 0.35, roughness: 0.08, glass: true }, cabGlass: { color: "#2c3639", metallic: 0.35, roughness: 0.08, glass: true },
    lettering: c("#eef0ed", 0.4), blueRing: c("#2a6f80", 0.35), redRing: c("#c43d24", 0.4), lampBulb: { color: "#e8dcae", roughness: 0.2, lamp: { role: "head" } }, lampHead: { color: "#a39f8c", roughness: 0.2, lamp: { role: "head" } }, lampWhite: { color: "#b9bcb6", roughness: 0.2, lamp: { role: "head" } }, lampTail: { color: "#b5857d", roughness: 0.25, lamp: { role: "tail" } },
    couplerRed: c("#c8202a", 0.4), couplerDark: c("#1c1e20", 0.6), couplerGrey: c("#6d716f", 0.6), couplerPale: c("#c4c5bd", 0.5), plate: c("#2f78c0", 0.4), hose: c("#17181a", 0.75),
    under: c("#262625", 0.85), recess: c("#1a1b1b", 0.9), frame: c("#96917f", 0.7), frameEdge: c("#b2ad9c", 0.65), damper: c("#a8a392", 0.6), spring: c("#a19c8b", 0.65), bolt: c("#7c786b", 0.7), guard: c("#7a6047", 0.85), wheel: c("#3a3633", 0.8), steel: c("#6b6763", 0.5),
  },
  bands: [[0, LINE, "red"], [LINE, 3.085, "blue"], [3.085, SHOULDER, "red"], [SHOULDER, 9, "roofG"]],
  front: [[0, LOW_RED, "red"], [LOW_RED, HIGH_RED, "blue"], [HIGH_RED, 9, "red"]],
  // the red bands end with the cab door, on the nose itself
  frontD: 0,
  roof: "roofG", skirt: "under",
};

export const DE1: ShinkansenSeries = {
  endLength: LENGTH, midLength: LENGTH, W: HALF_W, Y: BELLY, S: SHOULDER, C: CROWN, lean: LEAN, B: FOOT, A: FOOT + 0.01, tiltSection: { wa: 1, wl: 1 }, arc: ARC,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: DE1_FACE,
  // the domes still rise behind the faces, over both ends alike
  reshape: (b) => ({
    ...b,
    C: (d) => crownAt(Math.min(d, b.length - d) + JOIN),
    stations: [0, 0.35, 0.8, 1.3, b.length - 1.3, b.length - 0.8, b.length - 0.35, b.length],
  }),
  windows: [WINDOW_Y], windowW: 1.25, pitch: 1.6, windowCornerR: 0.075, windowFrameMat: "white",
  door: DOOR_Y, doorW: DOOR[1] - DOOR[0], doorGlassW: 0.3, doorGlassR: 0.08, noDoorStep: true, wholeSkirt: true,
  layout: {
    end: { doors: [[T(DOOR[0]), T(MID), -1], [T(MID), T(DOOR[1]), 1]], windows: WINDOWS.map(([a, e]): Pt => [T(a), T(e)]) },
    middle: { doors: [], windows: [] },
  },
  endBogies: [T(BOGIE), T(TIPS - BOGIE)], bogieCentres: TIPS - 2 * BOGIE, wheelR: WHEEL_R, wheelbase: WHEELBASE, drawBogie: bogie,
  traction: "diesel", single: true, exhaustInFittings: true, couplerY: COUPLER_Y, ownCabCoupler: true,
  // the number stands high between the last two windows ahead of the double door
  numberAt: [10.35 - TIPS / 2, 2.6, 0.2],
  fittings: (m, b, X) => {
    for (const s of [1, -1] as const) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, b, X, s));
    m.scope("roof", () => roof(m, b, X));
    m.scope("skirt", () => skirt(m, X));
    for (const k of [1, -1]) m.scope(k > 0 ? "front end" : "rear end", () => {
      const N = (d: number): number => (k > 0 ? X(T(d)) : X(T(TIPS - d)));
      m.scope("nose apron", () => apron(m, N));
      m.scope("coupler", () => coupler(m, N));
      m.scope("cab step", () => cabStep(m, N));
    });
  },
  // the skirt and the two aprons in the distant model
  lodEndPatches: [
    { d: [6.45, TIPS - 6.45], hw: 1.3, y: [0.32, FOOT + 0.01], mat: "silver" },
    { d: [0.25, 1.1], hw: 0.95, y: [0.32, FOOT + 0.01], mat: "silver" }, { d: [TIPS - 1.1, TIPS - 0.25], hw: 0.95, y: [0.32, FOOT + 0.01], mat: "silver" },
  ],
  liveries: { blue: DE1_BLUE },
  // 57 t (nl.wikipedia, Spoorwegmuseum)
  weight: { end: 57, middle: 57 }, power: 300, maxspeed: 120,
};
