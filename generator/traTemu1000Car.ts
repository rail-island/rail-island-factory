// The TEMU1000 "Taroko"'s cars behind the nose (traTemu1000Nose.ts): the marks on the sides, the
// eaves over the bogies, the tent-shaped air conditioners, the pantograph car's high-voltage gear,
// the underfloor equipment and the tilting bogie, from the photographs in
// assets/tra-temu1000/SOURCES.md. The end car is measured by d behind the tip, the intermediate
// cars by d behind the end wall facing the unit's own cab.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { box, disc, threes, type At } from "./traTemu2000Skin.ts";
import { emblem } from "./traTemu2000Car.ts";
import { BODY, fan, HALF, JOIN, paint, paints } from "./traTemu1000Skin.ts";

/** The three kinds of car: the driving trailer TED, the motor car TEM, the pantograph trailer TEP. */
export type TarokoCar = "ted" | "tem" | "tep";
type Kind = "panel" | "pale" | "plain" | "grille" | "fan";

interface CarSpec {
  doors: ReadonlyArray<Pt>;
  /** The main windows and the two with an opening light. */
  windows: ReadonlyArray<Pt>;
  vents: ReadonlyArray<Pt>;
  /** A window blanked with a panel. */
  blank?: Pt;
  emblem: number;
  displays: ReadonlyArray<Pt>;
  /** The side lamps under the roof: [d, how many]. */
  lamps: ReadonlyArray<Pt>;
  /** The eaves over the bogies: from the steep end to the end that runs out. */
  eaves: ReadonlyArray<Pt>;
  /** The air conditioners: the narrow end, and which way the wide end lies. */
  coolers: ReadonlyArray<Pt>;
  /** On their wide part the grille comes next to the narrow part, not behind the label panel. */
  grilleFirst: boolean;
  /** Cases under the floor: from, to, foot, lids or bars, kind; the air reservoirs along the car: from, to, radius. */
  cases: ReadonlyArray<readonly [number, number, number, number, Kind]>;
  tanks: ReadonlyArray<readonly [number, number, number]>;
  trucks: readonly [number, number];
  seats: readonly [string, string];
}
const row = (n: number, from: number, pitch: number, w: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [from + i * pitch, from + i * pitch + w]);

export const CARS: Record<TarokoCar, CarSpec> = {
  ted: {
    doors: [[6.46, 7.57], [20.42, 21.53]], windows: [[4.44, 5.18], [8.26, 8.98], ...row(7, 11.4, 1.115, 0.71)], vents: [[10.3, 10.95], [19.25, 19.87]],
    emblem: 11.65, displays: [[10.03, 11.05], [17.85, 18.93]], lamps: [[11.64, 2], [16.1, 1]], eaves: [[4.0, 6.4], [19.2, 16.6]],
    coolers: [[8.3, 1], [16.0, 1]], grilleFirst: false,
    cases: [[8.25, 9.2, 0.35, 1, "plain"], [9.4, 12.1, 0.36, 2, "pale"], [12.4, 13.3, 0.35, 1, "panel"], [13.4, 13.65, 0.45, 1, "plain"], [13.95, 14.4, 0.42, 1, "panel"], [14.5, 14.85, 0.5, 1, "plain"]],
    tanks: [[15.15, 16.6, 0.25]], trucks: [4.6, 18.75], seats: ["1-20", "21-36"],
  },
  tem: {
    doors: [[0.475, 1.6], [18.73, 19.85]], windows: row(11, 5.06, 1.114, 0.72), vents: [[4.0, 4.65], [17.35, 17.98]], blank: [2.43, 3.17],
    emblem: 9.93, displays: [[3.78, 4.85], [16.0, 17.05]], lamps: [[9.9, 2], [14.3, 1]], eaves: [[2.4, 4.95], [17.7, 15.1]],
    coolers: [[6.6, 1], [14.35, 1]], grilleFirst: false,
    cases: [[5.0, 5.8, 0.3, 1, "plain"], [5.95, 6.2, 0.6, 1, "plain"], [7.5, 8.45, 0.33, 2, "panel"], [8.47, 9.6, 0.4, 1, "pale"], [9.9, 10.7, 0.35, 1, "panel"], [11.1, 13.0, 0.4, 2, "grille"], [13.5, 14.9, 0.4, 2, "grille"]],
    tanks: [[6.4, 7.2, 0.25]], trucks: [2.92, 17.07], seats: ["1-26", "27-52"],
  },
  tep: {
    doors: [[0.43, 1.57], [18.68, 19.785]], windows: row(10, 6.2, 1.115, 0.72), vents: [[5.15, 5.75], [17.43, 18.03]], blank: [3.4, 4.1],
    emblem: 10.07, displays: [[4.92, 5.95], [16.07, 17.13]], lamps: [[10.0, 2], [14.4, 1]], eaves: [[2.3, 4.9], [17.75, 15.1]],
    coolers: [[18.95, -1], [11.35, -1]], grilleFirst: true,
    cases: [[6.0, 6.8, 0.4, 1, "plain"], [7.5, 7.9, 0.5, 1, "plain"], [8.6, 9.5, 0.4, 3, "panel"], [9.62, 10.55, 0.3, 1, "fan"], [10.9, 12.55, 0.33, 3, "panel"], [12.75, 13.25, 0.4, 1, "plain"], [13.4, 14.8, 0.3, 1, "pale"], [14.95, 15.15, 0.45, 1, "plain"]],
    tanks: [], trucks: [2.92, 17.07], seats: ["1-24", "25-48"],
  },
};
/** The window rows: the main one and the opening lights'; the doors' sill, head and window. */
export const WINDOW_ROWS: ReadonlyArray<readonly [number, number]> = [[1.965, 2.585], [1.99, 2.565]];
export const DOOR_Y: readonly [number, number, number, number] = [1.005, 3.06, 2.0, 2.78];

