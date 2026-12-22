// The Bristol Lodekka's own body (docs/models/world-buses-detail.md): the rear-platform
// LD with Eastern Coach Works' 8.23 m body, drawn from assets/bristol-lodekka/. A full
// upper deck stands forward over a half cab and a bonnet with an open recess beside it;
// the tail is a curved face (busFace.ts) whose lower corner is cut away over the platform.
//
// u is metres from the nose (the front panel), x = c.x(u). The game boards on the right
// (+z), the real bus on its left, so everything is mirrored: the platform and the open
// recess are on the right, the driver's cab on the left. On the front faces lat = -z,
// on the tail lat = +z.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { NOSE_HOLE, type CabNose, type Pt } from "./cabNose.ts";
import { halfWidth } from "./busBody.ts";
import { drawFaceOn, type BusFace } from "./busFace.ts";
import { AXLE_FACTOR, sidePoint, sideSlab } from "./busKit.ts";
import { arc, block, plate } from "./vehicleParts.ts";
import type { CityCtx } from "./cityBuses.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";

/** Where things stand along the bus, metres from the nose. */
export const LODEKKA = {
  /** The front axle, and the bulkhead behind the bonnet and the cab. */
  axle: 0.76, bulkhead: 1.5,
  /** The upper deck's front and its underside; the cab's front. */
  deck: 0.2, from: 2.2, cab: 0.32,
  /** The platform's front edge, floor and head, and the column of the tail's corner (cabNose.ts u) it is open from. */
  platform: 6.86, floor: 0.37, head: 1.99, post: 1.2,
} as const;

// ---------------------------------------------------------------------------
// outlines

/** A convex polygon moved `d` outward along its edges' normals. */
export function grown(pts: readonly Pt[], d: number): Pt[] {
  const n = pts.length;
  const turn = Math.sign(pts.reduce((s, [x, y], i) => s + x * pts[(i + 1) % n]![1] - pts[(i + 1) % n]![0] * y, 0));
  const edge = (i: number): [number, number, number] => {
    const [a, b] = [pts[i]!, pts[(i + 1) % n]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, ny] = [(turn * (b[1] - a[1])) / l, (-turn * (b[0] - a[0])) / l];
    return [nx, ny, nx * a[0] + ny * a[1] + d];
  };
  return pts.map((_, i): Pt => {
    const [a, b, c] = edge((i + n - 1) % n);
    const [e, f, g] = edge(i);
    const det = a * f - b * e;
    return [(c * f - b * g) / det, (a * g - c * e) / det];
  });
}

/** A convex polygon with its corners rounded by about `r`, `k` pieces a corner. */
export function rounded(pts: readonly Pt[], r: number, k = 3): Pt[] {
  const n = pts.length;
  return pts.flatMap((p, i) => {
    const [a, b] = [pts[(i + n - 1) % n]!, pts[(i + 1) % n]!];
    const cut = (q: Pt): Pt => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const t = Math.min(r / l, 0.48);
      return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    };
    const [s, e] = [cut(a), cut(b)];
    return Array.from({ length: k + 1 }, (_, j): Pt => {
      const t = j / k;
      const [u, v, w] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
      return [u * s[0] + v * p[0] + w * e[0], u * s[1] + v * p[1] + w * e[1]];
    });
  });
}

/** A one-sided flat polygon (convex, a fan) facing `n`. */
export function flat(m: MeshBuilder, mat: string, pts: readonly Vec3[], n: Vec3): void {
  const tris: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) tris.push(pts[0]!, pts[i]!, pts[i + 1]!);
  m.facets(mat, tris, n);
}

/** A convex polygon [a, b] cut to lo <= axis k <= hi. */
function between(poly: readonly Pt[], k: 0 | 1, lo: number, hi: number): Pt[] {
  let out = [...poly];
  for (const [h, up] of [[lo, 1], [hi, -1]] as const) {
    const src = out;
    out = [];
    src.forEach((a, i) => {
      const b = src[(i + 1) % src.length]!;
      const [da, db] = [(a[k] - h) * up, (b[k] - h) * up];
      if (da >= 0) out.push(a);
      if (da * db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    });
  }
  return out;
}

/** A face's own grid (cabNose.ts): its columns over the face and the corners, and a point on it as the skin is drawn, `out` off it. */
function skinOf(n: CabNose): { us: number[]; at: (u: number, y: number, out: number) => Vec3 } {
  const [cf, cc] = n.s.cols!;
  const half = [...Array.from({ length: cf + 1 }, (_, i) => i / cf), ...Array.from({ length: cc }, (_, i) => 1 + (i + 1) / cc)];
  const us = [...half.slice(1).map((u) => -u).reverse(), ...half];
  const rows = n.s.rows;
  const cell = (list: readonly number[], v: number): number => Math.max(0, Math.min(list.length - 2, list.findIndex((w) => w > v) - 1));
  return { us, at: (u, y, out) => {
    const [i, j] = [cell(us, u), cell(rows, y)];
    const [a, b, c, d] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([p, q]) => n.at(us[p!]!, rows[q!]!).p) as [Vec3, Vec3, Vec3, Vec3];
    const [t, v] = [(u - us[i]!) / (us[i + 1]! - us[i]!), (y - rows[j]!) / (rows[j + 1]! - rows[j]!)];
    const nn = n.normal(u, y);
    return [0, 1, 2].map((k) => (a[k]! * (1 - t) + b[k]! * t) * (1 - v) + (d[k]! * (1 - t) + c[k]! * t) * v + nn[k]! * out) as Vec3;
  } };
}

