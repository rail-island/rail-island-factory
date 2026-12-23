// The CD 471 CityElefant, the Skoda double-deck electric unit of Prague's
// suburban network: one design `veh-cd-471` whose `unit` picks the car of the
// three-car set - the 471 motor car (default), the 071 trailer or the 971
// driving trailer - or the full train (`cars` 2 .. 8: the motor car ahead,
// trailers, the driving trailer turned at the rear; `cd471Train`), and whose
// `variant` picks the CD 471 in its CityElefant
// livery, vlakosimdb's red "CD 675", the same body and layout in another
// paint and class (assets/cd-471/SOURCES.md says why it is no separate design),
// or CD's current blue (`cdBlue`, 471 079, read from a photograph).
//
// Drawn from photographs (assets/cd-471/SOURCES.md): the cab end in cd471Face.ts, the bodies, sides,
// roofs and running gear in cd471Body.ts. The native vlakosimdb XML and BMPs in assets/cd-471/native
// (db/train/emu/cd 471 and cd 675) gave the first model and still state the published height and width
// it was scaled to. Every car faces +X: a cab car's cab is its +X end. See docs/models/czech-emus.md.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties } from "./design.ts";
import { Coach, type Pt, type Volume } from "./csdCoachParts.ts";
import { LOD_GLASS, type LodPart, type LodSections } from "./lodKit.ts";
import { bogieParts, coachBody, fitUnit, shiftBody, shifted, sideGlass, turnBody, type UnitBody } from "./lodUnits.ts";
import { articulate } from "./tramKit.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { EMU_CATALOG, enumParam, pantograph, tractionNumber } from "./emuParts.ts";
import { cab471, type FacePaint } from "./cd471Face.ts";
import {
  bogie471, boxOf, cabSide471, DOOR_Y, END_Y, endRails471, flank471, joinWall471, LENGTH_471, LOWER_Y, PIVOTS_471, roof471, SECTION_471, side471, SIDES_471,
  underframe471, UPPER_Y, volume471, WELL_FLOOR, type SidePaint471,
} from "./cd471Body.ts";

/** The published height (4.635 m) over the XML's 4.8 m roof: every source height is scaled by it. */
export const K_Y = 4.635 / 4.8;
/** The published width (2.82 m) over the XML's 3.0 m section. */
export const K_Z = 2.82 / 3.0;

export type ElefantUnit = "motorCar" | "trailer" | "drivingTrailer";
export type ElefantVariant = "cd471" | "cd675" | "cdBlue";

/** The full train's vehicle counts: motor car and driving trailer, at most the one trailer of the real three-car set (the default). */
export const CD471_MIN_CARS = 2;
export const CD471_MAX_CARS = 3;
export const CD471_DEFAULT_CARS = 3;

export const CD471_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", {
    motorCar: "Motor car",
    trailer: "Trailer",
    drivingTrailer: "Driving trailer",
    train: "Full train",
  }),
  {
    ...enumParam("cars", "Cars", Object.fromEntries(Array.from({ length: CD471_MAX_CARS - CD471_MIN_CARS + 1 }, (_, i) => [String(i + CD471_MIN_CARS), `${i + CD471_MIN_CARS} cars`]))),
    default: String(CD471_DEFAULT_CARS),
    when: { name: "unit", values: ["train"] },
  },
  enumParam("variant", "Variant", {
    cd471: "CityElefant",
    cd675: "CD 675",
    cdBlue: "CD 471 blue",
  }),
];

/** The class of each car in each variant; vlakosimdb's own numbering. */
const CLASSES: Record<ElefantVariant, Record<ElefantUnit, string>> = {
  cd471: { motorCar: "471", trailer: "071", drivingTrailer: "971" },
  cd675: { motorCar: "675", trailer: "075", drivingTrailer: "975" },
  cdBlue: { motorCar: "471", trailer: "071", drivingTrailer: "971" },
};

/** The set the running numbers name: 471 014 (photographed at Srbsko), an illustrative 675 001, and 471 079 in CD blue. */
const SERIAL: Record<ElefantVariant, string> = { cd471: "014", cd675: "001", cdBlue: "079" };

