// Taiwan Railway's General Electric electrics (type E42C, built from 1977): the E200 with a motor-alternator
// feeding the coaches, the E300 without it and the lighter, faster-geared E400, 97 locomotives of one body.
// One design; `series` picks the class as one photographed unit wears it: E218, E338 or E410
// (assets/tra-e200/SOURCES.md). The shape is measured in traE200Shape.ts; the ends are drawn in
// traE200Face.ts, the sides in traE200Body.ts, the roof in traE200Roof.ts, what is below in traE200Under.ts.
// See docs/models/tra-e200.md.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { enumParam } from "./emuParts.ts";
import { c } from "./czElectricKit.ts";
import { ELECTRIC_LOCO_CATALOG } from "./cd163.ts";
import { locoLod, type LocoBox } from "./lodLocos.ts";
import { CAB, COUPLER, CROWN, FOOT, HUMP, LINE, SCREEN, SHOULDER, SIDE_WINDOW, TIP, V_FOOT, at, vee, type GeClass, type GeStripes } from "./traE200Shape.ts";
import { traE200End } from "./traE200Face.ts";
import { traE200Body } from "./traE200Body.ts";
import { traE200Roof } from "./traE200Roof.ts";
import { traE200Bogies, traE200Under } from "./traE200Under.ts";

const PAINTS: Record<string, MaterialSpec> = {
  orange: c("#d9582b", 0.45), orangeDark: c("#b9451f", 0.55), cream: c("#e9d9bd", 0.45), creamDark: c("#c8b496", 0.6), white: c("#f3f1ea", 0.45),
  roofTan: c("#a68d72", 0.75), seam: c("#7a4a35", 0.7), under: c("#26272a", 0.85), black: c("#1f2021", 0.6), beam: c("#34363a", 0.75), hazard: c("#e8b51d", 0.5),
  rubber: c("#17181a", 0.7), screenGlass: { color: "#34424c", metallic: 0.3, roughness: 0.1, glass: true }, sideGlass: { color: "#2a3035", metallic: 0.3, roughness: 0.12, glass: true },
  frameWhite: c("#dcd9d0", 0.4), plateBlack: c("#131416", 0.45), plateRim: c("#26272b", 0.6), notice: c("#ddc433", 0.5),
  lampHead: { color: "#e9ecec", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#6d1a24", roughness: 0.25, lamp: { role: "tail" } }, lampRim: { color: "#a7a49c", metallic: 0.3, roughness: 0.35 }, lampRing: c("#3b3431", 0.6), lampBox: c("#8d7d68", 0.6),
  wiperArm: { color: "#b9bcbd", metallic: 0.3, roughness: 0.4 }, hose: c("#202123", 0.8), hoseRed: c("#b0263a", 0.5), plugRed: c("#b52732", 0.5), plugWhite: c("#dfe0dd", 0.5), lidRed: c("#7e2c29", 0.6), cableYellow: c("#b9ac3a", 0.6), valve: { color: "#c3c5c4", metallic: 0.3, roughness: 0.45 },
  iron: c("#4d4a47", 0.65), ironDark: c("#2f2f31", 0.75), tread: c("#3a3735", 0.6), wheelPlate: c("#262423", 0.75),
  bogie: c("#645a4f", 0.8), bogieDark: c("#2c2b2b", 0.85), boxCover: c("#85786a", 0.75), equalizer: c("#554d45", 0.8), spring: c("#857868", 0.7), pipe: c("#544a40", 0.75), step: c("#4c4a48", 0.75),
  caseGrey: c("#4a4742", 0.75), caseSeam: c("#232324", 0.8), tank: c("#544d42", 0.7),
  porcelain: c("#b4b9b7", 0.35), porcelainPale: c("#d9dcda", 0.35), capRed: c("#9c3a2c", 0.6), busbar: c("#c9ad8e", 0.5), louvre: c("#26221f", 0.85), slat: c("#55483e", 0.8), caseCream: c("#c2b199", 0.65), hornTan: c("#a08768", 0.6),
  pantograph: { color: "#4b4f52", metallic: 0.2, roughness: 0.6 }, carbon: c("#232426", 0.7),
};

/** E218's stripes; E338 wears its own, painted by hand like all of them. */
const STRIPES: GeStripes = { lean: 0.75, yellow: [[0.25, 0.44], [0.64, 0.82], [1.04, 1.22], [1.41, 1.6], [1.8, 2.05]] };

/** The classes, each as its photographed unit: its cab windows and, on the E200 and E400, the jumpers that feed the coaches. */
export const TRA_GE_CLASSES: Record<string, GeClass> = {
  e200: { number: "E218", window: "renewed", jumpers: "plugRed", stripes: STRIPES, rim: false },
  e300: { number: "E338", window: "quarterLight", jumpers: "none", stripes: { lean: 0.95, yellow: [[0.13, 0.32], [0.51, 0.71], [0.89, 1.09], [1.28, 1.47], [1.67, 1.88]] }, rim: false },
  e400: { number: "E410", window: "quarterLight", jumpers: "plugWhite", stripes: STRIPES, rim: true },
};
export const TRA_E200_PARAMS: ParamSpec[] = [enumParam("series", "Variant", { e200: "E200", e300: "E300", e400: "E400" })];
const classOf = (v?: ParamValues): GeClass => TRA_GE_CLASSES[String(resolveParams(TRA_E200_PARAMS, v).series)]!;

export function traE200(v?: ParamValues): MeshBuilder {
  const g = classOf(v), m = new MeshBuilder(PAINTS);
  m.scope("body", () => {
    traE200Body(m, g);
    for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => traE200End(m, e, g));
    traE200Under(m);
  });
  m.scope("bogies", () => traE200Bogies(m));
  m.scope("roof equipment", () => traE200Roof(m));
  return m;
}

