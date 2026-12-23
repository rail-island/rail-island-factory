// The Sikorsky S-92 (docs/models/world-aircraft.md), drawn from its photographs
// (assets/sikorsky-s92/SOURCES.md): the wide flat-bellied cabin closing in the rear ramp's
// wedge as one lofted skin (heliSkin.ts), painted by cutting its faces along the exact edges
// of the windscreens, chin windows and stripes; the deep sponsons; the boom over the wedge
// with the swept pylon; the engine housing with the low domed head close above it.
//
// Measured with the cameras of nine photographs solved together from the wheels, windows and
// sponsons (1 to 3 px of 1280) for the published 17.1 m, wheelbase 6.2 m and track 3.18 m.
// `d` is metres behind the nose, y above the ground:
//   nose tip 1.28, windscreen foot d 0.95 y 1.97, head d 1.75 y 2.64; roof 3.1, belly 0.64;
//   side window d 1.42 to 2.5; windows (y 2.1, half width 1.13) at d 4.14 (port door), 4.83,
//   5.5, 6.3, 7.14, 7.83 and 8.73 (rear doors); the starboard door's at d 3.79;
//   sponsons d 4.45 to 10.23, y 0.74 to 1.77, out to 1.95 m; wedge's edge d 12.4, y 2.2;
//   boom's end d 15.9; stabilizer to starboard only, d 14.6, y 2.05, out to 3.3 m;
//   pylon's top y 4.27, d 16.1; tail rotor to starboard at d 16.87, y 4.02, canted 20 degrees;
//   mast d 6.1, blades 4.3, dome 1.3 m wide, its top 4.93; housing 3.6 to 3.68 at the mast;
//   intakes d 5.97, y 3.27; wheels 0.27 and 0.28 m radius.
//
// Axes as the rotor kit's: nose at +X, +Y up, the wheels on y = 0, port is -Z.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { airframePalette } from "./airframeKit.ts";
import { annulus, axleY, body, circle, fan, fanTris, lerp, oval, plate, rod, splitLong, unit, wing, type P2, type Sec, type Station } from "./airframeShapes.ts";
import { area, band, beside, curve, halfSection, letterStrokes, line, materialAt, rounded, shell, skinKit, strip, surface, type Half, type Knots, type Loft, type Poly, type Region } from "./heliSkin.ts";
import { airLod, lodAxleWheel, lodBar } from "./lodAir.ts";
import { LOD_GLASS, lodPolygon } from "./lodKit.ts";
import { axisQuat, blurDisc, lodBlurDisc, spinClip, type DroopNode } from "./propellers.ts";
import { ROTOR_PERIOD, type RotorSpec } from "./rotorKit.ts";

const LENGTH = 17.1;
const { X, onSkin, paint, decals } = /* @__PURE__ */ skinKit(LENGTH);
const MAST_D = 6.1;
const ROTOR_Y = 4.3;
const TAIL_HUB: Vec3 = [LENGTH / 2 - 16.87, 4.02, 0.62];
/** The tail rotor's cant: its disc's top leans to port. */
const CANT = (20 * Math.PI) / 180;
const TAIL_AXIS: Vec3 = [0, 0.3420201433, 0.9396926208];

// --- the shapes ------------------------------------------------------------------------------------

const CABIN: Loft = {
  top: [[0, 1.3], [0.02, 1.4], [0.12, 1.51], [0.42, 1.71], [0.76, 1.88], [0.95, 1.975], [1.1, 2.1], [1.44, 2.41], [1.6, 2.55], [1.77, 2.68], [1.94, 2.8], [2.11, 2.9], [2.45, 3.02], [2.8, 3.08], [3.2, 3.1], [9.2, 3.1], [10.2, 2.88], [11.2, 2.64], [11.7, 2.5], [12.15, 2.33], [12.4, 2.22]],
  bot: [[0, 1.25], [0.02, 1.17], [0.1, 1.06], [0.25, 0.97], [0.45, 0.89], [0.76, 0.82], [1.1, 0.755], [1.5, 0.7], [2.2, 0.655], [3.2, 0.64], [8.6, 0.64], [9.2, 0.7], [9.6, 0.8], [10.2, 0.955], [10.9, 1.19], [11.6, 1.53], [12.2, 1.88], [12.4, 2.06]],
  half: [[0, 0.03], [0.03, 0.22], [0.1, 0.37], [0.25, 0.53], [0.41, 0.64], [0.7, 0.8], [1.0, 0.91], [1.3, 0.985], [1.7, 1.045], [2.2, 1.09], [2.8, 1.13], [9.4, 1.13], [11.0, 1.08], [12.0, 1.02], [12.25, 0.96], [12.4, 0.84]],
  waist: [[0, 1.28], [0.5, 1.28], [1.2, 1.4], [2.2, 1.7], [9.2, 1.7], [11.2, 2.0], [12.4, 2.15]],
  square: [[0, 2], [0.5, 2.3], [1.0, 2.8], [1.9, 3.5], [3.0, 4.2], [11.6, 4.6], [12.4, 3.5]],
};
const STATIONS = [0.01, 0.05, 0.14, 0.32, 0.56, 0.95, 1.4, 1.85, 2.15, 2.6, 3.2, 9.2, 10.0, 11.0, 11.8, 12.2, 12.38];
/** Section points from the crown's centre line to the keel's. */
const SIDES = 12;

const BOOM: Loft = {
  top: [[9.2, 3.02], [10.5, 2.94], [11.2, 2.88], [12.6, 2.77], [13.6, 2.66], [14.7, 2.55], [15.5, 2.5], [15.75, 2.4], [15.9, 2.2]],
  bot: [[9.2, 2.3], [11.0, 2.05], [12.2, 1.82], [13.3, 1.785], [15.1, 1.77], [15.45, 1.84], [15.75, 1.96], [15.9, 2.1]],
  half: [[9.2, 0.72], [11.0, 0.62], [12.4, 0.54], [13.5, 0.47], [14.7, 0.38], [15.5, 0.34], [15.75, 0.26], [15.9, 0.1]],
  waist: [[9.2, 2.6], [12.4, 2.25], [15.9, 2.15]],
  square: [[9.2, 3], [15.9, 2.8]],
};
const BOOM_STATIONS = [9.6, 11.2, 12.6, 14.7, 15.5, 15.75, 15.88];
const BOOM_SIDES = 8;

const cabinZ = /* @__PURE__ */ surface(CABIN, STATIONS, SIDES);
const boomZ = /* @__PURE__ */ surface(BOOM, BOOM_STATIONS, BOOM_SIDES);
const onCabin = /* @__PURE__ */ decals(CABIN, STATIONS, SIDES, cabinZ);
const onBoom = /* @__PURE__ */ decals(BOOM, BOOM_STATIONS, BOOM_SIDES, boomZ);

/** The sponsons: top and bottom edge of the outer face, and how far out it stands (its nose is round in plan). */
const SPONSON = {
  top: [[4.42, 1.3], [4.5, 1.39], [4.75, 1.52], [5.15, 1.63], [5.5, 1.71], [6.2, 1.77], [6.85, 1.77], [7.5, 1.69], [8.2, 1.59], [8.9, 1.46], [9.55, 1.28], [10.1, 1.1], [10.23, 1.04]],
  bot: [[4.42, 1.06], [4.5, 1.01], [4.75, 0.97], [5.15, 0.925], [5.85, 0.87], [7.2, 0.79], [8.2, 0.74], [8.9, 0.74], [9.55, 0.84], [10.1, 0.96], [10.23, 1.0]],
  out: [[4.42, 1.2], [4.5, 1.4], [4.62, 1.57], [4.85, 1.75], [5.15, 1.87], [5.5, 1.93], [5.9, 1.95], [10.23, 1.95]],
} satisfies Record<string, Knots>;
const SPONSON_AT = [4.42, 4.5, 4.65, 4.9, 5.25, 5.8, 6.5, 7.5, 8.3, 9.0, 9.6, 10.23];
/** A sponson's section (z, y) from its top at the cabin's side round to its foot there. */
function sponsonSection(d: number): P2[] {
  const [t, b, z] = [curve(SPONSON.top, d), curve(SPONSON.bot, d), curve(SPONSON.out, d)];
  const r = Math.min(0.09, (t - b) * 0.3);
  return [[0.65, t], [z - r, t], [z, t - r], [z, b + r], [z - r, b], [0.65, b]];
}

// --- the glazing and the openings --------------------------------------------------------------------

