// The HXD3D's (cnHxd3d.ts) lower half: what is fixed to the apron under the cab's red panel - the
// sockets, the angle cocks and hoses, the coupler in its pocket, the shunter's steps - and the
// plough below it; along the engine the three-axle bogies and the boxes between them.
//
// Measured through cameras fitted together to HXD3D 0080, 0631, 0470, 0035, 0073 and 0054
// (assets/cr-hxd3d/SOURCES.md; 1 - 1.7 px, about 5 cm), |x| from the middle: axles 8.396, 6.432 and
// 4.047 (published wheelbase 2.0 + 2.35 m, the longer half inboard); axle boxes' caps 0.6 up;
// steps under the cab door 8.47 - 8.9 at 0.39, 0.69 and 1.0; sockets 1.36 up, cocks 0.9 up at
// z = +-0.93; coupler 0.68 - 1.0 up; plough's foot 0.16; on the right side the transformer's box
// from -0.6 to 1.2, the slant-faced silver boxes at 2.03 - 2.54 and -2.97 - -2.5, each with a deep
// brown box beside it.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { c, rect, sweepZ } from "./czElectricKit.ts";

/** Half the length over the couplers (22.989 m published). */
export const HXD3D_HALF = 22.989 / 2;
/** The bogies' centres (|x|, midway between the outer axles) and the axles off them, outboard first. */
export const HXD3D_PIVOT = 6.22;
export const HXD3D_AXLES: readonly number[] = [2.175, 0.175, -2.175];
export const HXD3D_WHEEL_R = 0.625;
export const HXD3D_COUPLER_Y = 0.85;
/** The skirt's foot along the engine, the apron's crease and the foot of the plates under it. */
export const HXD3D_SKIRT_Y = 1.2, HXD3D_CREASE_Y = 0.76, HXD3D_FOOT_Y = 0.26;
/** The apron's face |x| at the red panel's foot (y 1.56) and at the crease. */
export const HXD3D_APRON: readonly [number, number] = [11.03, 10.86];

export const HXD3D_GEAR_PALETTE: Record<string, MaterialSpec> = {
  gear: c("#3f3b38", 0.8),
  gearDark: c("#262524", 0.85),
  gearLight: c("#544e48", 0.7),
  boxBrown: c("#4d4740", 0.7),
  boxPale: c("#7f8890", 0.5),
  tyre: c("#403c39", 0.55),
  disc: c("#7a746c", 0.6),
  capPale: c("#8f877a", 0.55),
  knuckle: c("#5a544f", 0.7),
  fitting: c("#8d8f8a", 0.55),
  hose: c("#222324", 0.8),
  tube: c("#a9a8a0", 0.45),
  tread: c("#a39a80", 0.6),
  cock: c("#c01f30", 0.5),
  hazard: c("#eab010", 0.55),
  black: c("#1f2123", 0.75),
};

/** Rods from point to point. */
function pipe(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 4): void {
  for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, n);
}
/** The apron's face at height y. */
const apronX = (y: number): number => HXD3D_APRON[1] + ((HXD3D_APRON[0] - HXD3D_APRON[1]) * (y - HXD3D_CREASE_Y)) / (1.56 - HXD3D_CREASE_Y);

// --- under the red panel, drawn at the +x end --------------------------------------------------------

