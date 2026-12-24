// The carbody of the CKD T 478.1 / T 478.2 "Bardotka" as CD ran it, the class 749 (cd749.ts): the
// full-width nose panel leaning out in a shallow V to a crest under the windscreen, the brow of the
// roof curving round over the screen with the big headlamp in a wedge on its middle, the ribbed
// machine room with its four small windows and the tall shutters by cab 2, the long framed air
// intake along the roof's edge. The frame, plough and bogies are cd749Under.ts's.
//
// Measured on photographs (assets/cd-749/SOURCES.md): the cameras of the side and the
// three-quarter view of 749 264 and of the three-quarter view of 749 107 were solved together with
// about forty points of one body, held by the pivots 9.0 m apart, the walls 2.95 m apart and the
// buffer heads 16.50 m apart; 1.6 - 2.6 px rms. Metres, X = 0 between the pivots, cab 1 at -X.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { bandAt } from "./cd163.ts";
import { HALF_WIDTH, centredEmblem, decal, quadTris, sidePanel, sidePlate } from "./cd750Body.ts";
import { DIESEL_PALETTE, along, block, lerpTable, paint, rect, roundRect, type Band } from "./dieselParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** How a Bardotka is painted, and what its photographs show of its own fittings. */
export interface BardotkaLivery {
  title: string;
  /** The vlakosimdb directory under db/train/loco/diesel the livery was first read from. */
  source?: string;
  /** The reference photograph the paint is read from (assets/cd-749/). */
  photo: string;
  number: string;
  numberSource: string;
  palette: Record<string, MaterialSpec>;
  /** Paint by height from the frame's top: the nose panel, the cabs' sides, the machine room's. */
  face: readonly Band[];
  cab: readonly Band[];
  side: readonly Band[];
  /** A patch on each cab's foot, convex, in (|X|, y): the green wedge of 749 264. */
  cabFoot?: { mat: string; pts: Ring };
  /** The ledge under the windscreen and the wall round the panes. */
  ledge: string;
  screen: string;
  /** The panes' outer trim. */
  trim: string;
  roof: string;
  brow: string;
  frame: string;
  plough: string;
  ploughFoot?: string;
  /** Handrails beside the doors, on the ledge, and the bars on the buffer beam. */
  rails: string;
  screenRails: string;
  bars: string;
  /** The machine room's upper half: ribbed, or plain sheet (749 121). */
  ribsAbove: boolean;
  /** The shutters by cab 2: closed (749 107) or open; a paint of their own where they do not follow the side's. */
  shutters: "open" | "shut";
  shutterPaint?: string;
  /** The panel under the side emblem. */
  emblemPanel: string;
  /** The number plate on the sides (none on 749 264). */
  sidePlate: boolean;
  /** The round CKD badge: its rim and letters, its field. */
  badge: string;
  badgeField: string;
  /** The side emblem's ink. */
  emblemInk: string;
  /** A tall vent pipe on the roof behind cab 1. */
  ventPipe: boolean;
  /** The exhaust box: its middle and its paint. */
  exhaustX: number;
  exhaust: string;
  horn: string;
  /** The horns' distance from the middle. */
  hornGap: number;
  /** Bogies, tank and reservoirs, the light edge along the bogie frames' lower side. */
  gear: string;
  bogieEdge?: string;
  /** The body hung from the bogies by swing links on brackets (749 107), else on rubber stacks. */
  hangers: boolean;
  /** Air reservoirs lying across behind the tank: two, or one of a larger bore. */
  reservoirs: 1 | 2;
  reservoir: string;
  /** The UIC number painted on the frame. */
  frameText?: string;
}

/** Materials every Bardotka shares; a livery adds its paints. */
export const BARDOTKA_PALETTE: Record<string, MaterialSpec> = {
  ...DIESEL_PALETTE,
  seam: paint("#33363a", 0.8),
  gap: paint("#131415", 0.95),
  gearDark: paint("#2f3235", 0.8),
  tread: paint("#c9ab2c", 0.7),
  // the marker lamps shine white or red through one clear lens (docs/models/lamps.md)
  // weathered running gear: no bright tyres
  steel: paint("#74787a", 0.6),
  wheel: paint("#3c3f41", 0.8),
  bufferGrey: paint("#4c4f51", 0.7),
  lampTail: { ...DIESEL_PALETTE.lampHead!, color: "#e2b9b0", lamp: { role: "tail" } },
};

/** The body's foot on the frame, the eaves of the machine room and of the cabs. */
export const FOOT = 1.68;
const EAVE = 3.42;
const CAB_EAVE = 3.56;
/** The seam between a cab and the machine room. */
export const JOINT = 5.74;
/** The ledge meets the cab's side here: the wall's front edge kinks. */
const BELT = 2.762;

// ---------------------------------------------------------------------------
// The nose in plan, from the centre line to the side: [z, X, y]

