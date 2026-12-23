// The CP series 2500 (proc-vehicle-cp-2500): the 15 Bo'Bo' 25 kV 50 Hz electric locomotives
// (2501 - 2515) the French "Groupement d'Etude et d'Electrification de Chemins de Fer en
// Monophase 50 Hz" (the 50 Hz Group: Alsthom with its partners) built in 1956 for the first
// electrified main line in Portugal, north of Lisbon; withdrawn in 2009, 2501 kept at the
// Museu Nacional Ferroviario in Entroncamento. Published figures: 15.38 m over the buffers,
// 3.00 m wide, 4.45 m high over the folded pantographs, 1,300 mm wheels, 72 t, 2,053 kW
// (2,790 hp) at the wheels, 120 km/h.
//
// Drawn from its photographs (assets/cp-2500): the cab ends are cp2500Face.ts; here the body
// between them, the aprons, the running gear and the roof. The locomotive is point symmetric:
// one half is drawn and turned about for the other. Liveries: `orange` (the default, 2504 at
// Alcacer do Sal), `original` (the scheme of 1956 as 2501 keeps it).
// See docs/models/cp-2500.md; the measurements are in docs/models/recognisable-trains.md.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { boxLocoLod, type LocoSpec } from "./boxLocoKit.ts";
import { KIT_PALETTE, c, rect, roundRect, singleArm, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { coil, tubeX, type Band, ELECTRIC_LOCO_CATALOG } from "./cd163.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { enumParam } from "./emuParts.ts";
import {
  BODY_END, BROW, CROWN, FIELD, HALF, PANE, SILL, S_SIDE, TIP, X_SIDE, Y0, drawFront, halfAt, planAt, stripeEdges, stripeRing, wrapPath, PITCH, WIDE, type FaceLook,
} from "./cp2500Face.ts";

type Pt = [number, number];
type Span = readonly [number, number];

/** Half the length over the buffers (15.38 m). */
export const CP2500_HALF = 7.69;

/** The side, front half: the cab side window, the cab door, the machine room's window - grille - window. */
const CAB_WIN: Span = [5.72, 6.44];
const DOOR: Span = [4.68, 5.36];
const DOOR_Y: Span = [1.82, 3.63];
const ROOM_WIN: readonly Span[] = [[1.0, 1.68], [2.55, 3.21]];
const ROOM_WIN_Y: Span = [3.02, 3.625];
const GRILLE: Span = [1.76, 2.47];
const GRILLE_Y: Span = [1.94, 3.47];
/** The machine room's roof edge, lower than the brow; the line falls over the cab door. */
const EAVE = 3.66;
const FALL: readonly Pt[] = [[4.62, EAVE], [4.78, 3.672], [4.94, 3.7], [5.1, 3.727], [5.3, BROW]];
/** The aprons' lower edge; the bogies' pivots and half wheelbase; the pantographs. */
const APRON = 0.89;
const PIVOT = 3.66;
const HB = 1.6;
const PANTO_X = 3.72;
const DECK = 4.05;

// --- liveries ------------------------------------------------------------------------

interface Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  look: FaceLook;
  /** The aprons' ends, the red field on the original's beam, the middle panel under the side. */
  apron: string;
  beamField?: string;
  panel: string;
  /** CP's emblem on the sides. */
  logo: boolean;
}

const LIVERIES: Record<string, Livery> = {
  // CP orange with the white stripes: 2504 (Alcacer do Sal)
  orange: {
    title: "CP orange",
    palette: {
      body: c("#e65f2c", 0.55), lower: c("#dd5928", 0.55), cabBand: c("#3d2a2b", 0.6), roofPaint: c("#4a3630", 0.8), brow: c("#5d392d", 0.7), stripe: c("#efeee9", 0.5),
      door: c("#4a302c", 0.6), slat: c("#6b3f33", 0.6), seam: c("#8f3a1e", 0.6), panel: c("#8a5a3c", 0.75), lampHousing: c("#e65f2c", 0.55),
      pane: c("#4d5450", 0.35), plate: c("#5b2f24", 0.6), digits: c("#c39a6b", 0.5), emblem: c("#4a2a22", 0.6), drum: c("#7a2f33", 0.6),
      bogie: c("#6a5847", 0.85),
    },
    look: { stripes: true, emblem: false, plate: [2.12, 2.36], number: "2504", mast: true },
    apron: "body", panel: "panel", logo: true,
  },
  // the scheme of 1956, as 2501 is kept at Entroncamento
  original: {
    title: "Original",
    palette: {
      body: c("#bec1b9", 0.45), lower: c("#5f7549", 0.55), cabBand: c("#6d7f58", 0.55), roofPaint: c("#8b8f8a", 0.7), brow: c("#9a9d98", 0.6),
      door: c("#a9ada6", 0.5), slat: c("#8a8e89", 0.6), seam: c("#4b5644", 0.6), lampHousing: c("#b3b6ae", 0.45), chrome: { color: "#e6e8e3", metallic: 0.4, roughness: 0.3 },
      pane: c("#59605c", 0.35), beamRed: c("#c23c2b", 0.55), bronze: { color: "#8f7142", metallic: 0.5, roughness: 0.5 }, groove: c("#55401f", 0.6),
      plate: c("#b23e2c", 0.5), digits: { color: "#8f7142", metallic: 0.5, roughness: 0.5 }, drum: c("#7b7f7b", 0.6), bogie: c("#3f403b", 0.85),
    },
    look: { stripes: false, emblem: true, plate: [2.1, 2.36], number: "2501", mast: false },
    apron: "lower", beamField: "beamRed", panel: "lower", logo: false,
  },
};

