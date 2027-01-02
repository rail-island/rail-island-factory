// The drawing of the NS Intercityrijtuig (nlIcrCoach.ts says which coach each value of `unit` and `livery`
// is). Measured on the photographs in assets/ns-icr-coach, d = metres along the coach from the reader's left
// buffer face, y over the rail:
//   lengths: a camera fitted to the ten equal windows of the B 20-70 208-5 (Amsterdam, 2017), its side
//     unrolled at 100 px/m, and the frontal view of two car ends (Brussel-Zuid, 135 px/m), which puts the
//     body's end 0.13 behind the buffer face: wide door 1.65 - 3.10, windows 1.568 wide on a 1.991 pitch
//     centred on the car, narrow door 23.31 - 24.36, toilet window 24.82 - 25.45
//   heights: foot 0.98, its blue line to 1.14, yellow to 1.82, blue to 3.28, the yellow eaves line to 3.43,
//     crown 4.05; windows 2.10 - 3.045; the door's leaf 1.14 - 3.14 under its gutter; the side leans in
//     from 1.97 up (the strip under that bend shows a darker blue)
//   roof (Amsterdam 2017, Barendrecht from above): smooth shoulders, a ribbed crown 1.9 wide, low
//     ventilators in pairs; the louvred intake on the shoulder over the wide door, 1.56 - 3.16
//   end (Koeln Hbf, 1983): a flat wall from 1.18 up, tail lamps 1.0 from the middle at 2.05, rubber tubes
//   bogie (Brussel-Zuid): a low frame, one large coil a side on a round seat with an upright damper beside
//     it, 2.56 m wheelbase, 0.92 m wheels, 19.0 m between the centres
// The coach is the same turned half round: each side has the wide door and the intake at its reader's left
// end, the narrow door and the toilet at the right one (every photograph shows a side so). So one side and
// one end are drawn, as their reader sees them, and turned about the middle for the others.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side as zs } from "./vehicleParts.ts";
import { Coach, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { coachWindow } from "./coachCabin.ts";
import { letters } from "./letters.ts";
import { across, coil, drawGear, fan, inset, pipe, plug, ringFace, rounded } from "./deIcCoachBody.ts";

const L = 26.4;
const MID = L / 2;
/** Half the body's width up to the bend, and how much the side leans in per metre above it. */
const HALF = 1.4125;
const BEND = 1.97;
const LEAN = 0.05916;
/** The end wall behind the buffer faces, and where the end's rounded edge reaches the full section. */
const WALL = 0.13;
const FULL = 0.27;
/** The paint's heights: the body's foot, the foot line's top, the blue band's foot and head, the eaves line's top. */
export const ICR_FOOT = 0.98;
export const ICR_LINE = 1.14;
export const ICR_BAND: Pt = [1.82, 3.28];
export const ICR_EAVES = 3.43;
/** The end wall's foot between the corners. */
const WALL_FOOT = 1.18;
/** The window row, frames included. */
export const ICR_ROW: Pt = [2.1, 3.045];
export const ICR_WINDOWS: ReadonlyArray<Pt> = Array.from({ length: 10 }, (_, k): Pt => [MID + (k - 4.5) * 1.991 - 0.784, MID + (k - 4.5) * 1.991 + 0.784]);
const TOILET: Box = { x0: 24.82, x1: 25.45, y0: ICR_ROW[0], y1: ICR_ROW[1] };
export const ICR_DOORS: ReadonlyArray<Box> = [{ x0: 1.65, x1: 3.1, y0: ICR_LINE, y1: 3.14 }, { x0: 23.31, x1: 24.36, y0: ICR_LINE, y1: 3.14 }];
/** The panes in the doors' leaves. */
const PANES: ReadonlyArray<ReadonlyArray<Pt>> = [[[1.78, 2.2], [2.55, 2.97]], [[23.42, 23.7], [23.97, 24.25]]];
const SEAM = 0.014;
export const ICR_BOGIES: readonly [number, number] = [3.7, 22.7];
const WB = 2.56;
const R = 0.46;

/** The right half of the section from the eaves to the crown: [z, y]. */
const ARCH: readonly Pt[] = [[1.326, ICR_EAVES], [1.29, 3.53], [1.24, 3.63], [1.165, 3.73], [1.075, 3.81], [0.97, 3.87], [0.85, 3.925], [0.7, 3.97], [0.5, 4.01], [0.27, 4.04], [0, 4.05]];
/** The whole section over y0. */
const outline = (y0: number): Pt[] => {
  const half: Pt[] = [[HALF, y0], [HALF, BEND], ...ARCH];
  const left: Pt[] = [];
  for (let i = half.length - 2; i >= 0; i--) left.push([-half[i]![0], half[i]![1]]);
  return [...half, ...left];
};

export type IcrUnit = "a" | "b";

/** What a livery paints: materials by name (nlIcrCoach.ts gives their colours). */
export interface IcrPaint {
  /** As delivered (bright frames and grab rails, a hopper in every window), or rebuilt as ICRm. */
  delivered: boolean;
  /** The logo's paint. */
  logo: string;
  /** The running number and the type on the foot line. */
  number: string;
  kind: string;
}

/** Factory x of the distance d from the reader's left end (right side; the left is drawn turned). */
const X = (d: number): number => d - MID;
/** Half the width of the side at the height y. */
const zAt = (y: number): number => (y <= BEND ? HALF : HALF - (y - BEND) * LEAN);

/** The part of the convex polygon (d, y) over (or under) y = h. */
function cutAt(pts: readonly Pt[], h: number, above: boolean): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[(i + 1) % pts.length]!];
    const [inA, inB] = above ? [a[1] >= h, b[1] >= h] : [a[1] <= h, b[1] <= h];
    if (inA) out.push(a);
    if (inA !== inB && Math.abs(a[1] - h) > 1e-9 && Math.abs(b[1] - h) > 1e-9) out.push([a[0] + ((h - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), h]);
  }
  return out;
}

/** A convex polygon of (d, y) painted on the right side, `proud` off it, folded at the bend. */
function lay(m: MeshBuilder, mat: string, pts: readonly Pt[], proud: number): void {
  const at = ([d, y]: Pt): Vec3 => [X(d), y, zAt(y) + proud];
  const low = pts.every((p) => p[1] <= BEND + 1e-9);
  const high = pts.every((p) => p[1] >= BEND - 1e-9);
  if (low || high) fan(m, mat, pts.map(at), [0, high ? LEAN : 0, 1]);
  else {
    fan(m, mat, cutAt(pts, BEND, false).map(at), [0, 0, 1]);
    fan(m, mat, cutAt(pts, BEND, true).map(at), [0, LEAN, 1]);
  }
}
const quad = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const patch = (m: MeshBuilder, mat: string, d0: number, d1: number, y0: number, y1: number, proud: number): void => lay(m, mat, quad(d0, d1, y0, y1), proud);

/** Painted letters from d on, their foot at y. */
function text(m: MeshBuilder, mat: string, str: string, d: number, y: number, h: number, width = 0.6, weight = 0.14, proud = 0.004): void {
  m.facets(mat, letters(str, X(d), y, h, false, { width, weight, gap: 0.16 }).map(([u, v]): Vec3 => [u, v, zAt(v) + proud]), [0, 0, 1]);
}