type P3 = readonly [number, number, number];
const NOSE_FOOT: readonly P3[] = [
  [0, 7.885, 1.735], [0.3, 7.85, 1.727], [0.6, 7.8, 1.715], [0.85, 7.745, 1.7], [1.0, 7.71, 1.69], [1.11, 7.67, 1.683], [1.21, 7.612, FOOT], [1.31, 7.53, FOOT], [1.4, 7.43, FOOT], [HALF_WIDTH, 7.313, FOOT],
];
/** The crest, the nose's foremost line. */
const CREST: readonly P3[] = [
  [0, 8.115, 2.62], [0.3, 8.085, 2.62], [0.6, 8.045, 2.618], [0.85, 7.995, 2.615], [1.0, 7.96, 2.617], [1.11, 7.915, 2.625], [1.21, 7.84, 2.645], [1.31, 7.73, 2.68], [1.4, 7.6, 2.72], [HALF_WIDTH, 7.454, BELT],
];
/** The windscreen's plane in each half: a shallow V in plan, raked back. */
const screenX = (z: number, y: number): number => 7.7 - 0.143 * Math.abs(z) - 0.185 * (y - 2.8);
/** The wall round the panes ends here; a rounded pillar runs on to the cab's side. */
const SCREEN_HALF = 1.4;
const SCREEN_TOP = 3.63;

/** The front edge of the cab's side at height y. */
const sideFront = (y: number): number => lerpTable([[FOOT, 7.313], [BELT, 7.454], [CAB_EAVE, 7.221], [SCREEN_TOP, 7.2]], y);

/** The nose panel's X at z and height y, below the crest. */
export function noseX(z: number, y: number): number {
  const at = (p: readonly P3[], k: 1 | 2): number => lerpTable(p.map((q): [number, number] => [q[0], q[k]]), Math.abs(z));
  const x0 = at(NOSE_FOOT, 1), y0 = at(NOSE_FOOT, 2), x1 = at(CREST, 1), y1 = at(CREST, 2);
  return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
}

/** The roof's section from the crown to the eave, [z, y]: the cabs' and, one row deeper, the machine room's. */
const ARCH: Ring = [[0, 4.28], [0.32, 4.272], [0.6, 4.235], [0.85, 4.17], [1.05, 4.09], [1.2, 4.0], [1.32, 3.9], [1.4, 3.8], [1.45, 3.7], [1.485, CAB_EAVE]];
const EAVES: Ring = [...ARCH, [1.5, EAVE]];
/** The brow's foot over the windscreen and its upper edge, [z, X, y], carried round into the cab's eave. */
const BROW_LOW: readonly P3[] = [
  [0, 7.865, 3.63], [0.32, 7.82, 3.63], [0.6, 7.76, 3.63], [0.85, 7.695, 3.63], [1.05, 7.63, 3.628], [1.2, 7.565, 3.622], [1.33, 7.485, 3.612], [1.42, 7.39, 3.598], [1.475, 7.27, 3.58], [1.495, 7.12, CAB_EAVE],
];
const BROW_TOP: readonly P3[] = [
  [0, 7.805, 3.885], [0.32, 7.765, 3.862], [0.6, 7.7, 3.852], [0.85, 7.625, 3.843], [1.02, 7.56, 3.832], [1.17, 7.495, 3.822], [1.29, 7.405, 3.81], [1.38, 7.3, 3.795], [1.44, 7.14, 3.75], [1.47, 6.9, 3.68],
];

/** The four windows of the machine room, and their height; the cab's door and side window. */
const WINDOWS: ReadonlyArray<readonly [number, number]> = [[-3.237, -2.675], [-1.72, -1.158], [0.57, 1.15], [2.115, 2.695]];
const WINDOW_Y: readonly [number, number] = [2.827, 3.324];
export const DOOR: readonly [number, number] = [5.867, 6.44];
/** The shutters' two panels, the frame round them. */
export const SHUTTERS: ReadonlyArray<readonly [number, number]> = [[3.875, 4.67], [4.775, 5.568]];
const SHUTTER_Y: readonly [number, number] = [2.13, 3.3];
const SHUTTER_FRAME: readonly [number, number, number, number] = [3.8, 2.02, 5.64, 3.37];
/** The ribs: a 0.133 m pitch from the frame's top. */
const RIB_Y = (k: number): number => 1.766 + 0.1327 * k;
const BADGE_X = -4.427;
/** The side emblem's middle: at the viewer's left on either side, behind cab 1 or beside the shutters. */
const emblemX = (s: number): number => (s > 0 ? -4.52 : 3.36);
const PLATE_X = -0.29;
/** The air intake along the roof's edge. */
export const INTAKE: readonly [number, number] = [-2.6, 3.07];

/** Rows of points stitched into quads, each turned toward `hint` of its middle. */
function patch(m: MeshBuilder, mat: string, rows: ReadonlyArray<readonly Vec3[]>, hint: (c: Vec3) => Vec3): void {
  for (let r = 1; r < rows.length; r++)
    for (let i = 1; i < rows[r]!.length; i++) {
      const a = rows[r - 1]![i - 1]!, b = rows[r - 1]![i]!, c = rows[r]![i]!, d = rows[r]![i - 1]!;
      const mid: Vec3 = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4, (a[2] + b[2] + c[2] + d[2]) / 4];
      m.facets(mat, quadTris(a, b, c, d), hint(mid));
    }
}

// ---------------------------------------------------------------------------
// The shell

