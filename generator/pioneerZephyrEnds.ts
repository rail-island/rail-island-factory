// The Pioneer Zephyr's two round ends (pioneerZephyr.ts): the power car's shovel nose and
// the observation car's lounge end. Each is one hull: at every height the car's own section
// rounds in plan as an ellipse, set back by the end's side profile, as on the 1934 plan
// (assets/pioneer-zephyr/), and meets the straight body on its last slice.
//
// A point of a hull is (q, y): q runs from 0 on the centre line round the ellipse to 1 where
// the side starts and on to 2 where the straight body takes over; negative q is the -z side. d is
// the distance behind the tip. Windows, grilles, ribs and plates are laid on the same surface.
// See docs/models/pioneer-zephyr.md.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { add, cross, dot, lerp, mul, sub, unit, type Pt } from "./sliceLoft.ts";
import { halfSlice, sideAt, type SliceBody } from "./sliceBody.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { BELT_PROUD, BELT_RIBS, COWL, FLUTES, FLUTE_PROUD, FOOT, HEAD, MOULDINGS, RIB_FORM, RIB_PAINT, SEC, SILL, strip, type Rib } from "./pioneerZephyrShell.ts";

/** An end's shape: how far each height stands behind the tip, and how far behind that the plan's ellipse reaches the full width. */
interface EndShape {
  /** Where the straight body takes over, behind the tip. */
  join: number;
  f: readonly Pt[];
  len: readonly Pt[];
}

interface Hull {
  join: number;
  /** The section's heights from the belt's foot to the crown. */
  ys: number[];
  at: (q: number, y: number) => Vec3;
  normal: (q: number, y: number) => Vec3;
  /** The q of a half width (as a share of the section's), and of a distance behind the tip. */
  qOfZ: (share: number) => number;
  qOfD: (d: number, y: number) => number;
}

function makeHull(shape: EndShape, section: readonly Pt[], X: (d: number) => number): Hull {
  const f = (y: number) => lerp(shape.f as Pt[], y);
  const L = (y: number) => Math.min(lerp(shape.len as Pt[], y), shape.join - f(y));
  const half = (y: number): number => {
    for (let k = 0; k + 1 < section.length; k++) {
      const [z0, y0] = section[k]!, [z1, y1] = section[k + 1]!;
      if (y <= y1 + 1e-9) return z0 + ((z1 - z0) * Math.max(0, y - y0)) / Math.max(1e-9, y1 - y0);
    }
    return 0;
  };
  const at = (q: number, y: number): Vec3 => {
    const a = Math.abs(q), s = q < 0 ? -1 : 1, z = half(y), t = (Math.min(1, a) * Math.PI) / 2;
    const d = f(y) + L(y) * (1 - Math.cos(t)) + (a > 1 ? (shape.join - f(y) - L(y)) * (a - 1) : 0);
    return [X(d), y, s * z * Math.sin(t)];
  };
  const axis: Vec3 = [X(shape.join + 1), 2.1, 0];
  const [lowest, highest] = [section[0]![1], section[section.length - 1]![1]];
  const normal = (q: number, y: number): Vec3 => {
    const y0 = Math.max(lowest, y - 0.004), y1 = Math.min(highest - 0.004, y + 0.004);
    const n = unit(cross(sub(at(Math.min(2, q + 0.004), y), at(Math.max(-2, q - 0.004), y)), sub(at(q, y1), at(q, y0))));
    return dot(n, sub(at(q, y), axis)) < 0 ? mul(n, -1) : n;
  };
  return {
    join: shape.join, ys: section.map((p) => p[1]), at, normal,
    qOfZ: (share) => (Math.asin(Math.min(1, share)) * 2) / Math.PI,
    qOfD: (d, y) => {
      const [f0, l] = [f(y), L(y)];
      if (d >= f0 + l) return 1 + (d - f0 - l) / Math.max(1e-6, shape.join - f0 - l);
      return (Math.acos(Math.min(1, Math.max(-1, 1 - (d - f0) / l))) * 2) / Math.PI;
    },
  };
}

