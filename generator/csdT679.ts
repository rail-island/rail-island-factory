// The CKD T 679.0 (from 1988 class 776) "Pomeranc": a Co'Co' diesel-electric
// locomotive, 27 built by CKD Praha from 1962, the T 678.0 with a steam
// generator for passenger trains. The vlakosimdb model csd_t_679 is this class,
// not the M62 (T 679.1, veh-cd-781). It is painted as the preserved T 679.019,
// the one number every colour photograph of this livery shows.
//
// Body: csdT679Body.ts; apron, bogies, brackets and tank: csdT679Under.ts; both
// measured on photographs (assets/csd-t679/SOURCES.md). Of the vlakosimdb
// drawing the lengths hold (scaled by K to the published 18.0 m over the
// buffers), its heights do not: it stands 0.5 m too tall at the eaves.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { runningNumber } from "./cd163.ts";
import { DIESEL_PALETTE, paint as C, type Band, type PlanBody } from "./dieselParts.ts";
import type { ParamValues } from "./design.ts";
import { LOD_GLASS } from "./lodKit.ts";
import { locoLod, planBodyLod, screen } from "./lodLocos.ts";
import { lerpTable } from "./czElectricKit.ts";
import { CAB_BACK, CROWN, EAVES, FILTER, FOOT, PROFILE, SCREEN, TIP, csdT679Body, half } from "./csdT679Body.ts";
import { PIVOT, csdT679Under } from "./csdT679Under.ts";

const PALETTE: Record<string, MaterialSpec> = {
  ...DIESEL_PALETTE,
  orange: C("#ee6426"),
  cream: C("#efe3bd"),
  creamDark: C("#d3c69e"),
  brown: C("#6a463c"),
  rail: C("#a9a59d"),
  railDark: C("#57524d"),
  grey: C("#8b8e83"),
  greyDark: C("#6a6d64"),
  slat: C("#c6c6c0"),
  filterMesh: C("#5d423a", 0.8),
  filterBar: C("#8a7268", 0.8),
  skylight: { ...C("#6b5c50", 0.3), glass: true },
  plateLight: C("#dcdccf"),
  badgeRed: C("#b02a30"),
  bogie: C("#4a4a43", 0.8),
  bogieEdge: C("#66675d", 0.75),
  spring: C("#3f3f3c", 0.7),
  under: C("#2c2c2a", 0.85),
  buffer: C("#33332f", 0.7),
  exhaustRust: C("#74483d", 0.8),
  lampRim: C("#b9b6ab", 0.4),
  // the two ribbed marker lamps: grey glass that shows red at the tail of the train
  lampRibbed: { ...C("#8f8d80", 0.45), lamp: { role: "tail" } },
  horn: { color: "#b99a5a", metallic: 0.4, roughness: 0.4 },
  cockRed: C("#c03325", 0.6),
  cockYellow: C("#d8b02a", 0.6),
};

/** The photographed locomotive in the CSD numbering (a Kryspin number, no check digit). */
export const T679_NUMBER = "T 679.019";
/** The 1988 number the same locomotive took (with its check digit). */
export const T679_NUMBER_1988 = runningNumber("776", "019");
/** The locomotive writes it in two sizes: the class large, the serial small. */
const PAINTED = ["T679", "019"] as const;

/** The scale of the vlakosimdb drawing along x (dieselComparison.ts). */
export const K = 0.95;

/** The CSD T 679.0 "Pomeranc", orange, cream and brown. */
export function csdT6790(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => csdT679Body(m, PAINTED));
  csdT679Under(m);
  return m;
}

const LOD_SIDE: Band[] = [[1.6, EAVES, "orange"], [EAVES, 5, "cream"]];
const LOD_CAB: Band[] = [[1.6, 2.2, "orange"], [2.2, 5, "cream"]];
/** The body for distant views: the leaning flat face, the round roof in two slopes; the triangles go to the paint. */
const LOD_BODY: PlanBody = {
  tip: (y) => TIP - lerpTable(PROFILE, y),
  half: (y) => half(y),
  end: (y) => [[0, 0], [0.1, half(y)]],
  heights: [1.6, EAVES, 3.7, CROWN - 0.05],
  face: LOD_CAB,
  side: LOD_SIDE,
  top: "cream",
};

/**
 * The T 679.0 for distant views (docs/models/lod.md, lodLocos.ts): the cream cabs over
 * the orange, the brown band and the long filter window.
 */
export function csdT6790Lod(_params?: ParamValues, budget = 100): MeshBuilder {
  const shell = planBodyLod(LOD_BODY, {
    endWindows: screen(SCREEN.z[0], SCREEN.z[1], SCREEN.y[0], SCREEN.y[1]),
    sideWindows: [
      { u: [FILTER.x[0], FILTER.x[1]], y: [FILTER.y[0], FILTER.y[1]], mat: "filterMesh" },
    ],
  });
  return locoLod({
    palette: { ...PALETTE, [LOD_GLASS]: PALETTE.glass! },
    shells: [shell],
    boxes: [
      // the brown band under the shell, one box over the whole length: four walls, never given up
      { name: "brown band", mat: "brown", x: [-TIP, TIP], y: [FOOT, 1.6], w: 1.5, top: false },
      // the cream cabs, a sheet's thickness over the orange sides
      ...[-1, 1].map((e) => ({ name: "cab", mat: "cream", x: e > 0 ? [CAB_BACK, 8.4] as const : [-8.4, -CAB_BACK] as const, y: [2.24, EAVES] as const, w: 1.485, top: false as const })),
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 2.7, top: FOOT })),
  }, budget);
}
