// The class 480's cars behind the cab (leoExpressNose.ts): the smooth roof fairings standing flush with
// the sides, the equipment sunk in the well between them, the gold band with its white line, the
// lettering, the skirts, from the photographs in assets/leo-express-480/SOURCES.md. End cars are
// measured by d behind the bumper's corners, middle cars by d behind their front end wall.
//
// The photographs give an end car of about 19.6 m from the bumper to the joint; the model's is 24.25 m
// (its size is kept). Everything ahead of the door stands where it was measured, up to 10.4 m; the
// four windows behind it are spread, and widened, over the longer rest.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { OPENING } from "./sbbFlirtCar.ts";
import { BODY, JOIN, onCab, sweep, type Paint } from "./leoExpressNose.ts";
import { carve, cells, inside, leoExpress2012, leoNow, put, rect, rounded, type At, type Grid, type Tri } from "./leoExpressSkin.ts";

/** `end` leads with Economy behind its cab, `business` ends the train with Premium and Business; between them the second car, the middle one without doors, the fourth turned round. */
export type LeoCar = "end" | "business" | "second" | "middle" | "fourth";
const isEnd = (car: LeoCar): boolean => car === "end" || car === "business";
export const CAR_BODY = 18.9;

// ---------------------------------------------------------------------------
// layout

/** The windows' sill and head; the first behind the cab stands higher, over the motor bogie. */
export const WINDOW: Pt = [1.62, 2.63];
export const HIGH_SILL = 1.98;
/** The leaf: its foot and head, its window's sill, head and width. */
export const DOOR_Y: Pt = [0.79, 3.25];
export const LEAF_GLASS = [1.63, 2.65, 0.65] as const;
const row = (d: number, n: number, w: number, pitch: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [+(d + i * pitch).toFixed(3), +(d + i * pitch + w).toFixed(3)]);
export const END_DOOR: Pt = [9.39, 10.37];
export const END_HIGH: Pt[] = [[5.24, 6.6]];
export const END_LOW: Pt[] = [[6.99, 8.33], ...row(10.82, 4, 2.1, 2.5)];
/** The Premium and Business end: both windows ahead of the door stand high, five behind it. */
export const BUSINESS_HIGH: Pt[] = [[5.24, 6.6], [6.99, 8.4]];
export const BUSINESS_LOW: Pt[] = row(10.82, 5, 2.1, 2.5);
export const SECOND_DOOR: Pt = [12.72, 13.72];
export const SECOND_LOW: Pt[] = [...row(0.6, 4, 1.8, 2.25), ...row(14.25, 2, 1.75, 2.1)];
export const MIDDLE_LOW: Pt[] = row(0.55, 8, 1.95, 2.26);
const turned = (w: Pt): Pt => [+(CAR_BODY - w[1]).toFixed(3), +(CAR_BODY - w[0]).toFixed(3)];
export const FOURTH_DOOR: Pt = turned(SECOND_DOOR);
export const FOURTH_LOW: Pt[] = SECOND_LOW.map(turned).reverse();
/** The gold livery's band under the roof: the white line's foot, the gold's, its head. */
export const STRIPE = [2.784, 2.884, 3.136] as const;

// ---------------------------------------------------------------------------
// paint on the upright sides

