// The raised cab of the KuHa 481 (jnr485Nose.ts): two windscreens curved round to the corners, a side window in two
// panes, the grey roof under its gutter, and on it the head lamp's rounded pod between two slatted grilles. Measured
// through the fitted cameras: the centre pillar's foot 2.53 m behind the lip at 3.22 m, its head at 2.76 m and 3.66 m,
// the corners' feet at 3.31 m; the roof lamp 3.99 m over the rail, its pod 0.84 m wide and 0.8 m long.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { type At, sheet } from "./jnr485Skin.ts";

/** The cab's plan at the windows' sill and head, [d, z] from the centre pillar round to the rear wall. */
const SILL: readonly Pt[] = [[2.525, 0], [2.526, 0.022], [2.55, 0.28], [2.65, 0.6], [2.83, 0.89], [3.06, 1.09], [3.31, 1.207], [3.385, 1.25], [3.735, 1.274], [3.775, 1.276], [4.12, 1.285], [4.24, 1.27], [4.32, 1.18], [4.35, 1.0], [4.35, 0]];
const HEAD: readonly Pt[] = [[2.761, 0], [2.762, 0.02], [2.78, 0.24], [2.855, 0.51], [2.99, 0.76], [3.17, 0.925], [3.382, 1.03], [3.45, 1.08], [3.785, 1.115], [3.825, 1.117], [4.17, 1.122], [4.27, 1.11], [4.33, 1.03], [4.36, 0.85], [4.36, 0]];
const SILL_Y: readonly number[] = [3.217, 3.217, 3.214, 3.207, 3.197, 3.187, 3.179, 3.182, 3.197, 3.199, 3.21, 3.21, 3.21, 3.21, 3.21];
const HEAD_Y: readonly number[] = [3.663, 3.663, 3.661, 3.655, 3.648, 3.64, 3.632, 3.628, 3.64, 3.641, 3.65, 3.65, 3.65, 3.65, 3.65];
/** What each stretch of the plan between the sill and the head is. */
const PANES: readonly string[] = ["trimBar", "cabGlass", "cabGlass", "cabGlass", "cabGlass", "cabGlass", "trimBar", "cabGlass", "trimBar", "cabGlass", "shell", "shell", "shell", "shell"];
/** The roof's rings over the gutter: height, how far it has closed in toward its middle. */
const ROOF: readonly Pt[] = [[3.735, 0], [3.79, 0.045], [3.83, 0.12], [3.858, 0.27], [3.876, 0.55], [3.884, 0.999]];
const MIDDLE = 3.6;

/** A point of the cab's wall: plan stretch i + f, t 0 at the sill and 1 at the head, `out` off it. */
function wall(i: number, t: number, f = 0, out = 0): Vec3 {
  const j = Math.min(i + 1, SILL.length - 1), mix = (a: number, b: number): number => a + (b - a) * f;
  const d0 = mix(SILL[i]![0], SILL[j]![0]), z0 = mix(SILL[i]![1], SILL[j]![1]), d1 = mix(HEAD[i]![0], HEAD[j]![0]), z1 = mix(HEAD[i]![1], HEAD[j]![1]);
  const y0 = mix(SILL_Y[i]!, SILL_Y[j]!), y1 = mix(HEAD_Y[i]!, HEAD_Y[j]!), d = d0 + (d1 - d0) * t, z = z0 + (z1 - z0) * t;
  const k = Math.max(0.25, Math.min(1, z / 1.2));
  return [d - out * (1 - k * 0.75), y0 + (y1 - y0) * t + out * 0.4, z < 1e-6 ? 0 : z + out * k];
}

export function drawCab(m: MeshBuilder, X: At): void {
  const inside: Vec3 = [MIDDLE, 3.3, 0], n = SILL.length;
  m.scope("cab", () => {
    m.scope("walls", () => {
      const rows: ReadonlyArray<readonly [number, number, string]> = [[-0.32, -0.055, "shell"], [-0.055, 0, "trimBar"], [0, 1, ""], [1, 1.035, "trimBar"], [1.035, 1.15, "shell"]];
      for (const [t0, t1, mat] of rows) for (let i = 0; i + 1 < n; i++) {
        const own = mat === "" ? PANES[i]! : mat === "trimBar" && i > 9 ? "shell" : mat;
        sheet(m, X, own, [[wall(i, t0), wall(i + 1, t0)], [wall(i, t1), wall(i + 1, t1)]], inside);
      }
    });
    m.scope("roof", () => {
      // the gutter's lip over the windows, then the roof closing in
      const lip = SILL.map((_, i): Vec3 => { const p = wall(i, 1.15, 0, 0.022); return [p[0], 3.722, p[2]]; });
      const edge = lip.map((p): Vec3 => [p[0], ROOF[0]![0], p[2]]);
      sheet(m, X, "roofG", [SILL.map((_, i): Vec3 => wall(i, 1.15)), lip], [MIDDLE, 4.4, 0]);
      sheet(m, X, "roofG", [lip, edge], inside);
      sheet(m, X, "roofG", ROOF.map(([y, k]): Vec3[] => edge.map((p): Vec3 => [MIDDLE + (p[0] - MIDDLE) * (1 - k), y, p[2] * (1 - k)])), [MIDDLE, 3.2, 0]);
    });
    m.scope("wipers", () => {
      for (const s of [1, -1]) {
        const at = (i: number, t: number, f: number, o: number): Vec3 => { const p = wall(i, t, f, o); return [X(p[0]), p[1], s * p[2]]; };
        const foot = at(3, -0.16, 0.2, 0.012), knee = at(3, 0.02, 0.1, 0.045), tip = at(2, 0.55, 0.7, 0.03);
        m.rod("wiper", foot, knee, 0.016, 5);
        m.rod("wiper", knee, tip, 0.011, 4);
        m.rod("wiper", at(2, 0.24, 0.92, 0.022), at(2, 0.84, 0.5, 0.022), 0.009, 4);
      }
    });
    roofLamp(m, X);
  });
}