export function shell(m: MeshBuilder, l: BardotkaLivery): void {
  for (const s of [1, -1]) {
    const z = s * HALF_WIDTH;
    m.scope(s > 0 ? "side right" : "side left", () => l.side.forEach(([y0, y1, mat], k) => m.scope(`band ${k}`, () => m.facets(mat, quadTris([-JOINT, y0, z], [JOINT, y0, z], [JOINT, y1, z], [-JOINT, y1, z]), [0, 0, s]))));
    m.scope(s > 0 ? "cab right" : "cab left", () => {
      l.cab.forEach(([y0, y1, mat], k) =>
        m.scope(`band ${k}`, () => {
          const top = Math.min(y1, CAB_EAVE), ys = [y0, ...(y0 < BELT && top > BELT ? [BELT] : []), top];
          for (const e of [1, -1])
            for (let i = 1; i < ys.length; i++) {
              const a = ys[i - 1]!, b = ys[i]!;
              m.facets(mat, quadTris([e * JOINT, a, z], [e * sideFront(a), a, z], [e * sideFront(b), b, z], [e * JOINT, b, z]), [0, 0, s]);
            }
        }));
      const foot = l.cabFoot;
      if (foot) m.scope("foot", () => {
        for (const e of [1, -1]) decal(m, foot.mat, s, [foot.pts.map(([x, y]): [number, number] => [e * x, y])], 0.004);
      });
    });
  }
  m.scope("roof", () => {
    m.scope("machine room", () => {
      for (const s of [1, -1]) patch(m, l.roof, [-JOINT, JOINT].map((x) => EAVES.map(([z, y]): Vec3 => [x, y, s * z])), (c) => [0, c[1] - 3.2, c[2]]);
    });
    // the drip rail over the ribs
    m.scope("eaves", () => {
      for (const s of [1, -1]) m.sweep(l.roof, "x", eaveSection(s), -JOINT, eaveSection(s), JOINT);
    });
    m.scope("joints", () => {
      for (const x of [-JOINT, JOINT, INTAKE[0] - 0.12]) archBand(m, l.roof, x - 0.04, x + 0.04, 0.028, x === JOINT || x === -JOINT ? FOOT + 0.02 : EAVE + 0.02, l);
    });
  });
}

const eaveSection = (s: number): Ring => [[s * 1.46, EAVE - 0.012], [s * 1.522, EAVE - 0.012], [s * 1.522, EAVE + 0.018], [s * 1.46, EAVE + 0.03]];

/** A band over the roof from side to side; at a cab's joint it runs on down the walls in their paint. */
function archBand(m: MeshBuilder, mat: string, x0: number, x1: number, d: number, foot: number, l: BardotkaLivery): void {
  // each point of the section moved out along its own normal
  const out: Ring = EAVES.map(([z, y], i): [number, number] => {
    if (i === 0) return [0, y + d];
    const p = EAVES[i - 1]!, q = EAVES[Math.min(i + 1, EAVES.length - 1)]!;
    const dz = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dz, dy);
    return [z - (dy / n) * d, y + (dz / n) * d];
  });
  for (const s of [1, -1]) {
    patch(m, mat, [x0, x1].map((x) => out.map(([z, y]): Vec3 => [x, y, s * z])), (c) => [0, c[1] - 3.2, c[2]]);
    for (const [x, n] of [[x0, -1], [x1, 1]] as const) patch(m, mat, [out, EAVES].map((r) => r.map(([z, y]): Vec3 => [x, y, s * z])), () => [n, 0, 0]);
    if (foot < EAVE - 0.1) {
      for (const [y0, y1, paintOf] of l.side) sidePanel(m, paintOf, s, rect(x0, Math.max(foot, y0), x1, y1 >= EAVE - 1e-6 ? EAVE - 0.014 : y1), 0.028);
    }
  }
}

// ---------------------------------------------------------------------------
// A cab's front

