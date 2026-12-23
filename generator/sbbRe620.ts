// The SBB Re 6/6 (later Re 620), Bo'Bo'Bo' of 1972 to 1980 by SLM, BBC and SAAS, measured on
// photographs through fitted cameras (assets/sbb-re620/SOURCES.md, docs/models/recognisable-locos.md).
// Two photographed series units: 11646 "Bussigny" in green with round lamps and 11611 "Rueti ZH"
// in red with wide rectangular ones. The cab ends, side fittings and wheels are the Re 4/4 II's
// (sbbBoFace.ts); this file holds what is the Re 6/6's own: the length on three bogies, four windows
// about the town's arms, five grilles a side, the hoods and switchgear on the roof, the sill cut
// up between the cabs, the buffers' wide plates.
//
// Metres, +X forward, +Y up, +Z right; a side is laid out in the reader's u (x on the right side, -x on the left).

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamValues } from "./design.ts";
import { enumParam } from "./emuParts.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { c, rect, roundRect, singleArm, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { letters, wordWidth } from "./letters.ts";
import { locoLod } from "./lodLocos.ts";
import type { Pt } from "./cabNose.ts";
import {
  BEAM, CORNER_PANE, CROWN, EAVE, FOOT, HALF, LINE, SBB_PALETTE, SCREEN, SILL, drawSbbBeam, drawSbbFace, drawSbbWalls, onWall, outline,
  WHEEL_R, sbbCabDoor, sbbCabWindow, sbbLetters, sbbRoofGrille, sbbSideNumber, sbbWindow,
} from "./sbbBoFace.ts";

/** |x| of the buffer heads (19.31 m over them) and the faces' foot; the bogie pivots (2 x 5.70 m) and half a wheelbase. */
export const BUFFERS = 9.655, TIP = 9.01, PIVOT = 5.7, HALF_BASE = 1.45;
/** The four machine-room windows in the reader's u, and their sill and head: lower than the Re 4/4 II's. */
export const WINDOWS = { x: [[-5.475, -4.09], [-2.285, -0.9], [0.9, 2.285], [4.09, 5.475]], y: [2.35, 3.075] } as const;
/** The five roof grilles of a side. */
export const GRILLES = [[-7.0, -4.4], [-4.12, -1.56], [-1.28, 1.28], [1.56, 4.12], [4.4, 7.0]] as const;
/** The sill's bottom between the cabs, and where it slopes up from the deep ends (|x|). */
const SILL_MID = 0.985, SILL_CUT = [6.5, 7.1] as const;

type Arms = "bussigny" | "rueti";
interface Livery { title: string; number: string; town: string; arms: Arms; lamps: "round" | "wide"; palette: Record<string, MaterialSpec> }
const LIVERIES: Record<string, Livery> = {
  green: {
    title: "SBB green", number: "11646", town: "BUSSIGNY", arms: "bussigny", lamps: "round",
    palette: {
      paint: c("#263a33", 0.45), paintDark: c("#141f1c", 0.7), sill: c("#45433f", 0.7), roof: c("#7d7a74", 0.7), rib: c("#5b5a58", 0.7), ribGap: c("#343434", 0.85),
      trim: { color: "#c3c2ba", metallic: 0.3, roughness: 0.4 }, cornerRim: c("#1b2421", 0.8), sideRim: c("#8d918c", 0.6), rail: { color: "#cfd0cc", metallic: 0.35, roughness: 0.35 }, clamp: c("#6d6b66", 0.7), roofBox: c("#5e6062", 0.7), hoodPanel: c("#3a3c3f", 0.7),
      armsTop: c("#efeee6", 0.5), armsFoot: c("#c3202b", 0.5), charge: c("#77797f", 0.5),
    },
  },
  red: {
    title: "SBB red", number: "11611", town: "RUTI ZH", arms: "rueti", lamps: "wide",
    palette: {
      paint: c("#d2262b", 0.45), paintDark: c("#7c1519", 0.7), sill: c("#6a6358", 0.7), roof: c("#8a8376", 0.75), rib: c("#4b3f3b", 0.75), ribGap: c("#2c2422", 0.85),
      trim: { color: "#c9c9c4", metallic: 0.3, roughness: 0.4 }, cornerRim: { color: "#c9c9c4", metallic: 0.3, roughness: 0.4 }, sideRim: c("#a39a8f", 0.6), rail: { color: "#c9c9c4", metallic: 0.3, roughness: 0.4 }, clamp: c("#6d645c", 0.7), roofBox: c("#55504b", 0.75), hoodPanel: c("#332f2d", 0.75),
      armsTop: c("#e8c348", 0.5), armsFoot: c("#e8c348", 0.5), charge: c("#5b2a1b", 0.5),
      // brake dust on everything below
      bogie: c("#443e37", 0.8), bogieLight: c("#625a4e", 0.8), spring: c("#5a5248", 0.8), sillDark: c("#2b2824", 0.85),
    },
  },
};
export const RE620_PARAMS = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, l]) => [k, l.title])))];
/** The running number a livery's unit carries. */
export const re620Number = (livery: string): string => LIVERIES[livery]!.number;
const liveryOf = (v?: ParamValues): Livery => LIVERIES[resolveParams(RE620_PARAMS, v).livery!]!;

