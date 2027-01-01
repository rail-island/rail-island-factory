// The SNCF Grand Confort coaches' own parts (frGrandConfort.ts): the end wall with its
// rubber gangway, jumper and buffers, the steps under the doors, the TEE board, the roof's
// intakes and hatches, the underfloor boxes and the Y 28 F bogie. d is metres back from
// the body's +X end, as in sliceBody.ts. Measured on the photographs named in
// assets/sncf-grand-confort/SOURCES.md; see docs/models/france-trains.md.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { coupling, extrude } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { sideDecal, sidePanel, surfacePoint, type SliceBody } from "./sliceBody.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { roundedOutline } from "./usTransit.ts";
import { decalX } from "./usHoodKit.ts";

export type XMap = (d: number) => number;

/** The x span between two stations, ordered. */
const span = (X: XMap, a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];

/** Painted letters of any width on the side (strokeFont.ts): centred at d, the foot at y, each `w` wide and `gap` apart; `stretch` widens them along the car, their upright strokes with them. */
export function wideLettering(m: MeshBuilder, b: SliceBody, X: XMap, s: number, mat: string, text: string, d: number, y: number, h: number, w: number, gap: number, stroke: number, proud: number, stretch = 1): void {
  const width = strokeWidth(text, w, gap);
  // the +Z side reads toward +X (against d), the -Z side the other way
  const tris = strokeText(text, -width / 2, y, h, w, gap, false, stroke).map(([u, v]): Pt => [d - s * stretch * u, v]);
  sideDecal(m, b, X, s, mat, tris, proud);
}

/** Letters on the lower side below the belly, whose half width runs between two rows [y, z] of `fold`: centred at d, the foot at y. */
export function lowerText(m: MeshBuilder, X: XMap, s: number, mat: string, text: string, d: number, y: number, h: number, w: number, gap: number, fold: readonly [Pt, Pt], proud: number): void {
  const [[ya, za], [yb, zb]] = fold;
  const width = strokeWidth(text, w, gap);
  const tris = strokeText(text, -width / 2, y, h, w, gap, false, h * 0.14).map(([u, v]): Vec3 => [X(d - s * u), v, s * (za + ((zb - za) * (v - ya)) / (yb - ya) + proud)]);
  m.facets(mat, tris, [0, 0, s]);
}

/** A strip on the body's outer surface on side s from d0 to d1 between heights ya and yb (the side or one facet of the roof), `proud` off it. */
export function surfaceStrip(m: MeshBuilder, b: SliceBody, X: XMap, s: number, mat: string, d0: number, d1: number, ya: number, yb: number, proud: number, depth = 0.02): void {
  const dm = (d0 + d1) / 2;
  const pa = surfacePoint(b, dm, ya, s).p, pb = surfacePoint(b, dm, yb, s).p;
  const k = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
  const nz = (pb[1] - pa[1]) / k, ny = -(pb[0] - pa[0]) / k;
  const at = (p: Pt, q: number): Pt => [s * (p[0] + nz * q), p[1] + ny * q];
  const ring: Pt[] = [at(pa, -depth), at(pb, -depth), at(pb, proud), at(pa, proud)];
  const [x0, x1] = span(X, d0, d1);
  m.sweep(mat, "x", ring, x0, ring, x1);
}

// --- the TEE board -----------------------------------------------------------------------------

/** The red board on the side's top edge: its half length, foot and head (the Limoges photograph, 1988). */
export const TEE_BOARD: { half: number; y: readonly [number, number] } = { half: 4.08, y: [3.2, 3.385] };
const TEE_LETTER = { y: 3.225, h: 0.135, w: 0.28, stretch: 2, pitch: 0.395 };
/** The words and where each begins from the board's left end. */
const TEE_WORDS: ReadonlyArray<{ text: string; at: number }> = [{ text: "TRANS", at: 0.14 }, { text: "EUROP", at: 2.7 }, { text: "EXPRESS", at: 5.37 }];

