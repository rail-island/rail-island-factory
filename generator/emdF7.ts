// The EMD F7 (1949): the A unit with its cab, the cabless B unit and their sets, in
// three railroads' paint (docs/models/us-carbodies.md). The body is lofted on the
// carbody kit (carbodyKit.ts) behind the cab end (emdF7Nose.ts); the Blomberg trucks,
// the stainless grilles, the four fans and two stacks are drawn here. Registered with
// the other North American carbodies (usCarbodies.ts).
//
// d is metres back from the A unit's nose tip (the B unit's front wall). Positions along
// the body are measured from side drawings and photographs (assets/emd-f7/SOURCES.md).

import { MeshBuilder as Builder, ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues } from "./design.ts";
import { exhaust, extrude, paint, roundRect } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { type Pt } from "./sliceLoft.ts";
import { halfSlice, sideAt, sideDecal, sideLettering, sidePanel, type SliceBody } from "./sliceBody.ts";
import { CARBODY_PALETTE, carbody, carbodyShell, endDiaphragm, faceLamps, type CarbodySpec, type Region } from "./carbodyKit.ts";
import { enumParam } from "./emuParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { articulate } from "./tramKit.ts";
import { LOD_GLASS, type LodBand, type LodPart, type LodSections } from "./lodKit.ts";
import { bogieParts, fitUnit, turnBody, type UnitBody } from "./lodUnits.ts";
import { COUPLER_Y, F7_JOIN, between, box, disc, drawF7Nose, f7Coupler, f7Nose, frontText, line, mirror, noseHalf, type F7Nose, type F7NoseStyle, type F7Section } from "./emdF7Nose.ts";

const ft = (feet: number, inches = 0) => Math.round((feet * 0.3048 + inches * 0.0254) * 1000) / 1000;

const F7_LENGTH = ft(50, 8); // 15.44 m over the couplers
const F7B_LENGTH = ft(50, 0); // 15.24 m
/** The nose tip, and a flat end, behind its coupler's face. */
const F7_REACH = 0.32;
const F7_REAR = 0.42;
const F7_BODY = F7_LENGTH - F7_REACH - F7_REAR;
const F7B_BODY = F7B_LENGTH - 2 * F7_REAR;
/** The A unit's truck centres behind its nose tip (30 ft apart, the front one well forward under the cab). */
const F7_TRUCKS = [3.0, 3.0 + ft(30)] as const;
/** The body's foot, the grilles' band under the eaves and the portholes' centre. */
const FOOT = 1.32;
const GRILLE_Y = [3.13, 3.74] as const;
const PORT_Y = 2.73;
const CROWN = 4.28;

/** The flat body: 9 ft 10 in wide, 14 ft high over the roof; no hump over the cab. */
const F7_FLAT: Omit<CarbodySpec, "length" | "edges"> = {
  W: 1.5, Y: 1.36, S: 3.765, C: CROWN, lean: 0.985, arc: 11, roofPower: 2.3, B: FOOT, wl: 1.49, A: 1.335, wa: 1.498, step: 2.4,
};

// --- liveries -------------------------------------------------------------------------------

const F7_PAL = {
  silver: paint("#c4c8cc", 0.35), sillSilver: paint("#b4b8bb", 0.4), warRed: paint("#c01f2a"), warShade: paint("#8d141d"), warYellow: paint("#f3c11a"), yellowShade: paint("#a8820f"), warBlack: paint("#1e1f21"),
  silverSeam: paint("#969ca1", 0.4), truckSilver: paint("#8b9093", 0.6),
  upYellow: paint("#f4b423"), upShade: paint("#b98210"), upGrey: paint("#9fa2a3"), upRed: paint("#c2202c"), upBlue: paint("#1f3a80"), upWhite: paint("#f1f1ec"), upGlare: paint("#8b9c83", 0.9), upDark: paint("#6d7072"),
  spRed: paint("#c02a27"), spShade: paint("#8a1b1a"), spOrange: paint("#ee7a1c"), orangeShade: paint("#b4570f"), spWhite: paint("#eeeee8"), spBlack: paint("#232426"), spRoof: paint("#66696c", 0.6), spBlue: paint("#22335e"),
  truckBlack: paint("#2b2c2e", 0.85),
  f7Mesh: paint("#5d6266", 0.6), f7Slat: paint("#7f858a", 0.45), f7Bar: paint("#c9cdd0", 0.3),
  tread: paint("#5a5d60", 0.7),
} satisfies Record<string, MaterialSpec>;
type Mat = keyof typeof F7_PAL | "underframe";
/** The materials every livery uses beside its paints. */
const F7_COMMON: Record<string, MaterialSpec> = {
  boardBlack: paint("#17181a", 0.45), boardWhite: paint("#f4f4ec", 0.4), reflector: paint("#7d868c", 0.2),
  classLamp: { ...paint("#cfd6d8", 0.2), lamp: { role: "tail" } },
  f7Mesh: F7_PAL.f7Mesh, f7Slat: F7_PAL.f7Slat, f7Bar: F7_PAL.f7Bar, tread: F7_PAL.tread,
};

type Draw = (m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number) => void;

/** An F7's paint. Heights in metres, d behind the A unit's nose tip. */
export interface F7Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  /** Side paint by height, bottom up, behind the cab and on the B unit. */
  bands: ReadonlyArray<readonly [number, number, string]>;
  /** The cab's side paint, from the join back to `cab.d`; its roof's too, back to `cab.roofD`, where a line of `cab.line` crosses the roof. */
  cab: { d: number; bands: ReadonlyArray<readonly [number, number, string]>; roof: string; roofD: number; line?: string };
  roof: string;
  /** Hairline seams between the lower and the upper side panels. */
  seams: { lower: string; upper: string };
  porthole: string;
  /** The trucks, tanks and skirts under the body. */
  trucks: string;
  skirt: string;
  /** The doors' grab rails, the cab's and the engine room's. */
  rails: string;
  lettering: { text: string; d: number; y: number; h: number; mat: string; wide?: boolean };
  numberMat: string;
  nose: Omit<F7NoseStyle, "base">;
  /** The distant model's paint, foot to crown: the side, the cab's side back to `cabD`, the nose. Thin lines do not carry that far. */
  far: { side: readonly LodBand[]; cab: readonly LodBand[]; cabD: number; nose: readonly LodBand[] };
  decals?: Draw;
  bDecals?: Draw;
}

/** A strip along the side from d0 to d1 between lo(d) and hi(d). */
function strip(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, mat: string, d0: number, d1: number, lo: (d: number) => number, hi: (d: number) => number, proud: number, n = 1): void {
  const tris: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const [a, c] = [d0 + ((d1 - d0) * i) / n, d0 + ((d1 - d0) * (i + 1)) / n];
    tris.push([a, lo(a)], [c, lo(c)], [c, hi(c)], [a, lo(a)], [c, hi(c)], [a, hi(a)]);
  }
  sideDecal(m, b, X, s, mat, tris, proud);
}

// Santa Fe's warbonnet, from ATSF 49 and 309

