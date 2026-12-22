// The Hong Kong tram's own shape (docs/models/recognisable-trams.md): the narrow, upright car of the
// 1949 pattern as car 120 still runs it, dark green with teak windows. Both ends are bus faces
// (busFace.ts) over both decks, bowed between sharp corner posts, three windows a deck. The tail's
// layout is the sister car 80's; the photographs show 120's only from the side.
//
// Measured on the photographs in assets/hong-kong-tram/: u is metres from the nose, y above the rail.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import type { BusFace } from "./busFace.ts";
import { disc, letter, patch, rail, toU } from "./facePatch.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { doubleDeck, pole, truck } from "./worldTramShapes.ts";
import type { EndShape, TramCtx, WorldTramSpec } from "./worldTramKit.ts";

const [FLOOR, EAVE, CROWN] = [0.5, 4.4, 4.5];
const [HW, LENGTH, JOIN] = [1.0, 11.98, 0.46];
/** The foot of the platforms and their gates, under the body's. */
const GATE = 0.24;

/** Seven equal bays from the front corner post, then two narrow ones over the rear platform. */
const BAY = 1.41;
const bay = (i: number): Pt => (i < 7 ? [0.5 + i * BAY + 0.05, 0.5 + (i + 1) * BAY - 0.05] : i === 7 ? [10.42, 11.0] : [11.1, 11.58]);
const DOORS = [[0.55, 1.86], [10.42, 11.12]] as const;

/** A row's heights: the sash's foot and head, the ventilator's over it. */
type Row = readonly [y0: number, y1: number, v0: number, v1: number];
const LOWER: Row = [1.54, 2.04, 2.1, 2.36];
const UPPER: Row = [3.36, 3.85, 3.91, 4.14];
/** Which bays have their sash up; the others' is dropped to its top rail. */
const [UPPER_SHUT, LOWER_SHUT] = [[1, 5, 6], [2, 5, 6]];

// ---------------------------------------------------------------------------
// the ends

const PROFILE: Pt[] = [[FLOOR, 0], [EAVE, 0], [4.46, 0.05], [CROWN, JOIN]];

/** A closed wall of teak, glass or green in one plane, [lat0, lat1, y0, y1, mat]: the panes and their sash bars side by side. */
type Cell = readonly [number, number, number, number, string];

/** A window's cells: a teak frame round a pane, `n` lights wide. */
function sash(a: number, b: number, y0: number, y1: number, n: number, w = 0.045): Cell[] {
  const step = (b - a - w) / n;
  return [
    [a, b, y0, y0 + w, "teak"], [a, b, y1 - w, y1, "teak"],
    ...Array.from({ length: n + 1 }, (_, i): Cell => [a + i * step, a + i * step + w, y0 + w, y1 - w, "teak"]),
    ...Array.from({ length: n }, (_, i): Cell => [a + i * step + w, a + (i + 1) * step, y0 + w, y1 - w, "glass"]),
  ];
}

function windowsOf(n: CabNose): Cell[][] {
  const rear = n.s.e < 0;
  const open = (a: number, b: number, y0: number, y1: number, rail: number): Cell[] => [[a, b, y0, rail, "teak"], [a, b, rail, y1, "glass"]];
  const over = (cells: Cell[], a: number, b: number, y: number, y1: number): Cell[] => [...cells, [a, b, y, y1, "glass"]];
  const [u0, u1, l0, l1] = [3.42, 4.08, 1.6, 2.33];
  return [
    over(sash(-0.37, 0.37, u0, 3.92, 2), -0.37, 0.37, 3.92, u1),
    rear ? sash(-0.9, -0.43, u0, u1, 1) : over(sash(-0.9, -0.43, u0, 3.62, 1), -0.9, -0.43, 3.62, u1),
    sash(0.43, 0.9, u0, u1, 1),
    [[-0.31, 0.31, l0, l1, "glass"]],
    sash(-0.9, -0.37, l0, l1, 1),
    rear ? open(0.37, 0.9, l0, l1, l0 + 0.06) : over(sash(0.37, 0.9, l0, 2.08, 1), 0.37, 0.9, 2.08, l1),
  ];
}

