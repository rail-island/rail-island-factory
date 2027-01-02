// The Chicago 'L' 5000-series (docs/models/us-transit.md): the measures, the paints, the body's section and how its
// parts are laid on it. The car is put together in cta5000.ts, its ends in cta5000Ends.ts, the running gear in
// cta5000Under.ts. Measured on the photographs in assets/cta-5000/ (SOURCES.md):
// - the face nearly head-on at Grand (456 px/m) and 18th Street (500 px/m), its plan on car 5009 at O'Hare;
// - the sides by projective fits over the doors, the middle windows and the ends of 5636 (left) and the car over
//   E Randolph St (right), the details on 5003 (the right side in the sun);
// - published: 48 ft over the couplers, 9 ft 4 in at the windows, 8 ft 8 in at the floor, 12 ft high, trucks
//   33 ft 8 in apart, a 6 ft 6 in wheelbase, 28 in wheels.
// d is metres behind the body's end, y over the rail, z from the centre line.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { paint } from "./dieselParts.ts";
import type { SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** 48 ft over the couplers; the body stops 0.25 m inside each coupling plane. */
export const CTA_LENGTH = 14.63;
export const CTA_GAP = 0.25;
export const CTA_BODY = CTA_LENGTH - 2 * CTA_GAP;
export const ctaX = (d: number): number => CTA_LENGTH / 2 - CTA_GAP - d;

/** The side's foot and the bonnet's (on the anticlimber); the belt, over which the side is flat; the eave; the crown. */
export const CTA_FOOT = 0.83;
export const BONNET_FOOT = 1.1;
export const CTA_BELT = 1.95;
export const CTA_EAVE = 3.13;
export const CTA_CROWN = 3.658;
/** Half the section as (z, y): 2.64 m wide at the floor, bulging to 2.845 m at the windows, the cove over the eave, the roof's arc. */
export const CTA_SIDE: readonly Pt[] = [[1.316, CTA_FOOT], [1.3205, BONNET_FOOT], [1.368, 1.36], [1.402, 1.68], [1.4224, CTA_BELT], [1.412, CTA_EAVE]];
export const CTA_ROOF: readonly Pt[] = [[1.412, CTA_EAVE], [1.4, 3.22], [1.345, 3.297], [1.24, 3.372], [1.06, 3.452], [0.82, 3.535], [0.47, 3.618], [0.24, 3.648], [0, CTA_CROWN]];
/** How far the bonnet and the plain end's cap reach back, and the joint between the end bay and the body. */
export const CTA_CAP = 0.3;
export const CTA_BAY = 0.985;

const steel = (color: string, roughness: number): MaterialSpec => ({ color, metallic: 0.25, roughness });
export const CTA_PAL = {
  // brushed stainless steel: the sheets, their bright edges, the doors, the shaded and the dark parts
  ss: steel("#adaeab", 0.38), ssBright: steel("#d3d5d5", 0.22), ssRidge: steel("#b9bab8", 0.28), ssLeaf: steel("#a7a8a5", 0.36), ssShade: steel("#73746f", 0.5), ssCap: steel("#b0b1ae", 0.34),
  ctaRoof: steel("#949694", 0.42), ctaRib: steel("#6c6e6d", 0.55), ctaSeam: paint("#4b4c4b", 0.6),
  // the painted glass fibre bonnet
  bonnet: paint("#e2e4e2", 0.42), bonnetShade: paint("#b9bcba", 0.5), bonnetBowl: paint("#c9ccca", 0.45),
  gasket: paint("#1b1c1e", 0.55), louvre: paint("#5d5849", 0.7), tread: paint("#8b8578", 0.8),
  bumper: paint("#585d61", 0.55), bumperDark: paint("#33373a", 0.7), label: paint("#eceeec", 0.5),
  under: paint("#2a2c2f", 0.85), boxBlue: paint("#37444c", 0.6), boxGreen: paint("#2c3c36", 0.65), boxSteel: paint("#a19f97", 0.5), boxDark: paint("#17191a", 0.8), stepBeige: paint("#c9c2b0", 0.6),
  truck: paint("#3a3532", 0.8), truckRed: paint("#7c3526", 0.7), truckOrange: paint("#b4532b", 0.65), truckClamp: paint("#b52a28", 0.55), wheelWeb: paint("#5b4433", 0.75), insulator: paint("#bdb7a8", 0.6), cable: paint("#4a4d4d", 0.7),
  spring: paint("#a69b80", 0.5), chain: paint("#74766f", 0.45), tag: paint("#f0682a", 0.6), pilot: paint("#77695c", 0.7),
  ctaBlue: paint("#1668b3", 0.4), ctaRed: paint("#cf2a33", 0.45), ctaWhite: paint("#f3f4f2", 0.4), number: paint("#1d1e20", 0.5), accessBlue: paint("#2f6fb5", 0.45), flagBlue: paint("#3c3b6e", 0.5),
  // the destination signs: red for the Red Line, the letters white; the run number's amber
  ctaSign: { color: "#e0202c", metallic: 0, roughness: 0.3 }, ctaLed: { color: "#fff6ee", metallic: 0, roughness: 0.3 }, ctaRun: { color: "#ffae35", metallic: 0, roughness: 0.3 },
  ctaAmber: { color: "#f09a25", roughness: 0.25 }, ctaMarkerBlue: { color: "#2a6f95", roughness: 0.25 }, ctaClear: { color: "#dfe2dd", roughness: 0.2 },
  ctaTailRim: paint("#8d9090", 0.3),
} satisfies Record<string, MaterialSpec>;

/** The body between its two caps, for the shell; its knots are those of CTA_SIDE and CTA_ROOF. */
export function ctaSection(): SliceBody {
  const k = (v: number) => () => v, [foot, floor, low, mid] = CTA_SIDE;
  return {
    length: CTA_BODY, B: k(foot![1]), wl: k(foot![0]), A: k(floor![1]), wa: k(floor![0]), Y: k(low![1]), w: k(low![0]), S: k(mid![1]), C: k(CTA_CROWN), lean: mid![0] / low![0],
    edges: () => [], arc: 1, arcProfile: () => [CTA_SIDE[4]!, ...CTA_ROOF.slice(0, -1)], stations: [CTA_CAP, CTA_BAY, CTA_BODY - CTA_BAY, CTA_BODY - CTA_CAP],
  };
}

// --- laying things on the body ---------------------------------------------------------------------

/** The section's corners with the normal the two facets share at each. */
interface Knot { z: number; y: number; n: Pt }
const knots = (q: readonly Pt[], ends: readonly [Pt | null, Pt | null]): Knot[] => {
  const facet = (i: number): Pt => { const a = q[i]!, b = q[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  return q.map((p, i) => {
    const a = facet(Math.max(0, i - 1)), b = facet(Math.min(q.length - 2, i)), l = Math.hypot(a[0] + b[0], a[1] + b[1]);
    const own = i === 0 ? ends[0] : i === q.length - 1 ? ends[1] : null;
    return { z: p[0], y: p[1], n: own ?? [(a[0] + b[0]) / l, (a[1] + b[1]) / l] };
  });
};
const SIDE = knots(CTA_SIDE, [null, null]), ROOF = knots(CTA_ROOF, [null, [0, 1]]);

/** What is left of an outline on one side of a line across its second coordinate. */
function cut(poly: readonly Pt[], at: number, keep: number): Pt[] {
  const out: Pt[] = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]!, p = (a[1] - at) * keep, q = (b[1] - at) * keep;
    if (p >= 0) out.push(a);
    if ((p > 0 && q < 0) || (p < 0 && q > 0)) { const t = p / (p - q); out.push([a[0] + (b[0] - a[0]) * t, at]); }
  });
  return out;
}

