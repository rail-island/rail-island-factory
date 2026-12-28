// The LNER A3 "Flying Scotsman" (2'C1' h3, Gresley's Pacific of 1923) with its
// eight-wheeled corridor tender, drawn with its own parts on the steam kit's running gear
// (steamLoco.ts, steamGear.ts) from photographs (assets/lner-a3/SOURCES.md):
//
// - apple green 4472 as the LNER's works photographs of the 1920s show it: a single rimmed
//   chimney, a round dome, no smoke deflectors, LNER on the tender;
// - BR green 60103 as preserved in the state of 1961 - 1963: a long double chimney, the
//   streamlined ("banjo") dome, German-type deflectors, the lion crest;
// - the same engine later: 4472 as shipped to the United States in 1969 (red pilot, bell, red name plates, the crest
//   on the cab), 4472 as preserved in 2004 (apple green with 60103's fittings), 502 in wartime black as shown in 2012;
// - three tenders: the corridor tender, the Great Northern type with coal rails it was built with, and the second,
//   coal-less tender that carried water behind the first from 1966; a train headboard on any engine.
//
// Scales: 60103 side-on at York (photo-60103-...-27371103453.jpg) 84 px/m at the wheels, the axles
// at the published spacing; 87.5 px/m at the running board, 80 px/m on the centre line. 4472's works
// photograph (photo-lner-class-a3-no-4472-flying-scotsman.jpg) gives the front, the round dome and
// the tender. See docs/models/uk-trains.md.
//
// Every length is in metres along the engine from its front buffer heads (the tender: from the
// plane between engine and tender), y up from the rail top, z the right side.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";

export type A3Livery = "appleGreen" | "brGreen" | "usTour" | "preserved" | "wartimeBlack";
export type A3Tender = "corridor" | "coalRails" | "water" | "highSided";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });

const COMMON: Record<string, MaterialSpec> = {
  black: mat("#1a1b1d", 0.7),
  frame: mat("#1b1c1e", 0.75),
  smokebox: mat("#26282c", 0.6),
  rim: mat("#43464c", 0.5),
  roof: mat("#26272a", 0.7),
  casing: mat("#303237", 0.45),
  inside: mat("#131416", 0.95),
  lamp: mat("#e9e8e2", 0.5),
  brass: { color: "#c9a24a", metallic: 0.5, roughness: 0.35 },
  plate: mat("#17181a", 0.5),
  wood: mat("#8a4f2c", 0.6),
  bell: { color: "#d9c48a", metallic: 0.5, roughness: 0.3 },
  board: mat("#1b1c1f", 0.5),
  boardRed: mat("#b5271d", 0.5),
  boardEdge: mat("#efe9d2", 0.5),
};

/** What differs between the liveries: the paint, the number, the lettering and the fittings of the engine's later years. */
export interface A3Look {
  palette: Record<string, MaterialSpec>;
  number: string;
  /** The lettering's shade, off the letters to the right and down. */
  shade: boolean;
  /** The later boiler: the long low dome, the header covers, the ejector pipe on the left. */
  banjo: boolean;
  doubleChimney: boolean;
  deflectors: boolean;
  /** British Railways' fittings: the number plate on the door, a plain red beam and red buffers, dark handles. */
  br: boolean;
  /** Fine lines round the panels; plain black has none. */
  lined: boolean;
  /** The American tour's pilot, bell and knuckle coupler, and the railway's arms in place of the cab number. */
  tour: boolean;
  /** The letters along the tender: the first tender's, the second one's. */
  tenderText: string;
  waterText: string;
  /** What the A1 (gnrA1.ts) says otherwise; without them the engine is Flying Scotsman. */
  name?: string;
  /** How much taller the first chimney, dome and safety valves stood, m. */
  taller?: number;
  /** The paint of the valances and the frames' edges, black without it. */
  valance?: string;
  /** A green panel edged white on each cylinder. */
  cylinderPanel?: boolean;
  /** The number under the railway's initials on the tender, a brass plate in its place on the cab. */
  tenderNumber?: boolean;
  /** The tender's letters, m from one to the next. */
  letterPitch?: number;
}

export const APPLE: Record<string, MaterialSpec> = {
  ...COMMON,
  paint: mat("#5d944b", 0.42), tender: mat("#5d944b", 0.42), wheel: mat("#528544", 0.5),
  tenderTop: mat("#26272a", 0.6), line: mat("#eceadf", 0.5), band: mat("#17181a", 0.5),
  letter: mat("#efc64a", 0.45), shadow: mat("#a3291f", 0.55), beam: mat("#b32a1f", 0.5), beamLine: mat("#eceadf", 0.5),
  buffer: mat("#1a1b1d", 0.6), strap: { color: "#d3d6d8", metallic: 0.35, roughness: 0.35 }, cover: { color: "#9ea3a7", metallic: 0.35, roughness: 0.4 },
};

const LOOKS: Record<A3Livery, A3Look> = {
  // 4472: apple green lined black and white, green wheels, a red beam edged white, gold letters shaded red
  appleGreen: {
    number: "4472", shade: true, banjo: false, doubleChimney: false, deflectors: false, br: false, lined: true, tour: false,
    tenderText: "LNER", waterText: "4472", palette: APPLE,
  },
  // 60103: Brunswick green lined orange and black, black wheels, a plain red beam, cream figures
  brGreen: {
    number: "60103", shade: false, banjo: true, doubleChimney: true, deflectors: true, br: true, lined: true, tour: false,
    tenderText: "", waterText: "",
    palette: {
      ...COMMON,
      paint: mat("#25492f", 0.4), tender: mat("#25492f", 0.4), wheel: mat("#26282b", 0.55),
      tenderTop: mat("#2f5735", 0.45), line: mat("#d98a35", 0.5), band: mat("#17181a", 0.5),
      letter: mat("#efe6c4", 0.5), shadow: mat("#17181a", 0.6), beam: mat("#cf2a20", 0.5), beamLine: mat("#cf2a20", 0.5),
      buffer: mat("#cf2a20", 0.5), strap: mat("#45484e", 0.5), cover: mat("#1f2023", 0.45),
      crest: mat("#b3261f", 0.5),
      tyre: { color: "#63676c", metallic: 0.3, roughness: 0.5 },
    },
  },
  // 4472 at Doncaster in 1969, ready for the American tour
  usTour: {
    number: "4472", shade: true, banjo: true, doubleChimney: false, deflectors: false, br: false, lined: true, tour: true,
    tenderText: "LNER", waterText: "4472",
    palette: { ...APPLE, plate: mat("#a92a20", 0.5) },
  },
  // 4472 at York in 2004: apple green with the double chimney and the deflectors
  preserved: {
    number: "4472", shade: true, banjo: true, doubleChimney: true, deflectors: true, br: false, lined: true, tour: false,
    tenderText: "LNER", waterText: "4472", palette: APPLE,
  },
  // 502 at York in 2012: plain black, yellow figures shaded red, the beam red
  wartimeBlack: {
    number: "502", shade: true, banjo: true, doubleChimney: true, deflectors: true, br: false, lined: false, tour: false,
    tenderText: "NE", waterText: "502",
    palette: {
      ...APPLE,
      paint: mat("#2b2c2f", 0.5), tender: mat("#2b2c2f", 0.5), wheel: mat("#26282b", 0.55), line: mat("#232427", 0.55), band: mat("#232427", 0.55),
      beam: mat("#c4271d", 0.5), cover: mat("#1f2023", 0.45), tyre: { color: "#63676c", metallic: 0.3, roughness: 0.5 },
    },
  },
};

export const lnerA3Look = (livery: string): A3Look => LOOKS[livery as A3Livery] ?? LOOKS.appleGreen;

// --- the measures of the engine ---

/** The bogie (1.905 m), the coupled axles (2.21 m apart), the Cartazzi axle: 10.897 m in all, the published wheelbase. */
export const A3_AXLES = { lead: [1.29, 3.195], coupled: [4.871, 7.081, 9.291], trail: 12.187 } as const;
export const A3_WHEELS = { lead: 0.965, coupled: 2.032, trail: 1.118, tender: 1.27 } as const;
/** The plane between engine and tender. */
const END = 13.6;
/** The smokebox: its front plate, its joint with the barrel; its centre and radius. */
export const SB = { x0: 1.6, x1: 3.7, y: 2.79, r: 0.93 };
/** The barrel's stations (x, centre height, radius): parallel, then the taper course, its underside dropping. */
export const BARREL: Array<[number, number, number]> = [[SB.x1, 2.79, 0.915], [5.15, 2.79, 0.915], [8.05, 2.775, 0.985], [9.62, 2.77, 0.998], [11.3, 2.77, 0.984]];
const FIREBOX = { x0: 9.62, x1: 11.55, y: 2.77, r: 1.0, foot: 1.28, half: 1.2 };
export const CAB = { x0: 11.55, x1: 13.21, half: 1.33, y0: 1.28, eave: 3.32, ridge: 3.91 };
/** The running board: low at the front, its S over the first driver, high over the drivers, the drop to the cab. */
export const BOARD_HALF = 1.36;
export const A3_BOARD: Pt[] = [
  [1.27, 1.715], [4.05, 1.715], [4.24, 1.735], [4.42, 1.79], [4.58, 1.85], [4.74, 1.89], [4.92, 1.905],
  [9.72, 1.905], [9.92, 1.885], [10.08, 1.82], [10.22, 1.71], [10.36, 1.55], [10.48, 1.41], [10.6, 1.32], [10.76, 1.28], [13.42, 1.28],
];
/** The board's front end: an ogee from the front plate down to the buffer beam. */
const FRONT_CURVE: Pt[] = [[0.5, 1.355], [0.72, 1.365], [0.86, 1.395], [0.97, 1.45], [1.04, 1.53], [1.09, 1.61], [1.16, 1.685], [1.27, 1.715]];
export const VALANCE = 0.13;
/** The splashers: their radius about the axle and their outer face. */
const SPLASH = { r: 1.1, z: 1.03, y: 1.0 };

const N = 28;

// --- helpers ---

/** A flat polygon (convex) wound to look along `out`. */
export function face(m: MeshBuilder, mt: string, p: Vec3[], out: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) pts.push(p[0]!, p[i]!, p[i + 1]!);
  m.facets(mt, pts, out);
}

/** A plate sunk into the sheet behind it: its face and its edge back along `inward`, no hidden back. */
export function stud(m: MeshBuilder, mt: string, p: Vec3[], inward: Vec3): void {
  face(m, mt, p, [-inward[0], -inward[1], -inward[2]]);
  const c = [0, 1, 2].map((k) => p.reduce((v, q) => v + q[k]!, 0) / p.length);
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length]!;
    const back = (q: Vec3): Vec3 => [q[0] + inward[0], q[1] + inward[1], q[2] + inward[2]];
    face(m, mt, [a, b, back(b), back(a)], [(a[0] + b[0]) / 2 - c[0]!, (a[1] + b[1]) / 2 - c[1]!, (a[2] + b[2]) / 2 - c[2]!]);
  });
}

