// The CD 843 diesel-electric railcar (Moravskoslezska vagonka Studenka,
// 1995-97) and the cars it runs with: the 943 driving trailer and the 043
// trailer. One design `veh-cd-843` whose `unit` picks the car: the 843 motor car
// with a cab at each end (default), the 943 driving trailer (cab at +X, gangway
// at -X) or the 043 trailer (gangways at both ends); `livery` paints every car in
// the red and cream they were built in (default) or CD's current blue.
//
// First transferred from vlakosimdb (assets/cd-843/native: the 24.1 m body, the 17.2 m
// pivots, the order of the windows), then redrawn from photographs (assets/cd-843/
// SOURCES.md): the ends in cd843Cab.ts, what hangs below the floor in cd843Under.ts and,
// here, the sides - different left and right on every car - and the roofs. Heights over
// the rail: windows 1.81 to 2.80 m, passenger doors 0.48 to 2.96, the motor car's eave
// 3.12, its ribbed roof panel to 3.55, the smooth one above to 3.94 round an open well;
// the trailers' eave 3.16 and arched crown 3.74. The real trailers are shorter than the
// motor car (about 19 m); here they keep its 25.2 m over the buffers, the length the game's
// trains are coupled at, the extra length spread between their windows.
// See docs/models/czech-dmus.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties } from "./design.ts";
import type { Box, Pt, Volume } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import type { DoorMotion } from "./doors.ts";
import { block, side } from "./vehicleParts.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { Car, DMU_CATALOG, DMU_PALETTE, cdSideLogo, enumParam, sideEmblem, tractionNumber, type PxBox } from "./dmuKit.ts";
import {
  CAB_JOIN_843, EAVE_843, FOOT_843, HALF_843, MOTOR_HALF, TIP_843, TRAILER_HALF, apron843, buffers843, cab843, cabSpec843, drawgear843, gangway843, type EndPaint,
} from "./cd843Cab.ts";
import { PIVOT_843, WHEELBASE_843, MOTOR_WHEEL, TRAILER_WHEEL, under843 } from "./cd843Under.ts";
import { LOD_GLASS, lodSideBox } from "./lodKit.ts";
import { bogieParts, coachBody, fitUnit, noseEnd, sideGlass, underPart } from "./lodUnits.ts";

export type Cd843Unit = "motorCar" | "drivingTrailer" | "trailer";
/** The paint of every car: vlakosimdb's red and cream (default) or CD's current blue (the Najbrt scheme). */
export type Cd843Livery = "red" | "cdBlue";

export const CD843_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", {
    motorCar: "Motor car",
    drivingTrailer: "Driving trailer",
    trailer: "Trailer",
  }),
  enumParam("livery", "Livery", {
    red: "Red and cream",
    cdBlue: "CD 843 blue",
  }),
];

/** The common body length (m), end wall to end wall: the 843's XML body; 25.2 m over the buffers. */
export const BODY_843 = 24.1;
export const LOB_843 = 25.2;

/** The running numbers, every one photographed (assets/cd-843/SOURCES.md): 843 024, 943 002 and 043 001 in red, 843 007, 943 010 and 043 007 in blue. */
const NUMBERS: Record<Cd843Livery, Record<Cd843Unit, [string, string]>> = {
  red: { motorCar: ["843", "024"], drivingTrailer: ["943", "002"], trailer: ["043", "001"] },
  cdBlue: { motorCar: ["843", "007"], drivingTrailer: ["943", "010"], trailer: ["043", "007"] },
};

export function cd843Number(unit: Cd843Unit, livery: Cd843Livery = "red"): string {
  return tractionNumber(...NUMBERS[livery][unit]);
}

/** What the car is lettered with: the 943s carry the end of their coach number, as photographed on both. */
export function cd843Lettering(unit: Cd843Unit, livery: Cd843Livery = "red"): string {
  if (unit !== "drivingTrailer") return cd843Number(unit, livery);
  return livery === "cdBlue" ? "80-29 010-3" : "80-29 002-0";
}

const c = (color: string, roughness = 0.5): MaterialSpec => ({ color, roughness });
const PALETTE: Record<string, MaterialSpec> = {
  cabGlass: { color: "#2b343b", metallic: 0.2, roughness: 0.15, glass: true },
  silver: { color: "#b9bec0", metallic: 0.3, roughness: 0.4 },
  black: c("#1c1d1f", 0.6),
  doorFrame: c("#3a3d41", 0.5),
  bufferPlate: c("#2b2d2f", 0.75),
  bellows: c("#232426", 0.85),
  beam: c("#2c2e30", 0.8),
  couplingSteel: { color: "#4c4e50", metallic: 0.3, roughness: 0.6 },
  bogieFrame: c("#4b4844", 0.85),
  axleBox: c("#5b5752", 0.8),
  spring: c("#6a655e", 0.7),
  steel: { color: "#66655f", metallic: 0.3, roughness: 0.5 },
  tank: c("#56524c", 0.85),
  engine: c("#3b3936", 0.85),
  underframe: c("#302f2d", 0.85),
  yellow: c("#e9b81c"),
  reflector: c("#d3202a", 0.35),
  wellFloor: c("#6d7072", 0.85),
  roofGear: c("#4e5254", 0.8),
  red: c("#b51f30"),
};

