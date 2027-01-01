// Taiwan Railway's push-pull Tze-Chiang (1996): an E1000 power car (Union Carriage & Wagon, South
// Africa; GEC Alsthom) at each end of 35PPT1000 coaches (Hyundai Precision). The power car's nose is
// in traE1000Nose.ts on the skin of traE1000Skin.ts, its body in traE1000Loco.ts, the coach in
// traE1000Coach.ts, all measured on the photographs in assets/tra-e1000/SOURCES.md; the unit E1047,
// photographed at Changhua, is the one drawn. See docs/models/tra-e1000.md.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { GameProperties, ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { resolveParams } from "./design.ts";
import { COACH_PALETTE, type Pt } from "./csdCoachParts.ts";
import { DMU_PALETTE } from "./dmuKit.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { EMU_CATALOG, enumParam } from "./emuParts.ts";
import { coupledTrain, type CoupledJoint } from "./unitParts.ts";
import { LOD_GLASS, type LodBand, type LodPart, type LodSections } from "./lodKit.ts";
import { bogieParts, fitUnit, noseEnd, roofPart, shiftBody, turnBody, underPart, type UnitBody, type UnitEnd } from "./lodUnits.ts";
import { cornerAt, HALF, middleAt } from "./traE1000Skin.ts";
import { PAINT_Y } from "./traE1000Nose.ts";
import { drawLoco, LOCO_AXLES, LOCO_BOGIES, LOCO_LENGTH, LOCO_WALL } from "./traE1000Loco.ts";
import { COACH_HALF, COACH_LENGTH, COACH_WALL, COACH_WINDOWS, drawCoach } from "./traE1000Coach.ts";

const c = (color: string, roughness = 0.5, metallic?: number): MaterialSpec => ({ color, roughness, ...(metallic ? { metallic } : {}) });
const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const PAINTS: Record<string, MaterialSpec> = {
  noseSilver: c("#c3c7cd", 0.35, 0.15), skirtSilver: c("#b3b5b6", 0.4, 0.15), lipSilver: c("#d2d4d6", 0.35, 0.2), stainless: c("#aeb0ae", 0.35, 0.3), bareSteel: c("#a19f98", 0.4, 0.3),
  orange: c("#ee6530", 0.4), orangeDeep: c("#d5562a", 0.5), red: c("#cf1e3c", 0.4),
  glass: pane("#22272c"), cabGlass: pane("#23292e"), screenGlass: pane("#2c3a44"), lampGlass: pane("#4d555b"), signGlass: pane("#1b1d20"),
  gasket: c("#17191c", 0.5), seam: c("#7d8085", 0.6), seamThin: c("#5b5a58", 0.6), slot: c("#15171a", 0.75), hollow: c("#1d1e20", 0.85),
  frameSilver: c("#c9ccce", 0.35, 0.3), rail: c("#c6cacc", 0.35, 0.3), steel: c("#6f6d69", 0.5, 0.3), wheel: c("#4a4744", 0.7), stepGrey: c("#77746e", 0.6), stepWhite: c("#d6d6d2", 0.5),
  lampRim: c("#2a2d31", 0.4), lampHead: { color: "#f4f2e6", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#b8232a", roughness: 0.3, lamp: { role: "tail" } },
  plateWhite: c("#f1f1ee", 0.5), plateRed: c("#c3203a", 0.5), numberPale: c("#f7f7f5", 0.5), emblemBlue: c("#244a96", 0.45), ink: c("#33404f", 0.5), inkBlue: c("#38458c", 0.5),
  signGreen: c("#4fe08a", 0.4), signRed: c("#cf2a2c", 0.45), signYellow: c("#efb52a", 0.5), hazardYellow: c("#e2b321", 0.55), hazardBlack: c("#1e1f21", 0.7),
  couplerDark: c("#34312d", 0.75), couplerGrey: c("#5f5a52", 0.65, 0.2), hose: c("#17181a", 0.9), cockRed: c("#b52430", 0.5), cockWhite: c("#d9d9d4", 0.5), wiper: c("#141517", 0.6),
  roofGrey: c("#8f8d88", 0.7), roofPale: c("#a5a29b", 0.65), roofBrown: c("#7d6a62", 0.75), roofRib: c("#6d5c55", 0.75), roofShroud: c("#5f4d46", 0.75), acPanel: c("#d0d1ce", 0.45, 0.15), acGrille: c("#8a8a88", 0.6),
  boxGrey: c("#5d5852", 0.7), boxEdge: c("#6f6a63", 0.65), insulator: c("#4a2f28", 0.45), pantograph: c("#4b4d50", 0.55), carbon: c("#1c1c1e", 0.7),
  caseTaupe: c("#827b70", 0.65), caseGrey: c("#77787a", 0.65), caseDark: c("#33343a", 0.8), caseBlue: c("#6a747d", 0.6), caseLight: c("#9aa2a7", 0.55), underframe: c("#26282a", 0.85),
  bogieGrey: c("#4c4a47", 0.75), bogieBlue: c("#535d66", 0.7), springGrey: c("#8b8780", 0.55), bellows: c("#2a2a2c", 0.95),
};
const PALETTE: Record<string, MaterialSpec> = { ...INTERIOR_PALETTE, ...COACH_PALETTE, ...DMU_PALETTE, ...PAINTS };

export type E1000Unit = "endCar" | "middleCar" | "train";
export const E1000_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "End car", middleCar: "Middle car", train: "Full train" }),
  { ...enumParam("cars", "Cars", { "3": "3 cars", "4": "4 cars", "5": "5 cars", "6": "6 cars", "7": "7 cars", "8": "8 cars" }), default: "4", when: { name: "unit", values: ["train"] } },
];