/** A round sign on the side, ring by ring from the outside. */
function button(m: MeshBuilder, d: number, y: number, rings: ReadonlyArray<readonly [number, string]>): void {
  rings.forEach(([r, mat], i) => lay(m, mat, ngon(12, r, Math.PI / 12, d, y).map(([a, b]): Pt => [a, b]), 0.004 + i * 0.003));
}

/** The coach builder, its foot line left open under the doors' leaves. */
class IcrBuilder extends Coach {
  constructor(palette: Record<string, MaterialSpec>, mid: number) {
    super(palette, mid);
  }

  override bandPiece(v: Volume, mat: string, ra: Ring, a: number, rb: Ring, b: number, p0: number, p1: number, open: number[] = []): void {
    const d = (a + b) / 2;
    const under = mat === "foot" ? (v.openings ?? []).filter((o) => d > o.x0 && d < o.x1).map((o) => o.s) : [];
    super.bandPiece(v, mat, ra, a, rb, b, p0, p1, under.length ? under : open);
  }
}

// --- the end -------------------------------------------------------------------------------

/** The rounded edge of the end: d, half the width there, the crown's height. */
const EDGE: ReadonlyArray<readonly [number, number, number]> = [[FULL, HALF, 4.05], [0.205, 1.407, 4.005], [0.16, 1.39, 3.92], [WALL, 1.358, 3.8]];

const bandMat = (y: number): string => (y < ICR_LINE ? "foot" : y < ICR_BAND[0] ? "yellow" : y < BEND ? "blueLow" : y < ICR_BAND[1] ? "blue" : y < ICR_EAVES ? "yellow" : "roofG");

/** The right half of the outline with a point at every paint edge, from the foot to the crown. */
const EDGE_HALF: readonly Pt[] = [[HALF, ICR_FOOT], [HALF, ICR_LINE], [HALF, WALL_FOOT], [HALF, ICR_BAND[0]], [HALF, BEND], [HALF - (ICR_BAND[1] - BEND) * LEAN, ICR_BAND[1]], ...ARCH];

/** The outline's point q on step k of the rounded edge, on side s. */
function edgePoint(k: number, q: Pt, s: number): Vec3 {
  const [d, half, crown] = EDGE[k]!;
  const y = q[1] > ICR_EAVES ? ICR_EAVES + ((q[1] - ICR_EAVES) * (crown - ICR_EAVES)) / (4.05 - ICR_EAVES) : q[1];
  return [X(d), y, (s * q[0] * half) / HALF];
}

/** The doorway in the end wall: half its width, its sill and head. */
const WAY = { half: 0.5, y0: 1.2, y1: 3.24 } as const;

/** The shell of the end: the rounded edge and the flat wall round its doorway. */
function endShell(m: MeshBuilder): void {
  const last = EDGE.length - 1;
  const n: Vec3 = [-1, 0, 0];
  const x = X(WALL);
  /** The corner below the wall's foot reaches so far in. */
  const corner = 1.16;
  m.scope("shell", () => {
    for (const s of [1, -1]) {
      for (let k = 0; k < last; k++)
        for (let i = 0; i + 1 < EDGE_HALF.length; i++) {
          const [p, q] = [EDGE_HALF[i]!, EDGE_HALF[i + 1]!];
          const [a, b, c, e] = [edgePoint(k, p, s), edgePoint(k, q, s), edgePoint(k + 1, q, s), edgePoint(k + 1, p, s)];
          const y = (p[1] + q[1]) / 2;
          m.facets(bandMat(y), [a, b, c, a, c, e], [-0.4 * k, y > ICR_EAVES ? y - 2.9 : 0, (s * (p[0] + q[0])) / 2]);
        }
      // the corner's underside and its cheek below the wall's foot
      const foot = EDGE.map((_, k) => edgePoint(k, EDGE_HALF[0]!, s));
      fan(m, "dark", [[X(FULL), ICR_FOOT, s * corner], ...foot, [x, ICR_FOOT, s * corner]], [0, -1, 0]);
      fan(m, "dark", [[x, ICR_FOOT, s * corner], [X(FULL + 0.1), ICR_FOOT, s * corner], [X(FULL + 0.1), WALL_FOOT, s * corner], [x, WALL_FOOT, s * corner]], [0, 0, -s]);
    }
    fan(m, "dark", [[x, WALL_FOOT, -corner], [x, WALL_FOOT, corner], [X(FULL + 0.1), WALL_FOOT, corner], [X(FULL + 0.1), WALL_FOOT, -corner]], [0, -1, 0]);
  });
  m.scope("wall", () => {
    const { half: h, y0, y1 } = WAY;
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < EDGE_HALF.length; i++) {
        const [a, b] = [edgePoint(last, EDGE_HALF[i]!, s), edgePoint(last, EDGE_HALF[i + 1]!, s)];
        const mat = bandMat((EDGE_HALF[i]![1] + EDGE_HALF[i + 1]![1]) / 2);
        if (EDGE_HALF[i]![1] >= ICR_EAVES - 1e-9) break;
        const inner = EDGE_HALF[i + 1]![1] <= WALL_FOOT + 1e-9 ? corner : h;
        fan(m, mat, [[x, a[1], s * inner], a, b, [x, b[1], s * inner]], n);
      }
      // the grey lunette over the eaves line
      const top: Vec3[] = [];
      for (const q of ARCH) top.push(edgePoint(last, q, s));
      fan(m, "roofG", [[x, ICR_EAVES, 0], ...top], n);
    }
    fan(m, "dark", [[x, y1, -h], [x, y1, h], [x, ICR_EAVES, h], [x, ICR_EAVES, -h]], n);
    fan(m, "dark", [[x, WALL_FOOT, -h], [x, WALL_FOOT, h], [x, y0, h], [x, y0, -h]], n);
    // the sheet's raised ledge between the bands
    for (const s of [1, -1]) across(m, "blue", X(WALL - 0.012), X(WALL + 0.01), ICR_BAND[0] - 0.006, ICR_BAND[0] + 0.03, ...zs(s, 0.86, 1.34));
  });
}

