// The laminate cab end of the CD 812 "Esmeralda" and its driving trailer 912 (dmu812.ts), measured on
// 812 613-8 and 912 001-5 (assets/cd-812/SOURCES.md): five photographs with their cameras solved together from the
// written wheelbase (8.00 m), the buffers, the lamp pairs and the windows (residuals 1 to 3 px).
// Measured heights over the rail: the windscreen 2.013 m to 3.09 m at its corners and 3.14 m in the middle, 2.20 m
// wide at its foot, 2.42 m at its head, raked 0.24 m; the lamps 0.88 m either side of the middle at 1.83 m and
// 0.85 m at 1.57 m; the silver mask's foot 1.40 m; the green's lower edge 1.205 m; the front opening from 1.165 m
// between the cheeks 1.02 m out, its foot 0.19 m; the lower edge sweeping up to 0.525 m at the door; the top lamp
// 3.235 m. The silver cap lies flush over the windscreen in every photograph: no visor stands out over it.
// d is the distance back from the face, lat to the viewer's right; drawn at the +X end (the 812 turns a second one).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./csdCoachParts.ts";
import { CabNose, NOSE_HOLE, type NoseLayer, type NoseQuery } from "./cabNose.ts";
import { CROWN, EAVE, HALF as HALF_810 } from "./cd810Cab.ts";
import { emblem } from "./cd163.ts";
import { letters, wordWidth } from "./letters.ts";
import { block } from "./vehicleParts.ts";

/** Where the cab meets the body, back from the face: just ahead of the front door. */
export const D_JOIN = 1.285;
/** The top of the painted shoulder, over which the weathered roof starts. */
export const SHOULDER = 3.25;
/** The side's paint: the grey skirt, the white strip, the grey line, white, green from the sills up. */
export const SKIRT_TOP = 0.945;
export const LINE_LOW = 1.075;
export const LINE_TOP = 1.18;
export const WHITE_TOP = 1.84;
/** The skirts' foot beside the doors. */
export const LOW = 0.515;
/** The body's half widths, the 810's, down to the cab's foot: [y, half width]. */
export const HALF: Pt[] = [[0.18, 1.5], ...HALF_810.slice(1)];

const PROFILE: Pt[] = [[0.18, 0.03], [0.98, 0.0], [1.42, 0.0], [2.013, 0.028], [3.09, 0.268], [3.21, 0.32], [3.29, 0.43], [3.372, 0.64], [3.408, 0.92], [CROWN, D_JOIN]];
const CORNER: Pt[] = [[0.18, 0.42], [2.013, 0.42], [3.09, 0.38], [3.21, 0.34], [3.29, 0.3], [CROWN, 0.02]];
const CORNER_DEPTH: Pt[] = [[0.18, 0.3], [2.013, 0.27], [3.09, 0.2], [3.21, 0.2], [3.29, 0.16], [CROWN, 0.02]];
const ROWS = [0.18, 0.98, 1.42, 1.915, 1.957, 2.013, EAVE, 3.09, 3.14, 3.21, 3.29, 3.372, 3.408, CROWN];

const lerp = (pts: readonly Pt[], x: number): number => {
  if (x <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!;
    if (x <= b[0]) return a[1] + ((x - a[0]) / Math.max(1e-9, b[0] - a[0])) * (b[1] - a[1]);
  }
  return pts[pts.length - 1]![1];
};

/** The mask hollowed under the lip at the windscreen's foot, between the upper lamps, running out toward its foot. */
const hollow = (lat: number, y: number): number => {
  const across = Math.max(0, Math.min(1, (0.88 - lat) / 0.16));
  const up = y >= 1.957 ? 0 : y >= 1.915 ? (1.957 - y) / 0.042 : Math.max(0, (y - 1.42) / 0.495);
  return 0.045 * across * up;
};

/** The cab nose as the distant model and the tests share it. */
export const noseSpec = (xTip: number) => ({ e: 1, xTip, dJoin: D_JOIN, dSide: 0.5, profile: PROFILE, half: HALF, corner: CORNER, cornerDepth: CORNER_DEPTH, bulge: 0.05, rows: ROWS });

