// The small gondola cabin proc-vehicle-gondola-cabin: a round red cabin of a detachable gondola
// lift on a long arm bent sideways. See docs/models/cable-cabins.md.
//
// Measured on the picture in assets/gondola-cabin/ (110 px a metre at the waist; the camera stands a
// little below the floor, 38 degrees off the door's middle), heights fitted between the
// game's datums: the lowest point y -0.10, the door sill 0.43, the rope 4.14, the top 4.791.
//
//   silhouette, half width as a part of the waist's: floor 0.78, 0.30 m: 0.85, 0.53: 0.92, 0.76: 0.97,
//     waist 1.0 at 1.0 m, 1.46: 0.97, 1.69: 0.91, 1.92: 0.83, under the roof's rim 0.70
//   posts every 45 degrees: one on the rope's axis at each end, one at each edge of the door, the door's
//     leaves meeting on the +z axis; the faces between them are flatter than a circle
//   panes: foot 1.05 m beside the door, 0.89 m in the door leaves; both end right under the rim
//   sill: a straight dark plate 1.25 m long and 0.15 m deep under the door; bumpers round the ends at 0.8 m
//   end-on (photo-urtijei): the bumper reaches 36 degrees round the back and 14 toward the door, a guard on
//     the end's post; two springs lie across the rope over the arm, a roller before them and one on a lever
//   roof: a red rim 0.12 m high round a low grey cap, four spring mounts on the diagonals at 0.58 m
//   arm (z, y): (-0.03, 2.43) (0.12, 2.65) (0.24, 2.87) (0.35, 3.05) (0.37, 3.3) (0.36, 4.0) here, 0.5 m out in the end
//     view (photo-urtijei): 0.42 drawn; a box
//     0.14 m square with five rungs 0.33 m wide across its outer face, 0.25-0.3 m apart
//
// The rope runs along x at z 0, the door faces +z. The arm stands on the door's side of the rope.

