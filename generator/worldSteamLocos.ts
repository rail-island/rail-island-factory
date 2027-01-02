// The steam locomotives of the eight countries' families, each with its tender
// (`unit`), stated with the parametric steam generator (steamWorld.ts) on the
// steam kit (steamLoco.ts). See docs/models/world-steam.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildLoco } from "./steamLoco.ts";
import { steamLocoLod } from "./lodSteam.ts";
import { STEAM_CATALOG, UNIT_PARAM } from "./steamLocos.ts";
import { enumParam } from "./emuParts.ts";
import { ROCKET_VERSIONS, buildRocket, buildRocketLod, type RocketVersion } from "./rocket.ts";
import { steamEngineSpec, steamTenderSpec, type WorldSteam } from "./steamWorld.ts";
import { DRG01_WORLD, drg01LodSpec, drg01Spec } from "./deSteam01.ts";
import { DR52_WORLD, dr52LodSpec, dr52Spec } from "./deSteam52.ts";
import { P8_WORLD, p8LodSpec, p8Spec } from "./deSteamP8.ts";
import { NS3700_WORLD, ns3700LodSpec, ns3700Spec } from "./nl3700.ts";
import { RENFE141F_WORLD, renfe141fLodSpec, renfe141fSpec } from "./es141f.ts";
import { wpLod, wpSpec } from "./inWp.ts";
import { a4Lod, a4Spec } from "./lnerA4.ts";
import { coronationLod, coronationSpec } from "./lmsCoronation.ts";
import { duchessLodSpec, duchessSpec, isDuchess } from "./lmsDuchess.ts";
import { wgLod, wgSpec } from "./inWg.ts";
import { dhrBLod, dhrBSpec } from "./inDhrB.ts";
import { buildFairyQueen, buildFairyQueenLod } from "./inFairyQueen.ts";
import { QJ_WORLD, qjLodSpec, qjSpec } from "./cnQj.ts";
import { SY_WORLD, syLodSpec, sySpec } from "./cnSy.ts";
import { JS_WORLD, jsLodSpec, jsSpec } from "./cnJs.ts";
import { RENFE242F_WORLD, renfe242fLodSpec, renfe242fSpec } from "./es242f.ts";
import { SNCF241P_WORLD, sncf241pLodSpec, sncf241pSpec } from "./fr241p.ts";
import { GWR_CASTLE_WORLD, gwrCastleLodSpec, gwrCastleSpec } from "./gwrCastle.ts";
import { LMS_BLACK_FIVE_WORLD, lmsBlackFiveLodSpec, lmsBlackFiveSpec } from "./lmsBlackFive.ts";
import { BR9F_WORLD, br9fLodSpec, br9fSpec } from "./br9f.ts";
import { gnrA1LodSpec, gnrA1Spec } from "./gnrA1.ts";
import { lnerA3LodSpec, lnerA3Spec } from "./lnerA3.ts";
import { ravenA2LodSpec, ravenA2Spec } from "./lnerA2Raven.ts";
import { SNCF141R_WORLD, sncf141rLodSpec, sncf141rSpec } from "./fr141r.ts";

/** A design: its engine and, by livery, the paint and number. */
interface SteamDesign {
  base: WorldSteam;
  liveries?: Record<string, { title: string; palette: WorldSteam["palette"]; number: string }>;
}

/** Britain's W6a gauge: the chimneys under 4.0 m, the cabs 2.74 m wide. */
const UK = { top: 3.95, coupler: "buffers", half: 1.37 } as const;
/** India's broad gauge: the bodies on the 3.3 m gauge, buffers and screw couplings; the 610 mm Darjeeling line's tiny engines. */
const IR = { top: 4.5, coupler: "buffers", half: 1.6 } as const;

