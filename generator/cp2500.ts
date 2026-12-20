// The CP series 2500 (proc-vehicle-cp-2500): the 15 Bo'Bo' 25 kV 50 Hz electric locomotives
// (2501 - 2515) the French "Groupement d'Etude et d'Electrification de Chemins de Fer en
// Monophase 50 Hz" (the 50 Hz Group: Alsthom with its partners) built in 1956 for the first
// electrified main line in Portugal, north of Lisbon; withdrawn in 2009, 2501 kept at the
// Museu Nacional Ferroviario in Entroncamento. Drawn on the box locomotive kit (boxLocoKit.ts)
// with its own profile, measured on the photographs in assets/cp-2500 (SOURCES.md) and the
// published figures: 15.38 m over the buffers, 3.00 m wide, 4.45 m high over the folded
// pantographs, 1,300 mm wheels, 72 t, 2,053 kW (2,790 hp) at the wheels, 120 km/h.
//
// - scales: the head-on 2501 (Entroncamento, 2008) at 123 px/m over the 3.0 m face (the
//   buffers at 1.06 m); the three-quarter 2514 at 163 px/m on the face; the near side-on
//   2514 (photo-cp-2514-30530081383) by the ratios along the side between the two body ends
//   and the symmetric machine room (about 85 px/m at the near cab, 67 px/m in the middle);
// - the cab end: the face upright and bowed a little from the bottom to the sill strip at
//   2.92 m, the window band above it leaning back 0.16 m to the roof's front edge at 3.78 m,
//   the roof rounding back to the crown at 4.0 m; the corners rounded 0.35 m across; two
//   flat windscreens 1.0 m wide with a narrow middle pillar and a window round each corner;
//   the roof headlight on the front edge of the roof between the horns; two lamps a side at
//   1.76 m, the white headlight outside, the red tail lamp inside; the number plate under
//   the sill strip;
// - each side: the cab side window and the cab door behind it at both ends, the machine
//   room's two groups (window, tall louvred grille, window) symmetric about the middle;
// - the roof: two single-arm pantographs over the machine room's ends, the rear raised,
//   the roof line on its insulators between them;
// - liveries: `orange` (the default, the class as most photographed in its last decades:
//   2504, 2514) - CP's orange with the white diagonal stripes across the face and round its
//   corners, the window band and the roof dark brown, the doors and grilles dark brown, the
//   "CP" lettering on the sides; `original` - the scheme of 1956 kept on 2501, aluminium grey
//   over a green skirt band, the red buffer beam, the bronze winged emblem over the plate.
// See docs/models/cp-2500.md.

import type { MaterialSpec, MeshBuilder, Ring } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { boxLocoLod, buildBoxLoco, shellOf, type EndItem, type LocoSpec, type SideItem } from "./boxLocoKit.ts";
import { c, insulator, onSide } from "./czElectricKit.ts";
import { tubeX, type Band, ELECTRIC_LOCO_CATALOG } from "./cd163.ts";
import { block } from "./vehicleParts.ts";
import { enumParam } from "./emuParts.ts";
import { letters, wordWidth } from "./letters.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Pt = [number, number];
type Span = readonly [number, number];

/** Half the length over the buffers (15.38 m). */
export const CP2500_HALF = 7.69;
/** The face's |x| from the bottom to the sill strip (the body 14.28 m long). */
const N = 7.14;
/** The body's half width (3.00 m). */
const W = 1.5;
/** The body's bottom; the sill strip under the windows; the roof's front edge; the crown. */
const Y0 = 0.95;
const SILL = 2.92;
const EDGE = 3.78;
const CROWN = 4.0;
/** The windscreens' and the cab side windows' sill and head. */
const SCREEN: Span = [3.0, 3.62];

