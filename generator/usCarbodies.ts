// The North American streamlined carbodies: the EMD F7 (1949; emdF7.ts), the GE
// P42DC "Genesis" (1996; usP42dc.ts), the Siemens "Charger" (usAlc42.ts), the Pennsylvania
// Railroad's GG1 electric (1935; usGg1.ts), Amtrak's Superliner (1979; usSuperliner.ts) and
// the first Acela Express (2000) with its coaches and train. Drawn at their real size (the US loading gauge,
// loadingGauge.ts) on the carbody kit (carbodyKit.ts): each body is lofted
// through slices from its nose tables. Registered in generate.ts as one family:
// a design's JS model imports its builder by name from this module.
// See docs/models/us-carbodies.md.

import type { ProceduralDesign } from "./design.ts";
import { DIESEL_LOCO_CATALOG, ELECTRIC_LOCO_CATALOG } from "./cd163.ts";
import { EMU_CATALOG } from "./emuParts.ts";
import { COACH_CATALOG } from "./csdCoaches.ts";
export { emdF7, emdF7Lod } from "./emdF7.ts";
export { ACELA_CARS, ACELA_LENGTH, ACELA_PARAMS, acela, acelaLength, acelaLod, acelaTrain, type AcelaCar, type AcelaSlot, type AcelaUnit } from "./amtrakAcela.ts";
import { ACELA_PARAMS, acela, acelaGame, acelaLod } from "./amtrakAcela.ts";
import { F7_PARAMS, emdF7, emdF7Lod, f7Game } from "./emdF7.ts";
export { emdF40ph, emdF40phLod } from "./usF40ph.ts";
import { F40_PARAMS, emdF40ph, emdF40phLod } from "./usF40ph.ts";
export { geP42dc, geP42dcLod } from "./usP42dc.ts";
import { P42_PARAMS, geP42dc, geP42dcLod } from "./usP42dc.ts";
export { siemensAlc42, siemensAlc42Lod } from "./usAlc42.ts";
import { ALC_PARAMS, siemensAlc42, siemensAlc42Lod } from "./usAlc42.ts";
export { SUPERLINER_LENGTH } from "./usSuperlinerShell.ts";
export { SUPERLINER_PARAMS, amtrakSuperliner, amtrakSuperlinerLod } from "./usSuperliner.ts";
import { SUPERLINER_PARAMS, amtrakSuperliner, amtrakSuperlinerLod } from "./usSuperliner.ts";
export { prrGg1, prrGg1Lod } from "./usGg1.ts";
import { GG1_PARAMS, prrGg1, prrGg1Lod } from "./usGg1.ts";

export const US_CARBODIES: ProceduralDesign[] = [
  { id: "proc-vehicle-emd-f7", title: "EMD F7", build: emdF7, buildLod: emdF7Lod, params: F7_PARAMS, lodTriangles: 500, game: f7Game(), catalog: DIESEL_LOCO_CATALOG, loadingGauge: "us", references: "emd-f7" },
  { id: "proc-vehicle-ge-p42dc", title: "GE P42DC Genesis", build: geP42dc, buildLod: geP42dcLod, params: P42_PARAMS, game: { weight: 122, power: 3169, maxspeed: 177, accel: null }, catalog: DIESEL_LOCO_CATALOG, loadingGauge: "us", references: "ge-p42dc" },
  { id: "proc-vehicle-emd-f40ph", title: "EMD F40PH", build: emdF40ph, buildLod: emdF40phLod, params: F40_PARAMS, game: { weight: 118, power: 2237, maxspeed: 166, accel: null }, catalog: DIESEL_LOCO_CATALOG, loadingGauge: "us", references: "emd-f40ph" },
  { id: "proc-vehicle-siemens-alc42", title: "Siemens ALC-42 Charger", build: siemensAlc42, buildLod: siemensAlc42Lod, params: ALC_PARAMS, game: { weight: 120, power: 3132, maxspeed: 201, accel: null }, catalog: DIESEL_LOCO_CATALOG, loadingGauge: "us", references: "siemens-alc42" },
  { id: "proc-vehicle-prr-gg1", title: "PRR GG1", build: prrGg1, buildLod: prrGg1Lod, params: GG1_PARAMS, game: { weight: 215, power: 3445, maxspeed: 161, accel: null }, catalog: ELECTRIC_LOCO_CATALOG, loadingGauge: "us", references: "prr-gg1" },
  { id: "proc-vehicle-amtrak-superliner", title: "Amtrak Superliner", build: amtrakSuperliner, buildLod: amtrakSuperlinerLod, params: SUPERLINER_PARAMS, game: { weight: 75, power: 0, maxspeed: 161, accel: null, variants: [{ params: { unit: "sleeper" }, weight: 73 }] }, catalog: COACH_CATALOG, loadingGauge: "us", references: "amtrak-superliner" },
  { id: "proc-vehicle-amtrak-acela", title: "Acela Express", build: acela, buildLod: acelaLod, params: ACELA_PARAMS, lodTriangles: 500, game: acelaGame(), catalog: EMU_CATALOG, loadingGauge: "us", references: "amtrak-acela" },
];
