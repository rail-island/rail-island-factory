// The ICE 1's cars (ice1.ts): the class 401 power car behind its nose (ice1Face.ts),
// the class 801/802 coach and the class 804 restaurant car, drawn from the
// photographs in assets/ice-1 (docs/models/foreign-units.md, "ICE 1"). Lengthways
// everything is `d`, metres behind the car's front coupling plane; heights are metres
// over the rail; side `s` is +1 at +z. The ICE 2 keeps its own builders in ice1.ts.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { Coach, type Pt, type Volume } from "./csdCoachParts.ts";
import { block, side } from "./vehicleParts.ts";
import { centreCoupler, pantograph } from "./emuParts.ts";
import { roofBox, unitBogie } from "./unitParts.ts";
import { boxPoly, sidePaint, sideText, type SideSkin } from "./tgvFace.ts";
import { edgeAt } from "./seriesCab.ts";
import { dbLogo, drawIce1Nose, ICE1_CENTRE, ICE1_HALF, ICE1_NOSE, ice1Half, ice1Skin, noseDepth, roundOutline, skinLine } from "./ice1Face.ts";
import { LOD_GLASS, type LodPart } from "./lodKit.ts";
import { bogieParts, coachBody, roofPart, type UnitBody, type UnitEnd } from "./lodUnits.ts";

export type Ice1Car = "powerCar" | "coach" | "restaurant";
/** Lengths over the coupling planes. */
export const ICE1_LENGTH: Readonly<Record<Ice1Car, number>> = { powerCar: 20.56, coach: 26.4, restaurant: 26.4 };
/** Bogie centres behind the front coupling plane: the power car's 11.46 m apart, the coaches' 19.0 m. */
export const ICE1_BOGIES: Readonly<Record<Ice1Car, readonly [number, number]>> = { powerCar: [5.0, 16.46], coach: [3.7, 22.7], restaurant: [3.7, 22.7] };
/** The power car drawn (photo-401-584-side-offenburg-2007.jpg). */
export const ICE1_NUMBER = "401 584-8";

export const ICE1_PALETTE: Record<string, MaterialSpec> = {
  white: { color: "#f0f1ef", roughness: 0.42 },
  pale: { color: "#cbcfd0", roughness: 0.5 },
  red: { color: "#dd1a22", roughness: 0.45 },
  redDark: { color: "#9c1219", roughness: 0.6 },
  skirt: { color: "#a4a7a6", roughness: 0.65 },
  blank: { color: "#4b565f", metallic: 0.1, roughness: 0.25 },
  glass: { color: "#1b2329", metallic: 0.2, roughness: 0.12, glass: true },
  cabGlass: { color: "#2b353d", metallic: 0.2, roughness: 0.12, glass: true },
  screenRim: { color: "#1b1d20", roughness: 0.5 },
  rubberRim: { color: "#15171a", roughness: 0.7 },
  seam: { color: "#8f9391", roughness: 0.8 },
  slot: { color: "#17181a", roughness: 0.8 },
  grille: { color: "#2a2827", roughness: 0.8 },
  slat: { color: "#4a4745", roughness: 0.7 },
  deck: { color: "#7d838b", roughness: 0.6 },
  well: { color: "#555c66", roughness: 0.65 },
  lettering: { color: "#c3c3bc", roughness: 0.5 },
  number: { color: "#5d6266", roughness: 0.6 },
  lampRim: { color: "#aeb4b8", roughness: 0.35 },
  lampBox: { color: "#737d87", metallic: 0.2, roughness: 0.25 },
  lampDark: { color: "#59626b", metallic: 0.3, roughness: 0.25 },
  lampYellow: { color: "#f4f0d4", roughness: 0.2, lamp: { role: "head" } },
  lampRed: { color: "#8c2a30", roughness: 0.3, lamp: { role: "tail" } },
  wiper: { color: "#1a1b1d", roughness: 0.7 },
  pantograph: { color: "#4c4f54", metallic: 0.2, roughness: 0.6 },
  carbon: { color: "#2b2b2b", roughness: 0.8 },
  insulator: { color: "#7b3a30", roughness: 0.45 },
  coupler: { color: "#3a3c3f", metallic: 0.3, roughness: 0.5 },
  motor: { color: "#2e3033", roughness: 0.8 },
  rubber: { color: "#1c1c1e", roughness: 0.95 },
  equipment: { color: "#303234", roughness: 0.8 },
};

/** The paint lines along the train: the red stripe, the light grey line over it, the body's lower edge over the belly. */
export const ICE1_STRIPE: readonly [number, number] = [1.355, 1.67];
const GREY = 1.79;
const SILL = ICE1_NOSE.sill;

