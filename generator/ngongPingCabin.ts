// The Ngong Ping 360 cabin, Lantau (docs/models/world-cabins.md, "Ngong Ping 360"): a
// Leitner bicable cabin drawn from its own photographs instead of the cabin kit's tub.
//
// Measured by solving the cameras of seven photographs together (cars 105, 106, 59, 17, 60 and
// two unnumbered ones; 92 points, median error 2 px), in cabin heights H from the bottom frame
// to the tips of the corner posts:
//   half length 0.306 at the bottom, 0.386 at 0.46-0.52 H, 0.267 at the tips; half width 0.311,
//   0.407, 0.288; the hanger's foot at 0.99, its lower knuckle at 1.17, the bend at 1.38 and 0.286
//   out to the door side, the grip at 1.92, the track rope at 2.15; the drain pipe 0.125 below.
// On the end (cars 17 and 80 px/H): frame to 0.046, six louvres to 0.264, name band to 0.349,
// one pane to 0.73, the hooded vent to 0.855, the roof edge to 0.895.
//
// The game hangs the cabin at a rope 4.9 m and a sill 0.42 m over the underside, so H is 2.31 m
// (about 2.65 m on the real cabin beside its passengers): the pipe's foot is the underside, the
// sill comes out where the real one is, and the hanger is a tenth shorter than photographed.
//
// Axes as the kit's: the rope along x, the door (platform) side +z, y up.

import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { bar, disc } from "./cableCabins.ts";
import { strokeText } from "./strokeFont.ts";
import { LOD_GLASS, LOD_PALETTE, lodPolygon } from "./lodKit.ts";
import { lodBar } from "./lodAir.ts";

const ROPE = 4.9;
const HAUL = ROPE - 0.3;
const SILL = 0.42;
/** The top of the carriage's guard: the kit's datum for a carriage on this rope (cabinDatums). */
const TOP = ROPE + 0.545;
const H = 2.31;
const Y0 = 0.29;
const Y = (f: number): number => Y0 + f * H;
/** The hanger's heights: the foot on the roof and the grip at the haul rope, linear between. */
const HY = (f: number): number => Y(0.99) + ((f - 0.99) * (HAUL - Y(0.99))) / (1.916 - 0.99);

/** The barrel's inset from its widest line by height, in H: straight below, a soft belly, straight above. */
const BARREL: ReadonlyArray<readonly [number, number]> = [[0, 0.096], [0.4, 0.012], [0.46, 0.003], [0.52, 0], [0.58, 0.005], [0.65, 0.018], [0.73, 0.04], [1, 0.119]];
function inset(f: number): number {
  for (let i = 1; i < BARREL.length; i++) {
    const [f0, d0] = BARREL[i - 1]!, [f1, d1] = BARREL[i]!;
    if (f <= f1 + 1e-9) return d0 + ((d1 - d0) * (f - f0)) / (f1 - f0);
  }
  return BARREL[BARREL.length - 1]![1];
}
const X = (f: number): number => (0.386 - inset(f) * (f < 0.5 ? 0.84 : 1)) * H;
const Z = (f: number): number => (0.407 - inset(f)) * H;
/** A corner post's width on each face, how far it stands proud, and its outer radius. */
const POST = 0.125, PROUD = 0.018, ROUND = 0.075;

// the heights of the end's bands, in H
const F = { frame: 0.046, slats: 0.264, name: 0.349, head: 0.73, bar: 0.755, vent: 0.855, roof: 0.895 };

interface Face { axis: "x" | "z"; s: 1 | -1 }
const ENDS: readonly Face[] = [{ axis: "x", s: 1 }, { axis: "x", s: -1 }];
const BLIND: Face = { axis: "z", s: -1 };
const DOOR: Face = { axis: "z", s: 1 };
const nameOf = (q: Face): string => (q.axis === "x" ? (q.s > 0 ? "front end" : "rear end") : q.s > 0 ? "door side" : "blind side");
/** A point of a face: u along it, f up it, `out` off its plane. */
const at = (q: Face, u: number, f: number, out = 0): Vec3 => (q.axis === "x" ? [q.s * (X(f) + out), Y(f), u] : [u, Y(f), q.s * (Z(f) + out)]);
/** The face's half width, and the way its writing runs (+1: toward +u). */
const half = (q: Face, f: number): number => (q.axis === "x" ? Z(f) : X(f));
const reads = (q: Face): number => (q.axis === "x" ? -q.s : q.s);
const outward = (q: Face): Vec3 => (q.axis === "x" ? [q.s, 0, 0] : [0, 0, q.s]);

/** The heights a band is cut at so it follows the barrel. */
const cuts = (f0: number, f1: number): number[] => [f0, ...BARREL.map(([f]) => f).filter((f) => f > f0 + 0.004 && f < f1 - 0.004), f1];
type Edge = (f: number) => number;

/** A skin band of a face between the edges u0(f) and u1(f). */
function skin(m: MeshBuilder, mat: string, q: Face, f0: number, f1: number, u0: Edge, u1: Edge, out = 0): void {
  const c = cuts(f0, f1);
  for (let i = 1; i < c.length; i++) {
    const [a, b] = [c[i - 1]!, c[i]!];
    lodPolygon(m, mat, [at(q, u0(a), a, out), at(q, u1(a), a, out), at(q, u1(b), b, out), at(q, u0(b), b, out)], outward(q));
  }
}

/** A plate on a face: the skin band `out` proud, with its four edges down to `base`. */
function plate(m: MeshBuilder, mat: string, q: Face, f0: number, f1: number, u0: Edge, u1: Edge, out: number, base = -0.004): void {
  skin(m, mat, q, f0, f1, u0, u1, out);
  const along: Vec3 = q.axis === "x" ? [0, 0, 1] : [1, 0, 0];
  const c = cuts(f0, f1);
  for (let i = 1; i < c.length; i++) {
    const [a, b] = [c[i - 1]!, c[i]!];
    for (const [u, s] of [[u0, -1], [u1, 1]] as const) {
      lodPolygon(m, mat, [at(q, u(a), a, base), at(q, u(a), a, out), at(q, u(b), b, out), at(q, u(b), b, base)], [along[0] * s, 0, along[2] * s]);
    }
  }
  for (const [f, s] of [[f0, -1], [f1, 1]] as const) {
    lodPolygon(m, mat, [at(q, u0(f), f, base), at(q, u1(f), f, base), at(q, u1(f), f, out), at(q, u0(f), f, out)], [0, s, 0]);
  }
}

