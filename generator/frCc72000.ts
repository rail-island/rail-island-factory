// The SNCF CC 72000 (proc-vehicle-sncf-cc72000): Alsthom's C'C' diesel-electric of
// 1967 - 1974 (92 built, 72001 - 72092), Paul Arzens's "nez casse" on the SACM AGO V16
// ESHR engine (2,650 kW, 140 or 160 km/h, two monomotor bogies with their two gear
// ratios): 20.19 m over the buffers, 2.952 m wide, 4.29 m high, 114 t. The ends are in
// frCc72000Nose.ts, the sides, roof and running gear in frCc72000Car.ts, each with what it
// was measured on (assets/sncf-cc72000/SOURCES.md).
//
// Liveries: the "bleue diesel" of 1967 (key `blueWhite`, 72084 as restored): steel blue nose
// and lower side, the nearly black blue field and cab, white skirt, lines, stripes, flashes and
// visor, the silver-grey roof; and the "Multiservices rouge" or Corail+ scheme that 72030, 72038,
// 72040, 72068 and 72078 wore (key `multiservice`, 72068). No free photograph of a CC 72000 in it
// was found: it is drawn after the same scheme on the sister BB 22387.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { boxLocoLod, type LocoSpec } from "./boxLocoKit.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import type { Band } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import { BROW, CROWN, DEEP, FOOT, LEDGE, SHOULDER, SHOULDER_Z, SILL, W, WALL_TOP, ends, shell, type BodyPaint } from "./frCc72000Nose.ts";
import { AXLES, BOGIE_X, DOOR, WHEEL_R, gear, roof, sides, type Scheme } from "./frCc72000Car.ts";

interface Cc72000Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  paint: BodyPaint;
  lodSide: readonly Band[];
  lodEnd: readonly Band[];
  number: string;
  scheme: Scheme;
  /** The photograph the paint is read from. */
  photo: string;
}

const WHITE = c("#e6e6e0");
const RED = c("#c0242c", 0.35);

export const CC72000_LIVERIES: Record<string, Cc72000Livery> = {
  blueWhite: {
    title: "Blue and white",
    palette: {
      body: c("#527790", 0.4), box: c("#426379", 0.45), dark: c("#232d33", 0.45), cabBlue: c("#263a47", 0.4), deepSide: c("#586167", 0.6), white: WHITE,
      roofGrey: c("#929ca5", 0.55), dome: c("#9ba5ac", 0.55), crown: c("#929ca5", 0.55), cover: c("#aeb4b6", 0.6), rib: c("#46525a", 0.5), groove: c("#1a2126", 0.7),
      pod: WHITE, plateField: c("#a51f2b", 0.4), logo: c("#7f1f2b", 0.4), ink: WHITE, rail: c("#5b8099", 0.45), ring: c("#cfcfc8", 0.5), ledge: c("#647a88", 0.6), lampBoxGrey: c("#858c90", 0.55),
    },
    paint: {
      face: [[0, 1.53, "box"], [1.53, 2.06, "white"], [2.06, 9, "body"]], low: [[0, 9, "box"]], lowSide: [[0, SILL + 0.001, "deepSide"], [SILL + 0.001, 9, "white"]],
      side: [[0, 9, "body"]], bonnet: "body", cab: "cabBlue", visor: "white", brow: "white", dome: "dome", roof: "roofGrey", crown: "crown",
    },
    lodSide: [[0, LEDGE, "white"], [LEDGE, BROW, "body"], [BROW, WALL_TOP, "dark"], [WALL_TOP, 4.4, "roofGrey"]],
    lodEnd: [[0, LEDGE, "box"], [LEDGE, BROW, "white"], [BROW, FOOT, "body"], [FOOT, WALL_TOP, "cabBlue"], [WALL_TOP, 4.4, "roofGrey"]],
    number: "72084", scheme: "bleue", photo: "photo-cc-72084-noyelles-2021.jpg",
  },
  multiservice: {
    title: "Multiservice",
    palette: {
      body: { color: "#a9aeb2", metallic: 0.45, roughness: 0.38 }, box: c("#4f555b", 0.55), dark: c("#4b453c", 0.6), cabGrey: c("#63696e", 0.5), deepSide: c("#71777b", 0.6), white: c("#e9eaea"),
      red: RED, bandGrey: c("#565b60", 0.45), lowGrey: c("#8f9599", 0.5), roofGrey: c("#71777c", 0.6), dome: c("#71777c", 0.6), crown: c("#666c70", 0.65), cover: c("#7b8185", 0.6), rib: c("#7c7466", 0.55), groove: c("#3a3e42", 0.7),
      pod: RED, plateField: RED, logo: RED, ink: c("#3b5f9a", 0.5), rail: c("#c3c7ca", 0.4), ring: c("#a6abaf", 0.5), ledge: c("#a33036", 0.5), lampBoxGrey: c("#858c90", 0.55),
    },
    paint: {
      face: [[0, 1.5, "box"], [1.5, 2.0, "red"], [2.0, 9, "bandGrey"]], low: [[0, 9, "box"]], lowSide: [[0, SILL + 0.001, "deepSide"], [SILL + 0.001, 9, "lowGrey"]],
      side: [[0, 2.0, "lowGrey"], [2.0, 9, "body"]], bonnet: "body", cab: "cabGrey", visor: "body", brow: "body", dome: "dome", roof: "roofGrey", crown: "crown",
    },
    lodSide: [[0, BROW, "lowGrey"], [BROW, WALL_TOP, "body"], [WALL_TOP, 4.4, "roofGrey"]],
    lodEnd: [[0, LEDGE, "box"], [LEDGE, BROW, "red"], [BROW, FOOT, "body"], [FOOT, WALL_TOP, "cabGrey"], [WALL_TOP, 4.4, "roofGrey"]],
    number: "72068", scheme: "multiservice", photo: "photo-bb-22387-a-amiens-5-mai-2014.jpg",
  },
};

