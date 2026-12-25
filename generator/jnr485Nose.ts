// The bonnet of the 485 series' KuHa 481 (0 and 100 numbers), from its tip to the body's square front: the round
// loaf-shaped hood whose lip hangs over the face, the lamp boxes running back along the sides, the headboard, the
// winged emblem, the bumper band, the skirt and the coupler cover. See docs/models/jp-emus.md, "The 485 series".
//
// Measured with cameras fitted together to four photographs (assets/jnr-485/SOURCES.md: KuHa 481-122 and 481-33
// three-quarter, set K7 head-on twice) over 60 points, mostly within 1 - 2 px of 960 px pictures, scaled by the
// window pitch of 1.8 m and the window heads at 2.69 m. d runs back from the lip, y up from the rail, z out.
// The lip stands 0.2 m ahead of the headboard; the face is narrow (1.17 m half width 0.85 m back) and the sides
// reach full width only at the cab.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { smooth } from "./noseChart.ts";
import { type At, grid, type Paint, paintSkin, placer, sheet, stripe, type Tri3 } from "./jnr485Skin.ts";
import { drawMarks, isKyushu } from "./jnr485Marks.ts";
import { drawCab } from "./jnr485Cab.ts";

/** The body behind the nose: half width, belly, shoulder, crown, lean, skirt top and bottom. */
export const BODY = { W: 1.45, Y: 1.3, S: 3.13, C: 3.45, lean: 0.97, A: 0.95, B: 0.91 } as const;
/** Where the nose ends at the body's square front, just ahead of the crew's door. */
export const JOIN = 4.0;
/** The bumper band's top and foot. */
const BAND: Pt = [1.175, 0.975];

const TIP = 2.36;
/** The centre line over the hood and down the overhanging face. */
const TOP = smooth([[0.05, TIP], [0.06, 2.42], [0.08, 2.48], [0.12, 2.55], [0.18, 2.62], [0.28, 2.69], [0.45, 2.765], [0.7, 2.84], [1.1, 2.93], [1.7, 3.04], [2.525, 3.17], [3.2, 3.29], [JOIN, BODY.C]]);
const CHIN = smooth([[0.05, TIP], [0.06, 2.3], [0.08, 2.24], [0.11, 2.17], [0.15, 2.09], [0.2, 1.99], [0.26, 1.82], [0.31, 1.55], [0.34, BAND[0]]]);
/** The half width at the widest height, and at the bumper band. */
const HALF = smooth([[0.05, 0], [0.06, 0.13], [0.08, 0.25], [0.12, 0.42], [0.18, 0.6], [0.25, 0.76], [0.34, 0.9], [0.46, 1.0], [0.62, 1.085], [0.85, 1.165], [1.2, 1.24], [1.7, 1.31], [2.4, 1.38], [3.2, 1.43], [JOIN, BODY.W]]);
const FOOT = smooth([[0.34, 0], [0.37, 0.32], [0.42, 0.55], [0.5, 0.77], [0.62, 0.95], [0.85, 1.1], [1.2, 1.2], [1.7, 1.285], [2.4, 1.365], [3.2, 1.415], [JOIN, 1.434]]);
/** The widest height, where the side starts to round into the hood, that rounding's power. */
const WAIST = smooth([[0.05, TIP], [0.2, 2.25], [0.5, 2.05], [1, 1.85], [2, 1.6], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[0.05, TIP], [0.2, 2.28], [0.5, 2.2], [1, 2.22], [1.7, 2.36], [2.4, 2.58], [3.2, 2.86], [JOIN, BODY.S]]);
const ROUND = smooth([[0.05, 2], [0.3, 2.25], [1, 2.4], [2.4, 2.35], [JOIN, 2]]);

