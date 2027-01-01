// The cars of Odakyu's 70000 series "GSE" behind the observation nose (odakyuGseNose.ts): the paint
// and lettering, the recessed doors, the roof fairings, the silver underframe covers and the bogies,
// from the same photographs (assets/odakyu-gse/SOURCES.md). End cars are measured by d behind the
// tip, intermediate cars by d behind their front end wall.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { openable, plugMove } from "./doors.ts";
import { type At, BODY, cells, COWL_END, COWL_LIFT, fairingSection, HALF, JOIN, noseHalf, paint, put, rect, type GseLivery } from "./odakyuGseNose.ts";

/** The kinds of car: an observation end car, an intermediate car with its door ahead of its windows, the same with the pantograph, the service car (number 4) with its pantograph. */
export type GseCar = "end" | "plain" | "pantograph" | "service";

// ---------------------------------------------------------------------------
// layout

interface CarSpec {
  /** Passenger doors; the crew door ahead of the joint; the dark window bands and the panes in them. */
  doors: ReadonlyArray<Pt>;
  crew?: Pt;
  bands: ReadonlyArray<Pt>;
  panes: ReadonlyArray<Pt>;
  /** The number beside the door, the company's mark under the windows, the lit display and the small sensor over them. */
  numberAt: number;
  markAt: number;
  display: Pt;
  sensor: number;
  /** The silver covers under the floor, front and rear edge at 0.65 m; the bogies' centres. */
  cover: Pt;
  trucks: Pt;
  /** The roof's fairings: from, to, and where the front one's well for the pantograph ends (0: none). */
  fairings: ReadonlyArray<Pt>;
  well: number;
  louvres: ReadonlyArray<Pt>;
}
/** The panes of a band between its pillars: the dark glass runs past 0.3 m pillars about every 2.05 m. */
const PILLAR = 0.3;
const panesOf = (d0: number, d1: number, n: number): Pt[] => {
  const w = (d1 - d0 - PILLAR * (n - 1)) / n;
  return Array.from({ length: n }, (_, i): Pt => [d0 + i * (w + PILLAR), d0 + i * (w + PILLAR) + w]);
};
const MID = 19.5;

export const CARS: Record<GseCar, CarSpec> = {
  // the pillars' places from the Odawara and the night photographs
  end: {
    doors: [[6.46, 7.04], [18.92, 19.52]], crew: [19.98, 20.4],
    bands: [[JOIN - 0.05, 6.125], [7.345, 17.45]], panes: [[4.16, 6.125], [7.345, 8.36], [8.66, 10.33], [10.63, 12.31], [12.61, 14.45], [14.75, 16.24], [16.5, 17.45]],
    numberAt: 18.5, markAt: 17.5, display: [15.15, 15.8], sensor: 11.45, cover: [6.4, 16.88], trucks: [4.55, 18.35], fairings: [], well: 0, louvres: [[7.3, 7.95], [9.75, 11.2], [18.0, 19.3]],
  },
  plain: {
    doors: [[1.65, 2.25]], bands: [[3.3, 17.95]], panes: panesOf(3.3, 17.95, 8),
    numberAt: 1.32, markAt: 18.2, display: [4.35, 5.0], sensor: 7.6, cover: [4.42, 15.08], trucks: [2.85, 16.65], fairings: [[0.04, 6.6], [14.7, MID - 0.04]], well: 0, louvres: [[0.55, 1.6], [3.3, 4.7], [15.9, 17.3]],
  },
  pantograph: {
    doors: [[1.65, 2.25]], bands: [[3.3, 17.95]], panes: panesOf(3.3, 17.95, 8),
    numberAt: 1.32, markAt: 18.2, display: [4.35, 5.0], sensor: 7.6, cover: [4.42, 15.08], trucks: [2.85, 16.65], fairings: [[0.04, 6.6], [14.7, MID - 0.04]], well: 4.5, louvres: [[4.75, 5.4], [15.9, 17.3]],
  },
  // the Karakida yard photograph: the name and one window ahead of the door, the passengers' windows behind it
  service: {
    doors: [[6.95, 7.55]], bands: [[4.05, 5.35], [8.3, 17.95]], panes: [[4.05, 5.35], ...panesOf(8.3, 17.95, 5)],
    numberAt: 6.35, markAt: 7.95, display: [9.3, 9.95], sensor: 12.4, cover: [4.42, 15.08], trucks: [2.85, 16.65], fairings: [[0.04, 11.6], [14.7, MID - 0.04]], well: 4.9, louvres: [[6.6, 8.0], [15.9, 17.3]],
  },
};
/** The windows' sill and head; the doors' sill and head and their narrow window. */
export const PANE_Y: Pt = [1.842, 2.862];
export const DOOR_Y: readonly [number, number, number, number] = [1.142, 2.945, 2.275, 2.725];
/** Where the pantograph stands: over the car's front end, in the well between the fairing's sides. */
export const PANTOGRAPH_AT = 2.55;

