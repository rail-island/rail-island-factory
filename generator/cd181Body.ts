// The body of the CD 180 / 181 / 182 (cd181.ts), measured through the cameras of five
// photographs solved together (assets/cd-181/SOURCES.md, "Measurements"): a smooth box
// with a deep dark roof rolling down all round, two cab ends bowed in plan, a ledge over
// the buffer beam's casing, cab doors between long white handrails. Two faces:
//  - the 180, the 1958 prototypes: a silver frame right round the end with two broad
//    panes at a centre post and a corner pane beside each, two scoops and a drum lamp on
//    the brow, round lamps on pods, three silver bars narrowing downward;
//  - the 181 and 182: two panes in broad pale frames with a vent strip beside each, a
//    large lamp in a fairing between two small vents, and a rounded bar across the nose
//    that carries the lamps and the number.
// Metres, +X forward, +Y up, +Z right.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { emblem, type Band } from "./cd163.ts";
import { rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { drawCabFace, type SeriesCabFace } from "./seriesCab.ts";
import type { CabNose, NoseLayer, Pt } from "./cabNose.ts";
import { letters, wordWidth } from "./letters.ts";

/** Half the body's width, its foot, the gutter under the roof, the crown; the cab ends join the box at JOIN. */
export const HALF = 1.465, FOOT = 0.95, EAVES = 3.5, CROWN = 4.08, JOIN = 7.8;
/** The ledge over the buffer beam's casing. */
export const LEDGE = 1.32;
const SECTION: Pt[] = [[FOOT, HALF], [EAVES, HALF], [3.64, 1.41], [3.78, 1.29], [3.91, 1.09], [4.02, 0.78], [CROWN, 0.4]];

/** The ends' tip planes and their centre lines, d behind the tip. */
export const TIP = { early: 8.84, late: 8.86 } as const;
export const PROFILE_EARLY: Pt[] = [[FOOT, 0], [1.6, 0.02], [2.2, 0.07], [2.5, 0.12], [3.46, 0.17], [EAVES, 0.16], [3.64, 0.2], [3.78, 0.32], [3.91, 0.52], [4.02, 0.78], [CROWN, 1.0]];
export const PROFILE_LATE: Pt[] = [[FOOT, 0], [2.1, 0], [2.6, 0.05], [3.4, 0.15], [EAVES, 0.17], [3.64, 0.2], [3.78, 0.3], [3.91, 0.5], [4.02, 0.78], [CROWN, 1.02]];

/** The 181's windscreens, by the viewer's right: the pale frame's outline; the pane stands 0.085 inside it. */
export const SCREEN = { lat: [0.06, 1.33], y: [2.58, 3.4], r: 0.13, rim: 0.085 } as const;
/** The 180's silver frame: heights, how far back along the side it runs; its panes. */
export const PANORAMA = { y: [2.5, 3.44], back: 7.87, front: [0.05, 1.17], corner: [1.255, 7.97], pane: [2.61, 3.34] } as const;
/** The lamp bar of the 181 and 182: half its length and height, its height over the rail, its front plane; the lamps' |z| and radius. */
export const BAR = { half: 1.2, y: 1.92, h: 0.18, x: 8.94, lamp: 0.87, r: 0.13 } as const;
/** The 180's lamps on their pods. */
export const POD = { z: 0.87, y: 1.82, x: 8.77, r: 0.125 } as const;
/** The lamp on the roof: front plane, height, radius over its rim. */
export const ROOF_LAMP = { early: { x: 8.65, y: 3.725, r: 0.165 }, late: { x: 8.72, y: 3.845, r: 0.25 } } as const;
/** The silver bars under the 180's waist line: half widths at their top and foot, heights. */
export const BARS: ReadonlyArray<readonly [number, number, number, number]> = [[1.03, 0.9, 2.205, 2.105], [0.86, 0.735, 2.075, 1.98], [0.69, 0.545, 1.95, 1.84]];

/** The two thin lines along the 180's waist stripe. */
export const LINING = [[2.225, 2.25], [2.375, 2.4]] as const;

/** What one livery looks like on this body. */
export interface CabLook {
  /** The 1958 prototypes' face, sides and running gear. */
  early: boolean;
  /** The paint's bands from the foot to the gutter: the box between the cab ends, and the ends. */
  side: readonly Band[];
  end: readonly Band[];
  number: string;
  /** Machine-room windows, [centre x, divided], for the side seen with +x at its left (-z); the +z side has them turned half round. */
  windows: ReadonlyArray<readonly [number, boolean]>;
  /** The gutter's paint, the casing's and the handrails'. */
  gutter: string;
  /** The paint of the waist stripe's edges on the cab ends, or none. */
  lining: string;
  /** The heights of those edges, when they are not the 180's. */
  lines?: ReadonlyArray<readonly [number, number]>;
  foot: string;
  /** The plough and the line along its foot. */
  plough: string;
  edge: string;
  /** The bar's and the lamps' housings on the nose. */
  waist: string;
  frame: string;
  emblem: boolean;
  /** Paint over the machine room only: outline and colour. */
  fields?: ReadonlyArray<{ mat: string; ring: Ring }>;
}

const inside = (x: number, y: number, x0: number, x1: number, y0: number, y1: number, r: number): boolean => {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const dx = Math.max(x0 + r - x, x - x1 + r), dy = Math.max(y0 + r - y, y - y1 + r);
  return dx <= 0 || dy <= 0 || dx * dx + dy * dy <= r * r;
};

function lateLayers(frame: string): NoseLayer[] {
  const out: NoseLayer[] = [];
  const [a, b] = SCREEN.lat, [y0, y1] = SCREEN.y, t = SCREEN.rim;
  for (const s of [-1, 1]) {
    const name = s < 0 ? "left" : "right";
    out.push({ mat: frame, name: `windscreen ${name} frame`, where: { face: true, y: [y0, y1] }, inside: (q) => inside(s * q.lat, q.y, a, b, y0, y1, SCREEN.r) });
    out.push({ mat: "glass", name: `windscreen ${name} pane`, where: { face: true, y: [y0, y1] }, inside: (q) => inside(s * q.lat, q.y, a + t, b - t, y0 + t, y1 - t, 0.05) });
  }
  return out;
}

function earlyLayers(frame: string): NoseLayer[] {
  const { y, back, front, corner, pane } = PANORAMA, tip = TIP.early;
  const out: NoseLayer[] = [{ mat: frame, name: "windscreen frame", where: { y: [y[0], y[1]] }, inside: (q) => q.y >= y[0] && q.y <= y[1] && q.d <= tip - back - 0.06 * (y[1] - q.y) + 0.03 }];
  for (const s of [-1, 1]) {
    const name = s < 0 ? "left" : "right";
    out.push({ mat: "glass", name: `windscreen ${name} pane`, where: { face: true, y: [pane[0], pane[1]] }, inside: (q) => inside(s * q.lat, q.y, front[0], front[1], pane[0], pane[1], 0.04) });
    out.push({ mat: "glass", name: `corner ${name} pane`, where: { face: true, y: [pane[0], pane[1]] }, inside: (q) => s * q.lat >= corner[0] && q.d <= tip - corner[1] && q.y >= pane[0] && q.y <= pane[1] });
  }
  return out;
}

const INK = { width: 0.78, weight: 0.17, gap: 0.2 };

/** A plate's rim, field and number on a plane; u to the reader's right. */
function plate(m: MeshBuilder, at: Place, n: Vec3, cu: number, cv: number, w: number, h: number, text: string): void {
  m.scope("frame", () => surfacePanel(m, "white", at, n, rect(cu - w / 2, cv - h / 2, cu + w / 2, cv + h / 2), -0.01, 0.014));
  m.scope("field", () => surfaceDecal(m, "plate", at, n, [rect(cu - w / 2 + 0.015, cv - h / 2 + 0.015, cu + w / 2 - 0.015, cv + h / 2 - 0.015)], 0.018));
  const k = h * 0.6, tw = wordWidth(text, k, INK);
  m.scope("digits", () => m.facets("white", letters(text, cu - tw / 2, cv - k / 2, k, false, INK).map(([u, v]) => at(u, v, 0.022)), n));
}

function fittings(m: MeshBuilder, n: CabNose, e: number, look: CabLook): void {
  const early = look.early;
  const at = (lat: number, y: number, off: number): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * off, f.p[1] + f.n[1] * off, f.p[2] + f.n[2] * off]; };
  /** An open drum or cone about a level axis along the car, and the disc that closes one. */
  const drum = (mat: string, lat: number, y: number, r0: number, x0: number, r1: number, x1: number, k: number): void => {
    const z = -e * lat;
    m.sweep(mat, "x", ngon(k, e > 0 ? r0 : r1, 0, z, y), e > 0 ? x0 : -x1, ngon(k, e > 0 ? r1 : r0, 0, z, y), e > 0 ? x1 : -x0, false);
  };
  const fan = (q: Ring): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < q.length; i++) out.push(q[0]!, q[i]!, q[i + 1]!); return out; };
  const disc = (mat: string, lat: number, y: number, r: number, x: number, k: number): void => m.facets(mat, fan(ngon(k, r, 0, -e * lat, y)).map(([z, v]): Vec3 => [e * x, v, z]), [e, 0, 0]);
  /** The plane x = X across the nose, u to the viewer's right. */
  const plane = (x: number): Place => (u, v, d) => [e * (x + d), v, -e * u];
  const ahead: Vec3 = [e, 0, 0];
  /** Bars and strips that follow the bow, cut into columns. */
  const strip = (mat: string, w0: number, w1: number, y0: number, y1: number, k: number, off: number): void => {
    const q: Pt[] = [];
    for (let i = 0; i < k; i++) {
      const [a, b] = [(2 * i) / k - 1, (2 * i + 2) / k - 1];
      q.push([a * w0, y0], [b * w0, y0], [b * w1, y1], [a * w0, y0], [b * w1, y1], [a * w1, y1]);
    }
    n.decal(mat, q, off);
  };
  const lens = (lat: number, y: number, r: number, x: number, k: number): void => {
    m.scope("rim", () => { drum("lampRim", lat, y, r, x - 0.03, r - 0.004, x, k); drum("lampRim", lat, y, r - 0.004, x, r - 0.028, x + 0.004, k); });
    m.scope("lens", () => { drum("lampHead", lat, y, r - 0.028, x + 0.004, r * 0.45, x + 0.018, k); disc("lampHead", lat, y, r * 0.45, x + 0.018, k); });
  };
  /** A tube following the bow, `ends` more points at both of its ends. */
  const run = (mat: string, lats: readonly number[], y: number, r: number, off: number, k: number, onToSides = false): void => {
    const pts = lats.map((l) => at(l, y, off));
    if (onToSides) { pts.unshift([e * JOIN, y, e * (HALF + off)]); pts.push([e * JOIN, y, -e * (HALF + off)]); }
    for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, k, i === 1 || i === pts.length - 1);
  };

  m.scope("number plate", () => {
    if (early) plate(m, plane(8.835), ahead, 0, 1.53, 0.88, 0.2, look.number);
    else plate(m, plane(BAR.x), ahead, 0, BAR.y, 0.96, 0.2, look.number);
  });
  if (early) {
    m.scope("silver bars", () => { for (const [w1, w0, y1, y0] of BARS) strip("silver", w0, w1, y0, y1, 8, 0.008); });
    m.scope("lamps", () => {
      for (const s of [-1, 1]) m.scope(s < 0 ? "left" : "right", () => {
        m.scope("pod", () => drum(look.waist, s * POD.z, POD.y, POD.r + 0.03, 8.35, POD.r, POD.x - 0.03, 14));
        lens(s * POD.z, POD.y, POD.r, POD.x, 14);
        m.scope("tail lamp", () => disc("lampRed", s * POD.z, POD.y - 0.064, 0.026, POD.x + 0.02, 8));
      });
    });
    m.scope("scoops", () => {
      // hoods on the brow, open underneath, their backs sinking into the roof
      for (const s of [-1, 1]) {
        const zc = -e * s * 1.02;
        const hood = (w: number, y0: number, y1: number): Ring => [[zc - w, y0], [zc + w, y0], [zc + w, y0 + (y1 - y0) * 0.55], [zc + w * 0.7, y1 - 0.02], [zc, y1], [zc - w * 0.7, y1 - 0.02], [zc - w, y0 + (y1 - y0) * 0.55]];
        const [front, back] = [hood(0.2, 3.56, 3.83), hood(0.17, 3.66, 3.86)];
        if (e > 0) m.sweep("roof", "x", back, 7.9, front, 8.5); else m.sweep("roof", "x", front, -8.5, back, -7.9);
        const lip = hood(0.15, 3.58, 3.79);
        if (e > 0) m.sweep("roof", "x", front, 8.5, lip, 8.55); else m.sweep("roof", "x", lip, -8.55, front, -8.5);
        m.facets("louvre", ([[8.2, -1], [8.49, -1], [8.49, 1], [8.2, -1], [8.49, 1], [8.2, 1]] as Array<[number, number]>).map(([x, k]): Vec3 => [e * x, 3.555 + (8.5 - x) * 0.166, zc + k * 0.16]), [0, -1, 0]);
      }
    });
    m.scope("roof lamp", () => {
      const { x, y, r } = ROOF_LAMP.early;
      drum("roof", 0, y, r * 0.8, x - 0.6, r - 0.004, x - 0.03, 16);
      lens(0, y, r, x, 16);
    });
  } else {
    m.scope("lamp bar", () => {
      // a lying capsule standing off the bowed nose, its edge rounded
      const cap = (w: number, h: number): Ring => roundRect(-w, w, BAR.y - h, BAR.y + h, h, 5);
      const step = (a: Ring, x0: number, b: Ring, x1: number, caps: boolean): void => {
        if (e > 0) m.sweep(look.waist, "x", a, x0, b, x1, caps); else m.sweep(look.waist, "x", b, -x1, a, -x0, caps);
      };
      step(cap(BAR.half + 0.03, BAR.h + 0.03), 8.3, cap(BAR.half, BAR.h), BAR.x - 0.07, false);
      step(cap(BAR.half, BAR.h), BAR.x - 0.07, cap(BAR.half - 0.05, BAR.h - 0.035), BAR.x - 0.012, false);
      step(cap(BAR.half - 0.05, BAR.h - 0.035), BAR.x - 0.012, cap(BAR.half - 0.1, BAR.h - 0.055), BAR.x, false);
      surfaceDecal(m, look.waist, plane(BAR.x), ahead, [cap(BAR.half - 0.1, BAR.h - 0.055)], 0);
    });
    m.scope("lamps", () => {
      for (const s of [-1, 1]) m.scope(s < 0 ? "left" : "right", () => {
        lens(s * BAR.lamp, BAR.y, BAR.r, BAR.x + 0.03, 14);
        m.scope("tail lamp", () => { drum("rubber", s * 0.62, BAR.y, 0.062, BAR.x - 0.01, 0.055, BAR.x + 0.016, 10); disc("lampRed", s * 0.62, BAR.y, 0.055, BAR.x + 0.016, 10); });
      });
    });
    m.scope("roof lamp", () => {
      const { x, y, r } = ROOF_LAMP.late;
      // the fairing narrows back into the roof; two small vents stand beside its foot
      drum("roof", 0, y, r * 0.55, x - 0.95, r, x - 0.1, 18);
      drum("roof", 0, y, r, x - 0.1, r - 0.012, x - 0.02, 18);
      drum("lampRim", 0, y, r - 0.012, x - 0.02, r - 0.055, x - 0.01, 18);
      drum("lampHead", 0, y, r - 0.055, x - 0.01, 0.1, x + 0.006, 18);
      disc("lampHead", 0, y, 0.1, x + 0.006, 18);
      for (const s of [-1, 1]) m.scope("vent", () => {
        drum("roof", s * 0.325, 3.64, 0.13, 8.3, 0.1, 8.7, 10);
        drum("rim", s * 0.325, 3.64, 0.1, 8.7, 0.083, 8.704, 10);
        disc("louvre", s * 0.325, 3.64, 0.083, 8.704, 10);
        for (const d of [-0.04, 0, 0.04]) m.facets("slat", fan(rect(-e * (s * 0.325 + d) - 0.006, 3.575, -e * (s * 0.325 + d) + 0.006, 3.705)).map(([z, v]): Vec3 => [e * 8.708, v, z]), ahead);
      });
    });
    m.scope("vent strips", () => {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
        const y = 2.63 + i * 0.24, q: Pt[] = [[s * 1.385, y], [s * 1.435, y], [s * 1.435, y + 0.24], [s * 1.385, y], [s * 1.435, y + 0.24], [s * 1.385, y + 0.24]];
        n.decal(look.frame, q, 0.008);
        if (i !== 1) for (const d of [0.05, 0.09, 0.13, 0.17]) n.decal("slat", fan(rect(-0.016, y + d, 0.016, y + d + 0.018)).map(([u, v]): Pt => [s * 1.41 + u, v]), 0.012);
      }
    });
  }
  m.scope("gutter", () => {
    const l = early ? [0, 0.55, 1.0, 1.2, 1.33, 1.42, 1.46] : [0, 0.55, 0.98, 1.2, 1.33, 1.42, 1.46];
    const round = [...l.slice(1).map((v) => -v).reverse(), ...l];
    run(look.gutter, round, EAVES, 0.02, 0.006, 4, true);
  });
  if (look.lining !== "") m.scope("lining", () => {
    // thin lines along both edges of the waist stripe, round to the box
    const mat = look.lining, l = early ? [0, 0.3, 0.6, 0.85, 1.05, 1.17, 1.27, 1.35, 1.41, 1.45] : [0, 0.55, 0.98, 1.2, 1.33, 1.41, 1.45], round = [...l.slice(1).map((v) => -v).reverse(), ...l];
    for (const [y0, y1] of look.lines ?? LINING) {
      const ribbon = (y: number): Vec3[] => [[e * JOIN, y, e * (HALF + 0.003)], ...round.map((v) => at(v, y, 0.014)), [e * JOIN, y, -e * (HALF + 0.003)]];
      const [lo, hi] = [ribbon(y0), ribbon(y1)], half = (lo.length - 1) / 2;
      for (let i = 1; i < lo.length; i++) m.facets(mat, [lo[i - 1]!, lo[i]!, hi[i]!, lo[i - 1]!, hi[i]!, hi[i - 1]!], [e, 0, i <= half ? e : -e]);
    }
  });
  m.scope("wipers", () => {
    for (const lat of early ? [-0.56, 0.6] : [-0.68, 0.72]) {
      const [a, b] = [at(lat, 3.39, 0.05), at(lat + 0.17, 3.13, 0.045)];
      m.rod("rubber", at(lat, 3.39, -0.01), a, 0.022, 5);
      m.rod("rubber", a, b, 0.012, 4);
      m.rod("rubber", at(lat + 0.06, 3.24, 0.032), at(lat + 0.31, 2.93, 0.032), 0.01, 4);
    }
  });
  // the shunter's rail under the screens, the upright on the viewer's left by the ledge
  m.scope("handrail", () => {
    const mat = early ? look.waist : "rail", y = early ? 2.42 : 2.44, l = [0, 0.6, 1.08, 1.3];
    run(mat, [...l.slice(1).map((v) => -v).reverse(), ...l], y, 0.014, 0.055, 4);
    for (const lat of [-1.28, 0, 1.28]) m.rod(mat, at(lat, y, -0.01), at(lat, y, 0.055), 0.011, 4);
    const x = early ? 8.68 : 8.78, z = e * 1.13;
    m.rod("rail", [e * x, LEDGE - 0.01, z], [e * x, 2.06, z], 0.017, 6);
    m.rod("rail", [e * x, 2.04, z], [e * (x - 0.3), 2.04, z], 0.012, 4);
  });
}

