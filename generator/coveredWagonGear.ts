// The running gear and the underframe fittings of the covered freight wagons
// (coveredWagon.ts): the two-axle wagon's suspension with its axle guards, leaf springs and
// double link hangers, the Taes's plate-frame bogie with leaf springs, the sole bars, the
// truss, the brake gear and what hangs at the headstocks. Every part is a closed solid.
//
// A side is laid out in u, along the side as seen from outside it, left to right (x = s * u on
// side s), as in openWagonKit.ts. Metres, +X forward, +Y up. See docs/models/wagons.md.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { WAGON_WHEEL_R } from "./wagonParts.ts";
import { bentRod, buffers, drawGear, order, patch, sideBlock, sidePoly, y25Wheelset } from "./openWagonKit.ts";

/** What the gear is painted with; the body adds its paint. */
export const COVERED_GEAR_PALETTE: Record<string, MaterialSpec> = {
  guard: { color: "#453b38", roughness: 0.85 },
  guardEdge: { color: "#544844", roughness: 0.8 },
  axleBox: { color: "#4a4746", roughness: 0.7 },
  leaf: { color: "#3f3734", roughness: 0.75 },
  link: { color: "#6b655f", metallic: 0.25, roughness: 0.55 },
  shoeRust: { color: "#7a5238", roughness: 0.9 },
  cast: { color: "#55504c", roughness: 0.8 },
  sole: { color: "#332c2a", roughness: 0.85 },
  solesEdge: { color: "#463c38", roughness: 0.8 },
  brakeRed: { color: "#6e3530", roughness: 0.75 },
  signal: { color: "#c8262a", roughness: 0.5 },
  yellow: { color: "#e3b21c", roughness: 0.55 },
  signWhite: { color: "#e6e6e2", roughness: 0.6 },
};

/** The axle's height: the 24-sided wheel stands on a flat. */
export const AXLE_Y = WAGON_WHEEL_R * Math.cos(Math.PI / 24);

/** A rod on side s through (u, y, |z|) points. */
export function sideRod(m: MeshBuilder, mat: string, s: number, pts: ReadonlyArray<readonly [number, number, number]>, r: number, n = 5): void {
  bentRod(m, mat, pts.map(([u, y, z]): Vec3 => [s * u, y, s * z]), r, n);
}

/** A leaf spring over the axle box at model x: `n` leaves from half length `a` down to a third, its top at `y` in the middle, and the buckle. */
function leafSpring(m: MeshBuilder, x: number, s: number, a: number, n: number, y: number, z0: number, z1: number): void {
  const t = Math.min(0.03, 0.147 / n);
  for (let k = 0; k < n; k++) {
    const l = a * (1 - (0.72 * k) / (n - 1));
    const rise = 0.035 * (l / a) ** 2, top = y - k * t;
    const line: Ring = [[x - l, top + rise], [x, top], [x + l, top + rise]];
    // each leaf a hair narrower than the one over it, so their edges read one by one
    plate(m, "leaf", line, line.map(([p, q]): [number, number] => [p, q - t + 0.004]), ...side(s, z0 + k * 0.001, z1 - k * 0.002));
  }
  m.scope("buckle", () => block(m, "guard", x - 0.055, x + 0.055, y - n * t - 0.012, y + 0.03, ...side(s, z0 - 0.008, z1 + 0.012)));
}

/** One link of a hanger between two pins: the forged loop as a plate with rounded ends, the dark of its eye on it. */
function hangerLink(m: MeshBuilder, s: number, a: readonly [number, number], b: readonly [number, number], z: number): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [dx, dy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const P = (p: readonly [number, number], n: number, t: number): [number, number] => [p[0] - dy * n + dx * t, p[1] + dx * n + dy * t];
  const [z0, z1] = side(s, z - 0.02, z + 0.02);
  const q: Ring = [P(a, -0.05, -0.01), P(a, -0.025, -0.05), P(a, 0.025, -0.05), P(a, 0.05, -0.01), P(b, 0.05, 0.01), P(b, 0.025, 0.05), P(b, -0.025, 0.05), P(b, -0.05, 0.01)];
  m.sweep("link", "z", q, z0, q, z1);
  const e = [P(a, -0.018, 0.02), P(a, 0.018, 0.02), P(b, 0.018, -0.02), P(b, -0.018, -0.02)].map(([x, y]): Vec3 => [x, y, s * (z + 0.023)]);
  m.facets("underDark", [e[0]!, e[1]!, e[2]!, e[0]!, e[2]!, e[3]!], [0, 0, s]);
}

