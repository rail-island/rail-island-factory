// The Indian Railways WG class Mikado (1'D1' h2, 1950 - 1970, 2,450 built) and
// its bogie tender, drawn on the steam kit (steamLoco.ts, steamGear.ts) as 10491
// (Chittaranjan 1966/7), photographed at Bareilly in 1993 with the name
// "Ashtabhuji" on its front: the silver smokebox front with the small black door
// and its lotus, the marker lamps and the name board on the stepped front plates,
// the red beam, the grid pilot, the maroon edge along the running board, the
// maroon cylinder casings. What those photographs leave dark is measured on the
// North British works side view of 8301; the frame, the front plates and the motion
// bracket are seen bare on the scrapped 9141. The streamlined WP shares the
// boiler and gear, not the front. See docs/models/india-trains.md and
// assets/ir-wg/SOURCES.md.
//
// Every length is in metres along the locomotive from its front buffer heads
// (the tender: from 15.05 m behind them), y up from the rail top, z across, +z the
// engine's right. Works photograph: 51.6 px/m at the buffers, the camera 48 m off
// (solved from the smokebox front's near edge), so a point at |z| is read at
// 51.6 * 48 / (49 - |z|) px/m about px 640 = 11.73 m.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { axleHeight, tyreSides, type SteamWheel } from "./steamGear.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { steamLocoLod, steamLodSpec } from "./lodSteam.ts";
import { fitLod, lodPolygon, lodSideBox } from "./lodKit.ts";

const mat = (hex: string, r: number, metallic?: number): MaterialSpec => (metallic === undefined ? { color: hex, roughness: r } : { color: hex, roughness: r, metallic });

/** The running number, painted on the beam. */
export const WG_NUMBER = "10491";

const PALETTE: Record<string, MaterialSpec> = {
  paint: mat("#292a2d", 0.6),
  black: mat("#1b1b1d", 0.75),
  smokebox: mat("#222327", 0.8),
  roof: mat("#35363a", 0.8),
  frame: mat("#202124", 0.7),
  wheel: mat("#232427", 0.6),
  // the wheels' rims, worn iron: 10491's are not painted white
  tyre: mat("#6b6d70", 0.5, 0.3),
  beam: mat("#c23a26", 0.6),
  // the running board's edge, the cylinder casings and the tender: dull maroon
  maroon: mat("#58292c", 0.6),
  // the tender, a darker maroon under the coal dust
  tank: mat("#472a2d", 0.65),
  seam: mat("#341c1f", 0.7),
  // the smokebox front in aluminium paint, its bolts and the straps on it
  silver: mat("#cdc9c0", 0.6, 0.1),
  bolt: mat("#6c675f", 0.6),
  hoop: mat("#5d6064", 0.5, 0.2),
  // the front plates, grey with ash
  apron: mat("#504e48", 0.8),
  board: mat("#3b4149", 0.7),
  yellow: mat("#dcb23c", 0.5),
  white: mat("#eeece4", 0.5),
  // the buffer heads, scraped pale round a dark middle
  buffer: mat("#b9b4a8", 0.6),
  rod: mat("#c6c8c8", 0.35, 0.35),
  steel: mat("#8c9094", 0.45, 0.3),
  cover: mat("#4a4a4a", 0.6),
  pipe: mat("#6a6d70", 0.5, 0.2),
  lagged: mat("#a5a6a4", 0.7),
  iron: mat("#454442", 0.7),
  recess: mat("#0d0d0e", 1),
  plate: mat("#d9b54a", 0.45),
  plateText: mat("#1d1e20", 0.5),
  coal: mat("#2a2b2e", 0.8, 0.1),
};

// ---------------------------------------------------------------------------
// The engine's measures: 15.05 m from the buffer heads to the drawbar

/** Pony truck, coupled axles (5 ft 1 1/2 in drivers, 1.8 m apart), trailing truck. */
const LEAD = 1.75;
const COUPLED = [4.73, 6.53, 8.33, 10.13];
const TRAIL = 13.2;
const CARRY_D = 0.98;
const DRIVER_D = 1.562;
const END = 15.05;
/** The smokebox: its front plate, the joint with the barrel, centre height, the drum's and the bolted plate's radius. */
export const SB = { x0: 2.02, x1: 4.92, y: 3.0, r: 1.055, plate: 1.09 };
/** The barrel's rear ring at the cab, a little lower and leaner. */
const REAR = { x: 12.75, y: 2.955, r: 1.0 };
/** The running board's top, its half width, the depth of its maroon edge. */
const RB = 2.29;
const HALF_RB = 1.475;
const EDGE = 0.13;
/** The front plates in side view: from the board down to a tread, and down again to the beam. */
export const FRONT: Pt[] = [[2.39, RB], [1.94, 1.78], [1.12, 1.78], [0.74, 1.46], [0.66, 1.46]];
/** The buffer beam. */
const BEAM = { x: 0.62, y0: 0.88, y1: 1.34, half: 1.4 };
const BUFFER = { y: 1.1, z: 0.978 };
/** The cab: its oblique front's inner and outer edge, the rear; eaves and the sill of its side. */
const CAB = { in: 12.68, out: 13.17, end: 14.72, half: 1.55, eave: 3.46, foot: 1.61 };
/** The cylinder (21 7/8 in bore) and the piston valve over it. */
const CYL = { x0: 2.61, x1: 3.63, y: 0.8, z: 1.12, r: 0.41 };
const VALVE = { x0: 2.35, x1: 3.78, y: 1.44, z: 1.17, r: 0.27 };
/** The motion bracket behind the crosshead guides. */
const BRACKET = 5.34;

const at = (t: Steam, x: number, y: number, z: number): Vec3 => [t.X(x), y, z];

/** A pipe through points in source coordinates, each length running a little past its inner bends. */
function pipe(t: Steam, material: string, pts: Vec3[], r: number, n = 5): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]!, b = pts[i + 1]!;
    const k = (r * 0.9) / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const ka = i === 0 ? 0 : -k, kb = i + 2 === pts.length ? 1 : 1 + k;
    const on = (q: number): Vec3 => at(t, a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q);
    t.m.rod(material, on(ka), on(kb), r, n, i === 0 || i + 2 === pts.length);
  }
}

/** A plate in the side plane between an outer and an inner (x, y) line, |z| from a to b on side s. */
function ribbon(t: Steam, material: string, s: number, outer: Pt[], inner: Pt[], a: number, b: number): void {
  for (let i = 0; i + 1 < outer.length; i++) {
    const q = [outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!];
    t.m.slab(material, q.map((p): Vec3 => at(t, p[0], p[1], s * b)), [0, 0, -s * (b - a)]);
  }
}

/** A thin round face at source x, looking forward (e = 1) or back. */
function roundFace(t: Steam, material: string, x: number, y: number, z: number, r: number, n: number, e = 1): void {
  const ring = ngon(n, r, Math.PI / n, z, y).map((p): Vec3 => [t.X(x), p[1], p[0]]);
  const tri: Vec3[] = [];
  for (let i = 1; i + 1 < n; i++) tri.push(ring[0]!, ring[i]!, ring[i + 1]!);
  t.m.facets(material, tri, [e, 0, 0]);
}

/** The backs of a wheel's tyres (the kit draws only the faces outside, `outerFacesOnly`), seen under the frames from the far side. */
function tyreBack(m: MeshBuilder, X: number, w: SteamWheel, s: number): void {
  const n = tyreSides(w), R = w.d / 2, ay = axleHeight(w);
  const a = ngon(n, R, -Math.PI / 2 + Math.PI / n, X, ay), b = ngon(n, R - Math.max(0.065, R * 0.085), -Math.PI / 2 + Math.PI / n, X, ay);
  const z = s * 0.68;
  for (let k = 0; k < n; k++) {
    const [p, q, u, v] = [a[k]!, a[(k + 1) % n]!, b[(k + 1) % n]!, b[k]!];
    m.facets("tyre", [[p[0], p[1], z], [q[0], q[1], z], [u[0], u[1], z], [p[0], p[1], z], [u[0], u[1], z], [v[0], v[1], z]], [0, 0, -s]);
  }
}

/** Both sides. */
const SIDES = [-1, 1] as const;

// ---------------------------------------------------------------------------
// Lettering

/** The letters painted on the front, as strokes [x, y] with the headline at y = 1 (from `head` on); `w` the advance. */
const NAGARI: Record<string, { w: number; head?: number; strokes: Pt[][] }> = {
  a: { w: 0.98, strokes: [[[0.08, 0.86], [0.26, 0.9], [0.36, 0.74], [0.18, 0.58]], [[0.18, 0.56], [0.42, 0.42], [0.34, 0.16], [0.02, 0.2]], [[0.38, 0.5], [0.74, 0.5]], [[0.76, 1], [0.76, 0]]] },
  // the half letter of the join: no stem of its own, its bowl runs into the tta's
  ssa: { w: 0.5, strokes: [[[0.06, 1], [0.08, 0.55], [0.2, 0.28], [0.38, 0.14], [0.56, 0.3]], [[0.12, 0.92], [0.56, 0.36]]] },
  tta: { w: 0.66, strokes: [[[0.42, 1], [0.42, 0.72], [0.18, 0.7], [0.06, 0.5], [0.06, 0.32], [0.2, 0.12], [0.42, 0.06], [0.6, 0.18]]] },
  // with the short u: one hook from the stem's foot, sweeping back to the left
  bha: { w: 0.86, head: 0.42, strokes: [[[0, 1], [0.24, 1], [0.24, 0.46]], [[0.66, 0.46], [0.06, 0.46], [0.1, 0.28], [0.3, 0.2]], [[0.66, 1], [0.66, 0.02], [0.8, -0.08], [0.7, -0.2], [0.46, -0.17], [0.22, -0.03]]] },
  ja: { w: 0.8, strokes: [[[0.64, 1], [0.64, 0]], [[0.6, 0.56], [0.32, 0.56], [0.36, 0.26], [0.18, 0.12], [0.02, 0.28]]] },
  ii: { w: 0.36, strokes: [[[0.14, 1], [0.14, 0]], [[0.16, 1.06], [0.02, 1.28], [-0.24, 1.26], [-0.32, 1.06]]] },
  u: { w: 0.66, strokes: [[[0.08, 0.86], [0.32, 0.86], [0.36, 0.66], [0.16, 0.54]], [[0.18, 0.52], [0.44, 0.36], [0.32, 0.1], [0.02, 0.2]]] },
  re: { w: 0.5, strokes: [[[0.12, 0.92], [0.34, 0.78], [0.26, 0.54], [0.08, 0.46]], [[0.12, 0.42], [0.4, 0.02]], [[0.26, 1.05], [0.06, 1.3]]] },
};

