// The ICE 2's cars behind their shared head (deIce2Nose.ts): the class 402 power car, the coach and the class
// 808 driving trailer, with their own doors, windows, sill panels, roofs and running gear. The bodies are the
// ICE 1's family (its roof, grilles and lettering are drawn by ice1Cars.ts), with a fuller shoulder, one
// unbroken window band and doors with an oval light.
//
// Measured with the cameras of deIce2Nose.ts (assets/db-ice2/SOURCES.md). Lengthways everything is `d`, metres
// behind the car's front coupling plane (the head's tip); heights are metres over the rail; side `s` is +1 at +z.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import { Coach, type Pt, type Volume } from "./csdCoachParts.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { centreCoupler } from "./emuParts.ts";
import { boxPoly, sidePaint, sideText, type SideSkin } from "./tgvFace.ts";
import { edgeAt } from "./seriesCab.ts";
import { roundOutline, skinLine } from "./ice1Face.ts";
import { endWall, floors, grilles, ICE1_PALETTE, iceLetters, powerRoof, sideLogo } from "./ice1Cars.ts";
import { drawIce2Nose, ICE2_CENTRE, ICE2_HALF, ICE2_NOSE, ice2Half, ICE2_STRIPE, noseDepth, PALE } from "./deIce2Nose.ts";
import { LOD_GLASS, type LodPart } from "./lodKit.ts";
import { bogieParts, coachBody, roofPart, type UnitBody, type UnitEnd } from "./lodUnits.ts";

/** One car of the ICE 2. */
export type Ice2Unit = "powerCar" | "coach" | "drivingTrailer";
/** Lengths over the coupling planes: the half train's published 205.36 m, a 20.56 m power car and seven cars of 26.4 m. */
export const ICE2_LENGTH: Readonly<Record<Ice2Unit, number>> = { powerCar: 20.56, coach: 26.4, drivingTrailer: 26.4 };
/** Bogie centres: the power car's 11.46 m apart, the coaches' 19.0 m; the driving trailer's leading one stands back behind its apron. */
export const ICE2_BOGIES: Readonly<Record<Ice2Unit, readonly [number, number]>> = { powerCar: [5.0, 16.46], coach: [3.7, 22.7], drivingTrailer: [4.7, 22.7] };
/** Each car's end walls inside its front and rear coupling planes. */
export const ICE2_WALLS: Readonly<Record<Ice2Unit, readonly [front: number, rear: number]>> = { powerCar: [0, 0.05], coach: [0.15, 0.15], drivingTrailer: [0, 0.15] };
/** The units photographed: 402 021 at Berlin Ostbahnhof (its number legible on the side), 808 003 at Hannover (named by the photographer). */
export const ICE2_NUMBERS = { powerCar: "402 021-0", drivingTrailer: "808 003-8" } as const;

export const ICE2_PALETTE: Record<string, MaterialSpec> = {
  ...ICE1_PALETTE,
  white: { color: "#f4f4f2", roughness: 0.4 },
  pale: { color: "#d9dcdc", roughness: 0.5 },
  red: { color: "#ec0016", roughness: 0.42 },
  skirt: { color: "#b2b4b2", roughness: 0.7 },
  gap: { color: "#2b2d2f", roughness: 0.8 },
  seam: { color: "#83888a", roughness: 0.8 },
  horn: { color: "#9a9ea0", metallic: 0.4, roughness: 0.4 },
  grille: { color: "#454240", roughness: 0.8 },
  slat: { color: "#5b5754", roughness: 0.7 },
  lampRim: { color: "#dfe3e5", roughness: 0.35 },
  lampBox: { color: "#69737c", metallic: 0.2, roughness: 0.25 },
  gaiter: { color: "#625d56", roughness: 0.85 },
  gaiterFold: { color: "#4b4741", roughness: 0.9 },
  lettering: { color: "#c9cac6", roughness: 0.5 },
  classMark: { color: "#d8dcdc", roughness: 0.5 },
  bogieFrame: { color: "#474a4c", roughness: 0.75 },
  axleBox: { color: "#3b3e40", roughness: 0.7 },
  damper: { color: "#8a8b84", roughness: 0.55 },
  tyre: { color: "#6a6661", metallic: 0.3, roughness: 0.5 },
  wheelDisc: { color: "#4a4744", roughness: 0.65 },
  hose: { color: "#6f706b", roughness: 0.7 },
};

