// The LMS Coronation class without its casing, as 6233 'Duchess of Sutherland'
// runs today: the tapered boiler with its Belpaire firebox, the big round
// smokebox between smoke deflectors, the double chimney and the tender with its
// low rear. The running gear, the tank and the tender's frames are the streamlined
// engine's (lmsCoronation.ts); drawing helpers come from the Black Five.
//
// Measured on the side photograph of 6233 (assets/lms-coronation,
// photo-6233-duchess-of-sutherland-butterley.jpg) through a plane fitted to its
// axles and corrected for the depth of each part; checked against the streamlined
// engine's cylinders, cab and tender, which agree within 0.15 m.
//
// Every length is in metres along the locomotive from its front buffer heads
// (the tender: from its own front end), y up from the rail top.
// See docs/models/uk-trains.md and docs/models/recognisable-trains.md.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { BUFFER_Y, mirrored, type Pt, type Steam } from "./steamParts.ts";
import { crest, endText, hoop, lamp, line, panel, pipe, rounded, sideText, turned, vacuumHose } from "./lmsBlackFive.ts";
import { CORONATION_AXLES, CORONATION_END, CORONATION_TANK, CORONATION_TENDER_AXLES, CORONATION_WHEELS, coronationTank, tenderFrames, tenderRear } from "./lmsCoronation.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });
const metal = (hex: string, r: number): MaterialSpec => ({ color: hex, metallic: 0.35, roughness: r });

export interface DuchessLivery {
  paint: string;
  /** The lining's outer and inner line. */
  line: string;
  edge: string;
  number: string;
  name: string;
  /** The letters of the LMS on the tender, British Railways' lion over the wheel, or its crest of 1956. */
  tender: "LMS" | "crest" | "crest1956";
  /** The lining closes with a second outer line inside the broad one (the LMS's lined black). */
  double?: boolean;
  /** The yellow stripe across the cab: barred from under the wires south of Crewe (1964). */
  stripe?: boolean;
  /** The shed's code on the smokebox door; none on the LMS engine. */
  shed?: string;
}

/** The liveries without the casing (WORLD_STEAM keys). */
export const DUCHESS_LIVERIES: Record<string, DuchessLivery> = {
  // LMS crimson lake lined in yellow and black, 6233 as preserved
  duchess: { paint: "#5d1620", line: "#dcb35a", edge: "#141315", number: "6233", name: "DUCHESS OF SUTHERLAND", tender: "LMS" },
  // British Railways' express blue of 1949, lined black and white: 46242 was among the first two
  brBlue: { paint: "#23558f", line: "#e4e3dc", edge: "#141518", number: "46242", name: "CITY OF GLASGOW", tender: "crest", shed: "66A" },
  // British Railways' green, lined orange and black: 46233
  brGreen: { paint: "#27492f", line: "#d9822e", edge: "#141513", number: "46233", name: "DUCHESS OF SUTHERLAND", tender: "crest", shed: "5A" },
  // British Railways' maroon of the London Midland Region, lined yellow and black: 46238 as photographed at Chester in 1964
  brMaroon: { paint: "#6e1f1d", line: "#d9a83c", edge: "#141315", number: "46238", name: "CITY OF CARLISLE", tender: "crest1956", shed: "12B", stripe: true },
  // the LMS's black of 1946, a broad maroon line between two fine straw ones: 6230
  lmsBlack: { paint: "#1d1e20", line: "#d9c27a", edge: "#7d1c22", number: "6230", name: "DUCHESS OF BUCCLEUCH", tender: "LMS", double: true },
  // the LMS's trial blue-grey of 1946: 6234 alone
  blueGrey: { paint: "#647b91", line: "#dcc983", edge: "#17181b", number: "6234", name: "DUCHESS OF ABERCORN", tender: "LMS" },
};

function palette(l: DuchessLivery): Record<string, MaterialSpec> {
  return {
    paint: mat(l.paint, 0.35),
    line: mat(l.line, 0.5),
    edge: mat(l.edge, 0.5),
    band: mat("#e2b04a", 0.45),
    smokebox: mat("#2a2b2e", 0.6),
    door: mat("#232427", 0.5),
    black: mat("#1c1d1f", 0.7),
    dark: mat("#101012", 0.95),
    inside: mat("#141517", 0.95),
    frame: mat("#1b1b1d", 0.75),
    wheel: mat("#1b1b1d", 0.6),
    roof: mat("#2b2c2f", 0.7),
    fitting: metal("#4b4f54", 0.5),
    trim: { color: "#c4c5c4", metallic: 0.4, roughness: 0.35 },
    headMetal: { color: "#8f8f8a", metallic: 0.4, roughness: 0.4 },
    beam: mat("#c9301f", 0.5),
    red: mat("#c3331c", 0.6),
    copper: metal("#a9633c", 0.4),
    rubber: mat("#2b2d30", 0.95),
    white: mat("#e9e8e2", 0.5),
    stripe: mat("#e6b91f", 0.5),
    crestGold: mat("#e8b41e", 0.5),
    crestRed: mat("#a3202b", 0.5),
    lampCase: mat("#e6e5dd", 0.5),
    tyre: { color: "#b5b1a4", metallic: 0.4, roughness: 0.4 },
    coal: { color: "#2a2b2e", metallic: 0.1, roughness: 0.8 },
  };
}

// --- the engine's measures ------------------------------------------------------------------------

const END = CORONATION_END;
const HALF = 1.31;
/** The beam's outer face, the front platform's height, the board's. */
const BEAM = 0.62, FP = 1.31, RB = 1.95;
/** The board: the platform, the curve up behind it, straight on to the cab. */
export const DUCHESS_BOARD: readonly Pt[] = [[BEAM, FP], [1.24, FP], [1.42, 1.36], [1.55, 1.48], [1.62, 1.64], [1.66, 1.86], [1.74, RB], [13.12, RB]];
/** The valance's upper and lower edge: along the platform, up, along the board, swept down in front of the cab and under it. */
const VALANCE: ReadonlyArray<readonly [Pt, Pt]> = [
  [[BEAM, FP], [BEAM, 1.2]], [[1.24, FP], [1.27, 1.2]], [[1.42, 1.36], [1.49, 1.27]], [[1.55, 1.48], [1.64, 1.42]], [[1.62, 1.64], [1.73, 1.62]], [[1.66, 1.86], [1.8, 1.8]], [[1.74, RB], [1.88, 1.85]],
  [[13.05, RB], [12.95, 1.85]], [[13.2, 1.86], [13.09, 1.78]], [[13.27, 1.64], [13.17, 1.6]], [[13.36, 1.44], [13.27, 1.38]], [[13.52, 1.32], [13.46, 1.23]], [[13.74, 1.27], [13.72, 1.17]], [[14.9, 1.27], [14.9, 1.17]],
];