const above = (y: number): Half => [0, 1, 0, y];
const below = (y: number): Half => [0, -1, 0, -y];
const outside = (z: number): Half => [0, 0, 1, z];
const ahead = (d: number): Half => [-1, 0, 0, -d];
/** The windscreens' raked outer edge, (d, y). */
const SCREEN_EDGE: readonly [P2, P2] = [[1.29, 1.84], [1.81, 2.64]];
const PANES: Region[] = [
  // the two windscreens either side of the centre post, their feet falling a little outward
  { mat: "glass", d0: 0.85, d1: 1.9, halves: [outside(0.06), [0, 1, 0.17, 2.005], below(2.635), beside(SCREEN_EDGE[0], SCREEN_EDGE[1], true, 0)] },
  // the panes in the roof's corners over them
  { mat: "glass", d0: 1.6, d1: 2.4, halves: [outside(0.38), above(2.71), ahead(2.38)] },
  // the chin windows, above and below their bar
  area("glass", [[0.38, 1.335], [0.48, 1.52], [0.85, 1.74], [1.1, 1.7], [1.17, 1.57], [1.11, 1.335]]),
  area("glass", [[0.375, 1.31], [1.1, 1.31], [1.25, 0.99], [1.18, 0.88], [0.95, 0.83], [0.64, 0.91], [0.41, 1.12]]),
  area("seam", [[0.37, 1.305], [1.12, 1.305], [1.12, 1.34], [0.37, 1.34]]),
];
/** The pilots' side windows. */
const SIDE_WINDOW: P2[] = [[1.47, 1.82], [2.45, 1.77], [2.43, 2.57], [1.94, 2.57]];
const rect = (d: number, y: number, w: number, h: number): P2[] => [[d - w / 2, y - h / 2], [d + w / 2, y - h / 2], [d + w / 2, y + h / 2], [d - w / 2, y + h / 2]];
const WINDOWS = [4.83, 5.5, 6.3, 7.14, 7.83] as const;
const DOOR_WINDOW = 4.14;
const REAR_WINDOW = 8.73;
const WINDOW_Y = 2.1;
/** The big door is to starboard, the small one to port, a rear exit on both sides. */
const PORT_DOOR = rect(4.15, 2.165, 0.8, 1.03);
const REAR_DOOR = rect(8.74, 2.11, 0.78, 1.02);
const BIG_DOOR = rect(3.78, 1.83, 1.4, 2.0);

/** The flat ring `width` wide centred on a quad's edge, its corners rounded by `r`. */
function ring(q: P2[], width: number, r = 0.1, n = 2): P2[][] {
  const [outer, inner] = [rounded(q, r + width / 2, -width / 2, n), rounded(q, r, width / 2, n)];
  return outer.map((o, i) => { const j = (i + 1) % outer.length; return [o, outer[j]!, inner[j]!, inner[i]!]; });
}

function drawPane(m: MeshBuilder, q: P2[], rim: string, side: number, width = 0.05): void {
  onCabin(m, rim, [rounded(q, 0.1 + width / 2, -width / 2, 2)], side, 0.009);
  onCabin(m, "glass", [rounded(q, 0.1, width / 2, 2)], side, 0.015);
}

// --- lettering -----------------------------------------------------------------------------------------

interface Letters { text: string; mat: string; on: "cabin" | "boom" | "sponson" | "cowl"; d0: number; d1: number; y: number; h: number; bar?: number }

/** The engine cowls: their axis, stations (d, radius), and the black intake ring ahead. */
const COWL = { z: 0.84, y: 3.26 };
const COWL_AT = [[6.42, 0.35], [6.65, 0.385], [7.4, 0.385], [7.85, 0.345], [8.15, 0.325]] as const;

/** Lettering on both sides from d0 to d1, read from the nose aft to port and from the tail forward to starboard. */
function lettering(m: MeshBuilder, l: Letters): void {
  const n = [...l.text].length;
  const [w, gap] = [((l.d1 - l.d0) / (n * 1.24 - 0.24)), ((l.d1 - l.d0) / (n * 1.24 - 0.24)) * 0.24];
  const strokes = letterStrokes(l.text, l.h, w, gap, l.h * (l.bar ?? 0.17));
  for (const side of [-1, 1]) {
    const at = ([u, v]: P2): P2 => [side < 0 ? l.d0 + u : l.d1 - u, l.y + v];
    const placed = strokes.map((q) => q.map(at));
    if (l.on === "cabin" || l.on === "boom") (l.on === "cabin" ? onCabin : onBoom)(m, l.mat, placed, side, 0.012);
    else if (l.on === "sponson") m.facets(l.mat, placed.flatMap((q) => fanTris(q.map(([d, y]): Vec3 => [X(d), y, side * (curve(SPONSON.out, d) + 0.01)]))), [0, 0, side]);
    else {
      const flat = splitLong(placed.flatMap((q) => fanTris(q.map(([d, y]): Vec3 => [d, y, 0])).map(([d, y]): P2 => [d, y])), 0.16);
      const z = (d: number, y: number): number => { const r = line(COWL_AT, d) + 0.012; return COWL.z + Math.sqrt(Math.max(0, r * r - (y - COWL.y) ** 2)); };
      m.facets(l.mat, flat.map(([d, y]): Vec3 => [X(d), y, side * z(d, y)]), [0, 0, side]);
    }
  }
}

// --- the liveries ---------------------------------------------------------------------------------------

interface Paint {
  cabin: Region[]; cabinBase: string;
  boom: Region[]; boomBase: string;
  fin: Region[]; finBase: string;
  housing: string; sponson: string; stab: string;
  /** The rims of the doors and of the pilots' side windows. */
  door: string; pilot: string;
  letters: Letters[];
  rescue: boolean;
}

/** The band between a line through `pts` moved off it by a and by b (metres aft), as regions. */
function slanted(mat: string, pts: P2[], a: number, b: number): Region[] {
  return pts.slice(1).map((q, i) => { const p = pts[i]!; return area(mat, [[p[0] + a, p[1]], [q[0] + a, q[1]], [q[0] + b, q[1]], [p[0] + b, p[1]]]); });
}
/** The belly's three chevrons, pointing forward. */
const CHEVRONS = (mat: string): Region[] => [5.0, 6.15, 7.3].map((d): Region => ({ mat, d0: d, d1: d + 1.05, halves: [[1, 0, -0.5, d], [-1, 0, 0.5, -(d + 0.62)], [0, 0, -1, -0.78], below(0.75)] }));

/** V8-GAS of Brunei Shell Petroleum: yellow over white with a red stripe, black and white lines under the black housing. */
function offshore(): Paint {
  const [yellow, black, red] = ["s92Yellow", "s92Black", "s92Red"];
  // the red stripe's edges: up from the chin window to the door, then level along the windows
  const up: Knots = [[1.0, 1.13], [1.8, 1.33], [2.7, 1.54], [3.72, 1.73], [4.54, 1.84], [5.3, 1.91], [6.34, 1.975], [8.72, 2.0], [12.4, 2.08]];
  const low: Knots = [[1.0, 0.98], [1.8, 1.19], [2.7, 1.41], [3.72, 1.6], [4.54, 1.72], [5.3, 1.81], [6.34, 1.9], [8.72, 1.94], [12.4, 2.03]];
  const ds = up.map((k) => k[0]);
  const at = (k: Knots, off = 0) => (d: number): number => line(k, d) + off;
  const flat = (y: number) => (): number => y;
  // the lines under the roof run round over the windscreens
  const roof = [1.5, 2.2, 9.3];
  const rise: Knots = [[1.5, 0], [2.2, 0], [2.6, 0.02]];
  const over = (y: number) => (d: number): number => y + line(rise, d);
  return {
    cabinBase: "white",
    cabin: [
      { mat: "white", d0: 1.75, d1: 2.02, halves: [[0, 0, -1, -0.5], above(2.72), ahead(2.0)] },
      ...band(black, [1.5, 2.45, 9.3], flat(3.3), over(2.82)),
      ...band("white", roof, over(2.82), over(2.71)),
      ...band(black, roof, over(2.71), over(2.655)),
      ...band(black, [9.3, 12.4], flat(3.3), (d) => lerp(2.655, 2.58, (d - 9.3) / 3.1)),
      ...band(red, ds, at(up), at(low)), ...band("white", ds, at(up, 0.03), at(up)),
      ...band(yellow, ds, flat(2.8), at(up, 0.03)),
      area(yellow, [[-0.1, 1.05], [1.0, 1.08], [1.0, 2.8], [-0.1, 2.8]]),
      area(red, [[-0.1, 0.89], [1.0, 0.89], [1.0, 1.08], [-0.1, 1.05]]),
      ...CHEVRONS(red),
    ],
    boomBase: "white",
    boom: [
      area(black, [[9, 2.66], [13.2, 2.71], [13.2, 3.2], [9, 3.2]]),
      ...band(yellow, [9, 16], flat(3.2), flat(2.15)),
      ...band(red, [9, 15.72], flat(2.095), flat(2.045)),
    ],
    finBase: yellow,
    fin: [area("white", [[14.9, 3.0], [17.2, 3.42], [17.2, 3.57], [14.9, 3.15]]), area(black, [[14.9, 2.88], [17.2, 3.3], [17.2, 3.42], [14.9, 3.0]])],
    housing: black, sponson: "white", stab: yellow, door: "s92Grey", pilot: "s92Grey", rescue: false,
    letters: [
      { text: "V8-GAS", mat: "white", on: "cowl", d0: 6.62, d1: 7.98, y: 3.25, h: 0.27 },
      { text: "BRUNEI", mat: red, on: "sponson", d0: 6.3, d1: 6.95, y: 1.06, h: 0.13, bar: 0.22 },
    ],
  };
}