/** The running number a car carries, e.g. `471 014-1`. */
export function elefantNumber(variant: ElefantVariant, unit: ElefantUnit): string {
  return tractionNumber(CLASSES[variant][unit], SERIAL[variant]);
}

interface Paint {
  palette: Record<string, MaterialSpec>;
  /** The end walls and the roof over the upper wall's slope. */
  end: string;
  wall: string;
  roof: string;
  side: SidePaint471;
  face: FacePaint;
}

/** The older units' scheme: a band between the decks, a stripe round the single-level ends, coloured doors. */
function classic(band: string, stripe: string, door: string): Pick<Paint, "end" | "wall" | "roof" | "side" | "face"> {
  return {
    end: "white", wall: "white", roof: "roofGrey",
    side: { bands: [[0.47, 0.95, "skirt"], [0.95, 2.12, "white"], [2.12, 3.04, band], [3.04, 4.49, "white"], [4.49, 4.635, "roofGrey"]], door, stripe, crease: "crease", canopy: "canopy", lettering: "lettering", emblem: "lettering" },
    face: { later: false, field: "faceGrey", bands: [[2.12, 3.04, band]], base: "white", stripe, number: "letteringDark", emblem: "letteringDark", wordmark: ["cityBlue", "elefantBlue"], apron: "apronYellow", skirt: "skirt" },
  };
}

// each livery's colours, read from the photographs (the red "CD 675" from vlakosimdb's BMPs: it never ran)
const PAINTS: Record<ElefantVariant, Paint> = {
  cd471: {
    palette: {
      white: { color: "#e3e5e6", roughness: 0.5 },
      blue: { color: "#3588d6", roughness: 0.5 },
      crease: { color: "#73ade2", roughness: 0.6 },
      stripeRed: { color: "#d8322f", roughness: 0.5 },
      doorRed: { color: "#d9402c", roughness: 0.5 },
      canopy: { color: "#24589a", roughness: 0.5 },
      cityBlue: { color: "#2f9bdc", roughness: 0.5 },
      elefantBlue: { color: "#2b3f97", roughness: 0.5 },
    },
    ...classic("blue", "stripeRed", "doorRed"),
  },
  cd675: {
    palette: {
      white: { color: "#e3e5e6", roughness: 0.5 },
      red: { color: "#ce0800", roughness: 0.5 },
      crease: { color: "#9c1008", roughness: 0.6 },
      stripeGreen: { color: "#284748", roughness: 0.5 },
      canopy: { color: "#840000", roughness: 0.5 },
      cityBlue: { color: "#c8463c", roughness: 0.5 },
      elefantBlue: { color: "#8c0f0a", roughness: 0.5 },
    },
    ...classic("red", "stripeGreen", "red"),
  },
  // CD's current blue (the Najbrt scheme): a navy skirt, light grey to the navy line under the end
  // windows, light blue to the white line at the gutter, navy above and over the roof; navy door
  // columns; the later face with its light blue field
  cdBlue: {
    palette: {
      white: { color: "#f1f3f4", roughness: 0.5 },
      bodyGrey: { color: "#d3d5d4", roughness: 0.5 },
      navy: { color: "#273f78", roughness: 0.5 },
      sky: { color: "#3b9ce2", roughness: 0.5 },
      crease: { color: "#2c7fc0", roughness: 0.6 },
      yellow: { color: "#f2c418", roughness: 0.5 },
      gutter: { color: "#f1f3f4", roughness: 0.5 },
      ventGrey: { color: "#42547f", roughness: 0.6 },
      louvreDark: { color: "#2b344f", roughness: 0.7 },
      ventShade: { color: "#1b2947", roughness: 0.7 },
    },
    end: "bodyGrey", wall: "navy", roof: "navy",
    side: {
      bands: [[0.47, 0.95, "navy"], [0.95, 1.95, "bodyGrey"], [1.95, 2.12, "navy"], [2.12, 3.12, "sky"], [3.12, 3.24, "white"], [3.24, 4.635, "navy"]],
      door: "navy", crease: "crease", canopy: "navy", lettering: "lettering", emblem: "lettering", blue: true,
    },
    face: {
      later: true, field: "sky", bands: [[1.95, 2.12, "navy"], [2.12, 3.12, "sky"], [3.12, 3.24, "white"], [3.24, 4.635, "navy"]], base: "bodyGrey",
      number: "lettering", emblem: "lettering", apron: "apronYellow", skirt: "navy",
    },
  },
};

