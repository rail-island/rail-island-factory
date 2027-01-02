// The Prague Metro 81-71M's cars behind the cab (pragueMetro8171mNose.ts): the body's section and paint, the sides'
// layout, doors, windows, ribs and marks, the inner ends, the roof, the cases under the floor. The bogies and the
// inner couplers are the 81-71's own (metro8171Under.ts): the rebuilding kept them.
//
// Measured with the nose's cameras (d behind the emblem's plane, y over the rail; Zlicin and 3315 agree to 20 mm) and
// on the middle car 3349: the body's foot 0.95; the lower red line 1.565 - 1.67, the grey from 1.80 to 3.11, a white
// band, the upper red line 3.18 - 3.265; ahead of the first door the lower edges 0.24 m lower, the ramp straight from
// d 1.48 to 1.76; door centres from 2.648 every 4.55 m, 1.34 m over the dark joints, y 1.11 - 3.07; their lights 0.46 m wide,
// y 1.87 - 2.98; windows 1.67 m wide, y 2.165 - 3.10, a white bar at 2.80 with a post over it; the cab door d 0.60 - 1.19,
// y 1.20 - 3.06, its light d 0.71 - 1.05; ribs at y 1.19, 1.43, 1.62, 1.80 and 2.32, 2.58, 2.84 between the openings;
// the roof's scoops from d 2.15 every 1.39 m, lat 0.80 - 1.03; six ribs at lat 0.09, 0.28, 0.46; the cases under the
// floor d 5.4 - 8.55 (foot y 0.35) and 10.35 - 12.4 (0.30).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import type { Pt } from "./sliceLoft.ts";
import { drawShell, sideDecal, sideLettering, sidePanel, sliceCabin, type SliceBody, type SliceDoorway } from "./sliceBody.ts";
import { bodyHalf, drawCabFace } from "./seriesCab.ts";
import { openable, plugMove, DOOR_POCKET_IN, LEAF_GAP } from "./doors.ts";
import { METRO_PIVOTS, METRO_WHEEL_R, METRO_WHEELBASE } from "./metro.ts";
import { bogie8171, coupler8171 } from "./metro8171Under.ts";
import { bumper, cabCoupler, facePaint, JOIN, M8171_FACE, mirrors, REACH, halfAt, roofAt, SHELL, type At } from "./pragueMetro8171mNose.ts";

export type M8171Car = "endCar" | "middleCar";

/** Over the couplers: the end car 19.398 m, the middle car 19.21 m (cs.wikipedia, Souprava metra 81-71M). */
export const M8171_LENGTH: Record<M8171Car, number> = { endCar: 19.398, middleCar: 19.21 };
/** An inner end's coupling plane beyond its end wall; the front coupler's face ahead of the emblem's plane. */
export const M8171_GAP = 0.3;
export const M8171_REACH = REACH;
/** The body: the end car from its emblem's plane to its rear wall, the middle car between its end walls. */
export const BODY: Record<M8171Car, number> = { endCar: M8171_LENGTH.endCar - M8171_GAP - M8171_REACH, middleCar: M8171_LENGTH.middleCar - 2 * M8171_GAP };
export const M8171_HEIGHT = SHELL.C;
export const COUPLER_Y = 0.83;

/** The door outline's sill, head and width. */
const DOOR_Y: Pt = [1.11, 3.07];
const DOOR_W = 1.34;
const SEAM = 0.02;
/** The windows' rubbers. */
export const WIN: Pt = [2.165, 3.1];
/** The lower red line, the grey field and the upper red line. */
export const LOWER_RED: Pt = [1.565, 1.67];
export const GREY: Pt = [1.8, 3.11];
export const UPPER_RED: Pt = [3.18, 3.265];
/** In front of the first door the lower edges step down by this much; the ramp, low ahead of its first d, high behind its second. */
const KINK_DROP = 0.24;
const KINK: Pt = [1.48, 1.76];
const KINK_LEAD = 0.02;