/** The pod's sections: d behind the lip, half width, half height, middle height. */
const POD: ReadonlyArray<readonly [number, number, number, number]> = [
  [2.965, 0.33, 0.115, 3.985], [2.985, 0.375, 0.138, 3.985], [3.03, 0.405, 0.152, 3.985], [3.14, 0.42, 0.158, 3.982], [3.32, 0.405, 0.15, 3.975], [3.5, 0.35, 0.13, 3.96], [3.64, 0.26, 0.1, 3.94], [3.74, 0.14, 0.065, 3.92], [3.77, 0, 0, 3.91],
];
function roofLamp(m: MeshBuilder, X: At): void {
  const N = 9;
  const ring = (p: readonly [number, number, number, number]): Vec3[] => Array.from({ length: N + 1 }, (_, i): Vec3 => {
    const a = Math.PI / 2 - (i / N) * Math.PI, c = Math.cos(a), s = Math.sin(a);
    return [p[0], p[3] + p[2] * Math.sign(s) * Math.abs(s) ** 0.8, i === 0 || i === N ? 0 : p[1] * c ** 0.8];
  });
  m.scope("roof lamp", () => {
    sheet(m, X, "podGrey", POD.map(ring), [3.35, 3.96, 0]);
    // the flat front: the housing's face, the slatted grilles let into it either side of the lamp
    const f = POD[0]!, y = f[3], d = f[0];
    sheet(m, X, "podGrey", [ring(f), ring(f).map((p): Vec3 => [d, p[1], 0])], [3.35, 3.96, 0]);
    for (const s of [1, -1]) {
      const at = (z: number, v: number, o: number): Vec3 => [X(d - o), y + v, s * z], h = (z: number): number => 0.094 * Math.sqrt(Math.max(0, 1 - ((z - 0.13) / 0.19) ** 2)) + 0.004;
      const tris: Vec3[] = [];
      for (let i = 0; i < 6; i++) { const a = 0.15 + i * 0.027, b = a + 0.027; tris.push(at(a, -h(a), 0.004), at(b, -h(b), 0.004), at(b, h(b), 0.004), at(a, -h(a), 0.004), at(b, h(b), 0.004), at(a, h(a), 0.004)); }
      m.facets("louvre485", tris, [1, 0, 0]);
      for (let i = 0; i < 5; i++) { const a = 0.171 + i * 0.027, w = 0.0055, k = h(a) - 0.004; m.facets("podGrey", [at(a - w, -k, 0.012), at(a + w, -k, 0.012), at(a + w, k, 0.012), at(a - w, -k, 0.012), at(a + w, k, 0.012), at(a - w, k, 0.012)], [1, 0, 0]); }
    }
    // the lamp's drum, ring and lens
    const K = 18, P = (r: number, dd: number, i: number): Vec3 => [X(dd), y + 0.005 + r * Math.sin((i / K) * 2 * Math.PI), r * Math.cos((i / K) * 2 * Math.PI)];
    for (let i = 0; i < K; i++) {
      const a = ((i + 0.5) / K) * 2 * Math.PI, radial: Vec3 = [0, Math.sin(a), Math.cos(a)];
      const quad = (mat: string, r0: number, d0: number, r1: number, d1: number, nn: Vec3): void => m.facets(mat, [P(r0, d0, i), P(r0, d0, i + 1), P(r1, d1, i + 1), P(r0, d0, i), P(r1, d1, i + 1), P(r1, d1, i)], nn);
      quad("podGrey", 0.148, 3.06, 0.142, 2.9, radial);
      quad("chrome", 0.142, 2.9, 0.116, 2.89, [1, 0, 0]);
      m.facets("lampHead", [P(0.116, 2.89, i), P(0.116, 2.89, i + 1), P(0, 2.865, 0)], [1, 0, 0]);
    }
  });
}