function fittings(m: MeshBuilder, n: CabNose): void {
  const front = n.s.e > 0;
  const rect = (a: number, b: number, y0: number, y1: number): Pt[] => toU(n, [[a, y0], [b, y0], [b, y1], [a, y1]]);
  m.scope("windows", () => {
    for (const cells of windowsOf(n)) for (const [a, b, y0, y1, mat] of cells) patch(m, n, mat, rect(a, b, y0, y1), 0.008);
  });
  m.scope("boards", () => {
    patch(m, n, "boardFront", rect(-0.93, 0.93, 2.56, 3.34), 0.014);
    patch(m, n, "boardDash", rect(-0.93, 0.93, 0.68, 1.49), 0.014);
  });
  m.scope("blind", () => {
    patch(m, n, "black", rect(-0.29, 0.29, 2.68, 2.96), 0.03);
    patch(m, n, "blind", rect(-0.25, 0.25, 2.71, 2.93), 0.035, false);
    letter(m, n, "black", front ? "NORTH POINT" : "DEPOT", 0, 2.79, 0.058, 0.039);
  });
  m.scope("hood", () => rail(m, n, "body", [[2.4, -0.02], [2.35, 0.11], [2.49, 0.05], [2.54, -0.02]], 1));
  m.scope("fender", () => rail(m, n, "black", [[0.52, -0.16], [0.32, -0.16], [0.32, 0.025], [0.64, 0.025], [0.64, -0.02]], 1));
  m.scope("numbers", () => {
    letter(m, n, "lettering", "120", front ? -0.7 : 0.7, 4.17, 0.2, 0.004);
    letter(m, n, "lettering", "120", 0.64, 0.51, 0.115, 0.032);
    if (!front) return;
    patch(m, n, "tag", rect(-0.12, 0.12, 1.47, 1.6), 0.02);
    letter(m, n, "lettering", "026", 0, 1.5, 0.07, 0.024);
  });
  m.scope("lamps", () => {
    const lamp = (mat: string, lat: number, y: number, r: number, proud: number, k: number): void => n.plate(mat, lat, y, disc(r, k), proud, proud + 0.01 * (k % 4) + 0.004);
    lamp("steel", 0, 1.0, 0.16, 0.07, 14);
    lamp("lampHead", 0, 1.0, 0.125, 0.08, 12);
    for (const s of [1, -1]) {
      lamp("lampHead", s * 0.83, 0.96, 0.035, 0.03, 8);
      lamp("lampRed", s * 0.86, 0.82, 0.036, 0.03, 8);
      lamp("amber", s * 0.77, 0.82, 0.036, 0.03, 8);
    }
    for (const y of [1.24, 1.35]) lamp("lampRed", -0.88, y, 0.036, 0.03, 8);
  });
  // the wire tray that catches what the fender does not
  m.scope("lifeguard", () => {
    const at = (d: number, y: number, z: number): Vec3 => [n.s.e * (n.s.xTip + d), y, z];
    const bar = (a: Vec3, b: Vec3): void => m.rod("black", a, b, 0.012, 4);
    for (const [y, d] of [[0.12, 0.1], [0.21, 0.13]] as const) {
      bar(at(d, y, -0.5), at(d, y, 0.5));
      for (const s of [1, -1]) bar(at(d, y, s * 0.5), at(d - 0.16, y, s * 0.84));
    }
    for (const z of [-0.5, -0.17, 0.17, 0.5]) bar(at(0.1, 0.12, z), at(0.13, 0.21, z));
    for (const s of [1, -1]) bar(at(0.11, 0.12, s * 0.45), at(-0.28, 0.36, s * 0.45));
  });
}

