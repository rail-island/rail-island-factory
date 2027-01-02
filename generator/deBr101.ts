// The DB class 101 express electric locomotive (proc-vehicle-db-101, Adtranz, 1996 - 1999): a Bo'Bo' of
// 6,400 kW and 220 km/h, 19.1 m over the buffers, 84 t. Its shell and faces are in deBr101Body.ts, its
// sides, roof and running gear in deBr101Car.ts, each with what it was measured on
// (assets/db-101/SOURCES.md; docs/models/germany-trains.md).
//
// Two liveries, each of one photographed unit: traffic red (101 104-8: the grey skirt up to 1.43 m, light
// bars either side of the emblem, the number in the grey) and the light grey Intercity livery of
// 101 013-1 ("50 years of IC", 2021): grey only below 1.06 m, the red stripe from crease to crease with the
// emblem set in a gap behind one cab's door, "IC" in the middle of the side.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { boxLocoLod, type LocoSpec } from "./boxLocoKit.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { BAND, CAB_X, CHIN, CREST, CREST_W, EAVES, FOOT, HALF, JOINT, SHOULDER, SHOULDER_W, W, face, fairingFittings, headstock, shell, type Emblem, type FacePaint, type ShellPaint } from "./deBr101Body.ts";
import { BOGIE_X, HALF_BASE, WHEEL_R, gear, roof, sides, type SidePaint } from "./deBr101Car.ts";

interface Br101Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  shell: ShellPaint;
  face: FacePaint;
  side: SidePaint;
}

const RED_EMBLEM: Emblem = { line: "white", ring: "red", field: "white", text: "red" };
const WHITE_EMBLEM: Emblem = { line: "red", ring: "red", field: "white", text: "red" };

/** The keys are stored in saved maps: never rename one. */
const LIVERIES: Record<string, Br101Livery> = {
  trafficRed: {
    title: "Traffic red",
    palette: {
      red: c("#dd0a1e", 0.4), redShade: c("#8c0a15", 0.6), white: c("#f1f1ef"), bar: c("#d3d5d4"), skirt: c("#6f7375", 0.6), skirtShade: c("#3c3f41", 0.7),
    },
    shell: { body: "red", skirt: "skirt", band: BAND, fairing: false },
    face: { body: "red", shade: "redShade", digits: "white", number: "101 104-8", emblem: RED_EMBLEM, bar: "bar" },
    side: { shade: "redShade", skirtShade: "skirtShade", digits: "white", number: "101 104-8", numberAt: [1.222, 0.165], emblem: RED_EMBLEM, nose: "red" },
  },
  intercity: {
    title: "Intercity",
    palette: {
      white: c("#e3e4e2", 0.4), whiteShade: c("#8d9192", 0.6), red: c("#e2001a"), skirt: c("#85898b", 0.6), skirtShade: c("#4a4d4f", 0.7), letter: c("#5d6266"),
    },
    shell: { body: "white", skirt: "skirt", band: JOINT, fairing: true },
    face: { body: "white", shade: "whiteShade", digits: "letter", number: "101 013-1", emblem: WHITE_EMBLEM },
    side: { shade: "whiteShade", skirtShade: "skirtShade", digits: "letter", number: "101 013-1", numberAt: [1.2, 0.125], emblem: WHITE_EMBLEM, stripe: "red", word: { text: "IC", mat: "letter" } },
  },
};

