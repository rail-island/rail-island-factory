// The TGV power car's own shell (tgv.ts): the wedge nose with its wrapped lamp
// panels, the hinged coupler cover, the raked two-pane windscreen in its grey
// frame, the hood stepping up behind the cab and the paint and grilles of the
// two liveries, measured from the photographs in assets/tgv (docs/models/
// recognisable-trains.md, "tgv"). Everything lengthways is `d`, metres behind
// the nose's tip; heights are metres over the rail; on the nose `lat` is metres
// from the centre line, the viewer's right positive seen from ahead (lat = -z).
//
// The nose is one painted surface (cabNose.ts through busFace.ts `drawFaceOn`)
// from the tip to the cab side window's pillar, NOSE.join behind it: at every
// height a bowed front out to the crease the photographs show running from the
// coupler cover's corner up to the cab window's sill, then a flank easing out
// to the body's full width. The body, its hood and what they carry are laid on
// behind it. No `node:` imports.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, Pt } from "./cabNose.ts";
import { drawFaceOn, type BusFace } from "./busFace.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** Where things stand on the power car, metres behind the tip and over the rail. */
export const NOSE = {
  /** The nose surface's back: the pillar behind the cab's middle side window. */
  join: 3.92,
  /** The body's underside over the bogies, and the nose skirt's bottom. */
  floor: 0.945, skirt: 0.3,
  /** The paint: the white band's foot and head, the band's head, the white line over it, the gutter under the roof. */
  white0: 1.09, white1: 1.58, band1: 2.66, line1: 2.76, gutter: 3.4,
  /** The cab window's sill and head, the cab roof's crown and the hood's. */
  sill: 2.74, head: 3.24, roof: 3.6, hood: 4.1,
  /** The coupler cover: half width, bottom, its break and the seam over it. */
  cover: 1.04, coverY: [0.88, 1.36, 1.59] as const,
  /** The lamp panels: their inner and outer ends off the centre line, foot and head. */
  lamp: { lat: [0.27, 1.16] as const, y: [1.67, 1.95] as const },
  /** Half the pillar between the windscreen's two panes. */
  pillar: 0.13,
} as const;

/** The power car's half section, [z, y]: upright to 2.3 m, leaning in to the gutter, a low crown. */
const HALF: Pt[] = [[1.05, 0.25], [1.407, 0.9], [1.407, 2.3], [1.24, 3.36], [1.1, 3.48], [0.8, 3.6]];
export const POWER_SHELL: Pt[] = [...HALF.map(([z, y]): Pt => [-z, y]).reverse(), ...HALF];

/** The shell's half width at height y. */
export const shellHalf = (y: number): number => edgeAt(HALF.map(([z, h]): Pt => [h, z]), y);

// ---------------------------------------------------------------------------
// the nose surface: by height, the centre line's depth, how far the crease lies
// behind it, the crease's place across and the flank's run to the full width

const CENTRE: Pt[] = [[0.3, 1.3], [0.6, 0.74], [0.72, 0.56], [0.8, 0.4], [0.88, 0.07], [0.96, 0.02], [1.36, 0.0], [1.42, 0.07], [1.59, 0.3], [1.72, 0.45], [1.93, 0.79], [2.18, 1.23], [2.445, 1.67], [2.656, 2.08], [2.74, 2.24], [2.77, 2.52], [3.24, 3.14], [3.36, 3.3], [3.46, 3.47], [3.54, 3.67], [3.6, 3.92]];
const BOW: Pt[] = [[0.3, 0.6], [0.88, 0.46], [1.42, 0.45], [1.6, 0.48], [1.9, 0.54], [2.28, 0.74], [2.5, 0.92], [2.74, 0.95], [2.77, 0.56], [3.24, 0.46], [3.45, 0.32], [3.54, 0.18], [3.6, 0.0]];
const CREASE: Pt[] = [[0.3, 0.76], [0.88, 1.03], [1.42, 1.04], [1.6, 1.08], [1.9, 1.2], [2.28, 1.29], [2.74, 1.29], [2.77, 1.13], [3.24, 1.02], [3.45, 0.93], [3.6, 0.6]];
const FLANK: Pt[] = [[0.3, 0.66], [0.88, 1.35], [1.42, 1.3], [1.9, 0.85], [2.28, 0.65], [2.74, 0.6], [2.77, 0.62], [3.24, 0.32], [3.45, 0.1], [3.54, 0.03], [3.6, 0.0]];

