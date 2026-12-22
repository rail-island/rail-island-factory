// CSD Ds-k (the vlakosimdb "CSD Dsk"): the two-axle wooden guard's van of the goods trains,
// Ceska Lipa 1948-1951, "-k" once a stove was fitted (Da-k from 1983). Drawn from five photographs
// of Da-k vans, 30 54 940 5 127-2 first (assets/csd-dsk/SOURCES.md), on the vlakosimdb frame:
// source x runs from the blunt end's buffers (0) to the platform's (10.5), Factory x = source x - 5.25.
//
// Measured (px/m on the photographs, checked against the published diagram: 10.70 m over buffers,
// body 8.70 m, wheelbase 6.00 m, wheels 1.00 m, 2.73 m wide, 3.13 m over the duckets, roof 3.85 m):
//   posts, metres from the platform corner: 1.50, 2.48, 3.46 (door), 5.40 (door), 6.27, 7.29
//   braces: foot at 1.50 to head at 2.48; head at 6.27 to foot at 7.29
//   ducket 0.07..1.47 (its face 0.33..1.23), glass 2.05..3.03 m over the rail; 22 boards, 0.105 m each
//   platform rail 1.05 m over the floor, posts at +-1.2 and +-0.4 m; chimney 2.4 m behind the corner
// The left side of 127-2 has no toilet window between ducket and door; the right side (940 7 206-2) has.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { ccw, rods } from "./coachKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { Coach, px, type Box, type Pt, type Volume } from "./csdCoachParts.ts";

/** The photographed van's number; its last digit is the UIC check digit. */
export const DSK_NUMBER = {
  number: "30 54 94-05 127-2",
  source: "legible on photo-ceske-drahy-caboose.jpg, there with the later class Da-k and owner CZ-CDC",
} as const;

const H = 4;
const HW = 1.4;
/** The body's foot, its eaves, and the pitch of its boards (m). */
const FOOT = 1.0, EAVE = 3.3, BOARD = 0.105;
/** The upright frame posts along the side, [x0, x1], and the two door posts. */
const POSTS: Array<[number, number]> = [[1.66, 1.74], [2.74, 2.82], [6.7, 6.78], [7.55, 7.63]];
const DOOR: Box = px([39, 8, 57, 28], H);

/** A flat box standing on side s, from x0 to x1 and y0 to y1, z from the axis `z0` out to `z1`. */
function onSide(c: Coach, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
  block(c.m, mat, c.X(x0), c.X(x1), y0, y1, ...side(s, z0, z1));
}

/** A bar of width w from a to b (source x, y) on side s, its face `z` off the axis. */
function brace(c: Coach, mat: string, s: number, a: Pt, b: Pt, w: number, z: number, depth = 0.04): void {
  const h = w / 2;
  c.m.slab(mat, [[c.X(a[0]) - h, a[1], s * z], [c.X(a[0]) + h, a[1], s * z], [c.X(b[0]) + h, b[1], s * z], [c.X(b[0]) - h, b[1], s * z]], [0, 0, -s * depth]);
}

/** A triangular or four-sided plate on side s, points in (source x, y). */
function gusset(c: Coach, mat: string, s: number, pts: Pt[], z: number, depth = 0.03): void {
  c.m.slab(mat, pts.map(([x, y]): Vec3 => [c.X(x), y, s * z]), [0, 0, -s * depth]);
}

/** The joints between the boards on side s: hairlines `z` off the axis. */
function boards(c: Coach, s: number, x0: number, x1: number, y0: number, y1: number, z: number): void {
  const p: Vec3[] = [];
  for (let y = FOOT + BOARD; y < y1 - 0.03; y += BOARD) {
    if (y < y0 + 0.03) continue;
    const [a, b] = [c.X(x0), c.X(x1)];
    p.push([a, y, s * z], [b, y, s * z], [b, y + 0.013, s * z], [a, y, s * z], [b, y + 0.013, s * z], [a, y + 0.013, s * z]);
  }
  c.m.facets("seam", p, [0, 0, s]);
}

/** Lettering on side s whose first letter stands at source x `x`, read from outside. */
function text(c: Coach, s: number, str: string, x: number, y: number, h: number): void {
  const w = h * 0.52, gap = h * 0.13;
  c.m.facets("marking", strokeText(str, c.X(x), y, h, w, gap, s < 0, h * 0.16).map(([u, v]): Vec3 => [u, v, s * (HW + 0.009)]), [0, 0, s]);
}

