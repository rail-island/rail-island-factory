// The cabs of the British Rail Class 37 (brClass37.ts), two painted surfaces an end (cabNose.ts): the long
// rounded nose - a nearly flat face with soft corners, arched on top, its crown rising a little to the
// windscreen - and the cab front standing over it, three panes raked back under a round brow and swept back
// at the sides, in a broad surround. On the nose, by form (brClass37Body.ts NoseForm): the split headcode
// boxes at the corners with the gangway doors between them, the one centre panel, or the doors alone with
// the boxes taken off. Measured on photographs (assets/br-class-37/SOURCES.md).
//
// Metres; d is the distance behind the surface's own tip, lat the lateral position seen from ahead.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { rect, roundRect, surfaceDecal } from "./czElectricKit.ts";
import { drawCabFace, type SeriesCabFace } from "./seriesCab.ts";
import type { CabNose, NoseLayer, NoseQuery, Pt } from "./cabNose.ts";
import { letters, wordWidth } from "./letters.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { CAB_BACK, CANT, CROWN, FOOT, NOSE_BACK, SECTION, TIP, WAIST, lay, louvre, mirror, type C37Livery } from "./brClass37Body.ts";

/** The nose's section: the body's below the waist, then an arch to a crown 0.75 m under the roof's. */
const NOSE_HALF: Pt[] = [...SECTION.filter(([y]) => y < WAIST - 0.01), [WAIST, 1.335], [2.68, 1.31], [2.76, 1.235], [2.84, 1.1], [2.92, 0.94], [3.02, 0.65], [3.08, 0.44], [3.13, 0.25], [3.17, 0.08]];
/** The nose's foot at the front; below it the skin stands back over the buffer beam. */
export const NOSE_FOOT = 1.375;
/** Its centre line: upright, rolled over at the top, then the long crown. */
const NOSE_LINE: Pt[] = [[FOOT, 0.32], [1.35, 0.24], [NOSE_FOOT, 0], [2.76, 0], [2.92, 0.03], [3.02, 0.11], [3.08, 0.3], [3.13, 0.95], [3.17, 1.8]];
/** The yellow end runs back round the corners to here (d behind the tip). */
const END = 0.38;

/** The cab front's own tip (hidden in the nose), its centre line and how deep it is swept back at the sides. */
const CAB_TIP = 7.48;
const CAB_LINE: Pt[] = [[WAIST, 0], [3.65, 0.387], [3.8, 0.46], [3.88, 0.55], [CROWN, CAB_TIP - CAB_BACK]];
/** The surround's rear edge over the side, d behind the cab's tip by height, and over the roof. */
const SURROUND: Pt[] = [[WAIST, 0.27], [2.64, 0.3], [2.81, 0.42], [3.06, 0.59], [3.34, 0.8], [3.5, 0.86], [CROWN, 0.9]];

/** The windscreen, half of each pane's outline, |lat| and height: the centre pane and a side pane. */
export const CENTRE_PANE: Pt[] = [[-0.33, 3.225], [0.33, 3.225], [0.365, 3.26], [0.385, 3.6], [0.35, 3.71], [0.25, 3.765], [-0.25, 3.765], [-0.35, 3.71], [-0.385, 3.6], [-0.365, 3.26]];
export const SIDE_PANE: Pt[] = [[0.45, 3.19], [0.66, 3.07], [0.98, 2.95], [1.07, 2.965], [1.12, 3.05], [1.115, 3.2], [1.05, 3.33], [0.84, 3.51], [0.56, 3.655], [0.49, 3.665], [0.445, 3.61], [0.43, 3.24]];
const SEAL = 0.03;

const lerp = (t: readonly Pt[], y: number): number => {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) { const [a, p] = t[i - 1]!, [b, q] = t[i]!; if (y <= b) return p + ((q - p) * (y - a)) / (b - a); }
  return t[t.length - 1]![1];
};

/** Inside a convex counter-clockwise outline. */
export function within(pts: readonly Pt[], x: number, y: number): boolean {
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!, b = pts[(i + 1) % pts.length]!, dx = b[0] - a[0], dy = b[1] - a[1];
    if (dx * (y - a[1]) - dy * (x - a[0]) < 0) return false;
  }
  return true;
}

