// The Taiwan Railway DR2700 (Tokyu Car, 1966, under Budd's licence), the stainless diesel railcar of the
// Kuang Hua express: a motor car with one cab, the engineless DR2750 trailer, and the two- or three-car
// train of motor cars back to back round a trailer. Drawn as the cars ran in their last years: the motor
// car is DR2717 as photographed in February 2014, its front yellow, its sides bare steel. The ends are in
// traDr2700Cab.ts, the bogies and machinery in traDr2700Under.ts, the dimensions, flutes, roof and hump in
// traDr2700Shell.ts; the sides here. d is the distance behind the front face (metres), y the height over the
// rail; the left side (-Z) has the crew door, the right side (+Z) two more passenger windows:
//   windows y 1.888..2.59: d 0.505 1.439 (right only) 2.392 3.343 4.29 | emergency 5.31 | 6.218 7.183 | then
//   eight 0.994 m apart from 8.692, and a single one at 17.525; vestibule doors d 18.6..19.35
//   flutes y 1.085..1.79 and 2.685..3.03; gutter 3.07; hump d 4.3..11.7
// The prototype runs on 1,067 mm gauge; like every factory vehicle it stands on standard-gauge wheelsets.
// See docs/models/tra-dr2700.md.

import { type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Box, Pt, Volume } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { Car, DMU_CATALOG, DMU_PALETTE, enumParam, type CarFrame, type PxBox } from "./dmuKit.ts";
import { articulate } from "./tramKit.ts";
import { DR_BODY, DR_CROWN, DR_EAVE, DR_FOOT, DR_LENGTH, DR_PALETTE, DR_SECTION, exhaustStand, flutes, FLUTES, hump, quad, roofRibs, ventilator, type At } from "./traDr2700Shell.ts";
import { drEnd, drNose, joinOf, type DrEnd } from "./traDr2700Cab.ts";
import { DR_BOGIES, DR_WHEEL_R, DR_WHEELBASE, drBogie, drMachinery } from "./traDr2700Under.ts";
import { LOD_GLASS, type LodPart, type LodSections } from "./lodKit.ts";
import { bogieParts, coachBody, fitUnit, noseEnd, roofPart, shiftBody, sideGlass, turnBody, underPart, type UnitBody } from "./lodUnits.ts";

export const DR2700_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", { motorCar: "Motor car", trailer: "Trailer", train: "Full train" }),
  { ...enumParam("cars", "Cars", { "2": "2 cars", "3": "3 cars" }), default: "3", when: { name: "unit", values: ["train"] } },
];

type Kind = "motor" | "trailer";
/** A car standing in a train: its middle, whether it faces the rear, its ends that meet another car. */
interface Place {
  kind: Kind;
  number: string;
  cx: number;
  turned: boolean;
  joinedFront: boolean;
  joinedRear: boolean;
}

const [SILL, HEAD] = [1.888, 2.59];
type Span = readonly [number, number];
/** The windows both sides have. */
const ROW: readonly Span[] = [[2.392, 3.088], [3.343, 4.057], [4.29, 5.01], [5.31, 5.934], [6.218, 6.947], [7.183, 7.92], ...Array.from({ length: 8 }, (_, i): Span => [8.692 + 0.994 * i, 9.443 + 0.994 * i]), [17.525, 18.29]];
/** The first two of the side without a crew door, and the cab's drop window beside the door. */
const FRONT_ROW: readonly Span[] = [[0.505, 1.208], [1.439, 2.146]], CAB_WINDOW: Span = [0.567, 1.19];
/** Windows with their lower sash raised, by index in the side's list. */
const RAISED: readonly number[] = [1, 3, 9];
const EMERGENCY: Span = [5.27, 5.975], CREW: Span = [1.353, 1.73], DOOR: Span = [18.6, 19.35];
const [DOOR_FOOT, DOOR_HEAD] = [0.905, 2.79], RIBS_END = 18.42;

