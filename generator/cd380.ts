// The CD 380 (proc-vehicle-cd-380), Skoda's type 109E multi-system Bo'Bo'
// electric locomotive: 20 built for Czech Railways in 2008 - 2011 (380 001-020),
// 200 km/h and 6.4 MW for the Prague - Vienna/Graz Railjets and the EC trains,
// with the two ZSSK 381 of Slovakia as its sister. Measured on the reference
// photographs (assets/cd-380/SOURCES.md; docs/models/cd-380.md, the features in
// docs/models/recognisable-trains.md):
//
// - the cab end (the Porsche Design nose) is one curved surface (busFace.ts
//   drawFaceOn): bowed in plan with round corners, leaning back 13 degrees in one
//   straight line from the ledge to the windscreen's head, then a domed brow with
//   the top light in it; the one-piece windscreen, wider at its arched head,
//   reaches round the corners in a black surround; the framed lamp units, the
//   hatch with the emblem and the number, the rails at the corners;
// - ahead of the face's foot a ledge: two box beams with a tread on top over big
//   rectangular buffers, a recess with hoses and the coupling between them, cheeks
//   with three steps at the sides, a split pale plough under a dark apron;
// - the side: the cab door with its high rounded window and shell-shaped handle,
//   the louvred machine-room panel with ends slanted as the nose, the smooth
//   emblem plate, the solebar rising over the bogies and falling to the cab skirt;
// - the roof: glazed fairings on both shoulders (2, 1, a taller row of 5, a hatch
//   and 2 from one end; turned about on the other side) with the equipment
//   between them, two horns behind each brow, two single-arm pantographs, their
//   knees toward the cabs, the rear one raised;
// - the bogies' tall pairs of coil springs outside the wheels, under the solebar;
// - two liveries: CD blue/silver (380 005-9, default) and ZSSK 381 red/white/grey
//   (381 001-7).

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { boxLocoLod, type LocoSpec } from "./boxLocoKit.ts";
import { KIT_PALETTE, c, insulator, lerpTable, onSide, rect, roundRect, singleArm, surfaceDecal, surfacePanel, sweepZ, type Place, type ShellSpec } from "./czElectricKit.ts";
import { ELECTRIC_LOCO_CATALOG, coil, emblem, tubeX, type Band } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { drawFaceOn, type BusFace } from "./busFace.ts";
import type { CabNose, Pt } from "./cabNose.ts";

type Table = ReadonlyArray<readonly [number, number]>;

/** Half the length over the buffers (18.0 m). */
export const CD380_HALF = 9.0;
/** The curved shell's foot, just inside the solebar and the ledge. */
const FOOT = 1.45;
/** The ledge's tread and the solebar's top: the lower colour ends here. */
const LEDGE = 1.5;
/** The silver band's top: the windscreen's foot. */
const SCREEN_FOOT = 2.88;
/** The side wall's top: the roof's shoulders begin. */
const EAVES = 3.72;
/** The roof's crest, level from end to end. */
const CROWN = 4.27;
/**
 * The nose's rake: seen from the side the front is one straight line from the ledge to the windscreen's head, leaning
 * back 13 degrees (0.235 m a metre; the user's side view), no kink between the face and the screen.
 */
export const CD380_RAKE = 0.235;
/** The front's centre line at the shell's foot, and where the face meets the straight body. */
const TIP_X = 8.212;
const JOIN_X = 6.9;
/** The half width by height: upright walls to the windscreen's foot, a slight tumblehome, a rounded roof. */
const HW: Table = [[FOOT, 1.5], [SCREEN_FOOT, 1.5], [3.4, 1.47], [EAVES, 1.42], [3.95, 1.28], [4.11, 1.05], [4.21, 0.74], [CROWN, 0.38]];
const SECTION = HW.map(([y, z]): [number, number] => [z, y]);
const SIDE_SHELL: ShellSpec = { heights: HW.map(([y]) => y), tip: () => JOIN_X, hw: (y) => lerpTable(HW, y), endPlan: (y) => [[0, 0], [lerpTable(HW, y), 0]], side: [], end: [], corner: "side", roof: "" };
const HW_KINKS = HW.map(([y]) => y);
/** The windscreen's head on the centre line, its corners' drop there, and the half widths of its black surround at the foot and the head. */
const SCREEN = { foot: 2.9, head: 3.88, drop: 0.11, w: [0.94, 1.15], rim: 0.05 } as const;

// --- liveries ----------------------------------------------------------------------

interface Cd380Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  /** Paint by height round the shell, sides and face alike. */
  bands: readonly Band[];
  /** The distant model's side and end bands. */
  lodSide: readonly Band[];
  lodEnd: readonly Band[];
  /** The roof's and the brow's colour, the glazed shoulders' and the horn housings'. */
  roof: string;
  shoulder: string;
  /** The solebar, the ledge and the cheeks, and the skirt below SKIRT_SPLIT. */
  sole: string;
  /** The louvred panel's colour, its slats', their undersides' and the moulding's under it. */
  panel: string;
  slat: string;
  slatShade: string;
  moulding: string;
  /** Paint under the panel between the cabs, its ends slanted on (the CD blue). */
  lower?: string;
  plough: string;
  /** The running number, as the distant model's spec carries it. */
  number: string;
  /** What is painted on the face and on the sides: emblems, numbers. */
  front: (m: MeshBuilder, n: CabNose) => void;
  side: (m: MeshBuilder, sd: number) => void;
}

/** The louvred panel: its foot, its head, its ends' |x| (parallel to the nose); the moulding under it. */
const PANEL = { y: [2.1, 3.64] as const, moulding: 1.95, slats: 14 };
const panelEnd = (y: number) => 5.77 - 0.235 * (y - 1.8);
/** The smooth emblem plate in the panel: its half width at the foot and the head, its y span. */
const PLATE = { hw: [0.86, 0.98] as const, y: [2.14, 3.193] as const };
const plateHalf = (y: number) => PLATE.hw[0] + ((PLATE.hw[1] - PLATE.hw[0]) * (y - PLATE.y[0])) / (PLATE.y[1] - PLATE.y[0]);
/** The solebar's and the skirts' heights and outer face; where the skirt under the cab begins. */
const SOLE = 1.2, SKIRT_SPLIT = 0.86, SKIRT_FOOT = 0.46, SOLE_Z = 1.506, SKIRT_X = 6.2;

const triFan = (p: readonly Vec3[]): Vec3[] => p.slice(1, -1).flatMap((q, i) => [p[0]!, q, p[i + 2]!]);

/** Outline and lettering in one plane standing off the face at (0, y). */
function flatOn(n: CabNose, y: number, proud: number): (lat: number, v: number) => Vec3 {
  const f = n.frameAt(0, y);
  return (lat, v) => [0, 1, 2].map((k) => f.p[k]! + f.n[k]! * proud + f.t[k]! * lat + f.b[k]! * (v - y)) as Vec3;
}