/** A body of revolution about the vertical axis through source x: the (y, radius) `profile`, stretched `len` longer along x, closed on top. */
export function lathe(t: Steam, mt: string, x: number, profile: Pt[], o: { n?: number; len?: number; z?: number; topMat?: string } = {}): void {
  const n = o.n ?? 20;
  const ring = (r: number): Ring => ngon(n, r, Math.PI / n, 0, 0).map(([a, b]): [number, number] => [t.X(x) + a + Math.sign(a) * (o.len ?? 0) / 2, (o.z ?? 0) + b]);
  for (let i = 0; i + 1 < profile.length; i++) {
    const [[y0, r0], [y1, r1]] = [profile[i]!, profile[i + 1]!];
    if (y1 > y0) t.m.loft(mt, ring(r0), y0, ring(r1), y1, false);
  }
  const [y, r] = profile[profile.length - 1]!;
  t.m.cap(o.topMat ?? mt, ring(r), y);
}

/** Rings along x about (y, z = 0): (x, radius) stations front to back, closed at the front when `front`. */
export function turned(t: Steam, mt: string, y: number, st: Pt[], front = false, n = N): void {
  const ring = (r: number) => ngon(n, r, Math.PI / n, 0, y);
  for (let i = 0; i + 1 < st.length; i++) {
    const [[xa, ra], [xb, rb]] = [st[i]!, st[i + 1]!];
    t.m.sweep(mt, "x", ring(ra), t.X(xa), ring(rb), t.X(xb), false);
  }
  if (front) face(t.m, mt, ring(st[0]![1]).map(([z, v]): Vec3 => [t.X(st[0]![0]), v, z]), [1, 0, 0]);
}

/** The points of a rectangle with rounded corners, counter-clockwise from its lower right. */
function rounded(u0: number, u1: number, v0: number, v1: number, r: number, k = 2): Pt[] {
  const out: Pt[] = [];
  for (const [cu, cv, a0] of [[u1 - r, v0 + r, -90], [u1 - r, v1 - r, 0], [u0 + r, v1 - r, 90], [u0 + r, v0 + r, 180]] as const) {
    for (let i = 0; i <= k; i++) { const a = ((a0 + (90 * i) / k) * Math.PI) / 180; out.push([cu + r * Math.cos(a), cv + r * Math.sin(a)]); }
  }
  return out;
}

/** A painted line `w` wide along the (x, y) polyline `pts`, on side s at |z| = z. */
export function stripe(t: Steam, mt: string, s: number, pts: Pt[], z: number, w: number, closed = false): void {
  const out: Vec3[] = [];
  const n = pts.length;
  // the mitred normal at each point
  const nrm = pts.map((_, i): Pt => {
    const a = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)]!, b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]!;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
  });
  const P = (i: number, k: number): Vec3 => [t.X(pts[i]![0] + nrm[i]![0] * k * w), pts[i]![1] + nrm[i]![1] * k * w, s * z];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n;
    out.push(P(i, -0.5), P(j, -0.5), P(j, 0.5), P(i, -0.5), P(j, 0.5), P(i, 0.5));
  }
  t.m.facets(mt, out, [0, 0, s]);
}

/** A lined panel: a black band between two fine lines; nothing on plain black. */
export function panel(t: Steam, look: A3Look, s: number, x0: number, x1: number, y0: number, y1: number, z: number, r = 0.12): void {
  if (!look.lined) return;
  t.m.scope("lining", () => {
    stripe(t, "band", s, rounded(x0, x1, y0, y1, r), z + 0.004, 0.034, true);
    for (const d of [-0.026, 0.026]) stripe(t, "line", s, rounded(x0 - d, x1 + d, y0 - d, y1 + d, r + d), z + 0.004, 0.014, true);
  });
}

/** Lettering on side s centred at source x, its foot at y, on |z| = z, with the livery's shade behind it. */
export function lettering(t: Steam, look: A3Look, s: number, text: string, x: number, y: number, h: number, z: number, o: { w?: number; gap?: number; stroke?: number } = {}): void {
  const w = o.w ?? h * 0.62, gap = o.gap ?? h * 0.16, stroke = o.stroke ?? h * 0.17;
  const width = strokeWidth(text, w, gap);
  const u0 = t.X(x) + (s > 0 ? -width / 2 : width / 2);
  const draw = (mt: string, du: number, dv: number, dz: number) =>
    t.m.facets(mt, strokeText(text, u0 + s * du, y + dv, h, w, gap, s < 0, stroke).map(([u, v]): Vec3 => [u, v, s * (z + dz)]), [0, 0, s]);
  if (look.shade) draw("shadow", h * 0.09, -h * 0.07, 0.005);
  draw("letter", 0, 0, 0.009);
}

// --- the boiler ---

export function boilerBands(t: Steam, barrel = BARREL, at = [3.76, 5.15, 6.58, 8.05, 9.5]): void {
  t.m.scope("boiler bands", () => {
    for (const x of at) {
      const k = barrel.findIndex((b) => b[0] >= x);
      const [a, b] = [barrel[Math.max(0, k - 1)]!, barrel[k]!];
      const f = b[0] === a[0] ? 0 : (x - a[0]) / (b[0] - a[0]);
      const [y, r] = [a[1] + f * (b[1] - a[1]), a[2] + f * (b[2] - a[2])];
      // one low hoop, its slopes the fine lines, its flat the black band; left out under the belly, where the frame hides it
      const lap = 0.003;
      const hoop = (mt: string, xa: number, ra: number, xb: number, rb: number, dx: number) => {
        const [p, q] = [ngon(N, ra, Math.PI / N, 0, y), ngon(N, rb, Math.PI / N, 0, y)];
        for (let i = 0; i < N; i++) {
          const j = (i + 1) % N;
          if ((p[i]![1] + p[j]![1]) / 2 < y - 0.72 * r) continue;
          const [a, b2, c, d]: Vec3[] = [[t.X(xa), p[i]![1], p[i]![0]], [t.X(xa), p[j]![1], p[j]![0]], [t.X(xb), q[j]![1], q[j]![0]], [t.X(xb), q[i]![1], q[i]![0]]];
          face(t.m, mt, [a!, b2!, c!, d!], [dx, p[i]![1] + p[j]![1] - 2 * y, p[i]![0] + p[j]![0]]);
        }
      };
      hoop("line", x - 0.042, r - lap, x - 0.022, r + 0.009, 0.5);
      hoop("band", x - 0.022, r + 0.009, x + 0.022, r + 0.009, 0);
      hoop("line", x + 0.022, r + 0.009, x + 0.042, r - lap, -0.5);
    }
  });
}

function boiler(t: Steam, look: A3Look): void {
  const m = t.m;
  m.scope("boiler", () => {
    m.scope("smokebox", () => {
      // the front ring stands proud of the shell; its face reaches in under the door
      turned(t, "smokebox", SB.y, [[SB.x0, SB.r - 0.02], [SB.x0 + 0.03, SB.r + 0.012], [SB.x0 + 0.11, SB.r + 0.012]], true);
      turned(t, "smokebox", SB.y, [[SB.x0 + 0.11, SB.r + 0.012], [SB.x0 + 0.112, SB.r], [SB.x1, SB.r], [SB.x1 + 0.002, 0.91]]);
    });
    m.scope("barrel", () => {
      const ring = (b: [number, number, number]) => ngon(N, b[2], Math.PI / N, 0, b[1]);
      for (let i = 0; i + 1 < BARREL.length; i++) m.sweep("paint", "x", ring(BARREL[i]!), t.X(BARREL[i]![0]), ring(BARREL[i + 1]!), t.X(BARREL[i + 1]![0]), false);
    });
    boilerBands(t);
  });
  m.scope("saddle", () => {
    const sec: Pt[] = [[-0.86, 1.34], [0.86, 1.34], [0.86, 1.8], [0.6, 2.12], [-0.6, 2.12], [-0.86, 1.8]];
    t.section("smokebox", 1.72, 3.55, sec);
  });
  smokeboxDoor(t, look);
  firebox(t);
  mountings(t, look);
}

/** The door: a wide dished disc in its rim, two straps from the hinge on the engine's left, the dart and its handles. */
export function smokeboxDoor(t: Steam, look: A3Look): void {
  const m = t.m;
  const X = (x: number) => t.X(SB.x0 - x);
  /** The door's dish: how far it stands out at radius r. */
  const dish = (r: number) => 0.03 + 0.14 * (1 - (r / 0.8) ** 2);
  m.scope("smokebox door", () => {
    turned(t, "rim", SB.y, [[SB.x0 - 0.03, 0.8], [SB.x0 - 0.02, 0.865], [SB.x0 + 0.01, 0.877]]);
    const st: Pt[] = [0.2, 0.52, 0.81].map((r) => [SB.x0 - dish(r), r]);
    turned(t, "smokebox", SB.y, st, true);
    // the straps, bent to the dish, on the hinge post at the engine's left
    for (const dy of [0.3, -0.22]) {
      const y = SB.y + dy;
      const zs = [-0.86, -0.7, -0.35, 0, 0.35, 0.62];
      for (let i = 0; i + 1 < zs.length; i++) {
        const at = (z: number): number => X(dish(Math.hypot(z, dy)) + 0.018);
        const [a, b] = [zs[i]!, zs[i + 1]!];
        m.slab("strap", [[at(a), y - 0.035, a], [at(b), y - 0.035, b], [at(b), y + 0.035, b], [at(a), y + 0.035, a]], [-0.03, 0, 0]);
      }
      t.box("smokebox", SB.x0 - 0.09, SB.x0 + 0.02, y - 0.05, y + 0.05, -0.93, -0.84);
    }
    m.rod("smokebox", [X(0.07), SB.y - 0.3, -0.885], [X(0.07), SB.y + 0.38, -0.885], 0.022, 4);
    // the dart's plate and its two handles
    const D = dish(0) + 0.012;
    const yd = SB.y + 0.05;
    m.sweep("strap", "x", ngon(12, 0.125, 0, 0, yd), X(D - 0.04), ngon(12, 0.125, 0, 0, yd), X(D + 0.01));
    m.rod("steel", [X(D), yd, 0], [X(D + 0.12), yd, 0], 0.025, 8);
    m.rod("steel", [X(D + 0.06), yd, 0], [X(D + 0.06), yd - 0.22, 0.02], 0.014, 4);
    m.rod("steel", [X(D + 0.1), yd, 0], [X(D + 0.1), yd - 0.12, -0.18], 0.014, 4);
    // the hand rail over the door on its two posts, the lamp iron above it
    const yh = SB.y + 0.5;
    m.rod(look.br ? "smokebox" : "steel", [X(0.17), yh, -0.4], [X(0.17), yh, 0.4], 0.016, 6);
    for (const z of [-0.33, 0.33]) m.rod("steel", [X(0.05), yh, z], [X(0.17), yh, z], 0.012, 4);
    t.box("smokebox", SB.x0 - 0.12, SB.x0 + 0.02, SB.y + 0.7, SB.y + 0.86, -0.02, 0.02);
  });
  if (look.br) m.scope("numbers", () => {
    // the cast number plate across the upper strap and the shed plate under the lower one
    const xp = SB.x0 - dish(0.42) - 0.05;
    t.box("plate", xp, xp + 0.05, SB.y + 0.26, SB.y + 0.42, -0.31, 0.31);
    endText(t, "white", look.number, xp - 0.004, 0, SB.y + 0.29, 0.1, { w: 0.075, gap: 0.02, stroke: 0.018 });
    const xs = SB.x0 - dish(0.42) - 0.012;
    stud(m, "plate", ngon(8, 1, 0, 0, 0).map(([a, b]): Vec3 => [t.X(xs), SB.y - 0.44 + b * 0.06, a * 0.09]), [-0.03, 0, 0]);
    endText(t, "white", "34A", xs - 0.004, 0, SB.y - 0.465, 0.05, { w: 0.032, gap: 0.01, stroke: 0.01 });
  });
}

