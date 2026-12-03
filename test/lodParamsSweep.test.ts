// The whole catalog's LOD parameters (generator/lodParams.ts): every design's
// stated list holds over its sample - a variant's LOD is exactly the LOD of its
// selection with every other parameter at its default. Full-only (vite.config.ts).
// A failure means lodParams.json is stale: run `pnpm lod:params <id>`.

import { describe, expect, it } from "vitest";
import { ALL_VEHICLES, BUILDINGS, PROP_DESIGNS, VILLAGE_DESIGNS } from "../generator/generate";
import { lodParamsMismatch, lodParamsOf } from "../generator/lodParams";

const DESIGNS = [...BUILDINGS, ...VILLAGE_DESIGNS, ...ALL_VEHICLES, ...PROP_DESIGNS].filter((d) => d.params?.length);

describe("every design's LOD parameters", () => {
  for (const d of DESIGNS) {
    it(`hold for ${d.id}`, () => {
      const mismatch = lodParamsMismatch(d, lodParamsOf(d));
      expect(mismatch, `${d.id}: the LOD of ${JSON.stringify(mismatch)} is not its LOD selection's - run pnpm lod:params ${d.id}`).toBeNull();
    });
  }
});
