// The NS Mat '54 "Hondekop" (dog's head), the electric units of 1956 - 1962, on the series kit (shinkansen.ts) with its
// own face (nlMat54Face.ts) and cars (nlMat54Car.ts). The four-car ElD-4 (Bo'Bo' + 2'2' + 2'2' + Bo'Bo') is drawn:
// BDk, B, A and Bk, each cab car with two pantographs, behind the cab and over the inner end. The two-car ElD-2
// (ABDk + Bk, 321 - 393) is offered as the ElD-4's two cab cars. Two units:
// - "green": the museum unit 766, green with cream lines, the cream moustache and V, diamond pantographs;
// - "yellowGrey": 790 (778 until 1970), yellow with the blue window bands, blue doors and black NS emblems, the grey
//   band through the headlights, single-arm pantographs.
// Not the Mat '46 "Muizenneus" (nlMat46.ts) nor the Mat '64 (nlPlanV.ts). See docs/models/netherlands-trains.md.

import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import type { Pt } from "./sliceLoft.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { rounded } from "./nlMat46Face.ts";
import { chin, coupler, COUPLER_Y, CROWN, FOOT, GREY_BAND, HALF_W, JOIN, LEAN, mat54Face, MOUSTACHE, REACH, SHOULDER } from "./nlMat54Face.ts";
import {
  bandFields, BAND_Y, bogie, cabStep, CAR_DOORS, CAR_WINDOWS, DOOR_W, DOOR_Y, END_BOGIES, MID_BODY, MID_BOGIES, PANTO, PANTO_REAR, pantograph, pantographSeat, roof, sideFittings, skirt, soleBars, TIP_TO_END, WHEEL_R, WHEELBASE, WINDOW_Y, type Mat54Car,
} from "./nlMat54Car.ts";

type Kind = "green" | "yellowGrey";
const NUMBERS: Record<Kind, string> = { green: "766", yellowGrey: "790" };

/** A leaf's tall narrow window: its width, sill and head, and how far apart a door's two stand. */
const LEAF = { w: 0.44, y: [2.03, 2.94] as const, pair: 0.68 };
const LEAF_FRAMES = [true, false].flatMap((inner) => [-1, 1].map((k) => {
  const q = DOOR_W / 2 + (k * LEAF.pair) / 2, h = LEAF.w / 2, t = 0.026;
  return { mat: "windowRim", inner, pts: rounded([[q - h - t, LEAF.y[0] - t], [q + h + t, LEAF.y[0] - t], [q + h + t, LEAF.y[1] + t], [q - h - t, LEAF.y[1] + t]], 0.11) };
}));

