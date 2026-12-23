// The cars of the E4 Max behind the nose (shinkansenE4Nose.ts): the skirt turning in under the lower
// deck and cut open over the bogies, the framed doors with their tall windows, the bars in the wide
// windows, the end sections with their toilet windows, machine hatches and louvres, the bolted roof
// covers at the car ends, the crossed-arm pantograph, the logos and running numbers. See
// docs/models/shinkansen.md, "The E4 Max".
//
// Measured on E453-113, E455-113, E456-113, E458-13, E455-13 and E444-13, all side on at Kumagaya
// (assets/shinkansen-e4/SOURCES.md), by a projective fit over the door heights, the line and the body's
// ends; the six cars agree within 5 cm. d metres run back from the body's front end.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import { extrude } from "./dieselParts.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { halfSlice, sliceHalf, type SliceBody } from "./sliceBody.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { insulator } from "./czElectricKit.ts";
import { liftable } from "./liftable.ts";
import { openable, plugMove } from "./doors.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import type { At } from "./eurostar373Skin.ts";
import { BODY, flankZ, roundRect, SKIRT } from "./shinkansenE4Nose.ts";

/** What the kit tells a car's fittings. */
interface Car { end: boolean; length: number; trucks: readonly number[]; rearEndCar?: boolean }

/** The sides' paint. */
export const BANDS: ReadonlyArray<readonly [number, number, string]> = [[0, 2.09, "blue"], [2.09, 2.39, "line"], [2.39, 9, "white"]];
const bandAt = (y: number): string => BANDS.find(([a, b]) => y >= a && y < b)![2];
/** The passenger doors: width, sill and head, the window. */
export const DOOR = { w: 1.06, y: [1.245, 3.1] as const, glass: [2.22, 2.93] as const, glassW: 0.42 } as const;
/** The window rows of both decks, sill and head. */
export const DECKS = [[1.23, 1.73], [3.02, 3.67]] as const;
/** The body lengths of an end car behind its nose and of an intermediate car. */
export const END = 25.7 - 0.25 - 11.5, MID = 25 - 0.5;

/** A point of the shell's side at (d, y), `proud` off it. */
const skinAt = (b: SliceBody, X: At, s: number, proud: number) => ([d, y]: Pt): Vec3 => [X(d), y, s * (sliceHalf(b, d, y) + proud)];
const fan = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let k = 1; k + 1 < p.length; k++) out.push(p[0]!, p[k]!, p[k + 1]!); return out; };
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]];
/** The band between an outline and the same one drawn `w` further in (the same number of points). */
const between = (o: readonly Pt[], i: readonly Pt[]): Pt[] => o.flatMap((p, k): Pt[] => { const j = (k + 1) % o.length; return [p, o[j]!, i[j]!, p, i[j]!, i[k]!]; });
const frame = (d0: number, d1: number, y0: number, y1: number, r: number, w: number): Pt[] => between(roundRect(d0, d1, y0, y1, r), roundRect(d0 + w, d1 - w, y0 + w, y1 - w, Math.max(0.01, r - w)));
/** A convex outline's part between two heights. */
function cutBand(p: readonly Pt[], lo: number, hi: number): Pt[] {
  let q: Pt[] = p.map((v): Pt => [v[0], v[1]]);
  for (const [y, k] of [[lo, 1], [hi, -1]] as const) {
    const out: Pt[] = [];
    for (let i = 0; i < q.length; i++) {
      const a = q[i]!, c = q[(i + 1) % q.length]!, ha = k * (a[1] - y), hc = k * (c[1] - y);
      if (ha >= 0) out.push(a);
      if ((ha > 1e-9 && hc < -1e-9) || (ha < -1e-9 && hc > 1e-9)) out.push([a[0] + ((c[0] - a[0]) * ha) / (ha - hc), y]);
    }
    q = out;
  }
  return q;
}

// ---------------------------------------------------------------------------
// the skirt

const FLANK: readonly Pt[] = [BODY.A, 0.74, 0.58, 0.42, 0.3, SKIRT.y].map((y): Pt => [flankZ(y), y]);
const SKIRT_TOP = BODY.A - 0.02;
/** The skirt's half width at height y, on its own facets. */
const skirtZ = (y: number): number => {
  for (let i = 0; i + 1 < FLANK.length; i++) { const [a, b] = [FLANK[i]!, FLANK[i + 1]!]; if (y >= b[1]) return b[0] + ((a[0] - b[0]) * (y - b[1])) / (a[1] - b[1]); }
  return FLANK[FLANK.length - 1]![0];
};
/** The opening over a bogie from its centre: rounded toward the car's middle, a long curve down toward its end (`out` +1 the rear end). */
const IN = 2.25, OUT = 1.7;
const arch = (c: number, out: number): Pt[] => {
  const p: Pt[] = [[-IN, SKIRT.y], [-2.17, 0.62], [-2.04, 0.75], [-1.8, 0.8], [1.12, 0.79], [1.3, 0.73], [1.43, 0.6], [OUT, SKIRT.y]];
  const q = p.map(([d, y]): Pt => [c + out * d, y]);
  return out > 0 ? q : q.reverse();
};