const frameAt = (cx: number): CarFrame => ({ kx: 1, ky: 1, kz: 1, centre: DR_BODY / 2 - cx, sideH: 4, frontH: 4 });
/** A side box from d0 to d1 and y0 to y1, in the builder's x (from the rear face). */
const sb = (d0: number, d1: number, y0: number, y1: number): Box => ({ x0: DR_BODY - d1, x1: DR_BODY - d0, y0, y1 });
const px = (b: Box): PxBox => [b.x0 * 10, 40 - b.y1 * 10, b.x1 * 10, 40 - b.y0 * 10];

function volume(front: DrEnd, whole = false): Volume {
  const [a, b] = whole ? [0, DR_BODY] : [joinOf("vestibule"), DR_BODY - joinOf(front)];
  const [lo, hi] = FLUTES;
  return {
    name: "body", section: DR_SECTION, plan: [[a, 1.39], [b, 1.39]],
    bands: [[DR_FOOT, lo![0], "steelSkin"], [lo![0], lo![1], "fluteShade"], [lo![1], hi![0], "steelSkin"], [hi![0], hi![1], "fluteShade"], [hi![1], DR_EAVE, "steelSkin"], [DR_EAVE, DR_CROWN, "roof"]],
  };
}

/** One car drawn facing +X about its middle `cx`. */
function drawCar(m: MeshBuilder | undefined, p: Place): MeshBuilder {
  const car = new Car(DR_PALETTE, frameAt(p.cx), m), mm = car.m;
  const front: DrEnd = p.kind === "motor" ? "cab" : "plain";
  const X: At = (d) => p.cx + DR_BODY / 2 - d;
  const body = car.volume(volume(front), car.doorways([px(sb(DOOR[0], DOOR[1], DOOR_FOOT, DOOR_HEAD))], 0.02));
  for (const s of [1, -1] as const) mm.scope(s > 0 ? "right side" : "left side", () => sideOf(car, body, X, s, p));
  mm.scope("roof", () => {
    mm.scope("ribs", () => roofRibs(mm, X, p.kind === "motor" ? [[0.4, 4.32, 0], [4.32, 5.6, 0.8], [11.1, 11.72, 1.1], [11.72, 19.36, 0]] : [[0.4, 19.36, 0]]));
    if (p.kind === "motor") {
      mm.scope("radiator hump", () => hump(mm, X));
      mm.scope("exhaust", () => { exhaustStand(mm, X, 1.05, 0.3, 3.55); exhaustStand(mm, X, 2.36, 0.49, 3.57); mm.rod("roofSeam", [X(2.04), 3.4, 0.1], [X(2.04), 3.67, 0.1], 0.085, 10); mm.emit("smoke", [X(2.04), 3.69, 0.1], 0.075); });
      [3.36, 12.3, 14.3, 16.3].forEach((d, i) => mm.scope(`ventilator ${i + 1}`, () => ventilator(mm, X, d)));
    } else [0.95, 2.85, 4.75, 6.65, 9.95, 11.85, 13.75, 15.65].forEach((d, i) => mm.scope(`ventilator ${i + 1}`, () => ventilator(mm, X, d, 0.72)));
  });
  mm.scope("front end", () => drEnd(mm, 1, p.cx + DR_BODY / 2, front, p.joinedFront, (DR_LENGTH - DR_BODY) / 2));
  mm.scope("rear end", () => drEnd(mm, -1, DR_BODY / 2 - p.cx, "vestibule", p.joinedRear, (DR_LENGTH - DR_BODY) / 2));
  mm.scope("running gear", () => DR_BOGIES.forEach((d, i) => mm.scope(`bogie ${i + 1}`, () => mm.bogie(() => drBogie(car.c, X(d))))));
  mm.scope("underframe", () => drMachinery(mm, X, p.kind === "motor"));
  return mm;
}

