// The DR VT 18.16 "Delfin" (in Czech "Delfin", the SVT Gorlitz), the
// Deutsche Reichsbahn's diesel-hydraulic express unit of 1963-68: one design
// `veh-dr-vt1816` whose `unit` picks the car - the power car with its long
// rounded nose, the raised cockpit and the engine room's portholes (the
// default), one of the three intermediate cars (the VMc dining car, the VMd
// first and second class compartment car, the VMe second class car) - or the
// whole train, articulated: `cars` (2 .. 8) cars, a power car at each end and
// the intermediate cars between them, each car a section on its own bogies. A
// four-car train is power car, VMd, VMc, power car turned (98.06 m over the
// couplers).
//
// Modelled from the DEWAG sectional drawing of 175 015 / 016 (public domain,
// assets/dr-vt1816/drawing-vt175-section.png) and photographs: body lengths
// 24.81 m (power car) and 22.82 m (trailer), 0.70 m between the bodies, roof
// 4.05 m and cab 4.20 m, coupler at 1.03 m, the power car's motor bogie
// (4.0 m wheelbase) 5.15 m behind the nose and its other bogie 16.5 m further,
// the trailers' bogies 3.16 m from the ends and 16.5 m apart (2.5 m wheelbase,
// 900 mm wheels). The bodies are lofted here through vertical slices: upright sides,
// a flat sloped shoulder that carries the louvres, a curved crown, and under the floor
// either a skirt plate (over the bogies) or a rounded belly (between them). The nose,
// the lamps and the cab are drVt1816Nose.ts. See docs/models/dr-vt1816.md.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { Coach } from "./csdCoachParts.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { drawVt1816Cab, drawVt1816Nose, NOSE_JOIN, RIM_Y, type NoseBody } from "./drVt1816Nose.ts";
import { centreCoupler, DMU_CATALOG, enumParam } from "./emuParts.ts";
import { coil } from "./cd163.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { LOD_GLASS, lodPolygon, type LodBand, type LodPart, type LodSections } from "./lodKit.ts";
import { bogieParts, fitUnit, sideGlass, turnBody, type UnitBody } from "./lodUnits.ts";
import { articulate } from "./tramKit.ts";
import { openable, plugMove } from "./doors.ts";
import { CABIN_INSET, drawCabin } from "./interior.ts";
import { add, capSlice, cross, lerp, loftHalves, mul, sub, unit, type Pt } from "./sliceLoft.ts";

/** What the design builds: one car, or the whole train. */
export type Vt1816Unit = "powerCar" | "dining" | "firstClass" | "trailer" | "train";
/** One car of the train: the power car, or an intermediate car (VMc, VMd, VMe). */
export type Vt1816Car = Exclude<Vt1816Unit, "train">;
/** The two bodies: the power car's, and the intermediate cars' (all 22.82 m). */
export type Vt1816Body = "powerCar" | "trailer";

/** The train's car counts: two power cars and up to six intermediate cars. */
export const VT1816_MIN_CARS = 2;
export const VT1816_MAX_CARS = 8;

export const VT1816_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", {
    powerCar: "Power car",
    dining: "Dining car VMc",
    firstClass: "1st class VMd",
    trailer: "2nd class VMe",
    train: "Full train",
  }),
  {
    ...enumParam("cars", "Cars", Object.fromEntries(Array.from({ length: VT1816_MAX_CARS - VT1816_MIN_CARS + 1 }, (_, i) => [String(i + VT1816_MIN_CARS), `${i + VT1816_MIN_CARS} cars`]))),
    default: "4",
    when: { name: "unit", values: ["train"] },
  },
];

/** Body lengths (m), nose tip or end wall to end wall, from the drawing. */
export const VT1816_POWER_BODY = 24.81;
export const VT1816_TRAILER_BODY = 22.82;
/** Half the 0.70 m between two bodies: each car's coupling plane; the nose coupler reaches as far. */
export const VT1816_GAP = 0.35;
/** Lengths over the couplers: 2 x 25.51 + 2 x 23.52 = 98.06 m, the published four-car length. */
export const VT1816_LENGTH: Record<Vt1816Body, number> = {
  powerCar: VT1816_POWER_BODY + 2 * VT1816_GAP,
  trailer: VT1816_TRAILER_BODY + 2 * VT1816_GAP,
};
/** Axles, metres back from the nose tip (power car) or the +X end wall (trailer). */
export const VT1816_AXLES: Record<Vt1816Body, number[]> = {
  // the motor bogie: pivot 5.15 m, axles 1.94 m ahead and 2.06 m behind it
  powerCar: [3.21, 7.21, 20.4, 22.9],
  trailer: [1.91, 4.41, 18.41, 20.91],
};
/** Where the cab's fairing has run out into the roof. */
const HOOD_END = 11.1;
/** The running number on the power car's nose and sides (the museum unit of the photos). */
export const VT1816_NUMBER = "VT 18.16.07";

/** Half the body width (2.94 m). */
const W = 1.47;
const WHEEL_R = 0.45;
const COUPLER_Y = 1.03;
/** The window band of every car: sills and heads. */
const WIN: [number, number] = [2.06, 2.87];
/** The doors' tall windows. */
const DOOR_GLASS: [number, number] = [2.02, 2.95];
/** Sill and head of a passenger entrance. */
const DOOR_Y: [number, number] = [1.03, 3.12];

const c = (color: string, roughness = 0.5, metallic?: number): MaterialSpec => ({ color, roughness, ...(metallic !== undefined ? { metallic } : {}) });
const PALETTE: Record<string, MaterialSpec> = {
  cream: c("#ebe3c3", 0.45),
  red: c("#961d2c", 0.45),
  black: c("#1d1d1f", 0.6),
  white: c("#f2f2ee", 0.45),
  blue: c("#28479a", 0.45),
  skirt: c("#bfc2c1", 0.55),
  roof: c("#d3d1c6", 0.7),
  glass: { ...c("#26303a", 0.12, 0.2), glass: true },
  rubber: c("#1c1c1e", 0.9),
  trim: c("#ded6b6", 0.5),
  mesh: c("#54111b", 0.8),
  bellows: c("#2a2b2d", 0.9),
  chrome: c("#c9ccd0", 0.25, 0.6),
  louvre: c("#e3dab6", 0.55),
  slat: c("#827a5f", 0.7),
  lettering: c("#ece5ca", 0.5),
  silver: c("#d8dadc", 0.3, 0.5),
  lampWhite: { ...c("#f3f5f6", 0.2), lamp: { role: "head" } },
  lampRed: { ...c("#650f19", 0.22), lamp: { role: "tail" } },
  vent: c("#a9a79e", 0.7),
  engine: c("#2e3033", 0.8),
  motor: c("#2e3033", 0.8),
  coupler: c("#2a2b2d", 0.6, 0.3),
  equipment: c("#3b3d40", 0.8),
  wall: c("#34373a", 0.8),
  bogie: c("#2f3134", 0.75),
  spring: c("#4a4d50", 0.6),
  steel: c("#8b8f94", 0.4, 0.6),
  wheel: c("#55585c", 0.5, 0.4),
};


// --- the body: vertical slices along the car ---------------------------------------------------

/** The fixed stripes at the floor: the black band, a white line either side of the blue one, the red. */
const STRIPES: Array<[number, string]> = [[RIM_Y, "black"], [1.18, "white"], [1.202, "blue"], [1.272, "white"], [1.294, "red"]];
/** A row of vertices inside the red, where the nose's face starts to lean back. */
const RED_MID = 1.62;
/**
 * The roof's rows from the cant rail to the crown, as angles of a quarter ellipse: the first
 * three lie on one chord, the flat sloped shoulder; the last on its arc.
 */