/** A word in Devanagari on a plane facing forward: from the reader's left end, `h` high and `k` times as wide as drawn; `on` places a point. */
function nagari(m: MeshBuilder, material: string, word: string[], left: number, h: number, k: number, on: (z: number, up: number) => Vec3, normal: Vec3): void {
  const w = h * 0.14;
  const line = (a: Pt, b: Pt) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [(-(b[1] - a[1]) / l) * w * 0.5, ((b[0] - a[0]) / l) * w * 0.5];
    const p = (q: Pt, e: number): Vec3 => on(left - (q[0] + nx * e), q[1] + ny * e);
    m.facets(material, [p(a, -1), p(b, -1), p(b, 1), p(a, -1), p(b, 1), p(a, 1)], normal);
  };
  let u = 0;
  for (const c of word) {
    const g = NAGARI[c]!;
    const q = (a: Pt): Pt => [u + a[0] * h * k, a[1] * h];
    line(q([g.head ?? -0.02, 1]), q([g.w + 0.02, 1]));
    for (const s of g.strokes) for (let i = 0; i + 1 < s.length; i++) line(q(s[i]!), q(s[i + 1]!));
    u += g.w * h * k;
  }
}

/** Latin letters on a plane facing forward, centred at z. */
function latin(m: MeshBuilder, material: string, text: string, X: number, y: number, z: number, h: number, wide = 0.6): void {
  const w = h * wide, gap = h * 0.2;
  m.facets(material, strokeText(text, z + strokeWidth(text, w, gap) / 2, y, h, w, gap, true).map(([u, v]): Vec3 => [X, v, u]), [1, 0, 0]);
}

// ---------------------------------------------------------------------------
// Boiler

function boiler(t: Steam): void {
  const m = t.m;
  const n = 24;
  const ring = (r: number, y: number) => ngon(n, r, Math.PI / n, 0, y);
  const along = (x: number) => Math.max(0, (x - SB.x1) / (REAR.x - SB.x1));
  const rAt = (x: number) => SB.r - 0.02 + along(x) * (REAR.r - SB.r + 0.02);
  const yAt = (x: number) => SB.y - 0.005 + along(x) * (REAR.y - SB.y + 0.005);
  m.scope("smokebox", () => {
    t.cylX("smokebox", SB.x0 + 0.03, SB.x1, 0, SB.y, SB.r, n);
    // the riveted joint with the barrel
    t.cylX("hoop", SB.x1 - 0.12, SB.x1 - 0.02, 0, SB.y, SB.r + 0.012, n);
  });
  m.scope("saddle", () => t.section("black", 2.7, 3.55, mirrored([[0.62, 1.0], [0.62, 1.7], [0.85, 2.35]])));
  m.scope("barrel", () => m.sweep("paint", "x", ring(rAt(SB.x1), yAt(SB.x1)), t.X(SB.x1), ring(REAR.r, REAR.y), t.X(REAR.x), false));
  m.scope("boiler bands", () => {
    // the lagging's bands: 6.17 to 11.7 m, 1.3 to 1.5 m apart
    for (const x of [6.2, 7.55, 8.86, 10.13, 11.65]) t.cylX("hoop", x - 0.035, x + 0.035, 0, yAt(x), rAt(x) + 0.014, n);
  });
  m.scope("chimney", () => {
    m.emit("smoke", [t.X(3.17), 4.39, 0], 0.26);
    const rows: Pt[] = [[3.98, 0.42], [4.1, 0.32], [4.18, 0.28], [4.33, 0.28], [4.35, 0.335], [4.39, 0.335]];
    for (let i = 0; i + 1 < rows.length; i++) m.loft("smokebox", ngon(16, rows[i]![1], 0, t.X(3.17), 0), rows[i]![0], ngon(16, rows[i + 1]![1], 0, t.X(3.17), 0), rows[i + 1]![0], i === rows.length - 2);
    t.cylY("recess", 3.17, 0, 4.38, 4.395, 0.25, 12);
  });
  m.scope("snifting valve", () => {
    // the funnel behind the chimney
    t.cylY("smokebox", 4.62, 0, 4.0, 4.18, 0.08, 8);
    m.loft("smokebox", ngon(10, 0.1, 0, t.X(4.62), 0), 4.18, ngon(10, 0.17, 0, t.X(4.62), 0), 4.32, true);
  });
  m.scope("dome casing", () => {
    // sand box and dome under one long flat casing with rounded ends
    const box = (k: number, half: number): Pt[] => {
      const [a, b] = [t.X(8.55 - k), t.X(6.22 + k)];
      const c = half * 0.55;
      return [[a, half - c], [a + c, half], [b - c, half], [b, half - c], [b, -half + c], [b - c, -half], [a + c, -half], [a, -half + c]];
    };
    const rows: Vec3[] = [[3.86, 0, 0.6], [4.12, 0.02, 0.55], [4.24, 0.08, 0.47], [4.3, 0.2, 0.34]];
    for (let i = 0; i + 1 < rows.length; i++) m.loft("paint", box(rows[i]![1], rows[i]![2]), rows[i]![0], box(rows[i + 1]![1], rows[i + 1]![2]), rows[i + 1]![0], i === rows.length - 2);
    for (const x of [6.75, 7.4]) t.box("iron", x - 0.17, x + 0.17, 4.3, 4.325, -0.16, 0.16);
  });
  m.scope("pop valves", () => {
    for (const x of [9.12, 9.4, 9.69]) {
      t.cylY("iron", x, 0, 3.94, 4.19, 0.06, 8, false);
      t.cylY("iron", x, 0, 4.19, 4.24, 0.095, 8);
    }
  });
  m.scope("steam fountain", () => {
    // ahead of the cab: the turret, its valves and pipes over the firebox's shoulders
    t.box("iron", 12.02, 12.62, 3.92, 4.16, -0.3, 0.3);
    t.cylZ("iron", 12.3, 4.16, -0.52, 0.52, 0.07, 8);
    for (const s of SIDES) pipe(t, "pipe", [[12.2, 4.1, s * 0.5], [12.2, 3.85, s * 0.86], [12.2, 3.4, s * 1.06], [12.2, RB, s * 1.08]], 0.045);
  });
  m.scope("whistle", () => t.cylY("steel", 11.9, 0.2, 3.95, 4.32, 0.045, 8));
  m.scope("handrails", () => {
    // along the boiler, high up
    const y = 3.84;
    for (const s of SIDES) {
      const z = (x: number) => Math.sqrt(Math.max(0, rAt(x) ** 2 - (y - yAt(x)) ** 2)) + 0.09;
      pipe(t, "pipe", [[2.5, y, s * z(2.5)], [12.6, y, s * z(12.6)]], 0.022);
      for (const x of [2.7, 4.4, 6.6, 8.3, 9.8, 11.2]) t.sideBox("pipe", s, x - 0.014, x + 0.014, y - 0.014, y + 0.014, z(x) - 0.14, z(x) - 0.01);
    }
  });
  m.scope("ejector pipe", () => {
    // the thick pipe from the cab to the smokebox at the boiler's middle, both sides
    for (const s of SIDES) {
      pipe(t, "pipe", [[13.0, 3.3, s * 1.1], [SB.x1, 3.3, s * 1.09], [3.45, 3.3, s * 1.075]], 0.055, 8);
      t.cylX("pipe", 3.36, 3.44, s * 1.06, 3.3, 0.085, 8);
    }
  });
  m.scope("feed pipes", () => {
    // the lagged pipe low over the board, the delivery up to the clack at the top
    for (const s of SIDES) {
      pipe(t, "lagged", [[13.0, 2.5, s * 1.2], [8.1, 2.5, s * 1.2], [8.0, 2.42, s * 1.2], [8.0, RB, s * 1.2]], 0.06, 8);
      pipe(t, "pipe", [[5.72, RB, s * 1.1], [5.72, 3.1, s * 1.09], [5.72, 3.7, s * 0.82], [5.72, 4.06, s * 0.32], [5.72, 4.14, s * 0.1]], 0.04);
    }
    t.cylY("iron", 5.72, 0, 3.98, 4.22, 0.12, 8);
  });
  m.scope("steam pipe casings", () => {
    // from the smokebox down to the board, over each cylinder
    for (const s of SIDES) {
      const sec: Pt[] = ([[0.72, RB - 0.02], [1.27, RB - 0.02], [1.25, 2.6], [1.12, 2.79], [0.96, 2.79]] as Pt[]).map((p): Pt => [s * p[0], p[1]]);
      t.section("smokebox", 2.86, 3.56, sec);
    }
  });
}

