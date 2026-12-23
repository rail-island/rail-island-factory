// The Rah tank wagon: the CSD four-axle liquefied gas tank wagon that became Zagkks (UIC 7716,
// 7916, 7917), Vagonka Studenka with the vessel of Kralovopolska strojirna Brno, 1968-81. Drawn
// after photographs (assets/wagon-rah/): the silver chlorine wagon 33 56 7716 042-6 at Brniste
// and three sisters. Its marks: the round vessel with 2:1 dished ends under a sunshade that
// overhangs them, the orange band, the valve dome with a hooped walkway beside a cranked ladder,
// the saddle skirts, an open frame without a deck, the leaf-sprung plate bogies.
//
// x is Factory x (0 midway between the buffer heads, +x the brake platform's end), y up from the
// rail, +z the photographed side. See docs/models/wagons.md, "The Rah".

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { wagonLod, type WagonLodItem } from "./lodClassic.ts";
import { strokeText } from "./strokeFont.ts";
import { WAGON_PALETTE, WAGON_WHEEL_R, Wagon } from "./wagonParts.ts";

/** The photographed unit's number (photo-w7716042-3356-stat-brniste2012.jpg). */
export const RAH_NUMBER = "33 56 7716 042-6";

/** The figures painted on the wagons (length over buffers, pivots, wheelbase) and those measured on the photographs, m. */
export const RAH = {
  length: 12.79, pivots: 7.2, wheelbase: 2.0,
  /** The vessel: its axis over the rail, its radius, where the dished ends join, their depth (39 m3 in all, as painted). */
  axis: 2.25, radius: 1.1, join: 4.75, dish: 0.55, sides: 36,
  /** The orange band and the top of the black paint on the dished ends' belly. */
  band: [2.28, 2.6] as const, belly: 1.68,
  /** The sunshade: its radius, the half angle it covers from the crown (degrees) and its half length. */
  shade: { r: 1.16, half: 66, x: 4.98 },
  frame: { x: 5.78, y0: 0.94, y1: 1.25, z: 1.34 },
  dome: { x: -0.12, r: 0.52, top: 4.04 },
  ladder: [-1.24, -0.82] as const,
} as const;

const PALETTE: Record<string, MaterialSpec> = {
  tank: { color: "#b3b8bd", metallic: 0.2, roughness: 0.45 },
  shade: { color: "#a9afb4", metallic: 0.2, roughness: 0.5 },
  shadeUnder: { color: "#4a4e52", roughness: 0.8 },
  seam: { color: "#8e9499", metallic: 0.1, roughness: 0.6 },
  band: { color: "#f97a1f", roughness: 0.5 },
  bandSeam: { color: "#d86618", roughness: 0.55 },
  belly: { color: "#1e1f21", roughness: 0.85 },
  saddle: { color: "#9d9a90", roughness: 0.7 },
  frame: { color: "#29292c", roughness: 0.75 },
  frameLight: { color: "#3c3b3d", roughness: 0.75 },
  grating: { color: "#55585b", roughness: 0.7 },
  ink: { color: "#141414", roughness: 0.6 },
  red: { color: "#c81e26", roughness: 0.4 },
  yellow: { color: "#f0c418", roughness: 0.5 },
  bogieFrame: { color: "#3d322c", roughness: 0.85 },
  steel: { color: "#77726e", metallic: 0.3, roughness: 0.55 },
  wheel: { color: "#453a34", roughness: 0.85 },
  spring: { color: "#5a4a40", roughness: 0.8 },
  bogieDark: { color: "#262120", roughness: 0.9 },
};

type P2 = [number, number];

/** A convex polygon cut by the horizontal plane at `h`: what lies under it and over it. */
function cutAt(poly: Vec3[], h: number): Vec3[][] {
  if (poly.every((p) => p[1] <= h + 1e-9) || poly.every((p) => p[1] >= h - 1e-9)) return [poly];
  const [lo, hi]: [Vec3[], Vec3[]] = [[], []];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]!;
    if (a[1] <= h + 1e-9) lo.push(a);
    if (a[1] >= h - 1e-9) hi.push(a);
    if ((a[1] - h) * (b[1] - h) < 0 && Math.min(Math.abs(a[1] - h), Math.abs(b[1] - h)) > 1e-9) {
      const t = (h - a[1]) / (b[1] - a[1]);
      const p: Vec3 = [a[0] + t * (b[0] - a[0]), h, a[2] + t * (b[2] - a[2])];
      lo.push(p);
      hi.push(p);
    }
  });
  return [lo, hi].filter((q) => q.length >= 3);
}

const fan = (poly: Vec3[]): Vec3[] => poly.slice(2).flatMap((p, i) => [poly[0]!, poly[i + 1]!, p]);

/** A convex polygon painted by height: cut at each of `cuts`, each piece in `paint(its middle height)`. */
function painted(m: MeshBuilder, poly: Vec3[], out: Vec3, cuts: readonly number[], paint: (y: number) => string): void {
  let parts = [poly];
  for (const h of cuts) parts = parts.flatMap((p) => cutAt(p, h));
  for (const p of parts) m.facets(paint(p.reduce((s, q) => s + q[1], 0) / p.length), fan(p), out);
}

/** The vessel's radius at x. */
function radiusAt(x: number): number {
  const d = Math.max(0, Math.abs(x) - RAH.join) / RAH.dish;
  return RAH.radius * Math.sqrt(Math.max(0, 1 - d * d));
}

/** A point of a ring of radius r about the vessel's axis, `a` from the +z side up. */
const onRing = (x: number, r: number, a: number): Vec3 => [x, RAH.axis + r * Math.sin(a), r * Math.cos(a)];

const inBand = (y: number) => y > RAH.band[0] && y < RAH.band[1];

