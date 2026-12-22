import { lodBar, lodStack } from './lodAir.ts';
import { lodBlock, LOD_GLASS, LOD_PALETTE, lodPolygon, lodRod } from './lodKit.ts';
// The procedural ships: a Baltic cruise ferry (drawn in cruiseFerry.ts), a Soviet Kometa
// hydrofoil and a white lake passenger motor ship, modelled on the photos in
// assets/<folder>/ and reproducing the hand-authored GLBs of the same names in
// the webapp's model database (rail-island-webapp db/ships/glb). See
// docs/models/ships.md.
//
// Each design keeps its reference's axes, bow direction and bounding box,
// because the webapp's ships.meta.json entry (yaw, draftFrac) was measured off
// that model: the cruise ferry and the hydrofoil lie along +X with the bow at
// +X, the passenger ferry along +Z with the bow at +Z; all float with the keel
// (or the foils) on y = 0 and are centred on the beam.
//
// A hull is a set of cross-sections at stations along the length, joined by
// strips of triangles (`hullShell`): each section runs from the keel up to the
// deck edge, cut at the paint lines (boot topping, the hull colour, a sheer
// stripe), so every band is its own material and a waterline is a real edge.
// Superstructure decks are prisms over plan rings that follow the hull; windows
// are flat panes a few centimetres proud of their wall, one source-tree leaf per
// row. Units are metres. The ids are stored in the game's saved maps, so a
// design is never renamed once shipped.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CatalogFields, ProceduralDesign } from "./design.ts";
import { block } from "./vehicleParts.ts";
import { measureWaterRig } from "./waterRig.ts";
import { cruiseFerry, cruiseFerryLod } from "./cruiseFerry.ts";

// the JS model bundles take a design's builders from this module (jsModel.ts)
export { cruiseFerry, cruiseFerryLod };

const PALETTE: Record<string, MaterialSpec> = {
  // the hydrofoil
  signalRed: { color: "#c0202c", roughness: 0.5 },
  hullWhite: { color: "#e9ebe8", roughness: 0.6 },
  foilDeck: { color: "#8d918c" },
  foilGlass: { color: "#22303b", metallic: 0.2, roughness: 0.15, glass: true },
  foilBlue: { color: "#2d5ca8", metallic: 0.2, roughness: 0.45 },
  // the passenger ferry
  lakeWhite: { color: "#f3f4f1", roughness: 0.6 },
  bootStripe: { color: "#33413f", roughness: 0.6 },
  lakeSteel: { color: "#b8bcbb", metallic: 0.2, roughness: 0.5 },
  lakeDeck: { color: "#9d9e98" },
  glassTinted: { color: "#30474a", metallic: 0.2, roughness: 0.15, glass: true },
  signalGreen: { color: "#3f7d4a", roughness: 0.4 },
};

// --- shared helpers ------------------------------------------------------------------

/** Piecewise-linear interpolation through (x, y) knots sorted by x, clamped at both ends. */
function lerpTable(table: ReadonlyArray<readonly [number, number]>, x: number): number {
  if (x <= table[0]![0]) return table[0]![1];
  for (let i = 1; i < table.length; i++) {
    const [x1, y1] = table[i]!;
    if (x <= x1) {
      const [x0, y0] = table[i - 1]!;
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
    }
  }
  return table[table.length - 1]![1];
}

/** Maps a hull's local (length, height, beam) to the model: the length runs along x or z. */
type Frame = (s: number, y: number, b: number) => Vec3;
const ALONG_X: Frame = (s, y, b) => [s, y, b];
const ALONG_Z: Frame = (s, y, b) => [b, y, s];

const sub3 = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross3 = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * A batch of triangles that all face away from the inside of the model, drawn
 * as `facets` (one source-tree leaf): the hint is their average normal, and a
 * triangle that leans too far from it gets a call of its own, so none is ever
 * flipped the wrong way.
 */
class TriBatch {
  private readonly pts: Vec3[] = [];
  private readonly nrm: Vec3[] = [];
  /** Adds triangle a, b, c, wound so that its normal points along `out`. */
  add(a: Vec3, b: Vec3, c: Vec3, out?: Vec3): void {
    let n = cross3(sub3(b, a), sub3(c, a));
    const l = Math.hypot(n[0], n[1], n[2]);
    if (l < 1e-9) return;
    n = [n[0] / l, n[1] / l, n[2] / l];
    if (out && dot3(n, out) < 0) {
      this.pts.push(a, c, b);
      n = [-n[0], -n[1], -n[2]];
    } else this.pts.push(a, b, c);
    this.nrm.push(n);
  }
  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, out?: Vec3): void {
    this.add(a, b, c, out);
    this.add(a, c, d, out);
  }
  draw(m: MeshBuilder, mat: string): void {
    if (this.nrm.length === 0) return;
    const avg: Vec3 = [0, 0, 0];
    for (const n of this.nrm) for (let k = 0; k < 3; k++) avg[k] += n[k]!;
    const l = Math.hypot(avg[0], avg[1], avg[2]) || 1;
    const hint: Vec3 = [avg[0] / l, avg[1] / l, avg[2] / l];
    const main: Vec3[] = [];
    const loners: number[] = [];
    this.nrm.forEach((n, i) => {
      if (dot3(n, hint) > 0.05) main.push(this.pts[i * 3]!, this.pts[i * 3 + 1]!, this.pts[i * 3 + 2]!);
      else loners.push(i);
    });
    if (main.length) m.facets(mat, main, hint);
    for (const i of loners) m.facets(mat, [this.pts[i * 3]!, this.pts[i * 3 + 1]!, this.pts[i * 3 + 2]!], this.nrm[i]!);
  }
}

interface HullBand {
  mat: string;
  /** The band's top at station s (ignored for the last band, which ends at the deck). */
  top?: (s: number) => number;
  /** Where the band is cut between its bottom (0) and top (1), ending with 1; [1] by default. */
  cuts?: number[];
}

interface HullSpec {
  frame: Frame;
  /** Stations along the length, ascending; the first is the transom. */
  stations: number[];
  keel: (s: number) => number;
  deck: (s: number) => number;
  /** The hull's half-breadth at station s and height y. */
  halfBeam: (s: number, y: number) => number;
  /** The paint bands from the keel up. */
  bands: HullBand[];
  /** The deck's material, or null for an open shell. */
  deckMat: string | null;
}

/**
 * The hull shell: per station a cross-section from the keel to the deck edge
 * (both sides), cut at the band boundaries, joined station to station. Draws the
 * sides, the bottom, the deck and the transom; a bow whose half-breadth reaches
 * zero closes itself.
 */