/** A point of the skin: u 0 the crown, 1 the shoulder, 2 the widest height, 3 the bumper band, 4 the centre line below. */
function section(u: number, d: number): Pt {
  const w = HALF(d), s = SHOULDER(d), y0 = WAIST(d), k = 1 - (1 - BODY.lean) * Math.max(0, (d - 0.5) / (JOIN - 0.5));
  if (u <= 1) {
    const a = (u * Math.PI) / 2, q = 2 / ROUND(d);
    return [s + (TOP(d) - s) * Math.max(0, Math.cos(a)) ** q, w * k * Math.max(0, Math.sin(a)) ** q];
  }
  if (u <= 2) return [s + (y0 - s) * (u - 1), w * (k + (1 - k) * (u - 1))];
  const f = FOOT(d), yb = CHIN(d);
  if (u <= 3) {
    // round under the lip at the front, the straight side behind
    const t = u - 2, a = (t * Math.PI) / 2, h = Math.min(1, Math.max(0, (d - 0.5) / 1.5)), q = 2 / 2.3;
    const roundY = y0 + (yb - y0) * Math.sin(a) ** q, roundZ = f + (w - f) * Math.max(0, Math.cos(a)) ** q;
    return [roundY + (y0 + (yb - y0) * t - roundY) * h, roundZ + (w + (f - w) * t - roundZ) * h];
  }
  return [yb, f * (4 - u)];
}

const ROWS: readonly number[] = [0.05, 0.06, 0.08, 0.115, 0.16, 0.2, 0.235, 0.265, 0.29, 0.315, 0.34, 0.375, 0.43, 0.52, 0.65, 0.85, 1.1, 1.4, 1.75, 2.15, 2.6, 3.1, 3.55, JOIN];
const COLUMNS: readonly number[] = [0, 0.14, 0.28, 0.42, 0.54, 0.65, 0.75, 0.84, 0.92, 1, 1.35, 1.7, 2, 2.2, 2.4, 2.6, 2.8, 3];

/** The hood's half mesh (z >= 0), [d, y, z]. */
export function hoodMesh(): Tri3[] {
  return grid(ROWS.map((d) => COLUMNS.map((u): Vec3 => { const p = section(u, d); return [d, p[0], p[1]]; })));
}
/** The skin's half width d behind the tip at height y, on the side. */
export function halfAt(d: number, y: number): number {
  let a = 0, b = 3;
  for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (section(m, d)[0] > y) a = m; else b = m; }
  return section((a + b) / 2, d)[1];
}

// ---------------------------------------------------------------------------
// the paint on the hood

/** The red "eyebrow" over a lamp box, seen from ahead [z, y]: its point near the headboard, its square end round the corner. */
const EYEBROW: Pt[][] = [
  [[0.555, 1.985], [0.72, 2.04], [0.72, 2.115]], [[0.72, 2.04], [0.86, 2.075], [0.86, 2.195], [0.72, 2.115]],
  [[0.86, 2.075], [0.96, 2.085], [0.96, 2.223], [0.86, 2.195]], [[0.96, 2.085], [1.145, 2.085], [1.172, 2.225], [0.96, 2.223]],
];
/** The hood's seam along the side: level from the lip, then rising in an arc to the windscreen's corner. */
const SEAM: readonly Pt[] = [[0.3, 2.243], [1.62, 2.243], [1.8, 2.27], [1.98, 2.36], [2.16, 2.5], [2.32, 2.66], [2.41, 2.8], [2.42, 2.9], [2.37, 3.0], [2.24, 3.08]];
/** The window band's slanted front end, ahead of the crew's door [d, y]. */
const WINDOW_BAND: Pt[] = [[3.7, 1.96], [JOIN + 0.01, 1.96], [JOIN + 0.01, 2.765], [4.14, 2.765]];
/** The lamp fairing's slanted back edge: d at its foot (1.3 m) and head (1.96 m). */
const FAIRING = { y: [1.3, 1.96] as const, back: [3.22, 3.7] as const, front: 0.42 } as const;
const VENTS: readonly Pt[] = [[0.72, 1.14], [1.28, 1.76], [1.95, 2.37]];

