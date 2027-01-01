// The JNR class DD51 centre-cab diesel-hydraulic (1962, B-2-B, 18.0 m; docs/models/jnr-locos.md):
// its liveries, the assembly and the distant model. The body is drawn in jnrDd51Body.ts, what it
// stands on in jnrDd51Under.ts. One photographed locomotive a livery: DD51 842 as it ran in 2019
// (JNR red, its rails and columns bright metal) and DD51 1093 in the Hokutosei's blue and gold.
// Metres, +X toward the hood end "1", +Y up, +Z right, rail top at y = 0.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { DIESEL_PALETTE, paint } from "./dieselParts.ts";
import type { Band } from "./cd163.ts";
import { czShellLod, locoLod, screen, sideWindows, type LocoBox } from "./lodLocos.ts";
import { lodBands, type LodShell } from "./lodKit.ts";
import { bodyHalf, CAB, CABINET, cabShell, cabSpec, CAB_WINDOWS, DECK, HOOD, LINE, NOSE, noseSpec, roofGear, SCREEN, WINDOW_Y } from "./jnrDd51Body.ts";
import { BEAM, bogie, COUPLER, SILL, TANK, TRUCK, underHalf } from "./jnrDd51Under.ts";

export const DD51_LENGTH = COUPLER * 2;

export interface Dd51Livery {
  title: string;
  number: string;
  palette: Record<string, MaterialSpec>;
  /** Hood paint by height (sides), to the roof. */
  hood: readonly Band[];
  /** Cab paint by height: the sides with the roof over them, and the end walls up to the brow. */
  cab: readonly Band[];
  cabEnd: readonly Band[];
  /** The same from afar: the line alone, without its thin edge. */
  lodHood: readonly Band[];
  lodCab: readonly Band[];
  /** The paint under the number at the windows' end of the cab side, over the line: bands by height. */
  numberField: readonly Band[];
  /** Materials: the body, its line, the face over the line, the roof and its edge, seams and hinges, the cabinets' lids. */
  body: string;
  line: string;
  brow: string;
  roof: string;
  roofEdge: string;
  seam: string;
  hinge: string;
  lid: string;
  /** The exhaust column, the hoops over the hood joints, the lamp housings' rims, the windows' rims. */
  column: string;
  hoop: string;
  lampRim: string;
  windowRim: string;
  numberMat: string;
  numberSide: string;
  /** The end loops, the rail along the roof edges, the cab's handrails, the low rail over the beam, the lamp brackets. */
  rails: string;
  gutter: string;
  doorRail: string;
  lowRail: string;
  bracket: string;
  /** The running board's edge, the end beams, the steps' edges, the pipe under the sill, the coupler. */
  edge: string;
  beam: string;
  step: string;
  pipe: string;
  coupler: string;
  /** The radiator mesh under, on and over the line, its wires and bars. */
  mesh: readonly [string, string, string];
  wire: string;
  /** The slots of the hood louvres, in the shade of their slats. */
  louvre: string;
  meshBar: string;
  /** Mesh in the cabinets along the hoods (842 in 2019) instead of plain doors. */
  boxMesh: boolean;
  /** A louvred shutter in the cab side's second window; the bright duct beside the column. */
  shutter: boolean;
  duct: boolean;
  /** Clear-view discs in the windscreens, the low covers on the cab roof (Hokkaido). */
  clearView: boolean;
  ventilators: boolean;
  /** The plate with the marker lamps' holders on the end loops, and the chain between them. */
  marker: boolean;
  /** A round train headboard on each hood end (its face and rim). */
  headboard?: readonly [string, string];
}

const PALETTE: Record<string, MaterialSpec> = {
  ...DIESEL_PALETTE,
  lampRed: { ...paint("#651217", 0.25), lamp: { role: "tail" } },
  ddFrame: paint("#232426", 0.8),
  ddTank: paint("#2e2f31", 0.8),
  ddLid: paint("#47484a", 0.85),
  ddPlough: paint("#2b2c2e", 0.8),
  ddWalk: paint("#4a4b4c", 0.9),
  ddDark: paint("#2c2d2f", 0.75),
  ddSlot: paint("#1d1e20", 0.9),
  ddLouvre: paint("#5b5350", 0.85),
  ddWhite: paint("#efefea", 0.45),
  ddHousing: paint("#9a9d9f", 0.5),
  ddHousingLit: paint("#c3c5c5", 0.5),
};

const [Y0, Y1] = LINE;

