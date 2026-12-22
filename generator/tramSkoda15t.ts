// The Skoda 15T ForCity Alfa (docs/models/recognisable-trams.md): the Prague car,
// 31.6 m in three sections on four bogies - one under each end, one under each
// joint - driven from one end, its doors on the right. Its front is one tall,
// nearly upright bowed windscreen in a thin red frame, wrapped round the corners,
// over a black sill with the fleet number, the silver band with its slanted lamp
// units and the red bumper with a black slot; the sides are one black glass
// ribbon between that band and a white line under a dark coved roof. Red covers
// turn with the bogies. Read off the photographs in assets/skoda-15t.

import type { BusFace } from "./busFace.ts";
import type { CabNose, NoseLayer } from "./cabNose.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { arm, lowFloor } from "./worldTramShapes.ts";
import type { TramWindow, WorldTramSpec } from "./worldTramKit.ts";
import { block, side } from "./vehicleParts.ts";

type P2 = [number, number];

/** A wiper on a curved windscreen: a bar in short lengths, `off` metres off the glass, [lat, y] from `a` to `b`. */
export function wiperBar(m: MeshBuilder, n: CabNose, a: P2, b: P2, r = 0.014, off = 0.03, steps = 4): void {
  const pts = Array.from({ length: steps + 1 }, (_, i): Vec3 => {
    const f = n.frameAt(a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps);
    return [f.p[0] + f.n[0] * off, f.p[1] + f.n[1] * off, f.p[2] + f.n[2] * off];
  });
  for (let i = 1; i < pts.length; i++) m.rod("rubber", pts[i - 1]!, pts[i]!, r, 5);
}

const HW = 1.23;
/** The body's half section: upright sides to the white line, then the coved roof. */
const SECTION: P2[] = [[HW, 0.22], [HW, 3.0], [HW - 0.035, 3.2], [HW - 0.12, 3.38], [HW - 0.28, 3.47], [0.55, 3.5]];
/** The silver band's foot and head, the white line's foot, the roof's foot. */
const [BAND0, BAND1, LINE0, LINE1] = [0.74, 1.17, 3.11, 3.2];
const JOIN = 0.8;

/** A lamp unit: a slanted black housing, tall at the corner, pointed toward the middle; [lat, y] on side `s`. */
const lampUnit = (s: number): P2[] => ([[0.5, 0.93], [1.08, 0.91], [1.1, 1.13], [0.72, 1.1], [0.52, 1.0]] as P2[]).map(([z, y]) => [s * z, y]);

/** The windscreen's foot, lower in the middle, and its head, by |u| (cabNose.ts: 1 the face's edge, 2 the end of the corner). */
const foot = (u: number): number => 1.46 + 0.035 * u * u;
const GLASS_U = 1.62;

/** The end's paint; the front framed in the livery's "edge", the tail in black. */
const paint = (front: boolean): NoseLayer[] => [
  { mat: "rubber", name: "valance", where: { face: true, y: [0.2, 0.28] }, inside: (q) => Math.abs(q.u) <= 2 && q.y <= 0.28 },
  { mat: front ? "edge" : "ribbon", name: "screen frame", where: { face: true, y: [BAND1, 3.485] }, inside: (q) => Math.abs(q.u) <= 2 && q.y >= BAND1 && q.y <= 3.485 },
  { mat: "ribbon", name: "screen surround", where: { face: true, y: [1.12, 3.43] }, inside: (q) => Math.abs(q.u) <= 1.78 && q.y >= 1.13 + 0.012 * q.u * q.u && q.y <= 3.43 },
  { mat: "glass", name: "windscreen", where: { face: true, y: [1.4, 3.4] }, inside: (q) => Math.abs(q.u) <= GLASS_U && q.y >= foot(q.u) && q.y <= (front ? 3.06 : 3.38) },
  // the red dashboard cover showing through the glass
  ...(front ? [{ mat: "dash", name: "dashboard", where: { face: true, y: [1.6, 2.05] as const }, inside: (q) => (q.lat / 0.66) ** 2 + ((q.y - 1.76) / 0.14) ** 2 <= 1 } satisfies NoseLayer] : []),
];