const chunk = (t: ReadonlyArray<readonly [number, number]>): Ring[] => { const r: Ring[] = []; for (let i = 0; i + 2 < t.length; i += 3) r.push([[...t[i]!], [...t[i + 1]!], [...t[i + 2]!]]); return r; };

/** The sill flush under the sides: deep under the cabs, cut up between them; it ends in the flat beams ahead of the faces' corners. */
function sill(m: MeshBuilder): void {
  const [a, b] = SILL_CUT, f = TIP + BEAM.out;
  const bottom = (x: number): number => (Math.abs(x) >= b - 1e-6 ? SILL : SILL_MID);
  // one half's plan from the middle to the end: [x, z]
  const half: Array<[number, number]> = [[a, HALF], [b, HALF], [TIP - 0.76, HALF], [TIP - 0.42, 1.425], [f, BEAM.w]];
  const line: Array<[number, number]> = [...[...half].reverse().map(([x, z]): [number, number] => [-x, z]), ...half];
  m.scope("sill", () => {
    for (const s of [-1, 1])
      for (let i = 1; i < line.length; i++) {
        const [[x0, z0], [x1, z1]] = [line[i - 1]!, line[i]!];
        const q: Vec3[] = [[x0, bottom(x0), s * z0], [x1, bottom(x1), s * z1], [x1, FOOT, s * z1], [x0, FOOT, s * z0]];
        m.facets("sill", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [z0 - z1, 0, s * (x1 - x0)]);
      }
    // the ledge the face stands back from at the corners
    const top: Ring = [...half.slice(2), ...half.slice(2).reverse().map(([x, z]): [number, number] => [x, -z])];
    for (const e of [-1, 1]) {
      m.cap("sill", top.map(([x, z]): [number, number] => [e * x, e * z]), FOOT);
      m.facets("sill", ([[e * f, SILL, -BEAM.w], [e * f, SILL, BEAM.w], [e * f, FOOT, BEAM.w], [e * f, SILL, -BEAM.w], [e * f, FOOT, BEAM.w], [e * f, FOOT, -BEAM.w]] as Vec3[]), [e, 0, 0]);
    }
    for (let i = 1; i < line.length; i++) {
      const [[x0, z0], [x1, z1]] = [line[i - 1]!, line[i]!];
      const q: Vec3[] = [[x0, bottom(x0), -z0], [x1, bottom(x1), -z1], [x1, bottom(x1), z1], [x0, bottom(x0), z0]];
      m.facets("sillDark", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, -1, 0]);
    }
  });
  m.scope("beams", () => { for (const e of [-1, 1]) block(m, "sill", ...(e > 0 ? [TIP - 0.2, f + 0.004] as const : [-f - 0.004, -TIP + 0.2] as const), 0.82, SILL + 0.01, -BEAM.w + 0.01, BEAM.w - 0.01); });
}