function skirts(m: MeshBuilder, X: At, L: number, bogies: readonly Pt[], nosed: boolean): void {
  // an end car's runs on into the nose's lower body
  const e = Math.sign(X(0) - X(1)), from = nosed ? 0 : 0.01, end = L - 0.01, T = 0.05;
  const rough: Pt[] = [[from, SKIRT.y], ...bogies.flatMap(([c, out]) => arch(c, out)), [end, SKIRT.y]], path: Pt[] = [rough[0]!];
  // the openings' edges cut at the skirt's own facets, so that they lie on them
  for (let i = 0; i + 1 < rough.length; i++) {
    const a = rough[i]!, b = rough[i + 1]!, cuts = FLANK.map((q) => q[1]).filter((y) => (y - a[1]) * (y - b[1]) < -1e-6).map((y) => (y - a[1]) / (b[1] - a[1])).sort((p, q) => p - q);
    for (const t of cuts) path.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    path.push(b);
  }
  m.scope("skirts", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < path.length; i++) {
        const [a, b] = [path[i]!, path[i + 1]!];
        if (b[0] - a[0] < 1e-6) continue;
        // the skirt's own facets over the line a - b
        for (let k = 0; k + 1 < FLANK.length; k++) {
          const [p, q] = [FLANK[k]!, FLANK[k + 1]!], poly: Pt[] = [[a[0], p[1]], [b[0], p[1]], [b[0], q[1]], [a[0], q[1]]];
          const over = ([d, y]: Pt): number => y - (a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0])), cut: Pt[] = [];
          for (let j = 0; j < 4; j++) {
            const u = poly[j]!, v = poly[(j + 1) % 4]!, hu = over(u), hv = over(v);
            if (hu >= -1e-9) cut.push(u);
            if ((hu > 1e-9 && hv < -1e-9) || (hu < -1e-9 && hv > 1e-9)) { const t = hu / (hu - hv); cut.push([u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]); }
          }
          if (cut.length < 3) continue;
          const at = ([d, y]: Pt): Vec3 => [X(d), y, s * skirtZ(y)], tris: Vec3[] = [];
          for (let j = 1; j + 1 < cut.length; j++) if (Math.abs((cut[j]![0] - cut[0]![0]) * (cut[j + 1]![1] - cut[0]![1]) - (cut[j + 1]![0] - cut[0]![0]) * (cut[j]![1] - cut[0]![1])) > 1e-7) tris.push(at(cut[0]!), at(cut[j]!), at(cut[j + 1]!));
          if (tris.length) m.facets("skirtG", tris, [0, q[0] - p[0], s * (p[1] - q[1])]);
        }
        // round the openings: the edge's thickness, the dark inner face
        const o = (p: Pt, z: number): Vec3 => [X(p[0]), p[1], s * z], za = skirtZ(a[1]), zb = skirtZ(b[1]), dx = X(b[0]) - X(a[0]), dy = b[1] - a[1];
        m.facets("skirtG", [o(a, za), o(b, zb), o(b, zb - T), o(a, za), o(b, zb - T), o(a, za - T)], dx > 0 ? [dy, -dx, 0] : [-dy, dx, 0]);
        if (a[1] === SKIRT.y && b[1] === SKIRT.y) continue;
        const top = (d: number): Vec3 => [X(d), SKIRT_TOP, s * (FLANK[0]![0] - T)];
        m.facets("under", [o(a, za - T), o(b, zb - T), top(b[0]), o(a, za - T), top(b[0]), top(a[0])], [0, 0, -s]);
      }
      // its hollow closed at the car's ends and beside each opening
      for (const [d, k] of [...(nosed ? [] : [[from, e] as Pt]), [end, -e], ...bogies.flatMap(([c, out]): Pt[] => [[c - (out > 0 ? IN : OUT) - 0.005, -e], [c + (out > 0 ? OUT : IN) + 0.005, e]])] as const) {
        const tris: Vec3[] = [], P = (z: number, y: number): Vec3 => [X(d), y, s * z];
        for (let i = 0; i + 1 < FLANK.length; i++) { const [p, q] = [FLANK[i]!, FLANK[i + 1]!]; tris.push(P(p[0] - 0.002, p[1]), P(q[0] - 0.002, q[1]), P(1.3, q[1]), P(p[0] - 0.002, p[1]), P(1.3, q[1]), P(1.3, p[1])); }
        m.facets("under", tris, [k, 0, 0]);
      }
    }
  });
  // the closed underside between the openings and out to the ends
  m.scope("underfloor", () => {
    let at = 0.02;
    for (const [c, out] of [...bogies, [L + IN, 1] as Pt]) {
      const to = Math.min(end - 0.01, c - (out > 0 ? IN : OUT) - 0.02);
      if (to > at + 0.1) block(m, "under", Math.min(X(at), X(to)), Math.max(X(at), X(to)), SKIRT.y + 0.004, SKIRT_TOP - 0.004, -1.34, 1.34);
      at = c + (out > 0 ? OUT : IN) + 0.02;
    }
  });
}

/** A patch on the skirt, `proud` off it, its rows cut at the skirt's own edges. */
function onSkirt(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, proud = 0.004): void {
  const ys = [y1, ...FLANK.map((p) => p[1]).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6), y0], tris: Vec3[] = [];
  const at = (d: number, y: number): Vec3 => [X(d), y, s * (skirtZ(y) + proud)];
  for (let i = 0; i + 1 < ys.length; i++) tris.push(at(d0, ys[i]!), at(d1, ys[i]!), at(d1, ys[i + 1]!), at(d0, ys[i]!), at(d1, ys[i + 1]!), at(d0, ys[i + 1]!));
  m.facets(mat, tris, [0, -0.1, s]);
}
/** A louvred cover on the skirt. */
function grille(m: MeshBuilder, X: At, s: number, d0: number, d1: number, y0: number, y1: number, n = 7): void {
  onSkirt(m, X, s, "slot", d0, d1, y0, y1, 0.003);
  for (let i = 0; i < n; i++) { const y = y0 + ((y1 - y0) * (i + 0.5)) / n; onSkirt(m, X, s, "louvre", d0 + 0.02, d1 - 0.02, y - 0.015, y + 0.015, 0.008); }
}

