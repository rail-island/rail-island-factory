// What makes DB's Intercity coaches (generator/deIcCoachBody.ts) recognisable, as measured on the
// photographs in assets/db-ic-coach: the dark grey end between white corners, the shallow gangway, the
// white down to the solebar's foot, each coach's own windows and doors.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { DESIGNS } from "../generator/generate";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const ID = "proc-vehicle-db-ic-coach";
const UNITS = ["avmz", "bpmz"] as const;
const LIVERIES = ["tee", "oceanBlue", "intercity"] as const;
const walk = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(walk));
const build = (unit: string, livery: string) => {
  const mesh = DESIGNS.get(ID)!.build({ unit, livery });
  const leaves = walk(mesh.sourceTree(ID, "DB Intercity coach").root).filter((n) => n.min && n.max);
  const bounds = (re: RegExp, material?: string) => {
    const own = leaves.filter((l) => re.test(l.id) && (!material || l.material === material));
    expect(own.length, `${re} ${material ?? ""}`).toBeGreaterThan(0);
    const min = [0, 1, 2].map((k) => Math.min(...own.map((l) => l.min![k]!)));
    const max = [0, 1, 2].map((k) => Math.max(...own.map((l) => l.max![k]!)));
    return { min, max, size: max.map((v, k) => v - min[k]!) };
  };
  return { mesh, leaves, bounds };
};
const COACH = { avmz: build("avmz", "intercity"), bpmz: build("bpmz", "intercity") };

describe("DB Intercity coaches", () => {
  it.each(UNITS)("%s: a dark grey end wall between white corners, a shallow gangway, wide buffer plates", (unit) => {
    const { bounds } = COACH[unit];
    for (const end of ["rear-end", "front-end"]) {
      const wall = bounds(new RegExp(`^${end}/shell/`), "endGrey");
      // the flat wall, 0.15 m behind the buffers, to 1.16 m off the centre
      expect(wall.size[0]).toBeLessThan(0.01);
      expect(wall.size[2]).toBeCloseTo(2.32, 1);
      expect(bounds(new RegExp(`^${end}/shell/`), "icRed").size[0]).toBeGreaterThan(0.1);
      for (const k of [1, 2]) {
        const tube = bounds(new RegExp(`^${end}/gangway/tube-${k}/`), "bellows");
        const out = Math.max(Math.abs(tube.min[0]!), Math.abs(tube.max[0]!));
        expect(out - 13.05).toBeLessThan(0.13);
        expect(bounds(new RegExp(`^${end}/buffers/buffer-${k}/`), "bufferPlate").size[2]).toBeCloseTo(0.61, 2);
      }
    }
  });

  it.each(UNITS)("%s: white down to 1.0 m, no deeper grey than the skirt's 0.42 m", (unit) => {
    const { bounds } = COACH[unit];
    expect(bounds(/^body\/white-band/).min[1]).toBeCloseTo(1.0, 2);
    const skirt = bounds(/^right-fittings\/skirt\//, "skirt");
    expect(skirt.max[1]).toBeLessThan(1.02);
    expect(skirt.min[1]).toBeGreaterThan(0.57);
    // open round the bogies: it starts past their end posts
    expect(skirt.min[0]).toBeGreaterThan(-13.2 + 4.9);
  });

  it("gives each coach its own windows: eleven on the Avmz's sides, thirteen on the Bpmz's", () => {
    for (const side of ["right", "left"]) {
      const count = (unit: "avmz" | "bpmz") => new Set(COACH[unit].leaves.flatMap((l) => new RegExp(`^body/${side}-side/(window-\\d+)/`).exec(l.id)?.[1] ?? [])).size;
      expect(count("avmz")).toBe(11);
      expect(count("bpmz")).toBe(13);
    }
  });

  it("slides the Bpmz's doors toward the middle and swings the Avmz's", () => {
    const moves = (unit: "avmz" | "bpmz", path: string) => COACH[unit].mesh.animations().filter((c) => c.drive.drive === "door").flatMap((c) => c.tracks.filter((t) => t.path === path));
    const tracks = moves("bpmz", "translation");
    expect(tracks.length).toBe(4);
    for (const t of tracks) expect(Math.sign(t.values[t.values.length - 3]! - t.values[0]!), t.node).toBe(t.values[0]! < 0 ? 1 : -1);
    expect(moves("avmz", "rotation").length).toBe(4);
  });

  it.each(UNITS.flatMap((u) => LIVERIES.map((l) => [u, l] as const)))("%s in %s: 16,000 triangles at most, centred, tail lamps, no face on another", (unit, livery) => {
    const { mesh, leaves } = build(unit, livery);
    expect(mesh.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    const body = leaves.filter((l) => /^body\/[a-zA-Z]+-band/.test(l.id));
    // (the tree gives its boxes to the millimetre)
    expect(Math.abs(Math.min(...body.map((l) => l.min![2]!)) + Math.max(...body.map((l) => l.max![2]!)))).toBeLessThan(0.0015);
    expect(leaves.filter((l) => /\/tail-lamps\/lamp-\d+\//.test(l.id) && l.material === "tailLens").length).toBeGreaterThanOrEqual(4);
    expect(findCoplanarOverlaps(mesh.toGlb(ID))).toEqual([]);
  });
});
