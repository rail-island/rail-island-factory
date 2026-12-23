// What makes the DR double-deck coach and its DBmq driving trailer recognisable
// (docs/models/german-coaches.md, "DR double-deck coach"; measured on assets/dr-sbahn-berlin).

import { describe, expect, it } from "vitest";
import { drDoubleDeck, drDoubleDeckLod } from "../generator/drDoubleDeck";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen } from "./collision";

const ID = "proc-vehicle-dr-sbahn-berlin";
const VARIANTS = ["coach", "drivingTrailer"] as const;
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const built = Object.fromEntries(
  VARIANTS.map((variant) => {
    const m = drDoubleDeck({ variant });
    const glb = toGlb(ID, m);
    return [variant, { m, glb, tris: readTriangles(glb), nodes: leaves(m.sourceTree(ID, "DR").root) }];
  }),
);
const box = (ps: number[][]) => ({ min: [0, 1, 2].map((k) => Math.min(...ps.map((p) => p[k]!))), max: [0, 1, 2].map((k) => Math.max(...ps.map((p) => p[k]!))) });
const bounds = (variant: string, id: string) => {
  const ns = built[variant]!.nodes.filter((n) => n.id === id || n.id.startsWith(`${id}/`));
  expect(ns.length, `${variant} ${id}`).toBeGreaterThan(0);
  return box(ns.flatMap((n) => [n.min!, n.max!]));
};
const count = (variant: string, re: RegExp) => new Set(built[variant]!.nodes.flatMap((n) => re.exec(n.id)?.[0] ?? [])).size;
/** The points of a material on the cab's upright front (the wall stands at Factory x = -13.2). */
const front = (mat: string) => built.drivingTrailer!.tris.filter((t) => t.material === mat && t.p.every((p) => p[0]! < -13.1 && p[0]! > -13.25)).flatMap((t) => t.p as number[][]);

describe("the DBmq driving trailer's cab", () => {
  it("has two separate rounded windscreens with a cream pillar between them", () => {
    const glass = front("cabGlass");
    const left = box(glass.filter((p) => p[2]! < 0)), right = box(glass.filter((p) => p[2]! > 0));
    expect(right.min[2]! - left.max[2]!).toBeGreaterThan(0.2);
    expect(right.max[2]! - right.min[2]!).toBeGreaterThan(0.95);
    expect(right.min[1]!).toBeGreaterThan(2.2);
    expect(right.max[1]!).toBeLessThan(3.1);
    // cream runs up the middle and at both corners
    const pillar = front("cream").filter((p) => p[1]! > 2.05 && p[1]! < 3.15);
    expect(pillar.some((p) => Math.abs(p[2]!) < 0.11)).toBe(true);
    expect(pillar.some((p) => Math.abs(p[2]!) > 1.25)).toBe(true);
  });

  it("carries the dark red gable arched over the screens, a centre lamp in it", () => {
    const red = front("darkRed").filter((p) => p[1]! > 3.2);
    const head = (z0: number, z1: number) => Math.max(...red.filter((p) => Math.abs(p[2]!) >= z0 && Math.abs(p[2]!) <= z1).map((p) => p[1]!));
    expect(head(0, 0.2)).toBeGreaterThan(3.65);
    expect(head(1.2, 1.5)).toBeLessThan(3.45);
    const lamp = bounds("drivingTrailer", "rear-end/cab/fittings/lamps/centre-lamp");
    expect((lamp.min[2]! + lamp.max[2]!) / 2).toBeCloseTo(0, 2);
    expect((lamp.min[1]! + lamp.max[1]!) / 2).toBeCloseTo(3.4, 1);
  });

  it("has large head lamps under small tail lamps, the orange beam between them", () => {
    const orange = box(front("orange"));
    for (const k of [1, 2]) {
      const head = bounds("drivingTrailer", `rear-end/cab/fittings/lamps/lamp-${k}/head`), tail = bounds("drivingTrailer", `rear-end/cab/fittings/lamps/lamp-${k}/tail`);
      const size = (b: ReturnType<typeof box>) => b.max[1]! - b.min[1]!;
      expect(size(head)).toBeGreaterThan(1.4 * size(tail));
      expect(tail.min[1]!).toBeGreaterThan(head.max[1]! - 0.02);
      expect(orange.min[1]!).toBeGreaterThan(head.min[1]! - 0.05);
      expect(orange.max[1]!).toBeLessThan(head.max[1]!);
    }
    expect(orange.max[2]! - orange.min[2]!).toBeGreaterThan(1.5);
  });

  it("rounds its roof in small steps from the eave to the crown, a raised hatch behind the dome", () => {
    // the slopes of the roof's facets amidships, in degrees from level
    const mid = built.drivingTrailer!.tris.filter((t) => t.material === "roof" && Math.min(...t.p.map((p) => p[0]!)) < 0 && Math.max(...t.p.map((p) => p[0]!)) > 0);
    const slopes = [...new Set(mid.map((t) => {
      const [a, b, c] = t.p as number[][];
      const n = [0, 1, 2].map((k) => (b![(k + 1) % 3]! - a![(k + 1) % 3]!) * (c![(k + 2) % 3]! - a![(k + 2) % 3]!) - (b![(k + 2) % 3]! - a![(k + 2) % 3]!) * (c![(k + 1) % 3]! - a![(k + 1) % 3]!));
      return Math.round((Math.atan2(Math.abs(n[2]!), Math.abs(n[1]!)) * 180) / Math.PI);
    }))].sort((x, y) => x - y);
    expect(slopes[0]!).toBeLessThan(6);
    expect(slopes.at(-1)!).toBeGreaterThan(55);
    for (let i = 1; i < slopes.length; i++) expect(slopes[i]! - slopes[i - 1]!, slopes.join(" ")).toBeLessThan(20);
    const hatch = bounds("drivingTrailer", "body/roof-hatches/hatch-1");
    expect(hatch.min[0]!).toBeLessThan(-11.5);
    expect(hatch.max[1]!).toBeLessThan(4.62);
    // the air grille is on the +z side only
    expect(bounds("drivingTrailer", "body/right-side/grille").min[1]!).toBeGreaterThan(3.3);
    expect(built.drivingTrailer!.nodes.some((n) => n.id.startsWith("body/left-side/grille"))).toBe(false);
  });

  it("stands plate buffers before the beam, no gangway", () => {
    const plate = bounds("drivingTrailer", "rear-end/buffers/buffer-2");
    expect(plate.max[2]! - plate.min[2]!).toBeGreaterThan(1.7 * (plate.max[1]! - plate.min[1]!));
    expect(built.drivingTrailer!.nodes.some((n) => n.id.startsWith("rear-end/gangway"))).toBe(false);
  });
});

