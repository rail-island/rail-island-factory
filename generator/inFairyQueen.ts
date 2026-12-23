// East Indian Railway No. 22 "Fairy Queen" (Kitson, Thompson and Hewitson,
// Leeds, 1855; 2-2-2WT, 5 ft 6 in gauge) as restored and run by the National
// Rail Museum, New Delhi, and its small four-wheeled tender, drawn on the steam
// kit (steamLoco.ts) with their own parts, as the Rocket is (rocket.ts): the
// outside plate frames cut into two arches over a long footboard, the 6 ft
// driving wheel under its green splasher lettered FAIRY QUEEN with the sandbox
// ahead of it, the inclined cylinders in their big round drums with bolted brass
// covers beside the smokebox, the green sheet that sweeps down in an S from the
// smokebox over both drums, the black door with its gold eight-pointed star, the
// slim chimney with a blue foot, a flared copper top and its two ornaments, the
// big headlamp, the black boiler with brass bands, the copper dome, the arched
// canopy with gold stars, the cab's side sheets, the brake gear behind it, and
// the red buffer beam lettered EIR 22 over the bar guard. See
// docs/models/india-trains.md and assets/eir-fairy-queen/SOURCES.md.
//
// Measured by one camera fit through seven photographs (buffers 1.956 m apart at
// 1.10 m, 6 ft driver as scales; within about 1%): beam 2.50 m by 0.32 m, its top
// at 1.25; footplate 1.20; smokebox 1.14 m across about 1.76; drums 0.49 m across,
// 2.04 m apart, their fronts at 1.47; chimney lip 3.48, ornaments to 3.9; dome
// 0.62 m, top 3.02; canopy 2.56 m wide, eaves 3.35, crown 3.57. Lengthwise the
// same fit gives 9.2 m over the buffers; the shipped length is 7.7 m, so stations
// are M(s) = 0.45 + 0.849 (s - 0.59) and only the round parts keep their length.
//
// Every length is in metres along the vehicle from its front buffer heads
// (source x, growing rearward), y up from the rail top, z across (+ right).

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { buildLoco, type LocoSpec } from "./steamLoco.ts";
import { steamLocoLod } from "./lodSteam.ts";
import { axleHeight, type SteamWheel } from "./steamGear.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { mirrored } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

const mat = (color: string, roughness: number, metallic?: number): MaterialSpec => ({ color, roughness, ...(metallic ? { metallic } : {}) });

/** The museum's running livery (2017 photograph): green, black, brass, copper and a red beam. */
export const FQ_PALETTE: Record<string, MaterialSpec> = {
  paint: mat("#2fae5c", 0.5),
  jacket: mat("#19191c", 0.4),
  smokebox: mat("#1c1d20", 0.7),
  frame: mat("#1f2022", 0.7),
  black: mat("#18181a", 0.75),
  wheel: mat("#1d1e20", 0.65),
  brass: { color: "#d0ab5c", metallic: 0.45, roughness: 0.35 },
  bolt: { color: "#98743a", metallic: 0.4, roughness: 0.45 },
  star: { color: "#d8b262", metallic: 0.3, roughness: 0.4 },
  copper: { color: "#cf8a5c", metallic: 0.45, roughness: 0.35 },
  blue: mat("#3f86c6", 0.5),
  beam: mat("#c0242a", 0.55),
  yellow: mat("#e8c02c", 0.5),
  silver: mat("#c3c6c8", 0.45, 0.3),
  white: mat("#f0efe8", 0.6),
  maroon: mat("#5c1f22", 0.55),
  plate: mat("#b3242a", 0.5),
  plateText: { color: "#d9b04a", metallic: 0.4, roughness: 0.35 },
  floor: mat("#5a4632", 0.85),
};

/** The engine's measures (source metres). */
export const FQ = {
  /** Over the buffer heads; the beams' outer faces 0.45 m inside them. */
  length: 7.7,
  beam: { inset: 0.45, half: 1.25, y0: 0.93, y1: 1.25 },
  buffer: { y: 1.1, z: 0.978, r: 0.21 },
  /** Footplate top. */
  deck: 1.2,
  /** Leading, driving (6 ft) and trailing axles; 3 ft 6 in carrying wheels. */
  lead: { x: 1.42, d: 1.07 },
  driver: { x: 3.68, d: 1.83 },
  trail: { x: 5.7, d: 1.07 },
  /** Boiler centre line and barrel radius; the smokebox's radius, front and rear. */
  boilerY: 1.76,
  barrelR: 0.5,
  smokebox: { r: 0.57, x0: 0.54, x1: 1.45 },
  /** The chimney: its axis, the blue foot's top, the copper's foot, the lip and the ornaments' tip. */
  chimney: { x: 0.883, r: 0.18, foot: 2.6, copper: 3.24, lip: 3.48, lipR: 0.29, top: 3.9 },
  dome: { x: 2.6, r: 0.31, top: 3.02 },
  firebox: { x0: 3.98, x1: 5.0 },
  /** The canopy: from x0 to x1, eaves and crown, half width. */
  canopy: { x0: 4.35, x1: 7.2, eaves: 3.35, crown: 3.57, half: 1.28 },
  /** The cylinder drums: front cover, rear end, the axis' height at the front, radius, |z|. */
  drum: { x0: 0.53, x1: 1.6, y0: 1.47, r: 0.235, z: 1.02 },
  crank: 0.28,
  /** The outside frames' plates. */
  frameZ: [1.11, 1.15] as const,
} as const;

const LEAD: SteamWheel = { x: FQ.lead.x, d: FQ.lead.d, spokes: 10 };
const DRIVER: SteamWheel = { x: FQ.driver.x, d: FQ.driver.d, spokes: 18 };
const TRAIL: SteamWheel = { x: FQ.trail.x, d: FQ.trail.d, spokes: 10 };

/** The cylinders' incline: the axis through the driving axle and the drum's front. */
export const FQ_INCLINE = Math.atan((FQ.drum.y0 - axleHeight(DRIVER)) / (FQ.driver.x - FQ.drum.x0));
/** The drums' axis height at source x. */
const drumY = (x: number): number => FQ.drum.y0 - (x - FQ.drum.x0) * Math.tan(FQ_INCLINE);

// --- small tools ------------------------------------------------------------------------------

/** A rod between two source points (x, y, z). */
function rod(t: Steam, m: string, a: Vec3, b: Vec3, r: number, n = 6, ends = true): void {
  t.m.rod(m, [t.X(a[0]), a[1], a[2]], [t.X(b[0]), b[1], b[2]], r, n, ends);
}

/** A bent pipe through source points. */
function pipe(t: Steam, m: string, pts: Vec3[], r: number, n = 6): void {
  for (let i = 0; i + 1 < pts.length; i++) rod(t, m, pts[i]!, pts[i + 1]!, r, n);
}

/** Flat faces over consecutive points of two polylines of source points, facing `normal` (model axes). */
function strip(t: Steam, m: string, a: Vec3[], b: Vec3[], normal: Vec3): void {
  const P = (p: Vec3): Vec3 => [t.X(p[0]), p[1], p[2]];
  const out: Vec3[] = [];
  const same = (p: Vec3, q: Vec3) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 1e-6;
  for (let i = 0; i + 1 < a.length; i++) {
    const [p, q, r, s] = [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!];
    if (!same(p, q) && !same(q, r)) out.push(P(p), P(q), P(r));
    if (!same(p, s) && !same(s, r)) out.push(P(p), P(r), P(s));
  }
  t.m.facets(m, out, normal);
}

/** A curved sheet over two polylines, each piece facing away from `inside` (source points). */
function sheet(t: Steam, m: string, a: Vec3[], b: Vec3[], inside: (i: number) => Vec3): void {
  for (let i = 0; i + 1 < a.length; i++) {
    const [p, q, r] = [a[i]!, a[i + 1]!, b[i]!];
    const u: Vec3 = [-(q[0] - p[0]), q[1] - p[1], q[2] - p[2]];
    const v: Vec3 = [-(r[0] - p[0]), r[1] - p[1], r[2] - p[2]];
    let n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const c = inside(i);
    if (n[0] * -(p[0] - c[0]) + n[1] * (p[1] - c[1]) + n[2] * (p[2] - c[2]) < 0) n = [-n[0], -n[1], -n[2]];
    const l = Math.hypot(n[0], n[1], n[2]);
    strip(t, m, [p, q], [r, b[i + 1]!], [n[0] / l, n[1] / l, n[2] / l]);
  }
}