/** The doorway in the wall, its double door with two panes, the raised bridge plate. */
function endDoor(m: MeshBuilder): void {
  const { half, y0, y1 } = WAY;
  const [xa, xb] = [X(WALL), X(0.25)];
  m.scope("doorway", () => {
    for (const s of [-1, 1]) fan(m, "dark", [[xa, y0, s * half], [xb, y0, s * half], [xb, y1, s * half], [xa, y1, s * half]], [0, 0, -s]);
    fan(m, "dark", [[xa, y1, -half], [xb, y1, -half], [xb, y1, half], [xa, y1, half]], [0, -1, 0]);
    fan(m, "steelDark", [[xa, y0, -half], [xb, y0, -half], [xb, y0, half], [xa, y0, half]], [0, 1, 0]);
  });
  m.scope("end door", () => {
    const flat = (mat: string, pts: readonly Pt[], proud: number) => fan(m, mat, pts.map(([z, y]): Vec3 => [xb - proud, y, z]), [-1, 0, 0]);
    flat("endDoor", [[-half, y0], [half, y0], [half, y1], [-half, y1]], 0);
    flat("dark", [[-0.014, y0 + 0.02], [0.014, y0 + 0.02], [0.014, 3.2], [-0.014, 3.2]], 0.005);
    for (const s of [-1, 1]) {
      const [a, b] = zs(s, 0.225, 0.47);
      m.scope(s > 0 ? "window 1" : "window 2", () => {
        m.scope("frame", () => flat("rubber", rounded({ x0: a, x1: b, y0: 2.31, y1: 3.09 }, 0.07), 0.005));
        m.scope("glass", () => flat("glass", rounded({ x0: a + 0.025, x1: b - 0.025, y0: 2.335, y1: 3.065 }, 0.05), 0.009));
      });
      m.rod("steel", [xb - 0.035, 2.1, s * 0.07], [xb - 0.035, 2.32, s * 0.07], 0.012, 5);
    }
  });
  m.scope("bridge plate", () => {
    const plate: Pt[] = [[-0.48, 1.24], [0.48, 1.24], [0.48, 1.67], [0.42, 1.73], [-0.42, 1.73], [-0.48, 1.67]];
    m.slab("plate", plate.map(([z, y]): Vec3 => [X(0.11) + (y - 1.24) * 0.05, y, z]), [0.014, 0, 0]);
    across(m, "steelDark", X(0.07), X(0.24), 1.16, 1.215, -0.52, 0.52);
    m.rod("steelDark", [X(0.095), 1.245, -0.48], [X(0.095), 1.245, 0.48], 0.018, 6);
    for (const z of [-0.33, 0.33]) across(m, "steelDark", X(0.07), X(0.1), 1.21, 1.31, z - 0.025, z + 0.025);
  });
}

/** The rubber tubes round the doorway: two upright ones, the lying one open at its ends, the gutter on it. */
function gangway(m: MeshBuilder): void {
  const n = 12;
  const on = (k: number, rx: number, rz: number): Pt => [rx * Math.cos((k / n) * 2 * Math.PI), rz * Math.sin((k / n) * 2 * Math.PI)];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "tube 1" : "tube 2", () => {
      const ring = (y: number): Vec3[] => Array.from({ length: n }, (_, k): Vec3 => { const q = on(k, 0.115, 0.135); return [X(0.13) + q[0], y, s * 0.705 + q[1]]; });
      const [lo, hi] = [ring(WALL_FOOT), ring(3.4)];
      for (let k = 0; k < n; k++) {
        const j = (k + 1) % n;
        m.facets("bellows", [lo[k]!, lo[j]!, hi[j]!, lo[k]!, hi[j]!, hi[k]!], [(lo[k]![0] + lo[j]![0]) / 2 - X(0.13), 0, (lo[k]![2] + lo[j]![2]) / 2 - s * 0.705]);
      }
      fan(m, "dark", lo, [0, -1, 0]);
      across(m, "rubber", X(0.04), X(WALL + 0.01), WALL_FOOT, 3.245, ...zs(s, 0.488, 0.57));
    });
  m.scope("roller", () => {
    const [yc, r] = [3.43, 0.105];
    const at = (k: number, s: number): Vec3 => { const q = on(k, r, r); return [X(0.118) + q[0], yc + q[1], s * (0.9 - 0.5 * (q[1] + r))]; };
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const mid = on(k + 0.5, 1, 1);
      m.facets("bellows", [at(k, -1), at(j, -1), at(j, 1), at(k, -1), at(j, 1), at(k, 1)], [mid[0], mid[1], 0]);
    }
    for (const s of [-1, 1]) fan(m, "dark", Array.from({ length: n }, (_, k) => at(k, s)), [0, 0.5, s]);
    across(m, "rubber", X(0.05), X(WALL + 0.02), 3.52, 3.555, -0.76, 0.76);
    across(m, "rubber", X(0.04), X(WALL + 0.01), 3.234, 3.37, -0.62, 0.62);
  });
}

/** The tail lamps, the socket bay at the wide door's corner, the jumper cables under both corners. */
function endFittings(m: MeshBuilder, p: IcrPaint): void {
  m.scope("tail lamps", () => {
    for (const [i, z] of [-1.0, 1.0].entries())
      m.scope(`lamp ${i + 1}`, () => {
        plug(m, "lampRing", "x", 14, 0.125, z, 2.05, X(WALL + 0.01), X(WALL - 0.018));
        plug(m, "tailLens", "x", 12, 0.095, z, 2.05, X(WALL - 0.016), X(WALL - 0.032));
      });
  });
  m.scope("sockets", () => {
    for (const s of p.delivered ? [1] : [1, -1]) {
      across(m, "dark", X(WALL - 0.006), X(WALL + 0.01), 1.2, 1.76, ...zs(s, 1.13, 1.29));
      across(m, "steelDark", X(WALL - 0.05), X(WALL), 1.55, 1.68, ...zs(s, 1.16, 1.26));
      across(m, "cock", X(WALL - 0.045), X(WALL), 1.34, 1.43, ...zs(s, 1.17, 1.25));
      pipe(m, "rubber", 0.02, [[X(WALL - 0.03), 1.56, s * 1.21], [X(WALL - 0.05), 1.3, s * 1.2], [X(WALL - 0.02), 1.05, s * 1.14]], 5);
    }
  });
  m.scope("jumpers", () => {
    // the cables bowed under the corner, and the coupled-up box they hang from
    for (const s of [1, -1]) across(m, "steelDark", X(0.38), X(0.5), 0.9, 0.985, ...zs(s, 1.22, 1.36));
    pipe(m, "cable", 0.022, [[X(0.3), 0.98, -1.33], [X(0.16), 0.86, -1.335], [X(0.13), 0.64, -1.33], [X(0.24), 0.48, -1.32], [X(0.38), 0.52, -1.31], [X(0.44), 0.74, -1.3], [X(0.45), 0.91, -1.3]], 6);
  });
}

// --- the side -------------------------------------------------------------------------------

/** A pane flush with the right side: its outer frame, the inner one and the glass, rings on the skin; `bar` the foot of its hopper. */
function pane(m: MeshBuilder, b: Box, r: number, bright: boolean, glass: string, proud: number, bar?: number, k = 2): void {
  const at = ([d, y]: Pt): Vec3 => [X(d), y, zAt(y) + proud];
  const n: Vec3 = [0, LEAN, 1];
  const [mid, e] = bright ? [0.022, 0.045] : [0.02, 0.055];
  const [o, f, g] = [rounded(b, r, k), rounded(inset(b, mid), r - mid * 0.7, k), rounded(inset(b, e), r - e * 0.7, k)];
  m.scope("frame", () => {
    ringFace(m, bright ? "frameBright" : "rubber", o.map(at), f.map(at), n);
    ringFace(m, bright ? "rubber" : "frameDark", f.map(at), g.map(at), n);
    if (bar !== undefined) patch(m, bright ? "frameBright" : "frameDark", b.x0 + e, b.x1 - e, bar, bar + (bright ? 0.022 : 0.045), proud + 0.004);
  });
  m.scope("glass", () => fan(m, glass, g.map(at), n));
}

