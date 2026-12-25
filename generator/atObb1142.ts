// The OBB 1042/1142 (proc-vehicle-obb-1142), the SGP Bo'Bo' 15 kV 16.7 Hz universal locomotive of
// 1963-1977 (the 1142 the 1042.531 - 707 rebuilt for push-pull service): its liveries and its distant
// model. The body is drawn by atObb1142Body.ts, the running gear and the roof by atObb1142Under.ts, both
// measured on photographs (assets/obb-1142/SOURCES.md; docs/models/austria-locos.md).
//
// Two liveries: traffic red with the light grey band, the grey cab cap and the "Pflatsch" emblem (the 1987
// scheme the 1142 wore longest: 1142 668, 694), and the delivery paint, blood orange with ivory lines
// (1142 679, 1042.517).

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { ELECTRIC_LOCO_CATALOG } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import { fitLod, lodBands, lodBogie, lodRoofBox, lodSideBox, windowBands, type LodPart, type LodRect } from "./lodKit.ts";
import { ARCH, BEAM, BOX, CAB_WINDOW, CROWN, EAVE, FOOT, LIP, OPENING, PIVOT, SCREEN, W, obb1142End, obb1142Shell, obb1142Side, obb1142Spec, type Obb1142Paint } from "./atObb1142Body.ts";
import { CASING, HALF_BASE, WHEEL_R, obb1142Roof, obb1142Under } from "./atObb1142Under.ts";

/** The materials both liveries share. */
const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  rim: c("#2c2e31", 0.6), chrome: { color: "#c3c7ca", metallic: 0.35, roughness: 0.3 }, reflector: c("#b9c0c4", 0.3), bulb: c("#8d979d", 0.3), alloy: { color: "#b9bcbd", metallic: 0.25, roughness: 0.4 },
  louvre: c("#26282b", 0.85), slat: c("#8f8a7d", 0.65), seam: c("#2b2526", 0.8), pocket: c("#141516", 0.9), wiper: c("#b4b7b8", 0.45), bracket: c("#a8abac", 0.5),
  bogie: c("#3b3a37", 0.85), bogieLight: c("#55534e", 0.8), steel: c("#a4a7a8", 0.45), spring: c("#45443f", 0.75), wheel: c("#4b4640", 0.75), tyre: c("#77736c", 0.55), underframe: c("#232425", 0.85),
  bufferCase: c("#5b5a56", 0.7), bufferHead: c("#3a3a39", 0.7), bufferWear: c("#26272a", 0.6), coupling: c("#33332f", 0.8), hose: c("#1d1e20", 0.85), hoseRed: c("#b3252a", 0.6),
  pipe: c("#3f3e3a", 0.8), plough: c("#45433f", 0.8), ladder: c("#5a5955", 0.75), step: c("#64635e", 0.75), bolt: c("#7a7974", 0.6), drip: c("#3a3c3e", 0.75),
  casingRim: c("#7b7d7c", 0.7), grate: c("#5b5d5e", 0.75), hatch: c("#4d4f50", 0.8), roofSeam: c("#505354", 0.8),
  pantograph: c("#5e332f", 0.6), pantoArm: c("#73352f", 0.55), insulator: c("#3f2a24", 0.45), bushing: c("#7d2f2a", 0.45), breaker: c("#54241f", 0.5),
  white: c("#f2f2ee", 0.5),
};

interface Livery1142 extends Obb1142Paint {
  title: string;
  palette: Record<string, MaterialSpec>;
  /** The photograph the paint and the running number are read from (assets/obb-1142). */
  photo: string;
}

export const OBB1142_LIVERIES: Record<string, Livery1142> = {
  trafficRed: {
    title: "Traffic red",
    photo: "photo-tfz-1142-694-080502.jpg",
    number: "1142 694-7",
    palette: {
      red: c("#d42a24"), light: c("#cfd0cb", 0.55), cap: c("#5b5e62", 0.6), skirt: c("#4b4e51", 0.7), roof: c("#6d7072", 0.75), casing: c("#64676a", 0.75),
    },
    // the light band runs on under the lip as a narrow strip, on the walls alone
    side: [[FOOT, 1.325, "skirt"], [1.325, 1.84, "light"], [1.84, EAVE, "red"], [EAVE, 4.2, "roof"]],
    end: [[FOOT, LIP, "skirt"], [LIP, 1.84, "light"], [1.84, 2.5, "red"], [2.5, EAVE, "cap"], [EAVE, 4.2, "roof"]],
    roof: "roof", skirt: "skirt", barrel: "cap", shield: "cap", front: "red", lampBase: "light", lip: "drip", eaveLine: "drip",
    ink: "white", frontInk: "red", capSweep: "cap",
    emblemAt: [4.69, 2.12, 0.405], numberAt: [3.77, 1.98, 0.14],
  },
  bloodOrange: {
    title: "Blood orange",
    photo: "photo-obb-1142-679-bei-der-lagergasse.jpg",
    number: "1142 679-8",
    palette: {
      red: c("#d24a26"), ivory: c("#e9dfbd", 0.55), skirt: c("#3a3b3d", 0.7), roof: c("#d8ceae", 0.75), casing: c("#cbc2a4", 0.75),
    },
    // ivory lines at the lip, under the windows and along the eave, the whole way round
    side: [[FOOT, 1.4, "skirt"], [1.4, LIP + 0.02, "ivory"], [LIP + 0.02, 2.42, "red"], [2.42, 2.49, "ivory"], [2.49, EAVE, "red"], [EAVE, 4.2, "roof"]],
    end: [[FOOT, 1.4, "skirt"], [1.4, LIP + 0.02, "ivory"], [LIP + 0.02, 2.42, "red"], [2.42, 2.49, "ivory"], [2.49, EAVE, "red"], [EAVE, 4.2, "roof"]],
    roof: "roof", skirt: "skirt", barrel: "roof", shield: "red", front: "red", lampBase: "red", lip: "ivory", eaveLine: "ivory",
    ink: "ivory", frontInk: "ivory",
    // the emblem before the cab door, the number near the middle
    emblemAt: [6.47, 2.095, 0.405], numberAt: [0.03, 1.605, 0.13],
  },
};

