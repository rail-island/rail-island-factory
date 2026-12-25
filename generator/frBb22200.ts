// The SNCF BB 22200 (proc-vehicle-sncf-bb22200), Alsthom's dual-voltage Bo'Bo' of 1976-1986 under Paul
// Arzens's "nez casse": its liveries and its distant model. The nose is drawn by frNezCasse.ts, what stands
// on it by frBb22200Front.ts, the body by frBb22200Body.ts, the running gear and the roof by
// frBb22200Under.ts, all measured on photographs (assets/sncf-bb22200/SOURCES.md; docs/models/france-trains.md).
//
// Three liveries, each with the number of a photographed engine:
//   * beton (122342): concrete grey, the orange band round the nose at the crease, running back past the cab
//     door and up behind it to the strip under the roof's edge; dark grey cab, orange headstock;
//   * enVoyage (522266): silver, sky blue under a white line round the nose and along the sides, whose sky
//     carries clouds and the words;
//   * fret (422369): two greys, the green nose sweeping up over the grille at the reader's left on either
//     side into the white stripe and the slanted white panel.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { KIT_PALETTE, c, rect } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { fitLod, lodBogie, lodRoofBox, windowBands, type LodBand, type LodPart, type LodRect } from "./lodKit.ts";
import { FOOT, HEAD_Y, NEZ, SCREEN, SHELF, W, bb22200Front } from "./frBb22200Front.ts";
import { BEAM, BEAM_Y, CROWN, DOOR, DROP, EAVE, GRILLE, SHOULDER, SILL, bb22200Body, both, type Bb22200Paint } from "./frBb22200Body.ts";
import { HALF_BASE, HOOD, PIVOT, WHEEL_R, bb22200Roof, bb22200Under } from "./frBb22200Under.ts";

const WHITE = c("#eeefec");
const SILVER: MaterialSpec = { color: "#bfc3c6", metallic: 0.45, roughness: 0.35 };
/** The materials every livery shares. */
const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  chrome: { color: "#c9cdd0", metallic: 0.4, roughness: 0.3 }, lampRim: c("#3a3d40", 0.6), reflector: c("#aab2b6", 0.3), socket: c("#b4b8ba", 0.45), wiper: c("#a5a9ab", 0.5), rail: c("#c6cacb", 0.4), bracket: c("#a5a9aa", 0.55),
  groove: c("#4a4e51", 0.75), roofSeam: c("#4b5053", 0.8), gutter: c("#5a5f62", 0.7), pocket: c("#17181a", 0.9),
  inox: { color: "#6b614d", metallic: 0.4, roughness: 0.5 }, inoxRib: { color: "#7f745f", metallic: 0.45, roughness: 0.45 }, inoxFrame: c("#a9a79f", 0.45),
  logo: c("#b8175a", 0.4), logoInk: WHITE, crestRed: c("#b3262b", 0.5), crestGold: c("#d9a531", 0.45), navy: c("#28305c", 0.5), ink: c("#3f454a", 0.6), white: WHITE,
  bogie: c("#3d3934", 0.85), bogieLight: c("#5b554c", 0.8), gear: c("#5a5247", 0.8), wheel: c("#3c3732", 0.75), tyre: c("#6f6962", 0.55), underframe: c("#232323", 0.85), spring: c("#4a443d", 0.75),
  steel: c("#8f9293", 0.45), stepBar: c("#8d8a83", 0.6), rubberStack: c("#38352f", 0.9), rust: c("#6b4a38", 0.8), pipe: c("#5f5b53", 0.8), hose: c("#1d1e20", 0.85), signal: c("#b3252a", 0.6),
  bufferCase: c("#4f555a", 0.7), bufferHead: c("#35373a", 0.7), bufferWear: c("#463a35", 0.8), coupling: c("#33322f", 0.8), plough: c("#6a6863", 0.8), tankStrap: c("#5d6163", 0.65),
  pantograph: c("#3d3b3a", 0.65), pantoArm: c("#45423f", 0.6), insulator: c("#2f2a28", 0.5), breaker: c("#35373a", 0.6), bar: c("#4d4a47", 0.55), roofBox: c("#5f6467", 0.75), horn: c("#4a4d4f", 0.5), louvre: c("#24272a", 0.85), slat: c("#7c8387", 0.65),
};

