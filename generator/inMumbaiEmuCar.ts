// The Mumbai suburban EMU's cars behind the cab front (inMumbaiEmu.ts, inMumbaiEmuFace.ts): the plan of doors and
// windows, the doorways (open on the Siemens rakes, closed magenta leaves on the Medha rakes), the motorman's
// door, the barred windows, the roof, the ICF bogie with its round axle boxes and wide air springs, and the
// underframe. Measured on the photographs of assets/ir-mumbai-emu/ (SOURCES.md), d behind the front's tip.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon, type Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesLayout } from "./shinkansen.ts";
import { crownPane, sideAt, sideDecal, sideLettering, sidePanel, type SliceBody } from "./sliceBody.ts";
import { strokeText } from "./strokeFont.ts";
import { openable, plugMove } from "./doors.ts";
import { block, side } from "./vehicleParts.ts";
import { JOIN, oval, SECTION } from "./inMumbaiEmuFace.ts";

type At = (d: number) => number;
export type MumbaiScheme = "std" | "alt";

const { C, B } = SECTION;
/** The bodies' lengths: the end car's from the front's join, an intermediate car's. */
export const END_L = 19.87, MID_L = 20.0;
/** The windows' sill and head; the doorways' floor and head. */
export const WIN = [1.93, 2.88] as const;
export const DOOR = [1.2, 3.0] as const;
/** The four doorways of a side: their width, and their pitch along the car. */
export const DOOR_W = 1.24, PITCH = 4.525;
/** A window of the pairs between the doorways, and the pier between the two. */
const WW = 0.85, PIER = 0.22;

const leaves = (mid: number): Array<readonly [number, number, number]> => [[mid - DOOR_W / 2, mid, -1], [mid, mid + DOOR_W / 2, 1]];
const windowPair = (mid: number): Array<readonly [number, number]> => [[mid - PIER / 2 - WW, mid - PIER / 2], [mid + PIER / 2, mid + PIER / 2 + WW]];
const MIDS = [0, 1, 2, 3] as const;
export const END_DOORS: number[] = MIDS.map((k) => 3.38 + DOOR_W / 2 + k * PITCH - JOIN);
export const MID_DOORS: number[] = MIDS.map((k) => MID_L / 2 + (k - 1.5) * PITCH);
const layoutOf = (doors: readonly number[], first: readonly [number, number], last: readonly [number, number]): SeriesLayout => ({
  doors: doors.flatMap(leaves),
  windows: [first, ...[0, 1, 2].flatMap((k) => windowPair((doors[k]! + doors[k + 1]!) / 2)), last],
});
/** The motorman's narrow window behind his door; the single window by each gangway. */
export const END_LAYOUT: SeriesLayout = layoutOf(END_DOORS, [2.16 - JOIN, 2.72 - JOIN], [19.07 - JOIN, 19.92 - JOIN]);
export const MID_LAYOUT: SeriesLayout = layoutOf(MID_DOORS, [0.78, 0.78 + WW], [MID_L - 0.78 - WW, MID_L - 0.78]);

const tri = (a: number, e: number, p: number, q: number): Pt[] => [[a, p], [e, p], [e, q], [a, p], [e, q], [a, q]];
const fan = (pts: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < pts.length; i++) out.push(pts[0]!, pts[i]!, pts[i + 1]!); return out; };

// ---------------------------------------------------------------------------
// the doors

/** The rubber round one leaf's half of a doorway: its jamb, head and sill, closing the gap round the leaf. */
function jamb(m: MeshBuilder, b: SliceBody, X: At, s: number, d0: number, d1: number, slide: number): void {
  const [y0, y1] = DOOR;
  const [a, e] = slide < 0 ? [d0 + 0.02, d1] : [d0, d1 - 0.02];
  m.scope("outline", () => sideDecal(m, b, X, s, "rubber", [
    ...(slide < 0 ? tri(d0, a, y0, y1) : tri(e, d1, y0, y1)), ...tri(a, e, y0, y0 + 0.02), ...tri(a, e, y1 - 0.03, y1),
  ], 0.004));
}

