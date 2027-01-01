// The Renfe 319 (proc-vehicle-renfe-319): the GM-EMD Co'Co' diesel-electric as Macosa / Meinfesa
// rebuilt it, 319.2 from 1984 and 319.3 from 1991, with a full-width body and a cab at each end
// (the two-windscreen body of 319.221 - 258 and the 319.3). The shape and its measurements are in
// es319Body.ts, the bogies and the underframe in es319Gear.ts, the references in
// assets/renfe-319/SOURCES.md, the notes in docs/models/spain-trains.md.
//
// Two liveries, each one photographed locomotive (the keys are stored in saved maps):
// - `mercancias`, 319.254: the weathered grey hood, yellow cabs and cant line, the big white
//   "319.254" on a flat panel, the blue and white Renfe mark at the -x cab and Renfe Mercancias'
//   green pictogram at the +x cab;
// - `estrella`, 319.310 heading Estrella coaches in 1993: the dark blue hood, the yellow "319.3" on
//   the horizontally ribbed panel, the blue mark with RENFE on every cab side, green sunscreens.
//   No 319 in the brown and cream Estrella scheme of the two 319.2 of 1984 was found photographed.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { boxLocoLod, shellOf, type LocoSpec } from "./boxLocoKit.ts";
import { KIT_PALETTE, c, lerpTable, shell } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import {
  BEAM, CAB_END, CROWN, EDGE, GRILLES, GUTTER, HALF, HW, LINE, N, SILL, TIP, W, Y0,
  apron, cabSides, endPlan, face, hoodSides, roof, underFace, type BodyStyle,
} from "./es319Body.ts";
import { AXLES, BOGIE_X, WHEEL_R, bogie319, underBody } from "./es319Gear.ts";
import { estrellaMarks, mercanciasMarks } from "./es319Marks.ts";

interface Es319Livery extends BodyStyle {
  title: string;
  palette: Record<string, MaterialSpec>;
}

const LIVERIES: Record<string, Es319Livery> = {
  estrella: {
    title: "Estrella", kind: "estrella", number: "319.310.9", ribbed: true, greenBand: true, octagon: false,
    palette: {
      hood: c("#1f2937", 0.5), panel: c("#222d3c", 0.5), lower: c("#37454f", 0.6), apronShade: c("#2b363d", 0.6), ledge: c("#5d7486", 0.5),
      yellow: c("#f4c800", 0.45), yellowDark: c("#a88c10", 0.6), roofGrey: c("#77828d", 0.6), rib: c("#33465a", 0.5), ribShade: c("#131b26", 0.6),
      slat: c("#3a5470", 0.5), numeral: c("#f2c300", 0.45), logoBlue: c("#1f37a0", 0.5), ink: c("#1b1c20", 0.6), cabWord: c("#1b1c20", 0.6), meshFin: c("#20262c", 0.7),
      intake: c("#0e1217", 0.85), intakeFrame: c("#151c26", 0.7), intakeFin: c("#1c242e", 0.7),
    },
  },
  mercancias: {
    title: "Renfe Mercancias", kind: "mercancias", number: "319.254.9", ribbed: false, greenBand: false, octagon: true,
    palette: {
      hood: c("#5c656c", 0.6), panel: c("#65727b", 0.6), lower: c("#56564f", 0.7), apronShade: c("#474841", 0.7), ledge: c("#6b6d68", 0.6),
      yellow: c("#e3b21c", 0.5), yellowDark: c("#8d7420", 0.65), roofGrey: c("#8f9ba2", 0.65), rib: c("#6d7276", 0.6), ribShade: c("#4a4f53", 0.6),
      slat: c("#868780", 0.6), numeral: c("#e6dcc6", 0.5), logoBlue: c("#3f6f9e", 0.55), ink: c("#1d1e20", 0.6), meshFin: c("#8b9398", 0.6),
      intake: c("#232524", 0.85), intakeFrame: c("#4b4f50", 0.7), intakeFin: c("#3d403e", 0.75),
      cabWord: c("#55604f", 0.6), mGreen: c("#2f9b7a", 0.5), mPale: c("#c3d08a", 0.5),
    },
  },
};