const SHOULDER = (36 * Math.PI) / 180;
const ROOF_T = [48, 60, 70, 80, 90].map((a) => (a * Math.PI) / 180);
/** Edges of a half slice below the stripes. */
const LOW_EDGES = 6;

/** Under the floor: the half section over a bogie (a flat floor behind an upright skirt plate) and between the bogies (a rounded belly), [z, y]. */
const PLATE: Pt[] = [[0, 0.71], [0.7, 0.71], [1.3, 0.71], [1.45, 0.712], [1.47, 0.735], [1.47, 0.87]];
const BELLY: Pt[] = [[0, 0.34], [0.7, 0.365], [1.06, 0.46], [1.28, 0.61], [1.41, 0.78], [1.458, 0.9]];

/** A car's body as functions of d, metres back from its +X end. */
interface Profile {
  length: number;
  /** Half width. */
  w: (d: number) => number;
  /** The belly's share at d: 0 the plate over a bogie, 1 the full belly. */
  belly: (d: number) => number;
  /** Bottom of the body. */
  B: (d: number) => number;
  /** The crease at the top of the upright sides, where the shoulder starts. */
  S: (d: number) => number;
  /** The crown. */
  C: (d: number) => number;
  /** Top of the red: the cream above it. */
  H: (d: number) => number;
  /** The crown's paint between two stations, by their middle; the shoulder is cream. */
  top: (d: number) => string;
  stations: number[];
}

/** One half slice (z >= 0) from the bottom's centre to the crown: points and the paint of each edge. */
function halfSlice(p: Profile, d: number): { pts: Pt[]; mats: string[] } {
  const w = p.w(d), S = p.S(d), C = p.C(d), H = p.H(d), b = p.belly(d);
  const pts: Pt[] = [...PLATE.map(([z, y], i): Pt => [z + (BELLY[i]![0] - z) * b, y + (BELLY[i]![1] - y) * b]), ...STRIPES.map(([y]): Pt => [w, y]), [w, RED_MID], [w, H], [w, S]];
  const mats = ["equipment", ...Array.from({ length: LOW_EDGES - 1 }, () => "skirt"), ...STRIPES.map(([, m]) => m), "red", "cream"];
  const [zs, ys] = shoulderTop(p, d);
  for (const k of [1 / 3, 2 / 3, 1]) {
    pts.push([w + (zs - w) * k, S + (ys - S) * k]);
    mats.push("cream");
  }
  for (const t of ROOF_T) {
    pts.push(t === ROOF_T[ROOF_T.length - 1] ? [0, C] : [w * Math.cos(t), S + (C - S) * Math.sin(t)]);
    mats.push("crown");
  }
  return { pts, mats };
}

/** The upper edge of the shoulder at d: [z, y]. */
function shoulderTop(p: Profile, d: number): Pt {
  return [p.w(d) * Math.cos(SHOULDER), p.S(d) + (p.C(d) - p.S(d)) * Math.sin(SHOULDER)];
}

/** The bands of a slice from bottom to crown, for its end caps. */
function sliceBands(p: Profile, d: number): Array<[number, number, string]> {
  const ys = [p.B(d), ...STRIPES.map(([y]) => y), p.H(d), p.S(d), p.C(d)];
  const mats = ["skirt", ...STRIPES.map(([, m]) => m), "cream", p.top(d)];
  return mats.map((m, i): [number, number, string] => [ys[i]!, ys[i + 1]!, m]);
}


/** A passenger door's leaf box on side s (d along the car, y up): the doorway into the car's cabin. */
interface Leaf {
  s: number;
  d0: number;
  d1: number;
  y0: number;
  y1: number;
}

/** The glass of side windows over spans `d` (on the sides they stand on), as `sideWindow` lays it: its windows seen from inside. */
const glassOf = (list: ReadonlyArray<{ d: readonly [number, number]; sides?: number[] }>): Leaf[] =>
  [1, -1].flatMap((s) => list.filter((w) => !w.sides || w.sides.includes(s)).map(({ d: [a, b] }) => ({ s, d0: a + 0.05, d1: b - 0.05, y0: WIN[0] + 0.05, y1: WIN[1] - 0.05 })));

/** How far a door's leaf stands inside its outline. */
const LEAF_INSET = 0.025;

/** The leaf box of a door over d0..d1 and y0..y1 (its outline) on side s. */
const leafOf = (s: number, d0: number, d1: number, y0: number, y1: number): Leaf => ({ s, d0: d0 + LEAF_INSET, d1: d1 - LEAF_INSET, y0: y0 + LEAF_INSET, y1: y1 - LEAF_INSET });

/** Draws a car's body: the lofted slices, open over its doors' `leaves` (2 mm beyond, under the frame), and both end caps. */
function drawBody(m: MeshBuilder, p: Profile, X: (d: number) => number, leaves: readonly Leaf[] = []): void {
  const cut = leaves.map((o) => ({ ...o, d0: o.d0 - 0.002, d1: o.d1 + 0.002, y0: o.y0 - 0.002, y1: o.y1 + 0.002 }));
  const ds = cut.length ? [...new Set([...p.stations, ...cut.flatMap((o) => [o.d0, o.d1])])].sort((a, b) => a - b) : p.stations;
  const halves = ds.map((d) => halfSlice(p, d));
  m.scope("shell", () =>
    loftHalves(m, ds.map(X), halves.map((h) => h.pts), (seg, edge) => {
      const mat = halves[seg]!.mats[edge]!;
      return mat === "crown" ? p.top((ds[seg]! + ds[seg + 1]!) / 2) : mat;
    }, (seg) => {
      const d = (ds[seg]! + ds[seg + 1]!) / 2;
      return (p.B(d) + p.C(d)) / 2;
    }, (s, seg) => {
      const o = cut.find((c) => c.s === s && c.d0 <= ds[seg]! + 1e-9 && ds[seg + 1]! <= c.d1 + 1e-9);
      return o ? [o.y0, o.y1] : null;
    }),
  );
  m.scope("end caps", () => {
    // the nose takes over at the power car's first slice: only its floor closes there
    const front = ds[0]! > 0;
    capSlice(m, halves[0]!.pts, X(ds[0]!), 1, [[p.B(ds[0]!), front ? RIM_Y : p.C(0), front ? "equipment" : "wall"]]);
    capSlice(m, halves[ds.length - 1]!.pts, X(ds[ds.length - 1]!), -1, [[p.B(p.length), p.C(p.length), "wall"]]);
  });
}

/** How far the body's skin reaches past an end wall, framing the dark wall and hiding most of the gap to the next car. */
const HOOD = 0.26;