/** Convex outlines [d, y] on side s, `proud` off the side. */
function flat(m: MeshBuilder, X: At, s: number, mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void {
  const z = s * (BODY.W + proud), pts: Vec3[] = [];
  for (const poly of polys) for (let i = 1; i + 1 < poly.length; i++) for (const k of [0, i, i + 1]) pts.push([X(poly[k]![0]), poly[k]![1], z]);
  if (pts.length) m.facets(mat, pts, [0, 0, s]);
}
/** Outlines read from their left end, [u, v] from (d, y), on side s of a car whose front lies at e. */
const read = (polys: ReadonlyArray<readonly Pt[]>, e: number, s: number, d: number, y: number): Pt[][] => polys.map((q) => q.map((p): Pt => [d - s * e * p[0], y + p[1]]));
const letters = (text: string, h: number, w: number, gap: number, stroke: number): Pt[][] => {
  const t = strokeText(text, 0, 0, h, w, gap, false, stroke), out: Pt[][] = [];
  for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!].map((p): Pt => [p[0], p[1]]));
  return out;
};
const lean = (polys: Pt[][], k: number): Pt[][] => polys.map((q) => q.map((p): Pt => [p[0] + p[1] * k, p[1]]));
const ring = (d0: number, d1: number, y0: number, y1: number, r: number, w: number): Pt[][] => {
  const a = rounded(d0, d1, y0, y1, r), b = rounded(d0 + w, d1 - w, y0 + w, y1 - w, r - w);
  return a.map((p, i): Pt[] => { const j = (i + 1) % a.length; return [p, a[j]!, b[j]!, b[i]!]; });
};

/** The operator's name between the cab and the door: on the left side after Cerhenice 3 and Ostrava 01, on the right after Praha 4 and the Renfe photograph, where the present name runs on over the cab. */
function name(m: MeshBuilder, X: At, e: number, s: number, paint: Paint): void {
  // the side read from the cab backwards begins at its front end, the other at its rear
  const left = s * e < 0, from = (a: number, b: number): number => (left ? a : b);
  const put = (mat: string, polys: Pt[][], proud: number): void => {
    flat(m, X, s, mat, polys.map((q) => behindJoint(q)).filter((q) => q.length > 2), proud);
    onCab(m, X, e, s, mat, polys.filter((q) => q.some((p) => p[0] < JOIN)));
  };
  m.scope("operator name", () => {
    if (paint === "gold") { flat(m, X, s, "white", read(leoExpress2012(1), e, s, from(4.365, 6.64), 1.18), 0.012); return; }
    const up = from(0, 0.1), d0 = from(2.64, 5.02);
    put("white", read(leoNow("leo", 0.99, 1.13), e, s, from(3.9, 3.87), 1.985 + up), 0.012);
    put("white", read(leoNow("express", 1.04, 1.08), e, s, from(3.86, 3.92), 1.24 + up), 0.012);
    for (const p of [[0.15, 2.53], [0.45, 2.29], [0.75, 2.1]]) flat(m, X, s, "frame", [ngon(16, 0.145, 0, d0 - s * e * p[0]!, p[1]! + up * 0.6).map((q): Pt => [q[0], q[1]])], 0.012);
    // the bar under them, its ends round
    const a: Pt = [0.18, 1.25], b: Pt = [0.68, 1.66], bar: Pt[] = [], w = 0.105, t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (const [c, k] of [[b, -1], [a, 1]] as const) for (let i = 0; i <= 5; i++) { const q = t + (k * Math.PI) / 2 + (i / 5) * Math.PI; bar.push([c[0] + w * Math.cos(q), c[1] + w * Math.sin(q)]); }
    flat(m, X, s, "frame", [bar.map((p): Pt => [d0 - s * e * p[0], p[1] + up * 1.5])], 0.012);
  });
}
/** The part of a convex outline behind the cab's joint. */
function behindJoint(q: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < q.length; i++) {
    const a = q[i]!, b = q[(i + 1) % q.length]!, u = a[0] - JOIN, v = b[0] - JOIN;
    if (u >= 0) out.push(a);
    if (u * v < 0) out.push([JOIN, a[1] + ((b[1] - a[1]) * u) / (u - v)]);
  }
  return out;
}