/** The drop of the lower paint edges at t metres behind the end car's tip (0 on a middle car): a straight ramp. */
export function kinkDrop(car: M8171Car, t: number): number {
  if (car !== "endCar" || t >= KINK[1]) return 0;
  if (t <= KINK[0]) return -KINK_DROP;
  return (-KINK_DROP * (KINK[1] - t)) / (KINK[1] - KINK[0]);
}

export interface M8171Layout {
  /** Door outlines (t0, t1). */
  doors: Pt[];
  windows: Pt[];
  /** The end car's cab door. */
  cabDoor?: Pt;
  /** The bogie pivots. */
  bogies: Pt;
}

/** A big window's width; a small one's place, metres from the inner end wall. */
const WIN_W = 1.67;
const END_WINDOW: Pt = [0.34, 0.98];

/**
 * The 81-71's sides kept: four double doors 4.55 m apart, the outer ones 2.47 m from the inner end wall, a
 * window midway between two doors and a small one at each inner end; the end car's cab door behind
 * the new front. The bogies 12.6 m apart about the shell's middle.
 */
export function m8171Layout(car: M8171Car): M8171Layout {
  const L = BODY[car];
  const centres = [16.13, 11.58, 7.03, 2.47].map((q) => L - q);
  const doors = centres.map((q): Pt => [q - DOOR_W / 2, q + DOOR_W / 2]);
  const windows = centres.slice(1).map((q, i): Pt => { const mid = (q + centres[i]!) / 2; return [mid - WIN_W / 2, mid + WIN_W / 2]; });
  windows.push([L - END_WINDOW[1], L - END_WINDOW[0]]);
  if (car === "middleCar") return { doors, windows: [END_WINDOW, ...windows], bogies: [L / 2 - METRO_PIVOTS / 2, L / 2 + METRO_PIVOTS / 2] };
  const mid = L - 9.3;
  return { doors, windows, cabDoor: [0.6, 1.19], bogies: [mid - METRO_PIVOTS / 2, mid + METRO_PIVOTS / 2] };
}

// ---------------------------------------------------------------------------
// The body

/** The inner ends' rounded corners in plan, and how far the roof comes down over them. */
const END_R = 0.16;
const END_DIP = 0.2;
const END_STEPS = [1, 0.7, 0.35, 0];

/** The paint of edge k of a slice: the bottom, the white lower body, the side's bands, the gutter's light band and the roof's grey side, the roof. */
function edgeMat(k: number): string {
  if (k === 0) return "under";
  if (k <= 3) return "white";
  return ["red", "white", "grey", "white", "red", "light", "roofSide", "roofSide", "roofSide"][k - 4] ?? "roof";
}

/** A car's slice body from the cab's joint (the end car) or its front wall to its rear wall. */
export function m8171Body(car: M8171Car): { p: SliceBody; off: number } {
  const end = car === "endCar", off = end ? JOIN : 0, L = BODY[car] - off;
  // 0 along the car, up to 1 at an inner end wall
  const round = (d: number): number => {
    const t = Math.max((d - (L - END_R)) / END_R, end ? 0 : (END_R - d) / END_R, 0);
    return 1 - Math.sqrt(Math.max(0, 1 - Math.min(1, t) ** 2));
  };
  const rear = END_STEPS.map((t) => L - END_R * (1 - Math.cos((t * Math.PI) / 2)));
  const front = end ? [0, KINK[0] - KINK_LEAD - off, KINK[0] + KINK_LEAD - off, KINK[1] - KINK_LEAD - off, KINK[1] + KINK_LEAD - off] : END_STEPS.map((t) => END_R * (1 - Math.cos((t * Math.PI) / 2))).reverse();
  const w = (d: number): number => SHELL.W - END_R * round(d);
  return {
    off,
    p: {
      length: L,
      B: () => SHELL.B, wl: (d) => w(d) - 0.04, A: () => SHELL.A, wa: (d) => w(d) - 0.01, Y: () => SHELL.Y, w,
      S: () => SHELL.S, C: (d) => SHELL.C - END_DIP * round(d),
      // the ramp's upper edges run ahead of the lower one, so that the line keeps its breadth up the slope
      edges: (d) => { const lo = kinkDrop(car, d + off - KINK_LEAD), hi = kinkDrop(car, d + off + KINK_LEAD); return [LOWER_RED[0] + lo, LOWER_RED[1] + hi, GREY[0] + hi, GREY[1], UPPER_RED[0], UPPER_RED[1]]; },
      lean: SHELL.lean, arc: SHELL.arc, arcPower: SHELL.arcPower,
      stations: [...front, ...rear].sort((a, b) => a - b),
    },
  };
}