function mat54Livery(kind: Kind, car: Mat54Car): ShinkansenLivery {
  const museum = kind === "green", body = museum ? "green" : "yellow";
  return {
    title: museum ? "NS green" : "NS yellow, grey", number: NUMBERS[kind],
    palette: {
      green: c("#17704a", 0.32), yellow: c("#ffc917", 0.4), cream: c("#e9dcae", 0.4), band: c("#1d3d63", 0.4), doorBlue: c("#24384f", 0.45), snor: c("#4a4e52", 0.45),
      roofG: c(museum ? "#74797a" : "#3a3e41", 0.6), roofSheet: c(museum ? "#8a8f90" : "#4a4e51", 0.6), roofEdge: c(museum ? "#5f6465" : "#2d3032", 0.65), busbar: c("#8b7f6d", 0.5), cable: c("#1f2123", 0.7),
      chinG: c(museum ? "#5d6263" : "#3c4043", 0.6), skirtG: c(museum ? "#6f716c" : "#2f3133", 0.75), skirtDark: c(museum ? "#4f514d" : "#1f2122", 0.8), under: c("#222222", 0.85), recess: c("#141516", 0.9), stepBox: c(museum ? "#5a5c58" : "#7d8285", 0.7), stepTread: c("#4b4d4b", 0.75),
      paneRim: c(museum ? "#d8d9ce" : "#2b2d2f", 0.4), paneFrame: c("#c3c8ca", 0.3), windowRim: c(museum ? "#c9cbc0" : "#8f969a", 0.35), windowFrame: c(museum ? "#c9cbc0" : "#15181b", 0.4), lightBar: c("#d5d8d6", 0.35), rubber: c("#1b1d1f", 0.6), gutter: c("#1c2321", 0.6),
      cabGlass: { color: "#2a3338", metallic: 0.35, roughness: 0.08, glass: true }, glass: { color: "#2a3338", metallic: 0.35, roughness: 0.08, glass: true },
      seam: c(museum ? "#0c3f2a" : "#6a560f", 0.6), hinge: c(museum ? "#13603f" : "#3a3a34", 0.5), handle: c("#b9bdbe", 0.35), rail: c(museum ? "#1a7a51" : "#2b2c2c", 0.45), ladder: c("#125a3b", 0.45), boxPaint: c(museum ? "#156a46" : "#f2bd12", 0.45),
      lampFairing: c(museum ? "#e9dcae" : "#4a4e52", 0.4), lampRim: c(museum ? "#0f5a39" : "#2b2e31", 0.4), lampRim2: c("#2a2c2e", 0.5), lampRing: c("#cfd2d2", 0.3), bolt: c("#7f8380", 0.6),
      lampHead: { color: "#efe6b8", roughness: 0.2, lamp: { role: "head" } }, lampTail: { color: "#b3413f", roughness: 0.25, lamp: { role: "tail" } },
      plate: c(museum ? "#e9dcae" : "#33373a", 0.4), plateRim: c(museum ? "#f3ead0" : "#26292b", 0.4), plateInk: c(museum ? "#efe6c6" : "#73787b", 0.5), grille: c("#3c4043", 0.6),
      couplerRed: c("#c8242a", 0.4), couplerDark: c("#1c1e20", 0.6), couplerGrey: c("#565b5e", 0.6), couplerPale: c("#d5d8d8", 0.5), hose: c("#17181a", 0.75),
      lettering: c(museum ? "#eee8d0" : "#1d1e20", 0.5), logo: c("#17191b", 0.5), sign: c("#f2f3f0", 0.5), classMark: c("#f2f3f0", 0.5),
      pantograph: c("#55595b", 0.55), insulator: c("#5a4137", 0.5),
      bogie: c("#3a3834", 0.85), bogieLight: c("#4c4943", 0.85), pipe: c("#5f5b53", 0.7), spring: c("#57534b", 0.75), wheel: c("#35322f", 0.8), steel: c("#6b6763", 0.5), shroud: c("#1b1d1e", 0.85),
    },
    bands: museum ? [[0, 0.95, "cream"], [0.95, SHOULDER, "green"], [SHOULDER, 9, "roofG"]] : [[0, SHOULDER, "yellow"], [SHOULDER, 9, "roofG"]],
    front: museum ? [[0, 1.0, "cream"], [1.0, 9, "green"]] : [[0, 9, "yellow"]],
    frontD: 0,
    ...(museum
      ? { endSweeps: [{ mat: "cream", face: true, front: MOUSTACHE.front, back: MOUSTACHE.back }],
        // the V: the sill's cream band cut by green, the cream wedge over it
        faceFields: [{ mat: "green", pts: [[-0.72, 1.001], [0, 0.862], [0.72, 1.001]] as Pt[] }, { mat: "cream", pts: [[-0.62, 1.1], [0, 0.905], [0.62, 1.1]] as Pt[] }] }
      : { faceFields: [{ mat: "snor", pts: rounded([[-GREY_BAND.hw, GREY_BAND.y[0]], [GREY_BAND.hw, GREY_BAND.y[0]], [GREY_BAND.hw, GREY_BAND.y[1]], [-GREY_BAND.hw, GREY_BAND.y[1]]], 0.215, 4) }],
        doors: [[0, 9, "doorBlue"] as const],
        sideFields: car === "BDk" || car === "Bk" ? { end: bandFields(car) } : { end: bandFields("Bk"), middle: bandFields(car) },
        // the luggage room's door keeps the side's colours
        ...(car === "BDk" ? { endCarDoorsEach: [[[0, BAND_Y[0], "yellow"], [BAND_Y[0], BAND_Y[1], "band"], [BAND_Y[1], 9, "yellow"]] as const, undefined, undefined] } : {}),
        lodSides: [[0, BAND_Y[0], "yellow"], [BAND_Y[0], BAND_Y[1], "band"], [BAND_Y[1], SHOULDER, "yellow"], [SHOULDER, 9, "roofG"]] as const }),
    leafShapes: LEAF_FRAMES,
    roof: "roofG", skirt: body,
  };
}

const layoutOf = (car: Mat54Car): SeriesLayout => {
  const off = car === "BDk" || car === "Bk" ? JOIN : 0;
  return { doors: CAR_DOORS[car].map(([a, e], i) => [a - off, e - off, i % 2 === 0 ? 1 : -1] as const), windows: CAR_WINDOWS[car].map(([a, e]): Pt => [a - off, e - off]) };
};