// --- lettering ----------------------------------------------------------------------

/** The four characters on the cabin (Ngong Ping, cable car) as polylines in a unit cell. */
const HAN: Record<string, ReadonlyArray<ReadonlyArray<readonly [number, number]>>> = {
  ngong: [[[0.22, 1], [0.78, 1], [0.78, 0.6], [0.22, 0.6], [0.22, 1]], [[0.22, 0.8], [0.78, 0.8]], [[0.42, 0.5], [0.14, 0.42], [0.14, 0.05], [0.42, 0.16]], [[0.56, 0], [0.56, 0.45], [0.88, 0.45], [0.88, 0.12], [0.74, 0.12]]],
  ping: [[[0.02, 0.65], [0.4, 0.65]], [[0.21, 0.95], [0.21, 0.16]], [[0, 0.1], [0.42, 0.2]], [[0.5, 0.92], [0.98, 0.92]], [[0.46, 0.42], [1, 0.42]], [[0.74, 0.92], [0.74, 0]], [[0.58, 0.8], [0.64, 0.58]], [[0.9, 0.8], [0.84, 0.58]]],
  cable: [[[0.2, 1], [0.06, 0.78], [0.3, 0.72], [0.06, 0.5], [0.38, 0.5]], [[0.22, 0.5], [0.22, 0]], [[0.1, 0.3], [0.03, 0.1]], [[0.32, 0.3], [0.38, 0.12]], [[0.72, 1], [0.48, 1], [0.48, 0.62], [0.98, 0.62]], [[0.48, 0.81], [0.7, 0.81]], [[0.8, 1], [0.78, 0.82], [0.98, 0.82]], [[0.52, 0.5], [0.94, 0.5], [0.94, 0.18], [0.52, 0.18], [0.52, 0.5]], [[0.52, 0.34], [0.94, 0.34]], [[0.62, 0.18], [0.46, 0]], [[0.8, 0.18], [0.8, 0.02], [1, 0.02]]],
  car: [[[0.08, 0.88], [0.92, 0.88]], [[0.2, 0.7], [0.8, 0.7], [0.8, 0.3], [0.2, 0.3], [0.2, 0.7]], [[0.2, 0.5], [0.8, 0.5]], [[0.04, 0.14], [0.96, 0.14]], [[0.5, 1], [0.5, 0]]],
};
function han(key: string, u0: number, v0: number, h: number, stroke: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const line of HAN[key]!) for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!].map(([u, v]) => [u0 + u * h, v0 + v * h] as const) as [readonly [number, number], readonly [number, number]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [dx, dy] = [((b[0] - a[0]) / l) * (stroke / 2), ((b[1] - a[1]) / l) * (stroke / 2)];
    const q: Array<[number, number]> = [[a[0] - dx - dy, a[1] - dy + dx], [a[0] - dx + dy, a[1] - dy - dx], [b[0] + dx + dy, b[1] + dy - dx], [b[0] + dx - dy, b[1] + dy + dx]];
    out.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
  }
  return out;
}
/** Writing on a face: triangles in metres, u the reading direction from `u`, v up from the height `f`. */
function write(m: MeshBuilder, mat: string, q: Face, tris: ReadonlyArray<readonly [number, number]>, u: number, f: number, out: number): void {
  m.facets(mat, tris.map(([a, b]) => at(q, u + reads(q) * a, f + b / H, out)), outward(q));
}

/** "Ngong Ping 360" as on the name band: the characters, the two words, the big figures blue to green. */
function logo(m: MeshBuilder, q: Face, out: number): void {
  const f = 0.284;
  const u = -reads(q) * 0.29;
  write(m, "lettering", q, han("ngong", 0, 0.057, 0.05, 0.0052), u, f, out);
  write(m, "lettering", q, han("ping", 0, 0, 0.05, 0.0052), u, f, out);
  write(m, "lettering", q, strokeText("NGONG", 0.062, 0.066, 0.041, 0.037, 0.009, false, 0.0062), u, f, out);
  write(m, "lettering", q, strokeText("PING", 0.062, 0, 0.053, 0.046, 0.011, false, 0.0085), u, f, out);
  [["3", "logoBlue"], ["6", "logoTeal"], ["0", "logoGreen"]].forEach(([c, mat], i) => write(m, mat!, q, strokeText(c!, 0.297 + i * 0.078, 0.006, 0.096, 0.078, 0, false, 0.0145), u, f, out));
}

// --- the body -----------------------------------------------------------------------

function posts(m: MeshBuilder): void {
  const levels = [0, 0.2, ...BARREL.slice(1).map(([f]) => f)];
  for (const sx of [1, -1]) for (const sz of [1, -1]) m.scope(`post ${sx > 0 ? "front" : "rear"} ${sz > 0 ? "door" : "blind"}`, () => {
    const ring = (f: number): Ring => {
      const [x, z] = [X(f) + PROUD, Z(f) + PROUD];
      const pts: Ring = [[x, z - POST]];
      for (let i = 0; i <= 4; i++) {
        const a = (i / 4) * (Math.PI / 2);
        pts.push([x - ROUND + ROUND * Math.cos(a), z - ROUND + ROUND * Math.sin(a)]);
      }
      pts.push([x - POST, z]);
      const r = pts.map(([px, pz]): [number, number] => [sx * px, sz * pz]);
      return sx * sz > 0 ? r.reverse() : r; // counter-clockwise from above
    };
    for (let i = 1; i < levels.length; i++) m.loft("post", ring(levels[i - 1]!), Y(levels[i - 1]!), ring(levels[i]!), Y(levels[i]!), i === levels.length - 1);
    m.cap("post", ring(0), Y(0), false);
    // the number at the head of the door-side posts, on the ends
    if (sz > 0) write(m, "numberBlue", { axis: "x", s: sx as 1 | -1 }, strokeText(NUMBER, -0.036, 0, 0.055, 0.032, 0.006, false, 0.009), Z(0.95) - 0.052, 0.945, PROUD + 0.003);
  });
}