/** The smokebox: a plain drum wider than the barrel behind it. */
export const DUCHESS_SMOKEBOX = { x0: 1.78, x1: 4.3, y: 2.905, r: 0.955 } as const;
/** The barrel: its lower side level, its crown rising 6 cm to the firebox. */
const BARREL = [{ x: 4.3, y: 2.92, r: 0.9 }, { x: 5.6, y: 2.917, r: 0.918 }, { x: 9.85, y: 2.91, r: 0.98 }];
/** Where the barrel has flared into the firebox, on the crown, and where the throat's foot ends; the cab's front. */
const FIREBOX = { x0: 10.5, x1: 13.32 } as const;
/** The Belpaire firebox's right half: upright between the wheels, square-shouldered above. */
const FIREBOX_HALF: readonly Pt[] = [[0.6, 1.9], [0.9, 2.2], [1.0, 2.55], [1.0, 2.91], [0.985, 3.4], [0.94, 3.62], [0.8, 3.79], [0.5, 3.88], [0, 3.9]];
const CHIMNEY = { x: 3.44, top: 3.99 } as const;
const DOME = { x: 8.1, top: 3.985 } as const;
const FEED = 6.05;

/** The deflector's outline: upright in front, rounded back into the top, its rear edge leaning. */
export const DUCHESS_DEFLECTOR: readonly Pt[] = [[1.26, 1.93], [3.75, 1.93], [3.96, 3.45], [2.0, 3.45], [1.74, 3.4], [1.53, 3.27], [1.38, 3.06], [1.29, 2.8]];

const CAB0 = 13.3, CAB1 = 14.9, EAVE = 3.31;
/** The cab roof's right half: the slanting side over the eave, then the arch. */
const ROOF: readonly Pt[] = [[1.345, EAVE], [0.96, 3.64], [0.7, 3.78], [0.38, 3.86], [0, 3.885]];

const RIGHT = [-72, -48, -24, 0, 16, 31, 42, 52, 66, 80];
const ANGLES = [...RIGHT.slice(3), ...RIGHT.map((a) => 180 - a).reverse(), 270, ...RIGHT.slice(0, 3).map((a) => a + 360)].map((a) => (a * Math.PI) / 180);
const N = ANGLES.length;
const round = (y: number, r: number): Ring => ANGLES.map((a) => [r * Math.cos(a), y + r * Math.sin(a)]);

function barrelAt(x: number): { y: number; r: number } {
  for (let i = 1; i < BARREL.length; i++) {
    const [a, b] = [BARREL[i - 1]!, BARREL[i]!];
    if (x > b.x) continue;
    const k = Math.max(0, (x - a.x) / (b.x - a.x));
    return { y: a.y + k * (b.y - a.y), r: a.r + k * (b.r - a.r) };
  }
  return BARREL[BARREL.length - 1]!;
}

/** The firebox's section `grow` larger, sampled at the barrel's angles so the two loft into each other. */
function belpaire(grow = 0): Ring {
  const sec = mirrored([...FIREBOX_HALF]);
  const c0 = 2.91;
  return ANGLES.map((ang) => {
    const [c, s] = [Math.cos(ang), Math.sin(ang)];
    let best = 0;
    for (let k = 0; k < sec.length; k++) {
      const [a, b] = [sec[k]!, sec[(k + 1) % sec.length]!];
      const [ax, ay, bx, by] = [a[0], a[1] - c0, b[0], b[1] - c0];
      const den = c * (by - ay) - s * (bx - ax);
      if (Math.abs(den) < 1e-12) continue;
      const t = (ax * (by - ay) - ay * (bx - ax)) / den, u = (ax * s - ay * c) / den;
      if (t > 0 && u >= -1e-9 && u <= 1 + 1e-9) best = Math.max(best, t);
    }
    return [(best + grow) * c, c0 + (best + grow) * s];
  });
}

/** A boiler band: a flat ring in `material`, left out under the boiler. */
function band(t: Steam, material: string, x: number, w: number, sec: (x: number) => Ring): void {
  const [p, q] = [sec(x), sec(x + w)];
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const a = (ANGLES[i]! + (j ? ANGLES[j]! : ANGLES[0]! + Math.PI * 2)) / 2;
    if (Math.sin(a) < -0.7) continue;
    const P = (X: number, r: Ring, k: number): Vec3 => [t.X(X), r[k]![1], r[k]![0]];
    t.m.facets(material, [P(x, p, i), P(x, p, j), P(x + w, q, j), P(x, p, i), P(x + w, q, j), P(x + w, q, i)], [0, Math.sin(a), Math.cos(a)]);
  }
}