/** A car's place in a train: its span over the coupling planes. */
export interface E1000Slot { kind: "front" | "coach" | "rear"; lo: number; hi: number }
/** An n-car train, front first: a power car, the coaches, a power car turned round. */
export function e1000Train(n: number): E1000Slot[] {
  const kinds = Array.from({ length: n }, (_, k): E1000Slot["kind"] => (k === 0 ? "front" : k === n - 1 ? "rear" : "coach"));
  const len = (k: E1000Slot["kind"]): number => (k === "coach" ? COACH_LENGTH : LOCO_LENGTH);
  let hi = kinds.reduce((t, k) => t + len(k), 0) / 2;
  return kinds.map((kind): E1000Slot => { const lo = hi - len(kind), slot = { kind, lo, hi }; hi = lo; return slot; });
}

const COUPLER_Y = 0.86;
/** The power car's end wall stands this far inside its coupling plane. */
const LOCO_GAP = LOCO_LENGTH - 0.03 - LOCO_WALL;
const GANGWAY: Array<[number, number]> = [[-0.6, 0.97], [0.6, 0.97], [0.6, 3.14], [-0.6, 3.14]];
const joints = (slots: readonly E1000Slot[]): CoupledJoint[] => slots.slice(0, -1).map((s, k) => ({
  front: s.lo + (s.kind === "coach" ? COACH_WALL : LOCO_GAP), rear: s.lo - (slots[k + 1]!.kind === "coach" ? COACH_WALL : LOCO_GAP), profile: GANGWAY,
}));

export function traE1000(v?: ParamValues): MeshBuilder {
  const p = resolveParams(E1000_PARAMS, v), m = new MeshBuilder(PALETTE);
  if (p.unit === "endCar") { drawLoco(m); return m; }
  if (p.unit === "middleCar") { drawCoach(m, 4, true); return m; }
  const slots = e1000Train(Number(p.cars ?? 4));
  const draws = slots.map((s, k) => () => m.scope(`car ${k + 1}`, () => {
    const cx = (s.lo + s.hi) / 2;
    const placed = (draw: () => void): void => m.moved(([x, y, z]: Vec3) => [x + cx, y, z], draw);
    if (s.kind === "front") placed(() => drawLoco(m));
    else if (s.kind === "coach") placed(() => drawCoach(m, k, false));
    else m.turned(cx, () => placed(() => drawLoco(m)));
  }));
  coupledTrain(m, draws, slots.slice(0, -1).map((s) => s.lo), COUPLER_Y, joints(slots), 10);
  return m;
}

