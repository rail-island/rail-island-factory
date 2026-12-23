// What the CD 123 and 130 (cd130.ts) stand on, measured on the same photographs as the body
// (cd130Body.ts; the bogie on photo-123-008-bogie.jpg): the buffer beam standing 0.08 m ahead of the
// bowed end with its riveted plate and wide flat buffers, the plough (the 123's with wings up to the
// body, the 130's a low apron), and the bogies: axle boxes over leaf springs between two coils each, the
// long leaf pack of the body's support hanging from a console, the step box under the cab door.
// Metres over the rail and from the middle: buffers 0.67 by 0.36 at 1.05, the beam 0.95 to 1.34 and
// 2.34 wide, wheels 1.25, pivots 8.17 apart.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { rect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { faceAt } from "./smallDieselKit.ts";
import { BODY, FOOT, boss } from "./cd130Body.ts";

export const BUFFERS = 17.21 / 2, PIVOT = 8.17 / 2, WHEEL = 0.625;
const BEAM = BODY + 0.08;

export interface Cd130Under {
  /** The body's lowest paint, on the beam. */
  beam: string;
  /** White edges on the buffer plates. */
  bufferEdge: boolean;
  plough: string;
  /** Its foot: leaning black and yellow bars, a plain strip in this paint, or nothing. */
  stripes: "bars" | "strip" | "none";
  stripe: string;
  /** The rail post on the beam and its tips. */
  post: string;
  postEnd: string;
  /** The 130's apron or the 123's plough, and half the bogie's wheelbase. */
  is130: boolean;
  halfBase: number;
}

/** A coil spring as a stack of waists; its ends lie against the frame and the leaf spring. */
function coils(m: MeshBuilder, x: number, z: number): void {
  const ring = (i: number) => ngon(5, i % 2 ? 0.095 : 0.066, 0, x, z);
  for (let i = 0; i < 5; i++) m.loft("spring", ring(i), 0.44 + i * 0.085, ring(i + 1), 0.44 + (i + 1) * 0.085, false);
}

const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

