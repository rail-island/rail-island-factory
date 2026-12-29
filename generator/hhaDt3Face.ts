// The two cab fronts of the Hamburg DT3 on the series kit's cab face (seriesCab.ts), and the coupler and
// aprons under them. Measured with cameras fitted to five photographs in assets/hha-dt3/ (width 2.48 m,
// crown 3.35 m, the side's doors and windows from the side view); about 285 px/m on the closest of them.
// Lateral positions are seen from ahead, the viewer's right positive; d metres behind the face's tip.
//
// - `dt3`: the front the DT3 was built with, as the DT3-LZB units 921 - 926 kept it: all red and upright, a
//   framed windscreen between two windows that wrap round the corners, red posts between them, the lit
//   sign in its long rounded frame, and a red box standing off the face with two square lamps a side
//   (the red tail lamp outside) over a black ribbed bumper.
// - `dt3e`: the DT3-E's glass-fibre front: a white panel widening downward between red corners.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose } from "./cabNose.ts";
import type { Pt } from "./sliceLoft.ts";
import type { FaceRect, SeriesCabFace } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { roundedOutline } from "./usTransit.ts";
import { block } from "./vehicleParts.ts";

/** The body's half width, its underside (B, A) and belly, the shoulder over the windows and the crown. */
export const HALF_W = 1.24;
export const FOOT = 0.93;
export const BELLY = 0.97;
export const SHOULDER = 2.93;
export const CROWN = 3.35;
/** Where the red front ends and the stainless side begins; the coupler's head ahead of the tip. */
export const JOIN = 0.38;
export const REACH = 0.25;

export type At = (d: number, y: number, lat: number) => Vec3;
/** Model points off the face's tip plane. */
export const placed = (n: CabNose): At => (d, y, lat) => [n.s.e * (n.s.xTip - d), y, -n.s.e * lat];
export const sorted = (ys: readonly number[]): number[] => [...new Set(ys)].sort((a, b) => a - b);
export const fan = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!); return out; };
export const rect = (a: number, e: number, y0: number, y1: number): Pt[] => [[a, y0], [e, y0], [e, y1], [a, y1]];
export const rounded = (a: number, e: number, y0: number, y1: number, r: number): Pt[] => roundedOutline(a, e, y0, y1, r);
export const grown = (r: FaceRect, by: number, mat: string): FaceRect => ({ lat: [r.lat[0] - by, r.lat[1] + by], y: [r.y[0] - by, r.y[1] + by], r: r.r + by, mat });

/** Lettering on the skin, from lat a, its foot at y. */
export function text(n: CabNose, mat: string, t: string, a: number, y: number, h: number, w: number, stroke: number, proud: number): void {
  n.decal(mat, strokeText(t, a, y, h, w, w * 0.28, false, stroke), proud);
}
export const widthOf = (t: string, w: number): number => strokeWidth(t, w, w * 0.28);