function smokebox(t: Steam, l: DuchessLivery): void {
  const m = t.m;
  const { x0, x1, y, r } = DUCHESS_SMOKEBOX;
  const X0 = t.X(x0);
  m.scope("smokebox", () => {
    hoop(t, "smokebox", x0 + 0.06, round(y, r), x1, round(y, r), true);
    // the saddle and the inside cylinders' block under it
    t.section("black", 1.9, 4.1, mirrored([[0.5, 1.2], [0.5, 1.9], [0.62, 2.2]]));
  });
  m.scope("smokebox door", () => {
    // the broad rounded ring, the door's seat, the shallow dished door
    const R: Pt[] = [[r, -0.06], [r - 0.03, -0.01], [r - 0.09, 0.004], [0.76, 0.006]];
    for (let i = 0; i + 1 < R.length; i++) hoop(t, "smokebox", x0 - R[i]![1], round(y, R[i]![0]), x0 - R[i + 1]![1], round(y, R[i + 1]![0]));
    const D: Pt[] = [[0.76, 0.01], [0.73, 0.04], [0.45, 0.095], [0.14, 0.12]];
    for (let i = 0; i + 1 < D.length; i++) hoop(t, "door", x0 - D[i]![1], round(y, D[i]![0]), x0 - D[i + 1]![1], round(y, D[i + 1]![0]), i + 2 === D.length);
    // the hinge's upright pin on the engine's left with its two short straps
    m.rod("fitting", [X0 + 0.07, y - 0.4, -0.7], [X0 + 0.07, y + 0.42, -0.7], 0.018, 6);
    for (const dy of [-0.36, 0.38]) t.box("fitting", x0 - 0.075, x0 - 0.03, y + dy - 0.035, y + dy + 0.035, -0.8, -0.52);
    t.box("fitting", x0 - 0.05, x0, y - 0.05, y + 0.05, 0.7, 0.86);
    // the dart's boss and its two handles
    t.cylX("trim", x0 - 0.115, x0 - 0.15, 0, y, 0.1, 12);
    m.rod("trim", [X0 + 0.17, y, 0], [X0 + 0.19, y - 0.34, 0.05], 0.016, 5);
    m.rod("trim", [X0 + 0.15, y, 0], [X0 + 0.17, y - 0.27, -0.21], 0.016, 5);
    // the door's rail and the lamp iron over it
    const rail = y + 0.42;
    m.rod("fitting", [X0 + 0.15, rail, -0.5], [X0 + 0.15, rail, 0.5], 0.02, 6);
    for (const z of [-0.42, 0.42]) m.rod("fitting", [X0 + 0.03, rail, z], [X0 + 0.15, rail, z], 0.02, 5, false);
    t.box("fitting", x0 - 0.095, x0 - 0.11, y + 0.47, y + 0.63, -0.03, 0.03);
  });
  m.scope("number plate", () => {
    const f = x0 - 0.14, w = l.number.length > 4 ? 0.29 : 0.245, yc = y + 0.215;
    t.box("black", f + 0.04, f, yc - 0.075, yc + 0.075, -w, w);
    endText(t, "white", 1, l.number, f - 0.004, 0, yc - 0.056, 0.112, 0.07, 0.03, 0.024);
    if (l.shed) {
      // the shed's oval plate low on the door
      const oval = (a: number, b: number): Ring => ngon(12, 1, 0, 0, 0).map(([u, v]) => [u * a, y - 0.5 + v * b]);
      hoop(t, "white", x0 - 0.05, oval(0.11, 0.075), x0 - 0.11, oval(0.11, 0.075), true);
      hoop(t, "door", x0 - 0.1, oval(0.095, 0.06), x0 - 0.114, oval(0.095, 0.06), true);
      endText(t, "white", 1, l.shed, x0 - 0.118, 0, y - 0.525, 0.05, 0.034, 0.014, 0.011);
    }
  });
  m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      panel(t, "smokebox", s, DUCHESS_DEFLECTOR, 1.27, 0.02);
      // the strip along its foot, the two slots for a hand
      panel(t, "black", s, [[1.27, 1.935], [3.745, 1.935], [3.783, 2.2], [1.275, 2.2]], 1.276, 0.004);
      for (const [x, y1] of [[2.1, 2.98], [1.52, 2.42]] as const) panel(t, "dark", s, ngon(8, 0.055, 0, x, y1) as Pt[], 1.274, 0.003);
      // its stays to the smokebox
      for (const x of [2.3, 3.6]) m.rod("fitting", [t.X(x), 3.3, s * 0.84], [t.X(x), 3.36, s * 1.255], 0.018, 5);
    }
  });
}

function boiler(t: Steam, l: DuchessLivery): void {
  const m = t.m;
  m.scope("boiler", () => {
    for (let i = 0; i + 1 < BARREL.length; i++) hoop(t, "paint", BARREL[i]!.x, round(BARREL[i]!.y, BARREL[i]!.r), BARREL[i + 1]!.x, round(BARREL[i + 1]!.y, BARREL[i + 1]!.r));
  });
  m.scope("firebox", () => {
    // the barrel's last ring flares into the square shoulders: early on the crown, late at the throat's foot
    const last = BARREL[BARREL.length - 1]!;
    const [a, b] = [round(last.y, last.r), belpaire()];
    const len = (i: number): number => FIREBOX.x0 - last.x + 0.55 * Math.min(1, Math.max(0, (3.1 - b[i]![1]) / 1.0));
    const at = (k: number, i: number): Vec3 => {
      const e = k * k * (3 - 2 * k);
      return [t.X(last.x + k * len(i)), a[i]![1] + e * (b[i]![1] - a[i]![1]), a[i]![0] + e * (b[i]![0] - a[i]![0])];
    };
    const steps = [0, 0.3, 0.55, 0.8, 1];
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      for (let k = 0; k + 1 < steps.length; k++) m.quad("paint", at(steps[k]!, i), at(steps[k]!, j), at(steps[k + 1]!, j), at(steps[k + 1]!, i));
      m.quad("paint", at(1, i), at(1, j), [t.X(FIREBOX.x1), b[j]![1], b[j]![0]], [t.X(FIREBOX.x1), b[i]![1], b[i]![0]]);
    }
    for (const s of [-1, 1]) {
      // the row of washout plugs, the doors on the shoulder
      for (const x of [10.95, 11.35, 11.75, 12.15, 12.55, 12.95]) panel(t, "black", s, ngon(6, 0.035, 0, x, 3.3) as Pt[], 0.996, 0.02);
      for (const x of [11.8, 12.95]) turned(t, "paint", x, s * 0.72, [[0.1, 3.76], [0.06, 3.87]], 8, 0.05);
    }
  });
  m.scope("boiler bands", () => {
    const sec = (grow: number) => (x: number): Ring => { const b = barrelAt(x); return round(b.y, b.r + grow); };
    band(t, "line", 4.325, 0.02, sec(0.004));
    for (const x of [5.6, 7.2, 8.8]) band(t, "edge", x, 0.012, sec(0.003));
    band(t, "line", 13.23, 0.02, () => belpaire(0.004));
  });
  m.scope("nameplate", () => {
    const [x0, x1, y0, y1] = [6.98, 8.8, 2.86, 3.03];
    const z = barrelAt(8.8).r + 0.03;
    for (const s of [-1, 1]) {
      t.sideBox("trim", s, x0, x1, y0, y1, z - 0.09, z);
      t.sideBox("black", s, x0 + 0.014, x1 - 0.014, y0 + 0.014, y1 - 0.014, z - 0.02, z + 0.004);
      sideText(t, "trim", s, l.name, (x0 + x1) / 2, y0 + 0.04, 0.09, l.name.length > 18 ? 0.055 : 0.07, 0.026, z + 0.008, 0.015);
      if (l.name.startsWith("DUCHESS")) {
        // the crown over the name
        const k = (x: number, y: number): Vec3 => [t.X(7.89 + x), y, s * z];
        m.slab("trim", [k(-0.09, 3.06), k(0.09, 3.06), k(0.1, 3.1), k(-0.1, 3.1)], [0, 0, -s * 0.05]);
        for (const x of [-0.07, 0, 0.07]) m.slab("trim", [k(x - 0.034, 3.1), k(x + 0.034, 3.1), k(x, 3.2)], [0, 0, -s * 0.05]);
      }
    }
  });
}

