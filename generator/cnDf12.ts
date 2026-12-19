// The China Railways DF12 "Dongfeng 12" (CRRC Ziyang, 1997 on; 357 built), the heavy shunting
// and transfer diesel-electric: a Co-Co hood unit with the 16V240ZJB engine (2,430 kW), 100 km/h,
// 138 t (150 t ballasted). Measured from the photographs in assets/cr-df12/ (SOURCES.md): the
// side and the short hood's face from DF12 0050 (orange), the long hood's face and the blue
// livery from DF12 0059, the far side's stripes from DF12 0004; and the published figures:
// 19.9 m over the couplers, an 18.7 m frame, 3.256 m wide, 4.58 m high, two three-axle bogies of
// 2 x 1.8 m, 1.05 m wheels.
//
// A frame with walkways all round and one cab between a short hood (No. 2 end, +X) and a long
// hood (No. 1 end, -X), the two driving desks set diagonally in it; the cab wider than the hoods,
// with a window either side of each hood in its front and rear walls. Each hood's end carries
// the round headlight standing on its roof edge and the cream "V" across its face; the buffer
// beam below the end platform the yellow and black chevron stripes, the two lamp boxes and the
// red coupler pocket with the AAR knuckle coupler (Chinese type 13). The long hood's side the
// cream stripe stepping up at either end, its louvred doors and the radiator's tall grilles at
// the No. 1 end, the roof's radiator fans and the exhaust.
//
// Metres, +X toward the short hood, wheel contact at y = 0. See docs/models/china-locos.md.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { tubeX } from "./cd163.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { LOD_GLASS, type LodBand, type LodShell } from "./lodKit.ts";
import { locoLod, sideWindows } from "./lodLocos.ts";
import { DIESEL_PALETTE, block, bogie, exhaust, extrude, horn, paint, roofFan, side, type BogieSpec } from "./dieselParts.ts";
import { knuckleCoupler } from "./usHoodKit.ts";

export interface Df12Livery {
  title: string;
  /** The running number on the buffer beams (the photographed unit). */
  number: string;
  body: string;
  stripe: string;
}

export const DF12_LIVERIES = {
  orange: { title: "Orange", number: "0050", body: "#e8551f", stripe: "#f1dc93" },
  blue: { title: "Blue", number: "0059", body: "#2b62ad", stripe: "#eef1f2" },
} as const satisfies Record<string, Df12Livery>;

export const DF12_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "orange",
  values: Object.entries(DF12_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];

/** Length over the coupler faces (19.9 m); the frame's end sills at |x| = 9.35 (18.7 m). */
export const DF12_LENGTH = 19.9;
const FACE = DF12_LENGTH / 2;
const SILL = 9.35;
/** The walkway's top, the frame's foot. */
const DECK = 1.6;
const FOOT = 1.05;
/** The frame's half width (3.2 m; the real 3.256 m kept within the US gauge's 3.3 m with the handrails). */
const W = 1.6;
/** The hoods: 2.2 m wide, the roof's corners chamfered from 3.85 m to the 4.1 m top. */
const HW = 1.1;
const HOOD_TOP = 4.1;
const HOOD: Ring = [[-HW, DECK], [HW, DECK], [HW, 3.85], [HW - 0.22, HOOD_TOP], [-(HW - 0.22), HOOD_TOP], [-HW, 3.85]];
/** The cab: 3.0 m wide, the roof rounding to 4.35 m. */
const CAB: Ring = [[-1.5, DECK], [1.5, DECK], [1.5, 3.95], [1.42, 4.12], [1.25, 4.24], [0.9, 4.32], [0, 4.35], [-0.9, 4.32], [-1.25, 4.24], [-1.42, 4.12], [-1.5, 3.95]];
/** Along x: the long hood, the cab, the short hood (DF12 0050's side). */
const LONG: [number, number] = [-8.6, 2.6];
const CABX: [number, number] = [2.6, 5.3];
const SHORT: [number, number] = [5.3, 8.6];
/** Bogie centres 9.2 m, axles 1.8 m apart, 1.05 m wheels. */
const PIVOT = 4.6;
/** The cab's windows: 3.0 .. 3.7 m. */
const WIN: [number, number] = [3.0, 3.7];