/** What differs between the cab ends. */
export interface Cab812 {
  number: string;
  /** The cab's own number on the white strip beside its door. */
  mark: string;
  /** The remote-control socket in the viewer's left corner: the 812's two red caps or the 912's grey lid. */
  socket: "caps" | "lid";
  /** The sun blind pulled half down. */
  blind: boolean;
  /** The depot's name under the cab side window (the 912). */
  depot?: string;
  /** The jumper cable hanging in a loop from the viewer's right corner (the 912). */
  jumper: boolean;
}

/** The green's lower edge: level over the face, rising round the corner and along the cab side to the door: [d, y]. */
const SWEEP: Pt[] = [[0.05, 1.205], [0.075, 1.24], [0.11, 1.3], [0.15, 1.385], [0.2, 1.47], [0.26, 1.545], [0.35, 1.615], [0.48, 1.685], [0.62, 1.74], [0.78, 1.785], [0.95, 1.815], [1.12, 1.833], [D_JOIN, WHITE_TOP]];
/** The lower edge: by the distance back along the side, and rising from the front panel's foot across the cheeks. */
const EDGE: Pt[] = [[0.05, 0.19], [0.135, 0.26], [0.25, 0.36], [0.46, 0.47], [0.7, LOW], [2, LOW]];
const edgeY = (d: number, lat: number): number => Math.max(lerp(EDGE, d), 0.19 + Math.max(0, Math.min(1.45, Math.abs(lat)) - 1.05) * 0.25);
/** The opening of the front panel between the cheeks, and the panel set back in it: [y, d], top first. */
const PANEL = { hw: 1.02, u: 1.02 / 1.08, top: 1.165 };
const PANEL_PROFILE: Pt[] = [[1.165, 0.21], [1.065, 0.2], [1.045, 0.17], [0.935, 0.17], [0.915, 0.135], [0.765, 0.13], [0.745, 0.23], [0.7, 0.23], [0.68, 0.125], [0.36, 0.092], [0.19, 0.07]];

const wsHead = (lat: number): number => 3.14 - 0.055 * (lat / 1.2) ** 2;
function inScreen(q: NoseQuery, side: number, foot: number, head: number, r: number): boolean {
  const al = Math.abs(q.lat), y0 = 2.013 + foot, y1 = wsHead(q.lat) - head, hw = 1.1 + (q.y - 2.013) * 0.1 - side;
  if (q.side || al > hw || q.y < y0 || q.y > y1) return false;
  return !(al > hw - r && q.y > y1 - r) || Math.hypot(al - (hw - r), q.y - (y1 - r)) <= r;
}
function inMask(q: NoseQuery): boolean {
  const al = Math.abs(q.lat), y0 = 1.4, r = 0.14, hw = 1.035 + (Math.min(2.013, q.y) - 1.42) * 0.11 - (q.y > 2.013 ? 0.006 : 0);
  if (q.side || al > hw || q.y < y0 || q.y > 2.04) return false;
  return !(al > hw - r && q.y < y0 + r) || Math.hypot(al - (hw - r), q.y - (y0 + r)) <= r;
}
/** The silver cap over the windscreen: how far back from the tip its upper edge lies, falling to the corners. */
const capBack = (lat: number): number => 0.62 - 0.22 * (lat / 1.2) ** 4;

/** The cab side window: its front edge raked with the windscreen: [y0, y1], the rear edge and the front one by height (d). */
const CAB_WIN = { y0: 2.0, y1: 2.895, rear: 0.995, front: (y: number): number => 0.325 + (y - 2.0) * 0.15 };

/** The part of a convex polygon (u, y) where coordinate k lies on the side `sign` of `at`. */
function clip(ring: readonly Pt[], k: 0 | 1, at: number, sign: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!, b = ring[(i + 1) % ring.length]!;
    const fa = sign * (a[k] - at), fb = sign * (b[k] - at);
    if (fa >= -1e-9) out.push(a);
    if (fa >= -1e-9 !== fb >= -1e-9) out.push([a[0] + (fa / (fa - fb)) * (b[0] - a[0]), a[1] + (fa / (fa - fb)) * (b[1] - a[1])]);
  }
  return out;
}

/**
 * Paint laid `lift` over the skin: a convex polygon in (u, y), cut along the skin's own columns and rows and set
 * on its facets by the normal each node shares, so no facet's edge shows through it.
 */