/** The skin of one face behind its posts, bottom to roof edge. */
function base(m: MeshBuilder, q: Face): void {
  const e: Edge = (f) => half(q, f) - POST * 0.55;
  const l: Edge = (f) => -e(f);
  const s = (mat: string, f0: number, f1: number) => skin(m, mat, q, f0, f1, l, e);
  if (q === DOOR) {
    s("body", 0, F.name);
    s("glass", F.name, 0.8);
    s("body", 0.8, F.vent);
  } else {
    s("gap", 0, F.slats);
    s("body", F.slats, F.name);
    s("glass", F.name, F.head);
    s("frame", F.head, F.bar);
    s("glass", F.bar, F.vent);
  }
  s("rail", F.vent, F.roof);
}

/** A panelled face (both ends and the blind side): bottom rail, louvres, name band, pane, hooded vent. */
function panels(m: MeshBuilder, q: Face): void {
  const e: Edge = (f) => half(q, f) - POST + 0.03;
  const l: Edge = (f) => -e(f);
  plate(m, "post", q, 0, F.frame, l, e, 0.012);
  m.scope("louvres", () => {
    // each louvre a plate leaning out to its top edge, which the light picks out; a dark gap under it
    const n = 6, pitch = (F.slats - F.frame) / n;
    const up: Vec3 = [0, 1, 0];
    for (let i = 0; i < n; i++) {
      const [f0, f1] = [F.frame + i * pitch + 0.0105, F.frame + (i + 1) * pitch];
      const lip = i === n - 1 ? 0.014 : 0.004;
      const [lo, hi] = [0.003, 0.0145];
      const p = (f: number, out: number): Vec3[] => [at(q, l(f), f, out), at(q, e(f), f, out)];
      const face = (mat: string, a: Vec3[], b: Vec3[], nrm: Vec3) => lodPolygon(m, mat, [a[0]!, a[1]!, b[1]!, b[0]!], nrm);
      face("body", p(f0, lo), p(f1 - lip, hi), outward(q));
      face(i === n - 1 ? "edge" : "bodyEdge", p(f1 - lip, hi), p(f1, hi - 0.004), outward(q));
      face("body", p(f1, hi - 0.004), p(f1, -0.004), up);
      face("body", p(f0, lo), p(f0, -0.004), [0, -1, 0]);
    }
  });
  plate(m, "sill", q, F.name - 0.004, F.name + 0.004, l, e, 0.014);
  m.scope("hood", () => {
    // an awning over the vent: a sloped lid, a lip and a cheek at each end, upright from the pane's head
    const w: Edge = (f) => half(q, f) - POST + 0.012;
    const u = w(F.vent);
    const out = 0.15, th = 0.018;
    const lid = F.vent + 0.012, lip = F.vent - 0.012;
    const o = outward(q);
    const p = (uu: number, f: number, off: number): Vec3 => at(q, uu, f, off);
    lodPolygon(m, "hood", [p(-u, lid, -0.01), p(u, lid, -0.01), p(u, lip, out), p(-u, lip, out)], [0, 1, 0]);
    lodPolygon(m, "hood", [p(-u, lip, out), p(u, lip, out), p(u, lip - th / H, out), p(-u, lip - th / H, out)], o);
    lodPolygon(m, "hoodDark", [p(-u, lip - th / H, out), p(u, lip - th / H, out), p(u, lip - th / H, -0.004), p(-u, lip - th / H, -0.004)], [0, -1, 0]);
    for (const s of [-1, 1]) {
      const foot = F.head + 0.004;
      const plane = (off: number): Vec3 => (q.axis === "x" ? [0, 0, s * off] : [s * off, 0, 0]);
      // the cheek leans with the post; its outer edge stands upright, so it widens upward
      const edge = (f: number, off: number): Vec3 => p(s * (w(f) + 0.004), f, off);
      const drop = (q.axis === "x" ? X(foot) - X(lip) : Z(foot) - Z(lip)) + 0.03;
      m.slab("hood", [edge(foot, -0.004), edge(foot, 0.03), edge(lip, drop > out ? drop : out), edge(lid, -0.004)], plane(-0.022));
    }
    // the two vent sashes' bar and their stay
    plate(m, "frame", q, F.bar - 0.002, F.vent - 0.02, () => -0.016, () => 0.016, 0.03);
    plate(m, "frame", q, F.head, F.bar, l, e, 0.02);
  });
  // the roof edge: a pale rail with a row of slots
  plate(m, "rail", q, F.vent + 0.014, F.roof, l, e, 0.02);
  const o = 0.0225;
  for (let i = 0; i < 13; i++) {
    const c = (i - 6) * ((2 * e(F.roof)) / 13.4);
    skin(m, "gap", q, 0.8795, 0.8865, () => c - 0.024, () => c + 0.024, o);
  }
}

/** The corner buffers on the ends: a bullet-nosed pad wrapped round each post at the widest line. */
function buffers(m: MeshBuilder, q: Face): void {
  for (const s of [-1, 1]) {
    const y = (f: number): number => Y(f);
    const [f0, f1] = [0.39, 0.52];
    const uo = Z(0.46) + PROUD + 0.014;
    const x = X(0.46);
    const outline = (k: number): Vec3[] => {
      // from the outer edge's foot round the nose to its head
      const h = ((y(f1) - y(f0)) / 2) * k, yc = (y(f0) + y(f1)) / 2, len = 0.3 * k;
      const pts: Array<[number, number]> = [[0, -h * 0.86], [0.03, -h], [len * 0.42, -h * 0.9], [len * 0.78, -h * 0.5], [len, 0.02], [len * 0.82, h * 0.52], [len * 0.45, h * 0.94], [0.03, h], [0, h * 0.86]];
      return pts.map(([a, b]) => [0, yc + b, s * (uo - (1 - k) * 0.03 - a)]);
    };
    const [big, small] = [outline(1), outline(0.8)];
    const put = (pts: Vec3[], off: number): Vec3[] => pts.map(([, py, pz]) => [q.s * (x + off), py, pz]);
    const [a, b, c] = [put(big, -0.09), put(big, PROUD + 0.028), put(small, PROUD + 0.055)];
    const mid: Vec3 = [0, (y(f0) + y(f1)) / 2, s * (uo - 0.13)];
    lodPolygon(m, "buffer", c, outward(q));
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      const n: Vec3 = [0, (a[i]![1] + a[j]![1]) / 2 - mid[1], (a[i]![2] + a[j]![2]) / 2 - mid[2]];
      lodPolygon(m, "buffer", [a[i]!, a[j]!, b[j]!, b[i]!], n);
      lodPolygon(m, "buffer", [b[i]!, b[j]!, c[j]!, c[i]!], [n[0] + q.s * 0.05, n[1], n[2]]);
    }
    for (const dy of [-0.085, 0, 0.085]) disc(m, "gap", "x", s * (uo - 0.06), mid[1] + dy, 0.014, q.s * (x + PROUD + 0.05), q.s * (x + PROUD + 0.0585), 6);
  }
}

