// The NS 1600 / 1700 (proc-vehicle-ns-1700): Alsthom's B'B' of the SNCF BB 7200's family under Paul Arzens's
// "nez casse", built for the Dutch railways (1600 in 1981 - 1983, 1700 in 1990 - 1994): its liveries and its
// distant model. The nose is drawn by frNezCasse.ts, what stands on it by ns1700Front.ts, the body by
// ns1700Body.ts, the running gear by ns1700Under.ts, the roof by ns1700Roof.ts, all measured on photographs
// through cameras fitted together (assets/ns-1700/SOURCES.md; docs/models/netherlands-trains.md).
//
// Two liveries, each one photographed engine:
//   * yellowGrey (1768): NS yellow with the dark field round the cab, grey sill and roof, NS's arrows by every
//     cab door, the big number under the grille at the reader's left, the fan housings on the cabs' roofs;
//   * railion (1616): DB Cargo Nederland's traffic red of 2012, its front after 1604, Oldenzaal's arms.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { KIT_PALETTE, c, rect, surfaceDecal } from "./czElectricKit.ts";
import { wallAt } from "./smallDieselKit.ts";
import { enumParam } from "./emuParts.ts";
import { fitLod, lodBogie, lodRoofBox, windowBands, type LodBand, type LodPart, type LodRect } from "./lodKit.ts";
import { BEAM, EAVE, FOOT, HEAD_Y, SCREEN, SHELF, W, ns1700Front } from "./ns1700Front.ts";
import { BEAM_Y, CROWN, DOOR, GRILLE, SHOULDER, SILL, ns1700Body, type Ns1700Paint } from "./ns1700Body.ts";
import { HALF_BASE, PIVOT, WHEEL_R, ns1700Under } from "./ns1700Under.ts";
import { HOOD, ns1700Roof } from "./ns1700Roof.ts";

const WHITE = c("#eeefec");
/** The materials both liveries share. */
const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  chrome: { color: "#9ea3a5", metallic: 0.4, roughness: 0.3 }, lampRim: c("#3a3d40", 0.6), reflector: c("#aab2b6", 0.3), socket: c("#a9adaf", 0.45),
  wiper: c("#33363a", 0.45), wiperBlade: c("#8d9092", 0.5), notch: c("#3a342c", 0.7), screenBox: c("#55595d", 0.5), plateEdge: c("#2c2a26", 0.6),
  groove: c("#4f4630", 0.75), pocket: c("#17181a", 0.9), tread: c("#77746c", 0.7), treadEdge: c("#a19e95", 0.5),
  lipShade: c("#26282a", 0.85), roofGear: c("#3f4346", 0.7), ink: c("#2f3438", 0.6), white: WHITE, emblem: WHITE, crestGold: c("#d9a531", 0.45),
  louvre: c("#1f2224", 0.85), eyeCover: c("#c9c8c0", 0.5), eyeRing: c("#96958c", 0.55), bolt: c("#8b8a84", 0.5),
  bogie: c("#4b423a", 0.85), bogieLight: c("#6a5f51", 0.8), box: c("#7b6f60", 0.8), wheel: c("#3f3832", 0.75), tyre: c("#6f6962", 0.55), underframe: c("#232323", 0.85), trough: c("#3d3630", 0.85), troughLight: c("#564b40", 0.8),
  spring: c("#3b352f", 0.75), springLight: c("#6a5f52", 0.75), steel: c("#8f9293", 0.45), stepBar: c("#85796a", 0.65), rubberStack: c("#3f3932", 0.9), rust: c("#7a4f36", 0.8), pipe: c("#85796a", 0.75), guard: c("#3b3835", 0.8), hose: c("#1d1e20", 0.85), signal: c("#c0282c", 0.5), valve: c("#6b6d6c", 0.6),
  bufferHead: c("#35373a", 0.7), bufferWear: c("#2c2e30", 0.5), coupling: c("#37332e", 0.75),
  pantograph: c("#3d3b3a", 0.65), pantoArm: c("#34363a", 0.6), pantoSpring: c("#55585b", 0.5), horn: c("#7d8184", 0.45), insulator: c("#332c28", 0.5), coneGrey: c("#6b7073", 0.6), lead: c("#25272a", 0.8), coil: c("#2b2d30", 0.6), line: c("#7f9288", 0.5),
};

