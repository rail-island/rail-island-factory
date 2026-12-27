// The TEMU2000 "Puyuma"'s cars behind the nose (traTemu2000Nose.ts): the stripes, emblem, script and
// signs on the sides, the roof's air conditioners, the pantograph car's high-voltage gear, the
// underfloor equipment and the ND-742 bogie, from the photographs in assets/tra-temu2000/SOURCES.md.
// The end car is measured by d behind the tip, the intermediate cars by d behind the end wall facing
// the set's own cab.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import type { LeafShape } from "./usTransit.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { scriptPieces } from "./traTemu2000Script.ts";
import { BODY, box, disc, HALF, JOIN, outside, paint, paints, threes, within, type At } from "./traTemu2000Skin.ts";

/** The four kinds of car: the driving trailer TED, the motor cars TEMA and TEMB (alike but for the static inverter under the TEMB), the pantograph trailer TEP. */
export type PuyumaCar = "ted" | "tema" | "temb" | "tep";
type Kind = "panel" | "plain" | "fans" | "inverter" | "pale";

interface CarSpec {
  /** Doors on both sides; the main windows of the right and the left side; the small high windows, the right and the left ones apart. */
  doors: ReadonlyArray<Pt>;
  right: ReadonlyArray<Pt>;
  left: ReadonlyArray<Pt>;
  /** The gap in the stripes round the emblem, and the emblem. */
  gap: Pt;
  emblem: number;
  /** The dark display panels under the roof's edge. */
  displays: ReadonlyArray<Pt>;
  /** The air conditioners: where the domed end starts, the case's two ends, the short end; the louvred vent housings. */
  coolers: ReadonlyArray<ReadonlyArray<number>>;
  vents: ReadonlyArray<Pt>;
  /** Cases under the floor: from, to, foot, kind; the air reservoirs across the car. */
  cases: ReadonlyArray<readonly [number, number, number, Kind]>;
  tanks: ReadonlyArray<readonly [number, number]>;
  /** The bogies' centres. */
  trucks: readonly [number, number];
}
/** n windows `w` wide, `pitch` apart, the first centred at c; the first and the last narrower by `less` on their outer side. */
const row = (n: number, c: number, pitch: number, w: number, less: number): Pt[] =>
  Array.from({ length: n }, (_, i): Pt => [c + i * pitch - w / 2 + (i === 0 ? less : 0), c + i * pitch + w / 2 - (i === n - 1 ? less : 0)]);

const MOTOR: Omit<CarSpec, "cases" | "tanks"> = {
  doors: [[2.15, 3.01], [19.17, 20.03]], right: row(13, 4.17, 1.138, 0.75, 0.06), left: row(13, 4.17, 1.138, 0.75, 0.06),
  gap: [9.47, 10.76], emblem: 10.1, displays: [[4.66, 6.16], [15.99, 17.5]],
  // the domed ends toward the set's middle
  coolers: [[9.3, 8.0, 5.9, 5.1], [19.1, 17.8, 15.7, 14.9]], vents: [[9.4, 10.9], [13.3, 14.8]], trucks: [2.9, 17.3],
};
export const CARS: Record<PuyumaCar, CarSpec> = {
  ted: {
    doors: [[7.56, 8.42], [20.58, 21.44]], right: row(9, 10.63, 1.107, 0.73, 0.03), left: row(10, 9.5, 1.085, 0.73, 0.03),
    gap: [11.35, 12.64], emblem: 12.03, displays: [[9.79, 11.3], [17.5, 18.97]],
    coolers: [[7.0, 8.6, 10.7, 11.5], [15.6, 17.0, 19.1, 19.9]], vents: [[11.6, 13.1], [14.0, 15.5]],
    cases: [[7.4, 8.17, 0.26, "panel"], [9.19, 10.3, 0.25, "plain"], [10.36, 11.48, 0.25, "panel"], [12.08, 12.98, 0.3, "plain"], [15.04, 16.48, 0.3, "panel"]],
    tanks: [[6.63, 0.24], [13.6, 0.2], [14.4, 0.2]], trucks: [4.7, 19.05],
  },
  tema: {
    ...MOTOR,
    cases: [[5.9, 6.9, 0.3, "panel"], [7.3, 9.9, 0.42, "inverter"], [10.06, 10.54, 0.3, "panel"], [10.9, 12.65, 0.27, "plain"], [15.0, 15.64, 0.3, "plain"], [19.4, 19.75, 0.22, "plain"]],
    tanks: [[12.95, 0.17], [13.7, 0.24], [14.5, 0.2]],
  },
  temb: {
    ...MOTOR,
    cases: [[5.9, 6.9, 0.3, "panel"], [7.3, 9.9, 0.42, "inverter"], [10.0, 11.05, 0.28, "fans"], [11.15, 11.7, 0.27, "plain"], [11.8, 12.85, 0.28, "fans"], [13.0, 13.7, 0.27, "panel"], [13.9, 15.6, 0.25, "panel"], [19.4, 19.75, 0.22, "plain"]],
    tanks: [],
  },
  tep: {
    doors: [[3.17, 4.07], [19.13, 20.03]], right: row(12, 5.39, 1.127, 0.755, 0.03), left: row(12, 5.39, 1.127, 0.755, 0.03),
    gap: [9.5, 10.77], emblem: 10.14, displays: [[5.75, 7.26], [15.9, 17.4]],
    coolers: [[4.75, 6.02, 8.1, 8.85], [13.95, 15.32, 17.4, 18.2]], vents: [[8.95, 10.45], [12.35, 13.85]],
    cases: [[0.2, 1.15, 0.28, "pale"], [4.75, 5.53, 0.33, "plain"], [5.98, 6.98, 0.33, "panel"], [7.27, 8.21, 0.3, "plain"], [9.2, 9.71, 0.36, "plain"], [12.84, 13.89, 0.3, "plain"], [14.1, 15.1, 0.33, "panel"], [19.09, 19.61, 0.3, "plain"]],
    tanks: [[10.3, 0.18], [11.3, 0.2], [12.1, 0.36]], trucks: [2.9, 17.3],
  },
};
/** Window rows: the main ones; the crew door's; the lavatory's on both sides of the TED and the small one on its right; the small high ones of the TEM and of the TEP's right side; the TEP's left one. */
export const WINDOW_ROWS: ReadonlyArray<readonly [number, number]> = [[2.015, 2.69], [2.015, 2.69], [2.05, 2.7], [2.49, 2.95], [2.52, 2.95], [2.06, 2.73]];
export const DOOR_Y: readonly [number, number, number, number] = [1.2, 3.1, 2.175, 2.925];
const DOOR_GLASS_W = 0.44;
/** The TED's window between the crew door and the first door, and the small one behind it on the right side. */
export const LAVATORY: Pt = [4.41, 5.08];
export const SMALL: Pt = [5.87, 6.5];
export const MOTOR_SMALL: Pt = [0.34, 0.88];
export const TEP_SMALL: ReadonlyArray<Pt> = [[0.29, 0.87], [0.98, 1.63]];

