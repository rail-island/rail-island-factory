// The body of the CSD T 499.0 "Kyklop" (csdT499.ts), measured on five photographs of
// T 499.0002 whose cameras were solved together (assets/csd-t499/SOURCES.md): the slab
// face under the arched roof, the louvred bays, the ribbed machine room and its roof
// with sloped flanks. L is a distance from the middle toward either cab, x runs from the
// -X cab (two louvred doors and roof scoops behind it) to the +X cab (three doors).
// The two long sides mirror each other but for their lowest grilles.

import { MeshBuilder, ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import {
  along, block, endSurface, lerpTable, planBody, rect, side, sideDecal, sidePanel,
  type Band, type PlanBody, type Wall,
} from "./dieselParts.ts";
import { strokeText } from "./strokeFont.ts";

/** T 499.0002 as its red plates show it: the class large, the serial small. */
export const T499_PLATE: readonly [string, string] = ["T499", "0002"];

export const HALF = 1.5;
/** The frame's foot and head, the belt line, the eaves. */
export const FRAME_Y0 = 1.05, FRAME_Y1 = 1.6, BELT = 2.12, EAVES = 3.54;
/** The black end boxes under the cabs, |x| of their faces. */
export const BEAM = 8.38;
/** The cab's rear edge, |x|: the machine room's roof starts here. */
const CAB_X = 6.42;

// the cab roof: an arc through the eaves (y 3.54, z 1.5) with its crown at 4.11 m
const CROWN = 4.11, ROOF_R = (HALF * HALF + (CROWN - EAVES) * (CROWN - EAVES)) / (2 * (CROWN - EAVES));
export const archY = (z: number): number => CROWN - ROOF_R + Math.sqrt(ROOF_R * ROOF_R - z * z);
const archZ = (y: number): number => Math.sqrt(Math.max(0, ROOF_R * ROOF_R - (y - CROWN + ROOF_R) * (y - CROWN + ROOF_R)));
const ARCH_Z: readonly number[] = [1.5, 1.38, 1.22, 1.02, 0.8, 0.56, 0.32, 0.12];

/** The face on the centre line: tucked in under the belt, leaning back above it. */
const TIP: ReadonlyArray<readonly [number, number]> = [[1.6, 8.37], [2.12, 8.53], [2.81, 8.5], [3.57, 8.437], [4.11, 8.38]];
/** How far the face stands back beside the centre line: two flat halves meeting in a blunt vee, 0.1 m deep, then the rounded corner. */
const BOW: ReadonlyArray<readonly [number, number]> = [[0, 0], [0.06, 0.002], [1.34, 0.103], [1.43, 0.14], [1.5, 0.23]];
const half = (y: number): number => (y <= EAVES ? HALF : Math.max(0.12, archZ(y)));

export const BODY: PlanBody = {
  tip: (y) => lerpTable(TIP, y),
  half,
  end: (y) => BOW.map((p): [number, number] => { const z = (p[0] * half(y)) / HALF; return [lerpTable(BOW, z), z]; }),
  heights: [FRAME_Y1, BELT, 2.81, ...ARCH_Z.map(archY)],
  face: [[1.6, 2.12, "blue"], [2.12, 5, "yellow"]],
  side: [[1.6, 2.12, "blue"], [2.12, EAVES, "blue"], [EAVES, 5, "roofBlue"]],
  cab: [[1.6, 2.12, "blue"], [2.12, EAVES, "yellow"], [EAVES, 5, "roofBlue"]],
  cabX: CAB_X,
  top: "roofBlue",
};
const WALL: Wall = { half: () => HALF, breaks: [] };

/** The body's paint seen from afar: the yellow bays read as part of the cabs. */
export const LOD_CAB: readonly Band[] = BODY.cab!;

export function t499Body(m: MeshBuilder): void {
  m.scope("shell", () => planBody(m, BODY));
  m.scope("frame", () => {
    block(m, "frameBlack", -BEAM, BEAM, FRAME_Y0, FRAME_Y1, -1.505, 1.505);
    // the end boxes reach lower, from the cab door's front edge to the beam
    for (const e of [1, -1]) block(m, "frameBlack", ...along(e, 7.26, BEAM - 0.004), 0.8, FRAME_Y0 + 0.02, -1.5, 1.5);
  });
  m.scope("roof", () => roof(m));
}

// ---------------------------------------------------------------------------
// The machine room's roof

/** Half the machine room roof's section, eaves to crown: a flank at 53 degrees, then a flat vault. */
const SECTION: ReadonlyArray<readonly [number, number]> = [[1.5, EAVES], [1.0, 4.2], [0.7, 4.32], [0.35, 4.385], [0, 4.4]];
const FLANK_N: Vec3 = [0, 0.6036, 0.7973];
/** A point on side s's flank at height y, d off it. */
const flank = (s: number, x: number, y: number, d: number): Vec3 => {
  const z = HALF - ((y - EAVES) * 0.5) / 0.66;
  return [x, y + d * FLANK_N[1], s * (z + d * FLANK_N[2])];
};
/** A flat panel lying on side s's flank, from inside it out to d. */
function flankPanel(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, d: number): void {
  const q: Vec3[] = [flank(s, x0, y0, d), flank(s, x1, y0, d), flank(s, x1, y1, d), flank(s, x0, y1, d)];
  const k = d + (mat === "louvre" ? 0.006 : 0.012);
  m.slab(mat, q, [0, -FLANK_N[1] * k, -s * FLANK_N[2] * k]);
}
function flankDecal(m: MeshBuilder, mat: string, s: number, quads: Ring[], d: number): void {
  const pts: Vec3[] = [];
  for (const q of quads) {
    const p = q.map((v): Vec3 => flank(s, v[0], v[1], d));
    for (let i = 1; i + 1 < p.length; i++) pts.push(p[0]!, p[i]!, p[i + 1]!);
  }
  m.facets(mat, pts, [0, FLANK_N[1], s * FLANK_N[2]]);
}

function roof(m: MeshBuilder): void {
  const full: Vec3[] = [], hipIn: Vec3[] = [], step: Vec3[] = [];
  const X0 = CAB_X, X1 = 6.06;
  m.scope("machine room roof", () => {
    for (const s of [1, -1])
      for (let i = 1; i < SECTION.length; i++) {
        const za = SECTION[i - 1]![0], ya = SECTION[i - 1]![1], zb = SECTION[i]![0], yb = SECTION[i]![1];
        full.push([-X1, ya, s * za], [X1, ya, s * za], [X1, yb, s * zb], [-X1, ya, s * za], [X1, yb, s * zb], [-X1, yb, s * zb]);
        // the hip down to the cab roof, ending in a low step over it
        for (const e of [1, -1]) {
          const ra = archY(za) + (i === 1 ? 0 : 0.05), rb = archY(zb) + 0.05;
          const a: Vec3 = [e * X1, ya, s * za], b: Vec3 = [e * X1, yb, s * zb], c: Vec3 = [e * X0, rb, s * zb], d: Vec3 = [e * X0, ra, s * za];
          hipIn.push(a, b, c, a, c, d);
          step.push([e * X0, archY(za) - 0.02, s * za], d, c, [e * X0, archY(za) - 0.02, s * za], c, [e * X0, archY(zb) - 0.02, s * zb]);
        }
      }
    m.scope("vault", () => { for (const s of [1, -1]) m.facets("blue", full.filter((_, i) => (Math.floor(i / 6) < 4) === (s > 0)), [0, 1, s * 0.3]); });
    m.scope("hips", () => m.facets("blue", hipIn, [0, 1, 0]));
    m.scope("steps", () => { for (const e of [1, -1]) m.facets("blue", step.filter((p) => p[0] * e > 0), [e, 0, 0]); });
    // the joints between the three roof covers
    for (const x of [-2.68, 2.89])
      m.scope("joint", () => {
        for (const s of [1, -1])
          for (let i = 1; i < SECTION.length; i++) {
            const za = SECTION[i - 1]![0], ya = SECTION[i - 1]![1], zb = SECTION[i]![0], yb = SECTION[i]![1], h = 0.022;
            const q = (xx: number, z: number, y: number): Vec3 => [xx, y + h, s * (z + (z > 0.9 ? h : 0))];
            m.facets("blue", [q(x - 0.045, za, ya), q(x + 0.045, za, ya), q(x + 0.045, zb, yb), q(x - 0.045, za, ya), q(x + 0.045, zb, yb), q(x - 0.045, zb, yb)], [0, 1, s * 0.5]);
            for (const k of [-1, 1]) {
              const xe = x + k * 0.045;
              m.facets("blueShade", [q(xe, za, ya), q(xe, zb, yb), [xe, yb - 0.01, s * zb], q(xe, za, ya), [xe, yb - 0.01, s * zb], [xe, ya - 0.01, s * za]], [k, 0, 0]);
            }
          }
      });
  });
  for (const s of [1, -1])
    m.scope(s > 0 ? "right flank" : "left flank", () => {
      m.scope("grilles", () => {
        for (const [x0, x1] of [[-2.55, -1.84], [1.5, 2.21]] as const) {
          flankPanel(m, "blue", s, x0 - 0.04, x1 + 0.04, 3.57, 4.06, 0.014);
          flankPanel(m, "louvre", s, x0, x1, 3.6, 4.03, 0.02);
          const slats: Ring[] = [rect((x0 + x1) / 2 - 0.016, 3.6, (x0 + x1) / 2 + 0.016, 4.03)];
          for (let i = 0; i < 6; i++) slats.push(rect(x0, 3.648 + i * 0.062, (x0 + x1) / 2 - 0.016, 3.662 + i * 0.062), rect((x0 + x1) / 2 + 0.016, 3.648 + i * 0.062, x1, 3.662 + i * 0.062));
          flankDecal(m, "blue", s, slats, 0.024);
        }
      });
      m.scope("finned covers", () => {
        for (const x0 of [-1.17, -0.27, 0.63]) {
          flankPanel(m, "blue", s, x0, x0 + 0.79, 3.585, 4.045, 0.016);
          const fins: Ring[] = [];
          for (let i = 0; i < 10; i++) fins.push(rect(x0 + 0.05 + i * 0.072, 3.61, x0 + 0.086 + i * 0.072, 4.02));
          flankDecal(m, "blueShade", s, fins, 0.021);
        }
      });
      // the scoops over the two-door bay: hoods standing off the flank, their mouths open downward
      m.scope("scoops", () => {
        for (const [x0, x1] of [[-6.02, -5.24], [-5.0, -4.2]] as const)
          for (const [y0, y1] of [[3.575, 3.79], [3.83, 4.07]] as const) {
            const sec = (x: number): Vec3[] => [flank(s, x, y1, -0.005), flank(s, x, Math.max(y0 - 0.035, 3.645), 0.15), flank(s, x, y0, 0.004)];
            const a = sec(x0), b = sec(x1);
            m.facets("blue", [a[0]!, b[0]!, b[1]!, a[0]!, b[1]!, a[1]!], [0, 1, s]);
            m.facets("louvre", [a[1]!, b[1]!, b[2]!, a[1]!, b[2]!, a[2]!], [0, -1, s * 0.2]);
            m.facets("blueShade", a, [-1, 0, 0]);
            m.facets("blueShade", b, [1, 0, 0]);
          }
      });
      m.scope("walkway rails", () => {
        for (const [x0, x1] of [[-6.0, -4.2], [-2.55, 2.75], [3.02, 5.95]] as const) {
          m.rod("blue", [x0, 4.335, s * 0.82], [x1, 4.335, s * 0.82], 0.017, 4);
          const n = Math.ceil((x1 - x0) / 2.7);
          for (let i = 0; i <= n; i++) block(m, "blue", x0 + ((x1 - x0) * i) / n - 0.014, x0 + ((x1 - x0) * i) / n + 0.014, 4.24, 4.33, ...side(s, 0.806, 0.834));
        }
      });
      // gutters over the cabs and along the machine room
      m.scope("gutters", () => {
        for (const e of [1, -1]) block(m, "rimNavy", ...along(e, CAB_X + 0.02, 8.2), EAVES - 0.03, EAVES + 0.015, ...side(s, 1.49, 1.53));
        block(m, "blueShade", -CAB_X + 0.02, CAB_X - 0.02, EAVES - 0.028, EAVES + 0.012, ...side(s, 1.49, 1.522));
      });
    });
  m.scope("hatch", () => block(m, "blue", -5.95, -3.5, 4.3, 4.425, -0.6, 0.6));
  m.scope("fans", () => {
    for (const x of [4.0, 5.15]) {
      m.prism("blueShade", ngon(12, 0.44, 0, x, 0), 4.34, 4.425);
      m.prism("louvre", ngon(12, 0.37, 0, x, 0), 4.425, 4.43);
      block(m, "blue", x - 0.36, x + 0.36, 4.42, 4.437, -0.02, 0.02);
      block(m, "blue", x - 0.02, x + 0.02, 4.42, 4.441, -0.36, 0.36);
    }
  });
  m.emit("smoke", [-2.2, 4.6, 0], 0.25);
  m.scope("exhausts", () => {
    for (const x of [-2.42, -1.95]) {
      block(m, "exhaust", x - 0.19, x + 0.19, 4.34, 4.59, -0.2, 0.2);
    }
  });
  m.scope("aerials", () => {
    for (const x of [-3.3, -6.19]) {
      m.rod("rimNavy", [x, 4.38, 0], [x, 4.67, 0], 0.022, 6);
      block(m, "rimNavy", x - 0.05, x + 0.05, 4.2, 4.42, -0.05, 0.05);
    }
  });
  for (const e of [1, -1])
    m.scope("horns", () => {
      for (const z of [-0.45, 0.45]) {
        m.scope("horn", () => m.sweep("blueLight", "x", ngon(8, 0.025, 0, z, 4.27), e * 6.62, ngon(8, 0.09, 0, z, 4.27), e * 7.05));
        m.scope("horn mouth", () => can(m, "black", ngon(6, 0.07, 0, z, 4.27), e * 7.04, e * 7.056));
        for (const l of [6.68, 6.9]) block(m, "rimNavy", ...along(e, l - 0.02, l + 0.02), 4.0, 4.26, z - 0.02, z + 0.02);
      }
    });
}

// ---------------------------------------------------------------------------
// The face

type UY = [number, number];
/** The convex outline `q` (counter-clockwise) with its corners rounded by r. */
function rounded(q: readonly UY[], r: number, grow = 0): UY[] {
  const out: UY[] = [];
  const cu = q.reduce((a, p) => a + p[0], 0) / q.length, cy = q.reduce((a, p) => a + p[1], 0) / q.length;
  const g = q.map((p): UY => [p[0] + (p[0] > cu ? grow : -grow), p[1] + (p[1] > cy ? grow : -grow)]);
  for (let i = 0; i < g.length; i++) {
    const p = g[i]!, a = g[(i + g.length - 1) % g.length]!, b = g[(i + 1) % g.length]!;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const p0: UY = [p[0] + ((a[0] - p[0]) / la) * r, p[1] + ((a[1] - p[1]) / la) * r];
    const p1: UY = [p[0] + ((b[0] - p[0]) / lb) * r, p[1] + ((b[1] - p[1]) / lb) * r];
    for (const t of [0, 0.5, 1]) {
      const w0 = (1 - t) * (1 - t), w1 = 2 * t * (1 - t), w2 = t * t;
      out.push([w0 * p0[0] + w1 * p[0] + w2 * p1[0], w0 * p0[1] + w1 * p[1] + w2 * p1[1]]);
    }
  }
  return out;
}
/** A round part standing out of the engine's end: its wall and its outer face (the ring in (z, y)). */
export function can(m: MeshBuilder, mat: string, ring: Ring, x0: number, x1: number): void {
  m.sweep(mat, "x", ring, x0, ring, x1, false);
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < ring.length; i++) pts.push([x1, ring[0]![1], ring[0]![0]], [x1, ring[i]![1], ring[i]![0]], [x1, ring[i + 1]![1], ring[i + 1]![0]]);
  m.facets(mat, pts, [x1 - x0, 0, 0]);
}