/** What a leaf carries: its pane with the destination sticker, its half of the white diamond and of the middle post. */
function leafWork(m: MeshBuilder, p: IcrPaint, door: number, half: number): void {
  const b = ICR_DOORS[door]!;
  const mid = (b.x0 + b.x1) / 2;
  const s = half === 0 ? -1 : 1;
  const [d0, d1] = PANES[door]![half]!;
  m.scope("window", () => {
    pane(m, { x0: d0, x1: d1, y0: 2.13, y1: 3.0 }, door === 0 ? 0.13 : 0.125, p.delivered, "glass", 0.0135, undefined, 3);
    if (!p.delivered) {
      patch(m, "foot", d0 + 0.055, d1 - 0.055, 2.49, 2.56, 0.019);
      patch(m, "white", d0 + 0.055, d1 - 0.055, 2.38, 2.49, 0.019);
    }
  });
  const span = (a: number, c: number): Pt => [Math.min(mid + s * a, mid + s * c), Math.max(mid + s * a, mid + s * c)];
  const [a, c] = span(0.004, 0.034);
  patch(m, "post", a, c, b.y0 + SEAM + 0.004, b.y1 - SEAM - 0.004, 0.0145);
  if (!p.delivered) lay(m, "white", [[mid + s * 0.036, 1.88], [mid + s * 0.205, 2.04], [mid + s * 0.036, 2.2]], 0.0145);
  else if (half === 1) patch(m, "steel", mid + 0.06, mid + 0.14, 1.63, 1.7, 0.0175);
}

/** A mitred line w to each side of the points, a strip of quads. */
function ribbon(m: MeshBuilder, mat: string, pts: readonly Pt[], w: number, proud: number): void {
  const dir = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const edge = pts.map((q, i): [Pt, Pt] => {
    const t0 = i > 0 ? dir(pts[i - 1]!, q) : dir(q, pts[1]!);
    const t1 = i + 1 < pts.length ? dir(q, pts[i + 1]!) : t0;
    const [nu, nv] = [-(t0[1] + t1[1]), t0[0] + t1[0]];
    const k = w / (nu * -t0[1] + nv * t0[0]);
    return [[q[0] + nu * k, q[1] + nv * k], [q[0] - nu * k, q[1] - nv * k]];
  });
  for (let i = 0; i + 1 < edge.length; i++) lay(m, mat, [edge[i]![0], edge[i + 1]![0], edge[i + 1]![1], edge[i]![1]], proud);
}

/** The NS logo's stroke (unit box), the other one is its point reflection. */
const NS_STROKE: readonly Pt[] = [[-0.49, -0.95], [-0.94, 0.05], [-0.62, 0.88], [-0.14, 0.88], [0.21, -0.02], [0.94, -0.02]];

/** The NS logo centred at (d, y), 1.0 wide and 0.42 high. */
function nsLogo(m: MeshBuilder, mat: string, d: number, y: number): void {
  for (const turn of [1, -1]) ribbon(m, mat, NS_STROKE.map(([u, v]): Pt => [d + turn * u * 0.5, y + turn * v * 0.21]), 0.036, turn > 0 ? 0.004 : 0.0055);
}

/** A class numeral 0.34 high centred at d, its foot at y. */
function numeral(m: MeshBuilder, first: boolean, d: number, y: number): void {
  const h = 0.34;
  const at = ([u, v]: Pt): Pt => [d + u * h, y + v * h];
  const poly = (pts: readonly Pt[], proud: number) => lay(m, "white", pts.map(at), proud);
  if (first) {
    poly([[0.0, 0], [0.18, 0], [0.18, 1], [0.0, 1]], 0.004);
    poly([[-0.23, 0.68], [0.0, 0.79], [0.0, 1], [-0.23, 0.84]], 0.004);
  } else {
    ribbon(m, "white", ([[-0.2, 0.71], [-0.15, 0.86], [0.01, 0.925], [0.155, 0.865], [0.2, 0.72], [0.14, 0.55], [-0.17, 0.08]] as const).map(([u, v]): Pt => at([u, v])), 0.026, 0.004);
    poly([[-0.265, 0], [0.285, 0], [0.285, 0.155], [-0.265, 0.155]], 0.0055);
  }
}

/** A box of thin lines, divided at `cuts`. */
function frames(m: MeshBuilder, d0: number, d1: number, y0: number, y1: number, cuts: readonly number[]): void {
  const t = 0.007;
  patch(m, "white", d0, d1, y0, y0 + t, 0.004);
  patch(m, "white", d0, d1, y1 - t, y1, 0.004);
  for (const d of [d0, ...cuts, d1 - t]) patch(m, "white", d, d + t, y0 + t, y1 - t, 0.004);
}

/** The lifting point's sign on the foot line. */
function liftSign(m: MeshBuilder, d: number): void {
  patch(m, "white", d - 0.055, d + 0.055, 1.073, 1.09, 0.004);
  patch(m, "white", d - 0.022, d + 0.022, 1.04, 1.073, 0.004);
}

/** The class numerals, emblems, signs and lettering of a side. */
function marks(m: MeshBuilder, unit: IcrUnit, p: IcrPaint): void {
  const first = unit === "a";
  const w = ICR_WINDOWS;
  const between = (k: number): number => (w[k]![1] + w[k + 1]![0]) / 2;
  m.scope("class", () => {
    const inner = p.delivered && first ? [between(0), between(2), between(6), between(8)] : [between(0), between(8)];
    for (const d of [0.56, ...inner, L - 0.54]) numeral(m, first, d, 2.7);
    if (p.delivered)
      // the smoking signs under the numerals by the first and last windows
      for (const d of [between(0), between(8)]) {
        patch(m, "white", d - 0.06, d + 0.06, 2.46, 2.6, 0.004);
        patch(m, "signRed", d - 0.045, d + 0.045, 2.475, 2.585, 0.007);
      }
  });
  if (first)
    m.scope("first class lines", () => {
      const [a, b] = [3.42, 23.05];
      patch(m, "blue", a, b, 3.315, 3.35, 0.003);
      if (p.delivered) patch(m, "blue", a, b, 1.735, 1.765, 0.003);
      else patch(m, "yellow", a, b, 1.865, 1.915, 0.003);
    });
  m.scope("logo", () => nsLogo(m, p.logo, 6.33, 1.48));
  m.scope("lettering", () => {
    text(m, "white", p.number, 19.0, 1.035, 0.07, 0.62, 0.16);
    text(m, "white", p.kind, 20.95, 1.035, 0.07, 0.62, 0.16);
    text(m, "white", "160 NS", 11.35, 1.03, 0.075, 0.62, 0.16);
    frames(m, 11.85, 12.32, 1.02, 1.11, [12.0, 12.16]);
    frames(m, 12.45, 12.72, 1.02, 1.11, [12.58]);
    for (const [d, n, y] of [[12.85, 0.34, 1.08], [12.85, 0.34, 1.035], [13.3, 0.24, 1.06], [13.7, 0.3, 1.08], [13.7, 0.3, 1.035], [10.2, 0.18, 1.06], [9.1, 0.12, 1.06], [7.55, 0.16, 1.06]] as const) patch(m, "white", d, d + n, y, y + 0.016, 0.004);
    for (const d of [4.45, 21.95, 25.0]) liftSign(m, d);
  });
  if (p.delivered) return;
  m.scope("signs", () => {
    // the emblem of the Belgian railways, its oval and B: beside the logo (208-5), near the other end (the A)
    const o = first ? 18.2 : 8.2;
    const oval = (k: number): Pt[] => ngon(16, 1, 0, 0, 0).map(([a, b]): Pt => [o + a * (0.265 - k), 1.48 + b * (0.19 - k)]);
    const at = ([d, y]: Pt): Vec3 => [X(d), y, zAt(y) + 0.004];
    ringFace(m, "blue", oval(0).map(at), oval(0.028).map(at), [0, 0, 1]);
    text(m, "blue", "B", o - 0.075, 1.37, 0.22, 0.68, 0.2);
    // the display under the sixth window, the small lamp over it
    patch(m, "frameDark", 12.55, 13.95, 1.15, 1.5, 0.004);
    patch(m, "dark", 12.58, 13.92, 1.175, 1.475, 0.007);
    patch(m, "frameBright", 13.5, 13.72, 3.1, 3.16, 0.004);
    for (const [d, y] of [[3.79, 1.99], [24.9, 2.0]] as const) button(m, d, y, [[0.075, "cream"], [0.05, "buttonRim"], [0.033, "signYellow"]]);
    // by the wide door: the pictograms and the emergency opening's words
    liftSign(m, 0.93);
    frames(m, 1.01, 1.09, 1.02, 1.1, [1.05]);
    patch(m, "signYellow", 1.13, 1.205, 1.02, 1.1, 0.004);
    for (const [d, n, y, h] of [[1.235, 0.16, 1.07, 0.026], [1.405, 0.19, 1.07, 0.026], [1.235, 0.13, 1.025, 0.018], [1.375, 0.11, 1.025, 0.018]] as const) patch(m, "white", d, d + n, y, y + h, 0.004);
    frames(m, 3.3, 3.55, 1.02, 1.11, [3.42]);
    for (const y of [1.085, 1.055, 1.025]) patch(m, "white", 3.72, 3.95, y, y + 0.014, 0.004);
  });
}