/** The coupler: the shelf over its pocket, the pocket's cheeks, the shank and the knuckle head reaching the coupling plane. */
function coupler(m: MeshBuilder): void {
  const y = HXD3D_COUPLER_Y, X = HXD3D_HALF, B = apronX(1.0) - 0.03;
  m.scope("pocket", () => {
    // the shelf stands out of the apron, its front leaning
    sweepZ(m, "apronDark", [[B, 0.99], [11.12, 0.99], [11.12, 1.07], [11.07, 1.12], [B, 1.12]], [-0.38, 0.38]);
    for (const s of [-1, 1]) sweepZ(m, "gear", [[B - 0.06, 0.62], [11.02, 0.7], [11.09, 0.985], [B - 0.06, 0.985]], side(s, 0.3, 0.37));
    block(m, "black", B - 0.05, B + 0.035, 0.675, 0.98, -0.31, 0.31);
    block(m, "gearDark", B - 0.055, 11.05, 0.625, 0.68, -0.305, 0.305);
  });
  m.scope("head", () => {
    block(m, "knuckle", B, X - 0.36, y - 0.09, y + 0.09, -0.11, 0.11);
    // a chamfered casting with the jaw open to one side and the knuckle in it
    const q: ReadonlyArray<readonly [number, number]> = [[0.4, -0.15], [0.3, -0.22], [0.1, -0.22], [0, -0.13], [0, -0.02], [0.1, 0.02], [0.1, 0.12], [0.3, 0.22], [0.4, 0.15]];
    const r = q.map(([d, z]): [number, number] => [X - d, -z]);
    m.prism("knuckle", r, y - 0.18, y + 0.17);
    m.cap("knuckle", r, y - 0.18, false);
    const k = ngon(8, 0.08, 0, X - 0.09, -0.13);
    m.prism("gearLight", k, y - 0.15, y + 0.15);
    m.cap("gearLight", k, y - 0.15, false);
  });
  // the uncoupling rod: a handle hanging at one corner, along the crease and up to the head
  pipe(m, "tube", [[11.0, 0.5, 1.2], [10.98, 0.74, 1.17], [10.98, 0.72, 0.5], [11.15, 0.55, 0.3], [11.18, 0.57, 0.06], [11.18, 0.7, 0.06]], 0.014);
}

/** The sockets under the red panel, the angle cocks in their guards and the hoses hanging from the apron. */
function sockets(m: MeshBuilder): void {
  m.scope("sockets", () => {
    const y = 1.35, B = apronX(y);
    for (const s of [-1, 1]) {
      m.sweep("fitting", "x", ngon(6, 0.045, 0, s * 1.08, y), B - 0.04, ngon(6, 0.035, 0, s * 1.08, y), B + 0.06);
      // the heating socket: its lid and the bail hanging from it
      const z = s * 0.75;
      block(m, "fitting", B - 0.04, B + 0.07, y - 0.055, y + 0.06, z - 0.065, z + 0.065);
      pipe(m, "fitting", [[B + 0.05, y - 0.05, z - 0.06], [B + 0.04, y - 0.19, z - 0.04], [B + 0.04, y - 0.19, z + 0.04], [B + 0.05, y - 0.05, z + 0.06]], 0.012);
    }
    // the third one, right of the middle only
    block(m, "fitting", B - 0.04, B + 0.06, y - 0.05, y + 0.06, 0.4, 0.53);
    m.rod("tube", [B + 0.05, y, 0.44], [B + 0.07, y - 0.005, 0.24], 0.011, 4);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const z = s * 0.93, y = 0.93, B = apronX(y);
      // the red cap of the main cock in its grey collar, the pale guard hanging round it
      m.sweep("gearDark", "x", ngon(8, 0.14, 0, z, y), B - 0.04, ngon(8, 0.13, 0, z, y), B + 0.05);
      m.sweep("cock", "x", ngon(8, 0.115, 0, z, y), B + 0.05, ngon(8, 0.08, 0, z, y), B + 0.17);
      block(m, "tube", B + 0.17, B + 0.19, y - 0.013, y + 0.013, z - 0.12, z + 0.12);
      pipe(m, "tube", [[B + 0.06, y, z + 0.14], [B + 0.13, y - 0.28, z + 0.13], [B + 0.13, y - 0.28, z - 0.13], [B + 0.06, y, z - 0.14]], 0.011);
      // the brake pipe's cock with its red handle, and the two hoses
      const h = s * 0.62;
      m.rod("gearDark", [B - 0.03, 0.93, h], [B + 0.1, 0.92, h], 0.055, 6);
      m.rod("cock", [B + 0.08, 0.96, h], [B + 0.14, 1.03, h + s * 0.17], 0.017, 4);
      pipe(m, "tube", [[B + 0.09, 0.93, h], [B + 0.17, 0.78, h - s * 0.02]], 0.034, 5);
      pipe(m, "hose", [[B + 0.17, 0.78, h - s * 0.02], [B + 0.22, 0.58, h - s * 0.08], [B + 0.2, 0.36, h - s * 0.05], [B + 0.14, 0.24, h + s * 0.03]], 0.027);
      m.rod("tube", [B + 0.14, 0.24, h + s * 0.03], [B + 0.11, 0.15, h + s * 0.05], 0.034, 5);
      pipe(m, "hose", [[B, 0.8, h - s * 0.14], [B + 0.17, 0.62, h - s * 0.18], [B + 0.13, 0.3, h - s * 0.16]], 0.022);
    });
}

