// The Pennsylvania Railroad K4s 4-6-2 (1914) and its tender, drawn on the steam
// kit (steamLoco.ts, steamGear.ts) as 1361 with its postwar front end, displayed
// at Horseshoe Curve from 1957 to 1985: the headlight over the smokebox front,
// the turbo-generator on a shelf under it, the platform under the small door and
// the solid cast pilot with the drop coupler. Parts too dark to read on 1361 are
// measured on its sister 3750, preserved with the same front end; nothing is
// taken from the prewar slatted pilot or the streamlined engines. See
// docs/models/us-steam.md and assets/prr-k4s/SOURCES.md, "Measurements".
//
// Source x in metres from the front coupler face, 0.17 m ahead of the pilot; y
// up from the rail top; z across, +z the engine's right.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { knuckleCoupler } from "./usHoodKit.ts";
import { steamLocoLod, steamLodSpec } from "./lodSteam.ts";
import { LOD_GLASS, fitLod, lodPolygon, lodSideBox } from "./lodKit.ts";

const ft = (feet: number, inches = 0) => Math.round((feet * 0.3048 + inches * 0.0254) * 1000) / 1000;
const COUPLER_Y = 0.88;
export const K4_NUMBER = "1361";

/** The axles: lead truck, drivers (6 ft 11 in apart), the trailing truck 10 ft 6 in behind. */
const LEAD: Pt = [1.27, 3.35];
const DRIVERS = [4.87, 6.98, 9.09];
const TRAIL = 12.29;
/** The smokebox: front, end, centre height, radius. */
const SB = { x0: 1.43, x1: 3.09, y: 2.99, r: 1.05 };
/** The rear rings the conical course widens to: from, centre height, radius. */
const REAR = { x: 7.4, y: 3.07, r: 1.135 };
/** The Belpaire firebox's front: its x at the crown, and at the foot (the throat leans back downward). */
const BELPAIRE: Pt = [9.05, 9.5];
const CAB: Pt = [12.97, 14.6];
/** The running board: along the boiler, and the lower length ahead of the drivers. */
const BOARD = 2.24;
const BOARD_LOW = 2.02;
const BOARD_STEP = 4.29;
/** The cylinder and the piston valve over it, in one jacket: height, z, radius (27 by 28 in, valve centre 2 ft 2 in over the cylinder's). */
const CYL = { x0: 1.9, x1: 3.0, y: 1.03, z: 1.125, r: 0.43 };
const VALVE = { y: 1.69, z: 1.27, r: 0.27 };

const PALETTE: Record<string, MaterialSpec> = {
  knuckle: { color: "#3a3b3d", roughness: 0.7 },
  handrail: { color: "#6d7276", roughness: 0.5, metallic: 0.2 },
  // Brunswick green, near black; the smokebox and its front graphite
  // (the green a shade lighter than on the tin, as daylight shows it, so that the boiler's faces read)
  paint: { color: "#27362d", roughness: 0.5 },
  // the firebox's flat top and shoulder edge, which take the sky's light
  crown: { color: "#3c4f45", roughness: 0.5 },
  band: { color: "#151d18", roughness: 0.6 },
  // the boiler's bands and rivet heads, worn bright
  hoop: { color: "#52625a", roughness: 0.45, metallic: 0.15 },
  wheel: { color: "#1c1d1f", roughness: 0.6 },
  frame: { color: "#1c1d1f", roughness: 0.65 },
  truck: { color: "#303437", roughness: 0.65 },
  smokebox: { color: "#474b4e", roughness: 0.7, metallic: 0.2 },
  smokeboxRim: { color: "#5a5f63", roughness: 0.5, metallic: 0.3 },
  door: { color: "#565b5e", roughness: 0.55, metallic: 0.25 },
  roof: { color: "#2a302c", roughness: 0.7 },
  gold: { color: "#d0a94f", roughness: 0.4, metallic: 0.2 },
  plateText: { color: "#d4b05a", roughness: 0.4 },
  keystone: { color: "#b3261e", roughness: 0.5 },
  // the cab's window frames, painted red
  sash: { color: "#8f2d22", roughness: 0.6 },
  pipe: { color: "#2f3331", roughness: 0.45, metallic: 0.3 },
  cylinder: { color: "#26292a", roughness: 0.5 },
  cover: { color: "#33373a", roughness: 0.5, metallic: 0.2 },
  pilot: { color: "#2a2d2f", roughness: 0.6 },
  recess: { color: "#0c0c0d", roughness: 1 },
  bell: { color: "#a08a55", metallic: 0.45, roughness: 0.4 },
};

const at = (t: Steam, x: number, y: number, z: number): Vec3 => [t.X(x), y, z];

/** A chain of rods through points in source coordinates, each running a little past its inner joints so that the bends close; only the ends are capped. */
function pipeRun(t: Steam, mat: string, pts: Vec3[], r: number, n = 5): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]!, b = pts[i + 1]!;
    const k = (r * 0.9) / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const ka = i === 0 ? 0 : -k, kb = i + 2 === pts.length ? 1 : 1 + k;
    const on = (q: number): Vec3 => at(t, a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q);
    t.m.rod(mat, on(ka), on(kb), r, n, i === 0 || i + 2 === pts.length);
  }
}

/** Raised lettering centred at `o` on a face spanned by `u` (reading direction) and up, facing `n`. */
function legend(m: MeshBuilder, text: string, o: Vec3, u: Vec3, n: Vec3, h: number, mat = "plateText"): void {
  const w = h * 0.58, gap = h * 0.22;
  const width = strokeWidth(text, w, gap);
  m.facets(mat, strokeText(text, -width / 2, -h / 2, h, w, gap).map((p): Vec3 => [o[0] + u[0] * p[0] + n[0] * 0.004, o[1] + p[1], o[2] + u[2] * p[0] + n[2] * 0.004]), n);
}

/** A flat casting through convex (x, y) quads between an outer and an inner line, at |z| from a to b on side s. */
function ribbon(t: Steam, mat: string, s: number, outer: Pt[], inner: Pt[], a: number, b: number): void {
  for (let i = 0; i + 1 < outer.length; i++) {
    const q = [outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!];
    t.m.slab(mat, q.map((p): Vec3 => at(t, p[0], p[1], s * b)), [0, 0, -s * (b - a)]);
  }
}

// ---------------------------------------------------------------------------
// Boiler

/**
 * The firebox's right half [z, y] at its front: a flat top to a hard shoulder edge standing 0.4 m out of the
 * round barrel (radius 1.135 m about 3.07), upright sides.
 */
export const FIREBOX_FRONT: Pt[] = [[1.02, 4.29], [1.13, 4.2], [1.2, 3.2], [1.18, 2.6], [1.1, 2.12]];
/** The same points at the cab: lower and narrower, the sides leaning in toward the top. */
export const FIREBOX_REAR: Pt[] = [[0.9, 4.13], [1.0, 4.05], [1.07, 3.2], [1.09, 2.6], [1.09, 2.12]];
/** The front's slanted plane: the source x at a height. */
const throatX = (y: number) => BELPAIRE[0] + ((BELPAIRE[1] - BELPAIRE[0]) * (4.29 - y)) / (4.29 - 2.12);

/** Between two half sections, point by point. */
const between = (a: Pt[], b: Pt[], k: number): Pt[] => a.map((p, i): Pt => [p[0] + (b[i]![0] - p[0]) * k, p[1] + (b[i]![1] - p[1]) * k]);
const closed = (half: Pt[]): Pt[] => [...half, ...[...half].reverse().map((p): Pt => [-p[0], p[1]])];