function sideOf(car: Car, v: Volume, X: At, s: 1 | -1, p: Place): void {
  const m = car.m, crew = s < 0 && p.kind === "motor";
  const plain = (d0: number, d1: number, y0: number, y1: number, out = 0.004, mat = "steelSkin"): void => car.c.sidePanel(v, mat, s, sb(d0, d1, y0, y1), out, 0.02);
  const patches: Array<readonly [number, number, number, number]> = s > 0 ? [[7.2, 7.9, 1.58, 1.8]] : [[11.67, 12.4, 1.55, 1.8]];
  const start = p.kind === "motor" ? 0.19 : 0.2;
  m.scope("flutes", () => {
    const gaps: Array<readonly [number, number, number, number]> = [...(crew ? [[1.29, 1.795, 0, 9] as const] : []), ...patches].sort((a, b) => a[0] - b[0]);
    for (const band of FLUTES) flutes(m, X, s, band, start, RIBS_END, gaps);
  });
  m.scope("plain panels", () => {
    for (const [d0, d1, y0, y1] of patches) plain(d0, d1, y0, y1 - 0.004, 0.012);
    for (const [y0, y1] of FLUTES) { plain(RIBS_END, DOOR[0], y0 - 0.004, y1 + 0.006); if (crew) plain(1.29, 1.795, y0 - 0.004, y1 + 0.006); }
    plain(DOOR[0], DOOR[1], DOOR_HEAD + 0.002, 3.036);
  });
  m.scope("windows", () => {
    const row = crew ? [CAB_WINDOW, ...ROW] : [...FRONT_ROW, ...ROW];
    row.forEach(([a, b], i) => m.scope(`window ${i + 1}`, () => {
      car.c.window(v, s, sb(a - 0.03, b + 0.03, SILL - 0.012, HEAD + 0.03), { frame: "alu", fw: 0.034, round: 0.045, thin: true });
      const bar = (mat: string, y0: number, y1: number): void => quad(m, mat, [X(b - 0.006), y0, s * 1.4025], [X(a + 0.006), y0, s * 1.4025], [X(a + 0.006), y1, s * 1.4025], [X(b - 0.006), y1, s * 1.4025], [0, 0, s]);
      m.scope("sash", () => { if (RAISED.includes(i)) bar("sash", 2.215, 2.262); else bar("sash", SILL + 0.024, SILL + 0.07); });
    }));
  });
  m.scope("emergency exit", () => {
    // the framed panel cut through the flutes round the fourth window
    const [a, b] = EMERGENCY, [y0, y1] = [1.42, 2.985];
    for (const [d0, d1, h0, h1] of [[a - 0.028, a, y0, y1], [b, b + 0.028, y0, y1], [a - 0.028, b + 0.028, y1, y1 + 0.028], [a - 0.028, b + 0.028, y0 - 0.028, y0]] as const) plain(d0, d1, h0, h1, 0.021, "flute");
  });
  if (crew) crewDoor(car, v, X, s);
  m.scope("vestibule door", () => {
    car.c.door(v, s, sb(DOOR[0], DOOR[1], DOOR_FOOT, DOOR_HEAD), "steelSkin", {
      seam: 0.02, opens: { kind: "fold", leaves: 2, from: "low" },
      leafWork: (clip) => {
        for (const d of [18.675, 19.045]) {
          const g = clip(sb(d, d + 0.23, 1.9, 2.66));
          if (!g) continue;
          m.scope("pane frame", () => car.c.roundPanel(v, "gasket", s, g, 0.11, 0.0135, 0.002, 2));
          m.scope("glass", () => car.c.roundPanel(v, "glass", s, { x0: g.x0 + 0.022, x1: g.x1 - 0.022, y0: g.y0 + 0.022, y1: g.y1 - 0.022 }, 0.09, 0.0175, 0.003, 2));
        }
      },
    });
    // the step well under it, its front closed by the leaves' feet
    block(m, "steelSkin", X(DOOR[1] + 0.02), X(DOOR[0] - 0.02), 0.5, DR_FOOT - 0.002, ...side(s, 0.95, 1.31));
    for (const d of [18.625, 18.985]) block(m, "steelSkin", X(d + 0.34), X(d), 0.53, 0.86, ...side(s, 1.3, 1.318));
    block(m, "gasket", X(DOOR[1] + 0.03), X(DOOR[0] - 0.03), 0.475, 0.5, ...side(s, 0.95, 1.345));
  });
  m.scope("grab rails", () => { for (const d of [18.52]) rail(m, X(d), s, 1.35, 2.3, "bright"); });
  m.scope("switch plate", () => { plain(17.6, 18.05, 1.5, 1.78, 0.021, "plateGrey"); plain(17.75, 17.9, 1.58, 1.7, 0.026, "seam"); });
  m.scope("gutter", () => block(m, "steelSkin", X(19.36), X(0.44), 3.045, 3.082, ...side(s, 1.36, 1.418)));
  marks(car, v, X, s, p);
}