/** Nested outlines of equal length drawn as one closed relief: a wall from the skin, flat rings, the innermost filled. */
function relief(m: MeshBuilder, mats: readonly string[], loops: readonly UY[][], place: (p: UY, d: number) => Vec3, d0: number, d1: number, out: Vec3): void {
  const strip = (mat: string, a: readonly Vec3[], b: readonly Vec3[]): Vec3[] => {
    const pts: Vec3[] = [];
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      pts.push(a[i]!, a[j]!, b[j]!, a[i]!, b[j]!, b[i]!);
    }
    if (mat !== "") m.facets(mat, pts, out);
    return pts;
  };
  const first = loops[0]!, foot = first.map((p) => place(p, d0)), top = first.map((p) => place(p, d1));
  const c = place([first.reduce((a, p) => a + p[0], 0) / first.length, first.reduce((a, p) => a + p[1], 0) / first.length], d1);
  const wall = strip("", foot, top);
  for (let i = 0; i < wall.length; i += 6) {
    const p = wall[i]!, q = wall[i + 1]!;
    m.facets(mats[0]!, wall.slice(i, i + 6), [(p[0] + q[0]) / 2 - c[0], (p[1] + q[1]) / 2 - c[1], (p[2] + q[2]) / 2 - c[2]]);
  }
  for (let k = 0; k < loops.length; k++) {
    const a = loops[k]!.map((p) => place(p, d1));
    if (k + 1 < loops.length) m.scope(mats[k]!, () => strip(mats[k]!, a, loops[k + 1]!.map((p) => place(p, d1))));
    else {
      const pts: Vec3[] = [];
      for (let i = 1; i + 1 < a.length; i++) pts.push(a[0]!, a[i]!, a[i + 1]!);
      m.scope("glass", () => m.facets(mats[k]!, pts, out));
    }
  }
}

