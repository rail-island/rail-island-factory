// What the ZSR coaches (zsrCoach.ts) add to the Y-family body of cdYCoachBody.ts, measured on
// photographs (assets/zsr-coach/SOURCES.md): the bogie of the later and rebuilt coaches, the
// guard's lookout bay, the luggage doors with their steps. Each takes its places
// and sizes as arguments, so another coach of the family can use it.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon, type Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { px, type Box, type Coach, type Pt, type Volume } from "./csdCoachParts.ts";
import { boxPoly, clip, decal, fan, inset, rounded, skin } from "./cdYCoachBody.ts";
import type { DoorSpec, Paint } from "./liveryCoach.ts";
import type { PxBox } from "./csdCoaches.ts";

/** A coil spring of `n` turns on its core. */
export function coil(m: MeshBuilder, x: number, z: number, r: number, y0: number, y1: number, n: number): void {
  const p = (y1 - y0) / n;
  m.prism("bogie", ngon(6, r * 0.6, 0, x, z), y0, y1, false);
  for (let k = 0; k < n; k++) {
    m.prism("spring", ngon(8, r, 0, x, z), y0 + (k + 0.15) * p, y0 + (k + 0.7) * p);
    m.cap("spring", ngon(8, r, 0, x, z), y0 + (k + 0.15) * p, false);
  }
}

/** An upright damper from y0 to y1: a thick sleeve over a thin rod. */
export function damper(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  const mid = y0 + (y1 - y0) * 0.55;
  m.prism("damper", ngon(8, 0.055, 0, x, z), mid, y1);
  m.cap("damper", ngon(8, 0.055, 0, x, z), mid, false);
  m.prism("steel", ngon(6, 0.032, 0, x, z), y0, mid, false);
  m.cap("steel", ngon(6, 0.032, 0, x, z), y0, false);
}

/**
 * The later Goerlitz bogie of the BDmeer and the coaches rebuilt at Vrutky (photo-zssk-bdghmeer,
 * photo-praha-hlavni-nadrazi-vuz-apeer): 2.5 m wheelbase, 0.9 m wheels; a straight deep side
 * beam, the axle box between two coil springs on a dished cradle with an upright damper before
 * it, one tall spring under a round can on the swing plank, and the yaw damper lying along the
 * bogie to a bracket on the side toward the car's middle (`toward`: +1 toward +X, -1 toward -X).
 */
export function laterGoerlitz(c: Coach, xc: number, toward: number): void {
  const m = c.m;
  const x = c.X(xc);
  const ay = 0.45 * Math.cos(Math.PI / 24);
  m.bogie(() => {
    for (const d of [-1.25, 1.25]) m.scope("wheelset", () => c.wheelset(x + d, 0.45));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const [z0, z1] = side(s, 0.93, 1.06);
        const beam: Pt[] = [[x - 1.86, 0.62], [x - 1.7, 0.6], [x + 1.7, 0.6], [x + 1.86, 0.62], [x + 1.86, 0.74], [x + 1.6, 0.78], [x - 1.6, 0.78], [x - 1.86, 0.74]];
        m.sweep("bogie", "z", beam, z0, beam, z1);
        for (const e of [-1, 1]) {
          const ax = x + e * 1.25;
          for (const d of [-0.29, 0.29]) coil(m, ax + d, s * 1.0, 0.14, 0.32, 0.6, 3);
          const box = ngon(8, 0.16, Math.PI / 8, ax, ay);
          m.sweep("bogie", "z", box, s * 0.88, box, s * 1.12);
          const cap = ngon(8, 0.085, 0, ax, ay);
          m.sweep("steel", "z", cap, s * 1.12, cap, s * 1.145);
          const cradle: Pt[] = [[ax - 0.45, 0.32], [ax - 0.45, 0.26], [ax - 0.18, 0.17], [ax + 0.18, 0.17], [ax + 0.45, 0.26], [ax + 0.45, 0.32]];
          m.sweep("bogie", "z", cradle, s * 0.91, cradle, s * 1.09);
          damper(m, ax - e * 0.13, s * 1.19, 0.33, 0.74);
          block(m, "bogie", ax - e * 0.13 - 0.04, ax - e * 0.13 + 0.04, 0.7, 0.77, ...side(s, 1.04, 1.2));
          block(m, "bogie", x + e * 0.6 - 0.035, x + e * 0.6 + 0.035, 0.24, 0.62, ...side(s, 0.96, 1.1));
        }
        block(m, "bogie", x - 0.68, x + 0.68, 0.2, 0.31, ...side(s, 0.88, 1.09));
        // the secondary spring and its can, off the middle to make room for the dampers
        const sx = x - toward * 0.18;
        coil(m, sx, s * 0.99, 0.2, 0.31, 0.52, 2);
        m.prism("bogie", ngon(12, 0.215, 0, sx, s * 0.99), 0.52, 0.665);
        m.cap("bogie", ngon(12, 0.215, 0, sx, s * 0.99), 0.52, false);
        damper(m, x + toward * 0.3, s * 1.17, 0.28, 0.86);
        block(m, "bogie", x + toward * 0.3 - 0.045, x + toward * 0.3 + 0.045, 0.24, 0.3, ...side(s, 1.05, 1.21));
        const [ra, rb] = [x + toward * 0.5, x + toward * 1.32];
        m.rod("damper", [ra, 0.5, s * 1.24], [ra + (rb - ra) * 0.45, 0.5, s * 1.24], 0.05, 8);
        m.rod("steel", [ra + (rb - ra) * 0.45, 0.5, s * 1.24], [rb, 0.5, s * 1.24], 0.028, 6);
        block(m, "bogie", ra - 0.05, ra + 0.05, 0.44, 0.62, ...side(s, 1.04, 1.26));
        const hang: Pt[] = [[rb - 0.05, 0.42], [rb + 0.06, 0.42], [rb + 0.17, 0.62], [rb + 0.17, 0.88], [rb + 0.02, 0.88], [rb - 0.05, 0.6]];
        m.sweep("bogie", "z", hang, s * 1.2, hang, s * 1.28);
      }
      block(m, "bogie", x - 0.24, x + 0.24, 0.45, 0.76, -0.95, 0.95);
      for (const d of [-0.62, 0.62]) block(m, "bogie", x + d - 0.08, x + d + 0.08, 0.5, 0.62, -0.95, 0.95);
    });
  });
}

