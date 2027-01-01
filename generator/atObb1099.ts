// The Mariazellerbahn's electric locomotive (proc-vehicle-obb-1099): NOLB E 1-16 of 1911-14, BBO E, OBB
// 1099.001-016, NOVOG E (Krauss Linz and the Austrian Siemens-Schuckert works), a C'C' rod-drive locomotive
// for the 760 mm gauge at 6.5 kV 25 Hz, in the body the OBB gave it in 1959-62: its liveries and its distant
// model. The body is drawn by atObb1099Body.ts, the frame with its truss, the running gear and the roof by
// atObb1099Under.ts, both measured on photographs (assets/obb-1099/SOURCES.md; docs/models/austria-locos.md).
//
// Two liveries, each one photographed unit: 1099.011 in the OBB's blood orange and ivory (Mariazell, December
// 2004), and E 10 in the NOVOG's gold and brown (Mariazell, 2021).

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { ELECTRIC_LOCO_CATALOG, type Band } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import { fitLod, lodBands, lodBogie, lodSideBox, windowBands, type LodPart, type LodRect } from "./lodKit.ts";
import { BELT, CROWN, EAVE, FOOT, LOUVRES, SCREEN, W, WINDOW, obb1099End, obb1099Shell, obb1099Side, obb1099Spec, type Obb1099Paint } from "./atObb1099Body.ts";
import { BOGIE_X, SOLE, TRUSS, obb1099Roof, obb1099Under } from "./atObb1099Under.ts";

/** The materials both liveries share. */
const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  gasket: c("#26211f", 0.8), paneRim: c("#8d9499", 0.45), chrome: { color: "#c3c7ca", metallic: 0.35, roughness: 0.3 }, reflector: c("#a2abaf", 0.3), bulb: c("#8d979d", 0.3),
  louvre: c("#262728", 0.85), pocket: c("#131416", 0.9), hose: c("#232426", 0.85), pipe: c("#55585a", 0.7), rail: c("#a79f8f", 0.5),
  frame: c("#45474a", 0.75), frameEdge: c("#5d6062", 0.7), gear: c("#2a2b2c", 0.8), gearEdge: c("#3f4143", 0.75), disc: c("#4c4a46", 0.65), tank: c("#37393a", 0.75),
  underframe: c("#1b1c1e", 0.9), bolt: c("#74777a", 0.6), ladder: c("#3a3c3e", 0.75), tread: c("#8b8f90", 0.6), coupler: c("#5b5d5f", 0.55),
  tyre: c("#55504b", 0.5), wheel: c("#2f2b29", 0.75), steel: c("#9a9c9c", 0.45), rod: c("#77736c", 0.5), rodRed: c("#9a3a2e", 0.6), spring: c("#4b4d4f", 0.7),
  red: c("#c62a22", 0.55), green: c("#2f6b3a"), white: c("#f2f0ea", 0.5), copper: c("#7a4a38", 0.5), insulator: c("#4a3226", 0.45),
};

export interface Livery1099 extends Obb1099Paint {
  title: string;
  palette: Record<string, MaterialSpec>;
  /** The photograph the paint and the running number are read from (assets/obb-1099). */
  photo: string;
  /** The truss's posts on the right side, from the middle (they differ from engine to engine). */
  posts: readonly number[];
}

/** The lower colour with a light line at its foot and over its top, a pinstripe of it in the light upper part. */
const BANDS: readonly Band[] = [
  [FOOT, 1.15, "paint"], [1.15, 1.19, "upper"], [1.19, BELT[0], "paint"], [BELT[0], BELT[1], "upper"], [BELT[1], BELT[2], "paint"], [BELT[2], EAVE, "upper"], [EAVE, 3.6, "roof"],
];