/** The belly between and beyond the bogies, [z, y]: tucked in and round. */
const BELLY: readonly Pt[] = [[0.95, 0.22], [1.25, 0.32], [1.42, 0.5]];
/** The restaurant car's half section over the crease: the raised roof, 4.3 m. */
const HUMP: readonly Pt[] = [[1.51, 1.79], [1.465, 2.6], [1.425, 3.1], [1.4, 3.4], [1.355, 3.66], [1.235, 3.94], [1.16, 4.04], [1.04, 4.12], [0.88, 4.19], [0.68, 4.25], [0.42, 4.285], [0, 4.3]];
/** The ordinary roof with as many corners, which the raised one runs down to at the car's ends. */
const PLAIN: readonly Pt[] = ICE1_HALF.slice(2);
/** Where the raised roof starts to rise and stands full, from either end. */
export const ICE1_RAMP: readonly [number, number] = [0.3, 1.85];

const fullSection = (half: readonly Pt[]): Pt[] => [...half.filter(([z]) => z > 0).map(([z, y]): Pt => [-z, y]).reverse(), ...half];
/** [y, half width] of a half section. */
const table = (half: readonly Pt[]): Pt[] => half.map(([z, y]): Pt => [y, z]);

const bands = (top: number): Volume["bands"] => [[0.22, SILL, "skirt"], [SILL, ICE1_STRIPE[0], "white"], [ICE1_STRIPE[0], ICE1_STRIPE[1], "red"], [ICE1_STRIPE[1], GREY, "pale"], [GREY, top, "white"]];

/** The belly's lower line over a car: open over each bogie, `gaps` in d; ascending body metres b = length - d. */
function bottom(length: number, d0: number, d1: number, gaps: ReadonlyArray<readonly [number, number]>): Pt[] {
  const pts: Pt[] = [[d0, gaps.some(([a]) => a <= d0) ? SILL : 0.22]];
  for (const [a, b] of gaps) {
    if (a > d0) pts.push([a, 0.22], [a + 0.05, SILL]);
    pts.push([b - 0.05, SILL], [b, 0.22]);
  }
  pts.push([d1, 0.22]);
  return pts.map(([d, y]): Pt => [length - d, y]).reverse();
}

/** The openings over the bogies: from the apron back past the steps, and short of the rear belly; a coach's two. */
const POWER_GAPS: ReadonlyArray<readonly [number, number]> = [[ICE1_NOSE.apron, 7.35], [13.7, 18.85]];
const COACH_GAPS: ReadonlyArray<readonly [number, number]> = [[1.65, 5.75], [20.65, 24.75]];
/** The pantograph's well in the roof, d. */
const WELL: readonly [number, number] = [14.9, 20.1];

/** The power car's body behind its nose, in body metres (0 the rear coupling plane). */
export function ice1PowerVolume(): Volume {
  const L = ICE1_LENGTH.powerCar, b = (d: number) => L - d;
  return {
    name: "body",
    section: fullSection([...BELLY, ...ICE1_HALF]),
    plan: [[0.05, 1.51], [b(ICE1_NOSE.join), 1.51]],
    top: [[0.05, 3.8], [b(WELL[1]) - 0.01, 3.8], [b(WELL[1]), 3.57], [b(WELL[0]), 3.57], [b(WELL[0]) + 0.01, 3.8], [b(ICE1_NOSE.join), 3.8]],
    bottom: bottom(L, ICE1_NOSE.join, L - 0.05, POWER_GAPS),
    bands: bands(3.8),
  };
}
/** A coach's body; the restaurant car's with the raised roof's section (its roof itself is lofted, `raisedRoof`). */
export function ice1CoachVolume(unit: "coach" | "restaurant"): Volume {
  const L = ICE1_LENGTH[unit], up = unit === "restaurant";
  return {
    name: "body",
    section: fullSection([...BELLY, ...ICE1_HALF.slice(0, 2), ...(up ? HUMP : PLAIN)]),
    plan: [[0.15, 1.51], [L - 0.15, 1.51]],
    bottom: bottom(L, 0.15, L - 0.15, COACH_GAPS),
    bands: bands(up ? 4.3 : 3.8),
  };
}

const skinOf = (X: (d: number) => number, half: readonly Pt[]): SideSkin => ({ X, hw: (y) => edgeAt(table([...BELLY, ...ICE1_HALF.slice(0, 2), ...half]), y), kinks: [...BELLY, ...ICE1_HALF.slice(0, 2), ...half].map((p) => p[1]) });

const OUT = (s: number): Vec3 => [0, 0.1, s];