/** The door gutters with their lamps, the grab rails at both ends. */
function trim(m: MeshBuilder, p: IcrPaint): void {
  m.scope("gutters", () => {
    for (const b of ICR_DOORS) {
      // over the head and down round its corners
      const path: Pt[] = [[b.x0 - 0.035, 3.0], [b.x0 - 0.01, 3.11], [b.x0 + 0.11, 3.165], [b.x1 - 0.11, 3.165], [b.x1 + 0.01, 3.11], [b.x1 + 0.035, 3.0]];
      pipe(m, p.delivered ? "blue" : "gutter", 0.013, path.map(([d, y]): Vec3 => [X(d), y, zAt(y) + 0.012]), 4);
      const c = (b.x0 + b.x1) / 2;
      block(m, "rubber", X(c) - 0.045, X(c) + 0.045, 3.195, 3.245, zAt(3.2) - 0.01, zAt(3.2) + 0.022);
      plug(m, "cream", "z", 6, 0.016, X(c) + 0.015, 3.22, zAt(3.2) + 0.02, zAt(3.2) + 0.03);
    }
  });
  m.scope("door rebates", () => {
    // a lip behind the leaves' edges, so no light shows between them and the frame
    for (const b of ICR_DOORS) {
      const [x0, x1, y0, y1] = [b.x0 + SEAM, b.x1 - SEAM, b.y0 + SEAM, b.y1 - SEAM];
      const lip = 0.012;
      for (const d of [x0, x1 - lip]) patch(m, "seam", d, d + lip, y0, y1, 0.006);
      for (const y of [y0, y1 - lip]) patch(m, "seam", x0 + lip, x1 - lip, y, y + lip, 0.006);
    }
  });
  m.scope("grab rails", () => {
    for (const d of [0.49, L - 0.49]) {
      const [a, b] = [d - 0.075, d + 0.075];
      patch(m, "blueShade", a, b, 1.83, 1.92, 0.003);
      patch(m, "yellowShade", a, b, 1.145, 1.815, 0.003);
      patch(m, "blueShade", a, b, 1.03, 1.135, 0.003);
      patch(m, "dark", a, a + 0.012, 1.145, 1.9, 0.0055);
      const [zi, zo] = [HALF - 0.01, HALF + 0.03];
      const rail = p.delivered ? "steel" : "railYellow";
      m.rod(rail, [X(d), 1.1, zo], [X(d), 1.87, zo], 0.018, 6);
      for (const y of [1.13, 1.83]) block(m, rail, X(d) - 0.011, X(d) + 0.011, y - 0.011, y + 0.011, zi, zo);
    }
  });
}

/** A point of the roof's shoulder at the height y, `o` off it, and the arch's normal there. */
function onArch(d: number, y: number, o: number): Vec3 {
  let i = 0;
  while (i + 2 < ARCH.length && ARCH[i + 1]![1] <= y) i++;
  const [a, b] = [ARCH[i]!, ARCH[i + 1]!];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [nz, ny] = [(b[1] - a[1]) / len, (a[0] - b[0]) / len];
  return [X(d), y + ny * o, a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + nz * o];
}

/** The air intake on the shoulder over the wide door: three fields of bright slats in a dark frame. */
function intake(m: MeshBuilder): void {
  const [d0, d1, y0, y1] = [1.56, 3.16, 3.465, 3.86];
  const face = (mat: string, a: number, b: number, lo: number, hi: number, o: number) => {
    const ys = [lo];
    for (const q of ARCH) if (q[1] > lo + 1e-6 && q[1] < hi - 1e-6) ys.push(q[1]);
    ys.push(hi);
    for (let i = 0; i + 1 < ys.length; i++) fan(m, mat, [onArch(a, ys[i]!, o), onArch(b, ys[i]!, o), onArch(b, ys[i + 1]!, o), onArch(a, ys[i + 1]!, o)], [0, 0.6, 1]);
  };
  m.scope("roof intake", () => {
    face("dark", d0, d1, y0, y1, 0.006);
    const k = 9;
    for (let i = 0; i < k; i++) {
      const y = y0 + 0.022 + ((y1 - y0 - 0.03) * i) / k;
      fan(m, "louvreSlat", [onArch(d0 + 0.03, y, 0.012), onArch(d1 - 0.03, y, 0.012), onArch(d1 - 0.03, y + 0.02, 0.022), onArch(d0 + 0.03, y + 0.02, 0.022)], [0, 0.6, 1]);
    }
    for (const d of [d0 + 0.535, d1 - 0.535]) face("louvreFrame", d - 0.014, d + 0.014, y0, y1, 0.026);
    for (const d of [d0, d1]) for (const [a, b] of [[y0, 3.6], [3.6, 3.73], [3.73, y1]] as const) m.rod("louvreFrame", onArch(d, a, 0.012), onArch(d, b, 0.012), 0.02, 4);
    for (const y of [y0, y1]) m.rod("louvreFrame", onArch(d0, y, 0.012), onArch(d1, y, 0.012), 0.018, 4);
  });
}