/**
 * One axle of a two-axle wagon at model x, measured at 545 px/m on photo-gbgkks-praha-vrsovice-2018-05.jpg
 * (wheel 920 mm): the two halves of the axle guard narrowing from 1.14 m under the sole bar to
 * 0.58 m at the keeper 0.2 m over the rail, the roller bearing box between them, the 1.22 m leaf
 * spring, its ends hung by double links from the triangular brackets 0.9 m from the axle, and a brake
 * shoe with its cast hanger on either side of each wheel.
 */
export function linkAxle(m: MeshBuilder, x: number): void {
  m.scope("wheelset", () => y25Wheelset(m, x, WAGON_WHEEL_R));
  m.axleAt(x, AXLE_Y);
  for (const s of [-1, 1]) {
    const poly = (mat: string, q: Ring, a: number, b: number) => {
      const r = q.map(([u, y]): [number, number] => [x + u, y]);
      const z = side(s, a, b);
      m.sweep(mat, "z", r, z[0], r, z[1]);
    };
    m.scope("axle guard", () => {
      for (const g of [-1, 1]) {
        poly("guard", [[g * 0.165, 0.962], [g * 0.57, 0.962], [g * 0.29, 0.2], [g * 0.165, 0.2]], 0.985, 1.005);
        poly("guardEdge", [[g * 0.16, 0.838], [g * 0.19, 0.838], [g * 0.19, 0.234], [g * 0.16, 0.234]], 0.97, 1.014);
        for (const b of [0.2, 0.262]) m.rod("link", [x + g * b, 0.217, s * 1.03], [x + g * b, 0.217, s * 1.046], 0.013, 5);
      }
      block(m, "guard", x - 0.165, x + 0.165, 0.84, 0.962, ...side(s, 0.987, 1.003));
      block(m, "guardEdge", x - 0.29, x + 0.29, 0.196, 0.236, ...side(s, 0.978, 1.034));
    });
    m.scope("axle box", () => {
      poly("axleBox", [[-0.195, 0.33], [0.195, 0.33], [0.195, 0.58], [0.12, 0.64], [-0.12, 0.64], [-0.195, 0.58]], 0.84, 1.065);
      poly("axleBox", ngon(12, 0.148, 0, 0, AXLE_Y), 1.06, 1.13);
      poly("axleBox", ngon(8, 0.11, Math.PI / 8, 0, AXLE_Y), 1.125, 1.16);
      // the white rim under the spring's buckle
      block(m, "signWhite", x - 0.08, x + 0.08, 0.637, 0.652, ...side(s, 1.01, 1.105));
    });
    m.scope("leaf spring", () => leafSpring(m, x, s, 0.61, 5, 0.805, 1.015, 1.1));
    m.scope("hangers", () => {
      for (const g of [-1, 1]) {
        poly("guard", [[g * 0.71, 0.962], [g * 1.06, 0.962], [g * 0.89, 0.53], [g * 0.77, 0.53]], 1.0, 1.02);
        hangerLink(m, s, [x + g * 0.655, 0.85], [x + g * 0.735, 0.715], 1.062);
        hangerLink(m, s, [x + g * 0.75, 0.69], [x + g * 0.828, 0.57], 1.062);
      }
    });
    m.scope("brake shoes", () => {
      for (const g of [-1, 1]) {
        poly("shoeRust", [[g * 0.468, 0.28], [g * 0.53, 0.28], [g * 0.545, 0.46], [g * 0.53, 0.63], [g * 0.468, 0.63]], 0.68, 0.79);
        poly("cast", [[g * 0.525, 0.31], [g * 0.58, 0.31], [g * 0.67, 0.45], [g * 0.66, 0.53], [g * 0.58, 0.64], [g * 0.515, 0.64]], 0.695, 0.775);
        // the hanger up to the frame
        m.rod("guard", [x + g * 0.61, 0.52, s * 0.735], [x + g * 0.6, 1.0, s * 0.735], 0.018, 4);
      }
    });
  }
  m.scope("brake beams", () => {
    for (const g of [-1, 1]) block(m, "sole", x + g * 0.62 - 0.03, x + g * 0.62 + 0.03, 0.42, 0.5, -0.7, 0.7);
  });
}

/** The axle distance of the Taes's bogie, painted "2,00" on its side frame. */
export const PLATE_BOGIE_WB = 2.0;

