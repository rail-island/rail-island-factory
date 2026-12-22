// The TGV, the French high-speed train: one design `veh-tgv` whose `unit`
// picks the power car with its nose at +X (the default) or the articulated
// trailer set, `cars` the set's length (1 .. 6 cars) and `livery` the TGV
// Sud-Est (PSE) in its original orange, white and grey, or the TGV Atlantique
// in silver and blue. A train is power car, trailer set and power car turned.
//
// Drawn from the photographs in assets/tgv (SOURCES.md): the power car's shell -
// nose, windscreen, sides' paint, hoods - is tgvFace.ts's; this module lays the
// body behind it, the trailers, the running gear, the train and the distant
// models. Bogies stand where vlakosimdb's drawings have them (TGV_MAPS maps
// their columns). The power car follows the livery on the roof (the PSE's hood
// steps up behind the cab, the Atlantique's runs on from it) and in its paint.
//
// The trailer set is articulated: end coach, intermediate coaches and the end
// coach turned, each car a section (tramKit.ts articulate), one Jacobs bogie
// under each joint carrying the cars on either side (MeshCore.bogie), the end
// coaches on their own bogie by the power car. A set of one car is an end coach
// on its own bogie at both ends. Lengths are the published ones: power car
// 22.15 m over couplers, end coach 21.845 m from its coupler to the joint,
// intermediate coach 18.7 m between joints; widths 2.814 m and 2.904 m, heights
// 4.10 m and 3.42 m. See docs/models/foreign-units.md.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties } from "./design.ts";
import { coil } from "./cd163.ts";
import { Coach, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { centreCoupler, EMU_CATALOG, enumParam, pantograph } from "./emuParts.ts";
import { bOf, roofBox, unitBogie, type SideMap } from "./unitParts.ts";
import {
  boxPoly, drawNose, hood, hoodSkin, NOSE, NOSE_LIP, POWER_SHELL, powerSkin, shellHalf, sideLine, sidePaint, sideText, TGV_FACES, TGV_NUMBERS,
  type SideSkin, type TgvPaint,
} from "./tgvFace.ts";
import { cabFaceLod, edgeAt } from "./seriesCab.ts";
import type { Vec3 } from "./meshCore.ts";
import { articulate } from "./tramKit.ts";
import { type LodPart, type LodSections } from "./lodKit.ts";
import { bogieParts, coachBody, fitUnit, roofPart, shiftBody, sideGlass, skirtParts, turnBody, type UnitBody } from "./lodUnits.ts";

/** A car of the TGV: the power car, or one of the trailer set's (the end coach couples to a power car). */
export type TgvCar = "powerCar" | "endCoach" | "coach";
/** What the design builds: the power car, a trailer set or the whole train. */
export type TgvUnit = "powerCar" | "set" | "train";
export type TgvLivery = "pse" | "atlantique";

/** The trailer set's longest length: six cars. */
export const TGV_MAX_CARS = 6;
/** The full train's vehicle counts (`trainCars`): a power car at each end and 1 .. 6 trailers. */
export const TGV_TRAIN_MIN_CARS = 3;
export const TGV_TRAIN_MAX_CARS = 8;

export const TGV_PARAMS: readonly ParamSpec[] = [
  {
    ...enumParam("unit", "Car", {
      powerCar: "Power car",
      set: "Trailer set",
      train: "Full train",
    }),
    // the single end and intermediate coaches of before the set: each a one-car set now
    retired: { endCoach: { unit: "set", cars: "1" }, coach: { unit: "set", cars: "1" } },
  },
  {
    ...enumParam("cars", "Trailer cars", Object.fromEntries(Array.from({ length: TGV_MAX_CARS }, (_, i) => [String(i + 1), i === 0 ? "1 car" : `${i + 1} cars`]))),
    when: { name: "unit", values: ["set"] },
  },
  // The full train's length counts every vehicle, power cars included. It is a parameter of
  // its own: `cars` keeps counting a trailer set's cars, with its default 1, because a saved
  // set names its length by `cars` and leaves the default out ({ unit: "set" } is one car).
  {
    ...enumParam("trainCars", "Cars", Object.fromEntries(Array.from({ length: TGV_TRAIN_MAX_CARS - TGV_TRAIN_MIN_CARS + 1 }, (_, i) => [String(i + TGV_TRAIN_MIN_CARS), `${i + TGV_TRAIN_MIN_CARS} cars`]))),
    default: "4",
    when: { name: "unit", values: ["train"] },
  },
  enumParam("livery", "Livery", {
    pse: "TGV Sud-Est",
    atlantique: "TGV Atlantique",
  }),
];

/** Power car: the XML's 21.9 m (nose tip 0.1 m to the coupler 22.0 m) stretched to 22.15 m, 2.814 m wide. */
export const TGV_POWER_LENGTH = 22.15;
const K_X_POWER = TGV_POWER_LENGTH / 21.9;
/** End coach: coupler (XML x 0) to the joint (21.6 m), stretched to 21.845 m. */
export const TGV_END_LENGTH = 21.845;
const K_X_END = TGV_END_LENGTH / 21.6;
/** Intermediate coach: joint to joint, XML 0.15 .. 18.65 m, stretched to 18.7 m. */
export const TGV_COACH_LENGTH = 18.7;
const K_X_COACH = TGV_COACH_LENGTH / 18.5;
/** The coaches are 3.42 m high against the XML's 3.6 m roof, 2.904 m wide. */
export const TGV_K_Y_COACH = 3.42 / 3.6;
const K_Z_COACH = 2.904 / 3.0;

export const TGV_MAPS: Record<TgvCar, SideMap> = {
  powerCar: { x0: 22.0, H: 6, k: K_X_POWER },
  endCoach: { x0: 21.6, H: 5, k: K_X_END, kY: TGV_K_Y_COACH },
  coach: { x0: 18.65, H: 5, k: K_X_COACH, kY: TGV_K_Y_COACH },
};

export function tgvLength(unit: TgvCar): number {
  return unit === "powerCar" ? TGV_POWER_LENGTH : unit === "endCoach" ? TGV_END_LENGTH : TGV_COACH_LENGTH;
}

interface Livery {
  paint: TgvPaint;
  palette: Record<string, MaterialSpec>;
  /** The power car's cab behind the nose and its body, the coaches, bottom up (m over the rail). */
  cab: Array<[number, number, string]>;
  body: Array<[number, number, string]>;
  coach: Array<[number, number, string]>;
  /** Where the side's band starts behind the cab, metres behind the nose: its foot and its head (a slanted front). */
  bandFrom: [number, number];
  /** The hoods over the machine room and behind it: stations [d, crown, width scale]. */
  hoods: Array<Array<readonly [number, number, number?]>>;
  /** The low walls either side of the pantograph's well: d from, to, their head. */
  well: [number, number, number];
  /** The raised pantograph's d. */
  pantograph: number;
  /** The trailers' doors in the band. */
  door?: string;
}

const N = NOSE;
// colours after the photographs in assets/tgv
const LIVERIES: Record<TgvLivery, Livery> = {
  pse: {
    paint: "pse",
    palette: {
      orange: { color: "#ee7420", roughness: 0.45 },
      seamLine: { color: "#a5531c", roughness: 0.7 },
      coverSeam: { color: "#5c3317", roughness: 0.8 },
      orangeDark: { color: "#b9520f", roughness: 0.55 },
      white: { color: "#f1f0ea", roughness: 0.45 },
      band: { color: "#43484e", roughness: 0.5 },
      panel: { color: "#33363a", roughness: 0.6 },
      panelRib: { color: "#4a4d50", roughness: 0.6 },
      cabFrame: { color: "#7d848c", roughness: 0.5 },
      screenFrame: { color: "#a9afb5", roughness: 0.4 },
      lampFrame: { color: "#d2d2cc", roughness: 0.35 },
      roof: { color: "#7b7f86", roughness: 0.7 },
      plough: { color: "#43464a", roughness: 0.6, metallic: 0.1 },
    },
    cab: [[0.25, N.white0, "orange"], [N.white0, N.white1, "white"], [N.white1, N.gutter, "orange"], [N.gutter, N.roof, "roof"]],
    body: [[0.25, N.white0, "orange"], [N.white0, N.white1, "white"], [N.white1, N.band1, "band"], [N.band1, N.line1, "white"], [N.line1, N.gutter, "orange"], [N.gutter, N.roof, "roof"]],
    coach: [[0.2, N.white0, "orange"], [N.white0, N.white1, "white"], [N.white1, N.band1, "band"], [N.band1, N.line1, "white"], [N.line1, 3.26, "orange"], [3.26, 3.42, "roof"]],
    bandFrom: [5.6, 6.03],
    // the hood steps up behind the cab, its grilles end at 13.2 m; a lower cover runs on ahead of the pantograph
    hoods: [[[5.0, 3.61, 0.82], [6.0, N.hood, 0.94], [6.45, N.hood, 1], [13.2, N.hood, 1]], [[13.2, 4.08, 0.8], [14.9, 4.06, 0.78], [16.6, 3.8, 0.7]]],
    well: [13.2, 21.9, 3.82],
    pantograph: 19.1,
  },
  atlantique: {
    paint: "atlantique",
    palette: {
      seamLine: { color: "#7f8488", roughness: 0.7 },
      coverSeam: { color: "#4b4f52", roughness: 0.8 },
      silver: { color: "#c3c8cd", roughness: 0.35, metallic: 0.3 },
      silverSide: { color: "#ced4dc", roughness: 0.4, metallic: 0.15 },
      greyLow: { color: "#b0b4b6", roughness: 0.5, metallic: 0.1 },
      greyDark: { color: "#66696b", roughness: 0.6 },
      cabGrey: { color: "#85888b", roughness: 0.55 },
      white: { color: "#f4f5f5", roughness: 0.45 },
      blue: { color: "#2a4db4", roughness: 0.45 },
      panel: { color: "#1f3a92", roughness: 0.55 },
      panelRib: { color: "#2b4bab", roughness: 0.55 },
      letterBlue: { color: "#2d4a9c", roughness: 0.5 },
      screenFrame: { color: "#a4a7a9", roughness: 0.4 },
      lampFrame: { color: "#a9adb1", roughness: 0.35 },
      roof: { color: "#74777a", roughness: 0.7 },
      doorRed: { color: "#d8434a", roughness: 0.45 },
      plough: { color: "#8b9095", roughness: 0.45, metallic: 0.2 },
    },
    cab: [[0.25, N.white0, "greyDark"], [N.white0, N.white1, "greyLow"], [N.white1, N.gutter, "silver"], [N.gutter, N.roof, "roof"]],
    body: [[0.25, N.white0, "greyDark"], [N.white0, N.white1, "greyLow"], [N.white1, 1.66, "white"], [1.66, N.band1, "blue"], [N.band1, N.line1, "white"], [N.line1, N.gutter, "silverSide"], [N.gutter, N.roof, "roof"]],
    coach: [[0.2, N.white0, "greyDark"], [N.white0, N.white1, "greyLow"], [N.white1, 1.66, "white"], [1.66, N.band1, "blue"], [N.band1, N.line1, "white"], [N.line1, 3.26, "silverSide"], [3.26, 3.42, "roof"]],
    bandFrom: [6.3, 7.0],
    // the cab roof runs up into the hood in one line, which goes on to the pantograph's recess
    hoods: [[[3.93, 3.61, 0.8], [4.3, 3.74, 0.9], [4.9, 3.93, 0.97], [5.9, 4.06, 1], [6.5, N.hood, 1], [13.1, N.hood, 1], [17.0, 4.07, 1]], [[20.3, 3.95, 1], [21.9, 3.9, 1]]],
    well: [17.0, 20.3, 3.82],
    pantograph: 18.7,
    door: "doorRed",
  },
};

const PALETTE: Record<string, MaterialSpec> = {
  glass: { color: "#5f6670", metallic: 0.2, roughness: 0.15, glass: true },
  cabGlass: { color: "#202830", metallic: 0.2, roughness: 0.12, glass: true },
  frame: { color: "#292929", roughness: 0.5 },
  seam: { color: "#404040", roughness: 0.8 },
  louvre: { color: "#161616", roughness: 0.8 },
  endWall: { color: "#34373a", roughness: 0.8 },
  grille: { color: "#2e3134", roughness: 0.7 },
  grilleFrame: { color: "#5b6066", roughness: 0.6 },
  wiper: { color: "#17181a", roughness: 0.7 },
  lampGlass: { color: "#474c50", metallic: 0.2, roughness: 0.15 },
  lampRim: { color: "#aeb1b3", metallic: 0.4, roughness: 0.35 },
  roofGlass: { color: "#c9cdc6", metallic: 0.1, roughness: 0.2 },
  lampWhite: { color: "#f3f5f6", roughness: 0.2, lamp: { role: "head" } },
  lampRed: { color: "#c8202c", roughness: 0.3, lamp: { role: "tail" } },
  pantograph: { color: "#5a5d63", metallic: 0.2, roughness: 0.6 },
  carbon: { color: "#2b2b2b", roughness: 0.8 },
  insulator: { color: "#c8c8c0", roughness: 0.4 },
  coupler: { color: "#3a3c3f", metallic: 0.3, roughness: 0.5 },
  motor: { color: "#2e3033", roughness: 0.8 },
  rubber: { color: "#1c1c1e", roughness: 0.95 },
  equipment: { color: "#2f282f", roughness: 0.8 },
  bellows: { color: "#1c1c1e", roughness: 0.95 },
};

/** The trailers' section: upright walls to 2.3 m, leaning in to a low roof at 3.42 m, 2.904 m wide. */
const COACH_HALF: Pt[] = [[1.1, 0.2], [1.452, 0.9], [1.452, 2.3], [1.31, 3.2], [1.17, 3.34], [0.85, 3.42]];
const COACH_SECTION: Pt[] = [...COACH_HALF.map(([z, y]): Pt => [-z, y]).reverse(), ...COACH_HALF];
/** A trailer's side to paint on, d metres behind its front coupling plane. */
const coachSkin = (X: (d: number) => number): SideSkin => ({ X, hw: (y) => edgeAt(COACH_HALF.map(([z, h]): Pt => [h, z]), y), kinks: [0.9, 2.3, 3.2] });

/** Power car bogies (the BMP's wheel columns, 14.0 m apart as published), 3.0 m wheelbase, 920 mm wheels. */
export const TGV_POWER_BOGIES: [number, number] = [5.1, 19.1];
/** The trailers' bogies: 3.0 m wheelbase, 920 mm wheels; the end coach's own bogie at XML x 3.05 m. */
export const TGV_TRAILER_WHEELBASE = 3.0;
const END_BOGIE_X = 3.05;

/** A car of the TGV. */
export function tgv(params?: ParamValues): MeshBuilder {
  const p = resolveParams(TGV_PARAMS, params);
  const unit = p.unit as TgvUnit;
  const L = LIVERIES[p.livery as TgvLivery];
  if (unit === "train") return train(Number(p.trainCars), L);
  return unit === "powerCar" ? powerCar(L) : trailerSet(Number(p.cars), L);
}

/** Where the nose surface ends and the cab's rear begins. */
const JOIN = NOSE.join + NOSE_LIP;
/** Where the power car's rear wall stands, metres behind the nose. */
const POWER_WALL = 22.05;
const powerD = (x: number) => TGV_POWER_LENGTH - bOf(TGV_MAPS.powerCar, x);

/** The power car's volumes behind the nose (tgvFace.ts), in body metres: the cab's rear and the body. */
function powerVolumes(L: Livery): { cab: Volume; body: Volume } {
  const P = (d: number) => TGV_POWER_LENGTH - d;
  const hw = shellHalf(1.5);
  const [b1, b2] = TGV_POWER_BOGIES.map(powerD) as [number, number];
  const from = L.bandFrom[0];
  const cab: Volume = {
    name: "cab",
    section: POWER_SHELL,
    plan: [[P(from), hw], [P(JOIN), hw]],
    bottom: [[P(from), 0.96], [P(JOIN), 0.96]],
    bands: L.cab,
  };
  const body: Volume = {
    name: "body",
    section: POWER_SHELL,
    plan: [[P(POWER_WALL), hw], [P(from), hw]],
    // the skirts down to 0.3 m between the bogies and behind the rear one
    bottom: ([[from, 0.96], [b1 + 1.95, 0.96], [b1 + 2.25, 0.3], [b2 - 2.25, 0.3], [b2 - 1.95, 0.96], [b2 + 1.95, 0.96], [b2 + 2.2, 0.3], [POWER_WALL, 0.3]] as Pt[]).map(([d, y]): Pt => [P(d), y]).reverse(),
    bands: L.body,
    endPaint: "endWall",
  };
  return { cab, body };
}

/** The power car, its nose at +X: alone (centred on x = 0), or drawn by `c` into a train's builder. */
function powerCar(L: Livery, c = new Coach({ ...PALETTE, ...L.palette }, TGV_POWER_LENGTH / 2)): MeshBuilder {
  const m = c.m;
  const pse = L.paint === "pse";
  /** Model x of a distance behind the nose. */
  const D = (d: number) => c.X(TGV_POWER_LENGTH - d);
  const skin = powerSkin(D);
  const { cab, body } = powerVolumes(L);
  m.scope("cab", () => drawNose(m, L.paint, D(0)));
  m.scope("body", () => {
    m.scope("cab section", () => c.volume(cab));
    c.volume(body);
    m.scope("roof band", () => {
      for (const st of L.hoods) hood(m, "roof", D, st);
      // the low walls either side of the pantograph's well
      const [a, b, h] = L.well;
      const w = hoodSkin(D).hw;
      for (const s of [1, -1]) m.sweep("roof", "x", [[s * w(3.4), 3.4], [s * w(h), h], [s * (w(h) - 0.1), h], [s * (w(h) - 0.1), 3.4]], D(b), [[s * w(3.4), 3.4], [s * w(h), h], [s * (w(h) - 0.1), h], [s * (w(h) - 0.1), 3.4]], D(a) - 0.003);
    });
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => powerSide(m, L, skin, s));
  });
  m.scope("rear end", () => {
    const wall = TGV_POWER_LENGTH - POWER_WALL;
    m.scope("coupler", () => centreCoupler(m, -1, c.X(wall + 0.9), c.X(0), 1.0));
    m.scope("end door", () => c.door(body, -1, { x0: -0.35, x1: 0.35, y0: 1.1, y1: 3.0 }, "cabFrame" in L.palette ? "cabFrame" : "greyLow", { end: true, seam: 0.025 }));
  });
  m.scope("roof equipment", () => {
    m.scope("pantographs", () => m.scope("pantograph", () => pantograph(m, { x: D(L.pantograph), roof: N.roof, hinge: -1, raised: true })));
    if (pse) m.scope("transformer switch", () => roofBox(m, "equipment", D(17.7), D(16.8), N.roof - 0.01, 1.3, 0.3, 0.15));
    else m.scope("breaker", () => roofBox(m, "equipment", D(17.55), D(17.1), N.roof - 0.01, 1.4, 0.3, 0.12));
    // the high headlamp behind its pane, on the hood's front slope
    m.scope("roof lamp", () => {
      const st = L.hoods[0]!;
      const at = (d: number, z: number, o: number): Vec3 => [D(d), edgeAt(st.map(([a, h]): Pt => [a, h]), d) + o, z];
      const [a, b] = pse ? [5.4, 5.85] : [4.25, 4.62];
      const quad = (mat: string, d0: number, d1: number, z: number, o: number) => m.facets(mat, [at(d0, -z, o), at(d0, z, o), at(d1, z * 0.94, o), at(d0, -z, o), at(d1, z * 0.94, o), at(d1, -z * 0.94, o)], [0.3, 1, 0]);
      quad("grilleFrame", a - 0.04, b + 0.04, 0.5, 0.006);
      quad("roofGlass", a, b, 0.44, 0.012);
    });
  });
  m.scope("running gear", () => {
    TGV_POWER_BOGIES.forEach((x, i) => m.scope(`bogie ${i + 1}`, () => unitBogie(c, D(powerD(x)), { wb: 3.0, r: 0.46, motor: true, top: 0.9, frame: 1.0, overhang: 0.42 })));
    m.scope("transformer", () => block(m, "equipment", D(15.2), D(9.0), 0.34, 0.9, -1.0, 1.0));
  });
  return m;
}

