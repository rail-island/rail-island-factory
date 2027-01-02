// What makes the New York subway's R160 itself (generator/nycR160.ts, nycR160Ends.ts, nycR160Under.ts;
// docs/models/us-transit.md), as the photographs in assets/nyc-r160/ show it: the white face with its black fields,
// the route sign flush in the black arch, the framed windscreen, the lamps sunk in their rings, the off-centre door.
import { describe, expect, it } from "vitest";
import { readTriangles } from "../generator/renderGlbThumb";
import { nycR160, R160_DOOR, R160_LENGTH, R160_NUMBER } from "../generator/nycR160";
import { CAP, R160_CROWN, R160_GAP, R160_PAL } from "../generator/nycR160Body";
import { CAB_LAMPS, CAB_SCREEN, ROUTE_SIGN } from "../generator/nycR160Ends";

const tris = { cabCar: readTriangles(nycR160({ unit: "cabCar" }).toGlb("c")), trailer: readTriangles(nycR160({ unit: "trailer" }).toGlb("t")) };
type Tris = (typeof tris)["cabCar"];
const UNITS = ["cabCar", "trailer"] as const;
const WALL = R160_LENGTH / 2 - R160_GAP;
const points = (ts: Tris, mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);
const face = (mat: string) => points(tris.cabCar, mat).filter((p) => p[0] > WALL - 0.15);
const span = (ps: readonly (readonly number[])[], k: number): [number, number] => [Math.min(...ps.map((p) => p[k]!)), Math.max(...ps.map((p) => p[k]!))];

