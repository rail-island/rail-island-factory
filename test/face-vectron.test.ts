// What makes the Siemens Vectron recognisable (docs/models/recognisable-trains.md "vectron").

import { describe, expect, it } from "vitest";
import { VECTRON_LIVERIES, vectron } from "../generator/vectron.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { readTriangles } from "../generator/renderGlbThumb.ts";
import { insideSeen } from "./collision.ts";

type P = readonly number[];
const built = (livery: string) => {
  const glb = vectron({ livery }).toGlb("t");
  return { glb, tris: readTriangles(glb) };
};
const spread = (ps: P[], i: number) => [Math.min(...ps.map((p) => p[i]!)), Math.max(...ps.map((p) => p[i]!))] as const;

describe("the Vectron's face", () => {
  const { tris } = built("cdEurocity");
  const end = (e: number) => tris.filter((t) => t.p.every((q: P) => q[0]! * e > 7.95));
  for (const e of [1, -1]) {
    const pts = (mat: string) => end(e).filter((t) => t.material === mat).flatMap((t) => t.p as P[]);

    it(`end ${e}: rakes a two-part windscreen in a black surround, a wide pillar in the middle`, () => {
      const glass = pts("glass");
      const [y0, y1] = spread(glass, 1);
      const [z0, z1] = spread(glass, 2);
      expect(y1 - y0).toBeGreaterThan(0.8);
      expect(z1 - z0).toBeGreaterThan(2.1);
      const tip = (y: number) => Math.max(...glass.filter((p) => Math.abs(p[1]! - y) < 0.06).map((p) => p[0]! * e));
      expect(tip(y0) - tip(y1)).toBeGreaterThan(0.3);
      // no glass over the pillar
      expect(Math.min(...glass.map((p) => Math.abs(p[2]!)))).toBeGreaterThan(0.05);
      const frame = spread(pts("screenBlack").filter((p) => p[1]! > 2.55), 2);
      expect(frame[1] - frame[0]).toBeGreaterThan(z1 - z0 + 0.05);
    });

    it(`end ${e}: is waisted at the crease: the windscreen leans back above it, the grille below it`, () => {
      const body = end(e).filter((t) => ["navy", "white", "skyBlue"].includes(t.material)).flatMap((t) => t.p as P[]);
      const tip = (a: number, b: number) => Math.max(...body.filter((p) => p[1]! >= a && p[1]! <= b).map((p) => p[0]! * e));
      expect(tip(2.3, 2.42)).toBeGreaterThan(tip(1.38, 1.42) + 0.05);
      expect(tip(2.3, 2.42)).toBeGreaterThan(tip(3.5, 3.75) + 0.4);
    });

    // (the emblem on the hatch is white too: it ends 0.15 m from the middle)
    it(`end ${e}: sets three louvres in a black field either side of a panel that widens upward`, () => {
      const louvre = end(e).filter((t) => t.material === "white" && t.p.every((p: P) => p[1]! > 1.5 && p[1]! < 2.05 && Math.abs(p[2]!) < 1.08 && Math.abs(p[2]!) > 0.18)).flatMap((t) => t.p as P[]);
      const inner = (a: number, b: number) => Math.min(...louvre.filter((p) => p[1]! > a && p[1]! < b).map((p) => Math.abs(p[2]!)));
      expect(inner(1.9, 2.0)).toBeGreaterThan(inner(1.5, 1.58) + 0.05);
      const black = spread(pts("grilleBlack"), 2);
      expect(black[1]).toBeGreaterThan(1.35);
      expect(black[0]).toBeLessThan(-1.35);
    });

    it(`end ${e}: stacks two round lamps at each outer corner and one in the dome`, () => {
      const lamps = pts("lampHead");
      for (const s of [-1, 1]) {
        const own = lamps.filter((p) => p[2]! * s > 1);
        const [y0, y1] = spread(own, 1);
        expect(y1 - y0).toBeGreaterThan(0.33);
        expect(spread(own, 2)[1] - spread(own, 2)[0]).toBeLessThan(0.25);
      }
      expect(lamps.some((p) => p[1]! > 3.6 && Math.abs(p[2]!) < 0.1)).toBe(true);
    });

    it(`end ${e}: carries rectangular buffer plates and a separate plough under them`, () => {
      const plate = pts("bufferPlate").filter((p) => p[2]! > 0);
      expect(spread(plate, 2)[1] - spread(plate, 2)[0]).toBeGreaterThan(1.5 * (spread(plate, 1)[1] - spread(plate, 1)[0]));
      const plough = spread(pts("plough"), 1);
      expect(plough[0]).toBeGreaterThan(0.1);
      expect(plough[1]).toBeLessThan(spread(plate, 1)[0]);
    });
  }

  it("puts double roof louvres at both ends of one side, a single one at each end of the other", () => {
    const xs = (s: number) => {
      const mids = tris.filter((t) => t.material === "louvre" && t.p.every((p: P) => p[2]! * s > 1)).map((t) => { const [a, b] = spread(t.p as P[], 0); return ((a + b) / 2).toFixed(2); });
      return new Set(mids).size;
    };
    expect(xs(-1)).toBeGreaterThan(xs(1));
  });

  it("has no coplanar overlap and no hole in the body, in every livery", () => {
    for (const livery of Object.keys(VECTRON_LIVERIES)) {
      const { glb } = built(livery);
      expect(findCoplanarOverlaps(glb), livery).toEqual([]);
      const { json, bin } = parseGlb(glb);
      const all = collectTriangles(json, bin).map((t) => t.p);
      for (const dir of [[0, 0.4, 1], [0.6, 0.4, 1], [-0.6, 0.4, -1]] as Array<[number, number, number]>)
        expect(insideSeen(all, dir, 0.06).filter((p) => p[1] > 1.1 && p[1] < 4), `${livery} ${dir}`).toEqual([]);
    }
  });
});