/** The door side: two barrel-shaped leaves meeting in the middle, each a frame, a tall pane and a panel. */
function doors(m: MeshBuilder): void {
  const q = DOOR;
  const outer: Edge = (f) => X(f) - POST - 0.05;
  const out = 0.045, rim = 0.045;
  const top = 0.87, low = 0.058;
  for (const s of [-1, 1]) m.scope(s > 0 ? "right leaf" : "left leaf", () => {
    const span = (a: Edge, b: Edge): [Edge, Edge] => (s > 0 ? [a, b] : [(f) => -b(f), (f) => -a(f)]);
    const [i0, i1] = span(() => 0.007, outer);
    plate(m, "body", q, low, 0.335, i0, i1, out);
    plate(m, "body", q, 0.808, top, i0, i1, out);
    plate(m, "glass", q, 0.335, 0.808, ...span(() => 0.007 + rim, (f) => outer(f) - rim), out - 0.012);
    plate(m, "body", q, 0.335, 0.808, ...span(() => 0.007, () => 0.007 + rim), out);
    plate(m, "bodyEdge", q, 0.335, 0.808, ...span((f) => outer(f) - rim, outer), out);
    // its ends run into the leaf's rims, so none lies in the plane of the pane's edge
    plate(m, "frame", q, 0.717, 0.73, ...span(() => 0.007 + rim - 0.002, (f) => outer(f) - rim + 0.002), out - 0.004);
    // a little short of the panel it wraps, top and foot, or their edges would share a plane
    plate(m, "bodyEdge", q, low + 0.001, 0.334, ...span((f) => outer(f) - 0.02, (f) => outer(f) + 0.004), out + 0.006);
    // the seam across the lower panel, where the liveries' bands meet
    plate(m, "gap", q, 0.196, 0.2, i0, (f) => (s > 0 ? outer(f) - 0.03 : -0.007), out + 0.003);
  });
  // the leaves' rubber joint
  plate(m, "gap", q, low, top, () => -0.007, () => 0.007, out - 0.006);
  const o = out + 0.004;
  (["ngong", "ping", "cable", "car"] as const).forEach((k, i) => write(m, "lettering", q, han(k, i * 0.066, 0, 0.052, 0.005), -0.4, 0.292, o));
  write(m, "lettering", q, strokeText("NGONG PING", 0, 0.05, 0.03, 0.0195, 0.005, false, 0.0042), 0.13, 0.285, o);
  write(m, "lettering", q, strokeText("CABLE CAR", 0, 0, 0.04, 0.0215, 0.006, false, 0.0062), 0.13, 0.285, o);
  const e: Edge = (f) => half(q, f) - POST + 0.03;
  // the cover over the door gear, and the bottom rail
  plate(m, "rail", q, top + 0.003, F.roof, (f) => -e(f), e, 0.06);
  plate(m, "post", q, 0, F.frame, (f) => -e(f), e, 0.012);
}

/** The step passengers cross, bowed out to the platform under the doors: its top is the sill. */
function step(m: MeshBuilder): void {
  const z = Z(0.05) + 0.02;
  const n = 8, hw = 0.3 * H, bow = 0.2;
  const arc = (k: number): [number, number] => {
    const t = -1 + (2 * k) / n;
    return [t * hw, z + 0.045 + (bow - 0.045) * (1 - Math.abs(t) ** 2.4)];
  };
  const front = Array.from({ length: n + 1 }, (_, k) => arc(k));
  const ring: Vec3[] = [[-hw, SILL, z - 0.03], ...front.map(([x, zz]): Vec3 => [x, SILL, zz]), [hw, SILL, z - 0.03]];
  m.slab("steel", ring, [0, -0.02, 0]);
  // its dark edge and the ribs under it
  for (let k = 1; k <= n; k++) {
    const [a, b] = [front[k - 1]!, front[k]!];
    m.slab("under", [[a[0], SILL - 0.004, a[1] - 0.012], [a[0], SILL - 0.004, a[1] + 0.006], [b[0], SILL - 0.004, b[1] + 0.006], [b[0], SILL - 0.004, b[1] - 0.012]], [0, -0.062, 0]);
  }
  for (const x of [-0.56, -0.2, 0.2, 0.56]) block(m, "under", x - 0.02, x + 0.02, SILL - 0.075, SILL - 0.021, z - 0.05, arcAt(front, x) - 0.012);
}
function arcAt(pts: ReadonlyArray<readonly [number, number]>, x: number): number {
  for (let i = 1; i < pts.length; i++) if (x <= pts[i]![0]) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  }
  return pts[pts.length - 1]![1];
}

