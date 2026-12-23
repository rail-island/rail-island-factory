// The Renfe S-120's cars behind the nose (esS120Nose.ts): the grey roof standing on the white sides,
// with its hump over the door, the louvred grilles in its shoulders and the low well under the
// pantograph; the black fairings round the joints, the names, the skirt's panels between the bogies and
// the running gear. See docs/models/spain-trains.md.
//
// Measured through the nose's cameras (photo-l04-329 for the roof and the skirts, photo-alvia-120-861
// for the leading bogie) and on photo-renfe-s120-32719577967 (a 121 side-on: the two cars' windows, doors
// and roof panels); d behind the tip (`tip`) on the end car, behind the end wall at +X on the others:
//   the roof's seam y 3.58, crown 4.02 at the cab, 4.2 over the door, slanting down to the well d 17.5 - 19,
//   up again at 26.1; three grilles d 13 - 16.2 and small dark hatches over them
//   an intermediate car's grilles d 9.7 - 13.2, smooth blue-grey panels d 0.8 - 4 and 15.5 - 19.4
//   bogies 5.25 and 23.75, 2.7 m between the axles; pale boxes 0.28 m square over the axles

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import { lerp, type Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { BODY, HOOD, JOIN, ROOF_Y, SKIRT_W } from "./esS120Nose.ts";
import { decal, outline, paint, plaque } from "./esS130Car.ts";
import { RENFE_WIDTH, renfeLetters } from "./esRenfeMark.ts";

type At = (d: number) => number;
/** d behind the nose's tip to d behind the end car's body front. */
export const tip = (d: number): number => Math.round((d - JOIN) * 1e4) / 1e4;
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

/** The kit body's section from the skirt's foot to the crown, [y, half width]. */
const SECTION: Pt[] = (() => {
  const q = 2 / BODY.roofPower, out: Pt[] = [[BODY.B, BODY.W * SKIRT_W.wl], [BODY.A, BODY.W * SKIRT_W.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean]];
  for (let k = 1; k <= BODY.arc; k++) { const a = (k / BODY.arc) * (Math.PI / 2); out.push([BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]); }
  return out;
})();

// ---------------------------------------------------------------------------
// the roof

/** The pantograph's well: its floor. */
export const WELL = 3.84;
/** The roofs' crowns [d, height]; the end car's starts just under the nose's hood. */
const END_CROWN: readonly Pt[] = [[-0.06, HOOD - 0.02], [0, HOOD], [tip(5), 4.05], [tip(9), 4.13], [tip(12), 4.2], [tip(17.4), 4.2], [tip(18.9), WELL], [tip(26.1), WELL], [tip(26.6), 4.0]];
const midCrown = (L: number): Pt[] => [[0, 4.0], [0.5, 4.05], [2.8, 4.1], [L - 2.8, 4.1], [L - 0.5, 4.05], [L, 4.0]];
/** Where the sides pass under the roof's edge. */
const EDGE_Z = 1.244;
const SPLIT: readonly number[] = [0, 0.28, 0.5, 0.7, 0.87, 0.95, 1];

/** The roof over the sides' shoulder at a crown height, k from its middle (0) to its edge (1): [y, z]. */
function roofAt(C: number, k: number): Pt {
  // the superellipse from the shoulder to the crown that passes the edge
  const w = BODY.W * BODY.lean, u = (ROOF_Y - BODY.S) / (C - BODY.S), v = EDGE_Z / w;
  let lo = 1, hi = 6;
  for (let i = 0; i < 40; i++) { const p = (lo + hi) / 2; if (u ** p + v ** p > 1) lo = p; else hi = p; }
  const q = 2 / lo, end = Math.acos(Math.min(1, u ** (1 / q))), a = end * Math.min(1, k * 1.02);
  return k === 1 ? [ROOF_Y - 0.025, EDGE_Z - 0.03] : [BODY.S + (C - BODY.S) * Math.max(0, Math.cos(a)) ** q, w * Math.sin(a) ** q];
}

/** The roof's ends stand this far inside the body's end walls. */
const INSET = 0.006;

/** The roof on one car, tucked under the nose's skin (`from` below 0), and what is painted on it. */
function roof(m: MeshBuilder, X: At, crown: readonly Pt[], L: number, from: number): (mat: string, d0: number, d1: number, k0: number, k1: number, proud: number) => void {
  const at = (d: number, k: number, s: number): Vec3 => { const p = roofAt(lerp(crown as Pt[], d), k); return [X(d), p[0], s * p[1]]; };
  const rows = [from, ...crown.map((p) => p[0]).filter((d) => d > from && d < L - INSET), L - INSET].filter((d, i, a) => i === 0 || d > a[i - 1]! + 1e-6);
  m.scope("roof skin", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < SPLIT.length; j++) {
      const a = at(rows[i]!, SPLIT[j]!, s), b = at(rows[i + 1]!, SPLIT[j]!, s), c = at(rows[i + 1]!, SPLIT[j + 1]!, s), e = at(rows[i]!, SPLIT[j + 1]!, s);
      m.facets("roofG", j === 0 ? [a, b, c, a, c, e] : [a, b, c, a, c, e], [0, 1, s * SPLIT[j]!]);
    }
    // its ends over the lower body
    for (const d of from > 0 ? [from, L - INSET] : [L - INSET]) {
      const mid: Vec3 = [X(d), ROOF_Y, 0], fan: Vec3[] = [];
      for (const s of [1, -1]) for (let j = 0; j + 1 < SPLIT.length; j++) fan.push(mid, at(d, SPLIT[j]!, s), at(d, SPLIT[j + 1]!, s));
      m.facets("under", fan, [d === from ? X(0) - X(1) : X(1) - X(0), 0, 0]);
    }
  });
  return (mat, d0, d1, k0, k1, proud) => {
    for (const s of [1, -1]) {
      const cuts = [k0, ...SPLIT.filter((k) => k > k0 + 1e-6 && k < k1 - 1e-6), k1];
      for (let j = 0; j + 1 < cuts.length; j++) {
        // on the skin's own facet between two of its folds
        const f = SPLIT.findIndex((k) => k > cuts[j]! + 1e-6), a0 = SPLIT[f - 1]!, a1 = SPLIT[f]!;
        const on = (d: number, k: number): Vec3 => { const C = lerp(crown as Pt[], d), p = roofAt(C, a0), q = roofAt(C, a1), t = (k - a0) / (a1 - a0), y = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, n = Math.hypot(q[1] - p[1], p[0] - q[0]); return [X(d), y + ((q[1] - p[1]) / n) * proud, s * (z + ((p[0] - q[0]) / n) * proud)]; };
        const at = [d0, ...rows.filter((d) => d > d0 + 1e-6 && d < d1 - 1e-6), d1];
        for (let i = 0; i + 1 < at.length; i++) {
          const a = on(at[i]!, cuts[j]!), b = on(at[i + 1]!, cuts[j]!), c = on(at[i + 1]!, cuts[j + 1]!), e = on(at[i]!, cuts[j + 1]!);
          m.facets(mat, [a, b, c, a, c, e], [0, 1, s * cuts[j]!]);
        }
      }
    }
  };
}

