// The OBB 1044/1144 (proc-vehicle-obb-1144), the SGP / ELIN / BBC / Siemens Bo'Bo' 15 kV 16.7 Hz universal
// locomotive of 1974-1995 (the 1144 its push-pull rebuild): its liveries and its distant model. The body is
// drawn by atObb1144Body.ts, the running gear and the roof by atObb1144Under.ts, both measured on photographs
// (assets/obb-1144/SOURCES.md; docs/models/austria-locos.md).
//
// Two liveries: traffic red with the grey cab cap, the light grey band and the OBB lettering, with the later
// corrugated roof grilles (1144 259, 2017), and the delivery paint, blood orange with ivory lines and the
// "Pflatsch" emblem, with the first, barred grilles and a red lamp under the top headlight (1044.20, 1985).

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { ELECTRIC_LOCO_CATALOG } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import { fitLod, lodBands, lodBogie, lodRoofBox, windowBands, type LodPart, type LodRect } from "./lodKit.ts";
import { BELT, CAB_WINDOW, DECK, FOOT, GUTTER, LIP, MACHINE, PORTHOLE, SCREEN, W, grilleOf, obb1144End, obb1144Shell, obb1144Side, obb1144Spec, type Obb1144Paint } from "./atObb1144Body.ts";
import { HALF_BASE, PIVOT, WHEEL_R, obb1144Roof, obb1144Under } from "./atObb1144Under.ts";

/** The materials both liveries share. */
const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  rim: c("#26282b", 0.6), chrome: { color: "#c3c7ca", metallic: 0.35, roughness: 0.3 }, reflector: c("#c3cacc", 0.3), louvre: c("#1f2022", 0.85), seam: c("#2b2526", 0.8), pocket: c("#141516", 0.9), wiper: c("#a9acad", 0.45), bracket: c("#5d6062", 0.6), yellow: c("#e3b22a", 0.6),
  bogie: c("#33322f", 0.85), bogieLight: c("#5b5851", 0.8), steel: c("#b4b6b5", 0.45), spring: c("#45443f", 0.75), wheel: c("#393631", 0.75), tyre: c("#54504a", 0.55), axleDisc: c("#8a867c", 0.65), underframe: c("#232425", 0.85),
  bufferCase: c("#4f4e4b", 0.7), bufferHead: c("#47474a", 0.7), bufferWear: c("#3a3a3c", 0.6), coupling: c("#33332f", 0.8), hose: c("#1d1e20", 0.85), hoseRed: c("#b3252a", 0.6),
  ladder: c("#5d5b54", 0.75), step: c("#77756c", 0.75), bolt: c("#7a7974", 0.6), drip: c("#2e3032", 0.75), box: c("#4a473f", 0.8), boxLight: c("#67645a", 0.8),
  deck: c("#4c4e4f", 0.8), whistle: c("#6d6f70", 0.7),
  pantograph: c("#5f3a37", 0.6), pantoArm: c("#7a3936", 0.55), insulator: c("#33251f", 0.45), bushing: c("#3b2f2b", 0.5), breaker: c("#4d4a47", 0.6),
  white: c("#f2f2ee", 0.5),
};

interface Livery1144 extends Obb1144Paint {
  title: string;
  palette: Record<string, MaterialSpec>;
  /** The photograph the paint and the running number are read from (assets/obb-1144). */
  photo: string;
}

export const OBB1144_LIVERIES: Record<string, Livery1144> = {
  trafficRed: {
    title: "Traffic red",
    photo: "photo-2017-10-12-288-obb-1144-259-9-at-wiener-neustadt-hauptbahnho.jpg",
    number: "1144 259", sideNumber: "1144 259-9", sideCode: "A-OBB 9181",
    palette: {
      red: c("#cf1f26"), light: c("#d4d5d1", 0.55), cap: c("#62666a", 0.6), skirt: c("#4a4d51", 0.7), roof: c("#62666a", 0.7), edge: c("#6b6e70", 0.7), plough: c("#56544e", 0.8), mirror: c("#e33328", 0.5),
      ribRed: c("#bb1b23", 0.45), ribLight: { color: "#c3c6c6", metallic: 0.3, roughness: 0.45 }, ring: c("#c4343a", 0.5), casing: c("#8f8c82", 0.7), casingDark: c("#5a5851", 0.8),
    },
    side: [[FOOT, LIP, "skirt"], [LIP, 1.848, "light"], [1.848, 3.43, "red"], [3.43, 4.2, "cap"]],
    end: [[FOOT, LIP, "skirt"], [LIP, 1.848, "light"], [1.848, BELT, "red"], [BELT, 4.2, "cap"]],
    skirt: "skirt", roof: "roof", gutter: "cap", front: "red", lampBase: "light", lip: "light", ink: "white",
    ribs: ["ribRed", "ribLight", 1.848], ribTop: 2.484,
    corrugated: true, lettering: true, capSweep: "cap", redLamp: false,
  },
  bloodOrange: {
    title: "Blood orange",
    photo: "photo-30-07-85-munchen-hbf-obb-1044-20-12488955244.jpg",
    number: "1044.20", sideNumber: "1044.20",
    palette: {
      red: c("#d8481f"), ivory: c("#e9dfbd", 0.55), skirt: c("#2b2b2c", 0.7), roof: c("#6d6f70", 0.75), edge: c("#3f4041", 0.7), plough: c("#3a3936", 0.8), mirror: c("#e65a30", 0.5), plate: c("#a8361a"),
      ribRed: c("#cb421b", 0.5), ring: c("#b13512", 0.5), casing: c("#6d6f70", 0.75), casingDark: c("#4a4c4d", 0.8),
    },
    // ivory lines at the lip, under the windscreens and under the gutter, the whole way round
    side: [[FOOT, LIP - 0.012, "skirt"], [LIP - 0.012, 1.452, "ivory"], [1.452, 2.483, "red"], [2.483, 2.597, "ivory"], [2.597, 3.446, "red"], [3.446, 3.496, "ivory"], [3.496, 4.2, "red"]],
    end: [[FOOT, LIP - 0.012, "skirt"], [LIP - 0.012, 1.452, "ivory"], [1.452, 2.483, "red"], [2.483, 2.597, "ivory"], [2.597, 3.446, "red"], [3.446, 3.496, "ivory"], [3.496, 4.2, "red"]],
    skirt: "skirt", roof: "roof", gutter: "red", front: "red", lampBase: "red", lip: "ivory", ink: "ivory",
    ribs: ["ribRed", "ribRed", 1.848], ribTop: 2.46,
    corrugated: false, lettering: false, redLamp: true, loops: "ivory",
  },
};