/** One leaf of an open doorway: the dark inside with the floor, the partition and its rail; the leaf's own edge standing out of its pocket. */
export function openDoor(m: MeshBuilder, b: SliceBody, X: At, s: number, d0: number, d1: number, i: number): boolean {
  const slide = i % 2 === 0 ? -1 : 1, dx = X(d0 + slide * (d1 - d0)) - X(d0), [y0, y1] = DOOR, a = d0 + (slide < 0 ? 0.02 : 0), e = d1 - (slide < 0 ? 0 : 0.02);
  const edge = slide < 0 ? a : e, meet = slide < 0 ? e : a, u = (t: number): number => edge + (meet - edge) * t;
  const strip = (mm: MeshBuilder, mat: string, t0: number, t1: number, p: number, q: number, proud: number): void => sideDecal(mm, b, X, s, mat, tri(Math.min(u(t0), u(t1)), Math.max(u(t0), u(t1)), p, q), proud);
  jamb(m, b, X, s, d0, d1, slide);
  openable(m, (mm, o) => mm.moved(plugMove(o, s, dx), () => {
    mm.scope("leaf", () => sidePanel(mm, b, X, s, "doorway", a, e, y0 + 0.01, y1 - 0.02, 0.008, 0.035));
    mm.scope("inside", () => {
      // the lit floor, the far side's windows over the low partition behind the doorway
      strip(mm, "floorG", 0.12, 1, y0 + 0.02, y0 + 0.17, 0.0105);
      strip(mm, "farLight", 0.2, 0.92, 2.2, 2.72, 0.0105);
      strip(mm, "partition", 0.12, 0.9, 1.45, 2.02, 0.0105);
      strip(mm, "pole", 0.12, 0.9, 2.04, 2.065, 0.0105);
      for (const y of [2.33, 2.46, 2.59]) strip(mm, "doorway", 0.2, 0.92, y - 0.018, y + 0.018, 0.013);
    });
    mm.scope("edge", () => {
      strip(mm, "white", 0, 0.1, 1.92, y1 - 0.02, 0.0105);
      strip(mm, "lavender", 0, 0.1, 1.28, 1.92, 0.0105);
      strip(mm, "white", 0, 0.1, y0 + 0.01, 1.28, 0.0105);
    });
  }));
  return true;
}

/** The doorways in magenta (the first and the third; the others stay white over the band). */
const magentaDoor = (i: number): boolean => Math.floor(i / 2) % 2 === 0;

