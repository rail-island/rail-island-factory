import { proceduralId } from "../generator/modelId.ts";
// The parametric chairlift chair (chairliftChair.ts): seat count, weather bubble and
// colour. The parametric suite (params.test.ts) checks every combination against
// the JS model; this file holds the chair's own contract: its budget, the rope
// and seat datums the game would hang it by, and what each parameter changes.

import { describe, expect, it } from "vitest";
import { CABLE_CABIN_CATALOG, CHAIR, CHAIRLIFT_PARAMS, chairliftChair } from "../generator/cableCabins";
import { chairliftChairLod } from "../generator/chairliftChair";
import { DESIGNS } from "../generator/generate";
import { coverageCombinations, paramCombinations, type ParamValues } from "../generator/design";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { sample } from "./catalogCache";

const ID = "proc-vehicle-chairlift-chair";
const glb = (combo: ParamValues): Uint8Array => chairliftChair(combo).toGlb(ID);
const tris = (combo: ParamValues): Tri[] => {
  const { json, bin } = parseGlb(glb(combo));
  return collectTriangles(json, bin);
};
const span = (ts: Tri[], axis: number): [number, number] => {
  let lo = Infinity;
  let hi = -Infinity;
  for (const t of ts) for (const p of t.p) {
    lo = Math.min(lo, p[axis]!);
    hi = Math.max(hi, p[axis]!);
  }
  return [lo, hi];
};