/** The bonnet on the side: its tail behind the first porthole, and the silver panel's round tip reaching forward under it to the cab door. */
const WB = { tongue: [1.755, 2.23] as const, over: 2.345, tip: 3.98, tail: 6.95, corner: 0.42, cab: 3.8, top: GRILLE_Y[0] - 0.02 };

function warbonnet(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number): void {
  // three layers, each the silver field's outline grown: red out to the bonnet's tail, yellow, the black hairline, the silver of the body
  const [y0, y1] = WB.tongue, mid = (y0 + y1) / 2;
  const tongue = (mat: string, g: number, proud: number) => {
    const r = (y1 - y0) / 2 + g, c = WB.tip + (y1 - y0) / 2;
    const h = (d: number) => Math.sqrt(Math.max(0, r * r - Math.max(0, c - d) ** 2));
    strip(m, b, X, s, mat, c - r, c, (d) => mid - h(d), (d) => mid + h(d), proud, 8);
    strip(m, b, X, s, mat, c, WB.tail - WB.corner + 0.02, () => mid - r, () => mid + r, proud);
  };
  // the red bonnet over the tongue, its tail's lower corner rounded, edged in yellow and black
  const bonnet = (mat: string, g: number, proud: number) => {
    const t = WB.tail + g, q = WB.corner + g, lo = 1.63;
    const foot = (d: number) => (d < t - q ? lo : WB.over - g + q - Math.sqrt(Math.max(0, q * q - (d - (t - q)) ** 2)));
    strip(m, b, X, s, mat, WB.cab, t - q, () => lo, () => WB.top, proud);
    strip(m, b, X, s, mat, t - q, t, foot, () => WB.top, proud, 7);
  };
  bonnet("warBlack", 0.115, 0.003);
  bonnet("warYellow", 0.095, 0.006);
  bonnet("warRed", 0, 0.009);
  tongue("warYellow", 0.115, 0.012);
  tongue("warBlack", 0.02, 0.015);
  tongue("silver", 0, 0.018);
}

/** The nose's oval herald with its wings running back along the flanks, the yellow stripe up to the windscreen, and the lettering. */
function santaFeNose(n: F7Nose, on: (mat: string, polys: readonly (readonly Pt[])[], layer: number) => void, m: MeshBuilder): void {
  const [yc, rx, ry] = [1.985, 1.13, 0.4];
  const wing = [1.845, 2.125] as const;
  const zs = [0, 0.18, 0.36, 0.5, 0.64, 0.76, 0.86, 0.94, 1.0, 1.05, 1.09];
  const back = noseHalf(n.s, 1.36, yc);
  const flank = [1.09, 1.25, back];
  const oval = (g: number, sg: number) => (z: number) => {
    const e = ry * Math.sqrt(Math.max(0, 1 - (z / rx) ** 2)) + g;
    return yc + sg * Math.max(e, (wing[1] - wing[0]) / 2 + g);
  };
  const shape = (g: number): Pt[][] => mirror([...between(zs, oval(g, -1), oval(g, 1)), ...between([flank[0]!, flank[1]!, back + g * 0.4], () => wing[0] - g, () => wing[1] + g)]);
  m.scope("stripe", () => {
    on("warYellow", [box(-0.36, 0.36, 1.45, 3.54), ...mirror([[[0, 3.54], [0.36, 3.54], [0.36, 3.572], [0, 3.615]]])], 1);
    on("warBlack", mirror([box(0.115, 0.14, 2.45, 3.02), box(0.115, 0.14, 1.45, 1.57)]), 2);
  });
  m.scope("herald", () => {
    on("warBlack", shape(0.034), 2);
    on("warYellow", shape(0), 3);
    // the four red windows over and under the lettering, edged in black
    const win = (g: number): Pt[][] => {
      const p: Pt[] = [[0.42, 2.12], [0.42, 2.285], [0.56, 2.265], [0.7, 2.215], [0.83, 2.12]];
      const c: Pt = [0.56, 2.18];
      const q = p.map(([z, y]): Pt => { const [a, b] = [z - c[0], y - c[1]], l = Math.hypot(a, b); return [z + (a / l) * g, y + (b / l) * g * 0.9]; });
      return mirror([q, q.map(([z, y]): Pt => [z, 2 * yc - y])]);
    };
    on("warBlack", win(0.026), 4);
    on("warRed", win(0), 5);
    on("warBlack", frontText("SANTA FE", 0, 1.9, 0.17, 0.165, 0.05, 0.046), 6);
  });
  m.scope("whiskers", () => {
    on("warBlack", mirror([1.935, 2.028].map((y) => box(1.14, back - 0.004, y - 0.0115, y + 0.0115))), 4);
    on("warBlack", mirror([1.935, 2.028].map((y) => disc(1.135, y, 0.024, 8))), 5);
  });
}

/** Union Pacific's nose: the name either side of the lamp, the winged shield on the door, the anti-glare green on the crown. */
function unionPacificNose(_n: F7Nose, on: (mat: string, polys: readonly (readonly Pt[])[], layer: number) => void, m: MeshBuilder): void {
  m.scope("anti-glare", () => {
    const zs = [0, 0.3, 0.6, 0.85, 1.05, 1.2];
    const lo = (z: number) => 3.36 - 0.1 * (z / 1.2) ** 2, hi = (z: number) => 3.575 - 0.13 * (z / 1.2) ** 2;
    on("upGlare", mirror(between(zs, lo, hi)), 1);
  });
  m.scope("name", () => {
    on("upRed", frontText("UNION", 0.66, 2.86, 0.155, 0.105, 0.03, 0.034), 6);
    on("upRed", frontText("PACIFIC", -0.66, 2.86, 0.155, 0.078, 0.022, 0.03), 6);
  });
  m.scope("winged shield", () => {
    // five feathers a side, each shorter than the one above, rising outward
    const feather = (k: number, g: number): Pt[] => {
      const y = 2.09 - k * 0.082, tip = 1.22 - k * 0.165, up = 0.1 - k * 0.018;
      return [[0.14, y - 0.075 - g], [0.4, y - 0.075 - g], [tip - 0.07, y - 0.075 + up - g], [tip + g * 1.6, y + up + g], [0.42, y + g], [0.14, y + g]];
    };
    const ks = [0, 1, 2, 3, 4];
    on("upWhite", mirror(ks.map((k) => feather(k, 0.018))), 1);
    on("upBlue", mirror(ks.map((k) => feather(k, -0.007))), 2);
    const shield = (g: number): Pt[] => [[0, 1.54 - g], [0.13, 1.59 - g], [0.215 + g, 1.7], [0.2 + g, 1.86], [0.225 + g, 2.03], [0.15, 2.095 + g], [0, 2.07 + g], [-0.15, 2.095 + g], [-0.225 - g, 2.03], [-0.2 - g, 1.86], [-0.215 - g, 1.7], [-0.13, 1.59 - g]];
    const half = (p: Pt[], s: number): Pt[] => p.filter((q) => q[0] * s >= 0);
    for (const s of [1, -1]) {
      on("upWhite", [half(shield(0.02), s)], 3);
      on("upBlue", [half(shield(0).filter((q) => q[1] >= 1.86), s).concat([[0, 1.86]])], 4);
    }
    on("upRed", [-2, -1, 0, 1, 2].map((k) => { const z = k * 0.082, a = 1.57 + Math.abs(k) * 0.035; return box(z - 0.019, z + 0.019, a, 1.84); }), 4);
    on("upWhite", frontText("UNION", 0, 1.985, 0.055, 0.052, 0.016, 0.013), 5);
    on("upWhite", frontText("PACIFIC", 0, 1.895, 0.055, 0.04, 0.012, 0.012), 5);
  });
}

