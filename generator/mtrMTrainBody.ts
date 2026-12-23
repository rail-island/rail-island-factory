// The MTR M-Train's cars behind the cab face (mtrMTrain.ts): their types and
// measures, paint, body section, sides, doors, roof and running gear.
//
// Measured on assets/mtr-m-train/:
// - photo-d737-side.jpg (211 px/m up, 173 px/m along: the side is seen at about 35
//   degrees): door edges 1.92 m from the end and 4.54 m apart, the outline 1.64 m wide
//   and 2.92 m up, thick black seals; a leaf's pane 0.57 m by 0.77 m (2.00 to 2.77 m)
//   with 0.1 m corners; the window 1.47 m by 0.76 m in a proud 1.6 m frame, its bar at
//   2.53 m; the side's fold at 1.83 m; the cantrail 2.95 to 3.09 m, the roof's upright
//   edge above it; the solebar 0.84 to 1.05 m; the bogie's sprung, drop-centre frame.
// - photo-a164-front-three-quarter.jpg: the roof's arc (3.42 m up at 1.27 m out), the
//   side leaning in 0.15 m over the fold.
// - photo-a174-three-quarter.jpg (one projective fit along the doors): the cab moulding
//   0.78 m deep at the waist, the cab door behind it, the air-conditioning decks.
// - photo-drl-p505-front.jpg (the same fit): the Disneyland cars keep doors 1, 3 and 5
//   of the urban body, a head in each place between them, 2.25 m apart.
// - photo-drltrain.jpg: their lower side navy from the fold down, a yellow ribbon on it.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { ngon } from "./meshBuilder.ts";
import type { Coach } from "./csdCoachParts.ts";
import { block, side } from "./vehicleParts.ts";
import type { Pt } from "./sliceLoft.ts";
import { sideAt, sideDecal, sideLettering, type SliceBody } from "./sliceBody.ts";
import { openable, plugMove, LEAF_GAP } from "./doors.ts";
import { strokeWidth } from "./strokeFont.ts";

/** The cars drawn: the urban A to D cars, and the Disneyland line's P and Q cars (the A and C cars in its livery). */
export type MtrCar = "aCar" | "bCar" | "cCar" | "dCar" | "pCar" | "qCar";
export type MtrLivery = "refurbished" | "retro" | "disneyland";
/** A cab car's front: the 1998 refurbished mask, the 1979 original glass-fibre front, the Disneyland line's. */
export type MtrFront = "refurbished" | "original" | "disney";

/** Body lengths (m): a cab car from its cab face, the others between their end walls. */
export const MTR_BODY = { cab: 22.85, middle: 22.0 } as const;
/** Bogie centres, symmetric about the body's middle (scaled from the photographs). */
export const MTR_BOGIE_CENTRES = 15.6;
export const MTR_WHEELBASE = 2.5;
export const WHEEL_R = 0.425;
/** The crown above the rail. */
export const MTR_HEIGHT = 3.7;
/** Half the body width: 3.06 m, inside the repository envelope (the real car is 3.11 m). */
export const W = 1.53;
/** The solebar's foot and top, the side's fold (the widest line) and the roof's edge. */
export const BOTTOM = 0.84;
export const SOLE = 0.98;
export const FOLD = 1.83;
export const SHOULDER = 3.1;
/** The side leans in by this over the fold. */
export const LEAN = 0.905;
/** Where the cab's moulding ends and the car's own side starts. */
export const CAB_JOIN = 0.78;
/** Window panes' heights: between the doors and in the door leaves. */
export const WIN: [number, number] = [1.99, 2.77];
const LEAF_WIN: [number, number] = [1.98, 2.8];
/** A door's outline (y) and the black seals round its leaves. */
export const DOOR_Y: [number, number] = [1.1, 2.94];
export const SEAM = 0.05;
const DOOR_PITCH = 4.5;
const DOOR_W = 1.64;
/** The cantrail band over the doors. */
const CANTRAIL: [number, number] = [2.955, 3.085];

export const isCab = (car: MtrCar) => car === "aCar" || car === "pCar";
export const hasPantograph = (car: MtrCar) => car === "cCar" || car === "qCar";
export const isDisney = (car: MtrCar) => car === "pCar" || car === "qCar";
export const bodyLength = (car: MtrCar): number => (isCab(car) ? MTR_BODY.cab : MTR_BODY.middle);
/** Bogie centres, d metres back from the body's +X end. */
export function mtrBogies(car: MtrCar): [number, number] {
  const L = bodyLength(car);
  return [L / 2 - MTR_BOGIE_CENTRES / 2, L / 2 + MTR_BOGIE_CENTRES / 2];
}
/** A cab car's front: the Disneyland P car's own, the 1979 front with the retro livery, else the refurbished mask. */
export const mtrFront = (car: MtrCar, livery: MtrLivery): MtrFront => (isDisney(car) ? "disney" : livery === "retro" ? "original" : "refurbished");

// --- paint ----------------------------------------------------------------------------------

export interface Scheme {
  palette: Record<string, MaterialSpec>;
}