function hullShell(m: MeshBuilder, spec: HullSpec): void {
  const { frame: F, stations, bands } = spec;
  // per station: the levels (height, band index of the row above it)
  const sections = stations.map((s) => {
    const keel = spec.keel(s);
    const deck = spec.deck(s);
    const ys: number[] = [keel];
    const rowBand: number[] = [];
    let lo = keel;
    bands.forEach((band, k) => {
      const hi = k === bands.length - 1 ? deck : Math.min(deck, Math.max(lo, band.top ? band.top(s) : deck));
      for (const f of band.cuts ?? [1]) {
        ys.push(lo + (hi - lo) * f);
        rowBand.push(k);
      }
      lo = hi;
    });
    return { s, ys, bs: ys.map((y) => spec.halfBeam(s, y)), rowBand };
  });
  const rows = sections[0]!.rowBand;
  const P = (sec: (typeof sections)[number], j: number, side: number): Vec3 => F(sec.s, sec.ys[j]!, side * sec.bs[j]!);
  const outSide = (side: number): Vec3 => F(0, 0, side);

  m.scope("sides", () => {
    bands.forEach((band, k) => {
      m.scope(band.mat, () => {
        for (const side of [1, -1]) {
          const batch = new TriBatch();
          for (let j = 0; j < rows.length; j++) {
            if (rows[j] !== k) continue;
            for (let i = 0; i + 1 < sections.length; i++) {
              const a = sections[i]!;
              const b = sections[i + 1]!;
              batch.quad(P(a, j, side), P(b, j, side), P(b, j + 1, side), P(a, j + 1, side), outSide(side));
            }
          }
          batch.draw(m, band.mat);
        }
      });
    });
  });
  m.scope("bottom", () => {
    const batch = new TriBatch();
    const down = F(0, -1, 0);
    for (let i = 0; i + 1 < sections.length; i++) {
      const a = sections[i]!;
      const b = sections[i + 1]!;
      batch.quad(P(a, 0, -1), P(b, 0, -1), P(b, 0, 1), P(a, 0, 1), down);
    }
    batch.draw(m, bands[0]!.mat);
  });
  if (spec.deckMat) {
    m.scope("deck", () => {
      const batch = new TriBatch();
      const up = F(0, 1, 0);
      const top = rows.length;
      for (let i = 0; i + 1 < sections.length; i++) {
        const a = sections[i]!;
        const b = sections[i + 1]!;
        batch.quad(P(a, top, -1), P(b, top, -1), P(b, top, 1), P(a, top, 1), up);
      }
      batch.draw(m, spec.deckMat!);
    });
  }
  const end = (sec: (typeof sections)[number], dir: number, name: string): void => {
    m.scope(name, () => {
      bands.forEach((band, k) => {
        const batch = new TriBatch();
        for (let j = 0; j < rows.length; j++) {
          if (rows[j] === k) batch.quad(P(sec, j, -1), P(sec, j, 1), P(sec, j + 1, 1), P(sec, j + 1, -1), F(dir, 0, 0));
        }
        batch.draw(m, band.mat);
      });
    });
  };
  end(sections[0]!, -1, "transom");
  end(sections[sections.length - 1]!, 1, "stem");
}

/** A ring wound like `rect` (clockwise in x/z, which is counter-clockwise seen from above). */
function orient(ring: Ring): Ring {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i]!;
    const [x1, z1] = ring[(i + 1) % ring.length]!;
    a += x0 * z1 - x1 * z0;
  }
  return a > 0 ? [...ring].reverse() : ring;
}

/**
 * The plan of a deckhouse along the length (s from s0 to s1), as an (x, z) ring:
 * half-width `w(s)`, its ends closed straight across. `along` decides whether
 * the length is x or z. `w` must be concave so the ring stays convex. Sampled
 * every (s1 - s0) / n, and finer within 12 m of either end.
 */
function planRing(s0: number, s1: number, w: (s: number) => number, n: number, along: "x" | "z"): Ring {
  // evenly spaced, plus a finer run near each end where a rounded end curves
  const at = new Set<number>();
  for (let i = 0; i <= n; i++) at.add(Math.round((s0 + ((s1 - s0) * i) / n) * 1000) / 1000);
  const end = Math.min(12, (s1 - s0) / 2);
  const near = [0, 0.04, 0.12, 0.25, 0.45, 0.75, 1.1];
  for (let d = 1.5; d <= end; d += 0.75) near.push(d);
  for (const d of near.filter((v) => v <= end)) {
    at.add(Math.round((s0 + d) * 1000) / 1000);
    at.add(Math.round((s1 - d) * 1000) / 1000);
  }
  const pts: Array<[number, number]> = [...at].sort((a, b) => a - b).map((s) => [s, Math.max(0.01, w(s))]);
  const ring: Array<[number, number]> = [];
  for (const [s, h] of pts) ring.push([s, h]);
  for (let i = pts.length - 1; i >= 0; i--) ring.push([pts[i]![0], -pts[i]![1]]);
  return orient(along === "x" ? ring : ring.map(([s, b]) => [b, s]));
}

/** An elliptical end: the half-width of a rounded end of radius `r` at distance `d` from its tip. */
function roundEnd(hw: number, r: number, d: number): number {
  if (d >= r) return hw;
  const t = (r - Math.max(0, d)) / r;
  return hw * Math.sqrt(Math.max(0, 1 - t * t));
}

/**
 * A body of revolution (an elliptical section, `n` sides) along the x or z axis:
 * consecutive stations `(a, rx, ry)` about the axis line through (c0, cy), where
 * rx is the radius across. End stations should be small; the ends stay open.
 */
function spindle(m: MeshBuilder, mat: string, axis: "x" | "z", c0: number, cy: number, st: Array<[number, number, number]>, n = 10): void {
  const ring = (rx: number, ry: number): Ring => {
    const out: Ring = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI / n;
      out.push([c0 + rx * Math.cos(a), cy + ry * Math.sin(a)]);
    }
    return out;
  };
  for (let i = 0; i + 1 < st.length; i++) {
    const [a0, rx0, ry0] = st[i]!;
    const [a1, rx1, ry1] = st[i + 1]!;
    m.sweep(mat, axis, ring(Math.max(0.01, rx0), Math.max(0.01, ry0)), a0, ring(Math.max(0.01, rx1), Math.max(0.01, ry1)), a1, false);
  }
}

