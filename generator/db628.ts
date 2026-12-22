// The DB 628, the two-car diesel railcar of the Deutsche Bundesbahn's branch
// lines: one design `veh-db-628` whose `unit` builds the 628.2 motor car (the
// default), its cab at +X and the short-coupled inner end at -X, or one of the
// n-Wagen coaches that run with it in the game's sets (Bn, ABn and the BDnrf
// driving trailer, dbNWagen.ts), in the mint-turquoise livery of the 1990s
// (vlakosimdb db_628, db_*iv, the default) or DB Regio's traffic red (db_628vr,
// db_*vr), or the full train: the motor car and its partner (928 289, a driving
// trailer, in mint; 629 305, a second motor car, in red).
//
// First reconstructed from the native vlakosimdb XML and BMPs in assets/db-628/native
// (0.1 m a pixel: the lengths, the bogies, the window pitch), then redrawn after
// photographs: the cab end is its own face (db628Face.ts), and the section, heights,
// doors, windows, paint and roof follow the pictures where they and the texture differ
// (docs/models/recognisable-trains.md "db-628"). The car is 22.70 m from the cab's
// buffers to the middle of the short coupling (the 628.2 set is 45.40 m over buffers).
// See docs/models/foreign-units.md.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties } from "./design.ts";
import { Coach, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { centreCoupler, DMU_CATALOG, enumParam, tractionNumber } from "./emuParts.ts";
import { bOf, coupledTrain, toBody, unitBogie, type CoupledJoint, type SideMap } from "./unitParts.ts";
import { DB628_CREASE, DB628_SCREEN, DB628_SECTION, drawDb628Face, FACE_JOIN, type Db628FacePaint } from "./db628Face.ts";
import type { NoseLayer } from "./cabNose.ts";
import { nWagen, type NWagenLivery, type NWagenVariant } from "./dbNWagen.ts";
import { LOD_GLASS, type LodPart, type LodSections } from "./lodKit.ts";
import { coachLod } from "./lodClassic.ts";
import { bogieParts, coachBody, fitUnit, shiftBody, sideGlass, skirtParts, turnBody, underPart, type UnitBody } from "./lodUnits.ts";

export type Db628Livery = "mint" | "red";
export type Db628Unit = "motorCar" | NWagenVariant | "train";

/** The full train: one 628 unit, its two cars joined by a gangway (units in multiple are the player's to couple). */
export const DB628_TRAIN_CARS = 2;

export const DB628_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", {
    motorCar: "Motor car",
    bn: "Bn",
    abn: "ABn",
    bdnrf: "BDnrf",
    train: "Full train",
  }),
  enumParam("livery", "Livery", {
    mint: "Mint",
    red: "Traffic red",
  }),
];

/** Source x 22.45 m (the middle of the short coupling) is body metre 0; the cab's buffers are at x -0.25 m. */
export const DB628_MAP: SideMap = { x0: 22.45, H: 5 };
/** Length from the cab's buffer faces to the middle of the short coupling: half the 628.2 set's 45.40 m. */
export const DB628_LENGTH = 22.7;
const B = (x: number) => bOf(DB628_MAP, x);
/** A side box from source x x0..x1 (metres from the cab) and heights. */
const bx = (x0: number, x1: number, y0: number, y1: number): Box => ({ x0: B(x1), x1: B(x0), y0, y1 });

/** The face's crease (source x): the body is 21.9 m long from it to the inner end's wall. */
const TIP = 0.2;
/** Where the body's straight side starts behind the face (source x). */
const SIDE_START = TIP + FACE_JOIN[0]![1];
/** Where the cab's smooth dome ends and the corrugated roof starts. */
const DOME_END = TIP + FACE_JOIN[3]![1];
/** The inner end's wall. */
const WALL = 22.1;
/** The sill between the bogies, the skirts at the doors. */
const SILL = 0.92;
/** The upright wall's top, where the shoulder starts: the gutter over the doors. */
const GUTTER = 3.22;

interface Livery {
  palette: Record<string, MaterialSpec>;
  /** The side's horizontal paint, bottom up. */
  bands: Array<[number, number, string]>;
  face: Omit<Db628FacePaint, "number">;
  /** The front number: with the check digit or without it. */
  frontNumber: { digits: number; h: number; mat: string };
  /** The paint seen from afar: the side's bands and the front's. */
  far: { side: Array<[number, number, string]>; front: Array<[number, number, string]> };
  /** The door leaves by height, or "bands" for the body's own bands. */
  door: "bands" | Array<[number, number, string]>;
  serial: string;
  /** The first-class line's height over the windows (the partner car's). */
  firstClass: [number, number];
  /** The running number's paint and foot. */
  lettering: { mat: string; y: number };
}

/** The mint livery's pastel stripe: from the crease's line it widens back over the cab side to the door. */
const PASTEL = { y0: 1.65, front: 1.69, top: 1.95, d0: 0.35, d1: 1.66 };
const pastelWedge: NoseLayer = {
  mat: "paleBlue", name: "paleBlue wedge", where: { side: true, y: [PASTEL.y0, PASTEL.top] },
  inside: (q) => q.y >= PASTEL.y0 && q.y <= PASTEL.front + ((q.d - PASTEL.d0) / (PASTEL.d1 - PASTEL.d0)) * (PASTEL.top - PASTEL.front),
};