/** The nose's depth behind the tip plane at (lat, y): the bow out to the crease, then the flank. */
export function noseDepth(lat: number, y: number): number {
  const a = edgeAt(CREASE, y), t = Math.abs(lat);
  const c = edgeAt(CENTRE, y), b = edgeAt(BOW, y);
  if (t <= a) return c + b * (t / a) ** 2;
  const x = Math.min(1, (t - a) / Math.max(1e-6, shellHalf(y) - a));
  return c + b + edgeAt(FLANK, y) * (1 - (1 - x) ** 0.65);
}

/** How far the coupler cover's latch stands ahead of the skin's tip: the skin stands that much back from the coupling plane. */
export const NOSE_LIP = 0.018;

const HEIGHTS = [0.3, 0.45, 0.6, 0.72, 0.8, 0.88, 0.94, 0.96, 1.09, 1.36, 1.42, 1.59, 1.75, 1.93, 2.18, 2.445, 2.656, 2.74, 2.77, 3.0, 3.24, 3.36, 3.46, 3.54, 3.6];

/** The white band's head on the nose: it falls from the cab's 1.58 m to 1.37 m at the coupler cover. */
const WHITE_HEAD: Pt[] = [[0.5, 1.37], [1.3, 1.47], [2.2, 1.54], [3.2, 1.58]];

/** A lamp panel's outline on the right of the centre line, [lat, y]; `g` grows it. */
const lampPanel = (g: number): Pt[] => {
  const [a, b] = NOSE.lamp.lat, [y0, y1] = NOSE.lamp.y;
  return [[a - g * 1.4, y0 - g], [b - 0.14 + g * 0.6, y0 - g], [b + g * 0.8, y1 - 0.08], [b - 0.09 + g, y1 + g], [a + 0.05 - g * 1.4, y1 + g]];
};
/** A windscreen pane's outline on the right of the centre line; `g` grows it. */
const pane = (g: number): Pt[] => {
  const p = NOSE.pillar;
  return [[p - g, 2.82 - g * 0.6], [1.08 + g, 2.82 - g * 0.6], [0.965 + g, 3.2 + g * 0.6], [p - g, 3.2 + g * 0.6]];
};
const mirrored = (mat: string, pts: Pt[]) => [{ mat, pts }, { mat, pts: pts.map(([l, y]): Pt => [-l, y]) }];

/** The sets drawn: PSE set 12 (photo-pse-12-front-marseille-1987.jpg), Atlantique set 330 (photo-atlantique-330-side.jpg). */
export const TGV_NUMBERS = { pse: "12", atlantique: "330" } as const;

export type TgvPaint = "pse" | "atlantique";

/** The nose of a livery. */
function nose(paint: TgvPaint): BusFace {
  const pse = paint === "pse";
  const N = NOSE;
  // the cab's middle side window, on the flank behind the windscreen's corner: a slanted pane
  const glassC: NoseLayer = {
    mat: "cabGlass", name: "side pane", where: { y: [2.81, 3.19] },
    inside: (q) => {
      const t = (q.y - 2.81) / 0.38;
      return Math.abs(q.u) > 1.05 && t >= 0 && t <= 1 && q.d >= 3.17 + 0.45 * t && q.d <= 3.62 + 0.22 * t;
    },
  };
  // the white band (the Atlantique's grey) along the flank, from the cover's edge back
  const waist: NoseLayer = {
    mat: pse ? "white" : "greyLow", name: "waist band", where: { y: [N.white0, N.white1] },
    inside: (q) => Math.abs(q.u) > 1.0001 && q.y >= N.white0 && q.y <= edgeAt(WHITE_HEAD, q.d),
  };
  return {
    face: {
      dJoin: N.join, dSide: 3.0,
      joinBack: [[N.skirt, 2.72], [0.94, 3.24], [0.96, N.join], [N.roof, N.join]],
      profile: CENTRE, bulge: BOW, corner: HEIGHTS.map((y): Pt => [y, shellHalf(y) - edgeAt(CREASE, y)]), cornerDepth: FLANK,
      reshape: (lat, y) => noseDepth(lat, y),
      rows: HEIGHTS, cols: [5, 4, 1, 1], tolerance: 0.014,
      roofFrom: pse ? 3.37 : N.sill,
      panes: [],
      fields: [
        ...mirrored("lampFrame", lampPanel(0.028)), ...mirrored("lampGlass", lampPanel(0)),
        ...mirrored("screenFrame", pane(0.035)), ...mirrored("cabGlass", pane(0)),
      ],
      layers: [glassC, waist],
      lodGlass: { hw: 1.05, y: [2.83, 3.2] },
      fittings: (m, n) => fittings(m, n, paint),
    },
    bands: pse
      ? [[N.skirt, N.sill, "orange"], [N.sill, 3.27, "cabFrame"], [3.27, 3.37, "orange"]]
      : [[N.skirt, N.white0, "greyDark"], [N.white0, N.coverY[1], "greyLow"], [N.coverY[1], N.sill, "silver"]],
    roof: pse ? "roof" : "cabGrey",
  };
}
export const TGV_FACES: Record<TgvPaint, BusFace> = { pse: nose("pse"), atlantique: nose("atlantique") };

