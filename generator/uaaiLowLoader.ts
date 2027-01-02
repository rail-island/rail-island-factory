// The heavy low loader proc-vehicle-legacy-heavy-wagon (wagonExtras.ts): CD Cargo's ten-axle well wagon
// Uaai 82 54 9950 366-2, drawn after thirteen photographs of it (assets/legacy-heavy-wagon/SOURCES.md).
//
// The figures painted on the wagon: 26.68 m over the buffers, 17.91 m between the bogie pivots, bogies of
// 6.0 m wheelbase (five axles 1.5 m apart), an 8.0 m deck, 63.91 t empty, 97 / 117 / 120 t of load, eight
// stakes, curves down to 80 m. The rest was measured on the two square-on photographs 4 and 5 (250 px/m at
// the axle boxes, 257 px/m at the girder, the camera 1 m over the rail): the girder's top 1.82 m and the
// deck 0.90 m over the rail, the gooseneck's curve, the stakes at 5.69 and 7.415 m from the middle and
// 2.79 m tall, the bogie frame's top 1.18 m falling to 0.90 m at its inner end, 1.0 m wheels.
//
// What names it: a well deck hung between two goosenecks that curve down like an S; each girder riding on a
// turntable ring on a five-axle plate-frame bogie with leaf springs and arches between its axle guards; an
// arched grey brakeman's booth with its railings over each outer axle, the air tank and the red and white
// change-over plate beside it. The booths, brake gear, steps and buffers stand on the bogies, as on the real
// wagon, and turn with them.
//
// Each end is drawn at +X and turned half round for the other, which is how the wagon is built.
// Metres, +X forward, +Y up. See docs/models/remaining-models.md.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { arc, block, plate, side } from "./vehicleParts.ts";
import { LOAD_PALETTE, cementLoadPart, itemLoadPart, loadLodPart, lumberLoadPart } from "./loadKit.ts";
import { loadPart, type Step } from "./loadPart.ts";
import { LOD_GLASS, lodBlock, type LodPart } from "./lodKit.ts";
import { lodPanels } from "./lodClassic.ts";
import { freightWagonLod, roofBoxPart, zSweep } from "./lodSteam.ts";
import { WAGON_PALETTE, Wagon } from "./wagonParts.ts";
import { OPEN_WAGON_PALETTE, line, patch, sideBlock, sideText, smallText, table } from "./openWagonKit.ts";

/** The photographed wagon's number. */
export const UAAI_NUMBER = "82 54 9950 366-2";

/** The wagon's measures, m. */
export const UAAI = {
  /** Half the length over the buffers, the headstock's face, the bogie pivots (17.91 m apart). */
  head: 13.34, beam: 12.735, pivot: 8.955,
  /** The axles about the pivot and the wheels' radius. */
  axles: [-3, -1.5, 0, 1.5, 3], wheelR: 0.5,
  /** The well deck's half length, its top, the well's foot and the girder's top. */
  well: 4.0, deck: 0.9, foot: 0.235, top: 1.82,
  /** Half widths: the girder's web, its end box, the top plate, the well's web, the deck. */
  web: 1.23, box: 1.32, plate: 1.33, wellWeb: 1.14, deckHw: 1.36,
  /** The girder's outer end, and the stakes. */
  end: 9.055, stakes: [5.69, 7.415], stakeTop: 2.79,
  /** The stake pockets along the well. */
  pockets: [-3.2, -1.6, 0, 1.6, 3.2],
  /** The booth: its walls along the wagon, half its width, its foot and its crown. */
  booth: [11.93, 12.6] as readonly [number, number], boothHw: 0.78, boothFoot: 1.21, boothTop: 3.5,
};

/** The gooseneck from the girder down to the deck: its top edge and its foot, (x, y) pairs across from each other. */
const NECK_TOP: Ring = [[5.5, 1.82], [5.2, 1.785], [4.93, 1.665], [4.72, 1.455], [4.57, 1.23], [4.43, 1.06], [4.25, 0.945], [4.0, 0.9]];
const NECK_FOOT: Ring = [[5.5, 1.245], [5.2, 1.13], [5.02, 0.9], [4.87, 0.64], [4.68, 0.46], [4.46, 0.33], [4.22, 0.255], [4.0, 0.235]];

const PALETTE: Record<string, MaterialSpec> = {
  ...LOAD_PALETTE,
  ...OPEN_WAGON_PALETTE,
  body: { color: "#3b4145", roughness: 0.7 },
  bodyEdge: { color: "#4c5358", roughness: 0.65 },
  slope: { color: "#50565a", roughness: 0.6 },
  hollow: { color: "#16181a", roughness: 0.95 },
  deck: { color: "#5a4e48", roughness: 0.9 },
  deckEdge: { color: "#3f464c", roughness: 0.7 },
  frame: { color: "#34393c", roughness: 0.75 },
  frameEdge: { color: "#454b4f", roughness: 0.7 },
  spring: { color: "#464d52", roughness: 0.8 },
  axleBox: { color: "#41474b", roughness: 0.65 },
  tank: { color: "#555b62", roughness: 0.6 },
  booth: { color: "#cfd5cc", roughness: 0.65 },
  boothGrey: { color: "#8b9596", roughness: 0.6 },
  boothFrame: { color: "#3a4650", roughness: 0.7 },
  rail: { color: "#c3ccc8", roughness: 0.55 },
  pane: { color: "#55646b", roughness: 0.15, glass: true },
  letter: { color: "#e9ebe8", roughness: 0.6 },
  ochre: { color: "#cba765", roughness: 0.7 },
  notice: { color: "#4b4038", roughness: 0.8 },
  card: { color: "#2f7fc0", roughness: 0.6 },
  red: { color: "#c9382b", roughness: 0.5 },
  bushing: { color: "#7c3f28", roughness: 0.35 },
  radiator: { color: "#a3aab0", roughness: 0.6 },
};

// ---------------------------------------------------------------------------
// Small solids

/** A flat ring about (x, 0): radii r0..r1, y0..y1. */
function annulus(m: MeshBuilder, mat: string, x: number, r0: number, r1: number, y0: number, y1: number, n: number): void {
  const P = (r: number, i: number, y: number): Vec3 => [x + r * Math.cos((i / n) * 2 * Math.PI), y, r * Math.sin((i / n) * 2 * Math.PI)];
  for (let i = 0; i < n; i++) {
    m.quad(mat, P(r1, i, y0), P(r1, i, y1), P(r1, i + 1, y1), P(r1, i + 1, y0));
    m.quad(mat, P(r0, i, y1), P(r0, i, y0), P(r0, i + 1, y0), P(r0, i + 1, y1));
    m.quad(mat, P(r0, i, y1), P(r0, i + 1, y1), P(r1, i + 1, y1), P(r1, i, y1));
    m.quad(mat, P(r0, i, y0), P(r1, i, y0), P(r1, i + 1, y0), P(r0, i + 1, y0));
  }
}

/** A plate standing on edge along the wagon: convex (x, y) outline, z from a to b on side s. */
function web(m: MeshBuilder, mat: string, s: number, poly: Ring, a: number, b: number): void {
  const [z0, z1] = side(s, a, b);
  m.sweep(mat, "z", poly, z0, poly, z1);
}

/** A raised panel on side s: convex (x, y) outline, its face at |z| = b and its walls back to a, where it stands on something. */
function relief(m: MeshBuilder, mat: string, s: number, poly: Ring, a: number, b: number): void {
  m.sweep(mat, "z", poly, s * a, poly, s * b, false);
  const pts: Vec3[] = [];
  for (let i = 1; i < poly.length - 1; i++) for (const k of [0, i, i + 1]) pts.push([poly[k]![0], poly[k]![1], s * b]);
  m.facets(mat, pts, [0, 0, s]);
}

/** A round pin or cover facing out on side s. */
const stud = (m: MeshBuilder, mat: string, s: number, x: number, y: number, r: number, z0: number, z1: number, n: number): void => relief(m, mat, s, ngon(n, r, Math.PI / n, x, y), z0, z1);