import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import { seeThrough, type Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { cabinLod, lodBar } from "./lodAir.ts";
import { lodBlock, LOD_GLASS } from "./lodKit.ts";

/** The heights the cabin is drawn to, metres; `low`, `sill`, `rope` and `top` are the game's datums. */
export const GONDOLA = {
  low: -0.1, floor: 0.12, sill: 0.43, doorPane: 0.89, sidePane: 1.05, head: 2.13, rim: 2.18, cap: 2.34, plate: 2.43,
  rope: 4.14, top: 4.791, r: 1.03, step: 0.985,
} as const;

const GLASS: MaterialSpec = { color: "#303d48", metallic: 0.25, roughness: 0.08, glass: true };

const PALETTE: Record<string, MaterialSpec> = {
  red: { color: "#d3221a", metallic: 0.12, roughness: 0.3 },
  shade: { color: "#8f1812", metallic: 0.08, roughness: 0.5 },
  tint: seeThrough(GLASS, 0.66),
  trim: { color: "#17191b", metallic: 0.1, roughness: 0.55 },
  rubber: { color: "#222426", metallic: 0.02, roughness: 0.85 },
  sill: { color: "#3b424b", metallic: 0.35, roughness: 0.5 },
  steel: { color: "#9ea6ab", metallic: 0.35, roughness: 0.45 },
  bright: { color: "#c9ced1", metallic: 0.35, roughness: 0.3 },
  zinc: { color: "#7d868c", metallic: 0.3, roughness: 0.55 },
  gear: { color: "#4b5055", metallic: 0.2, roughness: 0.6 },
  roller: { color: "#ddd3b8", metallic: 0, roughness: 0.6 },
  cap: { color: "#2f5f9e", metallic: 0.05, roughness: 0.6 },
  lining: { color: "#8b9094", metallic: 0, roughness: 0.8 },
  floor: { color: "#5a5e61", metallic: 0, roughness: 0.9 },
  seat: { color: "#33383d", metallic: 0, roughness: 0.8 },
};

type P2 = [number, number];
const DEG = Math.PI / 180;
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// the shell's surface

/** Half width by height, a part of the waist's. */
const PROFILE: P2[] = [
  [0.12, 0.78], [0.27, 0.842], [0.43, 0.893], [0.6, 0.938], [0.76, 0.969], [0.89, 0.99], [1.05, 1], [1.28, 0.99],
  [1.5, 0.962], [1.65, 0.928], [1.8, 0.882], [1.95, 0.825], [2.07, 0.768], [2.18, 0.705], [2.34, 0.6],
];
function halfAt(y: number): number {
  for (let i = 0; i + 1 < PROFILE.length; i++) {
    const [y0, v0] = PROFILE[i]!;
    const [y1, v1] = PROFILE[i + 1]!;
    if (y <= y1) return GONDOLA.r * (v0 + ((v1 - v0) * (y - y0)) / (y1 - y0));
  }
  return GONDOLA.r * PROFILE[PROFILE.length - 1]![1];
}

/** The plan: 1 at the posts (every 45 degrees), a little less between them, where the faces are flatter than a circle. */
const FLAT = 0.028;
const plan = (deg: number): number => {
  const t = ((((deg % 45) + 45) % 45) - 22.5) / 22.5;
  return 1 - FLAT * (1 - t * t);
};

/** The point of the shell at `deg` about the cabin (0 the rope's +x, 90 the door), height y, `out` metres proud of it. */
function at(deg: number, y: number, out: number): Vec3 {
  const r = halfAt(y) * plan(deg) + out;
  return [r * Math.cos(deg * DEG), y, r * Math.sin(deg * DEG)];
}
/** `w` metres round the shell at height y, in degrees. */
const wide = (w: number, y: number): number => w / halfAt(y) / DEG;

/** A quad wound so that its face looks along `n`. */
function facing(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void {
  const u: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const v: Vec3 = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
  const f: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (f[0] * n[0] + f[1] * n[1] + f[2] * n[2] >= 0) m.quad(mat, a, b, c, d);
  else m.quad(mat, a, d, c, b);
}
const outward = (deg: number): Vec3 => [Math.cos(deg * DEG), 0, Math.sin(deg * DEG)];

/** One quad of the shell between (a0, y0) and (a1, y1), seen from outside. */
function skin(m: MeshBuilder, mat: string, a0: number, b0: number, y0: number, a1: number, b1: number, y1: number, out: number): void {
  facing(m, mat, at(a0, y0, out), at(b0, y0, out), at(b1, y1, out), at(a1, y1, out), outward((a0 + b0) / 2));
}

const heights = (y0: number, y1: number): number[] => [y0, ...PROFILE.map((p) => p[0]).filter((y) => y > y0 + 0.012 && y < y1 - 0.012), y1];

/** A patch of the shell from `deg0` to `deg1`, `n` facets across, following its curve; edges by height. */
function patch(m: MeshBuilder, mat: string, deg0: (y: number) => number, deg1: (y: number) => number, y0: number, y1: number, out: number, n: number): void {
  const ys = heights(y0, y1);
  for (let i = 0; i + 1 < ys.length; i++) {
    const [a, b] = [ys[i]!, ys[i + 1]!];
    for (let k = 0; k < n; k++) {
      const u = (y: number, j: number): number => deg0(y) + ((deg1(y) - deg0(y)) * j) / n;
      skin(m, mat, u(a, k), u(a, k + 1), a, u(b, k), u(b, k + 1), b, out);
    }
  }
}

/** A closed bar laid on the shell between two edges, its walls reaching `back` behind it: a rubber, a rail. */
function strip(m: MeshBuilder, mat: string, deg0: (y: number) => number, deg1: (y: number) => number, y0: number, y1: number, out: number, back: number, n = 1): void {
  patch(m, mat, deg0, deg1, y0, y1, out, n);
  const ys = heights(y0, y1);
  const mid = (deg0(y0) + deg1(y0)) / 2;
  for (const s of [-1, 1]) {
    const e = s < 0 ? deg0 : deg1;
    const w = outward(mid + s * 90);
    for (let i = 0; i + 1 < ys.length; i++) {
      const [a, b] = [ys[i]!, ys[i + 1]!];
      facing(m, mat, at(e(a), a, out), at(e(b), b, out), at(e(b), b, back), at(e(a), a, back), w);
    }
  }
  for (const [y, up] of [[y0, -1], [y1, 1]] as P2[]) {
    for (let k = 0; k < n; k++) {
      const p = deg0(y) + ((deg1(y) - deg0(y)) * k) / n;
      const q = deg0(y) + ((deg1(y) - deg0(y)) * (k + 1)) / n;
      facing(m, mat, at(p, y, out), at(q, y, out), at(q, y, back), at(p, y, back), [0, up, 0]);
    }
  }
}

// ---------------------------------------------------------------------------
// the eight faces

const ACROSS = 4; // facets across a face
const POST = 0.062; // a post's half width
const SEAL = 0.022; // the black rubber round a pane
const ROUND = 0.07; // its corners' radius

/** One row of a pane's outline: height and how far its edges stand in from the straight ones, metres. */
interface PaneRow { y: number; inset: number }
function paneRows(y0: number, y1: number, r: number): PaneRow[] {
  const rows: PaneRow[] = [];
  const steps = 3;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * (Math.PI / 2);
    rows.push({ y: y0 + r * (1 - Math.sin(t)), inset: r * (1 - Math.cos(t)) });
  }
  rows.reverse();
  for (const y of heights(y0 + r, y1 - r)) if (y > y0 + r + 0.001 && y < y1 - r - 0.001) rows.push({ y, inset: 0 });
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * (Math.PI / 2);
    rows.push({ y: y1 - r * (1 - Math.sin(t)), inset: r * (1 - Math.cos(t)) });
  }
  return rows;
}

/**
 * A face with its pane from post `p0` to the next: the red skin round a rounded opening, the black
 * rubber lying in it and the glass set back. `foot` is the opening's lower edge, `from` the skin's.
 */