export const OBB1144_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(OBB1144_LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Livery1144 => OBB1144_LIVERIES[resolveParams(OBB1144_PARAMS, v).livery!]!;

/** The OBB 1144 in a livery. */
export function obb1144(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), m = new MeshBuilder({ ...PALETTE, ...l.palette });
  m.scope("body", () => {
    m.scope("shell", () => obb1144Shell(m, l));
    for (const s of [-1, 1] as const) m.scope(s > 0 ? "right side" : "left side", () => obb1144Side(m, s, l));
  });
  for (const e of [-1, 1] as const) m.scope(e > 0 ? "front cab" : "rear cab", () => obb1144End(m, e, l));
  m.scope("underframe", () => obb1144Under(m, l.skirt));
  m.scope("roof equipment", () => obb1144Roof(m, l.corrugated));
  return m;
}

/** The distant model: the same walls and leaning ends, the raised grilles as one casing between the cab roofs. */
export function obb1144Lod(v?: ParamValues, budget = 100): MeshBuilder {
  const l = liveryOf(v), sp = obb1144Spec(l), tip = sp.tip, [foot, ridge] = grilleOf(l.corrugated);
  const small = (w: LodRect): LodRect => ({ ...w, optional: (w.u[1] - w.u[0]) * (w.y[1] - w.y[0]) });
  const parts: LodPart[] = [
    { draw: (m) => m.scope("running gear", () => { for (const x of [-PIVOT, PIVOT]) lodBogie(m, x, HALF_BASE + WHEEL_R + 0.1, FOOT); }) },
    { draw: (m) => m.scope("roof grilles", () => lodRoofBox(m, "casing", -MACHINE, MACHINE, foot[0], ridge[0], GUTTER, ridge[1])) },
  ];
  return fitLod({
    palette: { ...PALETTE, ...l.palette },
    shells: [{
      y0: FOOT, tip: [[FOOT, tip(FOOT)], [BELT, tip(BELT) - 0.08], [GUTTER, tip(GUTTER) - 0.08], [DECK - 0.03, 6.8]],
      hw: [[FOOT, W], [GUTTER, W], [DECK - 0.03, 1.0]],
      side: lodBands(l.side, FOOT, DECK), end: lodBands(l.end, FOOT, DECK), roof: l.roof,
      endWindows: windowBands([-1, 1].map((s) => ({ u: s > 0 ? [SCREEN.inner[0], SCREEN.outer[0]] as const : [-SCREEN.outer[0], -SCREEN.inner[0]] as const, y: SCREEN.y })), 0.4),
      sideWindows: [small({ u: CAB_WINDOW.x, y: CAB_WINDOW.y, mat: "lodGlass", mirror: true }), ...PORTHOLE.x.map((x) => small({ u: [x - 0.22, x + 0.22], y: [PORTHOLE.y - 0.22, PORTHOLE.y + 0.22], mat: "lodGlass", mirror: true }))],
    }],
    parts,
  }, budget);
}

/** The design's registry entry (generator/atLocos.ts): 84 t, the 5,280 kW one-hour rating, 140 km/h as a 1144. */
export const OBB1144_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-obb-1144", title: "OBB 1144", build: obb1144, buildLod: obb1144Lod, params: OBB1144_PARAMS,
  game: { weight: 84, power: 5280, maxspeed: 140, accel: null }, catalog: ELECTRIC_LOCO_CATALOG, references: "obb-1144",
};
