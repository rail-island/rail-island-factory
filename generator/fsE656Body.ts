// The body of one half of the FS E.656 (fsE656.ts): its painted shell, the face with lamps, emblem and
// number, the two unlike sides (the driver's door and its steps on the right, a small window and the plates
// on the left), the plough and buffers. Shape and heights: fsE656Shape.ts.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rect, roundRect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { at, BEVEL, BUFFER, EDGE, FACE, fan, FOOT, footAt, INNER, mirror, onFace, onSide, quad, readSide, ROOF, sideEnd, SILL, SLANT, STEP, TAPER, W, wide } from "./fsE656Shape.ts";

/** Paint by height: [y0, y1, material]. */
type Paint = ReadonlyArray<readonly [number, number, string]>;
export interface E656Livery {
  /** The value's title and the photographed unit's number. */
  title: string;
  number: string;
  cab: Paint;
  room: Paint;
  face: Paint;
  /** The cab's roof and the machine room's. */
  roof: readonly [string, string];
  /** What the livery paints on the face and the sides. */
  marks: "wings" | "trenitalia";
  buffers: "square" | "round";
  grille: string;
  lampRim: string;
}

const bands = (p: Paint, y0: number, y1: number): Array<[number, number, string]> =>
  p.map(([a, b, mat]): [number, number, string] => [Math.max(a, y0), Math.min(b, y1), mat]).filter(([a, b]) => b - a > 1e-6);
/** `bands` cut at the heights where the surface folds. */
const split = (b: Array<[number, number, string]>, cuts: readonly number[]): Array<[number, number, string]> =>
  b.flatMap(([a, c, mat]) => { const h = [a, ...cuts.filter((y) => y > a + 1e-6 && y < c - 1e-6), c]; return h.slice(1).map((y, i): [number, number, string] => [h[i]!, y, mat]); });
const FOLDS = FACE.map((p) => p[0]);