/** The vessel: five strakes and two dished ends, the band and the black belly painted at their true heights. */
function vessel(m: MeshBuilder): void {
  const n = RAH.sides;
  const angle = (i: number) => ((i + 0.5) / n) * Math.PI * 2;
  const strip = (x0: number, r0: number, x1: number, r1: number, end: number) => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [angle(i), angle(i + 1)];
      const mid = (a + b) / 2;
      const poly = r1 > 1e-6 ? [onRing(x0, r0, a), onRing(x0, r0, b), onRing(x1, r1, b), onRing(x1, r1, a)] : [onRing(x0, r0, a), onRing(x0, r0, b), onRing(x1, 0, 0)];
      const out: Vec3 = [end, Math.sin(mid), Math.cos(mid)];
      painted(m, poly, out, [RAH.belly, ...RAH.band], (y) => (inBand(y) ? "band" : end && y < RAH.belly ? "belly" : "tank"));
    }
  };
  m.scope("shell", () => {
    strip(-RAH.join, RAH.radius, RAH.join, RAH.radius, 0);
    const steps = [0, 14, 28, 42, 57, 73, 90].map((d) => (d * Math.PI) / 180);
    for (const e of [-1, 1])
      for (let k = 1; k < steps.length; k++) {
        const at = (f: number): P2 => [e * (RAH.join + RAH.dish * Math.sin(f)), RAH.radius * Math.cos(f)];
        const [[x0, r0], [x1, r1]] = [at(steps[k - 1]!), at(steps[k]!)];
        strip(x0, r0, x1, k === steps.length - 1 ? 0 : r1, e);
      }
  });
  // the weld seams: the strakes are 1.9 m long
  m.scope("weld seams", () => {
    for (const x of [-4.75, -2.85, -0.95, 0.95, 2.85, 4.75])
      for (let i = 0; i < n; i++) {
        const [a, b] = [angle(i), angle(i + 1)];
        const mid = (a + b) / 2;
        // only what shows: under the sunshade the seam is hidden
        if (Math.sin(mid) > 0.55) continue;
        // a low ridge, sunk into the shell at its edges
        for (const d of [-0.025, 0.025]) {
          const [r0, r1] = [RAH.radius - 0.003, RAH.radius + 0.008];
          painted(m, [onRing(x + d, r0, a), onRing(x + d, r0, b), onRing(x, r1, b), onRing(x, r1, a)], [0, Math.sin(mid), Math.cos(mid)], RAH.band, (y) => (inBand(y) ? "bandSeam" : "seam"));
        }
      }
  });
}

/** The sunshade: five overlapping sheets over the crown, standing off the vessel and overhanging its ends. */
function sunshade(m: MeshBuilder): void {
  const n = 16;
  const lim = (RAH.shade.half * Math.PI) / 180;
  const angle = (i: number) => Math.PI / 2 - lim + (i / n) * 2 * lim;
  const joints = [-RAH.shade.x, -2.85, -0.95, 0.95, 2.85, RAH.shade.x];
  for (let k = 0; k + 1 < joints.length; k++) {
    const [x0, x1] = [joints[k]!, joints[k + 1]!];
    // the sheets lie alternately over and under their neighbours
    const ro = RAH.shade.r + (k % 2 ? 0 : 0.012);
    const ri = ro - 0.024;
    for (let i = 0; i < n; i++) {
      const [a, b] = [angle(i), angle(i + 1)];
      const mid = (a + b) / 2;
      const out: Vec3 = [0, Math.sin(mid), Math.cos(mid)];
      m.facets("shade", fan([onRing(x0, ro, a), onRing(x0, ro, b), onRing(x1, ro, b), onRing(x1, ro, a)]), out);
      m.facets("shadeUnder", fan([onRing(x0, ri, a), onRing(x0, ri, b), onRing(x1, ri, b), onRing(x1, ri, a)]), [0, -out[1], -out[2]]);
      for (const [x, e] of [[x0, -1], [x1, 1]] as const) m.facets("seam", fan([onRing(x, ro, a), onRing(x, ro, b), onRing(x, ri, b), onRing(x, ri, a)]), [e, 0, 0]);
    }
    for (const a of [angle(0), angle(n)]) m.facets("seam", fan([onRing(x0, ro, a), onRing(x1, ro, a), onRing(x1, ri, a), onRing(x0, ri, a)]), [0, -1, 0]);
  }
}

/** Flat triangles (x, y) painted on the vessel's side s, cut at its facets so every piece lies on one. */
function onVessel(m: MeshBuilder, mat: string, s: number, tris: P2[], proud: number): void {
  const n = RAH.sides;
  const edges = Array.from({ length: n / 2 + 1 }, (_, i): P2 => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2 + (n % 4 ? 0 : Math.PI / n) - (n % 4 ? 0 : 2 * Math.PI / n);
    return [RAH.axis + RAH.radius * Math.sin(a), RAH.radius * Math.cos(a)];
  });
  const half = (y: number) => {
    for (let i = 0; i + 1 < edges.length; i++) {
      const [[ya, za], [yb, zb]] = [edges[i]!, edges[i + 1]!];
      if (y >= ya - 1e-9 && y <= yb + 1e-9 && yb - ya > 1e-9) return za + ((y - ya) / (yb - ya)) * (zb - za);
    }
    return 0;
  };
  for (let i = 0; i + 2 < tris.length; i += 3) {
    let parts: Vec3[][] = [[tris[i]!, tris[i + 1]!, tris[i + 2]!].map(([x, y]): Vec3 => [x, y, 0])];
    for (const [y] of edges) parts = parts.flatMap((p) => cutAt(p, y));
    for (const p of parts) m.facets(mat, fan(p.map(([x, y]): Vec3 => [x, y, s * (half(y) + proud)])), [0, 0, s]);
  }
}

