// The cab end of the DB 628.2 / 928.2 (db628.ts; docs/models/recognisable-trains.md
// "db-628"), drawn on the face surface the buses and cabs share (busFace.ts): a face
// raked back from a crease just over the lamps, one big round-cornered windscreen in a
// frame with the destination display behind its top edge, the round third lamp under
// it, a round lamp at each corner of the lip, and no apron between the buffers: the
// lip ends 1.25 m over the rail over a hollow where the big rectangular buffers on
// their boxes, the coupling and the hoses stand, while the corners run on down into
// the side skirts.
//
// Heights and laterals are measured on photographs (assets/db-628). `lat` is metres
// from the centre line, the viewer's right positive, so on this +X end lat = -z; `d`
// is metres back from the crease.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { drawFaceOn, type BusFace } from "./busFace.ts";
import { inRoundRect, NOSE_HOLE, type CabNose, type NoseLayer, type Pt } from "./cabNose.ts";
import type { FaceRect } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** The height (and the shoulder's half width there) over which the face carries the roof back to the dome's end: over the cabin's ceiling. */
const SEAM: Pt = [1.4017, 3.34];
/** The body's section (z, y): upright walls 2.85 m apart, the shoulder and the shallow roof, 3.95 m over the rail. */
export const DB628_SECTION: Pt[] = [
  [1.4, 0.57], [1.425, 0.62], [1.425, 3.22], [SEAM[0], SEAM[1]], [1.39, 3.4], [1.26, 3.57], [1.05, 3.71], [0.75, 3.83], [0.4, 3.91], [0, 3.95],
  [-0.4, 3.91], [-0.75, 3.83], [-1.05, 3.71], [-1.26, 3.57], [-1.39, 3.4], [-SEAM[0], SEAM[1]], [-1.425, 3.22], [-1.425, 0.62], [-1.4, 0.57],
];
/** Where the shell takes over from the face, d by height: behind the corner up to SEAM, over it at the dome's end. */
export const FACE_JOIN: Pt[] = [[0.57, 0.9], [SEAM[1], 0.9], [SEAM[1] + 0.001, 2.385], [3.95, 2.4]];
/** The skirt's bottom edge, y by d: it rises toward the front ahead of the door. */
export const FACE_SKIRT: Pt[] = [[0.15, 0.93], [1.65, 0.57]];
/** The lip over the hollow between the buffers, the crease over it, the half width of the hollow. */
const LIP = 1.25;
export const DB628_CREASE = 1.68;
const HOLLOW = 1.1;
/** How far behind the crease the headstock stands. */
const HEADSTOCK = 0.6;
/** The windscreen's frame and glass. */
export const DB628_SCREEN: FaceRect = { lat: [-1.17, 1.17], y: [2.23, 3.37], r: 0.14 };
const GLASS: FaceRect = { lat: [-1.11, 1.11], y: [2.29, 3.31], r: 0.1 };
/** The display strip's lower edge, behind the glass. */
const DISPLAY = 3.1;
/** The lamps: a round unit at each corner and the third lamp under the screen, [lat, y, r]. */
export const DB628_LAMPS = { corner: [0.9, 1.48, 0.135], top: [0, 2.08, 0.145] } as const;

const lerp = (t: readonly Pt[], x: number): number => {
  if (x <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const [a, b] = [t[i - 1]!, t[i]!];
    if (x <= b[0]) return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return t[t.length - 1]![1];
};
export const skirtAt = (d: number): number => lerp(FACE_SKIRT, d);

/** What a livery paints on the face. */
export interface Db628FacePaint {
  /** The whole end's bands, corners and cab sides too. */
  bands: ReadonlyArray<readonly [number, number, string]>;
  /** The paint round the windscreen: a field from `y` up into the roof, its edges `u` round the corners (cabNose.ts), its lower corners rounded. */
  field: { mat: string; y: number; u: number };
  /** The dome from `y` up. */
  roof: { mat: string; y: number };
  /** Further paint on the skin (the mint livery's wedge on the cab side). */
  layers?: readonly NoseLayer[];
  /** The windscreen's frame, the lamps' bezels, the boxes behind the buffers. */
  frame: string;
  bezel: string;
  /** The third lamp's ring. */
  ring: string;
  buffers: string;
  /** The DB sign: its ground and its letters. */
  sign: [string, string];
  /** The running number: text, letter height, ink. */
  number: { text: string; h: number; mat: string };
  /** What the destination display reads. */
  display: string;
}

const rectTris = (x0: number, x1: number, y0: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]];
const disc = (r: number, n = 16): Pt[] => Array.from({ length: n }, (_, i): Pt => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]);