function sidePaint(m: MeshBuilder, X: At, e: number, s: number, car: LeoCar, paint: Paint): void {
  const end = isEnd(car), door = end ? END_DOOR : car === "second" ? SECOND_DOOR : car === "fourth" ? FOURTH_DOOR : undefined;
  const low = car === "end" ? END_LOW : car === "business" ? BUSINESS_LOW : car === "second" ? SECOND_LOW : car === "fourth" ? FOURTH_LOW : MIDDLE_LOW;
  if (end) {
    if (paint === "gold") m.scope("sweep", () => {
      // black over the level band ahead of the point where the sweep meets it
      flat(m, X, s, "black", [rect(JOIN + 0.004, 5.149, STRIPE[0] - 0.012, STRIPE[2] + 0.008)], 0.003);
      flat(m, X, s, "white", sweep("white", "body"), 0.006);
      flat(m, X, s, "frame", sweep("gold", "body"), 0.006);
    });
    m.scope("service hatch", () => {
      flat(m, X, s, "seam", ring(3.51, 4.52, 1.41, 2.42, 0.17, 0.016), 0.008);
      flat(m, X, s, "slot", [rect(3.86, 4.17, 1.61, 1.77)], 0.008);
      for (let i = 0; i < 6; i++) flat(m, X, s, "seam", [rect(3.885 + i * 0.047, 3.905 + i * 0.047, 1.625, 1.755)], 0.0095);
      flat(m, X, s, "plugYellow", [[[3.965, 2.3], [4.065, 2.3], [4.015, 2.39]]], 0.008);
      for (const y of [1.7, 2.12]) flat(m, X, s, "seam", [rect(3.55, 3.59, y, y + 0.07)], 0.008);
    });
    name(m, X, e, s, paint);
    // the cab's joint down the side
    m.scope("cab joint", () => flat(m, X, s, "slot", [rect(JOIN - 0.008, JOIN + 0.008, BODY.B + 0.01, BODY.S)], 0.009));
  }
  m.scope("windows", () => {
    // the opening upper pane of the first window behind each door
    const w = car === "fourth" ? low[1] : door ? low.find((q) => q[0] > door[1]) : low[2];
    if (w) flat(m, X, s, "paneFrame", [rect(w[0] + 0.03, w[1] - 0.03, 2.27, 2.31)], 0.018);
  });
  m.scope("display", () => {
    // the destination display in the band over one window
    const w = low[car === "end" ? 2 : car === "business" ? 1 : car === "fourth" ? 2 : 3]!, c = (w[0] + w[1]) / 2;
    flat(m, X, s, "slot", [rect(c - 0.68, c + 0.68, 2.905, 3.115)], 0.005);
    flat(m, X, s, "displayPale", [rect(c - 0.645, c + 0.645, 2.935, 3.085)], 0.008);
  });
  if (door) m.scope("door signs", () => {
    // the class beside the door, the pictograms under it, the word at the sill
    const behind = door[1] + 0.06, d = s * e < 0 ? behind + 0.02 : behind + 0.17;
    flat(m, X, s, "white", read(letters(car === "business" ? "1" : "2", 0.21, 0.13, 0.03, 0.035), e, s, d, 2.4), 0.005);
    for (let i = 0; i < 4; i++) flat(m, X, s, "white", [rect(behind + 0.05, behind + 0.15, 1.72 + i * 0.145, 1.82 + i * 0.145)], 0.005);
    if (paint === "gold" && car !== "business") {
      const word = lean(letters("ECONOMY", 0.115, 0.055, 0.02, 0.014), 0.4);
      flat(m, X, s, "white", read(word, e, s, s * e < 0 ? behind + 0.02 : behind + 0.62, 1.32), 0.005);
      flat(m, X, s, "white", read(word, e, s, s * e < 0 ? door[0] + 0.18 : door[1] - 0.18, 1.32), 0.032);
    }
    flat(m, X, s, "signRed", [rect(door[0] - 0.9, door[0] - 0.84, 1.04, 1.16)], 0.005);
  });
  m.scope("data", () => {
    // the grid of small technical lettering along the hem
    for (const k of end ? [11.2, 16.2, 20.4] : [2.2, 8.6, 15.8]) {
      flat(m, X, s, "signGrey", [rect(k, k + 0.42, 0.86, 0.9), rect(k + 0.5, k + 0.62, 0.83, 0.92), rect(k + 0.7, k + 0.98, 0.86, 0.9)], 0.004);
    }
  });
}

// ---------------------------------------------------------------------------
// the roof: smooth fairings between the side's top edge and the crest, the well between them