/** The three classes from far off: the vee of the front, the two screens, the V in steps, the stripes' yellow and the grilles; the classes look alike there. */
export function traE200Lod(v?: ParamValues): MeshBuilder {
  resolveParams(TRA_E200_PARAMS, v);
  const w = CAB[0]![1], tip = (d: number): number => TIP - d;
  const side = [[FOOT, LINE.cream, "orange"], [LINE.cream, SHOULDER, "cream"], [SHOULDER, CROWN, "roofTan"]] as const;
  const steps: ReadonlyArray<readonly [number, number]> = [[0, 0.35], [0.35, 0.8], [0.8, 1.4]];
  return locoLod({
    palette: PAINTS,
    shells: [{
      y0: FOOT, hw: [[FOOT, w], [LINE.belt, 1.474], [SHOULDER, 1.405], [CROWN, 0.55]],
      tip: [[FOOT, tip(0)], [LINE.belt, tip(0.07)], [SHOULDER, tip(0.4)], [CROWN, tip(0.9)]],
      setback: [[FOOT, vee(0) * w + 0.12], [CROWN, 0.2]],
      side, end: [[FOOT, LINE.belt, "orange"], [LINE.belt, CROWN, "cream"]], roof: "roofTan",
      endWindows: [
        ...[-1, 1].map((s) => ({ u: (s > 0 ? [SCREEN.lat[0], SCREEN.head] : [-SCREEN.head, -SCREEN.lat[0]]) as [number, number], y: SCREEN.y, mat: "lodGlass" })),
        ...steps.flatMap(([a, b]) => [-1, 1].map((s) => ({ u: (s > 0 ? [a, b] : [-b, -a]) as [number, number], y: [at(V_FOOT, a), at(V_FOOT, b) + 0.12] as [number, number], mat: "cream" }))),
      ],
      sideWindows: [-1, 1].map((e) => ({ u: (e > 0 ? [SIDE_WINDOW.rear, 7.0] : [-7.0, -SIDE_WINDOW.rear]) as [number, number], y: SIDE_WINDOW.y, mat: "lodGlass" })),
    }],
    boxes: [
      ...[-1, 1].map((e): LocoBox => ({ name: "plough", mat: "black", x: e > 0 ? [6.95, 7.6] : [-7.6, -6.95], y: [0.2, FOOT], w: 1.35, top: false })),
      { name: "box", mat: "caseGrey", x: [-2.06, 1.2], y: [0.35, FOOT], w: 1.4, top: false },
      { name: "grilles", mat: "louvre", x: [HUMP.x[0], HUMP.x[1]], y: [CROWN - 0.3, CROWN + 0.04], w: 1.1, optional: 20 },
      { name: "couplers", mat: "iron", x: [-COUPLER.x, COUPLER.x], y: [0.7, 1.02], w: 0.2, top: false, optional: 30 },
    ],
    gear: [-1, 1].map((e) => ({ xc: e * 4.52, half: 2.1, top: FOOT })),
  }, 200);
}

export const TRA_E200_DESIGNS: ProceduralDesign[] = [
  {
    id: "proc-vehicle-tra-e200", title: "TRA E200", build: traE200, buildLod: traE200Lod, lodTriangles: 200, params: TRA_E200_PARAMS,
    // 2,800 kW continuous from six GE761 motors; the E400 is 92 t and was geared for 130 km/h
    game: { weight: 96, power: 2800, maxspeed: 110, accel: null, variants: [{ params: { series: "e400" }, weight: 92, maxspeed: 130 }] },
    catalog: ELECTRIC_LOCO_CATALOG, references: "tra-e200",
  },
];