/** The running number on the face, centred, on its plate when there is one. */
function frontNumber(m: MeshBuilder, n: CabNose, text: string, ink: string, y: number, h: number, board?: string): void {
  const yc = y + h / 2;
  if (board) m.scope("number plate", () => n.plate(board, 0, yc, [[-0.36, -0.07], [0.36, -0.07], [0.36, 0.07], [-0.36, 0.07]], 0.02, 0.05));
  const at = flatOn(n, yc, 0.024);
  const w = wordWidth(text, h, { weight: 0.16 });
  m.scope("number", () => m.facets(ink, letters(text, -w / 2, y, h, false, { weight: 0.16 }).map(([u, v]) => at(u, v)), n.frameAt(0, yc).n));
}

/** Text on a side, centred at `u` along the side as its reader sees it, its foot at y. */
function sideText(m: MeshBuilder, mat: string, text: string, u: number, y: number, h: number, weight: number, sd: number, d: number, z?: number): void {
  const w = wordWidth(text, h, { weight });
  const at: Place = z === undefined ? onSide(SIDE_SHELL, sd) : (x, v, q) => [x, v, sd * (z + q)];
  m.facets(mat, letters(text, sd * (u - w / 2), y, h, sd < 0, { weight }).map(([a, v]) => at(a, v, d)), [0, 0, sd]);
}

/** The emblem's width when its height is 1. */
const EMBLEM_W = ((us: number[]) => Math.max(...us) - Math.min(...us))(emblem(0, 0, 1, false).map((q) => q[0]));

/**
 * The ZSSK bird, h high, centred at (0, 0) and drawn as its reader sees it: a slender loop, open under the head, and
 * the beak and wing reaching to the left (simplified).
 */
function bird(h: number, wide: number): Pt[] {
  const out: Pt[] = [];
  const N = 14, a0 = 150, a1 = -170;
  const at = (i: number, r: number): Pt => { const a = ((a0 + ((a1 - a0) * i) / N) * Math.PI) / 180; return [wide * h * r * Math.cos(a), h * (0.42 * r * Math.sin(a) - 0.06)]; };
  for (let i = 0; i < N; i++) {
    const t = (k: number) => 0.78 - 0.1 * Math.sin((Math.PI * k) / N);
    const [p, q, r, s] = [at(i, 1), at(i + 1, 1), at(i + 1, t(i + 1)), at(i, t(i))];
    out.push(p, q, r, p, r, s);
  }
  out.push([-wide * h - 0.24 * h, 0.27 * h], [0.1 * h, 0.4 * h], [0.05 * h, 0.2 * h]);
  return out;
}

const LIVERIES: Record<string, Cd380Livery> = {
  cd: {
    title: "CD",
    palette: {
      blue: c("#2c6fbe", 0.45), silver: c("#b9bec1", 0.35), slatSilver: c("#d0d4d6", 0.3), slatShade: c("#6d7377", 0.6),
      plateRed: c("#d8333a", 0.4), white: c("#f2f3f1"), plough: c("#c9ccce", 0.5), tread: c("#25538c", 0.8),
    },
    bands: [[FOOT, LEDGE, "blue"], [LEDGE, SCREEN_FOOT, "silver"], [SCREEN_FOOT, EAVES, "blue"]],
    lodSide: [[SOLE, PANEL.moulding, "blue"], [PANEL.moulding, PANEL.y[1], "silver"], [PANEL.y[1], 4.4, "blue"]],
    lodEnd: [[SOLE, LEDGE, "blue"], [LEDGE, SCREEN_FOOT, "silver"], [SCREEN_FOOT, 4.4, "blue"]],
    roof: "blue", shoulder: "blue", sole: "blue",
    panel: "silver", slat: "slatSilver", slatShade: "slatShade", moulding: "silver", lower: "blue",
    plough: "plough",
    number: "380 005-9",
    front: (m, n) => {
      const h = 0.21;
      m.scope("emblem", () => n.decal("plateRed", emblem((-EMBLEM_W * h) / 2, 2.27, h, false), 0.009));
      frontNumber(m, n, "380 005-9", "white", 1.86, 0.09, "plateRed");
    },
    side: (m, sd) => {
      const at = onSide(SIDE_SHELL, sd), h = 0.56, w = EMBLEM_W * h;
      m.scope("emblem", () => m.facets("plateRed", emblem((-sd * w) / 2, 2.53, h, sd < 0).map(([u, v]) => at(u, v, 0.03)), [0, 0, sd]));
      m.scope("number", () => sideText(m, "plateRed", "380 005-9", 0, 2.28, 0.14, 0.15, sd, 0.03));
      m.scope("builder", () => {
        m.facets("white", ngon(12, 0.1, 0, sd * -5.05, 1.68).flatMap((p, i, r) => { const q = r[(i + 1) % 12]!; return [at(sd * -5.05, 1.68, 0.007), at(p[0], p[1], 0.007), at(q[0], q[1], 0.007)]; }), [0, 0, sd]);
        sideText(m, "white", "\u0160KODA", -4.62, 1.62, 0.12, 0.2, sd, 0.007);
      });
      m.scope("vehicle number", () => sideText(m, "white", "CZ-\u010CD 9154 7 380 005-9", 2.65, 1.72, 0.11, 0.15, sd, 0.007));
    },
  },
  zssk: {
    title: "ZSSK 381",
    palette: {
      zred: c("#cc1f2f", 0.45), slatRed: c("#d9343f", 0.4), slatShade: c("#7c141e", 0.6), white: c("#f1f1ee"), zgrey: c("#5b5e61", 0.6),
      roofGrey: c("#858b8f", 0.5), plough: c("#3a3c3e", 0.8), tread: c("#46494c", 0.8),
    },
    bands: [[FOOT, LEDGE, "zgrey"], [LEDGE, PANEL.y[0], "white"], [PANEL.y[0], EAVES, "zred"]],
    lodSide: [[SOLE, LEDGE, "zgrey"], [LEDGE, PANEL.y[0], "white"], [PANEL.y[0], 4.4, "zred"]],
    lodEnd: [[SOLE, LEDGE, "zgrey"], [LEDGE, PANEL.y[0], "white"], [PANEL.y[0], 4.4, "zred"]],
    roof: "zred", shoulder: "roofGrey", sole: "zgrey",
    panel: "zred", slat: "slatRed", slatShade: "slatShade", moulding: "white",
    plough: "plough",
    number: "381 001-7",
    front: (m, n) => {
      m.scope("emblem", () => {
        n.decal("white", bird(0.26, 0.42).map(([u, v]): Pt => [u, v + 2.42]), 0.009);
        n.decal("white", [[-0.055, 2.29], [0.055, 2.29], [0.055, 2.21], [-0.055, 2.29], [0.055, 2.21], [-0.055, 2.21], [-0.055, 2.21], [0.055, 2.21], [0, 2.165]], 0.009);
      });
      frontNumber(m, n, "381 001-7", "black", 1.82, 0.13);
    },
    side: (m, sd) => {
      const at = onSide(SIDE_SHELL, sd);
      m.scope("emblem", () => m.facets("white", bird(0.62, 0.2).map(([u, v]) => at(sd * u, v + 2.85, 0.03)), [0, 0, sd]));
      m.scope("number", () => sideText(m, "black", "381 001-7", 2.7, 1.68, 0.17, 0.16, sd, 0.007));
      m.scope("vehicle number", () => sideText(m, "black", "SK-\u017DSSK 91 56 6 381 001-7", -2.75, 1.72, 0.11, 0.15, sd, 0.007));
    },
  },
};

