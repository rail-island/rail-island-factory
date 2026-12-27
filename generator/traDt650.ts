// The Taiwan Railway class DT650 2-8-2 as its running engine DT668 (Kawasaki, 1941; back in steam in
// 2011): Taiwan's version of the JNR D51, its engine in traDt650Engine.ts, the front end and paints
// in traDt650Parts.ts, the tender in traDt650Tender.ts. The frames, motion, boiler and dome casing
// are the D51's own (jnrD51.ts). See docs/models/jnr-locos.md, "The DT650".

import type { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildLoco, type LocoSpec } from "./steamLoco.ts";
import { STEAM_CATALOG, UNIT_PARAM } from "./steamLocos.ts";
import { steamLocoLod } from "./lodSteam.ts";
import { dt668Lod, dt668Spec } from "./traDt650Engine.ts";
import { dt668Tender, dt668TenderLod } from "./traDt650Tender.ts";

const tender = (v?: ParamValues): boolean => resolveParams([UNIT_PARAM], v).unit === "tender";
export const dt650Spec = (v?: ParamValues): LocoSpec => (tender(v) ? dt668Tender() : dt668Spec());
export function traDt650(v?: ParamValues): MeshBuilder { return buildLoco(dt650Spec(v)); }
export function traDt650Lod(v?: ParamValues): MeshBuilder { return steamLocoLod(tender(v) ? dt668TenderLod() : dt668Lod(), 120); }

export const TRA_STEAM: ProceduralDesign[] = [
  {
    id: "proc-vehicle-tra-dt650", title: "TRA DT650", build: traDt650, buildLod: traDt650Lod, lodTriangles: 200, params: [UNIT_PARAM],
    game: { weight: 78, power: 940, maxspeed: 85, accel: null, variants: [{ params: { unit: "tender" }, weight: 47, power: 0 }] },
    catalog: STEAM_CATALOG, references: "tra-dt650",
  },
];