const c = (color: string, roughness = 0.4, metallic?: number): MaterialSpec => ({ color, roughness, ...(metallic !== undefined ? { metallic } : {}) });

export const MTR_SCHEMES: Record<"refurbished" | "retro" | "disney", Scheme> = {
  // brushed aluminium sides, the silver cab moulding round the charcoal mask, the grey emergency door
  refurbished: {
    palette: { body: c("#e8eaec", 0.35, 0.2), lower: c("#e0e2e4", 0.35, 0.2), cap: c("#d3d7da", 0.35, 0.2), mask: c("#36363a", 0.4), door: c("#47474c", 0.45), plate: c("#a9b4ba", 0.4, 0.2), roof: c("#77625a", 0.8), quarter: c("#36363a", 0.4), display: { ...c("#33322c", 0.3), lamp: { role: "head" } } },
  },
  // the 1979 trains: unpainted aluminium sides, the front finished to match them (the same colour seen from the
  // front as from the side), a wide red stripe and a thin one under it
  retro: {
    palette: { body: c("#eceeef", 0.35, 0.2), lower: c("#e4e6e7", 0.35, 0.2), cap: c("#eceeef", 0.35, 0.2), mask: c("#eceeef", 0.35, 0.2), door: c("#d9dde2", 0.35, 0.2), plate: c("#d6d9db", 0.45, 0.2), roof: c("#77625a", 0.8), quarter: c("#eceeef", 0.35, 0.2) },
  },
  // the Disneyland Resort Line: white over navy sides, the navy mask up into the navy roof, its yellow edge
  disney: {
    palette: { body: c("#f3f1ea", 0.4), lower: c("#2c3a8f", 0.35), cap: c("#f3f1ea", 0.4), mask: c("#2c3a8f", 0.35), door: c("#2c3a8f", 0.35), plate: c("#d3d7da", 0.35, 0.3), roof: c("#303c7d", 0.6), quarter: c("#2c3a8f", 0.35), aircon: c("#27305f", 0.7), grille: c("#1b1f38", 0.9), ledge: c("#c9cdd1", 0.4, 0.3), sill: c("#6f7276", 0.6, 0.1) },
  },
};
export const schemeOf = (car: MtrCar, livery: MtrLivery): Scheme => MTR_SCHEMES[isDisney(car) ? "disney" : livery === "retro" ? "retro" : "refurbished"];
export const paletteOf = (s: Scheme): Record<string, MaterialSpec> => ({ ...PALETTE, ...s.palette });

const PALETTE: Record<string, MaterialSpec> = {
  glass: { ...c("#33404a", 0.12, 0.2), glass: true },
  cabGlass: { ...c("#2b3841", 0.1, 0.25), glass: true },
  frame: c("#c4c8cb", 0.35, 0.4),
  rubber: c("#1c1c1e", 0.9),
  seam: c("#1d1d20", 0.9),
  hairline: c("#232326", 0.8),
  navyLine: c("#18204f", 0.6),
  red: c("#c8203a", 0.4),
  bossRim: c("#8f1530", 0.45),
  yellow: c("#edab25", 0.4),
  ledge: c("#b9bcbd", 0.45, 0.2),
  mickey: c("#c8283a", 0.4),
  white: c("#f4f4f2", 0.4),
  display: { ...c("#c4391c", 0.35), lamp: { role: "head" } },
  digits: { ...c("#e8a13c", 0.3), lamp: { role: "head" } },
  destination: { ...c("#f0503c", 0.3), lamp: { role: "head" } },
  lampClear: { ...c("#b3b9b8", 0.15), lamp: { role: "head" } },
  lampGlass: { ...c("#f0ead0", 0.15), lamp: { role: "head" } },
  lampRed: { ...c("#c8202c", 0.3), lamp: { role: "tail" } },
  lampRim: c("#aeb3b7", 0.3, 0.5),
  bumper: c("#c3c7cb", 0.3, 0.35),
  sill: c("#a39e98", 0.6, 0.1),
  under: c("#232527", 0.85),
  underframe: c("#2b2d2f", 0.85),
  equipment: c("#3a3d40", 0.8),
  box: c("#4a4c4e", 0.75),
  bogie: c("#45474a", 0.75),
  spring: c("#222325", 0.9),
  wheel: c("#4a4c4f", 0.6, 0.3),
  motor: c("#2e3033", 0.8),
  bellows: c("#2a2b2d", 0.9),
  coupler: c("#55585b", 0.55, 0.3),
  aircon: c("#665650", 0.75),
  grille: c("#2c2827", 0.9),
  lettering: c("#202124", 0.5),
  pantograph: c("#5a5d63", 0.6, 0.2),
  carbon: c("#2b2b2b", 0.8),
  steel: c("#6d7176", 0.5, 0.5),
  insulator: c("#c8c8c0", 0.4),
};

// --- the body -------------------------------------------------------------------------------

/** How far behind the Disneyland front the roof's white shoulder climbs higher (photo-drl-p503). */
const WHITE_TO = 1.95;
/** The top of the roof's lowest facet, white on a Disneyland car. */
export const CANTRAIL_TOP = 3.29;