export const CD380_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Cd380Livery => LIVERIES[resolveParams(CD380_PARAMS, v).livery!]!;

// --- the face ------------------------------------------------------------------------

/** The windscreen's outline, `d` in from its surround's edge: an arched head with tight corners, a wide foot narrower than the head with round ones. */
function screenOutline(d: number): Pt[] {
  const [y0, w0, w1, head] = [SCREEN.foot + d, SCREEN.w[0] - d * 0.9, SCREEN.w[1] - d, SCREEN.head - d];
  const half = (y: number) => w0 + ((w1 - w0) * (y - y0)) / (head - SCREEN.drop - y0);
  const right: Pt[] = [];
  // the foot's corner, 0.2 m round, then the head's, then the arch to the centre
  const r = 0.2;
  for (const a of [0, 22.5, 45, 67.5, 90]) { const t = (a * Math.PI) / 180, y = y0 + r * (1 - Math.cos(t)); right.push([half(y0 + r) - r + r * Math.sin(t), y]); }
  const arch = (z: number) => head - SCREEN.drop * (z / w1) ** 2;
  right.push([half(arch(w1) - 0.06), arch(w1) - 0.06], [w1 - 0.045, arch(w1 - 0.045)]);
  for (const z of [0.85, 0.6, 0.3]) right.push([z, arch(z)]);
  return [...right, [0, head], ...right.slice().reverse().map(([z, y]): Pt => [-z, y])];
}

/** The hatch between the lamps, widening at its head, and the small one over it (half outlines from the foot up). */
const mirrorOutline = (h: readonly Pt[]): Pt[] => [...h, ...[...h].reverse().map(([z, y]): Pt => [-z, y])];
const HATCH = (d: number): Pt[] => mirrorOutline([[0.44 - d, 1.6 + d], [0.51 - d, 1.64 + d], [0.53 - d, 1.72], [0.55 - d, 2.08], [0.62 - d, 2.62 - d]]);
const UPPER_HATCH = (d: number): Pt[] => mirrorOutline([[0.35 - d, 2.62 + d * 0.2], [0.35 - d, 2.87 - d]]);
/** The seam between the brow and the cab's wall: from the windscreen's head corners down to the eaves. */
const seamAt = (lat: number) => EAVES + 0.045 * Math.max(0, Math.min(1, (1.42 - Math.abs(lat)) / 0.27));

function faceOf(l: Cd380Livery): BusFace {
  return {
    bands: l.bands.map(([a, b, mat]) => [a, b, mat] as const),
    roof: l.roof,
    face: {
      dJoin: TIP_X - JOIN_X,
      dSide: 0.9,
      profile: [[FOOT, 0], [SCREEN.head, CD380_RAKE * (SCREEN.head - FOOT)], [3.98, 0.622], [4.07, 0.7], [4.15, 0.82], [4.21, 0.965], [CROWN, 1.25]],
      corner: [[FOOT, 0.55], [SCREEN.head - 0.1, 0.72], [4.1, 0.7], [CROWN, 0.37]],
      cornerDepth: [[FOOT, 0.5], [3.0, 0.6], [SCREEN.head - 0.1, 0.57], [4.07, 0.47], [4.21, 0.27], [CROWN, 0.04]],
      bulge: [[FOOT, 0.12], [SCREEN.head, 0.11], [CROWN, 0.02]],
      rows: [FOOT, LEDGE, 2.2, SCREEN_FOOT, 3.4, EAVES, SCREEN.head, 3.98, 4.07, 4.15, 4.21, CROWN],
      cols: [5, 4, 1, 1],
      tolerance: 0.013,
      roofFrom: EAVES,
      panes: [],
      fields: [
        { mat: "black", pts: screenOutline(0) },
        { mat: "screen", pts: screenOutline(SCREEN.rim) },
      ],
      fittings: (m, n) => {
        m.scope("hatch seams", () => { for (const o of [HATCH, UPPER_HATCH]) seam(n, o(0), o(0.013)); });
        m.scope("brow seam", () => browSeam(m, n));
        faceFittings(m, n);
        l.front(m, n);
      },
    },
  };
}

/** A closed seam laid on the face between two outlines, cut so that it follows the bow. */
function seam(n: CabNose, outer: readonly Pt[], inner: readonly Pt[]): void {
  const tris: Pt[] = [];
  outer.forEach((a, i) => {
    const j = (i + 1) % outer.length;
    const [b, p, q] = [outer[j]!, inner[i]!, inner[j]!];
    const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3));
    const mix = (s: Pt, t: Pt, f: number): Pt => [s[0] + (t[0] - s[0]) * f, s[1] + (t[1] - s[1]) * f];
    for (let g = 0; g < k; g++) {
      const [a0, a1, p0, p1] = [mix(a, b, g / k), mix(a, b, (g + 1) / k), mix(p, q, g / k), mix(p, q, (g + 1) / k)];
      tris.push(a0, a1, p1, a0, p1, p0);
    }
  });
  n.decal("groove", tris, 0.006);
}

/** The seam under the brow, from the windscreen's head corners round to the join with the body. */
function browSeam(m: MeshBuilder, n: CabNose): void {
  for (const s of [-1, 1]) {
    const us = [1.36, 1.5, 1.75, 2, 3, 4];
    const at = (u: number, up: number): Vec3 => {
      const y = seamAt(n.at(s * u, EAVES).lat) + up, q = n.at(s * u, y).p, f = n.normal(s * u, y);
      return [q[0] + f[0] * 0.003, q[1] + f[1] * 0.003, q[2] + f[2] * 0.003];
    };
    for (let i = 1; i < us.length; i++) m.facets("groove", triFan([at(us[i - 1]!, 0), at(us[i]!, 0), at(us[i]!, 0.02), at(us[i - 1]!, 0.02)]), n.normal(s * us[i]!, EAVES));
  }
}

/** A bar standing `off` the face through (lat, y) points, its feet sunk into the skin. */
function railOn(m: MeshBuilder, n: CabNose, mat: string, pts: readonly Pt[], off: number, r: number): void {
  const at = (p: Pt, d: number): Vec3 => { const f = n.frameAt(p[0], p[1]); return [f.p[0] + f.n[0] * d, f.p[1] + f.n[1] * d, f.p[2] + f.n[2] * d]; };
  const line = [at(pts[0]!, -0.01), ...pts.map((p) => at(p, off)), at(pts[pts.length - 1]!, -0.01)];
  for (let i = 1; i < line.length; i++) m.rod(mat, line[i - 1]!, line[i]!, r, 5);
}