/** The Hochbahn's emblem: the castle with H H over A, about (lat, y), `r` its ring's radius. */
export function emblem(n: CabNose, lat: number, y: number, r: number, castle: string, gate: string, proud: number): void {
  const at = (p: readonly Pt[]): Pt[] => p.map(([u, v]): Pt => [lat + u * r, y + v * r]);
  const box = (a: number, e: number, y0: number, y1: number): Pt[] => fan(at(rect(a, e, y0, y1)));
  n.decal(castle, [
    ...box(-0.6, -0.22, 0.02, 0.5), ...box(0.22, 0.6, 0.02, 0.5), ...box(-0.18, 0.18, 0.02, 0.58), ...box(-0.6, 0.6, -0.66, -0.04),
    ...box(-0.05, 0.05, 0.62, 0.86), ...box(-0.12, 0.12, 0.7, 0.78), ...box(-0.45, -0.32, 0.62, 0.74), ...box(0.32, 0.45, 0.62, 0.74),
  ], proud);
  // the letters stand out of the castle in the ground's colour
  const g = (a: number, e: number, y0: number, y1: number): Pt[] => box(a, e, y0, y1);
  n.decal(gate, [
    ...g(-0.45, -0.37, 0.3, 0.5), ...g(-0.45, -0.37, 0.02, 0.22), ...g(0.37, 0.45, 0.3, 0.5), ...g(0.37, 0.45, 0.02, 0.22),
    ...g(-0.24, -0.16, -0.66, -0.2), ...g(0.16, 0.24, -0.66, -0.2), ...g(-0.16, 0.16, -0.28, -0.2), ...g(-0.16, 0.16, -0.5, -0.42),
  ], proud + 0.003);
}
/** A thin ring on the skin. */
export function ring(n: CabNose, mat: string, lat: number, y: number, r0: number, r1: number, proud: number): void {
  const k = 20, tris: Pt[] = [];
  const at = (i: number, r: number): Pt => [lat + r * Math.cos((2 * Math.PI * i) / k), y + r * Math.sin((2 * Math.PI * i) / k)];
  for (let i = 0; i < k; i++) tris.push(at(i, r0), at(i, r1), at(i + 1, r1), at(i, r0), at(i + 1, r1), at(i + 1, r0));
  n.decal(mat, tris, proud);
}
/** The HVV's mark: the bent line and its letters. */
export function hvv(n: CabNose, line: string, letters: string, a: number, y: number, proud: number): void {
  n.decal(line, [...fan(rect(a, a + 0.17, y, y + 0.012)), ...fan([[a + 0.155, y], [a + 0.175, y], [a + 0.225, y + 0.09], [a + 0.205, y + 0.09]]), ...fan(rect(a + 0.21, a + 0.4, y + 0.08, y + 0.092))], proud);
  text(n, letters, "HVV", a + 0.225, y + 0.006, 0.062, 0.044, 0.013, proud);
}

/** A quadrilateral wound to face away from `from`. */
function quad(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, from: Vec3): void {
  const u: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v: Vec3 = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
  const n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(n[0], n[1], n[2]);
  if (l < 1e-9) return;
  const mid: Vec3 = [(a[0] + b[0] + c[0] + d[0]) / 4 - from[0], (a[1] + b[1] + c[1] + d[1]) / 4 - from[1], (a[2] + b[2] + c[2] + d[2]) / 4 - from[2]];
  const k = (n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0 ? -1 : 1) / l;
  m.facets(mat, [a, b, c, a, c, d], [n[0] * k, n[1] * k, n[2] * k]);
}

/** A box across the front: its section [d, y] (closed, convex), half width hw at each corner, the ends' slant in those widths. */
function bar(m: MeshBuilder, mat: string, P: At, section: ReadonlyArray<readonly [number, number, number]>): void {
  const mid: Vec3 = P(section.reduce((s, q) => s + q[0], 0) / section.length, section.reduce((s, q) => s + q[1], 0) / section.length, 0);
  for (let i = 0; i < section.length; i++) {
    const a = section[i]!, b = section[(i + 1) % section.length]!;
    quad(m, mat, P(a[0], a[1], -a[2]), P(a[0], a[1], a[2]), P(b[0], b[1], b[2]), P(b[0], b[1], -b[2]), mid);
  }
  for (const s of [-1, 1]) for (let i = 1; i + 1 < section.length; i += 2) {
    const a = section[0]!, b = section[i]!, c = section[i + 1]!, d = section[Math.min(i + 2, section.length - 1)]!;
    quad(m, mat, P(a[0], a[1], s * a[2]), P(b[0], b[1], s * b[2]), P(c[0], c[1], s * c[2]), P(d[0], d[1], s * d[2]), mid);
  }
}

/** The ribbed bumper: a dark bar `hw` wide each side with four ribs standing out of it. */
export const BUMPER = { hw: 0.9, y: [0.885, 1.045] as const, proud: 0.12 };
export function bumper(m: MeshBuilder, P: At, rib: string, groove: string, hw: number, y0: number, y1: number, proud = BUMPER.proud): void {
  const p = proud, k = 4, h = (y1 - y0) / k;
  bar(m, groove, P, [[0.06, y0 + 0.004, hw + 0.04], [-p + 0.035, y0 + 0.004, hw - 0.03], [-p + 0.035, y1 - 0.004, hw - 0.03], [0.06, y1 - 0.004, hw + 0.04]]);
  for (let i = 0; i < k; i++) {
    const a = y0 + i * h;
    bar(m, rib, P, [[0.05, a, hw + 0.045], [-p + 0.01, a, hw - 0.02], [-p, a + 0.008, hw - 0.025], [-p, a + h * 0.52, hw - 0.025], [-p + 0.012, a + h * 0.66, hw - 0.018], [0.05, a + h * 0.66, hw + 0.045]]);
  }
}

