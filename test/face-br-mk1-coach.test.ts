// What makes the British Railways Mark 1 coach (generator/gbMk1CoachBody.ts, gbMk1CoachEnd.ts, gbMk1CoachGear.ts)
// recognisable, as measured on the photographs in assets/br-mk1-coach: the big windows under their ventilators, each
// type's doors hung at the reader's left, the Pullman gangway before the buffers, the two kinds of bogie.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { DESIGNS } from "../generator/generate";
import { MK1_NUMBERS } from "../generator/gbMk1Coach";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const ID = "proc-vehicle-br-mk1-coach";
const UNITS = ["tso", "bsk"] as const;
const LIVERIES = ["crimsonCream", "maroon", "southernGreen"] as const;
const walk = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(walk));
const build = (unit: string, livery: string) => {
  const mesh = DESIGNS.get(ID)!.build({ unit, livery });
  const leaves = walk(mesh.sourceTree(ID, "BR Mk1 coach").root).filter((n) => n.min && n.max);
  const bounds = (re: RegExp, material?: string) => {
    const own = leaves.filter((l) => re.test(l.id) && (!material || l.material === material));
    expect(own.length, `${re} ${material ?? ""}`).toBeGreaterThan(0);
    const min = [0, 1, 2].map((k) => Math.min(...own.map((l) => l.min![k]!)));
    const max = [0, 1, 2].map((k) => Math.max(...own.map((l) => l.max![k]!)));
    return { min, max, size: max.map((v, k) => v - min[k]!) };
  };
  return { mesh, leaves, bounds };
};
const CAR = { tso: build("tso", "crimsonCream"), bsk: build("bsk", "southernGreen") };
const windows = (c: ReturnType<typeof build>, side: string): string[] =>
  [...new Set(c.leaves.flatMap((l) => new RegExp(`^body/${side}-side/(window-\\d+)/`).exec(l.id)?.[1] ?? []))];

describe("BR Mk1 coach", () => {
  it("gives the open second eight big windows and a lavatory's a side, the brake second four and its van's", () => {
    for (const side of ["right", "left"]) expect(windows(CAR.tso, side).length).toBe(9);
    expect(windows(CAR.bsk, "right").length).toBe(6);
    expect(windows(CAR.bsk, "left").length).toBe(7);
    const big = CAR.tso.bounds(/^body\/right-side\/window-1\/glass/);
    expect(big.size[0]).toBeCloseTo(1.24, 2);
    expect(big.size[1]).toBeCloseTo(1.005, 2);
    // frosted glass at the lavatories' end only
    expect(CAR.tso.bounds(/^body\//, "frosted").min[0]).toBeGreaterThan(8);
    const van = CAR.bsk.bounds(/^body\//, "frosted");
    expect(van.max[0]).toBeLessThan(-7);
    expect(van.max[2]).toBeLessThan(0);
  });

  it("raises the windows' frames off the side and sets the glass back in them", () => {
    const frame = CAR.tso.bounds(/^body\/right-side\/window-1\/frame/);
    const glass = CAR.tso.bounds(/^body\/right-side\/window-1\/glass/);
    expect(frame.max[2]! - glass.max[2]!).toBeGreaterThan(0.008);
    for (const k of [0, 1]) expect(frame.size[k]! - glass.size[k]!).toBeCloseTo(0.1, 2);
  });

  it("hangs every opening door at the reader's left: three a side, two on the brake second", () => {
    for (const [unit, n] of [["tso", 3], ["bsk", 2]] as const) {
      const c = CAR[unit];
      expect(c.mesh.animations().filter((a) => a.drive.drive === "door").flatMap((a) => a.tracks.filter((t) => t.path === "rotation")).length).toBe(n * 2);
      for (const [side, s] of [["right", 1], ["left", -1]] as const)
        for (let k = 1; k <= n; k++) {
          const middle = (part: string) => { const b = c.bounds(new RegExp(`^body/${side}-side/door-${k}/${part}`)); return (b.min[0]! + b.max[0]!) / 2; };
          expect(s * (middle("grab-rail") - middle("hinges")), `${unit} ${side} ${k}`).toBeGreaterThan(0.6);
        }
    }
  });

  it("fixes no door stop onto a leaf that opens", () => {
    for (const side of ["right", "left"])
      for (const stop of CAR.bsk.leaves.filter((l) => l.id.startsWith(`body/${side}-side/door-stops/`))) {
        const at = (stop.min![0]! + stop.max![0]!) / 2;
        for (const k of [1, 2]) {
          const light = CAR.bsk.bounds(new RegExp(`^body/${side}-side/door-${k}/droplight`));
          expect(at > light.min[0]! - 0.1 && at < light.max[0]! + 0.1, `${side} ${at}`).toBe(false);
        }
      }
  });

  it("couples on the gangways' faces: they stand beyond the drawn-back buffers, 20.27 m over both", () => {
    for (const c of [CAR.tso, CAR.bsk]) {
      const plate = c.bounds(/^front-end\/gangway\/faceplate/, "plate");
      const heads = c.bounds(/^front-end\/buffers\//, "buffer");
      expect(plate.max[0]).toBeCloseTo(20.27 / 2, 2);
      expect(plate.max[0]! - heads.max[0]!).toBeGreaterThan(0.08);
      expect(plate.size[2]).toBeCloseTo(1.36, 2);
      // oval heads, wider than tall
      const one = c.bounds(/^front-end\/buffers\/buffer-1/, "buffer");
      expect(one.size[2]! / one.size[1]!).toBeGreaterThan(1.3);
    }
  });

  it("lets the roof's rim stand out over the ends and its gutter over the sides, dark underneath", () => {
    const { bounds } = CAR.tso;
    expect(bounds(/^front-end\/rim/).max[0]! - bounds(/^front-end\/wall/).max[0]!).toBeGreaterThan(0.02);
    const gutter = bounds(/^roof\/gutters/);
    expect(gutter.max[2]).toBeGreaterThan(1.34);
    expect(bounds(/^roof\/gutters/, "dark").max[1]).toBeLessThan(3.18);
  });

  it("carries the photographed coaches' numbers and bogies: the green brake second's are Commonwealth ones", () => {
    const all = LIVERIES.flatMap((l) => UNITS.map((u) => MK1_NUMBERS[l][u]));
    expect(new Set(all).size).toBe(6);
    for (const u of UNITS) for (const l of LIVERIES) expect(MK1_NUMBERS[l][u]).toMatch(u === "tso" ? /^(GE|M|S) 4\d{3}$/ : /^(M|S) 3[45]\d{3}$/);
    expect(CAR.bsk.leaves.some((l) => l.material === "axleCover")).toBe(true);
    expect(CAR.tso.leaves.some((l) => l.material === "axleCover")).toBe(false);
  });

  it.each(UNITS.flatMap((u) => LIVERIES.map((l) => [u, l] as const)))("%s in %s: 16,000 triangles at most, tail lamps, centred, no face on another", (unit, livery) => {
    const { mesh, leaves, bounds } = build(unit, livery);
    expect(mesh.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(leaves.filter((l) => l.material === "tailLens").length).toBeGreaterThanOrEqual(2);
    const all = bounds(/./);
    expect(all.min[2]! + all.max[2]!).toBeCloseTo(0, 3);
    // 9 ft 3 in over the handles
    expect(all.size[2]!).toBeLessThanOrEqual(2.82);
    expect(findCoplanarOverlaps(mesh.toGlb(ID))).toEqual([]);
  });
});