// ---------------------------------------------------------------------------
// The sides

/** A rounded rectangle (d, y) as triangles, its corners rounded by r (4 steps each). */
function roundTris(d0: number, d1: number, y0: number, y1: number, r: number, k = 4): Pt[] {
  const ring: Pt[] = [];
  const rr = Math.min(r, (d1 - d0) / 2 - 1e-4, (y1 - y0) / 2 - 1e-4);
  const corners: ReadonlyArray<readonly [number, number, number]> = [[d1 - rr, y1 - rr, 0], [d0 + rr, y1 - rr, 1], [d0 + rr, y0 + rr, 2], [d1 - rr, y0 + rr, 3]];
  for (const q of corners) for (let j = 0; j <= k; j++) { const a = (q[2] + j / k) * (Math.PI / 2); ring.push([q[0] + rr * Math.cos(a), q[1] + rr * Math.sin(a)]); }
  const out: Pt[] = [];
  for (let i = 1; i + 1 < ring.length; i++) out.push(ring[0]!, ring[i]!, ring[i + 1]!);
  return out;
}

/** A field (d, y) with its two upper corners rounded by r, as triangles. */
function archTris(d0: number, d1: number, y0: number, y1: number, r: number): Pt[] {
  const ring: Pt[] = [[d0, y0], [d1, y0]];
  for (let j = 0; j <= 4; j++) { const a = (j / 4) * (Math.PI / 2); ring.push([d1 - r + r * Math.cos(a), y1 - r + r * Math.sin(a)]); }
  for (let j = 0; j <= 4; j++) { const a = (1 + j / 4) * (Math.PI / 2); ring.push([d0 + r + r * Math.cos(a), y1 - r + r * Math.sin(a)]); }
  const out: Pt[] = [];
  for (let i = 1; i + 1 < ring.length; i++) out.push(ring[0]!, ring[i]!, ring[i + 1]!);
  return out;
}

/** Spans from `from` to `to` that keep `clear` off every span in `stops`. */
function spansBetween(stops: readonly Pt[], from: number, to: number, clear: number): Pt[] {
  const out: Pt[] = [];
  let at = from;
  for (const q of [...stops].sort((a, b) => a[0] - b[0])) {
    if (q[0] - clear - at > 0.05) out.push([at, q[0] - clear]);
    at = Math.max(at, q[1] + clear);
  }
  if (to - at > 0.05) out.push([at, to]);
  return out;
}

/** The pressed ribs: along the white foot, in the red line and at the grey's foot between the doors; three in every pier. */
const LOW_RIBS: ReadonlyArray<readonly [number, string]> = [[1.19, "ribWhite"], [1.43, "ribWhite"], [1.62, "ribRed"], [1.815, "ribGrey"]];
const PIER_RIBS = [2.32, 2.58, 2.84];
const CAB_PIER_RIBS = [2.43, 2.78];

function sideRibs(m: MeshBuilder, X: At, s: number, car: M8171Car, lay: M8171Layout, off: number): void {
  const end = car === "endCar", to = BODY[car] - END_R - 0.02, from = end ? lay.doors[0]![1] + 0.035 : END_R + 0.02;
  // a rib: two faces meeting in its crest, running out to points at its ends
  const strip = (mat: string, q: Pt, y: number): void => {
    const a = q[0] - off, b = q[1] - off, h = 0.016, t = 0.03;
    const at = (d: number, yy: number, proud: number): Vec3 => [X(d), yy, s * (halfAt(yy) + proud)];
    const A = at(a, y, 0), B = at(b, y, 0), C = at(a + t, y, 0.011), D = at(b - t, y, 0.011);
    for (const k of [1, -1]) {
      const E = at(a + t, y + k * h, 0), F = at(b - t, y + k * h, 0);
      m.facets(mat, [C, D, F, C, F, E, A, C, E, D, B, F], [0, k * 0.011, s * h]);
    }
  };
  for (const q of spansBetween(lay.doors, from, to, 0.035)) for (const r of LOW_RIBS) strip(r[1], q, r[0]);
  for (const q of spansBetween([...lay.doors, ...lay.windows], from, to, 0.035)) for (const y of PIER_RIBS) strip("ribGrey", q, y);
  if (!end) return;
  // behind the cab door: two ribs in the grey, the foot's two in the white under the lowered line
  const pier: Pt = [lay.cabDoor![1] + 0.1, lay.doors[0]![0] - 0.035];
  for (const y of CAB_PIER_RIBS) strip("ribGrey", pier, y);
  strip("ribWhite", pier, 1.19);
}