/** What stands on the nose: seams, the lamps, the grilles, the lettering, the wipers. */
function fittings(m: MeshBuilder, n: CabNose, paint: TgvPaint): void {
  const pse = paint === "pse";
  const N = NOSE;
  // a quad of (lat, y) corners as a thin plate following the skin (closed, so no view sees behind it)
  const tile = (mat: string, q: readonly Pt[], proud: number) => {
    const [cl, cy] = [q.reduce((t, p) => t + p[0], 0) / q.length, q.reduce((t, p) => t + p[1], 0) / q.length];
    const { n: v } = n.frameAt(cl, cy);
    const pts = q.map(([l, y]): Vec3 => { const p = n.at(n.uAt(l, y), y).p; return [p[0] + v[0] * proud, p[1] + v[1] * proud, p[2] + v[2] * proud]; });
    m.slab(mat, pts, [-v[0] * 0.03, -v[1] * 0.03, -v[2] * 0.03]);
  };
  // a strip along a polyline of (lat, y), `w` wide as it lies on the skin
  const strip = (mat: string, pts: readonly Pt[], w: number, proud = 0.008) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i]!, pts[i + 1]!];
      const steep = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]);
      const [ex, ey] = steep ? [w / 2, 0] : [0, (w / 2) * Math.max(0.25, n.frameAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).b[1])];
      tile(mat, [[a[0] - ex, a[1] - ey], [b[0] - ex, b[1] - ey], [b[0] + ex, b[1] + ey], [a[0] + ex, a[1] + ey]], proud);
    }
  };
  const [y0, yb, y1] = N.coverY;
  const c = N.cover - 0.015, foot = y0 + 0.08;
  m.scope("coupler cover", () => {
    // the hinged cover's outline and its middle seam
    strip("coverSeam", [
      [-c, foot], [-c, yb], [-c, 1.44], [-c + 0.05, 1.5], [-0.824, 1.532], [-0.618, 1.56], [-0.412, 1.575], [-0.206, 1.585], [0, y1],
      [0.206, 1.585], [0.412, 1.575], [0.618, 1.56], [0.824, 1.532], [c - 0.05, 1.5], [c, 1.44], [c, yb], [c, foot],
    ], 0.015);
    strip("coverSeam", [[0, foot], [0, 1.28]], 0.015);
    strip("coverSeam", [[0, yb], [0, 1.42], [0, y1]], 0.015);
    // the cover's latch on that seam is the car's foremost point, NOSE_LIP ahead of the skin's tip
    const x = n.s.xTip + NOSE_LIP;
    m.slab("coverSeam", [[x, 1.28, 0.009], [x, 1.28, -0.009], [x, yb, -0.009], [x, yb, 0.009]], [-NOSE_LIP - 0.02, 0, 0]);
    // the draw hook's lever under the cover
    m.rod("plough", [n.s.xTip - 0.3, 0.86, 0.02], [n.s.xTip - 0.05, 0.75, 0.2], 0.018, 6);
  });
  if (pse)
    m.scope("nose grille", () => {
      // the ribbed grille across the cover, "SNCF" in white on it
      // in pieces between the skin's own columns, so it bows with them
      const g = 0.93, cols = [-g, -0.824, -0.618, -0.412, -0.206, 0, 0.206, 0.412, 0.618, 0.824, g];
      const bar = (mat: string, ya: number, yc: number, proud: number, inset = 0) => {
        for (let i = 0; i + 1 < cols.length; i++) {
          const [l0, l1] = [Math.max(cols[i]!, -g + inset), Math.min(cols[i + 1]!, g - inset)];
          tile(mat, [[l0, ya], [l1, ya], [l1, yc], [l0, yc]], proud);
        }
      };
      bar("grilleFrame", 0.965, 1.285, 0.008);
      for (let i = 0; i < 5; i++) bar("grille", 0.977 + i * 0.061, 0.977 + i * 0.061 + 0.044, 0.014, 0.02);
      blockSncf((q) => tile("white", q, 0.018));
    });
  // the ribbed intake between the lamps
  m.scope("lamp grille", () => {
    const [ya, yc] = N.lamp.y;
    tile(pse ? "orangeDark" : "lampFrame", [[-0.215, ya - 0.02], [0.215, ya - 0.02], [0.2, yc + 0.02], [-0.2, yc + 0.02]], 0.012);
    for (let i = 0; i < 8; i++) {
      const l = -0.168 + i * 0.048;
      tile("louvre", [[l - 0.013, ya], [l + 0.013, ya], [l + 0.012, yc], [l - 0.012, yc]], 0.018);
    }
  });
  // the head and tail lamps under the clear covers, long along the slope so they are round from ahead
  m.scope("lamps", () => {
    for (const s of [-1, 1])
      for (const [k, lat, r, lens] of [["head", 0.86, 0.108, "lampWhite"], ["tail", 0.57, 0.098, "lampRed"]] as const)
        m.scope(`${k} lamp ${s < 0 ? 1 : 2}`, () => {
          const ring = (rr: number): Pt[] => Array.from({ length: 12 }, (_, i) => [rr * Math.cos((Math.PI * i) / 6), 1.75 * rr * Math.sin((Math.PI * i) / 6)]);
          n.plate("lampRim", s * lat, 1.81, ring(r), 0.012, 0.03);
          n.plate(lens, s * lat, 1.81, ring(r * 0.8), 0.018, 0.006);
        });
  });
  // the seam across the nose where the shield joins the cab, arched over the lamps
  m.scope("nose seam", () => {
    const pts: Pt[] = [];
    for (let i = -8; i <= 8; i++) {
      const lat = (i / 8) * 1.18;
      let [lo, hi] = [1.5, 2.6];
      for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; if (noseDepth(lat, mid) < 1.32) lo = mid; else hi = mid; }
      pts.push([lat, lo]);
    }
    strip("seamLine", pts, 0.01, 0.005);
  });
  // on the flanks: the cab's joint, the access hatch and the set's number
  m.scope("flanks", () => {
    const latOf = (d: number, y: number): number => {
      let [lo, hi] = [edgeAt(CREASE, y), shellHalf(y) - 1e-4];
      for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; if (noseDepth(mid, y) < d) lo = mid; else hi = mid; }
      return lo;
    };
    // outlines in (d, y) laid on the flank of side s
    const lay = (mat: string, s: number, tris: readonly Pt[], proud: number) => {
      const pts = tris.map(([d, y]): Vec3 => { const a = latOf(d, y); return [n.s.xTip - Math.max(d, noseDepth(a, y)), y, s * (a + proud)]; });
      m.slab(mat, pts, [0, 0, -s * 0.05]);
    };
    const line = (s: number, pts: readonly Pt[], w = 0.01) => {
      // cut fine, so each piece lies on the curved flank
      const fine = pts.slice(1).flatMap((b, i) => { const a = pts[i]!; return [0, 0.25, 0.5, 0.75].map((t): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }).concat([pts[pts.length - 1]!]);
      for (let i = 0; i + 1 < fine.length; i++) {
        const [a, b] = [fine[i]!, fine[i + 1]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const [nx, ny] = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
        const q = ([[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]] as Pt[])
          .map(([d, y]): Vec3 => [n.s.xTip - d, y, s * (latOf(d, y) + 0.014)]);
        m.slab("seamLine", q, [0, 0, -s * 0.05]);
      }
    };
    for (const s of [1, -1])
      m.scope(s > 0 ? "right" : "left", () => {
        line(s, [[1.45, 1.25], [1.45, 1.58], [1.45, 1.86], [2.2, 2.16], [2.2, 1.6], [2.2, 1.25], [1.45, 1.25]]);
        if (!pse) {
          const h = 0.2, w = 0.15, gap = 0.03, total = strokeWidth(TGV_NUMBERS.atlantique, w, gap);
          const tris = strokeText(TGV_NUMBERS.atlantique, 0, 0, h, w, gap, false, 0.034);
          for (let i = 0; i + 2 < tris.length; i += 3) lay("letterBlue", s, [tris[i]!, tris[i + 1]!, tris[i + 2]!].map(([u, v]): Pt => [1.83 - s * (u - total / 2 + 0.15 * v), 1.3 + v]), 0.022);
        }
      });
  });
  // the cowl's lip under the windscreen, and the wipers
  m.scope("windscreen", () => {
    // the bonnet's rim, standing forward as a visor along the foot of the glass
    const y = N.sill + 0.032, K = 5;
    const rim = (t: number, out: number): Vec3 => { const lat = t * 1.24; return [n.s.xTip - noseDepth(lat, N.sill) + out, y, -lat]; };
    for (let i = -K; i < K; i++) m.slab(pse ? "orange" : "silver", [rim(i / K, -0.05), rim(i / K, 0.05), rim((i + 1) / K, 0.05), rim((i + 1) / K, -0.05)], [0, -0.024, 0]);
    const wiper = (lat: number, to: number) => {
      const p = (l: number, y: number, o: number): Vec3 => { const f = n.frameAt(l, y); return [f.p[0] + f.n[0] * o, f.p[1] + f.n[1] * o, f.p[2] + f.n[2] * o]; };
      m.rod("wiper", p(lat, 2.8, 0.03), p(to, 2.97, 0.035), 0.014, 5);
      m.rod("wiper", p(to - 0.05, 2.89, 0.03), p(to + 0.1, 3.1, 0.03), 0.012, 5);
    };
    wiper(-0.82, -0.98);
    wiper(0.3, 0.2);
  });
}