/** The floor seen from below: a tray in the bottom rails with two cross beams and the drain pipe; the Crystal cabin's is glass. */
function underside(m: MeshBuilder, crystal: boolean): void {
  const [x, z] = [X(0) - 0.012, Z(0) - 0.012];
  const rail = 0.07, y = Y0 + 0.03;
  for (const s of [-1, 1]) {
    block(m, "post", Math.min(s * x, s * (x - rail)), Math.max(s * x, s * (x - rail)), Y0 - 0.006, y + 0.03, -z, z);
    block(m, "post", -(x - rail), x - rail, Y0 - 0.006, y + 0.03, Math.min(s * z, s * (z - rail)), Math.max(s * z, s * (z - rail)));
    block(m, "under", Math.min(s * 0.05, s * 0.1), Math.max(s * 0.05, s * 0.1), Y0 - 0.03, y + 0.01, -(z - rail), z - rail);
  }
  const [ix, iz] = [x - rail + 0.004, z - rail + 0.004];
  lodPolygon(m, crystal ? "floorGlass" : "tray", [[-ix, y, -iz], [ix, y, -iz], [ix, y, iz], [-ix, y, iz]], [0, -1, 0]);
  // the pipe hangs from a bracket between the beams
  block(m, "under", -0.05, 0.05, Y0 - 0.012, y + 0.01, -0.06, 0.06);
  m.rod("pipe", [0, 0, 0], [0, Y0 - 0.01, 0], 0.036, 10);
  if (crystal) {
    // the glass floor's bearers: a pane each side, split once
    for (const s of [-1, 1]) block(m, "under", Math.min(s * 0.1, s * ix), Math.max(s * 0.1, s * ix), y - 0.022, y + 0.01, -0.02, 0.02);
    return;
  }
  const num = strokeText(NUMBER, -0.14, -0.09, 0.18, 0.12, 0.035, false, 0.034);
  // read from below with the rear end up
  m.facets("numberBlue", num.map(([u, v]): Vec3 => [-0.36 - v, y - 0.004, u]), [0, -1, 0]);
}

/** The cabin number: car 60 of the 2024 photograph. */
const NUMBER = "60";

// --- the roof and its suspension ------------------------------------------------------

function roof(m: MeshBuilder): void {
  const y = Y(F.roof);
  const [x, z] = [X(F.roof), Z(F.roof)];
  lodPolygon(m, "roof", [[-x + 0.005, y, -z + 0.005], [x - 0.005, y, -z + 0.005], [x - 0.005, y, z - 0.005], [-x + 0.005, y, z - 0.005]], [0, 1, 0]);
  const yb = Y(0.955);
  m.scope("suspension", () => {
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      const px = sx * (X(0.97) - 0.1), pz = sz * (Z(0.97) - 0.1);
      const [cx, cz] = [sx * (X(0.97) - 0.22), sz * (Z(0.97) - 0.22)];
      // the gusset off the post, the rubber spring under it and the diagonal beam that rests on the spring
      m.slab("arm", [[px + sx * 0.05, Y(0.905), pz + sz * 0.05], [px + sx * 0.05, Y(0.99), pz + sz * 0.05], [cx - sx * 0.02, Y(0.99), cz - sz * 0.02], [cx - sx * 0.02, Y(0.968), cz - sz * 0.02]], [sz * 0.03, 0, -sx * 0.03]);
      m.rod("damper", [cx, y + 0.045, cz], [cx, Y(0.97), cz], 0.045, 8);
      m.rod("arm", [cx, y - 0.005, cz], [cx, y + 0.045, cz], 0.066, 8);
      const dx = sx * 0.12, dz = sz * 0.12;
      m.slab("arm", [[cx, y + 0.075, cz], [cx, y + 0.02, cz], [dx, y + 0.03, dz], [dx, yb, dz]], [sz * 0.055, 0, -sx * 0.055]);
    }
    block(m, "arm", -0.2, 0.2, y + 0.02, y + 0.105, -0.2, 0.2);
    // the stay rods between the gussets
    const [rx, rz, ry] = [X(0.97) - 0.2, Z(0.97) - 0.2, Y(0.982)];
    for (const s of [-1, 1]) {
      m.rod("steel", [s * rx, ry, -rz], [s * rx, ry, rz], 0.009, 5);
      m.rod("steel", [-rx, ry, s * rz], [rx, ry, s * rz], 0.009, 5);
    }
  });
  m.scope("solar panel", () => {
    // tilted to the front end, in a pale frame
    const [x0, x1, w] = [0.24, 0.5, 0.21];
    m.slab("rail", [[x0, y + 0.125, -w], [x1, y + 0.05, -w], [x1, y + 0.05, w], [x0, y + 0.125, w]], [0, -0.035, 0]);
    lodPolygon(m, "panel", [[x0 + 0.02, y + 0.1225, -w + 0.02], [x1 - 0.02, y + 0.059, -w + 0.02], [x1 - 0.02, y + 0.059, w - 0.02], [x0 + 0.02, y + 0.1225, w - 0.02]], [0.3, 1, 0]);
  });
  m.scope("battery box", () => block(m, "rust", -0.5, -0.24, y - 0.005, y + 0.12, -0.3, 0.06));
}

