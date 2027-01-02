// The body of the OBB 2016 (atObb2016.ts), measured on photographs whose cameras were fitted together
// (assets/obb-2016/SOURCES.md: 2016 031 from the right, RTS 2016 905 from the left, ER 20-014 head-on,
// ER 20-006 square from the left; mean errors of 1.1 - 2.9 px, about 2 - 5 cm).
//
// Metres over the rail and from the middle. In plan the cab is five flat fields, not a rounded box: the face,
// 2.04 m wide and slightly bowed, a crease, a flat corner swept back 0.5 m, a second crease, and a flank that
// runs in 5 cm towards it from the joint behind the cab side window. The face stands upright to a knee at
// 1.86 m, leans back to the windscreen's foot and more over it, and rounds into the roof; the screen is flush,
// with no brow over it. The red ends at 1.37 m in a lip over the recessed buffer beam; the grey skirt goes on
// round the corners. Behind the cabs nine bays of 1.43 m between the seams, the slope of the roof in two folds,
// and the crown, which is cut down to a flat deck over the rear half.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { boss } from "./cd130Body.ts";
import { lerpTable, onEnd, rect, roundRect, surfaceDecal, surfacePanel, sweepZ, type Place, type ShellSpec } from "./czElectricKit.ts";
import { ngon } from "./meshBuilder.ts";
import { letters, wordWidth } from "./letters.ts";
import { wallAt } from "./smallDieselKit.ts";
import { bentRod } from "./atObb1142Body.ts";
import { block, side } from "./vehicleParts.ts";

type Table = ReadonlyArray<readonly [number, number]>;

/** Half the width; the skirt's foot and top (the red's lower edge); the wall's top; the roof slope's edge at the deck; the crown. */
export const W = 1.435, FOOT = 0.87, SKIRT = 1.37, EAVE = 3.26, DECK = 4.0, CROWN = 4.19;
/** The floor over the bogies, behind the skirt. */
const UNDER = 1.2;
/** The knee of the face; the windscreen's foot and head; half the screen's width; the face's half width to its crease. */
export const KNEE = 1.86, SCREEN = [2.56, 3.36] as const, SCREEN_W = 0.985, CREASE = 1.02;
/** The joint between the cab module and the machine room; the joint behind the cab side window; where the deck begins. */
export const SEAM = 6.445, WINDOW_SEAM = 8.03, STEP = -0.3;
/** The seams between the bays, front to rear, the same on both sides. */
export const BAYS: readonly number[] = [5.01, 3.6, 2.165, 0.715, -0.71, -2.18, -3.63, -5.04];

/** The face's centre line [y, |x|]. */
const TIP: Table = [[SKIRT, 9.33], [KNEE, 9.35], [2.56, 9.14], [2.9, 8.99], [3.36, 8.74], [3.52, 8.64], [3.7, 8.5], [3.83, 8.37], [DECK, 8.09], [4.1, 7.77], [4.15, 7.36], [CROWN, SEAM]];
/** The body's half width: the wall, the slope's two folds, the crown. */
const HW: Table = [[EAVE, W], [3.42, 1.4], [3.52, 1.345], [3.83, 1.08], [DECK, 0.9], [4.1, 0.7], [4.15, 0.56], [CROWN, 0.42]];
/** How far the middle of the face stands ahead of its creases, and the creases' |z|. */
const BOW: Table = [[3.52, 0.115], [DECK, 0.08], [CROWN, 0]];
const CREASE_Z: Table = [[3.36, CREASE], [3.52, 1.0], [3.83, 0.88], [DECK, 0.71], [4.1, 0.52], [4.15, 0.42], [CROWN, 0.3]];
/** The second crease, where the corner meets the flank: [y, |x|]. */
const REAR: Table = [[0.77, 8.58], [SKIRT, 8.68], [KNEE, 8.73], [2.56, 8.47], [EAVE, 8.16], [3.52, 7.95], [3.83, 7.6], [DECK, 7.32], [4.1, 7.02], [4.15, 6.8], [CROWN, SEAM]];
/** How far in the flank has run at that crease, and where it starts. */
const TAPER: Table = [[EAVE, 0.05], [3.83, 0.03], [DECK, 0]];
const FLANK: Table = [[EAVE, WINDOW_SEAM], [3.52, 7.83], [3.83, 7.45], [DECK, 7.2], [4.1, 6.92], [4.15, 6.74], [CROWN, SEAM]];

const ROWS: readonly number[] = [SKIRT, KNEE, SCREEN[0], 2.9, EAVE, 3.36, 3.42, 3.52, 3.7, 3.83, DECK, 4.1, 4.15, CROWN];
/** The face's facets across, as parts of its half width. */
const ACROSS: readonly number[] = [0, 0.34, 0.68, 1];

/** The face's flat part for whatever is laid on it: the centre panel between its creases, at both ends alike. */
const FACE: ShellSpec = {
  heights: ROWS, tip: (y) => lerpTable(TIP, y), hw: () => CREASE,
  endPlan: () => ACROSS.map((k): readonly [number, number] => [CREASE * k, 0.115 * k * k]),
  side: [], end: [], corner: "end", roof: "red",
};
/** Where the face kinks across and up, for a panel's cuts. */
const COLS: readonly number[] = [0, ...ACROSS.slice(1).flatMap((k) => [k * CREASE, -k * CREASE])];
const FOLDS: readonly number[] = [KNEE, 2.56, 2.9];

export const faceOf = (e: number): Place => onEnd(FACE, e);
const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** The body's section half, wall to crown: [|z|, y]. */
const SLOPE: ReadonlyArray<readonly [number, number]> = HW.map(([y, z]): readonly [number, number] => [z, y]);