/** A gangway diaphragm: a rubber ring of the body's own outline from wall x `a` to `b`. */
export function diaphragm(m: MeshBuilder, a: number, b: number): void {
  const half: Pt[] = [[1.12, 0.34], [1.4, 0.6], [1.455, 0.95], [1.455, 1.8], [1.41, 2.6], [1.36, 3.05], [1.26, 3.32], [1.08, 3.52], [0.8, 3.66]];
  const ring = [...half, ...half.map(([z, y]): Pt => [-z, y]).reverse()];
  const inner = ring.map(([z, y]): Pt => [z * 0.8, 2.0 + (y - 2.0) * 0.86]);
  const P = (x: number, [z, y]: Pt): Vec3 => [x, y, z];
  const e = Math.sign(b - a);
  ring.forEach((p, i) => {
    const j = (i + 1) % ring.length, q = ring[j]!, [u, v] = [inner[i]!, inner[j]!];
    const mid: Vec3 = [0, (p[1] + q[1]) / 2 - 2, (p[0] + q[0]) / 2];
    m.facets("rubber", [P(b, p), P(b, q), P(b, v), P(b, p), P(b, v), P(b, u)], [e, 0, 0]);
    m.facets("rubber", [P(a, p), P(a, q), P(b, q), P(a, p), P(b, q), P(b, p)], mid);
    m.facets("rubber", [P(a, u), P(a, v), P(b, v), P(a, u), P(b, v), P(b, u)], [0, -mid[1], -mid[2]]);
  });
}