export const WORLD_STEAM: Record<string, SteamDesign> = {
  "proc-vehicle-drg-01": DRG01_WORLD,
  "proc-vehicle-dr-52": DR52_WORLD,
  "proc-vehicle-kpev-p8": P8_WORLD,
  "proc-vehicle-sncf-241p": SNCF241P_WORLD,
  "proc-vehicle-sncf-141r": SNCF141R_WORLD,
  "proc-vehicle-ns-3700": NS3700_WORLD,
  "proc-vehicle-renfe-141f": RENFE141F_WORLD,
  "proc-vehicle-renfe-242f": RENFE242F_WORLD,
  "proc-vehicle-lner-a4": { base: { ...UK, title: "LNER A4", lead: 2, coupled: 3, trail: 1, leadD: 0.97, coupledD: 2.03, trailD: 1.17, boilerR: 0.85, deflectors: "none", domes: 1, palette: { paint: "#1d3f80", wheel: "#a51a1f", frame: "#a51a1f", smokebox: "#1c1d22" }, tender: { length: 8.6, axles: 4, d: 1.0 }, number: "4468 MALLARD" },
    liveries: { garterBlue: { title: "Garter blue", palette: { paint: "#1d3f80", wheel: "#a51a1f", frame: "#a51a1f", smokebox: "#1c1d22" }, number: "4468 MALLARD" }, brGreen: { title: "BR green", palette: { paint: "#1f4d2e", wheel: "#1f4d2e", frame: "#1d1e20", smokebox: "#1c1d22" }, number: "60022" } } },
  "proc-vehicle-lner-a3": { base: { ...UK, title: "LNER A3", lead: 2, coupled: 3, trail: 1, leadD: 0.97, coupledD: 2.03, trailD: 1.12, boilerR: 0.85, deflectors: "witte", domes: 1, palette: { paint: "#3a7a3a", wheel: "#3a7a3a", frame: "#7a2e22", smokebox: "#1c1d22" }, tender: { length: 8.0, axles: 4, d: 1.0 }, number: "4472" },
    liveries: { appleGreen: { title: "Apple green", palette: { paint: "#3a7a3a", wheel: "#3a7a3a", frame: "#7a2e22", smokebox: "#1c1d22" }, number: "4472" }, brGreen: { title: "BR green", palette: { paint: "#1f4d2e", wheel: "#1f4d2e", frame: "#1d1e20", smokebox: "#1c1d22" }, number: "60103" }, usTour: { title: "US tour", palette: { paint: "#3a7a3a", wheel: "#3a7a3a", frame: "#7a2e22", smokebox: "#1c1d22" }, number: "4472" }, preserved: { title: "Preserved green", palette: { paint: "#3a7a3a", wheel: "#3a7a3a", frame: "#7a2e22", smokebox: "#1c1d22" }, number: "4472" }, wartimeBlack: { title: "Wartime black", palette: { paint: "#1d1e20", wheel: "#1d1e20", frame: "#1d1e20", smokebox: "#1c1d22" }, number: "502" } } },
  // the A1 is drawn with the A3's parts (gnrA1.ts); this entry gives the title, the measures and the livery keys
  "proc-vehicle-gnr-a1": { base: { ...UK, top: 4.06, title: "GNR A1", lead: 2, coupled: 3, trail: 1, leadD: 0.965, coupledD: 2.032, trailD: 1.118, boilerR: 0.85, deflectors: "none", domes: 1, palette: { paint: "#5d944b", wheel: "#528544", frame: "#4c2b22", smokebox: "#26282c" }, tender: { length: 7.86, axles: 4, d: 1.27 }, number: "1470" },
    liveries: { gnr: { title: "GNR 1470", palette: { paint: "#5d944b", wheel: "#528544", frame: "#4c2b22", smokebox: "#26282c" }, number: "1470" }, lner1470: { title: "LNER 1470N", palette: { paint: "#5d944b", wheel: "#528544", frame: "#1b1c1e", smokebox: "#26282c" }, number: "1470N" }, lner: { title: "LNER 4474", palette: { paint: "#5d944b", wheel: "#528544", frame: "#1b1c1e", smokebox: "#26282c" }, number: "4474" }, thompson: { title: "Thompson 4470", palette: { paint: "#20345f", wheel: "#20345f", frame: "#1b1c1e", smokebox: "#26282c" }, number: "4470" } } },
  // Raven's A2 is drawn from its own spec (lnerA2Raven.ts); this entry gives the title, the measures and the livery keys
  "proc-vehicle-lner-a2-raven": { base: { ...UK, top: 4.04, title: "LNER A2 Raven", lead: 2, coupled: 3, trail: 1, leadD: 0.946, coupledD: 2.032, trailD: 1.149, boilerR: 0.94, deflectors: "none", domes: 1, noValveGear: true, palette: { paint: "#5d944b", wheel: "#528544", frame: "#1b1c1e", smokebox: "#26282c" }, tender: { length: 7.35, axles: 3, d: 1.149 }, number: "2402" },
    liveries: { lner: { title: "LNER 2402", palette: { paint: "#5d944b", wheel: "#528544", frame: "#1b1c1e", smokebox: "#26282c" }, number: "2402" }, lner1930: { title: "LNER 2400", palette: { paint: "#5d944b", wheel: "#528544", frame: "#1b1c1e", smokebox: "#26282c" }, number: "2400" }, ner: { title: "NER 2400", palette: { paint: "#6f9a4a", wheel: "#648d43", frame: "#1b1c1e", smokebox: "#26282c" }, number: "2400" }, worksGrey: { title: "Works grey", palette: { paint: "#8e918d", wheel: "#858884", frame: "#747773", smokebox: "#26282c" }, number: "2400" } } },
  "proc-vehicle-gwr-castle": GWR_CASTLE_WORLD,
  "proc-vehicle-lms-black-five": LMS_BLACK_FIVE_WORLD,
  // the Coronation is drawn from its own spec (lmsCoronation.ts, without the casing lmsDuchess.ts); this entry gives the title, the measures and the livery keys
  "proc-vehicle-lms-coronation": { base: { ...UK, title: "LMS Coronation", lead: 2, coupled: 3, trail: 1, leadD: 0.914, coupledD: 2.057, trailD: 1.143, boilerR: 0.9, deflectors: "none", domes: 1, palette: { paint: "#6d141c", wheel: "#1b1b1d", frame: "#1b1b1d", smokebox: "#1c1d22" }, number: "6229", tender: { length: 7.5, axles: 3, d: 1.295 } },
    liveries: { crimson: { title: "Crimson, gold", palette: { paint: "#6d141c", wheel: "#1b1b1d", frame: "#1b1b1d", smokebox: "#1c1d22" }, number: "6229" }, blue: { title: "Blue, silver", palette: { paint: "#1f4a80", wheel: "#1f4a80", frame: "#1b1b1d", smokebox: "#1c1d22" }, number: "6220" },
      black: { title: "Wartime black", palette: { paint: "#232427", wheel: "#1b1b1d", frame: "#1b1b1d", smokebox: "#1c1d22" }, number: "6245" },
      duchess: { title: "Duchess crimson", palette: { paint: "#5d1620", wheel: "#1b1b1d", frame: "#1b1b1d", smokebox: "#2a2b2e" }, number: "6233" },
      brBlue: { title: "Duchess blue", palette: { paint: "#23558f", wheel: "#1b1b1d", frame: "#1b1b1d", smokebox: "#2a2b2e" }, number: "46242" },
      brGreen: { title: "Duchess green", palette: { paint: "#27492f", wheel: "#1b1b1d", frame: "#1b1b1d", smokebox: "#2a2b2e" }, number: "46233" },
      brMaroon: { title: "Duchess maroon", palette: { paint: "#6e1f1d", wheel: "#1b1b1d", frame: "#1b1b1d", smokebox: "#2a2b2e" }, number: "46238" },
      lmsBlack: { title: "Duchess black", palette: { paint: "#1d1e20", wheel: "#1b1b1d", frame: "#1b1b1d", smokebox: "#2a2b2e" }, number: "6230" },
      blueGrey: { title: "Blue-grey", palette: { paint: "#647b91", wheel: "#1b1b1d", frame: "#1b1b1d", smokebox: "#2a2b2e" }, number: "6234" },
      grey: { title: "Works grey", palette: { paint: "#7f8386", wheel: "#1b1b1d", frame: "#1b1b1d", smokebox: "#1c1d22" }, number: "6229" } } },
  "proc-vehicle-br-9f": BR9F_WORLD,
  "proc-vehicle-rocket": { base: { ...UK, title: "Stephenson's Rocket", lead: 0, coupled: 1, trail: 1, leadD: 0, coupledD: 1.435, trailD: 0.76, boilerR: 0.5, deflectors: "none", domes: 0, noValveGear: true, noCab: true, palette: { paint: "#e6b422", wheel: "#e6b422", frame: "#1d1e20", smokebox: "#1c1d22" }, tender: { length: 4.2, axles: 2, d: 0.9 }, number: "ROCKET" } },
  // the WP is drawn from its own spec (inWp.ts); this entry gives the title, the measures and the livery keys
  "proc-vehicle-ir-wp": { base: { ...IR, title: "IR WP", lead: 2, coupled: 3, trail: 1, leadD: 1.092, coupledD: 1.702, trailD: 1.092, boilerR: 0.92, deflectors: "none", domes: 1, palette: { paint: "#1d1e20", wheel: "#a51a1f", frame: "#a51a1f", smokebox: "#1c1d22" }, tender: { length: 9.85, axles: 4, d: 0.95 }, number: "7200" },
    liveries: { black: { title: "Black", palette: { paint: "#1d1e20", wheel: "#a51a1f", frame: "#a51a1f", smokebox: "#1c1d22" }, number: "7200" }, greenYellow: { title: "Green, yellow", palette: { paint: "#2f6b3a", wheel: "#a51a1f", frame: "#d9b54a", smokebox: "#1c1d22" }, number: "7161" } } },
  "proc-vehicle-ir-wg": { base: { ...IR, title: "IR WG", lead: 1, coupled: 4, trail: 1, leadD: 0.98, coupledD: 1.562, trailD: 0.98, boilerR: 0.92, deflectors: "none", domes: 1, palette: { paint: "#1d1e20", wheel: "#1d1e20", frame: "#232326", smokebox: "#1c1d22" }, tender: { length: 8.8, axles: 4, d: 0.914 }, number: "10491" } },
  "proc-vehicle-eir-fairy-queen": { base: { ...IR, title: "Fairy Queen", lead: 1, coupled: 1, trail: 1, leadD: 1.0, coupledD: 1.83, trailD: 1.0, boilerR: 0.6, deflectors: "none", domes: 1, noValveGear: true, palette: { paint: "#2f5e3a", wheel: "#a51a1f", frame: "#a51a1f", smokebox: "#1c1d22" }, tender: { length: 5.2, axles: 2, d: 1.0 }, number: "22 EIR" } },
  "proc-vehicle-dhr-b-class": { base: { top: 3.2, coupler: "buffers", half: 1.05, title: "DHR B class", lead: 0, coupled: 2, trail: 0, leadD: 0, coupledD: 0.66, trailD: 0, boilerR: 0.5, deflectors: "none", domes: 1, noValveGear: true, palette: { paint: "#1d4596", wheel: "#a51a1f", frame: "#1d1e20", smokebox: "#1c1d22" }, tender: { length: 3.6, axles: 2, d: 0.6 }, number: "788" } },
  "proc-vehicle-cr-qj": QJ_WORLD,
  "proc-vehicle-cr-sy": SY_WORLD,
  "proc-vehicle-cr-js": JS_WORLD,
};

