// What makes the Delhi Metro's RS1 itself (docs/models/india-trains.md; generator/inDelhiMetroNose.ts,
// inDelhiMetroCar.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-dmrc-rs1";
type P = readonly [number, number, number];
const points = (ts: readonly Tri[]): P[] => ts.flatMap((t) => t.p as unknown as P[]);
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p): [number, number] => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);
const exterior = (params: Record<string, string>): Tri[] => readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
/** The coupler's cone stands 0.2 m ahead of the lip under the door. */
const REACH = 0.2;

describe("the RS1's driving end", () => {
  const tris = exterior({ unit: "endCar" });
  const lip = span(points(tris), 0)[1] - REACH;
  /** A material's points as [d behind the lip, height, side], over the first `to` metres. */
  const face = (mat: string, to = 1.2): P[] => points(tris.filter((t) => t.material === mat)).map((p): P => [lip - p[0], p[1], p[2]]).filter((p) => p[0] < to);

  it("carries a smooth skirt down beside the coupler with no bumper bar across it", () => {
    const skin = face("cab");
    expect(span(skin, 1)[0]).toBeLessThan(0.68);
    // under the door nothing crosses the opening but the plate hanging from the lip
    expect(span(skin.filter((p) => Math.abs(p[2]) < 0.5), 1)[0]).toBeGreaterThan(1.05);
    // beside it the skirt only ever falls back going down, by little
    const at = (y0: number, y1: number): number => span(skin.filter((p) => Math.abs(p[2]) > 0.7 && Math.abs(p[2]) < 1.0 && p[1] > y0 && p[1] < y1), 0)[0];
    expect(at(1.0, 1.1)).toBeGreaterThan(0.08);
    expect(at(0.64, 0.7) - at(1.0, 1.1)).toBeGreaterThan(0.03);
    expect(at(0.64, 0.7)).toBeLessThan(0.32);
  });

  it("runs the door down to a lip, its foot curling forward over the coupler", () => {
    const door = face("cab").filter((p) => Math.abs(p[2]) < 0.61 && Math.abs(p[2]) > 0.55);
    expect(span(door.filter((p) => p[1] > 1.16 && p[1] < 1.2), 0)[0]).toBeLessThan(0.005);
    expect(span(door.filter((p) => p[1] > 1.48 && p[1] < 1.7), 0)[0]).toBeGreaterThan(0.1);
    const seam = face("seam").filter((p) => Math.abs(Math.abs(p[2]) - 0.612) < 0.012);
    expect(span(seam, 1)[0]).toBeLessThan(1.16);
    expect(span(seam, 1)[1]).toBeCloseTo(3.614, 1);
  });

  it("reaches a square coupler head out below the door", () => {
    const head = face("couplerFace");
    expect(span(head, 0)[0]).toBeCloseTo(-REACH, 3);
    expect(span(head, 1)[1]).toBeLessThan(1.08);
    expect(span(head, 1)[1] - span(head, 1)[0]).toBeGreaterThan(0.38);
    expect(span(face("couplerDark"), 1)[0]).toBeLessThan(0.56);
  });

  it("holds pane, display and red lamp housing in each black field", () => {
    for (const s of [1, -1]) {
      const of = (mat: string): P[] => face(mat).filter((p) => p[2] * s > 0.3);
      const field = of("cabMask"), pane = of("cabGlass"), sign = of("display"), lamp = of("lampFrame");
      for (const q of [pane, sign, lamp]) {
        expect(span(q, 1)[0]).toBeGreaterThan(span(field, 1)[0] - 0.02);
        expect(span(q, 1)[1]).toBeLessThan(span(field, 1)[1]);
      }
      expect(span(sign, 1)[0]).toBeGreaterThan(span(pane, 1)[1]);
      expect(span(lamp, 1)[1]).toBeLessThan(span(pane, 1)[0]);
      // the tail lamp outside, the headlamp inside
      expect(Math.min(...of("lampRed").map((p) => Math.abs(p[2])))).toBeGreaterThan(Math.max(...of("lampHead").map((p) => Math.abs(p[2]))));
    }
  });
});