/** What one side of the power car carries behind the nose. */
function powerSide(m: MeshBuilder, L: Livery, k: SideSkin, s: number): void {
  const pse = L.paint === "pse";
  const [foot, head] = L.bandFrom;
  m.scope("cab windows", () => {
    // the grey field round them: the PSE's frame, the Atlantique's grey cab roof running down to the sill
    if (pse) sidePaint(m, k, s, "cabFrame", boxPoly(JOIN - 0.012, 4.73, N.sill, 3.24));
    else sidePaint(m, k, s, "cabGrey", [[JOIN - 0.012, N.sill], [4.73, N.sill], [5.82, N.gutter], [JOIN - 0.012, N.gutter]]);
    const pane = (pts: Pt[], big: Pt[]) => {
      m.scope("frame", () => sidePaint(m, k, s, "screenFrame", big, 0.01));
      m.scope("glass", () => sidePaint(m, k, s, "cabGlass", pts, 0.016));
    };
    pane([[3.97, 2.81], [4.2, 2.81], [4.2, 3.17], [4.14, 3.17]], [[JOIN + 0.004, 2.78], [4.22, 2.78], [4.22, 3.2], [4.11, 3.2]]);
    pane(boxPoly(4.27, 4.63, 2.81, 3.17), boxPoly(4.24, 4.66, 2.78, 3.2));
  });
  // where the band starts: the cab's paint slanting back over it, and the white line along that slant
  m.scope("band front", () => {
    sidePaint(m, k, s, pse ? "orange" : "silver", [[foot - 0.002, N.white1], [head, N.line1], [foot - 0.002, N.line1]], 0.004);
    const w = 0.1;
    sidePaint(m, k, s, "white", [[foot, N.white1], [foot + w, N.white1], [head + w, N.line1], [head, N.line1]], 0.007);
  });
  m.scope("cab door", () => {
    const [a, b] = pse ? [5.52, 6.2] : [5.58, 6.18];
    sideLine(m, k, s, "seamLine", [[a, 1.2], [a, 2.66], [a + 0.1, 3.2], [b - 0.14, 3.2], [b, 2.66], [b, 1.2], [a, 1.2]], 0.01, 0.011);
    // the recessed grab rails either side
    for (const d of [a - 0.07, b + 0.07]) sidePaint(m, k, s, "grilleFrame", boxPoly(d - 0.016, d + 0.016, 1.25, 2.62), 0.011);
  });
  m.scope("cab panel", () => {
    sideLine(m, k, s, "seamLine", [[4.03, 1.32], [4.03, 2.46], [4.66, 2.46], [4.66, 1.32], [4.03, 1.32]]);
    if (pse) sideText(m, k, s, "white", TGV_NUMBERS.pse, 4.16, 4.53, 1.95, 0.26, 0.05, 0.08);
  });
  const [p0, p1] = pse ? [8.15, 17.15] : [7.08, 19.55];
  m.scope("machine room panel", () => {
    // the ribbed panel over the machine room
    const [y0, y1] = pse ? [1.67, 2.58] : [1.69, 2.63];
    sidePaint(m, k, s, "panel", boxPoly(p0, p1, y0, y1));
    const n = pse ? 36 : 50, pitch = (p1 - p0) / n;
    for (let i = 0; i < n; i++) sidePaint(m, k, s, "panelRib", boxPoly(p0 + (i + 0.35) * pitch, p0 + (i + 0.7) * pitch, y0 + 0.03, y1 - 0.03), 0.008);
    if (pse) for (const [a, b] of [[6.75, 7.6], [20.6, 21.3]] as const) sideLine(m, k, s, "seam", [[a, y0], [a, y1], [b, y1], [b, y0], [a, y0]], 0.01);
  });
  m.scope("roof grille", () => {
    // the intakes in the hood's side: ten bays between raised ribs, slats across each
    const h = hoodSkin(k.X);
    const [a, b, y0, y1] = [6.55, 13.05, 3.5, 3.95];
    sidePaint(m, h, s, "louvre", boxPoly(a, b, y0, y1), 0.006);
    for (let i = 1; i < 5; i++) sidePaint(m, h, s, "grille", boxPoly(a, b, y0 + i * 0.09 - 0.02, y0 + i * 0.09 + 0.02), 0.01);
    for (let i = 0; i <= 10; i++) { const d = a + ((b - a) * i) / 10; sidePaint(m, h, s, "roof", boxPoly(d - 0.045, d + 0.045, y0 - 0.02, y1 + 0.02), 0.02); }
  });
  m.scope("lettering", () => {
    if (pse) sideText(m, k, s, "white", "TGV", 18.15, 20.05, 1.8, 0.58, 0.12, 0.22, 0.01);
    else {
      sideText(m, k, s, "white", "TGV", 19.75, 21.6, 1.84, 0.58, 0.12, 0.22, 0.01);
      sideText(m, k, s, "letterBlue", "SNCF", 6.4, 7.3, 1.2, 0.26, 0.055, 0.2, 0.01);
    }
  });
  // the skirt's panel joints and the filler box above them
  m.scope("skirt", () => {
    for (const d of [8.6, 10.3, 12.0, 13.7, 15.4]) sideLine(m, k, s, "seamLine", [[d, 0.34], [d, 0.98]], 0.01);
    sideLine(m, k, s, "seamLine", [[7.4, 0.98], [16.6, 0.98]], 0.01);
    sidePaint(m, k, s, "grilleFrame", boxPoly(12.4, 12.7, 1.26, 1.42), 0.006);
  });
}