const PALETTE: Record<string, MaterialSpec> = {
  frame: { color: "#c3c7c9", metallic: 0.15, roughness: 0.45 },
  glass: { color: "#262c31", metallic: 0.2, roughness: 0.15, glass: true },
  skirt: { color: "#5f6469", roughness: 0.7 },
  roofGrey: { color: "#c3c6c8", roughness: 0.65 },
  faceGrey: { color: "#b7b9bf", roughness: 0.5 },
  cabBlack: { color: "#1f2123", roughness: 0.7 },
  jointGrey: { color: "#8c9095", roughness: 0.7 },
  meshGrey: { color: "#93979b", roughness: 0.6 },
  ringGrey: { color: "#a9aeb3", metallic: 0.2, roughness: 0.4 },
  lensRing: { color: "#8d959b", metallic: 0.2, roughness: 0.25 },
  lampBox: { color: "#e9ebec", roughness: 0.4 },
  pocketGrey: { color: "#a4a7a8", roughness: 0.6 },
  gripRed: { color: "#cf2a24", roughness: 0.5 },
  gutter: { color: "#a9adb0", roughness: 0.6 },
  ventGrey: { color: "#a3a7aa", roughness: 0.6 },
  louvreDark: { color: "#3b3e41", roughness: 0.7 },
  ventShade: { color: "#707579", roughness: 0.7 },
  spring: { color: "#4b4d50", metallic: 0.2, roughness: 0.7 },
  lettering: { color: "#f4f5f5", roughness: 0.5 },
  letteringDark: { color: "#34383d", roughness: 0.5 },
  lettersGrey: { color: "#7b8085", roughness: 0.6 },
  apronYellow: { color: "#eab414", roughness: 0.6 },
  stepYellow: { color: "#e2b01c", roughness: 0.6 },
  bufferGrey: { color: "#65696d", metallic: 0.15, roughness: 0.6 },
  couplingSteel: { color: "#777a7c", metallic: 0.3, roughness: 0.5 },
  wellGrey: { color: "#5b5f63", roughness: 0.8 },
  wellBlack: { color: "#24272b", roughness: 0.85 },
  bogieFrame: { color: "#3c3e40", roughness: 0.8 },
  bogieLight: { color: "#5d6163", roughness: 0.7 },
  damper: { color: "#8b8f92", metallic: 0.2, roughness: 0.5 },
  pantograph: { color: "#4b4f55", metallic: 0.2, roughness: 0.6 },
  carbon: { color: "#2b2b2b", roughness: 0.8 },
  insulator: { color: "#8a4a26", roughness: 0.4 },
  coupler: { color: "#3a3c3f", metallic: 0.3, roughness: 0.5 },
  motor: { color: "#2e3033", roughness: 0.8 },
  rubber: { color: "#1c1c1e", roughness: 0.95 },
  lampWhite: { color: "#f3f5f6", roughness: 0.2, lamp: { role: "head" } },
  lampRed: { color: "#c8202c", roughness: 0.3, lamp: { role: "tail" } },
};

export type PxBox = [number, number, number, number];

/** One car: its body metres `b` run from the inner end wall (0) to the tip of its face or the other end wall. */
interface CarLayout {
  key: string;
  length: number;
  cab: boolean;
  motor: boolean;
}

const LAYOUTS: Record<ElefantUnit, CarLayout> = {
  motorCar: { key: "cd_471", length: LENGTH_471.motorCar, cab: true, motor: true },
  trailer: { key: "cd_071", length: LENGTH_471.trailer, cab: false, motor: false },
  drivingTrailer: { key: "cd_971", length: LENGTH_471.drivingTrailer, cab: true, motor: false },
};

/** The body's section at published size, [z, y]. */
export const ELEFANT_SECTION: Pt[] = SECTION_471;

/** Native row to height. */
const fy = (v: number) => K_Y * (6 - v / 10);