/** What stands on the face: the lamp units, the top light, rails, sockets, handles and the wiper. */
function faceFittings(m: MeshBuilder, n: CabNose): void {
  const box = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const disc = (r: number, k = 10): Pt[] => ngon(k, r).map(([a, b]): Pt => [a, b]);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "left lamp unit" : "right lamp unit", () => {
      const at = { lat: s * 0.835, y: 1.855 };
      const on = (name: string, mat: string, dl: number, dy: number, o: Pt[], proud: number, depth: number) => m.scope(name, () => n.plate(mat, at.lat + s * dl, at.y + dy, o, proud, depth, at));
      on("frame", "lampFrame", 0, 0, box(0.56, 0.42), 0.022, 0.12);
      on("cover", "lampDark", 0, 0, box(0.47, 0.32), 0.027, 0.01);
      // the headlight outside, its reflector lamp inside, the tail lamp in the corner between them
      on("headlight rim", "rim", 0.115, 0, disc(0.112), 0.032, 0.01);
      on("headlight", "lampHead", 0.115, 0, disc(0.09), 0.037, 0.01);
      on("inner headlight", "lampHead", -0.115, 0, disc(0.082), 0.034, 0.01);
      on("tail lamp", "tailLamp", 0, -0.125, box(0.09, 0.04), 0.034, 0.012);
      m.scope("marker", () => n.plate("rim", s * 1.2, 1.86, box(0.08, 0.075), 0.05, 0.08));
      m.scope("socket", () => { n.plate("white", s * 0.74, 2.7, box(0.1, 0.14), 0.07, 0.09); });
      m.scope("rail", () => railOn(m, n, "railSilver", [[s * 0.52, 2.83], [s * 0.85, 2.825], [s * 1.15, 2.81]], 0.045, 0.013));
      m.scope("corner rail", () => railOn(m, n, "railSilver", [[s * 1.36, 1.64], [s * 1.385, 1.72], [s * 1.385, 2.3], [s * 1.365, 2.38]], 0.07, 0.017));
      m.scope("hatch handle", () => railOn(m, n, "black", [[s * 0.43, 2.32], [s * 0.45, 2.5]], 0.045, 0.014));
    });
  m.scope("top light", () => {
    const y = 4.075;
    n.plate("black", 0, y, [[-0.2, -0.125], [0.2, -0.125], [0.16, 0.135], [-0.16, 0.135]], 0.03, 0.12);
    m.scope("glass", () => n.plate("lampDark", 0, y, [[-0.165, -0.095], [0.165, -0.095], [0.13, 0.105], [-0.13, 0.105]], 0.034, 0.01));
    m.scope("lens", () => n.plate("lampHead", 0, y, disc(0.075), 0.04, 0.01));
  });
  // the wiper parked upright on the reader's right, its two arms from the pivot over the small hatch
  m.scope("wiper", () => {
    const at = (p: Pt, d: number): Vec3 => { const f = n.frameAt(p[0], p[1]); return [f.p[0] + f.n[0] * d, f.p[1] + f.n[1] * d, f.p[2] + f.n[2] * d]; };
    for (const d of [0, 0.07]) m.rod("black", at([-0.05 + d, 2.72], 0.05), at([0.33 + d, 3.12], 0.05), 0.02, 5);
    m.rod("black", at([0.33, 3.12], 0.05), at([0.4, 3.45], 0.045), 0.014, 5);
    m.rod("black", at([0.4, 3.12], 0.05), at([0.42, 3.45], 0.045), 0.014, 5);
    m.rod("black", at([0.4, 3.06], 0.03), at([0.39, 3.84], 0.03), 0.016, 5);
    n.plate("black", -0.02, 2.72, box(0.16, 0.08), 0.045, 0.06);
  });
}

// --- the ledge, the buffers and what hangs under them ------------------------------------