/** A span along a trailer and over the rail: [d0, d1, y0, y1], d metres behind the car's front coupling or joint plane. */
type Span = readonly [number, number, number, number];
interface TrailerLayout {
  windows: Span[];
  doors: Array<{ box: Span; glass: Span }>;
}
const WINDOW_PITCH = 2.13;
const windowRow = (d: number, n: number, w = 1.47): Span[] => Array.from({ length: n }, (_, i): Span => [d + i * WINDOW_PITCH, d + i * WINDOW_PITCH + w, 1.87, 2.52]);

const TRAILERS: Record<"endCoach" | "coach", TrailerLayout> = {
  // the R1 after the photographs: the service door behind the power car, the vestibule's door, a narrow window and five wide ones
  endCoach: {
    windows: [[7.95, 8.55, 1.87, 2.52], ...windowRow(9.15, 5)],
    doors: [{ box: [2.35, 3.35, 1.14, 3.0], glass: [2.68, 3.02, 1.8, 2.5] }, { box: [5.6, 6.6, 1.14, 3.0], glass: [5.92, 6.28, 1.72, 2.5] }],
  },
  // an intermediate car: the door by its front joint, six windows, a blank end
  coach: {
    windows: windowRow(3.7, 6),
    doors: [{ box: [1.85, 2.85, 1.14, 3.0], glass: [2.17, 2.53, 1.72, 2.5] }],
  },
};
/** A trailer's span as a box in body metres (b = length at its front). */
const spanBox = (unit: "endCoach" | "coach", [d0, d1, y0, y1]: Span): Box => ({ x0: tgvLength(unit) - d1, x1: tgvLength(unit) - d0, y0, y1 });