/** A livery: its colours, the sides' bands (bottom first), the doors, the lettering and each car's roof. */
interface Paint843 {
  palette: Record<string, MaterialSpec>;
  bands: Array<[number, number, string]>;
  /** The passenger doors' paint, the cab and luggage doors' (`bands`: the body's own), the louvres. */
  door: string;
  luggage: string;
  louvre: string;
  ink: string;
  /** Aprons by unit: the plate and its lower lip. */
  apron: Partial<Record<Cd843Unit, [string, string]>>;
  roof: Record<Cd843Unit, string>;
}

const PAINTS: Record<Cd843Livery, Paint843> = {
  red: {
    palette: { ...PALETTE, cream: c("#efdfb6"), doorRed: c("#a01b2a"), creamDark: c("#cdbd92"), apronRed: c("#7d1a24", 0.6), khaki: c("#b9ab84", 0.7), khakiDark: c("#8c7d5b", 0.7) },
    bands: [[FOOT_843, 1.12, "red"], [1.12, 1.69, "cream"], [1.69, EAVE_843, "red"]],
    door: "doorRed", luggage: "doorRed", louvre: "creamDark", ink: "letteringDark",
    apron: { motorCar: ["apronRed", "yellow"], drivingTrailer: ["khaki", "khakiDark"] },
    roof: { motorCar: "#b9bcb6", drivingTrailer: "#c9cecf", trailer: "#b1ae9e" },
  },
  cdBlue: {
    palette: { ...PALETTE, navy: c("#1e2f66"), skyBlue: c("#2f92dc"), white: c("#eceef0"), whiteDark: c("#bfc3c6") },
    bands: [[FOOT_843, 1.6, "white"], [1.6, 1.75, "navy"], [1.75, EAVE_843, "skyBlue"]],
    door: "navy", luggage: "bands", louvre: "whiteDark", ink: "navy",
    apron: { motorCar: ["navy", "yellow"], drivingTrailer: ["navy", "yellow"] },
    roof: { motorCar: "#83888a", drivingTrailer: "#3c4350", trailer: "#7f8587" },
  },
};

/** A side's window, model x: `sash` a drop light, `flap` a tilting top light, else one pane. */
interface Win { x0: number; x1: number; kind?: "sash" | "flap"; name?: string; y0?: number }
interface Door { x0: number; x1: number; leaves: 1 | 2; kind: "passenger" | "luggage" }
interface SidePlan { windows: Win[]; doors: Door[]; louvres: Array<[number, number, number, number]>; emblem: number; plate?: number }

const row = (kind: Win["kind"], ...xs: Array<[number, number]>): Win[] => xs.map(([x0, x1]) => ({ x0, x1, ...(kind ? { kind } : {}) }));
const [SILL, HEAD] = [1.81, 2.8];
const DOOR_FOOT: Record<Cd843Unit, number> = { motorCar: 0.48, drivingTrailer: 0.66, trailer: 0.66 };

const MOTOR_DOORS: Door[] = [
  { x0: -10.235, x1: -8.955, leaves: 2, kind: "luggage" },
  { x0: -5.78, x1: -4.99, leaves: 1, kind: "passenger" },
  { x0: 3.59, x1: 5.11, leaves: 2, kind: "passenger" },
];
const MOTOR_ROW = row("sash", [-4.45, -3.25], [-2.85, -1.65], [-1.25, -0.05], [0.33, 1.53]);
const MOTOR_REAR = row("sash", [7.27, 8.49], [8.88, 10.09]);
// the trailers' windows 1.38 m wide, their order as photographed
const TRAILER_DOORS: Door[] = [{ x0: -5.21, x1: -4.11, leaves: 1, kind: "passenger" }, { x0: 4.11, x1: 5.21, leaves: 1, kind: "passenger" }];
const TRAILER_WINDOWS: Win[] = [
  ...row("sash", [-11.14, -9.76], [-9.13, -7.75], [-7.12, -5.74]),
  { x0: -3.71, x1: -3.17, name: "narrow window" },
  ...row("sash", [-1.99, -0.61], [-0.02, 1.36]),
  ...row(undefined, [1.96, 3.34]),
];
const mirror = (w: Win[]): Win[] => w.map((q) => ({ ...q, x0: -q.x1, x1: -q.x0 })).reverse();
const DRIVING: Win[] = [...TRAILER_WINDOWS, ...row("sash", [5.72, 7.1], [7.72, 9.1])];

