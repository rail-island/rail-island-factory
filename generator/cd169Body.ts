// The body of the Skoda 85E prototype 169 001: the shell with its long raked
// nose, the skirt cut up in shallow arches over the bogies, the one-piece
// windscreen in its thin white frame, the cab sides and the clapboard panels.
//
// Measured on the type drawing with dimensions (x = distance from the middle,
// y = height over the rail; assets/cd-169/SOURCES.md) and checked on the
// photographs in assets/cd-169:
// - nose: foremost 8.52 m at y 1.93, back to 8.45 at 1.535, 8.16 at the lower
//   edge (0.93); raked 0.83 m between 1.93 and the eave at 3.55, then the domed
//   cab roof to the crown at 4.05; the cab tapers 0.1 m a side towards the nose;
// - lower edge: 0.93 under the cab (from x 6.0 out), 1.13 over the bogies
//   (3.5 to 4.82), 0.85 between them (inside 2.12);
// - band 1.535 to 1.93 from the nose to the panel joint at 6.14 (on the door
//   side it ends at the door), the white-blue-white stripe between the joints;
// - cab door on the LEFT of each driver only: leaf 6.39 to 6.85, y 1.40 to 3.43;
//   ahead of it a small trapezoid window; on the other side a large one (6.88 to
//   7.71 at the sill, to 7.36 at the head, y 2.62 to 3.32) over the maker's roundel;
// - panels: nine ledges 0.178 m apart from 1.90 to 3.32; roof-edge grilles in
//   four fields between 2.36 and 5.56, and inside 1.87.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Band } from "./cd163.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import {
  kinks, lerpTable, onEnd, rect, roundRect, shell, surfaceDecal, surfacePanel, type Place, type ShellSpec,
} from "./czElectricKit.ts";

/** The joint between the cab and the machine room. */
const SEAM = 6.14;
const Y_ARCH = 1.13;
const Y_SKIRT = 0.93;
const BAND: readonly [number, number] = [1.535, 1.93];

type Table = ReadonlyArray<readonly [number, number]>;
const TIP: Table = [
  [0.93, 8.16], [1.28, 8.3], [1.3, 8.36], [1.535, 8.45], [1.93, 8.52], [3.55, 7.72], [3.56, 7.745], [3.6, 7.735], [3.615, 7.68],
  [3.72, 7.54], [3.84, 7.35], [3.95, 7.05], [4.015, 6.7], [4.05, 6.25],
];
const HW: Table = [
  [0.93, 1.47], [3.55, 1.47], [3.56, 1.49], [3.6, 1.488], [3.615, 1.465], [3.72, 1.42], [3.84, 1.32], [3.95, 1.2], [4.015, 1.1], [4.05, 0.92],
];
const tipX = (y: number): number => lerpTable(TIP, y);
const hw = (y: number): number => lerpTable(HW, y);
/** The nose in plan: a slightly bowed face and a rounded corner, whose last point lies on the cab's tapering side. */
const PLAN: Table = [[0, 0], [0.62, 0.015], [1.14, 0.045], [1.28, 0.14], [1.36, 0.34]];
/** The cab's side, a flat wall drawing in towards the nose: half the width at x beyond the joint. */
const cabHalf = (x: number): number => 1.47 - 0.054 * (x - SEAM);
const endPlan = (y: number): Array<readonly [number, number]> => {
  const back = tipX(y) - SEAM, kb = Math.min(1, back / 1.2);
  const k = (cabHalf(tipX(y) - 0.34 * kb) / 1.36) * (hw(y) / 1.47);
  const out: Array<readonly [number, number]> = PLAN.map(([z, b]) => [z * k, b * kb] as const);
  out.push([hw(y), back] as const);
  return out;
};
const V_BREAKS = kinks(TIP, HW);
const U_BREAKS = [-1.28, -1.14, -0.62, 0, 0.62, 1.14, 1.28];
const SIDE: Band[] = [
  [Y_ARCH, BAND[0], "red"], [BAND[0], 1.65, "stripeWhite"], [1.65, 1.8, "stripeBlue"], [1.8, BAND[1], "stripeWhite"], [BAND[1], 3.55, "red"],
  [3.55, 3.615, "eave"], [3.615, 4.1, "roofRed"],
];
const END: Band[] = [[Y_ARCH, BAND[0], "red"], [BAND[0], BAND[1], "bumper"], [BAND[1], 3.55, "red"], [3.55, 3.615, "eave"], [3.615, 4.1, "roofRed"]];
export const SPEC: ShellSpec = {
  heights: [Y_ARCH, ...V_BREAKS.filter((y) => y > Y_ARCH)], tip: tipX, hw, endPlan, side: SIDE, end: END, corner: "end", roof: "roofRed", bottom: "underframe",
};