export const DD51_LIVERIES: Record<string, Dd51Livery> = {
  jnr: {
    title: "JNR red", number: "DD51 842",
    palette: {
      ddRed: paint("#dc3a1c"), ddRedSeam: paint("#8c2413", 0.7), ddRedHinge: paint("#bb3019", 0.6), ddGrey: paint("#868b90", 0.55), ddRoof: paint("#7f8488", 0.65),
      ddLine: paint("#f0f0ea", 0.45), ddNum: paint("#2f3337", 0.5), ddBeam: paint("#74777a", 0.6), ddEdge: paint("#8d9193", 0.5), ddSilver: { color: "#c6cace", metallic: 0.5, roughness: 0.3 },
      ddMeshRed: paint("#7c2c1e", 0.8), ddMeshLine: paint("#a09b92", 0.8), ddMeshGrey: paint("#5f6265", 0.8), ddWire: paint("#5e2218", 0.8), ddCoupler: paint("#8f8b84", 0.6),
    },
    hood: [[0, Y0, "ddRed"], [Y0, Y1, "ddLine"], [Y1, 9, "ddGrey"]],
    cab: [[0, Y0, "ddRed"], [Y0, Y1, "ddLine"], [Y1, CAB.eave, "ddRed"], [CAB.eave, 9, "ddRoof"]],
    cabEnd: [[0, Y0, "ddRed"], [Y0, Y1, "ddLine"], [Y1, 9, "ddRed"]],
    lodHood: [[0, Y0, "ddRed"], [Y0, Y1, "ddLine"], [Y1, 9, "ddGrey"]], lodCab: [[0, CAB.eave, "ddRed"], [CAB.eave, 9, "ddRoof"]],
    numberField: [[Y0, Y1, "ddRed"]],
    body: "ddRed", line: "ddLine", brow: "ddGrey", roof: "ddRoof", roofEdge: "ddGrey", seam: "ddRedSeam", hinge: "ddRedHinge", lid: "ddRedSeam",
    column: "ddSilver", hoop: "ddGrey", lampRim: "ddLine", windowRim: "rubber", numberMat: "ddNum", numberSide: "ddSilver",
    rails: "ddSilver", gutter: "ddSilver", doorRail: "ddWhite", lowRail: "ddHousing", bracket: "ddRed",
    edge: "ddEdge", beam: "ddBeam", step: "ddWhite", pipe: "ddWhite", coupler: "ddCoupler",
    mesh: ["ddMeshRed", "ddMeshLine", "ddMeshGrey"], wire: "ddWire", louvre: "ddLouvre", meshBar: "ddRed", boxMesh: true, shutter: true, duct: true, clearView: false, ventilators: false, marker: true,
  },
  hokutosei: {
    title: "Hokutosei blue", number: "DD51 1093",
    palette: {
      ddBlue: paint("#21439a"), ddBlueSeam: paint("#152a60", 0.7), ddBlueHinge: paint("#1b3884", 0.6), ddGold: { color: "#c98f4c", metallic: 0.3, roughness: 0.4 },
      ddRoof: paint("#3b3d40", 0.75), ddNum: paint("#25272b", 0.5), ddBeam: paint("#5c5650", 0.75), ddMeshDark: paint("#3c3a39", 0.8), ddMeshGold: paint("#6e5a43", 0.8), ddWire: paint("#2c2b2b", 0.8), ddCoupler: paint("#4b4540", 0.8),
    },
    hood: [[0, Y0, "ddBlue"], [Y0, Y0 + 0.022, "ddGold"], [Y0 + 0.022, Y0 + 0.04, "ddBlue"], [Y0 + 0.04, Y1, "ddGold"], [Y1, 2.915, "ddBlue"], [2.915, 9, "ddRoof"]],
    cab: [[0, Y0, "ddBlue"], [Y0, Y0 + 0.022, "ddGold"], [Y0 + 0.022, Y0 + 0.04, "ddBlue"], [Y0 + 0.04, Y1, "ddGold"], [Y1, CAB.eave, "ddBlue"], [CAB.eave, 9, "ddRoof"]],
    cabEnd: [[0, Y0, "ddBlue"], [Y0, Y0 + 0.022, "ddGold"], [Y0 + 0.022, Y0 + 0.04, "ddBlue"], [Y0 + 0.04, Y1, "ddGold"], [Y1, 9, "ddBlue"]],
    lodHood: [[0, Y0, "ddBlue"], [Y0, Y1, "ddGold"], [Y1, 9, "ddBlue"]], lodCab: [[0, CAB.eave, "ddBlue"], [CAB.eave, 9, "ddRoof"]],
    numberField: [],
    body: "ddBlue", line: "ddGold", brow: "ddBlue", roof: "ddRoof", roofEdge: "ddRoof", seam: "ddBlueSeam", hinge: "ddBlueHinge", lid: "ddRoof",
    column: "ddBlue", hoop: "ddBlue", lampRim: "ddGold", windowRim: "rubber", numberMat: "ddNum", numberSide: "ddNum",
    rails: "ddWhite", gutter: "ddWhite", doorRail: "ddWhite", lowRail: "ddHousing", bracket: "ddDark",
    edge: "ddWhite", beam: "ddBeam", step: "ddWhite", pipe: "ddFrame", coupler: "ddCoupler",
    mesh: ["ddMeshDark", "ddMeshGold", "ddMeshDark"], wire: "ddWire", louvre: "ddLouvre", meshBar: "ddBlueSeam", boxMesh: false, shutter: false, duct: false, clearView: true, ventilators: true, marker: false,
    headboard: ["ddBlue", "ddWhite"],
  },
};