/** Each car's sides, +Z then -Z, read from photographs of both sides of every type. */
const SIDES: Record<Cd843Unit, Record<1 | -1, SidePlan>> = {
  motorCar: {
    1: {
      windows: [
        { x0: -7.59, x1: -6.97, kind: "flap", name: "toilet window" }, ...MOTOR_ROW, ...row(undefined, [1.92, 3.12]),
        { x0: 6.29, x1: 6.9, name: "narrow window" }, ...MOTOR_REAR, { x0: 10.88, x1: 11.26, name: "cab window", y0: 2.08 },
      ],
      doors: MOTOR_DOORS, louvres: [[-1.55, -1.05, 0.93, 1.5], [-8.55, -8.1, 1.16, 1.54]], emblem: -7.25, plate: 0.18,
    },
    [-1]: {
      windows: [
        { x0: -11.26, x1: -10.88, name: "cab window", y0: 2.08 }, { x0: -8.68, x1: -7.98, kind: "flap", name: "toilet window" }, { x0: -7.49, x1: -6.27, kind: "flap", name: "luggage window" },
        ...MOTOR_ROW, ...row(undefined, [1.92, 3.12], [5.66, 6.94]), ...MOTOR_REAR,
      ],
      doors: MOTOR_DOORS, louvres: [[-1.55, -1.05, 0.93, 1.5]], emblem: 8.7, plate: 0.18,
    },
  },
  drivingTrailer: {
    1: { windows: [...DRIVING, { x0: 10.35, x1: 10.8, name: "cab window", y0: 2.08 }], doors: TRAILER_DOORS, louvres: [[-0.5, 0.05, 1.0, 1.5]], emblem: -9.3 },
    [-1]: { windows: DRIVING, doors: TRAILER_DOORS, louvres: [[-0.6, -0.05, 1.0, 1.5]], emblem: 9.3 },
  },
  trailer: {
    1: { windows: [...TRAILER_WINDOWS, ...row("sash", [5.74, 7.12], [7.75, 9.13], [9.76, 11.14])], doors: TRAILER_DOORS, louvres: [[0.0, 0.55, 1.0, 1.5]], emblem: -9.9 },
    [-1]: { windows: mirror([...TRAILER_WINDOWS, ...row("sash", [5.74, 7.12], [7.75, 9.13], [9.76, 11.14])]), doors: TRAILER_DOORS, louvres: [[-0.55, 0.0, 1.0, 1.5]], emblem: 9.9 },
  },
};

const CABS: Record<Cd843Unit, number[]> = { motorCar: [-1, 1], drivingTrailer: [1], trailer: [] };
/** The cab door [x0, x1, y0, y1] at the +X end, on the -Z side; mirrored at the motor car's other end. */
const CAB_DOOR: Record<"motor" | "trailer", [number, number, number, number]> = { motor: [10.84, 11.485, 1.19, 3.01], trailer: [10.2, 10.92, 1.19, 3.01] };

/** Model metres as the kit's side boxes in native pixels (0.1 m, on a 5 m canvas). */
const px = (x0: number, y0: number, x1: number, y1: number): PxBox => [x0 * 10, 50 - y1 * 10, x1 * 10, 50 - y0 * 10];
const box = (x0: number, y0: number, x1: number, y1: number): Box => ({ x0, y0, x1, y1 });

/** A trailer's band edges stand at its own eave. */
function bandsOf(unit: Cd843Unit, paint: Paint843): Array<[number, number, string]> {
  const eave = unit === "motorCar" ? EAVE_843 : 3.16;
  return paint.bands.map(([a, b, mat], i): [number, number, string] => [a, i === paint.bands.length - 1 ? eave : b, mat]);
}

/** The body between the cabs' joins (or out to a gangway end), the sides dropped under the passenger doors. */
function body843(unit: Cd843Unit, paint: Paint843, whole = false): Volume {
  const cabs = CABS[unit], motor = unit === "motorCar";
  const end = (e: number) => TIP_843 - (cabs.includes(e) && !whole ? CAB_JOIN_843 : 0);
  const corner = (e: number): Pt[] => (cabs.includes(e) ? [[e * end(e), HALF_843]] : [[e * end(e), 1.33], [e * (end(e) - 0.12), HALF_843]]);
  // the motor car's shell ends in the floor of its roof's well
  const upper: Pt[] = motor ? [[EAVE_843, HALF_843], ...(whole ? [[3.94, 0.9] as Pt] : [[3.55, 1.1616] as Pt])] : TRAILER_HALF.slice(1);
  const foot = DOOR_FOOT[unit];
  const half: Pt[] = [[foot, HALF_843], ...upper];
  const doors = (motor ? MOTOR_DOORS : TRAILER_DOORS).filter((d) => d.kind === "passenger");
  const slant = motor ? 0.22 : 0.14;
  const crown = half[half.length - 1]![0];
  const bands = bandsOf(unit, paint);
  const strip = unit === "drivingTrailer" && "white" in paint.palette ? "white" : null; // 943 010's pale lowest strip of the roof
  return {
    name: "body",
    section: [...half.map(([y, z]): Pt => [z, y]), ...[...half].reverse().map(([y, z]): Pt => [-z, y])],
    plan: [...corner(-1), ...corner(1).reverse()],
    bottom: [[-end(-1), FOOT_843], ...doors.flatMap((d): Pt[] => [[d.x0 - 0.05 - slant, FOOT_843], [d.x0 - 0.05, foot], [d.x1 + 0.05, foot], [d.x1 + 0.05 + slant, FOOT_843]]), [end(1), FOOT_843]],
    bands: [[whole ? FOOT_843 : foot, bands[0]![1], bands[0]![2]], ...bands.slice(1), ...(strip ? [[3.16, 3.3, strip], [3.3, crown, "roofGrey"]] as Array<[number, number, string]> : [[bands[bands.length - 1]![1], crown, "roofGrey"] as [number, number, string]])],
  };
}