export const off = (n: CabNose, lat: number, y: number, o: number): Vec3 => {
  const f = n.frameAt(lat, y);
  return [f.p[0] + f.n[0] * o, f.p[1] + f.n[1] * o, f.p[2] + f.n[2] * o];
};
/** A flat outline standing level (facing straight ahead) at x0 .. x1, lat seen from ahead. */
export function boss(m: MeshBuilder, mat: string, e: number, q: ReadonlyArray<readonly [number, number]>, x0: number, x1: number): void {
  const r = q.map(([lat, y]): [number, number] => [-e * lat, y]);
  m.sweep(mat, "x", r, e * x0, r, e * x1, false);
  face(m, mat, e, q, x1);
}
export function face(m: MeshBuilder, mat: string, e: number, q: ReadonlyArray<readonly [number, number]>, x: number): void {
  surfaceDecal(m, mat, (lat, y) => [e * x, y, -e * lat], [e, 0, 0], [q.map(([a, b]): [number, number] => [a, b])], 0);
}
/** Lettering facing straight ahead at x, centred at lat. */
export function ahead(m: MeshBuilder, mat: string, e: number, text: string, lat: number, y: number, h: number, x: number): void {
  const w = h * 0.5, gap = h * 0.24;
  m.facets(mat, strokeText(text, lat - strokeWidth(text, w, gap) / 2, y, h, w, gap, false, h * 0.13).map(([u, v]): Vec3 => [e * x, v, -e * u]), [e, 0, 0]);
}

const DOOR_HALF = 0.48;