/** One leaf of the Medha rakes' closed doors: a tall oval window, two banks of louvres, the seam and handle at the meeting edge. */
export function closedDoor(m: MeshBuilder, b: SliceBody, X: At, s: number, d0: number, d1: number, i: number): boolean {
  const slide = i % 2 === 0 ? -1 : 1, dx = X(d0 + slide * (d1 - d0)) - X(d0), [y0, y1] = DOOR, a = d0 + (slide < 0 ? 0.02 : 0), e = d1 - (slide < 0 ? 0 : 0.02), mid = (a + e) / 2;
  const meet = slide < 0 ? e : a, red = magentaDoor(i);
  jamb(m, b, X, s, d0, d1, slide);
  openable(m, (mm, o) => mm.moved(plugMove(o, s, dx), () => {
    mm.scope("leaf", () => {
      if (red) sidePanel(mm, b, X, s, "magentaDoor", a, e, y0 + 0.01, y1 - 0.02, 0.008, 0.035);
      else {
        sidePanel(mm, b, X, s, "magentaDoor", a, e, y0 + 0.01, 1.74, 0.008, 0.035);
        sidePanel(mm, b, X, s, "white", a, e, 1.74, y1 - 0.02, 0.008, 0.035);
      }
      sideDecal(mm, b, X, s, "seam", tri(...order(meet, meet - slide * -0.014), y0 + 0.02, y1 - 0.03), 0.0125);
      for (const [y, q] of [[1.3, 4], [1.55, 3]] as const) for (let k = 0; k < q; k++) for (const w of [-0.12, 0.12]) sideDecal(mm, b, X, s, "louvre", tri(mid + w - 0.09, mid + w + 0.09, y + k * 0.055, y + 0.02 + k * 0.055), 0.0105);
      const h = meet + slide * 0.06;
      sideDecal(mm, b, X, s, "pole", tri(h - 0.012, h + 0.012, 1.98, 2.3), 0.03);
    });
    mm.scope("glass", () => {
      const o2 = (w: number, h: number, proud: number, mat: string): void => sideDecal(mm, b, X, s, mat, fan(oval(h, w, 4).map(([p, q]): Pt => [mid - slide * 0.02 + q, 2.39 + p])), proud);
      o2(0.27, 0.93, 0.0105, "frameSilver");
      o2(0.21, 0.87, 0.013, "glass");
    });
  }));
  return true;
}
const order = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
/** A point k off the side at (d, y). */
function at3(b: SliceBody, X: At, s: number, d: number, y: number, k: number): Vec3 { const q = sideAt(b, d, y, s); return [X(d) + q.n[0] * k, y + q.n[1] * k, q.z + q.n[2] * k]; }

/** Round the doorways: the pole in their middle, the bright sill, the black frame's head, the signs beside them. */
function doorways(m: MeshBuilder, b: SliceBody, X: At, doors: readonly number[], scheme: MumbaiScheme): void {
  for (const s of [1, -1]) for (const d of doors) {
    const [a, e] = [d - DOOR_W / 2, d + DOOR_W / 2];
    if (scheme === "std") m.rod("pole", at3(b, X, s, d, DOOR[0], 0.012), at3(b, X, s, d, DOOR[1] - 0.02, 0.012), 0.016, 6);
    sidePanel(m, b, X, s, scheme === "std" ? "floorG" : "white", a - 0.02, e + 0.02, DOOR[0] - 0.045, DOOR[0], 0.02, 0.05);
    // the pair of upright bars painted beside every doorway: a compartment's mark
    for (const [p, q] of [[a - 0.24, a - 0.13], [e + 0.13, e + 0.24]] as const) {
      if (scheme === "alt") sideDecal(m, b, X, s, "white", tri(p - 0.02, q + 0.02, 2.62, 2.88), 0.009);
      for (const t of [p + 0.02, q - 0.045]) sideDecal(m, b, X, s, "lettering", tri(t, t + 0.025, 2.67, 2.83), 0.012);
    }
  }
}

// ---------------------------------------------------------------------------
// the sides

/** The bars over every window: the frame's rail across its middle, thin bars above and below it. */
function windowBars(m: MeshBuilder, b: SliceBody, X: At, layout: SeriesLayout, end: boolean, shutter: boolean): void {
  const [y0, y1] = [WIN[0] + 0.05, WIN[1] - 0.05], mid = (y0 + y1) / 2;
  for (const s of [1, -1]) layout.windows.forEach(([d0, d1], k) => {
    const [a, e] = [d0 + 0.045, d1 - 0.045];
    // the Siemens rakes' shutter drawn down over the upper half
    if (shutter) sideDecal(m, b, X, s, "shutter", tri(a, e, mid, y1), 0.0165);
    sideDecal(m, b, X, s, "bars", tri(a, e, mid - 0.018, mid + 0.018), 0.024);
    const lines: Pt[] = [];
    if (end && k === 0) {
      // the wire mesh over the motorman's window: slanted wires
      const t = 0.009, h = y1 - y0, w = e - a, n = 9;
      for (let i = 1; i < n; i++) {
        const c = -h + ((w + h) * i) / n, p0 = Math.max(0, c), p1 = Math.min(w, c + h);
        const A: Pt = [a + p0, y0 + (p0 - c)], E: Pt = [a + p1, y0 + (p1 - c)];
        lines.push([A[0], A[1] - t], [E[0], E[1] - t], [E[0], E[1] + t], [A[0], A[1] - t], [E[0], E[1] + t], [A[0], A[1] + t]);
      }
    } else for (const f of [0.17, 0.33, 0.67, 0.83]) lines.push(...tri(a, e, y0 + (y1 - y0) * f - 0.008, y0 + (y1 - y0) * f + 0.008));
    sideDecal(m, b, X, s, "bars", lines, 0.02);
  });
}

