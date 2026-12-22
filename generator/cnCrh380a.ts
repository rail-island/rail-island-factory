// The CRH380A (CSR Sifang; assets/cr-crh380a/SOURCES.md): the bullet nose of cnCrh380aNose.ts on the
// series kit's cars (shinkansen.ts), its paint, windows and doors, pantograph fairings and skirts,
// measured with cameras fitted to seven photographs (docs/models/recognisable-trains.md, "cr-crh380a").
// Unit 2670's layout and livery: silver nose and roof strip, white sides, a black window band ending
// in a point over the leading bogie, a blue stripe under it sweeping down to its own point.
// Heights above the rail, d metres behind the tip.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { strokeText } from "./strokeFont.ts";
import { sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import { c, nose } from "./seriesHelpers.ts";
import { BAND_Y, BIRD_W, BODY, crhBird, drawCrh380aNose, hexie, JOIN, LEADING_BOGIE, ROOF_STRIP, STRIPE_Y, TIP, valance } from "./cnCrh380aNose.ts";

const NUMBER = "CRH380A-2670";
const { W, Y, S, C, lean: LEAN, B, A } = BODY;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const A380_FACE: SeriesCabFace = {
  dJoin: JOIN - TIP, dSide: JOIN - TIP, first: JOIN + 2.2, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN - TIP], [C, JOIN - TIP]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.75, y: [2.56, 3.2] },
  fittings: (m, n) => drawCrh380aNose(m, (d) => n.s.e * (n.s.xTip + TIP - d), NUMBER),
  // the distant model's nose: the bullet's tip, the bonnet, the canopy's rise and the roof
  lod: { profile: [[B, 0.8], [0.6, 0.1], [1.4, 0.1], [2.54, 3.8], [3.3, 6.0], [C, JOIN - TIP]], corner: [[B, 1.1], [0.6, 0.6], [1.4, 0.6], [2.54, 0.9], [C, 1.1]], cornerDepth: [[B, 3.0], [0.6, 3.4], [1.4, 3.8], [2.54, 3.6], [3.3, 2.6], [C, 0.02]], rows: [B, 0.6, 1.4, 2.54, 3.3, C] },
  lodBands: [[0, 0.6, "skirtG"], [0.6, 9, "silver"]],
};

export const CRH380A_LIVERY: ShinkansenLivery = {
  title: "CRH blue", number: NUMBER,
  palette: {
    white: c("#f1f2f0"), blue: c("#1a4fb4", 0.4), dark: c("#25292e", 0.3), silver: { color: "#adb3ba", metallic: 0.3, roughness: 0.4 }, roofG: c("#f1f2f0"), under: c("#80858a", 0.7), rubber: c("#8f969c", 0.6), diaphragm: c("#a9a9a4", 0.7), bellows: c("#c6c5be", 0.7),
    skirtG: c("#5d6165", 0.7), louvreG: c("#3f4347", 0.75), paneRim: c("#434a52", 0.4), seam: c("#6d747c", 0.5),
    glass: { color: "#2e3942", metallic: 0.3, roughness: 0.12, glass: true },
    cabMask: { color: "#1d2024", metallic: 0.3, roughness: 0.15, glass: true }, screenGlass: { color: "#6f828e", metallic: 0.4, roughness: 0.08, glass: true },
    lampCover: { color: "#d3d8dc", metallic: 0.3, roughness: 0.12, glass: true }, lampRim: c("#7d858c", 0.35), mark: c("#f4f5f5", 0.4), insulatorRed: c("#8e2a2c", 0.5),
  },
  // white, the blue stripe, a white gap and the dark window band
  bands: [[0, STRIPE_Y[0], "white"], [STRIPE_Y[0], STRIPE_Y[1], "blue"], [STRIPE_Y[1], BAND_Y[0], "white"], [BAND_Y[0], BAND_Y[1], "dark"], [BAND_Y[1], 9, "white"]],
  lodSides: [[0, A, "skirtG"], [A, STRIPE_Y[0], "white"], [STRIPE_Y[0], STRIPE_Y[1], "blue"], [STRIPE_Y[1], BAND_Y[0], "white"], [BAND_Y[0], BAND_Y[1], "dark"], [BAND_Y[1], 9, "white"]],
  roof: "silver", skirt: "skirtG",
};

/**
 * The pantograph's two fairings and its roof gear (photo-201604-pantograph-of-crh380a.jpg): a white
 * plate on each roof edge, 4.8 m at its foot and 2 m at its top, both ends raked, leaning in a
 * little, with pairs of drain slots along its foot; between them the red insulators and their line.
 */
