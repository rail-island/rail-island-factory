// The Neoplan Skyliner's own shape (docs/models/world-buses-detail.md, "Neoplan Skyliner"):
// its curved ends as bus faces (busFace.ts) and what makes its sides, the "sharp cut" - black
// glazing on both decks round two body-coloured ribbons that climb forward, one from the front
// wheel arch over the driver's door to the band between the windscreens, one from the lower
// glass up over the upper deck's front to the roof.
//
// Everything was measured on the photographs in assets/neoplan-skyliner/ (a projective fit over
// the three axles): u is metres from the nose, y above the road; an edge is a list of [y, u].

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import type { DoorStyle } from "./busAssembly.ts";
import { joinAt, type BusFace } from "./busFace.ts";
import { bentSlab, sidePoint } from "./busKit.ts";
import type { CityCtx } from "./cityBuses.ts";
import { edgeAt } from "./seriesCab.ts";
import { block } from "./vehicleParts.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";

const DARK = "glassDark";

// --- the side's edges, [y, u] ------------------------------------------------------

/** The lower ribbon: its front edge (the back of the black field round the door) and its rear edge. */
const DOOR_FIELD: Pt[] = [[1.17, 1.74], [1.28, 1.9], [1.4, 2.18], [1.46, 2.25], [1.53, 2.28], [1.64, 2.25], [2.16, 1.82], [2.29, 1.7]];
const DOOR_FIELD_TOP: Pt[] = [[2.29, 1.7], [2.35, 1.61], [2.39, 1.46]];
const LOW_RIBBON: Pt[] = [[1.3, 2.97], [1.36, 2.88], [2.28, 1.99], [2.39, 1.87], [2.48, 1.75], [2.54, 1.6], [2.555, 1.46]];
/** The upper ribbon: its front edge from the belt up, over the roof's edge on the face, and its rear edge. */
const HIGH_RIBBON: Pt[] = [[2.28, 3.1], [2.33, 2.95], [2.44, 2.8], [2.555, 2.67], [2.94, 2.19], [3.28, 1.8], [3.56, 1.45], [3.68, 1.3], [3.8, 1.24], [3.9, 1.4], [4, 1.6]];
const UPPER_GLASS: Pt[] = [[2.83, 3.02], [2.88, 2.84], [2.99, 2.66], [3.31, 2.16], [3.5, 1.86], [3.63, 1.7], [3.7, 1.7], [3.74, 1.86]];
const UPPER_GLASS_END: Pt[] = [[2.83, 12.72], [2.87, 12.86], [2.96, 12.93], [3.6, 12.93], [3.7, 12.87], [3.74, 12.76]];
/** Where the lower glass ends ahead of the rear axles, by side: over the middle door on the right. */
const LOW_END: Record<number, Pt[]> = { [-1]: [[1.3, 7.36], [2.18, 8.12], [2.28, 8.16]], 1: [[1.3, 8.36], [2.18, 8.8], [2.28, 8.84]] };

// --- the ends ----------------------------------------------------------------------

/**
 * A panel laid on a face's skin, mirrored left and right: the area between two edges `lo` and `hi`,
 * [across, y], where across is |u| (0 the centre, 1 the corner's start, 2 its end, 3 the side) or,
 * with `lat`, metres from the centre line. Cut along the face's own grid, so it stays clear of it,
 * and walled down into the skin round its edge unless `open`.
 */
