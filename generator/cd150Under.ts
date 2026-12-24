// What the CD 150 and 151 (cd150.ts) stand on and carry on the roof, measured on the same photographs as the
// body (cd150Body.ts; the bogie on photo-150-209-bogie.jpg, 150 226 and 150 203): the buffer beam with its
// dropped middle, wide flat buffers, two yellow plough plates, the transverse air tank and the ladder ahead of
// the outer wheels; the bogies' spoked wheels, round axle box covers between dampers, a console on the body over
// two thick coil springs; the pantographs' rails, whistles and the lead over the hood.
// Metres over the rail and from the middle: pivots 4.15, wheelbase 3.2, wheels 1.25; buffers 0.705 by 0.36 at
// 1.05; plates 0.13 to 0.55; tank 0.48 round at 7.12, 0.54 up; treads at 0.48 and 0.77.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { coil } from "./cd163.ts";
import { boss } from "./cd130Body.ts";
import { rect, singleArm, surfaceDecal, sweepZ } from "./czElectricKit.ts";
import { faceAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";
import { FOOT, HOOD } from "./cd150Body.ts";

/** The buffers' faces, half the length over buffers. */
export const BUFFERS = 8.4;
export const PIVOT = 4.15, HALF_BASE = 1.6, WHEEL_R = 0.625;
const BEAM = 7.86;

const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

export interface Cd150Under {
  /** The beam's paint, the lowest band's. */
  beam: string;
  /** The plough's plates, the ladder's treads. */
  plough: string;
  tread: string;
}

function beam(m: MeshBuilder, e: number, p: Cd150Under): void {
  const n: Vec3 = [e, 0, 0];
  m.scope("beam", () => {
    // its lower edge drops in the middle to carry the coupler
    const q: Ring = [[-1.36, 0.86], [-0.52, 0.86], [-0.27, 0.68], [0.27, 0.68], [0.52, 0.86], [1.36, 0.86], [1.36, 1.27], [-1.36, 1.27]];
    m.sweep(p.beam, "x", q, e * 7.55, q, e * BEAM);
    block(m, p.beam, ...pair(e, 7.7, BEAM + 0.012), 1.262, 1.285, -1.37, 1.37);
  });
  m.scope("coupling", () => {
    boss(m, "bufferBlack", "x", ngon(10, 0.2, Math.PI / 10, 0, 1.03), e * (BEAM - 0.01), e * (BEAM + 0.03));
    const bolts: Ring[] = [];
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) * (Math.PI / 4); bolts.push(ngon(4, 0.02, 0, 0.165 * Math.cos(a), 1.03 + 0.165 * Math.sin(a))); }
    surfaceDecal(m, p.beam, faceAt(e, BEAM + 0.03), n, bolts, 0.004);
    block(m, "steel", ...pair(e, BEAM + 0.02, BEAM + 0.3), 0.98, 1.08, -0.05, 0.05);
    m.rod("steel", [e * (BEAM + 0.27), 1.05, 0], [e * (BEAM + 0.34), 1.19, 0], 0.04, 6);
    for (const z of [-0.075, 0.075]) m.rod("steel", [e * (BEAM + 0.22), 1.02, z], [e * (BEAM + 0.25), 0.64, z], 0.022, 5, false);
    m.rod("steel", [e * (BEAM + 0.25), 0.67, 0], [e * (BEAM + 0.25), 0.4, 0], 0.045, 6);
    m.rod("steel", [e * (BEAM + 0.25), 0.65, -0.12], [e * (BEAM + 0.25), 0.65, 0.12], 0.025, 6);
    for (const z of [-0.07, 0.07]) m.rod("steel", [e * (BEAM + 0.25), 0.44, z], [e * (BEAM + 0.27), 0.27, z * 0.6], 0.018, 5);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * 0.93, y = 1.05;
        const tube = (mat: string, r0: number, r1: number, a: number, b: number) => m.sweep(mat, "x", ngon(12, r0, 0, z, y), e * a, ngon(12, r1, 0, z, y), e * b, mat !== "steel");
        tube("bufferBlack", 0.16, 0.15, BEAM - 0.02, BEAM + 0.29);
        tube("steel", 0.115, 0.115, BEAM + 0.29, BUFFERS - 0.05);
        const plate = (u: number, v: number): Ring => { const k = 0.045; return [[z - u + k, y - v], [z + u - k, y - v], [z + u, y - v + k], [z + u, y + v - k], [z + u - k, y + v], [z - u + k, y + v], [z - u, y + v - k], [z - u, y - v + k]]; };
        m.scope("head", () => {
          m.sweep("bufferRim", "x", plate(0.352, 0.18), e * (BUFFERS - 0.05), plate(0.352, 0.18), e * (BUFFERS - 0.003));
          const q = plate(0.328, 0.156).map(([u, v]): Vec3 => [e * BUFFERS, v, u]);
          m.facets("bufferBlack", q.slice(2).flatMap((c, i): Vec3[] => [q[0]!, q[i + 1]!, c]), n);
        });
      });
  });
  m.scope("hoses", () => {
    for (const [z, mat] of [[-0.47, "hoseYellow"], [-0.35, "hoseRed"], [0.35, "hoseRed"], [0.47, "hoseYellow"]] as const) {
      const pts: Vec3[] = [[BEAM - 0.01, 1.13, z], [BEAM + 0.1, 1.1, z], [BEAM + 0.18, 0.8, z * 1.04], [BEAM + 0.12, 0.5, z * 1.0]].map(([x, y, w]) => [e * x!, y!, w!]);
      for (let i = 1; i < pts.length; i++) m.rod("bufferBlack", pts[i - 1]!, pts[i]!, 0.028, 4, false);
      m.rod(mat, [e * (BEAM + 0.04), 1.15, z - 0.05], [e * (BEAM + 0.1), 1.15, z + 0.05], 0.032, 4);
      m.rod(mat, [e * (BEAM + 0.11), 0.54, z * 0.93], [e * (BEAM + 0.15), 0.46, z * 1.12], 0.03, 4);
    }
  });
  m.scope("heating socket", () => {
    // at the viewer's right, its cable hanging in a loop
    const z = -e * 1.2, x = BEAM - 0.02;
    block(m, "bufferBlack", ...pair(e, x - 0.1, x + 0.05), 1.29, 1.44, z - 0.06, z + 0.06);
    block(m, "hoseRed", ...pair(e, x + 0.04, x + 0.1), 1.31, 1.365, z - 0.035, z + 0.035);
    const pts: Vec3[] = [[x + 0.08, 1.33, z], [x + 0.14, 1.0, z * 1.05], [x + 0.16, 0.6, z * 1.06], [x + 0.14, 0.36, z * 0.93], [x + 0.12, 0.33, z * 0.8], [x + 0.1, 0.5, z * 0.68], [x + 0.02, 0.82, z * 0.66]].map(([a, y, w]) => [e * a!, y!, w!]);
    for (let i = 1; i < pts.length; i++) m.rod("bufferBlack", pts[i - 1]!, pts[i]!, 0.03, 5, false);
  });
  m.scope("plough", () => {
    for (const s of [-1, 1]) {
      const [z0, z1] = side(s, 0.22, 1.2);
      // a plate with its corners cut, leaning forward at the foot, on two curved arms
      const k = 0.05, o: Ring = [[z0 + k, 0.13], [z1 - k, 0.13], [z1, 0.13 + k], [z1, 0.55 - k], [z1 - k, 0.55], [z0 + k, 0.55], [z0, 0.55 - k], [z0, 0.13 + k]];
      const x = (y: number, d: number) => e * (7.93 - (y - 0.13) * 0.16 + d);
      const f = o.map(([z, y]): Vec3 => [x(y, 0.025), y, z]), b = o.map(([z, y]): Vec3 => [x(y, 0), y, z]);
      m.facets(p.plough, f.slice(2).flatMap((c, i): Vec3[] => [f[0]!, f[i + 1]!, c]), n);
      m.facets("underframe", b.slice(2).flatMap((c, i): Vec3[] => [b[0]!, b[i + 1]!, c]), [-e, 0, 0]);
      const cz = (z0 + z1) / 2;
      for (let i = 0; i < o.length; i++) {
        const j = (i + 1) % o.length;
        m.facets(p.plough, [f[i]!, f[j]!, b[j]!, f[i]!, b[j]!, b[i]!], [0, (o[i]![1] + o[j]![1]) / 2 - 0.34, ((o[i]![0] + o[j]![0]) / 2 - cz) * 0.6]);
      }
      for (const z of [z0 + 0.12, z1 - 0.12]) surfaceDecal(m, "underframe", (u, v, d) => [x(v, 0.025 + d), v, u], n, [rect(z - 0.014, 0.22, z + 0.014, 0.33), rect(z - 0.014, 0.4, z + 0.014, 0.49)], 0.004);
      sweepZ(m, "underframe", ([[7.42, 0.9], [7.56, 0.9], [7.72, 0.5], [7.9, 0.2], [7.82, 0.2], [7.6, 0.44]] as const).map(([a, y]): [number, number] => [e * a, y]), side(s, 1.1, 1.17));
      block(m, "underframe", ...pair(e, 7.6, 7.9), 0.4, 0.48, ...side(s, 0.3, 0.38));
    }
    block(m, "bufferBlack", ...pair(e, 7.86, 7.9), 0.3, 0.37, -0.24, 0.24);
  });
}