// --- the cab module -------------------------------------------------------------------------------

/** The cab's skin at height y on side s: the face, its crease, the corner, the second crease, the flank's start, the joint. */
function ring(e: number, s: number, y: number): Vec3[] {
  const tip = lerpTable(TIP, y), cz = lerpTable(CREASE_Z, y), bow = lerpTable(BOW, y), rear = lerpTable(REAR, y), hw = lerpTable(HW, y);
  const rz = hw - lerpTable(TAPER, y), swell = y >= CROWN ? 0 : 0.015;
  const out: Vec3[] = ACROSS.map((k): Vec3 => [e * (tip - bow * k * k), y, s * cz * k]);
  const cx = tip - bow;
  // the corner bulges a little between its creases
  out.push([e * ((cx + rear) / 2 + swell), y, s * ((cz + rz) / 2 + swell)]);
  out.push([e * rear, y, s * rz], [e * lerpTable(FLANK, y), y, s * hw], [e * SEAM, y, s * hw]);
  return out;
}

/** Two triangles over a b c d, split along the diagonal that stands further out along `n`: a bulge, never a groove. */
function bulge(a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): Vec3[] {
  const k = (a[0] + c[0] - b[0] - d[0]) * n[0] + (a[1] + c[1] - b[1] - d[1]) * n[1] + (a[2] + c[2] - b[2] - d[2]) * n[2];
  return k >= 0 ? [a, b, c, a, c, d] : [b, c, d, b, d, a];
}
const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3[] => [a, b, c, a, c, d];
/** The points of `pts` without the triangles that have no area. */
function solid(pts: Vec3[]): Vec3[] {
  const out: Vec3[] = [];
  for (let i = 0; i + 2 < pts.length; i += 3) {
    const a = pts[i]!, b = pts[i + 1]!, c = pts[i + 2]!;
    const u: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) > 1e-7) out.push(a, b, c);
  }
  return out;
}

function cabSkin(m: MeshBuilder, e: number): void {
  const n = ACROSS.length;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right half" : "left half", () => {
      const face: Vec3[] = [], corner: Vec3[] = [], wall: Vec3[] = [], field: Vec3[] = [];
      for (let r = 1; r < ROWS.length; r++) {
        const lo = ring(e, s, ROWS[r - 1]!), hi = ring(e, s, ROWS[r]!);
        for (let i = 1; i < lo.length; i++) {
          const q = bulge(lo[i - 1]!, lo[i]!, hi[i]!, hi[i - 1]!, [e, ROWS[r]! > EAVE ? 1 : 0.2, s]);
          // the black field ahead of the cab side window fills the flank between the screen's foot and the eave
          const dark = i === n + 2 && ROWS[r - 1]! >= SCREEN[0] - 1e-6 && ROWS[r]! <= EAVE + 1e-6;
          if (i < n) face.push(...q); else if (i <= n + 1) corner.push(...q); else if (dark) field.push(...q); else wall.push(...q);
        }
      }
      m.scope("face", () => m.facets("red", solid(face), [e, 0.6, 0]));
      m.scope("corner", () => m.facets("red", solid(corner), [e, 0.5, s]));
      m.scope("flank", () => m.facets("red", solid(wall), [e * 0.1, 0.5, s]));
      m.scope("window field", () => m.facets("field", field, [e * 0.1, 0, s]));
    });
}

// --- the skirt ------------------------------------------------------------------------------------

/** The corner plate's inner edge: from the lip down, round the buffer's casing, to the foot [|z|, y]. */
const NOTCH: ReadonlyArray<readonly [number, number]> = [[CREASE, SKIRT], [CREASE, 1.25], [1.1, 1.24], [1.15, 1.17], [1.15, 0.77]];

/** The corner's plane at |z| and height y, carried on below the red. */
function cornerX(z: number): number { return 9.215 - ((z - CREASE) * (9.215 - 8.68)) / (W - 0.05 - CREASE); }

function skirt(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const out: Vec3[] = [], foot: Vec3[] = [], inner: Vec3[] = [];
      const zi = s * (W - 0.1);
      const wall = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void => {
        for (const e of [-1, 1]) {
          const a: Vec3 = [e * x0, y0, s * z0], b: Vec3 = [e * x1, y1, s * z1];
          out.push(...quad(a, b, [b[0], SKIRT, b[2]], [a[0], SKIRT, a[2]]));
          foot.push(...quad(a, b, [b[0], y1, zi], [a[0], y0, zi]));
          inner.push(...quad([a[0], y0, zi], [b[0], y1, zi], [b[0], UNDER, zi], [a[0], UNDER, zi]));
        }
      };
      wall(0, FOOT, W, 7.72, FOOT, W);
      wall(7.72, FOOT, W, WINDOW_SEAM, 0.835, W);
      wall(WINDOW_SEAM, 0.835, W, 8.68, 0.77, W - 0.05);
      m.scope("side", () => m.facets("grey", out, [0, 0, s]));
      m.scope("foot", () => m.facets("underframe", foot, [0, -1, 0]));
      m.scope("inside", () => m.facets("underframe", inner, [0, 0, -s]));
      for (const e of [-1, 1])
        m.scope(e > 0 ? "front corner" : "rear corner", () => {
          const at = (z: number, y: number, d: number): Vec3 => [e * (cornerX(z) - d), y, s * z];
          const edge: Vec3[] = [], face: Vec3[] = [], back: Vec3[] = [];
          for (let i = 1; i < NOTCH.length; i++) {
            const p = NOTCH[i - 1]!, q = NOTCH[i]!;
            // a plate from the notch back to the crease, in rows
            if (p[1] - q[1] > 1e-6) {
              face.push(...quad(at(p[0], p[1], 0), at(q[0], q[1], 0), at(W - 0.05, q[1], 0), at(W - 0.05, p[1], 0)));
              back.push(...quad(at(p[0], p[1], 0.04), at(q[0], q[1], 0.04), at(W - 0.05, q[1], 0.04), at(W - 0.05, p[1], 0.04)));
            }
            edge.push(...quad(at(p[0], p[1], 0), at(q[0], q[1], 0), at(q[0], q[1], 0.04), at(p[0], p[1], 0.04)));
          }
          m.facets("grey", face, [e, 0, s]);
          m.facets("beam", back, [-e, 0, -s]);
          m.facets("grey", edge, [0, -0.3, -s]);
          m.facets("grey", quad(at(1.15, 0.77, 0), at(W - 0.05, 0.77, 0), at(W - 0.05, 0.77, 0.04), at(1.15, 0.77, 0.04)), [0, -1, 0]);
          // the plate's two holes
          const on: Place = (z, y, d) => [e * (cornerX(z) + d * 0.57), y, s * (z + d * 0.82)];
          surfaceDecal(m, "pocket", on, [e, 0, s], [ngon(8, 0.033, 0, 1.29, 1.17), ngon(8, 0.033, 0, 1.3, 0.87)], 0.004);
        });
    });
}

