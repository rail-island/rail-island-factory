// The drawing of the SBB Einheitswagen IV (sbbEw4Coach.ts says which coach each value of `unit` and
// `livery` is). Measured on the photographs in assets/sbb-ew4-coach, d = metres along the coach from the
// reader's left buffer face, y over the rail:
//   lengths: a homography of the B 21-95 147-7's side (Domodossola) over its eleven equal windows, a
//     projective fit of the two orthographic side views (windows within 0.02 m of an even pitch), and the
//     frontal view of two car ends (203 px/m): body 0.15, corner seam 0.39, end window 0.63 - 1.31, class
//     panel 1.40 - 1.61, black post 1.61 - 1.70, leaf 1.70 - 2.63, its pane 1.85 - 2.48; the windows centred on
//     the car, eleven of 1.46 at 1.881 (B), ten of 1.42 at 2.059 (A); logo 5.37 - 6.42
//   heights: the skirt's foot 0.86 at the ends and over the bogies, 0.50 between them, its slope before the
//     door 0.38 - 0.53; the leaf's foot 0.69 and head 3.165; paint edge 1.14; window band 1.90 - 3.055 (2.95 on
//     the B 147-7); panes and grille frames 1.935 - 2.925; cream up to 3.42, with red over 3.33 on the repainted A;
//     in green the stone band 0.86 - 1.66 and the green up to the door's head, the yellow line its top 0.12
//   roof end (B 147-7, A 217-1, Olten): the air intake 0.47 - 1.35, 3.29 - 3.64, on the side whose end window
//     it stands over, under a rounded brow; the crown's cover to 2.45; the ribs from 1.62, the upper ones
//     from 1.45, clapboards with a shadow under each
//   bogie (the SIG bogie's photograph, B 149-3, B 229-3): a frame that rises over each axle box and drops to
//     the spring's seat between them, one large coil a side under the bolster's box, the yaw damper from a
//     bracket under the skirt; 2.5 m wheelbase, 0.92 m wheels, 18.6 m between the centres (lettered on the car)
// The two sides differ: the right one (+Z) has a window at both ends and the intake over its left end
// (the -X end); the left one has the toilet's window, louvred at its head, at its left end and a blank
// panel at its right one. Each side is drawn as its reader sees it, the left one turned about the middle.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side as zs } from "./vehicleParts.ts";
import { Coach, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { coachWindow } from "./coachCabin.ts";
import type { Ring } from "./meshBuilder.ts";
import { across, coil, drawGear, endDoor, fan, gangway, inset, patch, pipe, plug, RECESS, ringFace, rounded, text, type IcPaint } from "./deIcCoachBody.ts";

const L = 26.4;
const MID = L / 2;
/** Half the body's width (2.825 m). */
const HALF = 1.4125;
/** The end wall behind the buffer faces, and where its corners and the roof's edge reach the full section. */
const WALL = 0.15;
const FULL = 0.36;
/** The body's foot, its foot before the slope at each end, the head of the upright side. */
const FOOT = 0.86;
const END_FOOT = 1.13;
const SIDE_HEAD = 3.18;
/** The roof's own paint starts here. */
const ROOF = 3.42;
/** The edge of the grey (black) foot, the window band's sill. */
export const EW4_LOW = 1.14;
export const EW4_BAND = 1.9;
/** The stone grey band's head, and the green's under the roof. */
export const EW4_STONE = 1.66;
/** The window row, frames included. */
export const EW4_ROW: Pt = [1.935, 2.925];
export const EW4_BOGIES: readonly [number, number] = [3.9, 22.5];
const WB = 2.5;
const R = 0.46;
/** The black post, the leaf and its pane, the class panel, the end window. */
const POST: Pt = [1.61, 1.7];
const LEAF: Box = { x0: 1.7, x1: 2.63, y0: 0.69, y1: 3.165 };
const PANE: Pt = [1.85, 2.48];
const SIGN: Pt = [1.4, 1.61];
const END_WINDOW: Pt = [0.63, 1.31];
/** The deep skirt between the bogies, and the step before it. */
export const EW4_SKIRT: Pt = [5.6, L - 5.6];
const SKIRT_STEP = 5.2;

/** The right half of the section from the upright side to the crown: [z, y]. */
const ARCH: readonly Pt[] = [[HALF, SIDE_HEAD], [1.397, 3.25], [1.372, 3.33], [1.33, ROOF], [1.235, 3.53], [1.11, 3.64], [0.95, 3.745], [0.765, 3.835], [0.56, 3.91], [0.34, 3.965], [0.16, 3.99], [0, 4.0]];
const outline = (y0: number): Pt[] => [[HALF, y0], ...ARCH, ...ARCH.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y]), [-HALF, y0]];

export type Ew4Unit = "a" | "b";

/** What a livery paints: materials by name (sbbEw4Coach.ts gives their colours). */
export interface Ew4Paint {
  /** The sides' bands between the doors from the leaf's foot to the roof. */
  bands: Array<[number, number, string]>;
  /** The leaves' bands. */
  leaf: Array<[number, number, string]>;
  /** A band's paint at the distance d (up to half the car) from the nearer end, where it changes along the car. */
  zones: ReadonlyArray<{ band: string; d: Pt; mat: string }>;
  /** The end walls' one paint; null: the sides' bands run round. */
  wall: string | null;
  /** The black class panel's paint and its foot and head; null: the numeral stands between the first two windows. */
  sign: { mat: string; y: Pt; /** The yellow eye's foot over the panel's. */ eye: number } | null;
  skirt: string;
  /** The window frames: bright metal (as delivered), or black rubber with a thin bright line. */
  bright: boolean;
  /** Yaw dampers (the 200 km/h cars of later years). */
  dampers: boolean;
  /** The bicycle sign on the second-class doors by the multi-purpose room, the coupling signs on the corners. */
  bicycle: boolean;
  diamonds: boolean;
  /** The dark panel in its plate under the right side's last window but one (B 149-3). */
  hatch: boolean;
  /** The windows with a hopper at their head on each side, counted from the -X end. */
  hoppers: { right: readonly number[]; left: readonly number[] };
  /** An upright grab rail on the end panel by each door (as delivered). */
  rails: boolean;
  /** The running number, painted in the foot near the right end, or over the data panel of the right end. */
  number: string;
  numberAt: "foot" | "panel";
  numberMat: string;
}

/** The side windows from the left end, the same seen from either side. */
export const EW4_WINDOWS: Record<Ew4Unit, Pt[]> = {
  a: Array.from({ length: 10 }, (_, k): Pt => [MID + (k - 4.5) * 2.059 - 0.71, MID + (k - 4.5) * 2.059 + 0.71]),
  b: Array.from({ length: 11 }, (_, k): Pt => [MID + (k - 5) * 1.8814 - 0.73, MID + (k - 5) * 1.8814 + 0.73]),
};

