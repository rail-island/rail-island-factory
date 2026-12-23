// The cab end of the CD 460 motor car (emu460.ts), read from photographs (assets/cd-460/SOURCES.md):
// the lamp box standing ahead of the face over the full width, two upright windscreens level with the
// cab side windows in flat, tapering cab sides, the roof's brow with its headlamp dome and round
// vents, rectangular buffers, the screw coupling and the two-piece plough.
//
// The camera of 460 075 (3840 px) solved from 77 points - lamps, windscreens, doors, windows and
// wheels - with the bogie pivots 17.20 m apart and the car 24.50 m long, as lettered on it; 5 px rms
// (2 cm); checked on 460 071, 003, 079 and a side view. Metres, d behind the buffer faces, lat from
// the centre line (viewer's right positive), y over the rail:
//   lamp box d 0.56, lat +-1.17, y 1.22..1.70, its cheeks to y 0.80; upper face d 0.81 at y 1.70, 0.72 at 3.09
//   cab sides from lat 1.06 at the face to the body's 1.41 at d 1.93, just ahead of the cab door
//   windscreens lat 0.045..0.985, y 2.34..3.02; cab side window d 0.90..1.84, the same heights
//   lamps r 0.125 at lat 0.745 (white) and 1.01 (red), y 1.49; grille lat +-0.565, y 1.34..1.64
//   hatch lat +-0.585, y to 2.02; headlamp r 0.19, y 3.655, in a dome of r 0.285; vents r 0.125, lat 0.93, y 3.27
//   buffer plates lat 0.58..1.17, y 0.87..1.21; plough y 0.18..0.80, its edge below y 0.37

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { emblem } from "./cd163.ts";
import { EndFrame } from "./mdmotCab.ts";
import { strokeText } from "./strokeFont.ts";

type P2 = [number, number];
type P3 = [number, number, number];

/** The buffer faces' |x|, half the body's width, its foot and eave, and how far behind the buffers the cab meets the body. */
export const TIP_460 = 12.25, HALF_460 = 1.41, FOOT_460 = 0.95, EAVE_460 = 3.09, CAB_JOIN_460 = 1.93;
/** The lamp box: its front, half width, foot and top. */
export const BOX_460 = { d: 0.56, half: 1.17, y0: 1.22, y1: 1.7 };
/** The roof's half width by height, eave to crown. */
export const ROOF_460: P2[] = [[EAVE_460, HALF_460], [3.25, 1.395], [3.42, 1.33], [3.58, 1.205], [3.72, 1.02], [3.84, 0.76], [3.94, 0.42], [4.0, 0.0]];

/** The upper face's depth at height y. */
export const faceD = (y: number): number => 0.81 - ((y - BOX_460.y1) / (EAVE_460 - BOX_460.y1)) * 0.09;
const TAPER = (HALF_460 - 1.06) / (CAB_JOIN_460 - 0.81);
/** The cab side's half width at depth d. */
export const cabLat = (d: number): number => HALF_460 - TAPER * (CAB_JOIN_460 - d);

/** The paint as the cab needs it. */
export interface CabPaint {
  /** The cab's bands, bottom first, over the lamp box's top to the eave. */
  bands: ReadonlyArray<readonly [number, number, string]>;
  box: string;
  /** The box's cheeks below this height in another paint (the retro set's dark sill). */
  sill?: readonly [number, string];
  hatch: string;
  brow: string;
  plough: string;
  edge: string;
  stripes: boolean;
  step: string;
  rod: string;
  /** The front number's ink; the emblem's, on the hatch or beside the number. */
  ink: string;
  emblemMat: string;
  emblemOnHatch: boolean;
  twinLamp: boolean;
}