function skin(m: MeshBuilder, n: CabNose, mat: string, lo: Pt[], hi: Pt[], o: { lat?: boolean; proud?: number; open?: boolean } = {}): void {
  const [c0, c1] = [lo[0]![0], lo[lo.length - 1]![0]];
  const [cf, cc] = n.s.cols!;
  const grid = o.lat ? Array.from({ length: cf }, (_, i) => (i / cf) * 0.92) : [...Array.from({ length: cf }, (_, i) => i / cf), ...Array.from({ length: cc + 1 }, (_, i) => 1 + i / cc), 3];
  const cs = [...new Set([...lo.map((p) => p[0]), ...hi.map((p) => p[0]), ...grid])].filter((c) => c >= c0 && c <= c1).sort((a, b) => a - b).filter((c, i, l) => i === 0 || c - l[i - 1]! > 1e-6);
  const cross = (r: Pt[], y: number, above: boolean): Pt[] => r.flatMap((a, i) => {
    const b = r[(i + 1) % r.length]!;
    const [ia, ib] = above ? [a[1] >= y, b[1] >= y] : [a[1] <= y, b[1] <= y];
    const k = (y - a[1]) / (b[1] - a[1]);
    return [...(ia ? [a] : []), ...(ia !== ib ? [[a[0] + k * (b[0] - a[0]), y] as Pt] : [])];
  });
  const k = o.proud ?? 0.008;
  // the pieces' edges by their ends: one met twice is inside the panel
  const edges = new Map<string, { a: [Vec3, Vec3]; b: [Vec3, Vec3]; mid: Vec3 }>();
  const near = (p: Vec3): string => p.map((v) => Math.round(v * 2e3)).join();
  for (const s of [1, -1]) for (let i = 0; i + 1 < cs.length; i++) {
    const [a, b] = [cs[i]!, cs[i + 1]!];
    const quad: Pt[] = [[a, edgeAt(lo, a)], [b, edgeAt(lo, b)], [b, edgeAt(hi, b)], [a, edgeAt(hi, a)]];
    for (let r = 0; r + 1 < n.s.rows.length; r++) {
      const [y0, y1] = [n.s.rows[r]!, n.s.rows[r + 1]!];
      if (y1 <= Math.min(quad[0]![1], quad[1]![1]) || y0 >= Math.max(quad[2]![1], quad[3]![1])) continue;
      const poly = cross(cross(quad, y0, true), y1, false);
      if (poly.length < 3) continue;
      const off = (h: number): Vec3[] => poly.map(([c, y]): Vec3 => {
        const u = o.lat ? n.uAt(s * c, y) : s * c;
        const [p, q] = [n.at(u, y).p, n.normal(u, y)];
        return [p[0] + q[0] * h, p[1] + q[1] * h, p[2] + q[2] * h];
      });
      const [pts, feet] = [off(k), off(-0.01 - k)];
      const centre: Vec3 = [0, 1, 2].map((j) => pts.reduce((v, p) => v + p[j]! / pts.length, 0)) as Vec3;
      pts.forEach((p, j) => {
        const l = (j + 1) % pts.length;
        const [ka, kb] = [near(p), near(pts[l]!)];
        if (ka === kb) return;
        const key = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
        if (!edges.delete(key)) edges.set(key, { a: [p, feet[j]!], b: [pts[l]!, feet[l]!], mid: centre });
      });
      const tris: Vec3[] = [];
      for (let j = 1; j + 1 < pts.length; j++) {
        const [e, f, g] = [pts[0]!, pts[j]!, pts[j + 1]!];
        const d = (v: Vec3, w: Vec3): number => Math.hypot(v[0] - w[0], v[1] - w[1], v[2] - w[2]);
        if (Math.min(d(e, f), d(f, g), d(g, e)) > 1e-5) tris.push(e, f, g);
      }
      const mid = poly.reduce((v, q): Pt => [v[0] + q[0] / poly.length, v[1] + q[1] / poly.length], [0, 0] as Pt);
      if (tris.length) m.facets(mat, tris, n.normal(o.lat ? n.uAt(s * mid[0], mid[1]) : s * mid[0], mid[1]));
    }
  }
  if (!o.open) for (const { a, b, mid } of edges.values()) {
    const [e, f] = [sub(b[0], a[0]), sub(a[1], a[0])];
    let w: Vec3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const v = sub(a[0], mid);
    if (w[0] * v[0] + w[1] * v[1] + w[2] * v[2] < 0) w = [-w[0], -w[1], -w[2]];
    m.facets(mat, [a[0], b[0], b[1], a[0], b[1], a[1]], w);
  }
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** Thin joints on the skin, both sides, each from one [lat, y] point out to another. */
function seams(m: MeshBuilder, n: CabNose, lines: ReadonlyArray<readonly [Pt, Pt]>): void {
  m.scope("seams", () => {
    for (const [a, b] of lines) {
      const w = 0.007;
      if (b[0] - a[0] < 0.02) skin(m, n, "black", [[a[0] - w, Math.min(a[1], b[1])], [a[0] + w, Math.min(a[1], b[1])]], [[a[0] - w, Math.max(a[1], b[1])], [a[0] + w, Math.max(a[1], b[1])]], { lat: true, proud: 0.004, open: true });
      else {
        const h = w * Math.hypot(1, (b[1] - a[1]) / (b[0] - a[0]));
        skin(m, n, "black", [[a[0], a[1] - h], [b[0], b[1] - h]], [[a[0], a[1] + h], [b[0], b[1] + h]], { lat: true, proud: 0.004, open: true });
      }
    }
  });
}

/** A thin rod lying on the skin through [lat, y] points: a wiper. */
function wiperOn(m: MeshBuilder, n: CabNose, pts: Pt[]): void {
  const at = pts.map(([lat, y]): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * 0.03, f.p[1] + f.n[1] * 0.03, f.p[2] + f.n[2] * 0.03]; });
  for (let i = 0; i + 1 < at.length; i++) m.rod("frame", at[i]!, at[i + 1]!, 0.013, 4);
}