/** Factory x of the distance d from the reader's left end (right side; the left is drawn turned). */
const X = (d: number): number => d - MID;

/** The paint of band `mat` at the distance d from the left end. */
export function ew4PaintAt(p: Ew4Paint, mat: string, d: number): string {
  const e = Math.min(d, L - d);
  return p.zones.find((z) => z.band === mat && e > z.d[0] && e < z.d[1])?.mat ?? mat;
}

/** The coach builder, its bands painted anew along the car. */
class Ew4Builder extends Coach {
  readonly paint: Ew4Paint;

  constructor(palette: Record<string, MaterialSpec>, mid: number, paint: Ew4Paint) {
    super(palette, mid);
    this.paint = paint;
  }

  override bandPiece(v: Volume, mat: string, ra: Ring, a: number, rb: Ring, b: number, p0: number, p1: number, open: number[] = []): void {
    super.bandPiece(v, ew4PaintAt(this.paint, mat, (a + b) / 2), ra, a, rb, b, p0, p1, open);
  }
}

// --- the end ------------------------------------------------------------------------------

/** The rounded edge of the end: d, half the width there, the crown's height. */
const EDGE: ReadonlyArray<readonly [number, number, number]> = [[FULL, HALF, 4.0], [0.26, 1.408, 3.96], [0.19, 1.39, 3.88], [WALL, 1.345, 3.76]];

/** The outline over y0 with a point at every paint edge, from the right foot over the roof to the left one. */
function edgeOutline(p: Ew4Paint): Pt[] {
  const half: Pt[] = [[HALF, END_FOOT]];
  for (const [, y] of p.bands) if (y > END_FOOT + 1e-6 && y < SIDE_HEAD - 1e-6) half.push([HALF, y]);
  const roof = ARCH.slice();
  const all = [...half, ...roof];
  return [...all, ...all.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y])];
}

/** The outline at a step of the rounded edge. */
function edgeRing(line: readonly Pt[], k: number): Vec3[] {
  const [d, half, crown] = EDGE[k]!;
  return line.map(([z, y]): Vec3 => [X(d), y > ROOF ? ROOF + ((y - ROOF) * (crown - ROOF)) / (4.0 - ROOF) : y, (z * half) / HALF]);
}

/** The shell of the end: the rounded edge and the flat wall round its doorway. */
function endShell(m: MeshBuilder, p: Ew4Paint): void {
  const line = edgeOutline(p);
  const rings = EDGE.map((_, k) => edgeRing(line, k));
  const matAt = (y: number): string => (y > ROOF ? "roofG" : ew4PaintAt(p, p.bands.find(([a, b]) => y > a && y < b)?.[2] ?? "roofG", 0.3));
  m.scope("shell", () => {
    for (let k = 0; k + 1 < rings.length; k++) {
      const [a, b] = [rings[k]!, rings[k + 1]!];
      for (let i = 0; i + 1 < line.length; i++) {
        const y = (line[i]![1] + line[i + 1]![1]) / 2;
        const mat = k === rings.length - 2 && y > ROOF && p.wall ? p.wall : matAt(y);
        const out: Vec3 = [-0.4 * k, y > SIDE_HEAD ? y - 2.9 : 0, (line[i]![0] + line[i + 1]![0]) / 2];
        m.facets(mat, [a[i]!, a[i + 1]!, b[i + 1]!, a[i]!, b[i + 1]!, b[i]!], out);
      }
      // the underside, back to the straight body
      const [za, zb] = [a[0]![2], b[0]![2]];
      fan(m, "dark", [[a[0]![0], END_FOOT, za], [b[0]![0], END_FOOT, zb], [b[0]![0], END_FOOT, -zb], [a[0]![0], END_FOOT, -za]], [0, -1, 0]);
    }
  });
  m.scope("wall", () => {
    const ring = rings[rings.length - 1]!;
    const h = RECESS.half;
    const n: Vec3 = [-1, 0, 0];
    const x = X(WALL);
    const half = ring.slice(0, line.length / 2 + 0.5);
    for (const s of [1, -1]) {
      // beside the doorway, band by band up to the upright side's head
      for (let i = 0; i + 1 < half.length && half[i + 1]![1] <= SIDE_HEAD + 1e-6; i++) {
        const [y0, y1] = [half[i]![1], half[i + 1]![1]];
        const z = half[i]![2];
        const mat = p.wall ?? matAt((y0 + y1) / 2);
        fan(m, mat, [[x, y0, s * h], [x, y0, s * z], [x, y1, s * z], [x, y1, s * h]], n);
      }
      // the arch over it
      const top = half.filter((q) => q[1] >= SIDE_HEAD - 1e-6);
      const arch: Vec3[] = [[x, SIDE_HEAD, 0], ...top.map((q): Vec3 => [x, q[1], s * q[2]])];
      fan(m, p.wall ?? "roofG", arch, n);
    }
    const over = p.wall ?? "dark";
    fan(m, over, [[x, RECESS.y1, -h], [x, RECESS.y1, h], [x, SIDE_HEAD, h], [x, SIDE_HEAD, -h]], n);
    fan(m, p.wall ?? matAt(1.2), [[x, END_FOOT, -h], [x, END_FOOT, h], [x, RECESS.y0, h], [x, RECESS.y0, -h]], n);
  });
}

/** The tail lamps low on the wall's outer edge, a socket under each, the high voltage signs. */
function lamps(m: MeshBuilder): void {
  m.scope("tail lamps", () => {
    for (const [i, z] of [-1.03, 1.03].entries())
      m.scope(`lamp ${i + 1}`, () => {
        plug(m, "lampRing", "x", 14, 0.15, z, 1.74, X(WALL + 0.01), X(WALL - 0.016));
        plug(m, "tailLens", "x", 12, 0.088, z, 1.74, X(WALL - 0.014), X(WALL - 0.03));
      });
    for (const z of [-1.05, 1.05]) across(m, "lampRing", X(WALL - 0.05), X(WALL + 0.01), 1.45, 1.51, z - 0.05, z + 0.05);
    for (const s of [-1, 1]) {
      const at = (u: number, v: number): Vec3 => [X(WALL - 0.005), 1.26 + v, s * 1.2 + u];
      fan(m, "signYellow", [at(-0.085, 0), at(0.085, 0), at(0, 0.15)], [-1, 0, 0]);
    }
  });
}

// --- the side ---------------------------------------------------------------------------------

/** A polygon of (d, y) on the right side. */
function area(m: MeshBuilder, mat: string, pts: readonly Pt[], proud: number): void {
  fan(m, mat, pts.map(([d, y]): Vec3 => [X(d), y, HALF + proud]), [0, 0, 1]);
}

/**
 * A pane flush with side s: its rubber, the metal line (or, `bright`, the metal frame outside) and the
 * glass, rings on the skin without walls; `bar` the lower edge of a hopper across it.
 */
