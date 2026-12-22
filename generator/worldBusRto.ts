// The Skoda 706 RTO's curved ends (docs/models/world-buses-detail.md, busFace.ts), measured
// on the photographs of the intercity RTO in assets/skoda-706-rto/: the domed forehead over two
// curved panes, the colour band dipping in a V to the barrel grille between pale cheeks, the
// wrapping bumpers, the tail leaning forward from its swollen boot to a divided window.
// Heights are metres above the road, d metres back from the tip, lat metres off the centre line.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, Pt } from "./cabNose.ts";
import type { BusFace } from "./busFace.ts";

/** The side's paint edges, which both ends carry on: the solebar's top, the colour band, the chrome moulding over it. */
export const RTO_PAINT = { sole: 0.94, band: 1.46, belt: 1.73, trim: 1.76 } as const;

/** A closed outline as a ring of quads between it and itself moved `w` outward, on the skin. */
function ring(n: CabNose, mat: string, pts: readonly Pt[], w: number, proud: number): void {
  const out = pts.map((p, i): Pt => {
    const a = pts[(i + pts.length - 1) % pts.length]!, b = pts[(i + 1) % pts.length]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [p[0] + ((b[1] - a[1]) / l) * w, p[1] - ((b[0] - a[0]) / l) * w];
  });
  pts.forEach((p, i) => {
    const j = (i + 1) % pts.length;
    n.decal(mat, [p, out[i]!, out[j]!, p, out[j]!, pts[j]!], proud);
  });
}

/** A straight strip from a to b, `w` wide, laid on the skin in `k` pieces. */
function strip(n: CabNose, mat: string, a: Pt, b: Pt, w: number, k: number, proud: number): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ox, oy] = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
  const tris: Pt[] = [];
  for (let i = 0; i < k; i++) {
    const [s, t] = [i / k, (i + 1) / k];
    const p = (u: number, sg: number): Pt => [a[0] + (b[0] - a[0]) * u + sg * ox, a[1] + (b[1] - a[1]) * u + sg * oy];
    tris.push(p(s, -1), p(t, -1), p(t, 1), p(s, -1), p(t, 1), p(s, 1));
  }
  n.decal(mat, tris, proud);
}

/** A point of the skin at (u, y), `out` along its outward normal seen from above. */
function outAt(n: CabNose, u: number, y: number, out: number): Vec3 {
  const p = n.at(u, y).p, v = n.normal(u, y);
  const l = Math.hypot(v[0], v[2]) || 1;
  return [p[0] + (v[0] / l) * out, p[1], p[2] + (v[2] / l) * out];
}

const quad = (m: MeshBuilder, mat: string, q: readonly [Vec3, Vec3, Vec3, Vec3], normal: Vec3): void =>
  m.facets(mat, [q[0], q[1], q[2], q[0], q[2], q[3]], normal);

/** The stations of a bumper round an end (the nose's u: 0..1 the face, 1..2 the corner, 2..4 the side). */
const AROUND = (to: number): number[] => {
  const half = [0.7, 1, 1.25, 1.5, 1.75, 2, to];
  return [...half.map((u) => -u).reverse(), 0, ...half];
};