/** The bumper's top edge by |u|: low in the middle, up into a wing at each corner, down again to the door. */
const BUMPER_TOP: Pt[] = [[0.0, 0.96], [1.01, 0.985], [1.17, 1.05], [1.31, 1.125], [1.45, 1.15], [1.61, 1.13], [1.76, 1.06], [1.88, 0.99], [2.0, 0.955], [4.0, 0.955]];

const octagon = (r: number): Pt[] => Array.from({ length: 8 }, (_, i): Pt => [r * Math.cos(((i + 0.5) * Math.PI) / 4), r * Math.sin(((i + 0.5) * Math.PI) / 4)]);

/** The front's lenses, emblem, chrome bar and number plate. */
function frontFittings(m: MeshBuilder, n: CabNose): void {
  // the lower screen's black field from the bumper to the band, round to the door, and the glass in it
  m.scope("lower screen", () => {
    skin(m, n, DARK, BUMPER_TOP, [[0, 2.39], [4, 2.39]]);
    skin(m, n, "glass", [[0.0, 1.2], [1.17, 1.22], [1.53, 1.27], [1.76, 1.27]], [[0.0, 2.1], [1.76, 2.1]], { proud: 0.017 });
  });
  m.scope("screen post", () => skin(m, n, "bellows", [[1.95, 2.56], [1.985, 2.56]], [[1.95, 3.56], [1.985, 3.56]], { open: true }));
  m.scope("head lamps", () => skin(m, n, "black", [[1.09, 0.535], [1.19, 0.54], [1.38, 0.61], [1.57, 0.69], [1.65, 0.75], [1.7, 0.85]], [[1.09, 0.545], [1.15, 0.605], [1.22, 0.66], [1.38, 0.74], [1.7, 0.86]]));
  m.scope("fog lamp slits", () => skin(m, n, "black", [[1.06, 0.44], [1.22, 0.435], [1.31, 0.36], [1.65, 0.36], [1.68, 0.37]], [[1.06, 0.455], [1.22, 0.46], [1.45, 0.465], [1.61, 0.44], [1.68, 0.38]]));
  seams(m, n, [[[0, 0.585], [0.46, 0.585]], [[0.4, 0.36], [0.46, 0.54]]]);
  m.scope("wipers", () => {
    wiperOn(m, n, [[-0.1, 1.05], [0.35, 1.09], [0.75, 1.17]]);
    wiperOn(m, n, [[0.12, 1.02], [-0.3, 1.06], [-0.72, 1.14]]);
    wiperOn(m, n, [[0.3, 3.74], [-0.25, 3.72], [-0.75, 3.64]]);
  });
  for (const s of [1, -1] as const) m.scope(s > 0 ? "left lamps" : "right lamps", () => {
    // four round lenses along the almond, the third the indicator
    for (const [u, y, r, mat] of [[1.17, 0.583, 0.034, "lampHead"], [1.28, 0.635, 0.045, "lampHead"], [1.41, 0.69, 0.04, "lampAmber"], [1.55, 0.755, 0.045, "lampHead"]] as const) {
      n.plate(mat, s * n.at(u, y).lat, y, octagon(r), 0.014, 0.03);
    }
    n.plate("lampHead", s * n.at(1.41, 0.415).lat, 0.415, octagon(0.042), 0.014, 0.03);
  });
  m.scope("emblem", () => n.plate("frameSilver", 0, 0.665, [[-0.075, -0.055], [0.075, -0.055], [0.11, 0.055], [-0.11, 0.055]], 0.012, 0.03));
  m.scope("name bar", () => {
    n.plate("chrome", 0, 0.545, [[-0.31, -0.03], [0.31, -0.03], [0.36, 0.03], [-0.36, 0.03]], 0.018, 0.05);
    n.plate("black", -0.17, 0.54, [[-0.13, -0.018], [0.13, -0.018], [0.13, 0.018], [-0.13, 0.018]], 0.024, 0.015);
  });
  m.scope("plate", () => {
    n.plate("black", 0, 0.435, [[-0.28, -0.072], [0.28, -0.072], [0.28, 0.072], [-0.28, 0.072]], 0.008, 0.04);
    n.plate("plate", 0, 0.435, [[-0.26, -0.055], [0.26, -0.055], [0.26, 0.055], [-0.26, 0.055]], 0.014, 0.03);
  });
}