/** Three louvred grilles side by side in the roof's shoulders from d0 to d1, and the small dark hatches over them. */
function grilles(on: ReturnType<typeof roof>, d0: number, d1: number, hatches: Pt): void {
  const w = (d1 - d0) / 3;
  for (let i = 0; i < 3; i++) {
    const a = d0 + i * w + 0.05, b = a + w - 0.1;
    on("roofFrame", a - 0.03, b + 0.03, 0.56, 0.86, 0.003);
    on("grille", a, b, 0.575, 0.845, 0.006);
    for (let k = 1; k < 4; k++) on("louvre", a, b, 0.575 + 0.0675 * k - 0.007, 0.575 + 0.0675 * k + 0.007, 0.01);
  }
  const h = (hatches[1] - hatches[0]) / 3;
  for (let i = 0; i < 3; i++) on("slot", hatches[0] + i * h + 0.05, hatches[0] + (i + 1) * h - 0.05, 0.2, 0.34, 0.003);
}

/** A small ribbed insulator standing on the roof. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  const h = y1 - y0;
  m.prism("pantograph", ngon(6, 0.03, 0, x, z), y0, y1);
  for (const k of [0.3, 0.7]) {
    m.loft("post", ngon(6, 0.03, 0, x, z), y0 + h * (k - 0.2), ngon(6, 0.08, 0, x, z), y0 + h * (k + 0.1), false);
    m.cap("post", ngon(6, 0.08, 0, x, z), y0 + h * (k + 0.1), true);
  }
}

/** The gear in the pantograph's well: the breaker, the lines on their insulators, the cable to the joint. */
function wellGear(m: MeshBuilder, X: At): void {
  const at = (d: number): number => X(tip(d)), y = WELL - 0.03;
  m.scope("high voltage", () => {
    block(m, "gear", ...span(at(19.35), at(20.15)), y, y + 0.27, -0.34, 0.3);
    for (const d of [19.5, 20.0]) post(m, at(d), 0, y + 0.26, y + 0.46);
    m.rod("pantograph", [at(19.45), y + 0.46, 0], [at(20.05), y + 0.46, 0], 0.035, 6);
    for (const z of [0.55, -0.55]) {
      for (const d of [19.6, 20.5, 24.1]) post(m, at(d), z, y, y + 0.26);
      m.rod("pantograph", [at(19.4), y + 0.26, z], [at(20.7), y + 0.26, z], 0.024, 6);
    }
    m.rod("pantograph", [at(23.95), y + 0.26, 0.55], [at(23.95), y + 0.26, -0.55], 0.024, 6);
    block(m, "gear", ...span(at(24.4), at(25.4)), y, y + 0.17, -0.42, 0.42);
    m.rod("rubber", [at(24.1), y + 0.26, 0.55], [at(25.0), y + 0.16, 0.2], 0.025, 5);
    m.rod("rubber", [at(25.3), y + 0.12, 0], [at(26.9), y + 0.27, 0], 0.04, 6);
  });
}

