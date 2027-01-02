// North American passenger cars and urban rail. The Budd RDC (1949), the New York
// subway's R160 (2005) and the Chicago 'L' 5000-series (2009), registered here, have
// their own modules (usBuddRdc.ts, nycR160.ts, cta5000.ts). The car builder here draws
// the Pioneer Zephyr's coach and observation car (pioneerZephyr.ts) and others. One car
// builder (`drawCar`) draws any flat- or round-ended car from a
// `CarDef`: its lofted body, window rows, plug doors opening onto its cabin,
// cab ends with their windscreens and lamps, couplers and trucks. Real size on
// the US loading gauge. See docs/models/us-transit.md.

import { type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { type ProceduralDesign } from "./design.ts";
import { bogieGeometry, buffers, coupling, type BogieSpec } from "./dieselParts.ts";
import { block } from "./vehicleParts.ts";
import { add, mul, type Pt } from "./sliceLoft.ts";
import { sideAt, sideDecal, sideLettering, sidePanel, sliceCabin, type SliceBody, type SliceDoorway } from "./sliceBody.ts";
import { openable, plugMove } from "./doors.ts";
import { bandPainter, carbody, carbodyShell, endDiaphragm, faceLamps, type CarbodySpec, type Painter } from "./carbodyKit.ts";
import { decalX, knuckleCoupler } from "./usHoodKit.ts";
import { centreCoupler } from "./emuParts.ts";
import { METRO_CATALOG } from "./metro.ts";
import { RAIL_CATALOG } from "./cd163.ts";
import { LOD_GLASS, type LodBand } from "./lodKit.ts";
import { R160_LENGTH, R160_PARAMS, nycR160, nycR160Lod } from "./nycR160.ts";
import { CTA_LENGTH, cta5000, cta5000Lod } from "./cta5000.ts";
import { RDC_LENGTH, RDC_PARAMS, buddRdc, buddRdcLod } from "./usBuddRdc.ts";
import { bogieParts, fitUnit, type UnitBody } from "./lodUnits.ts";

export { RDC_LENGTH, buddRdc, buddRdcLod, R160_LENGTH, R160_PARAMS, nycR160, nycR160Lod, CTA_LENGTH, cta5000, cta5000Lod };

type Band = readonly [number, number, string];

// ---------------------------------------------------------------------------
// The car builder

export interface CarDef {
  spec: CarbodySpec;
  /** Reshapes the lofted body (default none): a section that changes along the car (the CP 3500's upper deck glass leaning into the roof between its doors). */
  reshape?: (b: SliceBody) => SliceBody;
  /** Side paint bands (also the door leaves' paint), roof, skirt and underside. */
  bands: readonly Band[];
  roof: string;
  skirt: string;
  under: string;
  /** A painted field over the bands from the front end: up to d behind it, between two heights (a nose's warning panel). */
  field?: { d: number; y: readonly [number, number]; mat: string };
  /** Painted strips on both sides over the bands, the skirt and the roof's arc: d spans, between two heights (a double-deck coach's door strips). */
  strips?: ReadonlyArray<{ d: readonly [number, number]; y: readonly [number, number]; mat: string }>;
  /** Window rows: their sill and head, their d spans, frame paint; `onSide` (+1 or -1) a row on that side only (default both); `cornerR` rounds the frame's and the glass's corners (default square); `glass` the panes' paint (default "glass": a frosted toilet window). */
  windows: ReadonlyArray<{ y: readonly [number, number]; spans: ReadonlyArray<readonly [number, number]>; frame: string; onSide?: number; cornerR?: number; glass?: string }>;
  /** Passenger doors on both sides: d spans, sill and head, the leaf's window; `spanSides[i]` (+1 or -1) puts span i on that side only (default both); `glassCornerR` rounds a pair of narrow leaf windows (`glassW`, `glassPair`), or a single one (`glassW` alone: a porthole) (default square); `glassSurround` sets those rounded windows in a rubber surround with a bright rim (default none). */
  doors: { spans: ReadonlyArray<readonly [number, number]>; y: readonly [number, number]; glass: readonly [number, number]; /** Leaves without a window. */ blind?: boolean; /** No step plate under the sill. */ noStep?: boolean; slides?: readonly number[]; glassW?: number; glassPair?: number; spanSides?: readonly number[]; glassCornerR?: number; glassSurround?: boolean; glassInward?: number; leafEdgeStripe?: { w: number; mat: string; glassShift?: number }; leafShapes?: ReadonlyArray<LeafShape> };
  /** The door leaves' own paint bands (default the side's bands). */
  doorBands?: readonly Band[];
  /** Door leaf i's own paint bands, over `doorBands` (undefined keeps them): the WESTbahn KISS end car's blue and lime doors. */
  doorBandsEach?: ReadonlyArray<readonly Band[] | undefined>;
  /** A cab front painted apart from the sides: its bands, on the shell from the +X tip back to d. */
  front?: { d: number; bands: readonly Band[]; roof?: string };
  /** Both ends painted apart from the middle: their bands on the sides up to d from each end, and the end walls' paint (`cap`). */
  ends?: { d: number; bands: readonly Band[]; cap?: string };
  /** Fluting: thin lines along the side between these heights (stainless cars). */
  /** Horizontal ribs on the sides, round the windows and doors: one band of them, or several. */
  fluting?: Flutes | readonly Flutes[];
  /** A flat cab end: windscreen panes (z0, z1, y0, y1), lamps (z, y, r, lens), the front's paint. */
  cab?: { panes: ReadonlyArray<readonly [number, number, number, number]>; lamps: ReadonlyArray<readonly [number, number, number, string]>; mask?: readonly [number, number, string] };
  /** Which ends are cabs (a flat cab end) and which carry a gangway diaphragm. */
  cabEnds: readonly number[];
  diaphragm: readonly [number, number] | null;
  /** The diaphragm's half width inside its frame (default 0.5). */
  diaphragmW?: number;
  /** Windows in the end walls (z0, z1, y0, y1) in place of the diaphragm: a unit without gangways between its cars. */
  endWindows?: ReadonlyArray<readonly [number, number, number, number]>;
  /** Trucks at d, their spec; the coupler kind and height. */
  trucks: readonly number[];
  truck: BogieSpec;
  /** A bogie of the car's own at xc, drawn in place of the kit's from `truck` (its wheelsets in scopes named "wheelset"); `cab`: the car has a cab end. */
  drawTruck?: (m: MeshBuilder, xc: number, at: { cab: boolean }) => void;
  /** The car's own drawing of the door at `d0` - `d1` on side `s` in place of the kit's: false leaves it to the kit. */
  drawDoor?: (m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, d0: number, d1: number, i: number) => boolean;
  /** The coupler: AAR knuckle, a unit's centre coupler, or buffers and a screw coupling on a buffer beam (European stock). */
  coupler: "knuckle" | "centre" | "buffers";
  couplerY: number;
  /** No coupler on the cab ends (`cabEnds`): the car's own drawing carries it. */
  noCabCoupler?: true;
  /** With buffers: false leaves the buffer beam out, the buffers standing straight out of the end's own bodywork (default drawn). */
  bufferBeam?: boolean;
  /** With buffers: the heads' shape (default round; rect the wide flat plates of the Talgo's tail). */
  bufferHeadShape?: "round" | "rect";
  /** The coupling planes beyond the body's ends. */
  gap: readonly [number, number];
  /** Side lettering; `letterStroke` its strokes' width over the letter height (default 0.13): a bold wordmark. */
  lettering?: ReadonlyArray<{ text: string; d: number; y: number; h: number; mat: string; letterStroke?: number }>;
  /** The cabin's d span (default the whole body): behind a nose's cab. */
  cabin?: readonly [number, number];
  /** Repaints the shell over the bands' painter (default none): paint that changes along the car, its ends. */
  repaint?: (base: Painter) => Painter;
  /** Anything else: roof equipment, underfloor boxes, a nose's windscreen. */
  extras?: (m: MeshBuilder, b: SliceBody, X: (d: number) => number) => void;
}

const LEAF_INSET = 0.02;

/** Whether door span i, or a window row, is on side s (a side-only one, or both). */
const doorOn = (c: CarDef, i: number, s: number) => !c.doors.spanSides?.[i] || c.doors.spanSides[i] === s;
const rowOn = (w: CarDef["windows"][number], s: number) => !w.onSide || w.onSide === s;

/** The body of a car. */
export const carBody = (c: CarDef): SliceBody => {
  const edges = [...new Set([...c.bands.flatMap(([a, b]) => [a, b]), ...(c.front?.bands ?? []).flatMap(([a, b]) => [a, b]), ...(c.ends?.bands ?? []).flatMap(([a, b]) => [a, b]), ...c.windows.flatMap((w) => [w.y[0], w.y[1]])])]
    .filter((y) => y > c.spec.Y + 0.01 && y < c.spec.S - 0.01).sort((a, b) => a - b);
  const strips = (c.strips ?? []).flatMap((p) => [p.d[0], p.d[1]]);
  const b = carbody({ ...c.spec, edges: [...new Set([...c.spec.edges, ...edges])].sort((a, b) => a - b), ...(strips.length ? { stations: [...(c.spec.stations ?? []), ...strips] } : {}) });
  return c.reshape ? c.reshape(b) : b;
};

/** The doors' leaf boxes on both sides: the doorways into the car's cabin. */
const leavesOf = (c: CarDef): SliceDoorway[] =>
  [1, -1].flatMap((s) => c.doors.spans.flatMap(([a, b], i) => (doorOn(c, i, s) ? [{ s, d0: a + LEAF_INSET, d1: b - LEAF_INSET, y0: c.doors.y[0] + LEAF_INSET, y1: c.doors.y[1] - LEAF_INSET }] : [])));

/**
 * A painted convex polygon on one leaf of every double door: `inner` the leaf toward the car's middle, else
 * the one toward its end; points [u, y], u from the leaves' meeting edge outward (the CP 3400's red half lenses).
 * `door` keeps it to that door span (default every one), `side` to that side of the car (+1, -1; default both);
 * `proud` lifts it off the leaf (default 0.0105; over 0.012 it lies on the leaf's window).
 */
export interface LeafShape { mat: string; inner: boolean; pts: ReadonlyArray<Pt>; door?: number; side?: number; proud?: number }

function door(m: MeshBuilder, c: CarDef, b: SliceBody, X: (d: number) => number, s: number, d0: number, d1: number, i: number): void {
  if (c.drawDoor?.(m, b, X, s, d0, d1, i)) return;
  const [y0, y1] = c.doors.y;
  const k = LEAF_INSET;
  m.scope("outline", () => {
    // on a body whose doors follow it in below the belly the jambs bend there too
    const belly = b.Y((d0 + d1) / 2), bends = b.foldLower === true && y0 < belly && belly < y1;
    for (const [a, e] of [[d0, d0 + k], [d1 - k, d1]] as const) {
      sidePanel(m, b, X, s, "rubber", a, e, y0, bends ? belly : y1, 0.004, 0.03);
      if (bends) sidePanel(m, b, X, s, "rubber", a, e, belly, y1, 0.004, 0.03);
    }
    sidePanel(m, b, X, s, "rubber", d0 + k, d1 - k, y0, y0 + k, 0.004, 0.03);
    sidePanel(m, b, X, s, "rubber", d0 + k, d1 - k, y1 - k, y1, 0.004, 0.03);
  });
  const slide = c.doors.slides?.[i] ?? ((d0 + d1) / 2 < b.length / 2 ? 1 : -1);
  const dx = X(d0 + slide * (d1 - d0)) - X(d0);
  openable(m, (mm, o) =>
    mm.moved(plugMove(o, s, dx), () => {
      mm.scope("leaf", () => {
        for (const [a, cc, mat] of c.doorBandsEach?.[i] ?? c.doorBands ?? c.bands) {
          const [lo, hi] = [Math.max(a, y0 + 0.02), Math.min(cc, y1 - 0.02)];
          if (hi - lo > 1e-6) sidePanel(mm, b, X, s, mat, d0 + 0.02, d1 - 0.02, lo, hi, 0.008, 0.003);
        }
        // a stripe of paint down the leaf's meeting edge (the edge away from its slide; the MI 09's jade)
        const st = c.doors.leafEdgeStripe;
        if (st) {
          const [a, e] = slide > 0 ? [d0 + 0.02, d0 + 0.02 + st.w] : [d1 - 0.02 - st.w, d1 - 0.02];
          sidePanel(mm, b, X, s, st.mat, a, e, y0 + 0.02, y1 - 0.02, 0.01, 0.001);
        }
        for (const q of c.doors.leafShapes ?? []) {
          if (q.door !== undefined && q.door !== i) continue;
          if (q.side !== undefined && q.side !== s) continue;
          // the leaf slides away from the meeting edge: toward the car's middle on the inner leaf
          const edge = slide > 0 ? d0 : d1;
          if (q.inner !== (edge < b.length / 2 ? slide > 0 : slide < 0)) continue;
          const at = (p: Pt): Pt => [edge + slide * p[0], p[1]], tris: Pt[] = [];
          for (let k = 1; k + 1 < q.pts.length; k++) tris.push(at(q.pts[0]!), at(q.pts[k]!), at(q.pts[k + 1]!));
          sideDecal(mm, b, X, s, q.mat, tris, q.proud ?? 0.0105);
        }
      });
      if (!c.doors.blind) mm.scope("glass", () => {
        // a narrow window centred on the leaf, or the leaf's full width
        // `glassInward` (default 0) moves a narrow window off the leaf's centre toward the car's middle (a folding door's inner leaf)
        const w = c.doors.glassW, pair = c.doors.glassPair;
        const dm = (d0 + d1) / 2 + (c.doors.glassInward ? ((d0 + d1) / 2 < b.length / 2 ? 1 : -1) * c.doors.glassInward : 0)
          // a leaf's window moved toward its meeting edge (leafEdgeStripe's glassShift)
          + (c.doors.leafEdgeStripe?.glassShift ? (slide > 0 ? -1 : 1) * c.doors.leafEdgeStripe.glassShift : 0);
        // a double leaf: two narrow windows `glassPair` apart, the leaves' seam between them
        const gr = c.doors.glassCornerR;
        if (w && pair && gr && c.doors.glassSurround) for (const k of [-1, 1]) {
          const [g0, g1] = c.doors.glass, gm = dm + (k * pair) / 2;
          roundedSidePanel(mm, b, X, s, "rubber", gm - w / 2 - 0.035, gm + w / 2 + 0.035, g0 - 0.035, g1 + 0.035, gr + 0.035, 0.009, 0);
          roundedSidePanel(mm, b, X, s, "frameSilver", gm - w / 2 - 0.02, gm + w / 2 + 0.02, g0 - 0.02, g1 + 0.02, gr + 0.02, 0.0105, 0);
          roundedSidePanel(mm, b, X, s, "glass", gm - w / 2, gm + w / 2, g0, g1, gr, 0.012, 0);
        }
        else if (w && pair && gr) for (const k of [-1, 1]) roundedSidePanel(mm, b, X, s, "glass", dm + (k * pair) / 2 - w / 2, dm + (k * pair) / 2 + w / 2, c.doors.glass[0], c.doors.glass[1], gr, 0.012, 0.004);
        else if (w && !pair && gr) roundedSidePanel(mm, b, X, s, "glass", dm - w / 2, dm + w / 2, c.doors.glass[0], c.doors.glass[1], gr, 0.012, 0.004);
        else if (w && pair) for (const k of [-1, 1]) sidePanel(mm, b, X, s, "glass", dm + (k * pair) / 2 - w / 2, dm + (k * pair) / 2 + w / 2, c.doors.glass[0], c.doors.glass[1], 0.012, 0.004);
        else sidePanel(mm, b, X, s, "glass", w ? dm - w / 2 : d0 + 0.12, w ? dm + w / 2 : d1 - 0.12, c.doors.glass[0], c.doors.glass[1], 0.012, 0.004);
        if (w && pair) sidePanel(mm, b, X, s, "rubber", dm - 0.012, dm + 0.012, y0 + 0.04, y1 - 0.04, 0.011, 0.004);
      });
    }),
  );
  if (!c.doors.noStep) m.scope("step", () => sidePanel(m, b, X, s, c.under, d0, d1, y0 - 0.08, y0, 0.006, 0.2));
}

/** A rounded rectangle's outline in (u, v) from (u0, v0) to (u1, v1), corners of radius r in three points each. */
export function roundedOutline(u0: number, u1: number, v0: number, v1: number, r: number): Pt[] {
  const out: Pt[] = [];
  for (const [cu, cv, a0] of [[u1 - r, v0 + r, -Math.PI / 2], [u1 - r, v1 - r, 0], [u0 + r, v1 - r, Math.PI / 2], [u0 + r, v0 + r, Math.PI]] as const)
    for (let i = 0; i <= 2; i++) { const a = a0 + (i / 2) * (Math.PI / 2); out.push([cu + r * Math.cos(a), cv + r * Math.sin(a)]); }
  return out;
}

/** A side panel with rounded corners (sidePanel's outline rounded): a slab `depth` deep, or with depth 0 its face alone. */
function roundedSidePanel(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, r: number, proud: number, depth: number): void {
  const dm = (d0 + d1) / 2;
  const pts = roundedOutline(d0, d1, y0, y1, Math.min(r, (d1 - d0) / 2, (y1 - y0) / 2)).map(([d, y]): Vec3 => {
    const q = sideAt(b, dm, y, s);
    return add([X(d), y, q.z], mul(q.n, proud));
  });
  const n = sideAt(b, dm, (y0 + y1) / 2, s).n;
  if (depth > 0) m.slab(mat, pts, mul(n, -depth));
  else m.facets(mat, pts.slice(1, -1).flatMap((p, i) => [pts[0]!, p, pts[i + 2]!]), n);
}

/** Fluting along a side from d0 to d1 between heights, broken over windows and doors. */
/** A band of side ribs: from y0 to y1, one every `pitch`, in `mat`. */
export interface Flutes { y0: number; y1: number; pitch: number; mat: string }

function fluting(m: MeshBuilder, c: CarDef, b: SliceBody, X: (d: number) => number, s: number): void {
  const all = c.fluting!;
  for (const f of "y0" in all ? [all] : all) flutes(m, c, b, X, s, f);
}

function flutes(m: MeshBuilder, c: CarDef, b: SliceBody, X: (d: number) => number, s: number, f: Flutes): void {
  const holes: Array<readonly [number, number, number, number]> = [
    ...c.windows.filter((w) => rowOn(w, s)).flatMap((w) => w.spans.map(([a, e]) => [a - 0.04, e + 0.04, w.y[0] - 0.04, w.y[1] + 0.04] as const)),
    ...c.doors.spans.filter((_, i) => doorOn(c, i, s)).map(([a, e]) => [a - 0.04, e + 0.04, -9, 99] as const),
  ];
  for (let y = f.y0; y < f.y1; y += f.pitch) {
    const cuts = holes.filter((h) => y + 0.018 > h[2] && y < h[3]).map((h) => [h[0], h[1]] as const).sort((p, q) => p[0] - q[0]);
    let from = 0.3;
    const runs: Array<[number, number]> = [];
    for (const [p, q] of cuts) { if (p > from + 0.05) runs.push([from, p]); from = Math.max(from, q); }
    if (b.length - 0.3 > from + 0.05) runs.push([from, b.length - 0.3]);
    const tris: Pt[] = [];
    for (const [p, q] of runs) tris.push([p, y], [q, y], [q, y + 0.018], [p, y], [q, y + 0.018], [p, y + 0.018]);
    if (tris.length) sideDecal(m, b, X, s, f.mat, tris, 0.003);
  }
}

/**
 * A car facing +X in m, X(d) its body's map to model x: `trucks` false at an
 * end whose truck a Jacobs bogie under the joint replaces (a set's inner ends),
 * `inside` the ends inside an articulated set (no diaphragm frame or coupler).
 */
export function drawCar(m: MeshBuilder, c: CarDef, X: (d: number) => number, o: { trucks?: readonly boolean[]; inside?: readonly number[] } = {}): SliceBody {
  const b = carBody(c);
  const sides: Painter = bandPainter(c.bands, c.roof, c.under, c.skirt, c.spec.S);
  const front = c.front && { d: c.front.d, paint: bandPainter(c.front.bands, c.front.roof ?? c.roof, c.under, c.skirt, c.spec.S) };
  const en = c.ends && { ...c.ends, paint: bandPainter(c.ends.bands, c.roof, c.under, c.skirt, c.spec.S) };
  const middle: Painter = en
    ? (d, y, r) => (r === "cap" && en.cap ? en.cap : (d < en.d || d > c.spec.length - en.d) && r !== "bottom" && r !== "skirt" ? en.paint(d, y, r) : sides(d, y, r))
    : sides;
  const banded: Painter = front ? (d, y, r) => (d < front.d && r !== "bottom" && r !== "skirt" ? front.paint : middle)(d, y, r) : middle;
  // a warning panel paints over both
  const f = c.field;
  const fielded: Painter = f ? (d, y, r) => (r !== "bottom" && d <= f.d && y >= f.y[0] && y <= f.y[1] ? f.mat : banded(d, y, r)) : banded;
  const strips = c.strips ?? [];
  const stripped: Painter = strips.length
    ? (d, y, r) => {
      const p = r === "bottom" || r === "cap" ? undefined : strips.find((q) => d >= q.d[0] && d <= q.d[1] && y >= q.y[0] && y <= q.y[1]);
      return p ? p.mat : fielded(d, y, r);
    }
    : fielded;
  const painter: Painter = c.repaint ? c.repaint(stripped) : stripped;
  const leaves = leavesOf(c);
  const cut = leaves.map((l) => ({ ...l, d0: l.d0 - 0.002, d1: l.d1 + 0.002, y0: l.y0 - 0.002, y1: l.y1 + 0.002 }));
  m.scope("body", () => {
    m.scope("shell", () => carbodyShell(m, b, X, painter, cut));
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        c.windows.forEach((w, r) => { if (rowOn(w, s))
          m.scope(`windows ${r + 1}`, () => w.spans.forEach(([a, e], i) => m.scope(`window ${i + 1}`, () => {
            if (w.cornerR) {
              roundedSidePanel(m, b, X, s, w.frame, a, e, w.y[0], w.y[1], w.cornerR, 0.006, 0.03);
              roundedSidePanel(m, b, X, s, w.glass ?? "glass", a + 0.04, e - 0.04, w.y[0] + 0.04, w.y[1] - 0.04, Math.max(0.01, w.cornerR - 0.03), 0.012, 0);
              return;
            }
            sidePanel(m, b, X, s, w.frame, a, e, w.y[0], w.y[1], 0.006, 0.03);
            sidePanel(m, b, X, s, w.glass ?? "glass", a + 0.04, e - 0.04, w.y[0] + 0.04, w.y[1] - 0.04, 0.012, 0.004);
          }))); });
        m.scope("doors", () => c.doors.spans.forEach(([a, e], i) => { if (doorOn(c, i, s)) m.scope(`door ${i + 1}`, () => door(m, c, b, X, s, a, e, i)); }));
        if (c.fluting) m.scope("fluting", () => fluting(m, c, b, X, s));
        for (const l of c.lettering ?? []) m.scope("lettering", () => sideLettering(m, b, X, s, l.text, l.d, l.y, l.h, l.mat, 0.012, l.letterStroke === undefined ? undefined : l.h * l.letterStroke));
      });
    if (leaves.length) {
      const panes = [1, -1].flatMap((s) => c.windows.filter((w) => rowOn(w, s)).flatMap((w) => w.spans.map(([a, e]) => ({ s, d0: a + 0.04, d1: e - 0.04, y0: w.y[0] + 0.04, y1: w.y[1] - 0.04 }))));
      sliceCabin(m, b, X, c.cabin?.[0] ?? 0, c.cabin?.[1] ?? b.length, leaves, panes);
    }
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const x = X(e > 0 ? 0 : b.length);
      const inside = o.inside?.includes(e);
      if (c.cab && c.cabEnds.includes(e)) {
        m.scope("cab", () => {
          if (c.cab!.mask) { const [y0, y1, mt] = c.cab!.mask; decalX(m, mt, x + e * 0.003, e, -c.spec.W * 0.93, c.spec.W * 0.93, y0, y1); }
          for (const [z0, z1, y0, y1] of c.cab!.panes) {
            decalX(m, "rubber", x + e * 0.006, e, e * z0, e * z1, y0, y1);
            decalX(m, "cabGlass", x + e * 0.009, e, e * z0 + 0.03 * Math.sign(z1 - z0) * e, e * z1 - 0.03 * Math.sign(z1 - z0) * e, y0 + 0.03, y1 - 0.03);
          }
          faceLamps(m, e, e * x, c.cab!.lamps);
        });
      } else if (c.endWindows && !(e > 0 ? c.spec.front : c.spec.rear)) {
        // also inside a unit: no bellows covers them there
        m.scope("end windows", () => {
          for (const [z0, z1, y0, y1] of c.endWindows!) {
            decalX(m, "rubber", x + e * 0.006, e, e * z0, e * z1, y0, y1);
            decalX(m, "glass", x + e * 0.009, e, e * z0 + 0.04 * Math.sign(z1 - z0) * e, e * z1 - 0.04 * Math.sign(z1 - z0) * e, y0 + 0.04, y1 - 0.04);
          }
        });
      } else if (c.diaphragm && !inside && !(e > 0 ? c.spec.front : c.spec.rear)) endDiaphragm(m, e, x, c.diaphragm[0], c.diaphragm[1], c.diaphragmW ?? 0.5);
      if (!inside && !(c.noCabCoupler && c.cabEnds.includes(e)))
        m.scope("coupler", () => {
          const face = e * x + c.gap[e > 0 ? 0 : 1];
          if (c.coupler === "knuckle") knuckleCoupler(m, e, e * x - 0.3, face, c.couplerY);
          else if (c.coupler === "buffers") {
            // the beam under the end, the buffer heads at the coupling plane
            const beam = face - 0.62;
            if (c.bufferBeam !== false) block(m, "underframe", ...((e > 0 ? [beam - 0.25, beam] : [-beam, -beam + 0.25]) as [number, number]), c.couplerY - 0.25, c.couplerY + 0.22, -1.3, 1.3);
            buffers(m, e, beam, face, c.couplerY, c.bufferHeadShape ?? "round");
            coupling(m, e, beam, c.couplerY - 0.05);
          } else centreCoupler(m, e, x - e * 0.6, e * face, c.couplerY, "knuckle");
        });
    });
  m.scope("running gear", () => {
    c.trucks.forEach((d, i) => { if (o.trucks?.[i] !== false) m.scope(`truck ${i + 1}`, () => m.bogie(() => (c.drawTruck ? c.drawTruck(m, X(d), { cab: c.cabEnds.length > 0 }) : bogieGeometry(m, X(d), c.truck)))); });
  });
  c.extras?.(m, b, X);
  return b;
}