/** The arms' outline, `g` inside the frame's edge, centred on u = 0: ears at the top corners, the point at the foot. */
const SHIELD: Pt[] = [[0, 2.963], [-0.12, 2.955], [-0.222, 2.925], [-0.212, 2.72], [-0.17, 2.575], [-0.09, 2.49], [0, 2.445], [0.09, 2.49], [0.17, 2.575], [0.212, 2.72], [0.222, 2.925], [0.12, 2.955]];
const shield = (g: number): Ring => SHIELD.map(([u, y]): [number, number] => [u * (1 - g / 0.222), 2.704 + (y - 2.704) * (1 - g / 0.259)]);
/** A point of the arms' photograph (px from the shield's middle and its top) on the side. */
const px = (x: number, y: number): [number, number] => [(x - 255) * 0.00206, 2.963 - (y - 109) * 0.00222];
/** Bussigny's cock, in convex pieces: neck, body, thigh and feet, tail; then the comb, beak and wattle. */
const COCK: Ring[] = ([
  [[213, 192], [230, 138], [252, 126], [263, 140], [250, 205]], [[186, 196], [213, 190], [250, 205], [275, 240], [268, 282], [243, 290], [205, 255]],
  [[262, 215], [258, 178], [268, 156], [292, 150], [304, 190], [283, 238]], [[292, 150], [318, 158], [332, 188], [325, 246], [304, 250], [297, 190]],
  [[243, 286], [262, 280], [262, 312], [252, 312]], [[232, 312], [274, 308], [276, 320], [240, 328]], [[210, 262], [246, 278], [240, 290], [206, 276]], [[190, 262], [208, 262], [214, 294], [204, 296]],
] as Array<Array<[number, number]>>).map((q) => q.map(([x, y]) => px(x, y)));
const COMB: Ring[] = ([[[237, 118], [262, 116], [277, 136], [272, 154], [258, 140]], [[222, 128], [234, 128], [230, 158], [213, 160]]] as Array<Array<[number, number]>>).map((q) => q.map(([x, y]) => px(x, y)));

/** The town's arms between the inner windows, its name in an arc over them, the number and the class plate below. */
function arms(m: MeshBuilder, s: number, l: Livery): void {
  const at = onWall(s), n: Vec3 = [0, 0, s];
  m.scope("frame", () => surfacePanel(m, "trim", at, n, shield(0), -0.004, 0.02));
  m.scope("field", () => {
    const q = shield(0.014), cut = 2.735, edge = 0.198;
    surfaceDecal(m, "armsTop", at, n, [[...q.filter(([, y]) => y > cut), [edge, cut], [-edge, cut]].sort((a, b) => Math.atan2(a[1] - 2.8, a[0]) - Math.atan2(b[1] - 2.8, b[0])) as Ring], 0.024);
    surfaceDecal(m, "armsFoot", at, n, [[...q.filter(([, y]) => y < cut), [edge, cut], [-edge, cut]].sort((a, b) => Math.atan2(a[1] - 2.65, a[0]) - Math.atan2(b[1] - 2.65, b[0])) as Ring], 0.024);
  });
  m.scope("charge", () => {
    if (l.arms === "bussigny") {
      surfaceDecal(m, "charge", at, n, COCK, 0.028);
      surfaceDecal(m, "armsFoot", at, n, COMB, 0.031);
    } else {
      const ink = { width: 0.72, weight: 0.17, gap: 0 }, h = 0.27, w = wordWidth("R", h, ink);
      surfaceDecal(m, "charge", at, n, chunk(letters("R", -w / 2, 2.59, h, false, ink)), 0.028);
    }
  });
  m.scope("name", () => {
    const h = 0.074, ink = { width: 0.5, weight: 0.16, gap: 0.1 }, R = 1.05, gap = 0.021;
    const w = [...l.town].map((ch) => (ch === " " ? 0.03 : wordWidth(ch, h, ink)));
    let u = -(w.reduce((a, b) => a + b, 0) + gap * (w.length - 1)) / 2;
    const polys: Ring[] = [];
    [...l.town].forEach((ch, i) => {
      const a = -(u + w[i]! / 2) / R, [co, si] = [Math.cos(a), Math.sin(a)];
      // about the arc's centre, R under the middle letter's middle
      const put = ([p, q]: readonly [number, number]): [number, number] => [p * co - (R + q) * si, 3.037 - R + p * si + (R + q) * co];
      if (ch !== " ") polys.push(...chunk(letters(ch, -w[i]! / 2, -h / 2, h, false, ink).map(put)));
      // the dots of Rueti's U
      if (l.arms === "rueti" && i === 1) for (const d of [-0.011, 0.011]) polys.push(([[d - 0.006, 0.047], [d + 0.006, 0.047], [d + 0.006, 0.06], [d - 0.006, 0.06]] as Ring).map(put));
      u += w[i]! + gap;
    });
    surfaceDecal(m, "trim", at, n, polys, 0.012);
  });
  m.scope("number", () => sbbSideNumber(m, s, l.number, 0, 1.912));
  m.scope("class plate", () => { surfacePanel(m, "sideRim", at, n, rect(-0.11, 1.62, 0.11, 1.72), -0.004, 0.008); surfaceDecal(m, "paint", at, n, [rect(-0.1, 1.63, 0.1, 1.71)], 0.012); });
}