const face = (e: number, look: CabLook): SeriesCabFace => {
  const early = look.early;
  return {
    dJoin: (early ? TIP.early : TIP.late) - JOIN,
    dSide: 0.98,
    profile: early ? PROFILE_EARLY : PROFILE_LATE,
    corner: early ? [[FOOT, 0.45], [CROWN, 0.35]] : [[FOOT, 0.5], [CROWN, 0.35]],
    cornerDepth: early ? [[FOOT, 0.6], [EAVES, 0.6], [CROWN, 0.35]] : [[FOOT, 0.66], [EAVES, 0.66], [CROWN, 0.35]],
    bulge: early ? 0.22 : 0.08,
    cols: [early ? 3 : 2, 4, 1, 1],
    tolerance: 0.035,
    rows: early ? [FOOT, 2.3, 3.46, EAVES, 3.64, 3.78, 3.91, 4.02, CROWN] : [FOOT, 2.1, 3.4, EAVES, 3.64, 3.78, 3.91, 4.02, CROWN],
    roofFrom: EAVES,
    wrap: true,
    layers: early ? earlyLayers(look.frame) : lateLayers(look.frame),
    panes: [],
    fittings: (m, n) => fittings(m, n, e, look),
  };
};

// --- the box between the cabs ---------------------------------------------------------

