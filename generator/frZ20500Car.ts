// The cars of the SNCF Z 20500 behind the cab's face (frZ20500Nose.ts), from the same photographs and
// fitted cameras (assets/sncf-z20500/SOURCES.md): the body's changing section, the paint of the sides
// as one layer cut along its outlines, the upper deck's windows, the equipment on the sides, the roof
// with the cab's sunken deck and the pantograph's well, the bogies and what hangs under the floor.
//
// The motor car is measured by d behind the nose's tip, the trailer by d behind its front coupling
// plane. The side is upright to a crease (3.54) and leans from there to the roof's edge (3.81); along
// the upper deck it leans from the windows' foot (2.94), so the deck stands back between the ends.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import type { LeafShape } from "./usTransit.ts";
import { extrude } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { between, laid, painted, put, rect, ribbon, word, type Face, type Field, type Poly } from "./frRegiolisNose.ts";
import { disc, quad, rounded } from "./frRegio2nNose.ts";
import { BODY, JOIN, REACH, SIDE_EDGE, smallLeaf, sncfLogo, type LayFn } from "./frZ20500Nose.ts";

export type Scheme = "transilien" | "ileDeFrance";
type At = (d: number) => number;

/** Lengths over the couplers: the motor car ZBe and the long trailer ZRBe (fr.wikipedia); the kit's gap at an inner end. */
export const MOTOR_LENGTH = 25.1;
export const TRAILER_LENGTH = 26.4;
export const GAP = 0.25;
/** The motor car's body ends here behind the tip. */
const MOTOR_END = MOTOR_LENGTH - REACH - GAP;
const TRAILER_END = TRAILER_LENGTH - GAP;

/** What stands where along a car. */
interface Layout {
  from: number; to: number;
  doors: readonly [number, number];
  lower: Pt[]; upper: Pt[]; mid: Pt[];
  /** The upper deck's stretch, where the side leans from its windows' foot. */
  deck: Pt;
  /** The grey sole bar along the well: its slanted ends, [d at its head, d at its foot]. */
  sole: readonly [Pt, Pt];
  bogies: readonly [number, number];
}
const row = (from: number, n: number, w: number, pitch: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [from + i * pitch, from + i * pitch + w]);
/** Doors 1.6 m wide centred here; the rows' heights. */
export const DOOR_W = 1.6;
export const DOOR = [1.02, 3.22, 1.985, 2.905] as const;
export const LOWER = [1.26, 2.115] as const;
const UPPER = [3.0, 3.785] as const;
export const MID = [2.045, 2.91] as const;
export const MOTOR: Layout = {
  from: JOIN, to: MOTOR_END, doors: [7.13, 17.85],
  lower: row(8.76, 5, 1.24, 1.56), upper: row(8.78, 5, 1.2, 1.585), mid: [[18.98, 19.58], [19.87, 21.05]],
  deck: [8.55, 16.5], sole: [[5.05, 5.7], [20.15, 19.5]], bogies: [3.65, 21.45],
};
export const TRAILER: Layout = {
  from: GAP, to: TRAILER_END, doors: [3.2, TRAILER_LENGTH - 3.2],
  lower: row(5.72, 10, 1.2, 1.545), upper: row(5.72, 10, 1.2, 1.545), mid: [[0.8, 1.45]],
  deck: [5.52, 21.02], sole: [[4.9, 5.5], [21.5, 20.9]], bogies: [3.2, TRAILER_LENGTH - 3.2],
};
/** The crew door, the equipment panels with their grilles, [d0, d1, y0, y1]. */
const CREW = [4.8, 5.41] as const;
type Box = readonly [number, number, number, number];
const PANELS: ReadonlyArray<{ seam: Box; grille: Box }> = [
  { seam: [2.57, 4.71, 1.325, 3.53], grille: [2.63, 4.69, 2.535, 3.325] },
  { seam: [21.13, 22.67, 1.27, 3.53], grille: [21.17, 22.55, 2.245, 3.275] },
];
/** The upper deck's foot. */
const FOLD = 2.94;
const HEM = 0.98;

// ---------------------------------------------------------------------------
// the body's section

/** The arched roof from its edge to the crown, [half width, y]. */
const ARCH: Pt[] = [[BODY.edge[0], BODY.edge[1]], [1.19, 3.925], [1.02, 4.045], [0.8, 4.15], [0.54, 4.235], [0.27, 4.295], [0, BODY.C]];
const archY = (z: number): number => { for (let i = 0; i + 1 < ARCH.length; i++) { const a = ARCH[i]!, b = ARCH[i + 1]!; if (z >= b[0]) return a[1] + ((b[1] - a[1]) * (a[0] - z)) / (a[0] - b[0]); } return BODY.C; };
/** The roof cut open to a flat deck `floor` high inside half width `cut`. */
const sunken = (cut: number, floor: number): Pt[] => {
  const k = (i: number): number => BODY.edge[0] + ((cut - BODY.edge[0]) * i) / 3;
  return [[BODY.edge[0], BODY.edge[1]], [k(1), archY(k(1))], [k(2), archY(k(2))], [cut, archY(cut)], [cut, floor], [cut * 0.5, floor]];
};
/** The cab's flat deck runs back between two cheeks growing out of the roof's edge; the well over the motor bogie. */
const DECK = { start: 1.35, end: 6.25, cut: 0.74 } as const;
export const WELL = { start: 19.55, cut: 1.06, floor: 3.84 } as const;
const cheek = (d: number): number => (d <= DECK.start ? 1.13 : 1.13 + ((DECK.cut - 1.13) * Math.min(1, (d - DECK.start) / (DECK.end - DECK.start))));

