// The Airbus Helicopters H145 with the five-blade rotor (BK117 D-3; docs/models/world-aircraft.md),
// drawn from its photographs (assets/airbus-h145/SOURCES.md): the egg-shaped cabin closing in the
// rear clamshell doors, the engine cowling over it and the slim boom as lofted skins (heliSkin.ts),
// painted by cutting their faces along the exact edges of the glazing and the liveries; the
// shrouded tail rotor (fenestron) as one ring with the fin over it and the bumper fin under it.
//
// Measured on the side view of D-HXFA (58 px/m for the certified 11.69 m) and the flight view of
// LX-HSL (91.7 px/m), whose opposite yaws average out. `d` is metres behind the nose, y above the
// ground with the skids loaded:
//   nose tip y 1.39; windscreen foot d 0.28 y 1.70, its head d 1.42 y 2.33; belly 0.44 at d 4.5;
//   windows: cockpit door d 1.13 to 1.90, sliding door 2.04 to 3.06, then 3.37 to 4.02 and 4.27
//   to 4.70, sills 1.48 to 1.52, heads 2.1 falling to 1.84; the black band ends at d 4.78;
//   cowling d 3.05 to 6.36, top 2.9 at d 4.45; exhausts d 5.63 y 2.49; mast d 3.77, cap's top 3.59;
//   boom d 6.36 (y 1.80 to 2.30) to 9.45 (1.59 to 2.08); stabilizer d 8.79, y 1.80, chord 0.40;
//   fenestron's axis d 10.57 y 1.89, duct radius 0.62, fan 0.575 (certified); fin's top y 3.63;
//   skids d 1.34 to 4.75, cross tubes d 2.22 and 4.07.
// The type certificate (EASA.R.010) gives 11.69 m, a 10.80 m rotor, 2.73 m width and 3.98 m height;
// standing on its skids the photographs show 3.70 m to the fin's beacon: the model follows them.
//
// Axes as the rotor kit's: nose at +X, +Y up, the skids on y = 0, port is -Z.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { airframePalette } from "./airframeKit.ts";
import { body, circle, cross3, fan, fanTris, lerp, plate, rod, sub3, unit, wing, type P2, type Station } from "./airframeShapes.ts";
import { area, band, curve, halfSection, letterStrokes, line, materialAt, rounded, shell, skinKit, strip, surface, type Decal, type Half, type Knots, type Loft, type Poly, type Region } from "./heliSkin.ts";
import { lodBar } from "./lodAir.ts";
import { LOD_GLASS, LOD_PALETTE, lodPolygon } from "./lodKit.ts";
import { axisQuat, blurDisc, lodBlurDisc, spinClip, type DroopNode } from "./propellers.ts";
import { ROTOR_PERIOD, type RotorSpec } from "./rotorKit.ts";

const LENGTH = 11.69;
const { X, onSkin, paint, decals } = /* @__PURE__ */ skinKit(LENGTH);
const MAST_D = 3.77;
const ROTOR_Y = 3.33;
/** The fenestron's axis, (d, y), and its duct's radius and half depth. */
const DUCT: P2 = [10.57, 1.89];
const DUCT_R = 0.62;
const DUCT_Z = 0.17;
const TAIL_HUB: Vec3 = [LENGTH / 2 - 10.57, 1.89, 0.05];

// --- the shapes ------------------------------------------------------------------------------------

const CABIN: Loft = {
  top: [[0, 1.42], [0.04, 1.49], [0.19, 1.6], [0.28, 1.7], [0.47, 1.9], [0.65, 2.03], [0.91, 2.18], [1.16, 2.275], [1.42, 2.335], [1.85, 2.39], [2.4, 2.42], [4.4, 2.42], [5.0, 2.32], [5.5, 2.17], [6.0, 1.97], [6.24, 1.84]],
  bot: [[0, 1.36], [0.04, 1.3], [0.11, 1.25], [0.26, 1.135], [0.6, 0.96], [0.86, 0.83], [1.21, 0.735], [1.6, 0.64], [2.03, 0.56], [2.8, 0.5], [4.1, 0.455], [4.53, 0.44], [4.87, 0.487], [5.22, 0.64], [5.56, 0.854], [5.82, 1.09], [6.0, 1.307], [6.13, 1.52], [6.24, 1.77]],
  half: [[0, 0.03], [0.04, 0.14], [0.1, 0.27], [0.2, 0.42], [0.35, 0.56], [0.6, 0.7], [0.9, 0.79], [1.3, 0.842], [2.0, 0.865], [4.4, 0.865], [5.0, 0.8], [5.45, 0.69], [5.82, 0.54], [6.1, 0.37], [6.24, 0.25]],
  waist: [[0, 1.39], [0.5, 1.36], [1.2, 1.3], [2.4, 1.25], [4.4, 1.25], [5.2, 1.38], [5.8, 1.55], [6.24, 1.81]],
  square: [[0, 2], [0.5, 2.15], [1.2, 2.45], [2.2, 2.9], [4.4, 2.9], [5.4, 2.6], [6.24, 2.3]],
};
const STATIONS = [0.012, 0.05, 0.13, 0.28, 0.47, 0.7, 0.95, 1.2, 1.42, 1.7, 2.03, 2.5, 3.2, 4.1, 4.55, 4.9, 5.22, 5.52, 5.8, 6.0, 6.14, 6.23];
/** Section points from the crown's centre line to the keel's. */
const SIDES = 14;

/** The fairing over the cabin roof ahead of the engines: the controls' hump. */
const HOOD: Loft = {
  top: [[1.44, 2.35], [1.5, 2.4], [1.7, 2.48], [1.94, 2.57], [2.2, 2.66], [2.46, 2.74], [2.72, 2.8], [3.0, 2.84], [3.4, 2.86]],
  bot: [[1.44, 2.15], [3.4, 2.1]],
  half: [[1.44, 0.08], [1.6, 0.29], [1.94, 0.42], [2.46, 0.5], [3.4, 0.54]],
  waist: [[1.44, 2.3], [3.4, 2.35]],
  square: [[1.44, 2.1], [3.4, 2.6]],
};
const HOOD_STATIONS = [1.46, 1.55, 1.7, 1.94, 2.2, 2.6, 3.0, 3.35];
const HOOD_SIDES = 8;

/** The engine cowling, its front open to the two intakes either side of the hump, closing into the boom. */
const COWL: Loft = {
  top: [[3.05, 2.74], [3.1, 2.8], [3.22, 2.87], [3.45, 2.895], [4.1, 2.89], [4.45, 2.905], [4.8, 2.88], [5.05, 2.82], [5.4, 2.71], [5.7, 2.61], [5.9, 2.5], [6.15, 2.39], [6.36, 2.33]],
  bot: [[3.05, 2.0], [4.4, 1.95], [5.0, 1.86], [6.36, 1.78]],
  half: [[3.05, 0.655], [3.15, 0.7], [3.4, 0.73], [4.5, 0.74], [5.2, 0.715], [5.55, 0.62], [5.85, 0.48], [6.15, 0.35], [6.36, 0.275]],
  waist: [[3.05, 2.33], [5.0, 2.25], [6.36, 2.05]],
  square: [[3.05, 3.4], [5.0, 3.1], [6.36, 2.7]],
};
const COWL_STATIONS = [3.06, 3.12, 3.24, 3.45, 4.1, 4.5, 4.85, 5.2, 5.5, 5.75, 6.0, 6.2, 6.36];
const COWL_SIDES = 12;

const BOOM: Loft = {
  top: [[6.1, 2.34], [6.36, 2.3], [9.45, 2.085], [9.75, 2.08]],
  bot: [[6.1, 1.8], [6.36, 1.795], [8.67, 1.675], [9.3, 1.605], [9.75, 1.55]],
  half: [[6.1, 0.27], [6.36, 0.255], [9.0, 0.205], [9.75, 0.165]],
  waist: [[6.1, 2.06], [9.75, 1.83]],
  square: [[6.1, 2.7], [9.75, 2.7]],
};
const BOOM_STATIONS = [6.2, 7.3, 8.4, 9.1, 9.7];
const BOOM_SIDES = 10;