function shell(m: MeshBuilder, l: E656Livery): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right wall" : "left wall", () => {
    const P = onSide(s), n: Vec3 = [0, 0, s];
    for (const [a, b, mat] of bands(l.room, SILL, EDGE)) m.facets(mat, quad(P(INNER, a, 0), P(TAPER, a, 0), P(TAPER, b, 0), P(INNER, b, 0)), n);
    for (const [a, b, mat] of split(bands(l.cab, STEP, EDGE), FOLDS)) m.facets(mat, quad(P(TAPER, a, 0), P(sideEnd(a), a, 0), P(sideEnd(b), b, 0), P(TAPER, b, 0)), n);
    // under the beam's edge the cab's foot slants down to the face
    m.facets(l.cab[0]![2], fan([P(SLANT[0], SILL, 0), P(SLANT[1], FOOT, 0), P(sideEnd(FOOT), FOOT, 0), P(sideEnd(STEP), STEP, 0), P(TAPER, STEP, 0)]), n);
  });
  const corner = (y: number): number => wide(sideEnd(y)) - BEVEL;
  m.scope("face", () => {
    for (const [a, b, mat] of split(bands(l.face, FOOT, EDGE), FOLDS)) {
      const [ca, cb] = [corner(a), corner(b)];
      m.facets(mat, quad(onFace(-ca, a, 0), onFace(ca, a, 0), onFace(cb, b, 0), onFace(-cb, b, 0)), [1, 0, 0]);
      for (const s of [-1, 1]) m.scope(s > 0 ? "right bevel" : "left bevel", () => m.facets(mat, quad(onFace(-s * ca, a, 0), onSide(s)(sideEnd(a), a, 0), onSide(s)(sideEnd(b), b, 0), onFace(-s * cb, b, 0)), [1, 0, s]));
    }
  });
  m.scope("inner end", () => m.facets("inner", quad([INNER, SILL, -W], [INNER, SILL, W], [INNER, EDGE, W], [INNER, EDGE, -W]), [-1, 0, 0]));
  m.scope("floor", () => {
    const y = (x: number, z: number): Vec3 => [x, footAt(x), z];
    const xs = [INNER, SLANT[0], SLANT[1], sideEnd(FOOT)];
    for (let i = 1; i < xs.length; i++) { const [a, b] = [xs[i - 1]!, xs[i]!]; m.facets("under", quad(y(a, -wide(a)), y(b, -wide(b)), y(b, wide(b)), y(a, wide(a))), [0, -1, 0]); }
    m.facets("under", quad([sideEnd(FOOT), FOOT, -wide(sideEnd(FOOT))], [at(FACE, FOOT), FOOT, -corner(FOOT)], [at(FACE, FOOT), FOOT, corner(FOOT)], [sideEnd(FOOT), FOOT, wide(sideEnd(FOOT))]), [0, -1, 0]);
  });
  // the roof in rings: over the cab it rounds down to the face too
  m.scope("roof", () => {
    const f = at(FACE, EDGE);
    for (let i = 1; i < ROOF.length; i++) {
      const [ya, ia] = ROOF[i - 1]!, [yb, ib] = ROOF[i]!;
      const R = (x: number, k: number): number => wide(x) - k, T = (k: number): number => f - k * 0.9;
      const c = (k: number): number => corner(EDGE) - k * 0.9;
      for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
        const n: Vec3 = [0, ib - ia, s * (yb - ya)];
        m.facets(l.roof[1], quad([INNER, ya, s * R(INNER, ia)], [TAPER, ya, s * R(TAPER, ia)], [TAPER, yb, s * R(TAPER, ib)], [INNER, yb, s * R(INNER, ib)]), n);
        const q = (k: number): number => T(k) - BEVEL;
        const e = (k: number): number => c(k) + BEVEL;
        m.facets(l.roof[0], quad([TAPER, ya, s * R(TAPER, ia)], [q(ia), ya, s * e(ia)], [q(ib), yb, s * e(ib)], [TAPER, yb, s * R(TAPER, ib)]), n);
        m.facets(l.roof[0], quad([q(ia), ya, s * e(ia)], [T(ia), ya, s * c(ia)], [T(ib), yb, s * c(ib)], [q(ib), yb, s * e(ib)]), [1, 1, s]);
      });
      m.scope("brow", () => m.facets(l.roof[0], quad([T(ia), ya, -c(ia)], [T(ia), ya, c(ia)], [T(ib), yb, c(ib)], [T(ib), yb, -c(ib)]), [yb - ya, (ib - ia) * 0.9, 0]));
      m.scope("end", () => m.facets("inner", quad([INNER, ya, -W + ia], [INNER, ya, W - ia], [INNER, yb, W - ib], [INNER, yb, -W + ib]), [-1, 0, 0]));
      if (i === ROOF.length - 1) m.scope("crown", () => {
        m.cap(l.roof[1], [[INNER, W - ib], [TAPER, W - ib], [TAPER, -W + ib], [INNER, -W + ib]], yb);
        m.cap(l.roof[0], [[TAPER, W - ib], [T(ib) - BEVEL, e2(c(ib))], [T(ib), c(ib)], [T(ib), -c(ib)], [T(ib) - BEVEL, -e2(c(ib))], [TAPER, -W + ib]], yb);
      });
    }
  });
  // the rain strip over the machine room, its front end beside the cab
  m.scope("rain strip", () => { for (const s of [-1, 1]) block(m, l.roof[1], INNER, 6.5, EDGE - 0.03, EDGE, ...side(s, W - 0.005, W + 0.03)); });
}
const e2 = (z: number): number => z + BEVEL;