function face(m: MeshBuilder, p0: number, from: number, foot: number): void {
  const { head, rim } = GONDOLA;
  const lo = (inset: number) => (y: number): number => p0 + wide(POST + inset, y);
  const hi = (inset: number) => (y: number): number => p0 + 45 - wide(POST + inset, y);
  const left = (): number => p0;
  const right = (): number => p0 + 45;
  m.scope("skin", () => {
    patch(m, "red", left, right, from, foot, 0, ACROSS);
    patch(m, "red", left, right, head, rim, 0, ACROSS);
    patch(m, "red", left, lo(0), foot, head, 0, 1);
    patch(m, "red", hi(0), right, foot, head, 0, 1);
    // the opening's four round corners
    const rows = paneRows(foot, head, ROUND);
    for (let i = 0; i + 1 < rows.length; i++) {
      const [a, b] = [rows[i]!, rows[i + 1]!];
      if (a.inset + b.inset < 1e-9) continue;
      skin(m, "red", lo(0)(a.y), lo(a.inset)(a.y), a.y, lo(0)(b.y), lo(b.inset)(b.y), b.y, 0);
      skin(m, "red", hi(a.inset)(a.y), hi(0)(a.y), a.y, hi(b.inset)(b.y), hi(0)(b.y), b.y, 0);
    }
  });
  const outer = paneRows(foot, head, ROUND);
  const inner = paneRows(foot + SEAL, head - SEAL, ROUND - SEAL);
  m.scope("seal", () => {
    const o = 0; // flush with the skin: a proud edge would leave a slit into the cabin
    for (let i = 0; i + 1 < outer.length; i++) {
      const [a, b, c, d] = [outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!];
      const mid = outward(p0 + 22.5);
      for (const s of [-1, 1]) {
        const q = (r: PaneRow, extra: number, out: number): Vec3 => at(s < 0 ? lo(r.inset + extra)(r.y) : hi(r.inset + extra)(r.y), r.y, out);
        facing(m, "trim", q(a, 0, o), q(b, 0, o), q(c, SEAL, o), q(d, SEAL, o), mid);
        // its inner edge down to the glass
        const w = outward(p0 + (s < 0 ? 112.5 : -67.5));
        facing(m, "trim", q(d, SEAL, o), q(c, SEAL, o), q(c, SEAL, -0.012), q(d, SEAL, -0.012), w);
      }
    }
    // along the foot and the head
    for (const [r, s, up] of [[outer[0]!, inner[0]!, 1], [outer[outer.length - 1]!, inner[inner.length - 1]!, -1]] as Array<[PaneRow, PaneRow, number]>) {
      for (let k = 0; k < ACROSS; k++) {
        const p = (row: PaneRow, extra: number, j: number, out: number): Vec3 => {
          const [u, v] = [lo(row.inset + extra)(row.y), hi(row.inset + extra)(row.y)];
          return at(u + ((v - u) * j) / ACROSS, row.y, out);
        };
        facing(m, "trim", p(r, 0, k, o), p(r, 0, k + 1, o), p(s, SEAL, k + 1, o), p(s, SEAL, k, o), outward(p0 + 22.5));
        facing(m, "trim", p(s, SEAL, k, o), p(s, SEAL, k + 1, o), p(s, SEAL, k + 1, -0.012), p(s, SEAL, k, -0.012), [0, up, 0]);
      }
    }
  });
  m.scope("glass", () => {
    for (let i = 0; i + 1 < inner.length; i++) {
      const [a, b] = [inner[i]!, inner[i + 1]!];
      const u = (r: PaneRow, j: number): number => {
        const [p, q] = [lo(r.inset + SEAL)(r.y), hi(r.inset + SEAL)(r.y)];
        return p + ((q - p) * j) / ACROSS;
      };
      for (let k = 0; k < ACROSS; k++) skin(m, "tint", u(a, k), u(a, k + 1), a.y, u(b, k), u(b, k + 1), b.y, -0.008);
    }
  });
}

function shellFaces(m: MeshBuilder): void {
  const { floor, sidePane, doorPane } = GONDOLA;
  for (let i = 0; i < 8; i++) {
    const p0 = i * 45;
    const door = i === 1 || i === 2;
    m.scope(door ? `door leaf ${i}` : `face ${i}`, () => face(m, p0, floor, door ? doorPane : sidePane));
  }
  m.scope("lining", () => {
    // the skin seen from inside, through the panes on the other side
    const ring = (y: number): Ring => Array.from({ length: 24 }, (_, k): P2 => {
      const p = at(-k * 15, y, -0.035);
      return [p[0], p[2]];
    });
    const band = (y0: number, y1: number): void => {
      const [a, b] = [ring(y0), ring(y1)];
      a.forEach((p, k) => {
        const j = (k + 1) % a.length;
        facing(m, "lining", [p[0], y0, p[1]], [a[j]![0], y0, a[j]![1]], [b[j]![0], y1, b[j]![1]], [b[k]![0], y1, b[k]![1]], [-p[0], 0, -p[1]]);
      });
    };
    band(0.42, 0.88);
    band(2.14, 2.2);
    for (let i = 0; i < 8; i++) if (i !== 1 && i !== 2) {
      for (let k = 0; k < 3; k++) {
        const [a, b] = [i * 45 + k * 15, i * 45 + (k + 1) * 15];
        facing(m, "lining", at(a, 0.88, -0.035), at(b, 0.88, -0.035), at(b, 1.045, -0.035), at(a, 1.045, -0.035), outward((a + b) / 2 + 180));
      }
    }
    for (let i = 0; i < 8; i++) {
      const e = (s: number) => (y: number): number => i * 45 + wide(s * (POST - 0.006), y);
      const ys = heights(1.045, 2.14);
      for (let k = 0; k + 1 < ys.length; k++) {
        const [a, b] = [ys[k]!, ys[k + 1]!];
        facing(m, "lining", at(e(-1)(a), a, -0.03), at(e(1)(a), a, -0.03), at(e(1)(b), b, -0.03), at(e(-1)(b), b, -0.03), outward(i * 45 + 180));
      }
    }
    m.cap("floor", ring(0.42), 0.42);
    m.cap("lining", ring(2.2), 2.2, false);
  });
}