// ---------------------------------------------------------------------------
// Front end

function smokeboxFront(t: Steam): void {
  const m = t.m;
  const x0 = SB.x0;
  const c = SB.y;
  const disc = (material: string, r: number, a: number, b: number, n: number, cap = true) => m.sweep(material, "x", ngon(n, r, Math.PI / n, 0, c), t.X(a), ngon(n, r, Math.PI / n, 0, c), t.X(b), cap);
  const on = (deg: number, r: number, x: number): Vec3 => at(t, x, c + r * Math.sin((deg * Math.PI) / 180), r * Math.cos((deg * Math.PI) / 180));
  m.scope("smokebox front", () => {
    // the flat aluminium plate, its rim of 32 bolts
    disc("silver", SB.plate, x0 + 0.06, x0, 32);
    for (let k = 0; k < 32; k++) {
      const p = on((k + 0.5) * 11.25, SB.plate - 0.06, x0);
      t.box("bolt", x0 - 0.03, x0 + 0.01, p[1] - 0.024, p[1] + 0.024, p[2] - 0.024, p[2] + 0.024);
    }
    // the joint across its foot, the two hooded slots
    t.box("bolt", x0 - 0.006, x0 + 0.01, 2.505, 2.52, -0.93, 0.93);
    for (const s of SIDES) {
      t.sideBox("recess", s, x0 - 0.008, x0 + 0.01, 2.33, 2.41, 0.31, 0.56);
      t.sideBox("silver", s, x0 - 0.08, x0 + 0.01, 2.41, 2.425, 0.28, 0.6);
    }
  });
  m.scope("smokebox door", () => {
    // small: the black flange with its bolts and dogs, the silver ring, the black disc
    disc("black", 0.465, x0 + 0.01, x0 - 0.07, 24);
    m.sweep("silver", "x", ngon(24, 0.385, Math.PI / 24, 0, c), t.X(x0 - 0.06), ngon(24, 0.36, Math.PI / 24, 0, c), t.X(x0 - 0.092));
    roundFace(t, "smokebox", x0 - 0.095, c, 0, 0.342, 24);
    for (let k = 0; k < 14; k++) {
      const p = on((k + 0.5) * (360 / 14), 0.425, x0);
      t.box("bolt", x0 - 0.085, x0 - 0.06, p[1] - 0.016, p[1] + 0.016, p[2] - 0.016, p[2] + 0.016);
    }
    for (const a of [90, 28, 152, 208, 270, 332]) m.rod("black", on(a, 0.42, x0 - 0.05), on(a, 0.55, x0 - 0.05), 0.035, 6);
  });
  m.scope("door hinge", () => {
    // the white hinge on the engine's left: a plate on the door's ring, two arms out to the pin on the front
    t.box("white", x0 - 0.12, x0 - 0.072, c - 0.24, c + 0.24, -0.445, -0.365);
    for (const y of [c + 0.16, c - 0.24]) t.box("white", x0 - 0.12, x0 - 0.075, y, y + 0.08, -0.585, -0.445);
    t.cylY("iron", x0 - 0.097, -0.555, c - 0.3, c + 0.29, 0.024, 6);
    for (const y of [c + 0.09, c - 0.29]) t.box("white", x0 - 0.125, x0 + 0.01, y, y + 0.05, -0.58, -0.53);
  });
  m.scope("emblem", () => {
    // the shed's lotus, N R over it and M B under it (Northern Railway, Moradabad)
    const X = x0 - 0.1;
    const petal = (z0: number, y0: number, deg: number, l: number, w: number) => {
      // a leaf from its foot (z0, y0) towards deg, widest a little past its middle
      const a = (deg * Math.PI) / 180;
      const p = (r: number, k: number): Vec3 => at(t, X, c + y0 + r * Math.sin(a) + k * Math.cos(a), z0 + r * Math.cos(a) - k * Math.sin(a));
      const edge = [p(0, 0), p(l * 0.35, -w), p(l * 0.7, -w * 0.85), p(l, 0), p(l * 0.7, w * 0.85), p(l * 0.35, w)];
      const tri: Vec3[] = [];
      for (let i = 1; i < 5; i++) tri.push(edge[0]!, edge[i]!, edge[i + 1]!);
      m.facets("white", tri, [1, 0, 0]);
    };
    petal(0, 0, 90, 0.2, 0.046);
    petal(0, -0.01, 270, 0.17, 0.04);
    for (const s of SIDES) {
      petal(s * 0.045, 0.005, 90 - s * 13, 0.2, 0.029);
      petal(s * 0.06, 0, 90 - s * 40, 0.175, 0.024);
      petal(s * 0.07, 0, 90 - s * 62, 0.18, 0.018);
      petal(s * 0.04, -0.03, 90 - s * 101, 0.18, 0.042);
      latin(m, "white", s < 0 ? "R" : "N", t.X(X), c + 0.215, s * 0.08, 0.075);
      latin(m, "white", s < 0 ? "B" : "M", t.X(X), c - 0.275, s * 0.09, 0.075);
    }
  });
  m.scope("front grab irons", () => {
    // curved round the plate's upper edge on either side
    for (const s of SIDES) {
      const pts = [54, 38, 20, 2, -11].map((d): Vec3 => {
        const a = (d * Math.PI) / 180;
        return [x0 - 0.08, c + 0.9 * Math.sin(a), s * 0.9 * Math.cos(a)];
      });
      pipe(t, "iron", pts, 0.022);
      for (const p of [pts[1]!, pts[3]!]) pipe(t, "iron", [[p[0], p[1], p[2]], [x0, p[1], p[2]]], 0.02);
    }
  });
  m.scope("headlamp", () => {
    // the deep electric lamp on a shelf ahead of the smokebox's top
    const y = 4.09;
    t.box("black", 1.5, x0, 3.78, 3.81, -0.2, 0.2);
    for (const s of SIDES) m.slab("black", [at(t, 1.6, 3.78, s * 0.19), at(t, x0, 3.78, s * 0.19), at(t, x0, 3.69, s * 0.19), at(t, 1.7, 3.74, s * 0.19)], [0, 0, -s * 0.02]);
    const ring = (r: number) => ngon(16, r, Math.PI / 16, 0, y);
    m.sweep("smokebox", "x", ring(0.12), t.X(1.88), ring(0.23), t.X(1.72));
    m.sweep("smokebox", "x", ring(0.23), t.X(1.72), ring(0.25), t.X(1.47));
    m.sweep("iron", "x", ring(0.27), t.X(1.52), ring(0.27), t.X(1.45));
    roundFace(t, "lampHead", 1.445, y, 0, 0.2, 16);
    t.box("smokebox", 1.52, 1.8, 3.81, 3.9, -0.13, 0.13);
  });
}