function paramsOf(d: SteamDesign): ParamSpec[] {
  return d.liveries ? [UNIT_PARAM, enumParam("livery", "Livery", Object.fromEntries(Object.entries(d.liveries).map(([k, v]) => [k, v.title])))] : [UNIT_PARAM];
}

const PARAMS: Record<string, ParamSpec[]> = Object.fromEntries(Object.entries(WORLD_STEAM).map(([id, d]) => [id, paramsOf(d)]));
// the Rocket as built for Rainhill or as rebuilt in 1830 (rocket.ts)
PARAMS["proc-vehicle-rocket"] = [UNIT_PARAM, enumParam("version", "Version", Object.fromEntries(Object.entries(ROCKET_VERSIONS).map(([k, v]) => [k, v.title])))];

// the A3's tenders and its headboard (lnerA3.ts)
PARAMS["proc-vehicle-lner-a3"]!.push(
  { ...enumParam("tender", "Tender type", { corridor: "Corridor", coalRails: "Coal rails", water: "Water only" }), when: { name: "unit", values: ["tender"] } },
  { ...enumParam("headboard", "Headboard", { none: "None", flyingScotsman: "Flying Scotsman" }), when: { name: "unit", values: ["locomotive"] } },
);

/** The spec of a design's engine or tender for the given values. */
export function worldSteamSpec(id: string, v?: ParamValues) {
  const d = WORLD_STEAM[id]!;
  const p = resolveParams(PARAMS[id]!, v);
  const l = d.liveries?.[p.livery!];
  const s: WorldSteam = l ? { ...d.base, palette: l.palette, number: l.number } : d.base;
  return p.unit === "tender" ? steamTenderSpec(s) : steamEngineSpec(s);
}

