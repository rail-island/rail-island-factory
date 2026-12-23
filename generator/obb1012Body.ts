// The body of the OBB 1012 (obb1012.ts), measured on photographs of the three
// locomotives (assets/obb-1012/SOURCES.md, "Measurements"): a blunt nose, almost
// upright to the lamps and leaning 30 degrees back above them, with wide rounded
// corners; one low windscreen under a deep dark grey brow; the OBB emblem and the
// number on the nose; lamp clusters set in the red band; sides upright to the
// shoulder and leaning in over it, carrying a slatted panel in the two colours of
// the livery, a row of roof grilles and one entrance door, at the end on the
// viewer's left. Metres, +X forward, +Y up, +Z right.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { drawCabFace, type SeriesCabFace } from "./seriesCab.ts";
import type { CabNose, NoseQuery, Pt } from "./cabNose.ts";
import { letters, wordWidth } from "./letters.ts";

/** The nose's tip and how far back of it the face meets the straight body. */
export const TIP = 9.22, JOIN = 2.8;
/** The body's foot, its shoulder (upright below, leaning in above) and its half width. */
export const FOOT = 1.285, SHOULDER = 3.425, HALF = 1.5;
/** The half width by height: the shoulder, the ridge where the white ends, the crown. */
export const SECTION: Pt[] = [[FOOT, HALF], [SHOULDER, HALF], [4.02, 1.02], [4.17, 0.86], [4.25, 0.6]];
const RIDGE = 4.02, CROWN = 4.25;

/**
 * The red sweep's edges by the distance d behind the nose's tip: from the whole height of the machine
 * room down to the band round the nose (photo-1012-001-cab-side.jpg).
 */
const RED_TOP: Pt[] = [[0, 1.94], [0.15, 1.96], [0.45, 2.05], [0.85, 2.19], [1.41, 2.367], [2.22, 2.603], [4.2, 3.184], [5.04, SHOULDER]];
const RED_FOOT: Pt[] = [[0, 1.42], [0.3, 1.45], [0.6, 1.51], [1.41, 1.68], [2.25, 1.8], [3.6, 1.893], [4.95, 1.945], [9.3, 1.945]];
export const redTop = (d: number): number => lerpTable(RED_TOP, d);
export const redFoot = (d: number): number => lerpTable(RED_FOOT, d);

/** The windscreen (half width, foot, head), a low pane in a black frame; the lamp clusters (|z| from and to, foot, head). */
export const SCREEN = { hw: 1.045, y: [2.64, 3.365] } as const;
export const LAMPS = { z: [0.455, 1.01], y: [1.72, 1.858] } as const;
/** The brow: dark grey from the ridge down to the screen's head and in a thin edge down its sides. */
const browHalf = (y: number): number => lerpTable([[2.56, 1.115], [3.42, 1.125], [3.6, 1.11], [3.75, 1.06], [3.9, 1.0], [RIDGE, 0.95]], y);
const onFace = (q: NoseQuery): boolean => Math.abs(q.u) <= 2;

/** The emblem, OBB's "Pflatsch": two hooks, each the other turned half round, on a height of 1 (1.48 wide). */
const HOOK: ReadonlyArray<readonly Pt[]> = [
  [[-0.465, 0.126], [0.56, 0.126], [0.738, 0.5], [-0.16, 0.5], [-0.3, 0.45], [-0.39, 0.33]],
  [[-0.505, -0.09], [-0.065, -0.09], [0.05, 0.05], [0.1, 0.126], [-0.465, 0.126]],
];
/** The emblem's convex pieces, h high about (cu, cv), u to the reader's right. */
export const emblem = (cu: number, cv: number, h: number): Pt[][] =>
  [1, -1].flatMap((k) => HOOK.map((p) => p.map(([u, v]): Pt => [cu + k * u * h, cv + k * v * h])));