/** The livery's red stripes, a thin white line between them: the upper and the lower one. */
export const STRIPES: ReadonlyArray<Pt> = [[1.39, 1.66], [1.19, 1.345]];
/** Their slanted front ends on the TED, [d at the lower edge, d at the upper] of each, on the right and the left side. */
const FRONT_ENDS: ReadonlyArray<ReadonlyArray<Pt>> = [[[4.99, 5.28], [4.75, 4.92]], [[5.06, 5.4], [4.7, 4.98]]];

// ---------------------------------------------------------------------------
// the script, cut where it runs over glass and the opening door

type Rect = readonly [number, number, number, number];
const SCRIPT_DOOR: Rect = [CARS.ted.doors[0]![0], CARS.ted.doors[0]![1], DOOR_Y[0], DOOR_Y[1]];
const DOOR_PANE: Rect = [7.99 - DOOR_GLASS_W / 2, 7.99 + DOOR_GLASS_W / 2, DOOR_Y[2], DOOR_Y[3]];
const paneRect = (w: Pt, row: number): Rect => [w[0], w[1], WINDOW_ROWS[row]![0], WINDOW_ROWS[row]![1]];
const panesOn = (s: number): Rect[] => [paneRect(LAVATORY, 2), ...(s > 0 ? [paneRect(SMALL, 3)] : [])];
interface Script { nose: Pt[][]; body: Pt[][]; glass: Pt[][]; leaf: Pt[][]; leafGlass: Pt[][] }
function cutScript(s: number): Script {
  const all = scriptPieces(s), back = within(all, [JOIN, 99, 0, 9]), door = within(back, SCRIPT_DOOR);
  let body = outside(back, SCRIPT_DOOR);
  const glass: Pt[][] = [];
  for (const r of panesOn(s)) { glass.push(...within(body, r)); body = outside(body, r); }
  return { nose: within(all, [-9, JOIN, 0, 9]), body, glass, leaf: outside(door, DOOR_PANE), leafGlass: within(door, DOOR_PANE) };
}
const SCRIPT: readonly [Script, Script] = [cutScript(1), cutScript(-1)];
export const scriptOf = (s: number): Script => SCRIPT[s > 0 ? 0 : 1]!;
/** The script on the opening leaf, for the livery's leaf shapes: [metres behind the leaf's front edge, y]. */
export function leafScript(): LeafShape[] {
  const out: LeafShape[] = [];
  for (const s of [1, -1] as const) {
    const c = scriptOf(s), at = (p: readonly Pt[]): Pt[] => p.map((q): Pt => [q[0] - SCRIPT_DOOR[0], q[1]]);
    for (const p of within(c.leaf, [SCRIPT_DOOR[0] + 0.022, SCRIPT_DOOR[1] - 0.022, DOOR_Y[0] + 0.022, DOOR_Y[1] - 0.022])) out.push({ inner: true, mat: "script", pts: at(p), door: 0, side: s, proud: 0.0125 });
    for (const p of c.leafGlass) out.push({ inner: true, mat: "scriptDark", pts: at(p), door: 0, side: s, proud: 0.0165 });
  }
  return out;
}

// ---------------------------------------------------------------------------
// the sides

/** Loose triangles read from the left, [u, v] from (d, y): on side s of a car whose front lies at e. */
function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, tris: ReadonlyArray<readonly [number, number]>, d: number, y: number, proud = 0.006): void {
  for (const t of threes(tris)) paint(m, X, s, mat, t.map(([u, v]): Pt => [d - s * e * u, y + v]), proud);
}
function letters(text: string, h: number, w: number, gap: number, stroke: number, from: number): Pt[] {
  return strokeText(text, from, 0, h, w, gap, false, stroke).map(([u, v]): Pt => [u, v]);
}
const middle = (text: string, h: number, w: number, gap: number, stroke: number): Pt[] => letters(text, h, w, gap, stroke, -strokeWidth(text, w, gap) / 2);
const tri = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!); return out; };

