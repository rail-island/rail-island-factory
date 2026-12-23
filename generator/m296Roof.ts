// The roof of the CSD M 296.1 / CD 853 / 854 between its domes (m296Shape.ts), read from 853 025 seen from
// above and 854 027 and 032: the engine room's cooling air drawn in through long openings recessed in both
// slopes, three bays between upright fins with slanted slats across them; the hump over them with the two
// fans and the exhaust; a slatted louvre between guard rails on both slopes at the other end; box ventilators.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import { GUTTER, HW, INTAKE, INTAKE_Y, LOUVRE, ROOF_END, ROOF_HALF, quad, type Livery296, type P3 } from "./m296Shape.ts";

const zAt = (y: number): number => {
  for (let i = 1; i < ROOF_HALF.length; i++) {
    const [a, b] = [ROOF_HALF[i - 1]!, ROOF_HALF[i]!];
    if (y <= b[0]) return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return ROOF_HALF[ROOF_HALF.length - 1]![1];
};

function shell(m: MeshBuilder, L: Livery296): void {
  const [y0, y1] = INTAKE_Y;
  for (const s of [-1, 1]) {
    for (let j = 0; j + 1 < ROOF_HALF.length; j++) {
      const [[a, za], [b, zb]] = [ROOF_HALF[j]!, ROOF_HALF[j + 1]!];
      const cut = a >= y0 - 1e-6 && b <= y1 + 1e-6;
      const runs: Array<[number, number]> = cut ? [[-ROOF_END, INTAKE[0]], [INTAKE[1], LOUVRE[0]], [LOUVRE[1], ROOF_END]] : [[-ROOF_END, ROOF_END]];
      const mat = j <= 1 && L.domeBand ? L.domeBand : L.roof;
      for (const [p, q] of runs) quad(m, mat, [p, a, s * za], [q, a, s * za], [q, b, s * zb], [p, b, s * zb], [0, za - zb + 1e-3, s * (b - a)]);
    }
    // the gutter's lip under the roof's edge
    const z = ROOF_HALF[0]![1];
    quad(m, L.roof, [-ROOF_END, GUTTER, s * HW], [ROOF_END, GUTTER, s * HW], [ROOF_END, GUTTER, s * z], [-ROOF_END, GUTTER, s * z], [0, -1, 0]);
  }
  const top = ROOF_HALF[ROOF_HALF.length - 1]!;
  quad(m, L.roof, [-ROOF_END, top[0], -top[1]], [ROOF_END, top[0], -top[1]], [ROOF_END, top[0], top[1]], [-ROOF_END, top[0], top[1]], [0, 1, 0]);
}

/** An opening in the slope on side s: its dark walls, `inner` its back wall's z. */
function recess(m: MeshBuilder, s: number, [x0, x1]: readonly [number, number], inner: number): void {
  const [y0, y1] = INTAKE_Y;
  const mat = "intake";
  const P = (x: number, y: number, z: number): P3 => [x, y, s * z];
  quad(m, mat, P(x0, y0, zAt(y0)), P(x1, y0, zAt(y0)), P(x1, y0, inner), P(x0, y0, inner), [0, 1, 0]);
  quad(m, mat, P(x0, y1, zAt(y1)), P(x1, y1, zAt(y1)), P(x1, y1, inner), P(x0, y1, inner), [0, -1, 0]);
  quad(m, mat, P(x0, y0, inner), P(x1, y0, inner), P(x1, y1, inner), P(x0, y1, inner), [0, 0, s]);
  for (const [x, d] of [[x0, 1], [x1, -1]] as const) {
    const ys = [y0, 3.2, 3.35, y1];
    for (let i = 0; i + 1 < ys.length; i++) quad(m, mat, P(x, ys[i]!, zAt(ys[i]!)), P(x, ys[i + 1]!, zAt(ys[i + 1]!)), P(x, ys[i + 1]!, inner), P(x, ys[i]!, inner), [d, 0, 0]);
  }
}

/** A slat across an opening: its outer edge on the slope at y, rising inwards by `rise` over `deep`. */
function slat(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y: number, deep: number, rise: number, t: number): void {
  const z = zAt(y) - 0.012;
  const ring: Ring = [[s * z, y], [s * (z - deep), y + rise], [s * (z - deep), y + rise + t], [s * (z - 0.004), y + t]];
  m.sweep(mat, "x", ring, x0, ring, x1);
}

/** The engine room's opening on side s. */
export function intake(m: MeshBuilder, L: Livery296, s: number): void {
  const [x0, x1] = INTAKE;
  m.scope("recess", () => recess(m, s, INTAKE, 0.93));
  const bay = (x1 - x0) / 3;
  m.scope("fins", () => {
    for (const x of [x0 + bay, x0 + 2 * bay])
      m.slab("ribShade", ([[3.105, 0], [3.2, 0], [3.35, 0], [3.555, 0], [3.555, 0.2], [3.105, 0.3]] as Array<[number, number]>).map(([y, d]): P3 => [x - 0.012, y, s * (zAt(y) - 0.008 - d)]), [0.024, 0, 0]);
  });
  // the fins' bright outer edges
  m.scope("edges", () => {
    const ys = [3.105, 3.2, 3.35, 3.555];
    for (const x of [x0 + bay, x0 + 2 * bay]) for (let j = 0; j < 3; j++) {
      const [a, b] = [ys[j]!, ys[j + 1]!];
      const P = (dx: number, y: number): P3 => [x + dx, y, s * (zAt(y) - 0.003)];
      quad(m, L.roof, P(-0.02, a), P(0.02, a), P(0.02, b), P(-0.02, b), [0, zAt(a) - zAt(b), s * (b - a)]);
    }
  });
  m.scope("slats", () => {
    for (let i = 0; i < 3; i++) for (const y of [3.225, 3.37]) slat(m, L.roof, s, x0 + i * bay + 0.02, x0 + (i + 1) * bay - 0.02, y, 0.12, 0.03, 0.016);
  });
  m.scope("frame", () => {
    // the raised lip along the opening's upper edge
    const ring: Ring = [[s * (zAt(3.56) - 0.03), 3.565], [s * (zAt(3.56) + 0.012), 3.55], [s * (zAt(3.56) + 0.012), 3.575], [s * (zAt(3.56) - 0.03), 3.6]];
    m.sweep(L.roof, "x", ring, x0 - 0.03, ring, x1 + 0.03);
  });
}

/** The louvre over the last passenger door on side s, a bent guard rail at either end. */
export function louvre(m: MeshBuilder, s: number): void {
  const [x0, x1] = LOUVRE;
  m.scope("recess", () => recess(m, s, LOUVRE, 1.12));
  m.scope("slats", () => { for (let i = 0; i < 7; i++) slat(m, "grille", s, x0 + 0.01, x1 - 0.01, 3.12 + i * 0.061, 0.08, 0.035, 0.022); });
  m.scope("guard rails", () => {
    for (const x of [x0 - 0.05, x1 + 0.05]) {
      const p = (y: number, out: number): P3 => [x, y + out * 0.5, s * (zAt(y) + out * 0.8)];
      const run = [p(3.12, 0), p(3.15, 0.032), p(3.45, 0.05), p(3.62, 0.05), p(3.66, 0)];
      for (let i = 0; i + 1 < run.length; i++) m.rod("rail", run[i]!, run[i + 1]!, 0.013, 4);
    }
  });
}

/** A box ventilator, its lid leaning to the side. */
function box(m: MeshBuilder, mat: string, x: number, z: number, y: number, w: number, d: number): void {
  const q = (g: number): Array<[number, number]> => [[x - w + g, z - d + g], [x - w + g, z + d - g], [x + w - g, z + d - g], [x + w - g, z - d + g]];
  m.loft(mat, q(0.02), y, q(0), 4.0 > y ? 4.0 : y + 0.1);
}

function hump(m: MeshBuilder, L: Livery296): void {
  const plan = (x0: number, x1: number, w: number): Array<[number, number]> => [[x0, -w], [x0, w], [x1, w], [x1, -w]];
  const top = 4.2;
  m.scope("hump", () => { m.loft(L.roof, plan(-10.24, -7.2, 0.9), 3.8, plan(-10.24, -7.2, 0.88), 3.87, false); m.loft(L.roof, plan(-10.24, -7.2, 0.88), 3.87, plan(-10.12, -7.45, 0.6), top); });
  m.scope("fans", () => {
    for (const x of [-7.86, -8.76]) {
      const disc = (mat: string, r: number, y: number, n: number): void => m.facets(mat, ngon(n, r, 0, x, 0).flatMap((p, i, a): P3[] => { const q = a[(i + 1) % a.length]!; return [[x, y, 0], [p[0], y, p[1]], [q[0], y, q[1]]]; }), [0, 1, 0]);
      m.prism("rollGrey", ngon(16, 0.43, 0, x, 0), top - 0.01, top + 0.03, false);
      disc("rollGrey", 0.43, top + 0.03, 16);
      disc("intake", 0.39, top + 0.034, 16);
      for (const r of [0.31, 0.2]) { const [a, b] = [ngon(12, r, 0, x, 0), ngon(12, r - 0.02, 0, x, 0)]; for (let i = 0; i < 12; i++) { const j = (i + 1) % 12; quad(m, "rollGrey", [a[i]![0], top + 0.039, a[i]![1]], [a[j]![0], top + 0.039, a[j]![1]], [b[j]![0], top + 0.039, b[j]![1]], [b[i]![0], top + 0.039, b[i]![1]], [0, 1, 0]); } }
      disc("rollGrey", 0.09, top + 0.044, 12);
      for (let k = 0; k < 3; k++) { const t = (Math.PI * k) / 3, [cx, cz] = [Math.cos(t), Math.sin(t)]; quad(m, "rollGrey", [x - 0.39 * cx - 0.012 * cz, top + 0.042 + k * 5e-4, -0.39 * cz + 0.012 * cx], [x + 0.39 * cx - 0.012 * cz, top + 0.042 + k * 5e-4, 0.39 * cz + 0.012 * cx], [x + 0.39 * cx + 0.012 * cz, top + 0.042 + k * 5e-4, 0.39 * cz - 0.012 * cx], [x - 0.39 * cx + 0.012 * cz, top + 0.042 + k * 5e-4, -0.39 * cz - 0.012 * cx], [0, 1, 0]); }
    }
  });
  m.scope("exhaust", () => {
    m.prism("exhaust", ngon(12, 0.15, 0, -9.82, 0), top - 0.01, top + 0.04);
    m.prism("exhaust", ngon(12, 0.1, 0, -9.82, 0), top + 0.03, 4.36);
    m.emit("smoke", [-9.82, 4.36, 0], 0.1);
  });
  // hatches on the slopes
  m.scope("hatches", () => {
    for (const s of [-1, 1]) for (const x of [-9.7, -8.9, -8.1]) {
      const p = (dx: number, t: number): P3 => { const y = 3.87 + (top - 3.87) * t, z = 0.88 - 0.28 * t; return [x + dx, y + 0.003, s * (z + 0.003)]; };
      quad(m, "ribShade", p(-0.14, 0.28), p(0.14, 0.28), p(0.14, 0.72), p(-0.14, 0.72), [0, 0.28, s * 0.355]);
    }
  });
}

/** The roof with everything on it but the intakes, which the sides draw (`intake`, `louvre`). */
export function m296Roof(m: MeshBuilder, L: Livery296): void {
  m.scope("shell", () => shell(m, L));
  m.scope("hump", () => hump(m, L));
  if (L.duct)
    m.scope("duct", () => {
      const plan = (x0: number, x1: number, w: number): Array<[number, number]> => [[x0, -w], [x0, w], [x1, w], [x1, -w]];
      m.loft(L.roof, plan(-7.4, 7.6, 0.5), 3.95, plan(-7.4, 7.5, 0.4), 4.215);
    });
  m.scope("ribs", () => {
    // the sheets' welted joints
    for (let x = -6.6; x < 8.8; x += 2.1) for (const s of [-1, 1]) for (let j = 2; j + 1 < ROOF_HALF.length; j++) {
      const [[a, za], [b, zb]] = [ROOF_HALF[j]!, ROOF_HALF[j + 1]!];
      const k = Math.hypot(b - a, za - zb);
      const [ny, nz] = [((za - zb) / k) * 0.002, ((b - a) / k) * 0.002];
      quad(m, "ribShade", [x, a + ny, s * (za + nz)], [x + 0.03, a + ny, s * (za + nz)], [x + 0.03, b + ny, s * (zb + nz)], [x, b + ny, s * (zb + nz)], [0, ny, s * nz]);
    }
  });
  m.scope("ventilators", () => {
    if (!L.duct) box(m, "unitGrey", -3.05, 0, 4.08, 0.15, 0.24);
    box(m, "unitGrey", 9.42, 0, 4.08, 0.13, 0.24);
    for (const x of [6.62, 0.85]) for (const s of [-1, 1]) box(m, "unitGrey", x, s * 0.72, 3.84, 0.26, 0.09);
    // the round ones behind the domes
    for (const x of [-10.62, 10.62]) { m.loft("unitGrey", ngon(8, 0.08, 0, x, 0), 4.0, ngon(8, 0.13, 0, x, 0), 4.1, false); m.prism("unitGrey", ngon(8, 0.13, 0, x, 0), 4.1, 4.13); }
  });
  m.scope("hatch", () => {
    // its outline laid on the slopes: the long edges, and the cross ones broken where the roof's facets meet
    const yAt = (z: number): number => { for (let j = ROOF_HALF.length - 1; j > 0; j--) if (z <= ROOF_HALF[j - 1]![1]) { const [p, q] = [ROOF_HALF[j]!, ROOF_HALF[j - 1]!]; return p[0] + ((z - p[1]) / (q[1] - p[1])) * (q[0] - p[0]); } return GUTTER; };
    const strip = (x0: number, x1: number, a: number, b: number): void => {
      for (const s of [-1, 1]) quad(m, "ribShade", [x0, yAt(a) + 0.003, s * a], [x1, yAt(a) + 0.003, s * a], [x1, yAt(b) + 0.003, s * b], [x0, yAt(b) + 0.003, s * b], [0, 1, 0]);
    };
    strip(8.25, 8.98, 0.4, 0.42);
    for (const x of [8.25, 8.96]) { strip(x, x + 0.02, 0.02, 0.29); strip(x, x + 0.02, 0.29, 0.4); }
  });
}
