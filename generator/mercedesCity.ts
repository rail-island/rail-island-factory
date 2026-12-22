// The first-generation Mercedes-Benz Citaro and the O 345 G (the articulated Conecto of 2002):
// their curved ends, side glazing, paint and roofs (docs/models/recognisable-buses.md), measured on
// the photographs in assets/mb-citaro/ and assets/mb-o345-g/ (body height for the scale upright, a
// projective fit over the axles along the side). cityBuses.ts holds the bodies they stand on.
// Heights are metres above the road, u metres from the nose, d metres back from an end's tip, lat
// metres off the centre line, the viewer's right positive.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, Pt } from "./cabNose.ts";
import type { PaneStyle } from "./busAssembly.ts";
import { BUS_FACE_LIVERY, drawBusFace, type BusFace } from "./busFace.ts";
import { sidePoint, sideSlab } from "./busKit.ts";
import type { CityCtx } from "./cityBuses.ts";
import { disc, letter, patch, rounded, toU, wipers } from "./facePatch.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

// --- shared tools --------------------------------------------------------------------

const box = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const flip = (pts: readonly Pt[]): Pt[] => pts.map(([a, y]): Pt => [-a, y]).reverse();
/** A convex outline [lat, y] laid on the skin; an edge bent round a corner of the face needs a point there. */
const lay = (m: MeshBuilder, n: CabNose, mat: string, pts: readonly Pt[], proud: number): void => patch(m, n, mat, toU(n, pts), proud);
const bar = (m: MeshBuilder, n: CabNose, mat: string, lat: readonly [number, number], y: readonly [number, number], proud: number): void => lay(m, n, mat, [[lat[0], y[0]], [lat[1], y[0]], [lat[1], y[1]], [lat[0], y[1]]], proud);

/** A seam `w` wide along points [lat, y]. */
function seam(m: MeshBuilder, n: CabNose, pts: readonly Pt[], w = 0.012, mat = "seam"): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [ox, oy] = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
    lay(m, n, mat, [[a[0] - ox, a[1] - oy], [b[0] - ox, b[1] - oy], [b[0] + ox, b[1] + oy], [a[0] + ox, a[1] + oy]], 0.003);
  }
}

/** The three-pointed star in its ring, `r` its radius, on `ground`. */
function star(m: MeshBuilder, n: CabNose, lat: number, y: number, r: number, ground: string): void {
  m.scope("star", () => {
    n.plate("star", lat, y, disc(r, 16), 0.018, 0.05);
    n.plate(ground, lat, y, disc(r * 0.86, 16), 0.022, 0.02);
    for (const deg of [90, 210, 330]) {
      const a = (deg * Math.PI) / 180;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const at = (t: number, w: number): Pt => [c * t * r - s * w * r, s * t * r + c * w * r];
      n.plate("star", lat, y, [at(-0.08, 0), at(0.12, -0.13), at(0.9, -0.02), at(0.9, 0.02), at(0.12, 0.13)], 0.027, 0.012);
    }
  });
}

/** A black name plate with bright letters. */
function namePlate(m: MeshBuilder, n: CabNose, text: string, lat: number, y: number, w: number, h: number): void {
  bar(m, n, "black", [lat - w / 2, lat + w / 2], [y, y + h], 0.004);
  letter(m, n, "chrome", text, lat, y + h * 0.2, h * 0.6, 0.008);
}

/** A convex outline [u, y] on side `sd`, `proud` of it, within one plane of the side; noted for the distant model with `far`. */
function sideShape(c: CityCtx, k: Along, group: string, mat: string, sd: number, pts: readonly Pt[], proud: number, far = false): void {
  const at = pts.map(([u, y]): Pt => [k(u), y]);
  if (far) c.d.sideShape(sd, mat, at.map(([x, y]) => [x, y]));
  c.d.fit(group, at.reduce((s, p) => s + p[0], 0) / at.length, () => c.m().slab(mat, at.map(([x, y]) => sidePoint(c.frame, sd, x, y, proud)), [0, 0, -sd * (2 * proud + 0.02)]));
}

/** Factory x of a distance behind the nose. */
type Along = (u: number) => number;

const strip = (c: CityCtx, k: Along, group: string, mat: string, sd: number, u: readonly [number, number], y: readonly [number, number], proud: number): void =>
  c.d.fit(group, k((u[0] + u[1]) / 2), () => sideSlab(c.m(), mat, c.frame, sd, k(u[1]), k(u[0]), y[0], y[1], proud));

/** Lettering on side `sd` centred on u, its foot at y. */
function sideText(c: CityCtx, k: Along, mat: string, text: string, sd: number, u: number, y: number, h: number, proud: number): void {
  const [w, gap] = [h * 0.6, h * 0.18];
  const half = strokeWidth(text, w, gap) / 2;
  c.d.fit("lettering", k(u), () => c.m().facets(mat, strokeText(text, -half, y, h, w, gap, false, h * 0.17).map(([a, b]): Vec3 => sidePoint(c.frame, sd, k(u) + sd * a, b, proud)), [0, 0, sd]));
}

/** Draws both ends: the skin as part of the shell, then what stands on it. */
function drawEnds(c: CityCtx, front: BusFace, rear: BusFace, fit: Record<"front" | "rear", (m: MeshBuilder, n: CabNose) => void>): void {
  for (const e of [1, -1] as const) {
    const name = e > 0 ? "front" : "rear";
    const f = e > 0 ? front : rear;
    c.d.fit(name, e > 0 ? c.nose : c.tail, () => {
      let skin: CabNose | undefined;
      c.m().scope("shell", () => drawBusFace(c, { ...f, face: { ...f.face, fittings: (_, n) => { skin = n; } } }, e));
      fit[name](c.m(), skin!);
    });
  }
}