/** What stands on the posts and panels: the door's rubbers, the vents, the waist line. */
function trims(m: MeshBuilder): void {
  const { floor, sill, sidePane } = GONDOLA;
  const edge = (deg: number, w: number) => (y: number): number => deg + wide(w, y);
  m.scope("door rubbers", () => {
    // the leaves meet on a black rubber; a dark joint runs beside each outer post
    strip(m, "rubber", edge(90, -0.016), edge(90, 0.016), sill, 2.17, 0.008, -0.01, 2);
    for (const s of [-1, 1]) strip(m, "trim", edge(90 + s * 45, -0.006), edge(90 + s * 45, 0.006), sill + 0.002, 2.17, 0.004, -0.01);
    strip(m, "trim", edge(45, 0.006), edge(135, -0.006), sill + 0.003, sill + 0.016, 0.0055, -0.01, 8);
  });
  m.scope("posts", () => {
    // the back's two panes meet on a rubber joint like the door's
    strip(m, "trim", edge(270, -0.012), edge(270, 0.012), sidePane, 2.12, 0.008, -0.01, 2);
    // a shadow line down each post at the back
    for (const deg of [225, 315]) strip(m, "shade", edge(deg, -0.004), edge(deg, 0.004), floor + 0.01, 2.17, 0.003, -0.01);
    // the stop of the door leaf on the end panel's edge
    for (const deg of [45, 135]) {
      const s = deg === 45 ? -1 : 1;
      strip(m, "rubber", edge(deg, Math.min(s * 0.015, s * 0.15)), edge(deg, Math.max(s * 0.015, s * 0.15)), 0.995, 1.04, 0.028, -0.01, 2);
    }
  });
  m.scope("waist line", () => {
    for (const p0 of [0, 135, 180, 225, 270, 315]) for (const y of [0.972, 1.012]) patch(m, "shade", edge(p0, 0.02), edge(p0 + 45, -0.02), y, y + 0.014, 0.003, ACROSS);
  });
  m.scope("vents", () => {
    for (const mid of [22.5, 157.5]) for (let i = 0; i < 6; i++) {
      const c = mid + (i - 2.5) * wide(0.066, 0.84);
      for (const y of [0.822, 0.842, 0.862]) patch(m, "shade", edge(c, -0.021), edge(c, 0.021), y, y + 0.011, 0.003, 1);
    }
  });
}

/** The black bumpers round both ends, each with the guard that stands on its post. */
function bumpers(m: MeshBuilder): void {
  // the section, out from the shell and up
  const sec: P2[] = [[-0.04, 0.73], [0.03, 0.735], [0.047, 0.76], [0.047, 0.85], [0.03, 0.875], [-0.04, 0.88]];
  // it reaches 36 degrees round the back and 14 toward the door
  const N = 10;
  for (const end of [0, 180]) {
    const [d0, d1] = end === 0 ? [-36, 14] : [166, 216];
    const pt = (j: number, k: number): Vec3 => {
      const [o, y] = sec[k]!;
      const deg = d0 + ((d1 - d0) * j) / N;
      const r = GONDOLA.r * 0.968 + o - (j === 0 || j === N ? Math.max(0, o - 0.012) : 0);
      return [r * Math.cos(deg * DEG), y, r * Math.sin(deg * DEG)];
    };
    m.scope("bumper", () => {
      for (let j = 0; j < N; j++) for (let k = 0; k + 1 < sec.length; k++) {
        const mid = outward(d0 + ((d1 - d0) * (j + 0.5)) / N);
        const e = [sec[k + 1]![0] - sec[k]![0], sec[k + 1]![1] - sec[k]![1]];
        facing(m, "rubber", pt(j, k), pt(j + 1, k), pt(j + 1, k + 1), pt(j, k + 1), [mid[0] * e[1]!, -e[0]!, mid[2] * e[1]!]);
      }
      for (const j of [0, N]) {
        const n = outward((j === 0 ? d0 - 90 : d1 + 90));
        const pts: Vec3[] = [];
        for (let k = 1; k + 1 < sec.length; k++) pts.push(pt(j, 0), pt(j, k), pt(j, k + 1));
        m.facets("rubber", pts, n);
      }
    });
    m.scope("guard", () => strip(m, "rubber", (y) => end - wide(0.03, y), (y) => end + wide(0.03, y), 0.86, 1.32, 0.013, -0.02, 2));
  }
}