describe("the New York R160", () => {
  it("carries the route sign flush in the black arch, under the roof line", () => {
    const sign = face("display"), rim = face("r160Bezel"), ring = face("routeRed");
    for (const ps of [sign, rim, ring]) {
      expect(ps.length).toBeGreaterThan(0);
      expect(span(ps, 0)[1]).toBeLessThan(WALL + 0.03);
      expect(span(ps, 1)[1]).toBeLessThan(R160_CROWN - 0.05);
    }
    expect(span(rim, 1)).toEqual([expect.closeTo(ROUTE_SIGN.y[0], 2), expect.closeTo(ROUTE_SIGN.y[1], 2)]);
    // black all round it
    const arch = face("mask").filter((p) => p[1] > 3.1);
    expect(span(arch, 2)[0]).toBeLessThan(-1.2);
    expect(span(arch, 2)[1]).toBeGreaterThan(1.2);
    for (const unit of UNITS) expect(span(tris[unit].flatMap((t) => t.p), 1)[1]).toBeLessThan(R160_CROWN + 0.03);
  });

  it("frames the operator's windscreen in rubber with a bright edge, on the right of the door only", () => {
    const pane = face("r160Pane").filter((p) => p[0] > WALL);
    expect(span(pane, 2)[0]).toBeGreaterThan(CAB_SCREEN[0]![0]);
    expect(span(pane, 2)[1]).toBeLessThan(CAB_SCREEN[1]![0]);
    const inside = (mat: string) => span(face(mat).filter((p) => p[0] > WALL + 0.02 && p[2] > 0.58 && p[2] < 1.35 && p[1] > 2.0 && p[1] < 3.06), 2);
    // gasket, bright edge, pane, each inside the one before
    expect(inside("r160Gasket")[0]).toBeLessThan(inside("ssBright")[0] - 0.02);
    expect(inside("ssBright")[0]).toBeLessThan(span(pane, 2)[0] - 0.01);
    expect(R160_PAL.r160Pane.glass).toBe(true);
  });

  it("sinks the two lamps of each side in bright rings, the marker outside and higher than the headlamp", () => {
    for (const [mat, at] of [["lampHead", CAB_LAMPS.head], ["r160Marker", CAB_LAMPS.marker]] as const)
      for (const [v, y] of at) {
        const near = (m: string, r: number) => face(m).filter((p) => Math.hypot(p[2] - v, p[1] - y) < r);
        const lens = near(mat, 0.1), ring = near("ssBright", 0.13);
        expect(lens.length, `${mat} ${v}`).toBeGreaterThan(0);
        expect(span(ring, 0)[1] - span(lens, 0)[1]).toBeGreaterThan(0.02);
      }
    expect(CAB_LAMPS.marker[0]![1]).toBeGreaterThan(CAB_LAMPS.head[0]![1]);
  });

  it("sets the storm door deep in the end, a little to the right of the middle, its three chains across it", () => {
    const glass = face("cabGlass");
    expect(span(glass, 0)[1]).toBeLessThan(WALL - 0.07);
    const [a, b] = span(glass, 2);
    expect((a + b) / 2).toBeGreaterThan(0.01);
    const chains = face("chain").filter((p) => p[1] > 1.1);
    expect(span(chains, 2)[0]).toBeLessThan(-0.3);
    expect(span(chains, 2)[1]).toBeGreaterThan(0.3);
  });

  it("keeps the door frames in the steel of the side", () => {
    for (const unit of UNITS) {
      const ts = tris[unit].filter((t) => t.p.every((p) => Math.abs(p[2]) > 1.4 && p[1] > 0.95 && p[1] < 3.17));
      for (const c of R160_DOOR.c) {
        const mats = new Set(ts.filter((t) => t.p.some((p) => Math.abs(Math.abs(p[0] - c) - R160_DOOR.half - R160_DOOR.frame / 2) < 0.065)).map((t) => t.material));
        expect(mats.has("ssFrame"), `${unit} ${c} ${[...mats]}`).toBe(true);
        for (const warm of ["barrier", "r160Crate", "ctaFrame"]) expect(mats.has(warm)).toBe(false);
      }
    }
  });

  it("folds the side at the belt, the widest line of the car", () => {
    const half = (y: number) => span(points(tris.trailer, "ss").filter((p) => Math.abs(p[1] - y) < 0.06), 2)[1];
    expect(half(1.9)).toBeGreaterThan(half(3.2) + 0.05);
    expect(half(1.9)).toBeGreaterThan(half(1.0) + 0.02);
  });

  it("lights the destination sign in the window at the reader's left on either side, the flag beside it", () => {
    for (const unit of UNITS)
      for (const s of [1, -1]) {
        const led = points(tris[unit], "led").filter((p) => s * p[2] > 1.3), blue = points(tris[unit], "flagBlue").filter((p) => s * p[2] > 1.3), red = points(tris[unit], "flagRed").filter((p) => s * p[2] > 1.3);
        // the reader's left is the front on the left side, the rear on the right side
        for (const [x0, x1] of [span(led, 0), span(blue, 0)]) expect(Math.sign(x0) === -s && Math.sign(x1) === -s, `${unit} ${s}`).toBe(true);
        const mid = (ps: readonly (readonly number[])[]) => (span(ps, 0)[0] + span(ps, 0)[1]) / 2;
        expect(-s * (mid(blue) - mid(red)), "stars at the left").toBeGreaterThan(0.1);
      }
  });

  it("numbers the two cars as the neighbours on the photograph", () => {
    expect(R160_NUMBER).toEqual({ cabCar: "9183", trailer: "9184" });
  });

  it("stands on 34 in wheels at a 7 ft wheelbase", () => {
    for (const unit of UNITS) {
      const steel = points(tris[unit], "steel").filter((p) => p[0] > 0 && Math.abs(Math.abs(p[2]) - 0.8) < 0.01);
      const [x0, x1] = span(steel, 0);
      expect(x1 - x0).toBeCloseTo(2.134 + 0.864, 1);
      expect(span(steel, 1)[1]).toBeCloseTo(0.86, 1);
    }
  });

  it("rolls each end over into the side and the roof, and hangs barriers only between cars", () => {
    for (const unit of UNITS)
      for (const e of [1, -1]) {
        const cab = unit === "cabCar" && e > 0, mat = cab ? "r160Cab" : "r160End";
        const ps = points(tris[unit], mat).filter((p) => e * p[0] > WALL - CAP - 0.01);
        expect(span(ps.map((p) => [e * p[0]]), 0)[0]).toBeCloseTo(WALL - CAP, 2);
        expect(points(tris[unit], "barrier").some((p) => e * p[0] > WALL && p[1] > 1)).toBe(!cab);
      }
  });
});