/** A roof unit with sloping ends over u0..u1, noted for the distant model. */
function pod(c: CityCtx, k: Along, group: string, mat: string, u: readonly [number, number], half: number, base: number, top: number, slope: readonly [number, number]): void {
  c.d.roofItem(k(u[1] - slope[1] / 2), k(u[0] + slope[0] / 2), -half, half, base, top, mat);
  c.d.fit(group, k((u[0] + u[1]) / 2), () => {
    const p = (h: number): Array<[number, number]> => [[k(u[1]), base], [k(u[0]), base], [k(u[0] + slope[0]), h], [k(u[1] - slope[1]), h]];
    // the middle at full height, the flanks lower: a rounded back
    c.m().sweep(mat, "z", p(top), -half * 0.72, p(top), half * 0.72);
    for (const s of [-1, 1]) {
      const [a, b] = s > 0 ? [half * 0.71, half] : [-half, -half * 0.71];
      const low = p(base + (top - base) * 0.55);
      if (s > 0) c.m().sweep(mat, "z", p(top - 0.004), a, low, b);
      else c.m().sweep(mat, "z", low, a, p(top - 0.004), b);
    }
  });
}

/** A mirror hanging ahead of the windscreen's corner on side `sd`: its arm from the roof's edge, the head, a wide-angle one under it. */
function hangingMirror(c: CityCtx, sd: number, o: { arm: number; top: number; h: number; back: string; small: boolean; loop?: boolean; w?: number }): void {
  c.d.fit("mirrors", c.nose, () => {
    const m = c.m();
    const z = (a: number, b: number): [number, number] => (sd > 0 ? [a, b] : [-b, -a]);
    const x = c.nose;
    const inner = 1.343 - (o.w ?? 0.218);
    m.scope(sd > 0 ? "right" : "left", () => {
      block(m, "black", x - 0.42, x + 0.06, o.arm - 0.022, o.arm + 0.022, ...z(1.19, 1.235));
      block(m, "black", x + 0.02, x + 0.06, o.top - 0.02, o.arm + 0.018, ...z(1.195, 1.23));
      if (o.loop) block(m, "black", x - 0.3, x + 0.03, o.arm - 0.2, o.arm - 0.165, ...z(1.195, 1.23));
      block(m, o.back, x - 0.01, x + 0.1, o.top - o.h, o.top, ...z(inner, 1.343));
      block(m, "glass", x - 0.024, x + 0.01, o.top - o.h + 0.03, o.top - 0.03, ...z(inner + 0.02, 1.325));
      if (o.small) {
        block(m, "black", x + 0.03, x + 0.06, o.top - o.h - 0.07, o.top - o.h + 0.01, ...z(1.215, 1.245));
        block(m, "black", x, x + 0.09, o.top - o.h - 0.23, o.top - o.h - 0.05, ...z(1.15, 1.325));
      }
    });
  });
}

/** Straight between points [|u|, y]. Edges that turn on the face's own columns cost no triangles. */
const along = (pts: readonly Pt[], u: number): number => {
  const a = Math.abs(u);
  const i = Math.min(pts.length - 2, Math.max(0, pts.findIndex(([x]) => x >= a) - 1));
  const [p, q] = [pts[i]!, pts[i + 1]!];
  return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]);
};

const side = (n: NoseLayer["name"], mat: string, y: readonly [number, number], inside: NoseLayer["inside"]): NoseLayer => ({ mat, ...(n ? { name: n } : {}), where: { y }, inside: (q) => q.y >= y[0] && q.y <= y[1] && inside(q) });

// --- the Citaro ----------------------------------------------------------------------

export type CitaroLivery = "teal" | "blue";

/** `teal`: Arriva's cream and aquamarine at Groningen; `blue`: SuedbadenBus's dark blue. */
export const CITARO_LIVERY: Record<CitaroLivery, Record<string, string>> = {
  teal: { ...BUS_FACE_LIVERY, star: "#83898e", body: "#efe7d8", skirt: "#2a8a9f", band: "#1a1d20", stripe: "#f0cf35", seam: "#b9b1a1", pod: "#e6dece", lens: "#a8b1b5", signText: "#c9e04a", ink: "#24282c", slat: "#878d91", white: "#f4f4f1" },
  blue: { ...BUS_FACE_LIVERY, star: "#c3c8cc", body: "#26418f", skirt: "#223b84", band: "#11161d", seam: "#182b63", pod: "#3a5aa8", lens: "#d5dadc", signText: "#c9e04a", ink: "#f4f4f1", slat: "#4a4e55", white: "#f4f4f1", mirror: "#8d9195", logoRed: "#d5282c", logoYellow: "#efb52a" },
};

/** The body's lines: the floor, the bumper's top, the windows' sill, the glass band's top. */
export const CITARO = { floor: 0.27, bumper: 0.545, sill: 1.3, band: 2.7, eave: 2.72, crown: 2.869, dip: 0.98 } as const;
/** Arriva's yellow line. */
export const LINE = [0.4, 0.44] as const;
export const CITARO_JOIN: Record<"front" | "rear", Array<[number, number]>> = {
  front: [[0.27, 0.42], [2.72, 0.42], [2.8, 0.5], [2.869, 0.85]],
  rear: [[0.27, 0.35], [2.72, 0.35], [2.8, 0.43], [2.869, 0.8]],
};