/** Each car's own section over the kit's body: d behind the body's front end. */
export function section(b: SliceBody, end: boolean): SliceBody {
  const l = end ? MOTOR : TRAILER, from = l.from, step = 0.004;
  const deck = (d: number): boolean => d + from > l.deck[0] && d + from < l.deck[1];
  const low = (d: number): number => (!end ? 0 : d + from < DECK.end ? 1 : d + from > WELL.start ? 2 : 0);
  const cuts = [...l.deck, ...(end ? [DECK.end, WELL.start] : [])].flatMap((d) => [d - from - step, d - from + step]);
  // the kit's stations along a straight stretch of the belly draw nothing: only its bends and the cuts are kept
  const kit = b.stations, same = (p: number, q: number): boolean => Math.abs(b.B(p) - b.B(q)) < 1e-6 && Math.abs(b.Y(p) - b.Y(q)) < 1e-6 && Math.abs(b.A(p) - b.A(q)) < 1e-6;
  const bends = kit.filter((d, i) => i === 0 || i === kit.length - 1 || !same(d, kit[i - 1]!) || !same(d, kit[i + 1]!));
  const stations = [...new Set([...bends, ...cuts, ...(end ? [DECK.start - from] : [])])].sort((p, q) => p - q);
  return {
    ...b, stations,
    S: (d) => (deck(d) ? FOLD : BODY.S),
    C: (d) => (low(d) === 1 ? BODY.low : low(d) === 2 ? WELL.floor : BODY.C),
    arcProfile: (d) => (low(d) === 1 ? sunken(cheek(d + from), BODY.low) : low(d) === 2 ? sunken(WELL.cut, WELL.floor) : ARCH.slice(0, -1)),
  };
}

// ---------------------------------------------------------------------------
// paint

/** A Transilien fruit round a door and its white pear, about the door's middle, u toward the viewer's right: its low corner on the left on both sides of the train. */
const FRUIT_POINTS: Pt[] = [[0.05, 3.125], [-0.27, 3.0], [-0.61, 2.79], [-0.97, 2.49], [-1.27, 2.13], [-1.42, 1.83], [-1.45, 1.63], [-1.37, 1.4], [-1.2, 1.24], [-0.87, 1.17], [-0.35, 1.215], [0.25, 1.35], [0.72, 1.53], [1.05, 1.72], [1.185, 1.93], [1.14, 2.13], [0.95, 2.5], [0.66, 2.88], [0.36, 3.08]];
const PEAR_POINTS: Pt[] = [[0.12, 3.425], [-0.32, 3.31], [-0.68, 3.12], [-1.06, 2.86], [-1.42, 2.52], [-1.68, 2.18], [-1.79, 1.88], [-1.775, 1.65], [-1.64, 1.41], [-1.37, 1.21], [-0.94, 1.075], [-0.4, 0.99], [0.3, 1.0], [0.83, 1.13], [1.15, 1.3], [1.33, 1.5], [1.4, 1.72], [1.38, 2.05], [1.17, 2.62], [0.82, 3.13], [0.52, 3.35]];
/** An outline with a point more on each side, on the curve through its neighbours. */
const smooth = (p: readonly Pt[]): Pt[] => p.flatMap((b, i): Pt[] => {
  const n = p.length, a = p[(i + n - 1) % n]!, c = p[(i + 1) % n]!, d = p[(i + 2) % n]!, at = (k: 0 | 1): number => (9 * (b[k] + c[k]) - a[k] - d[k]) / 16;
  return Math.hypot(c[0] - b[0], c[1] - b[1]) > 0.24 ? [b, [at(0), at(1)]] : [b];
});
const FRUIT = smooth(FRUIT_POINTS);
const PEAR = smooth(PEAR_POINTS);
/** The fruits' paints: the motor car's doors, the trailer's. */
const FRUITS: Record<"end" | "middle", readonly [string, string]> = { end: ["raspberry", "apple"], middle: ["orange", "sky"] };

/** The motor car's leaf under its cab window, by height: its front and rear edges, [y, d, d]; the stalk. */
const LEAF: ReadonlyArray<readonly [number, number, number]> = [[1.605, 0.93, 1.1], [1.635, 0.875, 1.32], [1.68, 0.838, 1.5], [1.74, 0.81, 1.64], [1.81, 0.79, 1.765], [1.9, 0.777, 1.89], [2.0, 0.776, 1.985], [2.15, 0.8, 2.09], [2.29, 0.862, 2.16], [2.43, 0.965, 2.22], [2.54, 1.082, 2.25], [2.65, 1.22, 2.278], [2.76, 1.39, 2.3], [2.86, 1.565, 2.32], [3.01, 1.78, 2.345], [3.17, 1.975, 2.363], [3.3, 2.12, 2.377], [3.53, 2.375, 2.385]];
const STALK: Pt[] = [[0.84, 1.68], [0.735, 1.225], [0.795, 1.225], [0.85, 1.275], [0.97, 1.63]];

/** The band between the decks. */
const BAND: Pt = [2.105, 2.93];

const fieldOf = (mat: string, ...polys: Poly[]): Field => ({ mat, polys });
const doorSpan = (dc: number): Pt => [dc - DOOR_W / 2, dc + DOOR_W / 2];
/** An outline about a door as it lies on side s, [d, y] (the car facing +X). */
const beside = (p: readonly Pt[], dc: number, s: number): Pt[] => p.map((q): Pt => [dc - s * q[0], q[1]]);

/** Outlines laid flat over the upright side, `proud` off its paint, none in the `holes` (the doorways, the windows). */
function over(mat: string, polys: readonly Poly[], holes: readonly Poly[], proud: number): Face[] {
  const plane: Face = { mat: "", p: [[-60, -60, BODY.W + 0.004 + proud], [90, -60, BODY.W + 0.004 + proud], [0, 90, BODY.W + 0.004 + proud]], n: [0, 0, 1] };
  return painted([plane], "side", [{ mat: "", polys: [...holes] }, { mat, polys: [...polys] }]).filter((f) => f.mat !== "");
}
/** The Transilien shapes on the side: each door's fruit on its pear, behind the windows' frames, and the cab's leaf. */
function shapes(end: boolean, s: number): Face[] {
  const l = end ? MOTOR : TRAILER, mats = FRUITS[end ? "end" : "middle"], out: Face[] = [];
  l.doors.forEach((dc, i) => {
    const near = (list: readonly Pt[], y: Pt): Poly[] => list.filter((w) => w[1] > dc - 1.8 && w[0] < dc + 1.8).map((w) => rounded(w[0], w[1], y[0], y[1], 0.1, 2));
    const holes = [rect(...doorSpan(dc), 0, DOOR[1]), ...near(l.lower, [LOWER[0], LOWER[1]]), ...near(l.mid, [MID[0], MID[1]])];
    out.push(...over("white", [beside(PEAR, dc, s)], holes, 0.003), ...over(mats[i]!, [beside(FRUIT, dc, s)], holes, 0.007));
  });
  if (end) out.push(...over("leaf", [...between(LEAF.map((p): Pt => [p[1], p[0]]), LEAF.map((p): Pt => [p[2], p[0]])), STALK], [], 0.004));
  return out;
}

