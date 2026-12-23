// What makes the Dreyfuss Hudson recognisable (docs/models/recognisable-trains.md, "nyc-hudson"): the half-ball nose
// under its deep fin with the grille behind it, the round boiler over open running gear, the narrow shroud with its ears
// and the open ladders, the stacked cylinder covers, each held where the photographs in assets/nyc-hudson show it.
import { describe, expect, it } from "vitest";
import { HUDSON_AXIS, HUDSON_BALL, HUDSON_BOARD, HUDSON_CREST, HUDSON_SKIRT, hudsonRing } from "../generator/nycHudson";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { nycHudson, nycHudsonLod } from "../generator/usSteam";
import { insideSeen } from "./collision";

type Model = ReturnType<typeof nycHudson>;
const parts = (m: Model, scope: string): LeafNode[] => {
  const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
  return leaves(m.sourceTree("x", "x").root).filter((n) => n.tri[1] > 0 && n.id.includes(scope));
};
const tris = (m: Model) => { const { json, bin } = parseGlb(m.toGlb("hudson") as never); return collectTriangles(json, bin); };
/** The locomotive's X of a distance from its front. */
const X = (x: number) => 8.15 - x;
const loco = nycHudson({});
const all = tris(loco);

describe("the Dreyfuss Hudson's nose", () => {
  it("is a half ball with a deep fin over it, ending at the casing's top", () => {
    const depth = HUDSON_CREST.map(([x, y]) => Math.hypot(x - HUDSON_BALL.x, y - HUDSON_AXIS) - HUDSON_BALL.r);
    expect(Math.min(...depth)).toBeGreaterThan(0.25);
    expect(Math.max(...depth)).toBeGreaterThan(0.4);
    expect(HUDSON_CREST[HUDSON_CREST.length - 1]![1]).toBeCloseTo(hudsonRing(2.25)[0]![1], 2);
  });
  it("has the dark grille on both sides behind the fin, above the boiler", () => {
    for (const s of [-1, 1]) {
      const g = all.filter((t) => t.material === "dark" && t.p.every((p) => p[1]! > 4 && s * p[2]! > 0.1 && p[0]! < X(2.25) && p[0]! > X(3.05)));
      expect(g.length).toBeGreaterThanOrEqual(4);
    }
  });
});

describe("the Dreyfuss Hudson's sides", () => {
  it("has a round boiler to the running board and a skirt only behind the second driver", () => {
    for (const x of [4, 7, 11]) {
      const r = hudsonRing(x).slice(4).map(([z, y]) => Math.hypot(z, y - HUDSON_AXIS));
      expect(Math.max(...r) - Math.min(...r)).toBeLessThan(0.03);
    }
    expect(HUDSON_SKIRT[0]![0]).toBeGreaterThan(8);
    expect(Math.min(...HUDSON_SKIRT.map((p) => p[1]))).toBeLessThan(1.3);
    const low = all.filter((t) => t.material === "paint" && t.p.every((p) => p[0]! > X(8.5) && p[0]! < X(2.7) && p[1]! < HUDSON_BOARD - 0.08));
    expect(low).toEqual([]);
  });
  it("keeps the shroud narrow over its ears, the ladders open beside it", () => {
    const box = (scope: string) => { const p = parts(loco, scope); return Math.max(...p.map((q) => q.max![2]!)); };
    const over = all.filter((t) => t.material === "shroud" && t.p.every((p) => p[1]! > 1.2)).flatMap((t) => t.p.map((p) => Math.abs(p[2]!)));
    expect(over.length).toBeGreaterThan(100);
    expect(Math.max(...over)).toBeLessThan(1.05);
    expect(box("front-pilot")).toBeGreaterThan(1.45);
    expect(box("ladders")).toBeGreaterThan(1.45);
  });
  it("stacks two polished covers ahead of each cylinder block", () => {
    const covers = all.filter((t) => t.material === "silver" && t.p.every((p) => p[0]! > X(3.35) && p[0]! < X(3.0) && p[2]! > 0.8 && p[1]! < 2));
    expect(Math.min(...covers.flatMap((t) => t.p.map((p) => p[1]!)))).toBeLessThan(0.75);
    expect(Math.max(...covers.flatMap((t) => t.p.map((p) => p[1]!)))).toBeGreaterThan(1.9);
  });
});

describe("the Dreyfuss Hudson as a whole", () => {
  it.each(["locomotive", "tender"])("%s: within the budgets, no way through the body", (unit) => {
    const m = nycHudson({ unit });
    expect(m.triangleCount()).toBeLessThanOrEqual(16_000);
    expect(nycHudsonLod({ unit }).triangleCount()).toBeLessThanOrEqual(200);
    // rays under the sheets' free edges graze their backs; nothing opens into the boiler, the cab or the tank
    const seen = insideSeen(tris(m).map((t) => t.p) as never, [0.6, 0.4, 1], 0.05).filter((p) => p[1]! > 2.6);
    expect(seen.length).toBeLessThan(6);
  });
});