/** Lettering on a plane at source x that looks forward, centred at z. */
function endText(t: Steam, mt: string, text: string, x: number, z: number, y: number, h: number, o: { w: number; gap: number; stroke: number }): void {
  const u0 = z + strokeWidth(text, o.w, o.gap) / 2;
  t.m.facets(mt, strokeText(text, u0, y, h, o.w, o.gap, true, o.stroke).map(([u, v]): Vec3 => [t.X(x), v, u]), [1, 0, 0]);
}

/** Half the firebox casing's section, foot to crown: the upright side sheet runs into the boiler's round. */
const FIREBOX_HALF: Pt[] = [
  [FIREBOX.half, FIREBOX.foot], [1.13, 1.85], [1.05, 2.35],
  ...[0, 15, 30, 45, 60, 75, 90].map((d): Pt => [FIREBOX.r * Math.cos((d * Math.PI) / 180), FIREBOX.y + FIREBOX.r * Math.sin((d * Math.PI) / 180)]),
];
/** The front edge of the side sheet leans back from the boiler's middle to the running board. */
const fireboxFront = (y: number): number => (y >= 2.8 ? FIREBOX.x0 : FIREBOX.x0 + (2.8 - y) * 0.94);

export function firebox(t: Steam): void {
  const m = t.m;
  m.scope("firebox", () => {
    for (const s of [-1, 1]) {
      const P = (x: number, p: Pt): Vec3 => [t.X(x), p[1], s * p[0]];
      for (let i = 0; i + 1 < FIREBOX_HALF.length; i++) {
        const [a, b] = [FIREBOX_HALF[i]!, FIREBOX_HALF[i + 1]!];
        const out: Vec3 = [0, a[0] - b[0], s * (b[1] - a[1])];
        const [xa, xb] = [fireboxFront(a[1]), fireboxFront(b[1])];
        face(m, "paint", [P(xa, a), P(FIREBOX.x1, a), P(FIREBOX.x1, b), P(xb, b)], out);
        // the leaning front of the sheet, back to the barrel
        if (a[1] < 2.8) face(m, "paint", [P(xa, a), P(xb, b), P(xb, [0.6, b[1]]), P(xa, [0.6, a[1]])], [1, -0.5, 0]);
      }
      // the hand rail along the casing, and the washout plugs
      const zr = 1.1;
      t.cylX("steel", 10.4, 11.5, s * zr, 2.65, 0.016, 6);
      for (const x of [10.45, 11.45]) m.rod("steel", [t.X(x), 2.65, s * 0.98], [t.X(x), 2.65, s * zr], 0.02, 6);
      const plug = (x: number, y: number, z: number, n: Pt) => {
        const L = Math.hypot(n[0], n[1]);
        const [nz, ny] = [n[0] / L, n[1] / L];
        stud(m, "black", ngon(6, 0.055, 0, 0, 0).map(([a, b]): Vec3 => [t.X(x) + a, y + b * nz + ny * 0.012, s * (z - b * ny + nz * 0.012)]), [0, -ny * 0.03, -s * nz * 0.03]);
      };
      for (const x of [9.95, 10.35, 11.05]) { const a = 0.78; plug(x, FIREBOX.y + 0.992 * Math.sin(a), 0.992 * Math.cos(a), [Math.cos(a), Math.sin(a)]); }
      for (const x of [10.85, 11.38]) plug(x, 2.2, 1.074, [1, 0.16]);
      plug(11.0, 1.5, 1.173, [1, 0.12]);
    }
  });
}

/** The chimney, the snifting valve, the dome, the safety valves, the boiler's hand rail and the ejector pipe. */
function mountings(t: Steam, look: A3Look): void {
  const m = t.m;
  const x = 2.62;
  const up = look.taller ?? 0;
  /** A profile whose stations over its foot stand `up` higher. */
  const tall = (p: Pt[]): Pt[] => (up ? p.map(([y, q], i): Pt => [i === 0 ? y : y + up, q]) : p);
  m.emit("smoke", [t.X(x), 3.985 + up, 0], 0.26);
  m.scope("chimney", () => {
    const o = { n: look.doubleChimney ? 16 : 18, len: look.doubleChimney ? 0.42 : 0 };
    lathe(t, "smokebox", x, tall([[3.52, 0.42], [3.7, 0.33], [3.77, 0.275], [3.86, 0.265], [3.915, 0.285], [3.95, 0.33], [3.975, 0.33], [3.985, 0.3]]), { ...o, topMat: "smokebox" });
    // the dark mouth inside the rim
    const mouth = ngon(o.n, 0.24, Math.PI / o.n, 0, 0).map(([a, b]): Vec3 => [t.X(x) + a + Math.sign(a) * o.len / 2, 3.989 + up, b]);
    face(m, "coal", mouth, [0, 1, 0]);
  });
  m.scope("snifting valve", () => lathe(t, "smokebox", 3.38, [[3.6, 0.08], [3.79, 0.08], [3.795, 0.11], [3.86, 0.11], [3.88, 0.08]], { n: 6 }));
  m.scope("domes", () => {
    if (look.banjo) {
      // the streamlined dome of the later boilers: long and low
      lathe(t, "paint", 8.0, [[3.6, 0.42], [3.78, 0.36], [3.85, 0.32], [3.89, 0.26], [3.905, 0.18]], { n: 16, len: 1.05 });
    } else lathe(t, "paint", 6.45, tall([[3.5, 0.46], [3.7, 0.425], [3.82, 0.39], [3.91, 0.32], [3.96, 0.23], [3.985, 0.11]]), { n: 20 });
  });
  m.scope("safety valves", () => {
    for (const vx of [10.57, 10.94]) lathe(t, "black", vx, tall([[3.65, 0.06], [3.83, 0.06], [3.835, 0.085], [3.885, 0.085]]), { n: 8 });
    lathe(t, "brass", 11.38, [[3.65, 0.03], [3.84, 0.03], [3.845, 0.045], [3.93, 0.045]], { n: 6 });
  });
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      const [y, z] = [3.14, 0.99];
      t.cylX("steel", SB.x0 + 0.05, CAB.x0 - 0.02, s * z, y, 0.018, 5);
      for (const px of [1.95, 3.6, 5.6, 7.3, 9.0, 11.3]) m.rod("steel", [t.X(px), y - 0.01, s * 0.84], [t.X(px), y, s * z], 0.02, 4);
      // the ejector's exhaust pipe under it: 4472 has it on the right, 60103 on the left
      if (s === (look.banjo ? -1 : 1)) t.cylX(look.banjo ? "paint" : "steel", SB.x0 + 0.9, CAB.x0 - 0.02, s * 1.035, 2.98, 0.035, 6);
    }
  });
  if (look.banjo) m.scope("superheater covers", () => {
    // the A3 boiler's header covers bulge out of the smokebox's upper quarters
    for (const s of [-1, 1]) {
      const A = [0.45, 0.62, 0.79, 0.96, 1.1];
      const P = (px: number, a: number, r: number): Vec3 => [t.X(px), SB.y + r * Math.sin(a), s * r * Math.cos(a)];
      const [r0, r1, xa, xb] = [SB.r - 0.03, SB.r + 0.05, 3.02, 3.6];
      for (let i = 0; i + 1 < A.length; i++) {
        const [a, b] = [A[i]!, A[i + 1]!];
        const mid = (a + b) / 2;
        face(m, "smokebox", [P(xa, a, r1), P(xb, a, r1), P(xb, b, r1), P(xa, b, r1)], [0, Math.sin(mid), s * Math.cos(mid)]);
        face(m, "smokebox", [P(xa, a, r0), P(xa, b, r0), P(xa, b, r1), P(xa, a, r1)], [1, 0, 0]);
        face(m, "smokebox", [P(xb, a, r0), P(xb, b, r0), P(xb, b, r1), P(xb, a, r1)], [-1, 0, 0]);
      }
      face(m, "smokebox", [P(xa, A[0]!, r0), P(xb, A[0]!, r0), P(xb, A[0]!, r1), P(xa, A[0]!, r1)], [0, -1, s * 0.5]);
      const e = A[A.length - 1]!;
      face(m, "smokebox", [P(xa, e, r0), P(xb, e, r0), P(xb, e, r1), P(xa, e, r1)], [0, 0.45, -s]);
    }
  });
  m.scope("works plates", () => {
    // the oval brass plate on the smokebox side
    for (const s of [-1, 1]) if (!look.deflectors) {
      const a = 0.32;
      const [ny, nz] = [Math.sin(a), Math.cos(a)];
      stud(m, "brass", ngon(12, 1, 0, 0, 0).map(([u, v]): Vec3 => [t.X(2.62) + u * 0.14, SB.y + (SB.r + 0.012) * ny + v * 0.09 * nz, s * ((SB.r + 0.012) * nz - v * 0.09 * ny)]), [0, -ny * 0.03, -s * nz * 0.03]);
    }
  });
}

/** The steam pipes' casings, leaning from the smokebox out to the cylinders. */
export function steamPipes(t: Steam, foot = 1.8): void {
  t.m.scope("steam pipes", () => {
    for (const s of [-1, 1]) {
      const ring = (a: number, b: number, z: number): Ring => ngon(12, 1, Math.PI / 12, 0, 0).map(([u, v]): [number, number] => [t.X(2.55) + u * a, s * z + v * b]);
      t.m.loft("casing", ring(0.21, 0.15, 1.05), foot, ring(0.16, 0.13, 0.8), 2.62, true);
    }
  });
}

// --- the running board, its front and the splashers ---

