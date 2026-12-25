// The NS ICNG (Intercity Nieuwe Generatie, Alstom Coradia Stream, in service from 2023): five- and
// eight-car units on Jacobs bogies, drawn on the series kit (shinkansen.ts) with the class's own cab
// (nlIcngFace.ts) and car sides, roof and bogies (nlIcngCar.ts): NS's domestic scheme (yellow, the blue
// window band rising and darkening to black round the cab, a yellow line and a blue cantrail panel under
// the grey roof, yellow doors between blue posts), one wide swing-plug door a side on every car but the
// one ahead of the coupled joint (two), the dark skirt arched over the bogies.
// Measured with cameras fitted to the photographs in assets/ns-icng/ (SOURCES.md) and the published figures
// (nl.wikipedia "Intercity Nieuwe Generatie": 110 m over five cars, 164.9 m over eight, 198.7 / 285.7 t,
// 2,545 / 3,390 kW, 200 km/h; Jacobs cars 18.3 m, the cars with an own bogie at the coupled joint
// 21.4 m, so the end cars 24.45 m). Registered in nlUnits.ts. See docs/models/netherlands-trains.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { CROWN, FOOT, HEM, ICNG_FACE, JOIN, NUMBER, SIDE_TOP } from "./nlIcngFace.ts";
import {
  DOOR_W, END_BOGIE, END_DOORS, END_HIGH, END_LOW, FIRST_CLASS, GAP, LEVEL, MIDDLE_LENGTH, ONE_DOOR, TWO_DOOR, WHEELBASE, WHEEL_R, doorSigns, endWalls, icngBody, jointBogie, loneAxle, motorBogie, roof,
  sidePaint, turnedLayout, underfloor, type MiddleLayout,
} from "./nlIcngCar.ts";

/** The door signs in the kit's terms, for a leaf sliding toward the car's middle or away from it. */
const signsOf = (bicycle: boolean) => [true, false].flatMap((inner) => doorSigns(bicycle).map((q) => ({ inner, ...q })));

/** NS's domestic scheme on the ICNG ("Wesp") as 3114 and 3146 show it. */
const ICNG_YELLOW_BLUE: ShinkansenLivery = {
  title: "NS yellow, blue", number: NUMBER,
  palette: {
    // NS blue as the photographs show it in daylight (NS's own #003082 reads darker than any of them)
    yellow: c("#ffb90f", 0.35), blue: c("#2043a8", 0.35), logo: c("#1c3796", 0.4), black: c("#17191c", 0.3), fade1: c("#1a2140", 0.3), fade2: c("#1d2c66", 0.3), fade3: c("#1f388a", 0.35),
    lettering: c("#d9dcdc", 0.5), skirtG: c("#3f474d", 0.6), roofG: c("#656c70", 0.6), rubber: c("#1b1d20", 0.6), recess: c("#101113", 0.9), bead: c("#54595d", 0.4),
    seamYellow: c("#8a6410", 0.6), wellYellow: c("#d99a0a", 0.5), seamDark: c("#33383b", 0.7), signWhite: c("#f6f6f3", 0.4), signBlue: c("#2f6fc4", 0.4),
    lampCover: c("#25282b", 0.12), lampLens: c("#666d71", 0.15), chrome: c("#c3c8cb", 0.25), displayLit: c("#ff9a2a", 0.3),
    display: { color: "#1b1d1f", metallic: 0.2, roughness: 0.15, glass: true }, wiperArm: c("#6a7074", 0.6), plough: c("#2f3438", 0.75), roller: c("#3b4044", 0.55),
    couplerGrey: c("#83898c", 0.45), couplerPlate: c("#a4aaac", 0.4), couplerDark: c("#43494d", 0.6), couplerRed: c("#c23327", 0.5), handrail: c("#dfe2e2", 0.3), stepGrey: c("#c9cbc7", 0.5),
    equip: c("#7c8387", 0.6), equipLight: c("#969da0", 0.55), equipDark: c("#454b4f", 0.7), mesh: c("#3d4346", 0.8), insulator: c("#d5d3cb", 0.45), cable: c("#1a1b1d", 0.7),
    bogie: c("#566065", 0.65), bogieLight: c("#6c767a", 0.6), bogieDark: c("#3c4347", 0.7), damper: c("#76848a", 0.5), airbag: c("#2a2b2c", 0.8), hose: c("#b9a78c", 0.6),
  },
  bands: [[0, LEVEL.skirt, "skirtG"], [LEVEL.skirt, LEVEL.blue, "yellow"], [LEVEL.blue, LEVEL.line, "blue"], [LEVEL.line, 9, "yellow"]],
  doors: [[0, LEVEL.skirt, "skirtG"], [LEVEL.skirt, 9, "yellow"]],
  roof: "roofG", skirt: "skirtG",
  leafShapes: signsOf(false), endCarLeafShapes: signsOf(true),
};