const cabinZ = /* @__PURE__ */ surface(CABIN, STATIONS, SIDES);
const cowlZ = /* @__PURE__ */ surface(COWL, COWL_STATIONS, COWL_SIDES);
const boomZ = /* @__PURE__ */ surface(BOOM, BOOM_STATIONS, BOOM_SIDES);
const onCabin = /* @__PURE__ */ decals(CABIN, STATIONS, SIDES, cabinZ);
const onCowl = /* @__PURE__ */ decals(COWL, COWL_STATIONS, COWL_SIDES, cowlZ);
const onBoom = /* @__PURE__ */ decals(BOOM, BOOM_STATIONS, BOOM_SIDES, boomZ);

// --- the glazing and the doors -----------------------------------------------------------------------

const above = (y: number): Half => [0, 1, 0, y];
const below = (y: number): Half => [0, -1, 0, -y];
const outside = (z: number): Half => [0, 0, 1, z];
const aft = (d: number): Half => [1, 0, 0, d];
const ahead = (d: number): Half => [-1, 0, 0, -d];

/** The glazing common to both liveries: the windscreens either side of their post, the chin windows, the doors' and cabin's windows. */
const PANES: Region[] = [
  area("glass", [[0.2, 1.655], [0.9, 1.475], [1.05, 1.53], [1.53, 2.17], [1.53, 2.5], [0.2, 2.5]], [outside(0.032), ahead(1.43)]),
  area("chinGlass", [[0.3, 1.3], [0.36, 1.42], [0.5, 1.455], [0.9, 1.4], [0.84, 1.18], [0.68, 1.03], [0.5, 1.07]], [outside(0.1)]),
];
const DOOR_PANE: P2[] = [[1.12, 1.49], [1.2, 1.475], [1.88, 1.48], [1.9, 1.5], [1.9, 2.09], [1.87, 2.115], [1.69, 2.095], [1.5, 2.0], [1.3, 1.79]];
const SLIDE_PANE: P2[] = [[2.06, 1.48], [3.06, 1.475], [3.06, 2.055], [2.06, 2.085]];
const MID_PANE: P2[] = [[3.37, 1.52], [4.01, 1.515], [4.01, 1.925], [3.37, 1.99]];
const LAST_PANE: P2[] = [[4.27, 1.515], [4.5, 1.5], [4.68, 1.82], [4.3, 1.895]];
const WINDOWS: Region[] = [area("glass", DOOR_PANE), ...[SLIDE_PANE, MID_PANE, LAST_PANE].map((q) => area("glass", rounded(q, 0.07, 0, 2)))];
/** The one window in the rear: in the starboard clamshell door, with its rubber. */
const rear = (mat: string, g: number): Region => ({ mat, d0: 5.2, d1: 6.24, halves: [outside(0.2 - g), [0.18, 0, -1, 0.49 - g], above(1.16 - g), below(1.62 + g), aft(5.3)] });
const REAR_PANE: Region[] = [rear("glass", 0), rear("canopy", 0.03)];
/** The black glazing band's upper edge, from the door's post to its pointed end. */
const BAND_TOP: Knots = [[0, 2.6], [1.9, 2.6], [1.98, 2.24], [2.6, 2.215], [3.5, 2.16], [4.31, 2.01], [4.76, 1.87]];
/** The line between the clamshell doors' half and the upper deck. */
const DECK_LINE: Knots = [[4.76, 1.87], [6.4, 1.8]];

/** The flat ring `width` wide centred on a quad's edge, its corners rounded by `r`. */
function ring(q: P2[], width: number, r: number, n = 2): P2[][] {
  const [outer, inner] = [rounded(q, r + width / 2, -width / 2, n), rounded(q, r, width / 2, n)];
  return outer.map((o, i) => { const j = (i + 1) % outer.length; return [o, outer[j]!, inner[j]!, inner[i]!]; });
}

// --- the liveries ---------------------------------------------------------------------------------------

/** Lettering from d0 to d1, its foot at y0 ahead and y1 aft. */
interface Letters { text: string; mat: string; on: "cabin" | "cowl" | "boom"; d0: number; d1: number; y0: number; y1: number; h: number; bar: number }

interface Paint {
  cabin: Region[]; cabinBase: string;
  deck: Region[]; deckBase: string;
  boom: Region[]; boomBase: string;
  tail: Region[]; tailBase: string;
  stab: string; bumper: string; cap: string; lip: string; pod: string; nacelle: string; cutter: string;
  letters: Letters[];
  flag: boolean; searchlight: boolean;
}

const flat = (y: number) => (): number => y;
const at = (k: Knots, off = 0) => (d: number): number => line(k, d) + off;
const BAND_DS = [-0.1, 1.9, 1.98, 2.6, 3.5, 4.31];
/** The black glazing band with its raked rear end and the black nose ahead of the edge `nose` (top to bottom). */
function canopy(nose: P2[]): Region[] {
  return [
    ...nose.slice(1).map((q, i) => { const p = nose[i]!; return area("canopy", [[p[0], p[1]], [q[0], q[1]], [-0.1, q[1]], [-0.1, p[1]]]); }),
    ...band("canopy", BAND_DS, at(BAND_TOP), flat(1.405)),
    area("canopy", [[4.31, 1.405], [4.55, 1.405], [4.76, 1.87], [4.31, 2.01]]),
  ];
}

/** D-HXFA of DRF Luftrettung: red over white, the cockpit doors' half red. */
function airAmbulance(): Paint {
  const red = "h145Red";
  return {
    cabinBase: "white",
    cabin: [
      ...canopy([[0.95, 1.41], [0.88, 1.33], [0.72, 1.03], [0.52, 0.93], [0.4, 0.6]]),
      // the red of the cockpit's half under a white line, cut off obliquely
      area(red, [[-0.1, 0.3], [2.14, 0.3], [2.42, 0.79], [2.92, 1.33], [-0.1, 1.33]]),
      ...band(red, [1.9, 1.98, 2.6, 3.5, 4.31, 4.76], flat(3), at(BAND_TOP)),
      ...band(red, [4.76, 6.4], flat(3), at(DECK_LINE)),
    ],
    deckBase: red, deck: [], boomBase: red, boom: [],
    tailBase: red, tail: [area("white", [[9.5, 2.85], [10.72, 2.85], [10.72, 4], [9.5, 4]]), area("white", [[10.72, 2.85], [11.32, 2.7], [12, 2.7], [12, 4], [10.72, 4]])],
    stab: red, bumper: "white", cap: red, lip: "canopy", pod: red, nacelle: red, cutter: red,
    letters: [
      { text: "Luftrettung", mat: "white", on: "cabin", d0: 1.0, d1: 1.8, y0: 1.12, y1: 1.07, h: 0.155, bar: 0.15 },
      { text: "DRF", mat: "h145Mark", on: "cabin", d0: 3.9, d1: 4.9, y0: 0.77, y1: 0.77, h: 0.38, bar: 0.19 },
      { text: "D-HXFA", mat: "white", on: "cowl", d0: 4.13, d1: 5.0, y0: 2.395, y1: 2.35, h: 0.21, bar: 0.19 },
      { text: "NOTARZT", mat: "white", on: "boom", d0: 6.5, d1: 8.45, y0: 1.885, y1: 1.775, h: 0.21, bar: 0.22 },
    ],
    flag: true, searchlight: true,
  };
}

/** The Saxon police's H145 D3: silver grey under a dark blue back, the nose and the belly black, red tips on the tail. */
function police(): Paint {
  const [grey, blue, red] = ["h145Grey", "h145Blue", "h145Red"];
  const edge: Knots = [[1.0, 1.16], [1.9, 0.82], [3.0, 0.66], [4.55, 0.58], [5.2, 0.6]];
  const crest: Knots = [[1.4, 2.52], [2.2, 2.62], [3.1, 2.78], [4.1, 2.73], [5.0, 2.52], [5.7, 2.28], [6.4, 2.18]];
  return {
    cabinBase: grey,
    cabin: [
      ...canopy([[1.24, 1.41], [1.0, 1.16], [1.0, 0.3]]),
      ...band("canopy", [1.0, 1.9, 3.0, 4.55, 5.2], at(edge), flat(0.3)),
    ],
    deckBase: grey, deck: band(blue, [1.4, 2.2, 3.1, 4.1, 5.0, 5.7, 6.4], flat(3.2), at(crest)),
    boomBase: grey, boom: band(blue, [6.1, 9.0, 9.8], flat(2.6), at([[6.1, 2.2], [9.0, 1.98], [9.8, 1.8]])),
    tailBase: blue,
    tail: [
      area(red, [[9.5, 3.5], [12, 3.38], [12, 4], [9.5, 4]]),
      area(grey, [[9.3, 2.1], [9.49, 2.1], [10.3, 2.84], [11.02, 3.7], [10.4, 3.7], [9.8, 2.9]]),
      area(grey, [[9.3, 1.3], [9.85, 1.3], [9.97, 1.62], [9.7, 1.84], [9.3, 1.86]]),
    ],
    stab: red, bumper: red, cap: red, lip: "canopy", pod: "canopy", nacelle: blue, cutter: "canopy",
    letters: [{ text: "POLIZEI", mat: "h145Dark", on: "cabin", d0: 2.62, d1: 4.36, y0: 0.86, y1: 0.86, h: 0.34, bar: 0.16 }],
    flag: false, searchlight: false,
  };
}