/** A plate on side s between |z| = a and b: under the level `top`, over the profile `foot` of (x, y) points. */
function plateOver(t: Steam, m: string, s: number, foot: Pt[], top: number, a: number, b: number): void {
  const at = (z: number, y?: number) => foot.map(([x, yy]): Vec3 => [x, y ?? yy, s * z]);
  strip(t, m, at(b), at(b, top), [0, 0, s]);
  strip(t, m, at(a), at(a, top), [0, 0, -s]);
  const mid = (i: number): Vec3 => [(foot[i]![0] + foot[i + 1]![0]) / 2, top + 9, 0];
  sheet(t, m, at(a), at(b), mid);
  strip(t, m, [[foot[0]![0], top, s * a], [foot[foot.length - 1]![0], top, s * a]], [[foot[0]![0], top, s * b], [foot[foot.length - 1]![0], top, s * b]], [0, 1, 0]);
  for (const [p, e] of [[foot[0]!, 1], [foot[foot.length - 1]!, -1]] as const) strip(t, m, [[p[0], p[1], s * a], [p[0], p[1], s * b]], [[p[0], top, s * a], [p[0], top, s * b]], [e, 0, 0]);
}

/** A painted line `w` wide along (x, y) points on the face |z| = face of side s, on the left of its direction. */
function lining(t: Steam, m: string, s: number, pts: Pt[], w: number, face: number): void {
  const n = pts.map((p, i): Pt => {
    const [q, r] = [pts[Math.max(0, i - 1)]!, pts[Math.min(pts.length - 1, i + 1)]!];
    const l = Math.hypot(r[0] - q[0], r[1] - q[1]);
    return [p[0] - ((r[1] - q[1]) / l) * w, p[1] + ((r[0] - q[0]) / l) * w];
  });
  strip(t, m, pts.map(([x, y]): Vec3 => [x, y, s * face]), n.map(([x, y]): Vec3 => [x, y, s * face]), [0, 0, s]);
}

/** A star of `n` points as triangles in (u, v) about (cu, cv). */
function star(n: number, cu: number, cv: number, outer: number, inner: number, rot = Math.PI / 2): Pt[] {
  const out: Pt[] = [];
  const P = (a: number, r: number): Pt => [cu + r * Math.cos(a), cv + r * Math.sin(a)];
  for (let k = 0; k < n; k++) {
    const a = rot + (k / n) * Math.PI * 2;
    const h = Math.PI / n;
    out.push([cu, cv], P(a - h, inner), P(a, outer), [cu, cv], P(a, outer), P(a + h, inner));
  }
  return out;
}

/** `text` on a vertical face at |z| = face on side s, centred at source x, its foot at y, reading from outside. */
function sideText(t: Steam, matName: string, s: number, x: number, y: number, text: string, face: number, h: number): void {
  const w = h * 0.58;
  const gap = h * 0.2;
  const width = strokeWidth(text, w, gap);
  const u0 = t.X(x) + (s > 0 ? -width / 2 : width / 2);
  t.m.facets(matName, strokeText(text, u0, y, h, w, gap, s < 0).map(([u, v]): Vec3 => [u, v, s * face]), [0, 0, s]);
}

/** `text` on an arch of radius r about (cx, cy), on the face |z| = face of side s, reading from outside. */
function archText(t: Steam, matName: string, s: number, cx: number, cy: number, r: number, text: string, face: number, h: number): void {
  const w = h * 0.6;
  const pitch = (w + h * 0.24) / r;
  const pts: Vec3[] = [];
  for (let i = 0; i < text.length; i++) {
    const a = (i - (text.length - 1) / 2) * pitch; // clockwise from the crown as read
    for (const [u, v] of strokeText(text[i]!, -w / 2, 0, h, w, 0)) {
      const read = Math.sin(a) * (r + v) + Math.cos(a) * u;
      const up = Math.cos(a) * (r + v) - Math.sin(a) * u;
      pts.push([t.X(cx) + s * read, cy + up, s * face]);
    }
  }
  t.m.facets(matName, pts, [0, 0, s]);
}

/** A red number plate with a gold rim and lettering on side s. */
function numberPlate(t: Steam, s: number, x: number, y: number, text: string, face: number): void {
  const h = 0.1;
  const half = strokeWidth(text, h * 0.58, h * 0.2) / 2 + 0.035;
  t.sideBox("star", s, x - half - 0.012, x + half + 0.012, y - 0.092, y + 0.092, face, face + 0.006);
  t.sideBox("plate", s, x - half, x + half, y - 0.08, y + 0.08, face + 0.006, face + 0.012);
  sideText(t, "plateText", s, x, y - h / 2, text, face + 0.015, h);
}

// --- frames and footplate ---------------------------------------------------------------------

/** The two arches of the outside plate: round the leading wheel's front, and from ahead of the driver to over the trailing wheel. */
const LEAD_ARCH: Pt[] = [[0.6, 0.93], [0.68, 0.97], [1.02, 0.97], [1.15, 0.92], [1.26, 0.8], [1.33, 0.67], [1.37, 0.55]];
const MAIN_ARCH: Pt[] = [[1.79, 0.55], [1.83, 0.7], [1.9, 0.83], [2.02, 0.93], [2.16, 0.98], [5.13, 0.98], [5.26, 0.93], [5.36, 0.8], [5.43, 0.55]];
const HOLE: Pt[] = [[5.92, 0.67], [5.94, 0.84], [6.02, 0.94], [6.14, 0.97], [6.28, 0.94], [6.4, 0.82], [6.44, 0.67]];

/** The outside frames: arched plates lined in gold, their bolts, struts, pipe, lubricators and the long footboard. */
function frames(t: Steam): void {
  const m = t.m;
  const [a, b] = FQ.frameZ;
  const top = FQ.deck - 0.03;
  m.scope("frames", () => {
    for (const s of [-1, 1]) {
      m.scope("plates", () => {
        plateOver(t, "frame", s, [...LEAD_ARCH, ...MAIN_ARCH], top, a, b);
        plateOver(t, "frame", s, [MAIN_ARCH[MAIN_ARCH.length - 1]!, [5.92, 0.55]], top, a, b);
        plateOver(t, "frame", s, HOLE, top, a, b);
        t.sideBox("frame", s, 5.92, 6.44, 0.55, 0.67, a, b);
        plateOver(t, "frame", s, [[6.44, 0.55], [6.78, 0.55], [6.8, 0.86], [7.1, 0.86]], top, a, b);
        // the inner frames that carry the axles
        t.sideBox("black", s, 0.6, 7.1, 0.86, 1.14, 0.6, 0.64);
        for (const w of [LEAD, DRIVER, TRAIL]) t.sideBox("black", s, w.x - 0.17, w.x + 0.17, axleHeight(w) - 0.2, 0.87, 0.59, 0.65);
      });
      m.scope("lining", () => {
        lining(t, "brass", s, LEAD_ARCH, 0.026, b + 0.003);
        lining(t, "brass", s, MAIN_ARCH, 0.026, b + 0.003);
        lining(t, "brass", s, [...HOLE, HOLE[0]!], 0.02, b + 0.003);
      });
      m.scope("bolts", () => {
        const spots: Pt[] = [[1.46, 0.98], [1.6, 0.92], [1.72, 1.0], [1.46, 0.8], [1.72, 0.8], [2.4, 1.05], [3.4, 1.05], [4.6, 1.05], [5.55, 0.98], [5.8, 0.98], [5.55, 0.74], [6.55, 0.98], [6.7, 0.74]];
        const pts: Vec3[] = [];
        for (const [x, y] of spots) {
          for (const [u, v] of [[0, 2], [2, 4], [4, 0]] as const) for (const k of u === 0 ? [u, 1, v] : u === 2 ? [u, 3, v] : [u, 5, 0]) pts.push([t.X(x) + 0.018 * Math.cos((k * Math.PI) / 3), y + 0.018 * Math.sin((k * Math.PI) / 3), s * (b + 0.004)]);
          for (const k of [0, 2, 4]) pts.push([t.X(x) + 0.018 * Math.cos((k * Math.PI) / 3), y + 0.018 * Math.sin((k * Math.PI) / 3), s * (b + 0.004)]);
        }
        m.facets("steel", pts, [0, 0, s]);
      });
      m.scope("struts", () => {
        for (const x of [3.3, 4.27]) t.sideBox("silver", s, x - 0.02, x + 0.02, 0.545, 1.0, a - 0.03, a - 0.005);
      });
      // the green brake pipe along the frame top, bent down behind the beam
      m.scope("pipe", () => {
        const z = s * (b + 0.035);
        pipe(t, "paint", [[0.62, 0.86, z], [0.66, 1.04, z], [0.76, 1.1, z], [6.85, 1.1, z], [6.95, 1.0, z], [6.95, 0.8, z]], 0.024, 5);
        for (const x of [1.55, 3.0, 4.45, 5.9]) t.sideBox("paint", s, x - 0.02, x + 0.02, 1.065, 1.135, b, b + 0.066);
      });
      // the axle box lubricators on the two pedestals
      m.scope("lubricators", () => {
        for (const x of [1.58, 5.66]) {
          t.sideBox("paint", s, x - 0.07, x + 0.07, 0.62, 0.76, b - 0.01, b + 0.07);
          t.sideBox("yellow", s, x - 0.08, x + 0.08, 0.546, 0.62, b - 0.01, b + 0.09);
        }
      });
      m.scope("footboard", () => {
        t.sideBox("black", s, 0.42, 6.85, 0.5, 0.545, 1.02, 1.32);
        t.sideBox("yellow", s, 0.42, 6.85, 0.502, 0.543, 1.32, 1.327);
        t.sideBox("yellow", s, 0.413, 0.42, 0.502, 0.543, 1.03, 1.32);
      });
    }
    // the well tank between the frames ahead of the driving axle, and the ash pan behind it
    m.scope("well tank", () => {
      t.box("black", 2.0, 3.25, 0.52, 1.12, -0.57, 0.57);
      for (const s of [-1, 1]) lining(t, "brass", s, [[2.1, 0.62], [3.15, 0.62], [3.15, 1.04], [2.1, 1.04], [2.1, 0.62]], 0.02, 0.573);
      t.box("black", 4.1, 5.0, 0.55, 1.12, -0.5, 0.5);
    });
  });
}