const paletteOf = (unit: Cd843Unit, paint: Paint843): Record<string, MaterialSpec> => {
  const roof = paint.roof[unit];
  return { ...paint.palette, roofGrey: c(roof, 0.7), roofRib: c(shade(roof, 0.8), 0.75) };
};
/** A colour darkened to `k` of its value. */
const shade = (hex: string, k: number): string => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");

export function cd843(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CD843_PARAMS, params);
  const unit = p.unit as Cd843Unit;
  const livery = p.livery as Cd843Livery;
  const paint = PAINTS[livery];
  const motor = unit === "motorCar", cabs = CABS[unit], blue = livery === "cdBlue";
  const car = new Car(paletteOf(unit, paint), { kx: 1, ky: 1, kz: 1, centre: 0, sideH: 5, frontH: 5 });
  const m = car.m;
  const foot = DOOR_FOOT[unit];
  // the passenger doors open through doorways, so an open one shows the interior (doors.ts)
  const doorBox = (d: Door): PxBox => px(d.x0, d.kind === "passenger" ? foot : 1.01, d.x1, 2.96);
  const passenger = SIDES[unit][1].doors.filter((d) => d.kind === "passenger");
  const body = car.volume(body843(unit, paint), car.doorways(passenger.map(doorBox), 0.03));
  m.scope("body", () => {
    for (const s of [1, -1] as const)
      m.scope(s > 0 ? "right side" : "left side", () => {
        const plan = SIDES[unit][s];
        m.scope("windows", () => windows843(car, body, s, plan.windows));
        m.scope("doors", () => doors843(car, body, s, plan.doors, paint, doorBox));
        for (const e of cabs) if (s === -e) m.scope(`cab door ${e > 0 ? 1 : 2}`, () => cabDoor(car, body, s, e, motor, blue));
        m.scope("trim", () => sideTrim(car, body, s, plan, unit, paint));
        const text = cd843Lettering(unit, livery);
        if (blue) {
          const w = motor || unit === "drivingTrailer" ? 2.0 : 0.62;
          const x = motor ? (s > 0 ? -4.15 : -4.45) : s > 0 ? plan.emblem : plan.emblem - w;
          cdSideLogo(car, body, s, px(x, 1.16, x + 0.62, 1.5), paint.ink, { wordmark: unit !== "trailer", number: text });
        } else {
          m.scope("emblem", () => sideEmblem(car, body, s, px(plan.emblem - 0.32, 1.22, plan.emblem + 0.32, 1.58), paint.ink));
          m.scope("running number", () => car.c.inscription(body, s, motor ? -3.3 : plan.emblem, [{ text: unit === "trailer" ? `${text} Btn` : text, y: 0.93, h: 0.1 }], 0.006, "lettering"));
        }
      });
  });
  m.scope("roof", () => (motor ? motorRoof(car) : trailerRoof(m, cabs)));
  const ends: EndPaint = { bands: bandsOf(unit, paint), apron: "", lip: "", ink: paint.ink, blue };
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      if (cabs.includes(e)) {
        cab843(m, { e, motor, paint: ends, number: cd843Lettering(unit, livery) });
        m.scope("apron", () => apron843(m, e, ...paint.apron[unit]!));
      } else {
        gangway843(m, e, ends);
        // the shunter's rail at the body's corner, over the step (043 001, 043 007)
        m.scope("handrails", () => { for (const s of [1, -1]) car.c.handrail(body, s, e * 11.72, 1.2, 2.25); });
      }
      m.scope("buffers", () => buffers843(m, e));
      m.scope("drawgear", () => drawgear843(m, e, cabs.includes(e)));
    });
  under843(car.c, motor, cabs);
  return m;
}

function windows843(car: Car, v: Volume, s: number, list: readonly Win[]): void {
  const counts = new Map<string, number>();
  for (const w of list) {
    const name = w.name ?? "window";
    const n = (counts.get(name) ?? 0) + 1;
    counts.set(name, n);
    const head = w.y0 ? 2.9 : HEAD;
    car.m.scope(`${name} ${n}`, () => {
      car.c.window(v, s, box(w.x0, w.y0 ?? SILL, w.x1, head), { frame: "silver", fw: w.kind ? 0.05 : 0.035, round: 0.1, thin: true });
      if (w.kind) {
        const y = w.kind === "sash" ? 2.31 : 2.53, z = s * (HALF_843 + 0.014);
        car.m.scope("sash", () => quad(car.m, "silver", [w.x0 + 0.04, y, z], [w.x1 - 0.04, y, z], [w.x1 - 0.04, y + 0.06, z], [w.x0 + 0.04, y + 0.06, z], [0, 0, s]));
      }
    });
  }
}

