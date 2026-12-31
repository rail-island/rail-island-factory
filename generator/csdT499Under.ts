// What the CSD T 499.0 "Kyklop" (csdT499.ts) stands on, measured with its body on the
// photographs (assets/csd-t499/SOURCES.md): plate-framed bogies edged in white, the
// tanks and the air drum between them, the buffer beams and ploughs, the cab ladders.

import { MeshBuilder, ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { along, block, coil, extrude, side } from "./dieselParts.ts";
import { BEAM, FRAME_Y0, can } from "./csdT499Body.ts";

/** Published: 10.0 m between the pivots, 2.6 m wheelbase, 1.0 m wheels, 17.84 m over the buffers. */
export const PIVOT = 5.0;
const AXLE = 1.3, WHEEL_R = 0.5, HEADS = 8.92;

export function t499Under(m: MeshBuilder): void {
  m.scope("bogies", () => {
    m.scope("rear bogie", () => m.bogie(() => bogie(m, -PIVOT)));
    m.scope("front bogie", () => m.bogie(() => bogie(m, PIVOT)));
  });
  m.scope("underframe", () => tanks(m));
}

/** The side plate's upper and lower edges, x from the pivot: a deep middle, shoulders over the axle boxes. */
const PLATE_X = [-1.94, -1.7, -1.33, -0.62, 0.62, 1.33, 1.7, 1.94];
const PLATE_LOW = [0.78, 0.69, 0.67, 0.36, 0.36, 0.67, 0.69, 0.78];
const PLATE_TOP = 0.9;

/** A plate on side s between an upper and a lower edge of equal length, z0 to z1 from the middle. */
function sheet(m: MeshBuilder, mat: string, up: Ring, low: Ring, s: number, z0: number, z1: number): void {
  const n = up.length, outer: Vec3[] = [], inner: Vec3[] = [], over: Vec3[] = [], under: Vec3[] = [];
  const at = (p: readonly number[], z: number): Vec3 => [p[0]!, p[1]!, s * z];
  for (let i = 1; i < n; i++) {
    const a = up[i - 1]!, b = up[i]!, c = low[i]!, d = low[i - 1]!;
    outer.push(at(a, z1), at(b, z1), at(c, z1), at(a, z1), at(c, z1), at(d, z1));
    inner.push(at(a, z0), at(b, z0), at(c, z0), at(a, z0), at(c, z0), at(d, z0));
    over.push(at(a, z0), at(b, z0), at(b, z1), at(a, z0), at(b, z1), at(a, z1));
    under.push(at(d, z0), at(c, z0), at(c, z1), at(d, z0), at(c, z1), at(d, z1));
  }
  m.facets(mat, outer, [0, 0, s]);
  m.facets(mat, inner, [0, 0, -s]);
  m.facets(mat, over, [0, 1, 0]);
  m.facets(mat, under, [0, -1, 0]);
  for (const i of [0, n - 1]) {
    const a = up[i]!, b = low[i]!;
    m.facets(mat, [at(a, z0), at(a, z1), at(b, z1), at(a, z0), at(b, z1), at(b, z0)], [i === 0 ? up[0]![0] - up[1]![0] : up[n - 1]![0] - up[n - 2]![0], 0, 0]);
  }
}
/** A round boss on side s: its wall and its outer face. */
function boss(m: MeshBuilder, mat: string, x: number, y: number, r: number, n: number, s: number, z0: number, z1: number): void {
  const ring = ngon(n, r, Math.PI / n, x, y), pts: Vec3[] = [];
  m.sweep(mat, "z", ring, s * z0, ring, s * z1, false);
  for (let i = 1; i + 1 < n; i++) pts.push([ring[0]![0], ring[0]![1], s * z1], [ring[i]![0], ring[i]![1], s * z1], [ring[i + 1]![0], ring[i + 1]![1], s * z1]);
  m.facets(mat, pts, [0, 0, s]);
}

function bogie(m: MeshBuilder, xc: number): void {
  const N = 20, ay = WHEEL_R * Math.cos(Math.PI / N);
  for (const dx of [-AXLE, AXLE])
    m.scope("wheelset", () => {
      const x = xc + dx;
      const axle = ngon(8, 0.085, 0, x, ay);
      m.sweep("wheel", "z", axle, -0.9, axle, 0.9);
      for (const s of [-1, 1]) {
        extrude(m, "steel", "z", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        boss(m, "wheel", x, ay, WHEEL_R * 0.84, 14, s, 0.79, 0.82);
      }
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const top = PLATE_X.map((x): [number, number] => [xc + x, PLATE_TOP]);
      const low = PLATE_X.map((x, i): [number, number] => [xc + x, PLATE_LOW[i]!]);
      m.scope("side plate", () => sheet(m, "gearGrey", top, low, s, 1.1, 1.2));
      m.scope("white edge", () => {
        const pts: Vec3[] = [], z = s * 1.204, w = 0.032;
        for (let i = 1; i < PLATE_X.length; i++) {
          const x0 = xc + PLATE_X[i - 1]!, x1 = xc + PLATE_X[i]!, y0 = PLATE_LOW[i - 1]!, y1 = PLATE_LOW[i]!;
          pts.push([x0, y0, z], [x1, y1, z], [x1, y1 + w, z], [x0, y0, z], [x1, y1 + w, z], [x0, y0 + w, z]);
        }
        for (const e of [-1, 1]) {
          const x0 = xc + e * 1.94, x1 = xc + e * 1.908;
          pts.push([x0, 0.78 + w, z], [x1, 0.78 + w, z], [x1, PLATE_TOP, z], [x0, 0.78 + w, z], [x1, PLATE_TOP, z], [x0, PLATE_TOP, z]);
        }
        m.facets("white", pts, [0, 0, s]);
      });
      // bolted pads along the plate
      for (const dx of [-0.72, 0.72]) m.scope("pad", () => boss(m, "gearShade", xc + dx, 0.53, 0.085, 9, s, 1.19, 1.225));
      // the box girder behind the plate
      block(m, "gearShade", xc - 1.6, xc + 1.6, 0.7, 0.88, ...side(s, 0.88, 1.1));
    }
    for (const dx of [-0.32, 0.32]) block(m, "gearShade", xc + dx - 0.12, xc + dx + 0.12, 0.6, 0.86, -0.88, 0.88);
    for (const dx of [-1.9, 1.9]) block(m, "gearShade", xc + dx - 0.05, xc + dx + 0.05, 0.68, 0.84, -1.1, 1.1);
  });
  m.scope("axle boxes", () => {
    for (const s of [-1, 1])
      for (const e of [-1, 1]) {
        const x = xc + e * AXLE;
        // a swinging arm from its pivot under the deep middle past the box to the spring's seat
        const up: Ring = [[x - e * 0.78, 0.5], [x - e * 0.28, 0.64], [x + e * 0.2, 0.66], [x + e * 0.3, 0.44], [x + e * 0.62, 0.42]];
        const low: Ring = [[x - e * 0.78, 0.34], [x - e * 0.28, 0.3], [x + e * 0.2, 0.28], [x + e * 0.3, 0.32], [x + e * 0.62, 0.33]];
        m.scope("arm", () => sheet(m, "gearShade", up, low, s, 0.86, 1.09));
        m.scope("box", () => boss(m, "gearGrey", x, ay, 0.17, 11, s, 0.9, 1.16));
        m.scope("cover", () => boss(m, "gearDark", x, ay, 0.1, 9, s, 1.15, 1.19));
        m.scope("spring", () => coil(m, "spring", x + e * 0.45, s * 0.98, 0.42, 0.74, 0.115, 2, 7));
        m.scope("end damper", () => m.rod("gearGrey", [x + e * 0.72, 0.36, s * 1.02], [x + e * 0.72, 0.86, s * 1.02], 0.04, 7));
      }
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      for (const dx of [-0.5, 0.5]) coil(m, "spring", xc + dx, s * 1.0, 0.86, FRAME_Y0 + 0.01, 0.13, 1, 6);
      // the upright damper toward the middle of the engine, its bracket on the plate
      const x = xc - Math.sign(xc) * 0.4;
      m.scope("damper", () => {
        m.rod("gearGrey", [x, 0.6, s * 1.29], [x, FRAME_Y0, s * 1.29], 0.055, 8);
        m.rod("gearShade", [x, 0.52, s * 1.29], [x, 0.62, s * 1.29], 0.035, 6);
        block(m, "gearShade", x - 0.09, x + 0.09, 0.5, 0.56, ...side(s, 1.19, 1.34));
        block(m, "gearShade", x + 0.1, x + 0.34, 0.86, 1.0, ...side(s, 1.15, 1.32));
      });
    }
  });
  m.scope("traction motors", () => {
    for (const e of [-1, 1]) {
      const motor = ngon(10, 0.27, 0, xc + e * (AXLE - 0.52), ay + 0.03);
      m.sweep("wheel", "z", motor, -0.55, motor, 0.55);
    }
  });
}