/**
 * A convex outline [lat, y] laid on a face's skin, `proud` off it (with `edge`, walled down to the skin): cut along
 * the skin's own grid and mapped as the grid's cells are, so it follows the skin exactly at the cost of a few
 * triangles. Paint cut into the skin itself (masks, panes) would refine every row of the face; the round windows
 * here are too many for that.
 */
export function laid(m: MeshBuilder, n: CabNose, mat: string, pts: readonly Pt[], proud: number, edge = false): void {
  const { us, at } = skinOf(n);
  const rows = n.s.rows;
  const poly = pts.map(([lat, y]): Pt => [n.uAt(lat, y), y]);
  for (let i = 0; i + 1 < us.length; i++) {
    const col = between(poly, 0, us[i]!, us[i + 1]!);
    if (col.length < 3) continue;
    for (let j = 0; j + 1 < rows.length; j++) {
      const cell = between(col, 1, rows[j]!, rows[j + 1]!);
      if (cell.length >= 3) flat(m, mat, cell.map(([u, y]) => at(u, y, proud)), n.normal((us[i]! + us[i + 1]!) / 2, (rows[j]! + rows[j + 1]!) / 2));
    }
  }
  if (!edge) return;
  // the outline with a corner wherever it crosses the grid
  const ring = poly.flatMap((p, i) => {
    const q = poly[(i + 1) % poly.length]!;
    const ts = [...us.map((u) => (u - p[0]) / (q[0] - p[0])), ...rows.map((y) => (y - p[1]) / (q[1] - p[1]))].filter((t) => t > 1e-3 && t < 1 - 1e-3).sort((a, b) => a - b);
    return [p, ...ts.map((t): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])];
  });
  walls(m, mat, ring, proud, ([u, y], out) => at(u, y, out));
}

/** The walls of an outline standing off a surface, down past its skin: `at(point, out)` the point `out` off it. */
export function walls(m: MeshBuilder, mat: string, pts: readonly Pt[], proud: number, at: (p: Pt, out: number) => Vec3): void {
  const mid: Pt = [pts.reduce((t, p) => t + p[0], 0) / pts.length, pts.reduce((t, p) => t + p[1], 0) / pts.length];
  const c = at(mid, 0);
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length]!;
    const [a, b, e] = [at(p, proud), at(q, proud), at(q, -0.004)];
    const out = [0, 1, 2].map((k) => (a[k]! + b[k]!) / 2 - c[k]!) as Vec3;
    flat(m, mat, [a, b, e, at(p, -0.004)], out);
  });
}

export const box = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];

/** A round-cornered pane in its rim on a face. */
export function framed(m: MeshBuilder, n: CabNose, pts: readonly Pt[], r: number, mat = "glass", rim = 0.03, rimMat = "trim"): void {
  laid(m, n, rimMat, rounded(grown(pts, rim), r + rim * 0.6), 0.004, true);
  laid(m, n, mat, rounded(pts, r), 0.008, true);
}

/** Lettering on a face, about `lat`: thin strokes standing off the blind, closed behind so that none shows its inside from the side. */
export function lettered(m: MeshBuilder, n: CabNose, text: string, lat: number, y: number, h: number, mat = "blind"): void {
  const [w, gap] = [h * 0.58, h * 0.18];
  const { at } = skinOf(n);
  const pts = strokeText(text, lat - strokeWidth(text, w, gap) / 2, y, h, w, gap).map(([l, q]) => at(n.uAt(l, q), q, 0.013));
  const nn = n.normal(n.uAt(lat, y + h / 2), y + h / 2);
  m.facets(mat, pts, nn);
  m.facets(mat, pts, [-nn[0], -nn[1], -nn[2]]);
}

// ---------------------------------------------------------------------------
// the front faces