/** The colour fields of one side, the first over a place giving its paint; a doorway stays open. */
function fields(end: boolean, scheme: Scheme): Field[] {
  const l = end ? MOTOR : TRAILER, [f, r] = l.doors, out: Field[] = l.doors.map((dc): Field => fieldOf("", rect(...doorSpan(dc), 0, DOOR[1])));
  if (scheme === "transilien") return [...out, fieldOf("white", rect(end ? f : l.from, l.to, BAND[0], BAND[1]))];
  const h = DOOR_W / 2;
  if (end) out.push(fieldOf("navy", [[0.9, 1.93], [f - h, 1.93], [f - h, 3.262], [1.174, 3.262]], rect(f + h, r - h, BAND[0], BAND[1]), rect(r + h, l.to, BAND[0], BAND[1])));
  else out.push(fieldOf("navy", rect(l.from, l.to, BAND[0], BAND[1])));
  return out;
}

/** A flat outline on the side between two heights, [y, z] at its foot and head: [d, y] corners. */
function sheet(mat: string, a: Pt, b: Pt, p: readonly Pt[]): Face[] {
  const z = (y: number): number => a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n: Vec3 = [0, (a[1] - b[1]) / l, (b[0] - a[0]) / l], v = (q: Pt): Vec3 => [q[0], q[1], z(q[1])], out: Face[] = [];
  for (let i = 1; i + 1 < p.length; i++) out.push({ mat, p: [v(p[0]!), v(p[i]!), v(p[i + 1]!)], n });
  return out;
}
/** The painted skin of one side, 4 mm off the body: upright to the deck's foot, upright and leaning over the ends, leaning along the deck. */
function skin(end: boolean): Face[] {
  const l = end ? MOTOR : TRAILER, W = BODY.W + 0.004, E: Pt = [BODY.edge[1] + 0.0015, BODY.edge[0] + 0.0037], fold: Pt = [BODY.S + 0.001, W], foot: Pt = [FOLD + 0.0005, W];
  const quadOf = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
  const flat = (p: readonly Pt[]): Face[] => sheet("body", [HEM, W], fold, p), [a, b] = l.deck;
  const out: Face[] = [];
  if (end) {
    // the cab's side starts at the face's crease
    const [h, k, c, e] = [SIDE_EDGE[0]!, SIDE_EDGE[1]!, SIDE_EDGE[2]!, SIDE_EDGE[3]!], mid: Pt = [k[0] + ((c[0] - k[0]) * (foot[0] - k[1])) / (c[1] - k[1]), foot[0]];
    out.push(...flat([h, [JOIN, h[1]], [JOIN, foot[0]], mid, k]), ...flat([mid, [JOIN, foot[0]], [JOIN, fold[0]], [c[0], fold[0]]]));
    out.push(...sheet("body", fold, E, [[c[0], fold[0]], [JOIN, fold[0]], [JOIN, E[0]], [e[0], E[0]]]));
  }
  out.push(...flat(quadOf(l.from, l.to, HEM, foot[0])));
  for (const z of [[l.from, a], [b, l.to]] as Pt[]) out.push(...flat(quadOf(z[0], z[1], foot[0], fold[0])), ...sheet("body", fold, E, quadOf(z[0], z[1], fold[0], E[0])));
  out.push(...sheet("body", foot, E, quadOf(a, b, foot[0], E[0])));
  return out;
}

/** The double doors' leaves in their scheme: what lies on each leaf, sliding with it (the car kit's LeafShape: u outward from the leaves' meeting edge). */
export function leafShapes(end: boolean, scheme: Scheme): LeafShape[] {
  const out: LeafShape[] = [], half = DOOR_W / 2, mats = FRUITS[end ? "end" : "middle"];
  // the leaf's window, 0.46 m wide in a dark rounded seal, nearer the meeting edge than the jamb
  const g: Pt = [0.4 - LEAF_GLASS / 2, 0.4 + LEAF_GLASS / 2];
  for (const door of [0, 1]) {
    for (const s of [1, -1]) for (const k of [1, -1]) {
      const inner = k > 0 === (door === 0), add = (mat: string, pts: readonly Pt[], proud: number): void => { out.push({ mat, inner, pts, door: door * 2 + (k > 0 ? 1 : 0), side: s, proud }); };
      if (scheme === "transilien") {
        const on = (p: readonly Pt[]): Pt[] => p.map((q): Pt => [-s * k * q[0], q[1]]);
        const holes = [rect(g[0], g[1], DOOR[2], DOOR[3]), rect(-3, 0.012, 0, 4), rect(half - 0.02, 4, 0, 4), rect(0.012, half - 0.02, 0, DOOR[0] + 0.012), rect(0.012, half - 0.02, DOOR[1] - 0.02, 4)];
        const lie = (mat: string, p: readonly Pt[], proud: number): void => { for (const f of over(mat, [on(p)], holes, 0)) add(mat, f.p.map((q): Pt => [q[0], q[1]]), proud); };
        lie("white", PEAR, 0.0125); lie(mats[door]!, FRUIT, 0.0165);
      }
      const o = rounded(g[0] - 0.03, g[1] + 0.03, DOOR[2] - 0.03, DOOR[3] + 0.03, 0.1, 2), i = rounded(g[0] + 0.012, g[1] - 0.012, DOOR[2] + 0.012, DOOR[3] - 0.012, 0.075, 2);
      for (let q = 0; q < o.length; q++) { const w = (q + 1) % o.length; add("rubber", [o[q]!, o[w]!, i[w]!, i[q]!], 0.021); }
      add("rubber", rect(0, 0.022, DOOR[0] + 0.03, DOOR[1] - 0.03), 0.021);
      // the handle by the meeting edge
      add("handrail", rect(0.05, 0.105, 1.83, 2.03), 0.025); add("slot", rect(0.065, 0.09, 1.86, 1.95), 0.029);
    }
  }
  return out;
}
export const LEAF_GLASS = 0.46;