/** A rough sphere: a spindle of `n` sides with a cosine profile. */
function ball(m: MeshBuilder, mat: string, x: number, y: number, z: number, r: number, n = 10): void {
  const st: Array<[number, number, number]> = [];
  const k = 6;
  for (let i = 0; i <= k; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / k;
    const rr = Math.max(0.01 * r, r * Math.cos(a));
    st.push([x + r * Math.sin(a), rr, rr]);
  }
  // about the x axis through (z, y): the section's first coordinate is z
  spindle(m, mat, "x", z, y, st, n);
}

/** A straight round bar between two points (a vertical-ish post or a slanted strut), `n` sides. */
function bar(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, r: number, n = 6): void {
  // a slab of an n-gon around a, extruded to b: faces the ends, walls round the side
  const d = sub3(b, a);
  const len = Math.hypot(d[0], d[1], d[2]);
  if (len < 1e-6) return;
  const t: Vec3 = [d[0] / len, d[1] / len, d[2] / len];
  const helper: Vec3 = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let u = cross3(t, helper);
  const lu = Math.hypot(u[0], u[1], u[2]);
  u = [u[0] / lu, u[1] / lu, u[2] / lu];
  const v = cross3(t, u);
  const outline: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const c = Math.cos(ang) * r;
    const s = Math.sin(ang) * r;
    outline.push([a[0] + u[0] * c + v[0] * s, a[1] + u[1] * c + v[1] * s, a[2] + u[2] * c + v[2] * s]);
  }
  m.slab(mat, outline, d);
}

/**
 * A railing along a polyline of (x, z) points at deck height y: a top rail, a
 * mid rail and posts about every `pitch` metres, all thin square bars.
 */
function railing(m: MeshBuilder, mat: string, path: Array<[number, number]>, y: number | ((x: number, z: number) => number), h = 1.0, pitch = 2.0): void {
  const yAt = typeof y === "number" ? () => y : y;
  for (let i = 0; i + 1 < path.length; i++) {
    const [x0, z0] = path[i]!;
    const [x1, z1] = path[i + 1]!;
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 1e-3) continue;
    const ry = Math.atan2(-(z1 - z0), x1 - x0);
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const ys = yAt(cx, cz);
    m.box(mat, cx, cz, len, 0.05, ys + h - 0.05, ys + h, ry);
    m.box(mat, cx, cz, len, 0.03, ys + h * 0.5 - 0.02, ys + h * 0.5 + 0.02, ry);
    const posts = Math.max(1, Math.round(len / pitch));
    for (let p = 0; p < posts; p++) {
      const f = p / posts;
      const px = x0 + (x1 - x0) * f;
      const pz = z0 + (z1 - z0) * f;
      m.box(mat, px, pz, 0.05, 0.05, yAt(px, pz) - 0.05, ys + h - 0.05, ry, false);
    }
  }
  const [xe, ze] = path[path.length - 1]!;
  m.box(mat, xe, ze, 0.05, 0.05, yAt(xe, ze) - 0.05, yAt(xe, ze) + h - 0.05, 0, false);
}

/**
 * A row of rectangular panes on a wall whose outer face is the plane
 * beam = +-`b` (both sides), one source-tree leaf per side: centres `ss` along the
 * length, `w` wide, from y0 to y1, 3 cm proud of the wall.
 */
function paneRow(m: MeshBuilder, mat: string, F: Frame, ss: number[], w: number, y0: number, y1: number, b: number, sides = [1, -1]): void {
  for (const side of sides) {
    const batch = new TriBatch();
    const z = side * (b + 0.03);
    for (const s of ss) {
      batch.quad(F(s - w / 2, y0, z), F(s + w / 2, y0, z), F(s + w / 2, y1, z), F(s - w / 2, y1, z), F(0, 0, side));
    }
    batch.draw(m, mat);
  }
}

/** Panes on an end wall, the plane length = `s` facing along `dir` (+-1): beam centres `bs`, `w` wide. */
function paneEnd(m: MeshBuilder, mat: string, F: Frame, s: number, dir: number, bs: number[], w: number, y0: number, y1: number): void {
  const batch = new TriBatch();
  const x = s + dir * 0.03;
  for (const b of bs) batch.quad(F(x, y0, b - w / 2), F(x, y0, b + w / 2), F(x, y1, b + w / 2), F(x, y1, b - w / 2), F(dir, 0, 0));
  batch.draw(m, mat);
}

/** Evenly spaced positions from a to b (inclusive) about `pitch` apart. */
function spaced(a: number, b: number, pitch: number): number[] {
  const n = Math.max(1, Math.round((b - a) / pitch));
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}

/**
 * Sets a ship's water rig (waterRig.ts) off the drawn model: the waterline at
 * `draftFrac` of its height (the game's own figure, in SHIPS), the outline
 * measured along the bow's axis and one screw's churn under the stern.
 */
function withWater(m: MeshBuilder, draftFrac: number, along: "x" | "z"): void {
  const pos = m.positions();
  let top = 0;
  for (let i = 1; i < pos.length; i += 3) top = Math.max(top, pos[i]!);
  const draft = top * draftFrac;
  const hull = measureWaterRig(pos, draft, along, []);
  const width = Math.round(Math.max(0.6, hull.halfBeam * 0.5) * 1000) / 1000;
  m.rig = { ...(m.rig ?? {}), water: { ...hull, churn: [{ kind: "screw", at: [...hull.stern], width }] } };
}

// --- the hydrofoil ferry ---------------------------------------------------------------
//
// A Soviet Kometa type sea-going hydrofoil (assets/hydrofoil-ferry): a narrow
// hull with a long pointed bow, white with a red bottom band and a red sheer
// stripe, a long white passenger saloon with a red roof and a row of square
// windows, the wheelhouse forward with a raked windscreen, a mast, and the blue
// foils - a dihedral bow foil and a wider stern foil on struts, the propeller
// shaft and the rudder behind. 34.5 m long, 7.8 m over the foil tips, 8.63 m to
// the radar; bow at +X. The foils reach y = 0.

const HF_PLAN: Array<[number, number]> = [
  [-17.25, 1.45], [-16.5, 1.8], [-15.75, 2.1], [-14, 2.4], [-12.5, 2.55], [-8, 2.62], [4, 2.62], [7.5, 2.45],
  [9.75, 2.05], [11.5, 1.45], [13.75, 0.9], [15, 0.6], [17.25, 0.04],
];
const HF_KEEL: Array<[number, number]> = [[-17.25, 1.85], [-14, 1.7], [-10, 1.63], [4, 1.65], [6.5, 1.72], [9, 1.95], [11.5, 2.35], [14, 2.85], [17.25, 3.55]];
const HF_DECK: Array<[number, number]> = [[-17.25, 4.6], [-12, 4.45], [-5, 4.3], [3, 4.4], [8, 4.6], [12, 4.9], [17.25, 5.5]];
/** The chine's height above the keel: a shallow V midships, steeper towards the bow. */
const HF_CHINE: Array<[number, number]> = [[-17.25, 0.6], [6, 0.85], [11, 1.05], [17.25, 1.3]];