const livery = (s: RotorSpec): Paint => (s.schemeKey === "police" ? police() : airAmbulance());

const palette = (s: RotorSpec): Record<string, MaterialSpec> => {
  const p = airframePalette({ scheme: s.scheme, schemeKey: s.schemeKey } as never);
  // the colours of the photographed helicopters
  const own: Record<string, MaterialSpec> = s.schemeKey === "police"
    ? { h145Red: { color: "#b3262c", roughness: 0.4 }, h145Blue: { color: "#1f2f6b", roughness: 0.35 }, h145Grey: { color: "#7d868b", metallic: 0.15, roughness: 0.4 }, h145Dark: { color: "#171b2c", roughness: 0.45 } }
    : { h145Red: { color: "#c0141f", roughness: 0.35 }, h145Mark: { color: "#b01824", roughness: 0.4 } };
  return {
    ...p, ...own, glass: { ...p.glass!, color: "#3d4c58" }, chinGlass: { ...p.glass!, color: "#262e35" }, canopy: { color: "#191b1f", roughness: 0.35 },
    seam: { color: "#7d8388", roughness: 0.6 }, rim: { color: "#1d1f22", roughness: 0.5 }, skid: { color: "#26282c", roughness: 0.55 }, tread: { color: "#3a3d41", roughness: 0.85 },
    scoop: { color: "#141517", roughness: 0.7 }, duct: { color: "#2b2d31", roughness: 0.6 }, pipe: { color: "#8b8175", metallic: 0.3, roughness: 0.45 },
    head: { color: "#3a3d42", metallic: 0.2, roughness: 0.5 }, cuff: { color: "#5d6267", roughness: 0.5 }, bladeTop: { color: "#4b5055", roughness: 0.5 }, bladeUnder: { color: "#34373b", roughness: 0.55 }, tipPaint: { color: "#e39a1d", roughness: 0.45 },
    handle: { color: "#e8641b", roughness: 0.45 }, beacon: { color: "#c3202a", roughness: 0.35 }, landingLight: { color: "#eef0ea", roughness: 0.3 },
    flagBlack: { color: "#17181a", roughness: 0.5 }, flagRed: { color: "#d3202a", roughness: 0.5 }, flagGold: { color: "#f0b719", roughness: 0.5 },
  };
};

/** Lettering on both sides, read from the nose aft to port and from the tail forward to starboard. */
function lettering(m: MeshBuilder, l: Letters): void {
  const n = [...l.text].length;
  const w = (l.d1 - l.d0) / (n * 1.2 - 0.2);
  const on: Decal = l.on === "cabin" ? onCabin : l.on === "cowl" ? onCowl : onBoom;
  const strokes = letterStrokes(l.text, l.h, w, w * 0.2, l.h * l.bar);
  for (const side of [-1, 1]) {
    const place = ([u, v]: P2): P2 => { const d = side < 0 ? l.d0 + u : l.d1 - u; return [d, lerp(l.y0, l.y1, (d - l.d0) / (l.d1 - l.d0)) + v]; };
    on(m, l.mat, strokes.map((q) => q.map(place)), side, 0.011);
  }
}

// --- the fenestron, the fin and the bumper ------------------------------------------------------------------

/**
 * The shroud's outline round the duct, (d, y, half thickness at the edge), from the fin's leading edge forward and
 * round the bottom to the fin's trailing edge; the fin stands on the chord between the last and the first.
 */
const SHROUD: ReadonlyArray<readonly [number, number, number]> = [
  [10.03, 2.84, 0.06], [9.76, 2.47, 0.1], [9.49, 2.105, 0.15], [9.42, 1.85, 0.165], [9.4, 1.59, 0.165], [9.58, 1.45, 0.165], [9.74, 1.307, 0.16], [9.95, 1.18, 0.15], [10.18, 1.11, 0.14],
  [10.4, 1.085, 0.13], [10.61, 1.083, 0.125], [10.83, 1.115, 0.12], [11.04, 1.18, 0.115], [11.26, 1.33, 0.11], [11.45, 1.445, 0.1], [11.63, 1.566, 0.09], [11.69, 1.78, 0.075], [11.65, 1.954, 0.065],
  [11.56, 2.12, 0.055], [11.47, 2.278, 0.05], [11.4, 2.42, 0.045], [11.33, 2.56, 0.04], [11.31, 2.69, 0.035],
];
/** Points along the fin's root, from its trailing to its leading edge: fraction of the chord from the front, half thickness. */
const ROOT: ReadonlyArray<readonly [number, number]> = [[0.8, 0.065], [0.55, 0.095], [0.3, 0.105], [0.12, 0.09]];
const FIN_TIP: readonly [P2, P2] = [[10.63, 3.625], [11.65, 3.507]];
const ROOT_ENDS: readonly [P2, P2] = [[10.03, 2.84], [11.31, 2.69]];
const rootPoint = (f: number): P2 => [lerp(ROOT_ENDS[0][0], ROOT_ENDS[1][0], f), lerp(ROOT_ENDS[0][1], ROOT_ENDS[1][1], f) + 0.045 * Math.sin(Math.PI * f)];

/** The whole ring of outline points with the duct's point on the same ray. */
function shroudRays(): Array<{ out: readonly [number, number, number]; duct: P2 }> {
  const outs: Array<readonly [number, number, number]> = [...SHROUD, ...ROOT.map(([f, h]): readonly [number, number, number] => { const p = rootPoint(f); return [p[0], p[1], h]; })];
  return outs.map((o) => { const l = Math.hypot(o[0] - DUCT[0], o[1] - DUCT[1]); return { out: o, duct: [(o[0] - DUCT[0]) / l, (o[1] - DUCT[1]) / l] }; });
}

/** A ray's rows from the duct's lip to the outline: (d, y, |z|). */
function shroudRow(r: { out: readonly [number, number, number]; duct: P2 }, k: number): Vec3 {
  const reach = Math.hypot(r.out[0] - DUCT[0], r.out[1] - DUCT[1]);
  const on = (u: number, z: number): Vec3 => { const q = lerp(DUCT_R + 0.035, reach, u); return [DUCT[0] + r.duct[0] * q, DUCT[1] + r.duct[1] * q, z]; };
  if (k === 0) return [DUCT[0] + r.duct[0] * DUCT_R, DUCT[1] + r.duct[1] * DUCT_R, DUCT_Z];
  if (k === 1) return on(0, DUCT_Z + 0.015);
  if (k === 2) return on(0.45, lerp(DUCT_Z + 0.015, r.out[2], 0.28));
  return [r.out[0], r.out[1], r.out[2]];
}

/** The rim's centre line: rounded out on the leading edge, which runs on into the fin's. */
const rim = (o: readonly [number, number, number], i: number): Vec3 => (i < 3 ? [o[0] - 0.035, o[1] + 0.02, 0] : [o[0], o[1], 0]);

function drawShroud(m: MeshBuilder, lv: Paint): void {
  const rays = shroudRays();
  const n = rays.length;
  for (let i = 0; i < n; i++) {
    const [a, b] = [rays[i]!, rays[(i + 1) % n]!];
    for (const side of [-1, 1]) {
      paint(m, [], lv.lip, [[shroudRow(a, 0), shroudRow(b, 0), shroudRow(b, 1), shroudRow(a, 1)]], side, () => [0, 0, 1]);
      for (let k = 1; k < 3; k++) paint(m, lv.tail, lv.tailBase, [[shroudRow(a, k), shroudRow(b, k), shroudRow(b, k + 1), shroudRow(a, k + 1)]], side, () => [0, 0, 1]);
      // the rim, each half from the centre plane; the fin stands on its upper part
      if (i < SHROUD.length - 1) {
        const c: Vec3 = [(a.out[0] + b.out[0]) / 2 - DUCT[0], (a.out[1] + b.out[1]) / 2 - DUCT[1], 0];
        paint(m, lv.tail, lv.tailBase, [[rim(a.out, i), rim(b.out, i + 1), [b.out[0], b.out[1], b.out[2]], [a.out[0], a.out[1], a.out[2]]]], side, () => c);
      }
    }
    const p = (r: { duct: P2 }, z: number): Vec3 => [X(DUCT[0] + r.duct[0] * DUCT_R), DUCT[1] + r.duct[1] * DUCT_R, z];
    const mid: Vec3 = [a.duct[0] + b.duct[0], -(a.duct[1] + b.duct[1]), 0];
    m.facets("duct", [p(a, -DUCT_Z), p(b, -DUCT_Z), p(b, DUCT_Z), p(a, -DUCT_Z), p(b, DUCT_Z), p(a, DUCT_Z)], mid);
  }
}

