// The China Railways DF12 "Dongfeng 12" (CRRC Ziyang, 1997 on; 357 built), the heavy shunting
// and transfer diesel-electric: a Co-Co hood unit with the 16V240ZJB engine (2,430 kW), 100 km/h,
// 138 t (150 t ballasted). Published figures: 19.9 m over the couplers, 3.256 m wide, 4.58 m high,
// axles 2 x 1.8 m, 1.05 m wheels.
//
// Everything else is measured in the photographs of assets/cr-df12/ (SOURCES.md) through cameras
// solved together from some 100 points of DF12 0050, 0059 and 0004 (mean error 1.8 px of 1280):
// - the hoods 2.02 m wide with 0.23 m corners cut back 0.26 m, their eaves at 3.98 m and a roof
//   leaning in to 4.33 m; the end faces at +-8.98 m;
// - the cab x 5.64 .. 7.66 m, 3.25 m wide, its walls upright to 3.55 m and then one steep slope up
//   to the hood's roof; so the short hood stands only 1.3 m ahead of it;
// - the deep side sills 2.98 m apart, 1.83 m to 1.23 m, 1.14 m over the battery and fuel box;
// - bogie centres 11.1 m apart (from the six wheels of either side);
// - five radiator shutters a side, 0.4 x 1.54 m, 0.71 m apart, behind them two end doors.
// The two sides are painted differently: +Z (0050) a low stripe kinking up at the cab and a bar over
// the engine doors, -Z (0059, 0004) a high stripe folding down in a "Z".
//
// Metres, +X toward the short hood, wheel contact at y = 0. See docs/models/china-locos.md.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { strokeText } from "./strokeFont.ts";
import { LOD_GLASS, type LodBand, type LodShell } from "./lodKit.ts";
import { locoLod } from "./lodLocos.ts";
import { DIESEL_PALETTE, block, extrude, horn, paint, side } from "./dieselParts.ts";
import {
  box4, df12Bogie, df12Underframe, dongfeng, endWall, louvre, on, panel, patch, seams, sideWall, strokes, wallFrom,
  type Pt, type SlatPaint, type Wall,
} from "./cnDf12Parts.ts";

export interface Df12Livery {
  title: string;
  /** The running number on the buffer beams and the cab (the photographed unit). */
  number: string;
  body: string;
  /** The same paint in shade: louvre under sides and seams. */
  shade: string;
  roof: string;
  stripe: string;
  rail: string;
  /** The radiator shutters stand open (black between the slats) or shut. */
  shutters: "open" | "shut";
  /** The rerailing ramp 0059 carries on its long hood's beam. */
  ramp?: boolean;
}

export const DF12_LIVERIES = {
  orange: { title: "Orange", number: "0050", body: "#ef4a16", shade: "#8f2608", roof: "#ea5a2c", stripe: "#f5e6a2", rail: "#e6e4df", shutters: "open" },
  blue: { title: "Blue", number: "0059", body: "#2a62a2", shade: "#153556", roof: "#2f5f94", stripe: "#eef1f2", rail: "#e9dfca", shutters: "shut", ramp: true },
} as const satisfies Record<string, Df12Livery>;

export const DF12_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "orange",
  values: Object.entries(DF12_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];

/** Length over the coupler faces (19.9 m); the end beams' faces. */
export const DF12_LENGTH = 19.9;
const COUPLER = DF12_LENGTH / 2;
const BEAM = 9.4;
/** The side sills' ends, top (the walkway), foot at the ends and over the battery box. */
const SILL = 9.04;
const DECK = 1.83;
const FOOT = 1.23;
const BELLY = 1.135;
const SW = 1.491;
/** The hoods. */
const FACE = 8.98;
const CUT = 8.72;
const HF = 0.78;
const HW = 1.01;
const EAVE = 3.98;
const TOP = 4.33;
/** The cab. */
const CAB0 = 5.64;
const CAB1 = 7.66;
const CW = 1.625;
const CAB_EAVE = 3.55;
const CAB_KNEE = 3.94;
const KNEE_Z = 1.34;
/** The high stripe, and the V's tip and inner tip. */
const HI: Pt = [3.6, 3.78];
const TIP = 1.98;
const NOTCH = 2.58;
/** Bogie centres. */
const PIVOT = 5.55;
/** The low stripe by side: 0050's right, 0059's left. */
const LOW_R: Pt = [2.4, 2.58];
const LOW_L: Pt = [2.52, 2.69];

export function buildDf12(params?: ParamValues): MeshBuilder {
  const l = liveryOf(params);
  const m = new MeshBuilder(paletteOf(l));
  m.scope("frame", () => frame(m, l));
  m.scope("long hood", () => longHood(m, l));
  m.scope("short hood", () => shortHood(m, l));
  m.scope("cab", () => cab(m, l));
  m.scope("walkways", () => walkways(m));
  m.scope("bogies", () => {
    m.scope("short hood bogie", () => df12Bogie(m, PIVOT));
    m.scope("long hood bogie", () => df12Bogie(m, -PIVOT));
  });
  m.scope("underframe", () => df12Underframe(m, FOOT));
  return m;
}