/** The cover's SNCF in block capitals (photo-pse-12-front-marseille-1987.jpg): flat quads that only meet at their edges. */
function blockSncf(put: (q: Pt[]) => void): void {
  const [w, h, t, gap, y0] = [0.2, 0.15, 0.03, 0.09, 1.05];
  const bar = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const [m0, m1] = [(h - t) / 2, (h + t) / 2], st = t * 1.3;
  const letters: Pt[][][] = [
    [bar(0, w, h - t, h), bar(0, st, m1, h - t), bar(0, w, m0, m1), bar(w - st, w, t, m0), bar(0, w, 0, t)],
    [bar(0, st, 0, h), bar(w - st, w, 0, h), [[st, h - t * 1.5], [w - st, 0], [w - st, t * 1.5], [st, h]]],
    [bar(0, w, h - t, h), bar(0, st, t, h - t), bar(0, w, 0, t)],
    [bar(0, w, h - t, h), bar(0, st, 0, h - t), bar(st, w * 0.85, m0, m1)],
  ];
  const total = 4 * w + 3 * gap;
  letters.forEach((quads, i) => { for (const q of quads) put(q.map(([u, v]): Pt => [i * (w + gap) - total / 2 + u + 0.2 * (v - h / 2), y0 + v])); });
}

// ---------------------------------------------------------------------------
// the sides behind the nose