/** A polygon as triangles of at most `size`, so a decal follows a curved skin. */
function fine(poly: readonly Pt[], size: number): Pt[] {
  const out: Pt[] = [];
  const cut = (a: Pt, b: Pt, c: Pt, depth: number): void => {
    const l = [Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(c[0] - a[0], c[1] - a[1])];
    const k = l.indexOf(Math.max(...l));
    if (l[k]! <= size || depth > 7) { out.push(a, b, c); return; }
    const [p, q, r] = k === 0 ? [a, b, c] : k === 1 ? [b, c, a] : [c, a, b];
    const mid: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    cut(p, mid, r, depth + 1);
    cut(mid, q, r, depth + 1);
  };
  for (let i = 1; i + 1 < poly.length; i++) cut(poly[0]!, poly[i]!, poly[i + 1]!, 0);
  return out;
}
const fineTris = (tris: readonly Pt[], size: number): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i + 2 < tris.length; i += 3) out.push(...fine([tris[i]!, tris[i + 1]!, tris[i + 2]!], size));
  return out;
};
const INK = { width: 0.74, weight: 0.15, gap: 0.2 };

function fittings(m: MeshBuilder, n: CabNose, number: string): void {
  const box = (w: number, h: number): Pt[] => rect(-w / 2, -h / 2, w / 2, h / 2) as Pt[];
  /** A bar between two points standing off the skin. */
  const bar = (mat: string, a: Pt, b: Pt, r: number, off: number, off2 = off, k = 5): void => {
    const at = ([lat, y]: Pt, o: number): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * o, f.p[1] + f.n[1] * o, f.p[2] + f.n[2] * o]; };
    m.rod(mat, at(a, off), at(b, off2), r, k);
  };
  m.scope("number", () => {
    const h = 0.128, w = wordWidth(number, h, INK);
    n.decal("red", fineTris(letters(number, 0.19 - w, 2.085, h, false, INK) as Pt[], 0.14), 0.013);
  });
  m.scope("emblem", () => { for (const p of emblem(0.53, 2.275, 0.365)) n.decal("red", fine(p, 0.2), 0.014); });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      const [a, b] = LAMPS.z, mid = (LAMPS.y[0] + LAMPS.y[1]) / 2;
      m.scope(s > 0 ? "right" : "left", () => {
        m.scope("housing", () => n.decal("black", fine(rect(...(s > 0 ? [a, LAMPS.y[0], b, LAMPS.y[1]] : [-b, LAMPS.y[0], -a, LAMPS.y[1]]) as [number, number, number, number]) as Pt[], 0.3), 0.006));
        // the raised lip round the housing, then two square headlamps and the tail lamp on the inner side
        m.scope("lip", () => {
          for (const y of LAMPS.y) for (const [p, q] of [[a, (a + b) / 2], [(a + b) / 2, b]] as const) bar("red", [s * p, y], [s * q, y], 0.012, 0.004, 0.004, 4);
          for (const z of [a, b]) bar("red", [s * z, LAMPS.y[0]], [s * z, LAMPS.y[1]], 0.012, 0.004, 0.004, 4);
        });
        for (const [i, z] of [0.9, 0.725].entries()) m.scope(`headlamp ${i + 1}`, () => {
          n.plate("reflector", s * z, mid, box(0.15, 0.105), 0.012, 0.03);
          n.plate("lampHead", s * z, mid, box(0.118, 0.08), 0.017, 0.008);
        });
        m.scope("tail lamp", () => n.plate("lampRed", s * 0.555, mid, box(0.115, 0.09), 0.014, 0.03));
      });
    }
  });
  m.scope("brow lamp", () => {
    n.plate("rubber", 0, 3.56, box(0.24, 0.17), 0.012, 0.04);
    n.plate("reflector", 0, 3.56, box(0.165, 0.11), 0.017, 0.01);
    n.plate("lampHead", 0, 3.555, box(0.12, 0.07), 0.021, 0.008);
  });
  // hung from the brow, the arms spread outward, the blades parked upright along the screen's sides
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      n.plate("black", s * 0.53, 3.66, box(0.1, 0.07), 0.05, 0.08);
      bar("black", [s * 0.55, 3.66], [s * 0.91, 3.1], 0.014, 0.05, 0.05, 4);
      bar("black", [s * 0.49, 3.66], [s * 0.87, 3.06], 0.01, 0.05, 0.05, 3);
      bar("black", [s * 0.98, 3.33], [s * 0.9, 3.06], 0.012, 0.035, 0.035, 4);
      bar("black", [s * 0.9, 3.06], [s * 0.92, 2.73], 0.012, 0.035, 0.035, 4);
    }
  });
  m.scope("handrails", () => {
    for (const [a, b] of [[-1.02, -0.07], [0.05, 1.0]] as const) {
      for (const k of [0, 0.5]) bar("rail", [a + (b - a) * k, 2.53], [a + (b - a) * (k + 0.5), 2.53], 0.013, 0.06, 0.06, 4);
      for (const z of [a + 0.03, b - 0.03]) bar("rail", [z, 2.53], [z, 2.53 - 0.01], 0.014, 0.065, -0.01, 3);
    }
  });
  m.scope("sockets", () => {
    n.plate("light", 0, 2.42, box(0.07, 0.13), 0.07, 0.09);
    n.plate("rubber", 0, 2.35, box(0.05, 0.05), 0.075, 0.08);
    n.plate("light", 0, 1.79, box(0.085, 0.14), 0.05, 0.08);
    n.plate("light", 0, 1.83, box(0.11, 0.05), 0.06, 0.03);
    // the train line's cable on the viewer's right
    const run: Pt[] = [[1.05, 2.41], [1.15, 2.3], [1.2, 2.05], [1.2, 1.75], [1.17, 1.52]];
    for (let i = 1; i < run.length; i++) bar("light", run[i - 1]!, run[i]!, 0.014, 0.045, 0.045, 4);
    n.plate("light", 1.03, 2.43, box(0.08, 0.1), 0.05, 0.06);
  });
  // the air intake under the lamps, a shadowed slot in the red
  m.scope("chin intake", () => { const [u, v] = [0.62, 0.9]; for (const [p, q, x, y] of [[-u, 0, 0, -v], [0, u, v, 0]] as const) n.decal("redDark", fine([[p, 1.485], [q, 1.485], [x, 1.635], [y, 1.635]], 0.2), 0.013); });
  m.scope("chin grille", () => { for (const y of [1.53, 1.58]) for (const s of [-1, 1]) bar("redDark", [0, y], [s * 0.7, y], 0.008, 0.014, 0.014, 3); });
}