/** Everything painted or laid on one side. */
function sidePaint(m: MeshBuilder, X: At, e: number, s: number, end: boolean, scheme: Scheme): void {
  const l = end ? MOTOR : TRAILER, base = skin(end), t = scheme === "transilien", W = BODY.W;
  m.scope("paint", () => put(m, X, e, painted(base, "side", fields(end, scheme)).filter((f) => f.mat !== ""), s));
  if (t) m.scope("fruits", () => put(m, X, e, shapes(end, s), s));
  const lay: LayFn = (mat, polys, proud) => put(m, X, e, laid(base, "side", mat, polys, proud), s);
  /** Outlines read from the left about d. */
  const read = (d: number): LayFn => (mat, polys, proud) => lay(mat, polys.map((p): Poly => p.map((q): Pt => [d - s * e * q[0], q[1]])).map((p) => (s * e > 0 ? [...p].reverse() : p)), proud);
  const line = (pts: Poly, w = 0.014): void => lay("seam", ribbon(pts, w), 0.01);
  const box = (b: Box): Pt[] => [[b[0], b[2]], [b[1], b[2]], [b[1], b[3]], [b[0], b[3]], [b[0], b[2]]];
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, ...side(s, z0, z1));
  const rod = (mat: string, r: number, ...p: Vec3[]): void => { for (let i = 0; i + 1 < p.length; i++) m.rod(mat, [X(p[i]![0]), p[i]![1], s * p[i]![2]], [X(p[i + 1]![0]), p[i + 1]![1], s * p[i + 1]![2]], r, 6, false); };
  m.scope("upper windows", () => {
    for (const w of l.upper) {
      lay("frameLight", [rounded(w[0], w[1], UPPER[0], UPPER[1], 0.1, 2)], 0.005);
      lay("glass", [rounded(w[0] + 0.045, w[1] - 0.045, UPPER[0] + 0.045, UPPER[1] - 0.045, 0.06, 2)], 0.01);
      lay("frameLight", [rect(w[0] + 0.03, w[1] - 0.03, 3.41, 3.445)], 0.016);
    }
  });
  m.scope("window bars", () => {
    for (const w of l.lower) cube("frameLight", w[0] + 0.02, w[1] - 0.02, 1.755, 1.795, W - 0.01, W + 0.03);
    for (const w of l.mid) cube("frameLight", w[0] + 0.02, w[1] - 0.02, 2.43, 2.47, W - 0.01, W + 0.03);
  });
  m.scope("door gear", () => {
    l.doors.forEach((dc) => {
      const [a, b] = doorSpan(dc);
      line([[a - 0.012, HEM], [a - 0.012, DOOR[1] + 0.012], [b + 0.012, DOOR[1] + 0.012], [b + 0.012, HEM]], 0.02);
      // the rail the leaves hang on; the silver bar under the sill on its brackets
      cube("rail", dc - 1.78, dc + 1.78, 3.235, 3.275, W, W + 0.065);
      cube("handrail", dc - 1.55, dc + 1.55, 0.872, 0.9, W - 0.02, W + 0.045);
      // the folding step's flap under the leaves
      cube("flap", a + 0.03, b - 0.03, 0.9, 1.0, W - 0.03, W + 0.034);
      for (const k of [-1.35, -0.05, 1.25]) cube("caseDark", dc + k, dc + k + 0.09, 0.79, 0.872, W - 0.06, W + 0.03);
      // the vent by the roof's edge
      const v = dc - 0.35;
      lay("slot", [0, 1, 2, 3, 4].map((i): Poly => rect(v, v + 0.7, 3.585 + i * 0.041, 3.609 + i * 0.041)), 0.004);
    });
    // the push buttons, the small display and the stickers beside the deck
    for (const [d, k] of [[l.deck[0], 1], [l.deck[1], -1]] as Pt[]) {
      const span = (a: number, b: number): Pt => [Math.min(d + k * a, d + k * b), Math.max(d + k * a, d + k * b)], p = span(0.24, 0.35), q = span(0.24, 0.8);
      cube("switchBox", p[0], p[1], 2.42, 2.76, W, W + 0.028);
      for (const y of [2.5, 2.59, 2.68]) lay(y > 2.6 ? "slot" : "buttonGreen", [disc((p[0] + p[1]) / 2, y, 0.028, 0.028, 8)], 0.032);
      cube("handrail", q[0], q[1], 2.25, 2.375, W, W + 0.028);
      lay("slot", [rect(q[0] + 0.05, q[1] - 0.05, 2.28, 2.345)], 0.032);
      if (t) { read(d + k * 0.78)("leaf", smallLeaf(0, 2.56, 0.24), 0.005); sncfLogo(read(d + k * 0.98), 0, 2.46, 0.17, 0.09, 0.005); }
    }
  });
  m.scope("sole", () => {
    const [f, r] = l.sole, z = side(s, W - 0.05, W + 0.0055), foot = 0.47;
    const outline: Pt[] = [[f[1], foot], [r[1], foot], [r[0], HEM], [f[0], HEM]];
    const p = outline.map((q): [number, number] => [X(q[0]), q[1]]);
    extrude(m, "sole", "z", e > 0 ? [...p].reverse() : p, z);
  });
  if (!end) {
    m.scope("ends", () => {
      if (t) read(1.5)("white", word("ZRB 201535", 0, 1.1, 0.12, 0.064, 0.02, 0.02), 0.005);
    });
    return;
  }
  m.scope("cab side", () => {
    // the window in its bright frame, its bar and gutter, the rail to hold on under it
    const w: Box = [1.23, 1.94, 2.07, 3.18];
    const ring = (o: Box, h: number): void => { cube("frameCab", o[0], o[1], o[2], o[2] + h, W, W + 0.03); cube("frameCab", o[0], o[1], o[3] - h, o[3], W, W + 0.03); cube("frameCab", o[0], o[0] + h, o[2] + h, o[3] - h, W, W + 0.03); cube("frameCab", o[1] - h, o[1], o[2] + h, o[3] - h, W, W + 0.03); };
    ring(w, 0.055);
    lay("glass", [rect(w[0] + 0.05, w[1] - 0.05, w[2] + 0.05, w[3] - 0.05)], 0.012);
    cube("frameCab", w[0] + 0.05, w[1] - 0.05, 2.56, 2.605, W, W + 0.024);
    cube("rail", 1.14, 2.02, 3.2, 3.235, W, W + 0.06);
    rod("handrail", 0.016, [1.18, 2.03, W], [1.2, 2.01, W + 0.06], [1.94, 2.01, W + 0.06], [1.96, 2.03, W]);
    rod("handrail", 0.018, [1.2, 1.2, W], [1.22, 1.2, W + 0.07], [1.94, 1.2, W + 0.07], [1.96, 1.2, W]);
    line([[JOIN, 1.17], [4.6, 1.17]], 0.008);
    if (t) read(1.42)("white", word("ZB 20834", 0, 1.28, 0.105, 0.05, 0.017, 0.018), 0.005);
    else sncfLogo(read(2.06), 0, 1.3, 0.94, 0.5, 0.005, s * e < 0);
  });
  m.scope("equipment panels", () => {
    for (const q of PANELS) {
      line(box(q.seam), 0.016);
      const g = q.grille, n = Math.round((g[1] - g[0]) / 0.098), w = (g[1] - g[0]) / n;
      cube("grille", g[0], g[1], g[2], g[3], W, W + 0.05);
      lay("grilleRib", Array.from({ length: n }, (_, i): Poly => rect(g[0] + (i + 0.27) * w, g[0] + (i + 0.73) * w, g[2] + 0.02, g[3] - 0.02)), 0.05);
      cube("rail", g[0] + 0.12, g[1] - 0.12, g[3] + 0.03, g[3] + 0.06, W, W + 0.05);
      for (const d of [g[0] + 0.12, g[1] - 0.24]) lay("slot", [rect(d, d + 0.12, g[3] + 0.08, g[3] + 0.17)], 0.004);
    }
    // the hatches ahead of the gangway: a plain one, a louvred one low on the side
    line(box([23.0, 23.7, 2.0, 3.03]));
    cube("rail", 22.99, 23.71, 1.73, 1.76, W, W + 0.04);
    line(box([22.99, 23.71, 1.3, 1.73]));
    lay("slot", [0, 1, 2, 3, 4, 5, 6].map((i): Poly => rect(23.05 + i * 0.09, 23.09 + i * 0.09, 1.36, 1.68)), 0.004);
  });
  m.scope("crew door", () => {
    const [a, b] = CREW, o = rounded(a, b, 1.33, 3.17, 0.12, 2);
    lay("seam", ribbon([...o, o[0]!], 0.018), 0.01);
    lay("slot", [rect(b - 0.13, b - 0.04, 1.4, 2.0)], 0.004);
    cube("handrail", b - 0.27, b - 0.2, 1.93, 2.06, W, W + 0.05);
    for (const d of [a - 0.05, b + 0.06]) rod("handrail", 0.02, [d, 2.68, W], [d, 2.62, W + 0.08], [d, 1.24, W + 0.08], [d, 1.18, W]);
    // the foothold in the hem and the lifting bracket beside it
    lay("slot", [rect(a + 0.02, b - 0.1, 1.05, 1.15)], 0.004);
    cube("handrail", a + 0.04, b - 0.02, 1.03, 1.055, W, W + 0.06);
    cube("bracket", a - 0.3, a - 0.08, 1.0, 1.2, W, W + 0.05);
  });
}