const front: BusFace = {
  bands: [[0.35, 4.0, "body"]], roof: "body",
  face: {
    dJoin: 2.75, dSide: 0.79,
    joinBack: [[0.35, 0.8], [2.29, 0.8], [2.555, 0.95], [3.0, 1.23], [3.56, 1.63], [3.8, 2.02], [4, 2.75]],
    // the bumper and the lower screen nearly upright, the upper screen leaning back into the roof
    profile: [[0.35, 0.06], [0.5, 0.02], [0.75, 0], [1.0, 0.03], [2.4, 0.11], [2.555, 0.14], [3.0, 0.33], [3.28, 0.49], [3.56, 0.68], [3.66, 0.78], [3.76, 0.98], [3.86, 1.35], [3.93, 1.85], [3.97, 2.25], [4, 2.7]],
    corner: [[0.35, 0.95], [3.76, 0.95], [4, 0.6]],
    cornerDepth: [[0.35, 0.66], [3.56, 0.66], [3.76, 0.58], [3.92, 0.3], [4, 0.04]],
    bulge: 0.02, cols: [1, 8, 1, 1], tolerance: 0.018,
    rows: [0.5, 0.75, 1.1, 1.7, 2.76, 3.28, 3.43, 3.66],
    roofFrom: 4.0, panes: [],
    layers: [
      // the upper screen and the quarter glass behind it, up over the roof's front to the ribbon
      { mat: DARK, name: "upper screen", where: { y: [2.555, 4] }, inside: (q) => q.y >= 2.555 && q.d <= edgeAt(HIGH_RIBBON, q.y) },
    ],
    fittings: frontFittings,
  },
};
/** The rear window's rounded field tapering down into the engine flap, [lat, y], and the tail lamp's top by |u|: tall on the corner, falling to a point on the flap. */
const REAR_FOOT: Pt[] = [[0, 2.48], [0.26, 2.48], [0.37, 2.51], [0.44, 2.57], [0.56, 2.78]];
const REAR_SILL: Pt[] = [[0, 2.78], [0.56, 2.78], [0.85, 3.2], [0.98, 3.42], [1.02, 3.54]];
const REAR_HEAD: Pt[] = [[0, 3.72], [0.84, 3.72], [0.94, 3.69], [1.0, 3.63], [1.02, 3.56]];
const LAMP_TOP: Pt[] = [[0.78, 0.91], [0.86, 1.07], [0.97, 1.25], [1.33, 1.42], [1.67, 1.52], [2, 1.57], [3, 1.6]];