/** The machine room's windows: width, heights; a divided one's upper pane starts at `split` over a painted bar. */
export const ROOM_WINDOW = { w: 0.95, y: [2.6, 3.35], split: [3.065, 3.115] } as const;
/** The 181's and 182's six windows on the -z side, front first; the 180's five. */
export const WINDOWS_LATE: ReadonlyArray<readonly [number, boolean]> = [[5.8, false], [3.66, true], [1.23, true], [-1.23, false], [-3.66, false], [-5.88, false]];
export const WINDOWS_EARLY: ReadonlyArray<readonly [number, boolean]> = [[5.19, true], [2.55, true], [-0.07, true], [-2.68, true], [-5.28, true]];
/** The 180's other side: louvre columns between two windows, their x spans; the upper and lower bank. */
export const LOUVRES: ReadonlyArray<readonly [number, number]> = [[1.89, 2.43], [2.49, 3.03], [-0.4, 0.09], [0.18, 0.71], [0.81, 1.35], [-1.04, -0.5], [-2.14, -1.59], [-2.77, -2.24]];
export const LOUVRE_Y = [[2.46, 3.3], [1.86, 2.18]] as const;
/** The cab door: its leaf and window, |x| and heights, and the handrails either side. */
export const DOOR = { x: [7.0, 7.74], y: [1.62, 3.43], window: [7.07, 7.53], pane: [2.63, 3.37], rails: [6.94, 7.81], steps: [7.13, 7.55] } as const;