/** The face: d behind the tip by height on the centre line, then its plan. */
export const PROFILE: Pt[] = [
  [FOOT, 0.06], [1.38, 0.09], [1.47, 0.12], [1.66, 0.008], [1.95, 0], [2.17, 0.012], [2.36, 0.085], [2.56, 0.19], [2.85, 0.38],
  [3.12, 0.55], [SHOULDER, 0.77], [3.62, 0.96], [3.82, 1.22], [3.94, 1.46], [RIDGE, 1.68], [4.17, 2.28], [CROWN, JOIN],
];
export const face = (number: string): SeriesCabFace => ({
  dJoin: JOIN,
  dSide: 1.6,
  profile: PROFILE,
  corner: [[FOOT, 0.8], [2.2, 0.8], [2.6, 0.58], [SHOULDER, 0.52], [3.8, 0.45], [CROWN, 0.3]],
  cornerDepth: [[FOOT, 0.7], [2.2, 0.72], [2.8, 0.7], [SHOULDER, 0.62], [3.8, 0.55], [CROWN, 0.3]],
  bulge: [[FOOT, 0.07], [2.3, 0.07], [2.8, 0.05], [CROWN, 0.05]],
  cols: [2, 5, 1, 1],
  tolerance: 0.03,
  rows: [FOOT, 1.47, 1.66, 2.17, 2.36, 2.56, 2.85, SHOULDER, 3.62, 3.82, RIDGE, 4.17, CROWN],
  roofFrom: RIDGE,
  wrap: true,
  masks: [{ lat: [-SCREEN.hw - 0.05, SCREEN.hw + 0.05], y: [SCREEN.y[0] - 0.055, SCREEN.y[1] + 0.045], r: 0.07, mat: "rubber" }],
  panes: [{ lat: [-SCREEN.hw, SCREEN.hw], y: [SCREEN.y[0], SCREEN.y[1]], r: 0.05, mat: "glass" }],
  paint: [],
  reshape: (lat, y, d) => {
    // the intake stands back under the lamps
    if (y <= FOOT || y >= 1.66 || lat > 1.05) return d;
    return d + 0.05 * Math.min(1, (1.05 - lat) / 0.25) * (y < 1.47 ? (y - FOOT) / (1.47 - FOOT) : (1.66 - y) / 0.19);
  },
  fittings: (m, n) => fittings(m, n, number),
});

