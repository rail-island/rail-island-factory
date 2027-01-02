// The New York subway's R160 (docs/models/us-transit.md): the measures, the paints, the body's section and the
// flats its parts are laid on. The car is drawn in nycR160.ts, its two kinds of end in nycR160Ends.ts, the trucks
// and the underfloor in nycR160Under.ts. Measured on the photographs in assets/nyc-r160/ (SOURCES.md):
// - the cab end on the Kings Highway photograph (441 px/m in its enlargement, the car's 3 degree cant taken out);
// - the truck and the underfloor through a camera fitted to 24 door and window points of car 8539 (1.5 px);
// - the sides on 9184 and the Jamaica window (568 px/m), the roof on 8962 seen from above.
// d is metres behind the body's end, y over the rail, z from the centre line.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { paint } from "./dieselParts.ts";
import { carbody } from "./carbodyKit.ts";
import { halfSlice, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { line } from "./emdF7Nose.ts";
import { laid, type Flat } from "./usF40phNose.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** 60 ft 2.5 in over the couplers; the body stops 0.25 m inside each coupling plane. */
export const R160_LENGTH = 18.352;
export const R160_GAP = 0.25;
export const R160_BODY = R160_LENGTH - 2 * R160_GAP;
export const R160_X = (d: number): number => R160_LENGTH / 2 - R160_GAP - d;

/** The side: widest at the belt, drawn in to the sill below it and to the eave above it. */
export const R160_BELT = 1.9;
export const R160_EAVE = 3.2;
const HALF = { sill: 1.485, belt: 1.51, eave: 1.43 };
/** The roof's outline over the eave (radius 2.35 m, the corners tight); 1.28 m out the cab's black crown ends. */
export const CROWN_EDGE = 1.28;
const ROOF_POINTS: Pt[] = [[1.404, 3.252], [1.35, 3.292], [CROWN_EDGE, 3.328], [1.12, 3.41], [0.86, 3.518], [0.58, 3.603], [0.29, 3.657]];
export const R160_CROWN = 3.675;
/** How deep the rolled caps at the two kinds of end are. */
export const CAP = 0.2;

export const R160_PAL = {
  ss: paint("#c3c7ca", 0.3), ssDark: paint("#8f9498", 0.45), ssBright: paint("#e4e7e9", 0.18), ssLeaf: paint("#b6babd", 0.32), ssFrame: paint("#b2b6b9", 0.34),
  r160Roof: paint("#b4b8bb", 0.36), r160Rib: paint("#73787c", 0.55), r160Plate: paint("#a9adb0", 0.42), r160Tread: paint("#333537", 0.85), r160Slot: paint("#1f2123", 0.8), r160Mesh: paint("#4f4a45", 0.75),
  r160Cab: paint("#e9ecee", 0.3), r160End: paint("#a7afb6", 0.4), r160Recess: paint("#8c9195", 0.45), r160Seam: paint("#54595d", 0.6),
  mask: paint("#191a1d", 0.28), r160Pod: paint("#26282c", 0.25), r160Gasket: paint("#303236", 0.5), r160Bezel: paint("#5d5a55", 0.4), r160Bowl: paint("#6f757a", 0.3),
  under: paint("#2a2c2f", 0.85), r160Box: paint("#4b5359", 0.7), r160Boxlid: paint("#5a636a", 0.65), r160Yellow: paint("#c9962e", 0.6), r160Crate: paint("#a8a296", 0.55),
  r160Truck: paint("#3a3836", 0.8), r160TruckLight: paint("#55514d", 0.75), r160Bracket: paint("#7d8589", 0.6),
  anticlimber: paint("#4b5254", 0.65), barrier: paint("#8f7d68", 0.7), shoeBeam: paint("#4a3a2a", 0.85), fuse: paint("#b8322b", 0.6), chain: paint("#2b2c2e", 0.7),
  led: { color: "#ffa62b", metallic: 0, roughness: 0.3 }, display: paint("#17181a", 0.35), routeRed: { color: "#f0323f", metallic: 0, roughness: 0.3 },
  flagRed: paint("#b22234", 0.5), flagBlue: paint("#3c3b6e", 0.5), logoWhite: paint("#eef0f2", 0.4), mtaBlue: paint("#0b3f93", 0.4), numberWhite: paint("#f4f4f2", 0.4), r160Hazard: paint("#dcb02c", 0.6),
  // the operator's clear windscreen, the lit car behind it
  r160Pane: { color: "#71858b", metallic: 0.2, roughness: 0.1, glass: true },
  // the marker lamps' clear lenses, lit red at the rear
  r160Marker: { color: "#c9c8c4", roughness: 0.2, lamp: { role: "tail" } },
} satisfies Record<string, MaterialSpec>;

/** The body between its two caps. */
export function r160Section(): SliceBody {
  const b = carbody({
    length: R160_BODY, W: HALF.belt, Y: R160_BELT, S: R160_EAVE, C: R160_CROWN, lean: HALF.eave / HALF.belt, arc: ROOF_POINTS.length + 1, roofPoints: ROOF_POINTS,
    B: 0.92, wl: 1.45, A: 1.0, wa: HALF.sill, edges: [], step: 20, foldLower: true,
  });
  return { ...b, stations: [CAP, R160_BODY / 2, R160_BODY - CAP] };
}

/** Half the section from the foot of the skirt up to the crown's middle, as (z, y). */
export const r160Outline = (): Pt[] => halfSlice(r160Section(), R160_BODY / 2).slice(1);

/** The side on side s in (d, y): above the belt, or below it. */
export function sideFlat(s: number, low = false): Flat {
  const k = low ? (HALF.sill - HALF.belt) / (R160_BELT - 1.0) : (HALF.belt - HALF.eave) / (R160_EAVE - R160_BELT);
  const l = Math.hypot(1, k);
  return { o: [R160_X(0), 0, s * (HALF.belt + k * R160_BELT)], u: [-1, 0, 0], v: [0, 1, -s * k], n: [0, k / l, s / l] };
}
/** The end wall at e (+1 the front) in (v, y): v runs to the left of someone looking at it, so that both ends read alike. */
export const endFlat = (e: number, off = 0): Flat => ({ o: [e * (R160_BODY / 2 + off), 0, 0], u: [0, 0, e], v: [0, 1, 0], n: [e, 0, 0] });

/** Lettering on a flat from a0 on, `dir` the sign a grows with to the reader's right. */
export function lettering(m: MeshBuilder, mat: string, f: Flat, text: string, a0: number, dir: number, y: number, h: number, w: number, gap: number, stroke: number, p: number): void {
  laid(m, mat, f, strokeText(text, 0, y, h, w, gap, false, stroke).map(([u, v]): Pt => [a0 + dir * u, v]), p);
}
export const letterWidth = (text: string, w: number, gap: number): number => strokeWidth(text, w, gap);

const loop = (y0: number, y1: number, r: number): Pt[] => Array.from({ length: 10 }, (_, i): Pt => { const t = ((i + 0.5) * Math.PI) / 5; return [0.5 + r * Math.cos(t), (y0 + y1) / 2 + ((y1 - y0) / 2) * Math.sin(t)]; });
/** The middle lines of the heavy round figures the cars carry, in a unit cell. */
const FIGURE: Record<string, { rings: Pt[][]; lines: Pt[][] }> = {
  "1": { rings: [], lines: [[[0.12, 0.74], [0.42, 0.8], [0.6, 0.98]], [[0.6, 1.07], [0.6, -0.07]]] },
  "3": { rings: [], lines: [[[0.03, 0.76], [0.12, 0.92], [0.33, 1], [0.66, 1], [0.88, 0.9], [0.9, 0.7], [0.72, 0.56], [0.42, 0.53]], [[0.72, 0.55], [0.95, 0.43], [1, 0.24], [0.88, 0.07], [0.62, 0], [0.34, 0], [0.1, 0.1], [0, 0.27]]] },
  "4": { rings: [], lines: [[[1.1, 0.24], [0, 0.24]], [[0.03, 0.26], [0.72, 1]], [[0.76, 1.07], [0.76, -0.07]]] },
  "8": { rings: [loop(0, 0.54, 0.52), loop(0.54, 1, 0.46)], lines: [] },
  "9": { rings: [loop(0.38, 1, 0.52)], lines: [[[1, 0.66], [0.97, 0.38], [0.84, 0.12], [0.6, 0], [0.34, 0], [0.12, 0.1], [0.03, 0.23]]] },
};
/** A number in those figures as convex pieces in (u, v): u from 0 to the reader's right, v up; `w` and `h` over all. */
export function figurePieces(text: string, h: number, w: number, gap: number, weight: number): { pieces: Pt[][]; width: number } {
  const pieces: Pt[][] = [];
  text.split("").forEach((ch, i) => {
    const g = FIGURE[ch]!, at = (q: Pt): Pt => [i * (w + gap) + weight / 2 + q[0] * (w - weight), weight / 2 + q[1] * (h - weight)];
    for (const q of g.rings) pieces.push(...line(q.map(at), weight, true));
    for (const q of g.lines) pieces.push(...line(q.map(at), weight));
  });
  return { pieces, width: text.length * (w + gap) - gap };
}

// --- the roof ------------------------------------------------------------------------------------

/** The roof's ridges from the left eave over the crown to the right one: z, y and the normal the two facets share there. */
const RIDGES: ReadonlyArray<{ z: number; y: number; n: Pt }> = (() => {
  const half: Pt[] = [[HALF.eave, R160_EAVE], ...ROOF_POINTS, [0, R160_CROWN]];
  const all: Pt[] = [...half.map((q): Pt => [-q[0], q[1]]), ...half.slice(0, -1).reverse()];
  const facet = (i: number): Pt => { const a = all[i]!, b = all[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  return all.map((q, i) => {
    const a = facet(Math.max(0, i - 1)), b = facet(Math.min(all.length - 2, i)), l = Math.hypot(a[0] + b[0], a[1] + b[1]);
    return { z: q[0], y: q[1], n: [(a[0] + b[0]) / l, (a[1] + b[1]) / l] as Pt };
  });
})();

/** What is left of a convex outline in (d, z) on one side of z = at. */
function cut(poly: readonly Pt[], at: number, keep: number): Pt[] {
  const out: Pt[] = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]!, p = (a[1] - at) * keep, q = (b[1] - at) * keep;
    if (p >= 0) out.push(a);
    if ((p > 0 && q < 0) || (p < 0 && q > 0)) { const t = p / (p - q); out.push([a[0] + (b[0] - a[0]) * t, at]); }
  });
  return out;
}