/** A grab rail standing off the side at x. */
function rail(m: MeshBuilder, x: number, s: number, y0: number, y1: number, mat: string): void {
  m.rod(mat, [x, y0, s * 1.436], [x, y1, s * 1.436], 0.011, 5);
  for (const y of [y0 + 0.01, y1 - 0.01]) m.rod(mat, [x, y, s * 1.436], [x, y, s * 1.38], 0.01, 3, false);
}

/** The crew door behind the cab, its long oval window and rails, the narrow window ahead of it, the step below. */
function crewDoor(car: Car, v: Volume, X: At, s: 1 | -1): void {
  const m = car.m;
  m.scope("crew door", () => {
    const [a, b] = CREW;
    m.scope("frame", () => car.c.roundPanel(v, "alu", s, sb(a - 0.045, b + 0.045, 1.1, 2.935), 0.07, 0.009, 0.02, 2));
    m.scope("seam", () => car.c.roundPanel(v, "seam", s, sb(a - 0.008, b + 0.008, 1.125, 2.9), 0.06, 0.0125, 0, 2, true));
    m.scope("leaf", () => car.c.roundPanel(v, "steelSkin", s, sb(a + 0.006, b - 0.006, 1.139, 2.886), 0.055, 0.016, 0, 2, true));
    m.scope("pane frame", () => car.c.roundPanel(v, "gasket", s, sb(1.432, 1.65, 1.93, 2.77), 0.105, 0.0195, 0, 4, true));
    m.scope("glass", () => car.c.roundPanel(v, "glass", s, sb(1.456, 1.626, 1.954, 2.746), 0.083, 0.023, 0, 4, true));
    m.scope("handle", () => block(m, "bright", X(1.43), X(1.4), 1.74, 1.86, ...side(s, 1.39, 1.425)));
    for (const [d, y0, y1] of [[1.318, 2.15, 2.56], [1.775, 2.15, 2.56], [1.318, 1.25, 1.64], [1.775, 1.25, 1.64]] as const) m.scope("rails", () => rail(m, X(d), s, y0, y1, "bright"));
    m.scope("step", () => {
      for (const d of [1.4, 1.68]) m.rod("underGrey", [X(d), DR_FOOT - 0.01, s * 1.24], [X(d), 0.42, s * 1.24], 0.015, 4);
      for (const y of [0.42, 0.64]) block(m, "underGrey", X(1.695), X(1.385), y - 0.015, y + 0.015, ...side(s, 1.14, 1.26));
    });
  });
  m.scope("cab quarter window", () => {
    const [x0, x1] = [X(0.43), X(0.217)];
    block(m, "alu", x0, x1, 1.878, 2.407, ...side(s, 1.38, 1.4));
    block(m, "glass", x0 + 0.035, x1 - 0.035, 1.913, 2.372, ...side(s, 1.39, 1.404));
  });
}

/** The railway's round emblem in a unit circle: a ring parted at both sides, a rail's section across its middle bar. */
function emblem(): Pt[] {
  const out: Pt[] = [];
  const box = (x0: number, x1: number, y0: number, y1: number): void => { out.push([x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]); };
  const n = 9;
  for (const from of [0.09, 1.09])
    for (let i = 0; i < n; i++) {
      const [a, b] = [Math.PI * (from + (0.82 * i) / n), Math.PI * (from + (0.82 * (i + 1)) / n)];
      const q = ([[1, a], [1, b], [0.78, b], [0.78, a]] as const).map(([r, t]): Pt => [r * Math.cos(t), r * Math.sin(t)]);
      out.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
    }
  box(-1, 1, -0.1, 0.1);
  box(-0.12, 0.12, 0.1, 0.5);
  box(-0.38, 0.38, 0.42, 0.62);
  box(-0.12, 0.12, -0.5, -0.1);
  box(-0.5, 0.5, -0.62, -0.46);
  return out;
}
const EMBLEM = emblem();