/** Centre of the car (body metres) between its coupling faces: the inner bellows and the cab coupler or the far bellows. */
const BELLOWS = 0.2;
const CAB_COUPLER = 0.75;
function centreOf(L: CarLayout): number {
  const far = L.cab ? L.length + CAB_COUPLER : L.length + BELLOWS;
  return (far - BELLOWS) / 2;
}

/** The bogie pivots as body metres, the inner one first. */
const bogiesOf = (unit: ElefantUnit): [number, number] => {
  const [front, rear] = PIVOTS_471[unit];
  return [LENGTH_471[unit] - rear, LENGTH_471[unit] - front];
};

/** A car of the CD 471 CityElefant (or the vlakosimdb CD 675) set. */
export function cd471(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CD471_PARAMS, params);
  const variant = p.variant as ElefantVariant;
  if (p.unit === "train") return elefantTrain(Number(p.cars), variant);
  const unit = p.unit as ElefantUnit;
  return elefantCar(unit, variant);
}

/** The distant body: the same section with fewer corners, the leaning face and the dome in a few steps. */
function farVolume(unit: ElefantUnit, paint: Paint): Volume {
  const len = LENGTH_471[unit], cab = unit !== "trailer", b = (d: number): number => len - d;
  const half: Pt[] = [[1.41, 0.47], [1.41, 3.15], [1.19, 4.2], [0.6, 4.635]];
  // the slope's points at the bands' edges keep each band's clamped ring on the one plane
  const slope = paint.side.bands.map((q) => q[0]).filter((y) => y > 1.3 && y < 4.1).sort((p, q) => q - p).map((y): Pt => [b(0.08 + 0.3 * (y - 1.3)), y]);
  return {
    name: "body",
    section: [...half, ...half.map(([z, y]): Pt => [-z, y]).reverse()],
    plan: cab ? [[0, 1.41], [b(0.5), 1.41], [b(0.08), 1.1]] : [[0, 1.41], [len, 1.41]],
    ...(cab ? { top: [[0, 4.635], [b(1.6), 4.635], [b(0.95), 4.2], ...slope, [b(0.08), 1.3]] } : {}),
    bottom: [[0, 0.95], [5, 0.95], [5.4, 0.47], [19.6, 0.47], [20, 0.95], [cab ? b(0.08) : len, 0.95]],
    bands: paint.side.bands,
    endPaint: cab ? paint.face.field : paint.end,
  };
}

/** A car, into its own builder or into `into` (a car of the full train: no gangway frames at its inner ends). */
function elefantCar(unit: ElefantUnit, variant: ElefantVariant, into?: MeshBuilder): MeshBuilder {
  const L = LAYOUTS[unit];
  const paint = PAINTS[variant];
  const c = new Coach({ ...PALETTE, ...paint.palette }, centreOf(L), into);
  const m = c.m;
  const body = volume471(unit, paint.side.bands, paint.end);
  const number = elefantNumber(variant, unit);
  const S = SIDES_471[unit];
  // the plug doors open through doorways, so an open one shows the interior (doors.ts)
  body.openings = [1, -1].flatMap((s) => (s > 0 ? S.right : S.left).doors.map((d) => c.doorOpening(s, boxOf(L.length, d[0], d[1], DOOR_Y[0], DOOR_Y[1]), 0.03)));
  const flanks = [1, -1].map((s) => flank471(c, body, L.length, s));
  m.scope("body", () => {
    c.volume(body);
    for (const f of flanks) m.scope(f.s > 0 ? "right side" : "left side", () => side471(f, f.s > 0 ? S.right : S.left, unit, paint.side, number));
  });
  if (L.cab) m.scope("cab", () => {
    cab471(m, c.X(L.length), CAB_COUPLER, number, paint.face);
    m.scope("join", () => { for (const f of flanks) joinWall471(f, unit); });
    for (const f of flanks) m.scope(f.s > 0 ? "right cab side" : "left cab side", () => cabSide471(f, f.s > 0, paint.side.stripe));
  });
  for (const e of L.cab ? [-1] : [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => innerEnd(c, body, L, e, !into, paint.end));
  m.scope("roof equipment", () => {
    if (unit === "motorCar") m.scope("pantographs", () => m.scope("pantograph", () => pantograph(m, { x: c.X(3.25), roof: WELL_FLOOR + 0.006, hinge: -1, raised: true })));
    roof471(c, unit, flanks, paint.wall, paint.roof);
  });
  m.scope("running gear", () => {
    bogiesOf(unit).forEach((bc, i) => m.scope(`bogie ${i + 1}`, () => bogie471(c, c.X(bc), L.motor, i === 0 ? -1 : 1)));
    m.scope("underframe", () => underframe471(flanks, unit));
  });
  return m;
}

/**
 * A car of the CityElefant for distant views (lodUnits.ts): the double-deck
 * section, the cab cars' raked nose with its windscreen, the livery's band
 * between the decks, both window rows and the bogies (no pantograph).
 */
export function cd471Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CD471_PARAMS, params);
  const variant = p.variant as ElefantVariant;
  if (p.unit === "train") return elefantTrainLod(Number(p.cars), variant);
  const paint = PAINTS[variant];
  const { body, parts } = elefantLodCar(p.unit as ElefantUnit, paint);
  return fitUnit({ palette: { ...PALETTE, ...paint.palette }, bodies: [body], parts }, 100);
}