/** The fin over the shroud, on the same root points, its rounded leading edge and blunt trailing edge. */
function drawFin(m: MeshBuilder, lv: Paint): void {
  const last = SHROUD[SHROUD.length - 1]!;
  const first = SHROUD[0]!;
  const root: Vec3[] = [[last[0], last[1], last[2]], ...ROOT.map(([f, h]): Vec3 => { const p = rootPoint(f); return [p[0], p[1], h]; }), [first[0], first[1], first[2]]];
  const fr = [1, ...ROOT.map(([f]) => f), 0];
  const tip = (i: number, drop: number, thin: number): Vec3 => {
    const f = fr[i]!;
    return [lerp(FIN_TIP[0][0], FIN_TIP[1][0], f) - (f === 0 ? drop * 0.75 : 0), lerp(FIN_TIP[0][1], FIN_TIP[1][1], f) - drop, root[i]![2] * thin];
  };
  const rows: Vec3[][] = [root, root.map((_, i) => tip(i, 0.06, 0.72)), root.map((_, i) => tip(i, 0, 0.4))];
  for (const side of [-1, 1]) for (let j = 0; j < 2; j++) {
    const [lo, hi] = [rows[j]!, rows[j + 1]!];
    for (let i = 0; i + 1 < lo.length; i++) paint(m, lv.tail, lv.tailBase, [[lo[i]!, lo[i + 1]!, hi[i + 1]!, hi[i]!]], side, () => [0, 0.2, 1]);
    // the leading and the trailing edge
    const e = lo.length - 1;
    const centre = (p: Vec3, off: number): Vec3 => [p[0] + off, p[1], 0];
    paint(m, lv.tail, lv.tailBase, [[lo[e]!, j === 0 ? rim(first, 0) : centre(lo[e]!, -0.03), centre(hi[e]!, j === 0 ? -0.03 : -0.015), hi[e]!]], side, () => [-1, 0.3, 0.3]);
    paint(m, lv.tail, lv.tailBase, [[lo[0]!, centre(lo[0]!, 0), centre(hi[0]!, 0), hi[0]!]], side, () => [1, 0, 0]);
    if (j === 1) paint(m, lv.tail, lv.tailBase, [[...hi, centre(hi[e]!, -0.015), centre(hi[0]!, 0)]], side, () => [0, 1, 0]);
  }
}

/** The stator: the drive's fairing and ten thin vanes to port, holding the gearbox in the duct. */
function drawStator(m: MeshBuilder, lv: Paint): void {
  const [hx, hy] = [X(DUCT[0]), DUCT[1]];
  const st: Station[] = ([[-0.235, 0.07], [-0.215, 0.125], [-0.15, 0.16], [-0.03, 0.155]] as const).map(([a, r]) => ({ a, sec: circle(12, hx, hy, r) }));
  body(m, lv.pod, "z", st);
  fan(m, lv.pod, "z", st[0]!.sec, st[0]!.a, -1);
  fan(m, lv.pod, "z", st[3]!.sec, st[3]!.a, 1);
  rod(m, lv.pod, [hx + 0.1, hy + 0.02, -0.11], [hx + 0.64, hy + 0.04, -0.11], 0.05, 6);
  for (let k = 1; k < 11; k++) {
    const t = (k * 2 * Math.PI) / 11;
    rod(m, "duct", [hx + 0.14 * Math.cos(t), hy + 0.14 * Math.sin(t), -0.1], [hx + 0.635 * Math.cos(t + 0.12), hy + 0.635 * Math.sin(t + 0.12), -0.1], 0.016, 4);
  }
}

// --- the fittings ------------------------------------------------------------------------------------------

/** One exhaust: a round pipe leaving the cowling aft and outward, dark inside. */
function drawExhaust(m: MeshBuilder, lv: Paint, side: number): void {
  const [from, to]: Vec3[] = [[X(5.33), 2.49, side * 0.36], [X(5.66), 2.485, side * 0.745]];
  const t = unit(sub3(to!, from!));
  const e1 = unit(cross3(t, [0, 1, 0]));
  const e2 = cross3(t, e1);
  const n = 14;
  // the mouth is cut a little obliquely, its upper edge standing farther out
  const p = (k: number, r: number, back: number): Vec3 => {
    const a = (k / n) * 2 * Math.PI;
    const [c, s] = [Math.cos(a) * r, Math.sin(a) * r];
    return [0, 1, 2].map((i) => to![i]! + e1[i]! * c + e2[i]! * s - t[i]! * back) as Vec3;
  };
  const mid = (k: number): Vec3 => sub3(p(k + 0.5, 0.17, 0), to!);
  for (let k = 0; k < n; k++) {
    const j = k + 1;
    const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, e: Vec3, o: Vec3): void => m.facets(mat, [a, b, c, a, c, e], o);
    quad(lv.nacelle, p(k, 0.24, 0.5), p(j, 0.24, 0.5), p(j, 0.18, 0.07), p(k, 0.18, 0.07), mid(k));
    quad("pipe", p(k, 0.18, 0.07), p(j, 0.18, 0.07), p(j, 0.172, 0), p(k, 0.172, 0), mid(k));
    quad("pipe", p(k, 0.172, 0), p(j, 0.172, 0), p(j, 0.155, 0), p(k, 0.155, 0), t);
    quad("scoop", p(k, 0.155, 0), p(j, 0.155, 0), p(j, 0.15, 0.03), p(k, 0.15, 0.03), mid(k).map((v) => -v) as Vec3);
    m.facets("scoop", [p(k, 0.15, 0.03), p(j, 0.15, 0.03), to!.map((v, i) => v - t[i]! * 0.03) as Vec3], t);
  }
}

/** A cross tube's arch from under the belly out to the skid: z, y. */
const ARCH: P2[] = [[0, 0.5], [0.5, 0.5], [0.66, 0.475], [0.8, 0.4], [1.0, 0.21], [1.14, 0.06]];
const TUBES = [2.22, 4.07] as const;
const SKID = { z: 1.15, r: 0.046, y: 0.0425 };

function drawSkids(m: MeshBuilder): void {
  for (const d of TUBES) {
    const p = (k: number, side: number): Vec3 => [X(d), ARCH[k]![1], side * ARCH[k]![0]];
    rod(m, "skid", p(1, -1), p(1, 1), 0.046, 8);
    for (const side of [-1, 1]) {
      for (let k = 1; k + 1 < ARCH.length; k++) {
        // each piece runs a little into the next, so the bend has no gap
        const [a, b] = [p(k, side), p(k + 1, side)];
        const u = unit(sub3(b, a));
        rod(m, "skid", a, [b[0], b[1] + u[1] * 0.012, b[2] + u[2] * 0.012], 0.046 - k * 0.0006, 8);
      }
      rod(m, "skid", [X(d) - 0.1, SKID.y + 0.015, side * SKID.z], [X(d) + 0.1, SKID.y + 0.015, side * SKID.z], SKID.r + 0.014, 8); // the saddle: its underside stays clear of the ground
      rod(m, "skid", [X(d), 0.3, side * 0.9], [X(d), 0.465, side * 0.93], 0.026, 6); // the step's bracket
      rod(m, "rim", [X(d), 0.47, side * 0.42], [X(d), 0.56, side * 0.42], 0.06, 6); // the clamp under the belly
    }
  }
  for (const side of [-1, 1]) {
    const z = side * SKID.z;
    rod(m, "skid", [X(4.45), SKID.y, z], [X(1.84), SKID.y, z], SKID.r, 8);
    rod(m, "skid", [X(1.85), SKID.y, z], [X(1.66), 0.1, z], SKID.r - 0.001, 8);
    rod(m, "skid", [X(1.67), 0.095, z], [X(1.36), 0.3, z], SKID.r - 0.002, 8);
    // the flat shoe under the skid's tail
    plate(m, "skid", [X(4.3), 0.035, z], [-1, 0, 0], [0, 0, 1], [[0, -0.06], [0.2, -0.16], [0.46, -0.16], [0.46, 0.16], [0.2, 0.16], [0, 0.06]], 0.02);
    // the long boarding step beside the belly
    plate(m, "skid", [X(1.55), 0.475, side * 0.94], [-1, 0, 0], [0, 0, 1], [[0, -0.07], [2.78, -0.07], [2.78, 0.07], [0, 0.07]], -0.035);
    plate(m, "tread", [X(1.58), 0.514, side * 0.94], [-1, 0, 0], [0, 0, 1], [[0, -0.055], [2.72, -0.055], [2.72, 0.055], [0, 0.055]], -0.008);
  }
}