// the paint boundaries are the photographs' (628 306, 628 289 and 928 288 in mint; 628 305, 628 254 and 928 318 in red)
const LIVERIES: Record<Db628Livery, Livery> = {
  mint: {
    palette: {
      roof: { color: "#d3d5d4", roughness: 0.7 },
      white: { color: "#ecedeb", roughness: 0.5 },
      lightGrey: { color: "#d2d4d0", roughness: 0.5 },
      mint: { color: "#489088", roughness: 0.5 },
      paleBlue: { color: "#82b7bd", roughness: 0.5 },
    },
    bands: [[0.57, PASTEL.y0, "lightGrey"], [PASTEL.y0, PASTEL.top, "paleBlue"], [PASTEL.top, GUTTER, "mint"], [GUTTER, 3.71, "white"], [3.71, 3.95, "roof"]],
    face: {
      bands: [[0.57, PASTEL.y0, "lightGrey"], [PASTEL.y0, PASTEL.front, "paleBlue"], [PASTEL.front, GUTTER, "mint"], [GUTTER, 3.71, "white"]],
      field: { mat: "white", y: 2.21, u: 1.45 }, roof: { mat: "white", y: 3.71 }, layers: [pastelWedge],
      frame: "frame", bezel: "sash", ring: "numeral", buffers: "lightGrey", sign: ["dbRed", "numeral"], display: "NEUSTADT HBF",
    },
    frontNumber: { digits: 9, h: 0.1, mat: "numeral" },
    far: { side: [[0.57, 1.72, "lightGrey"], [1.72, GUTTER, "mint"], [GUTTER, 3.95, "white"]], front: [[0.57, DB628_CREASE, "lightGrey"], [DB628_CREASE, 2.21, "mint"], [2.21, 3.95, "white"]] },
    door: "bands",
    serial: "289",
    firstClass: [3.24, 3.34],
    lettering: { mat: "lettering", y: 1.42 },
  },
  red: {
    palette: {
      roof: { color: "#8d9296", roughness: 0.7 },
      white: { color: "#dcdedb", roughness: 0.5 },
      red: { color: "#c9151e", roughness: 0.5 },
      lowGrey: { color: "#5f666b", roughness: 0.6 },
      maskGrey: { color: "#6c737a", roughness: 0.55 },
      doorGrey: { color: "#c5c8c7", roughness: 0.5 },
      frameLight: { color: "#b9bdbf", metallic: 0.2, roughness: 0.5 },
    },
    bands: [[0.57, 1.17, "lowGrey"], [1.17, 1.42, "white"], [1.42, 3.1, "red"], [3.1, GUTTER, "white"], [GUTTER, 3.71, "red"], [3.71, 3.95, "roof"]],
    face: {
      bands: [[0.57, 1.17, "lowGrey"], [1.17, 1.42, "white"], [1.42, 3.71, "red"]],
      field: { mat: "maskGrey", y: 1.8, u: 1.4 }, roof: { mat: "maskGrey", y: 3.71 },
      frame: "frameLight", bezel: "frameLight", ring: "frameLight", buffers: "lowGrey", sign: ["numeral", "dbRed"], display: "RB92 MAYEN WEST",
    },
    frontNumber: { digits: 7, h: 0.12, mat: "numeral" },
    far: { side: [[0.57, 1.42, "white"], [1.42, 3.71, "red"], [3.71, 3.95, "roof"]], front: [[0.57, 1.42, "white"], [1.42, 1.8, "red"], [1.8, 3.95, "maskGrey"]] },
    door: [[0.57, 1.17, "lowGrey"], [1.17, GUTTER, "doorGrey"]],
    serial: "305",
    firstClass: [3.105, 3.215],
    lettering: { mat: "numeral", y: 0.98 },
  },
};

/** What tells a unit's cars apart: the class, the drive, the first-class section behind the cab. */
export interface Db628Car {
  number: string;
  /** Engines under the floor, the exhaust on the roof, a powered inner bogie. */
  powered: boolean;
  firstClass: boolean;
}
/** The 628 and the car it is short-coupled to: 928 289 (a driving trailer) in mint, 629 305 (a motor car) in red. */
export function db628Cars(livery: Db628Livery): [Db628Car, Db628Car] {
  const n = LIVERIES[livery].serial;
  return [
    { number: tractionNumber("628", n), powered: true, firstClass: false },
    livery === "mint" ? { number: tractionNumber("928", n), powered: false, firstClass: true } : { number: tractionNumber("629", n), powered: true, firstClass: true },
  ];
}