/** The nose panel, the ledge, the wall round the panes, the brow and the dome at end e. */
export function cabFront(m: MeshBuilder, e: number, l: BardotkaLivery): void {
  const out = (c: Vec3): Vec3 => [e * 1.2, 0.1, c[2] * 0.8];
  // the crest is rounded: the panel ends a little under it, the ledge starts a little behind
  const fade = CREST.map((_, i) => (i === CREST.length - 1 ? 0 : i === CREST.length - 2 ? 0.55 : 1));
  const under: readonly P3[] = CREST.map((p, i): P3 => [p[0], noseAt(i, p[2] - 0.05 * fade[i]!), p[2] - 0.05 * fade[i]!]);
  const over: readonly P3[] = CREST.map((p, i): P3 => [p[0], p[1] - 0.075 * fade[i]!, p[2] + 0.035 * fade[i]!]);
  const sill: readonly P3[] = CREST.map((p): P3 => (p[0] > SCREEN_HALF + 1e-6 ? [p[0], 7.454, BELT] : [p[0], screenX(p[0], 2.8), 2.8]));
  const row = (ps: readonly P3[], s: number): Vec3[] => ps.map((p): Vec3 => [e * p[1], p[2], s * p[0]]);
  const sides = [1, -1] as const;
  m.scope("nose", () => {
    l.face.forEach(([y0, y1, mat], k) =>
      m.scope(`band ${k}`, () => {
        const cut = (y: number): readonly P3[] => CREST.map((_, i): P3 => {
          const v = Math.max(NOSE_FOOT[i]![2], Math.min(under[i]![2], y));
          return [CREST[i]![0], noseAt(i, v), v];
        });
        const top = k === l.face.length - 1;
        for (const s of sides) patch(m, mat, [row(cut(k === 0 ? 0 : y0), s), row(cut(top ? 9 : y1), s)], out);
      }));
    m.scope("crest", () => {
      const mat = l.face[l.face.length - 1]![2];
      for (const s of sides) {
        patch(m, mat, [row(under, s), row(CREST, s)], (c) => [e, 0.35, c[2] * 0.6]);
        patch(m, l.ledge, [row(CREST, s), row(over, s)], (c) => [e, 1, c[2] * 0.4]);
      }
    });
    m.scope("ledge", () => {
      for (const s of sides) patch(m, l.ledge, [row(over, s), row(sill, s)], () => [e * 0.4, 1, 0]);
    });
    // the panel overhangs the buffer beam
    m.scope("foot", () => {
      for (const s of sides) patch(m, "seam", [row(NOSE_FOOT, s), NOSE_FOOT.map((p): Vec3 => [e * Math.min(p[1] - 0.05, 7.6), FOOT, s * Math.min(p[0], 1.46)])], () => [0, -1, 0]);
    });
    m.scope("seams", () => {
      for (const s of sides) decal(m, "seam", s, [[[e * 7.295, FOOT + 0.02], [e * 7.303, FOOT + 0.02], [e * 7.436, BELT - 0.01], [e * 7.428, BELT - 0.01]]], 0.007);
    });
  });
  m.scope("screen wall", () => {
    for (const s of sides) {
      const at = (z: number, y: number): Vec3 => [e * screenX(z, y), y, s * z];
      patch(m, l.screen, [[at(0, 2.8), at(SCREEN_HALF, 2.8)], [at(0, SCREEN_TOP), at(SCREEN_HALF, SCREEN_TOP)]], () => [e, 0.2, 0]);
      // the pillar, rounded round to the cab's side; its foot runs straight across the ledge's corner
      const side = (y: number): Vec3 => [e * sideFront(y), y, s * HALF_WIDTH];
      const mid = (y: number): Vec3 => [e * ((screenX(SCREEN_HALF, y) + sideFront(y)) / 2 + 0.022), y, s * 1.452];
      const a = at(SCREEN_HALF, 2.8), b = side(BELT), foot: Vec3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      patch(m, l.screen, [[a, foot, b], [at(SCREEN_HALF, 2.86), mid(2.85), side(2.84)], [at(SCREEN_HALF, SCREEN_TOP), mid(SCREEN_TOP - 0.035), side(CAB_EAVE)]], () => [e, 0.1, s]);
    }
  });
  panes(m, e, l);
  m.scope("ledge rails", () => {
    for (const s of sides) {
      const p: Vec3[] = [[e * 7.72, 2.775, s * 1.03], [e * 7.69, 2.868, s * 0.99], [e * 7.79, 2.868, s * 0.25], [e * 7.82, 2.775, s * 0.21]];
      for (let i = 1; i < p.length; i++) m.rod(l.screenRails, p[i - 1]!, p[i]!, 0.018, 6, true);
    }
  });
  m.scope("brow", () => {
    for (const s of sides) {
      // round the corner the band fades into the cab's eave, in the roof's paint
      const lo = row(BROW_LOW, s), hi = row(BROW_TOP, s), n = lo.length - 2;
      for (const [mat, a, b] of [[l.brow, 0, n], [l.roof, n - 1, n + 2]] as const) patch(m, mat, [lo.slice(a, b), hi.slice(a, b)], (c) => [e, 0.3, c[2] * 1.2]);
      patch(m, l.brow, [row(BROW_LOW, s), BROW_LOW.map((p): Vec3 => [e * Math.min(p[1] - 0.02, screenX(Math.min(p[0], SCREEN_HALF), SCREEN_TOP) - 0.03), SCREEN_TOP - 0.012 - (3.63 - p[2]) * 0.9, s * Math.min(p[0], 1.44)])], () => [0, -1, 0]);
    }
  });
  m.scope("dome", () => {
    for (const s of sides) {
      const rows: Vec3[][] = [];
      for (const t of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
        const r: Vec3[] = [];
        for (let i = 0; i < ARCH.length; i++) {
          const a = ARCH[i]!, b = BROW_TOP[i]!;
          r.push([e * (JOINT + (b[1] - JOINT) * t), a[1] + (b[2] - a[1]) * (i < 8 ? Math.pow(t, 2.1) : Math.pow(t, 1.4)), s * (a[0] + (b[0] - a[0]) * t)]);
        }
        rows.push(r);
      }
      patch(m, l.roof, rows, (c) => [0, c[1] - 3.2, c[2]]);
      // the cab's eave under the dome's edge
      const edge = rows.map((r) => r[ARCH.length - 1]!);
      const eave = edge.map((_, i): Vec3 => [e * (JOINT + (7.12 - JOINT) * (i / (edge.length - 1))), CAB_EAVE, s * 1.495]);
      for (let i = 1; i < edge.length; i++) m.facets(l.roof, quadTris(edge[i - 1]!, edge[i]!, eave[i]!, eave[i - 1]!), [0, 0.3, s]);
      m.facets(l.roof, quadTris([e * JOINT, CAB_EAVE, s * 1.495], [e * 7.12, CAB_EAVE, s * 1.495], [e * 7.12, CAB_EAVE, s * 1.45], [e * JOINT, CAB_EAVE, s * 1.45]), [0, -1, 0]);
    }
  });
  headlight(m, e, l);
}

/** The nose panel's X on column i at height y. */
function noseAt(i: number, y: number): number {
  const a = NOSE_FOOT[i]!, b = CREST[i]!;
  return a[1] + ((b[1] - a[1]) * (y - a[2])) / (b[2] - a[2]);
}

