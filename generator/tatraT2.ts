// The Tatra T2 of 1955 and the T2R it was rebuilt into (docs/models/recognisable-trams.md): one body,
// the T2 with its one winged head lamp, moulded bumper and round mirrors, the T2R with two lamps.
// Both ends are bus faces (busFace.ts) on sides that narrow toward them (`taper`): the front a two-pane
// screen leaning far back under an overhanging brow, triangular quarter windows round the corners.
//
// Measured on the photographs in assets/tatra-t2/ through five cameras solved together, scaled by the
// published 6.4 m between the bogies: u is metres from the nose, y above the rail.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, Pt } from "./cabNose.ts";
import type { BusFace } from "./busFace.ts";
import { disc, letter, patch, rail, rounded, toU, wipers } from "./facePatch.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";
import { bogies, classic, diamond } from "./worldTramShapes.ts";
import { halfWidthAt, type EndShape, type TramCtx, type TramWindow, type WorldTramSpec } from "./worldTramKit.ts";

const [FLOOR, SKIRT, STRIPE, BELT, CORNICE, EAVE, CROWN] = [0.36, 0.8, 0.88, 1.56, 2.6, 2.84, 3.05];
const [HW, LENGTH, JOIN] = [1.25, 14.0, 0.95];
/** The bumper's foot and top. */
const BUMPER = [0.68, 0.86] as const;

const SECTION: Pt[] = [[HW, FLOOR], [HW, CORNICE], [1.225, 2.72], [1.13, EAVE], [0.95, 2.94], [0.6, 3.02], [0.25, CROWN]];
/** The sides' plan toward either end, within 4 cm of the T3's type drawing, which the T2's photographs match: one bend, between two windows. */
const BEND = 2.6;
const TAPER: ReadonlyArray<readonly [number, number]> = [[JOIN, 1.02], [BEND, HW]];

const layer = (mat: string, y: readonly [number, number]): NoseLayer => ({ mat, name: `${mat} side`, where: { side: true, y }, inside: (q) => q.side && q.y >= y[0] && q.y < y[1] });
/** The ends' paint by height; the belt's colour runs up to `top` round the destination. */
const bandsOf = (top: number): BusFace["bands"] => [[FLOOR, SKIRT, "skirt"], [SKIRT, BELT, "body"], [BELT, top, "belt"], [top, EAVE, "cornice"]];

const shared: Pick<SeriesCabFace, "dJoin" | "dSide" | "corner" | "planInset" | "cols" | "tolerance" | "roofFrom" | "panes" | "layers"> = {
  dJoin: JOIN, dSide: 0.93,
  corner: [[FLOOR, 0.47], [2.7, 0.47], [CROWN, 0.3]], planInset: [[FLOOR, 0.1], [2.7, 0.1], [EAVE, 0.08], [CROWN, 0]],
  cols: [2, 5, 1, 1], tolerance: 0.03, roofFrom: EAVE, panes: [],
  layers: [layer("stripe", [SKIRT, STRIPE]), layer("belt", [BELT, CORNICE]), layer("cornice", [CORNICE, EAVE])],
};

/** A mirrored polygon: `poly` in u on the viewer's right (s = 1) or left. */
const flip = (s: number, poly: readonly Pt[]): Pt[] => poly.map(([u, y]): Pt => [s * u, y]);

interface Livery {
  colors: Record<string, string>;
  number: string;
  /** The rebuilt car: two head lamps, corner indicators, flat mirrors. */
  rebuilt?: boolean;
  /** The destination box over the screen: its half width and heights, its route and lines of text; `box` a case standing off the brow. */
  sign: { half: number; y: readonly [number, number]; route?: string; lines?: readonly string[]; led?: boolean; box?: boolean };
  /** The belt's colour running down the dash to a point: a shallow vee, or a narrow tongue. */
  vee?: "shallow" | "tongue";
  /** Three bright mouldings round the bumper. */
  mouldings?: boolean;
  /** The front dome and the tail in the cornice's colour, the roof between them grey. */
  domes?: boolean;
  /** The doors' colour carried up over them on the cornice. */
  portal?: boolean;
  /** The rebuilt car's front corner lamps: three squares, front and rear, or the tail's slim lamp in front too; else an amber oval on either cheek. */
  corner?: "squares" | "pill";
  /** The indicator on either side behind the front door, amber over the whole of it, or white over red, or red; none on Brno's 4122. */
  side: "amber" | "whiteRed" | "red" | null;
  /** How far up the ends the belt's colour runs, over the side's. */
  brow?: number;
  /** The town's badge on the dash. */
  badge?: boolean;
  /** Where the fleet number stands on the front, [lat, y, height]; none on Prague's. */
  at?: readonly [number, number, number];
}