/** The cooling unit's hinged cover behind the cab window: a plain plate with a dark joint, bolts along one edge and a yellow label. */
function coolingCover(m: MeshBuilder, s: number): void {
  const at = onWall(s), n: Vec3 = [0, 0, s], [a, b] = [-7.035, -6.24];
  m.scope("joint", () => surfaceDecal(m, "paintDark", at, n, outline(a, b, 1.95, 3.2, 0.07, 0.016), 0.004));
  m.scope("bolts", () => surfaceDecal(m, "trim", at, n, [2.09, 2.4, 2.72, 3.05].map((y) => rect(b - 0.045, y, b - 0.02, y + 0.03) as Ring), 0.006));
  m.scope("label", () => surfaceDecal(m, "label", at, n, [rect(a + 0.05, 2.0, a + 0.15, 2.08)], 0.006));
}

function bodySide(m: MeshBuilder, s: number, l: Livery): void {
  const at = onWall(s), n: Vec3 = [0, 0, s];
  m.scope("machine room", () => WINDOWS.x.forEach((x, i) => m.scope(`window ${i + 1}`, () => sbbWindow(m, s, x, WINDOWS.y, "sideRim"))));
  m.scope("cab door", () => { sbbCabDoor(m, s, TIP); m.scope("belt joint", () => surfaceDecal(m, "paintDark", at, n, [rect(7.12, 2.3, 7.67, 2.32)], 0.004)); });
  m.scope("cab", () => sbbCabWindow(m, s, TIP, false));
  m.scope("cooling cover", () => coolingCover(m, s));
  m.scope("arms", () => arms(m, s, l));
  m.scope("lettering", () => {
    for (const [word, u0] of [["SBB", -4.975], ["CFF", 2.975]] as const)
      m.scope(word, () => [...word].forEach((ch, i) => m.scope(`letter ${i + 1}`, () => sbbLetters(m, s, ch, u0 + i * 0.795, 1.81))));
  });
  m.scope("roof edge", () => GRILLES.forEach(([a, b], i) => m.scope(`grille ${i + 1}`, () => sbbRoofGrille(m, s, a, b, 1, undefined, 0.18))));
  // by each cab: the folded mirror at the corner pane's rear edge and two rungs up to the roof
  m.scope("mirrors", () => {
    for (const e of [-1, 1]) {
      const u = e * (TIP - 0.89);
      block(m, "paint", u - 0.03, u + 0.03, 3.13, 3.5, ...side(s, 1.49, 1.545));
      m.rod("paint", at(u, 2.46, 0.04), at(u, 3.14, 0.04), 0.014, 4, false);
      for (const y of [2.5, 3.44]) m.rod("paint", at(u, y, -0.01), at(u, y, 0.04), 0.014, 4, false);
      for (const y of [2.634, 3.08]) m.rod("paint", at(u - e * 0.05, y, 0.03), at(u - e * 0.26, y, 0.03), 0.013, 3);
    }
  });
  m.scope("sill fittings", () => {
    m.scope("makers' plates", () => { surfacePanel(m, "clamp", at, n, rect(-0.36, 1.13, 0.33, 1.27), -0.005, 0.006); surfaceDecal(m, "sillDark", at, n, [rect(-0.345, 1.145, -0.02, 1.255), rect(-0.01, 1.145, 0.315, 1.255)], 0.01); });
    // the round covers of the jacking points, across the white line
    m.scope("jacking points", () => {
      for (const u of [-7.92, -1.985, 1.985, 7.92]) {
        const q = ngon(8, 0.145, Math.PI / 8, u, 1.49), i = ngon(8, 0.125, Math.PI / 8, u, 1.49);
        surfaceDecal(m, "paintDark", at, n, q.map((p, k): Ring => { const j = (k + 1) % 8; return [p, q[j]!, i[j]!, i[k]!]; }), 0.004);
        surfacePanel(m, "sill", at, n, rect(u - 0.075, 1.28, u + 0.075, 1.36), -0.005, 0.02);
      }
    });
    // the bogies' lifting links hanging from the line, one between each two bogies
    m.scope("lifting links", () => {
      for (const u of [-3.41, 3.41]) {
        surfacePanel(m, "sill", at, n, [[u - 0.02, 1.44], [u - 0.055, 0.93], [u + 0.055, 0.93], [u + 0.02, 1.44]], -0.005, 0.03);
        surfaceDecal(m, "sillDark", at, n, [[[u - 0.006, 1.38], [u - 0.012, 1.02], [u + 0.012, 1.02], [u + 0.006, 1.38]]], 0.034);
      }
    });
  });
}