/** A board through (x, y) stations between |z| za and zb on side s: its top, underside and edges. */
function board(t: Steam, prof: Pt[], za: number, zb: number): void {
  const m = t.m;
  for (let i = 0; i + 1 < prof.length; i++) {
    const [[xa, ya], [xb, yb]] = [prof[i]!, prof[i + 1]!];
    const up: Vec3 = [yb - ya, xb - xa, 0];
    const dn: Vec3 = [ya - yb, xa - xb, 0];
    face(m, "black", [[t.X(xa), ya, za], [t.X(xb), yb, za], [t.X(xb), yb, zb], [t.X(xa), ya, zb]], up);
    face(m, "black", [[t.X(xa), ya - 0.04, za], [t.X(xb), yb - 0.04, za], [t.X(xb), yb - 0.04, zb], [t.X(xa), ya - 0.04, zb]], dn);
  }
  for (const [p, out] of [[prof[0]!, 1], [prof[prof.length - 1]!, -1]] as const)
    face(m, "black", [[t.X(p[0]), p[1] - 0.04, za], [t.X(p[0]), p[1], za], [t.X(p[0]), p[1], zb], [t.X(p[0]), p[1] - 0.04, zb]], [out, 0, 0]);
}

/** The board's outline: its front curve and its course to the cab, and whether plates stand on it over the cylinders. */
export interface BoardShape { front: Pt[]; course: Pt[]; plates: boolean }

export function runningBoard(t: Steam, look: A3Look, shape: BoardShape = { front: FRONT_CURVE, course: A3_BOARD, plates: true }): void {
  const m = t.m;
  const edge = look.valance ?? "black";
  m.scope("running board", () => {
    board(t, shape.course, -BOARD_HALF, BOARD_HALF);
    for (const s of [-1, 1]) board(t, shape.front, s > 0 ? 0.6 : -BOARD_HALF, s > 0 ? BOARD_HALF : -0.6);
    m.scope("valance", () => {
      const all = [...shape.front, ...shape.course.slice(1)];
      for (const s of [-1, 1]) {
        for (let i = 0; i + 1 < all.length; i++) {
          const [[xa, ya], [xb, yb]] = [all[i]!, all[i + 1]!];
          const P = (x: number, y: number, z: number): Vec3 => [t.X(x), y, s * z];
          const [o, n] = [BOARD_HALF, BOARD_HALF - 0.03];
          face(m, edge, [P(xa, ya, o), P(xb, yb, o), P(xb, yb - VALANCE, o), P(xa, ya - VALANCE, o)], [0, 0, s]);
          face(m, edge, [P(xa, ya - 0.04, n), P(xb, yb - 0.04, n), P(xb, yb - VALANCE, n), P(xa, ya - VALANCE, n)], [0, 0, -s]);
          face(m, edge, [P(xa, ya - VALANCE, n), P(xb, yb - VALANCE, n), P(xb, yb - VALANCE, o), P(xa, ya - VALANCE, o)], [ya - yb, xa - xb, 0]);
        }
        for (const [p, out] of [[all[0]!, 1], [all[all.length - 1]!, -1]] as const) {
          const [x, y] = [t.X(p[0]), p[1]];
          face(m, edge, [[x, y - VALANCE, s * (BOARD_HALF - 0.03)], [x, y - 0.04, s * (BOARD_HALF - 0.03)], [x, y - 0.04, s * BOARD_HALF], [x, y - VALANCE, s * BOARD_HALF]], [out, 0, 0]);
        }
        // the fine line along the valance's upper edge
        if (look.lined) stripe(t, "line", s, all.map(([x, y]): Pt => [x, y - 0.035]), BOARD_HALF + 0.004, 0.014);
        // the panel over the valance's front end, down beside the beam
        m.slab(edge, [[t.X(0.5), 1.225, s * BOARD_HALF], [t.X(0.86), 1.265, s * BOARD_HALF], [t.X(0.7), 1.0, s * BOARD_HALF], [t.X(0.5), 0.96, s * BOARD_HALF]], [0, 0, -s * 0.03]);
      }
    });
    // the raised plates beside the smokebox, over the cylinders
    if (shape.plates) m.scope("raised plates", () => { for (const s of [-1, 1]) t.sideBox("casing", s, 1.8, 4.5, 1.7, 1.83, 0.3, 1.17); });
  });
}

function splashers(t: Steam, look: A3Look): void {
  const m = t.m;
  const y0 = 1.9;
  const a0 = Math.asin((y0 - SPLASH.y) / SPLASH.r);
  const K = 8;
  A3_AXLES.coupled.forEach((x, k) => m.scope(`splasher ${k + 1}`, () => {
    const arc = (r: number, a1: number): Pt[] => Array.from({ length: K + 1 }, (_, i) => { const a = Math.PI - a1 - ((Math.PI - 2 * a1) * i) / K; return [x + r * Math.cos(a), SPLASH.y + r * Math.sin(a)]; });
    for (const s of [-1, 1]) {
      const P = (p: Pt, z: number): Vec3 => [t.X(p[0]), p[1], s * z];
      m.slab("paint", arc(SPLASH.r, a0).map((p) => P(p, SPLASH.z)), [0, 0, -s * 0.5]);
      // the lining inside the rim: black with a fine line either side
      if (!look.lined) { if (k === 1) namePlate(t, s, x, look.name); continue; }
      const inner = Math.asin((y0 + 0.012 - SPLASH.y) / (SPLASH.r - 0.045));
      stripe(t, "band", s, arc(SPLASH.r - 0.045, inner), SPLASH.z + 0.004, 0.034);
      stripe(t, "line", s, arc(SPLASH.r - 0.071, Math.asin((y0 + 0.01 - SPLASH.y) / (SPLASH.r - 0.071))), SPLASH.z + 0.004, 0.016);
      stripe(t, "line", s, arc(SPLASH.r - 0.019, Math.asin((y0 + 0.01 - SPLASH.y) / (SPLASH.r - 0.019))), SPLASH.z + 0.004, 0.016);
      if (k === 1) namePlate(t, s, x, look.name);
    }
  }));
}

/** The curved name plate standing on the middle splasher. */
function namePlate(t: Steam, s: number, x: number, text = "FLYING SCOTSMAN"): void {
  const m = t.m;
  m.scope("name plate", () => {
    const [r0, r1, half, z] = [SPLASH.r + 0.012, SPLASH.r + 0.175, 0.6, SPLASH.z - 0.02];
    const at = (r: number, a: number, zz: number): Vec3 => [t.X(x) + r * Math.sin(a), SPLASH.y + r * Math.cos(a), s * zz];
    const K = 9;
    for (let i = 0; i < K; i++) {
      const [a, b] = [-half + (2 * half * i) / K, -half + (2 * half * (i + 1)) / K];
      m.slab("plate", [at(r0, a, z), at(r0, b, z), at(r1, b, z), at(r1, a, z)], [0, 0, -s * 0.03]);
      for (const [ra, rb] of [[r0, r0 + 0.014], [r1 - 0.014, r1]] as const)
        face(m, "brass", [at(ra, a, z + 0.004), at(ra, b, z + 0.004), at(rb, b, z + 0.004), at(rb, a, z + 0.004)], [0, 0, s]);
    }
    // the letters stand round the arc, reading from outside
    const [h, w, gap] = [0.095, 0.058, 0.02];
    const width = strokeWidth(text, w, gap);
    const rb = r0 + 0.034;
    m.facets("brass", strokeText(text, -width / 2, 0, h, w, gap, false, 0.017).map(([u, v]) => at(rb + v, (s * u) / (rb + h / 2), z + 0.004)), [0, 0, s]);
  });
}

/** The front: the well between the frames, the two curved frame plates, the beam, buffers, coupling, hose and lamps. */
export function front(t: Steam, look: A3Look): void {
  const m = t.m;
  const B = 0.457;
  m.scope("front platform", () => {
    t.box("black", B + 0.05, 1.79, 1.31, 1.35, -0.59, 0.59);
    // the step over the middle cylinder
    t.box("casing", 1.2, 1.8, 1.33, 1.62, -0.5, 0.5);
    for (const s of [-1, 1]) {
      const pts: Pt[] = [[0.56, 1.325], [0.62, 1.47], [0.74, 1.6], [0.92, 1.72], [1.15, 1.82], [1.45, 1.89], [1.8, 1.92], [1.8, 1.325]];
      m.slab("casing", pts.map(([x, y]): Vec3 => [t.X(x), y, s * 0.61]), [0, 0, -s * 0.045]);
    }
  });
  m.scope("front draw gear", () => {
    m.scope("buffer beam", () => {
      const sec: Pt[] = [[-1.32, 1.36], [-1.32, 1.0], [-1.04, 0.98], [-0.96, 0.86], [0.96, 0.86], [1.04, 0.98], [1.32, 1.0], [1.32, 1.36]];
      t.section("beam", B, B + 0.06, sec);
      if (!look.br) {
        const P = (z: number, y: number): Vec3 => [t.X(B) + 0.004, y, z];
        for (const [z0, z1, y0, y1] of [[-1.31, 1.31, 1.335, 1.35], [-1.31, -1.295, 1.01, 1.335], [1.295, 1.31, 1.01, 1.335], [-0.95, 0.95, 0.87, 0.885]] as const)
          face(m, "beamLine", [P(z0, y0), P(z1, y0), P(z1, y1), P(z0, y1)], [1, 0, 0]);
      }
    });
    if (!look.br) m.scope("numbers", () => {
      const o = { w: 0.12, gap: 0.03, stroke: 0.032 };
      for (const [mt, dz, dy, dx] of [["shadow", -0.018, -0.014, 0.004], ["letter", 0, 0, 0.007]] as const) {
        endText(t, mt, look.number, B - dx, -0.37 + dz, 1.02 + dy, 0.2, o);
        endText(t, mt, "No", B - dx, 0.45 + dz, 1.02 + dy, 0.2, o);
      }
    });
    m.scope("buffers", () => {
      for (const z of [-0.865, 0.865]) {
        t.cylX(look.br ? "buffer" : "black", B - 0.03, B, z, 1.06, 0.19, 12);
        t.cylX("buffer", B - 0.27, B, z, 1.06, 0.135, 10);
        t.cylX("steel", 0.05, B - 0.27, z, 1.06, 0.08, 8, false);
        t.cylX("steel", 0, 0.05, z, 1.06, 0.215, 16);
      }
    });
    m.scope("coupling", () => {
      t.box("black", B - 0.16, B, 1.0, 1.12, -0.045, 0.045);
      if (look.tour) t.box("black", B - 0.34, B - 0.15, 0.9, 1.2, -0.17, 0.17);
      else {
        t.box("steel", B - 0.2, B - 0.15, 0.72, 1.12, -0.05, 0.05);
        t.box("steel", B - 0.2, B - 0.15, 0.5, 0.72, -0.03, 0.03);
      }
      // the vacuum hose on its standpipe, curling over
      const hose: Vec3[] = ([[B - 0.05, 0.9], [B - 0.06, 1.5], [B - 0.02, 1.72], [B - 0.1, 1.84], [B - 0.2, 1.76], [B - 0.21, 1.5]] as Pt[]).map(([x, y]) => [t.X(x), y, 0.27]);
      for (let i = 0; i + 1 < hose.length; i++) m.rod("black", hose[i]!, hose[i + 1]!, i < 1 ? 0.03 : 0.04, 6);
    });
    if (look.tour) pilot(t);
    else m.scope("guard irons", () => {
      for (const s of [-1, 1]) {
        t.sideBox("black", s, 0.62, 0.68, 0.14, 1.0, 0.7, 0.8);
        t.sideBox("black", s, B + 0.06, 0.7, 0.86, 1.32, 0.5, 0.62);
        // the front footstep
        t.sideBox("black", s, 0.5, 0.56, 0.5, 1.02, 1.08, 1.14);
        t.sideBox("black", s, 0.38, 0.62, 0.47, 0.5, 1.0, 1.24);
      }
    });
  });
  if (look.tour) bell(t);
  m.scope("lamps", () => {
    // the express code: a white oil lamp over each buffer
    for (const z of [-1.1, 1.1]) m.scope("lamp", () => {
      lathe(t, "lamp", 0.62, [[1.36, 0.085], [1.55, 0.085], [1.59, 0.05], [1.63, 0.05], [1.65, 0.035]], { n: 8, z });
      m.sweep("lampHead", "x", ngon(10, 0.055, 0, z, 1.46), t.X(0.6), ngon(10, 0.055, 0, z, 1.46), t.X(0.62 - 0.1));
    });
  });
}

