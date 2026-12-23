// The Skoda 57E3 / 79E body of the CD 123 and 130 (cd130.ts), measured on photographs with fitted
// cameras (assets/cd-130/PHOTOS.md: 123 007, 008, 026 and 130 036): the bowed cab with its lamp
// moulding, the headlamp's hood on the roof dome, the doors, the machine room's windows and the roof.
//
// Measured, metres over the rail, x behind the end's foremost point: the body 0.945 to the gutter at
// 3.42, 2.94 wide; the end upright to 2.4, 0.17 m back at the gutter; its corners start 0.75 m off the
// centre and are 0.8 m deep; the roof dome closes 1.25 m behind the end, where the sheets have a seam.
// Lamps at 0.545 and 0.826 m, 1.915 up; plate 2.12 to 2.31; screens' frames 0.06 to 1.24 m across, 2.57
// to 3.37 up; the headlamp 0.25 m round at 3.82, the horns at +-0.3 m, 3.6 up. Door rails at 6.05 and
// 6.88 m from the middle, the door's sill at 1.65, the steps cut into the side below it.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseQuery, Pt } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { drawFaceOn } from "./busFace.ts";
import { rect, roundRect, surfaceDecal, surfacePanel, lerpTable } from "./czElectricKit.ts";
import { emblem } from "./cd163.ts";
import { faceAt, numberText, wallAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";

/** Bands of paint by height: [y0, y1, material]. */
export type Band130 = readonly [number, number, string];

export interface Cd130Paint {
  /** From the body's foot to the gutter, on the sides and round the ends. */
  bands: readonly Band130[];
  /** A band on the ends alone, back to the cab door: the 130's yellow one. */
  noseBand?: Band130;
  /** The windscreens' frames and the ventilation strips beside them. */
  frame: string;
  strip: string;
  /** The lamp moulding: the paint it stands on. */
  pod: string;
  /** The door rails, and the paint of their ends. */
  rail: string;
  railEnd: string;
  /** The two sockets between the lamps: painted as the body or red and blue. */
  sockets: readonly [string, string];
  /** CD's emblem on the sides. */
  emblem: boolean;
  /** The side plate's middle height. */
  plateY: number;
  number: string;
  /** A 130 (four windows, the grilles on the roof) or a 123 (three windows and a hatch, the plank deck). */
  is130: boolean;
}

export const BODY = 15.97 / 2;
export const JOIN = 1.25;
export const FOOT = 0.945, GUTTER = 3.42, CROWN = 4.11;
const W = 1.47;
/** Half the body's width by height: upright to the gutter, then the rounded roof. */
export const HALF: Pt[] = [[FOOT, W], [GUTTER, W], [3.5, 1.45], [3.62, 1.38], [3.77, 1.2], [3.92, 0.9], [4.04, 0.5], [CROWN, 0.15]];
/** The end's centre line behind its foremost point. */
export const PROFILE: Pt[] = [[FOOT, 0], [2.4, 0], [GUTTER, 0.17], [3.5, 0.19], [3.62, 0.25], [3.77, 0.42], [3.92, 0.68], [4.04, 0.98], [CROWN, JOIN]];
const CORNER = 0.72, DEPTH = 0.8, BOW = 0.11;
/** The roof's height at a distance from the centre line. */
export const roofAt = (z: number): number => {
  const t = HALF.slice(1).map(([y, w]) => [w, y] as const).reverse();
  return Math.abs(z) <= t[0]![0] ? CROWN : lerpTable(t, Math.abs(z));
};

const c = (color: string, roughness = 0.5): MaterialSpec => ({ color, metallic: 0.1, roughness });
/** What the liveries share; `<paint>Seam` is a darker shade of a paint for its joints. */
export const CD130_PALETTE: Record<string, MaterialSpec> = {
  black: c("#1c1d1f", 0.7), frameSilver: c("#c9ccd0", 0.4), gasket: c("#26282a", 0.8), lampRim: c("#b9b7ae", 0.4), hoodRim: c("#55585a", 0.6),
  hornMesh: c("#33363a", 0.8), slot: c("#17181a", 0.9), channel: c("#2f3331", 0.7), roofJoint: c("#565a58", 0.8), roofEdge: c("#4c504f", 0.8),
  deck: c("#4a4d4e", 0.85), beam: c("#2b2d30", 0.8), grilleFrame: c("#8b8f8c", 0.65), grilleDark: c("#1b1d20", 0.85), grilleSlat: c("#3c4044", 0.7),
  socketRed: c("#b52a2a"), socketBlue: c("#2a62b4"),
  roof: c("#96938a", 0.75), bufferBlack: c("#27292b", 0.7), bogieLight: c("#6b6a64", 0.8), leaf: c("#4d4a45", 0.85), stepYellow: c("#d3aa2c", 0.6),
};

/** A short round thing on a side (axis z) or an end (axis x): its wall and its outer face, the back against what carries it. */
export function boss(m: MeshBuilder, mat: string, axis: "x" | "z", ring: Ring, a: number, b: number): void {
  m.sweep(mat, axis, ring, a, ring, b, false);
  const k = Math.sign(b - a);
  const at = ([u, v]: [number, number]): Vec3 => (axis === "x" ? [b, v, u] : [u, v, b]);
  m.facets(mat, ring.slice(2).flatMap((q, i) => [at(ring[0]!), at(ring[i + 1]!), at(q)]), axis === "x" ? [k, 0, 0] : [0, 0, k]);
}

// --- the ends --------------------------------------------------------------------------------

/** One end's painted surface; `lat` runs to the viewer's right. */
function face(p: Cd130Paint): SeriesCabFace {
  const both = (a: number, b: number, y0: number, y1: number, r: number, mat: string) =>
    [-1, 1].map((s) => ({ lat: side(s, a, b), y: [y0, y1] as const, r, mat }));
  const nb = p.noseBand;
  return {
    dJoin: JOIN, dSide: 1.1, profile: PROFILE, roofFrom: GUTTER,
    corner: [[FOOT, CORNER], [CROWN, CORNER]], cornerDepth: [[FOOT, DEPTH], [CROWN, DEPTH]], bulge: BOW,
    rows: [FOOT, 2.4, GUTTER], cols: [2, 4, 1, 1], tolerance: 0.04,
    // a white frame on cream needs the thin dark line round it that the darker paints do without
    masks: [
      ...(p.is130 ? both(0.05, 1.243, 2.565, 3.38, 0.1, "gasket") : []),
      ...both(0.062, 1.231, 2.577, 3.368, 0.09, p.frame),
    ],
    panes: both(0.158, 1.128, 2.665, 3.285, 0.04, "glass"),
    layers: nb ? [{ mat: nb[2], name: "nose band", where: { y: [nb[0], nb[1]] as const }, inside: (q: NoseQuery) => q.y >= nb[0] && q.y <= nb[1] && q.d <= 1.0 }] : [],
  };
}

type P3 = Vec3;
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** A four-cornered facet turned to face away from `inner`. */
function quadOut(m: MeshBuilder, mat: string, a: P3, b: P3, cc: P3, d: P3, inner: P3): void {
  const n = cross(sub(cc, a), sub(d, b));
  const o = sub(a, inner);
  const k = n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? -1 : 1;
  m.facets(mat, [a, b, cc, a, cc, d], [n[0] * k, n[1] * k, n[2] * k]);
}

/** The lamp moulding's outline, right half from the top middle round to the bottom: where it leaves the skin, and its flat front. */
const POD: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 2.1, 0, 2.03], [0.3, 2.1, 0.3, 2.03], [0.55, 2.13, 0.55, 2.045], [0.82, 2.15, 0.8, 2.045], [1.02, 2.125, 0.91, 2.025], [1.17, 2.05, 0.968, 1.975],
  [1.235, 1.92, 0.985, 1.915], [1.17, 1.785, 0.968, 1.855], [1.02, 1.7, 0.91, 1.805], [0.82, 1.675, 0.8, 1.785], [0.55, 1.695, 0.55, 1.785], [0.3, 1.73, 0.3, 1.795], [0, 1.73, 0, 1.795],
];
/** How far behind the end's foremost point the moulding's front lies (it stands ahead of it in the middle). */
const podFront = (z: number): number => -0.06 + 0.05 * (z / 0.98) * (z / 0.98);

