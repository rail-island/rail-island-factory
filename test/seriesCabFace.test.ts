import { describe, it, expect } from "vitest";
import { DE_UNITS, VT98 } from "../generator/deUnits.ts";
import { DE1, MAT46, NL_UNITS } from "../generator/nlUnits.ts";
import { FR_UNITS, MI09, X3800 } from "../generator/frUnits.ts";
import { DELHI_METRO, IN_UNITS } from "../generator/inUnits.ts";
import { ES_UNITS, TALGO_III } from "../generator/esUnits.ts";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import type { ProceduralDesign } from "../generator/design.ts";
import { buildSeries, seriesParams, type ShinkansenSeries } from "../generator/shinkansen.ts";

// the series kit's cab faces (generator/seriesCab.ts, docs/models/shinkansen.md) on the
// units that had the generic short nose with the windscreens on its crown
// rake: how far the face's top at the panes may stand behind its foot (default 0.5 m, an upright face)
const CASES: Array<{ design: ProceduralDesign; series: ShinkansenSeries; panes: number; single: boolean; rake?: number }> = [
  // the VT 98: two big front windows and the two corner windows wrapping round the corners
  { design: DE_UNITS.find((d) => d.id === "proc-vehicle-db-vt98")!, series: VT98, panes: 4, single: true },
  // the Mat '46: the centre pane; the panes beside it are painted fields (their pillars lean), the corner ones painted round onto the cab sides
  { design: NL_UNITS.find((d) => d.id === "proc-vehicle-ns-mat46")!, series: MAT46, panes: 0, single: false },
  // the DE-I: the same face at both ends, its panes laid on the skin by the face's own fittings
  { design: NL_UNITS.find((d) => d.id === "proc-vehicle-ns-de1")!, series: DE1, panes: 0, single: true },
  { design: FR_UNITS.find((d) => d.id === "proc-vehicle-sncf-x3800")!, series: X3800, panes: 4, single: true },
  { design: FR_UNITS.find((d) => d.id === "proc-vehicle-ratp-mi09")!, series: MI09, panes: 1, single: false, rake: 0.75 },
  { design: IN_UNITS.find((d) => d.id === "proc-vehicle-dmrc-rs1")!, series: DELHI_METRO, panes: 4, single: false },
  // the Talgo III's tail car: no windscreen at all
  { design: ES_UNITS.find((d) => d.id === "proc-vehicle-talgo-iii")!, series: TALGO_III, panes: 0, single: false },
];

function points(d: ProceduralDesign) {
  const m = d.build({});
  const glb = m.toGlb("test");
  const { json, bin } = parseGlb(glb);
  return { m, glb, pts: collectTriangles(json, bin).flatMap((t) => t.p) };
}

function ids(d: ProceduralDesign): string[] {
  const out: string[] = [];
  const walk = (n: any) => { out.push(n.id); for (const k of n.children ?? []) walk(k); };
  walk(d.build({}).sourceTree(d.id, d.title).root);
  return out;
}

