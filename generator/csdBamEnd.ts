// The ends of the CSD Bam (csdBam.ts), both alike: the sides drawn in over the doors, then a broad rounded
// end under a roof rounded down to it on all sides. Two flat windows and the end door's small one in the
// face, a blind recessed panel round each corner, the folded gangway plates before the door, and a deep
// rounded apron from the buffer beam nearly to the rails.
//
// Read through the cameras of csdBam.ts (metres, lat from the centre line, y over the rail):
//   half width 1.36 at |x| 9.29, 1.20 at 10.01, 1.14 at 10.145, 0.86 at 10.32, 0.43 at 10.40; the tip 10.42
//   end windows lat 0.438..0.864, y 2.08..2.90; the corner's panel to |x| 10.145, y 2.05..2.89
//   door window +-0.198, y 2.49..2.90; its frame +-0.278, up to 3.085
//   gangway plates lat -0.30..0.35, y 1.79..2.45; the folded bridge under them, y 1.175..1.79
//   buffer beam y 0.90..1.15; buffers lat 0.875, y 1.01, the heads 0.46 by 0.35 m
//   tail lamps lat 0.87, y 1.48, 0.21 m across; the red's foot 0.857; the apron's foot 0.42

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { CabNose, type NoseLayer, type Pt } from "./cabNose.ts";
import { strokeText } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** |x| of the end's tip, how far behind it the face meets the body, and the body's half width there. */
export const TIP = 10.42, JOIN = 0.39, JOIN_HALF = 1.195;
/** The apron's foot, the foot of the red round the end, the white line under the windows, the eaves. */
export const FOOT = 0.42, RED_FOOT = 0.857, WHITE0 = 1.95, CREAM0 = 2.06, EAVES = 3.07;
/** The plan's corner: radius across, depth along the car, and the face's bulge. */
export const CORNER = 0.845, CORNER_DEPTH = 0.36, BULGE = 0.018;
/** The apron tucked in to its foot: the half width's share by height. */
export const TUCK: Pt[] = [[FOOT, 0.9], [0.47, 0.94], [0.55, 0.972], [0.66, 0.992], [RED_FOOT, 1], [EAVES, 1]];
export const PROFILE: Pt[] = [[FOOT, 0.13], [0.47, 0.075], [0.55, 0.034], [0.66, 0.01], [RED_FOOT, 0], [1.2, 0], [EAVES, 0.02]];

export const at = (t: Pt[], y: number): number => {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) if (y <= t[i]![0]) return t[i - 1]![1] + ((y - t[i - 1]![0]) / (t[i]![0] - t[i - 1]![0])) * (t[i]![1] - t[i - 1]![1]);
  return t[t.length - 1]![1];
};

/** The row the red starts on, where the skin's scan for the paint's edge ends: any higher leaves slivers of red without area. */
const PAINT_ROW = RED_FOOT - 1.6e-7;
const LAYERS: NoseLayer[] = [
  { mat: "red", where: { y: [RED_FOOT, WHITE0] }, inside: (q) => q.y >= RED_FOOT && q.y <= WHITE0 },
  { mat: "white", where: { y: [WHITE0, CREAM0] }, inside: (q) => q.y >= WHITE0 && q.y <= CREAM0 },
  { mat: "cream", where: { y: [CREAM0, EAVES] }, inside: (q) => q.y >= CREAM0 },
];

const round = (n: number, r: number, z: number, y: number): Ring => ngon(n, r, Math.PI / n, z, y);