export const CP2500_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Livery => LIVERIES[resolveParams(CP2500_PARAMS, v).livery!]!;

/** The game's figures: 72 t, 2,053 kW at the wheels (2,790 hp), 120 km/h. */
export const CP2500_GAME: GameProperties = { weight: 72, power: 2053, maxspeed: 120, accel: null };

const paletteOf = (l: Livery): Record<string, MaterialSpec> => ({
  ...KIT_PALETTE,
  underframe: c("#262321", 0.8), steel: c("#4a4d51", 0.5), spring: c("#34322f", 0.7), wheel: c("#36342f", 0.6), louvre: c("#1f1a18", 0.85),
  insulator: c("#7a2f2c", 0.4), chrome: { color: "#b9bcb8", metallic: 0.6, roughness: 0.35 }, bezel: c("#55524d", 0.6), lampDrum: c("#55524d", 0.6),
  rail: c("#b9bab4", 0.4), hose: c("#4b4740", 0.8), casing: c("#6b5b4a", 0.7), cockRed: c("#b23a33", 0.5), cockYellow: c("#c9a227", 0.5),
  ...l.palette,
});

// --- the body between the cab ends ----------------------------------------------------------

const place = (sd: number): Place => (x, y, d) => [x, y, sd * (halfAt(y) + d)];
/** The side wall's kink a flat panel breaks at. */
const KINK = [SILL];

/** Paint on side `sd`: convex (x, y) outlines `d` off the wall, cut at its kink. */
function onWall(m: MeshBuilder, sd: number, mat: string, polys: readonly Ring[], d = 0.003): void {
  const cut = (q: Ring, keep: number): Ring => {
    const out: Ring = [];
    q.forEach((a, i) => {
      const b = q[(i + 1) % q.length]!;
      const [ia, ib] = [keep * (a[1] - SILL) >= -1e-9, keep * (b[1] - SILL) >= -1e-9];
      if (ia) out.push(a);
      if (ia !== ib) { const t = (SILL - a[1]) / (b[1] - a[1]); out.push([a[0] + t * (b[0] - a[0]), SILL]); }
    });
    return out;
  };
  const parts = polys.flatMap((q) => [cut(q, -1), cut(q, 1)]).filter((q) => q.length >= 3 && Math.max(...q.map((p) => p[1])) - Math.min(...q.map((p) => p[1])) > 1e-6);
  surfaceDecal(m, mat, place(sd), [0, 0, sd], parts, d);
}

/** Clips a convex ring to u0 <= u <= u1. */
function clipU(q: Ring, u0: number, u1: number): Ring {
  let out = q;
  for (const [lim, keep] of [[u0, 1], [u1, -1]] as const) {
    const src = out;
    out = [];
    src.forEach((a, i) => {
      const b = src[(i + 1) % src.length]!;
      const [ia, ib] = [keep * (a[0] - lim) >= -1e-9, keep * (b[0] - lim) >= -1e-9];
      if (ia) out.push(a);
      if (ia !== ib) { const t = (lim - a[0]) / (b[0] - a[0]); out.push([lim, a[1] + t * (b[1] - a[1])]); }
    });
  }
  return out;
}

function shell(m: MeshBuilder): void {
  const E = BODY_END;
  m.scope("shell", () => {
    for (const sd of [-1, 1])
      m.scope(sd > 0 ? "right" : "left", () => {
        const at = place(sd);
        const strip = (mat: string, y0: number, y1: number, n: Vec3, E = BODY_END) => m.facets(mat, [at(-E, y0, 0), at(E, y0, 0), at(E, y1, 0), at(-E, y0, 0), at(E, y1, 0), at(-E, y1, 0)], n);
        strip("lower", Y0, FIELD[0], [0, 0, sd]);
        strip("body", FIELD[0], SILL, [0, 0, sd], DOOR[1]);
        strip("body", SILL, BROW, [0, 0, sd], DOOR[0]);
        for (let i = 2; i + 1 < HALF.length; i++) strip("roofPaint", HALF[i]![0], HALF[i + 1]![0], [0, 1, sd * 0.5]);
        // the side's lower lip and the floor over the wheels
        const z = side(sd, 1.2, 1.5);
        m.cap("underframe", [[-E, z[1]], [E, z[1]], [E, z[0]], [-E, z[0]]], Y0, false);
        m.facets("underframe", [[-E, Y0, sd * 1.2], [E, Y0, sd * 1.2], [E, 1.36, sd * 1.2], [-E, Y0, sd * 1.2], [E, 1.36, sd * 1.2], [-E, 1.36, sd * 1.2]], [0, 0, -sd]);
      });
    const w = HALF[HALF.length - 1]![1];
    m.cap("roofPaint", [[-E, w], [E, w], [E, -w], [-E, -w]], CROWN);
    m.cap("underframe", [[-E, 1.2], [E, 1.2], [E, -1.2], [-E, -1.2]], 1.36, false);
    for (const e of [-1, 1]) m.facets("underframe", [[e * E, Y0, -1.2], [e * E, Y0, 1.2], [e * E, 1.36, 1.2], [e * E, Y0, -1.2], [e * E, 1.36, 1.2], [e * E, 1.36, -1.2]], [-e, 0, 0]);
  });
}