function hoodPaint(kyushu: boolean): Paint[] {
  const slots = VENTS.flatMap(([a, b]): Pt[][] => Array.from({ length: 6 }, (_, i): Pt[] => { const w = (b - a) / 6, d = a + i * w; return [[d, 1.205], [d + w - 0.022, 1.205], [d + w - 0.022, 1.272], [d, 1.272]]; }));
  const list: Paint[] = [
    { mat: "seam485", view: "front", d: [0, 0.3], parts: [[[-0.01, 2.2375], [1.4, 2.2375], [1.4, 2.2485], [-0.01, 2.2485]]] },
    { mat: "seam485", view: "side", d: [0.3, 2.7], parts: stripe(SEAM, 0.011) },
    { mat: "vent", view: "side", d: [0.6, 2.6], parts: slots },
  ];
  if (!kyushu) {
    list.push({ mat: "red", view: "front", d: [0, 1.15], parts: EYEBROW });
    list.push({ mat: "red", view: "side", d: [3.4, JOIN], parts: [[[3.7, 1.96], [JOIN + 0.01, 1.96], [JOIN + 0.01, 1.96 + ((JOIN + 0.01 - 3.7) / 0.44) * 0.805]]] });
  }
  return list;
}
/** The window band's front edge at height y: also where the body's own band starts (jnr485.ts). */
export const bandFront = (y: number): number => WINDOW_BAND[0]![0] + ((y - 1.96) / 0.805) * 0.44;

// ---------------------------------------------------------------------------
// the lamp boxes and their fairings

/** A lamp box's rim from ahead [z, y]: upright outside, drawn in toward its foot inside. */
const BOX: readonly Pt[] = [[0.846, 1.9], [0.862, 1.94], [0.9, 1.96], [1.19, 1.968], [1.225, 1.945], [1.24, 1.88], [1.24, 1.38], [1.225, 1.32], [1.18, 1.292], [0.99, 1.285], [0.945, 1.305], [0.925, 1.36]];
/** The box's front plane leans back toward its foot under a small hood. */
const boxD = (y: number): number => 0.3 + (1.97 - y) * 0.09;
const inset = (p: readonly Pt[], k: number): Pt[] => p.map(([z, y]): Pt => [1.05 + (z - 1.05) * (1 - k / 0.195), 1.63 + (y - 1.63) * (1 - k / 0.34)]);

function lampBoxes(m: MeshBuilder, X: At): void {
  const inner = inset(BOX, 0.034), n = BOX.length;
  const P = (s: number, [z, y]: Pt, d: number): Vec3 => [X(d), y, s * z];
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, e: Vec3, n1: Vec3): void => m.facets(mat, [a, b, c, a, c, e], n1);
  const back = (p: Pt): number => (p[0] > 1.15 ? FAIRING.front + 0.01 : 0.78);
  for (const s of [1, -1]) m.scope(s > 0 ? "right lamps" : "left lamps", () => {
    for (let i = 0; i < n; i++) {
      const a = BOX[i]!, b = BOX[(i + 1) % n]!, c = inner[(i + 1) % n]!, e = inner[i]!;
      const out: Vec3 = [0, (a[1] + b[1]) / 2 - 1.63, s * ((a[0] + b[0]) / 2 - 1.05) * 2];
      quad("beard", P(s, a, boxD(a[1])), P(s, b, boxD(b[1])), P(s, c, boxD(c[1]) - 0.006), P(s, e, boxD(e[1]) - 0.006), [1, 0, 0]);
      quad("beard", P(s, a, boxD(a[1])), P(s, b, boxD(b[1])), P(s, b, back(b)), P(s, a, back(a)), out);
      quad("beard", P(s, e, boxD(e[1]) - 0.006), P(s, c, boxD(c[1]) - 0.006), P(s, c, boxD(c[1]) + 0.055), P(s, e, boxD(e[1]) + 0.055), [0, -out[1], -out[2]]);
    }
    const panel: Vec3[] = [];
    for (let i = 1; i + 1 < n; i++) panel.push(P(s, inner[0]!, boxD(inner[0]![1]) + 0.055), P(s, inner[i]!, boxD(inner[i]![1]) + 0.055), P(s, inner[i + 1]!, boxD(inner[i + 1]![1]) + 0.055));
    m.facets("beard", panel, [1, 0, 0]);
    // the head lamp over the tail lamp, each in its ring
    for (const [z, y, r, lens, ring] of [[1.046, 1.763, 0.126, "lampHead", "chrome"], [1.05, 1.44, 0.082, "lampRed", "beardDark"]] as const) {
      const d = boxD(y) + 0.056, k = 16;
      const at = (rr: number, dd: number, i: number): Vec3 => [X(dd), y + rr * Math.sin((i / k) * 2 * Math.PI), s * (z + rr * Math.cos((i / k) * 2 * Math.PI))];
      for (let i = 0; i < k; i++) {
        const a = ((i + 0.5) / k) * 2 * Math.PI, radial: Vec3 = [0, Math.sin(a), s * Math.cos(a)];
        quad(ring, at(r, d, i), at(r, d, i + 1), at(r, d - 0.05, i + 1), at(r, d - 0.05, i), radial);
        quad(ring, at(r, d - 0.05, i), at(r, d - 0.05, i + 1), at(r * 0.84, d - 0.056, i + 1), at(r * 0.84, d - 0.056, i), [1, 0, 0]);
        m.facets(lens, [at(r * 0.84, d - 0.056, i), at(r * 0.84, d - 0.056, i + 1), at(0, d - 0.075, 0)], [1, 0, 0]);
      }
    }
  });
}

