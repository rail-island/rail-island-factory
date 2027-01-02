// The trains of the eight-country plan (docs/specs/2026-11-05-trains-of-eight-countries.md):
// every design of the plan's kit families (KIT_FAMILY_MODULES, test/catalogCache.ts), on
// its defaults and a sampled combination - no z-fighting, emitters on their mouths, inside
// its loading gauge and the triangle budget, doors opening exactly on a passenger car, its
// supports and bogie pivots -
// at its published length, its LOD inside its budget, filed under its country, every
// parameter value fitting the game's 16-character button. The catalog sweep and the door
// suite run their full checks on each module's first design (docs/guide/setup-and-build.md).
// test/worldTrains.test.ts runs the first quarter and the shared checks, worldTrains-2..4 the
// others (worldTrainsSuite), so the workers share them.

import { describe, expect, it } from "vitest";
import { DESIGNS, designSource } from "../generator/generate";
import { countryOf } from "../generator/factTable";
import { loadingGaugeOf } from "../generator/loadingGauge";
import { glbStats } from "../generator/glbStats";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { RAIL_COLLECTOR_TOP } from "../generator/collector";
import { lodBudget } from "../generator/lod";
import { buildLodModel } from "../generator/lodModel";
import { KIT_FAMILY_MODULES, variantsUnderTest } from "./catalogCache";
import { expectEmittersOnMouths } from "./emitterCheck";
import { parseGlb } from "../generator/glbTriangles";
import { bogieCovers, offGap } from "./bogieGap";

const FAMILIES = [...DESIGNS.values()].filter((d) => KIT_FAMILY_MODULES.has(designSource(d.id)));

/**
 * The designs whose body covers one half of a bogie's wheels on the prototype too: steps and
 * ladders under a cab door or a vestibule, a pilot, an apron or a nose skirt over the wheels.
 */
