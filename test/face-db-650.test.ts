// What makes the Regio-Shuttle RS1 of DB Regio (650 322) and the ODEG (VT 650.62) recognisable
// (docs/models/germany-trains.md, assets/db-650/SOURCES.md): the truss's broad slanting posts in the window bands, the
// wide flat buffers in body-coloured housings, one dark recess with the beam, the round lamps over small ones.
import { beforeAll, describe, expect, it } from "vitest";
import { BR650, db650, db650Lod } from "../generator/deBr650.ts";
import { LEN } from "../generator/rs1Car.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const LIVERIES = ["dbRegio", "odeg"] as const;
/** The coupling plane, and where the body's front seam stands. */
const FRONT = 12.75, SEAM = LEN / 2;

describe("RegioShuttle RS1 of DB and ODEG", () => {
  const cars = new Map<string, LeafNode[]>();
  const box = (livery: string, re: RegExp, mat?: string, where: (n: LeafNode) => boolean = () => true) => {
    const g = cars.get(livery)!.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat) && where(n));
    expect(g.length, `${livery} ${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { for (const livery of LIVERIES) cars.set(livery, leaves(db650({ livery }).sourceTree("x", "x").root)); });

  it("shows the truss: broad dark posts slanting across a lighter glass", () => {
    for (const livery of LIVERIES) {
      // two in each end band, six in the middle one, a side; each leans and is a quarter of a metre broad
      const posts = cars.get(livery)!.filter((n) => /^sides\/right\/pillars/.test(n.id) && n.material === "frameBlack" && n.max![1]! - n.min![1]! > 0.95 && n.max![0]! - n.min![0]! > 0.62);
      expect(posts.length, livery).toBe(10);
      const lum = (hex: string) => [1, 3, 5].reduce((s, i) => s + parseInt(hex.slice(i, i + 2), 16), 0) / 3;
      const p = BR650.liveries[livery]!.palette;
      expect(lum(p.glass!.color as string) - lum(p.frameBlack!.color as string), livery).toBeGreaterThan(60);
    }
  });

  it("stands wide flat buffers in housings of the face's paint on the coupling plane", () => {
    for (const [livery, paint] of [["dbRegio", "red"], ["odeg", "odegYellow"]] as const) {
      const plate = box(livery, /^cab-face\/nose\/buffers/, "bufferPlate"), housing = box(livery, /^cab-face\/nose\/buffers/, paint);
      expect(plate.max[0]).toBeCloseTo(FRONT, 3);
      expect(plate.max[2]! - 0.875).toBeCloseTo(0.327, 2);
      expect(plate.max[1]! - plate.min[1]!).toBeCloseTo(0.356, 2);
      expect(housing.max[0]!).toBeGreaterThan(FRONT - 0.25);
    }
  });

  it("opens one dark recess between them, with the beam and its fittings inside", () => {
    for (const [livery, paint] of [["dbRegio", "red"], ["odeg", "odegYellow"]] as const) {
      // no piece of the face's own paint within the recess
      const inside = cars.get(livery)!.filter((n) => /^cab-face\/nose/.test(n.id) && n.material === paint && n.min![2]! > -0.55 && n.max![2]! < 0.55 && n.min![1]! > 0.8 && n.max![1]! < 1.36);
      expect(inside, livery).toEqual([]);
      expect(box(livery, /^cab-face\/nose\/recess/, "beamGrey").max[1]).toBeCloseTo(1.225, 3);
      expect(box(livery, /^cab-face\/recess-fittings/, "hornGrey").max[1]!).toBeLessThan(1.367);
    }
  });

  it("carries a head and a tail lamp at each end, a bezel round DB's", () => {
    for (const livery of LIVERIES) for (const end of ["cab-face", "rear-cab-face"]) for (const mat of ["lampHead", "lampSmall", "lampTail"])
      expect(box(livery, new RegExp(`^${end}/nose`), mat).min[1]!).toBeGreaterThan(1.3);
    expect(box("dbRegio", /^cab-face\/nose\/skin/, "lampBezel").max[1]).toBeCloseTo(1.703, 2);
  });

  it("paints DB red over the roof above one light stripe, ODEG's stripes only round the corners", () => {
    const red = box("dbRegio", /^cab-face\/nose\/skin/, "red"), grey = box("dbRegio", /^cab-face\/nose\/skin/, "lightG");
    expect(red.max[1]!).toBeGreaterThan(3.7);
    expect(grey.min[1]).toBeCloseTo(0.75, 2);
    expect(grey.max[1]).toBeCloseTo(0.985, 2);
    const yellow = box("odeg", /^cab-face\/nose\/skin/, "odegYellow");
    expect(yellow.max[1]!).toBeGreaterThan(3.7);
    // the broad stripe's upper edge runs on from the face's corner to the body
    expect(box("odeg", /^cab-face\/nose\/skin/, "odegGreen").max[1]).toBeCloseTo(1.371, 3);
  });

  it("lets the roof fairings run down to the cabs", () => {
    for (const livery of LIVERIES) {
      const f = box(livery, /^roof\/fairings\/cooler/, "fairing");
      expect(SEAM - f.max[0]!).toBeLessThan(0.1);
      expect(SEAM - f.min[0]!).toBeCloseTo(6.02, 1);
      expect(f.max[1]!).toBeLessThan(3.9);
    }
  });

  it("marks every pane as glass and nothing else", () => {
    const panes = new Set(["glass", "screen", "cabGlass", "display", "deskShelf", "deskHood"]);
    for (const v of Object.values(BR650.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(panes.has(name));
  });

  it("has no flickering surfaces and stays within the budget in every livery", () => {
    for (const livery of LIVERIES) {
      const m = db650({ livery }), far = db650Lod({ livery });
      expect(m.exteriorTriangleCount(), livery).toBeLessThanOrEqual(16000);
      expect(findCoplanarOverlaps(m.toGlb("test")), livery).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far")), livery).toEqual([]);
      expect(far.triangleCount(), livery).toBeLessThanOrEqual(100);
    }
  });
});