// the DRG 01 is drawn from its own spec (deSteam01.ts)
const drg01Unit = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-drg-01"]!, v).unit!;
export function drg01(v?: ParamValues): MeshBuilder { return buildLoco(drg01Spec(drg01Unit(v))); }
export function drg01Lod(v?: ParamValues): MeshBuilder { return steamLocoLod(drg01LodSpec(drg01Unit(v))); }
// the DR 52 is drawn from its own spec (deSteam52.ts)
const dr52Unit = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-dr-52"]!, v).unit!;
export function dr52(v?: ParamValues): MeshBuilder { return buildLoco(dr52Spec(dr52Unit(v))); }
export function dr52Lod(v?: ParamValues): MeshBuilder { return steamLocoLod(dr52LodSpec(dr52Unit(v))); }
// the 241 P is drawn from its own spec (fr241p.ts)
const sncf241pUnit = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-sncf-241p"]!, v).unit!;
export function sncf241p(v?: ParamValues): MeshBuilder { return buildLoco(sncf241pSpec(sncf241pUnit(v))); }
export function sncf241pLod(v?: ParamValues): MeshBuilder { return steamLocoLod(sncf241pLodSpec(sncf241pUnit(v))); }
// the SNCF 141 R is drawn from its own spec (fr141r.ts)
const sncf141rUnit = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-sncf-141r"]!, v).unit!;
export function sncf141r(v?: ParamValues): MeshBuilder { return buildLoco(sncf141rSpec(sncf141rUnit(v))); }
export function sncf141rLod(v?: ParamValues): MeshBuilder { return steamLocoLod(sncf141rLodSpec(sncf141rUnit(v))); }
// the NS 3700 is drawn from its own spec (nl3700.ts)
const ns3700Unit = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-ns-3700"]!, v).unit!;
export function ns3700(v?: ParamValues): MeshBuilder { return buildLoco(ns3700Spec(ns3700Unit(v))); }
export function ns3700Lod(v?: ParamValues): MeshBuilder { return steamLocoLod(ns3700LodSpec(ns3700Unit(v))); }
// the Renfe 141F is drawn from its own spec (es141f.ts)
const renfe141fUnit = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-renfe-141f"]!, v).unit!;
export function renfe141f(v?: ParamValues): MeshBuilder { return buildLoco(renfe141fSpec(renfe141fUnit(v))); }
export function renfe141fLod(v?: ParamValues): MeshBuilder { return steamLocoLod(renfe141fLodSpec(renfe141fUnit(v))); }
// the 242F is drawn from its own spec (es242f.ts)
const renfe242fUnit = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-renfe-242f"]!, v).unit!;
export function renfe242f(v?: ParamValues): MeshBuilder { return buildLoco(renfe242fSpec(renfe242fUnit(v))); }
export function renfe242fLod(v?: ParamValues): MeshBuilder { return steamLocoLod(renfe242fLodSpec(renfe242fUnit(v))); }
// the A4 is drawn from its own spec (lnerA4.ts); its WORLD_STEAM entry gives the title and the livery keys
const lnerA4Params = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-lner-a4"]!, v);
export function lnerA4(v?: ParamValues): MeshBuilder { const p = lnerA4Params(v); return buildLoco(a4Spec(p.unit!, p.livery!)); }
export function lnerA4Lod(v?: ParamValues): MeshBuilder { const p = lnerA4Params(v); return a4Lod(p.unit!, p.livery!); }
// the GWR Castle is drawn from its own spec (gwrCastle.ts)
const gwrCastleUnit = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-gwr-castle"]!, v).unit!;
export function gwrCastle(v?: ParamValues): MeshBuilder { return buildLoco(gwrCastleSpec(gwrCastleUnit(v))); }
export function gwrCastleLod(v?: ParamValues): MeshBuilder { return steamLocoLod(gwrCastleLodSpec(gwrCastleUnit(v))); }
// the A3 is drawn with its own parts (lnerA3.ts); its WORLD_STEAM entry gives the title, the measures and the livery keys
const lnerA3Params = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-lner-a3"]!, v);
export function lnerA3(v?: ParamValues): MeshBuilder { const p = lnerA3Params(v); return buildLoco(lnerA3Spec(p.unit!, p.livery!, p)); }
export function lnerA3Lod(v?: ParamValues): MeshBuilder { const p = lnerA3Params(v); return steamLocoLod(lnerA3LodSpec(p.unit!, p.livery!, p)); }
// the A1 is drawn with the A3's parts (gnrA1.ts)
const gnrA1Params = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-gnr-a1"]!, v);
export function gnrA1(v?: ParamValues): MeshBuilder { const p = gnrA1Params(v); return buildLoco(gnrA1Spec(p.unit!, p.livery!)); }
export function gnrA1Lod(v?: ParamValues): MeshBuilder { const p = gnrA1Params(v); return steamLocoLod(gnrA1LodSpec(p.unit!, p.livery!)); }
// Raven's A2 is drawn from its own spec (lnerA2Raven.ts)
const lnerA2RavenParams = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-lner-a2-raven"]!, v);
export function lnerA2Raven(v?: ParamValues): MeshBuilder { const p = lnerA2RavenParams(v); return buildLoco(ravenA2Spec(p.unit!, p.livery!)); }
export function lnerA2RavenLod(v?: ParamValues): MeshBuilder { const p = lnerA2RavenParams(v); return steamLocoLod(ravenA2LodSpec(p.unit!, p.livery!)); }
// the Black Five is drawn from its own spec (lmsBlackFive.ts)
const lmsBlackFiveUnit = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-lms-black-five"]!, v).unit!;
export function lmsBlackFive(v?: ParamValues): MeshBuilder { return buildLoco(lmsBlackFiveSpec(lmsBlackFiveUnit(v))); }
export function lmsBlackFiveLod(v?: ParamValues): MeshBuilder { return steamLocoLod(lmsBlackFiveLodSpec(lmsBlackFiveUnit(v))); }
// the Coronation is drawn from its own spec (lmsCoronation.ts)
const lmsCoronationParams = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-lms-coronation"]!, v);
export function lmsCoronation(v?: ParamValues): MeshBuilder { const p = lmsCoronationParams(v); return buildLoco((isDuchess(p.livery!) ? duchessSpec : coronationSpec)(p.unit!, p.livery!)); }
export function lmsCoronationLod(v?: ParamValues): MeshBuilder { const p = lmsCoronationParams(v); return isDuchess(p.livery!) ? steamLocoLod(duchessLodSpec(p.unit!, p.livery!)) : coronationLod(p.unit!, p.livery!); }
// the 9F is drawn from its own spec (br9f.ts)
const br9fParams = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-br-9f"]!, v);
export function br9f(v?: ParamValues): MeshBuilder { const p = br9fParams(v); return buildLoco(br9fSpec(p.unit!, p.livery!)); }
export function br9fLod(v?: ParamValues): MeshBuilder { const p = br9fParams(v); return steamLocoLod(br9fLodSpec(p.unit!, p.livery!)); }
// the Rocket has its own parts (rocket.ts); its WORLD_STEAM entry gives the title and the parameters
export function rocket(v?: ParamValues): MeshBuilder { const p = resolveParams(PARAMS["proc-vehicle-rocket"]!, v); return buildRocket(p.unit!, p.version as RocketVersion); }
export function rocketLod(v?: ParamValues): MeshBuilder { const p = resolveParams(PARAMS["proc-vehicle-rocket"]!, v); return buildRocketLod(p.unit!, p.version as RocketVersion); }
const irWpParams = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-ir-wp"]!, v);
export function irWp(v?: ParamValues): MeshBuilder { const p = irWpParams(v); return buildLoco(wpSpec(p.unit!, p.livery!)); }
export function irWpLod(v?: ParamValues): MeshBuilder { const p = irWpParams(v); return wpLod(p.unit!, p.livery!); }
// the WG is drawn from its own spec (inWg.ts); its WORLD_STEAM entry gives the title and the measures
const irWgUnit = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-ir-wg"]!, v).unit!;
export function irWg(v?: ParamValues): MeshBuilder { return buildLoco(wgSpec(irWgUnit(v))); }
export function irWgLod(v?: ParamValues): MeshBuilder { return wgLod(irWgUnit(v)); }
// the Fairy Queen is drawn with its own parts (inFairyQueen.ts); its WORLD_STEAM entry gives the title and the parameters
const fairyQueenUnit = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-eir-fairy-queen"]!, v).unit!;
export function eirFairyQueen(v?: ParamValues): MeshBuilder { return buildFairyQueen(fairyQueenUnit(v)); }
export function eirFairyQueenLod(v?: ParamValues): MeshBuilder { return buildFairyQueenLod(fairyQueenUnit(v)); }
// the DHR B class is a saddle tank engine drawn from its own spec (inDhrB.ts): both `unit` values draw the engine
export function dhrBClass(_v?: ParamValues): MeshBuilder { return buildLoco(dhrBSpec()); }
export function dhrBClassLod(_v?: ParamValues): MeshBuilder { return dhrBLod(); }
// the QJ is drawn from its own spec (cnQj.ts)
const qjUnit = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-cr-qj"]!, v).unit!;
export function crQj(v?: ParamValues): MeshBuilder { return buildLoco(qjSpec(qjUnit(v))); }
export function crQjLod(v?: ParamValues): MeshBuilder { return steamLocoLod(qjLodSpec(qjUnit(v))); }
// the SY is drawn from its own spec (cnSy.ts)
const crSyUnit = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-cr-sy"]!, v).unit!;
export function crSy(v?: ParamValues): MeshBuilder { return buildLoco(sySpec(crSyUnit(v))); }
export function crSyLod(v?: ParamValues): MeshBuilder { return steamLocoLod(syLodSpec(crSyUnit(v))); }
// the JS is drawn from its own spec (cnJs.ts)
const jsUnit = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-cr-js"]!, v).unit!;
export function crJs(v?: ParamValues): MeshBuilder { return buildLoco(jsSpec(jsUnit(v))); }
export function crJsLod(v?: ParamValues): MeshBuilder { return steamLocoLod(jsLodSpec(jsUnit(v))); }
// the Prussian P 8 is drawn from its own spec (deSteamP8.ts)
const p8Params = (v?: ParamValues) => resolveParams(PARAMS["proc-vehicle-kpev-p8"]!, v);
export function kpevP8(v?: ParamValues): MeshBuilder { const p = p8Params(v); return buildLoco(p8Spec(p.unit!, p.livery!)); }
export function kpevP8Lod(v?: ParamValues): MeshBuilder { const p = p8Params(v); return steamLocoLod(p8LodSpec(p.unit!, p.livery!)); }