const COVERED = new Set([
  // the step box under its cab door and the damper's bracket hang over the bogies' outer wheels (photo-s03-714-drehgestell-2016-031)
  "proc-vehicle-obb-2016",
  // the steps under its doors before the outer wheels and the yaw dampers' brackets over them (photo-howrah-barmer, photo-mumbai-tejas)
  "proc-vehicle-ir-lhb-coach",
  // the folding steps under both its doors hang over the bogies' outer wheels (photo-icr-deuren-brussel-z-1, photo-icr-a-brussel-z)
  "proc-vehicle-ns-icr-coach",
  // the footboards under its end doors hang over the bogies (photo-br-mk-i-tso-no-s4224-51161170453, photo-br-mk-i-bsk-no-m34527-in-br-maroon-livery)
  "proc-vehicle-br-mk1-coach",
  // the cab doors' ladders and steps over the outer wheels
  "proc-vehicle-sncf-cc6500", "proc-vehicle-sncf-bb22200", "proc-vehicle-sncf-bb27000", "proc-vehicle-sncf-bb67400", "proc-vehicle-sncf-cc72000",
  "proc-vehicle-br-class-47", "proc-vehicle-cr-hxd1", "proc-vehicle-cr-hxd2", "proc-vehicle-ir-icf-coach", "proc-vehicle-ns-plan-v",
  "proc-vehicle-db-218",
  // the ladder under its cab door hangs over the front bogie's leading wheel (photo-ss4-1072-on-no-1-bridge, photo-201806-ss4g-0849)
  "proc-vehicle-cr-ss4",
  // the steps under its cab doors hang over the bogies' outer wheels (photo-ss1-008-crm, photo-ss1-0681, photo-ss1202)
  "proc-vehicle-cr-ss1",
  // the ladders under its cab doors hang over the bogies' outer wheels (photo-120-149-frankfurt, photo-120-102-9-oldenburg)
  "proc-vehicle-db-120",
  "proc-vehicle-cr-ss4", "proc-vehicle-db-218",
  // the ladder of two treads under its cab doors, beside the leading axle (photo-obb-1110-529-bahnpark-augsburg, photo-obb-class-1110)
  "proc-vehicle-obb-1110",
  // the ladders under its doorways: ahead of the leading axle and over both bogies (photo-ernakulam-quilon-memu-at-kottayam, 13029)
  "proc-vehicle-ir-memu",
  // the ladders under its cab doors and the truss beside the wheels (photograph of 1099.011, Mariazell 2004)
  "proc-vehicle-obb-1099",
  // the shallow boxes under its sill hang beside each bogie's inner wheels, 2.15 - 3.03 m from the middle (photo-obb-2043-005-side, photo-obb-2043-54-waldviertel)
  "proc-vehicle-obb-2043",
  // the walkway's ladder hangs from the side sill over the front bogie, between its second and third axle (photographs of 0096, 0433 and 0408)
  "proc-vehicle-cr-hxn5",
  // the step under its cab door and the open step box on the frame beside the leading axle (photo-cdt-cc-7107, photo-cc-7121-miramas)
  "proc-vehicle-sncf-cc7100",
  // the step frames under its cab doors hang over the outer wheels (photo-db-cargo-1616-with-the-nedmag-train, photo-ns-1770-teuge)
  "proc-vehicle-ns-1700",
  // the footstep under its cab door and the step boxes under its inner doors hang over the bogies (HUA-151721, HUA-151723)
  "proc-vehicle-ns-mat54",
  // its apron runs down to a slope over each outer wheel, the door's steps beside it (photo-a3rtu-cite-du-train, photo-gc-a8tu)
  "proc-vehicle-sncf-grand-confort",
  // the steps under the door behind its cab hang over the leading bogie (photographs of 2140 and 2976)
  "proc-vehicle-ns-sgm",
  // the treads under its cab doors and the boards under its wide doors hang over the bogies (photographs of 7526, 7515 and 7632)
  "proc-vehicle-ns-ddz",
  // the step well, its box and the folding step under each door hang over the bogies' outer wheels (photo-cite-du-train-bogie-de-voiture-corail-2)
  "proc-vehicle-sncf-corail-coach",
  // the white brackets of its yaw dampers hang over each bogie's inner half (InnoTrans 2024, Decin)
  "proc-vehicle-cd-comfortjet",
  // the A4's valance hangs over its coupled wheels as far as the cab, whose steps stand over the trailing truck
  "proc-vehicle-lner-a4",
  // the Coronation's casing hangs over its bogie and its tender's frames over the axles
  "proc-vehicle-lms-coronation",
  // the Railjet's half-round plate with the yaw damper hangs over each bogie, off its middle toward the car's
  "proc-vehicle-obb-railjet",
  // the OBB 5047's skirt steps down over the outer wheel to the door behind the cab
  "proc-vehicle-obb-5047",
  // the Renfe 252's ladder under the cab door hangs over the bogie's outer spring (252 066, 055)
  "proc-vehicle-renfe-252",
  // the Renfe 354's apron rakes back over its leading wheel
  "proc-vehicle-renfe-354",
  // a pilot ahead of the leading wheels
  "proc-vehicle-ir-wap5", "proc-vehicle-ir-wag12b",
  // aprons and nose skirts over the bogies (the Fliegender Hamburger's almost to the rail)
  "proc-vehicle-sncf-tgv-m", "proc-vehicle-drg-svt877", "proc-vehicle-db-ice4", "proc-vehicle-ns-v250", "proc-vehicle-sbb-roter-pfeil", "proc-vehicle-cr-crh5a",
  "proc-vehicle-cr-crh5g",
  // the CR450AF's enclosed bogies, the leading one under the nose's skirt
  "proc-vehicle-cr-cr450af",
  // the Sggmrss's step at the articulation hangs off one unit, 0.2 m beside the Jacobs bogie's middle (photo-sggmrss-liben-2011-3)
  "proc-vehicle-metrans-sggmrss",
]);