/** The point p off the side s at (d, y). */
export function sideAtY(s: number, d: number, y: number, p = 0): Vec3 {
  let i = 0;
  while (i + 2 < SIDE.length && SIDE[i + 1]!.y < y) i++;
  const a = SIDE[i]!, b = SIDE[i + 1]!, t = (y - a.y) / (b.y - a.y), w = 1 - t;
  return [ctaX(d), y + (a.n[1] * w + b.n[1] * t) * p, s * (a.z * w + b.z * t + (a.n[0] * w + b.n[0] * t) * p)];
}

/** A convex outline in (d, y) laid on the side s, p off it: cut along the section's corners and lifted along the normal both facets share there, so that nothing below shows along them; `face` -1 turns it into the car. */
export function onSide(m: MeshBuilder, mat: string, s: number, poly: readonly Pt[], p: number, face = 1): void {
  const lo = Math.min(...poly.map((q) => q[1])), hi = Math.max(...poly.map((q) => q[1]));
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const a = SIDE[i]!, b = SIDE[i + 1]!;
    if ((b.y <= lo + 1e-6 && i + 2 < SIDE.length) || (a.y >= hi - 1e-6 && i > 0)) continue;
    const part = cut(cut(poly, i ? a.y : -9, 1), i + 2 < SIDE.length ? b.y : 9, -1);
    const tris: Vec3[] = [];
    for (let k = 1; k + 1 < part.length; k++) {
      const q = part[0]!, r = part[k]!, t = part[k + 1]!;
      if (Math.abs((r[0] - q[0]) * (t[1] - q[1]) - (t[0] - q[0]) * (r[1] - q[1])) < 1e-8) continue;
      for (const v of [q, r, t]) { const w = (v[1] - a.y) / (b.y - a.y); tris.push([ctaX(v[0]), v[1] + (a.n[1] * (1 - w) + b.n[1] * w) * p, s * (a.z + (b.z - a.z) * w + (a.n[0] * (1 - w) + b.n[0] * w) * p)]); }
    }
    if (tris.length) m.facets(mat, tris, [0, 0, s * face]);
  }
}