// ---------------------------------------------------------------------------
// the bogie

/** The bolsterless bogie between the skirts: 910 mm wheels 2.5 m apart, a deep frame dropped between them, air springs, a motor and a gearbox on each axle, yaw dampers. */
export function drawBogie(m: MeshBuilder, xc: number): void {
  const R = 0.455, ay = R * Math.cos(Math.PI / 16);
  for (const dx of [-1.25, 1.25]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.085, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "steel", "z", ngon(16, R, Math.PI / 16, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(12, R * 0.82, 0, x, ay), side(s, 0.8, 0.82));
      extrude(m, "bogie", "z", ngon(8, 0.17, Math.PI / 8, x, ay), side(s, 0.82, 1.14));
    }
    extrude(m, "bogie", "z", ngon(8, 0.25, 0, x + (dx > 0 ? -0.5 : 0.5), ay + 0.05), [-0.42, 0.42]);
    extrude(m, "bogie", "z", ngon(8, 0.29, 0, x, ay), [0.42, 0.62]);
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.9, 1.08), hi: Ring = [[xc - 1.68, 0.74], [xc - 1.0, 0.8], [xc - 0.6, 0.72], [xc + 0.6, 0.72], [xc + 1.0, 0.8], [xc + 1.68, 0.74]], lo: Ring = [[xc - 1.68, 0.58], [xc - 1.0, 0.56], [xc - 0.6, 0.4], [xc + 0.6, 0.4], [xc + 1.0, 0.56], [xc + 1.68, 0.58]];
      plate(m, "bogie", hi, lo, z[0], z[1]);
      m.prism("spring", ngon(10, 0.25, 0, xc, s * 1.0), 0.715, 0.88);
      block(m, "bogie", xc - 0.26, xc + 0.26, 0.62, 0.716, ...side(s, 0.75, 1.26));
      m.rod("spring", [xc - 0.4, 0.6, s * 1.2], [xc + 0.85, 0.6, s * 1.2], 0.055, 8);
      block(m, "bogie", xc + 0.82, xc + 0.94, 0.54, 0.86, ...side(s, 1.08, 1.27));
      // the brake calipers over the wheels' inner edges
      for (const dx of [-0.72, 0.72]) block(m, "bogie", xc + dx - 0.1, xc + dx + 0.1, 0.36, 0.66, ...side(s, 0.64, 0.86));
    }
    for (const dx of [-0.32, 0.32]) block(m, "bogie", xc + dx - 0.09, xc + dx + 0.09, 0.46, 0.68, -0.92, 0.92);
  });
}

// ---------------------------------------------------------------------------
// doors, windows, hatches

/** A passenger door in place of the kit's (CarDef.drawDoor): rounded corners in a bright frame, the bands running on over the leaf, a tall round-ended window. */
export function drawDoor(m: MeshBuilder, b: SliceBody, X: At, s: number, d0: number, d1: number, _i: number): boolean {
  const [y0, y1] = DOOR.y, r = 0.09, leaf = roundRect(d0, d1, y0, y1, r), n = leaf.length / 4, dm = (d0 + d1) / 2, w = DOOR.glassW / 2;
  const put = (mm: MeshBuilder, mat: string, tris: readonly Pt[], proud: number): void => mm.facets(mat, tris.map(skinAt(b, X, s, proud)), [0, 0.01, s]);
  // the side's paint in the corners of the square opening
  m.scope("corners", () => [[d1, y0], [d1, y1], [d0, y1], [d0, y0]].forEach(([d, y], k) => {
    const arc = leaf.slice(k * n, (k + 1) * n), tris: Pt[] = [];
    for (let i = 0; i + 1 < arc.length; i++) tris.push([d!, y!], arc[i]!, arc[i + 1]!);
    put(m, bandAt(y!), tris, 0.004);
  }));
  m.scope("frame", () => put(m, "doorFrame", between(roundRect(d0 - 0.035, d1 + 0.035, y0 - 0.035, y1 + 0.035, r + 0.035), roundRect(d0 + 0.004, d1 - 0.004, y0 + 0.004, y1 - 0.004, r)), 0.007));
  openable(m, (mm, open) => mm.moved(plugMove(open, s, (dm < b.length / 2 ? 1 : -1) * (X(d1) - X(d0))), () => {
    mm.scope("leaf", () => {
      const own = roundRect(d0 + 0.005, d1 - 0.005, y0 + 0.005, y1 - 0.005, r);
      for (const [a, c, mat] of BANDS) {
        const poly = cutBand(own, Math.max(a, y0), Math.min(c, y1));
        if (poly.length > 2) mm.slab(mat, poly.map(skinAt(b, X, s, 0.0085)), [0, 0, -s * 0.004]);
      }
      put(mm, "paneFrame", fan(roundRect(dm - w, dm + w, DOOR.glass[0], DOOR.glass[1], 0.17)), 0.0105);
    });
    mm.scope("glass", () => put(mm, "glass", fan(roundRect(dm - w + 0.025, dm + w - 0.025, DOOR.glass[0] + 0.025, DOOR.glass[1] - 0.025, 0.145)), 0.013));
  }));
  return true;
}

