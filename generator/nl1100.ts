// The NS class 1100 (proc-vehicle-ns-1100, Alsthom 1950 - 1956), the Dutch sister of the SNCF BB 8100: a short
// Bo'Bo' 1,500 V DC electric. The body is ns1100Body.ts, the running gear and the roof's equipment ns1100Under.ts, both
// measured on the photographs in assets/ns-1100 (SOURCES.md; docs/models/netherlands-trains.md) and the published
// figures (12.984 m over the buffers, 14.184 m with the collision nose, 2.988 m wide, the roof 3.75 m, the bogie
// pivots 6.0 m apart, 2.95 m wheelbase, 1,250 mm wheels). Here are its two liveries and the distant model:
//
// - `blue`: the turquoise of 1950 with the flat front (1125 as restored, lettered 1122: the number drawn; 1110 in black and white for the shape):
//   the darker band between two brass lines that go round the headlamps, the winged NS shield over the number, the
//   red headstocks hung on the bogies;
// - `yellowGrey`: the yellow and grey of the 1970s with the collision nose ("botsneus") every surviving engine got in
//   1978 - 1981 (1153): the creased yellow nose with three lamps in drums and the black number, the yellow band
//   through the portholes with NS's double arrow at each end, the white number on the grey.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { boxLocoLod, type LocoSpec } from "./boxLocoKit.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import type { Band } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import { CROWN, EAVE, N, W, Y0, ns1100Shell, type Ns1100Paint } from "./ns1100Body.ts";
import { ns1100Pantographs, ns1100Under } from "./ns1100Under.ts";

/** Half the length over the buffers: 12.984 m as built, 14.184 m with the nose. */
const HALF_FLAT = 6.49;
const HALF_NOSE = 7.09;

interface Ns1100Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  paint: Ns1100Paint;
  beam: string;
}

const LIVERIES: Record<string, Ns1100Livery> = {
  blue: {
    title: "NS blue",
    palette: {
      turq: c("#86b8ae", 0.5), turqDark: c("#2f6f64", 0.5), roofT: c("#7a9c96", 0.65), cream: { color: "#d8c79a", metallic: 0.35, roughness: 0.4 },
      brass: { color: "#cdb27c", metallic: 0.4, roughness: 0.38 }, red: c("#c0321f", 0.55), seam: c("#5f8c84", 0.7), shade: c("#5d857d", 0.7),
      screenRim: { color: "#c3bdb2", metallic: 0.45, roughness: 0.38 }, bogie: c("#6b6e77", 0.75), sandBox: c("#8b8d97", 0.6), boxCover: c("#82848e", 0.65),
    },
    paint: { body: "turq", roof: "roofT", screen: "screenRim", port: "screenRim", nose: false, number: "1122", side: [[Y0, EAVE, "turq"], [EAVE, CROWN, "roofT"]] },
    beam: "red",
  },
  yellowGrey: {
    title: "NS yellow, grey",
    palette: {
      grey: c("#56606a", 0.55), yellow: c("#ffc917", 0.5), roofG: c("#41474d", 0.7), nosePaint: c("#ffc917", 0.5), logo: c("#1c1d20", 0.6),
      headstock: c("#2a2c2f", 0.7), seam: c("#3e464e", 0.7), shade: c("#454d55", 0.6), screenRim: c("#3a4047", 0.5), portRim: c("#e0b11c", 0.5),
      leaf: c("#5a5d61", 0.75), leafDark: c("#36383b", 0.8), ledge: c("#74777a", 0.75), lampRim: c("#232529", 0.5), bogie: c("#46484c", 0.8), sandBox: c("#4e5156", 0.7), boxCover: c("#55585c", 0.7),
    },
    paint: { body: "grey", roof: "roofG", screen: "screenRim", port: "portRim", nose: true, number: "1153", side: [[Y0, EAVE, "grey"], [EAVE, CROWN, "roofG"]] },
    beam: "headstock",
  },
};

