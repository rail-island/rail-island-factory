import { describe, expect, it } from 'vitest';
import { ALL_VEHICLES, DESIGNS } from '../generator/generate';
import { checkedBySuites, outsideFleetSample, variantsUnderTest } from './catalogCache';
import { previewKey } from '../src/catalogQuery';
import { glbStats } from '../generator/glbStats';
import { buildLodModel } from '../generator/lodModel';
import { collectTriangles, parseGlb } from '../generator/glbTriangles';

describe('low detail exports', () => {
  // Every design's standalone LOD and its sampled variants' LODs: the catalog
  // sweep (test/catalogSweep.ts).
  it('keeps the Eiffel Tower continuous from its piers to the antenna', () => {
    const d = DESIGNS.get('proc-building-tower-eiffel')!;
    const m = d.buildLod();
    const stats = glbStats(m.toGlb('test'));
    expect(m.triangleCount()).toBeLessThanOrEqual(500);
    expect(stats.min[1]).toBe(0);
    expect(stats.max[1]).toBe(330);
  });
  it('separates preview identities while preserving the existing full-detail keys', () => {
    expect(previewKey('model',{},false)).toBe(previewKey('model',{}));
    expect(previewKey('model',{},true)).not.toBe(previewKey('model',{}));
    expect(previewKey('model',{b:'2',a:'1'},true)).toBe(previewKey('model',{a:'1',b:'2'},true));
  });
});


describe('dedicated silhouette regressions', () => {
  for(const id of ['cd-742','db-212','cd-771','csd-386'])it(`${id} retains its long hood or boiler instead of only a cab`,()=>{
    const d=DESIGNS.get(`proc-vehicle-${id}`)!,full=glbStats(d.build().toGlb('full')),low=glbStats(buildLodModel(d).toGlb('low'));
    expect(low.max[0]-low.min[0]).toBeGreaterThan((full.max[0]-full.min[0])*.75);
  });
  it('keeps the Colosseum arena open',()=>{
    const d=DESIGNS.get('proc-building-hist-colosseum')!;
    const {json,bin}=parseGlb(buildLodModel(d).toGlb('low'));
    for(const f of collectTriangles(json,bin))for(const p of f.p)expect(Math.hypot(p[0]/94,p[2]/78)).toBeGreaterThan(.51);
  });
});

describe('vehicle LODs carry no lamps, no motion and no pantograph', () => {
  // docs/models/lod.md: a distant vehicle is never lit, blinks no indicator and draws
  // no pantograph -- the game applies lamps and clips to the full detail only. Every
  // vehicle design, its defaults and each value of each of its parameters.
  const selections = (d: (typeof ALL_VEHICLES)[number]) => [
    undefined,
    // a parameter that applies under an earlier one's values (a train's car count) gets the first of them
    // and a value offered only under an earlier one's values (the MTR's Disneyland livery) the first of those
    ...(d.params ?? []).flatMap((p) => p.values.map((v) => ({ ...(p.when ? { [p.when.name]: p.when.values[0]! } : {}), ...(v.when ? { [v.when.name]: v.when.values[0]! } : {}), [p.name]: v.value }))),
  ];
  // a later design of the eight-country plan's kit families: its defaults and sampled combination (test/catalogCache.ts swept)
  const checked = (d: (typeof ALL_VEHICLES)[number]) => (checkedBySuites(d.id) ? selections(d) : [undefined, ...variantsUnderTest(d).slice(1)]);
  // a world fleet design outside the covering sample: its family suite checks its LOD (docs/models/world-fleet.md)
  for (const d of ALL_VEHICLES.filter((v) => !outsideFleetSample(v.id)))
    it(`${d.id} draws its low detail without a lamp material, lamps table, clip or pantograph`, () => {
      for (const values of checked(d)) {
        const low = buildLodModel(d, values);
        expect(low.lamps(), JSON.stringify(values)).toBeNull();
        expect(low.animations(), JSON.stringify(values)).toEqual([]);
        const { json, bin } = parseGlb(low.toGlb(d.id));
        expect((json.scenes![0] as { extras?: { lamps?: unknown } }).extras?.lamps).toBeUndefined();
        expect((json as { animations?: unknown[] }).animations ?? []).toEqual([]);
        expect(pantographsOf(json, bin), JSON.stringify(values)).toEqual([]);
      }
    });
});

/** Every material or node of a LOD named like a pantograph (docs/models/lod.md: no vehicle LOD draws one). */
function pantographsOf(json: ReturnType<typeof parseGlb>['json'], bin: Uint8Array): string[] {
  const nodes = (json.nodes ?? []).map((n) => n.name ?? '').filter((n) => /pantograph/i.test(n));
  const mats = [...new Set(collectTriangles(json, bin).map((t) => t.material))].filter((m) => /pantograph/i.test(m));
  return [...nodes.map((n) => `node ${n}`), ...mats.map((m) => `material ${m}`)];
}

describe('vehicle LODs draw no pantograph', () => {
  // docs/models/lod.md: no vehicle's low detail draws a pantograph, raised or folded --
  // every vehicle design's default LOD, the world fleet's too.
  it('leaves every pantograph out of every vehicle design\'s default low detail', () => {
    const found = ALL_VEHICLES.flatMap((d) => {
      const { json, bin } = parseGlb(buildLodModel(d).toGlb(d.id));
      return pantographsOf(json, bin).map((p) => `${d.id}: ${p}`);
    });
    expect(found).toEqual([]);
  });
});