function lampMoulding(m: MeshBuilder, n: CabNose, e: number, p: Cd130Paint): void {
  const at = (z: number, y: number, d: number): P3 => [e * (BODY - d), y, z];
  const inner: P3 = [e * (BODY - 0.8), 1.915, 0];
  const skin = (z: number, y: number): number => n.at(n.uAt(z, y), y).d;
  m.scope("moulding", () => {
    for (const s of [-1, 1]) {
      const rings = POD.map(([zo, yo, zi, yi]) => {
        const d0 = skin(zo, yo) + 0.012, d1 = podFront(zi);
        const mix = (t: number, u: number): P3 => at(s * (zo + (zi - zo) * t), yo + (yi - yo) * t, d0 + (d1 - d0) * u);
        return [mix(0, 0), mix(0.45, 0.62), mix(0.8, 0.93), mix(1, 1)];
      });
      for (let i = 0; i + 1 < rings.length; i++)
        for (let k = 0; k < 3; k++) quadOut(m, p.pod, rings[i]![k]!, rings[i + 1]![k]!, rings[i + 1]![k + 1]!, rings[i]![k + 1]!, inner);
      // the front, between the outline's upper and lower points
      const last = rings.length - 1;
      for (let i = 0; i < last / 2; i++) quadOut(m, p.pod, rings[i]![3]!, rings[i + 1]![3]!, rings[last - i - 1]![3]!, rings[last - i]![3]!, inner);
    }
  });
  const disc = (mat: string, z: number, r: number, a: number, b: number) => boss(m, mat, "x", ngon(12, r, 0, z, 1.915), e * (BODY - a), e * (BODY - b));
  m.scope("lamps", () => {
    for (const [i, z] of [0.826, 0.545, -0.545, -0.826].entries())
      m.scope(`lamp ${i + 1}`, () => {
        const d = podFront(z);
        disc("lampRim", z, 0.115, d + 0.02, d - 0.035);
        surfaceDecal(m, "lampHead", faceAt(e, BODY - d + 0.035), [e, 0, 0], [ngon(12, 0.093, 0, z, 1.915)], 0.004);
      });
  });
  m.scope("sockets", () => {
    for (const [i, z] of [-0.205, 0.205].entries()) {
      const d = podFront(z), mat = p.sockets[(e > 0 ? 1 - i : i) as 0 | 1];
      surfaceDecal(m, "gasket", faceAt(e, BODY - d), [e, 0, 0], [roundRect(z - 0.165, z + 0.165, 1.838, 1.982, 0.06, 1)], 0.006);
      const q = roundRect(z - 0.15, z + 0.15, 1.855, 1.965, 0.05, 1);
      boss(m, mat, "x", q, e * (BODY - d - 0.01), e * (BODY - d + 0.055));
      boss(m, mat, "x", rect(z - 0.14, 1.968, z + 0.14, 1.995), e * (BODY - d - 0.01), e * (BODY - d + 0.03));
      surfaceDecal(m, "lampRed", faceAt(e, BODY - d + 0.055), [e, 0, 0], [ngon(6, 0.03, 0, z, 1.905)], 0.004);
    }
  });
}