/** The upper deck over the cab and the bonnet: two large panes in an almost flat face, the blind boxes, the cream band. */
const DECK: BusFace = {
  bands: [[2.2, 2.24, "body"], [2.24, 2.44, "cream"], [2.44, 3.95, "body"]],
  roof: "body",
  face: {
    dJoin: LODEKKA.bulkhead - LODEKKA.deck, dSide: 0.75,
    profile: [[2.2, 0.02], [2.44, 0], [3.1, 0.1], [3.86, 0.28], [3.95, 0.37], [4.02, 0.5], [4.07, 0.72], [4.09, 1.3]],
    corner: [[2.2, 0.2], [3.86, 0.2], [4.09, 0.3]],
    bulge: 0.07, cols: [4, 4, 1, 1],
    rows: [2.24, 2.44, 3.1, 3.86, 3.95, 4.02, 4.07], roofFrom: 3.95,
    panes: [],
    fittings: (m, n) => {
      for (const s of [-1, 1]) {
        framed(m, n, box(Math.min(s * 0.06, s * 1.03), Math.max(s * 0.06, s * 1.03), 3.17, 3.84), 0.15);
        // the window's top vent
        laid(m, n, "trim", box(s * 0.545 - 0.47, s * 0.545 + 0.47, 3.675, 3.697), 0.012);
      }
      framed(m, n, box(-0.6, 0.2, 2.63, 2.95), 0.05, "sign");
      framed(m, n, box(0.27, 0.59, 2.63, 2.95), 0.05, "sign");
      lettered(m, n, "STATION", -0.2, 2.73, 0.12);
      lettered(m, n, "8", 0.43, 2.69, 0.2);
    },
  },
};

const SCREEN: Pt[] = [[-0.51, 1.64], [0.02, 1.49], [0.47, 1.41], [0.47, 2.13], [-0.51, 2.13]];

/** The driver's cab, drawn about its own middle: the windscreen in its silver rim, its foot rising over the bonnet. */
const CAB: BusFace = {
  bands: [[1.1, 2.2, "body"]], roof: "body",
  face: {
    dJoin: LODEKKA.bulkhead - LODEKKA.cab, dSide: 0.2,
    profile: [[1.1, 0], [1.45, 0.01], [2.2, 0.11]],
    corner: [[1.1, 0.13], [2.2, 0.13]], bulge: 0.02, cols: [2, 3, 1, 1],
    rows: [1.45], roofFrom: 2.3,
    panes: [],
    fittings: (m, n) => framed(m, n, SCREEN, 0.15, "glass", 0.035, "frameSilver"),
    wipers: [[[0.0, 2.1], [0.26, 1.66]]],
  },
};
const CAB_Z = -0.64;
const CAB_HALF = 0.58;

/** The bonnet's cross-section, half width by height: upright below, a broad crown. */
const HOOD: Array<[number, number]> = [[0.89, 0.25], [0.95, 0.5], [0.96, 1.1], [0.95, 1.29], [0.9, 1.42], [0.78, 1.5], [0.56, 1.55], [0.28, 1.58], [0, 1.59]];
/** How far back the front panel goes below the hood, ahead of the steered wheels. */
const PANEL = 0.24;

/** The bowed front panel and the bonnet over the engine, back to the bulkhead. */
const BONNET: BusFace = {
  bands: [[0.25, 1.59, "body"]], roof: "body",
  face: {
    dJoin: LODEKKA.bulkhead + 0.02, dSide: 0.3,
    joinBack: [[0.25, PANEL], [1.1, PANEL], [1.115, LODEKKA.bulkhead + 0.02], [1.59, LODEKKA.bulkhead + 0.02]],
    profile: [[0.25, 0.05], [0.5, 0.005], [0.62, 0], [1.34, 0.04], [1.42, 0.08], [1.5, 0.17], [1.55, 0.36], [1.58, 0.8], [1.59, 1.52]],
    corner: [[0.25, 0.2], [1.27, 0.24], [1.59, 0.24]], cornerDepth: [[0.25, 0.15], [1.27, 0.2], [1.59, 0.2]],
    bulge: 0.05, cols: [3, 4, 1, 1],
    rows: [0.62, 1.34], roofFrom: 1.63, panes: [],
    fittings: (m, n) => bonnetFittings(m, n),
  },
};

const about = (lat: number, y: number, r: number): Pt[] => disc(r, r, 10).map(([a, b]): Pt => [lat + a, y + b]);
export const disc = (rx: number, ry: number, k: number): Pt[] => Array.from({ length: k }, (_, i): Pt => [rx * Math.cos((2 * Math.PI * i) / k), ry * Math.sin((2 * Math.PI * i) / k)]);
export const rect = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