// ---- the front it was built with

/** The windscreen, the windows round the corners and the sign: the panes inside their rubber frames. */
export const SCREEN: FaceRect = { lat: [-0.66, 0.66], y: [1.965, 2.77], r: 0.075 };
export const CORNER_PANE: Pt = [0.8, 1.165];
const cornerPane = (s: 1 | -1): FaceRect => ({ lat: s > 0 ? [CORNER_PANE[0], CORNER_PANE[1]] : [-CORNER_PANE[1], -CORNER_PANE[0]], y: [1.965, 2.77], r: 0.075 });
export const SIGN: FaceRect = { lat: [-0.575, 0.575], y: [2.888, 3.022], r: 0.062 };
const FRAME = 0.032;
/** The raised red box with the lamps: half width, heights, how far its front stands off the face. */
export const LEDGE = { hw: 1.02, y: [1.166, 1.452] as const, proud: 0.065 };
/** The square lamps' centres (the clear head lamp inside, the red tail lamp outside), their height and size. */
export const LAMPS = { head: 0.603, tail: 0.834, y: 1.306, size: 0.125 };

const OLD_PROFILE: Pt[] = [[FOOT, 0.05], [BELLY, 0.02], [1.03, 0], [2.8, 0], [3.03, 0.008], [3.12, 0.03], [3.2, 0.07], [3.27, 0.135], [3.32, 0.225], [CROWN, JOIN]];

/** The box: its front bowed with the face, its ends returning to the face where the corner turns away. */
function ledge(m: MeshBuilder, n: CabNose, P: At): void {
  const cols = [-LEDGE.hw, -0.7, -0.35, 0, 0.35, 0.7, LEDGE.hw];
  const front = (lat: number): number => -LEDGE.proud + 0.02 * (lat / LEDGE.hw) ** 2;
  const [y0, y1] = LEDGE.y;
  // front corners (rolled edges top and bottom), then back into the skin
  const rows: ReadonlyArray<readonly [number, number]> = [[y0 - 0.012, 0.12], [y0 + 0.002, 0.012], [y0 + 0.018, 0], [y1 - 0.02, 0], [y1 - 0.004, 0.014], [y1 + 0.02, 0.12]];
  const from = P(0.4, (y0 + y1) / 2, 0);
  m.scope("box", () => {
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < cols.length; j++) {
      const at = (r: number, c: number): Vec3 => P(front(cols[c]!) + rows[r]![1], rows[r]![0], cols[c]!);
      quad(m, "red", at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), from);
    }
    for (const s of [-1, 1]) {
      const p = (r: number, back: number): Vec3 => P(back > 0 ? back : front(LEDGE.hw) + rows[r]![1], rows[r]![0], s * LEDGE.hw);
      for (let i = 0; i + 1 < rows.length; i++) quad(m, "red", p(i, 0), p(i + 1, 0), p(i + 1, 0.2), p(i, 0.2), P(0, (y0 + y1) / 2, 0));
    }
  });
  const plate = (mat: string, lat: number, half: number, proud: number, r: number): void => {
    const o = rounded(-half, half, -half, half, r), d = front(lat);
    m.slab(mat, o.map(([u, v]): Vec3 => P(d - proud, LAMPS.y + v, lat + u)), [-n.s.e * 0.03, 0, 0]);
  };
  for (const s of [-1, 1]) for (const [k, lat] of [["head", LAMPS.head], ["tail", LAMPS.tail]] as const) m.scope(`${k} lamp`, () => {
    m.scope("frame", () => plate("redDark", s * lat, LAMPS.size / 2 + 0.02, 0.012, 0.022));
    m.scope("rubber", () => plate("rubber", s * lat, LAMPS.size / 2 + 0.006, 0.017, 0.02));
    m.scope("lens", () => plate(k === "head" ? "lampHead" : "lampRed", s * lat, LAMPS.size / 2 - 0.006, 0.022, 0.018));
  });
  m.scope("bars", () => {
    // the three white bars of the 1960s Hochbahn
    for (const u of [-0.088, 0, 0.088]) m.facets("white", fan(rect(u - 0.029, u + 0.029, 1.208, 1.407)).map(([lat, y]): Vec3 => P(front(0) - 0.004, y, lat)), [n.s.e, 0, 0]);
  });
}