/** The front plates, the beam and buffers, the coupler, the grid pilot. */
function frontEnd(t: Steam): void {
  const m = t.m;
  const half = HALF_RB - 0.03;
  m.scope("front plates", () => {
    // the plates across the engine: the upper slope the smokebox stands in, the tread, the lower slope, the strip
    for (let i = 0; i + 1 < FRONT.length; i++) {
      const [a, b] = [FRONT[i]!, FRONT[i + 1]!];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const d: Vec3 = [-(a[1] - b[1]) / l * 0.03, -(a[0] - b[0]) / l * 0.03, 0];
      m.slab("apron", [at(t, a[0], a[1], -half), at(t, b[0], b[1], -half), at(t, b[0], b[1], half), at(t, a[0], a[1], half)], d);
    }
    t.box("apron", 0.66, 0.7, BEAM.y1, 1.459, -half, half);
    t.box("black", 1.2, 1.9, 0.9, 1.7, -0.64, 0.64);
    // the folding steps on the upper slope
    for (const s of SIDES) {
      t.sideBox("iron", s, 1.88, 2.14, 2.07, 2.095, 0.84, 1.2);
      for (const z of [0.9, 1.1]) t.sideBox("iron", s, 1.98, 2.1, 1.92, 2.07, z, z + 0.05);
    }
  });
  m.scope("name board", () => {
    // on the lower slope, between the lamps: a yellow line round it, the name in yellow
    const [a, b] = [FRONT[2]!, FRONT[3]!];
    const l = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const u: Pt = [(a[0] - b[0]) / l, (a[1] - b[1]) / l];
    const on = (off: number) => (z: number, up: number): Vec3 => at(t, b[0] + u[0] * (0.09 + up) - u[1] * off, b[1] + u[1] * (0.09 + up) + u[0] * off, z);
    const normal: Vec3 = [u[1], u[0], 0];
    const board = (material: string, w: number, y0: number, y1: number, off: number) => {
      const p = on(off);
      m.slab(material, [p(-w, y0), p(w, y0), p(w, y1), p(-w, y1)], [-u[1] * 0.012, -u[0] * 0.012, 0]);
    };
    board("yellow", 0.85, -0.012, 0.382, 0.01);
    board("board", 0.83, 0, 0.37, 0.016);
    const [h, wide] = [0.21, 1.36];
    const width = ["a", "ssa", "tta", "bha", "ja", "ii"].reduce((w, c) => w + NAGARI[c]!.w * h * wide, 0);
    nagari(m, "yellow", ["a", "ssa", "tta", "bha", "ja", "ii"], width / 2, h, wide, (z, up) => on(0.021)(z, up + 0.08), normal);
  });
  m.scope("marker lamps", () => {
    for (const s of SIDES) {
      const z = s * 1.0, y = 1.56;
      t.cylX("iron", 0.62, 0.86, z, y, 0.115, 10);
      roundFace(t, "steel", 0.616, y, z, 0.1, 10);
      roundFace(t, "lampHead", 0.612, y, z, 0.068, 10);
      t.cylY("iron", 0.74, z, y + 0.09, y + 0.21, 0.05, 8);
    }
  });
  m.scope("buffer beam", () => {
    const { x, y0, y1 } = BEAM;
    t.box("beam", x, x + 0.1, y0, y1, -BEAM.half, BEAM.half);
    for (const s of SIDES) t.sideBox("beam", s, x, x + 0.1, y0 - 0.07, y0, 1.12, BEAM.half);
    latin(m, "yellow", WG_NUMBER, t.X(x - 0.006), 1.03, 0.55, 0.18, 0.4);
    nagari(m, "yellow", ["u"], -0.42, 0.17, 1, (z, up) => at(t, x - 0.006, 1.04 + up, z), [1, 0, 0]);
    nagari(m, "yellow", ["re"], -0.58, 0.17, 1, (z, up) => at(t, x - 0.006, 1.04 + up, z), [1, 0, 0]);
  });
  m.scope("buffers", () => {
    for (const s of SIDES) buffer(t, 1, 0, BEAM.x, s * BUFFER.z);
  });
  m.scope("coupler", () => {
    // the centre buffer coupler with the screw link hung on it, the vacuum hose beside
    t.box("iron", BEAM.x - 0.08, BEAM.x, 0.9, 1.32, -0.24, 0.3);
    t.box("iron", 0.3, BEAM.x - 0.08, 0.98, 1.22, -0.12, 0.12);
    t.box("iron", 0.12, 0.3, 0.92, 1.28, -0.2, 0.2);
    t.box("recess", 0.1, 0.121, 1.0, 1.19, -0.09, 0.03);
    t.box("iron", 0.05, 0.12, 0.95, 1.25, 0.03, 0.2);
    t.box("iron", 0.07, 0.12, 1.19, 1.27, -0.2, 0.03);
    for (const z of [-0.2, -0.09]) t.box("iron", 0.16, 0.2, 0.72, 0.94, z - 0.018, z + 0.018);
    t.cylZ("iron", 0.18, 0.72, -0.26, -0.03, 0.035, 6);
    t.box("iron", 0.15, 0.21, 0.42, 0.72, -0.17, -0.12);
    pipe(t, "iron", [[0.56, 0.94, 0.36], [0.44, 0.86, 0.34], [0.42, 0.6, 0.27], [0.5, 0.42, 0.26]], 0.045, 6);
  });
  m.scope("grid pilot", () => {
    // flat bars woven with upright straps between two side plates, raked back, open behind the coupler
    const X = (y: number) => 0.46 + (0.84 - y) * 0.24;
    const bar = (y: number, h: number, z0: number, z1: number, d = 0) => m.slab("iron", [at(t, X(y) + d, y, z0), at(t, X(y) + d, y, z1), at(t, X(y + h) + d, y + h, z1), at(t, X(y + h) + d, y + h, z0)], [-0.02, 0, 0]);
    for (const s of SIDES) {
      const [a, b] = s > 0 ? [0.42, 1.18] : [-1.18, -0.06];
      for (const y of [0.42, 0.53, 0.64, 0.75]) bar(y, 0.055, a, b);
      const n = s > 0 ? 3 : 5;
      for (let i = 0; i < n; i++) {
        const z = a + ((b - a) * (i + 0.6)) / n;
        bar(0.3, i % 2 ? 0.46 : 0.52, z - 0.032, z + 0.032, -0.021);
      }
      t.sideBox("iron", s, 0.4, 0.7, 0.28, 0.86, 1.18, 1.21);
      // the hangers from the beam
      for (const z of [0.5, 1.12]) t.sideBox("iron", s, BEAM.x - 0.03, BEAM.x + 0.004, 0.6, 1.0, z - 0.04, z + 0.04);
    }
    bar(0.27, 0.075, -1.2, 1.2, 0.004);
  });
  m.scope("front handrails", () => {
    // from the board over the plates down to the beam's ends
    for (const s of SIDES) pipe(t, "iron", [[2.62, RB, s * 1.38], [2.62, 3.04, s * 1.38], [2.5, 3.1, s * 1.38], [2.05, 3.08, s * 1.38], [0.68, 1.9, s * 1.4], [0.6, 1.7, s * 1.41], [0.6, 1.16, s * 1.42]], 0.026, 6);
  });
}

/** A buffer with its head at source x `head`, its foot on a beam's face, looking out at end e. */
function buffer(t: Steam, e: number, head: number, face: number, z: number): void {
  const at1 = (k: number) => face + (head - face) * k;
  t.box("iron", at1(0), at1(0.07), BUFFER.y - 0.2, BUFFER.y + 0.2, z - 0.17, z + 0.17);
  t.cylX("iron", at1(0.07), at1(0.62), z, BUFFER.y, 0.155, 12);
  t.cylX("steel", at1(0.62), at1(0.92), z, BUFFER.y, 0.1, 10);
  t.cylX("iron", at1(0.92), head, z, BUFFER.y, 0.225, 18);
  // the head's face scraped bright round a dark middle
  roundFace(t, "buffer", head - e * 0.003, BUFFER.y, z, 0.215, 18, e);
  roundFace(t, "iron", head - e * 0.006, BUFFER.y, z, 0.115, 12, e);
}

// ---------------------------------------------------------------------------
// Sides

function runningBoards(t: Steam): void {
  const m = t.m;
  m.scope("running board", () => {
    // beside the boiler, from the front plates to the cab
    for (const s of SIDES) t.sideBox("black", s, FRONT[0]![0], CAB.in + 0.02, RB - 0.04, RB, 0.6, HALF_RB - 0.035);
  });
  m.scope("board edge", () => {
    // the maroon edge follows the board, down the front plates to the beam and down under the cab
    const outer: Pt[] = [[0.62, 0.95], [0.62, 1.46], [1.1, 1.8], [1.95, 1.8], [2.38, RB + 0.012], [CAB.in - 0.02, RB + 0.012], [13.09, CAB.foot + 0.03], [CAB.end, CAB.foot + 0.03]];
    const inner: Pt[] = [[0.74, 0.95], [0.74, 1.4], [1.14, 1.67], [2.0, 1.67], [2.43, RB - EDGE], [CAB.in - 0.09, RB - EDGE], [13.02, CAB.foot - 0.09], [CAB.end, CAB.foot - 0.09]];
    for (const s of SIDES) ribbon(t, "maroon", s, outer, inner, HALF_RB - 0.035, HALF_RB);
  });
  m.scope("board brackets", () => {
    // the brackets and pipes that hang under the board over the wheels
    for (const s of SIDES) {
      for (const x of [7.4, 9.2, 10.95]) m.slab("black", [at(t, x, RB - 0.04, s * 0.7), at(t, x, RB - 0.04, s * 1.42), at(t, x, 1.95, s * 0.7)], [-0.03, 0, 0]);
      pipe(t, "pipe", [[12.55, 2.05, s * 1.36], [7.0, 2.05, s * 1.36]], 0.03);
      pipe(t, "iron", [[10.9, 1.97, s * 1.0], [6.0, 1.97, s * 1.0]], 0.05);
    }
  });
  m.scope("reversing gear", () => {
    // the reverser's shaft and the vacuum cylinder over the second driver
    for (const s of SIDES) {
      t.cylX("iron", 5.62, 6.2, s * 1.18, 1.83, 0.11, 10);
      pipe(t, "steel", [[5.5, 2.1, s * 1.25], [4.55, 1.62, s * 1.25]], 0.025, 5);
      t.sideBox("iron", s, 5.82, 5.98, 1.94, RB - 0.04, 1.1, 1.26);
    }
  });
}

/** Under the firebox: its sides behind the last driver, the ash pan with its hopper, the injectors and their pipes. */
function firebox(t: Steam): void {
  const m = t.m;
  m.scope("firebox", () => {
    t.section("paint", 11.05, CAB.in + 0.1, mirrored([[0.72, 1.5], [1.0, 1.75], [1.02, 2.9]]));
    // the ash pan, wider than the frames
    t.section("black", 11.1, 12.5, mirrored([[0.75, 0.96], [1.12, 1.06], [1.12, 1.53]]));
    t.section("black", 11.45, 12.2, mirrored([[0.42, 0.42], [0.62, 0.62], [0.75, 0.96]]));
  });
  m.scope("injector pipes", () => {
    for (const s of SIDES) {
      pipe(t, "pipe", [[11.35, RB - 0.1, s * 1.28], [11.9, 2.0, s * 1.28], [12.35, 1.44, s * 1.3], [13.2, 1.44, s * 1.3], [13.85, 1.08, s * 1.3], [14.1, 0.62, s * 1.26]], 0.045, 6);
      t.cylX("iron", 14.05, 14.55, s * 1.22, 0.95, 0.08, 8);
      pipe(t, "pipe", [[14.45, 0.95, s * 1.22], [14.45, 1.45, s * 1.22], [14.1, 1.55, s * 1.22]], 0.035);
    }
  });
}