const FACE: BusFace = {
  face: {
    dJoin: JOIN, dSide: 0.4, profile: PROFILE, corner: [[FLOOR, 0.035], [EAVE, 0.035], [CROWN, 0.02]], cornerDepth: [[FLOOR, 0.05], [EAVE, 0.05], [CROWN, 0]],
    bulge: [[FLOOR, 0.2], [EAVE, 0.2], [4.46, 0.2], [CROWN, 0]],
    cols: [4, 1, 1, 1], tolerance: 0.03, rows: [EAVE, 4.46], roofFrom: EAVE, panes: [],
    fittings,
  },
  bands: [[FLOOR, EAVE, "body"]], roof: "roof",
};

// ---------------------------------------------------------------------------
// the sides

/** Cells side by side in one plane `proud` off side `s`, walled in round their extent. */
function wall(k: TramCtx, s: number, cells: readonly Cell[], proud: number): void {
  const z = s * (HW + proud);
  const quad = (mat: string, p: readonly Vec3[], n: Vec3): void => k.m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], n);
  for (const [a, b, y0, y1, mat] of cells) quad(mat, [[k.X(a), y0, z], [k.X(b), y0, z], [k.X(b), y1, z], [k.X(a), y1, z]], [0, 0, s]);
  const [u0, u1, y0, y1] = [Math.min(...cells.map((c) => c[0])), Math.max(...cells.map((c) => c[1])), Math.min(...cells.map((c) => c[2])), Math.max(...cells.map((c) => c[3]))];
  const mat = cells[0]![4];
  const back = s * (HW - 0.01);
  for (const [u, n] of [[u0, 1], [u1, -1]] as const) quad(mat, [[k.X(u), y0, z], [k.X(u), y1, z], [k.X(u), y1, back], [k.X(u), y0, back]], [n, 0, 0]);
  for (const [y, n] of [[y0, -1], [y1, 1]] as const) quad(mat, [[k.X(u0), y, z], [k.X(u1), y, z], [k.X(u1), y, back], [k.X(u0), y, back]], [0, n, 0]);
}

/** One bay: the ventilator over its transom, and the sash up (two teak lights) or dropped to its rail. */
function bayCells([a, b]: Pt, [y0, y1, v0, v1]: Row, shut: boolean): Cell[] {
  return [
    ...(shut ? sash(a, b, y0, y1, b - a > 0.8 ? 2 : 1) : [[a, b, y0, y0 + 0.09, "teak"], [a, b, y0 + 0.09, y1, "glass"]] satisfies Cell[]),
    [a, b, y1, v0 - 0.02, "body"], [a, b, v0 - 0.02, v0 + 0.025, "teak"], [a, b, v0 + 0.025, v1, "glass"],
  ];
}

function flatText(k: TramCtx, mat: string, text: string, y: number, h: number, on: (lat: number, y: number) => Vec3, n: Vec3): void {
  const [w, gap] = [h * 0.62, h * 0.2];
  k.m.facets(mat, strokeText(text, -strokeWidth(text, w, gap) / 2, y, h, w, gap, false, h * 0.15).map(([a, b]) => on(a, b)), n);
}