/** A box on side s standing out from |z| = a to b; its back is left open where it stands on a plate. */
function lug(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, a: number, b: number, back = false): void {
  const P = (x: number, y: number, z: number): Vec3 => [x, y, s * z];
  const face = (q: readonly [Vec3, Vec3, Vec3, Vec3], n: Vec3) => m.facets(mat, [q[0], q[1], q[2], q[0], q[2], q[3]], n);
  face([P(x0, y0, b), P(x1, y0, b), P(x1, y1, b), P(x0, y1, b)], [0, 0, s]);
  if (back) face([P(x0, y0, a), P(x1, y0, a), P(x1, y1, a), P(x0, y1, a)], [0, 0, -s]);
  face([P(x0, y0, a), P(x1, y0, a), P(x1, y0, b), P(x0, y0, b)], [0, -1, 0]);
  face([P(x0, y1, a), P(x1, y1, a), P(x1, y1, b), P(x0, y1, b)], [0, 1, 0]);
  face([P(x0, y0, a), P(x0, y1, a), P(x0, y1, b), P(x0, y0, b)], [-1, 0, 0]);
  face([P(x1, y0, a), P(x1, y1, a), P(x1, y1, b), P(x1, y0, b)], [1, 0, 0]);
}

/** A bent rod of n facets in one piece, mitred at its bends; its ends are closed. */
function wire(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 4): void {
  const unit = (v: Vec3): Vec3 => {
    const l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const dir = (i: number): Vec3 => unit([pts[i + 1]![0] - pts[i]![0], pts[i + 1]![1] - pts[i]![1], pts[i + 1]![2] - pts[i]![2]]);
  const d0 = dir(0);
  // a first ring square to the first piece
  const ref: Vec3 = Math.abs(d0[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const a = unit([ref[1] * d0[2] - ref[2] * d0[1], ref[2] * d0[0] - ref[0] * d0[2], ref[0] * d0[1] - ref[1] * d0[0]]);
  const b: Vec3 = [d0[1] * a[2] - d0[2] * a[1], d0[2] * a[0] - d0[0] * a[2], d0[0] * a[1] - d0[1] * a[0]];
  let ring: Vec3[] = [];
  for (let k = 0; k < n; k++) {
    const w = ((k + 0.5) / n) * 2 * Math.PI, c = r * Math.cos(w), q = r * Math.sin(w);
    ring.push([pts[0]![0] + a[0] * c + b[0] * q, pts[0]![1] + a[1] * c + b[1] * q, pts[0]![2] + a[2] * c + b[2] * q]);
  }
  const close = (at: readonly Vec3[], out: Vec3) => {
    const cap: Vec3[] = [];
    for (let k = 1; k < n - 1; k++) for (const j of [0, k, k + 1]) cap.push(at[j]!);
    m.facets(mat, cap, out);
  };
  close(ring, [-d0[0], -d0[1], -d0[2]]);
  for (let i = 1; i < pts.length; i++) {
    const d = dir(i - 1), e = i + 1 < pts.length ? dir(i) : d, p = pts[i]!;
    const cut: Vec3 = [d[0] + e[0], d[1] + e[1], d[2] + e[2]];
    // carried along the piece to the plane halfway between it and the next
    const next = ring.map((v): Vec3 => {
      const k = dot([p[0] - v[0], p[1] - v[1], p[2] - v[2]], cut) / dot(d, cut);
      return [v[0] + d[0] * k, v[1] + d[1] * k, v[2] + d[2] * k];
    });
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n, q = p;
      const mid: Vec3 = [(next[k]![0] + next[j]![0]) / 2 - q[0], (next[k]![1] + next[j]![1]) / 2 - q[1], (next[k]![2] + next[j]![2]) / 2 - q[2]];
      const along = dot(mid, d);
      m.facets(mat, [ring[k]!, ring[j]!, next[j]!, ring[k]!, next[j]!, next[k]!], [mid[0] - along * d[0], mid[1] - along * d[1], mid[2] - along * d[2]]);
    }
    ring = next;
    if (i === pts.length - 1) close(ring, d);
  }
}

// ---------------------------------------------------------------------------
// The five-axle bogie, its pivot at x = UAAI.pivot

function wheelset(m: MeshBuilder, x: number): void {
  const n = 16, r = UAAI.wheelR, ay = r * Math.cos(Math.PI / n);
  m.sweep("wheel", "z", ngon(6, 0.09, 0, x, ay), -0.67, ngon(6, 0.09, 0, x, ay), 0.67, false);
  const tread = ngon(n, r, Math.PI / n, x, ay);
  for (const s of [-1, 1]) {
    const [w0, w1] = side(s, 0.665, 0.8);
    m.sweep("steel", "z", tread, w0, tread, w1, false);
    for (const [z, g] of [[0.8, 1], [0.665, -1]] as const) {
      const pts: Vec3[] = [];
      for (let i = 1; i < n - 1; i++) for (const k of [0, i, i + 1]) pts.push([tread[k]![0], tread[k]![1], s * z]);
      m.facets("wheel", pts, [0, 0, s * g]);
    }
  }
}

/** The bogie frame's top edge about the pivot, from its inner end to the headstock. */
const FRAME_TOP: Ring = [[-3.73, 0.905], [-3.0, 1.02], [-2.2, 1.1], [-1.15, 1.18], [3.74, 1.18]];
const frameTop = (d: number): number => {
  let i = 1;
  while (i < FRAME_TOP.length - 1 && d > FRAME_TOP[i]![0]) i++;
  const [a, b] = [FRAME_TOP[i - 1]!, FRAME_TOP[i]!];
  return a[1] + ((d - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
};

function sideFrame(m: MeshBuilder, s: number): void {
  const P = UAAI.pivot, A = UAAI.axles, ay = UAAI.wheelR * Math.cos(Math.PI / 24);
  const sb = (mat: string, d0: number, d1: number, y0: number, y1: number, a: number, b: number, back = false) => lug(m, mat, s, P + d0, P + d1, y0, y1, a, b, back);
  m.scope("side frame", () => {
    // the web over the springs, a piece between the breaks of its top edge
    for (let i = 1; i < FRAME_TOP.length; i++) {
      const [a, b] = [FRAME_TOP[i - 1]!, FRAME_TOP[i]!];
      web(m, "frame", s, [[P + a[0], 0.606], [P + b[0], 0.606], [P + b[0], b[1] - 0.02], [P + a[0], a[1] - 0.02]], 1.13, 1.165);
    }
    // the axle guards between the arches
    A.forEach((a, k) => {
      const lo = k === 0 ? -0.73 : -0.6, hi = k === 4 ? 0.74 : 0.6;
      web(m, "frame", s, [[P + a + lo, 0.612], [P + a - 0.38, 0.345], [P + a + 0.38, 0.345], [P + a + hi, 0.612]], 1.132, 1.163);
    });
    plate(m, "frameEdge", FRAME_TOP.map(([d, y]): [number, number] => [P + d, y]), FRAME_TOP.map(([d, y]): [number, number] => [P + d, y - 0.028]), ...side(s, 0.84, 1.275));
    // the arches' flanges, and the closing plate at the inner end
    for (const g of [-2.25, -0.75, 0.75, 2.25]) {
      const arch: Ring = [[P + g - 0.375, 0.325], [P + g - 0.145, 0.61], [P + g + 0.145, 0.61], [P + g + 0.375, 0.325]];
      for (let i = 1; i < arch.length; i++) {
        const [a, b] = [arch[i - 1]!, arch[i]!], n = [0, 0, 0] as Vec3, t = 0.026, out = (i - 2) * 1;
        const V = (q: [number, number], up: number, z: number): Vec3 => [q[0], q[1] + up, s * z];
        n[0] = -out;
        n[1] = -1;
        m.facets("frameEdge", [V(a, 0, 1.16), V(b, 0, 1.16), V(b, 0, 1.215), V(a, 0, 1.16), V(b, 0, 1.215), V(a, 0, 1.215)], n);
        m.facets("frameEdge", [V(a, 0, 1.215), V(b, 0, 1.215), V(b, t, 1.215), V(a, 0, 1.215), V(b, t, 1.215), V(a, t, 1.215)], [0, 0, s]);
        m.facets("frameEdge", [V(a, t, 1.16), V(b, t, 1.16), V(b, t, 1.215), V(a, t, 1.16), V(b, t, 1.215), V(a, t, 1.215)], [out, 1, 0]);
      }
      sb("frameEdge", g - 0.012, g + 0.012, 0.92, frameTop(g) - 0.01, 1.16, 1.25);
    }
    sb("frameEdge", -3.76, -3.725, 0.6, 0.9, 1.05, 1.27, true);
  });
  m.scope("axle boxes", () => {
    for (const a of A) {
      const x = P + a;
      sb("frameEdge", a - 0.21, a + 0.21, 0.37, 0.68, 1.15, 1.205);
      const box = ngon(8, 0.17, 0.2, x, ay), cap = ngon(8, 0.115, 0.2, x, ay);
      m.sweep("axleBox", "z", box, s * 1.2, box, s * 1.295, false);
      m.sweep("axleBox", "z", box, s * 1.295, cap, s * 1.345, false);
      const lid: Vec3[] = [];
      for (let i = 1; i < 7; i++) for (const k of [0, i, i + 1]) lid.push([cap[k]![0], cap[k]![1], s * 1.345]);
      m.facets("axleBox", lid, [0, 0, s]);
      // the keep under the box, and the bracket over the buckle
      sb("frameEdge", a - 0.42, a + 0.42, 0.285, 0.355, 1.12, 1.22, true);
      sb("frameEdge", a - 0.055, a + 0.055, 0.93, frameTop(a) - 0.025, 1.16, 1.24);
    }
  });
  m.scope("leaf springs", () => {
    for (const a of A) {
      const x = P + a;
      for (const g of [-1, 1]) relief(m, "spring", s, [[x, 0.765], [x + g * 0.6, 0.83], [x + g * 0.6, 0.865], [x, 0.825]], 1.185, 1.27);
      relief(m, "spring", s, [[x - 0.43, 0.768], [x, 0.69], [x + 0.43, 0.768], [x + 0.36, 0.8], [x - 0.36, 0.8]], 1.18, 1.262);
      sb("axleBox", a - 0.06, a + 0.06, 0.66, 0.87, 1.17, 1.285);
      // the shackles at the leaves' ends and their pins
      for (const g of [-1, 1]) {
        sb("frameEdge", a + g * 0.61 - 0.032, a + g * 0.61 + 0.032, 0.72, 0.9, 1.16, 1.25);
        patch(m, "slope", s, 1.25, s * (x + g * 0.61) - 0.022, s * (x + g * 0.61) + 0.022, 0.75, 0.87);
      }
    }
  });
  m.scope("release valves", () => {
    for (const g of [-2.25, 0.75]) {
      sb("frameEdge", g - 0.055, g + 0.055, 0.68, 0.86, 1.16, 1.215);
      stud(m, "red", s, P + g, 0.75, 0.034, 1.215, 1.245, 6);
    }
  });
}

/** The bogie's plate frame between the sides, the turntable ring, the brake rigging. */
function bogieMiddle(m: MeshBuilder): void {
  const P = UAAI.pivot;
  m.scope("frame middle", () => {
    for (const s of [-1, 1]) {
      const t = [FRAME_TOP[0]!, FRAME_TOP[3]!, FRAME_TOP[4]!].map(([d, y]): [number, number] => [P + d, y - 0.006]);
      plate(m, "frameEdge", t, t.map(([x, y]): [number, number] => [x, y - 0.14]), ...side(s, 0.2, 0.44));
    }
    for (const d of [-3.55, -2.25, -0.75, 0.75, 2.25, 3.6]) block(m, "frame", P + d - 0.09, P + d + 0.09, 0.72, frameTop(d) - 0.04, -1.131, 1.131);
  });
  m.scope("turntable", () => {
    annulus(m, "frameEdge", P, 0.9, 1.15, 1.175, 1.29, 20);
    block(m, "frame", P - 0.5, P + 0.5, 1.1, 1.26, -0.45, 0.45);
    m.prism("frame", ngon(8, 0.33, 0, P, 0), 1.25, 1.393);
  });
  m.scope("brake rigging", () => {
    for (const a of UAAI.axles) {
      // a block on each wheel's tread, on the side away from the pivot's middle axle, and the beam between them
      const g = a > 0 ? 1 : -1, x = P + a + g * 0.53;
      for (const s of [-1, 1]) lug(m, "shoe", s, x - 0.02, x + 0.05, 0.34, 0.66, 0.67, 0.79, true);
      m.rod("underframe", [x + 0.01, 0.46, -0.69], [x + 0.01, 0.46, 0.69], 0.035, 4, false);
    }
  });
}

function headstock(m: MeshBuilder): void {
  const E = UAAI, y = 1.05;
  m.scope("headstock", () => {
    block(m, "frame", E.beam - 0.055, E.beam, 0.84, 1.17, -1.3, 1.3);
    // the chequer plate over it, the booth's platform
    block(m, "frameEdge", E.booth[0] - 0.12, E.beam + 0.02, 1.176, 1.212, -1.3, 1.3);
  });
  m.scope("buffers", () => {
    for (const [i, z] of [-0.875, 0.875].entries())
      m.scope(`buffer ${i + 1}`, () => {
        const ring = (r: number, n: number) => ngon(n, r, Math.PI / n, z, y);
        const face = ring(0.235, 14);
        m.sweep("bufferHead", "x", face, E.head - 0.03, face, E.head, false);
        const pts: Vec3[] = [];
        for (let k = 1; k < 13; k++) for (const j of [0, k, k + 1]) pts.push([E.head, face[j]![1], face[j]![0]]);
        m.facets("bufferHead", pts, [1, 0, 0]);
        m.sweep("bufferHead", "x", ring(0.1, 14), E.head - 0.085, face, E.head - 0.03, false);
        m.sweep("steel", "x", ring(0.11, 8), E.head - 0.27, ring(0.11, 8), E.head - 0.05, false);
        m.sweep("frame", "x", ring(0.17, 10), E.beam - 0.01, ring(0.17, 10), E.head - 0.24, false);
        m.sweep("frame", "x", ring(0.17, 10), E.head - 0.24, ring(0.1, 10), E.head - 0.215, false);
        block(m, "frameEdge", E.beam - 0.01, E.beam + 0.03, y - 0.2, y + 0.11, z - 0.21, z + 0.21);
      });
  });
  m.scope("coupling", () => {
    // the draw hook, the screw coupling hanging from it, a brake hose either side
    const h = E.head, y = 1.04;
    block(m, "underframe", E.beam - 0.01, E.beam + 0.04, y - 0.16, y + 0.12, -0.17, 0.17);
    m.sweep("steel", "z", [[E.beam, y - 0.06], [h - 0.3, y - 0.07], [h - 0.19, y - 0.02], [h - 0.2, y + 0.1], [h - 0.25, y + 0.05], [E.beam, y + 0.05]], -0.035, [[E.beam, y - 0.06], [h - 0.3, y - 0.07], [h - 0.19, y - 0.02], [h - 0.2, y + 0.1], [h - 0.25, y + 0.05], [E.beam, y + 0.05]], 0.035);
    for (const z of [-0.07, 0.07]) wire(m, "steel", [[h - 0.34, y, z], [h - 0.32, y - 0.28, z], [h - 0.31, y - 0.68, z * 0.9]], 0.02);
    for (const d of [-0.34, -0.69]) m.rod("steel", [h - 0.32, y + d, -0.1], [h - 0.32, y + d, 0.1], 0.027, 4);
    for (const z of [-0.36, 0.36]) wire(m, "hose", [[E.beam - 0.02, y - 0.13, z], [E.beam + 0.14, y - 0.16, z], [E.beam + 0.2, y - 0.5, z * 1.08], [E.beam + 0.08, y - 0.62, z]], 0.028);
  });
  m.scope("steps", () => {
    for (const s of [-1, 1]) {
      for (const t of [0.43, 0.84]) block(m, "frameEdge", 12.34, 12.96, t - 0.03, t, ...side(s, 1.29, 1.5));
      // the strings from the headstock's end down to the lower tread, and their feet on the platform
      for (const x of [12.4, 12.9]) web(m, "frame", s, [[x - 0.025, 0.4], [x + 0.025, 0.4], [x + 0.025, 1.18], [x - 0.025, 1.18]], 1.272, 1.3);
    }
  });
}

/** The brakeman's booth: an arched hood across the bogie with a door at each side, railings and the handbrake's casing. */
function booth(m: MeshBuilder): void {
  const E = UAAI, [x0, x1] = E.booth, xc = (x0 + x1) / 2, w = (x1 - x0) / 2, hw = E.boothHw;
  const arch = (r: number, y0: number, n: number): Ring => [[xc - r, y0], [xc + r, y0], ...arc(xc, E.boothTop - w, r, 0, Math.PI, n)];
  m.scope("booth", () => {
    m.scope("hood", () => {
      const a = arch(w, E.boothFoot - 0.005, 10);
      m.sweep("booth", "z", a, -hw, a, hw);
      // the repainted panels on the wall towards the load
      block(m, "boothGrey", x0 - 0.008, x0 + 0.01, 2.12, 3.1, -hw + 0.02, hw - 0.02);
      for (const z of [-0.6, 0.6]) wire(m, "boothFrame", [[xc - 0.07, 3.47, z], [xc - 0.05, 3.6, z], [xc + 0.05, 3.6, z], [xc + 0.07, 3.47, z]], 0.012);
    });
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right door" : "left door", () => {
        const rim = arch(w + 0.012, E.boothFoot, 10), leaf = arch(0.255, E.boothFoot + 0.05, 8);
        web(m, "boothFrame", s, rim, hw - 0.05, hw + 0.02);
        relief(m, "booth", s, leaf, hw + 0.02, hw + 0.045);
        patch(m, "boothGrey", s, hw + 0.046, s > 0 ? xc - 0.17 : -xc - 0.17, s > 0 ? xc + 0.17 : -xc + 0.17, E.boothFoot + 0.1, 1.95);
        // the arched window in its frame
        const pane = (r: number): Ring => [[xc - r, 2.83 - (r - 0.12)], [xc + r, 2.83 - (r - 0.12)], ...arc(xc, 3.13, r, 0, Math.PI, 6)];
        relief(m, "boothGrey", s, pane(0.155), hw + 0.045, hw + 0.056);
        relief(m, "pane", s, pane(0.12), hw + 0.056, hw + 0.062);
        for (const y of [1.45, 2.95]) lug(m, "rail", s, x0 + 0.02, x0 + 0.13, y - 0.05, y + 0.05, hw + 0.02, hw + 0.06);
        lug(m, "rail", s, xc + 0.05, xc + 0.2, 2.085, 2.115, hw + 0.045, hw + 0.09);
      });
    m.scope("railings", () => {
      for (const s of [-1, 1])
        for (const x of [x0 - 0.03, x1 + 0.03]) {
          wire(m, "rail", [[x, 2.46, s * (hw - 0.06)], [x, 2.46, s * 1.2], [x, 2.38, s * 1.27], [x, 1.48, s * 1.27], [x, 1.4, s * 1.2], [x, 1.4, s * (hw - 0.06)]], 0.022);
        }
    });
    m.scope("outer wall", () => {
      // the handbrake's casing under its little roof, its spindle down to the headstock, the vent and the marker strips
      const bow: Ring = [[x1 - 0.01, -0.36], ...arc(x1 - 0.01, 0, 0.36, -Math.PI / 2, Math.PI / 2, 6).slice(1, -1).map(([x, z]): [number, number] => [x1 - 0.01 + (x - x1 + 0.01) * 0.6, z]), [x1 - 0.01, 0.36]];
      const ring = [...bow].reverse();
      m.prism("boothGrey", ring, 2.3, 2.66);
      m.cap("boothGrey", ring, 2.3, false);
      const eaves = ring.map(([x, z]): [number, number] => [x + 0.015, z * 1.04]);
      m.cap("frameEdge", eaves, 2.655, false);
      m.loft("frameEdge", eaves, 2.655, ring.map(([x, z]): [number, number] => [x1 + (x - x1) * 0.55, z * 0.8]), 2.72);
      m.rod("frameEdge", [x1 + 0.08, 1.2, 0], [x1 + 0.08, 2.31, 0], 0.03, 6);
      block(m, "boothFrame", x1 - 0.01, x1 + 0.012, 2.86, 3.08, -0.5, -0.14);
      for (const z of [-0.42, -0.32, -0.22]) m.facets("booth", [[x1 + 0.016, 2.88, z - 0.025], [x1 + 0.016, 2.88, z + 0.025], [x1 + 0.016, 3.06, z + 0.025], [x1 + 0.016, 2.88, z - 0.025], [x1 + 0.016, 3.06, z + 0.025], [x1 + 0.016, 3.06, z - 0.025]], [1, 0, 0]);
      for (const y of [1.5, 1.78]) block(m, "letter", x1 - 0.01, x1 + 0.008, y, y + 0.07, -0.7, 0.7);
    });
  });
}

/** The brake gear on the bogie's top between the booth and the turntable: tanks, the valve block, the change-over plates. */
function brakeGear(m: MeshBuilder): void {
  const tube = (x: number, y: number, z0: number, z1: number, r: number, n: number) => {
    const ring = ngon(n, r, 0, x, y), end = ngon(n, r * 0.7, 0, x, y), e = r * 0.35;
    m.sweep("tank", "z", ring, z0 + e, ring, z1 - e, false);
    for (const [z, g] of [[z0, -1], [z1, 1]] as const) {
      m.sweep("tank", "z", ring, z - g * e, end, z, false);
      const pts: Vec3[] = [];
      for (let i = 1; i < n - 1; i++) for (const k of [0, i, i + 1]) pts.push([end[k]![0], end[k]![1], z]);
      m.facets("tank", pts, [0, 0, g]);
    }
  };
  m.scope("brake gear", () => {
    m.scope("tanks", () => {
      tube(11.42, 1.53, -0.72, 0.72, 0.27, 12);
      for (const z of [-0.35, 0.35]) {
        block(m, "frameEdge", 11.28, 11.56, 1.15, 1.32, z - 0.03, z + 0.03);
      }
      m.sweep("frameEdge", "z", ngon(12, 0.275, 0, 11.42, 1.53), -0.05, ngon(12, 0.275, 0, 11.42, 1.53), 0.05, false);
      tube(11.0, 1.39, -0.15, 0.62, 0.14, 8);
      tube(10.98, 1.72, -0.1, 0.55, 0.08, 6);
    });
    m.scope("valves", () => {
      for (const z of [0.24, 0.4]) {
        block(m, "frameEdge", 10.84, 10.9, 1.14, 1.86, z - 0.035, z + 0.035);
        m.rod("frameEdge", [10.86, 1.62, z], [10.5, 1.17, z], 0.02, 4);
      }
      block(m, "tank", 10.5, 10.72, 1.15, 1.48, -0.5, -0.26);
      m.prism("tank", ngon(8, 0.09, 0, 10.61, -0.38), 1.47, 1.62);
      block(m, "frame", 10.3, 10.46, 1.15, 1.45, 0.3, 0.62);
      wire(m, "frameEdge", [[10.6, 1.56, -0.3], [10.6, 1.56, 0.1], [10.85, 1.56, 0.2], [10.98, 1.56, 0.2]], 0.018);
      wire(m, "frameEdge", [[11.15, 1.28, 1.02], [10.38, 1.28, 1.02], [10.3, 1.28, 0.6]], 0.018);
      m.rod("frameEdge", [11.55, 1.35, -1.12], [11.55, 1.35, 1.12], 0.018, 4, false);
    });
    m.scope("change-over plates", () => {
      for (const s of [-1, 1]) {
        lug(m, "red", s, 11.38, 11.72, 1.24, 1.55, 1.14, 1.17, true);
        lug(m, "frameEdge", s, 11.52, 11.58, 1.17, 1.26, 1.1, 1.165, true);
        patch(m, "letter", s, 1.17, s * 11.55 - 0.145, s * 11.55 + 0.145, 1.265, 1.525);
        wire(m, "red", [[11.55, 1.38, s * 1.17], [11.55, 1.38, s * 1.215], [11.68, 1.5, s * 1.215], [11.76, 1.55, s * 1.215]], 0.022);
      }
    });
    m.scope("hose", () => {
      // the brake hose to the girder, its red coupling hanging by the springs
      const z = -1.37;
      wire(m, "hose", [[10.75, 1.25, -1.2], [10.6, 1.1, z], [10.35, 0.87, z], [10.05, 0.77, z], [9.75, 0.86, z], [9.5, 1.12, z], [9.3, 1.37, -1.33], [9.1, 1.41, -1.25]], 0.028);
      m.rod("red", [10.08, 0.776, z], [9.92, 0.77, z], 0.045, 4);
      m.rod("red", [10.68, 1.18, -1.3], [10.6, 1.1, z], 0.038, 4);
    });
  });
}

function bogieSigns(m: MeshBuilder, s: number): void {
  const P = UAAI.pivot, z = 1.165, L = "letter";
  // the end stands right of the side seen from s = +1 and left of it from s = -1
  const at = (d: number, w: number) => s * (P + d) - w / 2;
  m.scope("lettering", () => {
    smallText(m, L, s, z, at(2.6, 0.25), 1.0, "R 80m", 0.065, 0.042);
  });
}

function bogie(m: MeshBuilder): void {
  m.bogie(() => {
    for (const a of UAAI.axles) m.scope("wheelset", () => wheelset(m, UAAI.pivot + a));
    for (const s of [1, -1]) m.scope(s > 0 ? "right frame" : "left frame", () => {
      sideFrame(m, s);
      bogieSigns(m, s);
    });
    bogieMiddle(m);
    headstock(m);
    booth(m);
    brakeGear(m);
  });
}

// ---------------------------------------------------------------------------
// The girder: a gooseneck at each end, the well between them

/** A plate bent along the (x, y) points, its face up (g = 1) or down (g = -1), and its two edges, t thick behind the face. */
function strip(m: MeshBuilder, mat: string, pts: Ring, hw: number, t: number, g: number): void {
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    const P = (q: readonly [number, number], dy: number, z: number): Vec3 => [q[0], q[1] - g * dy, z];
    const n: Vec3 = [(a[1] - b[1]) * g * Math.sign(b[0] - a[0]), Math.abs(b[0] - a[0]) * g, 0];
    m.facets(mat, [P(a, 0, -hw), P(b, 0, -hw), P(b, 0, hw), P(a, 0, -hw), P(b, 0, hw), P(a, 0, hw)], n);
    for (const s of [-1, 1]) {
      // the edge thickens with the slope, so it keeps its width where the plate falls
      const thick = (j: number): number => {
        const u = pts[Math.max(0, j - 1)]!, v = pts[Math.min(pts.length - 1, j + 1)]!;
        return t * Math.hypot(1, Math.min(2, Math.abs((v[1] - u[1]) / (v[0] - u[0]))));
      };
      const k = thick(i - 1), l = thick(i);
      m.facets(mat, [P(a, 0, s * hw), P(b, 0, s * hw), P(b, l, s * hw), P(a, 0, s * hw), P(b, l, s * hw), P(a, k, s * hw)], [0, 0, s]);
      m.facets(mat, [P(a, k, s * hw), P(b, l, s * hw), P(b, l, s * (hw - 0.11)), P(a, k, s * hw), P(b, l, s * (hw - 0.11)), P(a, k, s * (hw - 0.11))], [-n[0], -n[1], 0]);
    }
  }
}

function gooseneck(m: MeshBuilder): void {
  const E = UAAI, hw = E.web;
  const edge = (pts: Ring, t: number): Ring => pts.map(([x, y]): [number, number] => [x, y + t]);
  m.scope("webs", () => {
    for (const s of [-1, 1]) {
      const pair = (a: Ring, b: Ring) => {
        for (let i = 1; i < a.length; i++) {
          const q = [a[i - 1]!, a[i]!, b[i]!, b[i - 1]!];
          for (const [z, n] of [[hw, s], [hw - 0.04, -s]] as const) m.facets("body", [0, 1, 2, 0, 2, 3].map((k): Vec3 => [q[k]![0], q[k]![1], s * z]), [0, 0, n]);
        }
      };
      pair([[8.3, 1.82], ...edge(NECK_TOP, 0)].map(([x, y]): [number, number] => [x, y - 0.012]), [[8.3, 1.415], ...edge(NECK_FOOT, 0)].map(([x, y]): [number, number] => [x, y + 0.012]));
      // the web drawn in to the well's own, behind the corner plate
      const z = (k: number) => s * (k ? E.wellWeb : hw);
      m.facets("body", [[4.0, 0.89, z(0)], [4.0, 0.245, z(0)], [3.62, 0.245, z(1)], [4.0, 0.89, z(0)], [3.62, 0.245, z(1)], [3.62, 0.89, z(1)]], [-0.2, 0, s]);
      m.facets("body", [[4.0, 0.245, z(0)], [3.62, 0.245, z(1)], [4.0, 0.245, z(1)]], [0, -1, 0]);
    }
  });
  m.scope("top plate", () => {
    const t = NECK_TOP;
    // its foot runs in under the deck
    strip(m, "slope", [...t, [3.95, 0.893]], E.plate, 0.03, 1);
    // over the bogie: a plate with four openings
    block(m, "bodyEdge", 5.5, 6.9, E.top - 0.03, E.top, -E.plate, E.plate);
    for (const [a, b] of [[7.35, 7.55], [8.1, 8.3]] as const) block(m, "bodyEdge", a, b, E.top - 0.029, E.top - 0.001, -1.0, 1.0);
    for (const s of [-1, 1]) block(m, "bodyEdge", 6.9, 8.3, E.top - 0.03, E.top, ...side(s, 0.98, E.plate));
    block(m, "bodyEdge", 6.9, 8.3, E.top - 0.03, E.top, -0.32, 0.32);
    for (const s of [-1, 1]) block(m, "hollow", 6.9, 8.3, 1.36, E.top - 0.02, ...side(s, 0.3, 0.33));
  });
  m.scope("foot plate", () => {
    // the girder's floor, seen through the openings
    m.facets("hollow", [[6.85, 1.41, -1.19], [8.35, 1.47, -1.19], [8.35, 1.47, 1.19], [6.85, 1.41, -1.19], [8.35, 1.47, 1.19], [6.85, 1.41, 1.19]], [0, 1, 0]);
    for (const [x, g] of [[6.85, 1], [8.35, -1]] as const) m.facets("hollow", [[x, 1.44 - g * 0.03, -1.19], [x, 1.8, -1.19], [x, 1.8, 1.19], [x, 1.44 - g * 0.03, -1.19], [x, 1.8, 1.19], [x, 1.44 - g * 0.03, 1.19]], [g, 0, 0]);
    const f: Ring = [[8.3, 1.415], ...NECK_FOOT];
    strip(m, "body", f.map(([x, y]): [number, number] => [x, y - 0.012]), 1.29, 0.032, -1);
    m.facets("body", [[4, 0.223, -1.29], [4, 0.25, -1.29], [4, 0.25, 1.29], [4, 0.223, -1.29], [4, 0.25, 1.29], [4, 0.223, 1.29]], [-1, 0, 0]);
  });
  m.scope("end box", () => {
    const plan = (w: number, x1: number, wide: number, x0 = 8.24): Ring => [[x0, -wide], [8.62, -w], [x1, -w], [x1, w], [8.62, w], [x0, wide]];
    const ring = (r: Ring): Ring => [...r].reverse();
    m.prism("body", ring(plan(E.box - 0.03, E.end - 0.02, hw - 0.01, 8.26)), 1.42, E.top - 0.025, false);
    m.prism("bodyEdge", ring(plan(E.plate, E.end, E.plate)), E.top - 0.026, E.top + 0.003);
    m.cap("bodyEdge", ring(plan(E.plate, E.end, E.plate)), E.top - 0.026, false);
    m.prism("bodyEdge", ring(plan(E.box, E.end + 0.03, hw + 0.04)), 1.395, 1.425);
    m.cap("bodyEdge", ring(plan(E.box, E.end + 0.03, hw + 0.04)), 1.395, false);
    // the lightening holes of the end wall, its red reflectors, the brake pipe's box
    const disc = (mat: string, z: number, y: number, r: number, x: number, n: number) => {
      const q = ngon(n, r, 0, z, y);
      const pts: Vec3[] = [];
      for (let i = 1; i < n - 1; i++) for (const k of [0, i, i + 1]) pts.push([x, q[k]![1], q[k]![0]]);
      m.facets(mat, pts, [1, 0, 0]);
    };
    for (const [z, r] of [[-0.62, 0.115], [-0.2, 0.085], [0.2, 0.085], [0.62, 0.115]] as const) disc("hollow", z, 1.61, r, E.end - 0.016, 10);
    for (const z of [-1.12, 1.12]) disc("red", z, 1.62, 0.055, E.end - 0.016, 6);
    block(m, "bodyEdge", E.end - 0.03, E.end + 0.05, 1.66, 1.75, -0.06, 0.06);
    m.rod("bodyEdge", [E.end + 0.02, 1.4, 0], [E.end + 0.02, 1.67, 0], 0.014, 5);
    // the slides that ride on the turntable's ring
    for (const s of [-1, 1]) {
      block(m, "frame", E.pivot - 0.16, E.pivot + 0.08, 1.285, 1.4, ...side(s, 0.94, 1.11));
      stud(m, "red", s, 8.9, 1.47, 0.045, E.box - 0.035, E.box + 0.01, 8);
    }
  });
  m.scope("stakes", () => {
    for (const s of [-1, 1])
      for (const x of E.stakes) {
        // a rolled channel, open outward, in its socket on the web
        block(m, "bodyEdge", x - 0.045, x + 0.045, 1.58, E.stakeTop, ...side(s, 1.285, 1.34));
        patch(m, "frame", s, 1.337, s * x - 0.028, s * x + 0.028, 1.75, E.stakeTop - 0.01);
        lug(m, "bodyEdge", s, x - 0.065, x + 0.065, 1.57, 1.75, hw - 0.01, 1.362);
      }
  });
  m.scope("hooks and rings", () => {
    for (const z of [-1.2, 1.2]) wire(m, "body", [[5.08, 1.72, z], [5.03, 1.85, z], [4.94, 1.87, z], [4.89, 1.81, z]], 0.03);
    for (const z of [-1.0, 0, 1.0]) block(m, "underDark", 4.4, 4.475, 1.09, 1.13, z - 0.05, z + 0.05);
    for (const s of [-1, 1]) web(m, "bodyEdge", s, [[4.02, 0.88], [4.14, 0.9], [4.14, 1.03], [4.05, 1.03]], 1.26, 1.32);
  });
}

function well(m: MeshBuilder): void {
  const E = UAAI, L = E.well;
  m.scope("well", () => {
    m.scope("girder", () => {
      block(m, "body", -3.99, 3.99, E.foot + 0.005, E.deck - 0.035, -E.wellWeb, E.wellWeb);
      for (const s of [-1, 1]) block(m, "bodyEdge", -3.7, 3.7, E.foot - 0.005, E.foot + 0.025, ...side(s, 1.0, 1.225));
    });
    m.scope("deck", () => {
      block(m, "deckEdge", -L, L, E.deck - 0.04, E.deck - 0.004, -E.deckHw, E.deckHw);
      // the floor between the edge plates, and its cross strips
      for (let i = 0; i < 4; i++) block(m, "deck", -3.7 + i * 1.86, -3.7 + i * 1.86 + 1.82, E.deck - 0.02, E.deck, -1.06, 1.06);
    });
    m.scope("stake pockets", () => {
      for (const s of [-1, 1])
        for (const x of E.pockets) {
          lug(m, "slope", s, x - 0.075, x + 0.075, 0.62, 0.845, E.wellWeb - 0.01, 1.355);
          patch(m, "hollow", s, 1.355, s * x - 0.025, s * x + 0.025, 0.69, 0.76);
        }
    });
    m.scope("rings", () => {
      for (const s of [-1, 1]) for (const x of [-2.4, 2.4]) relief(m, "bodyEdge", s, [[x - 0.05, 0.62], [x - 0.03, 0.53], [x + 0.03, 0.53], [x + 0.05, 0.62]], E.wellWeb - 0.005, E.wellWeb + 0.045);
    });
  });
}

/** The loading diagrams on the right-hand neck: the wagon's outline with a load of `t` tonnes on `len` metres. */
function diagram(m: MeshBuilder, s: number, u: number, y: number, label: string, load: number): void {
  const z = UAAI.web, L = "letter", t = 0.009;
  const pts: Ring = [[u, y + 0.05], [u + 0.09, y + 0.05], [u + 0.12, y], [u + 0.24, y], [u + 0.27, y + 0.05], [u + 0.36, y + 0.05]];
  for (let i = 1; i < pts.length; i++) line(m, L, s, z, pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], t);
  patch(m, L, s, z, u + 0.18 - load / 2, u + 0.18 + load / 2, y + 0.008, y + 0.035);
  smallText(m, "ochre", s, z, u + 0.08, y + 0.062, label, 0.036, 0.021);
}