function drawFace(m: MeshBuilder, e: number, number: string): void {
  const f = face(number);
  const painted: SeriesCabFace = {
    ...f,
    masks: [], panes: [],
    layers: [
      { mat: "red", name: "red sweep", inside: (q) => q.y >= redFoot(q.d) && q.y <= redTop(q.d) },
      { mat: "brow", name: "brow", where: { y: [2.56, RIDGE + 0.001] }, inside: (q) => q.y >= 2.56 && ((onFace(q) && Math.abs(q.lat) <= browHalf(q.y)) || q.y >= 3.86 + (q.d - 1.6) * 0.13) },
      ...[...f.masks!, ...f.panes].map((r, i) => ({
        mat: r.mat!, name: i ? "windscreen" : "windscreen frame", where: { face: true, y: [r.y[0], r.y[1]] as const },
        inside: (q: NoseQuery) => {
          const [dx, dy] = [Math.abs(q.lat) - r.lat[1] + r.r, Math.abs(q.y - (r.y[0] + r.y[1]) / 2) - (r.y[1] - r.y[0]) / 2 + r.r];
          return onFace(q) && (dx <= 0 || dy <= 0 ? Math.abs(q.lat) <= r.lat[1] && q.y >= r.y[0] && q.y <= r.y[1] : dx * dx + dy * dy <= r.r * r.r);
        },
      })),
    ],
  };
  drawCabFace(m, painted, e, TIP, SECTION, { sides: [], face: [[FOOT, RIDGE, "white"]], roof: "brow", skirt: "white", S: RIDGE, A: FOOT, number: "" });
}

// --- the straight body ---------------------------------------------------------------

/** The slats of the machine room's side: 17 rows, five of them in the white under the red. */
export const SLATS = { x: 4.24, y0: 1.4, pitch: 0.109, rows: 17 } as const;
/** The roof grilles' ends and heights; the pantograph's roof section begins at SEAM. */
export const GRILLE = { x: 4.3, y: [3.56, 3.98], n: 8 } as const;
const SEAM = 6.3;
/** Cab window, blank panel, door and jack points along the side, |x|. */
export const CAB_WINDOW = { x: [7.0, 7.54], y: [2.6, 3.25] } as const;
export const DOOR = { x: [5.62, 6.21], y: [1.34, 3.21] } as const;

const LEAN = (HALF - SECTION[2]![1]) / (RIDGE - SHOULDER);
const slopeLen = Math.hypot(1, LEAN);
/** On the leaning side over the shoulder: x, the height, off along its normal. */
const onSlope = (s: number): Place => (x, y, d) => [x, y + (d * LEAN) / slopeLen, s * (HALF - LEAN * (y - SHOULDER) + d / slopeLen)];
const slopeNormal = (s: number): Vec3 => [0, LEAN / slopeLen, s / slopeLen];
const onWall = (s: number): Place => (x, y, d) => [x, y, s * (HALF + d)];