function overlay(m: MeshBuilder, n: CabNose, cols: readonly number[], mat: string, poly: readonly Pt[], lift: number): void {
  for (let c = 0; c + 1 < cols.length; c++) {
    const ua = cols[c]!, ub = cols[c + 1]!;
    const strip = clip(clip(poly, 0, ua, 1), 0, ub, -1);
    if (strip.length < 3) continue;
    for (let j = 0; j + 1 < ROWS.length; j++) {
      const ya = ROWS[j]!, yb = ROWS[j + 1]!;
      const ring = clip(clip(strip, 1, ya, 1), 1, yb, -1);
      let area = 0;
      for (let i = 0; i < ring.length; i++) { const p = ring[i]!, q = ring[(i + 1) % ring.length]!; area += p[0] * q[1] - q[0] * p[1]; }
      if (ring.length < 3 || Math.abs(area) < 1e-7) continue;
      const corner = [n.at(ua, ya).p, n.at(ub, ya).p, n.at(ub, yb).p, n.at(ua, yb).p];
      const pts = ring.map(([u, y]): Vec3 => {
        const s = (u - ua) / (ub - ua), v = (y - ya) / (yb - ya), nn = n.normal(u, y);
        const up = Math.abs(u) > 3.5 ? lift * (1 - 1.6 * (Math.abs(u) - 3.5)) : lift; // down to the body's own paint at the join
        const w = [(1 - s) * (1 - v), s * (1 - v), s * v, (1 - s) * v];
        const on = (k: 0 | 1 | 2): number => w[0]! * corner[0]![k] + w[1]! * corner[1]![k] + w[2]! * corner[2]![k] + w[3]! * corner[3]![k] + nn[k] * up;
        return [on(0), on(1), on(2)];
      });
      const tris: Vec3[] = [];
      for (let i = 1; i + 1 < pts.length; i++) tris.push(pts[0]!, pts[i]!, pts[i + 1]!);
      m.facets(mat, tris, n.normal((ua + ub) / 2, (ya + yb) / 2));
    }
  }
}

/** The recesses in the front corners, upright between two columns of the skin: the remote-control socket and, under it, the shunter's step. */
interface Pocket { y0: number; y1: number }
const POCKET_U = [1.055, 1.47] as const;
const SOCKET: Pocket = { y0: 0.79, y1: 0.935 };
const STEP: Pocket = { y0: 0.57, y1: 0.722 };
const inPocket = (q: NoseQuery, s: number, p: Pocket): boolean => s * q.u > POCKET_U[0] && s * q.u < POCKET_U[1] && q.y > p.y0 && q.y < p.y1;

/** The skin's columns along the upright edges of the front opening and the recesses. */
export const CUTS = [PANEL.u, ...POCKET_U];

export function layers(): NoseLayer[] {
  return [
    { mat: "white", name: "white sweep", inside: (q) => q.y < lerp(SWEEP, q.d) },
    { mat: "skirtGrey", name: "skirt", inside: (q) => q.y < SKIRT_TOP },
    { mat: "roofTan", name: "roof", inside: (q) => q.y >= SHOULDER },
    { mat: "silver", name: "mask", inside: inMask },
    { mat: "black", name: "windscreen frame", inside: (q) => inScreen(q, 0, 0, 0, 0.04) },
    { mat: "glass", name: "windscreen glass", inside: (q) => inScreen(q, 0.045, 0.045, 0.05, 0.04) },
    { mat: NOSE_HOLE, name: "socket recess", inside: (q) => inPocket(q, -1, SOCKET) },
    { mat: NOSE_HOLE, name: "left step", inside: (q) => inPocket(q, -1, STEP) },
    { mat: NOSE_HOLE, name: "right step", inside: (q) => inPocket(q, 1, STEP) },
    { mat: NOSE_HOLE, name: "sweep", inside: (q) => q.y < edgeY(q.d, q.lat) },
    { mat: NOSE_HOLE, name: "front opening", inside: (q) => Math.abs(q.u) < PANEL.u && q.y < PANEL.top },
  ];
}

const ring = (rx: number, ry: number, k: number): Pt[] => Array.from({ length: k }, (_, i): Pt => [rx * Math.cos((2 * Math.PI * i) / k), ry * Math.sin((2 * Math.PI * i) / k)]);