/** Text as flat triangles starting at x0 as read from side s; "\u00d3" and "\u00dd" get their acutes here. */
function text(line: string, s: number, x0: number, y: number, h: number, w = h * 0.6, stroke = h * 0.12): P2[] {
  const gap = h * 0.17;
  const plain = [...line].map((ch) => (ch === "\u00d3" ? "O" : ch === "\u00dd" ? "Y" : ch)).join("");
  const out = strokeText(plain, x0, y, h, w, gap, s < 0, stroke);
  [...line].forEach((ch, i) => {
    if (ch !== "\u00d3" && ch !== "\u00dd") return;
    const at = (u: number, v: number): P2 => [x0 + s * (i * (w + gap) + u * w), y + v * h];
    out.push(at(0.42, 1.12), at(0.62, 1.12), at(0.82, 1.34), at(0.42, 1.12), at(0.82, 1.34), at(0.62, 1.34));
  });
  return out;
}

const rectTris = (x0: number, x1: number, y0: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]];

/** The product name in the band beside the ladder, the hazard labels and the inspection date. */
function markings(m: MeshBuilder, s: number): void {
  m.scope("lettering", () => {
    // the word fills x -0.75 to 1.75 on both sides (+z: clear of the ladder; -z: up to it, as on 7716 021-2)
    const [h, w, y] = [0.2, 0.108, 2.325];
    let x = s > 0 ? -0.72 : 1.74;
    const put = (t: string, hh = h, ww = w) => {
      onVessel(m, "ink", s, text(t, s, x, y, hh, ww, 0.028), 0.009);
      x += s * ([...t].length * (ww + hh * 0.17));
    };
    put("CHL\u00d3R-CL");
    put("2", 0.1, 0.06);
    put("-KVAPALN\u00dd");
  });
  m.scope("hazard labels", () => {
    const y = 1.93;
    const lozenge = (x: number, r: number): P2[] => [[x - r, y], [x, y - r], [x + r, y], [x - r, y], [x + r, y], [x, y + r]];
    const labels: ReadonlyArray<readonly [number, string, number, string | null]> = [[0, "letter", 0.16, "ink"], [0.39, "letter", 0.16, "seam"], [0.78, "letter", 0.16, "ink"], [1.17, "yellow", 0.16, "ink"], [1.44, "letter", 0.07, null]];
    for (const [d, mat, r, inner] of labels) {
      const x = s > 0 ? -0.85 + d : 1.8 - d;
      onVessel(m, mat, s, lozenge(x, r), 0.009);
      if (inner) onVessel(m, inner, s, inner === "ink" && mat === "letter" ? [[x - r * 0.72, y - r * 0.1], [x, y - r * 0.82], [x + r * 0.72, y - r * 0.1]] : lozenge(x, r * 0.4), 0.013);
    }
    const x = s > 0 ? 0.86 : 0.09;
    onVessel(m, "letter", s, rectTris(x - 0.16, x + 0.16, y - 0.12, y + 0.12), 0.009);
    onVessel(m, "red", s, [[x - 0.13, y + 0.09], [x + 0.13, y + 0.09], [x, y - 0.1]], 0.013);
  });
  m.scope("inspection date", () => {
    const x0 = s > 0 ? 4.05 : -4.05;
    onVessel(m, "ink", s, text("05.18 L", s, x0, 2.1, 0.09), 0.009);
  });
}

/** The dome over the valves, the walkways either side with their rails, and the hoop at the ladder's end. */
function domeAndWalkway(c: Wagon): void {
  const m = c.m;
  const { x, r, top } = RAH.dome;
  const ring = (q: number, n = 20): Ring => ngon(n, q, 0, x, 0);
  m.scope("dome", () => {
    m.prism("tank", ring(r - 0.02), 3.1, 3.5);
    m.prism("belly", ring(r - 0.045), 3.5, 3.53, false);
    m.cap("belly", ring(r), 3.53, false);
    m.prism("tank", ring(r), 3.53, top - 0.05, false);
    m.loft("tank", ring(r), top - 0.05, ring(r - 0.1), top);
    // the lid's rim, its hinge, the handle on it and the latches at its sides
    c.box("seam", x - r - 0.04, x - r + 0.04, top - 0.2, top - 0.07, -0.1, 0.1);
    for (const z of [-0.12, 0.12]) m.rod("seam", [x + 0.18, top - 0.01, z], [x + 0.18, top + 0.05, z], 0.014, 6);
    m.rod("seam", [x + 0.18, top + 0.05, -0.13], [x + 0.18, top + 0.05, 0.13], 0.014, 6);
    for (const s of [-1, 1]) c.box("seam", x - 0.12, x + 0.12, 3.8, 3.84, ...(s > 0 ? [r - 0.02, r + 0.03] : [-r - 0.03, -r + 0.02]) as P2);
  });
  const [w0, w1] = [-1.42, 0.98];
  m.scope("walkway", () => {
    for (const s of [-1, 1]) {
      c.sideBox("tank", s, w0, w1, 3.31, 3.37, 0.85, 0.88);
      c.sideBox("tank", s, w0, w1, 3.31, 3.37, 0.52, 0.55);
      for (const q of [w0, w1 - 0.03]) c.sideBox("tank", s, q, q + 0.03, 3.312, 3.368, 0.55, 0.85);
      for (let q = w0 + 0.09; q < w1 - 0.06; q += 0.13) c.sideBox("grating", s, q, q + 0.06, 3.335, 3.36, 0.55, 0.85);
      // the brackets down to the sunshade
      for (const q of [w0 + 0.02, -0.62, w1 - 0.05]) m.slab("tank", [[q, 3.31, s * 0.56], [q, 3.31, s * 0.88], [q, 2.99, s * 0.9]], [0.03, 0, 0]);
    }
  });
  const pipe = (pts: Vec3[], mat = "tank", q = 0.02) => { for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, q, 5); };
  m.scope("walkway rails", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.865;
      pipe([[-0.71, 3.36, z], [-0.71, 3.7, z], [-0.63, 3.79, z], [0.88, 3.79, z], [0.96, 3.7, z], [0.96, 3.36, z]]);
    }
  });
  m.scope("hoop", () => {
    const half: P2[] = [[0.865, 3.36], [0.865, 3.6], [0.78, 3.8], [0.6, 3.94], [0.32, 4.03]];
    pipe([...half, ...[...half].reverse().map(([z, y]): P2 => [-z, y])].map(([z, y]): Vec3 => [w0 + 0.02, y, z]));
  });
  m.scope("ladders", () => {
    for (const s of [-1, 1]) {
      const path: P2[] = [[0.9, 3.38], [1.2, 2.72], [1.39, 1.5], [1.4, 0.66]];
      const zAt = (y: number) => {
        for (let i = 1; i < path.length; i++) if (y >= path[i]![1]) return path[i]![0] + ((y - path[i]![1]) / (path[i - 1]![1] - path[i]![1])) * (path[i - 1]![0] - path[i]![0]);
        return path[path.length - 1]![0];
      };
      const stile = (mat: string, x0: number, a: number, b: number) =>
        m.slab(mat, [[x0, a, s * (zAt(a) + 0.02)], [x0 + 0.035, a, s * (zAt(a) + 0.02)], [x0 + 0.035, b, s * (zAt(b) + 0.02)], [x0, b, s * (zAt(b) + 0.02)]], [0, 0, -s * 0.05]);
      const [l0, l1] = [RAH.ladder[0], RAH.ladder[1] - 0.035];
      for (const x0 of [l0, l1]) {
        stile("tank", x0, 2.72, 3.38);
        stile("tank", x0, 1.5, 2.72);
        // the reader's left stile is striped yellow and black below, the other black
        if ((x0 === l0) === s > 0) for (let k = 0; k < 7; k++) stile(k % 2 ? "ink" : "yellow", x0, 1.5 - 0.12 * (k + 1), 1.5 - 0.12 * k);
        else stile("ink", x0, 0.66, 1.5);
      }
      for (let y = 0.76; y < 3.3; y += 0.28) m.rod(y < 1.5 ? "ink" : "tank", [l0 + 0.03, y, s * (zAt(y) - 0.005)], [l1 + 0.005, y, s * (zAt(y) - 0.005)], 0.014, 6, false);
    }
  });
}