function liveryOf(params?: ParamValues): Df12Livery {
  const { livery } = resolveParams(DF12_PARAMS, params);
  return DF12_LIVERIES[livery as keyof typeof DF12_LIVERIES];
}

function paletteOf(l: Df12Livery): Record<string, MaterialSpec> {
  return {
    ...DIESEL_PALETTE,
    body: paint(l.body), shade: paint(l.shade, 0.7), hoodRoof: paint(l.roof, 0.65), stripe: paint(l.stripe), handrail: paint(l.rail),
    deckTop: paint("#7f786c", 0.9), roofTop: paint("#6d5a50", 0.9), shutterBack: paint("#17181a", 0.9), mesh: paint("#5a5650", 0.8), cabBox: paint("#4b413c", 0.8),
    beamYellow: paint("#f0b521"), beamBlack: paint("#1d1d1f"), pocket: paint("#c9271f"), knuckle: paint("#4a4543", 0.7), bezel: paint("#b9bcbc", 0.4),
    gear: paint("#63675f", 0.8), gearLight: paint("#868a81", 0.75), gearDark: paint("#2d2f2f", 0.9), tyre: paint("#8d8a84", 0.5), wheelDisc: paint("#5a332b", 0.8),
    tank: paint("#7b8079", 0.7), vessel: paint("#8b8f86", 0.7), latch: paint("#a5281f", 0.6),
  };
}

// --- the frame -------------------------------------------------------------------------------------------------

function frame(m: MeshBuilder, l: Df12Livery): void {
  m.scope("side sills", () => {
    for (const s of [-1, 1]) {
      const w = sideWall(s, SW);
      // the fish belly: the sill deeper between the bogies
      const x: Pt[] = [[-SILL, FOOT], [-3.5, FOOT], [-2.3, BELLY], [2.4, BELLY], [3.65, FOOT], [SILL, FOOT]];
      for (let i = 1; i < x.length; i++) panel(m, "body", w, [x[i - 1]!, x[i]!, [x[i]![0], DECK], [x[i - 1]![0], DECK]], 0, -0.06);
      patch(m, "stripe", w, box4(-SILL, SILL, DECK - 0.15, DECK), 0.003);
      patch(m, "mesh", w, s > 0 ? box4(-0.05, 0.17, 1.4, 1.6) : box4(0.02, 0.28, 1.41, 1.57), 0.004);
    }
  });
  m.scope("deck", () => {
    block(m, "deckTop", -SILL, SILL, DECK - 0.09, DECK - 0.012, -SW + 0.06, SW - 0.06);
    block(m, "gearDark", -SILL + 0.02, SILL - 0.02, 1.5, DECK - 0.09, -SW + 0.07, SW - 0.07);
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "short hood end" : "long hood end", () => endBeam(m, l, e));
}

/** The yellow end plate's outline by |z| (0059): 2.5 m at the top, 2.82 m from the coupler down, its foot cut back. */
const PLATE: Pt[] = [[-1.25, 0.2], [1.25, 0.2], [1.41, 0.4], [1.41, 0.8], [1.25, 1.46], [-1.25, 1.46], [-1.41, 0.8], [-1.41, 0.4]];

/** The part of a convex outline with a * u + b * y >= c. */
function clip(q: readonly Pt[], a: number, b: number, c: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < q.length; i++) {
    const p = q[i]!, n = q[(i + 1) % q.length]!;
    const dp = a * p[0] + b * p[1] - c, dn = a * n[0] + b * n[1] - c;
    if (dp >= 0) out.push(p);
    if (dp * dn < 0) {
      const t = dp / (dp - dn);
      out.push([p[0] + t * (n[0] - p[0]), p[1] + t * (n[1] - p[1])]);
    }
  }
  return out;
}