const PALETTE: Record<string, MaterialSpec> = {
  frame: { color: "#26282b", roughness: 0.6 },
  sash: { color: "#b4b8ba", metallic: 0.2, roughness: 0.45 },
  glass: { color: "#4a4c58", metallic: 0.2, roughness: 0.15, glass: true },
  frosted: { color: "#93a3ae", roughness: 0.4, glass: true },
  display: { color: "#20242a", roughness: 0.3 },
  displayText: { color: "#d9d6ae", roughness: 0.4 },
  cabBlack: { color: "#1c1c1c", roughness: 0.5 },
  gangway: { color: "#3d3e41", roughness: 0.9 },
  skirtDark: { color: "#2e2c2f", roughness: 0.8 },
  headstock: { color: "#45494d", roughness: 0.8 },
  bufferHead: { color: "#33363a", metallic: 0.2, roughness: 0.6 },
  plate: { color: "#e4e6e2", roughness: 0.5 },
  vent: { color: "#9ba0a2", roughness: 0.7 },
  sign: { color: "#b9bcba", roughness: 0.5 },
  yellow: { color: "#e2b714", roughness: 0.5 },
  dbRed: { color: "#c4161c", roughness: 0.4 },
  lettering: { color: "#303030", roughness: 0.5 },
  numeral: { color: "#f0f1ee", roughness: 0.5 },
  lampWhite: { color: "#f3f5f6", roughness: 0.2, lamp: { role: "head" } },
  lampRed: { color: "#c8202c", roughness: 0.3, lamp: { role: "tail" } },
  coupler: { color: "#3a3c3f", metallic: 0.3, roughness: 0.5 },
  motor: { color: "#2e3033", roughness: 0.8 },
  engine: { color: "#3b3d40", roughness: 0.8 },
  tank: { color: "#777c7e", roughness: 0.8 },
  rubber: { color: "#1c1c1e", roughness: 0.95 },
};

/** The elevation `pts` (source x, y) with extra points at the heights `ys` it crosses: a volume clamped by it stays on its slope. */
function crossing(pts: Pt[], ys: readonly number[]): Pt[] {
  const out = [...pts];
  for (const y of ys)
    for (let i = 0; i + 1 < pts.length; i++) {
      const [xa, ya] = pts[i]!;
      const [xb, yb] = pts[i + 1]!;
      if ((y - ya) * (y - yb) < -1e-9) out.push([xa + ((y - ya) / (yb - ya)) * (xb - xa), y]);
    }
  return out;
}

/** Bogie centres (source x, the BMP's wheel columns 31/50 and 182/201), 1.9 m wheelbase, 770 mm wheels. */
export const DB628_BOGIES: [number, number] = [4.05, 19.15];
export const DB628_WHEELBASE = 1.9;

/** The nine big windows of each side: one between the doors' vestibule and the saloon, then eight 1.7 m apart. */
const WIN: [number, number] = [2.0, 3.08];
const WINDOWS: Array<[number, number]> = [[3.66, 4.84], ...Array.from({ length: 8 }, (_, i): [number, number] => [6.61 + 1.7 * i, 7.81 + 1.7 * i])];
/** The lavatory's narrow window at the inner end of the right side, where the left side has its second door. */
const WC_WINDOW: [number, number] = [20.95, 21.6];
/** The doors: behind the cab on both sides, at the inner end on the left side only. */
const DOORS: Array<{ door: Box; glass: Box[]; sides: readonly number[] }> = [1.9, 20.42].map((x, i) => ({
  door: bx(x, x + 1.045, 0.615, 3.19),
  glass: [bx(x + 0.15, x + 0.89, 1.92, 3.02), bx(x + 0.15, x + 0.89, 1.05, 1.62)],
  sides: i === 0 ? [1, -1] : [-1],
}));
/** The side of the car with door `d`. */
const doorsOn = (s: number) => DOORS.filter((d) => d.sides.includes(s));

/** The n-Wagen paint of each 628 livery: the coaches' iv is the 628's mint, their vr its traffic red. */
export const DB628_COACH_LIVERY: Record<Db628Livery, NWagenLivery> = { mint: "iv", red: "vr" };

/** The body behind the face: up to the shoulder it reaches the cab window, over it the end of the face's dome (db628Face.ts FACE_JOIN). */
function bodyVolume(L: Livery): Volume {
  // a millimetre under the face's edge, so no hairline opens at the seam
  const edge = FACE_JOIN.slice(1).map(([y, d], i): Pt => ([TIP + d, i === 0 ? y + 0.002 : i === 1 ? y + 0.001 : y]));
  return {
    name: "body",
    section: DB628_SECTION,
    plan: [[B(WALL), 1.425], [B(SIDE_START), 1.425]],
    top: toBody(DB628_MAP, crossing(edge, [...DB628_SECTION.map((p) => p[1]), ...L.bands.map((b) => b[0])])),
    // the skirts: deep round the doors, cut up over the bogies
    bottom: toBody(DB628_MAP, [[WALL, 0.57], [20.35, 0.57], [19.9, SILL], [3.42, SILL], [2.97, 0.57], [1.85, 0.57], [0.35, 0.93]]),
    bands: L.bands,
  };
}

/** The body for distant views: the face and the body as two plain volumes. */
function lodVolumes(L: Livery): { nose: Volume; body: Volume } {
  const edge: Pt[] = [[TIP, DB628_CREASE], [TIP + 0.6, 3.55], [TIP + 0.72, 3.64]];
  return {
    nose: {
      name: "nose", section: DB628_SECTION,
      plan: toBody(DB628_MAP, [[TIP + 0.72, 1.425], [TIP + 0.2, 1.36], [TIP, 1.2]]),
      top: toBody(DB628_MAP, crossing(edge, L.far.front.map((b) => b[0]))),
      bottom: toBody(DB628_MAP, [[TIP, 1.25], [TIP + 0.15, 0.93], [TIP + 0.72, 0.8]]),
      bands: L.far.side,
    },
    body: {
      ...bodyVolume(L),
      bands: L.far.side,
      plan: [[B(WALL), 1.425], [B(TIP + 0.72), 1.425]],
      top: toBody(DB628_MAP, [[WALL, 3.95], [2.6, 3.95], [TIP + 0.72, 3.64]]),
    },
  };
}