export type T2Variant = "prague" | "plzen" | "brno" | "moscow" | "liberec" | "liberec90" | "brnoT2r";

const GREEN = "#0f7560";
const OCHRE = "#e3a01f";
const [CREAM, RED] = ["#ece2c0", "#c4201f"];
const LIVERIES: Record<T2Variant, Livery> = {
  // Prague's museum car: cream roof, a cream vee under the belt, bright mouldings on the brown bumper
  prague: {
    colors: { skirt: "#f0ead6", stripe: "#3a1d1c", body: "#d3231b", belt: "#f0ead6", cornice: "#f0ead6", roof: "#f0ead6", door: "#f0ead6", bumper: "#3a1d1c", moulding: "#3b3436", number: "#e0bf4a", signBox: "#7e95ab", signText: "#f4f5f2", pantograph: "#4a4d50" },
    side: "whiteRed", number: "6002", sign: { half: 0.53, y: [2.47, 2.72], route: "4", lines: ["ZAHRADN\u00cd M\u011aSTO"] }, vee: "shallow", mouldings: true,
  },
  // Plzen's museum car 133
  plzen: {
    colors: { skirt: CREAM, stripe: "#b9bcbd", body: RED, belt: CREAM, cornice: CREAM, roof: "#9aa3a8", door: CREAM, bumper: "#54201c", moulding: "#3a1a17", number: "#4a3714", signBox: "#1e2022", signText: "#f1efe6", pantograph: "#d9521f" },
    side: "amber", number: "133", sign: { half: 0.53, y: [2.47, 2.72], route: "D1", lines: ["OKRU\u017dN\u00cd J\u00cdZDA"] }, domes: true, at: [0, 0.9, 0.11],
  },
  // Brno's museum car 1435
  brno: {
    colors: { skirt: "#eee0a6", stripe: "#8f9496", body: "#cf1a1c", belt: "#eee0a6", cornice: "#eee0a6", roof: "#6f767d", door: "#eee0a6", bumper: "#3b2422", moulding: "#33201f", number: "#c39a2c", signBox: "#1e2022", signText: "#f1efe6", pantograph: "#a3202a" },
    side: "whiteRed", number: "1435", sign: { half: 0.53, y: [2.47, 2.72], lines: ["N\u00c1M\u011aST\u00cd SVOBODY"] }, domes: true, at: [0, 0.9, 0.11],
  },
  // Moscow's museum car 378 in cherry red
  moscow: {
    colors: { skirt: "#eadfba", stripe: "#8a5a52", body: "#8f1326", belt: "#eadfba", cornice: "#eadfba", roof: "#eadfba", door: "#e3d8a8", bumper: "#3a1517", moulding: "#2b1a1a", number: "#e8c51d", signBox: "#dfe3e0", signText: "#1f2224", pantograph: "#7d868c" },
    side: "red", number: "378", sign: { half: 0.53, y: [2.47, 2.72], route: "24" }, at: [0.62, 1.38, 0.13],
  },
  // T2R 18 as rebuilt in 2001-2006: the green round the glass, ochre doors and stripe
  liberec: {
    colors: { skirt: GREEN, stripe: OCHRE, body: "#eceef2", belt: GREEN, cornice: "#eceef2", roof: "#5b8c86", door: OCHRE, bumper: "#26292b", arm: OCHRE, number: "#eceef2", signText: "#c3e84a", emblem: "#1f7fc0", signBox: "#1b1d1f", pantograph: "#3a3d40" },
    side: "amber", number: "18", rebuilt: true, sign: { half: 0.56, y: [2.46, 2.74], route: "11", lines: ["LIBEREC", "VIADUKT"], led: true }, corner: "squares", badge: true, brow: 2.78, at: [-0.72, 2.52, 0.14],
  },
  // T2R 21 in the late 1990s: the green running down the dash, the ochre up over the doors, a blind
  liberec90: {
    colors: { skirt: "#14785a", stripe: OCHRE, body: "#f2f1ea", belt: "#14785a", cornice: "#f2f1ea", roof: "#5f8f8c", door: OCHRE, bumper: "#26292b", arm: "#26292b", number: "#f2f1ea", signBox: "#f6f5ee", signText: "#1b1d1f", pantograph: "#a5552e" },
    side: "amber", number: "21", rebuilt: true, sign: { half: 0.55, y: [2.47, 2.73] }, vee: "tongue", corner: "pill", portal: true, brow: 2.78, at: [-0.72, 2.52, 0.14],
  },
  // Brno's T2R 4122, the works car
  brnoT2r: {
    colors: { skirt: "#d9d6c2", stripe: "#d9d6c2", body: "#c8452c", belt: "#d9d6c2", cornice: "#d9d6c2", roof: "#666d75", door: "#d9d6c2", bumper: "#4a2a24", arm: "#d9d6c2", number: "#e0bf4a", signBox: "#cfccb8", signText: "#1b1d1f", pantograph: "#b3922f" },
    side: null, number: "4122", rebuilt: true, sign: { half: 0.27, y: [2.47, 2.75], box: true }, at: [0, 1.02, 0.14],
  },
};