/** The headlamp's hood: a bell-shaped section run back level into the dome, the horns on its lower wings. */
function headlampHood(m: MeshBuilder, e: number): void {
  const Y = 3.82, R = 0.265;
  const half: Pt[] = [];
  for (let i = 0; i <= 7; i++) { const a = Math.PI / 2 - (i / 7) * 1.75; half.push([R * Math.cos(a), Y + R * Math.sin(a)]); }
  const bell = (w: number, lift: number): Ring => {
    const h: Pt[] = [...half.map(([z, y]): Pt => [z, y + lift]), [0.33 * w, 3.7], [0.385 * w, 3.62], [0.405 * w, 3.5], [0.405 * w, 3.44]];
    return [...h.map(([z, y]): [number, number] => [z, y]), ...[...h].reverse().filter(([z]) => z > 1e-6).map(([z, y]): [number, number] => [-z, y])];
  };
  const x = (d: number) => e * (BODY - d);
  m.scope("housing", () => {
    // the face leans back a little with the end; the section widens as it sinks into the dome
    m.sweep("roof", "x", bell(1, 0), x(0.175), bell(1.25, 0.005), x(0.5));
    m.sweep("roof", "x", bell(1.25, 0.005), x(0.5), bell(1.7, 0.01), x(1.3), false);
    boss(m, "hoodRim", "x", ngon(18, 0.255, 0, 0, Y), x(0.18), x(0.135));
  });
  m.scope("lens", () => {
    surfaceDecal(m, "gasket", faceAt(e, BODY - 0.135), [e, 0, 0], [ngon(18, 0.215, 0, 0, Y)], 0.004);
    surfaceDecal(m, "lampHead", faceAt(e, BODY - 0.135), [e, 0, 0], [ngon(18, 0.19, 0, 0, Y)], 0.008);
  });
  m.scope("horns", () => {
    for (const z of [-0.3, 0.3]) {
      boss(m, "roofJoint", "x", ngon(10, 0.098, 0, z, 3.59), x(0.2), x(0.145));
      surfaceDecal(m, "hornMesh", faceAt(e, BODY - 0.145), [e, 0, 0], [ngon(10, 0.08, 0, z, 3.59)], 0.004);
    }
  });
}