/** The skin's hood round the end wall at d `wall` (e: +1 the +X end), from the skirt up: its outside in the body's paint, its rim and inside dark. */
function endHood(m: MeshBuilder, p: Profile, X: (d: number) => number, e: number, wall: number): void {
  const { pts, mats } = halfSlice(p, wall);
  const [x0, x1] = [X(wall), X(wall) + e * HOOD];
  const mid = 2.4;
  const inner = pts.map(([z, y]): Pt => {
    const l = Math.max(1e-6, Math.hypot(z, y - mid));
    return [Math.max(0, z - (z / l) * 0.05), y - ((y - mid) / l) * 0.05];
  });
  for (const s of [1, -1]) {
    const foot = [pts[4]!, inner[4]!].flatMap(([z, y]): Vec3[] => [[x0, y, s * z], [x1, y, s * z]]);
    m.facets("black", [foot[0]!, foot[1]!, foot[3]!, foot[0]!, foot[3]!, foot[2]!], [0, -1, 0]);
    for (let k = 4; k + 1 < pts.length; k++) {
      const P = (q: Pt, x: number): Vec3 => [x, q[1], s * q[0]];
      const [a, b, c1, d1] = [pts[k]!, pts[k + 1]!, inner[k]!, inner[k + 1]!];
      const n: Vec3 = [0, (a[1] + b[1]) / 2 - mid, (s * (a[0] + b[0])) / 2];
      const mat = mats[k]! === "crown" ? p.top(wall) : mats[k]!;
      m.facets(mat, [P(a, x0), P(b, x0), P(b, x1), P(a, x0), P(b, x1), P(a, x1)], n);
      m.facets("black", [P(c1, x0), P(d1, x0), P(d1, x1), P(c1, x0), P(d1, x1), P(c1, x1)], mul(n, -1));
      m.facets("black", [P(a, x1), P(b, x1), P(d1, x1), P(a, x1), P(d1, x1), P(c1, x1)], [e, 0, 0]);
    }
  }
}

// --- the profiles -----------------------------------------------------------------------------

/** The power car's crease between its sides and the shoulder, falling from the cant rail to the nose (photographs and the drawing). */
const POWER_S: Pt[] = [[NOSE_JOIN, 2.74], [3.55, 2.95], [5.0, 3.1], [6.4, 3.2], [8.0, 3.25]];
/** The crown: the bonnet, then hidden under the cab and its fairing, then the roof. */
const POWER_C: Pt[] = [[NOSE_JOIN, 3.31], [3.55, 3.48], [5.0, 3.68], [6.4, 3.82], [8.0, 3.94], [10.0, 4.03], [11.1, 4.05]];
/** The red rises toward the nose. */
const POWER_H: Pt[] = [[NOSE_JOIN, 2.05], [4.5, 1.99], [6.4, 1.96]];
/** Where the skirt plates over the bogies give way to the belly. */
const POWER_BELLY: Pt[] = [[8.95, 0], [9.2, 0.38], [9.55, 0.76], [10.1, 1], [18.75, 1], [19.15, 0.76], [19.4, 0.38], [19.6, 0]];
const POWER_FLOOR = (d: number): number => 0.71 + (0.34 - 0.71) * lerp(POWER_BELLY, d);

const POWER: Profile = {
  length: VT1816_POWER_BODY,
  w: () => W,
  belly: (d) => lerp(POWER_BELLY, d),
  B: POWER_FLOOR,
  S: (d) => lerp(POWER_S, d),
  C: (d) => lerp(POWER_C, d),
  H: (d) => lerp(POWER_H, d),
  top: (d) => (d < 8 ? "cream" : "roof"),
  stations: [...new Set([NOSE_JOIN, 2.95, ...[...POWER_S, ...POWER_C, ...POWER_H, ...POWER_BELLY].map(([d]) => d), VT1816_POWER_BODY])].sort((a, b) => a - b),
};

/** The intermediate cars' belly between their bogies. */
const TRAILER_BELLY: Pt[] = [[5.88, 0], [6.0, 0.38], [6.18, 0.76], [6.45, 1], [VT1816_TRAILER_BODY - 6.45, 1], [VT1816_TRAILER_BODY - 6.18, 0.76], [VT1816_TRAILER_BODY - 6.0, 0.38], [VT1816_TRAILER_BODY - 5.88, 0]];

const TRAILER: Profile = {
  length: VT1816_TRAILER_BODY,
  w: () => W,
  belly: (d) => lerp(TRAILER_BELLY, d),
  B: (d) => 0.71 + (0.34 - 0.71) * lerp(TRAILER_BELLY, d),
  S: () => 3.25,
  C: () => 4.05,
  H: () => 1.96,
  top: () => "roof",
  stations: [0, ...TRAILER_BELLY.map(([d]) => d), VT1816_TRAILER_BODY],
};


// --- side fittings --------------------------------------------------------------------------

interface Side {
  m: MeshBuilder;
  p: Profile;
  X: (d: number) => number;
  s: number;
}

/** A box on the flat side from d0 to d1, y0 to y1: its face `proud` off the skin, `depth` thick. */
function sideBox(f: Side, mat: string, d0: number, d1: number, y0: number, y1: number, proud: number, depth: number): void {
  const [a, b] = [f.X(d0), f.X(d1)].sort((p, q) => p - q) as [number, number];
  block(f.m, mat, a, b, y0, y1, ...side(f.s, W + proud - depth, W + proud));
}

/** A pane's outline on the flat side with its corners rounded to r, `proud` off the skin. */
function roundPane(f: Side, d0: number, d1: number, y0: number, y1: number, r: number, proud: number): Vec3[] {
  const k = r * 0.3;
  const uv: Pt[] = [[d0 + r, y0], [d1 - r, y0], [d1 - k, y0 + k], [d1, y0 + r], [d1, y1 - r], [d1 - k, y1 - k], [d1 - r, y1], [d0 + r, y1], [d0 + k, y1 - k], [d0, y1 - r], [d0, y0 + r], [d0 + k, y0 + k]];
  return uv.map(([d, y]): Vec3 => [f.X(d), y, f.s * (W + proud)]);
}

/** Glass on the side: one face. */
function glassPane(f: Side, d0: number, d1: number, y0: number, y1: number, r: number, proud: number): void {
  const g = roundPane(f, d0, d1, y0, y1, r, proud);
  f.m.facets("glass", g.slice(1, -1).flatMap((q, i): Vec3[] => [g[0]!, q, g[i + 2]!]), [0, 0, f.s]);
}

/** A window: the light metal frame, the glass, and the drop light's bar when `bar`. */
function sideWindow(f: Side, d0: number, d1: number, y0: number, y1: number, bar = true): void {
  f.m.scope("frame", () => f.m.slab("trim", roundPane(f, d0 - 0.015, d1 + 0.015, y0 - 0.015, y1 + 0.015, 0.09, 0.014), [0, 0, -f.s * 0.03]));
  f.m.scope("glass", () => glassPane(f, d0 + 0.03, d1 - 0.03, y0 + 0.03, y1 - 0.03, 0.07, 0.022));
  if (bar) f.m.scope("bar", () => sideBox(f, "trim", d0 + 0.02, d1 - 0.02, y1 - 0.31, y1 - 0.265, 0.03, 0.02));
}

/** What a door of the side is: a passenger entrance over its steps, the driver's door over a ladder in the skirt, the baggage double door. */
type DoorKind = "entrance" | "cab" | "baggage";

/**
 * A door: its seam, the leaf in the body's paint, its tall narrow window, the drip
 * rail round its head. An entrance opens as one plug leaf with its windows,
 * sliding toward the car's middle (doors.ts), and stands over a dark step well.
 */