function endBeam(m: MeshBuilder, l: Df12Livery, e: number): void {
  const along = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const w = endWall(e, e * BEAM);
  m.scope("beam", () => block(m, "body", ...along(SILL - 0.3, BEAM), 1.46, DECK + 0.03, -1.21, 1.21));
  m.scope("end plate", () => {
    panel(m, "beamYellow", w, PLATE, -0.012, -0.05);
    // black bands at 45 degrees falling outward from the middle, 0.25 m wide every 0.54 m, meeting under the beam
    for (const s of [-1, 1]) {
      const half = clip(PLATE, s, 0, 0);
      for (const c of [-0.66, -0.12, 0.42, 0.96]) {
        const band = clip(clip(half, s, 1, c + 1.46), -s, -1, -(c + 0.255 + 1.46));
        if (band.length > 2) patch(m, "beamBlack", w, band, -0.008);
      }
    }
  });
  m.scope("plough", () => {
    // the red plough, bent forward in the middle
    const y: Pt = [0.13, 0.55];
    for (const s of [-1, 1]) {
      const q = (d: number, yy: number, z: number): Vec3 => [e * (BEAM + d), yy, s * z];
      m.slab("pocket", [q(0.2, y[0] - 0.02, 0), q(0.08, y[0] + 0.05, 0.96), q(0.02, y[1], 0.96), q(0.14, y[1], 0)], [-e * 0.05, 0, 0]);
      for (const z of [0.3, 0.8]) block(m, "gearDark", ...along(BEAM - 0.2, BEAM + 0.1 - z * 0.08), 0.3, 0.36, ...side(s, z - 0.03, z + 0.03));
      // the red step at the plate's corner
      block(m, "pocket", ...along(BEAM - 0.035, BEAM + 0.16), 0.37, 0.4, ...side(s, 1.02, 1.42));
    }
  });
  m.scope("coupler", () => {
    const y = 0.88;
    block(m, "gearDark", ...along(BEAM - 0.03, BEAM + 0.1), y - 0.26, y + 0.22, -0.3, 0.3);
    block(m, "knuckle", ...along(BEAM + 0.1, BEAM + 0.3), y - 0.1, y + 0.1, -0.12, 0.12);
    const head: Ring = [[e * (BEAM + 0.24), -0.16 * e], [e * (BEAM + 0.42), -0.24 * e], [e * COUPLER, -0.2 * e], [e * COUPLER, -0.06 * e], [e * (BEAM + 0.44), 0], [e * (COUPLER - 0.03), 0.16 * e], [e * (COUPLER - 0.1), 0.24 * e], [e * (BEAM + 0.28), 0.2 * e]];
    for (const [a, b, c] of [[0, 1, 4], [1, 2, 3], [1, 3, 4], [4, 5, 6], [4, 6, 7], [0, 4, 7]] as const)
      m.slab("knuckle", [head[a]!, head[b]!, head[c]!].map(([x, z]): Vec3 => [x, y + 0.17, z]), [0, -0.36, 0]);
    // the uncoupling bar across the plate, its handles red
    const x = e * (BEAM + 0.07);
    m.rod("gearDark", [x, 1.32, -1.05], [x, 1.32, 1.05], 0.017, 6);
    for (const s of [-1, 1]) {
      m.rod("pocket", [x, 1.32, s * 1.05], [x, 0.86, s * 1.12], 0.017, 6);
      block(m, "gearDark", ...along(BEAM - 0.02, BEAM + 0.09), 1.29, 1.37, ...side(s, 0.62, 0.72));
    }
    m.rod("gearDark", [e * (BEAM + 0.08), 1.32, 0], [e * (BEAM + 0.3), 1.04, 0], 0.014, 5);
    // the brake hose
    m.rod("rubber", [e * (BEAM + 0.05), 0.72, -e * 0.4], [e * (BEAM + 0.24), 0.42, -e * 0.44], 0.03, 6);
    m.rod("rubber", [e * (BEAM + 0.24), 0.42, -e * 0.44], [e * (BEAM + 0.2), 0.3, -e * 0.2], 0.03, 6);
  });
  if (l.ramp && e < 0)
    m.scope("rerailing ramp", () => {
      const p = (u: number, yy: number, d: number): Vec3 => on(w, u, yy, d);
      m.slab("pocket", [p(-0.95, 0.56, 0.13), p(-0.72, 0.56, 0.13), p(-0.66, 1.26, 0.1), p(-0.74, 1.26, 0.1)], [0.05, 0, 0]);
      m.slab("pocket", [p(-0.56, 0.56, 0.13), p(-0.34, 0.56, 0.13), p(-0.6, 1.26, 0.1), p(-0.66, 1.26, 0.1)], [0.05, 0, 0]);
      panel(m, "pocket", w, box4(-0.76, -0.46, 0.82, 0.94), 0.16, 0.08);
      panel(m, "pocket", w, box4(-0.98, -0.32, 0.54, 0.6), 0.17, 0.04);
    });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      const u = s * 0.785;
      panel(m, "bezel", w, [[u - 0.27, 1.52], [u - 0.25, 1.5], [u + 0.25, 1.5], [u + 0.27, 1.52], [u + 0.27, 1.76], [u + 0.25, 1.78], [u - 0.25, 1.78], [u - 0.27, 1.76]], 0.05);
      for (const [du, lens] of [[0.13, "lampHead"], [-0.13, "lampRed"]] as const) {
        patch(m, "rubber", w, ngon(12, 0.112, 0, u + s * du, 1.64), 0.053);
        patch(m, lens, w, ngon(12, 0.092, 0, u + s * du, 1.64), 0.056);
      }
    }
  });
  m.scope("number", () => {
    dongfeng(m, "white", w, [-0.4, 1.565], [-0.265, 1.58], 0.32, 0.016, 0.004);
    digits(m, w, "12", -0.14, 1.575, 0.115, 0.066);
    digits(m, w, l.number, 0.002, 1.56, 0.165, 0.118);
  });
  m.scope("steps", () => {
    for (const s of [-1, 1]) {
      for (const y of [0.36, 0.72, 1.08]) block(m, "gear", ...along(SILL + 0.005, BEAM - 0.06), y, y + 0.035, ...side(s, 1.02, 1.44));
      for (const x of [SILL - 0.02, BEAM - 0.1]) block(m, "gearDark", ...along(x, x + 0.03), 0.34, 1.46, ...side(s, 1.12, 1.2));
      block(m, "gearDark", ...along(SILL - 0.1, SILL - 0.03), 0.4, 1.5, ...side(s, 0.98, 1.36));
    }
  });
}

/** Digits from u0 on wall w, white, their lower edge at y. */
function digits(m: MeshBuilder, w: Wall, text: string, u0: number, y: number, h: number, width: number, mat = "white"): void {
  m.facets(mat, strokeText(text, u0, y, h, width, 0, false, h * 0.17).map(([u, v]): Vec3 => on(w, u, v, 0.004)), [w.nx, 0, w.nz]);
}