/** Half the body's width at |x| = ax, height y, following the cab's taper and the nose's corner. */
function halfAt(ax: number, y: number): number {
  if (ax <= SEAM) return hw(y);
  const plan = endPlan(y), b = tipX(y) - ax;
  for (let i = 1; i < plan.length; i++) {
    const [z0, b0] = plan[i - 1]!, [z1, b1] = plan[i]!;
    if (b <= b1) return b1 === b0 ? z1 : z0 + ((z1 - z0) * (b - b0)) / (b1 - b0);
  }
  return hw(y);
}
/** The point d off side s's wall (+1 right) at x, height y. */
const sideAt = (s: number): Place => (x, y, d) => [x, y, s * (halfAt(Math.abs(x), y) + d)];

// ---------------------------------------------------------------------------
// The shell and its skirt

/** The lower edge between the cabs, |x| to height: up over the bogies, down between them. */
const EDGE: Table = [[2.12, 0.85], [3.5, Y_ARCH], [4.82, Y_ARCH], [6.0, Y_SKIRT], [SEAM, Y_SKIRT]];

function skirt(m: MeshBuilder): void {
  const T = 0.05, z1 = hw(1), z0 = z1 - T;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const outer: Vec3[] = [], inner: Vec3[] = [], under: Vec3[] = [];
      const strip = (xa: number, ya: number, xb: number, yb: number): void => {
        const wall = (out: Vec3[], z: number): void => {
          out.push([xa, ya, z], [xb, yb, z], [xb, Y_ARCH, z], [xa, ya, z], [xb, Y_ARCH, z], [xa, Y_ARCH, z]);
        };
        wall(outer, s * z1);
        wall(inner, s * z0);
        under.push([xa, ya, s * z0], [xb, yb, s * z0], [xb, yb, s * z1], [xa, ya, s * z0], [xb, yb, s * z1], [xa, ya, s * z1]);
      };
      const x0 = EDGE[0]![0], y0 = EDGE[0]![1];
      strip(-x0, y0, x0, y0);
      for (const e of [-1, 1])
        for (let i = 1; i < EDGE.length; i++) {
          const a = EDGE[i - 1]!, b = EDGE[i]!;
          if (a[1] === Y_ARCH && b[1] === Y_ARCH) continue;
          strip(e * a[0], a[1], e * b[0], b[1]);
        }
      m.facets("red", outer, [0, 0, s]);
      m.facets("underframe", inner, [0, 0, -s]);
      m.facets("underframe", under, [0, -1, 0]);
    });
}

/** The cab's lowest part, from the arch's height down to the lower edge, closed below and behind. */
function chin(m: MeshBuilder, e: number): void {
  const ring = (y: number): Ring => {
    const half = endPlan(y);
    const tip = tipX(y);
    const pts: Ring = [];
    for (let i = half.length - 1; i > 0; i--) pts.push([e * (tip - half[i]![1]), -half[i]![0]]);
    for (const [z, b] of half) pts.push([e * (tip - b), z]);
    // counter-clockwise seen from above, whichever end
    return e > 0 ? [...pts].reverse() : pts;
  };
  m.loft("red", ring(Y_SKIRT), Y_SKIRT, ring(Y_ARCH), Y_ARCH, false);
  m.cap("underframe", ring(Y_SKIRT), Y_SKIRT, false);
}

// ---------------------------------------------------------------------------
// The nose