/** The end's centre line [y, |x|]: the bottom rounding under, the upright face, the window band leaning back, the roof. */
const TIP: Table = [
  [Y0, N - 0.07], [1.03, N], [SILL, N], [SILL + 0.02, N - 0.02], [EDGE, N - 0.16], [3.86, N - 0.25], [3.93, N - 0.42], [3.97, N - 0.6], [CROWN, N - 0.85],
];
/** The half width [y, hw]: the bottom drawn in, upright walls, the cant and the roof. */
const HW: Table = [
  [Y0, W - 0.04], [1.03, W], [3.72, W], [3.8, W - 0.05], [3.88, W - 0.2], [3.95, W - 0.5], [CROWN, W - 0.85],
];
/** The plan: the middle bowed BOW ahead of the corners' start, the corners elliptic, RZ across and RX deep. */
const BOW = 0.05;
const RZ = 0.35;
const RX = 0.3;
const ANGLES = [20, 40, 60, 75, 90].map((a) => (a * Math.PI) / 180);

function endPlan(_y: number, w: number): ReadonlyArray<readonly [number, number]> {
  const rz = Math.min(RZ, w * 0.85);
  const flat = w - rz;
  return [[0, 0], [flat * 0.5, BOW * 0.25], [flat, BOW], ...ANGLES.map((a) => [flat + rz * Math.sin(a), BOW + (RX - BOW) * (1 - Math.cos(a))] as const)];
}

/** Where the flat side wall starts (the corner's end), |x|. */
const SIDE_END = N - RX;

/** The bogies: pivots 7.7 m apart, 3.0 m wheelbase, 1,300 mm wheels. */
const PIVOT = 3.85;
/** The pantographs' centres; the roof walk's top they stand on. */
const PANTO_X = 4.3;
const WALK_TOP = CROWN + 0.05;

/** The side (front half, drawn at both ends): the cab side window, the cab door, the machine room's window - grille - window. */
const CAB_WIN: Span = [5.72, 6.45];
const DOOR: Span = [4.68, 5.4];
const DOOR_Y: Span = [1.12, 3.62];
const ROOM_WIN: readonly Span[] = [[0.9, 1.48], [2.5, 3.1]];
const ROOM_WIN_Y: Span = [2.8, 3.42];
const GRILLE: Span = [1.62, 2.36];
const GRILLE_Y: Span = [1.62, 3.42];

/** The face: the stripes' field, the lamps (|z|, height, radius), the plate. */
const STRIPES: Span = [1.62, SILL - 0.03];
const HEAD = { z: 0.89, y: 1.76, r: 0.15 };
const TAIL = { z: 0.6, y: 1.76, r: 0.115 };
const PLATE: Span = [2.12, 2.36];

// --- liveries ------------------------------------------------------------------------

interface Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  /** The side's paint bands; the end's. */
  side: readonly Band[];
  end: readonly Band[];
  /** The white diagonal stripes across the face and round its corners. */
  stripes: boolean;
  /** The dark window band round the cab's side window back to the door, the door painted dark. */
  cabBand: boolean;
  /** The bronze winged emblem over the plate. */
  emblem: boolean;
  /** The sides' "CP" lettering. */
  lettering: boolean;
  number: string;
}

const LIVERIES: Record<string, Livery> = {
  // CP orange with the white stripes, 2504 (Alcacer do Sal) and 2514 (Entroncamento) in the 2000s
  orange: {
    title: "CP orange",
    palette: {
      body: c("#dd5527", 0.55), brown: c("#3d2922", 0.6), roofPaint: c("#45302a", 0.75), stripe: c("#efeee9", 0.5),
      door: c("#4a2c24", 0.6), slat: c("#5a3a30", 0.6), beam: c("#dd5527", 0.55),
      plate: { color: "#a8894c", metallic: 0.6, roughness: 0.4 }, white: c("#2b201b", 0.6),
    },
    side: [[Y0, 3.74, "body"], [3.74, CROWN, "roofPaint"]],
    end: [[Y0, SILL, "body"], [SILL, EDGE, "brown"], [EDGE, CROWN, "roofPaint"]],
    stripes: true,
    cabBand: true,
    emblem: false,
    lettering: true,
    number: "2504",
  },
  // the scheme of 1956, as 2501 is kept at Entroncamento
  original: {
    title: "Original",
    palette: {
      body: c("#bec1b9", 0.45), green: c("#5b7148", 0.55), roofPaint: c("#8d918c", 0.7), door: c("#bec1b9", 0.45),
      slat: c("#8a8e89", 0.6), beam: c("#b8352a", 0.55), bronze: { color: "#8a6a3c", metallic: 0.6, roughness: 0.45 },
      plate: c("#b04a2c", 0.5), white: c("#e9dfc4", 0.5),
    },
    side: [[Y0, 1.61, "green"], [1.61, 3.74, "body"], [3.74, CROWN, "roofPaint"]],
    end: [[Y0, 1.61, "green"], [1.61, EDGE, "body"], [EDGE, CROWN, "roofPaint"]],
    stripes: false,
    cabBand: false,
    emblem: true,
    lettering: false,
    number: "2501",
  },
};

