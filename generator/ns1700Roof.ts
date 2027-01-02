// The roof of the NS 1600 / 1700 (nl1700.ts), measured with the body through the same cameras.
//
// Over each cab stands the narrow air conditioner with its louvred front; on the 1700s the fan's sloping-fronted
// housing beside and behind it (1768, 1770, 1746, 1744, 1752), on the DB engines the box alone (1616, 1604).
// The brake resistor's hood lies 0.33 m off the middle toward cab 2, and its two flanks differ: upright louvres
// under a plain slope on the left, one tall sloping louvred flank on the right. The single-arm pantographs stand
// on cone insulators with their hinges toward the middle, the knee over the roof's middle and the head back over
// the base; the engine's line runs along the right of the roof on three insulators.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { surfaceDecal, surfacePanel, rect, sweepZ, type Place } from "./czElectricKit.ts";
import { pushRod } from "./cd163.ts";
import { liftable } from "./liftable.ts";
import { faceAt, wallAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";
import { bentRod } from "./atObb1142Body.ts";
import { CROWN } from "./ns1700Body.ts";

/** The resistor's hood: its foot's and ridge's ends, its section (z, y) from the left foot over the ridge. */
export const HOOD = { foot: [-2.68, 2.0], ridge: [-2.24, 1.58], section: [[-0.92, 3.66], [-0.9, 4.045], [-0.4, 4.22], [0.1, 4.275], [0.35, 3.67]] } as const;
/** The pantographs: the hinge's |x| and height, both arms, the base frame's ends. */
export const PANTO = { hinge: 4.25, y: 4.1, lower: 0.97, upper: 1.72, base: [4.33, 5.3], frame: 3.985 } as const;
/** The air conditioner and the housing behind it: |x| and z at the front end (the rear end is turned half round). */
export const COOLER = { x: [7.28, 7.76], z: [-0.27, 0.33], y: [3.6, 3.955] } as const;
export const HOUSING = { x: [6.43, 7.26, 7.43], z: [-1.1, -0.33], y: [3.63, 3.85, 4.04] } as const;

/** A cone insulator with its wide shed on top. */
function cone(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, mat: string): void {
  const a = ngon(6, r, 0, x, z), b = ngon(6, r * 0.68, 0, x, z), h = y1 - y0;
  m.loft(mat, a, y0, b, y0 + h * 0.66, false);
  m.loft("insulator", ngon(6, r * 1.2, 0, x, z), y0 + h * 0.66, b, y1);
  m.cap("insulator", ngon(6, r * 1.2, 0, x, z), y0 + h * 0.66, false);
}

interface Pose { kx: number; ky: number; hx: number; hy: number }
/** The knee and the head at a lift, for the pantograph at end e. */
function pose(e: number, lift: number): Pose {
  const { hinge, y, lower: L1, upper: L2 } = PANTO, x0 = e * hinge;
  // folded, the lower arm lies 0.1 m up to its knee and the head 0.12 m over that
  const fx = Math.sqrt(L1 * L1 - 0.1 * 0.1), ux = Math.sqrt(L2 * L2 - 0.12 * 0.12);
  const hx = x0 - e * fx + e * ux, hy = y + 0.22 + (RAIL_COLLECTOR_TOP - 0.07 - y - 0.22) * lift;
  const dx = hx - x0, dy = hy - y, d = Math.hypot(dx, dy), a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), b = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const p1 = x0 + (a * dx - b * dy) / d, q1 = y + (a * dy + b * dx) / d, p2 = x0 + (a * dx + b * dy) / d, q2 = y + (a * dy - b * dx) / d;
  // the knee is the one toward the roof's middle
  return e * p1 < e * p2 ? { kx: p1, ky: q1, hx, hy } : { kx: p2, ky: q2, hx, hy };
}