function mat54(kind: Kind): ShinkansenSeries {
  const museum = kind === "green", number = NUMBERS[kind];
  const liveriesOf = (car: Mat54Car): Record<string, ShinkansenLivery> => ({ green: mat54Livery("green", car), yellowGrey: mat54Livery("yellowGrey", car) });
  const fittingsOf = (middle: Mat54Car): NonNullable<ShinkansenSeries["fittings"]> => (m, b, X, at) => {
    const car: Mat54Car = at.end ? (at.rearEndCar ? "Bk" : "BDk") : middle, T = (d: number): number => X(d - JOIN);
    for (const s of [1, -1] as const) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, b, X, s, car, museum, number));
    m.scope("roof", () => roof(m, b, X, car));
    m.scope("skirt", () => skirt(m, X, car));
    m.scope("sole bars", () => soleBars(m, X, car));
    if (!at.end) return;
    m.scope("chin", () => chin(m, T));
    m.scope("coupler", () => coupler(m, T));
    m.scope("cab step", () => cabStep(m, X));
    // the second pantograph, over the inner end, always folded
    m.scope("rear pantograph", () => { pantographSeat(m, T(PANTO_REAR)); pantograph(m, T(PANTO_REAR), false, museum); });
  };
  return {
    // over the couplers: the ElD-2 51.12 m, the ElD-4 99.26 m (de.wikipedia "NS-Baureihe Mat '54")
    endLength: TIP_TO_END + REACH + 0.25, midLength: MID_BODY + 0.5, W: HALF_W, Y: 0.95, S: SHOULDER, C: CROWN, lean: LEAN, B: FOOT, A: FOOT + 0.01, tiltSection: { wa: 1, wl: 1 }, bodyStep: 4, arc: 6,
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: mat54Face(museum, number),
    windows: [WINDOW_Y], windowW: 1.22, pitch: 1.65, windowCornerR: 0.15, windowFrameMat: "windowFrame",
    door: [DOOR_Y[0], DOOR_Y[1], LEAF.y[0], LEAF.y[1]], doorW: DOOR_W, doorGlassW: LEAF.w, doorGlassPair: LEAF.pair, doorGlassR: 0.085,
    layout: { end: layoutOf("BDk"), middle: layoutOf("B") },
    rearEnd: { layout: layoutOf("Bk") },
    leadEnd: { liveries: liveriesOf("BDk") },
    middleCarAt: (_n, k) => (k === 2 ? { layout: { end: layoutOf("BDk"), middle: layoutOf("A") }, liveries: liveriesOf("A"), fittings: fittingsOf("A") } : undefined),
    bogieCentres: 17.0, wheelR: WHEEL_R, wheelbase: WHEELBASE, endBogies: [END_BOGIES[0] - JOIN, END_BOGIES[1] - JOIN], midBogies: MID_BOGIES,
    drawBogie: (m, x) => bogie(m, x), couplerY: COUPLER_Y, wholeSkirt: true, noDoorStep: true, ownCabCoupler: true, ownNumbers: true,
    jointShroudProfile: [[-1.3, FOOT + 0.05], [1.3, FOOT + 0.05], [1.28, SHOULDER - 0.03], [0.8, 3.62], [0, CROWN - 0.06], [-0.8, 3.62], [-1.28, SHOULDER - 0.03]],
    // the pantograph behind the leading cab raised, every other one folded
    pantograph: museum ? "diamond" : "single", pantographD: PANTO, endPantograph: true, trailingLowered: true, pantographSeat: CROWN,
    drawPantograph: (m, x, _roofY, raised) => pantograph(m, x, raised, museum), pantographFittings: (m, x) => pantographSeat(m, x),
    fittings: fittingsOf("B"),
    // the belly between the bogies and the chin in the distant model
    lodEndPatches: [{ d: [6.9, TIP_TO_END - 5.8], hw: 1.3, y: [0.3, FOOT + 0.01], mat: "skirtG" }, { d: [0.25, 1.3], hw: 1.15, y: [0.3, FOOT + 0.01], mat: "chinG" }],
    cars: [2, 4],
    liveries: liveriesOf("B"),
    // ElD-2 110 t and 680 kW, ElD-4 210 t (two motor cars and two trailers)
    weight: { end: 55, middle: 50 }, power: 340, maxspeed: 140,
  };
}

export const MAT54: ShinkansenSeries = mat54("green");
const MAT54_YELLOW = mat54("yellowGrey");
/** The unit of a set of values: 766 or 790, by the livery. */
export function mat54Series(v?: { livery?: string }): ShinkansenSeries { return v?.livery === "yellowGrey" ? MAT54_YELLOW : MAT54; }