export const CP2500_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Livery => LIVERIES[resolveParams(CP2500_PARAMS, v).livery!]!;

/** The game's figures: 72 t, 2,053 kW at the wheels (2,790 hp), 120 km/h. */
export const CP2500_GAME: GameProperties = { weight: 72, power: 2053, maxspeed: 120, accel: null };

// --- the stripes ----------------------------------------------------------------------

/** The stripes lean 45 degrees, `SW` wide across, `PITCH` apart, measured along the unrolled face (u = 0 its middle). */
const SW = 0.4;
const PITCH = 0.9;
const OFF = -0.2;
/** How far the stripes run round the corner onto the side. */
const WRAP = 0.35;

/** Clips a convex ring (u, v) to u0 <= u <= u1, v0 <= v <= v1. */
function clipBox(poly: Ring, u0: number, u1: number, v0: number, v1: number): Ring {
  let out: Ring = poly;
  for (const [axis, lim, keep] of [[0, u0, 1], [0, u1, -1], [1, v0, 1], [1, v1, -1]] as const) {
    const src = out;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const a = src[i]!, b = src[(i + 1) % src.length]!;
      const ina = keep * (a[axis] - lim) >= -1e-9, inb = keep * (b[axis] - lim) >= -1e-9;
      if (ina) out.push(a);
      if (ina !== inb) {
        const t = (lim - a[axis]) / (b[axis] - a[axis]);
        out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      }
    }
    if (out.length < 3) return [];
  }
  return out;
}

/** The white stripes inside u0..u1 of the unrolled face, as convex rings (u to the viewer's right). */
function stripes(u0: number, u1: number): Ring[] {
  const [v0, v1] = STRIPES;
  const out: Ring[] = [];
  for (let k = -8; k <= 8; k++) {
    const a = OFF + k * PITCH;
    // "/" seen from outside: the stripe moves to the viewer's right as it rises
    const q: Ring = [[a, v0], [a + SW, v0], [a + SW + (v1 - v0), v1], [a + (v1 - v0), v1]].map(([u, v]) => [u - (v1 - v0) / 2, v] as Pt);
    const cl = clipBox(q, u0, u1, v0, v1);
    if (cl.length >= 3) out.push(cl);
  }
  return out;
}

// --- the spec ------------------------------------------------------------------------

