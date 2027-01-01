// The SNCF BB 67400 (proc-vehicle-sncf-bb67400): Brissonneau et Lotz / MTE's B'B'
// diesel-electric of 1969 - 1975 (232 built, the SEMT Pielstick 16 PA 4 engine), a cab at each
// end, the radiator at the +x one: 17.09 m over the buffers, 2.94 m wide, 4.14 m high, 1,260 mm
// wheels on Y 217 bogies of 2.50 m wheelbase; 83.3 t, 1,765 kW, 140 km/h. The body is in
// frBb67400Body.ts, the running gear and headstocks in frBb67400Gear.ts, each with what it was
// measured on (assets/sncf-bb67400/SOURCES.md; docs/models/france-trains.md).
//
// One photographed locomotive a livery (the keys are stored in saved maps): `blueWhite` is 67587
// (Amiens, 2014), the blue scheme of 1969 with the two white bands at the -x cab, the single
// band with its pointed ends at the +x cab and the navy arrow edged in white round the radiator
// grille; `fret` is 467579 (Amiens, 2011), green at the radiator end, the leaning white field with
// "FRET", grey beyond it, the dark grey skirt and a snow plough.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { boxLocoLod, type LocoSpec } from "./boxLocoKit.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import type { Band } from "./cd163.ts";
import { lodSideBox } from "./lodKit.ts";
import { enumParam } from "./emuParts.ts";
import { GRILLE, WALL, bb67400Body, type Scheme } from "./frBb67400Body.ts";
import { BOGIE_X, HALF_BASE, WHEEL_R, bb67400Gear } from "./frBb67400Gear.ts";

type Table = ReadonlyArray<readonly [number, number]>;

interface Bb67400Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  number: string;
  scheme: Scheme;
}

const GEAR: Record<string, MaterialSpec> = {
  rubber: c("#1f2124", 0.6), rim: c("#a7abad", 0.4), seam: c("#2b3138", 0.7), louvre: c("#1a1c1e", 0.85), louvreSlat: c("#4d545a", 0.6), louvreFrame: c("#3b4249", 0.65),
  headstock: c("#34363a", 0.8), bogie: c("#37373a", 0.85), casting: c("#4d4a47", 0.85), castingLight: c("#5f5b56", 0.85), rubberBlock: c("#2a2a2c", 0.9), spring: c("#56524d", 0.75),
  steel: c("#55585c", 0.5), wheel: c("#3c3a39", 0.7), gear: c("#3a3c40", 0.75), hose: c("#232426", 0.8), bufferHead: c("#3b3d41", 0.6), plough: c("#3a3b3d", 0.8),
  underframe: c("#242628", 0.85), tank: c("#2c2e31", 0.8), soot: c("#1b1c1d", 0.95), lampRing: c("#3d4349", 0.5), arch: c("#3f4953", 0.7), soffit: c("#121416", 0.95), bezel: c("#6d7477", 0.45),
  sncfRed: c("#d3173f", 0.45), sncfPurple: c("#8c1a63", 0.45), castGrey: c("#9aa0a4", 0.5),
};

const LIVERIES: Record<string, Bb67400Livery> = {
  blueWhite: {
    title: "Blue and white",
    palette: {
      body: c("#3f6788", 0.45), navy: c("#23394e", 0.45), shade: c("#14202c", 0.7), joint: c("#26425b", 0.7), white: c("#eff0ec", 0.45), skirt: c("#3f6788", 0.5), roofBody: c("#485763", 0.6), dome: c("#4d6478", 0.55),
      cover: c("#3f4e5b", 0.65), scoop: c("#485763", 0.6), grilleFrame: c("#23394e", 0.5), grilleSlat: c("#4a5259", 0.6), handrail: c("#33587a", 0.5), seam: c("#2f5070", 0.6), doorFrame: c("#35495b", 0.5), smallSlat: c("#3c5063", 0.6),
    },
    number: "67587",
    scheme: "blue",
  },
  fret: {
    title: "Fret",
    palette: {
      body: c("#a0a3aa", 0.5), green: c("#2fa871", 0.45), greenDark: c("#1c7a50", 0.5), fretGreen: c("#2f9f86", 0.45), white: c("#eeeeea", 0.45), cab: c("#8d8c8b", 0.55), shade: c("#3d3c3b", 0.7), joint: c("#5a5651", 0.7), skirt: c("#817d78", 0.65), skirtTop: c("#9a9a9c", 0.6),
      roofBody: c("#6d7885", 0.6), dome: c("#8b847c", 0.6), cover: c("#76828d", 0.65), cap: c("#c3cdd3", 0.5), scoop: c("#8a8782", 0.6), aerial: c("#a9a79f", 0.6),
      grilleFrame: c("#2fa871", 0.5), grilleSlat: c("#2c8f62", 0.55), handrail: c("#2a8f61", 0.5), ink: c("#4a4d50", 0.55), fretBlue: c("#4a7fb5", 0.5), fretOrange: c("#ee5a35", 0.45), seam: c("#6c6f70", 0.6), doorFrame: c("#a3a29f", 0.5), smallSlat: c("#d6d6d2", 0.6),
    },
    number: "467579",
    scheme: "fret",
  },
};

export const BB67400_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Bb67400Livery => LIVERIES[resolveParams(BB67400_PARAMS, v).livery!]!;