/** The bumper's height, Arriva's with a yellow line round it. */
const bumperBands = (teal: boolean): Array<readonly [number, number, string]> => (teal
  ? [[CITARO.floor, LINE[0], "skirt"], [LINE[0], LINE[1], "stripe"], [LINE[1], CITARO.bumper, "skirt"]]
  : [[CITARO.floor, CITARO.bumper, "skirt"]]);

const citaroFront = (teal: boolean): BusFace => ({
  bands: [...bumperBands(teal), [CITARO.bumper, 2.8, "body"]], roof: "body",
  face: {
    dJoin: 0.85, joinBack: CITARO_JOIN.front, dSide: 0.4,
    profile: [[0.27, 0.05], [0.33, 0.012], [0.4, 0], [0.545, 0], [0.56, 0.012], [1.05, 0.025], [2.4, 0.105], [2.72, 0.135], [2.8, 0.15], [2.842, 0.23], [2.869, 0.7]],
    corner: [[0.27, 0.24], [2.72, 0.24], [2.869, 0.3]], cornerDepth: [[0.27, 0.28], [1.05, 0.28], [2.4, 0.2], [2.72, 0.17], [2.869, 0.08]],
    bulge: 0.07, cols: [2, 4, 1, 1], tolerance: 0.035, roofFrom: 2.8,
    rows: [0.4, ...(teal ? [0.44] : []), 0.545, 1.05, 2.4],
    panes: [],
    layers: [
      // the windscreen's black mask: its foot dips under each wiper, its top corners are cut off
      side("mask", "band", [0.9, 2.77], (q) => Math.abs(q.u) <= 1.25 && q.y >= along([[0, 1.065], [0.5, 1.06], [1, 0.985], [1.25, 1.09]], q.u) && q.y <= along([[0, 2.77], [1, 2.77], [1.25, 2.4]], q.u)),
      side("windscreen", "glass", [1.0, 2.375], (q) => Math.abs(q.u) <= 1.25 && q.y >= along([[0, 1.115], [1, 1.11], [1.25, 1.14]], q.u)),
      side("sign", "sign", [2.43, 2.735], (q) => Math.abs(q.u) <= 1),
      // the side glass starts right behind the painted post, its front edge leaning back at the top
      side("side glass", "band", [CITARO.dip, CITARO.band], (q) => Math.abs(q.u) >= 1.75 && q.y <= along([[1.75, 2.35], [2, CITARO.band], [4, CITARO.band]], q.u)),
      side("quarter light", "glass", [1.06, 2.34], (q) => Math.abs(q.u) >= 2),
    ],
  },
});