/** One end's ledge and all under it, from the skirt's rear (|x| SKIRT_X) to the buffers' faces. */
function underCab(m: MeshBuilder, l: Cd380Livery, e: number): void {
  const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const bk = (mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, ...X(x0, x1), y0, y1, z0, z1);
  const q = (mat: string, p: readonly Vec3[], n: Vec3) => m.facets(mat, triFan(p.map(([x, y, z]): Vec3 => [e * x, y, z])), n);
  const BACK = 8.18, Z = SOLE_Z;
  m.scope("skirt", () => {
    for (const s of [-1, 1])
      for (const [y0, y1, mat] of [[SKIRT_FOOT, SKIRT_SPLIT, "skirtGrey"], [SKIRT_SPLIT, LEDGE, l.sole]] as const)
        q(mat, [[SKIRT_X, y0, s * Z], [BACK, y0, s * Z], [BACK, y1, s * Z], [SKIRT_X, y1, s * Z]], [0, 0, s]);
    q("underframe", [[SKIRT_X, SKIRT_FOOT, -Z], [BACK, SKIRT_FOOT, -Z], [BACK, SKIRT_FOOT, Z], [SKIRT_X, SKIRT_FOOT, Z]], [0, -1, 0]);
    q("underframe", [[SKIRT_X, SKIRT_FOOT, -Z], [SKIRT_X, LEDGE, -Z], [SKIRT_X, LEDGE, Z], [SKIRT_X, SKIRT_FOOT, Z]], [-e, 0, 0]);
    q("recess", [[BACK, SKIRT_FOOT, -Z], [BACK, LEDGE, -Z], [BACK, LEDGE, Z], [BACK, SKIRT_FOOT, Z]], [e, 0, 0]);
    q(l.sole, [[SKIRT_X, LEDGE, -Z], [BACK, LEDGE, -Z], [BACK, LEDGE, Z], [SKIRT_X, LEDGE, Z]], [0, 1, 0]);
  });
  m.scope("ledge", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        // the box beam over the buffer, its corner cut back, and the ribbed tread on it
        const ring: Ring = [[8.17, 0.52], [8.52, 0.52], [8.52, 1.36], [8.4, Z - 0.004], [8.17, Z - 0.004]];
        const turn = (r: Ring): Ring => { const t = r.map(([x, z]): [number, number] => [e * x, s * z]); return e * s > 0 ? t.reverse() : t; };
        m.prism(l.sole, turn(ring), 1.31, LEDGE);
        m.cap("recess", turn(ring), 1.31, false);
        m.prism("tread", turn([[8.0, 0.56], [8.5, 0.56], [8.5, 1.33], [8.38, Z - 0.05], [8.0, Z - 0.05]]), LEDGE - 0.01, LEDGE + 0.008);
        // the cheek beside the buffer, its front edge falling back to the skirt
        const upper: Ring = [[8.17, SKIRT_SPLIT], [8.27, SKIRT_SPLIT], [8.42, 1.31], [8.17, 1.31]];
        const lower: Ring = [[8.17, SKIRT_FOOT + 0.004], [8.2, SKIRT_FOOT + 0.004], [8.27, SKIRT_SPLIT], [8.17, SKIRT_SPLIT]];
        for (const [mat, r] of [[l.sole, upper], ["skirtGrey", lower]] as const) sweepZ(m, mat, e > 0 ? r : r.map(([x, y]): [number, number] => [-x, y]).reverse(), side(s, 1.36, Z - 0.004));
        // the three steps behind it
        for (const y of [1.17, 0.88, 0.58]) {
          const [a, b] = X(7.72, 8.02);
          surfacePanel(m, "recess", (x, v, d) => [x, v, s * (Z + d)], [0, 0, s], rect(a, y, b, y + 0.17), -0.01, 0.004);
          block(m, "steel", a + 0.02, b - 0.02, y + 0.006, y + 0.03, ...side(s, Z - 0.02, Z + 0.02));
        }
      });
    bk(l.sole, 8.17, 8.3, 1.27, LEDGE - 0.002, -0.519, 0.519);
    bk("recess", 8.2, 8.33, 1.0, 1.41, -0.4, 0.4);
    bk("tread", 8.29, 8.46, LEDGE - 0.035, LEDGE + 0.006, -0.17, 0.17);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.875, y = 1.06;
      const [a, b] = X(BACK - 0.01, 8.72), [p, r] = X(8.72, CD380_HALF - 0.05), [h0, h1] = X(CD380_HALF - 0.05, CD380_HALF);
      m.sweep("bogie", "x", ngon(8, 0.14, 0, z, y), a, ngon(8, 0.14, 0, z, y), b);
      m.sweep("steel", "x", ngon(8, 0.09, 0, z, y), p, ngon(8, 0.09, 0, z, y), r);
      const head = roundRect(z - 0.29, z + 0.29, y - 0.17, y + 0.17, 0.05, 2);
      m.scope("head", () => m.sweep("bufferPlate", "x", head, h0, head, h1));
    }
  });
  m.scope("coupling", () => {
    bk("bogie", 8.32, 8.62, 1.01, 1.12, -0.07, 0.07);
    for (const z of [-0.075, 0.075]) m.rod("steel", [e * 8.6, 1.08, z], [e * 8.56, 0.6, z * 0.6], 0.022, 5);
    bk("steel", 8.52, 8.6, 0.55, 0.63, -0.08, 0.08);
    m.rod("tapRed", [e * 8.57, 0.56, 0], [e * 8.57, 0.38, 0], 0.014, 5);
    // the main and brake pipes' cocks and their hoses hanging in loops
    for (const s of [-1, 1])
      for (const [z, mat] of [[0.27, "tapRed"], [0.43, "tapYellow"]] as const) {
        bk(mat, 8.32, 8.46, 1.13, 1.22, s * z - 0.045, s * z + 0.045);
        m.rod(mat, [e * 8.42, 1.2, s * (z + 0.05)], [e * 8.42, 1.33, s * (z + 0.05)], 0.012, 4);
        m.rod("hose", [e * 8.44, 1.17, s * z], [e * 8.58, 0.8, s * (z + 0.02)], 0.028, 5);
        m.rod("hose", [e * 8.58, 0.8, s * (z + 0.02)], [e * 8.5, 0.62, s * (z + 0.07)], 0.028, 5);
      }
  });
  // the plough: a dark apron leaning out to a pale blade in two halves, its lower corners round
  m.scope("plough", () => {
    for (const s of [-1, 1]) {
      const at = (y: number): number => (y > 0.44 ? 8.44 - 0.45 * (y - 0.44) : 8.44 - 0.12 * (0.44 - y));
      const part = (mat: string, h: ReadonlyArray<readonly [number, number]>) => m.slab(mat, h.map(([z, y]): Vec3 => [e * at(y), y, s * z]), [-e * 0.05, 0, 0]);
      part("skirtGrey", [[0, 0.44], [1.16, 0.44], [1.16, 0.92], [0, 0.92]]);
      part(l.plough, [[0.012, 0.16], [0.86, 0.16], [1.0, 0.21], [1.1, 0.3], [1.16, 0.44], [0.012, 0.44]]);
      bk("skirtGrey", 8.15, 8.36, 0.32, 0.8, ...side(s, 1.09, 1.15));
    }
    bk("recess", 8.3, 8.37, 0.18, 0.42, -0.06, 0.06);
  });
}

// --- the sides ---------------------------------------------------------------------------

/** The cab door: |x| span (drawn at both ends), y span; its window. */
const DOOR = { x: [6.08, 6.78] as const, y: [1.8, 3.67] as const, win: { hw: 0.185, y: [3.02, 3.62] as const } };

function sides(m: MeshBuilder, l: Cd380Livery): void {
  for (const sd of [-1, 1])
    m.scope(sd > 0 ? "right side" : "left side", () => {
      const at = onSide(SIDE_SHELL, sd), n: Vec3 = [0, 0, sd];
      // a panel with slanted ends, cut where the wall leans
      const slanted = (mat: string, half: (y: number) => number, y0: number, y1: number, d: number) => {
        const ys = [y0, ...HW_KINKS.filter((y) => y > y0 && y < y1), y1];
        for (let i = 1; i < ys.length; i++) {
          const [a, b] = [ys[i - 1]!, ys[i]!];
          surfacePanel(m, mat, at, n, [[-half(a), a], [half(a), a], [half(b), b], [-half(b), b]], -0.01, d);
        }
      };
      if (l.lower) m.scope("lower band", () => slanted(l.lower!, panelEnd, LEDGE, PANEL.moulding, 0.004));
      m.scope("moulding", () => {
        slanted(l.moulding, panelEnd, PANEL.moulding, PANEL.y[0], 0.014);
        for (const y of [PANEL.moulding + 0.01, PANEL.moulding + 0.075]) slanted(l.moulding, panelEnd, y, y + 0.025, 0.028);
      });
      m.scope("panel", () => slanted(l.panel, panelEnd, PANEL.y[0], PANEL.y[1], 0.006));
      // the louvres: each slat leans out to its lower lip, its underside in shadow
      m.scope("louvres", () => {
        const pitch = (PANEL.y[1] - PANEL.y[0]) / PANEL.slats;
        for (let i = 0; i < PANEL.slats; i++) {
          const lip = PANEL.y[0] + i * pitch + 0.03, top = PANEL.y[0] + (i + 1) * pitch - 0.012;
          const e = panelEnd(lip) - 0.05;
          const cut = lip > PLATE.y[0] - 0.05 && lip - 0.045 < PLATE.y[1] ? plateHalf(lip) + 0.03 : 0;
          for (const [a, b] of cut ? [[-e, -cut], [cut, e]] as const : [[-e, e]] as const) {
            m.facets(l.slat, triFan([at(a, lip, 0.045), at(b, lip, 0.045), at(b, top, 0.004), at(a, top, 0.004)]), n);
            m.facets(l.slatShade, triFan([at(a, lip - 0.028, 0.004), at(b, lip - 0.028, 0.004), at(b, lip, 0.045), at(a, lip, 0.045)]), [0, -1, sd]);
            for (const [x, k] of [[a, -1], [b, 1]] as const) m.facets(l.slatShade, [at(x, lip - 0.028, 0.004), at(x, lip, 0.045), at(x, top, 0.004)], [k, 0, 0]);
          }
        }
      });
      m.scope("emblem plate", () => slanted(l.panel, plateHalf, PLATE.y[0], PLATE.y[1], 0.026));
      l.side(m, sd);
      // the solebar: level over the bogies, falling to the skirt under the cab
      m.scope("solebar", () => {
        const z = side(sd, 1.3, SOLE_Z);
        sweepZ(m, l.sole, rect(-4.95, SOLE, 4.95, LEDGE), z);
        for (const e of [-1, 1]) sweepZ(m, l.sole, e > 0 ? [[4.95, SOLE], [SKIRT_X, SKIRT_SPLIT], [SKIRT_X, LEDGE], [4.95, LEDGE]] : [[-SKIRT_X, SKIRT_SPLIT], [-4.95, SOLE], [-4.95, LEDGE], [-SKIRT_X, LEDGE]], z);
        const zs: Place = (x, v, d) => [x, v, sd * (SOLE_Z + d)];
        surfaceDecal(m, "groove", zs, n, [rect(-0.66, SOLE + 0.03, -0.645, LEDGE), rect(-0.007, SOLE + 0.03, 0.007, LEDGE), rect(0.645, SOLE + 0.03, 0.66, LEDGE)], 0.004);
      });
      for (const e of [-1, 1]) m.scope(e > 0 ? "front door" : "rear door", () => cabDoor(m, sd, e, at, n));
    });
}