/** A dome lofted through [y, scale, shift toward the cab] over a stadium `len` long and `w` wide. */
function dome(t: Steam, x: number, len: number, w: number, rows: Vec3[]): void {
  const ring = (k: number, dx: number): Pt[] => {
    const out: Pt[] = [];
    const straight = Math.max(0, len / 2 - w / 2);
    for (let i = 0; i < 14; i++) {
      const a = ((i + 0.5) / 14) * Math.PI * 2;
      const c = Math.cos(a);
      out.push([t.X(x + dx) + k * ((c > 0 ? straight : -straight) + (w / 2) * c), -k * (w / 2) * Math.sin(a)]);
    }
    return out;
  };
  for (let i = 0; i + 1 < rows.length; i++) {
    const a = rows[i]!, b = rows[i + 1]!;
    t.m.loft("paint", ring(a[1], a[2]), a[0], ring(b[1], b[2]), b[0], i === rows.length - 2);
  }
}

function boiler(t: Steam): void {
  const m = t.m;
  const n = 24;
  const ring = (r: number, y: number) => ngon(n, r, Math.PI / n, 0, y);
  m.scope("smokebox", () => t.cylX("smokebox", SB.x0, SB.x1, 0, SB.y, SB.r, n));
  m.scope("saddle", () => t.section("cylinder", CYL.x0 + 0.04, CYL.x1 - 0.02, mirrored([[0.6, 0.95], [0.62, 1.6], [0.7, 2.0], [0.85, 2.4]])));
  m.scope("barrel", () => {
    m.sweep("paint", "x", ring(REAR.r, REAR.y), t.X(REAR.x), ring(SB.r - 0.02, SB.y), t.X(SB.x1), false);
    t.cylX("paint", REAR.x, BELPAIRE[1] + 0.02, 0, REAR.y, REAR.r, n);
    // the lagging's bands, and the smokebox's rear joint
    for (const x of [3.12, 5.1, 7.3, 8.72]) {
      const k = Math.min(1, (x - SB.x1) / (REAR.x - SB.x1));
      t.cylX(x < 3.2 ? "smokeboxRim" : "hoop", x - 0.03, x + 0.03, 0, SB.y + k * (REAR.y - SB.y), SB.r + k * (REAR.r - SB.r) + 0.02, n);
    }
  });
  m.scope("belpaire firebox", () => {
    // a square box whose front, a flat plate leaning back downward, meets the round barrel in a visible joint
    const front = closed(FIREBOX_FRONT), rear = closed(FIREBOX_REAR);
    const F = (i: number): Vec3 => at(t, throatX(front[i]![1]), front[i]![1], front[i]![0]);
    const R = (i: number): Vec3 => at(t, CAB[0] + 0.05, rear[i]![1], rear[i]![0]);
    const n = front.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const [p, q] = [front[i]!, front[j]!];
      const mid: Vec3 = [0, (p[1] + q[1]) / 2 - 3.2, (p[0] + q[0]) / 2];
      // the flat top and the shoulder edges, lighter
      const top = p[1] > 4 && q[1] > 4;
      m.facets(top ? "crown" : "paint", [F(i), F(j), R(j), F(i), R(j), R(i)], top && p[1] === q[1] ? [0, 1, 0] : mid);
    }
    const plate: Vec3[] = [];
    for (let i = 1; i + 1 < n; i++) plate.push(F(0), F(i), F(i + 1));
    m.facets("paint", plate, [1, 0, 0]);
    // the joint's strap round the front's edge, and the jacket's strap ahead of the cab
    const strap = (k: number, w: number) => {
      const edge = (e: number, d: number): Vec3[] => closed(between(FIREBOX_FRONT, FIREBOX_REAR, k).map((p): Pt => [p[0] + d, p[1] + (p[1] < 3 ? -d : d)])).map((p) => {
        const x = throatX(p[1]);
        return at(t, x + (CAB[0] + 0.05 - x) * k + e, p[1], p[0]);
      });
      const a = edge(-0.02, 0.018), b = edge(w, 0.018), c = edge(-0.02, -0.05), d = edge(w, -0.05);
      for (let i = 0; i < a.length; i++) {
        const j = (i + 1) % a.length;
        const mid: Vec3 = [0, (a[i]![1] + a[j]![1]) / 2 - 3.2, (a[i]![2] + a[j]![2]) / 2];
        m.facets("hoop", [a[i]!, a[j]!, b[j]!, a[i]!, b[j]!, b[i]!], mid);
        m.facets("hoop", [a[i]!, a[j]!, c[j]!, a[i]!, c[j]!, c[i]!], [1, 0, 0]);
        m.facets("hoop", [b[i]!, b[j]!, d[j]!, b[i]!, d[j]!, d[i]!], [-1, 0, 0]);
      }
    };
    strap(0, 0.07);
    strap(0.62, 0.05);
    // rivet heads down the joint and along the shoulders
    for (const s of [-1, 1]) {
      const side = (k: number, y: number, x: number): Vec3 => {
        const sec = between(FIREBOX_FRONT, FIREBOX_REAR, k);
        const i = sec.findIndex((p) => p[1] <= y);
        const [p, q] = [sec[i - 1]!, sec[i]!];
        return at(t, x, y, s * (p[0] + ((q[0] - p[0]) * (p[1] - y)) / (p[1] - q[1]) + 0.012));
      };
      const head = (o: Vec3) => m.facets("hoop", [[-0.028, 0], [0, -0.028], [0.028, 0], [-0.028, 0], [0.028, 0], [0, 0.028]].map(([dx, dy]): Vec3 => [o[0] + dx!, o[1] + dy!, o[2]]), [0, 0, s]);
      const kOf = (x: number, y: number) => (x - throatX(y)) / (CAB[0] + 0.05 - throatX(y));
      for (let i = 0; i < 12; i++) { const y = 2.35 + i * 0.15, x = throatX(y) + 0.14; head(side(kOf(x, y), y, x)); }
      for (const dy of [0.1, 0.24]) for (let i = 0; i < 16; i++) {
        const x = 9.4 + i * 0.21;
        const y = 4.2 - (0.15 * (x - BELPAIRE[0])) / 3.97 - dy;
        head(side(kOf(x, y), y, x));
      }
    }
    // its foot behind the rear driver, down to the ash pan
    t.box("paint", 10.2, CAB[0], 1.45, 2.14, -1.04, 1.04);
    t.section("black", 10.3, 11.5, mirrored([[0.7, 0.74], [0.95, 1.0], [0.95, 1.46]]));
  });
  m.scope("stack", () => {
    // flared to its lip and its foot
    m.emit("smoke", [t.X(2.48), 4.57, 0], 0.3);
    const rows: Pt[] = [[3.92, 0.43], [4.08, 0.34], [4.22, 0.3], [4.4, 0.31], [4.51, 0.36], [4.56, 0.37]];
    for (let i = 0; i + 1 < rows.length; i++) {
      const a = rows[i]!, b = rows[i + 1]!;
      m.loft("smokebox", ngon(16, a[1], 0, t.X(2.48), 0), a[0], ngon(16, b[1], 0, t.X(2.48), 0), b[0], i === rows.length - 2);
    }
    t.cylY("recess", 2.48, 0, 4.55, 4.57, 0.31, 12);
  });
  // 1361's long sand dome (5.2 to 7.1 m), and the low steam dome behind it
  m.scope("sand dome", () => dome(t, 6.15, 1.9, 0.98, [[4.0, 1, 0], [4.34, 0.99, 0], [4.46, 0.93, 0.02], [4.53, 0.8, 0.05], [4.56, 0.5, 0.08]]));
  m.scope("steam dome", () => dome(t, 8.07, 0.96, 0.96, [[4.05, 1.12, 0], [4.22, 1, 0], [4.36, 0.95, 0], [4.44, 0.8, 0], [4.47, 0.5, 0]]));
  m.scope("bell", () => {
    const x = 3.95;
    m.rod("bell", at(t, x, 4.12, 0), at(t, x, 4.17, 0), 0.15, 10);
    m.loft("bell", ngon(10, 0.14, 0, t.X(x), 0), 4.16, ngon(10, 0.085, 0, t.X(x), 0), 4.38, true);
    for (const s of [-1, 1]) t.sideBox("black", s, x - 0.03, x + 0.03, 4.0, 4.38, 0.17, 0.2);
    t.box("black", x - 0.03, x + 0.03, 4.38, 4.42, -0.2, 0.2);
  });
  m.scope("safety valves", () => {
    for (const x of [9.72, 9.98]) {
      t.cylY("pipe", x, 0, 4.2, 4.44, 0.085, 8);
      t.cylY("pipe", x, 0, 4.44, 4.5, 0.05, 6);
    }
  });
  m.scope("turret", () => {
    // the steam turret's casing ahead of the cab, its pipes over the firebox's shoulders
    t.section("black", 11.7, CAB[0], mirrored([[0.55, 4.05], [0.55, 4.24], [0.45, 4.31], [0, 4.33]]));
    for (const s of [-1, 1]) for (const x of [11.95, 12.5]) {
      pipeRun(t, "pipe", [[x, 4.25, s * 0.5], [x, 4.21, s * 0.98], [x, 4.0, s * 1.11], [x, 3.2, s * 1.17], [x, BOARD, s * 1.17]], 0.05);
    }
  });
  m.scope("handrails", () => {
    const y = 3.52;
    const pts: Pt[] = [[1.62, 1.0], [SB.x1, 1.0], [REAR.x, 1.13], [9.0, 1.14], [9.3, 1.27], [12.3, 1.15]];
    for (const s of [-1, 1]) {
      pipeRun(t, "handrail", pts.map((p): Vec3 => [p[0], y, s * p[1]]), 0.02, 4);
      // the coupling at its bend round the firebox's shoulder
      t.sideBox("handrail", s, 9.27, 9.33, y - 0.024, y + 0.024, 1.245, 1.295);
      for (const [x, z] of [[1.75, 1.0], [3.6, 1.015], [5.6, 1.075], [7.6, 1.13], [10.2, 1.235], [12.2, 1.155]] as const) t.sideBox("handrail", s, x - 0.015, x + 0.015, y - 0.015, y + 0.015, z - 0.13, z - 0.012);
    }
  });
  m.scope("sand pipes", () => {
    for (const s of [-1, 1]) {
      pipeRun(t, "pipe", [30, 60, 90, 115].map((deg, k): Vec3 => {
        const a = (deg * Math.PI) / 180;
        return [6.3 - k * 0.2, 3.045 + 1.125 * Math.cos(a), s * 1.125 * Math.sin(a)];
      }), 0.025, 4);
    }
  });
}