function shell(m: MeshBuilder): void {
  const J = TIP - JOIN;
  const cuts = [0, SLATS.x, GRILLE.x, 5.02, 5.62, SEAM, J];
  const xs = [...cuts.slice(1).map((x) => -x).reverse(), ...cuts];
  const groups = new Map<string, Vec3[]>();
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3) => {
    if (!groups.has(mat)) groups.set(mat, []);
    groups.get(mat)!.push(a, b, c, a, c, d);
  };
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right wall" : "left wall", () => {
      groups.clear();
      for (let i = 1; i < xs.length; i++) {
        const [a, b] = [xs[i - 1]!, xs[i]!];
        const [da, db] = [TIP - Math.abs(a), TIP - Math.abs(b)];
        const levels = [[FOOT, FOOT], [redFoot(da), redFoot(db)], [redTop(da), redTop(db)], [SHOULDER, SHOULDER]];
        ["white", "red", "white"].forEach((mat, k) => {
          const [[la, lb], [ha, hb]] = [levels[k]!, levels[k + 1]!] as [number[], number[]];
          if (ha! - la! < 1e-6 && hb! - lb! < 1e-6) return;
          quad(mat, [a, la!, s * HALF], [b, lb!, s * HALF], [b, hb!, s * HALF], [a, ha!, s * HALF]);
        });
      }
      for (const [mat, pts] of groups) m.scope(mat, () => m.facets(mat, pts, [0, 0, s]));
      groups.clear();
      for (let i = 1; i < xs.length; i++) {
        const [a, b] = [xs[i - 1]!, xs[i]!];
        for (let k = 2; k < SECTION.length; k++) {
          const [[y0, w0], [y1, w1]] = [SECTION[k - 1]!, SECTION[k]!];
          quad(k > 2 ? "brow" : Math.max(Math.abs(a), Math.abs(b)) <= GRILLE.x ? "roofSide" : "white", [a, y0, s * w0], [b, y0, s * w0], [b, y1, s * w1], [a, y1, s * w1]);
        }
      }
      m.scope("roof slope", () => { for (const [mat, pts] of groups) m.facets(mat, pts, [0, 1, s]); });
    });
  m.scope("crown", () => { const w = SECTION[SECTION.length - 1]![1]; m.cap("brow", [[-J, -w], [-J, w], [J, w], [J, -w]], CROWN); });
}

/** A convex polygon cut to a <= y <= b. */
function clipY(poly: readonly Pt[], a: number, b: number): Pt[] {
  const cut = (p: readonly Pt[], h: number, k: number): Pt[] => {
    const out: Pt[] = [];
    p.forEach((q, i) => {
      const r = p[(i + 1) % p.length]!, [iq, ir] = [k * (q[1] - h) >= 0, k * (r[1] - h) >= 0];
      if (iq) out.push(q);
      if (iq !== ir) out.push([q[0] + ((h - q[1]) / (r[1] - q[1])) * (r[0] - q[0]), h]);
    });
    return out;
  };
  return cut(cut(poly, a, 1), b, -1);
}

/** The machine room's side: leaning slats over a dark groove each, the emblem painted across them. */
function slats(m: MeshBuilder, s: number): void {
  const { x: X, y0, pitch, rows } = SLATS, GAP = 0.02, OUT = 0.018;
  const n: Vec3 = [0, 0, s];
  const at = (row: number): Place => (x, y, d) => [x, y, s * (HALF + 0.004 + OUT * (1 - (y - y0 - row * pitch - GAP) / (pitch - GAP)) + d)];
  const red0 = y0 + 5 * pitch;
  m.scope("grooves", () => {
    surfaceDecal(m, "whiteDark", onWall(s), n, [rect(-X, y0, X, red0)], 0.003);
    surfaceDecal(m, "redDark", onWall(s), n, [rect(-X, red0, X, y0 + rows * pitch)], 0.003);
  });
  for (const [name, mat, a, b] of [["white slats", "white", 0, 5], ["red slats", "red", 5, rows]] as const)
    m.scope(name, () => {
      for (let r = a; r < b; r++) {
        const lo = y0 + r * pitch + GAP, hi = y0 + (r + 1) * pitch;
        surfaceDecal(m, mat, at(r), n, [rect(-X, lo, X, hi)], 0);
        const [u, v] = [at(r)(-X, lo, 0), at(r)(X, lo, 0)], w = s * (HALF + 0.003);
        m.facets(mat, [u, v, [X, lo, w], u, [X, lo, w], [-X, lo, w]], [0, -1, 0]);
        for (const e of [-1, 1]) m.facets(mat, [at(r)(e * X, lo, 0), at(r)(e * X, hi, 0), [e * X, lo, w]], [e, 0, 0]);
      }
    });
  m.scope("emblem", () => {
    for (const piece of emblem(0, 2.59, 1.07))
      for (let r = 5; r < rows; r++) {
        const q = clipY(piece, y0 + r * pitch + GAP, y0 + (r + 1) * pitch);
        if (q.length > 2) surfaceDecal(m, "white", at(r), n, [q.map(([u, v]): Pt => [s * u, v])], 0.004);
      }
  });
}