/** The railway's emblem (the Taroko's too): a ring broken at the top and across the middle, a rail's section standing in it. */
export function emblem(): Pt[] {
  const out: Pt[] = [], r = 0.2, w = 0.033, g = 0.018;
  const arc = (a0: number, a1: number, n: number): void => {
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n;
      out.push(...tri([[r * Math.cos(a), r * Math.sin(a)], [r * Math.cos(b), r * Math.sin(b)], [(r - w) * Math.cos(b), (r - w) * Math.sin(b)], [(r - w) * Math.cos(a), (r - w) * Math.sin(a)]]));
    }
  };
  const cut = Math.asin(g / r), top = Math.asin(0.018 / r), P = Math.PI;
  arc(cut, P / 2 - top, 5); arc(P / 2 + top, P - cut, 5); arc(P + cut, 2 * P - cut, 10);
  // the two bars beside the break, the rail's head, web and foot
  const bar = (u0: number, u1: number, v0: number, v1: number): void => { out.push(...tri(box(u0, u1, v0, v1))); };
  bar(-0.172, 0.172, g, g + 0.03); bar(-0.172, 0.172, -g - 0.03, -g);
  out.push(...tri([[-0.022, g + 0.03], [0.022, g + 0.03], [0.055, 0.118], [0.055, 0.146], [-0.055, 0.146], [-0.055, 0.118]]));
  bar(-0.012, 0.012, -g, g);
  out.push(...tri([[-0.1, -0.142], [0.1, -0.142], [0.1, -0.122], [0.022, -g - 0.03], [-0.022, -g - 0.03], [-0.1, -0.122]]));
  return out;
}
const EMBLEM = emblem();

/** The stripes from the body's front (the TED's slanted ends) to its rear, broken round the emblem and at the doors. */
function stripes(m: MeshBuilder, X: At, s: number, car: PuyumaCar, length: number): void {
  const c = CARS[car], ends = FRONT_ENDS[s > 0 ? 0 : 1]!, curve = 0.42;
  STRIPES.forEach((y, i) => {
    const whole: Pt[][] = [];
    const f = ends[i]!;
    whole.push(car === "ted" ? [[f[0], y[0]], [c.gap[0] - curve, y[0]], [c.gap[0] - curve, y[1]], [f[1], y[1]]] : box(0.004, c.gap[0] - curve, y[0], y[1]));
    whole.push(box(c.gap[1] + curve, length - 0.004, y[0], y[1]));
    // toward the emblem the upper stripe rounds down, the lower one ends upright
    for (const k of [0, 1]) {
      const g = c.gap[k]!, w = k === 0 ? -1 : 1;
      if (i === 1) { whole.push(box(Math.min(g, g + w * curve), Math.max(g, g + w * curve), y[0], y[1])); continue; }
      const n = 7, at = (j: number): Pt => { const a = (j / n) * (Math.PI / 2); return [g + w * curve * (1 - Math.cos(a)), y[0] + 0.03 + (y[1] - y[0] - 0.03) * Math.sin(a)]; };
      const poly: Pt[] = [[g + w * curve, y[0]], [g, y[0]], ...Array.from({ length: n + 1 }, (_, j) => at(j))];
      whole.push(w < 0 ? poly : poly.slice().reverse());
    }
    let cut = whole;
    for (const d of c.doors) cut = outside(cut, [d[0], d[1], 0, 9]);
    paints(m, X, s, "red", cut, 0.0045);
  });
}

function signs(m: MeshBuilder, X: At, e: number, s: number, car: PuyumaCar): void {
  const c = CARS[car], seats = car === "ted" ? "1-18" : car === "tep" ? "1-24" : "1-26", rear = car === "ted" ? "19-34" : car === "tep" ? "25-48" : "27-52";
  const spots: ReadonlyArray<readonly [number, string]> = [[c.doors[0]![1] + 0.46, seats], [c.doors[1]![0] - 0.42, rear]];
  for (const at of spots) {
    const [d, text] = at;
    // no smoking: the cigarette under its red stroke; the seat numbers and the two characters over them
    read(m, X, e, s, "ink", tri([[-0.04, -0.055], [-0.02, -0.075], [0.09, 0.03], [0.07, 0.05]]), d, 2.98);
    read(m, X, e, s, "ink", tri([[-0.1, 0.03], [-0.085, 0.03], [-0.045, -0.04], [-0.06, -0.04]]), d, 2.98);
    read(m, X, e, s, "noticeRed", tri([[-0.105, 0.085], [-0.09, 0.1], [0.105, -0.085], [0.09, -0.1]]), d, 2.98, 0.009);
    for (const u of [-0.06, 0.06]) {
      read(m, X, e, s, "ink", tri(box(u - 0.036, u + 0.036, 0.055, 0.066)), d, 2.72);
      read(m, X, e, s, "ink", tri(box(u - 0.036, u + 0.036, 0, 0.011)), d, 2.72);
      read(m, X, e, s, "ink", tri(box(u - 0.03, u - 0.018, 0.011, 0.055)), d, 2.72);
      read(m, X, e, s, "ink", tri(box(u - 0.002, u + 0.024, 0.022, 0.04)), d, 2.72);
    }
    read(m, X, e, s, "ink", middle(text, 0.085, 0.045, 0.016, 0.015), d, 2.59);
  }
  if (car === "ted") for (const k of [0, 1]) {
    // the wheelchair and bicycle signs, white on blue, behind the first door's
    const d = c.doors[0]![1] + 0.85 + k * 0.3;
    read(m, X, e, s, "signBlue", tri(box(-0.13, 0.13, -0.13, 0.13)), d, 3.02);
    for (const u of k ? [-0.06, 0.06] : [0]) read(m, X, e, s, "white", tri(disc(u, -0.04, 0.045, 0.045, 8)), d, 3.02, 0.009);
    read(m, X, e, s, "white", tri(box(-0.035, 0.02, 0.0, 0.085)), d, 3.02, 0.012);
  }
}