/** The fairing behind a lamp box: its outer face straight back until the widening side swallows it, a shelf over it; the "whiskers" its paint. */
function fairings(m: MeshBuilder, X: At, kyushu: boolean): void {
  const outer = smooth([[0.4, 1.24], [0.8, 1.262], [1.3, 1.298], [2, 1.348], [2.7, 1.396], [3.3, 1.435], [3.8, 1.45]]);
  const [y0, y1] = FAIRING.y, rows: Vec3[][] = [];
  for (const t of [0, 0.1, 0.22, 0.36, 0.52, 0.68, 0.84, 1]) {
    const at = (y: number, tuck: number): Vec3 => {
      const b = FAIRING.back[0] + ((y - y0) / (y1 - y0)) * (FAIRING.back[1] - FAIRING.back[0]), d = FAIRING.front + (b - FAIRING.front) * t, w = halfAt(d, y);
      return [d, y, tuck > 0.5 ? w - 0.012 : Math.max(w + 0.007, outer(d) - tuck)];
    };
    rows.push([at(y1 + 0.004, 1), at(y1, 0.03), at(y1 - 0.028, 0), at(1.63, 0), at(y0 + 0.02, 0), at(y0, 0.02), at(y0 - 0.004, 1)]);
  }
  const end = rows[rows.length - 1]!;
  const lines: Paint[] = kyushu ? [] : [{ mat: "whisker", view: "side", d: [0.4, 3.9], parts: [1.797, 1.627, 1.457].map((y): Pt[] => [[0.45, y - 0.015], [3.8, y - 0.015], [3.8, y + 0.015], [0.45, y + 0.015]]) }];
  m.scope("fairings", () => {
    paintSkin(m, X, grid(rows), lines, "beard", () => 1.63);
    // its thin back edge
    sheet(m, X, "beard", [end, end.map((p): Vec3 => [p[0], p[1], Math.min(p[2], halfAt(p[0], p[1]) - 0.012)])], [2, 1.63, 1.2]);
  });
}

// ---------------------------------------------------------------------------
// the bumper band, the skirt, the plough and the coupler cover