function shields(m: MeshBuilder, x: number, C0: number): void {
  const [y0, y1] = [C0 - 0.42, C0 + 0.72];
  const z = (y: number) => 1.36 - 0.13 * ((y - y0) / (y1 - y0));
  for (const s of [1, -1]) {
    // the outline with its top corners rounded, from the foot's +X end
    const half: Pt[] = [[2.4, y0], [1.24, y1 - 0.13], [1.1, y1 - 0.03], [0.9, y1]];
    const pts = [...half, ...[...half].reverse().map(([a, y]): Pt => [-a, y])].map(([a, y]): Vec3 => [x + a, y, s * z(y)]);
    m.slab("roofG", pts, [0, 0, -s * 0.1]);
    for (let k = 0; k < 7; k++) for (const e of [-0.06, 0.06]) {
      const [xc, p, q] = [x - 1.8 + 0.6 * k + e, y0 + 0.13, y0 + 0.2];
      const at = (dx: number, y: number): Vec3 => [xc + dx, y, s * (z(y) + 0.004)];
      m.facets("black", [at(-0.03, p), at(0.03, p), at(0.03, q), at(-0.03, p), at(0.03, q), at(-0.03, q)], [0, 0, s]);
    }
  }
  // two red insulators ahead of the arm's frame, the line over them
  const base = C0 - 0.03;
  for (const [dx, zc] of [[1.95, 0.45], [1.95, -0.45], [2.5, 0]] as const) {
    m.rod("underframe", [x + dx, base, zc], [x + dx, base + 0.07, zc], 0.13, 6);
    for (let k = 0; k < 3; k++) m.rod("insulatorRed", [x + dx, base + 0.09 + 0.11 * k, zc], [x + dx, base + 0.15 + 0.11 * k, zc], 0.1, 6);
    m.rod("insulatorRed", [x + dx, base + 0.07, zc], [x + dx, base + 0.42, zc], 0.05, 5);
  }
  m.rod("insulatorRed", [x + 2.5, base + 0.44, 0], [x + 1.95, base + 0.44, 0.45], 0.025, 5);
  m.rod("insulatorRed", [x + 2.5, base + 0.44, 0], [x + 1.95, base + 0.44, -0.45], 0.025, 5);
}

/** The pantographs on cars 4 and 6 of eight, only the rear one raised (ja.wikipedia CRH380A); in a shorter train the rear one third from the end and the other two cars ahead of it. */
const panSlots = (n: number): Array<{ k: number; lowered?: boolean }> => {
  const rear = Math.max(1, n - 3), front = rear - 2;
  return front >= 1 ? [{ k: front, lowered: true }, { k: rear }] : [{ k: rear }];
};

/** The louvred panels in the skirts (d behind the tip on the end car, behind the body's end on an intermediate car). */
const END_LOUVRES: Pt[] = [[7.85, 9.1], [9.4, 10.6], [11.0, 12.2], [15.35, 17.1], [18.0, 19.2], [19.4, 20.8]];
const MID_LOUVRES: Pt[] = [[6.4, 7.6], [8.0, 9.4], [10.6, 11.8], [12.6, 14.0], [15.2, 16.4], [16.9, 18.1]];

/** The white shoulder on side s between the side's top and the silver strip along the roof: a skin over the roof arc's lower segments with its edges closed. */
function shoulder(m: MeshBuilder, X: (d: number) => number, s: number, L: number): void {
  const arc = Array.from({ length: BODY.arc + 1 }, (_, k): Pt => { const a = (k / BODY.arc) * (Math.PI / 2); return [W * LEAN * Math.cos(a), S + (C - S) * Math.sin(a)]; });
  const row: Pt[] = [];
  for (const [i, p] of arc.entries()) {
    if (p[0] >= ROOF_STRIP) { row.push(p); continue; }
    const q = arc[i - 1]!, k = (q[0] - ROOF_STRIP) / (q[0] - p[0]);
    row.push([ROOF_STRIP, q[1] + (p[1] - q[1]) * k]);
    break;
  }
  // each point `o` metres off the arc
  const off = (i: number, o: number): Pt => {
    const [p, q] = [row[Math.max(0, i - 1)]!, row[Math.min(row.length - 1, i + 1)]!], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [row[i]![0] + ((q[1] - p[1]) / l) * o, row[i]![1] - ((q[0] - p[0]) / l) * o];
  };
  const [d0, d1] = [0.002, L - 0.002];
  const P = (d: number, [z, y]: Pt): Vec3 => [X(d), y, s * z];
  const quad = (a: Vec3, b: Vec3, c1: Vec3, d: Vec3, n: Vec3) => m.facets("roofG", [a, b, c1, a, c1, d], n);
  const n = row.length - 1, OUT = 0.005, IN = -0.012;
  for (let i = 0; i < n; i++) {
    const [p, q] = [off(i, i ? OUT : 0), off(i + 1, OUT)];
    quad(P(d0, p), P(d0, q), P(d1, q), P(d1, p), [0, p[0] - q[0], s * (q[1] - p[1])]);
    for (const [d, e] of [[d0, 1], [d1, -1]] as const) quad(P(d, p), P(d, q), P(d, off(i + 1, IN)), P(d, off(i, IN)), [e * Math.sign(X(0) - X(1)), 0, 0]);
  }
  const [b0, b1] = [off(n, OUT), off(n, IN)];
  quad(P(d0, b0), P(d1, b0), P(d1, b1), P(d0, b1), [0, 1, -s]);
}