/** A window: its rubber frame standing proud and the pane in it. */
function pane(m: MeshBuilder, on: Place, n: Vec3, outer: Ring, inner: Ring, rim = "rubber"): void {
  m.scope("frame", () => surfacePanel(m, rim, on, n, outer, -0.01, 0.014));
  m.scope("glass", () => surfaceDecal(m, "glass", on, n, [inner], 0.018));
}
/** A four-cornered outline with rounded corners. */
function rounded(q: ReadonlyArray<readonly [number, number]>, r: number): Ring {
  const out: Array<[number, number]> = [];
  q.forEach(([x, y], i) => {
    const p = q[(i + q.length - 1) % q.length]!, t = q[(i + 1) % q.length]!;
    const lp = Math.hypot(p[0] - x, p[1] - y), lt = Math.hypot(t[0] - x, t[1] - y);
    const a = [x + ((p[0] - x) / lp) * r, y + ((p[1] - y) / lp) * r] as const, b = [x + ((t[0] - x) / lt) * r, y + ((t[1] - y) / lt) * r] as const;
    for (const k of [0, 0.33, 0.67, 1]) out.push([(1 - k) * (1 - k) * a[0] + 2 * k * (1 - k) * x + k * k * b[0], (1 - k) * (1 - k) * a[1] + 2 * k * (1 - k) * y + k * k * b[1]]);
  });
  return out;
}
const INK = { width: 0.55, weight: 0.13, gap: 0.16 };
/** A word centred on u. */
function word(m: MeshBuilder, mat: string, on: Place, n: Vec3, text: string, u: number, y: number, h: number, d: number, ink = INK): void {
  const t = letters(text, u - wordWidth(text, h, ink) / 2, y, h, false, ink);
  m.facets(mat, t.map(([a, b]) => on(a, b, d)), n);
}