/** The two panes: rounded, flat, a trim round the rubber; a wiper on each. */
function panes(m: MeshBuilder, e: number, l: BardotkaLivery): void {
  m.scope("windscreen", () => {
    for (const s of [1, -1] as const)
      m.scope(s * e > 0 ? "left pane" : "right pane", () => {
        const at = (z: number, y: number, d: number): Vec3 => [e * (screenX(z, y) + d), y, s * z];
        const ring = (k: number): Ring => roundRect(0.05 + k, 1.378 - k, 2.873 + k, 3.547 - k, 0.1 - k, 3);
        const between = (mat: string, k0: number, k1: number, d: number) => {
          const p = ring(k0), q = ring(k1);
          for (let i = 0; i < p.length; i++) {
            const j = (i + 1) % p.length;
            m.facets(mat, quadTris(at(p[i]![0], p[i]![1], d), at(p[j]![0], p[j]![1], d), at(q[j]![0], q[j]![1], d), at(q[i]![0], q[i]![1], d)), [e, 0, 0]);
          }
        };
        m.scope("trim", () => between(l.trim, -0.012, 0.012, 0.008));
        m.scope("rubber", () => between("rubber", 0.012, 0.034, 0.008));
        m.scope("glass", () => {
          const q = ring(0.034);
          for (let i = 1; i + 1 < q.length; i++) m.facets("glass", [at(q[0]![0], q[0]![1], 0.006), at(q[i]![0], q[i]![1], 0.006), at(q[i + 1]![0], q[i + 1]![1], 0.006)], [e, 0, 0]);
        });
        m.scope("wiper", () => m.rod("black", at(e * s > 0 ? 0.7 : 0.75, 2.84, 0.04), at(e * s > 0 ? 0.3 : 1.05, 3.2, 0.025), 0.011, 4));
      });
  });
}

/** The big headlamp in its wedge: a flat front on the brow, run back into the dome's crown; the two horns behind it. */
function headlight(m: MeshBuilder, e: number, l: BardotkaLivery): void {
  const [yf, yt] = [3.618, 4.085];
  const front = (y: number): number => 7.885 - 0.13 * (y - yf);
  const f = (z: number, y: number): Vec3 => [e * front(y), y, z];
  const b = (z: number, y: number): Vec3 => [e * 6.35, y, z];
  m.scope("headlight", () => {
    m.scope("housing", () => {
      // a box flat in front, its flanks and top fading back into the crown
      m.facets(l.brow, quadTris(f(-0.285, yf), f(0.285, yf), f(0.225, yt), f(-0.225, yt)), [e, 0, 0]);
      for (const s of [1, -1]) m.facets(l.roof, quadTris(f(s * 0.285, yf), f(s * 0.225, yt), b(s * 0.13, 4.262), b(s * 0.16, 3.9)), [0, 0.2, s]);
      m.facets(l.roof, quadTris(f(-0.225, yt), f(0.225, yt), b(0.13, 4.262), b(-0.13, 4.262)), [0, 1, 0]);
      m.facets(l.brow, quadTris(f(-0.285, yf), f(0.285, yf), [e * 7.6, yf, 0.285], [e * 7.6, yf, -0.285]), [0, -1, 0]);
    });
    const yc = 3.858;
    const disc = (mat: string, r: number, n: number, d0: number, d1: number, hole = 0) => {
      const p = ngon(n, r, 0, 0, yc), q = ngon(n, hole, 0, 0, yc);
      for (let i = 0; i < n; i++) {
        const a = p[i]!, c = p[(i + 1) % n]!;
        const at = (v: readonly [number, number], d: number): Vec3 => [e * (front(v[1]) + d), v[1], v[0]];
        if (hole > 0) m.facets(mat, quadTris(at(a, d1), at(c, d1), at(q[(i + 1) % n]!, d1), at(q[i]!, d1)), [e, 0, 0]);
        else m.facets(mat, [at([0, yc], d1), at(a, d1), at(c, d1)], [e, 0, 0]);
        if (d0 < d1) m.facets(mat, quadTris(at(a, d0), at(c, d0), at(c, d1), at(a, d1)), [0, a[1] + c[1] - 2 * yc, a[0] + c[0]]);
      }
    };
    m.scope("rim", () => disc("rim", 0.208, 20, 0, 0.035, 0.18));
    m.scope("lens", () => disc("lampHead", 0.182, 20, 0.034, 0.034));
  });
  m.scope("horns", () => {
    for (const z of [-l.hornGap, l.hornGap]) {
      const y = 4.325;
      const mouth = ngon(10, 0.09, 0, z, y), throat = ngon(10, 0.03, 0, z, y);
      const x = along(e, 6.72, 7.1);
      m.sweep(l.horn, "x", e > 0 ? throat : mouth, x[0], e > 0 ? mouth : throat, x[1]);
      m.rod(l.roof, [e * 6.72, y, z], [e * 6.55, y, z], 0.02, 5);
      m.rod(l.roof, [e * 6.58, y, z], [e * 6.58, 4.2, z], 0.022, 5, false);
    }
  });
}