/** Lettering with Czech accents: the font has the plain capitals, the marks over them are drawn here. */
function czech(m: MeshBuilder, n: CabNose, mat: string, text: string, at: number, y: number, h: number, proud: number, both = false): void {
  const plain = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  letter(m, n, mat, plain, at, y, h, proud, both);
  const [w, gap] = [h * 0.6, h * 0.18];
  const x0 = at - strokeWidth(plain, w, gap) / 2;
  const marks: Pt[] = [];
  const t = h * 0.07;
  const bar = (a: Pt, b: Pt): void => { marks.push([a[0] - t, a[1]], [a[0] + t, a[1]], [b[0] + t, b[1]], [a[0] - t, a[1]], [b[0] + t, b[1]], [b[0] - t, b[1]]); };
  [...text].forEach((c, i) => {
    const mark = c.normalize("NFD").slice(1);
    if (!mark) return;
    const x = x0 + i * (w + gap) + w / 2;
    const [lo, hi] = [y + h * 1.1, y + h * 1.32];
    if (mark === "\u0301") bar([x - h * 0.04, lo], [x + h * 0.1, hi]);
    else { bar([x, lo], [x - h * 0.13, hi]); bar([x, lo], [x + h * 0.13, hi]); }
  });
  if (marks.length) n.decal(mat, marks, proud);
}

/** The bumper round the corners, the skirt's halves open between them, the lifeguard's boards under the opening. */
function underparts(m: MeshBuilder, n: CabNose, v: Livery, front: boolean): void {
  const [y0, y1] = BUMPER;
  const tail = !front && !v.rebuilt;
  m.scope("bumper", () => rail(m, n, tail ? "skirt" : "bumper", [[y0, -0.05], [y0, 0.055], [y1, 0.055], [y1, -0.05]], 2.7));
  if (front && v.mouldings) m.scope("bumper mouldings", () => { for (const y of [y0 - 0.005, y0 + 0.08, y1 - 0.015]) rail(m, n, "chrome", [[y, 0.064], [y + 0.022, 0.064]], 2.7); });
  m.scope("opening", () => patch(m, n, "underframe", toU(n, [[-0.47, FLOOR], [0.47, FLOOR], [0.52, 0.42], [0.52, y0 + 0.01], [-0.52, y0 + 0.01], [-0.52, 0.42]]), 0.004));
  // the lifeguard: a frame of two tubes round the front of the bogie, hung on short posts; none under the tail
  if (front) m.scope("lifeguard", () => {
    const at = (d: number, y: number, z: number): Vec3 => [n.s.e * (n.s.xTip - d), y, z];
    for (const y of [0.2, 0.33]) {
      m.rod("guard", at(0.1, y, -0.62), at(0.1, y, 0.62), 0.02, 4);
      for (const s of [1, -1]) m.rod("guard", at(0.1, y, s * 0.62), at(0.85, y, s * 0.68), 0.02, 4);
    }
    for (const s of [1, -1]) m.rod("guard", at(0.1, 0.19, s * 0.45), at(0.1, 0.5, s * 0.45), 0.02, 4);
  });
}

/** A corner's three square lamps, one over the other with gaps between: amber, clear and red (Liberec 18 as rebuilt). */
function cornerLamps(m: MeshBuilder, n: CabNose): void {
  m.scope("corner lamps", () => {
    const r = 0.035 / perU(n, 1.7, 1.1);
    for (const s of [1, -1]) (["lampRed", "lampHead", "lampAmber"] as const).forEach((mat, i) => {
      const y = 0.93 + i * 0.13;
      patch(m, n, "underframe", flip(s, [[1.7 - r * 1.2, y - 0.006], [1.7 + r * 1.2, y - 0.006], [1.7 + r * 1.2, y + 0.116], [1.7 - r * 1.2, y + 0.116]]), 0.01);
      patch(m, n, mat, flip(s, [[1.7 - r, y], [1.7 + r, y], [1.7 + r, y + 0.11], [1.7 - r, y + 0.11]]), 0.02);
    });
  });
}

/** Metres along the face to a unit of its own u, near (u, y). */
const perU = (n: CabNose, u: number, y: number): number => {
  const [a, b] = [n.at(u - 0.08, y).p, n.at(u + 0.08, y).p];
  return Math.hypot(a[0] - b[0], a[2] - b[2]) / 0.16;
};

