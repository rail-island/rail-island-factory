// What makes the InterCity 225 recognisable (docs/models/recognisable-trains.md "br-ic225").

import { describe, expect, it } from "vitest";
import { CLASS91_LENGTH, ic225Train, MK4_WINDOW_COUNT } from "../generator/brIc225";
import { brIc225, brIc225Lod } from "../generator/ukUnits";
import type { MaterialSpec } from "../generator/meshCore";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { triBounds } from "../generator/glbTriangles";

const built = (p: Record<string, string> = {}) => {
  const m = brIc225(p);
  const glb = toGlb("proc-vehicle-br-ic225", m);
  return { m, glb, tris: readTriangles(glb) };
};
const LIVERIES = ["intercity", "lner"] as const;
const H = CLASS91_LENGTH / 2;
/** The nose's tip behind the buffer heads. */
const TIP = 0.23;

describe("the InterCity 225's face", () => {
  const locos = LIVERIES.map((livery) => built({ livery }));
  const train = built({ unit: "train", cars: "3", livery: "lner" });

  it("rakes one flat wedge from the windscreen's head down to the lamp band, the chin cut back under it", () => {
    for (const { tris } of locos) {
      const face = tris.filter((t) => (t.material === "glass" || t.material === "warning") && t.p.every((q) => q[0] > H - 2 && Math.abs(q[2]) < 1.04 && q[1] > 1.88 - 1e-3));
      const pts = face.flatMap((t) => t.p);
      const xAt = (y: number) => Math.max(...pts.filter((q) => Math.abs(q[1] - y) < 0.04).map((q) => q[0]));
      // about 45 degrees, the yellow panel and the glass in one line
      const lower = (xAt(1.88) - xAt(2.68)) / 0.8, upper = (xAt(2.75) - xAt(3.28)) / 0.53;
      expect(lower).toBeGreaterThan(0.85);
      expect(lower).toBeLessThan(1.15);
      expect(Math.abs(upper - lower)).toBeLessThan(0.15);
      const chin = tris.filter((t) => t.material === "warning" && t.p.every((q) => q[0] > H - 1 && q[1] < 1.58)).flatMap((t) => t.p);
      expect(Math.max(...chin.map((q) => q[0])) - Math.max(...chin.filter((q) => q[1] < 1.14).map((q) => q[0]))).toBeGreaterThan(0.25);
    }
  });

  it("has two wide flat panes meeting at a thin post", () => {
    for (const { tris } of locos) for (const s of [-1, 1]) {
      const pane = triBounds(tris.filter((t) => t.material === "glass" && t.p.every((q) => q[0] > H - 1.8 && s * q[2] > 0 && Math.abs(q[2]) < 1.04)));
      expect(pane.max[2] - pane.min[2]).toBeGreaterThan(0.85);
      expect(Math.min(Math.abs(pane.min[2]), Math.abs(pane.max[2]))).toBeLessThan(0.06);
    }
  });

  it("carries rectangular lamp units either side of a wide grille in one full-width band", () => {
    for (const { tris } of locos) {
      const band = triBounds(tris.filter((t) => t.material === "lampSteel" && t.p.every((q) => q[0] > H - 0.35 && Math.abs(q[2]) < 1.04)));
      expect(band.max[2] - band.min[2]).toBeGreaterThan(2);
      expect(band.min[1]).toBeGreaterThan(1.55);
      expect(band.max[1]).toBeLessThan(1.9);
      const lens = triBounds(tris.filter((t) => t.material === "lampLens" && t.p.every((q) => q[0] > H - 0.4 && q[2] > 0)));
      expect(lens.max[2] - lens.min[2]).toBeGreaterThan(1.5 * (lens.max[1] - lens.min[1]));
    }
  });

  it("slopes the front edge of the cab's side window with the windscreen", () => {
    for (const { tris } of locos) for (const s of [-1, 1]) {
      const pts = tris.filter((t) => t.material === "glass" && t.p.every((q) => q[0] > H - TIP - 2.24 && q[2] * s > 1.12)).flatMap((t) => t.p);
      const xAt = (lo: number, hi: number) => Math.max(...pts.filter((q) => q[1] > lo && q[1] < hi).map((q) => q[0]));
      expect(xAt(2.7, 2.85) - xAt(3.2, 3.3)).toBeGreaterThan(0.3);
    }
  });

  it("stands on bogies 10.5 m apart with tall coil springs, a slatted equipment case between them", () => {
    const { m, tris } = locos[0]!;
    const xs = m.rig!.supports!.map((p) => p.x).sort((a, b) => b - a);
    expect(xs[0]! - xs[1]!).toBeCloseTo(10.5, 2);
    for (const x of xs) for (const s of [-1, 1]) {
      const spring = triBounds(tris.filter((t) => t.material === "spring" && t.p.every((q) => Math.abs(q[0] - x) < 0.6 && q[2] * s > 0)));
      expect(spring.max[1] - spring.min[1]).toBeGreaterThan(0.5);
    }
    const slats = triBounds(tris.filter((t) => t.material === "caseGrey"));
    expect(slats.max[0] - slats.min[0]).toBeGreaterThan(4);
    expect(slats.min[1]).toBeLessThan(0.45);
  });

  it("ends in a blunt second cab, its lamps in a housing below an upright windscreen", () => {
    for (const { tris } of locos) {
      const glass = triBounds(tris.filter((t) => t.material === "glass" && t.p.every((q) => q[0] < -H + 0.65 && Math.abs(q[2]) < 1.05)));
      expect(glass.max[0] - glass.min[0]).toBeLessThan(0.1);
      const housing = triBounds(tris.filter((t) => t.material === "warning" && t.p.every((q) => q[0] < 0 && q[1] > 1.3 && q[1] < 2.2)));
      expect(glass.min[0] - housing.min[0]).toBeGreaterThan(0.25);
    }
  });

  it("raises the pantograph over the well next to the blunt end, on the locomotive only", () => {
    const at = (b: typeof train) => triBounds(b.tris.filter((t) => t.material === "carbon"));
    const lone = at(locos[1]!);
    expect(lone.max[0]).toBeLessThan(-4);
    expect(lone.max[1]).toBeCloseTo(5.88, 2);
    const loco = ic225Train(3)[0]!;
    expect(at(train).min[0]).toBeGreaterThan(loco.lo);
  });

  it("leans the Mark 4's sides in above the waist and gives it plug doors at both ends", () => {
    const { tris } = built({ unit: "middleCar", livery: "lner" });
    const white = tris.filter((t) => t.material === "body").flatMap((t) => t.p);
    const wide = (y: number) => Math.max(...white.filter((q) => Math.abs(q[1] - y) < 0.05).map((q) => q[2]));
    expect(wide(1.95) - wide(3.36)).toBeGreaterThan(0.18);
    // a grey leaf on each side near each end, standing in its own opening
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      const leaf = triBounds(tris.filter((t) => t.material === "doorGrey" && t.p.every((q) => q[0] * e > 9 && q[2] * s > 1)));
      expect(leaf.max[0] - leaf.min[0]).toBeGreaterThan(0.75);
      expect(leaf.max[1] - leaf.min[1]).toBeGreaterThan(1.9);
    }
    expect(MK4_WINDOW_COUNT).toBeGreaterThanOrEqual(9);
  });

  it("closes the train with a driving van trailer: the wedge again, with hatches, luggage doors and no pantograph", () => {
    const dvt = ic225Train(3)[2]!;
    const own = train.tris.filter((t) => t.p.every((q) => q[0] < dvt.hi));
    const nose = triBounds(own.filter((t) => t.material === "warning"));
    expect(nose.max[0]).toBeLessThan(dvt.lo + 1.3);
    expect(own.some((t) => t.material === "carbon")).toBe(false);
    // round buffers against the locomotive's wide ones
    const head = triBounds(own.filter((t) => t.material === "bufferHead" && t.p.every((q) => q[0] < dvt.lo + 0.06 && q[2] > 0)));
    expect((head.max[2] - head.min[2]) / (head.max[1] - head.min[1])).toBeCloseTo(1, 1);
  });

  it("marks every pane as glass, and nothing opaque with a pane's name", () => {
    for (const b of [...locos, train, built({ unit: "middleCar" })]) {
      const model = b.m as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
      expect(model.groups.has("glass")).toBe(true);
      for (const mat of model.groups.keys()) expect([mat, model.palette[mat]!.glass === true]).toEqual([mat, /glass|windscreen|window|visor/i.test(mat)]);
    }
  });

  it("draws no coplanar faces, and the wedge again on the distant model", () => {
    for (const b of [...locos, train]) expect(findCoplanarOverlaps(b.glb)).toEqual([]);
    const lod = readTriangles(toGlb("proc-vehicle-br-ic225", brIc225Lod({})));
    const y = lod.filter((t) => t.material === "warning" && t.p.every((q) => q[0] > 0 && q[1] > 1.85)).flatMap((t) => t.p);
    const x = (top: boolean) => Math.max(...y.filter((q) => (top ? q[1] > 2.6 : q[1] < 1.95)).map((q) => q[0]));
    expect(x(false) - x(true)).toBeGreaterThan(0.5);
  });
});