/** The shunter's step at each corner: a boxed riser on the plate and the tread standing out of it. */
function steps(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      block(m, "apronDark", 10.45, 10.86, 0.2, 0.42, ...side(s, 0.99, 1.2));
      block(m, "gearLight", 10.42, 11.06, 0.165, 0.205, ...side(s, 0.93, 1.3));
      // the bracket over it that carries the uncoupling rod
      block(m, "gearDark", 10.6, 11.0, 0.62, 0.8, ...side(s, 1.05, 1.17));
    });
}

/** The plough's face at z (0 - 1.04) and v from its top (0) to its foot (1). */
function ploughAt(z: number, v: number, s: number): Vec3 {
  const back = 0.26 * z * z;
  const top = 0.62 - 0.22 * z * z;
  return [10.74 + 0.2 * v * (0.4 + 0.6 * v) - back, top - (top - 0.15) * v, s * z];
}
/** The grey plate with its yellow stripes: two a side leaning in, the inner pair meeting at the foot. */
function plough(m: MeshBuilder): void {
  // the stripes' edges at the top and at the foot
  const top = [0, 0.15, 0.34, 0.55, 0.73, 1.04], foot = [0, 0.015, 0.2, 0.39, 0.57, 1.04];
  const rows = [0, 0.5, 1];
  m.scope("blade", () => {
    for (const s of [-1, 1])
      for (let i = 1; i < top.length; i++)
        for (let r = 1; r < rows.length; r++) {
          const p = (j: number, v: number): Vec3 => ploughAt(top[j]! + (foot[j]! - top[j]!) * v, v, s);
          const [a, b] = [rows[r - 1]!, rows[r]!];
          const q = [p(i - 1, a), p(i, a), p(i, b), p(i - 1, b)] as const;
          const tris: Vec3[] = [q[0], q[1], q[2], q[0], q[2], q[3]];
          m.facets(i % 2 === 0 ? "hazard" : "apronDark", tris, [1, 0.3, 0]);
          m.facets("gearDark", tris.map(([x, y, z]): Vec3 => [x - 0.03, y, z]), [-1, -0.3, 0]);
        }
  });
  m.scope("rim", () => {
    for (const s of [-1, 1]) {
      const strip = (a: Vec3, b: Vec3, out: Vec3): void => {
        const d: Vec3 = [a[0] - 0.03, a[1], a[2]], e: Vec3 = [b[0] - 0.03, b[1], b[2]];
        m.facets("gear", [a, b, e, a, e, d], out);
      };
      for (let i = 1; i < top.length; i++) {
        strip(ploughAt(top[i - 1]!, 0, s), ploughAt(top[i]!, 0, s), [0, 1, 0]);
        strip(ploughAt(foot[i - 1]!, 1, s), ploughAt(foot[i]!, 1, s), [0, -1, 0]);
      }
      for (let r = 1; r < rows.length; r++) strip(ploughAt(1.04, rows[r - 1]!, s), ploughAt(1.04, rows[r]!, s), [0, 0, s]);
    }
  });
  m.scope("brackets", () => { for (const s of [-1, 1]) block(m, "gearDark", 10.4, 10.66, 0.34, 0.46, ...side(s, 0.5, 0.58)); });
}

