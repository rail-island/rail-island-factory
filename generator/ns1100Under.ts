// What the NS 1100 (nl1100.ts) stands on and carries on its roof, measured on the photographs of 1110 and 1122 with
// the same cameras as the body (ns1100Body.ts). Metres over the rail and from the middle: pivots 3.0, wheelbase
// 2.95, wheels 1.25; over each bogie's middle the stepped leaf spring, 0.76 to 0.98 up and 1.9 long, between two
// hangers; round axle box covers with a coil beside each, the frame's legs tied under the boxes at 0.25; the grey
// sand boxes, one outside each end wheel (5.24 to 6.02) and a pair in the middle (0.09 to 0.74); the ladder under each
// door; the headstock with the buffers hung under the body, not on it. Pantographs 4.1, their knees 1.5 either way.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { coil } from "./cd163.ts";
import { boss } from "./cd130Body.ts";
import { sweepZ } from "./czElectricKit.ts";
import { liftable } from "./liftable.ts";
import { block, side } from "./vehicleParts.ts";
import { DOOR, N, Y0 } from "./ns1100Body.ts";

export const PIVOT = 3.0, HALF_BASE = 1.475, WHEEL_R = 0.625;

export interface Ns1100Under {
  /** The buffer beam's paint. */
  beam: string;
  /** Half the length over the buffers. */
  buffers: number;
  /** With the collision nose: oblong buffers and the beam carried out under it. */
  nose: boolean;
}

const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