/** The bumper band's plan, [d, z] from the centre back to the body. */
const BUMPER: readonly Pt[] = [[0.1, 0], [0.105, 0.3], [0.135, 0.58], [0.21, 0.84], [0.33, 1.02], [0.5, 1.15], [0.75, 1.24], [1.1, 1.297], [1.5, 1.335], [2.2, 1.385], [3, 1.425], [JOIN, 1.4385]];
const within = (p: readonly Pt[], by: number): Pt[] => p.map(([d, z], i): Pt => { const a = p[Math.max(0, i - 1)]!, b = p[Math.min(p.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [d + ((b[1] - a[1]) / l) * by, i === 0 ? 0 : z - ((b[0] - a[0]) / l) * by]; });
const level = (p: readonly Pt[], y: number): Vec3[] => p.map(([d, z]): Vec3 => [d, y, z]);

function lowerFront(m: MeshBuilder, X: At): void {
  const [y1, y0] = BAND, inner: Vec3[] = BUMPER.map(([d, z]): Vec3 => { const e = Math.max(d, 0.35); return [e < 0.5 ? e + 0.03 : e, y1 + 0.012, Math.max(0, Math.min(z, FOOT(e)) - 0.03)]; });
  m.scope("bumper band", () => {
    sheet(m, X, "red", [level(BUMPER, y1), level(BUMPER, y0)], [2, 1.1, 0]);
    sheet(m, X, "red", [inner, level(BUMPER, y1)], [1.5, 0.2, 0]);
    // closed below; the body's own lower edge over the bogie
    sheet(m, X, "under", [level(BUMPER, y0), BUMPER.map(([d]): Vec3 => [d, y0, 0])], [2, 2, 0]);
  });
  const top = within(BUMPER, 0.045).slice(0, 9), foot = within(BUMPER, 0.13).slice(0, 9);
  // its slanted rear end: 1.48 m behind the tip under the band, 1.09 m at its foot
  const cut = (p: readonly Pt[], d: number): Pt[] => { const out = p.filter((q) => q[0] < d - 1e-6), a = out[out.length - 1]!, b = p[out.length]!; out.push([d, a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0])]); while (out.length < 9) out.push(out[out.length - 1]!); return out; };
  const rows = [0, 0.35, 0.7, 1].map((t): Vec3[] => { const a = cut(top, 1.47), b = cut(foot, 1.09), y = y0 - 0.002 + (0.5 - y0) * t, k = 0.6 * t + 0.4 * t * t; return a.map((p, i): Vec3 => [p[0] + (b[i]![0] - p[0]) * t, y, p[1] + (b[i]![1] - p[1]) * k]); });
  m.scope("skirt", () => {
    sheet(m, X, "apron", rows, [0.9, 0.75, 0]);
    sheet(m, X, "under", [rows[3]!, rows[3]!.map((p): Vec3 => [p[0], p[1], 0])], [0.8, 0.9, 0]);
    sheet(m, X, "under", [rows.map((r) => r[8]!), rows.map((r): Vec3 => [r[8]![0], r[8]![1], 0])], [0.7, 0.75, 0]);
    // the round whistle grille beside the coupler cover
    for (const s of [1, -1]) {
      const at = (z: number, y: number, o: number): Vec3 => { const t = (y0 - y) / (y0 - 0.5), i = 3, a = rows[0]![i]!, b = rows[3]![i]!, a0 = rows[0]![i + 1]!, b0 = rows[3]![i + 1]!; const p = [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t], q = [a0[0] + (b0[0] - a0[0]) * t, a0[2] + (b0[2] - a0[2]) * t]; const g = (z - p[1]!) / (q[1]! - p[1]!); return [X(p[0]! + (q[0]! - p[0]!) * g - o), y, s * z]; };
      const tris: Vec3[] = [];
      for (let k = 0; k < 10; k++) { const a = (k / 10) * 2 * Math.PI, b = ((k + 1) / 10) * 2 * Math.PI; tris.push(at(0.8, 0.8, 0.012), at(0.8 + 0.065 * Math.cos(a), 0.8 + 0.09 * Math.sin(a), 0.012), at(0.8 + 0.065 * Math.cos(b), 0.8 + 0.09 * Math.sin(b), 0.012)); }
      m.facets("vent", tris, [1, 0, 0]);
      for (const z of [0.765, 0.8, 0.835]) m.facets("apron", [at(z - 0.007, 0.735, 0.018), at(z + 0.007, 0.735, 0.018), at(z + 0.007, 0.865, 0.018), at(z - 0.007, 0.735, 0.018), at(z + 0.007, 0.865, 0.018), at(z - 0.007, 0.865, 0.018)], [1, 0, 0]);
    }
  });
  m.scope("snow plough", () => {
    const plan: Pt[] = [[0.42, 0], [0.45, 0.45], [0.58, 0.85], [0.85, 1.08], [1.32, 1.17], [1.8, 1.19]], low: Pt[] = [[0.33, 0], [0.36, 0.45], [0.5, 0.88], [0.78, 1.14], [1.3, 1.24], [1.68, 1.25]];
    sheet(m, X, "plough", [level(plan, 0.52), level(low, 0.2)], [1.2, 0.35, 0]);
    // its thickness below and behind, its inner face
    const lowIn = low.map(([d, z], i): Vec3 => [i === low.length - 1 ? d : d + 0.05, 0.2, Math.max(0, z - 0.05)]), topIn = plan.map(([d, z], i): Vec3 => [i === low.length - 1 ? d : d + 0.05, 0.52, Math.max(0, z - 0.05)]), e = low.length - 1;
    sheet(m, X, "plough", [level(low, 0.2), lowIn], [0.8, 3, 0]);
    sheet(m, X, "plough", [lowIn, topIn], [-2, 0.35, 2.5]);
    sheet(m, X, "plough", [[level(low, 0.2)[e]!, lowIn[e]!], [level(plan, 0.52)[e]!, topIn[e]!]], [0, 0.35, 1.1]);
  });
  coverBox(m, X, isKyushu(m) ? 0.234 : 0.24);
}