const DIGITS: LetterStyle = { weight: 0.16, width: 0.6, gap: 0.16 };
/** The running number in white block numerals h high, centred at (u, v). */
function plateNumber(m: MeshBuilder, at: Place, n: Vec3, text: string, u: number, v: number, h: number, d: number, flip: boolean): void {
  const w = wordWidth(text, h, DIGITS);
  m.facets("white", letters(text, flip ? u + w / 2 : u - w / 2, v - h / 2, h, flip, DIGITS).map(([a, b]) => at(a, b, d)), n);
}

/** The maker's name in heavy capitals, as convex pieces: v from the base line (0) to the cap height (1), u in cap widths. */
const MAKER: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  // S and its hacek
  [[0, 0], [0.7, 0], [0.82, 0.12], [0.82, 0.26], [0, 0.26]], [[0.54, 0.26], [0.82, 0.26], [0.82, 0.5], [0.72, 0.62], [0.54, 0.62]], [[0, 0.38], [0.54, 0.38], [0.54, 0.62], [0, 0.62]],
  [[0, 0.62], [0.28, 0.62], [0.28, 0.74], [0, 0.74]], [[0, 0.74], [0.82, 0.74], [0.82, 1], [0.14, 1], [0, 0.88]],
  [[0.3, 1.1], [0.52, 1.1], [0.41, 1.22], [0.12, 1.32], [0.12, 1.24]], [[0.52, 1.1], [0.7, 1.24], [0.7, 1.32], [0.41, 1.22]],
  // K
  [[1.0, 0], [1.28, 0], [1.28, 1], [1.0, 1]], [[1.28, 0.36], [1.42, 0.36], [1.84, 1], [1.52, 1], [1.28, 0.62]], [[1.38, 0.52], [1.56, 0], [1.88, 0], [1.6, 0.66]],
  // O
  [[2.0, 0.14], [2.12, 0], [2.28, 0], [2.28, 1], [2.12, 1], [2.0, 0.86]], [[2.54, 0], [2.7, 0], [2.82, 0.14], [2.82, 0.86], [2.7, 1], [2.54, 1]], [[2.28, 0], [2.54, 0], [2.54, 0.25], [2.28, 0.25]], [[2.28, 0.75], [2.54, 0.75], [2.54, 1], [2.28, 1]],
  // D
  [[2.98, 0], [3.26, 0], [3.26, 1], [2.98, 1]], [[3.52, 0], [3.66, 0], [3.8, 0.14], [3.8, 0.86], [3.66, 1], [3.52, 1]], [[3.26, 0], [3.52, 0], [3.52, 0.25], [3.26, 0.25]], [[3.26, 0.75], [3.52, 0.75], [3.52, 1], [3.26, 1]],
  // A, square-shouldered
  [[3.94, 0], [4.22, 0], [4.22, 1], [4.08, 1], [3.94, 0.86]], [[4.48, 0], [4.76, 0], [4.76, 0.86], [4.62, 1], [4.48, 1]], [[4.22, 0.75], [4.48, 0.75], [4.48, 1], [4.22, 1]], [[4.22, 0.28], [4.48, 0.28], [4.48, 0.5], [4.22, 0.5]],
];

const WIN_Y: readonly [number, number] = [2.78, 3.52];

/** Where the lamps' bezels stand on the bowed band. */
const BAND_X = 8.46;
const fan = (q: Ring): Ring => q.slice(2).flatMap((p, i) => [q[0]!, q[i + 1]!, p]);