interface LiveryNs1700 extends Ns1700Paint {
  title: string;
  palette: Record<string, MaterialSpec>;
  /** The photograph the paint and the running number are read from (assets/ns-1700). */
  photo: string;
  /** The fan housings beside the air conditioners. */
  housing: boolean;
}

export const NS1700_LIVERIES: Record<string, LiveryNs1700> = {
  yellowGrey: {
    title: "NS yellow, grey", number: "1768", uic: "NL NS 91 84 1560768-1", photo: "photo-spoorwegmuseum-loc-1768.jpg",
    palette: {
      body: c("#f6b91c", 0.45), cabBand: c("#3c4248", 0.5), sill: c("#4b535c", 0.6), sillEdge: c("#565f68", 0.6), beam: c("#434a51", 0.65), beamGear: c("#3a4046", 0.65), hanger: c("#4b535c", 0.65),
      lipEdge: c("#c38f16", 0.6), roof: c("#575e65", 0.7), roofSeam: c("#31363a", 0.8), grilleFrame: c("#33383d", 0.6), slat: c("#3f454a", 0.7), grillePost: c("#565d63", 0.6),
      rail: c("#a79c7f", 0.45), bufferCase: c("#8d8a82", 0.6), cooler: c("#50565c", 0.6), coolerEdge: c("#454b51", 0.6), fanBox: c("#4e555c", 0.6), driveBox: c("#7d8082", 0.65),
      hood: c("#8f908b", 0.65), hoodEnd: c("#b3b2aa", 0.6), hoodSlat: c("#b09c80", 0.7), hoodPost: c("#8a5a3a", 0.75),
    },
    skin: { nose: [[FOOT, SHELF, "body"]], cab: [[FOOT, SHELF, "body"], [SHELF, HEAD_Y, "cabBand"]], wall: [[FOOT, HEAD_Y, "body"]] },
    housing: true, cabField: true, db: false, rail: "rail", screenRail: "wiper", plateInk: "ink",
    lampPanel: "cabBand",
  },
  railion: {
    title: "Railion red", number: "1616", uic: "91 84 1001616-9 NL-RN", photo: "photo-db-cargo-1616-with-the-nedmag-train-to-hermalle-sous-huy-327.jpg",
    palette: {
      body: c("#d3221f", 0.45), cabBand: c("#d3221f", 0.45), sill: c("#5d6b6e", 0.6), sillEdge: c("#687679", 0.6), beam: c("#4a4f52", 0.65), beamGear: c("#3f4447", 0.65), hanger: c("#5d6b6e", 0.65), groove: c("#5e1513", 0.7),
      lipEdge: c("#8f1a18", 0.6), roof: c("#5f6b6c", 0.7), roofSeam: c("#343b3c", 0.8), grilleFrame: c("#4d595b", 0.6), slat: c("#555349", 0.7), grillePost: c("#6c6a5d", 0.6),
      screenBox: c("#b51d1b", 0.5), rail: c("#b9aca3", 0.45), bufferCase: c("#4d4946", 0.65), cooler: c("#474747", 0.65), coolerEdge: c("#383839", 0.65), fanBox: c("#4a4542", 0.6), driveBox: c("#4e4a46", 0.7),
      hood: c("#77716c", 0.7), hoodEnd: c("#a09a94", 0.65), hoodSlat: c("#b49a80", 0.7), hoodPost: c("#5e463a", 0.75),
    },
    skin: { nose: [[FOOT, SHELF, "body"]], cab: [[FOOT, HEAD_Y, "body"]], wall: [[FOOT, HEAD_Y, "body"]] },
    housing: false, cabField: false, db: true, rail: "rail", screenRail: "body", plateInk: "white",
    lampPanel: "body",
  },
};

