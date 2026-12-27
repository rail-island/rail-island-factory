// The TEDOM Kronos 123's own shape (docs/models/recognisable-buses.md), measured on the photographs in
// assets/tedom-kronos-123/: a rounded face in the body's colour with the display in a dark trapezoid over
// a windscreen of its own, three small round lamps a side climbing outwards in a lid seamed like a
// smile, black wedges under the corners; a tail whose lamps stand in dark housings beside the engine
// lid under a grey panel with the louvred door and the window. Its sides, doors and hoods are the C 12's
// (tedomC12.ts), which followed it. Heights are metres above the road, u metres from the nose.

import type { BusFace } from "./busFace.ts";
import type { CityCtx } from "./cityBuses.ts";
import type { CabNose, NoseLayer, Pt } from "./cabNose.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { Band, WorldBusSpec } from "./worldBusKit.ts";
import { edgeAt } from "./seriesCab.ts";
import { clip, onPiece, sideText } from "./busSideText.ts";
import { DOOR, hood, LEFT, PANE, RIGHT } from "./tedomC12.ts";
import { archBand, between, boxAt, displayOn, hatchLine, hungMirror, lensOn, lineOn, louvres, parkedWiper, quadOn, rectOn, sidePaint, sidePanel, writeOn } from "./busInk.ts";

const LENGTH = 11.99;
const FLOOR = 0.27;
const ROOF = 3.0;
const BELT = 1.0;
const SILL = 1.23;
const HEAD = 2.5;

export type KronosLivery = "dpmlj" | "dpmljOrange" | "busline" | "mielec" | "bardejov" | "praha";

/** What a livery says on the bus: its number at the front and the tail, the line on the display. */
interface Words { number?: string; line: string; to: string; swirl?: true; box?: true; foot?: true; name?: string }
const WORDS: Record<KronosLivery, Words> = {
  dpmlj: { number: "610", line: "15", to: "HARCOV", swirl: true, box: true },
  dpmljOrange: { number: "506", line: "500", to: "FUGNEROVA" },
  busline: { line: "968", to: "JILEMNICE", name: "BusLine" },
  mielec: { line: "7", to: "MIELEC", swirl: true },
  bardejov: { line: "6", to: "BARDEJOV" },
  praha: { number: "1036", line: "110", to: "HOSTAVICE", foot: true },
};

// --- the front ----------------------------------------------------------------------------

/** The lid's head under the windscreen: a smile, by |lat|. */
const LID: Pt[] = [[0, 0.935], [0.3, 0.94], [0.6, 0.955], [0.85, 0.983], [1.0, 1.01], [1.1, 1.03], [1.17, 1.05]];
/** The seam between the lid's middle and the lamps' corner: from the smile down and in, then to the bumper's foot. */
const CHEEK: Pt[] = [[0.62, 0.34], [0.62, 0.45], [0.62, 0.6], [0.62, 0.72], [0.655, 0.83], [0.74, 0.905], [0.88, 0.955]];
/** The black wedge under each corner, by |lat|. */
const chin = (lat: number): number => edgeAt([[0, 0.28], [0.6, 0.3], [0.95, 0.37], [1.27, 0.52]], Math.abs(lat));
const SCREEN = { foot: 1.15, head: 2.35, half: 1.19, r: 0.17 };
const screenFoot = (grow: number) => (lat: number): number => {
  const over = Math.abs(lat) - (SCREEN.half + grow - SCREEN.r);
  return over <= 0 ? SCREEN.foot - grow : over >= SCREEN.r ? 9 : SCREEN.foot - grow + SCREEN.r - Math.sqrt(SCREEN.r ** 2 - over * over);
};
const screenHead = (grow: number) => (lat: number): number => {
  const over = Math.abs(lat) - (SCREEN.half + grow - 0.09);
  return over <= 0 ? SCREEN.head + grow : over >= 0.09 ? -1 : SCREEN.head + grow - 0.09 + Math.sqrt(0.0081 - over * over);
};
/** The display's dark box: broad at its foot, its shoulders rounded. */
const boxHead = (lat: number): number => edgeAt([[0, 2.85], [0.78, 2.83], [0.88, 2.79], [0.97, 2.67], [1.04, 2.53], [1.05, 2.4]], Math.abs(lat));