// ---------------------------------------------------------------------------
// the sides

/** Loose triangles read from the left, [u, v] from (d, y): on side s of a car whose front lies at e. */
function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, tris: ReadonlyArray<readonly [number, number]>, d: number, y: number, proud = 0.005): void {
  for (const t of threes(tris)) paint(m, X, s, mat, t.map(([u, v]): Pt => [d - s * e * u, y + v]), proud);
}
/** A word centred on its place, its letters leaning by `lean`. */
const word = (text: string, h: number, w: number, gap: number, stroke: number, lean = 0): Pt[] =>
  strokeText(text, -strokeWidth(text, w, gap) / 2, 0, h, w, gap, false, stroke).map(([u, v]): Pt => [u + v * lean, v]);
const EMBLEM: readonly Pt[] = emblem().map(([u, v]): Pt => [u * 0.88, v * 0.98]);

/** The body's lower edge standing out over a bogie: steep at one end, running out to nothing at the other. */
function eave(m: MeshBuilder, X: At, e: number, s: number, q: Pt): void {
  const k = Math.sign(q[1] - q[0]), L = Math.abs(q[1] - q[0]), y1 = 1.13, z = (y: number): number => edgeAt(HALF, y);
  // [from the steep end, how far it stands out, its foot]
  const cut: ReadonlyArray<readonly [number, number, number]> = [[0, 0.004, BODY.B], [0.16, 0.055, 0.935], [L * 0.62, 0.05, 0.95], [L, 0.004, BODY.B]];
  const at = (c: readonly [number, number, number]): Vec3[] => { const x = X(q[0] + k * c[0]); return [[x, y1, s * (z(y1) + 0.001)], [x, c[2], s * (z(BODY.B) + c[1])], [x, c[2], s * (z(BODY.B) - 0.03)]]; };
  for (let i = 0; i + 1 < cut.length; i++) {
    const a = at(cut[i]!), b = at(cut[i + 1]!), steep = i === 0 ? k * e : i === 1 ? 0 : -0.1 * k * e;
    m.facets("white", [a[0]!, b[0]!, b[1]!, a[0]!, b[1]!, a[1]!], [steep, 0.1, s]);
    m.facets("under", [a[1]!, b[1]!, b[2]!, a[1]!, b[2]!, a[2]!], [0, -1, 0]);
    m.facets("under", [a[2]!, b[2]!, [b[2]![0], BODY.B, b[2]![2]], a[2]!, [b[2]![0], BODY.B, b[2]![2]], [a[2]![0], BODY.B, a[2]![2]]], [0, 0, -s]);
  }
}