/** A box beam bent in the y-z plane: at each node [z, y, depth], `hx` its half width along the rope. */
function beam(m: MeshBuilder, mat: string, nodes: ReadonlyArray<readonly [number, number, number]>, hx: number): void {
  const n = nodes.length;
  const dir = (i: number): [number, number] => {
    const [a, b] = [nodes[Math.max(0, i - 1)]!, nodes[Math.min(n - 1, i + 1)]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  const sec = nodes.map(([z, y, d], i) => {
    const [dz, dy] = dir(i);
    return [[z + (dy * d) / 2, y - (dz * d) / 2], [z - (dy * d) / 2, y + (dz * d) / 2]] as const;
  });
  for (let i = 1; i < n; i++) {
    const [a, b] = [sec[i - 1]!, sec[i]!];
    const [dz, dy] = [nodes[i]![0] - nodes[i - 1]![0], nodes[i]![1] - nodes[i - 1]![1]];
    for (const s of [-1, 1]) lodPolygon(m, mat, [[s * hx, a[0][1], a[0][0]], [s * hx, a[1][1], a[1][0]], [s * hx, b[1][1], b[1][0]], [s * hx, b[0][1], b[0][0]]], [s, 0, 0]);
    for (const [k, s] of [[0, 1], [1, -1]] as const) lodPolygon(m, mat, [[-hx, a[k][1], a[k][0]], [hx, a[k][1], a[k][0]], [hx, b[k][1], b[k][0]], [-hx, b[k][1], b[k][0]]], [0, -dz * s, dy * s]);
  }
  for (const [i, s] of [[0, -1], [n - 1, 1]] as const) {
    const [dz, dy] = dir(i);
    const e = sec[i]!;
    lodPolygon(m, mat, [[-hx, e[0][1], e[0][0]], [hx, e[0][1], e[0][0]], [hx, e[1][1], e[1][0]], [-hx, e[1][1], e[1][0]]], [0, dy * s, dz * s]);
  }
}

/** The arm's centre line from its knuckle over the roof out to the door side and up to the grip: [z / H, height in H, depth m]. */
const ARM: ReadonlyArray<readonly [number, number, number]> = [
  [-0.012, 1.165, 0.13], [0.09, 1.243, 0.125], [0.19, 1.318, 0.12], [0.248, 1.37, 0.125], [0.276, 1.425, 0.125], [0.288, 1.5, 0.118],
  [0.289, 1.6, 0.112], [0.284, 1.75, 0.118], [0.274, 1.86, 0.145], [0.268, 1.945, 0.165],
];

function hanger(m: MeshBuilder): void {
  m.scope("foot", () => {
    // the upright from the suspension's middle, between two lugs with a pin
    for (const s of [-1, 1]) m.slab("arm", [[s * 0.088, Y(0.925), -0.14], [s * 0.088, Y(0.925), 0.14], [s * 0.088, HY(1.0), 0.075], [s * 0.088, HY(1.03), 0], [s * 0.088, HY(1.0), -0.075]], [-s * 0.03, 0, 0]);
    m.rod("dark", [-0.12, HY(0.995), 0], [0.12, HY(0.995), 0], 0.035, 8);
    block(m, "arm", -0.05, 0.05, Y(0.935), HY(1.19), -0.058, 0.058);
    block(m, "dark", -0.075, 0.075, HY(1.12), HY(1.135), -0.085, 0.085);
    // the damper beside it, up to the knuckle
    m.slab("arm", [[-0.03, Y(0.925), 0.2], [-0.03, Y(0.925), 0.36], [-0.03, Y(0.965), 0.3], [-0.03, Y(0.965), 0.25]], [0.06, 0, 0]);
    m.rod("dark", [0, Y(0.95), 0.275], [0, HY(1.1), 0.17], 0.036, 8);
    m.rod("steel", [0, HY(1.09), 0.177], [0, HY(1.2), 0.1], 0.02, 6);
  });
  const p = (z: number, f: number): [number, number] => [z * H, HY(f)];
  m.scope("arm", () => {
    beam(m, "arm", ARM.map(([z, f, d]) => [...p(z, f), d] as const), 0.052);
    // bolted flanges on the slanted length, the bracket at the bend and the stay rod under it
    for (const [z, f] of [[0.03, 1.198], [0.06, 1.221]] as const) {
      const [zc, yc] = p(z, f);
      const t = Math.atan2(HY(1.318) - HY(1.243), 0.1 * H);
      const [c, s] = [Math.cos(t), Math.sin(t)];
      const k = (a: number, b: number): [number, number] => [yc + a * s + b * c, zc + a * c - b * s];
      const sec: Ring = [k(-0.014, -0.1), k(0.014, -0.1), k(0.014, 0.1), k(-0.014, 0.1)].map(([y, z2]) => [z2, y]);
      m.sweep("dark", "x", sec, -0.09, sec, 0.09);
    }
    const [bz, by] = p(0.3, 1.355);
    block(m, "dark", -0.075, 0.075, by - 0.02, by + 0.02, bz - 0.08, bz + 0.075);
    m.rod("steel", [0.045, by, bz + 0.05], [0.045, HY(1.135), 0.1], 0.014, 6);
    m.rod("steel", [-0.045, by, bz + 0.05], [-0.045, HY(1.135), 0.1], 0.014, 6);
    for (const s of [-1, 1]) {
      const [z0] = p(0.271, 1.88);
      [...NUMBER].forEach((ch, i) => {
        const y0 = HY(1.868) - i * 0.115;
        m.facets("gap", strokeText(ch, -0.035, 0, 0.085, 0.062, 0, false, 0.012).map(([u, v]): Vec3 => [s * 0.056, y0 + v, z0 + i * 0.012 - s * u]), [s, 0, 0]);
      });
    }
  });
  m.scope("grip", () => {
    const za = 0.268 * H;
    // the body from the arm's head to the haul rope, with its jaw closed on the rope
    block(m, "arm", -0.078, 0.078, HAUL + 0.035, HAUL + 0.125, 0.0, za + 0.12);
    m.slab("dark", [[-0.085, HAUL - 0.05, 0.02], [-0.085, HAUL + 0.04, 0.02], [-0.085, HAUL + 0.04, za - 0.07], [-0.085, HAUL - 0.005, za - 0.07]], [0.17, 0, 0]);
    m.slab("arm", [[-0.2, HAUL - 0.05, -0.075], [-0.2, HAUL + 0.045, -0.055], [-0.2, HAUL + 0.045, 0.03], [-0.2, HAUL - 0.05, 0.03]], [0.4, 0, 0]);
    for (const s of [-1, 1]) m.rod("steel", [s * 0.2, HAUL, 0], [s * 0.31, HAUL + 0.005, 0], 0.036, 8);
    // two coil springs side by side, their end plate and cap
    const ys = HAUL + 0.2;
    const [z0, z1] = [0.36, 0.78];
    block(m, "arm", -0.16, 0.16, ys - 0.1, ys + 0.1, z0 - 0.07, z0);
    block(m, "dark", -0.16, 0.16, ys - 0.095, ys + 0.095, z1, z1 + 0.07);
    for (const s of [-1, 1]) {
      m.rod("dark", [s * 0.078, ys, z0], [s * 0.078, ys, z1], 0.042, 6, false);
      for (let i = 0; i < 7; i++) disc(m, "spring", "z", s * 0.078, ys, 0.07, z0 + 0.018 + i * 0.058, z0 + 0.046 + i * 0.058, 10);
    }
    disc(m, "roller", "z", 0, ys, 0.085, z1 + 0.07, z1 + 0.14, 12);
    block(m, "arm", -0.07, 0.07, HY(1.93), ys - 0.07, za - 0.08, za + 0.1);
  });
  carriage(m);
}

/** The carriage on the track rope: four lined sheaves in two rockers on a forked bracket, a guard over them, the guide roller on its rod. */
function carriage(m: MeshBuilder): void {
  const R = 0.165, ya = ROPE + 0.035 + R;
  const xs = [-0.75, -0.26, 0.26, 0.75];
  m.scope("carriage", () => {
    // the fork: a stem at the grip spreading to both rockers, with flanged edges
    const [z0, z1] = [0.105, 0.145];
    const plateXY = (mat: string, pts: ReadonlyArray<readonly [number, number]>, a: number, b: number) => m.slab(mat, pts.map(([x, y]): Vec3 => [x, y, a]), [0, 0, b - a]);
    plateXY("arm", [[-0.15, HAUL + 0.08], [0.15, HAUL + 0.08], [0.19, ROPE], [-0.19, ROPE]], z0, z1);
    plateXY("arm", [[-0.19, ROPE], [0.19, ROPE], [0.5, ya - 0.03], [0.5, ya + 0.1], [-0.5, ya + 0.1], [-0.5, ya - 0.03]], z0, z1);
    for (const s of [-1, 1]) {
      for (const [a, b] of [[[0.15, HAUL + 0.08], [0.19, ROPE]], [[0.19, ROPE], [0.5, ya - 0.03]]] as const) bar(m, "arm", [s * a[0], a[1], 0.15], [s * b[0], b[1], 0.15], 0.036);
      // the lightening slots, dark, on both faces
      for (const [z, n] of [[z1 + 0.003, 1], [z0 - 0.003, -1]] as const) lodPolygon(m, "gap", [[s * 0.03, HAUL + 0.15, z], [s * 0.09, HAUL + 0.15, z], [s * 0.12, ROPE + 0.02, z], [s * 0.03, ROPE + 0.02, z]], [0, 0, n]);
      m.scope(s > 0 ? "front rocker" : "rear rocker", () => {
        plateXY("dark", [[s * 0.18, ya - 0.05], [s * 0.18, ya + 0.05], [s * 0.42, ya + 0.12], [s * 0.6, ya + 0.12], [s * 0.83, ya + 0.05], [s * 0.83, ya - 0.05], [s * 0.6, ya - 0.08], [s * 0.42, ya - 0.08]], 0.076, 0.104);
        m.rod("steel", [s * 0.5, ya + 0.02, 0.09], [s * 0.5, ya + 0.02, 0.19], 0.05, 8);
      });
    }
    // the side plate behind the fork, with its bored holes
    plateXY("arm", [[-0.34, ya - 0.06], [0.34, ya - 0.06], [0.42, ya + 0.12], [0.3, ya + 0.24], [-0.3, ya + 0.24], [-0.42, ya + 0.12]], 0.15, 0.185);
    for (const x of [-0.2, 0, 0.2]) disc(m, "gap", "z", x, ya + 0.09, 0.036, 0.18, 0.19, 8);
  });
  xs.forEach((x, i) => m.scope(`sheave ${i}`, () => {
    disc(m, "liner", "z", x, ya, R, -0.034, 0.034, 16);
    for (const s of [-1, 1]) disc(m, "sheave", "z", x, ya, R + 0.028, Math.min(s * 0.034, s * 0.06), Math.max(s * 0.034, s * 0.06), 16);
    disc(m, "dark", "z", x, ya, 0.05, -0.15, 0.1, 8);
    disc(m, "sheave", "z", x, ya, 0.088, -0.175, -0.125, 12);
    disc(m, "gap", "z", x, ya, 0.034, -0.181, -0.17, 8);
  }));
  m.scope("guard", () => {
    // a bent plate over the sheaves, its crown the model's top
    const line: Array<[number, number]> = [[-0.58, TOP - 0.13], [-0.38, TOP - 0.04], [-0.16, TOP], [0.16, TOP], [0.38, TOP - 0.04], [0.58, TOP - 0.13]];
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1]!, line[i]!];
      m.slab("guard", [[a[0], a[1], 0.0], [b[0], b[1], 0.0], [b[0], b[1], 0.2], [a[0], a[1], 0.2]], [0, -0.016, 0]);
    }
    for (const x of [-0.27, 0.27]) block(m, "arm", x - 0.03, x + 0.03, ya + 0.2, TOP - 0.03, 0.12, 0.16);
  });
  m.scope("guide roller", () => {
    m.rod("steel", [0, ya + 0.02, 0.15], [0, ya + 0.02, 0.72], 0.02, 8);
    m.rod("roller", [0, ya + 0.02, 0.72], [0, ya + 0.02, 0.8], 0.062, 12);
  });
}