export function teeBoard(m: MeshBuilder, b: SliceBody, X: XMap, s: number, mid: number): void {
  m.scope("TEE board", () => {
    const [y0, y1] = TEE_BOARD.y;
    sidePanel(m, b, X, s, "teeRed", mid - TEE_BOARD.half, mid + TEE_BOARD.half, y0, y1, 0.02, 0.03);
    const { y, h, w, pitch, stretch } = TEE_LETTER;
    for (const word of TEE_WORDS)
      for (let i = 0; i < word.text.length; i++) {
        // the letter's middle from the board's middle, in the reader's direction
        const u = -TEE_BOARD.half + word.at + i * pitch + w / 2;
        const ch = word.text[i]!;
        // the raised letters' shadow edge under them, then their gold face
        wideLettering(m, b, X, s, "teeShade", ch, mid - s * (u + 0.008), y - 0.009, h, w / stretch, 0, 0.032, 0.026, stretch);
        wideLettering(m, b, X, s, "gold", ch, mid - s * u, y, h, w / stretch, 0, 0.032, 0.034, stretch);
      }
  });
}

// --- the roof ------------------------------------------------------------------------------------

/** A louvred air intake on the roof's slope over two of its facets (y a, b, c the facets' edges). */
export function intake(m: MeshBuilder, b: SliceBody, X: XMap, s: number, d0: number, d1: number, ys: readonly [number, number, number]): void {
  for (let f = 0; f < 2; f++) {
    const [ya, yb] = [ys[f]!, ys[f + 1]!];
    surfaceStrip(m, b, X, s, "louvre", d0, d1, ya, yb, 0.008, 0.02);
    for (let i = 0; i < 3; i++) {
      const y = ya + ((yb - ya) * (i + 0.5)) / 3;
      surfaceStrip(m, b, X, s, "louvreSlat", d0 + 0.03, d1 - 0.03, y - 0.008, y + 0.008, 0.018, 0.009);
    }
  }
}

/** The two hatches in the roof over one end: a thin bar along each edge on clamps and the hoops across (the A3rtu's silhouette; the hoops from the inox sister car). */
export function roofHatches(m: MeshBuilder, b: SliceBody, X: XMap, s: number, ds: readonly number[], ys: readonly number[]): void {
  const y0 = ys[0]!, z = surfacePoint(b, ds[1]!, y0, s).p[0];
  m.rod("roofG", [X(ds[0]!), y0 + 0.022, s * (z + 0.02)], [X(ds[ds.length - 1]!), y0 + 0.022, s * (z + 0.02)], 0.02, 5);
  for (const d of ds) {
    for (let k = 0; k + 1 < ys.length; k++) surfaceStrip(m, b, X, s, "roofG", d - 0.025, d + 0.025, ys[k]! + 0.0005, ys[k + 1]! - 0.0005, 0.036, 0.02);
    const [x0, x1] = span(X, d - 0.045, d + 0.045);
    block(m, "roofG", x0, x1, y0 - 0.05, y0 + 0.05, ...side(s, z - 0.05, z + 0.055));
  }
}

// --- the ends ------------------------------------------------------------------------------------

/** The end's figures: the notch's depth and head, where the jumper hangs beside the buffer beam. */
export const NOTCH: { d: number; y: number } = { d: 0.28, y: 1.7 };

