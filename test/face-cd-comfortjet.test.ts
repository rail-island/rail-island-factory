// What tells the CD ComfortJet's driving trailer from the OBB Nightjet's control car and a Vectron
// (docs/models/cd-comfortjet.md): its own face, measured on 80-90 009-2 and 80-90 019-1.

import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { cdComfortJet, cdComfortJetLod } from "../generator/cdComfortJet";

const tris = (m: { toGlb(n: string): Uint8Array }): Tri[] => { const { json, bin } = parseGlb(m.toGlb("t") as never); return collectTriangles(json, bin); };
const car = cdComfortJet();
const ts = tris(car);
/** The points of one material ahead of the cab's join. */
const front = (mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p).filter((p) => p[0]! > 9.8);
const span = (ps: ReadonlyArray<readonly number[]>, k: number): [number, number] => [Math.min(...ps.map((p) => p[k]!)), Math.max(...ps.map((p) => p[k]!))];

describe("the ComfortJet's driving trailer", () => {
  it("has a tall, nearly rectangular windscreen in two panes, a little raked", () => {
    const g = front("screen"), y = span(g, 1), at = (h: number) => g.filter((p) => Math.abs(p[1]! - h) < 0.03);
    expect(y[1] - y[0]).toBeGreaterThan(0.85);
    const top = span(at(y[1]), 2)[1], foot = span(at(y[0]), 2)[1];
    expect(Math.abs(top - foot)).toBeLessThan(0.08);
    // the pillar between the panes, and under 0.55 m of rake over the screen's height
    expect(Math.min(...g.map((p) => Math.abs(p[2]!)))).toBeGreaterThan(0.03);
    expect(span(g, 0)[1] - span(g, 0)[0]).toBeLessThan(0.55);
  });
  it("stands its lamps in tall units at the corners, the grille's slots between them", () => {
    const l = front("lampG"), y = span(l, 1);
    expect(y[1] - y[0]).toBeGreaterThan(0.5);
    expect(Math.min(...l.map((p) => Math.abs(p[2]!)))).toBeGreaterThan(1.0);
    expect(front("lampTail").every((p) => Math.abs(p[2]!) > 1.05 && p[1]! < 1.75)).toBe(true);
  });
  it("has a small upright cab side window", () => {
    const w = front("cabGlass").filter((p) => p[2]! > 1.2);
    expect(span(w, 0)[1] - span(w, 0)[0]).toBeLessThan(0.5);
    expect(span(w, 1)[1] - span(w, 1)[0]).toBeGreaterThan(0.5);
  });
  it("carries its buffers at the published length, red hoses and a yellow snowplough under them", () => {
    expect(span(front("bufferWorn"), 0)[1]).toBeCloseTo(26.85 / 2, 2);
    expect(front("hose").length).toBeGreaterThan(0);
    const p = front("ploughYellow").filter((q) => q[1]! < 1);
    expect(span(p, 2)[1] - span(p, 2)[0]).toBeGreaterThan(2);
    expect(span(p, 1)[1]).toBeLessThan(0.55);
  });
  it("keeps every car under 16,000 triangles and its distant model under 100", () => {
    for (const unit of ["endCar", "firstClass", "restaurant", "middleCar", "bikeCar"]) {
      expect(cdComfortJet({ unit }).exteriorTriangleCount()).toBeLessThanOrEqual(16000);
      expect(cdComfortJetLod({ unit }).triangleCount()).toBeLessThanOrEqual(100);
    }
  });
});