const hfPlan = (s: number): number => lerpTable(HF_PLAN, s);
const hfKeel = (s: number): number => lerpTable(HF_KEEL, s);
const hfDeck = (s: number): number => lerpTable(HF_DECK, s);

function hfHalfBeam(s: number, y: number): number {
  const h = Math.max(0, y - hfKeel(s));
  const c = lerpTable(HF_CHINE, s);
  const g = h < c ? 0.05 + 0.91 * (h / c) : 0.96 + 0.04 * Math.min(1, (h - c) / 0.8);
  return hfPlan(s) * g;
}

/** The height of the hull's bottom at station s and beam |z|, plus `into` (where a strut meets the hull). */
function hfBottomAt(s: number, z: number, into: number): number {
  const c = lerpTable(HF_CHINE, s);
  const f = Math.abs(z) / hfPlan(s);
  return hfKeel(s) + Math.max(0, Math.min(1, (f - 0.05) / 0.91)) * c + into;
}

/** A foil: a flat blue blade spanning z from -span to span, chord x0..x1, with dihedral tips up to `tipY`. */
function hfFoil(m: MeshBuilder, x0: number, x1: number, y: number, inner: number, span: number, tipY: number): void {
  const t = 0.12;
  m.scope("blade", () => block(m, "foilBlue", x0, x1, y, y + t, -inner, inner));
  m.scope("tips", () => {
    for (const side of [1, -1]) {
      const q: Ring = [[side * inner, y], [side * span, tipY], [side * span, tipY + t], [side * inner, y + t]];
      m.sweep("foilBlue", "x", q, x0 + 0.05, q, x1 - 0.05);
    }
  });
}

export function hydrofoilFerry(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  const F = ALONG_X;
  const stations = [-17.25, -16.5, -15.75, -14, -12.5, -10, -6, -2, 2, 4, 6, 7.5, 8.5, 9.75, 10.75, 11.5, 12.5, 13.75, 15, 16.2, 17.25];
  m.scope("hull", () => {
    hullShell(m, {
      frame: F,
      stations,
      keel: hfKeel,
      deck: hfDeck,
      halfBeam: hfHalfBeam,
      bands: [
        { mat: "signalRed", top: (s) => Math.max(2.4, hfKeel(s) + 0.8), cuts: [0.5, 1] },
        { mat: "hullWhite", top: (s) => hfDeck(s) - 0.55 },
        { mat: "signalRed" },
      ],
      deckMat: "foilDeck",
    });
  });

  const SUP_X0 = -15.55;
  const SUP_X1 = 11.55;
  const supHalf = (s: number): number => Math.min(2.4, 1.85 + (s - SUP_X0) * 0.7, hfPlan(s) - 0.2, 2.4 - Math.max(0, s - 8.5) * 0.3);
  m.scope("saloon", () => {
    const ring = planRing(SUP_X0, SUP_X1, supHalf, 30, "x");
    m.prism("hullWhite", ring, 4.2, 6.4, false);
    m.scope("roof", () => {
      const roof = planRing(SUP_X0 - 0.05, SUP_X1 + 0.05, (s) => supHalf(s) + 0.05, 30, "x");
      m.loft("signalRed", roof, 6.4, planRing(SUP_X0 + 0.2, SUP_X1 - 0.3, (s) => supHalf(s) - 0.2, 30, "x"), 6.65);
    });
    m.scope("windows", () => {
      const xs = Array.from({ length: 15 }, (_, i) => -13.7 + i * 1.52);
      paneRow(m, "foilGlass", F, xs.slice(1, 14), 0.82, 5.2, 5.95, 2.4);
      paneRow(m, "foilGlass", F, [xs[0]!], 0.55, 5.2, 5.95, 2.4);
      paneRow(m, "foilGlass", F, [xs[14]!], 0.82, 5.25, 6.0, supHalf(xs[14]!));
    });
    m.scope("aft door", () => paneEnd(m, "foilGlass", F, SUP_X0, -1, [0], 0.9, 4.6, 6.1));
  });

  m.scope("wheelhouse", () => {
    const hw = 1.65;
    m.scope("shell", () => {
      const prof: Ring = [[4.45, 6.6], [9.45, 6.6], [9.9, 6.6], [9.4, 7.42], [4.45, 7.65]];
      m.sweep("hullWhite", "z", prof, -hw, prof, hw);
    });
    m.scope("roof edge", () => {
      const prof: Ring = [[4.4, 7.6], [9.45, 7.37], [9.5, 7.47], [4.4, 7.72]];
      m.sweep("signalRed", "z", prof, -hw - 0.05, prof, hw + 0.05);
    });
    m.scope("windscreen", () => {
      // a dark pane just proud of the raked front
      const a: [number, number] = [9.86, 6.75];
      const b: [number, number] = [9.43, 7.36];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nx = (b[1] - a[1]) / len;
      const ny = -(b[0] - a[0]) / len;
      const off = (p: [number, number], d: number): [number, number] => [p[0] + nx * d, p[1] + ny * d];
      const pane: Ring = [off(a, -0.01), off(a, 0.03), off(b, 0.03), off(b, -0.01)];
      m.sweep("foilGlass", "z", pane, -hw + 0.12, pane, hw - 0.12);
    });
    m.scope("side windows", () => paneRow(m, "foilGlass", F, [5.1, 6.0, 6.9, 7.8], 0.6, 6.95, 7.4, hw));
  });

  m.scope("mast", () => {
    bar(m, "foilDeck", [3.25, 6.6, 0], [3.25, 8.5, 0], 0.07, 6);
    block(m, "foilDeck", 3.2, 3.3, 8.0, 8.06, -1.05, 1.05);
    block(m, "hullWhite", 3.05, 3.45, 8.5, 8.63, -0.78, 0.78);
  });

  m.scope("bow foil", () => {
    hfFoil(m, 9.5, 10.63, 0.17, 2.45, 3.15, 0.65);
    m.scope("struts", () => {
      for (const z of [-1.45, -0.75, 0.75, 1.45]) {
        const zb = z * 1.35;
        const top = hfBottomAt(10.05, z + Math.sign(z) * 0.08, 0.25);
        const q: Ring = [[zb - 0.08, 0.25], [zb + 0.08, 0.25], [z + 0.08, top], [z - 0.08, top]];
        m.sweep("foilBlue", "x", q, 9.65, q, 10.45);
      }
    });
  });
  m.scope("stern foil", () => {
    hfFoil(m, -12.2, -11.05, 0.0, 2.45, 3.9, 0.62);
    m.scope("struts", () => {
      for (const z of [-2.15, -1.4, 1.4, 2.15]) {
        const zb = z * 1.1;
        const top = hfBottomAt(-11.6, z + Math.sign(z) * 0.09, 0.25);
        const q: Ring = [[zb - 0.09, 0.08], [zb + 0.09, 0.08], [z + 0.09, top], [z - 0.09, top]];
        m.sweep("foilBlue", "x", q, -12.05, q, -11.2);
      }
    });
  });
  m.scope("propulsion", () => {
    m.scope("shaft bracket", () => block(m, "foilBlue", -12.0, -11.3, 0.7, 1.75, -0.12, 0.12));
    m.scope("nacelle", () => spindle(m, "foilBlue", "x", 0, 0.72, [[-14.6, 0.08, 0.08], [-14.2, 0.17, 0.17], [-12.4, 0.2, 0.2], [-11.9, 0.08, 0.08]], 8));
    m.scope("shaft", () => spindle(m, "foilDeck", "x", 0, 0.72, [[-15.75, 0.05, 0.05], [-14.5, 0.05, 0.05]], 6));
    m.scope("propeller", () => {
      ball(m, "foilDeck", -15.85, 0.72, 0, 0.14, 8);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
        const tip: Vec3 = [-15.85, 0.72 + Math.sin(a) * 0.62, Math.cos(a) * 0.62];
        const nz = Math.cos(a + Math.PI / 2) * 0.16;
        const ny = Math.sin(a + Math.PI / 2) * 0.16;
        m.slab("foilDeck", [[-15.8, 0.72 + ny, nz], [-15.8, 0.72 - ny, -nz], [tip[0], tip[1], tip[2]]], [-0.1, 0, 0]);
      }
    });
    m.scope("rudder", () => block(m, "foilBlue", -17.05, -16.1, 0.57, 2.0, -0.05, 0.05));
  });
  withWater(m, 0.28, "x");
  return m;
}