// ---------------------------------------------------------------------------
// the roof

const cubeAt = (m: MeshBuilder, X: At, mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);

function roof(m: MeshBuilder, X: At, e: number, end: boolean): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => cubeAt(m, X, mat, d0, d1, y0, y1, z0, z1);
  /** Ribs over the arch where its sheets meet. */
  const seamAt = (d: number): void => { for (const s of [1, -1]) for (let i = 0; i + 1 < ARCH.length; i++) { const a = ARCH[i]!, b = ARCH[i + 1]!, v = (dd: number, p: Pt): Vec3 => [X(dd), p[1] + 0.004, s * (p[0] + 0.002)]; quad(m, "roofSeam", v(d, a), v(d + 0.03, a), v(d + 0.03, b), v(d, b), [0, a[0] - b[0], s * (b[1] - a[1])]); } };
  m.scope("roof seams", () => { for (const d of end ? [6.6, 9.9, 13.2, 16.5, 19.3] : [2.4, 5.6, 8.8, 13.2, 17.6, 20.8, 24.0]) seamAt(d); });
  if (!end) return;
  m.scope("cab deck", () => {
    // the deck's own dull sheet between the cheeks, the end of the arch behind it
    const y = BODY.low + 0.004, back = DECK.end - 0.02;
    quad(m, "deckSheet", [X(0.93), y, 1.1], [X(0.93), y, -1.1], [X(back), y, -DECK.cut + 0.004], [X(back), y, DECK.cut - 0.004], [0, 1, 0]);
    for (const s of [1, -1]) { const p: Pt[] = [...ARCH.filter((q) => q[0] < DECK.cut), [DECK.cut, archY(DECK.cut)] as Pt].sort((a, b) => a[0] - b[0]), pts: Vec3[] = []; for (let i = 0; i + 1 < p.length; i++) pts.push([X(DECK.end - 0.01), BODY.low, 0], [X(DECK.end - 0.01), p[i]![1], s * p[i]![0]], [X(DECK.end - 0.01), p[i + 1]![1], s * p[i + 1]![0]]); pts.push([X(DECK.end - 0.01), BODY.low, 0], [X(DECK.end - 0.01), BODY.low, s * DECK.cut], [X(DECK.end - 0.01), archY(DECK.cut), s * DECK.cut]); m.facets("deckWall", pts, [e, 0, 0]); }
  });
  m.scope("cab ventilator", () => {
    // the dark box with sloping sides, its lid and feet, the round fan in its rear face
    const lo: Array<[number, number, number]> = [[1.42, 2.72, 0.62], [1.62, 2.5, 0.42]], y0 = BODY.low, y1 = 4.29;
    const v = (k: number, end1: number, s: number): Vec3 => [X(lo[k]![end1]!), k ? y1 : y0, s * lo[k]![2]];
    for (const s of [1, -1]) quad(m, "roofBox", v(0, 0, s), v(0, 1, s), v(1, 1, s), v(1, 0, s), [0, 0.5, s]);
    quad(m, "roofBox", v(0, 0, 1), v(0, 0, -1), v(1, 0, -1), v(1, 0, 1), [e, 0.6, 0]);
    quad(m, "roofBox", v(0, 1, 1), v(0, 1, -1), v(1, 1, -1), v(1, 1, 1), [-e, 0.6, 0]);
    cube("roofBoxLid", 1.59, 2.53, y1 - 0.01, y1 + 0.025, -0.45, 0.45);
    const back = (r: number, k: number, h: number): Vec3 => { const a = (k / 14) * 2 * Math.PI, y = 4.13 + r * Math.sin(a) * 0.82; return [X(2.72 - ((y - y0) * 0.22) / (y1 - y0) + h), y + h * 0.6, r * Math.cos(a)]; };
    for (const [mat, r, h] of [["roofBoxLid", 0.145, 0.006], ["slot", 0.12, 0.011]] as Array<[string, number, number]>) { const pts: Vec3[] = []; for (let k = 1; k + 1 < 14; k++) pts.push(back(r, 0, h), back(r, k, h), back(r, k + 1, h)); m.facets(mat, pts, [-e, 0.6, 0]); }
    for (const s of [1, -1]) for (const d of [1.55, 2.4]) cube("roofBoxLid", d, d + 0.16, y0, y0 + 0.09, ...side(s, 0.58, 0.7));
  });
  m.scope("aerials", () => {
    m.prism("roofBoxLid", ngon(8, 0.05, 0, X(1.18), 0.12), BODY.low, 4.09);
    m.prism("roofBoxLid", ngon(10, 0.1, 0, X(3.0), -0.42), BODY.low, 4.06);
    cube("roofBoxLid", 3.35, 3.8, BODY.low, 4.12, -0.2, 0.2);
    m.prism("insulator", ngon(8, 0.055, 0, X(3.57), 0), 4.12, 4.25); m.prism("roofBoxLid", ngon(8, 0.09, 0, X(3.57), 0), 4.25, 4.3);
  });
  m.scope("pantograph well", () => {
    const a = WELL.start + 0.03, b = MOTOR.to - 0.01, z = WELL.cut - 0.005, y = WELL.floor + 0.004;
    quad(m, "wellFloor", [X(a), y, z], [X(a), y, -z], [X(b), y, -z], [X(b), y, z], [0, 1, 0]);
    for (const s of [1, -1]) {
      quad(m, "wellFloor", [X(a), y, s * z], [X(b), y, s * z], [X(b), archY(WELL.cut) - 0.005, s * z], [X(a), archY(WELL.cut) - 0.005, s * z], [0, 0, -s]);
      const p: Pt[] = [[0, WELL.floor], [WELL.cut, WELL.floor], [WELL.cut, archY(WELL.cut)], ...ARCH.filter((q) => q[0] < WELL.cut)], pts: Vec3[] = [];
      for (let i = 1; i + 1 < p.length; i++) for (const q of [p[0]!, p[i]!, p[i + 1]!]) pts.push([X(a - 0.02), q[1], s * q[0]]);
      m.facets("wellFloor", pts, [-e, 0, 0]);
    }
    // the switchgear round the pantograph: breaker, choke, busbars on red-brown insulators
    const post = (d: number, zz: number, h: number): void => { m.prism("insulator", ngon(8, 0.065, 0, X(d), zz), WELL.floor, WELL.floor + h * 0.45); m.prism("insulator", ngon(8, 0.045, 0, X(d), zz), WELL.floor + h * 0.45, WELL.floor + h); };
    for (const [d, zz] of [[20.05, 0.6], [20.05, -0.6], [20.75, 0.72], [23.75, 0.66], [23.75, -0.66], [24.25, 0]] as Pt[]) post(d, zz, 0.34);
    m.rod("busbar", [X(20.05), 4.2, 0.6], [X(20.05), 4.2, -0.6], 0.028, 6); m.rod("busbar", [X(20.05), 4.2, 0.6], [X(20.75), 4.2, 0.72], 0.022, 6);
    m.rod("busbar", [X(23.75), 4.2, 0.66], [X(23.75), 4.2, -0.66], 0.028, 6); m.rod("busbar", [X(23.75), 4.2, 0], [X(24.25), 4.2, 0], 0.022, 6);
    cube("roofBox", 19.75, 20.0, WELL.floor, 4.08, -0.4, 0.4); cube("roofBoxLid", 20.3, 20.95, WELL.floor, 4.02, -0.55, 0.1);
    cube("roofBox", 23.95, 24.15, WELL.floor, 4.05, -0.85, -0.35);
  });
}