/** The cylinder and its piston valve in one tall casing, the covers, the guides; drawn with the engine unit. */
function cylinderBlock(m: MeshBuilder, xc: number, s: number): void {
  const X = (x: number) => xc - x;
  const sec: Pt[] = [];
  const arc = (z: number, y: number, r: number, a0: number, a1: number, n: number) => {
    for (let i = 0; i <= n; i++) {
      const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
      sec.push([s * (z + r * Math.cos(a)), y + r * Math.sin(a)]);
    }
  };
  arc(CYL.z, CYL.y, CYL.r, -175, 0, 9);
  arc(VALVE.z, VALVE.y, VALVE.r + 0.05, 0, 165, 7);
  m.sweep("maroon", "x", sec, X(CYL.x1), sec, X(CYL.x0));
  const ring = (z: number, y: number, r: number, n: number) => ngon(n, r, Math.PI / n, s * z, y);
  const disc = (material: string, z: number, y: number, r: number, a: number, b: number, n = 18, r2 = r) => m.sweep(material, "x", ring(z, y, r, n), X(a), ring(z, y, r2, n), X(b));
  // the cylinder's flange and its cover: a rim of bolts, six ribs from a boss
  disc("cover", CYL.z, CYL.y, 0.4, CYL.x0 + 0.02, CYL.x0 - 0.05);
  disc("iron", CYL.z, CYL.y, 0.3, CYL.x0 - 0.04, CYL.x0 - 0.06);
  disc("cover", CYL.z, CYL.y, 0.1, CYL.x0 - 0.05, CYL.x0 - 0.13, 10);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.2;
    m.rod("cover", [X(CYL.x0 - 0.07), CYL.y + 0.08 * Math.sin(a), s * CYL.z + 0.08 * Math.cos(a)], [X(CYL.x0 - 0.06), CYL.y + 0.31 * Math.sin(a), s * CYL.z + 0.31 * Math.cos(a)], 0.024, 4);
  }
  const bolts = (z: number, y: number, r: number, n: number, x: number) => {
    for (let k = 0; k < n; k++) {
      const a = ((k + 0.5) / n) * Math.PI * 2;
      const [cz, cy] = [s * z + r * Math.cos(a), y + r * Math.sin(a)];
      m.facets("bolt", [[0.02, 0], [0, 0.02], [-0.02, 0], [0.02, 0], [-0.02, 0], [0, -0.02]].map(([dz, dy]): Vec3 => [X(x), cy + dy!, cz + dz!]), [1, 0, 0]);
    }
  };
  bolts(CYL.z, CYL.y, 0.35, 16, CYL.x0 - 0.055);
  // the valve's chest standing out of the casing at both ends, its front cover bright
  disc("cover", VALVE.z, VALVE.y, VALVE.r, CYL.x0 + 0.02, VALVE.x0);
  disc("silver", VALVE.z, VALVE.y, VALVE.r - 0.015, VALVE.x0, VALVE.x0 - 0.035);
  bolts(VALVE.z, VALVE.y, 0.205, 10, VALVE.x0 - 0.04);
  disc("cover", VALVE.z, VALVE.y, 0.07, VALVE.x0 - 0.03, 2.08, 8);
  disc("cover", VALVE.z, VALVE.y, VALVE.r - 0.03, CYL.x1 - 0.02, VALVE.x1);
  // the tapered guide of the valve spindle, reaching back to the combination lever
  disc("steel", VALVE.z - 0.04, VALVE.y, 0.2, VALVE.x1, 4.13, 10, 0.085);
  // the cylinder's rear cover and the gland of its piston rod
  disc("cover", CYL.z, CYL.y, 0.37, CYL.x1 - 0.02, CYL.x1 + 0.06);
  disc("steel", CYL.z, CYL.y, 0.1, CYL.x1 + 0.06, 4.06, 10, 0.075);
  // the steam pipe down from the board, bolted to a flange, a relief valve either side of it
  m.prism("maroon", ngon(12, 0.2, 0, X(3.13), s * 1.1), 1.6, 1.9, true);
  m.prism("iron", ngon(12, 0.26, 0, X(3.13), s * 1.1), 1.9, 1.97, true);
  m.prism("iron", ngon(12, 0.17, 0, X(3.13), s * 1.1), 1.97, RB - 0.045, true);
  for (const x of [2.76, 3.5]) {
    m.prism("cover", ngon(8, 0.055, 0, X(x), s * 1.17), 1.72, 1.86, true);
    m.prism("cover", ngon(8, 0.08, 0, X(x), s * 1.17), 1.86, 1.91, true);
  }
  for (const x of COUPLED) tyreBack(m, X(x), { x, d: DRIVER_D, spokes: 16 }, s);
  // the drain pipes under it
  const b = (material: string, a: number, c: number, y0: number, y1: number, z0: number, z1: number) => {
    const [p, q] = [Math.min(X(a), X(c)), Math.max(X(a), X(c))];
    m.slab(material, [[p, y0, s * z1], [q, y0, s * z1], [q, y1, s * z1], [p, y1, s * z1]], [0, 0, -s * (z1 - z0)]);
  };
  b("cover", 2.72, 3.75, 0.3, 0.335, 1.12, 1.16);
  // the slide bars over and under the crosshead, from the cylinder's cover to the bracket
  for (const [y0, y1] of [[0.905, 0.985], [0.615, 0.695]] as const) b("rod", CYL.x1 + 0.05, BRACKET - 0.04, y0, y1, 0.98, 1.18);
  // the motion bracket: a cast plate across the engine, open for the valve gear above and the rods below
  const p = (y0: number, y1: number, z0: number, z1: number) => b("frame", BRACKET - 0.04, BRACKET + 0.05, y0, y1, z0, z1);
  p(1.78, 1.98, 0.6, 1.46);
  p(0.5, 1.78, 1.32, 1.46);
  p(1.16, 1.3, 0.965, 1.32);
  p(0.42, 0.5, 0.965, 1.42);
  p(1.3, 1.78, 0.965, 1.02);
  // the girder that carries the expansion link, from the bracket past the second driver
  m.slab("rod", ([[BRACKET + 0.05, 1.36], [6.55, 1.36], [7.22, 1.52], [7.22, 1.62], [BRACKET + 0.05, 1.62]] as Pt[]).map((q): Vec3 => [X(q[0]), q[1], s * 1.3]), [0, 0, -s * 0.06]);
  b("frame", 7.12, 7.22, 1.62, 1.92, 0.62, 1.3);
}

/** Springs, hangers and brake gear between the frames, seen between the drivers; turning with the engine unit's frame. */
function underGear(t: Steam): void {
  const m = t.m;
  // the bar frames and all that fills the space between them, one body
  m.scope("frames", () => t.box("frame", 0.82, 13.05, 0.38, 1.5, -0.6, 0.6));
  m.scope("springs and brakes", () => {
    for (const s of SIDES) {
      COUPLED.forEach((x, i) => {
        // the leaf spring over the axle box, behind the wheel's top
        t.sideBox("iron", s, x - 0.5, x + 0.5, 1.6, 1.67, 0.5, 0.62);
        t.sideBox("iron", s, x - 0.3, x + 0.3, 1.67, 1.73, 0.5, 0.62);
        t.sideBox("iron", s, x - 0.09, x + 0.09, 1.5, 1.78, 0.49, 0.63);
        // the brake hanger and block ahead of each wheel
        const bx = x + (i === 3 ? 0.9 : 0.9);
        t.sideBox("iron", s, bx - 0.035, bx + 0.035, 0.42, 1.5, 0.66, 0.74);
        t.sideBox("cover", s, bx - 0.1, bx - 0.01, 0.55, 0.95, 0.68, 0.81);
      });
    }
  });
}

/** The engine's own truck frames: the pony truck's inside frame, the trailing truck's outside one with its long arm. */
function engineTruck(t: Steam, b: { x0: number; x1: number; y: number }): void {
  for (const s of SIDES) tyreBack(t.m, t.X(b.x0 < 5 ? LEAD : TRAIL), { x: 0, d: CARRY_D, spokes: 0 }, s);
  if (b.x0 < 5) {
    for (const s of SIDES) t.sideBox("frame", s, LEAD - 0.42, LEAD + 0.5, 0.42, 0.62, 0.5, 0.62);
    t.box("frame", LEAD + 0.3, LEAD + 0.5, 0.42, 0.62, -0.5, 0.5);
    return;
  }
  const x = TRAIL;
  for (const s of SIDES) {
    // the axle box between its guides, the spring's buckle on it, the beam over both
    t.sideBox("cover", s, x - 0.17, x + 0.17, 0.34, 0.67, 0.9, 1.16);
    t.sideBox("iron", s, x - 0.12, x + 0.12, 0.4, 0.62, 1.16, 1.19);
    for (const d of [-0.25, 0.19]) t.sideBox("iron", s, x + d, x + d + 0.06, 0.3, 0.76, 0.92, 1.14);
    t.sideBox("iron", s, x - 0.32, x + 0.28, 0.68, 0.78, 0.94, 1.12);
    t.sideBox("iron", s, x - 0.15, x + 0.15, 0.78, 0.94, 0.94, 1.12);
    ribbon(t, "cover", s, [[x + 0.62, 1.1], [x + 0.2, 1.13], [x - 0.68, 1.06]], [[x + 0.62, 0.96], [x + 0.2, 0.94], [x - 0.68, 0.93]], 0.96, 1.1);
    // the frame: from behind the box forward to its pivot under the ash pan
    ribbon(t, "cover", s, [[x + 0.46, 0.44], [x + 0.18, 0.34], [x - 0.18, 0.34], [x - 0.62, 0.52], [x - 1.6, 0.42]], [[x + 0.46, 0.34], [x + 0.18, 0.28], [x - 0.18, 0.28], [x - 0.62, 0.36], [x - 1.6, 0.27]], 0.96, 1.1);
    t.sideBox("iron", s, x - 0.72, x - 0.6, 0.36, 0.93, 0.98, 1.08);
  }
  t.box("frame", x - 1.72, x - 1.52, 0.3, 0.5, -1.08, 1.08);
}