const SILL = ICE2_NOSE.sill;
/** The belly between and beyond the bogies, [z, y]: tucked in and round. */
const BELLY: readonly Pt[] = [[0.95, 0.22], [1.25, 0.32], [1.42, 0.5]];
const SECTION: Pt[] = [...[...BELLY, ...ICE2_HALF].filter(([z]) => z > 0).map(([z, y]): Pt => [-z, y]).reverse(), ...BELLY, ...ICE2_HALF];
const HW: Pt[] = [...BELLY, ...ICE2_HALF].map(([z, y]): Pt => [y, z]);
const KINKS = HW.map((p) => p[0]);
const BANDS: Volume["bands"] = [[0.22, SILL, "skirt"], [SILL, ICE2_STRIPE[0], "white"], [ICE2_STRIPE[0], ICE2_STRIPE[1], "red"], [ICE2_STRIPE[1], PALE, "pale"], [PALE, 3.8, "white"]];

/** The openings over the bogies: a head's from its apron back; the bellies close behind them. */
const GAPS: Readonly<Record<Ice2Unit, ReadonlyArray<readonly [number, number]>>> = {
  powerCar: [[ICE2_NOSE.apron, 7.42], [13.7, 18.85]],
  coach: [[1.4, 6.0], [20.4, 25.0]],
  drivingTrailer: [[ICE2_NOSE.apron, 6.95], [20.4, 25.0]],
};
/** The power car's painted body ends here; the grey rubber wall between it and the first coach follows. */
export const ICE2_POWER_END = 19.92;
/** The well in the power car's roof that the pantograph stands in, d. */
const WELL: readonly [number, number] = [14.9, 19.7];
/** Passenger doors, d of their outlines, and their heights. */
export const ICE2_DOORS: Readonly<Record<"coach" | "drivingTrailer", ReadonlyArray<readonly [number, number]>>> = { coach: [[0.55, 1.57], [24.83, 25.85]], drivingTrailer: [[7.2, 8.22], [24.83, 25.85]] };
const DOOR_Y: readonly [number, number] = [1.2, 3.41];
/** The window band, d and heights. */
export const ICE2_WINDOWS: Readonly<Record<"coach" | "drivingTrailer", readonly [number, number]>> = { coach: [1.98, 24.42], drivingTrailer: [9.06, 24.6] };
export const ICE2_BAND: readonly [number, number] = [2.03, 2.83];

/** A car's shell behind its head (or from its front wall), in body metres (0 the rear coupling plane). */
export function ice2Volume(unit: Ice2Unit): Volume {
  const L = ICE2_LENGTH[unit], power = unit === "powerCar", b = (d: number) => L - d;
  const d0 = unit === "coach" ? 0.15 : ICE2_NOSE.join, d1 = power ? ICE2_POWER_END : L - 0.15;
  const pts: Pt[] = [[d0, unit === "coach" ? 0.22 : SILL]];
  for (const [g0, g1] of GAPS[unit]) {
    if (g0 > d0) pts.push([g0, 0.22], [g0 + 0.05, SILL]);
    pts.push([g1 - 0.05, SILL], [g1, 0.22]);
  }
  pts.push([d1, 0.22]);
  return {
    name: "body", section: SECTION, plan: [[b(d1), 1.51], [b(d0), 1.51]], bands: BANDS,
    bottom: pts.map(([d, y]): Pt => [b(d), y]).reverse(),
    ...(power ? { top: [[b(d1), 3.8], [b(WELL[1]) - 0.01, 3.8], [b(WELL[1]), 3.57], [b(WELL[0]), 3.57], [b(WELL[0]) + 0.01, 3.8], [b(d0), 3.8]] as Pt[] } : {}),
  };
}

const OUT = (s: number): Vec3 => [0, 0.1, s];

