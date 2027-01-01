// The Cutty Sark (generator/cuttySark.ts) as the photographs show her: a round counter raked aft
// over a tall rudder on its post, a white line along the black hull with gilding at the bow and the
// stern only, Nannie under a white bowsprit, white lower masts and fifteen bellied square sails.

import { describe, expect, it } from "vitest";
import { shipCuttySark, shipCuttySarkLod } from "../generator/worldShipsSmall";
import { designGlb, toGlb } from "../generator/generate";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";

const { json, bin } = parseGlb(designGlb("proc-vehicle-ship-cutty-sark"));
const TRIS = collectTriangles(json, bin);
const LOW = parseGlb(toGlb("lod", shipCuttySarkLod()));
const LOD = collectTriangles(LOW.json, LOW.bin);
const HALF = 64.7 / 2;

type Range = readonly [number, number];
/** A triangle's centre as (metres from the stern, height, side). */
const centre = (t: Tri): [number, number, number] => [
  (t.p[0][0] + t.p[1][0] + t.p[2][0]) / 3 + HALF, (t.p[0][1] + t.p[1][1] + t.p[2][1]) / 3, (t.p[0][2] + t.p[1][2] + t.p[2][2]) / 3,
];
const within = (v: number, r: Range): boolean => v >= r[0] && v <= r[1];
/** The box round a material's triangles whose centres lie in a range of u, y and z. */
function box(mat: string, u: Range, y: Range, z: Range): { n: number; u: Range; y: Range; z: Range } {
  const hit = TRIS.filter((t) => t.material === mat).filter((t) => { const c = centre(t); return within(c[0], u) && within(c[1], y) && within(c[2], z); });
  const axis = (k: number, d: number): Range => {
    const v = hit.flatMap((t) => t.p.map((p) => p[k]! + d));
    return [Math.min(...v), Math.max(...v)];
  };
  return { n: hit.length, u: axis(0, HALF), y: axis(1, 0), z: axis(2, 0) };
}
const SIDES: ReadonlyArray<readonly [number, Range]> = [[1, [0.05, 6]], [-1, [-6, -0.05]]];

describe("the Cutty Sark's looks", () => {
  it("stands inside a ship's budget, with a distant model that keeps the white line, the metal and the sails", () => {
    const n = shipCuttySark().triangleCount();
    expect(n).toBeGreaterThan(10_000);
    expect(n).toBeLessThanOrEqual(15_000);
    expect(shipCuttySarkLod().triangleCount()).toBeLessThanOrEqual(100);
    for (const mat of ["bottom", "hull", "stripe", "sail", "white"]) expect(LOD.some((t) => t.material === mat), mat).toBe(true);
  });

  it("overhangs the sternpost with a round counter, white underneath", () => {
    // the plating's aftermost point at each height: upright below the water, then reaching aft to the taffrail
    const aft = (y: Range): number => Math.min(box("hull", [0, 12], y, [-6, 6]).u[0], box("stripe", [0, 12], y, [-6, 6]).u[0]);
    expect(box("bottom", [3.6, 12], [0.5, 6], [0.01, 6]).u[0]).toBeGreaterThan(2.6);
    expect(aft([7, 7.6])).toBeGreaterThan(1);
    expect(aft([8.6, 9.8])).toBeLessThan(0.3);
    // round in plan: at the taffrail the middle stands over 2 m aft of the corners
    const rim = TRIS.filter((t) => t.material === "hull" && centre(t)[1] > 8.6 && centre(t)[0] < 3).flatMap((t) => t.p);
    const middle = Math.min(...rim.filter((p) => Math.abs(p[2]) < 0.5).map((p) => p[0]));
    const corner = Math.min(...rim.filter((p) => Math.abs(p[2]) > 3.5).map((p) => p[0]));
    expect(corner - middle).toBeGreaterThan(1.5);
    expect(box("stripe", [0.4, 4], [6.7, 8], [-2, 2]).n).toBeGreaterThan(10);
  });

  it("hangs a tall rudder on the sternpost from the keel into the counter", () => {
    const metal = box("bottom", [2.5, 4.3], [0, 6.2], [-0.2, 0.2]);
    const head = box("hull", [3, 4.3], [6.1, 7.4], [-0.17, 0.17]);
    expect(metal.y[0]).toBeLessThan(0.3);
    expect(metal.y[1]).toBeCloseTo(6.1, 2);
    expect(head.y[1]).toBeGreaterThan(7.1);
  });

  it("runs a white line along both sides, gilded at the bow and the stern only", () => {
    for (const [side, z] of SIDES) {
      for (let u = 4; u < 54; u += 2) {
        const hit = TRIS.some((t) => t.material === "stripe" && within(centre(t)[2], z) && Math.min(...t.p.map((p) => p[0])) + HALF <= u && Math.max(...t.p.map((p) => p[0])) + HALF >= u);
        expect(hit, `white line at ${u}, side ${side}`).toBe(true);
      }
      expect(box("gilt", [0, 11], [7, 10], z).n, `stern ${side}`).toBeGreaterThan(150);
      expect(box("gilt", [57, 65], [7, 11], z).n, `bow ${side}`).toBeGreaterThan(150);
      expect(box("gilt", [13, 54], [6, 9.5], z).n, `amidships ${side}`).toBe(0);
    }
  });

  it("carries a white figurehead under a white bowsprit, the jib-boom varnished", () => {
    const nannie = box("white", [63.9, 67.1], [9.4, 11.7], [-0.6, 0.6]);
    expect(nannie.u[1]).toBeGreaterThan(66.8);
    expect(box("white", [63, 71.6], [11, 14.5], [-0.6, 0.6]).n).toBeGreaterThan(15);
    expect(box("mast", [72, 83], [13, 18], [-0.5, 0.5]).u[1]).toBeGreaterThan(82);
  });

  it("sets fifteen square sails, each bellied ahead of its yard, and leaves the crossjack bare", () => {
    const square = TRIS.filter((t) => t.material === "sail" && centre(t)[0] < 52 && t.p.some((p) => Math.abs(p[2]) > 1.5));
    expect(square.length).toBe(15 * 24);
    // the crossjack's yard is there, no sail under it
    expect(box("spar", [11, 14], [15, 17], [-9.2, 9.2]).z[1]).toBeCloseTo(9.15, 1);
    expect(square.filter((t) => centre(t)[0] < 16 && centre(t)[1] < 16).length).toBe(0);
  });
});