function sideDoor(f: Side, d0: number, d1: number, y0: number, y1: number, glass: Array<[number, number]>, kind: DoorKind): void {
  const m = f.m;
  const dm = (d0 + d1) / 2;
  const k = LEAF_INSET;
  const opens = kind === "entrance";
  // a passenger door's outline is the frame round its doorway cut through the shell
  m.scope("outline", () => {
    if (!opens) return sideBox(f, "rubber", d0, d1, y0, y1, 0.006, 0.04);
    sideBox(f, "rubber", d0, d0 + k, y0, y1, 0.006, 0.04);
    sideBox(f, "rubber", d1 - k, d1, y0, y1, 0.006, 0.04);
    sideBox(f, "rubber", d0 + k, d1 - k, y0, y0 + k, 0.006, 0.04);
    sideBox(f, "rubber", d0 + k, d1 - k, y1 - k, y1, 0.006, 0.04);
  });
  const leaf = (g: Side) => {
    const e = opens ? LEAF_INSET - 0.003 : 0.012;
    g.m.scope("leaf", () => {
      for (const [a, b, mat] of sliceBands(g.p, dm)) {
        const [lo, hi] = [Math.max(a, y0 + e), Math.min(b, y1 - e)];
        if (hi - lo > 1e-6) sideBox(g, mat, d0 + e, d1 - e, lo, hi, 0.011, 0.007);
      }
      if (kind === "baggage") sideBox(g, "rubber", dm - 0.008, dm + 0.008, y0 + 0.03, y1 - 0.03, 0.013, 0.003);
    });
    g.m.scope("glass", () => glass.forEach(([a, b]) => {
      g.m.slab("rubber", roundPane(g, a, b, DOOR_GLASS[0], DOOR_GLASS[1], 0.1, 0.016), [0, 0, -g.s * 0.004]);
      glassPane(g, a + 0.03, b - 0.03, DOOR_GLASS[0] + 0.03, DOOR_GLASS[1] - 0.03, 0.08, 0.021);
    }));
  };
  if (!opens) leaf(f);
  else {
    const dx = f.X(d0 + (dm < f.p.length / 2 ? 1 : -1) * (d1 - d0)) - f.X(d0);
    openable(m, (mm, o) => mm.moved(plugMove(o, f.s, dx), () => leaf({ ...f, m: mm })));
  }
  m.scope("drip rail", () => {
    sideBox(f, "trim", d0 - 0.045, d1 + 0.045, y1 + 0.01, y1 + 0.045, 0.035, 0.05);
    for (const d of [d0 - 0.045, d1 + 0.01]) sideBox(f, "trim", d, d + 0.035, y1 - 0.2, y1 + 0.01, 0.035, 0.05);
  });
  if (kind === "cab")
    m.scope("handrails", () => {
      const d = d1 + 0.09;
      m.rod("chrome", [f.X(d), 1.36, f.s * (W + 0.05)], [f.X(d), 2.06, f.s * (W + 0.05)], 0.016, 6);
      for (const y of [1.38, 2.0]) block(m, "chrome", f.X(d) - 0.014, f.X(d) + 0.014, y, y + 0.025, ...side(f.s, W - 0.01, W + 0.05));
    });
  if (kind !== "baggage")
    m.scope("steps", () => {
      // the well cut through the skirt or the belly, and its treads
      sideBox(f, "black", d0 + 0.06, d1 - 0.06, kind === "cab" ? 0.5 : 0.52, RIM_Y - 0.01, 0.003, 0.3);
      for (const y of [0.54, 0.76]) sideBox(f, "steel", d0 + 0.09, d1 - 0.09, y, y + 0.03, 0.012, 0.2);
    });
}

/**
 * The cabin of a car from d0 to d1 behind its doors' `leaves` (interior.ts): a
 * floor at the lowest sill, a ceiling above the highest head under the roof's
 * arc, the side walls CABIN_INSET inside the flat sides, its `windows` (glass boxes)
 * on them, a seat row only where the sides are full width, standing over the
 * body's bottom.
 */
function drawCarCabin(m: MeshBuilder, p: Profile, X: (d: number) => number, d0: number, d1: number, leaves: readonly Leaf[], windows: readonly Leaf[]): void {
  const floor = Math.min(...leaves.map((o) => o.y0)) + 0.003;
  const ds = [d0, d1, ...p.stations.filter((d) => d > d0 && d < d1)];
  const ceiling = Math.min(Math.max(...leaves.map((o) => o.y1)) + 0.12, ...ds.map((d) => p.C(d) - 0.08));
  const half = W - CABIN_INSET;
  const [x0, k] = [X(0), X(1) - X(0)];
  const dOf = (x: number) => (x - x0) / k;
  const span = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);
  const [cx0, cx1] = span(X(d0), X(d1));
  drawCabin(m, {
    x0: cx0,
    x1: cx1,
    floor,
    ceiling,
    half,
    doors: leaves.map((o) => {
      const [a, b] = span(X(o.d0), X(o.d1));
      return { s: o.s, x0: a, x1: b, y0: o.y0 + 0.003, y1: o.y1 - 0.003, skin: () => W };
    }),
    // the walls stop at the body's bottom edge where it rises above the floor (over the bogies)
    bottom: { at: (x) => p.B(dOf(x)), xs: p.stations.map(X) },
    // the body: the half slice at x, its widest crossing at height y
    shell: (x, y) => {
      const d = dOf(x);
      if (d < 0 || d > p.length) return 0;
      const pts = halfSlice(p, d).pts;
      let best = 0;
      for (let i = 0; i + 1 < pts.length; i++) {
        const [[za, ya], [zb, yb]] = [pts[i]!, pts[i + 1]!];
        if (y < Math.min(ya, yb) || y > Math.max(ya, yb)) continue;
        best = Math.max(best, Math.abs(yb - ya) < 1e-12 ? Math.max(za, zb) : za + ((zb - za) * (y - ya)) / (yb - ya));
      }
      return best;
    },
    windows: windows.map((w) => {
      const [a, b] = span(X(w.d0), X(w.d1));
      return { s: w.s, x0: a, x1: b, y0: w.y0, y1: w.y1 };
    }),
    room: (xa, xb) => {
      const at = [xa, (xa + xb) / 2, xb].map(dOf);
      if (!at.every((d) => p.w(d) >= W - 1e-6)) return null;
      return { base: Math.max(floor, ...at.map((d) => p.B(d) + 0.01)), top: Math.min(...at.map((d) => p.S(d))) };
    },
  });
}

/** Painted lettering on the side, centred at d, its foot at y, h tall, reading left to right from outside. */
function sideLettering(f: Side, text: string, d: number, y: number, h: number, mat = "lettering", stroke?: number): void {
  const w = h * 0.58;
  const gap = h * 0.16;
  const width = strokeWidth(text, w, gap);
  const u0 = f.X(d) + (f.s > 0 ? -width / 2 : width / 2);
  f.m.facets(mat, strokeText(text, u0, y, h, w, gap, f.s < 0, stroke).map(([u, v]): Vec3 => [u, v, f.s * (W + 0.005)]), [0, 0, f.s]);
}

/** The gutter along the cant rail, over the crease from d0 to d1. */
function cantRail(f: Side, d0: number, d1: number): void {
  sideBox(f, "trim", d0, d1, 3.205, 3.235, 0.018, 0.04);
}

/** Four porthole windows of the engine room. */
const PORTHOLES = [6.42, 7.53, 8.59, 9.67];
const PORTHOLE_Y = 2.73;