/** A car's distant body (lone-car coordinates) and its parts, placed by `T` from lone-car x to the train's on `section` in the train. */
function elefantLodCar(unit: ElefantUnit, paint: Paint, train?: { T: (x: number) => number; section: number }): { body: UnitBody; parts: LodPart[] } {
  const L = LAYOUTS[unit];
  const centre = centreOf(L);
  const T = train?.T ?? ((x: number) => x);
  const S = SIDES_471[unit].right;
  const rows: Array<[Pt[], Pt]> = [[S.upper, UPPER_Y], [S.lower, LOWER_Y], [S.ends, END_Y]];
  const windows = sideGlass(shifted(rows.flatMap(([list, y]) => list.map((w) => boxOf(L.length, w[0], w[1], y[0], y[1]))), centre), 0.6, 2);
  const body = coachBody([{ v: farVolume(unit, paint), X: (b) => b - centre }], {
    y0: 0.95, windows, ...(L.cab ? { frontWindows: [{ u: [-0.95, 0.95], y: [2.15, 3.15], mat: LOD_GLASS }] } : {}),
  });
  const half = (L.motor ? 1.3 : 1.2) + 0.66;
  const sec = train ? [train.section] as const : ([] as const);
  return {
    body,
    parts: [
      ...bogieParts(bogiesOf(unit).map((b) => [T(b - centre), half, ...sec] as const), 0.95),
    ],
  };
}

// --- the full train ---------------------------------------------------------------------------

/** One vehicle of the train: its span lo..hi over its coupling planes (model x) and whether it is turned. */
export interface ElefantSlot {
  car: ElefantUnit;
  lo: number;
  hi: number;
  turned: boolean;
}

/** A car's length over its coupling faces (the inner bellows, the cab coupler or the far bellows). */
export const elefantLength = (unit: ElefantUnit): number => {
  const L = LAYOUTS[unit];
  return (L.cab ? L.length + CAB_COUPLER : L.length + BELLOWS) + BELLOWS;
};

/**
 * The vehicles of a train of `n` (2 .. 8), front first: the motor car with its
 * cab ahead, n - 2 trailers, the driving trailer turned at the rear (its cab
 * facing -X): 2 cars motor car + driving trailer, 3 the CityElefant set.
 * Longer trains add trailers to the one set (the prototype runs two sets
 * coupled cab to cab instead; a set of up to eight cars keeps one pantograph
 * and one pair of cabs). Each with its span over its coupling planes, the
 * train centred on x = 0.
 */
export function cd471Train(n: number): ElefantSlot[] {
  if (!Number.isInteger(n) || n < CD471_MIN_CARS || n > CD471_MAX_CARS) throw new Error(`CD 471: no ${n}-car train`);
  const cars: ElefantUnit[] = ["motorCar", ...Array.from({ length: n - 2 }, (): ElefantUnit => "trailer"), "drivingTrailer"];
  let hi = cars.reduce((t, car) => t + elefantLength(car), 0) / 2;
  return cars.map((car, i) => {
    const lo = hi - elefantLength(car);
    const out = { car, lo, hi, turned: i === n - 1 };
    hi = lo;
    return out;
  });
}