/** One car of the DB 628 set in one of its liveries: the 628.2 motor car or an n-Wagen coach; or the full train. */
export function db628(params?: ParamValues): MeshBuilder {
  const p = resolveParams(DB628_PARAMS, params);
  const unit = p.unit as Db628Unit;
  const livery = p.livery as Db628Livery;
  if (unit === "train") return train(livery);
  if (unit !== "motorCar") return nWagen({ variant: unit, livery: DB628_COACH_LIVERY[livery] });
  const L = LIVERIES[livery];
  const c = new Coach({ ...PALETTE, ...L.palette }, DB628_LENGTH / 2);
  railcar(c, L, db628Cars(livery)[0], true);
  return c.m;
}

/** A car of the unit into the coach's builder, cab at +X, centred on x = 0 of the coach's frame; `gangway` draws the inner end's gangway bellows. */
function railcar(c: Coach, L: Livery, car: Db628Car, gangway: boolean): void {
  const m = c.m;
  const S = (x: number) => c.X(B(x));
  const body = bodyVolume(L);
  // the plug doors open through doorways, so an open one shows the interior (doors.ts)
  body.openings = [1, -1].flatMap((s) => doorsOn(s).map((d) => c.doorOpening(s, d.door, 0.03)));
  m.scope("body", () => {
    c.volume(body);
    // a backing 12 mm inside the shell under the seam between the dome and the roof
    m.scope("seam backing", () => {
      const ring = DB628_SECTION.filter(([, y]) => y >= GUTTER).map(([z, y]): Pt => [z * 0.991, y - 0.012]);
      const [x0, x1] = [S(DOME_END + 0.08), S(DOME_END - 0.08)];
      for (let i = 0; i + 1 < ring.length; i++) {
        const [[za, ya], [zb, yb]] = [ring[i]!, ring[i + 1]!];
        m.facets(L.bands[L.bands.length - 2]![2], [[x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, ya, za], [x1, yb, zb], [x0, yb, zb]], [0, 1, (za + zb) / 2]);
      }
      for (const s of [1, -1]) block(m, L.bands[L.bands.length - 2]![2], S(DOME_END - 0.1), S(SIDE_START + 0.05), 3.31, 3.37, ...side(s, 1.355, 1.38));
    });
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideWork(c, body, L, car, s));
  });
  const n = L.frontNumber;
  m.scope("cab", () => drawDb628Face(m, S(TIP), c.X(DB628_LENGTH), { ...L.face, number: { text: car.number.slice(0, n.digits), h: n.h, mat: n.mat } }));
  m.scope("rear end", () => innerEnd(c, body, gangway));
  m.scope("roof equipment", () => roofWork(c, car));
  m.scope("running gear", () => {
    DB628_BOGIES.forEach((x, i) =>
      m.scope(`bogie ${i + 1}`, () => unitBogie(c, S(x), { wb: DB628_WHEELBASE, r: 0.385, motor: car.powered && i === 1, top: SILL, air: true })),
    );
    m.scope("underframe", () => {
      if (car.powered) {
        // the engine and its gearbox under the floor, the coolers beside them, the tank slung on the right side
        m.scope("engine", () => block(m, "engine", S(12.6), S(8.6), 0.34, SILL, -0.95, 0.95));
        m.scope("cooler", () => block(m, "skirtDark", S(13.6), S(11.4), 0.42, SILL, -1.36, -1.0));
        m.scope("tank", () => block(m, "tank", S(17.3), S(14.6), 0.44, SILL, 1.0, 1.36));
      } else {
        m.scope("air tanks", () => { for (const z of [-0.7, 0.7]) m.sweep("engine", "x", ngon(10, 0.2, 0, z, 0.68), S(12.4), ngon(10, 0.2, 0, z, 0.68), S(10.4)); });
        m.scope("heating", () => block(m, "engine", S(9.2), S(8.0), 0.42, SILL, -1.3, -0.5));
      }
      m.scope("batteries", () => block(m, "skirtDark", S(7.2), S(5.9), 0.42, SILL, -1.3, 1.3));
    });
  });
}

/** The roof's height over z on the section. */
const roofAt = (z: number): number => {
  const r = DB628_SECTION.filter(([a]) => a >= 0).sort((p, q) => p[0] - q[0]);
  for (let i = 1; i < r.length; i++) if (z <= r[i]![0]) return r[i - 1]![1] + ((z - r[i - 1]![0]) / (r[i]![0] - r[i - 1]![0])) * (r[i]![1] - r[i - 1]![1]);
  return GUTTER;
};