// --- the hoods -------------------------------------------------------------------------------------------------

/** A hood in plan at height scale: from its cab end `x0` to the face, the corners cut; wound as the lofts want. */
function hoodRing(e: number, x0: number, dx: number, half: number, faceHalf: number): Ring {
  const f = FACE - dx, c = CUT - dx;
  const r: Ring = [[x0, half], [e * c, half], [e * f, faceHalf], [e * f, -faceHalf], [e * c, -half], [x0, -half]];
  return e > 0 ? r : [...r].reverse();
}

function hoodShell(m: MeshBuilder, e: number, x0: number, seamsAt: readonly number[]): void {
  m.scope("body", () => m.prism("body", hoodRing(e, x0, 0, HW, HF), DECK - 0.03, EAVE, false));
  m.scope("roof", () => {
    const lip = hoodRing(e, x0, -0.03, HW + 0.03, HF + 0.02);
    m.cap("shade", lip, EAVE, false);
    m.prism("hoodRoof", lip, EAVE, EAVE + 0.025, false);
    m.loft("hoodRoof", lip, EAVE + 0.025, hoodRing(e, x0, 0.17, 0.79, 0.62), TOP, false);
    m.cap("roofTop", hoodRing(e, x0, 0.17, 0.79, 0.62), TOP);
    // the roof panels' joints down the slope
    const y0 = EAVE + 0.03, z0 = HW + 0.034, z1 = 0.794;
    for (const x of seamsAt)
      for (const s of [-1, 1])
        m.facets("shade", [[x - 0.01, y0, s * z0], [x + 0.01, y0, s * z0], [x + 0.01, TOP, s * z1], [x - 0.01, y0, s * z0], [x + 0.01, TOP, s * z1], [x - 0.01, TOP, s * z1]], [0, 0.6, s]);
  });
}

/** The end of a hood: the open V, its bands carried round the cut corners, the script, "<12>" and the big headlight. */
function hoodEnd(m: MeshBuilder, e: number, rim: string): void {
  const w = endWall(e, e * FACE);
  m.scope("V stripe", () => {
    for (const s of [-1, 1]) {
      patch(m, "stripe", w, [[s * HF, HI[0]], [s * HF, HI[1]], [0, NOTCH], [0, TIP]], 0.004);
      const c = wallFrom([e * FACE, s * HF], [e * CUT, s * HW]);
      patch(m, "stripe", c, box4(0, Math.hypot(FACE - CUT, HW - HF), HI[0], HI[1]), 0.004);
    }
  });
  m.scope("script", () => dongfeng(m, "white", w, [-0.41, 3.42], [0.11, 3.45], 0.93, 0.034, 0.006));
  m.scope("class", () => {
    digits(m, w, "12", -0.085, 3.24, 0.13, 0.085);
    strokes(m, "white", w, [[[-0.09, 3.355], [-0.125, 3.305], [-0.09, 3.255]], [[0.09, 3.355], [0.125, 3.305], [0.09, 3.255]]], 0.016, 0.004);
  });
  m.scope("headlight", () => {
    const y = 4.3;
    const along = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
    extrude(m, "hoodRoof", "x", ngon(16, 0.262, 0, 0, y - 0.01), along(FACE - 1.0, FACE - 0.08));
    extrude(m, rim, "x", ngon(18, 0.283, 0, 0, y), along(FACE - 0.08, FACE + 0.06));
    patch(m, "gearDark", w, ngon(16, 0.225, 0, 0, y), 0.064);
    patch(m, "lampHead", w, ngon(16, 0.195, 0, 0, y), 0.068);
  });
  m.scope("grab irons", () => {
    for (const s of [-1, 1]) {
      const x = e * (CUT + 0.13 + 0.05), z = s * (0.895 + 0.05);
      m.rod("body", [x, 2.05, z], [x, 2.72, z], 0.014, 5);
      for (const y of [2.06, 2.71]) m.rod("body", [x - e * 0.07, y, z - s * 0.07], [x, y, z], 0.012, 4, false);
    }
  });
}

/** The long hood's stripes on side s as outlines in (x, y). */
function longStripes(s: number): Pt[][] {
  if (s > 0)
    return [
      [[-CUT, LOW_R[0]], [3.62, LOW_R[0]], [3.5, LOW_R[1]], [-CUT, LOW_R[1]]],
      [[3.62, LOW_R[0]], [4.5, HI[1]], [4.2, HI[1]], [3.5, LOW_R[1]]],
      box4(-2.52, 2.08, 3.09, 3.45),
    ];
  return [
    [[-CUT, LOW_L[0]], [2.36, LOW_L[0]], [1.86, LOW_L[1]], [-CUT, LOW_L[1]]],
    [[1.86, LOW_L[1]], [2.36, LOW_L[0]], [1.28, HI[0]], [0.68, HI[1]]],
    [[1.28, HI[0]], [CAB0, HI[0]], [CAB0, HI[1]], [0.68, HI[1]]],
    box4(-CUT, -7.5, HI[0], HI[1]),
  ];
}