/**
 * The lettering block: class and owner, the number, the weights. It stands at the reader's left end
 * of each side: under the ducket on the left side, under the end window on the right one.
 */
function letteringBlock(c: Coach, s: number): void {
  const m = c.m;
  const x0 = s < 0 ? 8.9 : 0.78;
  const at = (d: number) => x0 + s * d;
  const w = (t: string, h: number) => strokeWidth(t, h * 0.52, h * 0.13);
  m.scope("class", () => {
    text(c, s, "30", at(0), 1.8, 0.11);
    text(c, s, "54", at(0), 1.64, 0.11);
    text(c, s, "Ds-k", at(0.27), 1.8, 0.11);
  });
  m.scope("running number", () => {
    text(c, s, "\u010cSD", at(0.27), 1.64, 0.11);
    text(c, s, "940 5 127-2", at(0), 1.49, 0.115);
  });
  m.scope("weights", () => {
    text(c, s, "13 t", at(0.07), 1.39, 0.06);
    const [a, b] = [at(0), at(0.14 + w("13 t", 0.06))].sort((p, q) => p - q) as [number, number];
    const z = HW + 0.009;
    for (const [p, q, y0, y1] of [[a, b, 1.365, 1.373], [a, b, 1.467, 1.475], [a, a + 0.008, 1.373, 1.467], [b - 0.008, b, 1.373, 1.467]] as const)
      m.facets("marking", [[c.X(p), y0, s * z], [c.X(q), y0, s * z], [c.X(q), y1, s * z], [c.X(p), y0, s * z], [c.X(q), y1, s * z], [c.X(p), y1, s * z]], [0, 0, s]);
    text(c, s, "Br.v. 10 t", at(0), 1.26, 0.06);
    text(c, s, "Vl. 4.0 t", at(0), 1.16, 0.06);
  });
}