function pane(m: MeshBuilder, s: number, b: Box, bright: boolean, glass: string, proud: number, bar?: number): void {
  const at = (q: Pt): Vec3 => [X(q[0]), q[1], s * (HALF + proud)];
  const n: Vec3 = [0, 0, s];
  const r = 0.115;
  const mid = bright ? 0.026 : 0.034;
  const e = bright ? 0.038 : 0.046;
  const [o, f, g] = [rounded(b, r, 3), rounded(inset(b, mid), r - mid * 0.7, 3), rounded(inset(b, e), r - e * 0.7, 3)];
  m.scope("frame", () => {
    ringFace(m, bright ? "frameBright" : "rubber", o.map(at), f.map(at), n);
    ringFace(m, bright ? "rubber" : "frameLine", f.map(at), g.map(at), n);
    if (bar !== undefined) {
      const quad = (y0: number, y1: number, d: number) => fan(m, "frameBright", [[b.x0 + d, y0], [b.x1 - d, y0], [b.x1 - d, y1], [b.x0 + d, y1]].map(([x, y]): Vec3 => [X(x!), y!, s * (HALF + proud + 0.004)]), n);
      quad(bar, bar + 0.034, e);
      quad(b.y1 - e - 0.012, b.y1 - e, e + 0.06);
    }
  });
  m.scope("glass", () => fan(m, glass, g.map(at), n));
}

/** The framed louvre in an end window over y0..y1: upright slats in a bright frame. */
function louvre(m: MeshBuilder, s: number, d0: number, d1: number, y0: number, y1: number, proud: number): void {
  const at = (q: Pt): Vec3 => [X(q[0]), q[1], s * (HALF + proud)];
  const n: Vec3 = [0, 0, s];
  const b: Box = { x0: d0, x1: d1, y0, y1 };
  m.scope("louvre", () => {
    ringFace(m, "frameBright", rounded(b, 0.045, 2).map(at), rounded(inset(b, 0.03), 0.02, 2).map(at), n);
    fan(m, "dark", rounded(inset(b, 0.03), 0.02, 2).map(at), n);
    const k = 10;
    const w = (d1 - d0 - 0.06) / k;
    for (let i = 0; i < k; i++) {
      const a = d0 + 0.03 + w * (i + 0.22);
      fan(m, "frameBright", [[a, y0 + 0.032], [a + w * 0.55, y0 + 0.032], [a + w * 0.55, y1 - 0.032], [a, y1 - 0.032]].map(([x, y]): Vec3 => [X(x!), y!, s * (HALF + proud + 0.004)]), n);
    }
  });
}

/** A bar of the plane drawing from a to b, w wide, as four corners. */
function bar(a: Pt, b: Pt, w: number): Pt[] {
  const k = w / 2 / Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [u, v] = [-(b[1] - a[1]) * k, (b[0] - a[0]) * k];
  return [[a[0] + u, a[1] + v], [b[0] + u, b[1] + v], [b[0] - u, b[1] - v], [a[0] - u, a[1] - v]];
}

/** The white bicycle on a leaf's pane, about (d, y). */
function bicycle(m: MeshBuilder, s: number, d: number, y: number): void {
  const z = s * (HALF + 0.0215);
  const put = (pts: readonly Pt[]) => fan(m, "white", pts.map(([u, v]): Vec3 => [X(d) + u, y + v, z]), [0, 0, s]);
  const wheel = (u: number, v: number, r: number) => {
    const at = (k: number) => ngon(10, k, 0, u, v).map(([a, b]): Vec3 => [X(d) + a, y + b, z]);
    ringFace(m, "white", at(r), at(r - 0.018), [0, 0, s]);
  };
  m.scope("bicycle", () => {
    wheel(-0.1, -0.15, 0.115);
    wheel(0.1, 0.13, 0.115);
    for (const [a, b] of [[[-0.1, -0.15], [0.0, -0.02]], [[0.0, -0.02], [0.1, 0.13]], [[-0.1, -0.15], [-0.07, 0.07]], [[-0.07, 0.07], [0.05, 0.16]], [[0.0, -0.02], [-0.09, 0.15]], [[0.1, 0.13], [0.03, 0.23]], [[-0.14, 0.14], [-0.05, 0.17]], [[0.0, 0.21], [0.06, 0.26]]] as ReadonlyArray<readonly [Pt, Pt]>) put(bar(a, b, 0.018));
  });
}

/** The SBB emblem: the red field from d0 to d1, the cross with its two arrowheads in its right half. */
function emblem(m: MeshBuilder, d0: number, d1: number, y0: number, y1: number): void {
  const [cx, cy, h] = [d1 - (y1 - y0) * 0.66, (y0 + y1) / 2, (y1 - y0) * 0.31];
  area(m, "logoRed", [[d0, y0], [d1, y0], [d1, y1], [d0, y1]], 0.003);
  const put = (pts: readonly Pt[]) => area(m, "white", pts.map(([u, v]): Pt => [cx + u * h, cy + v * h]), 0.006);
  put([[-0.95, -0.16], [0.95, -0.16], [0.95, 0.16], [-0.95, 0.16]]);
  put([[-0.15, -1], [0.15, -1], [0.15, 1], [-0.15, 1]]);
  for (const s of [-1, 1]) for (const v of [-1, 1]) put([[s * 1.68, 0], [s * 1.22, 0], [s * 0.55, v], [s * 0.96, v]]);
}

/** A box of thin lines, divided at `cuts`. */
function frames(m: MeshBuilder, mat: string, d0: number, d1: number, y0: number, y1: number, cuts: readonly number[]): void {
  const t = 0.007;
  patch(m, mat, d0, d1, y0, y0 + t, 0.004);
  patch(m, mat, d0, d1, y1 - t, y1, 0.004);
  for (const d of [d0, ...cuts, d1 - t]) patch(m, mat, d, d + t, y0 + t, y1 - t, 0.004);
}

/** The pictograms under the numeral: outlined squares, a stroke or two in each. */
function pictograms(m: MeshBuilder, d: number, ys: readonly number[], w: number): void {
  for (const y of ys) {
    frames(m, "white", d - w / 2, d + w / 2, y - w / 2, y + w / 2, []);
    plug(m, "white", "z", 8, w * 0.1, X(d) - w * 0.04, y + w * 0.24, HALF, HALF + 0.0045);
    area(m, "white", [[d - w * 0.14, y + w * 0.1], [d + w * 0.06, y + w * 0.1], [d + w * 0.06, y - w * 0.3], [d - w * 0.14, y - w * 0.3]], 0.005);
    patch(m, "white", d + w * 0.07, d + w * 0.26, y - w * 0.3, y - w * 0.1, 0.005);
  }
}