/** A plate on the side: its face p1 off it, its edges running down to p0. */
export function sidePlate(m: MeshBuilder, mat: string, s: number, poly: readonly Pt[], p0: number, p1: number): void {
  onSide(m, mat, s, poly, p1);
  const cx = poly.reduce((t, q) => t + q[0], 0) / poly.length, cy = poly.reduce((t, q) => t + q[1], 0) / poly.length;
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-6) return;
    // broken at the section's corners like the face
    const ts = [0, 1];
    for (const k of SIDE) { const t = (k.y - a[1]) / (b[1] - a[1] || 1e9); if (t > 1e-6 && t < 1 - 1e-6) ts.push(t); }
    ts.sort((p, q) => p - q);
    let n: Pt = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    if (n[0] * ((a[0] + b[0]) / 2 - cx) + n[1] * ((a[1] + b[1]) / 2 - cy) < 0) n = [-n[0], -n[1]];
    for (let j = 0; j + 1 < ts.length; j++) {
      const P = (t: number, p: number) => sideAtY(s, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, p);
      const q = [P(ts[j]!, p0), P(ts[j + 1]!, p0), P(ts[j + 1]!, p1), P(ts[j]!, p1)];
      m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [-n[0], n[1], 0]);
    }
  });
}

/** A convex outline in (d, z) laid on the roof, p off it, cut and lifted as on the side. */
export function onRoof(m: MeshBuilder, mat: string, poly: readonly Pt[], p: number): void {
  for (const s of [1, -1]) {
    const half = cut(poly.map((q): Pt => [q[0], q[1] * s]), 0, 1);
    for (let i = 0; i + 1 < ROOF.length; i++) {
      const a = ROOF[i]!, b = ROOF[i + 1]!, part = cut(cut(half, b.z, 1), a.z, -1);
      const tris: Vec3[] = [];
      for (let k = 1; k + 1 < part.length; k++) {
        const q = part[0]!, r = part[k]!, t = part[k + 1]!;
        if (Math.abs((r[0] - q[0]) * (t[1] - q[1]) - (t[0] - q[0]) * (r[1] - q[1])) < 1e-8) continue;
        for (const v of [q, r, t]) { const w = (v[1] - a.z) / (b.z - a.z); tris.push([ctaX(v[0]), a.y + (b.y - a.y) * w + (a.n[1] * (1 - w) + b.n[1] * w) * p, s * (v[1] + (a.n[0] * (1 - w) + b.n[0] * w) * p)]); }
      }
      if (tris.length) m.facets(mat, tris, [0, 1, 0]);
    }
  }
}

/** The point p off the roof at (d, z). */
export function roofAt(d: number, z: number, p = 0): Vec3 {
  const q = Math.abs(z);
  let i = 0;
  while (i + 2 < ROOF.length && ROOF[i + 1]!.z > q) i++;
  const a = ROOF[i]!, b = ROOF[i + 1]!, t = (q - a.z) / (b.z - a.z), w = 1 - t;
  return [ctaX(d), a.y + (b.y - a.y) * t + (a.n[1] * w + b.n[1] * t) * p, Math.sign(z) * (q + (a.n[0] * w + b.n[0] * t) * p)];
}

/** Lettering as triangles in (a, y): centred on a0, `dir` the sign a grows with to the reader's right. The stroke font has no small w: a capital one drawn lower stands for it. */
export function letters(text: string, a0: number, dir: number, y: number, h: number, w: number, gap: number, stroke: number): Pt[][] {
  const half = strokeWidth(text, w, gap) / 2, out: Pt[][] = [];
  [...text].forEach((ch, i) => {
    const t = ch === "w" ? strokeText("W", i * (w + gap) - half, y, h * 0.72, w, gap, false, stroke) : strokeText(ch, i * (w + gap) - half, y, h, w, gap, false, stroke);
    for (let k = 0; k + 2 < t.length; k += 3) out.push([t[k]!, t[k + 1]!, t[k + 2]!].map(([u, v]): Pt => [a0 + dir * u, v]));
  });
  return out;
}