function doors843(car: Car, v: Volume, s: number, list: readonly Door[], paint: Paint843, at: (d: Door) => PxBox): void {
  list.forEach((d, i) => {
    const b = car.side(at(d));
    // tall narrow rounded panes, one a leaf, in black rubber
    const w = (d.x1 - d.x0) / d.leaves;
    const pw = d.leaves > 1 ? 0.31 : 0.4;
    const panes = Array.from({ length: d.leaves }, (_, k): Box => { const x = d.x0 + w * (k + 0.5); return box(x - pw / 2, 1.72, x + pw / 2, 2.78); });
    const look = { frame: "rubber", fw: 0.03, round: 0.12, thin: true };
    car.m.scope(`door ${i + 3}`, () => {
      if (d.kind === "luggage") {
        car.c.door(v, s, b, paint.luggage, { seam: 0.02 });
        car.m.scope("split", () => car.c.sidePanel(v, "seam", s, box((d.x0 + d.x1) / 2 - 0.01, b.y0 + 0.03, (d.x0 + d.x1) / 2 + 0.01, b.y1 - 0.03), 0.014, 0.003));
        panes.forEach((g, j) => car.m.scope(`glass ${j + 1}`, () => flatWindow(car, v, s, { ...g, y0: 1.8 }, 0.03, 0.12)));
        return;
      }
      const motion: DoorMotion = d.leaves > 1 ? { kind: "plug", leaves: 2 } : { kind: "plug", leaves: 1, toward: d.x0 < 0 ? "high" : "low" };
      const cx = (d.x0 + d.x1) / 2;
      const mark = d.leaves > 1 ? cx + w / 2 : cx;
      car.c.door(v, s, b, paint.door, {
        seam: 0.03, opens: motion,
        leafWork: (clip) => {
          panes.forEach((g, j) => { const q = clip(g); if (q) car.m.scope(`glass ${j + 1}`, () => car.c.window(v, s, q, look)); });
          const q = clip(box(mark - 0.1, 1.3, mark + 0.1, 1.5));
          if (q && q.x1 - q.x0 > 0.19) car.m.scope("class", () => { car.c.numeral(v, s, "2", mark, 1.36, 0.22, 0.016, "lettering"); car.c.sidePanel(v, "lettering", s, box(mark - 0.06, 1.12, mark + 0.06, 1.26), 0.016, 0.003); });
        },
      });
    });
  });
}

/** A pane in its rubber laid flat on a shut door's leaf. */
function flatWindow(car: Car, v: Volume, s: number, b: Box, fw: number, r: number): void {
  car.m.scope("frame", () => car.c.roundPanel(v, "rubber", s, b, r, 0.014, 0, 2, true));
  car.m.scope("glass", () => car.c.roundPanel(v, "glass", s, box(b.x0 + fw, b.y0 + fw, b.x1 - fw, b.y1 - fw), r - fw, 0.018, 0, 2, true));
}

const quad = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c3: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c3, a, c3, d], n);

/** The driver's door at cab end e, with its long handrails and the socket's recess below it. */
function cabDoor(car: Car, v: Volume, s: number, e: number, motor: boolean, blue: boolean): void {
  const [xa, xb, y0, y1] = CAB_DOOR[motor ? "motor" : "trailer"];
  const [x0, x1] = [e * xa, e * xb].sort((p, q) => p - q) as [number, number];
  car.c.door(v, s, box(x0, y0, x1, y1), "bands", { seam: 0.02 });
  car.m.scope("window", () => flatWindow(car, v, s, box(x0 + 0.12, 2.08, x1 - 0.12, 2.9), 0.025, 0.09));
  const inner = e * (xa - 0.09);
  for (const [i, [y, t]] of ([[1.2, 2.25], [1.2, 2.25]] as const).entries()) {
    if (i === 1 && motor) continue; // the motor car's outer rail stands on the tapered cab side (below)
    car.m.scope("handrails", () => car.c.handrail(v, s, i ? e * (xb + 0.09) : inner, y, t));
  }
  if (motor) car.m.scope("handrails", () => {
    const [x, z] = [e * 11.63, s * 1.435];
    car.m.rod("steel", [x, 1.2, z], [x, 2.05, z], 0.016, 6);
    for (const y of [1.21, 2.03]) car.m.rod("steel", [x, y, z], [x, y, s * 1.38], 0.012, 5);
  });
  car.m.scope("recess", () => car.c.sidePanel(v, blue ? "whiteDark" : "doorRed", s, box(Math.min(e * 10.72, e * 11.12), 0.9, Math.max(e * 10.72, e * 11.12), 1.02), 0.005, 0.003));
}