function bogie(m: MeshBuilder, xc: number, first: number): string[] {
  const r = WHEEL_R, ay = r * Math.cos(Math.PI / 24), out = Math.sign(xc), names: string[] = [];
  for (const dx of [-HALF_BASE, HALF_BASE])
    m.scope("wheelset", () => {
      const x = xc + dx, name = `wheelset-${first + names.length}`;
      names.push(name);
      m.spin(name, [x, ay, 0], () => {
        const axle = ngon(8, 0.09, 0, x, ay);
        m.sweep("wheel", "z", axle, -0.85, axle, 0.85, false);
        for (const s of [-1, 1]) {
          const wheel = ngon(24, r, Math.PI / 24, x, ay), [w0, w1] = side(s, 0.665, 0.8);
          m.sweep("steel", "z", wheel, w0, wheel, w1);
          const at = (u: number, v: number, d: number): Vec3 => [u, v, s * (0.8 + d)];
          surfaceDecal(m, "wheel", at, [0, 0, s], [ngon(16, 0.53, 0, x, ay)], 0.005);
          m.scope("spokes", () => {
            // ten cast spokes and the hub
            const q: Ring[] = [ngon(10, 0.15, 0, x, ay)];
            for (let k = 0; k < 10; k++) {
              const t = (k * Math.PI) / 5, u = [Math.cos(t), Math.sin(t)] as const, w = [-u[1], u[0]] as const;
              q.push(([[0.13, -0.045], [0.525, -0.03], [0.525, 0.03], [0.13, 0.045]] as const).map(([a, b]): [number, number] => [x + u[0] * a + w[0] * b, ay + u[1] * a + w[1] * b]));
            }
            surfaceDecal(m, "spoke", at, [0, 0, s], q.slice(1), 0.012);
            surfaceDecal(m, "spoke", at, [0, 0, s], q.slice(0, 1), 0.02);
          });
        }
      });
      for (const s of [-1, 1]) {
        m.scope("axle box", () => {
          boss(m, "bogie", "z", ngon(12, 0.215, Math.PI / 12, x, ay), s * 0.86, s * 1.12);
          surfaceDecal(m, "boxCover", (u, v, d) => [u, v, s * (1.12 + d)], [0, 0, s], [ngon(12, 0.165, 0, x, ay)], 0.005);
          // the arm that guides it, and the coil over it
          const o = -Math.sign(dx);
          sweepZ(m, "bogie", ([[0.1, 0.1], [0.62, 0.02], [0.62, -0.09], [0.1, -0.13]] as const).map(([a, b]): [number, number] => [x + o * a, ay + b]), side(s, 0.94, 1.05));
          coil(m, "spring", x, s * 0.98, ay + 0.18, 0.93, 0.1, 1, 6);
        });
        m.scope("dampers", () => {
          const u = x + Math.sign(dx) * -0.33;
          m.rod("bogie", [u, 0.36, s * 1.13], [u, 0.66, s * 1.13], 0.045, 6);
          m.rod("steel", [u, 0.66, s * 1.13], [u, 0.9, s * 1.13], 0.03, 5, false);
        });
      }
      const motor = ngon(8, 0.36, 0, x - Math.sign(dx) * 0.6, 0.62);
      m.sweep("bogie", "z", motor, -0.6, motor, 0.6);
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // a deep side plate over the boxes, dropped between the axles, its flanges outside
      sweepZ(m, "bogie", [[xc - 2.2, 0.72], [xc - 2.05, 0.62], [xc + 2.05, 0.62], [xc + 2.2, 0.72], [xc + 2.2, 0.9], [xc - 2.2, 0.9]], side(s, 0.835, 0.93));
      sweepZ(m, "bogie", [[xc - 0.95, 0.63], [xc - 0.72, 0.36], [xc + 0.72, 0.36], [xc + 0.95, 0.63]], side(s, 0.835, 0.95));
      block(m, "bogie", xc - 2.2, xc + 2.2, 0.862, 0.902, ...side(s, 0.93, 1.06));
      block(m, "bogie", xc - 0.72, xc + 0.72, 0.4, 0.44, ...side(s, 0.95, 1.06));
      for (const d of [-1.02, 1.02]) block(m, "bogie", xc + d - 0.05, xc + d + 0.05, 0.42, 0.87, ...side(s, 0.93, 1.06));
      // brake cylinders behind the wheels' inner edges
      for (const d of [-0.78, 0.78]) sweepZ(m, "underframe", ngon(6, 0.1, 0, xc + d, 0.72), side(s, 0.95, 1.14));
    }
    for (const d of [-2.12, -0.5, 0.5, 2.12]) block(m, "bogie", xc + d - 0.07, xc + d + 0.07, 0.6, 0.86, -0.84, 0.84);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      // the console under the body, two thick coils on their pan, the damper reaching to the frame's end
      block(m, "console", xc - 0.32, xc + 0.32, 0.7, FOOT - 0.005, ...side(s, 1.1, 1.42));
      block(m, "bogie", xc - 0.34, xc + 0.34, 0.66, 0.7, ...side(s, 1.08, 1.44));
      for (const d of [-0.2, 0.2]) coil(m, "spring", xc + d, s * 1.25, 0.29, 0.665, 0.17, 2, 8);
      block(m, "bogie", xc - 0.42, xc + 0.42, 0.22, 0.29, ...side(s, 0.95, 1.42));
      for (const d of [-0.36, 0.36]) block(m, "bogie", xc + d - 0.04, xc + d + 0.04, 0.28, 0.42, ...side(s, 0.95, 1.06));
      m.rod("steel", [xc, 0.24, s * 1.42], [xc, 0.69, s * 1.42], 0.04, 6);
      m.rod("steel", [xc - out * 0.32, 0.78, s * 1.3], [xc - out * 0.62, 0.79, s * 1.26], 0.035, 6);
      m.rod("damper", [xc - out * 0.62, 0.79, s * 1.26], [xc - out * 1.0, 0.8, s * 1.2], 0.055, 8);
      block(m, "bogie", ...pair(-out, -out * xc + 0.96, -out * xc + 1.06), 0.72, 0.88, ...side(s, 1.0, 1.24));
    }
  });
  m.scope("sand pipes", () => { for (const s of [-1, 1]) { const x = xc + out * 2.28; m.rod("bogie", [x, 0.72, s * 0.8], [x - out * 0.02, 0.13, s * 0.75], 0.026, 6); block(m, "bogie", x - 0.1, x + 0.1, 0.62, 0.86, ...side(s, 0.72, 0.98)); } });
  return names;
}