function mountings(t: Steam): void {
  const m = t.m;
  m.scope("chimney", () => {
    // the double chimney: a long low oval, flared at the foot, a lip at the rim
    const crown = DUCHESS_SMOKEBOX.y + DUCHESS_SMOKEBOX.r;
    m.emit("smoke", [t.X(CHIMNEY.x), CHIMNEY.top, 0], 0.24);
    turned(t, "smokebox", CHIMNEY.x, 0, [[0.4, crown - 0.12], [0.3, crown - 0.01], [0.27, crown + 0.04], [0.27, crown + 0.08], [0.32, crown + 0.095], [0.32, crown + 0.115], [0.27, CHIMNEY.top]], 16, 0.42);
    turned(t, "dark", CHIMNEY.x, 0, [[0.2, CHIMNEY.top - 0.02], [0.2, CHIMNEY.top + 0.003]], 12, 0.42);
  });
  m.scope("dome", () => {
    const b = barrelAt(DOME.x), c = b.y + b.r;
    turned(t, "paint", DOME.x, 0, [[0.4, c - 0.13], [0.33, c - 0.01], [0.27, c + 0.055], [0.12, DOME.top]], 16, 0.42);
  });
  m.scope("top feed", () => {
    const b = barrelAt(FEED), c = b.y + b.r;
    turned(t, "paint", FEED + 0.12, 0, [[0.34, c - 0.1], [0.27, c + 0.04], [0.2, c + 0.12], [0.08, c + 0.15]], 12, 0.3);
    for (const s of [-1, 1]) {
      const on = (deg: number, off: number): Vec3 => { const a = (deg * Math.PI) / 180; return [t.X(FEED - 0.06), b.y + (b.r + off) * Math.sin(a), s * (b.r + off) * Math.cos(a)]; };
      pipe(m, "paint", [on(82, 0.06), on(64, 0.07), on(44, 0.045), on(20, 0.035), on(-10, 0.035), on(-46, 0.035)], [0.085, 0.085, 0.06, 0.045, 0.045, 0.045], 6);
    }
  });
  m.scope("safety valves", () => {
    for (const x of [12.3, 12.62]) for (const z of [-0.14, 0.14]) turned(t, "black", x, z, [[0.07, 3.86], [0.07, 3.93], [0.045, 3.96]], 6);
  });
  m.scope("handrails", () => {
    const y = 3.5;
    for (const s of [-1, 1]) {
      const z = 1.0;
      m.rod("fitting", [t.X(2.2), y, s * z], [t.X(CAB0), y, s * (z + 0.03)], 0.02, 6);
      for (const x of [2.7, 4.2, 5.4, 7.0, 8.6, 10.0]) {
        const b = x < 4.3 ? DUCHESS_SMOKEBOX : barrelAt(x);
        m.rod("fitting", [t.X(x), y - 0.03, s * (Math.sqrt(b.r ** 2 - (y - 0.03 - b.y) ** 2) - 0.03)], [t.X(x), y, s * z], 0.016, 5, false);
      }
    }
  });
  m.scope("steam pipes", () => {
    // out of the smokebox's flanks behind the deflectors, down to the cylinders
    for (const s of [-1, 1]) {
      const ring = (x: number, z: number, a: number, b: number): Ring => ngon(10, 1, 0, 0, 0).map(([u, v]) => [t.X(x) + a * u, s * z - s * b * v] as [number, number]);
      m.loft("smokebox", ring(3.2, 1.05, 0.17, 0.12), RB - 0.01, ring(3.25, 0.82, 0.17, 0.16), 2.6, true);
    }
  });
  m.scope("board fittings", () => {
    for (const s of [-1, 1]) {
      // the sand fillers leaning out over the board on their brackets
      for (const x of [5.1, 6.5, 9.0]) {
        m.slab("paint", [[t.X(x - 0.16), RB, s * 1.1], [t.X(x + 0.12), RB, s * 1.1], [t.X(x + 0.2), 2.26, s * 1.0], [t.X(x - 0.04), 2.26, s * 1.0]], [0, 0, -s * 0.03]);
        m.rod("black", [t.X(x + 0.04), 2.12, s * 0.98], [t.X(x + 0.04), 2.2, s * 1.13], 0.06, 8);
      }
      // the mechanical lubricators
      for (const x of [7.0, 7.4, 7.85]) {
        t.sideBox("black", s, x, x + 0.26, RB - 0.005, 2.17, 0.98, 1.18);
        t.cylZ("fitting", x + 0.13, 2.09, ...(s > 0 ? [1.17, 1.22] : [-1.22, -1.17]) as [number, number], 0.06, 8);
      }
      // the splashers' tops over the three drivers
      for (const x of CORONATION_AXLES.coupled) {
        const arc: Pt[] = [-0.42, -0.24, 0, 0.24, 0.42].map((d) => [x + d, 1.03 + Math.sqrt(1.09 ** 2 - d * d)]);
        panel(t, "paint", s, [[x - 0.42, RB - 0.01], [x + 0.42, RB - 0.01], ...[...arc].reverse()], 1.03, 0.44);
      }
    }
    // the ejector pipe along the driver's side
    pipe(m, "black", [[t.X(4.0), 2.52, -0.85], [t.X(4.15), 2.52, -1.02], [t.X(5.0), 2.52, -1.03]], 0.05, 6);
    t.box("copper", 5.0, 5.24, 2.42, 2.62, -1.1, -0.92);
  });
  // no daylight under the boiler: the frames' stretchers and the ashpan
  t.box("frame", 4.2, 11.1, 1.15, 2.05, -0.5, 0.5);
  t.box("frame", 11.1, 13.9, 0.62, 1.9, -0.62, 0.62);
}