/** A body side to draw on: model x of a distance d behind the car's front, the half width by height, where it kinks. */
export interface SideSkin {
  X: (d: number) => number;
  hw: (y: number) => number;
  kinks: readonly number[];
}
export const powerSkin = (X: (d: number) => number): SideSkin => ({ X, hw: shellHalf, kinks: [0.9, 2.3, 3.36] });

/** A convex polygon (d, y) cut to y0 <= y <= y1. */
function clip(poly: readonly Pt[], y0: number, y1: number): Pt[] {
  let ring = [...poly];
  for (const [h, up] of [[y0, 1], [y1, -1]] as const) {
    const out: Pt[] = [];
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length]!;
      const [ia, ib] = [up * (a[1] - h) >= -1e-9, up * (b[1] - h) >= -1e-9];
      if (ia) out.push(a);
      if (ia !== ib) { const t = (h - a[1]) / (b[1] - a[1]); out.push([a[0] + t * (b[0] - a[0]), h]); }
    });
    ring = out;
  }
  return ring;
}

/** Paint of any convex outline (d, y) on side `s` (+1 the +z side), `proud` off the skin, folded where the skin is. */
export function sidePaint(m: MeshBuilder, k: SideSkin, s: number, mat: string, poly: readonly Pt[], proud = 0.004): void {
  const ys = poly.map((p) => p[1]);
  const cuts = [Math.min(...ys), ...k.kinks.filter((y) => y > Math.min(...ys) + 1e-6 && y < Math.max(...ys) - 1e-6), Math.max(...ys)];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const ring = clip(poly, cuts[i]!, cuts[i + 1]!);
    const pts = ring.map(([d, y]): Vec3 => [k.X(d), y, s * (k.hw(y) + proud)]);
    const tris: Vec3[] = [];
    for (let j = 1; j + 1 < pts.length; j++) tris.push(pts[0]!, pts[j]!, pts[j + 1]!);
    if (tris.length) m.facets(mat, tris, [0, 0, s]);
  }
}
export const boxPoly = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

