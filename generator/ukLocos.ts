// British diesel and electric locomotives on the box locomotive kit (stated
// with worldLocoKit.ts), at their real size on the W6a gauge: the Class 47
// and the Class 86. The Classes 37, 55 and 66 have their own modules, brClass37.ts,
// brClass55.ts and brClass66.ts. See docs/models/uk-trains.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { boxLocoLod, buildBoxLoco, type EndItem, type LocoSpec, type SideItem, type Table } from "./boxLocoKit.ts";
import { c, lerpTable } from "./czElectricKit.ts";
import { DIESEL_LOCO_CATALOG, ELECTRIC_LOCO_CATALOG } from "./cd163.ts";
import { liveryParams, liverySpec, locoGame, paramsOf, type Liveries } from "./frLocos.ts";
import type { WorldLoco } from "./worldLocoKit.ts";
import { CLASS37_PARAMS, brClass37, brClass37Lod } from "./brClass37.ts";
import { CLASS55_PARAMS, brClass55, brClass55Lod } from "./brClass55.ts";
import { CLASS66_PARAMS, brClass66, brClass66Lod } from "./brClass66.ts";

export { brClass37, brClass37Lod, brClass55, brClass55Lod };

type Body = Omit<WorldLoco, "palette" | "side" | "number">;
const GREY = c("#5a5d60", 0.6);
const coCo = (pivot: number, base: number, r: number) => [[-pivot, [-base, 0, base], r], [pivot, [-base, 0, base], r]] as const;
/** Paint bands over a body: [top, colour] pairs from the sill up. */
const bands = (body: Body, number: string, ...list: Array<[number, string]>): WorldLoco => {
  const palette: WorldLoco["palette"] = { grey: GREY };
  const side: Array<[number, number, string]> = [[1.0, body.y0 + 0.25, "grey"]];
  let y = body.y0 + 0.25;
  list.forEach(([top, colour], i) => { palette[`p${i}`] = c(colour); side.push([y, top, `p${i}`]); y = top; });
  return { ...body, palette, side, number };
};
const GREEN = "#1f4d2e", LIGHT_GREEN = "#8fb48a", BR_BLUE = "#1d3f80";

const C47: Body = { length: 19.38, W: 1.36, y0: 1.2, roof: 3.76, nose: "raked", bogies: coCo(5.25, 1.75, 0.57), exhausts: [-1.0], room: { kind: "grilles", n: 5, y: [2.4, 3.2] } };
const C86: Body = { length: 17.83, W: 1.36, y0: 1.25, roof: 3.85, nose: "flat", bogies: [[-4.6, [-1.45, 1.45], 0.58], [4.6, [-1.45, 1.45], 0.58]], pantograph: "singleArm", pantographX: 4.3, room: { kind: "grilles", n: 4, y: [2.4, 3.2] } };

const L: Record<string, Liveries> = {
  c47: { twoToneGreen: { title: "Two-tone green", loco: bands(C47, "D1500", [1.75, LIGHT_GREEN], [4.2, GREEN]) }, brBlue: { title: "BR blue", loco: bands(C47, "47 401", [4.2, BR_BLUE]) }, intercity: { title: "InterCity", loco: bands(C47, "47 828", [1.75, "#3a3d40"], [1.85, "#c8102e"], [2.7, "#f1f1ee"], [4.2, "#3a3d40"]) } },
  c86: { brBlue: { title: "BR blue", loco: bands(C86, "86 101", [4.2, BR_BLUE]) }, intercity: { title: "InterCity", loco: bands(C86, "86 229", [1.75, "#3a3d40"], [1.85, "#c8102e"], [2.7, "#f1f1ee"], [4.2, "#3a3d40"]) } },
};

/**
 * The cab front drawn apart (the kit's raked end is one shape): the Class 47's raked
 * end with the headcode panel in the cab roof's dome over the windscreen.
 */
interface Front {
  /** The end's centre line from the frame's |x| N, the shell's bottom y0 and the roof. */
  tip: (N: number, y0: number, roof: number) => Table;
  /** End items replacing the kit's top headlight. */
  brow?: (spec: LocoSpec) => EndItem[];
}

const FRONTS: Record<string, Front> = {
  c47: {
    tip: (N, y0, roof) => [[y0, N], [y0 + (roof - y0) * 0.4, N], [roof - 0.3, N - 0.5], [roof - 0.1, N - 0.72], [roof, N - 1.0]],
    brow: (spec) => {
      const head = Math.max(...spec.endItems.filter((i) => i.kind === "window").map((i) => i.y[1]));
      return [{ kind: "paint", name: "headcode panel", z: [-0.42, 0.42], y: [head + 0.06, head + 0.27], mat: "plate", layer: 1 }];
    },
  },
};

/** The wall's end at height y: the tip less the plan's corner setback. */
const wallAt = (s: LocoSpec, y: number) => {
  const plan = s.endPlan(y, lerpTable(s.hw, y));
  return lerpTable(s.tip, y) - plan[plan.length - 1]![1];
};

/** A spec with its own cab front; the cab door and side window move back until they stay on the side wall. */
function withFront(spec: LocoSpec, f: Front | undefined): LocoSpec {
  if (!f) return spec;
  const N = spec.beam, roof = spec.hw[spec.hw.length - 1]![0];
  const out: LocoSpec = {
    ...spec,
    tip: f.tip(N, spec.y0, roof),
    endItems: f.brow ? [...spec.endItems.filter((i) => i.name !== "top headlight"), ...f.brow(spec)] : spec.endItems,
  };
  const cab = spec.sideItems.filter((i) => i.name === "cab door" || i.name === "cab window");
  const need = Math.max(0, ...cab.map((i) => i.x[1] + 0.12 - Math.min(...[i.y[0], (i.y[0] + i.y[1]) / 2, i.y[1]].map((y) => wallAt(out, y)))));
  if (need > 0) out.sideItems = spec.sideItems.map((i): SideItem => (cab.includes(i) ? { ...i, x: [i.x[0] - need, i.x[1] - need] } : i));
  return out;
}

const P: Record<string, ParamSpec[]> = { ...Object.fromEntries(Object.entries(L).map(([k, l]) => [k, liveryParams(l)])), c55: CLASS55_PARAMS, c66: CLASS66_PARAMS };
/** A UK locomotive's box-loco spec, its own cab front applied (c47, c86). */
export const ukLocoSpec = (k: string, v?: ParamValues): LocoSpec => withFront(liverySpec(L[k]!, P[k]!, v), FRONTS[k]);
const b = (k: string, v?: ParamValues): MeshBuilder => buildBoxLoco(ukLocoSpec(k, v));
const lod = (k: string, v?: ParamValues): MeshBuilder => boxLocoLod(ukLocoSpec(k, v));

export function brClass47(v?: ParamValues): MeshBuilder { return b("c47", v); }
export function brClass47Lod(v?: ParamValues): MeshBuilder { return lod("c47", v); }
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