/** The board's valance, the front platform with its curved apron, the oval buffers, the hook and pipes. */
function platform(t: Steam): void {
  const m = t.m;
  m.scope("valance", () => {
    for (const s of [-1, 1]) {
      const z = HALF;
      const P = ([x, y]: Pt, dz = 0): Vec3 => [t.X(x), y, s * (z - dz)];
      for (let i = 0; i + 1 < VALANCE.length; i++) {
        const [[a, b], [c, d]] = [VALANCE[i]!, VALANCE[i + 1]!];
        m.facets("paint", [P(a), P(c), P(d), P(a), P(d), P(b)], [0, 0, s]);
        m.facets("black", [P(a, 0.02), P(c, 0.02), P(d, 0.02), P(a, 0.02), P(d, 0.02), P(b, 0.02)], [0, 0, -s]);
        m.facets("paint", [P(b), P(d), P(d, 0.02), P(b), P(d, 0.02), P(b, 0.02)], [t.X(b[0] + d[0]) - t.X(a[0] + c[0]), b[1] + d[1] - a[1] - c[1], 0]);
      }
      const at = (k: number): Pt[] => VALANCE.map(([a, b]): Pt => [b[0] + k * (a[0] - b[0]), b[1] + k * (a[1] - b[1])]);
      line(t, "line", s, at(0.14), z + 0.003, 0.016);
    }
  });
  m.scope("front apron", () => {
    // the plate over the inside cylinders, curved up from the beam to the smokebox, between two edge plates
    const top: Pt[] = [[0.74, FP], [0.82, 1.42], [0.96, 1.6], [1.16, 1.78], [1.42, 1.92], [1.8, 2.0]];
    for (let i = 0; i + 1 < top.length; i++) {
      const [a, b] = [top[i]!, top[i + 1]!];
      m.quad("smokebox", [t.X(a[0]), a[1], -0.78], [t.X(a[0]), a[1], 0.78], [t.X(b[0]), b[1], 0.78], [t.X(b[0]), b[1], -0.78]);
    }
    t.box("black", 1.74, 1.78, FP - 0.02, 1.96, -0.77, 0.77);
    for (const s of [-1, 1]) {
      m.slab("black", [...top.map(([x, y]): Vec3 => [t.X(x - 0.03), y + 0.03, s * 0.8]), [t.X(1.8), FP, s * 0.8]], [0, 0, -s * 0.025]);
      // its polished edge
      for (let i = 0; i + 1 < top.length; i++) m.rod("trim", [t.X(top[i]![0] - 0.03), top[i]![1] + 0.03, s * 0.79], [t.X(top[i + 1]![0] - 0.03), top[i + 1]![1] + 0.03, s * 0.79], 0.014, 4, false);
      // the wing plate from the platform up to the deflector's foot
      t.sideBox("black", s, 1.27, 1.3, FP - 0.01, 2.0, 0.81, 1.262);
      m.rod("fitting", [t.X(1.24), 1.5, s * 1.18], [t.X(1.24), 1.8, s * 1.18], 0.012, 5);
      for (const y of [1.6, 1.78]) t.box("fitting", y === 1.6 ? 0.9 : 1.1, y === 1.6 ? 0.94 : 1.14, y - 0.03, y + 0.06, s * 0.24 - 0.04, s * 0.24 + 0.04);
    }
  });
  m.scope("buffer beam", () => {
    t.box("beam", BEAM - 0.02, BEAM + 0.03, 0.9, FP - 0.004, -1.28, 1.28);
    t.box("black", BEAM + 0.03, BEAM + 0.14, 0.94, FP - 0.05, -1.1, 1.1);
    for (const s of [-1, 1]) t.sideBox("paint", s, BEAM + 0.02, BEAM + 0.3, 0.42, 1.2, 1.24, 1.27);
    for (const s of [-1, 1]) t.sideBox("black", s, BEAM - 0.02, BEAM + 0.32, 0.4, 0.43, 1.02, 1.3);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.8635;
      const oval = (a: number, b: number): Ring => ngon(16, 1, 0, 0, 0).map(([u, v]) => [z + u * a, BUFFER_Y + v * b]);
      t.box("beam", BEAM - 0.05, BEAM, BUFFER_Y - 0.15, BUFFER_Y + 0.15, z - 0.17, z + 0.17);
      hoop(t, "beam", BEAM - 0.04, ngon(12, 0.14, 0, z, BUFFER_Y), 0.32, ngon(12, 0.115, 0, z, BUFFER_Y), true);
      t.cylX("black", 0.03, 0.33, z, BUFFER_Y, 0.085, 10);
      // the oval heads
      hoop(t, "headMetal", 0.015, oval(0.3, 0.17), 0.04, oval(0.31, 0.18), true);
      hoop(t, "headMetal", 0, oval(0.2, 0.1), 0.015, oval(0.3, 0.17), true);
    }
  });
  m.scope("front coupling", () => {
    const X = (d: number) => t.X(BEAM - d);
    t.box("black", BEAM - 0.05, BEAM, 0.95, 1.18, -0.08, 0.08);
    pipe(m, "fitting", [[X(0), 1.08, 0], [X(0.2), 1.05, 0], [X(0.28), 1.1, 0], [X(0.25), 1.18, 0]], 0.036, 5);
    for (const z of [-0.06, 0.06]) m.rod("trim", [X(0.22), 1.08, z], [X(0.18), 0.76, z], 0.018, 4);
    m.rod("fitting", [X(0.18), 0.78, 0], [X(0.14), 0.5, 0], 0.028, 5);
    m.rod("fitting", [X(0.14), 0.5, -0.12], [X(0.14), 0.5, 0.12], 0.024, 5);
  });
  vacuumHose(t, 1, BEAM, 0.27);
  m.scope("steam heating pipe", () => pipe(m, "rubber", [[t.X(BEAM - 0.04), 0.95, -0.4], [t.X(BEAM - 0.05), 0.66, -0.42], [t.X(BEAM - 0.05), 0.52, -0.56], [t.X(BEAM), 0.5, -0.78]], 0.04, 6));
  m.scope("lamps", () => { for (const s of [-1, 1]) lamp(t, 1, BEAM + 0.05, FP - 0.004, s * 1.02); });
}

