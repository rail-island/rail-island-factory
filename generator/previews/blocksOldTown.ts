// City block previews over the old-town houses (oldtown) (blockKit.ts): this family's pools, and
// only their code, ride in its bundle.

import type { ParamValues } from "../design.ts";
import type { MeshBuilder } from "../meshBuilder.ts";
import { OLD_TOWN_HOUSES } from "../oldTownHouses.ts";
import { blockBuilders } from "./blockKit.ts";

const BLOCKS = blockBuilders(OLD_TOWN_HOUSES);
export function blockPreviewOldTown(values: ParamValues | undefined, type: string): MeshBuilder { return BLOCKS.build(values, type); }
export function blockPreviewOldTownLod(values: ParamValues | undefined, type: string): MeshBuilder { return BLOCKS.buildLod(values, type); }
