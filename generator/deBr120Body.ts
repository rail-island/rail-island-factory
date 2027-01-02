// The body of the DB class 120 (deBr120.ts) on its skin (deBr120Skin.ts): the face with its two windscreens in one light
// frame, the lamps in round bezels standing off the paint, the emblem, the number and the fittings; the walls with the
// cab windows, the doors between their long handrails and the fillers' round covers; the chamfer with its filters, louvre
// and smooth panels. The two cabs are the same turned half round, and so is the chamfer: on each side a louvre and the two
// bays of filters stand toward the end on the left of somebody looking at it. Positions are measured on photographs
// through solved cameras (assets/db-120/SOURCES.md).
// Metres, +X forward, +Y up, +Z right. No `node:` imports.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { roundRect } from "./czElectricKit.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import { block, side } from "./vehicleParts.ts";
import {
  CHAMFER, HW, LOW, MID, WALL_TOP, WALL_TOP_CAB, drawFloor, drawSkin, facePoint, onFace, onWall, pipe, type P2,
} from "./deBr120Skin.ts";

/** The windscreens' common frame [half width, foot, head], the lamps' places and radii (glass, bezel). */
export const SCREEN = { half: 1.115, y: [2.632, 3.408] } as const;
export const TOP_LAMP = { y: 2.475, r: 0.08, ring: 0.126 } as const;
export const HEADLAMP = { lat: 0.875, y: 1.663, r: 0.09, ring: 0.138 } as const;
/** The cab window's corners [x, y], the door, its handrails. */
export const CAB_WINDOW: readonly P2[] = [[7.515, 2.672], [8.145, 2.672], [7.94, 3.25], [7.515, 3.25]];
export const DOOR = { x: [6.6, 7.26], y: [1.645, 3.235] } as const;
const RAILS = [6.555, 7.355];
/** The fillers' covers along the wall. */
const COVERS = [7.805, 2.66, -2.66, -7.805];
/** The chamfer's fields on the left side, front to rear; the right side is the same turned half round. */
export const CHAMFER_FIELDS: ReadonlyArray<{ kind: "filter" | "louvre" | "panel"; x: P2 }> = [
  { kind: "filter", x: [4.79, 6.02] }, { kind: "filter", x: [3.56, 4.79] }, { kind: "louvre", x: [2.34, 3.55] }, { kind: "panel", x: [-2.4, 2.33] },
  { kind: "filter", x: [-3.61, -2.41] }, { kind: "filter", x: [-4.82, -3.61] }, { kind: "filter", x: [-6.02, -4.82] },
];
const FIELD_Y: P2 = [3.272, 3.785];

export interface Look {
  /** The wall's paint by height below the kink. */
  low: ReadonlyArray<readonly [number, number, string]>;
  /** The light line along the grey band. */
  line?: string;
  /** What is painted on the face under the windscreens: the grey bib with the dipping edge, or two white bars. */
  front: "bib" | "bars";
  emblem: "keks" | "ag";
  number: string;
  /** The number on the wall: under the emblem, or as the long vehicle number in the band. */
  wallNumber: "under" | "band";
  /** The lateral places of the handles and of the signal holders under the windscreens. */
  bars: readonly number[];
  holders: readonly number[];
  /** The wipers as parked: along the foot of the panes, or upright at their outer edges. */
  wipers: "flat" | "upright";
}

/** The DB's DIN-like figures. */
const INK: LetterStyle = { width: 0.7, weight: 0.17, gap: 0.16 };