function girderSigns(m: MeshBuilder, s: number): void {
  const E = UAAI, z = E.web, L = "letter";
  m.scope("running number", () => {
    const [code, country, type, serial] = UAAI_NUMBER.split(" ") as [string, string, string, string];
    sideText(m, L, s, z, -7.26, 1.655, code, 0.09, 0.046);
    sideText(m, L, s, z, -7.11, 1.655, country, 0.09, 0.046);
    sideText(m, L, s, z, -6.79, 1.655, `${type} ${serial}`, 0.09, 0.036);
    sideText(m, L, s, z, -7.26, 1.49, "CZ-\u010cDC", 0.1, 0.052);
    line(m, L, s, z, -7.25, 1.473, -7.14, 1.473, 0.011);
    sideText(m, L, s, z, -6.79, 1.525, "Uaai", 0.09, 0.044);
  });
  m.scope("load table", () => {
    const u = -6.24, c = 0.155;
    table(m, L, s, z, u, u + 3 * c, 1.58, 1.755, [u + c, u + 2 * c], [1.668], 0.009);
    for (const [i, t] of ["A", "B", "C"].entries()) smallText(m, L, s, z, u + i * c + 0.055, 1.685, t, 0.055, 0.04);
    for (const [i, t] of ["97.0", "117.0", "120.0"].entries()) smallText(m, L, s, z, u + i * c + 0.016, 1.597, t, 0.055, i ? 0.021 : 0.026);
    for (const g of [0, 0.225]) line(m, L, s, z, u + 0.02 + g, 1.435, u + 0.02 + g, 1.525, 0.01);
    line(m, L, s, z, u + 0.02, 1.445, u + 0.245, 1.445, 0.01);
    sideText(m, L, s, z, u + 0.045, 1.465, "8.0m", 0.055, 0.033);
  });
  m.scope("weights", () => {
    table(m, L, s, z, -5.53, -5.3, 1.53, 1.7, [], [1.615], 0.009);
    smallText(m, L, s, z, -5.515, 1.635, "63910", 0.055, 0.03);
    smallText(m, L, s, z, -5.515, 1.55, "2x30.0t", 0.05, 0.022);
    smallText(m, L, s, z, -5.45, 1.415, "26.68m", 0.06, 0.03);
    for (const g of [-5.53, -5.18]) line(m, L, s, z, g, 1.405, g, 1.485, 0.01);
    // may not pass a hump: the crossed-out curve
    for (const g of [-1, 1]) {
      line(m, L, s, z, -5.0 + g * 0.09, 1.25, -5.0 + g * 0.02, 1.34, 0.011);
      line(m, L, s, z, -5.0 + g * 0.12, 1.26, -5.0 + g * 0.045, 1.3, 0.01);
      line(m, L, s, z, -5.0 + g * 0.045, 1.25, -5.0 + g * 0.11, 1.315, 0.01);
    }
  });
  m.scope("notices", () => {
    // the notice about pusher engines, in ochre on brown, and the card behind its wire grid
    patch(m, "notice", s, z, -8.24, -7.9, 1.45, 1.74);
    for (let i = 0; i < 7; i++) patch(m, "ochre", s, z + 0.003, -8.22 + 0.01 * (i % 3), -7.93 - 0.02 * (i % 2), 1.465 + i * 0.039, 1.483 + i * 0.039);
    sideBlock(m, "bodyEdge", s, -7.84, -7.54, 1.47, 1.73, z - 0.01, z + 0.022);
    patch(m, "card", s, z + 0.022, -7.78, -7.6, 1.53, 1.67);
    for (const d of [0, 1, 2]) for (const g of [-1, 1]) line(m, "letter", s, z + 0.025 + (g > 0 ? 0.003 : 0), -7.76 + d * 0.05, g > 0 ? 1.54 : 1.66, -7.72 + d * 0.05 + 0.03, g > 0 ? 1.66 : 1.54, 0.005);
    patch(m, "letter", s, z, -6.48, -6.33, 1.405, 1.515);
    for (const g of [-1, 1]) m.facets("frame", ([[-6.405, 1.43], [-6.405 + g * 0.05, 1.495], [-6.405, 1.495]] as const).map(([u, y]): Vec3 => [s * u, y, s * (z + 0.007)]), [0, 0, s]);
    for (const u of [-6.74, 5.9]) {
      patch(m, L, s, z, u - 0.04, u + 0.04, 1.43, 1.445);
      m.facets(L, ([[u - 0.018, 1.385], [u + 0.018, 1.385], [u, 1.415]] as const).map(([a, y]): Vec3 => [s * a, y, s * (z + 0.004)]), [0, 0, s]);
    }
  });
  m.scope("loading diagrams", () => {
    diagram(m, s, 5.78, 1.66, "8m-110t", 0.11);
    diagram(m, s, 6.24, 1.66, "3m-85t", 0.07);
  });
  m.scope("revision table", () => {
    smallText(m, L, s, z, 6.98, 1.5, "17.91m", 0.045);
    for (const [y, a, b] of [[1.67, 6.86, 7.2], [1.6, 6.86, 7.22]] as const) for (let u = a; u < b - 0.05; u += 0.075) patch(m, L, s, z, u, u + 0.055, y, y + 0.022);
    table(m, "ochre", s, z, 7.56, 7.98, 1.6, 1.7, [7.665, 7.77, 7.875], [1.65], 0.007);
    table(m, L, s, z, 8.0, 8.22, 1.57, 1.63, [8.04, 8.13], [], 0.007);
    smallText(m, L, s, z, 8.05, 1.583, "REV", 0.033, 0.019);
  });
  // the ends' letters: A at the rear, B at the front
  m.scope("end letters", () => {
    for (const g of [-1, 1]) sideText(m, L, s, E.box - 0.03, g * 8.86 - 0.04, 1.58, g * s < 0 ? "A" : "B", 0.1, 0.08);
  });
}