export function hxd3dFront(m: MeshBuilder): void {
  m.scope("coupler", () => coupler(m));
  m.scope("sockets and hoses", () => sockets(m));
  m.scope("steps", () => steps(m));
  m.scope("plough", () => plough(m));
}

// --- the bogies ---------------------------------------------------------------------------------------

function wheelset(m: MeshBuilder, x: number): void {
  const n = 16, R = HXD3D_WHEEL_R, ay = R * Math.cos(Math.PI / n);
  const axle = ngon(6, 0.1, 0, x, ay);
  m.sweep("gearDark", "z", axle, -0.67, axle, 0.67, false);
  for (const s of [-1, 1]) {
    sweepZ(m, "tyre", ngon(n, R, -Math.PI / 2 + Math.PI / n, x, ay), side(s, 0.665, 0.8));
    const fan = (mat: string, k: number, r: number, d: number): void => {
      const q = ngon(k, r, 0, x, ay), pts: Vec3[] = [];
      for (let i = 1; i + 1 < q.length; i++) for (const p of [q[0]!, q[i]!, q[i + 1]!]) pts.push([p[0], p[1], s * d]);
      m.facets(mat, pts, [0, 0, s]);
    };
    // the pale brake disc on the wheel's face, its bolts, the dark web inside it
    fan("disc", 16, R * 0.84, 0.803);
    fan("gearDark", 12, R * 0.6, 0.807);
    const bolts: Vec3[] = [];
    for (let i = 0; i < 5; i++) {
      const a = (-150 + (120 * i) / 4) * (Math.PI / 180), h = 0.013;
      const [bx, by] = [x + R * 0.72 * Math.cos(a), ay + R * 0.72 * Math.sin(a)];
      for (const [u, v] of [[-h, -h], [h, -h], [h, h], [-h, -h], [h, h], [-h, h]] as const) bolts.push([bx + u, by + v, s * 0.807]);
    }
    m.facets("black", bolts, [0, 0, s]);
  }
}

/** A plate of the convex (x, y) outline between |z| = z0 and z1 on side s; `x` runs outboard from the pivot. */
type Put = (mat: string, q: Ring, z0: number, z1: number) => void;