/** The face of end e; u runs to the viewer's right. */
export function t499Face(m: MeshBuilder, e: number): void {
  // a point of the skin at (u, y), d off it
  const at = (u: number, y: number, d: number): Vec3 => {
    const s = endSurface(BODY, -e * u, y);
    return [e * (s.x + d * s.n[0]), y + d * s.n[1], -e * u + d * s.n[2]];
  };
  // the panes: 1.25 m wide, 0.76 m high, reaching down to 0.2 m over the headlight
  m.scope("windscreen", () => {
    for (const k of [-1, 1])
      m.scope(k < 0 ? "left pane" : "right pane", () => {
        const right: UY[] = [[0.085, 2.812], [1.337, 2.812], [1.312, 3.56], [0.08, 3.578]];
        const q: UY[] = k > 0 ? right : [[-1.337, 2.812], [-0.085, 2.812], [-0.08, 3.578], [-1.312, 3.56]];
        relief(m, ["bead", "rubber", "glass"], [rounded(q, 0.09, 0.014), rounded(q, 0.08), rounded(q, 0.06, -0.028)], (p, d) => at(p[0], p[1], d), -0.005, 0.014, [e, 0, 0]);
      });
  });
  m.scope("wipers", () => {
    for (const k of [-1, 1]) {
      m.rod("rubber", at(k * 0.58, 2.74, 0.06), at(k * 0.27, 3.32, 0.05), 0.014, 5);
      m.rod("rubber", at(k * 0.58, 2.74, -0.01), at(k * 0.58, 2.74, 0.075), 0.026, 6);
    }
  });
  m.scope("grab bars", () => {
    for (const k of [-1, 1])
      m.scope(k < 0 ? "left" : "right", () => {
        m.rod("yellow", at(k * 0.42, 2.58, 0.06), at(k * 1.3, 2.58, 0.06), 0.02, 6);
        for (const u of [0.44, 1.28]) m.rod("yellow", at(k * u, 2.56, -0.01), at(k * u, 2.58, 0.06), 0.018, 5);
      });
  });
  // the one big headlight the engine is named after
  m.scope("headlight", () => {
    m.scope("collar", () => can(m, "yellow", ngon(18, 0.275, 0, 0, 2.38), e * 8.4, e * 8.542));
    m.scope("rim", () => can(m, "bead", ngon(18, 0.222, 0, 0, 2.38), e * 8.5, e * 8.566));
    m.scope("lens", () => can(m, "lampBig", ngon(18, 0.2, 0, 0, 2.38), e * 8.54, e * 8.573));
    m.scope("bulb", () => can(m, "lampDark", ngon(8, 0.05, 0, 0, 2.38), e * 8.56, e * 8.579));
  });
  // two lamps side by side in one housing, red outside
  m.scope("lamps", () => {
    for (const k of [-1, 1])
      for (const [u, mat] of [[1.165, "lampRed"], [0.9, "lampHead"]] as const)
        m.scope(mat === "lampRed" ? "tail lamp" : "head lamp", () => {
          const tube = (r: number): Ring => ngon(12, r, Math.PI / 12, -e * k * u, 1.8);
          m.scope("housing", () => can(m, "blue", tube(0.128), e * 8.15, e * 8.47));
          m.scope("rim", () => can(m, "bead", tube(0.124), e * 8.46, e * 8.5));
          m.scope("lens", () => can(m, mat, tube(0.1), e * 8.49, e * 8.507));
        });
  });
  m.scope("star", () => {
    const pts: Vec3[] = [];
    const v = (i: number): Vec3 => { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 === 0 ? 0.125 : 0.05; return at(r * Math.cos(a), 3.785 + r * Math.sin(a), 0.006); };
    for (let i = 0; i < 10; i++) pts.push(at(0, 3.785, 0.006), v(i), v(i + 1));
    m.facets("plate", pts, [e, 0, 0]);
  });
  // the roof's dark edge standing out over the forehead, following the arch to the eaves
  m.scope("roof edge", () => {
    const n = 18, out: Vec3[] = [], top: Vec3[] = [], under: Vec3[] = [];
    const ring = (i: number): Vec3[] => {
      const z = -1.45 + (2.9 * i) / n, a = Math.min(HALF, Math.abs(z)), y = archY(a), zz = z;
      // the edge thins out toward the eaves
      const drop = 0.04 - 0.03 * Math.pow(a / HALF, 4);
      const f = endSurface(BODY, Math.min(1.42, a), Math.min(y, 4.08)).x + 0.055 - 0.03 * Math.pow(a / HALF, 6);
      return [[e * (f - 0.45), y - 0.012, zz], [e * f, y + 0.022, zz], [e * f, y - drop, zz * 0.992], [e * (f - 0.09), y - drop, zz * 0.992]];
    };
    for (let i = 0; i < n; i++) {
      const p = ring(i), q = ring(i + 1);
      top.push(p[0]!, q[0]!, q[1]!, p[0]!, q[1]!, p[1]!);
      out.push(p[1]!, q[1]!, q[2]!, p[1]!, q[2]!, p[2]!);
      under.push(p[2]!, q[2]!, q[3]!, p[2]!, q[3]!, p[3]!);
    }
    m.facets("roofBlue", top, [0, 1, 0]);
    m.facets("rimNavy", out, [e, 0, 0]);
    m.facets("rimNavy", under, [0, -1, 0]);
    for (const i of [0, n]) {
      const p = ring(i);
      m.facets("rimNavy", [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [0, 0, i === 0 ? -1 : 1]);
    }
  });
  m.scope("number plate", () => {
    block(m, "bead", ...along(e, BEAM - 0.02, BEAM + 0.012), 1.342, 1.558, -0.385, 0.385);
    block(m, "plate", ...along(e, BEAM - 0.01, BEAM + 0.018), 1.355, 1.545, -0.372, 0.372);
    m.facets("white", plateText(-0.34, 1.385, 0.13).map((p): Vec3 => [e * (BEAM + 0.022), p[1], -e * p[0]]), [e, 0, 0]);
  });
}

/** The plate's lettering from u0 along +u, the class h high, the serial smaller (triangles in (u, v)). */
function plateText(u0: number, v0: number, h: number): Array<[number, number]> {
  const w = h * 0.62, gap = h * 0.12, k = 0.72;
  return [
    ...strokeText(T499_PLATE[0], u0, v0, h, w, gap, false, h * 0.17),
    ...strokeText(T499_PLATE[1], u0 + 4 * (w + gap) + gap * 0.6, v0, h * k, w * k, gap * k, false, h * 0.11),
  ];
}

// ---------------------------------------------------------------------------
// The sides

/** The bays' yellow ends in a point toward the middle: x of the paint's edge at height y. */
const edgeX = (y: number): number => lerpTable([[BELT, 3.01], [2.82, 2.64], [EAVES, 3.03]], y);
const edgeY = (y: number): number => lerpTable([[BELT, -3.73], [2.87, -3.34], [EAVES, -3.7]], y);

/** A framed pane on side s: the rim and the glass. */
function pane(m: MeshBuilder, s: number, x0: number, x1: number, y0: number, y1: number, rim: string): void {
  const q: UY[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  m.scope("frame", () => relief(m, [rim, "glass"], [rounded(q, 0.08), rounded(q, 0.06, -0.026)], (p, d) => [p[0], p[1], s * (HALF + d)], -0.005, 0.026, [0, 0, s]));
}

/** Horizontal louvres on side s: each a blade leaning out over the next one's gap. */
function blades(m: MeshBuilder, s: number, x0: number, x1: number, y0: number, y1: number, n: number, mat: string, under: string, d0: number, d1: number, fill: number): void {
  const p = (y1 - y0) / n, face: Vec3[] = [], gap: Vec3[] = [];
  const z0 = s * (HALF + d0), z1 = s * (HALF + d1), xa = x0 - 0.0015, xb = x1 + 0.0015;
  for (let i = 0; i < n; i++) {
    const a = y0 + i * p, b = a + p * fill;
    face.push([x0, a, z1], [x1, a, z1], [x1, b, z0], [x0, a, z1], [x1, b, z0], [x0, b, z0]);
    gap.push([xa, a, z1], [xb, a, z1], [xb, a, z0], [xa, a, z1], [xb, a, z0], [xa, a, z0]);
  }
  m.facets(mat, face, [0, 0.3, s]);
  m.facets(under, gap, [0, -1, 0]);
  // a cheek at each end of the blades, seen from either way along the engine
  for (const k of [-1, 1]) {
    const xi = k < 0 ? x0 : x1, xo = xi + k * 0.0015;
    m.facets(mat, [[xi, y0, z1], [xo, y0, z1], [xo, y1, z1], [xi, y0, z1], [xo, y1, z1], [xi, y1, z1]], [0, 0, s]);
    for (const f of [0, 0.0015]) {
      const x = k < 0 ? x0 - f : x1 + f;
      m.facets(mat, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y0, z0], [x, y1, z1], [x, y1, z0]], [f === 0 ? -k : k, 0, 0]);
    }
  }
}