/** The cab door at end e of side sd: its seam, high window, shell-shaped handle recess, two long rails in dark slots and the steps. */
function cabDoor(m: MeshBuilder, sd: number, e: number, at: Place, n: Vec3): void {
  const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const xc = e * (DOOR.x[0] + DOOR.x[1]) / 2;
  const [d0, d1] = X(...DOOR.x);
  m.scope("seam", () => {
    const o = roundRect(d0, d1, DOOR.y[0], DOOR.y[1], 0.12, 3), i = roundRect(d0 + 0.016, d1 - 0.016, DOOR.y[0] + 0.016, DOOR.y[1] - 0.016, 0.105, 3);
    // the long uprights cut where the wall leans, so that the seam lies on it
    const ys = [SCREEN_FOOT, 3.4];
    o.forEach((a, k) => {
      const b = o[(k + 1) % o.length]!, p = i[k]!, r = i[(k + 1) % i.length]!;
      const cuts = [0, ...(Math.abs(b[1] - a[1]) > 1 ? ys.map((y) => (y - a[1]) / (b[1] - a[1])).sort((s, t) => s - t) : []), 1];
      const mix = (s: readonly [number, number], t: readonly [number, number], f: number): [number, number] => [s[0] + (t[0] - s[0]) * f, s[1] + (t[1] - s[1]) * f];
      surfaceDecal(m, "groove", at, n, cuts.slice(1).map((f, j) => [mix(a, b, cuts[j]!), mix(a, b, f), mix(p, r, f), mix(p, r, cuts[j]!)]), 0.005);
    });
  });
  m.scope("window", () => {
    surfacePanel(m, "black", at, n, roundRect(xc - DOOR.win.hw, xc + DOOR.win.hw, ...DOOR.win.y, 0.1, 2), -0.01, 0.012, [], HW_KINKS);
    surfacePanel(m, "screen", at, n, roundRect(xc - DOOR.win.hw + 0.035, xc + DOOR.win.hw - 0.035, DOOR.win.y[0] + 0.035, DOOR.win.y[1] - 0.035, 0.075, 2), -0.01, 0.017, [], HW_KINKS);
  });
  // the handle in a half-round recess at the door's leading edge
  m.scope("handle", () => {
    const x = e * (DOOR.x[1] - 0.02);
    const half: Ring = Array.from({ length: 7 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 6; return [x + e * 0.17 * Math.cos(a), 2.1 + 0.2 * Math.sin(a)] as [number, number]; });
    surfacePanel(m, "handleWell", at, n, half, -0.01, 0.006);
    block(m, "steel", ...X(DOOR.x[1] - 0.14, DOOR.x[1] - 0.03), 2.06, 2.09, ...side(sd, 1.5, 1.53));
  });
  m.scope("rails", () => {
    for (const hx of [DOOR.x[0] - 0.1, DOOR.x[1] + 0.06]) {
      const x = e * hx;
      surfacePanel(m, "recess", at, n, rect(x - 0.05, 1.512, x + 0.05, 3.307), -0.01, 0.007, [], HW_KINKS);
      block(m, "railSilver", x - 0.02, x + 0.02, 1.3, 3.24, ...side(sd, 1.47, 1.542));
    }
  });
  m.scope("steps", () => {
    const [a, b] = X(6.27, 6.61);
    surfacePanel(m, "recess", at, n, rect(a, 1.515, b, 1.65), -0.01, 0.006);
    for (const y of [1.06, 0.6]) surfacePanel(m, "recess", (x, v, d) => [x, v, sd * (SOLE_Z + d)], n, rect(a, y, b, y + 0.17), -0.01, 0.004);
    for (const y of [1.515, 1.06, 0.6]) block(m, "steel", a + 0.02, b - 0.02, y + 0.006, y + 0.028, ...side(sd, SOLE_Z - 0.02, SOLE_Z + 0.02));
  });
}

// --- the roof ------------------------------------------------------------------------------

/** The glazed shoulders on the -z side from the +x end (turned about on +z): each fairing's x span, whether it is the tall one, its lights. */
const FAIRINGS: ReadonlyArray<{ x: readonly [number, number]; tall?: boolean; hatch?: boolean; lights: ReadonlyArray<readonly [number, number]> }> = [
  { x: [3.72, 5.46], lights: [[4.66, 5.34], [3.88, 4.56]] },
  { x: [2.5, 3.72], hatch: true, lights: [] },
  { x: [-1.3, 2.5], tall: true, lights: [0, 1, 2, 3, 4].map((i) => [2.38 - (i + 1) * 0.72 + 0.08, 2.38 - i * 0.72] as const) },
  { x: [-2.62, -1.3], lights: [[-2.44, -1.52]] },
  { x: [-5.46, -2.62], lights: [[-3.9, -2.78], [-5.3, -4.02]] },
];
/** The fairings' outer faces from the eaves to the top edge, [z, y]: one slope, the tall one's bent over. */
const LOW: Ring = [[1.432, 3.745], [1.07, 4.3]];
const TALL: Ring = [[1.432, 3.745], [1.22, 4.17], [0.98, 4.47]];

