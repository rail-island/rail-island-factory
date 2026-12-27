// The Taiwan Railway class CT270 4-6-2 as its running engine CT273 (Kawasaki, 1943; back in steam in
// 2014): Taiwan's version of the JNR C57, its engine in traCt270Engine.ts, the front end and paints
// in traCt270Parts.ts, the tender in traCt270Tender.ts. The frames, motion and boiler barrel are the
// C57's own (jnrC57.ts, jnrC57Parts.ts). See docs/models/jnr-locos.md, "The CT270".

import type { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildLoco, type LocoSpec } from "./steamLoco.ts";
import { STEAM_CATALOG, UNIT_PARAM } from "./steamLocos.ts";
import { steamLocoLod } from "./lodSteam.ts";
import { ct273Lod, ct273Spec } from "./traCt270Engine.ts";
import { ct273Tender, ct273TenderLod } from "./traCt270Tender.ts";

const tender = (v?: ParamValues): boolean => resolveParams([UNIT_PARAM], v).unit === "tender";
export const ct270Spec = (v?: ParamValues): LocoSpec => (tender(v) ? ct273Tender() : ct273Spec());
export function traCt270(v?: ParamValues): MeshBuilder { return buildLoco(ct270Spec(v)); }
export function traCt270Lod(v?: ParamValues): MeshBuilder { return steamLocoLod(tender(v) ? ct273TenderLod() : ct273Lod(), 120); }

export const TRA_CT270: ProceduralDesign[] = [
  {
    id: "proc-vehicle-tra-ct270", title: "TRA CT270", build: traCt270, buildLod: traCt270Lod, lodTriangles: 200, params: [UNIT_PARAM],
    game: { weight: 68, power: 950, maxspeed: 100, accel: null, variants: [{ params: { unit: "tender" }, weight: 48, power: 0 }] },
    catalog: STEAM_CATALOG, references: "tra-ct270",
  },
];