interface LiveryBb22200 extends Bb22200Paint {
  title: string;
  palette: Record<string, MaterialSpec>;
  /** The photograph the paint and the running number are read from (assets/sncf-bb22200). */
  photo: string;
  lodSide: readonly LodBand[];
  lodEnd: readonly LodBand[];
  /** Paint of the walls beyond the cab doors, when it is not the sides'. */
  lodCab?: readonly LodBand[];
}

const BACK = NEZ.wallEnd;
/** The lines the liveries turn on, |u| at height y: the beton's diagonal, the Fret's sweep and its panel. */
const inner = (y: number): number => 4.495 + 0.963 * (y - 2.006), outer = (y: number): number => 5.12 + 0.805 * (y - 2.22);
const cabEdge = (y: number): number => 5.565 + 0.7255 * (y - 2.601), sweep = (y: number): number => 5.963 - 0.632 * (y - 2.654);
/** The Fret panel's slant: the green ends on it over the lip. */
const slant = (y: number): number => 2.485 + 0.5757 * (1.996 - y);
const GREEN: readonly [number, number] = [FOOT + 0.01, SHELF];
/** The far band's end on the roof edge's band. */
const TOP = HEAD_Y;

export const BB22200_LIVERIES: Record<string, LiveryBb22200> = {
  beton: {
    title: "Beton", scheme: "beton", number: "122342",
    photo: "photo-bb-22342-a-amiens-28-juillet-2015.jpg",
    palette: {
      body: c("#b2b6b7", 0.55), orange: c("#ee7526", 0.45), cabGrey: c("#687075", 0.5), roofGrey: c("#7c8286", 0.65), lower: c("#4e5458", 0.6), hood: c("#6d7376", 0.7),
      hanger: c("#7d7f7c", 0.65), tank: c("#8d9091", 0.55), plateEdge: c("#c3c7c8", 0.45), plateField: c("#2a2c2f", 0.5), plateInk: c("#e4e6e6", 0.4), boxField: c("#6b6a62", 0.6),
    },
    skin: {
      nose: [[FOOT, 1.99, "body"], [1.99, 2.22, "orange"], [2.22, SHELF, "body"]],
      cab: [[FOOT, SHELF, "body"], [SHELF, HEAD_Y, "cabGrey"]],
      wall: [[FOOT, HEAD_Y, "body"]],
    },
    foot: "body", eave: "body", roof: "roofGrey", beam: ["orange", "lower", 1.24], grid: "orange",
    face: "body", rail: "rail", ledge: "bracket",
    fields: [
      { mat: "orange", polys: [
        ...both(rect(outer(1.99), 1.99, BACK, 2.22), [[inner(1.99), 1.99], [outer(1.99), 1.99], [outer(2.22), 2.22], [outer(TOP), TOP], [inner(3.1), 3.1]]),
        [[-inner(3.1), 3.1], [inner(3.1), 3.1], [outer(TOP), TOP], [-outer(TOP), TOP]],
      ] },
      { mat: "cabGrey", polys: both([[cabEdge(2.6), 2.6], [BACK, 2.6], [BACK, TOP], [cabEdge(TOP), TOP]]) },
      { mat: "lower", polys: both([[6.127, 1.1], [DROP, SILL], [7.4, 0.86], [BEAM, BEAM_Y], [BEAM, 1.1]]) },
    ],
    // the pale roof edge and the band beside the doors give way to the band across the nose
    lodSide: [[0, 3.1, "body"], [3.1, TOP, "orange"], [TOP, 5, "roofGrey"]],
    lodEnd: [[0, FOOT, "lower"], [FOOT, 1.99, "body"], [1.99, 2.22, "orange"], [2.22, SHELF, "body"], [SHELF, TOP, "cabGrey"], [TOP, 5, "roofGrey"]],
    lodCab: [[0, SHELF, "body"], [SHELF, TOP, "cabGrey"], [TOP, 5, "roofGrey"]],
  },
  enVoyage: {
    title: "En Voyage", scheme: "enVoyage", number: "522266",
    photo: "photo-bb22266-en-livree-en-voyage.jpg",
    palette: {
      body: SILVER, blue: c("#3d95da", 0.4), sky: c("#a9cdec", 0.5), haze: c("#8f9cb4", 0.55), sand: c("#b7a48f", 0.6), inox: c("#7b7872", 0.5), inoxRib: c("#98958f", 0.45), greyBand: c("#8b9195", 0.45), roofGrey: c("#959a9e", 0.6), lower: c("#a7acaf", 0.55), hood: c("#7f8487", 0.7),
      hanger: c("#8f9496", 0.6), tank: c("#8d9091", 0.55), plateEdge: WHITE, plateField: c("#3d95da", 0.4), plateInk: WHITE, boxField: c("#3d95da", 0.4),
    },
    skin: {
      nose: [[FOOT, 1.915, "blue"], [1.915, 1.95, "white"], [1.95, 2.13, "greyBand"], [2.13, SHELF, "body"]],
      cab: [[FOOT, HEAD_Y, "body"]],
      wall: [[FOOT, 1.915, "sky"], [1.915, 1.95, "white"], [1.95, HEAD_Y, "body"]],
    },
    foot: "sky", eave: "body", roof: "roofGrey", beam: ["blue", "lower", 1.3], grid: "blue",
    face: "blue", rail: "rail", ledge: "blue",
    fields: [
      { mat: "blue", polys: both([[5.9, SILL + 0.075], [BACK, SILL + 0.075], [BACK, 1.915], [6.3, 1.915]], [[BACK, SILL + 0.075], [BEAM, SILL + 0.075], [BEAM, FOOT], [BACK, FOOT]]) },
      { mat: "greyBand", polys: both(rect(BACK, 1.95, BACK - 0.55, 2.05)) },
      { mat: "white", polys: [rect(-DROP, SILL, DROP, SILL + 0.04)] },
      // the blurred view from a train window: a hazy skyline, sand below it, pale clouds and streaks
      { mat: "haze", polys: [[[-5.9, 1.72], [-3.2, 1.66], [-1.4, 1.7], [-3.4, 1.8], [-5.9, 1.83]], [[-1.0, 1.74], [1.6, 1.64], [4.9, 1.7], [1.6, 1.76]]] },
      { mat: "sand", polys: [[[-5.9, 1.13], [-0.9, 1.13], [-2.2, 1.3], [-5.9, 1.36]], [[1.2, 1.13], [3.2, 1.13], [2.3, 1.46], [1.6, 1.36]]] },
      { mat: "white", polys: [[[-5.9, 1.55], [-4.6, 1.47], [-3.3, 1.55], [-4.6, 1.63]], [[-3.3, 1.85], [-1.7, 1.81], [0.3, 1.86], [-1.7, 1.9]], [[1.15, 1.8], [2.4, 1.78], [4.6, 1.84], [2.4, 1.9]], [[0.75, 1.13], [0.87, 1.13], [0.62, 1.62], [0.55, 1.62]], [[3.45, 1.13], [3.6, 1.13], [3.36, 1.64], [3.28, 1.64]], [[4.2, 1.13], [4.29, 1.13], [4.12, 1.66], [4.06, 1.66]]] },
      { mat: "lower", polys: both([[DROP, SILL + 0.04], [BEAM, SILL + 0.04], [BEAM, BEAM_Y], [7.4, 0.86], [DROP, SILL]]) },
    ],
    lodSide: [[0, 1.915, "sky"], [1.915, EAVE, "body"], [EAVE, 5, "roofGrey"]],
    lodEnd: [[0, 1.3, "lower"], [1.3, 1.915, "blue"], [1.915, 1.95, "white"], [1.95, 2.13, "greyBand"], [2.13, EAVE, "body"], [EAVE, 5, "roofGrey"]],
    lodCab: [[0, SILL + 0.05, "lower"], [SILL + 0.05, 1.915, "blue"], [1.915, EAVE, "body"], [EAVE, 5, "roofGrey"]],
  },
  fret: {
    title: "Fret", scheme: "fret", number: "422369",
    photo: "photo-bb-22369-a-mericourt-depot-lens-20-aout-2009.jpg",
    palette: {
      body: c("#868a8d", 0.55), green: c("#1f9e74", 0.45), roofGrey: c("#6f7478", 0.65), lower: c("#64686c", 0.6), hood: c("#676b6e", 0.7),
      hanger: c("#7a7e84", 0.6), tank: c("#7d848c", 0.55), plateEdge: WHITE, plateField: c("#1f9e74", 0.45), plateInk: WHITE, boxField: c("#1f9e74", 0.45),
    },
    skin: {
      nose: [[FOOT, SHELF, "green"]],
      cab: [[FOOT, SHELF, "green"], [SHELF, HEAD_Y, "body"]],
      wall: [[FOOT, HEAD_Y, "body"]],
    },
    foot: "lower", eave: "body", roof: "roofGrey", beam: ["lower", "lower", 1.24],
    face: "green", rail: "green", ledge: "lower",
    fields: [
      { mat: "green", polys: [
        // from the nose to the panel at the reader's left, over the cab door up to its window's foot
        [[-BACK, GREEN[0]], [-slant(GREEN[0]), GREEN[0]], [-slant(TOP), TOP], [-sweep(TOP), TOP], [-sweep(2.6), 2.6], [-BACK, 2.6]],
        // the short field at the other end
        rect(6.74, GREEN[0], BACK, 2.6),
      ] },
      { mat: "white", polys: [[[-slant(1.092), 1.092], [0.15, 1.092], [0.68, 1.988], [-slant(1.988), 1.988]], [[-slant(3.13), 3.13], [1.4, 3.13], [1.46, TOP], [-slant(TOP), TOP]]] },
    ],
    eaveFields: [
      { mat: "green", polys: [[[-sweep(TOP), TOP], [-slant(TOP), TOP], [-slant(EAVE), EAVE], [-sweep(EAVE), EAVE]]] },
      { mat: "white", polys: [[[-slant(TOP), TOP], [1.46, TOP], [1.55, EAVE], [-slant(EAVE), EAVE]]] },
    ],
    lodSide: [[0, FOOT, "lower"], [FOOT, EAVE, "body"], [EAVE, 5, "roofGrey"]],
    lodEnd: [[0, FOOT, "lower"], [FOOT, SHELF, "green"], [SHELF, EAVE, "body"], [EAVE, 5, "roofGrey"]],
    lodCab: [[0, FOOT, "lower"], [FOOT, SHELF, "green"], [SHELF, EAVE, "body"], [EAVE, 5, "roofGrey"]],
  },
};

