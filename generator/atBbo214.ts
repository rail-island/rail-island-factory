// The BBO 214 (proc-vehicle-bbo-214, Floridsdorf, 1928-1936), Austria's largest
// express steam locomotive, a 1'D2' h2 (2-8-4 Berkshire) with its four-axle
// tender, drawn on the steam kit (steamLoco.ts) as the preserved 12.10 (built
// 1936). The engine is atBbo214Engine.ts, the tender atBbo214Tender.ts, their
// paints and shared parts atBbo214Parts.ts; references and what each photograph
// gives in assets/bbo-214/SOURCES.md, the account in docs/models/austria-locos.md.

import { resolveParams, type GameProperties, type ParamValues, type ProceduralDesign } from "./design.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import { buildLoco, type LocoSpec } from "./steamLoco.ts";
import { steamLocoLod } from "./lodSteam.ts";
import { STEAM_CATALOG, UNIT_PARAM } from "./steamLocos.ts";
import { engine, engineLod } from "./atBbo214Engine.ts";
import { tender, tenderLod } from "./atBbo214Tender.ts";

/** The engine's or tender's spec, by the `unit` parameter's value. */
export function bbo214Spec(unit: string): LocoSpec {
  return unit === "tender" ? tender() : engine();
}

const unitOf = (v?: ParamValues) => resolveParams([UNIT_PARAM], v).unit!;
export function bbo214(v?: ParamValues): MeshBuilder { return buildLoco(bbo214Spec(unitOf(v))); }
export function bbo214Lod(v?: ParamValues): MeshBuilder { return steamLocoLod(unitOf(v) === "tender" ? tenderLod() : engineLod()); }

/** 123.5 t in service (the 1936 batch), 2,162 kW indicated, 120 km/h; the tender 60 t. */
const GAME: GameProperties = { weight: 123.5, power: 2162, maxspeed: 120, accel: null, variants: [{ params: { unit: "tender" }, weight: 60, power: 0 }] };

/** The registry entry (generator/atLocos.ts). */
export const BBO214_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-bbo-214", title: "BBO 214", build: bbo214, buildLod: bbo214Lod, params: [UNIT_PARAM],
  game: GAME, catalog: STEAM_CATALOG, references: "bbo-214",
};