/** A recess behind an opening of the skin: its walls and its floor, `depth` in from the surface. */
function pocket(m: MeshBuilder, n: CabNose, s: number, p: Pocket, depth: number): void {
  const um = (POCKET_U[0] + POCKET_U[1]) / 2, ym = (p.y0 + p.y1) / 2;
  const nn = n.normal(s * um, ym);
  const [u0, u1] = POCKET_U, k = 0.003;
  const rim: Pt[] = [[u0 - k, p.y0 - k], [1 + 1 / 3, p.y0 - k], [u1 + k, p.y0 - k], [u1 + k, p.y1 + k], [1 + 1 / 3, p.y1 + k], [u0 - k, p.y1 + k]];
  const top = rim.map(([u, y]): Vec3 => { const q = n.at(s * u, y).p; return [q[0] - nn[0] * 0.003, q[1] - nn[1] * 0.003, q[2] - nn[2] * 0.003]; });
  // the floor is flat across the recess
  const c0 = n.at(s * um, ym).p;
  const floor = top.map((q): Vec3 => {
    const t = (q[0] - c0[0]) * nn[0] + (q[1] - c0[1]) * nn[1] + (q[2] - c0[2]) * nn[2] + depth;
    return [q[0] - nn[0] * t, q[1] - nn[1] * t, q[2] - nn[2] * t];
  });
  const mid: Vec3 = [c0[0] - nn[0] * depth * 0.5, c0[1] - nn[1] * depth * 0.5, c0[2] - nn[2] * depth * 0.5];
  for (let i = 0; i < top.length; i++) {
    const j = (i + 1) % top.length;
    const [a, b, c, d] = [top[i]!, top[j]!, floor[j]!, floor[i]!];
    m.facets("skirtShade", [a, b, c, a, c, d], [mid[0] - (a[0] + c[0]) / 2, mid[1] - (a[1] + c[1]) / 2, mid[2] - (a[2] + c[2]) / 2]);
  }
  const tris: Vec3[] = [];
  for (let i = 1; i + 1 < floor.length; i++) tris.push(floor[0]!, floor[i]!, floor[i + 1]!);
  m.facets("black", tris, nn);
}