/** Where the outline q spans at height y. */
function spanAt(q: readonly Pt[], y: number): Pt | null {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < q.length; i++) {
    const a = q[i]!, b = q[(i + 1) % q.length]!;
    if ((a[1] - y) * (b[1] - y) > 0 || a[1] === b[1]) continue;
    const u = a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
    lo = Math.min(lo, u);
    hi = Math.max(hi, u);
  }
  return hi > lo ? [lo, hi] : null;
}

/** Slats in the body's paint, cream where one of the outlines crosses them. */
function striped(qs: readonly Pt[][]): SlatPaint {
  return (u0, u1, y) => {
    for (const q of qs) {
      const h = spanAt(q, y);
      if (h === null || h[1] <= u0 + 0.02 || h[0] >= u1 - 0.02) continue;
      const a = Math.max(u0, h[0]), b = Math.min(u1, h[1]);
      const out: Array<readonly [number, number, string]> = [[a, b, "stripe"]];
      if (a > u0 + 0.01) out.push([u0, a, "body"]);
      if (b < u1 - 0.01) out.push([b, u1, "body"]);
      return out;
    }
    return [[u0, u1, "body"]];
  };
}

/** Five shutters a side: 0.4 m wide, 0.71 m apart. */
const SHUTTERS = [-7.18, -6.47, -5.76, -5.05, -4.34] as const;
/** Low louvre pairs' first edges by side; each louvre 0.26 m wide, the second 0.1 m on. */
const LOUVRES_R = [-3.4, -2.43, -1.3, -0.17, 0.96, 2.07, 3.4] as const;
const LOUVRES_L = [4.6, 3.3, 1.97, 0.93, -0.33, -1.4, -2.58, -3.52] as const;
const DOORS_R = [-2.53, -1.46, -0.86, -0.3, 0.27, 0.78, 1.34, 2.01, 2.9, 3.27, 4.55] as const;
const DOORS_L = [5.2, 4.12, 3.12, 1.7, 0.67, 0.09, -0.43, -1.01, -1.56, -2.14, -2.73, -3.18, -3.64] as const;

function longHood(m: MeshBuilder, l: Df12Livery): void {
  hoodShell(m, -1, CAB0 + 0.02, [-7.5, -3.8, -1.75, 1.36, 3.35]);
  hoodEnd(m, -1, l.shutters === "open" ? "gear" : "body");
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const w = sideWall(s, HW);
      const qs = longStripes(s);
      const slat = striped(qs);
      m.scope("stripes", () => { for (const q of qs) patch(m, "stripe", w, q, 0.004); });
      m.scope("door seams", () => {
        seams(m, "shade", w, [-8.68, -8.2, -7.72, -7.52, -6.83, -6.12, -5.41, -4.7, -3.98], 1.9, 3.88, 0.006);
        seams(m, "shade", w, s > 0 ? DOORS_R : DOORS_L, 1.9, 3.82, 0.006);
        patch(m, "shade", w, box4(-7.72, -3.98, 3.87, 3.885), 0.006);
      });
      m.scope("radiator shutters", () => {
        for (const x of SHUTTERS) {
          if (l.shutters === "open") louvre(m, w, x - 0.2, x + 0.2, 2.1, 3.64, 17, "shutterBack", "shutterBack", slat, 0.76, 0.012);
          else louvre(m, w, x - 0.2, x + 0.2, 2.1, 3.66, 14, "shade", "shade", slat, 0.12, 0.022);
        }
      });
      m.scope("louvres", () => {
        const pair = (x: number, y0: number, y1: number, gap = 0.12): void => {
          for (const a of [x, x + 0.26 + gap]) louvre(m, w, a, a + 0.26, y0, y1, 7, "shade", "shade", slat);
        };
        pair(-8.56, 1.96, 2.38, 0.2);
        for (const x of s > 0 ? LOUVRES_R : LOUVRES_L) pair(x, 1.95, 2.36);
        pair(s > 0 ? 3.4 : 3.2, 3.16, 3.58, s > 0 ? 0.14 : 0.2);
      });
      m.scope("mesh window", () => {
        const [a, b] = s > 0 ? [-3.53, -2.66] : [1.84, 2.71];
        panel(m, "body", w, box4(a - 0.03, b + 0.03, 3.17, 3.87), 0.012);
        patch(m, l.shutters === "open" && s > 0 ? "shade" : "mesh", w, box4(a, b, 3.2, 3.84), 0.015);
      });
      m.scope("door handles", () => {
        for (const x of s > 0 ? [-8.2, -7.3, -1.16, 0.0, 1.06, 2.45] : [-8.2, -7.3, -2.9, -1.85, -0.7, 0.4]) block(m, "shade", x - 0.02, x + 0.02, 2.8, 2.94, ...side(s, HW, HW + 0.025));
      });
    });
  m.scope("end doors", () => {
    const w = endWall(-1, -FACE);
    seams(m, "shade", w, [-0.5, 0.5], 1.95, 3.87, 0.0035);
    patch(m, "shade", w, box4(-0.5, 0.5, 3.87, 3.885), 0.0035);
    // the two doors' joint stops above the script and passes behind the class number
    patch(m, "shade", w, box4(-0.006, 0.006, 3.4, 3.87), 0.0035);
    // the louvres either side of the V's foot, cut by it
    const v: Pt[][] = [-1, 1].map((s): Pt[] => [[s * HF, HI[0]], [s * HF, HI[1]], [0, NOTCH], [0, TIP]]);
    louvre(m, w, -0.39, -0.13, 2.02, 2.43, 8, "shade", "shade", striped([v[0]!]), 0.3, 0.018);
    louvre(m, w, 0.13, 0.39, 2.02, 2.43, 8, "shade", "shade", striped([v[1]!]), 0.3, 0.018);
  });
  m.scope("roof gear", () => {
    // the boxes over the shutters' eaves
    for (const s of [-1, 1])
      for (const [a, b] of [[-7.36, -6.8], [-5.12, -4.64]] as const) block(m, "hoodRoof", a, b, 4.04, 4.27, ...side(s, 0.8, 1.07));
    // the radiator's grating between its raised rails, the two fans under it
    block(m, "roofTop", -7.45, -3.95, TOP, TOP + 0.05, -0.66, 0.66);
    for (const x of [-6.6, -4.85]) {
      m.prism("shutterBack", ngon(18, 0.6, 0, x, 0), TOP + 0.05, TOP + 0.075);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        m.rod("gear", [x - 0.58 * Math.cos(a), TOP + 0.09, 0.58 * Math.sin(a)], [x + 0.58 * Math.cos(a), TOP + 0.09, -0.58 * Math.sin(a)], 0.016, 4, false);
      }
      m.prism("gear", ngon(10, 0.13, 0, x, 0), TOP + 0.075, TOP + 0.12);
    }
    for (const s of [-1, 1]) {
      m.rod("hoodRoof", [-7.2, 4.5, s * 0.66], [-3.7, 4.5, s * 0.66], 0.025, 6);
      for (const x of [-7.1, -5.95, -4.8, -3.8]) m.rod("hoodRoof", [x, TOP, s * 0.66], [x, 4.5, s * 0.66], 0.02, 4, false);
    }
    // the two exhausts and the hatches with their lifting loops
    for (const x of [-2.4, 1.5]) {
      block(m, "hoodRoof", x - 0.8, x + 0.8, TOP, TOP + 0.05, -0.55, 0.55);
      m.emit("smoke", [x, TOP + 0.205, 0], 0.16);
      block(m, "exhaust", x - 0.38, x + 0.38, TOP + 0.05, TOP + 0.2, -0.24, 0.24);
      block(m, "shutterBack", x - 0.3, x + 0.3, TOP + 0.2, TOP + 0.205, -0.16, 0.16);
    }
    for (const s of [-1, 1])
      for (const x of [-3.1, -1.1, -0.1, 2.9, 4.1]) {
        const z = s * 0.7;
        for (const d of [-0.22, 0.22]) m.rod("latch", [x + d, TOP, z], [x + d, TOP + 0.09, z], 0.012, 4, false);
        m.rod("latch", [x - 0.22, TOP + 0.09, z], [x + 0.22, TOP + 0.09, z], 0.012, 4, false);
      }
  });
}