/** The Daylight's lines on the nose: the upper one sweeping down round the door lamp, the lower one down to the anticlimber. */
const DAY = { upper: 3.055, lower: 2.07, line: 0.05 };
const DAY_U: Pt[] = [[0, 2.075], [0.1, 2.085], [0.2, 2.135], [0.3, 2.26], [0.4, 2.45], [0.52, 2.65], [0.66, 2.81], [0.82, 2.93], [0.98, 3.005], [1.15, 3.045], [1.3, DAY.upper], [1.5, DAY.upper]];
const DAY_L: Pt[] = [[0.56, 1.45], [0.585, 1.57], [0.65, 1.72], [0.76, 1.86], [0.9, 1.97], [1.05, 2.04], [1.2, 2.066], [1.32, DAY.lower], [1.5, DAY.lower]];
function daylightNose(_n: F7Nose, on: (mat: string, polys: readonly (readonly Pt[])[], layer: number) => void, m: MeshBuilder): void {
  const at = (t: readonly Pt[]) => (z: number): number => {
    for (let i = 0; i + 1 < t.length; i++) if (z <= t[i + 1]![0]) { const [a, b] = [t[i]!, t[i + 1]!]; return a[1] + ((z - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); }
    return t[t.length - 1]![1];
  };
  const [u, l] = [at(DAY_U), at(DAY_L)];
  const zs = [...new Set([...DAY_U, ...DAY_L].map((p) => p[0]))].sort((a, b) => a - b);
  m.scope("orange", () => on("spOrange", mirror([...between(zs.filter((z) => z <= 0.56), () => 1.45, u), ...between(zs.filter((z) => z >= 0.56), l, u)]), 1));
  m.scope("lines", () => {
    on("spWhite", line([...DAY_U.slice(1).reverse().map(([z, y]): Pt => [-z, y]), ...DAY_U], DAY.line), 2);
    on("spWhite", mirror(line(DAY_L, DAY.line)), 2);
  });
  m.scope("number", () => on("spWhite", frontText("6402", 0, 2.76, 0.15, 0.12, 0.035, 0.034), 6));
  m.scope("medallion", () => {
    on("spWhite", [disc(0, 1.82, 0.215, 24)], 3);
    on("spBlue", [disc(0, 1.82, 0.2, 24)], 4);
    on("spWhite", [disc(0, 1.82, 0.125, 20)], 5);
    on("spBlue", [box(-0.15, 0.15, 1.785, 1.855)], 6);
    on("spWhite", frontText("LINES", 0, 1.8, 0.04, 0.036, 0.012, 0.01), 7);
  });
}

const pick = (...n: Mat[]): Record<string, MaterialSpec> => Object.fromEntries(n.filter((k) => k !== "underframe").map((k) => [k, F7_PAL[k as keyof typeof F7_PAL]]));

export const F7_LIVERIES: Record<string, F7Livery> = {
  santaFe: {
    title: "Santa Fe",
    palette: { ...pick("silver", "sillSilver", "silverSeam", "warRed", "warShade", "warYellow", "yellowShade", "warBlack", "truckSilver"), bogie: F7_PAL.truckSilver },
    bands: [[0, 1.43, "sillSilver"], [1.43, 1.45, "warBlack"], [1.45, 1.64, "warRed"], [1.64, 1.735, "warYellow"], [1.735, 1.755, "warBlack"], [1.755, 9, "silver"]],
    cab: { d: 3.8, bands: [[0, 1.43, "sillSilver"], [1.43, 1.45, "warBlack"], [1.45, 9, "warRed"]], roof: "warRed", roofD: 6.6, line: "warYellow" },
    roof: "silver", seams: { lower: "silverSeam", upper: "silverSeam" }, porthole: "f7Bar", trucks: "truckSilver", skirt: "sillSilver", rails: "warRed",
    lettering: { text: "SANTA FE", d: 9.0, y: 1.9, h: 0.2, mat: "warBlack", wide: true }, numberMat: "warBlack",
    nose: {
      number: "37", hood: "warYellow", ring: "warYellow", lowRing: "warYellow", boards: "warRed", grab: "warYellow", frame: "warRed", pilot: "sillSilver", climber: "silver", groove: "silverSeam", buffer: "sillSilver",
      seam: "yellowShade", shade: "warShade", paint: santaFeNose,
    },
    far: { side: [[FOOT, 1.74, "warRed"], [1.74, CROWN, "silver"]], cab: [[FOOT, CROWN, "warRed"]], cabD: 5.6, nose: [[FOOT, 1.75, "warRed"], [1.75, 2.25, "warYellow"], [2.25, CROWN, "warRed"]] },
    decals: warbonnet,
  },
  unionPacific: {
    title: "Union Pacific",
    palette: { ...pick("upYellow", "upShade", "upGrey", "upRed", "upBlue", "upWhite", "upGlare", "upDark"), bogie: F7_PAL.upDark },
    bands: [[0, 1.375, "upGrey"], [1.375, 1.45, "upRed"], [1.45, 3.745, "upYellow"], [3.745, 9, "upRed"]],
    cab: { d: 3.8, bands: [[0, 1.375, "upGrey"], [1.375, 1.45, "upRed"], [1.45, 9, "upYellow"]], roof: "upYellow", roofD: 3.1, line: "upRed" },
    roof: "upGrey", seams: { lower: "upShade", upper: "upShade" }, porthole: "upShade", trucks: "upDark", skirt: "upGrey", rails: "upYellow",
    lettering: { text: "UNION PACIFIC", d: 8.0, y: 1.8, h: 0.36, mat: "upRed" }, numberMat: "upRed",
    nose: {
      number: "1469", hood: "upYellow", ring: "upYellow", lowRing: "upYellow", boards: "upYellow", grab: "upYellow", frame: "upYellow", pilot: "upGrey", climber: "upGrey", groove: "upRed", buffer: "upDark",
      seam: "upShade", shade: "upShade", paint: unionPacificNose,
    },
    far: { side: [[FOOT, 3.76, "upYellow"], [3.76, CROWN, "upGrey"]], cab: [[FOOT, CROWN, "upYellow"]], cabD: 3.2, nose: [[FOOT, CROWN, "upYellow"]] },
  },
  southernPacific: {
    title: "SP Daylight",
    palette: { ...pick("spRed", "spShade", "spOrange", "orangeShade", "spBlack", "spWhite", "spRoof", "spBlue", "truckBlack"), bogie: F7_PAL.truckBlack },
    bands: [[0, 1.375, "spBlack"], [1.375, 1.45, "spWhite"], [1.45, DAY.lower - 0.025, "spRed"], [DAY.lower - 0.025, DAY.lower + 0.025, "spWhite"], [DAY.lower + 0.025, DAY.upper - 0.025, "spOrange"], [DAY.upper - 0.025, DAY.upper + 0.025, "spWhite"], [DAY.upper + 0.025, 9, "spRoof"]],
    cab: { d: 3.8, bands: [[0, 1.375, "spBlack"], [1.375, 1.45, "spWhite"], [1.45, DAY.lower - 0.025, "spRed"], [DAY.lower - 0.025, DAY.lower + 0.025, "spWhite"], [DAY.lower + 0.025, DAY.upper - 0.025, "spOrange"], [DAY.upper - 0.025, DAY.upper + 0.025, "spWhite"], [DAY.upper + 0.025, 9, "spRed"]], roof: "spRed", roofD: 3.8 },
    roof: "spRoof", seams: { lower: "spShade", upper: "orangeShade" }, porthole: "spBlack", trucks: "truckBlack", skirt: "spBlack", rails: "spWhite",
    lettering: { text: "SOUTHERN PACIFIC", d: 8.0, y: 1.58, h: 0.33, mat: "spWhite" }, numberMat: "spWhite",
    nose: {
      number: "6402", hood: "spRed", ring: "f7Bar", lowRing: "f7Bar", boards: "spOrange", grab: "f7Bar", frame: "spRed", pilot: "spRed", climber: "f7Bar", groove: "f7Slat", buffer: "spBlack",
      seam: "spShade", shade: "spShade", paint: daylightNose,
    },
    far: { side: [[FOOT, 2.07, "spRed"], [2.07, 3.05, "spOrange"], [3.05, CROWN, "spRoof"]], cab: [[FOOT, 2.07, "spRed"], [2.07, 3.05, "spOrange"], [3.05, CROWN, "spRed"]], cabD: 3.8, nose: [[FOOT, 2.07, "spRed"], [2.07, 3.05, "spOrange"], [3.05, CROWN, "spRed"]] },
  },
};

const bandOf = (bands: ReadonlyArray<readonly [number, number, string]>, y: number): string => (bands.find(([a, b]) => y >= a - 1e-9 && y < b - 1e-9) ?? bands[bands.length - 1]!)[2];

// --- the sides ------------------------------------------------------------------------------

/** An outline in (d, y) on side s, laid `proud` off the wall. */
function sidePoly(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, mat: string, poly: readonly Pt[], proud: number): void {
  const tris: Pt[] = [];
  for (let i = 1; i + 1 < poly.length; i++) tris.push([...poly[0]!], [...poly[i]!], [...poly[i + 1]!]);
  sideDecal(m, b, X, s, mat, tris, proud);
}

/** The stainless grille under the eaves: fine upright slats over the dark filters, held by bright bars running its whole length. */
function grille(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, d0: number, d1: number): void {
  const [y0, y1] = GRILLE_Y;
  m.scope("filters", () => sidePanel(m, b, X, s, "f7Mesh", d0, d1, y0, y1, 0.012, 0.03));
  m.scope("slats", () => {
    const n = Math.round((d1 - d0) / 0.155), tris: Pt[] = [];
    for (let i = 0; i < n; i++) {
      const c = d0 + ((d1 - d0) * (i + 0.5)) / n, w = 0.042;
      tris.push([c - w, y0 + 0.02], [c + w, y0 + 0.02], [c + w, y1 - 0.02], [c - w, y0 + 0.02], [c + w, y1 - 0.02], [c - w, y1 - 0.02]);
    }
    sideDecal(m, b, X, s, "f7Slat", tris, 0.017);
  });
  m.scope("bars", () => {
    const k = 4;
    for (let i = 0; i <= k; i++) {
      const y = y0 + ((y1 - y0) * i) / k, w = i === 0 || i === k ? 0.024 : 0.017;
      sidePanel(m, b, X, s, "f7Bar", d0 - 0.02, d1 + 0.02, y - w, y + w, 0.03, 0.03);
    }
    for (const d of [d0, d1]) sidePanel(m, b, X, s, "f7Bar", d - 0.022, d + 0.022, y0 + 0.024, y1 - 0.024, 0.028, 0.03);
  });
}

function portholes(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, rim: string, ds: readonly number[]): void {
  for (const d of ds) {
    sidePoly(m, b, X, s, rim, disc(d, PORT_Y, 0.285, 20), 0.021);
    sidePoly(m, b, X, s, "rubber", disc(d, PORT_Y, 0.25, 20), 0.024);
    sidePoly(m, b, X, s, "glass", disc(d, PORT_Y, 0.232, 20), 0.027);
  }
}

/** Upright grab rails standing off the side at d, and the ladder of steps under a door. */
function rail(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, mat: string, d: number, y0: number, y1: number): void {
  const at = (y: number, o: number): Vec3 => [X(d), y, sideAt(b, d, y, s).z + s * o];
  m.rod(mat, at(y0, 0.06), at(y1, 0.06), 0.016, 5);
  for (const y of [y0 + 0.02, y1 - 0.02]) m.rod(mat, at(y, -0.01), at(y, 0.06), 0.014, 4, false);
}
function ladder(m: MeshBuilder, X: (d: number) => number, s: number, mat: string, d0: number, d1: number, foot: number): void {
  for (const d of [d0, d1]) m.rod(mat, [X(d), foot, s * 1.42], [X(d), FOOT, s * 1.42], 0.018, 5);
  for (const y of [foot + 0.02, foot + 0.36]) block(m, mat, ...sorted(X(d0), X(d1)), y - 0.015, y + 0.015, ...side(s, 1.3, 1.46));
}
const sorted = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);