/** A rounded pane on the skin of v: a flat rim round the glass, both one-sided. */
export function flushPane(c: Coach, v: Volume, s: number, b: Box, r: number, rim: string, fw: number, proud: number): void {
  const ring = (bb: Box, rr: number, d: number): Vec3[] => rounded(bb, rr).map(([x, y]) => skin(c, v, s, x, y, d));
  c.m.scope("frame", () => c.m.facets(rim, fan(ring(b, r, proud)), [0, 0, s]));
  c.m.scope("glass", () => c.m.facets("glass", fan(ring(inset(b, fw), Math.max(0.02, r - fw), proud + 0.002)), [0, 0, s]));
}

/**
 * The BDs guard's lookout bay (photo-bds-zssk-praha-2014): a shallow housing with bevelled
 * edges from x0 to x1, a light-framed window in its flat face and a narrow light in each
 * slanting cheek. It stands `out` off the 1.5 m body, a line of `joint` round it.
 */
export function lookoutBay(c: Coach, s: number, x0: number, x1: number, out: number, mat: string, front: PxBox, cheeks: PxBox[], H: number, joint = "seam"): void {
  const m = c.m;
  const [y0, y1] = [2.02, 3.16];
  const zb = 1.498;
  const zf = 1.5 + out;
  const [f0, f1] = [px(front, H).x0 - 0.05, px(front, H).x1 + 0.05];
  // the housing's back outline on the body and its front face, drawn in all round
  const back: Vec3[] = [[c.X(x0), y0, s * zb], [c.X(x1), y0, s * zb], [c.X(x1), y1, s * zb], [c.X(x0), y1, s * zb]];
  const face: Vec3[] = [[c.X(f0), y0 + 0.06, s * zf], [c.X(f1), y0 + 0.06, s * zf], [c.X(f1), y1 - 0.06, s * zf], [c.X(f0), y1 - 0.06, s * zf]];
  const mids: Vec3[] = [[0, -1, 0.6 * s], [1, 0, s], [0, 1, 0.6 * s], [-1, 0, s]];
  // the joint round it, on the skin
  m.scope("outline", () => {
    const [a, b, t] = [c.X(x0) - 0.02, c.X(x1) + 0.02, 0.02];
    const strip = (xa: number, xb: number, ya: number, yb: number) => m.facets(joint, fan([[xa, ya, s * 1.503], [xb, ya, s * 1.503], [xb, yb, s * 1.503], [xa, yb, s * 1.503]]), [0, 0, s]);
    strip(a, b, y0 - t, y0);
    strip(a, b, y1, y1 + t);
    strip(a, a + t, y0, y1);
    strip(b - t, b, y0, y1);
  });
  m.scope("housing", () => {
    m.facets(mat, fan(face), [0, 0, s]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      m.facets(mat, fan([back[i]!, back[j]!, face[j]!, face[i]!]), mids[i]!);
    }
  });
  const pane = (rim: string, b: Box, fw: number, r: number, z: (x: number) => number) => {
    const at = (bb: Box, rr: number, d: number): Vec3[] => rounded(bb, rr).map(([x, y]): Vec3 => [c.X(x), y, s * (z(x) + d)]);
    m.scope("frame", () => m.facets(rim, fan(at(b, r, 0.004)), [0, 0, s]));
    m.scope("glass", () => m.facets("glass", fan(at(inset(b, fw), r - fw * 0.7, 0.007)), [0, 0, s]));
  };
  for (const q of cheeks) {
    const b = px(q, H);
    const left = b.x0 < f0;
    const [a, d] = left ? [x0, f0] : [x1, f1];
    m.scope(`window ${left ? 1 : 3}`, () => pane("rubber", b, 0.02, 0.07, (x) => zb + ((x - a) / (d - a)) * (zf - zb)));
  }
  m.scope("window 2", () => pane("frame", px(front, H), 0.035, 0.08, () => zf));
}