function endFittings(m: MeshBuilder, n: CabNose, p: Cd130Paint): void {
  const e = n.s.e;
  const off = (z: number, y: number, d: number): P3 => {
    const f = n.frameAt(-e * z, y);
    return [f.p[0] + f.n[0] * d, f.p[1], f.p[2] + f.n[2] * d];
  };
  lampMoulding(m, n, e, p);
  m.scope("headlight", () => headlampHood(m, e));
  m.scope("number plate", () => {
    const at = faceAt(e, BODY), nn: Vec3 = [e, 0, 0];
    surfacePanel(m, "white", at, nn, rect(-0.46, 2.115, 0.46, 2.315), -0.08, 0.028);
    surfacePanel(m, "plate", at, nn, rect(-0.445, 2.13, 0.445, 2.3), 0, 0.034);
    // seen from ahead, +z is on the left: the number reads toward -z at the front
    numberText(m, "white", at, nn, p.number, 0, 2.215, 0.125, 0.038, e > 0);
  });
  m.scope("handrail", () => {
    // across the whole end under the screens
    const zs = [-1.22, -0.8, -0.3, 0.3, 0.8, 1.22];
    for (let i = 1; i < zs.length; i++) m.rod(p.rail, off(zs[i - 1]!, 2.385, 0.055), off(zs[i]!, 2.385, 0.055), 0.015, 5, false);
    for (const z of [-1.2, 0, 1.2]) m.rod(p.railEnd, off(z, 2.385, -0.02), off(z, 2.385, 0.06), 0.014, 4, false);
  });
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      // hung from the head of each pane; at rest a 123's lie to the viewer's left, a 130's to the right
      const w = p.is130 ? -e : e, z = -e * (s * 0.64) - w * 0.1, z2 = z + w * 0.3;
      m.rod("black", off(z, 3.345, 0.02), off(z2, 2.9, 0.035), 0.011, 4, false);
      m.rod("black", off(z + w * 0.13, 3.12, 0.03), off(z + w * 0.36, 2.78, 0.03), 0.013, 4, false);
    }
  });
  m.scope("strips", () => {
    // ventilation strips round the corners, beside the screens
    for (const s of [-1, 1]) for (const [mat, w, d] of [["gasket", 0.052, 0.004], [p.strip, 0.044, 0.008]] as const) {
      const [a, b, lo, hi] = [s * 1.314 - w, s * 1.314 + w, 2.93 - 0.36 - w, 2.93 + 0.36 + w], k = w * 0.8, q: Pt[] = [];
      const rows: Pt[] = [[lo, k], [lo + k, 0], [2.93, 0], [hi - k, 0], [hi, k]];
      for (let i = 1; i < rows.length; i++) { const [[y0, t0], [y1, t1]] = [rows[i - 1]!, rows[i]!]; q.push([a + t0, y0], [b - t0, y0], [b - t1, y1], [a + t0, y0], [b - t1, y1], [a + t1, y1]); }
      n.decal(mat, q, d);
    }
  });
  m.scope("strip slots", () => {
    for (const lat of [-1.314, 1.314])
      for (const y of [2.7, 3.12]) {
        const q: Pt[] = [];
        for (let i = 0; i < 4; i++) { const [a, b, h] = [lat - 0.025, lat + 0.025, y + i * 0.026]; q.push([a, h], [b, h], [b, h + 0.012], [a, h], [b, h + 0.012], [a, h + 0.012]); }
        n.decal("slot", q, 0.011);
      }
  });
  // the rain gutter round the dome's foot
  m.scope("gutter", () => gutterOn(m, n));
}

function gutterOn(m: MeshBuilder, n: CabNose): void {
  const us = [-4, -3, -2, -1.75, -1.5, -1.25, -1, -0.5, 0, 0.5, 1, 1.25, 1.5, 1.75, 2, 3, 4];
  const inner: P3 = [n.s.e * (BODY - 1.4), GUTTER, 0];
  const pt = (u: number, y: number, d: number): P3 => {
    const q = n.at(u, GUTTER), f = n.normal(Math.max(-2.5, Math.min(2.5, u)), 3.2), k = Math.hypot(f[0], f[2]);
    return [q.p[0] + (f[0] / k) * d, y, q.p[2] + (f[2] / k) * d];
  };
  const [lo, hi, out] = [GUTTER - 0.012, GUTTER + 0.03, 0.03];
  for (let i = 1; i < us.length; i++) {
    const [a, b] = [us[i - 1]!, us[i]!];
    quadOut(m, "roofEdge", pt(a, lo, out), pt(b, lo, out), pt(b, hi, out), pt(a, hi, out), inner);
    m.facets("roofEdge", [pt(a, hi, -0.03), pt(b, hi, -0.03), pt(b, hi, out), pt(a, hi, -0.03), pt(b, hi, out), pt(a, hi, out)], [0, 1, 0]);
    m.facets("roofEdge", [pt(a, lo, -0.03), pt(b, lo, -0.03), pt(b, lo, out), pt(a, lo, -0.03), pt(b, lo, out), pt(a, lo, out)], [0, -1, 0]);
  }
}

