// The CSD 475.1 "Slechticna" (2'D1' h2, Skoda 1947-1950) as the preserved 475.179 of
// Decin runs it: black, lined in red, red wheels in grey tyres, a big red star on the
// smokebox door inside the white ring, deflectors that reach from the front platform to
// the boiler's crown and fold in over it, a white edge along the board. Drawn on the
// steam kit's running gear (steamLoco.ts, steamGear.ts) with a body of its own; the
// fittings its sister classes share are csdSteamParts.ts, the tender is csd475Tender.ts.
//
// No dimensioned drawing was found. Measured on nine photographs of 475.179 whose
// cameras were solved together (assets/steam-475-1/SOURCES.md), scaled by the published
// 24,800 mm over the buffers with the tender and 1,750 mm drivers; good to 3 - 5 cm:
//   axles 1.87, 4.07, 5.72, 7.62, 9.52, 11.42 and 14.17 m; smokebox ring 2.1, radius 1.0,
//   axis 3.19; star 0.55 to a point, plate 0.53 x 0.20 at 2.66; deflectors from the toe
//   (1.52, 1.22) to 5.2 - 5.4, fold 3.47 at 1.48 out, crown 4.34; domes 6.42, 7.87, 9.19;
//   board 2.55 - 13.24 at 2.68; cylinder casing 2.62 - 3.5; cab 13.25 - 14.93, eave 3.68.
// See docs/models/recognisable-steam.md.
//
// Every length is in metres along the locomotive from its front buffer heads,
// y up from the rail top, z to its right.

import { beamLamp, couplingAndHose, csdNumberPlate, csdPalette, doorX, frontLadder, grabRail, handWheel, hoopRail, makersPlate, onEnd, redStar, roundBuffers, roundDome, skodaRoundel, topHeadlight, turboGenerator, type SmokeboxDoor } from "./csdSteamParts.ts";
import { csd475Tender, csd475TenderLod } from "./csd475Tender.ts";
import { hoop, line, lying, onSide, panel, pipe, sheet, sideText, turned, type Place } from "./fr241pParts.ts";
import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";

export const CSD475_NUMBER = "475.179";

const LEAD = [1.87, 4.07];
const COUPLED = [5.72, 7.62, 9.52, 11.42];
const TRAIL = 14.17;
/** The joint to the tender, where the cab's roof ends (on the engine it laps a little further over the tender). */
export const CSD475_JOINT = 15.72;

const BEAM = 0.62;
const PLATFORM = 1.25;
/** The running board: from the deflector's knee to the cab, its white edge. */
const BOARD = { x0: 2.55, x1: 13.25, y: 2.68, edge: 0.11, half: 1.48 };

const DOOR: SmokeboxDoor = { x: 2.1, y: 3.19, ring: 1.0, r: 0.88, dish: 0.2 };
const AXIS = 3.17;
const R = 1.0;
/** Where the smokebox ends and the lagged boiler begins. */
const LAG = 4.7;
const N = 24;
const circle = (r: number, y = AXIS): Ring => ngon(N, r, 0, 0, y);
/** The boiler's half width at height y. */
const skin = (y: number): number => Math.sqrt(Math.max(0.01, R * R - (y - AXIS) ** 2));

/** The colours of the engine and its tender. */
export const CSD475_PAINT = "#26282b";
export const CSD475_COLOURS: Record<string, MaterialSpec> = {
  paint: { color: CSD475_PAINT, roughness: 0.32 },
  works: { color: "#2c2e31", roughness: 0.45 },
  rod: { color: "#7d7b76", metallic: 0.35, roughness: 0.45 },
  beam: { color: "#bd2f2a", roughness: 0.5 },
  steps: { color: "#c4282b", roughness: 0.5 },
  lagging: { color: "#7d7565", roughness: 0.85 },
  coal: { color: "#121212", roughness: 1 },
};

// --- the front ----------------------------------------------------------------------------------

function smokebox(t: Steam): void {
  const m = t.m;
  const o = DOOR;
  const c = (k: number) => circle(k, o.y);
  m.scope("smokebox ring", () => {
    hoop(t, "smokebox", o.x + 0.14, c(o.ring), o.x, c(o.ring - 0.01));
    hoop(t, "smokebox", o.x, c(o.ring - 0.01), o.x, c(o.r - 0.03));
  });
  m.scope("smokebox door", () => {
    const rows = [1, 0.93, 0.7, 0.36];
    hoop(t, "door", o.x + 0.01, c(o.r), doorX(o, o.r), c(o.r));
    for (let i = 0; i + 1 < rows.length; i++) hoop(t, "door", doorX(o, rows[i]! * o.r), c(rows[i]! * o.r), doorX(o, rows[i + 1]! * o.r), c(rows[i + 1]! * o.r), i + 2 === rows.length);
    const on = (off: number): Place => ([z, y]) => [t.X(doorX(o, Math.hypot(z, y - o.y)) - off), y, z];
    // the white ring the star stands in, the two white hinge straps on the engine's left
    line(t, "white", on(0.012), [1, 0, 0], ngon(24, 0.435, 0, 0, 3.23) as Pt[], 0.062, { closed: true });
    for (const y of [2.8, 3.59]) {
      const w = 0.032;
      m.slab("white", ([[-0.43, y - w], [-0.87, y - w], [-0.87, y + w], [-0.43, y + w]] as Pt[]).map(on(0.03)), [-0.03, 0, 0]);
    }
    m.rod("strap", [t.X(o.x - 0.05), 2.68, -0.88], [t.X(o.x - 0.05), 3.72, -0.88], 0.032, 6);
    // the long white rail bent round the engine's right side of the door
    const run: Array<[number, number, number]> = [];
    for (let i = 0; i <= 12; i++) { const a = ((56 - i * 18) * Math.PI) / 180; run.push([doorX(o, 0.8) - 0.05, o.y + 0.8 * Math.sin(a), 0.8 * Math.cos(a)]); }
    pipe(t, "white", run, 0.019, 4);
    for (const i of [0, 4, 8, 12]) { const p = run[i]!; m.rod("white", [t.X(p[0]), p[1], p[2]], [t.X(p[0] + 0.09), p[1], p[2]], 0.014, 4, false); }
  });
  m.scope("smokebox", () => {
    hoop(t, "smokebox", o.x + 0.14, circle(0.97, o.y), LAG + 0.02, circle(0.97));
    // the saddle over the cylinders
    t.box("grey", 2.2, 4.1, 1.5, 2.4, -0.58, 0.58);
  });
  m.scope("front marks", () => {
    redStar(t, 1, doorX(o, 0) - 0.02, 3.23, 0, 0.55);
    csdNumberPlate(t, { end: 1, x: doorX(o, 0.45) - 0.02 }, 2.66, CSD475_NUMBER, { w: 0.53, h: 0.2 });
    // the locking wheel in the star's middle: five holes and the handle
    const x = doorX(o, 0) - 0.075;
    hoop(t, "star", x + 0.05, ngon(14, 0.17, 0, 0, 3.23), x, ngon(14, 0.16, 0, 0, 3.23), true);
    for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + (i * Math.PI * 2) / 5; sheet(t, "inside", onEnd(t, 1, x, 0.003), ngon(6, 0.034, 0, 0.1 * Math.cos(a), 3.23 + 0.1 * Math.sin(a)) as Pt[], [1, 0, 0]); }
    m.rod("starDark", [t.X(x - 0.03), 3.23, 0], [t.X(x - 0.03), 3.12, 0.07], 0.018, 4);
    m.rod("starDark", [t.X(x), 3.23, 0], [t.X(x - 0.05), 3.23, 0], 0.03, 6);
  });
  const [lx, ly, r] = [1.56, 4.1, 0.185];
  topHeadlight(t, 1, lx, ly, 0, r);
  m.scope("headlight numbers", () => {
    // the housing's white windows, lit at night, with the number
    for (const s of [-1, 1]) {
      const z = r * 0.98 + 0.008;
      sheet(t, "white", onSide(t, s, z), [[lx + 0.19, ly - 0.075], [lx + 0.38, ly - 0.075], [lx + 0.38, ly + 0.075], [lx + 0.19, ly + 0.075]], [0, 0, s]);
      sideText(t, "black", s, "475179", lx + 0.285, ly - 0.03, 0.06, 0.022, 0.007, z + 0.004, 0.009);
    }
  });
  pipe(t, "black", [[1.86, 3.96, -0.1], [1.84, 3.9, -0.3], [1.88, 3.72, -0.52], [1.97, 3.64, -0.74]], 0.013, 3);
}