/** The pressed ribs of the machine room's sheets: ridges the light catches from above. */
function ribs(m: MeshBuilder, s: number): void {
  const parts = new Map<string, Vec3[]>([["blue", []], ["yellow", []]]);
  const add = (mat: string, x0: number, x1: number, y: number): void => {
    if (x1 - x0 < 0.08) return;
    const h = 0.019, a = s * (HALF + 0.0055), b = s * (HALF + 0.02);
    parts.get(mat)!.push(
      [x0, y + h, a], [x1, y + h, a], [x1, y, b], [x0, y + h, a], [x1, y, b], [x0, y, b],
      [x0, y, b], [x1, y, b], [x1, y - h, a], [x0, y, b], [x1, y - h, a], [x0, y - h, a],
    );
  };
  for (let i = 0; i < 13; i++) {
    const y = 1.66 + i * 0.1365;
    if (y < BELT) {
      add("blue", -6.32, -4.12, y);
      add("blue", -4.05, -1.75, y);
      add("blue", -1.67, 2.62, y);
    } else {
      add("yellow", -4.02, edgeY(y) - 0.03, y);
      add("blue", edgeY(y) + 0.03, -1.75, y);
      add("blue", -1.67, Math.min(2.62, edgeX(y) - 0.03), y);
      if (y > 2.6) add("yellow", edgeX(y) + 0.03, 3.44, y);
    }
  }
  for (const [mat, pts] of parts) {
    const up: Vec3[] = [], down: Vec3[] = [];
    for (let i = 0; i < pts.length; i++) (i % 12 < 6 ? up : down).push(pts[i]!);
    m.facets(mat, up, [0, 1, s]);
    m.facets(mat, down, [0, -1, s]);
  }
}