/**
 * The trailer set of `n` cars (1 .. TGV_MAX_CARS), centred on x = 0 with its
 * front end coach at +X: end coach, intermediate coaches, the end coach turned,
 * each car a section (articulate), one Jacobs bogie under each joint carrying
 * the two cars on either side. One car is an end coach on its own bogie at
 * each end, coupled at both.
 */
/**
 * The TGV for distant views (lodUnits.ts): the power car's cone nose, cab and
 * raised roof with its windscreen and livery bands (no pantograph) within
 * 100 triangles; a trailer set as the full model's articulated sections (each
 * car a section, pivoted on its Jacobs bogie, a plain bellows across each
 * joint) within 100 triangles a car, 300 at most, its cars' inner ends left
 * under the bellows, the band, window band and skirts given up alike on every
 * car.
 */
export function tgvLod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(TGV_PARAMS, params);
  const L = LIVERIES[p.livery as TgvLivery];
  const palette = { ...PALETTE, ...L.palette };
  if (p.unit === "powerCar") {
    const { body, parts } = powerLod(L, { kind: "powerCar", len: TGV_POWER_LENGTH, lo: -TGV_POWER_LENGTH / 2, hi: TGV_POWER_LENGTH / 2, turned: false });
    return fitUnit({ palette, bodies: [body], parts }, 100);
  }
  if (p.unit === "train") return trainLod(Number(p.trainCars), L);
  const n = Number(p.cars);
  const ky = TGV_K_Y_COACH;
  const cars = n === 1 ? [{ kind: "endCoach" as TgvCar, len: TGV_END_LENGTH, lo: -TGV_END_LENGTH / 2, hi: TGV_END_LENGTH / 2, turned: false }] : setCars(n);
  const { bodies, walls, gear, skirts } = setLod(cars, L, 0, false);
  const sections: LodSections | undefined = n > 1 ? {
    pivots: cars.map((_, i) => (i === 0 ? [0, 0, 0] : [cars[i - 1]!.lo, 1.0 * ky, 0])),
    joints: cars.slice(0, -1).map((_, i) => ({
      sections: [i, i + 1] as [number, number], front: walls[i]![0], rear: walls[i + 1]![1],
      profile: LOD_BELLOWS,
    })),
    maxBendDeg: 12,
  } : undefined;
  return fitUnit({
    palette,
    bodies,
    parts: [
      ...bogieParts(gear, 1.0 * ky),
      ...skirts,
    ],
    ...(sections ? { sections } : {}),
  }, Math.min(TGV_SET_LOD, 100 * n));
}