/** The van's side s: windows, posts, braces, the sliding door under its hood, lettering. */
function sideWork(c: Coach, body: Volume, s: number): void {
  const m = c.m;
  const left = s < 0;
  // each window's frame box and pane; the left side's blinds are drawn, as photographed
  const wins: Array<[Box, string, boolean]> = [
    [px([8, 10, 15, 20], H), left ? "blind" : "glass", false],
    [px([29, 10, 36, 20], H), left ? "curtain" : "glass", false],
    ...(left ? [] : [[{ x0: 5.98, y0: 2.04, x1: 6.6, y1: 3.0 }, "frosted", true] as [Box, string, boolean]]),
  ];
  wins.forEach(([b, glass, sash], i) => m.scope(`window ${i + 1}`, () => {
    c.window(body, s, b, { fw: 0.07, glass, ...(sash ? { sash: 2.5 } : {}) });
    onSide(c, "post", s, b.x0 - 0.03, b.x1 + 0.03, b.y0 - 0.035, b.y0 - 0.003, HW - 0.02, HW + 0.045);
  }));
  m.scope("boards", () => boards(c, s, 0.66, 9.04, FOOT, EAVE, HW + 0.004));
  m.scope("framing", () => {
    m.scope("door post 1", () => onSide(c, "post", s, 3.79, 3.89, 1.15, 3.23, HW - 0.02, HW + 0.035));
    m.scope("door post 2", () => onSide(c, "post", s, 5.73, 5.83, 1.15, 3.23, HW - 0.02, HW + 0.035));
    for (const [a, b] of [[3.79, 3.89], [5.73, 5.83]] as const) onSide(c, "post", s, a, b, 0.87, 1.148, HW - 0.06, HW + 0.03);
    for (const [a, b] of POSTS) onSide(c, "post", s, a, b, 0.87, 3.292, HW - 0.06, HW + 0.03);
    for (const [a, b] of [[0.605, 0.69], [9.01, 9.095]] as const) onSide(c, "post", s, a, b, 1.03, 3.292, HW - 0.04, HW + 0.022);
    // the corner feet, cut away toward the wheels, and the corner plates under the eaves
    for (const [x, d] of [[0.602, 1], [9.098, -1]] as const) {
      gusset(c, "post", s, [[x, 0.86], [x + d * 0.22, 0.86], [x + d * 0.42, 1.03], [x, 1.03]], HW + 0.024, 0.06);
      gusset(c, "post", s, [[x + d * 0.09, 3.288], [x + d * 0.26, 3.288], [x + d * 0.09, 3.1]], HW + 0.017);
    }
    onSide(c, "post", s, 0.7, 9.0, FOOT - 0.012, FOOT + 0.05, HW - 0.03, HW + 0.012);
    // the two braces, each a flat with a rib
    for (const [a, b] of [[[7.5, 1.06], [6.84, 3.26]], [[1.8, 1.06], [2.68, 3.26]]] as Array<[Pt, Pt]>) {
      brace(c, "post", s, a, b, 0.1, HW + 0.02);
      brace(c, "brace", s, a, b, 0.035, HW + 0.034, 0.02);
    }
  });
  m.scope("sliding door", () => {
    c.door(body, s, DOOR, "green");
    // the leaf stands off the side, framed, with its centre post
    const z = HW + 0.05;
    const [x0, x1] = [3.92, 5.69];
    m.scope("panel", () => {
      onSide(c, "green", s, x0, x1, 1.16, 3.17, HW + 0.012, z);
      boards(c, s, x0 + 0.07, x1 - 0.07, 1.2, 3.12, z + 0.004);
      for (const [a, b] of [[x0, x0 + 0.07], [4.77, 4.84], [x1 - 0.07, x1]] as const) onSide(c, "post", s, a + 0.002, b - 0.002, 1.165, 3.165, z - 0.01, z + 0.014);
      for (const [a, b] of [[1.162, 1.22], [3.11, 3.168]] as const) onSide(c, "post", s, x0 + 0.072, x1 - 0.072, a, b, z - 0.01, z + 0.01);
      for (const [x, d] of [[x0 + 0.07, 1], [x1 - 0.07, -1]] as const)
        for (const [y, u] of [[3.11, -1], [1.22, 1]] as const) gusset(c, "post", s, [[x, y], [x + d * 0.2, y], [x, y + u * 0.2]], z + 0.007);
    });
    // the lower rail and the dark slot over it, the upper rail and its sheet hood
    onSide(c, "seam", s, x0 + 0.1, x1 - 0.1, 1.068, 1.14, HW - 0.02, HW + 0.014);
    onSide(c, "post", s, 3.72, 5.9, 1.05, 1.064, HW - 0.02, HW + 0.05);
    onSide(c, "post", s, 1.62, 3.7, 3.2, 3.235, HW - 0.01, HW + 0.055);
    const hood: Ring = ([[1.375, 3.285], [1.49, 3.2], [1.49, 3.175], [1.375, 3.175]] as Pt[]).map(([zz, y]) => [s * zz, y]);
    m.sweep("hood", "x", hood, c.X(3.72), hood, c.X(5.92));
    // the locking bar with its red grip
    rods(m, "iron", [[c.X(5.2), 1.7, s * (z + 0.03)], [c.X(5.8), 1.72, s * (z + 0.03)], [c.X(6.1), 1.66, s * (z + 0.03)]], 0.014, 5);
    rods(m, "signalRed", [[c.X(6.1), 1.66, s * (z + 0.03)], [c.X(6.17), 1.62, s * (z + 0.03)]], 0.022, 5);
    for (const y of [1.5, 2.35]) onSide(c, "iron", s, 5.68, 5.76, y, y + 0.12, z - 0.02, z + 0.035);
  });
  letteringBlock(c, s);
}