export function t499Sides(m: MeshBuilder): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => longSide(m, s));
}

function longSide(m: MeshBuilder, s: number): void {
  for (const e of [-1, 1])
    m.scope(e < 0 ? "left cab" : "right cab", () => {
      m.scope("cab window", () => { const x = along(e, 7.505, 8.125); pane(m, s, x[0], x[1], 2.83, 3.47, "yellow"); });
      m.scope("door", () => {
        // the leaf stands in a shallow recess between two posts with a long rail each
        m.scope("posts", () => {
          for (const [a, b] of [[6.45, 6.63], [7.26, 7.42]] as const) {
            const x = along(e, a, b);
            sideDecal(m, WALL, "yellowShade", s, [rect(x[0], BELT, x[1], EAVES - 0.03)], 0.003);
            sideDecal(m, WALL, "blueShade", s, [rect(x[0], 1.64, x[1], BELT)], 0.003);
          }
        });
        const d = along(e, 6.645, 7.25);
        m.scope("seam", () => sideDecal(m, WALL, "seam", s, [rect(d[0], 1.7, d[0] + 0.016, 3.5), rect(d[1] - 0.016, 1.7, d[1], 3.5), rect(d[0] + 0.016, 3.484, d[1] - 0.016, 3.5), rect(d[0] + 0.016, 1.7, d[1] - 0.016, 1.716)], 0.006));
        m.scope("window", () => { const x = along(e, 6.755, 7.225 - 0.02); pane(m, s, x[0], x[1], 2.89, 3.44, "yellow"); });
        const h = along(e, 6.72, 6.84);
        m.scope("handle", () => block(m, "bead", h[0], h[1], 1.95, 1.975, ...side(s, HALF - 0.01, HALF + 0.045)));
        if (e > 0) m.scope("cross", () => sideDecal(m, WALL, "white", s, [rect(6.9, 1.88, 7.02, 2.0)], 0.005));
      });
      m.scope("works plate", () => emblem(m, s, e * 6.95, 2.54));
      m.scope("handrails", () => {
        for (const l of [6.54, 7.34]) {
          m.rod("railNavy", [e * l, 1.72, s * (HALF + 0.034)], [e * l, 3.0, s * (HALF + 0.034)], 0.016, 6);
          for (const y of [1.74, 2.98]) block(m, "railNavy", e * l - 0.014, e * l + 0.014, y - 0.014, y + 0.014, ...side(s, HALF - 0.005, HALF + 0.034));
        }
      });
      m.scope("yellow bay", () => {
        const q: Ring = e < 0 ? [[-CAB_X, BELT], [-3.73, BELT], [-3.34, 2.87], [-3.7, EAVES], [-CAB_X, EAVES]] : [[CAB_X, BELT], [CAB_X, EAVES], [3.03, EAVES], [2.64, 2.82], [3.01, BELT]];
        m.scope("paint", () => sideDecal(m, WALL, "yellow", s, [q], 0.004));
        if (e < 0) openLouvres(m, s);
        else closedLouvres(m, s);
      });
    });
  m.scope("ribs", () => ribs(m, s));
  m.scope("windows", () => {
    [-3.365, -1.19, -0.07, 2.11].forEach((x, i) => m.scope(`window ${i + 1}`, () => pane(m, s, x, x + 0.565, 2.9, 3.39, "bead")));
  });
  m.scope("low vents", () => {
    for (const x of [-1.53, -0.9, -0.03, 0.6]) vent(m, s, x, x + 0.45, 1.625, 1.785, 5);
    if (s > 0) vent(m, s, 3.6, 3.97, 1.7, 1.95, 6);
    else {
      finned(m, s, 3.81, 5.86, 1.71, 2.05, 24);
      finned(m, s, -3.46, -2.35, 1.84, 2.41, 13);
    }
  });
  m.scope("number plate", () => {
    const ink = (h: number, x0: number, y: number): Vec3[] => plateText(0, y, h).map((p): Vec3 => [s > 0 ? x0 + p[0] : x0 + 0.62 - p[0], p[1], s * (HALF + 0.034)]);
    sidePanel(m, WALL, "bead", s, rect(-0.75, 2.2, -0.05, 2.42), 0.022, 0.03);
    sidePanel(m, WALL, "plate", s, rect(-0.737, 2.213, -0.063, 2.407), 0.03, 0.02);
    m.facets("white", ink(0.118, -0.71, 2.25), [0, 0, s]);
    sidePanel(m, WALL, "bead", s, rect(-0.51, 2.53, -0.27, 2.66), 0.022, 0.03);
    sidePanel(m, WALL, "plate", s, rect(-0.5, 2.54, -0.28, 2.65), 0.03, 0.02);
    const c = strokeText("CSD", s > 0 ? -0.47 : -0.31, 2.565, 0.06, 0.045, 0.014, s < 0, 0.012);
    m.facets("white", c.map((p): Vec3 => [p[0], p[1], s * (HALF + 0.034)]), [0, 0, s]);
  });
  // on the frame: the step in the door's threshold, the jacking pads, the red inspection plate
  m.scope("frame fittings", () => {
    const f: Wall = { half: () => 1.505, breaks: [] };
    for (const e of [1, -1]) {
      const x = along(e, 6.72, 7.12), j = along(e, 4.4, 4.62), b = along(e, 7.42, 7.56);
      sidePanel(m, f, "louvre", s, rect(x[0], 1.32, x[1], 1.46), 0.004, 0.02);
      block(m, "frameEdge", x[0] - 0.02, x[1] + 0.02, 1.295, 1.32, ...side(s, 1.49, 1.54));
      block(m, "frameEdge", j[0], j[1], 1.26, 1.4, ...side(s, 1.49, 1.54));
      block(m, "frameEdge", b[0], b[1], 1.2, 1.42, ...side(s, 1.49, 1.53));
    }
    sidePanel(m, f, "plate", s, rect(1.95, 1.24, 2.2, 1.38), 0.01, 0.02);
    const marks: Ring[] = [];
    for (const [x, w] of [[-2.3, 0.5], [-1.2, 0.25], [0.6, 0.45], [2.55, 0.35], [5.0, 0.3]] as const) marks.push(rect(x, 1.33, x + w, 1.344));
    sideDecal(m, f, "white", s, marks, 0.004);
  });
}