/** The American tour's pilot: a red frame of bars under the beam, down to just over the rail. */
function pilot(t: Steam): void {
  const [x0, x1, y0, y1] = [0.47, 0.53, 0.16, 0.9];
  t.m.scope("pilot", () => {
    for (const s of [-1, 1]) t.sideBox("beam", s, x0, x1, y0, y1 + 0.09, 1.08, 1.17);
    t.box("beam", x0, x1, y0, y0 + 0.07, -1.08, 1.08);
    // the bars lean in towards the coupler
    for (const s of [-1, 1]) for (const z of [0.16, 0.36, 0.56, 0.76, 0.94])
      t.m.slab("beam", [[t.X(x0 + 0.01), y0 + 0.06, s * z], [t.X(x0 + 0.01), y0 + 0.06, s * (z + 0.055)], [t.X(x0 + 0.01), y1, s * (z * 0.94 + 0.055)], [t.X(x0 + 0.01), y1, s * z * 0.94]], [-0.035, 0, 0]);
  });
}

/** The tour's bell in its yoke on the front platform, on the engine's right. */
function bell(t: Steam): void {
  const [x, z] = [1.3, 0.8];
  t.m.scope("bell", () => {
    lathe(t, "bell", x, [[1.92, 0.17], [1.99, 0.125], [2.14, 0.1], [2.2, 0.05]], { n: 10, z });
    for (const d of [-0.2, 0.2]) t.m.rod("black", [t.X(x), 1.7, z + d], [t.X(x), 2.22, z + d], 0.022, 4);
    t.m.rod("black", [t.X(x), 2.21, z - 0.21], [t.X(x), 2.21, z + 0.21], 0.025, 4);
  });
}

/** The express's headboard on the lamp iron over the door: red on the black engine, black on the green ones. */
function headboard(t: Steam, look: A3Look): void {
  const m = t.m;
  const x = SB.x0 - 0.17;
  const y0 = SB.y + 0.55;
  const half: Pt[] = [[0.36, 0], [0.43, 0.1], [0.35, 0.22], [0.31, 0.34], [0.33, 0.39], [0.16, 0.42]];
  m.scope("headboard", () => {
    const at = (k: number, d: number): Vec3[] => mirrored(half).map(([z, y]) => [t.X(x - d), y0 + 0.21 + (y - 0.21) * k, z * k]);
    // the waisted outline in convex strips, first the light edge, then the field
    const strips = (mt: string, k: number, d: number) => {
      const p = (i: number, s: number): Vec3 => [t.X(x - d), y0 + 0.21 + (half[i]![1] - 0.21) * k, s * half[i]![0] * k];
      for (let i = 0; i + 1 < half.length; i++) face(m, mt, [p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1)], [1, 0, 0]);
    };
    strips("boardEdge", 1, 0);
    strips(look.lined ? "board" : "boardRed", 0.94, 0.004);
    const rim = at(1, 0);
    rim.forEach((a, i) => {
      const b = rim[(i + 1) % rim.length]!;
      const back = (p: Vec3): Vec3 => [t.X(x + 0.03), p[1], p[2]];
      face(m, "boardEdge", [a, b, back(b), back(a)], [0, (a[1] + b[1]) / 2 - y0 - 0.21, (a[2] + b[2]) / 2]);
    });
    face(m, "black", [[-0.36, 0], [0.36, 0], [0.33, 0.39], [-0.33, 0.39]].map(([z, y]): Vec3 => [t.X(x + 0.03), y0 + y!, z!]), [-1, 0, 0]);
    for (const [text, y, w] of [["THE", 0.3, 0.062], ["FLYING", 0.175, 0.062], ["SCOTSMAN", 0.05, 0.068]] as const) endText(t, "boardEdge", text, x - 0.008, 0, y0 + y, 0.085, { w, gap: 0.02, stroke: 0.016 });
  });
}

/** The German-type deflectors of 1961: plates curved in at the head and the foot, on stays beside the smokebox. */
function deflectors(t: Steam, look: A3Look): void {
  const m = t.m;
  const D = 0.022;
  // (|z|, y, front x, rear x), foot to head
  const st: Array<[number, number, number, number]> = [[1.06, 2.45, 1.24, 3.42], [1.2, 2.49, 1.24, 3.425], [1.28, 2.6, 1.25, 3.44], [1.3, 2.9, 1.29, 3.47], [1.28, 3.24, 1.34, 3.5], [1.2, 3.38, 1.53, 3.51], [1.07, 3.46, 1.68, 3.51]];
  // the inner skin, set in along the section's normal
  const inner = st.map((p, i): [number, number, number, number] => {
    const a = st[Math.max(0, i - 1)]!, b = st[Math.min(st.length - 1, i + 1)]!;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [p[0] - ((b[1] - a[1]) / L) * D, p[1] + ((b[0] - a[0]) / L) * D, p[2], p[3]];
  });
  m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      const F = (p: readonly number[]): Vec3 => [t.X(p[2]!), p[1]!, s * p[0]!];
      const R = (p: readonly number[]): Vec3 => [t.X(p[3]!), p[1]!, s * p[0]!];
      const tri2 = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, out: Vec3) => m.facets("smokebox", [a, b, c, a, c, d], out);
      for (let i = 0; i + 1 < st.length; i++) {
        const [a, b, c, d] = [st[i]!, st[i + 1]!, inner[i]!, inner[i + 1]!];
        const out: Vec3 = [0, -(b[0] - a[0]), s * (b[1] - a[1])];
        tri2(F(a), R(a), R(b), F(b), out);
        tri2(F(c), R(c), R(d), F(d), [0, -out[1], -out[2]]);
        tri2(F(a), F(b), F(d), F(c), [1, 0.2, 0]);
        tri2(R(a), R(b), R(d), R(c), [-1, 0, 0]);
      }
      const e = st.length - 1;
      tri2(F(st[0]!), R(st[0]!), R(inner[0]!), F(inner[0]!), [0, 0, -s]);
      tri2(F(st[e]!), R(st[e]!), R(inner[e]!), F(inner[e]!), [0, 0, -s]);
      // the stays and the two hand holds
      for (const x of [1.95, 3.2]) for (const [y, z] of [[3.36, 0.7], [2.56, 0.85]] as const) m.rod("smokebox", [t.X(x), y, s * z], [t.X(x), y, s * 1.17], 0.025, 4);
      for (const [xa, xb, y, z] of [[2.15, 3.1, 3.18, 1.32], [1.42, 1.98, 2.68, 1.325]] as const) {
        t.cylX("smokebox", xa, xb, s * z, y, 0.016, 4);
        for (const x of [xa + 0.03, xb - 0.03]) t.sideBox("smokebox", s, x - 0.02, x + 0.02, y - 0.012, y + 0.012, 1.25, z);
      }
      // preserved, the works plate sits on the deflector
      if (!look.br && look.lined) stud(m, "brass", ngon(12, 1, 0, 0, 0).map(([u, v]): Vec3 => [t.X(2.45) + u * 0.14, 2.9 + v * 0.085, s * 1.312]), [0, 0, -s * 0.03]);
    }
  });
}

// --- the cab ---

/** Half the cab's roof, eave to ridge. */
const ROOF_HALF: Pt[] = [[1.36, 3.31], [1.31, 3.42], [1.19, 3.55], [0.99, 3.69], [0.72, 3.8], [0.38, 3.88], [0, CAB.ridge]];