/** The plate under the door, the floor's perforated underside and the guide rail on the other side. */
function underside(m: MeshBuilder): void {
  const { floor, sill, step: front, low } = GONDOLA;
  m.scope("sill plate", () => {
    const step: Ring = [[-0.64, 0.6], [-0.63, 0.82], [-0.52, front], [0.52, front], [0.63, 0.82], [0.64, 0.6]];
    m.prism("sill", step, sill - 0.15, sill);
    m.cap("sill", step, sill - 0.15, false);
    block(m, "gear", -0.5, 0.5, sill - 0.004, sill + 0.005, 0.94, 0.975);
    for (const x of [-0.48, -0.42, -0.14, 0.14, 0.42, 0.48]) for (const y of [sill - 0.115, sill - 0.035]) {
      block(m, "bright", x - 0.007, x + 0.007, y - 0.007, y + 0.007, front - 0.008, front + 0.004);
    }
    for (const s of [-1, 1]) block(m, "red", s * 0.62 - 0.05, s * 0.62 + 0.05, sill - 0.165, sill - 0.02, 0.5, 0.68);
  });
  m.scope("pan", () => {
    const ring = (y: number, d: number): Ring => Array.from({ length: 32 }, (_, k): P2 => {
      const p = at(-k * 11.25, y, d);
      return [p[0], p[2]];
    });
    const upper = ring(floor, 0);
    const r = (d: number): Ring => upper.map(([x, z]): P2 => [x * d, z * d]);
    m.loft("shade", r(0.95), floor - 0.03, upper, floor, false);
    m.cap("red", r(0.95), floor - 0.03, false);
    // the drain holes, in rings
    for (const [rad, n] of [[0.34, 10], [0.52, 16], [0.66, 20]] as P2[]) for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n) * TAU;
      const c: P2 = [rad * Math.cos(t), rad * Math.sin(t)];
      m.cap("trim", Array.from({ length: 6 }, (_, k): P2 => [c[0] + 0.027 * Math.cos((k * TAU) / 6), c[1] - 0.027 * Math.sin((k * TAU) / 6)]), floor - 0.033, false);
    }
  });
  m.scope("guide rail", () => {
    const y = low + 0.02;
    const z = -0.6;
    // square to the ground, so that its lowest line is the model's lowest
    const path: Vec3[] = [[-0.62, y + 0.07, z + 0.1], [-0.56, y, z], [0.56, y, z], [0.62, y + 0.07, z + 0.1]];
    for (let i = 0; i + 1 < path.length; i++) m.rod("bright", path[i]!, path[i + 1]!, 0.02, 8);
    for (const x of [-0.42, 0.42]) {
      block(m, "zinc", x - 0.03, x + 0.03, y, floor - 0.02, z - 0.012, z + 0.012);
      block(m, "zinc", x - 0.03, x + 0.03, floor - 0.045, floor - 0.025, z - 0.01, z + 0.14);
    }
  });
}

/** The benches at both ends, their backs along the shell, a centre pole and the hand rails behind the panes. */
function interior(m: MeshBuilder): void {
  for (const s of [-1, 1]) m.scope("bench", () => {
    const seat: Ring = [[0.36, -0.6], [0.36, 0.6], [0.6, 0.62], [0.8, 0.42], [0.86, 0], [0.8, -0.42], [0.6, -0.62]];
    const ring = seat.map(([x, z]): P2 => [s * x, z]);
    const wound = s > 0 ? [...ring].reverse() : ring;
    m.prism("seat", wound, 0.8, 0.88);
    m.cap("seat", wound, 0.8, false);
    block(m, "lining", Math.min(s * 0.5, s * 0.72), Math.max(s * 0.5, s * 0.72), 0.41, 0.82, -0.5, 0.5);
    // two backrests
    for (const z of [-0.3, 0.3]) {
      const x = 0.82 - Math.abs(z) * 0.3;
      m.slab("seat", [[s * (x - 0.08), 0.9, z - 0.25], [s * (x - 0.08), 0.9, z + 0.25], [s * (x - 0.01), 1.32, z + 0.21], [s * (x - 0.01), 1.32, z - 0.21]], [s * 0.05, 0, 0]);
    }
  });
  m.scope("pole", () => m.rod("bright", [0, 0.42, 0], [0, 2.2, 0], 0.02, 6, false));
  m.scope("hand rails", () => {
    for (const end of [0, 180]) {
      const p = (k: number): Vec3 => {
        const deg = (end - 42 + 14 * k) * DEG;
        return [0.84 * Math.cos(deg), 1.55, 0.84 * Math.sin(deg)];
      };
      for (let k = 0; k < 6; k++) m.rod("bright", p(k), p(k + 1), 0.013, 5, k === 0 || k === 5);
    }
  });
}

// ---------------------------------------------------------------------------
// the roof