function sidePaint(m: MeshBuilder, X: At, e: number, s: number, car: TarokoCar, number: string): void {
  const c = CARS[car];
  m.scope("emblem", () => read(m, X, e, s, "ink", EMBLEM, c.emblem, 1.47));
  m.scope("number", () => read(m, X, e, s, "ink", word(number, 0.1, 0.066, 0.028, 0.016, 0.25), c.emblem, 1.135));
  m.scope("displays", () => { for (const d of c.displays) { paint(m, X, s, "gasket", box(d[0], d[1], 2.92, 3.075), 0.004); paint(m, X, s, "display", box(d[0] + 0.025, d[1] - 0.025, 2.942, 3.053), 0.007); } });
  m.scope("side lamps", () => {
    for (const l of c.lamps) for (const y of l[1] > 1 ? [2.945, 3.035] : [2.985]) block(m, "gasket", X(l[0]) - 0.045, X(l[0]) + 0.045, y - 0.03, y + 0.03, ...side(s, 1.39, 1.435));
  });
  m.scope("eaves", () => { for (const q of c.eaves) eave(m, X, e, s, q); });
  m.scope("opening lights", () => {
    // the bar across, the frame round the two panes
    for (const w of c.vents) paints(m, X, s, "ventFrame", [box(w[0] + 0.012, w[1] - 0.012, 2.29, 2.325), box(w[0] + 0.012, w[0] + 0.036, 2.02, 2.535), box(w[1] - 0.036, w[1] - 0.012, 2.02, 2.535)], 0.015);
  });
  const k = c.blank;
  if (k) m.scope("blank window", () => { paint(m, X, s, "gasket", box(k[0], k[1], 1.985, 2.57), 0.004); paint(m, X, s, "bandPanel", box(k[0] + 0.014, k[1] - 0.014, 1.999, 2.556), 0.007); });
  m.scope("doors", () => {
    c.doors.forEach((d, i) => {
      // the seal behind the leaf's edge, which closes the slit round it
      const [y0, y1, w] = [DOOR_Y[0] + 0.002, DOOR_Y[1] + 0.008, 0.05];
      paints(m, X, s, "seam", [box(d[0] - 0.008, d[0] + w, y0, y1), box(d[1] - w, d[1] + 0.008, y0, y1), box(d[0] + w, d[1] - w, y0, y0 + w), box(d[0] + w, d[1] - w, y1 - w, y1)], -0.012);
      // the rain strip on the roof's edge
      paint(m, X, s, "seamPale", box(d[0] - 0.12, d[1] + 0.1, 3.245, 3.272), 0.004);
      // the leaf's red notice, the seat numbers under their two characters beside the window, on the car's middle side
      const dm = (d[0] + d[1]) / 2, at = i === 0 ? d[1] - 0.16 : d[0] + 0.16;
      paint(m, X, s, "noticeRed", box(dm - 0.18, dm + 0.18, 2.975, 3.02), 0.0125);
      paint(m, X, s, "white", box(dm - 0.165, dm + 0.165, 2.99, 3.005), 0.015);
      for (const u of [-0.05, 0.05]) read(m, X, e, s, "noticeRed", [...fan(box(u - 0.036, u + 0.036, 0.06, 0.072)), ...fan(box(u - 0.036, u + 0.036, 0, 0.012)), ...fan(box(u - 0.006, u + 0.006, 0.012, 0.06))], at, 2.735, 0.0125);
      read(m, X, e, s, "noticeRed", word(c.seats[i]!, 0.062, 0.034, 0.013, 0.011), at, 2.645, 0.0125);
    });
  });
  if (car === "ted") m.scope("wheelchair sign", () => {
    const d = CARS.ted.doors[0]![1] - 0.16;
    read(m, X, e, s, "signBlue", [...fan(disc(-0.01, 0.13, 0.022, 0.022, 7)), ...fan(box(-0.022, 0.004, 0.03, 0.11)), ...fan(box(-0.022, 0.06, 0.03, 0.05)), ...fan([[0.045, 0.05], [0.075, -0.035], [0.095, -0.03], [0.062, 0.05]])], d, 2.86, 0.0125);
    read(m, X, e, s, "signBlue", [0, 1, 2, 3, 4, 5].flatMap((i): Pt[] => { const a = Math.PI * (0.75 + i * 0.2), b = a + Math.PI * 0.2, r = 0.06, q = 0.044; return fan([[r * Math.cos(a), r * Math.sin(a)], [r * Math.cos(b), r * Math.sin(b)], [q * Math.cos(b), q * Math.sin(b)], [q * Math.cos(a), q * Math.sin(a)]]); }), d, 2.88, 0.0125);
  });
  // the notes and marks along the lower edge
  m.scope("notes", () => {
    for (const q of c.eaves) read(m, X, e, s, "noticeRed", [[-0.03, 0.045], [0.03, 0.045], [0, 0]], q[0] + Math.sign(q[1] - q[0]) * 0.75, 1.15);
  });
  // a sleeve behind the joint of nose and body
  if (car === "ted") {
    paint(m, X, s, "white", box(JOIN - 0.06, JOIN + 0.06, BODY.B + 0.01, 3.3), -0.007);
    paint(m, X, s, "white", box(JOIN - 0.008, JOIN + 0.06, 3.3, BODY.C - 0.012), -0.004);
  }
}