// ---------------------------------------------------------------------------
// Front end

/** The smokebox front: rivet ring, the small door with its dogs and hinges, the keystone, grab irons, headlight, turbo-generator, platform. */
function smokeboxFront(t: Steam): void {
  const m = t.m;
  const x0 = SB.x0;
  const c = SB.y;
  m.scope("smokebox front ring", () => {
    m.tube("smokeboxRim", "x", 0, c, SB.r + 0.012, SB.r - 0.1, t.X(x0 + 0.05), t.X(x0 - 0.012), 24, Math.PI / 24);
    // rivet heads round the front ring, and round the smokebox ahead of the stack
    const X = t.X(x0 - 0.02);
    for (let k = 0; k < 36; k++) {
      const a = ((k + 0.5) / 36) * Math.PI * 2;
      const [z, y] = [Math.cos(a) * (SB.r - 0.045), c + Math.sin(a) * (SB.r - 0.045)];
      const q: Vec3[] = [[X, y - 0.02, z - 0.02], [X, y - 0.02, z + 0.02], [X, y + 0.02, z + 0.02], [X, y + 0.02, z - 0.02]];
      m.facets("steel", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [1, 0, 0]);
    }
  });
  m.scope("smokebox door", () => {
    // the raised ring the door closes on, the door's flange, its dished face
    const rows: Pt[] = [[x0 + 0.01, 0.76], [x0 - 0.05, 0.7], [x0 - 0.05, 0.58], [x0 - 0.1, 0.57], [x0 - 0.1, 0.47], [x0 - 0.15, 0.44], [x0 - 0.185, 0.28]];
    const ring = (r: number) => ngon(20, r, Math.PI / 20, 0, c);
    for (const i of [0, 2, 4, 5]) {
      const a = rows[i]!, b = rows[i + 1]!;
      m.sweep(i === 0 ? "smokebox" : i === 2 ? "smokeboxRim" : "door", "x", ring(a[1]), t.X(a[0]), ring(b[1]), t.X(b[0]), i !== 4);
    }
    // the dogs round its edge
    for (let k = 0; k < 14; k++) {
      const a = ((k + 0.5) / 14) * Math.PI * 2;
      if (Math.cos(a) < -0.75) continue; // the hinges' side
      const P = (r: number): Vec3 => at(t, x0 - 0.115, c + r * Math.sin(a), r * Math.cos(a));
      m.rod("smokeboxRim", P(0.53), P(0.65), 0.032, 4);
    }
    // the hinges on the engine's left
    for (const dy of [-0.26, 0.26]) t.box("smokeboxRim", x0 - 0.13, x0 - 0.02, c + dy - 0.035, c + dy + 0.035, -0.74, -0.34);
  });
  m.scope("keystone", () => {
    // the number plate: gold rim, red field, gold number
    const X = t.X(x0 - 0.21);
    const piece = (mat: string, dx: number, pts: Pt[]) => m.slab(mat, pts.map((p): Vec3 => [X + dx, c + p[1], p[0]]), [-0.012, 0, 0]);
    piece("gold", 0, [[-0.2, 0.24], [0.2, 0.24], [0.245, 0.1], [-0.245, 0.1]]);
    piece("gold", 0, [[-0.195, 0.1], [0.195, 0.1], [0.15, -0.24], [-0.15, -0.24]]);
    piece("keystone", 0.005, [[-0.18, 0.217], [0.18, 0.217], [0.213, 0.122], [-0.213, 0.122]]);
    piece("keystone", 0.005, [[-0.178, 0.122], [0.178, 0.122], [0.132, -0.217], [-0.132, -0.217]]);
    legend(m, K4_NUMBER, [X + 0.005, c + 0.005, 0], [0, 0, -1], [1, 0, 0], 0.115, "gold");
  });
  m.scope("grab irons", () => {
    // curved round the door's ring on either side
    for (const s of [-1, 1]) {
      const pts = [-42, -20, 4, 28, 48].map((d): Vec3 => {
        const a = (d * Math.PI) / 180;
        return [x0 - 0.12, c + 0.79 * Math.sin(a), s * 0.79 * Math.cos(a)];
      });
      pipeRun(t, "handrail", pts, 0.02);
      for (const p of [pts[0]!, pts[4]!]) pipeRun(t, "handrail", [p, [x0, p[1], p[2]]], 0.02);
      // the small step on the front's side
      t.sideBox("black", s, x0 - 0.2, x0 - 0.012, c - 0.02, c + 0.01, 0.82, 1.03);
    }
  });
  m.scope("front platform", () => {
    // under the door, on two brackets, a stirrup at each side of its edge
    t.box("black", x0 - 0.5, x0 - 0.012, 2.38, 2.42, -0.92, 0.92);
    for (const s of [-1, 1]) {
      m.slab("black", [at(t, x0 - 0.42, 2.38, s * 0.5), at(t, x0 - 0.012, 2.38, s * 0.5), at(t, x0 - 0.012, 2.16, s * 0.5)], [0, 0, 0.03]);
      pipeRun(t, "handrail", [[x0 - 0.5, 2.39, s * 0.28], [x0 - 0.54, 2.29, s * 0.28], [x0 - 0.54, 2.29, s * 0.74], [x0 - 0.5, 2.39, s * 0.74]], 0.014, 4);
    }
  });
  m.scope("turbo-generator", () => {
    // on its shelf over the door: the turbine to the engine's right, the dynamo to its left
    t.box("black", x0 - 0.38, x0 - 0.012, 3.67, 3.71, -0.44, 0.38);
    for (const z of [-0.36, 0.3]) m.slab("black", [at(t, x0 - 0.3, 3.67, z), at(t, x0 - 0.012, 3.67, z), at(t, x0 - 0.012, 3.5, z)], [0, 0, 0.025]);
    t.cylZ("pipe", x0 - 0.2, 3.87, 0.02, 0.28, 0.16, 10);
    t.cylZ("pipe", x0 - 0.2, 3.85, -0.4, 0.02, 0.125, 10);
    t.cylZ("steel", x0 - 0.2, 3.87, 0.28, 0.33, 0.08, 8);
  });
  m.scope("headlight", () => {
    // a drum over the front with its number boards flush in its sides
    const y = 4.31;
    t.cylX("black", 1.38, 1.8, 0, y, 0.235, 16);
    t.cylX("smokeboxRim", 1.355, 1.4, 0, y, 0.25, 16);
    t.cylX("lampHead", 1.345, 1.356, 0, y, 0.2, 16);
    t.section("black", 1.42, 1.76, [[-0.26, 3.98], [0.26, 3.98], [0.14, 4.16], [-0.14, 4.16]]);
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 1.41, 1.77, y - 0.11, y + 0.11, 0.18, 0.246);
      legend(m, K4_NUMBER, [t.X(1.59), y, s * 0.246], [s, 0, 0], [0, 0, s], 0.13, "white");
    }
  });
  m.scope("marker lamps", () => {
    for (const s of [-1, 1]) {
      t.cylX("black", 1.6, 1.76, s * 0.84, 3.98, 0.08, 8);
      t.cylX("steel", 1.59, 1.6, s * 0.84, 3.98, 0.055, 8);
      pipeRun(t, "black", [[1.68, 3.92, s * 0.84], [1.68, 3.68, s * 0.76]], 0.025, 4);
      // the conduit from the headlight round to the handrail
      pipeRun(t, "pipe", [[1.52, 4.1, s * 0.2], [1.5, 3.98, s * 0.52], [1.5, 3.76, s * 0.82], [1.55, 3.52, s * 1.0]], 0.028);
    }
  });
  m.scope("front braces", () => {
    // from the smokebox down to the pilot's deck, a small step on each
    for (const s of [-1, 1]) {
      m.rod("black", at(t, 1.62, 2.24, s * 0.82), at(t, 0.72, 1.16, s * 0.84), 0.038, 6, false);
      t.sideBox("black", s, 0.98, 1.24, 1.66, 1.69, 0.78, 1.08);
    }
  });
}