/**
 * A convex outline in (d, z) laid on the roof, `p` off it: cut along the roof's ridges and lifted along the
 * normal both facets share there, so that nothing below it shows along them.
 */
export function onRoof(m: MeshBuilder, mat: string, poly: readonly Pt[], p: number): void {
  const lo = Math.min(...poly.map((q) => q[1])), hi = Math.max(...poly.map((q) => q[1]));
  for (let i = 0; i + 1 < RIDGES.length; i++) {
    const a = RIDGES[i]!, b = RIDGES[i + 1]!;
    if (b.z <= lo + 1e-6 || a.z >= hi - 1e-6) continue;
    const part = cut(cut(poly, a.z, 1), b.z, -1);
    if (part.length < 3) continue;
    const at = (q: Pt): Vec3 => {
      const t = (q[1] - a.z) / (b.z - a.z), w = 1 - t;
      return [R160_X(q[0]), a.y * w + b.y * t + (a.n[1] * w + b.n[1] * t) * p, q[1] + (a.n[0] * w + b.n[0] * t) * p];
    };
    const tris: Vec3[] = [];
    for (let k = 1; k + 1 < part.length; k++) {
      const [q, r, t] = [part[0]!, part[k]!, part[k + 1]!];
      if (Math.abs((r[0] - q[0]) * (t[1] - q[1]) - (t[0] - q[0]) * (r[1] - q[1])) > 1e-8) tris.push(at(q), at(r), at(t));
    }
    if (tris.length) m.facets(mat, tris, [0, 1, 0]);
  }
}