/** The rounded bumper over y0..y1, standing `out` off the skin all the way round, its ends closed and tapered; a chrome strip on each side of the plate. */
function bumper(m: MeshBuilder, n: CabNose, y0: number, y1: number, out: number, to: number): void {
  const us = AROUND(to);
  const ym = (y0 + y1) / 2;
  const h = y1 - y0;
  // the section from the bottom up: height and how far out; the strip is its fourth piece
  const prof: Pt[] = [[y0, -0.02], [y0 + 0.02 * h, 0.7 * out], [y0 + 0.28 * h, out], [ym - 0.03, out], [ym + 0.03, out], [y0 + 0.72 * h, out], [y0 + 0.98 * h, 0.7 * out], [y1, -0.02]];
  const up = [-2, -1.2, 0, 0, 0, 1.2, 2];
  const at = (u: number, k: number): Vec3 => {
    const end = Math.abs(u) > 2.001;
    const [y, o] = prof[k]!;
    const p = outAt(n, u, end ? ym + (y - ym) * 0.62 : y, end ? Math.min(o, 0.45 * out) : o);
    // round the sides it lies flat, 3 cm proud of the body's 2.5 m
    return [p[0], p[1], Math.max(-1.279, Math.min(1.279, p[2]))];
  };
  for (let i = 0; i + 1 < us.length; i++) {
    const [a, b] = [us[i]!, us[i + 1]!];
    const o = n.normal((a + b) / 2, ym);
    const [lo, hi] = [Math.min(Math.abs(a), Math.abs(b)), Math.max(Math.abs(a), Math.abs(b))];
    const striped = lo > 0.6 && hi < 2.001;
    for (let k = 0; k + 1 < prof.length; k++) quad(m, k === 3 && striped ? "chrome" : "bumper", [at(a, k), at(b, k), at(b, k + 1), at(a, k + 1)], [o[0], o[1] + up[k]!, o[2]]);
  }
  for (const sg of [-1, 1]) {
    const ring = prof.map((_, k) => at(sg * to, k));
    m.facets("bumper", ring.slice(1, -1).flatMap((p, k) => [ring[0]!, p, ring[k + 2]!]), [ring[0]![0] - n.at(0, ym).p[0], 0, 0]);
  }
}

/**
 * One of an end's two panes, counter-clockwise: from beside the centre post out round the corner,
 * its outer edge leaning in with the body, its outer corners far rounder than the inner ones.
 */
function halfPane(side: 1 | -1, inner: number, foot: number, head: number, y0: number, y1: number, r: number): Pt[] {
  const ri = 0.06;
  const outer = (y: number): number => foot + ((head - foot) * (y - y0)) / (y1 - y0);
  const pts: Pt[] = [];
  const corner = (cx: number, cy: number, rr: number, a0: number, k: number): void => {
    for (let j = 0; j <= k; j++) {
      const a = ((a0 + (90 * j) / k) * Math.PI) / 180;
      pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
    }
  };
  corner(inner + ri, y0 + ri, ri, 180, 2);
  corner(outer(y0 + r) - r, y0 + r, r, 270, 4);
  corner(outer(y1 - r) - r, y1 - r, r, 0, 4);
  corner(inner + ri, y1 - ri, ri, 90, 2);
  return side > 0 ? pts : pts.map(([x, y]): Pt => [-x, y]).reverse();
}

/** The barrel grille's outline: wide, all four sides bowed. */
function barrel(cy: number, hw: number, hh: number, k: number, p: number): Pt[] {
  return Array.from({ length: k }, (_, i): Pt => {
    const a = (2 * Math.PI * i) / k;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const q = (v: number): number => Math.sign(v) * Math.abs(v) ** (2 / p);
    return [hw * q(c), cy + hh * q(s)];
  });
}

const GRILLE = { y: 1.21, hw: 0.61, hh: 0.31, p: 3.6 };