/** Where the pantograph stands behind the tip; it stands on the well's floor, its frame at the roof's edge. */
export const PANTOGRAPH = 22.1;
export const pantograph = (m: MeshBuilder, x: number, _roofY: number, raised: boolean): void => singleArm(m, { xc: x, roofY: WELL.floor, baseY: 4.2, h: 1, raised });

// ---------------------------------------------------------------------------
// under the floor and at the ends

/** A case hanging on the side ahead of a bogie: an outline [d, y] with its grilles; the V-shaped stay behind it. */
function underfloor(m: MeshBuilder, X: At, end: boolean): void {
  const l = end ? MOTOR : TRAILER, W = BODY.W;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => cubeAt(m, X, mat, d0, d1, y0, y1, z0, z1);
  const cut = (mat: string, raw: readonly Pt[], z: [number, number]): void => {
    const p = raw.map((q): [number, number] => [X(q[0]), q[1]]);
    let sum = 0;
    for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
    extrude(m, mat, "z", sum > 0 ? p : [...p].reverse(), z);
  };
  m.scope("frame", () => {
    // the floor over the bogies between its sole bars, and the bolsters the air springs carry
    for (const [a, b] of [[l.from + 0.02, l.sole[0][1] + 0.1], [l.sole[1][1] - 0.1, l.to - 0.02]] as Pt[]) cube("under", a, b, 0.9, 0.975, -1.36, 1.36);
    for (const xc of l.bogies) cube("under", xc - 0.45, xc + 0.45, 0.86, 0.905, -1.32, 1.32);
  });
  for (const s of [1, -1]) m.scope("cases", () => {
    const z = side(s, W - 0.28, W - 0.012), out = (mat: string, p: readonly Pt[], h = 0): void => { const zz = s * (W - 0.012 + 0.004 + h), pts: Vec3[] = []; for (let i = 1; i + 1 < p.length; i++) for (const q of [p[0]!, p[i]!, p[i + 1]!]) pts.push([X(q[0]), q[1], zz]); m.facets(mat, pts, [0, 0, s]); };
    /** The case from d0 (its upright edge) toward the bogie by `k`. */
    const box = (d0: number, k: number): void => {
      cut("caseGrey", [[d0, 0.985], [d0, 0.6], [d0 + k * 1.1, 0.6], [d0 + k * 1.44, 0.985]], z);
      for (const [a, b] of [[0.07, 0.29], [0.42, 0.62], [0.86, 1.06]] as Pt[]) for (const i of [0, 1, 2, 3, 4]) out("slot", rect(Math.min(d0 + k * a, d0 + k * b), Math.max(d0 + k * a, d0 + k * b), 0.67 + i * 0.042, 0.69 + i * 0.042));
      out("slot", rect(Math.min(d0 + k * 0.68, d0 + k * 0.8), Math.max(d0 + k * 0.68, d0 + k * 0.8), 0.76, 0.84));
      out("seam", rect(d0 + k * 0.345 - 0.006, d0 + k * 0.345 + 0.006, 0.61, 0.95));
      out("plateYellow", [[d0 + k * 1.12, 0.66], [d0 + k * 1.2, 0.66], [d0 + k * 1.16, 0.74]]);
    };
    /** The stay in front of the bogie. */
    const stay = (d: number): void => cut("caseGrey", [[d - 0.15, 0.985], [d + 0.15, 0.985], [d + 0.045, 0.5], [d - 0.045, 0.5]], side(s, W - 0.075, W - 0.012));
    if (end) {
      box(0.43, 1); stay(2.66); box(MOTOR.to - 0.42, -1); stay(MOTOR.to - 2.45);
      // the shunter's step frame at the corner
      cube("caseGrey", -0.02, 0.42, 0.95, 0.985, ...side(s, 1.12, 1.38)); cube("caseGrey", 0.0, 0.42, 0.62, 0.65, ...side(s, 1.14, 1.38));
      for (const d of [0.0, 0.37]) for (const zz of [1.15, 1.355]) cube("caseGrey", d, d + 0.03, 0.65, 0.95, ...side(s, zz, zz + 0.025));
      m.rod("caseGrey", [X(0.05), 0.95, s * 1.37], [X(0.36), 0.66, s * 1.37], 0.014, 5);
    } else for (const [d, k] of [[TRAILER.from + 0.12, 1], [TRAILER.to - 0.12, -1]] as Pt[]) {
      // the trailers' door gear and a short case inside the coupling plane
      cut("caseDark", [[d, 0.98], [d, 0.7], [d + k * 0.7, 0.7], [d + k * 0.95, 0.98]], z);
      stay(d + k * 1.25);
    }
  });
}