/** The guard's lookout: a glazed bay with a sloped roof and slanted cheeks. */
function ducket(c: Coach, s: number): void {
  const m = c.m;
  // the real bay reaches 1.565 m; 1.53 m keeps its glass inside the 3.1 m gauge
  const F = 1.53, B = HW - 0.02;
  const [x0, x1, f0, f1] = [7.66, 8.99, 7.89, 8.76];
  const ring = (g: number, f: number, b = B): Ring => ccw([[c.X(x0 + g), s * b], [c.X(f0 + g), s * f], [c.X(f1 - g), s * f], [c.X(x1 - g), s * b]]);
  m.scope("box", () => {
    m.loft("post", ring(0, F), 1.97, ring(0, F), 3.07);
    m.loft("hood", ring(-0.02, F + 0.012, B - 0.006), 3.055, ring(0.03, B + 0.03, B - 0.006), 3.285);
    onSide(c, "post", s, x0 - 0.02, x1 + 0.02, 1.945, 1.985, B, F + 0.006);
  });
  m.scope("window", () => {
    const pane = (a: number, b: number) => {
      m.slab("sash", [[c.X(a), 2.03, s * (F + 0.004)], [c.X(b), 2.03, s * (F + 0.004)], [c.X(b), 3.02, s * (F + 0.004)], [c.X(a), 3.02, s * (F + 0.004)]], [0, 0, -s * 0.02]);
      m.slab("glass", [[c.X(a + 0.022), 2.055, s * (F + 0.009)], [c.X(b - 0.022), 2.055, s * (F + 0.009)], [c.X(b - 0.022), 2.995, s * (F + 0.009)], [c.X(a + 0.022), 2.995, s * (F + 0.009)]], [0, 0, -s * 0.004]);
    };
    m.scope("rear pane", () => pane(7.915, 8.3));
    m.scope("front pane", () => pane(8.345, 8.735));
    // the slanted cheeks' panes
    for (const [a, b] of [[x0, f0], [x1, f1]] as const) {
      const dx = b - a, dz = F - B, l = Math.hypot(dx, dz);
      const n: Vec3 = [(-Math.sign(dx) * dz) / l, 0, (s * Math.abs(dx)) / l];
      const p = (t: number, y: number, o: number): Vec3 => [c.X(a + dx * t) + n[0] * o, y, s * (B + dz * t) + n[2] * o];
      m.slab("glass", [p(0.24, 2.05, 0.006), p(0.9, 2.05, 0.006), p(0.9, 3.0, 0.006), p(0.24, 3.0, 0.006)], [-n[0] * 0.012, 0, -n[2] * 0.012]);
    }
  });
}

/** The arched roof: half its section from the eaves to the crown (z, y). */
const ROOF: Pt[] = [[1.5, 3.3], [1.475, 3.41], [1.39, 3.51], [1.22, 3.605], [0.97, 3.685], [0.66, 3.745], [0.33, 3.787], [0, 3.8]];
const roofRing = (dy = 0, k = 1): Ring => [...ROOF.map(([z, y]): Pt => [-z * k, y + dy]), ...ROOF.slice(0, -1).reverse().map(([z, y]): Pt => [z * k, y + dy])];

function roofWork(c: Coach): void {
  const m = c.m;
  m.scope("seams", () => {
    for (let x = 1.5; x < 9.8; x += 1.02) {
      const r = roofRing(0.009, 1.004);
      m.sweep("roofSeam", "x", r, c.X(x), r, c.X(x + 0.03));
    }
  });
  m.scope("eaves", () => { for (const s of [-1, 1]) { const e = ngon(6, 0.03, 0, s * 1.49, 3.31); m.sweep("roof", "x", e, c.X(0.53), e, c.X(10.03)); } });
  // the boarded gables under the arch, and the platform's ceiling
  m.scope("gables", () => {
    for (const [x, e] of [[0.52, -1], [10.04, 1]] as const) {
      const g = roofRing(0, 0.965).map(([z, y]): Vec3 => [c.X(x) + e * 0.006, 3.3 + e * 0.02 + (y - 3.3) * (e < 0 ? 0.95 : 0.88), z]);
      m.slab("green", g, [-e * 0.02, 0, 0]);
    }
    block(m, "post", c.X(9.12), c.X(9.98), 3.27, 3.296, -1.42, 1.42);
  });
  m.scope("chimney", () => {
    const x = c.X(6.7);
    const o = (r: number): Ring => ccw(ngon(12, r, 0, x, 0));
    m.prism("roof", o(0.27), 3.74, 3.93);
    m.prism("iron", o(0.29), 3.93, 3.95);
    m.loft("iron", o(0.2), 3.95, o(0.085), 4.22);
    m.prism("iron", o(0.075), 4.22, 4.36);
    // the wind cap: a dished plate across the pipe
    m.loft("iron", o(0.07), 4.35, o(0.19), 4.42);
    m.prism("iron", o(0.186), 4.418, 4.43);
  });
}