// ---------------------------------------------------------------------------
// The loads on the well deck (docs/models/loads.md)

/** A power transformer as goods, one unit in two steps: its ribbed tank on bearers, then its fittings and the lashings. */
function transformer(m: MeshBuilder, step: Step): void {
  const y0 = UAAI.deck;
  const X0 = -3.0, X1 = 2.9, W = 0.95, top = 3.5;
  step(0, () => m.scope("tank", () => {
    for (const x of [-2.6, -0.95, 0.75, 2.4]) block(m, "loadBark", x - 0.14, x + 0.14, y0 + 0.005, y0 + 0.16, -1.24, 1.24);
    for (const z of [-0.72, 0.72]) block(m, "loadSteelDark", X0 - 0.12, X1 + 0.12, y0 + 0.155, y0 + 0.3, z - 0.12, z + 0.12);
    block(m, "loadBoxGrey", X0, X1, y0 + 0.28, top, -W, W);
    // the ribs, the belt and the bolted cover
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) block(m, "radiator", X0 + 0.15 + i * 0.7 - 0.03, X0 + 0.15 + i * 0.7 + 0.03, y0 + 0.3, top - 0.05, ...side(s, W - 0.01, W + 0.09));
    for (const e of [X0, X1]) for (const z of [-0.6, 0, 0.6]) block(m, "radiator", Math.min(e, e + Math.sign(e) * 0.08), Math.max(e, e + Math.sign(e) * 0.08), y0 + 0.3, top - 0.05, z - 0.03, z + 0.03);
    block(m, "loadSteelDark", X0 - 0.1, X1 + 0.1, top - 0.055, top + 0.03, -W - 0.1, W + 0.1);
    block(m, "loadBoxGrey", X0 + 0.12, X1 - 0.12, top + 0.02, top + 0.11, -W + 0.1, W - 0.1);
  }));
  step(1, () => {
    m.scope("radiators", () => {
      for (const s of [-1, 1])
        for (const xc of [-1.55, 1.45]) {
          for (let i = 0; i < 9; i++) lug(m, "radiator", s, xc - 0.72 + i * 0.18 - 0.03, xc - 0.72 + i * 0.18 + 0.03, 1.45, 3.1, 1.12, 1.4);
          for (const y of [1.5, 3.05]) {
            m.rod("loadSteelDark", [xc - 0.84, y, s * 1.16], [xc + 0.84, y, s * 1.16], 0.055, 6);
            for (const d of [-0.5, 0.5]) m.rod("loadSteelDark", [xc + d, y, s * (W - 0.01)], [xc + d, y, s * 1.16], 0.05, 4, false);
          }
        }
    });
    m.scope("conservator", () => {
      const ring = (r: number) => ngon(12, r, 0, -0.58, 4.12);
      m.sweep("loadBoxGrey", "x", ring(0.27), -2.75, ring(0.27), -0.35, false);
      for (const [x, g] of [[-2.75, -1], [-0.35, 1]] as const) m.sweep("radiator", "x", ring(0.29), x - g * 0.02, ring(0.24), x + g * 0.05);
      for (const x of [-2.3, -0.8]) block(m, "loadSteelDark", x - 0.05, x + 0.05, top + 0.1, 3.95, -0.78, -0.38);
      m.rod("loadSteelDark", [-1.5, 3.88, -0.58], [-1.1, top + 0.1, -0.2], 0.04, 6);
    });
    m.scope("bushings", () => {
      for (const x of [0.35, 1.25, 2.15]) {
        // the high-voltage bushings: a turret, the sheds and the cap
        m.prism("loadBoxGrey", ngon(8, 0.24, 0, x, 0.3), top + 0.1, 3.84);
        for (let k = 0; k < 5; k++) m.loft("bushing", ngon(8, 0.155 - k * 0.012, 0, x, 0.3), 3.83 + k * 0.13, ngon(8, 0.085 - k * 0.005, 0, x, 0.3), 3.83 + (k + 1) * 0.13, false);
        m.prism("loadSteel", ngon(6, 0.07, 0, x, 0.3), 4.47, 4.6);
      }
      for (const x of [0.6, 1.25, 1.9]) {
        m.loft("bushing", ngon(6, 0.09, 0, x, -0.55), top + 0.1, ngon(6, 0.05, 0, x, -0.55), 3.95);
      }
    });
    m.scope("cabinet", () => {
      block(m, "loadBoxGrey", X1 + 0.07, X1 + 0.34, 1.5, 2.5, -0.5, 0.1);
      block(m, "loadSteelDark", X1 + 0.33, X1 + 0.35, 1.56, 2.44, -0.44, 0.04);
      block(m, "letter", X0 - 0.03, X0 + 0.01, 2.2, 2.5, 0.1, 0.5);
    });
    m.scope("lashings", () => {
      // chains from the tank's lugs down to the deck's corners, a tensioner on each
      for (const e of [-1, 1]) for (const s of [-1, 1]) {
        const a: Vec3 = [e < 0 ? X0 + 0.01 : X1 - 0.01, 2.75, s * 0.86], b: Vec3 = [e * 3.86, y0 + 0.01, s * 1.2];
        const at = (t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        m.rod("loadDark", a, b, 0.022);
        m.rod("red", at(0.62), at(0.78), 0.042, 6);
        block(m, "loadSteelDark", Math.min(a[0], a[0] + e * 0.1), Math.max(a[0], a[0] + e * 0.1), 2.68, 2.84, s * 0.86 - 0.04, s * 0.86 + 0.04);
      }
    });
  });
}