function nose(m: MeshBuilder, e: number, number: string): void {
  const at = onEnd(SPEC, e);
  const n: Vec3 = [e, 0, 0];
  const panel = (mat: string, poly: Ring, d0: number, d1: number): void => surfacePanel(m, mat, at, n, poly, d0, d1, U_BREAKS, V_BREAKS);
  /** z of a point the reader sees r to the right of the middle. */
  const zr = (r: number): number => -e * r;
  const bar = (r0: number, y0: number, r1: number, y1: number, d = 0.05): void => m.rod("red", at(zr(r0), y0, d), at(zr(r1), y1, d), 0.012, 5);
  m.scope("windscreen", () => {
    // one screen across the whole face, its thin white frame parted by a thin post
    m.scope("frame", () => panel("frameWhite", [[-1.17, WIN_Y[0]], [1.17, WIN_Y[0]], [1.15, WIN_Y[1]], [-1.15, WIN_Y[1]]], -0.02, 0.014));
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right pane" : "left pane", () => {
        const [a, b, bt] = [0.03, 1.13, 1.11];
        const [y0, y1] = [WIN_Y[0] + 0.045, WIN_Y[1] - 0.04];
        const pane: Ring = s > 0
          ? [[a, y0], [b - 0.04, y0], [b, y0 + 0.04], [bt, y1 - 0.04], [bt - 0.04, y1], [a, y1]]
          : [[-b + 0.04, y0], [-a, y0], [-a, y1], [-bt + 0.04, y1], [-bt, y1 - 0.04], [-b, y0 + 0.04]];
        m.scope("glass", () => panel("glass", pane, 0.0, 0.022));
      });
    for (const r of [-0.6, 0.62])
      m.scope("wiper", () => {
        m.rod("rubber", at(zr(r - 0.02), 2.73, 0.03), at(zr(r + 0.42), 3.24, 0.045), 0.011, 5);
        m.rod("rubber", at(zr(r + 0.17), 2.93, 0.042), at(zr(r + 0.5), 3.36, 0.042), 0.014, 5);
      });
  });
  m.scope("handrails", () => {
    for (const [a, b] of [[-1.08, -0.78], [-0.33, 0.33], [0.78, 1.08]] as ReadonlyArray<readonly [number, number]>) {
      bar(a, 2.7, b, 2.7);
      for (const r of [a, b]) m.rod("red", at(zr(r), 2.7, 0.05), at(zr(r), 2.7, -0.01), 0.012, 5);
    }
    // the long rail beside the reader's left corner
    bar(-1.08, 2.7, -1.12, 2.62);
    bar(-1.12, 2.62, -1.12, 1.96);
    m.rod("red", at(zr(-1.12), 1.96, 0.05), at(zr(-1.12), 1.96, -0.01), 0.012, 5);
  });
  m.scope("headlight", () => {
    panel("black", roundRect(-0.235, 0.235, 2.41, 2.65, 0.05), -0.01, 0.035);
    for (const z of [-0.105, 0.105]) m.scope("lens", () => panel("lampHead", roundRect(z - 0.085, z + 0.085, 2.45, 2.61, 0.05, 2), 0.02, 0.045));
  });
  m.scope("maker's name", () => {
    const flip = e > 0 ? -1 : 1;
    const polys = MAKER.map((q) => q.map(([u, v]): [number, number] => [flip * (u + 0.14 * v - 2.32) * 0.172, 2.03 + v * 0.2]));
    surfaceDecal(m, "white", at, n, polys, 0.008);
  });
  m.scope("buffer band", () => {
    // the rubber band's moulded ribs
    for (let i = 0; i < 6; i++) {
      const y = 1.575 + i * 0.062;
      const us = [-1.14, -0.62, 0, 0.62, 1.14];
      surfaceDecal(m, "bumperRib", at, n, [1, 2, 3, 4].map((k) => rect(us[k - 1]!, y, us[k]!, y + 0.018)), 0.004);
    }
    for (const [i, z] of [1.01, 0.72, -0.72, -1.01].entries())
      m.scope(`lamp ${i + 1}`, () => {
        const outer = Math.abs(z) > 0.9, bezel = ngon(12, 0.138, 0, z, 1.735), face = BAND_X + 0.032;
        m.sweep("black", "x", bezel, e * (BAND_X - 0.1), bezel, e * face);
        const disc = (mat: string, r: number, d: number): void => m.facets(mat, fan(ngon(12, r, 0, z, 1.735)).map(([a, b]): Vec3 => [e * (face + d), b, a]), n);
        disc("lampRim", 0.112, 0.004);
        disc(outer ? "lampRed" : "lampHead", 0.096, 0.008);
      });
    m.scope("number plate", () => {
      panel("white", roundRect(-0.46, 0.46, 1.62, 1.85, 0.02, 1), -0.01, 0.018);
      panel("plate", rect(-0.445, 1.635, 0.445, 1.835), 0.0, 0.024);
      plateNumber(m, at, n, number, 0, 1.735, 0.155, 0.03, e > 0);
    });
  });
}