/** What stands in a car's end section: toilet or saloon windows across the line, a machine hatch, the hatch with louvres in its leaves, nothing. */
export type EndSection = "toilets" | "windows" | "hatch" | "louvred hatch" | "blank" | "one window";
const HATCH = [22.14, 24.36] as const, SPLIT = [23.07, 23.27] as const;

/** Draws an end section on side s, its places given as at an intermediate car's rear end; `at` turns them to the car's own d. */
function endSection(m: MeshBuilder, b: SliceBody, X: At, s: number, kind: EndSection, at: (d: number) => number): void {
  const put = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map(([d, y]): Pt => [at(d), y]).map(skinAt(b, X, s, proud)), [0, 0.01, s]);
  if (kind === "toilets" || kind === "windows" || kind === "one window") {
    const spans: readonly Pt[] = kind === "toilets" ? [[21.28, 21.94], [22.24, 22.92], [23.22, 23.91]] : kind === "windows" ? [[21.36, 21.98], [22.34, 22.94], [23.31, 23.91]] : [[21.85, 22.47]];
    m.scope("windows", () => spans.forEach(([a, c]) => {
      put("paneFrame", fan(roundRect(a, c, 1.99, 2.64, 0.1)), 0.005);
      put("glass", fan(roundRect(a + 0.035, c - 0.035, 2.025, 2.605, 0.075)), 0.009);
    }));
    return;
  }
  if (kind === "blank") return;
  const [a, c] = HATCH, [p, q] = SPLIT, [y0, y1] = [1.2, 3.46];
  m.scope("hatch", () => {
    put("paneFrame", frame(a, c, y0, y1, 0.09, 0.032), 0.005);
    for (const d of [p, q]) put("paneFrame", rect(d - 0.016, d + 0.016, y0 + 0.032, y1 - 0.032), 0.005);
    // leaves a panel within the first, or louvres in both
    if (kind === "hatch") put("seam", frame(a + 0.07, p - 0.06, 2.26, 3.32, 0.03, 0.01), 0.005);
    else for (const [u, v] of [[a + 0.16, p - 0.14], [q + 0.16, c - 0.16]] as const) {
      put("vent", rect(u, v, 2.4, 3.22), 0.005);
      for (let i = 0; i < 9; i++) { const y = 2.42 + i * 0.09; put("white", rect(u + 0.02, v - 0.02, y + 0.018, y + 0.068), 0.01); }
    }
  });
}

/** Beside a door toward the car's end: the seat display and the no-smoking sign; toward its middle two square hatches low on the side. `k` the way to the car's middle. */
function doorSigns(m: MeshBuilder, b: SliceBody, X: At, s: number, [a, c]: Pt, k: number, place: number): void {
  const mid = k > 0 ? c : a, end = k > 0 ? a : c, put = (mat: string, tris: readonly Pt[], proud = 0.004): void => m.facets(mat, tris.map(skinAt(b, X, s, proud)), [0, 0.01, s]);
  const span = (from: number, u0: number, u1: number, y0: number, y1: number): Pt[] => rect(from + Math.min(u0, u1), from + Math.max(u0, u1), y0, y1);
  put("display", span(end, -k * 0.25, -k * 0.39, 2.89, 3.03));
  if (place > 0) {
    const t = String(place), e = Math.sign(X(0) - X(1)) * s, w = 0.045;
    put("signText", strokeText(t, 0, 2.925, 0.07, w, 0.02, false, 0.014).map(([u, v]): Pt => [end - k * 0.32 + e * (w / 2 - u), v]), 0.008);
  }
  put("sign", fan(ringOf(end - k * 0.17, 2.96, 0.035)));
  for (const u of [0.42, 0.9]) { const [p, q] = [mid + k * u, mid + k * (u + 0.31)], [d0, d1] = [Math.min(p, q), Math.max(p, q)]; put("seam", frame(d0, d1, 1.26, 1.52, 0.03, 0.011)); }
  // the rain strip over the door
  m.rod("doorFrame", skinAt(b, X, s, 0.006)([a - 0.1, 3.165]), skinAt(b, X, s, 0.006)([c + 0.1, 3.165]), 0.013, 4);
}
const ringOf = (d: number, y: number, r: number, n = 8): Pt[] => Array.from({ length: n }, (_, i): Pt => [d + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]);

// ---------------------------------------------------------------------------
// the roof