function bogieSide(m: MeshBuilder, e: number, s: number): void {
  const X = (d: number): number => e * (HXD3D_PIVOT + d);
  const put: Put = (mat, q, z0, z1) => sweepZ(m, mat, q.map(([d, y]): [number, number] => [X(d), y]), side(s, z0, z1));
  const ay = 0.6;
  m.scope("frame", () => {
    // the box beam over the axle boxes with its flange, dropping deep between the wheels
    put("gear", rect(-2.8, 0.87, 2.8, 1.0), 0.9, 1.2);
    put("gearLight", rect(-2.78, 0.998, 2.78, 1.022), 0.88, 1.235);
    for (const [a, b] of [[-1.76, -0.22], [0.6, 1.76]] as const) {
      put("gear", [[a, 0.872], [a + 0.25, 0.47], [b - 0.25, 0.47], [b, 0.872]], 0.92, 1.17);
      put("gearLight", rect(a + 0.22, 0.44, b - 0.22, 0.475), 0.9, 1.22);
      const w = (a + b) / 2;
      put("gearLight", [[w - 0.24, 0.88], [w - 0.06, 0.48], [w + 0.06, 0.48], [w + 0.24, 0.88]], 1.16, 1.195);
    }
    for (const d of [-2.76, 2.76]) put("gear", [[d - 0.1, 0.872], [d - 0.08, 0.6], [d + 0.08, 0.6], [d + 0.1, 0.872]], 0.92, 1.17);
  });
  for (const [i, d] of HXD3D_AXLES.entries())
    m.scope(`axle box ${i + 1}`, () => {
      const x = X(d);
      // the casting: a round housing with a wing each side carrying a wide spring
      put("gear", [[d - 0.45, 0.6], [d - 0.24, 0.41], [d + 0.24, 0.41], [d + 0.45, 0.6]], 0.86, 1.2);
      sweepZ(m, "gear", ngon(6, 0.21, 0, x, ay), side(s, 0.84, 1.26));
      sweepZ(m, "capPale", ngon(6, 0.12, 0, x, ay), side(s, 1.255, 1.33));
      for (const k of [-0.33, 0.33]) coil(m, "gearLight", X(d + k), s * 1.07, 0.59, 0.88, 0.135, 1, 6);
      // the guide rod to the frame and the damper beside the box
      const g = d < -1 ? 1 : -1;
      m.rod("gearLight", [X(d + g * 0.2), 0.53, s * 1.23], [X(d + g * 0.92), 0.55, s * 1.23], 0.045, 4);
      m.rod("gearLight", [X(d - g * 0.14), 0.66, s * 1.29], [X(d - g * 0.14), 1.16, s * 1.29], 0.04, 4);
    });
  m.scope("pipes and brakes", () => {
    // the cream reservoir ahead of the middle axle and the hoses looping from it
    const r = ngon(6, 0.095, 0, X(0.98), s * 1.37);
    m.prism("capPale", r, 0.86, 1.17);
    m.cap("capPale", r, 0.86, false);
    pipe(m, "tube", [[X(0.92), 0.87, s * 1.36], [X(0.9), 0.66, s * 1.36], [X(1.03), 0.55, s * 1.35], [X(1.3), 0.55, s * 1.3]], 0.018);
    pipe(m, "gearLight", [[X(-1.5), 1.14, s * 1.3], [X(-1.46), 0.72, s * 1.32]], 0.026);
    // the pale conduit along the frame between the inner axles
    m.rod("tube", [X(-1.95), 0.955, s * 1.25], [X(-0.1), 0.955, s * 1.25], 0.014, 4);
    // the sand pipes at the outer and the inner wheel
    for (const [d, g] of [[2.175, 1], [-2.175, -1]] as const) pipe(m, "gearDark", [[X(d + g * 0.76), 0.88, s * 0.98], [X(d + g * 0.74), 0.45, s * 0.86], [X(d + g * 0.64), 0.14, s * 0.76]], 0.028);
  });
  m.scope("steps", () => {
    // under the cab door: three pale treads between a plain post and a bent one
    const [a, b] = [2.23, 2.7];
    put("gear", rect(a - 0.05, 0.37, a, 1.17), 1.36, 1.45);
    for (const q of [[[b, 0.95], [b + 0.05, 0.95], [b + 0.05, 1.17], [b, 1.17]], [[b, 0.95], [b + 0.12, 0.67], [b + 0.18, 0.67], [b + 0.05, 0.95]], [[b, 0.37], [b + 0.06, 0.37], [b + 0.18, 0.67], [b + 0.12, 0.67]]] as Ring[]) put("gear", q, 1.34, 1.45);
    for (const y of [0.37, 0.67, 0.98]) put("tread", rect(a, y, b, y + 0.04), 1.28, 1.47);
  });
}

function bogie(m: MeshBuilder, e: number): void {
  const X = (d: number): number => e * (HXD3D_PIVOT + d);
  m.bogie(() => {
    for (const d of HXD3D_AXLES) m.scope("wheelset", () => wheelset(m, X(d)));
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => bogieSide(m, e, s));
    m.scope("middle", () => {
      // the traction motors and the transoms between the side frames
      const across = (mat: string, d0: number, d1: number, y0: number, y1: number, z: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, -z, z);
      across("gearDark", 0.88, 1.5, 0.26, 0.86, 0.64);
      across("gearDark", -0.5, -1.45, 0.26, 0.86, 0.64);
      across("gear", 2.72, 2.8, 0.66, 0.95, 0.915);
      across("gear", -2.72, -2.8, 0.66, 0.95, 0.915);
    });
  });
}