function pantoAt(m: MeshBuilder, e: number, lift: number): void {
  const { hinge, y, frame, base } = PANTO, x0 = e * hinge, p = pose(e, lift);
  m.scope("base", () => {
    for (const x of [4.47, 5.1]) for (const z of [-0.42, 0.42]) m.scope("insulator", () => cone(m, e * x, z, CROWN - 0.01, frame, 0.125, "coneGrey"));
    for (const z of [-0.42, 0.42]) block(m, "pantograph", ...side(e, hinge - 0.06, base[1]), frame, frame + 0.055, z - 0.035, z + 0.035);
    for (const x of [base[0] + 0.2, base[1] - 0.08]) block(m, "pantograph", ...side(e, x, x + 0.07), frame + 0.005, frame + 0.05, -0.42, 0.42);
    // the springs and the drive between the rails
    for (const z of [-0.16, 0.16]) m.rod("pantoSpring", [e * 4.42, frame + 0.075, z], [e * 5.1, frame + 0.075, z], 0.045, 6);
    block(m, "pantograph", ...side(e, 5.08, 5.26), frame + 0.03, frame + 0.14, -0.22, 0.22);
    for (const z of [-0.36, 0.36]) block(m, "pantograph", x0 - 0.045, x0 + 0.045, frame + 0.04, y + 0.03, z - 0.03, z + 0.03);
  });
  m.scope("arms", () => {
    const shaft = ngon(8, 0.045, 0, x0, y);
    m.sweep("pantoArm", "z", shaft, -0.4, shaft, 0.4);
    m.scope("lower arm", () => m.rod("pantoArm", [x0, y, 0], [p.kx, p.ky, 0], 0.062, 8));
    pushRod(m, "pantoArm", 0.019, [e * (hinge + 0.2), frame + 0.1], (l) => { const q = pose(e, l); return [q.kx + (x0 - q.kx) * 0.08, q.ky + (y - q.ky) * 0.08 + 0.05]; }, lift);
    const knee = ngon(8, 0.065, 0, p.kx, p.ky);
    m.sweep("pantoArm", "z", knee, -0.15, knee, 0.15);
    m.scope("upper arms", () => {
      for (const s of [-1, 1]) m.rod("pantoArm", [p.kx, p.ky, s * 0.1], [p.hx, p.hy, s * 0.42], 0.023, 5);
      const c = 0.45, x = p.kx + (p.hx - p.kx) * c, h = p.ky + (p.hy - p.ky) * c;
      m.rod("pantoArm", [x, h, -0.244], [x, h, 0.244], 0.016, 4);
    });
  });
  m.scope("head", () => {
    const { hx, hy } = p;
    for (const s of [-1, 1]) block(m, "pantograph", hx - 0.19, hx + 0.19, hy - 0.02, hy + 0.022, ...side(s, 0.39, 0.45));
    for (const d of [-0.16, 0.16]) {
      const x = hx + d;
      block(m, "carbon", x - 0.03, x + 0.03, hy + 0.02, hy + 0.07, -0.58, 0.58);
      // the horns bowed down at both ends
      for (const s of [-1, 1]) {
        const at = (z: number, v: number): Vec3 => [x, hy + v, s * z];
        bentRod(m, "horn", [at(0.575, 0.045), at(0.7, 0.035), at(0.84, -0.03), at(0.95, -0.14)], 0.019, 4);
      }
    }
  });
}