/** The bolted covers over the roof at a car's end, d0 its edge toward the middle, d1 at the car's end, `seams` across it. */
function roofCover(m: MeshBuilder, b: SliceBody, X: At, d0: number, d1: number, seams: readonly number[]): void {
  const h = halfSlice(b, (d0 + d1) / 2), arc: Pt[] = h.slice(h.findIndex((p) => p[1] > 3.95) - 1), foot = 3.95;
  const z0 = arc[0]![0] + ((arc[1]![0] - arc[0]![0]) * (foot - arc[0]![1])) / (arc[1]![1] - arc[0]![1]), pts: Pt[] = [[z0, foot], ...arc.slice(1)];
  // strips over the roof's own facets, lifted along each facet's normal
  const strip = (a: number, c: number, from: Pt, to: Pt, s: number, mat: string, up: number): void => {
    const n: Pt = [-(to[1] - from[1]), to[0] - from[0]], l = -Math.hypot(n[0], n[1]), o: Pt = [(n[0] / l) * up, (n[1] / l) * up];
    const P = (d: number, p: Pt): Vec3 => [X(d), p[1] + o[1], s * (p[0] + o[0])];
    m.facets(mat, [P(a, from), P(c, from), P(c, to), P(a, from), P(c, to), P(a, to)], [0, o[1], s * o[0]]);
  };
  m.scope("roof cover", () => {
    for (const s of [1, -1]) {
      for (const d of seams) for (let i = 0; i + 1 < pts.length; i++) strip(d - 0.018, d + 0.018, pts[i]!, pts[i + 1]!, s, "coverSeam", 0.004);
      const low: Pt = [pts[0]![0] + (pts[1]![0] - pts[0]![0]) * 0.1, pts[0]![1] + (pts[1]![1] - pts[0]![1]) * 0.1];
      const cuts = [d0, ...seams.flatMap((d) => [d - 0.018, d + 0.018]), d1].filter((d) => d >= d0 - 1e-9 && d <= d1 + 1e-9).sort((p, q) => p - q);
      for (let i = 0; i + 1 < cuts.length; i++) if (!seams.some((d) => Math.abs((cuts[i]! + cuts[i + 1]!) / 2 - d) < 1e-6) && cuts[i + 1]! - cuts[i]! > 1e-6) strip(cuts[i]!, cuts[i + 1]!, pts[0]!, low, s, "coverSeam", 0.004);
    }
  });
}

/** The bright metal rims round a car's inner end, between the cars' sides. */
function endRim(m: MeshBuilder, X: At, d: number, out: number): void {
  const e = Math.sign(X(0) - X(1)), x0 = X(d), x1 = X(d) - e * out * 0.1;
  m.scope("end rim", () => { for (const s of [1, -1]) block(m, "rim", Math.min(x0, x1), Math.max(x0, x1), 1.02, 3.72, ...side(s, 1.36, 1.52)); });
}

/** The crossed-arm pantograph: each pair of lower arms crosses to the far side's knee, thin upper arms close over it; raised a `liftable` mechanism. */
export function crossedPantograph(m: MeshBuilder, x: number, roofY: number, raised: boolean): void {
  const baseY = roofY + 0.3, low = 1.42, high = 0.99, hinge = 0.32;
  m.scope("insulators", () => { for (const dx of [-0.72, 0.72]) for (const z of [-0.5, 0.5]) insulator(m, x + dx, z, roofY - 0.02, baseY - 0.05); });
  m.scope("base", () => {
    for (const z of [-0.5, 0.5]) block(m, "pantograph", x - 0.9, x + 0.9, baseY - 0.05, baseY + 0.02, z - 0.045, z + 0.045);
    for (const dx of [-hinge, hinge]) block(m, "pantograph", x + dx - 0.045, x + dx + 0.045, baseY - 0.045, baseY + 0.055, -0.56, 0.56);
    for (const dx of [-0.85, 0.85]) block(m, "pantograph", x + dx - 0.03, x + dx + 0.03, baseY - 0.045, baseY + 0.01, -0.46, 0.46);
  });
  const draw = (mm: MeshBuilder, lift: number): void => {
    const hgt = 0.2 + (RAIL_COLLECTOR_TOP - 0.05 - baseY - 0.2) * lift;
    // the knee: `low` from the hinge on the far side, `high` from the head's joint
    let y = 0.02, yb = hgt;
    const reach = (h: number): number => Math.sqrt(Math.max(0, low * low - h * h)) - hinge, over = (h: number): number => 0.1 + Math.sqrt(Math.max(0, high * high - (hgt - 0.05 - h) ** 2));
    for (let i = 0; i < 40; i++) { const h = (y + yb) / 2; if (reach(h) > over(h)) y = h; else yb = h; }
    const w = reach(y), kneeY = baseY + 0.03 + y, top = baseY + hgt;
    mm.scope("arms", () => {
      for (const k of [-1, 1]) for (const s of [-1, 1]) {
        mm.rod("pantograph", [x - k * hinge, baseY + 0.03, s * (0.44 + 0.03 * k)], [x + k * w, kneeY, s * (0.4 + 0.03 * k)], 0.032, 6);
        mm.rod("pantograph", [x + k * w, kneeY, s * 0.4], [x + k * 0.1, top - 0.02, s * 0.2], 0.02, 6);
      }
      for (const k of [-1, 1]) mm.rod("pantograph", [x + k * w, kneeY, -0.46], [x + k * w, kneeY, 0.46], 0.024, 6);
    });
    mm.scope("head", () => {
      block(mm, "pantograph", x - 0.14, x + 0.14, top - 0.05, top - 0.005, -0.3, 0.3);
      for (const dx of [-0.13, 0.13]) {
        block(mm, "carbon", x + dx - 0.03, x + dx + 0.03, top, top + 0.05, -0.55, 0.55);
        for (const s of [-1, 1]) { mm.rod("pantograph", [x + dx, top + 0.025, s * 0.55], [x + dx, top + 0.01, s * 0.78], 0.022, 6); mm.rod("pantograph", [x + dx, top + 0.01, s * 0.78], [x + dx, top - 0.14, s * 0.95], 0.022, 6); }
      }
    });
  };
  if (raised) liftable(m, "pantograph", draw);
  else draw(m, 0);
}