function bonnetFittings(m: MeshBuilder, n: CabNose): void {
  // the tall grille: a broad silver frame, upright bars over the dark
  m.scope("grille", () => {
    framed(m, n, box(-0.415, 0.415, 0.625, 1.34), 0.1, "grille", 0.055, "frameSilver");
    for (let i = 0; i < 11; i++) {
      const [l, e] = [-0.3805 + i * 0.0735, i % 10 ? 0 : 0.03];
      // the panel is straight in height between these rows: each bar one upright slat
      const nn = n.normal(n.uAt(l + 0.013, 1), 1);
      m.slab("frameSilver", box(l, l + 0.026, 0.64 + e, 1.325 - e).map(([a, y]) => skinOf(n).at(n.uAt(a, y), y, 0.014)), [nn[0] * -0.02, nn[1] * -0.02, nn[2] * -0.02]);
    }
  });
  // the towing slot and the two holes at the panel's foot
  laid(m, n, "grille", box(-0.42, -0.2, 0.36, 0.46), 0.005);
  for (const s of [-1, 1]) laid(m, n, "grille", about(s * 0.6, 0.575, 0.065), 0.005);
  for (const s of [-1, 1]) {
    m.scope("head lamp", () => {
      n.plate("frameSilver", s * 0.715, 0.87, disc(0.135, 0.135, 12), 0.035, 0.09);
      n.plate("lampHead", s * 0.715, 0.87, disc(0.108, 0.108, 12), 0.047, 0.01);
    });
    n.plate("lampAmber", s * 0.79, 1.2, disc(0.04, 0.04, 8), 0.035, 0.07);
  }
  // the maker's oval on the grille's top bar, the name plate on its foot, the number plate on the driver's side
  n.plate("wing", 0, 1.375, disc(0.1, 0.034, 10), 0.02, 0.05);
  n.plate("wing", 0, 0.592, rect(0.3, 0.075), 0.015, 0.05);
  n.plate("frameSilver", 0, 0.592, rect(0.22, 0.03), 0.02, 0.01);
  n.plate("wing", 0.27, 0.41, rect(0.52, 0.12), 0.014, 0.05);
  for (let i = 0; i < 7; i++) if (i !== 3) n.plate("blind", 0.06 + i * 0.07, 0.41, rect(0.04, 0.075), 0.02, 0.01, { lat: 0.27, y: 0.41 });
  // the ribs across the bonnet's top each side of the radiator cap
  const top = (lat: number, d: number): Vec3 => {
    let [lo, hi] = [1.3, 1.59];
    for (let k = 0; k < 24; k++) {
      const y = (lo + hi) / 2;
      if (Math.abs(n.at(n.uAt(lat, y), y).lat) < Math.abs(lat) - 1e-4 || n.at(n.uAt(lat, y), y).d > d) hi = y;
      else lo = y;
    }
    return [n.s.xTip - d, lo, -lat];
  };
  m.scope("ribs", () => {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const d = 0.25 + i * 0.075;
      const pts = [top(s * 0.13, d), top(s * 0.42, d), top(s * 0.42, d + 0.035), top(s * 0.13, d + 0.035)];
      m.slab("frameSilver", pts.map(([x, y, z]): Vec3 => [x, y + 0.018, z]), [0, -0.04, 0]);
    }
  });
  const [cx, cy] = top(0, 0.24);
  m.scope("radiator cap", () => m.rod("wing", [cx, cy - 0.03, 0], [cx, cy + 0.055, 0], 0.05, 10));
}

// ---------------------------------------------------------------------------
// the tail

const TAIL_HOLE = [LODEKKA.floor, LODEKKA.head] as const;

/** The rounded tail: the emergency window, the panel and window below it, the lower right corner open over the platform. */
export const LODEKKA_TAIL: BusFace = {
  bands: [[0.3, 2.04, "body"], [2.04, 2.44, "cream"], [2.44, 3.86, "body"]],
  roof: "body",
  face: {
    dJoin: 8.23 - LODEKKA.platform, dSide: 0.62,
    profile: [[0.3, 0.02], [0.6, 0], [1.99, 0.03], [2.44, 0.07], [3.0, 0.14], [3.4, 0.23], [3.65, 0.33], [3.86, 0.47], [3.96, 0.6], [4.03, 0.76], [4.07, 0.96], [4.09, 1.37]],
    corner: [[0.3, 0.38], [2.44, 0.38], [4.09, 0.45]], cornerDepth: [[0.3, 0.38], [3.2, 0.38], [3.86, 0.24], [4.09, 0.0]],
    bulge: 0.04, cols: [2, 5, 1, 1],
    rows: [0.37, 0.6, 1.99, 2.04, 2.44, 3.0, 3.4, 3.65, 3.86, 3.96, 4.03, 4.07], roofFrom: 3.86,
    panes: [],
    layers: [{ mat: NOSE_HOLE, name: "platform", where: { y: TAIL_HOLE }, inside: (q) => q.u > LODEKKA.post - 1e-6 && q.y > TAIL_HOLE[0] && q.y < TAIL_HOLE[1] }],
    fittings: (m, n) => {
      framed(m, n, box(-0.8, 0.8, 3.05, 3.73), 0.12);
      framed(m, n, box(-0.63, 0.75, 1.16, 1.9), 0.11);
      framed(m, n, box(-0.47, 0.47, 2.58, 2.82), 0.03, "sign");
      lettered(m, n, "8", 0, 2.63, 0.14);
      platform(m, n);
    },
  },
};