// ---------------------------------------------------------------------------
// the distant model

const thin = (half: readonly Pt[], keep: readonly number[]): Pt[] => half.filter((p) => keep.includes(p[0]));
const LOCO_HW: Pt[] = [...thin(HALF, [0.9, 1.4, 2.9, 3.3, 3.55]), [3.88, 0.3]], COACH_HW: Pt[] = [...thin(COACH_HALF, [0.92, 1.3, 2.9, 3.35, 3.62]), [3.78, 0.35]];
/** The two red lines and the silver between them as one line under the orange. */
const sideBands = (silver: string, roof: string, y0: number, eaves: number, top: number): LodBand[] => [[y0, 1.62, silver], [1.62, PAINT_Y.orange[0], "red"], [PAINT_Y.orange[0], PAINT_Y.orange[1], "orange"], [PAINT_Y.orange[1], eaves, silver], [eaves, top, roof]];

function locoLod(): UnitBody {
  const X = (d: number): number => LOCO_LENGTH / 2 - 0.03 - d;
  const profile: Pt[] = [0.9, 1.28, 1.55, 1.77, 2.38, 3.02, 3.3, 3.55, 3.88].map((y): Pt => [y, middleAt(y)]);
  const front = noseEnd({ e: 1, xTip: X(0), profile, half: LOCO_HW, corner: [[0.9, 1.0], [3.02, 0.9], [3.88, 0.3]], cornerDepth: profile.map(([y]): Pt => [y, cornerAt(y)]), rows: [0.9, 3.88] },
    [[0.9, 1.487, "orange"], [1.487, 2.42, "noseSilver"], [2.42, 2.98, LOD_GLASS], [2.98, 3.88, "noseSilver"]]);
  return {
    y0: 0.9, hw: LOCO_HW, side: sideBands("noseSilver", "roofGrey", 0.9, 3.3, 3.88), roof: "roofGrey", front,
    rear: { tip: [[0.9, X(LOCO_WALL)]], paint: [[0.9, 3.88, "underframe"]] },
    cabs: [{ x0: X(3.3), x1: X(0), side: [[0.9, 1.15, "noseSilver"], [1.15, 2.2, "orange"], [2.2, 3.88, "noseSilver"]] }],
    windows: [{ u: [X(3.27), X(2.5)], y: [2.2, 2.95], mat: LOD_GLASS }],
  };
}
function coachLod(): UnitBody {
  const x = COACH_LENGTH / 2 - COACH_WALL, first = COACH_WINDOWS[0]![0], last = COACH_WINDOWS[COACH_WINDOWS.length - 1]![1];
  const end = (e: number): UnitEnd => ({ tip: [[0.92, e * x]], paint: [[0.92, 3.78, "underframe"]] });
  return {
    y0: 0.92, hw: COACH_HW, side: sideBands("stainless", "roofBrown", 0.92, 3.35, 3.78), roof: "roofBrown", front: end(1), rear: end(-1),
    windows: [{ u: [first - x, last - x], y: [1.98, 2.72], mat: LOD_GLASS }],
  };
}
/** A car's running gear and roof boxes about cx, `turned` end for end. */
function lodParts(kind: E1000Slot["kind"], cx: number, section?: number): LodPart[] {
  if (kind === "coach") {
    const R = (r: number): number => cx + r - (COACH_LENGTH / 2 - COACH_WALL), l = COACH_LENGTH - 2 * COACH_WALL;
    return [
      ...bogieParts([2.75, l - 2.75].map((r) => (section === undefined ? [R(r), 1.73] as const : [R(r), 1.73, section] as const)), 0.93),
      underPart(R(7.1), R(14.05), 0.25, 0.93, 1.2, 40, section, "caseBlue"),
      roofPart("acPanel", R(0.5), R(2.9), 1.2, 0.85, 3.48, 3.98, section), roofPart("acPanel", R(l - 2.9), R(l - 0.5), 1.2, 0.85, 3.48, 3.98, section),
    ];
  }
  const X = (d: number): number => cx + (kind === "rear" ? -1 : 1) * (LOCO_LENGTH / 2 - 0.03 - d);
  return [
    ...bogieParts(LOCO_BOGIES.map((d) => (section === undefined ? [X(d), LOCO_AXLES + 0.47] as const : [X(d), LOCO_AXLES + 0.47, section] as const)), 0.91),
    underPart(X(6.1), X(11.4), 0.34, 0.91, 1.28, 50, section, "caseTaupe"),
    // the skirt under the nose
    { optional: 45, ...(section !== undefined ? { section } : {}), draw: (m) => { const [a, b] = [X(0.95), X(1.8)].sort((p, q) => p - q) as [number, number]; m.box("skirtSilver", (a + b) / 2, 0, b - a, 2.3, 0.26, 0.91); } },
    roofPart("boxGrey", X(6.6), X(8.72), 0.76, 0.76, 3.8, 4.25, section), roofPart("boxGrey", X(9.72), X(11.6), 0.96, 0.96, 3.7, 4.15, section),
  ];
}
export function traE1000Lod(v?: ParamValues): MeshBuilder {
  const p = resolveParams(E1000_PARAMS, v);
  if (p.unit !== "train") return fitUnit({ palette: PALETTE, bodies: [p.unit === "endCar" ? locoLod() : coachLod()], parts: lodParts(p.unit === "endCar" ? "front" : "coach", 0) }, 100);
  const slots = e1000Train(Number(p.cars ?? 4));
  const sections: LodSections = {
    pivots: slots.map((_, i): Vec3 => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, COUPLER_Y, 0])),
    joints: joints(slots).map((j, i) => ({ sections: [i, i + 1] as [number, number], front: j.front, rear: j.rear, profile: j.profile })), maxBendDeg: 10,
  };
  const bodies = slots.map((s, k): UnitBody => {
    const cx = (s.lo + s.hi) / 2, own = shiftBody(s.kind === "coach" ? coachLod() : locoLod(), cx), body = s.kind === "rear" ? turnBody(own, cx) : own;
    const hide = (e: UnitEnd, on: boolean): UnitEnd => (on ? { ...e, hidden: true } : e);
    return { ...body, front: hide(body.front, k > 0 && s.kind !== "rear"), rear: hide(body.rear, k < slots.length - 1), section: k };
  });
  // the rear power car's body is turned, so its hidden wall is its front
  const last = bodies.length - 1;
  bodies[last] = { ...bodies[last]!, front: { ...bodies[last]!.front, hidden: true } };
  return fitUnit({ palette: PALETTE, bodies, parts: slots.flatMap((s, k) => lodParts(s.kind, (s.lo + s.hi) / 2, k)), sections }, Math.min(500, 100 * slots.length));
}

// ---------------------------------------------------------------------------
// the design

/** Published: 60 t and four 550 kW motors a power car, 31.88 t a coach; 164 kN at starting. */
const LOCO_T = 60, COACH_T = 31.88, POWER = 2200;
const round = (x: number): number => Math.round(x * 100) / 100;
function gameOf(): GameProperties {
  // the start of a train of twelve coaches and two power cars; a short one is held to the comfort of its passengers
  const train = ["3", "4", "5", "6", "7", "8"].map((n) => ({
    params: (n === "4" ? { unit: "train" } : { unit: "train", cars: n }) as ParamValues,
    weight: round(2 * LOCO_T + (Number(n) - 2) * COACH_T), power: 2 * POWER,
  }));
  return { weight: LOCO_T, power: POWER, maxspeed: 130, accel: null, variants: [{ params: { unit: "middleCar" }, weight: COACH_T, power: 0 }, ...train] };
}

export const TRA_E1000_DESIGNS: ProceduralDesign[] = [{
  id: "proc-vehicle-tra-e1000", title: "TRA E1000", build: traE1000, buildLod: traE1000Lod, params: E1000_PARAMS, lodTriangles: 500,
  game: gameOf(), catalog: EMU_CATALOG, references: "tra-e1000",
}];