/** The rain gutter along the roof's edge, from the motorman's door back. */
function gutter(m: MeshBuilder, b: SliceBody, X: At, end: boolean, L: number): void {
  for (const s of [1, -1]) {
    const from = end ? 0.02 : 0.05;
    sidePanel(m, b, X, s, "gutter", from, L - 0.05, 3.115, 3.15, 0.03, 0.05);
  }
}

/** The motorman's door behind the front: standing open on the Siemens rakes, a closed leaf on the Medha rakes; its long handrails and the ladder under it. */
function crewDoor(m: MeshBuilder, b: SliceBody, X: At, scheme: MumbaiScheme): void {
  const at = (d: number): number => d - JOIN, [a, e] = [at(0.9), at(1.49)];
  for (const s of [1, -1]) {
    if (scheme === "std") {
      m.scope("doorway", () => {
        sideDecal(m, b, X, s, "doorway", fan([[a, 1.2], [e, 1.2], [e, 2.92], [e - 0.07, 3.0], [a + 0.14, 3.0], [a, 2.72]]), 0.008);
        sideDecal(m, b, X, s, "floorG", tri(a + 0.01, e - 0.05, 1.21, 1.34), 0.0105);
        sideDecal(m, b, X, s, "partition", tri(a + 0.02, a + 0.24, 1.5, 2.85), 0.0105);
        // the motorman's blue seat
        sideDecal(m, b, X, s, "seatBlue", fan([[a + 0.08, 1.78], [a + 0.36, 1.78], [a + 0.4, 1.9], [a + 0.08, 1.9]]), 0.013);
        sideDecal(m, b, X, s, "white", tri(e - 0.045, e, 1.42, 2.9), 0.0105);
        sideDecal(m, b, X, s, "lavender", tri(e - 0.045, e, 1.29, 1.42), 0.0105);
      });
    } else {
      m.scope("closed leaf", () => {
        const line = 0.014;
        for (const [d0, d1, y0, y1] of [[a, a + line, 1.2, 2.98], [e - line, e, 1.2, 2.98], [a, e, 2.98, 2.995]] as const) sideDecal(m, b, X, s, "seam", tri(d0, d1, y0, y1), 0.009);
        // the drop window over its louvres, in one black rubber frame
        const f = (p: number, q: number, y0: number, y1: number, r: number): Pt[] => fan([[p + r, y0], [q - r, y0], [q, y0 + r], [q, y1 - r], [q - r, y1], [p + r, y1], [p, y1 - r], [p, y0 + r]]);
        sideDecal(m, b, X, s, "black", f(a + 0.05, e - 0.05, 1.9, 2.86, 0.06), 0.009);
        sideDecal(m, b, X, s, "white", tri(a + 0.09, e - 0.09, 1.94, 2.38), 0.0115);
        sideDecal(m, b, X, s, "glass", f(a + 0.09, e - 0.09, 2.41, 2.82, 0.04), 0.0115);
        for (let k = 0; k < 7; k++) for (const [p, q] of [[a + 0.12, a + 0.27], [a + 0.32, e - 0.12]] as const) sideDecal(m, b, X, s, "seam", tri(p, q, 1.98 + k * 0.053, 2.0 + k * 0.053), 0.014);
      });
    }
    m.scope("handrails", () => {
      for (const d of [a + 0.01, e + 0.01]) {
        const pts = [at3(b, X, s, d, 1.42, 0), at3(b, X, s, d, 1.46, 0.018), at3(b, X, s, d, 2.54, 0.018), at3(b, X, s, d, 2.58, 0)];
        for (let i = 0; i + 1 < pts.length; i++) m.rod(scheme === "std" ? "railWhite" : "pole", pts[i]!, pts[i + 1]!, 0.01, 4);
      }
    });
    m.scope("ladder", () => {
      const [p, q] = order(X(at(0.87)), X(at(1.39)));
      for (const x of [p, q - 0.05]) block(m, "guard", x, x + 0.05, 0.36, B + 0.01, ...side(s, 1.4, 1.45));
      for (const y of [0.4, 0.61, 0.82]) block(m, "guard", p + 0.05, q - 0.05, y, y + 0.035, ...side(s, 1.4, 1.45));
    });
    sidePanel(m, b, X, s, "floorG", a - 0.01, e + 0.01, 1.165, 1.2, 0.02, 0.05);
  }
}