// ---------------------------------------------------------------------------
// paint on the sides

/** Loose triangles read from the left, [u, v] from (d, y), on side s of a car whose front lies at e (`nose`: an end car's, on the nose ahead of its join). */
function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud: number, nose: boolean): void {
  m.facets(mat, tris.map(([u, v]): Vec3 => { const dd = d - s * e * u, yy = y + v; return [X(dd), yy, s * ((nose && dd < JOIN ? Math.min(noseHalf(dd, yy), edgeAt(HALF, yy)) : edgeAt(HALF, yy)) + proud)]; }), [0, 0.05, s]);
}
/** Letters centred on u = 0. */
const letters = (text: string, h: number, w: number, gap: number, stroke: number): Pt[] => strokeText(text, -strokeWidth(text, w, gap) / 2, 0, h, w, gap, false, stroke);
/** The company's mark: a stem with a flag beside it. */
const MARK: readonly Pt[] = [
  [-0.05, -0.065], [-0.015, -0.065], [-0.015, 0.065], [-0.05, -0.065], [-0.015, 0.065], [-0.05, 0.065],
  [0.005, -0.03], [0.17, -0.03], [0.17, 0.0], [0.005, -0.03], [0.17, 0.0], [0.005, 0.0], [0.005, 0.012], [0.12, 0.012], [0.12, 0.03], [0.005, 0.012], [0.12, 0.03], [0.005, 0.03],
];
/** The stretches from d0 to d1 left open by the doors. */
function runs(d0: number, d1: number, gaps: ReadonlyArray<Pt>): Pt[] {
  const out: Pt[] = [];
  let at = d0;
  for (const g of gaps) { if (g[0] > at) out.push([at, g[0]]); at = Math.max(at, g[1]); }
  if (d1 > at) out.push([at, d1]);
  return out;
}

function sidePaint(m: MeshBuilder, X: At, e: number, s: number, car: GseCar, livery: GseLivery, number: string, length: number): void {
  const c = CARS[car], from = car === "end" ? JOIN : 0, ink = livery === "rose" ? "ink" : "white";
  m.scope("lines", () => {
    // broken over the doors, whose leaves carry their own piece
    for (const r of runs(from, length, c.doors)) {
      if (livery === "rose") paint(m, X, s, "line", rect(r[0], r[1], 1.643, 1.693), 0.003);
      else {
        for (const y of [1.3, 1.44]) paint(m, X, s, "white", rect(r[0], r[1], y, y + 0.06), 0.003);
        paint(m, X, s, "grey", rect(r[0], r[1], 1.755, 2.95), 0.003);
      }
    }
  });
  m.scope("window band", () => { for (const b of c.bands) paint(m, X, s, "black", rect(b[0], b[1], PANE_Y[0], PANE_Y[1]), 0.0045); });
  m.scope("displays", () => {
    const [a, b] = [c.display[0], c.display[1]];
    paint(m, X, s, "display", rect(a, b, 3.045, 3.225), 0.005);
    for (let i = 0; i < 3; i++) paint(m, X, s, "displayLit", rect(a + 0.07 + i * 0.19, a + 0.21 + i * 0.19, 3.09, 3.18), 0.008);
    paint(m, X, s, "seam", rect(c.sensor, c.sensor + 0.13, 3.06, 3.16), 0.005);
  });
  m.scope("lettering", () => {
    const put2 = (mat: string, tris: readonly Pt[], d: number, y: number): void => read(m, X, e, s, mat, tris, d, y, 0.006, car === "end");
    if (car === "end" || car === "service") {
      // "ROMANCECAR" in thin strokes with the bold "GSE" at its right end, larger on the service car
      const k = car === "end" ? 1 : 1.75, d = car === "end" ? 5.48 : 2.45, y = livery === "rose" ? 1.515 : 1.545;
      put2("inkDim", letters("ROMANCECAR", 0.092 * k, 0.082 * k, 0.03 * k, 0.011 * k).map(([u, v]): Pt => [u - 0.17 * k, v]), d, car === "end" ? y : 2.2);
      put2(ink, letters("GSE", 0.112 * k, 0.08 * k, 0.018 * k, 0.03 * k).map(([u, v]): Pt => [u + 0.6 * k, v]), d, car === "end" ? y - 0.004 : 2.195);
    }
    put2(ink, letters(number, 0.17, 0.11, 0.03, 0.026), c.numberAt, 2.58);
    put2(ink, MARK, c.markAt, 1.565);
  });
  const crew = c.crew;
  if (crew) m.scope("crew door", () => {
    // the narrow door by the joint, its slit of a window and its step
    const [a, b] = [crew[0], crew[1]], w = 0.018;
    for (const r of [rect(a - w, a, 1.15, 2.84), rect(b, b + w, 1.15, 2.84), rect(a - w, b + w, 2.84, 2.862)]) paint(m, X, s, "doorEdge", r, 0.0045);
    paint(m, X, s, "black", rect(a + 0.12, a + 0.25, 2.0, 2.76), 0.005);
    paint(m, X, s, "glass", rect(a + 0.135, a + 0.235, 2.015, 2.745), 0.008);
    block(m, "stepGrey", Math.min(X(a), X(b)), Math.max(X(a), X(b)), 1.09, 1.135, ...side(s, 1.38, 1.44));
  });
  if (car === "end") m.scope("lifting panel", () => {
    // low over the leading bogie: a hatch with the orange jacking pad between two sockets
    paint(m, X, s, "seam", rect(4.12, 5.62, 0.872, 0.882), 0.003);
    for (const d of [4.12, 5.61]) paint(m, X, s, "seam", rect(d, d + 0.01, 0.78, 0.872), 0.003);
    for (const d of [4.32, 5.1]) paint(m, X, s, "black", Array.from({ length: 8 }, (_, i): Pt => [d + 0.045 * Math.cos((i / 4) * Math.PI), 0.765 + 0.05 * Math.sin((i / 4) * Math.PI)]), 0.004);
    paint(m, X, s, "line", Array.from({ length: 12 }, (_, i): Pt => [4.71 + 0.17 * Math.cos((i / 6) * Math.PI), 0.765 + 0.075 * Math.sin((i / 6) * Math.PI)]), 0.004);
  });
}