function roof(m: MeshBuilder): void {
  const { rim, cap, plate } = GONDOLA;
  const ring = (r: number): Ring => Array.from({ length: 32 }, (_, k): P2 => {
    const d = r * plan(k * 11.25);
    return [d * Math.cos(k * 11.25 * DEG), -d * Math.sin(k * 11.25 * DEG)];
  });
  m.scope("rim", () => {
    // the lip stands proud of the panes; above it the rim rounds over to the flat red deck
    const r0 = halfAt(rim);
    const st: P2[] = [[rim - 0.035, r0 + 0.012], [rim - 0.03, r0 + 0.035], [rim + 0.02, r0 + 0.03], [rim + 0.07, r0 - 0.02], [rim + 0.105, r0 - 0.09], [cap - 0.025, r0 - 0.2], [cap, 0.32]];
    m.cap("shade", ring(st[0]![1]), st[0]![0], false);
    for (let i = 0; i + 1 < st.length; i++) m.loft("red", ring(st[i]![1]), st[i]![0], ring(st[i + 1]![1]), st[i + 1]![0], i + 2 === st.length);
  });
  m.scope("grey cap", () => {
    // an eight-sided shallow pan over the middle, its flanges toward the mounts
    const oct = (r: number): Ring => Array.from({ length: 8 }, (_, k): P2 => [r * Math.cos((k + 0.5) * (TAU / 8)), -r * Math.sin((k + 0.5) * (TAU / 8))]);
    m.loft("steel", oct(0.47), 2.318, oct(0.43), 2.362, false);
    m.loft("steel", oct(0.43), 2.362, oct(0.2), plate);
  });
  m.scope("spring mounts", () => {
    for (let i = 0; i < 4; i++) {
      const t = (45 + i * 90) * DEG;
      const [x, z] = [0.56 * Math.cos(t), 0.56 * Math.sin(t)];
      const c = (r: number, n: number): Ring => Array.from({ length: n }, (_, k): P2 => [x + r * Math.cos((k / n) * TAU), z - r * Math.sin((k / n) * TAU)]);
      m.prism("zinc", c(0.075, 10), 2.27, 2.35);
      m.prism("zinc", c(0.062, 10), 2.35, 2.43);
      m.prism("trim", c(0.052, 10), 2.43, 2.447);
      m.prism("gear", c(0.018, 6), 2.447, 2.475);
      // the tie from the cap to the mount
      const [ux, uz] = [Math.cos(t), Math.sin(t)];
      const w = 0.035;
      m.slab("steel", [[ux * 0.38 - uz * w, 2.392, uz * 0.38 + ux * w], [ux * 0.38 + uz * w, 2.392, uz * 0.38 - ux * w], [ux * 0.55 + uz * w, 2.392, uz * 0.55 - ux * w], [ux * 0.55 - uz * w, 2.392, uz * 0.55 + ux * w]], [0, -0.03, 0]);
    }
  });
  m.scope("vent hood", () => {
    // the dark red hoods over the ends
    for (const s of [-1, 1]) {
      const h = (d: number): Ring => [[s * (0.62 - d), -0.13 + d], [s * (0.52 - d), -0.2 + d], [s * 0.45, -0.2 + d], [s * 0.45, 0.2 - d], [s * (0.52 - d), 0.2 - d], [s * (0.62 - d), 0.13 - d]];
      const lo = s > 0 ? h(0) : [...h(0)].reverse();
      const hi = s > 0 ? h(0.03) : [...h(0.03)].reverse();
      m.loft("shade", lo, 2.27, hi, 2.385);
    }
  });
}

// ---------------------------------------------------------------------------
// the hanger

/** The arm's centre line from the roof to the grip, (z, y). */
const ARM: P2[] = [[-0.05, 2.4], [0.04, 2.51], [0.15, 2.64], [0.245, 2.77], [0.32, 2.91], [0.375, 3.06], [0.405, 3.22], [0.42, 3.42], [0.415, 3.72], [0.39, 4.05]];
const ARM_X = 0.07;
const ARM_Z = 0.078;

/** The arm's centre at height y and its direction there, (z, y) each. */
function armAt(y: number): { z: number; dz: number; dy: number } {
  for (let i = 0; i + 1 < ARM.length; i++) {
    const [z0, y0] = ARM[i]!;
    const [z1, y1] = ARM[i + 1]!;
    if (y > y1 && i + 2 < ARM.length) continue;
    const l = Math.hypot(z1 - z0, y1 - y0);
    return { z: z0 + ((z1 - z0) * (y - y0)) / (y1 - y0), dz: (z1 - z0) / l, dy: (y1 - y0) / l };
  }
  return { z: 0, dz: 0, dy: 1 };
}