function underframe(m: MeshBuilder): void {
  m.scope("core", () => { for (const e of [-1, 1]) block(m, "sillDark", e * 2.85 - 0.72, e * 2.85 + 0.72, 0.55, SILL_MID + 0.01, -0.68, 0.68); });
  // an air tank between each two bogies on either side, on two straps
  m.scope("tanks", () => {
    for (const s of [-1, 1])
      for (const e of [-1, 1]) {
        const at = (r: number): Ring => ngon(12, r, 0, s * 1.13, 0.74), x = e * 2.86;
        m.sweep("bogieLight", "x", at(0.235), x - 0.54, at(0.235), x + 0.54);
        block(m, "bogie", x - 0.4, x + 0.4, 0.93, SILL_MID + 0.01, ...side(s, 0.95, 1.2));
      }
  });
  // over each bogie's middle coil the bracket the body rests by, a damper at the reader's left of it
  m.scope("bogie brackets", () => {
    for (const s of [-1, 1])
      for (const k of [-1, 0, 1]) {
        const x = s * k * PIVOT, w = k === 0 ? 0.21 : 0.16;
        m.scope(k === 0 ? "middle" : k * s > 0 ? "front" : "rear", () => {
          block(m, "sill", x - w, x + w, 0.74, SILL_MID + 0.01, ...side(s, 1.06, 1.465));
          m.rod("bogieLight", [x - s * 0.47, 0.46, s * 1.44], [x - s * 0.47, 0.8, s * 1.44], 0.06, 6);
          m.rod("bogie", [x - s * 0.47, 0.79, s * 1.44], [x - s * 0.47, SILL_MID + 0.01, s * 1.44], 0.03, 4, false);
        });
      }
  });
}

/**
 * One of the three two-axle bogies: the Re 4/4 II's (`sbbBogie`) on a longer wheelbase, its coils and
 * wheels coarser, with the trough of the body's middle coil hung in an open frame.
 */