/** A louvred panel: a shaded field with slats of the body's paint. */
function louvres(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, shade: string, ds: readonly number[]): void {
  const tris: Pt[] = [];
  for (const d of ds) for (let k = 0; k < 8; k++) { const y = 2.49 + k * 0.057; tris.push([d, y], [d + 0.42, y], [d + 0.42, y + 0.024], [d, y], [d + 0.42, y + 0.024], [d, y + 0.024]); }
  sideDecal(m, b, X, s, shade, tris, 0.021);
}

/** The name along the side; `wide`, in the Santa Fe's small extended capitals set far apart. */
function lettering(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, l: F7Livery, d: number): void {
  const t = l.lettering;
  if (!t.wide) return sideLettering(m, b, X, s, t.text, d, t.y, t.h, t.mat, 0.024);
  const w = t.h * 0.95, gap = t.h * 0.62;
  const dir = Math.sign(X(0) - X(1));
  sideDecal(m, b, X, s, t.mat, strokeText(t.text, -strokeWidth(t.text, w, gap) / 2, t.y, t.h, w, gap, false, t.h * 0.17).map(([u, v]): Pt => [d - dir * s * u, v]), 0.024);
}

/** The panels' hairline seams: one along the side, uprights above and below it. */
function seams(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, l: F7Livery, d0: number, d1: number, upper: readonly number[], lower: readonly number[]): void {
  const w = 0.007, y = 2.385;
  strip(m, b, X, s, l.seams.upper, d0, d1, () => y - w, () => y + w, 0.021);
  for (const d of upper) strip(m, b, X, s, l.seams.upper, d - w, d + w, () => y, () => GRILLE_Y[0] - 0.05, 0.021);
  for (const d of lower) strip(m, b, X, s, l.seams.lower, d - w, d + w, () => 1.47, () => (l === F7_LIVERIES.southernPacific ? DAY.lower - 0.03 : y), 0.021);
}