function noseFittings(m: MeshBuilder, n: CabNose, l: C37Livery): void {
  const e = n.s.e, skin = l.yellow === "end" ? "yellow" : "body";
  if (l.form !== "centre")
    m.scope("gangway doors", () => {
      // two leaves a finger proud of the nose, their foot below it
      for (const s of [-1, 1]) {
        const [a, b] = s > 0 ? [0.006, DOOR_HALF] : [-DOOR_HALF, -0.006], x = TIP + 0.012;
        const top = [2.9, 2.86] as const, q: Pt[] = [[a, 1.28], [b, 1.28], [b, s > 0 ? top[1] : top[0]], [a, s > 0 ? top[0] : top[1]]];
        m.scope("leaf", () => {
          if (l.yellow === "panel") { boss(m, "body", e, [[a, 1.95], [b, 1.95], q[2]!, q[3]!], TIP - 0.08, x); boss(m, "yellow", e, [[a, 1.28], [b, 1.28], [b, 1.95], [a, 1.95]], TIP - 0.08, x); }
          else boss(m, skin, e, q, TIP - 0.08, x);
        });
        m.scope("handle", () => { const c = s * 0.075, y = 1.86; m.rod("fitting", [e * x, y, -e * c], [e * (x + 0.06), y, -e * c], 0.03, 6); m.rod("fitting", [e * (x + 0.05), y, -e * c], [e * (x + 0.05), y, -e * (c + s * 0.09)], 0.016, 4); });
        m.scope("hinges", () => { for (const y of [1.6, 2.42]) boss(m, skin === "yellow" || y < 1.9 ? "yellowDark" : "fitting", e, rect(s * 0.5 - 0.045, y - 0.05, s * 0.5 + 0.045, y + 0.05), TIP - 0.03, x + 0.014); });
      }
      m.scope("seam", () => face(m, "deep", e, rect(-0.006, 1.29, 0.006, 2.88), TIP - 0.004));
      if (l.yellow === "panel") m.scope("white foot", () => face(m, "white", e, rect(-DOOR_HALF, 1.285, DOOR_HALF, 1.31), TIP + 0.016));
    });
  if (l.form !== "centre")
    m.scope("ventilators", () => {
      for (const s of [-1, 1]) {
        n.plate(skin === "yellow" ? "yellowDark" : "fitting", s * 0.66, 2.715, ngon(12, 0.108, 0, 0, 0) as Pt[], 0.012, 0.03);
        n.plate("deep", s * 0.66, 2.715, ngon(12, 0.086, 0, 0, 0) as Pt[], 0.016, 0.01);
        const slot: Pt[] = [], f = n.frameAt(s * 0.66, 2.715);
        for (let i = -2; i <= 2; i++) { const h = Math.sqrt(0.084 * 0.084 - i * i * 0.0009); const c = i * 0.03; slot.push([c - 0.006, -h], [c + 0.006, -h], [c + 0.006, h], [c - 0.006, -h], [c + 0.006, h], [c - 0.006, h]); }
        m.facets(skin === "yellow" ? "yellowDark" : "noseSlat", slot.map(([a, b]): Vec3 => [f.p[0] + f.n[0] * 0.02 + f.t[0] * a + f.b[0] * b, f.p[1] + f.n[1] * 0.02 + f.t[1] * a + f.b[1] * b, f.p[2] + f.n[2] * 0.02 + f.t[2] * a + f.b[2] * b]), f.n);
      }
    });
  if (l.form === "split")
    m.scope("headcode boxes", () => {
      for (const s of [-1, 1])
        m.scope(s < 0 ? "left box" : "right box", () => {
          const O = (a: number, b: number, y0: number, y1: number, r: number): Pt[] => roundRect(Math.min(s * a, s * b), Math.max(s * a, s * b), y0, y1, r, r > 0.04 ? 2 : 1) as Pt[];
          const x = TIP + 0.07;
          m.scope("housing", () => boss(m, "body", e, O(0.5, 1.23, 1.96, 2.54, 0.06), 8.78, x));
          m.scope("rim", () => face(m, "fitting", e, O(0.555, 1.125, 2.065, 2.475, 0.03), x + 0.004));
          m.scope("blind", () => face(m, "black", e, O(0.575, 1.105, 2.085, 2.455, 0.02), x + 0.008));
          m.scope("code", () => ahead(m, "white", e, s < 0 ? "3" : "45", s < 0 ? s * 0.98 : s * 0.82, 2.105, 0.33, x + 0.012));
          m.scope("grab", () => { const z = s * 1.0, y = 2.54; for (const o of [-0.07, 0.07]) m.rod("fitting", [e * 8.98, y - 0.01, -e * (z + o)], [e * 8.98, y + 0.035, -e * (z + o)], 0.012, 4, false); m.rod("fitting", [e * 8.98, y + 0.035, -e * (z - 0.08)], [e * 8.98, y + 0.035, -e * (z + 0.08)], 0.012, 4); });
        });
    });
  if (l.form === "centre")
    m.scope("headcode panel", () => {
      const O = (w: number, y0: number, y1: number, r: number): Pt[] => roundRect(-w, w, y0, y1, r, 3) as Pt[], x = TIP + 0.05;
      m.scope("housing", () => boss(m, skin, e, O(0.62, 2.04, 2.58, 0.1), TIP - 0.12, x));
      m.scope("edge", () => face(m, "yellowDark", e, O(0.638, 2.022, 2.598, 0.115), TIP + 0.004));
      m.scope("lip", () => boss(m, "deep", e, rect(-0.54, 2.015, 0.54, 2.04), TIP - 0.05, x - 0.012));
      for (const s of [-1, 1])
        m.scope("marker lamp", () => {
          boss(m, "black", e, ngon(16, 0.108, 0, s * 0.41, 2.31) as Pt[], x - 0.01, x + 0.012);
          face(m, "lampHead", e, ngon(16, 0.086, 0, s * 0.41, 2.31) as Pt[], x + 0.016);
        });
      // two lamp irons over the panel
      for (const s of [-1, 1]) n.plate("fitting", s * 0.4, 2.72, rect(-0.025, -0.03, 0.025, 0.03) as Pt[], 0.05, 0.06);
    });
  if (l.form === "flush")
    m.scope("marker lamps", () => {
      for (const s of [-1, 1]) {
        boss(m, "yellowDark", e, ngon(14, 0.105, 0, s * 0.69, 2.275) as Pt[], TIP - 0.1, TIP + 0.02);
        face(m, "lampHead", e, ngon(14, 0.08, 0, s * 0.69, 2.275) as Pt[], TIP + 0.025);
      }
    });
  if (l.mark === "distribution") m.scope("nose number", () => n.decal("numberInk", numberOnNose(l.number.replace(/^37 ?/, ""), 0.98, 1.825, 0.12), 0.006));
  m.scope("tail lamps", () => {
    for (const s of [-1, 1]) {
      n.plate("fitting", s * 0.96, 1.657, roundRect(-0.115, 0.115, -0.095, 0.095, 0.05, 2) as Pt[], 0.012, 0.03);
      n.plate("deep", s * 0.96, 1.657, roundRect(-0.095, 0.095, -0.075, 0.075, 0.04, 2) as Pt[], 0.017, 0.01);
      n.plate("lampRed", s * 0.96, 1.657, ngon(10, 0.055, 0, 0, 0) as Pt[], 0.045, 0.04);
    }
  });
  m.scope("lamp irons", () => { for (const s of [-1, 1]) for (const [z, y] of l.form === "centre" ? [[0.74, 1.62], [0.88, 2.25]] as const : [[0.72, 1.58]] as const) n.plate("fitting", s * z, y, rect(-0.022, -0.07, 0.022, 0.05) as Pt[], 0.04, 0.05); });
  m.scope("handrails", () => {
    // upright at each corner; the gangway doors have a short one either side
    const y1 = l.form === "split" ? 1.9 : 2.5;
    for (const s of [-1, 1]) {
      const z = s * 1.17;
      if (l.form !== "flush") m.rod(l.form === "split" ? "fitting" : skin, off(n, z, 1.5, 0.06), off(n, z, y1, 0.06), 0.014, 4);
      if (l.form !== "flush") for (const y of [1.51, y1 - 0.01]) m.rod(l.form === "split" ? "fitting" : skin, off(n, z, y, -0.01), off(n, z, y, 0.06), 0.012, 4, false);
      if (l.form !== "centre") {
        const h = s * 0.56;
        m.rod("fitting", off(n, h, 1.62, 0.05), off(n, h, 1.9, 0.05), 0.012, 4);
        for (const y of [1.63, 1.89]) m.rod("fitting", off(n, h, y, -0.01), off(n, h, y, 0.05), 0.012, 4, false);
      }
    }
  });
  m.scope("corner sockets", () => {
    // the jumper recess in each corner, just ahead of the side
    for (const s of [-1, 1]) {
      const at = (y: number, u: number): Vec3 => { const p = n.at(s * u, y).p, q = n.normal(s * u, y); return [p[0] + q[0] * 0.002, y, p[2] + q[2] * 0.002]; };
      for (const [u, v] of [[1.52, 5 / 3], [5 / 3, 1.9]] as const) {
        const [a, b, c, d] = [at(1.51, u), at(1.51, v), at(1.74, v), at(1.74, u)];
        m.facets("deep", [a, b, c, a, c, d], n.normal((s * (u + v)) / 2, 1.6));
      }
    }
  });
  m.scope("screen foot strip", () => {
    const at = (lat: number, x: number, o: number): Vec3 => {
      let y = 3.17;
      for (let i = 1; i < NOSE_HALF.length; i++) { const [ya, wa] = NOSE_HALF[i - 1]!, [yb, wb] = NOSE_HALF[i]!; if (Math.abs(lat) <= wa && Math.abs(lat) >= wb && ya >= WAIST) y = ya + ((wa - Math.abs(lat)) / (wa - wb)) * (yb - ya); }
      return [e * x, y + o, -e * lat];
    };
    const ls = [-0.93, -0.64, -0.45, -0.26, 0.26, 0.45, 0.64, 0.93];
    for (let i = 1; i < ls.length; i++) m.rod("black", at(ls[i - 1]!, 7.62 - Math.abs(ls[i - 1]!) * 0.12, 0.012), at(ls[i]!, 7.62 - Math.abs(ls[i]!) * 0.12, 0.012), 0.014, 4, i === 1 || i === ls.length - 1);
  });
}