const roundBox = (l0: number, l1: number, y0: number, y1: number, r: number, n = 2): Ring => {
  const c: Array<[number, number, number]> = [[l1 - r, y0 + r, -Math.PI / 2], [l1 - r, y1 - r, 0], [l0 + r, y1 - r, Math.PI / 2], [l0 + r, y0 + r, Math.PI]];
  return c.flatMap(([x, y, a]) => Array.from({ length: n + 1 }, (_, k): [number, number] => [x + r * Math.cos(a + (k / n) * (Math.PI / 2)), y + r * Math.sin(a + (k / n) * (Math.PI / 2))]));
};
const disc = (n: number, r: number, lat: number, y: number): Ring => ngon(n, r, Math.PI / n, lat, y);

/** A convex outline cut to the side of a line where a*u + b*v <= c. */
function cut(poly: P2[], a: number, b: number, c: number): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!;
    const [fp, fq] = [a * p[0] + b * p[1] - c, a * q[0] + b * q[1] - c];
    if (fp <= 1e-9) out.push(p);
    if ((fp < -1e-9 && fq > 1e-9) || (fp > 1e-9 && fq < -1e-9)) out.push([p[0] + (fp / (fp - fq)) * (q[0] - p[0]), p[1] + (fp / (fp - fq)) * (q[1] - p[1])]);
  }
  return out;
}

/** A flat convex face from its outline, facing along `n`. */
function face(m: MeshBuilder, mat: string, pts: Vec3[], n: Vec3): void {
  const tris: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) tris.push(pts[0]!, pts[i]!, pts[i + 1]!);
  m.facets(mat, tris, n);
}

/** Drawing on the cab's planes: the upper face and the two cab sides, `out` metres off them. */
class Planes extends EndFrame {
  constructor(m: MeshBuilder) { super(m, 1, TIP_460); }
  front(lat: number, y: number, out = 0): P3 { return this.p(faceD(y) - out, y, lat); }
  side(k: number, d: number, y: number, out = 0): P3 { return this.p(d - out * TAPER, y, k * (cabLat(d) + out)); }
  onFront(mat: string, ring: Ring, out: number): void { face(this.m, mat, ring.map(([l, y]) => this.front(l, y, out)), [1, 0, 0]); }
  onSide(mat: string, k: number, ring: Ring, out: number): void { face(this.m, mat, ring.map(([d, y]) => this.side(k, d, y, out)), [0.3, 0, -k]); }
}