// ---------------------------------------------------------------------------
// the sides

/** The black fairing round a car's end from the skirt over the roof, from d0 to d1. */
function jointFairing(m: MeshBuilder, X: At, crown: number, d0: number, d1: number): void {
  const t = 0.018, p: Pt[] = [[BODY.B + 0.02, BODY.W * SKIRT_W.wl + t], [BODY.A, BODY.W * SKIRT_W.wa + t], [BODY.Y, BODY.W + t], [BODY.S, BODY.W * BODY.lean + t]];
  // round the sides' shoulder as far as the roof's edge
  for (const q of SECTION.slice(4)) if (q[0] < ROOF_Y) p.push([q[0] + t * 0.6, q[1] + t]);
  for (let j = SPLIT.length - 2; j >= 0; j--) { const [y, z] = roofAt(crown, SPLIT[j]!); p.push([y + t, z + (j > 0 ? t : 0)]); }
  const e = Math.sign(X(0) - X(1));
  m.scope("joint fairing", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < p.length; i++) {
      const [y0, z0] = p[i]!, [y1, z1] = p[i + 1]!, P = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z];
      const n: Vec3 = [0, z0 - z1, s * (y1 - y0)], k = (y: number, z: number): Pt => { const f = 1 - 0.05 / Math.hypot(y - 2, z); return [2 + (y - 2) * f, z * f]; };
      m.facets("joint", [P(d0, y0, z0), P(d1, y0, z0), P(d1, y1, z1), P(d0, y0, z0), P(d1, y1, z1), P(d0, y1, z1)], n);
      // the lips at its two edges, down onto the body
      const [a, b] = [k(y0, z0), k(y1, z1)];
      for (const [d, f] of [[d0, e], [d1, -e]] as const) m.facets("joint", [P(d, y0, z0), P(d, y1, z1), P(d, b[0], b[1]), P(d, y0, z0), P(d, b[0], b[1]), P(d, a[0], a[1])], [f, 0, 0]);
    }
  });
}

/** "renfe" on side s from d0 to d1, its small letters standing on y, the train's name in thin grey letters under its end; read left to right on both sides. */
function name(m: MeshBuilder, X: At, s: number, d0: number, d1: number, y: number, word: string): void {
  // the +Z side reads toward the front (+X)
  const back = s * Math.sign(X(0) - X(1)) < 0, k = (d1 - d0) / RENFE_WIDTH;
  decal(m, SECTION, X, s, "logo", renfeLetters(0.24, 1).map((q): Pt => [back ? d0 + q[0] * k : d1 - q[0] * k, y + q[1] * k]), 0.005);
  decal(m, SECTION, X, s, "word", strokeText(word, 0.66, -0.265, 0.18, 0.076, 0.028, false, 0.013).map((q): Pt => [back ? d0 + q[0] : d1 - q[0], y + q[1]]), 0.005);
}

/** The plug door, its sill and head; its width. */
export const DOOR_Y: Pt = [0.84, 3.2];
export const DOOR_W = 1.15;