/** The crown's ribs, the joints by both ends and the ventilators. */
function roof(m: MeshBuilder): void {
  m.scope("roof ribs", () => {
    const n = 15;
    for (let i = 0; i < n; i++) {
      const z = -0.91 + (1.82 * i) / (n - 1);
      const y = crownAt(Math.abs(z));
      const rib: Pt[] = [[z - 0.034, y - 0.02], [z + 0.034, y - 0.02], [z + 0.014, y + 0.024], [z - 0.014, y + 0.024]];
      m.sweep(i % 2 ? "roofRib" : "roofShade", "x", rib, X(0.34), rib, X(L - 0.34));
    }
  });
  m.scope("roof joints", () => {
    for (const d of [3.42, L - 3.42])
      for (const s of [1, -1])
        for (let i = 0; i < 4; i++) {
          const [a, b] = [ARCH[i]!, ARCH[i + 1]!];
          const p = (q: Pt, u: number): Vec3 => [X(d) + u, q[1] + 0.003, s * (q[0] + 0.003)];
          fan(m, "roofShade", [p(a, -0.008), p(a, 0.008), p(b, 0.008), p(b, -0.008)], [0, 0.6, s]);
        }
  });
  m.scope("ventilators", () => {
    const low = (d: number, z: number, r: number) => {
      const y = crownAt(Math.abs(z)) - 0.02;
      const n = 8;
      m.prism("roofShade", ngon(6, r * 0.7, 0, X(d), z), y, y + 0.08, false);
      const [a, b] = [ngon(n, r, 0, X(d), z), ngon(n, r * 0.5, 0, X(d), z)];
      const ring = (q: readonly Pt[], h: number): Vec3[] => q.map(([x, w]): Vec3 => [x, h, w]);
      const [rim, cap] = [ring(a, y + 0.08), ring(b, y + 0.145)];
      fan(m, "roofShade", rim, [0, -1, 0]);
      for (let k = 0; k < n; k++) {
        const j = (k + 1) % n;
        m.facets("roofVent", [rim[k]!, rim[j]!, cap[j]!, rim[k]!, cap[j]!, cap[k]!], [(a[k]![0] + a[j]![0]) / 2 - X(d), r, (a[k]![1] + a[j]![1]) / 2 - z]);
      }
      fan(m, "roofVent", cap, [0, 1, 0]);
    };
    for (const d of [7.0, 11.95, 17.5, 22.0]) for (const z of [-0.5, 0.5]) low(d, z, 0.25);
    // the larger one by each end
    low(1.15, 0.36, 0.33);
    low(L - 1.15, -0.36, 0.33);
  });
}

/** The roof's height at the distance z from the middle. */
function crownAt(z: number): number {
  let i = 0;
  while (i + 2 < ARCH.length && ARCH[i + 1]![0] >= z) i++;
  const [a, b] = [ARCH[i]!, ARCH[i + 1]!];
  return a[1] + ((b[1] - a[1]) * (a[0] - z)) / (a[0] - b[0]);
}

// --- under the floor -------------------------------------------------------------------------

/** The folding steps under a door (d0..d1): two plates down from the foot, a wooden tread, a perforated riser, the lower tread. */
function steps(m: MeshBuilder, d0: number, d1: number): void {
  const arm: Pt[] = [[1.2, 1.1], [1.33, 1.1], [1.43, 0.79], [1.43, 0.56], [1.31, 0.56], [1.25, 0.76]];
  for (const d of [d0 - 0.02, d1 - 0.015]) m.sweep("stepArm", "x", arm, X(d), arm, X(d + 0.035));
  const [a, b] = [X(d0 + 0.018), X(d1 - 0.018)];
  block(m, "tread", a, b, 0.835, 0.862, 1.16, 1.41);
  block(m, "treadEdge", a, b, 0.815, 0.868, 1.41, 1.422);
  block(m, "steel", a, b, 0.55, 0.568, 1.2, 1.415);
  // the riser: a dark plate in a light frame, its grid in two rows of slots
  block(m, "stepMesh", a + 0.02, b - 0.02, 0.575, 0.735, 1.375, 1.39);
  for (const y of [0.568, 0.725]) block(m, "steel", a, b, y, y + 0.016, 1.37, 1.4);
  const k = Math.round((b - a) / 0.12);
  for (let i = 0; i < k; i++) {
    const u = a + 0.03 + ((b - a - 0.06) * i) / k;
    const w = (b - a - 0.06) / k;
    fan(m, "louvreSlat", [[u, 0.588, 1.3925], [u + 0.01, 0.588, 1.3925], [u + w, 0.722, 1.3925], [u + w - 0.01, 0.722, 1.3925]], [0, 0, 1]);
    fan(m, "louvreSlat", [[u + w - 0.01, 0.588, 1.3935], [u + w, 0.588, 1.3935], [u + 0.01, 0.722, 1.3935], [u, 0.722, 1.3935]], [0, 0, 1]);
  }
}

/** The equipment along one side between the bogies, as its reader sees it. */
function equipment(m: MeshBuilder): void {
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, X(d0), X(d1), y0, y1, z0, z1);
  const tank = (d0: number, d1: number, y: number, z: number, r: number) => {
    const ring = ngon(10, r, Math.PI / 10, z, y);
    m.sweep("tank", "x", ring, X(d0), ring, X(d1));
    for (const d of [d0 + 0.14, d1 - 0.18]) { const band = ngon(10, r + 0.008, Math.PI / 10, z, y); m.sweep("dark", "x", band, X(d), band, X(d) + 0.04, false); }
  };
  m.scope("tanks", () => {
    tank(6.15, 7.1, 0.73, 1.08, 0.16);
    tank(15.85, 17.0, 0.72, 1.06, 0.17);
    for (const [d, y] of [[6.3, 0.86], [6.95, 0.86], [16.0, 0.86], [16.85, 0.86]] as const) box("underframe", d - 0.03, d + 0.03, y, 1.0, 1.0, 1.14);
  });
  m.scope("boxes", () => {
    // the grey box behind the first tank, its lid and catches
    box("boxGrey", 7.45, 8.65, 0.5, 0.94, 0.55, 1.24);
    for (const d of [7.52, 8.1]) { box("boxLid", d, d + 0.5, 0.55, 0.88, 1.24, 1.252); box("steel", d + 0.22, d + 0.28, 0.83, 0.86, 1.252, 1.266); }
    // the brake gear's bracket with its valve
    box("underframe", 9.4, 9.75, 0.55, 0.96, 0.9, 1.12);
    plug(m, "steelDark", "z", 8, 0.09, X(9.58), 0.7, 1.12, 1.2);
    m.rod("cable", [X(9.5), 0.72, 1.16], [X(10.45), 0.82, 1.1], 0.02, 5);
    box("boxGrey", 10.45, 11.65, 0.42, 0.94, 0.5, 1.2);
    for (const d of [10.55, 10.92, 11.29]) box("boxLid", d, d + 0.27, 0.48, 0.88, 1.2, 1.212);
    // the cabinet by the far bogie: panelled doors between light posts, the warning signs
    box("dark", 18.35, 20.55, 0.42, 0.9, 0.5, 1.2);
    box("boxTop", 18.32, 20.58, 0.9, 0.96, 0.48, 1.24);
    for (const d of [18.35, 20.47]) box("boxGrey", d - 0.004, d + 0.084, 0.415, 0.895, 1.19, 1.225);
    for (let i = 0; i < 4; i++) { const d = 18.47 + i * 0.5; box("boxDoor", d, d + 0.46, 0.46, 0.86, 1.2, 1.212); box("steelDark", d + 0.38, d + 0.42, 0.62, 0.7, 1.212, 1.224); }
    for (const d of [18.39, 20.51]) fan(m, "signYellow", [[X(d) - 0.033, 0.76, 1.228], [X(d) + 0.033, 0.76, 1.228], [X(d), 0.82, 1.228]], [0, 0, 1]);
  });
  m.scope("chute", () => {
    // the light plate leaning in toward its foot between two flaps
    const plate = (mat: string, d0: number, d1: number, y0: number, y1: number, slip: number, o: number) => {
      const at = (d: number, y: number): Vec3 => [X(d + slip * (y1 - y)), y, 1.33 - (0.95 - y) * 0.45 + o];
      m.slab(mat, [at(d0, y0), at(d1, y0), at(d1, y1), at(d0, y1)], [0, 0.01, -0.03]);
    };
    plate("boxGrey", 13.05, 14.2, 0.36, 0.96, -0.25, 0);
    plate("boxLid", 12.72, 12.98, 0.6, 0.96, -0.2, 0);
    plate("boxLid", 14.28, 14.54, 0.6, 0.96, -0.2, 0);
    for (const d of [13.2, 13.95]) plate("dark", d, d + 0.012, 0.4, 0.93, -0.25, 0.006);
    box("dark", 12.75, 14.5, 0.5, 0.97, 0.45, 1.05);
  });
  m.scope("corner box", () => {
    // the box before the wheels under the wide door's corner, its pipe, valve and hose
    const poly: Pt[] = [[X(0.95), 0.8], [X(1.1), 0.42], [X(1.68), 0.42], [X(1.68), 0.8]];
    m.sweep("underframe", "z", poly, 0.72, poly, 1.1);
    m.rod("steelDark", [X(1.48), 0.46, 1.115], [X(1.48), 0.9, 1.115], 0.02, 6);
    plug(m, "boxGrey", "z", 8, 0.06, X(1.37), 0.78, 1.1, 1.17);
    plug(m, "boxGrey", "z", 8, 0.05, X(1.12), 0.8, 1.08, 1.19);
    pipe(m, "cable", 0.028, [[X(0.72), 0.9, 1.15], [X(0.82), 0.72, 1.16], [X(0.98), 0.68, 1.16], [X(1.1), 0.76, 1.15]], 6);
  });
}

