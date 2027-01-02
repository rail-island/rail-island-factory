// What makes the Chicago 'L' 5000-series itself (generator/cta5000.ts, cta5000Body.ts, cta5000Ends.ts, cta5000Under.ts;
// docs/models/us-transit.md), as the photographs in assets/cta-5000/ show it: the pale bonnet on the darker steel, its
// swept panels and rolled edge, the door deep in its recess, the broad round-cornered windscreens, the sunk lamps.
import { describe, expect, it } from "vitest";
import { readTriangles } from "../generator/renderGlbThumb";
import { cta5000, CTA_DOOR, CTA_LENGTH, CTA_NUMBER, CTA_WINDOW } from "../generator/cta5000";
import { CTA_CAP, CTA_CROWN, CTA_GAP, CTA_PAL, CTA_SIDE, ctaX } from "../generator/cta5000Body";
import { CREASE, CTA_LAMPS, CTA_RECESS, CTA_SCREEN, CTA_SIGN, SWEEP } from "../generator/cta5000Ends";
import { CTA_TRUCK_D } from "../generator/cta5000Under";

const tris = readTriangles(cta5000().toGlb("c"));
const WALL = CTA_LENGTH / 2 - CTA_GAP;
const points = (mat: string) => tris.filter((t) => t.material === mat).flatMap((t) => t.p);
const face = (mat: string) => points(mat).filter((p) => p[0] > WALL - CTA_CAP - 0.01);
const span = (ps: readonly (readonly number[])[], k: number): [number, number] => [Math.min(...ps.map((p) => p[k]!)), Math.max(...ps.map((p) => p[k]!))];
const luma = (hex: string) => parseInt(hex.slice(3, 5), 16);