/** A side window in its black rubber: the glass, the hopper's white bar and post over it, the bright strip down the viewer's right edge. */
function sideWindow(m: MeshBuilder, p: SliceBody, X: At, s: number, d0: number, d1: number): void {
  const big = d1 - d0 > 1, y0 = WIN[0], y1 = WIN[1], i = 0.03;
  m.scope("frame", () => sideDecal(m, p, X, s, "rubber", roundTris(d0, d1, y0, y1, 0.14), 0.004));
  m.scope("glass", () => sideDecal(m, p, X, s, "glass", roundTris(d0 + i, d1 - i, y0 + i, y1 - i, 0.11), 0.008));
  m.scope("hopper", () => {
    // the viewer's right is toward the nose on the +Z side
    const a = s > 0 ? d0 + i : d1 - i - 0.05;
    sidePanel(m, p, X, s, "frameSilver", a, a + 0.05, y0 + 0.13, big ? 2.785 : y1 - 0.13, 0.011, 0.003);
    if (!big) return;
    sidePanel(m, p, X, s, "frameWhite", d0 + i, d1 - i, 2.785, 2.825, 0.013, 0.005);
    const c = (d0 + d1) / 2;
    sidePanel(m, p, X, s, "frameWhite", c - 0.018, c + 0.018, 2.825, y1 - i, 0.013, 0.005);
  });
}

/**
 * A double sliding door: the dark joint round the doorway cut through the shell, the dark sill under it, the lamp's
 * tab over its middle, and two leaves - red from the grey's foot to the head, white below, the red line across
 * stopping short of the black meeting edge, a dark kick strip - sliding apart into pockets in the body wall: each
 * steps 32 mm in behind the skin, its outer face and its light's glass with it (proud at most 13.5 mm shut), then
 * slides along inside the wall behind the panel beside the doorway (doors.ts `pocket`, docs/models/doors.md).
 */
