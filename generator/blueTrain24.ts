// The Blue Train: the JNR 24 series' two-tier B sleeper of the 25 type, OHaNe 25 118, and the dining car
// OShi 24 101, both in JNR blue with two stainless lines (docs/models/jnr-locos.md). The layouts are in metres
// along the modelled 20.3 m body from its +X end, the sleeper's door end and the dining car's kitchen end;
// drawn by blueTrain24Body.ts and blueTrain24Under.ts on the car builder (usTransit.ts).

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { paint } from "./dieselParts.ts";
import { CARBODY_PALETTE } from "./carbodyKit.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { drawCar, type CarDef } from "./usTransit.ts";
import { enumParam } from "./emuParts.ts";
import { LOD_GLASS, type LodBand } from "./lodKit.ts";
import { bogieParts, fitUnit, type UnitBody } from "./lodUnits.ts";
import type { SliceBody } from "./sliceBody.ts";
import {
  BLUE_LENGTH, COVER, CREASE, CROWN, CUT, DROP, EAVES, FOOT, GAP, HALF, KITCHEN, FOLDING, L, LEAN, LINE, LOW_FOOT, TOP,
  airConditioner, berthSign, carPlate, destination, emergencyDoor, endWall, foldingDoor, grabRail, hatch, kitchenDoor, lines, louvre, onCut, reshape24, roofPlates, runningNumber, sideLamps, skin, windows,
  type Along, type BlueTrainCar, type Pane, type Side, type Span,
} from "./blueTrain24Body.ts";
import { BASE, BOGIES, tr217, underfloor } from "./blueTrain24Under.ts";

export { BLUE_LENGTH };
export const BLUE_PARAMS: ParamSpec[] = [enumParam("unit", "Car", { sleeper: "Sleeper", dining: "Dining car" })];

const c = (hex: string, r = 0.5): MaterialSpec => paint(hex, r);
const PALETTE: Record<string, MaterialSpec> = {
  // between the sunlit 118, the shaded 101 and 704 and the faded 211
  btBlue: c("#3a5eb0", 0.42), btDoor: c("#3b62b6", 0.42), btRecess: c("#2d4b90", 0.55), btGutter: c("#22376c", 0.5), btShade: c("#1b2a52", 0.7),
  btLine: { ...c("#c9c8c6", 0.35), metallic: 0.25 }, btFrame: { ...c("#c4c6c4", 0.35), metallic: 0.25 }, btSill: c("#b9bcb4", 0.4), btRim: c("#5d78b2", 0.4),
  btRoof: { ...c("#c6cbd0", 0.5), metallic: 0.1 }, btSeamBlue: c("#5f7fc0", 0.45), btSeam: c("#a2a8ad", 0.6), btCut: c("#4c5157", 0.7),
  btUnit: c("#696d74", 0.6), btUnitTop: c("#aeb2b6", 0.5), btFan: c("#2c3038", 0.7),
  btFrost: c("#e4e9e8", 0.35), btSign: c("#f0f1ee", 0.45), btPlate: c("#8f8a7e", 0.5), btSignRed: c("#b4503c", 0.5), btInk: c("#23272e", 0.6), btNumber: c("#c3c6c6", 0.45), btSideLamp: c("#5b2a2a", 0.4),
  btHoop: c("#4a4a48", 0.9), btHoopDark: c("#2b2c2d", 0.95), btHoopRim: c("#8f8f89", 0.8), btEndDoor: c("#d3d7d8", 0.5), btSeamGrey: c("#8f9496", 0.6),
  btGear: c("#25314e", 0.7), btHose: c("#6d6a66", 0.8), btStirrup: c("#858689", 0.6), btBoot: c("#8d9091", 0.7), btBright: c("#a7a9a9", 0.45), btAirSpring: c("#232426", 0.9), btFlange: c("#5d5752", 0.75), btHole: c("#141516", 0.9), btBolster: c("#5a4f49", 0.8),
  btUnder: c("#4b4b4d", 0.8), btUnderLight: c("#5b5b5c", 0.75), btTank: c("#6a605c", 0.75), btTankPale: c("#8b8880", 0.7),
  under: c("#2a2c2f", 0.85), steelDark: c("#36383b", 0.7), caseGrey: c("#55575a", 0.75), bogie: c("#48443f", 0.8), spring: c("#4a4c50", 0.7), pipe: c("#85857f", 0.7),
  wheelRim: c("#5f5d5a", 0.5), wheelDisc: c("#403f3e", 0.7), knuckle: c("#4d4036", 0.8),
  lampRed: { color: "#b3171f", roughness: 0.25, lamp: { role: "tail" } },
};