/** One end at station d0 facing e: the red wall's foot, the gangway's rubber rolls round the end door, the round tail lamps and the signs, the buffers. */
export function coachEnd(m: MeshBuilder, X: XMap, e: number, d0: number, gap: number): void {
  const wall = X(d0), out = (t: number): number => wall + e * t;
  const ax = (a: number, c: number): [number, number] => [Math.min(out(a), out(c)), Math.max(out(a), out(c))];
  m.scope("wall foot", () => block(m, "red", ...ax(-NOTCH.d - 0.02, -0.002), 1.28, NOTCH.y, -0.84, 0.84));
  m.scope("end door", () => {
    decalX(m, "rubber", out(0.004), e, -0.5, 0.5, 1.34, 3.3);
    decalX(m, "endDoor", out(0.008), e, -0.42, 0.42, 1.36, 3.22);
    decalX(m, "rubber", out(0.011), e, -0.27, 0.27, 2.1, 2.95);
    decalX(m, "glass", out(0.014), e, -0.235, 0.235, 2.135, 2.915);
  });
  m.scope("gangway", () => {
    // each side: the rubber roll at the coupling plane, its thin web to the wall set well inside it, the red wall clear beside them
    const r = 0.145, tip = gap - 0.03 - r, z = 0.66, top = 3.36;
    for (const s of [1, -1]) {
      block(m, "rubber", ...ax(0, tip), 1.31, top - 0.06, ...side(s, 0.5, 0.55));
      m.prism("rubberRoll", ngon(12, r, 0, out(tip), s * z), 1.3, top - r * 0.5);
      m.cap("rubberRoll", ngon(12, r, 0, out(tip), s * z), 1.3, false);
    }
    block(m, "rubber", ...ax(0, tip), top - 0.11, top - 0.06, -0.55, 0.55);
    const roll: Ring = ngon(12, r, 0, out(tip), top);
    m.sweep("rubberRoll", "z", roll, -z - 0.17, roll, z + 0.17);
    // the roll's open ends
    for (const s of [1, -1]) extrude(m, "louvre", "z", ngon(8, r * 0.66, 0, out(tip), top), side(s, z + 0.17, z + 0.175));
    // the footplate between the rolls
    block(m, "buffer", ...ax(0, gap - 0.08), 1.26, 1.3, -0.56, 0.56);
  });
  m.scope("tail lamps", () => {
    for (const s of [1, -1]) {
      extrude(m, "red", "x", ngon(12, 0.15, 0, s * 1.07, 2.46), ax(-0.01, 0.045));
      extrude(m, "redDark", "x", ngon(12, 0.115, 0, s * 1.07, 2.46), ax(0.045, 0.06));
      extrude(m, "lampRed", "x", ngon(12, 0.085, 0, s * 1.07, 2.46), ax(0.06, 0.068));
    }
  });
  m.scope("signs", () => {
    // the 200 km/h lozenge and the electric heating plate, over the lamp on the reader's right
    const z = -e * 1.0;
    const flat = (mat: string, off: number, pts: ReadonlyArray<Pt>): void => {
      const p = pts.map(([u, v]): Vec3 => [out(off), v, z - e * u]);
      const tris: Vec3[] = [];
      for (let i = 1; i + 1 < p.length; i++) tris.push(p[0]!, p[i]!, p[i + 1]!);
      m.facets(mat, tris, [e, 0, 0]);
    };
    flat("white", 0.003, [[-0.16, 2.85], [-0.07, 2.805], [0.02, 2.85], [-0.07, 2.895]]);
    flat("red", 0.005, [[-0.13, 2.85], [-0.07, 2.82], [-0.01, 2.85], [-0.07, 2.88]]);
    flat("white", 0.003, [[0.05, 2.81], [0.22, 2.81], [0.22, 2.9], [0.05, 2.9]]);
    flat("redDark", 0.005, [[0.06, 2.82], [0.21, 2.82], [0.21, 2.89], [0.06, 2.89]]);
  });
  m.scope("jumper", () => {
    // the heating and lighting cable's socket in the corner's notch, its cable hanging
    for (const s of [1, -1]) {
      const z = 1.06;
      block(m, "jumper", ...ax(-0.2, -0.05), 1.5, NOTCH.y - 0.015, ...side(s, z - 0.12, z + 0.1));
      m.rod("jumper", [out(-0.1), 1.52, s * z], [out(-0.06), 1.33, s * (z + 0.02)], 0.06, 8);
      m.rod("rubber", [out(-0.06), 1.34, s * (z + 0.02)], [out(-0.1), 0.62, s * (z + 0.06)], 0.035, 6);
    }
  });
  m.scope("buffer beam", () => block(m, "underframe", ...ax(-0.25, 0.03), 0.82, 1.27, -1.22, 1.22));
  for (const s of [1, -1])
    m.scope(s > 0 ? "right buffer" : "left buffer", () => {
      const z = s * 0.875, y = 1.06, head = gap;
      extrude(m, "buffer", "x", ngon(8, 0.19, Math.PI / 8, z, y), ax(0.03, 0.09));
      extrude(m, "buffer", "x", ngon(12, 0.13, 0, z, y), ax(0.09, 0.36));
      extrude(m, "steel", "x", ngon(12, 0.1, 0, z, y), ax(0.36, head - 0.06));
      // the wide flat plate, its ribs fanning from the plunger behind it
      const plate: Ring = roundedOutline(z - 0.3, z + 0.3, y - 0.17, y + 0.17, 0.07);
      m.scope("head", () => extrude(m, "buffer", "x", plate, ax(head - 0.045, head)));
      for (const w of [1, -1]) {
        const rib: Ring = [[out(head - 0.045), z + w * 0.26], [out(head - 0.045), z + w * 0.1], [out(head - 0.22), z + w * 0.1]];
        m.prism("buffer", rib, y - 0.02, y + 0.02);
        m.cap("buffer", rib, y - 0.02, false);
      }
    });
  coupling(m, e, e * out(0.03), 1.0);
}