/** The bellows over a gap between two cars' end walls (the gangway frame's outline), and the hinges' height (the coupler bar's). */
const BELLOWS_471: Array<[number, number]> = [[-0.6 * K_Z, fy(48)], [0.6 * K_Z, fy(48)], [0.6 * K_Z, fy(19)], [-0.6 * K_Z, fy(19)]];
const COUPLER_Y = 0.72;
const MAX_BEND_DEG = 10;
const BELLOWS_PAINT: MaterialSpec = { color: "#26272a", roughness: 0.95 };

/** A slot's mapping from lone-car x to train x, and its body's end walls (a cab car: wall and nose tip) in train x [low, high]. */
function placement(slot: ElefantSlot): { T: (x: number) => number; walls: [number, number] } {
  const cx = (slot.lo + slot.hi) / 2;
  const L = LAYOUTS[slot.car];
  const centre = centreOf(L);
  const T = (x: number) => (slot.turned ? cx - x : cx + x);
  const [a, b] = [T(0 - centre), T(L.length - centre)];
  return { T, walls: [Math.min(a, b), Math.max(a, b)] };
}

function elefantTrain(n: number, variant: ElefantVariant): MeshBuilder {
  const slots = cd471Train(n);
  const m = new Coach({ ...PALETTE, ...PAINTS[variant].palette, bellows: BELLOWS_PAINT }, 0).m;
  const sections = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const { walls } = placement(slot);
    return {
      x0: walls[0],
      x1: walls[1],
      draw: () =>
        m.scope(`car ${k + 1}`, () => {
          const draw = () => m.moved(([x, y, z]) => [x + cx, y, z], () => elefantCar(slot.car, variant, m));
          if (slot.turned) m.turned(cx, draw);
          else draw();
        }),
    };
  });
  articulate({ m }, sections, COUPLER_Y, { profile: BELLOWS_471, folds: 3, depth: 0.03 }, MAX_BEND_DEG, slots.slice(0, -1).map((slot) => slot.lo));
  return m;
}

/** The distant model's budget: 100 triangles a car, 500 for the longest trains. */
export const CD471_LOD = 500;

function elefantTrainLod(n: number, variant: ElefantVariant): MeshBuilder {
  const slots = cd471Train(n);
  const paint = PAINTS[variant];
  const built = slots.map((slot, k) => {
    const { T } = placement(slot);
    const { body, parts } = elefantLodCar(slot.car, paint, { T, section: k });
    const cx = (slot.lo + slot.hi) / 2;
    // the inner ends stay under the bellows
    const inner: UnitBody = { ...body, rear: { ...body.rear, hidden: true }, ...(slot.car === "trailer" ? { front: { ...body.front, hidden: true } } : {}), section: k };
    return { body: slot.turned ? turnBody(shiftBody(inner, cx), cx) : shiftBody(inner, cx), parts };
  });
  const walls = slots.map((slot) => placement(slot).walls);
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, COUPLER_Y, 0])),
    joints: slots.slice(0, -1).map((_, i) => ({ sections: [i, i + 1] as [number, number], front: walls[i]![0], rear: walls[i + 1]![1], profile: BELLOWS_471 })),
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({ palette: { ...PALETTE, ...paint.palette }, bodies: built.map((b) => b.body), parts: built.flatMap((b) => b.parts), sections }, Math.min(CD471_LOD, 100 * n));
}