// ---------------------------------------------------------------------------
// the roof

/** An air conditioner under its tent-shaped cover: the narrow part toward one end, the wide one with a grille and a label panel in each slope. */
function cooler(m: MeshBuilder, X: At, from: Pt, grilleFirst: boolean): void {
  const FOOT = 3.42, E = 3.62, T = 3.975, n = 0.6, w = 0.94, r = 0.24, k = from[1];
  // where its ridge begins, the narrow part ends, the wide one begins, its slope ends, the wide end
  const q = [0, 0.7, 0.92, 1.14, 3.6, 4.35].map((l) => from[0] + k * l);
  // [d, half width at the eave, ridge's half width, ridge]
  const cut: ReadonlyArray<readonly [number, number, number, number]> = [[q[0]!, 0.36, 0.3, E + 0.01], [q[1]!, 0.56, r, T], [q[2]!, n, r, T], [q[3]!, w, r, T], [q[4]!, w, r, T], [q[5]!, 0.6, 0.45, E + 0.01]];
  const ring = (c: readonly [number, number, number, number]): Ring => [[-c[1], FOOT], [c[1], FOOT], [c[1], E], [c[2], c[3]], [-c[2], c[3]], [-c[1], E]];
  const mats: readonly string[] = ["cooler", "cooler", "cooler", "coolerWide", "cooler"];
  m.scope("cover", () => {
    for (let i = 0; i + 1 < cut.length; i++) {
      const a = ring(cut[i]!), b = ring(cut[i + 1]!), xa = X(cut[i]![0]), xb = X(cut[i + 1]![0]), end = i === 0 || i + 2 === cut.length;
      if (xa < xb) m.sweep(mats[i]!, "x", a, xa, b, xb, end); else m.sweep(mats[i]!, "x", b, xb, a, xa, end);
    }
  });
  m.scope("panels", () => {
    const L = Math.abs(q[4]! - q[3]!), l = Math.hypot(w - r, T - E), ny = (w - r) / l, nz = (T - E) / l;
    for (const s of [1, -1]) {
      // [along the wide part, up the slope], off it
      const at = (u: number, v: number, off: number): Vec3 => [X(q[3]! + k * u), E + (T - E) * v + ny * off, s * (w + (r - w) * v + nz * off)];
      const on = (mat: string, u0: number, u1: number, v0: number, v1: number, off: number): void => { const p = [at(u0, v0, off), at(u1, v0, off), at(u1, v1, off), at(u0, v1, off)]; m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [0, ny, s * nz]); };
      const g = grilleFirst ? 0.1 : L - 0.1 - L * 0.52, p0 = grilleFirst ? L * 0.62 + 0.05 : 0.12, bar = grilleFirst ? L * 0.23 : 0.07;
      on("coolerFrame", g, g + L * 0.52, 0.06, 0.95, 0.003);
      for (let i = 0; i < 7; i++) on("slot", g + 0.05, g + L * 0.52 - 0.05, 0.13 + i * 0.11, 0.13 + i * 0.11 + 0.075, 0.007);
      on("coolerPanel", p0, p0 + L * 0.31, 0.06, 0.95, 0.003);
      on("coolerLabel", p0 + 0.3 - (grilleFirst ? 0.2 : 0), p0 + 0.58 - (grilleFirst ? 0.2 : 0), 0.35, 0.72, 0.007);
      on("slot", p0 + bar, p0 + bar + 0.09, 0.3, 0.75, 0.007);
      // the clamps along the eave, the seam between the parts
      for (const u of [0.15, L - 0.15]) { const x = X(q[3]! + k * u); block(m, "coolerFrame", x - 0.05, x + 0.05, 3.44, 3.57, ...side(s, w - 0.02, w + 0.03)); }
      
    }
    const x = X(q[1]! + k * 0.2);
    m.facets("slot", [[x - 0.07, T + 0.003, -0.1], [x + 0.07, T + 0.003, -0.1], [x + 0.07, T + 0.003, 0.1], [x - 0.07, T + 0.003, -0.1], [x + 0.07, T + 0.003, 0.1], [x - 0.07, T + 0.003, 0.1]], [0, 1, 0]);
  });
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
/** The TEP's gear between its front end and the air conditioners: the pantograph's grid frame, the switch box, the breaker, the pipes. */
function highVoltage(m: MeshBuilder, X: At): void {
  const span = (a: number, b: number): Pt => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  const run = (mat: string, r: number, p: ReadonlyArray<Vec3>): void => { for (let i = 0; i + 1 < p.length; i++) m.rod(mat, p[i]!, p[i + 1]!, r, 6); };
  m.scope("frame", () => {
    // held clear of the tilting body on posts from the bogie: two long beams, two cross beams, the stage over the car's end
    for (const z of [-0.78, 0.78]) { block(m, "gearDark", ...span(0.75, 4.6), 3.6, 3.68, z - 0.05, z + 0.05); for (const d of [1.0, 2.4, 4.3]) block(m, "gearDark", ...span(d - 0.05, d + 0.05), 3.3, 3.61, z - 0.04, z + 0.04); }
    for (const d of [0.8, 1.9, 4.5]) block(m, "gearDark", ...span(d - 0.06, d + 0.06), 3.612, 3.7, -0.73, 0.73);
    block(m, "gearDark", ...span(0.3, 0.74), 3.62, 3.67, -0.7, 0.7);
  });
  m.scope("switch box", () => {
    block(m, "gearCase", ...span(4.95, 6.45), 3.47, 3.96, -0.05, 0.85);
    const x = X(4.95), e = Math.sign(X(0) - X(1));
    for (const z of [0.18, 0.6]) for (let i = 0; i < 5; i++) block(m, "slot", ...span(4.94, 4.95), 3.57 + i * 0.075, 3.615 + i * 0.075, z - 0.17, z + 0.17);
    m.rod("gearDark", [x + e * 0.02, 3.56, 0.4], [x + e * 0.02, 3.93, 0.4], 0.014, 5);
    m.rod("gearCase", [X(5.2), 3.97, 0.4], [X(5.75), 3.97, 0.4], 0.12, 8);
  });
  m.scope("breaker", () => {
    insulator(m, "insulatorDark", X(6.6), -0.4, 3.45, 4.12, 0.17, 7);
    insulator(m, "insulatorDark", X(5.6), -0.5, 3.45, 3.95, 0.15, 5);
    run("cable", 0.028, [[X(6.95), 3.5, 0.2], [X(6.9), 4.08, 0.2], [X(6.72), 4.2, 0.2], [X(6.45), 4.2, 0.05]]);
    run("cable", 0.028, [[X(6.8), 3.5, 0.5], [X(6.76), 3.98, 0.5], [X(6.6), 4.08, 0.45], [X(6.2), 4.06, 0.3]]);
    run("gearDark", 0.03, [[X(6.6), 4.13, -0.4], [X(5.6), 4.12, -0.5], [X(5.0), 4.0, -0.4], [X(4.4), 3.93, -0.3]]);
    run("cable", 0.035, [[X(4.7), 3.56, 0.9], [X(3.4), 3.56, 0.9]]);
  });
  m.scope("resistor", () => { for (let i = 0; i < 4; i++) block(m, "gearDark", ...span(2.0, 4.4), 3.72 + i * 0.055, 3.738 + i * 0.055, -0.62, -0.5); });
  m.scope("arrester", () => { insulator(m, "insulatorWhite", X(1.25), 0.5, 3.66, 4.02, 0.105, 7); block(m, "gearDark", ...span(1.12, 1.38), 4.02, 4.07, 0.4, 0.6); });
}
/** The white-ribbed insulators round the kit's plain ones, under the pantograph's frame, drawn about its centre. */
export function pantographGear(m: MeshBuilder, x: number, C: number): void {
  for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) insulator(m, "insulatorWhite", x + dx, z, C - 0.06, C + 0.27, 0.105, 7);
}