/** An eight-sided tank across the engine: widest at its middle, z by height at x. */
const tankRing = (w: number, y0: number, y1: number): Ring => {
  const mid = y0 + (y1 - y0) * 0.42;
  return [[-w + 0.3, y0], [w - 0.3, y0], [w, mid], [w, mid + 0.06], [w - 0.13, y1], [-w + 0.13, y1], [-w, mid + 0.06], [-w, mid]];
};

function tanks(m: MeshBuilder): void {
  // the longitudinal beams over the bogies, dark behind the springs
  m.scope("sole bars", () => { for (const e of [-1, 1]) for (const s of [-1, 1]) block(m, "frameBlack", ...along(e, 3.05, 7.28), 0.92, FRAME_Y0 + 0.02, ...side(s, 0.83, 0.87)); });
  m.scope("fuel tank", () => {
    // the long tank beside the -X bogie, its inner end drawn in
    m.sweep("gearGrey", "x", tankRing(1.4, 0.24, 0.97), -2.55, tankRing(1.4, 0.24, 0.97), -0.22);
    m.sweep("gearDark", "x", tankRing(1.4, 0.24, 0.97), -0.22, tankRing(1.2, 0.34, 0.86), 0.06);
    for (const s of [-1, 1]) {
      block(m, "gearShade", -1.3, -1.12, 0.94, FRAME_Y0 + 0.01, ...side(s, 1.16, 1.34));
      for (const x of [-2.05, -0.75]) m.scope("cock", () => extrude(m, "gearShade", "z", ngon(8, 0.06, 0, x, 0.36), side(s, 1.1, 1.27)));
    }
    for (const x of [-2.2, -0.6]) block(m, "frameBlack", x - 0.05, x + 0.05, 0.9, FRAME_Y0 + 0.02, -1.1, 1.1);
  });
  // the air drum lies across the engine, its domed ends showing between the tanks
  m.scope("air drum", () => {
    const X = 0.46, Y = 0.62;
    m.sweep("gearGrey", "z", ngon(14, 0.38, 0, X, Y), -1.2, ngon(14, 0.38, 0, X, Y), 1.2, false);
    for (const s of [-1, 1]) {
      m.sweep("gearGrey", "z", ngon(14, 0.38, 0, X, Y), s * 1.2, ngon(14, 0.28, 0, X, Y), s * 1.33, false);
      m.sweep("gearGrey", "z", ngon(14, 0.28, 0, X, Y), s * 1.33, ngon(14, 0.1, 0, X, Y), s * 1.39);
      extrude(m, "louvre", "z", ngon(6, 0.03, 0, X, Y), side(s, 1.38, 1.4));
    }
    block(m, "frameBlack", X - 0.06, X + 0.06, 0.94, FRAME_Y0 + 0.02, -1.1, 1.1);
  });
  m.scope("equipment box", () => {
    m.sweep("gearGrey", "x", tankRing(1.4, 0.32, 0.97), 0.86, tankRing(1.4, 0.32, 0.97), 2.32);
    m.sweep("gearDark", "x", tankRing(1.4, 0.32, 0.97), 2.32, tankRing(1.18, 0.42, 0.84), 2.72);
    for (const s of [-1, 1]) for (const x of [1.0, 1.5, 2.0]) block(m, "gearShade", x, x + 0.12, 0.955, 0.985, ...side(s, 1.17, 1.29));
    for (const x of [1.05, 2.1]) block(m, "frameBlack", x - 0.05, x + 0.05, 0.9, FRAME_Y0 + 0.02, -1.1, 1.1);
  });
  for (const e of [-1, 1])
    m.scope("cab ladders", () => {
      for (const s of [-1, 1]) {
        for (const l of [6.67, 7.2]) block(m, "frameEdge", ...along(e, l - 0.018, l + 0.018), 0.42, FRAME_Y0 + 0.02, ...side(s, 1.42, 1.46));
        for (const y of [0.45, 0.76]) block(m, "frameEdge", ...along(e, 6.68, 7.19), y, y + 0.035, ...side(s, 1.36, 1.465));
      }
    });
}