/** The cast pilot's plan: |z| and how far each station stands behind the centre. */
const PILOT_PLAN: Pt[] = [[0.38, 0], [0.72, 0.07], [0.98, 0.26], [1.03, 0.42]];
/** Its top edge's height at those stations: arched over the coupler, low at the corners. */
const PILOT_TOP = [1.36, 1.27, 1.13, 1.1];

/** The cast steel pilot with the drop coupler's opening, a recess in each cheek, the steps and hoses. */
function pilot(t: Steam): void {
  const m = t.m;
  // the face's source x at station i and height y: leaning back 5 cm to its rounded top
  const X = (i: number, y: number) => 0.18 + PILOT_PLAN[i]![1] + 0.055 * (y - 0.12);
  m.scope("front pilot", () => {
    const back = 0.76;
    const y0 = 0.12;
    // a point of the face on side s, station i: k 0 the foot, 1 under the rounded edge, 2 on the deck
    const P = (s: number, i: number, k: number): Vec3 => {
      const z = s * PILOT_PLAN[i]![0];
      const top = PILOT_TOP[i]!;
      return k === 0 ? at(t, X(i, y0), y0, z) : k === 1 ? at(t, X(i, top - 0.1), top - 0.1, z) : at(t, X(i, top) + 0.1, top, z);
    };
    const quad = (a: Vec3, b: Vec3, d: Vec3, e: Vec3, n: Vec3, mat = "pilot") => m.facets(mat, [a, b, d, a, d, e], n);
    // the centre, then the cheeks swept back to the sides
    for (const k of [0, 1]) quad(P(-1, 0, k), P(1, 0, k), P(1, 0, k + 1), P(-1, 0, k + 1), [1, k === 0 ? 0.05 : 1, 0]);
    quad(P(-1, 0, 2), P(1, 0, 2), at(t, back, PILOT_TOP[0]!, 0.38), at(t, back, PILOT_TOP[0]!, -0.38), [0, 1, 0]);
    quad(at(t, X(0, y0), y0, -0.38), at(t, X(0, y0), y0, 0.38), at(t, back, y0, 0.38), at(t, back, y0, -0.38), [0, -1, 0]);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const n: Vec3 = [PILOT_PLAN[i + 1]![0] - PILOT_PLAN[i]![0], 0.02, s * (PILOT_PLAN[i + 1]![1] - PILOT_PLAN[i]![1])];
        quad(P(s, i, 0), P(s, i + 1, 0), P(s, i + 1, 1), P(s, i, 1), n);
        quad(P(s, i, 1), P(s, i + 1, 1), P(s, i + 1, 2), P(s, i, 2), [n[0], Math.hypot(n[0], n[2]), n[2]]);
        const [a, b] = [PILOT_PLAN[i]![0] * s, PILOT_PLAN[i + 1]![0] * s];
        quad(P(s, i, 2), P(s, i + 1, 2), at(t, back, PILOT_TOP[i + 1]!, b), at(t, back, PILOT_TOP[i]!, a), [0, 1, s * 0.3]);
        quad(P(s, i, 0), P(s, i + 1, 0), at(t, back, y0, b), at(t, back, y0, a), [0, -1, 0]);
      }
      const z = s * PILOT_PLAN[3]![0];
      const top = PILOT_TOP[3]!;
      m.facets("pilot", [P(s, 3, 0), at(t, back, y0, z), at(t, back, top, z), P(s, 3, 0), at(t, back, top, z), P(s, 3, 2), P(s, 3, 0), P(s, 3, 2), P(s, 3, 1)], [0, 0, s]);
      // the cheek's recess: a tall dark triangle, and the round pocket over it
      const n: Vec3 = [0.26, 0, s * 0.19];
      const l = Math.hypot(n[0], n[2]);
      const on = (u: number, y: number): Vec3 => {
        const p = at(t, X(1, y) + 0.19 * u, y, s * (0.72 + 0.26 * u));
        return [p[0] + (n[0] / l) * 0.006, p[1], p[2] + (n[2] / l) * 0.006];
      };
      m.facets("recess", [on(0.12, 0.42), on(0.9, 0.42), on(0.62, 0.84), on(0.12, 0.42), on(0.62, 0.84), on(0.46, 0.84)], n);
      const pocket: Vec3[] = [];
      for (let k = 1; k < 7; k++) for (const j of [0, k, k + 1]) pocket.push(on(0.4 + 0.24 * Math.cos((j / 8) * Math.PI * 2), 0.945 + 0.055 * Math.sin((j / 8) * Math.PI * 2)));
      m.facets("recess", pocket, n);
      // the step at the deck's corner with its stirrup
      t.sideBox("black", s, 0.42, 0.74, PILOT_TOP[3]! + 0.004, PILOT_TOP[3]! + 0.034, 0.86, 1.28);
      pipeRun(t, "handrail", [[0.45, 1.13, s * 0.9], [0.45, 1.25, s * 0.9], [0.45, 1.25, s * 1.24], [0.45, 1.13, s * 1.24]], 0.014, 4);
    }
    // the back, closed
    const rim: Pt[] = PILOT_PLAN.map((p, i): Pt => [p[0], PILOT_TOP[i]!]);
    const poly: Pt[] = [[-1.03, y0], [1.03, y0], ...[...rim].reverse(), ...rim.map((p): Pt => [-p[0], p[1]])];
    const fan: Vec3[] = [];
    for (let k = 1; k + 1 < poly.length; k++) for (const p of [poly[0]!, poly[k]!, poly[k + 1]!]) fan.push(at(t, back, p[1], p[0]));
    m.facets("pilot", fan, [-1, 0, 0]);
    // the coupler's opening
    const open: Pt[] = [[-0.18, 0.34], [0.18, 0.34], [0.23, 0.4], [0.23, 1.1], [-0.23, 1.1], [-0.23, 0.4]];
    const hole: Vec3[] = [];
    for (let k = 1; k + 1 < open.length; k++) for (const p of [open[0]!, open[k]!, open[k + 1]!]) hole.push(at(t, X(0, p[1]) - 0.006, p[1], p[0]));
    m.facets("recess", hole, [1, 0.05, 0]);
    // the uncoupling rod over it, the air hoses on the engine's right
    pipeRun(t, "handrail", [[0.17, 1.18, -0.42], [0.17, 1.18, 0.3]], 0.016);
    for (const z of [0.33, 0.4]) pipeRun(t, "pipe", [[0.2, 1.08, z], [0.13, 0.95, z], [0.13, 0.3, z]], 0.026);
    knuckleCoupler(m, 1, t.X(0) - 0.6, t.X(0), COUPLER_Y);
    // the frames' front extension from the pilot to the cylinders
    t.box("frame", 0.74, CYL.x0 + 0.06, 0.94, 1.2, -0.62, 0.62);
  });
}