/** The CD emblem in the middle of the nose panel. */
export function noseEmblem(m: MeshBuilder, e: number, mat: string): void {
  m.scope("emblem", () => {
    // the panel is bent along its middle: the outlines are cut there, or they would sink into it
    const q = centredEmblem(1.945, 0.37, false), pts: Vec3[] = [];
    const put = (u: number, v: number) => pts.push([e * (noseX(u * 1.2, v) + 0.012), v, -e * u * 1.2]);
    for (let i = 0; i + 2 < q.length; i += 3)
      for (const s of [1, -1]) {
        const ring: Array<readonly [number, number]> = [];
        for (let k = 0; k < 3; k++) {
          const a = q[i + k]!, b = q[i + ((k + 1) % 3)]!;
          if (a[0] * s >= 0) ring.push(a);
          if (a[0] * b[0] < 0) ring.push([0, a[1] + ((b[1] - a[1]) * a[0]) / (a[0] - b[0])]);
        }
        if (ring.length < 3 || ring.every((p) => p[0] === 0)) continue;
        for (let k = 1; k + 1 < ring.length; k++) for (const p of [ring[0]!, ring[k]!, ring[k + 1]!]) put(p[0], p[1]);
      }
    m.facets(mat, pts, [e, 0, 0]);
  });
}

// ---------------------------------------------------------------------------
// The sides

/** A framed window on side s: a light trim, the rubber, the pane. */
function windowOf(m: MeshBuilder, s: number, x0: number, x1: number, y0: number, y1: number, trim: string): void {
  const ring = (k: number): Ring => roundRect(x0 + k, x1 - k, y0 + k, y1 - k, 0.09 - k);
  m.scope("frame", () => sidePanel(m, trim, s, ring(0), 0.021));
  m.scope("rubber", () => decal(m, "rubber", s, [ring(0.02)], 0.024));
  m.scope("glass", () => decal(m, "glass", s, [ring(0.036)], 0.027));
}

/** The ribs of side s in the paint of their height, cut round windows, plates and shutters. */
function ribs(m: MeshBuilder, s: number, l: BardotkaLivery): void {
  const holes: Array<readonly [number, number, number, number]> = WINDOWS.map(([a, b]): readonly [number, number, number, number] => [a + 0.004, b - 0.004, WINDOW_Y[0] - 0.02, WINDOW_Y[1] + 0.02]);
  const xe = emblemX(s);
  holes.push([xe - 0.342, xe + 0.342, 2.06, 2.58], [SHUTTER_FRAME[0] + 0.004, 9, SHUTTER_FRAME[1] - 0.02, 9], [BADGE_X - 0.16, BADGE_X + 0.16, 2.95, 3.26]);
  if (l.sidePlate) holes.push([PLATE_X - 0.52, PLATE_X + 0.52, 2.78, 3.06]);
  m.scope("ribs", () => {
    for (let k = 0; k < (l.ribsAbove ? 12 : 8); k++) {
      const y = RIB_Y(k);
      const mat = bandAt(l.side, y - 0.004)[2];
      let x = -JOINT + 0.03;
      const cuts = holes.filter((h) => y > h[2] && y < h[3]).sort((p, q) => p[0] - q[0]);
      const run = (a: number, b: number) => {
        if (b - a < 0.08) return;
        const p = (u: number, v: number, d: number): Vec3 => [u, v, s * (HALF_WIDTH + d)];
        m.facets(mat, quadTris(p(a, y + 0.03, 0), p(b, y + 0.03, 0), p(b, y + 0.004, 0.02), p(a, y + 0.004, 0.02)), [0, 1, s]);
        m.facets(mat, quadTris(p(a, y + 0.004, 0.02), p(b, y + 0.004, 0.02), p(b, y - 0.014, 0), p(a, y - 0.014, 0)), [0, -1, s * 0.6]);
      };
      for (const h of cuts) {
        run(x, h[0]);
        x = Math.max(x, h[1]);
      }
      run(x, JOINT - 0.03);
    }
  });
}

/** The shutters by cab 2: two panels in one frame painted as the wall, the slats open with dark gaps or closed over each other. */
function shutters(m: MeshBuilder, s: number, l: BardotkaLivery): void {
  const bands: readonly Band[] = l.shutterPaint ? [[FOOT, EAVE, l.shutterPaint]] : l.side;
  const p = (x: number, v: number, d: number): Vec3 => [x, v, s * (HALF_WIDTH + d)];
  const [fx0, fy0, fx1, fy1] = SHUTTER_FRAME;
  const [y0, y1] = SHUTTER_Y;
  // the frame's bars, split where the paint changes
  const bar = (x0: number, a: number, x1: number, b: number) => {
    for (const [lo, hi, mat] of bands) {
      const u = Math.max(lo, a), v = Math.min(hi, b);
      if (v - u > 0.01) sidePanel(m, mat, s, rect(x0, u, x1, v), 0.045);
    }
  };
  m.scope("frame", () => {
    bar(fx0, fy0, fx1, y0);
    bar(fx0, y1, fx1, fy1);
    for (const [a, b] of [[fx0, SHUTTERS[0]![0]], [SHUTTERS[0]![1], SHUTTERS[1]![0]], [SHUTTERS[1]![1], fx1]] as const) bar(a, y0, b, y1);
  });
  const open = l.shutters === "open", n = open ? 11 : 14, pitch = (y1 - y0) / n;
  SHUTTERS.forEach(([a, b], i) =>
    m.scope(i === 0 ? "left panel" : "right panel", () => {
      m.scope("recess", () => decal(m, "gap", s, [rect(a, y0, b, y1)], 0.004));
      m.scope("slats", () => {
        for (let k = 0; k < n; k++) {
          const y = y0 + pitch * (k + (open ? 0.12 : 0.03));
          const mat = bandAt(bands, y + pitch * 0.3)[2];
          const [h, d0, d1] = open ? [pitch * 0.5, 0.044, 0.01] : [pitch * 0.93, 0.03, 0.008];
          m.facets(mat, quadTris(p(a, y, d0), p(b, y, d0), p(b, y + h, d1), p(a, y + h, d1)), [0, open ? 0.6 : 0.2, s]);
          m.facets(mat, quadTris(p(a, y, d0), p(b, y, d0), p(b, y, 0.004), p(a, y, 0.004)), [0, -1, 0]);
        }
      });
    }));
  // the crank rod and its handles between the panels
  m.scope("handle", () => {
    const x = (SHUTTERS[0]![1] + SHUTTERS[1]![0]) / 2;
    for (const [lo, hi, mat] of bands) {
      const a = Math.max(lo, y0 - 0.06), b = Math.min(hi, y1 + 0.02);
      if (b > a) m.rod(mat, p(x, a, 0.056), p(x, b, 0.056), 0.014, 5);
    }
  });
}