// ---------------------------------------------------------------------------
// the doors: a plug leaf standing 4.5 cm inside the skin, its bright red reveal round it

/** A slab on side s from d0 to d1 between two heights, its face `proud` off the skin (negative inside it), t thick, folded at the belly. */
function panel(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, proud: number, t: number): void {
  const ys = [y0, ...[BODY.A, BODY.Y].filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6), y1];
  for (let i = 0; i + 1 < ys.length; i++) {
    const a = ys[i]!, b = ys[i + 1]!, za = s * (edgeAt(HALF, a) + proud), zb = s * (edgeAt(HALF, b) + proud);
    m.slab(mat, [[X(d0), a, za], [X(d1), a, za], [X(d1), b, zb], [X(d0), b, zb]], [0, 0, -s * t]);
  }
}
/** The kit's `drawDoor`: d on the body, the door's window a narrow rounded one. */
export function gseDoor(m: MeshBuilder, b: SliceBody, X: At, s: number, d0: number, d1: number, livery: GseLivery): boolean {
  const [y0, y1, g0, g1] = [DOOR_Y[0], DOOR_Y[1], DOOR_Y[2], DOOR_Y[3]], k = 0.03;
  m.scope("reveal", () => {
    panel(m, X, s, "doorEdge", d0, d0 + k, y0, y1, 0.003, 0.085);
    panel(m, X, s, "doorEdge", d1 - k, d1, y0, y1, 0.003, 0.085);
    panel(m, X, s, "doorEdge", d0 + k, d1 - k, y1 - k, y1, 0.003, 0.085);
    panel(m, X, s, "stepGrey", d0 + k, d1 - k, y0, y0 + k, 0.004, 0.085);
    panel(m, X, s, "stepGrey", d0, d1, y0 - 0.05, y0, 0.012, 0.05);
  });
  const slide = (d0 + d1) / 2 < b.length / 2 ? 1 : -1, dx = X(d0 + slide * (d1 - d0)) - X(d0), a = d0 + k, e = d1 - k, dm = (d0 + d1) / 2;
  openable(m, (mm, o) => mm.moved(plugMove(o, s, dx), () => {
    mm.scope("leaf", () => {
      panel(mm, X, s, "body", a, e, y0 + k, y1 - k, -0.045, 0.025);
      const on = (mat: string, ya: number, yb: number): void => paint(mm, X, s, mat, rect(a, e, ya, yb), -0.042);
      if (livery === "rose") on("line", 1.643, 1.693);
      else { on("white", 1.3, 1.36); on("white", 1.44, 1.5); on("grey", 1.755, y1 - k); }
    });
    mm.scope("glass", () => {
      const pill = (w: number, h: number): Pt[] => Array.from({ length: 16 }, (_, i): Pt => { const t = ((i + 0.5) / 16) * 2 * Math.PI, cy = Math.sin(t) > 0 ? h / 2 - w / 2 : w / 2 - h / 2; return [dm + (w / 2) * Math.cos(t), (g0 + g1) / 2 + cy + (w / 2) * Math.sin(t)]; });
      paint(mm, X, s, "black", pill(0.29, g1 - g0), -0.039);
      paint(mm, X, s, "glass", pill(0.245, g1 - g0 - 0.045), -0.035);
    });
  }));
  return true;
}

