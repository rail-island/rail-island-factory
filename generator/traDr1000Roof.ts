// The roof of the TRA DR1000 (traDr1000.ts), s metres behind the +X end face, through the solved cameras of
// 45DRC1024, 1025 and 1030 (assets/tra-dr1000/SOURCES.md): a chain of trapezoid hoods from y 3.45..3.53 to
// 3.86, their long sides sloping in from lat 0.83..1.07 to 0.5:
//   an air conditioner at either end, its end face leaning back between two chamfers (s 0.68..1.2 to 1.06),
//   grilles in its sides; the coolers' long hood s 4.85..9.9 with two dark grilles a side; two pipes across
//   s 9.95..10.7; two more hoods up to 13.1 and 15.25; the exhaust and its flat shield at s 3.6..4.4

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import { DR1000_TIP } from "./traDr1000Cab.ts";
import { block, side } from "./vehicleParts.ts";

type P3 = [number, number, number];
type Pt = [number, number];

export const DR1000_ROOF_PALETTE: Record<string, MaterialSpec> = {
  hoodTop: { color: "#a2a4a4", metallic: 0.1, roughness: 0.6 },
  hoodEnd: { color: "#85878a", roughness: 0.7 },
  grille: { color: "#4b4d50", roughness: 0.8 },
  roofGear: { color: "#5b5d60", roughness: 0.75 },
};
const X = (s: number): number => DR1000_TIP - s;
export const DR1000_LENGTH = 2 * DR1000_TIP;

const quad = (m: MeshBuilder, mat: string, q: readonly P3[], n: P3): void => {
  const tris: P3[] = [];
  for (let i = 1; i + 1 < q.length; i++) tris.push(q[0]!, q[i]!, q[i + 1]!);
  m.facets(mat, tris, n);
};

interface Hood { s: Pt; top: Pt; y: Pt; lat: Pt }
/** A trapezoid hood: its foot from s[0] to s[1], its top from top[0] to top[1], heights y, half widths lat (foot, top). */
function hood(m: MeshBuilder, h: Hood): void {
  const [a, b] = h.s, [c, d] = h.top, [y0, y1] = h.y, [w, v] = h.lat;
  quad(m, "hoodTop", [[X(c), y1, -v], [X(d), y1, -v], [X(d), y1, v], [X(c), y1, v]], [0, 1, 0]);
  for (const k of [-1, 1]) {
    quad(m, "hoodTop", [[X(a), y0, k * w], [X(b), y0, k * w], [X(d), y1, k * v], [X(c), y1, k * v]], [0, 0.6, k]);
    quad(m, "roofGear", [[X(a), 3.3, k * (w - 0.05)], [X(b), 3.3, k * (w - 0.05)], [X(b), y0, k * w], [X(a), y0, k * w]], [0, -0.1, k]);
  }
  for (const [p, q, e] of [[a, c, 1], [b, d, -1]] as const) {
    quad(m, "hoodEnd", [[X(p), y0, -w], [X(p), y0, w], [X(q), y1, v], [X(q), y1, -v]], [e, 0.3, 0]);
    quad(m, "roofGear", [[X(p), 3.3, -w + 0.05], [X(p), 3.3, w - 0.05], [X(p), y0, w], [X(p), y0, -w]], [e, -0.1, 0]);
  }
}
/** A panel on a hood's sloping side k between s0 and s1, from f0 to f1 of the slope, `out` off it. */
function onSlope(m: MeshBuilder, mat: string, h: Hood, k: number, s0: number, s1: number, f0: number, f1: number, out: number): void {
  const p = (s: number, f: number): P3 => [X(s), h.y[0] + (h.y[1] - h.y[0]) * f + out * 0.6, k * (h.lat[0] + (h.lat[1] - h.lat[0]) * f + out * 0.8)];
  quad(m, mat, [p(s0, f0), p(s1, f0), p(s1, f1), p(s0, f1)], [0, 0.6, k]);
}