// --- the machine room and the roof -----------------------------------------------------------------

/** The fans' well in the front half of the crown: its span, half width and floor. */
export const WELL = { x: [0.1, 5.75], w: 0.74, y: 4.03 } as const;

function machineRoom(m: MeshBuilder): void {
  const grey = (y: number): boolean => y >= DECK - 1e-6;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const strip = (mat: string, x0: number, x1: number, a: readonly [number, number], b: readonly [number, number]): void =>
        m.facets(mat, quad([x0, a[1], s * a[0]], [x1, a[1], s * a[0]], [x1, b[1], s * b[0]], [x0, b[1], s * b[0]]), [0, 0.5, s]);
      m.scope("wall", () => strip("red", -SEAM, SEAM, [W, SKIRT], [W, EAVE]));
      m.scope("slope", () => {
        for (let i = 1; i < SLOPE.length; i++) if (SLOPE[i]![1] <= DECK + 1e-6) strip("red", -SEAM, SEAM, SLOPE[i - 1]!, SLOPE[i]!);
      });
      m.scope("crown", () => {
        for (let i = 1; i < SLOPE.length; i++) {
          if (!grey(SLOPE[i - 1]![1])) continue;
          const a = SLOPE[i - 1]!, b = SLOPE[i]!;
          strip("roof", STEP, WELL.x[0], a, b);
          strip("roof", WELL.x[1], SEAM, a, b);
          // beside the well only the outer fold stands, its edge turned down to the floor
          if (i === SLOPE.length - 1) continue;
          const c: readonly [number, number] = b[0] < WELL.w ? [WELL.w, lerpZ(WELL.w)] : b;
          if (a[0] > WELL.w) strip("roof", WELL.x[0], WELL.x[1], a, c);
        }
        const y = lerpZ(WELL.w);
        m.facets("roof", quad([WELL.x[0], WELL.y, s * WELL.w], [WELL.x[1], WELL.y, s * WELL.w], [WELL.x[1], y, s * WELL.w], [WELL.x[0], y, s * WELL.w]), [0, 0, -s]);
      });
    });
  m.scope("crown middle", () => {
    const top = HW[HW.length - 1]![1];
    for (const [a, b] of [[STEP, WELL.x[0]], [WELL.x[1], SEAM]] as const) m.facets("roof", quad([a, CROWN, -top], [b, CROWN, -top], [b, CROWN, top], [a, CROWN, top]), [0, 1, 0]);
    // the walls across: the well's two ends, the step down to the deck, the rear cab roof's edge over the deck
    const up = SLOPE.filter(([, y]) => y >= DECK - 1e-6);
    const wall = (x: number, n: number, foot: number, half: number): void => {
      const pts: Vec3[] = [];
      const q = up.filter(([z, y]) => z <= half + 1e-6 && y > foot + 1e-6);
      const line: Array<readonly [number, number]> = half < 0.89 ? [[half, foot], [half, lerpZ(half)], ...q] : [...up];
      const pairs = line.filter(([z], i) => i === 0 || z < line[i - 1]![0] + 1e-9);
      const poly: Vec3[] = [...pairs.map(([z, y]): Vec3 => [x, y, z]), ...[...pairs].reverse().map(([z, y]): Vec3 => [x, y, -z])];
      for (let i = 1; i + 1 < poly.length; i++) pts.push(poly[0]!, poly[i]!, poly[i + 1]!);
      m.facets("roof", solid(pts), [n, 0, 0]);
    };
    wall(WELL.x[0], 1, WELL.y, WELL.w);
    wall(WELL.x[1], -1, WELL.y, WELL.w);
    wall(STEP, -1, DECK, 0.9);
    wall(-SEAM, 1, DECK, 0.9);
  });
  m.scope("deck", () => m.facets("roof", quad([-SEAM, DECK, -0.9], [STEP, DECK, -0.9], [STEP, DECK, 0.9], [-SEAM, DECK, 0.9]), [0, 1, 0]));
  m.scope("well", () => m.facets("fanFloor", quad([WELL.x[0], WELL.y, -WELL.w], [WELL.x[1], WELL.y, -WELL.w], [WELL.x[1], WELL.y, WELL.w], [WELL.x[0], WELL.y, WELL.w]), [0, 1, 0]));
}
/** The crown's height at |z| = z. */
function lerpZ(z: number): number {
  for (let i = 1; i < SLOPE.length; i++) {
    const a = SLOPE[i - 1]!, b = SLOPE[i]!;
    if (z <= a[0] && z >= b[0] && a[0] !== b[0]) return a[1] + ((b[1] - a[1]) * (a[0] - z)) / (a[0] - b[0]);
  }
  return CROWN;
}