const row = (first: number, pitch: number, n: number, w: number, y: Span, r: number): Pane[] =>
  Array.from({ length: n }, (_, i) => ({ d: [first + i * pitch - w / 2, first + i * pitch + w / 2] as const, y, r }));
/** The toilets' white panes at the far end, on both sides. */
const TOILETS: readonly Pane[] = ([[18.27, 18.83], [19.37, 19.95]] as const).map((d) => ({ d, y: [2.57, 2.81] as const, r: 0.09, frost: true as const }));
/** The berth side: a service window and eight wide, low ones, one to a compartment. */
export const BERTH: readonly Pane[] = [{ d: [2.03, 2.5], y: [2.08, 2.67], r: 0.07 }, ...row(3.845, 1.912, 8, 1.11, [2.08, 2.67], 0.07), ...TOILETS];
/** The corridor side: eight tall windows opposite the compartments, the narrow one by the lobby, the far end's small oval. */
export const CORRIDOR: readonly Pane[] = [{ d: [2.03, 2.5], y: [2.04, 2.92], r: 0.06 }, ...row(3.845, 1.912, 8, 1.11, [2.04, 2.92], 0.07), { d: [19.37, 19.95], y: [2.58, 2.81], r: 0.09 }];
/** The emergency door at the corridor's far end and its pane. */
const EMERGENCY: { d: Span; y: Span; pane: Pane } = { d: [17.99, 18.77], y: [1.2, 3.07], pane: { d: [18.14, 18.62], y: [2.05, 2.915], r: 0.05 } };
/** The dining car: the kitchen's four windows set higher than the dining room's five. */
export const KITCHEN_ROW: readonly Pane[] = row(3.235, 1.585, 4, 1.2, [2.39, 2.98], 0.09);
export const DINING_ROW: readonly Pane[] = row(10.31, 1.77, 5, 1.2, [2.15, 2.77], 0.09);
/** The berth side's hand: -1 the -Z side. */
export const BERTH_SIDE = -1;

function sleeperSide(q: Side): void {
  const berth = q.s === BERTH_SIDE;
  lines(q, [[1.115, 20.05]], [[1.02, 20.05]]);
  windows(q, berth ? BERTH : CORRIDOR);
  for (const [d, y] of [[1.06, [1.42, 2.62]], [0.235, [1.42, 2.62]], [20.1, [1.42, 2.26]]] as const) grabRail(q, d, y);
  berthSign(q, 0.65, 3.305);
  carPlate(q, 1.185, 2.85, "ring");
  if (berth) louvre(q, [1.12, 1.56], [1.215, 1.52], 8, "btShade");
  else { hatch(q, [1.14, 1.34], [1.21, 1.46]); louvre(q, [18.82, 19.24], [1.215, 1.51], 8, "btShade"); }
  destination(q, 19.66, 3.04);
  carPlate(q, 19.11, 2.86, "6");
  sideLamps(q, 10.54, berth ? 2.57 : 2.78);
  if (!berth) emergencyDoor(q, EMERGENCY.d, EMERGENCY.y, EMERGENCY.pane);
  runningNumber(q, ["O", "Ha", "Ne"], "25 118", 9.55, 1.315);
}

function dinerSide(q: Side): void {
  lines(q, [[0.16, KITCHEN.d[0] - 0.004], [KITCHEN.d[1] + 0.004, 20.2]], [[0.06, 20.2]]);
  windows(q, [...KITCHEN_ROW, ...DINING_ROW]);
  for (const d of [0.1, L - 0.1]) grabRail(q, d, [1.42, 2.26]);
  louvre(q, [0.28, 0.77], [1.215, 1.5], 8, "btShade");
  louvre(q, [8.86, 9.22], [1.985, 2.36], 7, "btInk");
  carPlate(q, 0.34, 2.84, "8");
  carPlate(q, 20.0, 2.78, "8");
  sideLamps(q, 8.71, 2.78);
  runningNumber(q, ["O", "Shi"], "24 101", 10.37, 1.315);
}