/** CP's emblem as the stroke's centre line, metres right and up of its lower left corner: the C, its lower arm rising into the P's arm, the bowl; the stem below the line apart. */
const EMBLEM: readonly Pt[] = [
  [0.55, 0.69], [0.27, 0.69], [0.17, 0.65], [0.1, 0.56], [0.082, 0.46], [0.1, 0.36], [0.17, 0.275], [0.28, 0.245], [0.46, 0.245], [0.56, 0.28], [0.625, 0.37],
  [0.685, 0.53], [0.745, 0.63], [0.84, 0.68], [0.94, 0.69], [1.17, 0.69], [1.29, 0.655], [1.36, 0.57], [1.378, 0.46], [1.36, 0.35], [1.29, 0.265], [1.18, 0.235], [0.92, 0.235],
];
const EMBLEM_STEM: Ring = [[0.77, 0], [0.905, 0], [0.96, 0.155], [0.845, 0.155]];
const EMBLEM_STROKE = 0.16;
/** The stroke as convex quads, mitred at its bends. */
function strokeQuads(p: readonly Pt[], w: number): Ring[] {
  const nrm = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const edge = p.map((q, i): [Pt, Pt] => {
    const n0 = nrm(p[Math.max(0, i - 1)]!, p[Math.max(1, i)]!), n1 = nrm(p[Math.min(p.length - 2, i)]!, p[Math.min(p.length - 1, i + 1)]!);
    const s: Pt = [n0[0] + n1[0], n0[1] + n1[1]], k = Math.min(1.3, 2 / (s[0] ** 2 + s[1] ** 2)) * w / 2 ;
    // the arms' ends: both lean like the stem
    if (i === 0) return [[q[0] + 0.03, q[1] + w / 2], [q[0] - 0.03, q[1] - w / 2]];
    if (i === p.length - 1) return [[q[0] - 0.02, q[1] + w / 2], [q[0] - 0.075, q[1] - w / 2]];
    return [[q[0] + s[0] * k, q[1] + s[1] * k], [q[0] - s[0] * k, q[1] - s[1] * k]];
  });
  // the ends' two points in the order of the normals beside them
  if (nrm(p[0]!, p[1]!)[1] < 0) edge[0] = [edge[0]![1], edge[0]![0]];
  return p.slice(1).map((_, i) => [edge[i]![0], edge[i + 1]![0], edge[i + 1]![1], edge[i]![1]]);
}

