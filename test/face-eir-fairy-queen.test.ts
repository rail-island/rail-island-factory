// What makes the Fairy Queen recognisable (docs/models/india-trains.md): the sheet that sweeps down in an S from the
// round smokebox over the two cylinder drums, their bolted covers standing proud beside the door, the slim chimney with
// its flared top and two ornaments, the starred door, and the arched outside frames, each held where the photographs in
// assets/eir-fairy-queen show it.
import { describe, expect, it } from "vitest";
import { FQ, FQ_TENDER, fqSheet } from "../generator/inFairyQueen";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { eirFairyQueen, eirFairyQueenLod } from "../generator/worldSteamLocos";

type Model = ReturnType<typeof eirFairyQueen>;
const parts = (m: Model): LeafNode[] => {
  const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
  return leaves(m.sourceTree("x", "x").root).filter((n) => n.tri[1] > 0);
};
const box = (ps: LeafNode[]) => ({
  min: [0, 1, 2].map((k) => Math.min(...ps.map((p) => p.min![k]!))),
  max: [0, 1, 2].map((k) => Math.max(...ps.map((p) => p.max![k]!))),
});
const engine = parts(eirFairyQueen());
const of = (scope: string, mat?: string) => engine.filter((p) => p.id.includes(scope) && (!mat || p.material === mat));
const X = (x: number) => FQ.length / 2 - x;

describe("the Fairy Queen's front", () => {
  it("wraps smokebox and drums in one S: round, hollow, then round again over the drum", () => {
    const line = fqSheet(FQ.smokebox.x0).slice(0, -1); // without the foot turned onto the frame
    expect(line[0]![1]).toBeCloseTo(FQ.boilerY + FQ.smokebox.r, 3);
    const turn = line.slice(1, -1).map((p, i) => {
      const [a, b] = [line[i]!, line[i + 2]!];
      return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]);
    });
    const signs = turn.filter((v) => Math.abs(v) > 1e-6).map(Math.sign);
    const changes = signs.filter((v, i) => i > 0 && v !== signs[i - 1]).length;
    expect(signs[0]).toBe(-1); // convex over the smokebox
    expect(changes).toBe(2); // hollow at its foot, convex over the drum
    expect(Math.max(...line.map((p) => p[0]))).toBeGreaterThan(1.24);
  });
  it("has round bolted covers, nearly half a metre across and proud of the smokebox, over the beam's ends", () => {
    for (const s of [1, -1]) {
      const c = box(of("cylinder-drums/cover", "brass").filter((p) => p.min![2]! * s > 0));
      expect(c.max[2]! - c.min[2]!).toBeGreaterThan(0.48);
      expect(c.max[1]! - c.min[1]!).toBeGreaterThan(0.48);
      expect((c.max[2]! + c.min[2]!) / 2).toBeCloseTo(s * 1.02, 2);
      expect(c.max[0]!).toBeGreaterThan(X(FQ.smokebox.x0) + 0.02);
      expect(c.min[1]!).toBeLessThan(FQ.beam.y1 + 0.02);
    }
    expect(of("cylinder-drums/cover", "bolt").length).toBeGreaterThanOrEqual(28);
  });
  it("carries a slim chimney with a small blue foot, a flared copper top and two ornaments, the rear one higher", () => {
    const stack = box(of("chimney/", "smokebox")), foot = box(of("chimney/", "blue")), lip = box(of("chimney/", "black"));
    expect(stack.max[2]! - stack.min[2]!).toBeCloseTo(0.36, 2);
    expect(foot.max[1]!).toBeLessThan(2.65);
    expect(lip.max[2]!).toBeGreaterThan(stack.max[2]! * 1.5);
    // the lip about one smokebox diameter above the smokebox
    const above = (lip.max[1]! - (FQ.boilerY + FQ.smokebox.r)) / (2 * FQ.smokebox.r);
    expect(above).toBeGreaterThan(0.95);
    expect(above).toBeLessThan(1.1);
    const crown = of("chimney-ornaments");
    const front = box(crown.filter((p) => p.min![0]! > X(FQ.chimney.x) + 0.1)), rear = box(crown.filter((p) => p.max![0]! < X(FQ.chimney.x) - 0.1));
    expect(front.max[1]!).toBeGreaterThan(FQ.chimney.lip + 0.2);
    expect(rear.max[1]!).toBeGreaterThan(front.max[1]! + 0.1);
  });
});

describe("the Fairy Queen's sides", () => {
  it("shows the driver through a long arch of outside plates that stand clear of the rods", () => {
    const plates = box(of("frames/plates", "frame"));
    expect(plates.max[2]!).toBeCloseTo(FQ.frameZ[1], 3);
    expect(FQ.frameZ[0]).toBeGreaterThan(1.05);
    expect(FQ.lead.x).toBeLessThan(FQ.driver.x - (FQ.lead.d + FQ.driver.d) / 2);
    expect(FQ.trail.x).toBeGreaterThan(FQ.driver.x + (FQ.trail.d + FQ.driver.d) / 2);
  });
  it("keeps the canopy above the chimney's blue foot and the engine within its budget", () => {
    expect(FQ.canopy.crown).toBeGreaterThan(FQ.chimney.lip);
    expect(eirFairyQueen().exteriorTriangleCount()).toBeLessThan(16_000);
    expect(eirFairyQueenLod().triangleCount()).toBeLessThanOrEqual(100);
  });
  it("draws the tender on the same footplate, frames and buffers", () => {
    const t = box(parts(eirFairyQueen({ unit: "tender" })));
    expect(t.max[0]! - t.min[0]!).toBeCloseTo(FQ_TENDER.length, 3);
    expect(FQ_TENDER.tank.y0).toBeCloseTo(FQ.deck + 0.04, 3);
  });
});