function hood(m: MeshBuilder): void {
  const q = HOOD.section, [f0, f1] = HOOD.foot, [r0, r1] = HOOD.ridge, yf = 3.66, yr = 4.275;
  const end = (k: number, y: number): number => (k > 0 ? f1 + ((r1 - f1) * (y - yf)) / (yr - yf) : f0 + ((r0 - f0) * (y - yf)) / (yr - yf));
  const v = (k: number, i: number): Vec3 => [end(k, q[i]![1]), q[i]![1], q[i]![0]];
  for (let i = 1; i < q.length; i++) m.facets("hood", [v(-1, i - 1), v(1, i - 1), v(1, i), v(-1, i - 1), v(1, i), v(-1, i)], [0, i === 1 ? 0 : 1, i < 2 ? -1 : i === 4 ? 1 : -0.2]);
  for (const k of [-1, 1]) m.facets("hoodEnd", [1, 2, 3].flatMap((i) => [v(k, 0), v(k, i), v(k, i + 1)]), [k, 0.3, 0]);
  const flank = (i: number, j: number): Place => {
    const a = q[i]!, b = q[j]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), dz = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, o = a[0] < 0 ? -1 : 1;
    return (x, t, d) => [x, a[1] + (b[1] - a[1]) * t + Math.abs(dz) * d, a[0] + (b[0] - a[0]) * t + o * dy * d];
  };
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right louvres" : "left louvres", () => {
      const at = s > 0 ? flank(4, 3) : flank(0, 1), n: Vec3 = s > 0 ? [0, 0.6, 1] : [0, 0, -1], t0 = s > 0 ? 0.07 : 0.1, t1 = s > 0 ? 0.95 : 0.97, x0 = -2.24, step = 0.765, k = s > 0 ? 8 : 5;
      for (let i = 0; i < 5; i++) {
        const a = x0 + step * i + 0.02, b = a + step - 0.05;
        surfaceDecal(m, "louvre", at, n, [rect(a, t0, b, t1)], 0.005);
        const slats: Ring[] = [], h = (t1 - t0) / k;
        for (let j = 0; j < k; j++) slats.push(rect(a + 0.012, t0 + h * (j + 0.22), b - 0.012, t0 + h * (j + 0.8)));
        surfaceDecal(m, "hoodSlat", at, n, slats, 0.01);
      }
      for (let i = 1; i < 5; i++) { const a = x0 + step * i; surfaceDecal(m, "hoodPost", at, n, [rect(a - 0.022, t0 - 0.02, a + 0.012, t1 + 0.01)], 0.016); }
    });
}

function cabRoof(m: MeshBuilder, e: number, housing: boolean): void {
  const S = (a: number, b: number): [number, number] => side(e, a, b);
  m.scope("air conditioner", () => {
    const { x: [x0, x1], z: [z0, z1], y: [y0, y1] } = COOLER;
    block(m, "cooler", ...S(x0, x1), y0, y1, ...S(z0, z1));
    block(m, "coolerEdge", ...S(x0 - 0.02, x1 + 0.045), y0 - 0.02, y0 + 0.015, ...S(z0 - 0.05, z1 + 0.05));
    const at = faceAt(e, x1), n: Vec3 = [e, 0, 0], r = (k: number): Ring => { const [a, b] = S(z0 + k, z1 - k); return rect(a, y0 + 0.02 + k, b, y1 - k); };
    surfaceDecal(m, "coolerEdge", at, n, [r(0.012)], 0.004);
    surfaceDecal(m, "louvre", at, n, [r(0.035)], 0.008);
    for (let i = 0; i < 7; i++) { const y = y0 + 0.066 + i * 0.037; block(m, "coolerEdge", ...S(x1 + 0.002, x1 + 0.026), y, y + 0.02, ...S(z0 + 0.05, z1 - 0.05)); }
    bentRod(m, "roofGear", [[e * 7.42, y0 + 0.04, e * z0], [e * 7.42, y0 + 0.04, e * (z0 - 0.07)], [e * 7.42, y0 + 0.24, e * (z0 - 0.07)], [e * 7.56, y0 + 0.28, e * z0]], 0.016, 4);
    m.prism("roofGear", ngon(6, 0.035, 0, e * 7.6, 0), y1 - 0.01, y1 + 0.075);
  });
  if (!housing) return;
  m.scope("fan housing", () => {
    // upright sides and back, the front upright to half its height, then leaning back to the top
    const { x: [x0, x1, x2], z, y: [y0, y1, y2] } = HOUSING, z0 = z[0];
    const out: Ring = [[e * x0, y0], [e * x2, y0], [e * x2, y1], [e * x1, y2], [e * x0, y2]];
    sweepZ(m, "fanBox", out, S(z0, z[1]));
    // the small grille in its side, the feet, the seam across
    const at = wallAt(-e, -z0), n: Vec3 = [0, 0, -e];
    surfacePanel(m, "coolerEdge", at, n, rect(Math.min(e * 6.68, e * 6.97), y0 + 0.05, Math.max(e * 6.68, e * 6.97), y1 + 0.03), 0, 0.02);
    surfaceDecal(m, "louvre", at, n, [rect(Math.min(e * 6.71, e * 6.94), y0 + 0.075, Math.max(e * 6.71, e * 6.94), y1 + 0.005)], 0.025);
    for (const x of [6.5, 6.9, 7.3]) block(m, "roofGear", ...S(x, x + 0.06), y0 - 0.03, y0 + 0.05, ...S(z0 - 0.03, z0 + 0.02));
  });
}