/** The deflectors: the fold's height and how far out it stands. */
const FOLD: Pt = [3.47, 1.48];
/** The folded sheet leaning in over the boiler: (height, out). */
const LEAN: Pt[] = [FOLD, [4.15, 1.08], [4.34, 0.87]];
/** The flat sheet: toe on the platform, knee at the board, the fold over it, in two convex pieces. */
const TOE: Pt[] = [[1.5, 1.22], [1.64, 1.22], [2.55, 2.69], [1.69, 2.69]];
const PLATE: Pt[] = [[1.69, 2.69], [5.12, 2.69], [5.22, 3.47], [1.79, 3.47]];
const STRIPS: Pt[][] = [
  [[1.79, 3.47], [5.22, 3.47], [5.4, 4.15], [2.18, 4.15], [2.0, 3.99], [1.87, 3.77]],
  [[2.18, 4.15], [5.4, 4.15], [5.43, 4.33], [4.2, 4.34], [3.2, 4.32], [2.5, 4.25]],
];

function deflectors(t: Steam): void {
  const m = t.m;
  const zAt = (y: number): number => {
    if (y <= FOLD[0]) return FOLD[1];
    const [a, b] = y <= LEAN[1]![0] ? [LEAN[0]!, LEAN[1]!] : [LEAN[1]!, LEAN[2]!];
    return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  };
  m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      // the flat sheet, black within
      for (const o of [TOE, PLATE]) {
        m.slab("paint", o.map(onSide(t, s, FOLD[1])), [0, 0, -s * 0.016]);
        sheet(t, "black", onSide(t, s, FOLD[1] - 0.022), o, [0, 0, -s]);
      }
      const lean = (i: number, off: number): Place => {
        const [a, b] = [LEAN[i]!, LEAN[i + 1]!];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n: Pt = [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
        return ([x, y]) => [t.X(x), y + off * n[0], s * (zAt(y) + off * n[1])];
      };
      STRIPS.forEach((o, i) => {
        const [a, b] = [LEAN[i]!, LEAN[i + 1]!];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n: Vec3 = [0, (a[1] - b[1]) / l, (s * (b[0] - a[0])) / l];
        m.slab("paint", o.map(lean(i, 0)), [0, -n[1] * 0.016, -n[2] * 0.016]);
        sheet(t, "black", lean(i, -0.0175), o, [0, -n[1], -n[2]]);
      });
      // the red line inside the edges: round the flat sheet, up the leaning one's ends
      const at = onSide(t, s, FOLD[1] + 0.005);
      line(t, "lining", at, [0, 0, s], [[1.845, 3.45], [1.6, 1.33], [2.5, 2.775], [5.075, 2.775], [5.165, 3.45]], 0.02);
      line(t, "lining", lean(0, 0.006), [0, 0.5, s], [[1.85, 3.49], [1.93, 3.76], [2.06, 3.95], [2.2, 4.08]], 0.02);
      line(t, "lining", lean(0, 0.006), [0, 0.5, s], [[5.17, 3.49], [5.34, 4.12]], 0.02);
      // the sheet's thin white lower edge
      line(t, "white", at, [0, 0, s], [[1.65, 1.24], [2.54, 2.67]], 0.016);
      skodaRoundel(t, s, 3.04, 3.28, FOLD[1], 0.17);
      // three pairs of bolts on the leaning sheet where the stays reach it
      const bolts: Vec3[] = [];
      for (const x of [2.45, 3.62, 4.9]) for (const y of [3.86, 4.0]) {
        const d = 0.02;
        const q = ([[x - d, y - d], [x + d, y - d], [x + d, y + d], [x - d, y + d]] as Pt[]).map(lean(0, 0.006));
        bolts.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
      }
      m.facets("fitting", bolts, [0, 0.5, s]);
      for (const x of [2.45, 3.62, 4.9]) {
        m.rod("strap", [t.X(x), 3.9, s * (zAt(3.9) - 0.012)], [t.X(x), 3.72, s * (skin(3.72) - 0.05)], 0.018, 4, false);
        m.rod("strap", [t.X(x), 2.95, s * (FOLD[1] - 0.012)], [t.X(x), 2.95, s * (skin(2.95) - 0.05)], 0.018, 4, false);
      }
      // the slanting red rail on the inner face
      grabRail(t, "lining", [2.38, 3.42, s * 1.4], [1.95, 2.55, s * 1.4], [0, 0, s * 0.07], 0.017);
    }
  });
}