/** Draws a car into `m`, centred on x = 0 facing +X; in a train without its gangway diaphragms. */
export function drawIce2Car(m: MeshBuilder, unit: Ice2Unit, inTrain = false): void {
  const L = ICE2_LENGTH[unit], c = new Coach(ICE2_PALETTE, L / 2, m);
  const X = (d: number) => L / 2 - d;
  const v = ice2Volume(unit), k: SideSkin = { X, hw: (y) => edgeAt(HW, y), kinks: KINKS };
  if (unit !== "coach") m.scope("cab", () => drawIce2Nose(m, L / 2, unit));
  if (unit !== "powerCar") v.openings = [1, -1].flatMap((s) => ICE2_DOORS[unit].map(([a, b]) => c.doorOpening(s, bodyBox(L, a, b, ...DOOR_Y), 0.02)));
  m.scope("body", () => {
    c.volume(v);
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        if (unit === "powerCar") powerSide(m, k, s, L);
        else carSide(c, v, k, s, unit);
      });
  });
  if (unit === "powerCar") {
    m.scope("gaiter", () => gaiter(m, X));
    m.scope("rear end", () => endWall(m, X(L - 0.05), -1, inTrain ? null : X(L) + 0.012, true));
    m.scope("roof equipment", () => powerRoof(m, X, WELL[1]));
  } else
    for (const e of unit === "coach" ? [1, -1] : [-1])
      m.scope(e > 0 ? "front end" : "rear end", () => endWall(m, e * (L / 2 - 0.15), e, inTrain ? null : e * (L / 2 - 0.012), false));
  m.scope("couplers", () => { for (const e of unit === "coach" ? [1, -1] : [-1]) centreCoupler(m, e, e * (L / 2 - 1.05), (e * L) / 2, 0.97); });
  m.scope("running gear", () => {
    ICE2_BOGIES[unit].forEach((d, i) => m.scope(`bogie ${i + 1}`, () => m.bogie(() => (unit === "powerCar" ? powerBogie(m, X(d)) : trailerBogie(m, X(d), i === 0 ? 1 : -1)))));
    floors(m, X, GAPS[unit].map(([a, b]): [number, number] => [Math.max(a, unit === "coach" ? 0 : ICE2_NOSE.join - 0.08), b]));
  });
}

/** A side box by d in body metres. */
const bodyBox = (L: number, d0: number, d1: number, y0: number, y1: number) => ({ x0: L - d1, x1: L - d0, y0, y1 });

/** The grey rubber wall that closes the gap behind the power car, inside the body's outline, with its folds. */
function gaiter(m: MeshBuilder, X: (d: number) => number): void {
  const ring = (by: number): Ring => { const h: Pt[] = [...BELLY.slice(1), ...ICE2_HALF].map(([z, y]): Pt => [Math.max(0, z - by), y > 3 ? y - by : y < 0.4 ? y + by : y]); return [...h, ...h.slice(0, -1).map(([z, y]): Pt => [-z, y]).reverse()]; };
  const a = ring(0.03), b = ring(0.012);
  m.sweep("gaiter", "x", a, X(ICE2_LENGTH.powerCar - 0.05), a, X(ICE2_POWER_END));
  for (const d of [20.06, 20.24, 20.42]) m.sweep("gaiterFold", "x", b, X(d + 0.03), b, X(d - 0.03));
}

/** The line over the sill panels, the panels' joints and the belly's. */
function sillPanels(m: MeshBuilder, k: SideSkin, s: number, d0: number, d1: number, joints: readonly number[], belly: readonly number[]): void {
  const S = (d: number, y: number): Vec3 => [k.X(d), y, s * (k.hw(y) + 0.006)];
  m.scope("sill panels", () => {
    skinLine(m, "gap", S, [[d0, ICE2_NOSE.line], [d1, ICE2_NOSE.line]], OUT(s), 0.011, 30);
    for (const d of joints) skinLine(m, "seam", S, [[d, ICE2_NOSE.line], [d, SILL + 0.004]], OUT(s), 0.012, 1);
    for (const d of belly) skinLine(m, "seam", S, [[d, SILL], [d, 0.5], [d, 0.32]], OUT(s), 0.012, 1);
  });
}

