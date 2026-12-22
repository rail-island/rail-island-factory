// A bus's curved end (docs/models/bus-faces.md): a front or a tail drawn as one
// painted surface (cabNose.ts, through seriesCab.ts `drawCabFace`) in place of the
// end busBody.ts clips from the shell's three outlines. The clipped shell can
// only be a box with trimmed edges; a face has a dome, a windscreen that wraps
// round the corners, a bowed grille, a bumper standing out of the skin, paint of
// any outline. The shell stops where the face takes over (WorldBusSpec.faces,
// CitySpec.cut), by height, so a door can stand close behind a face whose top
// leans far back.
//
// On a face `lat` is metres from the centre line, the viewer's right positive as
// seen from ahead of that end: on the front +lat is the bus's left (-z), on the
// tail +lat is its right (+z, the door side). `d` is metres back from the tip.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Pt } from "./cabNose.ts";
import type { CityCtx } from "./cityBuses.ts";
import { block } from "./vehicleParts.ts";
import { drawCabFace, edgeAt, type SeriesCabFace } from "./seriesCab.ts";

/** Colours a face's own fittings use (bezels, bars, wipers), beside the bus's livery. */
export const BUS_FACE_LIVERY: Readonly<Record<string, string>> = { black: "#1c1e20", frameSilver: "#c9ccd0", blind: "#f1efe6" };

/** One curved end of a bus. */
export interface BusFace {
  /**
   * Its shape, paint and fittings (seriesCab.ts). `profile` runs from the body's floor to its roof;
   * `rows` need not repeat the section's corners, they are added. Panes are "glass" unless named.
   */
  face: SeriesCabFace;
  /** Paint by height over the whole end, corners and all: [y0, y1, material], up to the face's `roofFrom`; the livery's bands along the sides, so they meet. */
  bands: ReadonlyArray<readonly [number, number, string]>;
  /** The paint from `roofFrom` up. */
  roof: string;
  /** The end's own cross-section, [z, y], where the body there is not the shell's: a roof raised over the engine, a tail over two levels (default the shell's). */
  section?: ReadonlyArray<readonly [number, number]>;
}

/** How far back from its tip the face meets the shell at height y. */
export function joinAt(f: BusFace, y: number): number {
  return f.face.joinBack ? edgeAt(f.face.joinBack, y) : f.face.dJoin;
}

/** The half widths by height of a bus's cross-section ([z, y] points): [y, half width], ascending, the crown last. */
export function sectionHalf(section: ReadonlyArray<readonly [number, number]>): Pt[] {
  return section.filter(([z]) => z >= 0).map(([z, y]): Pt => [y, z]).sort((a, b) => a[0] - b[0]);
}

/** Draws a face on end `end` (+1 the front, its tip at model x `tip`; -1 the tail) against a body of cross-section `section`. */
export function drawFaceOn(m: MeshBuilder, f: BusFace, end: 1 | -1, tip: number, section: ReadonlyArray<readonly [number, number]>): void {
  const half = sectionHalf(section);
  const [y0, y1] = [half[0]![0], half[half.length - 1]![0]];
  // the rows the seam needs: the section's corners and the join's, where the shell's edge bends;
  // the design's own beside them, unless they would leave a sliver
  const fixed = [...half, ...(f.face.joinBack ?? [])].map(([y]) => y).filter((y) => y >= y0 && y <= y1);
  const rows = [...fixed];
  for (const y of f.face.rows) if (y > y0 && y < y1 && !fixed.some((r) => Math.abs(r - y) < 0.012)) rows.push(y);
  rows.sort((a, b) => a - b);
  const face: SeriesCabFace = {
    ...f.face,
    rows: rows.filter((y, i) => i === 0 || y - rows[i - 1]! > 1e-6),
    panes: f.face.panes.map((p) => ({ ...p, mat: p.mat ?? "glass" })),
    wrap: true,
  };
  const top = f.face.roofFrom;
  drawCabFace(m, face, end, end * tip, half, { sides: f.bands, face: f.bands, roof: f.roof, skirt: f.bands[0]![2], S: top, A: y0, number: "" });
}

/** A bus's face at its nose (`end` +1) or tail, on its own cross-section (worldBusKit.ts). */
export function drawBusFace(c: CityCtx, f: BusFace, end: 1 | -1): void {
  drawFaceOn(c.m(), f, end, end > 0 ? c.nose : c.tail, f.section ?? c.frame.section);
}

/**
 * A pair of mirrors on stalks from the body's sides, `back` metres behind the nose: the stalk
 * from the side at height `y` out and forward to a head `w` by `h` hanging or standing at `head`.
 * Their outer edges keep within the road's half width (1.345 m).
 */
export function stalkMirrors(c: CityCtx, o: { back: number; y: number; head: number; fwd?: number; w?: number; h?: number; mat?: string }): void {
  const [w, h] = [o.w ?? 0.12, o.h ?? 0.26];
  const mat = o.mat ?? "frameSilver";
  const x = c.nose - o.back;
  const xh = x + (o.fwd ?? 0.2);
  c.d.fit("mirrors", x, () => {
    const m = c.m();
    for (const s of [-1, 1]) {
      const zo = Math.min(c.hw + 0.09, 1.345);
      const [za, zb] = s > 0 ? [zo - w, zo] : [-zo, -zo + w];
      m.scope(s > 0 ? "right" : "left", () => {
        m.rod("frame", [x, o.y, s * (c.hw - 0.06)], [xh, o.head, s * (zo - w / 2)], 0.014, 6);
        block(m, mat, xh - 0.02, xh + 0.045, o.head - h / 2, o.head + h / 2, za, zb);
        block(m, "glass", xh - 0.032, xh - 0.015, o.head - h / 2 + 0.02, o.head + h / 2 - 0.02, za + 0.015, zb - 0.015);
      });
    }
  });
}