/** A drum along `axis` with bevelled ends. */
function drum(m: MeshBuilder, mat: string, axis: "x" | "z", c: Vec3, r: number, half: number, n = 10): void {
  const st = ([[-half, 0.72], [-half * 0.72, 1], [half * 0.72, 1], [half, 0.72]] as const).map(([a, f]): Station => (axis === "x" ? { a: c[0] + a, sec: circle(n, c[2], c[1], r * f) } : { a: c[2] + a, sec: circle(n, c[0], c[1], r * f) }));
  body(m, mat, axis, st);
  fan(m, mat, axis, st[0]!.sec, st[0]!.a, -1);
  fan(m, mat, axis, st[3]!.sec, st[3]!.a, 1);
}

/** The point of the nose's skin at (d, |z|), `off` above it. */
function crownPoint(d: number, z: number, off: number): Vec3 {
  const sec = halfSection(CABIN, d, SIDES);
  let k = 0;
  while (k + 2 < sec.length && sec[k + 1]![0] < Math.abs(z)) k++;
  const u = (Math.abs(z) - sec[k]![0]) / (sec[k + 1]![0] - sec[k]![0]);
  return [X(d) + off * 0.5, lerp(sec[k]![1], sec[k + 1]![1], u) + off, z];
}

function drawFittings(m: MeshBuilder, lv: Paint): void {
  // the wire cutters over the windscreen and under the nose, the deflector up the centre post
  plate(m, lv.cutter, [X(1.9), 2.46, 0], [1, 0, 0], [0, 1, 0], [[0, 0], [0.2, -0.04], [0.45, 0.25], [0.42, 0.27], [0.12, 0.14]], 0.03);
  plate(m, lv.cutter, [X(0.74), 0.93, 0], [1, 0, 0], [0, 1, 0], [[0, 0], [0.57, -0.26], [0.59, -0.24], [0.2, 0.1]], 0.03);
  rod(m, "rim", crownPoint(0.34, 0, 0.012), crownPoint(0.7, 0, 0.03), 0.016, 4);
  rod(m, "rim", crownPoint(0.7, 0, 0.03), crownPoint(1.25, 0, 0.03), 0.016, 4);
  for (const side of [-1, 1]) {
    // the wipers, parked beside the post
    rod(m, "rim", crownPoint(0.33, side * 0.16, 0.02), crownPoint(0.62, side * 0.12, 0.045), 0.014, 4);
    rod(m, "rim", crownPoint(0.5, side * 0.1, 0.035), crownPoint(1.12, side * 0.11, 0.03), 0.011, 4);
    // the landing lamps under the nose, the pitot heads beside it
    m.facets("landingLight", fanTris(circle(8, 0, 0, 0.055).map(([u, v]): Vec3 => onSkin(cabinZ, 0.42 + u, 1.11 + v * 0.8 - u * 0.5, side, 0.012))), [0.6, -0.5, side]);
    const p = onSkin(cabinZ, 0.62, 1.0, side, 0.05);
    rod(m, "rim", [p[0] - 0.03, p[1], p[2] - side * 0.07], [p[0] - 0.02, p[1], p[2]], 0.013, 4);
    rod(m, "pipe", [p[0] - 0.04, p[1], p[2]], [p[0] + 0.15, p[1], p[2]], 0.013, 4);
    // the orange door handles
    for (const d of [1.86, 3.02]) onCabin(m, "handle", [rounded([[d - 0.085, 1.37], [d + 0.085, 1.37], [d + 0.085, 1.47], [d - 0.085, 1.47]], 0.045, 0, 2)], side, 0.016);
    // the cooling slots and grab handles of the cowling
    for (const d of [3.42, 3.64, 3.95, 4.2, 4.84]) onCowl(m, "scoop", [rounded([[d - 0.032, 2.16 - (d > 4.5 ? 0.04 : 0)], [d + 0.032, 2.16 - (d > 4.5 ? 0.04 : 0)], [d + 0.032, 2.28 - (d > 4.5 ? 0.04 : 0)], [d - 0.032, 2.28 - (d > 4.5 ? 0.04 : 0)]], 0.02, 0, 1)], side, 0.01);
    // the ventilation grille behind the flag
    onCowl(m, "scoop", [0, 1, 2, 3, 4].map((k): P2[] => [[3.845 + k * 0.038, 2.43], [3.858 + k * 0.038, 2.43], [3.858 + k * 0.038, 2.61], [3.845 + k * 0.038, 2.61]]), side, 0.01);
    for (const d of [3.24, 4.62, 4.98]) {
      const y = curve(COWL.top, d) - 0.01;
      const q = (dd: number, yy: number): Vec3 => [X(dd), yy + curve(COWL.top, dd) - y, side * 0.34];
      rod(m, "rim", q(d - 0.1, y - 0.03), q(d - 0.1, y + 0.05), 0.009, 4);
      rod(m, "rim", q(d + 0.1, y - 0.03), q(d + 0.1, y + 0.05), 0.009, 4);
      rod(m, "rim", q(d - 0.105, y + 0.045), q(d + 0.105, y + 0.045), 0.009, 4);
    }
    drawExhaust(m, lv, side);
  }
  // the aerials: on the hump, on the spine and the long whip under the boom; the gearbox's fairing behind the mast
  rod(m, "rim", [X(2.3), 2.6, 0.24], [X(2.24), 3.02, 0.24], 0.008, 4);
  rod(m, "rim", [X(7.25), 2.2, 0], [X(7.12), 2.56, 0], 0.007, 4);
  rod(m, "rim", [X(7.95), 1.74, 0], [X(8.0), 0.95, 0], 0.009, 4);
  plate(m, "white", [X(2.72), 2.78, -0.2], [-1, 0, 0], [0, 1, 0], [[0, 0], [0.14, 0], [0.16, 0.16], [0.09, 0.16]], 0.025);
  drum(m, lv.deckBase, "x", [X(4.55), 2.89, 0], 0.085, 0.16, 8);
  // the beacon on the fin
  rod(m, "beacon", [X(10.94), 3.56, 0], [X(10.94), 3.7, 0], 0.035, 8);
  if (!lv.searchlight) {
    // the police's camera ball under the nose
    rod(m, "rim", [X(1.05), 0.86, 0], [X(1.05), 0.66, 0], 0.09, 8);
    drum(m, "canopy", "z", [X(1.05), 0.58, 0], 0.17, 0.17, 10);
    m.facets("glass", fanTris(circle(8, 0, 0.59, 0.075).map(([z, y]): Vec3 => [X(1.05) + 0.175, y, z])), [1, 0, 0]);
    return;
  }
  // the searchlight ahead of the port step: its arm, yoke and drum; the black equipment box under the belly
  rod(m, "skid", [X(1.62), 0.49, -0.9], [X(1.02), 0.72, -0.86], 0.03, 6);
  rod(m, "skid", [X(1.02), 0.78, -0.86], [X(1.02), 0.62, -0.86], 0.075, 8);
  for (const e of [-0.17, 0.17]) rod(m, "skid", [X(1.02), 0.66, -0.86 + e], [X(1.02), 0.42, -0.86 + e], 0.035, 4);
  rod(m, "skid", [X(1.02), 0.655, -1.03], [X(1.02), 0.655, -0.69], 0.035, 4);
  rod(m, "skid", [X(1.12), 0.66, -0.9], [X(1.86), 0.09, -1.13], 0.022, 6);
  drum(m, "rim", "x", [X(1.0), 0.45, -0.86], 0.135, 0.2, 10);
  m.facets("landingLight", fanTris(circle(10, -0.86, 0.45, 0.088).map(([z, y]): Vec3 => [X(1.0) + 0.206, y, z])), [1, 0, 0]);
  m.slab("rim", [[X(1.96), 0.3, -0.72], [X(1.52), 0.3, -0.72], [X(1.52), 0.3, -0.3], [X(1.96), 0.3, -0.3]], [0, 0.34, 0]);
}

