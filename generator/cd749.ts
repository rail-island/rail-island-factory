// The CKD T 478.1 / T 478.2 "Bardotka" or "Zamracena" (CD 751 / 752) rebuilt with electric train
// heating as the CD 749: its own design, not a livery of the CD 750. The body is cd749Body.ts, the
// frame and running gear cd749Under.ts, both measured on photographs; this module holds the
// liveries, each read from photographs of the engine whose number it carries (assets/cd-749), puts
// the locomotive together and draws its distant model.

import { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { runningNumber } from "./cd163.ts";
import { paint } from "./dieselParts.ts";
import { BARDOTKA_PALETTE, FOOT, JOINT, cabFront, intake, noseEmblem, roofGear, shell, sideOf, type BardotkaLivery } from "./cd749Body.ts";
import { PIVOT, beamFace, bogieOf, frame, hangers, lowerEnd, underframe } from "./cd749Under.ts";
import type { LodShell } from "./lodKit.ts";
import { locoLod, screen as lodScreen, sideWindows } from "./lodLocos.ts";

const C = (hex: string) => paint(hex);

export const CD749_LIVERIES = {
  // 749 107-9 in Prague, 2019: crimson over light grey, the frame and running gear in one dark grey,
  // the plough and rails red, the shutters closed, the body hung on swing links
  cd749: {
    title: "CD 749",
    source: "cd_749",
    photo: "photo-20190120-ceske-drahy-749107.jpg",
    number: runningNumber("749", "107"),
    numberSource: "749 107-9, photographed in this livery (photo-20190120-ceske-drahy-749107.jpg, photo-749-107-cd.jpg)",
    palette: { red: C("#a81a29"), roofRed: paint("#b32638", 0.45), grey: C("#c3ccd0"), airGrey: paint("#6b6f70", 0.6), frameGrey: paint("#4e5152", 0.65), ploughRed: C("#cf3024"), rim: paint("#c4c8ca", 0.4), badgePink: C("#cf8f94"), hornBrass: C("#cdb98a"), stack: paint("#b9bdbd", 0.6) },
    face: [[FOOT, 2.8, "grey"]],
    cab: [[FOOT, 3.6, "grey"]],
    side: [[FOOT, 2.71, "grey"], [2.71, 3.42, "red"]],
    ledge: "grey",
    screen: "grey",
    trim: "rim",
    roof: "roofRed",
    brow: "roofRed",
    frame: "frameGrey",
    plough: "ploughRed",
    rails: "red",
    screenRails: "red",
    bars: "rim",
    ribsAbove: true,
    shutters: "shut",
    emblemPanel: "grey",
    sidePlate: true,
    badge: "badgePink",
    badgeField: "red",
    emblemInk: "black",
    ventPipe: true,
    exhaustX: -0.75,
    exhaust: "stack",
    horn: "hornBrass",
    hornGap: 0.13,
    gear: "frameGrey",
    bogieEdge: "white",
    hangers: true,
    reservoirs: 1,
    reservoir: "airGrey",
    frameText: "CZ-\u010CD 92 54 2 749 107-9",
  },
  // 749 264-8 in Prague, 2014: green over a cream band and a green skirt, cream noses, the faded
  // maroon roof, rust-red shutters behind the paint, the plough red over yellow
  cd749No264: {
    title: "CD 749 264",
    source: "cd_749",
    photo: "photo-749-264-three-quarter.jpg",
    number: runningNumber("749", "264"),
    numberSource: "749 264-8, photographed in this livery (photo-749-264-side.jpg, photo-749-264-three-quarter.jpg)",
    palette: { green: C("#2b7a58"), cream: C("#e3e2d0"), maroon: paint("#79535b", 0.7), maroonBrow: paint("#74383f", 0.65), airGrey: paint("#66635f", 0.6), frameBlack: paint("#34373d", 0.75), gearGrey: paint("#45484d", 0.8), ploughRed: C("#c23b2c"), yellow: C("#d3a52c"), railRust: C("#b85a3a"), rim: paint("#c4c8ca", 0.4), hornRed: C("#a3525a"), stack: paint("#3b3a42", 0.8) },
    face: [[FOOT, 2.8, "cream"]],
    cab: [[FOOT, 2.75, "cream"], [2.75, 3.6, "green"]],
    side: [[FOOT, 2.03, "green"], [2.03, 2.71, "cream"], [2.71, 3.42, "green"]],
    cabFoot: { mat: "green", pts: [[5.784, FOOT + 0.004], [7.2, FOOT + 0.004], [5.784, 1.99]] },
    ledge: "cream",
    screen: "green",
    trim: "rim",
    roof: "maroon",
    brow: "maroonBrow",
    frame: "frameBlack",
    plough: "ploughRed",
    ploughFoot: "yellow",
    rails: "railRust",
    screenRails: "cream",
    bars: "frameBlack",
    ribsAbove: true,
    shutters: "open",
    emblemPanel: "cream",
    sidePlate: false,
    badge: "maroonBrow",
    badgeField: "white",
    emblemInk: "black",
    ventPipe: false,
    exhaustX: -2.08,
    exhaust: "stack",
    horn: "hornRed",
    hornGap: 0.09,
    gear: "gearGrey",
    hangers: false,
    reservoirs: 2,
    reservoir: "airGrey",
  },
  // 749 121-0 in Brno, 2017: navy over red, the nose's cream band between two red ones under the navy
  // ledge, plain sheet above the ribs, the red shutters open
  cd749No121: {
    title: "CD 749 121",
    source: "cd_749",
    photo: "photo-749-121-front.jpg",
    number: runningNumber("749", "121"),
    numberSource: "749 121-0, photographed in this livery (photo-749-121-front.jpg, photo-749-121-three-quarter.jpg)",
    palette: { navy: C("#2b3672"), navyRoof: paint("#4a5273", 0.55), red: C("#d8342c"), cream: C("#ddd0aa"), airGrey: paint("#666a69", 0.6), gearGrey: paint("#414443", 0.75), rim: paint("#c4c8ca", 0.4), badgePink: C("#e0b4b0"), edge: C("#c3c199"), hornBrass: C("#cdb98a"), stack: paint("#3b3a42", 0.8) },
    face: [[FOOT, 1.9, "red"], [1.9, 2.5, "cream"], [2.5, 2.8, "red"]],
    cab: [[FOOT, 2.74, "red"], [2.74, 3.6, "navy"]],
    side: [[FOOT, 2.71, "red"], [2.71, 3.42, "navy"]],
    ledge: "navy",
    screen: "navy",
    trim: "rim",
    roof: "navyRoof",
    brow: "navy",
    frame: "navy",
    plough: "red",
    rails: "navy",
    screenRails: "navy",
    bars: "navy",
    ribsAbove: false,
    shutters: "open",
    shutterPaint: "red",
    emblemPanel: "red",
    sidePlate: true,
    badge: "red",
    badgeField: "badgePink",
    emblemInk: "white",
    ventPipe: false,
    exhaustX: -0.75,
    exhaust: "stack",
    horn: "hornBrass",
    hornGap: 0.13,
    gear: "gearGrey",
    bogieEdge: "edge",
    hangers: false,
    reservoirs: 1,
    reservoir: "airGrey",
    frameText: "CZ-\u010CD 92 54 2 749 121-0",
  },
} as const satisfies Record<string, BardotkaLivery>;

export const CD749_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "cd749",
  values: Object.entries(CD749_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];

/** The default livery's running number. */
export const CD749_NUMBER = CD749_LIVERIES.cd749.number;

/** The CD 749 Bardotka in one of its liveries; the default is red and grey. */
export function cd749(params?: ParamValues): MeshBuilder {
  const { livery: key } = resolveParams(CD749_PARAMS, params);
  const l: BardotkaLivery = CD749_LIVERIES[key as keyof typeof CD749_LIVERIES];
  const m = new MeshBuilder({ ...BARDOTKA_PALETTE, ...l.palette });
  m.scope("body", () => {
    m.scope("shell", () => shell(m, l));
    m.scope("frame", () => frame(m, l));
    m.scope("roof", () => {
      intake(m, l);
      roofGear(m, l);
    });
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front cab" : "rear cab", () => {
      m.scope("face", () => {
        cabFront(m, e, l);
        noseEmblem(m, e, "black");
        beamFace(m, e, l);
      });
      m.scope("lower end", () => lowerEnd(m, e, l));
    });
  m.scope("sides", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideOf(m, l, s));
  });
  m.scope("bogies", () => {
    m.scope("rear bogie", () => bogieOf(m, -PIVOT, l));
    m.scope("front bogie", () => bogieOf(m, PIVOT, l));
  });
  m.scope("underframe", () => {
    hangers(m, l);
    underframe(m, l);
  });
  return m;
}