// --- colours --------------------------------------------------------------------------

function palette(crystal: boolean): Record<string, MaterialSpec> {
  return {
    // car 60 and 106's navy; the Crystal cabin keeps its lighter blue (no photograph of one was found)
    body: { color: crystal ? "#1c69a8" : "#14296b", metallic: 0.25, roughness: 0.38 },
    bodyEdge: { color: crystal ? "#2b86c9" : "#22408c", metallic: 0.3, roughness: 0.35 },
    edge: { color: crystal ? "#a5dcf5" : "#5d92df", metallic: 0.25, roughness: 0.35 },
    hood: { color: crystal ? "#1a5c94" : "#1b3478", metallic: 0.2, roughness: 0.45 },
    hoodDark: { color: "#15181d", metallic: 0.1, roughness: 0.7 },
    post: { color: "#b3b5b3", metallic: 0.35, roughness: 0.42 },
    rail: { color: "#d3d2ca", metallic: 0.15, roughness: 0.5 },
    sill: { color: "#c3c7c9", metallic: 0.35, roughness: 0.4 },
    roof: { color: "#b9b7ae", metallic: 0.1, roughness: 0.7 },
    glass: { color: "#48565d", metallic: 0.3, roughness: 0.08, glass: true },
    floorGlass: { color: "#6f9fb0", metallic: 0.3, roughness: 0.08, glass: true },
    frame: { color: "#1f2328", metallic: 0.25, roughness: 0.5 },
    gap: { color: "#0d1016", metallic: 0.05, roughness: 0.9 },
    buffer: { color: "#676a69", metallic: 0.15, roughness: 0.6 },
    steel: { color: "#a4a8a9", metallic: 0.38, roughness: 0.45 },
    under: { color: "#5b5d5c", metallic: 0.2, roughness: 0.7 },
    tray: { color: "#8f9089", metallic: 0.15, roughness: 0.7 },
    pipe: { color: "#d8d6cb", metallic: 0.05, roughness: 0.6 },
    arm: { color: "#84817a", metallic: 0.3, roughness: 0.55 },
    dark: { color: "#474645", metallic: 0.3, roughness: 0.55 },
    spring: { color: "#2b2b2b", metallic: 0.35, roughness: 0.5 },
    sheave: { color: "#6d6c69", metallic: 0.4, roughness: 0.45 },
    liner: { color: "#b08d48", metallic: 0.3, roughness: 0.5 },
    roller: { color: "#b3a58a", metallic: 0.15, roughness: 0.6 },
    guard: { color: "#5e5148", metallic: 0.2, roughness: 0.7 },
    rust: { color: "#775a47", metallic: 0.15, roughness: 0.75 },
    damper: { color: "#8f5a34", metallic: 0.05, roughness: 0.7 },
    panel: { color: "#1f2b45", metallic: 0.4, roughness: 0.25 },
    lettering: { color: "#eef0f1", roughness: 0.5 },
    logoBlue: { color: "#35a3dc", roughness: 0.5 },
    logoTeal: { color: "#45b89a", roughness: 0.5 },
    logoGreen: { color: "#a6cf3a", roughness: 0.5 },
    numberBlue: { color: "#1f4f96", roughness: 0.6 },
  };
}