function front(t: Steam): void {
  const m = t.m;
  m.scope("apron", () => {
    // the sheet rising from the platform to the smokebox
    const p: Pt[] = [[1.12, PLATFORM], [1.36, 1.58], [1.6, 1.92], [1.8, 2.2], [1.96, 2.44]];
    for (let i = 0; i + 1 < p.length; i++) {
      const [a, b] = [p[i]!, p[i + 1]!];
      const ring: Ring = [[t.X(a[0]), a[1]], [t.X(b[0]), b[1]], [t.X(b[0]), 1.2], [t.X(a[0]), 1.2]];
      m.sweep("black", "z", ring, -0.57, ring, 0.57);
    }
    t.box("black", 1.9, 2.25, 1.2, 2.32, -0.565, 0.565);
    // the tread over it on its brackets, the seam and the grip of the hatch
    t.box("strap", 1.42, 1.72, 1.945, 1.97, -0.42, 0.42);
    for (const z of [-0.36, 0.34]) m.slab("black", [[t.X(1.46), 1.95, z], [t.X(1.7), 1.95, z], [t.X(1.6), 1.8, z]], [0, 0, 0.02]);
    const k = (y: number, off: number): number => t.X(1.12 + ((y - 1.25) / 0.67) * 0.48) + off;
    line(t, "strap", ([z, y]) => [k(y, 0.004), y, z], [1, 0.7, 0], [[-0.55, 1.72], [0.55, 1.72]], 0.014);
    m.slab("inside", [[k(1.51, 0.006), 1.51, -0.13], [k(1.51, 0.006), 1.51, 0.13], [k(1.57, 0.006), 1.57, 0.13], [k(1.57, 0.006), 1.57, -0.13]], [-0.01, 0, 0]);
  });
  m.scope("buffer beam", () => {
    t.box("beam", BEAM, 0.87, 0.88, PLATFORM - 0.004, -1.06, 1.06);
    t.box("frame", 0.86, 2.3, 0.9, 1.19, -0.56, 0.56);
    const heads: Vec3[] = [];
    for (const z of [-0.62, -0.5, -0.36, -0.2, 0.2, 0.36, 0.5, 0.62]) for (const y of [0.92, 1.15]) {
      const [X, d] = [t.X(BEAM) + 0.004, 0.016];
      const q: Vec3[] = [[X, y - d, z - d], [X, y - d, z + d], [X, y + d, z + d], [X, y + d, z - d]];
      heads.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
    }
    m.facets("starDark", heads, [1, 0, 0]);
    roundBuffers(t, 1, BEAM, 0, 0.225);
    couplingAndHose(t, 1, BEAM);
    // the air reservoir lying across under the beam
    const ring = (r: number) => ngon(12, r, 0, t.X(0.84), 0.56);
    for (const s of [-1, 1]) m.sweep("black", "z", ring(0.2), s * 0.98, ring(0.12), s * 1.05, true);
    m.sweep("black", "z", ring(0.2), -0.98, ring(0.2), 0.98);
    for (const z of [-0.6, 0.6]) t.box("fitting", 0.8, 0.88, 0.7, 0.89, z - 0.03, z + 0.03);
  });
  m.scope("front platform", () => {
    // the deck with its white edge, wider under the deflectors' toes
    const plan: Pt[] = [[0.875, 1.12], [1.02, 1.16], [1.24, 1.32], [1.5, 1.484], [1.72, 1.484], [1.72, 0.5], [0.875, 0.5]];
    t.box("black", 0.875, 1.4, 1.19, PLATFORM, -0.5, 0.5);
    for (const s of [-1, 1]) {
      const o = plan.map(([x, z]): Vec3 => [t.X(x), PLATFORM, s * z]);
      m.slab("black", [o[0]!, o[1]!, o[2]!, o[5]!, o[6]!], [0, -0.06, 0]);
      m.slab("black", [o[2]!, o[3]!, o[4]!, o[5]!], [0, -0.06, 0]);
      for (let i = 0; i < 4; i++) {
        const [a, b] = [plan[i]!, plan[i + 1]!];
        const d = 0.006;
        m.facets("white", ([[a, 1.17], [b, 1.17], [b, PLATFORM + 0.004], [a, 1.17], [b, PLATFORM + 0.004], [a, PLATFORM + 0.004]] as Array<[Pt, number]>).map(([p, y]): Vec3 => [t.X(p[0]), y, s * (p[1] + d)]), [0.3, 0, s]);
      }
      // the red treads before the bogie's wheel on their hangers, the guard iron
      for (const [y, a] of [[0.92, 1.1], [0.55, 1.08]] as const) t.sideBox("steps", s, 0.42, 0.72, y, y + 0.032, a, 1.4);
      for (const x of [0.46, 0.68]) m.slab("black", [[t.X(x), 1.19, s * 1.08], [t.X(x), 1.19, s * 1.13], [t.X(x), 0.55, s * 1.13], [t.X(x), 0.55, s * 1.08]], [-0.03, 0, 0]);
      m.slab("black", [[t.X(1.0), 0.9, s * 0.72], [t.X(1.18), 0.9, s * 0.72], [t.X(1.12), 0.13, s * 0.75], [t.X(1.0), 0.13, s * 0.75]], [0, 0, s * 0.03]);
      hoopRail(t, 0.67, s * 1.04, PLATFORM - 0.01, 2.06, 1.0);
      beamLamp(t, 1, 0.64, 1.47, s * 0.75, PLATFORM);
      frontLadder(t, s, { x0: 1.72, y0: 1.24, x1: 2.6, y1: BOARD.y - 0.01, z0: 0.96, z1: 1.42, steps: 5 });
    }
  });
  m.scope("front box", () => {
    // the tall box on the engine's left: two brass bands and the depot's badge
    const [a, b, z0, z1] = [1.65, 2.2, -1.07, -0.59];
    t.box("paint", a, b, PLATFORM - 0.01, 2.2, z0, z1);
    t.box("paint", a + 0.03, b - 0.03, 2.2, 2.29, z0 + 0.03, z1 - 0.03);
    t.box("black", a + 0.15, a + 0.35, 2.29, 2.36, -0.92, -0.74);
    for (const y of [1.7, 2.11]) t.box("brass", a - 0.006, b - 0.01, y - 0.016, y + 0.016, z0 - 0.006, z1 + 0.006);
    const c = (z0 + z1) / 2;
    const shield = (k: number): Pt[] => ([[-0.1, 0.13], [0.1, 0.13], [0.1, -0.03], [0.06, -0.1], [0, -0.14], [-0.06, -0.1], [-0.1, -0.03]] as Pt[]).map(([u, v]) => [c + u * k, 1.91 + v * k]);
    sheet(t, "crest", onEnd(t, 1, a, 0.004), shield(1.12), [1, 0, 0]);
    sheet(t, "white", onEnd(t, 1, a, 0.007), shield(1), [1, 0, 0]);
    sheet(t, "plate", onEnd(t, 1, a, 0.01), [[c - 0.06, 1.85], [c, 1.82], [c + 0.06, 1.85], [c + 0.06, 1.98], [c - 0.06, 1.98]], [1, 0, 0]);
    line(t, "white", onEnd(t, 1, a, 0.013), [1, 0, 0], [[c + 0.03, 1.86], [c - 0.01, 1.89], [c + 0.03, 1.92], [c - 0.02, 1.96]], 0.018);
  });
  turboGenerator(t, 1.95, 1.95, 0.76, 0.15);
  pipe(t, "fitting", [[2.1, 2.08, 0.76], [2.12, 2.34, 0.8], [2.3, 2.5, 0.84]], 0.028, 4);
}

// --- the boiler and what stands on it -----------------------------------------------------------