/** Engine and tender weights (t), power (kW), top speed. */
const steamGame = (weight: number, power: number, maxspeed: number, tender: number): GameProperties => ({
  weight, power, maxspeed, accel: null, variants: [{ params: { unit: "tender" }, weight: tender, power: 0 }],
});

/** The A3's: a variant matches its whole selection, so every livery's every tender is listed. */
const lnerA3Game = (weight: number, power: number, maxspeed: number, tender: number): GameProperties => ({
  ...steamGame(weight, power, maxspeed, tender),
  variants: ["", ...Object.keys(WORLD_STEAM["proc-vehicle-lner-a3"]!.liveries!).slice(1)].flatMap((livery) => ["", "coalRails", "water"].map((kind) => ({
    params: { unit: "tender", ...(livery ? { livery } : {}), ...(kind ? { tender: kind } : {}) }, weight: tender, power: 0,
  }))),
});

/** The A1's; the Thompson rebuild is 101.5 long tons with a 60.7 ton tender, its power scaled by the tractive effort like the A1's. */
const gnrA1Game: GameProperties = {
  ...steamGame(94, 1180, 160, 57),
  variants: [
    ...["", "lner1470", "lner"].map((livery) => ({ params: { unit: "tender", ...(livery ? { livery } : {}) }, weight: 57, power: 0 })),
    { params: { livery: "thompson" }, weight: 103, power: 1480 },
    { params: { unit: "tender", livery: "thompson" }, weight: 61.7, power: 0 },
  ],
};
/** Raven's A2: 101.5 and 46.6 long tons; the power is the A3's figure scaled by the tractive effort. */
const lnerA2RavenGame: GameProperties = {
  ...steamGame(103.1, 1180, 160, 47.3),
  variants: ["", "lner1930", "ner", "worksGrey"].map((livery) => ({ params: { unit: "tender", ...(livery ? { livery } : {}) }, weight: 47.3, power: 0 })),
};