function spec(l: Livery): LocoSpec {
  const sideItems: SideItem[] = [
    ...(l.cabBand ? [{ kind: "paint", name: "cab window band", x: [DOOR[1] - 0.02, SIDE_END], y: [SILL, 3.74], mat: "brown", mirror: true } as SideItem] : []),
    { kind: "window", name: "cab side window", x: CAB_WIN, y: SCREEN, mat: "rubber", r: 0.06, mirror: true },
    ...(l.cabBand ? [{ kind: "paint", name: "door panel", x: [DOOR[0] + 0.01, DOOR[1] - 0.01], y: [DOOR_Y[0] + 0.01, DOOR_Y[1] - 0.01], mat: "door", layer: 1, mirror: true } as SideItem] : []),
    { kind: "door", name: "cab door", x: DOOR, y: DOOR_Y, rails: true, mirror: true },
    ...ROOM_WIN.map((x, i): SideItem => ({ kind: "window", name: `machine room window ${i + 1}`, x, y: ROOM_WIN_Y, mat: "rubber", r: 0.05, mirror: true })),
    { kind: "grille", name: "grille", x: GRILLE, y: GRILLE_Y, mat: "slat", slats: "h", pitch: 0.07, r: 0.03, mirror: true },
  ];
  if (l.stripes) {
    // round the corners: the face's pattern unrolled past each edge onto the side (u = W + s at the viewer's right)
    for (const e of [-1, 1])
      for (const sd of [-1, 1]) {
        // the viewer's right is -z at the front end (+x), +z at the rear
        const right = sd === -e;
        const rings = right ? stripes(W, W + WRAP) : stripes(-W - WRAP, -W);
        rings.forEach((q, i) => {
          const poly = q.map(([u, v]) => [e * (SIDE_END - (Math.abs(u) - W)), v] as Pt);
          const xs = poly.map(([x]) => x);
          sideItems.push({ kind: "paint", name: `stripe ${e > 0 ? "front" : "rear"} ${i + 1}`, x: [Math.min(...xs), Math.max(...xs)], y: STRIPES, mat: "stripe", poly: ccw(poly), sides: [sd], layer: 1 });
        });
      }
  }
  const endItems: EndItem[] = [
    { kind: "window", name: "windscreen left", z: [-1.1, -0.06], y: SCREEN, wiper: true },
    { kind: "window", name: "windscreen right", z: [0.06, 1.1], y: SCREEN, wiper: true },
    { kind: "window", name: "corner window left", z: [-1.44, -1.17], y: SCREEN },
    { kind: "window", name: "corner window right", z: [1.17, 1.44], y: SCREEN },
    { kind: "paint", name: "sill strip", z: [-1.49, 1.49], y: [SILL - 0.035, SILL], mat: "rim", layer: 2 },
    ...(l.stripes ? stripes(-W + 0.005, W - 0.005).map((q, i): EndItem => ({ kind: "paint", name: `stripe ${i + 1}`, z: [-W, W], y: STRIPES, mat: "stripe", poly: ccw(q), layer: 1 })) : []),
    { kind: "lamp", name: "headlight left", z: [-HEAD.z - 0.01, -HEAD.z + 0.01], y: [HEAD.y - 0.01, HEAD.y + 0.01], r: HEAD.r },
    { kind: "lamp", name: "headlight right", z: [HEAD.z - 0.01, HEAD.z + 0.01], y: [HEAD.y - 0.01, HEAD.y + 0.01], r: HEAD.r },
    { kind: "lamp", name: "tail lamp left", z: [-TAIL.z - 0.01, -TAIL.z + 0.01], y: [TAIL.y - 0.01, TAIL.y + 0.01], r: TAIL.r, mat: "lampRed" },
    { kind: "lamp", name: "tail lamp right", z: [TAIL.z - 0.01, TAIL.z + 0.01], y: [TAIL.y - 0.01, TAIL.y + 0.01], r: TAIL.r, mat: "lampRed" },
    { kind: "plate", name: "number plate", z: [-0.27, 0.27], y: PLATE },
  ];
  if (l.emblem) {
    // the winged emblem: an oval over the plate, a wing to each side tapering out and down
    endItems.push(
      { kind: "paint", name: "emblem", z: [-0.2, 0.2], y: [2.42, 2.8], mat: "bronze", poly: ngon(14, 1, 0, 0, 0).map(([u, v]) => [u * 0.22, 2.63 + v * 0.22] as Pt), layer: 2 },
      { kind: "paint", name: "emblem wing left", z: [-0.72, -0.18], y: [2.66, 2.88], mat: "bronze", poly: [[-0.72, 2.84], [-0.19, 2.66], [-0.19, 2.88], [-0.72, 2.88]], layer: 2 },
      { kind: "paint", name: "emblem wing right", z: [0.18, 0.72], y: [2.66, 2.88], mat: "bronze", poly: [[0.19, 2.66], [0.72, 2.84], [0.72, 2.88], [0.19, 2.88]], layer: 2 },
    );
  }
  return {
    palette: {
      rim: c("#a7aba9", 0.4), underframe: c("#262321", 0.75), bogie: c("#2c2a28", 0.8), steel: c("#4a4d51", 0.5), spring: c("#323436", 0.7),
      wheel: c("#36383b", 0.6), louvre: c("#1d1a19", 0.85), insulator: c("#7a3a2e", 0.45), chrome: { color: "#dfe3e5", metallic: 0.8, roughness: 0.2 },
      ...l.palette,
    },
    y0: Y0,
    tip: TIP,
    hw: HW,
    endPlan,
    corner: "end",
    side: l.side,
    end: l.end,
    roof: "roofPaint",
    buffers: CP2500_HALF,
    beam: N + 0.04,
    bufferY: 1.06,
    bufferHead: "round",
    frame: { y0: 0.78, y1: Y0, half: 6.9, hw: 1.3, mat: "underframe" },
    bogies: [-PIVOT, PIVOT].map((xc) => ({ xc, axles: [-1.5, 1.5], wheelR: 0.65, frameTop: 0.98 })),
    pantograph: { kind: "singleArm", x: PANTO_X, roofY: WALK_TOP, baseY: WALK_TOP + 0.12 },
    sideItems,
    endItems,
    roofItems: [{ name: "roof walk", x: [-4.9, 4.9], w: [0.7, 0.66], y: [CROWN - 0.02, WALK_TOP], mat: "roofPaint" }],
    underItems: [[-1.5, 1.5, 0.5, 0.78, 0.72]],
    number: l.number,
  };
}

