// The FS ETR 300 "Settebello" (Breda, 1952 - 1959; three sets, ETR 301 - 303): the Italian railways'
// seven-car luxury electric between Milan and Rome, its passengers in a glazed lounge at each end and the
// driver above and behind them. On the series kit's cars (shinkansen.ts), with an end of its own
// (fsEtr300Nose.ts).
//
// Seven bodies in three groups on ten bogies, Bo'2'Bo' + Bo'2'2'Bo' + Bo'2'Bo': the cars of a group share
// a bogie at each joint, every bogie at a group's end is a motor bogie. Three kinds of car (165.5 m):
//
// - the end car (24.5 m; `endCar`): lounge, dome, door and eight windows, 4.5 m from the buffers to its
//   bogie and 20 m on to the joint;
// - the passenger, restaurant or luggage car beside a group's end (24.125 m; `middleCar`): 20 m from the
//   joint to its own bogie, drawn with that end ahead;
// - the kitchen car in the middle (20 m; `kitchenCar`), on a shared bogie at both ends.
//
// Drawn as rebuilt in 1969 and running as a Trans Europ Express: the third headlight, scissor pantographs
// on the fifth and sixth car. See docs/models/fs-etr300.md.

import { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { crownPane, sideDecal, sideLettering, sidePanel, type SliceBody } from "./sliceBody.ts";
import { buildSeries, buildSeriesLod, drawSeriesCar, drawSeriesJointBogie, mergePalettes, SERIES_GAP, seriesCarLod, seriesCarPalette, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { articulate } from "./tramKit.ts";
import { EMU_CATALOG, enumParam } from "./emuParts.ts";
import { bogieParts, fitUnit } from "./lodUnits.ts";
import type { LodSections } from "./lodKit.ts";
import { block, side } from "./vehicleParts.ts";
import { ETR300_BODY, ETR300_DOME, ETR300_FACE, ETR300_JOIN, ETR300_LINES, etr300End } from "./fsEtr300Nose.ts";

export type Etr300Kind = "end" | "side" | "kitchen";
/** The car lengths, over the buffers and between the joints' middles. */
export const ETR300_LENGTHS: Record<Etr300Kind, number> = { end: 24.5, side: 24.125, kitchen: 20 };
/** A car's own bogie: behind the buffers (the end car), inside a group's end (the car beside it). */
export const ETR300_BOGIES = { end: 4.5, side: 4.125 };
const WHEELBASE = 3, WHEEL_R = 0.52;
/** A lone car's bogie inside an end that has none of its own in the train. */
const LONE = 2.75;
const { W, Y, S, C, A, B } = ETR300_BODY, { lower, sill, head } = ETR300_LINES;

const WINDOW_W = 1.2, PITCH = 2.07;
/** Doors and windows, d behind the car's +X end over the coupling (the end car's behind the buffers). */
export const ETR300_SIDES: Record<Etr300Kind, { doors: readonly Pt[]; windows: readonly number[] }> = {
  end: { doors: [[6.85, 7.55]], windows: Array.from({ length: 8 }, (_, i) => 8.7 + 2.08 * i) },
  // its own bogie's end ahead: a door at the end, nine windows, a door and a window at the joint
  side: { doors: [[0.4, 1.1], [20.42, 21.12]], windows: [...Array.from({ length: 9 }, (_, i) => 2.68 + PITCH * i), 22.27] },
  kitchen: { doors: [[2.75, 3.45], [16.55, 17.25]], windows: [1.55, ...Array.from({ length: 6 }, (_, i) => 4.82 + PITCH * i), 18.45] },
};
const layoutOf = (kind: Etr300Kind): SeriesLayout => {
  const o = kind === "end" ? ETR300_JOIN : SERIES_GAP, q = ETR300_SIDES[kind], L = ETR300_LENGTHS[kind];
  return { doors: q.doors.map(([a, e]): [number, number, number] => [a - o, e - o, a < L / 2 ? 1 : -1]), windows: q.windows.map((w): Pt => [w - WINDOW_W / 2 - o, w + WINDOW_W / 2 - o]) };
};

const LIVERY: ShinkansenLivery = {
  title: "Grey and green", number: "",
  palette: {
    grey: c("#bdc0bd", 0.36), green: c("#29543d", 0.4), red: c("#c4321f", 0.42), louvre: c("#4a120c", 0.7), rubberBlock: c("#1b1c1d", 0.85),
    ink: c("#26352d", 0.5), white: c("#e9e8e0", 0.45), step: c("#b4b6b5", 0.45), hatch: c("#8d8f8a", 0.6), seam: c("#1d3f2d", 0.6),
    // the scissor pantographs' red lead paint
    pantograph: c("#8a3a31", 0.6),
  },
  bands: [[0, lower, "green"], [lower, sill, "grey"], [sill, head, "green"], [head, 9, "grey"]],
  doors: [[0, 9, "grey"]],
  roof: "grey", skirt: "green",
  // the window band starts in a rounded edge behind the lounge, slanting back at its foot
  endSweeps: [{ mat: "grey", front: [[sill, -9], [head, -9]], back: [[sill, 5.58], [2.86, 4.84], [2.96, 4.73], [3.04, 4.7], [head, 4.7]] }],
  lodSides: [[0, lower, "green"], [lower, sill, "grey"], [sill, head, "green"], [head, 9, "grey"]],
};

/** The Settebello's lozenge with the seven coins' figure, as a dark diamond with a white mark. */
function emblem(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, d: number, y: number): void {
  const diamond = (w: number, h: number): Pt[] => [[d - w, y], [d, y - h], [d + w, y], [d - w, y], [d + w, y], [d, y + h]];
  sideDecal(m, b, X, s, "ink", diamond(0.24, 0.27), 0.005);
  sideDecal(m, b, X, s, "white", diamond(0.11, 0.17), 0.008);
}

function fittings(kind: Etr300Kind) {
  const o = kind === "end" ? ETR300_JOIN : SERIES_GAP, q = ETR300_SIDES[kind];
  return (m: MeshBuilder, b: SliceBody, X: (d: number) => number, at: { length: number; trucks: readonly number[] }): void => {
    const D = (d: number): number => X(d - o);
    if (kind === "end") etr300End(m, D);
    m.scope("steps", () => {
      for (const s of [1, -1]) for (const [a, e] of q.doors) block(m, "step", Math.min(D(a - 0.05), D(e + 0.05)), Math.max(D(a - 0.05), D(e + 0.05)), 0.6, 0.64, ...side(s, 1.1, 1.53));
    });
    m.scope("door rails", () => {
      // the upright rail beside each door, its foot at the lower edge
      for (const s of [1, -1]) for (const [a, e] of q.doors) { const d = (kind === "end" || a < 12 ? e + 0.09 : a - 0.09) - o; sidePanel(m, b, X, s, "step", d - 0.018, d + 0.018, 1.5, 2.3, 0.05, 0.03); }
    });
    if (kind === "end") m.scope("lettering", () => {
      for (const s of [1, -1]) {
        m.scope("name", () => sideLettering(m, b, X, s, "IL SETTEBELLO", 13.97 - o, 1.65, 0.15, "ink", 0.005, 0.024));
        m.scope("emblem", () => emblem(m, b, X, s, 11.84 - o, 1.75));
        m.scope("plate", () => sidePanel(m, b, X, s, "ink", 8.46 - o, 8.86 - o, 1.4, 1.54, 0.006, 0.02));
      }
    });
    m.scope("roof hatches", () => {
      // the ventilation's flat grilles on the roof's shoulders at the ends beside a coupling
      const L = at.length, ends: Pt[] = kind === "end" ? [[L - 1.75, L - 0.4]] : [[0.4, 1.75], [L - 1.75, L - 0.4]];
      for (const s of [1, -1]) for (const e of ends) crownPane(m, b, X, s, "hatch", [e[0], e[1]], [0.45, 0.95], 0.012);
    });
    m.scope("underfloor", () => block(m, "under", X(at.trucks[1]! - 2.6), X(at.trucks[0]! + 2.6), 0.36, B, -1.05, 1.05));
  };
}

/** A kind of car as a series: alone on two bogies of its own, or `coupled` in a train, the skirts open over the bogies it shares at its joints. */
function seriesFor(kind: Etr300Kind, coupled: boolean): ShinkansenSeries {
  const L = ETR300_LENGTHS[kind], own = ETR300_BOGIES.side - SERIES_GAP;
  // the bogie at a joint: under its middle in a train, inside the car's end alone
  const joint = coupled ? 0 : LONE;
  return {
    endLength: ETR300_LENGTHS.end, midLength: L, W, Y, S, C, lean: 0.955, B, A,
    tiltSection: { wa: 1, wl: 0.86 },
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: ETR300_FACE,
    windows: [[2.28, 3.07]], windowW: WINDOW_W, pitch: PITCH, windowCornerR: 0.09, windowFrameMat: "frameSilver",
    door: [0.78, 3.12, 2.24, 2.98], doorW: 0.7, doorGlassW: 0.44, doorGlassR: 0.08, noDoorStep: true,
    layout: { end: layoutOf("end"), middle: layoutOf(kind === "end" ? "side" : kind) },
    endBogies: [ETR300_BOGIES.end - ETR300_JOIN, L - joint - ETR300_JOIN], midBogies: kind === "kitchen" ? [joint - SERIES_GAP, L - joint - SERIES_GAP] : [own, L - joint - SERIES_GAP],
    bogieCentres: 20, wheelR: WHEEL_R, wheelbase: WHEELBASE,
    couplerY: 1.0, ownCabCoupler: true, ownNumbers: true,
    pantograph: "diamond", pantographAt: own + 0.55, ...(kind === "side" ? {} : { traction: "none" as const }),
    fittings: fittings(kind),
    lodRoof: { d: [ETR300_DOME.d - 1.2, ETR300_DOME.rear - 0.9], hw: 0.85, y: [3.5, 4.2], mat: "grey" },
    liveries: { greyGreen: LIVERY },
    weight: { end: 50, middle: kind === "kitchen" ? 36 : 48 }, power: 436, maxspeed: 180,
  };
}
export const ETR300_SERIES: Record<Etr300Kind, ShinkansenSeries> = { end: seriesFor("end", false), side: seriesFor("side", false), kitchen: seriesFor("kitchen", false) };
const COUPLED: Record<Etr300Kind, ShinkansenSeries> = { end: seriesFor("end", true), side: seriesFor("side", true), kitchen: seriesFor("kitchen", true) };
const KINDS: readonly Etr300Kind[] = ["end", "side", "kitchen"];
const KEY = "greyGreen";

// ---------------------------------------------------------------------------
// The train

/** A car in a train: its own bogie or a shared one at its front and rear, and whether it is drawn turned. */
export interface Etr300Slot { kind: Etr300Kind; lo: number; hi: number; turned: boolean; shared: readonly [boolean, boolean]; pantograph: false | "raised" | "lowered" }

/**
 * The cars of an n-car train, front first, centred on x = 0: a group of two cars at each end and, between
 * them, nothing (four cars), the kitchen car on the rear group (five), a group of two (six) or the real
 * train's group of three round the kitchen car (seven).
 */
export function etr300Train(n: number): Etr300Slot[] {
  const groups: Etr300Kind[][] = [["end", "side"], ...(n === 6 ? [["side", "side"] as Etr300Kind[]] : n === 7 ? [["side", "kitchen", "side"] as Etr300Kind[]] : []), n === 5 ? ["side", "kitchen", "end"] : ["side", "end"]];
  const sides = groups.flat().map((k, i) => (k === "side" ? i : -1)).filter((i) => i >= 0);
  const [raised, lowered] = [sides[sides.length - 1]!, sides[sides.length - 2]!];
  let hi = groups.flat().reduce((a, k) => a + ETR300_LENGTHS[k], 0) / 2, i = 0;
  return groups.flatMap((g) => g.map((kind, j): Etr300Slot => {
    const lo = hi - ETR300_LENGTHS[kind], first = j === 0, last = j === g.length - 1;
    // the car beside a group's end is drawn with its own bogie ahead: turned at a group's rear
    const slot: Etr300Slot = { kind, lo, hi, turned: kind === "end" ? i > 0 : last && !first, shared: [!first, !last], pantograph: i === raised ? "raised" : i === lowered ? "lowered" : false };
    hi = lo;
    i++;
    return slot;
  }));
}
/** The shared bogies at a car's own front and rear, as it is drawn (before it is turned). */
const jointsOf = (s: Etr300Slot): readonly [boolean, boolean] => (s.turned ? [s.shared[1], s.shared[0]] : s.shared);

/** The rubber gangway hoods, nearly as wide as the body. */
const HOOD: Array<[number, number]> = [[-1.24, 0.95], [1.24, 0.95], [1.28, 3.1], [1.0, 3.42], [-1.0, 3.42], [-1.28, 3.1]];
const HINGE_Y = 1.0, MAX_BEND = 10;
const trainPalette = () => mergePalettes(KINDS.map((k) => seriesCarPalette(ETR300_SERIES[k], KEY)));

function drawTrain(m: MeshBuilder, n: number): MeshBuilder {
  const slots = etr300Train(n);
  const sections = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2, joint = jointsOf(slot);
    const draw = () => drawSeriesCar(m, COUPLED[slot.kind], KEY, { end: slot.kind === "end", pantograph: slot.pantograph === "raised" ? true : slot.pantograph, trucks: [!joint[0], !joint[1]] });
    const placed = () => m.moved(([x, y, z]) => [x + cx, y, z], draw);
    return {
      x0: slot.lo + (k === n - 1 ? 0 : SERIES_GAP), x1: slot.hi - (k === 0 ? 0 : SERIES_GAP),
      draw: () => m.scope(`car ${k + 1}`, () => {
        if (slot.turned) m.turned(cx, placed);
        else placed();
        if (slot.shared[1]) m.scope("shared bogie", () => m.bogie(() => drawSeriesJointBogie(m, ETR300_SERIES.side, KEY, slot.lo), { sections: [k, k + 1] }));
      }),
    };
  });
  articulate({ m }, sections, HINGE_Y, { profile: HOOD, folds: 4, depth: 0.03 }, MAX_BEND, slots.slice(0, -1).map((x) => x.lo));
  return m;
}