/** The front half of side `sd` (the side at the viewer's left of the cab end is +z, sd = 1). */
function sideHalf(m: MeshBuilder, l: Livery, sd: number): void {
  const at = place(sd), n: Vec3 = [0, 0, sd];
  const panel = (mat: string, q: Ring, d0: number, d1: number) => surfacePanel(m, mat, at, n, q, d0, d1, [], KINK);
  m.scope("paint", () => {
    // the cab's part of the wall: the window band from the door on; under it the stripes going on from the corner
    // to the door, at the end's right as seen from ahead, shared out with the ground between them
    m.scope("cab band", () => onWall(m, sd, "cabBand", [rect(DOOR[0], SILL, BODY_END, BROW)], 0));
    m.scope("cab field", () => {
      if (!l.look.stripes || sd > 0) return onWall(m, sd, "body", [rect(DOOR[1], FIELD[0], BODY_END, SILL)], 0);
      const [s0, s1] = [S_SIDE + X_SIDE - BODY_END, S_SIDE + X_SIDE - DOOR[1]];
      const wall = (a: number, w?: number): Ring => clipU(stripeRing(a, w), s0, s1).map(([s, y]): Pt => [X_SIDE + S_SIDE - s, y]);
      const edges = stripeEdges(s0, s1);
      onWall(m, sd, "stripe", edges.map((a) => wall(a)).filter((q) => q.length >= 3), 0);
      onWall(m, sd, "body", [edges[0]! - PITCH, ...edges].map((a) => wall(a + WIDE, PITCH - WIDE)).filter((q) => q.length >= 3), 0);
    });
    m.scope("roof edge", () => {
      onWall(m, sd, "roofPaint", [rect(0, EAVE, FALL[0]![0], BROW)]);
      onWall(m, sd, "roofPaint", FALL.slice(1).map((b, i): Ring => [FALL[i]!, b, [b[0], BROW], [FALL[i]![0], BROW]]), 0.0045);
    });
    m.scope("seams", () => onWall(m, sd, "seam", [rect(0, 1.612, DOOR[0], 1.624), rect(DOOR[0], 1.3, DOOR[0] + 0.012, DOOR_Y[0]), rect(DOOR[1] - 0.012, 1.3, DOOR[1], DOOR_Y[0]), rect(DOOR[0], 1.3, DOOR[1], 1.312)], 0.005));
    if (l.logo && sd > 0) m.scope("CP emblem", () => onWall(m, sd, "emblem", [...strokeQuads(EMBLEM, EMBLEM_STROKE), EMBLEM_STEM].map((q) => q.map(([u, v]): Pt => [2.83 + u, 1.69 + v])), 0.004));
    if (l.logo && sd < 0) m.scope("works plate", () => panel("digits", ngon(14, 0.115, 0, 5.62, 1.8), -0.005, 0.012));
  });
  m.scope("cab door", () => {
    m.scope("jamb", () => onWall(m, sd, "louvre", [roundRect(DOOR[0], DOOR[1], DOOR_Y[0], DOOR_Y[1], 0.1, 2)], 0.006));
    m.scope("leaf", () => onWall(m, sd, "door", [roundRect(DOOR[0] + 0.05, DOOR[1] - 0.025, DOOR_Y[0] + 0.02, DOOR_Y[1] - 0.04, 0.08, 2)], 0.0095));
    m.scope("handle", () => block(m, "chrome", DOOR[0] + 0.1, DOOR[0] + 0.2, 2.42, 2.45, ...side(sd, 1.49, 1.53)));
    m.scope("handrails", () => {
      for (const x of [DOOR[0] - 0.07, DOOR[1] + 0.06]) {
        const pts: Vec3[] = [[x, 1.42, sd * 1.49], [x, 1.47, sd * 1.53], [x, 3.12, sd * 1.53], [x, 3.17, sd * 1.485]];
        for (let i = 1; i < pts.length; i++) m.rod("rail", pts[i - 1]!, pts[i]!, 0.017, 5, false);
      }
    });
    m.scope("step", () => {
      block(m, "steel", DOOR[0] + 0.12, DOOR[1] - 0.12, 0.98, 1.01, ...side(sd, 1.3, 1.46));
      for (const x of [DOOR[0] + 0.12, DOOR[1] - 0.15]) block(m, "steel", x, x + 0.03, 1.0, Y0 + 0.01, ...side(sd, 1.41, 1.45));
    });
  });
  const flat = (mat: string, q: Ring, d: number) => onWall(m, sd, mat, [q], d);
  const pane = (name: string, x: Span, y: Span, r: number, frame: string, mat: string, w = 0.03) => m.scope(name, () => {
    m.scope("frame", () => panel(frame, roundRect(x[0], x[1], y[0], y[1], r, 2), -0.002, 0.014));
    m.scope("pane", () => flat(mat, roundRect(x[0] + w, x[1] - w, y[0] + w, y[1] - w, Math.max(0.02, r - 0.02), 2), 0.019));
  });
  m.scope("cab side window", () => {
    pane("window", CAB_WIN, PANE, 0.05, "rubber", "glass");
    m.scope("sash", () => { flat("rail", rect(6.055, PANE[0] + 0.03, 6.085, PANE[1] - 0.045), 0.024); flat("rail", rect(CAB_WIN[0] + 0.03, PANE[1] - 0.045, CAB_WIN[1] - 0.03, PANE[1] - 0.025), 0.024); });
    if (sd < 0) m.scope("mirror", () => { block(m, "bezel", 6.44, 6.48, 3.18, 3.46, ...side(sd, 1.46, 1.545)); block(m, "steel", 6.46, 6.5, 3.12, 3.18, ...side(sd, 1.46, 1.51)); });
  });
  ROOM_WIN.forEach((x, i) => pane(`machine room window ${i + 1}`, x, ROOM_WIN_Y, 0.09, "rubber", "pane", 0.022));
  m.scope("grille", () => {
    m.scope("louvre", () => flat("louvre", rect(GRILLE[0], GRILLE_Y[0], GRILLE[1], GRILLE_Y[1]), 0.005));
    // four bays between brown bars, each with its louvres
    const bays = 4, h = (GRILLE_Y[1] - GRILLE_Y[0]) / bays, per = 6;
    m.scope("frame", () => {
      for (let i = 0; i <= bays; i++) { const y = GRILLE_Y[0] + i * h; const [a, b] = i === 0 ? [y, y + 0.035] : i === bays ? [y - 0.035, y] : [y - 0.02, y + 0.02]; flat("slat", rect(GRILLE[0] + 0.03, a, GRILLE[1] - 0.03, b), 0.016); }
      for (const x of [GRILLE[0], GRILLE[1] - 0.03]) flat("slat", rect(x, GRILLE_Y[0], x + 0.03, GRILLE_Y[1]), 0.018);
    });
    m.scope("slats", () => {
      for (let i = 0; i < bays; i++) for (let j = 0; j < per; j++) {
        const y = GRILLE_Y[0] + i * h + 0.035 + ((h - 0.07) * (j + 0.5)) / per;
        const [a, b, d, e]: Vec3[] = [at(GRILLE[0] + 0.03, y - 0.016, 0.0145), at(GRILLE[1] - 0.03, y - 0.016, 0.014), at(GRILLE[1] - 0.03, y + 0.016, 0.0055), at(GRILLE[0] + 0.03, y + 0.016, 0.0055)];
        m.facets("slat", [a, b, d, a, d, e], [0, 0.5, sd]);
      }
    });
  });
  m.scope("small covers", () => {
    const box = (x0: number, x1: number) => { panel("door", rect(x0, 1.642, x1, 1.88), -0.002, 0.02); flat("louvre", rect(x0 + 0.05, 1.7, x1 - 0.05, 1.82), 0.024); };
    box(0.57, 0.83);
    box(6.09, 6.33);
  });
}