/** The skirts and slanted plates that carry the vessel on the frame, at both ends of both sides. */
function saddles(m: MeshBuilder): void {
  for (const e of [-1, 1])
    for (const s of [-1, 1])
      m.scope(`saddle ${e < 0 ? "rear" : "front"} ${s < 0 ? "left" : "right"}`, () => {
        // the skirt along the vessel's flank, curling up round the dished end
        const line: P2[] = [[1.25, 1.66], [4.75, 1.66], [4.92, 1.69], [5.05, 1.77], [5.14, 1.88], [5.19, 1.99]];
        const pts = line.map(([x, y]) => {
          const r = radiusAt(x);
          const z = Math.sqrt(Math.max(0.01, r * r - (y - RAH.axis) ** 2));
          // outward in plan: across the cylinder, turning toward the end on the dish
          const f = Math.max(0, x - RAH.join) / RAH.dish;
          const t = Math.atan2(f * f * RAH.radius, Math.max(0.05, z));
          const wide = 0.13 - 0.08 * f;
          return { a: [e * (x - 0.03 * Math.sin(t)), y, s * (z - 0.03)] as Vec3, b: [e * (x + wide * Math.sin(t)), y, s * (z + wide * Math.cos(t))] as Vec3 };
        });
        const down = (p: Vec3): Vec3 => [p[0], p[1] - 0.05, p[2]];
        for (let i = 1; i < pts.length; i++) {
          const [p, q] = [pts[i - 1]!, pts[i]!];
          m.facets("tank", fan([p.a, p.b, q.b, q.a]), [-e * 0.3, 1, 0]);
          m.facets("saddle", fan([down(p.a), down(p.b), down(q.b), down(q.a)]), [e * 0.3, -1, 0]);
          const mid: Vec3 = [(p.b[0] + q.b[0] - p.a[0] - q.a[0]) / 2, 0, (p.b[2] + q.b[2] - p.a[2] - q.a[2]) / 2];
          m.facets("saddle", fan([p.b, q.b, down(q.b), down(p.b)]), mid);
        }
        for (const [p, dx] of [[pts[0]!, -e], [pts[pts.length - 1]!, e]] as const) m.facets("saddle", fan([p.a, p.b, down(p.b), down(p.a)]), [dx, dx === e ? 0.6 : 0, 0]);
        // the plate from the skirt down to the solebar, narrower at its foot, and the webs behind it
        m.slab("saddle", [[e * 1.32, 1.615, s * 1.0], [e * 4.78, 1.615, s * 1.0], [e * 4.52, 1.235, s * 1.24], [e * 1.75, 1.235, s * 1.24]], [0, -0.02, -s * 0.03]);
        for (const x of [2.0, 3.1, 4.35]) m.slab("saddle", [[e * x, 1.24, s * 1.2], [e * x, 1.6, s * 0.97], [e * x, 1.5, s * 0.7], [e * x, 1.24, s * 0.42]], [e * 0.03, 0, 0]);
      });
}