/** The car's section: the solebar, the lower side tucked in under the fold, the upper side leaning in, the flat arc of the roof. */
export function profile(car: MtrCar): SliceBody {
  const L = bodyLength(car);
  return {
    length: L,
    B: () => BOTTOM,
    wl: () => 1.42,
    A: () => SOLE,
    wa: () => 1.45,
    Y: () => FOLD,
    w: () => W,
    S: () => SHOULDER,
    C: () => MTR_HEIGHT,
    edges: () => [],
    lean: LEAN,
    arc: 7,
    arcPower: 2.6,
    foldLower: true,
    stations: car === "pCar" ? [CAB_JOIN, WHITE_TO, L] : [isCab(car) ? CAB_JOIN : 0, L],
  };
}

/** The paint of edge k of a slice (0 the bottom, 1 the solebar, 2 the lower side, 3 the upper side, then the arc). */
export function edgeMat(car: MtrCar, d: number, k: number): string {
  if (k === 0) return "under";
  if (k === 1) return "sill";
  if (k === 2) return "lower";
  if (k === 3) return "body";
  // the Disneyland cars' white side runs on over the doors onto the roof's edge
  return isDisney(car) && k <= (car === "pCar" && d < WHITE_TO ? 5 : 4) ? "body" : "roof";
}

export interface Layout {
  /** Door spans (d0, d1). */
  doors: Array<[number, number]>;
  /** Window spans between the doors, over the frame. */
  windows: Array<[number, number]>;
  /** The Disneyland cars' Mickey-head windows, their centres. */
  mickeys: number[];
  /** The cab door behind the front's moulding (d0, d1). */
  cabDoor?: [number, number];
}

export const MICKEY = { y: 2.31, r: 0.36, ear: 0.2, earDx: 0.33, earDy: 0.3 };

/**
 * The side layouts. An urban car: five doors 4.5 m apart, the last 2.0 m from the inner
 * end, a window midway between two doors. A Disneyland car is the same body with the
 * first, third and fifth door kept: three heads between two doors, 2.25 m apart. A cab
 * car has its cab door behind the front's moulding.
 */
export function mtrLayout(car: MtrCar): Layout {
  const L = bodyLength(car);
  const centres = [0, 1, 2, 3, 4].map((i) => L - 2.0 - (4 - i) * DOOR_PITCH);
  const kept = isDisney(car) ? [centres[0]!, centres[2]!, centres[4]!] : centres;
  const doors = kept.map((x): [number, number] => [x - DOOR_W / 2, x + DOOR_W / 2]);
  const windows = isDisney(car) ? [] : centres.slice(0, 4).map((x): [number, number] => [x + DOOR_PITCH / 2 - 0.8, x + DOOR_PITCH / 2 + 0.8]);
  const mickeys = isDisney(car) ? [centres[0]!, centres[2]!].flatMap((x) => [1, 2, 3].map((i) => x + (i * DOOR_PITCH) / 2)) : [];
  const out: Layout = { doors, windows, mickeys };
  if (isCab(car)) out.cabDoor = [0.82, 1.3];
  return out;
}

type AtX = (d: number) => number;