function boiler(t: Steam): void {
  const m = t.m;
  const [X0, X1] = [t.X(LAG), t.X(BOARD.x1 + 0.1)];
  const s0 = circle(R);
  m.scope("boiler", () => {
    for (let i = 0; i < N; i++) {
      const w = -((i + 0.5) / N) * Math.PI * 2;
      const [p, q] = [s0[i]!, s0[(i + 1) % N]!];
      m.facets(Math.sin(w) < -0.5 ? "black" : "paint", [[X0, p[1], p[0]], [X0, q[1], q[0]], [X1, q[1], q[0]], [X0, p[1], p[0]], [X1, q[1], q[0]], [X1, p[1], p[0]]], [0, Math.sin(w), Math.cos(w)]);
    }
    hoop(t, "black", LAG, circle(R), LAG, circle(0.9));
  });
  m.scope("boiler bands", () => {
    const r = circle(R + 0.007);
    for (const x of [7.03, 8.4, 9.8, 10.95]) for (let i = 0; i < N; i++) {
      const a = -((i + 0.5) / N) * Math.PI * 2;
      if (Math.sin(a) < -0.5) continue;
      const [p, q] = [r[i]!, r[(i + 1) % N]!];
      const [A, B] = [t.X(x - 0.02), t.X(x + 0.02)];
      m.facets("brass", [[A, p[1], p[0]], [A, q[1], q[0]], [B, q[1], q[0]], [A, p[1], p[0]], [B, q[1], q[0]], [B, p[1], p[0]]], [0, Math.sin(a), Math.cos(a)]);
    }
  });
  m.scope("firebox", () => {
    // its flanks upright below the axis, the throat cut back, the ashpan under it
    const ring = (o: Pt[]): Ring => o.map(([x, y]): [number, number] => [t.X(x), y]);
    const hi = ring([[11.24, 2.7], [13.34, 2.7], [13.34, 3.12], [11.08, 3.12]]);
    const lo = ring([[11.62, 2.62], [11.86, 2.1], [12.3, 1.5], [13.3, 1.5], [13.3, 2.62]]);
    m.sweep("paint", "z", hi, -1.012, hi, 1.012);
    m.sweep("works", "z", lo, -1.06, lo, 1.06);
    t.box("black", 12.35, 13.7, 0.62, 1.52, -0.8, 0.8);
    for (const s of [-1, 1]) {
      for (const x of [10.5, 11.44, 11.83, 12.22, 12.59]) {
        const a = (39 * Math.PI) / 180;
        const P = (r: number): Vec3 => [t.X(x), AXIS + r * Math.sin(a), s * r * Math.cos(a)];
        const q = [0, 1, 2, 3, 4, 5].map((i): Vec3 => { const k = (i * Math.PI) / 3; const e = 0.09 * Math.sin(k); const p = P(R + 0.004); return [p[0] + 0.09 * Math.cos(k), p[1] + e * Math.cos(a), p[2] - s * e * Math.sin(a)]; });
        m.facets("works", q.flatMap((p, i) => [p, q[(i + 1) % 6]!, P(R + 0.05)]), [0, Math.sin(a), s * Math.cos(a)]);
      }
      m.rod("works", [t.X(12.89), 2.96, s * 1.0], [t.X(12.89), 2.96, s * 1.04], 0.09, 8);
      m.rod("strap", [t.X(12.89), 2.96, s * 1.03], [t.X(12.89), 2.96, s * 1.07], 0.035, 6);
    }
  });
  m.scope("chimney", () => {
    // low between the deflectors, two mouths in one oval
    m.emit("smoke", [t.X(3.75), 4.4, 0], 0.24);
    turned(t, "smokebox", 3.75, 0, [[0.34, 4.0], [0.28, 4.12], [0.27, 4.34], [0.24, 4.38]], 14, 0.4);
    sheet(t, "inside", ([u, v]) => [t.X(3.75) + u + Math.sign(u) * 0.2, 4.383, v], ngon(14, 0.2, Math.PI / 14, 0, 0) as Pt[], [0, 1, 0]);
  });
  m.scope("domes", () => {
    m.scope("feed dome", () => roundDome(t, "paint", 6.42, 4.08, 4.38, 0.5));
    m.scope("sand dome", () => roundDome(t, "paint", 7.87, 4.08, 4.43, 0.58));
    m.scope("steam dome", () => roundDome(t, "paint", 9.19, 4.08, 4.37, 0.55));
    for (const [x, r] of [[6.42, 0.53], [7.87, 0.61], [9.19, 0.58]] as const) turned(t, "works", x, 0, [[r + 0.02, 3.9], [r + 0.015, 4.115], [r - 0.08, 4.14]], 14);
  });
  m.scope("sand pipes", () => {
    for (const s of [-1, 1]) {
      // the row of cocks on the dome's flank and four pipes fanning down to the board
      t.sideBox("fitting", s, 7.55, 8.2, 4.1, 4.19, 0.4, 0.64);
      [6.91, 7.58, 8.48, 9.0].forEach((fx, i) => {
        const a = 7.64 + i * 0.155;
        const run: Array<[number, number, number]> = [[a, 4.17, s * 0.66]];
        for (const [k, y] of [[0, 3.98], [0.22, 3.72], [0.62, 3.3], [1, 2.74]] as const) run.push([a + (fx - a) * k, y, s * (skin(y) + 0.045)]);
        pipe(t, "black", run, 0.034, 4);
      });
    }
  });
  m.scope("mountings", () => {
    // the feed valve before the front dome, its lagged pipe down the flank
    turned(t, "fitting", 5.78, 0, [[0.1, 4.1], [0.1, 4.28], [0.07, 4.3], [0.07, 4.42]], 7);
    m.rod("fitting", [t.X(5.78), 4.33, 0], [t.X(6.0), 4.36, 0.1], 0.025, 4);
    for (const s of [-1, 1]) {
      const run: Array<[number, number, number]> = [[6.3, 4.3, s * 0.34], [6.24, 4.16, s * 0.6]];
      for (const y of [3.95, 3.6, 3.2, 2.72]) run.push([6.24, y, s * (skin(y) + 0.055)]);
      pipe(t, "black", run, 0.052, 5);
      m.rod("works", [t.X(6.55), 3.6, s * (skin(3.6) - 0.02)], [t.X(6.55), 3.61, s * (skin(3.6) + 0.04)], 0.085, 6);
      // the valve on its plate, its handle and the long conduit to the cab
      t.sideBox("fitting", s, 8.66, 8.92, 3.62, 3.8, skin(3.7) - 0.06, skin(3.7) + 0.12);
      m.rod("steel", [t.X(8.7), 3.74, s * (skin(3.7) + 0.13)], [t.X(8.86), 3.74, s * (skin(3.7) + 0.13)], 0.03, 5);
      pipe(t, "fitting", [[8.8, 3.66, s * (skin(3.66) + 0.1)], [8.74, 3.2, s * (R + 0.04)], [9.2, 3.13, s * (R + 0.035)], [13.24, 3.1, s * (R + 0.035)]], 0.02, 4);
      pipe(t, "strap", [[11.55, 4.1, s * 0.36], [11.6, 3.85, s * (skin(3.85) + 0.02)], [11.62, 3.4, s * (skin(3.4) + 0.02)], [11.45, 2.95, s * (skin(2.95) + 0.04)], [11.4, 2.72, s * (skin(2.72) + 0.12)]], 0.018, 3);
    }
    // the safety valve, the small turbine with its elbow, the whistle before the cab
    turned(t, "fitting", 10.46, 0.12, [[0.13, 4.1], [0.13, 4.17], [0.1, 4.19], [0.1, 4.33], [0.06, 4.39]], 8);
    turned(t, "fitting", 9.95, -0.2, [[0.12, 4.08], [0.12, 4.2], [0.06, 4.24]], 8);
    lying(t, "fitting", 0, 4.33, [[0.06, 11.36], [0.095, 11.4], [0.095, 11.66], [0.06, 11.7]], 8);
    pipe(t, "fitting", [[11.6, 4.33, 0], [11.86, 4.33, 0], [11.92, 4.26, 0], [11.92, 4.1, 0]], 0.045, 5);
    t.box("fitting", 11.44, 11.6, 4.12, 4.25, -0.05, 0.05);
  });
  m.scope("handrails", () => {
    for (const s of [-1, 1]) for (const [a, b] of [[4.9, 7.32], [9.2, 13.2]] as const) {
      const y = 3.75;
      const z = s * (skin(y) + 0.08);
      m.rod("lining", [t.X(a), y, z], [t.X(b), y, z], 0.019, 5);
      const n = b - a > 3 ? 4 : 3;
      for (let i = 0; i < n; i++) { const x = a + 0.12 + ((b - a - 0.24) * i) / (n - 1); m.rod("lining", [t.X(x), y, z], [t.X(x), y - 0.05, s * (skin(y - 0.05) - 0.02)], 0.015, 4, false); }
    }
  });
}