/** The big slanted "ICE" (photo-db-ice1-401-585-dresden-hauptbahnhof-11-25.jpg): d from its reader's left, 2.4 m by 1.15 m times `size`, its middle at `mid`. */
export function iceLetters(m: MeshBuilder, k: SideSkin, s: number, mid = 10.62, foot = 2.05, size = 1): void {
  const [h, t, w0, wC, wE, gap, slant] = [1.15, 0.22, 0.23, 0.98, 0.9, 0.14, 0.2];
  const total = w0 + wC + wE + 2 * gap;
  const put = (poly: Pt[]) => sidePaint(m, k, s, "lettering", poly.map(([u, v]): Pt => [mid - s * size * (u - total / 2 + slant * (v - h / 2)), foot + size * v]), 0.006);
  const box = (u0: number, u1: number, v0: number, v1: number) => put([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  box(0, w0, 0, h);
  const o = w0 + gap, w = wC;
  const outer: Pt[] = [[w, 0.68], [w, 0.8], [0.74 * w, 1], [0.26 * w, 1], [0, 0.8], [0, 0.2], [0.26 * w, 0], [0.74 * w, 0], [w, 0.2], [w, 0.32]].map(([u, v]): Pt => [o + u!, v! * h]);
  const inner: Pt[] = [[w - t, 0.68 * h], [w - t, 0.74 * h], [0.68 * w, h - t * 0.85], [0.32 * w, h - t * 0.85], [t, 0.74 * h], [t, 0.26 * h], [0.32 * w, t * 0.85], [0.68 * w, t * 0.85], [w - t, 0.26 * h], [w - t, 0.32 * h]].map(([u, v]): Pt => [o + u!, v!]);
  for (let i = 0; i + 1 < outer.length; i++) put([outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!]);
  const q = o + wC + gap, tb = 0.18;
  box(q, q + t, 0, h);
  for (const [v, len] of [[0, wE], [(h - tb) / 2, wE * 0.93], [h - tb, wE]] as const) box(q + t, q + len, v, v + tb);
}

/** A machine-room grille: two dark panels of upright slats between d0 and d1. */
export function grilles(m: MeshBuilder, k: SideSkin, s: number, d0: number, d1: number, y0: number, y1: number): void {
  const mid = (d0 + d1) / 2, n = 12;
  for (const [a, b] of [[d0, mid - 0.015], [mid + 0.015, d1]] as const) {
    sidePaint(m, k, s, "rubberRim", boxPoly(a, b, y0, y1), 0.006);
    const w = (b - a - 0.05) / n;
    for (let i = 0; i < n; i++) sidePaint(m, k, s, "slat", boxPoly(a + 0.025 + i * w, a + 0.025 + (i + 0.45) * w, y0 + 0.025, y1 - 0.025), 0.011);
  }
}

/** The logo in the stripe on side s: a white gap and the DB mark. */
export function sideLogo(m: MeshBuilder, k: SideSkin, s: number, d: number, gap: number): void {
  const [y0, y1] = ICE1_STRIPE;
  sidePaint(m, k, s, "white", boxPoly(d - gap / 2, d + gap / 2, y0 - 0.004, y1), 0.006);
  dbLogo(m, (a, y, p) => [k.X(a), y, s * (k.hw(y) + p)], d, y0, 0.44, y1 - y0, -s, [0, 0, s]);
}

/** The power car's roof: the grey deck, its seams and hatches, the well at the rear (to d `wellEnd`) with the pantograph. */
export function powerRoof(m: MeshBuilder, X: (d: number) => number, wellEnd = WELL[1]): void {
  m.scope("deck", () => {
    const top = PLAIN.filter(([z]) => z < 1.1), arc: Pt[] = [...top, ...top.slice(0, -1).map(([z, y]): Pt => [-z, y]).reverse()];
    const strip = (mat: string, d0: number, d1: number, up: number) => {
      for (let i = 0; i + 1 < arc.length; i++) {
        const [p, q] = [arc[i]!, arc[i + 1]!];
        const P = (d: number, [z, y]: Pt): Vec3 => [X(d), y + (Math.abs(z) > 1 ? -0.004 : up), z]; // its edges sink into the roof
        m.facets(mat, [P(d0, p), P(d1, p), P(d1, q), P(d0, p), P(d1, q), P(d0, q)], [0, 1, 0]);
        // its ends down into the roof
        for (const [d, e] of [[d0, 1], [d1, -1]] as const) {
          const [a, b] = [P(d, p), P(d, q)], low = (v: Vec3): Vec3 => [v[0], v[1] - up - 0.012, v[2]];
          m.facets(mat, [a, b, low(b), a, low(b), low(a)], [e, 0, 0]);
        }
      }
    };
    strip("deck", 4.2, WELL[0] - 0.02, 0.006);
    for (const d of [7.4, 9.0]) strip("seam", d, d + 0.03, 0.01);
  });
  m.scope("hatches", () => {
    roofBox(m, "deck", X(7.2), X(6.1), 3.76, 0.8, 0.08, 0.05);
    roofBox(m, "deck", X(13.9), X(9.6), 3.76, 0.9, 0.08, 0.05);
    m.rod("pantograph", [X(4.55), 3.78, 0], [X(4.55), 3.95, 0], 0.035, 6);
  });
  m.scope("platform", () => {
    block(m, "well", X(wellEnd - 0.03), X(WELL[0] + 0.03), 3.55, 3.585, -1.1, 1.1);
    // the dark lip where the forward roof stands over the well
    block(m, "rubber", X(WELL[0] + 0.05), X(WELL[0] + 0.02), 3.585, 3.7, -0.86, 0.86);
    m.scope("air outlet", () => {
      block(m, "grille", X(16.0), X(15.1), 3.585, 3.66, 0.2, 0.85);
      for (let i = 0; i < 4; i++) block(m, "deck", X(15.3 + i * 0.2), X(15.24 + i * 0.2), 3.66, 3.7, 0.22, 0.83);
    });
    for (const [d, z] of [[18.75, -0.5], [19.2, 0.35]] as const)
      for (let i = 0; i < 4; i++) m.prism("insulator", ngon(8, i % 2 ? 0.055 : 0.095, 0, X(d), z), 3.585 + i * 0.07, 3.655 + i * 0.07);
  });
  m.scope("pantographs", () => m.scope("pantograph", () => pantograph(m, { x: X(17.3), roof: 3.585, hinge: 1, raised: true })));
}

/** The class 401 power car, its nose at +X, centred on x = 0; in a train without its gangway diaphragm. */
export function drawIce1Power(m: MeshBuilder, inTrain = false): void {
  const L = ICE1_LENGTH.powerCar, c = new Coach(ICE1_PALETTE, L / 2, m);
  const X = (d: number) => L / 2 - d;
  const v = ice1PowerVolume();
  const k = skinOf(X, PLAIN), skin = ice1Skin(L / 2);
  m.scope("cab", () => drawIce1Nose(m, L / 2));
  m.scope("body", () => {
    c.volume(v);
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        const S = (d: number, y: number) => skin.side(d, y, s, 0.007);
        m.scope("grilles", () => {
          grilles(m, k, s, 4.07, 6.04, 2.56, 3.22);
          grilles(m, k, s, 15.37, 17.8, 2.56, 3.22);
        });
        m.scope("door", () => {
          skinLine(m, "seam", S, roundOutline(6.32, 6.87, 1.41, 3.2, 0.13), OUT(s), 0.016, 0.3);
          // the grab rails in their grey slots, the two handle wells
          for (const d of [6.15, 7.03]) {
            sidePaint(m, k, s, "pale", boxPoly(d - 0.06, d + 0.06, 1.37, 2.62), 0.012);
            m.rod("steel", [X(d), 1.4, s * (ice1Half(1.4) + 0.022)], [X(d), 2.6, s * (ice1Half(2.6) + 0.03)], 0.018, 6);
          }
          for (const y of [1.62, 2.22]) {
            sidePaint(m, k, s, "number", boxPoly(6.35, 6.49, y - 0.08, y + 0.08), 0.012);
            sidePaint(m, k, s, "steel", boxPoly(6.35, 6.5, y + 0.01, y + 0.04), 0.017);
          }
        });
        m.scope("steps", () => {
          for (const [y0, y1] of [[1.1, 1.255], [0.785, 0.94]] as const) {
            sidePaint(m, k, s, "seam", boxPoly(6.42, 6.79, y0 - 0.02, y1 + 0.02), 0.006);
            sidePaint(m, k, s, "slot", boxPoly(6.445, 6.765, y0, y1), 0.011);
          }
          for (const d of [6.44, 6.77]) block(m, "equipment", X(d + 0.012), X(d - 0.012), 0.46, 0.74, ...side(s, 1.36, 1.39));
          block(m, "equipment", X(6.8), X(6.41), 0.46, 0.49, ...side(s, 1.24, 1.42));
        });
        m.scope("sill panels", () => {
          skinLine(m, "seam", S, [[ICE1_NOSE.join, ICE1_NOSE.line], [19.1, ICE1_NOSE.line]], OUT(s), 0.014, 8);
          for (const d of [4.17, 5.7, 7.38, 8.96, 10.33, 13.75, 15.8, 17.6, 19.1]) skinLine(m, "seam", S, [[d, ICE1_NOSE.line], [d, SILL + 0.004]], OUT(s), 0.012);
          for (const d of [8.96, 12.0]) skinLine(m, "seam", S, [[d, SILL], [d, 0.5], [d, 0.32]], OUT(s), 0.012);
        });
        m.scope("logo", () => sideLogo(m, k, s, 16.55, 0.75));
        m.scope("lettering", () => iceLetters(m, k, s));
        m.scope("number", () => sideText(m, k, s, "number", ICE1_NUMBER, 4.27, 5.11, 1.105, 0.13, 0.024, 0, 0.007));
      });
  });
  m.scope("rear end", () => endWall(m, X(L - 0.05), -1, inTrain ? null : X(L) + 0.012, true));
  m.scope("coupler", () => centreCoupler(m, -1, X(L - 0.95), X(L), 1.0));
  m.scope("roof equipment", () => powerRoof(m, X));
  m.scope("running gear", () => {
    ICE1_BOGIES.powerCar.forEach((d, i) => m.scope(`bogie ${i + 1}`, () => unitBogie(c, X(d), { wb: 3.0, r: 0.52, motor: true, top: 0.72, frame: 1.0, seats: true })));
    floors(m, X, POWER_GAPS);
    m.scope("rail guards", () => { for (const s of [1, -1]) block(m, "equipment", X(2.75), X(2.62), 0.12, 0.72, ...side(s, 0.7, 0.84)); });
  });
}