/** The roof: corrugated from the cab's smooth dome to the inner end, flat round ventilators along its middle, the motor car's exhaust on the right. */
function roofWork(c: Coach, car: Db628Car): void {
  const m = c.m;
  const S = (x: number) => c.X(B(x));
  m.scope("corrugation", () => {
    for (let i = -7; i <= 7; i++) {
      const z = i * 0.135, y = roofAt(Math.abs(z));
      const rib: Pt[] = [[z - 0.03, y - 0.03], [z + 0.03, y - 0.03], [z + 0.015, y + 0.022], [z - 0.015, y + 0.022]];
            m.sweep("roof", "x", rib, S(WALL - 0.03), rib, S(DOME_END + 0.03));
    }
  });
  m.scope("ventilators", () => {
    for (const x of [2.3, 5.2, 6.8, 9.8, 12.4, 15.1, 18.1, 21.1]) {
      m.prism("skirtDark", ngon(10, 0.15, 0, S(x), 0), 3.88, 3.975, false);
      m.slab("vent", ngon(12, 0.23, 0, S(x), 0).map(([a, b]): Vec3 => [a, 4.015, b]), [0, -0.04, 0]);
    }
  });
  if (!car.powered) return;
  m.scope("exhaust", () => {
    // the raised hood over the mouth, its two cheeks running down toward the cab
    const hood: Pt[] = [[B(7.2), 3.76], [B(6.3), 3.76], [B(6.3), 4.08], [B(6.75), 4.08]];
    c.sideSweep("cabBlack", hood, 0.52, 1.0);
    for (const z of [0.52, 0.96]) c.sideSweep("cabBlack", [[B(6.3), 3.76], [B(5.3), 3.8], [B(5.3), 3.93], [B(6.3), 4.06]], z, z + 0.04);
    m.emit("smoke", [S(6.45), 4.1, 0.76], 0.08);
  });
}

// --- the full train -------------------------------------------------------------------------

/** One car of a train: its span lo..hi over its coupling planes (model x) and whether it is turned (cab at -X). */
export interface Db628Slot {
  car: "motorCar";
  lo: number;
  hi: number;
  turned: boolean;
}

/**
 * The cars of the full train, front first: one 628 unit of two cars, the second
 * turned so the pair meets at the inner ends' short coupling and gangway and shows
 * a cab at each end (both cars have one body; `db628Cars` tells them apart). Centred
 * on x = 0.
 */
export function db628Train(): Db628Slot[] {
  let hi = (DB628_TRAIN_CARS * DB628_LENGTH) / 2;
  return Array.from({ length: DB628_TRAIN_CARS }, (_, k) => {
    const slot: Db628Slot = { car: "motorCar", lo: hi - DB628_LENGTH, hi, turned: k === 1 };
    hi = slot.lo;
    return slot;
  });
}

/** The coupling height (the short coupler's and the buffers' 1.03 m) where the cars hinge. */
const COUPLER_Y = 1.03;
/** The inner end's wall stands 0.35 m behind the short coupling's middle (source x 22.1). */
const INNER_WALL = DB628_MAP.x0 - WALL;
/** The bellows between the two inner ends (inside their gangway frames). */
const GANGWAY_BELLOWS: Array<[number, number]> = [[-1.1, 0.95], [1.1, 0.95], [1.1, 3.35], [0.85, 3.6], [-0.85, 3.6], [-1.1, 3.35]];
const MAX_BEND_DEG = 10;

function trainJoints(slots: readonly Db628Slot[]): CoupledJoint[] {
  return slots.slice(0, -1).map((s) => ({ front: s.lo + INNER_WALL, rear: s.lo - INNER_WALL, profile: GANGWAY_BELLOWS }));
}

/**
 * The train as one articulated vehicle: each car a section hinged at the
 * coupling plane ahead of it on its own two bogies, a bellows over the gangway
 * where the inner ends meet (their gangway frames left out).
 */
function train(livery: Db628Livery): MeshBuilder {
  const L = LIVERIES[livery];
  const slots = db628Train();
  const m = new Coach({ ...PALETTE, ...L.palette, bellows: BELLOWS_MAT }, 0).m;
  const draws = slots.map((s, k) => () =>
    m.scope(`car ${k + 1}`, () => {
      const cx = (s.lo + s.hi) / 2;
      const c = new Coach({}, DB628_LENGTH / 2, m);
      // the inner ends meet under the bellows: their gangway frames left out
      const draw = () => m.moved(([x, y, z]) => [x + cx, y, z], () => railcar(c, L, db628Cars(livery)[k]!, false));
      if (s.turned) m.turned(cx, draw);
      else draw();
    }),
  );
  coupledTrain(m, draws, slots.slice(0, -1).map((s) => s.lo), COUPLER_Y, trainJoints(slots), MAX_BEND_DEG);
  return m;
}

const BELLOWS_MAT: MaterialSpec = { color: "#2a2a2c", roughness: 0.95 };

/**
 * A car of the 628 set for distant views (lodUnits.ts): the motor car's raked
 * nose with its windscreen and nose paint, the body's section and bands, the
 * side window band, the skirts at the ends, the bogies, the underframe
 * equipment and the roof boxes; an n-Wagen coach through the classic coach
 * adapter (lodClassic.ts), recorded from its own builder.
 */
export function db628Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(DB628_PARAMS, params);
  const unit = p.unit as Db628Unit;
  const livery = p.livery as Db628Livery;
  if (unit === "train") return trainLod(livery);
  if (unit !== "motorCar") return coachLod(() => nWagen({ variant: unit, livery: DB628_COACH_LIVERY[livery] }));
  const L = LIVERIES[livery];
  const { body, parts } = motorCarLod(L);
  return fitUnit({ palette: { ...PALETTE, ...L.palette }, bodies: [body], parts }, 100);
}