/**
 * The slim upright lamp on a corner, 8 cm by 23 with half-round ends: three lenses from the top down,
 * parted by two chrome bars in a chrome rim on a dark gasket.
 */
function pillLamp(m: MeshBuilder, n: CabNose, y: number, lenses: readonly [string, string, string]): void {
  const [uc, half, r] = [1.7, 0.116, 0.039];
  const k = perU(n, uc, y);
  /** The pill grown by `g`, cut between the heights `lo` and `hi` over its middle. */
  const pill = (g: number, lo = -1, hi = 1): Pt[] => {
    const [w, h] = [r + g, half - r];
    const side = (a: number): Pt => [w * Math.cos(a), Math.sin(a) * w + (Math.sin(a) > 0 ? h : -h)];
    const arc = Array.from({ length: 6 }, (_, i): Pt => side((Math.PI * i) / 5 + 1e-9)).concat(Array.from({ length: 6 }, (_, i): Pt => side(Math.PI + (Math.PI * i) / 5 + 1e-9)));
    const clip = (poly: Pt[], at: number, up: boolean): Pt[] => poly.flatMap((a, i) => {
      const b = poly[(i + 1) % poly.length]!;
      const [ia, ib] = [up ? a[1] >= at : a[1] <= at, up ? b[1] >= at : b[1] <= at];
      const f = (at - a[1]) / (b[1] - a[1]);
      return [...(ia ? [a] : []), ...(ia !== ib ? [[a[0] + f * (b[0] - a[0]), at] as Pt] : [])];
    });
    return clip(clip(arc, lo, true), hi, false).map(([a, b]): Pt => [uc + a / k, y + b]);
  };
  for (const s of [1, -1]) {
    patch(m, n, "rubber", flip(s, pill(0.006)), 0.006, false);
    patch(m, n, "chrome", flip(s, pill(0)), 0.016);
    const lens: ReadonlyArray<readonly [string, number, number]> = [[lenses[0], 0.018, 1], [lenses[1], -0.04, 0.01], [lenses[2], -1, -0.048]];
    for (const [mat, lo, hi] of lens) patch(m, n, mat, flip(s, pill(-0.009, lo, hi)), 0.021, false);
  }
}

/** A lamp's glass bulging `depth` out of a chrome oval rim, half `w` along and half `h` up, `lower` its under half's colour. */
function domeLamp(m: MeshBuilder, at: Vec3, along: Vec3, out: Vec3, [w, h, depth]: readonly [number, number, number], upper: string, lower = upper): void {
  const N = 10;
  const p = (i: number, k: number, o: number): Vec3 => {
    const a = (2 * Math.PI * i) / N;
    const [x, y] = [w * k * Math.cos(a), h * k * Math.sin(a)];
    return [at[0] + along[0] * x + out[0] * o, at[1] + y, at[2] + along[2] * x + out[2] * o];
  };
  const rings = [[1.16, -0.02, 1.16, 0.014], [1.16, 0.014, 0.98, 0.014], [1, 0.012, 0.86, depth * 0.7], [0.86, depth * 0.7, 0, depth]] as const;
  for (let i = 0; i < N; i++) rings.forEach(([k0, o0, k1, o1], j) => {
    const a = (2 * Math.PI * (i + 0.5)) / N;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const f = j === 1 ? 0 : j === 0 ? 5 : j === 2 ? 1.5 : 0.3;
    const mat = j < 2 ? "chrome" : i < N / 2 ? upper : lower;
    const q = [p(i, k0, o0), p(i + 1, k0, o0), p(i + 1, k1, o1), p(i, k1, o1)] as const;
    m.facets(mat, k1 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[1], q[2]], [out[0] + along[0] * c * f, s * f, out[2] + along[2] * c * f]);
  });
}

/** The T2's head lamp: a chrome ring between two wings that taper round the front. */
function wingedLamp(m: MeshBuilder, n: CabNose): void {
  const y = 1.17;
  m.scope("lamp wings", () => {
    for (const s of [1, -1]) {
      const steps = [[0.08, 0.052, 0.06], [0.36, 0.035, 0.04], [0.7, 0.006, 0.016]] as const;
      for (let i = 0; i + 1 < steps.length; i++) {
        const [[a, ha, pa], [b, hb, pb]] = [steps[i]!, steps[i + 1]!];
        // a ridge along the wing's middle over its two sloping faces
        const on = (lat: number, yy: number, proud: number): Vec3 => { const u = n.uAt(s * lat, yy); const [p, q] = [n.at(u, yy).p, n.normal(u, yy)]; return [p[0] + q[0] * proud, p[1] + q[1] * proud, p[2] + q[2] * proud]; };
        const out = n.normal(n.uAt((s * (a + b)) / 2, y), y);
        for (const up of [1, -1]) m.facets("chrome", [on(a, y, pa), on(b, y, pb), on(b, y + up * hb, -0.004), on(a, y, pa), on(b, y + up * hb, -0.004), on(a, y + up * ha, -0.004)], [out[0], out[1] + up * 0.9, out[2]]);
      }
    }
  });
  m.scope("head lamp", () => {
    n.plate("chrome", 0, y, disc(0.155, 14), 0.055, 0.1);
    n.plate("chrome", 0, y, disc(0.135, 14), 0.085, 0.05);
    n.plate("black", 0, y, disc(0.112, 12), 0.09, 0.02);
    n.plate("lampHead", 0, y, disc(0.1, 12), 0.098, 0.02);
  });
}