describe("the RS1's cars", () => {
  for (const unit of ["endCar", "middleCar"]) describe(unit, () => {
    const tris = exterior({ unit }), of = (mat: string): Tri[] => tris.filter((t) => t.material === mat);

    it("stands the gutter box out over the doors with a dark underside", () => {
      const box = points(of("gutter")), wall = points(of("ss"));
      const reach = span(box, 2)[1];
      expect(reach).toBeGreaterThan(Math.max(...wall.filter((p) => p[1] > 3.1).map((p) => p[2])) + 0.1);
      const under = of("eaveShade").filter((t) => t.p.every((p) => Math.abs(p[1] - 3.245) < 1e-3));
      expect(span(points(under), 2)[1]).toBeCloseTo(reach, 3);
      expect(span(points(under), 0)[1] - span(points(under), 0)[0]).toBeGreaterThan(19);
    });

    it("rounds every window and hangs the lighter leaves outside the wall", () => {
      const glass = points(of("glass")).filter((p) => p[2] > 1.3), head = Math.max(...glass.map((p) => p[1]));
      const wide = glass.filter((p) => p[1] > 2.6), top = wide.filter((p) => p[1] > head - 0.002);
      for (const p of top) expect(wide.some((q) => q[1] < head - 0.03 && Math.abs(Math.abs(q[0] - p[0]) - 0.09) < 0.095)).toBe(true);
      const leaf = points(of("leaf")).filter((p) => p[1] > 1.3 && p[1] < 2.2 && p[2] > 1.3), wall = points(of("ss")).filter((p) => p[1] > 1.3 && p[1] < 2.2);
      expect(span(leaf, 2)[1] - span(wall, 2)[1]).toBeGreaterThan(0.07);
      const model = DESIGNS.get(ID)!.build({ unit }) as unknown as { palette: Record<string, MaterialSpec> };
      expect(parseInt(model.palette.leaf!.color.slice(1, 3), 16)).toBeGreaterThan(parseInt(model.palette.ss!.color.slice(1, 3), 16));
    });

    it("slopes the roof units' sides in from the wide foot and ramps them down to the ribbed roof", () => {
      const pod = points(of("podGrey")).filter((p) => p[1] > 3.7), at = (y: number): number => Math.max(...pod.filter((p) => Math.abs(p[1] - y) < 0.03).map((p) => p[2]));
      expect(at(3.87)).toBeGreaterThan(1.1);
      expect(at(4.345)).toBeLessThan(0.8);
      const ramp = points(of("podRamp"));
      expect(span(ramp, 1)[1]).toBeCloseTo(span(pod, 1)[1], 1);
      expect(of("rib").length).toBeGreaterThan(40);
      expect(of("slat").length).toBeGreaterThan(20);
    });
  });

  it("raises the pantographs over the motor cars next to the driving trailers, at their inner ends", () => {
    for (const cars of ["4", "6", "8"]) {
      const tris = exterior({ unit: "train", cars }), red = points(tris.filter((t) => t.material === "pantograph"));
      const [x0, x1] = span(points(tris), 0), mid = (x0 + x1) / 2;
      for (const s of [1, -1]) {
        const near = red.filter((p) => (p[0] - mid) * s > 0);
        const from = s > 0 ? x1 - span(near, 0)[1] : span(near, 0)[0] - x0, to = s > 0 ? x1 - span(near, 0)[0] : span(near, 0)[1] - x0;
        expect(from, `${cars} ${s}`).toBeGreaterThan(21.84 + 17);
        expect(to, `${cars} ${s}`).toBeLessThan(21.84 + 21.34);
      }
    }
  });

  it("marks every pane as glass and names no opaque paint after one", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const model = DESIGNS.get(ID)!.build({ unit }) as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
      for (const mat of model.groups.keys()) if (/glass|windscreen|window|visor|screen/i.test(mat) && !mat.startsWith("interior")) expect(model.palette[mat]!.glass, `${unit} ${mat}`).toBe(true);
      expect(model.groups.has("glass")).toBe(true);
    }
  });
});