/** The footplate: the middle deck, the ledges over the frames and the cab floor. */
function footplate(t: Steam): void {
  const d = FQ.deck;
  const x1 = FQ.length - FQ.beam.inset - 0.15;
  t.m.scope("footplate", () => {
    t.box("black", 1.5, x1, d - 0.04, d, -0.62, 0.62);
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 1.66, x1, d - 0.03, d, 1.03, 1.17);
      t.sideBox("floor", s, 1.66, x1, d - 0.05, d - 0.004, 1.17, 1.178);
      t.sideBox("black", s, 4.72, x1, d - 0.04, d, 0.62, 1.03);
    }
    t.box("floor", 5.05, 6.74, d, d + 0.02, -1.05, 1.05);
  });
}

// --- draw gear --------------------------------------------------------------------------------

/** A buffer beam with its yellow border, the big buffers, the hook and, `guarded`, the bar guard. */
function beamEnd(t: Steam, e: 1 | -1, head: number, text?: string, guarded = false): void {
  const m = t.m;
  const { inset, half, y0, y1 } = FQ.beam;
  const by = FQ.buffer.y;
  const face = head + e * inset;
  m.scope(e > 0 ? "front draw gear" : "rear draw gear", () => {
    m.scope("buffer beam", () => {
      t.box("beam", face, face + e * 0.15, y0, y1, -half, half);
      const X = t.X(face) + e * 0.003;
      const band = (z0: number, z1: number, ya: number, yb: number) => m.slab("yellow", [[X, ya, z0], [X, ya, z1], [X, yb, z1], [X, yb, z0]], [-e * 0.002, 0, 0]);
      band(-half, half, y1 - 0.03, y1);
      for (const s of [-1, 1]) band(s * (half - 0.03), s * half, y0, y1 - 0.03);
      if (text) {
        // the letters left of the coupling, the number right of it
        const h = 0.17;
        const w = h * 0.58;
        const gap = h * 0.32;
        text.split(" ").forEach((word, i) => {
          const zc = (i === 0 ? 0.42 : -0.42) * e;
          const width = strokeWidth(word, w, gap);
          m.facets("plateText", strokeText(word, zc + (e * width) / 2, 1.0, h, w, gap, e > 0).map(([u, v]): Vec3 => [X + e * 0.002, v, u]), [e, 0, 0]);
        });
      }
      // the bolts beside the buffers
      const pts: Vec3[] = [];
      for (const s of [-1, 1]) for (const y of [0.98, 1.06, 1.14]) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const) pts.push([X, y + v * 0.013, s * 1.185 + u * 0.013]);
      m.facets("maroon", pts, [e, 0, 0]);
    });
    m.scope("buffers", () => {
      for (const s of [-1, 1]) {
        const z = s * FQ.buffer.z;
        t.box("black", face, face - e * 0.03, by - 0.14, by + 0.13, z - 0.15, z + 0.15);
        t.cylX("black", face - e * 0.03, face - e * 0.24, z, by, 0.105, 12);
        t.cylX("silver", face - e * 0.24, head + e * 0.05, z, by, 0.085, 12, false);
        const ring = (r: number) => ngon(18, r, 0, z, by);
        m.sweep("silver", "x", ring(0.12), t.X(head + e * 0.08), ring(FQ.buffer.r), t.X(head + e * 0.035), false);
        t.cylX("silver", head + e * 0.035, head, z, by, FQ.buffer.r, 18);
      }
    });
    m.scope("coupling", () => {
      t.box("beam", face, face - e * 0.02, 1.0, 1.18, -0.1, 0.1);
      const hook: Pt[] = [[0.012, 1.09], [0.16, 1.09], [0.25, 1.15], [0.33, 1.13], [0.35, 1.04], [0.29, 0.97], [0.21, 0.97]];
      for (let i = 0; i + 1 < hook.length; i++) rod(t, "silver", [face - e * hook[i]![0], hook[i]![1], 0], [face - e * hook[i + 1]![0], hook[i + 1]![1], 0], i > 4 ? 0.028 : 0.045, 5);
      // the screw link hanging from the hook, the two brake hoses beside it
      for (const z of [-0.05, 0.05]) rod(t, "black", [face - e * 0.12, 1.06, z], [face - e * 0.1, 0.62, z], 0.017);
      rod(t, "black", [face - e * 0.1, 0.62, -0.16], [face - e * 0.1, 0.62, 0.16], 0.024);
      for (const [z, mm] of [[-0.24, "paint"], [-0.4, "silver"]] as const) {
        rod(t, mm, [face - e * 0.004, 0.98, z], [face - e * 0.12, 0.92, z], 0.032);
        pipe(t, "black", [[face - e * 0.12, 0.92, z], [face - e * 0.16, 0.7, z + 0.02], [face - e * 0.14, 0.5, z + 0.09], [face - e * 0.06, 0.42, z + 0.16]], 0.026, 5);
      }
    });
    if (guarded) guard(t, face);
  });
}

/** The bar guard under the front beam: a frame bowed forward at its foot, a rail across it, bars and two striped plates. */
function guard(t: Steam, face: number): void {
  const m = t.m;
  m.scope("guard", () => {
    const top = 0.93, foot = 0.16, w = 1.17;
    /** How far the guard's foot stands forward of the beam at z. */
    const bow = (z: number) => 0.2 * Math.min(1, (w - Math.abs(z)) / 0.55);
    const at = (z: number, y: number): Vec3 => [face + 0.06 - bow(z) * ((top - y) / (top - foot)), y, z];
    for (const s of [-1, 1]) t.sideBox("black", s, face + 0.02, face + 0.1, foot, top, w - 0.03, w + 0.04);
    const zs = [-w, -0.62, 0.62, w];
    for (const [y, h, d] of [[foot + 0.03, 0.04, 0.025], [0.62, 0.02, 0.012]] as const) {
      for (let i = 0; i < 3; i++) {
        const [p, q] = [at(zs[i]!, y), at(zs[i + 1]!, y)];
        const X = (v: Vec3, dx: number) => t.X(v[0]) + dx;
        m.slab("black", [[X(p, d), y - h, p[2]], [X(q, d), y - h, q[2]], [X(q, d), y + h, q[2]], [X(p, d), y + h, p[2]]], [-2 * d, 0, 0]);
      }
    }
    for (let i = 0; i < 13; i++) {
      const z = -1.02 + (2.04 * i) / 12;
      if (Math.abs(z) < 0.01) continue;
      const [p, q] = [at(z, top), at(z, foot + 0.03)];
      m.slab("black", [[t.X(p[0]) + 0.012, p[1], z - 0.016], [t.X(p[0]) + 0.012, p[1], z + 0.016], [t.X(q[0]) + 0.012, q[1], z + 0.016], [t.X(q[0]) + 0.012, q[1], z - 0.016]], [-0.024, 0, 0]);
    }
    // the plates striped black and yellow at the corners
    for (const s of [-1, 1]) {
      const X = t.X(at(0.62, foot)[0]) + 0.04;
      const z = s * 0.62;
      m.slab("black", [[X, 0.1, z - 0.11], [X, 0.1, z + 0.11], [X, 0.36, z + 0.11], [X, 0.36, z - 0.11]], [-0.02, 0, 0]);
      const pts: Vec3[] = [];
      for (const k of [0, 1, 2]) {
        const y = 0.115 + k * 0.08;
        for (const [u, v] of [[-1, 0], [1, 0.05], [1, 0.09], [-1, 0], [1, 0.09], [-1, 0.04]] as const) pts.push([X + 0.003, Math.min(0.355, y + v), z + u * 0.1]);
      }
      m.facets("yellow", pts, [1, 0, 0]);
    }
  });
}

// --- smokebox, cylinders and chimney ----------------------------------------------------------

/**
 * The smokebox sheet's outline on the right side at source x, from the crown outward: down the round
 * smokebox to 17 degrees above its middle, a hollow curve, a straight fall touching the drum, round
 * the drum's outside and down to the frame.
 */