/** The round "Integral Coach Factory" emblem: a white ring, a disc in blue and yellow, the dark figure. */
function emblem(m: MeshBuilder, b: SliceBody, X: At, s: number, d: number, y: number): void {
  const disc = (r: number, a0: number, a1: number, n: number): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const t = a0 + ((a1 - a0) * i) / n; return [d + r * 0.8 * Math.cos(t), y + r * Math.sin(t)]; });
  sideDecal(m, b, X, s, "white", fan(disc(0.2, 0, 2 * Math.PI, 14)), 0.0065);
  sideDecal(m, b, X, s, "emblemBlue", fan(disc(0.17, 0, Math.PI, 7)), 0.009);
  sideDecal(m, b, X, s, "yellow", fan(disc(0.17, Math.PI, 2 * Math.PI, 7)), 0.009);
  sideDecal(m, b, X, s, "black", tri(d - 0.06, d + 0.06, y - 0.01, y + 0.07), 0.0115);
}

/** The Medha rakes' markings: the magenta round the first and the third doorway with its slanted edges, "WR" low on the band before each, the emblems. */
function medhaMarks(m: MeshBuilder, b: SliceBody, X: At, doors: readonly number[], end: boolean): void {
  for (const s of [1, -1]) {
    for (const k of [0, 2]) {
      const [a, e] = [doors[k]! - DOOR_W / 2, doors[k]! + DOOR_W / 2];
      m.scope("door field", () => {
        // the field meets the band; it stops at the doorway
        for (const q of [[[a - 0.36, 1.74], [a, 1.74], [a, 3.0], [a - 0.42, 3.0]], [[a - 0.42, 3.0], [e + 0.38, 3.0], [e + 0.37, 3.045], [a - 0.43, 3.045]], [[e, 1.74], [e + 0.68, 1.74], [e + 0.38, 3.0], [e, 3.0]]] as Pt[][]) sideDecal(m, b, X, s, "magenta", fan(q), 0.0035);
        sideDecal(m, b, X, s, "white", fan([[a - 0.36, 1.74], [a - 0.31, 1.74], [a - 0.21, 1.24], [a - 0.26, 1.24]]), 0.0065);
      });
      m.scope("WR", () => {
        // 1.0 m of tall white letters filling the band
        const dir = Math.sign(X(0) - X(1)) * s;
        sideDecal(m, b, X, s, "white", strokeText("WR", -0.49, 1.29, 0.41, 0.47, 0.04, false, 0.08).map(([u, v]): Pt => [a - 0.93 - dir * u, v]), 0.0065);
      });
    }
    m.scope("emblems", () => { if (end) emblem(m, b, X, s, 0.55 - JOIN + 0.13, 1.5); emblem(m, b, X, s, doors[0]! + DOOR_W / 2 + 0.98, 1.5); });
  }
}