function shoulders(m: MeshBuilder, l: Cd380Livery): void {
  for (const sd of [-1, 1])
    m.scope(sd > 0 ? "right shoulder" : "left shoulder", () => {
      const X = (a: number, b: number): [number, number] => (sd < 0 ? [a, b] : [-b, -a]);
      FAIRINGS.forEach((f, i) =>
        m.scope(f.hatch ? "hatch" : `fairing ${i + 1}`, () => {
          const out = f.tall ? TALL : LOW, top = out[out.length - 1]!;
          const sec: Ring = [...out, [top[0] - 0.2, top[1]], [0.76, 4.1], [1.2, 3.745]];
          const ring = (r: Ring): Ring => (sd > 0 ? r : r.map(([z, y]): [number, number] => [-z, y]).reverse());
          const [a, b] = X(f.x[0], f.x[1]);
          m.sweep(l.shoulder, "x", ring(sec), a, ring(sec), b);
          for (const [p, q] of f.hatch ? [[f.x[0] + 0.1, f.x[1] - 0.25] as const] : f.lights) {
            const [x0, x1] = X(p, q);
            for (let k = 1; k < out.length; k++) {
              const [[z0, y0], [z1, y1]] = [out[k - 1]!, out[k]!];
              const len = Math.hypot(z1 - z0, y1 - y0), nz = (y1 - y0) / len, ny = (z0 - z1) / len;
              const t0 = k === 1 ? 0.26 : -0.004, t1 = k === out.length - 1 ? (f.tall ? 0.9 : 0.86) : 1.004;
              const P = (x: number, t: number): Vec3 => [x, y0 + (y1 - y0) * t + ny * 0.008, sd * (z0 + (z1 - z0) * t + nz * 0.008)];
              m.slab(f.hatch ? "hatch" : "roofGloss", [P(x0, t0), P(x1, t0), P(x1, t1), P(x0, t1)], [0, -ny * 0.03, -sd * nz * 0.03]);
            }
          }
        }));
    });
}

function roof(m: MeshBuilder, l: Cd380Livery): void {
  shoulders(m, l);
  m.scope("roof deck", () => block(m, "roofTop", -5.44, 5.44, 4.15, 4.285, -0.86, 0.86));
  // the high-voltage gear on the deck: the breaker, the resistor and transformer housings, busbars on insulators
  m.scope("roof gear", () => {
    block(m, "gear", -0.62, 0.5, 4.28, 4.56, -0.42, 0.3);
    block(m, "gear", -3.3, -2.5, 4.28, 4.47, -0.55, -0.05);
    block(m, "gearDark", 1.0, 1.7, 4.28, 4.45, -0.1, 0.5);
    tubeX(m, "gear", 0.14, 2.2, 4.52, 0.2, 2.85, 4.52, 0.2, 10);
    for (const x of [2.35, 2.7]) insulator(m, x, 0.2, 4.28, 4.4);
    for (const x of [-3.6, -1.7, 1.9, 3.5]) insulator(m, x, -0.3, 4.28, 4.637);
    tubeX(m, "copper", 0.022, -3.86, 4.62, -0.3, 3.86, 4.62, -0.3, 6);
  });
  m.scope("horns", () => {
    for (const e of [-1, 1])
      for (const s of [-1, 1]) {
        const r = (a: number, b: number, w: number): Ring => { const z = s * 0.5, [x0, x1] = e > 0 ? [a, b] : [-b, -a]; return [[x1, z + w], [x1, z - w], [x0, z - w], [x0, z + w]]; };
        m.loft(l.roof, r(6.45, 7.02, 0.24), 4.19, r(6.55, 6.8, 0.13), 4.37);
        const h = ngon(8, 0.075, 0, s * 0.5, 4.42), [a, b] = e > 0 ? [6.6, 6.86] : [-6.86, -6.6];
        m.sweep("black", "x", h, a, h, b);
      }
  });
  // the joint between the brow and the machine room's roof
  m.scope("roof joint", () => {
    const pts = HW.filter(([y]) => y >= EAVES);
    for (const e of [-1, 1]) for (const s of [-1, 1])
      for (let i = 1; i < pts.length; i++) {
        const [[y0, z0], [y1, z1]] = [pts[i - 1]!, pts[i]!], len = Math.hypot(z1 - z0, y1 - y0), n: Vec3 = [0, (z0 - z1) / len, (s * (y1 - y0)) / len];
        const P = (x: number, y: number, z: number): Vec3 => [e * x, y + n[1] * 0.004, s * z + n[2] * 0.004];
        m.facets("groove", triFan([P(6.875, y0, z0), P(6.895, y0, z0), P(6.895, y1, z1), P(6.875, y1, z1)]), n);
      }
  });
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => singleArm(m, { xc: e * PANTO.x, roofY: 4.285, baseY: PANTO.base, h: -e, raised: e < 0 }));
  });
}

/** The single-arm pantographs: base centre |x|, base height. */
const PANTO = { x: 4.5, base: 4.45 } as const;

// --- the running gear ------------------------------------------------------------------------

/** The bogies' centres |x|, half the wheelbase, the wheels' radius. */
const BOGIE = { x: 4.35, hb: 1.25, r: 0.625 } as const;