// ---------------------------------------------------------------------------
// the logos: u runs back from the logo's front edge on the side it is drawn for, the birds flying to the nose

/** A point of the logo's photograph (E4 P5 at Takasaki, 412 px to the metre) as [u, y]. */
const shot = (list: readonly number[]): Pt[] => { const out: Pt[] = []; for (let i = 0; i < list.length; i += 2) out.push([(1294 - list[i]!) / 412, 2.39 + (695 - list[i + 1]!) / 412]); return out; };
/** Three crested ibises, traced: each outline a fan from its first point, `tip` the pale ends that show between the feathers. */
interface Ibis { tip: ReadonlyArray<readonly Pt[]>; far: readonly Pt[]; wing: readonly Pt[]; body: readonly Pt[]; head: Pt }
const BIRDS: readonly Ibis[] = [
  {
    tip: [shot([1020, 230, 934, 200, 945, 150, 990, 108, 1030, 83, 1060, 77, 1090, 90, 1106, 112, 1106, 230])], far: [],
    wing: shot([970, 482, 880, 494, 860, 440, 870, 380, 920, 290, 935, 240, 940, 196, 950, 152, 968, 172, 985, 118, 1003, 148, 1022, 96, 1040, 134, 1050, 84, 1067, 124, 1076, 84, 1088, 130, 1103, 112, 1105, 230, 1090, 300, 1060, 370, 1052, 430, 1060, 472]),
    body: shot([763, 545, 772, 532, 880, 492, 950, 466, 1060, 468, 1100, 492, 1135, 502, 1172, 497, 1175, 530, 1100, 535, 1060, 540, 1000, 558, 940, 562, 850, 548, 785, 562, 770, 558]), head: [1172, 513],
  },
  {
    tip: [shot([630, 540, 580, 535, 595, 590, 620, 615, 650, 626, 684, 612, 692, 538]), shot([700, 360, 680, 375, 684, 396, 710, 408, 735, 416, 766, 398, 757, 360])],
    far: shot([700, 327, 650, 328, 662, 362, 684, 376, 690, 394, 700, 380, 712, 404, 720, 384, 735, 408, 741, 384, 752, 402, 764, 396, 740, 322]),
    wing: shot([570, 326, 490, 325, 505, 380, 570, 480, 582, 540, 602, 598, 618, 552, 634, 616, 645, 556, 658, 612, 666, 552, 682, 604, 690, 540, 688, 420, 650, 328]),
    body: shot([640, 255, 590, 262, 450, 304, 433, 308, 440, 320, 490, 325, 600, 335, 650, 328, 690, 318, 715, 325, 755, 316, 755, 292, 715, 290, 675, 262]), head: [762, 304],
  },
  {
    tip: [shot([290, 420, 236, 430, 224, 415, 225, 370, 245, 335, 270, 323, 310, 332, 335, 365]), shot([360, 350, 330, 345, 314, 332, 325, 308, 370, 292, 405, 312, 407, 345])],
    far: shot([372, 440, 340, 372, 319, 332, 340, 342, 340, 306, 358, 330, 364, 297, 378, 326, 389, 299, 398, 330, 404, 316, 411, 380, 405, 450, 385, 520, 386, 556, 375, 500]),
    wing: shot([320, 575, 262, 585, 250, 520, 245, 440, 229, 415, 246, 404, 229, 384, 251, 377, 241, 351, 264, 360, 260, 330, 281, 350, 286, 328, 299, 348, 310, 335, 345, 385, 372, 440, 375, 500, 386, 556]),
    body: shot([187, 630, 200, 612, 260, 585, 300, 570, 385, 556, 420, 575, 468, 577, 470, 602, 420, 604, 390, 605, 330, 628, 280, 632, 200, 640]), head: [474, 586],
  },
];
/** A bill from the head's front, in the photograph's px. */
const BILL: readonly number[] = [13, -6, 13, 9, 56, 28, 85, 46, 60, 18];

type Bar = readonly [number, number, number, number, number];
const sheared = (u: number, v: number, lean: number): Pt => [u + v * lean, v];

/** "Max" in slanted letters: thick and thin bars [u0, v0, u1, v1, width] of a unit height. */
const MAX_TEXT: readonly Bar[] = [
  [0.05, 0, 0.17, 1, 0.07], [0.17, 1, 0.44, 0, 0.17], [0.44, 0, 0.78, 1, 0.07], [0.78, 1, 0.86, 0, 0.17],
  [1.12, 0.62, 1.42, 0.62, 0.09], [1.42, 0.65, 1.44, 0, 0.14], [1.08, 0.12, 1.12, 0.36, 0.12], [1.1, 0.4, 1.42, 0.42, 0.07], [1.1, 0.05, 1.42, 0.1, 0.07],
  [1.62, 0.66, 1.98, 0, 0.17], [1.6, 0, 1.98, 0.66, 0.07],
];
const bars = (list: readonly Bar[], h: number, u: number, v: number, lean: number): Pt[] => list.flatMap(([u0, v0, u1, v1, w]): Pt[] => {
  // wide along the line of writing where the stroke stands, across it where it lies
  const lies = Math.abs(v1 - v0) < 0.2, a = lies ? 0 : w / 2, c = lies ? w / 2 : 0;
  const P = (p: number, q: number): Pt => { const [x, y] = sheared(p, q, lean); return [u + x * h, v + y * h]; };
  const q: Pt[] = [P(u0 - a, v0 - c), P(u0 + a, v0 + c), P(u1 + a, v1 + c), P(u1 - a, v1 - c)];
  return [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!];
});