/** The sill rail and the brow's edge round the cab, that edge running on over the door to the machine room's eaves; the front half. */
function mouldings(m: MeshBuilder): void {
  const run = (mat: string, pts: Vec3[], r: number, n: number) => { for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, n, i === 1 || i === pts.length - 1); };
  m.scope("sill rail", () => run("rail", wrapPath(0.02, 1.5, DOOR[1] + 0.13).map(([x, z]): Vec3 => [x, SILL, z]), 0.02, 5));
  m.scope("brow edge", () => {
    const lean = 0.08;
    const w = wrapPath(0.008, 1.475, 5.3).map(([x, z], i, a): Vec3 => [i === 0 || i === a.length - 1 ? x : x - lean, BROW, z]);
    const tail = (sd: number): Vec3[] => [[0, EAVE, sd * (halfAt(EAVE) + 0.006)], ...FALL.slice(0, -1).map(([x, y]): Vec3 => [x, y, sd * (halfAt(y) + 0.006)])];
    const left = w[0]![2] > 0 ? 1 : -1;
    run("brow", [...tail(left), ...w, ...tail(-left).reverse()], 0.02, 4);
  });
}

// --- under the body ----------------------------------------------------------------------

/** The apron with the buffer beam under the cab end, its rear edge slanting up to the side; buffers, coupling, hoses. */
function beamEnd(m: MeshBuilder, l: Livery): void {
  const us = [2, 1.75, 1.5, 1.25, 1, 0, -1, -1.25, -1.5, -1.75, -2];
  const out = 0.025;
  m.scope("apron", () => {
    const ring = (o: number, back: number): Ring => {
      const pts = us.map((u) => planAt(u, o));
      const q: Ring = [[back, pts[0]![1]], ...pts, [back, -pts[0]![1]]];
      const area = q.reduce((s, p, i) => { const r = q[(i + 1) % q.length]!; return s + p[0] * r[1] - r[0] * p[1]; }, 0);
      return area < 0 ? q : q.reverse();
    };
    m.loft(l.apron, ring(-0.05, 6.4), APRON, ring(out, 6.34), APRON + 0.07, false);
    m.loft(l.apron, ring(out, 6.34), APRON + 0.07, ring(out, 6.34), Y0 + 0.008);
    m.cap("underframe", ring(-0.05, 6.4), APRON, false);
    // the cheeks behind it, cut up to the side over the bogie
    for (const sd of [-1, 1]) m.scope(sd > 0 ? "right cheek" : "left cheek", () => {
      const [z0, z1] = side(sd, 1.42, 1.5 + out);
      const q: Ring = [[5.76, Y0 + 0.006], [5.98, APRON + 0.07], [6.07, APRON + 0.015], [6.36, APRON + 0.015], [6.36, Y0 + 0.006]];
      m.sweep(l.apron, "z", q, z0, q, z1);
    });
  });
  const [fx, y] = [TIP + out, 1.07];
  if (l.beamField) m.scope("beam field", () => {
    const f = (z0: number, z1: number): Vec3[] => { const p = (z: number): number => fx - (0.1 * Math.abs(z)) / 1.12 + 0.006; return [[p(z0), 0.965, z0], [p(z1), 0.965, z1], [p(z1), 1.24, z1], [p(z0), 0.965, z0], [p(z1), 1.24, z1], [p(z0), 1.24, z0]]; };
    m.facets(l.beamField!, [...f(-1.12, 0), ...f(0, 1.12)], [1, 0, 0]);
  });
  m.scope("buffers", () => {
    for (const z of [-1.04, 1.04]) m.scope(z > 0 ? "right" : "left", () => {
      const x = fx - 0.1;
      m.scope("plinth", () => block(m, "bezel", x - 0.05, x + 0.045, y - 0.16, y + 0.16, z - 0.18, z + 0.18));
      m.scope("bolts", () => { for (const a of [-0.13, 0.13]) for (const b of [-0.11, 0.11]) tubeX(m, "chrome", 0.02, x + 0.04, y + b, z + a, x + 0.06, y + b, z + a, 4); });
      m.scope("casing", () => tubeX(m, "casing", 0.115, x + 0.03, y, z, x + 0.33, y, z, 10));
      m.scope("plunger", () => tubeX(m, "steel", 0.085, x + 0.32, y, z, CP2500_HALF - 0.04, y, z, 8));
      m.scope("head", () => { m.sweep("underframe", "x", ngon(18, 0.24, 0, z, y), CP2500_HALF - 0.05, ngon(18, 0.24, 0, z, y), CP2500_HALF - 0.015); m.sweep("underframe", "x", ngon(18, 0.24, 0, z, y), CP2500_HALF - 0.015, ngon(18, 0.19, 0, z, y), CP2500_HALF); });
    });
  });
  m.scope("coupling", () => {
    m.scope("pocket", () => block(m, "louvre", fx - 0.1, fx + 0.012, 0.98, 1.2, -0.27, 0.27));
    for (const h of [1.03, 1.14]) block(m, "casing", fx, fx + 0.03, h, h + 0.03, -0.24, 0.24);
    m.scope("hook", () => { block(m, "steel", fx, fx + 0.24, 1.05, 1.13, -0.04, 0.04); block(m, "steel", fx + 0.18, fx + 0.27, 1.08, 1.2, -0.035, 0.035); });
    m.scope("screw", () => {
      for (const z of [-0.075, 0.075]) m.rod("steel", [fx + 0.17, 1.12, z], [fx + 0.13, 0.76, z * 1.15], 0.02, 6);
      m.rod("steel", [fx + 0.13, 0.76, -0.12], [fx + 0.13, 0.76, 0.12], 0.032, 6);
      m.rod("steel", [fx + 0.13, 0.77, 0], [fx + 0.12, 0.52, 0], 0.026, 6);
    });
  });
  m.scope("hoses", () => {
    const hose = (mat: string, z: number, r: number, foot: number, x = fx - 0.03) => {
      const pts: Vec3[] = [[x, 0.95, z], [x + 0.1, 0.9, z], [x + 0.13, 0.72, z], [x + 0.08, foot + 0.05, z * 0.97], [x - 0.02, foot, z * 0.94]];
      for (let i = 1; i < pts.length; i++) m.rod("hose", pts[i - 1]!, pts[i]!, r, 5, i === 4);
      m.scope("cock", () => { block(m, mat, x - 0.01, x + 0.14, 0.87, 0.95, z - 0.035, z + 0.035); block(m, mat, x + 0.04, x + 0.07, 0.94, 1.08, z - 0.012, z + 0.012); });
    };
    for (const e of [-1, 1]) { hose("cockYellow", e * 0.7, 0.026, 0.5); hose("cockRed", e * 0.54, 0.026, 0.46); }
    // the thick ribbed hose on the viewer's left of the coupling
    m.scope("ribbed hose", () => { const x = fx + 0.06; m.rod("hose", [fx - 0.02, 1.06, 0.38], [x, 1.03, 0.38], 0.05, 8); m.rod("hose", [x, 1.05, 0.38], [x + 0.03, 0.6, 0.44], 0.05, 8); m.rod("hose", [x + 0.03, 0.62, 0.44], [x - 0.06, 0.53, 0.42], 0.045, 8); });
  });
  m.scope("beam fittings", () => {
    block(m, "bezel", fx - 0.07, fx + 0.02, 1.12, 1.2, 0.5, 0.58);
    for (const z of [-0.7, 0.7]) block(m, "louvre", fx - 0.09, fx - 0.055, 1.08, 1.12, z - 0.06, z + 0.06);
  });
}