// --- between the bogies ---------------------------------------------------------------------------------

/** What hangs beside the transformer on side s: as 0035's right side, and 0631's left side agrees with it turned round. */
function equipment(m: MeshBuilder, s: number): void {
  const put: Put = (mat, q, z0, z1) => sweepZ(m, mat, q.map(([x, y]): [number, number] => [s * x, y]), side(s, z0, z1));
  const top = HXD3D_SKIRT_Y + 0.012;
  m.scope("transformer", () => {
    put("boxBrown", rect(-0.62, 0.33, 0.1, 1.1), 0.9, 1.4);
    for (const x of [-0.45, -0.15]) put("gearLight", rect(x, 0.31, x + 0.05, 1.12), 1.39, 1.43);
    put("gearLight", rect(-0.64, 0.7, 0.12, 0.735), 1.38, 1.425);
    put("boxBrown", rect(0.1, 0.31, 1.45, 0.62), 0.9, 1.22);
    for (const x of [0.32, 0.72, 1.12]) put("gearLight", rect(x, 0.25, x + 0.1, 0.8), 1.2, 1.33);
    put("gear", rect(0.1, 0.98, 1.45, top - 0.004), 0.94, 1.25);
  });
  m.scope("pump", () => {
    // the oil pump lying before the cooler, its flanges and the pipes up into the floor
    const y = 0.86, z = s * 1.24;
    const tube = (r: number, x0: number, x1: number, mat: string): void => { const q = ngon(7, r, 0, z, y); m.sweep(mat, "x", q, Math.min(s * x0, s * x1), q, Math.max(s * x0, s * x1)); };
    tube(0.13, 0.35, 1.3, "gear");
    tube(0.18, 0.28, 0.4, "gearLight");
    tube(0.17, 1.24, 1.34, "gearLight");
    pipe(m, "gearLight", [[s * 1.34, 0.86, z], [s * 1.62, 0.84, z], [s * 1.72, 0.62, z], [s * 1.5, 0.46, s * 1.16], [s * 1.2, 0.46, s * 1.1]], 0.07, 5);
  });
  // the silver boxes, an upright front with a slanted lid leaning in over it, and the deep brown boxes beside them
  for (const [n, a, b, u, v] of [["outer box", 2.03, 2.54, 2.55, 3.05], ["inner box", -2.97, -2.46, -2.45, -1.86]] as const)
    m.scope(n, () => {
      const [x0, x1] = [Math.min(s * a, s * b), Math.max(s * a, s * b)];
      const q: Ring = [[s * 0.95, 0.66], [s * 1.38, 0.66], [s * 1.44, 0.72], [s * 1.44, 0.9], [s * 1.24, 1.1], [s * 0.95, 1.1]];
      m.sweep("boxPale", "x", q, x0, q, x1);
      block(m, "gearDark", x0 + 0.06, x1 - 0.06, 1.08, top, ...side(s, 1.0, 1.2));
      put("boxBrown", [[u, 0.7], [v, 0.6], [v, top], [u, top]], 0.95, 1.4);
      // the clamp on the lid
      m.slab("black", [[x0 + 0.13, 0.92, s * 1.424], [x1 - 0.13, 0.92, s * 1.424], [x1 - 0.13, 1.05, s * 1.294], [x0 + 0.13, 1.05, s * 1.294]], [0, -0.02, s * -0.02]);
    });
  // the small cream boxes under the skirt
  for (const x of [1.72, -1.5]) put("capPale", rect(x - 0.12, 0.96, x + 0.12, top), 1.2, 1.4);
}

/** The transformer hanging across the middle, the equipment on both sides and the two bogies. */
export function hxd3dUnderframe(m: MeshBuilder): void {
  m.scope("equipment", () => {
    block(m, "gearDark", -1.85, 1.85, 0.32, HXD3D_SKIRT_Y + 0.01, -0.93, 0.93);
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => equipment(m, s));
  });
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e)); });
}