function face(m: MeshBuilder, l: E656Livery): void {
  const n: Vec3 = [1, 0, 0];
  const fit = (mat: string, q: Ring, d0: number, d1: number): void => surfacePanel(m, mat, onFace, n, q, d0, d1);
  for (const s of [-1, 1]) m.scope(s > 0 ? "left screen" : "right screen", () => {
    const o = rounded([[0.115, 2.862], [0.965, 2.87], [0.955, 3.462], [0.06, 3.462]], 0.12), i = rounded([[0.15, 2.897], [0.93, 2.905], [0.92, 3.427], [0.1, 3.427]], 0.1);
    pane(m, onFace, n, s > 0 ? o : mirror(o), s > 0 ? i : mirror(i));
    // each wiper lies across its pane, its motor under it
    const P = (u: number, y: number, d: number): Vec3 => onFace(s * u, y, d);
    m.rod("rubber", P(0.3, 2.8, 0.05), P(0.72, 3.08, 0.045), 0.011, 4);
    m.rod("rubber", P(0.5, 2.915, 0.035), P(0.82, 3.2, 0.035), 0.009, 3);
    fit("black", ngon(6, 0.03, 0, s * 0.3, 2.79), -0.01, 0.055);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      const drum = (mat: string, z: number, y: number, r: number, d: number, lens: string): void => {
        const x = at(FACE, y), q = ngon(16, r, 0, z, y);
        m.sweep(mat, "x", q, x - 0.06, q, x + d, false);
        const i = ngon(16, r * 0.82, 0, z, y);
        // the rim, and the lens set back in it
        q.forEach((a, k) => { const b = q[(k + 1) % 16]!, c = i[(k + 1) % 16]!, e = i[k]!; m.facets("lampRim", quad([x + d, a[1], a[0]], [x + d, b[1], b[0]], [x + d - 0.012, c[1], c[0]], [x + d - 0.012, e[1], e[0]]), n); });
        m.facets(lens, fan(i.map(([a, b]): Vec3 => [x + d - 0.012, b, a])), n);
      };
      m.scope("white", () => drum(l.lampRim, s * 0.77, 1.82, 0.112, 0.15, "lampHead"));
      m.scope("red", () => drum(l.lampRim, s * 0.522, 1.822, 0.103, 0.075, "lampRed"));
      if (s > 0) m.scope("green", () => drum(l.lampRim, 0.53, 1.61, 0.062, 0.03, "lampGreen"));
    }
    // the third lamp on the brow, in its drum
    m.scope("top", () => {
      const q = ngon(16, 0.118, 0, 0, 3.7), i = ngon(16, 0.095, 0, 0, 3.7);
      m.sweep(l.lampRim, "x", q, 8.1, q, 8.53);
      m.facets("lampHead", fan(i.map(([a, b]): Vec3 => [8.536, b, a])), n);
    });
  });
  m.scope("socket", () => { fit("iron", rect(0.06, 1.85, 0.15, 1.97), -0.01, 0.06); fit("iron", rect(0.05, 1.95, 0.16, 1.985), -0.01, 0.09); });
  m.scope("marks", () => {
    if (l.marks === "wings") {
      // the winged emblem: three feathers a side, the badge over them
      const feather = (y0: number, y1: number, u0: number, u1: number): Ring => [[-u0, y0], [u0, y0], [u1, y1], [-u1, y1]];
      surfaceDecal(m, "wing", onFace, n, [feather(2.354, 2.471, 0.855, 0.912), rect(-0.35, 2.33, 0.35, 2.354), feather(2.212, 2.33, 0.622, 0.695), rect(-0.31, 2.19, 0.31, 2.212), feather(2.068, 2.19, 0.398, 0.446)], 0.004);
      fit("silver", roundRect(-0.185, 0.185, 2.172, 2.418, 0.05), -0.02, 0.03);
      surfaceDecal(m, "badge", onFace, n, [roundRect(-0.165, 0.165, 2.19, 2.4, 0.04)], 0.034);
      word(m, "silver", onFace, n, "FS", 0, 2.225, 0.14, 0.04, { width: 0.85, weight: 0.22, gap: 0.12 });
    } else {
      logo(m, onFace, n, 0.02, 2.13, 0.3);
      word(m, "logoGreen", onFace, n, "E656", 0.02, 2.04, 0.06, 0.004, { width: 0.8, weight: 0.17, gap: 0.3 });
    }
  });
  m.scope("number", () => {
    const [cls, unit] = l.number.split(" ");
    word(m, "white", onFace, n, cls!, -0.255, 1.215, 0.15, 0.004);
    word(m, "white", onFace, n, "E", -0.4, 1.215, 0.075, 0.004);
    word(m, "white", onFace, n, unit!, 0.3, 1.215, 0.15, 0.004);
  });
  // the beam's edge, its two foot irons
  m.scope("beam edge", () => {
    fit(bandAt(l.face, STEP - 0.01), rect(-1.02, STEP - 0.012, 1.02, STEP), -0.02, 0.022);
    for (const s of [-1, 1]) { block(m, "redDark", 8.53, 8.69, 1.4, 1.425, ...side(s, 0.72, 0.93)); block(m, "redDark", 8.53, 8.69, 1.33, 1.4, ...side(s, 0.72, 0.745)); }
  });
}
const bandAt = (p: Paint, y: number): string => p.find(([a, b]) => y >= a && y < b)![2];

/** The railway's slanted double-stroke mark: blue and pale blue over green, `h` high, its foot's middle at u. */
function logo(m: MeshBuilder, on: Place, n: Vec3, u: number, y: number, h: number): void {
  const q = (p: ReadonlyArray<readonly [number, number]>): Ring => p.map(([a, b]): [number, number] => [u + (a - 0.45) * h, y + b * h]);
  surfaceDecal(m, "logoBlue", on, n, [q([[0.1, 0.62], [0.22, 0.62], [0.36, 0.95], [0.24, 0.92]]), q([[0.24, 0.92], [0.36, 0.88], [0.95, 0.88], [1.0, 1], [0.42, 1]])], 0.004);
  surfaceDecal(m, "logoPale", on, n, [q([[0.46, 0.62], [0.88, 0.62], [0.94, 0.84], [0.62, 0.84], [0.5, 0.78]])], 0.004);
  surfaceDecal(m, "logoGreen", on, n, [q([[0.06, 0.12], [0.36, 0.12], [0.36, 0.55], [0.08, 0.55]]), q([[0.44, 0.1], [0.62, 0.22], [0.76, 0.55], [0.44, 0.55]]), q([[-0.02, 0], [0.42, 0], [0.6, 0.09], [0.02, 0.09]])], 0.004);
}