const SLOT: P2[] = [[-1.08, 0.655], [-0.95, 0.695], [0.95, 0.695], [1.08, 0.655], [0.9, 0.59], [-0.9, 0.59]];

function face(front: boolean): BusFace {
  const lens = (r: number, z: number, y: number, mat: string): ReadonlyArray<readonly [number, number, number, string]> => [[-z, y, r, mat], [z, y, r, mat]];
  return {
    face: {
      dJoin: JOIN,
      dSide: 0.62,
      profile: [[0.22, 0.09], [0.5, 0.02], [0.76, 0], [1.16, 0.03], [1.5, 0.08], [2.2, 0.2], [2.9, 0.35], [3.3, 0.46], [3.42, 0.52], [3.48, 0.6], [3.5, 0.72]],
      corner: [[0.22, 0.3], [1.2, 0.3], [2.4, 0.36], [3.4, 0.36], [3.5, 0.3]],
      cornerDepth: [[0.22, 0.3], [1.2, 0.3], [3.0, 0.24], [3.42, 0.12], [3.5, 0.02]],
      bulge: [[0.22, 0.14], [3.0, 0.14], [3.42, 0.1], [3.5, 0.02]],
      rows: [0.28, 0.5, 0.76, 1.16, 1.5, 2.2, 2.9, 3.2, 3.3, 3.42],
      cols: [5, 4, 1, 1],
      tolerance: 0.012,
      roofFrom: LINE1,
      panes: [],
      layers: paint(front),
      fields: [{ mat: "ribbon", pts: SLOT }, { mat: "ribbon", pts: lampUnit(-1) }, { mat: "ribbon", pts: lampUnit(1) }],
      lamps: front
        ? [...lens(0.075, 0.98, 1.02, "lampHead"), ...lens(0.055, 0.82, 1.005, "steel"), ...lens(0.045, 0.69, 0.995, "steel"), ...lens(0.035, 0.8, 0.642, "lampHead"), [0, 0.96, 0.068, "steel"]]
        : [...lens(0.075, 0.98, 1.02, "lampRed"), ...lens(0.055, 0.82, 1.005, "steel"), ...lens(0.055, 0.78, 0.61, "lampRed"), ...lens(0.035, 0.96, 0.64, "lampRed"), [0, 0.96, 0.068, "steel"]],
      texts: [
        { text: "9 2 0 3", lat: 0.0, y: 1.23, h: 0.15, mat: "carNo" },
        ...(front ? [{ text: "18", lat: -0.6, y: 3.13, h: 0.2, mat: "route" }, { text: "PANKRAC", lat: 0.2, y: 3.16, h: 0.13, mat: "route" }] : []),
      ],
      fittings: (m, n) => {
        m.scope("wiper", () => {
          for (const [a, b] of [[[-0.14, 1.45], [0.74, 2.12]], [[-0.05, 1.45], [0.78, 2.07]], [[0.74, 1.72], [0.78, 2.6]]] as Array<[P2, P2]>) wiperBar(m, n, a, b);
        });
        // the black mirrors hung from the screen's top corners
        if (front) m.scope("mirrors", () => {
          const x = n.s.e * (n.s.xTip - 0.5);
          for (const s of [-1, 1]) {
            m.rod("rubber", [x - 0.06, 2.9, s * (HW - 0.04)], [x + 0.05, 2.84, s * (HW + 0.14)], 0.028, 6);
            m.rod("rubber", [x + 0.05, 2.84, s * (HW + 0.14)], [x + 0.05, 2.66, s * (HW + 0.15)], 0.028, 6);
            block(m, "rubber", x, x + 0.13, 2.28, 2.7, ...side(s, HW + 0.05, HW + 0.25));
            block(m, "steel", x - 0.008, x, 2.32, 2.66, ...side(s, HW + 0.075, HW + 0.225));
          }
        });
      },
    },
    bands: [[0.22, BAND0, "skirt"], [BAND0, BAND1, "band"], [BAND1, LINE0, "ribbon"], [LINE0, LINE1, "line"]],
    roof: "roof",
  };
}