/** The length (m) each default build spans over its buffers or couplers, where the design states one. */
const LENGTHS: Record<string, number> = {
  "proc-vehicle-db-103": 20.2, "proc-vehicle-db-101": 19.1, "proc-vehicle-db-120": 19.2, "proc-vehicle-drg-e18": 16.92,
  "proc-vehicle-drg-e94": 18.6, "proc-vehicle-db-v200": 18.53, "proc-vehicle-db-218": 16.4, "proc-vehicle-db-ic-coach": 26.4,
  "proc-vehicle-db-vt98": 13.95, "proc-vehicle-db-650": 25.5, "proc-vehicle-obb-5047": 25.42, "proc-vehicle-cd-841": 25.5,
  "proc-vehicle-prague-metro-m1": 19.521,
  "proc-vehicle-prague-metro-81-71m": 19.398,
  "proc-vehicle-sncf-cc6500": 20.19, "proc-vehicle-sncf-cc40100": 22.03, "proc-vehicle-sncf-bb22200": 17.48, "proc-vehicle-sncf-cc7100": 18.92,
  "proc-vehicle-sncf-bb9200": 16.2, "proc-vehicle-sncf-bb27000": 19.52, "proc-vehicle-sncf-bb67400": 17.09, "proc-vehicle-sncf-cc72000": 20.19,
  "proc-vehicle-sncf-corail-coach": 26.4, "proc-vehicle-sncf-grand-confort": 25.5, "proc-vehicle-ciwl-car": 23.45, "proc-vehicle-sncf-x3800": 21.85, "proc-vehicle-sncf-x73500": 28.9,
  "proc-vehicle-ns-1700": 17.64, "proc-vehicle-ns-1100": 12.98, "proc-vehicle-ns-1300": 18.95, "proc-vehicle-ns-1200": 18.086, "proc-vehicle-ns-2200": 14.01,
  "proc-vehicle-ns-icr-coach": 26.4, "proc-vehicle-ns-de1": 27.05,
  "proc-vehicle-sbb-re460": 18.5, "proc-vehicle-sbb-re420": 15.41, "proc-vehicle-sbb-re620": 19.31, "proc-vehicle-sbb-ae66": 18.4, "proc-vehicle-sbb-ce68": 19.46,
  "proc-vehicle-sbb-ae814": 34.01, "proc-vehicle-rhb-ge443": 16.0, "proc-vehicle-rhb-ge66": 13.3, "proc-vehicle-mgb-hge442": 14.776, "proc-vehicle-sbb-roter-pfeil": 22.4,
  "proc-vehicle-renfe-354": 19.92, "proc-vehicle-renfe-252": 20.38, "proc-vehicle-renfe-269": 17.27, "proc-vehicle-renfe-277": 20.567, "proc-vehicle-renfe-319": 19.5, "proc-vehicle-renfe-333": 22.33,
  "proc-vehicle-br-class-55": 21.18, "proc-vehicle-br-class-37": 18.75, "proc-vehicle-br-class-47": 19.38, "proc-vehicle-br-class-66": 21.35, "proc-vehicle-br-class-86": 17.83,
  "proc-vehicle-br-mk1-coach": 20.27, "proc-vehicle-br-class-378": 20.4,
  "proc-vehicle-ir-wam4": 18.79, "proc-vehicle-ir-wap4": 18.79, "proc-vehicle-ir-wap7": 20.56, "proc-vehicle-ir-wap5": 18.16, "proc-vehicle-ir-wag12b": 38.4,
  "proc-vehicle-ir-lhb-coach": 24.0, "proc-vehicle-ir-icf-coach": 22.3, "proc-vehicle-ir-boxn-wagon": 10.71, "proc-vehicle-cr-c70-wagon": 13.98,
  "proc-vehicle-cr-hxd1": 35.2, "proc-vehicle-cr-hxd2": 38.05, "proc-vehicle-cr-hxd3d": 22.99, "proc-vehicle-cr-hxd3c": 20.85, "proc-vehicle-cr-ss1": 20.4, "proc-vehicle-cr-ss8": 17.5, "proc-vehicle-cr-ss4": 32.83, "proc-vehicle-cr-df4": 21.1, "proc-vehicle-cr-df11": 21.25,
  "proc-vehicle-cr-df8b": 22.0,
  "proc-vehicle-cr-hxn5": 22.295,
  "proc-vehicle-cr-df12": 19.9,
  "proc-vehicle-cr-25t-coach": 26.6, "proc-vehicle-cr-cr450af": 28.725,
  "proc-vehicle-sbb-ew4-coach": 26.4, "proc-vehicle-sbb-ic2000": 26.8, "proc-vehicle-glacier-express": 18.4,
  "proc-vehicle-obb-1144": 16.1,
  "proc-vehicle-obb-1142": 16.22,
  "proc-vehicle-obb-1116": 19.28,
  "proc-vehicle-obb-1110": 17.86,
  "proc-vehicle-obb-2016": 19.275,
  "proc-vehicle-cd-cargo-744": 16.4,
  "proc-vehicle-obb-railjet": 26.85,
  "proc-vehicle-obb-nightjet": 26.85,
  "proc-vehicle-obb-1189": 20.4,
  // the engine alone (the default unit): 22.58 m with its 6.45 m tender
  "proc-vehicle-bbo-214": 16.13,
  "proc-vehicle-obb-cityshuttle-dd": 27.1,
  "proc-vehicle-obb-2043": 15.76,
  "proc-vehicle-obb-1099": 11.02,
  "proc-vehicle-cd-380": 18.0,
  // the RegioPanter family's end car (every variant): half the 650's 52.9 m over the couplers (docs/models/skoda-7ev.md)
  "proc-vehicle-cd-640": 26.45,
  "proc-vehicle-cd-comfortjet": 26.85,
  "proc-vehicle-cd-814": 14.22,
  // the recent Czech vehicles (generator/czModern.ts)
  // a car of the two-car set, tip to joint plane: 44.465 m over the couplers
  "proc-vehicle-cd-847": 22.23,
  "proc-vehicle-regiojet-astra-coach": 26.4,
  "proc-vehicle-metrans-sggmrss": 29.59,
};