function sideDoor(m: MeshBuilder, p: SliceBody, X: At, s: number, d0: number, d1: number): void {
  const y0 = DOOR_Y[0], y1 = DOOR_Y[1], c = (d0 + d1) / 2;
  m.scope("outline", () => {
    sidePanel(m, p, X, s, "seam", d0, d0 + SEAM, y0, y1, 0.004, 0.03);
    sidePanel(m, p, X, s, "seam", d1 - SEAM, d1, y0, y1, 0.004, 0.03);
    sidePanel(m, p, X, s, "seam", d0 + SEAM, d1 - SEAM, y1 - SEAM, y1, 0.004, 0.03);
    sidePanel(m, p, X, s, "sill", d0 - 0.01, d1 + 0.01, y0 - 0.04, y0 + 0.003, 0.012, 0.016);
  });
  m.scope("door lamp", () => {
    sidePanel(m, p, X, s, "seam", c - 0.03, c + 0.03, y1 + 0.006, 3.285, 0.01, 0.012);
    sidePanel(m, p, X, s, "doorLamp", c - 0.022, c + 0.022, 3.185, 3.255, 0.022, 0.012);
  });
  const a = d0 + SEAM, b = d1 - SEAM, half = (b - a - LEAF_GAP) / 2;
  // each leaf slides its width and 6 mm more, so that open its free edge stands inside the pocket, clear of the jamb
  const leaves: ReadonlyArray<readonly [number, number, number]> = [
    [a, a + half, X(a - 0.006) - X(a + half)],
    [b - half, b, X(b + 0.006) - X(b - half)],
  ];
  const top = y1 - SEAM - 0.005, foot = y0 + 0.005;
  openable(m, (mm, o) =>
    leaves.forEach((q, i) =>
      mm.moved(plugMove(o, s, q[2], -DOOR_POCKET_IN), () => {
        const la = q[0], lb = q[1];
        const strip = (mat: string, e0: number, e1: number, h0: number, h1: number, proud: number): void => sidePanel(mm, p, X, s, mat, e0, e1, h0, h1, proud, 0.004);
        mm.scope("leaf", () => {
          strip("white", la, lb, foot, LOWER_RED[0], 0.008);
          const red: Pt = i === 0 ? [la, lb - 0.085] : [la + 0.085, lb], gap: Pt = i === 0 ? [lb - 0.085, lb] : [la, la + 0.085];
          strip("red", red[0], red[1], LOWER_RED[0], LOWER_RED[1], 0.008);
          strip("white", gap[0], gap[1], LOWER_RED[0], LOWER_RED[1], 0.008);
          strip("white", la, lb, LOWER_RED[1], GREY[0], 0.008);
          strip("red", la, lb, GREY[0], top, 0.008);
          strip("seam", i === 0 ? la : la + 0.05, i === 0 ? lb - 0.05 : lb, 1.255, 1.28, 0.0115);
        });
        // the light nearer the leaf's outer edge than its black meeting edge
        const mid = i === 0 ? la + 0.3 : lb - 0.3;
        mm.scope("light", () => {
          sideDecal(mm, p, X, s, "rubber", roundTris(mid - 0.23, mid + 0.23, 1.87, 2.98, 0.14), 0.011);
          sideDecal(mm, p, X, s, "glass", roundTris(mid - 0.195, mid + 0.195, 1.905, 2.945, 0.11), 0.0135);
        });
        mm.scope("edge", () => {
          if (i === 0) strip("rubber", lb - 0.022, lb + LEAF_GAP + 0.006, foot, top, 0.0105);
          else strip("rubber", la + 0.0065, la + 0.026, foot, top, 0.0105);
        });
      }),
    ),
  );
}

/** The cab door behind the front's joint: its leaf in a dark frame, wider at the rear, with the lowered paint; the light in a white frame with its bar; the lock; a white handrail each side. */
function cabDoor(m: MeshBuilder, p: SliceBody, X: At, s: number, q: Pt, off: number): void {
  const d0 = q[0] - off, d1 = q[1] - off, y0 = 1.2, y1 = 3.06, o = -KINK_DROP;
  m.scope("outline", () => {
    sidePanel(m, p, X, s, "seam", d0, d1, y0, y1 - 0.1, 0.004, 0.02);
    sideDecal(m, p, X, s, "seam", archTris(d0, d1, y1 - 0.1, y1, 0.1), 0.004);
  });
  const a = d0 + 0.022, b = d1 - 0.085, top = y1 - 0.025;
  m.scope("leaf", () => {
    const strip = (mat: string, h0: number, h1: number): void => sidePanel(m, p, X, s, mat, a, b, h0, h1, 0.008, 0.005);
    strip("white", y0, LOWER_RED[0] + o);
    strip("red", LOWER_RED[0] + o, LOWER_RED[1] + o);
    strip("white", LOWER_RED[1] + o, GREY[0] + o);
    strip("grey", GREY[0] + o, top - 0.08);
    sideDecal(m, p, X, s, "grey", archTris(a, b, top - 0.08, top, 0.08), 0.008);
  });
  m.scope("light", () => {
    const g0 = 0.7 - off, g1 = 1.06 - off;
    sideDecal(m, p, X, s, "frameWhite", roundTris(g0, g1, 1.85, 3.0, 0.05), 0.0105);
    sideDecal(m, p, X, s, "glass", roundTris(g0 + 0.028, g1 - 0.028, 1.878, 2.972, 0.035), 0.013);
    sidePanel(m, p, X, s, "frameWhite", g0 + 0.028, g1 - 0.028, 2.4, 2.435, 0.018, 0.006);
  });
  m.scope("lock", () => m.rod("handrail", [X(d1 - 0.045), 2.0, s * (SHELL.W - 0.01)], [X(d1 - 0.045), 2.0, s * (SHELL.W + 0.045)], 0.028, 8));
  m.scope("handrails", () => {
    for (const d of [d0 - 0.018, d1 + 0.045]) {
      const x = X(d), z = s * (SHELL.W + 0.045);
      m.rod("frameWhite", [x, 1.5, z], [x, 2.1, z], 0.014, 6);
      for (const y of [1.5, 2.1]) m.rod("frameWhite", [x, y, s * (SHELL.W - 0.01)], [x, y, z], 0.012, 6);
    }
  });
}