/** The lettering, signs, seams and gutters of one side as its reader sees it; `windows` at both ends, or at the left one. */
function marks(m: MeshBuilder, unit: Ew4Unit, p: Ew4Paint, right: boolean): void {
  const cls = unit === "a" ? "1" : "2";
  const sign = p.sign;
  m.scope("class signs", () => {
    if (sign)
      for (const e of [1, -1]) {
        const at = (d: number) => (e > 0 ? d : L - d);
        const [a, b] = [Math.min(at(SIGN[0]), at(SIGN[1])), Math.max(at(SIGN[0]), at(SIGN[1]))];
        patch(m, sign.mat, a, b, sign.y[0], sign.y[1], 0.003);
        text(m, "white", cls, (a + b) / 2 - (unit === "a" ? 0.055 : 0.068), sign.y[1] - 0.285, 0.23, 0.6, 0.2, 0.006);
        pictograms(m, (a + b) / 2, unit === "a" ? [sign.y[1] - 0.4] : [sign.y[1] - 0.4, sign.y[1] - 0.58, sign.y[1] - 0.76], 0.17);
        patch(m, "signYellow", (a + b) / 2 - 0.035, (a + b) / 2 + 0.035, sign.y[0] + sign.eye, sign.y[0] + sign.eye + 0.08, 0.006);
      }
    else {
      const w = EW4_WINDOWS[unit];
      for (const d of [(w[0]![1] + w[1]![0]) / 2, (w[w.length - 2]![1] + w[w.length - 1]![0]) / 2]) {
        text(m, "white", cls, d - (unit === "a" ? 0.05 : 0.065), 2.6, 0.23, 0.58, 0.18, 0.004);
        pictograms(m, d, [2.46], 0.13);
      }
    }
  });
  m.scope("logo", () => {
    emblem(m, 5.37, 6.42, 1.19, 1.56);
    text(m, "lettering", "SBB CFF FFS", 6.58, 1.25, 0.26, 0.62, 0.17);
  });
  m.scope("running number", () => {
    if (p.numberAt === "foot") {
      // along the grey foot: the number, the speed, the loads, the lengths and the brakes
      const mat = p.numberMat;
      text(m, mat, p.number, 15.5, 0.955, 0.1, 0.72, 0.15);
      frames(m, mat, 17.15, 17.72, 0.94, 1.07, [17.43, 17.58]);
      text(m, mat, "200", 17.17, 0.963, 0.08, 0.6, 0.16);
      frames(m, mat, 17.86, 18.1, 0.94, 1.07, [17.98]);
      for (const [d, w, y] of [[18.2, 0.24, 1.03], [18.2, 0.24, 0.965], [18.54, 0.38, 1.0], [20.1, 0.16, 1.0]] as const) patch(m, mat, d, d + w, y, y + 0.018, 0.004);
      for (const [d, sign] of [[19.0, "signYellow"], [19.15, "signRed"], [19.3, "signYellow"]] as const) plug(m, sign, "z", 8, 0.04, X(d), 1.005, HALF, HALF + 0.004);
      frames(m, mat, 19.45, 19.98, 0.96, 1.05, [19.63, 19.75]);
    } else {
      // on the blank panel of the right end: the number over the data
      const mat = p.numberMat;
      const d = L - 1.34;
      text(m, mat, p.number, d, 1.49, 0.095, 0.5, 0.16);
      frames(m, mat, d, d + 0.27, 1.28, 1.41, [d + 0.13]);
      for (const y of [1.385, 1.325, 1.265]) patch(m, mat, d + 0.34, d + 0.62, y, y + 0.016, 0.004);
      text(m, mat, "200", d, 1.16, 0.075, 0.55, 0.16);
      frames(m, mat, d, d + 0.55, 1.0, 1.075, [d + 0.18, d + 0.28]);
      for (const [u, v] of [[0.7, 1.37], [0.86, 1.37], [0.7, 1.24], [0.86, 1.24]] as const) frames(m, u > 0.8 && v > 1.3 ? "signRed" : mat, d + u, d + u + 0.08, v, v + 0.08, []);
    }
    for (const d of EW4_BOGIES) patch(m, p.numberMat, d - 0.05, d + 0.05, 0.9, 0.912, 0.004);
  });
  m.scope("seams", () => {
    // the end panel's joint; in green the one along the foot of the sides
    for (const e of [1, -1]) {
      const at = (d: number) => (e > 0 ? d : L - d);
      const quad = (d0: number, d1: number, y0: number, y1: number) => patch(m, "seam", Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1)), y0, y1, 0.0045);
      quad(0.388, 0.394, 1.19, 3.17);
      quad(0.394, 1.6, 1.19, 1.196);
      // the lock of the door's post
      const cx = at(1.44);
      patch(m, "dark", cx - 0.035, cx + 0.035, 1.3, 1.39, 0.004);
      plug(m, "steel", "z", 8, 0.022, X(cx), 1.345, HALF, HALF + 0.007);
    }
    if (!p.sign) patch(m, "seam", 2.65, L - 2.65, 1.1, 1.106, 0.003);
  });
  m.scope("gutters", () => {
    // a short one over each door from the corner, the long one over the windows
    const lower: Pt[] = [[1.396, 3.196], [1.424, 3.2], [1.424, 3.222], [1.388, 3.23]];
    for (const [a, b] of [[0.41, 3.65], [L - 3.65, L - 0.41]] as const) m.sweep(p.bands[p.bands.length - 1]![2] === "red" ? "cream" : p.bands[p.bands.length - 1]![2], "x", lower, X(a), lower, X(b));
    const upper: Pt[] = [[1.358, 3.316], [1.394, 3.3], [1.394, 3.316], [1.358, 3.332]];
    const long = p.bands.some(([, , mat]) => mat === "red") ? "cream" : p.bands[p.bands.length - 1]![2];
    m.sweep(long, "x", upper, X(1.62), upper, X(L - 1.62));
  });
  if (p.diamonds)
    m.scope("coupling signs", () => {
      for (const d of [0.24, L - 0.24]) {
        area(m, "signYellow", [[d, 2.82], [d + 0.085, 2.93], [d, 3.04], [d - 0.085, 2.93]], 0.004);
        fan(m, "signBlue", ngon(12, 0.085, 0, X(d), 2.68).map(([u, v]): Vec3 => [u, v, HALF + 0.004]), [0, 0, 1]);
      }
    });
  if (!right) return;
  if (p.hatch)
    m.scope("display", () => {
      // the plate with the dark panel under the last window but one
      frames(m, "seam", 20.0, 20.87, 1.17, 1.6, []);
      patch(m, "dark", 20.22, 20.75, 1.22, 1.53, 0.005);
    });
  m.scope("roof intake", () => intake(m, p));
}