function bogie(m: MeshBuilder, xc: number): void {
  const r = WHEEL_R, ay = r * Math.cos(Math.PI / 24);
  for (const dx of [-HALF_BASE, HALF_BASE])
    m.scope("wheelset", () => {
      const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay), k = Math.sign(dx);
      m.sweep("wheel", "z", axle, -0.9, axle, 0.9, false);
      for (const s of [-1, 1]) {
        const w = ngon(24, r, Math.PI / 24, x, ay), [w0, w1] = side(s, 0.665, 0.8);
        m.sweep("steel", "z", w, w0, w, w1);
        boss(m, "wheel", "z", ngon(12, 0.53, 0, x, ay), s * 0.79, s * 0.81);
        m.scope("axle box", () => {
          sweepZ(m, "bogie", [[x - 0.23, 0.42], [x + 0.23, 0.42], [x + 0.23, 0.84], [x + 0.14, 0.92], [x - 0.14, 0.92], [x - 0.23, 0.84]], side(s, 0.88, 1.22));
          boss(m, "boxCover", "z", ngon(12, 0.215, 0, x, ay), s * 1.21, s * 1.3);
          m.sweep("boxCover", "z", ngon(12, 0.185, 0, x, ay), s * 1.3, ngon(12, 0.1, 0, x, ay), s * 1.39);
          // the coil beside it, toward the bogie's middle, on the box's arm
          coil(m, "spring", x - k * 0.34, s * 1.14, 0.46, 0.84, 0.085, 2, 5);
          block(m, "bogie", x - k * 0.34 - 0.11, x - k * 0.34 + 0.11, 0.41, 0.46, ...side(s, 0.94, 1.25));
        });
        // brake shoe and hanger on the outer side
        m.scope("brake", () => {
          const bx = x + k * 0.66;
          block(m, "underframe", bx - 0.05, bx + 0.05, 0.42, 0.78, ...side(s, 0.68, 0.785));
        });
      }
      const motor = ngon(10, 0.36, 0, x - k * 0.62, 0.6);
      m.sweep("underframe", "z", motor, -0.6, motor, 0.6);
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.92, 1.1);
      // a deep plate, lower between the wheels, with legs either side of each box
      sweepZ(m, "bogie", [[xc - 2.1, 0.8], [xc + 2.1, 0.8], [xc + 2.1, 1.0], [xc - 2.1, 1.0]], z);
      sweepZ(m, "bogie", [[xc - 1.0, 0.5], [xc - 0.78, 0.38], [xc + 0.78, 0.38], [xc + 1.0, 0.5], [xc + 1.0, 0.8], [xc - 1.0, 0.8]], z);
      block(m, "bogie", xc - 0.86, xc + 0.86, 0.36, 0.4, ...side(s, 1.06, 1.2));
      for (const d of [-HALF_BASE, HALF_BASE]) {
        const x = xc + d;
        for (const k of [-1, 1]) sweepZ(m, "bogie", [[x + k * 0.3 - 0.07, 0.24], [x + k * 0.3 + 0.07, 0.24], [x + k * 0.3 + 0.07, 0.81], [x + k * 0.3 - 0.07, 0.81]], side(s, 0.9, 1.06));
        // the tie under the box
        sweepZ(m, "bogie", [[x - 0.42, 0.29], [x - 0.3, 0.2], [x + 0.3, 0.2], [x + 0.42, 0.29], [x + 0.42, 0.35], [x + 0.26, 0.27], [x - 0.26, 0.27], [x - 0.42, 0.35]].map((q): [number, number] => [q[0]!, q[1]!]), side(s, 0.98, 1.2));
      }
      // the rigging along the foot
      m.rod("underframe", [xc - 1.2, 0.24, s * 0.88], [xc + 1.2, 0.24, s * 0.88], 0.028, 5);
    }
    for (const d of [-2.05, 2.05]) block(m, "bogie", xc + d - 0.05, xc + d + 0.05, 0.8, 0.98, -0.92, 0.92);
    block(m, "bogie", xc - 0.28, xc + 0.28, 0.42, 0.98, -0.93, 0.93);
  });
  m.scope("leaf springs", () => {
    for (const s of [-1, 1]) {
      const n = 9;
      for (let i = 0; i < n; i++) { const h = 0.95 - i * 0.098, y = 0.755 + i * 0.0265; block(m, i % 2 ? "leafDark" : "leaf", xc - h, xc + h, y, y + 0.0265, ...side(s, 1.09, 1.36 - (i % 2) * 0.012)); }
      // the buckle, up to the body
      block(m, "bogie", xc - 0.065, xc + 0.065, 0.71, 1.1, ...side(s, 1.08, 1.4));
      boss(m, "bogie", "z", ngon(8, 0.07, 0, xc, 1.09), s * 1.1, s * 1.41);
      for (const d of [-0.9, 0.9]) {
        const x = xc + d;
        m.rod("bogie", [x, 0.46, s * 1.25], [x, 1.0, s * 1.25], 0.03, 5);
        m.rod("bogie", [x, 0.53, s * 1.25], [x, 0.7, s * 1.25], 0.085, 6);
        m.loft("bogie", ngon(6, 0.05, 0, x, s * 1.25), 0.93, ngon(6, 0.13, 0, x, s * 1.25), 1.05);
      }
    }
  });
}

/** A sand box: flat on top, its outer lower edge and its ends rounded off. */
function sandBox(m: MeshBuilder, x0: number, x1: number, y0: number, s: number): void {
  const y1 = 1.05, z0 = 1.02, z1 = 1.46;
  const q = (k: number): Ring => ([[z0, y0 + k], [1.2, y0 + k], [1.36 - k * 0.5, y0 + 0.06 + k], [z1 - k, y0 + 0.2 + k * 0.5], [z1 - k, y1 - 0.03], [z1 - 0.03 - k, y1], [z0, y1]] as const).map(([z, y]): [number, number] => [s * z, y]);
  const end = 0.09, a = q(0), b = q(0.07);
  m.sweep("sandBox", "x", a, x0 + end, a, x1 - end, false);
  m.sweep("sandBox", "x", b, x0, a, x0 + end);
  m.sweep("sandBox", "x", a, x1 - end, b, x1);
  const c = (x0 + x1) / 2;
  block(m, "sandBox", c - (x1 - x0) * 0.27, c + (x1 - x0) * 0.27, y1 - 0.01, y1 + 0.035, ...side(s, 1.12, 1.36));
  m.rod("bogie", [c, y0 + 0.02, s * 1.12], [c, y0 - 0.14, s * 1.1], 0.05, 6);
}