/** The coupler cover: a rounded tub hung from the bumper band, narrower and lower toward its front, `reach` ahead of the lip (JR Kyushu's number stands on it). */
function coverBox(m: MeshBuilder, X: At, reach: number): void {
  const back: readonly Pt[] = [[0, 1.182], [0.4, 1.182], [0.455, 1.15], [0.465, 1.06], [0.43, 0.8], [0.38, 0.705], [0.27, 0.665], [0, 0.655]];
  const front: readonly Pt[] = [[0, 1.13], [0.31, 1.13], [0.365, 1.095], [0.375, 1.0], [0.35, 0.8], [0.31, 0.725], [0.21, 0.69], [0, 0.68]];
  const row = (p: readonly Pt[], d: number, k: number): Vec3[] => p.map(([z, y]): Vec3 => [d, 0.91 + (y - 0.91) * k, z * k]);
  const rows = [row(back, 0.3, 1), row(back, 0.085, 1), row(front, -0.165, 1), row(front, -0.21, 0.94), row(front, 0.004 - reach, 0.82), row(front, -reach, 0)];
  m.scope("coupler cover", () => { sheet(m, X, "cover", rows, [0.1, 0.91, 0]); });
}

// ---------------------------------------------------------------------------
// what stands on the hood

/** The winged emblem [z, y]: a triangle with two wings, its upper facet one bronze shape running down to a point. */
const WING: readonly Pt[] = [[0.38, 2.645], [0.3, 2.61], [0.2, 2.578], [0.11, 2.545], [0.055, 2.5], [0.02, 2.44], [0, 2.37]];
function emblem(m: MeshBuilder, X: At): void {
  // it stands upright off the hood: its foot on the lip, its wing tips 0.2 m back where the hood rounds away
  const dAt = (z: number, y: number): number => 0.024 + z * 0.5 + Math.max(0, y - 2.5) * 0.12 + (z < 0.001 ? -0.012 : 0);
  const P = ([z, y]: Pt, s: number, o: number): Vec3 => [X(dAt(z, y) + o), y, s * z];
  m.scope("emblem", () => {
    for (const s of [1, -1]) {
      const top: Pt[] = [[0.38, 2.645], [0.3, 2.64], [0.2, 2.632], [0.11, 2.622], [0.055, 2.612], [0.02, 2.606], [0, 2.602]], low: Pt[] = WING.map((_, i): Pt => [0.38 * (1 - i / 6), 2.645 - 0.285 * (i / 6)]);
      const strip = (mat: string, p: readonly Pt[], q: readonly Pt[], o: number, r: number): void => {
        const tris: Vec3[] = [];
        for (let i = 0; i + 1 < p.length; i++) tris.push(P(p[i]!, s, o), P(p[i + 1]!, s, o), P(q[i + 1]!, s, r), P(p[i]!, s, o), P(q[i + 1]!, s, r), P(q[i]!, s, r));
        m.facets(mat, tris, [1, 0, 0]);
      };
      strip("emblemDark", top, WING, 0.02, -0.012);
      strip("emblemWing", WING, low, -0.012, 0.012);
      // its edges back to the hood
      const wall = (mat: string, p: readonly Pt[], n: Vec3, o: number): void => { const tris: Vec3[] = []; for (let i = 0; i + 1 < p.length; i++) { const a = P(p[i]!, s, o), b = P(p[i + 1]!, s, o), c = P(p[i + 1]!, s, 0.2), e = P(p[i]!, s, 0.2); tris.push(a, b, c, a, c, e); } m.facets(mat, tris, n); };
      wall("emblemDark", top, [0, 1, 0], 0.02);
      wall("emblemDark", [low[0]!, low[6]!], [0, -1, s], 0.012);
    }
  });
}