// --- the passenger ferry ---------------------------------------------------------------
//
// A white lake passenger motor ship (assets/passenger-ferry): a full white hull
// with a dark boot stripe at the waterline and a rubbing strake, a pointed bow
// over a plumb stem, a long glazed saloon on the main deck with lifebuoys on its
// sides, the railed upper deck on its roof, a small glazed upper house with the
// bridge, and the mast with the green masthead ball. 39.1 m long along +Z (bow at
// +Z), 8.28 m in the beam, 13.33 m to the masthead.

const PF_BOW0 = 5.15;
const PF_BOW1 = 20.42;
const PF_STERN = -18.67;

function pfPlan(s: number): number {
  if (s >= PF_BOW0) {
    const u = Math.min(1, (s - PF_BOW0) / (PF_BOW1 - PF_BOW0));
    return Math.max(0.03, 4.14 * (1 - Math.pow(u, 2.2)));
  }
  // a square stern with rounded quarters
  const d = s - PF_STERN;
  if (d >= 1.6) return 4.14;
  const t = (1.6 - d) / 1.6;
  return 2.6 + 1.54 * Math.sqrt(Math.max(0, 1 - t * t));
}
const PF_KEEL: Array<[number, number]> = [[-18.67, 0.9], [-18.4, 0.35], [-18, 0.1], [-17.5, 0], [19.2, 0], [19.7, 0.25], [20.0, 0.6], [20.42, 4.3]];
const PF_DECK: Array<[number, number]> = [[-18.67, 4.6], [0, 4.55], [8, 4.6], [15, 4.8], [20.42, 5.1]];
/** The section: a flat floor rounding into near-vertical sides, a touch of tumblehome at the top. */
const PF_SECTION: Array<[number, number]> = [[0, 0.8], [0.15, 0.9], [0.4, 0.955], [0.8, 0.98], [3.7, 1.0], [4.6, 0.985]];

const pfKeel = (s: number): number => lerpTable(PF_KEEL, s);
const pfDeck = (s: number): number => lerpTable(PF_DECK, s);
const pfHalfBeam = (s: number, y: number): number => pfPlan(s) * lerpTable(PF_SECTION, y);

/** A lifebuoy: a dark ring on the saloon's side at length z, the wall's beam `b`. */
function pfLifebuoy(m: MeshBuilder, z: number, y: number, side: number, b: number): void {
  const n = 10;
  const r0 = 0.24;
  const r1 = 0.42;
  const x = side * (b + 0.02);
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    const p = (r: number, a: number): Vec3 => [x, y + r * Math.sin(a), z + r * Math.cos(a)];
    m.slab("bootStripe", [p(r0, a0), p(r1, a0), p(r1, a1), p(r0, a1)], [side * 0.12, 0, 0]);
  }
}