export function buildDf12(params?: ParamValues): MeshBuilder {
  const l = liveryOf(params);
  const m = new MeshBuilder(paletteOf(l));
  m.scope("frame", () => frame(m, l));
  m.scope("long hood", () => hood(m, LONG, -1));
  m.scope("short hood", () => hood(m, SHORT, 1));
  m.scope("cab", () => cab(m));
  m.scope("walkways", () => walkways(m));
  const spec: BogieSpec = {
    axles: [-1.8, 0, 1.8], wheelR: 0.525, frameHalf: 2.5, frameTop: 1.0, frameBottom: 0.65, frameZ: [0.92, 1.06],
    primary: "coil", secondary: [-0.9, 0.9], secondaryZ: 1.18, bolster: 1.2,
  };
  m.scope("bogies", () => {
    m.scope("short hood bogie", () => bogie(m, PIVOT, spec));
    m.scope("long hood bogie", () => bogie(m, -PIVOT, spec));
  });
  m.scope("underframe", () => underframe(m));
  return m;
}

function liveryOf(params?: ParamValues): Df12Livery {
  const { livery } = resolveParams(DF12_PARAMS, params);
  return DF12_LIVERIES[livery as keyof typeof DF12_LIVERIES];
}

function paletteOf(l: Df12Livery): Record<string, MaterialSpec> {
  return {
    ...DIESEL_PALETTE,
    body: paint(l.body), stripe: paint(l.stripe), hoodRoof: paint(l.body, 0.6),
    beamYellow: paint("#f0c419"), beamBlack: paint("#1d1d1f"), pocket: paint("#cf2a1f"), knuckle: paint("#3a3b3d", 0.7),
  };
}

/** A flat quad on a side (z = s * zz, facing s) from four [x, y] corners. */
function sideQuad(m: MeshBuilder, mat: string, s: number, zz: number, q: ReadonlyArray<readonly [number, number]>): void {
  const p = q.map(([x, y]): Vec3 => [x, y, s * zz]);
  m.facets(mat, s > 0 ? [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!] : [p[0]!, p[2]!, p[1]!, p[0]!, p[3]!, p[2]!], [0, 0, s]);
}

/** A flat quad on an end (x = e * xx, facing e) from four [z, y] corners, z seen from ahead of that end's left. */
function endQuad(m: MeshBuilder, mat: string, e: number, xx: number, q: ReadonlyArray<readonly [number, number]>): void {
  const p = q.map(([z, y]): Vec3 => [e * xx, y, -e * z]);
  m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [e, 0, 0]);
}

// ---------------------------------------------------------------------------