// ---------------------------------------------------------------------------
// the roof's fairings

/** A fairing's section at a share k of its height, sinking into the coach's roof. */
const sunk = (k: number, lift: number): Pt[] => fairingSection(lift).map((q, h): Pt => [q[0], h === 0 ? q[1] : q[1] - (1 - k) * (q[1] - (3.5 + (3.68 - 3.5) * (1 - (q[0] / 1.075) ** 2)))]);

/** A fairing over [d, share of its height, lift] stations, its upper surface open over a well: `lids` false draws the sides alone, 0.13 m thick. */
function fairing(m: MeshBuilder, X: At, e: number, at: ReadonlyArray<readonly [number, number, number]>, lids: (d: number) => boolean): void {
  const secs = at.map((q): Pt[] => sunk(q[1], q[2])), N = secs[0]!.length;
  const grid = Array.from({ length: N }, (_, h): Vec3[] => at.map((q, i): Vec3 => [q[0], secs[i]![h]![1], secs[i]![h]![0]]));
  const mid = (j: number): number => (at[j]![0] + at[j + 1]![0]) / 2;
  const skin = cells(grid, (h, j) => (h >= 3 && !lids(mid(j)) ? "" : h < 3 ? "fairing" : "roof"));
  for (const s of [1, -1]) {
    put(m, X, e, skin, s);
    for (let j = 0; j + 1 < at.length; j++) if (!lids(mid(j))) {
      // the wall's flat top and its inner face down to the coach's roof
      const a = X(at[j]![0]), b = X(at[j + 1]![0]), q = secs[j]![3]!, zi = q[0] - 0.05;
      m.facets("fairing", [[a, q[1], s * q[0]], [b, q[1], s * q[0]], [b, q[1], s * zi], [a, q[1], s * q[0]], [b, q[1], s * zi], [a, q[1], s * zi]], [0, 1, 0]);
      m.facets("roof", [[a, q[1], s * zi], [b, q[1], s * zi], [b, 3.55, s * zi], [a, q[1], s * zi], [b, 3.55, s * zi], [a, 3.55, s * zi]], [0, 0, -s]);
      // the wall's end at the car's front
      if (j === 0) for (let h = 0; h < 3; h++) {
        const p = secs[0]![h]!, r = secs[0]![h + 1]!;
        m.facets("fairing", [[a, p[1], s * p[0]], [a, r[1], s * r[0]], [a, r[1], s * zi], [a, p[1], s * p[0]], [a, r[1], s * zi], [a, p[1], s * zi]], [e, 0, 0]);
      }
    }
  }
}
/** End faces where a fairing stops square: at the car's end, and at a well's mouth. */
function fairingEnd(m: MeshBuilder, X: At, d: number, out: number, lift: number, mat: string): void {
  const q = sunk(1, lift), e = Math.sign(X(0) - X(1));
  for (const s of [1, -1]) for (let h = 0; h + 1 < q.length; h++) {
    const a = q[h]!, b = q[h + 1]!, base = (z: number): number => Math.min(3.55, 3.5 + (3.68 - 3.5) * (1 - (z / 1.075) ** 2));
    if (h === q.length - 2) { m.facets(mat, [[X(d), a[1], s * a[0]], [X(d), b[1], 0], [X(d), base(a[0]), s * a[0]], [X(d), base(a[0]), s * a[0]], [X(d), b[1], 0], [X(d), base(0), 0]], [e * out, 0, 0]); continue; }
    if (h === 0) continue;
    m.facets(mat, [[X(d), a[1], s * a[0]], [X(d), b[1], s * b[0]], [X(d), base(b[0]), s * b[0]], [X(d), a[1], s * a[0]], [X(d), base(b[0]), s * b[0]], [X(d), base(a[0]), s * a[0]]], [e * out, 0, 0]);
  }
}
/** A point on the fairing's flat side, t up from its lower fold to its upper one. */
const onSide = (t: number, proud: number, s: number): readonly [number, number] => [3.56 + 0.21 * t + proud * 0.48, s * (1.045 - 0.115 * t + proud * 0.88)];
function sideMark(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, t0: number, t1: number, proud: number): void {
  const a = onSide(t0, proud, s), b = onSide(t1, proud, s);
  m.facets(mat, [[X(d0), a[0], a[1]], [X(d1), a[0], a[1]], [X(d1), b[0], b[1]], [X(d0), a[0], a[1]], [X(d1), b[0], b[1]], [X(d0), b[0], b[1]]], [0, 0.48, s * 0.88]);
}