/** The dark floor over each bogie and the bulkheads closing the bellies' ends. */
export function floors(m: MeshBuilder, X: (d: number) => number, gaps: ReadonlyArray<readonly [number, number]>): void {
  m.scope("floor", () => gaps.forEach(([a, b]) => block(m, "underframe", X(b - 0.08), X(a + 0.08), SILL - 0.025, SILL - 0.005, -1.42, 1.42)));
}

/** A car's end: the grey door in the wall at x (outward e), tail lamps on a power car, and the diaphragm out to `out`. */
export function endWall(m: MeshBuilder, x: number, e: number, out: number | null, tail: boolean): void {
  const at = (z: number, y: number, p: number): Vec3 => [x + e * p, y, z];
  const quad = (mat: string, z: number, y0: number, y1: number, p: number) => m.facets(mat, [at(-z, y0, p), at(z, y0, p), at(z, y1, p), at(-z, y0, p), at(z, y1, p), at(-z, y1, p)], [e, 0, 0]);
  m.scope("end door", () => {
    quad("rubberRim", 0.52, 1.18, 3.12, 0.005);
    quad("pale", 0.47, 1.22, 3.08, 0.01);
    quad("rubberRim", 0.3, 2.0, 2.85, 0.015);
    quad("glass", 0.27, 2.03, 2.82, 0.02);
  });
  if (tail)
    m.scope("tail lamps", () => {
      for (const z of [-1.0, 1.0]) {
        const lens = ngon(10, 0.07, 0, z, 1.65);
        m.sweep("lampRed", "x", lens, x - 0.002, lens, x + e * 0.02);
      }
    });
  if (out !== null) m.scope("gangway", () => diaphragm(m, x - e * 0.01, out));
}

/** The panes of a coach's dark band [d0, d1]: 1.6 m wide on a 2.1 m pitch, a short pane at the front end. */
export const ICE1_COACH_BAND: readonly [number, number] = [2.1, 24.3];
export const ICE1_COACH_PANES: ReadonlyArray<readonly [number, number]> = [[2.75, 3.3], ...Array.from({ length: 10 }, (_, i): [number, number] => [3.8 + i * 2.03, 5.38 + i * 2.03])];
/** The window band's heights. */
export const ICE1_WINDOWS: readonly [number, number] = [2.04, 2.83];
/** A coach's doors, d of their outlines, and the restaurant car's kitchen door. */
export const ICE1_DOORS: ReadonlyArray<readonly [number, number]> = [[0.55, 1.63], [24.77, 25.85]];
const DOOR_Y: readonly [number, number] = [0.955, 3.42];