/** The inner end e: gangway bellows, its door and marker lamps (x_dec of the 471, x_both of the 071). */
function innerEnd(c: Coach, v: Volume, L: CarLayout, e: number, frame: boolean, paint: string): void {
  const m = c.m;
  const wall = e > 0 ? L.length : 0;
  const face = wall + e * BELLOWS;
  const X = (x: number) => c.X(x);
  if (frame) m.scope("gangway", () => {
    const [a, b] = [X(wall) - e * 0.02, X(face)].sort((p, q) => p - q) as [number, number];
    // the bellows frame, x_dec columns 9..21 (z +-0.6 m before the width scale), rows 19..48
    for (const z of [-1, 1]) block(m, "rubber", a, b, fy(48), fy(19), ...side(z, 0.46, 0.6 * K_Z));
    block(m, "rubber", a, b, fy(21), fy(19), -0.46, 0.46);
    block(m, "rubber", a, b, fy(48), fy(46), -0.46, 0.46);
  });
  // the end door inside the bellows, x_dec columns 11..19, rows 26..44
  m.scope("end door", () => c.door(v, e, { x0: -0.4 * K_Z, x1: 0.4 * K_Z, y0: fy(44), y1: fy(26) }, paint, { end: true, seam: 0.03 }));
  m.scope("marker lamps", () => {
    for (const z of [-1.05, 1.05]) {
      const lens = ngon(8, 0.05, 0, z * K_Z, fy(43));
      m.sweep("lampRed", "x", lens, X(wall) + e * 0.002, lens, X(wall) + e * 0.03);
    }
  });
  m.scope("grab rails", () => endRails471(c, L.length, e));
  m.scope("coupler", () => {
    const bar = ngon(8, 0.08, Math.PI / 8, 0, 0.72);
    const [a, b] = [X(wall - e * 0.6), X(face) - e * 0.01].sort((p, q) => p - q) as [number, number];
    m.sweep("coupler", "x", bar, a, bar, b);
  });
}

/** Every car and variant, for the tests: [unit, variant]. */
export const ELEFANT_CARS: ReadonlyArray<[ElefantUnit, ElefantVariant]> = (["motorCar", "trailer", "drivingTrailer"] as const).flatMap((u) => (["cd471", "cd675", "cdBlue"] as const).map((v): [ElefantUnit, ElefantVariant] => [u, v]));

/**
 * A car's weight (t) and power (kW) in the full train: the motor car's and the
 * trailer's as the lone cars state them; the driving trailer, which has no
 * motors, an estimated 50 t (as the trailer).
 */
const TRAIN_WEIGHT: Record<ElefantUnit, number> = { motorCar: 70, trailer: 50, drivingTrailer: 50 };
const TRAIN_POWER: Record<ElefantUnit, number> = { motorCar: 1000, trailer: 0, drivingTrailer: 0 };

/** Every train length in every variant: its cars' weights and the motor car's power added up; the default length and variant named by the unit alone. */
const trainVariants = (): NonNullable<GameProperties["variants"]> =>
  (["cd471", "cd675", "cdBlue"] as const).flatMap((variant) =>
    Array.from({ length: CD471_MAX_CARS - CD471_MIN_CARS + 1 }, (_, i) => {
      const n = i + CD471_MIN_CARS;
      const slots = cd471Train(n);
      return {
        params: { unit: "train", ...(n === CD471_DEFAULT_CARS ? {} : { cars: String(n) }), ...(variant === "cd471" ? {} : { variant }) },
        weight: slots.reduce((t, s) => t + TRAIN_WEIGHT[s.car], 0),
        power: slots.reduce((t, s) => t + TRAIN_POWER[s.car], 0),
        ...(variant === "cd675" ? { maxspeed: 160 } : {}),
      };
    }),
  );

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const CD_471_GAME: GameProperties = {
  weight: 70,
  power: 1000,
  maxspeed: 140,
  accel: null,
  variants: [
    { params: { variant: "cd675" }, maxspeed: 160 },
    { params: { unit: "drivingTrailer", variant: "cd675" }, maxspeed: 160 },
    { params: { unit: "trailer", variant: "cd675" }, weight: 50, power: 0, maxspeed: 160 },
    { params: { unit: "trailer" }, weight: 50, power: 0 },
    { params: { unit: "trailer", variant: "cdBlue" }, weight: 50, power: 0 },
    ...trainVariants(),
  ],
};

export const EMU471_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-cd-471", game: CD_471_GAME, title: "CD 471 CityElefant", build: cd471, buildLod: cd471Lod, lodTriangles: CD471_LOD, params: CD471_PARAMS, catalog: EMU_CATALOG, references: "cd-471" },
];

export { LAYOUTS as ELEFANT_LAYOUTS, centreOf as elefantCentre };
export type { CarLayout as ElefantLayout };