const steps = (a: number, b: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/** A grid laid `off` off the hull: row r at height ys[r], its columns at qs(r), facing out (or in with `inward`). */
function grid(m: MeshBuilder, h: Hull, mat: string, ys: readonly number[], qs: (r: number) => readonly number[], off: number, inward = false): void {
  const rows = ys.map((y, r) => qs(r).map((q): Vec3 => add(h.at(q, y), mul(h.normal(q, y), off))));
  for (let r = 0; r + 1 < rows.length; r++) {
    const [lo, hi] = [rows[r]!, rows[r + 1]!], [ql, qh] = [qs(r), qs(r + 1)];
    for (let i = 0; i + 1 < lo.length; i++) {
      const n = h.normal((ql[i]! + ql[i + 1]! + qh[i]! + qh[i + 1]!) / 4, (ys[r]! + ys[r + 1]!) / 2);
      const out = inward ? mul(n, -1) : n;
      for (const t of [[lo[i]!, lo[i + 1]!, hi[i + 1]!], [lo[i]!, hi[i + 1]!, hi[i]!]])
        if (Math.hypot(...cross(sub(t[1]!, t[0]!), sub(t[2]!, t[0]!))) > 1e-7) m.facets(mat, t, out);
    }
  }
}

/** A corrugation wrapping round the hull through the columns qs, both ends closed. */
function wrapRibs(m: MeshBuilder, h: Hull, ribs: readonly Rib[], qs: readonly number[], proud: number): void {
  for (const [y0, y1] of ribs) {
    const rails = RIB_FORM.map(([u, v]) => qs.map((q): Vec3 => { const y = y0 + (y1 - y0) * u; return add(h.at(q, y), mul(h.normal(q, y), FOOT + (proud - FOOT) * v)); }));
    for (let k = 0; k < 3; k++) strip(m, RIB_PAINT[k]!, rails[k]!, rails[k + 1]!, (i) => h.normal((qs[i]! + qs[i + 1]!) / 2, (y0 + y1) / 2));
    for (const i of [0, qs.length - 1]) {
      const j = i === 0 ? 1 : i - 1;
      const c = rails.map((r) => r[i]!);
      m.facets("ssDark", [c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!], sub(c[0]!, rails[0]![j]!));
    }
  }
}

/** A pane from q0 to q1 and y0 to y1 with corners rounded over `rq` in q and `ry` in height. */
function pane(m: MeshBuilder, h: Hull, mat: string, q0: number, q1: number, y0: number, y1: number, rq: number, ry: number, off: number, n: number): void {
  const inner = steps(q0 + rq, q1 - rq, n);
  const qs = rq > 0 ? [q0, q0 + rq * 0.3, ...inner, q1 - rq * 0.3, q1] : steps(q0, q1, n);
  const pull = (q: number): number => {
    const e = Math.min(q - q0, q1 - q);
    return rq > 0 && e < rq ? ry * (1 - Math.sqrt(Math.max(0, 1 - (1 - e / rq) ** 2))) : 0;
  };
  const P = (q: number, y: number): Vec3 => add(h.at(q, y), mul(h.normal(q, y), off));
  strip(m, mat, qs.map((q) => P(q, y0 + pull(q))), qs.map((q) => P(q, y1 - pull(q))), (i) => h.normal((qs[i]! + qs[i + 1]!) / 2, (y0 + y1) / 2));
}

/** The hull's shell from the belt's foot to the crown, and its floor. */
function shell(m: MeshBuilder, h: Hull, columns: readonly number[]): void {
  grid(m, h, "ss", h.ys, () => columns, 0);
  const rim = columns.map((q) => h.at(q, h.ys[0]!));
  const c: Vec3 = [h.at(2, h.ys[0]!)[0], h.ys[0]!, 0];
  m.facets("under", rim.slice(0, -1).flatMap((p, i) => [c, p, rim[i + 1]!]), [0, -1, 0]);
}

/**
 * The apron under the belt: the outer sheet, its inner side and the edge between them. `end` is how far
 * back it reaches at each height, `core` the q where its level front stops: the columns stand still inside it.
 */
function apron(m: MeshBuilder, h: Hull, ys: readonly number[], end: (y: number) => readonly number[], core: number): void {
  const qs = ys.map((y) => { const half = [...steps(0, core, 7), ...end(y)]; return [...half.slice(1).map((q) => -q).reverse(), ...half]; });
  const n = qs[0]!.length - 1;
  grid(m, h, "ss", ys, (r) => qs[r]!, 0);
  grid(m, h, "under", ys, (r) => qs[r]!, -0.03, true);
  const at = (q: number, y: number, off: number): Vec3 => add(h.at(q, y), mul(h.normal(q, y), off));
  strip(m, "ssDark", qs[0]!.map((q) => at(q, ys[0]!, 0)), qs[0]!.map((q) => at(q, ys[0]!, -0.03)), () => [0, -1, 0]);
  const back = Math.sign(h.at(2, SEC.A)[0] - h.at(0, SEC.A)[0]);
  for (const i of [0, n]) strip(m, "ssDark", ys.map((y, r) => at(qs[r]![i]!, y, 0)), ys.map((y, r) => at(qs[r]![i]!, y, -0.03)), () => [back, -0.8, 0]);
}

/** The section of a straight body's end from the belt's foot up. */
const sectionOf = (b: SliceBody, d: number): Pt[] => halfSlice(b, d).slice(2);
/** A section with the skirt folding in under it, for an apron. */
const apronSection = (foot: number, half: number): Pt[] => [[half, foot], [SEC.wa, SEC.A]];

// ---------------------------------------------------------------------------
// The power car's nose

/** Where the nose ends and the sheathed body starts: just ahead of the crew door. */
export const NOSE = 3.05;
/** The nose's side profile (the drawing at 21 px/m): the raked pilot, the belt, the steep face and screen, the dome. */
const NOSE_SHAPE: EndShape = {
  join: NOSE,
  f: [[0.17, 0.0125], [0.98, 0.34], [1.22, 0.38], [SILL, 0.7], [HEAD, 0.93], [2.98, 1.02], [3.2, 1.15], [3.4, 1.34], [3.55, 1.57], [3.68, 1.92], [COWL, 2.5]],
  len: [[0.17, 1.5], [2.9, 1.5], [3.4, 1.35], [3.68, 1.0], [COWL, 0.5]],
};
/** The pilot's lower edge: level round the front, then rising in an arch to the skirt over the truck. */
const PILOT_ARCH: readonly Pt[] = [[0.17, 0.5], [0.22, 0.56], [0.3, 0.64], [0.4, 0.8], [0.48, 1.03], [0.53, 1.4]];
export const SKIRT_FOOT = 0.53;
const PILOT_HALF = 1.33;

/** The four panes on each side of the centre post, in q. */
const SCREENS: ReadonlyArray<readonly [number, number]> = [[0.045, 0.262], [0.292, 0.505], [0.555, 0.745], [0.765, 0.965]];
/** Each grille, in q over its height: from the centre pillar to an edge rounding in toward the headlight. */
const GRILLE = { y0: HEAD + 0.06, y1: 3.52, q0: 0.045, q1: 0.455 };
const grilleEdge = (y: number): number => {
  const t = Math.min(1, (y - GRILLE.y0) / (GRILLE.y1 - GRILLE.y0));
  return GRILLE.q0 + (GRILLE.q1 - GRILLE.q0) * (0.34 + 0.66 * Math.sqrt(Math.max(0, 1 - t ** 2.4)));
};

export function zephyrNose(m: MeshBuilder, body: SliceBody, X: (d: number) => number): void {
  const h = makeHull(NOSE_SHAPE, sectionOf(body, 0), X);
  const half = [...steps(0, 1, 12), 2];
  m.scope("hull", () => shell(m, h, [...half.slice(1).map((q) => -q).reverse(), ...half]));
  m.scope("pilot", () => {
    const p = makeHull(NOSE_SHAPE, apronSection(0.17, PILOT_HALF), X);
    const core = p.qOfD(PILOT_ARCH[0]![1], PILOT_ARCH[0]![0]);
    const arch = (y: number) => steps(core, p.qOfD(lerp(PILOT_ARCH as Pt[], y), y), 5).slice(1);
    apron(m, p, [0.17, 0.22, 0.3, 0.4, 0.48, SKIRT_FOOT], arch, core);
    apron(m, p, [SKIRT_FOOT, SEC.A], () => [...arch(SKIRT_FOOT), 1.999], core);
    // the bright strip up the middle, a small cover plate on either side of its head
    const strap = [0.18, 0.96];
    grid(m, p, "ssRib", strap, () => [-0.03, 0.03], 0.02);
    for (const s of [-1, 1]) {
      strip(m, "ssDark", strap.map((y) => p.at(s * 0.03, y)), strap.map((y) => add(p.at(s * 0.03, y), mul(p.normal(s * 0.03, y), 0.02))), () => [0, 0, s]);
      pane(m, p, "ssRib", s > 0 ? 0.034 : -0.1, s > 0 ? 0.1 : -0.034, 0.83, 0.95, 0, 0, 0.006, 1);
    }
  });
  m.scope("belt", () => {
    const q = h.qOfD(2.02, 1.1);
    // three bold ribs round the nose, the body's fine ones behind them
    wrapRibs(m, h, [[0.985, 1.065], [1.065, 1.145], [1.145, 1.225]], steps(-q, q, 26), 0.045);
    for (const s of [-1, 1]) wrapRibs(m, h, BELT_RIBS, (s > 0 ? [q, 2] : [-2, -q]), BELT_PROUD);
  });
  m.scope("mouldings", () => wrapRibs(m, h, MOULDINGS, [-2, ...steps(-1, 1, 24), 2], 0.022));
  m.scope("screens", () => {
    for (const s of [1, -1])
      SCREENS.forEach(([a, c], i) => {
        const [q0, q1] = s > 0 ? [a, c] : [-c, -a];
        pane(m, h, "ssDark", q0, q1, SILL + 0.04, HEAD - 0.02, 0, 0, 0.007, 3);
        pane(m, h, "cabGlass", q0 + 0.011, q1 - 0.011, SILL + 0.06, HEAD - 0.04, 0, 0, 0.013, 3);
        // the engineman's side has opening sashes: a bar across the two front panes
        if (s > 0 && i < 2) pane(m, h, "ssRib", q0 + 0.011, q1 - 0.011, HEAD - 0.24, HEAD - 0.215, 0, 0, 0.02, 3);
      });
  });
  m.scope("grilles", () => {
    const rows = 12, bars = 11, w = 0.0032;
    const ys = steps(GRILLE.y0, GRILLE.y1, rows);
    const col = (s: number, y: number, u: number) => s * (GRILLE.q0 + (grilleEdge(y) - GRILLE.q0) * u);
    for (const s of [1, -1]) {
      grid(m, h, "grille", ys, (r) => steps(0, 1, 6).map((u) => col(s, ys[r]!, u)), 0.006);
      // the open mesh: level slats across, thinner bars down
      for (let r = 1; r < rows; r++) {
        const y = ys[r]!;
        grid(m, h, "ss", [y - 0.008, y + 0.008], () => steps(0, 1, 6).map((u) => col(s, y, u)), 0.014);
      }
      for (let i = 1; i < bars; i++) grid(m, h, "ssDark", ys, (r) => [col(s, ys[r]!, i / bars) - w, col(s, ys[r]!, i / bars) + w], 0.01);
      // the rim round it
      const edge = [...ys.map((y): Pt => [col(s, y, 1), y]), ...[0.66, 0.33, 0].map((u): Pt => [col(s, GRILLE.y1, u), GRILLE.y1]), ...[...ys].reverse().map((y): Pt => [col(s, y, 0), y])];
      const mid: Pt = [s * 0.25, (GRILLE.y0 + GRILLE.y1) / 2];
      const P = ([q, y]: Pt, off: number): Vec3 => add(h.at(q, y), mul(h.normal(q, y), off));
      const grown = edge.map(([q, y]): Pt => [q + Math.sign(q - mid[0]) * 0.014, Math.min(3.6, y + (y >= GRILLE.y1 - 1e-6 ? 0.02 : 0))]);
      strip(m, "ssRib", edge.map((p) => P(p, 0.022)), grown.map((p) => P(p, 0.012)), (i) => h.normal(edge[i]![0], edge[i]![1]));
    }
  });
  m.scope("seams", () => {
    // the riveted joints of the smooth sheets, following the rake
    for (const q of [0.38, 0.72, 1.0]) for (const s of [1, -1]) grid(m, h, "ssDark", [1.235, SILL - 0.02], () => [s * q - 0.0035, s * q + 0.0035], 0.004);
  });
  m.scope("plate", () => {
    const share = (z: number) => Math.sign(z) * h.qOfZ(Math.abs(z) / SEC.W);
    const [y0, y1, hw] = [1.36, 1.89, 0.4];
    pane(m, h, "plateRed", -share(hw), share(hw), y0, y1, 0, 0, 0.012, 6);
    pane(m, h, "plateWhite", -share(hw - 0.04), share(hw - 0.04), y0 + 0.04, y1 - 0.04, 0, 0, 0.016, 6);
    pane(m, h, "zBlack", -share(hw - 0.05), share(hw - 0.05), y0 + 0.05, y1 - 0.05, 0, 0, 0.02, 6);
    for (const [text, y, ht] of [["BURLINGTON", 1.655, 0.115], ["ROUTE", 1.46, 0.115]] as const) {
      const w = ht * 0.39, gap = ht * 0.14;
      const pts = strokeText(text, -strokeWidth(text, w, gap) / 2, y, ht, w, gap, false, ht * 0.18).map(([u, v]): Vec3 => add(h.at(share(-u), v), mul(h.normal(share(-u), v), 0.025)));
      m.facets("plateWhite", pts, h.normal(0, y));
    }
  });
  m.scope("number", () => {
    for (const s of [1, -1]) {
      const [qa, qb] = [h.qOfD(2.44, 1.64), h.qOfD(2.97, 1.64)];
      pane(m, h, "ssRib", s > 0 ? qa : -qb, s > 0 ? qb : -qa, 1.54, 1.74, 0, 0, 0.005, 1);
      const ht = 0.14, w = ht * 0.64, gap = ht * 0.2;
      const pts = strokeText("9900", -strokeWidth("9900", w, gap) / 2, 1.57, ht, w, gap, false, ht * 0.2)
        .map(([u, v]): Vec3 => { const q = s * h.qOfD(2.705 - s * u, v); return add(h.at(q, v), mul(h.normal(q, v), 0.01)); });
      m.facets("zBlack", pts, [0, 0, s]);
    }
  });
  m.scope("headlight", () => {
    // a big round lamp standing out over the grilles, its housing tapering back into the cowl
    const [y, r] = [3.67, 0.215];
    const ring = (rr: number, yy: number) => ngon(20, rr, 0, 0, yy);
    m.sweep("ss", "x", ring(0.15, 3.6), X(2.65), ring(r, y), X(1.24));
    m.sweep("ssRib", "x", ring(r + 0.015, y), X(1.24), ring(r + 0.015, y), X(1.17));
    m.sweep("lampHead", "x", ring(r - 0.02, y), X(1.17), ring(r - 0.04, y), X(1.155));
  });
  m.scope("marker lamps", () => {
    for (const s of [1, -1]) {
      const [q, y] = [s * 0.86, 2.96], n = h.normal(q, y), c = h.at(q, y);
      const u = unit(cross([0, 1, 0], n)), v = cross(n, u);
      const disc = (r: number, off: number) => Array.from({ length: 10 }, (_, i): Vec3 => add(add(c, mul(n, off)), add(mul(u, r * Math.cos((i * Math.PI) / 5)), mul(v, r * Math.sin((i * Math.PI) / 5)))));
      m.slab("ss", disc(0.07, 0.035), mul(n, -0.06));
      m.slab("markerGreen", disc(0.05, 0.042), mul(n, -0.01));
    }
  });
}

// ---------------------------------------------------------------------------
// The observation car's lounge end

/** The lounge end's length: the plan is one long ellipse over it, the ribs' height inside the car's length. */
export const TAIL = 3.0;
const TAIL_SHAPE: EndShape = {
  join: TAIL,
  f: [[SEC.B, 0.72], [0.45, 0.45], [0.55, 0.24], [0.7, 0.09], [0.85, 0.035], [SEC.A, 0.026], [HEAD, 0.026], [2.9, 0.06], [3.05, 0.17], [3.18, 0.36], [3.3, 0.66], [3.4, 1.1], [SEC.C, 1.9]],
  len: [[0, TAIL]],
};
/** Where the chin stops ahead of the rear truck, leaning forward to its foot. */
const CHIN_END: readonly Pt[] = [[SEC.B, 1.38], [0.57, 1.64], [0.75, 1.84], [SEC.A, 2.02]];
/** The smooth sheet in the middle of the end, and its window. */
const PANEL_Z = 0.8;
const END_Z = 0.755;

/** The panel of the train's name along the flutes, from d0 to d1 ahead of the tail. */
export const NAME = { d0: 1.6, d1: 6.45, ribs: [3, 4] } as const;

/** The lounge end on the body's last slice, X(0) its tip's x. */
export function zephyrTail(m: MeshBuilder, body: SliceBody, X: (d: number) => number): void {
  const h = makeHull(TAIL_SHAPE, sectionOf(body, body.length), X);
  // columns close together round the tip, where the ellipse turns fastest
  const half = [0, 0.09, 0.18, 0.27, 0.36, 0.45, 0.54, 0.63, 0.72, 0.81, 0.9, 1];
  const all = [...half.slice(1).map((q) => -q).reverse(), ...half];
  m.scope("hull", () => shell(m, h, all));
  m.scope("chin", () => {
    const c = makeHull(TAIL_SHAPE, apronSection(SEC.B, SEC.wl), X);
    const core = c.qOfD(CHIN_END[0]![1], SEC.B) * 0.9;
    apron(m, c, [SEC.B, 0.45, 0.55, 0.7, 0.85, SEC.A], (y) => steps(core, c.qOfD(lerp(CHIN_END as Pt[], y), y), 3).slice(1), core);
  });
  const qp = h.qOfZ(PANEL_Z / SEC.W);
  const [i0, i1] = NAME.ribs, qn = h.qOfD(NAME.d0, 1.63);
  const run = (s: number, a: number, c: number, n: number) => (s > 0 ? steps(a, c, n) : steps(-c, -a, n));
  m.scope("fluting", () => {
    for (const s of [1, -1]) {
      wrapRibs(m, h, FLUTES.filter((_, i) => i < i0 || i > i1), run(s, qp, 1, 9), FLUTE_PROUD);
      wrapRibs(m, h, FLUTES.slice(i0, i1 + 1), run(s, qp, qn, 4), FLUTE_PROUD);
    }
  });
  m.scope("lettering", () => {
    // the smooth panel of the train's name, carried on from the straight side round the first of the curve
    const [y0, y1] = [FLUTES[i0]![0], FLUTES[i1]![1]], e = Math.sign(X(0) - X(1));
    const P = (q: number, y: number, off: number): Vec3 => add(h.at(q, y), mul(h.normal(q, y), off));
    for (const s of [1, -1]) {
      const qs = run(s, qn, 1, 5);
      grid(m, h, "ss", [y0, y1], () => qs, 0.018);
      for (const [y, dir] of [[y0, -1], [y1, 1]] as const) strip(m, "ssDark", qs.map((q) => P(q, y, 0)), qs.map((q) => P(q, y, 0.018)), () => [0, dir, 0]);
      strip(m, "ssDark", [P(s * qn, y0, 0), P(s * qn, y1, 0)], [P(s * qn, y0, 0.018), P(s * qn, y1, 0.018)], () => [e, 0, 0]);
      // d counts forward from the tail here, so the reading direction turns round with it
      const ht = 0.172, w = ht * 1.26, gap = ht * 0.36, mid = (NAME.d0 + NAME.d1) / 2;
      const pts = strokeText("BURLINGTON-ZEPHYR", -strokeWidth("BURLINGTON-ZEPHYR", w, gap) / 2, (y0 + y1 - ht) / 2, ht, w, gap, false, ht * 0.21).map(([u, v]): Vec3 => {
        const d = mid - e * s * u;
        if (d < TAIL) return P(s * h.qOfD(d, v), v, 0.024);
        const side = sideAt(body, body.length + TAIL - d, v, s);
        return add([X(d), v, side.z], mul(side.n, 0.022));
      });
      m.facets("zBlack", pts, [0, 0, s]);
    }
  });
  m.scope("belt", () => wrapRibs(m, h, BELT_RIBS, steps(-1, 1, 24), BELT_PROUD));
  m.scope("mouldings", () => wrapRibs(m, h, MOULDINGS, steps(-1, 1, 24), 0.026));
  m.scope("end panel", () => {
    for (const s of [1, -1]) grid(m, h, "ssDark", [1.24, SILL - 0.02], () => [s * (qp - 0.012), s * (qp - 0.005)], 0.004);
    // the louvres low on either side of its middle
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) {
      const y = 1.31 + i * 0.045, [a, c] = s > 0 ? [0.05, 0.13] : [-0.13, -0.05];
      wrapRibs(m, h, [[y, y + 0.034]], [a, c], 0.016);
    }
  });
  m.scope("lounge windows", () => {
    // one tall band of glass round the end: the end window, a long curved one either side, one more behind it
    const [y0, y1] = [SILL + 0.045, HEAD - 0.03];
    const glaze = (q0: number, q1: number, n: number) => {
      pane(m, h, "ssDark", q0, q1, y0, y1, 0.028, 0.08, 0.006, n);
      pane(m, h, "glass", q0 + 0.008, q1 - 0.008, y0 + 0.018, y1 - 0.018, 0.026, 0.07, 0.012, n);
    };
    const qe = h.qOfZ(END_Z / SEC.W), qa = h.qOfD(0.66, 2.4), qb = h.qOfD(1.82, 2.4), qc = h.qOfD(1.94, 2.4);
    glaze(-qe, qe, 8);
    for (const s of [1, -1]) for (const [a, c, n] of [[qa, qb, 6], [qc, 0.998, 5]] as const) glaze(s > 0 ? a : -c, s > 0 ? c : -a, n);
  });
  m.scope("dome seams", () => {
    for (const q of [0.45, 0.72, 0.985]) for (const s of [1, -1]) grid(m, h, "ssDark", h.ys.filter((y) => y >= SEC.S && y < 3.44), () => [s * q - 0.005, s * q + 0.005], 0.005);
  });
  m.scope("back-up lamp", () => {
    // the single round lamp of 1934 on top of the dome, its housing running into the roof
    const [y, r] = [3.27, 0.17];
    // each length from d1 back to d0 (d counts forward from the tail, as x does)
    const drum = (mat: string, r0: number, ya: number, d0: number, r1: number, yb: number, d1: number) => m.sweep(mat, "x", ngon(16, r1, 0, 0, yb), X(d1), ngon(16, r0, 0, 0, ya), X(d0));
    drum("ss", 0.09, 3.33, 1.35, r, y, 0.12);
    drum("ssRib", r + 0.012, y, 0.12, r + 0.012, y, 0.06);
    drum("backLamp", r - 0.02, y, 0.06, r - 0.035, y, 0.045);
  });
}