/** A thin line of paint along a (d, y) polyline. */
export function sideLine(m: MeshBuilder, k: SideSkin, s: number, mat: string, pts: readonly Pt[], w = 0.01, proud = 0.006): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, ny] = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
    sidePaint(m, k, s, mat, [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]], proud);
  }
}

/** Capitals on a side over d0..d1, foot y, `h` tall, reading left to right from outside, leaning with `slant`. `front` +1 the car's front at +X. */
export function sideText(m: MeshBuilder, k: SideSkin, s: number, mat: string, text: string, d0: number, d1: number, y: number, h: number, stroke: number, slant = 0.2, proud = 0.012): void {
  const n = text.length, w = (d1 - d0) / (n + 0.14 * (n - 1)), gap = 0.14 * w;
  const tris = strokeText(text, 0, 0, h, w, gap, false, stroke);
  const mid = (d0 + d1) / 2, total = strokeWidth(text, w, gap);
  for (let i = 0; i + 2 < tris.length; i += 3) {
    // from +z the reader's right is +x (less d), from -z it is -x
    const pts = [tris[i]!, tris[i + 1]!, tris[i + 2]!].map(([u, v]): Pt => [mid - s * (u - total / 2 + slant * (v - h / 2)), y + v]);
    sidePaint(m, k, s, mat, pts, proud);
  }
}

// ---------------------------------------------------------------------------
// the hood on the roof

/** The hood's half ring at crown height h, `z` its width's scale: a foot at the gutter, a side leaning in, a chamfer, the crown. */
const hoodRing = (h: number, z = 1): Pt[] => [[1.184 * z, 3.4], [(1.175 - 0.33 * Math.max(0, h - 0.1 - 3.43)) * z, Math.max(3.44, h - 0.1)], [(1.05 - 0.33 * Math.max(0, h - 0.1 - 3.43)) * z, h]];

/** Lofts a hood through stations [d, crown height, width scale], closed at both ends. */
export function hood(m: MeshBuilder, mat: string, X: (d: number) => number, st: ReadonlyArray<readonly [number, number, number?]>): void {
  const rings = st.map(([d, h, z]) => { const r = hoodRing(h, z); return [...r, ...r.map(([a, y]): Pt => [-a, y]).reverse()].map(([a, y]): Vec3 => [X(d), y, a]); });
  for (let i = 0; i + 1 < rings.length; i++) {
    const [a, b] = [rings[i]!, rings[i + 1]!];
    for (let j = 0; j + 1 < a.length; j++) {
      const mid = (a[j]![2] + a[j + 1]![2]) / 2;
      m.facets(mat, [a[j]!, a[j + 1]!, b[j + 1]!, a[j]!, b[j + 1]!, b[j]!], [0, 0.6, Math.abs(mid) < 0.05 ? 0 : Math.sign(mid)]);
    }
  }
  for (const [r, e] of [[rings[0]!, -1], [rings[rings.length - 1]!, 1]] as const) {
    const n: Vec3 = [Math.sign(X(1) - X(0)) * e, 0, 0];
    const tris: Vec3[] = [];
    for (let j = 1; j + 1 < r.length; j++) tris.push(r[0]!, r[j]!, r[j + 1]!);
    m.facets(mat, tris, n);
  }
}

/** The hood's side at height y as a skin to paint on (its crown at `h`). */
export const hoodSkin = (X: (d: number) => number): SideSkin => ({ X, hw: (y) => 1.175 - 0.33 * (y - 3.43), kinks: [] });