// --- below the body ------------------------------------------------------------------------------

/** The steps under the door d0..d1 (from this end; `mirror` maps to the other): the well's box, the long tread, the tapered hanger plate beside them toward the car's middle. */
export function doorSteps(m: MeshBuilder, X: XMap, s: number, at: (d: number) => number, d0: number, d1: number, foot: number): void {
  const x = (a: number, c: number): [number, number] => span(X, at(a), at(c));
  m.scope("steps", () => {
    block(m, "slate", ...x(d0 + 0.02, d1 - 0.02), foot - 0.22, foot - 0.004, ...side(s, 1.16, 1.2));
    for (const d of [d0 + 0.02, d1 - 0.1]) block(m, "slate", ...x(d, d + 0.08), foot - 0.24, foot - 0.004, ...side(s, 1.2, 1.27));
    block(m, "slate", ...x(d0 - 0.1, d1 + 0.14), foot - 0.27, foot - 0.235, ...side(s, 1.13, 1.42));
    // the hanger plate: wide at the sole bar, its edges curving in to a narrow foot
    const p: Pt[] = [[d1 + 0.14, foot - 0.004], [d1 + 0.64, foot - 0.004], [d1 + 0.55, foot - 0.24], [d1 + 0.5, 0.48], [d1 + 0.44, 0.44], [d1 + 0.24, 0.44], [d1 + 0.22, foot - 0.26], [d1 + 0.19, foot - 0.12]];
    const ring: Ring = p.map(([d, y]): [number, number] => [X(at(d)), y]);
    extrude(m, "slate", "z", ring, side(s, 1.24, 1.3));
  });
}

/** The boxes between the bogies on both sides and the sill between them; `bar` the bar car's larger set. */
export function underfloor(m: MeshBuilder, X: XMap, L: number, top: number, bar: boolean): void {
  const box = (mat: string, s: number, d0: number, d1: number, y0: number, z0: number, z1: number) => block(m, mat, ...span(X, d0, d1), y0, top, ...side(s, z0, z1));
  m.scope("centre sill", () => block(m, "under", ...span(X, 5.3, L - 5.3), 0.56, top, -0.3, 0.3));
  const rows: ReadonlyArray<readonly [number, number, number]> = bar
    ? [[5.9, 7.2, 0.46], [7.35, 9.3, 0.4], [9.9, 12.2, 0.44], [12.35, 14.2, 0.5], [14.4, 16.6, 0.36], [16.9, 18.2, 0.5]]
    : [[6.0, 7.6, 0.46], [8.0, 10.2, 0.42], [10.35, 11.7, 0.5], [12.6, 15.0, 0.4], [15.2, 16.3, 0.5], [16.6, 18.0, 0.46]];
  for (const s of [1, -1])
    m.scope(s > 0 ? "right boxes" : "left boxes", () => {
      for (const [a, c, y0] of rows) {
        const [d0, d1] = s > 0 ? [a, c] : [L - c, L - a];
        box("under", s, d0, d1, y0, 0.3, 1.14);
        // the lids' rims
        block(m, "boxRim", ...span(X, d0 + 0.06, d1 - 0.06), y0 + 0.04, y0 + 0.07, ...side(s, 1.14, 1.155));
        block(m, "boxRim", ...span(X, (d0 + d1) / 2 - 0.02, (d0 + d1) / 2 + 0.02), y0 + 0.07, top - 0.01, ...side(s, 1.14, 1.15));
      }
    });
}