/** Portholes and air grilles are alike on both sides: the oval at the joint, two round ones, three grilles. */
function machineRoom(m: MeshBuilder, s: number, l: E656Livery): void {
  const on = onSide(s), n: Vec3 = [0, 0, s];
  m.scope("portholes", () => {
    for (const x of [3.88, 5.5]) pane(m, on, n, ngon(16, 0.225, 0, x, 3.225), ngon(16, 0.195, 0, x, 3.225));
    pane(m, on, n, roundRect(0.8, 2.0, 2.865, 3.465, 0.24), roundRect(0.835, 1.965, 2.9, 3.43, 0.21));
  });
  const grilles = [[0.7, 2.18], [2.74, 4.22], [4.4, 5.84]] as const, [y0, y1] = [1.87, 2.68];
  m.scope("grilles", () => {
    for (const [a, b] of grilles) {
      surfacePanel(m, `${l.grille}Rim`, on, n, rect(a, y0, b, y1), -0.01, 0.02);
      surfaceDecal(m, l.grille, on, n, [rect(a + 0.03, y0 + 0.03, b - 0.03, y1 - 0.03)], 0.024);
      const w = (b - a - 0.06) / 22;
      surfaceDecal(m, "grilleGap", on, n, Array.from({ length: 22 }, (_, i) => rect(a + 0.03 + (i + 0.35) * w, y0 + 0.04, a + 0.03 + (i + 0.65) * w, y1 - 0.04)), 0.028);
      block(m, `${l.grille}Rim`, a - 0.01, b + 0.01, y0 - 0.025, y0, ...side(s, W - 0.005, W + 0.045));
    }
    // the bolted sheet round the one at the joint
    const [a, b, c, d] = [0.25, 2.54, 1.79, 2.76], t = 0.008;
    surfaceDecal(m, "seam", on, n, [rect(a, c, b, c + t), rect(a, d - t, b, d), rect(a, c + t, a + t, d - t), rect(b - t, c + t, b, d - t)], 0.003);
  });
  // the lifting tab with its hole's rim, the sockets in the foot
  m.scope("foot fittings", () => {
    sweepZ(m, l.room[0]![2], [[5.16, 0.965], [5.36, 0.965], [5.44, SILL + 0.01], [5.08, SILL + 0.01]], side(s, W - 0.06, W));
    for (const x of [2.94, 6.33]) { surfacePanel(m, l.room[0]![2], on, n, rect(x - 0.1, 1.17, x + 0.1, 1.39), -0.01, 0.012); surfaceDecal(m, "black", on, n, [roundRect(x - 0.035, x + 0.035, 1.21, 1.35, 0.03)], 0.016); }
    surfacePanel(m, l.cab[0]![2], on, n, roundRect(8.12, 8.36, 0.93, 1.06, 0.06), -0.01, 0.02);
    surfaceDecal(m, "black", on, n, [roundRect(8.16, 8.32, 0.955, 1.035, 0.035)], 0.024);
  });
}

function cabWindow(m: MeshBuilder, s: number): void {
  m.scope("cab window", () => pane(m, onSide(s), [0, 0, s], rounded([[7.65, 2.85], [8.4, 2.84], [8.23, 3.445], [7.65, 3.44]], 0.12), rounded([[7.685, 2.885], [8.355, 2.875], [8.2, 3.41], [7.685, 3.405]], 0.1)));
}