// ---------------------------------------------------------------------------
// Cab

/** The cab roof's right half at the eaves' plane: a shallow peak over sloping sides. */
const ROOF: Pt[] = [[CAB.half + 0.03, CAB.eave], [1.02, 3.82], [0.5, 4.0], [0, 4.06]];

function cab(t: Steam): void {
  const m = t.m;
  const H = CAB.half;
  m.scope("cab", () => {
    for (const s of SIDES) {
      const side = (material: string, pts: Pt[], z = H, d = 0.04) => m.slab(material, pts.map((p): Vec3 => at(t, p[0], p[1], s * z)), [0, 0, -s * d]);
      // the side sheet up to the sill, its front corner cut along the board's slope
      side("paint", [[CAB.in, RB], [13.08, CAB.foot], [CAB.end, CAB.foot], [CAB.end, 2.53], [12.96, 2.53]]);
      // the posts and the rail under the eaves round the open side
      side("paint", [[12.96, 2.53], [13.36, 2.53], [13.36, 3.36], [CAB.out, 3.36], [CAB.out, 2.75]]);
      side("paint", [[CAB.out, 3.36], [CAB.end, 3.36], [CAB.end, CAB.eave], [CAB.out, CAB.eave]]);
      side("paint", [[14.64, 2.53], [CAB.end, 2.53], [CAB.end, 3.36], [14.64, 3.36]]);
      side("steel", [[13.3, 2.5], [14.68, 2.5], [14.68, 2.535], [13.3, 2.535]], H + 0.025, 0.02);
      // the louvred shutter over the opening's rear half
      side("iron", [[13.98, 2.535], [14.64, 2.535], [14.64, 3.36], [13.98, 3.36]], H - 0.01, 0.015);
      for (let i = 0; i < 7; i++) t.sideBox("paint", s, 14.03, 14.6, 2.6 + i * 0.105, 2.65 + i * 0.105, H - 0.01, H + 0.006);
      // the oblique front from the side sheet in to the firebox
      const o = (x: number, y: number, z: number): Vec3 => at(t, x, y, s * z);
      const n: Vec3 = [1, 0, s * 0.9];
      const tri = (material: string, a: Vec3, b: Vec3, c: Vec3) => { m.facets(material, [a, b, c], n); m.facets(material, [a, b, c], [-n[0], 0, -n[2]]); };
      const inner = 0.98;
      tri("paint", o(CAB.in, RB, H), o(12.96, 2.53, H), o(CAB.in, RB, inner));
      tri("paint", o(12.96, 2.53, H), o(CAB.out, 2.75, H), o(CAB.in, RB, inner));
      tri("paint", o(CAB.out, 2.75, H), o(CAB.out, CAB.eave, H), o(CAB.in, RB, inner));
      tri("paint", o(CAB.out, CAB.eave, H), o(CAB.in, 3.84, inner), o(CAB.in, RB, inner));
      // its tall window in a frame, a pillar across it
      const w = (k: number, y: number, off: number): Vec3 => {
        const [a, b] = [o(CAB.out, y, H), o(CAB.in, y, inner)];
        const l = Math.hypot(CAB.out - CAB.in, H - inner);
        return [a[0] + (b[0] - a[0]) * k + (off * (H - inner)) / l, y, a[2] + (b[2] - a[2]) * k + (s * off * (CAB.out - CAB.in)) / l];
      };
      const pane = (material: string, k0: number, k1: number, y0: number, y1: number, off: number) => m.facets(material, [w(k0, y0, off), w(k1, y0, off), w(k1, y1, off), w(k0, y0, off), w(k1, y1, off), w(k0, y1, off)], n);
      pane("iron", 0.07, 0.95, 2.79, 3.48, 0.008);
      pane("glass", 0.13, 0.89, 2.84, 3.43, 0.014);
      pane("iron", 0.48, 0.55, 2.84, 3.43, 0.02);
    }
    // the front over the boiler, the dark inside seen through the open sides and back
    m.slab("paint", ([[-0.98, 2.6], [0.98, 2.6], [0.98, 3.84], [0.5, 4.0], [0, 4.05], [-0.5, 4.0], [-0.98, 3.84]] as Pt[]).map((p): Vec3 => at(t, CAB.in, p[1], p[0])), [-0.04, 0, 0]);
    t.box("recess", 12.95, 13.25, 1.7, 3.6, -0.97, 0.97);
    t.box("recess", 13.25, CAB.end - 0.02, 1.62, 1.72, -(H - 0.045), H - 0.045);
    // the seat boxes and the backhead's pipes, dim behind the openings
    for (const s of SIDES) t.sideBox("seam", s, 13.7, 14.3, 1.72, 2.5, 0.95, 1.4);
    t.box("iron", 13.25, 13.32, 2.2, 3.3, -0.6, 0.6);
  });
  m.scope("cab roof", () => {
    // over the oblique front its edge runs back from the crown to the eaves
    const under = 0.05;
    const front = (z: number) => CAB.in - 0.1 + ((CAB.out - CAB.in) * Math.max(0, z - 0.98)) / (H - 0.98);
    for (const s of SIDES) for (let i = 0; i + 1 < ROOF.length; i++) {
      const [a, b] = [ROOF[i]!, ROOF[i + 1]!];
      const p = (q: Pt, x: number, d = 0): Vec3 => at(t, x, q[1] - d, s * q[0]);
      const [f0, f1] = [front(a[0]), front(b[0])];
      const e = CAB.end + 0.12;
      const quad = (q0: Vec3, q1: Vec3, q2: Vec3, q3: Vec3, n: Vec3) => m.facets("roof", [q0, q1, q2, q0, q2, q3], n);
      quad(p(a, f0), p(b, f1), p(b, e), p(a, e), [0, 1, s * 0.3]);
      quad(p(a, f0, under), p(b, f1, under), p(b, e, under), p(a, e, under), [0, -1, -s * 0.3]);
      quad(p(a, f0), p(b, f1), p(b, f1, under), p(a, f0, under), [1, 0, s * 0.3]);
      quad(p(a, e), p(b, e), p(b, e, under), p(a, e, under), [-1, 0, 0]);
      if (i === 0) quad(p(a, f0), p(a, e), p(a, e, under), p(a, f0, under), [0, 0, s]);
    }
    t.box("roof", 13.15, 14.45, 4.02, 4.11, -0.4, 0.4);
  });
  m.scope("cab number", () => {
    // the brass plate under the opening (as on 8082), black figures
    for (const s of SIDES) t.sidePlate(s, 13.95, 2.1, WG_NUMBER, H + 0.004, 0.15);
  });
  m.scope("cab handrails", () => {
    for (const s of SIDES) t.sideBox("steel", s, CAB.end + 0.015, CAB.end + 0.05, 1.65, 3.3, H + 0.005, H + 0.04);
  });
  m.scope("cab steps and drawbar", () => {
    t.box("frame", 13.0, 14.75, 1.0, 1.55, -0.58, 0.58);
    t.box("black", 13.95, 14.95, 1.5, 1.6, -1.45, 1.45);
    t.box("iron", 14.72, END, 0.9, 1.05, -0.2, 0.2);
    for (const s of SIDES) {
      for (const x of [14.2, 14.72]) t.sideBox("iron", s, x - 0.03, x + 0.03, 0.4, 1.5, 1.38, 1.43);
      for (const y of [0.42, 0.78, 1.14]) t.sideBox("iron", s, 14.17, 14.75, y - 0.03, y, 1.2, 1.46);
    }
  });
}

function engine(): LocoSpec {
  return {
    title: "IR WG",
    palette: PALETTE,
    heads: [0, END],
    beams: { front: false, rear: false },
    bogies: [
      { x0: LEAD - 0.6, x1: LEAD + 0.6, y: 0.5, own: true },
      { x0: TRAIL - 0.7, x1: TRAIL + 0.65, y: 0.6, own: true },
    ],
    drawOnTruckFrame: engineTruck,
    gear: {
      wheels: [
        // both trucks' wheels are discs
        { x: LEAD, d: CARRY_D, spokes: 0 },
        ...COUPLED.map((x) => ({ x, d: DRIVER_D, spokes: 16 })),
        { x: TRAIL, d: CARRY_D, spokes: 0 },
      ],
      // cylinders 21 7/8 by 28 in; the kit's cylinder ends 0.48 m behind the real one, so that the crosshead runs
      // where the works photograph has it (4.41 to 5.13 m); cylinderBlock draws the casing at its own place
      engines: [{
        coupled: [1, 2, 3, 4], main: 3, cylinder: { x0: CYL.x0, x1: 4.114, y: CYL.y, r: CYL.r }, crank: 0.356, phase: -2.08, valveGear: true,
        trunnion: { x: 6.4, y: 1.47, foot: 0.55 }, valve: { x: 4.37, y: VALVE.y },
      }],
      cylinderZ: CYL.z, reference: 3, wheelMaterial: "wheel",
      ownCylinders: true, ownGuides: true, outerFacesOnly: true,
      cylinderDressing: () => {},
      rodHalf: { coupling: 0.07, main: [0.075, 0.1] },
    },
  };
}

/** The engine with its body parts; the cylinders are drawn into the kit's cylinder scope, on the engine unit. */
function engineSpec(): LocoSpec {
  const spec = engine();
  const xc = (spec.heads[0] + spec.heads[1]) / 2;
  spec.gear.cylinderDressing = (m, s) => cylinderBlock(m, xc, s);
  spec.extras = (t) => {
    boiler(t);
    smokeboxFront(t);
    frontEnd(t);
    runningBoards(t);
    firebox(t);
    underGear(t);
    cab(t);
  };
  return spec;
}