const triples = (t: ReadonlyArray<readonly [number, number]>): P2[][] => {
  const out: P2[][] = [];
  for (let i = 0; i + 2 < t.length; i += 3) out.push([[t[i]![0], t[i]![1]], [t[i + 1]![0], t[i + 1]![1]], [t[i + 2]![0], t[i + 2]![1]]]);
  return out;
};
/** A convex outline with rounded corners. */
function rounded(q: readonly P2[], r: number, n = 3): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < q.length; i++) {
    const p = q[i]!, a = q[(i + q.length - 1) % q.length]!, b = q[(i + 1) % q.length]!;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ra = Math.min(r, la / 2), rb = Math.min(r, lb / 2);
    const s: P2 = [p[0] + ((a[0] - p[0]) * ra) / la, p[1] + ((a[1] - p[1]) * ra) / la], t: P2 = [p[0] + ((b[0] - p[0]) * rb) / lb, p[1] + ((b[1] - p[1]) * rb) / lb];
    for (let k = 0; k <= n; k++) {
      const u = k / n, v = 1 - u;
      out.push([v * v * s[0] + 2 * u * v * p[0] + u * u * t[0], v * v * s[1] + 2 * u * v * p[1] + u * u * t[1]]);
    }
  }
  return out;
}
/** A convex counter-clockwise outline drawn in by g. */
function inset(q: readonly P2[], g: number): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < q.length; i++) {
    const a = q[(i + q.length - 1) % q.length]!, p = q[i]!, b = q[(i + 1) % q.length]!;
    const la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const n1: P2 = [-(p[1] - a[1]) / la, (p[0] - a[0]) / la], n2: P2 = [-(b[1] - p[1]) / lb, (b[0] - p[0]) / lb];
    const k = g / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
    out.push([p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k]);
  }
  return out;
}
const flipX = (q: readonly P2[]): P2[] => { const out: P2[] = []; for (let i = q.length - 1; i >= 0; i--) out.push([-q[i]![0], q[i]![1]]); return out; };
const box = (a: number, b: number, c: number, d: number): P2[] => [[a, c], [b, c], [b, d], [a, d]];
const soft = (a: number, b: number, c: number, d: number, r: number, n = 2): P2[] => roundRect(a, b, c, d, r, n).map(([u, v]): P2 => [u, v]);
/** The half of a side that lies at end e reads its x mirrored for e < 0. */
const at = (e: number, q: readonly P2[]): P2[] => (e > 0 ? q.map((p): P2 => [p[0], p[1]]) : flipX(q));

type Put = (mat: string, polys: ReadonlyArray<readonly P2[]>, d: number) => void;

/** The emblem's two letters, h high about the origin, as convex pieces: each bowl a ring of quads on a stem; `serif` adds the old emblem's slabs. */
function monogram(h: number, serif: boolean): P2[][] {
  const w = h * 0.23, thin = h * 0.15, gap = h * (serif ? 0.07 : 0.17), polys: P2[][] = [];
  const bowl = (x: number, y0: number, y1: number, reach: number, n: number): void => {
    const r = Math.min((y1 - y0) / 2, reach), cx = x + reach - r, cy = (y0 + y1) / 2, hy = (y1 - y0) / 2;
    const out: P2[] = [[x, y1]], inn: P2[] = [[x, y1 - thin]];
    for (let i = 0; i <= n; i++) {
      const th = Math.PI / 2 - (i * Math.PI) / n;
      out.push([cx + r * Math.cos(th), cy + hy * Math.sin(th)]);
      inn.push([cx + Math.max(0, r - w) * Math.cos(th), cy + (hy - thin) * Math.sin(th)]);
    }
    out.push([x, y0]);
    inn.push([x, y0 + thin]);
    for (let i = 0; i + 1 < out.length; i++) polys.push([out[i]!, inn[i]!, inn[i + 1]!, out[i + 1]!]);
  };
  const stem = (x: number): void => {
    polys.push(box(x, x + w, -h / 2, h / 2));
    if (serif) for (const y of [-h / 2, h / 2 - thin * 0.8]) polys.push(box(x - w * 0.45, x, y, y + thin * 0.8));
  };
  const dw = h * 0.74, bw = h * 0.66, pad = serif ? w * 0.45 : 0, x0 = -(dw + gap + bw) / 2, x1 = x0 + dw + gap + pad;
  stem(x0);
  bowl(x0 + w, -h / 2, h / 2, dw - w, 6);
  stem(x1);
  bowl(x1 + w, h * 0.02 - thin / 2, h / 2, bw - w - h * 0.04, 4);
  bowl(x1 + w, -h / 2, h * 0.02 + thin / 2, bw - w, 4);
  return polys;
}
/** The emblem h high about (u, v), k the direction the reader's right runs in: the old "Keks" (on a red field or bare) or the DB AG's. */
function emblem(put: Put, kind: "keks" | "ag", u: number, v: number, k: number, w: number, h: number, field: boolean): void {
  const on = (q: readonly P2[]): P2[] => (k > 0 ? q.map(([a, b]): P2 => [u + a, v + b]) : flipX(q).map(([a, b]): P2 => [u + a, v + b]));
  const plate = (g: number, r: number): P2[] => on(soft(-w / 2 + g, w / 2 - g, -h / 2 + g, h / 2 - g, r, 2));
  const word = (size: number, serif: boolean): P2[][] => monogram(size, serif).map((q) => on(q));
  if (kind === "keks") {
    if (field) put("body", [plate(0, h * 0.24)], 0.008);
    const g = field ? h * 0.135 : 0, ring = field ? h * 0.05 : h * 0.085;
    put("white", [plate(g, h * 0.17)], 0.012);
    put("body", [plate(g + ring, h * 0.11)], 0.016);
    put("white", word(h * (field ? 0.5 : 0.6), true), 0.02);
  } else {
    put("white", [plate(0, h * 0.14)], 0.006);
    put("body", [plate(h * 0.04, h * 0.12)], 0.01);
    put("white", [plate(h * 0.12, h * 0.06)], 0.014);
    put("body", word(h * 0.6, false), 0.018);
  }
}
function lettering(put: Put, mat: string, text: string, u: number, v: number, h: number, k: number, d = 0.006): void {
  put(mat, triples(letters(text, u - (k * wordWidth(text, h, INK)) / 2, v - h / 2, h, k < 0, INK)), d);
}

