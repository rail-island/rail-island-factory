import { describe, expect, it } from "vitest";
import { DESIGNS } from "../generator/generate.ts";

// A redrawn vehicle with a new palette once lost its lamp roles, so the game showed no red light at the tail
// (docs/models/lamps.md). Every driving vehicle here must offer both.
const REDRAWN = [
  "csd-t499",
  "odakyu-gse",
  "pioneer-zephyr",
  "budd-rdc",
  "cd-742", "csd-t679-0", "db-212", "obb-1012", "obb-1116", "cr-cr200j", "csd-m131", "cd-704", "muv-69", "cd-710",
  "ncrtc-namo-bharat", "cr-crh3a", "sbb-kiss", "sbb-rae-tee", "obb-railjet", "obb-1040", "db-ice2", "cr-cr450af", "iveco-s-way",
  "cr-crh1e", "emd-f40ph", "br-class-390", "ns-v250", "db-e10", "dr-52", "shinkansen-e5", "obb-nightjet",
  "siemens-alc42",
  "sncf-x3800",
  "cd-814",
  "cr-crh1a",
  "prr-gg1",
  "renfe-s106", "reefer-semi-truck", "cd-180", "br-class-158", "amtrak-acela", "sncf-regio2n", "sncf-z20500", "mack-granite-dump",
  "up-big-boy", "cd-169", "american-truck", "cd-110", "mtr-m-train", "db-474", "csd-m296", "kenworth-c500-log",
  "mtr-airport-express", "cd-842", "cr-cr400af", "cr-blue-arrow", "ns-flirt", "br-class-142", "shinkansen-700",
  "cr-crh2a", "cr-crh2e", "kenworth-w900", "citroen-h-van", "ge-es44ac", "cr-hxd2", "dr-243", "ir-wdm2", "cd-781", "jnr-c62", "jnr-c57", "ford-transit-mk1", "emd-sd40-2", "emd-sd70ace",
  "cr-china-star",
  "cr-hxd3d",
  "sncf-x73500",
  "ns-1200",
  "peterbilt-379",
  "sncf-bb9200",
  "cd-749",
  "ns-1100",
  "drg-svt877",
  "ns-2200",
  "cr-qj",
  "cr-js",
  "cr-df4",
  "cr-df8b",
  "cr-hxn5",
  "kpev-p8",
  "renfe-446",
  "db-ice-t",
  "shinkansen-e6",
  "shinkansen-n700s",
  "shinkansen-100",
  "ns-virm",
  "ns-sgm",
  "renfe-s102",
  "renfe-s100",
  "ir-wam4",
  "ir-wag12b",
  "ir-wdg4g",
  "db-v200",
  "cr-hxd3c",
  "cr-crh6a",
  "cr-crh3c",
  "db-ice3",
  "renfe-s103",
  "ns-plan-v",
  "lu-1938-stock",
  "renfe-277",
  "renfe-333",
  "mgb-hge442",
  "obb-1142",
  "obb-4020",
  "obb-1099",
  "obb-1144",
  "cr-crh380b",
  "renfe-592",
  "ns-icng",
  "noevog-himmelstreppe",
  "ns-mat46", "ns-mat54",
  "ns-de1",
  "cd-841",
  "obb-1189",
  "obb-4010",
  "cr-crh380d",
  "cr-crh5a",
  "hha-dt1",
  "hha-dt2",
  "hha-dt3", "ir-mumbai-emu",
  "hha-dt4",
  "jnr-485",
  "jnr-103",
  "ns-slt",
  "prague-metro-m1",
  "ratp-mi09",
  "emd-gp9", "sncf-bb22200", "renfe-252", "sncf-cc6500", "sncf-cc40100",
  "sncf-cc72000",
  "sbb-fv-dosto",
  "cr-cr300bf",
  "obb-cityshuttle-dd",
  "db-ice4",
  "db-423",
  "talgo-iii",
  "ns-3700",
];

describe("lamp roles of redrawn vehicles", () => {
  it.each(REDRAWN)("%s has head and tail lamps the game can light", (name) => {
    const roles = Object.values(DESIGNS.get(`proc-vehicle-${name}`)!.build(undefined).lamps()?.materials ?? {}).map((l) => l.role);
    expect(roles).toContain("head");
    expect(roles).toContain("tail");
  });

  // hauled coaches have tail lamps only
  it.each(["cd-green-white-coach", "csd-bdmtee"])("%s has tail lamps the game can light", (name) => {
    const roles = Object.values(DESIGNS.get(`proc-vehicle-${name}`)!.build(undefined).lamps()?.materials ?? {}).map((l) => l.role);
    expect(roles).toEqual(["tail"]);
  });
});