function frame(m: MeshBuilder, l: Df12Livery): void {
  m.scope("deck", () => {
    block(m, "body", -(SILL - 0.17), SILL - 0.17, FOOT, DECK, -W, W);
    // the cream edge along the walkway's sides
    for (const s of [-1, 1]) sideQuad(m, "stripe", s, W + 0.003, [[-SILL, DECK - 0.1], [SILL, DECK - 0.1], [SILL, DECK], [-SILL, DECK]]);
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "short hood end" : "long hood end", () => {
      const along = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      // the buffer beam: the yellow plate 0.35 .. 1.4 m under the body-coloured top, its chevron stripes
      m.scope("buffer beam", () => {
        block(m, "beamYellow", ...along(SILL - 0.16, SILL), 0.35, 1.4, -W + 0.04, W - 0.04);
        block(m, "body", ...along(SILL - 0.2, SILL + 0.01), 1.4, DECK, -W, W);
        const x = SILL + 0.004;
        for (let i = -4; i <= 4; i++) {
          // stripes leaning out from the middle, 0.18 m wide, clipped to the plate
          const z = i * 0.36, k = 0.55;
          const lean = z === 0 ? 0 : Math.sign(z) * k;
          const lo = 0.36, hi = 1.39;
          const q: Array<[number, number]> = [[z - 0.09, lo], [z + 0.09, lo], [z + 0.09 + lean * (hi - lo), hi], [z - 0.09 + lean * (hi - lo), hi]];
          if (Math.abs(z) < 0.2) continue;
          const clip = q.map(([u, v]): [number, number] => [Math.max(-W + 0.05, Math.min(W - 0.05, u)), v]);
          endQuad(m, "beamBlack", e, x, clip);
        }
      });
      m.scope("coupler pocket", () => {
        block(m, "pocket", ...along(SILL, SILL + 0.06), 0.4, 1.25, -0.42, 0.42);
        block(m, "pocket", ...along(SILL + 0.06, SILL + 0.22), 0.4, 0.6, -0.55, 0.55);
      });
      knuckleCoupler(m, e, SILL, FACE, 0.88);
      m.scope("lamps", () => {
        for (const z of [-1.2, 1.2]) {
          block(m, "steel", ...along(SILL - 0.08, SILL + 0.06), DECK, DECK + 0.24, z - 0.26, z + 0.26);
          for (const [dz, lens] of [[-0.12, "lampHead"], [0.12, "lampRed"]] as const) {
            const r = ngon(10, 0.075, 0, z + dz, DECK + 0.12);
            extrude(m, e > 0 ? lens : (lens === "lampHead" ? "lampRed" : "lampHead"), "x", r, along(SILL + 0.06, SILL + 0.075));
          }
        }
      });
      m.scope("number", () => {
        const text = `12 ${l.number}`;
        const w = strokeWidth(text, 0.06, 0.018);
        m.facets("white", strokeText(text, -w / 2, DECK - 0.085, 0.14, 0.06, 0.018, false).map(([u, v]): Vec3 => [e * (SILL + 0.015), v, -e * u]), [e, 0, 0]);
      });
      m.scope("steps", () => {
        for (const s of [-1, 1]) {
          for (const y of [0.5, 0.92]) block(m, "steel", ...along(SILL - 0.55, SILL - 0.18), y, y + 0.04, ...side(s, 1.15, W - 0.05));
          block(m, "steel", ...along(SILL - 0.55, SILL - 0.18), 0.5, FOOT + 0.05, ...side(s, W - 0.07, W - 0.03));
        }
      });
    });
}

function hood(m: MeshBuilder, [x0, x1]: [number, number], e: number): void {
  m.scope("body", () => m.sweep("body", "x", HOOD, x0, HOOD, x1));
  m.scope("roof", () => {
    const r: Ring = [[-HW, 3.85], [HW, 3.85], [HW - 0.22, HOOD_TOP], [-(HW - 0.22), HOOD_TOP]];
    const up = r.map(([z, y]): [number, number] => [z * 1.004, y + 0.004]);
    m.sweep("hoodRoof", "x", up, x0, up, x1, false);
  });
  const end = e > 0 ? x1 : x0;
  const out = (d: number) => end + e * d;
  const zz = HW + 0.004;
  // the cream stripe along the sides
  m.scope("stripes", () => {
    for (const s of [-1, 1]) {
      if (e > 0) {
        // the short hood: the face's top band carried back along the side to the cab
        sideQuad(m, "stripe", s, zz, [[x0, 3.62], [x1, 3.62], [x1, 3.8], [x0, 3.8]]);
      } else {
        // the long hood: high at either end, low along the middle, joined by leaning steps
        const lo: [number, number] = [2.3, 2.52], hi: [number, number] = [3.58, 3.8];
        const a = x0 + 2.3, b = x1 - 1.9, rise = 0.8;
        sideQuad(m, "stripe", s, zz, [[x0, hi[0]], [a, hi[0]], [a, hi[1]], [x0, hi[1]]]);
        sideQuad(m, "stripe", s, zz, [[a + rise, lo[0]], [a + rise + 0.25, lo[0]], [a + 0.25, hi[0]], [a, hi[0]]]);
        sideQuad(m, "stripe", s, zz, [[a + rise, lo[0]], [b, lo[0]], [b, lo[1]], [a + rise, lo[1]]]);
        sideQuad(m, "stripe", s, zz, [[b - 0.25, lo[0]], [b, lo[0]], [b + rise, hi[0]], [b + rise - 0.25, hi[0]]]);
        sideQuad(m, "stripe", s, zz, [[b + rise - 0.25, hi[0]], [x1, hi[0]], [x1, hi[1]], [b + rise - 0.25, hi[1]]]);
      }
    }
  });
  // louvred doors: a seam every door, louvres low on each, and the radiator's tall grilles at the long hood's end
  m.scope("doors", () => {
    const n = Math.max(2, Math.round((x1 - x0) / 0.95));
    const w = (x1 - x0) / n;
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const xa = x0 + i * w, xb = xa + w;
        if (i > 0) sideQuad(m, "louvre", s, zz + 0.001, [[xa - 0.012, DECK + 0.05], [xa + 0.012, DECK + 0.05], [xa + 0.012, 3.82], [xa - 0.012, 3.82]]);
        const radiator = e < 0 && xb <= x0 + 2.4;
        const [g0, g1] = radiator ? [2.6, 3.5] : [1.75, 2.2];
        m.scope(radiator ? "radiator grille" : "louvre", () => {
          sideQuad(m, "grille", s, zz + 0.001, [[xa + 0.16, g0], [xb - 0.16, g0], [xb - 0.16, g1], [xa + 0.16, g1]]);
          for (let y = g0 + 0.05; y < g1 - 0.03; y += 0.09)
            sideQuad(m, "louvre", s, zz + 0.003, [[xa + 0.19, y], [xb - 0.19, y], [xb - 0.19, y + 0.035], [xa + 0.19, y + 0.035]]);
        });
      }
    // the engine room's small window (DF12 0050, a door behind the stripe's step)
    if (e < 0)
      for (const s of [-1, 1]) sideQuad(m, "glass", s, zz + 0.002, [[x0 + 3.5, 2.85], [x0 + 3.95, 2.85], [x0 + 3.95, 3.35], [x0 + 3.5, 3.35]]);
  });
  // the end: the cream V and top band on the face, the round headlight standing on the roof's edge
  m.scope("end", () => {
    const xx = Math.abs(end) + 0.003;
    endQuad(m, "stripe", e, xx, [[-HW, 3.62], [HW, 3.62], [HW, 3.8], [-HW, 3.8]]);
    const tip = 2.15, arm = 0.26;
    endQuad(m, "stripe", e, xx, [[-HW, 3.62], [-HW + arm, 3.62], [arm / 2, tip], [-arm / 2, tip]]);
    endQuad(m, "stripe", e, xx, [[HW - arm, 3.62], [HW, 3.62], [arm / 2, tip], [-arm / 2, tip]]);
    m.scope("emblem", () => {
      const w = strokeWidth("12", 0.07, 0.02);
      m.facets("stripe", strokeText("12", -w / 2, 3.22, 0.16, 0.07, 0.02, false).map(([u, v]): Vec3 => [e * xx, v, -e * u]), [e, 0, 0]);
    });
    m.scope("headlight", () => {
      const lx = out(-0.12);
      block(m, "hoodRoof", Math.min(lx - 0.15, lx + 0.15), Math.max(lx - 0.15, lx + 0.15), HOOD_TOP, HOOD_TOP + 0.08, -0.18, 0.18);
      const rim = ngon(14, 0.23, 0, 0, HOOD_TOP + 0.26), lens = ngon(14, 0.17, 0, 0, HOOD_TOP + 0.26);
      extrude(m, "body", "x", rim, [Math.min(out(-0.3), out(0.08)), Math.max(out(-0.3), out(0.08))]);
      extrude(m, "lampHead", "x", lens, [Math.min(out(0.08), out(0.095)), Math.max(out(0.08), out(0.095))]);
    });
  });
  // on the long hood's roof: the exhaust over the engine and the radiator's two fans at its end
  if (e < 0)
    m.scope("roof gear", () => {
      exhaust(m, x1 - 3.6, 0, HOOD_TOP, HOOD_TOP + 0.22, 0.5, 0.3);
      block(m, "hoodRoof", x0 + 0.5, x0 + 3.1, HOOD_TOP, HOOD_TOP + 0.1, -0.85, 0.85);
      for (const x of [x0 + 1.15, x0 + 2.45]) roofFan(m, x, 0, HOOD_TOP + 0.1, 0.5);
      block(m, "hoodRoof", x1 - 6.2, x1 - 4.4, HOOD_TOP, HOOD_TOP + 0.08, -0.7, 0.7);
    });
}