// --- the helicopter -------------------------------------------------------------------------------------------------

/** A painted loft of half shells on both sides, closed at both ends; `extra` holds regions of one side alone. */
function drawLoft(m: MeshBuilder, l: Loft, ds: readonly number[], n: number, regions: (side: number) => readonly Region[], base: string, nose: Vec3, tail: Vec3, front: string, blunt = 0): void {
  const st = ds.map((d) => ({ d, sec: halfSection(l, d, n) }));
  const cap = (s: { d: number; sec: P2[] }, tip: Vec3): Poly[] => s.sec.slice(1).map((q, k): Poly => [[s.d, s.sec[k]![1], s.sec[k]![0]], [s.d, q[1], q[0]], tip]);
  for (const side of [-1, 1]) {
    paint(m, regions(side), base, shell(st), side, ([d, y, z]) => [d < blunt ? -0.6 : d > ds[ds.length - 1]! - 1 ? 0.3 : 0, y - curve(l.waist, d), z]);
    paint(m, [], front, cap(st[0]!, nose), side, () => [-1, 0, 0]);
    paint(m, regions(side), base, cap(st[st.length - 1]!, tail), side, () => [1, 0, 0]);
  }
}

/** Builds the H145; the rotors' parts, pivots' order and clips are the rotor kit's. */
export function h145(s: RotorSpec): MeshBuilder {
  const m = new MeshBuilder(palette(s));
  const lv = livery(s);
  m.part("airframe", [0, 0, 0], () => {
    m.scope("fuselage", () => {
      m.scope("skin", () => drawLoft(m, CABIN, STATIONS, SIDES, (side) => [...PANES, ...WINDOWS, ...(side > 0 ? REAR_PANE : []), ...lv.cabin], lv.cabinBase, [0, 1.39, 0], [6.245, 1.81, 0], "canopy", 0.8));
      m.scope("hood", () => drawLoft(m, HOOD, HOOD_STATIONS, HOOD_SIDES, () => lv.deck, lv.deckBase, [1.45, 2.32, 0], [3.35, 2.4, 0], lv.deckBase, 1.7));
      m.scope("cowling", () => drawLoft(m, COWL, COWL_STATIONS, COWL_SIDES, () => lv.deck, lv.deckBase, [3.12, 2.4, 0], [6.36, 2.05, 0], "scoop"));
      m.scope("boom", () => drawLoft(m, BOOM, BOOM_STATIONS, BOOM_SIDES, () => lv.boom, lv.boomBase, [6.2, 2.06, 0], [9.7, 1.83, 0], lv.boomBase));
      m.scope("doors", () => drawDoors(m));
      m.scope("letters", () => {
        for (const l of lv.letters) lettering(m, l);
        if (lv.flag) for (const side of [-1, 1]) ["flagBlack", "flagRed", "flagGold"].forEach((mat, k) => onCowl(m, mat, [[[3.5, 2.55 - k * 0.06], [3.755, 2.55 - k * 0.06], [3.755, 2.61 - k * 0.06], [3.5, 2.61 - k * 0.06]]], side, 0.011));
      });
      m.scope("mast", () => {
        // the mast's sleeve, the standing half of the swashplate and its three jacks
        const at2 = (r: number): Ring => ngon(12, r, 0, X(MAST_D), 0);
        m.loft("head", at2(0.17), 2.84, at2(0.15), 2.99);
        m.loft("metalGrey", at2(0.085), 2.9, at2(0.08), ROTOR_Y - 0.05, false);
        m.loft("head", at2(0.2), 2.99, at2(0.2), 3.03);
        m.facets("head", fanTris(at2(0.2).map(([x, z]): Vec3 => [x, 2.99, z])), [0, -1, 0]);
        for (let k = 0; k < 3; k++) { const t = (k * 2 * Math.PI) / 3 + 0.4; rod(m, "pipe", [X(MAST_D) + 0.2 * Math.cos(t), 2.84, 0.2 * Math.sin(t)], [X(MAST_D) + 0.18 * Math.cos(t), 3.0, 0.18 * Math.sin(t)], 0.018, 4); }
      });
      m.scope("fittings", () => drawFittings(m, lv));
    });
    m.scope("tail", () => {
      m.scope("fin", () => drawFin(m, lv));
      m.scope("bumper fin", () => plate(m, lv.bumper, [0, 0, -0.03], [-1, 0, 0], [0, 1, 0], ([[9.84, 1.25], [10.09, 0.8], [11.145, 0.962], [11.22, 1.26], [10.6, 1.14]] as P2[]).map(([d, y]): P2 => [d - LENGTH / 2, y]), -0.06));
      m.scope("fenestron", () => { drawShroud(m, lv); drawStator(m, lv); });
      m.scope("stabilizer", () => {
        wing(m, lv.stab, "z", [-1.35, 1.35].map((z) => ({ s: z, lead: X(8.79), chord: 0.4, thick: 0.055, mid: 1.8 })));
        for (const side of [-1, 1]) plate(m, lv.stab, [X(8.77), 1.8, side * 1.345], [-1, 0, 0], [0, 1, 0], [[0, -0.02], [0.05, -0.04], [0.42, -0.04], [0.46, 0.055], [0.38, 0.045], [0.05, 0.035]], -side * 0.018);
      });
    });
    m.scope("undercarriage", () => drawSkids(m));
  });

  const droops: DroopNode[] = [];
  const mast: Vec3 = [X(MAST_D), ROTOR_Y, 0];
  m.part("rotor", mast, () => m.scope("main rotor", () => drawHead(m, s, lv, droops, mast)));
  m.part("tailrotor", TAIL_HUB, () => m.scope("fenestron fan", () => drawFan(m, s, lv)));
  const [samples, tailTurns] = [12, 4];
  const times = Array.from({ length: samples + 1 }, (_, i) => (i * ROTOR_PERIOD) / samples);
  m.animate({
    name: "rotor", times, drive: { drive: "time" },
    tracks: [
      { node: "rotor", path: "rotation", values: times.flatMap((_, i) => axisQuat([0, 1, 0], (s.main.dir * i * 2 * Math.PI) / samples)) },
      { node: "tailrotor", path: "rotation", values: times.flatMap((_, i) => axisQuat([0, 0, 1], (i * tailTurns * 2 * Math.PI) / samples)) },
    ],
  });
  spinClip(m, ["rotor-disc", "tailrotor-disc"], droops);
  return m;
}

/** The doors' joints: the hinged cockpit door, the sliding door with its rail, the clamshell doors. */
function drawDoors(m: MeshBuilder): void {
  for (const side of [-1, 1]) {
    onCabin(m, "seam", strip([[0.94, 1.3], [0.95, 1.04], [1.05, 0.965], [3.05, 0.93]], 0.014), side, 0.009);
    onCabin(m, "seam", strip([[3.14, 1.02], [3.18, 1.4]], 0.014), side, 0.009);
    onCabin(m, "seam", strip([[3.05, 0.93], [3.14, 1.02]], 0.014), side, 0.0095);
    onCabin(m, "seam", strip([[1.975, 0.965], [1.975, 1.4]], 0.014), side, 0.0105);
    onCabin(m, "seam", strip([[4.66, 0.78], [4.7, 1.28], [5.12, 1.82]], 0.014), side, 0.009);
    rod(m, "rim", onSkin(cabinZ, 3.3, 1.27, side, 0.012), onSkin(cabinZ, 4.55, 1.23, side, 0.012), 0.014, 4);
    // the windows' light rubbers in the black band
    for (const q of [SLIDE_PANE, MID_PANE, LAST_PANE]) onCabin(m, "seam", ring(q, 0.016, 0.07, 2), side, 0.008);
    onCabin(m, "canopy", strip([[1.28, 1.72], [1.9, 1.76]], 0.02), side, 0.01);
    onCabin(m, "canopy", strip([[2.42, 1.485], [2.42, 2.075]], 0.02), side, 0.01);
  }
  // the joint between the two rear doors and the starboard one's handle
  const back = (d: number): Vec3 => [X(d) - 0.012, curve(CABIN.bot, d) - 0.006, 0];
  for (const [a, b] of [[5.25, 5.52], [5.52, 5.8], [5.8, 6.0], [6.0, 6.14]] as const) rod(m, "seam", back(a), back(b), 0.009, 4);
  rod(m, "rim", [back(5.6)[0] - 0.02, back(5.6)[1], 0.06], [back(5.86)[0] - 0.02, back(5.86)[1], 0.06], 0.014, 4);
}