/** What both liveries share. */
const COMMON: Record<string, MaterialSpec> = {
  rubber: c("#1c1e20", 0.7), rim: c("#b4b8ba", 0.35), louvre: c("#17191b", 0.85), groove: c("#191b1e", 0.8), doorSeam: c("#7d6a14", 0.6),
  silver: c("#aeb2b3", 0.4), railDark: c("#1d2022", 0.5), sunscreen: { ...c("#3c9a52", 0.3), glass: true }, boxShade: c("#8a7210", 0.6),
  marker: c("#c23a22", 0.45), amber: c("#d9a441", 0.45), white: c("#efeee8", 0.5),
  underframe: c("#26282a", 0.8), gear: c("#3c3a33", 0.8), gearLight: c("#4f4c42", 0.75), tank: c("#45423a", 0.75), fitting: c("#6f6c62", 0.6), spring: c("#625d51", 0.65),
  tyre: c("#65615b", 0.5), wheel: c("#4a453d", 0.7), steel: c("#5d5e5c", 0.5),
  bufferHead: c("#4d4a45", 0.65), bufferWear: c("#6a6f72", 0.5), plough: c("#5e6568", 0.6), ploughEdge: c("#9aa3a7", 0.5), hose: c("#202224", 0.8),
  horn: c("#7a6a1c", 0.55), roofFrame: c("#33352f", 0.75), roofMesh: c("#33383c", 0.8),
};

export const ES319_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Es319Livery => LIVERIES[resolveParams(ES319_PARAMS, v).livery!]!;

/** The body as the box kit describes it: the shell's source, and all the distant model needs. */
function spec(l: Es319Livery): LocoSpec {
  return {
    palette: { ...COMMON, ...l.palette },
    y0: Y0, tip: TIP, hw: HW, endPlan, corner: "end",
    side: [[Y0, SILL, "lower"], [SILL, GUTTER, "hood"], [GUTTER, LINE, "yellow"], [LINE, 4.6, "roofGrey"]],
    end: [[Y0, SILL, "apronShade"], [SILL, 4.6, "yellow"]],
    roof: "roofGrey",
    buffers: HALF, beam: BEAM, bareEnds: true,
    frame: { y0: 1.3, y1: Y0 + 0.01, half: BEAM, hw: W - 0.02, mat: "lower" },
    bogies: [-1, 1].map((e) => ({ xc: e * BOGIE_X, axles: AXLES.map((a) => e * a), wheelR: WHEEL_R, frameTop: 1.1 })),
    sideItems: [
      { kind: "window", name: "cab window", x: [8.12, 9.02], y: [3.02, 3.71], mirror: true },
      { kind: "paint", name: "intake", x: [GRILLES[0]![0], GRILLES[1]![1]], y: [2.14, 3.12], mat: "intake" },
    ],
    endItems: [
      { kind: "window", name: "windscreen right", z: [0.14, 1.32], y: [3.12, 3.84], mat: "rubber" },
      { kind: "window", name: "windscreen left", z: [-1.32, -0.14], y: [3.12, 3.84], mat: "rubber" },
    ],
    roofItems: [],
    underItems: [[-2.49, 2.5, 0.38, 1.25, 1.4]],
    number: l.number,
  };
}

/** The Renfe 319 in a livery. */
export function renfe319(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), s = spec(l), sp = shellOf(s);
  const m = new MeshBuilder({ ...KIT_PALETTE, ...s.palette });
  m.scope("body", () => {
    m.scope("shell", () => shell(m, sp));
    hoodSides(m, sp, l);
    cabSides(m, sp);
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front end" : "rear end", () => {
        m.scope("face", () => face(m, sp, l, e));
        apron(m, e);
        underFace(m, l, e);
      });
    m.scope("marks", () => (l.kind === "mercancias" ? mercanciasMarks(m, sp, l) : estrellaMarks(m, sp, l)));
  });
  m.scope("roof", () => roof(m));
  m.scope("underframe", () => underBody(m, l));
  m.scope("bogies", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie319(m, e * BOGIE_X, e));
  });
  return m;
}

/** The distant model: the same profile and bands in the kit's box locomotive, the yellow cabs laid over it. */
export function renfe319Lod(v?: ParamValues): MeshBuilder {
  const m = boxLocoLod(spec(liveryOf(v)), 78);
  const x1 = N - 0.05, xr = lerpTable(TIP, EDGE), wr = lerpTable(HW, EDGE), d = 0.012;
  m.scope("cab paint", () => {
    for (const e of [-1, 1]) {
      for (const sd of [-1, 1]) {
        const z = sd * (W + d);
        const q = (a: number, b: number, y0: number, y1: number): void => m.facets("yellow", [[e * a, y0, z], [e * b, y0, z], [e * b, y1, z], [e * a, y0, z], [e * b, y1, z], [e * a, y1, z]], [0, 0, sd]);
        q(CAB_END, x1, SILL, 3.02);
        q(CAB_END, 8.12, 3.02, GUTTER);
      }
      const a = e * CAB_END, b = e * xr, y = CROWN + 0.1;
      m.facets("yellow", [[a, y, -wr], [b, y, -wr], [b, y, wr], [a, y, -wr], [b, y, wr], [a, y, wr]], [0, 1, 0]);
    }
  });
  return m;
}