/** The fleet number in red: on the pier to the left of the second door from the viewer's left (3349; an end car at Hostivar). The white signs by the outer doors. */
function marks(m: MeshBuilder, p: SliceBody, X: At, s: number, lay: M8171Layout, number: string, end: boolean, off: number): void {
  const q = s > 0 ? lay.doors[2]![1] : lay.doors[1]![0], k = s > 0 ? 1 : -1;
  m.scope("fleet number", () => sideLettering(m, p, X, s, number, q + k * 0.33 - off, 2.885, 0.15, "red", 0.005, 0.024));
  m.scope("signs", () => {
    for (const i of [0, 3]) {
      const d = (i === 3 || end ? lay.doors[i]![1] + 0.13 : lay.doors[i]![0] - 0.13) - off;
      sideDecal(m, p, X, s, "white", roundTris(d - 0.045, d + 0.045, 2.7, 2.79, 0.045, 2), 0.004);
    }
  });
}

// ---------------------------------------------------------------------------
// The inner ends

function innerEnd(m: MeshBuilder, X: At, e: number, wall: number): void {
  const xw = X(wall);
  const panel = (mat: string, z0: number, z1: number, y0: number, y1: number, proud: number): void => {
    const x = xw + e * proud;
    m.facets(mat, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y0, z0], [x, y1, z1], [x, y1, z0]], [e, 0, 0]);
  };
  m.scope("end door", () => {
    panel("seam", -0.42, 0.42, 1.13, 3.06, 0.004);
    panel("grey", -0.395, 0.395, 1.15, 3.035, 0.008);
    panel("rubber", -0.28, 0.28, 2.08, 2.95, 0.011);
    panel("glass", -0.25, 0.25, 2.11, 2.92, 0.014);
  });
  m.scope("end windows", () => {
    for (const z of [-0.84, 0.84]) { panel("rubber", z - 0.3, z + 0.3, 2.13, 3.03, 0.004); panel("glass", z - 0.265, z + 0.265, 2.165, 2.995, 0.008); }
  });
  m.scope("coupler", () => coupler8171(m, e, xw - e * 0.5, xw + e * M8171_GAP, COUPLER_Y, false));
}

// ---------------------------------------------------------------------------
// The roof

const SCOOP = { pitch: 1.39, first: 2.15, n: 12, z0: 0.8, z1: 1.03, high: 0.075, run: 1.05 } as const;