const wall = (s: number): Place => (x, y, d) => [x, y, s * (HALF + d)];

function box(m: MeshBuilder, bands: readonly Band[]): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
    for (const b of bands) m.scope(`band ${b[2]}`, () => m.facets(b[2], [[-JOIN, b[0], s * HALF], [JOIN, b[0], s * HALF], [JOIN, b[1], s * HALF], [-JOIN, b[0], s * HALF], [JOIN, b[1], s * HALF], [-JOIN, b[1], s * HALF]], [0, 0, s]));
    m.scope("roof", () => {
      for (let i = 2; i < SECTION.length; i++) {
        const [y0, w0] = SECTION[i - 1]!, [y1, w1] = SECTION[i]!;
        m.facets("roof", [[-JOIN, y0, s * w0], [JOIN, y0, s * w0], [JOIN, y1, s * w1], [-JOIN, y0, s * w0], [JOIN, y1, s * w1], [-JOIN, y1, s * w1]], [0, 1, s]);
      }
    });
  });
  m.scope("crown", () => m.cap("roof", [[-JOIN, -0.4], [-JOIN, 0.4], [JOIN, 0.4], [JOIN, -0.4]], CROWN));
  m.scope("floor", () => m.cap("underframe", [[-JOIN, -HALF], [-JOIN, HALF], [JOIN, HALF], [JOIN, -HALF]], FOOT, false));
}