function sidePaint(m: MeshBuilder, X: At, e: number, s: number, car: PuyumaCar, number: string, length: number): void {
  const c = CARS[car];
  m.scope("stripes", () => stripes(m, X, s, car, length));
  m.scope("emblem", () => read(m, X, e, s, "emblemBlue", EMBLEM, c.emblem, 1.63));
  m.scope("number", () => {
    // the prefix is the car's weight class; the TEM's letter is written small
    const at = number.indexOf("A") > 0 ? number.indexOf("A") : number.indexOf("B"), w = 0.062, g = 0.03;
    const total = strokeWidth(number, w, g), h = 0.105, y = 1.225;
    const big = at > 0 ? number.slice(0, at) : number, rest = at > 0 ? number.slice(at + 1) : "";
    read(m, X, e, s, "emblemBlue", letters(big, h, w, g, 0.017, -total / 2), c.emblem, y);
    if (at > 0) {
      read(m, X, e, s, "emblemBlue", letters(number.slice(at, at + 1), h * 0.6, w * 0.8, g, 0.013, -total / 2 + at * (w + g)), c.emblem, y);
      read(m, X, e, s, "emblemBlue", letters(rest, h, w, g, 0.017, -total / 2 + (at + 1) * (w + g)), c.emblem, y);
    }
  });
  m.scope("displays", () => { for (const d of c.displays) { paint(m, X, s, "gasket", box(d[0], d[1], 3.075, 3.25), 0.004); paint(m, X, s, "display", box(d[0] + 0.02, d[1] - 0.02, 3.093, 3.232), 0.007); } });
  m.scope("signs", () => signs(m, X, e, s, car));
  m.scope("doors", () => {
    for (const d of c.doors) {
      // the seal behind the leaf's edge, which closes the slit round it
      const [y0, y1, w] = [DOOR_Y[0] - 0.01, DOOR_Y[1] + 0.01, 0.05];
      paints(m, X, s, "seamPale", [box(d[0] - 0.01, d[0] + w, y0, y1), box(d[1] - w, d[1] + 0.01, y0, y1), box(d[0] + w, d[1] - w, y0, y0 + w), box(d[0] + w, d[1] - w, y1 - w, y1)], -0.012);
      // the rain strip over the leaf, the gold threshold under it
      paint(m, X, s, "seamPale", box(d[0] - 0.08, d[1] + 0.08, 3.215, 3.232), 0.004);
      block(m, "gold", Math.min(X(d[0] + 0.08), X(d[1] - 0.08)), Math.max(X(d[0] + 0.08), X(d[1] - 0.08)), 1.168, 1.196, ...side(s, 1.4, 1.474));
      block(m, "redSill", Math.min(X(d[0]), X(d[1])), Math.max(X(d[0]), X(d[1])), 1.15, 1.168, ...side(s, 1.4, 1.468));
    }
  });
  if (car === "ted") {
    m.scope("crew door", () => {
      const y0 = 1.2, y1 = 3.12, d0 = 3.2, d1 = 3.79, w = 0.012;
      paints(m, X, s, "seamPale", [box(d0 - w, d0, y0, y1), box(d1, d1 + w, y0, y1), box(d0 - w, d1 + w, y1, y1 + w)], 0.0025);
      paint(m, X, s, "gasket", box(3.31, 3.67, 2.255, 2.985), 0.0045);
      paint(m, X, s, "glass", box(3.34, 3.64, 2.285, 2.955), 0.009);
      paint(m, X, s, "seam", box(d0 + 0.01, d1 - 0.01, 1.205, 1.232), 0.009);
      paint(m, X, s, "seam", box(d0 + 0.01, d1 - 0.01, 1.252, 1.268), 0.009);
      paint(m, X, s, "handle", box(3.68, 3.76, 1.9, 2.08), 0.012);
      for (const d of [3.12, 3.87]) {
        const z = (y: number): number => edgeAt(HALF, y) + 0.035;
        m.rod("rail", [X(d), 1.36, s * z(1.36)], [X(d), 2.62, s * z(2.62)], 0.013, 6);
        for (const y of [1.37, 2.61]) m.rod("rail", [X(d), y, s * (z(y) - 0.05)], [X(d), y, s * z(y)], 0.012, 5);
      }
    });
    m.scope("script", () => {
      const k = scriptOf(s);
      paints(m, X, s, "script", k.body, 0.0065);
      paints(m, X, s, "scriptDark", k.glass, 0.0175);
    });
    // a sleeve behind the joint of nose and body
    paint(m, X, s, "white", box(JOIN - 0.06, JOIN + 0.06, BODY.B + 0.01, 3.4), -0.007);
    paint(m, X, s, "white", box(JOIN - 0.008, JOIN + 0.06, 3.4, BODY.C - 0.012), -0.004);
  }
}

// ---------------------------------------------------------------------------
// the roof