/** A design's country by the operator prefix of its id. */
const COUNTRY: Record<string, string> = { db: "de", dr: "de", drg: "de", kpev: "de", sncf: "fr", ratp: "fr", ciwl: "fr", ns: "nl", sbb: "ch", rhb: "ch", mgb: "ch", glacier: "ch", renfe: "es", talgo: "es", iryo: "es", br: "gb", lner: "gb", gwr: "gb", gnr: "gb", lms: "gb", lu: "gb", eurostar: "gb", rocket: "gb", ir: "in", eir: "in", dhr: "in", ncrtc: "in", dmrc: "in", cr: "cn", obb: "at", westbahn: "at", bbo: "at", noevog: "at", cd: "cz", prague: "cz", leo: "cz", regiojet: "cz", metrans: "cz" };

const PASSENGER_GROUPS = new Set(["coach", "unit", "tram", "metro", "bus"]);

export function worldTrainsSuite(index: number, count: number): void {
describe("the eight countries' trains", () => {
  if (index === 0) it("are all filed under their country", () => {
    // the plan's 160 designs, the Class 378, the Austrian designs (docs/models/austria-trains.md), the twenty more Chinese designs added after it and the recent Czech designs (czModern.ts; the RegioPanter family one design)
    expect(FAMILIES.length).toBe(221);
    for (const d of FAMILIES) {
      const prefix = d.id.replace("proc-vehicle-", "").split("-")[0]!;
      expect(countryOf(d.id), d.id).toBe(COUNTRY[prefix]);
    }
  });

  if (index === 0) it("fit every parameter value's title on the game's button", () => {
    for (const d of FAMILIES) for (const p of d.params ?? []) for (const v of p.values) expect(v.title.length, `${d.id} ${v.value}`).toBeLessThanOrEqual(16);
  });

  for (const d of FAMILIES.filter((_, i) => i % count === index))
    it(`${d.id}: its defaults and a sampled combination clean, in gauge and budget, its doors, length and LOD`, () => {
      const g = loadingGaugeOf(d);
      const combos = variantsUnderTest(d);
      const sampled = combos.length > 1 ? [combos[0]!, combos[combos.length - 1]!] : [combos[0] ?? {}];
      sampled.forEach((v, i) => {
        const label = `${d.id} ${JSON.stringify(v)}`;
        const m = d.build(v);
        const glb = m.toGlb(d.id);
        expect(findCoplanarOverlaps(glb), label).toEqual([]);
        expectEmittersOnMouths(m.emitters(), m.emitters().length ? m.positions() : [], label);
        const s = glbStats(glb);
        expect(s.min[1], label).toBeCloseTo(0, 5);
        expect(s.min[2], label).toBeCloseTo(-s.max[2], 5);
        expect(s.max[2] - s.min[2], label).toBeLessThanOrEqual(g.width);
        // a raised pantograph reaches for the wire, above the body's gauge
        expect(s.max[1], label).toBeLessThanOrEqual(d.catalog?.traction === "electric" ? RAIL_COLLECTOR_TOP + 0.01 : g.height);
        const cars = m.rig?.sections?.length ?? 1;
        expect(s.triangles, label).toBeLessThanOrEqual(16_000 * cars);
        if (i === 0) {
          // the rig the game moves it with (test/railSupports.test.ts, here for the families' later designs):
          // two or more supports in order, each bogie a top-level node at its pivot at axle height
          const supports = m.rig?.supports ?? [];
          expect(supports.length, label).toBeGreaterThanOrEqual(2);
          expect(supports.map((x) => x.x)).toEqual([...supports.map((x) => x.x)].sort((p, q) => p - q));
          const { json } = parseGlb(glb);
          const nodes = (json.nodes ?? []) as Array<{ name: string; translation?: number[] }>;
          for (const sup of supports) {
            if (!sup.node) { expect(sup.axles, label).toBe(1); continue; }
            const t = nodes.find((n) => n.name === sup.node)?.translation;
            expect(t, `${label} ${sup.node}`).toBeDefined();
            expect(t![0]).toBeCloseTo(sup.x, 3);
            expect(t![1]).toBeGreaterThan(0.25);
            // a steam engine unit (steamLoco.ts turningUnits) rides its drivers: up to 80 in, axle at 1.01 m
            const steam = d.catalog?.traction === "steam";
            expect(t![1]).toBeLessThan(steam ? 1.03 : 0.82);
            // a turning bogie stands two or three axles together; a single axle (a railbus, a Talgo car) is one;
            // a steam engine unit carries all its coupled wheels, up to a decapod's five
            expect(sup.axles, label).toBeGreaterThanOrEqual(1);
            expect(sup.axles, label).toBeLessThanOrEqual(steam ? 5 : 3);
          }
          // each bogie stands in its skirt's gap: the body covers neither half of its wheels alone (test/bogieGap.ts),
          // unless it does on the prototype (COVERED)
          if (!COVERED.has(d.id)) expect(bogieCovers(glb, supports).filter(offGap), `${label} bogie off its gap`).toEqual([]);
          // doors open on a passenger car (a unit's cars, a coach), never on a locomotive - nor on a power car without passengers
          // leading its unit (the ICE 2's, the Talgo Avril's: a cab door and a luggage room; the TGV M's, the S-102's, the S-130's, the CR200J's, the Blue Arrow's and the China Star's: a crew door; the InterCity 225's Class 91 and the E1000: cab doors only)
          const opens = m.animations().some((c) => c.drive.drive === "door");
          const powerCarDefault = d.id === "proc-vehicle-db-ice2" || d.id === "proc-vehicle-br-ic225" || d.id === "proc-vehicle-tra-e1000" || ((d.id === "proc-vehicle-renfe-s102" || d.id === "proc-vehicle-renfe-s106" || d.id === "proc-vehicle-renfe-s130" || d.id === "proc-vehicle-sncf-tgv-m" || d.id === "proc-vehicle-cr-cr200j" || d.id === "proc-vehicle-cr-blue-arrow" || d.id === "proc-vehicle-cr-china-star") && (v.unit ?? "endCar") === "endCar");
          expect(opens, label).toBe(PASSENGER_GROUPS.has(d.catalog?.group ?? "") && !powerCarDefault);
          const want = LENGTHS[d.id];
          if (want) expect(Math.abs(s.max[0] - s.min[0] - want), `${d.id} length`).toBeLessThan(0.05 * want);
        }
      });
      const lod = buildLodModel(d);
      // the build refuses a flickering LOD too (generate.ts)
      expect(findCoplanarOverlaps(lod.toGlb(d.id)), `${d.id} LOD`).toEqual([]);
      expect(lod.triangleCount()).toBeGreaterThan(0);
      expect(lod.triangleCount()).toBeLessThanOrEqual(lodBudget(d));
    });
});
}