/** The air intake over the right side's left end: a flat louvred box out of the roof's shoulder under its brow. */
function intake(m: MeshBuilder, p: Ew4Paint): void {
  const [d0, d1] = [0.47, 1.35];
  // the panel's foot and head, standing off the arch's bulge
  const [a, b]: [Pt, Pt] = [[1.418, 3.285], [1.165, 3.655]];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n: Pt = [(b[1] - a[1]) / len, (a[0] - b[0]) / len];
  const at = (d: number, t: number, o: number): Vec3 => [X(d), a[1] + (b[1] - a[1]) * t + n[1] * o, a[0] + (b[0] - a[0]) * t + n[0] * o];
  const nn: Vec3 = [0, n[1], n[0]];
  const face = (mat: string, u0: number, u1: number, t0: number, t1: number, o: number) => fan(m, mat, [at(u0, t0, o), at(u1, t0, o), at(u1, t1, o), at(u0, t1, o)], nn);
  // its surround in the cornice's paint, cut off in a slope behind it
  const box: Pt[] = [a, b, [b[0] - 0.1, b[1] - 0.14], [a[0] - 0.1, a[1] - 0.03]];
  m.sweep("roofG", "x", box, X(0.4), box, X(d1 + 0.06));
  const far = (t: number): number => d1 + 0.24 - 0.18 * t;
  for (const [y0, y1, mat] of [...p.bands, [ROOF, b[1], "roofG"] as const]) {
    const [t0, t1] = [Math.max(0, (y0 - a[1]) / (b[1] - a[1])), (y1 - a[1]) / (b[1] - a[1])];
    if (t1 < 0.001) continue;
    if (mat !== "roofG") face(mat, 0.405, d1 + 0.055, t0, t1, 0.002);
    fan(m, mat, [at(d1 + 0.06, t0, 0), at(far(t0), t0, -0.03 + 0.03 * t0), at(far(t1), t1, -0.03 + 0.03 * t1), at(d1 + 0.06, t1, 0)], nn);
  }
  face("louvreFrame", d0, d1, 0.02, 0.97, 0.005);
  face("dark", d0 + 0.025, d1 - 0.025, 0.05, 0.94, 0.008);
  const k = 22;
  const w = (d1 - d0 - 0.06) / k;
  for (let i = 0; i < k; i++) face("louvreSlat", d0 + 0.03 + w * (i + 0.2), d0 + 0.03 + w * (i + 0.7), 0.06, 0.93, 0.013);
  // the brow: from the corner over the louvre, down behind it to the first rib
  const on = (d: number, y: number): Vec3 => {
    const i = ARCH.findIndex((q, j) => j + 1 < ARCH.length && q[1] <= y && ARCH[j + 1]![1] > y);
    const [u, v] = [ARCH[i]!, ARCH[i + 1]!];
    return [X(d), y + 0.004, u[0] + ((v[0] - u[0]) * (y - u[1])) / (v[1] - u[1]) + 0.004];
  };
  pipe(m, "roofG", 0.022, [on(0.385, 3.5), on(0.4, 3.66), on(0.47, 3.72), on(1.36, 3.72), on(1.5, 3.66), on(1.62, 3.52)], 6);
  m.scope("crown cover", () => {
    // the raised cover over the crown behind the edge, its bolts
    const top = ARCH.filter(([z]) => z <= 0.95);
    const ring: Pt[] = [...top.map(([z, y]): Pt => [z, y + 0.032]), ...top.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y + 0.032]), [-0.95, 3.72], [0.95, 3.72]];
    m.sweep("roofG", "x", ring, X(0.5), ring, X(2.44));
    for (const s of [1, -1]) for (const d of [0.62, 1.05, 1.5, 1.95, 2.34]) block(m, "dark", X(d) - 0.02, X(d) + 0.02, 3.8, 3.852, ...zs(s, 0.8, 0.84));
  });
}