/** The floor's frame and what closes it from below. */
function underframe(m: MeshBuilder): void {
  m.scope("underframe", () => {
    across(m, "dark", X(5.46), X(L - 5.46), 0.945, 1.03, -1.34, 1.34);
    for (const s of [1, -1]) block(m, "underframe", X(5.3), X(L - 5.3), 0.885, 1.005, ...zs(s, 0.88, 0.98));
    across(m, "underframe", X(6.0), X(L - 6.0), 0.62, 0.95, -0.42, 0.42);
    for (const e of [1, -1]) {
      const at = (d: number) => X(e > 0 ? d : L - d);
      // the floor over the bogie and behind the doorways
      across(m, "dark", at(0.3), at(5.45), 0.975, 1.14, -1.16, 1.16);
      // on each side the floor's edge, set back over the steps
      for (const s of [1, -1]) {
        const b = ICR_DOORS[s * e > 0 ? 0 : 1]!;
        const [d0, d1] = s * e > 0 ? [b.x0, b.x1] : [L - b.x1, L - b.x0];
        const [z0, z1] = zs(s, 1.15, 1.409);
        across(m, "dark", at(0.3), at(d0 + SEAM), 0.977, 1.149, z0, z1);
        across(m, "dark", at(d1 - SEAM), at(5.45), 0.977, 1.149, z0, z1);
        across(m, "dark", at(d0), at(d1), 1.1385, 1.15, z0, z1);
      }
      across(m, "underframe", at(0.55), at(2.0), 0.74, 0.98, -0.6, 0.6);
    }
  });
}

// --- the running gear ---------------------------------------------------------------------------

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
    plug(m, "steelDark", "z", 6, 0.12, x, y, s * 0.8, s * 0.86);
    const disc = ngon(8, 0.31, 0, x, y);
    const [e, f] = zs(s, 0.3, 0.41);
    m.sweep("brakeDisc", "z", disc, e, disc, f);
  }
}

/** One side of the Y32 about Factory x, on the right. */
function bogieSide(m: MeshBuilder, x: number): void {
  const plate = (mat: string, pts: readonly Pt[], z0: number, z1: number) => { const r = pts.map(([u, y]): Pt => [x + u, y]); m.sweep(mat, "z", r, z0, r, z1); };
  m.scope("frame", () => {
    plate("bogie", [[-0.5, 0.3], [0.5, 0.3], [0.5, 0.44], [-0.5, 0.44]], 0.95, 1.15);
    for (const s of [-1, 1]) {
      plate("bogie", [[s * 0.49, 0.3], [s * 0.62, 0.34], [s * 0.86, 0.66], [s * 0.72, 0.74], [s * 0.49, 0.44]], 0.96, 1.14);
      plate("bogie", [[s * 0.7, 0.66], [s * 1.5, 0.7], [s * 1.5, 0.79], [s * 1.4, 0.84], [s * 0.72, 0.8]], 0.95, 1.16);
    }
  });
  for (const s of [-1, 1])
    m.scope(s < 0 ? "axle box 1" : "axle box 2", () => {
      const c = x + s * (WB / 2);
      // the swing arm from the frame to the box, the coil over it
      plate("bogie", [[s * 0.66, 0.36], [s * 1.2, 0.34], [s * 1.2, 0.56], [s * 0.72, 0.5]], 0.98, 1.1);
      coil(m, c, 1.05, 0.12, 0.58, 0.7, 2);
      plug(m, "bogie", "z", 8, 0.16, c, R, 0.84, 1.15);
      plug(m, "axleLid", "z", 8, 0.11, c, R, 1.14, 1.21);
      plug(m, "steelDark", "z", 6, 0.045, c, R, 1.205, 1.235);
      block(m, "bogie", c - 0.16, c + 0.16, 0.55, 0.59, 0.94, 1.15);
      // the earthing cable's loop
      pipe(m, "cable", 0.012, [[c - s * 0.1, 0.44, 1.2], [c - s * 0.24, 0.27, 1.21], [c - s * 0.42, 0.46, 1.17]], 3);
    });
  m.scope("spring", () => {
    // the large coil on its round seat under the body
    const seat = (r: number, y0: number, y1: number, mat: string) => {
      const ring = ngon(10, r, 0, x, 1.02);
      m.prism(mat, ring, y0, y1);
      // (a prism has no foot of its own)
      if (y0 < 0.5) fan(m, mat, ring.map(([u, z]): Vec3 => [u, y0, z]), [0, -1, 0]);
    };
    seat(0.2, 0.28, 0.4, "axleLid");
    seat(0.29, 0.4, 0.49, "axleLid");
    coil(m, x, 1.02, 0.25, 0.49, 0.93, 4);
    seat(0.27, 0.93, 0.973, "bogie");
    // the upright damper toward the door, the junction box on its bracket
    m.rod("damper", [x - 0.4, 0.34, 1.24], [x - 0.4, 0.66, 1.24], 0.05, 8);
    m.rod("damper", [x - 0.4, 0.66, 1.24], [x - 0.4, 0.95, 1.24], 0.042, 8);
    block(m, "bogie", x - 0.47, x - 0.33, 0.3, 0.37, 1.1, 1.29);
    block(m, "boxGrey", x - 0.62, x - 0.49, 0.74, 0.86, 1.2, 1.3);
    block(m, "boxGrey", x + 0.5, x + 0.62, 0.84, 0.97, 1.2, 1.3);
    m.rod("cable", [x + 0.56, 0.84, 1.25], [x + 0.58, 0.5, 1.18], 0.012, 4);
  });
}