const LOD_BELLOWS: Array<[number, number]> = [[-0.75, 1.1 * TGV_K_Y_COACH], [0.75, 1.1 * TGV_K_Y_COACH], [0.75, 3.4 * TGV_K_Y_COACH], [-0.75, 3.4 * TGV_K_Y_COACH]];

/**
 * The power car's distant model over its slot: alone (no section), or a
 * train's section `section`, its rear end then left under the bellows; turned
 * when the slot is.
 */
function powerLod(L: Livery, slot: TgvSlot, section?: number): { body: UnitBody; parts: LodPart[]; wall: [number, number] } {
  const map = TGV_MAPS.powerCar;
  const cx = (slot.lo + slot.hi) / 2;
  // laid out facing +X over the slot, then turned about its middle if it is the train's rear
  const X = (b: number) => b + slot.lo;
  const at = (x: number) => (slot.turned ? 2 * cx - x : x);
  const P = (d: number) => X(TGV_POWER_LENGTH - d);
  const { cab, body } = powerVolumes(L);
  const place = (v: Volume) => ({ v, X });
  const face = TGV_FACES[L.paint];
  // the cab's paint out to the coupler cover, over the nose's flanks
  const flanks: Volume = { ...cab, plan: [cab.plan[0]!, [TGV_POWER_LENGTH - 0.4, cab.plan[1]![1]]], bottom: [] };
  delete flanks.bottom;
  const half = POWER_SHELL.filter(([z]) => z > 0).map(([z, y]): Pt => [y, z]).filter(([y]) => y > 0.95);
  const front = cabFaceLod(face.face, 1, P(0), [[0.95, shellHalf(0.95)], ...half], { sides: L.cab, face: face.bands, roof: face.roof, skirt: L.cab[0]![2], S: N.gutter, A: 0.95, number: "" }, N.roof);
  let shell = coachBody([place(body), place(flanks)], { y0: 0.95, main: 0, front, ...(section !== undefined ? { section } : {}) });
  if (section !== undefined) shell = { ...shell, rear: { ...shell.rear, hidden: true } };
  const s = section !== undefined ? [section] : [];
  const [h0, h1] = L.paint === "pse" ? [5.5, 14.9] : [4.9, 17.0];
  const parts: LodPart[] = [
    ...bogieParts(TGV_POWER_BOGIES.map((x) => [at(X(bOf(map, x))), 1.5 + 0.46 + 0.3, ...s] as unknown as readonly [number, number, number?]), 0.95),
    roofPart("roof", at(P(h0)), at(P(h1)), 1.17, 0.9, 3.42, N.hood, section),
    ...skirtParts((body.bottom ?? []).map(([b, y]): Pt => [at(X(b)), y]), 0.95, 1.38, L.body[0]![2]).map((part) => (section !== undefined ? { ...part, section } : part)),
  ];
  const wall = [at(X(bOf(map, 21.9))), at(X(bOf(map, 0.1)))].sort((u, v) => u - v) as [number, number];
  return { body: slot.turned ? turnBody(shell, cx) : shell, parts, wall };
}

/**
 * A trailer set's distant bodies, walls (each car's body ends, ascending x),
 * bogies and skirts over `cars` (setCars), the first car section `k0`. In a
 * train (`inTrain`) every end stays under a bellows, the end coaches' coupled
 * ends too.
 */
function setLod(cars: TgvSlot[], L: Livery, k0: number, inTrain: boolean): { bodies: UnitBody[]; walls: Array<[number, number]>; gear: Array<readonly [number, number, number]>; own: boolean[]; skirts: LodPart[] } {
  const n = cars.length;
  const ky = TGV_K_Y_COACH;
  const bodies: UnitBody[] = [];
  const walls: Array<[number, number]> = [];
  const gear: Array<readonly [number, number, number]> = [];
  // whether each bogie is a car's own (not a Jacobs bogie)
  const own: boolean[] = [];
  const skirts: LodPart[] = [];
  const half = TGV_TRAILER_WHEELBASE / 2 + 0.46 + 0.2;
  cars.forEach((car, i) => {
    const k = k0 + i;
    const unit = car.kind as "endCoach" | "coach";
    const map = TGV_MAPS[unit];
    const cx = (car.lo + car.hi) / 2;
    // the car laid out unturned over lo..hi, then turned about its middle if it is the set's rear
    const X = (b: number) => b - car.len + car.hi;
    const at = (x: number) => (car.turned ? 2 * cx - X(x) : X(x));
    const { body, bFront, bRear } = trailerVolume(unit, L, n === 1 ? "coupler" : "joint");
    const T = TRAILERS[unit];
    const glass = [...T.windows, ...T.doors.map((d) => d.glass)].map((b) => spanBox(unit, b)).map((b) => ({ ...b, x0: X(b.x0), x1: X(b.x1) }));
    let ub = coachBody([{ v: body, X }], { y0: 1.0 * ky, windows: sideGlass(glass, 0.6), section: k });
    // the ends inside the set stay under the bellows
    ub = { ...ub, front: { ...ub.front, hidden: (unit === "coach" && n > 1) || inTrain }, rear: { ...ub.rear, hidden: n > 1 || inTrain } };
    bodies.push(car.turned ? turnBody(ub, cx) : shiftBody(ub, 0));
    const [front, rear] = TRAILER_WALLS[unit];
    walls.push([at(bOf(map, rear)), at(bOf(map, front))].sort((a, b) => a - b) as [number, number]);
    skirts.push(...skirtParts((body.bottom ?? []).map(([b, y]): Pt => [at(b), y]), 1.0 * ky, 1.5 * K_Z_COACH - 0.02, L.coach[0]![2]).map((part) => ({ ...part, section: k })));
    if (unit === "endCoach") gear.push([at(bFront), half, k]), own.push(true);
    if (n === 1) gear.push([at(bRear), half, k]), own.push(true);
    if (i + 1 < n) gear.push([car.lo, half, k]), own.push(false);
  });
  return { bodies, walls, gear, own, skirts };
}

/** The distant model's budget: 100 triangles a vehicle, 300 at most for a trailer set, the full train's up to 500 (its longest trains keep their livery). */
export const TGV_LOD = 500;
/** A lone trailer set's distant budget at most (unchanged since before the full train). */
export const TGV_SET_LOD = 300;

/** The full train for distant views: the power cars' and the set's sections and joints as in the full model, 100 triangles a vehicle, TGV_LOD (500) at most. */
function trainLod(n: number, L: Livery): MeshBuilder {
  const slots = tgvTrain(n);
  const ky = TGV_K_Y_COACH;
  const lead = powerLod(L, slots[0]!, 0);
  const tail = powerLod(L, slots[n - 1]!, n - 1);
  const set = setLod(slots.slice(1, -1), L, 1, true);
  const walls = [lead.wall, ...set.walls, tail.wall];
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, 1.0 * ky, 0])),
    joints: slots.slice(0, -1).map((_, i) => ({ sections: [i, i + 1] as [number, number], front: walls[i]![0], rear: walls[i + 1]![1], profile: LOD_BELLOWS })),
    maxBendDeg: 12,
  };
  return fitUnit({
    palette: { ...PALETTE, ...L.palette },
    bodies: [lead.body, ...set.bodies, tail.body],
    // the trailers' skirts give way first, then their Jacobs bogies; the end coaches keep their own
    parts: [
      ...lead.parts,
      ...tail.parts,
      ...bogieParts(set.gear, 1.0 * ky).map((part, i) => (set.own[i] ? part : { ...part, optional: 5 })),
      ...set.skirts.map((part) => ({ ...part, optional: Math.min(part.optional ?? 4, 4) })),
    ],
    sections,
  }, Math.min(TGV_LOD, 100 * n));
}