const rear: BusFace = {
  bands: [[0.35, 4.0, "body"]], roof: "body",
  face: {
    dJoin: 1.5, dSide: 0.44,
    joinBack: [[0.35, 0.62], [3.0, 0.62], [3.56, 0.74], [3.76, 0.9], [4, 1.5]],
    profile: [[0.35, 0.24], [0.5, 0.06], [0.75, 0], [1.5, 0.02], [2.4, 0.09], [3.0, 0.18], [3.56, 0.3], [3.76, 0.31], [3.83, 0.4], [3.92, 0.66], [3.97, 0.98], [4, 1.45]],
    corner: [[0.35, 0.34], [2.5, 0.34], [3.74, 0.42], [4, 0.4]],
    cornerDepth: [[0.35, 0.3], [2.5, 0.3], [3.76, 0.32], [3.92, 0.2], [4, 0.02]],
    bulge: 0.06, cols: [3, 3, 1, 1], tolerance: 0.018,
    rows: [0.5, 0.75, 1.5, 2.4, 3.54],
    roofFrom: 4.0, panes: [],
    fittings: (m, n) => {
      seams(m, n, [[[0, 0.78], [0.6, 0.78]], [[0.6, 0.78], [0.72, 0.9]], [[0.99, 1.42], [0.99, 2.86]], [[0.62, 2.86], [0.99, 2.86]], [[0.86, 1.7], [0.99, 1.7]]]);
      m.scope("rear window", () => {
        skin(m, n, "frameSilver", REAR_FOOT, [[0, 2.78], [0.56, 2.78]], { lat: true });
        skin(m, n, DARK, REAR_SILL, REAR_HEAD, { lat: true });
      });
      m.scope("engine louvres", () => [2.3, 2.125, 1.95, 1.775, 1.6].forEach((y, i) => {
        const w = 0.86 - i * 0.012;
        skin(m, n, "grille", [[0, y - 0.045], [w - 0.03, y - 0.045], [w, y - 0.02]], [[0, y + 0.045], [w - 0.03, y + 0.045], [w, y + 0.02]], { lat: true, proud: 0.004, open: true });
      }));
      m.scope("tail lamps", () => {
        skin(m, n, "lampRed", [[0.78, 0.9], [3, 0.9]], LAMP_TOP);
        skin(m, n, "lampHead", [[0.92, 0.925], [1.67, 0.925]], [[0.92, 1.0], [1.33, 1.08], [1.67, 1.09]], { proud: 0.013, open: true });
        skin(m, n, "lampAmber", [[1.7, 0.925], [2, 0.925]], [[1.7, 1.09], [2, 1.09]], { proud: 0.013, open: true });
      });
      m.scope("plate", () => {
        n.plate("black", 0, 0.96, [[-0.28, -0.075], [0.28, -0.075], [0.28, 0.075], [-0.28, 0.075]], 0.008, 0.04);
        n.plate("plate", 0, 0.96, [[-0.26, -0.055], [0.26, -0.055], [0.26, 0.055], [-0.26, 0.055]], 0.014, 0.03);
      });
      m.scope("name", () => n.plate("black", 0.2, 2.72, [[-0.16, -0.02], [0.16, -0.02], [0.16, 0.02], [-0.16, 0.02]], 0.014, 0.03));
      m.scope("reflectors", () => { for (const s of [1, -1]) n.plate("reflector", s * 0.85, 0.6, octagon(0.035), 0.012, 0.03); });
    },
  },
};