export function fqSheet(x: number): Pt[] {
  const cy = FQ.boilerY, R = FQ.smokebox.r;
  const r = FQ.drum.r + 0.012, dz = FQ.drum.z, dy = drumY(x);
  const out: Pt[] = [];
  const end = (17 * Math.PI) / 180;
  for (let i = 0; i <= 9; i++) {
    const a = Math.PI / 2 - ((Math.PI / 2 - end) * i) / 9;
    out.push([R * Math.cos(a), cy + R * Math.sin(a)]);
  }
  const p0 = out[out.length - 1]!;
  const c: Pt = [0.6, 1.875];
  // the tangent from c to the drum's top
  const L = Math.hypot(dz - c[0], dy - c[1]);
  const at = Math.atan2(c[1] - dy, c[0] - dz) - Math.acos(r / L);
  const q: Pt = [dz + r * Math.cos(at), dy + r * Math.sin(at)];
  const p2: Pt = [c[0] + (q[0] - c[0]) * 0.3, c[1] + (q[1] - c[1]) * 0.3];
  for (const k of [0.33, 0.67, 1]) out.push([(1 - k) ** 2 * p0[0] + 2 * k * (1 - k) * c[0] + k * k * p2[0], (1 - k) ** 2 * p0[1] + 2 * k * (1 - k) * c[1] + k * k * p2[1]]);
  const last = (-38 * Math.PI) / 180;
  for (let i = 0; i <= 7; i++) {
    const a = at + ((last - at) * i) / 7;
    out.push([dz + r * Math.cos(a), dy + r * Math.sin(a)]);
  }
  out.push([FQ.frameZ[1] + 0.02, Math.min(out[out.length - 1]![1] - 0.03, 1.13)]);
  return out;
}

/** The green sheet over smokebox and drums, its brass edges, and the black plates closing it in front and behind. */
function smokeboxSheet(t: Steam): void {
  const m = t.m;
  const { x0, x1 } = FQ.smokebox;
  const cuts: Array<[number, string]> = [[x0, "brass"], [x0 + 0.05, "paint"], [x1 - 0.05, "brass"], [x1, ""]];
  m.scope("smokebox sheet", () => {
    for (const s of [-1, 1]) {
      const ring = (x: number) => fqSheet(x).map(([z, y]): Vec3 => [x, y, s * z]);
      for (let i = 0; i < 3; i++) {
        const [xa, name] = cuts[i]!;
        const xb = cuts[i + 1]![0];
        const [p, q] = [ring(xa), ring(xb)];
        // the normals point away from the smokebox's middle, then, on the hollow and the drum, from below
        sheet(t, name, p, q, (k) => (k < 9 ? [xa, FQ.boilerY, 0] : k < 12 ? [xa, 0, s * 0.6] : [xa, drumY(xa), s * FQ.drum.z]));
      }
      // the end plates, from the outline down to the frames' top; the front one set back behind the edge
      for (const [x, e] of [[x0 + 0.02, 1], [x1 - 0.004, -1]] as const) {
        const line = fqSheet(x).slice(0, 14).map(([z, y]): Pt => [Math.min(z, FQ.drum.z + 0.08), y - 0.004]);
        strip(t, "smokebox", line.map(([z, y]): Vec3 => [x, y, s * z]), line.map(([z]): Vec3 => [x, 1.15, s * z]), [e, 0, 0]);
      }
      // the inside of the front edge
      const edge = ring(x0), back = ring(x0 + 0.02);
      const inner = (p: Vec3[], d: number) => p.slice(0, 14).map((v, i): Vec3 => (i < 10 ? [v[0], FQ.boilerY + (v[1] - FQ.boilerY) * (1 - d), v[2] * (1 - d)] : [v[0], v[1] - d * 0.57, v[2]]));
      strip(t, "brass", edge.slice(0, 14), inner(edge, 0.045), [1, 0, 0]);
      sheet(t, "brass", inner(edge, 0.045), inner(back, 0.045), (k) => (k < 9 ? [x0, 9, s * 4] : [x0, 9, s * 0.8]));
      // a small gold star on the drum's side
      const y = drumY(0.98), r = FQ.drum.r + 0.018, a = 0.5;
      m.facets("star", star(5, 0, 0, 0.06, 0.024).map(([u, v]): Vec3 => [t.X(0.98) + u, y + r * Math.sin(a) + v * Math.cos(a), s * (FQ.drum.z + r * Math.cos(a) - v * Math.sin(a))]), [0, Math.sin(a), s * Math.cos(a)]);
      // the scalloped foot bolted to the frame
      for (let i = 0; i < 5; i++) t.sideBox("paint", s, 0.66 + i * 0.16, 0.74 + i * 0.16, 1.06, 1.14, FQ.frameZ[1], FQ.frameZ[1] + 0.018);
    }
  });
}

/** The round door with its star, straps and handle, the bolted ring round it. */
function smokeboxDoor(t: Steam): void {
  const m = t.m;
  const x0 = FQ.smokebox.x0;
  const y = FQ.boilerY;
  m.scope("smokebox door", () => {
    m.tube("brass", "x", 0, y, 0.492, 0.468, t.X(x0 + 0.02), t.X(x0 - 0.012), 24);
    const ring = (r: number) => ngon(24, r, 0, 0, y);
    m.sweep("smokebox", "x", ring(0.468), t.X(x0 + 0.02), ring(0.46), t.X(x0 - 0.03), false);
    m.sweep("smokebox", "x", ring(0.46), t.X(x0 - 0.03), ring(0.41), t.X(x0 - 0.06), true);
    m.facets("star", star(8, 0, y, 0.4, 0.17).map(([z, yy]): Vec3 => [t.X(x0 - 0.06) + 0.004, yy, z]), [1, 0, 0]);
    // two straps to the hinge on the engine's left, the dart and its handles
    for (const dy of [0.17, -0.15]) t.box("black", x0 - 0.085, x0 - 0.066, y + dy - 0.022, y + dy + 0.022, -0.53, 0.02);
    t.box("black", x0 - 0.075, x0 + 0.02, y - 0.2, y + 0.22, -0.545, -0.525);
    rod(t, "steel", [x0 - 0.06, y, 0], [x0 - 0.17, y, 0], 0.035, 8);
    rod(t, "steel", [x0 - 0.13, y, 0], [x0 - 0.13, y - 0.17, 0.02], 0.014);
    rod(t, "steel", [x0 - 0.16, y, 0], [x0 - 0.16, y + 0.05, -0.16], 0.014);
    m.scope("rivets", () => {
      const pts: Vec3[] = [];
      const X = t.X(x0 + 0.02) + 0.004;
      for (let i = 0; i < 32; i++) {
        const a = -0.35 + ((Math.PI + 0.7) * i) / 31;
        const [z, yy] = [0.518 * Math.cos(a), y + 0.518 * Math.sin(a)];
        for (const [u, v] of [[-1, 0], [0, -1], [1, 0], [-1, 0], [1, 0], [0, 1]] as const) pts.push([X, yy + v * 0.013, z + u * 0.013]);
      }
      m.facets("steel", pts, [1, 0, 0]);
    });
    // the brass drain cocks beside the smokebox
    for (const s of [-1, 1]) t.cylX("brass", x0 - 0.03, x0 + 0.02, s * 0.655, 1.5, 0.045, 8);
  });
}

/** The cylinder drums: the inclined barrel's rear, its flange, and the bolted brass cover with the black burst and boss. */
function drums(t: Steam): void {
  const m = t.m;
  const { x0, x1, r, z } = FQ.drum;
  const [c, sn] = [Math.cos(FQ_INCLINE), Math.sin(FQ_INCLINE)];
  m.scope("cylinder drums", () => {
    for (const s of [-1, 1]) {
      /** k metres forward of the drum's front along its axis, off up it. */
      const at = (k: number, off = 0, dz = 0): Vec3 => [x0 - k * c + off * sn, FQ.drum.y0 + k * sn + off * c, s * (z + dz)];
      const len = (x1 - x0) / c;
      rod(t, "smokebox", at(0), at(-len), r, 18, false);
      rod(t, "black", at(-len + 0.05), at(-len - 0.012), r + 0.022, 18);
      rod(t, "brass", at(-len, -0.0, 0), at(-len - 0.05), 0.065, 8);
      m.scope("cover", () => {
        rod(t, "black", at(-0.03), at(0.004), r + 0.03, 20);
        rod(t, "brass", at(0), at(0.035), r + 0.02, 20);
        const n: Vec3 = [c, sn, 0];
        const flat = (pts: Pt[], k: number): Vec3[] => pts.map(([u, v]) => { const p = at(k, v, u); return [t.X(p[0]), p[1], p[2]]; });
        const seam: Pt[] = [];
        for (let i = 0; i < 20; i++) {
          const P = (k: number, rr: number): Pt => [rr * Math.cos((k / 20) * Math.PI * 2), rr * Math.sin((k / 20) * Math.PI * 2)];
          seam.push(P(i, 0.152), P(i + 1, 0.152), P(i + 1, 0.162), P(i, 0.152), P(i + 1, 0.162), P(i, 0.162));
        }
        m.facets("bolt", flat(seam, 0.038), n);
        m.facets("smokebox", flat(star(14, 0, 0, 0.142, 0.088), 0.038), n);
        rod(t, "jacket", at(0.03), at(0.085), 0.07, 14);
        for (let i = 0; i < 14; i++) {
          const a = ((i + 0.5) / 14) * Math.PI * 2;
          const [u, v] = [0.2 * Math.cos(a), 0.2 * Math.sin(a)];
          rod(t, "bolt", at(0.034, v, u), at(0.062, v, u), 0.022, 5);
        }
      });
      // the lubricator cups and the relief pipe on top
      const top = drumY(1.0) + r;
      rod(t, "brass", [1.0, top, s * 0.98], [1.0, top + 0.13, s * 0.98], 0.022, 5);
      pipe(t, "brass", [[1.0, top + 0.13, s * 0.98], [1.03, top + 0.22, s * 0.93], [1.1, top + 0.23, s * 0.86], [1.14, top + 0.12, s * 0.8]], 0.01, 4);
      // the flat upper slide bar and the plate that carries its end
      rod(t, "steel", at(-len, 0.15, -0.0), at(-len - 0.72, 0.15, 0), 0.03, 4);
      t.sideBox("black", s, 2.3, 2.345, FQ.deck, 1.5, 0.66, 1.06);
      rod(t, "brass", [2.0, drumY(2.0) + 0.16, s * z], [2.0, drumY(2.0) + 0.29, s * z], 0.03);
    }
  });
}