function cab(m: MeshBuilder): void {
  const [x0, x1] = CABX;
  m.scope("body", () => m.sweep("body", "x", CAB.filter(([, y]) => y <= 3.95 + 1e-9), x0, CAB.filter(([, y]) => y <= 3.95 + 1e-9), x1));
  m.scope("roof", () => {
    const r = CAB.filter(([, y]) => y >= 3.95 - 1e-9);
    m.sweep("hoodRoof", "x", r, x0 - 0.04, r, x1 + 0.04);
  });
  // the windows either side of each hood in the front and rear walls
  m.scope("end windows", () => {
    for (const x of [x0, x1])
      for (const s of [-1, 1]) {
        const e = x === x1 ? 1 : -1;
        m.scope(`${e > 0 ? "front" : "rear"} ${s * e > 0 ? "left" : "right"}`, () => {
          block(m, "rubber", x + (e > 0 ? -0.01 : -0.02), x + (e > 0 ? 0.02 : 0.01), WIN[0], WIN[1] + 0.05, ...side(s, HW + 0.06, 1.44));
          block(m, "glass", x + (e > 0 ? -0.005 : -0.03), x + (e > 0 ? 0.03 : 0.005), WIN[0] + 0.04, WIN[1] + 0.01, ...side(s, HW + 0.1, 1.4));
        });
      }
  });
  // per side the big sliding window with its sun visor (behind) and the door's narrow window (ahead)
  m.scope("side windows", () => {
    for (const s of [-1, 1]) {
      for (const [p, q] of [[x0 + 0.25, x0 + 1.25], [x0 + 1.65, x0 + 2.1]] as const) {
        block(m, "rubber", p, q, WIN[0] - 0.02, WIN[1] + 0.02, ...side(s, 1.49, 1.52));
        block(m, "glass", p + 0.04, q - 0.04, WIN[0] + 0.02, WIN[1] - 0.02, ...side(s, 1.5, 1.525));
      }
      block(m, "steel", x0 + 0.25, x0 + 1.25, WIN[1] + 0.06, WIN[1] + 0.09, ...side(s, 1.5, 1.62));
      // the door's seam and handrails
      sideQuad(m, "louvre", s, 1.503, [[x0 + 1.55, DECK + 0.05], [x0 + 1.58, DECK + 0.05], [x0 + 1.58, 3.85], [x0 + 1.55, 3.85]]);
      sideQuad(m, "louvre", s, 1.503, [[x0 + 2.2, DECK + 0.05], [x0 + 2.23, DECK + 0.05], [x0 + 2.23, 3.85], [x0 + 2.2, 3.85]]);
    }
  });
  m.scope("horns", () => {
    horn(m, 1, x0 + 1.0, 0.35, 4.46);
    horn(m, -1, x0 + 1.6, -0.35, 4.46);
  });
}