/** The roof grilles along the leaning side: two rows of eight mesh panes in light frames, the seams and latches under them. */
function roofSide(m: MeshBuilder, s: number): void {
  const at = onSlope(s), n = slopeNormal(s);
  m.scope("roof grilles", () => {
    for (const e of [-1, 1]) {
      const [a, b] = [0.09, GRILLE.x - 0.09], p = (b - a) / GRILLE.n;
      m.scope(e > 0 ? "front frames" : "rear frames", () => surfaceDecal(m, "meshFrame", at, n, [rect(e > 0 ? a : -b, GRILLE.y[0], e > 0 ? b : -a, GRILLE.y[1])], 0.004));
      for (let i = 0; i < GRILLE.n; i++) {
        const [x0, x1] = [a + i * p + 0.02, a + (i + 1) * p - 0.02];
        m.scope(`${e > 0 ? "front" : "rear"} mesh ${i + 1}`, () => surfacePanel(m, "mesh", at, n, rect(e > 0 ? x0 : -x1, GRILLE.y[0] + 0.015, e > 0 ? x1 : -x0, GRILLE.y[1] - 0.015), -0.002, 0.016));
      }
    }
  });
  m.scope("seams", () => {
    surfaceDecal(m, "seam", at, n, [rect(-SEAM, SHOULDER + 0.004, SEAM, SHOULDER + 0.014), rect(-0.012, SHOULDER + 0.014, 0.012, RIDGE - 0.01), ...[-1, 1].map((e) => rect(e * SEAM - 0.012, SHOULDER + 0.014, e * SEAM + 0.012, RIDGE - 0.005))], 0.005);
  });
  m.scope("latches", () => surfaceDecal(m, "seam", at, n, [-1, 1].flatMap((e) => [0.45, 1.33, 2.2, 3.08, 3.95, 4.45, 5.02, 5.6, 6.1].map((x) => rect(e * x - 0.025, 3.475, e * x + 0.025, 3.515))), 0.006));
}