function shortHood(m: MeshBuilder, l: Df12Livery): void {
  hoodShell(m, 1, CAB1 - 0.02, []);
  hoodEnd(m, 1, l.shutters === "open" ? "gear" : "body");
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const w = sideWall(s, HW);
      patch(m, "stripe", w, box4(CAB1, CUT, HI[0], HI[1]), 0.004);
      seams(m, "shade", w, [7.84, 8.23, 8.64], 1.9, 3.82, 0.006);
      for (const a of [7.88, 8.34]) louvre(m, w, a, a + 0.24, 1.95, 2.38, 7, "shade", "shade", striped([]));
      for (const x of [8.17, 8.29]) block(m, "shade", x - 0.011, x + 0.011, 2.76, 2.92, ...side(s, HW, HW + 0.025));
    });
}

// --- the cab ---------------------------------------------------------------------------------------------------

function cab(m: MeshBuilder, l: Df12Livery): void {
  m.scope("body", () => {
    m.sweep("body", "x", [[-CW, 1.63], [CW, 1.63], [CW, CAB_EAVE], [KNEE_Z, CAB_KNEE], [-KNEE_Z, CAB_KNEE], [-CW, CAB_EAVE]], CAB0, [[-CW, 1.63], [CW, 1.63], [CW, CAB_EAVE], [KNEE_Z, CAB_KNEE], [-KNEE_Z, CAB_KNEE], [-CW, CAB_EAVE]], CAB1);
  });
  // the roof: a sheet down each slope over the eaves, and above it one steep hipped top level with the hoods'
  m.scope("roof", () => {
    const a = CAB0 - 0.05, b = CAB1 + 0.05;
    for (const s of [-1, 1]) {
      const sheet: Ring = [[s * (CW + 0.022), CAB_EAVE - 0.02], [s * (KNEE_Z + 0.03), CAB_KNEE + 0.03], [s * (KNEE_Z - 0.01), CAB_KNEE + 0.03], [s * (KNEE_Z - 0.01), CAB_KNEE], [s * (CW - 0.01), CAB_EAVE - 0.02]];
      m.sweep("hoodRoof", "x", sheet, a, sheet, b);
      // the drip strip over the window
      m.slab("hoodRoof", [[6.1, 3.7, s * 1.562], [7.2, 3.7, s * 1.562], [7.2, 3.735, s * 1.537], [6.1, 3.735, s * 1.537]], [0, 0.03, s * 0.035]);
    }
    const ring = (dx: number, z: number): Ring => [[b - dx, z], [b - dx, -z], [a + dx, -z], [a + dx, z]];
    m.cap("shade", ring(0, KNEE_Z - 0.012), CAB_KNEE + 0.012, false);
    m.loft("hoodRoof", ring(0, KNEE_Z + 0.028), CAB_KNEE + 0.031, ring(0.26, 1.08), TOP + 0.004, false);
    m.cap("roofTop", ring(0.26, 1.08), TOP + 0.004);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const w = sideWall(s, CW);
      patch(m, "stripe", w, box4(CAB0, CAB1, DECK - 0.15, DECK), 0.003);
      // the sliding window: the whole width between two fixed lights
      m.scope("window", () => {
        panel(m, "rubber", w, box4(5.75, 7.48, 2.63, 3.45), 0.02);
        for (const [a, b] of [[5.8, 6.12], [6.18, 6.6], [6.64, 6.98], [7.04, 7.43]] as const) patch(m, "glass", w, box4(a, b, 2.68, 3.4), 0.024);
        for (const x of [6.15, 7.01]) block(m, "gear", x - 0.02, x + 0.02, 2.6, 3.47, ...side(s, CW, CW + 0.022));
        const y0 = 3.46, y1 = 3.26;
        m.slab(l.shutters === "open" ? "bezel" : "mesh", [[6.14, y0, s * (CW + 0.022)], [6.74, y0, s * (CW + 0.022)], [6.74, y1, s * 1.645], [6.14, y1, s * 1.645]], [0, 0.0, -s * 0.012]);
      });
      m.scope("side lamp", () => block(m, "bezel", 6.34, 6.52, 2.45, 2.51, ...side(s, CW, 1.645)));
      m.scope("number", () => {
        const u0 = s > 0 ? 6.2 : 7.13;
        const flat: Wall = s > 0 ? w : { x0: 0, z0: -CW, tx: -1, tz: 0, nx: 0, nz: -1 };
        const at = s > 0 ? u0 : -u0;
        dongfeng(m, "white", flat, [at, 2.24], [at + 0.13, 2.25], 0.3, 0.016, 0.004);
        digits(m, flat, "12", at + 0.25, 2.24, 0.11, 0.065);
        digits(m, flat, l.number, at + 0.38, 2.23, 0.165, 0.118);
      });
    });
  // each end wall beside the hoods: a door with its tall rounded window and wiper
  for (const e of [1, -1])
    for (const s of [-1, 1])
      m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"} wall`, () => {
        const w: Wall = { x0: e > 0 ? CAB1 : CAB0, z0: 0, tx: 0, tz: s, nx: e, nz: 0 };
        seams(m, "shade", w, [1.05, 1.53], 1.88, 3.8, 0.003);
        patch(m, "shade", w, box4(1.05, 1.42, 3.8, 3.813), 0.003);
        const r = (d: number): Pt[] => [[1.12 + d, 2.84], [1.18, 2.78 + d], [1.42, 2.78 + d], [1.48 - d, 2.84], [1.48 - d, 3.42], [1.42, 3.48 - d], [1.18, 3.48 - d], [1.12 + d, 3.42]];
        panel(m, "rubber", w, r(0), 0.016);
        patch(m, "glass", w, r(0.028), 0.02);
        m.rod("gearDark", on(w, 1.27, 3.58, 0.03), on(w, 1.34, 2.95, 0.035), 0.01, 5);
        block(m, "bezel", e > 0 ? CAB1 : CAB0 - 0.03, e > 0 ? CAB1 + 0.03 : CAB0, 2.5, 2.66, ...side(s, 1.45, 1.49));
      });
  m.scope("roof gear", () => {
    // the brake resistor's box across the cab roof, and the horns ahead of it
    block(m, "cabBox", 5.95, 6.95, TOP, 4.55, -0.62, 0.62);
    for (const x of [6.2, 6.45, 6.7]) block(m, "shutterBack", x - 0.06, x + 0.06, 4.55, 4.556, -0.5, 0.5);
    horn(m, 1, 7.55, -0.42, TOP + 0.1);
    horn(m, 1, 7.55, 0.42, TOP + 0.1);
    m.rod("latch", [7.3, TOP + 0.05, -0.55], [7.3, TOP + 0.05, 0.55], 0.014, 5);
  });
}