/** The round CKD badge: a coloured rim, a light field, the letters in the rim's paint. */
function badge(m: MeshBuilder, s: number, rim: string, field: string): void {
  const y = 3.105;
  m.scope("CKD badge", () => {
    sidePanel(m, field, s, ngon(16, 0.152, 0, BADGE_X, y), 0.026);
    decal(m, rim, s, [ngon(16, 0.138, 0, BADGE_X, y)], 0.029);
    decal(m, field, s, [ngon(16, 0.115, 0, BADGE_X, y)], 0.032);
    const w = 0.048, gap = 0.008, tw = strokeWidth("CKD", w, gap);
    m.facets(rim, strokeText("CKD", s < 0 ? BADGE_X + tw / 2 : BADGE_X - tw / 2, y - 0.045, 0.09, w, gap, s < 0).map(([x, v]): Vec3 => [x, v, s * (HALF_WIDTH + 0.035)]), [0, 0, s]);
  });
}

/** Everything on side s between the frame and the eaves. */
export function sideOf(m: MeshBuilder, l: BardotkaLivery, s: number): void {
  for (const [end, e] of [["left cab", -1], ["right cab", 1]] as const) m.scope(end, () => cabSide(m, s, e, l));
  m.scope("windows", () => WINDOWS.forEach(([a, b], i) => m.scope(`window ${i + 1}`, () => windowOf(m, s, a, b, WINDOW_Y[0], WINDOW_Y[1], "rim"))));
  ribs(m, s, l);
  m.scope("radiator", () => shutters(m, s, l));
  badge(m, s, l.badge, l.badgeField);
  const xe = emblemX(s);
  m.scope("emblem", () => {
    sidePanel(m, l.emblemPanel, s, rect(xe - 0.345, 2.085, xe + 0.345, 2.56), 0.026);
    m.facets(l.emblemInk, centredEmblem(2.15, 0.35, s < 0).map(([u, y]): Vec3 => [xe + u * 1.15, y, s * (HALF_WIDTH + 0.03)]), [0, 0, s]);
  });
  if (l.sidePlate) m.scope("number plate", () => sidePlate(m, s, l.number, PLATE_X, 2.815, "plate", "white"));
}

function cabSide(m: MeshBuilder, s: number, e: number, l: BardotkaLivery): void {
  const X = (a: number, b: number): [number, number] => along(e, a, b);
  const [d0, d1] = X(DOOR[0], DOOR[1]);
  m.scope("door", () => {
    const t = 0.008, [y0, y1] = [1.79, 3.52];
    decal(m, "seam", s, [rect(d0, y0, d1, y0 + 2 * t), rect(d0, y1 - 2 * t, d1, y1), rect(d0, y0 + 2 * t, d0 + 2 * t, y1 - 2 * t), rect(d1 - 2 * t, y0 + 2 * t, d1, y1 - 2 * t)], 0.008);
    m.scope("window", () => windowOf(m, s, ...X(5.943, 6.402), 2.876, 3.475, "rim"));
    m.scope("handle", () => block(m, "steel", ...X(6.33, 6.41), 2.62, 2.645, ...(s > 0 ? [HALF_WIDTH, HALF_WIDTH + 0.04] as const : [-HALF_WIDTH - 0.04, -HALF_WIDTH] as const)));
  });
  m.scope("window", () => windowOf(m, s, ...X(6.541, 7.093), 2.88, 3.51, "rubber"));
  m.scope("handrails", () => {
    for (const x of [5.84, 6.495]) {
      const p = (y: number, d: number): Vec3 => [e * x, y, s * (HALF_WIDTH + d)];
      const q: Vec3[] = [p(1.74, 0.0), p(1.8, 0.054), p(2.99, 0.054), p(3.06, 0.0)];
      for (let i = 1; i < q.length; i++) m.rod(l.rails, q[i - 1]!, q[i]!, 0.018, 6, i === 2);
    }
  });
}

// ---------------------------------------------------------------------------
// The roof

/** The z of the roof's flank at height y. */
const flankZ = (y: number): number => lerpTable([...EAVES].sort((p, q) => p[1] - q[1]).map(([z, v]): [number, number] => [v, z]), y);