// ---------------------------------------------------------------------------
// The model

export function buildDd51(l: Dd51Livery): MeshBuilder {
  const m = new MeshBuilder({ ...PALETTE, ...l.palette });
  const half = (): void => {
    m.scope("body", () => bodyHalf(m, l));
    m.scope("roof gear", () => roofGear(m, l));
    m.scope("underframe", () => underHalf(m, l));
  };
  m.scope("cab", () => cabShell(m, l));
  m.scope("end 1", half);
  m.scope("end 2", () => m.turned(0, half));
  m.scope("trucks", () => {
    m.scope("front truck", () => bogie(m, TRUCK.x, TRUCK.base, true));
    m.scope("middle truck", () => bogie(m, 0, TRUCK.midBase, false));
    m.scope("rear truck", () => bogie(m, -TRUCK.x, TRUCK.base, true));
  });
  return m;
}

// ---------------------------------------------------------------------------
// The distant model

export function dd51Lod(l: Dd51Livery, budget = 100): MeshBuilder {
  const shells: LodShell[] = [];
  const nose = noseSpec(l);
  const from = HOOD.x0, half = (NOSE.face - from) / 2;
  // from afar the radiator end and the hood are one plain box, which leaves the triangles for the line
  const w = HOOD.half;
  for (const e of [1, -1])
    shells.push(czShellLod({ ...nose, heights: [DECK, 2.95], xc: e * (from + half), tip: () => half, hw: () => w, endPlan: () => [[0, 0], [w, 0]], ends: [e] },
      { side: lodBands(l.lodHood, DECK, 2.95), end: lodBands(l.lodHood, DECK, 2.95) }));
  const cab = cabSpec(l);
  shells.push(czShellLod({ ...cab, heights: [DECK, CAB.eave, 3.74], endPlan: () => [[0, 0], [1, 0]] }, { side: lodBands(l.lodCab, DECK, CAB.top), end: lodBands([[0, 9, l.body]], DECK, CAB.top),
    endWindows: screen(SCREEN.z0, SCREEN.z1, SCREEN.y0, SCREEN.y1),
    sideWindows: sideWindows([{ u: [CAB_WINDOWS[0]![0], CAB_WINDOWS[1]![1]], y: WINDOW_Y }], 0.3, true),
  }));
  const ends = [-1, 1];
  const boxes: LocoBox[] = [
    { name: "frame", mat: l.edge, x: [-BEAM.x, BEAM.x], y: [1.02, DECK], w: SILL.half, top: "ddWalk" },
    ...ends.map((e): LocoBox => ({ name: "end beam", mat: l.beam, x: e > 0 ? [BEAM.x - 0.2, BEAM.x] : [-BEAM.x, -BEAM.x + 0.2], y: [0.2, SILL.foot], w: BEAM.half, top: false, optional: 40 })),
    ...ends.map((e): LocoBox => ({ name: "column", mat: l.column, x: e > 0 ? [CAB.half - 0.05, 2.5] : [-2.5, -CAB.half + 0.05], y: [2.97, 3.78], w: 0.22, optional: 30 })),
    ...ends.map((e): LocoBox => ({ name: "fuel tank", mat: "ddTank", x: e > 0 ? [TANK.x0, TANK.x1] : [-TANK.x1, -TANK.x0], y: [TANK.foot, SILL.foot], w: 1.2, top: false, optional: 20 })),
    { name: "cabinets", mat: l.body, x: [-CABINET.x1, CABINET.x1], y: [DECK, CABINET.top], w: CABINET.out, optional: 35 },
  ];
  const reach = TRUCK.base / 2 + 0.56;
  return locoLod({
    palette: { ...PALETTE, ...l.palette },
    shells,
    boxes,
    gear: [{ xc: TRUCK.x, half: reach, top: 1.02 }, { xc: 0, half: TRUCK.midBase / 2 + 0.5, top: 1.02 }, { xc: -TRUCK.x, half: reach, top: 1.02 }],
  }, budget);
}