function roomWindow(m: MeshBuilder, s: number, xc: number, divided: boolean, early: boolean): void {
  const at = wall(s), n: Vec3 = [0, 0, s], [y0, y1] = ROOM_WINDOW.y, w = early ? 0.52 : ROOM_WINDOW.w / 2, t = early ? 0.035 : 0.024;
  const rim = early ? "rim" : "rubber";
  const pane = (a: number, b: number, r: number): void => {
    m.scope("frame", () => surfacePanel(m, rim, at, n, roundRect(xc - w, xc + w, a, b, r, 2), -0.01, 0.012));
    m.scope("pane", () => surfaceDecal(m, "glass", at, n, [roundRect(xc - w + t, xc + w - t, a + t, b - t, r * 0.7, 2)], 0.016));
  };
  if (!divided) pane(y0, y1, 0.07);
  else if (early) {
    pane(y0, y1, 0.03);
    m.scope("bar", () => surfacePanel(m, rim, at, n, rect(xc - w + 0.02, 3.0, xc + w - 0.02, 3.045), 0, 0.022));
  } else { m.scope("lower", () => pane(y0, ROOM_WINDOW.split[0], 0.06)); m.scope("upper", () => pane(ROOM_WINDOW.split[1], y1, 0.06)); }
}

function louvreBank(m: MeshBuilder, s: number, a: number, b: number): void {
  const at = wall(s), n: Vec3 = [0, 0, s];
  LOUVRE_Y.forEach(([y0, y1], k) => m.scope(k === 0 ? "upper" : "lower", () => {
    surfaceDecal(m, "louvre", at, n, [rect(a, y0, b, y1)], 0.003);
    const rows = k === 0 ? 11 : 4, p = (y1 - y0) / rows, blades: Vec3[] = [];
    for (let i = 0; i < rows; i++) {
      const lo = y0 + i * p, hi = lo + p * 0.76;
      const [u, v, w, t] = [at(a + 0.02, lo, 0.022), at(b - 0.02, lo, 0.022), at(b - 0.02, hi, 0.006), at(a + 0.02, hi, 0.006)];
      blades.push(u, v, w, u, w, t);
    }
    m.facets(k === 0 ? "slatUpper" : "slatLower", blades, [0, 0.3, s]);
  }));
}