/** The black RIC boards hanging under the side's foot near the car's middle, with their white lettering (the Limoges A8u). */
export function ricBoards(m: MeshBuilder, X: XMap, s: number, mid: number, top: number): void {
  const z = 1.2;
  const lay = (mat: string, off: number, u0: number, u1: number, y0: number, y1: number): void => {
    const P = (u: number, y: number): Vec3 => [X(mid - s * u), y, s * (z + off)];
    m.facets(mat, [P(u0, y0), P(u1, y0), P(u1, y1), P(u0, y0), P(u1, y1), P(u0, y1)], [0, 0, s]);
  };
  m.scope("boards", () => {
    for (const [u0, u1] of [[-2.3, -0.5], [-0.2, 1.3]] as const) {
      block(m, "under", ...span(X, mid - s * u0, mid - s * u1), top - 0.22, top + 0.02, ...side(s, z - 0.03, z));
      lay("white", 0.003, u0 + 0.05, u0 + 0.5, top - 0.19, top - 0.04);
      lay("under", 0.005, u0 + 0.07, u0 + 0.48, top - 0.175, top - 0.055);
      for (const y of [top - 0.17, top - 0.12, top - 0.07]) lay("white", 0.003, u0 + 0.62, u1 - 0.25, y, y + 0.018);
    }
    const tris = strokeText("200", 0, top - 0.155, 0.08, 0.07, 0.03, false, 0.013).map(([u, v]): Vec3 => [X(mid - s * (-2.15 + u)), v, s * (z + 0.007)]);
    m.facets("white", tris, [0, 0, s]);
  });
}

// --- the Y 28 F bogie ------------------------------------------------------------------------------

/** A coil spring at (x, z): bulging rings on a dark core. */
function spring(m: MeshBuilder, x: number, z: number, r: number, y0: number, y1: number, turns: number): void {
  const step = (y1 - y0) / turns, core = r * 0.72;
  for (let i = 0; i < turns; i++) {
    const y = y0 + i * step;
    m.loft("coilG", ngon(6, core, 0, x, z), y, ngon(6, r, 0, x, z), y + step * 0.5, false);
    m.loft("coilG", ngon(6, r, 0, x, z), y + step * 0.5, ngon(6, core, 0, x, z), y + step, false);
  }
}

/**
 * The Y 28 F at model x xc: a frame raised over the axle boxes and dropped between them, a coil
 * spring either side of each box, two secondary coils a side in the drop under the body's
 * bolster, the dampers, the discs on the axles and the cross beams. `top` the underside of the body.
 */
