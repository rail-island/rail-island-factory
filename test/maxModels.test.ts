// The vehicles' max level of detail (generator/maxModels.ts, docs/models/max-detail.md):
// the budget and the flicker guard, the same vehicle as the full model, its own JS file,
// and nothing of it in what the game reads.

import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { DESIGNS, catalogFields } from "../generator/generate";
import { metaEntry } from "../generator/catalog";
import { MAX_MODELS, bundleMax, maxFields, maxProblems } from "../generator/maxModels";
import { MaxBuilder, lathe, tess } from "../generator/maxKit";
import { glbStats } from "../generator/glbStats";

describe("max models", () => {
  for (const [id, max] of MAX_MODELS) {
    const design = DESIGNS.get(id)!;
    // built once: a max model takes most of a second
    let built: ReturnType<typeof max.build> | undefined;
    const maxed = () => (built ??= max.build());
    const values = (max.params[0]?.values ?? []).map((v) => v.value);
    // the defaults, and the liveries with other cab paint, roof panels or intake
    const variants = [undefined, ...["cd363No009", "regiojet", "cdBlue"].filter((v) => values.includes(v)).map((v) => ({ [max.params[0]!.name]: v }))];

    it(`${id} keeps its budget and does not flicker`, () => {
      expect(max.triangles).toBeLessThanOrEqual(100_000);
      for (const v of variants) expect(maxProblems(id, v), JSON.stringify(v)).toEqual([]);
      expect(maxed().triangleCount()).toBeGreaterThan(5 * design.build().triangleCount());
    });

    it(`${id} is the full model's vehicle: size, rig, parts and clips`, () => {
      const [a, b] = [design.build(), maxed()];
      const [sa, sb] = [glbStats(a.toGlb(id)), glbStats(b.toGlb(id))];
      // the length over buffers and the rail exactly; fittings may reach a little further
      expect(sb.max[0]! - sb.min[0]!).toBeCloseTo(sa.max[0]! - sa.min[0]!, 2);
      expect(sb.max[1]).toBeCloseTo(sa.max[1]!, 2);
      for (const k of [1, 2]) expect(Math.abs(sb.min[k]! - sa.min[k]!)).toBeLessThan(0.06);
      expect(b.rig).toEqual(a.rig);
      const names = (m: typeof a) => m.clipDrives();
      expect(names(b)).toEqual(names(a));
    });

    it(`${id} is delivered in a JS file of its own, with smooth normals`, async () => {
      const code = (await bundleMax(id))!;
      const mod = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
      expect(mod.maxTriangleBudget).toBe(max.triangles);
      expect(mod.params).toEqual(max.params);
      const group = mod.buildMax(THREE, {}) as THREE.Group;
      let triangles = 0, smooth = 0;
      group.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const n = o.geometry.getAttribute("normal");
        triangles += n.count / 3;
        for (let i = 0; i < n.count; i += 3) if (n.getX(i) !== n.getX(i + 1) || n.getY(i) !== n.getY(i + 1) || n.getZ(i) !== n.getZ(i + 1)) smooth++;
      });
      expect(triangles).toBe(maxed().triangleCount());
      expect(smooth).toBeGreaterThan(triangles / 4);
      expect(group.userData.lod).toBe("max");
    });

    it(`${id}'s max level is not on the design, nor in its meta entry`, () => {
      expect(design.buildMax).toBeUndefined();
      expect(JSON.stringify(metaEntry(design, catalogFields(design)))).not.toMatch(/js-max|maxDetail/);
      expect(maxFields(id)).toEqual({ maxDetail: true, maxJsUrl: `js-max/${id}.js` });
    });
  }
});

describe("the max kit", () => {
  it("turns closed, outward-facing parts without empty triangles", () => {
    const m = new MaxBuilder({ a: { color: "#ffffff" } });
    lathe(m, "a", [0, 0, 0], [0, 1, 0], [[0, 0], [0, 0.5], [1, 0.5], [1, 0]], 12);
    expect(m.triangleCount()).toBe(12 * 4);
    const { min, max } = glbStats(m.toGlb("t"));
    expect(max[1]! - min[1]!).toBeCloseTo(1, 6);
  });

  it("triangulates an outline whichever way round it runs", () => {
    const ring: Array<[number, number]> = [[0, 0], [2, 0], [2, 2], [1, 0.5], [0, 2]];
    for (const r of [ring, [...ring].reverse()]) expect(tess(r)).toHaveLength(9);
  });
});