export function cab(t: Steam, look: A3Look): void {
  const m = t.m;
  const { x0, x1, half, y0, eave } = CAB;
  const T = 0.04;
  m.scope("cab", () => {
    for (const s of [-1, 1]) {
      // the side sheet, its rear edge cut in an S over the doorway
      const sheet = (pts: Pt[]) => m.slab("paint", pts.map(([x, y]): Vec3 => [t.X(x), y, s * half]), [0, 0, -s * T]);
      const cut: Pt[] = [[12.95, eave], [12.955, 2.98], [12.99, 2.84], [13.06, 2.75], [13.15, 2.69], [x1, 2.62]];
      sheet([[x0, y0], [cut[0]![0], y0], cut[0]!, [x0, eave]]);
      for (let i = 1; i + 1 < cut.length; i++) sheet([[cut[i]![0], y0], [cut[i + 1]![0], y0], cut[i + 1]!, cut[i]!]);
      sheet([[cut[0]![0], y0], [cut[1]![0], y0], cut[1]!, [cut[0]![0], cut[1]![1]]]);
      m.scope("windows", () => {
        for (const [a, b] of [[11.75, 12.27], [12.36, 12.88]] as const) {
          const W = (g: number, r: number, z: number) => rounded(a + g, b - g, 2.58 + g, 3.22 - g, r, 2).map(([x, y]): Vec3 => [t.X(x), y, s * (half + z)]);
          face(m, "wood", W(0, 0.09, 0.003), [0, 0, s]);
          face(m, "glass", W(0.035, 0.07, 0.006), [0, 0, s]);
        }
      });
      m.scope("hand rails", () => {
        m.rod("steel", [t.X(x1 + 0.03), 1.4, s * (half - 0.02)], [t.X(x1 + 0.03), 2.6, s * (half - 0.02)], 0.018, 5);
        for (const y of [1.42, 2.58]) m.rod("steel", [t.X(x1 - 0.01), y, s * (half - 0.02)], [t.X(x1 + 0.03), y, s * (half - 0.02)], 0.014, 4);
        t.cylX("steel", 11.72, 12.9, s * (half + 0.035), 2.51, 0.013, 6);
      });
    }
    m.scope("front sheet", () => {
      const sec = mirrored([[half - 0.002, y0], [half - 0.002, eave], ...ROOF_HALF.slice(1).map(([z, y]): Pt => [z - 0.01, y - 0.015])]);
      t.section("paint", x0 + 0.002, x0 + 0.05, sec);
      // the tall spectacle glasses either side of the firebox, following the roof
      for (const s of [-1, 1]) {
        const g: Pt[] = [[1.1, 2.66], [1.28, 2.66], [1.28, 3.3], [1.15, 3.47], [0.98, 3.57], [1.04, 3.25]];
        m.slab("glass", g.map(([z, y]): Vec3 => [t.X(x0 - 0.008), y, s * z]), [-0.02, 0, 0]);
      }
    });
    m.scope("roof", () => {
      const [xa, xb, th] = [x0 - 0.05, END - 0.005, 0.03];
      const ring = mirrored(ROOF_HALF);
      for (let i = 0; i + 1 < ring.length; i++) {
        const [a, b] = [ring[i]!, ring[i + 1]!];
        const out: Vec3 = [0, a[0] - b[0], b[1] - a[1]];
        const L = Math.hypot(out[1], out[2]);
        const [dy, dz] = [(-out[1] / L) * th, (-out[2] / L) * th];
        m.slab("roof", [[t.X(xa), a[1], a[0]], [t.X(xb), a[1], a[0]], [t.X(xb), b[1], b[0]], [t.X(xa), b[1], b[0]]], [0, dy, dz]);
      }
      // the sliding ventilator on the ridge, the rain strips
      t.section("roof", 11.72, 12.62, [[-0.55, 3.8], [0.55, 3.8], [0.52, 3.9], [0.3, 3.955], [-0.3, 3.955], [-0.52, 3.9]]);
    });
    m.scope("footplate", () => {
      t.box("inside", x0 + 0.04, x1 + 0.2, 1.243, 1.276, -half + 0.05, half - 0.05);
      // the backhead with its door and gauges
      t.box("inside", x0 + 0.045, x0 + 0.35, 1.27, 3.3, -0.85, 0.85);
      t.box("black", x0 + 0.34, x0 + 0.38, 1.75, 2.1, -0.24, 0.24);
      for (const [z, y] of [[-0.45, 2.75], [0, 2.95], [0.4, 2.8]] as const) t.cylX("brass", x0 + 0.34, x0 + 0.39, z, y, 0.08, 6);
      t.box("steel", x0 + 0.34, x0 + 0.42, 2.45, 2.5, -0.5, 0.5);
    });
  });
  m.scope("numbers", () => {
    for (const s of [-1, 1]) {
      if (look.br) {
        panel(t, look, s, 11.78, 13.06, 1.42, 2.43, half);
        lettering(t, look, s, look.number, 12.42, 2.05, 0.25, half, { w: 0.165, gap: 0.045, stroke: 0.04 });
        stud(m, "brass", ngon(12, 1, 0, 0, 0).map(([u, v]): Vec3 => [t.X(12.42) + u * 0.16, 1.87 + v * 0.1, s * (half + 0.012)]), [0, 0, -s * 0.02]);
      } else {
        panel(t, look, s, 11.62, 13.12, 1.36, 2.46, half, 0.05);
        if (look.tour) arms(t, s, 12.37, 1.95, half);
        else if (look.tenderNumber) stud(m, "brass", ngon(12, 1, 0, 0, 0).map(([u, v]): Vec3 => [t.X(12.37) + u * 0.19, 1.95 + v * 0.115, s * (half + 0.012)]), [0, 0, -s * 0.02]);
        else lettering(t, look, s, look.number, 12.37, 2.0, 0.31, half, { w: 0.21, gap: 0.075, stroke: 0.056 });
      }
    }
  });
}

/** The railway's coat of arms on the cab: the shield on its ribbon, the crest above it. */
function arms(t: Steam, s: number, x: number, y: number, z: number): void {
  t.m.scope("arms", () => {
    const shape = (mt: string, d: number, pts: Pt[]) => face(t.m, mt, pts.map(([u, v]): Vec3 => [t.X(x) + s * u, y + v, s * (z + d)]), [0, 0, s]);
    shape("letter", 0.006, [[-0.17, -0.08], [-0.13, -0.15], [0.13, -0.15], [0.17, -0.08]]);
    shape("letter", 0.004, [[0, -0.12], [0.12, 0], [0.13, 0.18], [-0.13, 0.18], [-0.12, 0]]);
    shape("shadow", 0.009, [[0, -0.07], [0.095, 0.02], [0.1, 0.155], [-0.1, 0.155], [-0.095, 0.02]]);
    shape("line", 0.012, [[-0.02, -0.04], [0.02, -0.04], [0.02, 0.15], [-0.02, 0.15]]);
    shape("letter", 0.006, [[-0.07, 0.2], [0.07, 0.2], [0.04, 0.33], [-0.04, 0.33]]);
  });
}

/** Under the cab: the ash pan, the Cartazzi axle's frame, the steps and the drawbar. */
export function underCab(t: Steam): void {
  const m = t.m;
  m.scope("ash pan", () => {
    for (const s of [-1, 1]) m.slab("black", ([[10.5, 1.28], [10.5, 0.75], [10.7, 0.5], [11.5, 0.5], [11.5, 1.26]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, s * 0.98]), [0, 0, -s * 0.3]);
  });
  m.scope("rear frame", () => {
    for (const s of [-1, 1]) t.sideBox("frame", s, 11.5, 13.4, 0.96, 1.26, 0.86, 0.9);
    t.box("black", 13.2, 13.44, 0.8, 1.23, -1.2, 1.2);
    t.box("steel", 13.4, END, 0.86, 1.0, -0.12, 0.12);
  });
  m.scope("cab steps", () => {
    for (const s of [-1, 1]) {
      for (const [y, z] of [[0.48, 1.32], [0.86, 1.32]] as const) t.sideBox("black", s, 13.0, 13.38, y - 0.03, y, 1.05, z);
      for (const x of [13.01, 13.35]) t.sideBox("black", s, x, x + 0.03, 0.45, 1.26, 1.05, 1.09);
    }
  });
}

function engine(look: A3Look, board: boolean, title: string): LocoSpec {
  const { lead, coupled, trail } = A3_AXLES;
  return {
    title,
    palette: look.palette,
    heads: [0, END],
    beams: { front: false, rear: false },
    frame: { x0: 0.55, x1: 11.6, top: 1.66 },
    gear: {
      leanWheels: true,
      wheels: [
        ...lead.map((x) => ({ x, d: A3_WHEELS.lead, spokes: 10 })),
        ...coupled.map((x) => ({ x, d: A3_WHEELS.coupled, spokes: 20 })),
        { x: trail, d: A3_WHEELS.trail, spokes: 10, outsideBoxes: true },
      ],
      // three cylinders 483 x 660 mm: the outside pair drives the middle axle, the inside one is hidden
      engines: [{ coupled: [2, 3, 4], main: 3, cylinder: { x0: 1.88, x1: 2.92, y: 1.04, r: 0.29 }, crank: 0.33, phase: 0.3, valveGear: true, trunnion: { x: 5.25, y: 1.52 } }],
      cylinderZ: 1.02, reference: 2, wheelMaterial: "wheel", cylinderMat: "casing", cylinderCoverMat: "cover",
      // the flat-sided casing round cylinder and steam chest
      cylinderDressing: (m, s, c) => {
        const sec: Pt[] = ([[0.72, 0.8], [1.22, 0.8], [1.335, 0.92], [1.335, 1.5], [1.29, 1.61], [0.72, 1.61]] as Pt[]).map(([z, y]) => [s * z, y]);
        m.sweep("casing", "x", sec, c.x0 + 0.09, sec, c.x1 - 0.09);
        // the tour's cylinders and those of 1470 wear a green panel edged white
        if (look.tour || look.cylinderPanel) for (const [mt, g, d] of [["line", 0, 0.004], ["paint", 0.025, 0.008]] as const) {
          const [xa, xb] = [c.x0 + 0.2 + g, c.x1 - 0.2 - g];
          face(m, mt, [[xa, 0.97 + g, s * (1.335 + d)], [xb, 0.97 + g, s * (1.335 + d)], [xb, 1.45 - g, s * (1.335 + d)], [xa, 1.45 - g, s * (1.335 + d)]], [0, 0, s]);
        }
      },
    },
    extras: (t) => {
      boiler(t, look);
      steamPipes(t);
      runningBoard(t, look);
      splashers(t, look);
      front(t, look);
      if (look.deflectors) deflectors(t, look);
      if (board) headboard(t, look);
      cab(t, look);
      underCab(t);
    },
  };
}

// --- the corridor tender: 7.86 m from the cab to the buffer heads, wheelbase 4.877 m ---

export const A3_TENDER_AXLES = [1.373, 2.973, 4.65, 6.25] as const;
const T_HEADS = 7.86;
const BODY = { x0: 0.03, x1: 7.36, half: 1.3, y0: 1.285, side: 3.14, top: 3.42 };
/** The tender's right half section over the foot: upright to the shoulder, then turned in over the coal. */
const CORRIDOR_HALF: Pt[] = [[BODY.half, BODY.y0], [BODY.half, BODY.side], [1.27, 3.22], [1.2, 3.29], [0.94, BODY.top]];

/** The Great Northern type: narrower sides whose coping flares out under the coal rails. */
const RAILS_HALF: Pt[] = [[1.24, BODY.y0], [1.24, 2.86], [1.265, 2.95], [1.32, 3.04], [1.32, 3.1]];

/** The open rails round the coal, on their posts, and the lower coal space inside them. */
function coalRails(t: Steam, xs: number): void {
  const m = t.m;
  const x1 = BODY.x1;
  m.scope("coal rails", () => {
    for (const y of [3.17, 3.25, 3.33]) {
      for (const s of [-1, 1]) t.sideBox("black", s, 0.5, x1 - 0.02, y - 0.015, y + 0.015, 1.285, 1.31);
      t.box("black", x1 - 0.045, x1 - 0.02, y - 0.015, y + 0.015, -1.285, 1.285);
    }
    for (const s of [-1, 1]) for (const x of [0.52, 1.85, 3.2, 4.55, 5.9, 7.2]) t.sideBox("black", s, x, x + 0.04, 3.06, 3.35, 1.26, 1.286);
    for (const z of [-0.6, 0.6]) t.box("black", x1 - 0.07, x1 - 0.044, 3.06, 3.35, z - 0.02, z + 0.02);
  });
  m.scope("coal space", () => {
    t.box("tenderTop", xs + 0.02, x1 - 0.02, 2.93, 2.98, -1.24, 1.24);
    t.box("tenderTop", 5.35, 5.39, 2.97, 3.42, -1.2, 1.2);
    lathe(t, "tenderTop", 6.3, [[2.97, 0.24], [3.2, 0.24], [3.23, 0.2]], { n: 12 });
  });
}