/** The painted shell above the lamp box: face, cab sides, brow and the roof's facets with the dome. */
export function cabShell460(m: MeshBuilder, p: CabPaint): void {
  const f = new Planes(m);
  const y0 = BOX_460.y1 - 0.03;
  for (const [a, b, mat] of p.bands) {
    const [lo, hi] = [Math.max(a, y0), Math.min(b, EAVE_460)];
    if (hi - lo < 1e-6) continue;
    m.scope(`${mat} band`, () => {
      const [l0, l1] = [cabLat(faceD(lo)), cabLat(faceD(hi))];
      f.onFront(mat, [[-l0, lo], [l0, lo], [l1, hi], [-l1, hi]], 0);
      for (const k of [-1, 1]) f.onSide(mat, k, [[faceD(lo), lo], [CAB_JOIN_460, lo], [CAB_JOIN_460, hi], [faceD(hi), hi]], 0);
    });
  }
  m.scope("brow", () => {
    // the upright fascia with the dome's front, a centimetre ahead of the face
    const D = 0.7, L = cabLat(D) + 0.012, R = 0.285, Y = 3.655;
    const arch: P2[] = Array.from({ length: 13 }, (_, i): P2 => { const a = -0.12 + ((Math.PI + 0.24) * i) / 12; return [R * Math.cos(a), Y + R * Math.sin(a)]; });
    const outline: P2[] = [[-L, EAVE_460 - 0.015], [L, EAVE_460 - 0.015], [L, 3.42], ...arch, [-L, 3.42]];
    const fan: Vec3[] = [];
    outline.forEach((q, i) => { const r = outline[(i + 1) % outline.length]!; fan.push(f.p(D, 3.4, 0), f.p(D, q[1], q[0]), f.p(D, r[1], r[0])); });
    m.facets(p.brow, fan, [1, 0, 0]);
    // the dome runs back into the roof
    const B = 1.9;
    for (let i = 0; i + 1 < arch.length; i++) {
      const [u, v] = [arch[i]!, arch[i + 1]!];
      const back = (q: P2): P3 => f.p(B, 3.79 + (q[1] - Y) * 0.7, q[0] * 0.7);
      const a = ((i + 0.5) / 12) * Math.PI;
      m.facets("roof", [f.p(D, u[1], u[0]), f.p(D, v[1], v[0]), back(v), f.p(D, u[1], u[0]), back(v), back(u)], [0.15, Math.sin(a), -Math.cos(a)]);
    }
    for (const k of [-1, 1]) {
      const F = (lat: number, y: number): P3 => f.p(D, y, k * lat);
      const S = ROOF_460.map(([y, h]): P3 => f.p(CAB_JOIN_460, y, k * h));
      const C = F(L, 3.42), E = F(L, EAVE_460 - 0.015), J = f.p(CAB_JOIN_460, EAVE_460 - 0.015, k * HALF_460);
      const n: Vec3 = [0.3, 0.3, -k];
      // the side facet fans from the brow's corner to the body's arch; its top edge is the crease
      m.facets("roof", [E, J, S[0]!, E, S[0]!, C], n);
      for (let i = 0; i < 5; i++) m.facets("roof", [C, S[i]!, S[i + 1]!], [0.4, 1, -k]);
      // the top facets from the fascia's edge
      const A = arch[0]!, mid = (L + A[0]) / 2;
      const edge: P3[] = [C, F(mid, (3.42 + A[1]) / 2), F(A[0], A[1]), F(0, 3.68)];
      m.facets("roof", [edge[0]!, S[5]!, edge[1]!, edge[1]!, S[5]!, S[6]!, edge[1]!, S[6]!, edge[2]!, edge[2]!, S[6]!, S[7]!, edge[2]!, S[7]!, edge[3]!], [0.4, 1, 0]);
      // the underside of the brow's small overhang
      m.facets(p.brow, [E, J, f.p(faceD(EAVE_460), EAVE_460 - 0.015, 0), E, f.p(faceD(EAVE_460), EAVE_460 - 0.015, 0), f.p(D, EAVE_460 - 0.015, 0)], [0, -1, 0]);
    }
  });
}

/** The lamp box: its front, top ledge and cheeks sweeping up to the body's foot, and the beam in the recess below. */
export function lampBox460(m: MeshBuilder, p: CabPaint): void {
  const f = new EndFrame(m, 1, TIP_460);
  const { d, half, y0, y1 } = BOX_460;
  const slope = (HALF_460 - half) / (CAB_JOIN_460 - d);
  const lat = (dd: number) => half + (dd - d) * slope;
  m.scope(`${p.box} band`, () => {
    f.box(p.box, d, d + 0.04, y0, y1 - 0.03, -half, half);
    // the ledge, its lip a little proud of the front
    const ledge: P2[] = [[d - 0.03, half + 0.025], [CAB_JOIN_460 - 0.004, HALF_460 - 0.004]];
    m.slab(p.box, [f.p(ledge[0]![0], y1, -ledge[0]![1]), f.p(ledge[0]![0], y1, ledge[0]![1]), f.p(ledge[1]![0], y1, ledge[1]![1]), f.p(ledge[1]![0], y1, -ledge[1]![1])], [0, -0.032, 0]);
    // the floor of the box over the buffers
    f.box(p.box, d + 0.04, 0.96, y0, y0 + 0.02, -half, half);
    for (const k of [-1, 1]) {
      const cheek: P2[] = [[d + 0.003, y1 - 0.035], [d + 0.003, 0.72], [0.95, 0.7], [1.3, 0.705], [1.52, 0.75], [1.72, 0.84], [CAB_JOIN_460, FOOT_460], [CAB_JOIN_460, y1 - 0.035]];
      m.slab(p.box, cheek.map(([dd, y]) => f.p(dd, y, k * lat(dd))), [0, 0, k * 0.035]);
      if (p.sill) {
        const [top, mat] = p.sill;
        const low = cut(cheek, 0, 1, top);
        face(m, mat, low.map(([dd, y]) => f.p(dd - 0.001, y, k * (lat(dd) + 0.004))), [0.2, 0, -k]);
      }
    }
  });
}