// --- walkways --------------------------------------------------------------------------------------------------

function walkways(m: MeshBuilder): void {
  const HI_Y = 2.75, MID = 2.28, Z = SW + 0.02, r = 0.022;
  const rod = (a: Vec3, b: Vec3): void => m.rod("handrail", a, b, r, 6, false);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right rail" : "left rail", () => {
      const run = (x0: number, x1: number, posts: readonly number[], e: number): void => {
        rod([x0, HI_Y, s * Z], [x1, HI_Y, s * Z]);
        rod([x0, MID, s * Z], [posts[posts.length - 1]!, MID, s * Z]);
        for (const x of posts) {
          rod([x, DECK - 0.09, s * Z], [x, HI_Y, s * Z]);
          block(m, "stripe", x - 0.05, x + 0.05, DECK - 0.12, DECK + 0.03, ...side(s, SW - 0.02, SW + 0.05));
        }
        // the end bends down past the sill to a grab iron over the step
        rod([x1, HI_Y, s * Z], [x1 + e * 0.12, HI_Y - 0.2, s * Z]);
        rod([x1 + e * 0.12, HI_Y - 0.2, s * Z], [x1 + e * 0.16, 0.84, s * Z]);
        rod([x1 + e * 0.16, 0.84, s * Z], [SILL * e + e * 0.1, 0.84, s * (Z - 0.06)]);
      };
      const posts: number[] = [];
      for (let i = 0; i < 15; i++) posts.push(4.95 - i * 0.921);
      run(CAB0, -8.45, posts, -1);
      run(CAB1, 8.56, [7.95, 8.45], 1);
    });
  for (const e of [1, -1])
    m.scope(e > 0 ? "short hood end rail" : "long hood end rail", () => {
      const x = e * (BEAM - 0.04);
      rod([x, HI_Y, -1.22], [x, HI_Y, 1.22]);
      rod([x, MID, -0.88], [x, MID, 0.88]);
      for (const z of [-0.88, 0, 0.88]) {
        rod([x, DECK - 0.05, z], [x, HI_Y, z]);
        block(m, "body", Math.min(x, x + e * 0.07), Math.max(x, x + e * 0.07), DECK - 0.06, DECK + 0.06, z - 0.05, z + 0.05);
      }
      for (const s of [-1, 1]) {
        rod([x, HI_Y, s * 1.22], [x, HI_Y - 0.22, s * 1.33]);
        rod([x, HI_Y - 0.22, s * 1.33], [x, 1.25, s * 1.58]);
        rod([x, 1.25, s * 1.58], [x, 0.84, s * 1.55]);
        rod([x, 0.84, s * 1.55], [x, 0.84, s * 1.3]);
      }
    });
}