/**
 * The Taes's bogie at model x `xc`, measured on the fitted photo-csd-has-zaz-taes1.jpg and
 * photo-taes-praha-vrsovice-2018.jpg: a flat plate frame 3.44 m long, 0.81 m over the rail between the
 * axles with a round hole 0.28 m across in its middle and a slot either side, drawn down round each axle
 * box to 0.22 m, a leaf spring over every box hung by links, and round bearing covers.
 */
export function plateBogie(m: MeshBuilder, xc: number): void {
  const half = PLATE_BOGIE_WB / 2;
  m.bogie(() => {
    for (const dx of [-half, half]) m.scope("wheelset", () => y25Wheelset(m, xc + dx, WAGON_WHEEL_R));
    for (const s of [-1, 1]) {
      const poly = (mat: string, q: Ring, a: number, b: number) => {
        const r = q.map(([u, y]): [number, number] => [xc + u, y]);
        const z = side(s, a, b);
        m.sweep(mat, "z", r, z[0], r, z[1]);
      };
      const disc = (mat: string, q: Ring, z: number) => {
        const pts: Vec3[] = [];
        for (let i = 1; i + 1 < q.length; i++) for (const k of [0, i, i + 1]) pts.push([xc + q[k]![0], q[k]![1], s * z]);
        m.facets(mat, pts, [0, 0, s]);
      };
      m.scope("side frame", () => {
        poly("guard", [[-0.45, 0.35], [0.45, 0.35], [0.45, 0.81], [-0.45, 0.81]], 0.99, 1.015);
        for (const g of [-1, 1]) {
          poly("guard", [[g * 0.45, 0.35], [g * 0.64, 0.225], [g * 1.34, 0.225], [g * 1.45, 0.45], [g * 1.45, 0.58], [g * 1.38, 0.655], [g * 0.45, 0.655]], 0.99, 1.015);
          poly("guard", [[g * 1.44, 0.48], [g * 1.72, 0.55], [g * 1.72, 0.64], [g * 1.44, 0.6]], 0.992, 1.013);
          // the flange along the frame's foot, and round the guard
          poly("guardEdge", [[g * 0.64, 0.205], [g * 1.34, 0.205], [g * 1.34, 0.23], [g * 0.64, 0.23]], 0.975, 1.04);
          poly("guardEdge", [[g * 0.45, 0.33], [g * 0.64, 0.205], [g * 0.64, 0.23], [g * 0.45, 0.355]], 0.975, 1.038);
          poly("guardEdge", [[g * 1.34, 0.205], [g * 1.455, 0.44], [g * 1.435, 0.45], [g * 1.325, 0.23]], 0.977, 1.038);
          // the slot between the axle box and the middle
          disc("sole", [[g * 0.5, 0.42], [g * 0.6, 0.41], [g * 0.66, 0.5], [g * 0.655, 0.63], [g * 0.54, 0.63]], 1.018);
        }
        poly("guardEdge", [[-0.45, 0.33], [0.45, 0.33], [0.45, 0.355], [-0.45, 0.355]], 0.975, 1.039);
        poly("guardEdge", [[-0.45, 0.79], [0.45, 0.79], [0.45, 0.814], [-0.45, 0.814]], 0.975, 1.039);
        disc("sole", ngon(14, 0.14, 0, 0, 0.6), 1.018);
      });
      for (const dx of [-half, half]) {
        const at = (q: Ring): Ring => q.map(([u, y]): [number, number] => [u + dx, y]);
        m.scope("axle box", () => {
          poly("guard", at([[-0.19, 0.3], [0.19, 0.3], [0.19, 0.6], [-0.19, 0.6]]), 0.84, 1.08);
          poly("axleBox", at(ngon(12, 0.145, 0, 0, AXLE_Y)), 1.075, 1.15);
          poly("axleBox", at(ngon(6, 0.1, 0, 0, AXLE_Y)), 1.145, 1.185);
        });
        m.scope("leaf spring", () => leafSpring(m, xc + dx, s, 0.56, 3, 0.765, 1.02, 1.1));
        m.scope("hangers", () => {
          for (const g of [-1, 1]) {
            m.rod("link", [xc + dx + g * 0.575, 0.8, s * 1.06], [xc + dx + g * 0.64, 0.62, s * 1.06], 0.032, 4);
          }
        });
        m.scope("brake shoes", () => {
          for (const g of [-1, 1]) {
            poly("shoeRust", at([[g * 0.475, 0.3], [g * 0.535, 0.3], [g * 0.55, 0.6], [g * 0.485, 0.6]]), 0.68, 0.79);
            if (g === Math.sign(dx)) poly("cast", at([[g * 0.535, 0.32], [g * 0.6, 0.36], [g * 0.65, 0.48], [g * 0.6, 0.64], [g * 0.54, 0.64]]), 0.695, 0.775);
          }
        });
      }
      m.scope("side bearer", () => block(m, "guard", xc - 0.14, xc + 0.14, 0.7, 0.95, ...side(s, 0.7, 0.88)));
    }
    m.scope("bolster", () => {
      block(m, "guard", xc - 0.26, xc + 0.26, 0.5, 0.74, -0.992, 0.992);
      m.prism("guard", ngon(8, 0.17, 0, xc, 0), 0.72, 0.95);
      for (const g of [-1, 1]) {
        block(m, "guard", xc + g * 1.68 - 0.03, xc + g * 1.68 + 0.03, 0.555, 0.635, -0.995, 0.995);
        for (const dx of [g * half]) block(m, "sole", xc + dx + g * 0.6 - 0.03, xc + dx + g * 0.6 + 0.03, 0.42, 0.49, -0.7, 0.7);
      }
    });
  });
}