/** The roof's ribs: clapboards along both slopes, dark under each, between the smooth ends. */
function ribs(m: MeshBuilder): void {
  m.scope("roof ribs", () => {
    for (const [y, from, covered] of [[3.5, 1.62, 1.62], [3.615, 1.58, 1.62], [3.72, 1.54, 1.62], [3.815, 1.5, 2.5], [3.892, 1.46, 2.5], [3.95, 1.42, 2.5]] as const) {
      const i = ARCH.findIndex((q, k) => k + 1 < ARCH.length && q[1] <= y && ARCH[k + 1]![1] > y);
      const [a, b] = [ARCH[i]!, ARCH[i + 1]!];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [uz, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
      const z = a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
      for (const s of [1, -1]) {
        const at = (t: number, o: number): Pt => [s * (z + uz * t + uy * o), y + uy * t - uz * o];
        // the -X end carries the crown's cover and the intake
        const [x0, x1] = [X(covered === 2.5 || s > 0 ? covered : from), X(L - from)];
        const board: Pt[] = [at(-0.032, -0.02), at(-0.032, 0.03), at(-0.01, 0.034), at(0.05, -0.006)];
        m.sweep("roofRib", "x", board, x0, board, x1);
        const shade: Pt[] = [at(-0.05, -0.02), at(-0.05, 0.006), at(-0.031, 0.006), at(-0.031, -0.02)];
        m.sweep("roofShade", "x", shade, x0 + 0.004, shade, x1 - 0.004);
      }
    }
  });
}

// --- the skirt and what hangs under the floor ---------------------------------------------------------

/** The deep skirt's section, leaning in under the side. */
const SKIRT: readonly Pt[] = [[1.408, FOOT + 0.006], [1.405, 0.7], [1.35, 0.5]];

/** One side's skirt between the bogies with its bays; `k` lays the left side's in the same places of the car. */
function skirt(m: MeshBuilder, p: Ew4Paint, k: (d: number) => number): void {
  const zAt = (y: number): number => (y > SKIRT[1]![1] ? SKIRT[0]![0] + ((SKIRT[1]![0] - SKIRT[0]![0]) * (SKIRT[0]![1] - y)) / (SKIRT[0]![1] - SKIRT[1]![1]) : SKIRT[1]![0] + ((SKIRT[2]![0] - SKIRT[1]![0]) * (SKIRT[1]![1] - y)) / (SKIRT[1]![1] - SKIRT[2]![1]));
  const lay = (mat: string, a: number, b: number, y0: number, y1: number, proud: number) => {
    const [d0, d1] = [Math.min(k(a), k(b)), Math.max(k(a), k(b))];
    const cuts = y0 < 0.7 - 1e-6 && y1 > 0.7 + 1e-6 ? [y0, 0.7, y1] : [y0, y1];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [u, v] = [cuts[i]!, cuts[i + 1]!];
      fan(m, mat, [[X(d0), u, zAt(u) + proud], [X(d1), u, zAt(u) + proud], [X(d1), v, zAt(v) + proud], [X(d0), v, zAt(v) + proud]], [0, -0.1, 1]);
    }
  };
  m.scope("skirt", () => {
    const inner = SKIRT.slice().reverse().map(([z, y]): Pt => [z - 0.06, y]);
    const ring: Pt[] = [...SKIRT, ...inner];
    for (let i = 0; i + 1 < SKIRT.length; i++) {
      // in two heights, each convex
      const q: Pt[] = [ring[i]!, ring[i + 1]!, [ring[i + 1]![0] - 0.06, ring[i + 1]![1]], [ring[i]![0] - 0.06, ring[i]![1]]];
      m.sweep(p.skirt, "x", q, X(EW4_SKIRT[0]), q, X(EW4_SKIRT[1]));
    }
    // the shallow step toward each bogie, its corner cut
    for (const e of [1, -1]) {
      const at = (d: number) => X(e > 0 ? d : L - d);
      const poly: Pt[] = [[at(SKIRT_STEP), FOOT + 0.006], [at(SKIRT_STEP), 0.7], [at(5.52), 0.7], [at(EW4_SKIRT[0] + 0.005), 0.64], [at(EW4_SKIRT[0] + 0.005), FOOT + 0.006]];
      m.sweep(p.skirt, "z", poly, 1.34, poly, 1.398);
    }
  });
  m.scope("bays", () => {
    // the lifting eyes in their pockets
    for (const d of [6.05, L - 6.05]) {
      lay("dark", d - 0.16, d + 0.16, 0.56, 0.85, 0.003);
      const c = X(k(d));
      pipe(m, "steel", 0.014, Array.from({ length: 6 }, (_, i): Vec3 => { const a = Math.PI + (Math.PI * i) / 5; return [c + 0.08 * Math.cos(a), 0.78 + 0.1 * Math.sin(a), 1.402]; }), 4);
    }
    // the lids' joints, the two gratings, the dark gap in the middle
    for (const d of [6.5, 8.98, 13.6, 16.25, 17.95, 19.95]) lay("seam", d, d + 0.012, 0.52, 0.845, 0.003);
    for (const [a, b] of [[6.52, 8.98], [16.26, 19.95]] as const) lay("seam", a, b, 0.835, 0.845, 0.004);
    for (const d of [7.05, 7.78]) {
      lay("dark", d, d + 0.6, 0.6, 0.76, 0.003);
      for (const y of [0.635, 0.68, 0.725]) lay("louvreSlat", d + 0.03, d + 0.57, y, y + 0.014, 0.006);
    }
    lay("dark", 11.3, 11.46, 0.505, 0.85, 0.003);
    // the brake's and the lighting's bays: a tap, a panel of buttons, a gauge, the red handle
    for (const [d, w] of [[14.15, 0.16], [14.5, 0.3], [14.98, 0.26], [15.45, 0.42]] as const) lay("dark", d, d + w, 0.58, 0.8, 0.003);
    lay("stencil", 14.53, 14.77, 0.61, 0.77, 0.006);
    for (const [d, y] of [[14.57, 0.71], [14.69, 0.71], [14.57, 0.64], [14.69, 0.64]] as const) lay("signRed", d, d + 0.035, y, y + 0.03, 0.009);
    lay("gaugeGreen", 15.01, 15.21, 0.6, 0.68, 0.006);
    lay("gaugeGreen", 14.17, 14.29, 0.6, 0.66, 0.006);
    lay("stencil", 15.54, 15.78, 0.72, 0.785, 0.006);
    lay("signRed", 15.64, 15.69, 0.59, 0.75, 0.009);
  });
}

/** Steps under the doors, the yaw dampers' brackets: one end of one side; `at` the distance from that end. */
function entrance(m: MeshBuilder, p: Ew4Paint, at: (d: number) => number): void {
  const deck = (mat: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number) => across(m, mat, at(a), at(b), y0, y1, z0, z1);
  // the post between panel and leaf, the leaf's guide
  deck("rubber", POST[0], POST[1] - 0.006, 0.61, 3.168, HALF - 0.05, HALF + 0.014);
  if (p.rails)
    m.scope("grab rail", () => {
      const z = HALF + 0.035;
      pipe(m, "steel", 0.016, [[at(1.53), 1.36, HALF - 0.01], [at(1.53), 1.4, z], [at(1.53), 2.5, z], [at(1.53), 2.54, HALF - 0.01]], 6);
    });
  m.scope("steps", () => {
    deck("steel", 1.72, 2.6, 0.642, 0.668, 1.215, 1.405);
    deck("dark", 1.74, 2.36, 0.645, 0.665, 0.98, 1.215);
    deck("steelDark", 1.72, 2.3, 0.425, 0.45, 1.04, 1.33);
    for (const d of [1.73, 2.25]) deck("dark", d, d + 0.03, 0.445, 0.65, 1.08, 1.3);
  });
  if (!p.dampers) return;
  m.scope("yaw damper", () => {
    const plate: Pt[] = [[at(4.55), FOOT + 0.005], [at(5.06), FOOT + 0.005], [at(4.93), 0.5], [at(4.74), 0.5]];
    m.sweep(p.skirt, "z", plate, 1.32, plate, 1.37);
    deck("steel", 4.5, 5.11, FOOT - 0.012, FOOT + 0.012, 1.3, 1.42);
    plug(m, "dark", "z", 8, 0.05, at(4.84), 0.56, 1.28, 1.385);
    m.rod("dark", [at(4.84), 0.56, 1.285], [at(4.72), 0.56, 1.285], 0.03, 6);
    m.rod("damper", [at(4.74), 0.56, 1.285], [at(4.2), 0.575, 1.285], 0.052, 8);
    m.rod("steelDark", [at(4.2), 0.575, 1.285], [at(3.95), 0.582, 1.285], 0.032, 6);
  });
}

/** The equipment hung under the floor, lower than the skirt: frames and boxes. */
function underframe(m: MeshBuilder): void {
  m.scope("underframe", () => {
    across(m, "underframe", X(5.5), X(L - 5.5), 0.6, 0.72, -1.3, 1.3);
    for (const [a, b, y] of [[6.3, 8.7, 0.3], [12.4, 13.5, 0.41], [14.4, 15.5, 0.4], [17.1, 20.1, 0.27]] as const) {
      across(m, "underframe", X(a), X(b), y, 0.61, -1.16, 1.16);
      across(m, "bogie", X(a) - 0.02, X(b) + 0.02, y + 0.06, y + 0.1, -1.18, 1.18);
    }
    for (const s of [1, -1]) for (const d of [6.75, 7.5, 8.25, 17.6, 18.35, 19.1]) block(m, "dark", X(d) - 0.2, X(d) + 0.2, 0.41, 0.53, ...zs(s, 1.15, 1.166));
    // the floor behind each doorway
    for (const [a, b] of [[1.64, 2.17], [L - 2.17, L - 1.64]] as const) across(m, "dark", X(a), X(b), 0.715, 0.78, -1.33, 1.33);
    // the sole bars over the bogies and the draw gear's box
    for (const e of [1, -1]) {
      const at = (d: number) => X(e > 0 ? d : L - d);
      across(m, "dark", at(0.6), at(1.95), 0.66, 1.0, -0.62, 0.62);
      across(m, "underframe", at(2.5), at(5.5), 0.99, 1.06, -0.9, 0.9);
    }
  });
}