function twinLamps(m: MeshBuilder, n: CabNose): void {
  m.scope("head lamps", () => {
    for (const s of [1, -1]) {
      n.plate("body", s * 0.52, 1.03, disc(0.13, 12), 0.06, 0.12);
      n.plate("rubber", s * 0.52, 1.03, disc(0.115, 12), 0.08, 0.04);
      n.plate("lampHead", s * 0.52, 1.03, disc(0.095, 12), 0.088, 0.02);
    }
  });
}

/** Round mirrors on bent stalks from the brow's corners (T2), or the T2R's flat ones: a great one at the door side, a small one on a stalk from the belt. */
function mirrors(m: MeshBuilder, n: CabNose, v: Livery): void {
  const x0 = n.s.xTip;
  const at = (d: number, y: number, z: number): Vec3 => [x0 - d, y, z];
  m.scope("mirrors", () => {
    if (!v.rebuilt) {
      for (const s of [1, -1]) {
        m.rod("chrome", at(0.72, 2.42, s * 0.8), at(0.6, 2.44, s * 1.08), 0.011, 5);
        m.rod("chrome", at(0.6, 2.44, s * 1.08), at(0.6, 2.28, s * 1.08), 0.011, 5);
        m.rod("frameSilver", at(0.585, 2.21, s * 1.08), at(0.615, 2.21, s * 1.08), 0.085, 10);
      }
      return;
    }
    m.rod("arm", at(0.9, 2.8, 0.98), at(0.6, 2.76, 1.2), 0.02, 6);
    m.rod("arm", at(0.6, 2.76, 1.2), at(0.52, 2.42, 1.2), 0.02, 6);
    block(m, "seam", x0 - 0.56, x0 - 0.48, 2.02, 2.42, 1.1, 1.3);
    m.rod("frameSilver", at(0.6, 1.6, -0.94), at(0.32, 1.68, -1.16), 0.014, 5);
    block(m, "seam", x0 - 0.35, x0 - 0.29, 1.66, 1.88, -1.24, -1.08);
  });
}

function destination(m: MeshBuilder, n: CabNose, v: Livery): void {
  const { half, y, route, lines, led, box } = v.sign;
  m.scope("destination", () => {
    if (box) {
      // a case standing upright off the brow
      const [x, w] = [n.s.xTip - 0.36, half + 0.03];
      block(m, "signBox", x - 0.2, x, y[0] - 0.03, y[1] + 0.03, -w, w);
      block(m, "rubber", x, x + 0.006, y[0], y[1], -half, half);
      block(m, "signBox", x + 0.006, x + 0.012, y[0] + 0.015, y[1] - 0.015, -half + 0.015, half - 0.015);
      return;
    }
    patch(m, n, "rubber", toU(n, rounded([-half, half], y, 0.05, 0.05, 3, [0.025, 0.025])), 0.01);
    patch(m, n, "signBox", toU(n, rounded([-half, half], y, 0.05, 0.05, 3)), 0.016);
    const ym = (y[0] + y[1]) / 2;
    if (route) letter(m, n, "signText", route, -half + 0.14, ym - 0.075, 0.15, 0.032, led);
    if (lines) {
      const [h, at] = lines.length > 1 ? [0.085, 0.12] : [0.066, route ? 0.13 : 0.1];
      lines.forEach((l, i) => czech(m, n, "signText", l, at, ym - h / 2 + ((lines.length - 1) / 2 - i) * 0.125, h, 0.032, led));
    }
  });
}