function roof(m: MeshBuilder, X: At, car: TarokoCar): void {
  const c = CARS[car];
  c.coolers.forEach((q, i) => m.scope(`air conditioner ${i + 1}`, () => cooler(m, X, q, c.grilleFirst)));
  if (car === "tep") m.scope("high voltage", () => highVoltage(m, X));
  if (car === "ted") m.scope("aerial", () => {
    // the low white aerial over the cab, to the right of the middle
    const z = Math.sign(X(0) - X(1)) * 0.25;
    const o = ngon(8, 0.11, 0, X(3.0), z), i = ngon(8, 0.06, 0, X(3.0), z);
    m.prism("white", o, 3.47, 3.58, false);
    m.loft("white", o, 3.58, i, 3.62);
  });
}

// ---------------------------------------------------------------------------
// under the floor

const HEM = BODY.B - 0.006;
/** A case from d0 to d1 hung at the hem, its two faces with `n` lids, wire guards or a fan's round guard. */
function equipment(m: MeshBuilder, X: At, d0: number, d1: number, y0: number, n: number, kind: Kind): void {
  const x0 = Math.min(X(d0), X(d1)), x1 = Math.max(X(d0), X(d1)), hw = kind === "fan" ? 1.0 : 1.14, L = x1 - x0;
  block(m, kind === "pale" ? "caseGrey" : "caseBrown", x0, x1, y0, HEM, -hw, hw);
  for (const s of [1, -1]) {
    const face = (mt: string, u0: number, u1: number, v0: number, v1: number, off: number): void => {
      const z = s * (hw + off);
      m.facets(mt, [[u0, v0, z], [u1, v0, z], [u1, v1, z], [u0, v0, z], [u1, v1, z], [u0, v1, z]], [0, 0, s]);
    };
    if (kind === "fan") {
      // the round guard over the blower, its cross of wire
      const x = (x0 + x1) / 2, y = 0.62, ring = ngon(18, 0.34, 0, x, y);
      extrude(m, "caseBrown", "z", ring, side(s, 0.98, 1.12));
      m.facets("slot", fan(disc(x, y, 0.3, 0.3, 18)).map((p): Vec3 => [p[0], p[1], s * 1.123]), [0, 0, s]);
      for (const p of [[0.3, 0.012], [0.012, 0.3]]) { const z = s * 1.127; m.facets("caseLight", [[x - p[0]!, y - p[1]!, z], [x + p[0]!, y - p[1]!, z], [x + p[0]!, y + p[1]!, z], [x - p[0]!, y - p[1]!, z], [x + p[0]!, y + p[1]!, z], [x - p[0]!, y + p[1]!, z]], [0, 0, s]); }
      continue;
    }
    const w = L / n;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * w + 0.025, b = x0 + (i + 1) * w - 0.025;
      if (kind === "grille") {
        // the wire guard standing off its dark mouth
        face("slot", a + 0.05, b - 0.05, y0 + 0.1, HEM - 0.14, 0.003);
        const g = side(s, hw + 0.05, hw + 0.066);
        for (let j = 0; j < 4; j++) { const y = y0 + 0.13 + (j * (HEM - y0 - 0.32)) / 3; block(m, "caseLight", a + 0.04, b - 0.04, y, y + 0.02, g[0], g[1]); }
        for (let j = 0; j < 6; j++) { const x = a + 0.05 + (j * (b - a - 0.12)) / 5; block(m, "caseLight", x, x + 0.018, y0 + 0.1, HEM - 0.15, ...side(s, hw + 0.03, hw + 0.05)); }
        for (const x of [a + 0.05, b - 0.07]) block(m, "caseLight", x, x + 0.02, HEM - 0.17, HEM - 0.15, ...side(s, hw - 0.01, hw + 0.05));
        continue;
      }
      block(m, kind === "pale" ? "casePale" : "caseLight", a, b, y0 + 0.03, HEM - 0.04, ...side(s, hw - 0.02, hw + 0.016));
      for (const x of [a + 0.08, b - 0.08]) { face("slot", x - 0.012, x + 0.012, HEM - 0.17, HEM - 0.06, 0.019); face("slot", x - 0.02, x + 0.02, y0 + 0.08, y0 + 0.13, 0.019); }
      if (kind !== "plain") face("caseGrey", (a + b) / 2 - 0.06, (a + b) / 2 + 0.06, y0 + 0.24, y0 + 0.33, 0.019);
    }
  }
}
function underfloor(m: MeshBuilder, X: At, car: TarokoCar, length: number): void {
  const c = CARS[car], front = car === "ted" ? JOIN : 0;
  const bar = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const a = c.trucks[0] + 1.75, b = c.trucks[1] - 1.75;
  bar("under", a, b, 0.62, HEM - 0.004, -0.86, 0.86);
  for (const s of [1, -1]) {
    const p = side(s, 1.14, 1.2), q = side(s, 0.9, 0.98);
    bar("under", front + 0.05, length - 0.05, 0.93, HEM + 0.001, p[0], p[1]);
    bar("caseGrey", a, b, 0.72, 0.79, q[0], q[1]);
    // the step well's box under each door and the iron step below it
    for (const d of c.doors) {
      const m0 = (d[0] + d[1]) / 2 + (d === c.doors[0] && car !== "ted" ? -0.06 : d === c.doors[1] ? 0.06 : 0), z = side(s, 0.875, 1.235), t = side(s, 1.0, 1.2);
      bar("stepBox", m0 - 0.41, m0 + 0.41, 0.66, 0.925, z[0], z[1]);
      bar("caseLight", m0 - 0.42, m0 + 0.42, 0.9, 0.93, ...side(s, 1.2, 1.246));
      for (const u of [-0.16, 0.16]) bar("caseGrey", m0 + u - 0.02, m0 + u + 0.02, 0.33, 0.665, t[0], t[1]);
      bar("caseLight", m0 - 0.18, m0 + 0.18, 0.3, 0.335, t[0], t[1]);
    }
  }
  c.cases.forEach((k) => equipment(m, X, k[0], k[1], k[2], k[3], k[4]));
  for (const t of c.tanks) for (const s of [1, -1]) {
    // a reservoir along the car, its domed ends
    const [x0, x1] = [Math.min(X(t[0]), X(t[1])), Math.max(X(t[0]), X(t[1]))], o = ngon(12, t[2], 0, s * 0.9, 0.7), i = ngon(12, t[2] * 0.6, 0, s * 0.9, 0.7);
    m.sweep("caseLight", "x", i, x0, o, x0 + 0.09); m.sweep("caseLight", "x", o, x0 + 0.09, o, x1 - 0.09, false); m.sweep("caseLight", "x", o, x1 - 0.09, i, x1);
    for (const x of [x0 + 0.25, x1 - 0.25]) block(m, "under", x - 0.025, x + 0.025, 0.9, HEM, ...side(s, 0.88, 1.12));
  }
}