/** The scoops along both edges of the middle skin, each open toward the front; the ribs along the skin; the gutters. */
function roof(m: MeshBuilder, X: At, car: M8171Car): void {
  const end = car === "endCar", e = Math.sign(X(0) - X(1)), back = BODY[car] - END_R - 0.06, front = end ? 0.9 : END_R + 0.06;
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  m.scope("ventilators", () => {
    const first = end ? SCOOP.first : SCOOP.first - 0.17, a0 = roofAt(SCOOP.z0) - 0.002, a1 = roofAt(SCOOP.z1) - 0.002, h = SCOOP.high;
    for (let i = 0; i < SCOOP.n; i++) for (const s of [1, -1]) {
      const xa = X(first + i * SCOOP.pitch), xb = X(Math.min(back, first + i * SCOOP.pitch + SCOOP.run));
      const z0 = s * SCOOP.z0, z1 = s * SCOOP.z1;
      quad("vent", [xa, a0, z0], [xa, a1, z1], [xa, a1 + h, z1], [xa, a0 + h * 0.75, z0], [e, 0, 0]);
      quad("roofSkin", [xa, a0 + h * 0.75, z0], [xa, a1 + h, z1], [xb, a1, z1], [xb, a0, z0], [0, 1, 0]);
      m.facets("roofSkin", [[xa, a1, z1], [xa, a1 + h, z1], [xb, a1, z1]], [0, 0, s]);
      m.facets("roofSkin", [[xa, a0, z0], [xa, a0 + h * 0.75, z0], [xb, a0, z0]], [0, 0, -s]);
    }
  });
  m.scope("ribs", () => {
    const x0 = Math.min(X(back), X(front)), x1 = Math.max(X(back), X(front));
    for (const s of [1, -1]) for (const z of [0.09, 0.28, 0.46]) { const y = roofAt(z + 0.012); block(m, "roofRib", x0, x1, y - 0.01, y + 0.018, ...side(s, z - 0.012, z + 0.012)); }
  });
  m.scope("gutters", () => {
    const a = X(end ? JOIN + 0.01 : END_R), b = X(BODY[car] - END_R);
    for (const s of [1, -1]) {
      const y0 = roofAt(1.04) + 0.004, y1 = roofAt(1.16) + 0.004;
      m.slab("seam", [[a, y0, s * 1.04], [b, y0, s * 1.04], [b, y1, s * 1.16], [a, y1, s * 1.16]], [0, -0.012, 0]);
      // the rain strip over the light band
      const z = s * (SHELL.W * SHELL.lean + 0.004);
      quad("seam", [a, SHELL.S - 0.012, z], [b, SHELL.S - 0.012, z], [b, SHELL.S, z], [a, SHELL.S, z], [0, 0, s]);
    }
  });
  if (!end) return;
  m.scope("antenna", () => {
    // the white aerial behind the cab (3315)
    const xs = [X(4.12), X(4.2), X(4.52), X(4.6)], y = roofAt(0.42) - 0.01;
    m.sweep("white", "z", xs[0]! > xs[3]! ? [[xs[3]!, y], [xs[0]!, y], [xs[1]!, 3.745], [xs[2]!, 3.745]] : [[xs[0]!, y], [xs[3]!, y], [xs[2]!, 3.745], [xs[1]!, 3.745]], 0.21, xs[0]! > xs[3]! ? [[xs[3]!, y], [xs[0]!, y], [xs[1]!, 3.745], [xs[2]!, 3.745]] : [[xs[0]!, y], [xs[3]!, y], [xs[2]!, 3.745], [xs[1]!, 3.745]], 0.4);
  });
}

// ---------------------------------------------------------------------------
// Under the floor

/** The new drive's closed cases, their lids and catches, the apparatus set back between them; d behind the front pivot. */
function underfloor(m: MeshBuilder, X: At, pivot: number): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(pivot + d0), X(pivot + d1)), Math.max(X(pivot + d0), X(pivot + d1)), y0, y1, z0, z1);
  const T = SHELL.B - 0.004;
  m.scope("cases", () => {
    const cases: ReadonlyArray<readonly [number, number, number, number]> = [[2.22, 5.37, 0.35, 4], [7.17, 9.22, 0.3, 2]];
    for (const q of cases) {
      cube("caseGrey", q[0], q[1], q[2], T, -1.25, 1.25);
      const w = (q[1] - q[0]) / q[3];
      for (const s of [1, -1]) for (let i = 0; i < q[3]; i++) {
        const a = q[0] + i * w;
        cube("caseLid", a + 0.03, a + w - 0.03, q[2] + 0.05, T - 0.07, ...side(s, 1.24, 1.268));
        for (const k of [0.25, 0.75]) cube("seam", a + w * k - 0.025, a + w * k + 0.025, T - 0.15, T - 0.1, ...side(s, 1.26, 1.28));
      }
    }
  });
  m.scope("apparatus", () => {
    for (const s of [1, -1]) {
      cube("under", 5.52, 6.15, 0.5, T, ...side(s, 0.3, 1.08));
      const r = ngon(10, 0.17, 0, s * 0.92, 0.66), x0 = X(pivot + 7.05), x1 = X(pivot + 6.28);
      m.sweep("caseLid", "x", r, Math.min(x0, x1), r, Math.max(x0, x1));
      cube("under", 6.5, 6.56, 0.7, T, ...side(s, 0.7, 1.1));
      cube("under", 2.0, 10.4, 0.86, T - 0.002, ...side(s, 1.14, 1.2));
    }
    cube("under", 2.05, 10.5, 0.62, T - 0.004, -0.3, 0.3);
  });
}