function bogie(m: MeshBuilder, xc: number): void {
  const N = 18, ay = WHEEL_R * Math.cos(Math.PI / N);
  m.bogie(() => {
    for (const dx of [-HALF_BASE, HALF_BASE])
      m.scope("wheelset", () => {
        const x = xc + dx, axle = ngon(5, 0.09, 0, x, ay);
        m.sweep("steel", "z", axle, -0.7, axle, 0.7, false);
        for (const s of [-1, 1]) {
          sweepZ(m, "tyre", ngon(N, WHEEL_R, 0, x, ay), side(s, 0.665, 0.8));
          const at: Place = (u, v, d) => [x + u, ay + v, s * (0.8 + d)];
          m.scope("web", () => surfaceDecal(m, "gap", at, [0, 0, s], [ngon(14, 0.53, 0, 0, 0)], 0.004));
          m.scope("spokes", () => surfaceDecal(m, "spoke", at, [0, 0, s], Array.from({ length: 9 }, (_, i): Ring => {
            const a = (2 * Math.PI * i) / 9, [p, q] = [Math.cos(a), Math.sin(a)];
            return [[0.15 * p + 0.045 * q, 0.15 * q - 0.045 * p], [0.52 * p + 0.035 * q, 0.52 * q - 0.035 * p], [0.52 * p - 0.035 * q, 0.52 * q + 0.035 * p], [0.15 * p - 0.045 * q, 0.15 * q + 0.045 * p]];
          }), 0.012));
          m.scope("axle box", () => {
            for (const [mat, k, r, z0, z1] of [["bogie", 8, 0.21, 0.85, 1.17], ["bogieLight", 6, 0.13, 1.165, 1.25]] as const) {
              const q = ngon(k, r, Math.PI / k, x, ay);
              m.sweep(mat, "z", q, s * z0, q, s * z1, false);
              surfaceDecal(m, mat, (u, y) => [u, y, s * z1], [0, 0, s], [q], 0);
            }
            sweepZ(m, "bogie", [[x - 0.48, ay - 0.17], [x + 0.48, ay - 0.17], [x + 0.44, ay - 0.09], [x - 0.44, ay - 0.09]], side(s, 0.9, 1.14));
          });
          m.scope("primary suspension", () => { for (const d of [-0.34, 0.34]) coil(m, "spring", x + d, s * 1.03, ay - 0.1, 0.83, 0.115, 1, 5); });
        }
        const motor = ngon(6, 0.34, 0, x - Math.sign(dx) * 0.55, ay + 0.02);
        m.sweep("sillDark", "z", motor, -0.6, motor, 0.6);
      });
    m.scope("frame", () => {
      const L = HALF_BASE + 0.62;
      for (const s of [-1, 1]) block(m, "bogie", xc - L, xc + L, 0.8, 1.06, ...side(s, 0.88, 1.18));
      for (const e of [-1, 1]) block(m, "bogie", ...(e > 0 ? [xc + L - 0.14, xc + L] as const : [xc - L, xc - L + 0.14] as const), 0.72, 1.05, -0.9, 0.9);
      block(m, "bogie", xc - 0.35, xc + 0.35, 0.55, 1.05, -0.89, 0.89);
    });
    m.scope("secondary suspension", () => {
      for (const s of [-1, 1]) {
        block(m, "bogieLight", xc - 0.4, xc + 0.4, 0.29, 0.44, ...side(s, 1.1, 1.42));
        coil(m, "spring", xc, s * 1.26, 0.43, 0.75, 0.19, 1, 6);
        for (const k of [-1, 1]) block(m, "bogie", xc + k * 0.34 - 0.04, xc + k * 0.34 + 0.04, 0.42, 0.92, ...side(s, 1.16, 1.34));
      }
    });
    m.scope("brake gear", () => { for (const e of [-1, 1]) for (const s of [-1, 1]) m.rod("bogie", [xc + e * (HALF_BASE + 0.68), 0.3, s * 0.74], [xc + e * (HALF_BASE + 0.62), 0.8, s * 0.74], 0.045, 4); });
  });
}