/** The whole cabin; `crystal` is the glass-floored one. */
export function buildNgongPingCabin(crystal: boolean): MeshBuilder {
  const m = new MeshBuilder(palette(crystal));
  m.scope("body", () => {
    m.scope("posts", () => posts(m));
    for (const q of [...ENDS, BLIND]) m.scope(nameOf(q), () => {
      base(m, q);
      panels(m, q);
      if (q.axis === "x") {
        buffers(m, q);
        logo(m, q, 0.004);
      } else {
        write(m, "lettering", q, strokeText(NUMBER, -0.06, 0, 0.075, 0.05, 0.012, false, 0.012), 0.12, 0.29, 0.004);
        // the grab rail inside the pane, read through the glass
        plate(m, "steel", q, 0.476, 0.486, (f) => -half(q, f) + POST, (f) => half(q, f) - POST, 0.006);
      }
    });
    m.scope(nameOf(DOOR), () => { base(m, DOOR); doors(m); step(m); });
    m.scope("underside", () => underside(m, crystal));
  });
  m.scope("roof", () => roof(m));
  m.scope("hanger", () => hanger(m));
  return m;
}

/** The distant cabin: the barrel in its bands between pale corner posts, the cranked arm and the carriage; under 100 triangles. */
export function buildNgongPingCabinLod(crystal: boolean): MeshBuilder {
  const p = palette(crystal);
  const m = new MeshBuilder({ ...LOD_PALETTE, body: p.body!, post: p.post!, hood: p.hood!, roof: p.roof!, arm: p.arm! });
  const [low, wide, high] = [0, 0.5, F.roof];
  const c = 0.1;
  // a face's half width between the posts, and its plane, straight between the three rings
  const lerp = (g: Edge, f: number): number => (f <= wide ? g(low) + ((g(wide) - g(low)) * (f - low)) / (wide - low) : g(wide) + ((g(high) - g(wide)) * (f - wide)) / (high - wide));
  const [lx, lz]: [Edge, Edge] = [(f) => lerp(X, f), (f) => lerp(Z, f)];
  m.scope("body", () => {
    for (const [f0, f1, mat] of [[low, F.name, "body"], [F.name, wide, LOD_GLASS], [wide, F.head, LOD_GLASS], [F.head, high, "hood"]] as const) {
      for (const s of [-1, 1]) {
        const e = (f: number, k: number): Vec3 => [s * lx(f), Y(f), k * (lz(f) - c)];
        const d = (f: number, k: number): Vec3 => [k * (lx(f) - c), Y(f), s * lz(f)];
        lodPolygon(m, mat, [e(f0, -1), e(f0, 1), e(f1, 1), e(f1, -1)], [s, 0, 0]);
        lodPolygon(m, mat, [d(f0, -1), d(f0, 1), d(f1, 1), d(f1, -1)], [0, 0, s]);
      }
    }
    for (const [f0, f1] of [[low, wide], [wide, high]] as const) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const a = (f: number): Vec3 => [sx * lx(f), Y(f), sz * (lz(f) - c)];
      const b = (f: number): Vec3 => [sx * (lx(f) - c), Y(f), sz * lz(f)];
      lodPolygon(m, "post", [a(f0), b(f0), b(f1), a(f1)], [sx, 0, sz]);
    }
    for (const [f, n, mat] of [[low, -1, "post"], [high, 1, "roof"]] as const) {
      const [x, z, y] = [lx(f), lz(f), Y(f)];
      lodPolygon(m, mat, [[x, y, -z + c], [x, y, z - c], [x - c, y, z], [-x + c, y, z], [-x, y, z - c], [-x, y, -z + c], [-x + c, y, -z], [x - c, y, -z]], [0, n, 0]);
    }
    // the drain pipe, a spike to the underside
    const y = Y0;
    const r = 0.05;
    const ring: Vec3[] = [[r, y, 0], [-r / 2, y, r * 0.866], [-r / 2, y, -r * 0.866]];
    for (let i = 0; i < 3; i++) {
      const [a, b] = [ring[i]!, ring[(i + 1) % 3]!];
      lodPolygon(m, "post", [a, b, [0, 0, 0]], [a[0] + b[0], 0, a[2] + b[2]]);
    }
  });
  m.scope("hanger", () => {
    const [bz, by] = [0.286 * H, HY(1.4)];
    lodBar(m, "arm", [0, Y(high), 0], [0, HY(1.19), 0], 0.09, 3);
    lodBar(m, "arm", [0, HY(1.17), -0.03], [0, by, bz], 0.1, 3);
    lodBar(m, "arm", [0, by - 0.03, bz], [0, HAUL + 0.1, 0.268 * H], 0.1, 3);
    block(m, "arm", -0.75, 0.75, HAUL, TOP, -0.06, 0.2);
  });
  return m;
}