/** The route box on the roof's front: a white sloping number board, louvred flanks. */
function routeBox(k: TramCtx): void {
  const { m, X } = k;
  const [y0, y1] = [CROWN - 0.03, CROWN + 0.38];
  const lift = (y: number): number => (y - y0) / (y1 - y0);
  const half = (y: number): number => 0.76 - 0.14 * lift(y);
  const from = (y: number): number => 0.3 + 0.24 * lift(y);
  const to = (y: number): number => 2.05 - 0.34 * lift(y);
  const quad = (mat: string, p: readonly Vec3[], n: Vec3): void => m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], n);
  m.scope("route box", () => {
    const ring = (y: number): Vec3[] => [[X(from(y)), y, half(y)], [X(from(y)), y, -half(y)], [X(to(y)), y, -half(y)], [X(to(y)), y, half(y)]];
    const [a, b] = [ring(y0), ring(y1)];
    quad("routeBox", [a[0]!, a[1]!, b[1]!, b[0]!], [0.41, 0.24, 0]);
    quad("louvre", [a[2]!, a[3]!, b[3]!, b[2]!], [-0.41, 0.34, 0]);
    quad("routeBox", b, [0, 1, 0]);
    quad("louvre", a, [0, -1, 0]);
    // the flanks: light ribs between dark slots, all in one plane
    const N = 11;
    for (const s of [1, -1]) for (let i = 0; i < 2 * N + 1; i++) {
      const at = (j: number, y: number): Vec3 => [X(from(y) + ((to(y) - from(y)) * j) / (2 * N + 1)), y, s * half(y)];
      quad(i % 2 ? "seam" : "louvre", [at(i, y0), at(i + 1, y0), at(i + 1, y1), at(i, y1)], [0, 0.14, s * 0.41]);
    }
    const [nx, ny] = [0.863, 0.505];
    flatText(k, "black", "120", y0 + 0.08, 0.26, (lat, y) => [X(from(y)) + nx * 0.004, y + ny * 0.004, -lat], [nx, ny, 0]);
  });
}

function extras(k: TramCtx): void {
  const { m, X } = k;
  for (const s of [1, -1] as const) m.scope(s > 0 ? "right side" : "left side", () => {
    m.scope("upper windows", () => { for (let i = 0; i < 9; i++) m.scope(`window ${i + 1}`, () => wall(k, s, bayCells(bay(i), UPPER, UPPER_SHUT.includes(s > 0 ? i : 8 - i)), 0.01)); });
    m.scope("lower windows", () => {
      for (let i = 2; i < 7; i++) m.scope(`window ${i - 1}`, () => wall(k, s, bayCells(bay(i), LOWER, LOWER_SHUT.includes(s > 0 ? i : 8 - i)), 0.01));
      m.scope("rear corner", () => wall(k, s, sash(11.22, 11.58, LOWER[0], LOWER[3], 1), 0.01));
    });
    m.scope("boards", () => {
      wall(k, s, [[1.15, 11.2, 2.46, 3.28, "boardSide"]], 0.022);
      wall(k, s, [[1.98, 10.3, 0.52, 1.46, "boardFoot"]], 0.022);
    });
    // the left has the same platforms and gates; the model opens on the right alone
    if (s < 0) m.scope("gates", () => {
      for (const [a, b] of DOORS) {
        const c = (a + b) / 2;
        wall(k, s, [[a, c - 0.008, GATE, 1.54, "body"], [c - 0.008, c + 0.008, GATE, 1.54, "seam"], [c + 0.008, b, GATE, 1.54, "body"], [a, b, 1.54, 2.36, "glass"]], 0.012);
      }
    });
    m.scope("mirrors", () => {
      block(m, "black", X(0.44), X(0.38), 1.98, 2.24, ...side(s, HW + 0.05, HW + 0.17));
      m.rod("black", [X(0.41), 2.28, s * (HW - 0.02)], [X(0.41), 2.2, s * (HW + 0.09)], 0.014, 4);
    });
    // the slatted guard between the wheels
    m.scope("side guard", () => { for (const y of [0.16, 0.26, 0.36]) block(m, "underframe", X(7.05), X(4.95), y, y + 0.05, ...side(s, 0.86, 0.9)); });
  });
  m.scope("platforms", () => {
    for (const [a, b] of [[JOIN, 1.94], [10.36, LENGTH - JOIN]] as const) block(m, "body", X(b), X(a), GATE, FLOOR + 0.02, 0.005 - HW, HW - 0.045);
  });
  m.scope("underbody", () => block(m, "underframe", X(10.3), X(2.0), 0.36, FLOOR + 0.02, -0.55, 0.55));
  routeBox(k);
}

const NOSE: EndShape = { plan: [[0, 0.75], [0.2, 1]], top: [[0, 0.98], [0.1, 1]] };