/** A ribbed post insulator of `n` bells on a stem. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number, n: number, r = 0.08): void {
  const ring = (k: number): Ring => ngon(5, k, 0, x, z), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { m.loft("insulator", ring(r), y0 + i * h, ring(r * 0.55), y0 + (i + 1) * h, i === n - 1); if (i) m.cap("insulator", ring(r), y0 + i * h, false); }
}

/** The hoods along the roof's middle, [base x0, x1, top x0, x1, top y], as seen from the right side. */
export const HOODS = [[-5.24, -4.3, -5.1, -4.48, 4.24], [-4.15, -1.52, -4.03, -1.72, 4.25], [-1.22, 1.15, -1.06, 0.94, 4.28], [1.55, 3.0, 1.7, 2.88, 4.23], [4.12, 5.2, 4.46, 5.0, 4.24]] as const;
/** The dark panels on the hoods' flanks, by hood. */
const PANELS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [[[-5.0, -4.58]], [[-2.72, -1.86]], [[-0.86, -0.1], [0.04, 0.86]], [[1.88, 2.8]], [[4.55, 4.96]]];
const HOOD = { z0: 0.68, z1: 0.55 } as const;

function roof(m: MeshBuilder): void {
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        singleArm(m, { xc: e * 6.2, roofY: CROWN, baseY: 4.08, h: -e, raised: e < 0, lower: 1.68, upper: 1.88 });
        m.scope("drive", () => { const q = ngon(8, 0.075, 0, 0.2, 4.19), a = e * 5.85; m.sweep("pantograph", "x", q, Math.min(a, a + e * 0.75), q, Math.max(a, a + e * 0.75)); });
      });
  });
  m.scope("hoods", () => {
    HOODS.forEach(([a, b, c0, d, top], i) => m.scope(`hood ${i + 1}`, () => {
      const y0 = CROWN - 0.01;
      m.loft("roofBox", [[b, HOOD.z0], [b, -HOOD.z0], [a, -HOOD.z0], [a, HOOD.z0]], y0, [[d, HOOD.z1], [d, -HOOD.z1], [c0, -HOOD.z1], [c0, HOOD.z1]], top);
      const k = (HOOD.z0 - HOOD.z1) / (top - y0), l = Math.hypot(1, k);
      for (const s of [-1, 1]) {
        const flank: Place = (u, y, o) => [u, y + (o * k) / l, s * (HOOD.z0 - (y - y0) * k + o / l)];
        surfaceDecal(m, "hoodPanel", flank, [0, k, s], PANELS[i]!.map(([u, v]) => rect(u, 4.0, v, 4.17) as Ring), 0.006);
        // the round-ended louvre and the bushing the roof line starts from
        if (i === 1) {
          surfaceDecal(m, "hoodPanel", flank, [0, k, s], [roundRect(-3.8, -3.3, 3.99, 4.17, 0.08, 2)], 0.006);
          surfaceDecal(m, "clamp", flank, [0, k, s], [0, 1, 2, 3, 4].map((j) => rect(-3.745 + j * 0.09, 4.01, -3.71 + j * 0.09, 4.15) as Ring), 0.01);
          for (const [r, z0, z1] of [[0.13, 0.62, 0.7], [0.1, 0.695, 0.8]] as const) sweepZ(m, "insulator", ngon(7, r, 0, -2.96, 4.08), side(s, z0, z1));
        }
      }
      // the fans' dark covers on the two long hoods
      if (i === 1 || i === 2) for (const [u, v] of i === 1 ? [[-3.0, -1.85]] : [[-0.95, -0.12], [0.0, 0.83]]) m.cap("hoodPanel", [[v!, 0.44], [v!, -0.44], [u!, -0.44], [u!, 0.44]], top + 0.006);
    }));
  });
  // a bar along each side of the hoods on ribbed posts, down to both pantographs
  m.scope("high voltage line", () => {
    for (const s of [-1, 1]) {
      for (const u of [-1.77, -0.94, 0.94, 1.77, 3.05]) post(m, u, s * 0.8, 3.83, 4.19, 2);
      m.rod("pantograph", [-2.96, 4.2, s * 0.8], [3.05, 4.2, s * 0.8], 0.016, 4, false);
      m.rod("pantograph", [-2.96, 4.09, s * 0.8], [-2.96, 4.21, s * 0.8], 0.016, 4, false);
      m.rod("pantograph", [3.05, 4.2, s * 0.8], [3.17, 4.44, s * 0.4], 0.016, 4, false);
    }
    m.rod("pantograph", [3.58, 4.4, 0.4], [5.65, 4.15, 0.42], 0.016, 4, false);
    m.rod("pantograph", [-2.96, 4.2, 0.8], [-5.65, 4.15, 0.42], 0.016, 4, false);
  });
  // the main switch in the gap before the front hood: two tall ribbed insulators a side, their heads joined
  m.scope("main switch", () => {
    block(m, "bogieLight", 3.02, 3.74, CROWN - 0.01, 3.98, -0.52, 0.52);
    for (const s of [-1, 1]) {
      post(m, 3.17, s * 0.4, 3.97, 4.42, 4, 0.1);
      post(m, 3.58, s * 0.4, 3.97, 4.36, 3, 0.085);
      m.rod("pantograph", [3.17, 4.43, s * 0.4], [3.58, 4.38, s * 0.4], 0.025, 5);
    }
    m.rod("pantograph", [3.58, 4.38, -0.4], [3.58, 4.38, 0.4], 0.02, 5);
  });
  // over each cab a wide ventilator pot at one side and a thin pipe at the other
  m.scope("ventilators", () => {
    for (const e of [-1, 1]) {
      const pot = ngon(10, 0.1, 0, e * 7.86, e * 0.75), pipe = ngon(6, 0.045, 0, e * 7.7, -e * 0.68);
      m.prism("clamp", pot, 3.74, 4.1);
      m.prism("clamp", pipe, 3.8, 4.02);
    }
  });
}