const ccw = (q: Ring): Ring => {
  let a = 0;
  for (let i = 0; i < q.length; i++) a += q[i]![0] * q[(i + 1) % q.length]![1] - q[(i + 1) % q.length]![0] * q[i]![1];
  return a > 0 ? q : [...q].reverse();
};

// --- the details the kit does not draw ------------------------------------------------------

/** The headstocks under each face carrying the buffers, in the livery's beam colour. */
function headstocks(m: MeshBuilder): void {
  m.scope("headstocks", () => {
    for (const e of [-1, 1]) {
      const [a, b] = e > 0 ? [N - 0.3, N + 0.04] : [-N - 0.04, -N + 0.3];
      m.scope(e > 0 ? "front" : "rear", () => block(m, "beam", a, b, 0.84, 1.24, -1.45, 1.45));
    }
  });
}

/** The roof headlight on each cab's front edge between its two horns. */
function roofLamps(m: MeshBuilder): void {
  const y = 3.78, r = 0.17;
  m.scope("roof headlights", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front" : "rear", () => {
        const x = e * (N - 0.3);
        const [a, b] = e > 0 ? [x - 0.22, x] : [x, x + 0.22];
        m.sweep("roofPaint", "x", ngon(14, r + 0.03, 0, 0, y + r), a, ngon(14, r + 0.03, 0, 0, y + r), b);
        const [l0, l1] = e > 0 ? [x - 0.01, x + 0.015] : [x - 0.015, x + 0.01];
        m.scope("rim", () => m.sweep("chrome", "x", ngon(14, r + 0.02, 0, 0, y + r), l0, ngon(14, r + 0.02, 0, 0, y + r), l1));
        const [g0, g1] = e > 0 ? [x + 0.01, x + 0.025] : [x - 0.025, x - 0.01];
        m.scope("lens", () => m.sweep("lampHead", "x", ngon(14, r - 0.02, 0, 0, y + r), g0, ngon(14, r - 0.02, 0, 0, y + r), g1));
        m.scope("horns", () => {
          const hy = CROWN + 0.2;
          for (const z of [-0.16, 0.16]) {
            // a trumpet opening toward the cab's end, over the headlight
            const [narrow, wide] = [ngon(8, 0.03, 0, z, hy), ngon(8, 0.07, 0, z, hy)];
            if (e > 0) m.sweep("chrome", "x", narrow, x - 0.5, wide, x - 0.12);
            else m.sweep("chrome", "x", wide, x + 0.12, narrow, x + 0.5);
          }
          block(m, "steel", e > 0 ? x - 0.48 : x + 0.33, e > 0 ? x - 0.33 : x + 0.48, CROWN - 0.04, hy - 0.02, -0.22, 0.22);
        });
      });
  });
}