/** The cab's windows and fittings, above and on the lamp box. */
export function cabFittings460(m: MeshBuilder, p: CabPaint, number: string): void {
  const f = new Planes(m);
  const D = BOX_460.d;
  m.scope("windscreen", () => {
    for (const k of [-1, 1]) {
      const [a, b] = k < 0 ? [-0.985, -0.045] : [0.045, 0.985];
      m.scope(`pane ${k < 0 ? 1 : 2}`, () => {
        m.scope("rubber", () => f.onFront("rubber", roundBox(a, b, 2.34, 3.02, 0.085), 0.004));
        m.scope("glass", () => f.onFront("cabGlass", roundBox(a + 0.032, b - 0.032, 2.372, 2.988, 0.06), 0.008));
      });
    }
  });
  m.scope("side windows", () => {
    // its front edge leans with the face
    const ring = (g: number): Ring => {
      const r = roundBox(0.9 + g, 1.84 - g, 2.35 + g, 3.02 - g, 0.085 - g);
      return r.map(([d, y]): P2 => [d - (d < 1.37 ? ((y - 2.35) / 0.67) * 0.045 : 0), y]);
    };
    for (const k of [-1, 1]) {
      f.onSide("rubber", k, ring(0), 0.004);
      f.onSide("cabGlass", k, ring(0.032), 0.008);
    }
  });
  m.scope("handrail bar", () => {
    f.box("handrail", 0.655, 0.675, 3.045, 3.07, -1.0, 1.0);
    for (const k of [-1, 1]) f.box(p.step, 0.652, 0.678, 3.043, 3.072, k < 0 ? -1.0 : 0.86, k < 0 ? -0.86 : 1.0);
  });
  m.scope("wipers", () => {
    for (const [a, b] of [[-0.5, -0.14], [0.5, 0.84]] as const) {
      f.rod("rubber", [0.695, 3.05, a], [0.725, 2.62, b - 0.06], 0.012, 4);
      f.rod("rubber", [0.72, 2.84, a + 0.12], [0.74, 2.42, b], 0.011, 4);
    }
  });
  m.scope("mirrors", () => {
    for (const k of [-1, 1]) {
      const S = (d: number, y: number, out: number): P3 => [d, y, k * (cabLat(d) + out)];
      f.pipe("handrail", [S(1.4, 3.06, 0), S(1.32, 3.03, 0.12), S(1.32, 2.42, 0.12), S(1.45, 2.31, 0)], 0.013, 4);
      f.box("rubber", 1.23, 1.4, 2.56, 2.84, k * (cabLat(1.32) + 0.125) - 0.035, k * (cabLat(1.32) + 0.125) + 0.035);
    }
  });
  m.scope("hatch", () => {
    f.box(p.hatch, D - 0.004, 0.83, 1.66, 2.0, -0.585, 0.585);
    f.box(p.hatch, D - 0.02, 0.81, 2.0, 2.022, -0.6, 0.6);
    // the flap's seams and its handle, and the joint round the raised part
    for (const k of [-1, 1]) f.box("seamGrey", D - 0.007, D, 1.7, 1.998, k * 0.572 - 0.006, k * 0.572 + 0.006);
    f.box("seamGrey", D - 0.012, D, 1.991, 1.999, -0.566, 0.566);
    const a = -0.29, b = 0.31;
    for (const l of [a, b]) f.box("seam", D - 0.008, D, 1.7, 1.985, l - 0.006, l + 0.006);
    f.box("seam", D - 0.008, D, 1.689, 1.704, a - 0.006, b + 0.006);
    f.box(p.hatch, D - 0.03, D, 1.712, 1.73, -0.05, 0.05);
  });
  m.scope("lower grille", () => {
    f.box("grilleGap", D - 0.006, D + 0.01, 1.335, 1.645, -0.57, 0.57);
    for (let i = 0; i < 8; i++) f.box(p.box, D - 0.024, D, 1.342 + i * 0.038, 1.368 + i * 0.038, -0.565, 0.565);
  });
  m.scope("lamps", () => {
    for (const k of [-1, 1])
      m.scope(k < 0 ? "right" : "left", () => {
        for (const [name, lat, lens] of [["tail", 1.01, "lampTail"], ["head", 0.745, "lampWhite"]] as const)
          m.scope(name, () => {
            m.scope("bezel", () => f.bar("rubber", D - 0.045, D + 0.01, disc(14, 0.112, k * lat, 1.49), disc(14, 0.125, k * lat, 1.49)));
            m.scope("lens", () => f.bar(lens, D - 0.056, D - 0.04, disc(12, 0.086, k * lat, 1.49)));
          });
      });
  });
  m.scope("steps", () => {
    for (const k of [-1, 1]) {
      f.box(p.step, D - 0.15, D + 0.005, 1.235, 1.262, k * 0.87 - 0.26, k * 0.87 + 0.26);
      for (const l of [-0.2, 0.2]) f.gusset(p.box, [[D + 0.004, 1.3], [D + 0.004, 1.2611], [D - 0.11, 1.2611]], k * 0.87 + l - 0.01, k * 0.87 + l + 0.01);
    }
  });
  m.scope("marker rods", () => {
    for (const k of [-1, 1]) {
      const l = k * 1.14;
      f.rod(p.rod, [0.565, 1.69, l], [0.565, 2.02, l], 0.016, 6);
      f.rod(p.step, [0.565, 2.02, l], [0.565, 2.17, l], 0.016, 6);
      f.box(p.step, 0.505, 0.6, 1.655, 1.725, k * 1.165 - 0.04, k * 1.165 + 0.04);
    }
  });
  m.scope("top lamp", () => {
    const Y = 3.655;
    m.scope("bezel", () => f.bar("rubber", 0.655, 0.71, disc(20, 0.2, 0, Y), disc(20, 0.222, 0, Y)));
    m.scope("lens", () => f.bar(p.twinLamp ? "lampDish" : "lampTop", 0.645, 0.66, disc(18, 0.183, 0, Y)));
    if (!p.twinLamp) m.scope("bulb", () => f.bar("lampWhite", 0.638, 0.65, disc(10, 0.06, 0, Y)));
    if (p.twinLamp) m.scope("twin lamps", () => { for (const k of [-1, 1]) f.bar("lampWhite", 0.636, 0.65, disc(10, 0.074, k * 0.086, Y)); });
  });
  m.scope("vents", () => {
    for (const k of [-1, 1]) {
      f.bar(p.brow, 0.675, 0.71, disc(14, 0.13, k * 0.925, 3.265));
      f.bar("mesh", 0.669, 0.68, disc(12, 0.108, k * 0.925, 3.265));
    }
  });
  m.scope("horn and antennas", () => {
    for (const [d, l, h] of [[1.52, -0.42, 0.42], [1.42, 0.28, 0.34]] as const) {
      f.rod("antenna", [d, 3.72, l], [d, 3.72 + h * 0.4 + 0.14, l], 0.05, 6);
      f.rod("antenna", [d, 3.8, l], [d, 3.95 + h, l], 0.026, 6);
    }
  });
  const flat = (mat: string, tris: P2[], d: (y: number) => number) => m.facets(mat, tris.map(([l, y]) => f.p(d(y), y, l)), [1, 0, 0]);
  m.scope("front number", () => flat(p.ink, strokeText(number, -1.0, 2.165, 0.105, 0.055, 0.018, false, 0.02), (y) => faceD(y) - 0.005));
  m.scope("front emblem", () => {
    if (p.emblemOnHatch) flat(p.emblemMat, emblem(-0.13, 1.76, 0.18, false), () => D - 0.012);
    else flat(p.emblemMat, emblem(-0.09, 2.135, 0.16, false), (y) => faceD(y) - 0.005);
  });
}