/** Gutters over the doors, louvres, the red emergency handles, the number plate and the hanging posts. */
function sideTrim(car: Car, v: Volume, s: number, plan: SidePlan, unit: Cd843Unit, paint: Paint843): void {
  const m = car.m, motor = unit === "motorCar";
  const upper = paint.bands[paint.bands.length - 1]![2];
  m.scope("gutters", () => { for (const d of plan.doors) block(m, upper, d.x0 - 0.22, d.x1 + 0.22, 3.02, 3.05, ...side(s, HALF_843 - 0.01, HALF_843 + 0.035)); });
  m.scope("louvres", () => {
    for (const [x0, x1, y0, y1] of plan.louvres) {
      car.c.sidePanel(v, paint.louvre, s, box(x0, y0, x1, y1), 0.005, 0.003);
      const n = Math.round((y1 - y0) / 0.075);
      for (let i = 0; i < n; i++) {
        const [a, b, z] = [y0 + ((i + 0.35) * (y1 - y0)) / n, y0 + ((i + 0.7) * (y1 - y0)) / n, s * (HALF_843 + 0.009)];
        quad(m, "seam", [x0 + 0.035, a, z], [x1 - 0.035, a, z], [x1 - 0.035, b, z], [x0 + 0.035, b, z], [0, 0, s]);
      }
    }
  });
  m.scope("handles", () => { for (const d of plan.doors) if (d.kind === "passenger") car.c.sidePanel(v, "reflector", s, box(d.x0 - 0.32, 1.36, d.x0 - 0.22, 1.52), 0.007, 0.003); });
  if (plan.plate !== undefined && paint.ink === "letteringDark")
    m.scope("plate", () => {
      car.c.sidePanel(v, "reflector", s, box(plan.plate! - 0.42, 1.3, plan.plate! + 0.42, 1.48), 0.008, 0.004);
      car.c.inscription(v, s, plan.plate!, [{ text: cd843Number(unit), y: 1.345, h: 0.09 }], 0.012, "lettering");
    });
  // the side lamp's or aerial's post hanging from the sill beside a bogie
  const low = paint.bands[0]![2];
  if (motor) m.scope("posts", () => { for (const x of [8.1, -7.7]) block(m, low, x - 0.07, x + 0.07, 0.45, 1.0, ...side(s, HALF_843 - 0.12, HALF_843 + 0.05)); });
}

/** A rib along the roof on the slope between two section points, standing 2 cm off it. */
function rib(m: MeshBuilder, x0: number, x1: number, at: (t: number) => Pt, n: Pt, t: number, w: number): void {
  for (const s of [-1, 1]) {
    const [a, b] = [at(t - w / 2), at(t + w / 2)];
    const h = 0.024;
    const ring = ([[a[0] - n[0] * 0.01, a[1] - n[1] * 0.01], [a[0] + n[0] * h, a[1] + n[1] * h], [b[0] + n[0] * h, b[1] + n[1] * h], [b[0] - n[0] * 0.01, b[1] - n[1] * 0.01]] as Pt[]).map(([z, y]): [number, number] => [s * z, y]);
    m.sweep("roofRib", "x", ring, x0, ring, x1);
  }
}

