// The horse trams and the San Francisco cable car keep what makes them recognisable
// (docs/models/recognisable-trams.md).
import { describe, expect, it } from "vitest";
import { ANIMAL_TRAMS } from "../generator/animalTrams";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { readTriangles } from "../generator/renderGlbThumb";
import { cableCar } from "../generator/usFreight";

type P = readonly [number, number, number] | readonly number[];

const car = (name: string) => ANIMAL_TRAMS.find((d) => d.id.endsWith(name))!.build({ team: "none" });
/** The outermost x of what stands between two heights, within `dz` of `z`. */
const front = (tris: ReadonlyArray<{ p: readonly P[] }>, z: number, dz: number, y0: number, y1: number): number =>
  Math.max(...tris.flatMap((t) => t.p).filter((q) => q[1]! > y0 && q[1]! < y1 && Math.abs(q[2]! - z) < dz).map((q) => q[0]!));

describe.each([["bobtail", 0.1], ["closed", 0.05], ["double-deck", 0.1]] as const)("the %s horsecar", (name, bow) => {
  const glb = car(name).toGlb(name);
  it("has a dash bowed in plan, its corners round, and no faces on faces", () => {
    const tris = readTriangles(glb);
    expect(front(tris, 0, 0.3, 1.1, 1.45) - front(tris, 0.95, 0.06, 1.1, 1.45)).toBeGreaterThan(bow);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
  });
});

it("the toastrack's canopy ends in round corners over its flat dash", () => {
  const glb = car("toastrack").toGlb("toastrack");
  const tris = readTriangles(glb);
  expect(front(tris, 0, 0.3, 2.4, 2.6) - front(tris, 1.08, 0.03, 2.4, 2.6)).toBeGreaterThan(0.2);
  expect(findCoplanarOverlaps(glb)).toEqual([]);
});

it.each(["powell", "california"])("the cable car (%s) is bowed in three flats at the dash and without faces on faces", (livery) => {
  const glb = cableCar({ livery }).toGlb("cable");
  const tris = readTriangles(glb);
  expect(front(tris, 0, 0.45, 1.29, 1.6) - front(tris, 1.2, 0.05, 1.29, 1.6)).toBeGreaterThan(0.1);
  expect(findCoplanarOverlaps(glb)).toEqual([]);
});