/** A door's outline drawn as a hairline round it. */
function doorSeam(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, mat: string, d0: number, d1: number, y0: number, y1: number): void {
  for (const q of line([[d0, y0], [d1, y0], [d1, y1], [d0, y1]], 0.018, true)) sidePoly(m, b, X, s, mat, q, 0.021);
}

// --- the roof, the running gear, the ends ---------------------------------------------------

/** Four radiator fans in a row and the two exhaust stacks between the outer pairs, at their distances ahead of the rear wall. */
function roof(m: MeshBuilder, X: (d: number) => number, body: number, fans: readonly number[], stacks: readonly number[]): void {
  m.scope("fans", () => {
    for (const r of fans) m.scope("fan", () => {
      const x = X(body - r);
      m.prism("fanGuard", ngon(18, 0.48, 0, x, 0), CROWN - 0.03, CROWN + 0.07);
      m.loft("f7Slat", ngon(18, 0.46, 0, x, 0), CROWN + 0.07, ngon(18, 0.25, 0, x, 0), CROWN + 0.13);
      m.prism("fanGuard", ngon(10, 0.12, 0, x, 0), CROWN + 0.13, CROWN + 0.145);
    });
  });
  for (const r of stacks) exhaust(m, X(body - r), 0, CROWN - 0.03, CROWN + 0.17, 0.17, 0.5);
}

/** Hatch seams across the roof. */
function roofSeams(m: MeshBuilder, b: SliceBody, X: (d: number) => number, mat: string, ds: readonly number[]): void {
  for (const d of ds) {
    const h = halfSlice(b, d).slice(-(b.arc + 1));
    for (const s of [1, -1]) {
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < h.length; k++) {
        const P = (q: Pt, dd: number): Vec3 => [X(d + dd), q[1] + 0.004, s * (q[0] + 0.002)];
        const [a, c] = [h[k]!, h[k + 1]!];
        pts.push(P(a, -0.01), P(a, 0.01), P(c, 0.01), P(a, -0.01), P(c, 0.01), P(c, -0.01));
      }
      m.facets(mat, pts, [0, 1, 0]);
    }
  }
}

/** The Blomberg truck: 9 ft wheelbase, 40 in wheels; the frame arched over its journal boxes and reaching out past them, coils either side of each box, the swing hangers and the bolster's springs outside the middle. */
function blomberg(m: MeshBuilder, x: number): void {
  const R = ft(0, 20), N = 20, ay = R * Math.cos(Math.PI / N), a = ft(4, 6);
  m.bogie(() => {
    for (const dx of [-a, a]) m.scope("wheelset", () => {
      const axle = ngon(8, 0.08, 0, x + dx, ay);
      m.sweep("steel", "z", axle, -0.9, axle, 0.9);
      for (const s of [-1, 1]) {
        extrude(m, "tread", "z", ngon(N, R, Math.PI / N, x + dx, ay), side(s, 0.665, 0.8));
        extrude(m, "wheel", "z", ngon(14, R * 0.8, 0, x + dx, ay), side(s, 0.8, 0.82));
      }
    });
    m.scope("frame", () => {
      // half the side frame, centre outward: [dx, bottom, top]
      const H: Array<[number, number, number]> = [[0, 0.76, 0.98], [0.42, 0.76, 0.98], [0.62, 0.68, 1.05], [0.8, 0.52, 1.14], [1.13, 0.42, 1.17], [1.16, 0.74, 1.18], [1.58, 0.74, 1.18], [1.61, 0.42, 1.17], [1.86, 0.46, 1.14], [2.04, 0.62, 1.05], [2.14, 0.62, 0.9]];
      for (const s of [-1, 1]) for (const e of [-1, 1])
        plate(m, "bogie", H.map(([d, , t]) => [x + e * d, t]), H.map(([d, bt]) => [x + e * d, bt]), ...side(s, 0.98, 1.1));
      for (const dx of [-0.45, 0.45, -1.95, 1.95]) block(m, "bogie", x + dx - 0.07, x + dx + 0.07, 0.84, 1.0, -0.98, 0.98);
    });
    m.scope("journals", () => {
      for (const s of [-1, 1]) for (const dx of [-a, a]) {
        extrude(m, "bogie", "z", roundRect(x + dx - 0.17, x + dx + 0.17, 0.3, 0.72, 0.07, 1), side(s, 0.83, 1.13));
        extrude(m, "spring", "z", ngon(12, 0.12, 0, x + dx, ay), side(s, 1.13, 1.165));
        // the equalizer under the box and its two coils up to the frame
        block(m, "spring", x + dx - 0.36, x + dx + 0.36, 0.27, 0.35, ...side(s, 0.95, 1.18));
        for (const o of [-0.27, 0.27]) m.prism("spring", ngon(8, 0.085, 0, x + dx + o, s * 1.09), 0.34, 0.735, true);
      }
    });
    m.scope("bolster springs", () => {
      for (const s of [-1, 1]) {
        // the leaf springs stacked between the hangers, the spring plank under them
        for (const [k, w] of [0.36, 0.33, 0.3, 0.27].entries()) block(m, k % 2 ? "spring" : "bogie", x - w, x + w, 0.32 + k * 0.095, 0.4 + k * 0.095, ...side(s, 1.1, 1.24));
        for (const e of [-1, 1]) m.rod("bogie", [x + e * 0.47, 0.28, s * 1.19], [x + e * 0.44, 1.02, s * 1.19], 0.035, 6);
        block(m, "bogie", x - 0.5, x + 0.5, 0.25, 0.31, ...side(s, 1.06, 1.27));
      }
      block(m, "bogie", x - 0.24, x + 0.24, 0.7, FOOT - 0.05, -0.9, 0.9);
    });
    m.scope("brake cylinders", () => {
      for (const s of [-1, 1]) for (const dx of [-0.82, 0.82]) { const c = ngon(10, 0.115, 0, s * 1.2, 1.12); m.sweep("bogie", "x", c, x + dx - 0.2, c, x + dx + 0.2); }
    });
  });
}