/** The front: the screen leans 0.36 m back under the brow, which stands out over it and dies into the corners. */
function front(v: Livery): BusFace {
  return {
    bands: bandsOf(v.brow ?? CORNICE), roof: v.domes ? "cornice" : "roof",
    face: {
      ...shared,
      // two columns over the corner's twisted run back to the side, for the quarter windows on it
      cols: [2, 5, 2, 1],
      profile: [[FLOOR, 0.08], [0.7, 0.01], [SKIRT, 0], [1.2, 0.015], [BELT, 0.06], [1.6, 0.13], [1.67, 0.23], [2.33, 0.585], [2.4, 0.42], [2.46, 0.385], [2.7, 0.42], [EAVE, 0.53], [2.94, 0.67], [3.02, 0.84], [CROWN, 0.94]],
      cornerDepth: [[FLOOR, 0.42], [BELT, 0.42], [1.67, 0.4], [2.0, 0.34], [2.33, 0.25], [2.4, 0.38], [2.7, 0.4], [EAVE, 0.34], [2.94, 0.24], [3.02, 0.09], [CROWN, 0.005]],
      bulge: [[FLOOR, 0.03], [1.5, 0.03], [1.67, 0.07], [2.8, 0.06], [CROWN, 0.005]],
      rows: [SKIRT, 1.2, BELT, 1.67, 2.0, 2.33, 2.4, 2.46, CORNICE, 2.78, EAVE, 2.94, 3.02],
      fittings: (m, n) => {
        m.scope("screen", () => {
          // the two panes, their outer lower corners round, a cream post between them
          const pane = (g: number): Pt[] => [[0.045 - g, 1.7 - g], [0.5, 1.7 - g], [0.565 + g * 0.8, 1.725 - g * 0.6], [0.585 + g, 1.79], [0.605 + g, 2.235], [0.585 + g * 0.7, 2.295 + g * 0.7], [0.55, 2.31 + g], [0.045 - g, 2.31 + g]];
          for (const s of [1, -1]) {
            patch(m, n, "rubber", toU(n, flip(s, pane(0.018))), 0.004);
            patch(m, n, "glass", toU(n, flip(s, pane(0))), 0.008);
          }
          // the quarter windows: a leaning front edge, a round upper back corner
          const quarter = (g: number): Pt[] => [[1.33 - g * 1.4, 1.71 - g], [2.55 + g, 1.71 - g], [2.72 + g * 2, 1.77], [2.66 + g * 2, 1.98], [2.2 + g * 2, 2.18 + g * 0.5], [1.86 + g, 2.27 + g], [1.55, 2.3 + g], [1.43 - g, 2.285 + g * 0.5]];
          for (const s of [1, -1]) {
            patch(m, n, "rubber", flip(s, quarter(0.022)), 0.012);
            patch(m, n, "glass", flip(s, quarter(0)), 0.016);
          }
        });
        wipers(m, n, v.rebuilt ? [[[-0.12, 1.68], [-0.42, 2.12]], [[0.42, 1.68], [0.1, 2.1]]] : [[[-0.16, 1.68], [-0.5, 2.0]], [[0.42, 1.68], [0.12, 2.02]]]);
        if (v.vee) m.scope("vee", () => {
          const edge: Pt[] = v.vee === "shallow" ? [[0.86, BELT], [0.45, 1.51], [0.004, 1.45]] : [[0.86, BELT], [0.54, 1.5], [0.34, 1.36], [0.21, 1.16], [0.15, 0.95], [0.14, SKIRT]];
          for (let i = 0; i + 1 < edge.length; i++) {
            const [[a, ya], [b, yb]] = [edge[i]!, edge[i + 1]!];
            patch(m, n, "belt", toU(n, [[-b, yb], [b, yb], [a, ya], [-a, ya]]), 0.008, false);
          }
        });
        if (!v.rebuilt) m.scope("belt moulding", () => rail(m, n, "moulding", [[BELT, -0.01], [BELT, 0.018], [BELT + 0.03, 0.018], [BELT + 0.03, -0.01]], 2.95));
        underparts(m, n, v, true);
        if (v.rebuilt) twinLamps(m, n);
        else wingedLamp(m, n);
        if (v.rebuilt) m.scope("corner lamps", () => {
          if (v.corner === "squares") cornerLamps(m, n);
          else if (v.corner === "pill") pillLamp(m, n, 1.13, ["lampAmber", "lampHead", "lampRed"]);
          // an amber oval on either cheek
          else for (const s of [1, -1]) {
            const [a, b, o] = [n.at(s * 2.4, 1.36).p, n.at(s * 2.8, 1.36).p, n.normal(s * 2.6, 1.36)];
            const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
            domeLamp(m, [(a[0] + b[0]) / 2, 1.36, (a[2] + b[2]) / 2], [(b[0] - a[0]) / len, 0, (b[2] - a[2]) / len], o, [0.045, 0.075, 0.05], "lampAmber");
          }
        });
        destination(m, n, v);
        if (v.at) m.scope("fleet number", () => letter(m, n, "number", v.number, ...v.at!));
        if (v.badge) m.scope("badge", () => n.plate("emblem", 0, 1.36, disc(0.065, 14), 0.008, 0.02));
        mirrors(m, n, v);
      },
    },
  };
}