function roof(m: MeshBuilder, X: At, e: number, car: GseCar, length: number): void {
  const c = CARS[car];
  const straight: Pt[] = [];
  if (car === "end") {
    // from the cab's cowl to the joint, settling to its running height
    m.scope("fairing 1", () => fairing(m, X, e, [[COWL_END, 1, COWL_LIFT], [8.6, 1, 0.01], [length - 0.04, 1, 0]], () => true));
    fairingEnd(m, X, length - 0.04, -1, 0, "fairing");
    straight.push([COWL_END, length - 0.04]);
  } else c.fairings.forEach((f, i) => m.scope(`fairing ${i + 1}`, () => {
    const front = i === 0, T = 1.7, w = front ? c.well : 0;
    // the inner end bends down to the roof as one curved flank
    const slope = [0, 0.3, 0.62, 0.88, 1].map((u, k): readonly [number, number, number] => { const h = [1, 0.93, 0.66, 0.27, 0.02][k]!; return front ? [f[1] - T + u * T, h, 0] : [f[0] + T - u * T, h, 0]; });
    if (front) {
      fairing(m, X, e, [[f[0], 1, 0], ...(w ? [[w, 1, 0] as const] : []), ...slope], (d) => d > w);
      if (w) fairingEnd(m, X, w, 1, 0, "fairing"); else fairingEnd(m, X, f[0], 1, 0, "fairing");
      straight.push([f[0], f[1] - T]);
    } else {
      fairing(m, X, e, [...slope.map((_, k) => slope[slope.length - 1 - k]!), [f[1], 1, 0]], () => true);
      fairingEnd(m, X, f[1], -1, 0, "fairing");
      straight.push([f[0] + T, f[1]]);
    }
  }));
  m.scope("louvres", () => {
    for (const s of [1, -1]) {
      for (const f of straight) {
        // the pressed ribs along the sides, the shadow under their foot, the joints between the panels
        for (const t of [0.3, 0.62]) sideMark(m, X, s, "rib", f[0] + 0.03, f[1] - 0.03, t, t + 0.035, 0.002);
        sideMark(m, X, s, "black", f[0] + 0.02, f[1] - 0.02, -0.02, 0.08, 0.002);
        const n = Math.max(1, Math.round((f[1] - f[0]) / 2.3));
        for (let i = 1; i < n; i++) { const d = f[0] + ((f[1] - f[0]) * i) / n; sideMark(m, X, s, "rib", d - 0.008, d + 0.008, 0.08, 1, 0.003); }
      }
      // groups of slots, four high
      for (const l of c.louvres) {
        const n = Math.round((l[1] - l[0]) / 0.33), w = (l[1] - l[0]) / n;
        for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) sideMark(m, X, s, "black", l[0] + i * w + 0.03, l[0] + (i + 1) * w - 0.03, 0.17 + k * 0.2, 0.27 + k * 0.2, 0.005);
      }
    }
  });
  // the panels' joints across the crown
  m.scope("roof joints", () => {
    const over = (d: number): void => { const q = fairingSection(0); for (const s of [1, -1]) for (let h = 3; h + 1 < q.length; h++) { const a = q[h]!, b = q[h + 1]!, y = 0.004; m.facets("rib", [[X(d - 0.012), a[1] + y, s * a[0]], [X(d + 0.012), a[1] + y, s * a[0]], [X(d + 0.012), b[1] + y, s * b[0]], [X(d - 0.012), a[1] + y, s * a[0]], [X(d + 0.012), b[1] + y, s * b[0]], [X(d - 0.012), b[1] + y, s * b[0]]], [0, 1, 0]); } };
    for (const f of straight) for (let d = Math.max(f[0] + 1.2, car === "end" ? 9 : c.well + 0.6); d < f[1] - 0.2; d += 1.9) over(d);
  });
}