// --- the distant model -------------------------------------------------------------------------------------------

/**
 * The DF12 for distant views (docs/models/lod.md, lodLocos.ts): the two hoods and the wider cab close
 * behind the front as shells, the V on both ends, the sills, the battery box and the bogies.
 */
export function buildDf12Lod(params?: ParamValues, budget = 100): MeshBuilder {
  const l = liveryOf(params);
  const hood = (x0: number, x1: number, e: number): LodShell => ({
    y0: DECK, xc: (x0 + x1) / 2, tip: [[DECK, (x1 - x0) / 2], [TOP, (x1 - x0) / 2]], hw: [[DECK, HW], [EAVE, HW], [TOP, 0.8]],
    side: [[DECK, EAVE, "body"], [EAVE, TOP, "hoodRoof"]] as LodBand[], end: [[DECK, TOP, "body"]], roof: "hoodRoof", ends: [e],
  });
  const cabShell: LodShell = {
    y0: 1.63, xc: (CAB0 + CAB1) / 2, tip: [[1.63, (CAB1 - CAB0) / 2], [TOP, (CAB1 - CAB0) / 2]], hw: [[1.63, CW], [CAB_EAVE, CW], [TOP, 1.08]],
    side: [[1.63, CAB_EAVE, "body"], [CAB_EAVE, TOP, "hoodRoof"]], end: [[1.63, TOP, "body"]], roof: "hoodRoof",
  };
  // the stripes, shutters, end plates and battery box are single faces laid on by hand
  const m = locoLod({
    palette: paletteOf(l),
    shells: [hood(-FACE, CAB0, -1), hood(CAB1, FACE, 1), cabShell],
    boxes: [
      { name: "deck", mat: "body", x: [-SILL, SILL], y: [FOOT, DECK], w: SW },
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 1.8 + 0.525 + 0.1, top: FOOT })),
  }, budget - 32);
  m.scope("stripes", () => {
    for (const e of [1, -1]) for (const s of [-1, 1]) patch(m, "stripe", endWall(e, e * FACE), [[s * HW, HI[0]], [s * HW, HI[1]], [0, NOTCH], [0, TIP]], 0.012);
    for (const s of [-1, 1]) {
      patch(m, l.shutters === "open" ? "shutterBack" : "shade", sideWall(s, HW), box4(-7.38, -4.14, 2.7, 3.64), 0.012);
      patch(m, "stripe", sideWall(s, HW), box4(-FACE, s > 0 ? 3.6 : 2.1, 2.45, 2.65), 0.012);
      patch(m, "stripe", sideWall(s, SW), box4(-SILL, SILL, DECK - 0.15, DECK), 0.012);
      patch(m, LOD_GLASS, sideWall(s, CW), box4(5.75, 7.48, 2.63, 3.45), 0.012);
      patch(m, "tank", sideWall(s, 1.36), box4(-2.3, 2.3, 0.3, FOOT), 0);
    }
    for (const e of [1, -1]) patch(m, "beamYellow", endWall(e, e * SILL), [[-1.41, 0.3], [1.41, 0.3], [1.25, 1.46], [-1.25, 1.46]], 0.02);
  });
  return m;
}