/** The open platform behind the tail's cut corner: its floor, ceiling, walls, the stairs, the poles, and the tail's lamps and plate. */
function platform(m: MeshBuilder, n: CabNose): void {
  const tail = -n.s.xTip;
  const [y0, y1] = TAIL_HOLE;
  const zi = -0.35;
  const xr = tail + 0.1;
  const xf = tail + n.s.dJoin;
  const lat = Math.abs(n.at(LODEKKA.post, y0).lat);
  // the opening's edge round the corner, from the post forward to the shell
  const rim = (y: number): Vec3[] => {
    const ua = LODEKKA.post;
    return [ua, ...[1.4, 1.6, 1.8, 2, 3, 4].filter((u) => u > ua + 0.03)].map((u) => n.at(u, y).p);
  };
  // each 4 mm beyond the opening's edge, behind the skin
  const slab = (y: number): Vec3[] => [...rim(y), [xf, y, zi], [xr, y, zi], [xr, y, lat]];
  const at = (y: number) => (p: Vec3): Vec3 => [p[0], y, p[2]];
  m.scope("platform", () => {
    flat(m, "tread", slab(y0).map(at(y0 - 0.001)), [0, 1, 0]);
    flat(m, "cream", slab(y1).map(at(y1 + 0.001)), [0, -1, 0]);
    flat(m, "body", [[xr, y0 - 0.004, zi], [xr, y0 - 0.004, lat], [xr, y1 + 0.004, lat], [xr, y1 + 0.004, zi]], [1, 0, 0]);
    flat(m, "body", [[xr, y0 - 0.004, zi], [xf, y0 - 0.004, zi], [xf, y1 + 0.004, zi], [xr, y1 + 0.004, zi]], [0, 0, 1]);
    // the post: the tail skin's edge turned in to the back wall
    const ys = [y0, 0.6, y1];
    for (let i = 0; i + 1 < ys.length; i++) {
      // from just inside the skin's edge, on the skin
      const edge = (y: number): Vec3 => {
        const [p, q] = [n.at(1, y).p, n.at(LODEKKA.post, y).p];
        return p.map((v, k) => v + (q[k]! - v) * 0.96) as Vec3;
      };
      flat(m, "body", [edge(ys[i]!), [xr, ys[i]!, lat], [xr, ys[i + 1]!, lat], edge(ys[i + 1]!)], [0, 0, 1]);
    }
    // the front wall on the shell's end, its way through to the lower saloon dark
    block(m, "cream", xf - 0.02, xf - 0.004, y0, y1, 0.62, 1.16);
    block(m, "glassDark", xf - 0.03, xf - 0.004, y0, y1 - 0.06, zi, 0.62);
  });
  m.scope("stairs", () => {
    for (let i = 0; i < 4; i++) {
      const z = 0.5 - i * 0.2;
      const y = y0 + 0.24 * (i + 1);
      block(m, "frameSilver", xr + 0.01, xr + 0.66, y0, y, Math.max(z - 0.2, zi + 0.002), z);
      const [z0, z1] = [Math.max(z - 0.19, zi + 0.01), z - 0.015];
      flat(m, "tread", [[xr + 0.02, y + 0.004, z0], [xr + 0.65, y + 0.004, z0], [xr + 0.65, y + 0.004, z1], [xr + 0.02, y + 0.004, z1]], [0, 1, 0]);
    }
    // the stair's side panel up to the ceiling
    block(m, "cream", xr + 0.67, xr + 0.7, y0, y1, zi + 0.002, 0.3);
  });
  m.scope("poles", () => {
    m.rod("chrome", [xr + 0.685, y0, 0.42], [xr + 0.685, y1, 0.42], 0.02, 8);
    m.rod("chrome", [xf - 0.62, y0, 1.12], [xf - 0.62, y1, 1.12], 0.02, 8);
    m.rod("chrome", [tail + 0.09, 0.95, lat + 0.05], [tail + 0.09, 1.8, lat + 0.05], 0.016, 6);
  });
  // the step's bright edge round the corner
  m.scope("step edge", () => {
    const [lo, hi] = [rim(0.32), rim(y0 + 0.012)];
    for (let i = 0; i + 1 < lo.length; i++) {
      const [a, b, c, d] = [lo[i]!, lo[i + 1]!, hi[i + 1]!, hi[i]!];
      const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
      const l = Math.hypot(dx, dz);
      const [ox, oz] = [(-dz / l) * 0.012, (dx / l) * 0.012];
      const out = (p: Vec3): Vec3 => [p[0] + ox, p[1], p[2] + oz];
      m.slab("frameSilver", [out(a), out(b), out(c), out(d)], [-ox * 2.5, 0, -oz * 2.5]);
    }
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      n.plate("wing", s * 0.8, 0.62, rect(0.09, 0.26), 0.012, 0.05);
      n.plate("lampRed", s * 0.8, 0.66, rect(0.06, 0.13), 0.022, 0.012);
      n.plate("lampAmber", s * 0.8, 0.545, rect(0.06, 0.06), 0.022, 0.012);
    }
  });
  m.scope("number plate", () => {
    n.plate("wing", 0.12, 0.62, rect(0.52, 0.13), 0.012, 0.05);
    for (let i = 0; i < 7; i++) if (i !== 3) n.plate("blind", -0.09 + i * 0.07, 0.62, rect(0.04, 0.08), 0.018, 0.01, { lat: 0.12, y: 0.62 });
  });
}