/** The BB 67400 in a livery. */
export function sncfBb67400(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder({ ...KIT_PALETTE, ...GEAR, ...l.palette });
  bb67400Body(m, l.scheme, l.number);
  bb67400Gear(m, l.scheme);
  return m;
}

// --- the distant model -----------------------------------------------------------------------------

const Y0 = 0.89, FACE = 8.13;
/** The cab's centre line [y, |x|]: the face, the screens leaning back from the ledge, the roof's edge over them, the dome. */
const LOD_TIP: Table = [[Y0, FACE], [2.48, FACE], [3.19, 7.7], [3.42, 7.82], [3.7, 7.35], [4.06, 6.5]];
const LOD_HW: Table = [[Y0, WALL], [2.48, WALL], [3.19, WALL], [3.42, 1.42], [3.7, 1.2], [4.06, 0.3]];

function lodSpec(l: Bb67400Livery): LocoSpec {
  const blue = l.scheme === "blue";
  const end: Band[] = blue
    ? [[Y0, 1.345, "headstock"], [1.345, 1.665, "body"], [1.665, 2.19, "white"], [2.19, 2.48, "body"], [2.48, 3.19, "navy"], [3.19, 3.42, "body"], [3.42, 4.4, "dome"]]
    : [[Y0, 1.345, "headstock"], [1.345, 2.48, "green"], [2.48, 3.42, "cab"], [3.42, 4.4, "dome"]];
  const wall: Band[] = blue
    ? [[Y0, 1.03, "body"], [1.03, 1.28, "white"], [1.28, 2.56, "body"], [2.56, 3.15, "navy"], [3.15, 3.42, "body"], [3.42, 4.4, "roofBody"]]
    : [[Y0, 1.345, "skirt"], [1.345, 3.42, "body"], [3.42, 4.4, "roofBody"]];
  return {
    palette: { ...GEAR, ...l.palette },
    y0: Y0, tip: LOD_TIP, hw: LOD_HW,
    endPlan: (_y, w) => [[0, 0], [w - 0.4, 0.08], [w, 0.5]],
    corner: "end", side: wall, end, roof: "roofBody",
    buffers: 8.545, beam: 8.1,
    frame: { y0: Y0 - 0.01, y1: Y0 + 0.01, half: 3.2, hw: WALL - 0.04, mat: "skirt" },
    bogies: [-BOGIE_X, BOGIE_X].map((xc) => ({ xc, axles: [-HALF_BASE, HALF_BASE], wheelR: WHEEL_R, frameTop: Y0 })),
    sideItems: [{ kind: "window", name: "cab window", x: [6.65, 7.12], y: [2.55, 3.15], mirror: true }],
    endItems: [1, -1].map((s) => ({ kind: "window" as const, name: "windscreen", z: s > 0 ? [0.11, 1.05] as const : [-1.05, -0.11] as const, y: [2.55, 3.13] as const })),
    roofItems: [],
    number: l.number,
  };
}

/** The distant model: the cabs' profile, the body down between the bogies, the scheme's bands and fields, the grille. */
export function sncfBb67400Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = boxLocoLod(lodSpec(l), l.scheme === "fret" ? 68 : 72);
  // the roof's rim standing out over the screens
  m.scope("rim", () => {
    const mat = l.scheme === "blue" ? "body" : "cab", [y0, y1, w, back] = [3.18, 3.42, 1.4, 7.2];
    for (const e of [1, -1]) {
      const q = (x: number, y: number, z: number): Vec3 => [e * x, y, z];
      m.facets(mat, [q(7.83, y0, -w), q(7.83, y0, w), q(7.62, y1, w), q(7.83, y0, -w), q(7.62, y1, w), q(7.62, y1, -w)], [e, 0, 0]);
      m.facets("soffit", [q(7.83, y0, -w), q(7.83, y0, w), q(7.45, y0, w), q(7.83, y0, -w), q(7.45, y0, w), q(7.45, y0, -w)], [0, -1, 0]);
      for (const s of [1, -1]) m.facets(mat, [q(7.83, y0, s * w), q(back, y0, s * (WALL + 0.05)), q(back, y1, s * WALL), q(7.83, y0, s * w), q(back, y1, s * WALL), q(7.62, y1, s * w)], [0, 0, s]);
    }
  });
  // the skirt coming down between the bogies
  m.scope("skirt", () => lodSideBox(m, "skirt", [[-2.55, 0.5], [2.55, 0.5], [3.0, Y0 + 0.01], [-3.0, Y0 + 0.01]], 0.04 - WALL, WALL - 0.04));
  m.scope("side fields", () => {
    for (const s of [1, -1]) {
      const z = s * (WALL + 0.014);
      const quad = (mat: string, a: readonly [number, number, number], b: readonly [number, number, number]): void => {
        const q = (x: number, y: number): Vec3 => [x, y, z];
        m.facets(mat, [q(a[0], a[2]), q(a[1], a[2]), q(b[1], b[2]), q(a[0], a[2]), q(b[1], b[2]), q(b[0], b[2])], [0, 0, s]);
      };
      if (l.scheme === "blue") quad("navy", [GRILLE.x0 - 0.5, 6.0, 1.5], [GRILLE.x0 - 0.5, 5.6, 2.57]);
      else {
        quad("green", [3.0, 7.5, 1.35], [2.1, 6.1, 3.15]);
        quad("white", [-0.2, 3.0, 1.35], [-1.15, 2.1, 3.15]);
      }
    }
  });
  return m;
}