const CREST: Pt = [4.092, 0.795];
const WELL = 3.955;
const OUTER: Pt[] = [...BODY.roof.filter((p) => p[0] <= 4.071), CREST];
const INNER: Pt[] = [CREST, [4.085, 0.758], [WELL, 0.742], [WELL, 0]];
/** Behind the cab the crown is closed up to here. */
const COWL_END = 2.95;

/** The fairing of one side between two places, [d, y, z]; gold over its crest behind the cab, dying out rearwards. */
function fairing(from: number, to: number, paint: Paint, end: boolean): Tri[] {
  const ds = end ? [from, 6.3, 8.2, to] : [from, to];
  let t = cells(ds.map((d): Vec3[] => OUTER.map((p): Vec3 => [d, p[0], p[1]])), 1, (_i, j) => (j === 0 ? "shoulder" : "roofB"));
  if (t[0]!.n[2] < 0) t = t.map((q) => ({ ...q, n: [-q.n[0], -q.n[1], -q.n[2]] as Vec3 }));
  return end && paint === "gold" ? carve(t, 0, "frame", [[[from, 3.962], [6.3, 3.955], [8.2, 4.2], [from, 4.2]]]) : t;
}
const HALVES = new Map<string, readonly Tri[]>();
const fairingOf = (from: number, to: number, paint: Paint, end: boolean): readonly Tri[] => {
  const k = `${from} ${to} ${paint} ${end}`;
  let t = HALVES.get(k);
  if (!t) HALVES.set(k, (t = fairing(from, to, paint, end)));
  return t;
};

/** Outlines [d, y] on the fairing, pushed out along its slope. */
function onRoof(m: MeshBuilder, X: At, e: number, s: number, skin: readonly Tri[], mat: string, outlines: ReadonlyArray<readonly Pt[]>, proud: number): void {
  put(m, X, e, inside(skin, 0, outlines, mat).map((t) => ({ ...t, p: t.p.map((p): Vec3 => [p[0], p[1] + 0.75 * proud, p[2] + 0.66 * proud]) })), s);
}
/** A panel or slot leaning back as it rises: its foot's span at y0, how far its head lies ahead. */
const leaning = (d0: number, d1: number, y0: number, y1: number, ahead: number): Pt[] => [[d0, y0], [d1, y0], [d1 - ahead, y1], [d0 - ahead, y1]];