// ---------------------------------------------------------------------------
// the fittings

/** A shaped, round-cornered side window on side `s`: its corners [u, y] within one piece of the section, in a rim 3 cm wide, a sliding vent's rail at height `vent`. */
export function shapedPane(c: CityCtx, s: number, pts: readonly Pt[], r: number, vent = 0): void {
  const us = pts.map(([u]) => c.x(u));
  const ys = pts.map(([, y]) => y);
  const [x0, x1] = [Math.min(...us), Math.max(...us)];
  c.d.lod.glass.push({ s, x: [x0, x1], y: [Math.min(...ys), Math.max(...ys)] });
  c.d.fit("shaped windows", (x0 + x1) / 2, () => {
    const lay = (mat: string, ring: readonly Pt[], proud: number) =>
      flat(c.m(), mat, ring.map(([u, y]) => sidePoint(c.frame, s, c.x(u), y, proud)), [0, 0, s]);
    const k = vent ? 2 : 3;
    lay("trim", rounded(grown(pts, 0.03), r + 0.018, k), 0.006);
    lay("glass", rounded(pts, r, k), 0.012);
    // the end windows reach round to the corners, where their edges show
    const at = ([u, y]: Pt, out: number): Vec3 => sidePoint(c.frame, s, c.x(u), y, out);
    if (!vent) {
      walls(c.m(), "trim", rounded(grown(pts, 0.03), r + 0.018), 0.006, at);
      walls(c.m(), "glass", rounded(pts, r), 0.012, at);
    }
    if (vent) lay("trim", box(Math.min(...pts.map(([u]) => u)), Math.max(...pts.map(([u]) => u)), vent, vent + 0.028), 0.018);
  });
}

/** A front mudguard on side `s`: a rounded band over the wheel, `a` by `b` inside, standing clear of the tyre at any lock. */
function mudguard(m: MeshBuilder, x: number, y: number, s: number): void {
  const [a, b] = [0.66, 0.6];
  // the band's cross-section: [z, how far out of the inside]
  const ring: Pt[] = [[0.93, 0], [0.93, 0.045], [1.17, 0.045], [1.22, 0.025], [1.235, -0.06], [1.21, -0.06]];
  const N = 11;
  const [t0, t1] = [-0.1, Math.PI + 0.3];
  const at = (i: number, [z, r]: Pt): Vec3 => {
    const t = t0 + ((t1 - t0) * i) / N;
    return [x + (a + r) * Math.cos(t), y + (b + r) * Math.sin(t), s * z];
  };
  const mid: Pt = [1.08, 0.01];
  for (let i = 0; i < N; i++) for (let j = 0; j < ring.length; j++) {
    const [p, q] = [ring[j]!, ring[(j + 1) % ring.length]!];
    const [A, B, C, D] = [at(i, p), at(i, q), at(i + 1, q), at(i + 1, p)];
    const o = at(i + 0.5, mid);
    const g = [0, 1, 2].map((k) => (A[k]! + B[k]! + C[k]! + D[k]!) / 4 - o[k]!) as Vec3;
    const e1 = [0, 1, 2].map((k) => C[k]! - A[k]!), e2 = [0, 1, 2].map((k) => D[k]! - B[k]!);
    let nn: Vec3 = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
    if (nn[0] * g[0] + nn[1] * g[1] + nn[2] * g[2] < 0) nn = [-nn[0], -nn[1], -nn[2]];
    m.facets("wing", [A, B, C, A, C, D], nn);
  }
  flat(m, "wing", ring.map((p) => at(0, p)), [0, -1, 0]);
  flat(m, "wing", ring.map((p) => at(N, p)), [0, -1, 0]);
}