// --- the rotors --------------------------------------------------------------------------------------------------------

/**
 * A blade's planform from the torque tube's root to the swept tip: radius, leading and trailing edge across it, height,
 * half thickness, the colour of its top.
 */
const BLADE = [
  [0.15, -0.095, 0.095, -0.02, 0.075, "cuff"], [0.42, -0.1, 0.11, -0.01, 0.07, "cuff"], [0.8, -0.095, 0.12, 0.005, 0.045, "cuff"], [1.25, -0.085, 0.175, 0.01, 0.022, "bladeTop"], [1.7, -0.085, 0.235, 0.01, 0.017, "bladeTop"],
  [4.9, -0.085, 0.235, 0.01, 0.015, "tipPaint"], [5.12, -0.07, 0.238, 0.008, 0.013, "tipPaint"], [5.28, -0.02, 0.245, 0, 0.011, "tipPaint"], [5.4, 0.13, 0.26, -0.02, 0.008, ""],
] as const;

/** The bearingless five-blade head: each blade bolted straight to the mast's star under the domed cap, a pitch link to each torque tube. */
function drawHead(m: MeshBuilder, s: RotorSpec, lv: Paint, droops: DroopNode[], [mx, my]: Vec3): void {
  const at2 = (r: number, n = 20): Ring => ngon(n, r, 0, mx, 0);
  // the star the blades bolt to, the turning swashplate
  m.loft("head", at2(0.2, 10), my - 0.1, at2(0.2, 10), my + 0.06);
  m.facets("head", fanTris(at2(0.2, 10).map(([x, z]): Vec3 => [x, my - 0.1, z])), [0, -1, 0]);
  m.loft("head", at2(0.21, 10), 3.045, at2(0.19, 10), 3.085);
  m.facets("head", fanTris(at2(0.21, 10).map(([x, z]): Vec3 => [x, 3.045, z])), [0, -1, 0]);
  const dome = [[0.345, 0.065], [0.335, 0.105], [0.285, 0.165], [0.19, 0.225], [0.09, 0.255]] as const;
  m.facets("rim", fanTris(at2(0.345).map(([x, z]): Vec3 => [x, my + 0.065, z])), [0, -1, 0]);
  for (let i = 0; i + 1 < dome.length; i++) m.loft(lv.cap, at2(dome[i]![0]), my + dome[i]![1], at2(dome[i + 1]![0]), my + dome[i + 1]![1], false);
  const crown = at2(0.09);
  m.facets(lv.cap, crown.flatMap(([x, z], k) => { const q = crown[(k + 1) % crown.length]!; return [[x, my + 0.255, z], [q[0], my + 0.255, q[1]], [mx, my + 0.264, 0]] as Vec3[]; }), [0, 1, 0]);
  for (let i = 0; i < s.main.blades; i++) {
    const t = (i * 2 * Math.PI) / s.main.blades + Math.PI / 5 + 0.19;
    const [c, sn] = [Math.cos(t), Math.sin(t)];
    // anticlockwise from above the blades lead with -a
    const p = (r: number, a: number, y: number): Vec3 => [mx + c * r - sn * a, my + y, sn * r + c * a];
    rod(m, "pipe", p(0.19, -0.16, -0.27), p(0.3, -0.165, -0.06), 0.014, 5);
    rod(m, "head", p(0.14, -0.07, -0.265), p(0.2, -0.17, -0.265), 0.024, 4);
    const node = `rotor-blade-${i + 1}`;
    droops.push({ node, axis: [sn, 0, -c] });
    m.spin(node, [mx, my - 0.02, 0], () => {
      rod(m, "head", p(0.3, -0.19, -0.055), p(0.3, -0.06, -0.045), 0.026, 4); // the pitch horn
      rod(m, "head", p(0.33, 0.07, -0.1), p(0.33, 0.07, -0.06), 0.045, 6); // the lead-lag damper under the tube
      // the vibration absorbers either side of the blade's neck
      rod(m, "head", p(0.98, -0.16, 0.005), p(0.98, 0.2, 0.005), 0.016, 4);
      drawBlade(m, p);
    });
  }
  blurDisc(m, "rotor-disc", [mx, my, 0], [0, 1, 0], s.main.r, 0.07);
}

/** One main blade through its planform's stations: six points a section, the root a flat oval tube. */
function drawBlade(m: MeshBuilder, p: (r: number, a: number, y: number) => Vec3): void {
  const sec = ([r, a0, a1, y, h]: (typeof BLADE)[number], k: number): Vec3 => {
    const f = [0, 0.25, 0.7, 1, 0.7, 0.25][k]!;
    const up = [0, 1, 0.6, 0, -0.6, -1][k]!;
    // the blade's twist lifts its leading edge, less toward the tip
    const lift = (0.3 - f) * (a1 - a0) * lerp(0.16, 0.03, Math.min(1, r / 5.4));
    return p(r, lerp(a0, a1, f), y + lift + up * h * (r < 1 && up === 0.6 ? 1.5 : r < 1 && up === -0.6 ? 1.5 : 1));
  };
  const o = p(0, 0, 0);
  const dirOf = (r: number, a: number, y: number): Vec3 => p(r, a, y).map((x, k) => x - o[k]!) as Vec3;
  for (let i = 0; i + 1 < BLADE.length; i++) {
    const [u, v] = [BLADE[i]!, BLADE[i + 1]!];
    const under = u[5] === "tipPaint" ? "tipPaint" : u[5] === "cuff" ? "cuff" : "bladeUnder";
    const quad = (mat: string, j: number, k: number, n: Vec3): void => m.facets(mat, [sec(u, j), sec(u, k), sec(v, k), sec(u, j), sec(v, k), sec(v, j)], n);
    quad(u[5], 0, 1, dirOf(0, -0.3, 1));
    quad(u[5], 1, 2, [0, 1, 0]);
    quad(u[5], 2, 3, dirOf(0, 0.3, 1));
    quad(under, 3, 4, dirOf(0, 0.3, -1));
    quad(under, 4, 5, [0, -1, 0]);
    quad(under, 5, 0, dirOf(0, -0.3, -1));
  }
  const [root, tip] = [BLADE[0]!, BLADE[BLADE.length - 1]!];
  m.facets("cuff", fanTris([0, 1, 2, 3, 4, 5].map((k) => sec(root, k))), dirOf(-1, 0, 0));
  m.facets("tipPaint", fanTris([0, 1, 2, 3, 4, 5].map((k) => sec(tip, k))), dirOf(1, 0, 0));
}

/** The fenestron's fan to starboard of its stator: ten twisted blades, unevenly spaced as the real one's. */
function drawFan(m: MeshBuilder, s: RotorSpec, lv: Paint): void {
  const [hx, hy, hz] = TAIL_HUB;
  const st: Station[] = ([[-0.05, 0.15], [0.05, 0.15], [0.085, 0.11]] as const).map(([a, r]) => ({ a: hz + a, sec: circle(12, hx, hy, r) }));
  body(m, lv.pod, "z", st);
  fan(m, lv.pod, "z", st[0]!.sec, st[0]!.a, -1);
  fan(m, lv.pod, "z", st[2]!.sec, st[2]!.a, 1);
  for (let i = 0; i < s.tail.blades; i++) {
    const t = (i * 2 * Math.PI) / s.tail.blades + 0.07 * Math.sin(i * 2.4);
    const [c, sn] = [Math.cos(t), Math.sin(t)];
    plate(m, "prop", [hx, hy, hz], [c, sn, 0], [-sn * 0.9, c * 0.9, 0.43], [[0.13, -0.034], [s.tail.r, -0.034], [s.tail.r, 0.034], [0.13, 0.034]], 0.016);
  }
  blurDisc(m, "tailrotor-disc", TAIL_HUB, [0, 0, 1], s.tail.r * 0.99, 0.075);
}