/** The cars of an n-car trailer set, front first: their kind, length, span (lo..hi) and whether turned (the rear end coach). */
function setCars(n: number, centre = 0): TgvSlot[] {
  const kinds: TgvCar[] = Array.from({ length: n }, (_, k) => (k === 0 || k === n - 1 ? "endCoach" : "coach"));
  const total = kinds.reduce((t, k) => t + tgvLength(k), 0);
  let hi = centre + total / 2;
  return kinds.map((kind, k) => {
    const len = tgvLength(kind);
    const car = { kind, len, lo: hi - len, hi, turned: k === n - 1 && n > 1 };
    hi -= len;
    return car;
  });
}

function trailerSet(n: number, L: Livery): MeshBuilder {
  const palette = { ...PALETTE, ...L.palette };
  if (n === 1) {
    const c = new Coach(palette, TGV_END_LENGTH / 2);
    drawTrailer(c, "endCoach", L, "coupler");
    return c.m;
  }
  const cars = setCars(n);
  const { m, sections } = setSections(cars, L, undefined, 0, true);
  articulate({ m }, sections, 1.0 * TGV_K_Y_COACH, BELLOWS, 12, cars.slice(0, -1).map((car) => car.lo));
  return m;
}

/** The bellows over every joint of a set or a train: the coach's gangway profile. */
const BELLOWS = {
  profile: [[-0.75, 1.1 * TGV_K_Y_COACH], [0.75, 1.1 * TGV_K_Y_COACH], [0.75, 3.25 * TGV_K_Y_COACH], [0.75 - 0.15, 3.4 * TGV_K_Y_COACH], [-0.75 + 0.15, 3.4 * TGV_K_Y_COACH], [-0.75, 3.25 * TGV_K_Y_COACH]] as Array<[number, number]>,
  folds: 3,
  depth: 0.03,
};

/**
 * The sections of a trailer set laid out as `cars` (setCars), drawn into `shared`
 * (a train's builder) or a new builder, the first car section `k0`: each car,
 * and the Jacobs bogie under the joint behind it carrying it and the next. A
 * set of one car is the end coach on its own bogie at both ends. `gangways`
 * false leaves out the end coaches' gangways by the power cars (a train's
 * bellows close those joints); their couplers stay.
 */
function setSections(cars: TgvSlot[], L: Livery, shared: MeshBuilder | undefined, k0: number, gangways: boolean): { m: MeshBuilder; sections: Array<{ x0: number; x1: number; draw: () => void }> } {
  const palette = { ...PALETTE, ...L.palette };
  const n = cars.length;
  const coaches = cars.map((car) => {
    const cx = (car.lo + car.hi) / 2;
    // a car facing +X maps body b = len to its front end; the turned one is drawn about its centre, then turned
    const c = new Coach(palette, car.turned ? car.len / 2 - cx : car.len - car.hi, shared);
    shared = c.m;
    return c;
  });
  const m = shared!;
  const sections = cars.map((car, k) => {
    const c = coaches[k]!;
    const map = TGV_MAPS[car.kind];
    const [front, rear] = TRAILER_WALLS[car.kind as "endCoach" | "coach"];
    const cx = (car.lo + car.hi) / 2;
    const f = c.X(bOf(map, front));
    const r = c.X(bOf(map, rear));
    const [x1, x0] = car.turned ? [2 * cx - r, 2 * cx - f] : [f, r];
    const rearEnd = n === 1 ? "coupler" : "joint";
    return {
      x0,
      x1,
      draw: () => {
        m.scope(`car ${k0 + k + 1}`, () => {
          if (car.turned) m.turned(cx, () => drawTrailer(c, car.kind as "endCoach" | "coach", L, rearEnd, gangways));
          else drawTrailer(c, car.kind as "endCoach" | "coach", L, rearEnd, gangways);
        });
        // the Jacobs bogie under the joint behind this car, carrying it and the next
        if (k + 1 < n) m.scope(`jacobs bogie ${k0 + k + 1}`, () => m.bogie(() => {
          jacobsHalf(c, car.lo, 1);
          jacobsHalf(c, car.lo, -1);
        }, { sections: [k0 + k, k0 + k + 1] }));
      },
    };
  });
  return { m, sections };
}

/** A vehicle of the TGV laid out in a set or a train: its kind, length, span lo..hi over its coupling and joint planes, and whether it is turned. */
export interface TgvSlot {
  kind: TgvCar;
  len: number;
  lo: number;
  hi: number;
  turned: boolean;
}

/**
 * The full train of `n` vehicles (TGV_TRAIN_MIN_CARS .. TGV_TRAIN_MAX_CARS),
 * front first: the power car, the trailer set of n - 2 cars (end coach,
 * intermediate coaches, the end coach turned; one trailer is an end coach on its
 * own two bogies) and the power car turned, centred on x = 0.
 */
export function tgvTrain(n: number): TgvSlot[] {
  if (!Number.isInteger(n) || n < TGV_TRAIN_MIN_CARS || n > TGV_TRAIN_MAX_CARS) throw new Error(`a TGV train has ${TGV_TRAIN_MIN_CARS} .. ${TGV_TRAIN_MAX_CARS} vehicles, not ${n}`);
  const trailers = setCars(n - 2);
  const total = 2 * TGV_POWER_LENGTH + trailers.reduce((t, car) => t + car.len, 0);
  const hi = total / 2;
  // the set's own layout is centred on 0: move it behind the front power car
  const dx = hi - TGV_POWER_LENGTH - trailers[0]!.hi;
  return [
    { kind: "powerCar", len: TGV_POWER_LENGTH, lo: hi - TGV_POWER_LENGTH, hi, turned: false },
    ...trailers.map((car) => ({ ...car, lo: car.lo + dx, hi: car.hi + dx })),
    { kind: "powerCar", len: TGV_POWER_LENGTH, lo: -hi, hi: -hi + TGV_POWER_LENGTH, turned: true },
  ];
}

/**
 * The full train (tgvTrain): one articulated vehicle, each car a section hinged
 * at the coupling plane or the Jacobs joint ahead of it, the set's bellows over
 * every gap, the power cars on their own bogies, the rear one turned.
 */