/** The big yellow-shadowed "Max" of the first livery [u, y], read forward: outlines of the letters, 2.2 m long. */
const BIG_M: ReadonlyArray<readonly Pt[]> = [
  [[0, 2.44], [0.17, 2.44], [0.25, 3.02], [0.25, 3.68]], [[0.25, 3.02], [0.46, 2.76], [0.46, 2.93], [0.25, 3.68]],
  [[0.46, 2.76], [0.62, 3.02], [0.7, 3.7], [0.46, 2.93]], [[0.62, 3.02], [0.7, 2.44], [0.88, 2.44], [0.7, 3.7]],
];
const BIG_DIAMOND: readonly Pt[] = [[0.42, 2.44], [0.5, 2.7], [0.43, 2.93], [0.35, 2.7]];
const BIG_A: ReadonlyArray<readonly Pt[]> = [
  [[1.26, 2.44], [1.42, 2.44], [1.42, 3.2], [1.26, 3.24]], [[1.26, 3.24], [1.42, 3.2], [1.3, 3.39], [1.14, 3.4]], [[1.14, 3.4], [1.01, 3.34], [1.0, 3.17], [1.26, 3.24]],
  [[1.26, 3.03], [1.26, 2.88], [1.06, 2.78], [0.9, 2.74]], [[0.9, 2.74], [1.06, 2.78], [1.07, 2.62], [0.92, 2.53]], [[0.92, 2.53], [1.07, 2.62], [1.21, 2.57], [1.2, 2.44], [1.02, 2.44]],
];
const BIG_X: ReadonlyArray<readonly Pt[]> = [[[1.46, 3.4], [1.64, 3.4], [2.1, 2.44], [1.92, 2.44]], [[1.95, 3.4], [2.13, 3.4], [1.84, 2.95], [1.75, 2.93]], [[1.46, 2.44], [1.63, 2.44], [1.8, 2.8], [1.7, 2.92]]];

/** The logo behind the rear door of the E453: `ibis` the later one with the birds, else the first livery's big Max. */
function logo(m: MeshBuilder, b: SliceBody, X: At, s: number, d: number, ibis: boolean): void {
  const e = Math.sign(X(0) - X(1)) * s;
  // u along the side toward the rear for the birds; text always reads from left to right
  const put = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map(([u, y]): Pt => [d + u, y]).map(skinAt(b, X, s, proud)), [0, 0.01, s]);
  const reads = (u0: number, len: number) => ([u, y]: Pt): Pt => [e < 0 ? u0 + u : u0 + len - u, y];
  const small = (t: string, at: (p: Pt) => Pt, u: number, y: number, h: number, w: number, mat: string): void => put(mat, strokeText(t, u, y, h, w, w * 0.32, false, h * 0.14).map((p) => at([p[0], p[1]])), 0.005);
  if (ibis) {
    m.scope("ibises", () => BIRDS.forEach((o) => {
      for (const p of o.tip) put("ibisTip", fan(p), 0.004);
      if (o.far.length) put("ibisDark", fan(o.far), 0.0055);
      put("ibis", fan(o.wing), 0.007);
      put("ibis", fan(o.body), 0.0085);
      put("ibisHead", fan(shot(ringOf(o.head[0], o.head[1], 14, 7).flat())), 0.01);
      const b = shot(BILL.map((v, i) => v + o.head[i % 2]!));
      put("beak", [b[0]!, b[1]!, b[2]!, b[0]!, b[2]!, b[4]!, b[4]!, b[2]!, b[3]!], 0.0115);
    }));
    m.scope("Max", () => {
      // the word nearer the nose, the two lines behind it: the photographed side shows the lines first, the other the word
      const word = reads(0, 0.63), lines = reads(0.67, 1.17);
      put("maxShade", bars(MAX_TEXT, 0.235, 0.045, 2.412, 0.14).map(word), 0.0055);
      put("lettering", bars(MAX_TEXT, 0.235, 0.0, 2.412, 0.14).map(word), 0.0075);
      small("MULTI AMENITY EXPRESS", lines, e < 0 ? 0 : 0.35, 2.505, 0.062, 0.0298, "lettering");
      small("JR EAST JAPAN RAILWAY COMPANY", lines, 0, 2.413, 0.05, 0.0308, "lettering");
    });
    return;
  }
  m.scope("Max", () => {
    const at = reads(0, 2.3), all = [...BIG_M, ...BIG_A, ...BIG_X];
    // the shadow of short bars to the letters' right: each outline moved over, cut into stripes
    for (let k = 0; k < 13; k++) { const y = 2.46 + k * 0.095; for (const p of all) { const q = cutBand(p.map(([u, v]): Pt => [u + 0.13, v]), y, y + 0.042); if (q.length > 2) put("line", fan(q).map(at), 0.004 + 0.00015 * (all.indexOf(p) % 7)); } }
    for (const p of all) put("logoBlue", fan(p).map(at), 0.0075);
    put("logoRed", fan(BIG_DIAMOND).map(at), 0.009);
    small("MULTI AMENITY EXPRESS", at, 0.38, 2.29, 0.075, 0.052, "logoBlue");
    small("JR EAST JAPAN RAILWAY COMPANY", at, 0.42, 2.19, 0.05, 0.033, "logoBlue");
  });
}