export const SKYLINER_FACES = { front, rear };

// --- the doors ---------------------------------------------------------------------

/** The front door: black glazing down to a foot that falls toward the nose, the body's colour under it. */
export const SKYLINER_DOOR: DoorStyle = { bottom: 0.4, top: 2.235, leafMat: DARK, panes: [[1.0, 2.17]], leaves: 1, surround: "body", lower: { mat: "body", line: [1.17, 0.97] } };
/** The middle door, ahead of the rear axles, under the end of the lower glass. */
const MIDDLE_DOOR: DoorStyle = { bottom: 0.4, top: 2.235, leafMat: DARK, panes: [[1.3, 2.2]], leaves: 1, surround: "body", lower: { mat: "body", line: [1.3, 1.3], glass: DARK } };
/** The glazing laid over a doorway's jambs and head, just under the shut leaf's edges. */
const [JAMB, JAMB_FRONT] = [0.032, 0.052];
const HEAD = 2.232;
const MIDDLE: readonly [number, number] = [7.44, 8.34];

// --- the sides ---------------------------------------------------------------------

/** The rows of a panel between a front and a back edge ([y, u]), as far as the front stays ahead of the back; the curved ends' joins cut both. */
function rowsBetween(s: WorldBusSpec, fore: Pt[], aft: Pt[]): Array<[number, number, number]> {
  const y0 = Math.max(fore[0]![0], aft[0]![0]);
  const y1 = Math.min(fore[fore.length - 1]![0], aft[aft.length - 1]![0]);
  const joins = [...(s.faces?.front?.face.joinBack ?? []), ...(s.faces?.rear?.face.joinBack ?? [])];
  // 2 cm over the curved ends' sides, so the join does not show
  const at = (y: number): [number, number, number] => [y, Math.max(edgeAt(fore, y), joinAt(s.faces!.front!, y) - 0.02), Math.min(edgeAt(aft, y), s.length - joinAt(s.faces!.rear!, y) + 0.02)];
  const ys = [...new Set([...fore, ...aft, ...joins].map(([y]) => y))].filter((y) => y >= y0 && y <= y1).sort((a, b) => a - b);
  const out: Array<[number, number, number]> = [];
  for (const y of ys) {
    const r = at(y);
    if (r[2] - r[1] > 0.004) { out.push(r); continue; }
    if (out.length) {
      // where the two edges meet
      let [lo, hi] = [out[out.length - 1]![0], y];
      for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; const t = at(mid); if (t[2] - t[1] > 0.004) lo = mid; else hi = mid; }
      out.push(at(lo));
      break;
    }
  }
  return out;
}

/** A dark panel on side `sd` between two edges: one closed slab, laid on the shell. */
function glazed(c: CityCtx, s: WorldBusSpec, sd: number, fore: Pt[], aft: Pt[], proud = 0.015): void {
  const rows = rowsBetween(s, fore, aft);
  const mid = (Math.min(...rows.map((r) => r[1])) + Math.max(...rows.map((r) => r[2]))) / 2;
  c.d.fit(sd > 0 ? "right windows" : "left windows", c.x(mid), () =>
    bentSlab(c.m(), DARK, rows.map(([y, a, b]): [Vec3, Vec3] => [sidePoint(c.frame, sd, c.x(b), y, proud), sidePoint(c.frame, sd, c.x(a), y, proud)]), [0, 0, -sd * (2 * proud + 0.02)]));
}