/** What the kit does not draw: the half-cab front, the shaped windows, the roof's vents, the indicators and the mirrors. */
export const lodekkaExtras = (c: CityCtx, s: WorldBusSpec): void => {
  const { x, hw } = c;
  const L = x(0);
  const xb = x(LODEKKA.bulkhead);
  const xa = x(LODEKKA.axle);
  const ay = s.wheelRadius * AXLE_FACTOR;
  const from = LODEKKA.from;

  // the distant model: the deck, the cab's glass and the bonnet as boxes ahead of the bulkhead
  c.d.roofItem(xb, x(LODEKKA.deck + 0.12), -hw + 0.02, hw - 0.02, from, s.height - 0.02, "body");
  c.d.roofItem(x(0.65), x(LODEKKA.deck + 0.1), -1.0, 1.0, 3.18, 3.85, "glassDark");
  c.d.roofItem(xb - 0.02, x(LODEKKA.cab), -hw + 0.03, CAB_Z + CAB_HALF, 1.4, from, "glassDark");
  c.d.roofItem(xb - 0.04, L, -hw + 0.05, 0.95, 0.3, 1.45, "body");

  c.d.fit("upper deck front", xb + 0.4, () => {
    const half = c.frame.section.filter(([z, y]) => z >= 0 && y > from + 1e-6);
    drawFaceOn(c.m(), DECK, 1, x(LODEKKA.deck), [[halfWidth(c.frame.section, from), from], ...half]);
  });
  c.d.fit("driver's cab", xb + 0.4, () => {
    const m = c.m();
    m.moved(([px, py, pz]) => [px, py, pz + CAB_Z], () => drawFaceOn(m, CAB, 1, x(LODEKKA.cab), [[CAB_HALF, 1.1], [CAB_HALF, from]]));
    // its window on the recess, and the grab rail up its corner
    const zi = CAB_Z + CAB_HALF;
    const pane = (d: number): Pt[] => rounded(grown([[1.36, 1.72], [0.62, 1.66], [0.68, 2.08], [1.36, 2.08]], d), 0.08);
    flat(m, "trim", pane(0.025).map(([u, y]): Vec3 => [x(u), y, zi + 0.005]), [0, 0, 1]);
    flat(m, "glass", pane(0).map(([u, y]): Vec3 => [x(u), y, zi + 0.01]), [0, 0, 1]);
    for (const [mat, d, out] of [["trim", 0.025, 0.005], ["glass", 0, 0.01]] as const) walls(m, mat, pane(d), out, ([u, y], o) => [x(u), y, zi + o]);
    m.rod("frameSilver", [x(0.46), 1.72, zi + 0.05], [x(0.52), 2.1, zi + 0.05], 0.014, 6);
    // the side lamp under the windscreen's outer corner
    m.rod("chrome", [x(0.36), 1.32, -1.03], [x(0.3), 1.32, -1.03], 0.055, 10);
    m.rod("lampHead", [x(0.36), 1.32, -1.03], [x(0.292), 1.32, -1.03], 0.04, 10);
  });
  for (const w of [[[0.55, 1.2], [1.0, 1.2], [1.0, 2.05], [0.6, 2.05]], [[1.1, 1.2], [1.42, 1.2], [1.42, 2.05], [1.1, 2.05]]] as Pt[][]) shapedPane(c, -1, w, 0.11);
  c.d.fit("driver's window", x(1.26), () => {
    sideSlab(c.m(), "frameSilver", c.frame, -1, x(1.41), x(1.11), 1.72, 1.75, 0.03);
    sideSlab(c.m(), "frameSilver", c.frame, -1, x(1.275), x(1.245), 1.4, 1.72, 0.03);
  });

  c.d.fit("bonnet", xb + 0.6, () => {
    const m = c.m();
    drawFaceOn(m, BONNET, 1, L, HOOD);
    // the front panel's back and the hood's underside, over the engine between the wheels
    const xp = L - PANEL;
    const low = HOOD.filter(([, y]) => y <= 1.1 + 1e-6);
    flat(m, "under", [...low.map(([z, y]): Vec3 => [xp, y, z]), ...[...low].reverse().map(([z, y]): Vec3 => [xp, y, -z])], [-1, 0, 0]);
    flat(m, "under", [[xp, 1.1, -0.96], [xp, 1.1, 0.96], [xb - 0.02, 1.115, 0.96], [xb - 0.02, 1.115, -0.96]], [0, -1, 0]);
    block(m, "under", xb - 0.02, xp + 0.02, 0.4, 1.105, -0.42, 0.42);
  });
  c.d.fit("front wings", xb + 0.3, () => {
    const m = c.m();
    for (const sd of [-1, 1]) {
      mudguard(m, xa, ay, sd);
      // the body between the mudguard and the cab's or the bonnet's side, and the panel behind it
      // (beside the bonnet the mudguard's crown stays free, the body only fills behind it)
      const over = arc(0, 0, 1, sd > 0 ? 2.1 : 0.8, Math.PI - 0.2, sd > 0 ? 3 : 5).map(([p, q]): [number, number] => [xa + 0.69 * p, ay + 0.63 * q]);
      const [za, zb] = sd > 0 ? [0.94, hw - 0.002] : [-hw + 0.002, -0.94];
      const [lid0, lid1] = sd > 0 ? [over[0]![1] + 0.02, 1.2] : [1.16, 1.16];
      const lid = over.map(([p]): [number, number] => [p, lid0 + ((lid1 - lid0) * (over[0]![0] - p)) / (over[0]![0] - xb)]);
      plate(m, "body", lid, over, za, zb);
      const back = arc(0, 0, 1, Math.PI - 0.2, Math.PI + 0.28, 2).map(([p, q]): [number, number] => [xa + 0.69 * p, ay + 0.63 * q]);
      plate(m, sd > 0 ? "body" : "frameSilver", back, back.map(([, q]): [number, number] => [xb - 0.01, q]), za, zb);
      block(m, "body", xb - 0.01, over[over.length - 1]![0], over[over.length - 1]![1], lid[lid.length - 1]![1], za, zb);
    }
  });
  // behind the rear wheels: the arches are cut across the whole bus
  c.d.fit("rear axle housing", x(s.axles[1]!.at), () => block(c.m(), "under", x(s.axles[1]!.at + 0.61), x(s.axles[1]!.at - 0.61), 0.62, 1.09, -0.55, 0.55));
  // the lower saloon's front window over the bonnet, in the recess beside the cab
  c.d.fit("bulkhead window", c.nose, () => {
    const w: Pt[] = [[0.1, 1.64], [1.07, 1.64], [1.07, 2.12], [0.1, 2.12]];
    flat(c.m(), "trim", rounded(grown(w, 0.03), 0.12).map(([z, y]): Vec3 => [xb + 0.005, y, z]), [1, 0, 0]);
    flat(c.m(), "glass", rounded(w, 0.1).map(([z, y]): Vec3 => [xb + 0.01, y, z]), [1, 0, 0]);
  });

  // the upper deck's larger end windows, and the narrow one ahead of the platform
  for (const sd of [-1, 1]) {
    shapedPane(c, sd, [[0.63, 3.16], [1.44, 3.16], [1.44, 3.8], [0.77, 3.8]], 0.16);
    shapedPane(c, sd, [[6.37, 3.16], [7.66, 3.16], [7.64, 3.42], [7.4, 3.8], [6.37, 3.8]], 0.2);
    // the four bays between them, over both decks
    for (let i = 0; i < 4; i++) {
      const [a, b] = [1.55 + i * 1.2, 2.67 + i * 1.2];
      shapedPane(c, sd, box(a, b, 1.3, 1.98), 0.1, 1.78);
      shapedPane(c, sd, box(a, b, 3.16, 3.8), 0.1, 3.6);
    }
  }
  // the cab's roof rounding down into the cream band behind it
  c.d.fit("cab roof", x(1.6), () => {
    flat(c.m(), "body", ([[1.5, 2.03], [1.5, 2.245], [1.56, 2.235], [1.61, 2.2], [1.64, 2.13], [1.65, 2.03]] as Pt[]).map(([u, y]) => sidePoint(c.frame, -1, x(u), y, 0.004)), [0, 0, -1]);
  });
  shapedPane(c, 1, [[6.37, 1.3], [6.75, 1.3], [6.75, 1.98], [6.37, 1.98]], 0.09);

  // amber indicators on the band, the roof's vents
  c.d.fit("indicators", x(1.76), () => {
    for (const sd of [-1, 1]) c.m().slab("lampAmber", disc(0.045, 0.12, 10).map(([a, b]) => sidePoint(c.frame, sd, x(1.76) + a, 2.32 + b, 0.035)), [0, 0, -sd * 0.05]);
  });
  for (const u of [2.7, 4.5, 6.3]) c.d.fit("roof vents", x(u), () => {
    for (const sd of [-1, 1]) {
      const y = s.height - 0.05;
      const pts: Array<[number, number]> = [[x(u) - 0.16, y], [x(u) + 0.16, y], [x(u) + 0.12, y + 0.1], [x(u) - 0.16, y + 0.05]];
      c.m().sweep("body", "z", pts, sd * 0.62 - 0.11, pts, sd * 0.62 + 0.11);
    }
  });
  // the mouldings under the upper windows and above the skirt
  c.d.fit("mouldings", x(4), () => {
    for (const sd of [-1, 1]) sideSlab(c.m(), "body", c.frame, sd, x(sd > 0 ? 6.8 : 7.55), xb, 1.17, 1.19, 0.01);
    for (const sd of [-1, 1]) sideSlab(c.m(), "body", c.frame, sd, x(7.55), x(0.75), 3.04, 3.065, 0.012);
  });
  // the louvred flap low in the left rear corner
  c.d.fit("rear flap", x(7.2), () => {
    const lay = (mat: string, ring: readonly Pt[], proud: number) => flat(c.m(), mat, ring.map(([u, y]) => sidePoint(c.frame, -1, x(u), y, proud)), [0, 0, -1]);
    for (const [u0, u1, y0, y1] of [[6.7, 7.5, 1.05, 1.062], [6.7, 6.712, 0.36, 1.05], [7.488, 7.5, 0.36, 1.05]] as const) lay("frame", box(u0, u1, y0, y1), 0.004);
    for (let i = 0; i < 7; i++) for (const u of [7.02, 7.24]) lay("frame", box(u, u + 0.18, 0.45 + i * 0.065, 0.475 + i * 0.065), 0.004);
  });
  // round mirrors on stalks: the driver's from the cab's side, the other from the deck's corner
  c.d.fit("mirrors", x(0.6), () => {
    const m = c.m();
    for (const [sd, y0, yh] of [[-1, 1.86, 1.78], [1, 2.3, 2.02]] as const) {
      const z = sd * 1.25;
      m.rod("frame", [x(0.62), y0, sd * (hw - 0.05)], [x(0.36), yh, z], 0.013, 4);
      m.rod("frame", [x(0.385), yh, z], [x(0.34), yh, z], 0.09, 8);
      m.rod("glass", [x(0.4), yh, z], [x(0.38), yh, z], 0.075, 8);
    }
  });
};