/** The tail: an upright pane between two narrow ones and the great corner windows, a blank sign over them. */
function rear(v: Livery): BusFace {
  return {
    bands: bandsOf(v.brow ?? CORNICE), roof: v.domes ? "cornice" : "roof",
    face: {
      ...shared,
      profile: [[FLOOR, 0.08], [0.7, 0.01], [SKIRT, 0], [BELT, 0.05], [1.66, 0.09], [2.48, 0.2], [2.54, 0.17], [CORNICE, 0.2], [EAVE, 0.32], [2.94, 0.48], [3.02, 0.72], [CROWN, 0.94]],
      cornerDepth: [[FLOOR, 0.44], [2.48, 0.44], [EAVE, 0.4], [2.94, 0.34], [3.02, 0.18], [CROWN, 0.005]],
      bulge: [[FLOOR, 0.04], [EAVE, 0.05], [CROWN, 0.005]],
      rows: [SKIRT, BELT, 1.66, 2.07, 2.48, 2.54, CORNICE, 2.78, EAVE, 2.94, 3.02],
      fittings: (m, n) => {
        m.scope("rear windows", () => {
          const y = [1.7, 2.46] as const;
          const pane = (u: readonly [number, number], r: number) => {
            patch(m, n, "rubber", rounded(u, y, r, r * 0.7, 3, [0.035, 0.02]), 0.004);
            patch(m, n, "glass", rounded(u, y, r, r * 0.7, 3), 0.008);
          };
          pane([-0.96, 0.96], 0.09);
          for (const s of [1, -1]) {
            const at = (a: number, b: number): readonly [number, number] => s > 0 ? [a, b] : [-b, -a];
            pane(at(1.09, 1.37), 0.07);
            pane(at(1.5, 2.8), 0.15);
          }
        });
        if (!v.rebuilt) m.scope("rear sign", () => {
          patch(m, n, "rubber", toU(n, rounded([-0.49, 0.49], [2.6, 2.81], 0.05, 0.05, 3, [0.02, 0.02])), 0.006);
          patch(m, n, "blind", toU(n, rounded([-0.49, 0.49], [2.6, 2.81], 0.05, 0.05, 3)), 0.012);
        });
        underparts(m, n, v, false);
        m.scope("tail lamps", () => (v.corner === "squares" ? cornerLamps(m, n) : pillLamp(m, n, 1.085, ["lampAmber", "lampDark", "lampRed"])));
        m.scope("reflectors", () => { for (const s of [1, -1]) n.lamp(s * 0.7, 0.615, 0.038, "lampRed", "frameSilver", 8); });
        m.scope("fleet number", () => letter(m, n, v.number.length > 2 || !v.rebuilt ? "number" : "dark", v.number, 0.42, 0.95, 0.14));
      },
    },
  };
}

/** The doors: the great front one behind the cab, narrow ones amidships and at the tail. */
const DOORS = [[1.02, 2.56], [7.6, 8.6], [11.98, 12.96]] as const;
const RIGHT = [[2.82, 4.12], [4.34, 5.66], [5.86, 7.2], [8.9, 10.22], [10.44, 11.76]] as const;
/** The blind side: eight even bays. */
const LEFT: ReadonlyArray<readonly [number, number]> = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [1.17 + 1.465 * i, 2.5 + 1.465 * i] as const);

const windows = (side: 1 | -1): readonly TramWindow[] =>
  (side > 0 ? RIGHT : LEFT).map((u) => ({
    u, y: [1.7, 2.48], frame: "rubber", fw: 0.025, sash: 2.16,
    // a rounded pane is flat: the one over the tail's bend has square corners and follows it
    ...(u[0] < LENGTH - BEND && u[1] > LENGTH - BEND ? {} : { round: 0.06, thin: true }),
  }));