export function y28Bogie(m: MeshBuilder, xc: number, r: number, half: number, top: number): void {
  const N = 20, ay = r * Math.cos(Math.PI / N);
  const at = (p: ReadonlyArray<Pt>): Ring => p.map(([x, y]): [number, number] => [xc + x, y]);
  for (const dx of [-half, half])
    m.scope("wheelset", () => {
      const x = xc + dx, axle = ngon(8, 0.085, 0, x, ay);
      m.sweep("steel", "z", axle, -0.9, axle, 0.9);
      for (const s of [-1, 1]) {
        extrude(m, "steel", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        extrude(m, "wheel", "z", ngon(12, r * 0.82, 0, x, ay), side(s, 0.8, 0.82));
        m.scope("disc", () => extrude(m, "steel", "z", ngon(10, 0.3, 0, x, ay), side(s, 0.3, 0.42)));
      }
    });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right frame" : "left frame", () => {
      const h = half;
      m.scope("side beam", () => extrude(m, "bogieG", "z", at([
        [-h - 0.5, 0.64], [-h - 0.16, 0.7], [-h + 0.16, 0.7], [-h + 0.42, 0.66], [-0.62, 0.42], [0.62, 0.42], [h - 0.42, 0.66], [h - 0.16, 0.7], [h + 0.16, 0.7], [h + 0.5, 0.64],
        [h + 0.5, 0.78], [h + 0.2, 0.84], [h - 0.42, 0.82], [0.66, 0.6], [-0.66, 0.6], [-h + 0.42, 0.82], [-h - 0.2, 0.84], [-h - 0.5, 0.78],
      ]), side(s, 0.9, 1.08)));
      for (const w of [-1, 1]) {
        const x = xc + w * h;
        m.scope("axle box", () => {
          extrude(m, "bogieG", "z", ngon(10, 0.17, Math.PI / 10, x, ay), side(s, 0.84, 1.13));
          extrude(m, "hub", "z", ngon(8, 0.115, 0, x, ay), side(s, 1.13, 1.17));
          // the box's wings carrying the springs
          block(m, "bogieG", x - 0.34, x + 0.34, ay - 0.12, ay - 0.06, ...side(s, 0.88, 1.1));
          for (const k of [-1, 1]) spring(m, x + k * 0.25, s * 0.99, 0.088, ay - 0.06, 0.69, 2);
          // the damper at the frame's end
          m.rod("bogieG", [x + w * 0.42, ay - 0.06, s * 1.12], [x + w * 0.42, 0.66, s * 1.12], 0.042, 7);
          m.rod("steel", [x + w * 0.42, 0.66, s * 1.12], [x + w * 0.42, 0.78, s * 1.12], 0.022, 6);
          block(m, "bogieG", ...ordered(x + w * 0.3, x + w * 0.47), ay - 0.12, ay - 0.06, ...side(s, 1.1, 1.16));
        });
        m.scope("guard iron", () => block(m, "bogieG", ...ordered(x + w * 0.49, x + w * 0.53), 0.16, 0.7, ...side(s, 0.72, 0.89)));
        m.scope("caliper", () => block(m, "bogieG", ...ordered(x - w * 0.44, x - w * 0.24), 0.36, 0.62, ...side(s, 0.27, 0.45)));
      }
      m.scope("secondary springs", () => {
        block(m, "bogieG", xc - 0.52, xc + 0.52, 0.6, 0.63, ...side(s, 0.84, 1.14));
        for (const k of [-1, 1]) spring(m, xc + k * 0.27, s * 0.99, 0.17, 0.63, top - 0.05, 3);
        block(m, "bogieG", xc - 0.5, xc + 0.5, top - 0.05, top - 0.006, ...side(s, 0.82, 1.16));
        // the vertical damper between the two coils
        m.rod("bogieG", [xc, 0.5, s * 1.13], [xc, 0.7, s * 1.13], 0.045, 8);
        m.rod("steel", [xc, 0.7, s * 1.13], [xc, top - 0.03, s * 1.13], 0.024, 6);
      });
      m.scope("drag link", () => m.rod("steel", [xc - 0.7, 0.34, s * 1.12], [xc + 0.5, 0.34, s * 1.12], 0.03, 6));
      for (const d of [-0.68, 0.48]) block(m, "bogieG", xc + d - 0.04, xc + d + 0.04, 0.3, 0.46, ...side(s, 1.0, 1.14));
    });
  m.scope("cross beams", () => {
    for (const x of [-0.42, 0.42]) block(m, "bogieG", xc + x - 0.11, xc + x + 0.11, 0.43, 0.59, -0.9, 0.9);
    for (const w of [-1, 1]) block(m, "bogieG", ...ordered(xc + w * (half + 0.4), xc + w * (half + 0.48)), 0.66, 0.76, -0.9, 0.9);
    block(m, "bogieG", xc - 0.2, xc + 0.2, 0.44, top - 0.006, -0.2, 0.2);
  });
}

const ordered = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