// --- the face -----------------------------------------------------------------------------

function face(m: MeshBuilder, e: number, look: Look): void {
  const put = (z: number): Put => (mat, polys, d) => onFace(m, e, z, mat, polys, d);
  const up = put(MID), low = put(LOW);
  const bar = (mat: string, z: number, pts: ReadonlyArray<readonly [number, number, number]>, r: number, n = 4): void => {
    pipe(m, mat, pts.map((p) => facePoint(e, z, p[0], p[1], p[2])), r, n);
  };
  m.scope("windscreens", () => {
    const { half: w, y: [y0, y1] } = SCREEN;
    up("screenRim", [soft(-w, w, y0, y1, 0.14, 4)], 0.012);
    for (const k of [-1, 1]) {
      const q: P2[] = [[0.027, y0 + 0.036], [w - 0.038, y0 + 0.036], [w - 0.038, y1 - 0.036], [0.027, y1 - 0.036]];
      // only the outer corners are round
      const pane = (g: number, r: number): P2[] => {
        const [a, b, c, d] = inset(q, g) as [P2, P2, P2, P2], o = rounded([a, b, c, d], r, 3);
        return k > 0 ? [a, ...o.slice(4, 12), d] : flipX([a, ...o.slice(4, 12), d]);
      };
      up("rubber", [pane(0, 0.11)], 0.016);
      up("glass", [pane(0.012, 0.1)], 0.02);
    }
  });
  m.scope("wipers", () => {
    for (const k of [-1, 1]) {
      const p = (u: number, y: number, d: number): [number, number, number] => [k * u, y, d];
      bar(look.wipers === "flat" ? "wiperLight" : "wiper", MID, [p(0.89, 2.58, 0), p(0.89, 2.59, 0.05)], 0.03, 6);
      if (look.wipers === "flat") {
        bar("wiperLight", MID, [p(0.9, 2.59, 0.05), p(0.56, 2.755, 0.045)], 0.014, 4);
        bar("wiper", MID, [p(0.8, 2.725, 0.036), p(0.12, 2.745, 0.036)], 0.011, 4);
      } else {
        bar("wiper", MID, [p(0.89, 2.59, 0.05), p(0.985, 2.95, 0.05)], 0.017, 4);
        bar("wiper", MID, [p(1.02, 2.72, 0.036), p(0.985, 3.31, 0.036)], 0.012, 4);
      }
    }
  });
  m.scope("handles", () => {
    for (const u of look.bars) {
      const a = Math.sign(u) * 0.555, b = Math.sign(u) * 0.935, mat = look.front === "bib" ? "bib" : "body";
      bar(mat, MID, [[a, 2.455, 0], [a, 2.455, 0.055], [b, 2.455, 0.055], [b, 2.455, 0]], 0.018);
    }
    // the hooks under the panes' feet
    for (const k of [-1, 1]) bar(look.front === "bib" ? "bib" : "body", MID, [[k * 0.59, 2.65, 0.0], [k * 0.58, 2.6, 0.05], [k * 0.52, 2.53, 0.045], [k * 0.52, 2.53, 0]], 0.009, 4);
    // the level one beside one headlight, the upright one beside the other
    bar("body", LOW, [[-1.245, 1.676, 0], [-1.235, 1.676, 0.07], [-1.03, 1.676, 0.07], [-1.03, 1.676, 0]], 0.018);
    if (look.front === "bars") bar("body", LOW, [[1.095, 1.84, 0], [1.095, 1.83, 0.06], [1.095, 1.48, 0.06], [1.095, 1.47, 0]], 0.018);
    bar("bodySeam", LOW, [[0.165, 1.42, 0], [0.165, 1.42, 0.03]], 0.02, 6);
  });
  m.scope("signal holders", () => {
    for (const u of look.holders) {
      const p = facePoint(e, MID, u, 2.445, 0), z = (d: number): number => p[2] + d;
      const x = (a: number, b: number): [number, number] => (e > 0 ? [p[0] + a, p[0] + b] : [p[0] - b, p[0] - a]);
      block(m, look.front === "bib" ? "bib" : "holder", ...x(-0.05, 0.07), 2.385, 2.505, z(-0.034), z(0.034));
      block(m, "rubber", ...x(0.06, 0.076), 2.42, 2.46, z(-0.02), z(0.02));
      block(m, "rubber", ...x(0.0, 0.05), 2.35, 2.38, z(-0.025), z(0.025));
    }
  });
  if (look.front === "bib") up("bib", [[[-1.1, 2.085], [0, 1.958], [0, 2.54], [-1.12, 2.54]], [[0, 1.958], [1.1, 2.085], [1.12, 2.54], [0, 2.54]]], 0.004);
  else up("white", [[-1.151, 1.988], [0.257, 1.988]].map(([a, b]) => (a! < 0 ? [[a!, b!], [-0.257, b!], [-0.258, 2.279], [-1.138, 2.279]] : [[a!, b!], [1.151, b!], [1.138, 2.279], [0.258, 2.279]]) as P2[]), 0.004);
  m.scope("emblem", () => (look.emblem === "keks" ? emblem(up, "keks", 0, 2.15, 1, 0.435, 0.285, true) : emblem(up, "ag", 0, 2.134, 1, 0.46, 0.296, true)));
  m.scope("number", () => lettering(low, "digits", look.number, 0.0, look.front === "bib" ? 1.656 : 1.65, 0.118, 1));
  m.scope("top lamp", () => lamp(m, e, MID, 0, TOP_LAMP.y, TOP_LAMP.r, TOP_LAMP.ring, false));
  for (const k of [-1, 1]) m.scope(k < 0 ? "headlight left" : "headlight right", () => lamp(m, e, LOW, k * HEADLAMP.lat, HEADLAMP.y, HEADLAMP.r, HEADLAMP.ring, true));
}