/** A closed shell along the car: sections [d, half width, eaves, crown] of eight points, joined. */
function shell(m: MeshBuilder, X: At, mats: readonly string[], sections: ReadonlyArray<ReadonlyArray<number>>): void {
  const ring = (q: ReadonlyArray<number>): Ring => {
    const w = q[1]!, a = q[2]!, c = q[3]!, foot = 3.6;
    return [[-w, foot], [w, foot], [w, a], [w * 0.66, a + (c - a) * 0.72], [w * 0.24, c], [-w * 0.24, c], [-w * 0.66, a + (c - a) * 0.72], [-w, a]];
  };
  for (let i = 0; i + 1 < sections.length; i++) {
    const a = sections[i]!, b = sections[i + 1]!, xa = X(a[0]!), xb = X(b[0]!), end = i === 0 || i + 2 === sections.length;
    if (xa < xb) m.sweep(mats[i]!, "x", ring(a), xa, ring(b), xb, end); else m.sweep(mats[i]!, "x", ring(b), xb, ring(a), xa, end);
  }
}
function cooler(m: MeshBuilder, X: At, q: ReadonlyArray<number>): void {
  const [d0, d1, d2, d3] = [q[0]!, q[1]!, q[2]!, q[3]!], k = Math.sign(d1 - d0), E = 3.92, T = 4.05;
  m.scope("case", () => shell(m, X, ["coolerDome", "coolerDome", "coolerDome", "coolerLid", "coolerCase", "coolerLid", "coolerLid"], [
    [d0, 0.72, 3.71, 3.74], [d0 + k * 0.28, 0.86, 3.79, 3.89], [d0 + k * 0.68, 0.94, 3.86, 4.0], [d1 - k * 0.3, 0.97, E - 0.02, T], [d1, 0.97, E, T], [d2, 0.97, E, T], [d2 + k * 0.4, 0.93, 3.83, 3.95], [d3, 0.84, 3.71, 3.74],
  ]));
  const at = (a: number, b: number): Pt => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  m.scope("louvres", () => {
    for (const s of [1, -1]) {
      // the mesh in the case's side, the number plate's panel, the feet and lifting eyes
      const mesh = at(d1 + k * 0.32, d1 + k * 1.22), plate = at(d1 + k * 1.38, d1 + k * 1.95), zf = s * 0.985;
      block(m, "coolerFrame", ...mesh, 3.795, 3.905, ...side(s, 0.95, 0.982));
      for (let i = 0; i < 3; i++) m.facets("slot", [[mesh[0] + 0.03, 3.812 + i * 0.03, zf], [mesh[1] - 0.03, 3.812 + i * 0.03, zf], [mesh[1] - 0.03, 3.828 + i * 0.03, zf], [mesh[0] + 0.03, 3.812 + i * 0.03, zf], [mesh[1] - 0.03, 3.828 + i * 0.03, zf], [mesh[0] + 0.03, 3.828 + i * 0.03, zf]], [0, 0, s]);
      block(m, "coolerLid", ...plate, 3.775, 3.905, ...side(s, 0.95, 0.985));
      for (const f of [0.12, 0.72, 1.32, 1.98]) block(m, "footWhite", ...at(d1 + k * (f - 0.07), d1 + k * (f + 0.07)), 3.57, 3.735, ...side(s, 0.96, 1.05));
      // three dark panels in the lid's slope
      const z0 = 0.93, z1 = 0.665, y = (z: number): number => E + ((T - E) * 0.72 * (0.97 - z)) / (0.97 * 0.34) + 0.003;
      for (let i = 0; i < 3; i++) {
        const [a, b] = at(d1 + k * (0.2 + i * 0.36), d1 + k * (0.2 + i * 0.36 + 0.32));
        const p: Vec3[] = [[a, y(z0), s * z0], [b, y(z0), s * z0], [b, y(z1), s * z1], [a, y(z1), s * z1]];
        m.facets("coolerPanel", [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [0, 0.96, 0.27 * s]);
      }
    }
  });
}
function vent(m: MeshBuilder, X: At, q: Pt): void {
  const d0 = q[0], d1 = q[1];
  shell(m, X, ["ventWhite", "ventWhite", "ventWhite"], [[d0, 0.74, 3.72, 3.75], [d0 + 0.28, 0.82, 3.86, 3.95], [d1 - 0.28, 0.82, 3.86, 3.95], [d1, 0.74, 3.72, 3.75]]);
  const a = Math.min(X(d0 + 0.32), X(d1 - 0.32)), b = Math.max(X(d0 + 0.32), X(d1 - 0.32));
  for (const s of [1, -1]) {
    block(m, "slot", a, b, 3.745, 3.855, ...side(s, 0.8, 0.826));
    for (const y of [3.775, 3.81]) block(m, "coolerLid", a + 0.02, b - 0.02, y, y + 0.012, ...side(s, 0.82, 0.834));
  }
}

/** An insulator's stack of ribs from y0 to y1, one closed skin. */
function insulator(m: MeshBuilder, mat: string, x: number, z: number, y0: number, y1: number, r: number, ribs: number): void {
  const h = (y1 - y0) / ribs, core = ngon(8, r * 0.62, 0, x, z), rib = ngon(8, r, 0, x, z);
  m.cap(mat, core, y0, false);
  for (let i = 0; i < ribs; i++) {
    m.loft(mat, core, y0 + h * i, rib, y0 + h * (i + 0.35), false);
    m.loft(mat, rib, y0 + h * (i + 0.35), core, y0 + h * (i + 1), i === ribs - 1);
  }
}
/** The TEP's high-voltage gear between its front end and the pantograph: arresters, the switch box, the circuit breaker, the copper leads and the grey cable. */
function highVoltage(m: MeshBuilder, X: At): void {
  const C = BODY.C, foot = C - 0.12, span = (a: number, b: number): Pt => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  m.scope("switch box", () => {
    block(m, "caseGrey", ...span(0.1, 0.62), C - 0.02, 4.16, 0.12, 0.72);
    for (let i = 0; i < 5; i++) block(m, "slot", ...span(0.085, 0.1), 3.86 + i * 0.055, 3.885 + i * 0.055, 0.18, 0.66);
    for (const d of [0.18, 0.54]) block(m, "footWhite", ...span(d - 0.04, d + 0.04), foot, C - 0.02, 0.18, 0.66);
  });
  m.scope("arresters", () => {
    insulator(m, "insulatorGrey", X(0.34), -0.35, foot, 4.27, 0.085, 9);
    insulator(m, "insulatorGrey", X(0.72), -0.35, foot, 4.12, 0.08, 7);
    m.rod("brass", [X(0.34), 4.27, -0.35], [X(0.34), 4.3, -0.35], 0.06, 8);
  });
  m.scope("circuit breaker", () => {
    m.prism("footWhite", ngon(10, 0.2, 0, X(1.45), 0), foot, C + 0.02);
    insulator(m, "insulatorBrown", X(1.45), 0, C + 0.02, 3.95, 0.19, 3);
    m.prism("terminal", ngon(10, 0.15, 0, X(1.45), 0), 3.945, 3.985);
    insulator(m, "insulatorBrown", X(1.45), 0, 3.985, 4.16, 0.19, 4);
    m.prism("terminal", ngon(10, 0.14, 0, X(1.45), 0), 4.155, 4.185);
    m.cap("terminal", ngon(10, 0.15, 0, X(1.45), 0), 3.945, false);
    m.cap("terminal", ngon(10, 0.14, 0, X(1.45), 0), 4.155, false);
  });
  m.scope("leads", () => {
    const run = (mat: string, r: number, p: ReadonlyArray<Vec3>): void => { for (let i = 0; i + 1 < p.length; i++) m.rod(mat, p[i]!, p[i + 1]!, r, 6); };
    run("copper", 0.018, [[X(2.35), 4.07, 0.1], [X(1.95), 4.14, 0.05], [X(1.45), 4.17, 0]]);
    run("copper", 0.018, [[X(1.45), 4.17, 0], [X(1.15), 4.2, -0.05], [X(0.8), 4.2, -0.2], [X(0.55), 4.21, -0.3], [X(0.34), 4.29, -0.35]]);
    run("copper", 0.016, [[X(0.8), 4.2, -0.2], [X(0.72), 4.12, -0.35]]);
    run("copper", 0.016, [[X(1.15), 4.2, -0.05], [X(0.8), 4.18, 0.25], [X(0.6), 4.15, 0.4]]);
    run("cableGrey", 0.035, [[X(1.32), 3.72, 0.42], [X(1.27), 3.9, 0.42], [X(1.12), 4.0, 0.42], [X(0.97), 4.0, 0.42]]);
    run("wiper", 0.028, [[X(0.97), 4.0, 0.42], [X(0.75), 3.9, 0.42], [X(0.6), 3.83, 0.42]]);
  });
}
/** The four brown insulators round the kit's plain ones, and their feet, under the pantograph's frame, drawn about the pantograph's centre. */
export function pantographGear(m: MeshBuilder, x: number, C: number): void {
  for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) {
    insulator(m, "insulatorBrown", x + dx, z, C - 0.1, C + 0.27, 0.125, 5);
    block(m, "footWhite", x + dx - 0.09, x + dx + 0.09, C - 0.16, C - 0.02, z - 0.09, z + 0.09);
  }
}