/** A rounded rectangle in (d, y). */
export function roundBox(d0: number, d1: number, y0: number, y1: number, r: number, k = 4): Pt[] {
  const out: Pt[] = [];
  const at: Array<[number, number, number]> = [[d1 - r, y1 - r, 0], [d0 + r, y1 - r, 1], [d0 + r, y0 + r, 2], [d1 - r, y0 + r, 3]];
  for (const [cd, cy, q] of at)
    for (let i = 0; i <= k; i++) {
      const a = ((q + i / k) * Math.PI) / 2;
      out.push([cd + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  return out;
}

const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

/** A convex outline (d, y) laid on one plane of the side (all of it over the fold, or all under it), `proud` off it, and the plane's normal. */
function onSide(p: SliceBody, X: AtX, s: number, poly: Pt[], proud: number): { pts: Vec3[]; n: Vec3 } {
  const ym = poly.reduce((t, q) => t + q[1], 0) / poly.length;
  const q = sideAt(p, p.length / 2, ym, s);
  const n = q.n, z0 = q.z;
  const slope = -n[1] / n[2];
  return { pts: poly.map(([d, y]): Vec3 => [X(d), y + n[1] * proud, z0 + (y - ym) * slope + n[2] * proud]), n };
}

/** A flat plate on the side, `depth` deep. */
function plate(m: MeshBuilder, p: SliceBody, X: AtX, s: number, mat: string, poly: Pt[], proud: number, depth: number): void {
  const { pts, n } = onSide(p, X, s, poly, proud);
  m.slab(mat, pts, [0, -n[1] * depth, -n[2] * depth]);
}

/** The face of a pane or rim alone, a few millimetres off what it lies on. */
function pane(m: MeshBuilder, p: SliceBody, X: AtX, s: number, mat: string, poly: Pt[], proud: number): void {
  const { pts, n } = onSide(p, X, s, poly, proud);
  const t: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) t.push(pts[0]!, pts[i]!, pts[i + 1]!);
  m.facets(mat, t, n);
}

/** A rectangle across the fold: a plate on each plane, meeting at it. */
function folded(m: MeshBuilder, p: SliceBody, X: AtX, s: number, mats: [string, string], d0: number, d1: number, y0: number, y1: number, proud: number, depth: number): void {
  plate(m, p, X, s, mats[0], rect(d0, d1, y0, FOLD), proud, depth);
  plate(m, p, X, s, mats[1], rect(d0, d1, FOLD, y1), proud, depth);
}

/** A window: its proud frame, the glass and the bar under its upper hopper. */
function sideWindow(m: MeshBuilder, p: SliceBody, X: AtX, s: number, d0: number, d1: number): void {
  m.scope("frame", () => plate(m, p, X, s, "frame", roundBox(d0, d1, WIN[0] - 0.065, WIN[1] + 0.055, 0.17), 0.012, 0.02));
  m.scope("glass", () => pane(m, p, X, s, "glass", roundBox(d0 + 0.065, d1 - 0.065, WIN[0], WIN[1], 0.11), 0.017));
  m.scope("hopper", () => plate(m, p, X, s, "frame", rect(d0 + 0.06, d1 - 0.06, 2.51, 2.555), 0.024, 0.01));
}

/** An ellipse's outline in (d, y). */
const oval = (cd: number, cy: number, rd: number, ry: number, n: number): Pt[] =>
  Array.from({ length: n }, (_, i): Pt => [cd + rd * Math.cos((2 * Math.PI * i) / n), cy + ry * Math.sin((2 * Math.PI * i) / n)]);

/** A Mickey-head window at d: the red rim behind, the glass of the head and of the two upright ears (each a plane of its own). */
function mickeyWindow(m: MeshBuilder, p: SliceBody, X: AtX, s: number, d: number): void {
  const { y, r, ear, earDx, earDy } = MICKEY;
  const t = 0.042;
  m.scope("rim", () => {
    pane(m, p, X, s, "mickey", oval(d, y, r + t, r + t, 20), 0.005);
    for (const e of [-1, 1]) pane(m, p, X, s, "mickey", oval(d + e * earDx, y + earDy, ear + t, ear + 0.03 + t, 16), e < 0 ? 0.008 : 0.011);
  });
  m.scope("glass", () => {
    pane(m, p, X, s, "glass", oval(d, y, r, r, 20), 0.014);
    for (const e of [-1, 1]) pane(m, p, X, s, "glass", oval(d + e * earDx, y + earDy, ear, ear + 0.03, 16), e < 0 ? 0.017 : 0.02);
  });
}

/** The Disneyland cars' yellow ribbon: its lower and upper edge at d, waving along the navy lower side. */
function ribbonAt(d: number): [number, number] {
  const a = ((d - CAB_JOIN) * 2 * Math.PI) / 2.25;
  const mid = 1.44 + 0.05 * Math.sin(a);
  const half = 0.045 + 0.022 * Math.cos(a * 2);
  return [mid - half, mid + half];
}

/** The ribbon over d0..d1, `proud` off the side. */
function ribbon(m: MeshBuilder, p: SliceBody, X: AtX, s: number, d0: number, d1: number, proud: number): void {
  if (d1 - d0 < 0.02) return;
  const n = Math.max(2, Math.ceil((d1 - d0) / 0.28));
  const tris: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const [da, db] = [d0 + ((d1 - d0) * i) / n, d0 + ((d1 - d0) * (i + 1)) / n];
    const [a, b] = [ribbonAt(da), ribbonAt(db)];
    tris.push([da, a[0]], [db, b[0]], [db, b[1]], [da, a[0]], [db, b[1]], [da, a[1]]);
  }
  sideDecal(m, p, X, s, "yellow", tris, proud);
}

/**
 * A double-leaf sliding door: the thick black seals round the doorway cut through the
 * shell and the two leaves, each with its tall rounded pane (oval on a Disneyland car),
 * that step out a little and slide apart along the side (doors.ts).
 */
function sideDoor(m: MeshBuilder, p: SliceBody, X: AtX, s: number, d0: number, d1: number, disney: boolean): void {
  const [y0, y1] = DOOR_Y;
  const black: [string, string] = ["seam", "seam"];
  m.scope("seals", () => {
    folded(m, p, X, s, black, d0, d0 + SEAM, y0, y1, 0.014, 0.04);
    folded(m, p, X, s, black, d1 - SEAM, d1, y0, y1, 0.014, 0.04);
    plate(m, p, X, s, "seam", rect(d0 + SEAM, d1 - SEAM, y1 - 0.02, y1), 0.014, 0.04);
  });
  const [a, b] = [d0 + SEAM, d1 - SEAM];
  const half = (b - a - LEAF_GAP) / 2;
  const leaves: Array<[number, number, number]> = [
    // each leaf slides toward its own jamb by its width (d0's leaf toward smaller d)
    [a, a + half, X(a) - X(a + half)],
    [b - half, b, X(b) - X(b - half)],
  ];
  openable(m, (mm, o) =>
    leaves.forEach(([la, lb, slide], i) =>
      mm.moved(plugMove(o, s, slide, 0.045), () => {
        mm.scope("leaf", () => folded(mm, p, X, s, ["lower", "body"], la, lb, y0 + 0.005, y1 - 0.025, 0.008, 0.02));
        if (disney) mm.scope("ribbon", () => ribbon(mm, p, X, s, la, lb, 0.011));
        const cd = (la + lb) / 2;
        mm.scope("rim", () => pane(mm, p, X, s, "rubber", disney ? oval(cd, 2.33, 0.265, 0.485, 24) : roundBox(cd - 0.305, cd + 0.305, LEAF_WIN[0] - 0.025, LEAF_WIN[1] + 0.025, 0.13), 0.012));
        mm.scope("glass", () => pane(mm, p, X, s, "glass", disney ? oval(cd, 2.33, 0.24, 0.46, 24) : roundBox(cd - 0.28, cd + 0.28, LEAF_WIN[0], LEAF_WIN[1], 0.11), 0.017));
        // the black seal where the two leaves meet, on the first one
        if (i === 0) mm.scope("edge", () => folded(mm, p, X, s, black, lb - 0.02, lb + LEAF_GAP + 0.014, y0 + 0.005, y1 - 0.025, 0.018, 0.008));
      }),
    ),
  );
}

/** The cab door behind the front's moulding: hairline seams, its tall rounded pane, a handle. */
function cabDoor(m: MeshBuilder, p: SliceBody, X: AtX, s: number, d0: number, d1: number): void {
  folded(m, p, X, s, ["seam", "seam"], d0, d0 + 0.02, DOOR_Y[0], DOOR_Y[1], 0.006, 0.01);
  folded(m, p, X, s, ["seam", "seam"], d1 - 0.035, d1, DOOR_Y[0], DOOR_Y[1], 0.012, 0.02);
  m.scope("rim", () => pane(m, p, X, s, "rubber", roundBox(d0 + 0.05, d1 - 0.06, 1.95, 2.88, 0.13), 0.008));
  m.scope("glass", () => pane(m, p, X, s, "glass", roundBox(d0 + 0.075, d1 - 0.085, 1.975, 2.855, 0.105), 0.013));
  m.scope("handle", () => plate(m, p, X, s, "steel", rect(d1 - 0.12, d1 - 0.085, 1.48, 1.66), 0.02, 0.02));
}

/** The louvre in the panel behind the cab door on the car's right side (photo-a164). */
function louvre(m: MeshBuilder, p: SliceBody, X: AtX, s: number): void {
  plate(m, p, X, s, "frame", rect(1.52, 1.84, 1.14, 1.74), 0.006, 0.01);
  for (let i = 0; i < 9; i++) pane(m, p, X, s, "grille", rect(1.55, 1.81, 1.17 + i * 0.062, 1.2 + i * 0.062), 0.01);
}

/**
 * A running number on the side (sideLettering). The shared stroke font has no Q
 * (and gains none: it is bundled into every lettered model), so a Disneyland Q
 * car's number is drawn as an O with the Q's tail laid over it here.
 */
function runningNumber(m: MeshBuilder, p: SliceBody, X: AtX, s: number, text: string, d: number, y: number, h: number, mat: string): void {
  const q = text.startsWith("Q");
  const shown = q ? `O${text.slice(1)}` : text;
  sideLettering(m, p, X, s, shown, d, y, h, mat);
  if (!q) return;
  // the first glyph's cell as sideLettering lays it: its foot at y, from u0 along the reading direction
  const [w, gap, t] = [h * 0.58, h * 0.18, h * 0.13];
  const u0 = -strokeWidth(shown, w, gap) / 2;
  const dir = Math.sign(X(0) - X(1));
  const at = (cx: number, cy: number): Pt => [d - dir * s * (u0 + cx * w), y + cy * h];
  const [a, b] = [at(0.55, 0.25), at(0.92, -0.05)];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [nx, ny] = [(-(b[1] - a[1]) / len) * (t / 2), ((b[0] - a[0]) / len) * (t / 2)];
  const quad: Pt[] = [[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [a[0] + nx, a[1] + ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]];
  sideDecal(m, p, X, s, mat, quad, 0.0045);
}

/** One side of a car: doors, windows, the cab door, the cantrail, the sill's ledge, the panels' seams and the running numbers. */
export function drawSide(m: MeshBuilder, p: SliceBody, X: AtX, s: number, car: MtrCar, front: MtrFront, lay: Layout, number: string): void {
  const disney = isDisney(car);
  const L = p.length;
  const from = isCab(car) ? CAB_JOIN : 0.02;
  m.scope("doors", () => lay.doors.forEach(([a, b], i) => m.scope(`door ${i + 1}`, () => sideDoor(m, p, X, s, a, b, disney))));
  if (lay.windows.length) m.scope("windows", () => lay.windows.forEach(([a, b], i) => m.scope(`window ${i + 1}`, () => sideWindow(m, p, X, s, a, b))));
  if (lay.mickeys.length) m.scope("mickey windows", () => lay.mickeys.forEach((d, i) => m.scope(`window ${i + 1}`, () => mickeyWindow(m, p, X, s, d))));
  const cd = lay.cabDoor;
  if (cd) m.scope("cab door", () => cabDoor(m, p, X, s, cd[0], cd[1]));
  if (car === "aCar" && front === "refurbished" && s > 0) m.scope("louvre", () => louvre(m, p, X, s));
  // the yellow ribbon on the panels between the doors
  if (disney) {
    const stops = [from, ...lay.doors.flatMap(([a, b]) => [a, b]), L - 0.02];
    m.scope("ribbon", () => {
      for (let i = 0; i + 1 < stops.length; i += 2) {
        const start = i === 0 && cd ? cd[1] : stops[i]!;
        if (i === 0 && cd) ribbon(m, p, X, s, from, cd[0], 0.004);
        if (i === 0 && cd) ribbon(m, p, X, s, cd[0] + 0.02, cd[1] - 0.035, 0.004);
        ribbon(m, p, X, s, start, stops[i + 1]!, 0.004);
      }
    });
  }
  // the number under the first and the last window of an urban car, behind the cab door or first door of a Disneyland one
  m.scope("running number", () => {
    if (!disney) for (const w of [lay.windows[0]!, lay.windows[lay.windows.length - 1]!]) runningNumber(m, p, X, s, number, (w[0] + w[1]) / 2, 1.54, 0.1, "lettering");
    else runningNumber(m, p, X, s, number, cd ? 1.66 : lay.mickeys[1]!, 1.875, 0.1, "lettering");
  });
  // the cantrail over the doors, standing out, and the ledge under them
  m.scope("cantrail", () => {
    const z = Math.abs(sideAt(p, L / 2, CANTRAIL[1], s).z);
    const [x0, x1] = [X(L - 0.03), X(from + 0.03)];
    block(m, disney ? "body" : "frame", Math.min(x0, x1), Math.max(x0, x1), CANTRAIL[0], CANTRAIL[1], ...side(s, z - 0.03, z + 0.05));
  });
  m.scope("ledge", () => {
    const [x0, x1] = [X(L - 0.12), X(from + 0.04)];
    block(m, "ledge", Math.min(x0, x1), Math.max(x0, x1), 1.045, 1.075, ...side(s, 1.42, 1.5));
  });
}

// --- the ends -------------------------------------------------------------------------------

/** The fittings at an inner end at d `wall` (e: +1 the +X end) up to the coupling plane at d `face`: the end door, a gangway bellows (a lone car). */
export function innerEnd(m: MeshBuilder, X: AtX, e: number, wall: number, face: number, gangway: boolean): void {
  const span = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);
  m.scope("end door", () => {
    const [a, b] = span(X(wall), X(wall) + e * 0.012);
    block(m, "rubber", a, b, 1.12, 3.05, -0.45, 0.45);
  });
  m.scope("end posts", () => {
    const [a, b] = span(X(wall), X(wall) + e * 0.03);
    for (const z of [-1, 1]) block(m, "frame", a, b, 1.02, 3.0, ...side(z, 1.2, 1.26));
  });
  if (gangway)
    m.scope("gangway", () => {
      // three folds of the bellows, the middle one the widest
      const x0 = X(wall) - e * 0.02, x1 = X(face) - e * 0.01;
      const folds: Array<[number, number, number]> = [[0, 0.36, 0], [0.36, 0.7, 0.05], [0.7, 1, 0]];
      for (const [p, q, g] of folds) {
        const [a, b] = span(x0 + (x1 - x0) * p, x0 + (x1 - x0) * q);
        for (const z of [-1, 1]) block(m, "bellows", a, b, 1.02 - g, 3.3 + g, ...side(z, 0.62, 0.82 + g));
        block(m, "bellows", a, b, 3.12, 3.3 + g, -0.62, 0.62);
        block(m, "bellows", a, b, 1.02 - g, 1.1, -0.62, 0.62);
      }
    });
}

// --- the roof -------------------------------------------------------------------------------

/** The roof arc's height at half width z. */
const roofY = (z: number): number => SHOULDER + (MTR_HEIGHT - SHOULDER) * (1 - Math.min(1, z / (W * LEAN)) ** 2.6) ** (1 / 2.6);

/** A strip across the roof over d0..d1 between half widths z0 and z1 on side s, following the arc, `proud` off it: a plate `deep`, or its face alone. */
function roofPatch(m: MeshBuilder, X: AtX, s: number, mat: string, d0: number, d1: number, z0: number, z1: number, proud: number, n: number, deep: boolean): void {
  for (let i = 0; i < n; i++) {
    const [a, b] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n];
    const [ya, yb] = [roofY(a) + proud, roofY(b) + proud];
    const q: Vec3[] = [[X(d0), ya, s * a], [X(d1), ya, s * a], [X(d1), yb, s * b], [X(d0), yb, s * b]];
    if (deep) m.slab(mat, q, [0, -proud - 0.02, 0]);
    else m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, b - a, s * (ya - yb)]);
  }
}