/** A lamp in its thick round bezel standing off the face; the head and the tail light share the lower lamps' glass. */
function lamp(m: MeshBuilder, e: number, z: number, lat: number, y: number, r: number, ring: number, tail: boolean): void {
  const F = 14, o = facePoint(e, z, lat, y, 0);
  // the face's own axes at the lamp's middle
  const a = facePoint(e, z, lat - 0.04, y, 0), b = facePoint(e, z, lat + 0.04, y, 0), c = facePoint(e, z, lat, y + 0.04, 0), d = facePoint(e, z, lat, y - 0.04, 0);
  const dir = (p: Vec3, q: Vec3): Vec3 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l, (q[2] - p[2]) / l]; };
  const u = dir(a, b), v = dir(d, c);
  let n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (n[0] * e < 0) n = [-n[0], -n[1], -n[2]];
  const P = (rad: number, i: number, h: number): Vec3 => {
    const q = (i / F) * 2 * Math.PI, s = rad * Math.cos(q), t = rad * Math.sin(q);
    return [o[0] + u[0] * s + v[0] * t + n[0] * h, o[1] + u[1] * s + v[1] * t + n[1] * h, o[2] + u[2] * s + v[2] * t + n[2] * h];
  };
  const H = 0.055;
  const band = (mat: string, r0: number, h0: number, r1: number, h1: number, out: number): void => {
    for (let i = 0; i < F; i++) {
      const q = ((i + 0.5) / F) * 2 * Math.PI, s = Math.cos(q) * out, t = Math.sin(q) * out, w = out ? 0.01 : 1;
      m.facets(mat, [P(r0, i, h0), P(r0, i + 1, h0), P(r1, i + 1, h1), P(r0, i, h0), P(r1, i + 1, h1), P(r1, i, h1)], [u[0] * s + v[0] * t + n[0] * w, u[1] * s + v[1] * t + n[1] * w, u[2] * s + v[2] * t + n[2] * w]);
    }
  };
  const disc = (mat: string, rad: number, h: number): void => {
    const pts: Vec3[] = [];
    for (let i = 1; i + 1 < F; i++) pts.push(P(rad, 0, h), P(rad, i, h), P(rad, i + 1, h));
    m.facets(mat, pts, n);
  };
  band("bezelShade", ring, -0.02, ring, H - 0.016, 1);
  band("bezel", ring, H - 0.016, r + 0.006, H, 0);
  band("bezelShade", r + 0.006, H, r, H - 0.03, -1);
  // the reflector's dim rim round the bright glass
  disc("lampRim", r, H - 0.03);
  disc("lampHead", r * 0.8, H - 0.028);
  if (tail) {
    const q = (x: number, t: number): Vec3 => [o[0] + u[0] * x + v[0] * t + n[0] * (H - 0.025), o[1] + u[1] * x + v[1] * t + n[1] * (H - 0.025), o[2] + u[2] * x + v[2] * t + n[2] * (H - 0.025)];
    m.facets("lampRed", [q(-0.05, -0.014), q(0.05, -0.014), q(0.05, 0.014), q(-0.05, -0.014), q(0.05, 0.014), q(-0.05, 0.014)], n);
  }
}