/** The chimney: a blue flared foot, the black stack, the flared copper top, and the copper sheet with its front knob and rear wing. */
function chimney(t: Steam): void {
  const m = t.m;
  const { x, r, foot, copper, lip, lipR, top } = FQ.chimney;
  const X = t.X(x);
  const n = 20;
  const cone = (name: string, rings: Pt[], cap = false) => {
    for (let i = 0; i + 1 < rings.length; i++) m.loft(name, ngon(n, rings[i]![0], 0, X, 0), rings[i]![1], ngon(n, rings[i + 1]![0], 0, X, 0), rings[i + 1]![1], cap && i + 2 === rings.length);
  };
  m.emit("smoke", [X, lip, 0], r);
  m.scope("chimney", () => {
    cone("blue", [[0.345, 2.2], [0.285, 2.33], [0.235, 2.42], [0.205, 2.52], [r + 0.008, foot]]);
    cone("smokebox", [[r, foot - 0.01], [r, copper]]);
    cone("copper", [[r + 0.006, copper - 0.01], [r + 0.012, copper + 0.08], [r + 0.04, copper + 0.15], [lipR - 0.03, lip - 0.035]]);
    cone("black", [[lipR - 0.03, lip - 0.035], [lipR, lip - 0.02], [lipR, lip], [r - 0.02, lip + 0.002]], true);
  });
  m.scope("chimney ornaments", () => {
    // a copper band standing on the lip, high in front, low at the back
    const k = 18, R = 0.235, y0 = lip - 0.004;
    const crest = (a: number) => lip + 0.1 + 0.05 * Math.cos(a) + 0.02 * Math.cos(3 * a);
    const P = (i: number, rr: number, y?: number): Vec3 => { const a = (i / k) * Math.PI * 2; return [x - rr * Math.cos(a), y ?? crest(a), rr * Math.sin(a)]; };
    const ids = Array.from({ length: k + 1 }, (_, i) => i);
    const axis = (): Vec3 => [x, lip + 0.05, 0];
    sheet(t, "copper", ids.map((i) => P(i, R, y0)), ids.map((i) => P(i, R)), axis);
    for (let i = 0; i < k; i++) {
      const a = ((i + 0.5) / k) * Math.PI * 2;
      strip(t, "copper", [P(i, R - 0.012, y0), P(i + 1, R - 0.012, y0)], [P(i, R - 0.012), P(i + 1, R - 0.012)], [-Math.cos(a), 0, -Math.sin(a)]);
      strip(t, "copper", [P(i, R - 0.012), P(i + 1, R - 0.012)], [P(i, R), P(i + 1, R)], [0, 1, 0]);
    }
    // the front knob: a narrow neck with a rounded head
    const fx = x - R;
    m.slab("copper", ([[0, 0.05], [0.09, 0.08], [0.045, 0.17], [0.05, 0.215], [0.02, 0.235], [-0.015, 0.215], [-0.01, 0.16]] as Pt[]).map(([dx, dy]): Vec3 => [t.X(fx + dx), lip + dy, 0.03]), [0, 0, -0.06]);
    // the rear wing: a prow of two leaves on one keel, rising from the band to a dark ragged tip
    const wx = x + R;
    const keel: Vec3[] = [[wx - 0.08, lip + 0.004, 0], [wx + 0.07, lip + 0.05, 0], [wx + 0.18, lip + 0.13, 0], [wx + 0.27, lip + 0.25, 0]];
    for (const s of [-1, 1]) {
      const rim: Vec3[] = [[wx - 0.1, lip + 0.13, s * 0.185], [wx + 0.07, lip + 0.2, s * 0.13], [wx + 0.17, lip + 0.29, s * 0.07], [wx + 0.27, top, 0]];
      for (let i = 0; i < 3; i++) {
        const [a, b] = [keel.slice(i, i + 2), rim.slice(i, i + 2)];
        const name = i < 1 ? "copper" : "maroon";
        sheet(t, name, a, b, () => [wx, lip + 0.6, 0]);
        const up = (p: Vec3): Vec3 => [p[0] - 0.006, p[1] + 0.006, p[2] * 0.97];
        sheet(t, "maroon", a.map(up), b.map(up), () => [wx + 0.2, lip - 0.6, s * 0.4]);
      }
    }
  });
  m.scope("headlamp", () => {
    const y = 2.5, x0 = 0.22, R = 0.2;
    t.cylX("black", x0 + 0.03, 0.62, 0, y, R, 20);
    m.tube("silver", "x", 0, y, R + 0.018, R - 0.035, t.X(x0 + 0.05), t.X(x0 - 0.01), 20);
    t.cylX("lampHead", x0 + 0.02, x0 + 0.004, 0, y, R - 0.035, 20);
    t.box("black", 0.36, 0.6, 2.25, 2.33, -0.09, 0.09);
    // the peak over the lens, long at the crown and running out at the sides
    const n = 10;
    const peak = (d: number, rr: number) => Array.from({ length: n + 1 }, (_, i): Vec3 => {
      const a = -0.1 + ((Math.PI + 0.2) * i) / n;
      return [x0 + 0.01 - d * Math.max(0, Math.sin(a)) ** 0.7, y + rr * Math.sin(a), rr * Math.cos(a)];
    });
    sheet(t, "silver", peak(0, R + 0.014), peak(0.17, R + 0.03), () => [x0, y, 0]);
    sheet(t, "silver", peak(0, R + 0.006), peak(0.17, R + 0.022), (i) => { const a = ((i + 0.5) / n) * Math.PI; return [x0, y + 3 * Math.sin(a), 3 * Math.cos(a)]; });
  });
}

/** The name board on the beam and the two red hand lamps with their yellow hoops. */
function beamTop(t: Steam): void {
  const m = t.m;
  const y = FQ.beam.y1;
  m.scope("name board", () => {
    t.box("yellow", 0.455, 0.475, y, y + 0.155, -0.46, 0.46);
    t.box("white", 0.445, 0.455, y + 0.014, y + 0.141, -0.446, 0.446);
    const h = 0.085, w = h * 0.62, gap = h * 0.22;
    const text = "FAIRY QUEEN";
    m.facets("beam", strokeText(text, strokeWidth(text, w, gap) / 2, y + 0.035, h, w, gap, true).map(([u, v]): Vec3 => [t.X(0.445) + 0.003, v, u]), [1, 0, 0]);
  });
  m.scope("beam lamps", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.72;
      t.box("beam", 0.37, 0.52, y, y + 0.2, z - 0.085, z + 0.085);
      t.cylX("silver", 0.37, 0.352, z, y + 0.1, 0.062, 8);
      t.cylX("white", 0.352, 0.346, z, y + 0.1, 0.045, 8);
      const ring = (r: number) => ngon(10, r, 0, t.X(0.445), z);
      m.loft("beam", ring(0.065), y + 0.2, ring(0.06), y + 0.255, false);
      m.loft("beam", ring(0.06), y + 0.255, ring(0.03), y + 0.29, true);
      pipe(t, "yellow", [[0.445, y + 0.15, z + 0.1], [0.445, y + 0.33, z + 0.085], [0.445, y + 0.375, z], [0.445, y + 0.33, z - 0.085], [0.445, y + 0.15, z - 0.1]], 0.009, 4);
    }
  });
}

// --- boiler -----------------------------------------------------------------------------------

