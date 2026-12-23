// What makes the CKD T 334.0 / CD 710 recognisable (assets/cd-710/SOURCES.md): tall boxy
// hoods with louvred doors, a cab whose window band leans in under a thin roof with
// visors, the wide exhaust casing between the windows, and axles without rods.
import { beforeAll, describe, expect, it } from "vitest";
import { CD710_NUMBER, FRAME, cd710, cd710Lod } from "../generator/cd710.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("CD 710", () => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  const of = (re: RegExp) => nodes.filter((n) => re.test(n.id));
  const box = (re: RegExp) => {
    const g = of(re);
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    const m = cd710();
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
  });

  it("has tall, narrow hoods that reach the foot of the cab's windows, the long one longer", () => {
    const long = box(/^body\/long-hood\//), short = box(/^body\/short-hood\//), cab = box(/^body\/cab\/shell\//);
    const pane = box(/^body\/cab\/left-side\/window-2\/glass\//);
    for (const h of [long, short]) {
      expect((h.max[2]! - h.min[2]!) / (cab.max[2]! - cab.min[2]!)).toBeLessThan(0.72);
      expect(pane.min[1]! - h.max[1]!).toBeLessThan(0.12);
    }
    expect(cab.min[0]! - long.min[0]!).toBeGreaterThan(short.max[0]! - cab.max[0]! + 1);
  });

  it("fills the hoods' sides with louvred doors: six short ones and two tall ones a side", () => {
    for (const s of ["left", "right"]) {
      const at = `^body/hood-sides/hood-${s}/`;
      expect(new Set(of(new RegExp(`${at}long-louvres/`)).map((n) => n.id.split("/")[4])).size).toBe(6);
      expect(new Set(of(new RegExp(`${at}short-louvres/`)).map((n) => n.id.split("/")[4])).size).toBe(2);
      const tall = box(new RegExp(`${at}short-louvres/`)), low = box(new RegExp(`${at}long-louvres/`));
      expect(tall.max[1]! - tall.min[1]!).toBeGreaterThan(0.85);
      expect(low.max[0]! - low.min[0]!).toBeGreaterThan(2.7);
    }
  });

  it("covers the cab with one thin, shallow sheet, its ends standing out as visors", () => {
    const roof = box(/^body\/cab\/roof\/sheet\//), shell = box(/^body\/cab\/shell\//);
    expect(roof.min[0]).toBeLessThan(shell.min[0]! - 0.15);
    expect(roof.max[0]).toBeGreaterThan(shell.max[0]! + 0.15);
    expect(roof.max[1]! - roof.min[1]!).toBeLessThan(0.3);
    expect(roof.max[2]!).toBeLessThan(shell.max[2]!);
    // the window band leans in: its glass is nearer the middle at the top
    const pane = box(/^body\/cab\/left-side\/window-2\/glass\//);
    expect(pane.max[2]! - pane.min[2]!).toBeGreaterThan(0.12);
  });

  it("carries the broad exhaust casing at the long hood's end only, between the two windows", () => {
    const casing = box(/^body\/cab\/exhaust-casing\//), rear = (s: string) => box(new RegExp(`^body/cab/rear-windows/${s}/glass/`));
    expect(casing.max[2]! - casing.min[2]!).toBeGreaterThan(0.6);
    expect(casing.max[0]!).toBeLessThan(0);
    expect(casing.max[1]!).toBeGreaterThan(rear("left").max[1]!);
    expect(casing.max[1]! - casing.min[1]!).toBeGreaterThan(1);
  });

  it("stands its doors beside the short hood on the left and beside the long hood on the right", () => {
    expect(box(/^body\/cab\/left-side\/door\//).min[0]).toBeGreaterThan(1);
    expect(box(/^body\/cab\/right-side\/door\//).max[0]).toBeLessThan(0.1);
    expect(box(/^body\/cab\/front-windows\/hood-window\//).max[2]).toBeLessThan(0);
    expect(box(/^body\/cab\/rear-windows\/hood-window\//).min[2]).toBeGreaterThan(0);
  });

  it("paints the yellow band round the hood ends only and writes its number under it", () => {
    for (const n of nodes.filter((l) => l.material === "yellow")) expect(Math.min(Math.abs(n.min![0]!), Math.abs(n.max![0]!)), n.id).toBeGreaterThan(3.6);
    for (const e of ["front-end", "rear-end"]) expect(box(new RegExp(`^body/${e}/number/`)).max[1]).toBeLessThan(1.8);
    expect(CD710_NUMBER).toBe("710 620-6");
  });

  it("springs three axles in boxes outside, without rods or cranks, between deep buffer plates", () => {
    expect(of(/^underframe\/running-gear\/wheelset(-\d)?\/leaf-spring/).length).toBeGreaterThanOrEqual(6);
    expect(of(/rods|crank/)).toHaveLength(0);
    const beam = box(/^underframe\/front-end\/buffer-beam\/beam\//);
    expect(beam.max[0]).toBeCloseTo(FRAME, 3);
    expect(beam.min[1]).toBeLessThan(0.25);
  });

  it("has no two faces in one plane, near or far, and no hole one can see through", () => {
    for (const g of [glb, cd710Lod().toGlb("lod")]) expect(findCoplanarOverlaps(g)).toEqual([]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p);
    for (const dir of [[0.6, 0.4, 1], [-0.6, 0.4, -1], [0.6, 0.6, -1], [-0.6, 0.6, 1]])
      expect(insideSeen(tris as never, dir as never, 0.06), dir.join()).toEqual([]);
  });
});