/** Both bogies; the wheelsets' part names, for the rolling clip. */
export function cd150Bogies(m: MeshBuilder): string[] {
  const names: string[] = [];
  for (const [name, x] of [["rear bogie", -PIVOT], ["front bogie", PIVOT]] as const) m.scope(name, () => names.push(...m.bogie(() => bogie(m, x, names.length + 1))));
  return names;
}

export function cd150Under(m: MeshBuilder, p: Cd150Under): void {
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      beam(m, e, p);
      m.scope("air tank", () => {
        const [x, y] = [e * 7.12, 0.545], ring = (r: number) => ngon(14, r, 0, x, y);
        m.sweep("tank", "z", ring(0.24), -1.08, ring(0.24), 1.08, false);
        for (const s of [-1, 1]) {
          m.sweep("tank", "z", ring(0.24), s * 1.08, ring(0.19), s * 1.16, false);
          surfaceDecal(m, "tank", (u, v, d) => [u, v, s * (1.16 + d)], [0, 0, s], [ring(0.19)], 0);
          surfaceDecal(m, "underframe", (u, v, d) => [u, v, s * (1.16 + d)], [0, 0, s], [ngon(6, 0.03, 0, x, y)], 0.005);
          block(m, "underframe", x - 0.03, x + 0.03, 0.76, FOOT + 0.01, ...side(s, 0.7, 0.8));
        }
      });
      m.scope("ladders", () => {
        for (const s of [-1, 1]) {
          const [x0, x1] = pair(e, 6.4, 6.82);
          for (const x of [x0, x1 - 0.03]) block(m, "underframe", x, x + 0.03, 0.44, FOOT + 0.01, ...side(s, 1.36, 1.42));
          for (const y of [0.46, 0.75]) { block(m, "underframe", x0 + 0.03, x1 - 0.03, y, y + 0.03, ...side(s, 1.2, 1.4)); block(m, p.tread, x0 + 0.005, x1 - 0.005, y - 0.004, y + 0.034, ...side(s, 1.4, 1.425)); }
        }
      });
    });
  m.scope("middle", () => {
    // the frame's keel and the equipment behind the lowered skirt
    block(m, "underframe", -7.5, 7.5, 0.88, FOOT + 0.01, -0.7, 0.7);
    block(m, "underframe", -1.55, 1.55, 0.74, FOOT + 0.01, -1.38, 1.38);
    for (const z of [-0.75, 0.75]) m.sweep("bogie", "x", ngon(10, 0.2, 0, z, 0.56), -1.05, ngon(10, 0.2, 0, z, 0.56), 1.05);
  });
}