/** The panels between the bogies under each side, the transformer behind them, the air pipe. */
function middle(m: MeshBuilder, l: Livery): void {
  m.scope("equipment", () => {
    block(m, "underframe", -1.2, 1.2, 0.62, 1.37, -1.1, 1.1);
    for (const sd of [-1, 1]) m.scope(sd > 0 ? "right" : "left", () => {
      const q: Ring = [[-1.78, Y0 + 0.004], [-1.66, 1.13], [-1.48, 0.97], [-1.36, 0.94], [1.36, 0.94], [1.48, 0.97], [1.66, 1.13], [1.78, Y0 + 0.004]];
      const [z0, z1] = side(sd, 1.36, 1.47);
      m.scope("panel", () => m.sweep(l.panel, "z", q, z0, q, z1));
      m.scope("holes", () => { for (const [x, y] of [[0.14, 1.16], [0.42, 1.05]] as const) sweepZ(m, "louvre", ngon(8, 0.05, 0, sd * x, y), side(sd, 1.4, 1.475)); });
      m.scope("reservoir", () => { tubeX(m, "panelPipe", 0.085, -0.45, 0.83, sd * 1.24, 0.75, 0.83, sd * 1.24, 10); block(m, "bogie", -0.12, 0, 0.55, 0.78, ...side(sd, 1.18, 1.26)); block(m, "bogie", -0.2, 0.08, 0.52, 0.56, ...side(sd, 1.14, 1.3)); });
    });
  });
}