/** The open platform: its rail, the thin roof posts, handrails, steps and the end wall's door. */
function platform(c: Coach, body: Volume): void {
  const m = c.m;
  const [XR, TOP, LOW] = [c.X(9.92), 2.25, 1.15];
  m.scope("railings", () => {
    for (const z of [-1.2, 1.2]) block(m, "iron", XR - 0.03, XR + 0.03, LOW, TOP - 0.03, z - 0.022, z + 0.022);
    for (const z of [-0.42, 0.42]) block(m, "iron", XR - 0.018, XR + 0.026, LOW, TOP - 0.03, z - 0.024, z + 0.024);
    block(m, "iron", XR - 0.04, XR + 0.04, TOP - 0.03, TOP, -1.23, 1.23);
    for (const s of [-1, 1]) {
      block(m, "iron", XR - 0.01, XR + 0.01, 1.66, 1.71, ...side(s, 0.45, 1.17));
      rods(m, "signalRed", [[XR + 0.012, 1.65, s * 0.98], [XR + 0.012, 1.73, s * 0.98]], 0.03, 4);
      // the thin rod up to the roof, and the bowed handrail at the corner
      rods(m, "iron", [[XR, TOP, s * 1.2], [XR, 3.3, s * 1.2]], 0.02, 6);
      rods(m, "iron", [[XR, TOP - 0.015, s * 1.22], [XR, TOP - 0.06, s * 1.31], [XR, 1.36, s * 1.34], [XR, 1.23, s * 1.31], [XR, 1.21, s * 1.21]], 0.017, 5);
      // the handrail on the van's corner
      rods(m, "iron", [[c.X(9.05), 1.42, s * (HW + 0.02)], [c.X(9.05), 1.45, s * (HW + 0.075)], [c.X(9.05), 2.1, s * (HW + 0.075)], [c.X(9.05), 2.13, s * (HW + 0.02)]], 0.014, 5);
    }
    block(m, "iron", XR - 0.012, XR + 0.012, 1.66, 1.71, -0.39, 0.39);
    // the brake valve's lever, its two grips red
    rods(m, "iron", [[XR, TOP, 0.42], [XR, TOP + 0.09, 0.42]], 0.018, 5);
    rods(m, "iron", [[XR, TOP + 0.09, 0.62], [XR, TOP + 0.1, 0.3]], 0.014, 5);
    rods(m, "signalRed", [[XR, TOP + 0.08, 0.63], [XR, TOP + 0.26, 0.63]], 0.024, 5);
    rods(m, "signalRed", [[XR, TOP + 0.1, 0.3], [XR, TOP + 0.105, 0.16]], 0.022, 5);
  });
  m.scope("steps", () => {
    for (const s of [-1, 1]) {
      block(m, "tread", c.X(9.13), c.X(9.93), 0.775, 0.835, ...side(s, 1.0, 1.44));
      block(m, "tread", c.X(9.08), c.X(9.96), 0.43, 0.475, ...side(s, 1.14, 1.47));
      for (const x of [9.2, 9.82]) {
        rods(m, "iron", [[c.X(x), 0.8, s * 1.1], [c.X(x), 0.44, s * 1.22]], 0.022, 4);
        rods(m, "iron", [[c.X(x), 0.44, s * 1.2], [c.X(x), 0.42, s * 1.42]], 0.018, 4);
      }
    }
  });
  m.scope("end door", () => {
    c.door(body, 1, { x0: -0.4, y0: 1.2, x1: 0.4, y1: 3.3 }, "green", { end: true });
    m.scope("window", () => c.window(body, 1, { x0: -0.3, y0: 2.3, x1: 0.3, y1: 3.2 }, { end: true, fw: 0.06 }));
    for (const z of [-0.45, 0.45]) block(m, "post", c.X(9.1), c.X(9.13), 1.205, 3.265, z - 0.04, z + 0.04);
  });
}

/** An end wall's boards, at Factory x `x`, facing e. */
function endBoards(c: Coach, x: number, e: number, skip: number): void {
  const p: Vec3[] = [];
  for (let y = FOOT + BOARD; y < 3.25; y += BOARD)
    for (const [a, b] of skip ? [[-1.33, -skip], [skip, 1.33]] : [[-1.33, 1.33]]) {
      if (e > 0 && y < 1.22) continue;
      p.push([x, y, a!], [x, y, b!], [x, y + 0.013, b!], [x, y, a!], [x, y + 0.013, b!], [x, y + 0.013, a!]);
    }
  c.m.facets("seam", p, [e, 0, 0]);
}