/** The grille on the front's skin: its dark mouth, the bars across and down, the heavy chrome frame. */
function grille(m: MeshBuilder, n: CabNose): void {
  const { y, hw, hh, p } = GRILLE;
  const at = (v: number, a: number, b: number): number => b * Math.max(0, 1 - Math.abs(v / a) ** p) ** (1 / p);
  const xs = Array.from({ length: 11 }, (_, i) => hw * Math.sin(((i - 5) * Math.PI) / 10.6) / Math.sin((5 * Math.PI) / 10.6));
  const mouth: Pt[] = [];
  for (let i = 0; i + 1 < xs.length; i++) {
    const [a, b] = [xs[i]!, xs[i + 1]!];
    const [ha, hb] = [at(a, hw, hh), at(b, hw, hh)];
    const q: Pt[] = [[a, y - ha], [b, y - hb], [b, y], [a, y], [b, y + hb], [a, y + ha]];
    for (const [i0, i1, i2] of [[0, 1, 2], [0, 2, 3], [3, 2, 4], [3, 4, 5]] as const) mouth.push(q[i0]!, q[i1]!, q[i2]!);
  }
  m.scope("mouth", () => n.decal("grille", mouth, 0.006));
  m.scope("bars", () => {
    for (let i = 1; i <= 8; i++) {
      const v = -hh + (2 * hh * i) / 9;
      const w = at(v, hh, hw);
      strip(n, "chrome", [-w, y + v], [w, y + v], 0.022, 5, 0.01);
    }
    for (let i = 1; i <= 10; i++) {
      const v = -hw + (2 * hw * i) / 11;
      const h = at(v, hw, hh);
      // two faces meeting in a ridge, their feet on the mouth
      for (const s of [-1, 1]) for (const [a, b] of [[y - h, y], [y, y + h]] as const) {
        const f = (d: number, yy: number, out: number): Vec3 => outAt(n, n.uAt(v + d, yy), yy, out);
        quad(m, "chrome", [f(s * 0.009, a, 0.005), f(0, a, 0.015), f(0, b, 0.015), f(s * 0.009, b, 0.005)], n.normal(n.uAt(v, y), y));
      }
    }
  });
  m.scope("frame", () => ring(n, "chrome", barrel(y, hw, hh, 24, p), 0.055, 0.018));
}

const oval = (w: number, h: number, k = 10): Pt[] => Array.from({ length: k }, (_, i): Pt => [w * Math.cos((2 * Math.PI * i) / k), h * Math.sin((2 * Math.PI * i) / k)]);
const box = (w: number, h: number): Pt[] => [[-w, -h], [w, -h], [w, h], [-w, h]];

/** The solebar's colour carried on the end below the side's edge, falling away to `foot` within `w` of the corner. */
const solebar = (foot: number, w: number): NoseLayer => ({
  mat: "body", name: "solebar", where: { y: [foot, RTO_PAINT.sole] },
  inside: (q) => q.y >= foot && q.y < (q.side ? RTO_PAINT.sole : RTO_PAINT.sole - (RTO_PAINT.sole - foot) * Math.min(1, (q.hw - Math.abs(q.lat)) / w)),
});

const RUBBER = 0.03;

/** A convex outline as a pane standing off the skin: columns across it, each cut at the heights `ys` too, a black rubber `RUBBER` wide round it closed down into the skin. */
function sheet(m: MeshBuilder, n: CabNose, pts: readonly Pt[], ys: readonly number[], proud: number): void {
  const xs = [...pts].map(([x]) => x).sort((a, b) => a - b).filter((x, i, all) => i === 0 || i === all.length - 1 || x - all[i - 1]! > 0.004);
  const [x0, x1] = [xs[0]!, xs[xs.length - 1]!];
  const cols = [...new Set([x0, ...[0.2, 0.4, 0.55].map((t) => (Math.abs(x0) < Math.abs(x1) ? x0 + t * (x1 - x0) : x1 - t * (x1 - x0))), ...xs])].sort((a, b) => a - b);
  // the outline's lowest and highest point at x
  const range = (x: number): Pt => {
    let [lo, hi] = [Infinity, -Infinity];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length]!;
      if (x < Math.min(p[0], q[0]) - 1e-9 || x > Math.max(p[0], q[0]) + 1e-9) return;
      const v = Math.abs(q[0] - p[0]) < 1e-9 ? [p[1], q[1]] : [p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0])];
      lo = Math.min(lo, ...v); hi = Math.max(hi, ...v);
    });
    return [lo, hi];
  };
  const tris: Pt[] = [];
  const [y0, y1] = [Math.min(...pts.map(([, y]) => y)), Math.max(...pts.map(([, y]) => y))];
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const grown = ([x, y]: Pt): Pt => [cx + (x - cx) * (1 + (2 * RUBBER) / (x1 - x0)), cy + (y - cy) * (1 + (2 * RUBBER) / (y1 - y0))];
  const lift = (p: Pt, out: number): Vec3 => {
    const u = n.uAt(p[0], p[1]);
    const [q, v] = [n.at(u, p[1]).p, n.normal(u, p[1])];
    return [q[0] + v[0] * out, q[1] + v[1] * out, q[2] + v[2] * out];
  };
  const rim = (a: Pt, b: Pt): void => {
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6) return;
    const [ga, gb] = [grown(a), grown(b)];
    n.decal("black", [a, b, gb, a, gb, ga], proud);
    const [c, o] = [lift([cx, cy], proud), lift([(ga[0] + gb[0]) / 2, (ga[1] + gb[1]) / 2], proud)];
    quad(m, "black", [lift(ga, proud), lift(gb, proud), lift(gb, -0.012), lift(ga, -0.012)], [o[0] - c[0], o[1] - c[1], o[2] - c[2]]);
  };
  for (let i = 0; i + 1 < cols.length; i++) {
    const [a, b] = [cols[i]!, cols[i + 1]!];
    const [ra, rb] = [range(a), range(b)];
    const cut = (g: Pt, y: number): number => Math.min(g[1], Math.max(g[0], y));
    const rows = [-Infinity, ...ys, Infinity];
    rim([a, ra[0]], [b, rb[0]]);
    rim([a, ra[1]], [b, rb[1]]);
    for (let k = 0; k + 1 < rows.length; k++) {
      const [p, q, s, t]: [Pt, Pt, Pt, Pt] = [[a, cut(ra, rows[k]!)], [b, cut(rb, rows[k]!)], [b, cut(rb, rows[k + 1]!)], [a, cut(ra, rows[k + 1]!)]];
      if (s[1] - q[1] > 1e-6) tris.push(p, q, s);
      if (t[1] - p[1] > 1e-6) tris.push(p, s, t);
      if (i === 0) rim(p, t);
      if (i + 2 === cols.length) rim(q, s);
    }
  }
  n.decal("glass", tris, proud);
}

