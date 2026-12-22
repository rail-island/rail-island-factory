// What makes the DB double-deck coach recognisable (docs/models/recognisable-trains.md "db-dosto").

import { describe, expect, it } from "vitest";
import { dbDosto, dbDostoLod } from "../generator/dbDoubleDeck";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen } from "./collision";

const ID = "proc-vehicle-db-dosto";
const VARIANTS = ["firstClass", "secondClass", "drivingTrailer"] as const;
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const built = Object.fromEntries(
  VARIANTS.map((variant) => {
    const m = dbDosto({ variant });
    const glb = toGlb(ID, m);
    return [variant, { m, glb, tris: readTriangles(glb), nodes: leaves(m.sourceTree(ID, "Dosto").root) }];
  }),
);
const box = (ps: number[][]) => ({ min: [0, 1, 2].map((k) => Math.min(...ps.map((p) => p[k]!))), max: [0, 1, 2].map((k) => Math.max(...ps.map((p) => p[k]!))) });
/** The bounds of every leaf under scope `id`. */
const bounds = (variant: string, id: string) => {
  const ns = built[variant]!.nodes.filter((n) => n.id === id || n.id.startsWith(`${id}/`));
  expect(ns.length, `${variant} ${id}`).toBeGreaterThan(0);
  return box(ns.flatMap((n) => [n.min!, n.max!]));
};
const count = (variant: string, re: RegExp) => new Set(built[variant]!.nodes.flatMap((n) => re.exec(n.id)?.[0] ?? [])).size;
/** The points of a material at the cab end (ahead of Factory x = 11). */
const cab = (mat: string) => built.drivingTrailer!.tris.filter((t) => t.material === mat && t.p.every((p) => p[0] > 11)).flatMap((t) => t.p as number[][]);

describe("the DB double-deck driving trailer's cab", () => {
  it("has a tall two-pane windscreen with the full-width display over it, reaching the roof", () => {
    const front = cab("cabGlass").filter((p) => Math.abs(p[2]!) < 1.12);
    const left = box(front.filter((p) => p[2]! < 0)), right = box(front.filter((p) => p[2]! > 0));
    expect(left.max[2]!).toBeLessThan(-0.02);
    expect(right.min[2]!).toBeGreaterThan(0.02);
    expect(right.max[2]! - left.min[2]!).toBeGreaterThan(2);
    expect(right.max[1]! - right.min[1]!).toBeGreaterThan(0.9);
    const sign = box(cab("display"));
    expect(sign.max[2]! - sign.min[2]!).toBeGreaterThan(1.9);
    expect(sign.min[1]!).toBeGreaterThan(right.max[1]!);
    // the grey roof comes down to the screen's black field
    const brow = Math.min(...cab("roof").filter((p) => p[0]! > 12 && Math.abs(p[2]!) < 0.9).map((p) => p[1]!));
    expect(brow - sign.max[1]!).toBeLessThan(0.15);
  });

  it("leans back smoothly from a crease under the apron", () => {
    const red = built.drivingTrailer!.tris.flatMap((t) => t.p as number[][]).filter((p) => p[0]! > 11 && Math.abs(p[2]!) < 1.1);
    const tip = (y0: number, y1: number) => Math.max(...red.filter((p) => p[1]! >= y0 && p[1]! <= y1).map((p) => p[0]!));
    const at = [tip(1.66, 1.72), tip(2.3, 2.5), tip(3.0, 3.2), tip(3.8, 3.95), tip(4.25, 4.35)];
    for (let i = 1; i < at.length; i++) expect(at[i - 1]! - at[i]!, `step ${i}`).toBeGreaterThan(0.2);
    expect(at[0]! - at[2]!).toBeGreaterThan(0.6);
  });

  it("carries two lamps in each square unit, boxed buffers wider than high and a plough", () => {
    expect(count("drivingTrailer", /lamps\/lamp-\d\/(head|beam)/)).toBe(4);
    const face = box(cab("lampFace").filter((p) => p[2]! > 0));
    expect(face.max[2]! - face.min[2]!).toBeGreaterThan(1.6 * (face.max[1]! - face.min[1]!));
    const buffer = bounds("drivingTrailer", "front-end/buffers/buffer-2");
    expect(buffer.max[2]! - buffer.min[2]!).toBeGreaterThan(0.6);
    expect(Math.min(...cab("plough").map((p) => p[1]!))).toBeLessThan(0.3);
    expect(built.drivingTrailer!.nodes.some((n) => n.id.startsWith("front-end/gangway"))).toBe(false);
  });
});