export const OBB1099_LIVERIES: Record<string, Livery1099> = {
  bloodOrange: {
    title: "Blood orange",
    photo: "photo-obb-1099-011-mariazell-2004-12-19.jpg",
    palette: {
      paint: c("#d4432a"), paintSeam: c("#9c3020"), upper: c("#e6d8b6"), upperSeam: c("#b9ac8c"), roof: c("#4b4a47", 0.8), darkSlat: c("#4a4a48", 0.7), louvreFrame: c("#dccda9"), slat: c("#dccba4"), louvreGap: c("#9a8a66", 0.7), emblem: c("#e9dfc6", 0.5),
      pantograph: { color: "#8a2f26", metallic: 0.2, roughness: 0.6 }, yellow: c("#c9a437", 0.6), lampBand: c("#2a2b2d", 0.6),
    },
    side: BANDS, number: "1099.011-7", firstLouvre: "darkSlat", louvre: "slat", louvreFrame: "louvreFrame", lowGrille: "paint",
    front: "obb", socket: "yellow", lampRim: "lampBand", posts: [-1.4, 1.17], louvreGap: "louvreGap", wiper: -0.69, shield: "gasket", downPipe: "upper",
  },
  brown: {
    title: "Gold and brown",
    photo: "photo-novog-e10-neulack-gold-braun-im-bahnhof-mariazell.jpg",
    palette: {
      paint: c("#74432f"), paintSeam: c("#4e2c1f"), upper: c("#cf9a3e"), upperSeam: c("#97702c"), roof: c("#c4c4c0", 0.7), louvreFrame: c("#c6c8c6", 0.5), slat: c("#b9bcbb", 0.5), louvreGap: c("#85898a", 0.6),
      pantograph: { color: "#c22a26", metallic: 0.2, roughness: 0.6 }, lampBand: c("#b4b8ba", 0.4),
    },
    side: BANDS, number: "E 10", firstLouvre: "slat", louvre: "slat", louvreFrame: "louvreFrame", lowGrille: "louvreFrame",
    front: "bear", socket: "gearEdge", lampRim: "lampBand", posts: [-1.62, -0.57, 0.85], louvreGap: "louvreGap", wiper: -0.2, shield: "upper", downPipe: "paint",
  },
};

export const OBB1099_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(OBB1099_LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Livery1099 => OBB1099_LIVERIES[resolveParams(OBB1099_PARAMS, v).livery!]!;

/** The OBB 1099 in a livery. */
export function obb1099(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), m = new MeshBuilder({ ...PALETTE, ...l.palette });
  m.scope("body", () => {
    m.scope("shell", () => obb1099Shell(m, l));
    for (const s of [-1, 1] as const) m.scope(s > 0 ? "right side" : "left side", () => obb1099Side(m, s, l));
  });
  for (const e of [-1, 1] as const) m.scope(e > 0 ? "front cab" : "rear cab", () => obb1099End(m, e, l));
  m.scope("underframe", () => obb1099Under(m, l.posts));
  m.scope("roof equipment", () => obb1099Roof(m));
  return m;
}

/** The distant model: the same walls and round ends, the frame, the truss as a dark trapezoid under it, the bogies. */
export function obb1099Lod(v?: ParamValues, budget = 100): MeshBuilder {
  const l = liveryOf(v), tip = obb1099Spec(l).tip;
  const [x1] = TRUSS.end, [x0, y0] = TRUSS.low;
  const small = (w: LodRect, mirror: boolean): LodRect => ({ ...w, mirror, optional: (w.u[1] - w.u[0]) * (w.y[1] - w.y[0]) });
  const parts: LodPart[] = [
    { draw: (m) => m.scope("truss", () => lodSideBox(m, "frame", [[-x0, y0], [x0, y0], [x1, SOLE], [-x1, SOLE]], -1.15, 1.15)) },
    { draw: (m) => m.scope("running gear", () => { for (const x of [-BOGIE_X, BOGIE_X]) lodBogie(m, x, 1.75, SOLE, 0.9); }) },
  ];
  const mat = l.firstLouvre === "slat" ? "slat" : "louvre";
  return fitLod({
    palette: { ...PALETTE, ...l.palette },
    shells: [{
      y0: SOLE, tip: [[SOLE, tip(FOOT)], [2.1, tip(2.1)], [EAVE, tip(EAVE)], [3.24, 4.75], [CROWN, 3.7]],
      hw: [[SOLE, W], [EAVE, W], [3.24, 0.95], [CROWN, 0.3]],
      setback: [[SOLE, 0.45], [EAVE, 0.45], [CROWN, 0.15]],
      side: lodBands([[SOLE, FOOT, "frame"], [FOOT, BELT[0], "paint"], [BELT[0], EAVE, "upper"], [EAVE, 3.6, "roof"]], SOLE, CROWN),
      end: lodBands([[SOLE, FOOT, "frame"], [FOOT, BELT[0], "paint"], [BELT[0], EAVE, "upper"], [EAVE, 3.6, "roof"]], SOLE, CROWN), roof: "roof",
      endWindows: windowBands([{ u: [-SCREEN.z[1], SCREEN.z[1]], y: SCREEN.y }], 0.4),
      sideWindows: [small({ u: WINDOW.x, y: WINDOW.y, mat: "lodGlass" }, false), small({ u: LOUVRES[0], y: WINDOW.y, mat }, false)],
    }],
    parts,
  }, budget);
}

/** The design's registry entry (generator/atLocos.ts): 49.8 t, the 420 kW one-hour rating, 50 km/h (de.wikipedia). */
export const OBB1099_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-obb-1099", title: "OBB 1099", build: obb1099, buildLod: obb1099Lod, params: OBB1099_PARAMS,
  game: { weight: 49.8, power: 420, maxspeed: 50, accel: null }, catalog: ELECTRIC_LOCO_CATALOG, references: "obb-1099",
};