/** The emblem, the number plate and the red markers by the foot. */
function marks(car: Car, v: Volume, X: At, s: 1 | -1, p: Place): void {
  const m = car.m, at = s < 0 ? 9.62 : 9.67;
  m.scope("emblem", () => m.facets("emblemBlue", EMBLEM.map(([u, w]): Vec3 => [X(at) + s * u * 0.215, 1.525 + w * 0.205, s * 1.4125]), [0, 0, s]));
  m.scope("number plate", () => {
    const c = s < 0 ? 9.45 : 9.8;
    car.c.sidePanel(v, "plateGrey", s, sb(c - 0.4, c + 0.4, 1.085, 1.262), 0.019, 0.02);
    car.c.inscription(v, s, DR_BODY - c, [{ text: p.number, y: 1.122, h: 0.1 }], 0.024, "emblemBlue");
  });
  m.scope("markers", () => { for (const d of s < 0 ? [2.44, 17.2] : [4.68, 16.4]) block(m, "signalRed", X(d + 0.09), X(d - 0.09), 0.9, 0.955, ...side(s, 1.33, 1.366)); });
}

/** The cars of an n-car train, front first: motor cars at both ends, vestibules inward, a trailer between them. */
function placesOf(n: number): Place[] {
  const kinds: Array<readonly [Kind, string, boolean]> = n === 3 ? [["motor", "35DR2717", false], ["trailer", "DR2752", false], ["motor", "35DR2718", true]] : [["motor", "35DR2717", false], ["motor", "35DR2718", true]];
  return kinds.map(([kind, number, turned], i): Place => ({ kind, number, turned, cx: ((n - 1) / 2 - i) * DR_LENGTH, joinedFront: kind === "trailer", joinedRear: true }));
}
const alone = (kind: Kind): Place => ({ kind, number: kind === "motor" ? "35DR2717" : "DR2752", cx: 0, turned: false, joinedFront: false, joinedRear: false });

/** The bellows' section between two cars: the gangway frames' outline. */
const BELLOWS: Array<[number, number]> = [[-0.36, 1.06], [0.36, 1.06], [0.47, 1.17], [0.47, 2.92], [0.3, 3.09], [-0.3, 3.09], [-0.47, 2.92], [-0.47, 1.17]];
const MAX_BEND = 12, HINGE_Y = 0.86;

export function traDr2700(params?: ParamValues): MeshBuilder {
  const p = resolveParams(DR2700_PARAMS, params);
  if (p.unit !== "train") return drawCar(undefined, alone(p.unit === "trailer" ? "trailer" : "motor"));
  const places = placesOf(Number(p.cars));
  const m = new Car(DR_PALETTE, frameAt(0)).m;
  articulate({ m }, places.map((q, i) => ({
    x0: q.cx - DR_BODY / 2, x1: q.cx + DR_BODY / 2,
    draw: () => m.scope(`car ${i + 1}`, () => { if (q.turned) m.turned(q.cx, () => { drawCar(m, q); }); else drawCar(m, q); }),
  })), HINGE_Y, { profile: BELLOWS, folds: 8, depth: 0.045 }, MAX_BEND, places.slice(0, -1).map((q) => q.cx - DR_LENGTH / 2));
  return m;
}

