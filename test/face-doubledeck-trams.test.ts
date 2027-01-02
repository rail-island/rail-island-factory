// What tells the Blackpool Balloon and the Hong Kong tram apart from the kit's other trams
// (docs/models/recognisable-trams.md).

import { describe, expect, it } from "vitest";
import { DESIGNS, toGlb } from "../generator/generate";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { hongKongTramSpec } from "../generator/worldTramsWorld";
import { blackpoolBalloonSpec } from "../generator/worldTramsEurope";
import { checkSpec } from "../generator/worldTramKit";
import { streetBudgetOf } from "../generator/triangleBudget";

describe.each([
  ["proc-vehicle-blackpool-balloon", blackpoolBalloonSpec, ["corner glasses", "canopy", "roof windows", "coupler slot"]],
  ["proc-vehicle-hong-kong-tram", hongKongTramSpec, ["route box", "hood", "gates", "lifeguard", "trolley pole"]],
] as const)("%s", (id, spec, parts) => {
  it("has its own faces over both decks and its own parts, within budget and without overlaps", () => {
    const m = DESIGNS.get(id)!.build();
    expect(checkSpec(spec())).toEqual([]);
    expect(spec().faces?.front).toBeDefined();
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(findCoplanarOverlaps(toGlb(id, m))).toEqual([]);
    const tree = JSON.stringify(m.sourceTree(id, id));
    for (const part of parts) expect(tree).toContain(`"${part}"`);
  });

  it("keeps the distant model within its budget", () => {
    expect(DESIGNS.get(id)!.buildLod().triangleCount()).toBeLessThanOrEqual(100);
  });
});

it("gives each side of the Balloon three windows and a blind panel right of the door, four left of it", () => {
  const { sideWindows, doors } = blackpoolBalloonSpec();
  const [a, b] = doors[0]!;
  for (const side of [1, -1] as const) {
    // the outermost window each way lies in the end's face
    const low = sideWindows!(side).filter((w) => w.y[0] < 2 && !w.mat);
    const [ahead, behind] = [low.filter((w) => w.u[1] <= a).length, low.filter((w) => w.u[0] >= b).length];
    expect(side > 0 ? [ahead, behind] : [behind, ahead]).toEqual([2, 3]);
    expect(sideWindows!(side).filter((w) => w.y[0] > 3)).toHaveLength(8);
  }
});

it("changes only the colours of the Hong Kong tram's boards with its livery", () => {
  const [a, b] = ["classic", "advertising"].map((livery) => hongKongTramSpec({ livery }).colors);
  expect(Object.keys(a!)).toEqual(Object.keys(b!));
  expect(Object.keys(a!).filter((k) => a![k] !== b![k])).toEqual(["boardSide", "boardFoot", "boardFront", "boardDash"]);
});