/** The Siemens rakes' markings: the railway's name in red on the band behind the first doorway. */
function siemensMarks(m: MeshBuilder, b: SliceBody, X: At, doors: readonly number[]): void {
  for (const s of [1, -1]) m.scope("name", () => sideLettering(m, b, X, s, "WESTERN RAILWAY", doors[0]! + 2.33, 1.555, 0.105, "monogram", 0.0065));
}

// ---------------------------------------------------------------------------
// the roof

/** The Siemens cab car's roof: the ventilation unit under its overhanging lid, the dark well with its slats behind it. */
function siemensRoof(m: MeshBuilder, b: SliceBody, X: At): void {
  const blk = (mat: string, d0: number, d1: number, y0: number, y1: number, hw: number): void => block(m, mat, ...order(X(d0 - JOIN), X(d1 - JOIN)), y0, y1, -hw, hw);
  m.scope("ventilation unit", () => {
    blk("roofBox", 2.45, 3.25, 3.55, 3.97, 0.62);
    blk("roofBox", 1.95, 3.32, 3.97, 4.005, 0.7);
    for (const s of [1, -1]) for (const y of [3.76, 3.83, 3.9]) block(m, "louvre", ...order(X(2.55 - JOIN), X(3.15 - JOIN)), y - 0.012, y + 0.012, ...side(s, 0.61, 0.626));
  });
  m.scope("roof well", () => {
    for (const s of [1, -1]) {
      crownPane(m, b, X, s, "doorway", [3.32 - JOIN, 3.95 - JOIN], [0.0, 1.25], 0.004);
      for (const d of [3.42, 3.62, 3.82]) crownPane(m, b, X, s, "roofBox", [d - JOIN, d + 0.07 - JOIN], [0.0, 1.0], 0.012);
    }
  });
}

/** The low flat hatches along the crown, between the doorways. */
function hatches(m: MeshBuilder, X: At, ds: readonly number[]): void {
  for (const d of ds) {
    block(m, "roofBox", ...order(X(d - 0.55), X(d + 0.55)), C - 0.1, C + 0.045, -0.42, 0.42);
    block(m, "gutter", ...order(X(d - 0.4), X(d + 0.4)), C + 0.045, C + 0.055, -0.3, 0.3);
  }
}

// ---------------------------------------------------------------------------
// the bogie and the underframe

/** The ICF bogies: 2.9 m between the axles (1.78 and 4.49 m behind the tip, taken as the standard 2.896 m), 952 mm wheels. */
export const BOGIE = { wheelbase: 2.9, wheelR: 0.476, centres: 14.63, end: 3.135 - JOIN } as const;

function wheelset(m: MeshBuilder, x: number): void {
  const R = BOGIE.wheelR;
  m.scope("wheelset", () => {
    m.sweep("steel", "z", ngon(8, 0.08, 0, x, R), -0.92, ngon(8, 0.08, 0, x, R), 0.92);
    for (const s of [-1, 1]) {
      // a flat edge of the tread on the rail
      const tread = ngon(20, R / Math.cos(Math.PI / 20), Math.PI / 20 + Math.PI / 2, x, R), web = ngon(14, R * 0.82, 0, x, R);
      const [a, e] = side(s, 0.665, 0.8), [p, q] = side(s, 0.8, 0.815);
      m.sweep("steel", "z", tread, a, tread, e);
      m.sweep("wheel", "z", web, p, web, q);
    }
  });
}

/** A round of springs or rubber: rings [radius, height] stacked upright at (x, z). */
function stack(m: MeshBuilder, mat: string, x: number, z: number, rings: readonly Pt[], n: number): void {
  for (let i = 0; i + 1 < rings.length; i++) {
    const [r0, y0] = rings[i]!, [r1, y1] = rings[i + 1]!;
    m.loft(mat, ngon(n, r0, 0, x, z), y0, ngon(n, r1, 0, x, z), y1, i + 2 === rings.length);
  }
}