// --- the walls ------------------------------------------------------------------------------

function wall(m: MeshBuilder, s: number, look: Look): void {
  const up: Put = (mat, polys, d) => onWall(m, s, MID, mat, polys, d), low: Put = (mat, polys, d) => onWall(m, s, LOW, mat, polys, d);
  for (const e of [1, -1]) {
    m.scope(e > 0 ? "front cab window" : "rear cab window", () => {
      const put = (mat: string, g: number, r: number, d: number): void => up(mat, [at(e, rounded(inset(CAB_WINDOW, g), r, 2))], d);
      put("rubber", -0.012, 0.1, 0.004);
      put("sideRim", 0, 0.09, 0.008);
      put("rubber", 0.018, 0.08, 0.012);
      put("glass", 0.03, 0.07, 0.016);
    });
    m.scope(e > 0 ? "front door" : "rear door", () => door(m, s, e, look));
    m.scope(e > 0 ? "front drip rail" : "rear drip rail", () => {
      // over the door and the window, rising with the wall's top toward the corner
      const y = (x: number): number => WALL_TOP + ((WALL_TOP_CAB - WALL_TOP) * (x - 6.15)) / 2.1, z = s * (HW - 0.004);
      const q = (a: number, b: number): Vec3[] => [[e * a, y(a) - 0.008, z], [e * b, y(b) - 0.008, z], [e * b, y(b) + 0.009, z], [e * a, y(a) + 0.009, z]];
      m.slab("drip", q(6.32, 8.2), [0, 0, s * 0.034]);
    });
  }
  m.scope("covers", () => {
    for (const x of COVERS) {
      low("coverRim", [soft(x - 0.13, x + 0.13, 1.27, 1.53, 0.13, 3)], 0.005);
      low("cover", [soft(x - 0.112, x + 0.112, 1.288, 1.512, 0.112, 3)], 0.009);
      low("coverRim", [box(x - 0.02, x + 0.02, 1.33, 1.47), box(x + 0.02, x + 0.055, 1.44, 1.47)], 0.013);
    }
  });
  if (look.line) low(look.line, [box(-8.57, 8.57, 1.103, 1.117)], 0.004);
  else low("bodySeam", [box(-8.6, 8.6, 1.105, 1.113), box(-6.5, 6.5, 1.575, 1.583)], 0.004);
  m.scope("lettering", () => {
    if (look.emblem === "ag") emblem(up, "ag", 0, 2.208, s, 0.53, 0.4, false);
    else emblem(up, "keks", 0, 2.27, s, 0.44, 0.32, false);
    if (look.wallNumber === "under") lettering(low, "digits", look.number, 0, 1.76, 0.105, s);
    else lettering(low, "smallText", `91 80 6 ${look.number} D-DB`, -0.05, 1.42, 0.085, s);
    // the cab's number beside its door
    for (const e of [1, -1]) lettering(low, "digits", e > 0 ? "2" : "1", e * (look.emblem === "ag" ? 7.53 : 7.5), look.emblem === "ag" ? 1.42 : 1.72, 0.14, s);
    // the data panels as small rows: the brakes' at the "2" end on the right and turned on the left
    const rows: P2[][] = [], row = (x: number, w: number, y: number, h = 0.022): void => { rows.push(s > 0 ? box(x, x + w, y, y + h) : box(-x - w, -x, y, y + h)); };
    for (const y of [1.465, 1.422]) { row(4.9, 0.17, y); row(5.44, 0.07, y); row(5.74, 0.05, y); row(5.92, 0.08, y); }
    for (const y of [1.378, 1.334]) { row(5.44, 0.07, y); row(5.92, 0.08, y); }
    row(4.24, 0.46, 1.478, 0.008); row(4.24, 0.46, 1.408, 0.008); row(4.3, 0.34, 1.432, 0.03);
    row(-6.08, 0.28, 1.43); row(-5.45, 0.32, 1.455); row(-5.38, 0.2, 1.415); row(-5.45, 0.32, 1.375);
    for (const x of [1.61, 3.71, 5.89, 8.2, -4.28, -6.35, -8.15]) row(x - 0.03, 0.06, 1.03, 0.014);
    low("smallText", rows, 0.005);
    if (look.emblem === "ag") low("yellow", [s > 0 ? box(5.13, 5.2, 1.44, 1.487) : box(-5.2, -5.13, 1.44, 1.487)], 0.005);
  });
  m.scope("filters", () => chamfer(m, s));
}