/** What lies on a car's side round its door: the outline, the button, the window's rim. */
function doorMarks(m: MeshBuilder, X: At, s: number, d: number): void {
  const [a, b] = [d - DOOR_W / 2, d + DOOR_W / 2];
  outline(m, SECTION, X, s, "seam", plaque(a - 0.03, b + 0.03, DOOR_Y[0] - 0.02, DOOR_Y[1] + 0.03, 0.09), 0.018, 0.004);
  paint(m, SECTION, X, s, "slot", plaque(b + 0.14, b + 0.24, 1.55, 1.68, 0.03), 0.005);
}

/** The dark panels in the skirt between the bogies: end car (tip d), intermediate car. */
const END_PANELS: readonly Pt[] = [[8.2, 8.75], [9.0, 9.55], [10.1, 10.65], [10.85, 11.4], [11.9, 12.5], [12.7, 13.45], [15.75, 16.4], [17.2, 17.85], [18.35, 19.1], [19.4, 20.5]];
const MID_PANELS: readonly Pt[] = [[5.9, 6.45], [6.7, 7.25], [7.9, 8.45], [8.7, 9.25], [10.2, 10.8], [11.0, 11.7], [14.0, 14.65], [15.3, 15.95], [16.5, 17.3], [17.6, 18.7]];

function underfloor(m: MeshBuilder, X: At, trucks: readonly number[], reach: number, L: number, end: boolean): void {
  const a = trucks[0]! + reach + 0.03, b = trucks[1]! - reach - 0.03, c = trucks[1]! + reach + 0.03, w = 1.3, y = BODY.B + 0.002, lo = 0.31;
  m.scope("underfloor", () => {
    m.slab("under", [[X(a), y, w], [X(b), y, w], [X(b - 0.25), lo, w], [X(a + 0.25), lo, w]], [0, 0, -2 * w]);
    block(m, "under", ...span(X(c), X(L - 0.04)), 0.38, y, -1.25, 1.25);
    if (!end) block(m, "under", ...span(X(0.04), X(trucks[0]! - reach - 0.03)), 0.38, y, -1.25, 1.25);
  });
  m.scope("skirt panels", () => {
    for (const s of [1, -1]) {
      for (const q of end ? END_PANELS : MID_PANELS) {
        const [d0, d1] = end ? [tip(q[0]), tip(q[1])] : q;
        paint(m, SECTION, X, s, "skirtLine", rect(d0 - 0.02, d1 + 0.02, 0.545, 0.885), 0.004);
        paint(m, SECTION, X, s, "skirtDark", rect(d0, d1, 0.56, 0.87), 0.008);
      }
      paint(m, SECTION, X, s, "skirtLine", rect(a, b, BODY.A - 0.022, BODY.A - 0.01), 0.004);
    }
  });
}

/** Everything the series kit leaves to the S-120 on a car; `reach` half the skirt's opening over a bogie, `mid` the door's middle, `word` the train's name. */
export function s120Fittings(m: MeshBuilder, X: At, car: { end: boolean; length: number; trucks: readonly number[] }, reach: number, mid: number, word: string): void {
  const L = car.length, crown = car.end ? END_CROWN : midCrown(L);
  m.scope("roof", () => {
    const on = roof(m, X, crown, L, car.end ? END_CROWN[0]![0] : INSET);
    // the edge's shadow line and the joints between the roof's panels
for (const s of [1, -1]) paint(m, SECTION, X, s, "roofSeam", rect(0, L, ROOF_Y - 0.016, ROOF_Y + 0.004), 0.004);
    for (const d of car.end ? [6.4, 9.0, 12.0, 17.4].map(tip) : [4.4, 9.2, 13.7, 19.9]) on("roofSeam", d - 0.006, d + 0.006, 0, 0.988, 0.004);
    if (car.end) {
      grilles(on, tip(13.0), tip(16.2), [tip(13.6), tip(15.6)]);
      on("slot", tip(4.1), tip(4.45), 0.1, 0.26, 0.003);
      m.scope("aerial", () => { const x = X(tip(5.2)); block(m, "gear", x - 0.16, x + 0.16, 4.03, 4.09, -0.07, 0.07); m.rod("gear", [x - 0.08, 4.08, 0], [x + 0.02, 4.27, 0], 0.014, 5); });
      wellGear(m, X);
    } else {
      grilles(on, 9.7, 13.2, [10.3, 12.4]);
      for (const [a, b] of [[0.85, 4.0], [15.5, 19.4]] as const) on("roofPanel", a, b, 0.42, 0.9, 0.003);
      for (const [a, b] of [[4.8, 5.8], [19.6, 20.6]] as const) on("slot", a, b, 0.16, 0.36, 0.003);
      for (const d of [0.55, L - 0.55]) block(m, "gear", X(d) - 0.4, X(d) + 0.4, 4.0, 4.1, -0.34, 0.34);
    }
  });
  if (!car.end) jointFairing(m, X, lerp(crown as Pt[], 0.12), 0.004, 0.24);
  jointFairing(m, X, lerp(crown as Pt[], L - 0.12), L - 0.24, L - 0.004);
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    doorMarks(m, X, s, mid);
    if (car.end) { name(m, X, s, tip(5.3), tip(6.22), 1.65, word); name(m, X, s, tip(16.15), tip(17.07), 1.65, word); }
    else name(m, X, s, 14.85, 15.77, 1.65, word);
    // the slim joints in the white side
    for (const d of car.end ? [tip(11.55), tip(17.35)] : [9.55, 14.6]) paint(m, SECTION, X, s, "seam", rect(d - 0.004, d + 0.004, BODY.A, 1.03), 0.003);
  });
  underfloor(m, X, car.trucks, reach, L, car.end);
}