/**
 * The luggage compartment's double doors (photo-bds-zssk-praha-2014): two leaves in the side's
 * own paint, a narrow round-ended barred light in each, a pull and a bolt each side of the
 * joint; two treads below them.
 */
export function luggageDoor(c: Coach, body: Volume, s: number, d: DoorSpec, paint: Paint[], H: number, base: string, treadEdge: string): void {
  const m = c.m;
  const b = px(d.box, H);
  const mid = (b.x0 + b.x1) / 2;
  m.scope("outline", () => m.facets("seam", fan(rounded(b, 0.1).map(([x, y]) => skin(c, body, s, x, y, 0.006))), [0, 0, s]));
  const leaf = inset(b, 0.03);
  [{ ...leaf, x1: mid - 0.012 }, { ...leaf, x0: mid + 0.012 }].forEach((lb, i) => {
    const e = i ? 1 : -1;
    const g = px(d.glass[i]!, H);
    m.scope(`leaf ${i + 1}`, () => {
      c.sidePanel(body, base, s, lb, 0.02, 0.012);
      for (const p of paint) {
        const poly = "box" in p ? boxPoly(px(p.box, H)) : p.poly.map(([u, v]): Pt => [u / 10, H - v / 10]);
        const q = clip(clip(poly, 0, lb.x0, lb.x1), 1, lb.y0, lb.y1);
        if (q.length > 2 && Math.max(...q.map((k) => k[0])) - Math.min(...q.map((k) => k[0])) > 1e-6) decal(c, body, p.mat, s, q, 0.0212 + 0.001 * (p.layer ?? 0));
      }
      const hx = mid + e * 0.07;
      m.rod("rail", [c.X(hx), b.y0 + 0.34, s * 1.532], [c.X(hx), b.y0 + 0.62, s * 1.532], 0.016, 6);
      for (const y of [b.y0 + 0.34, b.y0 + 0.62]) m.rod("rail", [c.X(hx), y, s * 1.505], [c.X(hx), y, s * 1.534], 0.014, 6);
      c.sidePanel(body, "steel", s, { x0: hx - 0.045, x1: hx + 0.045, y0: b.y0 + 0.2, y1: b.y0 + 0.25 }, 0.032, 0.014);
    });
    m.scope(`window ${i + 1}`, () => {
      flushPane(c, body, s, g, 0.12, "rubber", 0.03, 0.0225);
      m.scope("bars", () => {
        for (let k = 1; k < 7; k++) {
          const y = g.y0 + ((g.y1 - g.y0) * k) / 7;
          decal(c, body, "frame", s, boxPoly({ x0: g.x0 + 0.045, x1: g.x1 - 0.045, y0: y - 0.007, y1: y + 0.007 }), 0.0265);
        }
      });
    });
  });
  m.scope("steps", () => {
    for (const [y, z] of [[0.7, 1.4], [0.46, 1.45]] as const) {
      block(m, "underframe", c.X(b.x0 + 0.1), c.X(b.x1 - 0.1), y, y + 0.03, ...side(s, z - 0.24, z - 0.03));
      block(m, treadEdge, c.X(b.x0 + 0.1), c.X(b.x1 - 0.1), y - 0.005, y + 0.035, ...side(s, z - 0.03, z));
    }
    for (const x of [b.x0 + 0.07, b.x1 - 0.1]) block(m, "underframe", c.X(x), c.X(x + 0.03), 0.44, 0.92, ...side(s, 1.2, 1.4));
  });
}