function cab(t: Steam, l: DuchessLivery): void {
  const m = t.m;
  const H = 1.345, T = 0.03;
  m.scope("cab", () => {
    for (const s of [-1, 1]) {
      // the lower front corner follows the valance's sweep
      panel(t, "paint", s, [[CAB0, 1.6], [CAB0 + 0.07, 1.4], [CAB0 + 0.21, 1.285], [CAB0 + 0.44, 1.24], [CAB1, 1.24], [CAB1, EAVE + 0.01], [CAB0, EAVE + 0.01]], H, T);
      m.rod("fitting", [t.X(CAB1 + 0.05), 1.4, s * (H - 0.04)], [t.X(CAB1 + 0.05), 2.7, s * (H - 0.04)], 0.016, 5);
      for (const y of [1.42, 2.68]) m.rod("fitting", [t.X(CAB1 - 0.02), y, s * (H - 0.04)], [t.X(CAB1 + 0.05), y, s * (H - 0.04)], 0.013, 4, false);
    }
    // the front plate round the firebox, the backhead, the floor
    const wall = (d: number): Pt[] => mirrored([[H - T - 0.003 - d, 1.3 + d], [H - T - 0.003 - d, EAVE - d], ...ROOF.slice(1).map(([z, y]): Pt => [Math.max(0, z - 0.01 - d), y - 0.04 - d])]);
    t.section("paint", CAB0 + 0.004, CAB0 + T, wall(0));
    t.section("inside", CAB0 + T - 0.004, CAB0 + T + 0.012, wall(0.004));
    t.section("black", CAB0 + T + 0.006, CAB0 + 0.5, mirrored([[0.6, 1.32], [0.86, 2.2], [0.86, 3.3], [0.62, 3.55], [0, 3.6]]));
    t.box("fitting", CAB0 + 0.49, CAB0 + 0.53, 1.7, 2.0, -0.24, 0.24);
    t.box("steel", CAB0 + 0.54, CAB0 + 0.57, 2.6, 2.65, -0.42, 0.42);
    for (const [z, y] of [[-0.32, 3.1], [0, 3.2], [0.32, 3.1]] as const) t.cylX("brass", CAB0 + 0.49, CAB0 + 0.52, z, y, 0.075, 8);
    t.box("black", CAB0 + 0.04, END - 0.02, 1.25, 1.32, -(H - T - 0.015), H - T - 0.015);
    for (const s of [-1, 1]) t.sideBox("inside", s, 14.0, 14.6, 1.315, 1.95, 0.9, H - T - 0.01);
  });
  m.scope("cab roof", () => {
    const skin = 0.035, f = CAB0 - 0.04;
    for (const s of [-1, 1]) for (let i = 0; i + 1 < ROOF.length; i++) {
      const [a, b] = [ROOF[i]!, ROOF[i + 1]!], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n: Pt = [(b[1] - a[1]) / L, (a[0] - b[0]) / L];
      // the slope ends at the cab's rear edge; the arch runs on over the footplate
      const [ra, rb] = i === 0 ? [CAB1 + 0.02, END - 0.01] : [END - 0.01, END - 0.01];
      m.slab("roof", [[t.X(f), a[1], s * a[0]], [t.X(ra), a[1], s * a[0]], [t.X(rb), b[1], s * b[0]], [t.X(f), b[1], s * b[0]]], [0, -n[1] * skin, -s * n[0] * skin]);
    }
    t.box("fitting", 13.75, 14.4, 3.87, 3.905, -0.3, 0.3);
  });
  m.scope("cab windows", () => {
    for (const s of [-1, 1]) {
      for (const [a, b] of [[13.5, 13.99], [14.1, 14.6]] as const) {
        panel(t, "trim", s, rounded(a - 0.028, b + 0.028, 2.6, 3.23, 0.05, 1), H + 0.008);
        panel(t, "glass", s, [[a, 2.63], [b, 2.63], [b, 3.2], [a, 3.2]], H + 0.012);
        m.slab("glass", ([[a, 2.63], [b, 2.63], [b, 3.2], [a, 3.2]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, s * (H - T - 0.006)]), [0, 0, s * 0.012]);
      }
      t.sideBox("fitting", s, 13.46, 14.64, 2.565, 2.585, H - 0.002, H + 0.03);
      // the light in the cab's front beside the firebox
      const g: Pt[] = [[1.08, 2.72], [1.28, 2.72], [1.28, 3.25], [1.08, 3.42]];
      m.slab("glass", g.map(([z, y]): Vec3 => [t.X(CAB0) + 0.01, y, s * z]), [-0.02, 0, 0]);
    }
  });
  m.scope("cab lining and number", () => {
    for (const s of [-1, 1]) {
      // the lining runs round the whole side sheet, its lower front corner a wide curve
      const p: Pt[] = [[13.36, 3.27], [13.36, 1.82], [13.39, 1.62], [13.48, 1.46], [13.63, 1.36], [13.8, 1.33], [14.84, 1.33], [14.84, 3.27]];
      line(t, "line", s, p, H + 0.004, 0.018);
      line(t, "edge", s, p, H + 0.004, 0.028, { shift: 0.026 });
      if (l.double) line(t, "line", s, p, H + 0.004, 0.014, { shift: 0.049 });
      // the stripe runs up toward the front behind the number
      if (l.stripe) panel(t, "stripe", s, [[14.64, 1.42], [14.78, 1.42], [13.6, 2.44], [13.46, 2.44]], H + 0.003, 0.003);
      const five = l.number.length > 4;
      // over the stripe the figures stand higher, in cream
      sideText(t, l.stripe ? "white" : "band", s, l.number, 14.1, l.stripe ? 2.22 : 1.9, five ? 0.21 : 0.29, five ? 0.13 : 0.19, five ? 0.055 : 0.07, H + 0.006, five ? 0.036 : 0.046);
    }
  });
  m.scope("injectors and steps", () => {
    for (const s of [-1, 1]) {
      t.cylZ("copper", 13.6, 0.72, ...(s > 0 ? [0.95, 1.2] : [-1.2, -0.95]) as [number, number], 0.12, 8);
      m.rod("copper", [t.X(13.6), 0.72, s * 1.08], [t.X(14.25), 0.62, s * 1.08], 0.038, 6);
      t.sideBox("black", s, 14.4, 14.8, 0.43, 1.27, 1.14, 1.165);
      for (const y of [0.42, 0.78]) t.sideBox("fitting", s, 14.38, 14.82, y, y + 0.03, 1.1, 1.32);
      // the exhaust injector's steam pipe along under the board
      pipe(m, "black", [[t.X(9.0), 1.78, s * 1.2], [t.X(12.0), 1.76, s * 1.2], [t.X(12.45), 1.66, s * 1.2], [t.X(13.1), 1.42, s * 1.18]], 0.045, 6);
    }
  });
}