/** The motor car's distant body and parts, cab at +X, centred on x = 0. */
function motorCarLod(L: Livery): { body: UnitBody; parts: LodPart[] } {
  const centre = DB628_LENGTH / 2;
  const X = (x: number) => B(x) - centre;
  const { nose, body } = lodVolumes(L);
  const place = (v: Volume) => ({ v, X: (b: number) => b - centre });
  const glass = [...WINDOWS.map(([a, b]) => bx(a, b, ...WIN)), ...DOORS.map((d) => ({ ...d.glass[0]!, y0: WIN[0], y1: WIN[1] }))].map((b) => ({ ...b, x0: b.x0 - centre, x1: b.x1 - centre }));
  const shell = coachBody([place(body), place(nose)], {
    y0: SILL, main: 0, windows: sideGlass(glass, 1.8), frontPaint: L.far.front, frontWindows: [{ u: DB628_SCREEN.lat, y: DB628_SCREEN.y, mat: LOD_GLASS }],
  });
  return {
    body: shell,
    parts: [
      ...bogieParts(DB628_BOGIES.map((x) => [X(x), DB628_WHEELBASE / 2 + 0.385 + 0.2] as const), SILL),
      ...skirtParts((body.bottom ?? []).map(([b, y]): Pt => [b - centre, y]), SILL, 1.4, L.far.side[0]![2]),
      underPart(X(13.6), X(5.9), 0.4, SILL, 1.2),
    ],
  };
}

/** The distant model's budget: 100 triangles a car, the full train's 200. */
export const DB628_LOD = 200;

/**
 * The train for distant views: each car the motor car's distant model moved to
 * its place (turned where the train turns it) as its own section, the inner ends
 * that meet under the bellows left open, the joint as in the full model; 100
 * triangles a car.
 */
function trainLod(livery: Db628Livery): MeshBuilder {
  const L = LIVERIES[livery];
  const slots = db628Train();
  const one = motorCarLod(L);
  const bodies: UnitBody[] = [];
  const parts: LodPart[] = [];
  slots.forEach((s, k) => {
    const cx = (s.lo + s.hi) / 2;
    let b = shiftBody(one.body, cx);
    if (s.turned) b = turnBody(b, cx);
    // the inner end (the rear of the first car, the front of the turned second) is under the bellows
    bodies.push({ ...b, section: k, ...(k === 0 ? { rear: { ...b.rear, hidden: true } } : { front: { ...b.front, hidden: true } }) });
    const place = (draw: (m: MeshBuilder) => void) => (m: MeshBuilder) => {
      const at = () => m.moved(([x, y, z]) => [x + cx, y, z], () => draw(m));
      return s.turned ? m.turned(cx, at) : at();
    };
    one.parts.forEach((part) => parts.push({ ...part, section: k, draw: place(part.draw) }));
  });
  const joints = trainJoints(slots);
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, COUPLER_Y, 0])),
    joints: joints.map((j, i) => ({ sections: [i, i + 1] as [number, number], front: j.front, rear: j.rear, profile: j.profile })),
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({ palette: { ...PALETTE, ...L.palette }, bodies, parts, sections }, DB628_LOD);
}

/** A convex polygon (source x, y) on the flat side s at half width `hw`, its corners rounded by r. */
function sidePoly(c: Coach, mat: string, s: number, pts: readonly Pt[], r: number, proud: number, depth: number): void {
  const out: Vec3[] = [];
  pts.forEach((p, i) => {
    const [a, b] = [pts[(i + pts.length - 1) % pts.length]!, pts[(i + 1) % pts.length]!];
    const toward = (q: Pt): Pt => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) / l) * r, p[1] + ((q[1] - p[1]) / l) * r]; };
    const [e, f] = r > 0 ? [toward(a), toward(b)] : [p, p];
    // a quadratic arc between the two tangent points
    for (const t of r > 0 ? [0, 0.33, 0.67, 1] : [0]) {
      const k = [(1 - t) ** 2, 2 * t * (1 - t), t * t] as const;
      out.push([c.X(B(k[0] * e[0] + k[1] * p[0] + k[2] * f[0])), k[0] * e[1] + k[1] * p[1] + k[2] * f[1], s * (1.425 + proud)]);
    }
  });
  c.m.slab(mat, out, [0, 0, -s * depth]);
}