/** The motor car's roof: ribbed slopes, a gap, smooth slopes above it round an open well full of machinery. */
function motorRoof(car: Car): void {
  const m = car.m;
  const end = TIP_843 - CAB_JOIN_843;
  const [ex, ey, tx, ty] = [HALF_843, EAVE_843, 0.9, 3.94];
  const len = Math.hypot(ex - tx, ty - ey);
  const n: Pt = [(ty - ey) / len, (ex - tx) / len];
  const on = (t: number): Pt => [ex + (tx - ex) * t, ey + (ty - ey) * t];
  m.scope("ribs", () => { for (const t of [0.06, 0.145, 0.23, 0.315, 0.4, 0.485]) rib(m, -9.95, 9.95, on, n, t, 0.035); });
  m.scope("upper panels", () => {
    for (const s of [-1, 1]) {
      const [a, b] = [on(0.56), on(1)];
      const ring = ([a, b, [b[0] - 0.1, b[1]], [a[0] - 0.1, a[1]]] as Pt[]).map(([z, y]): [number, number] => [s * z, y]);
      m.sweep("roofGrey", "x", ring, -end + 0.003, ring, end - 0.003);
      block(m, "underframe", -end, end, 3.54, 3.6, ...side(s, 1.0, 1.09));
      for (const x of [-7.7, -3.85, 0, 3.85, 7.7]) {
        const w = ([[a[0] + n[0] * 0.004, a[1] + n[1] * 0.004], [b[0] + n[0] * 0.004, b[1] + n[1] * 0.004]] as Pt[]);
        m.facets("roofRib", [[x - 0.012, w[0]![1], s * w[0]![0]], [x + 0.012, w[0]![1], s * w[0]![0]], [x + 0.012, w[1]![1], s * w[1]![0]], [x - 0.012, w[0]![1], s * w[0]![0]], [x + 0.012, w[1]![1], s * w[1]![0]], [x - 0.012, w[1]![1], s * w[1]![0]]], [0, n[1], s * n[0]]);
      }
    }
    for (const e of [-1, 1]) { const [x0, x1] = [e * (end + 0.02), e * (end - 0.05)].sort((p, q) => p - q) as [number, number]; block(m, "roofGrey", x0, x1, 3.552, 3.93, -0.87, 0.87); }
  });
  // the slatted air intakes in the smooth collar behind each hood
  m.scope("intakes", () => {
    for (const s of [-1, 1]) for (const e of [-1, 1]) {
      const q = (x: number, t: number, off: number): [number, number, number] => { const z = on(t); return [e * x, z[1] + n[1] * off, s * (z[0] + n[0] * off)]; };
      m.slab("seam", [q(10.15, 0.16, 0.006), q(11.25, 0.16, 0.006), q(11.25, 0.5, 0.006), q(10.15, 0.5, 0.006)], [0, -n[1] * 0.02, -s * n[0] * 0.02]);
      for (let i = 0; i < 6; i++) { const t = 0.175 + i * 0.054; quad(m, "roofGrey", q(10.19, t, 0.0095), q(11.21, t, 0.0095), q(11.21, t + 0.03, 0.0095), q(10.19, t + 0.03, 0.0095), [0, n[1], s * n[0]]); }
    }
  });
  m.scope("well", () => {
    block(m, "wellFloor", -end + 0.06, end - 0.06, 3.545, 3.565, -0.98, 0.98);
    // caged resistor banks, two rectifier boxes with louvres, a duct and small boxes between them
    for (const x of [-8.6, -6.9, 6.2, 7.9]) cage(m, x);
    for (const x of [-2.3, 2.9]) {
      block(m, "wellFloor", x - 0.95, x + 0.95, 3.56, 3.98, -0.62, 0.62);
      for (const s of [-1, 1]) for (let i = 0; i < 2; i++) block(m, "roofGear", x - 0.8, x + 0.8, 3.66 + i * 0.14, 3.74 + i * 0.14, ...side(s, 0.615, 0.632));
      block(m, "roofGear", x - 0.7, x + 0.7, 3.975, 3.995, -0.42, 0.42);
    }
    block(m, "roofGear", -0.9, 1.4, 3.56, 3.8, -0.3, 0.3);
    for (const x of [-10.3, -5.3, 9.6, 4.7]) block(m, "roofGear", x - 0.3, x + 0.3, 3.56, 3.82, -0.45, 0.45);
  });
  for (const [i, x] of [-3.75, 1.85].entries())
    m.scope(`exhaust ${i + 1}`, () => {
      m.emit("smoke", [x, 4.16, 0.45], 0.09);
      m.prism("roofGear", ngon(10, 0.15, 0, x, 0.45), 3.56, 3.9);
      m.prism("exhaust", ngon(10, 0.09, 0, x, 0.45), 3.9, 4.16);
    });
}

/** A braking resistor's cage: finned elements between end plates under a rail. */
function cage(m: MeshBuilder, x: number): void {
  block(m, "seam", x - 0.56, x + 0.56, 3.6, 3.9, -0.5, 0.5);
  for (let i = 0; i < 5; i++) block(m, "roofGear", x - 0.55 + i * 0.265, x - 0.51 + i * 0.265, 3.58, 3.97, -0.56, 0.56);
  for (const s of [-1, 1]) block(m, "silver", x - 0.62, x + 0.62, 3.95, 3.985, ...side(s, 0.565, 0.6));
}

/** The trailers' arched roof: ribs along it, a few vents, and an air intake behind the 943's cab. */
function trailerRoof(m: MeshBuilder, cabs: readonly number[]): void {
  const end = (e: number) => (cabs.includes(e) ? 10.0 : 11.6);
  m.scope("ribs", () => {
    for (let i = 1; i + 1 < TRAILER_HALF.length; i++) {
      const [y0, z0] = TRAILER_HALF[i]!, [y1, z1] = TRAILER_HALF[i + 1]!;
      const len = Math.hypot(z0 - z1, y1 - y0);
      const n: Pt = [(y1 - y0) / len, (z0 - z1) / len];
      const on = (t: number): Pt => [z0 + (z1 - z0) * t, y0 + (y1 - y0) * t];
      for (const t of i === 1 ? [0.88] : len > 0.24 ? [0.3, 0.75] : [0.5]) rib(m, -end(-1), end(1), on, n, t, 0.03 / len);
    }
  });
  m.scope("vents", () => {
    for (const x of [-8.6, -3.2, 2.6, 7.4]) { block(m, "roofGrey", x - 0.24, x + 0.24, 3.71, 3.82, -0.24, 0.24); block(m, "roofRib", x - 0.29, x + 0.29, 3.82, 3.845, -0.29, 0.29); }
    m.prism("roofGear", ngon(8, 0.05, 0, -4.3, 0.55), 3.6, 3.95);
  });
  for (const e of cabs)
    m.scope("intakes", () => {
      const [a, b] = [[1.41, 3.33], [1.22, 3.535]] as [Pt, Pt];
      const len = Math.hypot(a[0] - b[0], b[1] - a[1]);
      const n: Pt = [(b[1] - a[1]) / len, (a[0] - b[0]) / len];
      for (const s of [-1, 1]) {
        const q = (x: number, t: number, off: number): [number, number, number] => [e * x, a[1] + (b[1] - a[1]) * t + n[1] * off, s * (a[0] + (b[0] - a[0]) * t + n[0] * off)];
        m.slab("seam", [q(10.25, 0, 0.03), q(11.3, 0, 0.03), q(11.3, 1, 0.03), q(10.25, 1, 0.03)], [0, -n[1] * 0.06, -s * n[0] * 0.06]);
        for (let i = 0; i < 5; i++) { const t = 0.05 + i * 0.195; quad(m, "roofGrey", q(10.29, t, 0.0335), q(11.26, t, 0.0335), q(11.26, t + 0.11, 0.0335), q(10.29, t + 0.11, 0.0335), [0, n[1], s * n[0]]); }
      }
    });
}

