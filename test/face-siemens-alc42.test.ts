// The Siemens Charger's cab, sides and paint (generator/usAlc42.ts, usAlc42Nose.ts): what names the
// type, measured from the photographs in assets/siemens-alc42. See docs/models/us-carbodies.md.
import { describe, expect, it } from "vitest";
import { siemensAlc42, siemensAlc42Lod } from "../generator/usAlc42";
import { ALC_TIP } from "../generator/usAlc42Nose";
import { readTriangles } from "../generator/renderGlbThumb";
import { findCoplanarOverlaps } from "../generator/coplanar";

const LIVERIES = ["phaseVII", "midwest"];
const GLB = new Map(LIVERIES.map((livery) => [livery, siemensAlc42({ livery }).toGlb("alc")]));
const TRIS = new Map(LIVERIES.map((livery) => [livery, readTriangles(GLB.get(livery)!)]));

/** The first surface a ray along axis `k` toward the centre meets, coming from the side `e`, at the other two coordinates. */
function look(livery: string, k: 0 | 1 | 2, e: number, a: number, b: number): { mat: string; at: number } {
  const [i, j] = k === 0 ? [2, 1] as const : k === 1 ? [0, 2] as const : [0, 1] as const;
  let best = -Infinity, mat = "";
  for (const { p: [p, q, r], material } of TRIS.get(livery)!) {
    const D = (q[i] - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (q[j] - p[j]);
    if (Math.abs(D) < 1e-12) continue;
    const u = ((a - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (b - p[j])) / D;
    const v = ((q[i] - p[i]) * (b - p[j]) - (a - p[i]) * (q[j] - p[j])) / D;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = e * (p[k] + u * (q[k] - p[k]) + v * (r[k] - p[k]));
    if (at > best) [best, mat] = [at, material];
  }
  return { mat, at: best };
}
/** The face at (z, y): the paint and the depth behind the nose tip. */
const front = (livery: string, z: number, y: number) => { const h = look(livery, 0, 1, z, y); return { mat: h.mat, d: ALC_TIP - h.at }; };
const flank = (livery: string, s: number, d: number, y: number) => look(livery, 2, s, ALC_TIP - d, y).mat;
const above = (livery: string, d: number, z: number) => look(livery, 1, 1, ALC_TIP - d, z);

describe("the Siemens Charger's cab", () => {
  it("rakes two panes back at about 45 degrees and rounds into the cab roof in one smooth sweep", () => {
    for (const livery of LIVERIES) for (const s of [1, -1]) {
      expect(front(livery, s * 0.75, 3.15).mat).toBe("alcGlass");
      const rake = Math.atan2(3.5 - 3.05, front(livery, s * 0.2, 3.5).d - front(livery, s * 0.2, 3.05).d) * (180 / Math.PI);
      expect(rake).toBeGreaterThan(40);
      expect(rake).toBeLessThan(56);
      // along the pillar the slope only ever falls: no step and no crumple
      for (const z of [1.15, 1.3]) {
        let last = Infinity;
        for (let d = 0.8; d < 3.3; d += 0.25) {
          const slope = (above(livery, d + 0.25, s * z).at - above(livery, d, s * z).at) / 0.25;
          expect(slope, `${z} at ${d}`).toBeLessThan(last + 0.06);
          expect(slope).toBeGreaterThan(-0.02);
          last = slope;
        }
      }
    }
  });

  it("gives the ALC-42 a white vee and slanted lamp housings rising outward", () => {
    for (const s of [1, -1]) {
      expect(front("phaseVII", 0.01 * s, 2.41).mat).toBe("alcWhite");
      expect(front("phaseVII", s * 0.96, 2.64).mat).toBe("alcWhite");
      expect(front("phaseVII", s * 1.115, 2.245).mat).toBe("ditch");
      expect(front("phaseVII", s * 0.875, 2.125).mat).toBe("lampRed");
      // the cover's inner end is low, its outer end high
      expect(front("phaseVII", s * 0.7, 2.0).mat).toBe("alcShade");
      expect(front("phaseVII", s * 0.7, 2.35).mat).toBe("alcNavy");
      expect(front("phaseVII", s * 1.24, 2.4).mat).toBe("alcShade");
      expect(front("phaseVII", s * 1.3, 2.03).mat).toBe("alcNavy");
      expect(front("phaseVII", s * 1.25, 3.2).mat).toBe("alcRed");
    }
    // the lower skin bows forward in the middle and runs back to the corners
    expect(front("phaseVII", 0.5, 1.9).d).toBeLessThan(0.02);
    expect(front("phaseVII", 1.45, 1.9).d).toBeGreaterThan(0.38);
  });

  it("gives the SC-44 round lamps, the mask round its display and white only as a band beside the mask", () => {
    for (const s of [1, -1]) {
      expect(front("midwest", s * 1.223, 2.44).mat).toBe("ditch");
      expect(front("midwest", s * 1.08, 2.188).mat).toBe("lampRed");
      expect(front("midwest", s * 0.3, 2.33).mat).toBe("alcDisplay");
      expect(front("midwest", s * 0.8, 2.3).mat).toBe("alcMask");
      expect(front("midwest", s * 1.1, 3.6).mat).toBe("alcWhite");
      expect(front("midwest", s * 1.36, 3.2).mat).toBe("alcMidBlue");
      expect(front("midwest", 0.01 * s, 2.6).mat).toBe("alcMask");
    }
  });
});

describe("the Siemens Charger's sides", () => {
  it("has the cab window, the mirror, the door's pane and the crossed intake on both sides", () => {
    for (const livery of LIVERIES) for (const s of [1, -1]) {
      expect(flank(livery, s, 1.6, 3.1)).toBe("alcGlass");
      expect(flank(livery, s, 1.88, 3.1)).toBe("alcMirror");
      expect(flank(livery, s, 2.57, 3.1)).toBe("alcGlass");
      const body = livery === "phaseVII" ? "alcBlue" : "alcSilver";
      expect(flank(livery, s, 14.6, 2.67)).toBe(body);
      for (const [d, y] of [[14.6, 3.5], [14.6, 1.85], [13.6, 2.67], [15.6, 2.67]] as const) expect(flank(livery, s, d, y)).toMatch(/alcMesh|alcSlat/);
    }
  });

  it("keeps the tall screen and the filter window to the left side", () => {
    expect(flank("phaseVII", -1, 7.2, 3.2)).toMatch(/alcMesh|alcSlat/);
    expect(flank("phaseVII", 1, 7.2, 3.2)).toBe("alcNavy");
    expect(flank("phaseVII", -1, 16.3, 2.9)).toBe("alcMesh");
    expect(flank("phaseVII", 1, 17.2, 2.9)).toBe("alcBlue");
  });

  it("wears Phase VII's sweep and swoosh and Midwest's red line", () => {
    for (const s of [1, -1]) {
      for (const [d, y, mat] of [[8.0, 1.15, "alcRed"], [8.0, 1.24, "alcWhite"], [1.2, 2.6, "alcNavy"], [1.2, 3.08, "alcWhite"], [8.3, 1.9, "alcWhite"], [9.6, 1.9, "alcBlue"], [7.0, 1.8, "alcNavy"]] as const)
        expect(flank("phaseVII", s, d, y), `${d}, ${y}`).toBe(mat);
      for (const [d, y, mat] of [[10, 1.3, "alcGrey"], [10, 1.62, "alcRed"], [10, 2.2, "alcSilver"], [1.0, 2.6, "alcMidBlue"], [3.54, 2.632, "alcDot"], [21.08, 2.793, "alcDot"]] as const)
        expect(flank("midwest", s, d, y), `${d}, ${y}`).toBe(mat);
    }
  });

  it("stands on trucks with a spring either side of each round axle box", () => {
    for (const s of [1, -1]) for (const c of [4.377, 16.813]) for (const a of [-1.4935, 1.4935]) {
      for (const o of [-0.3, 0.3]) expect(look("phaseVII", 2, s, ALC_TIP - (c + a) + o, 0.73).at).toBeGreaterThan(1.15);
      expect(["alcPlate", "alcTruckLight", "alcTruck"]).toContain(flank("phaseVII", s, c + a, 0.6));
    }
  });
});

describe("the Siemens Charger's meshes", () => {
  it.each(LIVERIES)("%s keeps its budgets and lies flat on nothing", (livery) => {
    expect(siemensAlc42({ livery }).triangleCount()).toBeLessThanOrEqual(16_000);
    const low = siemensAlc42Lod({ livery });
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(GLB.get(livery)!)).toEqual([]);
    expect(findCoplanarOverlaps(low.toGlb("alc"))).toEqual([]);
    const z = TRIS.get(livery)!.flatMap((t) => t.p.map((p) => p[2]));
    expect(Math.max(...z) + Math.min(...z)).toBeCloseTo(0, 6);
  });
});
