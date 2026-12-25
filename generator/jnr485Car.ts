// The 485 series' cars behind the nose (jnr485Nose.ts): the roof's air conditioners, the second pantograph and the
// walkways, the DT32 / TR69 bogie, the equipment under the floor, the crew door's handrails and the numbers. Read from
// KuHa 481-33 and 481-122, MoHa 485-75 and MoHa 484-605 (assets/jnr-485/SOURCES.md); d metres run back from the body's front.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import { extrude } from "./dieselParts.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { sideAt, type SliceBody } from "./sliceBody.ts";
import { strokeText } from "./strokeFont.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { diamond } from "./czElectricKit.ts";
import type { At } from "./jnr485Skin.ts";
import { centred, drawn, express, HA, isKyushu, KU, MO, sides, wing } from "./jnr485Marks.ts";

/** What the kit tells a car's fittings. */
interface Car { end: boolean; length: number; trucks: readonly number[] }
/** A roof's units: from d, to d, half width, top; how many grilles a side. */
type RoofUnit = readonly [number, number, number, number, number];
export interface CarPlan { units: readonly RoofUnit[]; boxes: ReadonlyArray<readonly [number, number, number, number]>; cls: "KU" | "MO"; number: string; numberD: number; crewDoor?: boolean; folded?: number; walkways?: readonly Pt[] }

const ROOF = 3.45;
/** The pantographs' centres on the MoHa 484: over the rear bogie the raised one, over the leading one the folded one. */
export const PANTOGRAPHS = { raised: 16.75, folded: 3.25 } as const;
const span = (X: At, a: number, b: number): Pt => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];

/** An air conditioner: a low housing, its ends rounded in plan, ribbed, and drawn in toward the roof; louvred grilles in its sides. */
function roofUnit(m: MeshBuilder, X: At, [d0, d1, hw, top, grilles]: RoofUnit): void {
  const mid = (d0 + d1) / 2, L = (d1 - d0) / 2, base = ROOF - 0.07;
  const plan = (cut: number, w: number): Pt[] => { const l = L - cut; return [[-l, -w * 0.42], [-l + 0.09, -w * 0.78], [-l + 0.3, -w], [l - 0.3, -w], [l - 0.09, -w * 0.78], [l, -w * 0.42], [l, w * 0.42], [l - 0.09, w * 0.78], [l - 0.3, w], [-l + 0.3, w], [-l + 0.09, w * 0.78], [-l, w * 0.42]]; };
  const rings = [{ p: plan(0.42, hw - 0.03), y: base }, { p: plan(0.03, hw), y: top - 0.09 }, { p: plan(0, hw), y: top - 0.055 }, { p: plan(0.06, hw - 0.07), y: top }];
  const at = (r: { p: Pt[]; y: number }, i: number, o = 0): Vec3 => { const q = r.p[i % 12]!; return [X(mid + q[0] * (1 + o / L)), r.y, q[1] * (1 + o / hw)]; };
  m.scope("air conditioner", () => {
    for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) {
      const a = at(rings[k]!, i), b = at(rings[k]!, i + 1), c = at(rings[k + 1]!, i + 1), e = at(rings[k + 1]!, i), z = a[2] + b[2];
      m.facets("acGrey", [a, b, c, a, c, e], [(a[0] + b[0]) / 2 - X(mid), k === 2 ? 1 : k === 0 ? -0.1 : 0, Math.abs(z) > 0.01 ? z * 3 : 0]);
    }
    const cap: Vec3[] = [];
    for (let i = 1; i < 11; i++) cap.push(at(rings[3]!, 0), at(rings[3]!, i), at(rings[3]!, i + 1));
    m.facets("acGrey", cap, [0, 1, 0]);
    // the ribs' dark gaps round both ends
    for (const i of [0, 1, 4, 5, 6, 7, 10, 11]) {
      const a = at(rings[0]!, i), b = at(rings[0]!, i + 1), c = at(rings[1]!, i + 1), e = at(rings[1]!, i), n = i === 5 || i === 11 ? 5 : 2, out: Vec3 = [Math.sign((a[0] + b[0]) / 2 - X(mid)) * 0.008, -0.002, Math.sign(a[2] + b[2]) * (n === 5 ? 0 : 0.004)];
      const q = (f: number, t: number): Vec3 => [0, 1, 2].map((j) => (a[j]! + (b[j]! - a[j]!) * f) * (1 - t) + (e[j]! + (c[j]! - e[j]!) * f) * t + out[j]!) as Vec3;
      for (let k = 0; k < n; k++) { const f = (k + 0.3) / n, g = (k + 0.75) / n; m.facets("louvre485", [q(f, 0.3), q(g, 0.3), q(g, 0.92), q(f, 0.3), q(g, 0.92), q(f, 0.92)], [out[0], 0, out[2]]); }
    }
    const w = (2 * L - 1.0) / grilles, h0 = base + 0.13, h1 = top - 0.105;
    for (const s of [1, -1]) for (let k = 0; k < grilles; k++) {
      const c = d0 + 0.5 + w * (k + 0.5), l = Math.min(0.36, w * 0.4), z = (y: number): number => s * (hw - 0.03 + (0.03 * (y - base)) / (top - 0.09 - base) + 0.004);
      const strip = (mat: string, a: number, b: number, y0: number, y1: number, o: number): void => { const P = (d: number, y: number): Vec3 => [X(d), y, z(y) + s * o]; m.facets(mat, [P(a, y0), P(b, y0), P(b, y1), P(a, y0), P(b, y1), P(a, y1)], [0, 0, s]); };
      strip("louvre485", c - l, c + l, h0, h1, 0);
      for (let i = 1; i < 4; i++) { const y = h0 + ((h1 - h0) * i) / 4; strip("acGrey", c - l, c + l, y - 0.009, y + 0.009, 0.006); }
    }
  });
}