function walkways(m: MeshBuilder): void {
  const ys = [2.2, 2.65];
  const Z = W - 0.04;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right rail" : "left rail", () => {
      for (const [x0, x1] of [[-SILL + 0.15, LONG[1] - 0.1], [CABX[1] + 0.1, SILL - 0.15]] as const) {
        for (const y of ys) tubeX(m, "handrail", 0.018, x0, y, s * Z, x1, y, s * Z, 6);
        const n = Math.max(1, Math.round((x1 - x0) / 1.1));
        for (let i = 0; i <= n; i++) m.prism("handrail", ngon(6, 0.018, 0, x0 + ((x1 - x0) * i) / n, s * Z), DECK, ys[1]!);
      }
    });
  m.scope("end rails", () => {
    for (const x of [-SILL + 0.15, SILL - 0.15])
      for (const s of [-1, 1]) {
        for (const y of ys) m.sweep("handrail", "z", ngon(6, 0.018, 0, x, y), s * 0.45, ngon(6, 0.018, 0, x, y), s * Z);
        m.prism("handrail", ngon(6, 0.018, 0, x, s * 0.45), DECK, ys[1]!);
      }
  });
}

function underframe(m: MeshBuilder): void {
  m.scope("fuel tank", () => {
    const sec: Ring = [[-1.35, 0.5], [-1.2, 0.36], [1.2, 0.36], [1.35, 0.5], [1.4, FOOT], [-1.4, FOOT]];
    m.sweep("tank", "x", sec, -2.3, sec, 0.9);
    for (const s of [-1, 1]) block(m, "steel", -0.85, -0.55, 0.6, 0.85, ...side(s, 1.39, 1.43));
  });
  m.scope("air reservoirs", () => {
    for (const s of [-1, 1]) block(m, "spring", 1.2, 2.0, 0.6, 0.95, ...side(s, 0.5, 0.95));
  });
}