const SHARED: Record<string, MaterialSpec> = {
  reflector: { color: "#a2a8ac", metallic: 0.5, roughness: 0.3 }, bufferBlack: c("#26282b", 0.6), bufferFace: c("#3a3d41", 0.5), bufferWhite: c("#d9d9d4", 0.55),
  hoseRed: c("#c22a20", 0.5), cable: c("#8a6a34", 0.8), leaf: c("#8a8d95", 0.7), leafDark: c("#5f6168", 0.8), louvre: c("#17191b", 0.9), deck: c("#33373b", 0.8),
  slat: c("#6b7075", 0.7), spring: c("#2f3133", 0.7), wheel: c("#36383b", 0.6), steel: c("#777b80", 0.5), insulatorGrey: c("#6d7074", 0.6), insulatorPale: c("#c9c3b4", 0.4),
};

export const NS1100_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Ns1100Livery => LIVERIES[resolveParams(NS1100_PARAMS, v).livery!]!;

/** The NS 1100 in a livery. */
export function ns1100(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), nose = l.paint.nose;
  const m = new MeshBuilder({ ...KIT_PALETTE, ...SHARED, ...l.palette });
  m.scope("body", () => ns1100Shell(m, l.paint));
  m.scope("running gear", () => ns1100Under(m, { beam: l.beam, buffers: nose ? HALF_NOSE : HALF_FLAT, nose }));
  m.scope("roof equipment", () => ns1100Pantographs(m));
  return m;
}

// --- the distant model -----------------------------------------------------------------------------

type Table = ReadonlyArray<readonly [number, number]>;
const DOME: Table = [[EAVE, N], [3.62, N - 0.12], [CROWN, N - 0.66]];
/** The nose from the side: its foot, the crease, the break, the cab's front over it. */
const NOSED: Table = [[Y0, 6.36], [2.18, 6.473], [2.53, 6.29], [2.66, N], ...DOME];

/** The distant model: the box locomotive kit's, from the same profile and paint; the yellow band runs its whole length. */
export function ns1100Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), p = l.paint, nose = p.nose;
  const lines: Band[] = nose
    ? [[Y0, 2.61, "grey"], [2.61, 3.33, "yellow"], [3.33, CROWN, "roofG"]]
    : [[Y0, 1.96, "turq"], [1.96, 2.15, "turqDark"], [2.15, EAVE, "turq"], [EAVE, CROWN, "roofT"]];
  const front = nose ? 6.4 : N;
  const s: LocoSpec = {
    palette: { ...SHARED, ...l.palette },
    y0: Y0,
    tip: nose ? NOSED : [[Y0, N], ...DOME],
    hw: [[Y0, W], [EAVE, W], [3.62, 1.385], [CROWN, 0.42]],
    endPlan: (_y, w) => [[0, 0], [w, Math.min(0.2, w * 0.3)]],
    corner: "end",
    side: lines,
    end: nose ? [[Y0, 2.66, "yellow"], [2.66, EAVE, "grey"], [EAVE, CROWN, "roofG"]] : [[Y0, EAVE, "turq"], [EAVE, CROWN, "roofT"]],
    roof: p.roof,
    buffers: nose ? HALF_NOSE : HALF_FLAT,
    beam: front,
    frame: { y0: 0.75, y1: Y0, half: front, hw: 1.3, mat: l.beam },
    bogies: [-3, 3].map((xc) => ({ xc, axles: [-1.475, 1.475], wheelR: 0.625, frameTop: 1 })),
    sideItems: [],
    endItems: [{ kind: "window", name: "windscreens", z: [-1.08, 1.08], y: [2.74, 3.38] }],
    roofItems: [{ name: "resistor hood", x: [-1.95, 1.95], w: [0.84, 0.6], y: [CROWN - 0.02, 4.18], mat: "deck" }],
    number: p.number,
  };
  return boxLocoLod(s);
}