// ---------------------------------------------------------------------------
// the running gear

/** Half the 2.7 m between a bogie's axles, the 0.89 m wheels. */
export const BOGIE = { half: 1.35, r: 0.445 } as const;

/** The gauge-changing bogie: an H frame low between the wheels, the pale boxes over the axles, the yaw damper and the air spring's seat. */
export function drawBogie(m: MeshBuilder, xc: number): void {
  const { half, r } = BOGIE, N = 20, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx;
    m.sweep("steel", "z", ngon(8, 0.09, 0, x, ay), -0.95, ngon(8, 0.09, 0, x, ay), 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.8, 0.82));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const top: Pt[] = [[0, 0.72], [0.55, 0.74], [0.85, 0.86], [half + 0.42, 0.86]], low: Pt[] = [[0, 0.44], [0.5, 0.46], [0.85, 0.66], [half + 0.42, 0.7]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + e * x, y]);
        const t = at(top), l = at(low), x = xc + e * half;
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.93, 1.09)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.93, 1.09));
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.18, Math.PI / 8, x, ay), side(s, 0.88, 1.15));
          extrude(m, "damper", "z", ngon(10, 0.11, 0, x, ay), side(s, 1.15, 1.18));
          const arm: Ring = [[x - e * 0.62, 0.42], [x - e * 0.62, 0.55], [x - e * 0.1, 0.6], [x - e * 0.1, 0.36]];
          extrude(m, "axleBox", "z", e > 0 ? arm : [...arm].reverse(), side(s, 0.95, 1.1));
        });
        m.scope("pale box", () => {
          block(m, "boxPale", x - 0.14, x + 0.14, 0.64, 0.91, ...side(s, 1.1, 1.29));
          m.rod("hose", [x - e * 0.14, 0.84, s * 1.2], [x - e * 0.5, 0.66, s * 1.14], 0.016, 4);
        });
      }
      m.scope("dampers", () => {
        // the air spring's seat, the yaw damper, the upright ones either side
        m.prism("rubberSpring", ngon(10, 0.25, 0, xc, s * 0.98), 0.74, 0.97);
        m.cap("rubberSpring", ngon(10, 0.25, 0, xc, s * 0.98), 0.74, false);
        m.rod("damper", [xc - 0.55, 0.62, s * 1.2], [xc - 0.05, 0.62, s * 1.2], 0.055, 8);
        m.rod("steel", [xc - 0.05, 0.62, s * 1.2], [xc + 0.45, 0.62, s * 1.2], 0.028, 6);
        for (const q of [-0.58, 0.48]) block(m, "bogieFrame", xc + q - 0.04, xc + q + 0.04, 0.5, 0.72, ...side(s, 1.09, 1.25));
        for (const q of [-0.36, 0.34]) m.rod("damper", [xc + q, 0.5, s * 1.13], [xc + q, 0.93, s * 1.13], 0.045, 8);
      });
    }
    for (const dx of [-0.3, 0.3]) block(m, "bogieFrame", xc + dx - 0.14, xc + dx + 0.14, 0.46, 0.7, -0.95, 0.95);
  });
  m.scope("motor", () => {
    const q = ngon(10, 0.24, 0, xc + half - 0.55, 0.52);
    m.sweep("bogieFrame", "z", q, -0.55, q, 0.45);
    extrude(m, "axleBox", "z", ngon(8, 0.27, 0, xc + half, ay), [0.36, 0.52]);
  });
}