function numberOnNose(text: string, lat: number, y: number, h: number): Pt[] {
  const style = { width: 0.56, weight: 0.15, gap: 0.14 };
  return letters(text, lat - wordWidth(text, h, style) / 2, y, h, false, style);
}

const noseFace = (l: C37Livery): SeriesCabFace => ({
  dJoin: TIP - NOSE_BACK,
  dSide: END,
  profile: NOSE_LINE,
  corner: [[FOOT, 0.06], [1.35, 0.06], [NOSE_FOOT, 0.3], [CROWN, 0.3]],
  cornerDepth: [[FOOT, 0.03], [1.35, 0.06], [NOSE_FOOT, 0.25], [3.02, 0.22], [3.13, 0.1], [3.17, 0.05]],
  bulge: [[FOOT, 0.02], [1.35, 0.02], [NOSE_FOOT, 0.07], [3.02, 0.07], [3.13, 0.02], [3.17, 0]],
  cols: [3, 3, 1, 1],
  tolerance: 0.02,
  rows: [FOOT, 1.2, 1.35, NOSE_FOOT, 1.5, 1.62, WAIST, 2.68, 2.76, 2.84, 2.92, 3.02, 3.08, 3.13, 3.17],
  roofFrom: 9,
  wrap: true,
  panes: [],
  layers: [
    ...(l.yellow === "end"
      ? [{ mat: "bonnet", name: "nose top", inside: (q: NoseQuery) => q.y >= WAIST }, { mat: "yellow", name: "yellow end", inside: (q: NoseQuery) => q.y >= 1.36 && q.d <= END + 1e-6 }]
      : [
        { mat: "bonnet", name: "nose top", inside: (q: NoseQuery) => q.y >= WAIST && q.d >= 0.17 },
        { mat: "yellow", name: "yellow panel", where: { face: true, y: [1.36, 1.95] as const }, inside: (q: NoseQuery) => q.y >= 1.36 && q.y <= 1.95 && Math.abs(q.lat) <= 0.98 },
      ]),
    { mat: "under", name: "over the buffer beam", where: { y: [FOOT, 1.36] as const }, inside: (q) => Math.abs(q.u) < 2 && q.y < 1.36 },
  ],
  fittings: (m, n) => m.scope("nose fittings", () => noseFittings(m, n, l)),
});