/** One cab's side: its window, the blank panel ahead of it, the gutter over them; at the end on the viewer's left the entrance door. */
function cabSide(m: MeshBuilder, s: number, e: number): void {
  const at = onWall(s), n: Vec3 = [0, 0, s];
  const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const line = (_mat: string, pts: readonly Pt[], w: number): Ring[] => pts.slice(1).map((q, i): Ring => {
    const p = pts[i]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]), [dx, dy] = [((q[0] - p[0]) / l) * (w / 2), ((q[1] - p[1]) / l) * (w / 2)];
    return [[p[0] - dx + dy, p[1] - dy - dx], [q[0] + dx + dy, q[1] + dy - dx], [q[0] + dx - dy, q[1] + dy + dx], [p[0] - dx - dy, p[1] - dy + dx]];
  });
  const mirrored = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]) => [e * x, y]);
  const door = e === -s;
  m.scope("window", () => {
    const [x0, x1] = X(...CAB_WINDOW.x), [y0, y1] = CAB_WINDOW.y;
    surfacePanel(m, "rubber", at, n, roundRect(x0, x1, y0, y1, 0.05, 2), -0.01, 0.012);
    surfacePanel(m, "glass", at, n, roundRect(x0 + 0.035, x1 - 0.035, y0 + 0.035, y1 - 0.035, 0.03, 2), 0, 0.016);
  });
  m.scope("blank panel", () => surfaceDecal(m, "whiteDark", at, n, line("", mirrored([[7.66, 2.59], [7.66, 3.24], [7.85, 3.24], [7.97, 2.83], [7.97, 2.59], [7.66, 2.59]]), 0.01), 0.003));
  m.scope("gutter", () => { const [a, b] = X(door ? 5.37 : 6.83, 7.86); surfacePanel(m, "whiteDark", at, n, rect(a, 3.345, b, 3.38), -0.005, 0.02); });
  if (door) {
    m.scope("door", () => {
      const [x0, x1] = X(...DOOR.x), [y0, y1] = DOOR.y, xm = e * (DOOR.x[0] + DOOR.x[1]) / 2;
      const ring = roundRect(x0, x1, y0, y1, 0.07, 2) as Pt[];
      // the joint in a darker shade of the paint it runs through
      const cutRed = [redFoot(TIP - Math.abs(xm)), redTop(TIP - Math.abs(xm))] as const;
      const edges = line("", [...ring, ring[0]!], 0.014);
      const mid = (q: Ring): number => (Math.min(...q.map((p) => p[1])) + Math.max(...q.map((p) => p[1]))) / 2;
      const tall = edges.filter((q) => Math.max(...q.map((p) => p[1])) - Math.min(...q.map((p) => p[1])) > 0.5);
      const split = tall.flatMap((q) => {
        const xa = Math.min(...q.map((p) => p[0])), xb = Math.max(...q.map((p) => p[0])), ya = Math.min(...q.map((p) => p[1])), yb = Math.max(...q.map((p) => p[1]));
        const [f, t] = cutRed;
        return [["whiteDark", rect(xa, ya, xb, f)], ["redDark", rect(xa, f, xb, t)], ["whiteDark", rect(xa, t, xb, yb)]] as Array<[string, Ring]>;
      });
      const all: Array<[string, Ring]> = [...edges.filter((q) => !tall.includes(q)).map((q): [string, Ring] => [mid(q) > cutRed[0] && mid(q) < cutRed[1] ? "redDark" : "whiteDark", q]), ...split];
      for (const mat of ["whiteDark", "redDark"]) surfaceDecal(m, mat, at, n, all.filter(([k]) => k === mat).map(([, q]) => q), 0.003);
      const hx = e * (DOOR.x[0] + 0.07);
      surfacePanel(m, "seam", at, n, rect(hx - 0.035, 1.47, hx + 0.035, 1.63), -0.005, 0.012);
      surfacePanel(m, "rail", at, n, rect(hx - 0.012, 1.5, hx + 0.012, 1.69), 0, 0.03);
    });
    m.scope("door handrails", () => {
      for (const x of [5.49, 6.34]) {
        // the recess the rail stands in, dark where it is not behind the rail
        surfaceDecal(m, "whiteDark", at, n, [rect(e * x - 0.045, 2.78, e * x + 0.045, 3.22)], 0.003);
        m.rod("rail", at(e * x, 1.33, 0.03), at(e * x, 2.74, 0.03), 0.015, 6);
        for (const y of [1.36, 2.71]) m.rod("rail", at(e * x, y, -0.01), at(e * x, y, 0.03), 0.011, 4, false);
      }
    });
  }
}

function lettering(m: MeshBuilder, number: string): void {
  // on each side at the end without a door, u to the reader's right
  for (const s of [-1, 1]) {
    const at: Place = (u, y, d) => [s * u, y, s * (HALF + d)];
    const h = 0.135, w = wordWidth(number, h, INK), t = letters(number, 5.14 - w / 2, 1.672, h, false, INK) as Pt[];
    m.scope(s > 0 ? "right number" : "left number", () => m.facets("red", t.map(([u, y]) => at(u, y, 0.004)), [0, 0, s]));
  }
}

export function obb1012Body(m: MeshBuilder, number: string): void {
  m.scope("shell", () => shell(m));
  for (const e of [1, -1]) m.scope(e > 0 ? "front cab" : "rear cab", () => drawFace(m, e, number));
  m.scope("sides", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("machine room", () => slats(m, s));
        roofSide(m, s);
        for (const e of [1, -1]) m.scope(e > 0 ? "cab front" : "cab rear", () => cabSide(m, s, e));
      });
    lettering(m, number);
  });
}