describe("the Chicago 5000-series", () => {
  it("paints the bonnet paler than the brushed steel behind it", () => {
    expect(luma(CTA_PAL.bonnet.color) - luma(CTA_PAL.ss.color)).toBeGreaterThan(40);
    // the bonnet is on the front only, back to its joint with the steel
    const [x0] = span(points("bonnet"), 0);
    expect(x0).toBeCloseTo(WALL - CTA_CAP, 2);
  });

  it("sets the end door deep in a recess with a round head, the gate posts out in front of it", () => {
    const door = face("ssLeaf").filter((p) => Math.abs(p[2]) < CTA_RECESS.inner + 0.01 && p[1] > 1.2);
    expect(span(door, 0)[1]).toBeLessThan(WALL - 0.24);
    expect(span(door, 2)[1]).toBeCloseTo(CTA_RECESS.inner, 2);
    const walls = face("bonnetShade").filter((p) => Math.abs(p[2]) <= CTA_RECESS.half && p[1] < CTA_RECESS.head && p[0] < WALL - 0.03);
    expect(span(walls, 0)[1] - span(walls, 0)[0]).toBeGreaterThan(0.18);
    // four chains between the posts
    const chains = points("chain");
    expect(span(chains, 0)[0]).toBeGreaterThan(WALL);
    expect(span(chains, 2)[0]).toBeLessThan(-0.3);
    expect(span(chains, 2)[1]).toBeGreaterThan(0.3);
  });

  it("gives both windscreens the same broad pane, its sill at the cab window's and its head over the door's", () => {
    const pane = face("cabGlass").filter((p) => p[0] > WALL - 0.2);
    for (const s of [1, -1]) {
      const [z0, z1] = span(pane.filter((p) => s * p[2] > 0.3).map((p) => [0, 0, s * p[2]]), 2);
      expect(z1 - z0).toBeGreaterThan(0.6);
      expect(z0).toBeCloseTo(CTA_SCREEN.v[0] + 0.03, 1);
    }
    expect(span(pane.filter((p) => Math.abs(p[2]) > 0.3), 1)[1]).toBeCloseTo(CTA_SCREEN.y[1] - 0.03, 1);
  });

  it("sweeps the panels back from a crease and rolls the edge over into the side and the roof", () => {
    const at = (v: number) => span(face("bonnet").filter((p) => Math.abs(Math.abs(p[2]) - v) < 0.012), 0)[1];
    expect(at(CREASE)).toBeCloseTo(WALL, 2);
    expect(WALL - at(1.215)).toBeCloseTo(SWEEP * (1.215 - CREASE), 1);
    // a few steps round the edge on every side: nothing square is left in the head-on outline's depth
    const roll = new Set(face("bonnet").filter((p) => Math.abs(p[2]) < 0.02 && p[1] > 3.55).map((p) => p[0].toFixed(3)));
    expect(roll.size).toBeGreaterThanOrEqual(5);
  });

  it("sinks two lamps and four markers a side in bowls, red outermost", () => {
    for (const s of [1, -1]) {
      const near = (mat: string, v: number, y: number, r: number) => face(mat).filter((p) => Math.hypot(s * p[2] - v, p[1] - y) < r);
      for (const [mat, v] of [["lampHead", CTA_LAMPS.head], ["lampRed", CTA_LAMPS.tail]] as const) {
        const lens = near(mat, v, CTA_LAMPS.y, 0.1);
        expect(lens.length, `${mat} ${s}`).toBeGreaterThan(0);
        const panel = WALL - SWEEP * (v - CREASE);
        expect(panel - span(lens, 0)[1]).toBeGreaterThan(0.03);
      }
      (["ctaClear", "ctaMarkerBlue", "ctaAmber", "lampRed"] as const).forEach((mat, i) => expect(near(mat, CTA_LAMPS.marker[i]!, CTA_LAMPS.markerY, 0.06).length, `${mat} ${s}`).toBeGreaterThan(0));
    }
  });

  it("lights the red destination sign over the door and in the middle window of each side", () => {
    const sign = face("ctaSign");
    expect(span(sign, 1)[0]).toBeGreaterThan(CTA_SIGN.y[0]);
    expect(span(sign, 1)[1]).toBeLessThan(CTA_SIGN.y[1]);
    for (const s of [1, -1]) expect(points("ctaSign").some((p) => s * p[2] > 1.38 && Math.abs(p[0]) < 0.3)).toBe(true);
    expect(CTA_NUMBER).toBe("5636");
  });

  it("turns the one side's windows end for end on the other: a framed one behind the left cab window, a bare one and a grille behind the right", () => {
    const has = (mat: string, s: number, d0: number, d1: number) => tris.some((t) => t.material === mat && t.p.every((p) => s * p[2] > 1.38 && p[1] > 1.9 && p[1] < 3.1 && p[0] < ctaX(d0) && p[0] > ctaX(d1)));
    const L = CTA_LENGTH - 2 * CTA_GAP;
    for (const [s, near] of [[-1, true], [1, false]] as const) {
      expect(has("ssBright", s, 1.2, 2.1), `front ${s}`).toBe(near);
      expect(has("ssBright", s, L - 2.1, L - 1.2), `rear ${s}`).toBe(!near);
      expect(has("louvre", s, 2.1, 2.4)).toBe(!near);
      expect(has("louvre", s, L - 2.4, L - 2.1)).toBe(near);
    }
    expect(CTA_WINDOW.middle.c).toHaveLength(3);
  });

  it("bulges the side to its widest line at the belt, in the doors too", () => {
    const half = (mat: string, y: number) => span(points(mat).filter((p) => Math.abs(p[1] - y) < 0.02), 2)[1];
    expect(half("ss", 1.95)).toBeGreaterThan(half("ss", 1.1) + 0.08);
    expect(half("ssLeaf", 1.95)).toBeGreaterThan(half("ssLeaf", CTA_DOOR.y[0]) + 0.08);
    expect(CTA_SIDE[4]![0] * 2).toBeCloseTo(2.845, 2);
  });

  it("shows the whole wheel: 28 in wheels 6 ft 6 in apart, the trucks 33 ft 8 in", () => {
    expect(CTA_TRUCK_D[1]! - CTA_TRUCK_D[0]!).toBeCloseTo(10.262, 3);
    const steel = points("steel").filter((p) => p[0] > 0 && Math.abs(Math.abs(p[2]) - 0.8) < 0.01);
    const [x0, x1] = span(steel, 0);
    expect(x1 - x0).toBeCloseTo(1.981 + 0.711, 1);
    // nothing in front of them but the shoe beam between
    const over = tris.filter((t) => t.p.every((p) => Math.abs(p[2]) > 0.87 && p[1] < 0.6 && Math.abs(Math.abs(p[0] - ctaX(CTA_TRUCK_D[0]!)) - 0.9906) < 0.25));
    expect(over).toHaveLength(0);
  });

  it("carries nothing on its roof but the ribs and the aerial", () => {
    const high = tris.filter((t) => t.p.some((p) => p[1] > CTA_CROWN + 0.02));
    expect(high).toHaveLength(0);
  });
});