/** A flush window band: a black edge, blank panels as smooth as the panes, `glass(d0, d1, y0, y1)` each pane. */
function windowBand(m: MeshBuilder, k: SideSkin, s: number, band: readonly [number, number], panes: ReadonlyArray<readonly [number, number]>, glass: (d0: number, d1: number, y0: number, y1: number) => void, framed: number): void {
  const [y0, y1] = ICE1_WINDOWS, r = 0.02;
  sidePaint(m, k, s, "rubberRim", boxPoly(band[0], band[1], y0, y1), 0.004);
  const cuts = [band[0] + r / 2, ...panes.flat(), band[1] - r / 2];
  m.scope("blanks", () => { for (let i = 0; i < cuts.length; i += 2) if (cuts[i + 1]! - cuts[i]! > 0.1) sidePaint(m, k, s, "blank", boxPoly(cuts[i]! + r / 2, cuts[i + 1]! - r / 2, y0 + r, y1 - r), 0.009); });
  m.scope("panes", () => panes.forEach(([a, b], i) => m.scope(`pane ${i + 1}`, () => {
    // the emergency exit's pane stands in a broad black frame
    const f = i === framed ? 0.055 : r / 2;
    glass(a + f, b - f, y0 + r / 2 + f, y1 - r / 2 - f);
  })));
}

/** An intermediate coach, or the restaurant car, centred on x = 0; in a train without its diaphragms. */
export function drawIce1Coach(m: MeshBuilder, unit: "coach" | "restaurant", inTrain = false): void {
  const L = ICE1_LENGTH[unit], c = new Coach(ICE1_PALETTE, L / 2, m);
  const X = (d: number) => L / 2 - d;
  const up = unit === "restaurant";
  const v = ice1CoachVolume(unit), k = skinOf(X, up ? HUMP : PLAIN);
  const S = (s: number) => (d: number, y: number): Vec3 => [X(d), y, s * (k.hw(y) + 0.007)];
  const bx = (d0: number, d1: number, y0: number, y1: number) => ({ x0: L - d1, x1: L - d0, y0, y1 });
  if (!up) v.openings = [1, -1].flatMap((s) => ICE1_DOORS.map(([a, b]) => c.doorOpening(s, bx(a, b, ...DOOR_Y), 0.02)));
  m.scope("body", () => {
    if (up) raisedRoof(c, v, X);
    else c.volume(v);
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        // a panel with its edges sunk into the side, so nothing shows behind it
        const panel = (mat: string, d0: number, d1: number, y0: number, y1: number, proud: number) => c.sidePanel(v, mat, s, bx(d0, d1, y0, y1), proud, 0.018);
        const pane = (d0: number, d1: number, y0: number, y1: number) => panel("glass", d0, d1, y0, y1, 0.012);
        if (up) restaurantSide(m, k, s, S(s), panel, pane);
        else {
          m.scope("window band", () => windowBand(m, k, s, ICE1_COACH_BAND, ICE1_COACH_PANES, pane, 3));
          m.scope("doors", () => ICE1_DOORS.forEach(([a, b], i) => m.scope(`door ${i + 1}`, () => coachDoor(c, v, s, bx(a, b, ...DOOR_Y), i === 0 ? "low" : "high"))));
          m.scope("vents", () => { for (const d of [2.4, 24.0]) panel("seam", d - 0.45, d + 0.45, 3.42, 3.5, 0.006); });
          m.scope("logo", () => sideLogo(m, k, s, 3.75, 0.75));
        }
        m.scope("skirt seams", () => {
          skinLine(m, "seam", S(s), [[0.3, 0.86], [L - 0.3, 0.86]], OUT(s), 0.012, 30);
          for (const d of [7.9, 10.3, 13.2, 16.1, 18.5]) skinLine(m, "seam", S(s), [[d, SILL], [d, 0.5], [d, 0.32]], OUT(s), 0.012, 0.2);
        });
      });
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const wall = e * (L / 2 - 0.15);
      endWall(m, wall, e, inTrain ? null : e * (L / 2 - 0.012), false);
      m.scope("coupler", () => centreCoupler(m, e, wall - e * 0.9, (e * L) / 2, 0.95));
    });
  m.scope("running gear", () => {
    ICE1_BOGIES[unit].forEach((d, i) => m.scope(`bogie ${i + 1}`, () => unitBogie(c, X(d), { wb: 2.5, r: 0.46, air: true, top: 0.72, frame: 1.0, seats: true })));
    floors(m, X, COACH_GAPS);
  });
}

/** A plug door in its rounded-off outline, one leaf sliding toward the car's middle, with its tall oval pane. */
function coachDoor(c: Coach, v: Volume, s: number, b: { x0: number; x1: number; y0: number; y1: number }, toward: "low" | "high"): void {
  const mid = (b.x0 + b.x1) / 2;
  // the seal the leaf shuts on: a narrow lip round the doorway behind the leaf's edge
  c.m.scope("seal", () => {
    const [x0, x1, y0, y1, t] = [b.x0 + 0.02, b.x1 - 0.02, b.y0 + 0.02, b.y1 - 0.02, 0.014];
    for (const f of [{ x0, x1: x0 + t, y0, y1 }, { x0: x1 - t, x1, y0, y1 }, { x0: x0 + t, x1: x1 - t, y0, y1: y0 + t }, { x0: x0 + t, x1: x1 - t, y0: y1 - t, y1 }]) c.sidePanel(v, "rubberRim", s, f, 0.0065, 0.0085);
  });
  c.door(v, s, b, "bands", {
    seam: 0.02,
    opens: { kind: "plug", leaves: 1, toward },
    leafWork: (clip) => {
      const w = clip({ x0: mid - 0.25, x1: mid + 0.25, y0: 1.96, y1: 2.99 }), g = clip({ x0: mid - 0.215, x1: mid + 0.215, y0: 1.995, y1: 2.955 });
      if (w) c.roundPanel(v, "rubberRim", s, w, 0.25, 0.015, 0.004, 5);
      if (g) c.roundPanel(v, "glass", s, g, 0.215, 0.02, 0.003, 5);
    },
  });
}

