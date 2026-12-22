// The Karosa 700 and 900 series' own ends (generator/karosaFaces.ts, docs/models/recognisable-buses.md):
// what tells the types apart, no overlapping faces and no hole into the body at the curved ends.

import { describe, expect, it } from "vitest";
import { DESIGNS, toGlb } from "../generator/generate";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { insideSeen, type Tri, type V3 } from "./collision";

const load = (id: string, variant: string) => {
  const glb = toGlb(id, DESIGNS.get(id)!.build({ variant }));
  const g = parseGlb(glb);
  const tris = collectTriangles(g.json, g.bin);
  const on = (mat: string) => tris.filter((t) => t.material === mat).flatMap((t) => t.p as V3[]);
  return { glb, tris, on, nose: Math.max(...tris.flatMap((t) => t.p.map((p) => p[0]))) };
};
type Bus = ReturnType<typeof load>;
const reach = (p: V3[]) => Math.max(...p.map((v) => Math.abs(v[2])));
/** The rear window: glass within half a metre of the tail that faces back, its half width. */
const rearWindow = (b: Bus) => reach(b.on("glass").filter((v) => v[0] < 0.35));

describe("karosa faces", () => {
  const short = "proc-vehicle-karosa-short";
  const long = "proc-vehicle-karosa-long";
  const b731 = load(short, "b731");
  const b951 = load(short, "b951e");
  const b941 = load(long, "b941");

  it("gives the 700 a full-width rear window, the 900 a narrower one", () => {
    expect(rearWindow(b731)).toBeGreaterThan(1.0);
    expect(rearWindow(b941)).toBeLessThan(0.95);
  });

  it("puts the tail lamps low on the 700 and tall round the corner on the 900", () => {
    const top = (b: Bus) => Math.max(...b.on("lampAmber").filter((v) => v[0] < 0.5).map((v) => v[1]));
    expect(top(b731)).toBeLessThan(1.2);
    expect(top(b941)).toBeGreaterThan(1.3);
  });

  it("has the dark mask on the 700 only, the high markers on the 951", () => {
    expect(b731.on("maskGrey").length).toBeGreaterThan(0);
    expect(b951.on("maskGrey")).toHaveLength(0);
    const high = (b: Bus) => b.on("marker").filter((v) => v[1] > 2.6 && v[0] < 1).length;
    expect(high(b951)).toBeGreaterThan(0);
    expect(high(b731)).toBe(0);
  });

  it.each([["b731", b731], ["b951e", b951], ["b941", b941]] as Array<[string, Bus]>)("closes the ends of the %s without overlaps", (_, b) => {
    expect(findCoplanarOverlaps(b.glb)).toEqual([]);
    const tris = b.tris.map((t): Tri => t.p as Tri);
    for (const d of [[0, 0.4, 1], [0.6, 0.4, 1], [-0.6, 0.4, -1]] as V3[]) expect(insideSeen(tris, d, 0.05), d.join()).toEqual([]);
  });
});