function beam(m: MeshBuilder, e: number, p: Cd130Under): void {
  const n: Vec3 = [e, 0, 0];
  const r: Ring = [[BODY - 0.75, 1.17], [BEAM, 1.17], [BEAM, -1.17], [BODY - 0.75, -1.17]];
  const ring: Ring = e > 0 ? r : r.map(([x, z]): [number, number] => [-x, -z]);
  m.scope("beam", () => {
    m.prism(p.beam, ring, 0.93, 1.33);
    m.cap("underframe", ring, 0.93, false);
    // the ledge's lip
    block(m, p.beam, ...pair(e, BODY - 0.7, BEAM + 0.02), 1.325, 1.345, -1.185, 1.185);
  });
  m.scope("riveted plate", () => {
    block(m, p.beam, ...pair(e, BEAM - 0.01, BEAM + 0.02), 0.9, 1.32, -0.35, 0.35);
    const plate = faceAt(e, BEAM + 0.02);
    const bolts: Ring[] = [];
    for (const y of [0.945, 1.28]) for (let i = 0; i < 8; i++) bolts.push(ngon(4, 0.018, 0, -0.315 + i * 0.09, y));
    for (const z of [-0.315, 0.315]) for (const y of [1.03, 1.11, 1.19]) bolts.push(ngon(4, 0.018, 0, z, y));
    surfaceDecal(m, `${p.beam}Seam`, plate, n, bolts, 0.004);
    surfaceDecal(m, "slot", plate, n, [[[-0.25, 1.02], [0.25, 1.02], [0.25, 1.14], [0.2, 1.19], [-0.2, 1.19], [-0.25, 1.14]]], 0.004);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * 0.875, y = 1.05;
        const tube = (mat: string, r0: number, r1: number, a: number, b: number) => { const [q0, q1] = [ngon(12, r0, 0, z, y), ngon(12, r1, 0, z, y)]; m.sweep(mat, "x", q0, e * a, q1, e * b, mat !== "steel"); };
        tube("bufferBlack", 0.17, 0.155, BEAM - 0.01, BEAM + 0.27);
        tube("steel", 0.115, 0.115, BEAM + 0.27, BUFFERS - 0.05);
        // a wide plate with its corners cut
        const [w, h, k] = [0.334, 0.178, 0.045];
        const plate = (u: number, v: number): Ring => [[z - u + k, y - v], [z + u - k, y - v], [z + u, y - v + k], [z + u, y + v - k], [z + u - k, y + v], [z - u + k, y + v], [z - u, y + v - k], [z - u, y - v + k]];
        m.scope("head", () => m.sweep(p.bufferEdge ? "white" : "bufferBlack", "x", plate(w, h), e * (BUFFERS - 0.05), plate(w, h), e * (p.bufferEdge ? BUFFERS - 0.003 : BUFFERS)));
        // the white one's black middle is the outermost surface
        if (p.bufferEdge) m.facets("bufferBlack", fan(plate(0, 0).length, plate(w - 0.022, h - 0.022), e * BUFFERS), n);
      });
  });
  m.scope("coupling", () => {
    block(m, "underframe", ...pair(e, BEAM, BEAM + 0.3), 1.03, 1.13, -0.045, 0.045);
    m.rod("steel", [e * (BEAM + 0.26), 1.1, 0], [e * (BEAM + 0.33), 1.24, 0], 0.04, 6);
    for (const z of [-0.08, 0.08]) m.rod("steel", [e * (BEAM + 0.22), 1.06, z], [e * (BEAM + 0.25), 0.66, z], 0.022, 5, false);
    m.rod("steel", [e * (BEAM + 0.25), 0.68, 0], [e * (BEAM + 0.25), 0.42, 0], 0.045, 6);
    m.rod("steel", [e * (BEAM + 0.25), 0.67, -0.12], [e * (BEAM + 0.25), 0.67, 0.12], 0.025, 6);
    for (const z of [-0.07, 0.07]) m.rod("steel", [e * (BEAM + 0.25), 0.46, z], [e * (BEAM + 0.27), 0.28, z * 0.6], 0.018, 5);
  });
  m.scope("hoses", () => {
    for (const [z, mat] of [[-0.58, "socketRed"], [-0.45, "hoseYellow"], [0.45, "hoseYellow"], [0.58, "socketRed"]] as const) {
      const pts: Vec3[] = [[BEAM - 0.01, 1.16, z], [BEAM + 0.09, 1.13, z], [BEAM + 0.17, 0.8, z * 1.03], [BEAM + 0.05, 0.46, z * 0.96]].map(([x, y, w]) => [e * x!, y!, w!]);
      for (let i = 1; i < pts.length; i++) m.rod("black", pts[i - 1]!, pts[i]!, 0.026, 5, false);
      m.rod(mat, [e * (BEAM + 0.02), 1.19, z - 0.05], [e * (BEAM + 0.09), 1.19, z + 0.05], 0.028, 5);
    }
  });
  // on the viewer's left a post to hold on to, on the right the heating cable's socket
  m.scope("post", () => {
    const [x, z] = [e * (BODY + 0.03), e * 1.06];
    m.rod(p.postEnd, [x, 1.34, z], [x, 1.42, z], 0.021, 6);
    m.rod(p.post, [x, 1.42, z], [x, 1.8, z], 0.02, 6, false);
    m.rod(p.postEnd, [x, 1.8, z], [x, 1.88, z], 0.021, 6);
  });
  m.scope("heating socket", () => {
    const [x, z] = [BODY + 0.04, -e * 1.06];
    m.prism("bufferBlack", ngon(8, 0.065, 0, e * x, z), 1.3, 1.58);
    block(m, "underframe", ...pair(e, x - 0.02, x + 0.09), 1.36, 1.44, z - 0.1, z + 0.1);
    const pts: Vec3[] = [[x + 0.02, 1.32, z], [x + 0.12, 1.1, z * 1.02], [x + 0.14, 0.72, z * 1.02], [x + 0.1, 0.52, z * 0.88], [x + 0.06, 0.6, z * 0.74], [x + 0.02, 0.92, z * 0.7]].map(([a, y, w]) => [e * a!, y!, w!]);
    for (let i = 1; i < pts.length; i++) m.rod(i === 1 ? "socketRed" : "black", pts[i - 1]!, pts[i]!, i === 1 ? 0.034 : 0.027, 5, false);
  });
}

const fan = (count: number, ring: Ring, x: number): Vec3[] => Array.from({ length: count - 2 }, (_, i) => [ring[0]!, ring[i + 1]!, ring[i + 2]!]).flat().map(([z, y]): Vec3 => [x, y, z]);