/** The power car's side: two machine-room grilles, the crew door shut between its rails, steps, lettering, number. */
function powerSide(m: MeshBuilder, k: SideSkin, s: number, L: number): void {
  const S = (d: number, y: number): Vec3 => [k.X(d), y, s * (k.hw(y) + 0.007)];
  m.scope("grilles", () => {
    grilles(m, k, s, 4.2, 6.14, 2.57, 3.22);
    grilles(m, k, s, 15.37, 17.8, 2.57, 3.22);
  });
  // the crew door has no window and stays shut: its outline, two handles on the side away from the hinge
  m.scope("crew door", () => {
    skinLine(m, "gap", S, roundOutline(6.42, 7.0, 1.4, 3.22, 0.12), OUT(s), 0.012, 0.3);
    for (const d of [6.29, 7.13]) {
      sidePaint(m, k, s, "seam", boxPoly(d - 0.045, d + 0.045, 1.37, 2.62), 0.006);
      m.rod("gap", [k.X(d), 1.4, s * (k.hw(1.4) + 0.018)], [k.X(d), 2.0, s * (k.hw(2.0) + 0.022)], 0.016, 6);
      m.rod("gap", [k.X(d), 2.0, s * (k.hw(2.0) + 0.022)], [k.X(d), 2.6, s * (k.hw(2.6) + 0.018)], 0.016, 6);
    }
    const h = s > 0 ? 6.89 : 6.53;
    for (const y of [1.6, 2.25]) {
      sidePaint(m, k, s, "slot", boxPoly(h - 0.06, h + 0.06, y - 0.11, y + 0.11), 0.007);
      sidePaint(m, k, s, "horn", boxPoly(h - 0.05, h + 0.05, y + 0.02, y + 0.055), 0.012);
    }
  });
  m.scope("steps", () => {
    for (const [y0, y1] of [[1.11, 1.27], [0.775, 0.915]] as const) {
      sidePaint(m, k, s, "seam", boxPoly(6.44, 6.8, y0 - 0.02, y1 + 0.02), 0.007);
      sidePaint(m, k, s, "slot", boxPoly(6.465, 6.775, y0, y1), 0.012);
    }
    for (const d of [6.46, 6.78]) block(m, "hose", k.X(d + 0.014), k.X(d - 0.014), 0.44, 0.72, ...side(s, 1.37, 1.4));
    block(m, "hose", k.X(6.8), k.X(6.44), 0.44, 0.475, ...side(s, 1.25, 1.43));
  });
  sillPanels(m, k, s, ICE2_NOSE.join, ICE2_POWER_END, [4.15, 5.72, 7.35, 8.05, 9.9, 13.6, 15.4, 17.1, 18.9], [9.2, 11.6]);
  m.scope("logo", () => sideLogo(m, k, s, 16.4, 0.75));
  m.scope("lettering", () => iceLetters(m, k, s, 10.62, 2.02));
  m.scope("number", () => sideText(m, k, s, "number", ICE2_NUMBERS.powerCar, 4.72, 5.44, 1.03, 0.115, 0.022, 0, 0.007));
  // the tail lamps' panel seam at the rear
  skinLine(m, "seam", S, [0.94, 1.79, 2.6, 3.05, 3.2].map((y): Pt => [L - 0.95, y]), OUT(s), 0.008, 4);
}