function train(n: number, L: Livery): MeshBuilder {
  const slots = tgvTrain(n);
  const palette = { ...PALETTE, ...L.palette };
  const front = slots[0]!;
  const rear = slots[n - 1]!;
  const lead = new Coach(palette, -front.lo);
  const m = lead.m;
  const map = TGV_MAPS.powerCar;
  const powerSection = (slot: TgvSlot, c: Coach, k: number) => {
    const cx = (slot.lo + slot.hi) / 2;
    const [nose, wall] = [c.X(bOf(map, 0.1)), c.X(bOf(map, 21.9))];
    const [x1, x0] = slot.turned ? [2 * cx - wall, 2 * cx - nose] : [nose, wall];
    return { x0, x1, draw: () => m.scope(`car ${k + 1}`, () => (slot.turned ? m.turned(cx, () => powerCar(L, c)) : powerCar(L, c))) };
  };
  const set = setSections(slots.slice(1, -1), L, m, 1, false);
  const sections = [
    powerSection(front, lead, 0),
    ...set.sections,
    powerSection(rear, new Coach(palette, TGV_POWER_LENGTH / 2 - (rear.lo + rear.hi) / 2, m), n - 1),
  ];
  articulate({ m }, sections, 1.0 * TGV_K_Y_COACH, BELLOWS, 12, slots.slice(0, -1).map((slot) => slot.lo));
  return m;
}

/** The trailers' body ends (source x): the end coach from its coupler end (0.1) to the joint wall (21.3). */
const TRAILER_WALLS: Record<"endCoach" | "coach", [number, number]> = { endCoach: [0.1, 21.3], coach: [0.3, 18.5] };

/**
 * One trailer car with its front at body b = length (+X): its body, sides and
 * ends and, on an end coach, its own bogie by the power car. A joint end is the
 * bare wall (the set's bellows close it, the Jacobs bogie is the set's); a
 * coupler end -- the end coach's front, and both ends of a one-car set -- has the
 * gangway and centre coupler, and at the rear its own bogie.
 */
/** A trailer's body (body metres): the end coach's fairing, the skirts, cut up over its own bogies; and those bogies' centres. */
function trailerVolume(unit: "endCoach" | "coach", L: Livery, rearEnd: "joint" | "coupler"): { body: Volume; bFront: number; bRear: number } {
  const map = TGV_MAPS[unit];
  const length = tgvLength(unit);
  const ky = TGV_K_Y_COACH;
  const B = (x: number) => bOf(map, x);
  const [front, rear] = TRAILER_WALLS[unit];
  // openings over the bogies: the shared one at each joint, the end coach's own one at 3.05 m
  const reach = TGV_TRAILER_WHEELBASE / 2 + 0.46 + 0.12;
  const bFront = unit === "endCoach" ? B(END_BOGIE_X) : length;
  // a coupled rear rides on a bogie mirroring the front one
  const bRear = length - bFront;
  // over the bogies the body stands on 1.0 m (source), clear of the 920 mm wheels
  const rearProfile: Pt[] = rearEnd === "joint"
    ? [[B(rear), 1.0 * ky], [reach, 1.0 * ky], [reach + 0.3, 0.3 * ky]]
    : [[B(rear), 0.3 * ky], [bRear - reach - 0.2, 0.3 * ky], [bRear - reach, 1.0 * ky], [bRear + reach, 1.0 * ky], [bRear + reach + 0.3, 0.3 * ky]];
  const bottom: Pt[] = [
    ...rearProfile,
    [bFront - reach - 0.3, 0.3 * ky],
    [bFront - reach, 1.0 * ky],
    ...(unit === "endCoach" ? ([[bFront + reach, 1.0 * ky], [bFront + reach + 0.2, 0.3 * ky], [B(front), 0.3 * ky]] as Pt[]) : ([[B(front), 1.0 * ky]] as Pt[])),
  ];
  const body: Volume = {
    name: "body",
    section: COACH_SECTION,
    plan: [[B(rear), 1.5 * K_Z_COACH], [B(front), 1.5 * K_Z_COACH]],
    bottom: bottom.sort((a, b) => a[0] - b[0]),
    bands: L.coach,
  };
  return { body, bFront, bRear };
}

/** The end coach's roof fairing by the power car: its outline over the roof, [d, crown]. */
const FAIRING: Array<[number, number]> = [[0.12, 3.89], [3.3, 3.89], [4.7, 3.44]];
const fairingSkin = (X: (d: number) => number): SideSkin => ({ X, hw: (y) => 1.22 - 0.3 * (y - 3.28), kinks: [] });
function fairing(m: MeshBuilder, X: (d: number) => number): void {
  const w = fairingSkin(X).hw;
  const ring = (h: number): Pt[] => [[-w(3.28), 3.28], [-w(h - 0.08), h - 0.08], [-w(h - 0.08) + 0.12, h], [w(h - 0.08) - 0.12, h], [w(h - 0.08), h - 0.08], [w(3.28), 3.28]];
  for (let i = 0; i + 1 < FAIRING.length; i++) {
    const [a, b] = [FAIRING[i]!, FAIRING[i + 1]!];
    m.sweep("roof", "x", ring(b[1]), X(b[0]), ring(a[1]), X(a[0]), false);
  }
  for (const [[d, h], e] of [[FAIRING[0]!, 1], [FAIRING[FAIRING.length - 1]!, -1]] as const) {
    const r = ring(h).map(([z, y]): Vec3 => [X(d), y, z]);
    m.facets("roof", r.slice(1, -1).flatMap((p, i) => [r[0]!, p, r[i + 2]!]), [e * Math.sign(X(0) - X(1)), 0, 0]);
  }
}