/** The sign's text beside the line's coloured box. */
export function sign(n: CabNose, r: FaceRect, line: string, box: string, digits: string, dest: string, ink: string, width: number, proud = 0): void {
  const [a, e] = r.lat, h = (r.y[1] - r.y[0]) * 0.62, y = (r.y[0] + r.y[1] - h) / 2, b = 0.24;
  n.decal(box, fan(rect(a + 0.05, a + 0.05 + b, r.y[0] + 0.006, r.y[1] - 0.006)), proud + 0.006);
  text(n, digits, line, a + 0.05 + (b - widthOf(line, 0.075)) / 2, y, h, 0.075, 0.017, proud + 0.01);
  const room = e - 0.05 - (a + 0.05 + b + 0.05);
  const w = Math.min(width, (width * room) / widthOf(dest, width));
  // the small i's are drawn here: at this height the stroke font's dots run into their stems
  const at = a + 0.05 + b + 0.05 + (room - widthOf(dest, w)) / 2;
  text(n, ink, dest.replace(/i/g, " "), at, y, h, w, 0.0115, proud + 0.008);
  for (let i = 0; i < dest.length; i++) if (dest.charAt(i) === "i") {
    const u = at + i * w * 1.28 + w / 2;
    n.decal(ink, [...fan(rect(u - 0.006, u + 0.006, y, y + h * 0.6)), ...fan(rect(u - 0.0065, u + 0.0065, y + h * 0.78, y + h * 0.94))], proud + 0.008);
  }
}

export function dt3OldFace(): SeriesCabFace {
  const screens = [SCREEN, cornerPane(1), cornerPane(-1)];
  return {
    dJoin: JOIN, dSide: JOIN - 0.01, reach: REACH, first: 2.55, roofFrom: CROWN + 1, bulge: 0.03, tolerance: 0.006, cols: [2, 5, 1, 1],
    profile: OLD_PROFILE,
    // the upright corners: 0.42 m across, 0.33 m deep, the windows running into them
    corner: [[FOOT, 0.34], [1.2, 0.42], [2.9, 0.42], [3.15, 0.4], [CROWN, 0.2]],
    cornerDepth: [[FOOT, 0.27], [1.05, 0.33], [2.95, 0.33], [3.2, 0.24], [CROWN, 0]],
    rows: sorted([...OLD_PROFILE.map((p) => p[0]), 1.5, 1.93, 2.4, 2.86]),
    bands: () => [[0, 9, "red"]],
    wrap: true,
    lod: { profile: [[FOOT, 0], [3.0, 0], [3.2, 0.08], [CROWN, JOIN]], corner: [[FOOT, 0.3], [CROWN, 0.2]], rows: [FOOT, 3.0, 3.2, CROWN] },
    lodGlass: { hw: 1.1, y: [1.95, 2.79] },
    lodPaint: [{ lat: [-0.79, -0.7], y: [1.95, 2.79], mat: "red" }, { lat: [0.7, 0.79], y: [1.95, 2.79], mat: "red" }],
    masks: [...screens.map((r) => grown(r, FRAME, "rubber")), grown(SIGN, 0.028, "rubber")],
    panes: [...screens, { ...SIGN, mat: "signLit" }],
    wipers: [],
    fittings: (m, n) => {
      const P = placed(n);
      m.scope("sign text", () => sign(n, SIGN, "U2", "signRed", "white", "Niendorf-Nord", "ink", 0.062));
      m.scope("emblem", () => { ring(n, "white", 0, 1.655, 0.122, 0.13, 0.005); emblem(n, 0, 1.65, 0.13, "white", "red", 0.005); });
      m.scope("hvv", () => hvv(n, "white", "white", 0.49, 1.5, 0.005));
      m.scope("lamp box", () => ledge(m, n, P));
      m.scope("bumper", () => bumper(m, P, "bumperRib", "bumperGroove", BUMPER.hw, BUMPER.y[0], BUMPER.y[1]));
      m.scope("wiper", () => wiper(m, P, 0.01, 1.865, -0.5, 2.36, 0.02));
      underFront(m, P);
    },
  };
}