const pane = (name: string, pts: readonly Pt[], s: number): NoseLayer => {
  const ys = pts.map((p) => p[1]);
  return { mat: "glass", name, where: { face: true, y: [Math.min(...ys), Math.max(...ys)] }, inside: (q) => Math.abs(q.u) <= 2 && within(pts, s * q.lat, q.y) };
};
/** The rubber round a pane: a flat strip along its outline, standing just off the skin. */
function seal(m: MeshBuilder, n: CabNose, pts: readonly Pt[], s: number): void {
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const out: Vec3[] = [], P = (i: number, g: number): Vec3 => { const [x, y] = pts[i % pts.length]!, l = Math.hypot(x - cx, y - cy); return off(n, s * (x + ((x - cx) / l) * g), y + ((y - cy) / l) * g, 0.005); };
  for (let i = 0; i < pts.length; i++) { const [a, b, c, d] = [P(i, -0.02), P(i + 1, -0.02), P(i + 1, SEAL), P(i, SEAL)]; out.push(a, b, c, a, c, d); }
  m.facets("rubber", out, n.normal(n.uAt(s * cx, cy), cy));
}

const cabFront = (): SeriesCabFace => ({
  dJoin: CAB_TIP - CAB_BACK,
  dSide: 0.62,
  profile: CAB_LINE,
  corner: [[WAIST, 0.3], [3.65, 0.3], [3.8, 0.2], [CROWN, 0.05]],
  cornerDepth: [[WAIST, 0.12], [2.8, 0.18], [3.0, 0.2], [3.37, 0.12], [3.65, 0.06], [3.88, 0.03], [CROWN, 0.01]],
  bulge: [[WAIST, 0.17], [3.5, 0.17], [3.7, 0.1], [3.88, 0.04], [CROWN, 0]],
  cols: [3, 3, 1, 1],
  tolerance: 0.04,
  rows: [WAIST, 2.8, 3.0, 3.2, CANT, 3.5, 3.65, 3.8, 3.88, CROWN],
  roofFrom: 9,
  wrap: true,
  panes: [],
  layers: [
    { mat: "roofPaint", name: "cab roof", inside: (q) => q.y >= CANT },
    { mat: "surround", name: "surround", inside: (q) => q.d <= lerp(SURROUND, q.y) },
    pane("centre pane", CENTRE_PANE, 1), pane("left pane", SIDE_PANE, -1), pane("right pane", SIDE_PANE, 1),
  ],
  fittings: (m, n) => {
    m.scope("seals", () => { seal(m, n, CENTRE_PANE, 1); for (const s of [-1, 1]) seal(m, n, SIDE_PANE, s); });
    m.scope("wipers", () => {
      for (const s of [-1, 1]) {
        m.rod("black", off(n, s * 0.5, 3.13, 0), off(n, s * 0.5, 3.13, 0.04), 0.02, 4);
        m.rod("black", off(n, s * 0.5, 3.13, 0.035), off(n, s * 0.8, 3.25, 0.03), 0.009, 4);
        m.rod("black", off(n, s * 0.62, 3.14, 0.024), off(n, s * 0.93, 3.33, 0.024), 0.012, 4);
      }
    });
  },
});

/** The cab side window over the waist, and the small quarter light ahead of it under the leaning surround. */
export const CAB_WINDOW: Pt[] = [[6.42, 2.68], [6.8, 2.68], [6.8, 3.2], [6.76, 3.24], [6.46, 3.24], [6.42, 3.2]];
const QUARTER_LIGHT: Pt[] = [[6.86, 2.68], [6.985, 2.68], [6.86, 3.03]];