/** The restaurant car's body: the shell up to the crease, and over it the sides and roof lofted from the ordinary section up to the raised one. */
function raisedRoof(c: Coach, v: Volume, X: (d: number) => number): void {
  const m = c.m, L = ICE1_LENGTH.restaurant, [r0, r1] = ICE1_RAMP;
  const low: Volume = { ...v, section: v.section.filter(([, y]) => y <= 1.7901), bands: v.bands.slice(0, 4) };
  c.volume(low);
  const lift = (d: number) => Math.min(1, Math.max(0, (Math.min(d, L - d) - r0) / (r1 - r0)));
  const ring = (d: number): Vec3[] => {
    const t = lift(d);
    const half = PLAIN.map(([z, y], i): Pt => [z + (HUMP[i]![0] - z) * t, y + (HUMP[i]![1] - y) * t]);
    return [...half, ...half.slice(0, -1).map(([z, y]): Pt => [-z, y]).reverse()].map(([z, y]): Vec3 => [X(d), y, z]);
  };
  const ds = [0.15, r0, r0 + (r1 - r0) / 2, r1, L - r1, L - r0 - (r1 - r0) / 2, L - r0, L - 0.15];
  m.scope("white band", () => {
    for (let i = 0; i + 1 < ds.length; i++) {
      const [a, b] = [ring(ds[i]!), ring(ds[i + 1]!)];
      for (let j = 0; j + 1 < a.length; j++) {
        const out: Vec3 = [0, (a[j]![1] + a[j + 1]![1]) / 2 - 1.8, (a[j]![2] + a[j + 1]![2]) / 2];
        m.facets("white", [a[j]!, a[j + 1]!, b[j + 1]!, a[j]!, b[j + 1]!, b[j]!], out);
      }
    }
    for (const [d, e] of [[ds[0]!, 1], [ds[ds.length - 1]!, -1]] as const) {
      const r = ring(d);
      m.facets("white", r.slice(1, -1).flatMap((p, i) => [r[0]!, p, r[i + 2]!]), [e, 0, 0]);
    }
  });
}

/** The restaurant car's side: two window bands, the roof lights over them, the kitchen's door, the lettering and the belly's louvres. */
function restaurantSide(m: MeshBuilder, k: SideSkin, s: number, S: (d: number, y: number) => Vec3, panel: (mat: string, d0: number, d1: number, y0: number, y1: number, proud: number) => void, pane: (d0: number, d1: number, y0: number, y1: number) => void): void {
  m.scope("window bands", () => {
    m.scope("dining room", () => windowBand(m, k, s, [2.0, 7.35], [[2.05, 3.5], [4.05, 5.35], [5.85, 7.3]], pane, 1));
    m.scope("bistro", () => windowBand(m, k, s, [17.55, 24.4], [[17.6, 19.05], [19.55, 21.0], [21.4, 22.6], [23.0, 24.35]], pane, 2));
  });
  // the lights in the raised roof's sides: a black rim and a lighter pane
  m.scope("clerestory", () => [[2.05, 3.5], [3.98, 5.43], [5.9, 7.35], [17.15, 18.6], [19.05, 20.5], [20.95, 22.4], [22.85, 24.3]].forEach(([a, b], i) => m.scope(`light ${i + 1}`, () => {
    panel("rubberRim", a!, b!, 3.68, 3.93, 0.006);
    panel("cabGlass", a! + 0.05, b! - 0.05, 3.715, 3.9, 0.011);
  })));
  m.scope("kitchen door", () => {
    skinLine(m, "seam", S, roundOutline(15.75, 16.8, 1.0, 3.42, 0.05, 2), OUT(s), 0.016, 0.3);
    const oval = (mat: string, g: number, proud: number) => sidePaint(m, k, s, mat, roundOutline(16.275 - 0.25 + g, 16.275 + 0.25 - g, 1.96 + g, 2.99 - g, 0.249 - g, 5).slice(0, -1), proud);
    oval("rubberRim", 0, 0.006);
    oval("glass", 0.035, 0.011);
  });
  m.scope("lettering", () => restaurantText(m, k, s));
  m.scope("logo", () => sideLogo(m, k, s, 3.7, 0.8));
  m.scope("vents", () => panel("pale", 9.5, 10.7, 3.7, 3.9, 0.006));
  m.scope("louvres", () => { for (let i = 0; i < 5; i++) sidePaint(m, k, s, "slot", boxPoly(12.3 + i * 0.93, 13.0 + i * 0.93, 0.36, 0.68), 0.006); });
}