// --- the running gear -----------------------------------------------------------------------------

function wheelset(m: MeshBuilder, x: number): void {
  const n = 22;
  const y = R * Math.cos(Math.PI / n);
  const axle = ngon(8, 0.085, 0, x, y);
  m.sweep("steelDark", "z", axle, -1.0, axle, 1.0, false);
  for (const s of [-1, 1]) {
    const wheel = ngon(n, R, 0, x, y);
    const [a, b] = zs(s, 0.665, 0.8);
    m.sweep("steel", "z", wheel, a, wheel, b);
    fan(m, "wheel", ngon(14, R * 0.87, 0, x, y).map(([u, h]): Vec3 => [u, h, s * 0.803]), [0, 0, s]);
    plug(m, "steelDark", "z", 8, 0.13, x, y, s * 0.8, s * 0.86);
    const disc = ngon(12, 0.31, 0, x, y);
    const [e, f] = zs(s, 0.3, 0.41);
    m.sweep("brakeDisc", "z", disc, e, disc, f);
  }
}

/** One side of the SIG bogie about Factory x, on the right. */
function bogieSide(m: MeshBuilder, x: number): void {
  const plate = (mat: string, pts: readonly Pt[], z0: number, z1: number) => { const r = pts.map(([u, y]): Pt => [x + u, y]); m.sweep(mat, "z", r, z0, r, z1); };
  m.scope("frame", () => {
    plate("bogie", [[-0.58, 0.25], [0.58, 0.25], [0.5, 0.455], [-0.5, 0.455]], 0.97, 1.16);
    for (const s of [-1, 1]) {
      // the neck up to the axle box, the rounded head over it
      plate("bogie", [[s * 1.06, 0.775], [s * 1.06, 0.6], [s * 0.57, 0.252], [s * 0.49, 0.455], [s * 0.72, 0.7]], 0.985, 1.145);
      plate("bogie", [[s * 1.03, 0.64], [s * 1.5, 0.64], [s * 1.5, 0.74], [s * 1.43, 0.8], [s * 1.1, 0.8], [s * 1.03, 0.775]], 0.95, 1.2);
      // the track brake's pointed bracket
      plate("bogie", [[s * 0.5, 0.27], [s * 0.86, 0.27], [s * 0.66, 0.1]], 1.0, 1.035);
    }
  });
  for (const s of [-1, 1])
    m.scope(s < 0 ? "axle box 1" : "axle box 2", () => {
      const c = x + s * (WB / 2);
      coil(m, c, 1.1, 0.13, 0.54, 0.645, 2);
      plug(m, "bogie", "z", 12, 0.165, c, R, 0.84, 1.17);
      plug(m, "axleLid", "z", 10, 0.11, c, R, 1.16, 1.215);
      block(m, "bogie", c - 0.19, c + 0.19, 0.5, 0.55, 0.96, 1.19);
      // the guide rod from the box to the frame
      m.rod("steelDark", [c - s * 0.1, 0.4, 1.13], [x + s * 0.6, 0.36, 1.13], 0.032, 6);
    });
  m.scope("spring", () => {
    coil(m, x, 1.06, 0.175, 0.455, 0.8, 4);
    plate("bogie", [[-0.24, 0.79], [0.24, 0.79], [0.44, 0.865], [0.44, 0.975], [-0.44, 0.975], [-0.44, 0.865]], 0.8, 1.25);
    // the upright damper and the height rod beside the coil
    m.rod("damper", [x - 0.27, 0.36, 1.2], [x - 0.27, 0.66, 1.2], 0.04, 7);
    m.rod("steelDark", [x - 0.27, 0.66, 1.2], [x - 0.27, 0.88, 1.2], 0.022, 5);
    m.rod("steelDark", [x + 0.3, 0.4, 1.19], [x + 0.3, 0.88, 1.19], 0.014, 5);
  });
}

function bogie(m: MeshBuilder, x: number): void {
  m.bogie(() => {
    for (const d of [-WB / 2, WB / 2]) m.scope("wheelset", () => wheelset(m, x + d));
    m.scope("side 1", () => bogieSide(m, x));
    m.scope("side 2", () => m.turned(x, () => bogieSide(m, x)));
    m.scope("cross beams", () => {
      block(m, "bogie", x - 0.3, x + 0.3, 0.3, 0.42, -0.975, 0.975);
      for (const d of [-0.62, 0.62]) m.rod("bogie", [x + d, 0.56, -1.0], [x + d, 0.56, 1.0], 0.07, 8);
      block(m, "underframe", x - 0.22, x + 0.22, 0.42, 0.93, -0.6, 0.6);
    });
    m.scope("track brake", () => {
      for (const s of [-1, 1]) block(m, "dark", x - 0.5, x + 0.5, 0.07, 0.19, ...zs(s, 0.69, 0.8));
    });
  });
}

// --- the coach ---------------------------------------------------------------------------------------