function frontFittings(m: MeshBuilder, n: CabNose, w: Words, cng: boolean): void {
  m.scope("seams", () => {
    for (const s of [-1, 1]) {
      lineOn(n, "seam", (s > 0 ? LID : [...LID].reverse()).map(([a, y]): Pt => [s * a, y]), 0.013, 0.007);
      lineOn(n, "seam", CHEEK.slice(0, 5).map(([a, y]): Pt => [s * a, y]), 0.013, 0.008);
      lineOn(n, "seam", (s > 0 ? CHEEK.slice(4) : CHEEK.slice(4).reverse()).map(([a, y]): Pt => [s * a, y]), 0.013, 0.008);
    }
  });
  m.scope("display", () => displayOn(n, 0, 2.615, 1.5, 0.27, [[w.line, -0.56, -0.08, 0.16, 0.085], [w.to, 0.17, -0.075, 0.15, w.to.length > 8 ? 0.078 : 0.088]]));
  m.scope("lettering", () => {
    if (w.name) writeOn(n, "green", w.name, 0, 0.75, 0.12, 0.075, 0.006, 0.02, true);
    else writeOn(n, "letter", "TEDOM", 0, 0.76, 0.075, 0.075, 0.006, 0.018, true);
    if (w.number) writeOn(n, "ink", w.number, 0.9, 0.83, 0.095, 0.052, 0.008, 0.018);
    if (cng) n.plate("cngGreen", -0.5, 0.83, [[-0.055, 0], [0, -0.055], [0.055, 0], [0, 0.055]], 0.006, 0.03);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "left lamps" : "right lamps", () => {
    for (const [lat, y, r, mat] of [[1.09, 0.755, 0.062, "lampHead"], [0.94, 0.725, 0.055, "lampHead"], [0.8, 0.7, 0.05, "lampAmber"]] as const) lensOn(n, mat, s * lat, y, r, "panel");
    lensOn(n, "fog", s * 0.93, 0.5, 0.055, "lampRim", 10);
  });
  m.scope("plate", () => {
    n.plate("black", 0, 0.52, boxAt(0.56, 0.15), 0.015, 0.05);
    n.plate("plate", 0, 0.525, boxAt(0.52, 0.11), 0.022, 0.03);
  });
  m.scope("wipers", () => {
    parkedWiper(m, n, [-0.78, 1.09], [-0.78, 1.15], [-0.05, 1.3]);
    parkedWiper(m, n, [0.92, 1.09], [0.35, 1.46], [0.92, 1.17]);
  });
}

const front = (w: Words, cng: boolean): BusFace => ({
  bands: [[FLOOR, 2.9, "nose"]],
  roof: "nose",
  face: {
    dJoin: 0.95, dSide: 0.42, joinBack: [[FLOOR, 0.45], [2.87, 0.45], [2.97, 0.62], [ROOF, 0.95]],
    profile: [[FLOOR, 0.09], [0.42, 0.015], [0.6, 0], [0.95, 0.02], [1.15, 0.05], [2.35, 0.13], [2.8, 0.17], [2.9, 0.22], [2.97, 0.33], [ROOF, 0.62]],
    corner: [[FLOOR, 0.34], [2.87, 0.32], [ROOF, 0.4]],
    cornerDepth: [[FLOOR, 0.29], [1.1, 0.29], [2.8, 0.24], [2.97, 0.2], [ROOF, 0.14]],
    bulge: 0.13, cols: [3, 4, 1, 1], tolerance: 0.05,
    rows: [0.42, 0.62, 1.15, 2.35, 2.9], roofFrom: 2.9,
    panes: [],
    layers: [
      between("chin", "chin", [FLOOR, 0.53], () => FLOOR, chin, 2),
      between("mask", "screen rubber", [1.11, 2.39], screenFoot(0.03), screenHead(0.03), 1.95),
      between("glass", "windscreen", [1.14, 2.36], screenFoot(0), screenHead(0), 1.9),
      between("mask", "display box", [2.43, 2.86], () => 2.44, (lat) => (Math.abs(lat) > 1.045 ? -1 : boxHead(lat)), 1.9),
    ],
    fittings: (m, n) => frontFittings(m, n, w, cng),
  },
});

// --- the tail -----------------------------------------------------------------------------

const TAIL = { bumper: 0.6, lid: 1.49, panel: 1.68, half: 1.03 };
/** The lamps' housings: the inner edge leans out upwards, by height. */
const housingIn = (y: number): number => edgeAt([[0.64, 1.005], [1.37, 1.06]], y);
const housing: NoseLayer = {
  mat: "panel", name: "lamp housings", where: { y: [0.64, 1.37] },
  inside: (q) => {
    const a = Math.abs(q.lat);
    if (q.y < 0.64 || q.y > 1.37 || Math.abs(q.u) > 1.9 || a > 1.245) return false;
    const [dx, dy] = [Math.max(0, housingIn(q.y) + 0.05 - a), Math.max(0, 0.69 - q.y, q.y - 1.32)];
    return a >= housingIn(q.y) && Math.hypot(dx, dy) <= 0.05;
  },
};

function rearFittings(m: MeshBuilder, n: CabNose, w: Words, cng: boolean): void {
  m.scope("engine lid", () => {
    // the shadow under the lid's head, its sides leaning in downwards
    quadOn(n, "slot", [[-0.93, 1.455], [0.93, 1.455], [0.93, 1.483], [-0.95, 1.483]], 0.006, 4);
    for (const s of [-1, 1]) lineOn(n, "seam", [0.635, 0.8, 1.0, 1.25, 1.47].map((y): Pt => [s * (0.985 + (0.035 * (y - 0.62)) / 0.85), y]), 0.012, 0.007);
    rectOn(n, "seam", -1.02, 1.02, 1.486, 1.496, 0.005, 4);
  });
  if (w.foot) m.scope("red line", () => rectOn(n, "red", -0.98, 0.98, 0.65, 0.685, 0.006, 5));
  m.scope("louvred door", () => {
    rectOn(n, "grille", -1.0, -0.33, 1.7, 2.47, 0.003);
    rectOn(n, "panel", -0.975, -0.355, 1.725, 2.445, 0.005);
    for (let i = 0; i < 11; i++) rectOn(n, "grille", -0.94, -0.4, 1.765 + i * 0.059, 1.798 + i * 0.059, 0.007);
  });
  m.scope("rear route display", () => {
    n.plate("grille", 0.08, 2.64, boxAt(0.4, 0.26), 0.008, 0.05);
    displayOn(n, 0.08, 2.64, 0.34, 0.2, [[w.line, 0, -0.06, 0.12, w.line.length > 2 ? 0.065 : 0.08]], 0.014);
  });
  m.scope("lettering", () => {
    writeOn(n, "tailInk", cng ? "TEDOM Kronos 123G" : "TEDOM Kronos 123D", -0.62, 1.565, 0.05, 0.03, 0.006, 0.009);
    if (w.number) writeOn(n, "tailInk", w.number, 0.4, 1.545, 0.09, 0.055, 0.006, 0.017);
    const disc = (r: number): Pt[] => Array.from({ length: 10 }, (_, i): Pt => [r * Math.cos((i * Math.PI) / 5), r * Math.sin((i * Math.PI) / 5)]);
    n.plate("red", 0.72, 1.58, disc(0.062), 0.006, 0.02);
    n.plate("white", 0.72, 1.58, disc(0.044), 0.01, 0.02);
  });
  m.scope("plate", () => {
    rectOn(n, "seam", -0.36, 0.46, 0.725, 0.915, 0.007, 4);
    rectOn(n, "lid", -0.35, 0.45, 0.735, 0.905, 0.011, 4);
    n.plate("plate", 0.05, 0.84, boxAt(0.52, 0.11), 0.026, 0.04);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right lamps" : "left lamps", () => {
    for (const [y, mat] of [[1.235, "lampRed"], [1.01, "lampAmber"], [0.785, "lampHead"]] as const) lensOn(n, mat, s * 1.135, y, 0.075, "lampRing");
    lensOn(n, "lampRed", s * 1.12, 2.72, 0.06, "nose", 10);
    lensOn(n, "reflector", s * 0.97, 0.49, 0.045, "grille", 8);
  });
}

const rear = (w: Words, cng: boolean): BusFace => ({
  bands: [[FLOOR, TAIL.bumper, "bumperDark"], [TAIL.bumper, TAIL.lid, "lid"], [TAIL.lid, TAIL.panel, "strip"], [TAIL.panel, 2.9, "nose"]],
  roof: "nose",
  face: {
    dJoin: 0.7, dSide: 0.24, joinBack: [[FLOOR, 0.27], [2.87, 0.27], [2.97, 0.36], [ROOF, 0.7]],
    profile: [[FLOOR, 0.05], [0.33, 0.0], [0.6, 0.0], [0.62, 0.035], [1.49, 0.05], [2.5, 0.09], [2.9, 0.13], [2.97, 0.2], [ROOF, 0.5]],
    corner: [[FLOOR, 0.24], [2.9, 0.22], [ROOF, 0.22]], cornerDepth: [[FLOOR, 0.16], [2.87, 0.16], [ROOF, 0.12]],
    bulge: 0.03, cols: [2, 2, 1, 1], tolerance: 0.07,
    rows: [0.33, 0.6, 1.49, 1.68, 2.9], roofFrom: 2.9,
    panes: [],
    layers: [
      housing,
      { mat: "panel", name: "grey panel", where: { y: [TAIL.panel, 2.86] }, inside: (q) => q.y >= TAIL.panel && q.y <= 2.86 && Math.abs(q.lat) <= TAIL.half && Math.abs(q.u) <= 1.9 },
      { mat: "glassDark", name: "rear window", where: { y: [1.7, 2.47] }, inside: (q) => q.y >= 1.7 && q.y <= 2.47 && q.lat >= -0.31 && q.lat <= 1.01 && Math.abs(q.u) <= 1.9 },
    ],
    fittings: (m, n) => rearFittings(m, n, w, cng),
  },
});

// --- the sides ----------------------------------------------------------------------------

/** A convex outline on side `s`, cut where the section bends at the belt. */
function skin(c: CityCtx, s: number, mat: string, pts: readonly Pt[], proud: number): void {
  for (const k of [1, -1] as const) {
    const p = clip(pts, BELT, k);
    if (p.length > 2 && Math.max(...p.map((q) => q[1])) - Math.min(...p.map((q) => q[1])) > 0.002) onPiece(c, s, mat, p, proud);
  }
}

/** The gas buses' swirl round the last windows: a thinning yellow arc from over the rear axle round the tail, filled dark below the sill. */
function swirl(c: CityCtx): void {
  const [cu, cy, a, b] = [10.32, 1.5, 1.38, 0.9];
  const at = (deg: number, k = 1): Pt => { const t = (deg * Math.PI) / 180; return [cu + a * k * Math.cos(t), cy + b * k * Math.sin(t)]; };
  // the third door stands in the right side's
  const clear = (s: number, pts: readonly Pt[]): boolean => s < 0 || pts.every(([u]) => u < 9.62) || pts.every(([u]) => u > 11.14);
  for (const s of [-1, 1]) c.d.fit("cng swirl", c.x(10.9), () => {
    const N = 18;
    for (let i = 0; i < N; i++) {
      const w = (t: number): number => 0.008 + 0.05 * Math.sin(Math.PI * Math.min(1, t * 1.1)) ;
      const [t0, t1] = [i / N, (i + 1) / N];
      const [d0, d1] = [152 - 170 * t0, 152 - 170 * t1];
      const q = [at(d0), at(d1), at(d1, 1 - w(t1)), at(d0, 1 - w(t0))];
      if (clear(s, q)) skin(c, s, "swirl", q, q[0]![1] > SILL ? 0.0325 : 0.012);
    }
    const M = 7;
    const [start, end] = [(Math.asin((SILL - cy) / b) * 180) / Math.PI, -82];
    const inner = (t: number): Pt => { const [u, y] = at(start + (end - start) * t); return [u - 0.62 * (1 - t) ** 0.9, y + 0.02 * t]; };
    for (let i = 0; i < M; i++) {
      const [t0, t1] = [i / M, (i + 1) / M];
      const outer = [at(start + (end - start) * t0), at(start + (end - start) * t1)] as const;
      const q: Pt[] = [outer[0], outer[1], inner(t1), inner(t0)];
      if (s < 0) { skin(c, s, "band", q, 0.006); continue; }
      const cut = q.map(([u, y]): Pt => [Math.max(u, 11.16), y]);
      if (outer[1][0] > 11.2) skin(c, s, "band", cut, 0.006);
    }
  });
  c.d.fit("cng letters", c.x(9.9), () => {
    // the yellow letter's dark outline, over the yellow panels
    sideText(c, -1, "band", "g", 10.32, 0.98, 0.92, 0.42, 0.0265, 0.22);
    for (const [ch, mid, mat] of [["c", 9.37, "white"], ["n", 9.85, "white"], ["g", 10.32, "swirl"]] as const) sideText(c, -1, mat, ch, mid, 0.98, 0.92, 0.42, 0.031, 0.15);
  });
}

/** BusLine's name over a green wave, and the same wave behind the rear axle. */
function busLine(c: CityCtx): void {
  const wave = (s: number, u0: number, u1: number, y: number): void => {
    const at = (t: number): Pt => [u0 + (u1 - u0) * t, y + 0.035 * Math.sin(2 * Math.PI * t) * (s > 0 ? 1 : -1)];
    for (let i = 0; i < 8; i++) { const [p, q] = [at(i / 8), at((i + 1) / 8)]; skin(c, s, "green", [p, q, [q[0], q[1] + 0.014], [p[0], p[1] + 0.014]], 0.005); }
  };
  for (const s of [-1, 1]) {
    c.d.fit("lettering", c.x(4), () => { sideText(c, s, "green", "BusLine", 4.02, 0.84, 0.19, 0.125, 0.005, 0.16); wave(s, 3.5, 4.55, 0.76); });
    c.d.fit("lettering", c.x(10.4), () => wave(s, 10.0, 10.8, 1.08));
  }
}

/** The white Prague bus: two red bands along the skirt, swept up behind the middle door, and a red slash over the roof's edge. */
function redSweeps(c: CityCtx): void {
  for (const s of [-1, 1]) c.d.fit("red sweeps", c.x(8.4), () => {
    skin(c, s, "red", [[7.2, 0.86], [7.62, 0.86], [7.3, SILL - 0.015], [6.88, SILL - 0.015]], 0.005);
    skin(c, s, "red", [[7.35, SILL - 0.015], [7.4, SILL - 0.09], [9.6, SILL - 0.09], [9.6, SILL - 0.015]], 0.005);
    onPiece(c, s, "red", [[9.25, HEAD + 0.01], [9.95, HEAD + 0.01], [9.6, 2.86], [8.9, 2.86]], 0.006);
  });
}

function sides(c: CityCtx, livery: KronosLivery, twoDoors: boolean): void {
  const w = WORDS[livery];
  const right = twoDoors ? [...RIGHT.slice(0, 4), [9.62, 11.05], [11.1, 11.68]] as const : RIGHT;
  for (const s of [-1, 1]) {
    for (const [a, b, vent] of s > 0 ? right : LEFT) {
      c.d.pane(s, c.x(b), c.x(a), PANE);
      if (vent) sidePaint(c, "vent rails", "ventRail", s, a + 0.04, b - 0.04, 2.13, 2.15, 0.03);
    }
    for (const u of [3.42, 7.75]) sidePaint(c, "panel joints", "seam", s, u - 0.006, u + 0.006, HEAD + 0.01, 2.82);
    sidePaint(c, "panel joints", "seam", s, 0.5, LENGTH - 0.28, HEAD - 0.012, HEAD);
    if (w.box) {
      hatchLine(c, s, 3.42, 4.42, 0.5, 0.84, "ink");
      c.d.fit("lettering", c.x(3.9), () => sideText(c, s, "ink", "TEDOM", 3.92, 0.59, 0.16, 0.115, 0.005, 0.2));
    }
    if (livery === "mielec") c.d.fit("lettering", c.x(4), () => {
      for (const u of [4.05, 7.2]) sideText(c, s, "ink", "CNG", u, 0.78, 0.16, 0.12, 0.005, 0.2);
    });
  }
  if (w.swirl) swirl(c);
  if (livery === "busline") busLine(c);
  if (livery === "praha") redSweeps(c);
  // the driver's drop window and the hatches
  sidePanel(c, "driver's window", "frame", -1, 1.06, 1.09, 1.6, 2.3, 0.032);
  sidePanel(c, "driver's window", "frame", -1, 1.06, 1.88, 1.57, 1.6, 0.032);
  hatchLine(c, -1, 0.56, 1.86, 0.4, 1.02);
  if (!w.swirl) hatchLine(c, -1, 9.5, 10.7, 0.33, 0.82);
  // the engine's tower behind the last window, and the vents in the panel over it
  louvres(c, -1, "grille", "slat", 10.56, 11.42, SILL + 0.05, HEAD - 0.05, 16);
  louvres(c, -1, "vent", "seam", 10.75, 11.62, 2.6, 2.84, 6);
  hungMirror(c, 1, { y: 2.64, from: 0.36, fwd: 0.08, w: 0.19, h: 0.44, r: 0.03 });
  hungMirror(c, -1, { y: 2.64, from: 0.36, fwd: 0.02, w: 0.19, h: 0.44, r: 0.03 });
}

function paint(): Band[] {
  const L = LENGTH + 1;
  return [
    [-1, L, FLOOR, 0.52, "skirt"], [-1, L, 0.52, 0.58, "body"], [-1, L, 0.58, 0.86, "stripe"], [-1, L, 0.86, SILL, "body"], [-1, L, SILL, HEAD, "band"],
    // the post ahead of the front door and the driver's window goes with the front, the corner posts with the tail
    [-1, 0.52, FLOOR, HEAD, "nose"], [LENGTH - 0.26, L, FLOOR, HEAD, "nose"],
  ];
}

const plain = (body: string): Record<string, string> => ({ body, nose: body, skirt: body, stripe: body, lid: body, strip: body, cool: body, vent: body, chin: "#1f2124", bumperDark: "#46484c" });
/** Each bus's colours: the body, the front's black wedges, the tail's bumper, lid and strip, the hood's white upper step. */
const LIVERIES: Record<KronosLivery, Record<string, string>> = {
  dpmlj: { ...plain("#f2d21b"), signText: "#a9c84e", pod: "#eef0ee" },
  dpmljOrange: { ...plain("#e2501f"), signText: "#a9c84e", chin: "#d3481b", pod: "#e2501f", ink: "#f4f4f2", tailInk: "#f4f4f2" },
  busline: { ...plain("#e9dc2c"), pod: "#eef0ee" },
  mielec: { ...plain("#e6da1e"), pod: "#eef0ee" },
  bardejov: { ...plain("#f3c51a"), pod: "#eef0ee" },
  praha: { ...plain("#eef0f1"), signText: "#a9c84e", skirt: "#cf2030", stripe: "#cf2030", strip: "#cf2030", chin: "#cf2030", bumperDark: "#cf2030", cool: "#cf2030", pod: "#eef0f1", tailInk: "#f4f4f2" },
};

/** What the TEDOM Kronos 123 sets over the kit's low-floor bus. */
export function tedomKronosShape(livery: string, cng: boolean): Partial<WorldBusSpec> {
  const l = livery as KronosLivery;
  // BusLine's bus has no door behind the rear axle
  const twoDoors = l === "busline";
  return {
    height: ROOF, floor: FLOOR, belt: BELT, eave: 2.87, tumble: 0.03, roofEdge: 0.14,
    front: { from: 1.1, rake: 0.15, chamfer: [0.38, 0.34] }, rear: { from: 2.7, rake: 0.04, chamfer: [0.17, 0.17] },
    livery: {
      ink: "#33363a", tailInk: "#26282b", ...LIVERIES[l], band: "#17191c", mask: "#15171a", panel: "#4b4d52", ventRail: "#4a4f54", slat: "#34373b", slot: "#1d1f21",
      seam: "#5d5a3c", letter: "#7c8187", white: "#f4f4f2", swirl: "#f2d21b", green: "#1c7a4d", red: "#cf2030", cngGreen: "#2f9a48", lampRim: "#c4c8cc", lampRing: "#2c2e31", fog: "#e3e8ea",
    },
    paint: paint(),
    doors: twoDoors ? [[0.53, 1.86], [4.84, 6.24]] : [[0.53, 1.86], [4.84, 6.24], [9.68, 11.12]], door: DOOR, pane: PANE, windows: [],
    screen: { y0: SCREEN.foot, y1: SCREEN.head, half: SCREEN.half }, back: { window: [1.7, 2.47, 0.95], lamps: 0.85 },
    mirrors: "none", displays: false, detail: true,
    faces: { front: front(WORDS[l], cng), rear: rear(WORDS[l], cng) },
    extras: (c, s) => {
      c.d.endPaint(-1, FLOOR, TAIL.bumper, "bumperDark");
      c.d.endPaint(-1, TAIL.lid, TAIL.panel, "strip");
      sides(c, l, twoDoors);
      for (const a of s.axles) archBand(c, "archTrim", a.at, s.wheelRadius, 0.03);
      sidePanel(c, "side route display", "sign", 1, 2.1, 2.86, 2.2, 2.42, 0.034);
      sidePanel(c, "side route display", "signText", 1, 2.18, 2.78, 2.27, 2.35, 0.038);
      // the gas bottles' hood, its upper step white; the diesel's roof is bare but for the cooler
      if (cng) hood(c, "gas bottles", 0.42, 5.55, [[1.14, 1.04, 3.18, 0.28, 0.75, 0, 0, "cool"], [0.99, 0.82, 3.333, 0.4, 0.5, 0.3, 0.75, "pod"]], "front");
      hood(c, "cooler", 10.0, LENGTH - 0.2, [[1.06, 1.0, 3.17, 0.6, 0.08, 0, 0, "cool"]], "rear");
    },
  };
}