function trainLod(n: number): MeshBuilder {
  const slots = etr300Train(n);
  const built = slots.map((slot, k) => {
    const joint = jointsOf(slot);
    const car = seriesCarLod(COUPLED[slot.kind], KEY, { end: slot.kind === "end", cx: (slot.lo + slot.hi) / 2, turned: slot.turned, section: k, trucks: [!joint[0], !joint[1]] });
    if (slot.shared[1]) car.parts.push(...bogieParts([[slot.lo, WHEELBASE / 2 + WHEEL_R + 0.2, k]], B));
    return car;
  });
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, HINGE_Y, 0])),
    joints: slots.slice(0, -1).map((slot, i) => ({ sections: [i, i + 1] as [number, number], front: slot.lo + SERIES_GAP, rear: slots[i + 1]!.hi - SERIES_GAP, profile: HOOD })),
    maxBendDeg: MAX_BEND,
  };
  return fitUnit({ palette: trainPalette(), bodies: built.map((x) => x.body), parts: built.flatMap((x) => x.parts), sections }, Math.min(500, 100 * n));
}

// ---------------------------------------------------------------------------
// The design

/** The train lengths: from the two end groups, which hold the pantographs, to the real seven cars. */
export const ETR300_CARS: readonly number[] = [4, 5, 6, 7];
export const ETR300_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "End car", middleCar: "Middle car", kitchenCar: "Kitchen car", train: "Full train" }),
  { ...enumParam("cars", "Cars", Object.fromEntries(ETR300_CARS.map((k) => [String(k), `${k} cars`]))), default: "4", when: { name: "unit", values: ["train"] } },
];
const UNIT_KIND: Record<string, Etr300Kind> = { endCar: "end", middleCar: "side", kitchenCar: "kitchen" };
/** The kit's parameters a lone car is built with. */
const KIT_PARAMS: ParamSpec[] = [enumParam("unit", "Car", { endCar: "End car", middleCar: "Middle car" })];