function citaroFrontFittings(m: MeshBuilder, n: CabNose, teal: boolean): void {
  m.scope("display", () => {
    letter(m, n, "signText", teal ? "8" : "7302", teal ? -0.72 : -0.73, teal ? 2.485 : 2.51, teal ? 0.19 : 0.13, 0.006, true);
    letter(m, n, "signText", teal ? "HOOGKERK" : "SCHOPFHEIM", teal ? 0.25 : 0.24, teal ? 2.485 : 2.51, teal ? 0.19 : 0.14, 0.006, true);
  });
  m.scope("panel", () => {
    // the lid's edges run in from the windscreen's corners to the bumper
    for (const f of [(p: Pt[]) => p, flip]) seam(m, n, f([[-1.0, 1.04], [-0.86, 0.84], [-0.72, 0.66], [-0.6, 0.55]]), 0.012);
    for (const [y, w] of [[0.765, 0.79], [0.715, 0.74], [0.665, 0.69]] as const) for (const s of [-1, 1]) bar(m, n, "seam", s < 0 ? [-w, -0.16] : [0.16, w], [y, y + 0.009], 0.003);
    // the filler's flap on the door side
    const [a, b, y0, y1] = [-1.22, -1.05, 0.79, 0.95];
    bar(m, n, "seam", [a, b], [y0, y1], 0.003);
    bar(m, n, "body", [a + 0.009, b - 0.009], [y0 + 0.009, y1 - 0.009], 0.006);
  });
  star(m, n, 0, 0.675, 0.135, "body");
  if (teal) n.plate("star", 0, 1.0, disc(0.034, 10), 0.01, 0.04);
  letter(m, n, "black", "CITARO", 0.66, 0.79, 0.055, 0.005);
  m.scope("operator", () => {
    if (teal) {
      n.plate("ink", -0.26, 0.885, disc(0.088, 14), 0.008, 0.03);
      n.plate("body", -0.255, 0.885, disc(0.07, 14), 0.012, 0.03);
      n.plate("ink", -0.25, 0.885, [[-0.045, -0.04], [-0.02, -0.05], [0.045, 0.035], [0.02, 0.05]], 0.016, 0.03);
      letter(m, n, "ink", "ARRIVA", 0.1, 0.845, 0.082, 0.006, true);
    } else {
      letter(m, n, "white", "SBG", -0.05, 0.865, 0.135, 0.006, true);
      for (const [mat, l] of [["logoRed", 0.225], ["logoYellow", 0.31]] as const) n.plate(mat, l, 0.94, mat === "logoRed" ? [[-0.05, -0.09], [0.02, -0.09], [0.05, 0.09], [-0.02, 0.09]] : [[-0.035, -0.09], [0.005, -0.09], [0.035, 0.09], [-0.005, 0.09]], 0.012, 0.04);
    }
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "left lamps" : "right lamps", () => {
    const f = (p: Pt[]): Pt[] => (s > 0 ? p : flip(p));
    // one clear glass, drawn out to a point toward the middle
    lay(m, n, "lens", f([[0.7, 0.55], [1.24, 0.55], [1.24, 0.725], [0.94, 0.72], [0.87, 0.69]]), 0.006);
    n.plate("lampHead", s * 0.965, 0.632, disc(0.066, 12), 0.018, 0.05);
    n.plate("lampAmber", s * 1.12, 0.635, disc(0.05, 10), 0.016, 0.05);
    // the fog lamp in the bumper, the bumper's joint
    bar(m, n, "black", s > 0 ? [0.92, 1.12] : [-1.12, -0.92], [0.372, 0.468], 0.006);
    bar(m, n, "lampHead", s > 0 ? [0.94, 1.1] : [-1.1, -0.94], [0.387, 0.453], 0.012);
    seam(m, n, [[s * 0.58, 0.29], [s * 0.58, 0.54]]);
    n.plate("marker", s * 0.93, 2.795, box(0.11, 0.025), 0.012, 0.05);
  });
  n.plate(teal ? "plateYellow" : "plate", 0, 0.395, box(0.52, 0.115), 0.022, 0.05);
  wipers(m, n, [
    [[-0.92, 1.03], [-0.35, 1.1]], [[-0.35, 1.1], [0.3, 1.12]],
    [[0.9, 1.03], [0.38, 1.2]], [[-0.42, 1.24], [0.12, 1.235]], [[0.12, 1.235], [0.62, 1.2]],
  ]);
}

const citaroRear = (teal: boolean): BusFace => ({
  bands: [...bumperBands(teal), [CITARO.bumper, 1.72, teal ? "skirt" : "body"], [1.72, 2.8, "body"]], roof: "body",
  face: {
    dJoin: 0.8, joinBack: CITARO_JOIN.rear, dSide: 0.3,
    profile: [[0.27, 0.06], [0.33, 0.012], [0.4, 0], [0.7, 0.002], [1.645, 0.02], [2.72, 0.09], [2.8, 0.11], [2.842, 0.19], [2.869, 0.65]],
    corner: [[0.27, 0.2], [2.72, 0.2], [2.869, 0.26]], cornerDepth: [[0.27, 0.2], [1.62, 0.2], [2.72, 0.18], [2.869, 0.08]],
    bulge: 0.025, cols: [2, 4, 1, 1], tolerance: 0.03, roofFrom: 2.8,
    rows: [0.4, ...(teal ? [0.44, 0.545] : []), 1.645],
    panes: [],
    layers: [
      side("window", "band", [1.645, 2.765], (q) => Math.abs(q.u) <= 1),
      side("window", "glassDark", [1.7, 2.75], (q) => Math.abs(q.u) <= 1),
      // the kerb side's glass keeps its sill to the corner, the other side's is cut off aslant
      side("kerb side glass", "band", [CITARO.sill, CITARO.band], (q) => q.u >= 2),
      side("road side glass", "band", [1.72, CITARO.band], (q) => q.u <= -2),
    ],
  },
});

function citaroRearFittings(m: MeshBuilder, n: CabNose, teal: boolean): void {
  m.scope("rear route display", () => {
    bar(m, n, "sign", [0.02, 0.42], [2.48, 2.7], 0.004);
    letter(m, n, "signText", teal ? "8" : "7302", 0.22, 2.52, teal ? 0.14 : 0.1, 0.009, true);
  });
  letter(m, n, "white", "CITARO", -0.72, 1.725, 0.055, 0.002);
  letter(m, n, "white", "MERCEDES-BENZ", 0.68, 1.725, 0.045, 0.002);
  m.scope("flap", () => {
    for (const s of [-1, 1]) seam(m, n, [[s * 1.03, 0.29], [s * 1.03, 1.63]]);
    seam(m, n, [[-1.02, 0.712], [1.02, 0.712]], 0.016);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right lamps" : "left lamps", () => {
    // on the corner: amber over red, the outer edge rounded off
    const [a, b] = [1.08, 1.68];
    const f = (p: Pt[]): Pt[] => (s > 0 ? p : flip(p));
    patch(m, n, "black", f([[a - 0.03, 1.025], [b - 0.1, 1.025], [b + 0.04, 1.09], [b + 0.04, 1.33], [b - 0.1, 1.415], [a - 0.03, 1.415]]), 0.004);
    patch(m, n, "lampAmber", f([[a, 1.225], [b, 1.225], [b, 1.315], [b - 0.12, 1.4], [a, 1.4]]), 0.014);
    patch(m, n, "lampRed", f([[a, 1.04], [b - 0.12, 1.04], [b, 1.105], [b, 1.215], [a, 1.215]]), 0.014);
    n.plate("reflector", s * 1.09, 0.52, box(0.035, 0.13), 0.012, 0.05);
    bar(m, n, "reflector", s > 0 ? [0.8, 0.92] : [-0.92, -0.8], [2.6, 2.7], 0.005);
  });
  bar(m, n, "reflector", [-0.94, -0.81], [0.47, 0.61], 0.01);
  bar(m, n, "lampHead", [0.85, 0.95], [0.46, 0.62], 0.01);
  n.plate("frame", 0, 0.505, box(0.62, 0.17), 0.006, 0.04);
  n.plate(teal ? "plateYellow" : "plate", 0, 0.5, box(0.52, 0.115), 0.014, 0.03);
}

const CITARO_PANE: PaneStyle = { glass: [1.345, 2.39], inset: 0.03 };
type Panes = ReadonlyArray<readonly [number, number, "h"?]>;
/** The side panes, "h" with a hopper over them. */
const CITARO_PANES: { left: Panes; right: Panes } = {
  left: [[1.92, 3.56, "h"], [3.6, 4.98], [5.02, 6.12], [6.16, 7.54], [7.58, 9.26, "h"], [9.3, 10.86]],
  right: [[2.12, 3.52, "h"], [3.56, 4.94], [4.98, 6.36, "h"], [7.9, 9.26, "h"], [9.3, 10.34], [10.38, 11.54, "h"]],
};

/** Everything of a Citaro but its shell, doors and wheels: called by cityBuses.ts. */
export function citaroDetails(c: CityCtx, livery: CitaroLivery): void {
  const teal = livery === "teal";
  const k: Along = (u) => c.nose - u;
  const C = CITARO;
  c.d.glaze(1, -1.1, 1.1, 1.05, 2.75);
  c.d.glaze(-1, -1.0, 1.0, 1.66, 2.75);
  if (teal) c.d.endPaint(-1, C.floor, 1.64, "skirt");
  drawEnds(c, citaroFront(teal), citaroRear(teal), { front: (m, n) => citaroFrontFittings(m, n, teal), rear: (m, n) => citaroRearFittings(m, n, teal) });

  for (const sd of [-1, 1]) {
    for (const [a, b, h] of sd > 0 ? CITARO_PANES.right : CITARO_PANES.left) {
      c.d.pane(sd, k(b), k(a), CITARO_PANE);
      if (!h) continue;
      strip(c, k, "hoppers", "slat", sd, [a + 0.034, b - 0.034], [2.1, 2.13], 0.03);
    }
    // the joints of the glass over the windows
    for (const u of sd > 0 ? [3.54, 4.96, 9.28] : [1.9, 5.0, 9.28]) strip(c, k, "glass joints", "slat", sd, [u - 0.006, u + 0.006], [2.42, C.band - 0.005], 0.006);
    if (teal) {
      // the aquamarine rises behind the front wheel, and again behind the rear one to the windows' sill
      const sweep = (pts: readonly Pt[], foot: number): void => { for (let i = 0; i + 1 < pts.length; i++) sideShape(c, k, "sweep", "skirt", sd, [[pts[i]![0], foot], [pts[i + 1]![0], foot], pts[i + 1]!, pts[i]!], 0.006); };
      sweep([[3.42, 0.6], [3.85, 0.71], [4.25, 0.91], [4.5, 1.0]], 0.54);
      sweep([[9.3, 1.02], [9.85, 1.12], [10.2, C.sill]], 0.995);
      c.d.sideShape(sd, "skirt", [[k(3.5), 0.54], [k(4.5), 0.54], [k(4.5), 1.0]]);
    }
    strip(c, k, "side lamps", "marker", sd, [2.06, 2.12], [0.9, 0.955], 0.016);
    strip(c, k, "panel joints", "seam", sd, [3.38, 3.392], [0.3, C.sill - 0.01], 0.004);
  }
  // the road side: the driver's window drops to the front, the band ends aslant at the tail
  sideShape(c, k, "driver's window", "band", -1, [[0.414, C.dip], [0.9, C.dip], [1.2, C.sill], [1.2, C.sill + 0.03], [0.414, C.sill + 0.03]], 0.006, true);
  sideShape(c, k, "driver's window", "glass", -1, [[0.424, 1.06], [0.89, 1.06], [1.08, 1.27], [1.08, 2.34], [0.424, 2.34]], 0.014);
  c.d.pane(-1, k(1.8), k(1.12), CITARO_PANE);
  strip(c, k, "driver's window", "slat", -1, [1.155, 1.765], [1.97, 1.995], 0.03);
  sideShape(c, k, "rear glass", "band", -1, [[10.9, C.sill], [11.606, 1.72], [11.606, C.band], [10.9, C.band]], 0.006, true);
  sideShape(c, k, "rear glass", "band", 1, [[10.9, C.sill], [11.606, C.sill], [11.606, C.band], [10.9, C.band]], 0.006, true);
  // the kerb side's quarter light ahead of the door
  sideShape(c, k, "quarter light", "band", 1, [[0.414, C.dip], [0.62, C.dip], [0.62, C.sill + 0.03], [0.414, C.sill + 0.03]], 0.006);
  sideShape(c, k, "quarter light", "glass", 1, [[0.424, 1.06], [0.6, 1.06], [0.6, 2.34], [0.424, 2.34]], 0.014);
  // the engine: louvres in the glass band's rear corner and low behind the wheel, the big grille on the kerb side
  for (let i = 0; i < 6; i++) strip(c, k, "engine louvres", "slat", -1, [11.06, 11.5], [2.33 + i * 0.055, 2.352 + i * 0.055], 0.012);
  for (let i = 0; i < 4; i++) strip(c, k, "engine louvres", "grille", -1, [9.45, 10.05], [0.72 + i * 0.04, 0.742 + i * 0.04], 0.01);
  strip(c, k, "engine grille", "grille", 1, [10.38, 11.52], [0.34, 1.2], 0.01);
  for (let i = 0; i < 11; i++) strip(c, k, "engine grille", "slat", 1, [10.42, 11.48], [0.375 + i * 0.074, 0.41 + i * 0.074], 0.022);
  for (const u of [9.32, 10.32]) strip(c, k, "panel joints", "seam", -1, [u - 0.006, u + 0.006], [0.3, 0.99], 0.005);
  // the route beside the front door
  strip(c, k, "side route display", "sign", 1, [2.3, 3.25], [2.44, 2.66], 0.012);
  sideText(c, k, "signText", teal ? "8 HOOGKERK" : "7302 SCHOPFHEIM", 1, 2.775, 2.52, teal ? 0.1 : 0.075, 0.017);
  if (teal) sideText(c, k, "white", "531", -1, 0.66, 1.0, 0.045, 0.012);
  else {
    sideText(c, k, "white", "SBG", 1, 2.3, 1.1, 0.1, 0.004);
    sideText(c, k, "white", "SBG", -1, 1.95, 1.08, 0.12, 0.004);
  }

  const base = C.crown - 0.07;
  if (teal) {
    // low hatches, the aerial's fin
    pod(c, k, "roof hatches", "pod", [3.6, 4.6], 0.42, base, 2.93, [0.05, 0.05]);
    pod(c, k, "roof hatches", "pod", [7.5, 8.7], 0.5, base, 2.96, [0.1, 0.1]);
    c.d.fit("aerial", k(1.0), () => c.m().sweep("pod", "z", [[k(1.12), base], [k(0.92), base], [k(1.0), 2.96], [k(1.05), 2.96]], -0.32, [[k(1.12), base], [k(0.92), base], [k(1.0), 2.96], [k(1.05), 2.96]], -0.24));
  } else {
    // the air conditioning under its long cover, a hatch behind it
    pod(c, k, "roof", "pod", [1.7, 5.4], 0.95, base, 3.1, [0.75, 0.75]);
    pod(c, k, "roof hatches", "pod", [7.6, 8.5], 0.42, base, 2.93, [0.05, 0.05]);
  }
  hangingMirror(c, 1, { arm: 2.5, top: 2.32, h: teal ? 0.4 : 0.5, back: teal ? "black" : "mirror", small: teal });
  hangingMirror(c, -1, { arm: 2.36, top: 2.3, h: 0.45, w: 0.15, back: teal ? "body" : "mirror", small: false });
}

// --- the O 345 G -----------------------------------------------------------------------

/** MPK Lodz: yellow, the bumpers, skirt and roof edge red. */
export const O345_LIVERY = { ...BUS_FACE_LIVERY, star: "#83868a", body: "#f0b729", skirt: "#b81a2a", rub: "#3a3b3e", band: "#1d2023", seam: "#a87a14", red2: "#7e0f1b", pod: "#e6c274", lens: "#d2d6d8", vent: "#b9bcbe", signText: "#ff9a34", ink: "#1f2225", bellows: "#7b7e82" };
export const O345 = { floor: 0.32, bumper: 0.8, sill: 1.6, band: 2.7, eave: 2.86, crown: 2.994, edge: [2.76, 2.9] } as const;
export const O345_JOIN: Record<"front" | "rear", Array<[number, number]>> = {
  front: [[0.32, 0.44], [2.86, 0.44], [2.93, 0.54], [2.994, 0.95]],
  rear: [[0.32, 0.36], [2.86, 0.36], [2.93, 0.45], [2.994, 0.85]],
};

const O345_FRONT: BusFace = {
  bands: [[O345.floor, O345.bumper, "skirt"], [O345.bumper, 2.93, "body"]], roof: "body",
  face: {
    dJoin: 0.95, joinBack: O345_JOIN.front, dSide: 0.42,
    profile: [[0.32, 0.05], [0.38, 0.01], [0.45, 0], [0.8, 0], [1.15, 0.012], [1.17, 0.0], [1.26, 0.0], [1.28, 0.03], [2.5, 0.09], [2.86, 0.12], [2.93, 0.15], [2.968, 0.24], [2.994, 0.8]],
    corner: [[0.32, 0.32], [2.86, 0.32], [2.994, 0.36]], cornerDepth: [[0.32, 0.3], [1.3, 0.3], [2.5, 0.25], [2.86, 0.22], [2.994, 0.1]],
    bulge: 0.09, cols: [4, 4, 1, 1], tolerance: 0.03, roofFrom: 2.93,
    rows: [0.45, 0.8, 1.16, 1.27, 1.9, 2.5],
    panes: [],
    layers: [
      // the yellow panel hangs into the bumper between the lamps, its foot bowed
      side("panel foot", "body", [0.6, O345.bumper + 0.01], (q) => q.y >= along([[0, 0.635], [0.5, 0.645], [0.75, 0.665]], q.u) && Math.abs(q.u) <= 0.75),
      // one black mask round the corners, its upper corners rounded; the glass in it down to the ledge
      side("mask", "band", [1.16, 2.88], (q) => Math.abs(q.u) <= 1.75 && q.y <= along([[0, 2.88], [1.25, 2.88], [1.5, 2.82], [1.75, 2.6]], q.u)),
      side("windscreen", "glass", [1.285, 2.44], (q) => Math.abs(q.u) <= 1.75),
      side("side glass", "band", [1.2, O345.band], (q) => q.u >= 2),
      side("quarter light", "glass", [1.36, 2.63], (q) => q.u >= 2),
      side("door post", "band", [0.4, O345.band], (q) => q.u <= -3),
    ],
  },
};

function o345FrontFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("display", () => {
    bar(m, n, "sign", [-0.78, 0.8], [2.5, 2.8], 0.004);
    letter(m, n, "signText", "52", -0.55, 2.565, 0.17, 0.009, true);
    letter(m, n, "signText", "KOMORNIKI", 0.22, 2.565, 0.16, 0.009, true);
  });
  m.scope("ledge", () => patch(m, n, "rubber", [[-1.84, 1.245], [1.84, 1.245], [1.84, 1.285], [-1.84, 1.285]], 0.022));
  star(m, n, 0, 0.89, 0.112, "body");
  namePlate(m, n, "CONECTO", 0.52, 0.745, 0.42, 0.055);
  letter(m, n, "ink", "2673", -0.86, 0.94, 0.12, 0.005);
  for (const s of [-1, 1]) m.scope(s > 0 ? "left lamps" : "right lamps", () => {
    const f = (p: Pt[]): Pt[] => (s > 0 ? p : flip(p));
    const lamp = (g: number): Pt[] => f([[0.725 - g, 0.655 - g], [1.1 + g, 0.655 - g], [1.1 + g, 0.795 + g], [0.8 - g, 0.795 + g], [0.745 - g, 0.765 + g]]);
    lay(m, n, "lens", lamp(0.004), 0.006);
    for (const [l, r, mat] of [[0.79, 0.047, "lampHead"], [0.91, 0.054, "lampHead"], [1.035, 0.036, "lampAmber"]] as const) n.plate(mat, s * l, 0.722, disc(r, 10), 0.02, 0.05);
    n.plate("black", s * 0.9, 0.485, disc(0.062, 12), 0.012, 0.04);
    n.plate("lampHead", s * 0.9, 0.485, disc(0.046, 10), 0.018, 0.02);
    // the bumper is in three pieces
    seam(m, n, [[s * 0.71, 0.34], [s * 0.71, 0.64]], 0.012, "red2");
    n.plate("marker", s * 0.88, 2.935, box(0.13, 0.03), 0.02, 0.06);
  });
  n.plate("plate", 0, 0.42, box(0.52, 0.115), 0.016, 0.05);
  wipers(m, n, [
    [[-0.95, 1.2], [-0.4, 1.4]], [[-0.4, 1.4], [0.02, 1.42]], [[0.02, 1.42], [0.5, 1.4]],
    [[0.72, 1.2], [0.25, 1.44]], [[0.25, 1.44], [-0.3, 1.475]], [[-0.3, 1.475], [-0.75, 1.46]],
  ]);
}

