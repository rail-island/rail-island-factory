// North American steam: the Union Pacific Big Boy 4-8-8-4 (1941) and FEF-3 4-8-4 (1944), the
// Pennsylvania Railroad K4s 4-6-2 (1914), the New York Central's Dreyfuss
// streamlined J-3a Hudson 4-6-4 (1938) and a Golden Spike 4-4-0 American (1869:
// the Central Pacific's Jupiter and Union Pacific No. 119). Drawn by the steam
// kit (steamLoco.ts, steamGear.ts) from specs in source x (0 at the front
// coupler face, growing toward the rear), each in its own module, a locomotive and a
// tender (the `unit` parameter), at their real size on the US loading gauge. Pilots and
// couplers replace the European buffer beams. See docs/models/us-steam.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildLoco, type LocoSpec } from "./steamLoco.ts";
import { STEAM_CATALOG, UNIT_PARAM } from "./steamLocos.ts";
import { hudsonLod, hudsonSpec, hudsonTenderSpec } from "./nycHudson.ts";
import { HUDSON_J1_PALETTES, hasPtTender, hudsonJ1Lod, hudsonJ1Spec, hudsonJ1TenderSpec, type HudsonJ1Version } from "./nycHudsonJ1.ts";
import { j3TenderSpec, ptTenderLod, ptTenderSpec } from "./nycPtTender.ts";
import { american440Distant, american440Spec, type AmericanLivery } from "./american440.ts";
import { bigBoyLod, bigBoyUnit } from "./upBigBoy.ts";
import { fef3Lod, fef3Unit } from "./upFef3.ts";
import { FEF3_DEFAULT, FEF3_LIVERIES } from "./upFef3Liveries.ts";
import { k4sLod, k4sSpec, k4sTenderSpec } from "./usK4s.ts";

type Spec = () => LocoSpec;

// ---------------------------------------------------------------------------
// Builders, distant models, designs

const unitOf = (params?: ParamValues) => resolveParams([UNIT_PARAM], params).unit;
const pair = (loco: Spec, tender: Spec) => (params?: ParamValues): LocoSpec => (unitOf(params) === "tender" ? tender() : loco());

const bigBoy = (params?: ParamValues): LocoSpec => bigBoyUnit(unitOf(params));
const FEF3_PARAMS: ParamSpec[] = [
  UNIT_PARAM,
  { name: "livery", title: "Livery", default: FEF3_DEFAULT, values: Object.entries(FEF3_LIVERIES).map(([value, l]) => ({ value, title: l.title })) },
];
const fef3 = (params?: ParamValues): LocoSpec => {
  const p = resolveParams(FEF3_PARAMS, params);
  return fef3Unit(p.unit!, p.livery);
};
const k4s = pair(k4sSpec, k4sTenderSpec);
const hudson = pair(hudsonSpec, hudsonTenderSpec);
const HUDSON_J1_PARAMS: ParamSpec[] = [UNIT_PARAM, {
  name: "version", title: "Version", default: "j1b",
  values: [{ value: "j1b", title: "J-1b 5249" }, { value: "j1d", title: "J-1d 5296" }, { value: "j1c", title: "Long tender" }, { value: "commodore", title: "Commodore 5344" }, { value: "j1e", title: "J-1e 5344" }, { value: "j3a", title: "J-3a 5405" }, { value: "j3late", title: "J-3a 5444" }],
}];
const hudsonJ1 = (params?: ParamValues): LocoSpec => {
  const p = resolveParams(HUDSON_J1_PARAMS, params);
  const v = p.version as HudsonJ1Version;
  if (p.unit !== "tender") return hudsonJ1Spec(v);
  if (v === "j3a") return j3TenderSpec(HUDSON_J1_PALETTES[v]);
  return hasPtTender(v) ? ptTenderSpec(HUDSON_J1_PALETTES[v]) : hudsonJ1TenderSpec(v);
};
const AMERICAN_PARAMS: ParamSpec[] = [
  UNIT_PARAM,
  { name: "livery", title: "Livery", default: "jupiter", values: [{ value: "jupiter", title: "Jupiter" }, { value: "no119", title: "UP No. 119" }] },
];
const american = (params?: ParamValues): LocoSpec => {
  const p = resolveParams(AMERICAN_PARAMS, params);
  const livery = p.livery as AmericanLivery;
  return american440Spec(livery, p.unit === "tender");
};

export function upBigBoy(params?: ParamValues): MeshBuilder { return buildLoco(bigBoy(params)); }
export function upBigBoyLod(params?: ParamValues): MeshBuilder { return bigBoyLod(unitOf(params), 200); }
export function upFef3(params?: ParamValues): MeshBuilder { return buildLoco(fef3(params)); }
export function upFef3Lod(params?: ParamValues): MeshBuilder { 
  const p = resolveParams(FEF3_PARAMS, params);
  return fef3Lod(p.unit!, 200, p.livery);
}
export function prrK4s(params?: ParamValues): MeshBuilder { return buildLoco(k4s(params)); }
export function prrK4sLod(params?: ParamValues): MeshBuilder {
  return k4sLod(unitOf(params) === "tender", 200);
}
export function nycHudson(params?: ParamValues): MeshBuilder { return buildLoco(hudson(params)); }
export function nycHudsonLod(params?: ParamValues): MeshBuilder { return hudsonLod(unitOf(params) === "tender", 200); }
export function nycHudsonJ1(params?: ParamValues): MeshBuilder { return buildLoco(hudsonJ1(params)); }
export function nycHudsonJ1Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(HUDSON_J1_PARAMS, params);
  const v = p.version as HudsonJ1Version;
  if (p.unit === "tender" && (hasPtTender(v) || v === "j3a")) return ptTenderLod(hudsonJ1(params), 200);
  return hudsonJ1Lod(v, p.unit === "tender", 200);
}
export function american440(params?: ParamValues): MeshBuilder { return buildLoco(american(params)); }
export function american440Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(AMERICAN_PARAMS, params);
  return american440Distant(p.livery as AmericanLivery, p.unit === "tender", 200);
}

