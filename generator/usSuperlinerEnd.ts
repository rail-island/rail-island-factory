// The Amtrak Superliner's end wall (usSuperliner.ts; docs/models/us-carbodies.md), the same at
// both ends: the diaphragm with its curtain door at the upper deck, the two collision posts it
// stands on, the trainline sockets and hoses, the buffer beams and the tight-lock coupler.
// Measured with a camera fitted to photo-amtrak-34122-at-sanford.jpg. Places across the end are
// given as v, metres toward the left hand of whoever looks at it; `o` metres out from the wall.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { SL_BANDS, SL_END, SL_GAP, SL_ROOF, SL_SHOULDER, SL_TOP, slRounded, slSkin } from "./usSuperlinerShell.ts";
import type { Pt } from "./sliceLoft.ts";

/** The diaphragm's face: its half width, foot and head, and how far it stands out. */
export const SL_DIAPHRAGM = { half: 0.63, y0: 2.52, y1: 4.8, out: 0.33 };
/** The coupler's middle over the rail. */
const COUPLER = 0.88;

export function slEndWall(m: MeshBuilder, e: number): void {
  const X = (o: number): number => e * (SL_END + o);
  /** A box over v, y and o. */
  const box = (mat: string, v0: number, v1: number, y0: number, y1: number, o0: number, o1: number): void =>
    block(m, mat, Math.min(X(o0), X(o1)), Math.max(X(o0), X(o1)), y0, y1, Math.min(e * v0, e * v1), Math.max(e * v0, e * v1));
  /** A ring of (v, y) points carried from o0 to o1. */
  const push = (mat: string, q: readonly Pt[], o0: number, o1: number): void => {
    const ring = q.map(([v, y]): Pt => [e * v, y]);
    m.sweep(mat, "x", ring, Math.min(X(o0), X(o1)), ring, Math.max(X(o0), X(o1)));
  };
  const disc = (mat: string, v: number, y: number, r: number, o0: number, o1: number, n = 12): void => push(mat, ngon(n, r, 0, v, y), o0, o1);
  const P = (v: number, y: number, o: number): Vec3 => [X(o), y, e * v];
  const pipe = (mat: string, pts: ReadonlyArray<readonly [number, number, number]>, r: number, n = 5): void => {
    for (let i = 0; i + 1 < pts.length; i++) m.rod(mat, P(pts[i]![0], pts[i]![1], pts[i]![2]), P(pts[i + 1]![0], pts[i + 1]![1], pts[i + 1]![2]), r, n);
  };

  // the bright angle that closes the corner between the side or the roof and the wall
  m.scope("corner angle", () => {
    const q: Pt[] = [...SL_BANDS.map((b): Pt => [slSkin(b[0]).z, b[0]]), [slSkin(SL_SHOULDER).z, SL_SHOULDER], ...SL_ROOF, [0, SL_TOP]].filter((_, i) => i === 0 || i >= SL_BANDS.length) as Pt[];
    const inner = q.map(([z, y], i): Pt => [Math.max(0, z - (i < 3 ? 0.05 : 0.04)), y > SL_SHOULDER ? y - 0.045 * Math.min(1, (y - SL_SHOULDER) / 0.5) : y]);
    for (const s of [1, -1])
      for (let i = 0; i + 1 < q.length; i++) {
        const [a, b, c, d] = [q[i]!, q[i + 1]!, inner[i + 1]!, inner[i]!];
        const V = (p: Pt, o: number): Vec3 => [X(o), p[1], s * p[0]];
        // it rises from the corner to its inner edge, which turns back to the wall
        m.facets("slBright", [V(a, 0), V(b, 0), V(c, 0.008), V(a, 0), V(c, 0.008), V(d, 0.008)], [e, 0, 0]);
        m.facets("slBright", [V(d, -0.004), V(c, -0.004), V(c, 0.008), V(d, -0.004), V(c, 0.008), V(d, 0.008)], [0, -Math.abs(c[0] - d[0]) - 0.001, -s * Math.abs(c[1] - d[1])]);
      }
  });

  m.scope("diaphragm", () => {
    const { half, y0, y1, out } = SL_DIAPHRAGM;
    push("slBellows", slRounded(-half + 0.03, half - 0.03, y0 + 0.03, y1 - 0.03, 0.14), -0.02, out - 0.08);
    push("slBright", slRounded(-half - 0.01, half + 0.01, y0 - 0.01, y1 + 0.01, 0.16), out - 0.12, out - 0.085);
    push("slCurtain", slRounded(-half, half, y0, y1, 0.15), out - 0.04, out);
    box("slCurtain", -half - 0.11, half + 0.11, y0 - 0.1, y0 - 0.015, -0.03, out - 0.06);
    // the curtain door: its strips, two handles and the window in its frame
    m.scope("curtain door", () => {
      const strip = (v0: number, v1: number, a: number, b: number): void => box("slBright", v0, v1, a, b, out - 0.01, out + 0.01);
      strip(0.43, 0.475, 2.76, 3.66); strip(0.43, 0.475, 4.0, 4.6);
      strip(-0.475, -0.43, 2.76, 4.6);
      strip(-0.43, 0.43, 2.76, 2.8); strip(-0.43, 0.43, 4.56, 4.6);
      for (const [a, b] of [[3.15, 3.45], [3.71, 4.02]] as const) { box("slBright", 0.245, 0.285, a, b, out - 0.01, out + 0.02); }
      disc("slSteel", 0.265, 3.6, 0.035, out - 0.01, out + 0.02, 8);
      push("slBright", slRounded(-0.25, 0.21, 3.89, 4.4, 0.09), out - 0.01, out + 0.014);
      const q = slRounded(-0.215, 0.175, 3.925, 4.365, 0.07).map(([v, y]) => P(v, y, out + 0.018));
      const tris: Vec3[] = [];
      for (let i = 1; i + 1 < q.length; i++) tris.push(q[0]!, q[i]!, q[i + 1]!);
      m.facets("glass", tris, [e, 0, 0]);
    });
    for (const v of [-0.36, 0.36]) { box("slSteel", v - 0.03, v + 0.03, y1 - 0.02, y1 + 0.1, 0.0, 0.03); }
  });

  m.scope("collision posts", () => {
    for (const k of [1, -1]) {
      box("slSteel", k * 0.675, k * 0.75, 2.5, 4.83, -0.015, 0.1);
      box("slEnd", k * 0.43, k * 0.68, 1.27, 2.45, -0.01, 0.22);
      // the post's seam and its foot cut back to the draft sill
      box("slShade", k * 0.55, k * 0.56, 1.28, 2.44, 0.21, 0.224);
      const foot: Array<[number, number]> = [[X(-0.01), 1.27], [X(0.22), 1.27], [X(0.05), 1.04], [X(-0.01), 1.04]];
      if (e < 0) foot.reverse();
      const [z0, z1] = [Math.min(e * k * 0.43, e * k * 0.68), Math.max(e * k * 0.43, e * k * 0.68)];
      m.sweep("slGrime", "z", foot, z0, foot, z1);
    }
  });

  m.scope("between the posts", () => {
    box("slShade", -0.43, 0.43, 1.76, 2.45, -0.01, 0.02);
    box("slEnd", -0.31, 0.31, 2.03, 2.29, 0.01, 0.035);
    box("slBright", -0.43, 0.43, 1.69, 1.745, -0.01, 0.2);
    box("slGrime", -0.43, 0.43, 1.09, 1.69, -0.01, 0.015);
    box("slPanel", -0.39, 0.38, 1.13, 1.55, 0.01, 0.035);
    disc("slCapBlue", 0.02, 1.88, 0.09, 0.01, 0.11); box("slCapBlue", -0.05, 0.05, 1.955, 2.0, 0.02, 0.13);
    disc("slCapWhite", -0.25, 1.88, 0.09, 0.01, 0.11); box("slCapWhite", -0.32, -0.2, 1.955, 2.0, 0.02, 0.13);
  });

  m.scope("marker lights", () => {
    for (const k of [1, -1]) { disc("slBright", k * 1.04, 3.4, 0.105, -0.01, 0.03, 12); disc("slMarker", k * 1.04, 3.4, 0.075, 0.02, 0.05, 10); }
  });

  m.scope("hand rails", () => {
    for (const k of [1, -1]) {
      pipe("slBright", [[k * 0.8, 1.97, 0.09], [k * 0.8, 3.03, 0.09]], 0.022, 6);
      for (const y of [2.15, 2.99]) box("slSteel", k * 0.77, k * 0.83, y - 0.04, y + 0.04, -0.01, 0.1);
      // the orange end-door and trainline boxes at the rails' feet
      box("slOrange", k * 0.7, k * 0.91, 1.8, 1.96, 0.0, 0.16);
      box("slSoot", k * 0.73, k * 0.88, 1.72, 1.8, 0.0, 0.1);
      box("slInk", k * 0.76, k * 0.85, 1.855, 1.905, 0.15, 0.164);
    }
  });

  m.scope("placards", () => {
    for (const k of [1, -1]) {
      box("slCapWhite", k * 1.2, k * 1.4, 1.86, 2.115, -0.005, 0.01);
      box("slPlug", k * 1.21, k * 1.39, 2.07, 2.105, 0.0, 0.014);
      for (const y of [1.885, 1.95, 2.015]) box("slInk", k * 1.3 - 0.03, k * 1.3 + 0.03, y, y + 0.045, 0.0, 0.014);
    }
  });

  // the dirty field under the wall: bolted plates, the big sockets, the plugs with their cables
  m.scope("lower wall", () => {
    for (const k of [1, -1]) {
      box("slGrime", k * 0.69, k * 1.49, 1.27, 1.74, -0.01, 0.012);
      box("slSoot", k * 1.045, k * 1.055, 1.28, 1.73, 0.0, 0.016);
      box("slSoot", k * 0.7, k * 1.48, 1.5, 1.51, 0.0, 0.016);
      disc("slDark", k * 1.28, 1.6, 0.105, 0.0, 0.13, 8);
      box("slDark", k * 1.19, k * 1.37, 1.66, 1.72, 0.0, 0.16);
      box("slPlug", k * 0.74, k * 0.9, 1.34, 1.45, 0.0, 0.16);
      if (k > 0) { disc("slPlug", 1.02, 1.4, 0.065, 0.0, 0.1, 8); pipe("slSoot", [[1.0, 1.4, 0.1], [0.97, 1.2, 0.2], [0.95, 0.9, 0.22], [0.86, 0.73, 0.24], [0.62, 0.7, 0.2]], 0.036, 5); }
      else disc("slCapBlue", -1.03, 1.4, 0.085, 0.0, 0.1, 10);
      // two black cables hanging in a loop from the plug
      for (const c of [0, 1]) pipe("slBellows", [[k * (0.82 - c * 0.05), 1.39, 0.15], [k * (0.72 - c * 0.05), 1.22, 0.27], [k * (0.7 - c * 0.04), 0.92, 0.3], [k * (0.78 - c * 0.02), 0.75, 0.3], [k * (0.91 + c * 0.01), 0.79, 0.27], [k * (0.96 + c * 0.03), 1.02, 0.2]], 0.021, 4);
      // the two heavy buffer beams with the gap between them, and the post at the corner
      box("slGrime", k * 0.68, k * 1.47, 1.09, 1.26, -0.02, 0.13);
      box("slGrime", k * 0.64, k * 1.42, 0.78, 0.92, -0.3, 0.15);
      box("slGrime", k * 1.42, k * 1.5, 0.72, 1.1, -0.06, 0.13);
      box("slDark", k * 0.52, k * 1.41, 0.92, 1.1, -0.34, -0.28);
      box("slGrime", k * 0.5, k * 0.66, 0.7, 1.05, -0.3, 0.06);
      // the hand iron across the gap, the air hose at the corner
      pipe("slBright", [[k * 1.37, 1.1, 0.1], [k * 1.37, 1.0, 0.17], [k * 0.92, 1.0, 0.17], [k * 0.92, 1.1, 0.1]], 0.016, 4);
      box("slSoot", k * 1.27, k * 1.38, 0.79, 0.94, 0.14, 0.2);
      pipe("slSoot", [[k * 1.33, 0.82, 0.18], [k * 1.35, 0.64, 0.24], [k * 1.24, 0.52, 0.26], [k * 1.17, 0.36, 0.26]], 0.032, 5);
      box("slSoot", k * 1.11, k * 1.22, 0.3, 0.38, 0.21, 0.31);
    }
  });

  // a tight-lock coupler in its carrier, the lever and the chain
  m.scope("coupler", () => {
    box("slSoot", -0.5, 0.5, 0.68, 0.77, -0.3, 0.16);
    // the dark of the underframe behind it
    box("slDark", -0.7, 0.7, 0.7, 1.1, -0.62, -0.56);
    box("slRust", -0.13, 0.13, COUPLER - 0.1, COUPLER + 0.1, -0.5, 0.12);
    const head: Pt[] = [[-0.29, 0.76], [0.3, 0.74], [0.35, 0.82], [0.33, 0.98], [0.2, 1.04], [-0.22, 1.05], [-0.3, 0.98]];
    push("slRust", head, 0.08, SL_GAP - 0.1);
    push("slRust", [[-0.12, 0.72], [0.14, 0.72], [0.14, 1.03], [-0.12, 1.03]], SL_GAP - 0.1, SL_GAP);
    push("slRust", [[-0.28, 0.79], [-0.14, 0.79], [-0.14, 0.99], [-0.28, 0.99]], SL_GAP - 0.1, SL_GAP - 0.03);
    box("slOrange", 0.36, 0.52, 0.775, 0.84, 0.0, 0.17);
    pipe("slSoot", [[0.05, 0.66, 0.12], [-0.3, 0.66, 0.2], [-0.48, 0.72, 0.2], [-0.48, 1.0, 0.18]], 0.024, 6);
    pipe("slSteel", [[0.0, 0.74, 0.26], [-0.03, 0.36, 0.26]], 0.014, 4);
    pipe("slSoot", [[-0.2, 0.62, 0.22], [-0.05, 0.3, 0.26]], 0.03, 6);
  });
}