function fittings(u: BlueTrainCar, m: MeshBuilder, b: SliceBody, X: Along): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => (u === "sleeper" ? sleeperSide : dinerSide)({ m, b, X, s }));
  m.scope("roof", () => {
    roofPlates(m, X);
    for (const near of [true, false]) airConditioner(m, X, near, u);
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end wall" : "rear end wall", () => endWall(m, X, e, e > 0 && u === "sleeper" ? LOW_FOOT : FOOT));
  m.scope("underfloor", () => underfloor(m, X, u));
}

export function blueDef(u: BlueTrainCar): CarDef {
  const sleeper = u === "sleeper", door = sleeper ? FOLDING : KITCHEN;
  return {
    spec: { length: L, W: HALF, Y: CREASE, S: EAVES, C: CROWN, lean: LEAN, arc: 6, B: FOOT, wl: skin(FOOT), A: FOOT + 0.006, wa: skin(FOOT + 0.006), edges: [], foldLower: true },
    reshape: reshape24(u),
    bands: [[0, 9, "btBlue"]], roof: "btRoof", skirt: "btBlue", under: "under",
    repaint: (base) => (d, y, r) => (r === "cap" ? "btBlue" : r === "arc" && onCut(d) ? "btCut" : base(d, y, r)),
    windows: [],
    doors: { spans: [door.d], y: door.y, glass: [2.1, 2.9], noStep: true },
    drawDoor: (m, b, X, s) => { if (sleeper) foldingDoor(m, X, s); else kitchenDoor(m, b, X, s); return true; },
    // behind the doors a lobby closed by the partition to the berths (the floor is low only there), and the kitchen
    cabin: [0, sleeper ? DROP[0] : COVER.d[1]],
    cabEnds: [], diaphragm: null,
    trucks: BOGIES, truck: { axles: [-BASE / 2, BASE / 2], wheelR: 0.43, frameHalf: 1.6, frameTop: 0.91, frameBottom: 0.6, frameZ: [0.96, 1.1], primary: "coil", secondary: [0], secondaryZ: 0.84, bolster: FOOT },
    drawTruck: (m, xc) => tr217(m, xc),
    coupler: "knuckle", couplerY: 0.88, gap: [GAP, GAP],
    extras: (m, b, X) => fittings(u, m, b, X),
  };
}

const X: Along = (d) => L / 2 - d;
const unitOf = (v?: ParamValues): BlueTrainCar => resolveParams(BLUE_PARAMS, v).unit as BlueTrainCar;

export function blueTrain24(v?: ParamValues): MeshBuilder {
  const m = new MeshBuilder({ ...INTERIOR_PALETTE, ...CARBODY_PALETTE, ...PALETTE });
  drawCar(m, blueDef(unitOf(v)), X);
  return m;
}

/** The distant car: the tucked side with its lines, the window rows, the dark air conditioners at both ends of the pale roof. */
export function blueTrain24Lod(v?: ParamValues): MeshBuilder {
  const sleeper = unitOf(v) === "sleeper";
  const roofed = (roof: string): LodBand[] => [[FOOT, LINE[0], "btBlue"], [LINE[0], LINE[1], "btLine"], [LINE[1], EAVES, "btBlue"], [EAVES, TOP, roof]];
  const span = (p: readonly Pane[], y: Span): { u: Span; y: Span; mat: string } => ({ u: [X(p[p.length - 1]!.d[1]), X(p[0]!.d[0])], y, mat: LOD_GLASS });
  const glass = sleeper
    ? [{ ...span(BERTH.slice(1, 9), [2.08, 2.67]), sides: [BERTH_SIDE] }, { ...span(CORRIDOR.slice(1, 9), [2.04, 2.92]), sides: [-BERTH_SIDE] }]
    : [span(KITCHEN_ROW, [2.39, 2.98]), span(DINING_ROW, [2.15, 2.77])];
  const body: UnitBody = {
    y0: FOOT, hw: [[FOOT, skin(FOOT)], [CREASE, HALF], [EAVES, HALF * LEAN], [3.81, 0.93], [TOP, 0.2]], side: roofed("btRoof"), roof: "btRoof",
    front: { tip: [[FOOT, X(0)]], paint: [[FOOT, EAVES, "btBlue"], [EAVES, TOP, "btUnit"]] }, rear: { tip: [[FOOT, X(L)]], paint: [[FOOT, EAVES, "btBlue"], [EAVES, TOP, "btUnit"]] },
    cabs: [{ x0: X(CUT), x1: X(0), side: roofed("btUnit") }, { x0: X(L), x1: X(L - CUT), side: roofed("btUnit") }],
    windows: glass,
  };
  return fitUnit({ palette: { ...CARBODY_PALETTE, ...PALETTE }, bodies: [body], parts: bogieParts(BOGIES.map((d) => [X(d), 1.6] as const), FOOT) }, 100);
}