export const BR101_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Br101Livery => LIVERIES[resolveParams(BR101_PARAMS, v).livery!]!;

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  hood: c("#737c81", 0.55),
  hoodShade: c("#474d50", 0.7),
  hoodLight: c("#8d969a", 0.45),
  lid: c("#a3a9ab", 0.5),
  deck: c("#4d5052", 0.8),
  mesh: c("#3f4345", 0.7),
  groove: c("#2f2d2e", 0.8),
  hole: c("#141516", 0.95),
  label: c("#dcdcd6", 0.6),
  rubber: c("#17181a", 0.7),
  wiper: c("#0e0f10", 0.5),
  lampPane: c("#b9c0c3", 0.25),
  lampRim: { color: "#9aa2a6", metallic: 0.5, roughness: 0.35 },
  rail: { color: "#c9ccca", metallic: 0.4, roughness: 0.35 },
  steel: { color: "#8b8e8e", metallic: 0.3, roughness: 0.5 },
  stepIron: c("#55524d", 0.7),
  plunger: c("#57595a", 0.5),
  warning: c("#e8c01c", 0.5),
  beam: c("#26282a", 0.8),
  beamLight: c("#3c3f41", 0.75),
  casing: c("#3b3e40", 0.6),
  bufferHead: c("#2e3032", 0.75),
  rub: c("#47494a", 0.6),
  treadPlate: c("#54585a", 0.7),
  hose: c("#1e1f20", 0.8),
  drawgear: c("#4b4742", 0.75),
  plough: c("#36322e", 0.8),
  gearDark: c("#35373a", 0.7),
  conductor: c("#4a4540", 0.6),
  insulator: c("#4b2f2a", 0.5),
  insulatorRed: c("#6d332c", 0.5),
  porcelain: c("#d8dad4", 0.35),
  horn: c("#74262a", 0.5),
  damper: c("#4d4642", 0.6),
  bogie: c("#332f2b", 0.85),
  bogieLight: c("#4f4942", 0.8),
  spring: c("#5b544c", 0.7),
  tyre: { color: "#5f5b56", metallic: 0.2, roughness: 0.6 },
  wheel: c("#38342f", 0.8),
  disc: c("#48433c", 0.75),
  cable: c("#47433d", 0.7),
  locker: c("#413f3c", 0.8),
  tank: c("#3a3835", 0.8),
};

/** The DB 101 in a livery. */
export function db101(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder({ ...PALETTE, ...l.palette });
  m.scope("body", () => shell(m, l.shell));
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      face(m, e, l.face);
      m.scope("fairings", () => fairingFittings(m, e, l.face.shade));
      m.scope("headstock", () => headstock(m, e));
    });
  m.scope("sides", () => sides(m, l.side));
  m.scope("roof equipment", () => roof(m));
  m.scope("running gear", () => gear(m));
  return m;
}

/** The distant model's profile: the leaning flat face with its corner facets, the grey roof between the cabs. */
function farSpec(l: Br101Livery): LocoSpec {
  const ic = l.side.stripe !== undefined, body = l.shell.body;
  return {
    palette: { ...PALETTE, ...l.palette },
    y0: FOOT,
    tip: [[FOOT, 9.02], [CHIN, 9.071], [2.22, 8.829], [3.43, 8.156], [3.82, 7.79], [SHOULDER, 7.5], [CREST, CAB_X]],
    hw: [[FOOT, W], [EAVES, W], [SHOULDER, SHOULDER_W], [CREST, CREST_W]],
    endPlan: (y, w) => [[0, 0], [Math.min(1.165, w - 0.01), 0], [w, y > 3.8 ? 0 : 0.62]],
    corner: "end",
    side: ic ? [[FOOT, JOINT, "skirt"], [JOINT, 1.445, body], [1.445, 1.72, "red"], [1.72, 9, body]] : [[FOOT, BAND, "skirt"], [BAND, 9, body]],
    end: [[FOOT, CHIN, "black"], [CHIN, 9, body]],
    roof: body,
    buffers: HALF,
    beam: 9.02,
    frame: { y0: 0.5, y1: FOOT, half: 8.45, hw: 1.3, mat: "underframe" },
    bogies: [-BOGIE_X, BOGIE_X].map((xc) => ({ xc, axles: [-HALF_BASE, HALF_BASE], wheelR: WHEEL_R, frameTop: 0.95 })),
    sideItems: [{ kind: "window", name: "cab window", x: [7.1, 7.66], y: [2.64, 3.25], mirror: true }],
    endItems: [{ kind: "window", name: "windscreen", z: [-1.05, 1.05], y: [2.67, 3.4] }],
    roofItems: [{ name: "grey roof", x: [-CAB_X, CAB_X], w: [W + 0.012, CREST_W + 0.01], y: [EAVES, CREST + 0.012], mat: "hood" }],
    underItems: [[-2.4, 2.4, 0.34, 0.5, 1.2]],
    number: l.face.number,
  };
}

/** The distant model: the kit's box locomotive from the same profile and paint. */
export function db101Lod(v?: ParamValues): MeshBuilder {
  return boxLocoLod(farSpec(liveryOf(v)));
}