/** A wiper: its spindle's box, the arm and the blade over the glass. */
export function wiper(m: MeshBuilder, P: At, a: number, y0: number, b: number, y1: number, d1: number): void {
  const mid: Pt = [a + (b - a) * 0.45, y0 + (y1 - y0) * 0.45];
  m.rod("wiperArm", P(-0.03, y0, a), P(-0.045 + d1 * 0.5, mid[1], mid[0]), 0.013, 5);
  m.rod("rubber", P(-0.035 + d1 * 0.4, mid[1] - (y1 - y0) * 0.1, mid[0] - (b - a) * 0.1), P(-0.03 + d1, y1, b), 0.01, 5);
  m.rod("rubber", P(0.02, y0, a), P(-0.05, y0, a), 0.022, 8);
}

/** The Scharfenberg coupler: its head 0.25 m ahead of the tip, the cable boxes at its foot; the dark aprons beside it. */
export function underFront(m: MeshBuilder, P: At): void { couplerHead(m, P); aprons(m, P); }
/** The coupler alone; `marks` false leaves the yellow plugs of the cable boxes out (the DT1). */
export function couplerHead(m: MeshBuilder, P: At, marks = true): void {
  m.scope("coupler", () => {
    const f = -REACH, face = (mat: string, o: readonly Pt[], d0: number, d1: number): void => {
      const a = P(d0, 0, 0), b = P(d1, 0, 0);
      m.slab(mat, o.map(([u, v]): Vec3 => P(d0, v, u)), [b[0] - a[0], 0, 0]);
    };
    // the head's plate, broad at the foot and round at the top
    face("coupler", [[-0.235, 0.46], [0.235, 0.46], [0.25, 0.6], [0.2, 0.73], [0.12, 0.8], [-0.12, 0.8], [-0.2, 0.73], [-0.25, 0.6]], f + 0.02, f + 0.12);
    m.rod("couplerLight", P(f + 0.03, 0.645, -0.11), P(f + 0.004, 0.645, -0.11), 0.095, 12);
    m.rod("couplerLight", P(f + 0.022, 0.645, -0.11), P(f, 0.645, -0.11), 0.04, 8);
    m.rod("recess", P(f + 0.03, 0.645, 0.115), P(f + 0.014, 0.645, 0.115), 0.098, 12);
    m.scope("cable boxes", () => {
      for (const s of [-1, 1]) {
        const o: Pt[] = [[s * 0.06, 0.345], [s * 0.3, 0.345], [s * 0.3, 0.455], [s * 0.06, 0.455]];
        face("coupler", s > 0 ? o : [...o].reverse(), f + 0.015, f + 0.3);
        const q: Pt[] = [[s * 0.11, 0.375], [s * 0.2, 0.375], [s * 0.2, 0.42], [s * 0.11, 0.42]];
        if (marks) face("warnYellow", s > 0 ? q : [...q].reverse(), f + 0.01, f + 0.03);
      }
    });
    const bar: Pt[] = [[-0.15, 0.5], [0.15, 0.5], [0.13, 0.75], [-0.13, 0.75]];
    face("coupler", bar, f + 0.12, f + 0.42);
    m.rod("under", P(f + 0.4, 0.64, 0), P(1.5, 0.64, 0), 0.075, 8);
    // the hose from the bumper to the head
    const hose: Vec3[] = [P(-0.13, 0.97, 0.06), P(-0.17, 0.88, 0.05), P(f + 0.08, 0.79, 0.02)];
    for (let i = 0; i + 1 < hose.length; i++) m.rod("rubber", hose[i]!, hose[i + 1]!, 0.013, 5);
  });
}
function aprons(m: MeshBuilder, P: At): void {
  m.scope("aprons", () => {
    // two dark plates under the front's corners, stepped down beside the coupler
    for (const s of [-1, 1]) {
      const [a, b] = [P(0.36, 0.42, s * 0.62), P(0.42, FOOT + 0.01, s * 0.98)];
      block(m, "under", Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1], b[1], Math.min(a[2], b[2]), Math.max(a[2], b[2]));
      const [p, q] = [P(0.42, 0.42, s * 0.62), P(0.95, FOOT + 0.01, s * 0.66)];
      block(m, "under", Math.min(p[0], q[0]), Math.max(p[0], q[0]), p[1], q[1], Math.min(p[2], q[2]), Math.max(p[2], q[2]));
    }
    const [a, b] = [P(0.9, 0.5, -0.6), P(0.96, FOOT + 0.01, 0.6)];
    block(m, "under", Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1], b[1], -0.6, 0.6);
  });
}