/** A coach's or the driving trailer's side: the unbroken dark band, plug doors with an oval light, the recesses and slots low down. */
function carSide(c: Coach, v: Volume, k: SideSkin, s: number, unit: "coach" | "drivingTrailer"): void {
  const m = c.m, L = ICE2_LENGTH[unit], cab = unit === "drivingTrailer";
  const S = (d: number, y: number): Vec3 => [k.X(d), y, s * (k.hw(y) + 0.007)];
  const [w0, w1] = ICE2_WINDOWS[unit], [y0, y1] = ICE2_BAND;
  m.scope("window band", () => {
    sidePaint(m, k, s, "rubberRim", boxPoly(w0, w1, y0, y1), 0.005);
    // one sheet from end to end, the panes' joints hairlines in it
    m.scope("glass", () => c.sidePanel(v, "glass", s, bodyBox(L, w0 + 0.025, w1 - 0.025, y0 + 0.025, y1 - 0.025), 0.012, 0.018));
    const n = Math.round((w1 - w0) / 2.05);
    m.scope("joints", () => { for (let i = 1; i < n; i++) { const d = w0 + ((w1 - w0) * i) / n; sidePaint(m, k, s, "rubberRim", boxPoly(d - 0.008, d + 0.008, y0 + 0.03, y1 - 0.03), 0.015); } });
    // the class numeral at the end by the logo
    const at = cab ? 23.1 : 3.2;
    sideText(m, k, s, "classMark", "2", at - 0.09, at + 0.09, 2.45, 0.27, 0.04, 0, 0.016);
  });
  m.scope("doors", () => ICE2_DOORS[unit].forEach(([a, b], i) => m.scope(`door ${i + 1}`, () => {
    ovalDoor(c, v, s, bodyBox(L, a, b, ...DOOR_Y), i === 0 ? "low" : "high");
    // the rain strip over it, the step's recess in the sill panels
    m.scope("rain strip", () => sidePaint(m, k, s, "seam", boxPoly(a - 0.08, b + 0.12, 3.515, 3.55), 0.008));
    m.scope("step", () => {
      sidePaint(m, k, s, "slot", boxPoly((a + b) / 2 - 0.27, (a + b) / 2 + 0.27, 0.77, 0.95), 0.012);
      sidePaint(m, k, s, "hose", boxPoly((a + b) / 2 - 0.2, (a + b) / 2 + 0.2, 0.785, 0.825), 0.017);
    });
  })));
  m.scope("roof vents", () => { for (const [a, b] of cab ? [[24.0, 24.6]] : [[1.85, 2.45], [24.0, 24.6]]) sidePaint(m, k, s, "seam", boxPoly(a!, b!, 3.53, 3.585), 0.007); });
  sillPanels(m, k, s, cab ? ICE2_NOSE.join : 0.17, L - 0.17, [...(cab ? [5.48, 6.9, 8.4] : [1.75, 3.4, 5.1, 6.3, 7.6, 8.9]), 11.3, 13.7, 14.9, 16.2, 18.4, 19.4, 21.2, 23.0, 24.6], [8.7, 11.0, 14.6, 19.0]);
  m.scope("recesses", () => {
    // the service panel's open recess, two pairs of drain slots
    sidePaint(m, k, s, "slot", boxPoly(9.42, 10.02, 0.75, 0.905), 0.012);
    sidePaint(m, k, s, "hose", boxPoly(9.5, 9.78, 0.765, 0.845), 0.017);
    for (const d of [11.56, 11.98, 12.74, 13.16]) sidePaint(m, k, s, "slot", boxPoly(d, d + 0.3, 0.75, 0.805), 0.012);
    // the two dark cooling slots cut up the belly ahead of the rear bogie
    for (const d of [16.5, 17.42]) sidePaint(m, k, s, "slot", boxPoly(d, d + 0.6, 0.27, 0.79), 0.012);
  });
  m.scope("logo", () => sideLogo(m, k, s, cab ? 23.05 : 3.55, 0.75));
  if (cab) {
    m.scope("lettering", () => iceLetters(m, k, s, 5.62, 2.02, 0.75));
    m.scope("number", () => sideText(m, k, s, "number", ICE2_NUMBERS.drivingTrailer, 13.0, 13.72, 1.05, 0.115, 0.022, 0, 0.007));
    skinLine(m, "seam", S, [PALE + 0.05, 2.6, 3.05, 3.2].map((y): Pt => [ICE2_NOSE.join + 0.01, y]), OUT(s), 0.006, 4);
  }
}

/** A plug door in its outline, one leaf sliding toward the car's middle, with a tall oval light in a pale rim. */
function ovalDoor(c: Coach, v: Volume, s: number, b: { x0: number; x1: number; y0: number; y1: number }, toward: "low" | "high"): void {
  const mid = (b.x0 + b.x1) / 2;
  // the seal the leaf shuts on: a narrow lip round the doorway behind the leaf's edge
  c.m.scope("seal", () => {
    const [x0, x1, y0, y1, t] = [b.x0 + 0.02, b.x1 - 0.02, b.y0 + 0.02, b.y1 - 0.02, 0.014];
    for (const f of [{ x0, x1: x0 + t, y0, y1 }, { x0: x1 - t, x1, y0, y1 }, { x0: x0 + t, x1: x1 - t, y0, y1: y0 + t }, { x0: x0 + t, x1: x1 - t, y0: y1 - t, y1 }]) c.sidePanel(v, "rubberRim", s, f, 0.0065, 0.0085);
  });
  c.door(v, s, b, "bands", {
    seam: 0.02,
    opens: { kind: "plug", leaves: 1, toward },
    leafWork: (clip) => {
      const w = clip({ x0: mid - 0.26, x1: mid + 0.26, y0: 1.93, y1: 2.95 }), g = clip({ x0: mid - 0.225, x1: mid + 0.225, y0: 1.965, y1: 2.915 });
      if (w) c.roundPanel(v, "rubberRim", s, w, 0.26, 0.015, 0.004, 6);
      if (g) c.roundPanel(v, "glass", s, g, 0.225, 0.02, 0.003, 6);
    },
  });
}