/** One car of the distant model: its body, and what stands on and hangs under it. */
function lodCar(q: Place, section: number, spare: number): { body: UnitBody; parts: LodPart[] } {
  const front: DrEnd = q.kind === "motor" ? "cab" : "plain", face = front === "cab" ? "yellow" : "steelSkin";
  const coarse: Pt[] = [[DR_FOOT, 1.34], [1.4, 1.39], [DR_EAVE, 1.39], [3.3, 0.95], [DR_CROWN, 0.25]];
  const v: Volume = { ...volume(front, true), section: [...coarse.map(([y, z]): Pt => [z, y]), ...[...coarse].reverse().map(([y, z]): Pt => [-z, y])], bands: [[DR_FOOT, DR_EAVE, "steelSkin"], [DR_EAVE, DR_CROWN, "roof"]] };
  const nose = noseEnd({ ...drNose(1, DR_BODY / 2, front), profile: [[DR_FOOT, 0], [DR_EAVE, 0.01], [3.3, 0.12], [DR_CROWN, 0.4]], half: coarse, rows: [DR_FOOT, DR_CROWN] }, [[DR_FOOT, DR_CROWN, face]],
    q.joinedFront ? [] : [{ u: [-1.2, -0.46], y: [1.98, 2.82], mat: LOD_GLASS }, { u: [0.46, 1.2], y: [1.98, 2.82], mat: LOD_GLASS }]);
  const glass = [...FRONT_ROW, ...ROW].map(([a, b]) => ({ x0: DR_BODY / 2 - b, x1: DR_BODY / 2 - a, y0: SILL, y1: HEAD }));
  const own = coachBody([{ v, X: (x) => x - DR_BODY / 2 }], { y0: DR_FOOT, roof: "roof", front: nose, rearPaint: [[DR_FOOT, DR_CROWN, "steelSkin"]], windows: sideGlass(glass, 0.8) });
  const k = q.turned ? -1 : 1, X = (d: number): number => q.cx + k * (DR_BODY / 2 - d);
  const body: UnitBody = { ...(q.turned ? turnBody(shiftBody(own, q.cx), q.cx) : shiftBody(own, q.cx)), section };
  return {
    body,
    parts: [
      ...bogieParts(DR_BOGIES.map((d) => [X(d), DR_WHEELBASE / 2 + DR_WHEEL_R + 0.15, section] as const), DR_FOOT),
      underPart(X(4.6), X(14.0), 0.2, DR_FOOT, 1.22, 40, section),
      ...(q.kind === "motor" ? [roofPart("roofRib", X(5.2), X(11.3), 1.2, 0.5, 3.2, 3.94, section)] : []),
      ...(front === "cab" ? [{ optional: spare, section, draw: (m: MeshBuilder) => m.scope("valance", () => { const [a, b] = [X(0.02), X(0.4)].sort((x, y) => x - y) as [number, number]; block(m, "plough", a, b, 0.12, DR_FOOT, -1.28, 1.28); }) }] : []),
    ],
  };
}

/** The DR2700 for distant views (lodUnits.ts): the steel body, its yellow faces with two dark panes, the brown roof and its hump, the window band. */
export function traDr2700Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(DR2700_PARAMS, params);
  const places = p.unit === "train" ? placesOf(Number(p.cars)) : [alone(p.unit === "trailer" ? "trailer" : "motor")];
  const cars = places.map((q, i) => lodCar(q, i, 30));
  const sections: LodSections = {
    pivots: places.map((q, i): Vec3 => (i === 0 ? [0, 0, 0] : [q.cx + DR_LENGTH / 2, HINGE_Y, 0])),
    joints: places.slice(1).map((q, i) => ({ sections: [i, i + 1] as [number, number], front: places[i]!.cx - DR_BODY / 2, rear: q.cx + DR_BODY / 2, profile: [[-0.47, 1.06], [0.47, 1.06], [0.47, 3.09], [-0.47, 3.09]] as Array<[number, number]> })),
    maxBendDeg: MAX_BEND, material: "bellows",
  };
  return fitUnit({ palette: { ...DMU_PALETTE, ...DR_PALETTE }, bodies: cars.map((c) => c.body), parts: cars.flatMap((c) => c.parts), ...(places.length > 1 ? { sections } : {}) }, 100 * places.length);
}

export const TRA_DR2700_DESIGNS: ProceduralDesign[] = [
  // published: 34 t (trailer 26 t), one Cummins NT855-R4 of 310 hp a motor car, 110 km/h
  {
    id: "proc-vehicle-tra-dr2700", title: "TRA DR2700", build: traDr2700, buildLod: traDr2700Lod, params: DR2700_PARAMS,
    game: {
      weight: 34, power: 231, maxspeed: 110, accel: null,
      variants: [
        { params: { unit: "trailer" }, weight: 26, power: 0 },
        { params: { unit: "train" }, weight: 94, power: 462 },
        { params: { unit: "train", cars: "2" }, weight: 68, power: 462 },
      ],
    },
    catalog: DMU_CATALOG, references: "tra-dr2700",
  },
];