/** An air-conditioning deck round d: the low raised hatch with its grilles and the louvre strips at its shoulders. */
export function aircon(m: MeshBuilder, X: AtX, d: number): void {
  const foot = MTR_HEIGHT - 0.07, top = MTR_HEIGHT + 0.09;
  m.scope("hatch", () => {
    const base = [[X(d + 1.35), 0.72], [X(d - 1.35), 0.72], [X(d - 1.35), -0.72], [X(d + 1.35), -0.72]] as Array<[number, number]>;
    const lid = [[X(d + 1.15), 0.6], [X(d - 0.95), 0.6], [X(d - 0.95), -0.6], [X(d + 1.15), -0.6]] as Array<[number, number]>;
    m.loft("aircon", base, foot, lid, top);
  });
  m.scope("grilles", () => {
    for (const c0 of [-0.62, 0.42]) {
      const [a, b] = [X(d + c0 + 0.38), X(d + c0 - 0.22)];
      for (const z of [-0.29, 0.29]) block(m, "grille", Math.min(a, b), Math.max(a, b), top - 0.02, top + 0.012, z - 0.22, z + 0.22);
    }
  });
  m.scope("louvres", () => {
    for (const s of [1, -1]) {
      roofPatch(m, X, s, "aircon", d - 1.7, d + 1.7, 0.84, 1.18, 0.03, 2, true);
      for (let i = 0; i < 10; i++) roofPatch(m, X, s, "grille", d - 1.6 + i * 0.32, d - 1.42 + i * 0.32, 0.89, 1.13, 0.045, 1, false);
    }
  });
}