/** The air intake along the roof's edge: a hood over two long dark slots, a slat between them, posts and a sill. */
export function intake(m: MeshBuilder, l: BardotkaLivery): void {
  const [x0, x1] = INTAKE, zo = 1.528, [sill, mid, lid] = [3.488, 3.615, 3.735];
  for (const s of [1, -1])
    m.scope(s > 0 ? "right intake" : "left intake", () => {
      const p = (x: number, y: number, z: number): Vec3 => [x, y, s * z];
      m.scope("slots", () => m.facets("gap", quadTris(p(x0, sill, 1.5), p(x1, sill, 1.5), p(x1, lid, 1.462), p(x0, lid, 1.462)), [0, 0, s]));
      m.scope("hood", () => {
        const back = 3.87;
        m.facets(l.roof, quadTris(p(x0, back, flankZ(back)), p(x1, back, flankZ(back)), p(x1, lid + 0.02, zo), p(x0, lid + 0.02, zo)), [0, 1, s]);
        m.facets(l.roof, quadTris(p(x0, lid + 0.02, zo), p(x1, lid + 0.02, zo), p(x1, lid, zo), p(x0, lid, zo)), [0, 0, s]);
        m.facets("gap", quadTris(p(x0, lid, zo), p(x1, lid, zo), p(x1, lid, 1.42), p(x0, lid, 1.42)), [0, -1, 0]);
      });
      const bar = (a: number, b: number, y0: number, y1: number, z0: number, z1: number) => block(m, l.roof, a, b, y0, y1, ...(s > 0 ? [z0, z1] as const : [-z1, -z0] as const));
      m.scope("sill", () => bar(x0, x1, sill - 0.03, sill + 0.02, 1.46, zo));
      m.scope("slat", () => bar(x0, x1, mid - 0.026, mid + 0.026, 1.45, zo - 0.012));
      m.scope("posts", () => {
        bar(x1 - 0.03, x1, sill, lid + 0.01, 1.42, zo - 0.003);
        bar(0.19, 0.24, sill, lid + 0.01, 1.42, zo - 0.003);
      });
      // the hood's open end toward cab 2; the joint's band closes the other
      for (const [x, n] of [[x0, -1], [x1, 1]] as const) m.facets(l.roof, quadTris(p(x, 3.87, flankZ(3.87)), p(x, lid + 0.02, zo), p(x, lid, zo), p(x, lid, 1.42)), [n, 0, 0]);
    });
}

/** What stands on the machine room's roof: the exhaust, the vent pipe, the covers over the radiator fans. */
export function roofGear(m: MeshBuilder, l: BardotkaLivery): void {
  m.scope("exhaust", () => {
    const x = l.exhaustX, [hx, hz] = l.exhaustX < -1.5 ? [0.36, 0.2] : [0.2, 0.17], y = l.exhaustX < -1.5 ? 4.62 : 4.5;
    m.emit("smoke", [x, y, 0], hz);
    block(m, l.roof, x - hx - 0.12, x + hx + 0.12, 4.2, 4.305, -hz - 0.12, hz + 0.12);
    block(m, l.exhaust, x - hx, x + hx, 4.3, y, -hz, hz);
    m.facets("gap", quadTris([x - hx + 0.03, y + 0.003, -hz + 0.03], [x + hx - 0.03, y + 0.003, -hz + 0.03], [x + hx - 0.03, y + 0.003, hz - 0.03], [x - hx + 0.03, y + 0.003, hz - 0.03]), [0, 1, 0]);
  });
  if (l.ventPipe) m.scope("vent pipe", () => m.rod("gearDark", [-4.86, 4.2, 0], [-4.86, 4.56, 0], 0.035, 8));
  // two covers bent over the crown
  const half: Ring = ARCH.filter(([z]) => z <= 1.2);
  const top: Ring = [...[...half].reverse().map(([z, y]): [number, number] => [-z, y]), ...half.slice(1)];
  m.scope("radiator covers", () => {
    for (const [a, b] of [[3.17, 4.16], [4.22, 5.4]] as const) {
      const at = (x: number, d: number): Vec3[] => top.map(([z, y]): Vec3 => [x, y + d, z]);
      patch(m, l.roof, [at(a, 0.05), at(b, 0.05)], (c) => [0, 1, c[2] * 0.3]);
      for (const [x, n] of [[a, -1], [b, 1]] as const) patch(m, l.roof, [at(x, 0.05), at(x, -0.02)], () => [n, 0, 0]);
      for (const s of [1, -1]) m.facets(l.roof, quadTris([a, 4.05, s * 1.2], [b, 4.05, s * 1.2], [b, 3.98, s * 1.2], [a, 3.98, s * 1.2]), [0, 0, s]);
    }
  });
  m.scope("fan", () => {
    const [x, r] = [4.81, 0.46];
    m.prism("grille", ngon(20, r, 0, x, 0), 4.24, 4.35);
    m.prism("gap", ngon(20, r - 0.05, 0, x, 0), 4.35, 4.354);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 4;
      m.rod("grille", [x - 0.42 * Math.cos(a), 4.358, -0.42 * Math.sin(a)], [x + 0.42 * Math.cos(a), 4.358, 0.42 * Math.sin(a)], 0.012, 4);
    }
  });
  // the pipes along the crown to the horns
  m.scope("roof pipes", () => {
    for (const z of [-0.62, 0.62]) m.rod(l.roof, [-0.2, 4.262, z], [3.1, 4.262, z], 0.022, 5);
  });
}