/** The two doors of the -X bay: open blades over the dark, two columns a door. */
function openLouvres(m: MeshBuilder, s: number): void {
  m.scope("frame", () => sidePanel(m, WALL, "yellow", s, rect(-6.42 + 0.02, 2.17, -4.08, 3.47), 0.014, 0.03));
  for (const [x0, x1] of [[-6.36, -5.27], [-5.21, -4.12]] as const) {
    m.scope("door", () => sidePanel(m, WALL, "yellow", s, rect(x0, 2.21, x1, 3.44), 0.022, 0.02));
    for (const [a, b] of [[x0 + 0.03, x0 + 0.52], [x0 + 0.57, x1 - 0.03]] as const) {
      m.scope("recess", () => sidePanel(m, WALL, "louvre", s, rect(a, 2.25, b, 3.4), 0.024, 0.01));
      m.scope("blades", () => blades(m, s, a, b, 2.262, 3.392, 17, "yellow", "yellowShade", 0.026, 0.045, 0.62));
    }
  }
}

/** The three doors of the +X bay: closed shutters in body yellow, hinges and handles between them. */
function closedLouvres(m: MeshBuilder, s: number): void {
  m.scope("frame", () => sidePanel(m, WALL, "yellow", s, rect(3.5, 2.13, 6.36, 3.44), 0.014, 0.03));
  for (const [x0, x1] of [[3.56, 4.66], [4.75, 5.46], [5.55, 6.29]] as const) {
    m.scope("recess", () => sidePanel(m, WALL, "yellowShade", s, rect(x0, 2.17, x1, 3.39), 0.017, 0.012));
    m.scope("blades", () => blades(m, s, x0 + 0.02, x1 - 0.02, 2.185, 3.375, 14, "yellow", "yellowShade", 0.02, 0.043, 0.93));
  }
  m.scope("handles", () => {
    for (const x of [4.705, 5.505]) for (const y of [2.27, 3.2]) block(m, "yellow", x - 0.02, x + 0.02, y, y + 0.13, ...side(s, HALF, HALF + 0.05));
  });
}