export function obb2016Shell(m: MeshBuilder): void {
  for (const e of [-1, 1]) m.scope(e > 0 ? "front cab" : "rear cab", () => cabSkin(m, e));
  m.scope("machine room", () => machineRoom(m));
  m.scope("skirt", () => skirt(m));
  m.scope("well over the bogies", () => {
    const x = 8.6, z = W - 0.1, y = UNDER;
    for (const e of [-1, 1]) m.facets("underframe", quad([e * x, 0.86, -z], [e * x, 0.86, z], [e * x, y, z], [e * x, y, -z]), [-e, 0, 0]);
    m.facets("underframe", quad([-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]), [0, -1, 0]);
  });
  m.scope("ends' recess", () => {
    for (const e of [-1, 1]) {
      // the red lip's underside, the dark wall the beam stands before, the floor behind it
      const v = (i: number, s: number): Vec3 => { const p = ring(e, s, SKIRT)[i]!; return [p[0], SKIRT, p[2]]; };
      for (const s of [-1, 1]) {
        const lip: Vec3[] = [];
        for (let i = 1; i < 6; i++) { const a = v(i - 1, s), b = v(i, s); lip.push(...quad(a, b, [e * 8.6, SKIRT, b[2]], [e * 8.6, SKIRT, a[2]])); }
        m.facets("beam", solid(lip), [0, -1, 0]);
      }
      m.facets("beam", quad([e * 8.95, 0.77, -1.17], [e * 8.95, 0.77, 1.17], [e * 8.95, SKIRT, 1.17], [e * 8.95, SKIRT, -1.17]), [e, 0, 0]);
    }
  });
}

// --- lettering ------------------------------------------------------------------------------------

/**
 * The OBB mark `h` high, its foot on v = 0, in reader space from u = 0: the O open at its upper right with the
 * slanting stroke of the umlaut in the gap, then two B, each with round bowls. Its width is OBB_RATIO of its height.
 */
export const OBB_RATIO = 2.94;
export function obbMark(h: number): Array<[number, number]> {
  const out: Array<[number, number]> = [], t = 0.19;
  const tri = (a: [number, number], b: [number, number], c: [number, number]): void => { out.push([a[0] * h, a[1] * h], [b[0] * h, b[1] * h], [c[0] * h, c[1] * h]); };
  const four = (a: [number, number], b: [number, number], c: [number, number], d: [number, number]): void => { tri(a, b, c); tri(a, c, d); };
  // an arc of a round stroke: centre, outer radii, from one angle to the other in degrees
  const arc = (u: number, v: number, ru: number, rv: number, a0: number, a1: number, n: number): void => {
    const at = (a: number, k: number): [number, number] => [u + (ru - k) * Math.cos((a * Math.PI) / 180), v + (rv - k) * Math.sin((a * Math.PI) / 180)];
    for (let i = 0; i < n; i++) { const p = a0 + ((a1 - a0) * i) / n, q = a0 + ((a1 - a0) * (i + 1)) / n; four(at(p, 0), at(q, 0), at(q, t), at(p, t)); }
  };
  arc(0.53, 0.5, 0.53, 0.51, 104, 413, 20);
  // the stroke, parallel to the gap's edges
  four([0.4, 0.62], [0.55, 0.62], [0.8, 1.01], [0.63, 1.01]);
  for (const u of [1.16, 2.1]) {
    four([u, 0], [u + 0.21, 0], [u + 0.21, 1], [u, 1]);
    for (const [v, r, w] of [[0.725, 0.275, 0.8], [0.29, 0.29, 0.84]] as const) {
      const c = u + w - r;
      for (const y of [v - r, v + r - t]) four([u + 0.21, y], [c, y], [c, y + t], [u + 0.21, y + t]);
      arc(c, v, r, r, -90, 90, 8);
    }
  }
  return out;
}

const DIGITS = { weight: 0.17, gap: 0.13 };
/** A word `h` high about (u, v) in reader space, squeezed or spread to `w` wide. */
function word(text: string, u: number, v: number, h: number, w: number): Array<[number, number]> {
  const w0 = wordWidth(text, h, { ...DIGITS, width: 0.5 }), w1 = wordWidth(text, h, { ...DIGITS, width: 1 });
  return letters(text, u - w / 2, v - h / 2, h, false, { ...DIGITS, width: 0.5 + (0.5 * (w - w0)) / (w1 - w0) });
}

// --- the face -------------------------------------------------------------------------------------

/** The lamps in their boxes: the headlight outboard of the tail lamp; the top headlight under the screen. */
export const HEADLIGHT = { z: 0.815, y: 1.625, r: 0.083 } as const;
export const TAIL_LAMP = { z: 0.61, y: 1.625, r: 0.078 } as const;
export const TOP_LAMP = { y: 2.4, r: 0.08 } as const;
/** The mark and the number on the face: height, centre. */
export const FACE_MARK = { y: 2.055, h: 0.238 } as const;

