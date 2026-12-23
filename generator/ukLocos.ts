// British diesel and electric locomotives: the Class 86 on the box locomotive kit (stated
// with worldLocoKit.ts), at its real size on the W6a gauge. The Classes 37, 47, 55 and 66
// have their own modules (brClass37.ts, brClass47.ts, brClass55.ts, brClass66.ts).
// See docs/models/uk-trains.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { boxLocoLod, buildBoxLoco, type LocoSpec } from "./boxLocoKit.ts";
import { c } from "./czElectricKit.ts";
import { DIESEL_LOCO_CATALOG, ELECTRIC_LOCO_CATALOG } from "./cd163.ts";
import { liveryParams, liverySpec, locoGame, paramsOf, type Liveries } from "./frLocos.ts";
import type { WorldLoco } from "./worldLocoKit.ts";
import { CLASS37_PARAMS, brClass37, brClass37Lod } from "./brClass37.ts";
import { CLASS47_PARAMS, brClass47, brClass47Lod } from "./brClass47.ts";
import { CLASS55_PARAMS, brClass55, brClass55Lod } from "./brClass55.ts";
import { CLASS66_PARAMS, brClass66, brClass66Lod } from "./brClass66.ts";

// the bundler takes every design's build functions from this module
export { brClass37, brClass37Lod, brClass47, brClass47Lod, brClass55, brClass55Lod, brClass66, brClass66Lod };

type Body = Omit<WorldLoco, "palette" | "side" | "number">;
const GREY = c("#5a5d60", 0.6);
/** Paint bands over a body: [top, colour] pairs from the sill up. */
const bands = (body: Body, number: string, ...list: Array<[number, string]>): WorldLoco => {
  const palette: WorldLoco["palette"] = { grey: GREY };
  const side: Array<[number, number, string]> = [[1.0, body.y0 + 0.25, "grey"]];
  let y = body.y0 + 0.25;
  list.forEach(([top, colour], i) => { palette[`p${i}`] = c(colour); side.push([y, top, `p${i}`]); y = top; });
  return { ...body, palette, side, number };
};
const BR_BLUE = "#1d3f80";

const C86: Body = { length: 17.83, W: 1.36, y0: 1.25, roof: 3.85, nose: "flat", bogies: [[-4.6, [-1.45, 1.45], 0.58], [4.6, [-1.45, 1.45], 0.58]], pantograph: "singleArm", pantographX: 4.3, room: { kind: "grilles", n: 4, y: [2.4, 3.2] } };

const L: Record<string, Liveries> = {
  c86: { brBlue: { title: "BR blue", loco: bands(C86, "86 101", [4.2, BR_BLUE]) }, intercity: { title: "InterCity", loco: bands(C86, "86 229", [1.75, "#3a3d40"], [1.85, "#c8102e"], [2.7, "#f1f1ee"], [4.2, "#3a3d40"]) } },
};

const P: Record<string, ParamSpec[]> = { ...Object.fromEntries(Object.entries(L).map(([k, l]) => [k, liveryParams(l)])), c47: CLASS47_PARAMS, c55: CLASS55_PARAMS, c66: CLASS66_PARAMS };
/** A UK locomotive's box-loco spec (c86). */
const ukLocoSpec = (k: string, v?: ParamValues): LocoSpec => liverySpec(L[k]!, P[k]!, v);
const b = (k: string, v?: ParamValues): MeshBuilder => buildBoxLoco(ukLocoSpec(k, v));
const lod = (k: string, v?: ParamValues): MeshBuilder => boxLocoLod(ukLocoSpec(k, v));

export function brClass86(v?: ParamValues): MeshBuilder { return b("c86", v); }
export function brClass86Lod(v?: ParamValues): MeshBuilder { return lod("c86", v); }

const d = (id: string, title: string, k: string, build: (v?: ParamValues) => MeshBuilder, buildLod: (v?: ParamValues) => MeshBuilder, weight: number, power: number, maxspeed: number, electric = false): ProceduralDesign =>
  ({ id: `proc-vehicle-${id}`, title, build, buildLod, ...paramsOf(P[k]!), game: locoGame(weight, power, maxspeed), catalog: electric ? ELECTRIC_LOCO_CATALOG : DIESEL_LOCO_CATALOG, loadingGauge: "uk", references: id });

export const UK_LOCOS: ProceduralDesign[] = [
  d("br-class-55", "Class 55 Deltic", "c55", brClass55, brClass55Lod, 99, 2460, 160),
  { id: "proc-vehicle-br-class-37", title: "Class 37", build: brClass37, buildLod: brClass37Lod, params: CLASS37_PARAMS, game: locoGame(105, 1300, 145), catalog: DIESEL_LOCO_CATALOG, loadingGauge: "uk", references: "br-class-37" },
  d("br-class-47", "Class 47", "c47", brClass47, brClass47Lod, 117, 1925, 153),
  d("br-class-66", "Class 66", "c66", brClass66, brClass66Lod, 126, 2385, 120),
  d("br-class-86", "Class 86", "c86", brClass86, brClass86Lod, 83, 3010, 160, true),
];
