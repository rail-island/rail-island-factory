// The Siemens Combino (Basel) and the Vienna ULF keep what makes them recognisable
// (docs/models/recognisable-trams.md).
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { triBounds } from "../generator/glbTriangles";
import { checkSpec, tramLodBudget, worldTram, worldTramLod, type WorldTramSpec } from "../generator/worldTramKit";
import { EUROPE_TRAM_SPECS, siemensCombinoSpec, viennaUlfSpec } from "../generator/worldTramsEurope";
import { insideSeen } from "./collision";

const CARS: Array<[string, WorldTramSpec]> = [["combino", siemensCombinoSpec({ length: "3" })], ["ulf", viennaUlfSpec()]];

describe.each(CARS)("the %s", (name, s) => {
  const glb = toGlb(`proc-vehicle-siemens-${name}`, worldTram(s));
  const tris = readTriangles(glb);

  it("has a face of its own at each end, doors on the right only, and unbroken windows on the left", () => {
    expect(checkSpec(s)).toEqual([]);
    expect(s.faces?.rear).toBeDefined();
    expect(s.faces!.rear).not.toBe(s.faces!.front);
    expect(s.doubleEnded).toBe(false);
    const glass = (sd: 1 | -1) => s.sideWindows!(sd).reduce((a, w) => a + w.u[1] - w.u[0], 0);
    expect(glass(-1)).toBeGreaterThan(glass(1) + 2);
  });

  it("is closed, without overlaps, and keeps its paint from afar", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(insideSeen(tris.map((t) => t.p), [1, 0.1, 0.05], 0.05)).toEqual([]);
    const lod = worldTramLod(s, tramLodBudget(s));
    expect(lod.triangleCount()).toBeLessThanOrEqual(tramLodBudget(s));
  });
});

it("the ULF is as long and as strong as its maker says", () => {
  const length = (s: WorldTramSpec): number => s.sections.reduce((a, b) => a + b, 0) + s.gap! * (s.sections.length - 1);
  expect(length(viennaUlfSpec())).toBeCloseTo(24.2, 2);
  expect(length(viennaUlfSpec({ length: "b" }))).toBeCloseTo(35.5, 2);
  const game = EUROPE_TRAM_SPECS.find((d) => d.id.endsWith("siemens-ulf"))!.game;
  expect(game).toMatchObject({ power: 480, variants: [{ power: 640 }] });
});

it("the ULF's portals stand full height at every joint, wider than the modules, its face narrower", () => {
  const s = viennaUlfSpec();
  const tris = readTriangles(toGlb("proc-vehicle-siemens-ulf", worldTram(s)));
  expect(s.trucks).toHaveLength(s.sections.length - 1);
  expect(s.trucks.every((t) => t.kind === "portal" && t.shell && t.shellLod)).toBe(true);
  const L = s.sections.reduce((a, b) => a + b, 0) + s.gap! * (s.sections.length - 1);
  const near = (x: number, r: number) => triBounds(tris.filter((t) => t.p.every((p) => Math.abs(p[0] - x) < r && p[1] < 3.31)));
  const arch = near(L / 2 - s.trucks[1]!.at, 0.48);
  expect(arch.max[1]).toBeGreaterThan(3.25);
  expect(arch.min[1]).toBeLessThan(0.15);
  expect(arch.max[2]).toBeGreaterThan(s.width / 2 + 0.02);
  // the rear face (no mirror) well inside the body's sides
  expect(near(-L / 2, 0.6).max[2]).toBeLessThan(s.width / 2 - 0.2);
});

it("the ULF's ends show no inside from ahead, behind or above, the bumper's ledge included", () => {
  const p = readTriangles(toGlb("proc-vehicle-siemens-ulf", worldTram(viennaUlfSpec()))).map((t) => t.p);
  for (const dir of [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0, 0.4, 1], [0, 0.4, -1]] as const) expect(insideSeen(p, [...dir], 0.04)).toHaveLength(0);
});