/** G-MCGK of HM Coastguard: white, the nose and the tail cone red behind slanted white and blue bands. */
function rescue(): Paint {
  const [red, blue] = ["s92Red", "s92Blue"];
  const front: P2[] = [[2.82, 3.3], [2.82, 2.9], [2.93, 1.85], [3.45, 0.75], [3.5, 0.5]];
  const rear: P2[] = [[9.2, 3.3], [9.33, 2.85], [10.45, 0.95], [10.6, 0.7]];
  const tail: P2[] = [[13.55, 3.1], [14.5, 1.7]];
  return {
    cabinBase: "white",
    cabin: [
      ...slanted(blue, front, -0.05, 0.05), ...slanted("white", front, -0.12, -0.05), ...slanted(red, front, -4, -0.12),
      ...slanted(blue, rear, -0.05, 0.05), ...slanted("white", rear, 0.05, 0.12), ...slanted(red, rear, 0.12, 5),
      ...CHEVRONS(red),
    ],
    boomBase: red,
    boom: [...slanted("white", tail, -0.12, -0.05), ...slanted(blue, tail, -0.05, 0.05), ...slanted("white", tail, 0.05, 4), ...slanted("white", rear, -2, 0.12)],
    finBase: "white", fin: [],
    housing: "white", sponson: "white", stab: red, door: "s92Grey", pilot: "s92Black", rescue: true,
    letters: [
      { text: "G-MCGK", mat: "white", on: "cabin", d0: 1.35, d1: 2.76, y: 1.15, h: 0.3, bar: 0.18 },
      { text: "HM COASTGUARD", mat: "s92Black", on: "sponson", d0: 5.12, d1: 8.09, y: 1.04, h: 0.3, bar: 0.18 },
      { text: "COASTGUARD", mat: "white", on: "cabin", d0: 10.33, d1: 11.98, y: 2.13, h: 0.19, bar: 0.15 },
      { text: "RESCUE", mat: "white", on: "cabin", d0: 10.68, d1: 11.63, y: 1.82, h: 0.19, bar: 0.15 },
    ],
  };
}

const livery = (s: RotorSpec): Paint => (s.schemeKey === "rescue" ? rescue() : offshore());

const palette = (s: RotorSpec): Record<string, MaterialSpec> => {
  const p = airframePalette({ scheme: s.scheme, schemeKey: s.schemeKey } as never);
  // the colours of the photographed helicopters
  const own: Record<string, MaterialSpec> = s.schemeKey === "rescue"
    ? { s92Red: { color: "#c41f2d", roughness: 0.4 }, s92Blue: { color: "#22489c", roughness: 0.4 }, tipPaint: { color: "#eaa91f", roughness: 0.45 } }
    : { s92Red: { color: "#c22031", roughness: 0.4 }, s92Yellow: { color: "#edc51c", roughness: 0.4 }, shell: { color: "#f6c31c", roughness: 0.45 }, tipPaint: { color: "#d98a22", roughness: 0.45 } };
  return {
    ...p, ...own, glass: { ...p.glass!, color: "#2b3640" }, s92Black: { color: "#25272c", roughness: 0.4 }, s92Grey: { color: "#a4aab0", roughness: 0.5 },
    seam: { color: "#868c92", roughness: 0.6 }, rim: { color: "#1d1f22", roughness: 0.5 }, walkway: { color: "#33363a", roughness: 0.8 },
    scoop: { color: "#1a1b1d", roughness: 0.6 }, duct: { color: "#3a3c40", metallic: 0.2, roughness: 0.6 },
    head: { color: "#34373b", metallic: 0.2, roughness: 0.5 }, bladeRed: { color: "#dc4a3f", roughness: 0.45 }, bladeUnder: { color: "#25262a", roughness: 0.5 }, bladeTail: { color: "#cfd2d3", roughness: 0.45 },
    beacon: { color: "#c3202a", roughness: 0.35 }, landingLight: { color: "#eef0ea", roughness: 0.3 },
  };
};

// --- the housing and the engines ---------------------------------------------------------------------------

/** The gearbox housing on the roof: d, top, half width. */
const HOUSING = [[2.72, 3.12, 0.4], [3.05, 3.28, 0.6], [3.6, 3.41, 0.67], [4.8, 3.56, 0.7], [6.8, 3.62, 0.62], [7.2, 3.68, 0.52], [8.0, 3.67, 0.48], [8.7, 3.5, 0.46], [10.5, 2.98, 0.4], [11.0, 2.84, 0.32]] as const;
const housingSection = ([, t, w]: readonly [number, number, number]): P2[] => [[0, t], [w * 0.55, t - 0.015], [w * 0.82, t - 0.075], [w * 0.97, t - 0.2], [w * 1.04, Math.min(3.0, t - 0.3)], [w * 1.06, 2.7]];

/** One engine: the intake's round fairing, the black intake ring, the cowl and the exhaust, cut open obliquely to the outside. */
function drawEngine(m: MeshBuilder, lv: Paint, side: number): void {
  const n = 12;
  const at = (d: number, r: number, z = COWL.z): Station => ({ a: X(d), sec: circle(n, side * z, COWL.y, r) });
  const nose = [at(6.2, 0.2, 0.73), at(5.78, 0.2, 0.73), at(5.62, 0.165, 0.73), at(5.52, 0.09, 0.73)];
  body(m, "scoop", "x", nose);
  fan(m, "scoop", "x", nose[3]!.sec, nose[3]!.a, 1, [X(5.49), COWL.y, side * 0.73]);
  const lip = at(5.97, 0.325);
  body(m, "scoop", "x", [at(6.44, 0.335), at(6.02, 0.34), lip]);
  annulus(m, "scoop", "x", lip.sec, at(5.97, 0.28).sec, lip.a, 1);
  const deep = at(6.12, 0.26);
  const pts: Vec3[] = [];
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    const [a, b] = [at(5.97, 0.28).sec[k]!, at(5.97, 0.28).sec[j]!];
    const [c, e] = [deep.sec[j]!, deep.sec[k]!];
    m.facets("duct", [[lip.a, a[1], a[0]], [lip.a, b[1], b[0]], [deep.a, c[1], c[0]], [lip.a, a[1], a[0]], [deep.a, c[1], c[0]], [deep.a, e[1], e[0]]], [0, COWL.y - a[1], side * COWL.z - a[0]]);
    pts.push([deep.a, e[1], e[0]], [deep.a, c[1], c[0]], [deep.a, COWL.y, side * COWL.z]);
  }
  m.facets("duct", pts, [1, 0, 0]);
  const cowl = COWL_AT.map(([d, r]) => at(d, r)).reverse();
  body(m, lv.housing, "x", cowl);
  annulus(m, lv.housing, "x", cowl[cowl.length - 1]!.sec, at(6.42, 0.33).sec, X(6.42), 1);
  annulus(m, "scoop", "x", at(8.15, 0.33).sec, at(8.15, 0.3).sec, X(8.15), -1);
  // the exhaust: an oval pipe whose outer wall ends at the cowl and whose inner wall runs aft and down to a beak
  const rows = 3;
  const wall = (k: number, i: number, r: number): Vec3 => {
    const t = ((k + 0.5) / n) * 2 * Math.PI;
    const [c, s] = [Math.cos(t), Math.sin(t)];
    const inboard = (1 - c) / 2;
    const u = i / rows;
    const long = 0.07 + 1.95 * Math.pow(inboard, 0.8) * (1 - 0.18 * Math.max(0, s));
    const v = (u * long) / 2.07;
    return [X(8.12 + u * long), COWL.y + s * (r + 0.02 + 0.05 * Math.min(1, 3 * v)) * (1 - 0.72 * v * v) - 0.24 * v * v, side * (COWL.z + c * r * (1 - 0.35 * v))];
  };
  for (let k = 0; k < n; k++) for (let i = 0; i < rows; i++) {
    const [a, b, c, e] = [wall(k, i, 0.38), wall(k + 1, i, 0.38), wall(k + 1, i + 1, 0.38), wall(k, i + 1, 0.38)];
    const mid: Vec3 = [0, (a[1] + b[1] + c[1] + e[1]) / 4 - COWL.y + 0.1, (a[2] + b[2] + c[2] + e[2]) / 4 - side * COWL.z];
    m.facets("scoop", [a, b, c, a, c, e], mid);
    const [f, g, h, l] = [wall(k, i, 0.35), wall(k + 1, i, 0.35), wall(k + 1, i + 1, 0.35), wall(k, i + 1, 0.35)];
    m.facets("duct", [f, g, h, f, h, l], [-mid[0], -mid[1], -mid[2]]);
    if (i === rows - 1) m.facets("scoop", [e, c, h, e, h, l], [-1, 0, side]);
    if (i === 0) m.facets("scoop", [a, b, g, a, g, f], [1, 0, 0]);
  }
  const face = Array.from({ length: n }, (_, k) => wall(k, 0, 0.35)).map(([, y, z]): Vec3 => [X(8.2), y, z]);
  m.facets("rim", face.flatMap((p, k) => [p, face[(k + 1) % n]!, [X(8.2), COWL.y, side * COWL.z] as Vec3]), [-1, 0, 0]);
}