function board(t: Steam): void {
  const m = t.m;
  const { x0, x1, y, edge, half } = BOARD;
  m.scope("running board", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, x0, x1, y - 0.04, y - 0.004, 0.75, half - 0.012);
      // the low upstand with the red line over the white edge
      t.sideBox("black", s, 5.1, x1, y - 0.004, y + 0.045, half - 0.045, half - 0.02);
      sheet(t, "lining", onSide(t, s, half - 0.014), [[5.1, y + 0.012], [x1, y + 0.012], [x1, y + 0.036], [5.1, y + 0.036]], [0, 0, s]);
      // the pipes slung under it on their hangers, the oilers between them
      for (const [dy, z, r] of [[0.2, 1.36, 0.024], [0.31, 1.3, 0.02]] as const) m.rod("fitting", [t.X(4.6), y - dy, s * z], [t.X(12.9), y - dy, s * z], r, 4);
      for (const x of [5.4, 7.1, 8.9, 10.7]) t.sideBox("black", s, x, x + 0.05, y - 0.36, y - 0.04, 1.27, 1.33);
      for (const x of [6.5, 9.4]) {
        t.sideBox("steel", s, x, x + 0.2, y - 0.52, y - 0.4, 1.26, 1.38);
        for (const d of [0.02, 0.16]) t.sideBox("fitting", s, x + d, x + d + 0.02, y - 0.4, y - 0.04, 1.36, 1.38);
      }
    }
  });
  m.scope("white edge", () => { for (const s of [-1, 1]) t.sideBox("white", s, x0, x1, y - edge, y, half - 0.012, half + 0.006); });
  m.scope("frames", () => {
    // the plate frames to just over the drivers' axles: daylight between them and the boiler
    t.box("frame", 4.1, 11.95, 0.64, 1.56, -0.5, 0.5);
    t.box("frame", 11.95, 15.5, 0.86, 1.4, -0.6, 0.6);
    for (const [x, w] of [[4.7, 0.5], [6.67, 0.34], [8.57, 0.34], [10.47, 0.34]] as const) t.box("frame", x - w / 2, x + w / 2, 1.5, 2.3, -0.58, 0.58);
    // the brackets from the frames out to the board
    for (const s of [-1, 1]) for (const x of [4.72, 8.55, 10.45]) m.slab("black", [[t.X(x), y - 0.04, s * 0.56], [t.X(x), y - 0.04, s * 1.44], [t.X(x), y - 0.12, s * 1.44], [t.X(x), 2.0, s * 0.56]], [-0.03, 0, 0]);
  });
  m.scope("foot plank", () => {
    for (const s of [-1, 1]) {
      t.sideBox("grey", s, 3.85, 6.1, 0.47, 0.51, 1.28, 1.48);
      t.sideBox("grey", s, 4.12, 4.18, 0.5, 1.2, 1.4, 1.44);
      m.slab("grey", ([[5.82, 0.5], [5.9, 0.5], [5.62, 1.98], [5.54, 1.98]] as Pt[]).map(onSide(t, s, 1.44)), [0, 0, -s * 0.03]);
    }
  });
  m.scope("reversing gear", () => {
    for (const s of [-1, 1]) {
      // the link's stand down from the board, the lifting arm with its spring, the long rod
      for (const x of [5.12, 5.82]) panel(t, "steel", s, [[x, 1.45], [x + 0.09, 1.45], [x + 0.09, 2.64], [x, 2.64]], 1.29, 0.05);
      panel(t, "steel", s, [[5.12, 2.02], [5.91, 2.02], [5.8, 2.16], [5.24, 2.16]], 1.3, 0.03);
      t.cylZ("fitting", 6.05, 2.08, s * 0.9, s * 1.36, 0.055, 8);
      lying(t, "black", s * 1.2, 2.3, [[0.05, 5.98], [0.08, 6.02], [0.08, 6.46], [0.05, 6.5]], 6);
      m.slab("rod", ([[6.02, 2.04], [6.1, 2.12], [5.66, 1.86], [5.6, 1.78]] as Pt[]).map(onSide(t, s, 1.37)), [0, 0, -s * 0.03]);
      m.rod("rod", [t.X(6.06), 2.2, s * 1.38], [t.X(13.24), 2.36, s * 1.38], 0.026, 4);
      if (s < 0) handWheel(t, s, 10.45, 2.12, 1.36);
    }
  });
  m.scope("pumps", () => {
    // on the left the compressor between the drivers, on the right the feed pump under the board
    const post = (mt: string, y0: number, y1: number, r: number, n = 8) => m.rod(mt, [t.X(8.57), y0, -1.24], [t.X(8.57), y1, -1.24], r, n);
    post("fitting", 1.6, 2.02, 0.15);
    for (let i = 0; i < 3; i++) post("grey", 1.66 + i * 0.12, 1.7 + i * 0.12, 0.185);
    post("black", 2.02, 2.12, 0.1, 6);
    post("works", 2.12, 2.44, 0.165, 10);
    t.sideBox("black", -1, 8.34, 8.8, 2.44, 2.56, 1.02, 1.36);
    // the mechanical lubricators over the crosshead
    for (const s of [-1, 1]) { t.sideBox("fitting", s, 4.28, 4.66, 1.98, 2.22, 1.08, 1.32); m.rod("strap", [t.X(4.46), 2.1, s * 1.32], [t.X(4.46), 2.1, s * 1.35], 0.05, 6); }
  });
  m.scope("injector pipes", () => {
    for (const s of [-1, 1]) {
      const mt = s > 0 ? "lagging" : "black";
      // the thick lagged pipe from under the board, down behind the last driver and back to the injector
      pipe(t, mt, [[11.2, 2.5, s * 1.24], [11.35, 2.4, s * 1.28], [12.25, 2.29, s * 1.3], [12.46, 2.22, s * 1.3], [12.55, 2.05, s * 1.3], [12.61, 1.4, s * 1.3], [12.72, 1.2, s * 1.3], [13.35, 0.84, s * 1.3]], 0.055, 6);
      lying(t, "fitting", s * 1.28, 0.8, [[0.06, 13.3], [0.1, 13.36], [0.1, 13.62], [0.05, 13.72]], 6);
      pipe(t, mt, [[13.7, 0.8, s * 1.28], [14.3, 0.74, s * 1.3], [14.52, 0.8, s * 1.3], [14.56, 1.2, s * 1.28], [14.4, 1.34, s * 1.24]], 0.045, 5);
      for (const x of [13.42, 13.62]) m.rod("fitting", [t.X(x), 0.86, s * 1.28], [t.X(x), 1.76, s * 1.36], 0.014, 4);
    }
  });
}

