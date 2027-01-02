// The classic cabin (generator/classicCabin.ts): what names the Predigtstuhlbahn's cabin in its
// photographs -- twelve flat sides, longer along the rope, red under an ivory window band, the
// overhanging roof edge, the boxes under the floor, the A-frame beside the rope with its knee, eight
// wheels under a tall brake housing -- and the datums the game hangs it by.
import { describe, expect, it } from "vitest";
import { CLASSIC, classicCabin } from "../generator/classicCabin";
import { LEGACY_VEHICLES } from "../generator/legacyVehicles";
import { proceduralId } from "../generator/modelId";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, triBounds, type Tri } from "../generator/glbTriangles";
import { insideSeen } from "./collision";

const design = LEGACY_VEHICLES.find((d) => proceduralId(d.id) === "proc-vehicle-cabin-classic")!;
const model = design.build();
const glb = model.toGlb(design.id);
const { json, bin } = parseGlb(glb);
const tris = collectTriangles(json, bin);
const box = triBounds(tris);
const of = (mat: string, where: (p: readonly number[]) => boolean = () => true): Tri[] => tris.filter((t) => t.material === mat && t.p.every((p) => where(p)));

describe("the classic cabin", () => {
  it("is the registry's design, drawn from its photographs", () => {
    expect(design.build).toBe(classicCabin);
    expect(design.references).toBe("cabin-classic");
    expect(design.title).toBe("Classic Cable Car Cabin");
  });

  it("has twelve sides, 1.27 times as long as wide, red under a glazed ivory band", () => {
    const corners = new Set(of("red", (p) => p[1]! > 0.4 - 1e-4 && p[1]! < CLASSIC.waist + 1e-4).flatMap((t) => t.p).filter((p) => Math.abs(p[1] - CLASSIC.foot) < 1e-4).filter((p) => {
      const [x, z] = [Math.abs(p[0]), Math.abs(p[2])];
      return [[1.7, 0.4675], [1.1645, 1.0574], [0.4165, 1.3345]].some(([a, b]) => Math.hypot(x - a!, z - b!) < 1e-3);
    }).map((p) => `${p[0].toFixed(2)} ${p[2].toFixed(2)}`));
    expect(corners.size).toBe(12);
    const glass = of("glass");
    expect(glass).toHaveLength(24);
    expect(model.materials().glass!.glass).toBe(true);
    const g = triBounds(glass);
    expect(g.min[1]).toBeGreaterThan(CLASSIC.waist);
    expect(g.max[1]).toBeLessThan(CLASSIC.eave);
    expect(triBounds(of("red")).max[1]).toBeCloseTo(CLASSIC.waist, 3);
    expect((box.max[0]! - box.min[0]!) / (box.max[2]! - box.min[2]!)).toBeCloseTo(1.27, 1);
  });

  it("has a dark roof edge standing 3.5 cm over the window band on every side, with its own underside", () => {
    const rim = of("rim", (p) => p[1]! > CLASSIC.eave - 0.02 && p[1]! < CLASSIC.eave + 0.05);
    const b = triBounds(rim);
    expect(b.max[0]! - 1.7).toBeCloseTo(0.035, 3);
    expect(b.max[2]! - 1.3345).toBeCloseTo(0.035, 3);
    expect(rim.filter((t) => t.p.every((p) => p[1] <= CLASSIC.eave + 1e-4)).length).toBeGreaterThanOrEqual(24);
  });

  it("carries its number on both ends and boxes under both long sides", () => {
    for (const s of [-1, 1]) {
      const n = triBounds(of("ivory", (p) => s * p[0]! > 1.7 && Math.abs(p[2]!) < 0.2 && p[1]! < 1.5));
      expect(n.max[1]! - n.min[1]!).toBeCloseTo(0.521, 2);
      const under = triBounds(of("red", (p) => p[1]! < 0.42 && s * p[2]! > 0.4 && Math.abs(p[0]!) < 0.34));
      expect(under.min[1]).toBeCloseTo(0, 4);
      expect(s > 0 ? under.max[2] : -under.min[2]!).toBeCloseTo(1.325, 3);
    }
  });

  it("hangs from an A-frame beside the rope's plane whose knee leans in to the pin", () => {
    const at = (y0: number, y1: number): [number, number, number] => {
      const b = triBounds(of("iron", (p) => p[1]! >= y0 - 1e-4 && p[1]! <= y1 + 1e-4 && Math.abs(p[0]!) < 0.7 && p[2]! < 0.15));
      return [b.min[0]!, b.max[0]!, (b.min[2]! + b.max[2]!) / 2];
    };
    const foot = at(3.1, 3.45);
    const head = at(5.2, 5.42);
    const pin = at(5.4, 5.6);
    expect(foot[1] - foot[0]).toBeGreaterThan(1.05);
    expect(head[1] - head[0]).toBeLessThan(0.55);
    expect(foot[2]).toBeLessThan(-0.28);
    expect(pin[2]).toBeGreaterThan(-0.12);
  });

  it("keeps the datums: the wheels' tread on the rope, the sill plate at the floor, centred about the rope", () => {
    const height = box.max[1]! - box.min[1]!;
    expect(box.min[1]).toBeCloseTo(0, 4);
    expect(box.max[1]).toBeCloseTo(CLASSIC.top, 3);
    for (const k of [0, 2]) expect(box.min[k]! + box.max[k]!).toBeCloseTo(0, 3);
    const game = design.game!;
    if (!("ropeFrac" in game)) throw new Error("no rope datum");
    expect(game.ropeFrac! * height).toBeCloseTo(CLASSIC.rope, 2);
    expect(game.boardFrac! * height).toBeCloseTo(CLASSIC.sill, 2);
    // the rope and the sill are as far apart, in the game, as they were before the redraw
    expect((game.ropeFrac! - game.boardFrac!) * height * game.scale!).toBeCloseTo(5.693, 1);
    expect(game).toMatchObject({ maxspeed: 22, accel: null, scale: 1.0582, ropes: [{ kind: "haul", zFrac: 0, dyFrac: 0 }], ropeway: "circulating" });
    const wheels = of("steel", (p) => Math.abs(p[2]!) < 0.04 && p[1]! > CLASSIC.rope - 0.01 && Math.abs(p[0]!) > 0.28);
    expect(triBounds(wheels).min[1]).toBeCloseTo(CLASSIC.rope, 2);
    for (const e of [-1, 1]) for (const x of [0.45, 0.79, 1.13, 1.47]) expect(wheels.some((t) => t.p.every((p) => Math.abs(p[0] - e * x) < 0.151)), `wheel ${e * x}`).toBe(true);
    expect(triBounds(of("steel", (p) => p[1]! < 0.43 && p[2]! > 1.2)).max[1]).toBeCloseTo(CLASSIC.sill, 4);
  });

  it("shows no open back, through the panes either", () => {
    const shell = tris.filter((t) => t.material !== "glass").map((t) => t.p);
    for (const dir of [[0, 0.1, 1], [0.8, 0.1, 0.5], [-0.8, 0.5, 0.5], [0.5, -0.9, 0.3], [-0.3, 1, -0.4], [-0.5, -0.3, -0.9]] as const) expect(insideSeen(shell, [...dir], 0.04), dir.join(",")).toEqual([]);
  });

  it("stays within the cabins' budget, without flicker, near and far", () => {
    expect(model.triangleCount()).toBeLessThanOrEqual(8000);
    expect(findCoplanarOverlaps(glb, 1e-4)).toEqual([]);
    const far = design.buildLod!();
    expect(far.triangleCount()).toBeLessThanOrEqual(100);
    const farGlb = parseGlb(far.toGlb("far"));
    const b = triBounds(collectTriangles(farGlb.json, farGlb.bin));
    expect(b.min[1]).toBeCloseTo(0, 4);
    expect(b.max[1]).toBeCloseTo(CLASSIC.top, 3);
    expect(findCoplanarOverlaps(far.toGlb("far"), 1e-4)).toEqual([]);
  });
});