/** The open frame: channel solebars with their stiffeners, headstocks, bolsters, cross bearers and the centre sill, no deck. */
function frame(c: Wagon): void {
  const m = c.m;
  const { x, y0, y1, z } = RAH.frame;
  m.scope("solebars", () => {
    for (const s of [-1, 1]) {
      c.sideBox("frame", s, -x, x, y0 + 0.022, y1 - 0.022, z - 0.11, z - 0.075);
      c.sideBox("frameLight", s, -x, x, y1 - 0.022, y1, z - 0.13, z);
      c.sideBox("frameLight", s, -x, x, y0, y0 + 0.022, z - 0.13, z);
      for (const q of [-5.3, -3.95, -3.25, -1.7, 0, 1.7, 3.25, 3.95, 5.3]) c.sideBox("frameLight", s, q - 0.05, q + 0.05, y0 + 0.02, y1 - 0.02, z - 0.08, z - 0.02);
    }
  });
  m.scope("cross members", () => {
    for (const e of [-1, 1]) {
      c.box("frame", e * (x - 0.1), e * (x + 0.02), y0 - 0.06, y1 + 0.004, -z - 0.01, z + 0.01);
      c.box("frame", e * 5.05, e * 5.15, y0 + 0.02, y1 - 0.03, -z + 0.12, z - 0.12);
      for (const q of [-0.45, 0.45]) c.box("frame", e * 5.14, e * (x - 0.09), y0 + 0.03, y1 - 0.035, q - 0.06, q + 0.06);
      // the bolster over the pivot
      c.box("frame", e * 3.38, e * 3.82, 0.86, 1.1, -z + 0.12, z - 0.12);
    }
    for (const q of [-1.8, 0, 1.8]) c.box("frame", q - 0.06, q + 0.06, 0.9, 1.1, -z + 0.12, z - 0.12);
    for (const q of [-0.2, 0.2]) c.box("frame", -5.06, 5.06, 0.88, 1.09, q - 0.05, q + 0.05);
  });
  m.scope("rope hooks", () => {
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      // a plate on the solebar with the claw standing off it, open below, as a rope is laid in
      const x0 = 4.92 * e;
      c.sideBox("yellow", s, x0 - 0.05, x0 + 0.05, 0.98, 1.275, z - 0.05, z + 0.05);
      m.slab("yellow", [[x0 - 0.12, 1.28], [x0 + 0.12, 1.28], [x0 + 0.12, 1.17], [x0 + 0.05, 1.13], [x0 - 0.05, 1.13], [x0 - 0.12, 1.17]].map(([x, y]): Vec3 => [x!, y!, s * (z + 0.09)]), [0, 0, -s * 0.05]);
      for (const d of [-1, 1]) m.slab("yellow", [[x0 + d * 0.035, 1.14], [x0 + d * 0.15, 1.1], [x0 + d * 0.11, 1.03], [x0, 1.05]].map(([x, y]): Vec3 => [x!, y!, s * (z + 0.088)]), [0, 0, -s * 0.045]);
    }
  });
  m.scope("brake gear", () => {
    c.logX("frame", 0.75, 1.3, 0.55, 0.78, 0.19, 12);
    c.logX("frameLight", -0.75, 0.55, -0.55, 0.76, 0.18, 12);
    m.rod("bogie", [1.3, 0.78, 0.55], [1.75, 0.7, 0.2], 0.03, 6);
    m.rod("bogie", [-2.35, 0.62, 0], [2.35, 0.62, 0], 0.025, 6);
    c.box("bogie", 1.7, 1.76, 0.6, 0.72, -0.5, 0.5);
    for (const s of [-1, 1]) {
      // the changeover handles' plates under the solebar
      for (const q of [-0.42, 0.12]) {
        c.sideBox("letter", s, q, q + 0.14, 0.72, 0.9, z - 0.09, z - 0.06);
        c.sideBox("red", s, q + 0.03, q + 0.11, 0.75, 0.87, z - 0.07, z - 0.052);
        c.sideBox("frame", s, q + 0.05, q + 0.09, 0.88, 0.96, z - 0.09, z - 0.06);
      }
      m.rod("yellow", [0.52, 0.93, s * (z - 0.05)], [0.72, 0.8, s * (z + 0.02)], 0.018, 6);
    }
  });
}

/** One data board's drawing helpers: x measured from its left edge as the reader sees it. */
function board(c: Wagon, s: number, left: number, w: number, y0: number, y1: number): { put: (mat: string, d0: number, d1: number, a: number, b: number) => void; write: (t: string, d: number, y: number, h: number, ww?: number) => void; line: (d0: number, d1: number, a: number, b: number) => void } {
  const z = 1.33;
  const X = (d: number) => s * (left + d);
  c.sideBox("ink", s, X(0), X(w), y0, y1, z - 0.03, z);
  const put = (mat: string, d0: number, d1: number, a: number, b: number) => c.m.facets(mat, rectTris(X(d0), X(d1), a, b).map(([x, y]): Vec3 => [x, y, s * (z + 0.006)]), [0, 0, s]);
  return {
    put,
    write: (t, d, y, h, ww) => c.m.facets("letter", text(t, s, X(d), y, h, ww ?? h * 0.56, h * 0.15).map(([x, y]): Vec3 => [x, y, s * (z + 0.006)]), [0, 0, s]),
    // an outlined field
    line: (d0, d1, a, b) => {
      const t = 0.01;
      put("letter", d0, d1, a, a + t);
      put("letter", d0, d1, b - t, b);
      put("letter", d0, d0 + t, a + t, b - t);
      put("letter", d1 - t, d1, a + t, b - t);
    },
  };
}