/** The bogie at xc: straight box frame, round greenish axle-box covers between two rubber springs, the wide secondary air spring low in the middle. */
export function icfBogie(m: MeshBuilder, xc: number, ring: string): void {
  const R = BOGIE.wheelR, half = BOGIE.wheelbase / 2;
  for (const k of [-1, 1]) wheelset(m, xc + k * half);
  m.scope("frame", () => {
    block(m, "under", xc - 0.32, xc + 0.32, 0.3, 0.72, -0.98, 0.98);
    for (const k of [-1, 1]) {
      block(m, "bogie", xc + k * 0.75 - 0.22, xc + k * 0.75 + 0.22, 0.32, 0.66, -0.6, 0.6);
      for (const s of [1, -1]) block(m, "bogie", xc + k * 1.98 - 0.05, xc + k * 1.98 + 0.05, 0.62, 0.76, ...side(s, 0, 1.0));
    }
    for (const s of [1, -1]) {
      // the side frame: over the axle boxes, lower between them
      const q: Pt[] = [[-1.98, 0.7], [-1.15, 0.7], [-0.75, 0.6], [0.75, 0.6], [1.15, 0.7], [1.98, 0.7], [1.98, 0.84], [-1.98, 0.84]];
      const p = q.map(([u, y]): Pt => [xc + u, y]);
      // two convex halves and the middle
      const part = (idx: readonly Pt[]): void => { const [z0, z1] = side(s, 0.98, 1.12); m.sweep("bogie", "z", [...idx], z0, [...idx], z1); };
      part([p[0]!, p[1]!, [xc - 1.15, 0.84], p[7]!]);
      part([p[4]!, p[5]!, p[6]!, [xc + 1.15, 0.84]]);
      part([p[2]!, p[3]!, p[4]!, [xc + 1.15, 0.84], [xc - 1.15, 0.84], p[1]!]);
    }
  });
  for (const s of [1, -1]) for (const k of [-1, 1]) m.scope("axle box", () => {
    const x = xc + k * half, drum = (mat: string, r: number, n: number, z0: number, z1: number): void => { const [a, e] = side(s, z0, z1); m.sweep(mat, "z", ngon(n, r, 0, x, R), a, ngon(n, r, 0, x, R), e); };
    drum("axleBox", 0.19, 12, 0.88, 1.2);
    drum("bogieLight", 0.1, 8, 1.2, 1.27);
    // the arms out to the springs either side of it
    block(m, "bogieLight", x - 0.5, x + 0.5, 0.24, 0.3, ...side(s, 0.99, 1.16));
    for (const w of [-1, 1]) stack(m, "rubber", x + w * 0.36, s * 1.07, [[0.12, 0.3], [0.145, 0.48], [0.1, 0.7]], 8);
  });
  for (const s of [1, -1]) m.scope("air spring", () => {
    stack(m, "bellows", xc, s * 1.13, [[0.22, 0.26], [0.28, 0.32], [0.28, 0.4]], 14);
    stack(m, ring, xc, s * 1.13, [[0.28, 0.4], [0.26, 0.47], [0.2, 0.5]], 14);
    block(m, "bogieLight", xc - 0.27, xc + 0.27, 0.5, 0.615, ...side(s, 0.99, 1.3));
    block(m, "bogie", xc - 0.34, xc + 0.34, 0.2, 0.26, ...side(s, 0.99, 1.34));
    block(m, "under", xc - 0.2, xc + 0.2, 0.615, B, ...side(s, 0.7, 1.28));
    // the upright link and damper ahead of and behind it
    for (const k of [-1, 1]) block(m, "bogieLight", xc + k * 0.38 - 0.035, xc + k * 0.38 + 0.035, 0.2, 0.8, ...side(s, 1.18, 1.26));
    // the hoses looping down from the body to the axle boxes
    for (const k of [-1, 1]) {
      const g: Vec3[] = [[xc + k * 0.62, 0.95, s * 1.2], [xc + k * 0.7, 0.74, s * 1.24], [xc + k * 0.95, 0.68, s * 1.24], [xc + k * 1.25, 0.58, s * 1.22]];
      for (let i = 0; i + 1 < g.length; i++) m.rod("hose", g[i]!, g[i + 1]!, 0.022, 4);
    }
  });
}