/** Handles and steps of the hood and the face, the two jumper sockets under their covers. */
function fittings(m: MeshBuilder, X: At, on: (view: "front" | "side", p: Pt, s: number, proud: number) => Vec3, paintMat: string, kyushu: boolean): void {
  const bow = (a: Vec3, b: Vec3, c: Vec3, e: Vec3): void => { m.rod(paintMat, a, b, 0.012, 4, false); m.rod(paintMat, b, c, 0.012, 4); m.rod(paintMat, c, e, 0.012, 4, false); };
  m.scope("handles", () => {
    for (const s of [1, -1]) {
      const pair = (view: "front" | "side", p: Pt, q: Pt, h: number): void => bow(on(view, p, s, -0.01), on(view, p, s, h), on(view, q, s, h), on(view, q, s, -0.01));
      // the Red Express keeps only the hood's own
      if (!kyushu) pair("front", [0.69, 2.145], [0.86, 2.145], 0.05);
      pair("front", [0.53, 2.8], [0.69, 2.795], 0.06);
      pair("side", [0.82, 2.71], [0.84, 2.6], 0.05);
      pair("front", [0.7, 3.11], [0.85, 3.09], 0.05);
    }
  });
  m.scope("jumper sockets", () => {
    for (const s of [1, -1]) {
      const z = 0.655, d = 0.43, side = (a: number, b: number): Pt => (s > 0 ? [a, b] : [-b, -a]), x = (a: number, b: number): Pt => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
      const box = (d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => { const [xa, xb] = x(d0, d1), w = side(z0, z1); m.slab(paintMat, [[xb, y0, w[0]], [xb, y0, w[1]], [xb, y1, w[1]], [xb, y1, w[0]]], [xa - xb, 0, 0]); };
      box(d - 0.13, d + 0.12, 1.475, 1.535, z - 0.12, z + 0.12);
      const ring = (r: number, dd: number): Vec3[] => Array.from({ length: 12 }, (_, i): Vec3 => [X(dd), 1.385 + r * Math.sin((i / 12) * 2 * Math.PI), s * z + r * Math.cos((i / 12) * 2 * Math.PI)]);
      m.slab(paintMat, ring(0.088, d - 0.08), [X(d + 0.12) - X(d - 0.08), 0, 0]);
      m.slab("seam485", ring(0.05, d - 0.084), [X(0.01) - X(0), 0, 0]);
      m.slab(paintMat, ring(0.04, d - 0.088), [X(0.02) - X(0), 0, 0]);
    }
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawNose(m: MeshBuilder, X: At): void {
  const kyushu = isKyushu(m), mesh = hoodMesh(), on = placer(X, mesh);
  m.scope("nose", () => {
    m.scope("hood", () => paintSkin(m, X, mesh, hoodPaint(kyushu), "shell", (d) => (d < 0.5 ? 2.3 : 1.9)));
    m.scope("lamp boxes", () => lampBoxes(m, X));
    fairings(m, X, kyushu);
    lowerFront(m, X);
    emblem(m, X);
    fittings(m, X, on, "shell", kyushu);
    drawMarks(m, X, on);
    drawCab(m, X);
  });
}