// --- the tail ------------------------------------------------------------------------------------------------

/** The pylon's rings: height, leading and trailing edge (d), thickness. */
const FIN = [[2.2, 14.38, 15.72, 0.5], [2.55, 14.7, 15.86, 0.46], [3.0, 15.08, 16.12, 0.42], [3.34, 15.36, 16.41, 0.39], [3.43, 15.44, 16.76, 0.38], [3.68, 15.65, 16.95, 0.37], [3.98, 15.89, 17.06, 0.36], [4.2, 16.07, 16.95, 0.34], [4.27, 16.17, 16.78, 0.26]] as const;

function drawFin(m: MeshBuilder, lv: Paint): void {
  const prof: P2[] = [[0, 0], [0.05, 0.28], [0.2, 0.47], [0.5, 0.5], [0.9, 0.38], [1, 0.2]];
  const p = (r: (typeof FIN)[number], [f, t]: P2): Vec3 => [lerp(r[1], r[2], f), r[0], t * r[3]];
  for (const side of [-1, 1]) {
    const polys: Poly[] = [];
    for (let i = 0; i + 1 < FIN.length; i++) for (let k = 0; k + 1 < prof.length; k++) polys.push([p(FIN[i]!, prof[k]!), p(FIN[i]!, prof[k + 1]!), p(FIN[i + 1]!, prof[k + 1]!), p(FIN[i + 1]!, prof[k]!)]);
    paint(m, lv.fin, lv.finBase, polys, side, ([, , z]) => [z < 0.05 ? -0.3 : 0, 0, 1]);
  }
  const q = (r: (typeof FIN)[number], s: number): Vec3 => [r[2], r[0], s * 0.2 * r[3]];
  for (let i = 0; i + 1 < FIN.length; i++) paint(m, lv.fin, lv.finBase, [[q(FIN[i]!, -1), q(FIN[i]!, 1), q(FIN[i + 1]!, 1), q(FIN[i + 1]!, -1)]], 1, () => [1, 0, 0]);
  const top = FIN[FIN.length - 1]!;
  const rim = [...prof, ...prof.slice(1).reverse().map(([f, t]): P2 => [f, -t])];
  paint(m, [], lv.finBase, [rim.map((f) => p(top, f))], 1, () => [0, 1, 0]);
}

/** The stabilizer, to starboard only: from the boom to the tip. */
const STAB = [{ s: 0.2, lead: X(14.55), chord: 1.12, thick: 0.13, mid: 2.05 }, { s: 3.2, lead: X(15.28), chord: 0.62, thick: 0.07, mid: 2.05 }, { s: 3.31, lead: X(15.42), chord: 0.44, thick: 0.03, mid: 2.05 }];

// --- the undercarriage -----------------------------------------------------------------------------------------

const NOSE = { d: 2.28, r: 0.27, z: 0.17, w: 0.15 };
const MAIN = { d: 8.48, r: 0.285, z: 1.59, off: 0.17, w: 0.17 };

/** A tyre with rounded shoulders and a dished white hub on an axle across the helicopter. */
function tyre(m: MeshBuilder, d: number, z: number, r: number, w: number): void {
  const n = 12;
  const y = axleY(0, r, n);
  const round = (rr: number): Sec => ngon(n, rr, Math.PI / n, X(d), y) as Sec;
  body(m, "tyre", "z", ([[-w / 2, r * 0.86], [-w * 0.28, r], [w * 0.28, r], [w / 2, r * 0.86]] as const).map(([a, rr]): Station => ({ a: z + a, sec: round(rr) })));
  for (const s of [-1, 1]) {
    const a = z + (s * w) / 2;
    annulus(m, "tyre", "z", round(r * 0.86), round(r * 0.56), a, s);
    fan(m, "alloy", "z", round(r * 0.56), a, s, [X(d), y, a - s * w * 0.2]);
    fan(m, "steel", "z", circle(6, X(d), y, r * 0.2), a - s * w * 0.1, s, [X(d), y, a + s * 0.01]);
  }
}

/** One leg: the cylinder and piston, the axle between its two wheels, the scissors behind, a drag brace ahead. */
function drawLeg(m: MeshBuilder, d: number, z: number, r: number, off: number, w: number, top: number): void {
  const y = axleY(0, r, 12);
  const at = (dd: number, yy: number, zz = 0): Vec3 => [X(dd), yy, z + zz];
  for (const s of [-1, 1]) tyre(m, d, z + s * off, r, w);
  rod(m, "steel", at(d, y, -off), at(d, y, off), 0.042, 6);
  rod(m, "metalGrey", at(d, y - 0.05), at(d, 0.56), 0.042, 6);
  rod(m, "alloy", at(d, 0.54), at(d, top), 0.068, 6);
  rod(m, "steel", at(d, 0.525), at(d, 0.565), 0.085, 6);
  rod(m, "steel", at(d + 0.05, 0.62), at(d + 0.17, 0.47), 0.02, 4);
  rod(m, "steel", at(d + 0.17, 0.48), at(d + 0.04, 0.33), 0.02, 4);
  rod(m, "alloy", at(d - 0.03, 0.62), at(d - 0.42, top), 0.034, 4);
}

function drawGear(m: MeshBuilder, lv: Paint): void {
  m.scope("nose gear", () => {
    drawLeg(m, NOSE.d, 0, NOSE.r, NOSE.z, NOSE.w, 0.78);
    // the bay's doors, hanging either side of the leg
    for (const s of [-1, 1]) plate(m, lv.rescue ? "s92Red" : "white", [X(2.42), 0.68, s * 0.2], [-1, 0, 0], [0, -1, 0.12 * s], [[0, 0], [0.34, 0], [0.3, 0.1], [0.08, 0.15]], 0.02);
  });
  for (const side of [-1, 1]) m.scope(side > 0 ? "right main gear" : "left main gear", () => {
    drawLeg(m, MAIN.d, side * MAIN.z, MAIN.r, MAIN.off, MAIN.w, 0.85);
    plate(m, "white", [X(8.15), 0.76, side * (MAIN.z + 0.27)], [-1, 0, 0], [0, -1, 0.1 * side], [[0, 0], [0.62, 0], [0.56, 0.17], [0.08, 0.17]], 0.02);
  });
}

// --- the helicopter -------------------------------------------------------------------------------------------------

/** A painted loft of half shells on both sides, closed at both ends. */
function drawLoft(m: MeshBuilder, l: Loft, ds: readonly number[], n: number, regions: readonly Region[], base: string, nose: Vec3, tail: Vec3): void {
  const st = ds.map((d) => ({ d, sec: halfSection(l, d, n) }));
  const cap = (s: { d: number; sec: P2[] }, tip: Vec3): Poly[] => s.sec.slice(1).map((q, k): Poly => [[s.d, s.sec[k]![1], s.sec[k]![0]], [s.d, q[1], q[0]], tip]);
  for (const side of [-1, 1]) {
    paint(m, regions, base, shell(st), side, ([d, y, z]) => [d < 0.8 ? -0.6 : 0, y - curve(l.waist, d), z]);
    paint(m, regions, base, cap(st[0]!, nose), side, () => [-1, 0, 0]);
    paint(m, regions, base, cap(st[st.length - 1]!, tail), side, () => [1, 0, 0]);
  }
}