/** Between the bogies: the cases hung along both sides, the brake reservoirs, the deep box behind each bogie. */
function underframe(m: MeshBuilder, X: At, t0: number, t1: number, end: boolean): void {
  const pairs = (mat: string, d0: number, d1: number, y0: number, z0: number, z1: number): void => { for (const s of [1, -1]) block(m, mat, ...order(X(d0), X(d1)), y0, B + 0.005, ...side(s, z0, z1)); };
  // the dark splash plates behind the bogies (3.4 - 3.9 m from the tip on 1168)
  pairs("caseDark", t0 + 2.15, t0 + 2.7, 0.42, 1.0, 1.42);
  pairs("caseDark", t1 - 2.7, t1 - 2.15, 0.42, 1.0, 1.42);
  // the converter and its fans, or an intermediate car's transformer
  const a = t0 + (end ? 5.6 : 5.0), e = t0 + (end ? 8.6 : 9.4);
  block(m, "caseDark", ...order(X(a), X(e)), 0.3, B + 0.005, -1.3, 1.3);
  for (const s of [1, -1]) {
    const n = end ? 3 : 4, w = (e - a) / n;
    for (let i = 0; i < n; i++) block(m, "bogieLight", ...order(X(a + w * i + 0.1), X(a + w * (i + 1) - 0.1)), 0.42, 0.86, ...side(s, 1.28, 1.325));
  }
  pairs("caseDark", t1 - 5.0, t1 - 3.4, 0.45, 0.7, 1.36);
  m.scope("reservoirs", () => {
    for (const s of [1, -1]) for (const [d0, d1] of [[t0 + 3.0, t0 + 4.7]] as const) {
      const q = ngon(10, 0.18, 0, s * 1.12, 0.7), [x0, x1] = order(X(d0), X(d1));
      m.sweep("tank", "x", q, x0, q, x1);
      for (const x of [x0 + 0.25, x1 - 0.3]) block(m, "under", x, x + 0.05, 0.86, B + 0.005, ...side(s, 0.95, 1.29));
    }
  });
}

/** Everything the kit's car does not draw, in the scheme's version. */
export function mumbaiCar(scheme: MumbaiScheme): (m: MeshBuilder, b: SliceBody, X: At, car: { end: boolean; length: number; trucks: readonly number[] }) => void {
  return (m, b, X, car) => {
    const layout = car.end ? END_LAYOUT : MID_LAYOUT, doors = car.end ? END_DOORS : MID_DOORS;
    m.scope("window bars", () => windowBars(m, b, X, layout, car.end, scheme === "std"));
    m.scope("doorways", () => doorways(m, b, X, doors, scheme));
    m.scope("gutter", () => gutter(m, b, X, car.end, car.length));
    if (car.end) m.scope("crew door", () => crewDoor(m, b, X, scheme));
    m.scope("markings", () => { if (scheme === "alt") medhaMarks(m, b, X, doors, car.end); else siemensMarks(m, b, X, doors); });
    m.scope("roof", () => {
      if (car.end && scheme === "std") siemensRoof(m, b, X);
      const between = [0, 1, 2].map((k) => (doors[k]! + doors[k + 1]!) / 2);
      hatches(m, X, car.end ? between : between.slice(1));
    });
    m.scope("underframe", () => underframe(m, X, Math.min(...car.trucks), Math.max(...car.trucks), car.end));
  };
}