// ---------------------------------------------------------------------------
// running gear

/** A wheelset: tyres, dished discs and the axle, brake discs between the wheels. */
function wheelset(m: MeshBuilder, x: number, r: number, discs: readonly number[]): void {
  const N = 18, ay = r * Math.cos(Math.PI / N);
  m.scope("wheelset", () => {
    m.sweep("axleBox", "z", ngon(8, 0.09, 0, x, ay), -0.95, ngon(8, 0.09, 0, x, ay), 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tyre", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheelDisc", "z", ngon(14, r * 0.82, 0, x, ay), side(s, 0.8, 0.815));
      extrude(m, "axleBox", "z", ngon(8, r * 0.4, 0, x, ay), side(s, 0.815, 0.86));
    }
    for (const z of discs) m.sweep("wheelDisc", "z", ngon(12, 0.3, 0, x, ay), z - 0.05, ngon(12, 0.3, 0, x, ay), z + 0.05);
  });
}

/** A round spring or bag: rings of turning radius. */
function bag(m: MeshBuilder, mat: string, x: number, z: number, y0: number, y1: number, r: number, turns: number): void {
  const h = (y1 - y0) / turns;
  for (let i = 0; i < turns; i++) {
    m.loft(mat, ngon(8, r * 0.82, 0, x, z), y0 + i * h, ngon(8, r, 0, x, z), y0 + (i + 0.5) * h, false);
    m.loft(mat, ngon(8, r, 0, x, z), y0 + (i + 0.5) * h, ngon(8, r * 0.82, 0, x, z), y0 + (i + 1) * h, false);
  }
}

/** One half of a side frame from the bogie's middle to its end, [out from the middle, y] top and foot. */
function beam(m: MeshBuilder, xc: number, s: number, top: readonly Pt[], low: readonly Pt[], z0: number, z1: number): void {
  for (const e of [-1, 1]) {
    const t: Ring = top.map(([x, y]): [number, number] => [xc + e * x, y]), l: Ring = low.map(([x, y]): [number, number] => [xc + e * x, y]);
    if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, z0, z1));
    else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, z0, z1));
  }
}