/** Keeps the part of a convex outline where a u + b v <= c. */
function cut(poly: Ring, a: number, b: number, c: number): Ring {
  const out: Ring = [];
  const f = (q: [number, number]) => a * q[0] + b * q[1] - c;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!, fp = f(p), fq = f(q);
    if (fp <= 1e-9) out.push(p);
    if ((fp < -1e-9 && fq > 1e-9) || (fp > 1e-9 && fq < -1e-9)) { const t = fp / (fp - fq); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); }
  }
  return out;
}

const BEND = 0.6;
/** The plough: a plate swept back outside 0.6 m from the centre, its foot raked forward. */
function plough(m: MeshBuilder, e: number, p: Cd130Under): void {
  const at: Place = (z, y, d) => [e * (BODY - 0.02 - (p.is130 ? 0.1 : 0.42) * Math.max(0, Math.abs(z) - BEND) - (y - 0.14) * 0.28 + d), y, z];
  // convex cells of the right half, and its edge from the foot's middle round to the top's middle
  const cells: Ring[] = p.is130
    ? [rect(0, 0.14, BEND, 0.56), [[BEND, 0.14], [1.2, 0.14], [1.3, 0.22], [1.3, 0.56], [BEND, 0.56]]]
    : [rect(0, 0.14, BEND, 0.74), [[BEND, 0.14], [1.07, 0.14], [1.38, 0.5], [1.38, 0.74], [BEND, 0.74]], [[0.86, 0.74], [1.38, 0.74], [1.38, 0.95], [0.98, 0.95]]];
  const edge: Ring = p.is130 ? [[0, 0.14], [BEND, 0.14], [1.2, 0.14], [1.3, 0.22], [1.3, 0.56], [BEND, 0.56], [0, 0.56]]
    : [[0, 0.14], [BEND, 0.14], [1.07, 0.14], [1.38, 0.5], [1.38, 0.95], [0.98, 0.95], [0.86, 0.74], [BEND, 0.74], [0, 0.74]];
  const mirror = (q: Ring): Ring => q.map(([u, v]): [number, number] => [-u, v]).reverse();
  const both = (qs: Ring[]): Ring[] => qs.flatMap((q) => [q, mirror(q)]);
  m.scope("plate", () => {
    surfaceDecal(m, p.plough, at, [e, 0, 0], both(cells), 0.03);
    surfaceDecal(m, "underframe", at, [-e, 0, 0], both(cells), 0);
    for (const s of [-1, 1]) for (let i = 1; i < edge.length; i++) {
      const [a, b] = [edge[i - 1]!, edge[i]!];
      // the outline runs outward along the foot, up, and back in: its outer side lies to the right
      const n: Vec3 = [0, -(b[0] - a[0]), s * (b[1] - a[1])];
      const q = (u: number, v: number, d: number) => at(s * u, v, d);
      m.facets(p.plough, [q(...a, 0), q(...b, 0), q(...b, 0.03), q(...a, 0), q(...b, 0.03), q(...a, 0.03)], n);
    }
  });
  if (p.stripes !== "none") m.scope("stripes", () => {
    const foot = p.is130 ? 0.25 : 0.37;
    const trim = (q: Ring): Ring[] => {
      const inside = p.is130 ? cut(cut(q, 1, 0, 1.3), 0.08, -0.1, 0.08 * 1.2 - 0.1 * 0.14) : cut(q, 0.36, -0.31, 0.36 * 1.07 - 0.31 * 0.14);
      return [cut(inside, 1, 0, BEND), cut(inside, -1, 0, -BEND)].filter((r) => r.length >= 3);
    };
    if (p.stripes === "strip") { surfaceDecal(m, p.stripe, at, [e, 0, 0], both(trim(rect(0, 0.142, 1.3, foot))), 0.034); return; }
    surfaceDecal(m, "bufferBlack", at, [e, 0, 0], both(trim(rect(0, 0.142, 1.38, foot))), 0.034);
    const bars: Ring[] = [];
    for (let i = 0; i < 5; i++) { const u = 0.02 + i * 0.29; bars.push(...trim(cut([[u, 0.142], [u + 0.15, 0.142], [u + 0.3, foot], [u + 0.15, foot]], 1, 0, 1.38))); }
    surfaceDecal(m, p.stripe, at, [e, 0, 0], both(bars), 0.037);
  });
  m.scope("slots", () => {
    const y1 = p.is130 ? 0.48 : 0.62;
    surfaceDecal(m, "slot", at, [e, 0, 0], [rect(-0.24, p.is130 ? 0.3 : 0.4, 0.24, y1), rect(-0.7 + 0.12, y1 - 0.2, -0.5, y1), rect(0.5, y1 - 0.2, 0.58, y1)], 0.036);
  });
  m.scope("brackets", () => { for (const z of [-0.8, 0.8]) block(m, "underframe", ...pair(e, BODY - 0.42, BODY - 0.22), 0.44, FOOT + 0.01, z - 0.045, z + 0.045); });
}