function drawSponsons(m: MeshBuilder, lv: Paint): void {
  const st = SPONSON_AT.map((d) => ({ d, sec: sponsonSection(d) }));
  const [first, last] = [st[0]!, st[st.length - 1]!];
  // the black walkway along the top
  const walk: Region = { mat: "walkway", d0: 5.2, d1: 6.95, halves: [[1, 0, 0, 5.2], [-1, 0, 0, -6.95], outside(1.17), [0, 0, -1, -1.8], above(1.55)] };
  const flat = (s: { d: number; sec: P2[] }): Poly => s.sec.map(([z, y]): Vec3 => [s.d, y, z]);
  for (const side of [-1, 1]) {
    paint(m, [walk], lv.sponson, shell(st), side, ([d, y, z]) => [d < 5 ? -0.3 : 0, y - (curve(SPONSON.top, d) + curve(SPONSON.bot, d)) / 2, (z - 1.5) * 0.6]);
    paint(m, [], lv.sponson, [flat(first)], side, () => [-1, 0, 0]);
    paint(m, [], lv.sponson, [flat(last)], side, () => [1, 0, 0]);
    // the joint between the tank and the gear bay, the bay's opening underneath
    const zo = side * (1.95 + 0.008);
    m.facets("rim", fanTris([[8.125, 0.8], [8.155, 0.8], [8.155, 1.52], [8.125, 1.52]].map(([d, y]): Vec3 => [X(d!), y!, zo])), [0, 0, side]);
    const under = (d: number): number => curve(SPONSON.bot, d) - 0.012;
    m.facets("rim", fanTris([[7.95, 1.36], [8.72, 1.36], [8.72, 1.8], [7.95, 1.8]].map(([d, z]): Vec3 => [X(d!), Math.min(under(7.95), under(8.72)) - 0.02, side * z!])), [0, -1, 0]);
  }
}

/** Builds the S-92; the rotors' parts, pivots' order and clips are the rotor kit's. */
export function s92(s: RotorSpec): MeshBuilder {
  const m = new MeshBuilder(palette(s));
  const lv = livery(s);
  m.part("airframe", [0, 0, 0], () => {
    m.scope("fuselage", () => {
      // the rear ramp's joints: its hinge across the belly and its sides under the wedge
      const ramp: Region[] = [
        { mat: "seam", d0: 9.33, d1: 9.37, halves: [[1, 0, 0, 9.33], [-1, 0, 0, -9.37], below(0.95)] },
        { mat: "seam", d0: 9.37, d1: 12.3, halves: [[1, 0, 0, 9.37], outside(0.83), [0, 0, -1, -0.86], below(2.1), [0.45, -1, 0, 3.12]] },
      ];
      const pilot = area("glass", SIDE_WINDOW);
      m.scope("skin", () => drawLoft(m, CABIN, STATIONS, SIDES, [...PANES, pilot, ...ramp, ...lv.cabin], lv.cabinBase, [-0.005, 1.285, 0], [12.4, 2.14, 0]));
      m.scope("boom", () => drawLoft(m, BOOM, BOOM_STATIONS, BOOM_SIDES, lv.boom, lv.boomBase, [9.59, 2.6, 0], [15.92, 2.14, 0]));
      m.scope("cabin windows", () => {
        for (const side of [-1, 1]) {
          onCabin(m, "rim", ring(SIDE_WINDOW, 0.06, 0.06), side, 0.012);
          onCabin(m, lv.pilot, ring(SIDE_WINDOW.map(([d, y]): P2 => [d + (d > 2 ? 0.05 : -0.055), y + (y > 2 ? 0.05 : -0.05)]), 0.04, 0.1), side, 0.012);
          for (const d of WINDOWS) drawPane(m, rect(d, WINDOW_Y, 0.42, 0.5), "rim", side);
          drawPane(m, rect(REAR_WINDOW, WINDOW_Y - 0.03, 0.38, 0.5), "rim", side);
        }
        if (lv.rescue) drawBubble(m);
        else drawPane(m, rect(DOOR_WINDOW, WINDOW_Y, 0.38, 0.5), "rim", -1);
        drawPane(m, lv.rescue ? rect(3.79, 2.12, 0.56, 0.7) : rect(3.79, 2.13, 0.42, 0.5), "rim", 1);
      });
      m.scope("doors", () => {
        onCabin(m, lv.door, ring(PORT_DOOR, 0.04, 0.09, 1), -1, 0.011);
        onCabin(m, "seam", ring(BIG_DOOR, 0.03, 0.05, 1), 1, 0.011);
        onCabin(m, "seam", strip([[3.12, 1.62], [4.44, 1.62]], 0.02), 1, 0.012);
        rod(m, "seam", onSkin(cabinZ, 3.0, 2.83, 1, 0.02), onSkin(cabinZ, 5.75, 2.83, 1, 0.02), 0.025, 4); // the sliding door's rail
        for (const side of [-1, 1]) onCabin(m, lv.door, ring(REAR_DOOR, 0.04, 0.09, 1), side, 0.011);
      });
      m.scope("letters", () => {
        for (const l of lv.letters) lettering(m, l);
        if (!lv.rescue) {
          // the registration's last letters over the windscreens, the shell on the sponsons
          for (const q of letterStrokes("AS", 0.16, 0.13, 0.12, 0.028)) m.facets("s92Black", fanTris(q.map(([u, v]): Vec3 => { const d = 1.81 + v * 0.95; return [X(d), curve(CABIN.top, d) + 0.015, 0.19 - u]; })), [0.5, 1, 0]);
          for (const side of [-1, 1]) {
            const z = side * (1.95 + 0.01);
            const fans = (r: number, off: number): Vec3[] => fanTris([[0.32, -0.5], [0.42, -0.3], [0.52, 0], [0.42, 0.36], [0.2, 0.55], [-0.2, 0.55], [-0.42, 0.36], [-0.52, 0], [-0.42, -0.3], [-0.32, -0.5]].map(([a, b]): Vec3 => [X(7.33) + a! * r, 1.22 + b! * r, z + side * off]));
            m.facets("s92Red", fans(0.4, 0), [0, 0, side]);
            m.facets("shell", fans(0.345, 0.006), [0, 0, side]);
            for (const t of [-0.5, 0, 0.5]) m.facets("s92Red", fanTris([[t * 0.12 - 0.006, -0.12], [t * 0.12 + 0.006, -0.12], [t * 0.42 + 0.006, 0.16 - Math.abs(t) * 0.08], [t * 0.42 - 0.006, 0.16 - Math.abs(t) * 0.08]].map(([a, b]): Vec3 => [X(7.33) + a!, 1.22 + b!, z + side * 0.012])), [0, 0, side]);
          }
        }
      });
      m.scope("sponsons", () => drawSponsons(m, lv));
      m.scope("engine housing", () => {
        const st = HOUSING.map((h) => ({ d: h[0], sec: housingSection(h) }));
        for (const side of [-1, 1]) {
          paint(m, [], lv.housing, shell(st), side, ([d, y, z]) => [d < 3.2 ? -0.5 : 0.1, y - 2.9, z * 1.4]);
          paint(m, [], lv.housing, [[...st[0]!.sec.map(([z, y]): Vec3 => [st[0]!.d, y, z]), [st[0]!.d, 2.7, 0]]], side, () => [-1, 0, 0]);
          drawEngine(m, lv, side);
        }
      });
      m.scope("mast", () => {
        // the gearbox's collar, the swashplate that stands still and its jacks
        const at = (r: number): Ring => ngon(12, r, 0, X(MAST_D), 0);
        m.loft("head", at(0.36), 3.54, at(0.32), 3.76);
        m.loft("metalGrey", at(0.17), 3.7, at(0.15), ROTOR_Y - 0.15, false);
        m.loft("head", at(0.47), 3.73, at(0.47), 3.8);
        m.facets("head", fanTris(at(0.47).map(([x, z]): Vec3 => [x, 3.73, z])), [0, -1, 0]);
        for (let k = 0; k < 3; k++) { const t = (k * 2 * Math.PI) / 3 + 0.4; rod(m, "steel", [X(MAST_D) + 0.36 * Math.cos(t), 3.52, 0.36 * Math.sin(t)], [X(MAST_D) + 0.4 * Math.cos(t), 3.74, 0.4 * Math.sin(t)], 0.035, 4); }
      });
      m.scope("fittings", () => drawFittings(m, lv));
    });
    m.scope("tail", () => {
      m.scope("fin", () => drawFin(m, lv));
      m.scope("stabilizer", () => {
        wing(m, lv.stab, "z", STAB);
        const [foot, head]: Vec3[] = [[X(15.2), 2.07, 1.45], [X(15.55), 3.0, 0.16]];
        rod(m, "white", foot!, head!, 0.035, 6);
        rod(m, "steel", [foot![0], 2.0, foot![2]], [foot![0], 2.14, foot![2] - 0.02], 0.06, 6);
      });
      m.scope("tail rotor gearbox", () => {
        // the fairing on the pylon's port side, the rotor's shaft to starboard along its canted axis
        const pod = [[16.28, 0.05, 0.05], [16.42, 0.15, 0.15], [16.65, 0.21, 0.2], [16.92, 0.215, 0.2], [17.06, 0.17, 0.16], [17.12, 0.08, 0.08]].map(([d, h, w]): Station => ({ a: X(d!), sec: oval(10, -0.3, 3.82, w!, h!, h!) })).reverse();
        body(m, lv.finBase, "x", pod);
        fan(m, lv.finBase, "x", pod[0]!.sec, pod[0]!.a, -1);
        fan(m, lv.finBase, "x", pod[pod.length - 1]!.sec, pod[pod.length - 1]!.a, 1);
        const on = (k: number): Vec3 => TAIL_HUB.map((v, i) => v + TAIL_AXIS[i]! * k) as Vec3;
        rod(m, lv.finBase, on(-0.62), on(-0.26), 0.19, 10);
        rod(m, "head", on(-0.27), on(-0.05), 0.1, 8);
        rod(m, "beacon", [X(16.62), 4.2, 0], [X(16.62), 4.37, 0], 0.06, 8);
      });
    });
  });
  m.part("gear", [0, 0, 0], () => drawGear(m, lv));

  const droops: DroopNode[] = [];
  const mast: Vec3 = [X(MAST_D), ROTOR_Y, 0];
  m.part("rotor", mast, () => m.scope("main rotor", () => drawHead(m, s, droops, mast)));
  m.part("tailrotor", TAIL_HUB, () => m.scope("tail rotor", () => drawTailRotor(m, s)));
  const [samples, tailTurns] = [12, 4];
  const times = Array.from({ length: samples + 1 }, (_, i) => (i * ROTOR_PERIOD) / samples);
  m.animate({
    name: "rotor", times, drive: { drive: "time" },
    tracks: [
      { node: "rotor", path: "rotation", values: times.flatMap((_, i) => axisQuat([0, 1, 0], (s.main.dir * i * 2 * Math.PI) / samples)) },
      { node: "tailrotor", path: "rotation", values: times.flatMap((_, i) => axisQuat(TAIL_AXIS, (i * tailTurns * 2 * Math.PI) / samples)) },
    ],
  });
  spinClip(m, ["rotor-disc", "tailrotor-disc"], droops);
  return m;
}