/** The black boards on the saddles, the number on the reader's left and the maker's data on the right, and the solebar's marks. */
function boards(c: Wagon, s: number): void {
  const m = c.m;
  const [a, b, type, serial] = RAH_NUMBER.split(" ") as [string, string, string, string];
  m.scope("number board", () => {
    const q = board(c, s, -4.62, 2.2, 1.27, 2.0);
    q.write(`${a} RIV`, 0.05, 1.855, 0.1);
    q.write(`${b} SK-NCHZ`, 0.05, 1.715, 0.1);
    q.write(`${type} ${serial}`, 0.05, 1.575, 0.1);
    q.write("Zagkks", 0.05, 1.42, 0.115);
    q.write("9-341", 0.62, 1.5, 0.045);
    q.put("letter", 0.05, 0.78, 1.32, 1.345);
    q.put("letter", 0.93, 0.95, 1.38, 1.95);
    q.put("letter", 1.02, 1.6, 1.91, 1.93);
    // the volume, tare and length fields, the load grid and the brake weight
    q.line(1.0, 1.32, 1.76, 1.86);
    q.write("39000 l", 1.02, 1.785, 0.05, 0.024);
    q.line(1.0, 1.32, 1.65, 1.745);
    q.line(1.0, 1.32, 1.545, 1.64);
    q.write("12.79", 1.04, 1.44, 0.05);
    q.line(1.42, 1.98, 1.62, 1.8);
    q.put("letter", 1.42, 1.98, 1.705, 1.715);
    for (const d of [1.56, 1.7, 1.84]) q.put("letter", d, d + 0.008, 1.63, 1.79);
    q.line(1.66, 1.98, 1.38, 1.57);
    q.put("letter", 1.66, 1.98, 1.47, 1.48);
    q.put("letter", 2.02, 2.16, 1.7, 1.93);
  });
  m.scope("hazard plate", () => {
    const x0 = -4.62 + 2.22;
    c.sideBox("band", s, s * x0, s * (x0 + 0.42), 1.22, 1.54, 1.3, 1.335);
    const z = 1.342;
    m.facets("ink", rectTris(s * x0, s * (x0 + 0.42), 1.373, 1.387).map(([x, y]): Vec3 => [x, y, s * z]), [0, 0, s]);
    for (const [t, y, d] of [["265", 1.41, 0.075], ["1017", 1.25, 0.04]] as const) m.facets("ink", text(t, s, s * (x0 + d), y, 0.1, 0.07, 0.016).map(([x, y]): Vec3 => [x, y, s * z]), [0, 0, s]);
  });
  m.scope("maker's board", () => {
    const q = board(c, s, 1.98, 2.2, 1.27, 1.95);
    for (let k = 0; k < 9; k++) {
      q.put("letter", 0.03, [0.34, 0.28, 0.24, 0.26, 0.22, 0.3, 0.24, 0.28, 0.2][k]!, 1.88 - k * 0.055, 1.9 - k * 0.055);
      if (k > 1) q.put("letter", 0.4, 0.4 + [0, 0, 0.17, 0.06, 0.08, 0.1, 0.12, 0.06, 0.12][k]!, 1.88 - k * 0.055, 1.9 - k * 0.055);
    }
    q.put("letter", 0.6, 0.62, 1.34, 1.9);
    q.write("NCHZ", 1.05, 1.76, 0.05);
    for (const [y, w] of [[1.7, 0.56], [1.64, 0.42], [1.53, 0.62], [1.46, 0.62]] as const) q.put("letter", 1.05, 1.05 + w, y, y + 0.022);
    q.put("letter", 0.7, 0.84, 1.48, 1.54);
  });
  m.scope("board stays", () => {
    for (const d of [-4.4, -2.7, 2.2, 3.9]) m.rod("ink", [s * d, 1.92, s * 1.3], [s * d, 1.68, s * 0.98], 0.012, 6, false);
  });
  m.scope("solebar marks", () => {
    const z = s * (RAH.frame.z - 0.068);
    const mark = (t: string, d: number, y: number, h: number) => m.facets("letter", text(t, s, s * d, y, h, h * 0.58, h * 0.16).map(([x, y]): Vec3 => [x, y, z]), [0, 0, s]);
    mark(`${type} ${serial}`, -4.72, 1.03, 0.075);
    mark("R 75 m", -2.65, 1.05, 0.08);
  });
}