/** The second tender's plated roof over water alone, with its two fillers. */
function waterDeck(t: Steam, xs: number): void {
  t.m.scope("water deck", () => {
    t.section("tenderTop", xs + 0.03, BODY.x1 - 0.03, mirrored([[0.945, 3.3], [0.945, 3.43], [0.7, 3.51], [0.36, 3.56], [0, 3.575]]));
    for (const x of [1.5, 6.1]) lathe(t, "tenderTop", x, [[3.5, 0.22], [3.62, 0.22], [3.65, 0.18]], { n: 12 });
  });
}

function tenderBody(t: Steam, look: A3Look, kind: string): void {
  const m = t.m;
  const rails = kind === "coalRails", water = kind === "water";
  const TENDER_HALF = rails ? RAILS_HALF : CORRIDOR_HALF;
  const B = rails ? { ...BODY, half: 1.24, side: 2.86, top: 3.1 } : BODY;
  const inner = rails ? 1.295 : 0.94;
  const xs = 0.36; // where the full height starts
  m.scope("tank", () => {
    for (const s of [-1, 1]) {
      const P = (x: number, p: Pt): Vec3 => [t.X(x), p[1], s * p[0]];
      for (let i = 0; i + 1 < TENDER_HALF.length; i++) {
        const [a, b] = [TENDER_HALF[i]!, TENDER_HALF[i + 1]!];
        face(m, i === 0 || rails ? "tender" : "tenderTop", [P(xs, a), P(B.x1, a), P(B.x1, b), P(xs, b)], [0, a[0] - b[0], s * (b[1] - a[1])]);
      }
      // the turned-in top's inner edge, down into the coal space
      face(m, "tenderTop", [P(xs, [inner, B.top]), P(B.x1, [inner, B.top]), P(B.x1, [inner, B.top - (rails ? 0.06 : 0.32)]), P(xs, [inner, B.top - (rails ? 0.06 : 0.32)])], [0, 0, -s]);
      if (rails) face(m, "tenderTop", [P(xs, [inner, 3.04]), P(B.x1, [inner, 3.04]), P(B.x1, [1.22, 2.9]), P(xs, [1.22, 2.9])], [0, 1, -s]);
      if (rails) face(m, "tenderTop", [P(xs, [1.32, B.top]), P(B.x1, [1.32, B.top]), P(B.x1, [inner, B.top]), P(xs, [inner, B.top])], [0, 1, 0]);
      // the second tender stands behind the first: no doorway, no wing
      if (water) continue;
      // the low front wing beside the cab doorway, stepped down in an S
      const wing: Pt[] = [[B.x0, 2.86], [0.24, 2.86], [0.3, 2.9], [0.335, 2.98], [xs, 3.12]];
      for (let i = 0; i + 1 < wing.length; i++) m.slab("tender", ([[wing[i]![0], B.y0], [wing[i + 1]![0], B.y0], wing[i + 1]!, wing[i]!] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, s * B.half]), [0, 0, -s * 0.04]);
      m.rod("steel", [t.X(0.12), 1.4, s * (B.half + 0.035)], [t.X(0.12), 2.75, s * (B.half + 0.035)], 0.017, 6);
    }
    const end = mirrored(TENDER_HALF);
    // the front plate with the corridor and the shovelling plate, the rear plate
    for (const [x, out] of [[xs, 1], [B.x1, -1]] as const) {
      const at = (dx: number) => end.map(([z, y]): Vec3 => [t.X(x) - out * dx, y, z]);
      if (rails) {
        // the flared section in convex parts
        for (let i = 0; i + 1 < TENDER_HALF.length; i++) {
          const [a, b] = [TENDER_HALF[i]!, TENDER_HALF[i + 1]!];
          for (const [mt, dx, o] of [["tender", 0, out], ["tenderTop", 0.004, -out]] as const) {
            const X = t.X(x) - out * dx;
            face(m, mt, [[X, a[1], -a[0]], [X, a[1], a[0]], [X, b[1], b[0]], [X, b[1], -b[0]]], [o, 0, 0]);
          }
        }
        continue;
      }
      face(m, "tender", at(0), [out, 0, 0]);
      face(m, "tenderTop", at(0.004), [-out, 0, 0]);
    }
    if (water) {
      // the corridor runs on into the first tender
      t.section("inside", 0.08, xs + 0.01, mirrored([[0.55, 1.29], [0.55, 3.2], [0.4, 3.35], [0, 3.38]]));
      return;
    }
    if (kind === "corridor") t.box("inside", xs - 0.012, xs + 0.01, 1.3, 3.05, 0.55, 1.05);
    t.box("inside", xs - 0.012, xs + 0.01, 1.5, 3.1, -0.28, 0.28);
    t.box("steel", xs - 0.2, xs + 0.01, 1.46, 1.5, -0.3, 0.3);
    for (const z of [-0.7, -0.45]) t.box("brass", xs - 0.05, xs, 1.9, 2.3, z - 0.02, z + 0.02);
  });
  if (water) waterDeck(t, xs);
  else if (rails) coalRails(t, xs);
  else m.scope("coal space", () => {
    t.box("tenderTop", xs + 0.02, B.x1 - 0.02, 3.05, 3.1, -0.945, 0.945);
    // the arched plates: before the coal, behind it and at the water filler
    const arch: Pt[] = mirrored([[0.95, 3.08], [0.95, B.top + 0.005], [0.8, 3.53], [0.55, 3.63], [0.28, 3.69], [0, 3.71]]);
    for (const [x, k] of [[0.62, 1], [5.35, 1], [6.75, 0.72]] as const) m.slab("tenderTop", arch.map(([z, y]): Vec3 => [t.X(x), y <= B.top + 0.01 ? y : B.top + 0.005 + (y - B.top - 0.005) * k, z]), [-0.03, 0, 0]);
    t.section("tenderTop", 5.37, 6.75, [[-0.945, 3.3], [0.945, 3.3], [0.6, 3.36], [-0.6, 3.36]]);
    lathe(t, "tenderTop", 6.1, [[3.3, 0.2], [3.5, 0.2], [3.53, 0.16]], { n: 12 });
  });
  if (!water) m.scope("coal", () => {
    // the heap in uneven courses
    const st: Array<[number, number, number]> = [[0.655, 3.42, 0.7], [1.3, 3.62, 0.6], [2.1, 3.56, 0.72], [2.9, 3.65, 0.55], [3.8, 3.55, 0.7], [4.6, 3.58, 0.6], [5.33, 3.36, 0.75]];
    const sec = ([, h, k]: [number, number, number]): Pt[] => rails ? [[-1.23, 2.96], [1.23, 2.96], [1.16 * k + 0.05, h - 0.17], [0.5 * k, h - 0.05], [-0.55 * k, h - 0.07], [-1.16 * k - 0.03, h - 0.18]] : [[-0.93, 3.3], [0.93, 3.3], [0.93 * k + 0.05, h - 0.09], [0.4 * k, h], [-0.45 * k, h - 0.02], [-0.93 * k - 0.03, h - 0.1]];
    for (let i = 0; i + 1 < st.length; i++) m.sweep("coal", "x", sec(st[i]!), t.X(st[i]![0]), sec(st[i + 1]!), t.X(st[i + 1]![0]), false);
  });
  m.scope("sides", () => {
    for (const s of [-1, 1]) {
      panel(t, look, s, 0.5, B.x1 - 0.13, B.y0 + 0.14, B.side - 0.09, B.half);
      const text = water ? look.waterText : look.tenderText;
      if (look.br) crest(t, s, 3.9, rails ? 2.1 : 2.25, B.half);
      else {
        // the initials alone, or over the number
        const y = (rails ? 1.98 : 2.12) + (look.tenderNumber ? 0.27 : 0);
        [...text].forEach((c, i) => lettering(t, look, s, c, 3.85 - s * (i - (text.length - 1) / 2) * (look.letterPitch ?? 1.24), y, look.tenderNumber ? 0.24 : 0.31, B.half, { w: look.tenderNumber ? 0.18 : 0.23, stroke: look.tenderNumber ? 0.046 : 0.058 }));
        if (look.tenderNumber) lettering(t, look, s, look.number, 3.85, 1.63, 0.38, B.half, { w: 0.27, gap: 0.1, stroke: 0.07 });
      }
    }
  });
}

/** British Railways' crest of 1956: the lion over a wheel in a disc, the crown over it, the name on a bar. */
function crest(t: Steam, s: number, x: number, y: number, z: number): void {
  const m = t.m;
  const P = (u: number, v: number, d: number): Vec3 => [t.X(x) + s * u, y + v, s * (z + d)];
  m.scope("crest", () => {
    const disc = (mt: string, r: number, d: number) => face(m, mt, ngon(20, r, 0, 0, 0).map(([a, b]) => P(a, b, d)), [0, 0, s]);
    face(m, "letter", [P(-0.5, -0.055, 0.004), P(0.5, -0.055, 0.004), P(0.5, 0.055, 0.004), P(-0.5, 0.055, 0.004)], [0, 0, s]);
    face(m, "plate", [P(-0.485, -0.04, 0.007), P(0.485, -0.04, 0.007), P(0.485, 0.04, 0.007), P(-0.485, 0.04, 0.007)], [0, 0, s]);
    disc("letter", 0.235, 0.01);
    disc("crest", 0.215, 0.013);
    // the lion, rampant to the left on both sides: its body, head, tail and paws; the wheel in its paws
    const shape = (mt: string, pts: Pt[]) => face(m, mt, pts.map(([u, v]) => P(u, v, 0.016)), [0, 0, s]);
    shape("letter", [[-0.02, -0.12], [0.1, -0.13], [0.11, -0.02], [0.02, 0.06], [-0.05, 0.04]]);
    shape("letter", [[-0.06, 0.05], [0.02, 0.06], [0.02, 0.13], [-0.07, 0.13]]);
    shape("letter", [[0.11, -0.02], [0.13, -0.02], [0.16, 0.1], [0.13, 0.11]]);
    shape("letter", [[-0.05, 0.03], [-0.14, 0.0], [-0.14, -0.03], [-0.03, -0.01]]);
    shape("letter", [[-0.02, -0.12], [-0.1, -0.16], [-0.02, -0.17], [0.05, -0.125]]);
    // the crown
    shape("letter", [[-0.1, 0.24], [0.1, 0.24], [0.13, 0.33], [0, 0.36], [-0.13, 0.33]]);
  });
}