function roof(m: MeshBuilder, X: At, car: PuyumaCar): void {
  const c = CARS[car];
  c.coolers.forEach((q, i) => m.scope(`air conditioner ${i + 1}`, () => cooler(m, X, q)));
  m.scope("vents", () => { for (const q of c.vents) vent(m, X, q); });
  if (car === "tep") m.scope("high voltage", () => highVoltage(m, X));
  if (car === "ted") m.scope("aerial", () => {
    // the small black aerial over the cab
    const [a, b] = [Math.min(X(3.9), X(4.25)), Math.max(X(3.9), X(4.25))];
    block(m, "footWhite", a, b, 3.7, 3.83, -0.16, 0.16);
    m.loft("wiper", [[a + 0.03, 0.13], [b - 0.03, 0.13], [b - 0.03, -0.13], [a + 0.03, -0.13]], 3.83, [[a + 0.06, 0.1], [b - 0.06, 0.1], [b - 0.06, -0.1], [a + 0.06, -0.1]], 3.95);
  });
}

// ---------------------------------------------------------------------------
// under the floor

const HEM = BODY.B - 0.006;
/** A case from d0 to d1 hung at the hem, its two faces with lids, louvred fans or the inverter's leaning covers. */
function equipment(m: MeshBuilder, X: At, d0: number, d1: number, y0: number, kind: Kind): void {
  const x0 = Math.min(X(d0), X(d1)), x1 = Math.max(X(d0), X(d1)), hw = 1.33, L = x1 - x0;
  const mat = kind === "pale" ? "casePale" : "caseGrey";
  m.sweep(mat, "x", [[-hw + 0.05, y0], [hw - 0.05, y0], [hw, y0 + 0.05], [hw, HEM], [-hw, HEM], [-hw, y0 + 0.05]], x0, [[-hw + 0.05, y0], [hw - 0.05, y0], [hw, y0 + 0.05], [hw, HEM], [-hw, HEM], [-hw, y0 + 0.05]], x1);
  for (const s of [1, -1]) {
    const face = (mt: string, u0: number, u1: number, v0: number, v1: number, off: number): void => {
      const z = s * (hw + off);
      m.facets(mt, [[u0, v0, z], [u1, v0, z], [u1, v1, z], [u0, v0, z], [u1, v1, z], [u0, v1, z]], [0, 0, s]);
    };
    // the fan guards are on the left side of the TEMB alone, the inverter's covers on the right
    const own: Kind = kind === "fans" && s > 0 ? "plain" : kind === "inverter" && s < 0 ? "panel" : kind;
    if (own === "fans") {
      block(m, "caseLid", x0 + 0.02, x1 - 0.02, y0 + 0.04, HEM - 0.1, ...side(s, hw - 0.02, hw + 0.05));
      const n = 7;
      for (let i = 0; i < n; i++) face("slot", x0 + 0.08, x1 - 0.08, y0 + 0.1 + (i * (HEM - y0 - 0.28)) / n, y0 + 0.1 + ((i + 0.62) * (HEM - y0 - 0.28)) / n, 0.053);
      for (let i = 1; i < 4; i++) face("caseGrey", x0 + 0.08 + ((L - 0.16) * i) / 4 - 0.01, x0 + 0.08 + ((L - 0.16) * i) / 4 + 0.01, y0 + 0.1, HEM - 0.18, 0.056);
    } else if (own === "inverter") {
      // two covers leaning out toward the foot
      for (const k of [0, 1]) {
        const a = x0 + 0.42 + (k * (L - 0.84)) / 2 + 0.008, b = x0 + 0.42 + ((k + 1) * (L - 0.84)) / 2 - 0.008;
        const q: Ring = [[hw - 0.03, y0 - 0.03], [hw + 0.12, y0 - 0.03], [hw + 0.12, HEM - 0.2], [hw + 0.02, HEM - 0.08], [hw - 0.03, HEM - 0.08]];
        const ring: Ring = s > 0 ? q : q.map((p): [number, number] => [-p[0], p[1]]).reverse();
        m.sweep("caseLid", "x", ring, a, ring, b);
        face("slot", a + 0.05, b - 0.05, y0 - 0.005, y0 + 0.03, 0.124);
        face("warning", a + 0.45, a + 0.6, y0 + 0.2, y0 + 0.31, 0.124);
      }
      for (const u of [x0 + 0.2, x1 - 0.2]) face("warning", u - 0.09, u + 0.09, y0 + 0.13, y0 + 0.22, 0.004);
    } else {
      const n = own === "panel" ? 2 : 1, w = L / n;
      for (let i = 0; i < n; i++) {
        const a = x0 + i * w + 0.03, b = x0 + (i + 1) * w - 0.03;
        block(m, kind === "pale" ? "casePale" : "caseLid", a, b, y0 + 0.09, HEM - 0.05, ...side(s, hw - 0.02, hw + 0.016));
        for (const x of [a + 0.07, b - 0.07]) for (const y of [y0 + 0.13, HEM - 0.12]) face("slot", x - 0.016, x + 0.016, y - 0.02, y + 0.02, 0.02);
        if (own === "panel") face("warning", (a + b) / 2 - 0.055, (a + b) / 2 + 0.055, y0 + 0.2, y0 + 0.27, 0.02);
        if (kind === "pale") { const ex = (a + b) / 2, r = 0.17; m.facets("caseLid", tri(disc(ex, y0 + 0.33, r, r, 12)).map((p): Vec3 => [p[0], p[1], s * (hw + 0.02)]), [0, 0, s]); }
      }
    }
  }
}
function underfloor(m: MeshBuilder, X: At, car: PuyumaCar, length: number): void {
  const c = CARS[car], front = car === "ted" ? JOIN : 0;
  const bar = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const a = c.trucks[0] + 1.75, b = c.trucks[1] - 1.75;
  // the frame's middle beam with the ducts and pipes along it
  bar("under", a, b, 0.6, HEM - 0.004, -0.9, 0.9);
  for (const s of [1, -1]) {
    const p = side(s, 1.28, 1.35), q = side(s, 0.95, 1.05);
    bar("under", front + 0.05, length - 0.05, 0.9, HEM + 0.001, p[0], p[1]);
    bar("caseDark", a, b, 0.74, 0.82, q[0], q[1]);
    // the yellow lifting brackets over the bogies' middles
    for (const d of c.trucks) { const z = side(s, 1.2, 1.4); bar("jackYellow", d - 0.17, d + 0.17, 0.79, HEM - 0.003, z[0], z[1]); bar("slot", d - 0.1, d + 0.1, 0.83, HEM - 0.05, ...side(s, 1.35, 1.404)); }
    // the steps at the car's ends
    for (const d of car === "ted" ? [length - 0.45] : [length - 0.9, ...(car === "tep" ? [] : [0.5])]) {
      const x = X(d), z = side(s, 1.24, 1.32);
      for (const dx of [-0.16, 0.16]) block(m, "caseGrey", x + dx - 0.015, x + dx + 0.015, 0.3, 0.9, z[0], z[1]);
      for (const y of [0.3, 0.58]) block(m, "caseGrey", x - 0.145, x + 0.145, y, y + 0.03, z[0], z[1]);
    }
  }
  c.cases.forEach((k) => equipment(m, X, k[0], k[1], k[2], k[3]));
  for (const t of c.tanks) {
    const x = X(t[0]), r = t[1], y = HEM - r - 0.1, o = ngon(10, r, 0, x, y), i = ngon(10, r * 0.7, 0, x, y);
    for (const s of [1, -1]) {
      extrude(m, "caseGrey", "z", o, side(s, 0.6, 1.2));
      if (s > 0) m.sweep("caseLid", "z", o, 1.2, i, 1.27); else m.sweep("caseLid", "z", i, -1.27, o, -1.2);
      for (const dx of [-r * 0.6, r * 0.6]) block(m, "under", x + dx - 0.02, x + dx + 0.02, y, HEM, ...side(s, 0.75, 1.15));
    }
  }
}