/** "BordRestaurant" in red over the kitchen (photo-bordrestaurant.jpg). */
function restaurantText(m: MeshBuilder, k: SideSkin, s: number): void {
  sideText(m, k, s, "red", "BordRestaurant", 9.25, 14.05, 2.29, 0.46, 0.072, 0, 0.008);
}

// --- the distant model ------------------------------------------------------------------------

/** The nose for distant views: the centre line's main turns, the plan's rounding as the corners' setback, the windscreen. */
function noseLod(): UnitEnd {
  const x = ICE1_LENGTH.powerCar / 2;
  const ys = [SILL, 1.2, 1.85, 3.14, 3.55, 3.8];
  const tip = [[0.5, x - 0.1] as const, ...ys.map((y) => [y, x - edgeAt(ICE1_CENTRE, y)] as const)];
  // twice the area the rounding leaves out, over the half width
  const setback = [0.5, ...ys].map((y) => {
    let a = 0;
    const h = ice1Half(y), c = edgeAt(ICE1_CENTRE, y), n = 40;
    if (h < 0.05) return [y, 0] as const;
    for (let i = 0; i < n; i++) a += (Math.min(3.9, noseDepth((h * (i + 0.5)) / n, y)) - c) / n;
    return [y, 2 * a] as const;
  });
  return {
    tip, setback, paint: [[0.5, 0.95, "white"], [0.95, 1.1, "red"], [1.1, 3.8, "white"]],
    windows: [{ u: [-1.05, 1.05], y: [2.41, 3.14], mat: LOD_GLASS }],
  };
}

/** The restaurant car's raised roof from afar, sloping at both ends, on the car centred at x `cx`. */
function farHump(m: MeshBuilder, cx: number): void {
  const low = { x: 13.05, y: 3.35, z: 1.36 }, high = { x: 11.35, y: 4.29, z: 0.8 };
  const P = (q: typeof low, i: number, k: number): Vec3 => [cx + i * q.x, q.y, k * q.z];
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3) => m.facets("white", [a, b, c, a, c, d], n);
  m.scope("raised roof", () => {
    quad(P(high, -1, -1), P(high, 1, -1), P(high, 1, 1), P(high, -1, 1), [0, 1, 0]);
    for (const s of [1, -1]) {
      quad(P(low, -1, s), P(low, 1, s), P(high, 1, s), P(high, -1, s), [0, 1, s]);
      quad(P(low, s, -1), P(low, s, 1), P(high, s, 1), P(high, s, -1), [s, 1, 0]);
    }
  });
}

/** A car for distant views, centred on x = 0 facing +X, its parts placed by T (ice1CarLod, ice1.ts). */
export function ice1CarShape(unit: Ice1Car, T: (x: number) => number): { body: UnitBody; running: LodPart[]; roof: LodPart[]; belly: Pt[]; half: number } {
  const L = ICE1_LENGTH[unit], X = (d: number) => L / 2 - d;
  const power = unit === "powerCar";
  // the restaurant car is a coach under its raised roof, a part of its own
  const v = power ? ice1PowerVolume() : ice1CoachVolume("coach");
  // the well and the grey line are too fine to show from afar
  if (power) delete v.top;
  v.bands = v.bands.filter((b) => b[2] !== "pale").map(([a, b, mat]) => (b === v.bands[v.bands.length - 1]![1] ? [ICE1_STRIPE[1], b, mat] : [a, b, mat]));
  const [y0, y1] = ICE1_WINDOWS;
  const rect = (d0: number, d1: number, a = y0, b = y1) => ({ u: [X(d1), X(d0)] as const, y: [a, b] as const, mat: LOD_GLASS });
  const windows = power ? [rect(4.07, 6.04, 2.56, 3.22)] : unit === "coach" ? [rect(...ICE1_COACH_BAND)] : [rect(2.0, 7.35), rect(17.55, 24.4)];
  const body = coachBody([{ v, X: (b) => b - L / 2 }], { y0: 0.5, windows, ...(power ? { front: noseLod() } : {}) });
  return {
    body,
    running: bogieParts(ICE1_BOGIES[unit].map((d) => [T(X(d)), (power ? 1.5 + 0.52 : 1.25 + 0.46) + 0.2] as const), 0.5),
    roof: power ? [roofPart("deck", T(X(14.9)), T(X(4.2)), 0.98, 0.9, 3.72, 3.84)] : unit === "restaurant" ? [{ draw: (m) => farHump(m, T(0)) }] : [],
    belly: (v.bottom ?? []).map(([b, y]): Pt => [T(b - L / 2), y]), half: 1.4,
  };
}