export function passengerFerry(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  const F = ALONG_Z;
  const stations = [
    -18.67, -18.55, -18.4, -18.2, -18.0, -17.7, -17.4, -17.07, -14, -8, 0, 5.15, 7, 9, 11, 13, 15, 16.5, 17.8, 18.8, 19.5, 19.85, 20.1, 20.42,
  ];
  m.scope("hull", () => {
    hullShell(m, {
      frame: F,
      stations,
      keel: pfKeel,
      deck: pfDeck,
      halfBeam: pfHalfBeam,
      bands: [
        { mat: "lakeWhite", top: () => 1.7, cuts: [0.1, 0.25, 0.5, 1] },
        { mat: "bootStripe", top: () => 2.2 },
        { mat: "lakeWhite", top: (s) => pfDeck(s) - 0.42 },
        { mat: "lakeSteel", top: (s) => pfDeck(s) - 0.28 },
        { mat: "lakeWhite" },
      ],
      deckMat: "lakeDeck",
    });
    m.scope("keel bar", () => block(m, "bootStripe", -0.12, 0.12, -0.005, 0.06, -17.4, 19.1));
    m.scope("skeg", () => {
      const q: Ring = [[-18.0, 0.06], [-14.5, 0.06], [-14.5, 0.3], [-16.0, 1.1], [-18.0, 1.1]];
      m.sweep("bootStripe", "x", q.map(([z, y]) => [z, y]), -0.1, q.map(([z, y]) => [z, y]), 0.1);
    });
    m.scope("rudder", () => block(m, "lakeSteel", -0.05, 0.05, 0.25, 1.5, -16.9, -16.0));
    m.scope("propeller", () => {
      spindle(m, "lakeSteel", "z", 0, 0.75, [[-15.85, 0.05, 0.05], [-15.75, 0.14, 0.14], [-15.4, 0.14, 0.14], [-15.3, 0.05, 0.05]], 8);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const tip: Vec3 = [Math.cos(a) * 0.55, 0.75 + Math.sin(a) * 0.55, -15.6];
        const px = Math.cos(a + Math.PI / 2) * 0.13;
        const py = Math.sin(a + Math.PI / 2) * 0.13;
        m.slab("lakeSteel", [[px, 0.75 + py, -15.58], [-px, 0.75 - py, -15.58], tip], [0, 0, -0.06]);
      }
    });
  });

  const SAL_Z0 = -15.5;
  const SAL_Z1 = 11.9;
  const salHalf = (s: number): number => Math.min(roundEnd(3.3, 0.6, s - SAL_Z0), pfPlan(s) - 0.35);
  m.scope("saloon", () => {
    m.scope("walls", () => m.prism("lakeWhite", planRing(SAL_Z0, SAL_Z1, salHalf, 24, "z"), 4.45, 7.4, false));
    m.scope("side glazing", () => {
      // one long dark band per side, white mullions over it every two metres
      for (const side of [1, -1]) {
        const batch = new TriBatch();
        const x = side * 3.33;
        batch.quad([x, 5.47, -15.0], [x, 5.47, 5.15], [x, 7.0, 5.15], [x, 7.0, -15.0], [side, 0, 0]);
        batch.draw(m, "glassTinted");
        const tb = new TriBatch();
        // the forward part runs along the tapering wall
        const pts = [5.15, 7, 9, 11.4];
        for (let i = 0; i + 1 < pts.length; i++) {
          const z0 = pts[i]!;
          const z1 = pts[i + 1]!;
          const x0 = side * (salHalf(z0) + 0.03);
          const x1 = side * (salHalf(z1) + 0.03);
          tb.quad([x0, 5.47, z0], [x1, 5.47, z1], [x1, 7.0, z1], [x0, 7.0, z0], [side, 0, 0.3]);
        }
        tb.draw(m, "glassTinted");
        const mull = new TriBatch();
        for (const z of spaced(-13.0, 9.0, 2.0)) {
          const xx = side * (salHalf(z) + 0.06);
          mull.quad([xx, 5.45, z - 0.07], [xx, 5.45, z + 0.07], [xx, 7.02, z + 0.07], [xx, 7.02, z - 0.07], [side, 0, 0]);
        }
        mull.draw(m, "lakeWhite");
      }
    });
    m.scope("front glazing", () => {
      const w = salHalf(SAL_Z1);
      paneEnd(m, "glassTinted", F, SAL_Z1, 1, [-w + 0.55, -0.85, 0, 0.85, w - 0.55].map((b) => b), 0.75, 5.5, 7.0);
    });
    m.scope("aft glazing", () => paneEnd(m, "glassTinted", F, SAL_Z0, -1, [-1.85, -0.6, 0.6, 1.85], 1.05, 5.5, 7.0));
    m.scope("side doors", () => {
      for (const side of [1, -1]) block(m, "glassTinted", side > 0 ? 3.31 : -3.36, side > 0 ? 3.36 : -3.31, 4.6, 5.45, 3.7, 4.9);
    });
    m.scope("lifebuoys", () => {
      for (const side of [1, -1]) for (const z of [-9.55, 6.0]) pfLifebuoy(m, z, 5.3, side, salHalf(z));
    });
  });

  m.scope("upper deck", () => {
    const w = (s: number): number => salHalf(s) + 0.12;
    const ring = planRing(SAL_Z0 - 0.12, SAL_Z1 + 0.12, w, 24, "z");
    m.scope("slab", () => {
      m.prism("lakeWhite", ring, 7.4, 7.6, false);
      m.cap("lakeDeck", ring, 7.6);
    });
    m.scope("rails", () => {
      const path: Array<[number, number]> = [];
      for (const z of [-15.4, -10, -5, 0, 5.15, 7.5, 9.7, 11.9]) path.push([w(z) - 0.1, z]);
      railing(m, "lakeSteel", path, 7.6, 1.0, 1.6);
      railing(m, "lakeSteel", path.map(([x, z]) => [-x, z]), 7.6, 1.0, 1.6);
      railing(m, "lakeSteel", [[-w(-15.4) + 0.1, -15.45], [w(-15.4) - 0.1, -15.45]], 7.6, 1.0, 1.6);
      railing(m, "lakeSteel", [[-w(11.9) + 0.1, 11.95], [w(11.9) - 0.1, 11.95]], 7.6, 1.0, 1.4);
    });
    m.scope("benches", () => {
      for (const z of [-13.5, -12.2, 8.2, 9.6]) {
        for (const side of [1, -1]) {
          block(m, "lakeSteel", side > 0 ? 1.0 : -2.4, side > 0 ? 2.4 : -1.0, 7.6, 8.05, z - 0.25, z + 0.25);
          block(m, "lakeSteel", side > 0 ? 1.0 : -2.4, side > 0 ? 2.4 : -1.0, 8.05, 8.5, z - 0.25, z - 0.17);
        }
      }
    });
    m.scope("liferafts", () => {
      for (const side of [1, -1]) {
        for (const z of [-11, -9.5]) spindle(m, "lakeWhite", "z", side * 2.55, 7.95, [[z - 0.55, 0.06, 0.06], [z - 0.5, 0.33, 0.33], [z + 0.5, 0.33, 0.33], [z + 0.55, 0.06, 0.06]], 10);
      }
    });
    m.emit("smoke", [0, 10.0, -8.0], 0.25);
    m.scope("exhaust stack", () => m.prism("lakeSteel", ngon(10, 0.25, 0, 0, -8.0), 7.6, 10.0));
  });

  m.scope("upper house", () => {
    const UZ0 = -6.97;
    const UZ1 = 5.15;
    const hw = 2.6;
    m.scope("walls", () => m.box("lakeWhite", 0, (UZ0 + UZ1) / 2, 2 * hw, UZ1 - UZ0, 7.6, 9.82, 0, false));
    m.scope("roof", () => m.box("lakeWhite", 0, (UZ0 + UZ1) / 2, 2 * hw + 0.2, UZ1 - UZ0 + 0.2, 9.82, 9.95));
    m.scope("side windows", () => paneRow(m, "glassTinted", F, [-5.4, -3.4, -1.4, 0.6, 2.6, 4.25], 1.75, 8.5, 9.5, hw));
    m.scope("bridge windows", () => paneEnd(m, "glassTinted", F, UZ1, 1, [-1.75, 0, 1.75], 1.6, 8.45, 9.55));
    m.scope("aft windows", () => paneEnd(m, "glassTinted", F, UZ0, -1, [-0.95, 0.95], 1.5, 8.5, 9.5));
    m.scope("bridge wings", () => {
      for (const side of [1, -1]) block(m, "lakeWhite", side > 0 ? hw : -3.5, side > 0 ? 3.5 : -hw, 9.55, 9.7, 3.9, 5.1);
    });
    m.scope("roof rail", () => railing(m, "lakeSteel", [[-2.4, 4.8], [2.4, 4.8]], 9.95, 0.5, 1.2));
  });

  m.scope("mast", () => {
    bar(m, "lakeSteel", [0, 9.95, 3.15], [0, 12.8, 2.7], 0.08, 8);
    block(m, "lakeSteel", -1.1, 1.1, 12.15, 12.23, 2.7, 2.8);
    for (const x of [-1.1, 1.1]) ball(m, "lakeSteel", x, 12.19, 2.75, 0.09, 6);
    block(m, "lakeSteel", -0.9, 0.9, 10.75, 10.82, 2.88, 2.98);
    ball(m, "signalGreen", 0, 13.05, 2.7, 0.28, 10);
    m.scope("radar post", () => {
      bar(m, "lakeSteel", [0, 9.95, 1.75], [0, 10.55, 1.75], 0.05, 6);
      block(m, "lakeSteel", -0.45, 0.45, 10.55, 10.62, 1.7, 1.8);
    });
    m.scope("searchlight", () => m.prism("lakeSteel", ngon(8, 0.16, 0, 0, 4.7), 9.95, 10.25));
  });

  m.scope("foredeck", () => {
    const y = (_x: number, z: number): number => pfDeck(z);
    m.scope("rails", () => {
      const path: Array<[number, number]> = [];
      for (const z of [12.4, 14, 15.7, 17.7]) path.push([pfPlan(z) - 0.15, z]);
      railing(m, "lakeSteel", path, y, 1.0, 1.0);
      railing(m, "lakeSteel", path.map(([x, z]) => [-x, z]), y, 1.0, 1.0);
      railing(m, "lakeSteel", [[pfPlan(17.7) - 0.15, 17.7], [-(pfPlan(17.7) - 0.15), 17.7]], y, 1.0, 1.0);
    });
    m.scope("windlass", () => {
      block(m, "lakeSteel", -0.45, 0.45, pfDeck(14.6) - 0.1, pfDeck(14.6) + 0.35, 14.3, 14.9);
      spindle(m, "bootStripe", "x", 14.6, pfDeck(14.6) + 0.45, [[-0.4, 0.2, 0.2], [0.4, 0.2, 0.2]], 8);
    });
    m.scope("bollards", () => {
      for (const side of [1, -1]) m.prism("lakeSteel", ngon(8, 0.13, 0, side * 2.6, 13.2), pfDeck(13.2) - 0.1, pfDeck(13.2) + 0.4);
    });
  });
  m.scope("afterdeck", () => {
    const y = pfDeck(-17);
    m.scope("rails", () => {
      railing(m, "lakeSteel", [[3.8, -15.7], [3.8, -17.6], [-3.8, -17.6], [-3.8, -15.7]], y, 1.0, 1.0);
    });
    m.scope("flag staff", () => bar(m, "lakeSteel", [0, y, -18.0], [0, y + 1.6, -18.1], 0.04, 6));
    m.scope("bollards", () => {
      for (const side of [1, -1]) m.prism("lakeSteel", ngon(8, 0.13, 0, side * 2.9, -16.8), y - 0.1, y + 0.4);
    });
  });
  withWater(m, 0.15, "z");
  return m;
}