/** The frame under the floor: two I-section sole bars from y0 to y1, the cross bearers at `cross`, and the centre sill. */
export function underframe(m: MeshBuilder, half: number, y0: number, y1: number, cross: readonly number[], ribs = true): void {
  for (const s of [-1, 1])
    m.scope("sole bar", () => {
      block(m, "sole", -half, half, y0 + 0.01, y1 - 0.01, ...side(s, 0.925, 0.945));
      block(m, "solesEdge", -half, half, y0, y0 + 0.018, ...side(s, 0.87, 1.023));
      block(m, "solesEdge", -half, half, y1 - 0.018, y1, ...side(s, 0.87, 1.023));
      if (ribs) for (const x of cross) block(m, "solesEdge", x - 0.008, x + 0.008, y0 + 0.015, y1 - 0.015, ...side(s, 0.94, 1.01));
    });
  m.scope("cross bearers", () => {
    for (const x of cross) block(m, "sole", x - 0.05, x + 0.05, y0 + 0.03, y1 - 0.02, -0.93, 0.93);
    block(m, "sole", -half, half, y0 + 0.05, y1 - 0.03, -0.14, 0.14);
  });
}

/** What a headstock carries: its casing paint, the ends of its buffers and where its fittings stand. */
export interface EndGear {
  /** The buffer heads' |x|, and the headstock's face. */
  head: number;
  beam: number;
  /** The headstock's half width, its foot and its head. */
  half: number;
  y0: number;
  y1: number;
  /** The materials of the headstock, the buffer casings and the steps. */
  beamMat: string;
  casing: string;
  step: string;
  /** The sides its corner steps hang on, and their treads' paint. */
  steps: readonly number[];
  tread: string;
  /** The treads are gratings, not plates. */
  grated?: boolean;
}

/** The headstock of end e with its buffers, screw coupling and hoses, the shunter's grips under the buffers and the corner steps. */
export function endGear(m: MeshBuilder, e: number, g: EndGear): void {
  m.scope("headstock", () => block(m, g.beamMat, ...order(e * (g.beam - 0.09), e * g.beam), g.y0, g.y1, -g.half, g.half));
  m.scope("buffers", () => buffers(m, e, g.head, g.beam, 1.05, g.casing));
  drawGear(m, e, g.head, g.beam, 1.05);
  m.scope("shunter grips", () => {
    for (const s of [-1, 1]) {
      const P = (x: number, y: number, z: number): Vec3 => [e * x, y, s * z];
      bentRod(m, g.step, [P(g.beam - 0.03, 0.84, 0.66), P(g.beam + 0.16, 0.72, 0.66), P(g.beam + 0.16, 0.72, 1.06), P(g.beam - 0.03, 0.84, 1.06)], 0.013, 4);
    }
  });
  m.scope("corner steps", () => {
    for (const s of g.steps) {
      const f = (q: Ring): Ring => q.map(([x, y]): [number, number] => [e * x, y]);
      // the strap down from the headstock, leaning out to the grated tread
      const strap = f([[g.beam - 0.03, g.y0 + 0.14], [g.beam + 0.035, g.y0 + 0.14], [g.beam + 0.085, 0.46], [g.beam + 0.03, 0.46]]);
      const z = side(s, 1.17, 1.27);
      m.sweep(g.step, "z", strap, z[0], strap, z[1]);
      if (!g.grated) {
        block(m, g.tread, ...order(e * (g.beam + 0.02), e * (g.beam + 0.28)), 0.44, 0.475, ...side(s, 1.04, 1.4));
        continue;
      }
      const rim = ([a, b, c, d]: readonly [number, number, number, number]) => block(m, g.tread, ...order(e * (g.beam + a), e * (g.beam + b)), 0.44, 0.475, ...side(s, c, d));
      for (const r of [[0.02, 0.05, 1.04, 1.4], [0.25, 0.28, 1.04, 1.4], [0.05, 0.25, 1.04, 1.07], [0.05, 0.25, 1.37, 1.4]] as const) rim(r);
      for (let k = 1; k < 5; k++) block(m, g.step, ...order(e * (g.beam + 0.045), e * (g.beam + 0.255)), 0.448, 0.468, ...side(s, 1.064 + k * 0.062, 1.072 + k * 0.062));
      for (let k = 1; k < 3; k++) block(m, g.step, ...order(e * (g.beam + 0.046 + k * 0.067), e * (g.beam + 0.054 + k * 0.067)), 0.45, 0.466, ...side(s, 1.065, 1.375));
    }
  });
}