/** Stakes set into the well's pockets for a long load, and a pair of straps over it: the height of `over` at z. */
function pocketStakes(m: MeshBuilder, mat: string, top: number): void {
  for (const s of [-1, 1]) for (const x of UAAI.pockets) block(m, mat, x - 0.04, x + 0.04, UAAI.deck + 0.003, top, ...side(s, 1.275, 1.34));
}

/** The steel tubes' centres (z, y over the deck) in fill order: three on the bolsters, two above. */
const TUBES: ReadonlyArray<readonly [number, number]> = [[-0.82, 0.56], [0, 0.56], [0.82, 0.56], [-0.41, 0.56 + 0.41 * Math.sqrt(3)], [0.41, 0.56 + 0.41 * Math.sqrt(3)]];

function loads(c: Wagon): void {
  const m = c.m, D = UAAI.deck, L = 3.9;
  const floor: Vec3 = [0, D, 0];
  loadPart(m, ["goods"], floor, (step) => m.scope("transformer", () => transformer(m, step)), { steps: 2 });
  // steel: five tubes 0.8 m across on two bolsters, three below and two above
  itemLoadPart(m, ["steel"], floor, TUBES.length, (item) => m.scope("steel tubes", () => TUBES.forEach(([z, y], k) => item(k, () => {
    if (k === 0) {
      for (const x of [-2.5, 2.5]) block(m, "loadBark", x - 0.15, x + 0.15, D + 0.005, D + 0.165, -1.26, 1.26);
      pocketStakes(m, "bodyEdge", 2.3);
    }
    c.tube(k % 2 ? "loadSteel" : "loadSteelDark", "loadDark", -L, L, z, D + y, 0.4, 0.035, 16);
  }))));
  // wood: a pile of 18 logs in four layers between the pockets' stakes
  itemLoadPart(m, ["wood"], floor, 18, (item) => m.scope("logs", () => {
    let n = 0;
    [6, 5, 4, 3].forEach((count, layer) => {
      for (let k = 0; k < count; k++) {
        const z = (k - (count - 1) / 2) * 0.42, y = D + 0.005 + 0.21 * Math.cos(Math.PI / 8) + layer * 0.364, j = n % 5, first = n === 0;
        item(n++, () => {
          if (first) pocketStakes(m, "bodyEdge", 2.35);
          c.logX(j % 2 ? "loadBark" : "loadBarkDark", -L + j * 0.04, L - ((j * 3) % 5) * 0.04, z, y, 0.21, 8, "loadLogEnd");
        });
      }
    });
  }));
  // sawn lumber: two bundles along, two across, three high; cement: eight pallets along, two across
  lumberLoadPart(m, floor, -L, L, -1.24, 1.24, D, { rows: 2, across: 2, high: 3, h: 0.8 });
  cementLoadPart(m, floor, -L, L, -1.24, 1.24, D, { rows: 8, across: 2, tiers: 4 });
}