// --- the sides -------------------------------------------------------------------------------

const X = BODY - JOIN;
/** The body between the ends: walls by their paint, and the roof. */
function middle(m: MeshBuilder, p: Cd130Paint): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "side right" : "side left", () => {
      for (const [i, [y0, y1, mat]] of p.bands.entries())
        m.scope(`band ${i}`, () => m.facets(mat, [[-X, y0, s * W], [X, y0, s * W], [X, y1, s * W], [-X, y0, s * W], [X, y1, s * W], [-X, y1, s * W]], [0, 0, s]));
      m.scope("roof", () => {
        for (let i = 1; i + 1 < HALF.length; i++) {
          const [ya, wa] = HALF[i]!, [yb, wb] = HALF[i + 1]!;
          m.facets("roof", [[-X, ya, s * wa], [X, ya, s * wa], [X, yb, s * wb], [-X, ya, s * wa], [X, yb, s * wb], [-X, yb, s * wb]], [0, 1, s]);
        }
      });
      m.scope("gutter", () => block(m, "roofEdge", -X, X, GUTTER - 0.012, GUTTER + 0.03, ...side(s, W - 0.02, W + 0.03)));
    });
  const t = HALF[HALF.length - 1]![1];
  m.scope("roof", () => m.facets("roof", [[-X, CROWN, -t], [X, CROWN, -t], [X, CROWN, t], [-X, CROWN, -t], [X, CROWN, t], [-X, CROWN, t]], [0, 1, 0]));
  m.scope("floor", () => m.facets("underframe", [[-X, FOOT, -W], [X, FOOT, -W], [X, FOOT, W], [-X, FOOT, -W], [X, FOOT, W], [-X, FOOT, W]], [0, -1, 0]));
  // the sheets' joint over the cab doors
  m.scope("roof joints", () => {
    for (const x of [-X, X]) for (const s of [-1, 1]) for (let i = 1; i + 1 < HALF.length; i++) {
      const [ya, wa] = HALF[i]!, [yb, wb] = HALF[i + 1]!, l = Math.hypot(yb - ya, wb - wa), [ny, nz] = [((wa - wb) / l) * 0.003, ((yb - ya) / l) * 0.003];
      const a = (xx: number): P3 => [xx, ya + ny, s * (wa + nz)], b = (xx: number): P3 => [xx, yb + ny, s * (wb + nz)];
      m.facets("roofJoint", [a(x - 0.02), a(x + 0.02), b(x + 0.02), a(x - 0.02), b(x + 0.02), b(x - 0.02)], [0, 1, s]);
    }
  });
}

/** The machine room's windows as the viewer of either side sees them, left to right: [from, to, foot, head]. */
export const WINDOWS_123: ReadonlyArray<readonly [number, number, number, number]> = [[-4.1, -3.13, 2.53, 3.27], [-1.7, -0.72, 2.53, 3.27], [0.7, 1.68, 2.53, 3.27], [3.08, 4.07, 3.02, 3.28]];
export const WINDOWS_130: ReadonlyArray<readonly [number, number, number, number]> = [[-4.25, -3.27, 2.5, 3.24], [-1.75, -0.77, 2.5, 3.24], [0.65, 1.63, 2.5, 3.24], [3.13, 4.11, 2.5, 3.24]];
/** The 130's other side: its grilles reach down into the wall, so the two windows under them are low (130 002, 027 and 048). */
export const WINDOWS_130_LEFT: ReadonlyArray<readonly [number, number, number, number]> = WINDOWS_130.map((w, i) => (i === 1 || i === 2 ? ([w[0], w[1], 2.5, 2.97] as const) : w));
/** The cab door's rails and window, from the middle of the locomotive. */
export const DOOR_RAILS = [6.04, 6.87] as const;
export const DOOR_WINDOW = [6.19, 6.67, 2.55, 3.29] as const;