/** The switchgear beside the pantograph in the well: arrester, insulators, the lead to the main fuse. */
export function pantographGear(m: MeshBuilder, x: number, C: number, toward: number): void {
  const post = (px: number, z: number, h: number): void => {
    m.rod("steel", [px, C - 0.06, z], [px, C + 0.03, z], 0.06, 8);
    for (let k = 0; k < 3; k++) m.rod("insulatorGrey", [px, C + 0.03 + k * 0.06, z], [px, C + 0.065 + k * 0.06, z], 0.055, 8);
    m.rod("insulatorGrey", [px, C + 0.02, z], [px, C + h, z], 0.03, 6);
  };
  const a = x + toward * 1.85, b = x - toward * 1.7;
  post(a, 0.38, 0.26); post(a, -0.38, 0.26); post(b, 0.4, 0.3);
  m.rod("steel", [a, C + 0.27, 0.38], [a, C + 0.27, -0.38], 0.016, 6);
  m.rod("steel", [a, C + 0.27, 0.38], [x + toward * 0.62, C + 0.31, 0.44], 0.016, 6);
  block(m, "caseGrey", b - 0.2, b + 0.2, C - 0.05, C + 0.16, -0.5, 0.05);
}

// ---------------------------------------------------------------------------
// below the floor

const HEM = BODY.B - 0.006;
/** The silver covers' section below the apron, [y, half width]. */
const COVER: readonly Pt[] = [[0.17, 1.17], [0.2, 1.235], [0.35, 1.277], [0.53, 1.3145], [0.65, 1.335]];

/** A plate on the coach's lower section from d0 to d1 between two heights, 3 cm thick. */
function apron(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number): void {
  const ys = [y0, ...HALF.map((h) => h[0]).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6), y1];
  for (let i = 0; i + 1 < ys.length; i++) {
    const a = ys[i]!, b = ys[i + 1]!, za = edgeAt(HALF, a), zb = edgeAt(HALF, b);
    m.slab(mat, [[X(d0), a, s * za], [X(d1), a, s * za], [X(d1), b, s * zb], [X(d0), b, s * zb]], [0, 0, -s * 0.03]);
  }
}