/**
 * A car of the 843 family for distant views (lodUnits.ts): its own roof shape, the bands, each cab's
 * hood in the body's colour with one dark windscreen, the side window band, the aprons, the bogies
 * and the machinery between them.
 */
export function cd843Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CD843_PARAMS, params);
  const unit = p.unit as Cd843Unit;
  const paint = PAINTS[p.livery as Cd843Livery];
  const motor = unit === "motorCar", cabs = CABS[unit];
  const bands = bandsOf(unit, paint);
  const half = motor ? MOTOR_HALF : TRAILER_HALF;
  const crown = half[half.length - 1]![0];
  const coarse = (t: readonly Pt[]): Pt[] => (motor ? [...t] : t.filter(([y]) => [FOOT_843, 3.16, 3.42, 3.6, crown].includes(y)));
  const upper = bands[bands.length - 1]![2];
  const nose = (e: number) => {
    const s = cabSpec843({ e, motor, paint: { bands, apron: "", lip: "", ink: paint.ink, blue: false }, number: "" });
    const profile: Pt[] = motor ? [[FOOT_843, 0], [EAVE_843, 0], [3.94, 0.4]] : [[FOOT_843, 0], [3.42, 0.03], [crown, 0.4]];
    return noseEnd({ ...s, profile, half: coarse(half), cornerDepth: [[FOOT_843, 0.4], [crown, 0.4]], rows: [FOOT_843, crown] }, [...bands.slice(0, -1), [bands[bands.length - 1]![0], crown, upper]], [{ u: [-1.1, 1.1], y: [2.22, 3.18], mat: LOD_GLASS }]);
  };
  const v = body843(unit, paint, true);
  const { bottom: _bottom, ...whole } = v;
  const flat: Volume = { ...whole, section: [...coarse(half).map(([y, z]): Pt => [z, y]), ...coarse(half).reverse().map(([y, z]): Pt => [-z, y])], plan: [[-TIP_843, HALF_843], [TIP_843, HALF_843]], bands: [...bands, [bands[bands.length - 1]![1], crown, "roofGrey"]] };
  const glass = SIDES[unit][1].windows.filter((w) => !w.y0).map((w) => ({ x0: w.x0, x1: w.x1, y0: SILL, y1: HEAD }));
  const body = coachBody([{ v: flat, X: (x) => x }], { y0: FOOT_843, ...(cabs.includes(1) ? { front: nose(1) } : {}), ...(cabs.includes(-1) ? { rear: nose(-1) } : {}), windows: sideGlass(glass, 0.75) });
  const reach = WHEELBASE_843 / 2 + (motor ? MOTOR_WHEEL : TRAILER_WHEEL) + 0.2;
  return fitUnit({
    palette: { ...DMU_PALETTE, ...paletteOf(unit, paint) },
    bodies: [body],
    parts: [
      ...bogieParts([[-PIVOT_843, reach], [PIVOT_843, reach]], FOOT_843),
      motor ? underPart(-4.6, 3.3, 0.34, FOOT_843, 1.28) : underPart(-2.7, 3.75, 0.36, FOOT_843, 1.27),
      ...cabs.map((e) => ({ optional: 30, draw: (m: MeshBuilder) => m.scope("apron", () => {
        const [a, b] = [e * 11.55, e * 12.1].sort((q, r) => q - r) as [number, number];
        lodSideBox(m, paint.apron[unit]![0], [[a, 0.2], [b, 0.2], [b, FOOT_843], [a, FOOT_843]], -1.15, 1.15);
      }) })),
    ],
  }, 100);
}

export const CD843_UNITS: readonly Cd843Unit[] = ["motorCar", "drivingTrailer", "trailer"];

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const CD_843_GAME: GameProperties = {
  weight: 56,
  power: 423,
  maxspeed: 100,
  accel: null,
  // variants match the selection exactly: the trailers' figures again in every other livery
  variants: [undefined, "cdBlue"].flatMap((livery) => (["drivingTrailer", "trailer"] as const).map((unit) => ({
    params: { unit, ...(livery ? { livery } : {}) }, weight: 25, power: 0, maxspeed: 120,
  }))),
};

export const DMU843_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-cd-843", game: CD_843_GAME, title: "CD 843 / 943 / 043", build: cd843, buildLod: cd843Lod, params: CD843_PARAMS, catalog: DMU_CATALOG, references: "cd-843" },
];