const O345_REAR: BusFace = {
  bands: [[O345.floor, O345.bumper, "skirt"], [O345.bumper, 2.93, "body"]], roof: "body",
  face: {
    dJoin: 0.85, joinBack: O345_JOIN.rear, dSide: 0.3,
    profile: [[0.32, 0.05], [0.38, 0.01], [0.45, 0], [0.79, 0], [0.81, 0.012], [1.8, 0.02], [2.86, 0.09], [2.93, 0.12], [2.968, 0.2], [2.994, 0.7]],
    corner: [[0.32, 0.18], [2.86, 0.18], [2.994, 0.24]], cornerDepth: [[0.32, 0.18], [2.86, 0.17], [2.994, 0.08]],
    bulge: 0.03, cols: [2, 4, 1, 1], tolerance: 0.03, roofFrom: 2.93,
    rows: [0.45, 0.8, 1.8, 2.4],
    panes: [
      { lat: [-1.1, 1.1], y: [1.8, 2.885], r: 0.09 },
    ],
  },
};

function o345RearFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("rear route display", () => {
    bar(m, n, "sign", [0.3, 0.74], [2.58, 2.8], 0.004);
    letter(m, n, "signText", "52", 0.52, 2.62, 0.14, 0.009, true);
  });
  star(m, n, 0, 1.18, 0.09, "body");
  m.scope("engine flap", () => {
    for (const s of [-1, 1]) seam(m, n, [[s * 0.98, 0.83], [s * 0.98, 1.66]]);
    seam(m, n, [[-0.98, 1.66], [0, 1.66], [0.98, 1.66]]);
    n.plate("frame", 0, 0.94, box(0.19, 0.11), 0.01, 0.04);
    n.plate("grille", 0, 0.945, box(0.15, 0.06), 0.014, 0.02);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right lamps" : "left lamps", () => {
    // tall blocks round the corners: amber, red, red, white
    const f = (p: Pt[]): Pt[] => (s > 0 ? p : flip(p));
    const [a, b] = [1.03, 1.72];
    patch(m, n, "black", f([[a - 0.05, 0.83], [b + 0.04, 0.83], [b + 0.04, 1.455], [a - 0.05, 1.455]]), 0.004);
    (["lampHead", "lampRed", "lampRed", "lampAmber"] as const).forEach((mat, i) => patch(m, n, mat, f(rounded([a, b], [0.845 + i * 0.151, 0.985 + i * 0.151], 0.03, 0.012, 1)), 0.014));
    n.plate("reflector", s * 0.92, 0.58, box(0.1, 0.05), 0.012, 0.04);
    bar(m, n, "reflector", s > 0 ? [0.84, 1.0] : [-1.0, -0.84], [2.77, 2.82], 0.006);
  });
  bar(m, n, "lampRed", [-0.8, -0.69], [0.5, 0.64], 0.012);
  n.plate("plate", 0, 0.62, box(0.52, 0.115), 0.022, 0.05);
}