export function obb2016End(m: MeshBuilder, e: number, number: string): void {
  const at = faceOf(e), n: Vec3 = [e, 0, 0];
  const panel = (mat: string, q: Ring, d0: number, d1: number): void => surfacePanel(m, mat, at, n, q, d0, d1, COLS, FOLDS);
  m.scope("windscreen", () => {
    const k = SCREEN_W;
    m.scope("frame", () => panel("rubber", roundRect(-k, k, SCREEN[0], SCREEN[1], 0.03, 1), -0.01, 0.012));
    m.scope("glass", () => panel("glass", roundRect(-k + 0.032, k - 0.032, SCREEN[0] + 0.032, SCREEN[1] - 0.032, 0.03, 1), 0, 0.018));
  });
  m.scope("wiper", () => {
    // from beside the top headlight up to the reader's left
    const p = (u: number, y: number, d: number): Vec3 => at(e * u, y, d);
    boss(m, "rubber", "x", ngon(6, 0.03, 0, e * 0.39, 2.47), p(0.39, 2.47, -0.01)[0], p(0.39, 2.47, 0.06)[0]);
    m.rod("rubber", p(0.39, 2.47, 0.05), p(0.755, 2.77, 0.055), 0.013, 4);
    m.rod("rubber", p(0.43, 2.47, 0.05), p(0.72, 2.66, 0.055), 0.009, 4);
    m.rod("rubber", p(0.915, 3.17, 0.035), p(0.67, 2.62, 0.035), 0.019, 4);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right box" : "left box", () => {
        const [a, b] = side(s, 0.49, 0.995), [c, d] = side(s, 0.525, 0.935);
        // each bar of the outline in two, at the kink of the face
        const k = s * 0.68 * CREASE, t = 0.009;
        surfaceDecal(m, "groove", at, n, [[a, k], [k, b]].flatMap(([p, q]) => [rect(p!, 1.475, q!, 1.475 + t), rect(p!, 1.775 - t, q!, 1.775)]), 0.004);
        surfaceDecal(m, "groove", at, n, [a, b - t].map((u) => rect(u, 1.475 + t, u + t, 1.775 - t)), 0.004);
        m.scope("recess", () => panel("lampBox", roundRect(c, d, 1.515, 1.735, 0.015, 1), -0.005, 0.007));
        m.scope("headlight", () => {
          const { z, y, r } = HEADLIGHT;
          panel("chrome", ngon(12, r, 0, s * z, y), 0, 0.016);
          panel("lampHead", ngon(12, r - 0.014, 0, s * z, y), 0.008, 0.022);
          surfaceDecal(m, "chrome", at, n, [ngon(6, 0.024, 0, s * z, y)], 0.026);
        });
        m.scope("tail lamp", () => {
          const { z, y, r } = TAIL_LAMP;
          panel("lampRim", ngon(12, r, 0, s * z, y), 0, 0.016);
          panel("lampRed", ngon(12, r - 0.014, 0, s * z, y), 0.008, 0.022);
        });
      });
    m.scope("top box", () => {
      const t = 0.009, [a, b, c, d] = [-0.262, 0.262, 2.262, 2.545];
      surfaceDecal(m, "groove", at, n, [rect(a, c, 0, c + t), rect(0, c, b, c + t), rect(a, d - t, 0, d), rect(0, d - t, b, d), rect(a, c + t, a + t, d - t), rect(b - t, c + t, b, d - t)], 0.004);
      m.scope("recess", () => panel("lampBox", rect(-0.19, 2.3, 0.19, 2.5), -0.005, 0.007));
      m.scope("headlight", () => {
        panel("chrome", ngon(12, TOP_LAMP.r, Math.PI / 12, 0, TOP_LAMP.y), 0, 0.016);
        panel("lampHead", ngon(12, TOP_LAMP.r - 0.014, Math.PI / 12, 0, TOP_LAMP.y), 0.008, 0.022);
      });
    });
  });
  m.scope("grab rails", () => {
    const y = 2.335, d = 0.075;
    for (const s of [-1, 1]) {
      // the rail in two halves either side of the top headlight, each from a red block to the crease
      bentRod(m, "rail", [at(s * 0.33, y, d), at(s * 0.694, y, d), at(s * 0.975, y, d), at(s * 0.99, y, -0.01)], 0.015, 5);
      const [a, b] = side(s, 0.27, 0.365), x = at(s * 0.32, y, 0)[0];
      block(m, "railBlock", ...pair(e, e * x - 0.02, e * x + 0.105), y - 0.052, y + 0.05, a, b);
      // the tall rail on the corner, bent at the knee like the face
      const c = (v: number, k: number): Vec3 => {
        const p = ring(e, s, v), i = p[3]!, j = p[4]!, f = 0.95;
        return [i[0] + (j[0] - i[0]) * f + e * k * 0.57, v, i[2] + (j[2] - i[2]) * f + s * k * 0.82];
      };
      bentRod(m, "rail", [c(2.33, -0.01), c(2.335, 0.065), c(2.29, 0.085), c(KNEE, 0.085), c(1.49, 0.085), c(1.45, 0.065), c(1.445, -0.01)], 0.016, 5);
    }
  });
  m.scope("crease line", () => {
    // the joint at the screen's foot runs on round both corners to the side windows
    for (const s of [-1, 1]) {
      const y = SCREEN[0], t = 0.009, pts: Vec3[] = [];
      const lo = ring(e, s, y - t), hi = ring(e, s, y + t), o = (p: Vec3): Vec3 => [p[0] + e * 0.003, p[1], p[2] + s * 0.003];
      for (let i = 4; i < 6; i++) pts.push(...quad(o(lo[i - 1]!), o(lo[i]!), o(hi[i]!), o(hi[i - 1]!)));
      m.facets("seam", pts, [e, 0, s]);
    }
  });
  m.scope("emblem", () => m.facets("white", obbMark(FACE_MARK.h).map(([u, v]): Vec3 => at(-e * (u - (FACE_MARK.h * OBB_RATIO) / 2), FACE_MARK.y - FACE_MARK.h / 2 + v, 0.014)), n));
  m.scope("number", () => m.facets("white", word(number, 0, 1.575, 0.1, 0.6).map(([u, v]): Vec3 => at(-e * u, v, 0.008)), n));
  m.scope("step plates", () => {
    // grated treads under the red lip, over the buffers
    for (const s of [-1, 1]) { const [a, b] = side(s, 0.62, 1.015); block(m, "tread", ...pair(e, 9.1, 9.44), 1.325, 1.352, a, b); }
  });
}

