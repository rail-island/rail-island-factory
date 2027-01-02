// The body of the British Railways Mark 1 coach (gbMk1Coach.ts): the curved sides with their big fixed
// windows in rounded, raised frames under sliding ventilators, the flush slam doors with droplights,
// hinges, door handles and grab rails, the liveries' lines and lettering, the roof with its seams, shell
// ventilators and rain strips. Measured on the photographs in assets/br-mk1-coach (gbMk1CoachShape.ts);
// the ends are in gbMk1CoachEnd.ts, the running gear and the underfloor in gbMk1CoachGear.ts.
//
// Doors are hung at the reader's left on both sides, as on every photograph. The passengers' doors open
// in the game; the guard's and the luggage doors are drawn shut.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side as zs } from "./vehicleParts.ts";
import { Coach, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { coachWindow } from "./coachCabin.ts";
import { edge, halfAt, laid, letters, pane } from "./coachKit.ts";
import { fan, plug } from "./deIcCoachBody.ts";
import { tube } from "./gbMk1CoachParts.ts";
import { mk1End } from "./gbMk1CoachEnd.ts";
import { mk1Bogie, mk1Underfloor } from "./gbMk1CoachGear.ts";
import { ARCH, BAR, BOW, CANT, DROP, FOOT, MID, MK1_BOGIES, MK1_L, MK1_LAYOUT, MK1_ROW, SECTION, SIDE, WAIST, X, type Light, type Mk1Unit, type Slam } from "./gbMk1CoachShape.ts";

/** What a livery paints: materials by name (gbMk1Coach.ts gives their colours). */
export interface Mk1Paint {
  /** The sides' bands from the foot to the cantrail. */
  bands: Array<[number, number, string]>;
  /** The painted lines: [foot, head, material, how far off the skin]. */
  lines: Array<[number, number, string, number]>;
  /** The number as the photographed coach carries it, its middle along the body and its height. */
  number: string;
  numberAt: { right: Pt; left: Pt };
  /** The round emblem's place along the body, none on the coaches photographed without one. */
  emblem: number | null;
  /** The cast Commonwealth bogies, else the BR1's. */
  commonwealth: boolean;
}

const rect = (x0: number, x1: number, y0: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const bandAt = (p: Mk1Paint, y: number): string => p.bands.find(([a, b]) => y >= a && y < b)?.[2] ?? p.bands[p.bands.length - 1]![2];

/** The height where the side bends within the windows. */
const BEND = 2.5;

/** A rounded box's outline with a point where it crosses the side's bend, so neighbours share their vertices. */
function bent(b: Box, r: number): Pt[] {
  const pts = pane(X(b.x0), X(b.x1), b.y0, b.y1, r);
  const out: Pt[] = [];
  pts.forEach((a, i) => {
    out.push(a);
    const q = pts[(i + 1) % pts.length]!;
    if ((a[1] - BEND) * (q[1] - BEND) < -1e-9) out.push([a[0] + ((q[0] - a[0]) * (BEND - a[1])) / (q[1] - a[1]), BEND]);
  });
  return out;
}
const grown = (b: Box, e: number): Box => ({ x0: b.x0 - e, x1: b.x1 + e, y0: b.y0 - e, y1: b.y1 + e });

/** The ring between two outlines on the side `s`, each its own distance off the skin. */
function ring(m: MeshBuilder, mat: string, s: number, a: readonly Pt[], pa: number, b: readonly Pt[], pb: number): void {
  const at = ([x, y]: Pt, o: number): Vec3 => [x, y, s * (halfAt(SIDE, x, y) + o)];
  const pts: Vec3[] = [];
  a.forEach((p, i) => {
    const j = (i + 1) % a.length;
    pts.push(at(p, pa), at(a[j]!, pa), at(b[j]!, pb), at(p, pa), at(b[j]!, pb), at(b[i]!, pb));
  });
  m.facets(mat, pts, [0, 0, s]);
}

/** A pane in its raised rounded frame: the frame's bevel and face in the body's paint, the black seal down to the glass. */
function framed(m: MeshBuilder, s: number, glass: Box, r: number, wide: number, paint: string, glassMat: string, base: number): void {
  const [o, t, i] = [bent(grown(glass, wide), r + wide), bent(grown(glass, wide - 0.009), r + wide - 0.009), bent(glass, r)];
  m.scope("frame", () => {
    ring(m, paint, s, o, base, t, base + 0.013);
    ring(m, paint, s, t, base + 0.013, i, base + 0.013);
    edge(m, "seal", SIDE, s, i, base + 0.013, base + 0.003, true);
  });
  m.scope("glass", () => laid(m, glassMat, SIDE, s, [i], base + 0.003));
}

/** A bar over the glass, standing in the frame: its face and its two long edges (its ends are in the frame). */
function bar(m: MeshBuilder, mat: string, s: number, d0: number, d1: number, y0: number, y1: number, proud: number): void {
  const at = (d: number, y: number, o: number): Vec3 => [X(d), y, s * (halfAt(SIDE, 0, y) + o)];
  fan(m, mat, [at(d0, y0, proud), at(d1, y0, proud), at(d1, y1, proud), at(d0, y1, proud)], [0, 0, s]);
  const lying = d1 - d0 > y1 - y0;
  for (const e of [0, 1]) {
    const [a, b]: Pt[] = lying ? [[d0, e ? y1 : y0], [d1, e ? y1 : y0]] : [[e ? d1 : d0, y0], [e ? d1 : d0, y1]];
    fan(m, mat, [at(a[0], a[1], 0.002), at(b[0], b[1], 0.002), at(b[0], b[1], proud), at(a[0], a[1], proud)], lying ? [0, e ? 1 : -1, 0] : [e ? 1 : -1, 0, 0]);
  }
}

/** One window of the side. */
function light(c: Coach, s: number, w: Light, paint: string): void {
  const m = c.m;
  const b: Box = { x0: w.c - w.w / 2, x1: w.c + w.w / 2, y0: MK1_ROW[0], y1: MK1_ROW[1] };
  const frost = w.kind === "lavatory";
  framed(m, s, b, 0.085, 0.05, paint, frost ? "frosted" : "glass", 0);
  coachWindow(c, s, b);
  m.scope("ventilators", () => {
    const [a, z] = [b.x0 + 0.001, b.x1 - 0.001];
    bar(m, paint, s, a, z, BAR - 0.022, BAR + 0.022, 0.012);
    const top = b.y1 - 0.001;
    const post = (at: number, wide: number, mat = paint, o = 0.011) => bar(m, mat, s, at - wide / 2, at + wide / 2, BAR + 0.0221, top, o);
    if (w.kind === "saloon") {
      // four panes, the middle two sliding behind a double post
      post(w.c - 0.3, 0.026);
      post(w.c + 0.3, 0.026);
      post(w.c, 0.052);
      laid(m, "seal", SIDE, s, [rect(X(w.c - 0.004), X(w.c + 0.004), BAR + 0.025, top - 0.003)], 0.0125);
    } else if (w.kind === "compartment") {
      // a wide slide between two narrow panes
      for (const e of [-1, 1]) {
        post(w.c + e * 0.3, 0.05);
        laid(m, "seal", SIDE, s, [rect(X(w.c + e * 0.3 - 0.004), X(w.c + e * 0.3 + 0.004), BAR + 0.025, top - 0.003)], 0.0125);
      }
    } else if (frost) {
      // two small frosted panes, the louvre between them
      post(w.c, 0.15);
      for (const e of [-0.042, -0.014, 0.014, 0.042]) laid(m, "seal", SIDE, s, [rect(X(w.c + e - 0.006), X(w.c + e + 0.006), BAR + 0.05, top - 0.035)], 0.0125);
    }
  });
}

/** Where a door's hinges are: at the reader's left. */
const atHinge = (s: number, x0: number, x1: number, off: number): number => (s > 0 ? x0 + off : x1 - off);

/** A droplight in a door's leaf, half let down on the brake second as photographed. */
function droplight(m: MeshBuilder, s: number, b: Box, paint: string, base: number, lowered: boolean): void {
  framed(m, s, b, 0.06, 0.026, paint, "glass", base);
  if (lowered) m.scope("sash", () => bar(m, paint, s, b.x0 + 0.001, b.x1 - 0.001, 2.33, 2.37, base + 0.011));
}

/** The T handle near the leaf's free edge. */
function handle(m: MeshBuilder, s: number, d: number, y: number, base: number): void {
  const z = halfAt(SIDE, 0, y) + base;
  m.rod("brass", [X(d), y, s * (z - 0.004)], [X(d), y, s * (z + 0.016)], 0.011, 5);
  block(m, "brass", X(d) - 0.05, X(d) + 0.05, y - 0.011, y + 0.011, ...zs(s, z + 0.012, z + 0.029));
}

/** A grab rail standing off the side beside a door; it and the handles stay within the 9 ft 3 in over them. */
function rail(m: MeshBuilder, s: number, d: number, y0: number, y1: number, mat: string): void {
  const z = (y: number, o: number): number => s * (halfAt(SIDE, 0, y) + o);
  tube(m, mat, 0.012, [[X(d), y0, z(y0, -0.005)], [X(d), y0 + 0.012, z(y0, 0.025)], [X(d), y1 - 0.012, z(y1, 0.025)], [X(d), y1, z(y1, -0.005)]], 4);
}

const HINGES: readonly number[] = [1.47, 2.02, 2.93];
function hinges(m: MeshBuilder, s: number, d: number, p: Mk1Paint, base: number): void {
  for (const y of HINGES) {
    const z = halfAt(SIDE, 0, y) + base;
    block(m, bandAt(p, y), X(d) - 0.022, X(d) + 0.022, y - 0.045, y + 0.045, ...zs(s, z - 0.004, z + 0.02));
  }
}

const DOOR_FOOT = 1.2;
const DOOR_HEAD = 3.145;
const SEAM = 0.011;

/** A passengers' door, hinged at the reader's left and swinging out. */
function slamDoor(c: Coach, v: Volume, s: number, d: Slam, p: Mk1Paint, lowered: boolean): void {
  const b: Box = { x0: d.x0, x1: d.x1, y0: DOOR_FOOT, y1: DOOR_HEAD };
  const mid = (d.x0 + d.x1) / 2;
  const base = 0.008;
  c.door(v, s, b, "bands", {
    seam: SEAM,
    opens: { kind: "swing", leaves: 1, from: s > 0 ? "low" : "high", outward: true },
    leafPaint: (l) => {
      const mm = c.m;
      const poly = rect(X(l.x0), X(l.x1), l.y0, l.y1);
      for (const [y0, y1, mat] of p.bands) {
        const [a, e] = [Math.max(y0, l.y0), Math.min(y1, l.y1)];
        if (e - a > 1e-6) laid(mm, mat, SIDE, s, [rect(X(l.x0), X(l.x1), a, e)], base);
      }
      edge(mm, "seam", SIDE, s, poly, base, -0.03);
      // the lining inside, seen when it stands open
      const back: Vec3[] = poly.map(([x, y]): Vec3 => [x, y, s * (halfAt(SIDE, x, y) - 0.03)]);
      const n: Vec3 = [0, 0, -s];
      const at = (x: number, y: number): Vec3 => [x, y, s * (halfAt(SIDE, x, y) - 0.03)];
      for (const [lo, hi] of [[l.y0, 1.45], [1.45, WAIST], [WAIST, BEND], [BEND, l.y1]] as const) fan(mm, "doorBack", [at(back[0]![0], lo), at(back[1]![0], lo), at(back[1]![0], hi), at(back[0]![0], hi)], n);
      for (const [y0, y1, mat, o] of p.lines) laid(mm, mat, SIDE, s, [rect(X(l.x0), X(l.x1), y0, y1)], base + o);
    },
    leafWork: () => {
      const mm = c.m;
      mm.scope("droplight", () => droplight(mm, s, { x0: mid - 0.235, x1: mid + 0.235, y0: DROP[0], y1: DROP[1] }, bandAt(p, 2.5), base, lowered));
      mm.scope("hinges", () => hinges(mm, s, atHinge(s, d.x0, d.x1, SEAM + 0.024), p, base));
      mm.scope("handle", () => handle(mm, s, atHinge(s, d.x1, d.x0, -0.07), 1.965, base));
    },
  });
  doorRail(c, s, d);
}

/** The grab rail on the body beside a door's free edge. */
const doorRail = (c: Coach, s: number, d: Slam): void => c.m.scope("grab rail", () => rail(c.m, s, atHinge(s, d.x1, d.x0, 0.055), 1.8, 2.13, "railBrass"));

/** A door drawn shut: its joints, droplight, hinges and handle on the body's skin. */
function shutDoor(m: MeshBuilder, s: number, d: Slam, p: Mk1Paint): void {
  const foot = d.kind === "guard" ? DOOR_FOOT + 0.075 : DOOR_FOOT;
  const line = (x0: number, x1: number, y0: number, y1: number) => laid(m, "seam", SIDE, s, [rect(X(x0), X(x1), y0, y1)], 0.0052);
  const t = 0.009;
  const split = d.kind === "luggage" ? [(d.x0 + d.x1) / 2] : [];
  m.scope("joints", () => {
    for (const x of [d.x0, ...split, d.x1 - t]) line(x, x + t, foot, DOOR_HEAD);
    for (const y of [foot - t, DOOR_HEAD]) line(d.x0, d.x1, y, y + t);
  });
  // the leaf with the light is the reader's left one
  const [a, b] = d.kind === "luggage" ? (s > 0 ? [d.x0, split[0]!] : [split[0]!, d.x1]) : [d.x0, d.x1];
  const mid = (a + b) / 2;
  m.scope("droplight", () => droplight(m, s, { x0: mid - 0.23, x1: mid + 0.23, y0: DROP[0], y1: DROP[1] }, bandAt(p, 2.5), 0, true));
  m.scope("hinges", () => {
    hinges(m, s, atHinge(s, d.x0, d.x1, -0.002), p, 0);
    if (d.kind === "luggage") hinges(m, s, atHinge(s, d.x1, d.x0, -0.002), p, 0);
  });
  if (d.kind === "luggage")
    m.scope("handle", () => {
      // the long lever lying aslant across the joint
      const at = (e: number, y: number, o: number): Vec3 => [X(split[0]! + s * e), y, s * (halfAt(SIDE, 0, y) + o)];
      m.rod("brass", at(0.05, 1.955, 0), at(0.05, 1.955, 0.022), 0.014, 5);
      m.rod("brass", at(0.0, 2.0, 0.022), at(0.15, 1.87, 0.022), 0.014, 5);
    });
  else {
    m.scope("handle", () => handle(m, s, atHinge(s, d.x1, d.x0, -0.07), 1.965, 0));
    m.scope("grab rails", () => { for (const x of [d.x0 - 0.07, d.x1 + 0.05]) rail(m, s, x, 1.5, 2.72, "railBlack"); });
    m.scope("step plate", () => block(m, "dark", X(d.x0 + 0.01), X(d.x1 - 0.01), FOOT + 0.006, foot - t - 0.004, ...zs(s, 1.3, 1.332)));
  }
}

/** The round British Railways badge: a gold rim, a pale ground, the red lion over its wheel. */
function badge(m: MeshBuilder, s: number, d: number): void {
  const y = 1.55;
  const disc = (r: number, n = 14): Pt[] => ngon(n, r, 0, X(d), y).map(([a, b]): Pt => [a, b]);
  laid(m, "gold", SIDE, s, [disc(0.15)], 0.0025);
  laid(m, "badgeGround", SIDE, s, [disc(0.135)], 0.0038);
  const put = (mat: string, pts: readonly Pt[]) => laid(m, mat, SIDE, s, [pts.map(([a, b]): Pt => [X(d) + s * a, y + b])], 0.005);
  put("lion", [[-0.045, 0.0], [0.03, 0.0], [0.055, 0.045], [0.02, 0.095], [-0.03, 0.08]]);
  put("lion", [[-0.06, 0.005], [-0.04, 0.005], [-0.045, 0.07], [-0.07, 0.06]]);
  put("gold", [[-0.055, -0.03], [0.055, -0.03], [0.05, -0.008], [-0.05, -0.008]]);
  put("lion", [[-0.045, -0.095], [0.045, -0.095], [0.06, -0.04], [-0.06, -0.04]]);
}

/** One side's windows, doors, lines and lettering. */
function sideWork(c: Coach, v: Volume, s: number, unit: Mk1Unit, p: Mk1Paint): void {
  const m = c.m;
  const lay = MK1_LAYOUT[unit];
  const paint = bandAt(p, BEND);
  (s > 0 ? lay.lights.right : lay.lights.left).forEach((w, i) => m.scope(`window ${i + 1}`, () => light(c, s, w, paint)));
  lay.doors.forEach((d, i) =>
    m.scope(`door ${i + 1}`, () => { if (d.kind === "passenger") slamDoor(c, v, s, d, p, unit === "bsk"); else shutDoor(m, s, d, p); }));
  m.scope("lining", () => {
    // from end to end, stopping at the leaves that carry their own
    const stops = lay.doors.filter((d) => d.kind === "passenger");
    for (const [y0, y1, mat, o] of p.lines) {
      let from = BOW.back + 0.012;
      for (const d of [...stops, { x0: MK1_L - BOW.back - 0.012, x1: 0 }]) {
        laid(m, mat, SIDE, s, [rect(X(from), X(d.x0), y0, y1)], o);
        from = d.x1;
      }
    }
  });
  m.scope("door stops", () => {
    // the rubber stops the doors swing back against, one beside each hinge
    for (const d of lay.doors) {
      const at = atHinge(s, d.x0, d.x1, -0.42);
      // none on a leaf that opens: it would stay behind in the air
      const onLeaf = lay.doors.some((o) => o.kind === "passenger" && at > o.x0 - 0.03 && at < o.x1 + 0.03);
      if (!onLeaf && at > 0.3 && at < MK1_L - 0.3) plug(m, "rubberStop", "z", 5, 0.022, X(at), 1.84, s * 1.35, s * 1.405);
    }
  });
  m.scope("lettering", () => {
    const [d, y] = s > 0 ? p.numberAt.right : p.numberAt.left;
    letters(m, "numbers", SIDE, s, p.number, X(d), y, 0.1, p.number.length * 0.083, 0.004, 0.16);
    if (p.emblem !== null) badge(m, s, p.emblem);
    if (unit === "bsk") {
      letters(m, "numbers", SIDE, s, "GUARD", X(11.255), 1.69, 0.045, 0.3, 0.004, 0.16);
    }
  });
}

/** A point on the roof at z, `o` over it. */
function onRoof(z: number, o = 0): number {
  const a = Math.abs(z);
  const i = ARCH.findIndex((q, k) => k + 1 < ARCH.length && a <= q[0] + 1e-9 && a >= ARCH[k + 1]![0]);
  const [p, q] = [ARCH[i]!, ARCH[i + 1]!];
  return p[1] + ((q[1] - p[1]) * (p[0] - a)) / (p[0] - q[0]) + o;
}

/** A shell ventilator: a round cowl. */
function ventilator(m: MeshBuilder, d: number, z: number): void {
  const n = 6;
  const y = onRoof(z);
  const at = (r: number) => ngon(n, r, Math.PI / n, X(d), z);
  m.loft("ventHood", at(0.1), y - 0.03, at(0.105), y + 0.072, false);
  m.loft("ventHood", at(0.105), y + 0.072, at(0.06), y + 0.118);
}

const VENTS: Record<Mk1Unit, ReadonlyArray<readonly [number, number]>> = {
  tso: [[1.7, 0], [3.52, 0], [5.76, 0.34], [5.76, -0.34], [7.86, 0], [10.6, 0.34], [10.6, -0.34], [12.5, 0], [13.66, 0.34], [13.66, -0.34], [15.83, 0], [18.01, 0]],
  bsk: [[1.71, 0.42], [3.53, 0.42], [5.76, 0.42], [7.22, 0.42], [9.42, 0.42], [11.6, 0.42], [13.78, 0.42], [15.95, 0.42], [18.11, 0.42], [4.9, -0.42], [7.01, -0.42], [8.42, -0.42], [10.54, -0.42], [12.64, -0.42], [14.03, -0.42], [16.13, -0.42], [18.21, -0.42]],
};

function roof(m: MeshBuilder, unit: Mk1Unit): void {
  m.scope("roof seams", () => {
    const arc = [...ARCH, ...ARCH.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y])];
    for (let k = 1; k < 10; k++) {
      const x = X((MK1_L * k) / 10 + (k === 5 ? 0.2 : 0.06));
      for (let i = 0; i + 1 < arc.length; i++) {
        const [a, b] = [arc[i]!, arc[i + 1]!];
        const up = (q: Pt): Pt => [q[0] * 1.0014, q[1] + 0.0015];
        const [g, h] = [up(a), up(b)];
        m.facets("roofSeam", [[x - 0.018, g[1], g[0]], [x + 0.018, g[1], g[0]], [x + 0.018, h[1], h[0]], [x - 0.018, g[1], g[0]], [x + 0.018, h[1], h[0]], [x - 0.018, h[1], h[0]]], [0, 1, (a[0] + b[0]) * 0.8]);
      }
    }
  });
  m.scope("gutters", () => {
    // the rim of the roof over the sides, dark underneath
    for (const s of [-1, 1]) {
      const sec: Pt[] = [[1.3, 3.162], [1.35, 3.166], [1.354, 3.196], [1.29, 3.232]];
      const [x0, x1] = [X(BOW.back - 0.01), X(MK1_L - BOW.back + 0.01)];
      const at = ([z, y]: Pt, x: number): Vec3 => [x, y, s * z];
      const strip = (i: number, mat: string, n: Vec3) => m.facets(mat, [at(sec[i]!, x0), at(sec[i]!, x1), at(sec[i + 1]!, x1), at(sec[i]!, x0), at(sec[i + 1]!, x1), at(sec[i + 1]!, x0)], n);
      strip(0, "dark", [0, -1, 0]);
      strip(1, "roof", [0, 0, s]);
      strip(2, "roof", [0, 1, s * 0.5]);
      for (const [x, n] of [[x0, -1], [x1, 1]] as const) fan(m, "roof", sec.map((q) => at(q, x)), [n, 0, 0]);
    }
  });
  m.scope("rain strips", () => {
    // over the doors at the ends, rising toward the end
    for (const s of [-1, 1]) for (const e of [0, 1]) {
      const d = (q: number): number => X(e ? MK1_L - q : q);
      const z = [0.98, 1.1] as const;
      const line: Vec3[] = [[d(0.25), onRoof(z[0]), s * z[0]], [d(2.45), onRoof(z[1]), s * z[1]]];
      const [a, b] = line as [Vec3, Vec3];
      const up = (q: Vec3, o: number, w: number): Vec3 => [q[0], q[1] + o, q[2] + s * w];
      for (const [pts, n] of [
        [[up(a, -0.01, 0.014), up(b, -0.012, 0.014), up(b, 0.03, 0.014), up(a, 0.03, 0.014)], [0, 0.2, s]],
        [[up(a, 0.03, 0.014), up(b, 0.03, 0.014), up(b, 0.03, -0.014), up(a, 0.03, -0.014)], [0, 1, 0]],
        [[up(a, 0.03, -0.014), up(b, 0.03, -0.014), up(b, -0.004, -0.014), up(a, -0.004, -0.014)], [0, 0, -s]],
        [[up(a, -0.01, 0.014), up(a, 0.03, 0.014), up(a, 0.03, -0.014), up(a, -0.004, -0.014)], [e ? 1 : -1, 0, 0]],
        [[up(b, -0.012, 0.014), up(b, 0.03, 0.014), up(b, 0.03, -0.014), up(b, -0.004, -0.014)], [e ? -1 : 1, 0, 0]],
      ] as Array<[Vec3[], Vec3]>) fan(m, "roof", pts, n);
    }
  });
  m.scope("ventilators", () => { for (const [d, z] of VENTS[unit]) ventilator(m, d, z); });
  // the water fillers' pipes along the lavatories' end, the grab rail on the brake's other one
  m.scope("roof pipes", () => {
    const low = unit === "bsk";
    const d = (q: number): number => X(low ? q : MK1_L - q);
    for (const z of [-0.16, 0.16]) tube(m, "pipeBlack", 0.02, [[d(0.3), 3.805, z * 1.4], [d(0.75), onRoof(z, 0.035), z], [d(1.45), onRoof(z, 0.035), z], [d(1.5), onRoof(z, -0.01), z]], 5);
    block(m, "pipeBlack", Math.min(d(1.4), d(1.56)), Math.max(d(1.4), d(1.56)), 3.765, 3.83, -0.2, 0.2);
    if (low) for (const z of [-0.62, 0.62]) { const y = onRoof(z); tube(m, "pipeBlack", 0.013, [[X(19.08), y - 0.01, z], [X(19.11), y + 0.07, z], [X(19.5), y + 0.07, z], [X(19.53), y - 0.01, z]], 5); }
  });
}