// ---- the DT3-E's front

/** The white panel's half width between the red corners by height: it widens toward the foot. */
export const PANEL: Pt[] = [[FOOT, 1.052], [1.7, 1.003], [2.83, 0.9], [3.114, 0.874], [CROWN, 0.85]];
const panelAt = (y: number): number => { for (let i = 1; i < PANEL.length; i++) { const a = PANEL[i - 1]!, b = PANEL[i]!; if (y <= b[0]) return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); } return PANEL[PANEL.length - 1]![1]; };
/** The panel's outline between two heights, `by` narrower on each side. */
const panel = (y0: number, y1: number, by: number): Pt[] => {
  const ys = sorted([y0, ...PANEL.map((p) => p[0]).filter((y) => y > y0 && y < y1), y1]);
  return [...ys.map((y): Pt => [panelAt(y) - by, y]), ...[...ys].reverse().map((y): Pt => [by - panelAt(y), y])];
};
/** The black field round the windscreen, the band over it with the sign, and the windscreen's glass. */
export const BLACK: Pt = [1.695, 3.114];
export const GLASS_E: Pt = [1.92, 2.77];
export const SIGN_E: FaceRect = { lat: [-0.6, 0.6], y: [2.872, 3.06], r: 0.012 };
export const LAMPS_E = { lat: [0.584, 0.958] as const, y: [1.412, 1.622] as const };
const E_PROFILE: Pt[] = [[FOOT, 0.012], [BELLY, 0], [1.35, 0], [1.7, 0.02], [2.0, 0.06], [2.4, 0.12], [2.83, 0.18], [3.114, 0.225], [3.2, 0.25], [3.28, 0.29], [3.325, 0.33], [CROWN, JOIN]];

