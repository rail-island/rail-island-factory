// pnpm lod:params: works out every parametric design's LOD parameters
// (lodParams.ts) and writes generator/lodParams.json. `pnpm lod:params <id>...`
// redoes only the named designs and keeps the other entries.

import fs from "node:fs";
import { ALL_VEHICLES, BUILDINGS, PROP_DESIGNS, VILLAGE_DESIGNS } from "./generate.ts";
import { deriveLodParams, LOD_PARAMS_FILE, lodParamsTable } from "./lodParams.ts";

/** The designs the game's meta files list: their LODs are what the game builds. */
export const LOD_PARAM_DESIGNS = [...BUILDINGS, ...VILLAGE_DESIGNS, ...ALL_VEHICLES, ...PROP_DESIGNS].filter((d) => d.params?.length);

const only = process.argv.slice(2);
const out: Record<string, string[]> = only.length ? { ...(lodParamsTable() as Record<string, string[]>) } : {};
const t0 = Date.now();
let shared = 0;
for (const d of LOD_PARAM_DESIGNS) {
  if (only.length && !only.includes(d.id)) continue;
  const t = Date.now();
  out[d.id] = deriveLodParams(d);
  if (out[d.id]!.length < d.params!.length) shared++;
  const ms = Date.now() - t;
  if (ms > 3000) console.log(`${d.id}: ${ms} ms`);
}
const sorted = Object.fromEntries(Object.keys(out).sort().map((k) => [k, out[k]!]));
fs.writeFileSync(LOD_PARAMS_FILE, `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`${Object.keys(sorted).length} designs, ${shared} of them share LODs across variants, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