function sideOf(m: MeshBuilder, s: number, p: Cd130Paint): void {
  const at = wallAt(s, W), n: Vec3 = [0, 0, s];
  const seam = (y: number): string => `${p.bands.find(([a, b]) => y >= a && y < b)![2]}Seam`;
  // a line of the paint's own darker shade, cut where the paint changes
  const upright = (x: number, y0: number, y1: number, w = 0.012) => { for (const [a, b] of p.bands) { const [lo, hi] = [Math.max(a, y0), Math.min(b, y1)]; if (hi > lo) surfaceDecal(m, seam((lo + hi) / 2), at, n, [rect(x - w / 2, lo, x + w / 2, hi)], 0.004); } };
  const level = (y: number, x0: number, x1: number, w = 0.012) => surfaceDecal(m, seam(y), at, n, [rect(x0, y - w / 2, x1, y + w / 2)], 0.0045);
  const win = (x0: number, x1: number, y0: number, y1: number, r = 0.06, rim = "gasket") => {
    surfacePanel(m, rim, at, n, roundRect(x0, x1, y0, y1, r, 2), 0, 0.012);
    m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(x0 + 0.03, x1 - 0.03, y0 + 0.03, y1 - 0.03, r - 0.015, 2), 0.01, 0.018));
  };
  // t runs to the viewer's right on either side
  const span = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
  m.scope("windows", () => {
    const list = !p.is130 ? WINDOWS_123 : s > 0 ? WINDOWS_130 : WINDOWS_130_LEFT;
    // counted along x, whichever way the side is seen
    const rows = [...list.entries()].map(([i, w]) => ({ i, w, x: span(w[0], w[1]) })).sort((a, b) => b.x[0] - a.x[0]);
    for (const [k, { i, w, x }] of rows.entries())
      m.scope(`window ${k + 1}`, () => {
        const [y0, y1] = [w[2], w[3]];
        if (i < 3) win(x[0], x[1], y0, y1);
        else if (p.is130) {
          // the last one in two: a hopper over a window with a bar
          win(x[0], x[1], 2.93, y1, 0.1);
          win(x[0], x[1], y0, 2.885);
          m.scope("bar", () => surfacePanel(m, "rim", at, n, rect(x[0] + 0.03, 2.65, x[1] - 0.03, 2.675), 0, 0.026));
        } else win(x[0], x[1], y0, y1, 0.12);
      });
    if (!p.is130) m.scope("hatch", () => {
      const [a, b] = span(3.02, 4.16);
      upright(a, 2.1, 2.97, 0.014); upright(b, 2.1, 2.97, 0.014); level(2.09, a, b, 0.014); level(2.98, a, b, 0.014);
    });
  });
  m.scope("number plate", () => {
    const [a, b] = p.is130 ? span(-0.55, 0.36) : span(-0.46, 0.46);
    surfacePanel(m, "white", at, n, rect(a, p.plateY - 0.115, b, p.plateY + 0.115), -0.01, 0.014);
    surfacePanel(m, "plate", at, n, rect(a + 0.014, p.plateY - 0.101, b - 0.014, p.plateY + 0.101), 0, 0.02);
    numberText(m, "white", at, n, p.number, (a + b) / 2, p.plateY, 0.135, 0.024, s < 0);
  });
  if (p.emblem) m.scope("emblem", () => {
    const pts = emblem(s > 0 ? -3.85 : 3.85, 1.67, 0.42, s < 0);
    m.facets("white", pts.map(([u, v]) => at(u, v, 0.005)), n);
  });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front cab" : "rear cab", () => {
      const ex = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      m.scope("door", () => {
        const [x0, x1] = ex(6.09, 6.82);
        level(1.66, x0, x1, 0.016); level(3.375, x0, x1, 0.016);
        for (const x of [x0, x1]) upright(x, 1.66, 3.375, 0.016);
        const [w0, w1] = ex(DOOR_WINDOW[0], DOOR_WINDOW[1]);
        m.scope("window", () => { win(w0, w1, DOOR_WINDOW[2], DOOR_WINDOW[3]); m.scope("bar", () => surfacePanel(m, "rim", at, n, rect(w0 + 0.03, 2.79, w1 - 0.03, 2.825), 0, 0.026)); });
        m.scope("handle", () => block(m, "steel", ...ex(6.12, 6.24), 2.3, 2.33, ...side(s, W, W + 0.03)));
      });
      m.scope("handrails", () => {
        for (const a of DOOR_RAILS) {
          const x = e * a, z = s * (W + 0.035);
          surfaceDecal(m, "channel", at, n, [rect(x - 0.045, 1.62, x + 0.045, 3.38)], 0.006);
          m.rod(p.railEnd, [x, 1.65, z], [x, 1.8, z], 0.021, 4);
          m.rod(p.rail, [x, 1.8, z], [x, 3.12, z], 0.02, 4, false);
          m.rod(p.railEnd, [x, 3.12, z], [x, 3.27, z], 0.021, 4);
          for (const y of [1.68, 3.24]) m.rod(p.railEnd, [x, y, s * (W - 0.01)], [x, y, z], 0.014, 4, false);
        }
      });
      m.scope("steps", () => {
        // foot holes cut into the side, a worn tread on each one's edge
        const [x0, x1] = ex(6.27, 6.68);
        for (const y of [1.29, 0.985]) {
          surfaceDecal(m, "slot", at, n, [roundRect(x0, x1, y, y + 0.155, 0.045)], 0.005);
          block(m, "steel", x0 + 0.01, x1 - 0.01, y - 0.012, y + 0.018, ...side(s, W - 0.01, W + 0.025));
        }
      });
    });
}