/** The gangway's end: the black weather strip round the whole section, buffing gear, cables. */
function endWall(m: MeshBuilder, X: At, d: number, out: number, arch: boolean): void {
  const cube = (mat: string, k0: number, k1: number, y0: number, y1: number, z0: number, z1: number): void => cubeAt(m, X, mat, d + out * k0, d + out * k1, y0, y1, z0, z1);
  m.scope("end wall", () => {
    // the trailers' gangway: its rubber frame round the dark door (the kit draws the motor car's)
    if (arch) {
      cube("caseDark", -0.01, 0.02, 1.12, 3.05, -0.42, 0.42);
      for (const s of [1, -1]) cube("jointDark", -0.02, 0.11, 1.05, 3.05, ...side(s, 0.42, 0.56));
      cube("jointDark", -0.02, 0.11, 3.05, 3.2, -0.56, 0.56);
    }
    for (const s of [1, -1]) {
      cube("jointDark", -0.02, 0.2, 1.02, 3.45, ...side(s, 1.2, 1.34));
      const rim: Pt[] = [[1.34, 3.45], [1.24, 3.78], ...(arch ? ARCH.slice(1) : ([[1.137, 3.98]] as Pt[])).map((p): Pt => [p[0] * 0.95, p[1] - 0.05])];
      for (let i = 0; i + 1 < rim.length; i++) {
        const a = rim[i]!, b = rim[i + 1]!, h = 0.12, v = (k: number, p: Pt, y: number): Vec3 => [X(d + out * k), p[1] - y, s * Math.max(0, p[0] - (y ? 0.05 : 0))];
        quad(m, "jointDark", v(-0.02, a, 0), v(0.2, a, 0), v(0.2, b, 0), v(-0.02, b, 0), [0, a[0] - b[0], s * (b[1] - a[1])]);
        quad(m, "jointDark", v(0.2, a, 0), v(0.2, b, 0), v(0.2, b, h), v(0.2, a, h), [Math.sign(X(0) - X(1)) * -out, 0, 0]);
      }
      const loop: Vec3[] = [[X(d - out * 0.03), 1.0, s * 0.92], [X(d + out * 0.13), 0.78, s * 0.9], [X(d + out * 0.12), 0.58, s * 0.84], [X(d - out * 0.08), 0.52, s * 0.76]];
      for (let i = 0; i + 1 < loop.length; i++) m.rod("hose", loop[i]!, loop[i + 1]!, 0.028, 6, false);
    }
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, end: boolean, scheme: Scheme): void {
  const l = end ? MOTOR : TRAILER, X: At = (d) => XB(d - l.from), e = Math.sign(XB(0) - XB(1));
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, end, scheme)); });
  m.scope("roof", () => roof(m, X, e, end));
  m.scope("underfloor", () => underfloor(m, X, end));
  if (!end) endWall(m, X, l.from, -1, true);
  endWall(m, X, l.to, 1, !end);
}