/** The end walls: white over the body's bands, with handrails, the pale fairing round the gangway's foot. */
function endWalls(m: MeshBuilder, X: At, e: number, ds: ReadonlyArray<Pt>): void {
  m.scope("end walls", () => {
    for (const d of ds) {
      const x = X(d[0]) + e * d[1] * -0.004, out = -e * d[1];
      const half = HALF.filter((h) => h[0] >= 1.02 && h[0] < BODY.C).map((h): Pt => [h[1] - 0.145, h[0] - (h[0] > 3.4 ? 0.02 : 0)]);
      const p = [...half, ...half.slice().reverse().map(([z, y]): Pt => [-z, y])];
      m.facets("white", fan(p).map((q): Vec3 => [x, q[1], q[0]]), [out, 0, 0]);
      for (const s of [1, -1]) for (const y of [1.3, 1.62, 2.72]) {
        m.rod("handrail", [x + out * 0.05, y, s * 0.92], [x + out * 0.05, y, s * 1.2], 0.013, 4);
        for (const z of [0.93, 1.19]) m.rod("handrail", [x - out * 0.01, y, s * z], [x + out * 0.05, y, s * z], 0.01, 4);
      }
    }
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, car: TarokoCar, number: string, bodyLength: number): void {
  const end = car === "ted", from = end ? JOIN : 0, length = bodyLength + from;
  const X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1));
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, car, number)); });
  m.scope("roof", () => roof(m, X, car));
  m.scope("underfloor", () => underfloor(m, X, car, length));
  endWalls(m, X, e, end ? [[length, 1]] : [[0, -1], [length, 1]]);
}