export const NS1700_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(NS1700_LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): LiveryNs1700 => NS1700_LIVERIES[resolveParams(NS1700_PARAMS, v).livery!]!;

/** The NS 1600 / 1700 in a livery. */
export function ns1700(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), m = new MeshBuilder({ ...PALETTE, ...l.palette });
  m.scope("body", () => ns1700Body(m, l));
  for (const e of [-1, 1]) m.scope(e > 0 ? "front cab" : "rear cab", () => ns1700Front(m, e, l));
  m.scope("underframe", () => ns1700Under(m));
  m.scope("roof equipment", () => ns1700Roof(m, l.housing));
  return m;
}

/** The distant model: the same nose, shelf, lip and roof from the tables, the hood and the grille. */
export function ns1700Lod(v?: ParamValues, budget = 100): MeshBuilder {
  const l = liveryOf(v), small = (w: LodRect): LodRect => ({ ...w, optional: (w.u[1] - w.u[0]) * (w.y[1] - w.y[0]) });
  const parts: LodPart[] = [
    { draw: (m) => m.scope("running gear", () => { for (const x of [-PIVOT, PIVOT]) lodBogie(m, x, HALF_BASE + WHEEL_R + 0.2, SILL); }) },
    { draw: (m) => m.scope("resistor hood", () => lodRoofBox(m, "hood", HOOD.ridge[0] - 0.2, HOOD.ridge[1] + 0.2, 0.86, 0.5, CROWN - 0.1, 4.275)) },
    // the filter grilles and the cabs' dark fields as plates on the walls: bands in the shell would cost the nose's folds
    { draw: (m) => m.scope("plates", () => { for (const s of [-1, 1]) {
      if (l.cabField) surfaceDecal(m, "cabBand", wallAt(s, W), [0, 0, s], [rect(-7.5, SHELF, -6.72, HEAD_Y), rect(6.72, SHELF, 7.5, HEAD_Y)], 0.02);
      surfaceDecal(m, "louvre", wallAt(s, W), [0, 0, s], [rect(-GRILLE.x, GRILLE.y[0], GRILLE.x, GRILLE.y[1])], 0.02);
    } }) },
  ];
  const wall: readonly LodBand[] = [[0, FOOT, "sill"], [FOOT, EAVE, "body"], [EAVE, 5, "roof"]];
  const cab: readonly LodBand[] = l.db ? wall : [[0, FOOT, "sill"], [FOOT, SHELF, "body"], [SHELF, HEAD_Y, "cabBand"], [HEAD_Y, EAVE, "body"], [EAVE, 5, "roof"]];
  return fitLod({
    palette: { ...PALETTE, ...l.palette },
    shells: [{
      y0: BEAM_Y + 0.1, tip: [[BEAM_Y + 0.1, BEAM], [FOOT, 8.2], [2.12, 8.36], [2.39, 8.27], [SHELF, 7.755], [HEAD_Y, 7.9], [EAVE, 7.85], [SHOULDER, 7.68]],
      hw: [[BEAM_Y + 0.1, W], [HEAD_Y, W], [EAVE, 1.43], [SHOULDER, 1.22]],
      side: wall, end: cab, roof: "roof",
      endWindows: windowBands([-1, 1].map((s) => ({ u: s > 0 ? [SCREEN.z[0], SCREEN.z[1]] as const : [-SCREEN.z[1], -SCREEN.z[0]] as const, y: SCREEN.y })), 0.4),
      sideWindows: [small({ u: [DOOR.window[0], DOOR.window[1]], y: [DOOR.window[2], DOOR.window[3]], mat: "lodGlass", mirror: true })],
    }],
    parts,
  }, budget);
}