/** The boiler barrel, its brass bands and handrails, the firebox, the dome, safety valves and whistle. */
function boiler(t: Steam): void {
  const m = t.m;
  const y = FQ.boilerY;
  const r = FQ.barrelR;
  m.scope("boiler", () => {
    m.scope("barrel", () => t.cylX("jacket", FQ.smokebox.x1 - 0.02, FQ.firebox.x0 + 0.01, 0, y, r, 24, false));
    m.scope("boiler bands", () => {
      for (const x of [1.52, 2.16, 3.12]) t.cylX("brass", x - 0.028, x + 0.028, 0, y, r + 0.01, 24);
    });
    m.scope("handrails", () => {
      for (const s of [-1, 1]) {
        rod(t, "brass", [1.62, 2.05, s * 0.6], [4.85, 2.05, s * 0.6], 0.02);
        for (const x of [1.7, 2.95, 4.2]) {
          rod(t, "brass", [x, 2.05, s * 0.6], [x, 1.98, s * 0.42], 0.013, 4);
          rod(t, "brass", [x - 0.03, 2.05, s * 0.6], [x + 0.03, 2.05, s * 0.6], 0.03, 5);
        }
        // the lower rail from the smokebox to a post on the sandbox
        rod(t, "brass", [1.5, 1.74, s * 0.8], [2.55, 1.74, s * 0.8], 0.016);
        for (const x of [1.62, 2.5]) rod(t, "brass", [x, x < 2 ? 1.55 : 1.66, s * 0.8], [x, 1.76, s * 0.8], 0.022);
        // the thin pipes along the boiler side
        pipe(t, "copper", [[1.55, 1.86, s * 0.52], [2.4, 1.89, s * 0.53], [3.4, 1.93, s * 0.53], [4.2, 1.98, s * 0.56]], 0.01, 4);
        t.sideBox("black", s, 1.7, 1.95, 1.72, 1.86, 0.47, 0.515);
        // the clack valve on the barrel
        rod(t, "brass", [2.35, 1.6, s * 0.46], [2.35, 1.6, s * 0.58], 0.05, 8);
        rod(t, "brass", [2.35, 1.5, s * 0.56], [2.35, 1.72, s * 0.56], 0.028);
      }
    });
    m.scope("firebox", () => {
      const f = FQ.firebox;
      const half = (g: number): Pt[] => {
        const out: Pt[] = [[r + g, FQ.deck + (g > 0.045 ? 0.01 : 0)]];
        for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); out.push([(r + g) * Math.cos(a), y + (r + g) * Math.sin(a)]); }
        return out;
      };
      t.section("brass", f.x0, f.x0 + 0.3, mirrored(half(0.05)));
      t.section("jacket", f.x0 + 0.3, f.x1, mirrored(half(0.04)));
      t.section("brass", f.x1 - 0.05, f.x1 + 0.004, mirrored(half(0.05)));
      // the back plate: the fire door, the regulator, the wheel valves and two gauge glasses
      const b = f.x1 + 0.004;
      t.box("black", b, b + 0.03, 1.4, 1.68, -0.18, 0.18);
      rod(t, "steel", [b + 0.05, 1.98, 0], [b + 0.05, 2.12, -0.3], 0.016);
      for (const z of [-0.3, 0.3]) t.box("brass", b, b + 0.04, 1.8, 2.12, z - 0.02, z + 0.02);
      for (const z of [-0.12, 0.12]) t.cylX("brass", b, b + 0.05, z, 2.16, 0.045, 10);
    });
    m.scope("dome", () => {
      const X = t.X(FQ.dome.x);
      const R = FQ.dome.r;
      const rings: Pt[] = [[0.42, 2.12], [0.39, 2.21], [0.35, 2.3], [R + 0.01, 2.42], [R, 2.62], [R - 0.005, 2.78], [0.27, 2.89], [0.2, 2.97], [0.09, 3.015]];
      for (let i = 0; i + 1 < rings.length; i++) m.loft(i ? "copper" : "blue", ngon(20, rings[i]![0], 0, X, 0), rings[i]![1], ngon(20, rings[i + 1]![0], 0, X, 0), rings[i + 1]![1], i + 2 === rings.length);
      // the little brass wheel of cups turning on top
      t.cylY("brass", FQ.dome.x, 0, 3.01, 3.32, 0.014, 6);
      rod(t, "brass", [FQ.dome.x, 3.19, 0], [FQ.dome.x, 3.23, 0], 0.03, 6);
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        const p = (k: number): Vec3 => [FQ.dome.x + k * Math.cos(a), 3.21, k * Math.sin(a)];
        rod(t, "brass", p(0.02), p(0.16), 0.008, 4);
        rod(t, "brass", p(0.15), p(0.2), 0.034, 6);
      }
    });
    m.scope("safety valves", () => {
      const x = 4.62;
      const X = t.X(x);
      m.loft("maroon", ngon(14, 0.24, 0, X, 0), 2.2, ngon(14, 0.2, 0, X, 0), 2.36, true);
      for (const z of [-0.095, 0.095]) {
        t.cylY("maroon", x, z, 2.35, 2.74, 0.06, 10);
        rod(t, "brass", [x, 2.74, z], [x, 2.86, z], 0.075, 10);
      }
      rod(t, "steel", [x - 0.05, 2.8, 0], [x + 0.45, 2.72, 0], 0.014, 4);
      // the copper pipes bending down both sides into the cab
      for (const s of [-1, 1]) pipe(t, "copper", [[x, 2.5, s * 0.15], [x - 0.1, 2.56, s * 0.3], [x - 0.2, 2.45, s * 0.44], [x - 0.2, 2.1, s * 0.62], [x - 0.12, 1.7, s * 0.66], [x - 0.12, 1.2, s * 0.66]], 0.022);
    });
    m.scope("whistle", () => {
      t.cylY("brass", 4.2, 0.12, 2.28, 2.5, 0.02, 6);
      rod(t, "brass", [4.2, 2.5, 0.12], [4.2, 2.64, 0.12], 0.05, 8);
      t.cylY("brass", 4.2, 0.12, 2.64, 2.72, 0.022, 6);
    });
  });
}

// --- splashers and cab ------------------------------------------------------------------------

/** The driving wheel's splasher lettered FAIRY QUEEN, the apron over the rods with its hump and slot, the sandbox. */
function splashers(t: Steam): void {
  const m = t.m;
  const cx = FQ.driver.x;
  const cy = axleHeight(DRIVER);
  const R = 1.065;
  const base = FQ.deck;
  const a0 = Math.asin((base - cy) / R);
  const n = 18;
  const arc: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = Math.PI - a0 - ((Math.PI - 2 * a0) * i) / n;
    arc.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]);
  }
  const ring = arc.map(([x, y]): Pt => [t.X(x), y]);
  // the apron: level to the hump over the crank, down to the deck behind it
  const hx = cx + 0.28;
  const apron: Pt[] = [[2.345, base], [2.345, 1.4], [hx - 0.45, 1.4], [hx - 0.32, 1.43], [hx - 0.2, 1.5], [hx - 0.06, 1.535], [hx + 0.1, 1.52], [hx + 0.24, 1.46], [hx + 0.36, 1.35], [hx + 0.44, base]];
  const upper = apron.slice(1);
  m.scope("splashers", () => {
    for (const s of [-1, 1]) {
      const [z0, z1] = s > 0 ? [0.64, 0.94] : [-0.94, -0.64];
      m.sweep("paint", "z", ring, z0, ring, z1);
      lining(t, "brass", s, [...arc].reverse(), 0.035, 0.944);
      m.scope("name", () => archText(t, "brass", s, cx, cy, 0.9, "FAIRY QUEEN", 0.945, 0.088));
      m.scope("apron", () => {
        const at = (z: number, y?: number) => upper.map(([x, yy]): Vec3 => [x, y ?? yy, s * z]);
        strip(t, "paint", at(1.1, base), at(1.1), [0, 0, s]);
        strip(t, "paint", at(1.08, base), at(1.08), [0, 0, -s]);
        sheet(t, "paint", at(0.93), at(1.1), () => [cx, 0, s]);
        strip(t, "paint", [[2.345, base, s * 0.93], [2.345, base, s * 1.1]], [[2.345, 1.4, s * 0.93], [2.345, 1.4, s * 1.1]], [1, 0, 0]);
        lining(t, "brass", s, [[4.38, base], ...[...upper].reverse().slice(1)].reverse() as Pt[], -0.028, 1.103);
        lining(t, "brass", s, [[2.38, base + 0.02], [4.36, base + 0.02]], 0.022, 1.103);
        // the slot under the hump, framed in gold
        const slot = (k: number): Pt[] => Array.from({ length: 9 }, (_, i): Pt => [hx + 0.02 - k * 0.22 * Math.cos((i / 8) * Math.PI), base + 0.06 + k * 0.15 * Math.sin((i / 8) * Math.PI)]);
        const face = (pts: Pt[], z: number, y?: number) => pts.map(([x, yy]): Vec3 => [x, y ?? yy, s * z]);
        strip(t, "black", face(slot(1), 1.106, base + 0.06), face(slot(1), 1.106), [0, 0, s]);
        strip(t, "brass", face(slot(1), 1.107), face(slot(1.16), 1.107), [0, 0, s]);
      });
      m.scope("sandbox", () => {
        t.sideBox("paint", s, 2.33, 2.7, 1.4, 1.66, 0.64, 1.1);
        t.sideBox("paint", s, 2.32, 2.71, 1.66, 1.675, 0.63, 1.11);
        t.sideBox("brass", s, 2.46, 2.56, 1.675, 1.69, 0.85, 0.95);
        lining(t, "brass", s, [[2.38, 1.44], [2.65, 1.44], [2.65, 1.62], [2.38, 1.62], [2.38, 1.44]], 0.016, 1.103);
      });
    }
  });
}