// --- the cab ------------------------------------------------------------------------------------

const CAB = { x0: 13.25, x1: 14.95, foot: 1.8, half: 1.48, sill: 3.05, eave: 3.68 };
const EAVE_Z = 1.4;
const sideAt = (y: number): number => CAB.half - (Math.max(0, y - CAB.sill) / (CAB.eave - CAB.sill)) * (CAB.half - EAVE_Z);
/** The roof's right half from the eave to the crown. */
const ROOF: Pt[] = [[1.42, 3.67], [1.31, 3.86], [1.04, 4.13], [0.64, 4.33], [0.3, 4.4], [0, 4.42]];
const ROOF_END = CSD475_JOINT - 0.01;

function cab(t: Steam): void {
  const m = t.m;
  const T = 0.03;
  const { x0, x1, foot, half, sill, eave } = CAB;
  const on = (s: number, off: number): Place => ([x, y]) => [t.X(x), y, s * (sideAt(y) + off)];
  const inner = mirrored([[1.44, foot], [1.44, sill], [1.36, eave - 0.02], [1.26, 3.84], [1.0, 4.09], [0.62, 4.29], [0, 4.38]]);
  m.scope("cab", () => {
    m.scope("sheets", () => {
      for (const s of [-1, 1]) {
        panel(t, "paint", s, [[x0, foot], [x1, foot], [x1, sill], [x0, sill]], half, T);
        m.slab("paint", ([[x0, sill], [x1, sill], [x1, eave], [x0, eave]] as Pt[]).map(on(s, 0)), [0, 0, -s * T]);
        // the white foot, the front wall beside the firebox with its tall window
        t.sideBox("white", s, x0 + 0.02, x1 - 0.01, foot - 0.065, foot, half - 0.03, half + 0.004);
        const wall: Place = ([z, y]) => [t.X(x0), y, s * z];
        const o: Pt[] = [[0.7, 2.6], [half - 0.01, 2.6], [half - 0.01, sill], [EAVE_Z, eave], [1.3, 3.86], [1.03, 4.12], [0.63, 4.32]];
        m.slab("paint", o.map(wall), [-0.03, 0, 0]);
        sheet(t, "inside", ([z, y]) => [t.X(x0 + 0.033), y, s * z], o, [-1, 0, 0]);
        t.sideBox("works", s, x0, x0 + 0.03, foot, 2.6, 0.9, half - T);
        const g: Pt[] = [[1.07, 3.2], [1.38, 3.2], [1.34, 3.62], [1.22, 3.76], [1.07, 3.76]];
        line(t, "fitting", ([z, y]) => [t.X(x0 - 0.006), y, s * z], [1, 0, 0], g, 0.03, { closed: true });
        sheet(t, "glass", ([z, y]) => [t.X(x0 - 0.008), y, s * z], g, [1, 0, 0]);
        sheet(t, "glass", ([z, y]) => [t.X(x0 + 0.038), y, s * z], g, [-1, 0, 0]);
      }
      t.section("paint", x0, x0 + 0.03, mirrored([[0.7, 3.8], [0.63, 4.32], [0, 4.4]]));
      t.box("black", x0 + 0.03, 15.5, 1.74, 1.79, -1.42, 1.42);
    });
    m.scope("roof", () => {
      const [a, b, th] = [x0 - 0.12, ROOF_END, 0.03];
      const last = ROOF.length - 1;
      // the crown between the eaves; two long openings a side let into the slope
      for (const s of [-1, 1]) for (let i = 0; i < last; i++) {
        const [p, q] = [ROOF[i]!, ROOF[i + 1]!];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const n: Pt = [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
        const P = (c: Pt, x: number, d: number): Vec3 => [t.X(x), c[1] - n[1] * d, s * (c[0] - n[0] * d)];
        const four = (mt: string, o: Vec3[], v: Vec3) => m.facets(mt, [o[0]!, o[1]!, o[2]!, o[0]!, o[2]!, o[3]!], v);
        four("roof", [P(p, a, 0), P(p, b, 0), P(q, b, 0), P(q, a, 0)], [0, n[1], s * n[0]]);
        four("inside", [P(p, a, th), P(p, b, th), P(q, b, th), P(q, a, th)], [0, -n[1], -s * n[0]]);
        if (i === 0) four("roof", [P(p, a, 0), P(p, b, 0), P(p, b, th), P(p, a, th)], [0, (p[1] - q[1]) / l, (s * (p[0] - q[0])) / l]);
        four("roof", [P(p, a, 0), P(p, a, th), P(q, a, th), P(q, a, 0)], [1, 0, 0]);
        four("roof", [P(p, b, 0), P(p, b, th), P(q, b, th), P(q, b, 0)], [-1, 0, 0]);
      }
      const slope = (s: number, off: number): Place => ([x, k]) => { const [p, q] = [ROOF[2]!, ROOF[3]!]; return [t.X(x), p[1] + k * (q[1] - p[1]) + off * 0.89, s * (p[0] + k * (q[0] - p[0]) + off * 0.45)]; };
      for (const s of [-1, 1]) {
        for (const [u, v] of [[13.36, 14.0], [14.12, 14.76]] as const) {
          line(t, "works", slope(s, 0.012), [0, 0.89, s * 0.45], [[u, 0.02], [v, 0.02], [v - 0.12, 0.9], [u + 0.12, 0.9]], 0.05, { closed: true });
          sheet(t, "inside", slope(s, 0.006), [[u, 0.02], [v, 0.02], [v - 0.12, 0.9], [u + 0.12, 0.9]], [0, 0.89, s * 0.45]);
        }
        // the rain strip over the doorway
        m.rod("steel", [t.X(14.9), 3.71, s * 1.425], [t.X(ROOF_END), 3.71, s * 1.425], 0.014, 4);
        for (const x of [13.3, 14.86]) m.rod("fitting", [t.X(x), 4.3, s * 0.68], [t.X(x), 4.4, s * 0.7], 0.018, 4);
      }
      // the sheet standing across the rear edge
      t.section("roof", 15.62, 15.65, mirrored([[0.62, 4.29], [0.62, 4.52], [0.56, 4.54]]));
    });
    m.scope("backhead", () => {
      const x = 13.85;
      t.section("black", x0 + 0.03, x, mirrored([[0.85, 1.79], [0.99, 2.6], [0.95, 3.4], [0.68, 3.85], [0.3, 4.0]]));
      for (const z of [-0.35, 0.35]) sheet(t, "white", ([u, v]) => [t.X(x + 0.01), v, u], ngon(8, 0.09, 0, z, 3.5) as Pt[], [-1, 0, 0]);
      t.box("steel", x + 0.02, x + 0.05, 3.1, 3.14, -0.4, 0.4);
      // the closed end of the cab under the roof, its open doorways before it
      t.section("works", ROOF_END - 0.05, ROOF_END - 0.01, mirrored([[1.2, 1.76], [1.2, 3.3], [1.36, 3.62], [1.26, 3.84], [1.0, 4.09], [0.62, 4.29], [0, 4.38]]));
      t.box("inside", 15.15, ROOF_END - 0.05, 1.78, 3.05, -0.7, 0.7);
      hoop(t, "inside", x0 + 0.05, inner, x0 + 0.052, inner, false);
      for (const s of [-1, 1]) t.sideBox("inside", s, x1 - 0.03, x1, foot, sill, 1.1, half - 0.03);
    });
    m.scope("side windows", () => {
      for (const s of [-1, 1]) {
        const pane = (o: Pt[]) => {
          line(t, "works", on(s, 0.005), [0, 0, s], o, 0.045, { closed: true });
          sheet(t, "glass", on(s, 0.007), o, [0, 0, s]);
          sheet(t, "glass", on(s, -T - 0.004), o, [0, 0, -s]);
        };
        pane([[13.37, 3.1], [14.03, 3.1], [14.03, 3.62], [13.4, 3.62]]);
        pane([[14.18, 3.1], [14.84, 3.1], [14.82, 3.62], [14.18, 3.62]]);
        t.sideBox("black", s, 14.08, 14.13, 3.08, 3.66, 1.38, 1.5);
      }
    });
    m.scope("cab lining", () => {
      for (const s of [-1, 1]) {
        const at = (off: number) => onSide(t, s, half + off);
        const n: Vec3 = [0, 0, s];
        // the slot with its two red rails under the windows, the red frame, plate and arms
        sheet(t, "inside", at(0.004), [[13.36, 2.79], [14.86, 2.79], [14.86, 2.91], [13.36, 2.91]], n);
        for (const y of [2.82, 2.875]) m.rod("lining", [t.X(13.37), y, s * (half + 0.018)], [t.X(14.85), y, s * (half + 0.018)], 0.013, 4);
        line(t, "lining", at(0.005), n, [[13.34, 1.88], [14.87, 1.88], [14.87, 2.71], [13.34, 2.71]], 0.02, { closed: true });
        sheet(t, "plate", at(0.006), [[14.01, 2.53], [14.15, 2.53], [14.15, 2.68], [14.01, 2.68]], n);
        // the lion as strokes: head to hind leg, two paws, the other leg, the tail
        for (const [path, w] of [[[[-0.02, 0.055], [-0.012, 0.0], [0.03, -0.058]], 0.034], [[[-0.052, 0.035], [-0.03, 0.022]], 0.014], [[[-0.052, -0.002], [-0.028, 0.006]], 0.014], [[[-0.03, -0.055], [-0.008, -0.02]], 0.018], [[[0.018, -0.012], [0.045, 0.01], [0.03, 0.05]], 0.014]] as [Pt[], number][])
          line(t, "plateText", at(0.01), n, path.map(([u, v]): Pt => [14.08 - s * u, 2.605 + v]), w);
        sheet(t, "crest", at(0.006), [[13.81, 2.235], [14.35, 2.235], [14.35, 2.255], [13.81, 2.255]], n);
        // the weights at the sheet's rear lower corner, the data plate under the number
        for (const [y, w] of [[2.2, 0.2], [2.13, 0.14], [2.07, 0.14], [1.97, 0.16]] as const) line(t, "white", at(0.006), n, [[14.62 - w / 2, y], [14.62 + w / 2, y]], 0.022);
        sheet(t, "steel", at(0.006), [[13.94, 1.93], [14.2, 1.93], [14.2, 2.13], [13.94, 2.13]], n);
        for (let i = 0; i < 4; i++) line(t, "black", at(0.009), n, [[13.97, 1.965 + i * 0.042], [14.17, 1.965 + i * 0.042]], 0.012);
        // the long red rails at the doorway
        grabRail(t, "lining", [15.11, 1.82, s * 1.45], [15.11, 3.05, s * 1.45], [-0.12, 0, 0], 0.02);
      }
    });
  });
  m.scope("under the cab", () => {
    for (const s of [-1, 1]) {
      // the red bar along the foot, the red-edged treads up the front and at the doorway
      t.sideBox("steps", s, 12.84, 15.46, 1.56, 1.595, 1.4, 1.46);
      for (const y of [1.94, 2.32]) t.sideBox("steps", s, 12.86, 13.23, y, y + 0.03, 1.2, 1.46);
      for (const x of [12.84, 13.2]) t.sideBox("black", s, x, x + 0.02, 1.58, 2.58, 1.42, 1.45);
      for (const y of [0.55, 0.9, 1.27]) {
        t.sideBox("grey", s, 14.93, 15.46, y, y + 0.03, 1.12, 1.44);
        t.sideBox("steps", s, 14.92, 15.47, y, y + 0.035, 1.44, 1.462);
      }
      for (const x of [14.92, 15.44]) t.sideBox("steps", s, x, x + 0.025, 1.27, 1.58, 1.43, 1.46);
      for (const x of [14.95, 15.4]) t.sideBox("black", s, x, x + 0.03, 0.56, 1.74, 1.14, 1.42);
      // the equalising beam from the trailing axle's box forward, its long spring over the box
      panel(t, "grey", s, [[11.95, 0.5], [13.7, 0.44], [14.65, 0.5], [14.98, 0.62], [14.98, 0.72], [13.7, 0.68], [11.95, 0.62]], 1.04, 0.05);
      for (const [h, y] of [[0.62, 1.09], [0.46, 1.055], [0.28, 1.02]] as const) t.sideBox("fitting", s, TRAIL - h, TRAIL + h, y - 0.015, y + 0.018, 1.0, 1.1);
      t.sideBox("fitting", s, TRAIL - 0.06, TRAIL + 0.06, 0.94, 1.18, 0.98, 1.12);
    }
    t.box("frame", 14.9, CSD475_JOINT, 0.86, 1.06, -0.25, 0.25);
    t.box("frame", 13.3, 15.5, 1.35, 1.74, -1.1, 1.1);
  });
}

// --- cylinders, motion, trucks ------------------------------------------------------------------

/** The kit's cylinder reaches to the gland, so that its crosshead runs where the photographs have it. */
const CYL = { x0: 2.5, x1: 4.05, y: 0.92, r: 0.36 };
const CHEST = 1.44;
const CASE = [2.62, 3.5] as const;
/** The black casing over chest and cylinder, from the frame round: (out, up). */
const CASE_RING: Pt[] = [[0.6, 0.5], [1.08, 0.5], [1.3, 0.58], [1.44, 0.76], [1.485, 1.0], [1.49, 1.4], [1.45, 1.56], [1.34, 1.66], [1.16, 1.7], [0.6, 1.7]];

function dressing(m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void {
  const X = (x: number) => c.x1 + CYL.x0 - x;
  const [a, b] = CASE;
  const sec: Ring = CASE_RING.map(([z, y]): [number, number] => [s * z, y]);
  m.sweep("paint", "x", sec, X(b), sec, X(a));
  const shim = { m, X } as unknown as Steam;
  // the casing's seams, the maker's plate
  for (const x of [a + 0.07, b - 0.07]) line(shim, "strap", ([u, v]) => [X(u), v, s * 1.496], [0, 0, s], [[x, 1.0], [x, 1.4]], 0.018);
  makersPlate(shim, s, 3.05, 1.23, 1.488, 0.42, 0.25);
  const drum = (mt: string, y: number, z: number, rows: readonly Pt[], n: number) => {
    for (let i = 0; i + 1 < rows.length; i++) m.sweep(mt, "x", ngon(n, rows[i]![0], Math.PI / n, s * z, y), X(rows[i]![1]), ngon(n, rows[i + 1]![0], Math.PI / n, s * z, y), X(rows[i + 1]![1]), i + 2 === rows.length);
  };
  // the steam chest out of the casing at both ends, the cylinder's covers and the tail rod's long tube
  drum("black", CHEST, 1.24, [[0.225, 2.64], [0.225, 2.36], [0.25, 2.36], [0.235, 2.26]], 12);
  drum("strap", CHEST, 1.24, [[0.08, 2.27], [0.08, 2.12]], 6);
  drum("black", CHEST, 1.24, [[0.23, 3.48], [0.23, 3.72]], 10);
  drum("black", CYL.y, 1.1, [[0.39, 2.64], [0.39, 2.5], [0.34, 2.44]], 14);
  drum("black", CYL.y, 1.1, [[0.12, 2.46], [0.12, 2.2], [0.075, 2.19], [0.075, 1.52]], 8);
  drum("black", CYL.y, 1.1, [[0.37, 3.48], [0.37, 3.6]], 10);
  drum("steel", CYL.y, 1.12, [[0.12, 3.59], [0.12, 3.86]], 6);
  // the steam pipe leaning in to the smokebox, its brass band
  m.loft("works", ngon(12, 0.15, 0, X(3.06), s * 1.2), 1.64, ngon(12, 0.15, 0, X(2.84), s * 0.93), 2.75, false);
  m.loft("strap", ngon(10, 0.2, 0, X(3.06), s * 1.2), 1.68, ngon(10, 0.19, 0, X(3.055), s * 1.195), 1.74, true);
  m.loft("brass", ngon(12, 0.157, 0, X(2.945), s * 1.06), 2.215, ngon(12, 0.157, 0, X(2.94), s * 1.052), 2.25, true);
  // drain cocks and their pipe
  m.rod("fitting", [X(2.6), 0.4, s * 1.12], [X(3.7), 0.4, s * 1.12], 0.018, 4);
  // brake hangers with their blocks ahead of the drivers
  for (const x of COUPLED) {
    const h = x - 0.96;
    m.slab("fitting", [[X(h - 0.05), 0.3, s * 0.819], [X(h + 0.06), 0.3, s * 0.819], [X(h + 0.03), 1.15, s * 0.819], [X(h - 0.05), 1.15, s * 0.819]], [0, 0, -s * 0.09]);
  }
}

/** The bogie's frame inside its wheels: side plates, the bolster, brake rods. */
function truck(t: Steam): void {
  for (const s of [-1, 1]) {
    panel(t, "black", s, [[1.42, 0.42], [2.35, 0.3], [3.6, 0.3], [4.42, 0.42], [4.42, 0.6], [3.6, 0.76], [2.35, 0.76], [1.42, 0.6]], 0.64, 0.05);
    t.m.rod("strap", [t.X(2.4), 0.3, s * 0.78], [t.X(3.55), 0.42, s * 0.78], 0.035, 6);
  }
  t.box("frame", 2.6, 3.3, 0.45, 0.88, -0.59, 0.59);
}

function engine(): LocoSpec {
  return {
    title: "CSD 475.1",
    palette: csdPalette(CSD475_PAINT, {
      ...CSD475_COLOURS,
      tyre: { color: "#74767a", metallic: 0.3, roughness: 0.5 },
      roof: { color: "#3a3d42", roughness: 0.5 },
      crest: { color: "#2f6fb0", roughness: 0.5 },
      // the engine's plates are red with brass figures
      plateFrame: { color: "#c79a4a", metallic: 0.35, roughness: 0.4 },
      plateText: { color: "#dcb364", metallic: 0.25, roughness: 0.4 },
    }),
    heads: [0, CSD475_JOINT],
    beams: { front: false, rear: false },
    frame: { x0: 1.0, x1: 13.3, top: 1.5 },
    bogies: [{ x0: 1.42, x1: 4.42, y: 0.55 }],
    ownTruckFrames: true,
    drawOnTruckFrame: truck,
    gear: {
      wheels: [
        ...LEAD.map((x) => ({ x, d: 0.88, spokes: 9 })),
        ...COUPLED.map((x) => ({ x, d: 1.75, spokes: 15 })),
        { x: TRAIL, d: 1.15, spokes: 11, outsideBoxes: true },
      ],
      engines: [{ coupled: [2, 3, 4, 5], main: 3, cylinder: CYL, crank: 0.34, phase: -0.75, valveGear: true, trunnion: { x: 5.62, y: 1.46, foot: 0.42 }, valve: { x: 4.12, y: CHEST } }],
      leanWheels: true, hubCap: "cap", outerFacesOnly: true, ownCylinders: true,
      cylinderZ: 1.12, reference: 3, wheelMaterial: "wheel",
      cylinderDressing: dressing,
    },
    number: { text: CSD475_NUMBER },
    extras: (t) => {
      smokebox(t);
      deflectors(t);
      front(t);
      boiler(t);
      board(t);
      cab(t);
      t.m.scope("numbers", () => { for (const s of [-1, 1]) csdNumberPlate(t, { side: s, x: 14.08, z: CAB.half }, 2.37, CSD475_NUMBER, { w: 0.55, h: 0.19 }); });
    },
  };
}

/** The engine's or the tender's spec, by the `unit` parameter's value. */
export function csd475Spec(unit: string): LocoSpec {
  return unit === "tender" ? csd475Tender(CSD475_PAINT, CSD475_COLOURS) : engine();
}

/** The distant model's spec: the same shapes as the kit's plain ones, which the LOD adapter draws in place of the extras. */
export function csd475LodSpec(unit: string): LocoSpec {
  if (unit === "tender") return csd475TenderLod(CSD475_PAINT, CSD475_COLOURS);
  const s = engine();
  return {
    ...s,
    beams: { rear: false, y0: 0.88, y1: 1.25, length: [BEAM, 0.3], half: 1.12 },
    boiler: { x0: DOOR.x, x1: CAB.x0, y: AXIS, r: R, smokebox: LAG - DOOR.x },
    chimney: { x: 3.75, top: 4.38, r: 0.3 },
    domes: [{ x: 7.8, top: 4.4, r: 0.5, len: 3.8 }],
    runningBoard: { profile: [[BEAM, PLATFORM], [1.52, PLATFORM], [BOARD.x0, BOARD.y], [BOARD.x1, BOARD.y]], half: BOARD.half, valance: 0.1, valanceMat: "white" },
    cab: { x0: CAB.x0, x1: CAB.x1, half: [[CAB.half, CAB.foot], [CAB.half, CAB.sill], [EAVE_Z, CAB.eave], [0.64, 4.33], [0, 4.42]], roofY: CAB.eave, windows: [{ x0: 13.37, x1: 14.84, y0: 3.1, y1: 3.62 }] },
    deflectors: { outlines: [[[1.69, 2.69], [5.12, 2.69], [5.4, 4.3], [2.4, 4.3], [1.79, 3.47]], [[1.5, 1.22], [2.55, 2.69], [1.69, 2.69]]], z: 1.4 },
  };
}