function headstock(m: MeshBuilder, e: number, p: Ns1100Under): void {
  const f = p.nose ? N + 0.44 : N + 0.03, y = 1.055;
  m.scope("beam", () => {
    block(m, p.beam, ...pair(e, f - 0.16, f), 0.95, 1.23, -1.33, 1.33);
    if (!p.nose) block(m, p.beam, ...pair(e, f - 0.16, f + 0.05), 0.925, 0.952, -1.34, 1.34);
    // the casting behind and under it, its lower corners cut
    const q: Ring = [[-1.3, 0.74], [-1.12, 0.61], [1.12, 0.61], [1.3, 0.74], [1.3, 0.94], [-1.3, 0.94]];
    m.sweep("bogie", "x", q, e * (f - 0.4), q, e * (f - 0.03));
    for (const s of [-1, 1]) block(m, "bogie", ...pair(e, 5.08, f - 0.1), 0.72, 1.12, ...side(s, 0.93, 1.03));
    block(m, "underframe", ...pair(e, 5.3, f - 0.1), 1.0, 1.24, -0.92, 0.92);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const z = s * 0.9;
      block(m, p.nose ? "bufferBlack" : p.beam, ...pair(e, f - 0.01, f + 0.03), y - 0.17, y + 0.17, z - 0.19, z + 0.19);
      m.sweep("bufferBlack", "x", ngon(12, 0.15, 0, z, y), e * (f + 0.02), ngon(12, 0.135, 0, z, y), e * (p.buffers - 0.2), true);
      m.sweep("steel", "x", ngon(10, 0.09, 0, z, y), e * (p.buffers - 0.2), ngon(10, 0.09, 0, z, y), e * (p.buffers - 0.04), false);
      m.scope("head", () => {
        const u = 0.28, v = 0.18, k = 0.055;
        const o: Ring = p.nose
          ? [[z - u + k, y - v], [z + u - k, y - v], [z + u, y - v + k], [z + u, y + v - k], [z + u - k, y + v], [z - u + k, y + v], [z - u, y + v - k], [z - u, y - v + k]]
          : ngon(20, 0.235, 0, z, y);
        m.sweep("bufferBlack", "x", o, e * (p.buffers - 0.045), o, e * (p.buffers - 0.004));
        const c = o.map(([a, b]): [number, number] => [z + (a - z) * 0.93, y + (b - y) * 0.93]);
        m.facets(p.nose ? "bufferFace" : "bufferWhite", c.slice(2).flatMap((q, i): Vec3[] => [c[0]!, c[i + 1]!, q].map(([a, b]): Vec3 => [e * p.buffers, b!, a!])), [e, 0, 0]);
      });
    });
  });
  m.scope("coupling", () => {
    const P = (x: number, h: number, z: number): Vec3 => [e * (f + x), h, z];
    block(m, "bogie", ...pair(e, f - 0.01, f + 0.05), 0.965, 1.15, -0.14, 0.14);
    m.rod("steel", P(0.03, 1.05, 0), P(0.26, 1.05, 0), 0.055, 6);
    m.rod("steel", P(0.24, 1.04, 0), P(0.31, 1.16, 0), 0.045, 6);
    for (const z of [-0.08, 0.08]) { m.rod("steel", P(0.2, 1.04, z), P(0.23, 0.68, z), 0.022, 5); m.rod("steel", P(0.23, 0.68, z), P(0.24, 0.5, z * 0.5), 0.018, 5); }
    m.rod("steel", P(0.23, 0.68, -0.14), P(0.23, 0.68, 0.14), 0.032, 6);
    m.rod("steel", P(0.24, 0.52, 0), P(0.24, 0.32, 0), 0.026, 5);
  });
  m.scope("hoses", () => {
    if (!p.nose) for (const s of [-1, 1]) {
      const q: Vec3[] = ([[0.15, 1.26, 0.5], [0.18, 1.0, 0.53], [0.22, 0.7, 0.48], [0.14, 0.6, 0.38], [0.05, 0.62, 0.32]] as const).map(([x, h, z]): Vec3 => [e * (f + x - 0.02), h, s * z]);
      for (let i = 1; i < q.length; i++) m.rod("rubber", q[i - 1]!, q[i]!, 0.028, 5, i === q.length - 1);
    }
    // the heating cable in its loop at the viewer's right
    const z = -e * 1.2, q: Vec3[] = ([[0.02, 1.2, 1], [0.1, 0.95, 1.02], [0.12, 0.5, 1.02], [0.12, 0.3, 0.94], [0.12, 0.25, 0.83], [0.12, 0.32, 0.72], [0.1, 0.6, 0.64], [0.02, 0.76, 0.62]] as const).map(([x, h, k]): Vec3 => [e * (f + x), h, z * k]);
    block(m, "bufferBlack", ...pair(e, f - 0.02, f + 0.065), 1.06, 1.3, z - 0.05, z + 0.05);
    for (let i = 1; i < q.length; i++) m.rod("cable", q[i - 1]!, q[i]!, 0.024, 5, i === q.length - 1);
  });
  m.scope("rail guards", () => {
    for (const s of [-1, 1]) {
      const x = f - 0.24, o: Vec3[] = [[x, 0.62, 0.66], [x, 0.62, 0.86], [x + 0.03, 0.11, 0.82], [x + 0.03, 0.11, 0.68]];
      m.slab("bogie", o.map((q): Vec3 => [e * q[0], q[1], s * q[2]]), [e * 0.03, 0, 0]);
    }
    block(m, "bogie", ...pair(e, f - 0.32, f - 0.24), 0.22, 0.3, -1.1, 1.1);
  });
}