// ---------------------------------------------------------------------------
// a car's fittings

/** A car: its doors, both decks' window spans, its running number, its place in the train, what its end sections hold. */
export interface CarPlan {
  doors: readonly Pt[];
  rows: readonly [readonly Pt[], readonly Pt[]];
  number: string;
  place: number;
  front?: EndSection;
  rear: EndSection;
  /** A grille in the skirt's rear panel (the motor cars), the small vent high at the front (the pantograph cars). */
  grille?: boolean;
  vent?: boolean;
  /** The logo behind the rear door: the ibises or the big Max. */
  logo?: "ibis" | "max";
  /** The green car's mark beside the upper row, d. */
  green?: number;
}

/** Everything on a car's body. */
export function drawCarFittings(m: MeshBuilder, b: SliceBody, X: At, car: Car, plan: CarPlan): void {
  const L = car.length, [t0, t1] = [car.trucks[0]!, car.trucks[1]!], shift = L - MID;
  skirts(m, X, L, car.end ? [[t1, 1]] : [[t0, -1], [t1, 1]], car.end);
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    const put = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map(skinAt(b, X, s, proud)), [0, 0.01, s]);
    // the bar in the middle of each wide window
    m.scope("window bars", () => plan.rows.forEach((spans, r) => { for (const [a, c] of spans) if (c - a > 1) { const dm = (a + c) / 2, [y0, y1] = DECKS[r]!; put("mullion", rect(dm - 0.011, dm + 0.011, y0 + 0.03, y1 - 0.03), 0.02); } }));
    // under the upper row the seat displays beside its ends and a lamp in its middle
    const up = plan.rows[1], first = up[0]!, last = up[up.length - 1]!;
    put("display", rect(first[0] + 0.12, first[0] + 0.58, 2.7, 2.84), 0.004);
    put("display", rect(last[0] + 0.14, last[0] + 0.42, 2.71, 2.81), 0.004);
    put("slot", fan(ringOf((first[0] + last[1]) / 2, 2.67, 0.022, 6)), 0.004);
    plan.doors.forEach((q) => doorSigns(m, b, X, s, q, (q[0] + q[1]) / 2 < L / 2 ? 1 : -1, plan.place));
    m.scope("rear end", () => endSection(m, b, X, s, plan.rear, (d) => d + shift));
    if (plan.front) m.scope("front end", () => endSection(m, b, X, s, plan.front!, (d) => MID - d));
    if (plan.green !== undefined) put("greenMark", rect(plan.green, plan.green + 0.27, 3.2, 3.49), 0.004);
    if (plan.vent) put("slot", rect(1.64, 1.92, 3.55, 3.7), 0.004);
    m.scope("skirt panels", () => {
      // a panel under each window of the lower deck, over the skirt's edge; the openings over the bogie, the loose panel at each end
      for (const [u, v] of plan.rows[0]) {
        for (const d of [u, v]) { onSkirt(m, X, s, "seam", d - 0.007, d + 0.007, 0.4, 0.868, 0.003); put("seam", rect(d - 0.007, d + 0.007, 0.932, 0.98), 0.004); }
        put("seam", rect(u + 0.007, v - 0.007, 0.968, 0.98), 0.004);
        onSkirt(m, X, s, "seam", u + 0.007, v - 0.007, 0.4, 0.412, 0.003);
      }
      onSkirt(m, X, s, "seam", car.end ? 0.02 : t0 + IN + 0.25, t1 - IN - 0.25, 0.872, 0.882, 0.003);
      for (const [c, out] of car.end ? [[t1, 1]] as const : [[t0, -1], [t1, 1]] as const) {
        const lo = out > 0 ? c + 1.05 : 0.02, hi = out > 0 ? L - 0.02 : c - 1.05;
        onSkirt(m, X, s, "seam", lo, hi, 0.868, 0.884, 0.003);
        const f = c - out * 0.95, g = c - out * 0.42;
        put("slot", rect(f - 0.06, f + 0.06, 0.925, 1.03), 0.004);
        put("slot", rect(Math.min(g, g + out * 0.28), Math.max(g, g + out * 0.28), 0.945, 1.02), 0.004);
      }
      if (plan.grille) grille(m, X, s, L - 1.23, L - 0.4, 0.37, 0.77);
    });
    m.scope("number", () => {
      // small and white in the blue, behind the rear door
      const e = Math.sign(X(0) - X(1)) * s, h = 0.085, w = 0.055, len = strokeWidth(plan.number, w, 0.018), d = plan.doors[plan.doors.length - 1]![1] + 0.14;
      put("numberWhite", strokeText(plan.number, 0, 1.24, h, w, 0.018, false, 0.013).map(([u, v]): Pt => [e < 0 ? d + u : d + len - u, v]), 0.004);
    });
    if (plan.logo) m.scope("logo", () => logo(m, b, X, s, L - (plan.logo === "ibis" ? 2.95 : 2.75), plan.logo === "ibis"));
  });
  roofCover(m, b, X, L - 4.43, L - 0.02, [L - 4.41, L - 2.13, L - 0.73, L - 0.04]);
  endRim(m, X, L, 1);
  if (!car.end) { roofCover(m, b, X, 0.02, 4.7, [0.04, 2.35, 4.68]); endRim(m, X, 0, -1); }
}
