// What tells the JNR DD51 from the other centre-cab diesels (docs/models/jnr-locos.md), held to the
// figures measured from its photographs (assets/jnr-dd51/SOURCES.md).

import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { buildDd51, DD51_LIVERIES } from "../generator/jnrDd51";

const tris = (livery: string): Tri[] => {
  const { json, bin } = parseGlb(buildDd51(DD51_LIVERIES[livery]!).toGlb("t") as never);
  return collectTriangles(json, bin);
};
const points = (ts: Tri[], mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);
const span = (v: number[]): [number, number] => [Math.min(...v), Math.max(...v)];
/** Relative luminance of a #rrggbb colour. */
const light = (hex: string): number => [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0) / 765;

describe.each(["jnr", "hokutosei"])("the DD51 in %s", (livery) => {
  const l = DD51_LIVERIES[livery]!;
  const ts = tris(livery);

  it("sinks its headlights into square housings behind the hood's face, beside the number", () => {
    const lamps = points(ts, "lampHead");
    // the face stands at 8.35 m, 8.28 m at the housings' outer edge; the lamps lie behind both
    expect(Math.max(...lamps.map((p) => Math.abs(p[0]!)))).toBeLessThan(8.28);
    const z = span(lamps.map((p) => Math.abs(p[2]!)));
    expect(z[0]).toBeGreaterThan(0.55);
    expect(z[1]).toBeLessThan(0.76);
    const number = points(ts, l.numberMat).filter((p) => p[0]! > 8.3);
    expect(Math.max(...number.map((p) => Math.abs(p[2]!)))).toBeLessThan(0.45);
    expect(span(number.map((p) => p[1]!))[0]).toBeGreaterThan(2.62);
  });

  it("looks over the hood through windscreens that reach down to its roof", () => {
    const y = span(ts.filter((t) => t.material === "glass" && t.p.every((p) => Math.abs(p[0]! - 2.068) < 0.01)).flatMap((t) => t.p).map((p) => p[1]!));
    expect(y[0]).toBeLessThan(3.02);
    expect(y[1] - y[0]).toBeGreaterThan(0.4);
  });

  it("keeps the line clear of a darker top", () => {
    const colour = (mat: string): string => l.palette[mat]!.color;
    expect(light(colour(l.line)) - light(colour(l.roof))).toBeGreaterThan(0.3);
  });

  it("carries a deep beam, a plough down to the rails and boxes under the running board", () => {
    const beam = points(ts, l.beam).filter((p) => p[0]! > 8.5 && p[0]! < 8.6).map((p) => p[1]!);
    expect(span(beam)[1] - span(beam)[0]).toBeGreaterThan(0.55);
    expect(Math.min(...points(ts, "ddPlough").map((p) => p[1]!))).toBeLessThan(0.15);
    const tank = points(ts, "ddTank").filter((p) => p[0]! > 1.7 && p[0]! < 3.3);
    expect(Math.min(...tank.map((p) => p[1]!))).toBeLessThan(0.25);
    expect(Math.max(...tank.map((p) => Math.abs(p[2]!)))).toBeGreaterThan(1.25);
  });

  it("is the same seen from either end: every part has its twin turned by 180 degrees", () => {
    const key = (p: readonly number[], s: number): string => p.map((v, i) => Math.round((i === 1 ? v : s * v) * 200) / 200 + 0).join();
    for (const mat of ["lampHead", "lampRed", l.doorRail, "glass"]) {
      const pts = points(ts, mat), here = new Set(pts.map((p) => key(p, 1)));
      const lost = pts.filter((p) => !here.has(key(p, -1)));
      expect(lost.length / pts.length).toBeLessThan(0.05);
    }
  });
});

it("gives each livery its own locomotive: 842's bright duct and lamp bracket, 1093's clear-view discs and headboard", () => {
  const { jnr, hokutosei } = DD51_LIVERIES;
  expect([jnr!.number, hokutosei!.number]).toEqual(["DD51 842", "DD51 1093"]);
  expect([jnr!.duct, jnr!.marker, jnr!.clearView, jnr!.headboard]).toEqual([true, true, false, undefined]);
  expect([hokutosei!.duct, hokutosei!.clearView, hokutosei!.ventilators]).toEqual([false, true, true]);
  expect(hokutosei!.headboard).toBeDefined();
});