// ---------------------------------------------------------------------------
// The sides

/** The clapboard panels and the roof-edge grilles, each as three bays along the body. */
const RIB_BAYS: Table = [[-5.71, -2.27], [-2.05, 2.05], [2.27, 5.71]];
const GRILLE_BAYS: Table = [[-5.56, -2.36], [-1.87, 1.87], [2.36, 5.56]];
const LEDGE0 = 1.9, LEDGE = 0.178;

function machineRoom(m: MeshBuilder, s: number, number: string): void {
  const at = sideAt(s);
  const n: Vec3 = [0, 0, s];
  const z = (d: number): number => s * (hw(2) + d);
  m.scope("panels", () => {
    for (const [i, [x0, x1]] of RIB_BAYS.entries())
      m.scope(`panel ${i + 1}`, () => {
        // each board leans out to its lower edge and throws a shadow on the one below
        const face: Vec3[] = [], lower: Vec3[] = [], a: Vec3[] = [], b: Vec3[] = [], shade: Ring[] = [];
        for (let k = 0; k < 9; k++) {
          const y = LEDGE0 + 0.055 + k * LEDGE, top = Math.min(y + LEDGE, 3.42);
          const [p, q, r, t]: Vec3[] = [[x0, y, z(0.032)], [x1, y, z(0.032)], [x1, top, z(0.004)], [x0, top, z(0.004)]];
          face.push(p!, q!, r!, p!, r!, t!);
          const [u, v]: Vec3[] = [[x0, y, z(-0.002)], [x1, y, z(-0.002)]];
          lower.push(u!, v!, q!, u!, q!, p!);
          a.push(u!, p!, t!);
          b.push(v!, q!, r!);
          shade.push(rect(x0, y - 0.03, x1, y));
        }
        m.facets("red", face, n);
        m.facets("panelShade", lower, [0, -1, 0]);
        m.facets("red", a, [-1, 0, 0]);
        m.facets("red", b, [1, 0, 0]);
        surfaceDecal(m, "panelShade", at, n, shade, 0.013);
      });
  });
  m.scope("roof grilles", () => {
    for (const [i, [x0, x1]] of GRILLE_BAYS.entries())
      m.scope(`grille ${i + 1}`, () => {
        surfacePanel(m, "grille", at, n, rect(x0, 3.63, x1, 3.985), -0.01, 0.01, [], V_BREAKS);
        for (const y of [3.7, 3.775, 3.86, 3.93]) surfaceDecal(m, "slatDark", at, n, [rect(x0, y - 0.01, x1, y + 0.01)], 0.0145);
        // the frames between the fields, following the curve
        const rows = [3.625, 3.72, 3.84, 3.95, 3.985];
        for (let k = 0; k <= 4; k++) {
          const x = x0 + ((x1 - x0) * k) / 4;
          surfaceDecal(m, "slat", at, n, [1, 2, 3, 4].map((r) => rect(x - 0.022, rows[r - 1]!, x + 0.022, rows[r]!)), 0.019);
        }
      });
  });
  m.scope("hatches", () => {
    // the equipment recess between the bogies behind its three hatches, louvred at the foot
    for (const [x0, x1] of [[-2.09, -1.04], [-0.87, 0.87], [1.04, 2.09]] as ReadonlyArray<readonly [number, number]>)
      m.scope("hatch", () => {
        surfaceDecal(m, "seam", at, n, [rect(x0, 1.0, x1, 1.5)], 0.005);
        surfacePanel(m, "red", at, n, rect(x0 + 0.025, 1.025, x1 - 0.025, 1.475), 0.0, 0.014);
        surfaceDecal(m, "grille", at, n, [rect(x0 + 0.07, 1.05, x1 - 0.07, 1.13)], 0.018);
      });
  });
  m.scope("seams", () => {
    for (const x of [-SEAM + 0.01, SEAM - 0.01, -2.16, 2.16])
      surfaceDecal(m, "seam", at, n, [rect(x - 0.008, 1.93, x + 0.008, 3.55), rect(x - 0.008, Y_ARCH, x + 0.008, 1.535)].slice(0, Math.abs(x) > 3 ? 2 : 1), 0.004);
    for (const e of [-1, 1]) {
      const [x0, x1] = e > 0 ? [5.45, 5.95] : [-5.95, -5.45];
      surfaceDecal(m, "seam", at, n, [rect(x0, 1.16, x0 + 0.012, 1.5), rect(x1 - 0.012, 1.16, x1, 1.5), rect(x0, 1.49, x1, 1.502)], 0.004);
    }
  });
  m.scope("number plate", () => {
    surfacePanel(m, "white", at, n, rect(-0.55, 1.98, 0.55, 2.25), -0.01, 0.042);
    surfacePanel(m, "plate", at, n, rect(-0.535, 1.995, 0.535, 2.235), 0.0, 0.048);
    plateNumber(m, at, n, number, 0, 2.115, 0.16, 0.053, s < 0);
  });
  // the maker's plate stands before the joint at the cab without a door
  m.scope("maker's plate", () => surfacePanel(m, "black", at, n, s > 0 ? rect(5.77, 1.99, 6.08, 2.12) : rect(-6.08, 1.99, -5.77, 2.12), -0.005, 0.012));
}

