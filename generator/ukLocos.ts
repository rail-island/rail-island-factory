// British diesel and electric locomotives, at their real size on the W6a gauge. Each class has
// its own module, drawn from photographs: brClass37.ts, brClass47.ts, brClass55.ts, brClass66.ts
// and brClass86.ts. This file lists them. See docs/models/uk-trains.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { DIESEL_LOCO_CATALOG, ELECTRIC_LOCO_CATALOG } from "./cd163.ts";
import { locoGame, paramsOf } from "./frLocos.ts";
import { CLASS37_PARAMS, brClass37, brClass37Lod } from "./brClass37.ts";
import { CLASS47_PARAMS, brClass47, brClass47Lod } from "./brClass47.ts";
import { CLASS55_PARAMS, brClass55, brClass55Lod } from "./brClass55.ts";
import { CLASS66_PARAMS, brClass66, brClass66Lod } from "./brClass66.ts";
import { CLASS86_PARAMS, brClass86, brClass86Lod } from "./brClass86.ts";

// the bundler takes every design's build functions from this module
export { brClass37, brClass37Lod, brClass47, brClass47Lod, brClass55, brClass55Lod, brClass66, brClass66Lod, brClass86, brClass86Lod };

const P: Record<string, ParamSpec[]> = { c47: CLASS47_PARAMS, c55: CLASS55_PARAMS, c66: CLASS66_PARAMS, c86: CLASS86_PARAMS };

const d = (id: string, title: string, k: string, build: (v?: ParamValues) => MeshBuilder, buildLod: (v?: ParamValues) => MeshBuilder, weight: number, power: number, maxspeed: number, electric = false): ProceduralDesign =>
  ({ id: `proc-vehicle-${id}`, title, build, buildLod, ...paramsOf(P[k]!), game: locoGame(weight, power, maxspeed), catalog: electric ? ELECTRIC_LOCO_CATALOG : DIESEL_LOCO_CATALOG, loadingGauge: "uk", references: id });

export const UK_LOCOS: ProceduralDesign[] = [
  d("br-class-55", "Class 55 Deltic", "c55", brClass55, brClass55Lod, 99, 2460, 160),
  { id: "proc-vehicle-br-class-37", title: "Class 37", build: brClass37, buildLod: brClass37Lod, params: CLASS37_PARAMS, game: locoGame(105, 1300, 145), catalog: DIESEL_LOCO_CATALOG, loadingGauge: "uk", references: "br-class-37" },
  d("br-class-47", "Class 47", "c47", brClass47, brClass47Lod, 117, 1925, 153),
  d("br-class-66", "Class 66", "c66", brClass66, brClass66Lod, 126, 2385, 120),
  d("br-class-86", "Class 86", "c86", brClass86, brClass86Lod, 83, 3010, 160, true),
];