/** The catalog fields of the family (meta.json, catalog.ts); a design may override the scale. */
export const SHIP_CATALOG: CatalogFields = {
  category: "Ships",
  group: "ship",
  defaultScale: 1,
  license: "CC0",
  author: "Rail Island",
  source: "Rail Island",
};

/** Every design of the family, by catalog id; `references` is the folder of its source photos under assets/. */
export const SHIPS: ProceduralDesign[] = [
  { id: "proc-vehicle-cruise-ferry", game: { weight: 220, power: 1600, maxspeed: 40, accel: 0.5, draftFrac: 0.17 }, title: "Cruise Ferry", build: cruiseFerry, buildLod: cruiseFerryLod, references: "cruise-ferry", catalog: { ...SHIP_CATALOG, yaw:180 } },
  { id: "proc-vehicle-hydrofoil-ferry", game: { weight: 30, power: 600, maxspeed: 70, accel: 1.5, draftFrac: 0.28 }, title: "Hydrofoil Ferry", build: hydrofoilFerry, buildLod: hydrofoilFerryLod, references: "hydrofoil-ferry", catalog: { ...SHIP_CATALOG, yaw:180 } },
  { id: "proc-vehicle-passenger-ferry", game: { weight: 60, power: 400, maxspeed: 28, accel: 0.9, draftFrac: 0.15 }, title: "Passenger Ferry", build: passengerFerry, buildLod: passengerFerryLod, references: "passenger-ferry", catalog: { ...SHIP_CATALOG, yaw:270 } },
];

// --- the distant hydrofoil and passenger ferry --------------------------------------------
//
// As the cruise ferry's: the hull as plan rings stacked in its paint bands (the
// full model's own plan, keel and section tables), the superstructure as prisms,
// and the windows as bands of the one LOD glass a few centimetres off their walls.

/** A hull's plan at the stations `ss` (rising), half-breadth `half(s)`: a station where it is nil is one point (a bow tip). */
function lodPlan(ss: readonly number[], half: (s: number) => number, along: "x" | "z"): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (const s of ss) if (half(s) > 1e-3) pts.push([s, half(s)]);
  for (const s of [...ss].reverse()) pts.push([s, half(s) > 1e-3 ? -half(s) : 0]);
  const ring = pts.filter((p, i) => pts.findIndex((q) => q[0] === p[0] && q[1] === p[1]) === i);
  return along === "x" ? ring : ring.map(([a, b]) => [b, a]);
}