/** A disc cut at height `cut` (local), the part above or below it. */
function segment(r: number, cut: number, above: boolean, n = 10): Pt[] {
  const a = Math.asin(cut / r);
  const [from, to] = above ? [a, Math.PI - a] : [Math.PI - a, 2 * Math.PI + a];
  return Array.from({ length: n + 1 }, (_, i): Pt => { const t = from + ((to - from) * i) / n; return [r * Math.cos(t), r * Math.sin(t)]; });
}

/** Text centred on (lat, y): strokes as decal triangles. */
function centred(text: string, lat: number, y: number, h: number, wide = 0.58): Pt[] {
  const w = h * wide, gap = h * 0.2;
  return strokeText(text, lat - strokeWidth(text, w, gap) / 2, y - h / 2, h, w, gap, false, h * 0.13);
}

const inside = (lat: number, y: number, f: FaceRect) => inRoundRect(lat, y, (f.lat[0] + f.lat[1]) / 2, (f.y[0] + f.y[1]) / 2, (f.lat[1] - f.lat[0]) / 2, (f.y[1] - f.y[0]) / 2, f.r);

/** Draws the cab end, its crease's middle at model x `tip` (the +X end), the buffers' heads at model x `head`. */
export function drawDb628Face(m: MeshBuilder, tip: number, head: number, p: Db628FacePaint): void {
  // the paint field's lower corners, rounded where its edge comes round the body's corner
  const [r, reach] = [0.12, 1.205 + 0.22 * Math.sin(((p.field.u - 1) * Math.PI) / 2)];
  const corner = (lat: number) => (lat <= reach - r ? 0 : r - Math.sqrt(Math.max(0, r * r - (lat - reach + r) ** 2)));
  const f: BusFace = {
    bands: p.bands,
    roof: p.roof.mat,
    face: {
      dJoin: 2.4,
      joinBack: FACE_JOIN,
      dSide: 0.75,
      profile: [[0.57, 0.16], [0.93, 0.13], [LIP, 0.1], [DB628_CREASE, 0], [3.44, 0.54], [3.55, 0.6], [3.64, 0.72], [3.72, 0.95], [3.83, 1.45], [3.91, 1.95], [3.95, 2.4]],
      corner: [[0.57, 0.2], [3.3, 0.22], [3.6, 0.3], [3.8, 0.35], [3.95, 0.05]],
      bulge: 0.03,
      cols: [6, 4, 1, 1],
      tolerance: 0.01,
      rows: [0.57, 0.93, LIP, DB628_CREASE, p.field.y, p.field.y + 0.12, 2.55, 3.44, 3.55, 3.64, 3.71, 3.83, 3.91, 3.95],
      roofFrom: p.roof.y,
      panes: [],
      // no bottom cap: the hollow and the skirts close the end from below
      wheelCut: { d: 99, y: -9 },
      layers: [
        ...(p.layers ?? []),
        { mat: p.field.mat, name: `${p.field.mat} field`, where: { face: true }, inside: (q) => Math.abs(q.u) <= p.field.u && q.y >= p.field.y + corner(Math.abs(q.lat)) },
        { mat: p.frame, name: "screen frame", where: { face: true, y: [DB628_SCREEN.y[0] - 1e-6, DB628_SCREEN.y[1] + 1e-6] }, inside: (q) => Math.abs(q.u) <= 2 && inside(q.lat, q.y, DB628_SCREEN) },
        { mat: "glass", name: "windscreen", where: { face: true, y: [GLASS.y[0] - 1e-6, GLASS.y[1] + 1e-6] }, inside: (q) => Math.abs(q.u) <= 2 && inside(q.lat, q.y, GLASS) },
        { mat: "display", name: "display", where: { face: true, y: [DISPLAY, GLASS.y[1]] }, inside: (q) => q.y >= DISPLAY && inside(q.lat, q.y, GLASS) },
        { mat: NOSE_HOLE, name: "hollow", where: { y: [0, LIP] }, inside: (q) => q.y < skirtAt(q.d) || (q.y < LIP && Math.abs(q.u) <= 2 && Math.abs(q.lat) < HOLLOW) },
      ],
      fittings: (mm, n) => fittings(mm, n, p),
    },
  };
  m.scope("face", () => drawFaceOn(m, f, 1, tip, DB628_SECTION));
  hollow(m, tip);
  buffers(m, tip, head, p.buffers);
  drawGear(m, tip, head);
}