/** The roof sheets' cross ribs, clear of the air-conditioning decks. */
export function roofRibs(m: MeshBuilder, X: AtX, from: number, L: number, decks: number[]): void {
  for (let d = from + 0.5; d < L - 0.2; d += 2.05) {
    if (decks.some((q) => Math.abs(q - d) < 1.85)) continue;
    for (const s of [1, -1]) roofPatch(m, X, s, "roof", d - 0.025, d + 0.025, 0, 1.14, 0.012, 6, false);
  }
}

// --- the running gear -----------------------------------------------------------------------

/** A side-view polygon (x, y) as a plate between z0 and z1 on side s. */
function web(m: MeshBuilder, mat: string, poly: Array<[number, number]>, s: number, z0: number, z1: number): void {
  const [a, b] = side(s, z0, z1);
  m.sweep(mat, "z", poly, a, poly, b);
}

/**
 * The Duewag SF2100 bogie (photo-d737-side.jpg): a deep welded side frame, dropped between
 * the axles and arched over them, each axle box between two rubber springs on a guard
 * below, the air spring on the frame's middle, the motors between the axles.
 */
export function mtrBogie(coach: Coach, x: number, motor: boolean): void {
  const m = coach.m;
  const h = MTR_WHEELBASE / 2;
  const ay = WHEEL_R * Math.cos(Math.PI / 24);
  m.bogie(() => {
    for (const dx of [-h, h]) m.scope("wheelset", () => coach.wheelset(x + dx, WHEEL_R));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        // the dropped middle, a haunch up to each arm, the arm over the axle box and its end
        web(m, "bogie", [[x - 0.62, 0.3], [x + 0.62, 0.3], [x + 0.72, 0.64], [x - 0.72, 0.64]], s, 0.9, 1.12);
        for (const e of [-1, 1]) {
          const X1 = (u: number) => x + e * u;
          web(m, "bogie", [[X1(0.6), 0.3], [X1(0.86), 0.56], [X1(0.86), 0.74], [X1(0.7), 0.64]], s, 0.9, 1.12);
          web(m, "bogie", [[X1(0.84), 0.56], [X1(1.74), 0.6], [X1(1.7), 0.74], [X1(0.84), 0.74]], s, 0.9, 1.12);
          web(m, "bogie", [[X1(1.6), 0.4], [X1(1.72), 0.44], [X1(1.74), 0.62], [X1(1.6), 0.62]], s, 0.92, 1.1);
          // the axle box, its cover and the tie bar under it
          block(m, "box", x + e * h - 0.13, x + e * h + 0.13, ay - 0.16, 0.6, ...side(s, 0.88, 1.16));
          const cover = ngon(10, 0.095, 0, x + e * h, ay);
          const [c0, c1] = side(s, 1.15, 1.19);
          m.sweep("steel", "z", cover, c0, cover, c1);
          block(m, "bogie", x + e * h - 0.36, x + e * h + 0.36, ay - 0.23, ay - 0.15, ...side(s, 0.92, 1.12));
          // the rubber springs beside it, three stepped layers
          for (const g of [-1, 1])
            for (const [y0, y1, w] of [[ay - 0.15, ay - 0.06, 0.16], [ay - 0.06, ay + 0.05, 0.13], [ay + 0.05, 0.6, 0.1]] as Array<[number, number, number]>) {
              const c0x = x + e * h + g * 0.24;
              block(m, "spring", c0x - w / 2 - 0.03, c0x + w / 2 + 0.03, y0, y1, ...side(s, 0.93, 1.1));
            }
        }
      }
      for (const d of [-0.28, 0.28]) block(m, "bogie", x + d - 0.1, x + d + 0.1, 0.4, 0.6, -0.9, 0.9);
    });
    m.scope("bolster", () => {
      for (const s of [-1, 1]) {
        const lo = ngon(12, 0.27, 0, x, s * 0.99), mid = ngon(12, 0.3, 0, x, s * 0.99);
        m.loft("rubber", lo, 0.63, mid, 0.72, false);
        m.loft("rubber", mid, 0.72, lo, 0.81);
      }
      block(m, "bogie", x - 0.3, x + 0.3, 0.8, BOTTOM + 0.01, -1.28, 1.28);
      // the yaw damper from the frame to the body
      for (const s of [-1, 1]) {
        m.rod("steel", [x - 0.55, 0.67, s * 1.17], [x + 0.35, 0.7, s * 1.17], 0.035, 6);
        block(m, "bogie", x + 0.3, x + 0.42, 0.66, BOTTOM + 0.01, ...side(s, 1.1, 1.19));
        block(m, "bogie", x - 0.62, x - 0.5, 0.56, 0.74, ...side(s, 1.1, 1.22));
      }
    });
    m.scope("brakes", () => {
      for (const dx of [-h, h]) {
        const b = x + dx - Math.sign(dx) * (WHEEL_R + 0.08);
        for (const s of [-1, 1]) block(m, "underframe", b - 0.06, b + 0.06, ay - 0.1, ay + 0.12, ...side(s, 0.62, 0.86));
      }
    });
    if (motor)
      m.scope("traction motors", () => {
        for (const dx of [-h, h]) block(m, "motor", x + dx * 0.52 - 0.24, x + dx * 0.52 + 0.24, ay - 0.22, ay + 0.2, -0.58, 0.58);
      });
  });
}