function bogie(m: MeshBuilder, xc: number, p: Cd130Under): void {
  const hb = p.halfBase, R = WHEEL, N = 20, ay = R * Math.cos(Math.PI / N), out = Math.sign(xc);
  for (const dx of [-hb, hb])
    m.scope("wheelset", () => {
      const x = xc + dx, axle = ngon(6, 0.09, 0, x, ay);
      m.sweep("steel", "z", axle, -0.7, axle, 0.7, false);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", (u, v, d) => [u, v, s * (0.8 + d)], [0, 0, s], [ngon(14, R * 0.84, 0, x, ay)], 0.006);
        m.scope("axle box", () => {
          boss(m, "bogieLight", "z", ngon(10, 0.2, Math.PI / 10, x, ay + 0.01), s * 0.88, s * 1.09);
          boss(m, "steel", "z", ngon(8, 0.115, 0, x, ay + 0.01), s * 1.09, s * 1.115);
          surfaceDecal(m, "socketRed", (u, v, d) => [u, v, s * (1.115 + d)], [0, 0, s], [ngon(5, 0.032, 0, x, ay + 0.01)], 0.004);
          // the saddle down to the leaf spring under it
          block(m, "bogieLight", x - 0.07, x + 0.07, 0.17, ay - 0.15, ...side(s, 0.93, 1.075));
        });
        m.scope("leaf spring", () => {
          for (const [k, len] of [0.74, 0.54, 0.32].entries()) {
            const y = 0.375 - k * 0.05, sag = 0.05;
            const q: Ring = [[x - len, y + sag], [x, y - 0.012], [x + len, y + sag], [x + len, y + sag + 0.042], [x, y + 0.032], [x - len, y + sag + 0.042]];
            m.sweep("leaf", "z", q, s * 0.95, q, s * 1.06, false);
            m.facets("leaf", [q[0]!, q[1]!, q[4]!, q[0]!, q[4]!, q[5]!, q[1]!, q[2]!, q[3]!, q[1]!, q[3]!, q[4]!].map(([u, v]): Vec3 => [u, v, s * 1.06]), [0, 0, s]);
          }
        });
        m.scope("coils", () => { for (const d of [-0.62, 0.62]) coils(m, x + d, s * 1.0); });
      }
      const motor = ngon(8, 0.36, 0, x - Math.sign(dx) * 0.55, ay + 0.03);
      m.sweep("bogie", "z", motor, -0.6, motor, 0.6);
    });
  m.scope("frame", () => {
    const L = hb + 0.78;
    for (const s of [-1, 1]) {
      // a deep plate behind the springs, lighter flanges along it
      const q: Ring = [[xc - L, 0.62], [xc - L + 0.12, 0.5], [xc + L - 0.12, 0.5], [xc + L, 0.62], [xc + L, 0.88], [xc - L, 0.88]];
      sweepZ(m, "bogie", q, side(s, 0.83, 0.88));
      block(m, "bogieLight", xc - L, xc + L, 0.86, 0.9, ...side(s, 0.835, 1.08));
      block(m, "bogieLight", xc - 0.72, xc + 0.72, 0.5, 0.54, ...side(s, 0.88, 0.96));
      // the guides either side of each box
      for (const dx of [-hb, hb]) for (const d of [-0.33, 0.33]) block(m, "bogieLight", xc + dx + d - 0.035, xc + dx + d + 0.035, 0.44, 0.87, ...side(s, 0.88, 0.97));
    }
    for (const d of [-L + 0.05, -0.5, 0.5, L - 0.05]) block(m, "bogie", xc + d - 0.06, xc + d + 0.06, 0.6, 0.84, -0.84, 0.84);
  });
  m.scope("body support", () => {
    for (const s of [-1, 1]) {
      // the console on the body, its post, and the long leaf pack slung from hangers
      const z = side(s, 1.12, 1.36);
      block(m, "bogieLight", xc - 0.3, xc + 0.3, 0.8, FOOT - 0.005, ...side(s, 1.1, 1.44));
      for (const d of [-0.36, 0.36]) { const a = Math.sign(d); sweepZ(m, "bogieLight", [[xc + d - a * 0.08, 0.9], [xc + d + a * 0.1, 0.9], [xc + d + a * 0.02, 0.68], [xc + d - a * 0.08, 0.68]], side(s, 1.14, 1.4)); }
      block(m, "bogieLight", xc - 0.09, xc + 0.09, 0.5, 0.82, ...z);
      for (const [k, len] of [0.72, 0.52, 0.3].entries()) block(m, "leaf", xc - len, xc + len, 0.3 + k * 0.06, 0.352 + k * 0.06, ...side(s, 1.14, 1.32));
      for (const d of [-0.68, 0.68]) {
        block(m, "bogieLight", xc + d - 0.045, xc + d + 0.045, 0.26, 0.86, ...side(s, 1.04, 1.13));
        sweepZ(m, "bogieLight", ngon(6, 0.075, 0, xc + d, 0.32), side(s, 1.1, 1.17));
      }
    }
  });
  m.scope("step box", () => {
    // under the cab door: two yellow-edged treads in an open box
    const [x0, x1] = pair(out, Math.abs(xc) + 2.19, Math.abs(xc) + 2.62);
    for (const s of [-1, 1]) {
      const z = side(s, 1.04, 1.38);
      block(m, "bogieLight", x0, x0 + 0.03, 0.4, 0.78, ...z); block(m, "bogieLight", x1 - 0.03, x1, 0.4, 0.78, ...z);
      block(m, "underframe", x0 + 0.03, x1 - 0.03, 0.42, 0.76, ...side(s, 1.05, 1.1));
      for (const y of [0.4, 0.74]) { block(m, "bogieLight", x0, x1, y, y + 0.035, ...z); block(m, "stepYellow", x0, x1, y - 0.002, y + 0.037, ...side(s, 1.38, 1.4)); }
    }
  });
  m.scope("sand pipes", () => { for (const s of [-1, 1]) { const x = xc + out * (hb + 0.72); m.rod("bogieLight", [x, 0.6, s * 0.76], [x - out * 0.1, 0.13, s * 0.74], 0.025, 6); } });
}