/** The power car's side, nose to inner end: the cab door, the portholes, the baggage double door, the passenger door and windows. */
const POWER_DOORS: Array<{ d: [number, number]; glass: Array<[number, number]> }> = [
  { d: [5.24, 5.91], glass: [[5.37, 5.78]] },
  { d: [10.85, 11.81], glass: [[10.96, 11.22], [11.44, 11.7]] },
  { d: [13.69, 14.57], glass: [[13.86, 14.4]] },
];
const POWER_WINDOWS: Array<[number, number]> = [[12.33, 12.89], [15.18, 16.29], [16.69, 17.79], [18.16, 19.24], [19.64, 20.82], [21.19, 22.34], [23.7, 24.26]];
/** The louvres on the shoulder over the engine room: their span, how many panels side by side, and how far up the shoulder's slope. */
const LOUVRES: Array<{ d: [number, number]; panels: number; v: [number, number] }> = [
  { d: [6.4, 7.6], panels: 2, v: [0.08, 0.95] },
  { d: [8.15, 9.96], panels: 3, v: [0.08, 0.95] },
  { d: [12.0, 12.75], panels: 1, v: [0.3, 0.9] },
];

/** A louvre lying on the shoulder: its frame and a row of slats a panel. */
function louvre(f: Side, d0: number, d1: number, v0: number, v1: number, panels = 1, frame = "louvre"): void {
  const corner = (d: number, v: number): Vec3 => {
    const [z, y] = shoulderTop(f.p, d);
    const w = f.p.w(d), S = f.p.S(d);
    return [f.X(d), S + (y - S) * v, f.s * (w + (z - w) * v)];
  };
  const q = [corner(d0, v0), corner(d1, v0), corner(d1, v1), corner(d0, v1)];
  let n = unit(cross(sub(q[1]!, q[0]!), sub(q[3]!, q[0]!)));
  if (n[2] * f.s < 0) n = mul(n, -1);
  const at = (u: number, v: number, proud: number): Vec3 => {
    const lo = add(mul(q[0]!, 1 - u), mul(q[1]!, u));
    const hi = add(mul(q[3]!, 1 - u), mul(q[2]!, u));
    return add(add(mul(lo, 1 - v), mul(hi, v)), mul(n, proud));
  };
  const rect = (u0: number, u1: number, a: number, b: number, proud: number) => [at(u0, a, proud), at(u1, a, proud), at(u1, b, proud), at(u0, b, proud)];
  f.m.slab(frame, rect(0, 1, 0, 1, 0.03), mul(n, -0.06));
  const gap = 0.05 / (Math.abs(f.X(d1) - f.X(d0)) || 1);
  const slats = frame === "louvre" ? 6 : 4;
  for (let k = 0; k < panels; k++) {
    const [a, b] = [k / panels + gap, (k + 1) / panels - gap];
    for (let i = 0; i < slats; i++) {
      const y = 0.07 + (0.86 * i) / slats;
      f.m.slab("slat", rect(a, b, y, y + (0.86 / slats) * 0.52, 0.036), mul(n, -0.01));
    }
  }
}

/** The power car's body as its nose and cab need it. */
function noseBody(X: (d: number) => number): NoseBody {
  const { pts, mats } = halfSlice(POWER, NOSE_JOIN);
  return {
    X,
    rows: pts.slice(LOW_EDGES),
    mats: mats.slice(LOW_EDGES).map((k) => (k === "crown" ? "cream" : k)),
    redRow: STRIPES.length + 1,
    W,
    crown: POWER.C,
    crease: (d) => shoulderTop(POWER, d),
  };
}

// --- the intermediate cars --------------------------------------------------------------------

/** A window (d0, d1) on the sides `sides` (+1 the +Z side); both when omitted. */
interface CarWindow {
  d: [number, number];
  sides?: number[];
}

/** An intermediate car's sides: its windows, doors and roof fittings, d from its +X end. */
interface MiddleLayout {
  windows: CarWindow[];
  doors: CarWindow[];
  /** Roof boxes: d0, d1, half width (the dining car's kitchen ventilation). */
  roofBoxes?: Array<[number, number, number]>;
  /** The small louvre on the shoulder: where the two middle cars meet, away from the power cars. */
  louvre: [number, number];
}

const L = VT1816_TRAILER_BODY;
const pitch = (n: number, first: number, step: number, width: number): CarWindow[] => Array.from({ length: n }, (_, i) => ({ d: [first + i * step, first + i * step + width] }));

/**
 * The intermediate cars, from the drawing (the VMc is the upper middle car, its
 * +Z side; the VMd the lower one, its -Z side) and the type's description: an
 * entrance with doors on both sides behind one gangway, a single entrance on
 * one side at the other end; the VMe's two entrances diagonally opposite.
 */
const MIDDLE: Record<Exclude<Vt1816Car, "powerCar">, MiddleLayout> = {
  // three second class compartments, the dining room's seven windows, the kitchen's small one
  dining: {
    windows: [...[2.66, 4.95, 7.24].map((d): CarWindow => ({ d: [d, d + 1.18] })), ...pitch(7, 9.65, 1.74, 1.13), { d: [21.86, 22.45], sides: [1] }],
    doors: [{ d: [0.25, 1.0] }, { d: [L - 1.0, L - 0.25], sides: [-1] }],
    roofBoxes: [[20.6, 22.0, 0.45]],
    louvre: [0.1, 0.95],
  },
  // compartments at about 2.02 m
  firstClass: {
    windows: [2.81, 4.8, 6.87, 8.89, 11.0, 12.8, 14.84, 16.86, 18.9].map((d): CarWindow => ({ d: [d, d + 1.12] })),
    doors: [{ d: [0.25, 1.0], sides: [-1] }, { d: [L - 1.0, L - 0.25] }],
    louvre: [L - 0.95, L - 0.1],
  },
  // ten compartment windows at 1.95 m
  trailer: {
    windows: Array.from({ length: 10 }, (_, i): CarWindow => {
      const x = L / 2 + (i - 4.5) * 1.95;
      return { d: [x - 0.575, x + 0.575] };
    }),
    doors: [{ d: [0.25, 1.0], sides: [1] }, { d: [L - 1.0, L - 0.25], sides: [-1] }],
    louvre: [0.1, 0.95],
  },
};

const onSide = (w: CarWindow, s: number): boolean => !w.sides || w.sides.includes(s);

// --- the cars -------------------------------------------------------------------------------

/**
 * A Goerlitz bogie at model x (photo-l01-648): the axle boxes between two tall open
 * coil springs each, standing on a dished pan, the bolster's springs on a low plank
 * between its hangers, under one long frame beam.
 */
function goerlitzBogie(coach: Coach, x: number, wb: number, centre = true): void {
  const m = coach.m;
  const ay = WHEEL_R * Math.cos(Math.PI / 24);
  const h = wb / 2;
  for (const dx of [-h, h]) m.scope("wheelset", () => coach.wheelset(x + dx, WHEEL_R));
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      block(m, "bogie", x - h - 0.62, x + h + 0.62, 0.66, 0.8, ...side(s, 0.94, 1.08));
      for (const dx of [-h, h]) {
        const pan: Pt[] = [[x + dx - 0.46, 0.38], [x + dx - 0.2, 0.25], [x + dx + 0.2, 0.25], [x + dx + 0.46, 0.38], [x + dx + 0.46, 0.44], [x + dx - 0.46, 0.44]];
        const [z0, z1] = side(s, 0.95, 1.09);
        m.sweep("bogie", "z", pan, z0, pan, z1);
        const box = ngon(10, 0.135, 0, x + dx, ay);
        const [a, b] = side(s, 0.9, 1.17);
        m.sweep("steel", "z", box, a, box, b);
        for (const o of [-0.31, 0.31]) coil(m, "spring", x + dx + o, s * 1.02, 0.44, 0.67, 0.115, 2, 7);
      }
      // the brake and pipe brackets at the frame's ends
      for (const e of [-1, 1]) block(m, "bogie", x + e * (h + 0.6) - 0.04, x + e * (h + 0.6) + 0.04, 0.42, 0.67, ...side(s, 0.96, 1.06));
    }
    for (const d of [-0.3, 0.3]) block(m, "bogie", x + d - 0.07, x + d + 0.07, 0.5, 0.67, -0.95, 0.95);
  });
  if (centre)
    m.scope("bolster", () => {
      for (const s of [-1, 1]) {
        block(m, "bogie", x - 0.46, x + 0.46, 0.22, 0.32, ...side(s, 0.93, 1.12));
        for (const o of [-0.2, 0.2]) coil(m, "spring", x + o, s * 1.02, 0.32, 0.665, 0.14, 3, 7);
        for (const o of [-0.44, 0.44]) block(m, "steel", x + o - 0.035, x + o + 0.035, 0.3, 0.665, ...side(s, 1.0, 1.13));
      }
    });
}

