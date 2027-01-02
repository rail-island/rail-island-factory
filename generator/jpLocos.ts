// JNR locomotives and the Blue Train: the C62 4-6-4 express and the D51 2-8-2
// freight steam locomotives (the steam kit, steamLoco.ts; the C62 is drawn by jnrC62.ts), the C57 4-6-2
// express (jnrC57.ts), the EF66 Bo-Bo-Bo
// electric (jnrEf66.ts), the DD51 centre-cab diesel (its own builder,
// jnrDd51.ts) and the 24-series Blue Train coaches (blueTrain24.ts). Narrow-gauge
// (1,067 mm) prototypes at their real body size on the game's standard-gauge wheelsets (docs/models/jr-kiha40.md, "Gauge"), inside
// the UIC gauge. See docs/models/jnr-locos.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildLoco, type LocoSpec } from "./steamLoco.ts";
import { STEAM_CATALOG, UNIT_PARAM } from "./steamLocos.ts";
import { steamLocoLod } from "./lodSteam.ts";
import { DIESEL_LOCO_CATALOG, ELECTRIC_LOCO_CATALOG } from "./cd163.ts";
import { d51Lod, d51Spec } from "./jnrD51.ts";
import type { D51Variant } from "./jnrD51Parts.ts";
import { d51Tender, d51TenderLod } from "./jnrD51Tender.ts";
import { c57Lod, c57Spec } from "./jnrC57.ts";
import { C57_NUMBERS, type C57Variant } from "./jnrC57Parts.ts";
import { c57Tender, c57TenderLod } from "./jnrC57Tender.ts";
import { c62Engine, c62Far, c62TenderSpec } from "./jnrC62.ts";
import { EF66_PARAMS, jnrEf66, jnrEf66Lod } from "./jnrEf66.ts";
import { BLUE_PARAMS, blueTrain24, blueTrain24Lod } from "./blueTrain24.ts";
import { DD51_LIVERIES, buildDd51, dd51Lod } from "./jnrDd51.ts";
import { COACH_CATALOG } from "./csdCoaches.ts";
import { enumParam } from "./emuParts.ts";

export { BLUE_LENGTH, blueTrain24, blueTrain24Lod } from "./blueTrain24.ts";
export { EF66_LENGTH, jnrEf66, jnrEf66Lod } from "./jnrEf66.ts";

// ---------------------------------------------------------------------------
// Steam: C62 and D51

const D51_PARAMS: ParamSpec[] = [UNIT_PARAM, enumParam("variant", "Type", { standard: "Standard", namekuji: "Namekuji" })];

const c62Tender = (v?: ParamValues): boolean => resolveParams([UNIT_PARAM], v).unit === "tender";
const c62 = (v?: ParamValues): LocoSpec => (c62Tender(v) ? c62TenderSpec() : c62Engine());
const d51 = (v?: ParamValues, far = false): LocoSpec => {
  const p = resolveParams(D51_PARAMS, v);
  const variant = p.variant as D51Variant;
  if (p.unit === "tender") return far ? d51TenderLod(variant) : d51Tender(variant);
  return far ? d51Lod(variant) : d51Spec(variant);
};
const C57_PARAMS: ParamSpec[] = [UNIT_PARAM, enumParam("engine", "Type", { ...C57_NUMBERS })];
const c57 = (v?: ParamValues, far = false): LocoSpec => {
  const p = resolveParams(C57_PARAMS, v);
  const engine = p.engine as C57Variant;
  if (p.unit === "tender") return far ? c57TenderLod(engine) : c57Tender(engine);
  return far ? c57Lod(engine) : c57Spec(engine);
};
export function jnrC57(v?: ParamValues): MeshBuilder { return buildLoco(c57(v)); }
export function jnrC57Lod(v?: ParamValues): MeshBuilder { return steamLocoLod(c57(v, true), 100); }
export function jnrC62(v?: ParamValues): MeshBuilder { return buildLoco(c62(v)); }
export function jnrC62Lod(v?: ParamValues): MeshBuilder { return c62Far(c62Tender(v)); }
export function jnrD51(v?: ParamValues): MeshBuilder { return buildLoco(d51(v)); }
export function jnrD51Lod(v?: ParamValues): MeshBuilder { return steamLocoLod(d51(v, true), 120); }
export const jnrSteamSpec = (id: string, v?: ParamValues): LocoSpec => (id === "proc-vehicle-jnr-c62" ? c62(v) : id === "proc-vehicle-jnr-c57" ? c57(v) : d51(v));

// ---------------------------------------------------------------------------
// DD51: the centre-cab diesel-hydraulic on two powered trucks and an idle one, drawn by its own
// builder (jnrDd51.ts)

const DD51_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", { jnr: "JNR red", hokutosei: "Hokutosei blue" })];
export function jnrDd51(v?: ParamValues): MeshBuilder { return buildDd51(DD51_LIVERIES[resolveParams(DD51_PARAMS, v).livery!]!); }
export function jnrDd51Lod(v?: ParamValues): MeshBuilder { return dd51Lod(DD51_LIVERIES[resolveParams(DD51_PARAMS, v).livery!]!); }

// ---------------------------------------------------------------------------

const steamGame = (weight: number, power: number, maxspeed: number, tender: number, extra: GameProperties["variants"] = []): GameProperties => ({
  weight, power, maxspeed, accel: null, variants: [{ params: { unit: "tender" }, weight: tender, power: 0 }, ...(extra ?? [])],
});

export const JNR_LOCOS: ProceduralDesign[] = [
  { id: "proc-vehicle-jnr-c62", title: "JNR C62", build: jnrC62, buildLod: jnrC62Lod, params: [UNIT_PARAM], game: steamGame(89, 1210, 100, 56), catalog: STEAM_CATALOG, references: "jnr-c62" },
  { id: "proc-vehicle-jnr-d51", title: "JNR D51", build: jnrD51, buildLod: jnrD51Lod, lodTriangles: 200, params: D51_PARAMS, game: steamGame(78, 950, 85, 47, [{ params: { unit: "tender", variant: "namekuji" }, weight: 47, power: 0 }]), catalog: STEAM_CATALOG, references: "jnr-d51" },
  { id: "proc-vehicle-jnr-c57", title: "JNR C57", build: jnrC57, buildLod: jnrC57Lod, params: C57_PARAMS, finishParams: ["engine"], game: steamGame(68, 950, 100, 48), catalog: STEAM_CATALOG, references: "jnr-c57" },
  { id: "proc-vehicle-jnr-ef66", title: "JNR EF66", build: jnrEf66, buildLod: jnrEf66Lod, params: EF66_PARAMS, game: { weight: 101, power: 3900, maxspeed: 110, accel: null }, catalog: ELECTRIC_LOCO_CATALOG, references: "jnr-ef66" },
  { id: "proc-vehicle-jnr-dd51", title: "JNR DD51", build: jnrDd51, buildLod: jnrDd51Lod, params: DD51_PARAMS, finishParams: ["livery"], game: { weight: 84, power: 1640, maxspeed: 95, accel: null }, catalog: DIESEL_LOCO_CATALOG, references: "jnr-dd51" },
  { id: "proc-vehicle-blue-train-24", title: "Blue Train 24 series", build: blueTrain24, buildLod: blueTrain24Lod, params: BLUE_PARAMS, game: { weight: 33, power: 0, maxspeed: 110, accel: null, variants: [{ params: { unit: "dining" }, weight: 38 }] }, catalog: COACH_CATALOG, references: "blue-train-24" },
];