/** Windows, doors, paint lines and markings on side s of a car. */
function sideWork(c: Coach, v: Volume, L: Livery, car: Db628Car, s: number): void {
  const m = c.m;
  const S = (x: number) => c.X(B(x));
  // the driver's window, its front edge raked with the face
  m.scope("cab window", () => {
    m.scope("frame", () => sidePoly(c, "frame", s, [[0.97, 2.01], [1.77, 2.01], [1.77, 3.07], [1.19, 3.07]], 0.12, 0.012, 0.04));
    m.scope("glass", () => sidePoly(c, "glass", s, [[1.05, 2.075], [1.705, 2.075], [1.705, 3.005], [1.245, 3.005]], 0.08, 0.022, 0.008));
  });
  m.scope("windows", () => WINDOWS.forEach(([a, b], i) => m.scope(`window ${i + 1}`, () => {
    c.window(v, s, bx(a, b, ...WIN), { fw: 0.055, round: 0.11 });
    // every other window opens: a tilting top light in a bright frame
    if (i === 0 || i % 2 === (s > 0 ? 0 : 1)) topLight(c, v, s, a, b);
  })));
  if (s > 0) m.scope("lavatory window", () => c.window(v, s, bx(...WC_WINDOW, ...WIN), { fw: 0.055, round: 0.1, glass: "frosted" }));
  m.scope("doors", () =>
    doorsOn(s).forEach((d, i) =>
      m.scope(`door ${i + 1}`, () => {
        // one plug leaf with an upper and a lower light, sliding toward the car's middle (doors.ts)
        const paint = L.door;
        c.door(v, s, d.door, "bands", {
          seam: 0.03,
          opens: { kind: "plug", leaves: 1, toward: i === 0 ? "low" : "high" },
          ...(paint === "bands" ? {} : { leafPaint: (bb: Box) => { for (const [y0, y1, mat] of paint) c.sidePanel(v, mat, s, { ...bb, y0: Math.max(y0, bb.y0), y1: Math.min(y1, bb.y1) }, 0.01, 0.003); } }),
          leafWork: (clip) =>
            d.glass.forEach((g, j) => {
              const w = clip(g);
              if (w) c.m.scope(`window ${j + 1}`, () => c.window(v, s, w, { fw: 0.05, round: 0.1 }));
            }),
        });
      }),
    ),
  );
  m.scope("door posts", () => {
    // the black post between the cab and the door, and the gutter over both, turned down at the cab window
    c.sidePanel(v, "cabBlack", s, bx(1.815, 1.89, 0.6, GUTTER - 0.01), 0.012);
    const gutter = (x0: number, x1: number, y0: number, y1: number) => block(m, "cabBlack", S(x1), S(x0), y0, y1, ...side(s, 1.37, 1.45));
    gutter(0.97, 3.62, GUTTER - 0.012, GUTTER + 0.035);
    gutter(0.92, 0.97, GUTTER - 0.11, GUTTER + 0.02);
    if (s < 0) gutter(19.95, 21.55, GUTTER - 0.012, GUTTER + 0.035);
  });
  m.scope("cab paint", () => {
    // the side's paint ahead of the doors: no white line there in red, the pastel stripe's wedge in mint
    if (L.door !== "bands") for (const [a, b] of [[SIDE_START - 0.01, 1.83], [2.93, 3.615]] as const) sidePoly(c, "red", s, [[a, 3.09], [b, 3.09], [b, GUTTER], [a, GUTTER]], 0, 0.004, 0.003);
    else {
      const at = (x: number) => PASTEL.front + ((x - TIP - PASTEL.d0) / (PASTEL.d1 - PASTEL.d0)) * (PASTEL.top - PASTEL.front);
      const [a, b] = [SIDE_START - 0.01, 1.83];
      sidePoly(c, "mint", s, [[a, at(a)], [b, at(b)], [b, PASTEL.top + 0.01], [a, PASTEL.top + 0.01]], 0, 0.004, 0.003);
    }
  });
  m.scope("class numerals", () => {
    const at: Array<[string, number]> = [["2", 5.12], ...(car.firstClass ? [["1", 6.33] as [string, number]] : []), ["2", s > 0 ? 20.4 : 18.26]];
    for (const [t, x] of at) c.numeral(v, s, t, B(x), 2.5, 0.42, 0.006, "numeral");
  });
  if (car.firstClass) m.scope("first class line", () => (L.door === "bands"
    ? shoulderLine(c, s, 6.2, 9.8, ...L.firstClass)
    : c.sidePanel(v, "yellow", s, bx(6.2, 9.8, ...L.firstClass), 0.004, 0.003)));
  // the filler's tall hatch between the vestibule and the saloon, on the left side
  if (s < 0) m.scope("fuel filler", () => c.roundPanel(v, L.door === "bands" ? "sign" : "red", s, bx(6.05, 6.4, 1.3, 2.02), 0.07, 0.01, 0.02));
  const logo = (x: number, y: number, h: number) => m.scope("logo", () => {
    const b = bx(x - h * 0.72, x + h * 0.72, y, y + h);
    const inset = (k: number): Box => ({ x0: b.x0 + k, x1: b.x1 - k, y0: b.y0 + k, y1: b.y1 - k });
    const [ground, ink] = L.face.sign;
    c.sidePanel(v, ground, s, b, 0.005, 0.004);
    c.sidePanel(v, ink, s, inset(h * 0.09), 0.008, 0.002);
    c.sidePanel(v, ground, s, inset(h * 0.17), 0.011, 0.002);
    c.inscription(v, s, B(x), [{ text: "DB", y: y + h * 0.27, h: h * 0.46 }], 0.014, ink);
  });
  if (L.door === "bands") logo(8.05, 1.38, 0.18);
  else {
    // "REGIO" and the DB sign under the second saloon window, reading outward on both sides
    m.scope("brand", () => c.inscription(v, s, B(s > 0 ? 9.12 : 8.48), [{ text: "REGIO", y: 1.6, h: 0.22 }], 0.006, "numeral"));
    logo(s > 0 ? 8.38 : 9.22, 1.59, 0.24);
  }
  m.scope("running number", () => {
    const x = L.door === "bands" ? (s > 0 ? 7.2 : 8.9) : 4.7;
    c.inscription(v, s, B(x), [{ text: car.number, y: L.lettering.y, h: 0.12 }], 0.006, L.lettering.mat);
  });
}