// ---------------------------------------------------------------------------
// Sides

/** The outside steam pipes: a cone out of the smokebox, a ringed joint, the elbow into the steam chest. */
function steamPipes(t: Steam): void {
  t.m.scope("steam pipes", () => {
    for (const s of [-1, 1]) {
      const P = (y: number, z: number): Vec3 => at(t, 2.46, y, s * z);
      t.m.rod("smokebox", P(2.95, 0.93), P(2.42, 1.13), 0.215, 10, false);
      t.m.rod("cover", P(2.42, 1.13), P(2.33, 1.165), 0.275, 10);
      t.m.rod("cylinder", P(2.33, 1.165), P(2.26, 1.19), 0.24, 10, false);
      t.m.rod("cover", P(2.26, 1.19), P(2.18, 1.22), 0.275, 10);
      t.m.rod("cylinder", P(2.18, 1.22), P(1.85, 1.26), 0.235, 10, false);
      // the relief valve's hand wheel ahead of it
      t.m.rod("cover", at(t, 2.5, 2.02, s * 1.5), at(t, 2.5, 2.02, s * 1.555), 0.12, 8);
    }
  });
}

/** What stands on and hangs under the running boards. */
function sides(t: Steam): void {
  const m = t.m;
  m.scope("running board", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, SB.x0 + 0.1, BOARD_STEP, BOARD_LOW - 0.05, BOARD_LOW, 0.75, 1.5);
      t.sideBox("black", s, BOARD_STEP - 0.03, CAB[0] + 0.02, BOARD - 0.05, BOARD, 0.8, 1.5);
      t.sideBox("black", s, BOARD_STEP - 0.03, BOARD_STEP + 0.01, BOARD_LOW - 0.05, BOARD - 0.05, 0.85, 1.5);
    }
  });
  m.scope("board pipes", () => {
    // the bundle of air and train pipes along the board's edge
    for (const s of [-1, 1]) for (const dy of [0.1, 0.17, 0.24]) t.cylX("pipe", s > 0 ? 5.4 + dy : 9.9 + dy, CAB[0], s * 1.47, BOARD - dy, 0.022, 4);
  });
  const reservoir = (s: number, x0: number, x1: number) => {
    t.cylX("cylinder", x0, x1, s * 1.18, 1.88, 0.27, 14);
    for (const k of [0.25, 0.75]) t.cylX("band", x0 + (x1 - x0) * k - 0.02, x0 + (x1 - x0) * k + 0.02, s * 1.18, 1.88, 0.276, 14);
  };
  m.scope("right side fittings", () => {
    // the air reservoir under the board, the power reverse on it, the tool box ahead of the drivers
    reservoir(1, 8.35, 10.25);
    t.cylX("cylinder", 7.95, 8.6, 1.3, 2.56, 0.15, 12);
    t.cylX("cover", 8.6, 8.68, 1.3, 2.56, 0.11, 10);
    t.sideBox("pipe", 1, 6.95, 7.95, 2.62, 2.66, 1.24, 1.36);
    t.sideBox("pipe", 1, 6.95, 7.95, 2.46, 2.5, 1.24, 1.36);
    t.sideBox("steel", 1, 7.2, 7.4, 2.47, 2.65, 1.22, 1.38);
    for (const x of [7.0, 7.9, 8.5]) t.sideBox("black", 1, x - 0.05, x + 0.05, BOARD, 2.46, 1.2, 1.4);
    t.sideBox("cylinder", 1, 3.12, 4.2, BOARD_LOW, 2.52, 1.08, 1.47);
    t.sideBox("cover", 1, 3.08, 4.24, 2.52, 2.55, 1.05, 1.5);
    // the reach rod down to the link
    m.rod("steel", at(t, 7.2, 2.56, 1.4), at(t, 5.8, 2.2, 1.4), 0.03, 6);
  });
  m.scope("left side fittings", () => {
    reservoir(-1, 8.75, 10.2);
    // the cross-compound air pump: its steam end on the board, the two air cylinders under it
    t.sideBox("cylinder", -1, 7.72, 8.52, BOARD, 2.68, 1.1, 1.48);
    t.sideBox("cover", -1, 7.98, 8.26, 2.68, 2.78, 1.2, 1.4);
    for (const x of [7.92, 8.34]) {
      t.cylY("cylinder", x, -1.27, 1.66, BOARD - 0.04, 0.2, 12, false);
      m.rod("cover", at(t, x, 1.82, -1.27), at(t, x, 1.86, -1.27), 0.215, 12);
      m.rod("cover", at(t, x, 1.6, -1.27), at(t, x, 1.67, -1.27), 0.21, 12);
    }
    // its exhaust forward along the boiler
    pipeRun(t, "pipe", [[7.72, 2.45, -1.24], [4.6, 2.45, -1.12], [3.3, 2.3, -0.95]], 0.045);
    t.sideBox("cylinder", -1, 3.4, 4.15, BOARD_LOW, 2.4, 1.1, 1.46);
  });
  m.scope("link hangers", () => {
    for (const s of [-1, 1]) t.sideBox("frame", s, 5.6, 5.84, 1.83, BOARD - 0.04, 1.02, 1.075);
  });
}

