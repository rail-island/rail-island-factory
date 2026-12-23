// The E4 series Shinkansen (JR East, 1997 - 2021), the double-deck "Max", on the series kit's cars
// (shinkansen.ts): the nose of shinkansenE4Nose.ts, the skirts, doors, end sections and pantograph of
// shinkansenE4Car.ts, the paint and the layout here. Matched to the photographs in
// assets/shinkansen-e4/ (SOURCES.md). See docs/models/shinkansen.md, "The E4 Max".
//
// Heights over the rail; d behind the body's front end (11.5 m behind the tip on an end car, the
// coupling gap behind the joint on an intermediate one).

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawNose, JOIN, NOSE_BOGIE } from "./shinkansenE4Nose.ts";
import { BANDS, type CarPlan, crossedPantograph, DECKS, DOOR, drawBogie, drawCarFittings, drawDoor, END, MID } from "./shinkansenE4Car.ts";

const { W, Y, S, C, lean, A } = BODY;
/** The body's underside, over the bogies; the skirts hang from it. */
const FLOOR = 0.86;

/** The pink line of the livery from 2014: also how the fittings tell the liveries apart. */
const PINK = "#f2949a";
const isPink = (m: MeshBuilder): boolean => m.materials()["line"]?.color === PINK;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * joint, all of it a hole) and the car's fittings draw the nose. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.4, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[FLOOR, JOIN], [C, JOIN]], corner: [[FLOOR, 0.5], [C, 0.5]], rows: [FLOOR, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.8, y: [2.53, 2.95] },
  lodBands: [[0, 1.03, "blue"], [1.03, 1.14, "line"], [1.14, 9, "white"]],
  lod: {
    profile: [[0.3, 0.9], [1.08, 0], [1.6, 0.7], [2.15, 2.5], [2.5, 3.6], [3.3, 5.7], [C, 10.6]],
    corner: [[0.3, 0.9], [1.6, 0.75], [2.5, 0.8], [C, 1.2]], cornerDepth: [[0.3, 2.4], [1.08, 2.3], [2.15, 1.6], [3.3, 2.2], [C, 0.3]],
    rows: [0.3, 1.08, 1.6, 2.15, 2.5, 3.3, C],
  },
};

const pane = (color: string, roughness = 0.08): MaterialSpec => ({ color, metallic: 0.35, roughness, glass: true });
const palette = (stripe: string): Record<string, MaterialSpec> => ({
  white: c("#e9ebec", 0.3), blue: c("#22327a", 0.35), line: c(stripe, 0.4), roofG: c("#e2e4e5", 0.45), skirtG: c("#22327a", 0.45),
  cabGlass: pane("#1b2227"), paneFrame: c("#23262b", 0.4), glass: pane("#2c3439", 0.1),
  lampLens: c("#4a4a44", 0.12), lampRim: c("#aeb3b7", 0.35), lampBowl: c("#c9c2ab", 0.15), lampHead: { color: "#fbf3d8", roughness: 0.12, lamp: { role: "head" } },
  seam: c("#1a2660", 0.6), coverSeam: c("#7d8287", 0.6), slot: c("#15181c", 0.7), under: c("#26282b", 0.85), louvre: c("#545d7c", 0.6), vent: c("#9ba0a5", 0.6),
  greenMark: c("#3dbb47", 0.45), mullion: c("#7f858a", 0.4), doorFrame: c("#b9bec3", 0.3), rail: c("#33373b", 0.4), wiper: c("#1b1d20", 0.5), rim: c("#b5b0a6", 0.5),
  setNumber: c("#e8ecee", 0.5), numberWhite: c("#e8ecee", 0.5), lettering: c("#20242c"), sign: c("#c4544f", 0.5), signText: c("#e2583f", 0.5), display: c("#23262a", 0.2),
  ibis: c("#ee9aa2", 0.45), ibisTip: c("#f8dfe0", 0.45), ibisDark: c("#b5737d", 0.45), ibisHead: c("#d3261f", 0.45), beak: c("#1c2136", 0.45), maxShade: c("#eeb3b6", 0.5), logoBlue: c("#2440a5", 0.4), logoRed: c("#c5222b", 0.4),
});
const SIDES = BANDS.map((q): [number, number, string] => [q[0], q[1], q[2]]);
const livery = (title: string, stripe: string): ShinkansenLivery => ({ title, palette: palette(stripe), bands: SIDES, roof: "roofG", skirt: "blue", number: "" });

// ---------------------------------------------------------------------------
// the cars

const REAR: Pt = [END - 3.95 - DOOR.w - 0.01, END - 3.96];
const MID_DOORS: readonly Pt[] = [[3.96, 3.96 + DOOR.w], [MID - 3.96 - DOOR.w, MID - 3.96]];
const E453_ROW: readonly Pt[] = [[0.51, 2.05], [2.42, 3.98], [4.38, 5.95], [6.36, 6.97]];
const E444_UP: readonly Pt[] = [[0.6, 2.42], [2.9, 4.74], [5.2, 5.9]], E444_LOW: readonly Pt[] = [[0.44, 1.02], [1.4, 2.95], [3.34, 4.93]];
const MID_ROW: readonly Pt[] = [[6.96, 8.55], [8.92, 10.51], [10.9, 12.5], [12.87, 14.48], [14.86, 16.46], [16.85, 17.46]];
const layoutOf = (doors: readonly Pt[], low: readonly Pt[], up: readonly Pt[], L: number): SeriesLayout => ({ doors: doors.map((d): readonly [number, number, number] => [d[0], d[1], (d[0] + d[1]) / 2 < L / 2 ? -1 : 1]), windows: low, rows: [low, up] });
const LEAD = layoutOf([REAR], E453_ROW, E453_ROW, END), TAIL = layoutOf([REAR], E444_LOW, E444_UP, END);