/** A strip w wide on the skin through the points, cut finely enough to follow it. */
function strip(n: CabNose, mat: string, pts: Pt[], w: number, proud = 0.004): void {
  for (let j = 0; j + 1 < pts.length; j++) {
    const [a, b] = [pts[j]!, pts[j + 1]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const k = Math.max(1, Math.ceil(len / 0.25)), nx = (-(b[1] - a[1]) / len) * (w / 2), ny = ((b[0] - a[0]) / len) * (w / 2);
    const p = (t: number, s: number): Pt => [a[0] + (b[0] - a[0]) * t + s * nx, a[1] + (b[1] - a[1]) * t + s * ny];
    const tris: Pt[] = [];
    for (let i = 0; i < k; i++) tris.push(p(i / k, -1), p((i + 1) / k, -1), p((i + 1) / k, 1), p(i / k, -1), p((i + 1) / k, 1), p(i / k, 1));
    n.decal(mat, tris, proud);
  }
}

/** A panel laid on the skin over lat l0..l1, y0..y1, in columns that follow the curve. */
function patch(n: CabNose, mat: string, l0: number, l1: number, y0: number, y1: number, proud: number): void {
  const k = Math.max(2, Math.round(Math.abs(l1 - l0) / 0.09));
  const tris: Pt[] = [];
  for (let i = 0; i < k; i++) {
    const [a, b] = [l0 + ((l1 - l0) * i) / k, l0 + ((l1 - l0) * (i + 1)) / k];
    tris.push([a, y0], [b, y0], [b, y1], [a, y0], [b, y1], [a, y1]);
  }
  n.decal(mat, tris, proud);
}

/** One end: +1 at +X, -1 at -X. */
export function bamEnd(m: MeshBuilder, e: number): void {
  const n = new CabNose(m, {
    e, xTip: TIP, dJoin: JOIN, dSide: JOIN - 0.004, profile: PROFILE, half: TUCK.map(([y, k]): Pt => [y, k * JOIN_HALF]), corner: [[FOOT, CORNER]], cornerDepth: [[FOOT, 0.25], [RED_FOOT, CORNER_DEPTH]],
    bulge: BULGE, rows: [FOOT, 0.47, 0.55, 0.66, PAINT_ROW, EAVES], base: "apron", layers: LAYERS, cols: [2, 8, 1, 1], tolerance: 0.02, capBottom: "underframe", capTop: "cream",
  });
  const X = (d: number) => e * (TIP - d);
  /** A point at lat (viewer's right), y, `out` before the face's centre line. */
  const p = (lat: number, y: number, out: number): Vec3 => [e * (TIP - at(PROFILE, y) + out), y, -e * lat];
  const bar = (mat: string, d0: number, d1: number, ring: Ring, ring2: Ring): void => {
    if (X(d0) < X(d1)) m.sweep(mat, "x", ring, X(d0), ring2, X(d1));
    else m.sweep(mat, "x", ring2, X(d1), ring, X(d0));
  };
  const slab = (mat: string, d0: number, d1: number, y0: number, y1: number, l0: number, l1: number): void =>
    block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(-e * l0, -e * l1), Math.max(-e * l0, -e * l1));

  m.scope("skin", () => n.draw());
  m.scope("end windows", () => {
    for (const [i, k] of [-1, 1].entries()) m.scope(`window ${i + 1}`, () => {
      m.scope("frame", () => patch(n, "seam", k * 0.43, k * 0.872, 2.072, 2.908, 0.005));
      m.scope("glass", () => patch(n, "glass", k * 0.442, k * 0.86, 2.084, 2.896, 0.009));
    });
  });
  // the blind panel round each corner, sunk in the prototype: its edge drawn in shadow
  m.scope("corner panels", () => {
    for (const k of [-1, 1]) {
      patch(n, "creamSeam", k * 0.905, k * 1.155, 2.05, 2.893, 0.004);
      patch(n, "creamPanel", k * 0.917, k * 1.147, 2.064, 2.879, 0.007);
    }
  });
  m.scope("window bars", () => {
    for (const k of [-1, 1]) {
      strip(n, "sashGrey", [[k * 0.445, 2.375], [k * 0.857, 2.375]], 0.016, 0.013);
      // the cream ledge under each window
      strip(n, "creamSeam", [[k * 0.425, 2.062], [k * 0.877, 2.062]], 0.014);
    }
  });
  m.scope("end door", () => {
    m.scope("window", () => {
      m.scope("frame", () => patch(n, "seam", -0.206, 0.206, 2.482, 2.908, 0.005));
      m.scope("glass", () => patch(n, "glass", -0.194, 0.194, 2.494, 2.896, 0.009));
    });
    m.scope("outline", () => { for (const k of [-1, 1]) strip(n, "creamSeam", [[k * 0.278, CREAM0], [k * 0.278, 3.05]], 0.016); strip(n, "creamSeam", [[-0.286, 3.05], [0.286, 3.05]], 0.012); });
    m.scope("posts", () => {
      // the raised posts and head of the door's frame, and the latches on them
      for (const k of [-1, 1]) slab("cream", 0.1, -0.012, 2.065, 3.045, Math.min(k * 0.285, k * 0.335), Math.max(k * 0.285, k * 0.335));
      for (const k of [-1, 1]) slab("rail", 0.02, -0.07, 2.16, 2.26, Math.min(k * 0.36, k * 0.4), Math.max(k * 0.36, k * 0.4));
    });
  });
  m.scope("gangway", () => {
    const plate = (pts: Pt[], o0: number, o1: number): void => m.slab("black", pts.map(([l, y]): Vec3 => p(l, y, y < 1.5 ? o1 : o0)), [-e * 0.03, 0, 0]);
    m.scope("flap 1", () => plate([[-0.3, 1.76], [0.022, 1.76], [0.022, 2.45], [-0.3, 2.45]], 0.075, 0.075));
    m.scope("flap 2", () => plate([[0.036, 1.76], [0.35, 1.76], [0.35, 2.45], [0.036, 2.45]], 0.075, 0.075));
    m.scope("bridge", () => plate([[-0.38, 1.175], [0.38, 1.175], [0.43, 1.24], [0.4, 1.585], [0.32, 1.79], [-0.32, 1.79], [-0.4, 1.585], [-0.43, 1.24]], 0.125, 0.165));
    m.scope("slots", () => { for (const l of [-0.14, 0.19]) { const [a, b, c, d] = [p(l - 0.05, 1.85, 0.079), p(l + 0.05, 1.85, 0.079), p(l + 0.05, 1.94, 0.079), p(l - 0.05, 1.94, 0.079)]; m.facets("steelDark", [a, b, c, a, c, d], [e, 0, 0]); }; });
    m.scope("flap hinges", () => { for (const y of [2.3]) for (const l of [-0.32, 0.37]) slab("steelDark", 0.02, -0.075, y - 0.035, y + 0.035, l - 0.018, l + 0.018); });
    // the brackets that carry the folded bridge
    m.scope("brackets", () => {
      for (const l of [-0.24, 0.24]) {
        slab("steelDark", 0.02, -0.19, 1.12, 1.18, l - 0.025, l + 0.025);
        slab("steelDark", -0.168, -0.19, 1.12, 1.4, l - 0.025, l + 0.025);
      }
    });
  });
  m.scope("lamps", () => {
    for (const [i, z] of [-0.87, 0.87].entries()) m.scope(`lamp ${i + 1}`, () => {
      const y = 1.48;
      bar("red", 0.36, -0.045, round(10, 0.1, z, y), round(10, 0.1, z, y));
      bar("rail", -0.03, -0.06, round(10, 0.112, z, y), round(10, 0.108, z, y));
      bar("lampRed", -0.055, -0.068, round(10, 0.088, z, y), round(10, 0.078, z, y));
    });
    // the irons for the end signals above them
    m.scope("signal irons", () => { for (const l of [-0.61, 0.61]) slab("red", 0.05, -0.06, 1.655, 1.715, l - 0.03, l + 0.03); });
  });
  m.scope("lettering", () => {
    // the mass table, the maker's and the works' marks, at the viewer's left of the bridge
    const text = (t: string, lat: number, y: number, h: number, wide: number): void => {
      const w = h * wide, gap = h * 0.16, step = w + gap;
      n.decal("marking", strokeText(t, lat - (t.length * step - gap) / 2, y, h, w, gap, false, h * 0.15), 0.005);
    };
    text("NATR.", -0.54, 1.815, 0.032, 0.45);
    for (let k = 0; k < 3; k++) strip(n, "marking", [[-0.655, 1.78 - k * 0.036], [-0.61 + k * 0.012, 1.78 - k * 0.036]], 0.016);
    for (const l of [-0.555, -0.51, -0.465]) strip(n, "marking", [[l, 1.691], [l, 1.793]], 0.005, 0.005);
    for (const y of [1.688, 1.724, 1.76]) strip(n, "marking", [[-0.66, y], [-0.42, y]], 0.004, 0.006);
    text("PUR", -0.54, 1.65, 0.026, 0.5);
    text("9b", -0.54, 1.592, 0.036, 0.5);
    strip(n, "marking", [[-0.575, 1.582], [-0.505, 1.582], [-0.505, 1.637], [-0.575, 1.637], [-0.575, 1.582]], 0.006, 0.005);
    for (const [a, b] of [[-0.675, -0.61], [-0.595, -0.575], [-0.56, -0.415]] as Pt[]) strip(n, "marking", [[a, 1.553], [b, 1.553]], 0.017);
  });
  m.scope("headstock", () => {
    slab("apron", 0.3, -0.05, 0.85, 1.15, -1.0, 1.0);
    // the plug and the cable socket on its face
    bar("rail", -0.045, -0.085, round(10, 0.055, e * 0.33, 1.02), round(10, 0.055, e * 0.33, 1.02));
    bar("steelDark", -0.045, -0.12, round(6, 0.06, -e * 0.36, 0.98), round(6, 0.05, -e * 0.36, 0.98));
  });
  endGear(m, e, bar);
}