describe("the DB double-deck coach's sides and ends", () => {
  it.each(VARIANTS)("%s: ten upper windows bent with the wall over six lower ones, two doors of two leaves", (v) => {
    for (const s of ["right", "left"]) {
      expect(count(v, new RegExp(`^body/${s}-side/upper-deck/window-\\d+`))).toBe(10);
      expect(count(v, new RegExp(`^body/${s}-side/lower-deck/window-\\d+`))).toBe(6);
      expect(count(v, new RegExp(`^body/${s}-side/door-\\d`))).toBe(2);
    }
    const up = bounds(v, "body/right-side/upper-deck/window-5/frame"), low = bounds(v, "body/right-side/lower-deck/window-3/frame");
    expect(up.max[2]! - up.min[2]!).toBeGreaterThan(0.12);
    expect(low.max[2]! - low.min[2]!).toBeLessThan(0.01);
    expect(up.min[1]!).toBeGreaterThan(bounds(v, "body/right-side/door-1/rain-rail").max[1]!);
  });

  it("paints the 1st class line yellow on the upper deck's coaches only", () => {
    const line = (v: string) => built[v]!.nodes.filter((n) => n.id.includes("first-class-line"));
    expect(line("secondClass")).toHaveLength(0);
    const long = bounds("firstClass", "body/right-side/paint/first-class-line"), short = bounds("drivingTrailer", "body/right-side/paint/first-class-line");
    expect(long.max[0]! - long.min[0]!).toBeGreaterThan(15);
    expect(short.max[0]! - short.min[0]!).toBeLessThan(5);
  });

  it.each(VARIANTS)("%s: a coach end with rubber rollers round the door, tail lamps outside them", (v) => {
    for (const end of v === "drivingTrailer" ? ["rear-end"] : ["rear-end", "front-end"]) {
      const g = bounds(v, `${end}/gangway`), d = bounds(v, `${end}/end-door`), lamp = bounds(v, `${end}/tail-lamps/lamp-2`);
      expect(g.max[1]!).toBeGreaterThan(3.3);
      expect(g.max[2]!).toBeGreaterThan(d.max[2]!);
      expect(lamp.min[2]!).toBeGreaterThan(0.92);
      expect(lamp.max[1]! - lamp.min[1]!).toBeGreaterThan(0.2);
    }
  });

  it.each(VARIANTS)("%s: the published 2.78 m body, the axles, closed skin, no flicker, the budget", (v) => {
    const { m, glb, tris, nodes } = built[v]!;
    const all = box(tris.flatMap((t) => t.p as number[][]));
    const [length, shift] = v === "drivingTrailer" ? [27.2, -0.2] : [26.8, 0];
    expect(all.max[0]! - all.min[0]!).toBeCloseTo(length, 2);
    expect(all.max[0]! + all.min[0]!).toBeCloseTo(0, 2);
    expect(all.min[1]!).toBeCloseTo(0, 4);
    const bands = box(nodes.filter((n) => /^body\/[a-z]+-band\//.test(n.id)).flatMap((n) => [n.min!, n.max!]));
    expect(bands.max[2]! - bands.min[2]!).toBeCloseTo(2.78, 2);
    const axles = nodes.filter((n) => /\/wheelset(-\d+)?\/sweep-1$/.test(n.id)).map((n) => (n.min![0]! + n.max![0]!) / 2).sort((a, b) => a - b);
    [-11.25, -8.75, 8.75, 11.25].forEach((x, i) => expect(axles[i]!).toBeCloseTo(x + shift, 2));
    // no ray sees into the body above the running gear
    for (const dir of [[0, 0.4, 1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [-1, 0.1, 0.05]] as Array<[number, number, number]>)
      expect(insideSeen(tris.map((t) => t.p), dir, 0.08).filter((p) => p[1] > 1.1)).toEqual([]);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000);
  });

  it("keeps the raked cab and the red end apart from afar", () => {
    const glass = (v: string) => readTriangles(toGlb(ID, dbDostoLod({ variant: v }))).flatMap((t) => t.p as number[][]);
    const nose = glass("drivingTrailer").filter((p) => p[0]! > 11);
    const at = (y0: number, y1: number) => Math.max(...nose.filter((p) => p[1]! > y0 && p[1]! < y1).map((p) => p[0]!));
    expect(at(1, 2) - at(4, 4.3)).toBeGreaterThan(1);
    const end = glass("secondClass");
    expect(Math.max(...end.filter((p) => p[1]! > 4).map((p) => p[0]!))).toBeCloseTo(Math.max(...end.map((p) => p[0]!)), 1);
  });
});