// The eight cars, 1 to 8 from the Tokyo end. Numbers from photographs: set P13 (E453-113, E455-113, E456-113,
// E458-13, E455-13, E444-13) and the numbers its class rule gives the two cars between them.
type Fittings = NonNullable<ShinkansenSeries["fittings"]>;
type Own = Partial<CarPlan> & { rear: CarPlan["rear"]; number: string; place: number };
const car = (o: Own): CarPlan => ({ doors: MID_DOORS, rows: [MID_ROW, MID_ROW], ...o });
const E453: CarPlan = { doors: [REAR], rows: [E453_ROW, E453_ROW], rear: "blank", number: "-", place: 1 };
const E444: CarPlan = { doors: [REAR], rows: [E444_LOW, E444_UP], rear: "one window", number: "-", place: 8, green: 7.3 };
const MIDDLES: readonly CarPlan[] = [
  car({ front: "toilets", rear: "hatch", grille: true, number: "E455-1", place: 2 }),
  car({ front: "louvred hatch", rear: "hatch", grille: true, number: "E456-1", place: 3 }),
  car({ front: "blank", rear: "windows", vent: true, number: "E458-", place: 4 }),
  car({ front: "blank", rear: "blank", number: "E459-2", place: 5 }),
  car({ front: "toilets", rear: "hatch", grille: true, vent: true, number: "E455-", place: 6 }),
  car({ front: "louvred hatch", rear: "hatch", grille: true, number: "E446-", place: 7 }),
];
const setNo = (m: MeshBuilder): string => (isPink(m) ? "13" : "3");
const numbered = (p: CarPlan, m: MeshBuilder): CarPlan => { const no = setNo(m); return { ...p, number: p.number + (/\d$/.test(p.number) && no.length < 2 ? "0" + no : no) }; };
const middle = (i: number): Fittings => (m, b, X, k) => drawCarFittings(m, b, X, k, numbered(MIDDLES[i]!, m));
const ends: Fittings = (m, b, X, k) => {
  const pink = isPink(m), no = setNo(m);
  drawNose(m, (d) => X(d - JOIN), `P${no}`, k.rearEndCar === true);
  if (k.rearEndCar) drawCarFittings(m, b, X, k, { ...E444, number: `E444-${no}` });
  else drawCarFittings(m, b, X, k, { ...E453, number: `E453-1${pink ? no : "0" + no}`, logo: pink ? "ibis" : "max" });
};

/** Which of the six intermediate cars (by index) run in a train of n: the two pantograph cars from five cars up. */
const FORMATION: Record<number, readonly number[]> = { 3: [2], 4: [0, 2], 5: [2, 1, 4], 6: [0, 2, 3, 4], 7: [0, 2, 3, 4, 5], 8: [0, 1, 2, 3, 4, 5] };
const PANTOGRAPHS: readonly number[] = [2, 4];
const lone = middle(4);

export const E4: ShinkansenSeries = {
  // 25.7 m end cars (11.5 m of nose), 25.0 m intermediate cars, 4.485 m high (ja.wikipedia)
  endLength: 25.7, midLength: 25.0, W, Y, S, C, lean, B: FLOOR, A, arc: BODY.arc, tiltSection: { wa: 0.976, wl: 0.95, roofPower: BODY.power }, wholeSkirt: true,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  windows: DECKS.map((d): readonly [number, number] => [d[0], d[1]]), windowW: 1.59, pitch: 1.97, windowCornerR: 0.11, windowFrameMat: "paneFrame",
  door: [DOOR.y[0], DOOR.y[1], DOOR.glass[0], DOOR.glass[1]], doorW: DOOR.w, doorGlassW: DOOR.glassW, drawDoor,
  layout: { end: LEAD, middle: layoutOf(MID_DOORS, MID_ROW, MID_ROW, MID) }, rearEnd: { layout: TAIL },
  // 17.5 m bogie centres; the end car's rear bogie 3.0 m from its inner end, the leading one under the nose
  bogieCentres: 17.5, wheelR: 0.455, wheelbase: 2.5, endBogies: [NOSE_BOGIE - JOIN, 10.86], midBogies: [3.95, 21.45], drawBogie,
  fittings: (m, b, X, k) => (k.end ? ends : lone)(m, b, X, k),
  middleCarAt: (n, k) => { const f = middle(FORMATION[n]![k - 1]!); return { fittings: f }; },
  // over the front bogie of cars 4 and 6
  pantographAt: 3.95, pantographCars: (n) => FORMATION[n]?.flatMap((i, k) => (PANTOGRAPHS.includes(i) ? [k + 1] : [])), drawPantograph: crossedPantograph,
  liveries: { max: livery("E4 Max", "#efb51c"), toki: livery("Toki", PINK) },
  weight: { end: 52, middle: 50 }, power: 840, maxspeed: 240,
};