/** The buffer beam's fittings and the plough of end e. */
export function t499LowerEnd(m: MeshBuilder, e: number): void {
  const Y = 1.05;
  for (const z of [-0.875, 0.875])
    m.scope(z * e < 0 ? "left buffer" : "right buffer", () => {
      const pipe = (r: number, n: number): Ring => ngon(n, r, Math.PI / n, z, Y);
      can(m, "black", pipe(0.17, 10), e * (BEAM - 0.02), e * (BEAM + 0.05));
      can(m, "black", pipe(0.135, 12), e * (BEAM + 0.04), e * (HEADS - 0.17));
      can(m, "frameEdge", pipe(0.105, 10), e * (HEADS - 0.18), e * (HEADS - 0.04));
      const head = (w: number, h: number, c: number): Ring => [[z - w + c, Y - h], [z + w - c, Y - h], [z + w, Y - h + c], [z + w, Y + h - c], [z + w - c, Y + h], [z - w + c, Y + h], [z - w, Y + h - c], [z - w, Y - h + c]];
      // large oblong heads with a white edge
      m.scope("head", () => {
        m.sweep("white", "x", head(0.265, 0.175, 0.055), e * (HEADS - 0.05), head(0.265, 0.175, 0.055), e * (HEADS - 0.006));
        can(m, "black", head(0.232, 0.142, 0.045), e * (HEADS - 0.03), e * HEADS);
      });
    });
  m.scope("coupling", () => {
    block(m, "black", ...along(e, BEAM - 0.02, BEAM + 0.09), Y - 0.17, Y + 0.17, -0.2, 0.2);
    block(m, "black", ...along(e, BEAM + 0.08, BEAM + 0.3), Y - 0.055, Y + 0.055, -0.045, 0.045);
    block(m, "frameEdge", ...along(e, BEAM + 0.28, BEAM + 0.4), Y - 0.02, Y + 0.12, -0.04, 0.04);
    // the screw coupling hanging from the hook
    for (const z of [-0.075, 0.075]) m.rod("frameEdge", [e * (BEAM + 0.25), Y, z], [e * (BEAM + 0.17), 0.58, z], 0.022, 6);
    m.rod("black", [e * (BEAM + 0.17), 0.58, -0.1], [e * (BEAM + 0.17), 0.58, 0.1], 0.035, 6);
    m.rod("frameEdge", [e * (BEAM + 0.17), 0.6, 0], [e * (BEAM + 0.13), 0.42, 0], 0.03, 6);
  });
  m.scope("hoses", () => {
    const hose = (z: number, reach: number, foot: number, cock: string): void => {
      const p: Vec3[] = [[e * (BEAM + 0.02), 1.12, z], [e * (BEAM + reach), 0.95, z], [e * (BEAM + reach), foot + 0.1, z * 0.96], [e * (BEAM + 0.08), foot, z * 0.93]];
      for (let i = 1; i < p.length; i++) m.rod("rubber", p[i - 1]!, p[i]!, 0.028, 4);
      m.rod(cock, [e * (BEAM - 0.01), 1.13, z], [e * (BEAM + 0.09), 1.2, z], 0.03, 5);
      m.rod(cock, [e * (BEAM + 0.08), foot, z * 0.93], [e * (BEAM + 0.02), foot + 0.02, z * 0.9], 0.036, 5);
    };
    for (const s of [-1, 1]) {
      hose(s * 0.42, 0.26, 0.5, "plate");
      hose(s * 0.54, 0.24, 0.44, "yellow");
    }
    const z = e * -1.24;
    const long: Vec3[] = [[e * (BEAM + 0.02), 1.28, z], [e * (BEAM + 0.05), 0.75, z], [e * (BEAM + 0.05), 0.42, z * 0.98], [e * (BEAM + 0.04), 0.34, z * 0.9], [e * (BEAM - 0.05), 0.45, z * 0.84]];
    for (let i = 1; i < long.length; i++) m.rod("rubber", long[i - 1]!, long[i]!, 0.025, 4);
  });
  m.scope("beam fittings", () => {
    m.rod("frameEdge", [e * (BEAM + 0.01), 1.53, -1.3], [e * (BEAM + 0.01), 1.53, -0.45], 0.012, 5);
    m.rod("frameEdge", [e * (BEAM + 0.01), 1.53, 0.45], [e * (BEAM + 0.01), 1.53, 1.3], 0.012, 5);
    block(m, "plate", ...along(e, BEAM - 0.01, BEAM + 0.01), 1.36, 1.5, e * -1.27 - 0.03, e * -1.27 + 0.03);
  });
  m.scope("plough", () => plough(m, e));
}