/** Draws the nose on a car's front, its foremost point at model x `front`, and what closes its back over the bogie. */
export function drawNose(m: MeshBuilder, paint: TgvPaint, front: number): void {
  const tip = front - NOSE_LIP;
  drawFaceOn(m, TGV_FACES[paint], 1, tip, POWER_SHELL.map(([z, y]): Pt => [z, y]).filter(([, y]) => y > NOSE.skirt).concat([[shellHalf(NOSE.skirt), NOSE.skirt], [-shellHalf(NOSE.skirt), NOSE.skirt]]));
  // the skirt's back, sloping up to the bogie's arch, and the arch's ceiling to the body
  m.scope("arch", () => {
    const at = (d: number, y: number, s: number): Vec3 => [tip - d, y, s * shellHalf(y)];
    // split at the section's kink
    const [a, mid, c] = [[2.72, NOSE.skirt], [2.72 + (0.52 * (0.9 - NOSE.skirt)) / (0.94 - NOSE.skirt), 0.9], [3.24, 0.94]] as const;
    for (const [p, q] of [[a, mid], [mid, c]] as const)
      m.facets("underframe", [at(p[0], p[1], -1), at(p[0], p[1], 1), at(q[0], q[1], 1), at(p[0], p[1], -1), at(q[0], q[1], 1), at(q[0], q[1], -1)], [-1, -0.3, 0]);
    m.facets("underframe", [at(3.24, 0.94, -1), at(3.24, 0.94, 1), at(NOSE.join, 0.96, 1), at(3.24, 0.94, -1), at(NOSE.join, 0.96, 1), at(NOSE.join, 0.96, -1)], [0, -1, 0]);
  });
  // the flared lip under the chin: its head lies in the chin's hollow all the way round, so nothing parts them, and it
  // curves forward and out to its foot, tapering back along the skirt
  m.scope("plough", () => {
    const K = 7;
    const HEAD: Pt[] = [[0, 0.7], [0.5, 0.65], [0.8, 0.56], [1.0, 0.46], [1.1, 0.39]];
    const head = (i: number): { d: number; z: number; y: number; t: number } => {
      const t = Math.sin(((i - K) / K) * (Math.PI / 2)), z = 1.1 * t, y = edgeAt(HEAD, Math.abs(z));
      return { d: noseDepth(z, y), z, y, t };
    };
    const rows: Vec3[][] = [[], [], [], [], []];
    for (let i = 0; i <= 2 * K; i++) {
      const c = head(i), [a, b] = [head(Math.max(0, i - 1)), head(Math.min(2 * K, i + 1))];
      // the plan's outward normal: ahead at the middle, sideways at the ends
      const l = Math.hypot(b.d - a.d, b.z - a.z), [nx, nz] = [(b.z - a.z) / l, (b.d - a.d) / l];
      const k = 1 - 0.4 * Math.abs(c.t) ** 3, foot = 0.45 - 0.12 * c.t * c.t;
      const at = (out: number, y: number): Vec3 => [tip - c.d + nx * out, y, c.z + nz * out];
      rows[0]!.push(at(-0.03, c.y + 0.01));
      rows[1]!.push(at(0.07 * k, (c.y + foot) / 2 + 0.02));
      rows[2]!.push(at(0.2 * k, foot));
      rows[3]!.push(at(0.17 * k, foot - 0.04));
      rows[4]!.push(at(-0.12, foot - 0.03));
    }
    const mid = (j: number, i: number): Vec3 => rows[j]![i]!;
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 2 * K; i++) {
        const nz = ((i + 0.5 - K) / K);
        m.facets("plough", [mid(j, i), mid(j, i + 1), mid(j + 1, i + 1), mid(j, i), mid(j + 1, i + 1), mid(j + 1, i)], j === 3 ? [0, -1, 0] : [1, j === 2 ? -0.3 : 0.4, nz]);
      }
    // its ends and its back, closed
    for (const [i, z] of [[0, -1], [2 * K, 1]] as const) m.facets("plough", [1, 2, 3].flatMap((j) => [mid(0, i), mid(j, i), mid(j + 1, i)]), [-1, 0, z]);
    for (let i = 0; i < 2 * K; i++) m.facets("plough", [mid(0, i), mid(0, i + 1), mid(4, i + 1), mid(0, i), mid(4, i + 1), mid(4, i)], [-1, 0, 0]);
  });
}
