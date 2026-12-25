// What makes the rebuilt Renfe 333 recognisable (docs/models/spain-trains.md): regression checks of the face that narrows
// over broad corner facets, the oblong buffers clear of the plough, the cab window apart from the door, the Talgo paint,
// the running gear that fills the space under the hood, and the budgets.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { renfe333, renfe333Lod } from "../generator/es333";
import { CAB_WINDOW, CREASE, DOOR, EAVE, HW, ROOF, SILL, tip } from "../generator/es333Body";
import { BUFFER, HALF, PLOUGH } from "../generator/es333Gear";
import { toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";

const LIVERIES = ["mercancias", "talgo", "operadora"] as const;
const built = LIVERIES.map((livery) => {
  const model = renfe333({ livery }), glb = toGlb("proc-vehicle-renfe-333", model);
  return { livery, model, glb, tris: readTriangles(glb) };
});
type V = readonly number[];
const talgo = built[1]!;
/** The triangles of a material every corner of which passes. */
const of = (k: number, mats: readonly string[], keep: (p: V) => boolean) => built[k]!.tris.filter((t) => mats.includes(t.material!) && t.p.every(keep));

describe("the Renfe 333", () => {
  it("narrows over the windscreen by broad facets and leans back over the crease", () => {
    for (const e of [1, -1]) {
      const face = of(1, ["faceGrey"], (p) => e * p[0]! > 9.5).flatMap((t) => t.p);
      const half = (y: number) => Math.max(...face.filter((p) => Math.abs(p[1] - y) < 0.03).map((p) => Math.abs(p[2])));
      expect(half(CREASE)).toBeGreaterThan(1.3);
      expect(half(ROOF)).toBeLessThan(0.9);
      expect(tip(CREASE) - tip(ROOF)).toBeGreaterThan(0.7);
    }
  });

  it("stands oblong buffers out beside the coupling, over a plough of its own", () => {
    for (const e of [1, -1]) {
      for (const s of [1, -1]) {
        const plate = triBounds(of(0, ["bufferPlate"], (p) => e * p[0]! > 10 && s * p[2]! > 0));
        expect(plate.max[2] - plate.min[2]).toBeGreaterThan(0.72);
        expect(plate.max[1] - plate.min[1]).toBeGreaterThan(0.38);
        expect(Math.max(e * plate.max[0], e * plate.min[0])).toBeGreaterThan(tip(SILL) + 0.25);
      }
      const plough = triBounds(of(0, ["plough"], (p) => e * p[0]! > 10));
      expect(plough.max[1]).toBeLessThan(BUFFER.y - 0.25);
      expect(plough.min[1]).toBeCloseTo(PLOUGH.y, 2);
      expect(plough.max[2] - plough.min[2]).toBeGreaterThan(2.6);
    }
  });

  it("has a cab window apart from the door, which has no glass", () => {
    for (const e of [1, -1]) for (const s of [1, -1]) {
      const glass = triBounds(of(2, ["glass"], (p) => e * p[0]! > 7 && s * p[2]! > HW - 0.05));
      const x = [e * glass.min[0], e * glass.max[0]].sort((a, b) => a - b);
      expect(x[0]).toBeGreaterThan(DOOR.x[1] + 0.2);
      expect(x[1]! - x[0]!).toBeLessThan(CAB_WINDOW.x[1] - CAB_WINDOW.x[0]);
    }
  });

  it("paints the Talgo's upper face grey and sweeps the bronze up behind the cab door", () => {
    for (const e of [1, -1]) for (const s of [1, -1]) {
      const bronze = of(1, ["bronze"], (p) => s * p[2]! > HW - 0.05);
      // the height the paint reaches in the triangles that touch the span
      const top = (x0: number, x1: number) => Math.max(...bronze.filter((t) => Math.max(...t.p.map((p) => e * p[0])) > x0 && Math.min(...t.p.map((p) => e * p[0])) < x1).flatMap((t) => t.p).map((p) => p[1]));
      expect(top(9.8, 11)).toBeLessThan(2.75);
      expect(top(4, 7)).toBeGreaterThan(3.2);
    }
    expect(of(1, ["bronze"], (p) => Math.abs(p[0]!) > 10.2 && p[1]! > CREASE + 0.02 && Math.abs(p[2]!) < 1)).toEqual([]);
  });

  it("fills the space under the hood: tall coil springs, a deep tank, boxes at its sides", () => {
    const { tris } = talgo;
    const spring = triBounds(tris.filter((t) => t.material === "springLight"));
    expect(spring.max[1] - spring.min[1]).toBeGreaterThan(0.55);
    const tank = triBounds(tris.filter((t) => t.material === "tank" && t.p.every((p) => p[0] > -3 && p[0] < 3.06)));
    expect(tank.min[1]).toBeLessThan(0.35);
    expect(tank.max[0] - tank.min[0]).toBeGreaterThan(5.9);
  });

  it("keeps the ribs under the eave", () => {
    const ribs = triBounds(built[0]!.tris.filter((t) => t.material === "ribShade"));
    expect(ribs.max[1]).toBeLessThan(EAVE);
  });

  it.each(built)("keeps its budgets, its gauge and no overlapping faces in $livery", ({ livery, model, glb, tris }) => {
    expect(model.exteriorTriangleCount()).toBeLessThanOrEqual(16000);
    expect(renfe333Lod({ livery }).triangleCount()).toBeLessThanOrEqual(100);
    const b = triBounds(tris);
    expect(b.max[0] - b.min[0]).toBeCloseTo(2 * HALF, 3);
    expect(b.max[2] - b.min[2]).toBeLessThanOrEqual(3.3);
    // centred across to a hundredth of a millimetre
    expect(Math.abs(b.max[2] + b.min[2])).toBeLessThan(1e-5);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
  });
});
