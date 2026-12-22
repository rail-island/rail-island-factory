// What makes the TGV recognisable (docs/models/recognisable-trains.md, "tgv"): the wedge nose with its wrapped
// lamp panels and coupler cover, the two-pane windscreen, the hood behind the cab, the livery's band and the
// trailers' window rhythm, each held where the photographs in assets/tgv show it.
import { describe, expect, it } from "vitest";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { NOSE, NOSE_LIP, noseDepth, shellHalf } from "../generator/tgvFace";
import { tgv, tgvLod, TGV_END_LENGTH, TGV_POWER_LENGTH } from "../generator/tgv";

/** The drawn parts of a build, by scope and material. */
function parts(m: ReturnType<typeof tgv>): LeafNode[] {
  const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
  return leaves(m.sourceTree("x", "x").root).filter((n) => n.tri[1] > 0);
}
const box = (ps: LeafNode[]) => ({
  min: [0, 1, 2].map((i) => Math.min(...ps.map((p) => p.min![i]!))),
  max: [0, 1, 2].map((i) => Math.max(...ps.map((p) => p.max![i]!))),
});
const LIVERIES = ["pse", "atlantique"] as const;
const TIP = TGV_POWER_LENGTH / 2;

describe("the TGV's face", () => {
  it("is a low wedge: the tip at the coupler cover, the bonnet rising to the cowl, flanks easing out to the body", () => {
    expect(noseDepth(0, 1.36)).toBeCloseTo(0, 6);
    // the bonnet's slope, 25 to 35 degrees
    const slope = (Math.atan2(2.656 - 1.72, noseDepth(0, 2.656) - noseDepth(0, 1.72)) * 180) / Math.PI;
    expect(slope).toBeGreaterThan(25);
    expect(slope).toBeLessThan(35);
    for (const y of [0.6, 1.36, 1.93, 2.6, 3.2]) {
      let last = -1;
      for (let i = 0; i <= 20; i++) {
        const d = noseDepth((shellHalf(y) * i) / 20, y);
        expect(d).toBeGreaterThanOrEqual(last);
        last = d;
      }
      expect(last).toBeLessThanOrEqual(NOSE.join + 1e-6);
    }
  });

  it.each(LIVERIES)("%s: the lamps lie in panels on the bonnet, red inside, white outside", (livery) => {
    const ps = parts(tgv({ livery }));
    for (const [role, lat] of [["lampWhite", 0.86], ["lampRed", 0.57]] as const) {
      const lens = ps.filter((p) => p.material === role);
      expect(lens.length, role).toBeGreaterThan(0);
      const b = box(lens);
      expect(b.min[1]).toBeGreaterThan(NOSE.lamp.y[0] - 0.05);
      expect(b.max[1]).toBeLessThan(NOSE.lamp.y[1] + 0.05);
      expect(b.max[2]).toBeCloseTo(-b.min[2]!, 2);
      expect(Math.abs(b.max[2]! - lat)).toBeLessThan(0.12);
      expect(b.max[0]).toBeLessThan(TIP - 0.4);
    }
    for (const seam of ["coupler-cover", "nose-seam", "lamp-grille", "plough"]) expect(ps.some((p) => p.id.includes(`/${seam}/`)), seam).toBe(true);
  });

  it("carries the dark SNCF grille on the PSE's cover only", () => {
    const grille = (livery: string) => parts(tgv({ livery })).filter((p) => p.id.includes("/nose-grille/"));
    const pse = box(grille("pse"));
    expect(pse.max[0]).toBeGreaterThan(TIP - 0.1);
    expect(pse.max[0]).toBeLessThanOrEqual(TIP + 1e-6);
    expect(pse.max[2]! - pse.min[2]!).toBeGreaterThan(1.7);
    expect(grille("pse").some((p) => p.material === "white")).toBe(true);
    expect(grille("atlantique")).toHaveLength(0);
  });

  it.each(LIVERIES)("%s: the raked windscreen stands between the cowl's lip and the brow", (livery) => {
    const front = parts(tgv({ livery })).filter((p) => p.id.startsWith("cab") && p.material === "cabGlass");
    const b = box(front);
    expect(b.min[1]).toBeGreaterThan(NOSE.sill);
    expect(b.max[1]).toBeLessThan(3.3);
    expect(b.max[0]).toBeGreaterThan(TIP - NOSE_LIP - 2.7);
    expect(b.max[0]! - b.min[0]!).toBeGreaterThan(0.9);
  });

  it.each(LIVERIES)("%s: the hood's grilles stand over the machine room and the band's panel under them", (livery) => {
    const ps = parts(tgv({ livery }));
    const grille = box(ps.filter((p) => p.id.includes("/roof-grille/")));
    expect(grille.max[0]! - grille.min[0]!).toBeCloseTo(6.6, 1);
    expect(grille.min[1]).toBeGreaterThan(3.4);
    const panel = box(ps.filter((p) => p.id.includes("/machine-room-panel/") && p.material === "panel"));
    expect(panel.max[0]! - panel.min[0]!).toBeGreaterThan(8.5);
    expect(panel.min[1]).toBeGreaterThan(NOSE.white1);
    expect(panel.max[1]).toBeLessThan(NOSE.band1);
  });

  it("the end coach carries the roof fairing by the power car and six windows a side", () => {
    const ps = parts(tgv({ unit: "set", cars: "2" }));
    const fairing = ps.filter((p) => p.id.includes("/roof-fairing/"));
    const b = box(fairing);
    expect(b.max[1]).toBeCloseTo(3.89, 2);
    expect(b.max[0]).toBeCloseTo(TGV_END_LENGTH - 0.12, 1);
    // five wide windows and a narrow one on the leading coach's side, between its doors and the joint
    const glass = ps.filter((p) => p.material === "glass" && /window/.test(p.id) && p.min![0]! > 0 && p.min![2]! > 0);
    const wide = new Set(glass.filter((p) => p.max![0]! - p.min![0]! > 1.3).map((p) => p.min![0]!.toFixed(1)));
    expect(wide.size).toBe(5);
  });

  it.each(LIVERIES)("%s: the distant model keeps the wedge and the hood", (livery) => {
    const b = box(parts(tgvLod({ livery })));
    expect(Math.abs(b.max[0]! - TIP)).toBeLessThan(0.35);
    expect(b.max[1]).toBeCloseTo(NOSE.hood, 1);
    expect(tgvLod({ livery }).triangleCount()).toBeLessThanOrEqual(100);
  });
});