/**
 * The fittings at an inner end at d `wall` (e: +1 the +X end): the end door, the
 * gangway's frame (left out inside the train, whose joint draws the bellows) and
 * the centre coupler.
 */
function innerEnd(m: MeshBuilder, p: Profile, X: (d: number) => number, e: number, wall: number, gangway: boolean): void {
  const face = e > 0 ? -VT1816_GAP : wall + VT1816_GAP;
  m.scope("hood", () => endHood(m, p, X, e, wall));
  m.scope("end door", () => {
    const [a, b] = [X(wall), X(wall) + e * 0.012].sort((p, q) => p - q) as [number, number];
    for (const z of [-0.36, 0.005]) block(m, "black", a, b, 1.3, 3.0, z, z + 0.355);
  });
  // the jumper boxes either side of the gangway and the buffing plate over the coupler
  m.scope("jumpers", () => {
    const at = (z0: number, z1: number, y0: number, y1: number, t: number) => {
      const [a, b] = [X(wall) - e * 0.01, X(wall) + e * t].sort((p, q) => p - q) as [number, number];
      block(m, "equipment", a, b, y0, y1, z0, z1);
    };
    for (const [z0, z1] of [[-1.24, -0.96], [-0.92, -0.78], [0.86, 1.14]] as const) at(z0, z1, 1.86, 2.34, 0.14);
    at(-1.16, -0.92, 1.06, 1.24, 0.16);
  });
  if (gangway)
    m.scope("gangway", () => {
      const [a, b] = [X(wall) - e * 0.02, X(face) - e * 0.01].sort((p, q) => p - q) as [number, number];
      for (const z of [-1, 1]) block(m, "rubber", a, b, 1.2, 3.3, ...side(z, 0.5, 0.72));
      block(m, "rubber", a, b, 3.1, 3.3, -0.5, 0.5);
      block(m, "rubber", a, b, 1.2, 1.32, -0.5, 0.5);
    });
  m.scope("coupler", () => centreCoupler(m, e, X(wall + e * 0.9), X(face), COUPLER_Y));
}

function roofVents(m: MeshBuilder, X: (d: number) => number, ds: number[]): void {
  m.scope("ventilators", () => ds.forEach((d, i) => m.scope(`ventilator ${i + 1}`, () => {
    // a low rounded cowl
    const [a, b] = [ngon(10, 0.27, 0, X(d), 0), ngon(10, 0.16, 0, X(d), 0)];
    m.loft("roof", a, 4.02, a, 4.1, false);
    m.loft("roof", a, 4.1, b, 4.16);
  })));
}

/** The power car into `coach`'s builder, model x = X(d). */
function drawPowerCar(coach: Coach, X: (d: number) => number, gangway: boolean): void {
  const m = coach.m;
  // the passenger door (the third) opens into the car's cabin
  const powerDoor = POWER_DOORS[2]!;
  const leaves = [1, -1].map((s) => leafOf(s, powerDoor.d[0], powerDoor.d[1], ...DOOR_Y));
  m.scope("body", () => {
    drawBody(m, POWER, X, leaves);
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        const f: Side = { m, p: POWER, X, s };
        // the cab door and the baggage double door stay shut; the passenger door (the third) opens
        m.scope("doors", () => POWER_DOORS.forEach((dr, i) => m.scope(`door ${i + 1}`, () => sideDoor(f, dr.d[0], dr.d[1], i === 2 ? DOOR_Y[0] : 1.3, Math.min(DOOR_Y[1], POWER.S(dr.d[0]) - 0.05), dr.glass, (["cab", "baggage", "entrance"] as const)[i]!))));
        m.scope("windows", () => POWER_WINDOWS.forEach(([a, b], i) => m.scope(`window ${i + 1}`, () => sideWindow(f, a, b, WIN[0], WIN[1], b - a > 0.8))));
        m.scope("portholes", () =>
          PORTHOLES.forEach((d, i) =>
            m.scope(`porthole ${i + 1}`, () => {
              const [out, back] = [s * (W + 0.03), s * (W + 0.004)];
              m.tube("chrome", "z", X(d), PORTHOLE_Y, 0.265, 0.205, Math.min(out, back), Math.max(out, back), 18);
              const g = ngon(18, 0.215, 0, X(d), PORTHOLE_Y).map(([x, y]): Vec3 => [x, y, s * (W + 0.009)]);
              m.facets("glass", g.slice(1, -1).flatMap((q, j): Vec3[] => [g[0]!, q, g[j + 2]!]), [0, 0, s]);
            }),
          ),
        );
        m.scope("louvres", () => LOUVRES.forEach(({ d, panels, v }, i) => m.scope(`louvre ${i + 1}`, () => louvre(f, d[0], d[1], v[0], v[1], panels))));
        m.scope("running number", () => sideLettering(f, VT1816_NUMBER, 6.55, 1.66, 0.09));
        m.scope("lettering", () => sideLettering(f, "DR", 8.1, 1.52, 0.22, "lettering", 0.04));
        m.scope("class", () => [14.88, 23.0].forEach((d) => sideLettering(f, "2", d, 2.6, 0.17, "black")));
        m.scope("cant rail", () => cantRail(f, 8.0, VT1816_POWER_BODY));
      });
    drawCarCabin(m, POWER, X, NOSE_JOIN + 0.1, VT1816_POWER_BODY - CABIN_INSET, leaves, glassOf(POWER_WINDOWS.map((d) => ({ d }))));
  });
  const nose = noseBody(X);
  m.scope("nose", () => drawVt1816Nose(m, nose, { number: VT1816_NUMBER, couplerY: COUPLER_Y, couplerReach: VT1816_GAP }));
  m.scope("cockpit", () => drawVt1816Cab(m, nose));
  m.scope("rear end", () => innerEnd(m, POWER, X, -1, VT1816_POWER_BODY, gangway));
  m.scope("roof equipment", () => roofVents(m, X, [14.6, 16.6, 18.6, 20.6, 22.6]));
  m.scope("running gear", () => {
    const [a1, a2, a3, a4] = VT1816_AXLES.powerCar as [number, number, number, number];
    const xm = X((a1 + a2) / 2);
    m.scope("motor bogie", () =>
      m.bogie(() => {
        goerlitzBogie(coach, xm, a2 - a1, false);
        // the 12 KVD 18/21 engine and the Voith transmission hang in the bogie
        m.scope("engine", () => block(m, "engine", xm - 0.95, xm + 0.95, 0.27, 0.69, -1.06, 1.06));
        m.scope("transmission", () => block(m, "motor", xm - 1.45, xm - 0.95, 0.32, 0.66, -0.5, 0.5));
      }),
    );
    m.scope("trailing bogie", () => m.bogie(() => goerlitzBogie(coach, X((a3 + a4) / 2), a4 - a3)));
  });
}