/** Buffers, the screw coupling, the hoses and the heating pipe. */
function endGear(m: MeshBuilder, e: number, bar: (mat: string, d0: number, d1: number, ring: Ring, ring2: Ring) => void): void {
  const X = (d: number) => e * (TIP - d);
  m.scope("buffers", () => {
    for (const [i, z] of [-0.875, 0.875].entries()) m.scope(`buffer ${i + 1}`, () => {
      const y = 1.01;
      // a wide head with cut corners
      const head = (w: number, h: number): Ring => [[z - w, y - h * 0.5], [z - w * 0.62, y - h], [z + w * 0.62, y - h], [z + w, y - h * 0.5], [z + w, y + h * 0.5], [z + w * 0.62, y + h], [z - w * 0.62, y + h], [z - w, y + h * 0.5]];
      bar("bufferBlack", -0.64, -0.68, head(0.23, 0.175), head(0.222, 0.168));
      m.scope("plate", () => block(m, "stock", Math.min(X(-0.045), X(-0.075)), Math.max(X(-0.045), X(-0.075)), y - 0.125, y + 0.125, z - 0.17, z + 0.17));
      m.scope("stock", () => { bar("stock", -0.07, -0.4, round(10, 0.105, z, y), round(10, 0.1, z, y)); });
      m.scope("plunger", () => bar("bufferBlack", -0.38, -0.645, round(8, 0.088, z, y), round(8, 0.088, z, y)));
      m.scope("grab iron", () => {
        const q = (d: number, dy: number, l: number): Vec3 => [X(d), dy, Math.sign(z) * l];
        m.rod("rail", q(-0.03, 0.9, 0.7), q(-0.2, 0.8, 0.7), 0.012, 4, false);
        m.rod("rail", q(-0.2, 0.8, 0.7), q(-0.2, 0.8, 1.0), 0.012, 4);
        m.rod("rail", q(-0.2, 0.8, 1.0), q(-0.03, 0.9, 1.0), 0.012, 4, false);
      });
    });
  });
  m.scope("coupling", () => {
    const r = (y0: number, y1: number, w: number): Ring => [[-w, y0], [w, y0], [w, y1], [-w, y1]];
    bar("steelDark", -0.045, -0.09, r(0.88, 1.12, 0.13), r(0.88, 1.12, 0.13));
    bar("steelDark", -0.08, -0.36, r(0.93, 1.07, 0.035), r(0.94, 1.06, 0.035));
    bar("steelDark", -0.29, -0.36, r(1.05, 1.13, 0.035), r(1.05, 1.12, 0.03));
    for (const z of [-0.055, 0.055]) m.rod("steelDark", [X(-0.27), 1.0, z], [X(-0.22), 0.78, z], 0.02, 6);
    m.rod("steelDark", [X(-0.22), 0.78, -0.1], [X(-0.22), 0.78, 0.1], 0.032, 6);
    m.rod("steelDark", [X(-0.22), 0.78, 0], [X(-0.18), 0.6, 0], 0.03, 6);
    for (const z of [-0.06, 0.06]) m.rod("steelDark", [X(-0.19), 0.64, z], [X(-0.15), 0.42, z * 0.8], 0.017, 6);
    m.rod("steelDark", [X(-0.15), 0.42, -0.065], [X(-0.15), 0.42, 0.065], 0.022, 6);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) {
      const p = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z];
      m.rod("red", p(-0.04, 1.0, 0.56), p(-0.13, 0.98, 0.56), 0.035, 6);
      m.rod("red", p(-0.1, 1.0, 0.56), p(-0.11, 1.12, 0.54), 0.013, 4);
      const run = [p(-0.12, 0.98, 0.56), p(-0.22, 0.86, 0.57), p(-0.24, 0.66, 0.55), p(-0.16, 0.5, 0.49), p(-0.06, 0.44, 0.42)];
      for (let i = 0; i + 1 < run.length; i++) m.rod("hose", run[i]!, run[i + 1]!, 0.026, 5, false);
      m.rod("red", run[4]!, p(0.0, 0.42, 0.36), 0.034, 6);
    }
  });
  m.scope("heating pipe", () => {
    // the thick steam pipe at the viewer's left of the hook, its coupling hung up level over the rails
    const z = e * 0.26;
    m.rod("steelDark", [X(0.02), 0.8, z], [X(-0.13), 0.78, z], 0.05, 6);
    m.rod("hose", [X(-0.12), 0.8, z], [X(-0.16), 0.5, z - e * 0.03], 0.042, 6);
    m.rod("steelDark", [X(-0.16), 0.5, z - e * 0.03], [X(-0.12), 0.36, z + e * 0.03], 0.05, 6);
    m.rod("steelDark", [X(-0.12), 0.35, z], [X(-0.12), 0.34, z + e * 0.28], 0.045, 6);
  });
}