/** Everything under the body; the bogies turn, the headstocks and sand boxes stay with the body. */
export function ns1100Under(m: MeshBuilder, p: Ns1100Under): void {
  m.scope("bogies", () => {
    m.scope("rear bogie", () => m.bogie(() => bogie(m, -PIVOT)));
    m.scope("front bogie", () => m.bogie(() => bogie(m, PIVOT)));
  });
  m.scope("underframe", () => {
    block(m, "underframe", -5.3, 5.3, 1.09, Y0 + 0.005, -1.3, 1.3);
    block(m, "underframe", -0.75, 0.75, 0.5, 1.1, -0.95, 0.95);
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => {
    m.scope("headstock", () => headstock(m, e, p));
    for (const s of [-1, 1]) {
      m.scope(s > 0 ? "right sand boxes" : "left sand boxes", () => {
        const [a, b] = pair(e, 5.24, 6.02), [c, d] = pair(e, 0.09, 0.74);
        sandBox(m, a, b, 0.6, s);
        sandBox(m, c, d, 0.63, s);
      });
      m.scope(s > 0 ? "right ladder" : "left ladder", () => {
        const [a, b] = pair(e, DOOR[0] + 0.02, DOOR[1] - 0.06);
        for (const x of [a + 0.02, b - 0.02]) m.rod("bogie", [x, 0.52, s * 1.43], [x, Y0, s * 1.4], 0.02, 5);
        for (const y of [0.52, 0.95]) block(m, "bogie", a, b, y, y + 0.035, ...side(s, 1.24, 1.47));
      });
    }
  });
}

// --- the pantographs --------------------------------------------------------------------------------

const PANTO = 4.1, ROOF = 3.75, BASE = 4.02, ARM = 1.52, FOOT = 0.32;

/** The Faiveley diamond: wide knee tubes, doubled lower arms, upper arms with a brace, the broad head. */
function diamond(m: MeshBuilder, xc: number, lift: number): void {
  const mat = "pantograph", h = 0.24 + (RAIL_COLLECTOR_TOP - 0.05 - BASE - 0.24) * lift, top = BASE + h;
  // the upper arms stand 0.06 closer than the lower ones' feet, and both have one length: the knee between them
  const w = FOOT + Math.sqrt(ARM * ARM - (h / 2) * (h / 2)), ky = BASE + h / 2;
  m.scope("arms", () => {
    for (const k of [-1, 1]) {
      const foot = xc + k * FOOT, knee = xc + k * w;
      m.rod(mat, [knee, ky, -0.76], [knee, ky, 0.76], 0.036, 6);
      for (const s of [-1, 1]) {
        m.rod(mat, [foot, BASE, s * 0.5], [knee, ky, s * 0.68], 0.034, 6);
        m.rod(mat, [foot, BASE, s * 0.36], [knee, ky, s * 0.6], 0.02, 4);
        m.rod(mat, [knee, ky, s * 0.64], [foot, top, s * 0.4], 0.022, 5);
      }
      m.rod(mat, [knee, ky, -k * 0.62], [foot, top, k * 0.36], 0.014, 5);
      m.rod(mat, [foot, top, -0.46], [foot, top, 0.46], 0.026, 6);
    }
  });
  m.scope("head", () => {
    for (const s of [-1, 1]) block(m, mat, xc - FOOT, xc + FOOT, top - 0.03, top - 0.002, ...side(s, 0.37, 0.43));
    for (const d of [-0.16, 0.16]) {
      block(m, "carbon", xc + d - 0.035, xc + d + 0.035, top - 0.001, top + 0.05, -0.62, 0.62);
      for (const s of [-1, 1]) {
        m.rod(mat, [xc + d, top + 0.02, s * 0.61], [xc + d, top - 0.02, s * 0.8], 0.022, 5);
        m.rod(mat, [xc + d, top - 0.02, s * 0.8], [xc + d * 0.95, top - 0.13, s * 0.95], 0.02, 5);
      }
    }
    block(m, mat, xc - 0.03, xc + 0.03, top + 0.0, top + 0.03, -0.62, 0.62);
  });
}

function pantographBase(m: MeshBuilder, e: number): void {
  const xc = e * PANTO;
  m.scope("insulators", () => {
    for (const d of [-0.62, 0.62]) for (const z of [-0.56, 0.56]) {
      m.loft("insulatorGrey", ngon(6, 0.07, 0, xc + d, z), ROOF - 0.08, ngon(6, 0.07, 0, xc + d, z), BASE - 0.05, false);
      m.loft("insulatorPale", ngon(10, 0.16, 0, xc + d, z), ROOF + 0.05, ngon(10, 0.08, 0, xc + d, z), ROOF + 0.12);
      m.cap("insulatorPale", ngon(10, 0.16, 0, xc + d, z), ROOF + 0.05, false);
    }
  });
  m.scope("base", () => {
    for (const z of [-0.56, 0.56]) block(m, "pantograph", xc - 0.74, xc + 0.74, BASE - 0.09, BASE - 0.04, z - 0.04, z + 0.04);
    for (const d of [-FOOT, FOOT]) {
      m.rod("pantograph", [xc + d, BASE, -0.62], [xc + d, BASE, 0.62], 0.05, 8);
      block(m, "pantograph", xc + d - 0.05, xc + d + 0.05, BASE - 0.1, BASE - 0.045, -0.52, 0.52);
    }
    // the raising springs in their tubes, the air cylinder, the horn's upright sheet
    for (const z of [-0.24, 0.24]) for (const k of [-1, 1]) m.rod("spring", [xc + k * 0.38, BASE + 0.02, z], [xc + k * 1.02, BASE - 0.03, z], 0.05, 6);
    m.rod("pantograph", [xc - 0.3, BASE - 0.02, 0], [xc + 0.3, BASE - 0.02, 0], 0.07, 8);
    const q: Ring = ([[0.5, 3.8], [0.98, 3.8], [0.72, 4.2], [0.62, 4.24], [0.54, 4.2]] as const).map(([x, y]): [number, number] => [xc + e * x, y]);
    sweepZ(m, "deck", q, [-0.09, 0.09]);
  });
}

/** Both pantographs, the front folded and the rear raised, and the lead between them. */
export function ns1100Pantographs(m: MeshBuilder): void {
  for (const e of [-1, 1]) m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
    pantographBase(m, e);
    if (e < 0) liftable(m, "pantograph", (mm, lift) => diamond(mm, -PANTO, lift));
    else diamond(m, PANTO, 0);
  });
  m.scope("high voltage line", () => {
    for (const e of [-1, 1]) m.rod("copper", [e * 3.36, BASE - 0.06, 0.56], [e * 1.98, 3.95, 0.6], 0.016, 5);
  });
}