/** The canopy's end outline on the right half: the crown's line and the hollow lower edge, at the same |z|. */
const CANOPY_END: Array<[number, number, number]> = [[0, 3.57, 3.08], [0.3, 3.56, 3.075], [0.6, 3.525, 3.06], [0.9, 3.465, 3.035], [1.1, 3.41, 3.01], [1.14, 3.398, 2.965], [1.28, 3.35, 2.965]];

/** The arched canopy on its pillars, its boards and stars, the cab's side sheets, handrails and plates. */
function cab(t: Steam): void {
  const m = t.m;
  const c = FQ.canopy;
  const th = 0.035;
  m.scope("canopy", () => {
    for (const s of [-1, 1]) {
      for (let i = 0; i + 1 < CANOPY_END.length; i++) {
        const [za, ya] = CANOPY_END[i]!;
        const [zb, yb] = CANOPY_END[i + 1]!;
        if (i === 4) continue; // the short step at the board's notch
        const [ze, ye] = i === 3 ? [CANOPY_END[5]![0], CANOPY_END[5]![1]] : [zb, yb];
        t.section("paint", c.x0 + 0.03, c.x1 - 0.03, [[s * za, ya - th], [s * ze, ye - th], [s * ze, ye], [s * za, ya]]);
      }
      // the board along the side with its gold edges and five stars
      t.sideBox("paint", s, c.x0 + 0.03, c.x1 - 0.03, 3.08, c.eaves - th, c.half - 0.025, c.half);
      t.sideBox("star", s, c.x0, c.x1, 3.065, 3.08, c.half - 0.025, c.half + 0.003);
      t.sideBox("star", s, c.x0, c.x1, c.eaves - 0.016, c.eaves + 0.002, c.half, c.half + 0.004);
      for (let i = 0; i < 5; i++) m.facets("star", star(5, t.X(c.x0 + 0.32 + i * 0.55), 3.205, 0.075, 0.03).map(([u, v]): Vec3 => [u, v, s * (c.half + 0.003)]), [0, 0, s]);
    }
    for (const [x, e] of [[c.x0, 1], [c.x1, -1]] as const) {
      for (const s of [-1, 1]) {
        const row = (k: 1 | 2, xx: number, dy = 0) => CANOPY_END.map((p): Vec3 => [xx, p[k] + dy, s * p[0]]);
        const back = x + e * 0.03;
        strip(t, "paint", row(2, x), row(1, x), [e, 0, 0]);
        strip(t, "paint", row(2, back), row(1, back), [-e, 0, 0]);
        sheet(t, "paint", row(1, x), row(1, back), () => [x, 0, 0]);
        sheet(t, "star", row(2, x), row(2, back), () => [x, 9, 0]);
        strip(t, "star", [[x, 2.965, s * c.half], [x, c.eaves, s * c.half]], [[back, 2.965, s * c.half], [back, c.eaves, s * c.half]], [0, 0, s]);
        // gold lines along both edges
        strip(t, "star", row(2, x - e * 0.003, 0), row(2, x - e * 0.003, 0.02), [e, 0, 0]);
        strip(t, "star", row(1, x - e * 0.003, -0.018), row(1, x - e * 0.003, 0), [e, 0, 0]);
      }
      if (e > 0) for (const [z, y] of [[-0.72, 3.27], [0, 3.33], [0.72, 3.27]] as const) m.facets("star", star(5, z, y, 0.13, 0.052).map(([u, v]): Vec3 => [t.X(x) + 0.004, v, u]), [1, 0, 0]);
    }
  });
  m.scope("pillars", () => {
    for (const s of [-1, 1]) {
      // the two bent pipes at the doorway, the straight ones at the corners
      for (const x of [5.45, 5.7]) pipe(t, "yellow", [[x, FQ.deck, s * 1.13], [x, 2.98, s * 1.13], [x, 3.1, s * 1.1], [x, 3.33, s * 1.0]], 0.03, 6);
      rod(t, "yellow", [6.93, FQ.deck, s * 1.13], [6.93, 3.36, s * 1.13], 0.028, 6);
      rod(t, "paint", [4.64, FQ.deck, s * 1.04], [4.64, 3.38, s * 1.04], 0.026, 6);
    }
  });
  m.scope("cab sides", () => {
    for (const s of [-1, 1]) {
      for (const [x0, x1, y1, text] of [[4.69, 5.42, 2.14, "22"], [5.73, 6.9, 2.2, "EIR"]] as const) {
        t.sideBox("paint", s, x0, x1, FQ.deck, y1, 1.07, 1.1);
        t.sideBox("brass", s, x0, x1, y1, y1 + 0.018, 1.062, 1.108);
        lining(t, "brass", s, [[x0 + 0.06, 1.28], [x1 - 0.06, 1.28], [x1 - 0.06, y1 - 0.08], [x0 + 0.06, y1 - 0.08], [x0 + 0.06, 1.28]], 0.016, 1.103);
        numberPlate(t, s, (x0 + x1) / 2, 1.72, text, 1.1);
      }
      // white grab rails either side of the doorway, the brass works plate
      for (const x of [5.33, 5.82]) {
        rod(t, "white", [x, 1.36, s * 1.15], [x, 1.98, s * 1.15], 0.014);
        for (const y of [1.4, 1.94]) rod(t, "white", [x, y, s * 1.1], [x, y, s * 1.15], 0.012, 4);
      }
      t.sideBox("brass", s, 4.96, 5.1, 1.42, 1.54, 1.1, 1.108);
      rod(t, "yellow", [5.45, 1.66, s * 1.13], [5.7, 1.66, s * 1.13], 0.016);
    }
  });
}

/** Behind the cab: the bulkhead with its grille, the brake air receiver, compressor, generator set and the rear headlamp. */
function rearGear(t: Steam): void {
  const m = t.m;
  const x = 6.74;
  m.scope("bulkhead", () => {
    t.box("paint", x, x + 0.03, FQ.deck, 2.2, -1.07, 1.07);
    for (const y of [2.62]) t.box("paint", x, x + 0.03, y - 0.02, y + 0.02, -1.07, 1.07);
    for (let i = 0; i < 12; i++) {
      const z = -0.99 + i * 0.18;
      t.box("black", x + 0.01, x + 0.02, 2.2, 2.6, z - 0.006, z + 0.006);
    }
    for (const y of [2.33, 2.47]) t.box("black", x + 0.005, x + 0.01, y - 0.006, y + 0.006, -1.05, 1.05);
    for (const s of [-1, 1]) t.sideBox("paint", s, x, x + 0.03, 2.2, 3.36, 1.03, 1.07);
  });
  m.scope("brake gear", () => {
    t.box("paint", x + 0.03, 7.1, 1.26, 1.3, -1.0, 1.0);
    t.cylZ("paint", 6.97, 1.51, -0.92, 0.28, 0.185, 14);
    for (const z of [-0.7, 0.06]) t.box("paint", 6.88, 7.06, 1.3, 1.36, z - 0.03, z + 0.03);
    // the V compressor and its motor on the receiver
    t.box("black", 6.86, 7.06, 1.69, 1.8, -0.72, -0.42);
    for (const d of [-1, 1]) rod(t, "black", [6.96, 1.76, -0.57 + d * 0.05], [6.96, 1.98, -0.57 + d * 0.16], 0.06, 10);
    t.cylZ("paint", 6.96, 1.79, -0.2, 0.12, 0.09, 12);
    // the red generator set in its frame
    t.box("plate", 6.86, 7.06, 1.33, 1.62, 0.42, 0.9);
    t.box("black", 6.88, 7.08, 1.36, 1.55, 0.62, 0.84);
    for (const z of [0.38, 0.94]) pipe(t, "black", [[6.82, 1.3, z], [6.82, 1.72, z], [7.1, 1.72, z], [7.1, 1.3, z]], 0.014);
    for (const y of [1.72]) for (const xx of [6.82, 7.1]) rod(t, "black", [xx, y, 0.38], [xx, y, 0.94], 0.014);
  });
  m.scope("rear headlamp", () => {
    t.box("black", 6.77, 6.86, 2.3, 2.42, 0.25, 0.35);
    t.cylX("black", 6.78, 7.0, 0.3, 2.55, 0.18, 16);
    m.tube("silver", "x", 0.3, 2.55, 0.195, 0.155, t.X(7.02), t.X(6.98), 12);
    t.cylX("lampHead", 6.995, 7.01, 0.3, 2.55, 0.155, 16);
  });
}