/** The cylinder and its piston valve in one tall jacket, the covers; drawn with the engine unit. */
function cylinderBlock(m: MeshBuilder, s: number, x0: number, x1: number): void {
  // the jacket: the hull of the two circles, from inside the cylinder up over the valve
  const sec: Pt[] = [];
  const arc = (z: number, y: number, r: number, a0: number, a1: number, n: number) => {
    for (let i = 0; i <= n; i++) {
      const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
      sec.push([s * (z + r * Math.cos(a)), y + r * Math.sin(a)]);
    }
  };
  arc(CYL.z, CYL.y, CYL.r, -180, 0, 10);
  arc(VALVE.z, VALVE.y, VALVE.r + 0.015, 0, 150, 7);
  m.sweep("cylinder", "x", sec, x0 + 0.05, sec, x1 - 0.05);
  const ring = (z: number, y: number, r: number, n: number) => ngon(n, r, Math.PI / n, s * z, y);
  const disc = (mat: string, z: number, y: number, r: number, a: number, b: number, n = 16) => m.sweep(mat, "x", ring(z, y, r, n), a, ring(z, y, r, n), b);
  // the cylinder's flat covers with the tail boss, the valve's covers standing out of the block at both ends
  disc("cover", CYL.z, CYL.y, CYL.r - 0.02, x0, x0 + 0.06);
  disc("cover", CYL.z, CYL.y, CYL.r - 0.02, x1 - 0.06, x1);
  disc("pipe", CYL.z, CYL.y, 0.12, x1, x1 + 0.07, 10);
  disc("cylinder", VALVE.z, VALVE.y, VALVE.r - 0.02, x0 - 0.1, x0 + 0.06);
  disc("cylinder", VALVE.z, VALVE.y, VALVE.r - 0.02, x1 - 0.06, x1 + 0.09);
  disc("cover", VALVE.z, VALVE.y, VALVE.r, x1 + 0.09, x1 + 0.12);
  disc("cover", VALVE.z, VALVE.y, VALVE.r, x0 - 0.13, x0 - 0.1);
  // the crosshead's guide over it, and the yoke that carries its end
  const b = (mat: string, a0: number, a1: number, y0: number, y1: number, z0: number, z1: number) => m.slab(mat, [[a0, y0, s * z1], [a1, y0, s * z1], [a1, y1, s * z1], [a0, y1, s * z1]], [0, 0, -s * (z1 - z0)]);
  b("cover", x0 - 1.36, x0 + 0.02, 1.13, 1.33, 1.02, 1.15);
  b("rod", x0 - 1.3, x0 - 0.02, 1.118, 1.13, 1.03, 1.14);
  b("cylinder", x0 - 1.46, x0 - 1.34, 1.05, 1.86, 1.0, 1.13);
}

/** The cab: the arched roof over the tender's front, red window frames, gold numbers, the open back. */
function cab(t: Steam): void {
  const m = t.m;
  m.scope("cab roof", () => {
    t.section("roof", CAB[0] - 0.1, 15.25, mirrored([[1.615, 3.6], [1.6, 3.8], [1.5, 4.0], [1.3, 4.17], [0.98, 4.3], [0.55, 4.385], [0, 4.41]]));
    t.box("roof", CAB[0] + 0.35, 14.7, 4.4, 4.45, -0.42, 0.42);
  });
  m.scope("window frames", () => {
    for (const s of [-1, 1]) {
      const f = (x0: number, x1: number, y0: number, y1: number) => t.sideBox("sash", s, x0, x1, y0, y1, 1.555, 1.578);
      f(13.36, 14.3, 3.42, 3.47);
      f(13.36, 14.3, 2.69, 2.74);
      for (const x of [13.36, 13.805, 14.25]) f(x, x + 0.05, 2.74, 3.42);
      // the awning over it
      m.slab("roof", [at(t, 13.3, 3.56, s * 1.56), at(t, 14.36, 3.56, s * 1.56), at(t, 14.36, 3.49, s * 1.63), at(t, 13.3, 3.49, s * 1.63)], [0, -0.015, 0]);
      const g = (z0: number, z1: number, y0: number, y1: number) => t.sideBox("sash", s, CAB[0] - 0.02, CAB[0] + 0.01, y0, y1, z0, z1);
      g(1.16, 1.5, 3.5, 3.54);
      g(1.16, 1.5, 2.91, 2.95);
      g(1.16, 1.2, 2.95, 3.5);
      g(1.46, 1.5, 2.95, 3.5);
    }
  });
  m.scope("numbers", () => { for (const s of [-1, 1]) legend(m, K4_NUMBER, [t.X(13.8), 2.36, s * 1.56], [s, 0, 0], [0, 0, s], 0.2); });
  m.scope("cab back", () => {
    // the cab is open behind: its dark inside and the handrails at the corners
    t.endPanel("recess", -1, CAB[1], -1.05, 1.05, 2.05, 3.85);
    for (const s of [-1, 1]) t.sideBox("handrail", s, 14.63, 14.66, 2.1, 3.4, 1.46, 1.49);
  });
  m.scope("cab underside", () => {
    // the rear end of the frame's cradle, the steps at the corners
    t.box("frame", 13.05, 14.5, 1.12, 1.96, -0.95, 0.95);
    for (const s of [-1, 1]) {
      for (const x of [14.12, 14.5]) t.sideBox("black", s, x - 0.025, x + 0.025, 0.62, 1.95, 1.38, 1.46);
      for (const y of [0.64, 1.02, 1.4]) t.sideBox("black", s, 14.12, 14.5, y - 0.03, y, 1.3, 1.5);
      // the injector and its pipes under the cab's front
      t.cylX("pipe", 12.6, 13.0, s * 1.25, 1.6, 0.1, 8);
      pipeRun(t, "pipe", [[13.0, 1.6, s * 1.25], [13.5, 1.2, s * 1.2], [14.2, 0.8, s * 1.1]], 0.035);
    }
  });
}