/**
 * The DF12 for distant views (docs/models/lod.md, lodLocos.ts): the two hoods and the cab as
 * shells from their sections, the walkway deck, the buffer beams, the fuel tank and the bogies.
 */
export function buildDf12Lod(params?: ParamValues, budget = 100): MeshBuilder {
  const l = liveryOf(params);
  const halfOf = (ring: Ring) => ring.filter(([z, y]) => z > 0 || y === Math.max(...ring.map((p) => p[1]))).map(([z, y]) => [y, Math.max(0.1, Math.abs(z))] as const)
    .filter(([y], i, a) => i === 0 || y > a[i - 1]![0]);
  const hoodSide: LodBand[] = [[DECK, 3.85, "body"], [3.85, HOOD_TOP, "hoodRoof"]];
  const hood = ([x0, x1]: [number, number], e: number): LodShell => ({
    y0: DECK, xc: (x0 + x1) / 2, tip: [[DECK, (x1 - x0) / 2], [HOOD_TOP, (x1 - x0) / 2]], hw: halfOf(HOOD),
    side: hoodSide, end: [[DECK, 3.62, "body"], [3.62, 3.8, "stripe"], [3.8, HOOD_TOP, "body"]], roof: "hoodRoof", ends: [e],
  });
  const cab: LodShell = {
    y0: DECK, xc: (CABX[0] + CABX[1]) / 2, tip: [[DECK, (CABX[1] - CABX[0]) / 2], [4.35, (CABX[1] - CABX[0]) / 2]], hw: halfOf(CAB),
    side: [[DECK, 3.95, "body"], [3.95, 4.35, "hoodRoof"]], end: [[DECK, 3.95, "body"], [3.95, 4.35, "hoodRoof"]], roof: "hoodRoof",
    endWindows: [-1, 1].map((s) => ({ u: s > 0 ? [HW + 0.1, 1.4] as const : [-1.4, -(HW + 0.1)] as const, y: WIN, mat: LOD_GLASS, optional: 0.3 })),
    sideWindows: sideWindows([{ u: [CABX[0] + 0.25, CABX[0] + 1.25], y: WIN }]),
  };
  return locoLod({
    palette: paletteOf(l),
    shells: [hood(LONG, -1), hood(SHORT, 1), cab],
    boxes: [
      { name: "deck", mat: "body", x: [-SILL, SILL], y: [FOOT, DECK], w: W },
      { name: "fuel tank", mat: "tank", x: [-2.3, 0.9], y: [0.36, FOOT], w: 1.4, top: false, optional: 35 },
      ...[-1, 1].map((e) => ({ name: "buffer beam", mat: "beamYellow", x: e > 0 ? [SILL - 0.16, SILL] as const : [-SILL, -SILL + 0.16] as const, y: [0.35, FOOT] as const, w: W - 0.04, top: false as const, optional: 30 })),
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 1.8 + 0.525 + 0.2, top: FOOT })),
  }, budget);
}