// --- the roof -----------------------------------------------------------------------------------

const ROOF = 3.965;
function insulator(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  const w = ngon(8, 0.085, 0, x, z), t = ngon(8, 0.035, 0, x, z);
  m.loft("insulator", ngon(6, 0.05, 0, x, z), y0, ngon(6, 0.05, 0, x, z), y1, false);
  m.loft("insulator", w, y0 + (y1 - y0) * 0.55, t, y1 - 0.01);
}

export function cd150Roof(m: MeshBuilder): void {
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        // hinged toward the middle, the knee over the cab, the head back over the machine room
        singleArm(m, { xc: e * 4.62, roofY: ROOF, baseY: 4.12, h: -e, raised: e < 0, lower: 1.72, upper: 2.35 });
        // the tension springs lie along the base
        for (const z of [-0.2, 0.2]) m.rod("spring", [e * 4.3, 4.16, z], [e * 5.55, 4.16, z * 0.7], 0.05, 7);
        block(m, "pantograph", ...pair(e, 5.2, 5.62), 4.1, 4.14, -0.24, 0.24);
      });
  });
  m.scope("deck rails", () => {
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      block(m, "deckRail", ...pair(e, HOOD + 0.02, 5.9), ROOF, ROOF + 0.045, ...side(s, 0.8, 0.86));
      for (let i = 0; i < 4; i++) { const x = e * (2.5 + i * 1.05); block(m, "deckRail", x - 0.05, x + 0.05, ROOF - 0.01, ROOF + 0.085, ...side(s, 0.79, 0.87)); }
    }
  });
  m.scope("high voltage line", () => {
    // from the front pantograph over the hood's lid to the rear one, on three insulators
    const z = 0.3, lid = 4.24;
    for (const x of [-1.72, 0, 1.72]) insulator(m, x, z, lid - 0.02, 4.47);
    const pts: Vec3[] = [[-3.95, 4.2, z], [-2.35, 4.3, z], [-2.3, 4.5, z], [2.3, 4.5, z], [2.35, 4.3, z], [3.95, 4.2, z]];
    for (let i = 1; i < pts.length; i++) m.rod("steel", pts[i - 1]!, pts[i]!, 0.018, 5);
    for (const e of [-1, 1]) insulator(m, e * 2.6, z, ROOF - 0.01, 4.27);
    // the arrester on one side, the breaker on the other
    m.prism("white", ngon(8, 0.11, 0, -2.75, -0.35), ROOF - 0.01, 4.22);
    m.loft("white", ngon(8, 0.11, 0, -2.75, -0.35), 4.22, ngon(8, 0.05, 0, -2.75, -0.35), 4.3);
    m.sweep("breaker", "x", ngon(8, 0.09, 0, -0.35, 4.18), -2.55, ngon(8, 0.09, 0, -0.35, 4.18), -2.2);
    block(m, "deckRail", -2.52, -2.24, ROOF - 0.01, 4.12, -0.43, -0.27);
  });
  m.scope("whistles", () => {
    // a pair at the viewer's left over each cab, on a flat box
    for (const e of [-1, 1]) for (const [z, len] of [[0.72, 0.34], [0.4, 0.4]] as const) {
      const zz = e * z, y = 4.09, x = 6.42;
      m.sweep("bufferBlack", "x", ngon(8, 0.032, 0, zz, y), e * (x - len), ngon(8, 0.032, 0, zz, y), e * (x - 0.13), true);
      m.sweep("bufferBlack", "x", ngon(8, 0.032, 0, zz, y), e * (x - 0.13), ngon(8, 0.092, 0, zz, y), e * x);
      block(m, "bufferBlack", ...pair(e, x - 0.26, x - 0.2), 3.88, y, zz - 0.025, zz + 0.025);
    }
  });
}