export const OBB1142_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(OBB1142_LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Livery1142 => OBB1142_LIVERIES[resolveParams(OBB1142_PARAMS, v).livery!]!;

/** The OBB 1142 in a livery. */
export function obb1142(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), m = new MeshBuilder({ ...PALETTE, ...l.palette });
  m.scope("body", () => {
    m.scope("shell", () => obb1142Shell(m, l));
    for (const s of [-1, 1] as const) m.scope(s > 0 ? "right side" : "left side", () => obb1142Side(m, s, l));
  });
  for (const e of [-1, 1] as const) m.scope(e > 0 ? "front cab" : "rear cab", () => obb1142End(m, e, l));
  m.scope("underframe", () => obb1142Under(m, l.skirt));
  m.scope("roof equipment", () => obb1142Roof(m));
  return m;
}

/** The distant model: the same walls, arches as the gap over each bogie, the box between them, the raised casing. */
export function obb1142Lod(v?: ParamValues, budget = 100): MeshBuilder {
  const l = liveryOf(v), sp = obb1142Spec(l), tip = sp.tip;
  const small = (w: LodRect): LodRect => ({ ...w, optional: (w.u[1] - w.u[0]) * (w.y[1] - w.y[0]) });
  const parts: LodPart[] = [
    { draw: (m) => m.scope("box between the bogies", () => lodSideBox(m, l.skirt, [[-BOX[1], BOX[2]], [BOX[1], BOX[2]], [BOX[0], ARCH], [-BOX[0], ARCH]], -W, W)) },
    { draw: (m) => m.scope("running gear", () => { for (const x of [-PIVOT, PIVOT]) lodBogie(m, x, HALF_BASE + WHEEL_R + 0.2, ARCH); }) },
    { draw: (m) => m.scope("raised casing", () => lodRoofBox(m, "casing", -CASING.x[0], CASING.x[0], CASING.w[0], CASING.w[1], CROWN - 0.12, CASING.y[1])) },
  ];
  const op = OPENING.pitch * 5 + OPENING.w / 2;
  return fitLod({
    palette: { ...PALETTE, ...l.palette },
    shells: [{
      y0: ARCH, tip: [[ARCH, BEAM - 0.1], [FOOT, tip(FOOT)], [2.5, tip(2.5)], [EAVE, tip(EAVE)], [3.7, 7.0], [CROWN, 6.2]],
      hw: [[ARCH, W], [EAVE, W], [3.7, 1.24], [CROWN, 0.5]],
      side: lodBands(l.side, ARCH, CROWN), end: lodBands(l.end, ARCH, CROWN), roof: l.roof,
      endWindows: windowBands([-1, 1].map((s) => ({ u: s > 0 ? [SCREEN.inner[0], SCREEN.outer[0]] as const : [-SCREEN.outer[0], -SCREEN.inner[0]] as const, y: SCREEN.y })), 0.4),
      sideWindows: [{ u: [-op, op], y: OPENING.y, mat: "slat", optional: 30 }, small({ u: CAB_WINDOW.x, y: CAB_WINDOW.y, mat: "lodGlass", mirror: true })],
    }],
    parts,
  }, budget);
}

/** The design's registry entry (generator/atLocos.ts): 83.5 t, 4,000 kW one-hour rating, 150 km/h. */
export const OBB1142_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-obb-1142", title: "OBB 1142", build: obb1142, buildLod: obb1142Lod, params: OBB1142_PARAMS,
  game: { weight: 83.5, power: 4000, maxspeed: 150, accel: null }, catalog: ELECTRIC_LOCO_CATALOG, references: "obb-1142",
};