/** One bogie: the side frame's pedestals straddling each axle box, pointed arches between them; the bolster's links in the middle. */
function bogieAt(m: MeshBuilder, xc: number, e: number): void {
  // the tread stands on a flat facet, at rail level: an 18-gon has one at the bottom unturned
  const R = 0.65, N = 18, ay = R * Math.cos(Math.PI / N), top = 1.13;
  const q2 = (pts: Ring): Ring => pts.map(([u, v]) => [xc + u, v]);
  for (const k of [-1, 1]) m.scope("wheelset", () => {
    const x = xc + k * HB;
    const axle = ngon(8, 0.09, 0, x, ay);
    m.sweep("steel", "z", axle, -0.98, axle, 0.98, false);
    for (const s of [-1, 1]) {
      sweepZ(m, "steel", ngon(N, R, 0, x, ay), side(s, 0.665, 0.8));
      sweepZ(m, "wheel", ngon(12, R * 0.82, 0, x, ay), side(s, 0.79, 0.815));
      m.scope("axle box", () => { block(m, "bezel", x - 0.15, x + 0.15, ay - 0.16, ay + 0.17, ...side(s, 0.95, 1.17)); sweepZ(m, "bogie", ngon(8, 0.105, 0, x, ay), side(s, 1.16, 1.21)); });
      m.scope("spring", () => coil(m, "spring", x, s * 1.09, ay + 0.16, 1.02, 0.09, 1, 6));
    }
    m.scope("motor", () => { const c0 = ngon(8, 0.42, 0.39, x - k * 0.62, ay + 0.03); m.sweep("underframe", "z", c0, -0.55, c0, 0.55); });
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right frame" : "left frame", () => {
    const z = side(s, 1.05, 1.16);
    for (const k of [-1, 1]) {
      const o = q2([[k * 1.79, top], [k * 2.04, top], [k * 2.27, 0.8], [k * 2.1, 0.42], [k * 1.79, 0.42]]);
      m.sweep("bogie", "z", o, z[0], o, z[1]);
      block(m, "bogie", xc + k * HB - 0.2, xc + k * HB + 0.2, 1.01, top, ...z);
      // the inner pedestal, the pointed arch beside it and the deep middle
      const us = [1.41, 1.2, 0.92, 0.55, 0.3].map((u) => k * u), low = [0.42, 0.42, 0.72, 0.52, 0.52];
      plate(m, "bogie", q2(us.map((u): Pt => [u, top])), q2(us.map((u, i): Pt => [u, low[i]!])), ...z);
      m.scope("keeps", () => block(m, "steel", xc + k * HB - 0.24, xc + k * HB + 0.24, 0.375, 0.43, ...side(s, 1.03, 1.18)));
      m.scope("brake gear", () => {
        m.rod("steel", [xc + k * 0.92, 0.98, s * 0.9], [xc + k * 0.9, 0.36, s * 0.86], 0.03, 4, false);
        block(m, "steel", xc + k * 0.9 - 0.05, xc + k * 0.9 + 0.05, 0.42, 0.76, ...side(s, 0.68, 0.88));
        block(m, "steel", xc + k * 0.92 - 0.35, xc + k * 0.92 + 0.35, 0.3, 0.35, ...side(s, 0.86, 0.94));
      });
      m.scope("sand pipe", () => { m.rod("hose", [xc + k * 2.16, 0.86, s * 1.02], [xc + k * 2.38, 0.5, s * 0.84], 0.024, 4, false); m.rod("hose", [xc + k * 2.38, 0.5, s * 0.84], [xc + k * 2.3, 0.12, s * 0.76], 0.024, 4, false); });
      m.scope("damper", () => m.rod("casing", [xc + k * 0.52, 0.66, s * 1.2], [xc + k * 0.36, 1.08, s * 1.22], 0.028, 5, false));
    }
    block(m, "bogie", xc - 0.3, xc + 0.3, 0.52, 0.66, ...z);
    m.scope("bolster links", () => {
      for (const d of [-0.16, 0.16]) coil(m, "spring", xc + d, s * 1.17, 0.68, 1.18, 0.11, 2, 6);
      block(m, "casing", xc - 0.32, xc + 0.32, 0.6, 0.68, ...side(s, 1.0, 1.32));
      for (const d of [-0.34, 0.34]) m.rod("steel", [xc + d, 0.62, s * 1.28], [xc + d, 1.2, s * 1.28], 0.022, 4, false);
    });
  });
  m.scope("transoms", () => { for (const u of [-2.0, 0, 2.0]) block(m, "underframe", xc + u - 0.08, xc + u + 0.08, 0.82, 1.02, -1.06, 1.06); });
  // the rail guards' beam ahead of the outer wheels, on hangers from the frame
  m.scope("guard beam", () => {
    const x = xc + e * 2.62;
    block(m, "underframe", x - 0.03, x + 0.03, 0.27, 0.45, -1.16, 1.16);
    const u = xc + e * 2.3;
    block(m, "underframe", u - 0.02, u + 0.02, 0.32, 1.1, -0.62, 0.62);
    for (const s of [-1, 1]) {
      m.rod("bogie", [xc + e * 2.05, 0.92, s * 1.0], [x, 0.4, s * 1.0], 0.04, 6);
      block(m, "bogie", x - 0.05, x + 0.05, 0.08, 0.42, ...side(s, 0.72, 0.8));
    }
  });
}

// --- the roof ------------------------------------------------------------------------------