/** Under the footplate: the sole plate, the outside plate frames, the long springs, the tie rod, scoop and rear beam. */
function tenderFrame(t: Steam, look: A3Look): void {
  const m = t.m;
  m.scope("footplate", () => {
    t.box(look.valance ?? "black", 0.02, BODY.x1 + 0.03, 1.235, BODY.y0 - 0.002, -1.33, 1.33);
    if (look.lined) for (const s of [-1, 1]) stripe(t, "line", s, [[0.04, 1.26], [BODY.x1, 1.26]], 1.334, 0.013);
    t.box("black", 0, 0.12, 0.8, 1.23, -1.15, 1.15);
  });
  m.scope("outside frames", () => {
    for (const s of [-1, 1]) {
      t.sideBox("frame", s, 0.1, BODY.x1 - 0.05, 0.98, 1.24, 0.87, 0.895);
      for (const x of A3_TENDER_AXLES) {
        // the horn plate round the axle box and the second, longer leaf of the spring on its hangers
        m.slab("frame", ([[x - 0.42, 0.99], [x - 0.26, 0.42], [x + 0.26, 0.42], [x + 0.42, 0.99]] as Pt[]).map(([a, b]): Vec3 => [t.X(a), b, s * 0.892]), [0, 0, -s * 0.02]);
        m.slab("rim", ([[x - 0.56, 1.06], [x - 0.3, 0.945], [x + 0.3, 0.945], [x + 0.56, 1.06], [x + 0.56, 1.1], [x - 0.56, 1.1]] as Pt[]).map(([a, b]): Vec3 => [t.X(a), b, s * 1.07]), [0, 0, -s * 0.09]);
        for (const dx of [-0.55, 0.55]) t.sideBox("black", s, x + dx - 0.03, x + dx + 0.03, 1.0, 1.24, 1.0, 1.085);
      }
      // the tie rod under the axle boxes and the steps at both ends
      t.sideBox("black", s, A3_TENDER_AXLES[0] - 0.2, A3_TENDER_AXLES[3] + 0.2, 0.36, 0.395, 1.0, 1.03);
      for (const x of A3_TENDER_AXLES) t.sideBox("black", s, x - 0.03, x + 0.03, 0.38, 0.5, 0.99, 1.04);
      for (const x of [0.2, 7.0]) {
        t.sideBox("black", s, x, x + 0.3, 0.5, 0.53, 1.05, 1.31);
        for (const dx of [0.0, 0.27]) t.sideBox("black", s, x + dx, x + dx + 0.03, 0.5, 1.24, 1.1, 1.13);
      }
    }
  });
  m.scope("rear draw gear", () => {
    const B = T_HEADS - 0.457;
    t.box(look.br ? "beam" : "black", B - 0.05, B, 0.84, 1.24, -1.3, 1.3);
    for (const z of [-0.865, 0.865]) {
      t.cylX("buffer", B, B + 0.27, z, 1.06, 0.135, 12);
      t.cylX("steel", B + 0.27, T_HEADS - 0.05, z, 1.06, 0.08, 10);
      t.cylX("steel", T_HEADS - 0.05, T_HEADS, z, 1.06, 0.215, 20);
    }
    t.box("steel", B, B + 0.3, 1.0, 1.12, -0.09, 0.09);
    t.box("steel", B + 0.24, B + 0.36, 0.9, 1.2, -0.13, 0.13);
    for (const s of [-1, 1]) t.sideBox("black", s, 7.28, 7.34, 0.14, 0.84, 0.7, 0.8);
  });
}

/** The corridor connection on the rear plate, its board of ribs, the round light beside it and the steps. */
function tenderRear(t: Steam, kind: string): void {
  const m = t.m;
  const x0 = BODY.x1;
  const corridor = kind !== "coalRails" && kind !== "highSided";
  if (corridor) m.scope("corridor connection", () => {
    const sec = (g: number): Pt[] => mirrored([[0.6 - g, 1.27 + g], [0.6 - g, 3.3 - g], [0.48 - g, 3.42 - g], [0, 3.45 - g]]);
    // the bellows in folds, the face plate, the board that closes it
    const F = 5;
    const [xa, xb] = [x0 - 0.001, x0 + 0.36];
    for (let i = 0; i < F; i++) {
      const [p, q] = [xa + ((xb - xa) * i) / F, xa + ((xb - xa) * (i + 1)) / F];
      const mid = (p + q) / 2;
      m.sweep("inside", "x", sec(0.05), t.X(p), sec(0), t.X(mid), false);
      m.sweep("inside", "x", sec(0), t.X(mid), sec(0.05), t.X(q), false);
    }
    t.section("black", xb, xb + 0.05, sec(-0.015));
    t.box("casing", xb + 0.045, xb + 0.065, 1.36, 3.28, -0.48, 0.48);
    for (const z of [-0.36, -0.12, 0.12, 0.36]) t.box("black", xb + 0.06, xb + 0.08, 1.36, 3.28, z - 0.02, z + 0.02);
  });
  m.scope("rear plate fittings", () => {
    // the round light of the corridor, on the right
    if (corridor) m.tube("steel", "x", 0.93, 2.97, 0.17, 0.13, t.X(x0) - 0.02, t.X(x0 + 0.03), 16);
    if (corridor) m.sweep("glass", "x", ngon(16, 0.135, Math.PI / 16, 0.93, 2.97), t.X(x0) - 0.01, ngon(16, 0.135, Math.PI / 16, 0.93, 2.97), t.X(x0 + 0.012));
    for (const s of [-1, 1]) {
      m.rod("steel", [t.X(x0 + 0.05), 1.4, s * 1.2], [t.X(x0 + 0.05), 2.6, s * 1.2], 0.016, 6);
      for (const y of [1.45, 2.55]) m.rod("steel", [t.X(x0 - 0.01), y, s * 1.2], [t.X(x0 + 0.05), y, s * 1.2], 0.014, 6);
    }
    for (const y of [1.65, 2.05, 2.45]) t.box("black", x0 - 0.01, x0 + 0.12, y - 0.015, y + 0.015, 0.75, 1.02);
  });
  m.scope("lamps", () => {
    // the lamp on its iron
    t.box("black", x0 - 0.01, x0 + 0.22, 1.24, 1.262, -1.2, -1.0);
    m.scope("lamp", () => {
      lathe(t, "lamp", x0 + 0.12, [[1.26, 0.07], [1.43, 0.07], [1.47, 0.04], [1.51, 0.04]], { n: 10, z: -1.1 });
      m.sweep("lampHead", "x", ngon(10, 0.05, 0, -1.1, 1.35), t.X(x0 + 0.2), ngon(10, 0.05, 0, -1.1, 1.35), t.X(x0 + 0.12));
    });
  });
}

export function tender(look: A3Look, kind: string, title: string): LocoSpec {
  return {
    title: `${title} tender`,
    palette: look.palette,
    heads: [0, T_HEADS],
    beams: { front: false, rear: false },
    frame: { x0: 0.15, x1: 7.35, top: 1.2 },
    gear: { wheels: A3_TENDER_AXLES.map((x) => ({ x, d: A3_WHEELS.tender, spokes: 12, outsideBoxes: true })), engines: [], cylinderZ: 1.02, reference: 0, wheelMaterial: "wheel" },
    extras: (t) => {
      tenderBody(t, look, kind);
      tenderFrame(t, look);
      tenderRear(t, kind);
    },
  };
}

/** What a design's parameters choose beside the unit and the livery. */
export interface A3Options { tender?: string; headboard?: string }

/** The spec of the engine or its tender. */
export function lnerA3Spec(unit: string, livery: string, o: A3Options = {}): LocoSpec {
  return gresleySpec(unit, lnerA3Look(livery), o);
}

/** The spec of any engine of the family (the A3, the A1 of gnrA1.ts) in its own look. */
export function gresleySpec(unit: string, look: A3Look, o: A3Options = {}, title = "LNER A3"): LocoSpec {
  return unit === "tender" ? tender(look, o.tender ?? "corridor", title) : engine(look, o.headboard === "flyingScotsman", title);
}

/** What the distant model is drawn from: the same outline in the kit's own terms (lodSteam.ts). */
export function lnerA3LodSpec(unit: string, livery: string, o: A3Options = {}): LocoSpec {
  return gresleyLodSpec(unit, lnerA3Look(livery), o);
}

/** The distant model's spec of any engine of the family. */
export function gresleyLodSpec(unit: string, look: A3Look, o: A3Options = {}, title = "LNER A3"): LocoSpec {
  const up = look.taller ?? 0;
  const full = gresleySpec(unit, look, o, title);
  const { extras: _, ...base } = full;
  if (unit === "tender") {
    const [rails, water] = [o.tender === "coalRails", o.tender === "water"];
    const half: Pt[] = rails ? [[1.24, 1.24], [1.24, 2.86], [1.32, 3.1]] : water ? [[BODY.half, 1.24], [BODY.half, 3.2], [0.7, 3.57]] : [[BODY.half, 1.24], [BODY.half, 3.2], [0.9, 3.42]];
    return {
      ...base,
      palette: look.br ? look.palette : { ...look.palette, beam: look.palette.black! },
      prisms: [{ name: "tank", x0: BODY.x0, x1: BODY.x1, half, mat: "tender" }],
      ...(water ? {} : { coal: rails ? { x0: 0.7, x1: 5.3, y: 3.1, half: 1.2, rise: 0.45 } : { x0: 0.7, x1: 5.3, y: 3.42, half: 0.9, rise: 0.2 } }),
      beams: { front: false, y0: 0.84, y1: 1.24, half: 1.3, length: [0, 0.457] },
    };
  }
  return {
    ...base,
    // the kit paints deflectors and cylinders in "paint": black here, the green its own
    palette: { ...look.palette, body: look.palette.paint!, paint: look.palette.casing! },
    frame: undefined,
    gear: { ...full.gear, engines: [] },
    boiler: { x0: SB.x0, x1: 11.55, y: 2.78, r: 0.96, smokebox: SB.x1 - SB.x0, paint: "body" },
    chimney: { x: 2.62, top: 3.98 + up, r: look.doubleChimney ? 0.36 : 0.28 },
    domes: look.banjo ? [] : [{ x: 6.45, top: 3.98 + up, r: 0.36, mat: "body" }],
    // the deflectors' triangles come out of the board's first step and the low dome, so that the red beam stays in the budget
    runningBoard: { profile: [[0.5, 1.36], [1.15, 1.71], ...(look.deflectors ? [] : [[4.05, 1.71]] as Pt[]), [4.8, 1.9], [9.8, 1.9], [10.6, 1.29], [13.42, 1.28]], half: BOARD_HALF, valance: VALANCE },
    cab: { mat: "body", x0: CAB.x0, x1: CAB.x1, half: [[CAB.half, CAB.y0], [CAB.half, 3.32], [0.95, 3.7], [0, CAB.ridge]], roofY: 3.32, windows: [{ x0: 11.75, x1: 12.88, y0: 2.58, y1: 3.22 }] },
    prisms: [
      { name: "cylinders", x0: 1.88, x1: 2.92, half: [[1.33, 0.78], [1.33, 1.6]], mat: "casing" },
    ],
    beams: { rear: false, y0: 0.9, y1: 1.34, half: 1.32, length: [0.457, 0] },
    ...(look.deflectors ? { deflectors: { outlines: [[[1.24, 2.46], [3.42, 2.46], [3.51, 3.45], [1.68, 3.45], [1.32, 3.2]]] as Pt[][], z: 1.27 } } : {}),
  };
}