/** One coach in one livery; `palette` holds the paints `p` names over the shared ones. */
export function ew4Coach(unit: Ew4Unit, p: Ew4Paint, palette: Record<string, MaterialSpec>): MeshBuilder {
  const c = new Ew4Builder({ ...EW4_PALETTE, ...palette }, MID, p);
  const m = c.m;
  const flip = (b: Box): Box => ({ x0: L - b.x1, x1: L - b.x0, y0: b.y0, y1: b.y1 });
  const boxes: Box[] = [{ ...LEAF }, flip(LEAF)];
  // the foot: cut up in a slope before the door, down under the leaf and its post
  const near: Pt[] = [[FULL, END_FOOT], [0.38, END_FOOT], [0.53, FOOT], [1.62, FOOT], [1.63, LEAF.y0 + 0.016], [2.645, LEAF.y0 + 0.016], [2.65, FOOT]];
  const edges = [...new Set(p.zones.flatMap((z) => [z.d[0], z.d[1]]))].filter((d) => d > FULL + 0.01 && near.every(([e]) => Math.abs(e - d) > 1e-6));
  const foot = (d: number): number => { const i = near.findIndex(([e]) => e > d); return i < 1 ? FOOT : near[i - 1]![1] + ((near[i]![1] - near[i - 1]![1]) * (d - near[i - 1]![0])) / (near[i]![0] - near[i - 1]![0]); };
  const sills: Pt[] = [...near, ...edges.map((d): Pt => [d, foot(d)])].sort((a, b) => a[0] - b[0]);
  const body: Volume = {
    name: "body",
    section: outline(LEAF.y0 + 0.016),
    plan: [[FULL, HALF], [L - FULL, HALF]],
    bottom: [...sills, ...sills.map(([d, h]): Pt => [L - d, h]).reverse()],
    bands: p.bands,
    openings: [1, -1].flatMap((s) => boxes.map((b) => c.doorOpening(s, b, 0.016))),
  };
  const leaf: Volume = { ...body, bands: p.leaf };
  m.scope("body", () => {
    c.volume(body);
    // the roof apart, so the doorways do not cut it
    c.volume({ name: "roof", section: body.section, plan: [[FULL, HALF], [L - FULL, HALF]], bands: [[ROOF, 4.2, "roofG"]] });
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        // the end windows: both on the right side, the toilet's alone on the left one (at the +X end)
        const ends = (s > 0 ? [END_WINDOW, [L - END_WINDOW[1], L - END_WINDOW[0]] as Pt] : [[L - END_WINDOW[1], L - END_WINDOW[0]] as Pt]).map((w) => ({ w, hopper: false, end: true }));
        const list = [...EW4_WINDOWS[unit].map((w, k) => ({ w, hopper: (s > 0 ? p.hoppers.right : p.hoppers.left).includes(k), end: false })), ...ends].sort((a, b) => a.w[0] - b.w[0]);
        list.forEach(({ w, hopper, end }, i) =>
          m.scope(`window ${i + 1}`, () => {
            const b: Box = { x0: w[0], x1: w[1], y0: EW4_ROW[0], y1: EW4_ROW[1] };
            pane(m, s, b, p.bright, end && s < 0 ? "frosted" : "glass", 0.004, hopper ? 2.7 : undefined);
            if (end) louvre(m, s, b.x0 + 0.055, b.x1 - 0.055, s > 0 ? b.y0 + 0.05 : b.y1 - 0.33, s > 0 ? b.y0 + 0.335 : b.y1 - 0.05, 0.0085);
            coachWindow(c, s, inset(b, 0.05));
          }),
        );
        boxes.forEach((b, i) => {
          const at = (d0: number, d1: number, y0: number, y1: number): Box => (i === 0 ? { x0: d0, x1: d1, y0, y1 } : flip({ x0: d0, x1: d1, y0, y1 }));
          m.scope(`door ${i + 1}`, () =>
            c.door(leaf, s, b, "bands", {
              seam: 0.016,
              // the leaf steps out and slides to the middle of the car
              opens: { kind: "plug", leaves: 1, toward: i === 0 ? "high" : "low" },
              leafWork: () => {
                const mm = c.m;
                mm.scope("window", () => pane(mm, s, at(PANE[0], PANE[1], EW4_ROW[0], EW4_ROW[1]), p.bright, "glass", 0.0145));
                mm.scope("handle", () => {
                  c.sidePanel(body, p.bright ? "frameBright" : "rubber", s, at(1.765, 1.975, 1.37, 1.69), 0.0135, 0.003);
                  c.sidePanel(body, "dark", s, at(1.79, 1.95, 1.4, 1.66), 0.0155, 0.002);
                  c.sidePanel(body, "steel", s, at(1.825, 1.915, 1.45, 1.61), 0.0195, 0.0035);
                  c.sidePanel(body, "steelDark", s, at(1.945, 1.98, 1.74, 1.775), 0.015, 0.004);
                });
                if (p.bicycle && unit === "b" && i === 0) bicycle(mm, s, (PANE[0] + PANE[1]) / 2, 2.43);
              },
            }),
          );
        });
      });
  });
  const end = () => {
    endShell(m, p);
    const ic: IcPaint = { bands: [], modern: true, endDoor: "endDoor", roof: "roofG", skirt: p.skirt, frame: "rubber", rim: "rubber", mark: "white", number: "" };
    m.scope("gangway", () => { gangway(m); endDoor(m, FULL, ic); });
    lamps(m);
    drawGear(m);
  };
  m.scope("rear end", end);
  m.scope("front end", () => m.turned(0, end));
  const fittings = (right: boolean) => {
    marks(m, unit, p, right);
    skirt(m, p, right ? (d) => d : (d) => L - d);
    for (const e of [1, -1]) m.scope(e > 0 ? "entrance 1" : "entrance 2", () => entrance(m, p, (d) => X(e > 0 ? d : L - d)));
  };
  m.scope("right fittings", () => fittings(true));
  m.scope("left fittings", () => m.turned(0, () => fittings(false)));
  ribs(m);
  underframe(m);
  m.scope("running gear", () => EW4_BOGIES.forEach((d, i) => m.scope(`bogie ${i + 1}`, () => bogie(m, X(d)))));
  return m;
}

const paint = (color: string, roughness = 0.5, metallic?: number): MaterialSpec => ({ color, ...(metallic === undefined ? {} : { metallic }), roughness });

/** The paints every livery shares. */
const EW4_PALETTE: Record<string, MaterialSpec> = {
  dark: paint("#17191b", 0.85), rubber: paint("#1b1c1e", 0.8), bellows: paint("#232629", 0.6), seam: paint("#55585a", 0.8),
  underframe: paint("#26282a", 0.85), bogie: paint("#3b3e41", 0.75), axleLid: paint("#55575a", 0.7), spring: paint("#5a5e62", 0.55), damper: paint("#a9aeb1", 0.45), brakeDisc: paint("#6b5a50", 0.7),
  steel: paint("#9aa0a5", 0.45, 0.3), steelDark: paint("#55585b", 0.55, 0.2), wheel: paint("#4a4644", 0.7),
  frameBright: paint("#c4c8ca", 0.4, 0.2), frameLine: paint("#8f9598", 0.45, 0.2), louvreFrame: paint("#2a2c2f", 0.7), louvreSlat: paint("#6a6e72", 0.55),
  bufferPlate: paint("#3a3d40", 0.55), grease: paint("#7e8285", 0.4), coupler: paint("#5a5b5e", 0.5, 0.3), cock: paint("#c4282d"), plate: paint("#2b2d2f", 0.75),
  signYellow: paint("#e3b11c"), signRed: paint("#c02a22"), signBlue: paint("#63b4d8"), stencil: paint("#d9dad6"), gaugeGreen: paint("#5f8f63", 0.6), lampRing: paint("#303336", 0.6),
  // (a band that changes its paint along the car, on the straight body's hidden end caps)
  bandTop: paint("#212326", 0.35),
  white: paint("#f2f2ee", 0.45), lettering: paint("#222426"), logoRed: paint("#dc2a22", 0.45),
  frosted: { color: "#aebbbd", roughness: 0.35, glass: true },
  // the lens that shines red (docs/models/lamps.md)
  tailLens: { color: "#7c1a1e", roughness: 0.25, lamp: { role: "tail" } },
};