/** Buffers, headstock, coupling and brake hoses on end e. */
function endGear(c: Coach, e: number): void {
  const m = c.m;
  const [head, beam] = e > 0 ? [10.5, 10.06] : [0, 0.5];
  m.scope("buffers", () => c.buffers(e, head, beam));
  m.scope("coupling", () => c.coupling(e, head - e * 0.12, beam));
  m.scope("headstock", () => {
    const [a, b] = [c.X(beam), c.X(beam - e * 0.1)].sort((p, q) => p - q) as [number, number];
    block(m, "underframe", a, b, 0.82, e > 0 ? 1.18 : 1.1, -1.33, 1.33);
    for (const z of [-0.875, 0.875]) {
      const r = ngon(10, 0.17, 0, z, 1.0);
      m.sweep("bogie", "x", r, c.X(beam) - e * 0.01, r, c.X(beam) + e * 0.03);
    }
  });
  m.scope("hoses", () => {
    const x = (d: number) => c.X(beam) + e * d;
    for (const z of [-0.36, 0.36]) {
      const k = Math.sign(z);
      rods(m, "signalRed", [[x(0), 0.9, z], [x(0.1), 0.9, z]], 0.035, 5);
      rods(m, "hose", [[x(0.1), 0.9, z], [x(0.2), 0.78, z + k * 0.04], [x(0.19), 0.56, z + k * 0.04], [x(0.1), 0.42, z - k * 0.06], [x(0.05), 0.4, z - k * 0.2]], 0.026, 5);
      rods(m, "signalRed", [[x(0.05), 0.4, z - k * 0.2], [x(0.04), 0.41, z - k * 0.27]], 0.032, 5);
    }
    // the screw coupling hanging from the hook
    rods(m, "steel", [[x(0.24), 0.86, -0.06], [x(0.2), 0.5, -0.05], [x(0.2), 0.5, 0.05], [x(0.24), 0.86, 0.06]], 0.02, 5);
  });
}