// --- the specs --------------------------------------------------------------------------------

/** The engine's spec: the kit draws the wheels and motion; the body is this module's (`extras`). */
function engineSpec(): LocoSpec {
  return {
    title: "Fairy Queen",
    palette: FQ_PALETTE,
    heads: [0, FQ.length],
    beams: { front: false, rear: false },
    gear: {
      wheels: [LEAD, DRIVER, TRAIL],
      // the kit's own cylinder stays hidden inside the drum
      engines: [{ coupled: [1], main: 1, cylinder: { x0: FQ.drum.x1 - 0.01, x1: FQ.drum.x0 + 0.1, y: 0, r: 0.15, incline: FQ_INCLINE }, crank: FQ.crank, phase: 0.4, valveGear: false }],
      cylinderZ: 0.985,
      reference: 1,
      wheelMaterial: "wheel",
      cylinderMat: "black",
      cylinderCoverMat: "brass",
    },
    extras: (t) => {
      frames(t);
      footplate(t);
      beamEnd(t, 1, 0, "EIR 22", true);
      beamEnd(t, -1, FQ.length, "EIR 22");
      smokeboxSheet(t);
      smokeboxDoor(t);
      drums(t);
      beamTop(t);
      boiler(t);
      chimney(t);
      splashers(t);
      cab(t);
      rearGear(t);
    },
  };
}

/** The engine from afar: smokebox sheet and boiler, chimney, dome, canopy, cab sides, footplate and frames. */
function engineLodSpec(): LocoSpec {
  const c = FQ.canopy;
  return {
    ...engineSpec(),
    // the barrel black ("paint" is the green): the LOD reads a boiler's `paint`
    boiler: { x0: FQ.smokebox.x0 - 0.04, x1: FQ.firebox.x1, y: FQ.boilerY, r: FQ.barrelR + 0.02, smokebox: 0.95, paint: "jacket" } as NonNullable<LocoSpec["boiler"]>,
    chimney: { x: FQ.chimney.x, top: FQ.chimney.top - 0.2, r: 0.17, mat: "smokebox" },
    domes: [{ x: FQ.dome.x, top: FQ.dome.top, r: 0.3, mat: "copper" }],
    prisms: [
      { name: "smokebox sheet", x0: FQ.smokebox.x0, x1: FQ.smokebox.x1, half: [[1.25, 1.2], [1.25, 1.58], [0.6, 1.88], [0.3, 2.31]] },
      { name: "canopy", x0: c.x0, x1: c.x1, half: [[c.half, 3.02], [c.half, c.eaves], [0.6, 3.52], [0.05, c.crown]] },
      { name: "cab sides", x0: 4.69, x1: 6.9, half: [[1.1, FQ.deck], [1.1, 2.17]] },
      { name: "splashers", x0: 2.6, x1: 4.6, half: [[1.0, FQ.deck], [1.0, 1.8]] },
    ],
    runningBoard: { profile: [[FQ.beam.inset, FQ.deck], [FQ.length - FQ.beam.inset, FQ.deck]], half: 1.17, valance: 0.24 },
    frame: { x0: FQ.beam.inset, x1: FQ.length - FQ.beam.inset, top: FQ.deck - 0.04 },
    extras: undefined,
  };
}

/** The tender's measures: a small four-wheeled water tender with a coal space at its front. No photograph shows one; drawn after the engine. */
export const FQ_TENDER = {
  length: 4.7,
  axles: [1.35, 3.35] as const,
  wheelD: 1.07,
  tank: { x0: 0.62, x1: 4.08, y0: 1.24, y1: 2.15, half: 1.15 },
} as const;

function tenderExtras(t: Steam): void {
  const m = t.m;
  const T = FQ_TENDER;
  const k = T.tank;
  const [a, b] = FQ.frameZ;
  m.scope("frame", () => {
    t.box("black", k.x0, k.x1, k.y0 - 0.04, k.y0, -1.17, 1.17);
    for (const s of [-1, 1]) {
      // the engine's arched plates again, one arch a wheel
      const arch = (x: number): Pt[] => [[x - 0.6, 0.62], [x - 0.56, 0.8], [x - 0.44, 0.94], [x - 0.25, 1.0], [x + 0.25, 1.0], [x + 0.44, 0.94], [x + 0.56, 0.8], [x + 0.6, 0.62]];
      plateOver(t, "frame", s, [[k.x0 + 0.05, 0.62], ...arch(T.axles[0]), ...arch(T.axles[1]), [k.x1 - 0.05, 0.62]], k.y0 - 0.04, a, b);
      for (const x of T.axles) lining(t, "brass", s, arch(x), 0.026, b + 0.003);
      rod(t, "paint", [k.x0 + 0.1, 1.11, s * (b + 0.035)], [k.x1 - 0.1, 1.11, s * (b + 0.035)], 0.024);
      for (const x of [0.8, 2.35, 3.9]) t.sideBox("paint", s, x - 0.02, x + 0.02, 1.075, 1.145, b, b + 0.066);
      t.sideBox("black", s, 0.55, 4.15, 0.5, 0.545, 1.02, 1.32);
      t.sideBox("yellow", s, 0.55, 4.15, 0.502, 0.543, 1.32, 1.327);
      for (const x of [0.62, 2.35, 4.08]) t.sideBox("black", s, x - 0.03, x + 0.03, 0.545, 0.625, 1.05, b - 0.01);
    }
  });
  m.scope("tank sides", () => {
    for (const s of [-1, 1]) {
      const f = k.half + 0.003;
      for (const [x0, x1] of [[k.x0 + 0.08, 2.3], [2.4, k.x1 - 0.08]] as const) lining(t, "brass", s, [[x0, k.y0 + 0.1], [x1, k.y0 + 0.1], [x1, k.y1 - 0.14], [x0, k.y1 - 0.14], [x0, k.y0 + 0.1]], 0.02, f);
      numberPlate(t, s, 1.42, 1.7, "EIR", k.half);
      numberPlate(t, s, 3.26, 1.7, "22", k.half);
      for (const x of [k.x0 + 0.03, k.x1 - 0.03]) {
        rod(t, "white", [x, 1.35, s * (k.half + 0.045)], [x, 2.0, s * (k.half + 0.045)], 0.014);
        for (const y of [1.4, 1.95]) rod(t, "white", [x, y, s * (k.half - 0.02)], [x, y, s * (k.half + 0.045)], 0.012, 4);
      }
    }
  });
  m.scope("tank top", () => {
    // the coal rails round the front well, the filler on the tank
    for (const s of [-1, 1]) t.sideBox("paint", s, k.x0, 1.9, k.y1, k.y1 + 0.18, k.half - 0.085, k.half - 0.055);
    t.box("paint", k.x0, k.x0 + 0.03, k.y1, k.y1 + 0.18, -k.half + 0.085, k.half - 0.085);
    t.cylY("black", 3.4, 0, k.y1 - 0.01, k.y1 + 0.12, 0.22, 14);
    t.cylY("brass", 3.4, 0, k.y1 + 0.12, k.y1 + 0.15, 0.04, 8);
  });
  beamEnd(t, 1, 0);
  beamEnd(t, -1, T.length);
  t.lamp(-1, T.length - 0.62, k.y1, 0.7);
}

function tenderSpec(): LocoSpec {
  const T = FQ_TENDER;
  const k = T.tank;
  return {
    title: "Fairy Queen tender",
    palette: FQ_PALETTE,
    heads: [0, T.length],
    beams: { front: false, rear: false },
    prisms: [{ name: "tank", x0: k.x0, x1: k.x1, half: [[k.half, k.y0], [k.half, k.y1 - 0.06], [k.half - 0.05, k.y1]] }],
    coal: { x0: k.x0 + 0.1, x1: 1.85, y: k.y1, half: k.half - 0.16, rise: 0.22 },
    gear: {
      wheels: T.axles.map((x) => ({ x, d: T.wheelD, spokes: 12 })),
      engines: [],
      cylinderZ: 1.1,
      reference: 0,
      wheelMaterial: "wheel",
    },
    extras: (t) => tenderExtras(t),
  };
}

function tenderLodSpec(): LocoSpec {
  const k = FQ_TENDER.tank;
  return { ...tenderSpec(), frame: { x0: k.x0, x1: k.x1, top: k.y0 }, extras: undefined };
}

export const fairyQueenSpec = (unit: string): LocoSpec => (unit === "tender" ? tenderSpec() : engineSpec());
export const fairyQueenLodSpec = (unit: string): LocoSpec => (unit === "tender" ? tenderLodSpec() : engineLodSpec());
export const buildFairyQueen = (unit: string): MeshBuilder => buildLoco(fairyQueenSpec(unit));
export const buildFairyQueenLod = (unit: string): MeshBuilder => steamLocoLod(fairyQueenLodSpec(unit));