const flat = (u: number, y0: number, y1: number): Pt[] => [[y0, u], [y1, u]];

/** A thin mark on side `sd` - a joint between two panels, a louvre's slit, a handle: one flat panel, bent where the side does. */
function mark(c: CityCtx, sd: number, u0: number, u1: number, y0: number, y1: number, mat = "frame", proud = 0.005): void {
  c.d.fit("panel joints", c.x((u0 + u1) / 2), () => {
    const ys = [y0, ...c.frame.section.map(([, y]) => y).filter((y, i, l) => y > y0 && y < y1 && l.indexOf(y) === i), y1];
    for (let i = 0; i + 1 < ys.length; i++) {
      const p = (u: number, y: number): Vec3 => sidePoint(c.frame, sd, c.x(u), y, proud);
      const [a, b, d, e] = [p(u0, ys[i]!), p(u1, ys[i]!), p(u1, ys[i + 1]!), p(u0, ys[i + 1]!)];
      c.m().facets(mat, [a, b, d, a, d, e], [0, 0, sd]);
    }
  });
}

/** The body's fittings: glazing, joints, handles, louvres and the hanging mirrors. */
export function skyliner(c: CityCtx, s: WorldBusSpec): void {
  for (const sd of [-1, 1]) {
    const right = sd > 0;
    const [d0, d1] = s.doors[0]!;
    // the black field round the front door (the driver's window on the left)
    glazed(c, s, sd, flat(right ? d1 - JAMB : 0, right ? 1.17 : 0.96, 2.29), right ? DOOR_FIELD : [[0.96, 0.82], ...DOOR_FIELD]);
    glazed(c, s, sd, flat(0, 2.29, 2.39), DOOR_FIELD_TOP);
    if (right) {
      glazed(c, s, sd, flat(0, 0.96, 2.29), flat(d0 + JAMB_FRONT, 0.96, 2.29));
      glazed(c, s, sd, flat(d0 + JAMB_FRONT, HEAD, 2.29), flat(d1 - JAMB, HEAD, 2.29));
    }
    // between the ribbons, and the lower deck's glass
    const low = LOW_RIBBON.filter(([y]) => y <= 2.28);
    if (right) {
      glazed(c, s, sd, low, flat(MIDDLE[0] + JAMB_FRONT, 1.3, 2.28));
      glazed(c, s, sd, flat(MIDDLE[1] - JAMB, 1.3, 2.28), LOW_END[1]!);
      glazed(c, s, sd, flat(MIDDLE[0] + JAMB_FRONT, HEAD, 2.28), flat(MIDDLE[1] - JAMB, HEAD, 2.28));
    } else glazed(c, s, sd, low, LOW_END[-1]!);
    glazed(c, s, sd, LOW_RIBBON.filter(([y]) => y >= 2.28), HIGH_RIBBON.filter(([y]) => y <= 2.555));
    glazed(c, s, sd, flat(0, 2.555, 3.8), HIGH_RIBBON);
    glazed(c, s, sd, UPPER_GLASS, UPPER_GLASS_END);
    // the panes' joints
    for (const u of [4.6, 6.1]) mark(c, sd, u - 0.008, u + 0.008, 1.31, 2.27, "bellows", 0.02);
    for (const u of [4.35, 6.05, 7.75, 9.45, 11.15]) mark(c, sd, u - 0.008, u + 0.008, 2.84, 3.73, "bellows", 0.02);
    // the stairs' vent behind the lower ribbon
    for (let i = 0; i < 5; i++) mark(c, sd, 3.22, 3.38, 1.5 + i * 0.13, 1.56 + i * 0.13, "bellows", 0.02);
    // panel joints: under the glass, the flaps, the closed panels over the rear axles
    const end = right ? 8.4 : 7.45;
    mark(c, sd, right ? 1.8 : 0.9, right ? 7.4 : 13.1, 1.225, 1.237);
    mark(c, sd, end + 0.95, 13.1, 2.262, 2.274);
    if (right) mark(c, sd, 8.42, 13.1, 1.225, 1.237);
    for (const u of right ? [2.12, 3.52, 5.1] : [0.86, 1.74, 2.12, 3.52, 7.36, 8.16]) mark(c, sd, u - 0.006, u + 0.006, 0.36, u < 1 ? 0.95 : 1.225);
    if (right) for (const [u, y] of [[d0, 0.96], [d1, 1.17], [MIDDLE[0], 1.3], [MIDDLE[1], 1.3]] as const) mark(c, sd, u - 0.007, u + 0.007, 0.36, y, "frame", 0.013);
    for (const u of [...(right ? [] : [8.3]), 9.95, 11.35, 12.1]) mark(c, sd, u - 0.006, u + 0.006, u > 11.3 ? 0.36 : 1.237, 2.262);
    for (const u of right ? [10.2, 11.2] : [7.9, 9.3, 10.6]) mark(c, sd, u - 0.07, u + 0.07, 1.62, 1.7, "black");
    // the engine room's louvres, dark slits in the body's colour
    const slits = (u0: number, u1: number, y0: number, n: number, cut = 0): void => {
      for (let i = 0; i < n; i++) mark(c, sd, u0 + Math.max(0, i - 2) * cut, u1, y0 + i * 0.075, y0 + i * 0.075 + 0.036, "grille");
    };
    slits(12.22, 13.02, 0.52, 9);
    if (right) { slits(12.25, 12.5, 1.62, 6); slits(12.66, 12.9, 1.62, 6); } else slits(12.22, 13.02, 1.62, 6, 0.1);
  }
  c.d.door(c.x(MIDDLE[1]), c.x(MIDDLE[0]), MIDDLE_DOOR);
  mirrors(c);
  notes(c);
}