function fittings(m: MeshBuilder, n: CabNose, p: Db628FacePaint): void {
  m.scope("windscreen", () => {
    // the bar behind the glass that carries the two sunblinds, under the display
    m.scope("bar", () => n.decal("cabBlack", rectTris(-0.016, 0.016, GLASS.y[0], DISPLAY), 0.005));
    m.scope("destination", () => n.decal("displayText", centred(p.display, 0, (DISPLAY + GLASS.y[1]) / 2, 0.115), 0.005));
    m.scope("wipers", () => {
      // pivots under the frame's lower corners, the blades parked along its lower edge
      for (const [a, b, c] of [[[-1.0, 2.17], [-0.62, 2.31], [-0.15, 2.29]], [[0.88, 2.17], [0.45, 2.31], [0.02, 2.33]]] as Array<[Pt, Pt, Pt]>) {
        const at = ([lat, y]: Pt, proud: number): Vec3 => { const fr = n.frameAt(lat, y); return [fr.p[0] + fr.n[0] * proud, fr.p[1] + fr.n[1] * proud, fr.p[2] + fr.n[2] * proud]; };
        m.rod("cabBlack", at(a, 0.01), at(b, 0.045), 0.018, 5);
        m.rod("cabBlack", at([b[0] - Math.sign(c[0] - b[0]) * 0.35, b[1] - (c[1] - b[1]) * 0.7], 0.03), at(c, 0.03), 0.014, 5);
      }
    });
  });
  m.scope("lamps", () => {
    const [cl, cy, cr] = DB628_LAMPS.corner;
    for (const s of [-1, 1]) m.scope(s < 0 ? "left lamp" : "right lamp", () => {
      // one round glass holds the headlight and, below it, the tail light
      n.plate(p.bezel, s * cl, cy, disc(cr), 0.035, 0.07);
      n.plate("cabBlack", s * cl, cy, disc(cr * 0.84), 0.039, 0.01);
      n.plate("lampWhite", s * cl, cy, segment(cr * 0.76, -0.038, true), 0.045, 0.012);
      n.plate("lampRed", s * cl, cy, segment(cr * 0.76, -0.045, false, 8), 0.045, 0.012);
    });
    const [tl, ty, tr] = DB628_LAMPS.top;
    m.scope("third lamp", () => {
      n.plate(p.ring, tl, ty, disc(tr), 0.03, 0.05);
      n.plate("cabBlack", tl, ty, disc(tr * 0.74), 0.034, 0.01);
      n.plate("lampWhite", tl, ty, disc(tr * 0.62), 0.039, 0.012);
    });
  });
  // the two round grilles of the horn over the driver's side lamp
  m.scope("horn grilles", () => { for (const lat of [0.8, 1.01]) n.plate("cabBlack", lat, 1.89, disc(0.078, 12), 0.008, 0.02); });
  m.scope("sign", () => {
    const [ground, ink] = p.sign;
    const y = 1.475;
    [[0.3, 0.2, ground], [0.262, 0.165, ink], [0.235, 0.14, ground]].forEach(([w, h, mat], i) => n.decal(mat as string, rectTris(-(w as number) / 2, (w as number) / 2, y - (h as number) / 2, y + (h as number) / 2), 0.004 + 0.004 * i));
    n.decal(ink, centred("DB", 0, y, 0.09, 0.8), 0.017);
  });
  m.scope("running number", () => {
    const h = p.number.h;
    n.decal(p.number.mat, strokeText(p.number.text, -1.12, 1.9 - h / 2, h, h * 0.56, h * 0.17, false, h * 0.13), 0.005);
  });
  // the white folding plate on the lip beside the sign
  m.scope("plate", () => {
    const at = (lat: number, y: number, out: number): Vec3 => { const q = n.frameAt(lat, y).p; return [q[0] + out, y, q[2]]; };
    m.slab("plate", [at(0.28, 1.4, 0.02), at(0.8, 1.4, 0.02), at(0.84, 1.255, 0.1), at(0.28, 1.255, 0.1)], [-0.02, 0, 0]);
  });
  // the multiple-unit socket on the viewer's left corner and its hanging cable
  m.scope("socket", () => {
    const x = n.frameAt(-1.28, 1.42).p[0];
    block(m, "underframe", x - 0.04, x + 0.13, 1.36, 1.48, 1.23, 1.37);
    m.rod("rubber", [x + 0.07, 1.37, 1.3], [x + 0.09, 0.95, 1.31], 0.035, 7);
    m.rod("rubber", [x + 0.09, 0.96, 1.31], [x + 0.05, 0.6, 1.22], 0.035, 7);
  });
  // the skirts' undersides round the corners, from the skin in to the hollow's wall
  m.scope("skirt floors", () => {
    for (const s of [-1, 1]) {
      const us = [n.uAt(HOLLOW, 1), 1.25, 1.5, 1.75, 2, 3];
      const pts = us.map((u) => {
        let y = 0.93;
        for (let i = 0; i < 6; i++) y = skirtAt(n.at(s * u, y).d);
        return n.at(s * u, y).p;
      });
      for (let i = 0; i + 1 < pts.length; i++) {
        const [a, b] = [pts[i]!, pts[i + 1]!];
        const zi = -s * (HOLLOW + 0.005);
        const [ai, bi]: [Vec3, Vec3] = [[a[0], a[1], zi], [b[0], b[1], zi]];
        m.facets("skirtDark", [a, b, bi, a, bi, ai], [0, -1, 0]);
      }
    }
  });
}