/** A bogie: disc-braked wheelsets, plate frames, and outside them on each side the tall pair of flexicoil springs under the solebar with a yaw damper. */
function runningGear(m: MeshBuilder, xc: number): void {
  m.bogie(() => {
    const N = 20, R = BOGIE.r, ay = R * Math.cos(Math.PI / N);
    for (const dx of [-BOGIE.hb, BOGIE.hb])
      m.scope("wheelset", () => {
        const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
        m.sweep("steel", "z", axle, -1.0, axle, 1.0);
        for (const s of [-1, 1]) {
          sweepZ(m, "steel", ngon(N, R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
          sweepZ(m, "wheel", ngon(16, R * 0.8, 0, x, ay), side(s, 0.8, 0.82));
          m.scope("axle box", () => sweepZ(m, "bogie", ngon(8, 0.17, Math.PI / 8, x, ay), side(s, 0.82, 1.06)));
          m.scope("primary suspension", () => { for (const d of [-0.27, 0.27]) sweepZ(m, "spring", rect(x + d - 0.07, ay - 0.1, x + d + 0.07, ay + 0.2), side(s, 0.93, 1.05)); });
        }
        const motor = ngon(10, 0.3, 0, x - Math.sign(dx) * 0.53, ay + 0.02);
        m.sweep("bogie", "z", motor, -0.55, motor, 0.55);
      });
    m.scope("frame", () => {
      const top: Ring = [[-1.85, 0.92], [-0.9, 0.96], [-0.62, 0.82], [0.62, 0.82], [0.9, 0.96], [1.85, 0.92]];
      const low: Ring = [[-1.85, 0.8], [-0.95, 0.78], [-0.7, 0.42], [0.7, 0.42], [0.95, 0.78], [1.85, 0.8]];
      for (const s of [-1, 1]) plate(m, "bogie", top.map(([u, v]) => [xc + u, v]), low.map(([u, v]) => [xc + u, v]), ...side(s, 0.92, 1.08));
      for (const u of [-0.5, 0.5]) block(m, "bogie", xc + u - 0.08, xc + u + 0.08, 0.55, 0.8, -0.93, 0.93);
    });
    m.scope("secondary suspension", () => {
      for (const s of [-1, 1]) {
        block(m, "bogie", xc - 0.42, xc + 0.42, 0.4, 0.5, ...side(s, 1.07, 1.44));
        for (const d of [-0.19, 0.19]) coil(m, "coilSpring", xc + d, s * 1.28, 0.5, 1.165, 0.165, 4, 6);
        m.rod("spring", [xc - 0.45, 0.72, s * 1.2], [xc - 1.15, 0.9, s * 1.2], 0.055, 6);
        m.rod("spring", [xc + 0.45, 0.72, s * 1.2], [xc + 1.15, 0.9, s * 1.2], 0.055, 6);
      }
    });
  });
}

function underframe(m: MeshBuilder): void {
  m.scope("floor", () => block(m, "underframe", -SKIRT_X + 0.002, SKIRT_X - 0.002, 1.17, 1.26, -1.34, 1.34));
  m.scope("equipment", () => {
    block(m, "underframe", -2.0, 1.9, 0.42, 1.185, -1.15, 1.15);
    for (const s of [-1, 1]) {
      // the lifting brackets under the solebar, a grey cabinet, a tank
      for (const x of [-1.15, 0.35]) sweepZ(m, "bogie", [[x + 0.1, 0.6], [x + 0.32, 0.6], [x + 0.5, 1.19], [x, 1.19]], side(s, 1.14, 1.42));
      block(m, "gearDark", ...(s > 0 ? [0.95, 1.75] : [-1.85, -1.25]) as [number, number], 0.62, 1.19, ...side(s, 1.14, 1.36));
      tubeX(m, "bogie", 0.13, -0.6, 0.62, s * 1.24, 0.25, 0.62, s * 1.24, 8);
    }
  });
}

// --- the whole ---------------------------------------------------------------------------------

const PALETTE: Record<string, MaterialSpec> = {
  groove: c("#4a4e52", 0.7), rim: c("#a7acae", 0.4), hatch: c("#a3a49c", 0.6), handleWell: c("#5f656a", 0.7), roofGloss: { color: "#2f3944", metallic: 0.3, roughness: 0.2 }, roofTop: c("#4e5357", 0.8),
  tailLamp: { color: "#9e1b1b", roughness: 0.3, lamp: { role: "tail" } }, lampFrame: c("#dadddf", 0.35), lampDark: { color: "#30363c", metallic: 0.3, roughness: 0.2 },
  bogie: c("#2c2d30", 0.8), steel: c("#5a5e62", 0.5), spring: c("#323436", 0.7), coilSpring: c("#26282b", 0.55), wheel: c("#36383b", 0.6), bufferPlate: c("#565a5e", 0.75),
  black: c("#1e1f21", 0.7), recess: c("#191a1c", 0.85), skirtGrey: c("#3b3e42", 0.7), screen: { color: "#4a5966", metallic: 0.4, roughness: 0.1, glass: true }, railSilver: c("#d2d5d7", 0.35),
  tapRed: c("#c9242b", 0.5), tapYellow: c("#e6b81e", 0.5), hose: c("#232427", 0.8), gear: c("#7c8184", 0.6), gearDark: c("#43474a", 0.7), copper: c("#8a5a3a", 0.5),
};

/** The CD 380 in a livery. */
export function cd380(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder({ ...KIT_PALETTE, ...PALETTE, ...l.palette });
  m.scope("body", () => {
    m.scope("shell", () => {
      // the straight body between the two faces: the sides cut at the section's corners and the paint's edges
      const ys = [...new Set([...HW_KINKS, ...l.bands.flatMap(([a, b]) => [a, b])])].filter((y) => y >= FOOT && y <= CROWN).sort((a, b) => a - b);
      for (let i = 1; i < ys.length; i++) {
        const [y0, y1] = [ys[i - 1]!, ys[i]!], yc = (y0 + y1) / 2;
        const mat = l.bands.find(([a, b]) => yc > a && yc < b)?.[2] ?? l.roof;
        const [z0, z1] = [lerpTable(HW, y0), lerpTable(HW, y1)];
        for (const s of [-1, 1]) m.facets(mat, triFan([[-JOIN_X, y0, s * z0], [JOIN_X, y0, s * z0], [JOIN_X, y1, s * z1], [-JOIN_X, y1, s * z1]]), [0, z0 - z1, s * (y1 - y0)]);
      }
      const z = lerpTable(HW, CROWN);
      m.facets(l.roof, triFan([[-JOIN_X, CROWN, -z], [JOIN_X, CROWN, -z], [JOIN_X, CROWN, z], [-JOIN_X, CROWN, z]]), [0, 1, 0]);
    });
    underframe(m);
    sides(m, l);
    const face = faceOf(l);
    for (const e of [1, -1] as const)
      m.scope(e > 0 ? "front cab" : "rear cab", () => {
        drawFaceOn(m, face, e, e * TIP_X, SECTION);
        underCab(m, l, e);
      });
    roof(m, l);
  });
  m.scope("bogies", () => { for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => runningGear(m, e * BOGIE.x)); });
  return m;
}

/** The distant model (the box kit's): the same rake, brow and paint in coarser profiles, the windscreens and the glazed shoulders. */
function lodSpec(l: Cd380Livery): LocoSpec {
  const tip = (y: number) => TIP_X - CD380_RAKE * (y - FOOT);
  return {
    palette: { ...PALETTE, ...l.palette },
    y0: SOLE,
    tip: [[SOLE, 8.4], [LEDGE, 8.32], [SCREEN.head, tip(SCREEN.head)], [CROWN, 7.0]],
    hw: [[SOLE, 1.5], [EAVES, 1.42], [CROWN, 0.72]],
    endPlan: (y, w) => [[0, 0], [w - 0.5, 0.1], [w, y > LEDGE ? 0.5 : 0.25]],
    corner: "end",
    side: l.lodSide, end: l.lodEnd, roof: l.roof,
    buffers: CD380_HALF, beam: 8.5,
    frame: { y0: 0.46, y1: SOLE - 0.005, half: 8.2, hw: 1.35, mat: "underframe" },
    bogies: [-BOGIE.x, BOGIE.x].map((xc) => ({ xc, axles: [-BOGIE.hb, BOGIE.hb], wheelR: BOGIE.r, frameTop: 0.95 })),
    sideItems: [{ kind: "window", name: "door window", x: [6.25, 6.6], y: DOOR.win.y, mirror: true }],
    endItems: [{ kind: "window", name: "windscreen", z: [-1.0, 1.0], y: [SCREEN.foot + 0.03, SCREEN.head - 0.1] }],
    roofItems: [{ name: "roof deck", x: [-5.46, 5.46], w: [1.12, 0.95], y: [4.1, 4.36], mat: l.shoulder === "roofGrey" ? "roofGrey" : "roofGloss" }],
    number: l.number,
  };
}

export function cd380Lod(v?: ParamValues): MeshBuilder {
  return boxLocoLod(lodSpec(liveryOf(v)));
}

/** The design (registered in czModern.ts): 88 t, 6,400 kW, 200 km/h (the ZSSK 381: 160 km/h). */
export const CD380: ProceduralDesign = {
  id: "proc-vehicle-cd-380", title: "CD 380", build: cd380, buildLod: cd380Lod, params: CD380_PARAMS,
  game: { weight: 88, power: 6400, maxspeed: 200, accel: null, variants: [{ params: { livery: "zssk" }, maxspeed: 160 }] }, catalog: ELECTRIC_LOCO_CATALOG, references: "cd-380",
};