/** The roof line: a busbar on post insulators between the pantographs, the main breaker in the middle. */
function roofLine(m: MeshBuilder): void {
  const y = WALK_TOP + 0.36;
  m.scope("roof line", () => {
    for (const x of [-3.0, -1.0, 1.0, 3.0]) insulator(m, x, 0.42, WALK_TOP - 0.01, y - 0.02);
    tubeX(m, "copper", 0.02, -(PANTO_X - 0.6), y, 0.42, PANTO_X - 0.6, y, 0.42, 6);
    m.scope("main breaker", () => {
      block(m, "steel", -0.5, 0.5, WALK_TOP - 0.01, WALK_TOP + 0.18, -0.6, -0.1);
      insulator(m, -0.25, -0.35, WALK_TOP + 0.17, y + 0.05);
      insulator(m, 0.25, -0.35, WALK_TOP + 0.17, y + 0.05);
    });
  });
}

/** "CP" on each side between the machine room's front group and the cab door, point symmetric. */
function sideLettering(m: MeshBuilder, sp: ReturnType<typeof shellOf>): void {
  const h = 0.55, y = 1.75, style = { weight: 0.2 };
  const w = wordWidth("CP", h, style);
  m.scope("side lettering", () => {
    for (const sd of [-1, 1])
      m.scope(sd > 0 ? "right" : "left", () => {
        const at = onSide(sp, sd);
        const n: Vec3 = [0, 0, sd];
        const cx = sd * 3.85;
        const tris = letters("CP", sd > 0 ? cx - w / 2 : cx + w / 2, y, h, sd < 0, style);
        m.facets("brown", tris.map(([u, v]) => at(u, v, 0.006)), n);
      });
  });
}

/** The CP 2500 in a livery. */
export function cp2500(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const s = spec(l);
  const m = buildBoxLoco(s);
  const sp = shellOf(s);
  m.scope("body", () => {
    headstocks(m);
    roofLamps(m);
    if (l.lettering) sideLettering(m, sp);
    m.scope("air tanks", () => {
      for (const z of [-0.95, 0.95]) tubeX(m, "underframe", 0.2, -2.0, 0.62, z, 2.0, 0.62, z, 12);
    });
  });
  m.scope("roof equipment", () => roofLine(m));
  return m;
}

/**
 * The distant model: the kit's box locomotive from a coarser profile, the window band round
 * the cab and the cab side windows, the livery's bands (the stripes left out).
 */
export function cp2500Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const s = spec(l);
  const tip: Table = [[Y0, N - 0.07], [1.03, N], [SILL, N], [EDGE, N - 0.16], [3.93, N - 0.42], [CROWN, N - 0.85]];
  const hw: Table = [[Y0, W - 0.04], [1.03, W], [3.72, W], [3.88, W - 0.2], [CROWN, W - 0.85]];
  const side: Band[] = l.side.length > 2 ? [[Y0, 1.61, "green"], [1.61, CROWN, "body"]] : [[Y0, CROWN, "body"]];
  const end: Band[] = l.stripes ? [[Y0, 1.62, "body"], [1.62, SILL, "stripe"], [SILL, CROWN, "brown"]] : [[Y0, 1.61, "green"], [1.61, CROWN, "body"]];
  const ends: EndItem[] = [{ kind: "window", name: "windscreens", z: [-1.44, 1.44], y: SCREEN }];
  const sideItems: SideItem[] = [{ kind: "window", name: "cab windows", x: CAB_WIN, y: SCREEN, mirror: true }];
  return boxLocoLod({ ...s, tip, hw, side, end, endItems: ends, sideItems, roofItems: [] });
}

export const CP2500_DESIGNS: ProceduralDesign[] = [
  {
    id: "proc-vehicle-cp-2500", title: "CP 2500", build: cp2500, buildLod: cp2500Lod, params: CP2500_PARAMS, game: CP2500_GAME,
    catalog: ELECTRIC_LOCO_CATALOG, references: "cp-2500",
  },
];