function drawTrailer(c: Coach, unit: "endCoach" | "coach", L: Livery, rearEnd: "joint" | "coupler", gangways = true): void {
  const map = TGV_MAPS[unit];
  const T = TRAILERS[unit];
  const length = tgvLength(unit);
  const ky = TGV_K_Y_COACH;
  const m = c.m;
  const B = (x: number) => bOf(map, x);
  const box = (b: Span) => spanBox(unit, b);
  const [front, rear] = TRAILER_WALLS[unit];
  const { body, bFront, bRear } = trailerVolume(unit, L, rearEnd);
  // the plug doors open through doorways, so an open one shows the interior (doors.ts)
  body.openings = [1, -1].flatMap((s) => T.doors.map((d) => c.doorOpening(s, box(d.box), 0.025)));
  m.scope("body", () => {
    c.volume(body);
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("windows", () => T.windows.forEach((w, i) => m.scope(`window ${i + 1}`, () => c.window(body, s, box(w), { frame: "frame", fw: 0.05, round: 0.12 }))));
        m.scope("doors", () =>
          T.doors.forEach((d, i) =>
            m.scope(`door ${i + 1}`, () => {
              // one plug leaf sliding toward the car's middle, its window riding on it (doors.ts)
              const b = box(d.box);
              const mid = (body.plan[0]![0] + body.plan[body.plan.length - 1]![0]) / 2;
              c.door(body, s, b, "bands", {
                seam: 0.025,
                opens: { kind: "plug", leaves: 1, toward: (b.x0 + b.x1) / 2 < mid ? "high" : "low" },
                leafWork: (clip) => {
                  // the band's own colour on the door (the Atlantique's red)
                  const r = L.door ? clip({ ...b, y0: 1.67, y1: N.band1 - 0.01 }) : null;
                  if (r) c.sidePanel(body, L.door!, s, r, 0.014, 0.003);
                  const w = clip(box(d.glass));
                  if (w) c.window(body, s, w, { frame: "frame", fw: 0.04 });
                },
              });
            }),
          ),
        );
        const k = coachSkin((d) => c.X(length - d));
        // the ventilation louvres in the skirt behind the front bogie
        m.scope("skirt louvres", () => {
          const at = unit === "endCoach" ? 9.2 : 4.4;
          for (let i = 0; i < 4; i++) {
            const d = at + i * 0.62;
            sidePaint(m, k, s, "louvre", [[d, 0.42], [d + 0.46, 0.42], [d + 0.4, 0.8], [d - 0.06, 0.8]], 0.006);
          }
        });
        if (unit === "endCoach") {
          const h = fairingSkin((d) => c.X(length - d));
          m.scope("fairing louvres", () => {
            sidePaint(m, h, s, "louvre", boxPoly(0.45, 1.2, 3.42, 3.76), 0.006);
            for (let i = 0; i < 3; i++) sidePaint(m, h, s, "grille", boxPoly(0.48, 1.17, 3.47 + i * 0.1, 3.52 + i * 0.1), 0.01);
          });
        }
      });
    // the fairing that carries the power car's roof line on over the end coach
    if (unit === "endCoach") m.scope("roof fairing", () => fairing(m, (d) => c.X(length - d)));
  });
  // a coupler end: the gangway's rubber to the end face and the centre coupler
  const gangway = (e: number, wall: number, face: number) =>
    m.scope("gangway", () => {
      const [a, b] = [c.X(wall) - e * 0.02, c.X(face)].sort((p, q) => p - q) as [number, number];
      for (const z of [-1, 1]) block(m, "rubber", a, b, 1.1 * ky, 3.3 * ky, ...side(z, 0.5, 0.75));
      block(m, "rubber", a, b, 3.1 * ky, 3.3 * ky, -0.5, 0.5);
    });
  if (rearEnd === "coupler")
    m.scope("rear end", () => {
      if (gangways) gangway(-1, B(rear), 0.02);
      m.scope("coupler", () => centreCoupler(m, -1, c.X(B(rear) + 0.9), c.X(0), 1.0));
    });
  if (unit === "endCoach")
    m.scope("front end", () => {
      if (gangways) gangway(1, B(front), length - 0.02);
      m.scope("coupler", () => centreCoupler(m, 1, c.X(B(front) - 0.9), c.X(length), 1.0));
    });
  m.scope("running gear", () => {
    const own = (b: number) => unitBogie(c, c.X(b), { wb: TGV_TRAILER_WHEELBASE, r: 0.46, motor: true, top: 0.88 * ky, air: true, frame: 1.0 });
    if (unit === "endCoach") m.scope("bogie", () => own(bFront));
    if (rearEnd === "coupler") m.scope("rear bogie", () => own(bRear));
    m.scope("underframe", () => {
      const mid = (B(rear) + B(front)) / 2;
      for (const d of [-1.4, 0, 1.4]) block(m, "equipment", c.X(mid + d - 0.55), c.X(mid + d + 0.55), 0.25, 0.86 * ky, -0.95, 0.95);
    });
  });
}

/**
 * Half a Jacobs bogie at a joint (Factory x `xj`), reaching into the car along
 * d: one wheelset 1.5 m from the joint, its axle boxes and primary coils, the
 * side frame and the bolster up to the joint plane, and the air spring beside
 * it. A Jacobs bogie is the two halves either side of the joint, 3.0 m
 * wheelbase on 920 mm wheels, centred on it.
 */
function jacobsHalf(c: Coach, xj: number, d: number): void {
  const m = c.m;
  const r = 0.46;
  const ay = r * Math.cos(Math.PI / 24);
  const xw = xj + d * TGV_TRAILER_WHEELBASE / 2;
  const span = (a: number, b: number) => [xj + d * a, xj + d * b].sort((p, q) => p - q) as [number, number];
  m.scope("wheelset", () => c.wheelset(xw, r));
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      block(m, "bogie", ...span(0.002, 1.5 - 0.25), ay - 0.08, ay + 0.12, ...side(s, 0.93, 1.07));
      block(m, "bogie", ...span(1.5 - 0.25, 1.5 + 0.42), ay + 0.06, ay + 0.24, ...side(s, 0.93, 1.07));
      block(m, "bogie", ...span(1.5 - 0.16, 1.5 + 0.16), ay - 0.12, ay + 0.06, ...side(s, 0.9, 1.1));
      for (const k of [-0.24, 0.24]) coil(m, "spring", xw + k, s * 1.0, ay - 0.02, ay + 0.06, 0.06, 1, 8);
      // the air spring under the joint's bolster, beside the joint plane
      const bag = [xj + d * 0.32, s * 1.0] as const;
      m.prism("rubber", ngon(10, 0.18, 0, bag[0], bag[1]), ay + 0.12, 0.72 * TGV_K_Y_COACH + 0.06);
    }
    block(m, "bogie", ...span(0.002, 0.55), 0.72 * TGV_K_Y_COACH + 0.06, 0.88 * TGV_K_Y_COACH, -1.05, 1.05);
    block(m, "bogie", ...span(0.6, 0.72), ay - 0.06, ay + 0.1, -0.93, 0.93);
  });
  m.scope("brakes", () => {
    const [a, b] = span(1.5 - r - 0.1, 1.5 - r - 0.02);
    for (const s of [-1, 1]) block(m, "underframe", a, b, ay - 0.07, ay + 0.07, ...side(s, 0.56, 0.74));
  });
}

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const TGV_GAME: GameProperties = {
  weight: 40,
  power: 3240,
  maxspeed: 280,
  accel: null,
  variants: [
    { params: { livery: "atlantique" }, maxspeed: 300 },
    { params: { cars: "2", livery: "atlantique", unit: "set" }, power: 0, maxspeed: 300 },
    { params: { cars: "2", unit: "set" }, power: 0, maxspeed: 300 },
    { params: { cars: "3", livery: "atlantique", unit: "set" }, power: 0, maxspeed: 300 },
    { params: { cars: "3", unit: "set" }, power: 0, maxspeed: 300 },
    { params: { cars: "4", livery: "atlantique", unit: "set" }, power: 0, maxspeed: 300 },
    { params: { cars: "4", unit: "set" }, power: 0, maxspeed: 300 },
    { params: { cars: "5", livery: "atlantique", unit: "set" }, power: 0, maxspeed: 300 },
    { params: { cars: "5", unit: "set" }, power: 0, maxspeed: 300 },
    { params: { cars: "6", livery: "atlantique", unit: "set" }, power: 0, maxspeed: 300 },
    { params: { cars: "6", unit: "set" }, power: 0, maxspeed: 300 },
    { params: { livery: "atlantique", unit: "set" }, power: 0, maxspeed: 300 },
    { params: { unit: "set" }, power: 0 },
    ...trainVariants(),
  ],
};

/**
 * The full trains' figures: the vehicles added up (the power cars at the
 * design's 40 t and 3,240 kW each, the trailers at the sets' 40 t a set), the
 * power the two power cars'; 280 km/h for the Sud-Est, 300 for the Atlantique.
 * The default four cars are named by the unit alone.
 */
function trainVariants(): NonNullable<GameProperties["variants"]> {
  const out: NonNullable<GameProperties["variants"]> = [];
  for (const livery of ["pse", "atlantique"] as const)
    for (let n = TGV_TRAIN_MIN_CARS; n <= TGV_TRAIN_MAX_CARS; n++)
      out.push({
        params: { ...(livery === "pse" ? {} : { livery }), ...(n === 4 ? {} : { trainCars: String(n) }), unit: "train" },
        weight: 2 * 40 + 40,
        power: 2 * 3240,
        ...(livery === "pse" ? {} : { maxspeed: 300 }),
      });
  return out;
}

export const TGV_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-tgv", game: TGV_GAME, title: "TGV", build: tgv, buildLod: tgvLod, lodTriangles: TGV_LOD, params: TGV_PARAMS, catalog: EMU_CATALOG, references: "tgv" },
];

export type { Box };