/** The end walls' white fairing panels beside the gangway, the rain pipes at the corners, the red tail reflectors. */
function endWalls(m: MeshBuilder, X: At, ds: ReadonlyArray<Pt>): void {
  m.scope("end panels", () => {
    for (const d of ds) for (const s of [1, -1]) {
      const [a, b] = [Math.min(X(d[0]), X(d[0] + d[1] * 0.12)), Math.max(X(d[0]), X(d[0] + d[1] * 0.12))];
      block(m, "white", a, b, 1.45, 2.65, ...side(s, 1.12, 1.4));
      m.rod("white", [X(d[0] + d[1] * 0.05), 1.0, s * 1.36], [X(d[0] + d[1] * 0.05), 3.4, s * 1.24], 0.035, 6);
      for (const y of [2.8, 3.05, 3.3]) block(m, "footWhite", a, b - (b - a) * 0.4, y, y + 0.025, ...side(s, 0.95, 1.16));
    }
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, car: PuyumaCar, number: string, bodyLength: number): void {
  const end = car === "ted", from = end ? JOIN : 0, length = bodyLength + from;
  const X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1));
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, car, number, length)); });
  m.scope("roof", () => roof(m, X, car));
  m.scope("underfloor", () => underfloor(m, X, car, length));
  endWalls(m, X, end ? [[length, 1]] : [[0, -1], [length, 1]]);
}