function hanger(m: MeshBuilder): void {
  m.scope("arm", () => {
    // a box section mitred along the bend
    const rings = ARM.map(([z, y], i): Vec3[] => {
      const p = ARM[Math.max(0, i - 1)]!;
      const q = ARM[Math.min(ARM.length - 1, i + 1)]!;
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const [nz, ny] = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
      const h = ARM_Z + (i < 2 ? 0.02 * (2 - i) : 0);
      return [[ARM_X, y + ny * h, z + nz * h], [-ARM_X, y + ny * h, z + nz * h], [-ARM_X, y - ny * h, z - nz * h], [ARM_X, y - ny * h, z - nz * h]];
    });
    const side: Vec3[] = [[0, 0, 1], [-1, 0, 0], [0, 0, -1], [1, 0, 0]];
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < 4; k++) {
      const [a, b] = [rings[i]!, rings[i + 1]!];
      facing(m, "steel", a[k]!, a[(k + 1) % 4]!, b[(k + 1) % 4]!, b[k]!, side[k]!);
    }
    const t = rings[rings.length - 1]!;
    facing(m, "steel", t[0]!, t[1]!, t[2]!, t[3]!, [0, 1, 0]);
  });
  m.scope("foot", () => {
    // the cheeks the arm is bolted between
    for (const s of [-1, 1]) {
      const x = s * (ARM_X + 0.012);
      m.slab("zinc", [[x, 2.36, -0.22], [x, 2.36, 0.17], [x, 2.47, 0.13], [x, 2.6, 0.13], [x, 2.6, 0.06], [x, 2.44, -0.2]], [-s * 0.024, 0, 0]);
      for (const [z, y] of [[-0.08, 2.44], [0.045, 2.51]] as P2[]) m.rod("gear", [s * 0.07, y, z], [s * 0.1, y, z], 0.02, 6);
    }
  });
  m.scope("rungs", () => {
    // flat steps across the arm's outer face, each on two lugs, their ends turned up
    for (const y of [2.72, 2.99, 3.26, 3.54, 3.8]) {
      const { z, dz, dy } = armAt(y);
      const o = ARM_Z + 0.004;
      const p = (x: number, d: number, e: number): Vec3 => [x, y - dz * (o + d) + dy * e, z + dy * (o + d) + dz * e];
      m.slab("zinc", [p(-0.17, -0.005, 0), p(0.17, -0.005, 0), p(0.17, 0.045, 0), p(-0.17, 0.045, 0)], [0, 0.012 * dy, 0.012 * dz]);
      for (const s of [-1, 1]) m.slab("zinc", [p(s * 0.17, 0, 0.008), p(s * 0.17, 0.045, 0.008), p(s * 0.17, 0.045, 0.034), p(s * 0.17, 0, 0.034)], [-s * 0.01, 0, 0]);
    }
  });
  m.scope("door gear", () => {
    // the damper beside the foot, its clamp on the arm, and the lever and cable that work the door
    m.rod("trim", [0, 2.38, 0.32], [0, 2.69, 0.32], 0.022, 8);
    block(m, "gear", -0.05, 0.05, 2.68, 2.72, 0.18, 0.36);
    m.rod("bright", [-0.1, 2.66, 0.08], [-0.1, 2.79, 0.02], 0.012, 6);
    block(m, "gear", -0.115, -0.065, 2.64, 2.68, 0.08, 0.2);
    const cable: Vec3[] = [[0.03, 3.24, 0.51], [0.035, 3.05, 0.525], [0.03, 2.85, 0.51], [0.02, 2.66, 0.46], [0.01, 2.52, 0.39], [0, 2.44, 0.33]];
    for (let i = 0; i + 1 < cable.length; i++) m.rod("trim", cable[i]!, cable[i + 1]!, 0.008, 5, false);
    block(m, "bright", 0.012, 0.055, 3.28, 3.48, 0.49, 0.517);
    m.rod("bright", [-0.1, 3.56, 0.35], [-0.1, 3.74, 0.23], 0.016, 6);
    m.rod("bright", [-0.1, 3.6, 0.38], [-0.1, 3.78, 0.26], 0.012, 6);
    m.rod("gear", [-0.13, 3.57, 0.36], [-0.06, 3.57, 0.36], 0.024, 8);
    m.rod("gear", [-0.13, 3.75, 0.25], [-0.05, 3.75, 0.25], 0.018, 8);
  });
}

/** A coil spring about a rod from p to q: a dark core and its coils. */
function spring(m: MeshBuilder, p: Vec3, q: Vec3, r: number, coils: number): void {
  const along = (t: number): Vec3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  m.rod("trim", p, q, r * 0.62, 8);
  for (let i = 0; i < coils; i++) m.rod("gear", along((i + 0.2) / coils), along((i + 0.8) / coils), r, 8);
}