function cabDoor(m: MeshBuilder, s: number, e: number, look: CabLook): void {
  const at = wall(s), n: Vec3 = [0, 0, s];
  const r4 = (a: number, b: number, y0: number, y1: number): Ring => (e > 0 ? rect(a, y0, b, y1) : rect(-b, y0, -a, y1));
  const [a, b] = DOOR.x, [y0, y1] = DOOR.y, t = 0.014;
  m.scope("seams", () => surfaceDecal(m, "seam", at, n, [r4(a, a + t, y0, y1), r4(b - t, b, y0, y1), r4(a + t, b - t, y0, y0 + t), r4(a + t, b - t, y1 - t, y1)], 0.006));
  const w = r4(DOOR.window[0], DOOR.window[1], DOOR.pane[0], DOOR.pane[1]);
  const [w0, w1] = [w[0]![0], w[1]![0]];
  m.scope("window", () => {
    m.scope("frame", () => surfacePanel(m, look.early ? "rim" : "rubber", at, n, roundRect(w0, w1, DOOR.pane[0], DOOR.pane[1], 0.06, 2), -0.01, 0.012));
    m.scope("pane", () => surfaceDecal(m, "glass", at, n, [roundRect(w0 + 0.024, w1 - 0.024, DOOR.pane[0] + 0.024, DOOR.pane[1] - 0.024, 0.045, 2)], 0.016));
    if (!look.early) m.scope("bar", () => surfacePanel(m, "rim", at, n, rect(w0 + 0.02, 2.99, w1 - 0.02, 3.02), 0, 0.02));
  });
  m.scope("handle", () => surfacePanel(m, "rim", at, n, r4(a + 0.05, a + 0.08, 2.3, 2.5), 0, 0.03));
  m.scope("handrails", () => {
    const z = s * (HALF + 0.055);
    for (const x of DOOR.rails) {
      m.rod("rail", [e * x, 1.66, z], [e * x, 3.32, z], 0.017, 6);
      for (const y of [1.68, 3.3]) m.rod("rail", [e * x, y, s * (HALF - 0.01)], [e * x, y, z], 0.014, 4, false);
    }
  });
  // two toe holes in the side with a tread in each; the prototypes had them at one cab only
  if (!look.early || e === -s) m.scope("toe holes", () => {
    const [p, q] = DOOR.steps;
    for (const y of look.early ? [1.07, 1.34] : [1.0, 1.25]) {
      surfaceDecal(m, "louvre", at, n, [r4(p, q, y + 0.03, y + (look.early ? 0.21 : 0.17))], 0.004);
      surfacePanel(m, "tread", at, n, r4(p - 0.01, q + 0.01, y, y + 0.03), -0.005, 0.03);
    }
  });
}

