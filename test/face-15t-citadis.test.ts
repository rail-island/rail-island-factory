// What tells the Skoda 15T and the Bordeaux Citadis 402 from the other trams
// (docs/models/recognisable-trams.md).

import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { streetBudgetOf } from "../generator/triangleBudget";
import { alstomCitadis, alstomCitadisSpec, skoda15t, skoda15tSpec } from "../generator/worldTramsEurope";
import { dubaiCitadisSpec } from "../generator/worldTramsWorld";

const tris = (m: { toGlb(n: string): Uint8Array }): Tri[] => { const { json, bin } = parseGlb(m.toGlb("t") as never); return collectTriangles(json, bin); };
/** The points of one material, and how far back from the front tip its nearest and farthest stand. */
const points = (ts: Tri[], mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);

describe("the Skoda 15T", () => {
  const m = skoda15t();
  const ts = tris(m);
  it("is a one-way car of three sections, Jacobs bogies under both joints, every bogie in its red covers", () => {
    const s = skoda15tSpec();
    expect(s.sections).toHaveLength(3);
    expect(s.trucks.map((t) => t.kind)).toEqual(["bogie", "jacobs", "jacobs", "bogie"]);
    expect(s.trucks.every((t) => t.cover === "skirt")).toBe(true);
    expect(s.doubleEnded).toBe(false);
  });
  it("frames the front screen in red only at the front, and shows red lamps only at the tail", () => {
    expect(points(ts, "edge").length).toBeGreaterThan(0);
    expect(Math.min(...points(ts, "edge").map((p) => p[0]!))).toBeGreaterThan(14.9);
    expect(Math.max(...points(ts, "lampRed").map((p) => p[0]!))).toBeLessThan(-14.9);
    expect(Math.min(...points(ts, "lampHead").map((p) => p[0]!))).toBeGreaterThan(14.9);
  });
  it("changes only colours with the livery", () => {
    expect(skoda15t({ livery: "riga" }).triangleCount()).toBe(m.triangleCount());
  });
});

describe("the Citadis 402", () => {
  it("has one head lamp on the centre line at each end, and a nose raked back over two metres", () => {
    const ts = tris(alstomCitadis());
    const lamps = points(ts, "lampHead");
    expect(Math.max(...lamps.map((p) => Math.abs(p[2]!)))).toBeLessThan(0.12);
    expect(Math.min(...lamps.map((p) => Math.abs(p[0]!)))).toBeGreaterThan(21.8);
    // the roof's height is reached only well behind the tip
    const high = ts.flatMap((t) => t.p).filter((p) => p[1]! > 3.27 && p[0]! > 15);
    expect(22 - Math.max(...high.map((p) => p[0]!))).toBeGreaterThan(2);
  });
  it("keeps its 44 m and seven sections in every livery; the draft Dubai Tram keeps its own spec", () => {
    for (const livery of ["bordeaux", "dublin", "dubai"]) expect(alstomCitadisSpec({ livery }).sections).toHaveLength(7);
    expect(alstomCitadisSpec({ livery: "dubai" }).width).toBe(2.65);
    expect(dubaiCitadisSpec().faces).toBeUndefined();
  });
  it("gives each city its own nose", () => {
    const has = (livery: string, mat: string) => points(tris(alstomCitadis({ livery })), mat).length > 0;
    // Dublin's yellow swoop and grey bumper, Dubai's anthracite hood; Bordeaux has neither
    expect(["bordeaux", "dublin", "dubai"].map((l) => has(l, "bumper"))).toEqual([false, true, false]);
    expect(["bordeaux", "dublin", "dubai"].map((l) => has(l, "hood"))).toEqual([false, false, true]);
    // a pair of head lamps in place of Bordeaux's single one
    for (const livery of ["dublin", "dubai"]) expect(Math.min(...points(tris(alstomCitadis({ livery })), "lampHead").map((p) => Math.abs(p[2]!)))).toBeGreaterThan(0.5);
  });
  it("hides the bogies behind skirts to the street in every livery", () => {
    for (const livery of ["bordeaux", "dublin", "dubai"]) {
      const spec = alstomCitadisSpec({ livery });
      const m = alstomCitadis({ livery });
      const ts = tris(m);
      const skirt = spec.paint[0]![1] === "sill" ? "body" : spec.paint[0]![1];
      for (const t of spec.trucks) {
        const over = points(ts, skirt).filter((p) => Math.abs(p[0]! - (22 - t.at)) < 1.35 && Math.abs(p[2]!) > spec.width / 2 - 0.02);
        expect(Math.min(...over.map((p) => p[1]!)), `${livery} ${t.at}`).toBeLessThan(0.3);
      }
      expect(m.exteriorTriangleCount(), livery).toBeLessThanOrEqual(streetBudgetOf(m));
      expect(findCoplanarOverlaps(m.toGlb("t") as never), livery).toEqual([]);
    }
  });
});