/** A tall ribbed post insulator with its metal foot and cap. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  m.prism("chrome", ngon(6, 0.1, 0, x, z), y0, y0 + 0.04);
  const n = 3, h = (y1 - y0 - 0.1) / n;
  for (let i = 0; i < n; i++) { const y = y0 + 0.04 + i * h; m.loft("insulator", ngon(6, 0.05, 0, x, z), y, ngon(6, 0.088, 0, x, z), y + h * 0.4, false); m.loft("insulator", ngon(6, 0.088, 0, x, z), y + h * 0.4, ngon(6, 0.05, 0, x, z), y + h, false); }
  m.prism("chrome", ngon(6, 0.055, 0, x, z), y1 - 0.06, y1);
}

function roof(m: MeshBuilder): void {
  m.scope("deck", () => {
    const r = (w: number): Ring => [[4.85, w], [4.85, -w], [-4.85, -w], [-4.85, w]];
    m.loft("roofPaint", r(0.84), CROWN - 0.01, r(0.8), DECK);
    for (const z of [-0.98, 0.98]) for (const x of [-2.6, 2.6]) block(m, "brow", x - 1.7, x + 1.7, halfTop(0.98) - 0.02, halfTop(0.98) + 0.035, z - 0.02, z + 0.02);
  });
  const y1 = 4.47;
  m.scope("insulators", () => {
    for (const e of [-1, 1]) for (const z of [-0.66, 0.66]) for (const x of [4.42, 3.0]) post(m, e * x, z, DECK - 0.005, y1);
    m.scope("breaker", () => {
      block(m, "chrome", -0.98, 0.35, DECK - 0.005, DECK + 0.04, -0.42, 0.12);
      for (const x of [-0.8, -0.32, 0.16]) for (const z of [-0.32, 0.02]) post(m, x, z, DECK + 0.03, y1 + 0.02);
      block(m, "bezel", -0.95, -0.2, y1 + 0.01, y1 + 0.1, -0.24, -0.06);
    });
  });
  m.scope("roof line", () => {
    for (const z of [-0.66, 0.66]) { tubeX(m, "copper", 0.018, -3.0, y1 - 0.01, z, 3.0, y1 - 0.01, z, 6); for (const e of [-1, 1]) m.rod("copper", [e * 3.0, y1 - 0.01, z], [e * 3.35, 4.22, z * 0.7], 0.02, 5); }
    m.rod("copper", [-0.32, y1 + 0.01, 0.02], [-0.32, y1 - 0.01, 0.66], 0.016, 5);
    m.rod("copper", [-0.8, y1 + 0.01, -0.32], [-0.8, y1 - 0.01, -0.66], 0.016, 5);
  });
  m.scope("transformer hood", () => {
    const r = (w: number, h: number): Ring => [[1.4 + h, w], [1.4 + h, -w], [1.4 - h, -w], [1.4 - h, w]];
    m.loft("roofPaint", r(0.52, 0.72), DECK - 0.005, r(0.52, 0.72), 4.22, false);
    m.loft("roofPaint", r(0.52, 0.72), 4.22, r(0.4, 0.58), 4.29);
  });
  // the main compressors' drums behind the horns, one at each end, to the left seen from ahead
  m.scope("drums", () => { for (const e of [-1, 1]) { const z = e * 0.36; tubeX(m, "drum", 0.155, e * 5.35 - 0.42, 4.19, z, e * 5.35 + 0.42, 4.19, z, 12); tubeX(m, "chrome", 0.1, e * 5.35 - 0.45, 4.19, z, e * 5.35 + 0.45, 4.19, z, 10); block(m, "roofPaint", e * 5.35 - 0.4, e * 5.35 + 0.4, CROWN - 0.01, 4.08, z - 0.16, z + 0.16); } });
  m.scope("pantographs", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => singleArm(m, { xc: e * PANTO_X, roofY: DECK, baseY: DECK + 0.1, h: e, raised: e < 0 }));
  });
}
/** The roof's height at half width w. */
function halfTop(w: number): number {
  for (let i = HALF.length - 1; i > 0; i--) { const [ya, wa] = HALF[i - 1]!, [yb, wb] = HALF[i]!; if (w >= wb && w <= wa) return yb + ((ya - yb) * (w - wb)) / (wa - wb); }
  return CROWN;
}

/** The CP 2500 in a livery. */
export function cp2500(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder({ ...paletteOf(l), panelPipe: l.palette.panel ?? c("#5a5b55", 0.7) });
  m.scope("body", () => {
    shell(m);
    middle(m, l);
  });
  const half = () => {
    m.scope("cab end", () => { drawFront(m, l.look); beamEnd(m, l); mouldings(m); });
    m.scope("right side", () => sideHalf(m, l, 1));
    m.scope("left side", () => sideHalf(m, l, -1));
  };
  m.scope("front half", half);
  m.scope("rear half", () => m.turned(0, half));
  m.scope("bogies", () => { for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogieAt(m, e * PIVOT, e))); });
  m.scope("roof equipment", () => roof(m));
  return m;
}

// --- the distant model -------------------------------------------------------------------

/** The distant model: the box locomotive kit's, from a coarser profile with the corners set back; the striped field as the mean of its two colours. */
export function cp2500Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const orange = l.look.stripes;
  // the body reaches down to the mean of the side and the aprons
  const LOW = 1.05;
  const side: Band[] = orange ? [[LOW, BROW, "body"], [BROW, CROWN, "roofPaint"]] : [[LOW, FIELD[0], "lower"], [FIELD[0], BROW, "body"], [BROW, CROWN, "roofPaint"]];
  const end: Band[] = orange ? [[LOW, FIELD[0], "body"], [FIELD[0], SILL, "farStripes"], [SILL, CROWN, "cabBand"]] : [[LOW, FIELD[0], "lower"], [FIELD[0], SILL, "body"], [SILL, CROWN, "cabBand"]];
  const spec: LocoSpec = {
    palette: { ...paletteOf(l), farStripes: c("#e6a48b", 0.55) },
    y0: LOW,
    tip: [[LOW, TIP], [SILL, TIP], [BROW, TIP - 0.08], [3.92, TIP - 0.18], [CROWN, TIP - 0.5]],
    hw: [[LOW, 1.5], [BROW, 1.48], [3.92, 1.37], [CROWN, 0.95]],
    endPlan: (_y, w) => [[0, 0], [w - 0.38, 0.06], [w, 0.42]],
    corner: "end", side, end, roof: "roofPaint",
    buffers: CP2500_HALF, beam: TIP,
    frame: { y0: LOW, y1: LOW + 0.05, half: 1.5, hw: 1.4, mat: orange ? "body" : "lower" },
    bogies: [-PIVOT, PIVOT].map((xc) => ({ xc, axles: [-HB, HB], wheelR: 0.65, frameTop: 1.13 })),
    sideItems: [{ kind: "window", name: "cab windows", x: CAB_WIN, y: PANE, mirror: true }],
    endItems: [{ kind: "window", name: "windscreens", z: [-1.4, 1.4], y: PANE }],
    roofItems: [], number: "",
  };
  return boxLocoLod(spec);
}

export const CP2500_DESIGNS: ProceduralDesign[] = [
  {
    id: "proc-vehicle-cp-2500", title: "CP 2500", build: cp2500, buildLod: cp2500Lod, params: CP2500_PARAMS, game: CP2500_GAME,
    catalog: ELECTRIC_LOCO_CATALOG, references: "cp-2500",
  },
];