/** The power car's bogie: 3.0 m between the axles, 1040 mm wheels, a deep frame hung low between them, motors, sand pipes and cables. */
function powerBogie(m: MeshBuilder, xc: number): void {
  const half = 1.5, r = 0.52, ay = r * Math.cos(Math.PI / 18);
  for (const dx of [-half, half]) wheelset(m, xc + dx, r, []);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      beam(m, xc, s, [[0, 0.7], [0.55, 0.705], [half + 0.62, 0.705]], [[0, 0.33], [0.55, 0.35], [half - 0.3, 0.575], [half + 0.62, 0.6]].map(([a, b]): Pt => [a!, b!]).filter((_, i) => i !== 1), 0.94, 1.1);
      for (const e of [-1, 1]) {
        const x = xc + e * half;
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.2, Math.PI / 8, x, ay), side(s, 0.88, 1.17));
          extrude(m, "damper", "z", ngon(10, 0.12, 0, x, ay), side(s, 1.17, 1.2));
          // the guide arm to the frame, the spring seats either side
          const arm: Ring = [[x - 0.4, 0.36], [x + 0.4, 0.36], [x + 0.4, 0.43], [x + 0.17, 0.52], [x - 0.17, 0.52], [x - 0.4, 0.43]];
          extrude(m, "axleBox", "z", arm, side(s, 0.93, 1.13));
          for (const q of [-0.3, 0.3]) bag(m, "rubber", x + q, s * 1.03, 0.42, 0.62, 0.095, 1);
        });
        // the sand pipe ahead of the wheel, the cable looping over to the motor
        m.rod("hose", [x + e * 0.62, 0.62, s * 0.86], [x + e * 0.52, 0.12, s * 0.8], 0.022, 5);
        const loop = [[0.5, 0.68], [0.68, 0.34], [0.98, 0.34], [1.1, 0.68]] as const;
        for (let i = 0; i + 1 < loop.length; i++) m.rod("hose", [xc + e * loop[i]![0], loop[i]![1], s * 1.2], [xc + e * loop[i + 1]![0], loop[i + 1]![1], s * 1.2], 0.018, 4);
        m.rod("damper", [x - e * 0.34, 0.4, s * 1.19], [x - e * 0.34, 0.7, s * 1.19], 0.042, 6);
      }
      m.scope("suspension", () => {
        for (const q of [-0.3, 0.3]) bag(m, "rubber", xc + q, s * 1.19, 0.44, 0.71, 0.12, 2);
        block(m, "bogieFrame", xc - 0.46, xc + 0.46, 0.36, 0.44, ...side(s, 1.0, 1.31));
        // the yaw damper along the frame
        m.rod("damper", [xc - 0.95, 0.6, s * 1.33], [xc - 0.3, 0.6, s * 1.33], 0.05, 8);
        m.rod("horn", [xc - 0.3, 0.6, s * 1.33], [xc + 0.1, 0.6, s * 1.33], 0.028, 6);
        for (const a of [-0.98, 0.1]) block(m, "bogieFrame", xc + a - 0.05, xc + a + 0.05, 0.52, 0.71, ...side(s, 1.1, 1.38));
      });
    }
    for (const dx of [-0.3, 0.3]) block(m, "bogieFrame", xc + dx - 0.16, xc + dx + 0.16, 0.36, 0.68, -0.94, 0.94);
    for (const e of [-1, 1]) block(m, "bogieFrame", xc + e * (half + 0.56) - 0.06, xc + e * (half + 0.56) + 0.06, 0.6, 0.7, -0.94, 0.94);
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const q = ngon(10, 0.27, 0, xc + e * (half - 0.66), 0.45);
      m.sweep("motor", "z", q, -0.56, q, 0.5);
    }
  });
}

/** A coach's bogie: 2.5 m between the axles, 920 mm wheels with brake discs, air springs over the frame, the big pale yaw damper toward `e`. */
function trailerBogie(m: MeshBuilder, xc: number, e: number): void {
  const half = 1.25, r = 0.46, ay = r * Math.cos(Math.PI / 18);
  for (const dx of [-half, half]) wheelset(m, xc + dx, r, [-0.36, 0.36]);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      beam(m, xc, s, [[0, 0.58], [0.5, 0.6], [half - 0.25, 0.7], [half + 0.5, 0.7]], [[0, 0.3], [0.5, 0.32], [half - 0.25, 0.545], [half + 0.5, 0.58]], 0.94, 1.09);
      for (const q of [-1, 1]) {
        const x = xc + q * half;
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.17, Math.PI / 8, x, ay), side(s, 0.88, 1.15));
          extrude(m, "damper", "z", ngon(10, 0.1, 0, x, ay), side(s, 1.15, 1.175));
          const arm: Ring = [[x - 0.34, 0.31], [x + 0.34, 0.31], [x + 0.34, 0.38], [x + 0.14, 0.45], [x - 0.14, 0.45], [x - 0.34, 0.38]];
          extrude(m, "axleBox", "z", arm, side(s, 0.93, 1.12));
          for (const a of [-0.25, 0.25]) bag(m, "rubber", x + a, s * 1.02, 0.37, 0.6, 0.08, 1);
          m.rod("damper", [x + q * 0.42, 0.34, s * 1.15], [x + q * 0.42, 0.69, s * 1.15], 0.045, 6);
          block(m, "bogieFrame", x + q * 0.42 - 0.05, x + q * 0.42 + 0.05, 0.6, 0.7, ...side(s, 1.0, 1.2));
        });
      }
      m.scope("suspension", () => {
        bag(m, "rubber", xc, s * 1.06, 0.58, 0.71, 0.25, 1);
        // the bracket under the body and the yaw damper from it along the frame
        m.slab("damper", [[xc - e * 0.12, 0.7, s * 1.24], [xc + e * 0.2, 0.7, s * 1.24], [xc + e * 0.26, 0.24, s * 1.24], [xc + e * 0.02, 0.24, s * 1.24]], [0, 0, s * 0.09]);
        m.rod("damper", [xc - e * 0.05, 0.4, s * 1.29], [xc - e * 0.72, 0.52, s * 1.29], 0.068, 8);
        m.rod("horn", [xc - e * 0.72, 0.52, s * 1.29], [xc - e * 1.02, 0.575, s * 1.29], 0.034, 6);
        block(m, "bogieFrame", xc - e * 1.03 - 0.05, xc - e * 1.03 + 0.05, 0.5, 0.7, ...side(s, 1.0, 1.34));
        const loop = [[0.5, 0.66], [0.62, 0.4], [0.8, 0.36], [0.92, 0.66]] as const;
        for (let i = 0; i + 1 < loop.length; i++) m.rod("hose", [xc + e * loop[i]![0], loop[i]![1], s * 1.17], [xc + e * loop[i + 1]![0], loop[i + 1]![1], s * 1.17], 0.016, 4);
      });
    }
    for (const dx of [-0.26, 0.26]) block(m, "bogieFrame", xc + dx - 0.13, xc + dx + 0.13, 0.32, 0.57, -0.94, 0.94);
    for (const q of [-1, 1]) block(m, "bogieFrame", xc + q * (half + 0.44) - 0.05, xc + q * (half + 0.44) + 0.05, 0.59, 0.69, -0.94, 0.94);
  });
}