/** The hollow under the lip: its side walls and roof, the headstock behind, the floor under the cab. */
function hollow(m: MeshBuilder, tip: number): void {
  m.scope("hollow", () => {
    const xb = tip - HEADSTOCK;
    // the side walls down to the skirts' edge
    for (const s of [-1, 1]) {
      const wall: Pt[] = [[xb, skirtAt(HEADSTOCK)], [tip - 0.17, 0.925], [tip - 0.17, LIP + 0.01], [xb, LIP + 0.01]];
      m.sweep("skirtDark", "z", wall, s * (HOLLOW + 0.002), wall, s * (HOLLOW + 0.03));
    }
    block(m, "skirtDark", xb, tip - 0.13, LIP, LIP + 0.03, -HOLLOW, HOLLOW);
    m.scope("headstock", () => block(m, "headstock", xb - 0.06, xb, 0.74, LIP + 0.02, -HOLLOW - 0.02, HOLLOW + 0.02));
    // the floor under the cab, 1 mm over the skirts' edge
    const [d0, d1] = [HEADSTOCK + 0.02, 0.92];
    const poly: Pt[] = [[tip - d0, skirtAt(d0) + 0.001], [tip - d1, skirtAt(d1) + 0.001], [tip - d1, 1.0], [tip - d0, 1.0]];
    m.sweep("skirtDark", "z", poly, -1.4245, poly, 1.4245);
  });
}

/** The buffers: a tapering box out of the hollow, a short stock, and the big clipped rectangular head with its greased middle. */
function buffers(m: MeshBuilder, tip: number, head: number, box: string): void {
  m.scope("buffers", () => {
    for (const s of [-1, 1]) m.scope(s < 0 ? "buffer 1" : "buffer 2", () => {
      const z = s * 0.875, y = 1.05;
      const ring = (hw: number, y0: number, y1: number): Pt[] => [[z - hw, y0], [z + hw, y0], [z + hw, y1], [z - hw, y1]];
      m.sweep(box, "x", ring(0.2, 0.83, 1.235), tip - HEADSTOCK + 0.01, ring(0.18, 0.87, 1.215), head - 0.24);
      const stock = ngon(10, 0.12, 0, z, y);
      m.sweep("steel", "x", stock, head - 0.25, stock, head - 0.06);
      // clipped more on the inside, as the heads are
      const o = (a: number, b: number): Vec3 => [head - 0.003, y + b, z + s * a];
      m.slab("bufferHead", [o(-0.3, -0.08), o(-0.2, -0.19), o(0.2, -0.19), o(0.28, -0.11), o(0.3, 0), o(0.28, 0.11), o(0.2, 0.19), o(-0.2, 0.19), o(-0.3, 0.08)], [-0.07, 0, 0]);
      const worn = ngon(10, 1, 0, 0, 0).map(([a, b]): Vec3 => [head, y + b * 0.12, z + a * 0.21]);
      m.slab("steel", worn, [-0.002, 0, 0]);
    });
  });
}

/** The screw coupling and the air hoses hanging in loops beside it. */
function drawGear(m: MeshBuilder, tip: number, head: number): void {
  const xb = tip - HEADSTOCK;
  m.scope("coupling", () => {
    block(m, "underframe", xb, head - 0.2, 0.98, 1.12, -0.07, 0.07);
    block(m, "steel", head - 0.27, head - 0.12, 0.96, 1.2, -0.035, 0.035);
    for (const z of [-0.07, 0.07]) m.rod("steel", [head - 0.2, 1.04, z], [head - 0.27, 0.62, z], 0.02, 6);
    m.rod("steel", [head - 0.24, 0.84, -0.13], [head - 0.24, 0.84, 0.13], 0.03, 6);
    block(m, "steel", head - 0.3, head - 0.24, 0.58, 0.66, -0.1, 0.1);
  });
  m.scope("hoses", () => {
    for (const [z, fall] of [[-0.42, 0.56], [-0.26, 0.6], [0.3, 0.55], [0.46, 0.6]] as const) {
      const x0 = xb + 0.04;
      const pts: Vec3[] = [[x0, 1.02, z], [x0 + 0.2, 0.92, z], [x0 + 0.24, 0.7, z], [x0 + 0.16, fall, z + 0.05], [x0 + 0.02, fall + 0.06, z + 0.1]];
      for (let i = 0; i + 1 < pts.length; i++) m.rod("rubber", pts[i]!, pts[i + 1]!, 0.026, 6);
    }
  });
}