const O345_PANE: PaneStyle = { glass: [1.655, 2.655], inset: 0.035, round: 0.07 };
const O345_PANES: { left: Panes; right: Panes } = {
  left: [[2.02, 3.48, "h"], [3.5, 4.94, "h"], [4.96, 6.4, "h"], [6.42, 7.86, "h"], [7.88, 9.6, "h"], [11.42, 12.74, "h"], [12.76, 14.08, "h"], [14.1, 15.42, "h"], [15.44, 16.76, "h"]],
  right: [[1.98, 3.42], [3.44, 5.06, "h"], [6.56, 8.0, "h"], [8.02, 9.6, "h"], [12.98, 14.2, "h"], [14.22, 15.5, "h"], [17.0, 17.56]],
};

/** Everything of the O 345 G but its shell, doors, wheels and joint: called by cityBuses.ts. */
export function o345Details(c: CityCtx): void {
  const k: Along = (u) => c.nose - u;
  const O = O345;
  c.d.glaze(1, -1.15, 1.15, 1.15, 2.86);
  c.d.glaze(-1, -1.06, 1.06, 1.83, 2.86);
  c.d.endPaint(1, O.floor, 0.72, "skirt");
  drawEnds(c, O345_FRONT, O345_REAR, { front: o345FrontFittings, rear: o345RearFittings });

  for (const sd of [-1, 1]) {
    for (const [a, b, h] of sd > 0 ? O345_PANES.right : O345_PANES.left) {
      c.d.pane(sd, k(b), k(a), O345_PANE);
      if (!h) continue;
      // two sliding panes over a fixed one
      strip(c, k, "sliders", "rub", sd, [a + 0.045, b - 0.045], [2.25, 2.285], 0.03);
      const mid = (a + b) / 2;
      strip(c, k, "sliders", "rub", sd, [mid - 0.014, mid + 0.014], [2.287, 2.64], 0.028);
    }
    strip(c, k, "side lamps", "marker", sd, [1.86, 1.94], [1.1, 1.14], 0.018);
  }
  // the driver's window: the band drops to the front in one slope
  sideShape(c, k, "driver's window", "band", -1, [[0.438, 1.26], [1.94, O.sill], [1.94, O.sill + 0.02], [0.438, O.sill + 0.02]], 0.006, true);
  sideShape(c, k, "driver's window", "glass", -1, [[0.448, 1.34], [1.82, 1.645], [1.82, 1.94], [0.448, 1.94]], 0.018);
  sideShape(c, k, "driver's window", "glass", -1, [[0.448, 1.975], [1.82, 1.975], [1.82, 2.63], [0.448, 2.63]], 0.018);
  strip(c, k, "driver's window", "band", -1, [1.1, 1.13], [1.98, 2.62], 0.026);
  // the last window of the road side, its lower corner cut off
  sideShape(c, k, "rear glass", "band", -1, [[16.78, O.sill], [17.1, O.sill], [17.56, 1.86], [17.56, O.band], [16.78, O.band]], 0.006, true);
  sideShape(c, k, "rear glass", "glass", -1, [[16.82, 1.655], [17.07, 1.655], [17.5, 1.9], [17.5, 2.655], [16.82, 2.655]], 0.018);
  // the glass band goes on behind the last door
  sideShape(c, k, "rear glass", "band", 1, [[16.925, O.sill], [17.578, O.sill], [17.578, 2.24], [16.925, 2.24]], 0.006, true);
  sideText(c, k, "ink", "2673", -1, 1.35, 1.05, 0.14, 0.004);
  sideText(c, k, "ink", "MPK-LODZ", -1, 4.2, 1.42, 0.09, 0.004);
  // the engine: a tall grille behind the last door, small louvres opposite
  strip(c, k, "engine grille", "grille", 1, [17.04, 17.54], [0.42, 1.36], 0.01);
  for (let i = 0; i < 11; i++) strip(c, k, "engine grille", "band", 1, [17.07, 17.51], [0.455 + i * 0.08, 0.49 + i * 0.08], 0.02);
  for (let i = 0; i < 4; i++) strip(c, k, "engine louvres", "grille", -1, [16.2, 16.6], [0.5 + i * 0.05, 0.522 + i * 0.05], 0.01);
  strip(c, k, "side route display", "sign", 1, [2.1, 3.3], [2.36, 2.62], 0.034);
  sideText(c, k, "signText", "52 KOMORNIKI", 1, 2.7, 2.44, 0.1, 0.039);

  // round roof vents, the hump over the engine on the road side
  const base = O.crown - 0.05;
  for (const u of [1.75, 6.9, 13.2]) {
    c.d.roofItem(k(u) - 0.3, k(u) + 0.3, -0.3, 0.3, base, 3.1, "vent");
    c.d.fit("roof vents", k(u), () => {
      const ring = (r: number): Array<[number, number]> => disc(r, 12).map(([a, b]): [number, number] => [k(u) + a, -b]);
      c.m().prism("vent", ring(0.24), base, 3.04);
      c.m().prism("vent", ring(0.33), 3.035, 3.075);
      c.m().cap("vent", ring(0.33), 3.035, false);
      c.m().prism("vent", ring(0.2), 3.07, 3.11);
    });
  }
  pod(c, k, "roof", "pod", [16.1, 17.3], 0.5, base, 3.17, [0.3, 0.3]);
  hangingMirror(c, 1, { arm: 2.62, top: 2.46, h: 0.52, w: 0.17, back: "black", small: false, loop: true });
  hangingMirror(c, -1, { arm: 2.6, top: 2.42, h: 0.5, w: 0.17, back: "black", small: false, loop: true });
}