// --- the sides ------------------------------------------------------------------------------------

/** The grilles' openings: [x0, x1], from the front; the left side has two more ahead of its rear cab. */
export const GRILLES: ReadonlyArray<readonly [number, number]> = [[5.11, 6.35], [3.68, 4.92]];
export const REAR_GRILLES: ReadonlyArray<readonly [number, number]> = [[-3.55, -2.28], [-4.96, -3.71]];
const GRILLE_Y = [1.5, 3.165] as const;
/** The cab door, its leaf, its rails; the cab side window. */
export const DOOR = { leaf: [6.69, 7.24], y: [1.54, 3.2], rails: [6.56, 7.29] } as const;
export const CAB_WINDOW = { x: [7.385, 8.03], y: [2.545, EAVE - 0.01] } as const;
/** The mark on each side: its middle (left, right), its foot and height; the running number likewise. */
export const SIDE_MARK = { x: [1.9, -3.93], y: 1.98, h: 0.697 } as const;
const SIDE_NUMBER = { x: [-4.4, 4.22], y: 1.125, h: 0.135, w: 0.93 } as const;

export function obb2016Side(m: MeshBuilder, s: number, number: string): void {
  const at = wallAt(s, W), n: Vec3 = [0, 0, s];
  const decal = (mat: string, qs: readonly Ring[], d: number): void => surfaceDecal(m, mat, at, n, qs, d);
  m.scope("seams", () => {
    const q: Ring[] = BAYS.map((x) => rect(x - 0.007, SKIRT + 0.03, x + 0.007, EAVE - 0.022));
    for (const e of [-1, 1]) {
      const [a, b] = pair(e, SEAM - 0.012, SEAM + 0.012);
      q.push(rect(a, SKIRT + 0.03, b, EAVE - 0.022));
      const [c, d] = pair(e, WINDOW_SEAM - 0.014, WINDOW_SEAM - 0.002);
      q.push(rect(c, SKIRT + 0.002, d, CAB_WINDOW.y[0] - 0.012));
    }
    // the shadow gap over the skirt between the cabs, the joint under the eave from window to window
    q.push(rect(-SEAM - 0.012, SKIRT - 0.004, SEAM + 0.012, SKIRT + 0.03), rect(-CAB_WINDOW.x[1], EAVE - 0.022, CAB_WINDOW.x[1], EAVE - 0.004));
    decal("seam", q, 0.003);
  });
  m.scope("grilles", () => {
    const all = s < 0 ? [...GRILLES, ...REAR_GRILLES] : [...GRILLES];
    for (const [i, g] of all.entries())
      m.scope(`grille ${i + 1}`, () => {
        const [a, b] = [g[0], g[1]], [y0, y1] = GRILLE_Y;
        decal("louvre", [rect(a, y0, b, y1)], 0.004);
        // upright slats in three fields, a stouter bar between the fields
        const slats: Ring[] = [], third = (b - a) / 3, k = 9;
        for (let f = 0; f < 3; f++)
          for (let j = 0; j < k; j++) { const u = a + f * third + 0.03 + ((third - 0.06) * (j + 0.5)) / k; slats.push(rect(u - 0.0125, y0, u + 0.0125, y1)); }
        for (const f of [1, 2]) slats.push(rect(a + f * third - 0.014, y0, a + f * third + 0.014, y1));
        decal("slat", slats, 0.01);
        surfacePanel(m, "red", at, n, rect(a - 0.045, y1, b + 0.045, y1 + 0.03), -0.005, 0.014);
        surfacePanel(m, "red", at, n, rect(a - 0.045, y0 - 0.03, b + 0.045, y0), -0.005, 0.014);
        for (const u of [a - 0.045, b]) surfacePanel(m, "red", at, n, rect(u, y0, u + 0.045, y1), -0.005, 0.014);
      });
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front cab" : "rear cab", () => cabSide(m, s, e, at, n));
  m.scope("emblem", () => {
    const { h, y } = SIDE_MARK, x = s < 0 ? SIDE_MARK.x[0] : SIDE_MARK.x[1];
    m.facets("white", obbMark(h).map(([u, v]): Vec3 => at(x + s * (u - (h * OBB_RATIO) / 2), y + v, 0.007)), n);
  });
  m.scope("lettering", () => skirtLettering(m, s, at, n, number));
}

function cabSide(m: MeshBuilder, s: number, e: number, at: Place, n: Vec3): void {
  const ex = (a: number, b: number): [number, number] => pair(e, a, b);
  const rx = (a: number, b: number, y0: number, y1: number, r: number, k: number): Ring => { const [u, v] = ex(a, b); return roundRect(u, v, y0, y1, r, k); };
  m.scope("window", () => {
    const { x: [a, b], y: [y0, y1] } = CAB_WINDOW;
    m.scope("surround", () => surfacePanel(m, "field", at, n, rx(a, b - 0.004, y0, y1 - 0.016, 0.07, 2), -0.004, 0.006));
    m.scope("frame", () => surfacePanel(m, "rubber", at, n, rx(a + 0.03, b - 0.09, y0 + 0.03, y1 - 0.045, 0.1, 3), 0, 0.013));
    m.scope("glass", () => surfacePanel(m, "glass", at, n, rx(a + 0.065, b - 0.125, y0 + 0.065, y1 - 0.08, 0.075, 3), 0.005, 0.018));
  });
  m.scope("mirror", () => {
    // the folding mirror's plate, hinged at the window's front edge and standing out over the pane
    const p = (x: number, y: number, d: number): Vec3 => [e * x, y, s * (W + d)];
    const q: Vec3[] = [p(8.05, 2.67, 0.025), p(7.72, 2.67, 0.085), p(7.72, 3.1, 0.085), p(7.76, 3.16, 0.078), p(8.05, 3.16, 0.025)];
    const front: Vec3[] = [], back: Vec3[] = [], rim: Vec3[] = [], i = (v: Vec3): Vec3 => [v[0], v[1], v[2] - s * 0.022];
    for (let k = 1; k + 1 < q.length; k++) { front.push(q[0]!, q[k]!, q[k + 1]!); back.push(i(q[0]!), i(q[k]!), i(q[k + 1]!)); }
    m.facets("mirror", front, n);
    m.facets("mirror", back, [0, 0, -s]);
    for (let k = 0; k < q.length; k++) {
      const a = q[k]!, b = q[(k + 1) % q.length]!, mid: Vec3 = [(a[0] + b[0]) / 2 - e * 7.89, (a[1] + b[1]) / 2 - 2.91, 0];
      rim.length = 0;
      rim.push(...quad(a, b, i(b), i(a)));
      m.facets("mirror", rim, mid);
    }
    for (const y of [2.72, 3.1]) block(m, "rubber", ...ex(8.0, 8.06), y - 0.015, y + 0.015, ...side(s, W - 0.01, W + 0.02));
  });
  m.scope("door", () => {
    const [a, b] = ex(DOOR.leaf[0], DOOR.leaf[1]), [y0, y1] = DOOR.y, t = 0.008;
    surfaceDecal(m, "groove", at, n, [rect(a, y0, b, y0 + t), rect(a, y1 - t, b, y1), rect(a, y0 + t, a + t, y1 - t), rect(b - t, y0 + t, b, y1 - t)], 0.003);
    // the lever and the lock by the front rail, the pull over them
    const h = e * 7.17;
    boss(m, "rail", "z", ngon(6, 0.03, 0, h, 1.83), s * W, s * (W + 0.03));
    boss(m, "rail", "z", ngon(6, 0.024, 0, h, 1.72), s * W, s * (W + 0.02));
    block(m, "rail", ...ex(6.99, 7.17), 1.82, 1.845, ...side(s, W + 0.03, W + 0.05));
    block(m, "rail", ...ex(7.15, 7.19), 2.3, 2.52, ...side(s, W - 0.005, W + 0.025));
  });
  m.scope("handrails", () => {
    for (const x of DOOR.rails) {
      const p = (k: number, y: number, d: number): Vec3 => [e * (x + k), y, s * (W + d)];
      bentRod(m, "rail", [p(0.03, 2.84, 0), p(0.03, 2.83, 0.035), p(0.03, 2.76, 0.055), p(0, 2.7, 0.07), p(0, 1.2, 0.07), p(0, 1.15, 0.05), p(0, 1.14, 0)], 0.015, 5);
    }
  });
}

/** What is painted on and let into the skirt, in reader space: u to the reader's right. */
function skirtLettering(m: MeshBuilder, s: number, at: Place, n: Vec3, number: string): void {
  const on: Place = (u, v, d) => at(s * u, v, d);
  const ink = (mat: string, qs: readonly Ring[], d = 0.004): void => surfaceDecal(m, mat, on, n, qs, d);
  const type = (mat: string, pts: Array<[number, number]>, d = 0.004): void => m.facets(mat, pts.map(([u, v]) => on(u, v, d)), n);
  // the sockets and holes in the skirt
  const holes: Ring[] = [];
  for (const e of [-1, 1]) {
    holes.push(ngon(8, 0.05, Math.PI / 8, e * 5.55, 1.13), roundRect(e * 7.78 - 0.045, e * 7.78 + 0.045, 1.09, 1.27, 0.045, 2));
    ink("socketRim", [ngon(8, 0.068, Math.PI / 8, e * 5.55, 1.13)], 0.003);
  }
  holes.push(roundRect(s * 1.46 - 0.045, s * 1.46 + 0.045, 1.08, 1.28, 0.045, 2));
  ink("pocket", holes, 0.006);
  ink("grate", [-1, 1].map((e) => rect(e * 7.78 - 0.03, 1.11, e * 7.78 + 0.03, 1.17)), 0.009);
  // at the reader's left, behind the door: the weight's table, the small mark, the lengths, the name plate
  const k = -SEAM;
  const bars: Ring[] = [];
  for (let i = 0; i < 4; i++) { const y = 1.165 - i * 0.056; bars.push(rect(k + 0.07, y, k + (i === 3 ? 0.2 : 0.105), y + 0.027), rect(k + 0.23, y, k + 0.31, y + 0.027)); if (i < 3) bars.push(rect(k + 0.33, y, k + 0.44, y + 0.027)); }
  bars.push(rect(k + 0.97, 1.177, k + 1.14, 1.197));
  for (const [u, y] of [[k + 0.82, 1.3], [k + 1.825, 0.945]] as const) bars.push([[u, y], [u + 0.035, y + 0.035], [u - 0.035, y + 0.035]]);
  bars.push(rect(k + 0.55, 0.955, k + 0.6, 1.0), rect(7.05, 0.93, 7.1, 1.02), rect(7.88, 1.14, 7.92, 1.24), rect(-7.1, 0.93, -7.05, 1.02), rect(-7.92, 1.14, -7.88, 1.24), rect(3.12, 1.03, 3.14, 1.12));
  ink("white", bars);
  type("white", word("Dienstgew", k + 0.18, 1.285, 0.055, 0.31));
  type("white", word("80t", k + 0.415, 1.285, 0.055, 0.1));
  type("white", obbMark(0.08).map(([u, v]): [number, number] => [u + k + 0.96, v + 1.235]));
  type("white", [...word("19.28 m", k + 1.86, 1.245, 0.055, 0.25), ...word("10.36 m", k + 1.86, 1.17, 0.055, 0.25)]);
  ink("red", [rect(k + 2.83, 1.14, k + 3.31, 1.285)]);
  type("white", word("HERCULES", k + 3.07, 1.212, 0.045, 0.36), 0.008);
  ink("yellow", [[[k + 2.07, 0.99], [k + 2.12, 0.945], [k + 2.17, 0.99], [k + 2.12, 1.035]], ngon(8, 0.045, Math.PI / 8, k + 2.67, 0.985), rect(k + 2.75, 0.94, k + 2.84, 1.03)]);
  ink("grey", [[[k + 2.09, 0.99], [k + 2.12, 0.963], [k + 2.15, 0.99], [k + 2.12, 1.017]], ngon(8, 0.034, Math.PI / 8, k + 2.67, 0.985), rect(k + 2.762, 0.952, k + 2.828, 1.018)], 0.008);
  type("white", word("SW4-GPR-E", k + 2.4, 0.985, 0.04, 0.4));
  // at the reader's right: the number, the framed data beside it
  const nu = s < 0 ? -SIDE_NUMBER.x[0] : SIDE_NUMBER.x[1];
  type("white", word(number, nu, SIDE_NUMBER.y, SIDE_NUMBER.h, SIDE_NUMBER.w));
  const f = nu - 1.35;
  ink("white", [rect(f - 0.3, 1.085, f + 0.3, 1.095), rect(f - 0.3, 1.175, f + 0.3, 1.185), rect(f - 0.3, 1.095, f - 0.29, 1.175), rect(f + 0.29, 1.095, f + 0.3, 1.175), rect(f - 0.25, 1.125, f - 0.12, 1.145)]);
  // the cab's number ahead of its door: 1 at the front, 2 at the rear
  for (const e of [-1, 1]) type("white", word(e > 0 ? "1" : "2", s * e * 7.5, 1.0, 0.085, 0.05));
}

/** The joints of the roof: across it at both cabs and at the step, along the slope's fold. */
export function obb2016RoofSeams(m: MeshBuilder): void {
  const T = 0.009;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      for (const [x, lo] of [[SEAM, EAVE], [-SEAM, EAVE], [STEP, 3.52]] as const) {
        const pts: Vec3[] = [];
        for (let i = 1; i < SLOPE.length; i++) {
          const a = SLOPE[i - 1]!, b = SLOPE[i]!;
          if (a[1] < lo - 1e-6 || b[1] > DECK + 1e-6) continue;
          const l = Math.hypot(a[0] - b[0], b[1] - a[1]), dy = ((a[0] - b[0]) / l) * 0.004, dz = ((b[1] - a[1]) / l) * 0.004;
          pts.push(...quad([x - T, a[1] + dy, s * (a[0] + dz)], [x + T, a[1] + dy, s * (a[0] + dz)], [x + T, b[1] + dy, s * (b[0] + dz)], [x - T, b[1] + dy, s * (b[0] + dz)]));
        }
        m.facets("seam", pts, [0, 0.5, s]);
      }
      // the fold's line stands on the flatter field over it
      const a = SLOPE[2]!, b = SLOPE[3]!, l = Math.hypot(a[0] - b[0], b[1] - a[1]);
      const p = (x: number, t: number): Vec3 => [x, a[1] + ((b[1] - a[1]) * t) / l + ((a[0] - b[0]) / l) * 0.003, s * (a[0] - ((a[0] - b[0]) * t) / l + ((b[1] - a[1]) / l) * 0.003)];
      m.facets("seam", quad(p(-SEAM + 0.01, 0.002), p(SEAM - 0.01, 0.002), p(SEAM - 0.01, 0.018), p(-SEAM + 0.01, 0.018)), [0, 0.5, s]);
      m.scope("vents", () => {
        // five openings in the slope over the rear half
        const at = (x: number, t: number, d: number): Vec3 => [x, a[1] + (b[1] - a[1]) * t + ((a[0] - b[0]) / l) * d, s * (a[0] + (b[0] - a[0]) * t + ((b[1] - a[1]) / l) * d)];
        for (const [x0, x1] of VENTS) surfaceDecal(m, "pocket", at, [0, 0.5, s], [roundRect(x0, x1, 0.74, 0.97, 0.02, 1)], 0.005);
      });
    });
}
/** The openings in the roof's slope, front to rear. */
export const VENTS: ReadonlyArray<readonly [number, number]> = [[-1.23, -0.57], [-2.06, -1.4], [-2.9, -2.24], [-3.73, -3.07], [-4.56, -3.9]];

/** The footwells let into the skirt under the doors: a dark pocket and the tread in it. */
export function obb2016Footwells(m: MeshBuilder): void {
  for (const s of [-1, 1]) for (const e of [-1, 1])
    m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
      const at = wallAt(s, W), n: Vec3 = [0, 0, s], [a, b] = pair(e, 6.72, 7.2);
      surfaceDecal(m, "pocket", at, n, [roundRect(a, b, 1.09, 1.28, 0.07, 2)], 0.004);
      surfaceDecal(m, "grate", at, n, [rect(a + 0.09, 1.1, b - 0.09, 1.2)], 0.008);
      sweepZ(m, "tread", rect(a + 0.05, 1.085, b - 0.05, 1.103), side(s, W - 0.01, W + 0.03));
    });
}