/** The mirrors hanging like ears from the band over the lower screen, ahead of the corners. */
function mirrors(c: CityCtx): void {
  c.d.fit("mirrors", c.nose, () => {
    const m = c.m();
    for (const sd of [-1, 1]) m.scope(sd > 0 ? "right" : "left", () => {
      const span = (a: number, b: number): [number, number] => (sd > 0 ? [a, b] : [-b, -a]);
      const x = c.nose - 0.3;
      // the arm out of the corner, the head hanging from its end
      m.rod("frame", [c.nose - 0.5, 2.3, sd * 1.12], [x + 0.02, 2.36, sd * 1.23], 0.035, 6);
      block(m, "frame", x - 0.07, x + 0.1, 1.72, 2.42, ...span(1.125, 1.335));
      block(m, "glass", x - 0.082, x - 0.06, 1.76, 2.38, ...span(1.145, 1.315));
    });
  });
}

/** What the distant model keeps of the glazing: the bands and the two diagonals; its doors would only cross them. */
function notes(c: CityCtx): void {
  const lod = c.d.lod;
  lod.doors.length = 0;
  const shape = (sd: number, pts: Pt[]): void => c.d.sideShape(sd, DARK, pts.map(([u, y]) => [c.x(u), y]));
  for (const sd of [-1, 1]) {
    const end = sd > 0 ? 8.85 : 8.15;
    lod.glass.push({ s: sd, x: [c.x(12.9), c.x(2.9)], y: [2.83, 3.72] });
    shape(sd, [[2.97, 1.3], [end - 0.6, 1.3], [end, 2.28], [3.05, 2.28]]);
    shape(sd, [[2.97, 1.3], [3.05, 2.28], [1.4, 3.6], [1.05, 2.56], [1.65, 2.56]]);
    shape(sd, [[2.9, 2.83], [2.9, 3.72], [1.6, 3.72]]);
    shape(sd, [[0.7, 1.0], [1.8, 1.2], [2.27, 1.5], [1.55, 2.39], [0.7, 2.39]]);
  }
}