describe("the DR double-deck coach's sides and ends", () => {
  it.each(VARIANTS)("%s: six windows a deck, two doors of two narrow lights, canopies, the foot line stepping down", (v) => {
    for (const s of ["right", "left"]) {
      expect(count(v, new RegExp(`^body/${s}-side/upper-deck/window-\\d+`))).toBe(6);
      expect(count(v, new RegExp(`^body/${s}-side/lower-deck/window-\\d+`))).toBe(6);
      expect(count(v, new RegExp(`^body/${s}-side/door-\\d/window-\\d`))).toBe(4);
      expect(bounds(v, `body/${s}-side/door-1/canopy`).min[1]!).toBeGreaterThan(2.6);
      const line = bounds(v, `body/${s}-side/foot-lines`);
      expect(line.max[1]! - line.min[1]!).toBeGreaterThan(0.6);
    }
    const mats = new Set(built[v]!.nodes.filter((n) => /side\/emblem/.test(n.id)).map((n) => n.material));
    expect([...mats]).toEqual(["darkRed"]);
  });

  it.each(VARIANTS)("%s: the gauge, the length, closed skin, no flicker, the budget", (v) => {
    const { m, glb, tris } = built[v]!;
    const all = box(tris.flatMap((t) => t.p as number[][]));
    expect(all.max[0]! - all.min[0]!).toBeCloseTo(27, 3);
    expect(all.max[2]! - all.min[2]!).toBeLessThanOrEqual(3.1);
    for (const dir of [[0, 0.4, 1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [-1, 0.1, 0.05]] as Array<[number, number, number]>)
      expect(insideSeen(tris.map((t) => t.p), dir, 0.08).filter((p) => p[1] > 1.1)).toEqual([]);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000);
  });

  it("keeps its sloped roof, cream and red bands and the cab's windscreen from afar", () => {
    const far = (v: string) => readTriangles(toGlb(ID, drDoubleDeckLod({ variant: v })));
    for (const v of VARIANTS) {
      const t = far(v);
      expect(Math.max(...t.flatMap((x) => x.p.map((p) => p[1]!)))).toBeCloseTo(4.6, 1);
      expect(Math.max(...t.flatMap((x) => x.p.filter((p) => p[1]! > 4.5).map((p) => Math.abs(p[2]!))))).toBeLessThan(0.8);
      expect(t.some((x) => x.material === "darkRed" && x.p.every((p) => p[1]! > 3))).toBe(true);
      expect(t.some((x) => x.material === "cream")).toBe(true);
    }
    const end = (v: string) => far(v).filter((t) => /glass/i.test(t.material) && t.p.every((p) => p[0]! < -13.1)).flatMap((t) => t.p as number[][]);
    expect(end("coach")).toHaveLength(0);
    const g = end("drivingTrailer");
    expect(Math.max(...g.map((p) => p[2]!)) - Math.min(...g.map((p) => p[2]!))).toBeGreaterThan(2.2);
  });
});