/** The trucks, the skirt between them with its rounded ends, the fuel and water tanks. */
function runningGear(m: MeshBuilder, l: F7Livery, trucks: readonly number[], skirt: readonly [number, number], tanks: ReadonlyArray<readonly [number, number]>, x0: number, x1: number): void {
  m.scope("front truck", () => blomberg(m, trucks[0]!));
  m.scope("rear truck", () => blomberg(m, trucks[1]!));
  m.scope("underframe", () => block(m, "underframe", x0, x1, 1.22, FOOT - 0.008, -1.35, 1.35));
  m.scope("skirt", () => {
    const [a, b] = skirt, y0 = 0.84, r = 0.4;
    const curve = (x: number, e: number): Ring => [0, 1, 2, 3, 4].map((k) => { const t = (k / 4) * (Math.PI / 2); return [x + e * r * (1 - Math.cos(t)), y0 + r * Math.sin(t) * 1.19] as [number, number]; });
    const right = curve(b, 1), left = curve(a, -1).reverse();
    for (const s of [1, -1]) m.sweep(l.skirt, "z", [...left, ...right], side(s, 1.3, 1.46)[0], [...left, ...right], side(s, 1.3, 1.46)[1]);
  });
  m.scope("tanks", () => {
    for (const [i, [a, b]] of tanks.entries()) {
      const q: Ring = [[-0.95, 0.36], [0.95, 0.36], [1.2, 0.42], [1.38, 0.58], [1.42, 0.86], [1.42, 1.0], [-1.42, 1.0], [-1.42, 0.86], [-1.38, 0.58], [-1.2, 0.42]];
      m.sweep(l.skirt, "x", q, a, q, b);
      // the straps round the fuel tank, the filler
      if (i === 0) for (const x of [a + (b - a) * 0.3, a + (b - a) * 0.7]) for (const s of [1, -1]) block(m, "underframe", x - 0.02, x + 0.02, 0.6, 0.98, ...side(s, 1.4, 1.432));
    }
    for (const s of [1, -1]) extrude(m, "upRed" in l.palette ? "upRed" : "spring", "z", ngon(10, 0.07, 0, tanks[0]![1] - 0.35, 1.08), side(s, 1.45, 1.48));
  });
}

/** A flat end at x facing e: end sill, steps and coupler; free (not inside a set), the diaphragm, its door and the lamps. */
function flatEnd(m: MeshBuilder, l: F7Livery, e: number, x: number, face: number, free: boolean): void {
  if (free) {
    endDiaphragm(m, e, x, 1.35, 3.6);
    m.scope("end door", () => block(m, "f7Mesh", ...sorted(x - e * 0.01, x + e * 0.02), 1.36, 3.42, -0.54, 0.54));
    m.scope("door window", () => block(m, "glass", ...sorted(x + e * 0.02, x + e * 0.028), 2.6, 3.2, -0.25, 0.25));
    faceLamps(m, e, e * x, [[0, 3.86, 0.11, "lampHead"], [-1.1, 2.6, 0.07, "lampRed"], [1.1, 2.6, 0.07, "lampRed"]]);
    m.scope("hoses", () => { for (const z of [-0.55, 0.55]) m.rod("rubber", [x + e * 0.02, 1.1, z], [x + e * 0.2, 0.5, z * 0.9], 0.025, 6); });
  }
  m.scope("coupler", () => {
    f7Coupler(m, e, e * x - 0.1, face);
    // the uncoupling lever across the end sill
    m.rod(l.trucks, [x + e * 0.05, 1.2, -1.0], [x + e * 0.05, 1.2, 0.2], 0.015, 5);
  });
  m.scope("end sill", () => {
    block(m, "underframe", ...sorted(x - e * 0.3, x + e * 0.02), 0.62, FOOT - 0.006, -1.3, 1.3);
    for (const s of [1, -1]) ladder(m, (d) => d, s, l.trucks, x - e * 0.5, x - e * 0.08, 0.5);
  });
}

// --- the units ------------------------------------------------------------------------------

function f7Body(length: number, l: F7Livery, stations: readonly number[]): SliceBody {
  const ys = [...l.bands, ...l.cab.bands].flatMap(([a, b]) => [a, b]);
  const edges = [...new Set(ys)].filter((y) => y > F7_FLAT.Y + 0.01 && y < F7_FLAT.S - 0.005).sort((a, b) => a - b);
  return carbody({ ...F7_FLAT, length, edges, stations });
}
const painter = (l: F7Livery, cab: number, roofD: number) => (d: number, y: number, region: Region): string => {
  if (region === "bottom") return "underframe";
  if (region === "arc") return d < roofD ? l.cab.roof : l.cab.line && d < roofD + 0.09 && roofD > 0 ? l.cab.line : l.roof;
  if (region === "cap") return d < 0.1 && cab > 0 ? l.cab.roof : y > F7_FLAT.S ? l.roof : bandOf(l.bands, y);
  return bandOf(d < cab ? l.cab.bands : l.bands, y);
};