/** A small louvred vent in body blue. */
function vent(m: MeshBuilder, s: number, x0: number, x1: number, y0: number, y1: number, n: number): void {
  sidePanel(m, WALL, "blueShade", s, rect(x0, y0, x1, y1), 0.022, 0.03);
  blades(m, s, x0 + 0.01, x1 - 0.01, y0 + 0.005, y1 - 0.005, n, "blue", "louvre", 0.024, 0.044, 0.75);
}

/** A flat box of upright fins (the left side only). */
function finned(m: MeshBuilder, s: number, x0: number, x1: number, y0: number, y1: number, n: number): void {
  m.scope("finned grille", () => {
    sidePanel(m, WALL, "blue", s, rect(x0, y0, x1, y1), 0.03, 0.04);
    const q: Ring[] = [];
    const p = (x1 - x0 - 0.06) / n;
    for (let i = 0; i < n; i++) q.push(rect(x0 + 0.03 + i * p + p * 0.25, y0 + 0.03, x0 + 0.03 + i * p + p * 0.75, y1 - 0.03));
    sideDecal(m, WALL, "blueShade", s, q, 0.034);
  });
}

/** The maker's round red plate on the cab door. */
function emblem(m: MeshBuilder, s: number, xc: number, y: number): void {
  sidePanel(m, WALL, "bead", s, ngon(16, 0.165, 0, xc, y), 0.014, 0.02);
  sidePanel(m, WALL, "plate", s, ngon(16, 0.153, 0, xc, y), 0.02, 0.012);
  const ring: Ring[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6, b = ((i + 1) * Math.PI) / 6;
    ring.push([[xc + 0.12 * Math.cos(a), y + 0.12 * Math.sin(a)], [xc + 0.12 * Math.cos(b), y + 0.12 * Math.sin(b)], [xc + 0.105 * Math.cos(b), y + 0.105 * Math.sin(b)], [xc + 0.105 * Math.cos(a), y + 0.105 * Math.sin(a)]]);
  }
  sideDecal(m, WALL, "white", s, ring, 0.024);
  const c = strokeText("CKD", s > 0 ? xc - 0.085 : xc + 0.085, y - 0.05, 0.1, 0.05, 0.01, s < 0, 0.015);
  m.facets("white", c.map((p): Vec3 => [p[0], p[1], s * (HALF + 0.025)]), [0, 0, s]);
}