/** The skirts' louvres, the CRH mark and the train's name on the end car's sides. */
function sideFittings(m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: { end: boolean; trucks: readonly number[] }): void {
  const off = car.end ? JOIN : 0;
  m.scope("roof shoulders", () => { for (const s of [1, -1]) shoulder(m, X, s, b.length); });
  const z = (y: number) => W * (0.9 + (0.07 * (y - B)) / (A - B));
  for (const s of [1, -1]) {
    m.scope("louvres", () => {
      for (const [d0, d1] of car.end ? END_LOUVRES : MID_LOUVRES) {
        const at = (d: number, y: number, o: number): Vec3 => [X(d - off), y, s * (z(y) + o)];
        const face = (mat: string, y0: number, y1: number, g: number, o: number) => m.facets(mat, [at(d0! + g, y0, o), at(d1! - g, y0, o), at(d1! - g, y1, o), at(d0! + g, y0, o), at(d1! - g, y1, o), at(d0! + g, y1, o)], [0, 0, s]);
        face("louvreG", 0.36, 0.68, 0, 0.006);
        for (let k = 0; k < 4; k++) face("skirtG", 0.385 + 0.075 * k, 0.42 + 0.075 * k, 0.05, 0.014);
      }
    });
    // the skirt's upper half runs on over the bogies (the end car's leading one stands under the nose)
    const reach = 1.96;
    m.scope("valance", () => { for (const d of car.end ? car.trucks.slice(1) : car.trucks) valance(m, X, s, [d - reach, d + reach], () => W * 0.968); });
    if (!car.end) continue;
    m.scope("CRH mark", () => {
      // the letters a little wider than the stroke font's, seen from outside (the +Z side reads toward the front)
      sideDecal(m, b, X, s, "mark", strokeText("CRH", -0.42, 2.1, 0.4, 0.23, 0.075, false, 0.085).map(([u, v]): Pt => [16.05 - off - s * u * 1.2, v]), 0.008);
      sideDecal(m, b, X, s, "mark", crhBird().map(([u, v]): Pt => [14.72 + BIRD_W - off - u, 2.0 + v]), 0.008);
    });
    // seen from outside the +Z side reads toward the front, the -Z side the other way
    m.scope("name", () => sideDecal(m, b, X, s, "lettering", hexie(0.21, 0.36, 0.024).map(([u, v]): Pt => [19.4 - off - s * u, 2.77 + v]), 0.008));
    m.scope("display", () => sidePanel(m, b, X, s, "black", 17.5 - off, 18.05 - off, 2.79, 2.95, 0.006, 0.02));
  }
}

/** The outer bellows closing the whole section between two cars, a little inside the bodies' sides: pale cream on the real train. Four points: the distant model of eight cars draws it seven times. */
const JOINT: Pt[] = [[W * 0.95, B + 0.1], [W * 0.77, S + 0.42], [-W * 0.77, S + 0.42], [-W * 0.95, B + 0.1]];

/** The end car's layout (d behind the tip): the front door, a window ahead of it and four behind the CRH mark; the intermediate car's doors by both ends. */
const END_DOOR: readonly [number, number, number] = [13.25 - JOIN, 14.05 - JOIN, -1];
const END_WINDOWS: Pt[] = [[11.0, 12.22], [17.1, 18.4], [19.2, 20.5], [21.4, 22.65], [23.4, 24.15]];

export const CRH380A: ShinkansenSeries = {
  // 26.5 m end car, 25.0 m intermediate car, 3.7 m high (ja.wikipedia)
  endLength: 26.5, midLength: 25.0, W, Y, S, C, lean: LEAN, B, A,
  nose: nose(0.1, 1, 2, [[0, C]], [[0, S]], [[0, Y]], [[0, A]], [[0, B]]), windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: A380_FACE,
  // single-leaf plug doors with a narrow round-ended window reaching over the band; windows a pair of seat rows wide
  windows: [[2.0, 2.56]], windowW: 1.25, pitch: 1.9, windowCornerR: 0.1, windowFrameMat: "paneRim", door: [1.25, 3.08, 2.33, 2.95], doorW: 0.8, doorGlassW: 0.34, doorGlassR: 0.14,
  layout: {
    end: { doors: [END_DOOR], windows: END_WINDOWS.map(([a, e]): [number, number] => [a - JOIN, e - JOIN]) },
    middle: { doors: [[1.5, 2.3, 1], [20.3, 21.1, -1]], windows: Array.from({ length: 9 }, (_, i): [number, number] => [3.0 + 1.9 * i, 4.25 + 1.9 * i]) },
  },
  jointShroudProfile: JOINT,
  // the small car number low on the side
  numberAt: [4.6, 1.36, 0.075],
  // 860 mm wheels on a 2.5 m wheelbase; the end car's bogies in their measured gaps, the intermediate car's 17.5 m apart
  endBogies: [LEADING_BOGIE - JOIN, 22.9 - JOIN], bogieCentres: 17.5, wheelR: 0.43, wheelbase: 2.5,
  bolster: A + 0.02, pantographD: 21.7, pantographSlots: panSlots, pantographFittings: shields, fittings: sideFittings,
  liveries: { crh: CRH380A_LIVERY },
  weight: { end: 50, middle: 48 }, power: 1200, maxspeed: 350,
};