const ringBetween = (cx: number, cy: number, ro: number, ri: number, k: number): Ring[] => {
  const o = ngon(k, ro, 0, cx, cy), i = ngon(k, ri, 0, cx, cy);
  return o.map((p, j) => [p, o[(j + 1) % k]!, i[(j + 1) % k]!, i[j]!]);
};

/** The maker's winged arrow in its ring, centred at (x, y), as the reader sees it from side s. */
function roundel(m: MeshBuilder, s: number, x: number, y: number): void {
  const at = sideAt(s);
  const n: Vec3 = [0, 0, s];
  const R = 0.245;
  const place = (pts: ReadonlyArray<readonly [number, number]>): Ring => pts.map(([u, v]) => [x + s * u * R, y + v * R]);
  surfaceDecal(m, "white", at, n, ringBetween(x, y, R, R * 0.83, 24), 0.006);
  m.scope("arrow", () => {
    surfaceDecal(m, "white", at, n, [
      place([[-0.7, 0.03], [-0.33, -0.12], [0.34, 0], [0.34, 0.5], [0.06, 0.76], [-0.3, 0.67], [-0.58, 0.38]]),
      place([[-0.33, -0.12], [-0.24, -0.31], [0.26, -0.29], [0.34, 0]]),
      place([[-0.7, -0.33], [-0.62, -0.5], [0.5, -0.46], [0.6, -0.29]]),
    ], 0.006);
    surfaceDecal(m, "red", at, n, [
      place([[-0.6, 0.3], [-0.12, 0.17], [-0.12, 0.23], [-0.55, 0.39]]),
      place([[-0.36, 0.58], [-0.02, 0.38], [0.01, 0.43], [-0.3, 0.65]]),
      place([[0.08, -0.16], [0.14, -0.22], [0.2, -0.16], [0.14, -0.1]]),
    ], 0.009);
  });
}