/** Rectangular buffers with their inner upper corners cut, on round stocks in the recess. */
export function buffers460(m: MeshBuilder): void {
  const f = new EndFrame(m, 1, TIP_460);
  for (const k of [-1, 1]) m.scope(k < 0 ? "right" : "left", () => {
    const r = (a: Ring): Ring => (k < 0 ? a.map(([l, y]): P2 => [-l, y]).reverse() : a);
    const plate: Ring = [[0.6, 0.875], [1.15, 0.87], [1.17, 0.89], [1.17, 1.19], [1.15, 1.21], [0.71, 1.21], [0.58, 1.06], [0.58, 0.895]];
    const small = plate.map(([l, y]): P2 => [0.875 + (l - 0.875) * 0.9, 1.04 + (y - 1.04) * 0.9]);
    m.scope("head", () => f.bar("bufferPlate", 0, 0.05, r(plate), r(small)));
    m.scope("stock", () => {
      f.bar("bufferPlate", 0.05, 0.42, disc(10, 0.1, k * 0.9, 1.04));
      f.bar("underframe", 0.42, 0.96, disc(10, 0.135, k * 0.9, 1.04));
    });
  });
}

/** The recess behind the buffers, the hook and screw coupling and the brake hoses. */
export function drawgear460(m: MeshBuilder): void {
  const f = new EndFrame(m, 1, TIP_460);
  const S = "couplingSteel";
  m.scope("beam", () => {
    f.box("underframe", 0.96, 1.05, 0.62, 1.24, -1.16, 1.16);
    f.box("beamGrey", 0.88, 0.955, 1.0, 1.17, -0.42, 0.42);
    for (const k of [-1, 1]) f.box("beamGrey", 0.86, 0.95, 0.82, 1.18, k * 0.3 - 0.02, k * 0.3 + 0.02);
  });
  m.scope("coupling", () => {
    f.box(S, 0.36, 0.95, 1.004, 1.09, -0.04, 0.04);
    f.gusset(S, [[0.24, 1.01], [0.24, 1.14], [0.31, 1.15], [0.38, 1.09], [0.38, 1.0]], -0.032, 0.032);
    for (const l of [-0.06, 0.06]) f.rod(S, [0.33, 1.05, l], [0.44, 0.76, l], 0.021, 5);
    f.rod(S, [0.44, 0.76, -0.12], [0.44, 0.76, 0.12], 0.034, 6);
    f.rod(S, [0.44, 0.76, 0], [0.47, 0.56, 0], 0.03, 6);
    f.box(S, 0.44, 0.49, 0.42, 0.57, -0.06, 0.06);
    f.rod(S, [0.45, 0.66, 0], [0.45, 0.6, 0.26], 0.014, 4);
  });
  m.scope("hoses", () => {
    for (const k of [-1, 1]) for (const [l, cock] of [[0.36, "yellow"], [0.5, "cockRed"]] as const) {
      f.box(cock, 0.76, 0.957, 1.122, 1.176, k * l - 0.03, k * l + 0.03);
      f.pipe("rubber", [[0.79, 1.14, k * l], [0.66, 1.1, k * l], [0.56, 0.9, k * (l + 0.02)], [0.56, 0.68, k * (l + 0.05)], [0.68, 0.5, k * (l + 0.06)]], 0.027, 4);
      f.box(cock, 0.66, 0.74, 0.43, 0.5, k * (l + 0.06) - 0.025, k * (l + 0.06) + 0.025);
    }
  });
}