function door(m: MeshBuilder, s: number, e: number, look: Look): void {
  const z = (d: number): number => s * (HW + d), { x: [d0, d1], y: [y0, y1] } = DOOR;
  const put = (zone: number, mat: string, polys: ReadonlyArray<readonly P2[]>, d: number): void => onWall(m, s, zone, mat, polys.map((q) => at(e, q)), d);
  const K = 1.945;
  // the leaf's joint, in the skin's two zones
  put(MID, "bodySeam", [box(d0, d0 + 0.012, K, y1), box(d1 - 0.012, d1, K, y1), box(d0 + 0.012, d1 - 0.012, y1 - 0.012, y1)], 0.004);
  put(LOW, "bodySeam", [box(d0, d0 + 0.012, y0, K), box(d1 - 0.012, d1, y0, K), box(d0 + 0.012, d1 - 0.012, y0, y0 + 0.012)], 0.004);
  const steel = look.emblem === "ag" ? "chrome" : "body";
  m.scope("handrails", () => {
    for (const x of RAILS) {
      pipe(m, steel, [[e * x, 1.24, z(-0.005)], [e * x, 1.24, z(0.06)], [e * x, 2.87, z(0.06)], [e * x, 2.87, z(-0.005)]], 0.014, 4);
    }
  });
  m.scope("handles", () => {
    put(MID, "chrome", [soft(d1 - 0.085, d1 - 0.035, 2.24, 2.46, 0.022, 2)], 0.008);
    pipe(m, "chrome", [[e * (d1 - 0.06), 2.42, z(0)], [e * (d1 - 0.06), 2.42, z(0.05)], [e * (d1 - 0.2), 2.43, z(0.05)]], 0.016, 4);
    // a second handle below on one door of each side, a small pull on the other
    if (e === s) {
      put(LOW, "chrome", [soft(d1 - 0.085, d1 - 0.035, 1.7, 1.9, 0.022, 2)], 0.008);
      pipe(m, "chrome", [[e * (d1 - 0.06), 1.85, z(0)], [e * (d1 - 0.06), 1.85, z(0.05)], [e * (d1 - 0.2), 1.86, z(0.05)]], 0.016, 4);
    } else {
      pipe(m, steel, [[e * (d0 + 0.22), 1.89, z(-0.005)], [e * (d0 + 0.22), 1.89, z(0.03)], [e * (d0 + 0.38), 1.89, z(0.03)], [e * (d0 + 0.38), 1.89, z(-0.005)]], 0.012, 4);
    }
  });
  m.scope("step", () => {
    put(LOW, "hollow", [box(6.69, 7.2, 1.24, 1.385)], 0.005);
    const w = side(s, HW - 0.01, HW + 0.085), v = e > 0 ? [6.58, 7.34] : [-7.34, -6.58];
    block(m, "stepEdge", v[0]!, v[1]!, 1.215, 1.238, w[0], w[1]);
  });
}