/** The frame, the running gear beyond the kit's axles, the brake gear, boxes and the side footboards. */
function underneath(c: Coach): void {
  const m = c.m;
  m.scope("solebars", () => {
    block(m, "underframe", c.X(0.62), c.X(9.12), 0.93, 1.03, -1.3, 1.3);
    for (const s of [-1, 1]) {
      onSide(c, "underframe", s, 0.605, 9.955, 0.785, 0.94, 1.1, 1.18);
      onSide(c, "underframe", s, 0.61, 9.95, 0.782, 0.815, 1.02, 1.21);
      block(m, "underframe", c.X(0.6), c.X(9.96), 0.77, 0.935, ...side(s, 0.22, 0.3));
    }
    for (const x of [3.2, 5.0, 6.7]) block(m, "underframe", c.X(x), c.X(x + 0.1), 0.8, 0.935, -1.1, 1.1);
  });
  m.scope("axle guards", () => {
    for (const xa of [1.9, 8.1])
      for (const s of [-1, 1]) {
        const X = c.X(xa);
        // the W-iron: two raking legs either side of the box, tied below it
        for (const d of [-1, 1]) {
          const leg: Ring = [[X + d * 0.19, 0.24], [X + d * 0.25, 0.24], [X + d * 0.42, 0.79], [X + d * 0.23, 0.79]];
          m.sweep("bogie", "z", leg, ...((z: [number, number]) => [z[0], leg, z[1]] as const)(side(s, 0.828, 0.858)));
          // the spring's shackle and its bracket on the solebar
          const br: Ring = [[X + d * 0.72, 0.788], [X + d * 1.04, 0.788], [X + d * 0.92, 0.6], [X + d * 0.84, 0.6]];
          m.sweep("bogie", "z", br, ...((z: [number, number]) => [z[0], br, z[1]] as const)(side(s, 0.995, 1.08)));
          const shoe: Ring = [[X + d * 0.515, 0.36], [X + d * 0.565, 0.36], [X + d * 0.565, 0.62], [X + d * 0.52, 0.62]];
          m.sweep("bogie", "z", shoe, ...((z: [number, number]) => [z[0], shoe, z[1]] as const)(side(s, 0.66, 0.79)));
        }
        onSide(c, "bogie", s, xa - 0.27, xa + 0.27, 0.2, 0.245, 0.826, 0.875);
        // the spring buckle and the axle box with its round cover
        onSide(c, "bogie", s, xa - 0.06, xa + 0.06, 0.64, 0.86, 0.88, 1.09);
        onSide(c, "bogie", s, xa - 0.17, xa + 0.17, 0.36, 0.63, 1.065, 1.13);
        const cap = ngon(10, 0.115, 0, X, 0.49), nut = ngon(6, 0.05, 0, X, 0.49);
        const [a, b] = side(s, 1.1, 1.19);
        m.sweep("steel", "z", cap, a, cap, b);
        const [a2, b2] = side(s, 1.15, 1.215);
        m.sweep("bogie", "z", nut, a2, nut, b2);
      }
  });
  m.scope("brake gear", () => {
    const res = ngon(12, 0.17, 0, -0.55, 0.62), bc = ngon(12, 0.17, 0, 0.45, 0.62);
    m.sweep("underframe", "x", res, c.X(5.3), res, c.X(6.3));
    m.sweep("underframe", "x", bc, c.X(5.9), bc, c.X(6.5));
    for (const [a, b] of [[2.46, 5.9], [7.54, 6.5]] as const) rods(m, "iron", [[c.X(a), 0.42, 0.45], [c.X(b), 0.62, 0.45]], 0.025, 5);
    for (const xa of [1.9, 8.1]) for (const d of [-0.56, 0.56]) rods(m, "iron", [[c.X(xa + d), 0.42, -0.72], [c.X(xa + d), 0.42, 0.72]], 0.03, 5);
  });
  m.scope("boxes", () => {
    // the slatted battery box under the baggage room (native columns 27..37)
    // on the right side only, as photographed
    onSide(c, "underframe", 1, 2.55, 3.75, 0.36, 0.8, 0.6, 1.1);
    for (let k = 0; k < 4; k++) onSide(c, "bogie", 1, 2.53, 3.77, 0.4 + k * 0.1, 0.45 + k * 0.1, 1.09, 1.125);
  });
  m.scope("footboards", () => {
    for (const s of [-1, 1]) {
      onSide(c, "tread", s, 4.05, 5.65, 0.5, 0.545, 1.17, 1.45);
      for (const x of [4.35, 5.35]) {
        rods(m, "iron", [[c.X(x), 0.86, s * 1.14], [c.X(x), 0.51, s * 1.22]], 0.024, 4);
        rods(m, "iron", [[c.X(x), 0.51, s * 1.18], [c.X(x), 0.49, s * 1.43]], 0.018, 4);
      }
    }
  });
}

function dskCoach(): Coach {
  return new Coach(
    {
      green: { color: "#1c4638", roughness: 0.6 },
      post: { color: "#1f5040", roughness: 0.6 },
      brace: { color: "#2b5f4f", roughness: 0.55 },
      glass: { color: "#2a3133", metallic: 0.2, roughness: 0.15, glass: true },
      seam: { color: "#0e271f", roughness: 0.9 },
      frame: { color: "#1e4c3d", roughness: 0.6 },
      hood: { color: "#365d5a", roughness: 0.5 },
      roof: { color: "#737b80", roughness: 0.6 },
      roofSeam: { color: "#666e73", roughness: 0.65 },
      sash: { color: "#c9bf86", roughness: 0.6 },
      blind: { color: "#dcdcbc", roughness: 0.4, glass: true },
      curtain: { color: "#6a5646", roughness: 0.4, glass: true },
      frosted: { color: "#a9b0ae", roughness: 0.4, glass: true },
      floor: { color: "#6a5a49", roughness: 0.85 },
      tread: { color: "#6b6156", roughness: 0.9 },
      iron: { color: "#202224", roughness: 0.7 },
      hose: { color: "#17181a", roughness: 0.9 },
      signalRed: { color: "#d8321f", roughness: 0.5 },
      marking: { color: "#eef0ea", roughness: 0.5 },
      underframe: { color: "#26241f", roughness: 0.85 },
      bogie: { color: "#332d29", roughness: 0.85 },
      spring: { color: "#4a4038", roughness: 0.8 },
      steel: { color: "#4a413b", metallic: 0.1, roughness: 0.7 },
      wheel: { color: "#5a4a3f", roughness: 0.8 },
    },
    5.25,
  );
}