export function ns1700Roof(m: MeshBuilder, housing: boolean): void {
  m.scope("resistor hood", () => hood(m));
  m.scope("pantographs", () => {
    m.scope("front pantograph", () => pantoAt(m, 1, 0));
    m.scope("rear pantograph", () => liftable(m, "pantograph", (mm, lift) => pantoAt(mm, -1, lift)));
  });
  m.scope("drive boxes", () => {
    for (const e of [-1, 1]) {
      block(m, "driveBox", ...side(e, 3.66, 4.12), CROWN - 0.01, 3.965, -0.24, 0.24);
      block(m, "roofGear", ...side(e, 3.64, 4.14), 3.965, 3.985, -0.26, 0.26);
      // the lead from the frame down to the roof before the cab
      bentRod(m, "lead", [[e * 5.26, 4.01, 0.3], [e * 5.6, 4.02, 0.3], [e * 5.8, 3.9, 0.3], [e * 5.82, CROWN - 0.03, 0.3]], 0.026, 5);
    }
  });
  m.scope("line", () => {
    const z = 0.95;
    for (const x of [-2.45, 0.05, 2.6]) { m.prism("coneGrey", ngon(8, 0.075, 0, x, z), 3.6, 3.79, false); m.loft("insulator", ngon(8, 0.13, 0, x, z), 3.78, ngon(8, 0.07, 0, x, z), 3.84); m.cap("insulator", ngon(8, 0.13, 0, x, z), 3.78, false); }
    bentRod(m, "line", [[-4.3, 4.0, 0.42], [-3.7, 3.94, 0.8], [-2.45, 3.855, z], [2.6, 3.855, z], [3.5, 3.94, 0.8], [4.3, 4.0, 0.42]], 0.021, 5);
    // the choke's two coils toward cab 2 and the isolator toward cab 1
    block(m, "driveBox", -3.56, -2.74, CROWN - 0.01, 3.78, -0.3, 0.14);
    for (const x of [-3.5, -3.06]) m.scope("coil", () => { for (let i = 0; i < 3; i++) m.tube("coil", "x", -0.08, 3.96, 0.19, 0.14, x + i * 0.085, x + i * 0.085 + 0.05, 8); });
    m.scope("isolator", () => {
      for (const x of [2.55, 3.2]) cone(m, x, -0.35, CROWN - 0.01, 3.92, 0.085, "coneGrey");
      m.rod("line", [2.5, 3.94, -0.35], [3.3, 3.94, -0.35], 0.022, 5);
      m.rod("line", [3.2, 3.94, -0.35], [3.9, 3.985, -0.15], 0.016, 4);
    });
    m.rod("line", [-2.9, 3.97, -0.27], [-2.35, 3.9, -0.3], 0.016, 4);
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front cab roof" : "rear cab roof", () => cabRoof(m, e, housing));
}