// --- the roof --------------------------------------------------------------------------------

const HUMP = 2.35;
/**
 * The 130's grilles: a sloped housing over the machine room, two louvred openings a side. On the
 * right (130 018, 035, 036) they end over the gutter; on the left they run on down the wall to 3.17 m.
 */
function grilles(m: MeshBuilder): void {
  // the slope from the gutter's height to the flat top
  const [z0, y0, z1, y1] = [1.455, 3.5, 1.02, 4.3];
  const slope: [number, number] = [z1 - z0, y1 - y0], l = Math.hypot(...slope);
  const ring: Ring = [[-z0, y0], [z0, y0], [z1, y1], [-z1, y1]];
  m.scope("housing", () => m.sweep("roof", "x", ring, -HUMP, ring, HUMP));
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right grilles" : "left grilles", () => {
      const at = (x: number, t: number, d: number): Vec3 => [x, y0 + slope[1] * t - (slope[0] / l) * d, s * (z0 + slope[0] * t + (slope[1] / l) * d)];
      const n: Vec3 = [0, -slope[0], s * slope[1]];
      surfacePanel(m, "grilleFrame", at, n, rect(-HUMP + 0.02, 0.03, HUMP - 0.02, 0.97), -0.01, 0.02);
      for (const [a, b] of [[-2.0, -0.09], [0.09, 2.0]] as const) {
        surfaceDecal(m, "grilleDark", at, n, [rect(a, 0.17, b, 0.9)], 0.026);
        // blades standing out of each opening
        for (let i = 0; i < 6; i++) {
          const t = 0.2 + i * 0.118;
          const q = (x: number): Vec3[] => [at(x, t, 0.024), at(x, t + 0.02, 0.07), at(x, t + 0.075, 0.024)];
          const [p0, p1] = [q(a + 0.01), q(b - 0.01)];
          m.facets("grilleSlat", [p0[0]!, p1[0]!, p1[1]!, p0[0]!, p1[1]!, p0[1]!], [0, -1, s]);
          m.facets("grilleSlat", [p0[1]!, p1[1]!, p1[2]!, p0[1]!, p1[2]!, p0[2]!], [0, 1, s * 0.6]);
        }
        const drains: Ring[] = [];
        if (s > 0) for (let x = a + 0.05; x + 0.25 < b; x += 0.31) drains.push(rect(x, 0.07, x + 0.25, 0.12));
        else drains.push(rect(a, 0.05, b, 0.17));
        surfaceDecal(m, "grilleDark", at, n, drains, 0.0262);
      }
      if (s < 0) m.scope("wall part", () => {
        const wall = wallAt(s, W + 0.025), nn: Vec3 = [0, 0, s];
        block(m, "grilleFrame", -HUMP + 0.02, HUMP - 0.02, 3.14, 3.53, ...side(s, W - 0.03, W + 0.025));
        block(m, "roofEdge", -HUMP - 0.02, HUMP + 0.02, 3.1, 3.14, ...side(s, W - 0.01, W + 0.04));
        for (const [a, b] of [[-2.0, -0.09], [0.09, 2.0]] as const) {
          surfaceDecal(m, "grilleDark", wall, nn, [rect(a, 3.17, b, 3.515)], 0.003);
          for (const y of [3.19, 3.28, 3.37, 3.46]) {
            m.facets("grilleSlat", [[a, y, s * (W + 0.028)], [b, y, s * (W + 0.028)], [b, y + 0.012, s * (W + 0.05)], [a, y, s * (W + 0.028)], [b, y + 0.012, s * (W + 0.05)], [a, y + 0.012, s * (W + 0.05)]], [0, -1, s * 0.4]);
            m.facets("grilleSlat", [[a, y + 0.012, s * (W + 0.05)], [b, y + 0.012, s * (W + 0.05)], [b, y + 0.055, s * (W + 0.028)], [a, y + 0.012, s * (W + 0.05)], [b, y + 0.055, s * (W + 0.028)], [a, y + 0.055, s * (W + 0.028)]], [0, 0.6, s]);
          }
        }
      });
    });
  m.scope("roof rails", () => {
    for (const s of [-1, 1]) for (const x of [-1.5, 0, 1.5]) {
      const z = s * 0.95;
      m.rod("steel", [x - 0.2, 4.29, z], [x - 0.2, 4.42, z], 0.013, 4, false); m.rod("steel", [x + 0.2, 4.29, z], [x + 0.2, 4.42, z], 0.013, 4, false);
      m.rod("steel", [x - 0.2, 4.42, z], [x + 0.2, 4.42, z], 0.013, 4, false);
    }
  });
}