function extras(v: Livery): (k: TramCtx) => void {
  return (k) => {
    const { m, X, s } = k;
    const hw = (u: number): number => (u < LENGTH / 2 ? halfWidthAt(s, 1, u) : halfWidthAt(s, -1, LENGTH - u));
    m.scope("door sills", () => {
      for (const [a, b] of DOORS) {
        const [p, q] = [hw(a) - 0.05, hw(b) - 0.05];
        const ring = (y: number): Vec3[] => [[X(a), y, p], [X(b), y, q], [X(b), y, q - 0.05], [X(a), y, p - 0.05]];
        m.slab("underframe", ring(0.35), [0, 0.12, 0]);
      }
    });
    // the louvres low on the blind side, in three columns; the machine box between the bogies
    m.scope("louvres", () => { for (let c = 0; c < 3; c++) for (let i = 0; i < 4; i++) block(m, "louvre", X(7.44 + c * 0.42), X(7.08 + c * 0.42), 1.04 + i * 0.085, 1.08 + i * 0.085, -HW - 0.01, -HW + 0.01); });
    m.scope("machine box", () => block(m, "underframe", X(8.6), X(5.4), 0.2, 0.42, -0.95, 0.95));
    // the gutters under the roof, bent with the sides
    m.scope("gutters", () => {
      const us = [1.1, BEND, LENGTH - BEND, LENGTH - 1.1];
      for (const sd of [1, -1]) for (let i = 0; i + 1 < us.length; i++) {
        const at = (u: number): Vec3 => [X(u), EAVE - 0.07, sd * (hw(u) * 1.172) / HW];
        m.rod("cornice", at(us[i]!), at(us[i + 1]!), 0.016, 3);
      }
    });
    // the indicators on the pillars behind the front door, beside the sash: a tall amber oval, or a small round lamp
    const side = v.side;
    if (side) m.scope("side indicators", () => {
      for (const sd of [1, -1]) {
        const at = (y: number): Vec3 => [X(sd > 0 ? 2.69 : 2.57), y, sd * hw(sd > 0 ? 2.69 : 2.57)];
        if (side === "amber") domeLamp(m, at(2.23), [1, 0, 0], [0, 0, sd], [0.045, 0.078, 0.05], "lampAmber");
        else domeLamp(m, at(2.17), [1, 0, 0], [0, 0, sd], [0.045, 0.048, 0.07], side === "red" ? "lampRed" : "lampHead", "lampRed");
      }
    });
    if (v.portal) m.scope("door portals", () => {
      const at = ([z, y]: Pt, u: number): Vec3 => [X(u), y, (z * hw(u)) / HW + 0.004];
      for (const [a, b] of DOORS) for (const [p, q] of [[SECTION[1]!, SECTION[2]!], [SECTION[2]!, SECTION[3]!]] as const) {
        const cuts = [a, ...[BEND, LENGTH - BEND].filter((u) => u > a && u < b), b];
        for (let i = 0; i + 1 < cuts.length; i++) {
          const [c, d] = [cuts[i]!, cuts[i + 1]!];
          m.facets("door", [at(p, d), at(p, c), at(q, c), at(p, d), at(q, c), at(q, d)], [0, p[0] - q[0], q[1] - p[1]]);
        }
      }
    });
    if (!v.rebuilt) m.scope("roof vent", () => { m.prism("roofBox", disc(0.16, 6).map(([a, b]): Pt => [X(2.5) + a, b]), CROWN - 0.02, CROWN + 0.09); });
  };
}

const END: EndShape = {
  plan: [[0, 0.62], [0.12, 0.78], [0.4, 0.92], [0.95, 1]],
  top: [[0.05, 0], [0.4, 0.55], [0.5, 0.86], [0.95, 1]],
};

export function t2Spec(variant: T2Variant): WorldTramSpec {
  const v = LIVERIES[variant];
  return classic({
    sections: [LENGTH], width: 2 * HW, height: CROWN, gauge: variant === "liberec" || variant === "liberec90" ? 1000 : 1435,
    doors: DOORS,
    trucks: bogies(1.9, 4.04, 10.44),
    collector: diamond(3.7),
    colors: { dark: "#26292b", guard: "#6d7275", lampDark: "#5e0d10", chrome: "#d5d8da", louvre: v.rebuilt ? "#26292b" : v.colors.body!, ...v.colors },
    paint: [[SKIRT, "skirt"], [STRIPE, "stripe"], [BELT, "body"], [CORNICE, "belt"], [EAVE, "cornice"]],
    // the resistors' low covers behind the pantograph of the rebuilt cars, the walkway under it on the others
    roofBoxes: v.rebuilt ? [[6.3, 8.7, 0.55, 0.07, "roofBox"], [9.0, 11.2, 0.55, 0.07, "roofBox"]] : [[2.8, 5.0, 0.42, 0.05, "roofBox"]],
    over: {
      floor: FLOOR, eave: EAVE, section: SECTION, taper: { front: TAPER, rear: TAPER }, sideWindows: windows, windows: [1.7, 2.48],
      doorSill: 0.38, doorTop: 2.54, doorPaint: "door",
      doorLights: { y: [[0.56, 1.42], [1.54, 2.42]], inset: 0.06, round: 0.06, thin: true },
      faces: { front: front(v), rear: rear(v) }, extra: extras(v),
      frontShape: END, screen: [1.66, 2.36], sign: 0,
    },
  });
}