function covers(m: MeshBuilder, X: At, e: number, car: GseCar, length: number): void {
  const c = CARS[car], end = car === "end", [c0, c1] = [c.cover[0], c.cover[1]];
  // the red of the end car's nose reaches back low over the leading bogie, to the covers' curved front edge
  const red = 6.9;
  m.scope("apron", () => {
    for (const s of [1, -1]) {
      apron(m, X, s, "body", end ? JOIN : 0, length, 0.85, BODY.B);
      if (end) { apron(m, X, s, "body", JOIN, 6.42, 0.53, 0.65); apron(m, X, s, "body", JOIN, red, 0.65, 0.85); }
      apron(m, X, s, "silver", end ? red : 0, length, 0.65, 0.85);
      paint(m, X, s, "black", rect(end ? red : 0.0, length, 0.845, 0.857), 0.003);
      // the front edge's sweep from the hem of the red up to its foot line
      if (end) {
        const sweep: readonly Pt[] = [[6.36, 0.53], [6.38, 0.6], [6.43, 0.68], [6.52, 0.76], [6.68, 0.825], [6.9, 0.85]];
        for (let i = 0; i + 1 < sweep.length; i++) paint(m, X, s, "silver", [[sweep[i]![0], sweep[i]![1]], [red, sweep[i]![1]], [red, sweep[i + 1]![1]], [sweep[i + 1]![0], sweep[i + 1]![1]]], 0.006);
        for (let i = 0; i + 1 < sweep.length; i++) { const a = sweep[i]!, b = sweep[i + 1]!; m.rod("bevel", [X(a[0]), a[1], s * (edgeAt(HALF, a[1]) + 0.004)], [X(b[0]), b[1], s * (edgeAt(HALF, b[1]) + 0.004)], 0.011, 5); }
      }
    }
  });
  m.scope("covers", () => {
    // each edge slants in toward the foot (the end car's front one stands upright)
    const front = COVER.map(([y]): number => (end ? 6.42 + Math.max(0, 0.35 - y) * 0.35 : c0 + (0.65 - y) * 0.52));
    const rear = COVER.map(([y]): number => c1 - (0.65 - y) * 0.96);
    const grid = COVER.map(([y, z], i): Vec3[] => { const a = front[i]!, b = rear[i]!; return [0, 0.25, 0.5, 0.75, 1].map((t): Vec3 => [a + (b - a) * t, y, z]); });
    const skin = cells(grid, () => "silver"), n = COVER.length - 1;
    for (const s of [1, -1]) {
      put(m, X, e, skin, s);
      // slots along the top, the panels' joints, the row of catches at the foot
      const at = (d: number, w: number, y0: number, y1: number, mat: string, slant: number, proud: number): void => {
        const z = (y: number): number => s * ((y > 0.65 ? edgeAt(HALF, y) : edgeAt(COVER, y)) + proud);
        const ys = [y0, ...[0.35, 0.53, 0.65].filter((y) => y > y0 + 0.01 && y < y1 - 0.01), y1], dx = (y: number): number => d + (y1 - y) * slant;
        for (let i = 0; i + 1 < ys.length; i++) { const p = ys[i]!, q = ys[i + 1]!; m.facets(mat, [[X(dx(p)), p, z(p)], [X(dx(p) + w), p, z(p)], [X(dx(q) + w), q, z(q)], [X(dx(p)), p, z(p)], [X(dx(q) + w), q, z(q)], [X(dx(q)), q, z(q)]], [0, -0.1, s]); }
      };
      const a = c0 + (end ? 0.75 : 0.35), b = c1 - 0.35, k = Math.round((b - a) / 0.62);
      for (let i = 0; i <= k; i++) at(a + ((b - a) * i) / k - 0.035, 0.07, 0.69, 0.755, "slot", 0, 0.004);
      for (let i = 1; i < 6; i++) at(c0 + ((c1 - c0) * i) / 6, 0.014, 0.21, 0.84, "seamPale", 0.12, 0.003);
      for (let i = 0; i <= k; i += 2) at(a + 0.15 + ((b - a - 0.9) * i) / k, 0.045, 0.225, 0.275, "slot", 0, 0.003);
    }
    // the floor between the covers and the walls toward the bogies
    const zf = COVER[0]![1], [f0, r0] = [front[0]!, rear[0]!];
    m.facets("under", [[X(f0), 0.17, zf], [X(r0), 0.17, zf], [X(r0), 0.17, -zf], [X(f0), 0.17, zf], [X(r0), 0.17, -zf], [X(f0), 0.17, -zf]], [0, -1, 0]);
    for (const s of [1, -1]) for (const w of [{ at: front, out: 1 }, { at: rear, out: -1 }]) {
      for (let i = 0; i < n; i++) {
        const p = COVER[i]!, q = COVER[i + 1]!, dp = w.at[i]!, dq = w.at[i + 1]!;
        m.facets("under", [[X(dp), p[0], s * p[1]], [X(dq), q[0], s * q[1]], [X(dq), q[0], 0], [X(dp), p[0], s * p[1]], [X(dq), q[0], 0], [X(dp), p[0], 0]], [w.out * e, 0, 0]);
      }
      const q = COVER[n]!, d = w.at[n]!, z = 1.33;
      m.facets("under", [[X(d), q[0], s * z], [X(d), HEM, s * z], [X(d), HEM, 0], [X(d), q[0], s * z], [X(d), HEM, 0], [X(d), q[0], 0]], [w.out * e, 0, 0]);
    }
  });
  m.scope("end gear", () => {
    // the jumper boxes, pipes and steps under the ends beside the joint
    for (const d of end ? [length - 0.62] : [0.62, length - 0.62]) for (const s of [1, -1]) {
      const x = X(d);
      block(m, "caseDark", x - 0.2, x + 0.2, 0.44, HEM, ...side(s, 0.86, 1.2));
      block(m, "bogieLight", x - 0.09, x + 0.03, 0.34, 0.66, ...side(s, 1.2, 1.26));
      m.rod("rubberSpring", [x + 0.27, HEM, s * 1.02], [x + 0.27, 0.42, s * 1.02], 0.03, 6);
      block(m, "under", x - 0.34, x + 0.34, 0.76, HEM, ...side(s, 0.3, 0.84));
    }
  });
}