// ---------------------------------------------------------------------------
// The builders

/** The low loader: the girder with its well, two five-axle bogies with their booths, and its loads. */
export function heavyWagon(): MeshBuilder {
  const c = new Wagon(PALETTE, 0);
  const m = c.m;
  m.scope("girder", () => {
    m.scope("front gooseneck", () => gooseneck(m));
    m.scope("rear gooseneck", () => m.turned(0, () => gooseneck(m)));
    well(m);
    for (const s of [1, -1]) m.scope(s > 0 ? "right lettering" : "left lettering", () => girderSigns(m, s));
  });
  m.scope("front bogie", () => bogie(m));
  m.scope("rear bogie", () => m.turned(0, () => bogie(m)));
  loads(c);
  return m;
}

/** The low loader from afar: the goosenecks and the well, two dark bogies, the booths with their panes, the loads. */
export function heavyWagonLod(): MeshBuilder {
  const E = UAAI, D = E.deck;
  const neck = (e: number): LodPart => ({ draw: (m) => m.scope(e > 0 ? "front gooseneck" : "rear gooseneck", () => {
    const at = (p: Ring): Ring => (e > 0 ? p : p.map(([x, y]): [number, number] => [-x, y]));
    zSweep(m, "body", at([[5.3, 1.2], [E.end, 1.41], [E.end, E.top], [5.3, E.top]]), 1.28, [0, 1, 2]);
    zSweep(m, "body", at([[4.28, 0.25], [5.3, 1.2], [5.3, E.top], [4.28, D]]), 1.28, [0, 2]);
  }) });
  const booths: LodPart = { draw: (m) => m.scope("booths", () => {
    for (const e of [-1, 1]) {
      const [a, b] = e > 0 ? E.booth : [-E.booth[1], -E.booth[0]];
      lodBlock(m, a!, b!, 1.18, 3.42, -E.boothHw, E.boothHw, { side: "booth", top: "booth" });
    }
  }) };
  const panes: LodPart = { draw: (m) => m.scope("booth panes", () => lodPanels(m, LOD_GLASS, [[12.13, 12.4, 2.83, 3.25], [-12.4, -12.13, 2.83, 3.25]], E.boothHw + 0.03)) };
  // the bogies stand out past the girder, so they close on top too
  const bogies: LodPart = { draw: (m) => m.scope("running gear", () => {
    for (const e of [-1, 1]) {
      const [inner, outer] = [e * (E.pivot - 3.75), e * E.beam];
      zSweep(m, "bogie", [[inner + e * 0.35, 0.08], [outer - e * 0.5, 0.08], [outer, 1.18], [inner, 1]], 1.2, [1, 2, 3]);
    }
  }) };
  return freightWagonLod({
    palette: { ...WAGON_PALETTE, ...PALETTE },
    shells: [],
    parts: [
      neck(1), neck(-1),
      { draw: (m) => m.scope("well", () => lodBlock(m, -4.28, 4.28, 0.25, D, -1.28, 1.28, { side: "body", end: false, top: "deck" })) },
      bogies,
      booths, panes,
      loadLodPart(["goods"], D, roofBoxPart(0, "loadBoxGrey", -3, 2.9, 1.2, 1.05, D, 3.6)),
      loadLodPart(["steel"], D, roofBoxPart(0, "loadSteel", -3.9, 3.9, 1.22, 0.81, D, D + 1.67)),
      loadLodPart(["wood"], D, roofBoxPart(0, "loadBark", -3.9, 3.9, 1.26, 0.63, D, D + 0.42 + 3 * 0.364)),
      loadLodPart(["lumber"], D, roofBoxPart(0, "loadLumber", -3.9, 3.9, 1.24, 1.24, D, D + 2.7)),
      loadLodPart(["cement"], D, roofBoxPart(0, "loadCement", -3.9, 3.9, 1.24, 1.24, D, D + 0.14 + 4 * 0.12)),
    ],
  });
}