function middle(m: MeshBuilder): void {
  // the frame's keel, tanks across it and the boxes along both sides
  block(m, "underframe", -1.7, 1.7, 0.55, FOOT + 0.01, -0.79, 0.79);
  for (const e of [-1, 1]) block(m, "underframe", ...pair(e, 6.65, BODY - 0.6), 0.6, FOOT + 0.01, -0.9, 0.9);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right boxes" : "left boxes", () => {
      const at = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      block(m, "bogieLight", ...at(-0.42, 0.62), 0.42, FOOT, ...side(s, 0.95, 1.38));
      block(m, "bogie", ...at(-0.45, 0.65), 0.87, 0.9, ...side(s, 0.96, 1.4));
      for (const [a, b] of [[1.14, 1.66], [-1.74, -1.2]] as const) {
        block(m, "bogieLight", ...at(a, b), 0.62, 0.83, ...side(s, 0.8, 1.36));
        block(m, "bogie", ...at(a - 0.02, b + 0.02), 0.83, 0.86, ...side(s, 0.8, 1.38));
        for (const x of at(a + 0.08, b - 0.08)) block(m, "underframe", x - 0.02, x + 0.02, 0.86, FOOT + 0.005, ...side(s, 1.2, 1.26));
      }
    });
  m.scope("reservoirs", () => { for (const z of [-0.62, 0.62]) { const q = ngon(10, 0.19, 0, z, 0.42); m.sweep("bogie", "x", q, -1.15, q, 1.15); } });
}

export function cd130Under(m: MeshBuilder, p: Cd130Under): void {
  for (const e of [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => { beam(m, e, p); m.scope("plough", () => plough(m, e, p)); });
  m.scope("middle", () => middle(m));
}
export function cd130Bogies(m: MeshBuilder, p: Cd130Under): void {
  for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e * PIVOT, p)));
}