const FACES = { front: face(true), rear: face(false) };

/** The sections' lengths, the joints (each over a bogie) and the doors, metres from the nose. */
const LEN = [10.8, 9.0, 10.8];
const GAP = 0.5;
const L = 31.6;
const JOINTS = [11.05, 20.55];
const DOORS: P2[] = [[3.75, 4.95], [6.7, 8.0], [12.65, 13.95], [17.65, 18.95], [L - 8.0, L - 6.7], [L - 4.95, L - 3.75]];

/** Equal panes over u0..u1, in the black ribbon. */
const row = (u0: number, u1: number, n: number, sash = true): TramWindow[] => Array.from({ length: n }, (_, i) => {
  const w = (u1 - u0) / n;
  return { u: [u0 + i * w + 0.03, u0 + (i + 1) * w - 0.03], y: [1.24, 2.78], frame: "ribbon", fw: 0.05, ...(sash ? { sash: 2.36 } : {}) };
});

/** The ribbon's windows: a driver's window, then panes between the doors (right) or in one long row (left). */
function windows(s: 1 | -1): TramWindow[] {
  const cab: TramWindow = { u: [0.92, 1.95], y: [1.24, 2.78], frame: "ribbon", fw: 0.05 };
  const tail: TramWindow = { ...cab, u: [L - 1.95, L - 0.92] };
  return s < 0
    ? [cab, ...row(3.0, 10.4, 5), ...row(11.7, 19.9, 6), ...row(L - 10.4, L - 3.0, 5), tail]
    : [cab, ...row(5.05, 6.6, 1), ...row(8.1, 9.75, 1), ...row(14.05, 17.55, 2), ...row(L - 9.75, L - 8.1, 1), ...row(L - 6.6, L - 5.05, 1), tail];
}

const COLORS = {
  prague: { skirt: "#d8281f", band: "#b4b7bc", ribbon: "#17181b", frame: "#26282b", line: "#e6e8e8", roof: "#232a38", route: "#f2552c", carNo: "#f4f4f2", edge: "#d8281f", dash: "#66201d", doorLeaf: "#d8281f", pantograph: "#b98222", bellows: "#8d8f8e" },
  // the photographed 57016: blue below, white bands, black round the screen, a white roof
  // (its own number and routes differ: the Prague lettering is dark on dark, a livery changes colours only)
  riga: { skirt: "#22338f", band: "#eceeee", ribbon: "#17181b", frame: "#26282b", line: "#c9ccd0", roof: "#d5d8da", route: "#17181b", carNo: "#17181b", edge: "#26282b", dash: "#4d5c66", doorLeaf: "#2b2e33", pantograph: "#a9adb1", bellows: "#7f8284" },
};

export function forCitySpec(livery: "prague" | "riga"): WorldTramSpec {
  const wb = 1.85;
  return lowFloor({
    sections: LEN, gap: GAP, width: 2 * HW, height: 3.5, front: "pointed", doubleEnded: false,
    doors: DOORS,
    trucks: [
      { at: 2.25, kind: "bogie", wb, cover: "skirt" }, ...JOINTS.map((at) => ({ at, kind: "jacobs" as const, wb, cover: "skirt" })), { at: L - 2.25, kind: "bogie", wb, cover: "skirt" },
    ],
    collector: arm(3.6),
    colors: COLORS[livery],
    paint: [[BAND0, "skirt"], [BAND1, "band"], [LINE0, "ribbon"], [LINE1, "line"]],
    over: {
      eave: LINE1, section: SECTION, faces: FACES, noCoupler: true,
      // the doors' lights start at 0.4 m under `windows` (the panes themselves are listed)
      windows: [1.25, 2.78], doorTop: 2.8, sideWindows: windows,
      // the mirrors the front face draws (the kit's own nose is not drawn)
      nose: { mirrors: "arm" },
      // the distant model
      frontShape: { plan: [[0, 0.74], [0.2, 0.92], [0.5, 1]], top: [[0, 0.05], [0.35, 0.8], [0.6, 1]] }, screen: [1.46, 3.4], sign: 0.3,
    },
  });
}