/** The engine's own truck frames: the lead truck's inside frame, the trailing truck's outside casting. */
function engineTruck(t: Steam, b: { x0: number; x1: number; y: number }): void {
  if (b.x0 < 5) {
    // inside bearings: only the beam between the wheels shows
    for (const s of [-1, 1]) {
      t.sideBox("truck", s, LEAD[0] - 0.36, LEAD[1] + 0.36, 0.4, 0.62, 0.48, 0.61);
      t.sideBox("truck", s, LEAD[0] + 0.5, LEAD[1] - 0.5, 0.25, 0.5, 0.61, 0.82);
    }
    t.box("truck", 2.05, 2.55, 0.5, 0.7, -0.58, 0.58);
    return;
  }
  // the outside casting: an arch over the axle box, a deep beam forward to the pivot
  const outer: Pt[] = [[13.02, 0.42], [12.95, 0.86], [12.76, 1.2], [12.5, 1.33], [12.08, 1.33], [11.82, 1.2], [11.66, 0.92], [11.45, 0.7], [10.4, 0.7]];
  const inner: Pt[] = [[12.76, 0.42], [12.72, 0.8], [12.6, 1.03], [12.44, 1.12], [12.14, 1.12], [11.98, 1.03], [11.9, 0.8], [11.72, 0.34], [10.4, 0.36]];
  for (const s of [-1, 1]) {
    ribbon(t, "truck", s, outer, inner, 0.98, 1.14);
    // the axle box with its lid, on two coil springs
    t.sideBox("black", s, TRAIL - 0.21, TRAIL + 0.21, 0.5, 0.98, 0.94, 1.12);
    t.sideBox("cover", s, TRAIL - 0.13, TRAIL + 0.13, 0.56, 0.84, 1.12, 1.17);
    for (const dx of [-0.15, 0.15]) t.cylY("steel", TRAIL + dx, s * 1.04, 0.24, 0.5, 0.07, 8);
    t.sideBox("truck", s, TRAIL - 0.27, TRAIL + 0.27, 0.19, 0.25, 0.97, 1.12);
  }
  t.box("truck", 10.4, 10.62, 0.38, 0.68, -1.0, 1.0);
}

function trailingFrame(t: Steam): void {
  t.m.scope("trailing frame", () => {
    for (const s of [-1, 1]) t.sideBox("frame", s, 10.23, 14.45, 1.0, 1.5, 0.5, 0.64);
  });
  t.m.scope("drawbar", () => t.box("black", 13.9, 14.86, 0.92, 1.13, -0.15, 0.15));
}

/** The K4s, its number 1361. */
export function k4sSpec(): LocoSpec {
  return {
    title: "PRR K4s",
    palette: PALETTE,
    heads: [0, 14.86],
    beams: { front: false, rear: false },
    // the plate frames to the rear driver; behind it trailingFrame
    frame: { x0: 1.8, x1: 10.25, top: 1.6 },
    cab: {
      x0: CAB[0], x1: CAB[1], half: [[1.56, 1.95], [1.56, 3.62], [1.53, 3.8], [1.42, 3.98], [1.2, 4.14], [0.85, 4.26], [0, 4.33]], roofY: 4.33,
      windows: [{ x0: 13.41, x1: 14.25, y0: 2.74, y1: 3.42 }],
      front: [{ z0: 1.2, z1: 1.46, y0: 2.95, y1: 3.5 }, { z0: -1.46, z1: -1.2, y0: 2.95, y1: 3.5 }],
    },
    bogies: [{ x0: LEAD[0] - 0.35, x1: LEAD[1] + 0.35, y: 0.55, own: true }, { x0: TRAIL - 0.6, x1: TRAIL + 0.65, y: 0.68, own: true }],
    drawOnTruckFrame: engineTruck,
    gear: {
      wheels: [
        // the lead and trailing wheels are plain discs
        { x: LEAD[0], d: ft(0, 36), spokes: 0 },
        { x: LEAD[1], d: ft(0, 36), spokes: 0 },
        ...DRIVERS.map((x) => ({ x, d: ft(0, 80), spokes: 20 })),
        { x: TRAIL, d: ft(0, 50), spokes: 0 },
      ],
      // 27 by 28 in cylinders; the expansion link hangs between the first two drivers
      engines: [{
        coupled: [2, 3, 4], main: 3, cylinder: { x0: CYL.x0, x1: CYL.x1, y: CYL.y, r: CYL.r }, crank: 0.356, phase: -1.15, valveGear: true,
        trunnion: { x: 5.72, y: 1.62, foot: 0.52 }, valve: { x: 3.32, y: VALVE.y },
      }],
      cylinderZ: CYL.z, reference: 3, wheelMaterial: "wheel",
      ownCylinders: true, ownGuides: true,
      cylinderDressing: (m, s, c) => cylinderBlock(m, s, c.x0, c.x1),
      // the deep vanadium steel rods
      rodHalf: { coupling: 0.085, main: [0.095, 0.115] },
    },
    extras: (t) => {
      boiler(t);
      smokeboxFront(t);
      pilot(t);
      steamPipes(t);
      sides(t);
      cab(t);
      trailingFrame(t);
    },
  };
}

// ---------------------------------------------------------------------------
// Tender

const TANK: Pt = [0.45, 12.8];
/** The coal space's rear end, where the raised sides stop. */
const COAL_END = 7.4;
const DECK = 3.55;
const TENDER_AXLES = [1.9, 3.95, 9.35, 11.4];

/** The tender's four-wheel cast truck: the side frame arching over each axle box and dipping to the bolster springs. */
function tenderTruck(t: Steam, b: { x0: number; x1: number; y: number }): void {
  const axles = TENDER_AXLES.filter((x) => x > b.x0 && x < b.x1);
  const a = axles[0]!, c = axles[1]!;
  const mid = (a + c) / 2;
  const half: Pt[] = [[a - 0.42, 0.42], [a - 0.36, 0.74], [a - 0.18, 0.95], [a + 0.2, 0.95], [a + 0.42, 0.8], [mid - 0.3, 0.74]];
  const low: Pt[] = [[a - 0.26, 0.42], [a - 0.22, 0.68], [a - 0.12, 0.78], [a + 0.12, 0.78], [a + 0.3, 0.42], [mid - 0.3, 0.3]];
  const flip = (l: Pt[]): Pt[] => [...l].reverse().map((p): Pt => [2 * mid - p[0], p[1]]);
  for (const s of [-1, 1]) {
    ribbon(t, "truck", s, half, low, 0.93, 1.06);
    ribbon(t, "truck", s, flip(half), flip(low), 0.93, 1.06);
    t.sideBox("truck", s, mid - 0.3, mid + 0.3, 0.3, 0.4, 0.93, 1.06);
    t.sideBox("truck", s, mid - 0.3, mid + 0.3, 0.66, 0.74, 0.93, 1.06);
    for (const dx of [-0.16, 0.16]) t.cylY("steel", mid + dx, s * 1.0, 0.4, 0.66, 0.075, 8, false);
    for (const x of axles) {
      t.sideBox("black", s, x - 0.15, x + 0.15, 0.3, 0.62, 0.9, 1.1);
      t.sideBox("cover", s, x - 0.1, x + 0.1, 0.35, 0.55, 1.1, 1.13);
    }
  }
  t.box("truck", mid - 0.2, mid + 0.2, 0.55, 0.85, -0.95, 0.95);
}