/** The spec a US steam design builds (the tests read it). */
export function usSteamSpec(id: string, params?: ParamValues): LocoSpec {
  switch (id) {
    case "proc-vehicle-up-big-boy": return bigBoy(params);
    case "proc-vehicle-prr-k4s": return k4s(params);
    case "proc-vehicle-nyc-hudson": return hudson(params);
    case "proc-vehicle-nyc-hudson-j1": return hudsonJ1(params);
    case "proc-vehicle-up-fef-3": return fef3(params);
    case "proc-vehicle-american-440": return american(params);
    default: throw new Error(`no US steam design ${id}`);
  }
}

const withTender = (weight: number, power: number, maxspeed: number, tender: number): GameProperties => ({
  weight, power, maxspeed, accel: null, variants: [{ params: { unit: "tender" }, weight: tender, power: 0 }],
});

/** A J-1: 343,000 lb, 3,900 hp at the cylinders; its loaded 12-wheel tender, the PT tender at 420,000 lb. The J-3a as the streamlined one. */
const HUDSON_J1_GAME: GameProperties = {
  weight: 156, power: 2910, maxspeed: 145, accel: null,
  variants: [{ params: { unit: "tender" }, weight: 118, power: 0 }, ...["j1d", "commodore"].map((version) => ({ params: { unit: "tender", version }, weight: 118, power: 0 })), ...["j1c", "j1e", "j3late"].map((version) => ({ params: { unit: "tender", version }, weight: 190, power: 0 })), { params: { unit: "tender", version: "j3a" }, weight: 130, power: 0 }, ...["j3a", "j3late"].map((version) => ({ params: { version }, weight: 163, power: 3500, maxspeed: 161 }))],
};

/** 490,700 lb and 4,027 kW as loco-info.com gives the class; the loaded tender is the published total less the engine, in every livery. */
const FEF3_GAME: GameProperties = {
  weight: 223, power: 4027, maxspeed: 193, accel: null,
  variants: Object.keys(FEF3_LIVERIES).map((livery) => ({ params: { unit: "tender", ...(livery === FEF3_DEFAULT ? {} : { livery }) }, weight: 191, power: 0 })),
};

const AMERICAN_GAME: GameProperties = {
  weight: 40, power: 370, maxspeed: 80, accel: null,
  variants: [{ params: { unit: "tender" }, weight: 20, power: 0 }, { params: { unit: "tender", livery: "no119" }, weight: 20, power: 0 }],
};

export const US_STEAM: ProceduralDesign[] = [
  { id: "proc-vehicle-up-big-boy", title: "UP Big Boy", build: upBigBoy, buildLod: upBigBoyLod, params: [UNIT_PARAM], game: withTender(345, 4690, 129, 155), lodTriangles: 200, catalog: STEAM_CATALOG, loadingGauge: "us", references: "up-big-boy" },
  { id: "proc-vehicle-prr-k4s", title: "PRR K4s", build: prrK4s, buildLod: prrK4sLod, params: [UNIT_PARAM], game: withTender(141, 2400, 161, 95), lodTriangles: 200, catalog: STEAM_CATALOG, loadingGauge: "us", references: "prr-k4s" },
  { id: "proc-vehicle-nyc-hudson", title: "NYC J-3a Hudson", build: nycHudson, buildLod: nycHudsonLod, params: [UNIT_PARAM], game: withTender(163, 3500, 161, 130), lodTriangles: 200, catalog: STEAM_CATALOG, loadingGauge: "us", references: "nyc-hudson" },
  { id: "proc-vehicle-american-440", title: "Golden Spike 4-4-0", build: american440, buildLod: american440Lod, params: AMERICAN_PARAMS, game: AMERICAN_GAME, lodTriangles: 200, catalog: STEAM_CATALOG, loadingGauge: "us", references: "american-440" },
  { id: "proc-vehicle-nyc-hudson-j1", title: "NYC J-1 / J-3a Hudson", build: nycHudsonJ1, buildLod: nycHudsonJ1Lod, params: HUDSON_J1_PARAMS, game: HUDSON_J1_GAME, lodTriangles: 200, catalog: STEAM_CATALOG, loadingGauge: "us", references: "nyc-hudson-j1" },
  { id: "proc-vehicle-up-fef-3", title: "UP FEF-3", build: upFef3, buildLod: upFef3Lod, params: FEF3_PARAMS, game: FEF3_GAME, lodTriangles: 200, catalog: STEAM_CATALOG, loadingGauge: "us", references: "up-fef-3" },
];