/** One coach in one livery; `palette` holds the paints `p` names over the shared ones. */
export function mk1Coach(unit: Mk1Unit, p: Mk1Paint, palette: Record<string, MaterialSpec>): MeshBuilder {
  const c = new Coach({ ...MK1_PALETTE, ...palette }, MID);
  const m = c.m;
  const ends = BOW.back + 0.01;
  const plan: Pt[] = [[ends, 1.372], [MK1_L - ends, 1.372]];
  const doors = MK1_LAYOUT[unit].doors.filter((d) => d.kind === "passenger");
  const body: Volume = {
    name: "body", section: SECTION, plan, bands: p.bands,
    openings: [1, -1].flatMap((s) => doors.map((d) => c.doorOpening(s, { x0: d.x0, x1: d.x1, y0: DOOR_FOOT, y1: DOOR_HEAD }, SEAM))),
  };
  m.scope("body", () => {
    c.volume(body);
    // the roof apart, so the doorways do not cut it
    c.volume({ name: "roof", section: SECTION, plan, bands: [[CANT, 4, "roof"]] });
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideWork(c, body, s, unit, p));
  });
  const sideAt = (y: number): string => bandAt(p, y);
  m.scope("rear end", () => mk1End(m, "roof", sideAt, unit === "bsk"));
  m.scope("front end", () => m.turned(0, () => mk1End(m, "roof", sideAt, unit === "tso")));
  m.scope("roof", () => roof(m, unit));
  m.scope("underfloor", () => mk1Underfloor(m, unit));
  m.scope("running gear", () => MK1_BOGIES.forEach((d, i) => m.scope(`bogie ${i + 1}`, () => mk1Bogie(m, X(d), p.commonwealth))));
  return m;
}