/** The round bulged window the search crew look out of, in the port door. */
function drawBubble(m: MeshBuilder): void {
  const n = 12;
  const at = (r: number, off: number): Vec3[] => Array.from({ length: n }, (_, k) => { const t = (k / n) * 2 * Math.PI; const p = onSkin(cabinZ, DOOR_WINDOW + 0.02 + r * Math.cos(t), WINDOW_Y + r * Math.sin(t), -1, 0.01); return [p[0], p[1], p[2] - off]; });
  const rows = [at(0.29, 0), at(0.26, 0.006), at(0.23, 0.09), at(0.13, 0.16)];
  const c: Vec3 = [X(DOOR_WINDOW + 0.02), WINDOW_Y, rows[0]![0]![2]];
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    rows.slice(1).forEach((r, i) => { const o = rows[i]!; m.facets(i === 0 ? "rim" : "glass", [o[k]!, o[j]!, r[j]!, o[k]!, r[j]!, r[k]!], [r[k]![0] - c[0], r[k]![1] - c[1], -0.2]); });
    m.facets("glass", [rows[3]![k]!, rows[3]![j]!, [c[0], c[1], c[2] - 0.18]], [0, 0, -1]);
  }
}

/** A ball of `n` sides round, standing off the hull: a camera or a radome. */
function ball(m: MeshBuilder, mat: string, c: Vec3, r: number, n = 8): void {
  const st = [-0.93, -0.5, 0, 0.5, 0.93].map((v): Station => ({ a: c[0] + v * r, sec: circle(n, c[2], c[1], r * Math.sqrt(1 - v * v)) }));
  body(m, mat, "x", st);
  fan(m, mat, "x", st[0]!.sec, st[0]!.a, -1);
  fan(m, mat, "x", st[4]!.sec, st[4]!.a, 1);
}

function drawFittings(m: MeshBuilder, lv: Paint): void {
  // the wipers on the centre post
  for (const side of [-1, 1]) {
    const at = (d: number, z: number, off: number): Vec3 => { const sec = halfSection(CABIN, d, SIDES); let k = 0; while (k + 2 < sec.length && sec[k + 1]![0] < z) k++; const u = (z - sec[k]![0]) / (sec[k + 1]![0] - sec[k]![0]); return [X(d) + off * 0.7, lerp(sec[k]![1], sec[k + 1]![1], u) + off, side * z]; };
    rod(m, "rim", at(0.93, 0.34, 0.03), at(1.32, 0.16, 0.05), 0.018, 4);
    rod(m, "rim", at(1.05, 0.2, 0.045), at(1.6, 0.12, 0.05), 0.014, 4);
  }
  for (const side of [-1, 1]) {
    // the flotation bag's cover low on the nose, on both sides
    const at = (d: number, y: number, off: number): Vec3 => onSkin(cabinZ, d, y, side, off);
    const [o, i]: P2[][] = [[[1.72, 0.76], [2.72, 0.75], [2.72, 1.08], [1.72, 1.08]], [[1.78, 0.79], [2.66, 0.78], [2.66, 1.03], [1.78, 1.03]]];
    const mat = lv.rescue ? "s92Red" : "white";
    m.facets(mat, fanTris(i!.map(([d, y]) => at(d, y, 0.07))), [0, 0, side]);
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; const [a, b, c, e] = [at(...o![k]!, 0.004), at(...o![j]!, 0.004), at(...i![j]!, 0.07), at(...i![k]!, 0.07)]; m.facets(mat, [a, b, c, a, c, e], [a[0] + b[0] - 2 * X(2.22), a[1] + b[1] - 1.83, side * 0.3]); }
    // the landing lamp under the nose, the pitot heads beside the chin windows
    m.facets("landingLight", fanTris(circle(8, 0, 0, 0.055).map(([u, v]): Vec3 => { const p = onSkin(cabinZ, 0.42, 0.98 + v, side, 0.02); return [p[0] + u * 0.7, p[1], p[2] - side * u * 0.3]; })), [0.6, -0.4, side]);
    for (const y of [1.44, 1.3]) { const p = onSkin(cabinZ, 1.28, y, side, 0.05); rod(m, "steel", [p[0] - 0.02, p[1], p[2]], [p[0] + 0.17, p[1], p[2]], 0.018, 4); rod(m, "steel", [p[0] - 0.02, p[1], p[2]], [p[0] - 0.05, p[1], p[2] - side * 0.08], 0.018, 4); }
    onBoom(m, "rim", [[[15.18, 2.2], [15.42, 2.2], [15.42, 2.37], [15.24, 2.37]]], side, 0.012);
  }
  // the aerials on the spine and under the belly, the red lamp on the boom's port side
  plate(m, "white", [X(10.95), 2.88, 0], [-1, 0, 0], [0, 1, 0], [[0, 0], [0.2, 0], [0.42, 0.36], [0.3, 0.36]], 0.035);
  plate(m, "rim", [X(4.75), 0.67, 0.2], [-1, 0, 0], [0, -1, 0], [[0, 0], [0.2, 0], [0.14, 0.24], [0.02, 0.24]], 0.03);
  const lamp = onSkin(boomZ, 12.9, 2.1, -1, 0);
  const st = [[-0.02, 0.17], [0.06, 0.165], [0.1, 0.1]].map(([a, r]): Station => ({ a: lamp[2] - a!, sec: circle(12, lamp[0], lamp[1], r!) }));
  body(m, "beacon", "z", st);
  fan(m, "beacon", "z", st[2]!.sec, st[2]!.a, -1);
  if (!lv.rescue) return;
  // the search camera under the nose, the searchlight to port, the hoist over the starboard door
  rod(m, "white", [X(0.72), 0.9, 0], [X(0.72), 0.62, 0], 0.13, 8);
  ball(m, "white", [X(0.72), 0.57, 0], 0.2);
  m.facets("rim", fanTris(circle(8, 0, 0.56, 0.07).map(([z, y]): Vec3 => [X(0.72) + 0.19, y, z])), [1, 0, 0]);
  rod(m, "white", [X(4.0), 0.84, -0.95], [X(4.0), 0.62, -1.16], 0.05, 6);
  for (const e of [-0.15, 0.15]) rod(m, "white", [X(4.0), 0.64, -1.16 + e], [X(4.0), 0.4, -1.16 + e], 0.04, 6);
  ball(m, "white", [X(4.0), 0.42, -1.16], 0.13);
  m.facets("rim", fanTris(circle(8, -1.16, 0.42, 0.075).map(([z, y]): Vec3 => [X(4.0) + 0.13, y, z])), [1, 0, 0]);
  rod(m, "white", [X(3.55), 2.85, 0.85], [X(3.55), 3.0, 1.62], 0.07, 6);
  for (const [z, y, r] of [[1.5, 3.05, 0.15], [1.74, 2.95, 0.14]] as const) {
    const drum = [[-0.36, 0.6], [-0.27, 1], [0.27, 1], [0.36, 0.6]].map(([a, f]): Station => ({ a: X(3.55) + a!, sec: circle(8, z, y, r * f!) }));
    body(m, "white", "x", drum);
    fan(m, "white", "x", drum[0]!.sec, drum[0]!.a, -1);
    fan(m, "white", "x", drum[3]!.sec, drum[3]!.a, 1);
  }
  rod(m, "steel", [X(3.55), 2.84, 1.74], [X(3.55), 2.6, 1.74], 0.03, 6);
}

