// Swiss electric locomotives: the registry. Each has its own module: the Re 460 (re460.ts), the
// Re 4/4 II (sbbRe420.ts), the Re 6/6 (sbbRe620.ts), the Ae 6/6 (sbbAe66.ts), the Ce 6/8 II "Krokodil"
// (chCe68.ts), the Ae 8/14 "Landi" (sbbAe814.ts), and on the metre gauge the Rhaetian Railway's
// Ge 4/4 III (rhbGe443.ts) and Ge 6/6 I "Krokodil" (chGe66.ts) and the Matterhorn Gotthard Bahn's
// rack HGe 4/4 II (mgbHge442.ts). See docs/models/switzerland-trains.md.

import type { ProceduralDesign } from "./design.ts";
import { ELECTRIC_LOCO_CATALOG } from "./cd163.ts";
import { locoGame } from "./frLocos.ts";
import { sbbRe460, sbbRe460Lod } from "./re460.ts";
import { mgbHge442, mgbHge442Lod } from "./mgbHge442.ts";
import { CE68_PARAMS, sbbCe68, sbbCe68Lod } from "./chCe68.ts";
import { GE66_PARAMS, rhbGe66, rhbGe66Lod } from "./chGe66.ts";
import { rhbGe443, rhbGe443Lod } from "./rhbGe443.ts";
import { RE420_PARAMS, sbbRe420, sbbRe420Lod } from "./sbbRe420.ts";
import { RE620_PARAMS, sbbRe620, sbbRe620Lod } from "./sbbRe620.ts";
import { AE66_PARAMS, sbbAe66, sbbAe66Lod } from "./sbbAe66.ts";
import { sbbAe814, sbbAe814Lod } from "./sbbAe814.ts";

export { sbbRe460, sbbRe460Lod };
export { mgbHge442, mgbHge442Lod };
export { sbbCe68, sbbCe68Lod };
export { rhbGe66, rhbGe66Lod };
export { rhbGe443, rhbGe443Lod };
export { sbbRe420, sbbRe420Lod };
export { sbbRe620, sbbRe620Lod };
export { sbbAe66, sbbAe66Lod };
export { sbbAe814, sbbAe814Lod };

const E = ELECTRIC_LOCO_CATALOG;

export const CH_LOCOS: ProceduralDesign[] = [
  // its own measured body (re460.ts), no livery parameter
  { id: "proc-vehicle-sbb-re460", title: "SBB Re 460", build: sbbRe460, buildLod: sbbRe460Lod, game: locoGame(84, 6100, 230), catalog: E, references: "sbb-re460" },
  // measured from photographs in its own module (sbbRe420.ts, with the face in sbbBoFace.ts)
  { id: "proc-vehicle-sbb-re420", title: "SBB Re 4/4 II", build: sbbRe420, buildLod: sbbRe420Lod, params: RE420_PARAMS, game: locoGame(80, 4700, 140), catalog: E, references: "sbb-re420" },
  // likewise, in sbbRe620.ts
  { id: "proc-vehicle-sbb-re620", title: "SBB Re 6/6", build: sbbRe620, buildLod: sbbRe620Lod, params: RE620_PARAMS, game: locoGame(120, 7850, 140), catalog: E, references: "sbb-re620" },
  // likewise, in sbbAe66.ts
  { id: "proc-vehicle-sbb-ae66", title: "SBB Ae 6/6", build: sbbAe66, buildLod: sbbAe66Lod, params: AE66_PARAMS, game: locoGame(120, 4300, 125), catalog: E, references: "sbb-ae66" },
  { id: "proc-vehicle-sbb-ce68", title: "SBB Ce 6/8 II Krokodil", build: sbbCe68, buildLod: sbbCe68Lod, params: CE68_PARAMS, game: locoGame(128, 2700, 65), catalog: E, references: "sbb-ce68" },
  // a double locomotive hinged at its middle; its own module (sbbAe814.ts), from SBB's type sheet and photographs
  { id: "proc-vehicle-sbb-ae814", title: "SBB Ae 8/14 Landi", build: sbbAe814, buildLod: sbbAe814Lod, game: locoGame(240, 8160, 110), catalog: E, references: "sbb-ae814" },
  // no livery parameter; its own module (rhbGe443.ts), from the maker's cut-out sheet and photographs
  { id: "proc-vehicle-rhb-ge443", title: "RhB Ge 4/4 III", build: rhbGe443, buildLod: rhbGe443Lod, game: locoGame(62, 2400, 100), catalog: E, references: "rhb-ge443" },
  { id: "proc-vehicle-rhb-ge66", title: "RhB Ge 6/6 I Krokodil", build: rhbGe66, buildLod: rhbGe66Lod, params: GE66_PARAMS, game: locoGame(66, 794, 55), catalog: E, references: "rhb-ge66" },
  // its own module (mgbHge442.ts), from the maker's drawing and photographs, no livery parameter
  { id: "proc-vehicle-mgb-hge442", title: "MGB HGe 4/4 II", build: mgbHge442, buildLod: mgbHge442Lod, game: locoGame(64, 1932, 90), catalog: E, references: "mgb-hge442" },
];
