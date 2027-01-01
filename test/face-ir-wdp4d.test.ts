// What makes the Indian WDP-4D recognisable (assets/ir-wdp4d/SOURCES.md): two wide barred windscreens over the twin
// headlight, the yellow band coming round the corners and running to a point beside it, a peaked roof, the radiators
// by cab 2, a round-bellied fuel tank with air reservoirs over it and deep bogie webs, no daylight in between.
import { beforeAll, describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { irWdp4d, irWdp4dLod } from "../generator/inLocos.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
type Box = { min: number[]; max: number[] };

describe("IR WDP-4D", () => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  let tris: ReturnType<typeof collectTriangles>;
  const box = (re: RegExp, mat?: string): Box => {
    const g = nodes.filter((n) => re.test(n.id) && (!mat || n.material === mat));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  const width = (b: Box): number => b.max[2]! - b.min[2]!;
  beforeAll(() => {
    const m = irWdp4d();
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    const { json, bin } = parseGlb(glb);
    tris = collectTriangles(json, bin);
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
  });

  it.each([["cab-1", 1], ["cab-2", -1]] as const)("fills %s's face with two wide screens behind bars", (cab, e) => {
    const front = (b: Box): number => (e > 0 ? b.max[0]! : -b.min[0]!);
    const panes = ["left", "right"].map((s) => box(new RegExp(`^${cab}/windscreens/${s}/`), "glass")).sort((a, b) => a.min[2]! - b.min[2]!);
    for (const p of panes) {
      expect(width(p)).toBeGreaterThan(1);
      expect(p.max[1]! - p.min[1]!).toBeGreaterThan(0.55);
      // raked, but no more than about 30 degrees from upright
      expect(p.max[0]! - p.min[0]!).toBeLessThan(0.6 * (p.max[1]! - p.min[1]!));
    }
    expect(panes[1]!.min[2]! - panes[0]!.max[2]!).toBeLessThan(0.3);
    expect(front(box(new RegExp(`^${cab}/windscreens/left/guard/`))) - front(panes[0]!)).toBeGreaterThan(0.03);
  });

  it.each([["cab-1", 1], ["cab-2", -1]] as const)("runs the yellow band across %s's face to a point beside the headlight", (cab, e) => {
    const yellow = tris.filter((t) => t.material === "irYellow" && t.p.every((p) => e * p[0]! > 10.1));
    for (const s of [-1, 1]) {
      const pts = yellow.flatMap((t) => t.p).filter((p) => s * p[2]! > 0);
      const at = (lo: number, hi: number): number => {
        const ys = pts.filter((p) => s * p[2]! >= lo && s * p[2]! <= hi).map((p) => p[1]!);
        return Math.max(...ys) - Math.min(...ys);
      };
      expect(Math.min(...pts.map((p) => s * p[2]!))).toBeLessThan(0.3);
      expect(at(0, 0.3)).toBeLessThan(0.06);
      expect(at(1.15, 1.25)).toBeGreaterThan(0.22);
    }
    const lamp = box(new RegExp(`^${cab}/lamps/headlight/`), "lampLed");
    expect(width(lamp)).toBeGreaterThan(0.45);
    // the band dips below the headlight
    expect(Math.min(...yellow.flatMap((t) => t.p).map((p) => p[1]!))).toBeLessThan(lamp.min[1]! - 0.2);
  });

  it("peaks the cab roofs and puts the radiators by cab 2, the fans by cab 1", () => {
    for (const cab of ["cab-1", "cab-2"]) {
      const roof = tris.filter((t) => t.material === "irWhite" && t.p.some((p) => p[1]! > 4)).flatMap((t) => t.p).filter((p) => (cab === "cab-1") === p[0]! > 0);
      expect(Math.max(...roof.filter((p) => p[1]! > 4).map((p) => Math.abs(p[2]!)))).toBeLessThan(0.3);
      expect(box(new RegExp(`^${cab}/shell/`)).max[2]).toBeGreaterThan(1.4);
    }
    for (const s of ["left", "right"]) expect(box(new RegExp(`^hood/radiators/${s}-grilles/`)).max[0]).toBeLessThan(-4.5);
    expect(box(/^hood\/equipment-room\/fan/).min[0]).toBeGreaterThan(3);
    expect(box(/^hood\/engine-room\/(left|right)-doors\//).max[2]).toBeLessThan(1);
  });

  it("closes the underframe: a broad round tank, the reservoirs over it, deep bogie webs", () => {
    const tank = box(/^underframe\/fuel-tank\//), air = box(/^underframe\/air-reservoirs\//);
    expect(width(tank)).toBeGreaterThan(2.6);
    expect(tank.max[1]! - tank.min[1]!).toBeGreaterThan(0.75);
    expect(air.min[1]).toBeGreaterThan(1);
    expect(air.max[2]).toBeGreaterThan(1.4);
    for (const t of ["cab-1-truck", "cab-2-truck"])
      for (const s of ["left", "right"]) {
        const web = box(new RegExp(`^trucks/${t}/(.*/)?${s}-side-frame/web/`));
        expect(web.max[0]! - web.min[0]!).toBeGreaterThan(5.5);
        expect(web.max[1]! - web.min[1]!).toBeGreaterThan(0.65);
      }
    // from the side nothing shows through between the walkway and the axles' height over the bogies and the tank
    const seen = tris.filter((t) => !["glass"].includes(t.material ?? ""));
    for (let x = -9; x <= 9; x += 0.3)
      for (const y of [1.1, 1.3, 1.5]) {
        const hit = seen.some(({ p: [a, b, c] }) => {
          const d = (b![0]! - a![0]!) * (c![1]! - a![1]!) - (c![0]! - a![0]!) * (b![1]! - a![1]!);
          if (Math.abs(d) < 1e-9) return false;
          const u = ((x - a![0]!) * (c![1]! - a![1]!) - (c![0]! - a![0]!) * (y - a![1]!)) / d;
          const v = ((b![0]! - a![0]!) * (y - a![1]!) - (x - a![0]!) * (b![1]! - a![1]!)) / d;
          return u >= 0 && v >= 0 && u + v <= 1;
        });
        expect(hit, `daylight at x ${x.toFixed(1)}, y ${y}`).toBe(true);
      }
  });

  it("smokes from the raised stack over the engine", () => {
    const smoke = irWdp4d().emitters().filter((x) => x.kind === "smoke"), stack = box(/^hood\/engine-room\/exhaust\//);
    expect(smoke).toHaveLength(1);
    expect(smoke[0]!.at[0]).toBeGreaterThan(stack.min[0]!);
    expect(smoke[0]!.at[0]).toBeLessThan(stack.max[0]!);
    expect(Math.abs(smoke[0]!.at[1] - stack.max[1]!)).toBeLessThan(0.02);
  });

  it("has no flicker and no holes in its body", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    // the guards' bars are single strips before the panes: their backs are no holes
    const body = tris.filter((t) => t.material !== "steel").map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.6, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(body, [...dir], 0.04).filter((p) => p[1]! > 1.1).length, String(dir)).toBeLessThan(40);
  });

  it("keeps the windscreens and the bands in the distant model", () => {
    const m = irWdp4dLod();
    expect(m.triangleCount()).toBeLessThanOrEqual(100);
    const mats = new Set(leaves(m.sourceTree("x", "x").root).map((n) => n.material));
    for (const mat of ["lodGlass", "irBlue", "irWhite", "irYellow", "irFoot"]) expect(mats.has(mat), mat).toBe(true);
  });
});
