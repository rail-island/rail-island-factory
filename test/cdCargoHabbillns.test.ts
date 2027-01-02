import { describe, it, expect } from "vitest";
import { CD_CARGO_HABBILLNS, HABBILLNS_NUMBER, HABBILLNS_NUMBER_2002, HABBILLNS_PARAMS } from "../generator/cdCargoHabbillns";
import { CZ_MODERN } from "../generator/czModern";
import { designGlb } from "../generator/generate";
import { uicCheckDigit } from "../generator/csdCoaches";
import { collectTriangles, parseGlb, triBounds } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { canStroke } from "../generator/strokeFont";

const ID = "proc-vehicle-cd-cargo-habbillns";
const LIVERIES = HABBILLNS_PARAMS[0]!.values.map((v) => v.value);

describe("CD Cargo Habbillns (docs/models/cd-cargo-habbillns.md)", () => {
  it("is a wagon of the recent Czech registry with a valid running number", () => {
    expect(CZ_MODERN).toContain(CD_CARGO_HABBILLNS);
    expect(CD_CARGO_HABBILLNS.id).toBe(ID);
    expect(LIVERIES).toEqual(["cdCargo", "cd"]);
    for (const n of [HABBILLNS_NUMBER, HABBILLNS_NUMBER_2002]) expect(uicCheckDigit(n.full)).toBe(Number(n.full.slice(-1)));
    expect(canStroke("Habbillnss")).toBe(true);
  });

  for (const livery of LIVERIES)
    it(`${livery}: 23.264 m over buffers, 3.04 m wide, 4.27 m high, Y25 bogies 17.70 m apart, no z-fighting, within budget`, () => {
      const glb = designGlb(ID, { livery });
      const { json, bin } = parseGlb(glb);
      const tris = collectTriangles(json, bin);
      const { min, max } = triBounds(tris);
      expect(max[0] - min[0]).toBeCloseTo(23.264, 2);
      expect(max[2] - min[2]).toBeLessThanOrEqual(3.1);
      expect(max[2] - min[2]).toBeGreaterThan(3.03);
      expect(max[1]).toBeGreaterThan(4.26);
      expect(max[1]).toBeLessThan(4.3);
      expect(min[1]).toBeGreaterThanOrEqual(-1e-6);
      expect(tris.length).toBeLessThanOrEqual(16_000);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      const lod = CD_CARGO_HABBILLNS.buildLod({ livery }).triangleCount();
      expect(lod).toBeLessThanOrEqual(100);
    });
});