/** An end's two panes, either side of a slim post. */
function panes(m: MeshBuilder, n: CabNose, foot: number, head: number, y0: number, y1: number, ys: readonly number[]): void {
  for (const s of [-1, 1] as const) m.scope("pane", () => sheet(m, n, halfPane(s, 0.042, foot, head, y0, y1, 0.19), ys, 0.013));
}

/** The heights where the body's section bends over the eave (worldBuses3.ts rtoSpec): the ends' upper rows. */
export const RTO_EAVE = 2.56;
const bend = (k: number): number => RTO_EAVE + 0.36 * Math.sin((k * Math.PI) / 10);

export const RTO_FRONT: BusFace = {
  bands: [[0.38, 0.8, "body"], [0.8, RTO_PAINT.band, "cream"], [RTO_PAINT.band, RTO_PAINT.belt, "body"], [RTO_PAINT.belt, RTO_PAINT.trim, "chrome"]],
  roof: "cream",
  face: {
    dJoin: 1.45, dSide: 0.77, joinBack: [[0.38, 0.78], [RTO_EAVE, 0.78], [bend(2), 0.92], [2.95, 1.45]],
    profile: [[0.38, 0.165], [0.55, 0.045], [0.8, 0], [1.3, 0], [1.73, 0.025], [1.84, 0.045], [2.25, 0.145], [2.62, 0.295], [2.75, 0.395], [2.84, 0.525], [2.9, 0.705], [2.95, 1.025]],
    corner: [[0.38, 0.62], [1.7, 0.66], [2.6, 0.68], [2.95, 0.6]],
    cornerDepth: [[0.38, 0.5], [1.7, 0.52], [2.25, 0.46], [2.6, 0.32], [2.95, 0.25]],
    bulge: 0.08, cols: [3, 5, 1, 1], tolerance: 0.04,
    rows: [0.55, 0.8, 1.3, 1.73, 2.2], roofFrom: RTO_PAINT.trim,
    panes: [],
    layers: [
      solebar(0.8, 0.45),
      // the band dips from the side's edge in a V to the grille, leaving the cheeks pale
      { mat: "body", name: "wing", where: { face: true, y: [1.1, RTO_PAINT.band] }, inside: (q) => !q.side && q.y < RTO_PAINT.band && q.y >= RTO_PAINT.band - 0.4 * (q.hw - Math.abs(q.lat)) && q.y >= 1.18 },
    ],
    fittings: (m, n) => {
      m.scope("windscreen", () => panes(m, n, 1.185, 1.05, 1.85, 2.62, [2.2, RTO_EAVE]));
      m.scope("grille", () => grille(m, n));
      m.scope("bumper", () => bumper(m, n, 0.54, 0.81, 0.075, 3));
      m.scope("plate", () => n.plate("plate", 0, 0.675, box(0.27, 0.06), 0.09, 0.05));
      for (const s of [-1, 1]) {
        m.scope("head lamp", () => n.lamp(s * 0.9, 1.03, 0.145, "lampHead", "chrome", 10, 0.012));
        m.scope("indicator", () => n.plate("lampAmber", s * 1.13, 1.4, oval(0.05, 0.095), 0.03, 0.06));
        m.scope("wiper", () => strip(n, "chrome", [s * 0.72, 1.8], [s * 0.3, 2.2], 0.022, 4, 0.035));
        m.scope("wiper blade", () => strip(n, "black", [s * 0.36, 1.98], [s * 0.26, 2.42], 0.018, 4, 0.03));
      }
      // the winged arrow
      m.scope("badge", () => {
        n.plate("chrome", 0, 1.62, oval(0.045, 0.045, 10), 0.024, 0.03);
        n.plate("chrome", 0, 1.625, [[-0.13, 0.02], [-0.03, -0.018], [0.03, -0.018], [0.13, 0.02]], 0.016, 0.03);
      });
    },
  },
};