export function sbbRe620(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), m = new MeshBuilder({ ...SBB_PALETTE, label: c("#e0b02c", 0.6), ...l.palette });
  m.scope("body", () => {
    m.scope("shell", () => { drawSbbWalls(m, TIP); sill(m); });
    for (const e of [1, -1])
      m.scope(e > 0 ? "front end" : "rear end", () => {
        drawSbbFace(m, { tip: TIP, number: { text: l.number, y: 1.56, h: 0.105, width: 0.46 }, lamps: l.lamps, handrail: true, lean: true }, e);
        drawSbbBeam(m, e, TIP, BUFFERS, true, true);
      });
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => bodySide(m, s, l));
    m.scope("underframe", () => underframe(m));
  });
  m.scope("bogies", () => { for (const [k, name] of [[1, "front"], [0, "middle"], [-1, "rear"]] as const) m.scope(`${name} bogie`, () => bogie(m, k * PIVOT)); });
  m.scope("roof equipment", () => roof(m));
  return m;
}

/** For distant views (docs/models/lod.md): the leaning vee of a face, the line over the sill, the dark roof, the panes, three bogies. */
export function sbbRe620Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  return locoLod({
    palette: { ...SBB_PALETTE, ...l.palette },
    shells: [{
      y0: SILL, hw: [[SILL, HALF], [EAVE, HALF], [CROWN, 1.0]],
      tip: [[SILL, TIP], [FOOT, TIP], [EAVE, TIP - 0.23], [CROWN, TIP - 1.1]],
      setback: [[SILL, 0.6], [FOOT, 0.6], [EAVE, 0.6], [CROWN, 0.3]],
      side: [[SILL, FOOT, "sill"], [FOOT, LINE, "line"], [LINE, EAVE, "paint"], [EAVE, CROWN, "roof"]],
      roof: "roof",
      endWindows: [{ u: [-SCREEN.lat[1], SCREEN.lat[1]], y: SCREEN.y, mat: "lodGlass" }],
      sideWindows: [
        { u: [-(TIP - CORNER_PANE.d), -(TIP - 1.77)], y: CORNER_PANE.y, mat: "lodGlass", mirror: true },
        ...WINDOWS.x.map((u) => ({ u, y: WINDOWS.y, mat: "lodGlass", optional: 1 })),
      ],
    }],
    boxes: [{ name: "beams", mat: "bogie", x: [-9.55, 9.55], y: [0.85, 1.2], w: 1.05, optional: 20 }, { name: "hoods", mat: "roofBox", x: [-5.2, 5.2], y: [CROWN, 4.24], w: 0.6, optional: 5 }],
    gear: [-1, 0, 1].map((k) => ({ xc: k * PIVOT, half: 2.05, top: SILL })),
  });
}