/** A window's tilting top light: a bright bar a third down, and the thin frame above it. */
function topLight(c: Coach, v: Volume, s: number, a: number, b: number): void {
  const bar = (x0: number, x1: number, y0: number, y1: number) => c.sidePanel(v, "sash", s, bx(x0, x1, y0, y1), 0.03, 0.007);
  c.m.scope("top light", () => {
    bar(a + 0.07, b - 0.07, 2.68, 2.725);
    bar(a + 0.12, b - 0.12, 2.985, 3.01);
    for (const x of [a + 0.07, b - 0.095]) bar(x, x + 0.025, 2.725, 2.96);
  });
}

/** The mint livery's first-class line: a strip on the shoulder's lowest facet, over the gutter. */
function shoulderLine(c: Coach, s: number, x0: number, x1: number, y0: number, y1: number): void {
  const z = (y: number) => s * (1.425 - ((y - GUTTER) / 0.18) * 0.035 + 0.006);
  const [a, b] = [c.X(B(x1)), c.X(B(x0))];
  c.m.slab("yellow", [[a, y0, z(y0)], [b, y0, z(y0)], [b, y1, z(y1)], [a, y1, z(y1)]], [0, 0, -s * 0.004]);
}

/** Rear-end heights and half widths of the gangway: the native 843_x_a frame, columns 7..23 of 30, rows 21..50 of 60 over 5 m. */
const GANGWAY = { hw: 0.8, y0: 5 / 6, y1: 3.25 };

/** The short-coupled inner end: the gangway's folding bellows (unless `gangway` is false: under a train's bellows) and its door, the short coupler. */
function innerEnd(c: Coach, v: Volume, gangway: boolean): void {
  const m = c.m;
  const wall = B(WALL);
  const X = (b: number) => c.X(b);
  if (gangway) m.scope("gangway", () => {
    // three folds, each standing a little out of the web between them
    const g = GANGWAY, w = 0.16;
    const hoop = (a: number, b: number, k: number) => {
      const [hw, y0, y1] = [g.hw - k, g.y0 + k, g.y1 - k];
      for (const z of [-1, 1]) block(m, "gangway", X(a), X(b), y0, y1, ...side(z, g.hw - w, hw));
      block(m, "gangway", X(a), X(b), y1 - (w - k), y1, -(g.hw - w), g.hw - w);
      block(m, "gangway", X(a), X(b), y0, y0 + (w - k), -(g.hw - w), g.hw - w);
    };
    for (const i of [0, 1, 2]) {
      const a = 0.05 + i * 0.11;
      hoop(a, a + 0.06, 0);
      hoop(a + 0.06, Math.min(a + 0.11, wall + 0.02), 0.05);
    }
  });
  m.scope("end door", () => {
    c.door(v, -1, { x0: -0.6, x1: 0.6, y0: 5 - 41 / 12, y1: 5 - 23 / 12 }, "sign", { end: true, seam: 0.03 });
    c.window(v, -1, { x0: -0.36, x1: 0.36, y0: 2.05, y1: 2.95 }, { end: true, fw: 0.05 });
  });
  m.scope("tail lamps", () => {
    // not on the real inner end, which never runs alone: for a single car in the game
    for (const z of [-1.2, 1.2]) {
      const lens = ngon(8, 0.05, 0, z, 1.25);
      m.sweep("lampRed", "x", lens, X(wall) - 0.002, lens, X(wall) - 0.03);
    }
  });
  m.scope("coupler", () => centreCoupler(m, -1, X(wall + 0.5), X(0), 0.95));
}

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const DB_628_GAME: GameProperties = {
  weight: 56,
  power: 423,
  maxspeed: 100,
  accel: null,
  variants: [
    { params: { livery: "red", unit: "abn" }, weight: 46, power: 0, maxspeed: 160 },
    { params: { unit: "abn" }, weight: 46, power: 0, maxspeed: 160 },
    { params: { livery: "red", unit: "bdnrf" }, weight: 46, power: 0, maxspeed: 160 },
    { params: { unit: "bdnrf" }, weight: 46, power: 0, maxspeed: 160 },
    { params: { livery: "red", unit: "bn" }, weight: 46, power: 0, maxspeed: 160 },
    { params: { unit: "bn" }, weight: 46, power: 0, maxspeed: 160 },
    // the full train in both liveries: both cars a motor car's 56 t and 423 kW
    ...(["mint", "red"] as const).map((livery) => ({
      params: { ...(livery === "mint" ? {} : { livery }), unit: "train" } as ParamValues,
      weight: 56 * DB628_TRAIN_CARS,
      power: 423 * DB628_TRAIN_CARS,
    })),
  ],
};

export const DB628_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-db-628", game: DB_628_GAME, title: "DB 628", build: db628, buildLod: db628Lod, lodTriangles: DB628_LOD, params: DB628_PARAMS, catalog: DMU_CATALOG, references: ["db-628", "db-n-wagen"] },
];