export const truckSpec = (wb: number, wheelR: number, bolster: number): BogieSpec => ({
  axles: [-wb / 2, wb / 2], wheelR, frameHalf: wb / 2 + wheelR + 0.15, frameTop: wheelR + 0.42, frameBottom: wheelR + 0.08, frameZ: [0.92, 1.04], primary: "coil",
  secondary: [-0.4, 0.4], secondaryZ: 1.08, bolster,
});

/** The LOD body of a car. */
export function carLodBody(c: CarDef, X: (d: number) => number, section?: number): UnitBody {
  const b = carbody({ ...c.spec, edges: [] });
  const mid = b.length / 2;
  const top = b.C(mid);
  const side: LodBand[] = [...c.bands.map(([a, e, mt]): [number, number, string] => [Math.max(a, c.spec.B), Math.min(e, c.spec.S), mt]).filter(([a, e]) => e > a + 1e-6), [c.spec.S, top, c.roof]];
  const nose = (rear: boolean) => {
    const n = rear ? c.spec.rear : c.spec.front;
    if (!n) return { tip: [[c.spec.B, X(rear ? b.length : 0)]] as Array<readonly [number, number]> };
    const ys = [c.spec.B, 1.4, 2.0, 2.6, 3.2, top].filter((y, i, a) => y <= top && (i === 0 || y > a[i - 1]!));
    const at = (y: number) => { for (let k = 0; k <= 600; k++) { const d = k * 0.01; const dd = rear ? b.length - d : d; if (b.B(dd) <= y && b.C(dd) >= y) return dd; } return rear ? b.length : 0; };
    return { tip: ys.map((y) => [y, X(at(Math.min(y, top - 0.01)))] as const), setback: [[c.spec.B, 0.8], [top, 0.5]] as Array<readonly [number, number]> };
  };
  const main = c.windows[0];
  return {
    y0: c.spec.B, hw: [[c.spec.B, c.spec.wl], [c.spec.A, c.spec.wa], [c.spec.Y, c.spec.W], [c.spec.S, c.spec.W * c.spec.lean], [top, 0.4]],
    side, roof: c.roof, front: nose(false), rear: nose(true),
    windows: main && main.spans.length ? [{ u: [Math.min(X(main.spans[0]![0]), X(main.spans[main.spans.length - 1]![1])), Math.max(X(main.spans[0]![0]), X(main.spans[main.spans.length - 1]![1]))] as const, y: [main.y[0], main.y[1]] as const, mat: LOD_GLASS }] : [],
    ...(section !== undefined ? { section } : {}),
  };
}