/** The brake equipment under the middle: the air reservoir, the distributor, the brake cylinder and the rods out to the axles at +-x. */
export function brakeGear(m: MeshBuilder, x: number, y: number): void {
  m.scope("brake equipment", () => {
    const tank = ngon(12, 0.2, 0, -0.46, y), end = ngon(12, 0.13, 0, -0.46, y);
    m.sweep("sole", "x", tank, 0.75, tank, 1.75, false);
    m.sweep("sole", "x", end, 0.69, tank, 0.75);
    m.sweep("sole", "x", tank, 1.75, end, 1.81);
    const cyl = ngon(10, 0.17, 0, 0.42, y);
    m.sweep("sole", "x", cyl, -0.95, cyl, -0.45);
    m.rod("link", [-0.45, y, 0.42], [-0.1, y, 0.42], 0.03, 6);
    // the distributor
    block(m, "brakeRed", 0.28, 0.56, y - 0.2, y + 0.1, 0.5, 0.76);
    m.rod("brakeRed", [0.56, y - 0.02, 0.62], [0.66, y - 0.02, 0.62], 0.1, 8);
    block(m, "brakeRed", 0.34, 0.5, y - 0.28, y - 0.2, 0.55, 0.7);
    // the levers and the pull rods, and the pipe along
    block(m, "solesEdge", -0.12, -0.06, y - 0.06, y + 0.02, -0.5, 0.6);
    for (const g of [-1, 1]) m.rod("solesEdge", [g * 0.1 - 0.09, y - 0.03, g * -0.3], [g * x, y - 0.12, g * -0.05], 0.02, 5);
    m.rod("solesEdge", [-x, y + 0.13, 0.7], [x, y + 0.13, 0.7], 0.02, 5);
  });
}

/** The brake change-over plates on side s: white plates in red frames with a coloured lever each. */
export function brakePlates(m: MeshBuilder, s: number, z: number, y: number, plates: ReadonlyArray<readonly [number, string]>): void {
  m.scope("brake plates", () => {
    for (const [u, lever] of plates) {
      sideBlock(m, "signal", s, u - 0.11, u + 0.11, y - 0.075, y + 0.075, z - 0.012, z);
      patch(m, "signWhite", s, z, u - 0.095, u + 0.095, y - 0.06, y + 0.06);
      sideRod(m, lever, s, [[u, y, z + 0.005], [u, y, z + 0.035], [u + (lever === "yellow" ? 0.1 : -0.015), y + (lever === "yellow" ? 0.07 : -0.15), z + 0.04]], 0.016, 4);
      sideBlock(m, "sole", s, u - 0.02, u + 0.02, y + 0.07, 1.0, z - 0.03, z - 0.01);
    }
  });
}

/** The truss under a sole bar: a flat chord at its foot between the queen posts and a stay up to the sole at each end. */
export function truss(m: MeshBuilder, s: number, post: number, reach: number, y0: number, y1: number, a: number, b: number): void {
  m.scope("truss", () => {
    const d = 0.095;
    sidePoly(m, "solesEdge", s, [[-post, y0], [post, y0], [post, y0 + d], [-post, y0 + d]], a, b - a);
    for (const g of [-1, 1]) {
      sidePoly(m, "solesEdge", s, [[g * post, y0], [g * (post + 0.02), y0], [g * reach, y1 - 0.02], [g * reach, y1], [g * (reach - 0.13), y1], [g * post, y0 + d]], a, b - a);
      sideBlock(m, "sole", s, g * 1.38 - 0.05, g * 1.38 + 0.05, y0 + 0.03, y1 + 0.01, a - 0.03, a + 0.005);
    }
  });
}