/** Draws the cab end at +X, its face at xTip, the buffers' heads at xTip + buf. */
export function cab812(m: MeshBuilder, xTip: number, buf: number, o: Cab812): void {
  const n = new CabNose(m, {
    ...noseSpec(xTip), base: "green", layers: layers(), cols: [5, 3, 1, 2], cuts: CUTS, tolerance: 0.014, capTop: "roofTan", noBottomCap: true, rowCrossings: true,
    reshape: (lat, y, d) => d + hollow(lat, y),
  });
  const X = (d: number): number => xTip - d;
  const half = [0, 0.2, 0.4, 0.6, 0.8, 1, 4 / 3, 5 / 3, 2, 3, 3.5, 4].concat(CUTS).sort((a, b) => a - b);
  const cols = half.slice(1).map((u) => -u).reverse().concat(half);
  const lay = (mat: string, poly: readonly Pt[], lift = 0.004) => overlay(m, n, cols, mat, poly, lift);
  m.scope("skin", () => {
    n.draw();
    m.scope("grey line", () => { for (const s of [-1, 1]) lay("greyLine", [[s * PANEL.u, LINE_LOW], [s * 4, LINE_LOW], [s * 4, LINE_TOP], [s * PANEL.u, LINE_TOP]]); });
    m.scope("cap", () => {
      const lats = [-1.208, -1.1, -0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9, 1.1, 1.208];
      const edge = lats.map((lat): [Pt, Pt] => {
        const y0 = wsHead(lat) - 0.006;
        let [lo, hi] = [y0, CROWN];
        for (let i = 0; i < 24; i++) {
          const mid = (lo + hi) / 2;
          if (n.at(n.uAt(lat, mid), mid).d < capBack(lat)) lo = mid;
          else hi = mid;
        }
        return [[n.uAt(lat, y0), y0], [n.uAt(lat, lo), lo]];
      });
      for (let i = 0; i + 1 < edge.length; i++) lay("silver", [edge[i]![0], edge[i + 1]![0], edge[i + 1]![1], edge[i]![1]]);
    });
    m.scope("mask fold", () => {
      lay("silverShade", [[-0.72, 1.865], [0.72, 1.865], [0.74, 1.915], [-0.74, 1.915]]);
      lay("silverDark", [[-0.74, 1.915], [0.74, 1.915], [0.74, 1.957], [-0.74, 1.957]]);
    });
    // the pale top of the desk, arched, and the roller blind, right behind the pane
    m.scope("desk top", () => {
      for (let i = -4; i < 4; i++) {
        const a = i / 4, b = (i + 1) / 4;
        const lo = (k: number) => 2.2 - 0.07 * k * k, hi = (k: number) => 2.285 - 0.145 * k ** 4;
        lay("deskTop", [[a * 0.72, lo(a)], [b * 0.72, lo(b)], [b * 0.72, hi(b)], [a * 0.72, hi(a)]]);
      }
    });
    if (o.blind) m.scope("sun blind", () => lay("sunBlind", [[-0.6, 2.62], [0.6, 2.62], [0.6, 3.0], [-0.6, 3.0]]));
    for (const s of [-1, 1])
      for (const [mat, name, inset, lift] of [["black", "cab side frame", 0, 0.004], ["glass", "cab side glass", 0.035, 0.008]] as const)
        m.scope(name, () => {
          const r = 0.12 - inset, { y0, y1, rear, front } = CAB_WIN;
          // each corner's arc, and the point of the skin at its distance back
          const ring = ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as Pt[]).flatMap(([cx, cy], i) =>
            [0, 1, 2].map((k): Pt => {
              const a = ((i + k / 2) * Math.PI) / 2;
              const y = (cy > 0 ? y1 - 0.12 : y0 + 0.12) + r * Math.sin(a);
              const d = (cx > 0 ? rear - 0.12 : front(y) + 0.12) + r * Math.cos(a);
              let [lo, hi] = [1.3, 4];
              for (let j = 0; j < 24; j++) {
                const mid = (lo + hi) / 2;
                if (n.at(s * mid, y).d < d) lo = mid;
                else hi = mid;
              }
              return [(s * (lo + hi)) / 2, y];
            }),
          );
          lay(mat, ring, lift);
        });
  });

  m.scope("underside", () => {
    // the lower edge's points on both sides, from the front panel round the corner to the join
    const rim = [1.12, 1.3, 1.5, 1.75, 2, 2.5, 3, 3.5, 4].map((u): Vec3 => {
      let y = 0.4;
      for (let i = 0; i < 40; i++) {
        const q = n.at(u, y);
        y = (y + edgeY(q.d, q.lat)) / 2;
      }
      const q = n.at(u, y).p;
      return [q[0], q[1] + 0.004, Math.abs(q[2]) - 0.004];
    });
    const up = [...PANEL_PROFILE].reverse();
    const inner = rim.map((q): Vec3 => [Math.min(q[0], X(lerp(up, q[1]) + 0.012)), q[1], PANEL.hw]);
    const foot: Vec3 = [X(0.071), 0.19, PANEL.hw];
    const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3) => m.facets("underframe", [a, b, c, a, c, d], [-0.5, -1, 0]);
    const mir = (q: Vec3): Vec3 => [q[0], q[1], -q[2]];
    for (let i = -1; i + 1 < rim.length; i++) {
      const a = i < 0 ? foot : inner[i]!, b = inner[i + 1]!;
      const oa = i < 0 ? foot : rim[i]!, ob = rim[i + 1]!;
      quad(a, mir(a), mir(b), b);
      quad(oa, a, b, ob);
      quad(mir(oa), mir(a), mir(b), mir(ob));
    }
  });
  m.scope("front panel", () => {
    const hw = PANEL.hw + 0.004;
    for (let i = 0; i + 1 < PANEL_PROFILE.length; i++) {
      const [ya, da] = PANEL_PROFILE[i]!, [yb, db] = PANEL_PROFILE[i + 1]!;
      // the ribs' undersides and the gap over the plough lie in shade
      const mat = ya < 0.4 ? "apronYellow" : ya < 0.8 && ya > 0.69 ? "black" : ya - yb < 0.03 ? "skirtShade" : "skirtGrey";
      m.facets(mat, [[X(da), ya, -hw], [X(da), ya, hw], [X(db), yb, hw], [X(da), ya, -hw], [X(db), yb, hw], [X(db), yb, -hw]], [1, 0, 0]);
      for (const s of [-1, 1]) {
        const z = s * PANEL.hw, fa = n.at(n.uAt(PANEL.hw, ya), ya).d, fb = n.at(n.uAt(PANEL.hw, yb), yb).d;
        m.facets("skirtShade", [[X(fa), ya, z], [X(da), ya, z], [X(db), yb, z], [X(fa), ya, z], [X(db), yb, z], [X(fb), yb, z]], [0, 0, -s]);
      }
    }
    // the edge of the face over the opening, seen from below
    const lats = [-hw, -0.7, -0.35, 0, 0.35, 0.7, hw];
    for (let i = 0; i + 1 < lats.length; i++) {
      const a = lats[i]!, b = lats[i + 1]!, y = PANEL.top + 0.003;
      const da = n.at(n.uAt(a, y), y).d, db = n.at(n.uAt(b, y), y).d;
      m.facets("skirtShade", [[X(da), y, a], [X(0.212), y, a], [X(0.212), y, b], [X(da), y, a], [X(0.212), y, b], [X(db), y, b]], [0, -1, 0]);
    }
    // the slot for the drawn-up coupling, in a light rim
    const slot = (mat: string, w: number, y0: number, y1: number, k: number) => {
      const d = (y: number) => lerp([...PANEL_PROFILE].reverse(), y) - k;
      m.slab(mat, [[X(d(y1)), y1, -w], [X(d(y1)), y1, w], [X(d(y0)), y0, w], [X(d(y0)), y0, -w]], [-0.02, 0, 0]);
    };
    slot("skirtGrey", 0.115, 0.3, 0.67, 0.008);
    slot("black", 0.088, 0.325, 0.655, 0.014);
  });
  m.scope("recesses", () => {
    m.scope("socket", () => {
      pocket(m, n, -1, SOCKET, 0.09);
      if (o.socket === "caps") for (const u of [1.155, 1.4]) n.plate("socketRed", n.at(-u, 0.855).lat, 0.855, ring(0.062, 0.062, 12), 0.002, 0.07);
      else {
        n.plate("lidGrey", n.at(-1.28, 0.862).lat, 0.862, ring(0.118, 0.058, 14), 0.0, 0.06);
        n.plate("lettering", n.at(-1.25, 0.84).lat, 0.84, ring(0.018, 0.018, 8), 0.016, 0.02);
      }
    });
    for (const s of [-1, 1]) m.scope(s < 0 ? "left step" : "right step", () => pocket(m, n, s, STEP, 0.13));
  });
  m.scope("seams", () => {
    for (const s of [-1, 1]) {
      const z = s * 1.503;
      const strip = (x0: number, x1: number, y0: number, y1: number) => m.facets("seam", [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, s]);
      // the apron's removable part behind the joint, and the hairline under the white strip
      strip(X(1.106), X(1.094), LOW + 0.01, SKIRT_TOP);
      strip(X(D_JOIN - 0.03), X(0.52), SKIRT_TOP - 0.004, SKIRT_TOP + 0.004);
      // the rain strip over the cab side window, standing out as far as the gutter it continues
      block(m, "gutter", X(D_JOIN + 0.01), X(0.42), 3.0, 3.026, ...((s > 0 ? [1.49, 1.53] : [-1.53, -1.49]) as [number, number]));
    }
  });
  m.scope("lamps", () => {
    // the upper lamps' lower half shines red as the tail light (912 001-5 head-on)
    const half = Array.from({ length: 6 }, (_, i): Pt => [0.066 * Math.cos(Math.PI + (i * Math.PI) / 5), 0.066 * Math.sin(Math.PI + (i * Math.PI) / 5)]);
    for (const s of [-1, 1]) {
      m.scope(s < 0 ? "upper left" : "upper right", () => {
        n.lamp(s * 0.88, 1.828, 0.094, "lampWhite", "silverDark", 10, -0.012);
        n.plate("lampTail", s * 0.88, 1.828, half, 0.03, 0.005);
      });
      m.scope(s < 0 ? "lower left" : "lower right", () => n.lamp(s * 0.853, 1.572, 0.09, "lampWhite", "silverDark", 10, -0.012));
      n.plate("frame", s * 0.99, 1.475, ring(0.018, 0.018, 6), 0.008, 0.012);
    }
    m.scope("top", () => {
      n.plate("black", 0, 3.235, ring(0.115, 0.078, 12), 0.014, 0.03);
      n.plate("lampWhite", 0, 3.235, ring(0.094, 0.06, 12), 0.02, 0.006);
    });
  });
  m.scope("emblem", () => {
    const h = 0.19;
    n.decal("signBlack", emblem((-h * 1.5385) / 2, 1.61, h, false));
    n.plate("black", 0, 1.48, [[-0.042, -0.078], [0.042, -0.078], [0.042, 0.078], [-0.042, 0.078]], 0.006, 0.02);
    n.plate("lettering", 0, 1.468, [[-0.032, -0.062], [0.032, -0.062], [0.032, 0.05], [-0.032, 0.05]], 0.012, 0.006);
  });
  m.scope("running number", () => {
    const h = 0.103, st = { width: 0.6, weight: 0.17, gap: 0.17 };
    n.decal("signBlack", letters(o.number, -1.05, 1.262, h, false, { ...st, width: (0.6 * 0.66) / wordWidth(o.number, h, st) }));
  });
  m.scope("wiper", () => {
    for (const [a, b, t] of [[[-0.05, 2.075], [0.82, 2.16], 0.011], [[0.22, 2.075], [0.82, 2.13], 0.008]] as Array<[Pt, Pt, number]>)
      n.decal("rubber", [[a[0], a[1] - t], [b[0], b[1] - t], [b[0], b[1] + t], [a[0], a[1] - t], [b[0], b[1] + t], [a[0], a[1] + t]], 0.012);
  });
  m.scope("side lettering", () => {
    // the reader's left edge x on side s; the viewer's left side is +Z here
    const put = (mat: string, s: number, x: number, y: number, text: string, h: number, w: number) => {
      const st = { width: 0.55, weight: 0.17, gap: 0.18 };
      const k = w / wordWidth(text, h, st);
      m.facets(mat, letters(text, 0, 0, h, false, { ...st, width: 0.55 * k, gap: 0.18 * k }).map(([u, v]): Vec3 => [x + s * u, y + v, s * 1.505]), [0, 0, s]);
    };
    for (const s of [1, -1]) put("signBlack", s, X(s > 0 ? 1.06 : 0.99), 0.955, o.mark, 0.11, 0.055);
    put("signBlack", 1, X(1.0), 1.205, "NEODR\u00C1\u017DET - NESPOU\u0160T\u011AT", 0.05, 0.56);
    if (o.depot) put("signBlack", 1, X(1.1), 1.875, o.depot, 0.05, 0.3);
    // the yellow lifting plate and its load on the other side
    m.slab("apronYellow", [[X(0.8), 0.96, -1.504], [X(0.72), 0.96, -1.504], [X(0.72), 1.06, -1.504], [X(0.8), 1.06, -1.504]], [0, 0, 0.003]);
    put("signBlack", -1, X(0.84), 0.975, "5 T", 0.06, 0.09);
  });
  m.scope("mirrors", () => {
    // on a bent tube from two feet ahead of the window; folded back within the 3.1 m envelope
    for (const s of [-1, 1]) {
      const z = -s * 1.532, x = X(0.5);
      const head = ([[-0.085, 2.27], [-0.06, 2.24], [0.06, 2.24], [0.085, 2.27], [0.085, 2.57], [0.06, 2.6], [-0.06, 2.6], [-0.085, 2.57]] as Pt[]).map(([a, y]): Pt => [x + 0.05 + a, y]);
      m.sweep("black", "z", head, z > 0 ? 1.51 : -1.547, head, z > 0 ? 1.547 : -1.51);
      for (const y of [2.72, 2.04]) {
        const off = (u: number, k: number): Vec3 => {
          const q = n.at(s * u, y).p, nn = n.normal(s * u, y);
          return [q[0] + nn[0] * k, y, q[2] + nn[2] * k];
        };
        const bend = off(1.98, 0.03);
        m.rod("black", off(1.68, -0.005), off(1.68, 0.03), 0.026, 5);
        m.rod("black", off(1.68, 0.025), bend, 0.012, 4);
        m.rod("black", bend, [x, y, z], 0.012, 4);
      }
      m.rod("black", [x, 2.04, z], [x, 2.72, z], 0.012, 4);
    }
  });
  m.scope("buffers", () => {
    const head = xTip + buf, y = 1.03;
    for (const [i, z] of [-0.875, 0.875].entries())
      m.scope(`buffer ${i + 1}`, () => {
        // the wide head, rounded above and below, its sides cut upright
        const pad: Pt[] = [[-0.215, -0.1], [-0.14, -0.165], [0, -0.185], [0.14, -0.165], [0.215, -0.1], [0.215, 0.1], [0.14, 0.165], [0, 0.185], [-0.14, 0.165], [-0.215, 0.1]];
        const at = (k: number): Pt[] => pad.map(([a, b]): Pt => [z + a * k, y + b * k]);
        m.sweep("rubber", "x", at(1), head - 0.045, at(1), head - 0.02);
        m.sweep("rubber", "x", at(1), head - 0.02, at(0.88), head);
        m.sweep("rubber", "x", at(0.55), head - 0.085, at(1), head - 0.045);
        const tube = ngon(8, 0.1, 0, z, y);
        m.sweep("coupler", "x", tube, X(0.0), tube, head - 0.07);
        const box: Pt[] = [[z - 0.13, y - 0.13], [z + 0.13, y - 0.13], [z + 0.13, y + 0.12], [z - 0.13, y + 0.12]];
        m.sweep("underframe", "x", box, X(0.24), box, X(-0.13));
      });
  });
  m.scope("coupling", () => {
    const x = xTip + 0.06;
    block(m, "black", X(0.16), X(0.02), 0.95, 1.15, -0.12, 0.12);
    block(m, "coupler", X(0.03), xTip + buf - 0.16, 0.98, 1.08, -0.045, 0.045);
    m.rod("coupler", [xTip + 0.2, 1.08, 0], [xTip + 0.27, 1.17, 0], 0.04, 6);
    for (const z of [-0.06, 0.06]) m.rod("coupler", [xTip + 0.17, 1.03, z], [x, 0.7, z * 1.2], 0.016, 4);
    m.rod("coupler", [x, 0.72, -0.1], [x, 0.72, 0.1], 0.03, 5);
    for (const z of [-0.05, 0.05]) m.rod("coupler", [x, 0.72, z], [x - 0.02, 0.5, z * 0.6], 0.016, 4);
    m.rod("coupler", [x - 0.02, 0.5, -0.06], [x - 0.02, 0.5, 0.06], 0.024, 5);
  });
  m.scope("hoses", () => {
    // a yellow-tapped and a red-tapped pair, swinging out and back to the holders on the plough
    for (const [z, out, tap] of [[0.63, 1, "apronYellow"], [0.47, 1, "hoseRed"], [-0.47, -1, "hoseRed"], [-0.63, -1, "apronYellow"]] as Array<[number, number, string]>) {
      const pts: Vec3[] = [[X(0.14), 0.92, z], [X(-0.02), 0.86, z], [X(-0.12), 0.7, z + out * 0.02], [X(-0.1), 0.45, z + out * 0.02], [X(0.02), 0.31, z - out * 0.05]];
      m.rod(tap, pts[0]!, pts[1]!, 0.032, 5);
      m.rod(tap, [X(0.02), 0.89, z], [X(-0.03), 1.02, z - out * 0.06], 0.014, 3);
      for (let i = 1; i + 1 < pts.length; i++) m.rod("rubber", pts[i]!, pts[i + 1]!, 0.026, 5);
      m.rod(tap, [X(0.0), 0.33, z - out * 0.04], [X(0.06), 0.28, z - out * 0.07], 0.034, 5);
    }
    if (o.jumper) {
      const pts: Vec3[] = [[1.1, 1.0], [1.2, 0.92], [1.21, 0.62], [1.19, 0.4], [1.14, 0.33], [1.09, 0.4], [1.07, 0.7], [1.1, 0.96]].map(([z, y]): Vec3 => [X(-0.03 + 0.05 * Math.abs(y! - 0.66)), y!, -z!]);
      for (let i = 0; i + 1 < pts.length; i++) m.rod("rubber", pts[i]!, pts[i + 1]!, 0.021, 4);
      m.rod("coupler", [X(0.1), 0.99, -1.1], [X(-0.06), 0.99, -1.1], 0.05, 6);
    }
  });
  m.scope("step bars", () => {
    for (const s of [-1, 1]) {
      const x = X(-0.05);
      const pts: Vec3[] = [[X(0.1), 0.98, s * 0.99], [x, 0.76, s * 0.96], [x, 0.75, s * 0.52], [X(0.14), 0.93, s * 0.49]];
      for (let i = 0; i + 1 < pts.length; i++) m.rod("frame", pts[i]!, pts[i + 1]!, 0.014, 4);
    }
  });
}