// ---------------------------------------------------------------------------
// the distant model

/** The head for distant views: the centre line's main turns, the plan's rounding as the corners' setback, the windscreen. */
function headLod(unit: Ice2Unit): UnitEnd {
  const x = ICE2_LENGTH[unit] / 2, ys = [SILL, 1.2, 1.85, 3.2, 3.6, 3.8];
  const tip = [[0.5, x - 0.1] as const, ...ys.map((y) => [y, x - edgeAt(ICE2_CENTRE, y)] as const)];
  // twice the area the rounding leaves out, over the half width
  const setback = [0.5, ...ys].map((y) => {
    let a = 0;
    const h = ice2Half(y), c = edgeAt(ICE2_CENTRE, y), n = 40;
    if (h < 0.05) return [y, 0] as const;
    for (let i = 0; i < n; i++) a += (Math.min(3.2, noseDepth((h * (i + 0.5)) / n, y)) - c) / n;
    return [y, 2 * a] as const;
  });
  return {
    tip, setback, paint: [[0.5, 1.045, "white"], [1.045, 1.18, "red"], [1.18, 3.8, "white"]],
    windows: [{ u: [-1.02, 1.02], y: [2.49, 3.2], mat: LOD_GLASS }],
  };
}

/** A car for distant views, centred on x = 0 facing +X, its parts placed by T (iceCarLod, ice1.ts). */
export function ice2CarShape(unit: Ice2Unit, T: (x: number) => number): { body: UnitBody; running: LodPart[]; roof: LodPart[]; belly: Pt[]; half: number } {
  const L = ICE2_LENGTH[unit], X = (d: number) => L / 2 - d, power = unit === "powerCar";
  const v = ice2Volume(unit);
  delete v.top;
  // the pale line and the rubber behind the power car are too fine to show from afar
  v.bands = [[0.22, SILL, "skirt"], [SILL, ICE2_STRIPE[0], "white"], [ICE2_STRIPE[0], ICE2_STRIPE[1], "red"], [ICE2_STRIPE[1], 3.8, "white"]];
  const [y0, y1] = ICE2_BAND, w = unit === "powerCar" ? null : ICE2_WINDOWS[unit];
  const windows = [{ u: w ? [X(w[1]), X(w[0])] as const : [X(6.14), X(4.2)] as const, y: w ? [y0, y1] as const : [2.57, 3.22] as const, mat: LOD_GLASS }];
  const body = coachBody([{ v, X: (b) => b - L / 2 }], { y0: 0.5, windows, ...(unit === "coach" ? {} : { front: headLod(unit) }) });
  return {
    body,
    running: bogieParts(ICE2_BOGIES[unit].map((d) => [T(X(d)), (power ? 1.5 + 0.52 : 1.25 + 0.46) + 0.2] as const), 0.5),
    roof: power ? [roofPart("deck", T(X(14.9)), T(X(4.2)), 0.98, 0.9, 3.72, 3.84)] : [],
    belly: (v.bottom ?? []).map(([b, y]): Pt => [T(b - L / 2), y]), half: 1.4,
  };
}