/** The pantographs' decks between their two side beams; the 123's planks run on over its resistors. */
function decks(m: MeshBuilder, is130: boolean): void {
  const [a, b] = [is130 ? HUMP : 2.75, 5.5];
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front deck" : "rear deck", () => {
      const [x0, x1] = e > 0 ? [a, b] : [-b, -a];
      for (const s of [-1, 1]) {
        block(m, "beam", x0 + 0.004, x1 - 0.004, roofAt(0.95) - 0.05, 4.13, ...side(s, 0.93, 0.98));
        for (const y of [4.1, 3.93]) block(m, "deck", x0, x1, y, y + 0.045, ...side(s, 0.9, 1.03));
        for (let i = 0; i <= 2; i++) { const x = x0 + ((x1 - x0) * (i + 0.02)) / 2.04; block(m, "deck", x, x + 0.03, 3.97, 4.11, ...side(s, 0.97, 1.02)); }
      }
      block(m, "beam", ...(e > 0 ? [b - 0.05, b - 0.006] : [-b + 0.006, -b + 0.05]) as [number, number], 3.96, 4.13, -0.93, 0.93);
      block(m, "deck", x0, x1 , 4.06, 4.12, -0.92, 0.92);
    });
  if (is130) return;
  m.scope("resistor cover", () => {
    // a low box of cross planks between the decks, walkways on its shoulders
    const q: Ring = [[-0.86, 3.98], [0.86, 3.98], [0.86, 4.2], [0.78, 4.24], [-0.78, 4.24], [-0.86, 4.2]];
    m.sweep("deck", "x", q, -2.72, q, 2.72);
    for (let i = 0; i < 11; i++) { const x = -2.6 + i * 0.52; block(m, "beam", x - 0.02, x + 0.02, 4.235, 4.262, -0.78, 0.78); }
    for (const s of [-1, 1]) {
      block(m, "deck", -2.3, 2.3, roofAt(1.14) + 0.02, roofAt(1.14) + 0.06, ...side(s, 0.98, 1.2));
      for (const x of [-2.2, -1.1, 0, 1.1, 2.2]) block(m, "beam", x - 0.02, x + 0.02, roofAt(1.2) - 0.03, roofAt(1.14) + 0.03, ...side(s, 1.0, 1.18));
    }
  });
}

function whistles(m: MeshBuilder): void {
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front horns" : "rear horns", () => {
      const z0 = -e * 0.35;
      for (const [z, len] of [[z0 - 0.09, 0.34], [z0 + 0.09, 0.26]] as const) {
        const small = ngon(7, 0.03, 0, z, 4.2), wide = ngon(7, 0.075, 0, z, 4.2);
        m.sweep("beam", "x", small, e * (6.45 - len), small, e * 6.32, false);
        m.sweep("beam", "x", small, e * 6.32, wide, e * 6.45);
        block(m, "beam", e * 6.25 - 0.02, e * 6.25 + 0.02, 4.0, 4.19, z - 0.02, z + 0.02);
      }
    });
}

export function cd130Body(m: MeshBuilder, p: Cd130Paint): void {
  m.scope("shell", () => middle(m, p));
  m.scope("sides", () => { for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => sideOf(m, s, p)); });
}
export function cd130End(m: MeshBuilder, e: 1 | -1, p: Cd130Paint): void {
  const f: SeriesCabFace = { ...face(p), fittings: (mm, n) => endFittings(mm, n, p) };
  drawFaceOn(m, { face: f, bands: p.bands, roof: "roof" }, e, e * BODY, HALF.map(([y, z]) => [z, y] as const));
}
export function cd130Roof(m: MeshBuilder, is130: boolean): void {
  decks(m, is130);
  if (is130) m.scope("roof hump", () => grilles(m));
  else whistles(m);
}