// ---------------------------------------------------------------------------
// the bogies: a deep welded frame round 0.92 m wheels, coil springs over the axle boxes, one wide air spring a side

export const WHEEL_R = 0.46;
export const WHEELBASE = 2.4;
/** The treads are drawn with 18 sides, a flat one on the rail. */
const AY = WHEEL_R * Math.cos(Math.PI / 18);

export function drawBogie(m: MeshBuilder, xc: number): void {
  const half = WHEELBASE / 2;
  const beam = (mat: string, p: Array<[number, number]>, z: [number, number]): void => {
    let sum = 0;
    for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
    extrude(m, mat, "z", sum > 0 ? p : [...p].reverse(), z);
  };
  for (const k of [-1, 1]) m.scope("wheelset", () => {
    const x = xc + k * half, axle = ngon(6, 0.09, 0, x, AY);
    m.sweep("steel", "z", axle, -0.98, axle, 0.98);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(18, WHEEL_R, 0, x, AY), side(s, 0.665, 0.8));
      extrude(m, "wheelPlate", "z", ngon(12, WHEEL_R * 0.82, 0, x, AY), side(s, 0.8, 0.818));
      extrude(m, "wheel", "z", ngon(6, 0.14, 0, x, AY), side(s, 0.818, 0.88));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.93, 1.13);
      for (const k of [-1, 1]) {
        const x = xc + k * half;
        // the side frame: deep between the wheels, rising over the axle boxes to the end beams
        beam("bogieFrame", [[xc, 0.62], [xc + k * 0.5, 0.62], [xc + k * 0.5, 0.3], [xc, 0.3]], z);
        beam("bogieFrame", [[xc + k * 0.5, 0.62], [x - k * 0.36, 0.82], [x - k * 0.3, 0.6], [xc + k * 0.5, 0.3]], z);
        beam("bogieFrame", [[x - k * 0.36, 0.82], [x + k * 0.52, 0.82], [x + k * 0.6, 0.66], [x + k * 0.6, 0.6], [x - k * 0.3, 0.68]], z);
        m.scope("axle box", () => {
          extrude(m, "bogieLight", "z", ngon(8, 0.19, 0, x, AY), side(s, 0.88, 1.18));
          extrude(m, "bogieFrame", "z", ngon(8, 0.12, 0, x, AY), side(s, 1.18, 1.215));
          block(m, "bogieLight", x - 0.36, x + 0.36, AY - 0.17, AY - 0.07, ...side(s, 0.94, 1.12));
          for (const dx of [-0.27, 0.27]) {
            m.prism("rubberSpring", ngon(6, 0.06, 0, x + dx, s * 1.03), AY - 0.07, 0.72, false);
            for (const y of [0.46, 0.57]) m.loft("spring", ngon(6, 0.085, 0, x + dx, s * 1.03), y, ngon(6, 0.085, 0, x + dx, s * 1.03), y + 0.06, false);
          }
        });
        // damper and sand pipe outside, the brake unit inside
        m.rod("damper", [x + k * 0.46, 0.34, s * 1.17], [x + k * 0.46, 0.76, s * 1.17], 0.04, 6);
        block(m, "bogieFrame", Math.min(x + k * 0.1, x + k * 0.5), Math.max(x + k * 0.1, x + k * 0.5), 0.3, 0.37, ...side(s, 1.08, 1.21));
        block(m, "bogieFrame", x + k * 0.46 - 0.05, x + k * 0.46 + 0.05, 0.71, 0.79, ...side(s, 1.1, 1.22));
        block(m, "caseDark", x - k * 0.58 - 0.09, x - k * 0.58 + 0.09, 0.32, 0.66, ...side(s, 0.6, 0.92));
      }
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(12, q, 0, xc, s * 1.02);
        m.prism("bogieLight", at(0.3), 0.6, 0.66, false);
        m.loft("rubberSpring", at(0.29), 0.655, at(0.37), 0.74, false);
        m.loft("rubberSpring", at(0.37), 0.74, at(0.33), 0.866, false);
      });
      m.rod("damper", [xc - 0.55, 0.46, s * 1.2], [xc + 0.45, 0.47, s * 1.2], 0.045, 6);
      for (const dx of [-0.6, 0.5]) block(m, "bogieLight", xc + dx - 0.06, xc + dx + 0.06, 0.38, 0.54, ...side(s, 1.12, 1.25));
    }
    for (const dx of [-0.3, 0.3]) block(m, "bogieFrame", xc + dx - 0.15, xc + dx + 0.15, 0.36, 0.6, -0.93, 0.93);
    for (const k of [-1, 1]) block(m, "bogieFrame", xc + k * (half + 0.56) - 0.04, xc + k * (half + 0.56) + 0.04, 0.62, 0.7, -0.93, 0.93);
  });
  m.scope("motors", () => {
    for (const k of [-1, 1]) {
      const c = ngon(8, 0.24, 0, xc + k * (half - 0.45), 0.48), g = ngon(8, 0.27, 0, xc + k * (half - 0.05), AY);
      m.sweep("caseDark", "z", c, -0.54, c, 0.54); m.sweep("caseDark", "z", g, 0.38, g, 0.58);
    }
  });
}