const design = (id: string, build: (v?: ParamValues) => MeshBuilder, buildLod: (v?: ParamValues) => MeshBuilder, game: GameProperties, references: string, loadingGauge?: "uk" | "us"): ProceduralDesign => ({
  id, title: WORLD_STEAM[id]!.base.title, build, buildLod, params: PARAMS[id]!, game, catalog: STEAM_CATALOG, references, ...(loadingGauge ? { loadingGauge } : {}),
});

export const WORLD_STEAM_DESIGNS: ProceduralDesign[] = [
  design("proc-vehicle-drg-01", drg01, drg01Lod, steamGame(109, 1670, 130, 77), "drg-01"),
  design("proc-vehicle-dr-52", dr52, dr52Lod, steamGame(84, 1192, 80, 60), "dr-52"),
  design("proc-vehicle-kpev-p8", kpevP8, kpevP8Lod, steamGame(78, 868, 100, 50), "kpev-p8"),
  design("proc-vehicle-sncf-241p", sncf241p, sncf241pLod, steamGame(131.4, 2940, 120, 84.8), "sncf-241p"),
  design("proc-vehicle-renfe-141f", renfe141f, renfe141fLod, steamGame(103, 1460, 90, 63.5), "renfe-141f"),
  design("proc-vehicle-renfe-242f", renfe242f, renfe242fLod, steamGame(142.5, 1990, 135, 70.2), "renfe-242f"),
  design("proc-vehicle-lner-a4", lnerA4, lnerA4Lod, steamGame(104, 1360, 160, 65), "lner-a4", "uk"),
  design("proc-vehicle-lner-a3", lnerA3, lnerA3Lod, lnerA3Game(98, 1300, 160, 58), "lner-a3", "uk"),
  // as built it stood 4.06 m high, over the W6a gauge the later engines were cut down to: it keeps the default gauge
  design("proc-vehicle-gnr-a1", gnrA1, gnrA1Lod, gnrA1Game, "gnr-a1"),
  // its chimney stands 13 ft 3 in high, over the W6a gauge: it keeps the default gauge
  design("proc-vehicle-lner-a2-raven", lnerA2Raven, lnerA2RavenLod, lnerA2RavenGame, "lner-a2-raven"),
  design("proc-vehicle-gwr-castle", gwrCastle, gwrCastleLod, steamGame(81, 1100, 145, 47), "gwr-castle", "uk"),
  design("proc-vehicle-lms-black-five", lmsBlackFive, lmsBlackFiveLod, steamGame(73, 1000, 130, 54), "lms-black-five", "uk"),
  design("proc-vehicle-lms-coronation", lmsCoronation, lmsCoronationLod, steamGame(110, 1870, 160, 57), "lms-coronation", "uk"),
  design("proc-vehicle-br-9f", br9f, br9fLod, steamGame(88, 1500, 145, 53), "br-9f", "uk"),
  design("proc-vehicle-rocket", rocket, rocketLod, steamGame(4.5, 15, 47, 3), "rocket", "uk"),
  design("proc-vehicle-ir-wp", irWp, irWpLod, steamGame(102, 1440, 110, 75), "ir-wp", "us"),
  design("proc-vehicle-ir-wg", irWg, irWgLod, steamGame(122, 1600, 80, 80), "ir-wg", "us"),
  design("proc-vehicle-eir-fairy-queen", eirFairyQueen, eirFairyQueenLod, steamGame(26, 97, 40, 14), "eir-fairy-queen", "us"),
  design("proc-vehicle-dhr-b-class", dhrBClass, dhrBClassLod, { weight: 14, power: 60, maxspeed: 30, accel: null }, "dhr-b-class"),
  design("proc-vehicle-cr-qj", crQj, crQjLod, steamGame(134, 2200, 80, 118), "cr-qj", "us"),
  design("proc-vehicle-cr-sy", crSy, crSyLod, steamGame(84, 1100, 80, 54.5), "cr-sy", "us"),
  design("proc-vehicle-cr-js", crJs, crJsLod, steamGame(104, 1690, 85, 84), "cr-js", "us"),
  design("proc-vehicle-ns-3700", ns3700, ns3700Lod, steamGame(72, 990, 110, 43), "ns-3700"),
  design("proc-vehicle-sncf-141r", sncf141r, sncf141rLod, steamGame(116, 2150, 100, 75), "sncf-141r"),
];