/** The A unit about model x = 0, its nose toward +X; `rearFree` draws the rear's diaphragm and lamps. */
function drawA(m: MeshBuilder, l: F7Livery, rearFree: boolean): void {
  const tip = F7_LENGTH / 2 - F7_REACH;
  const X = (d: number) => tip - d;
  // the lofted body from the join back; its own d counts from there
  const J = F7_JOIN;
  const b0 = f7Body(F7_BODY - J, l, [l.cab.d - J, l.cab.roofD - J, l.cab.roofD - J + 0.09, 0.25, 0.6]);
  // the roof rises its last few centimetres behind the brow
  const b: SliceBody = { ...b0, C: (d) => CROWN - 0.075 * Math.max(0, 1 - d / 0.6) ** 2 };
  const XJ = (d: number) => X(J + d);
  // the same body addressed by d from the nose tip, for all that lies on its sides
  const at: SliceBody = { ...b, length: F7_BODY, B: (d) => b.B(d - J), wl: (d) => b.wl(d - J), A: (d) => b.A(d - J), wa: (d) => b.wa(d - J), Y: (d) => b.Y(d - J), w: (d) => b.w(d - J), S: (d) => b.S(d - J), C: (d) => b.C(Math.max(0, d - J)), edges: (d) => b.edges(d - J), stations: b.stations.map((d) => d + J) };
  m.scope("body", () => {
    m.scope("shell", () => carbodyShell(m, b, XJ, painter(l, l.cab.d - J, l.cab.roofD - J)));
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        if (l.decals) m.scope("paint", () => l.decals!(m, at, X, s));
        const shade = l.nose.shade;
        m.scope("cab windows", () => {
          // the fixed quarter light with its raked front edge, the sliding window behind it
          const out: Pt[] = [[2.11, 3.17], [2.97, 3.17], [2.97, 3.69], [2.4, 3.69], [2.27, 3.62], [2.17, 3.44], [2.11, 3.25]];
          sidePoly(m, at, X, s, "rubber", out, 0.006);
          sidePoly(m, at, X, s, "glass", [[2.15, 3.21], [2.46, 3.21], [2.46, 3.65], [2.41, 3.65], [2.3, 3.59], [2.21, 3.43], [2.15, 3.27]], 0.01);
          sidePoly(m, at, X, s, "glass", box(2.5, 2.93, 3.21, 3.65), 0.01);
          sidePanel(m, at, X, s, l.nose.climber, 2.08, 3.0, 3.125, 3.155, 0.03, 0.03);
        });
        m.scope("cab door", () => {
          doorSeam(m, at, X, s, shade, 3.17, 3.74, 1.46, 3.72);
          sidePoly(m, at, X, s, "rubber", box(3.23, 3.68, 3.15, 3.67), 0.023);
          sidePoly(m, at, X, s, "glass", box(3.26, 3.65, 3.18, 3.64), 0.027);
          // the two toe holes in its foot
          for (const y of [1.5, 1.93]) sidePoly(m, at, X, s, "boardBlack", box(3.28, 3.62, y, y + 0.27), 0.024);
          for (const d of [3.11, 3.79]) rail(m, at, X, s, l.rails, d, 1.42, 3.62);
          ladder(m, X, s, l.trucks, 3.2, 3.72, 0.5);
        });
        m.scope("air intake", () => doorSeam(m, at, X, s, shade, 2.25, 2.52, 2.36, 2.62));
        m.scope("seams", () => seams(m, at, X, s, l, WB.tail + 0.15, F7_BODY - 0.05, [9.62], [8.56, 11.07]));
        if (l !== F7_LIVERIES.santaFe) m.scope("front seams", () => seams(m, at, X, s, l, 3.85, WB.tail + 0.15, [6.9], [6.3]));
        m.scope("portholes", () => portholes(m, at, X, s, l.porthole, [5.05, 11.38]));
        m.scope("louvres", () => {
          louvres(m, at, X, s, shade, [6.24]);
          louvres(m, at, X, s, l.seams.upper, [7.9, 9.05, 9.78]);
        });
        m.scope("grilles", () => grille(m, at, X, s, 3.88, 14.42));
        m.scope("engine room door", () => {
          doorSeam(m, at, X, s, l.seams.upper, 12.3, 12.8, 1.47, 2.98);
          for (const d of [12.24, 12.86]) rail(m, at, X, s, l.rails === "warRed" ? "f7Bar" : l.rails, d, 1.42, 2.95);
          for (const d of [14.1, 14.6]) rail(m, at, X, s, l.rails === "warRed" ? "f7Bar" : l.rails, d, 1.42, 2.4);
          ladder(m, X, s, l.trucks, 12.3, 12.8, 0.5);
        });
        m.scope("lettering", () => lettering(m, at, X, s, l, l.lettering.d));
        m.scope("number", () => sideLettering(m, at, X, s, l.nose.number, 13.5, l.lettering.y, 0.15, l.numberMat, 0.024));
      });
  });
  const half = halfSlice(b, 0);
  const section: F7Section = { sideZ: (y) => Math.abs(sideAt(b, 0, Math.max(F7_FLAT.Y, Math.min(F7_FLAT.S, y)), 1).z), arc: half.slice(-(b.arc + 1)) };
  m.scope("nose", () => drawF7Nose(m, f7Nose(section, X), { ...l.nose, base: (y) => (y > 1.45 ? l.cab.roof : bandOf(l.cab.bands, y)) }, F7_LENGTH / 2));
  m.scope("rear end", () => flatEnd(m, l, -1, X(F7_BODY), F7_LENGTH / 2, rearFree));
  m.scope("roof", () => {
    roof(m, X, F7_BODY, [7.1, 5.86, 4.8, 3.58], [6.48, 4.19]);
    m.scope("seams", () => roofSeams(m, at, X, "f7Mesh", [7.0, 12.6]));
    // three air horns on a bracket over the cab
    m.scope("horn", () => {
      const y = CROWN + 0.17, x = X(3.0);
      m.rod(l.cab.roof, [x, CROWN - 0.02, 0], [x, y, 0], 0.03, 6);
      m.rod(l.cab.roof, [x, y, -0.24], [x, y, 0.24], 0.025, 6);
      for (const [z, len] of [[-0.24, 0.3], [0, 0.42], [0.24, 0.34]] as const)
        m.sweep(l.cab.roof, "x", ngon(8, 0.022, 0, z, y + 0.04), x - 0.12, ngon(8, 0.075, 0, z, y + 0.04), x - 0.12 + len);
    });
  });
  m.scope("running gear", () => runningGear(m, l, [X(F7_TRUCKS[0]), X(F7_TRUCKS[1])], [X(9.45), X(5.95)], [[X(9.53), X(6.94)], [X(6.8), X(5.62)]], X(F7_BODY) + 0.05, X(1.15)));
}

/** The B unit about model x = 0: the A unit's engine room between two flat ends, no cab. */
function drawB(m: MeshBuilder, l: F7Livery, frontFree: boolean, rearFree: boolean): void {
  const front = F7B_LENGTH / 2 - F7_REAR;
  const X = (d: number) => front - d;
  const D = (x: number) => front - x;
  const b = f7Body(F7B_BODY, l, []);
  const rails = l.rails === "warRed" ? "f7Bar" : l.rails;
  m.scope("body", () => {
    m.scope("shell", () => carbodyShell(m, b, X, painter(l, -1, -1)));
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("portholes", () => portholes(m, b, X, s, l.porthole, [D(2.54), D(-0.62), D(-3.79)]));
        m.scope("seams", () => seams(m, b, X, s, l, 0.05, F7B_BODY - 0.05, [D(3.95), D(1.1), D(-1.8)], [D(2.85), D(0.42), D(-2.05)]));
        m.scope("grilles", () => grille(m, b, X, s, D(6.9), D(-6.9)));
        m.scope("doors", () => {
          for (const [a, c] of [[D(5.17), D(4.67)], [D(-4.67), D(-5.17)]] as const) {
            doorSeam(m, b, X, s, l.seams.upper, a, c, 1.47, 2.98);
            for (const d of [a - 0.06, c + 0.06]) rail(m, b, X, s, rails, d, 1.42, 2.95);
            ladder(m, X, s, l.trucks, a, c, 0.5);
          }
          for (const x of [7.05, 6.6, -6.6, -7.05]) rail(m, b, X, s, rails, D(x), 1.42, 2.4);
        });
        m.scope("lettering", () => lettering(m, b, X, s, l, F7B_BODY / 2));
      });
  });
  m.scope("front end", () => flatEnd(m, l, 1, X(0), F7B_LENGTH / 2, frontFree));
  m.scope("rear end", () => flatEnd(m, l, -1, X(F7B_BODY), F7B_LENGTH / 2, rearFree));
  m.scope("roof", () => {
    roof(m, (d) => X(d), F7B_BODY, [-0.05, -1.31, -2.35, -3.58].map((x) => x + F7B_BODY / 2), [-0.66, -2.95].map((x) => x + F7B_BODY / 2));
    m.scope("seams", () => roofSeams(m, b, X, "f7Mesh", [2.4, 4.9, 11.6]));
  });
  m.scope("running gear", () => runningGear(m, l, [ft(15), -ft(15)], [-1.75, 1.65], [[-1.93, 0.65], [0.8, 1.96]], X(F7B_BODY) + 0.05, X(0) - 0.05));
}

export type F7Unit = "aUnit" | "bUnit";
export const F7_UNIT_LENGTH: Record<F7Unit, number> = { aUnit: F7_LENGTH, bUnit: F7B_LENGTH };
/** The sets' lengths in units. */
const F7_SET_UNITS = [2, 3, 4] as const;
export interface F7Slot { unit: F7Unit; lo: number; hi: number; turned: boolean }

/**
 * The units of an n-unit set, front first, between their coupling planes and
 * centred on x = 0: the A unit leads, the B units follow, and a set of three or
 * more ends in a second A unit turned (A-B, A-B-A, A-B-B-A).
 */
export function f7Set(n: number): F7Slot[] {
  const units: F7Unit[] = Array.from({ length: n }, (_, k) => (k === 0 || (n >= 3 && k === n - 1) ? "aUnit" : "bUnit"));
  const total = units.reduce((t, u) => t + F7_UNIT_LENGTH[u], 0);
  let hi = total / 2;
  return units.map((unit, i) => {
    const lo = hi - F7_UNIT_LENGTH[unit];
    const out = { unit, lo, hi, turned: unit === "aUnit" && i > 0 };
    hi = lo;
    return out;
  });
}