/** The ends: crash buffers with red heads, the screw coupling, the hoses, the lamp posts and steps; at +x the brake platform. */
function ends(c: Wagon): void {
  const m = c.m;
  const head = RAH.length / 2;
  const face = RAH.frame.x + 0.02;
  const y = 1.05;
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const drum = (mat: string, z: number, r0: number, a: number, r1: number, b: number, caps = true) => m.sweep(mat, "x", ngon(12, r0, 0, z, y), e * a, ngon(12, r1, 0, z, y), e * b, caps);
      m.scope("buffers", () => {
        for (const z of [-0.875, 0.875]) {
          c.box("frameLight", e * (face - 0.01), e * (face + 0.03), y - 0.2, y + 0.19, z - 0.2, z + 0.2);
          drum("ink", z, 0.155, face + 0.02, 0.155, face + 0.24, false);
          drum("red", z, 0.15, face + 0.22, 0.15, face + 0.44, false);
          for (const q of [0.22, 0.33]) drum("red", z, 0.185, face + q, 0.185, face + q + 0.04);
          drum("red", z, 0.22, face + 0.42, 0.225, head - 0.05);
          drum("red", z, 0.225, head - 0.05, 0.17, head);
          // the maker's label
          c.box("letter", e * (head - 0.13), e * (head - 0.08), y - 0.05, y + 0.05, ...(z > 0 ? [z + 0.21, z + 0.229] : [z - 0.229, z - 0.21]) as P2);
        }
      });
      m.scope("coupling", () => {
        c.box("bogie", e * (face - 0.01), e * (face + 0.04), y - 0.15, y + 0.13, -0.17, 0.17);
        m.slab("steel", [[e * (face + 0.02), y - 0.05, 0.035], [e * (face + 0.3), y - 0.07, 0.035], [e * (face + 0.36), y + 0.02, 0.035], [e * (face + 0.33), y + 0.09, 0.035], [e * (face + 0.02), y + 0.05, 0.035]], [0, 0, -0.07]);
        for (const z of [-0.07, 0.07]) {
          m.rod("steel", [e * (face + 0.16), y - 0.02, z], [e * (face + 0.24), 0.72, z * 0.9], 0.02, 6);
          m.rod("steel", [e * (face + 0.24), 0.6, z * 0.9], [e * (face + 0.22), 0.36, z * 0.9], 0.02, 6);
        }
        m.rod("steel", [e * (face + 0.24), 0.74, 0], [e * (face + 0.235), 0.56, 0], 0.028, 6);
        for (const q of [0.72, 0.6, 0.36]) m.rod("steel", [e * (face + 0.23), q, -0.085], [e * (face + 0.23), q, 0.085], 0.026, 6);
      });
      m.scope("hoses", () => {
        for (const z of [-0.38, 0.38]) {
          const pts: Vec3[] = [[e * (face + 0.02), 0.93, z], [e * (face + 0.15), 0.9, z], [e * (face + 0.23), 0.72, z * 1.06], [e * (face + 0.19), 0.52, z * 1.1], [e * (face + 0.1), 0.45, z * 1.12]];
          for (let i = 1; i < pts.length; i++) m.rod("belly", pts[i - 1]!, pts[i]!, 0.026, 5);
          m.rod("red", [e * (face + 0.03), 0.95, z], [e * (face + 0.03), 1.04, z + 0.06], 0.016, 6);
        }
      });
      m.scope("lamp posts", () => {
        for (const s of [-1, 1]) {
          c.sideBox("frame", s, e * 5.46, e * 5.5, 1.23, 1.52, 1.2, 1.24);
          c.sideBox("red", s, e * 5.44, e * 5.52, 1.52, 1.6, 1.18, 1.26);
        }
      });
      m.scope("steps", () => {
        // the shunter's step hangs under the headstock's corner on the reader's right
        const s = e;
        for (const q of [5.42, 5.74]) c.sideBox("frame", s, e * q, e * (q + 0.03), 0.42, 0.96, 1.24, 1.27);
        for (const h of [0.42, 0.68]) c.sideBox("frameLight", s, e * 5.42, e * 5.77, h, h + 0.03, 1.1, 1.32);
      });
    });
  m.scope("brake platform", () => {
    for (let q = -1.15; q < 1.2; q += 0.11) c.box("grating", 5.16, 5.67, 1.225, 1.25, q, q + 0.05);
    // the black railing: across the end and back along each side
    const bar = (a: Vec3, b: Vec3, r = 0.02) => m.rod("ink", a, b, r, 5);
    for (const s of [-1, 1]) {
      bar([5.12, 1.24, s * 1.26], [5.12, 2.17, s * 1.26]);
      bar([5.12, 2.17, s * 1.26], [5.7, 2.17, s * 1.26]);
      bar([5.12, 1.62, s * 1.26], [5.72, 1.62, s * 1.26]);
      c.sideBox("ink", s, 5.7, 5.76, 1.24, 2.19, 1.22, 1.29);
      bar([5.73, 1.24, s * 0.42], [5.73, 2.17, s * 0.42]);
    }
    for (const h of [1.62, 2.17]) bar([5.73, h, -1.25], [5.73, h, 1.25]);
    // the hand brake: its column at the railing, the wheel lying on top
    bar([5.58, 0.8, 0.42], [5.58, 2.3, 0.42], 0.026);
    const wheel = ngon(10, 0.19, 0, 5.58, 0.42);
    wheel.forEach(([x, z], i) => {
      const [x1, z1] = wheel[(i + 1) % wheel.length]!;
      m.rod("yellow", [x, 2.29, z], [x1, 2.29, z1], 0.02, 5);
    });
    m.rod("ink", [5.39, 2.285, 0.42], [5.77, 2.285, 0.42], 0.014, 6, false);
    m.rod("ink", [5.58, 2.285, 0.23], [5.58, 2.285, 0.61], 0.014, 6, false);
  });
}