function roof(m: MeshBuilder, X: At, e: number, car: LeoCar, length: number, paint: Paint): void {
  const end = isEnd(car), from = end ? JOIN : 0;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const skin = fairingOf(from, length, paint, end);
  const well = (d0: number, d1: number, line: readonly Pt[]): Grid => [d0, d1].map((d) => line.map((p): Vec3 => [d, p[0], p[1]]));
  for (const s of [1, -1]) m.scope(s > 0 ? "fairing right" : "fairing left", () => {
    put(m, X, e, skin, s);
    put(m, X, e, cells(well(end ? COWL_END : 0, length, INNER), 1, () => "roofWell"), s);
    if (end) put(m, X, e, cells(well(JOIN, COWL_END, [CREST, ...BODY.roof.filter((p) => p[1] < 0.75)]), 1, () => (paint === "gold" ? "frame" : "roofB")), s);
    // the dark joint along the fairing's foot, its upright joints
    const lines: Pt[][] = [rect(from + 0.002, length - 0.002, 3.535, 3.552)];
    for (const d of end ? [4.5, 9.6, 14.6, 19.4] : [4.7, 9.6, 14.6]) lines.push(leaning(d, d + 0.014, 3.552, 4.04, 0.16));
    onRoof(m, X, e, s, skin, "slot", lines, 0.003);
    // two fields of six slots behind the cab
    if (end) for (const d of [3.42, 3.7]) for (let i = 0; i < 6; i++) onRoof(m, X, e, s, skin, "slot", [leaning(d + 0.19 - i * 0.012, d + 0.4 - i * 0.012, 3.665 + i * 0.037, 3.687 + i * 0.037, 0.01)], 0.004);
    // panes let into the fairing over the first windows, a slanting air slot behind them; toward the middle of every car a pale louvred pane beside a field of slots
    if (end) {
      for (const p of [[6.42, 7.16], [7.2, 7.94]]) onRoof(m, X, e, s, skin, "roofPane", [leaning(p[0]!, p[1]!, 3.6, 4.02, 0.3)], 0.004);
      onRoof(m, X, e, s, skin, "slot", [leaning(8.05, 8.22, 3.6, 4.03, 0.42)], 0.004);
    }
    const p = car === "fourth" ? 7.2 : end ? 15.6 : 12.4;
    onRoof(m, X, e, s, skin, "louvrePale", [leaning(p, p + 0.95, 3.6, 4.0, 0.3)], 0.004);
    for (let i = 0; i < 6; i++) onRoof(m, X, e, s, skin, "seam", [leaning(p + 0.1 + i * 0.145, p + 0.125 + i * 0.145, 3.61, 3.99, 0.29)], 0.007);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) onRoof(m, X, e, s, skin, "slot", [leaning(p + 1.12 + i * 0.4 - j * 0.07, p + 1.44 + i * 0.4 - j * 0.07, 3.63 + j * 0.09, 3.68 + j * 0.09, 0.03)], 0.004);
  });
  if (end) m.scope("cowl end", () => {
    const x = X(COWL_END), half: Pt[] = [CREST, ...BODY.roof.filter((p) => p[1] < 0.75)], ring: Pt[] = [[WELL, 0.742], [4.085, 0.758], ...half, ...half.slice(0, -1).reverse().map((p): Pt => [p[0], -p[1]]), [4.085, -0.758], [WELL, -0.742]], pts: Vec3[] = [];
    for (let i = 1; i + 1 < ring.length; i++) for (const k of [0, i, i + 1]) pts.push([x, ring[k]![0], ring[k]![1]]);
    m.facets("slot", pts, [-e, 0, 0]);
  });
  for (const d of end ? [length] : [0, length]) m.scope("end wall", () => endWall(m, X, d, d === 0 ? -1 : 1, e));

  /** A grey housing with slanting ends and sides, standing a little over the fairings: its louvred openings, its fans. */
  const housing = (d0: number, d1: number, y1: number, fans: number, mat = "roofPale"): void => {
    const y0 = WELL, hw = 0.725, a = Math.min(X(d0), X(d1)), b = Math.max(X(d0), X(d1));
    const base: Array<[number, number]> = [[a, hw], [b, hw], [b, -hw], [a, -hw]], top: Array<[number, number]> = [[a + 0.35, hw - 0.12], [b - 0.35, hw - 0.12], [b - 0.35, -hw + 0.12], [a + 0.35, -hw + 0.12]];
    m.loft(mat, base, y0 + 0.13, top, y1);
    m.prism(mat, base, y0, y0 + 0.13, false);
    const f = (k: number): number => d0 + (d1 - d0) * k;
    for (let i = 0; i < fans; i++) { const c = f((i + 0.5) / fans); m.prism("slot", ngon(16, 0.36, 0, X(c), 0), y1 - 0.02, y1 + 0.008); m.prism(mat, ngon(8, 0.1, 0, X(c), 0), y1, y1 + 0.02); }
    for (let i = 1; i < fans; i++) cube("seam", f(i / fans) - 0.012, f(i / fans) + 0.012, y1 - 0.02, y1 + 0.006, -hw + 0.13, hw - 0.13);
  };
  const post = (d: number, z: number, h: number): void => {
    m.rod("insulator", [X(d), WELL - 0.01, z], [X(d), WELL + h, z], 0.032, 8);
    for (let k = 0; k < 2; k++) m.rod("insulator", [X(d), WELL + 0.06 + k * 0.08, z], [X(d), WELL + 0.085 + k * 0.08, z], 0.058, 8);
  };
  const line = (d0: number, d1: number, z: number): void => m.rod("chrome", [X(d0), WELL + 0.24, z], [X(d1), WELL + 0.24, z], 0.016, 6);
  /** A smooth black cover from crest to crest, its ends sloping down into the well. */
  const cover = (d0: number, d1: number, y1: number): void => {
    const row = (d: number, up: boolean): Vec3[] => [[d, CREST[0], CREST[1]], ...([[y1 - 0.06, 0.66], [y1 - 0.012, 0.42], [y1, 0]] as Pt[]).map((p): Vec3 => [d, up ? p[0] : WELL - 0.002, p[1]])];
    const t = cells([row(d0, false), row(d0 + 0.5, true), row(d1 - 0.5, true), row(d1, false)], 1, () => "roofB");
    const turned = t.map((q) => (q.n[1] < 0 ? { ...q, n: [-q.n[0], -q.n[1], -q.n[2]] as Vec3 } : q));
    for (const s of [1, -1]) put(m, X, e, turned, s);
  };
  m.scope("roof equipment", () => {
    if (end) {
      // the horns and the aerial behind the cab, pale cases with their hoses, the smooth cover over the first windows
      for (const z of [0.3, -0.3]) { m.rod("slot", [X(3.12), 4.06, z], [X(3.55), 4.06, z], 0.045, 8); m.rod("chrome", [X(3.1), 4.06, z], [X(3.04), 4.06, z], 0.075, 8); }
      cube("roofPale", 3.8, 5.15, WELL, 4.15, -0.62, 0.62);
      for (const z of [0.36, -0.36]) for (const d of [4.05, 4.5]) { m.rod("slot", [X(d), 4.14, z], [X(d + 0.18), 4.215, z], 0.035, 6); m.rod("slot", [X(d + 0.18), 4.215, z], [X(d + 0.42), 4.14, z], 0.035, 6); }
      cover(5.3, 10.4, 4.235);
      cube("roofDark", 10.7, 12.7, WELL, 4.11, -0.66, 0.66); cube("slot", 10.95, 12.45, 4.105, 4.118, -0.5, 0.5);
      housing(13.3, 18.2, 4.215, 2);
      cube("slot", 18.6, 20.3, WELL, 4.05, -0.5, 0.5); for (let i = 0; i < 5; i++) cube("roofDark", 18.75 + i * 0.3, 18.83 + i * 0.3, 4.04, 4.09, -0.48, 0.48);
      // the pantograph's bed over the car's inner end
      cube("roofWell", 20.6, length - 0.05, 3.86, WELL + 0.012, -0.735, 0.735);
      return;
    }
    // each car's air conditioning in its place, the high-voltage line along the well, the raised cable tray at the joint
    const [a, b] = car === "second" ? [9.0, 14.6] : car === "middle" ? [11.3, 16.9] : [4.9, 10.0];
    housing(a, b, 4.215, 2);
    const run: Pt = car === "fourth" ? [10.8, 18.4] : [2.5, a - 0.6];
    cube("roofDark", (run[0] + run[1]) / 2 - 1.1, (run[0] + run[1]) / 2 + 1.1, WELL, 4.06, -0.6, -0.1);
    const n = 3;
    for (let i = 0; i < n; i++) post(run[0] + ((run[1] - run[0]) * i) / (n - 1), 0.4, 0.24);
    line(run[0], run[1], 0.4);
    if (car !== "second") {
      for (const d of [0.3, 1.8]) for (const z of [0.45, -0.45]) cube("slot", d - 0.05, d + 0.05, WELL - 0.01, 4.19, z - 0.05, z + 0.05);
      cube("roofDark", 0.05, 2.05, 4.19, 4.235, -0.6, 0.6);
    }
  });
}