// ---------------------------------------------------------------------------
// The cars

/** One car drawn facing +X: X(t) is model x of t metres behind its tip (the end car's emblem) or its front wall (the middle car). */
export function drawCar(m: MeshBuilder, car: M8171Car, X: At, number: string): void {
  const end = car === "endCar", body = m8171Body(car), p = body.p, off = body.off;
  const Xb = (d: number): number => X(d + off);
  const lay = m8171Layout(car);
  const leaves: SliceDoorway[] = [1, -1].flatMap((s) => lay.doors.map((q): SliceDoorway => ({ s, d0: q[0] - off + SEAM, d1: q[1] - off - SEAM, y0: DOOR_Y[0], y1: DOOR_Y[1] - SEAM })));
  m.scope("body", () => {
    m.scope("shell", () => {
      const cut = leaves.map((o): SliceDoorway => ({ s: o.s, d0: o.d0 - 0.002, d1: o.d1 + 0.002, y0: o.y0 - 0.002, y1: o.y1 + 0.002 }));
      drawShell(m, p, Xb, (_d, k) => edgeMat(k), () => [[SHELL.B, LOWER_RED[0], "white"], [LOWER_RED[0], LOWER_RED[1], "red"], [LOWER_RED[1], GREY[0], "white"], [GREY[0], GREY[1], "grey"], [GREY[1], UPPER_RED[0], "white"], [UPPER_RED[0], UPPER_RED[1], "red"], [UPPER_RED[1], SHELL.S, "light"], [SHELL.S, SHELL.C, "roofSide"]], cut);
    });
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("doors", () => lay.doors.forEach((q, i) => m.scope(`door ${i + 1}`, () => sideDoor(m, p, Xb, s, q[0] - off, q[1] - off))));
        m.scope("windows", () => lay.windows.forEach((q, i) => m.scope(`window ${i + 1}`, () => sideWindow(m, p, Xb, s, q[0] - off, q[1] - off))));
        if (lay.cabDoor) m.scope("cab door", () => cabDoor(m, p, Xb, s, lay.cabDoor!, off));
        marks(m, p, Xb, s, lay, number, end, off);
        m.scope("ribs", () => sideRibs(m, Xb, s, car, lay, off));
      });
    const panes = [1, -1].flatMap((s) => lay.windows.map((q): SliceDoorway => ({ s, d0: q[0] - off + 0.03, d1: q[1] - off - 0.03, y0: WIN[0] + 0.03, y1: WIN[1] - 0.03 })));
    sliceCabin(m, p, Xb, end ? 1.6 - off : END_R, p.length - END_R, leaves, panes);
  });
  if (end) {
    m.scope("cab face", () => drawCabFace(m, M8171_FACE, 1, X(0), bodyHalf(p, 0), facePaint(number)));
    m.scope("bumper", () => bumper(m, X, number));
    m.scope("mirrors", () => mirrors(m, X));
    m.scope("front coupler", () => cabCoupler(m, X, COUPLER_Y));
  } else m.scope("front end", () => innerEnd(m, X, 1, 0));
  m.scope("rear end", () => innerEnd(m, X, -1, BODY[car]));
  m.scope("roof equipment", () => roof(m, X, car));
  m.scope("running gear", () => {
    lay.bogies.forEach((t, i) => m.scope(`bogie ${i + 1}`, () => m.bogie(() => bogie8171(m, X(t), METRO_WHEELBASE, METRO_WHEEL_R, SHELL.B - 0.006))));
    m.scope("underframe", () => underfloor(m, X, lay.bogies[0]));
  });
}