function bogie(m: MeshBuilder, x: number): void {
  m.bogie(() => {
    for (const d of [-WB / 2, WB / 2]) m.scope("wheelset", () => wheelset(m, x + d));
    m.scope("side 1", () => bogieSide(m, x));
    m.scope("side 2", () => m.turned(x, () => bogieSide(m, x)));
    m.scope("cross beams", () => {
      block(m, "bogie", x - 0.3, x + 0.3, 0.32, 0.43, -0.955, 0.955);
      for (const d of [-0.62, 0.62]) m.rod("bogie", [x + d, 0.56, -0.97], [x + d, 0.56, 0.97], 0.07, 8);
      block(m, "underframe", x - 0.22, x + 0.22, 0.43, 0.973, -0.6, 0.6);
    });
  });
}

// --- the coach ------------------------------------------------------------------------------------

/** One coach in one livery; `palette` holds the paints over the shared ones. */
export function icrCoach(unit: IcrUnit, p: IcrPaint, palette: Record<string, MaterialSpec>): MeshBuilder {
  const c = new IcrBuilder({ ...ICR_PALETTE, ...palette }, MID);
  const m = c.m;
  const flip = (b: Box): Box => ({ x0: L - b.x1, x1: L - b.x0, y0: b.y0, y1: b.y1 });
  /** The doorways of a side from the -X end: the left side's run the other way. */
  const boxes = (s: number): Box[] => (s > 0 ? [{ ...ICR_DOORS[0]! }, { ...ICR_DOORS[1]! }] : [flip(ICR_DOORS[1]!), flip(ICR_DOORS[0]!)]);
  const body: Volume = {
    name: "body",
    section: outline(ICR_FOOT),
    plan: [[FULL, HALF], [L - FULL, HALF]],
    bands: [[ICR_FOOT, ICR_LINE, "foot"], [ICR_LINE, ICR_BAND[0], "yellow"], [ICR_BAND[0], BEND, "blueLow"], [BEND, ICR_BAND[1], "blue"], [ICR_BAND[1], ICR_EAVES, "yellow"]],
    openings: [1, -1].flatMap((s) => boxes(s).map((b) => c.doorOpening(s, b, SEAM))),
  };
  m.scope("body", () => {
    c.volume(body);
    // the roof apart, so the doorways do not cut it
    c.volume({ name: "roof", section: body.section, plan: [[FULL, HALF], [L - FULL, HALF]], bands: [[ICR_EAVES, 4.2, "roofG"]] });
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        const place = (fn: () => void): void => { if (s > 0) fn(); else m.turned(0, fn); };
        [...ICR_WINDOWS, [TOILET.x0, TOILET.x1] as Pt].forEach((w, i) =>
          m.scope(`window ${i + 1}`, () => {
            const b: Box = { x0: w[0], x1: w[1], y0: ICR_ROW[0], y1: ICR_ROW[1] };
            const end = i === ICR_WINDOWS.length;
            place(() => pane(m, b, 0.12, p.delivered, end ? "frosted" : "glass", 0.004, p.delivered || i === 0 ? 2.7 : undefined));
            coachWindow(c, s, inset(s > 0 ? b : flip(b), 0.06));
          }),
        );
        boxes(s).forEach((b, i) => {
          // the door as its reader counts it
          const door = s > 0 ? i : 1 - i;
          const mid = (b.x0 + b.x1) / 2;
          m.scope(`door ${i + 1}`, () =>
            c.door(body, s, b, "bands", {
              seam: SEAM,
              // the leaves step out and slide apart
              opens: { kind: "plug", leaves: 2 },
              leafWork: (clip) => {
                const mm = c.m;
                const low = clip({ x0: b.x0 + 0.1, x1: mid - 0.1, y0: 2, y1: 3 }) !== null;
                const half = low === s > 0 ? 0 : 1;
                if (s > 0) leafWork(mm, p, door, half);
                else mm.turned(0, () => leafWork(mm, p, door, half));
              },
            }),
          );
        });
      });
  });
  const end = () => {
    endShell(m);
    m.scope("gangway", () => { gangway(m); endDoor(m); });
    endFittings(m, p);
    drawGear(m);
  };
  m.scope("rear end", end);
  m.scope("front end", () => m.turned(0, end));
  const fittings = () => {
    marks(m, unit, p);
    trim(m, p);
    intake(m);
    ICR_DOORS.forEach((b, i) => m.scope(`steps ${i + 1}`, () => steps(m, b.x0, b.x1)));
    equipment(m);
  };
  m.scope("right fittings", fittings);
  m.scope("left fittings", () => m.turned(0, fittings));
  roof(m);
  underframe(m);
  m.scope("running gear", () => ICR_BOGIES.forEach((d, i) => m.scope(`bogie ${i + 1}`, () => bogie(m, X(d)))));
  return m;
}

const paint = (color: string, roughness = 0.5, metallic?: number): MaterialSpec => ({ color, ...(metallic === undefined ? {} : { metallic }), roughness });

/** The paints both liveries share. */
const ICR_PALETTE: Record<string, MaterialSpec> = {
  dark: paint("#17191b", 0.85), rubber: paint("#2a2d31", 0.8), bellows: paint("#232629", 0.6), seam: paint("#1b1f2b", 0.8), post: paint("#3c3c42", 0.6),
  underframe: paint("#2c2d2d", 0.85), bogie: paint("#46443f", 0.75), axleLid: paint("#66635c", 0.7), spring: paint("#5b5a56", 0.55), damper: paint("#7f7d76", 0.55), brakeDisc: paint("#6b5a50", 0.7),
  steel: paint("#9aa0a5", 0.45, 0.3), steelDark: paint("#55585b", 0.55, 0.2), wheel: paint("#4a4644", 0.7), cable: paint("#1e1f20", 0.8),
  frameBright: paint("#c4c8ca", 0.4, 0.2), frameDark: paint("#434d5a", 0.5), louvreFrame: paint("#2f3338", 0.7), louvreSlat: paint("#a9b2ba", 0.5),
  bufferPlate: paint("#3a3d40", 0.55), grease: paint("#7e8285", 0.4), coupler: paint("#5a5b5e", 0.5, 0.3), cock: paint("#c4282d"), plate: paint("#333a4c", 0.75),
  stepArm: paint("#8d918e", 0.55), tread: paint("#8d6e54", 0.8), treadEdge: paint("#a8743a", 0.7), stepMesh: paint("#2b2c2c", 0.8),
  tank: paint("#6f6d67", 0.7), boxGrey: paint("#77766f", 0.7), boxLid: paint("#62615b", 0.7), boxTop: paint("#9a9a94", 0.6), boxDoor: paint("#2f3133", 0.7),
  signYellow: paint("#e9bd1d"), signRed: paint("#c02a22"), cream: paint("#e0d8b4", 0.5), buttonRim: paint("#6a5c33", 0.6), lampRing: paint("#303336", 0.6),
  white: paint("#f2f2ee", 0.45),
  frosted: { color: "#3d474d", roughness: 0.35, glass: true },
  // the lens that shines red (docs/models/lamps.md)
  tailLens: { color: "#9c1a1e", roughness: 0.25, lamp: { role: "tail" } },
};