function rightSide(m: MeshBuilder, l: E656Livery): void {
  const s = 1, on = onSide(s), n: Vec3 = [0, 0, s];
  cabWindow(m, s);
  m.scope("door", () => {
    const t = 0.012, [a, b, c, d] = [6.75, 7.34, 1.89, 3.505];
    surfaceDecal(m, "seam", on, n, [rect(a, c, a + t, d), rect(b - t, c, b, d), rect(a + t, d - t, b - t, d)], 0.004);
    block(m, "alu", a - 0.01, b + 0.01, c - 0.05, c, ...side(s, wide(b) - 0.02, wide(a) + 0.03));
    pane(m, on, n, roundRect(6.86, 7.25, 2.86, 3.425, 0.09), roundRect(6.89, 7.22, 2.89, 3.395, 0.07));
    for (const y of [2.08, 2.61]) m.rod("brass", on(6.8, y, 0.035), on(6.98, y, 0.035), 0.014, 5);
  });
  m.scope("handrails", () => {
    for (const [x, y0] of [[6.62, 1.5], [7.42, 1.22]] as const) {
      m.rod("brass", on(x, y0, 0.07), on(x, 3.1, 0.07), 0.02, 6);
      for (const y of [y0 + 0.02, 3.08]) m.rod("black", on(x, y, -0.02), on(x, y, 0.08), 0.02, 5);
    }
  });
  // the steps under the door: two let into the side, two hung below it
  m.scope("steps", () => {
    const [a, b] = [6.72, 7.32];
    surfaceDecal(m, "black", on, n, [roundRect(a + 0.05, b - 0.05, 1.53, 1.75, 0.08), roundRect(a + 0.05, b - 0.05, 1.18, 1.38, 0.08)], 0.004);
    for (const y of [1.52, 1.17, 0.84, 0.52]) {
      block(m, "iron", a, b, y - 0.03, y, ...side(s, 1.3, 1.56));
      surfaceDecal(m, "alu", (u, v, d) => [u, v, 1.56 + d], n, Array.from({ length: 6 }, (_, i) => rect(a + 0.03 + i * 0.095, y - 0.024, a + 0.09 + i * 0.095, y - 0.006)), 0.003);
    }
    // the column that carries the lower two, in the body's paint
    block(m, l.cab[0]![2], a, b, 0.5, SILL - 0.06, ...side(s, 1.24, 1.32));
  });
  m.scope("louvre", () => surfaceDecal(m, "grilleGap", on, n, Array.from({ length: 6 }, (_, i) => rect(6.37, 3.25 + i * 0.043, 6.51, 3.272 + i * 0.043)), 0.004));
}

function leftSide(m: MeshBuilder, l: E656Livery): void {
  const s = -1, on = onSide(s), n: Vec3 = [0, 0, s];
  cabWindow(m, s);
  m.scope("small window", () => {
    pane(m, on, n, roundRect(6.92, 7.44, 2.845, 3.415, 0.09), roundRect(6.955, 7.405, 2.88, 3.38, 0.07));
    m.rod(l.roof[0], on(6.98, 3.5, 0.01), on(7.42, 3.5, 0.01), 0.018, 5);
    for (const [x, k] of [[6.98, -1], [7.42, 1]] as const) m.rod(l.roof[0], on(x, 3.5, 0.01), on(x + k * 0.09, 3.41, 0.01), 0.018, 5);
  });
  // the number plate over the maker's
  m.scope("plates", () => {
    for (const [y0, y1] of [[3.215, 3.415], [2.995, 3.19]] as const) { surfacePanel(m, "silver", on, n, rect(6.11, y0, 6.46, y1), -0.005, 0.012); surfaceDecal(m, "badge", on, n, [rect(6.125, y0 + 0.015, 6.445, y1 - 0.015)], 0.016); }
    word(m, "silver", readSide(s, 6.285), n, l.number.replace(" ", ""), 0, 3.255, 0.085, 0.02);
    word(m, "silver", readSide(s, 6.285), n, "FS", 0, 3.36, 0.03, 0.02);
    for (const y of [3.05, 3.1, 3.14]) surfaceDecal(m, "silver", on, n, [rect(6.17, y, 6.4, y + 0.012)], 0.02);
  });
  m.scope("heater grille", () => {
    surfacePanel(m, `${l.grille}Rim`, on, n, rect(6.82, 1.46, 7.49, 1.82), -0.01, 0.05);
    surfaceDecal(m, "grilleGap", on, n, Array.from({ length: 11 }, (_, i) => rect(6.87 + i * 0.053, 1.51, 6.9 + i * 0.053, 1.77)), 0.054);
  });
  m.scope("hatches", () => {
    const mat = bandAt(l.room, 1.8);
    for (const [a, b] of [[4.54, 5.03], [5.06, 5.56]] as const) {
      surfacePanel(m, mat, on, n, rect(a, 1.42, b, 1.79), -0.01, 0.014);
      surfaceDecal(m, "seam", on, n, [0.06, 0.28].flatMap((u) => [0, 1, 2, 3, 4].map((k) => rect(a + u, 1.55 + k * 0.034, a + u + 0.15, 1.562 + k * 0.034))), 0.018);
      for (const x of [a + 0.05, b - 0.11]) surfaceDecal(m, "silver", on, n, [rect(x, 1.75, x + 0.06, 1.8)], 0.02);
    }
  });
}