// ---------------------------------------------------------------------------
// The bogie tender: 8.8 m, 22.8 m3 of water and 18 t of coal

const T_END = 8.8;
const T_AXLES = [1.22, 3.2, 5.6, 7.6];
const T_D = 0.914;
const TANK = { x0: 0.36, x1: 8.09, foot: 1.31, top: 3.48, half: 1.58 };
/** The tank's lower back: from its rear end to the slope, and its height. */
const STEP = { x0: 6.75, x1: 7.36, y: 3.17 };
/** The crew's cowl at the front, level with the cab roof, its top sloping down behind to the tank. */
const COWL = { x0: 0.36, x1: 1.43, slope: 2.8, top: 4.02, half: 1.46 };

/** The tank side's outline: level, the slope down at the back, the lower rear. */
const TANK_SIDE: Pt[] = [[TANK.x0, TANK.foot], [TANK.x1, TANK.foot], [TANK.x1, STEP.y], [STEP.x1, STEP.y], [STEP.x0, TANK.top], [TANK.x0, TANK.top]];

function tenderBody(t: Steam): void {
  const m = t.m;
  const across = (material: string, pts: Pt[], half: number) => {
    const ring = pts.map(([x, y]): Pt => [t.X(x), y]);
    m.sweep(material, "z", ring, -half, ring, half);
  };
  m.scope("tank", () => {
    across("tank", [TANK_SIDE[0]!, [STEP.x0, TANK.foot], [STEP.x0, TANK.top], TANK_SIDE[5]!], TANK.half);
    across("tank", [[STEP.x0, TANK.foot], TANK_SIDE[1]!, TANK_SIDE[2]!, TANK_SIDE[3]!, [STEP.x0, TANK.top]], TANK.half);
    // the coping round the top
    for (const s of SIDES) ribbon(t, "black", s, [[TANK.x0 - 0.005, TANK.top + 0.02], [STEP.x0, TANK.top + 0.02], [STEP.x1, STEP.y + 0.02], [TANK.x1 + 0.012, STEP.y + 0.02]], [[TANK.x0 - 0.005, TANK.top - 0.05], [STEP.x0 - 0.02, TANK.top - 0.05], [STEP.x1 - 0.03, STEP.y - 0.05], [TANK.x1 + 0.012, STEP.y - 0.05]], TANK.half - 0.05, TANK.half + 0.014);
  });
  m.scope("tank seams", () => {
    // the riveted joints: upright ones a metre apart over and under the two long ones
    for (const s of SIDES) {
      const line = (x0: number, x1: number, y0: number, y1: number, material = "seam") => t.sideBox(material, s, x0, x1, y0, y1, TANK.half - 0.01, TANK.half + 0.005);
      for (let i = 0; i < 7; i++) line(2.02 + i * 0.83 - 0.014, 2.02 + i * 0.83 + 0.014, 2.52, i > 5 ? 3.1 : TANK.top - 0.05);
      for (let i = 0; i < 7; i++) line(2.42 + i * 0.83 - 0.014, 2.42 + i * 0.83 + 0.014, 1.42, 2.44);
      line(1.6, TANK.x1 - 0.12, 1.76, 1.785);
      // the strap under the cab's opening carried back along the tank, the foot angle
      line(TANK.x0 + 0.01, TANK.x1 - 0.1, 2.44, 2.52, "black");
      line(TANK.x0 + 0.01, TANK.x1 - 0.01, TANK.foot + 0.005, TANK.foot + 0.07, "black");
    }
  });
  m.scope("louvres", () => {
    // the vents in the tank's front corners, beside the cab's opening
    for (const s of SIDES) {
      t.sideBox("black", s, 0.44, 1.12, 2.56, 3.42, TANK.half - 0.004, TANK.half + 0.014);
      for (const x of [0.5, 0.82]) for (let i = 0; i < 8; i++) t.sideBox("hoop", s, x, x + 0.25, 2.62 + i * 0.095, 2.655 + i * 0.095, TANK.half + 0.014, TANK.half + 0.03);
    }
  });
  m.scope("cowl", () => {
    // the plated shelter over the front, its roof falling back to the coal
    const h = COWL.half;
    t.section("tank", COWL.x0, COWL.x1, mirrored([[h, TANK.top - 0.03], [h, 3.52], [1.02, 3.8], [0.5, 3.96], [0, COWL.top]]));
    // the slope behind it, the same section shrinking to nothing at the tank's top
    const top: Pt[] = [[h, 3.52], [1.02, 3.8], [0.5, 3.96], [0, COWL.top], [-0.5, 3.96], [-1.02, 3.8], [-h, 3.52]];
    const low: Pt[] = top.map((p): Pt => [p[0], TANK.top + (p[1] - TANK.top) * 0.03]);
    const ring = (list: Pt[]): Pt[] => [[h, TANK.top - 0.03], ...list, [-h, TANK.top - 0.03]];
    m.sweep("tank", "x", ring(low), t.X(COWL.slope), ring(top), t.X(COWL.x1));
    t.endPanel("recess", 1, COWL.x0, -1.25, 1.25, 1.75, 3.62);
  });
  m.scope("coal", () => {
    // an uneven heap between the cowl's slope and the pusher
    const nx = 11, nz = 6, half = TANK.half - 0.16, x0 = 2.3, x1 = 6.0;
    const p = (i: number, k: number): Vec3 => {
      const u = (k / nz) * 2 - 1;
      const edge = k === 0 || k === nz;
      const lump = 0.05 * Math.sin(i * 2.7 + k * 4.1) + 0.04 * Math.sin(i * 5.3 - k * 1.9);
      return at(t, x0 + ((x1 - x0) * i) / nx, TANK.top - 0.02 + (edge ? 0 : 0.31 * (1 - u * u * 0.75) + lump), u * half);
    };
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) m.facets("coal", [p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k), p(i + 1, k + 1), p(i, k + 1)], [0, 1, 0]);
    for (const [i, n] of [[0, 1], [nx, -1]] as const) for (let k = 0; k < nz; k++) {
      const [a, b] = [p(i, k), p(i, k + 1)];
      const low = (q: Vec3): Vec3 => [q[0], TANK.top - 0.03, q[2]];
      m.facets("coal", [a, b, low(b), a, low(b), low(a)], [n, 0, 0]);
    }
  });
  m.scope("coal pusher", () => across("black", [[5.75, TANK.top - 0.02], [6.7, TANK.top - 0.02], [6.36, 3.84], [6.24, 3.84]], 0.9));
  m.scope("frames", () => t.box("frame", 0.3, 8.27, 0.45, 1.1, -0.58, 0.58));
  m.scope("sole bars", () => {
    // channels with a bright lower lip, the cross members between them
    for (const s of SIDES) {
      t.sideBox("black", s, 0.02, 8.36, 1.07, TANK.foot + 0.02, 1.36, 1.44);
      t.sideBox("iron", s, 0.02, 8.36, 1.04, 1.07, 1.36, 1.5);
    }
    t.box("black", 0.1, 8.3, 1.09, TANK.foot + 0.01, -1.36, 1.36);
    t.box("iron", 3.95, 4.85, 0.6, 1.09, -0.8, 0.8);
    t.cylX("iron", 3.95, 4.95, 1.05, 0.86, 0.18, 10);
    t.cylX("iron", 3.95, 4.95, -1.05, 0.86, 0.18, 10);
  });
  m.scope("water filler", () => {
    t.cylY("black", 7.72, 0, STEP.y, STEP.y + 0.13, 0.27, 12);
    t.box("black", 7.4, 8.0, STEP.y + 0.13, STEP.y + 0.155, -0.04, 0.04);
  });
}

function tenderEnds(t: Steam): void {
  const m = t.m;
  m.scope("drawbar", () => t.box("iron", 0, 0.5, 0.9, 1.05, -0.2, 0.2));
  m.scope("front steps", () => {
    for (const s of SIDES) {
      m.slab("iron", ([[0.06, 1.04], [0.52, 1.04], [0.44, 0.5], [0.6, 0.36], [0, 0.36], [0.12, 0.5]] as Pt[]).slice(0, 3).concat([[0.14, 0.5]]).map((p): Vec3 => at(t, p[0], p[1], s * 1.42)), [0, 0, -s * 0.04]);
      for (const y of [0.4, 0.74]) t.sideBox("iron", s, 0.04, 0.56, y - 0.03, y, 1.2, 1.46);
      t.sideBox("steel", s, 0.28, 0.315, 1.4, 3.3, 1.585, 1.618);
    }
  });
  m.scope("rear beam", () => {
    t.box("beam", 8.28, 8.38, 0.86, 1.337, -1.4, 1.4);
    for (const s of SIDES) {
      buffer(t, -1, T_END, 8.38, s * BUFFER.z);
      // the steps at the corners
      for (const z of [1.02, 1.36]) t.sideBox("iron", s, 8.3, 8.36, 0.34, 0.86, z - 0.025, z + 0.025);
      for (const y of [0.36, 0.62]) t.sideBox("iron", s, 8.2, 8.46, y - 0.03, y, 0.98, 1.4);
    }
  });
  m.scope("rear coupler", () => {
    t.box("iron", 8.38, 8.44, 0.9, 1.3, -0.24, 0.24);
    t.box("iron", 8.44, 8.6, 0.98, 1.2, -0.12, 0.12);
    t.box("iron", 8.6, 8.74, 0.92, 1.28, -0.2, 0.2);
    pipe(t, "iron", [[8.42, 0.92, 0.4], [8.54, 0.84, 0.38], [8.56, 0.5, 0.32]], 0.045, 6);
  });
  m.scope("tank rear", () => {
    // seams, the ladder on the engine's left, the lamp brackets, the number
    const R = TANK.x1;
    for (const z of [-0.8, 0.8]) t.box("seam", R - 0.01, R + 0.005, TANK.foot + 0.05, STEP.y - 0.05, z - 0.014, z + 0.014);
    t.box("seam", R - 0.01, R + 0.0055, 2.2, 2.225, -1.5, 1.5);
    for (const z of [-1.25, -0.93]) t.box("steel", R + 0.05, R + 0.08, 1.36, STEP.y + 0.3, z - 0.02, z + 0.02);
    for (let i = 0; i < 6; i++) t.box("steel", R + 0.052, R + 0.078, 1.5 + i * 0.32, 1.53 + i * 0.32, -1.25, -0.93);
    for (const y of [1.45, 3.0]) for (const z of [-1.25, -0.93]) t.box("steel", R, R + 0.05, y - 0.02, y + 0.02, z - 0.015, z + 0.015);
    latin2(m, t, WG_NUMBER, R + 0.008, 2.45, 0.26);
    t.cylX("black", R, R + 0.22, 0, 3.02, 0.15, 12);
    roundFace(t, "lampHead", R + 0.224, 3.02, 0, 0.12, 12, -1);
    for (const s of SIDES) {
      t.cylX("black", R, R + 0.14, s * 1.2, 1.62, 0.08, 8);
      roundFace(t, "steel", R + 0.144, 1.62, s * 1.2, 0.06, 8, -1);
    }
  });
}