describe("series cab faces", () => {
  for (const c of CASES) {
    it(`${c.design.id}: a cab face with its panes in place of the crown windscreen, no coplanar faces`, () => {
      const tree = ids(c.design);
      const ends = c.single ? ["cab-face", "rear-cab-face"] : ["cab-face"];
      for (const e of ends) expect(tree.filter((id) => new RegExp(`(^|/)${e}/skin/pane-\\d+$`).test(id)), e).toHaveLength(c.panes);
      expect(tree.some((id) => /(^|\/)windscreen(\/|$)/.test(id))).toBe(false);
      const { glb } = points(c.design);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    });

    it(`${c.design.id}: the face stands at the car's end, upright at the windscreens (not a hood behind a low tip)`, () => {
      const { pts } = points(c.design);
      const s = c.series;
      const maxX = Math.max(...pts.map((p) => p[0]!));
      const front = (y0: number, y1: number) => Math.max(...pts.filter((p) => p[1]! >= y0 && p[1]! <= y1 && Math.abs(p[2]!) < 0.9).map((p) => p[0]!));
      // the coupling plane lies the buffers' or the coupler's reach ahead of the face; the face's top at the panes stays within 0.5 m of its foot
      // above a buffer beam
      const foot = front(Math.max(s.A + 0.2, 1.35), s.A + 0.8);
      const top = s.cabFace!.panes.length ? Math.max(...s.cabFace!.panes.map((p) => p.y[1])) : 2.6;
      expect(foot - front(top - 0.3, top)).toBeLessThan(c.rake ?? 0.5);
      expect(maxX - foot).toBeLessThan(0.9);
    });
  }

  it("draws a single railcar's face at the front only, the rear end square (cabFaceFrontOnly)", () => {
    // no design uses the option since the DE-I got its second cab: the DE-I without its own fittings stands in
    const s: ShinkansenSeries = { ...DE1, cabFaceFrontOnly: true, fittings: () => {} };
    const m = buildSeries(s, seriesParams(s));
    const tree: string[] = [];
    const walk = (n: any) => { tree.push(n.id); for (const k of n.children ?? []) walk(k); };
    walk(m.sourceTree("x", "x").root);
    expect(tree.some((id) => /(^|\/)rear-cab-face(\/|$)/.test(id))).toBe(false);
    const { json, bin } = parseGlb(m.toGlb("test"));
    const pts = collectTriangles(json, bin).flatMap((t) => t.p);
    // the rear end wall upright: as far back at the waist as under the roof
    const back = (y0: number, y1: number) => Math.min(...pts.filter((p) => p[1]! >= y0 && p[1]! <= y1 && Math.abs(p[2]!) > 0.8).map((p) => p[0]!));
    expect(Math.abs(back(1.0, 1.7) - back(2.4, 3.1))).toBeLessThan(0.02);
  });

  it("sets the Picasso's driver in a turret on the roof, off to one side, in the full and the distant model", () => {
    const d = FR_UNITS.find((x) => x.id === "proc-vehicle-sncf-x3800")!;
    const { pts } = points(d);
    const top = Math.max(...pts.map((p) => p[1]!));
    expect(top).toBeGreaterThan(X3800.C + 0.5);
    // the turret's own box (the radiator housing ahead of it stands on the other side of the crown)
    const root = d.build({}).sourceTree(d.id, d.title).root;
    let box: { min: number[]; max: number[] } | undefined;
    const walk = (n: any) => { if (!box && /(^|\/)turret$/.test(n.id) && n.min && n.max) box = n; for (const k of n.children ?? []) walk(k); };
    walk(root);
    expect(box).toBeDefined();
    // off to one side: all of it on the right of the roof's middle (its left face on it), reaching well out
    expect(box!.min[2]!).toBeGreaterThan(-0.02);
    expect(box!.max[2]!).toBeGreaterThan(1.0);
    expect(box!.max[1]!).toBeGreaterThan(X3800.C + 0.5);
    // near the front end: within 5 m of the front's tip (1.6 - 4.1 m behind it at its foot)
    expect(box!.min[0]!).toBeGreaterThan(Math.max(...pts.map((p) => p[0]!)) - 5);
    expect(ids(d).filter((id) => /turret\/(front|rear)-windscreen$/.test(id))).toHaveLength(2);
    const lod = d.buildLod({}).toGlb("lod");
    const { json, bin } = parseGlb(lod);
    expect(Math.max(...collectTriangles(json, bin).flatMap((t) => t.p).map((p) => p[1]!))).toBeGreaterThan(X3800.C + 0.5);
  });

  it("flutes the Talgo III's stainless sides below and above the red band and ribs its roof", () => {
    const d = ES_UNITS.find((x) => x.id === "proc-vehicle-talgo-iii")!;
    const tree = ids(d);
    for (const side of ["right-side", "left-side"]) expect(tree.filter((id) => new RegExp(`^body/${side}/fluting`).test(id)).length, side).toBeGreaterThan(0);
    expect(tree.some((id) => /(^|\/)roof-ribs$/.test(id))).toBe(true);
    // ribs in both bands: some fluting scopes low on the stainless skirt, some over the windows
    const tri = d.build({}).sourceTree(d.id, d.title).root;
    const ys: number[] = [];
    const walk = (n: any) => { if (/^body\/right-side\/fluting/.test(n.id) && n.min && n.max) ys.push(n.min[1], n.max[1]); for (const k of n.children ?? []) walk(k); };
    walk(tri);
    expect(Math.min(...ys)).toBeLessThan(1.1);
    expect(Math.max(...ys)).toBeGreaterThan(2.8);
  });

  it("curves the Picasso's turret windscreens over its rounded top and louvres its engine room", () => {
    const d = FR_UNITS.find((x) => x.id === "proc-vehicle-sncf-x3800")!;
    const root = d.build({}).sourceTree(d.id, d.title).root;
    let screenTop = 0;
    const walk = (n: any) => { if (/turret\/front-windscreen$/.test(n.id)) screenTop = n.max[1]; for (const k of n.children ?? []) walk(k); };
    walk(root);
    // arched: up past the upright part into the top's rounded corners (0.45 m across, the turret's top 3.95 m)
    expect(screenTop).toBeGreaterThan(3.95 - 0.45 + 0.1);
    // the engine room's louvred side window and the louvres on the end
    expect(ids(d)).toContain("window-bars");
    expect(ids(d)).toContain("side-panels");
  });

  it("hangs a single axle's horn guides up into the body: no gap over the wheels", () => {
    for (const c of CASES.filter((x) => x.series.wheelbase === 0)) {
      const { m, pts } = points(c.design);
      for (const sp of m.rig!.supports!) {
        const near = pts.filter((p) => Math.abs(p[0]! - sp.x) < 0.35 && Math.abs(p[2]!) >= 0.9 && Math.abs(p[2]!) <= 1.06);
        expect(Math.max(...near.map((p) => p[1]!)), `${c.design.id} at ${sp.x}`).toBeGreaterThanOrEqual(c.series.A);
      }
    }
  });
});

