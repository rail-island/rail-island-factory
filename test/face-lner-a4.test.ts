// What makes the LNER A4 recognisable (docs/models/recognisable-trains.md, "lner-a4"): the wedge front with the
// cod's-mouth joint, the flat flanks over the footplate's curve, the valance whole or cut as each livery carried it,
// the wedge-fronted cab and the two tenders, each held where the photographs in assets/lner-a4 show it.
import { describe, expect, it } from "vitest";
import { A4_CREASE, A4_TOP, a4Ring } from "../generator/lnerA4";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen } from "./collision";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { lnerA4, lnerA4Lod } from "../generator/worldSteamLocos";

type Model = ReturnType<typeof lnerA4>;
const parts = (m: Model): LeafNode[] => {
  const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
  return leaves(m.sourceTree("x", "x").root).filter((n) => n.tri[1] > 0);
};
const tris = (m: Model) => { const { json, bin } = parseGlb(m.toGlb("a4") as never); return collectTriangles(json, bin); };
const LIVERIES = ["garterBlue", "brGreen"] as const;
/** The locomotive's X of a distance from its front buffer heads. */
const X = (x: number) => 7 - x;
const crest = (x: number) => a4Ring(x)[0]![1];

describe("the LNER A4's casing", () => {
  it("rises from the buffers to the crest in one convex wedge, then runs level to the cab", () => {
    let slope = Infinity;
    for (let i = 1; i < A4_TOP.length; i++) {
      const [a, b] = [A4_TOP[i - 1]!, A4_TOP[i]!];
      const s = (b[1] - a[1]) / (b[0] - a[0]);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(slope + 0.02);
      slope = s;
    }
    expect(crest(0.6)).toBeLessThan(1.35);
    expect(crest(2.25)).toBeLessThan(3.25);
    expect(crest(10)).toBeCloseTo(crest(6), 2);
  });
  it("has a flat front panel, flat upright flanks and a flare out to the footplate, whose edge arches over the drivers", () => {
    for (const x of [1.24, 1.68, 2.25]) expect(a4Ring(x)[1]![0]).toBeGreaterThan(0.6);
    const r = a4Ring(6), flank = r.filter(([, y]) => y > 2.2 && y < 2.8);
    expect(Math.max(...flank.map((p) => p[0])) - Math.min(...flank.map((p) => p[0]))).toBeLessThan(0.03);
    expect(r[r.length - 1]![0] - flank[0]![0]).toBeGreaterThan(0.25);
    const top = A4_CREASE.reduce((a, b) => (b[1] > a[1] ? b : a));
    expect(top[0]).toBeGreaterThan(4.5);
    expect(top[0]).toBeLessThan(6);
    expect(A4_CREASE[A4_CREASE.length - 1]![1]).toBeLessThan(top[1] - 0.6);
  });
  it.each(LIVERIES)("%s: a black front, the body's colour behind it, a line between; the joints cross the front", (livery) => {
    const ps = parts(lnerA4({ livery })).filter((p) => p.id.includes("streamlined-casing"));
    const front = (mat: string) => Math.max(...ps.filter((p) => p.material === mat).map((p) => p.max![0]!));
    expect(front("casing")).toBeCloseTo(X(0.6), 2);
    expect(front("paint")).toBeLessThan(X(1.35));
    expect(front("line")).toBeGreaterThan(front("paint"));
    const joints = tris(lnerA4({ livery })).filter((t) => t.material === "joint").flatMap((t) => t.p);
    expect(Math.max(...joints.map((p) => p[2]!))).toBeGreaterThan(0.6);
  });
});

describe("the LNER A4's valance", () => {
  /** Whether the outer side at a distance from the buffers and a height is covered by the casing or its valance. */
  const covered = (livery: string, x: number, y: number) => tris(lnerA4({ livery })).some((t) => {
    if (t.p.some((p) => p[2]! < 1.25)) return false;
    const s = t.p.map((p, i) => { const q = t.p[(i + 1) % 3]!; return (q[0]! - p[0]!) * (y - p[1]!) - (q[1]! - p[1]!) * (X(x) - p[0]!); });
    return s.every((d) => d >= 0) || s.every((d) => d <= 0);
  });
  it("hides cylinders and wheel tops in garter blue, and is cut away in green", () => {
    for (const [x, y] of [[1.6, 1.2], [2.7, 1.0], [4.0, 1.3], [6.3, 1.4], [8.5, 1.4]] as const) expect(covered("garterBlue", x, y), `${x}`).toBe(true);
    expect(covered("garterBlue", 6.3, 0.9)).toBe(false);
    for (const [x, y] of [[1.6, 1.2], [4.0, 1.3], [6.3, 1.4], [8.5, 1.4]] as const) expect(covered("brGreen", x, y), `${x}`).toBe(false);
    expect(covered("brGreen", 2.7, 1.0)).toBe(true);
  });
});

describe("the LNER A4's tender and the whole engine", () => {
  it("has the corridor in green only", () => {
    const has = (livery: string) => parts(lnerA4({ unit: "tender", livery })).some((p) => p.material === "faceplate");
    expect(has("brGreen")).toBe(true);
    expect(has("garterBlue")).toBe(false);
  });
  it.each(LIVERIES.flatMap((l) => ["locomotive", "tender"].map((u) => [l, u] as const)))("%s %s: within the budgets, no way through the body", (livery, unit) => {
    const m = lnerA4({ livery, unit });
    expect(m.triangleCount()).toBeLessThanOrEqual(16_000);
    expect(lnerA4Lod({ livery, unit }).triangleCount()).toBeLessThanOrEqual(100);
    // single rays may graze a sheet's edge; a hole lets a bundle of them in
    const seen = insideSeen(tris(m).map((t) => t.p) as never, [0.6, 0.4, 1], 0.05).filter((p) => p[1]! > 1.1);
    expect(seen.length).toBeLessThan(12);
  });
});