/** A window band on a wall: the quad (a0..a1 along the length, y0..y1) at beam b, facing `side`, 3 cm proud. */
function lodPane(m: MeshBuilder, F: Frame, a0: number, a1: number, y0: number, y1: number, b0: number, b1: number, side: number): void {
  const [u0, u1] = [side * (b0 + 0.03), side * (b1 + 0.03)];
  lodPolygon(m, LOD_GLASS, [F(a0, y0, u0), F(a1, y0, u1), F(a1, y1, u1), F(a0, y1, u0)], F(0, 0, side));
}

export function hydrofoilFerryLod(): MeshBuilder {
  const m = new MeshBuilder({ ...LOD_PALETTE, ...PALETTE });
  // the bow tip at height y: as far forward as the keel lies below it
  const bow = (y: number): number => {
    let x = 4;
    while (x < 17.25 && hfKeel(x + 0.05) <= y) x += 0.05;
    return x;
  };
  const ring = (y: number) => lodPlan([-17.25, 4, Math.min(9.75, bow(y) - 0.5), bow(y)], (s) => (s >= bow(y) - 1e-9 ? 0 : hfHalfBeam(s, Math.max(y, hfKeel(s) + 0.3))), "x");
  m.scope("hull", () => lodStack(m, [1.9, 2.4, 4.05, 4.6].map((y) => [y, ring(y)] as const), ["signalRed", "hullWhite", "signalRed"], "foilDeck"));
  m.scope("saloon", () => {
    const w = (s: number): number => Math.min(2.4, 1.85 + (s + 15.55) * 0.7, hfPlan(s) - 0.2, 2.4 - Math.max(0, s - 8.5) * 0.3);
    const xs = [-15.55, 8.5, 11.55];
    lodStack(m, [[4.6, lodPlan(xs, w, "x")], [6.5, lodPlan(xs, w, "x")]], ["hullWhite"], "signalRed");
    for (const side of [1, -1]) lodPane(m, ALONG_X, -14.1, 8.4, 5.2, 5.95, 2.4, 2.4, side);
  });
  m.scope("wheelhouse", () => {
    // the profile swept across: white sides, the raked windscreen, the red roof (its back stands against the mast)
    const hw = 1.65;
    const p: Array<[number, number]> = [[4.45, 6.5], [9.9, 6.5], [9.4, 7.42], [4.45, 7.65]];
    for (const z of [-hw, hw]) lodPolygon(m, "hullWhite", p.map(([x, y]): Vec3 => [x, y, z]), [0, 0, z]);
    const wall = (i: number, j: number, mat: string, n: Vec3) => lodPolygon(m, mat, [[p[i]![0], p[i]![1], -hw], [p[j]![0], p[j]![1], -hw], [p[j]![0], p[j]![1], hw], [p[i]![0], p[i]![1], hw]], n);
    wall(1, 2, LOD_GLASS, [1, 0.6, 0]);
    wall(2, 3, "signalRed", [0.05, 1, 0]);
  });
  // the mast up to the radar, the full model's top
  m.scope("mast", () => lodRod(m, "hullWhite", [3.25, 7.4, 0], [3.25, 8.63, 0], 0.12));
  m.scope("foils", () => {
    // each foil's top, a shallow V reaching y = 0, under a plate standing for its struts
    const foil = (x0: number, x1: number, y: number, inner: number, span: number, tipY: number, struts: number) => {
      const cs: Array<[number, number]> = [[-span, tipY], [-inner, y], [inner, y], [span, tipY]];
      for (let i = 0; i + 1 < cs.length; i++) {
        const [a, b] = [cs[i]!, cs[i + 1]!];
        lodPolygon(m, "foilBlue", [[x0, a[1] + 0.12, a[0]], [x1, a[1] + 0.12, a[0]], [x1, b[1] + 0.12, b[0]], [x0, b[1] + 0.12, b[0]]], [0, 1, 0]);
      }
      const xm = (x0 + x1) / 2;
      for (const [dx, n] of [[0.08, 1], [-0.08, -1]] as const) {
        lodPolygon(m, "foilBlue", [[xm + dx, y + 0.12, -struts], [xm + dx, y + 0.12, struts], [xm + dx, 2.3, struts * 0.75], [xm + dx, 2.3, -struts * 0.75]], [n, 0, 0]);
      }
    };
    foil(9.5, 10.63, 0.17, 2.45, 3.15, 0.53, 1.6);
    foil(-12.2, -11.05, -0.12, 2.45, 3.9, 0.5, 2.3);
  });
  return m;
}

export function passengerFerryLod(): MeshBuilder {
  const m = new MeshBuilder({ ...LOD_PALETTE, ...PALETTE });
  const hull = (y: number) => lodPlan([-18.67, -17.07, 5.15, 14, 20.42], (s) => (s >= 20.42 ? 0 : s <= -18.6 ? 2.6 : pfHalfBeam(s, Math.max(y, 0.4))), "z");
  // the boot stripe down to the keel: below it the hull lies under the waterline (draftFrac 0.15, y 2.0)
  m.scope("hull", () => lodStack(m, [0, 2.2, 4.55].map((y) => [y, hull(y)] as const), ["bootStripe", "lakeWhite"], "lakeDeck"));
  const sal = (s: number): number => Math.min(roundEnd(3.3, 0.6, s + 15.5), pfPlan(s) - 0.35);
  m.scope("saloon", () => {
    // the rounded aft end cut square a little inside it
    const zs = [-15.3, -14.9, 5.15, 11.9];
    lodStack(m, [[4.55, lodPlan(zs, sal, "z")], [7.6, lodPlan(zs, sal, "z")]], ["lakeWhite"], "lakeDeck");
    for (const side of [1, -1]) lodPane(m, ALONG_Z, -14.9, 5.15, 5.47, 7.0, 3.3, 3.3, side);
    lodPolygon(m, LOD_GLASS, [[-2.6, 5.5, 11.93], [2.6, 5.5, 11.93], [2.6, 7.0, 11.93], [-2.6, 7.0, 11.93]], [0, 0, 1]);
  });
  m.scope("upper house", () => {
    lodBlock(m, -2.6, 2.6, 7.6, 9.95, -6.97, 5.15, { side: "lakeWhite" });
    for (const side of [1, -1]) lodPane(m, ALONG_Z, -6.4, 5.0, 8.5, 9.5, 2.6, 2.6, side);
    lodPolygon(m, LOD_GLASS, [[-2.5, 8.45, 5.18], [2.5, 8.45, 5.18], [2.5, 9.55, 5.18], [-2.5, 9.55, 5.18]], [0, 0, 1]);
  });
  m.scope("mast", () => lodBar(m, "lakeSteel", [0, 9.95, 3.15], [0, 13.314, 2.7], 0.12, 3));
  return m;
}