export const RTO_REAR: BusFace = {
  bands: RTO_FRONT.bands,
  roof: "cream",
  face: {
    dJoin: 1.6, dSide: 0.93, joinBack: [[0.38, 0.94], [RTO_EAVE, 0.94], [bend(2), 1.1], [2.95, 1.6]],
    profile: [[0.38, 0.145], [0.55, 0.045], [0.8, 0], [1.15, 0], [1.5, 0.045], [1.73, 0.105], [1.84, 0.145], [2.2, 0.295], [2.55, 0.485], [2.7, 0.605], [2.82, 0.775], [2.9, 0.965], [2.95, 1.275]],
    corner: [[0.38, 0.66], [1.7, 0.7], [2.6, 0.7], [2.95, 0.6]],
    cornerDepth: [[0.38, 0.6], [1.7, 0.6], [2.2, 0.46], [2.6, 0.26], [2.95, 0.2]],
    bulge: 0.08, cols: [3, 5, 1, 1], tolerance: 0.04,
    rows: [0.55, 0.8, 1.15, 1.73, 2.2], roofFrom: RTO_PAINT.trim,
    panes: [],
    layers: [solebar(0.8, 0.45)],
    fittings: (m, n) => {
      m.scope("rear window", () => panes(m, n, 1.15, 1.01, 1.85, 2.54, [2.2]));
      m.scope("bumper", () => bumper(m, n, 0.54, 0.81, 0.075, 3));
      // the boot lid's seams, its number plate and the plate's lamp
      m.scope("boot lid", () => { for (const s of [-1, 1]) strip(n, "black", [s * 0.52, 0.84], [s * 0.52, 1.72], 0.014, 4, 0.006); });
      m.scope("plate", () => n.plate("plate", 0, 1.16, box(0.26, 0.06), 0.03, 0.05));
      m.scope("plate lamp", () => n.plate("chrome", 0, 1.26, box(0.1, 0.02), 0.05, 0.06));
      for (const s of [-1, 1]) m.scope("tail lamp", () => {
        const [lat, y] = [s * 0.93, 1.07];
        n.plate("chrome", lat, y, box(0.055, 0.155), 0.03, 0.08);
        n.plate("lampAmber", lat, y + 0.09, box(0.04, 0.045), 0.045, 0.04, { lat, y });
        n.plate("lampRed", lat, y - 0.045, box(0.04, 0.085), 0.045, 0.04, { lat, y });
      });
    },
  },
};