/** An intermediate car into `coach`'s builder, model x = X(d). */
function drawMiddleCar(coach: Coach, kind: Exclude<Vt1816Car, "powerCar">, X: (d: number) => number, gangway: boolean): void {
  const m = coach.m;
  const lay = MIDDLE[kind];
  const leaves = [1, -1].flatMap((s) => lay.doors.filter((w) => onSide(w, s)).map(({ d: [a, b] }) => leafOf(s, a, b, ...DOOR_Y)));
  m.scope("body", () => {
    drawBody(m, TRAILER, X, leaves);
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        const f: Side = { m, p: TRAILER, X, s };
        m.scope("doors", () => lay.doors.filter((w) => onSide(w, s)).forEach(({ d: [a, b] }, i) => m.scope(`door ${i + 1}`, () => sideDoor(f, a, b, ...DOOR_Y, [[a + 0.18, b - 0.18]], "entrance"))));
        m.scope("windows", () => lay.windows.filter((w) => onSide(w, s)).forEach(({ d: [a, b] }, i) => m.scope(`window ${i + 1}`, () => sideWindow(f, a, b, WIN[0], WIN[1], b - a > 0.8))));
        m.scope("lettering", () => sideLettering(f, "DR", L / 2, 1.52, 0.22, "lettering", 0.04));
        m.scope("louvre", () => louvre(f, lay.louvre[0], lay.louvre[1], 0.15, 0.62, 1, "trim"));
        m.scope("cant rail", () => cantRail(f, 0, L));
      });
    drawCarCabin(m, TRAILER, X, CABIN_INSET, L - CABIN_INSET, leaves, glassOf(lay.windows));
  });
  m.scope("front end", () => innerEnd(m, TRAILER, X, 1, 0, gangway));
  m.scope("rear end", () => innerEnd(m, TRAILER, X, -1, L, gangway));
  m.scope("roof equipment", () => {
    roofVents(m, X, [2.4, 5.3, 8.2, 11.1, 14.0, 16.9, 19.8]);
    (lay.roofBoxes ?? []).forEach(([a, b, hw], i) => m.scope(`roof box ${i + 1}`, () => {
      const [x0, x1] = [X(a), X(b)].sort((p, q) => p - q) as [number, number];
      block(m, "vent", x0, x1, 3.9, 4.2, -hw, hw);
    }));
  });
  m.scope("running gear", () => {
    const ax = VT1816_AXLES.trailer;
    for (const [i, k] of [0, 2].entries()) m.scope(`bogie ${i + 1}`, () => m.bogie(() => goerlitzBogie(coach, X((ax[k]! + ax[k + 1]!) / 2), ax[k + 1]! - ax[k]!)));
  });
}

const bodyOf = (car: Vt1816Car): Vt1816Body => (car === "powerCar" ? "powerCar" : "trailer");
const bodyLength = (car: Vt1816Car): number => (car === "powerCar" ? VT1816_POWER_BODY : VT1816_TRAILER_BODY);

function drawCar(coach: Coach, car: Vt1816Car, X: (d: number) => number, gangway: boolean): void {
  if (car === "powerCar") drawPowerCar(coach, X, gangway);
  else drawMiddleCar(coach, car, X, gangway);
}

/**
 * The cars of a train of `n`, front first: a power car at each end, the VMd
 * behind the leading one and the VMc ahead of the trailing one, VMe cars between
 * them (a three-car train has the VMc alone). Each with its span lo..hi over the
 * coupling planes, the whole train centred on x = 0, and whether it is turned.
 */
export function vt1816Train(n: number): Array<{ car: Vt1816Car; lo: number; hi: number; turned: boolean }> {
  const k = n - 2;
  const middle: Vt1816Car[] = k === 0 ? [] : k === 1 ? ["dining"] : ["firstClass", ...Array.from({ length: k - 2 }, (): Vt1816Car => "trailer"), "dining"];
  const cars: Vt1816Car[] = ["powerCar", ...middle, "powerCar"];
  const total = cars.reduce((t, c) => t + VT1816_LENGTH[bodyOf(c)], 0);
  let hi = total / 2;
  return cars.map((car, i) => {
    const lo = hi - VT1816_LENGTH[bodyOf(car)];
    const out = { car, lo, hi, turned: i === cars.length - 1 && n > 1 };
    hi = lo;
    return out;
  });
}

/** The bellows' cross-section between two cars (z, y): the body's whole section, just inside the skin's hoods. */
const BELLOWS: Array<[number, number]> = [[-1.36, 0.82], [1.36, 0.82], [1.36, 3.2], [1.1, 3.62], [0.6, 3.87], [-0.6, 3.87], [-1.1, 3.62], [-1.36, 3.2]];
/** The bend a joint allows between two cars. */
const MAX_BEND_DEG = 12;

/**
 * The whole train as one articulated vehicle: each car a section (articulate,
 * tramKit.ts) hinged at the coupling plane ahead of it, riding on its own two
 * bogies, a bellows joint over the 0.70 m between two bodies.
 */
function train(n: number): MeshBuilder {
  const cars = vt1816Train(n);
  const coach = new Coach(PALETTE, 0);
  const m = coach.m;
  const sections = cars.map((c, k) => {
    const cx = (c.lo + c.hi) / 2;
    const len = bodyLength(c.car);
    // a car facing +X: its +X end wall 0.35 m behind its front coupling plane; the
    // trailing power car is laid out facing +X about its centre, then turned
    const X = (d: number) => cx + len / 2 - d;
    return {
      x0: c.lo + VT1816_GAP,
      x1: c.hi - VT1816_GAP,
      draw: () => m.scope(`car ${k + 1}`, () => (c.turned ? m.turned(cx, () => drawCar(coach, c.car, X, false)) : drawCar(coach, c.car, X, false))),
    };
  });
  articulate({ m }, sections, COUPLER_Y, { profile: BELLOWS, folds: 4, depth: 0.03 }, MAX_BEND_DEG, cars.slice(0, -1).map((c) => c.lo));
  return m;
}

export function vt1816(params?: ParamValues): MeshBuilder {
  const p = resolveParams(VT1816_PARAMS, params);
  const unit = p.unit as Vt1816Unit;
  if (unit === "train") return train(Number(p.cars));
  const coach = new Coach(PALETTE, 0);
  const len = bodyLength(unit);
  drawCar(coach, unit, (d) => len / 2 - d, true);
  return coach.m;
}

// --- distant view ---------------------------------------------------------------------------

/** The cab from afar: a leaning windscreen in its red frame, the red sides running out into the roof behind it, the light roof between them. */
function cabLod(m: MeshBuilder, x: (d: number) => number, dir: number): void {
  const [f, h, e]: Pt[][] = [[[3.55, 3.3], [1.12, 0]], [[3.95, 4.2], [0.72, 0]], [[10.3, 4.05], [0.75, 0]]];
  const at = ([[d, y], [z]]: Pt[], s: number): Vec3 => [x(d!), y!, s * z!];
  lodPolygon(m, "red", [at(f!, 1), at(f!, -1), at(h!, -1), at(h!, 1)], [dir, 0, 0]);
  const g = (v: number, s: number): Vec3 => [x(3.55 + 0.4 * v) + dir * 0.02, 3.3 + 0.9 * v, s * (1.0 - 0.38 * v)];
  lodPolygon(m, LOD_GLASS, [g(0.24, 1), g(0.24, -1), g(0.8, -1), g(0.8, 1)], [dir, 0, 0]);
  lodPolygon(m, "roof", [at(h!, 1), at(h!, -1), at(e!, -1), at(e!, 1)], [0, 1, 0]);
  for (const s of [1, -1]) lodPolygon(m, "red", [at(f!, s), at(h!, s), at(e!, s), [x(10.3), 3.72, s * 1.19], [x(5.0), 3.42, s * 1.17]], [0, 0, s]);
}