/** The boards' paint: the car's own green, or the colours of the advertisements 120 carried in 2018. */
const LIVERY: Record<"classic" | "advertising", Record<string, string>> = {
  classic: { boardSide: "#2a6350", boardFoot: "#2a6350", boardFront: "#2a6350", boardDash: "#2a6350" },
  advertising: { boardSide: "#b4cf2e", boardFoot: "#d5e2ea", boardFront: "#a9d4ea", boardDash: "#7fd6a0" },
};

export function hongKongTram(livery: "classic" | "advertising"): WorldTramSpec {
  return doubleDeck({
    sections: [LENGTH], width: 2 * HW, height: CROWN, doubleEnded: false, gauge: 1067,
    doors: DOORS, trucks: truck(3.0, 6.0), collector: pole(6.1, 5.4),
    colors: {
      body: "#1d4c42", roof: "#4a524e", teak: "#b8621f", lettering: "#f4f4f2", black: "#1b1d1f", tag: "#127a5c", blind: "#b98a1c",
      routeBox: "#e9ebea", louvre: "#b4b9ba", amber: "#e07b1a", ...LIVERY[livery],
    },
    paint: [[EAVE, "body"]],
    over: {
      floor: FLOOR, eave: EAVE, section: [[HW, FLOOR], [HW, EAVE], [0.94, 4.46], [0.5, 4.49], [0.15, CROWN]],
      sideWindows: () => [], doorSill: GATE, doorTop: 2.36, doorPaint: "body", doorLights: { y: [[1.56, 2.3]], inset: 0.05 },
      faces: { front: FACE, rear: FACE }, noCoupler: true, skirted: true, extra: extras,
      frontShape: NOSE, rearShape: NOSE, screen: [1.6, 2.33],
    },
  });
}

/** The distant model's spec: the boards as bands, the window rows run round the ends, the route box. */
export function hongKongFarTram(livery: "classic" | "advertising"): WorldTramSpec {
  const { section: _section, sideWindows: _windows, extra: _extra, ...s } = hongKongTram(livery);
  return {
    ...s, paint: [[LOWER[0], "boardFoot"], [2.36, "body"], [UPPER[0], "boardSide"], [EAVE, "body"]],
    windows: [LOWER[0], 2.36], upper: [UPPER[0], 4.14], screen: [LOWER[0], 2.36],
    // the truck as two dark plates, for the route box's sake
    trucks: truck(3.0, 6.0).map((t) => ({ ...t, shellLod: (m: MeshBuilder, x: number) => {
      for (const z of [1, -1]) m.facets("bogie", [[x - 1.9, 0.5, 0.8 * z], [x - 1.7, 0.06, 0.8 * z], [x + 1.7, 0.06, 0.8 * z], [x - 1.9, 0.5, 0.8 * z], [x + 1.7, 0.06, 0.8 * z], [x + 1.9, 0.5, 0.8 * z]], [0, 0, z]);
    } })),
    extraLod: (m, { X }) => {
      const p = (u: number, y: number, z: number): Vec3 => [X(u), y, z];
      const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
      const [y0, y1] = [CROWN - 0.05, CROWN + 0.38];
      quad("routeBox", p(0.3, y0, 0.76), p(0.3, y0, -0.76), p(0.54, y1, -0.62), p(0.54, y1, 0.62), [0.41, 0.24, 0]);
      quad("louvre", p(2.05, y0, 0.76), p(2.05, y0, -0.76), p(1.71, y1, -0.62), p(1.71, y1, 0.62), [-0.41, 0.34, 0]);
      quad("routeBox", p(0.54, y1, 0.62), p(0.54, y1, -0.62), p(1.71, y1, -0.62), p(1.71, y1, 0.62), [0, 1, 0]);
      for (const s of [1, -1]) quad("louvre", p(0.3, y0, 0.76 * s), p(0.54, y1, 0.62 * s), p(1.71, y1, 0.62 * s), p(2.05, y0, 0.76 * s), [0, 0.14, 0.41 * s]);
    },
  };
}