describe("the chairlift chair", () => {
  it("is a parametric cable car design: seats 6/4/8, an open chair or a bubble, six colours", () => {
    const d = DESIGNS.get(proceduralId(ID))!;
    expect(d.title).toBe("Chairlift Chair");
    expect(d.catalog).toEqual(CABLE_CABIN_CATALOG);
    expect(d.references).toBe("chairlift");
    expect(d.finishParams).toEqual(["color"]);
    expect(CHAIRLIFT_PARAMS.map((p) => [p.name, p.default, p.values.map((v) => v.value)])).toEqual([
      ["seats", "6", ["6", "4", "8"]],
      ["cover", "none", ["none", "bubble"]],
      ["color", "orange", ["orange", "blue", "red", "yellow", "green", "grey"]],
    ]);
    expect(paramCombinations(CHAIRLIFT_PARAMS)).toHaveLength(36);
  });

  it("stays within the 8,000-triangle cabin budget and does not flicker in any variant", () => {
    for (const combo of sample(coverageCombinations(CHAIRLIFT_PARAMS, ["color"]))) {
      const g = glb(combo);
      expect(glbStats(g).triangles, JSON.stringify(combo)).toBeLessThanOrEqual(8000);
      expect(findCoplanarOverlaps(g, 1e-4), JSON.stringify(combo)).toEqual([]);
    }
  });

  it("builds the same bytes twice", () => {
    expect(Buffer.from(glb({ seats: "8", cover: "none" })).equals(Buffer.from(glb({ seats: "8", cover: "none" })))).toBe(true);
  });

  it("keeps the rope (through the grip, drawn by the game) at y 3.60 along x and the seat top at 0.62, whatever the variant", () => {
    for (const combo of sample(coverageCombinations(CHAIRLIFT_PARAMS, ["color"]))) {
      const ts = tris(combo);
      // no rope is drawn (the game draws it); the grip's jaws close round its axis
      expect(ts.filter((t) => t.material === "rubber")).toHaveLength(0);
      const jaws = ts.filter((t) => t.material === "steel" && t.p.every((p) => Math.hypot(p[1] - CHAIR.rope, p[2]) < 0.07 && Math.abs(p[0]) < 0.31));
      const [y0, y1] = span(jaws, 1);
      expect((y0 + y1) / 2).toBeCloseTo(CHAIR.rope, 3);
      // the cushions' tops: the highest seat-coloured level faces, ahead of the backrests (the riders face -x)
      const cushions = ts.filter((t) => t.material === "seat" && t.p.every((p) => -p[0] > 0.1));
      expect(span(cushions, 1)[1]).toBeCloseTo(CHAIR.seat, 3);
      // it hangs from the rope: the footrest reaches down to the ground line
      const all = span(ts, 1);
      expect(all[0]).toBeCloseTo(0, 5);
      expect(all[1]).toBeLessThan(CHAIR.rope + 0.4);
    }
  });

  it("lines its seats up across the rope, the riders facing the travel (-x)", () => {
    // regression: the chair was drawn with its seats along the rope, a quarter turn out
    const ts = tris({ seats: "8" });
    const seats = ts.filter((t) => t.material === "seat");
    const [x0, x1] = span(seats, 0), [z0, z1] = span(seats, 2);
    expect(z1 - z0).toBeGreaterThan(8 * CHAIR.pitch - 0.1);
    expect(x1 - x0).toBeLessThan(1);
    expect(ts.filter((t) => t.material === "cover")).toHaveLength(0);
    // the footrest and the safety bar lie ahead of the riders, the backrests behind them
    const foot = ts.filter((t) => t.material === "gear");
    expect(span(foot, 0)[0]).toBeLessThan(-0.3);
    expect(span(seats, 0)[1]).toBeGreaterThan(0.2);
    // the grip still runs along the rope (x)
    const jaws = ts.filter((t) => t.material === "steel" && t.p.every((p) => Math.hypot(p[1] - CHAIR.rope, p[2]) < 0.07 && Math.abs(p[0]) < 0.31));
    expect(span(jaws, 0)[1] - span(jaws, 0)[0]).toBeGreaterThan(0.4);
  });

  it("grows across the rope with its seats; the bubble only adds the cover, its rim and its ribs", () => {
    const width = (combo: ParamValues): number => {
      const s = glbStats(glb(combo));
      return s.max[2] - s.min[2];
    };
    expect(width({ seats: "4" })).toBeLessThan(width({ seats: "6" }));
    expect(width({ seats: "6" })).toBeLessThan(width({ seats: "8" }));
    expect(width({ seats: "6" }) - width({ seats: "4" })).toBeCloseTo(2 * CHAIR.pitch, 1);
    expect(tris({ cover: "none" }).some((t) => t.material === "cover")).toBe(false);
    const withCover = tris({ cover: "bubble" });
    expect(withCover.some((t) => t.material === "cover")).toBe(true);
    const rest = (ts: Tri[]): number => ts.filter((t) => t.material !== "cover" && t.material !== "trim").length;
    expect(rest(withCover)).toBe(rest(tris({ cover: "none" })));
  });

  it("recolours with `color` without moving a vertex", () => {
    const shape = (combo: ParamValues): number[] => tris(combo).flatMap((t) => t.p.flat());
    const base = shape({});
    for (const v of CHAIRLIFT_PARAMS.find((p) => p.name === "color")!.values) expect(shape({ color: v.value })).toEqual(base);
    const colourOf = (combo: ParamValues): string =>
      JSON.stringify(parseGlb(glb(combo)).json.materials!.find((m) => m.name === "cover")!.pbrMetallicRoughness!.baseColorFactor);
    expect(colourOf({ cover: "bubble", color: "blue" })).not.toEqual(colourOf({ cover: "bubble" }));
  });

  // what the photographs in assets/chairlift show and the first drawing had wrong
  it("closes the bubble down to the seat's front edge, over the whole width of the seats", () => {
    for (const seats of ["6", "4", "8"]) {
      const ts = tris({ seats, cover: "bubble" });
      const cover = ts.filter((t) => t.material === "cover");
      const [y0, y1] = span(cover, 1);
      expect(y0).toBeLessThan(CHAIR.seat);
      expect(y1).toBeGreaterThan(CHAIR.seat + 0.9);
      const cushions = ts.filter((t) => t.material === "seat");
      expect(span(cover, 0)[0]).toBeLessThan(span(cushions, 0)[0] - 0.15); // ahead of the knees
      expect(span(cover, 2)[1]).toBeGreaterThan(span(cushions, 2)[1]);
      // see-through, and marked as glass for the game
      const spec = chairliftChair({ seats, cover: "bubble" }).materials().cover!;
      expect(spec.glass).toBe(true);
      expect(spec.opacity).toBeLessThan(0.8);
    }
  });

  it("hangs from a deep, tapered carrier with holes through it, on a hanger swept out to the riders' left", () => {
    for (const seats of ["6", "4", "8"]) {
      const ts = tris({ seats });
      const plates = ts.filter((t) => t.material === "steel" && t.p.every((p) => p[1] > 2 && p[1] < 2.5));
      const depthAt = (z: number): number => {
        const near = plates.flatMap((t) => t.p).filter((p) => Math.abs(p[2]! - z) < 0.02).map((p) => p[1]!);
        return Math.max(...near) - Math.min(...near);
      };
      const end = span(plates, 2)[1];
      expect(depthAt(0)).toBeGreaterThan(0.25);
      expect(depthAt(end)).toBeLessThan(0.7 * depthAt(0));
      expect(end).toBeGreaterThan(0.6 * (Number(seats) * CHAIR.pitch) / 2);
      // walls inside the holes look at the hole's own middle: the zinc faces square to the plates
      expect(ts.filter((t) => t.material === "zinc" && t.p.every((p) => p[1] > 2.12 && p[1] < 2.36 && Math.abs(Math.abs(p[0]) - 0.064) < 0.0115)).length).toBeGreaterThan(100);
      const arm = ts.filter((t) => t.material === "zinc" && t.p.every((p) => p[1] > 2.5 && p[1] < 3.4 && Math.abs(p[0]) < 0.05));
      const [z0, z1] = span(arm, 2);
      expect(z1).toBeGreaterThan(0.55);
      expect(z0).toBeGreaterThan(0.3); // all of it on +z, the side away from the towers
    }
  });

  it("bends the bail's corners in a large radius, and stays symmetric across the rope", () => {
    const ts = tris({});
    const hw = (6 * CHAIR.pitch) / 2;
    const bail = ts.filter((t) => t.material === "frame" && t.p.every((p) => p[1] > 1.4));
    // no tube near the square corner; the run is reached well inboard
    expect(bail.flatMap((t) => t.p).some((p) => p[1]! > CHAIR.bailY - 0.05 && Math.abs(p[2]!) > hw - 0.05)).toBe(false);
    const all = span(ts, 2);
    expect(all[0]).toBeCloseTo(-all[1], 5);
  });

  it("keeps the distant chair to 100 triangles, the hanger on its side and the full height", () => {
    for (const combo of coverageCombinations(CHAIRLIFT_PARAMS, ["color"])) {
      const lod = chairliftChairLod(combo);
      expect(lod.triangleCount()).toBeLessThanOrEqual(100);
      const s = glbStats(lod.toGlb(ID));
      expect(s.min[1]).toBeCloseTo(0, 5);
      expect(s.max[1]).toBeCloseTo(3.8, 5);
    }
  });
});