/** One car of the distant model: its body and parts, laid out by X(d) (facing +X), turned about cx when `turned`. */
function carLod(car: Vt1816Car, X: (d: number) => number, cx: number, turned: boolean, section: number | undefined, inside: { front: boolean; rear: boolean }): { body: UnitBody; parts: LodPart[] } {
  const power = car === "powerCar";
  const T = (x: number) => (turned ? 2 * cx - x : x);
  const dir = turned ? -1 : 1;
  const side: LodBand[] = [[0.71, 1.01, "skirt"], [1.01, 1.294, "black"], [1.294, 1.96, "red"], [1.96, 3.25, "cream"], [3.25, 3.72, "cream"], [3.72, 4.05, power ? "cream" : "roof"]];
  const hw: Array<readonly [number, number]> = [[0.71, 1.42], [0.79, W], [3.25, W], [3.72, 1.19], [3.94, 0.7], [4.05, 0.3]];
  const flat = (d: number, hidden: boolean) => ({ tip: [[0.71, X(d)]] as Array<readonly [number, number]>, ...(hidden ? { hidden: true } : {}) });
  const glass = power
    ? [...POWER_WINDOWS, ...POWER_DOORS.flatMap((dr) => dr.glass)]
    : [...MIDDLE[car].windows.map((w) => w.d)];
  const boxes = glass.map(([a, b]) => ({ x0: X(b), x1: X(a), y0: WIN[0], y1: WIN[1] }));
  let body: UnitBody = {
    y0: 0.71,
    hw,
    side,
    roof: power ? "cream" : "roof",
    front: power
      ? {
          tip: [[0.71, X(0.1)], [1.01, X(0)], [2.25, X(0.16)], [2.5, X(0.27)], [2.82, X(0.62)], [3.09, X(1.35)], [3.48, X(3.55)], [4.05, X(HOOD_END)]],
          setback: [[0.71, 1.7], [2.25, 1.6], [3.09, 1.6], [4.05, 1.6]],
          paint: [[0.71, 1.01, "skirt"], [1.01, 1.294, "black"], [1.294, 2.2, "red"], [2.2, 4.05, "cream"]],
        }
      : flat(0, inside.front),
    rear: flat(bodyLength(car), inside.rear),
    windows: sideGlass(boxes, power ? 0.6 : 1.4),
    ...(section !== undefined ? { section } : {}),
  };
  if (turned) body = turnBody(body, cx);
  const ax = VT1816_AXLES[bodyOf(car)];
  const bogies = [0, 2].map((k) => [T(X((ax[k]! + ax[k + 1]!) / 2)), (ax[k + 1]! - ax[k]!) / 2 + WHEEL_R + 0.2, ...(section !== undefined ? [section] : [])] as const);
  const inSection = (part: LodPart): LodPart => (section !== undefined ? { ...part, section } : part);
  const parts: LodPart[] = [
    // in a long train an intermediate car's bogies give way first: from afar the skirts hide them
    ...bogieParts(bogies as unknown as ReadonlyArray<readonly [number, number, number?]>, 0.71).map((part) => (!power && section !== undefined ? { ...part, optional: 5 } : part)),
    ...(power
      ? [
          inSection({ draw: (m: MeshBuilder) => m.scope("cab", () => cabLod(m, (d) => T(X(d)), dir)) }),
        ]
      : []),
  ];
  return { body, parts };
}

/**
 * The VT 18.16 for distant views (lodUnits.ts): the body's section with the
 * floor stripes as one dark band, the red and the cream; the power car's nose
 * rising into the hood, the red cab with its windscreen; the window band
 * and the bogies. The train keeps the full model's sections and a plain bellows
 * over each joint, 100 triangles a car, 300 at most.
 */
export function vt1816Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(VT1816_PARAMS, params);
  const unit = p.unit as Vt1816Unit;
  if (unit !== "train") {
    const len = bodyLength(unit);
    const { body, parts } = carLod(unit, (d) => len / 2 - d, 0, false, undefined, { front: false, rear: false });
    return fitUnit({ palette: PALETTE, bodies: [body], parts }, 100);
  }
  const n = Number(p.cars);
  const cars = vt1816Train(n);
  const built = cars.map((c, k) => {
    const cx = (c.lo + c.hi) / 2;
    const len = bodyLength(c.car);
    // the inner ends stay under the bellows; the turned car's own rear faces the car ahead
    return carLod(c.car, (d) => cx + len / 2 - d, cx, c.turned, k, c.turned ? { front: false, rear: k > 0 } : { front: k > 0, rear: k < n - 1 });
  });
  const sections: LodSections = {
    pivots: cars.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [cars[i - 1]!.lo, COUPLER_Y, 0])),
    joints: cars.slice(0, -1).map((c, i) => ({
      sections: [i, i + 1] as [number, number],
      front: c.lo + VT1816_GAP,
      rear: cars[i + 1]!.hi - VT1816_GAP,
      profile: [[-0.72, 1.2], [0.72, 1.2], [0.72, 3.32], [-0.72, 3.32]] as Array<[number, number]>,
    })),
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({ palette: PALETTE, bodies: built.map((b) => b.body), parts: built.flatMap((b) => b.parts), sections }, Math.min(300, 100 * n));
}

// --- what the game needs ----------------------------------------------------------------------

/**
 * The four-car set's 214.4 t empty split by estimate: 66 t a power car (engine,
 * transmission and fuel), 42.4 t the VMc dining car with its kitchen, 40 t the
 * VMd and the VMe; 736 kW (1000 PS) a power car; 160 km/h, 140 km/h from six cars
 * (the published limit of the six-car trains).
 */
const CAR_WEIGHT: Record<Vt1816Car, number> = { powerCar: 66, dining: 42.4, firstClass: 40, trailer: 40 };

const VT1816_GAME: GameProperties = {
  weight: CAR_WEIGHT.powerCar,
  power: 736,
  maxspeed: 160,
  accel: null,
  variants: [
    ...(["dining", "firstClass", "trailer"] as const).map((unit) => ({ params: { unit }, weight: CAR_WEIGHT[unit], power: 0 })),
    ...Array.from({ length: VT1816_MAX_CARS - VT1816_MIN_CARS + 1 }, (_, i) => {
      const n = i + VT1816_MIN_CARS;
      const weight = Math.round(vt1816Train(n).reduce((t, c) => t + CAR_WEIGHT[c.car], 0) * 10) / 10;
      // the default four cars are named by the unit alone
      const params: ParamValues = n === 4 ? { unit: "train" } : { cars: String(n), unit: "train" };
      return { params, weight, power: 2 * 736, maxspeed: n >= 6 ? 140 : 160 };
    }),
  ],
};

export const VT1816_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-dr-vt1816", game: VT1816_GAME, title: "DR VT 18.16 Delfin", build: vt1816, buildLod: vt1816Lod, lodTriangles: 300, params: VT1816_PARAMS, catalog: DMU_CATALOG, references: "dr-vt1816" },
];