/** What the liveries paint along the sides, over the bands. */
function sideMarks(m: MeshBuilder, s: number, l: E656Livery): void {
  const on = onSide(s), n: Vec3 = [0, 0, s];
  if (l.marks === "wings") {
    // the face's red runs back to a point
    const q: Ring = [[7.6, 1.69], [8.02, 1.17], [sideEnd(1.17), 1.17], [sideEnd(STEP), STEP], [sideEnd(2.012), 2.012], [7.99, 2.012]];
    m.scope("red point", () => surfaceDecal(m, "red", on, n, [q], 0.003));
    return;
  }
  // on the right the door's side carries none (E656 019)
  if (s > 0) return;
  logo(m, readSide(s, 7.82), n, 0, 2.02, 0.36);
  word(m, "logoGreen", readSide(s, 7.82), n, "TRENITALIA", 0.72, 2.03, 0.13, 0.004, { width: 0.75, weight: 0.17, gap: 0.16 });
}

/** The striped plough, the buffers, the coupling and its hoses. */
function frontGear(m: MeshBuilder, l: E656Livery): void {
  const X = 8.72;
  m.scope("plough", () => {
    // its middle reaches higher than its ends
    const low: Ring = [[-1.17, 0.31], [1.17, 0.31], [1.3, 0.38], [1.3, 0.7], [-1.3, 0.7], [-1.3, 0.38]], up = rect(-0.98, 0.7, 0.98, 0.92);
    const on: Place = (u, y, d) => [X + d, y, -u];
    for (const q of [low, up]) surfacePanel(m, "black", on, [1, 0, 0], q, -0.03, 0);
    m.scope("back", () => { for (const q of [low, up]) surfaceDecal(m, "black", (u, y, d) => [X - 0.03 - d, y, -u], [-1, 0, 0], [q], 0); });
    // the yellow stripes lean to the viewer's right
    const cut = (q: Ring, a: number, c: number): Ring => {
      const out: Array<[number, number]> = [], f = (p: readonly [number, number]): number => a * (p[0] - 0.68 * (p[1] - 0.31)) - c;
      q.forEach((p, i) => { const t = q[(i + 1) % q.length]!, fp = f(p), ft = f(t); if (fp <= 0) out.push([p[0], p[1]]); if (fp * ft < 0) { const k = fp / (fp - ft); out.push([p[0] + k * (t[0] - p[0]), p[1] + k * (t[1] - p[1])]); } });
      return out;
    };
    const stripes: Ring[] = [];
    for (let u = -1.7; u < 1.3; u += 0.39) for (const q of [low, up]) { const r = cut(cut(q, 1, u + 0.2), -1, -u); if (r.length > 2) stripes.push(r); }
    m.scope("stripes", () => surfaceDecal(m, "hazard", on, [1, 0, 0], stripes, 0.004));
    for (const s of [-1, 1]) m.rod("iron", [X - 0.03, 0.5, s * 0.75], [8.1, FOOT + 0.02, s * 0.75], 0.035, 5);
  });
  m.scope("headstock", () => block(m, "black", 8.05, 8.46, 0.45, FOOT + 0.004, -0.96, 0.96));
  m.scope("buffers", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const { x, y } = BUFFER, z = s * BUFFER.z, cyl = (mat: string, r: number, a: number, b: number): void => { const q = ngon(12, r, 0, z, y); m.sweep(mat, "x", q, a, q, b); };
      block(m, "black", 8.48, 8.57, y - 0.19, y + 0.19, z - 0.19, z + 0.19);
      cyl("black", 0.15, 8.56, 8.88);
      cyl("iron", 0.1, 8.88, x - 0.05);
      const q = l.buffers === "square" ? roundRect(z - 0.24, z + 0.24, y - 0.185, y + 0.185, 0.05, 2) : ngon(20, 0.235, 0, z, y);
      m.scope("head", () => m.sweep(l.buffers === "square" ? "bufferBlue" : "black", "x", q, x - 0.05, q, x));
    });
  });
  m.scope("coupling", () => {
    block(m, "black", 8.5, 8.58, 0.97, 1.13, -0.27, 0.27);
    block(m, "black", 8.57, 8.86, 1.0, 1.1, -0.045, 0.045);
    block(m, "black", 8.82, 8.88, 1.08, 1.17, -0.04, 0.04);
    for (const z of [-0.09, 0.09]) m.rod("black", [8.66, 1.06, z], [8.78, 0.75, z * 1.1], 0.025, 5);
    m.rod("black", [8.78, 0.75, -0.14], [8.78, 0.75, 0.14], 0.035, 6);
  });
  const hose = (mat: string, r: number, p: readonly Vec3[]): void => { for (let i = 1; i < p.length; i++) m.rod(mat, p[i - 1]!, p[i]!, r, 5); };
  m.scope("hoses", () => {
    for (const s of [-1, 1]) {
      const Z = (x: number, y: number, z: number): Vec3 => [x, y, s * z];
      m.rod("redHose", Z(8.5, 0.93, 0.4), Z(8.7, 0.93, 0.4), 0.03, 5);
      hose("rubber", 0.026, [Z(8.7, 0.93, 0.4), Z(8.82, 0.8, 0.42), Z(8.84, 0.6, 0.47), Z(8.77, 0.47, 0.52)]);
      m.rod("redHose", Z(8.77, 0.47, 0.52), Z(8.75, 0.4, 0.53), 0.04, 6);
      m.rod("hazard", Z(8.5, 0.96, 0.54), Z(8.7, 0.95, 0.54), 0.03, 5);
      hose("hoseGrey", 0.022, [Z(8.7, 0.95, 0.54), Z(8.86, 0.8, 0.58), Z(8.87, 0.6, 0.64), Z(8.77, 0.46, 0.7)]);
      m.rod("hazard", Z(8.77, 0.46, 0.7), Z(8.75, 0.39, 0.71), 0.036, 6);
    }
    // the heating cable: its socket at the viewer's left corner, the coupled head hung at the right
    const L = (x: number, y: number, z: number): Vec3 => [x, y, z];
    m.rod("silver", L(8.5, 1.3, 1.02), L(8.72, 1.3, 1.02), 0.105, 10);
    hose("rubber", 0.036, [L(8.68, 1.22, 1.05), L(8.72, 0.9, 1.1), L(8.8, 0.62, 1.06), L(8.82, 0.5, 0.95), L(8.79, 0.55, 0.85)]);
    m.rod("silver", L(8.62, 1.28, -1.1), L(8.62, 1.5, -1.1), 0.05, 8);
    hose("rubber", 0.033, [L(8.62, 1.28, -1.1), L(8.66, 0.9, -1.13), L(8.74, 0.55, -1.1), L(8.79, 0.48, -0.98)]);
  });
}

export function e656Body(m: MeshBuilder, l: E656Livery): void {
  m.scope("shell", () => shell(m, l));
  m.scope("face fittings", () => face(m, l));
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => {
    machineRoom(m, s, l);
    sideMarks(m, s, l);
    if (s > 0) rightSide(m, l); else leftSide(m, l);
  });
  m.scope("front gear", () => frontGear(m, l));
}