export function fsEtr300(v?: ParamValues): MeshBuilder {
  const p = resolveParams(ETR300_PARAMS, v);
  if (p.unit === "train") return drawTrain(new MeshBuilder(trainPalette()), Number(p.cars));
  const kind = UNIT_KIND[p.unit!]!;
  return buildSeries(ETR300_SERIES[kind], KIT_PARAMS, { unit: kind === "end" ? "endCar" : "middleCar" });
}
export function fsEtr300Lod(v?: ParamValues): MeshBuilder {
  const p = resolveParams(ETR300_PARAMS, v);
  if (p.unit === "train") return trainLod(Number(p.cars));
  const kind = UNIT_KIND[p.unit!]!;
  return buildSeriesLod(ETR300_SERIES[kind], KIT_PARAMS, { unit: kind === "end" ? "endCar" : "middleCar" });
}

/** The set's 328 t shared out over its cars; 2,616 kW on six motor bogies, one under each car but the kitchen car. */
const WEIGHT: Record<Etr300Kind, number> = { end: 50, side: 48, kitchen: 36 };
const POWER: Record<Etr300Kind, number> = { end: 436, side: 436, kitchen: 0 };
function game(): GameProperties {
  const sum = (t: Record<Etr300Kind, number>, n: number) => etr300Train(n).reduce((a, x) => a + t[x.kind], 0);
  return {
    weight: WEIGHT.end, power: POWER.end, maxspeed: 180, accel: null,
    variants: [
      { params: { unit: "middleCar" }, weight: WEIGHT.side, power: POWER.side },
      { params: { unit: "kitchenCar" }, weight: WEIGHT.kitchen, power: POWER.kitchen },
      ...ETR300_CARS.map((n) => ({ params: { ...(n === 4 ? {} : { cars: String(n) }), unit: "train" }, weight: sum(WEIGHT, n), power: sum(POWER, n) })),
    ],
  };
}

export const FS_ETR300_DESIGNS: ProceduralDesign[] = [{
  id: "proc-vehicle-fs-etr300", title: "FS ETR 300 Settebello", build: fsEtr300, buildLod: fsEtr300Lod, params: ETR300_PARAMS,
  lodTriangles: 500, game: game(), catalog: EMU_CATALOG, references: "fs-etr300",
}];