export function carLod(c: CarDef, X: (d: number) => number, palette: Record<string, MaterialSpec>): MeshBuilder {
  const body = carLodBody(c, X);
  const parts = bogieParts(c.trucks.map((d) => [X(d), c.truck.frameHalf] as const), c.spec.B);
  return fitUnit({ palette, bodies: [body], parts }, 100);
}

// ---------------------------------------------------------------------------
// Designs

const UNIT_CATALOG = { ...RAIL_CATALOG, group: "unit" };

export const US_TRANSIT: ProceduralDesign[] = [
  { id: "proc-vehicle-budd-rdc", title: "Budd RDC", build: buddRdc, buildLod: buddRdcLod, params: RDC_PARAMS, game: { weight: 54, power: 410, maxspeed: 137, accel: null }, catalog: { ...UNIT_CATALOG, traction: "diesel" }, loadingGauge: "us", references: "budd-rdc" },
  { id: "proc-vehicle-nyc-r160", title: "NYC Subway R160", build: nycR160, buildLod: nycR160Lod, params: R160_PARAMS, game: { weight: 38, power: 345, maxspeed: 89, accel: null, variants: [{ params: { unit: "trailer" }, weight: 36 }] }, catalog: METRO_CATALOG, loadingGauge: "us", references: "nyc-r160" },
  { id: "proc-vehicle-cta-5000", title: "Chicago 'L' 5000-series", build: cta5000, buildLod: cta5000Lod, game: { weight: 30, power: 320, maxspeed: 89, accel: null }, catalog: METRO_CATALOG, loadingGauge: "us", references: "cta-5000" },
];