/** A car's inner end over the kit's wall: dark, closed up to the fairings, black deflectors at the corners. */
function endWall(m: MeshBuilder, X: At, d: number, out: number, e: number): void {
  const x = X(d + out * 0.001), half: Pt[] = [...OUTER, [4.085, 0.758], [WELL, 0.742]];
  const ring: Pt[] = [[1.0, BODY.W], ...half, ...[...half].reverse().map((p): Pt => [p[0], -p[1]]), [1.0, -BODY.W]], pts: Vec3[] = [];
  for (let i = 1; i + 1 < ring.length; i++) for (const k of [0, i, i + 1]) pts.push([x, ring[k]![0], ring[k]![1]]);
  m.facets("endDark", pts, [-out * e, 0, 0]);
  for (const s of [1, -1]) {
    const z = side(s, 1.36, 1.41), p = X(d - out * 0.02), q = X(d + out * 0.11);
    block(m, "rubber", Math.min(p, q), Math.max(p, q), 0.66, 3.3, z[0], z[1]);
    m.rod("rubber", [X(d + out * 0.05), 2.95, s * 1.08], [X(d + out * 0.05), 0.95, s * 1.08], 0.025, 6);
  }
}

// ---------------------------------------------------------------------------
// under the floor

function sheet(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], z0: number, z1: number): void {
  const q = poly.map((p): [number, number] => [X(p[0]), p[1]]);
  let sum = 0;
  for (let i = 0; i < q.length; i++) { const a = q[i]!, b = q[(i + 1) % q.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
  extrude(m, mat, "z", sum > 0 ? q : q.map((_, i): [number, number] => q[q.length - 1 - i]!), side(s, z0, z1));
}

/** The skirts closed again outside the motor bogie's arch and ahead of the joints' bogies, the low pan between them. */
function underfloor(m: MeshBuilder, X: At, end: boolean, trucks: readonly number[], length: number): void {
  const H = BODY.skirt, W = BODY.W, B = BODY.B, a = trucks[0]! + OPENING, b = trucks[1]! - OPENING;
  for (const s of [1, -1]) m.scope("skirt", () => {
    if (end) {
      // the arch over the motor bogie: 0.96 m high from 3.47 to 5.33 m, sloping down on both sides
      sheet(m, X, s, "black", [[JOIN, B], [2.62, B], [2.78, 0.75], [3.47, 0.96], [3.47, H], [JOIN, H]], W - 0.045, W);
      sheet(m, X, s, "black", [[3.47, 0.96], [5.33, 0.96], [5.33, H], [3.47, H]], W - 0.045, W);
      sheet(m, X, s, "black", [[5.33, 0.96], [5.68, 0.87], [5.98, B], [a, B], [a, H], [5.33, H]], W - 0.045, W);
    } else sheet(m, X, s, "black", rect(0, a, B, H), W - 0.045, W);
    sheet(m, X, s, "black", rect(b, length, B, H), W - 0.045, W);
    for (const d of end ? [7.4, 14.2] : [4.4, 12.4]) flat(m, X, s, "seam", [ngon(12, 0.07, 0, d, 0.76).map((p): Pt => [p[0], p[1]])], 0.004);
  });
  m.scope("frame", () => {
    const pan: Ring = [[-1.1, 0.46], [1.1, 0.46], [1.3, 0.54], [1.3, B + 0.004], [-1.3, B + 0.004], [-1.3, 0.54]];
    const x0 = Math.min(X(a - 0.02), X(b + 0.02)), x1 = Math.max(X(a - 0.02), X(b + 0.02));
    m.sweep("under", "x", pan, x0, pan, x1);
    // a few cases hanging inboard under it
    for (const d of end ? [12.6, 16.4] : [7.2, 11.4]) block(m, "caseDark", Math.min(X(d), X(d + 1.4)), Math.max(X(d), X(d + 1.4)), 0.3, 0.47, -0.95, 0.95);
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function leoCarFittings(m: MeshBuilder, XB: At, car: LeoCar, bodyLength: number, trucks: readonly number[], paint: Paint): void {
  const end = isEnd(car), from = end ? JOIN : 0;
  const X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1)), length = bodyLength + from;
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, car, paint)); });
  m.scope("roof", () => roof(m, X, e, car, length, paint));
  m.scope("underfloor", () => underfloor(m, X, end, trucks.map((d) => d + from), length));
}