/** A blade's planform from the cuff to the swept, drooping tip: radius, leading and trailing edge across it, height, the colour of its top. */
const BLADE = [
  [1.3, -0.1, 0.12, 0, "white"], [1.62, -0.14, 0.39, 0, "white"], [1.95, -0.14, 0.39, 0, "bladeRed"], [3.3, -0.14, 0.39, 0, "white"], [5.3, -0.14, 0.39, 0, "bladeRed"],
  [7.4, -0.14, 0.39, 0, "white"], [8.1, -0.14, 0.39, 0, "white"], [8.38, 0.0, 0.47, -0.06, "tipPaint"], [8.58, 0.17, 0.53, -0.17, ""],
] as const;

/** The four-blade head: the turning swashplate and its links, the dark hub plates, a white cuff a blade, the bifilar's arms under the domed cap. */
function drawHead(m: MeshBuilder, s: RotorSpec, droops: DroopNode[], [mx, my]: Vec3): void {
  const at = (r: number, n = 12): Ring => ngon(n, r, 0, mx, 0);
  /** A round plate or cone of the head, closed below as well. */
  const plateOf = (mat: string, r0: number, y0: number, r1: number, y1: number): void => {
    m.loft(mat, at(r0), my + y0, at(r1), my + y1);
    m.facets(mat, fanTris(at(r0).map(([x, z]): Vec3 => [x, my + y0, z])), [0, -1, 0]);
  };
  plateOf("head", 0.5, -0.46, 0.44, -0.33);
  plateOf("head", 0.4, -0.18, 0.44, -0.09);
  m.loft("head", at(0.2), my - 0.09, at(0.2), my + 0.1, false);
  plateOf("head", 0.45, 0.1, 0.34, 0.2);
  // the white post and the cap: a shallow dome with a flat underside
  m.loft("white", at(0.25), my + 0.2, at(0.2), my + 0.34, false);
  const dome = [[0.65, 0.335], [0.645, 0.365], [0.48, 0.5], [0.2, 0.61]] as const;
  m.facets("s92Grey", fanTris(at(0.65, 16).map(([x, z]): Vec3 => [x, my + 0.335, z])), [0, -1, 0]);
  for (let i = 0; i + 1 < dome.length; i++) m.loft("white", at(dome[i]![0], 16), my + dome[i]![1], at(dome[i + 1]![0], 16), my + dome[i + 1]![1], false);
  const crown = at(0.2, 16);
  m.facets("white", crown.flatMap(([x, z], k) => { const q = crown[(k + 1) % 16]!; return [[x, my + 0.61, z], [q[0], my + 0.61, q[1]], [mx, my + 0.63, 0]] as Vec3[]; }), [0, 1, 0]);
  for (let i = 0; i < s.main.blades; i++) {
    const t = (i * 2 * Math.PI) / s.main.blades + Math.PI / 4;
    const [c, sn] = [Math.cos(t), Math.sin(t)];
    // anticlockwise from above the blades lead with -a: the links and horns are ahead of them
    const p = (r: number, a: number, y: number): Vec3 => [mx + c * r - sn * a, my + y, sn * r + c * a];
    rod(m, "head", p(0.46, -0.12, -0.42), p(0.54, -0.26, -0.4), 0.05, 4);
    rod(m, "metalGrey", p(0.54, -0.25, -0.44), p(0.58, -0.25, -0.02), 0.024, 4);
    // the bifilar's arm between two blades, its weight at the end
    const b = (r: number, a: number, y: number): Vec3 => { const u = t + Math.PI / 4; return [mx + Math.cos(u) * r - Math.sin(u) * a, my + y, Math.sin(u) * r + Math.cos(u) * a]; };
    rod(m, "white", b(0.1, 0, 0.245), b(0.5, 0, 0.215), 0.045, 4);
    rod(m, "s92Grey", b(0.52, -0.1, 0.21), b(0.52, 0.1, 0.21), 0.06, 4);
    rod(m, "head", b(0.36, 0, -0.1), b(0.36, 0, 0.11), 0.1, 6);
    const node = `rotor-blade-${i + 1}`;
    droops.push({ node, axis: [sn, 0, -c] });
    m.spin(node, [mx, my - 0.02, 0], () => {
      // the elastomeric bearing between the plates, the yoke with its pitch horn and damper, the white cuff
      rod(m, "head", p(0.2, 0, 0.005), p(0.62, 0, 0.005), 0.095, 6);
      rod(m, "head", p(0.56, -0.15, 0), p(0.56, 0.15, 0), 0.09, 6);
      rod(m, "head", p(0.6, -0.02, -0.02), p(0.6, -0.27, -0.04), 0.045, 4);
      rod(m, "steel", p(0.36, 0.2, 0.02), p(0.66, 0.13, 0.02), 0.04, 4);
      plate(m, "white", [mx, my, 0], [c, 0, sn], [-sn, 0, c], [[0.6, -0.1], [0.72, -0.13], [1.42, -0.12], [1.42, 0.13], [0.72, 0.13], [0.6, 0.1]], 0.13);
      drawBlade(m, p);
    });
  }
  blurDisc(m, "rotor-disc", [mx, my, 0], [0, 1, 0], s.main.r, 0.07);
}

/** One main blade through its planform's stations: a coloured top, a black underside, a thin trailing edge. */
function drawBlade(m: MeshBuilder, p: (r: number, a: number, y: number) => Vec3): void {
  /** A station's section: leading edge, top at a quarter, trailing edge, underside at a quarter. */
  const sec = ([r, a0, a1, y]: (typeof BLADE)[number], k: number): Vec3 => {
    const thick = k === 0 || r > 8.5 ? 0.012 : 0.03;
    const f = [0, 0.27, 1, 1, 0.27][k]!;
    // the blade's pitch lifts its leading edge
    const lift = (0.27 - f) * (a1 - a0) * 0.09;
    return p(r, lerp(a0, a1, f), y + lift + [0, thick, 0.006, -0.006, -thick][k]!);
  };
  for (let i = 0; i + 1 < BLADE.length; i++) {
    const [u, v] = [BLADE[i]!, BLADE[i + 1]!];
    const quad = (mat: string, j: number, k: number, n: Vec3): void => m.facets(mat, [sec(u, j), sec(u, k), sec(v, k), sec(u, j), sec(v, k), sec(v, j)], n);
    const o = p(0, 0, 0);
    const back = p(0, 1, 0).map((x, k) => x - o[k]!) as Vec3;
    quad(u[4], 0, 1, [-back[0] * 0.1, 1, -back[2] * 0.1]);
    quad(u[4], 1, 2, [0, 1, 0]);
    quad("bladeUnder", 2, 3, back);
    quad("bladeUnder", 3, 4, [0, -1, 0]);
    quad("bladeUnder", 4, 0, [-back[0] * 0.1, -1, -back[2] * 0.1]);
  }
  const [root, tip] = [BLADE[0]!, BLADE[BLADE.length - 1]!];
  for (const [st, s] of [[root, -1], [tip, 1]] as const) {
    const o = p(0, 0, 0);
    m.facets("bladeUnder", fanTris([0, 1, 2, 3, 4].map((k) => sec(st, k))), p(s, 0, 0).map((x, k) => x - o[k]!) as Vec3);
  }
}