function tenderDetails(t: Steam): void {
  const m = t.m;
  m.scope("lettering", () => {
    // PENNSYLVANIA spaced over two thirds of the tank, as on 1361
    const h = 0.33, w = h * 0.72, gap = 0.44;
    const width = strokeWidth("PENNSYLVANIA", w, gap);
    for (const s of [-1, 1]) {
      const u0 = t.X(6.6) + (s > 0 ? -width / 2 : width / 2);
      m.facets("plateText", strokeText("PENNSYLVANIA", u0, 2.42, h, w, gap, s < 0, h * 0.17).map((p): Vec3 => [p[0], p[1], s * 1.556]), [0, 0, s]);
    }
  });
  m.scope("seams", () => {
    // the tank's riveted joints, a shade darker, and the bright rail along its foot
    for (const s of [-1, 1]) {
      for (const x of [2.5, 4.55, 6.6, 8.65, 10.7]) t.sideBox("band", s, x - 0.02, x + 0.02, 1.44, DECK - 0.03, 1.54, 1.553);
      t.sideBox("band", s, TANK[0] + 0.04, COAL_END - 0.04, DECK - 0.02, DECK + 0.02, 1.54, 1.553);
      t.sideBox("cover", s, TANK[0] - 0.01, TANK[1] + 0.02, 1.24, 1.32, 1.42, 1.5);
    }
  });
  m.scope("coal space", () => {
    // its rear slope down to the deck, closed at the sides by the plates' curved ends
    m.sweep("paint", "z", [[t.X(COAL_END - 0.02), DECK - 0.02], [t.X(COAL_END - 0.02), 3.86], [t.X(COAL_END + 0.14), 3.8], [t.X(COAL_END + 0.42), DECK - 0.02]], -1.545, [[t.X(COAL_END - 0.02), DECK - 0.02], [t.X(COAL_END - 0.02), 3.86], [t.X(COAL_END + 0.14), 3.8], [t.X(COAL_END + 0.42), DECK - 0.02]], 1.545);
    for (const z of [-0.7, -0.4]) t.box("handrail", COAL_END - 0.035, COAL_END + 0.03, 3.82, 4.28, z - 0.015, z + 0.015);
    for (const y of [3.98, 4.14]) t.box("handrail", COAL_END, COAL_END + 0.025, y - 0.012, y + 0.012, -0.7, -0.4);
    // the dark front over the shovel plate
    t.endPanel("recess", 1, TANK[0], -1.2, 1.2, 1.75, 3.75);
  });
  m.scope("top fittings", () => {
    t.box("black", 9.7, 10.9, DECK, DECK + 0.14, -0.5, 0.5);
    t.box("cover", 9.66, 10.94, DECK + 0.14, DECK + 0.17, -0.54, 0.54);
  });
  m.scope("underframe", () => {
    // the water scoop's and brake gear's dark mass between the trucks
    t.box("black", 4.75, 8.55, 0.62, 1.29, -0.95, 0.95);
    t.cylX("cylinder", 5.3, 7.9, 1.15, 1.0, 0.2, 10);
    t.cylX("cylinder", 5.3, 7.9, -1.15, 1.0, 0.2, 10);
  });
  m.scope("rear ladders", () => {
    for (const s of [-1, 1]) {
      for (const z of [1.05, 1.4]) t.sideBox("handrail", s, 12.8, 12.86, 0.95, DECK + 0.02, z - 0.02, z + 0.02);
      for (let k = 0; k < 6; k++) t.sideBox("handrail", s, 12.83, 12.86, 1.45 + k * 0.38, 1.48 + k * 0.38, 1.05, 1.4);
    }
  });
  m.scope("steps", () => {
    for (const s of [-1, 1]) for (const [x0, x1] of [[0.45, 0.8], [12.55, 12.9]] as const) {
      for (const x of [x0, x1]) t.sideBox("black", s, x - 0.02, x + 0.02, 0.5, 1.28, 1.4, 1.48);
      for (const y of [0.52, 0.88]) t.sideBox("black", s, x0, x1, y - 0.03, y, 1.24, 1.48);
    }
  });
  m.scope("rear beam", () => {
    t.box("black", 12.74, 13.05, 0.84, 1.27, -1.4, 1.4);
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 12.98, 13.14, 0.32, 0.36, 0.55, 1.35);
      for (const z of [0.62, 1.28]) t.sideBox("black", s, 13.0, 13.05, 0.36, 0.85, z - 0.03, z + 0.03);
    }
    knuckleCoupler(m, -1, t.xc - 0.6, t.xc, COUPLER_Y);
  });
}

/** The 130-P-75 tender 1361 has carried since the 1950s: 13,475 US gallons and 22 tons of coal. */
export function k4sTenderSpec(): LocoSpec {
  return {
    title: "PRR K4s tender",
    palette: PALETTE,
    heads: [0, 13.4],
    beams: { front: false, rear: false },
    frame: { x0: 0.3, x1: 12.9, top: 1.3 },
    prisms: [
      // flat sides, the foot turned in over the trucks
      { name: "tank", x0: TANK[0], x1: TANK[1], half: [[1.44, 1.28], [1.55, 1.4], [1.55, 3.5], [1.5, DECK]] },
      // the coal space's sides, higher than the tank and leaning in to their coping
      { name: "coal sides", x0: TANK[0] + 0.02, x1: COAL_END, half: [[1.547, 3.48], [1.547, 3.86], [1.2, 4.2]] },
    ],
    coal: { x0: TANK[0] + 0.25, x1: COAL_END - 0.25, y: 4.19, half: 1.08, rise: 0.1 },
    bogies: [{ x0: TENDER_AXLES[0]! - 0.5, x1: TENDER_AXLES[1]! + 0.5, y: 0.6, own: true }, { x0: TENDER_AXLES[2]! - 0.5, x1: TENDER_AXLES[3]! + 0.5, y: 0.6, own: true }],
    drawOnTruckFrame: tenderTruck,
    gear: { wheels: TENDER_AXLES.map((x) => ({ x, d: ft(0, 36), spokes: 0 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel" },
    lamps: { front: [], rear: [[12.72, 3.62, 0]] },
    extras: tenderDetails,
  };
}

/**
 * The distant model: the boiler at the conical course's mean size into the square
 * firebox, the long sand dome and the cylinders by the kit's adapter; the headlight,
 * the keystone and the solid pilot added.
 */
export function k4sLod(tender: boolean, budget: number): MeshBuilder {
  if (tender) return steamLocoLod(k4sTenderSpec(), budget);
  const full = k4sSpec();
  const spec: LocoSpec = {
    ...full,
    gear: { ...full.gear!, cylinderMat: "cylinder" },
    boiler: { x0: SB.x0, x1: 9.2, y: 3.03, r: 1.06, smokebox: SB.x1 - SB.x0 },
    chimney: { x: 2.48, top: 4.57, r: 0.32 },
    domes: [{ x: 6.15, top: 4.55, r: 0.48, len: 1.9 }, { x: 8.07, top: 4.46, r: 0.46 }],
    runningBoard: { profile: [[SB.x0 + 0.1, 2.15], [CAB[0], 2.15]], half: 1.5, valance: 0.035 },
    prisms: [{ name: "firebox", x0: 9.15, x1: CAB[0] + 0.08, half: [[1.04, 1.5], [1.16, 2.2], [1.09, 4.21], [0, 4.21]] }],
  };
  const X = (x: number) => (spec.heads[0] + spec.heads[1]) / 2 - x;
  const lod = steamLodSpec(spec);
  const front = (m: MeshBuilder, mat: string, x: number, pts: Pt[]) => lodPolygon(m, mat, pts.map((p): Vec3 => [X(x), p[1], p[0]]), [1, 0, 0]);
  lod.parts.push({ draw: (m) => m.scope("headlight", () => {
    lodSideBox(m, "black", [[X(1.8), 4.08], [X(1.38), 4.08], [X(1.38), 4.54], [X(1.8), 4.54]], -0.22, 0.22);
    front(m, LOD_GLASS, 1.37, [[-0.17, 4.14], [0.17, 4.14], [0.17, 4.48], [-0.17, 4.48]]);
  }) });
  lod.parts.push({ draw: (m) => m.scope("keystone", () => front(m, "keystone", 1.41, [[-0.15, 2.75], [0.15, 2.75], [0.22, 3.23], [-0.22, 3.23]])) });
  lod.parts.push({ draw: (m) => m.scope("pilot", () => lodSideBox(m, "pilot", [[X(0.78), 0.12], [X(0.26), 0.12], [X(0.32), 1.24], [X(0.78), 1.24]], -1.0, 1.0)) });
  return fitLod(lod, budget);
}