/** A Czechoslovak plate-frame bogie: cast axle boxes under leaf springs that hang from slanted links, 2.00 m wheelbase. */
function bogie(c: Wagon, xc: number): void {
  const m = c.m;
  m.bogie(() => {
    const ay = WAGON_WHEEL_R * Math.cos(Math.PI / 24);
    const half = RAH.wheelbase / 2;
    for (const d of [-half, half]) m.scope("wheelset", () => c.wheelset(xc + d, WAGON_WHEEL_R));
    m.scope("side frames", () => {
      for (const s of [-1, 1]) {
        const [z0, z1] = s > 0 ? [0.965, 0.995] : [-0.995, -0.965];
        const plate = (pts: P2[]) => { const r = pts.map(([x, y]): P2 => [xc + x, y]); m.sweep("bogieFrame", "z", r, z0, r, z1); };
        plate([[-0.8, 0.22], [0.8, 0.22], [0.7, 0.48], [-0.7, 0.48]]);
        for (const e of [-1, 1]) {
          // the horns either side of the notch in the middle, the end that rises beyond the axle
          plate([[e * 0.26, 0.48], [e * 0.7, 0.48], [e * 0.74, 0.68], [e * 0.36, 0.7]]);
          plate([[e * 1.2, 0.24], [e * 1.73, 0.52], [e * 1.73, 0.7], [e * 1.26, 0.72]]);
          plate([[e * 0.8, 0.22], [e * 1.2, 0.24], [e * 1.2, 0.31], [e * 0.78, 0.31]]);
          // the lower flange that catches the light
          const lip = (a: P2, b: P2) => m.slab("bogie", [[xc + a[0], a[1], s * 0.95], [xc + b[0], b[1], s * 0.95], [xc + b[0], b[1], s * 1.06], [xc + a[0], a[1], s * 1.06]], [0, 0.03, 0]);
          lip([e * 1.18, 0.21], [e * 1.74, 0.505]);
          // the axle box with its round cover
          const x = xc + e * half;
          c.sideBox("bogieFrame", s, x - 0.19, x + 0.19, 0.31, 0.63, 0.93, 1.08);
          const [a, b] = s > 0 ? [1.07, 1.2] : [-1.2, -1.07];
          m.sweep("bogieFrame", "z", ngon(12, 0.15, 0, x, ay), a, ngon(12, 0.14, 0, x, ay), b);
          m.sweep("bogieDark", "z", ngon(12, 0.09, 0, x, ay), s > 0 ? 1.19 : -1.215, ngon(12, 0.09, 0, x, ay), s > 0 ? 1.215 : -1.19);
          // the leaf spring: the longest leaf on top, the buckle round its middle
          for (const [k, l] of [0.56, 0.43, 0.3].entries()) c.sideBox(k % 2 ? "bogieDark" : "spring", s, x - l, x + l, 0.79 - k * 0.044, 0.832 - k * 0.044, 1.0 + 0.002 * k, 1.1 - 0.002 * k);
          c.sideBox("bogieFrame", s, x - 0.055, x + 0.055, 0.62, 0.86, 0.985, 1.115);
          // the double links from the spring's eyes, splayed outward and down to the frame
          for (const d of [-1, 1]) {
            for (const z of [1.0, 1.1]) m.rod("bogie", [x + d * 0.55, 0.83, s * z], [x + d * 0.68, 0.58, s * z], 0.02, 6, false);
            for (const [px, py] of [[0.55, 0.835], [0.68, 0.575]] as const) m.rod("bogieFrame", [x + d * px, py, s * 0.98], [x + d * px, py, s * 1.13], 0.036, 5);
          }
        }
        m.slab("bogie", [[xc - 0.8, 0.205, s * 0.95], [xc + 0.8, 0.205, s * 0.95], [xc + 0.8, 0.205, s * 1.06], [xc - 0.8, 0.205, s * 1.06]], [0, 0.03, 0]);
        // the number painted on the frame
        m.facets("letter", text(RAH_NUMBER.slice(6), s, xc - s * 0.36, 0.33, 0.075, 0.042, 0.012).map(([x, y]): Vec3 => [x, y, s * 1.001]), [0, 0, s]);
      }
    });
    m.scope("cross members", () => {
      c.box("bogieDark", xc - 0.22, xc + 0.22, 0.52, 0.8, -0.965, 0.965);
      m.prism("bogieDark", ngon(12, 0.2, 0, xc, 0), 0.8, 0.87);
      for (const e of [-1, 1]) {
        c.box("bogieDark", xc + e * 1.64, xc + e * 1.72, 0.54, 0.68, -0.965, 0.965);
        // the brake blocks inside the wheels and their beam
        const x = xc + e * (half - WAGON_WHEEL_R - 0.04);
        for (const z of [-0.735, 0.735]) c.box("bogieFrame", x - 0.035, x + 0.035, 0.3, 0.62, z - 0.05, z + 0.05);
        c.box("bogieFrame", x - 0.03, x + 0.03, 0.4, 0.47, -0.69, 0.69);
      }
    });
  });
}

/** The Rah tank wagon, lettered Zagkks as photographed. */
export function rahTankWagon(): MeshBuilder {
  const c = new Wagon(PALETTE, 0);
  const m = c.m;
  m.scope("vessel", () => vessel(m));
  m.scope("sunshade", () => sunshade(m));
  for (const s of [1, -1]) m.scope(`${s > 0 ? "right" : "left"} side markings`, () => markings(m, s));
  m.scope("top", () => domeAndWalkway(c));
  m.scope("saddles", () => saddles(m));
  m.scope("frame", () => frame(c));
  for (const s of [1, -1]) m.scope(`${s > 0 ? "right" : "left"} side boards`, () => boards(c, s));
  ends(c);
  m.scope("running gear", () => { for (const e of [-1, 1]) m.scope(`bogie ${e < 0 ? 1 : 2}`, () => bogie(c, (e * RAH.pivots) / 2)); });
  return m;
}

/** The Rah from afar: the round vessel with its orange band, the dome, the frame, the boards and the platform. */
export function rahTankWagonLod(): MeshBuilder {
  const { axis, radius, dome, frame: f, band } = RAH;
  const tank = ngon(8, radius + 0.03, Math.PI / 8, 0, axis).map(([z, y]) => [z, y] as const);
  const items: WagonLodItem[] = [
    { name: "frame", kind: "block", x: [-f.x, f.x], y: [f.y0, f.y1], z: f.z, side: "frame" },
    { name: "tank", kind: "sweep", axis: "x", sec: tank, a: [-5.1, 5.1], wall: [[1, band[0], "tank"], [band[0], band[1], "band"], [band[1], 4, "shade"]], caps: "tank" },
    { name: "dome", kind: "block", x: [dome.x - 0.45, dome.x + 0.45], y: [3.3, dome.top], z: 0.45, side: "tank", end: "tank", top: "tank" },
    { name: "boards", kind: "panels", rects: [[-4.62, -2.42, 1.27, 1.98], [1.98, 4.18, 1.27, 1.98]], z: 1.3, mat: "ink" },
...[-1, 1].map((e): WagonLodItem => ({ name: "buffer heads", optional: 20, kind: "block", x: [-6.36, 6.36], y: [0.85, 1.25], z: e > 0 ? [0.68, 1.07] : [-1.07, -0.68], side: false, end: "red", top: false })),
    { name: "buffer sides", optional: 15, kind: "panels", rects: [[-6.36, -5.78, 0.85, 1.25], [5.78, 6.36, 0.85, 1.25]], z: 1.07, mat: "red" },
    { name: "ladder", optional: 10, kind: "panels", rects: [[-1.2, -0.86, 0.7, 3.0]], z: 1.36, mat: "seam" },
  ];
  return wagonLod({ palette: { ...WAGON_PALETTE, ...PALETTE }, centre: 0, bogies: [[-3.6, 2.0], [3.6, 2.0]], items });
}