/** The number in white on the tank's rear, read from behind. */
function latin2(m: MeshBuilder, t: Steam, text: string, x: number, y: number, h: number): void {
  const w = h * 0.6, gap = h * 0.22;
  m.facets("white", strokeText(text, -strokeWidth(text, w, gap) / 2, y, h, w, gap, false).map(([u, v]): Vec3 => [t.X(x), v, u]), [-1, 0, 0]);
}

/** The tender's cast bogie: axle boxes in their guides, the equalizer arched over them and dipping between, its spring links. */
function tenderTruck(t: Steam, b: { x0: number; x1: number; y: number }): void {
  const [a, c] = T_AXLES.filter((x) => x > b.x0 && x < b.x1) as [number, number];
  const mid = (a + c) / 2;
  const outer: Pt[] = [[a - 0.08, 0.7], [a + 0.06, 0.83], [a + 0.24, 0.88], [a + 0.42, 0.85], [a + 0.55, 0.75], [a + 0.68, 0.655], [mid, 0.645]];
  const inner: Pt[] = [[a - 0.05, 0.66], [a + 0.08, 0.73], [a + 0.24, 0.745], [a + 0.34, 0.69], [a + 0.44, 0.54], [a + 0.6, 0.43], [mid, 0.42]];
  const flip = (l: Pt[]): Pt[] => [...l].reverse().map((p): Pt => [2 * mid - p[0], p[1]]);
  for (const s of SIDES) {
    ribbon(t, "cover", s, outer, inner, 1.0, 1.14);
    ribbon(t, "cover", s, flip(outer), flip(inner), 1.0, 1.14);
    for (const x of [a, c]) {
      t.sideBox("cover", s, x - 0.12, x + 0.12, 0.33, 0.68, 0.9, 1.16);
      t.sideBox("steel", s, x - 0.08, x + 0.08, 0.38, 0.58, 1.16, 1.18);
      for (const d of [-0.22, 0.15]) t.sideBox("iron", s, x + d, x + d + 0.07, 0.28, 0.8, 0.92, 1.08);
    }
    // the links over the equalizer, the spring plank under it, the brake blocks
    for (const d of [-0.25, 0.25]) t.sideBox("steel", s, mid + d - 0.03, mid + d + 0.03, 0.4, 0.86, 1.14, 1.165);
    t.sideBox("iron", s, mid - 0.42, mid + 0.42, 0.7, 0.8, 0.98, 1.1);
    for (const d of [-0.53, 0.53]) t.sideBox("iron", s, mid + d - 0.1, mid + d + 0.1, 0.27, 0.37, 0.8, 1.06);
  }
  t.box("frame", mid - 0.24, mid + 0.24, 0.5, 1.02, -0.98, 0.98);
}

function tender(): LocoSpec {
  return {
    title: "IR WG tender",
    palette: PALETTE,
    heads: [0, T_END],
    beams: { front: false, rear: false },
    bogies: [{ x0: T_AXLES[0]! - 0.5, x1: T_AXLES[1]! + 0.5, y: 0.58, own: true }, { x0: T_AXLES[2]! - 0.5, x1: T_AXLES[3]! + 0.5, y: 0.58, own: true }],
    drawOnTruckFrame: tenderTruck,
    gear: { wheels: T_AXLES.map((x) => ({ x, d: T_D, spokes: 0 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel" },
    extras: (t) => {
      tenderBody(t);
      tenderEnds(t);
    },
  };
}

/** The WG's engine or tender spec, by the `unit` parameter's value. */
export function wgSpec(unit: string): LocoSpec {
  return unit === "tender" ? tender() : engineSpec();
}

/** The distant model: the kit's adapter over a plain boiler, board and cab, with the silver front, the lamp and the pilot added. */
export function wgLod(unit: string): MeshBuilder {
  if (unit === "tender") {
    const spec = tender();
    return steamLocoLod({
      ...spec,
      coal: { x0: COWL.slope + 0.05, x1: 5.75, y: TANK.top - 0.05, half: TANK.half - 0.22, rise: 0.3 },
      frame: { x0: 0.3, x1: 8.28, top: 1.1 },
      beams: { front: false, y0: 0.8, y1: BEAM.y1, length: [0.36, 0.42], half: BEAM.half },
      prisms: [
        { name: "tank", x0: TANK.x0, x1: TANK.x1, half: [[TANK.half, TANK.foot], [TANK.half, STEP.y]], mat: "tank" },
        { name: "tank top", x0: TANK.x0, x1: STEP.x0 + 0.3, half: [[TANK.half - 0.004, STEP.y], [TANK.half - 0.004, TANK.top]], mat: "tank" },
        { name: "cowl", x0: COWL.x0, x1: 1.95, half: [[COWL.half, TANK.top - 0.03], [COWL.half, 3.55], [0.3, COWL.top]], mat: "tank" },
      ],
    });
  }
  const full = engineSpec();
  const spec: LocoSpec = {
    ...full,
    frame: { x0: 0.8, x1: 13.2, top: 1.5 },
    beams: { rear: false, y0: 0.82, y1: BEAM.y1, length: [BEAM.x, 0], half: BEAM.half },
    boiler: { x0: SB.x0, x1: CAB.in, y: 2.98, r: 1.03, smokebox: SB.x1 - SB.x0 },
    chimney: { x: 3.17, top: 4.38, r: 0.29 },
    domes: [{ x: 7.38, top: 4.3, r: 0.5, len: 2.3 }],
    runningBoard: { profile: [[0.7, 1.46], [1.9, 1.78], [2.39, RB], [CAB.in, RB]], half: HALF_RB, valance: 0.1, valanceMat: "maroon" },
    cab: { x0: 12.85, x1: CAB.end, half: [[CAB.half, CAB.foot], [CAB.half, CAB.eave], [0.4, 4.05]], roofY: CAB.eave, windows: [{ x0: 13.36, x1: 14.64, y0: 2.53, y1: 3.36 }] },
    gear: { ...full.gear, cylinderMat: "maroon" },
  };
  const X = (x: number) => END / 2 - x;
  const lod = steamLodSpec(spec);
  const disc = (m: MeshBuilder, material: string, x: number, r: number, n: number) => lodPolygon(m, material, ngon(n, r, Math.PI / n, 0, SB.y).map(([z, y]): Vec3 => [X(x), y!, z!]), [1, 0, 0]);
  lod.parts.push({ draw: (m) => m.scope("smokebox front", () => { disc(m, "silver", SB.x0 - 0.02, 1.08, 8); disc(m, "black", SB.x0 - 0.04, 0.46, 6); }) });
  lod.parts.push({ draw: (m) => m.scope("headlamp", () => lodSideBox(m, "black", [[X(2.0), 3.85], [X(1.46), 3.85], [X(1.46), 4.33], [X(2.0), 4.33]], -0.23, 0.23)) });
  lod.parts.push({ draw: (m) => m.scope("beam", () => {
    const [x, h, y0] = [X(BEAM.x - 0.03), BEAM.half, BEAM.y0];
    lodPolygon(m, "beam", [[x, y0, -h], [x, y0, h], [x, 1.46, h], [x, 1.46, -h]], [1, 0, 0]);
  }) });
  // the maroon edge along the board and down to the beam, and the cylinder casing under it
  const plate = (m: MeshBuilder, pts: Pt[], z: number) => {
    for (const s of SIDES) lodPolygon(m, "maroon", pts.map((p): Vec3 => [X(p[0]), p[1], s * z]), [0, 0, s]);
  };
  lod.parts.push({ draw: (m) => m.scope("board edge", () => {
    plate(m, [[2.36, 2.13], [2.36, RB + 0.02], [CAB.in, RB + 0.02], [CAB.in, 2.13]], HALF_RB + 0.02);
    plate(m, [[0.64, 1.0], [0.64, 1.5], [2.36, RB + 0.02], [2.36, 2.13]], HALF_RB + 0.02);
    plate(m, [[CYL.x0, 0.42], [CYL.x0, 1.7], [CYL.x1, 1.7], [CYL.x1, 0.42]], 1.53);
  }) });
  return fitLod(lod, 100);
}