// ---------------------------------------------------------------------------
// the tilting bogie: axle boxes with coil springs beside them, the tilting beam between the frames
// in a deep trough-shaped link, the yaw damper leaning over one axle; the treads lie on the game's
// rails, the frames outside them

export const BOGIE = { half: 1.125, r: 0.42 } as const;

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 18, half = BOGIE.half, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      m.facets("wheelPlate", fan(disc(x, ay, r * 0.84, r * 0.84, 16)).map((p): Vec3 => [p[0], p[1], s * 0.803]), [0, 0, s]);
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.86, 1.02);
      block(m, "bogieFrame", xc - 0.62, xc + 0.62, 0.5, 0.7, z[0], z[1]);
      for (const e of [-1, 1]) {
        const q: Ring = [[xc + e * 0.6, 0.5], [xc + e * 1.0, 0.7], [xc + e * 1.55, 0.7], [xc + e * 1.55, 0.8], [xc + e * 0.6, 0.72]];
        extrude(m, "bogieFrame", "z", e > 0 ? q : q.slice().reverse(), z);
        const x = xc + e * half;
        m.scope("axle box", () => {
          extrude(m, "bogieFrame", "z", ngon(8, 0.19, 0, x, ay), side(s, 0.83, 1.03));
          extrude(m, "bogieLight", "z", ngon(8, 0.14, 0, x, ay), side(s, 1.03, 1.14));
          extrude(m, "caseDark", "z", ngon(6, 0.07, 0, x, ay), side(s, 1.14, 1.155));
          // the coil spring stands on the box's arm beside it, the vertical damper on the other side
          const xs = x + e * 0.29, xd = x - e * 0.25;
          block(m, "bogieFrame", Math.min(x, xs + e * 0.12), Math.max(x, xs + e * 0.12), 0.27, 0.35, ...side(s, 0.88, 1.06));
          for (let i = 0; i < 3; i++) { const o = ngon(7, 0.115, 0, xs, s * 0.97), y = 0.36 + i * 0.11; m.prism("spring", o, y, y + 0.06); m.cap("spring", o, y, false); }
          m.prism("caseDark", ngon(6, 0.07, 0, xs, s * 0.97), 0.345, 0.7, false);
          m.rod("damper", [xd, 0.3, s * 1.07], [xd, 0.62, s * 1.07], 0.045, 6);
        });
        block(m, "caseDark", xc + e * (half - 0.55) - 0.06, xc + e * (half - 0.55) + 0.06, 0.32, 0.56, ...side(s, 0.55, 0.85));
      }
      m.scope("tilting beam", () => {
        // the trough: two arms leaning in to a foot with its two pins
        const t = side(s, 1.06, 1.14);
        for (const e of [-1, 1]) { const q: Ring = [[xc + e * 0.36, 0.13], [xc + e * 0.5, 0.17], [xc + e * 0.7, 0.55], [xc + e * 0.7, 0.62], [xc + e * 0.52, 0.62], [xc + e * 0.3, 0.32]]; extrude(m, "bogieLight", "z", e > 0 ? q : q.slice().reverse(), t); }
        extrude(m, "bogieLight", "z", [[xc - 0.36, 0.13], [xc + 0.36, 0.13], [xc + 0.3, 0.32], [xc - 0.3, 0.32]], side(s, 1.06, 1.138));
        for (const e of [-1, 1]) extrude(m, "caseDark", "z", ngon(6, 0.055, 0, xc + e * 0.36, 0.23), side(s, 1.14, 1.158));
        extrude(m, "caseDark", "z", [[xc - 0.42, 0.56], [xc + 0.42, 0.56], [xc + 0.52, 0.66], [xc + 0.52, 0.76], [xc - 0.52, 0.76], [xc - 0.52, 0.66]], side(s, 0.8, 1.15));
      });
      m.scope("yaw damper", () => {
        m.rod("damper", [xc + 0.3, 0.83, s * 1.12], [xc + 0.78, 0.87, s * 1.12], 0.058, 8);
        m.rod("bogieLight", [xc + 0.78, 0.87, s * 1.12], [xc + 1.02, 0.89, s * 1.12], 0.04, 6);
        block(m, "bogieLight", xc + 0.2, xc + 0.32, 0.74, 0.9, ...side(s, 1.05, 1.16));
      });
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(12, q, 0, xc - 0.05, s * 0.86);
        m.cap("rubberSpring", at(0.24), 0.755, false);
        m.loft("rubberSpring", at(0.24), 0.755, at(0.29), 0.83, false);
        m.loft("rubberSpring", at(0.29), 0.83, at(0.25), 0.92, false);
        m.cap("spring", at(0.29), 0.92, false);
        m.prism("spring", at(0.29), 0.92, HEM);
      });
    }
    for (const x of [-0.28, 0.28]) block(m, "bogieFrame", xc + x - 0.11, xc + x + 0.11, 0.46, 0.66, -0.87, 0.87);
  });
  m.scope("drive", () => { for (const e of [-1, 1]) { const c = ngon(6, 0.21, 0, xc + e * (half - 0.36), 0.44); m.sweep("caseDark", "z", c, -0.55, c, 0.55); } });
}

/** The brackets from the body down to the yaw dampers, on the body. */
export function bogieBrackets(m: MeshBuilder, X: At, trucks: readonly number[]): void {
  m.scope("bogie brackets", () => {
    for (const d of trucks) for (const s of [1, -1]) block(m, "bogieLight", X(d) + 1.0, X(d) + 1.14, 0.82, HEM, ...side(s, 1.06, 1.18));
  });
}