function drawTailRotor(m: MeshBuilder, s: RotorSpec): void {
  const up: Vec3 = [0, Math.cos(CANT), -Math.sin(CANT)];
  const at = (r: number, t: number, k = 0): Vec3 => [TAIL_HUB[0] + r * Math.cos(t), TAIL_HUB[1] + r * Math.sin(t) * up[1] + k * TAIL_AXIS[1], TAIL_HUB[2] + r * Math.sin(t) * up[2] + k * TAIL_AXIS[2]];
  rod(m, "head", at(0, 0, -0.1), at(0, 0, 0.115), 0.13, 8);
  rod(m, "metalGrey", at(0, 0, 0.05), at(0, 0, 0.2), 0.065, 6);
  for (let i = 0; i < s.tail.blades; i++) {
    const t = (i * 2 * Math.PI) / s.tail.blades + 0.5;
    const dir = unit(at(1, t).map((v, k) => v - TAIL_HUB[k]!) as Vec3);
    const side = unit(at(1, t + Math.PI / 2).map((v, k) => v - TAIL_HUB[k]! + TAIL_AXIS[k]! * 0.2) as Vec3);
    rod(m, "head", at(0.05, t), at(0.42, t), 0.05, 4);
    rod(m, "steel", at(0.12, t + 0.6, 0.12), at(0.36, t + 0.22, 0.05), 0.022, 4);
    plate(m, "bladeTail", TAIL_HUB, dir, side, [[0.34, -0.07], [0.62, -0.14], [1.48, -0.15], [1.48, 0.15], [0.62, 0.14], [0.34, 0.07]], 0.032);
    plate(m, "tipPaint", TAIL_HUB, dir, side, [[1.48, -0.15], [s.tail.r, -0.13], [s.tail.r, 0.15], [1.48, 0.15]], 0.032);
  }
  blurDisc(m, "tailrotor-disc", TAIL_HUB, TAIL_AXIS, s.tail.r, 0.09);
}

/** The distant S-92: cabin, wedge and boom as one skin with their paint, the housing, sponsons, pylon and one-sided stabilizer, both rotors. */
export function s92Lod(s: RotorSpec): MeshBuilder {
  const lv = livery(s);
  const lod = (mat: string): string => (mat === "glass" ? LOD_GLASS : mat);
  const joined = (d: number): P2[] => {
    if (d >= 12.45) return halfSection(BOOM, d, SIDES);
    const own = halfSection(CABIN, d, SIDES);
    if (d < 9.6) return own;
    // the boom's back over the closing wedge
    const [t0, t1, y0, w] = [curve(CABIN.top, d), curve(BOOM.top, d), curve(CABIN.waist, d), curve(CABIN.half, d)];
    return own.map(([z, y]): P2 => { const u = Math.max(0, (y - y0) / (t0 - y0)); return [lerp(z, z * Math.min(1, curve(BOOM.half, d) / w), u), y + u * (t1 - t0)]; });
  };
  const skin = (p: Vec3): string => {
    const q: Vec3 = [LENGTH / 2 - p[0], p[1], Math.abs(p[2])];
    if (q[0] < 2.4 && q[0] > 0.8 && q[1] > 1.95 && q[1] < 2.75) return LOD_GLASS;
    if (q[0] < 1.2 && q[0] > 0.45 && q[1] < 1.6 && q[1] > 1.0 && q[2] > 0.5) return LOD_GLASS;
    return q[0] > 12.4 || (q[0] > 10.4 && q[1] > 2.6) ? lod(materialAt(lv.boom, lv.boomBase, q)) : lod(materialAt(lv.cabin, lv.cabinBase, q));
  };
  const both = (half: P2[]): P2[] => [...half, ...half.slice(1, -1).reverse().map(([z, y]): P2 => [-z, y])].reverse();
  const ds = [...STATIONS.filter((d) => d < 12.3), ...BOOM_STATIONS.filter((d) => d > 12.5)];
  const housing = [HOUSING[0], HOUSING[3], HOUSING[6], HOUSING[8]].map((h) => ({ a: X(h[0]), sec: both(housingSection(h)) })).reverse();
  return airLod({
    palette: palette(s), axis: "x",
    fuselage: [...ds].reverse().map((d) => ({ a: X(d), sec: both(joined(d)) })),
    nose: [LENGTH / 2, 1.285, 0], tail: [X(15.92), 2.14, 0],
    paint: (_s, _a, p) => skin(p),
    keep: [X(2.6), X(9.8)],
    wings: [{ axis: "z", stations: [STAB[0]!, STAB[1]!], mirror: false, mat: lv.stab }],
    fins: [{ chordAxis: "x", rings: [FIN[1], FIN[8]].map(([y, a, b, t]) => [y, X(a), b - a + 0.1, t, 0] as const), bands: [[0, lv.finBase]] }],
    engines: [],
    pods: [{ axis: "x", stations: housing, mat: lv.housing, sides: 5 }],
    parts: [
      { draw: (m) => {
        // the sponsons: outer face, top, bottom and the raked ends
        for (const side of [-1, 1]) {
          const at = (d: number, y: number, z: number): Vec3 => [X(d), y, side * z];
          lodPolygon(m, lv.sponson, [at(5.0, 1.0, 1.95), at(8.6, 0.74, 1.95), at(10.23, 1.02, 1.95), at(7.0, 1.77, 1.95), at(5.4, 1.68, 1.95)], [0, 0, side]);
          lodPolygon(m, lv.sponson, [at(5.4, 1.68, 1.95), at(7.0, 1.77, 1.95), at(7.0, 1.77, 1.1), at(4.9, 1.5, 1.1)], [0, 1, 0]);
          lodPolygon(m, lv.sponson, [at(7.0, 1.77, 1.95), at(10.23, 1.02, 1.95), at(10.23, 1.02, 0.9), at(7.0, 1.77, 1.1)], [-0.3, 1, 0]);
          lodPolygon(m, lv.sponson, [at(5.0, 1.0, 1.95), at(5.4, 1.68, 1.95), at(4.5, 1.2, 1.1)], [1, 0, side]);
        }
      } },
      { draw: (m) => {
        for (let i = 0; i < s.main.blades; i++) {
          const t = (i * 2 * Math.PI) / s.main.blades + Math.PI / 4;
          const [c, sn] = [Math.cos(t), Math.sin(t)];
          const q = (r: number, a: number, y: number): Vec3 => [X(MAST_D) + r * c - a * sn, ROTOR_Y + y, r * sn + a * c];
          const y = i * 0.012;
          for (const [e, mat] of [[0, "white"], [-0.005, "bladeUnder"]] as const) lodPolygon(m, mat, [q(0.3, -0.14, y + e), q(s.main.r, -0.14, y + e), q(s.main.r, 0.39, y + e), q(0.3, 0.3, y + e)], [0, e < 0 ? -1 : 1, 0]);
        }
      } },
      // the dark head under its wide white cap
      { optional: 5, draw: (m) => {
        lodBar(m, "head", [X(MAST_D), 3.5, 0], [X(MAST_D), 4.5, 0], 0.4, 4);
        m.spire("white", ngon(6, 0.68, 0, X(MAST_D), 0), 4.6, 4.93);
      } },
      { optional: 3, draw: (m) => lodBlurDisc(m, [X(MAST_D), ROTOR_Y, 0], [0, 1, 0], s.main.r, 0.1, 10) },
      { optional: 4, draw: (m) => {
        const [hx, hy, hz] = TAIL_HUB;
        for (const [dz, nz] of [[0.02, 1], [-0.02, -1]] as const) lodPolygon(m, "bladeTail", [[hx - 1.6, hy - 0.13, hz + dz], [hx + 1.6, hy - 0.13, hz + dz], [hx + 1.6, hy + 0.13, hz + dz], [hx - 1.6, hy + 0.13, hz + dz]], [0, 0, nz]);
      } },
      { optional: 2, draw: (m) => { for (const side of [-1, 1]) lodBar(m, "scoop", [X(9.7), 3.1, side * 0.75], [X(6.0), COWL.y, side * COWL.z], 0.3, 3); } },
      { optional: 1, draw: (m) => {
        lodAxleWheel(m, "darkGrey", "z", X(NOSE.d), NOSE.r, NOSE.r, -0.24, 0.24, 4);
        for (const side of [-1, 1]) lodAxleWheel(m, "darkGrey", "z", X(MAIN.d), MAIN.r, MAIN.r, side * 1.35, side * 1.83, 4);
      } },
    ],
  });
}