/** The diaphragm closing the gap between two units. */
const F7_BELLOWS: Array<[number, number]> = [[-0.75, 1.35], [0.75, 1.35], [0.75, 3.5], [0.6, 3.65], [-0.6, 3.65], [-0.75, 3.5]];
/** A unit's body end behind its coupling plane, at its front (+X) end. */
const f7Front = (u: F7Unit) => (u === "aUnit" ? F7_REACH : F7_REAR);

function buildF7(l: F7Livery, unit: F7Unit | "train", units: number): MeshBuilder {
  const m = new Builder({ ...CARBODY_PALETTE, ...F7_COMMON, ...l.palette });
  if (unit === "aUnit") drawA(m, l, true);
  else if (unit === "bUnit") drawB(m, l, true, true);
  else {
    const slots = f7Set(units);
    const sections = slots.map((slot, k) => {
      const cx = (slot.lo + slot.hi) / 2;
      const draw = () => m.moved((p) => [p[0] + cx, p[1], p[2]], () => (slot.unit === "aUnit" ? drawA(m, l, false) : drawB(m, l, false, units === 2)));
      return {
        // a turned unit's front is at its lo end
        x0: slot.lo + (slot.turned ? f7Front(slot.unit) : F7_REAR),
        x1: slot.hi - (k === 0 ? 0 : slot.turned ? F7_REAR : f7Front(slot.unit)),
        draw: () => m.scope(`unit ${k + 1}`, () => (slot.turned ? m.turned(cx, draw) : draw())),
      };
    });
    articulate({ m }, sections, COUPLER_Y, { profile: F7_BELLOWS, folds: 4, depth: 0.03 }, 10, slots.slice(0, -1).map((s) => s.lo));
  }
  return m;
}

// --- parameters, builders, the distant model, game figures -----------------------------------

export const F7_PARAMS: readonly ParamSpec[] = [
  { name: "livery", title: "Livery", default: "santaFe", values: Object.entries(F7_LIVERIES).map(([value, v]) => ({ value, title: v.title })) },
  enumParam("unit", "Unit", { aUnit: "A unit (cab)", bUnit: "B unit (booster)", train: "Locomotive set" }),
  { ...enumParam("cars", "Units", { "2": "A-B", "3": "A-B-A", "4": "A-B-B-A" }), when: { name: "unit", values: ["train"] } },
];

export function emdF7(params?: ParamValues): MeshBuilder {
  const p = resolveParams(F7_PARAMS, params);
  return buildF7(F7_LIVERIES[p.livery!]!, p.unit as F7Unit | "train", Number(p.cars));
}

/** The nose from afar: its upright face, the level crown, the raked windscreen: [y, d] on the centre line, and the corners' setback. */
const FAR_NOSE: Pt[] = [[FOOT, 0], [3.05, 0.2], [3.5, 1.3], [CROWN, 2.15]];
const FAR_BACK: Pt[] = [[FOOT, 0.6], [3.05, 0.6], [3.5, 0.4], [CROWN, 0.2]];

/** A unit's distant body and trucks: at its centre cx, turned or not, as section k of a set. */
function farUnit(l: F7Livery, unit: F7Unit, cx: number, turned: boolean, section?: number): { body: UnitBody; parts: LodPart[] } {
  const a = unit === "aUnit";
  const front = cx + F7_UNIT_LENGTH[unit] / 2 - f7Front(unit);
  const X = (d: number) => front - d;
  const len = a ? F7_BODY : F7B_BODY;
  let body: UnitBody = {
    y0: FOOT, hw: [[FOOT, 1.5], [3.76, 1.478], [CROWN, 0.7]], side: l.far.side, roof: l.roof,
    front: a ? { tip: FAR_NOSE.map(([y, d]) => [y, X(d)] as const), setback: FAR_BACK, paint: l.far.nose, windows: [{ u: [-1.05, 1.05], y: [3.6, 4.05], mat: LOD_GLASS }] } : { tip: [[FOOT, X(0)]] },
    rear: { tip: [[FOOT, X(len)]] },
    ...(a ? { cabs: [{ x0: X(l.far.cabD), x1: X(0), side: l.far.cab }] } : {}),
    windows: [{ u: [X(a ? 14.42 : len - 0.3), X(a ? 3.95 : 0.3)], y: GRILLE_Y, mat: "f7Slat" }],
    ...(section !== undefined ? { section } : {}),
  };
  if (turned) body = turnBody(body, cx);
  const flip = turned ? -1 : 1;
  const xs = a ? F7_TRUCKS.map((d) => cx + flip * (X(d) - cx)) : [cx + ft(15), cx - ft(15)];
  const trucks = xs.map((x) => (section !== undefined ? ([x, 2.1, section] as const) : ([x, 2.1] as const)));
  return { body, parts: bogieParts(trucks, FOOT) };
}

export function emdF7Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(F7_PARAMS, params);
  const l = F7_LIVERIES[p.livery!]!;
  const palette = { ...CARBODY_PALETTE, ...F7_COMMON, ...l.palette };
  if (p.unit !== "train") {
    const { body, parts } = farUnit(l, p.unit as F7Unit, 0, false);
    return fitUnit({ palette, bodies: [body], parts }, 100);
  }
  const slots = f7Set(Number(p.cars));
  const built = slots.map((slot, k) => farUnit(l, slot.unit, (slot.lo + slot.hi) / 2, slot.turned, k));
  const gapAt = (slot: F7Slot, atLo: boolean) => (slot.turned === atLo ? f7Front(slot.unit) : F7_REAR);
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, COUPLER_Y, 0])),
    joints: slots.slice(0, -1).map((slot, i) => ({
      sections: [i, i + 1] as [number, number], front: slot.lo + gapAt(slot, true), rear: slots[i + 1]!.hi - gapAt(slots[i + 1]!, false),
      profile: [[-0.75, 1.35], [0.75, 1.35], [0.75, 3.65], [-0.75, 3.65]] as Array<[number, number]>,
    })),
    maxBendDeg: 10,
  };
  return fitUnit({ palette, bodies: built.map((x) => x.body), parts: built.flatMap((x) => x.parts), sections }, 100 * slots.length);
}

/** Published weights: the A unit 247,300 lb, the B unit 238,000 lb; both 1,500 hp. */
const F7_WEIGHT: Record<F7Unit, number> = { aUnit: 112, bUnit: 108 };
const F7_POWER_KW = 1119;

export function f7Game(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [];
  for (const livery of Object.keys(F7_LIVERIES)) {
    const lv: ParamValues = livery === "santaFe" ? {} : { livery };
    variants.push({ params: { ...lv, unit: "bUnit" }, weight: F7_WEIGHT.bUnit });
    for (const n of F7_SET_UNITS) {
      const set = f7Set(n);
      variants.push({ params: { ...lv, unit: "train", ...(n === 2 ? {} : { cars: String(n) }) }, weight: set.reduce((t, s) => t + F7_WEIGHT[s.unit], 0), power: set.length * F7_POWER_KW });
    }
  }
  return { weight: F7_WEIGHT.aUnit, power: F7_POWER_KW, maxspeed: 121, accel: null, variants };
}