/** The boards along the roof's edges beside a pantograph. */
function walkway(m: MeshBuilder, X: At, a: number, b: number): void {
  const [x0, x1] = span(X, a, b);
  m.scope("walkway", () => {
    for (const s of [1, -1]) {
      block(m, "walk", x0, x1, 3.475, 3.5, ...side(s, 0.9, 1.16));
      for (let i = 0; i < 4; i++) { const x = x0 + 0.1 + ((x1 - x0 - 0.2) * i) / 3; block(m, "walk", x - 0.02, x + 0.02, 3.3, 3.476, ...side(s, 0.98, 1.12)); }
    }
  });
}

/** Equipment boxes under the floor: from d, to d, foot, outer half width. */
function underfloor(m: MeshBuilder, X: At, b0: number, list: CarPlan["boxes"]): void {
  m.scope("underfloor", () => {
    const [a, b] = [list[0]![0] + 0.03, list[list.length - 1]![1] - 0.03], [x0, x1] = span(X, a, b);
    block(m, "under", x0, x1, b0 - 0.22, b0 + 0.01, -0.9, 0.9);
    for (const [d0, d1, y0, z] of list) {
      const [p, q] = span(X, d0, d1);
      if (z < 1) {
        // an air reservoir or a blower's drum lying along the car
        for (const s of [1, -1]) { const r = ngon(10, 0.2, Math.PI / 10, s * 1.05, b0 - 0.24); m.sweep("box", "x", r, p, r, q); }
        continue;
      }
      block(m, "box", p, q, y0, b0 + 0.005, -z, z);
      const n = Math.max(1, Math.round((q - p) / 0.75)), w = (q - p) / n;
      for (const s of [1, -1]) for (let k = 0; k < n; k++) {
        const x = p + k * w, u = side(s, z - 0.01, z + 0.014);
        block(m, "boxLid", x + 0.04, x + w - 0.04, y0 + 0.05, b0 - 0.06, u[0], u[1]);
      }
    }
  });
}