function cabSides(m: MeshBuilder, l: C37Livery, e: number): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right cab side" : "left cab side", () => {
      const X = (q: readonly Pt[]): Pt[] => q.map(([x, y]): Pt => [e * x, y]);
      m.scope("frame", () => lay(m, "frame", s, [X([[6.36, 2.625], [7.05, 2.625], [6.8, 3.3], [6.36, 3.3]])], 0.003));
      m.scope("seal", () => lay(m, "rubber", s, [X([[6.39, 2.65], [6.83, 2.65], [6.83, 3.24], [6.79, 3.275], [6.42, 3.275], [6.39, 3.24]])], 0.005));
      m.scope("pane", () => lay(m, "glass", s, [X(CAB_WINDOW), X(QUARTER_LIGHT)], 0.007));
      const foot = l.louvreFoot[e > 0 ? 1 : 0];
      m.scope("nose louvres", () => {
        for (const [a, b] of [[7.44, 8.03], [8.08, 8.66]] as const) {
          const [x0, x1] = mirror(e, a, b);
          m.scope("panel", () => louvre(m, s, x0, x1, foot, 2.53, { mat: "noseSlat", frame: "noseFrame", n: foot < 1.8 ? 17 : 10, bar: true }));
        }
      });
      if (l.mark === "arrow") m.scope("cab stripes", () => { if (e === -1) for (let i = 0; i < 2; i++) lay(m, "yellow", s, [X([[6.4, 2.47 + i * 0.06], [7.0, 2.47 + i * 0.06], [7.0, 2.505 + i * 0.06], [6.4, 2.505 + i * 0.06]])], 0.007); });
      // the round cap low on the nose's side
      if (l.form === "split") m.scope("cap", () => { const q = ngon(10, 0.075, 0, e * 8.46, 1.65); lay(m, "fitting", s, [q as Pt[]], 0.004); lay(m, "body", s, [ngon(10, 0.055, 0, e * 8.46, 1.65) as Pt[]], 0.008); });
      else if (foot > 1.8) m.scope("cap", () => lay(m, l.mark === "distribution" ? "capRed" : "fitting", s, [ngon(10, 0.06, 0, e * 8.46, 1.65) as Pt[]], 0.01));
    });
}

function cabRoof(m: MeshBuilder, l: C37Livery, e: number): void {
  if (l.form === "centre")
    m.scope("horns", () => {
      for (const z of [-0.2, 0.2]) {
        const y = CROWN + 0.03;
        block(m, "fitting", Math.min(e * 6.62, e * 6.7), Math.max(e * 6.62, e * 6.7), CROWN - 0.05, y, z - 0.03, z + 0.03);
        m.sweep("hornBox", "x", ngon(10, 0.03, 0, z, y), e * 6.55, ngon(10, 0.045, 0, z, y), e * 6.82);
        m.sweep("hornBox", "x", ngon(10, 0.045, 0, z, y), e * 6.82, ngon(10, 0.082, 0, z, y), e * 6.93);
        m.scope("mouth", () => face(m, "deep", e, ngon(10, 0.064, 0, -e * z, y) as Pt[], 6.936));
      }
    });
  else
    m.scope("horn box", () => {
      const [a, b] = mirror(e, 6.38, 6.77);
      block(m, "hornBox", a, b, CROWN - 0.05, 3.975, -0.17, 0.17);
      m.scope("mesh", () => face(m, "deep", e, rect(-0.14, 3.935, 0.14, 3.968), 6.775));
    });
}

/** One cab: the nose, the cab front over it, the sides' windows and louvres. */
export function brClass37Cab(m: MeshBuilder, l: C37Livery, e: number): void {
  const paint = (base: string) => ({ sides: [[0, 0, base]] as const, face: [], roof: base === "body" ? "bonnet" : "roofPaint", skirt: "under", S: 9, A: 0, number: "" });
  m.scope("nose", () => drawCabFace(m, noseFace(l), e, TIP, NOSE_HALF, paint("body")));
  m.scope("cab front", () => drawCabFace(m, cabFront(), e, CAB_TIP, SECTION.filter(([y]) => y >= WAIST - 1e-9), paint("upper")));
  cabSides(m, l, e);
  cabRoof(m, l, e);
}