/** An air conditioner by the end face at s 0 (`flip`: by the far one): its end leans back between chamfers. */
function conditioner(m: MeshBuilder, flip: boolean): void {
  const S = (s: number): number => (flip ? DR1000_LENGTH - s : s), e = flip ? -1 : 1;
  const [y0, y1, w, v] = [3.52, 3.862, 0.84, 0.51];
  const p = (s: number, y: number, z: number): P3 => [X(S(s)), y, z];
  quad(m, "hoodTop", [p(1.08, y1, -v + 0.02), p(3.41, y1, -v), p(3.41, y1, v), p(1.08, y1, v - 0.02)], [0, 1, 0]);
  quad(m, "hoodEnd", [p(0.68, y0 - 0.02, -0.5), p(0.68, y0 - 0.02, 0.5), p(1.08, y1, 0.49), p(1.08, y1, -0.49)], [e, 0.8, 0]);
  quad(m, "hoodEnd", [p(3.41, y0, -w), p(3.41, y0, w), p(3.41, y1, v), p(3.41, y1, -v)], [-e, 0, 0]);
  m.scope("hatch", () => quad(m, "grille", [p(0.745, 3.56 + 0.01, -0.26), p(0.745, 3.57, 0.26), p(0.8, 3.617, 0.26), p(0.8, 3.617, -0.26)].map(([x, y, z]): P3 => [x + e * 0.006, y + 0.004, z]), [e, 0.8, 0]));
  for (const k of [-1, 1]) {
    quad(m, "hoodEnd", [p(0.68, y0 - 0.02, k * 0.5), p(1.22, y0, k * w), p(1.08, y1, k * 0.49)], [e, 0.8, k]);
    quad(m, "hoodTop", [p(1.22, y0, k * w), p(3.41, y0, k * w), p(3.41, y1, k * v), p(1.08, y1, k * 0.49)], [0, 0.6, k]);
    // its grille, ribbed along the car, and the mounting rail with its feet
    const h: Hood = { s: [0, 0], top: [0, 0], y: [y0, y1], lat: [w, v] };
    m.scope("grille", () => {
      onSlope(m, "grille", h, k, S(1.32), S(2.3), 0.16, 0.94, 0.006);
      for (let i = 0; i < 6; i++) onSlope(m, "hoodEnd", h, k, S(1.34), S(2.28), 0.2 + i * 0.12, 0.245 + i * 0.12, 0.011);
    });
    const [x0, x1] = [X(S(1.2)), X(S(3.38))].sort((a, b) => a - b) as [number, number];
    quad(m, "roofGear", [p(1.22, 3.36, k * 0.8), p(3.41, 3.36, k * 0.8), p(3.41, y0, k * w), p(1.22, y0, k * w)], [0, -0.1, k]);
    block(m, "grille", x0, x1, 3.36, 3.395, ...side(k, 0.86, 0.9));
  }
  for (const q of [[p(0.68, y0 - 0.02, -0.5), p(0.68, y0 - 0.02, 0.5), p(0.74, 3.4, 0.5), p(0.74, 3.4, -0.5)], ...[-1, 1].map((k) => [p(0.68, y0 - 0.02, k * 0.5), p(1.22, y0, k * w), p(1.22, 3.36, k * 0.8), p(0.74, 3.4, k * 0.5)])]) quad(m, "roofGear", q, [e, 0, q[1]![2] + q[0]![2]]);
  quad(m, "roofGear", [p(3.41, 3.36, -0.8), p(3.41, 3.36, 0.8), p(3.41, y0, w), p(3.41, y0, -w)], [-e, 0, 0]);
}

export function dr1000Roof(m: MeshBuilder): void {
  m.scope("front air conditioner", () => conditioner(m, false));
  m.scope("rear air conditioner", () => conditioner(m, true));
  m.scope("cooler hood", () => {
    const h: Hood = { s: [4.6, 9.95], top: [4.95, 9.75], y: [3.5, 3.85], lat: [1.04, 0.5] };
    hood(m, h);
    for (const k of [-1, 1]) {
      m.scope("grilles", () => { for (const s of [5.38, 5.72, 6.86, 7.2]) onSlope(m, "grille", h, k, s, s + 0.3, 0.1, 0.94, 0.006); });
      m.scope("feet", () => { for (const s of [5.2, 7.2, 9.2]) block(m, "roofGear", X(s) - 0.05, X(s) + 0.05, 3.3, 3.43, ...side(k, 0.9, 1.06)); });
    }
    m.scope("fans", () => { for (const s of [5.9, 7.2, 8.5]) m.slab("roofGear", ngon(10, 0.3, Math.PI / 10, X(s), 0).map(([a, z]): P3 => [a, 3.849, z]), [0, 0.02, 0]); });
  });
  m.scope("middle hoods", () => {
    hood(m, { s: [10.7, 13.06], top: [10.98, 12.82], y: [3.48, 3.82], lat: [0.98, 0.55] });
    hood(m, { s: [13.2, 15.3], top: [13.42, 15.1], y: [3.48, 3.82], lat: [0.98, 0.55] });
  });
  m.scope("pipes", () => {
    for (const s of [10.13, 10.45]) {
      const ring = ngon(8, 0.13, Math.PI / 8, X(s), 3.68);
      m.sweep("hoodTop", "z", ring, -0.62, ring, 0.62);
      for (const k of [-1, 1]) { m.rod("roofGear", [X(s), 3.68, k * 0.6], [X(s) - 0.12, 3.36, k * 0.96], 0.06, 5); block(m, "roofGear", X(s) - 0.05, X(s) + 0.05, 3.42, 3.6, ...side(k, 0.34, 0.42)); }
    }
  });
  m.scope("exhaust", () => {
    const [x0, x1] = [X(4.42), X(3.62)];
    block(m, "roofGear", x0, x1, 3.69, 3.715, -0.62, 0.62);
    for (const x of [x0 + 0.06, x1 - 0.06]) for (const k of [-1, 1]) block(m, "roofGear", x - 0.025, x + 0.025, 3.4, 3.69, ...side(k, 0.5, 0.55));
    for (const z of [-0.28, 0.28]) {
      const ring = (r: number, y: number): P3[] => ngon(8, r, Math.PI / 8, X(4.02), z).map(([a, b]): P3 => [a, y, b]);
      m.slab("roofGear", ring(0.1, 3.714), [0, 0.09, 0]);
      m.slab("grille", ring(0.15, 3.804), [0, 0.03, 0]);
    }
    m.emit("smoke", [X(4.02), 3.86, 0.28], 0.075);
  });
}