/** One side of one cab: the door behind a small window on the driver's left, a large window over the roundel on the right. */
function cabSide(m: MeshBuilder, s: number, e: number): void {
  const at = sideAt(s);
  const n: Vec3 = [0, 0, s];
  const poly = (pts: ReadonlyArray<readonly [number, number]>): Ring => (e > 0 ? pts.map(([x, y]) => [x, y] as [number, number]) : [...pts].reverse().map(([x, y]) => [-x, y] as [number, number]));
  const pane = (sillA: number, sillB: number, headB: number, y0: number, y1: number): void => {
    // the frame and the glass: upright behind, raked with the nose ahead, clipped corners
    const outline = (g: number, c: number): Ring => {
      const slope = (sillB - headB) / (y1 - y0), a = sillA + g, b0 = sillB - g * 1.1, b1 = headB - g * 1.1;
      return poly([[a + c, y0 + g], [b0 - c, y0 + g], [b0 - slope * c, y0 + g + c], [b1 + slope * c, y1 - g - c], [b1 - c, y1 - g], [a + c, y1 - g], [a, y1 - g - c], [a, y0 + g + c]]);
    };
    m.scope("rim", () => surfacePanel(m, "rubber", at, n, outline(0, 0.05), -0.01, 0.008));
    m.scope("glass", () => surfacePanel(m, "glass", at, n, outline(0.028, 0.04), -0.004, 0.015));
  };
  if (s === e) {
    m.scope("cab window", () => pane(6.88, 7.71, 7.36, 2.62, 3.33));
    m.scope("roundel", () => roundel(m, s, e * 7.26, 2.29));
    return;
  }
  m.scope("cab window", () => pane(7.12, 7.64, 7.33, 2.62, 3.33));
  const box = (x0: number, x1: number, y0: number, y1: number): Ring => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
  m.scope("door", () => {
    surfacePanel(m, "red", at, n, box(6.142, 7.03, 1.4, 3.43), -0.01, 0.006);
    surfaceDecal(m, "seam", at, n, [box(6.36, 6.38, 1.42, 3.41), box(6.86, 6.88, 1.42, 3.41), box(6.38, 6.86, 3.39, 3.41), box(6.38, 6.86, 1.42, 1.44)], 0.01);
    m.scope("window", () => {
      surfacePanel(m, "rubber", at, n, box(6.44, 6.8, 2.6, 3.33), 0.0, 0.013);
      m.scope("glass", () => surfacePanel(m, "glass", at, n, box(6.465, 6.775, 2.625, 3.305), 0.005, 0.02));
    });
    surfacePanel(m, "black", at, n, box(6.42, 6.5, 1.95, 2.02), 0.0, 0.03);
  });
  m.scope("footholds", () => {
    // let into the body under the door
    surfacePanel(m, "seam", at, n, box(6.38, 6.86, 1.2, 1.385), -0.01, 0.008);
    surfacePanel(m, "black", at, n, box(6.41, 6.83, 1.225, 1.36), 0.0, 0.012);
    surfacePanel(m, "seam", at, n, box(6.38, 6.86, 0.97, 1.13), -0.01, 0.008);
    surfacePanel(m, "black", at, n, box(6.41, 6.83, 0.99, 1.11), 0.0, 0.012);
  });
  m.scope("door handrails", () => {
    for (const x of [6.24, 6.98]) {
      m.rod("frameWhite", at(e * x, 1.47, 0.055), at(e * x, 3.36, 0.055), 0.016, 6);
      for (const y of [1.47, 3.36]) m.rod("frameWhite", at(e * x, y, 0.055), at(e * x, y, -0.01), 0.013, 5);
    }
  });
  m.scope("steps", () => {
    // the ladder hanging under the body
    const z = s * 1.37;
    for (const x of [6.42, 6.86]) m.rod("underframe", [e * x, 0.96, z], [e * x, 0.42, z], 0.018, 5);
    for (const y of [0.44, 0.7]) m.sweep("underframe", "x", [[z - 0.1, y - 0.015], [z + 0.03, y - 0.015], [z + 0.03, y + 0.015], [z - 0.1, y + 0.015]], e > 0 ? 6.42 : -6.86, [[z - 0.1, y - 0.015], [z + 0.03, y - 0.015], [z + 0.03, y + 0.015], [z - 0.1, y + 0.015]], e > 0 ? 6.86 : -6.42);
  });
}

/** The painted body with everything laid on its walls. */
export function cd169Body(m: MeshBuilder, number: string): void {
  m.scope("body", () => {
    m.scope("shell", () => shell(m, SPEC));
    m.scope("skirt", () => skirt(m));
    for (const e of [-1, 1]) m.scope(e > 0 ? "front chin" : "rear chin", () => chin(m, e));
  });
  m.scope("sides", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        machineRoom(m, s, number);
        for (const e of [-1, 1]) m.scope(e > 0 ? "front cab" : "rear cab", () => cabSide(m, s, e));
      });
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front cab" : "rear cab", () => nose(m, e, number));
}
