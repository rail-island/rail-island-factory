// What tells the OBB 5047 railcar from other railcars: the faults an earlier drawing had
// (docs/models/austria-units.md, "OBB 5047").

import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { obb5047 } from "../generator/atObb5047";
import { CAB_WINDOW, DOOR, WINDOW_9_LEFT, WINDOW_9_RIGHT, WINDOW_Y, WINDOWS } from "../generator/atObb5047Body";
import { faceD, LAMPS, PANE } from "../generator/atObb5047Nose";

const tris = (m: { toGlb(n: string): Uint8Array }): Tri[] => { const { json, bin } = parseGlb(m.toGlb("t") as never); return collectTriangles(json, bin); };
const points = (ts: Tri[], mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);

describe("the OBB 5047", () => {
  const m = obb5047(), ts = tris(m);
  it("has one door on each side at each end, straight behind the cab's only side window", () => {
    expect(DOOR.d[0] - CAB_WINDOW[1]).toBeGreaterThan(0);
    expect(DOOR.d[0] - CAB_WINDOW[1]).toBeLessThan(0.2);
    // the leaves are the white paint's only large panels
    const leaves = ts.filter((t) => t.material === "white" && Math.max(...t.p.map((p) => p[1]!)) - Math.min(...t.p.map((p) => p[1]!)) > 2);
    const at = new Set(leaves.map((t) => `${Math.sign(t.p[0]![0]!)},${Math.sign(t.p[0]![2]!)}`));
    expect(at.size).toBe(4);
  });
  it("rakes the face back over a sharp knee to the roof's edge", () => {
    expect(faceD(0.6, 3.54) - faceD(0.6, 1.82)).toBeGreaterThan(0.35);
    expect(faceD(0.6, 0.84)).toBeGreaterThan(faceD(0.6, 1.82) + 0.2);
  });
  it("carries a big headlight in the brow between two smaller red lamps", () => {
    expect(LAMPS.top.r).toBeGreaterThan(0.12);
    expect(LAMPS.brow.r).toBeGreaterThan(0.07);
    expect(LAMPS.brow.r).toBeLessThan(LAMPS.top.r);
    const top = points(ts, "lampHead").filter((p) => p[1]! > 3.3);
    expect(Math.max(...top.map((p) => Math.abs(p[2]!)))).toBeLessThan(0.2);
    const brow = points(ts, "browLens");
    expect(new Set(brow.map((p) => Math.sign(p[2]!))).size).toBe(2);
    expect(Math.min(...brow.map((p) => p[1]!))).toBeGreaterThan(PANE.y[1] + 0.3);
  });
  it("keeps bodywork between the panes and the roof colour", () => {
    const brow = points(ts, "red").filter((p) => p[1]! > 2.2 && Math.abs(p[2]!) < 1).map((p) => p[1]!);
    expect(Math.min(...brow) - PANE.y[1]).toBeGreaterThan(0.08);
  });
  it("has tall windows close together, the narrow frosted one on the right side only", () => {
    expect(WINDOW_Y[1] - WINDOW_Y[0]).toBeGreaterThan(1);
    const row = WINDOWS.slice(1, 8);
    for (let i = 0; i + 1 < row.length; i++) expect(row[i + 1]![0] - row[i]![1]).toBeLessThan(0.75);
    expect(WINDOW_9_RIGHT[1] - WINDOW_9_RIGHT[0]).toBeLessThan(WINDOW_9_LEFT[1] - WINDOW_9_LEFT[0]);
    expect(Math.min(...points(ts, "frosted").map((p) => p[2]!))).toBeGreaterThan(1.3);
  });
  it("changes no shape with the livery", () => {
    const size = (q: Tri[]) => [0, 1, 2].flatMap((k) => { const v = q.flatMap((t) => t.p.map((p) => p[k]!)); return [Math.min(...v), Math.max(...v)].map((x) => Math.round(x * 100)); });
    const v = size(tris(obb5047({ livery: "valousek" }))), r = size(ts);
    expect(v).toEqual(r);
    expect(r[1]! - r[0]!).toBe(2542);
  });
});