/** The CD 749 for distant views (docs/models/lod.md): the nose out to its crest, the brow over the screen, the lamp's wedge, plough, tank and bogies. */
export function cd749Lod(params?: ParamValues, budget = 100): MeshBuilder {
  const { livery: key } = resolveParams(CD749_PARAMS, params);
  const l: BardotkaLivery = CD749_LIVERIES[key as keyof typeof CD749_LIVERIES];
  const nose = l.face.reduce((p, q) => (q[1] - q[0] > p[1] - p[0] ? q : p))[2];
  const body: LodShell = {
    y0: FOOT,
    hw: [[FOOT, 1.475], [3.56, 1.475], [4.27, 0.55]],
    tip: [[FOOT, 7.72], [2.62, 8.02], [2.8, 7.62], [3.56, 7.55], [3.63, 7.84], [4.27, JOINT]],
    side: [...l.side.map(([a, b, mat]): [number, number, string] => [a, b > 3.4 ? 3.56 : b, mat]), [3.56, 5, l.roof]],
    end: [[FOOT, 2.8, nose], [2.8, 3.56, l.screen], [3.56, 5, l.brow]],
    roof: l.roof,
    endWindows: lodScreen(0.05, 1.3, 2.87, 3.55),
    sideWindows: sideWindows([{ u: [5.94, 7.09], y: [2.88, 3.48] }], 0.3, true),
  };
  return locoLod({
    palette: { ...BARDOTKA_PALETTE, ...l.palette },
    shells: [body],
    boxes: [
      { name: "frame", mat: l.frame, x: [-7.65, 7.65], y: [1.3, FOOT], w: 1.48 },
      ...[-1, 1].map((e) => ({ name: "plough", mat: l.plough, x: e > 0 ? [7.0, 7.7] as const : [-7.7, -7.0] as const, y: [0.24, 1.3] as const, w: 1.42, top: false as const, optional: 0.3 })),
      { name: "fuel tank", mat: l.gear, x: [-2.32, 1.1], y: [0.34, 1.3], w: 1.4, top: false, optional: 0.12 },
      ...[-1, 1].map((e) => ({ name: "headlight housing", mat: l.brow, x: e > 0 ? [6.8, 7.88] as const : [-7.88, -6.8] as const, y: [3.62, 4.1] as const, w: 0.25, optional: 0.14 })),
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 1.75, top: 1.3 })),
  }, budget);
}