// drawCabFace records a face's skin once and replays it into later builds with the same face,
// end and paint (generator/seriesCab.ts, SKINS): a replayed build must be byte-identical to one
// that works the face out afresh (a copy of the face spec misses the cache).
describe("cab face skin replay", () => {
  it("builds the same bytes from a replayed skin as from a fresh one", async () => {
    const { E6, N700S, buildSeries, seriesParams } = await import("../generator/shinkansen.ts");
    for (const s of [E6, N700S]) {
      const params = seriesParams(s);
      for (const v of [{ unit: "endCar" }, { unit: "train", cars: "3" }] as Array<Record<string, string>>) {
        const first = buildSeries(s, params, v).toGlb("replay");
        const again = buildSeries(s, params, v).toGlb("replay");
        const fresh = buildSeries({ ...s, cabFace: { ...s.cabFace! } }, params, v).toGlb("replay");
        expect(Buffer.from(again).equals(Buffer.from(first))).toBe(true);
        expect(Buffer.from(fresh).equals(Buffer.from(first))).toBe(true);
      }
    }
  });

  // A host building design after design in one process (the game's asset build) empties
  // the caches once a design is done; held to the end, every bundle's ran it out of memory.
  it("releaseCaches empties the skin and scan caches, and a rebuild draws the same bytes", async () => {
    const { E6, buildSeries, seriesParams } = await import("../generator/shinkansen.ts");
    const { cachedEntries, releaseCaches } = await import("../generator/buildCaches.ts");
    const params = seriesParams(E6);
    const v = { unit: "train", cars: "3" };
    const first = buildSeries(E6, params, v).toGlb("release");
    expect(cachedEntries()).toBeGreaterThan(0);
    releaseCaches();
    expect(cachedEntries()).toBe(0);
    const again = buildSeries(E6, params, v).toGlb("release");
    expect(Buffer.from(again).equals(Buffer.from(first))).toBe(true);
  });
});