/** The casing round cylinder and valve chest, lined, on the engine's own turning unit. */
function dressing(m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void {
  const X = (x: number) => c.x1 + CYL.x0 - x;
  const R = (z: number, y: number): [number, number] => [s * z, y];
  const sec: Ring = [R(0.62, 0.8), R(1.0, 0.79), R(1.18, 0.85), R(1.27, 0.97), R(1.295, 1.12), R(1.295, 1.42), R(1.26, 1.6), R(1.17, 1.72), R(1.0, 1.77), R(0.62, 1.77)];
  const [a, b] = [2.62, 3.45];
  m.sweep("paint", "x", sec, X(b), sec, X(a));
  for (const x of [a + 0.03, b - 0.045]) for (let i = 1; i + 2 < sec.length; i++) {
    const [p, q] = [sec[i]!, sec[i + 1]!], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const o: Pt = [(s * (q[1] - p[1])) / L, (-s * (q[0] - p[0])) / L];
    const P = (e: [number, number], dx: number): Vec3 => [X(x + dx), e[1] + o[1] * 0.004, e[0] + o[0] * 0.004];
    m.facets("line", [P(p, 0), P(q, 0), P(q, 0.015), P(p, 0), P(q, 0.015), P(p, 0.015)], [0, o[1], o[0]]);
  }
  // the round covers ahead and the valve chest's ends
  m.sweep("smokebox", "x", ngon(14, 0.24, 0, c.z, c.y), X(2.5), ngon(14, 0.24, 0, c.z, c.y), X(a) + 0.01);
  const vy = c.y + 0.47;
  for (const [p, q] of [[2.36, a + 0.01], [b - 0.01, 3.68]] as const) m.sweep("smokebox", "x", ngon(12, 0.17, 0, c.z, vy), X(q), ngon(12, 0.17, 0, c.z, vy), X(p));
  m.rod("brass", [X(2.5), c.y - 0.1, s * 1.14], [X(2.42), c.y - 0.1, s * 1.14], 0.04, 6);
}

const CYL = { x0: 2.55, x1: 3.5, y: 1.07, r: 0.25 };

function engine(l: DuchessLivery): LocoSpec {
  const A = CORONATION_AXLES, W = CORONATION_WHEELS;
  return {
    title: "LMS Coronation",
    palette: palette(l),
    heads: [0, END],
    beams: { front: false, y0: 0.78, y1: 1.12, length: [0.62, 0.16], half: 1.1 },
    runningBoard: { profile: [...DUCHESS_BOARD], half: HALF - 0.025, valance: 0, mat: "black" },
    frame: { x0: 1.1, x1: 14.4, top: 1.3 },
    bogies: [{ x0: A.trail - 0.74, x1: A.trail + 0.74, y: 0.64 }],
    gear: {
      wheels: [
        ...A.lead.map((x) => ({ x, d: W.lead, spokes: 10 })),
        ...A.coupled.map((x) => ({ x, d: W.driver, spokes: 20 })),
        { x: A.trail, d: W.trail, spokes: 11, outsideBoxes: true },
      ],
      // the outside pair of the four cylinders, driving the middle axle
      engines: [{ coupled: [2, 3, 4], main: 3, cylinder: CYL, crank: 0.3556, phase: 0.3, valveGear: true }],
      cylinderZ: 1.0, reference: 3, wheelMaterial: "wheel", leanWheels: true, noBuriedFaces: true, cylinderMat: "smokebox", cylinderCoverMat: "smokebox",
      cylinderDressing: dressing,
    },
    extras: (t) => {
      smokebox(t, l);
      boiler(t, l);
      mountings(t);
      platform(t);
      cab(t, l);
    },
  };
}

// --- the tender --------------------------------------------------------------------------------------

const T = CORONATION_TANK;
const T_FOOT = 1.2, T_LOW = 2.67;
/** The side sheet's outline: the hollow curve up behind the cab, level along the coal, down again to the low rear. */
export const DUCHESS_TENDER_SIDE: { front: readonly Pt[]; rear: readonly Pt[] } = {
  front: [[0.14, 2.62], [0.36, 2.72], [0.5, 2.86], [0.6, 3.02], [0.72, 3.16]],
  rear: [[5.86, 3.16], [5.9, 3.0], [6.02, 2.83], [6.2, 2.71], [6.42, T_LOW]],
};
/** The turned-in top: half width, height, its front and rear edge. */
const TURN = [{ z: T.half, y: 3.16, a: 0.72, b: 5.86 }, { z: 1.27, y: 3.25, a: 0.8, b: 5.87 }, { z: 0.93, y: 3.64, a: 1.12, b: 5.92 }];

/** British Railways' crest of 1956: the lion with the wheel rising from a crown, in a ring between two bars of name. */
function crest1956(t: Steam, s: number, x: number, z: number): void {
  const Y = 2.1;
  const put = (mt: string, o: readonly Pt[], k: number) => panel(t, mt, s, o.map(([u, v]): Pt => [x - u, Y + v]), z + k * 0.002, 0.002);
  const disc = (r: number, u = 0, v = 0, n = 16): Pt[] => ngon(n, r, 0, u, v) as Pt[];
  put("crestGold", [[-0.46, -0.052], [0.46, -0.052], [0.46, 0.052], [-0.46, 0.052]], 0);
  put("crestRed", [[-0.445, -0.037], [0.445, -0.037], [0.445, 0.037], [-0.445, 0.037]], 1);
  // each word reads the way the side is read
  for (const [word, k] of [["BRITISH", 1], ["RAILWAYS", -1]] as const) sideText(t, "white", s, word, x + s * k * 0.315, Y - 0.024, 0.048, 0.024, 0.009, z + 0.006, 0.0065);
  put("crestGold", disc(0.2), 2);
  put("crestRed", disc(0.18), 3);
  // the crown, the lion's body, head and tail over it, the wheel in its paws
  put("crestGold", [[-0.1, -0.13], [0.1, -0.13], [0.12, -0.05], [0.06, -0.075], [0, -0.035], [-0.06, -0.075], [-0.12, -0.05]], 4);
  put("crestGold", [[-0.085, -0.03], [0.05, -0.03], [0.045, 0.06], [-0.05, 0.07]], 4);
  put("crestGold", [[0, 0.055], [0.07, 0.05], [0.075, 0.115], [0.02, 0.135], [-0.02, 0.1]], 5);
  put("crestGold", [[-0.13, 0.0], [-0.075, 0.0], [-0.09, 0.09], [-0.12, 0.09]], 4);
  put("white", disc(0.042, 0.105, 0.015, 10), 5);
  put("crestRed", disc(0.024, 0.105, 0.015, 8), 6);
}

function tenderBody(t: Steam, l: DuchessLivery): void {
  const m = t.m;
  const H = T.half, thick = 0.028, end = T.back;
  m.scope("tender sides", () => {
    for (const s of [-1, 1]) {
      const { front, rear } = DUCHESS_TENDER_SIDE;
      const strips = [...front, ...rear, [end, T_LOW] as Pt];
      panel(t, "paint", s, [[T.x0, T_FOOT], [end, T_FOOT], [end, 2.6], [T.x0, 2.6]], H, thick);
      panel(t, "paint", s, [[T.x0, 2.6], [front[0]![0], 2.6], front[0]!], H, thick);
      for (let i = 0; i + 1 < strips.length; i++) {
        const [p, q] = [strips[i]!, strips[i + 1]!];
        panel(t, "paint", s, [[p[0], 2.6], [q[0], 2.6], q, p], H, thick);
      }
      for (let i = 0; i + 1 < TURN.length; i++) {
        const [p, q] = [TURN[i]!, TURN[i + 1]!], L = Math.hypot(q.z - p.z, q.y - p.y);
        const n: Pt = [(q.y - p.y) / L, (p.z - q.z) / L];
        m.slab("paint", [[t.X(p.a), p.y, s * p.z], [t.X(p.b), p.y, s * p.z], [t.X(q.b), q.y, s * q.z], [t.X(q.a), q.y, s * q.z]], [0, -n[1] * thick, -s * n[0] * thick]);
      }
      // the angle along the foot
      t.sideBox("black", s, T.x0, end + 0.04, T_FOOT - 0.05, T_FOOT + 0.01, 1.0, H + 0.012);
      for (const [x, y1] of [[0.24, 2.5], [6.46, 2.38]] as const) {
        m.rod("black", [t.X(x), 1.5, s * (H + 0.05)], [t.X(x), y1, s * (H + 0.05)], 0.018, 6);
        for (const y of [1.52, y1 - 0.02]) m.rod("black", [t.X(x), y, s * (H - 0.01)], [t.X(x), y, s * (H + 0.05)], 0.014, 5);
      }
      // the lining follows the outline
      const p: Pt[] = [[0.2, 1.29], [6.67, 1.29], [6.67, 2.6], [6.4, 2.6], [6.16, 2.645], [5.96, 2.78], [5.83, 2.97], [5.79, 3.12], [0.76, 3.12], [0.66, 2.98], [0.55, 2.81], [0.39, 2.65], [0.2, 2.56]];
      line(t, "line", s, p, H + 0.004, 0.018, { closed: true });
      line(t, "edge", s, p, H + 0.004, 0.028, { closed: true, shift: 0.026 });
      if (l.double) line(t, "line", s, p, H + 0.004, 0.014, { closed: true, shift: 0.049 });
    }
  });
  m.scope("tender rear plates", () => {
    // the coal space's sloping sides seen over the low rear, the vents' pipes bent over the tank
    for (const s of [-1, 1]) {
      pipe(m, "black", [[t.X(5.36), 3.5, s * 0.72], [t.X(5.8), 3.52, s * 0.72], [t.X(6.2), 3.3, s * 0.72], [t.X(6.45), 2.9, s * 0.72], [t.X(6.47), 2.6, s * 0.72]], 0.045, 6);
    }
    // the heap stands on the coal space's floor: nothing shows through under its edge
    t.box("black", 0.345, 5.295, 2.41, 3.3, -1.1, 1.1);
    t.box("black", 6.76, 6.9, T_FOOT - 0.05, T_FOOT, -1.26, 1.26);
  });
  if (l.tender === "crest") {
    m.scope("crest", () => { for (const s of [-1, 1]) crest(t, s, 3.35, H + 0.004); });
  } else if (l.tender === "crest1956") {
    m.scope("crest", () => { for (const s of [-1, 1]) crest1956(t, s, 3.35, H + 0.004); });
  } else {
    m.scope("tender lettering", () => {
      for (const s of [-1, 1]) "LMS".split("").forEach((c, i) => sideText(t, "band", s, c, 3.3 - s * (i - 1) * 1.49, 1.99, 0.36, 0.26, 0.05, H + 0.006, 0.058));
    });
  }
}

function tender(l: DuchessLivery): LocoSpec {
  return {
    title: "LMS Coronation tender",
    palette: palette(l),
    heads: [0, T.end],
    beams: { rear: false, y0: 0.78, y1: 1.12, length: [0.16, 0.57], half: 1.1 },
    frame: { x0: 0.2, x1: T.beam - 0.1, top: 1.1 },
    gear: { wheels: CORONATION_TENDER_AXLES.map((x) => ({ x, d: CORONATION_WHEELS.tender, spokes: 12, outsideBoxes: true })), engines: [], cylinderZ: 1.0, reference: 0, wheelMaterial: "wheel" },
    extras: (t) => {
      tenderBody(t, l);
      coronationTank(t, false);
      tenderRear(t);
      tenderFrames(t);
    },
  };
}

export const isDuchess = (key: string): boolean => key in DUCHESS_LIVERIES;

/** The engine's or tender's spec without the casing, by the `unit` and `livery` parameters' values. */
export function duchessSpec(unit: string, key: string): LocoSpec {
  return unit === "tender" ? tender(DUCHESS_LIVERIES[key]!) : engine(DUCHESS_LIVERIES[key]!);
}

/** The spec its distant model is drawn from: the same outline in the kit's own shapes. */
export function duchessLodSpec(unit: string, key: string): LocoSpec {
  const s = duchessSpec(unit, key);
  if (unit === "tender") {
    return {
      ...s,
      prisms: [
        { name: "tank", x0: T.x0, x1: T.back, half: [[T.half, 1.15], [T.half, T_LOW]] },
        { name: "side sheets", x0: 0.6, x1: 5.95, half: [[T.half, T_LOW], [T.half, 3.18], [0.93, 3.64]] },
      ],
      coal: { x0: 0.7, x1: 5.3, y: 3.64, half: 0.9, rise: 0.12 },
    };
  }
  const S = DUCHESS_SMOKEBOX;
  return {
    ...s,
    beams: { rear: false, y0: 0.9, y1: FP, length: [BEAM, 0.16], half: 1.28 },
    boiler: { x0: S.x0, x1: FIREBOX.x0, y: 2.91, r: 0.93, smokebox: S.x1 - S.x0 },
    chimney: { x: CHIMNEY.x, top: CHIMNEY.top, r: 0.3 },
    domes: [{ x: DOME.x, top: DOME.top, r: 0.28, len: 0.95 }],
    runningBoard: { profile: [[BEAM, FP], [1.4, FP], [1.72, RB], [CAB0, RB]], half: HALF, valance: 0.1 },
    prisms: [{ name: "firebox", x0: FIREBOX.x0, x1: CAB0, half: [[0.95, RB], [1.0, 3.4], [0.6, 3.88]] }],
    cab: { x0: CAB0, x1: CAB1, half: [[1.345, 1.27], [1.345, EAVE], [0.8, 3.82]], roofY: EAVE, windows: [{ x0: 13.5, x1: 14.6, y0: 2.63, y1: 3.2 }] },
    deflectors: { outlines: [[...DUCHESS_DEFLECTOR]], z: 1.25, lodMat: "smokebox" },
    gear: { ...s.gear, engines: [] },
  };
}