/** The DT32 / TR69 bogie: 860 mm wheels 2.1 m apart, twin coil springs either side of each axlebox, a bolster over the frame on air springs, its anchor rod. */
export function drawBogie(m: MeshBuilder, xc: number): void {
  const R = 0.43, N = 18, ay = R * Math.cos(Math.PI / N);
  for (const dx of [-1.05, 1.05]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      // (unturned, the 18-gon stands on a flat edge at the rail head)
      extrude(m, "steel", "z", ngon(N, R, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(14, R * 0.83, 0, x, ay), side(s, 0.8, 0.82));
      // the axlebox with its cover, the spring pots on both sides of it
      block(m, "truck", x - 0.13, x + 0.13, ay - 0.13, ay + 0.17, ...side(s, 0.86, 1.1));
      extrude(m, "truck", "z", ngon(10, 0.105, 0, x, ay), side(s, 1.1, 1.17));
      block(m, "truck", x - 0.36, x + 0.36, ay - 0.17, ay - 0.125, ...side(s, 0.9, 1.08));
      for (const k of [-0.25, 0.25]) for (let i = 0; i < 4; i++) {
        const y = ay - 0.127 + i * 0.075;
        m.loft("spring", ngon(8, i % 2 ? 0.07 : 0.1, 0, x + k, s * 0.99), y, ngon(8, i % 2 ? 0.1 : 0.07, 0, x + k, s * 0.99), y + 0.075, false);
      }
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.9, 1.08);
      // the side frame: over the springs at both ends, dropped between the wheels
      const hi: Ring = [[xc - 1.42, 0.79], [xc - 0.72, 0.81], [xc - 0.45, 0.68], [xc + 0.45, 0.68], [xc + 0.72, 0.81], [xc + 1.42, 0.79]], lo: Ring = [[xc - 1.42, 0.6], [xc - 0.72, 0.6], [xc - 0.42, 0.47], [xc + 0.42, 0.47], [xc + 0.72, 0.6], [xc + 1.42, 0.6]];
      plate(m, "truck", hi, lo, z[0], z[1]);
      // the air spring under the bolster's end, the bolster's anchor to the frame
      m.prism("spring", ngon(10, 0.24, 0, xc, s * 1.0), 0.675, 0.8);
      block(m, "truck", xc - 0.42, xc + 0.42, 0.8, 0.9, ...side(s, 0.72, 1.2));
      plate(m, "truck", [[xc + 0.3, 0.86], [xc + 0.62, 0.86], [xc + 0.78, 0.6]], [[xc + 0.3, 0.8], [xc + 0.5, 0.78], [xc + 0.66, 0.5]], ...side(s, 1.13, 1.2));
      m.rod("truck", [xc + 0.7, 0.55, s * 1.17], [xc - 0.45, 0.55, s * 1.17], 0.035, 6);
      block(m, "truck", xc - 0.56, xc - 0.42, 0.46, 0.63, ...side(s, 1.08, 1.21));
    }
    for (const dx of [-0.3, 0.3]) block(m, "truck", xc + dx - 0.09, xc + dx + 0.09, 0.5, 0.67, -0.905, 0.905);
    block(m, "truck", xc - 0.2, xc + 0.2, 0.79, 0.895, -0.73, 0.73);
  });
}

export function carFittings(plan: CarPlan): (m: MeshBuilder, b: SliceBody, X: At, car: Car) => void {
  return (m, b, X) => {
    const kyushu = isKyushu(m);
    const on = (d: number, y: number, s: number): Vec3 => { const q = sideAt(b, d, y, s); return [X(d), y, q.z + s * 0.005]; };
    for (const u of plan.units) roofUnit(m, X, u);
    underfloor(m, X, b.B(8), plan.boxes);
    for (const w of plan.walkways ?? []) walkway(m, X, w[0], w[1]);
    if (plan.folded !== undefined) m.scope("folded pantograph", () => diamond(m, { xc: X(plan.folded!), roofY: ROOF, baseY: ROOF + 0.35, raised: false }));
    if (plan.crewDoor) m.scope("handrails", () => {
      for (const s of [1, -1]) for (const d of [0.17, 0.96]) {
        const P = (y: number, o: number): Vec3 => { const q = sideAt(b, d, y, s); return [X(d), y, q.z + s * o]; };
        m.rod("rail", P(1.5, 0.014), P(2.86, 0.014), 0.011, 6);
        for (const y of [1.52, 2.84]) m.rod("rail", P(y, -0.01), P(y, 0.014), 0.011, 4, false);
      }
    });
    // no photograph shows the number of a red MoHa: those go unlettered
    if (!kyushu || plan.cls === "KU") m.scope("lettering", () => {
      // the class in katakana and the number low on the side; JR Kyushu's repeated lettering round it
      const h = 0.095, w = 0.068, t = 0.014, digits = plan.number, W = digits.length * (w + 0.012) + 0.2, y = kyushu ? 1.33 : 1.315;
      const first = plan.cls === "KU" ? KU : MO, u0 = -W / 2;
      sides(m, on, "number485", plan.numberD, [...drawn(first, u0, y, 0.085, h * 0.82, t * 0.8), ...drawn(HA, u0 + 0.095, y, 0.085, h * 0.82, t * 0.8), ...strokeText(digits, u0 + 0.2, y, h, w, 0.012, false, t).map((p): Pt => [p[0], p[1]])]);
      if (!kyushu) return;
      const mark = (d: number, tris: readonly Pt[]): void => sides(m, on, "mark", d, tris);
      mark(7.65, express(0, 1.55, 0.31, 3.42));
      for (const e of [1, -1]) for (let k = 0; k < 3; k++) {
        const a = 1.81, c = 2.36 - 0.075 * k, v = 1.77 - 0.1 * k, p = e > 0 ? a : -c, q = e > 0 ? c : -a;
        mark(7.65, [[p, v], [q, v], [q, v + 0.055], [p, v], [q, v + 0.055], [p, v + 0.055]]);
      }
      mark(7.65, centred("KYUSHU RAILWAY COMPANY", 0, 1.125, 0.066, 0.072, 0.014, 0.012));
      mark(7.65, [...express(0, 2.805, 0.115, 1.36), ...wing(-0.96, -0.74, 2.805, 0.115), ...wing(0.96, 0.74, 2.805, 0.115)]);
    });
  };
}
