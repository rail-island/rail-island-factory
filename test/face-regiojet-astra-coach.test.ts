// What makes RegioJet's Astra coach (generator/regiojetAstraCoach.ts) recognisable, as measured on
// the photographs in assets/regiojet-astra-coach: the high round roof end, the end door's tall
// rounded panes between thick rubber tubes, the wide buffer plates, the blank wall by every door.

import { describe, expect, it } from "vitest";
import { DESIGNS } from "../generator/generate";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const ID = "proc-vehicle-regiojet-astra-coach";
const mesh = DESIGNS.get(ID)!.build();
const walk = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(walk));
const LEAVES = walk(mesh.sourceTree(ID, "RegioJet Astra coach").root).filter((n) => n.min && n.max);

/** The box over every leaf whose id matches, of one material when named. */
function bounds(re: RegExp, material?: string): { min: number[]; max: number[]; size: number[] } {
  const own = LEAVES.filter((l) => re.test(l.id) && (!material || l.material === material));
  expect(own.length, String(re)).toBeGreaterThan(0);
  const min = [0, 1, 2].map((k) => Math.min(...own.map((l) => l.min![k]!)));
  const max = [0, 1, 2].map((k) => Math.max(...own.map((l) => l.max![k]!)));
  return { min, max, size: max.map((v, k) => v - min[k]!) };
}

describe("RegioJet Astra coach's face", () => {
  it.each(["rear-end", "front-end"])("%s: a high roof end, round-ended panes, tubes, buffer plates", (end) => {
    // the end wall reaches nearly to the crown (4.15 m): no hipped roof
    const wall = bounds(new RegExp(`^${end}/end-wall/`));
    expect(wall.max[1]).toBeGreaterThan(3.87);
    for (const k of [1, 2]) {
      // the end door's panes: over three times as tall as wide
      const pane = bounds(new RegExp(`^${end}/gangway/end-door/window-${k}/glass`));
      expect(pane.size[1]! / pane.size[2]!).toBeGreaterThan(3);
      // the upright tubes stand proud of the wall, round (as deep as wide)
      const tube = bounds(new RegExp(`^${end}/gangway/tube-${k}/`), "bellows");
      expect(tube.size[1]).toBeGreaterThan(1.95);
      expect(Math.abs(tube.size[0]! - tube.size[2]!)).toBeLessThan(0.02);
      expect(tube.size[2]).toBeCloseTo(0.24, 2);
      // the buffers: plates far wider than high, reaching the coupling plane
      const plate = bounds(new RegExp(`^${end}/buffers/buffer-${k}/`), "bufferPlate");
      expect(plate.size[2]! / plate.size[1]!).toBeGreaterThan(1.7);
      expect(Math.max(Math.abs(plate.min[0]!), Math.abs(plate.max[0]!))).toBeGreaterThan(13.19);
    }
    expect(bounds(new RegExp(`^${end}/gangway/bridge-plate/`)).max[1]).toBeCloseTo(1.73, 1);
  });

  it("leaves the wall between each door and the first window blank, on both sides at both ends", () => {
    for (const side of ["right", "left"]) {
      const windows = LEAVES.filter((l) => new RegExp(`^body/${side}-side/window-\\d+/`).test(l.id));
      expect(Math.min(...windows.map((l) => l.min![0]!))).toBeCloseTo(-9.67, 2);
      expect(Math.max(...windows.map((l) => l.max![0]!))).toBeCloseTo(9.67, 2);
    }
  });

  it("is the same coach turned round: the wordmark right of the grille for the reader of either side", () => {
    const at = (re: RegExp) => { const b = bounds(re); return (b.min[0]! + b.max[0]!) / 2; };
    expect(at(/^right-fittings\/wordmark\//)).toBeGreaterThan(at(/^right-fittings\/grille\//));
    expect(at(/^left-fittings\/wordmark\//)).toBeLessThan(at(/^left-fittings\/grille\//));
    expect(at(/^left-fittings\/display\//)).toBeCloseTo(-at(/^right-fittings\/display\//), 4);
  });

  it("shows clear lenses that shine red", () => {
    const lens = LEAVES.filter((l) => /\/tail-lamps\/lamp-\d+\//.test(l.id) && l.material === "tailLens");
    expect(lens.length).toBeGreaterThanOrEqual(4);
  });

  it("slides each door toward the middle of the coach", () => {
    const tracks = mesh.animations().filter((c) => c.drive.drive === "door").flatMap((c) => c.tracks.filter((t) => t.path === "translation"));
    expect(tracks.length).toBe(4);
    // the last sample's x against the first one's: two leaves run forward, two back
    const runs = tracks.map((t) => t.values[t.values.length - 3]! - t.values[0]!);
    expect(runs.filter((x) => x > 0.8).length).toBe(2);
    expect(runs.filter((x) => x < -0.8).length).toBe(2);
    for (const [k, t] of tracks.entries()) expect(Math.sign(runs[k]!), t.node).toBe(t.values[0]! < 0 ? 1 : -1);
  });
});