/** One box under the floor: from d0 to d1, its foot, its outer half width and paint, a lid of ribs or not. */
type UnderBox = [number, number, number, number, string, boolean];

/** The equipment under the floor: a closed row of cases and tanks hung from the solebar, more of them on a motor car. */
export function underframe(m: MeshBuilder, X: AtX, car: MtrCar): void {
  const [b1, b2] = mtrBogies(car);
  const L = bodyLength(car);
  const x = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  // the pan the cases hang from, so no daylight shows between them
  m.scope("pan", () => {
    const [p, q] = x(b1 + 2.05, b2 - 2.05);
    block(m, "underframe", p, q, 0.5, BOTTOM + 0.01, -0.95, 0.95);
    for (const s of [-1, 1]) block(m, "underframe", p, q, 0.72, BOTTOM + 0.01, ...side(s, 0.94, 1.4));
  });
  const a = b1 + 2.15;
  const boxes: UnderBox[] = car === "dCar"
    ? [[0, 1.5, 0.4, 1.3, "equipment", true], [1.6, 2.6, 0.46, 1.24, "box", false], [2.75, 5.2, 0.36, 1.32, "equipment", true], [5.35, 6.5, 0.44, 1.26, "box", false], [6.65, 8.7, 0.38, 1.3, "equipment", true], [8.8, 11.2, 0.46, 1.24, "equipment", false]]
    : [[0, 2.3, 0.34, 1.34, "equipment", true], [2.4, 3.3, 0.44, 1.26, "box", false], [3.4, 6.1, 0.32, 1.34, "box", true], [6.2, 7.0, 0.42, 1.28, "equipment", false], [7.1, 9.4, 0.34, 1.34, "equipment", true], [9.5, 11.2, 0.42, 1.28, "box", false]];
  m.scope("cases", () => {
    for (const s of [-1, 1])
      boxes.forEach(([d0, d1, foot, w, mat, ribbed], i) => {
        // the other side carries the same row the other way round
        const [e0, e1] = s > 0 ? [a + d0, a + d1] : [a + 11.2 - d1, a + 11.2 - d0];
        const [p, q] = x(e0, e1);
        block(m, mat, p, q, foot, 0.74 - (i % 2) * 0.004, ...side(s, 0.7, w));
        if (ribbed) {
          const n = Math.max(2, Math.round((d1 - d0) / 0.7));
          for (let k = 0; k < n; k++) {
            const c0 = p + ((q - p) * (k + 0.5)) / n;
            block(m, "underframe", c0 - 0.24, c0 + 0.24, foot + 0.06, 0.68, ...side(s, w - 0.01, w + 0.012));
          }
        }
      });
  });
  m.scope("pipes", () => {
    for (const s of [-1, 1]) {
      // the floor's edge beam over each bogie, clear of its frame
      for (const b of [b1, b2]) {
        const [u, v] = x(b - 1.96, b + 2.06);
        block(m, "underframe", u, v, 0.765, BOTTOM + 0.006, ...side(s, 1.2, 1.4));
      }
      const [p, q] = x(b1 - 1.95, b1 - (isCab(car) ? 2.9 : 3.0));
      const [p2, q2] = x(b2 + 1.95, L - 0.2);
      block(m, "underframe", p, q, 0.62, BOTTOM + 0.01, ...side(s, 0.75, 1.3));
      block(m, "underframe", p2, q2, 0.62, BOTTOM + 0.01, ...side(s, 0.75, 1.3));
    }
  });
}