/** The detachable grip: jaws on the rope at y 4.14, two springs across it, the running wheels over it. */
function grip(m: MeshBuilder): void {
  const y = GONDOLA.rope;
  const wheel = 0.141;
  m.scope("head", () => {
    // the pivot the arm hangs on, through the casting to the support roller on the outer side
    m.rod("zinc", [0, 4.03, 0.12], [0, 4.03, 0.49], 0.09, 14);
    m.rod("bright", [0, 4.08, 0.4], [0, 4.08, 0.6], 0.042, 10);
    m.rod("roller", [0, 4.08, 0.6], [0, 4.08, 0.68], 0.092, 16);
    m.rod("gear", [0, 4.08, 0.67], [0, 4.08, 0.692], 0.045, 8);
  });
  m.scope("casting", () => {
    // two plates in the shape of a flat triangle with a web between them
    for (const z of [0.1, 0.24]) {
      m.slab("steel", [[-0.44, 4.01, z], [-0.34, 3.955, z], [0.34, 3.955, z], [0.44, 4.01, z], [0.44, 4.07, z], [-0.44, 4.07, z]], [0, 0, 0.03]);
      m.slab("steel", [[-0.4, 4.07, z + 0.002], [0.4, 4.07, z + 0.002], [0.16, 4.44, z + 0.002], [-0.16, 4.44, z + 0.002]], [0, 0, 0.026]);
    }
    block(m, "zinc", -0.32, 0.32, 3.97, 4.06, 0.125, 0.245);
    block(m, "zinc", -0.13, 0.13, 4.06, 4.42, 0.125, 0.245);
    for (const s of [-1, 1]) {
      // the pins at both corners and the guide tubes along the rope
      m.rod("gear", [s * 0.385, 4.035, 0.075], [s * 0.385, 4.035, 0.295], 0.035, 10);
      m.rod("bright", [s * 0.42, 4.0, 0.185], [s * 0.66, 4.0, 0.185], 0.036, 10);
      m.rod("cap", [s * 0.66, 4.0, 0.185], [s * 0.675, 4.0, 0.185], 0.036, 10);
    }
  });
  m.scope("jaws", () => {
    // the fixed jaw under the rope, the moving one hooked over it from the outer side
    const fixed: Ring = [[0.11, y - 0.17], [-0.03, y - 0.11], [-0.045, y - 0.024], [0.11, y - 0.024]];
    m.sweep("zinc", "x", fixed, -0.24, fixed, 0.24);
    const hook: Ring = [[-0.045, y + 0.024], [-0.03, y + 0.09], [0.11, y + 0.13], [0.11, y + 0.024]];
    for (const s of [-1, 1]) m.sweep("zinc", "x", hook, s * 0.05, hook, s * 0.24);
    block(m, "gear", -0.2, 0.2, y - 0.03, y + 0.03, 0.03, 0.115);
  });
  m.scope("springs", () => {
    // side by side across the rope, over the arm, between the casting and the yoke before the roller
    for (const s of [-1, 1]) spring(m, [s * 0.12, 4.2, 0.27], [s * 0.12, 4.2, 0.52], 0.062, 6);
    m.slab("zinc", [[-0.2, 4.17, 0.52], [-0.05, 4.0, 0.52], [0.05, 4.0, 0.52], [0.2, 4.17, 0.52], [0.17, 4.27, 0.52], [-0.17, 4.27, 0.52]], [0, 0, 0.024]);
    for (const s of [-1, 1]) m.rod("gear", [s * 0.12, 4.2, 0.54], [s * 0.12, 4.2, 0.565], 0.026, 6);
  });
  m.scope("carriage", () => {
    // the rocker the wheels turn on, and the lever that opens the jaws
    m.slab("steel", [[-0.33, 4.6, 0.135], [-0.3, 4.44, 0.135], [0.3, 4.44, 0.135], [0.33, 4.6, 0.135], [0.27, 4.69, 0.135], [-0.27, 4.69, 0.135]], [0, 0, 0.03]);
    block(m, "zinc", -0.22, 0.22, 4.42, 4.47, 0.12, 0.25);
    m.rod("zinc", [0, 4.56, 0.15], [0, 4.56, 0.29], 0.05, 10);
    m.rod("bright", [0, 4.34, 0.265], [0, 4.4, 0.62], 0.016, 8);
    m.rod("roller", [0, 4.4, 0.61], [0, 4.4, 0.66], 0.05, 12);
    for (const x of [-0.2, 0.2]) {
      const c = GONDOLA.top - wheel;
      const tread: Ring = Array.from({ length: 16 }, (_, k): P2 => [x + wheel * Math.cos((k / 16) * TAU), c + wheel * Math.sin((k / 16) * TAU)]);
      const hub: Ring = tread.map(([px, py]): P2 => [x + (px - x) * 0.62, c + (py - c) * 0.62]);
      m.sweep("roller", "z", tread, -0.03, tread, 0.05);
      m.sweep("zinc", "z", hub, -0.04, hub, 0.06);
      m.rod("gear", [x, c, -0.055], [x, c, 0.185], 0.028, 8);
    }
  });
}

export function gondolaCabin(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => {
    m.scope("shell", () => shellFaces(m));
    m.scope("trims", () => trims(m));
    m.scope("bumpers", () => bumpers(m));
    m.scope("underside", () => underside(m));
    m.scope("interior", () => interior(m));
  });
  m.scope("roof", () => roof(m));
  m.scope("hanger", () => {
    hanger(m);
    m.scope("grip", () => grip(m));
  });
  return m;
}

/** The distant model (docs/models/lod.md): the shell's rings, the bent arm, the grip as one block. */
export function gondolaCabinLod(): MeshBuilder {
  const { floor, rim, cap, r } = GONDOLA;
  // a six-sided ring is drawn out across the rope, so that it is as wide there as along it
  const ngon = (h: number, n: number): P2[] => Array.from({ length: n }, (_, i): P2 => [h * Math.cos((i / n) * TAU), -h * Math.sin((i / n) * TAU) * (n === 6 ? 1.1547 : 1)]);
  const sides = [8, 6];
  return cabinLod({
    palette: PALETTE,
    body: {
      ring: (h, detail) => ngon(h, sides[detail]!),
      details: sides.length,
      stations: [[floor, 0.78 * r], [1.0, r], [1.65, 0.93 * r], [rim, 0.72 * r], [cap, 0.4]],
      bands: [[floor, 1.0, "red"], [1.0, rim, LOD_GLASS], [rim, cap, "red"]],
      top: "steel", bottom: "red",
    },
    parts: [{ draw: (m) => {
      lodBar(m, "steel", [-0.6, GONDOLA.low + 0.035, -0.6], [0.6, GONDOLA.low + 0.035, -0.6], 0.04, 3);
      lodBar(m, "steel", [0, 2.3, -0.05], [0, 3.1, 0.4], 0.1, 3);
      lodBar(m, "steel", [0, 3.1, 0.4], [0, 4.0, 0.4], 0.1, 3);
      lodBlock(m, -0.62, 0.62, GONDOLA.sill - 0.15, GONDOLA.sill, 0.8, GONDOLA.step, { side: "sill", bottom: "sill" });
      lodBlock(m, -0.32, 0.32, 3.92, GONDOLA.top, -0.03, 0.3, { side: "steel", bottom: "steel" });
    } }],
  });
}