// ---------------------------------------------------------------------------
// the ND-742 bogie (its photographs square on): the frame's beam high over the axles and dropped to a
// deep bolster plate between them, axle boxes in their rubber springs, the long yaw damper across
// one half, the air spring under the body, plate wheels

export const BOGIE = { half: 1.1, r: 0.43 } as const;

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 20, half = BOGIE.half, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8)); // the tread over the game's rails, not the real 1,067 mm
      m.facets("wheelPlate", tri(disc(x, ay, r * 0.84, r * 0.84, 16)).map((p): Vec3 => [p[0], p[1], s * 0.804]), [0, 0, s]);
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.82, 1.0);
      for (const e of [-1, 1]) {
        // the beam: level over the axle, dipping to the bolster plate
        const top: readonly Pt[] = [[0, 0.74], [0.5, 0.78], [0.78, 0.86], [1.42, 0.86]], low: readonly Pt[] = [[0, 0.52], [0.42, 0.54], [0.72, 0.68], [1.42, 0.7]];
        for (let i = 0; i < 3; i++) {
          const q: Ring = [[xc + e * low[i]![0], low[i]![1]], [xc + e * low[i + 1]![0], low[i + 1]![1]], [xc + e * top[i + 1]![0], top[i + 1]![1]], [xc + e * top[i]![0], top[i]![1]]];
          extrude(m, "bogieFrame", "z", e > 0 ? q : q.slice().reverse(), z);
        }
        const x = xc + e * half;
        m.scope("axle box", () => {
          extrude(m, "bogieFrame", "z", ngon(10, 0.2, 0, x, ay), side(s, 0.79, 1.0));
          extrude(m, "bogieLight", "z", ngon(10, 0.125, 0, x, ay), side(s, 1.0, 1.06));
          // the rubber springs either side of the box, under the beam
          for (const dx of [-0.24, 0.24]) {
            m.prism("rubberSpring", ngon(6, 0.088, Math.PI / 6, x + dx, s * 0.915), 0.4, 0.69, false);
            m.prism("bogieLight", ngon(6, 0.103, Math.PI / 6, x + dx, s * 0.915), 0.361, 0.4);
            m.cap("bogieLight", ngon(6, 0.103, Math.PI / 6, x + dx, s * 0.915), 0.361, false);
          }
          block(m, "bogieFrame", x - 0.29, x + 0.29, 0.3, 0.36, ...side(s, 0.82, 0.98));
        });
        block(m, "caseDark", xc + e * (half - 0.55) - 0.06, xc + e * (half - 0.55) + 0.06, 0.32, 0.56, ...side(s, 0.45, 0.8));
      }
      m.scope("bolster plate", () => {
        extrude(m, "bogieLight", "z", [[xc - 0.5, 0.17], [xc - 0.2, 0.17], [xc - 0.08, 0.27], [xc + 0.12, 0.27], [xc + 0.24, 0.17], [xc + 0.55, 0.17], [xc + 0.55, 0.42], [xc + 0.3, 0.6], [xc - 0.3, 0.6], [xc - 0.5, 0.42]], side(s, 0.98, 1.03));
        for (const q of [[-0.41, 0.25], [-0.41, 0.36], [-0.28, 0.25], [0.32, 0.25], [0.45, 0.25], [0.32, 0.36], [0.45, 0.36]]) m.facets("bogieFrame", tri(disc(xc + q[0]!, q[1]!, 0.03, 0.03, 6)).map((p): Vec3 => [p[0], p[1], s * 1.034]), [0, 0, s]);
      });
      m.scope("yaw damper", () => {
        m.rod("damper", [xc + 0.14, 0.5, s * 1.13], [xc + 0.62, 0.48, s * 1.13], 0.062, 8);
        m.rod("bogieLight", [xc + 0.62, 0.48, s * 1.13], [xc + 0.9, 0.465, s * 1.13], 0.045, 8);
        block(m, "bogieLight", xc + 0.02, xc + 0.15, 0.42, 0.6, ...side(s, 1.03, 1.18));
      });
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(14, q, 0, xc, s * 0.94);
        m.cap("rubberSpring", at(0.27), 0.7, false);
        m.loft("rubberSpring", at(0.27), 0.7, at(0.34), 0.8, false);
        m.loft("rubberSpring", at(0.34), 0.8, at(0.31), 0.91, false);
        m.cap("spring", at(0.35), 0.91, false);
        m.prism("spring", at(0.35), 0.91, HEM);
      });
    }
    for (const x of [-0.28, 0.28]) block(m, "bogieFrame", xc + x - 0.11, xc + x + 0.11, 0.42, 0.68, -0.83, 0.83);
  });
  m.scope("drive", () => { for (const e of [-1, 1]) { const c = ngon(6, 0.21, 0, xc + e * (half - 0.36), 0.44); m.sweep("caseDark", "z", c, -0.45, c, 0.45); } });
}

/** The brackets from the body down to the yaw dampers, on the body. */
export function bogieBrackets(m: MeshBuilder, X: At, trucks: readonly number[]): void {
  m.scope("bogie brackets", () => {
    for (const d of trucks) for (const s of [1, -1]) {
      const x = X(d) + 0.94;
      extrude(m, "bogieLight", "z", [[x - 0.06, 0.4], [x + 0.06, 0.4], [x + 0.19, HEM], [x - 0.19, HEM]], side(s, 1.09, 1.19));
    }
  });
}