const back = (from: number, spans: readonly Pt[]): Array<readonly [number, number]> => spans.map(([a, e]) => [a - from, e - from] as const);
const doorsOf = (from: number, ds: readonly number[]): Array<readonly [number, number, number]> => ds.map((d) => [d - from, d + DOOR_W - from, 1] as const);
const sorted = (spans: Array<readonly [number, number]>) => spans.sort((p, q) => p[0] - q[0]);
const middleOf = (l: MiddleLayout) => ({ doors: doorsOf(GAP, l.doors), windows: sorted(back(GAP, [...l.low, ...l.high])), rows: [back(GAP, l.low), back(GAP, l.high)] });
const END = { doors: doorsOf(JOIN, END_DOORS), windows: sorted(back(JOIN, [...END_LOW, ...END_HIGH])), rows: [back(JOIN, END_LOW), back(JOIN, END_HIGH)] };

const fittingsOf = (l: MiddleLayout, pantograph: boolean) => (m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: { end: boolean }): void => {
  for (const s of [1, -1]) m.scope(s > 0 ? "right paint" : "left paint", () => sidePaint(m, b, X, s, car.end ? undefined : l));
  m.scope("roof", () => roof(m, b, X, car.end, pantograph));
  m.scope("underfloor", () => underfloor(m, X, car.end));
  m.scope("end walls", () => endWalls(m, b, X, car.end));
};
/** The destination displays in the yellow line, y 2.84 - 3.13. */
const display = (from: number, d: Pt) => [{ d: [d[0] - from, d[1] - from] as [number, number], y: [2.84, 3.13] as [number, number], kind: "panel" as const, mat: "black", screen: "display" }];
/** An intermediate car's own fields: its doors, windows, displays, signs and roof. */
const carOf = (l: MiddleLayout, pantograph: boolean): Partial<ShinkansenSeries> => ({
  layout: { end: END, middle: middleOf(l) }, sidePanels: { end: display(0, [13.92, 15.27]), middle: display(GAP, l.display) }, fittings: fittingsOf(l, pantograph),
  // the small number clear of the door
  numberAt: [l.doors.length > 1 ? 5.0 : 3.2, 0.72, 0.075],
});

export const ICNG: ShinkansenSeries = {
  // end cars 24.45 m from the coupler to the joint, intermediate cars 19.85 m (between the 18.3 m Jacobs cars and the
  // 21.4 m cars at the coupled joint: 108.5 m over five cars, 168.0 m over eight); 2.84 m wide, the roof 3.96 m high
  endLength: 24.45, midLength: MIDDLE_LENGTH, W: 1.42, Y: HEM + 0.04, S: SIDE_TOP, C: CROWN, lean: 1.405 / 1.42, B: FOOT, A: HEM + 0.025, tiltSection: { wa: 1.412 / 1.42, wl: 1.34 / 1.42 },
  wholeSkirt: true, reshape: icngBody,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: ICNG_FACE,
  // tall windows, sills 0.3 m higher near the bogies; the door's window 0.79 m wide, rounded
  windows: [[1.53, 2.66], [1.86, 2.66]], windowCornerR: 0.1, windowW: 1.8, pitch: 2.5, door: [0.77, 3.09, 1.725, 2.735], doorW: DOOR_W, doorGlassW: 0.75, doorGlassR: 0.11,
  ...carOf(TWO_DOOR, true), layout: { end: END, middle: middleOf(TWO_DOOR) },
  // Jacobs bogies under the joints, the end car's motor bogie 5.19 m behind the tip
  jacobs: true, endBogies: [END_BOGIE - JOIN, 0], bogieCentres: 19.0, wheelR: WHEEL_R, wheelbase: WHEELBASE, drawBogie: motorBogie, drawJacobsBogie: jointBogie, drawLoneAxle: loneAxle,
  // the car's number small on the skirt
  numberAt: [5.0, 0.72, 0.075],
  // the single-arm pantograph near an intermediate car's end (on the real unit over the coupled joint's own bogie)
  pantographAt: 2.0,
  lodRoof: { d: [6.12, 17.3], hw: 0.85, y: [CROWN - 0.1, 4.26], mat: "equip" },
  // the two cars at the coupled joint, their first class toward it, the pantograph over it; the others Jacobs cars (six
  // doors a side over five cars and nine over eight, as published)
  middleCarAt: (n, k) => (k === 1 ? carOf(TWO_DOOR, false) : k === 2 ? carOf(FIRST_CLASS, true) : carOf(turnedLayout(ONE_DOOR), k === n - 3)),
  cars: [5, 8],
  liveries: { yellowBlue: ICNG_YELLOW_BLUE },
  // 198.7 t over five cars and 285.7 t over eight (ERATV); 2,545 / 3,390 kW, here 460 kW a car (2,300 / 3,680 kW)
  weight: { end: 56, middle: 29 }, power: 460, maxspeed: 200,
};