export function dt3eFace(): SeriesCabFace {
  return {
    dJoin: JOIN, dSide: JOIN - 0.004, reach: REACH, first: 2.55, roofFrom: CROWN + 1, bulge: [[FOOT, 0.04], [2.0, 0.04], [3.0, 0.02], [CROWN, 0]], tolerance: 0.006, cols: [2, 5, 1, 1],
    profile: E_PROFILE,
    // the red corners roll round from the panel's edge to the side
    corner: [[FOOT, 0.2], [1.7, 0.25], [2.9, 0.3], [3.15, 0.34], [CROWN, 0.2]],
    cornerDepth: [[FOOT, 0.2], [1.7, 0.2], [2.4, 0.16], [3.0, 0.12], [3.2, 0.08], [CROWN, 0]],
    rows: sorted([...E_PROFILE.map((p) => p[0]), 1.05]),
    bands: () => [[0, 9, "red"]],
    wrap: true,
    lod: { profile: [[FOOT, 0], [1.7, 0.02], [3.114, 0.225], [CROWN, JOIN]], corner: [[FOOT, 0.2], [CROWN, 0.2]], rows: [FOOT, 1.7, 3.114, CROWN] },
    lodGlass: { hw: 0.95, y: [1.7, 3.1] },
    lodPaint: [{ lat: [-1.03, 1.03], y: [FOOT, 1.7], mat: "white" }],
    fields: [
      // the black runs from red to red; below and above it a dark joint parts the white from the red
      { mat: "blackPanel", pts: panel(FOOT, CROWN, -0.012) },
      { mat: "white", pts: panel(FOOT, BLACK[0], 0.004) },
      { mat: "white", pts: panel(BLACK[1], CROWN, 0.004) },
      { mat: "cabGlass", pts: panel(GLASS_E[0], GLASS_E[1], 0.045) },
    ],
    panes: [],
    fittings: (m, n) => {
      const P = placed(n);
      m.scope("sign", () => {
        n.decal("signDark", fan(rect(SIGN_E.lat[0], SIGN_E.lat[1], SIGN_E.y[0], SIGN_E.y[1])), 0.012);
        sign(n, SIGN_E, "U3", "signOrange", "white", "Schlump - Barmbek", "signText", 0.052, 0.01);
      });
      m.scope("brow", () => {
        // the band over the screen stands forward of the glass
        const lat = panelAt(2.83) - 0.01;
        bar(m, "blackPanel", P, [[0.28, 2.8, lat], [0.165, 2.8, lat], [0.16, 2.83, lat], [0.3, 2.845, lat]]);
      });
      m.scope("hood", () => {
        // the white hump over the wiper's gear, notched up into the black field
        const out: Pt[] = [[-0.5, 1.7], [0.5, 1.7], [0.455, 1.78], [0.375, 1.89], [-0.375, 1.89], [-0.455, 1.78]];
        m.slab("white", out.map(([u, y]): Vec3 => P(-0.045 + (y - 1.7) * 0.2, y, u)), [-n.s.e * 0.09, 0, 0]);
        n.decal("blackPanel", fan([[-0.27, 1.692], [0.27, 1.692], [0.24, 1.704], [-0.24, 1.704]]), 0.006);
      });
      m.scope("panel joint", () => n.decal("seamGrey", fan(rect(-panelAt(1.33) + 0.02, panelAt(1.33) - 0.02, 1.327, 1.337)), 0.004));
      for (const s of [-1, 1]) m.scope("lamps", () => {
        // one rounded black housing a side: the red tail lamp outside, the head lamp inside
        const [a, e] = LAMPS_E.lat, [y0, y1] = LAMPS_E.y, c = (a + e) / 2;
        const plate = (mat: string, l0: number, l1: number, v0: number, v1: number, r: number, proud: number): void =>
          n.plate(mat, (s * (l0 + l1)) / 2, (v0 + v1) / 2, rounded((l0 - l1) / 2, (l1 - l0) / 2, (v0 - v1) / 2, (v1 - v0) / 2, r), proud, 0.03, { lat: s * c, y: (y0 + y1) / 2 });
        m.scope("frame", () => plate("lampFrame", a, e, y0, y1, 0.035, 0.012));
        m.scope("rubber", () => plate("rubber", a + 0.02, e - 0.02, y0 + 0.02, y1 - 0.02, 0.03, 0.016));
        m.scope("head", () => plate("lampHead", a + 0.045, e - 0.145, y0 + 0.045, y1 - 0.045, 0.025, 0.021));
        m.scope("tail", () => plate("lampRed", e - 0.135, e - 0.045, y0 + 0.045, y1 - 0.045, 0.025, 0.021));
      });
      m.scope("lettering", () => {
        n.decal("signRed", fan(ngon(20, 0.07, 0, -0.305, 1.488) as Pt[]), 0.004);
        emblem(n, -0.305, 1.488, 0.068, "white", "signRed", 0.007);
        text(n, "ink", "HOCHBAHN", -0.197, 1.442, 0.096, 0.063, 0.017, 0.005);
        text(n, "ink", "817-1", 0.6, 1.215, 0.092, 0.058, 0.015, 0.005);
        hvv(n, "signBlue", "signRed", 0.59, 1.1, 0.005);
      });
      m.scope("bumper", () => bumper(m, P, "bumperRed", "bumperRedDark", 0.92, 0.86, 1.02));
      m.scope("wiper", () => wiper(m, P, 0.3, 1.91, 0.7, 2.42, 0.15));
      underFront(m, P);
    },
  };
}