export const CC72000_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(CC72000_LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Cc72000Livery => CC72000_LIVERIES[resolveParams(CC72000_PARAMS, v).livery!]!;

const paletteOf = (l: Cc72000Livery): Record<string, MaterialSpec> => ({
  ...KIT_PALETTE,
  louvre: c("#1d2226", 0.85), louvreFrame: c("#7d868d", 0.6), slat: c("#818b92", 0.6), fanHatch: c("#2c3033", 0.8), soot: c("#3a3937", 0.9),
  bogie: c("#35332f", 0.85), bogieLight: c("#57534b", 0.8), gear: c("#4a4741", 0.8), steel: c("#8b8f90", 0.45), spring: c("#33312b", 0.75), wheel: c("#45433f", 0.65),
  underframe: c("#232322", 0.88), tank: c("#5b5952", 0.6), strap: c("#3f3e3a", 0.7), locker: c("#77786f", 0.65), horn: c("#2b2d2f", 0.5), motor: c("#5c5d58", 0.7), bracketRust: c("#8a4a35", 0.7), wiper: c("#26292b", 0.6),
  chrome: { color: "#7f878b", metallic: 0.5, roughness: 0.3 }, reflector: c("#c22a28", 0.4), buffer: c("#3b3d3f", 0.75), wear: c("#4c4a47", 0.8),
  hose: c("#1b1c1e", 0.8), pipe: c("#b6b8b4", 0.5), cock: c("#c22a28", 0.5),
  ...l.palette,
});

/** The CC 72000 in a livery. */
export function sncfCc72000(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder(paletteOf(l));
  m.scope("body", () => shell(m, l.paint));
  m.scope("ends", () => ends(m, { number: l.number, disc: l.scheme === "bleue", plateRim: l.scheme === "bleue" ? "white" : "red", lampBox: "lampBoxGrey" }));
  m.scope("sides", () => sides(m, l.scheme, l.number));
  m.scope("roof equipment", () => roof(m));
  m.scope("running gear", () => gear(m));
  return m;
}

/** The distant model's profile: the leaning face, the bonnet, the cab front under its visor, the domed cab roof. */
function farSpec(l: Cc72000Livery): LocoSpec {
  const y0 = SILL - 0.1;
  return {
    palette: paletteOf(l),
    y0,
    tip: [[y0, 9.6], [BROW, 9.77], [2.56, 9.5], [FOOT, 9.12], [WALL_TOP, 9.35], [SHOULDER, 8.0]],
    hw: [[y0, W], [WALL_TOP, W], [SHOULDER, SHOULDER_Z]],
    endPlan: () => [[0, 0], [1.25, 0.11], [W, 0.29]],
    corner: "end",
    side: l.lodSide, end: l.lodEnd, roof: "crown",
    buffers: 10.095, beam: 9.6,
    frame: { y0: DEEP, y1: y0, half: 9.3, hw: 1.42, mat: "underframe" },
    bogies: [-BOGIE_X, BOGIE_X].map((xc) => ({ xc, axles: [...AXLES], wheelR: WHEEL_R, frameTop: 1.0 })),
    sideItems: [{ kind: "window", name: "door window", x: [7.56, 7.95], y: DOOR.win, mirror: true }],
    endItems: [{ kind: "window", name: "windscreens", z: [-1.22, 1.22], y: [FOOT + 0.04, WALL_TOP - 0.02] }],
    roofItems: [{ name: "covers", x: [-7.0, 7.15], w: [0.75, 0.6], y: [SHOULDER - 0.01, CROWN], mat: "fanHatch" }],
    underItems: [[-2.83, 3.34, 0.4, DEEP, 1.38]],
    number: l.number,
  };
}

/** The distant model: the kit's box locomotive from the same profile and paint. */
export function sncfCc72000Lod(v?: ParamValues): MeshBuilder {
  return boxLocoLod(farSpec(liveryOf(v)));
}