/** The van's solids: the body, the roof over body and platform, the platform. */
function dskVolumes(roofSection: Ring): { body: Volume; roof: Volume; floor: Volume } {
  const body: Volume = {
    name: "body",
    section: [[HW, FOOT], [-HW, FOOT], [-HW, EAVE], [HW, EAVE]],
    plan: [[0.6, HW], [9.1, HW]],
    bands: [[FOOT, EAVE, "green"]],
    endPaint: "green",
  };
  const roof: Volume = { name: "roof", section: roofSection as Pt[], plan: [[0.52, 1.5], [10.04, 1.5]], bands: [[3.3, 3.9, "roof"]] };
  const floor: Volume = {
    name: "platform",
    section: [[HW, 0.94], [-HW, 0.94], [-HW, 1.2], [HW, 1.2]],
    plan: [[9.1, HW], [9.97, HW]],
    bands: [[0.94, 1.155, "underframe"], [1.155, 1.2, "floor"]],
  };
  return { body, roof, floor };
}

export function csdDsk(): MeshBuilder {
  const c = dskCoach();
  const m = c.m;
  const { body, roof, floor } = dskVolumes(roofRing());
  m.scope("body", () => {
    m.scope("van", () => c.volume(body));
    m.scope("roof", () => { c.volume(roof); });
    m.scope("roof fittings", () => roofWork(c));
    m.scope("platform", () => c.volume(floor));
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideWork(c, body, s));
    m.scope("duckets", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => ducket(c, s)); });
  });
  m.scope("rear end", () => {
    m.scope("boards", () => endBoards(c, c.X(0.6) - 0.008, -1, 0));
    m.scope("end framing", () => {
      // the two wall posts, and their heads on the gable
      for (const z of [-0.55, 0.55]) block(m, "post", c.X(0.505), c.X(0.61), 1.198, 3.395, z - 0.05, z + 0.05);
      for (const z of [-0.55, 0.55]) block(m, "post", c.X(0.495), c.X(0.53), 3.4, 3.62, z - 0.05, z + 0.05);
      block(m, "green", c.X(0.57), c.X(0.61), 1.02, 1.19, -1.36, 1.36);
      for (const s of [-1, 1]) block(m, "post", c.X(0.575), c.X(0.61), 1.2, 3.29, ...side(s, 1.34, 1.415));
      rods(m, "signalRed", [[c.X(0.56), 1.62, 0.85], [c.X(0.56), 1.7, 0.85]], 0.035, 4);
      rods(m, "signalRed", [[c.X(0.56), 1.62, -0.85], [c.X(0.56), 1.7, -0.85]], 0.035, 4);
    });
    endGear(c, -1);
  });
  m.scope("front end", () => {
    m.scope("boards", () => endBoards(c, c.X(9.1) + 0.008, 1, 0.5));
    m.scope("end framing", () => { for (const s of [-1, 1]) block(m, "post", c.X(9.09), c.X(9.125), 1.205, 3.265, ...side(s, 1.34, 1.415)); });
    platform(c, body);
    endGear(c, 1);
  });
  m.scope("underframe", () => underneath(c));
  m.scope("running gear", () => {
    m.scope("axle 1", () => c.axle(1.9, 0.5, 0.8));
    m.scope("axle 2", () => c.axle(8.1, 0.5, 0.8));
  });
  return m;
}

/**
 * What the distant model is made of (coachLod in lodClassic.ts records these calls): the solids under
 * a roof of fewer facets, the windows with each ducket's glass, and the axles.
 */
export function csdDskFar(): MeshBuilder {
  const c = dskCoach();
  const arch: Pt[] = [[1.5, 3.3], [1.39, 3.51], [0.8, 3.8]];
  const { body, roof, floor } = dskVolumes([...arch.map(([z, y]): Pt => [-z, y]), ...arch.map(([z, y]): Pt => [z, y]).reverse()]);
  for (const v of [body, roof, floor]) c.volume(v);
  for (const s of [1, -1])
    for (const b of [px([8, 10, 15, 20], H), px([29, 10, 36, 20], H), { x0: 7.7, y0: 2.05, x1: 8.95, y1: 3 }]) c.window(body, s, b);
  c.axle(1.9, 0.5, 0.8);
  c.axle(8.1, 0.5, 0.8);
  return c.m;
}