/** The plough in two raked halves about a dark centre plate, with its edge, tabs, hose openings, struts and loops. */
export function plough460(m: MeshBuilder, p: CabPaint): void {
  const f = new EndFrame(m, 1, TIP_460);
  const at = (y: number) => 0.84 - ((0.8 - y) / 0.62) * 0.12;
  const sheet = (mat: string, ring: P2[], t: number, out = 0) => m.slab(mat, ring.map(([l, y]) => f.p(at(y) - out, y, l)), [-t, 0, 0]);
  const flip = (k: number, r: P2[]): P2[] => r.map(([l, y]): P2 => [k * l, y]);
  m.scope("centre plate", () => sheet("ploughDark", [[-0.215, 0.79], [0.215, 0.79], [0.225, 0.2], [-0.225, 0.2]], 0.02, -0.01));
  for (const k of [-1, 1]) {
    const upper: P2[] = [[0.24, 0.8], [1.1, 0.8], [1.13, 0.372], [0.24, 0.372]];
    const lower: P2[] = [[0.24, 0.37], [1.13, 0.37], [0.74, 0.18], [0.24, 0.18]];
    m.scope("blade", () => sheet(p.plough, flip(k, upper), 0.03));
    m.scope("edge", () => sheet(p.edge, flip(k, lower), 0.032));
    if (p.stripes)
      m.scope("stripes", () => {
        // red bars rising outward over both sheets
        for (let c = -0.62; c < 1.2; c += 0.44)
          for (const ring of [upper, lower]) {
            const bar = cut(cut(ring, 0.9, -1, c + 0.22), -0.9, 1, -c);
            if (bar.length > 2) face(m, "stripeRed", flip(k, bar).map(([l, y]) => f.p(at(y) - 0.005, y, l)), [1, 0, 0]);
          }
      });
    m.scope("openings", () => sheet("ploughDark", flip(k, [[0.38, 0.4], [0.68, 0.4], [0.68, 0.57], [0.38, 0.57]]), 0.006, 0.008));
    m.scope("tabs", () => sheet(p.edge, flip(k, [[0.42, 0.178], [0.68, 0.178], [0.68, 0.12], [0.42, 0.12]]), 0.03, 0.004));
    m.scope("cheek", () => {
      const pts = [f.p(at(0.8), 0.8, k * 1.101), f.p(1.45, 0.8, k * 1.2), f.p(1.28, 0.62, k * 1.18), f.p(0.98, 0.36, k * 1.14), f.p(at(0.372), 0.372, k * 1.131)];
      m.slab(p.plough, pts, [0, 0, k * 0.03]);
    });
    m.scope("strut", () => f.gusset(p.plough, [[0.84, 0.28], [0.84, 0.4], [1.42, 0.8], [1.5, 0.74]], k * 1.17 - 0.03, k * 1.17 + 0.03));
    m.scope("rail guard", () => f.box("underframe", 0.8, 0.86, 0.1, 0.42, k * 0.8 - 0.05, k * 0.8 + 0.05));
    m.scope("loop", () => f.pipe(p.plough, [[0.6, 0.86, k * 1.18], [0.68, 0.6, k * 1.17], [0.68, 0.54, k * 1.08], [0.7, 0.54, k * 0.74], [0.78, 0.66, k * 0.72]], 0.011, 4));
  }
  m.scope("frame", () => {
    f.box("underframe", 0.9, 1.9, 0.7, 0.94, -1.1, 1.1);
    f.box("underframe", 0.95, 1.6, 0.42, 0.7, -0.9, 0.9);
  });
}