/** The distant H145: six-sided cabin under its glazing, the cowling, the boom, the fenestron's disc, fin, skids and rotor. */
export function h145Lod(s: RotorSpec): MeshBuilder {
  const lv = livery(s);
  const m = new MeshBuilder({ ...LOD_PALETTE, ...palette(s) });
  /** One side's facets between two sections of (|z|, y) points, `skin` naming each strip's material. */
  const strips = (d0: number, a: P2[], d1: number, b: P2[], skin: (k: number, c: Vec3) => string, flat = false): void => {
    for (const side of [-1, 1]) for (let k = 0; k + 1 < a.length; k++) {
      const c: Vec3 = [(d0 + d1) / 2, (a[k]![1] + a[k + 1]![1] + b[k]![1] + b[k + 1]![1]) / 4, (a[k]![0] + a[k + 1]![0] + b[k]![0] + b[k + 1]![0]) / 4];
      const dy = a[k + 1]![1] - a[k]![1] + b[k + 1]![1] - b[k]![1];
      const dz = a[k + 1]![0] - a[k]![0] + b[k + 1]![0] - b[k]![0];
      lodPolygon(m, skin(k, c), [[X(d0), a[k]![1], side * a[k]![0]], [X(d0), a[k + 1]![1], side * a[k + 1]![0]], [X(d1), b[k + 1]![1], side * b[k + 1]![0]], [X(d1), b[k]![1], side * b[k]![0]]], flat ? [1, 0, 0] : [0, dz, -side * dy]);
    }
  };
  /** A quad across the whole width at the sections' half widths and heights. */
  const across = (mat: string, d0: number, a: P2, d1: number, b: P2, up: number): void => lodPolygon(m, mat, [[X(d0), a[1], -a[0]], [X(d0), a[1], a[0]], [X(d1), b[1], b[0]], [X(d1), b[1], -b[0]]], [0, up, 0]);
  m.scope("fuselage", () => {
    const sec = (d: number): P2[] => { const w = curve(CABIN.half, d); return [[w * 0.62, curve(CABIN.top, d)], [w, d > 5 ? curve(CABIN.waist, d) : 1.41], [w * 0.62, curve(CABIN.bot, d)]]; };
    const ds = [0.33, 1.42, 2.62, 4.7, 5.5, 6.2];
    const tip: Vec3 = [X(0), 1.39, 0];
    const f = sec(ds[0]!);
    const ring6: P2[] = [...f, ...[2, 1, 0].map((k): P2 => [-f[k]![0], f[k]![1]])];
    for (let k = 0; k < 6; k++) { const [a, b] = [ring6[k]!, ring6[(k + 1) % 6]!]; lodPolygon(m, "canopy", [tip, [X(ds[0]!), a[1], a[0]], [X(ds[0]!), b[1], b[0]]], [1, 0, 0]); }
    for (let i = 0; i + 1 < ds.length; i++) {
      const [d0, d1] = [ds[i]!, ds[i + 1]!];
      const [a, b] = [sec(d0), sec(d1)];
      const low: Vec3 = [(d0 + d1) / 2, 1.0, 0.8];
      strips(d0, a, d1, b, (k, c) => (k === 0 ? (d1 < 4.8 ? LOD_GLASS : materialAt(lv.cabin, lv.cabinBase, c)) : materialAt(lv.cabin, lv.cabinBase, low)));
      across(i === 0 ? LOD_GLASS : lv.deckBase, d0, a[0]!, d1, b[0]!, 1);
      across(materialAt(lv.cabin, lv.cabinBase, [(d0 + d1) / 2, 0.5, 0]), d0, a[2]!, d1, b[2]!, -1);
    }
    // the hump, the dark intakes at its rear and the cowling closing into the boom
    const deck: Array<[number, P2, P2]> = [[1.46, [0.1, 2.36], [0.3, 2.28]], [3.05, [0.36, 2.83], [0.54, 2.3]], [3.1, [0.46, 2.86], [0.73, 2.1]], [5.2, [0.44, 2.77], [0.715, 2.05]], [6.36, [0.17, 2.32], [0.27, 1.9]]];
    for (let i = 0; i + 1 < deck.length; i++) {
      const [a, b] = [deck[i]!, deck[i + 1]!];
      const mat = i === 1 ? "scoop" : lv.deckBase;
      strips(a[0], [a[1], a[2]], b[0], [b[1], b[2]], () => mat, i === 1);
      across(i === 1 ? "scoop" : materialAt(lv.deck, lv.deckBase, [(a[0] + b[0]) / 2, curve(COWL.top, Math.max(3.05, (a[0] + b[0]) / 2)), 0]), a[0], a[1], b[0], b[1], 1);
    }
    const [b0, b1]: P2[][] = [[[0.2, 2.3], [0, 1.78]], [[0.15, 2.09], [0, 1.58]]];
    strips(6.15, b0!, 9.6, b1!, () => lv.boomBase);
    across(materialAt(lv.boom, lv.boomBase, [8, 2.19, 0]), 6.15, b0![0]!, 9.6, b1![0]!, 1);
  });
  m.scope("tail", () => {
    // the shroud as a flat plate with the dark fan on it, the fin over it and the bumper under it
    const ring8: P2[] = [[9.45, 2.05], [9.5, 1.5], [10.1, 1.12], [11.05, 1.18], [11.69, 1.75], [11.33, 2.6], [10.68, 2.78], [10.03, 2.84]];
    const disc: P2[] = Array.from({ length: 8 }, (_, k): P2 => { const t = ((k + 0.5) * Math.PI) / 4; return [DUCT[0] + DUCT_R * Math.cos(t), DUCT[1] + DUCT_R * Math.sin(t)]; });
    for (const side of [-1, 1]) {
      const at3 = (z: number) => (q: P2): Vec3 => [X(q[0]), q[1], side * z];
      lodPolygon(m, lv.tailBase, ring8.map(at3(0.12)), [0, 0, side]);
      lodPolygon(m, "duct", disc.map(at3(0.17)), [0, 0, side]);
      lodPolygon(m, materialAt(lv.tail, lv.tailBase, [10.9, 3.2, 0]), ([[10.03, 2.84], [11.33, 2.6], [11.65, 3.507], [10.63, 3.625]] as P2[]).map(at3(0.07)), [0, 0, side]);
      lodPolygon(m, lv.bumper, ([[9.8, 1.3], [10.09, 0.8], [11.145, 0.962], [11.24, 1.35]] as P2[]).map(at3(0.04)), [0, 0, side]);
    }
    for (const up of [-1, 1]) across(lv.stab, 8.59, [1.35, 1.8 + up * 0.02], 8.99, [1.35, 1.8 + up * 0.02], up);
  });
  m.scope("rotor", () => {
    for (let i = 0; i < s.main.blades; i++) {
      const t = (i * 2 * Math.PI) / s.main.blades + Math.PI / 5 + 0.19;
      const [c, sn] = [Math.cos(t), Math.sin(t)];
      const q = (r: number, a: number, y: number): Vec3 => [X(MAST_D) + r * c - a * sn, ROTOR_Y + y, r * sn + a * c];
      const y = i * 0.012;
      for (const [e, mat] of [[0, "bladeTop"], [-0.005, "bladeUnder"]] as const) lodPolygon(m, mat, [q(0.1, -0.085, y + e), q(s.main.r, -0.05, y + e), q(s.main.r, 0.235, y + e), q(0.1, 0.1, y + e)], [0, e < 0 ? -1 : 1, 0]);
    }
    lodBar(m, "head", [X(MAST_D), 2.8, 0], [X(MAST_D), 3.42, 0], 0.16, 3);
    m.spire(lv.cap, ngon(6, 0.34, 0, X(MAST_D), 0), 3.4, 3.594);
    lodBlurDisc(m, [X(MAST_D), ROTOR_Y, 0], [0, 1, 0], s.main.r, 0.1, 8);
  });
  m.scope("undercarriage", () => {
    for (const side of [-1, 1]) {
      lodBar(m, "skid", [X(4.75), 0.06, side * SKID.z], [X(1.5), 0.06, side * SKID.z], 0.06, 3);
      for (const d of TUBES) for (const nx of [-1, 1]) lodPolygon(m, "skid", ([[1.2, 0.05], [1.08, 0.05], [0.5, 0.56], [0.62, 0.56]] as P2[]).map(([z, y]): Vec3 => [X(d) + nx * 0.03, y, side * z]), [nx, 0, 0]);
    }
  });
  return m;
}