const paint = (color: string, roughness = 0.5, metallic?: number): MaterialSpec => ({ color, ...(metallic === undefined ? {} : { metallic }), roughness });

/** The paints every livery shares. */
export const MK1_PALETTE: Record<string, MaterialSpec> = {
  dark: paint("#1b1a19", 0.9), seam: paint("#1f1a18", 0.85), seal: paint("#151516", 0.8), doorBack: paint("#6d4a2c", 0.7),
  endBlack: paint("#212223", 0.6), endWhite: paint("#dcd9cc", 0.6), ironTip: paint("#dedbd0", 0.6), plateGrey: paint("#3a3b3c", 0.6), pipeBlack: paint("#2b2c2d", 0.55),
  roof: paint("#45474a", 0.75), roofSeam: paint("#3a3c3f", 0.8), ventHood: paint("#303234", 0.7),
  plate: paint("#5f4335", 0.75), plateDark: paint("#453127", 0.8), bellows: paint("#2a2726", 0.85), bellowsIn: paint("#232120", 0.9), hood: paint("#37332f", 0.85), treadPlate: paint("#57504a", 0.75),
  gangDoor: paint("#7a5230", 0.6), doorBar: paint("#4e3620", 0.6),
  underframe: paint("#262422", 0.85), bogie: paint("#3b3531", 0.8), axleBox: paint("#4a443e", 0.75), gear: paint("#322d2a", 0.8), spring: paint("#463d37", 0.75), drum: paint("#2f2c2a", 0.75), board: paint("#3b3733", 0.85),
  box: paint("#35312d", 0.8), boxLid: paint("#403b36", 0.8), axleCover: paint("#6b5a4e", 0.7), damper: paint("#6c625a", 0.6), tread: paint("#5d5955", 0.55, 0.2), axleLid: paint("#55483f", 0.7), wheel: paint("#3a3430", 0.75),
  buffer: paint("#37383a", 0.55), bufferWorn: paint("#55575a", 0.45), coupler: paint("#453c36", 0.7), hose: paint("#232425", 0.8),
  brass: paint("#8d6f3a", 0.4, 0.4), railBrass: paint("#7d6338", 0.4, 0.4), railBlack: paint("#26231f", 0.5), rubberStop: paint("#2a1e1a", 0.8),
  numbers: paint("#d8b552", 0.5), gold: paint("#d3a93f", 0.5), badgeGround: paint("#ebe4cf", 0.5), lion: paint("#a8272b", 0.5),
  frosted: { color: "#b9bcb4", roughness: 0.4, glass: true },
  lampBody: paint("#e2e1da", 0.5),
  // the lens that shines red (docs/models/lamps.md)
  tailLens: { color: "#8a1a1e", roughness: 0.25, lamp: { role: "tail" } },
};