function sideOf(m: MeshBuilder, s: number, look: CabLook): void {
  const at = wall(s), n: Vec3 = [0, 0, s];
  // the reader's right is +x on the right side, -x on the left
  const read: Place = (u, y, d) => at(s * u, y, d);
  for (const f of look.fields ?? []) surfaceDecal(m, f.mat, at, n, [f.ring, f.ring.map(([x, y]): [number, number] => [-x, y])], 0.003);
  const turned = s > 0 && !look.early ? -1 : 1;
  const louvred = look.early && s < 0;
  look.windows.forEach(([x, divided], i) => { if (!louvred || i === 0 || i === look.windows.length - 1) m.scope(`window ${i + 1}`, () => roomWindow(m, s, turned * x, divided, look.early)); });
  if (louvred) LOUVRES.forEach(([a, b], i) => m.scope(`louvre ${i + 1}`, () => louvreBank(m, s, a, b)));
  m.scope("number plate", () => plate(m, read, n, 0, look.early ? 1.52 : 1.83, 0.84, 0.21, look.number));
  if (look.emblem) m.scope("emblem", () => m.facets("white", emblem(-5.68, 1.62, 0.36, false).map(([u, y]) => read(u, y, 0.004)), n));
  // the lifting and brake tables: short rows of small lettering
  m.scope("tables", () => {
    const q: Ring[] = [];
    for (const [u, y, k] of [[5.45, 1.38, 4], [0.5, 1.26, 1], [-0.6, 1.14, 1], [1.0, 1.26, 1], [-4.6, 1.2, 2]] as const)
      for (let i = 0; i < k; i++) { q.push(rect(u, y - i * 0.05, u + 0.16, y + 0.022 - i * 0.05)); q.push(rect(u + 0.19, y - i * 0.05, u + (i === 0 ? 0.42 : 0.27), y + 0.022 - i * 0.05)); }
    surfaceDecal(m, "white", read, n, q, 0.004);
  });
  m.scope("gutter", () => m.rod(look.gutter, [-JOIN, EAVES, s * (HALF + 0.006)], [JOIN, EAVES, s * (HALF + 0.006)], 0.02, 4));
  // the sandbox's shelf over each bogie's middle and the rib beside it
  m.scope("sandbox shelves", () => {
    for (const e of [-1, 1]) {
      const x = look.early ? 3.5 : 4.33;
      const z = side(s, HALF - 0.02, HALF + 0.05);
      block(m, look.foot, e > 0 ? x - 0.025 : -x - 0.025, e > 0 ? x + 0.025 : -x + 0.025, 0.86, 1.27, z[0], z[1]);
      if (!look.early) block(m, look.foot, e > 0 ? x + 0.03 : -x - 0.75, e > 0 ? x + 0.75 : -x - 0.03, 0.9, 0.94, z[0], z[1]);
    }
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "door front" : "door rear", () => cabDoor(m, s, e, look));
}

/** The late roof's four ventilation housings: |x| span, the grille's foot and head (z, y), its bays. */
export const HATCH = { x: [3.1, 6.2], foot: [1.45, 3.575], head: [1.37, 3.85], bays: 10 } as const;

function hatches(m: MeshBuilder): void {
  const [x0, x1] = HATCH.x, [zf, yf] = HATCH.foot, [zh, yh] = HATCH.head;
  for (const s of [-1, 1]) for (const e of [-1, 1]) m.scope(`${s > 0 ? "right" : "left"} ${e > 0 ? "front" : "rear"}`, () => {
    const q = ([[1.3, yf - 0.03], [zf + 0.015, yf - 0.03], [zf, yf], [zh, yh], [zh + 0.035, yh + 0.015], [zh - 0.01, yh + 0.045], [0.86, 4.025], [0.7, 3.95]] as Array<[number, number]>).map(([z, y]): [number, number] => [s * z, y]);
    const [a, b] = e > 0 ? [x0, x1] : [-x1, -x0];
    m.scope("housing", () => m.sweep("roof", "x", q, a, q, b));
    const p = (x: number, t: number, d: number): Vec3 => [x, yf + (yh - yf) * t + d * 0.28, s * (zf + (zh - zf) * t + d)];
    const quad = (x: number, y: number, t0: number, t1: number, d: number): Vec3[] => [p(x, t0, d), p(y, t0, d), p(y, t1, d), p(x, t0, d), p(y, t1, d), p(x, t1, d)];
    m.scope("grille", () => {
      m.facets("louvre", quad(a + 0.06, b - 0.06, 0.08, 0.94, 0.004), [0, 0.28, s]);
      const bars: Vec3[] = [];
      for (let i = 1; i < HATCH.bays; i++) { const x = a + 0.06 + ((b - a - 0.12) * i) / HATCH.bays; bars.push(...quad(x - 0.02, x + 0.02, 0.08, 0.94, 0.009)); }
      m.facets("roof", bars, [0, 0.28, s]);
    });
  });
}

export function cd181Body(m: MeshBuilder, look: CabLook): void {
  m.scope("shell", () => box(m, look.side));
  for (const e of [1, -1]) m.scope(e > 0 ? "front cab" : "rear cab", () => drawCabFace(m, face(e, look), e, look.early ? TIP.early : TIP.late, SECTION, { sides: [], face: look.end.map((b): readonly [number, number, string] => [b[0], b[1], b[2]]), roof: "roof", skirt: look.foot, S: EAVES, A: FOOT, number: "" }));
  m.scope("sides", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideOf(m, s, look)); });
  if (!look.early) m.scope("roof hatches", () => hatches(m));
}