/** The chamfer: a light frame with the filters' bays, the louvre's crate and the smooth panel, under the roof's bolted edge. */
function chamfer(m: MeshBuilder, s: number): void {
  const put: Put = (mat, polys, d) => onWall(m, s, CHAMFER, mat, polys, d), turn = (q: P2[]): P2[] => (s < 0 ? q : flipX(q)), [y0, y1] = FIELD_Y;
  put("fieldFrame", [box(-6.09, 6.09, WALL_TOP + 0.004, 3.845)], 0.004);
  for (const f of CHAMFER_FIELDS) {
    const [a, b] = f.x;
    if (f.kind === "panel") {
      put("panel", [turn(box(a, b, WALL_TOP + 0.022, 3.83))], 0.008);
      put("panelSeam", [-0.8, 0.8].map((x) => box(x - 0.005, x + 0.005, WALL_TOP + 0.022, 3.83)), 0.012);
    } else if (f.kind === "filter") {
      const c = (a + b) / 2;
      put("filter", [turn(box(a + 0.022, b - 0.022, y0, y1))], 0.008);
      put("filterLine", [c - 0.006, c - 0.3, c + 0.3].map((x, i) => turn(box(x - (i ? 0.004 : 0), x + (i ? 0.004 : 0.012), y0, y1))), 0.012);
    } else {
      put("louvre", [turn(box(a + 0.012, b - 0.012, y0, y1))], 0.008);
      const bars: P2[][] = [], R = 8, C = 5;
      for (let i = 1; i < R; i++) { const y = y0 + ((y1 - y0) * i) / R; bars.push(turn(box(a + 0.012, b - 0.012, y - 0.011, y + 0.011))); }
      put("crate", bars, 0.018);
      const posts: P2[][] = [];
      for (let i = 1; i < C; i++) { const x = a + ((b - a) * i) / C; posts.push(turn(box(x - 0.011, x + 0.011, y0, y1))); }
      put("crate", posts, 0.013);
    }
  }
}

export function br120Body(m: MeshBuilder, look: Look): void {
  m.scope("skin", () => drawSkin(m, "body", look.low));
  m.scope("floor", () => drawFloor(m, "underframe"));
  for (const e of [1, -1]) m.scope(e > 0 ? "front face" : "rear face", () => face(m, e, look));
  for (const s of [1, -1]) m.scope(s > 0 ? "right wall" : "left wall", () => wall(m, s, look));
}