/** The red shrouds closing the outline toward the next car, clear of the joint's middle. */
function shrouds(m: MeshBuilder, X: At, ds: ReadonlyArray<Pt>): void {
  m.scope("joint shrouds", () => {
    for (const d of ds) for (const s of [1, -1]) {
      const a = X(d[0]), b = X(d[0] + d[1] * 0.13), pts: ReadonlyArray<Pt> = [[0.95, 1.35], [1.3, 1.4], [1.72, 1.402], [3.0, 1.292], [3.34, 1.215]];
      for (let i = 0; i + 1 < pts.length; i++) {
        const p = pts[i]!, q = pts[i + 1]!;
        m.slab("joint", [[a, p[0], s * p[1]], [b, p[0], s * p[1]], [b, q[0], s * q[1]], [a, q[0], s * q[1]]], [0, 0, -s * 0.05]);
      }
    }
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, livery: GseLivery, car: GseCar, number: string, bodyLength: number): void {
  const end = car === "end", from = end ? JOIN : 0, X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1)), length = bodyLength + from;
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, car, livery, number, length)); });
  m.scope("roof", () => roof(m, X, e, car, length));
  m.scope("underfloor", () => covers(m, X, e, car, length));
  shrouds(m, X, end ? [[length, 1]] : [[0, -1], [length, 1]]);
}

// ---------------------------------------------------------------------------
// the bolsterless bogie: a side beam dropped between the axles, axle boxes on arms with their coil
// springs, the air spring under the floor, plate wheels (the Hakone and Odawara photographs)

export const BOGIE = { half: 1.05, r: 0.43 } as const;

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 18, half = BOGIE.half, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheelPlate", "z", ngon(14, r * 0.82, 0, x, ay), side(s, 0.8, 0.818));
      extrude(m, "wheel", "z", ngon(8, 0.13, 0, x, ay), side(s, 0.818, 0.855));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.88, 1.1);
      const top: readonly Pt[] = [[0, 0.68], [0.36, 0.7], [0.62, 0.78], [0.8, 0.82], [1.28, 0.82]];
      const low: readonly Pt[] = [[0, 0.4], [0.3, 0.4], [0.6, 0.54], [0.8, 0.6], [1.28, 0.62]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map((_, i): [number, number] => { const q = p[e > 0 ? i : p.length - 1 - i]!; return [xc + e * q[0], q[1]]; });
        plate(m, "bogieFrame", at(top), at(low), z[0], z[1]);
        const x = xc + e * half;
        m.scope("axle box", () => {
          extrude(m, "bogieLight", "z", ngon(8, 0.17, Math.PI / 8, x, ay), side(s, 0.86, 1.14));
          extrude(m, "caseDark", "z", ngon(8, 0.09, 0, x, ay), side(s, 1.14, 1.17));
          const arm: Ring = [[x - e * 0.08, ay - 0.1], [x - e * 0.08, ay + 0.1], [xc + e * 0.46, 0.52], [xc + e * 0.46, 0.41]];
          extrude(m, "bogieLight", "z", e > 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 0.93, 1.08));
        });
        m.prism("rubberSpring", ngon(8, 0.115, Math.PI / 8, x, s * 0.99), ay + 0.15, 0.63, false);
        // the pale upright damper at the frame's end, the brake unit inside the wheel
        const xd = xc + e * (half + 0.215);
        m.rod("damper", [xd, 0.33, s * 1.13], [xd, 0.77, s * 1.13], 0.034, 6);
        block(m, "bogieFrame", xd - 0.035, xd + 0.035, 0.7, 0.78, ...side(s, 1.08, 1.16));
        block(m, "bogieFrame", Math.min(x, xd + e * 0.03), Math.max(x, xd + e * 0.03), 0.33, 0.4, ...side(s, 1.0, 1.12));
        block(m, "caseDark", xc + e * (half - 0.6) - 0.07, xc + e * (half - 0.6) + 0.07, 0.34, 0.6, ...side(s, 0.55, 0.88));
      }
      m.rod("damper", [xc - 0.5, 0.52, s * 1.17], [xc + 0.36, 0.52, s * 1.17], 0.042, 8);
      for (const x of [-0.5, 0.36]) block(m, "bogieFrame", xc + x - 0.05, xc + x + 0.05, 0.46, 0.68, ...side(s, 1.09, 1.2));
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(12, q, 0, xc, s * 0.98);
        m.cap("rubberSpring", at(0.24), 0.68, false);
        m.loft("rubberSpring", at(0.24), 0.68, at(0.28), 0.77, false);
        m.loft("rubberSpring", at(0.28), 0.77, at(0.27), 0.86, false);
        m.cap("spring", at(0.32), 0.86, false);
        m.prism("spring", at(0.32), 0.86, HEM);
      });
    }
    for (const x of [-0.3, 0.3]) block(m, "bogieFrame", xc + x - 0.12, xc + x + 0.12, 0.42, 0.67, -0.9, 0.9);
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) { const c = ngon(10, 0.22, 0, xc + e * (half - 0.36), 0.44); m.sweep("caseDark", "z", c, -0.5, c, 0.5); }
  });
}