export const BB22200_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(BB22200_LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): LiveryBb22200 => BB22200_LIVERIES[resolveParams(BB22200_PARAMS, v).livery!]!;

/** The SNCF BB 22200 in a livery. */
export function sncfBb22200(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), m = new MeshBuilder({ ...PALETTE, ...l.palette });
  m.scope("body", () => bb22200Body(m, l));
  for (const e of [-1, 1]) m.scope(e > 0 ? "front cab" : "rear cab", () => bb22200Front(m, e, l));
  m.scope("underframe", () => bb22200Under(m, l));
  m.scope("roof equipment", () => bb22200Roof(m));
  return m;
}

/** The distant model: the same nose, shelf and roof from the tables and the hood. */
export function sncfBb22200Lod(v?: ParamValues, budget = 100): MeshBuilder {
  const l = liveryOf(v), small = (w: LodRect): LodRect => ({ ...w, optional: (w.u[1] - w.u[0]) * (w.y[1] - w.y[0]) });
  const parts: LodPart[] = [
    { draw: (m) => m.scope("running gear", () => { for (const x of [-PIVOT, PIVOT]) lodBogie(m, x, HALF_BASE + WHEEL_R + 0.2, SILL); }) },
    { draw: (m) => m.scope("resistor hood", () => lodRoofBox(m, "hood", HOOD.x[0], HOOD.x[1], 0.82, 0.5, CROWN - 0.1, 4.31)) },
  ];
  return fitLod({
    palette: { ...PALETTE, ...l.palette },
    shells: [{
      y0: SILL, tip: [[SILL, BEAM], [FOOT, 8.37], [2.13, 8.47], [2.42, 8.4], [SHELF, 7.835], [HEAD_Y, 7.99], [EAVE, 7.98], [SHOULDER, 7.75]],
      hw: [[SILL, W], [HEAD_Y, W], [EAVE, 1.42], [SHOULDER, 1.22]],
      side: l.lodSide, end: l.lodEnd, roof: l.roof, ...(l.lodCab ? { cab: { x: 5.8, side: l.lodCab } } : {}),
      endWindows: windowBands([-1, 1].map((s) => ({ u: s > 0 ? [SCREEN.z[0], SCREEN.z[1]] as const : [-SCREEN.z[1], -SCREEN.z[0]] as const, y: SCREEN.y })), 0.4),
      sideWindows: [{ u: [GRILLE.x[0], GRILLE.x[1]], y: GRILLE.y, mat: "inoxRib", optional: 30 }, small({ u: [DOOR.window[0], DOOR.window[1]], y: [DOOR.window[2], DOOR.window[3]], mat: "lodGlass", mirror: true })],
    }],
    parts,
  }, budget);
}