/** The plough's plan from the engine's right corner to the middle, [|x|, |z|, foot]: bowed forward, cut up at its sides. */
const PLOUGH: ReadonlyArray<readonly [number, number, number]> = [[7.75, 1.47, 0.44], [7.8, 1.42, 0.44], [8.07, 1.12, 0.18], [8.33, 0, 0.18]];

function plough(m: MeshBuilder, e: number): void {
  const T = 0.82, W = 0.045;
  const pts = [...PLOUGH, ...PLOUGH.slice(0, -1).map((p) => [p[0], -p[1], p[2]] as const).reverse()];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!;
    const at = (p: readonly [number, number, number], y: number, d: number): Vec3 => {
      // the facet's outward normal in plan
      const nx = Math.abs(a[1] - b[1]), nz = (b[0] - a[0]) * Math.sign(a[1] - b[1]), l = Math.hypot(nx, nz);
      return [e * (p[0] + (d * nx) / l), y, p[1] + (d * nz) / l];
    };
    const out = at(a, 0, 1), o0 = at(a, 0, 0);
    const n: Vec3 = [out[0] - o0[0], 0, out[2] - o0[2]];
    m.scope("sheet", () => m.slab("black", [at(a, a[2], 0), at(b, b[2], 0), at(b, T, 0), at(a, T, 0)], [-0.03 * n[0], 0, -0.03 * n[2]]));
    const edge = [at(a, a[2], 0.006), at(b, b[2], 0.006), at(b, b[2] + W, 0.006), at(a, a[2] + W, 0.006)];
    m.scope("white edge", () => m.facets("white", [edge[0]!, edge[1]!, edge[2]!, edge[0]!, edge[2]!, edge[3]!], n));
  }
  // the edge turned up at the sides
  for (const s of [-1, 1])
    m.scope("white edge", () => block(m, "white", ...along(e, 7.735, 7.75), 0.44, 0.79, ...side(s, 1.45, 1.495)));
}
