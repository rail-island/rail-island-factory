// The rail station types (docs/models/sets.md): what a station is built as. A type is
// a LAYOUT RECIPE -- the lateral rows a station of N tracks gets: flanking platforms,
// rails, islands between track pairs, a house strip -- plus a FURNISH function that
// builds the platforms, roofs, sheds, signs and furniture over a layout of any length.
// The game generates the tracks, persists each station's layout (so a later change
// to a recipe never moves the ground under a placed station), paints the name boards
// (the boxes marked `label`) and gives the materials their meaning (glass, light).
//
// Frame: station-local, x across the tracks (rows run from -width/2 to +width/2),
// z along them, y up from the terrain level the station stands on.
//
// Pure data and functions, no imports: bundled into export/sets/station.js.

export type StationRowType = "platform" | "island" | "rail" | "building" | "gap";
export interface StationLayoutRow { type: StationRowType; width: number }
/** A station's cross-section: its rows, in order across the tracks. */
export interface StationLayout { version: number; rows: StationLayoutRow[] }

export type StationBoxMaterial =
  | "platform" | "edge" | "roof" | "column" | "sign" | "safety"
  | "steel" | "glass" | "brick" | "tile" | "wood" | "light"
  /** See-through mesh (a chain-link fence): the game draws it grey, two-sided and part transparent. */
  | "netting";

/** One box of a station, in the station's frame (the game's station box vocabulary). */
export interface StationBox {
  cx: number; cy: number; cz: number;
  sx: number; sy: number; sz: number;
  /** Tilt about Z (radians): sloped slabs, arch segments, roof pitches, stairs. */
  rotZ?: number;
  /** A triangular prism, for clean roof-end infill. */
  profile?: "gable";
  /** The silhouette the game's structure LOD keeps at distance. */
  lod?: "shell" | "support";
  rotX?: number;
  /**
   * Turn about Y (radians, three.js sense: +X toward -Z), applied last, about the box's
   * centre: a box or a shape laid at an angle in plan. A bar ignores it (its ends say
   * where it runs).
   */
  rotY?: number;
  color: [number, number, number];
  material: StationBoxMaterial;
  depthLayer?: number;
  /** A name board: the game paints the station's name across its two large faces. */
  label?: boolean;
  /**
   * A primitive other than a box (`stationBoxMesh` draws it; docs/models/station-types.md,
   * "Primitives"). Absent: a box (or a gable prism).
   *
   * - `cylinder` - an N-sided prism inscribed in the box (round in x and z, sy tall),
   *   tilted like a box by rotZ then rotX.
   * - `sphere` - a low-poly ellipsoid inscribed in the box, tilted like a box.
   * - `dome` - the upper half of an ellipsoid: its base at the box's bottom, its crown
   *   at the box's top, round in x and z.
   * - `bar` - a member from `from` to `to`, sx wide and sy deep, square (`sides` 4 or
   *   absent) or round; cx..sz hold its centre and length, rotZ/rotX are not used.
   * - `arc` - a curved slab swept along Z: the elliptical arc `arc` about (cx, cy),
   *   sz long, centred on cz; sx/sy are not used.
   * - `ring` - a flat piece in plan, sy thick, centred on (cx, cy, cz): the ring sector
   *   `ring` (an annulus, a disc, a pie slice or a corner fillet); sx/sz, rotZ and
   *   rotX are not used.
   */
  shape?: StationShape;
  /** A round shape's sides (3 to 24), an arc's segments (1 to 64). */
  sides?: number;
  /** A bar's two ends, in the station frame. */
  from?: [number, number, number];
  to?: [number, number, number];
  /**
   * An arc: the semi-axes of its middle surface (rx across, ry up), the angles it
   * sweeps (radians from +X toward +Y: pi is the left springing, 0 the right) and
   * its thickness.
   */
  arc?: StationArc;
  /** A ring: its radii and the angles it sweeps in plan. */
  ring?: StationRing;
}

export type StationShape = "cylinder" | "sphere" | "dome" | "bar" | "arc" | "ring";
export interface StationArc { rx: number; ry: number; a0: number; a1: number; thick: number }
/**
 * A flat ring sector in plan about (cx, cz): between radius `rIn` (0: a disc or a pie
 * slice) and `rOut`, from angle `a0` to `a1` (radians from +X toward +Z; default the
 * whole turn). `fillet` instead fills between the outer arc and the corner where its
 * two end tangents meet (a sweep below a half turn): the rounded inside corner of two
 * paved strips, the arc's centre standing off the corner.
 */
export interface StationRing { rIn: number; rOut: number; a0?: number; a1?: number; fillet?: boolean }

/** One type's layout recipe: the rows a fresh station of N tracks is laid out with. */
export interface StationRecipe {
  /** The flanking platform's width. */
  platform: number;
  /** Tracks group in pairs with an island between groups (else side by side). */
  paired: boolean;
  /** The island's width between two groups (paired types). */
  island: number;
  /** What closes the far side: a platform, or the village depot's house strip. */
  end: "platform" | "building";
  /** The house strip's width (an `end: "building"` recipe). */
  building: number;
}

export interface StationTypeData { layout: StationRecipe }

// --- dimensions (studs) ---
/** Platform height above terrain level (above the rails). */
export const PLATFORM_HEIGHT = 1.75;
/** Roof column spacing. */
export const ROOF_COLUMN_SPACING = 15;
/**
 * Roof height above the platform (= flat-roof column length). Also the clearance
 * every structure spanning a track must leave: nothing may hang below
 * PLATFORM_HEIGHT + ROOF_HEIGHT over a ballast bed.
 */
export const ROOF_HEIGHT = 10.75;
/** Roof lateral overhang past the outer platform edge. */
export const ROOF_OVERHANG = 1.5;
/** How many studs the roof extends past the first and last column on each end. */
export const ROOF_COLUMN_END_INSET = 2;
/** Island roof tuning: outer-edge height above the platform top and its V slope. */
export const SHARED_ROOF_HEIGHT = 6.25;
export const SHARED_ROOF_SLOPE_DEG = 20;
/**
 * The ballast bed under each station track and the pitch of a rail row: the game's
 * rail cross-section (the railType set), which its tests hold these to.
 */
export const BALLAST_WIDTH = 5;
export const RAIL_ROW_WIDTH = 8;
/** Deck left over on each side of a rail row's ballast bed. */
const RAIL_SHOULDER = (RAIL_ROW_WIDTH - BALLAST_WIDTH) / 2;
/** Bumped when the row vocabulary changes in a way older layouts cannot be read with. */
export const LAYOUT_VERSION = 1;

// row widths: the narrow platform of the plain deck, the generous one a canopy or
// building needs, the island between pairs (the grand terminus' doubles as its
// concourse), the village depot's house strip
const DEFAULT_PLATFORM = 3;
const PLATFORM = 6;
const ISLAND = 10;
const GRAND_ISLAND = 14;
const BUILDING = 10;

const paired = (island: number): StationTypeData => ({ layout: { platform: PLATFORM, paired: true, island, end: "platform", building: 0 } });

export const TYPE_META: Record<string, StationTypeData> = {
  platforms_only: { layout: { platform: DEFAULT_PLATFORM, paired: false, island: 0, end: "platform", building: 0 } },
  platforms_shared: paired(ISLAND),
  arch_shed: paired(ISLAND),
  cantilever_wings: paired(ISLAND),
  concourse: paired(ISLAND),
  village_depot: { layout: { platform: PLATFORM, paired: false, island: 0, end: "building", building: BUILDING } },
  heritage_canopy: paired(ISLAND),
  grand_terminus: paired(GRAND_ISLAND),
};

/**
 * The layout a fresh `type` station of `numTracks` tracks gets from its recipe:
 *
 *   plain          P R R R P            (one continuous deck, tracks adjacent)
 *   paired         P R R I R R P        (pairs, island between groups, none inside)
 *   village depot  P R R B              (house strip on one side)
 *
 * An odd track count on a paired type leaves a single track as the last group. A
 * type this module does not know is laid out as the plain deck.
 */
export function buildLayout(type: string, numTracks: number): StationLayout {
  const recipe = (TYPE_META[type] ?? TYPE_META.platforms_only!).layout;
  const tracks = Math.max(1, Math.floor(numTracks));
  const row = (t: StationRowType, width: number): StationLayoutRow => ({ type: t, width });
  const rows: StationLayoutRow[] = [row("platform", recipe.platform)];
  if (recipe.paired) {
    for (let i = 0; i < tracks; i += 2) {
      if (i > 0) rows.push(row("island", recipe.island));
      rows.push(row("rail", RAIL_ROW_WIDTH));
      if (i + 1 < tracks) rows.push(row("rail", RAIL_ROW_WIDTH));
    }
  } else {
    for (let i = 0; i < tracks; i++) rows.push(row("rail", RAIL_ROW_WIDTH));
  }
  rows.push(recipe.end === "building" ? row("building", recipe.building) : row("platform", recipe.platform));
  return { version: LAYOUT_VERSION, rows };
}

// --- primitives -------------------------------------------------------------
// The shapes beyond the box (`StationBox.shape`), drawn alike by the game and the
// factory's preview from one mesh: triangles in the station frame with a normal per
// vertex (smooth round sides, flat caps and ends). Every shape's triangle count
// follows from its fields alone (`stationBoxTriangles`), so a budget is counted from
// the box list without building a mesh.

/** A shape's mesh: three positions and three normals per vertex, three vertices per triangle. */
export interface StationMesh { positions: number[]; normals: number[] }

type V3 = [number, number, number];

/**
 * Where a round shape's first corner sits: turned so that no flat faces along an
 * axis (a box's face, a deck's edge could lie in its plane), but for a three-sided
 * prism, which keeps a corner pointing along -X (a dagger board's point).
 */
function roundOffset(n: number): number {
  return n === 3 ? Math.PI / 3 : n % 4 === 0 ? 0 : Math.PI / (2 * n);
}

function sidesOf(b: StationBox, lo: number, hi: number, fallback: number): number {
  return Math.max(lo, Math.min(hi, Math.round(b.sides ?? fallback)));
}
/** A sphere's or dome's sides: even, 4 to 24. */
function roundSides(b: StationBox): number {
  return 2 * Math.round(sidesOf(b, 4, 24, 8) / 2);
}
/** A dome's latitude bands, equator to crown. */
function domeBands(n: number): number {
  return Math.max(1, Math.round(n / 4));
}
/** A ring's sweep, filled in: its radii, its two angles and whether it is a whole turn. */
function ringOf(b: StationBox): { rIn: number; rOut: number; a0: number; a1: number; full: boolean; fillet: boolean } {
  const r = b.ring ?? { rIn: 0, rOut: Math.min(b.sx, b.sz) / 2 };
  const a0 = r.a0 ?? 0, a1 = r.a1 ?? 2 * Math.PI;
  const fillet = !!r.fillet && Math.abs(a1 - a0) < Math.PI - 1e-6;
  return { rIn: fillet ? 0 : Math.max(0, r.rIn), rOut: r.rOut, a0, a1, full: !fillet && Math.abs(a1 - a0) >= 2 * Math.PI - 1e-9, fillet };
}

/** Whether an arc is one glazed sheet: the game draws thin glass as a surface seen from both sides. */
export function arcIsSheet(b: StationBox): boolean {
  return b.material === "glass" && (b.arc?.thick ?? 1) <= 0.4;
}
/** Whether a bar is round (else square). */
function roundBar(b: StationBox): boolean {
  return b.sides !== undefined && Math.round(b.sides) !== 4;
}

/**
 * Whether a box is a pane: the game draws thin flat glass - and a thin sheet of
 * chain-link `netting` - as one two-sided surface (two triangles), not a box whose
 * faces would blend over one another.
 */
export function isGlassPane(b: StationBox): boolean {
  return (b.material === "glass" || b.material === "netting") && !b.shape && !b.label && Math.min(b.sx, b.sy, b.sz) <= 0.4;
}

/** The triangles the game draws for one box of the station vocabulary. */
export function stationBoxTriangles(b: StationBox): number {
  switch (b.shape) {
    case "cylinder": return 4 * sidesOf(b, 3, 24, 8) - 4;
    case "sphere": { const n = roundSides(b); return n * (n - 2); }
    case "dome": { const n = roundSides(b); return 2 * n * domeBands(n) - 2; }
    case "bar": return roundBar(b) ? 4 * sidesOf(b, 3, 24, 8) - 4 : 12;
    case "arc": { const k = sidesOf(b, 1, 64, 8); return arcIsSheet(b) ? 2 * k : 8 * k + 4; }
    case "ring": {
      const k = sidesOf(b, 1, 64, 16);
      const r = ringOf(b);
      if (r.fillet) return 4 * k + 4;
      const ends = r.full ? 0 : 4;
      return (r.rIn > 0 ? 8 * k : 4 * k) + ends;
    }
    default: return isGlassPane(b) ? 2 : b.profile === "gable" ? 8 : 12;
  }
}

/** The triangles of a whole box list. */
export function stationTriangles(boxes: readonly StationBox[]): number {
  let n = 0;
  for (const b of boxes) n += stationBoxTriangles(b);
  return n;
}

const v3sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const v3cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const v3dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function v3norm(a: V3): V3 {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
const v3add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/**
 * Every triangle of one box of the station vocabulary, in the station frame: a box, a
 * gable prism or a shape. The game builds its geometry for a shape from this; the
 * tests take a shape's true extent from it.
 */
export function stationBoxMesh(b: StationBox): StationMesh {
  const positions: number[] = [];
  const normals: number[] = [];
  // a triangle wound to face along the normals it is given
  const tri = (p0: V3, p1: V3, p2: V3, n0: V3, n1: V3, n2: V3): void => {
    const face = v3cross(v3sub(p1, p0), v3sub(p2, p0));
    const want = v3add(v3add(n0, n1), n2);
    const order = v3dot(face, want) >= 0 ? [[p0, n0], [p1, n1], [p2, n2]] : [[p0, n0], [p2, n2], [p1, n1]];
    for (const [p, n] of order) { positions.push(...p!); normals.push(...n!); }
  };
  const quad = (p0: V3, p1: V3, p2: V3, p3: V3, n0: V3, n1: V3, n2: V3, n3: V3): void => {
    tri(p0, p1, p2, n0, n1, n2);
    tri(p0, p2, p3, n0, n2, n3);
  };
  const flatQuad = (p0: V3, p1: V3, p2: V3, p3: V3, n: V3): void => quad(p0, p1, p2, p3, n, n, n, n);
  /** A fan over a convex ring, facing `n`. */
  const cap = (ring: readonly V3[], n: V3): void => {
    for (let k = 1; k + 1 < ring.length; k++) tri(ring[0]!, ring[k]!, ring[k + 1]!, n, n, n);
  };

  // local -> station for the box-like shapes: about Z, then X, then to the centre
  const cz = Math.cos(b.rotZ ?? 0), sz = Math.sin(b.rotZ ?? 0);
  const cx = Math.cos(b.rotX ?? 0), sx = Math.sin(b.rotX ?? 0);
  const turn = (p: V3): V3 => {
    const x = p[0] * cz - p[1] * sz, y = p[0] * sz + p[1] * cz;
    return [x, y * cx - p[2] * sx, y * sx + p[2] * cx];
  };
  const at = (p: V3): V3 => v3add([b.cx, b.cy, b.cz], turn(p));
  const dir = (n: V3): V3 => v3norm(turn(n));
  const hx = b.sx / 2, hy = b.sy / 2, hz = b.sz / 2;

  /** An oriented box: centre and three half axes. */
  const orientedBox = (c: V3, ax: V3, ay: V3, az: V3): void => {
    for (const [u, v, w] of [[ax, ay, az], [ay, az, ax], [az, ax, ay]] as const) {
      for (const sgn of [-1, 1]) {
        const n = v3norm([u[0] * sgn, u[1] * sgn, u[2] * sgn]);
        const p = (j: number, k: number): V3 => v3add(v3add(v3add(c, u, sgn), v, j), w, k);
        flatQuad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), n);
      }
    }
  };

  switch (b.shape) {
    case "cylinder": {
      const n = sidesOf(b, 3, 24, 8);
      const ring = (y: number): V3[] => Array.from({ length: n }, (_, k) => {
        const t = (2 * Math.PI * k) / n + roundOffset(n);
        return at([hx * Math.cos(t), y, hz * Math.sin(t)]);
      });
      const nrm = Array.from({ length: n }, (_, k) => {
        const t = (2 * Math.PI * k) / n + roundOffset(n);
        return dir([Math.cos(t) / Math.max(hx, 1e-6), 0, Math.sin(t) / Math.max(hz, 1e-6)]);
      });
      const lo = ring(-hy), hi = ring(hy);
      for (let k = 0; k < n; k++) {
        const k1 = (k + 1) % n;
        quad(lo[k]!, lo[k1]!, hi[k1]!, hi[k]!, nrm[k]!, nrm[k1]!, nrm[k1]!, nrm[k]!);
      }
      cap(lo, dir([0, -1, 0]));
      cap(hi, dir([0, 1, 0]));
      break;
    }
    case "sphere":
    case "dome": {
      const n = roundSides(b);
      const dome = b.shape === "dome";
      // a dome is the upper half of an ellipsoid standing on the box's bottom
      const ry = dome ? b.sy : hy, oy = dome ? -hy : 0;
      const bands = dome ? domeBands(n) : n / 2;
      const phi = (i: number): number => (dome ? (Math.PI / 2) * (i / bands) : -Math.PI / 2 + (Math.PI * i) / bands);
      const point = (i: number, k: number): V3 => {
        const f = phi(i), t = (2 * Math.PI * k) / n;
        return at([hx * Math.cos(f) * Math.cos(t), oy + ry * Math.sin(f), hz * Math.cos(f) * Math.sin(t)]);
      };
      const normal = (i: number, k: number): V3 => {
        const f = phi(i), t = (2 * Math.PI * k) / n;
        return dir([(Math.cos(f) * Math.cos(t)) / Math.max(hx, 1e-6), Math.sin(f) / Math.max(ry, 1e-6), (Math.cos(f) * Math.sin(t)) / Math.max(hz, 1e-6)]);
      };
      for (let i = 0; i < bands; i++) {
        for (let k = 0; k < n; k++) {
          const k1 = (k + 1) % n;
          if (!dome && i === 0) tri(point(0, k), point(1, k1), point(1, k), normal(0, k), normal(1, k1), normal(1, k));
          else if (i === bands - 1) tri(point(i, k), point(i, k1), point(i + 1, k), normal(i, k), normal(i, k1), normal(i + 1, k));
          else quad(point(i, k), point(i, k1), point(i + 1, k1), point(i + 1, k), normal(i, k), normal(i, k1), normal(i + 1, k1), normal(i + 1, k));
        }
      }
      if (dome) cap(Array.from({ length: n }, (_, k) => point(0, k)), dir([0, -1, 0]));
      break;
    }
    case "bar": {
      const a = b.from ?? [b.cx, b.cy - hz, b.cz], e = b.to ?? [b.cx, b.cy + hz, b.cz];
      const d = v3sub(e, a);
      const along = v3norm(d);
      const ref: V3 = Math.abs(along[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      const side = v3norm(v3cross(ref, along));
      const up = v3norm(v3cross(along, side));
      if (!roundBar(b)) {
        const half = Math.hypot(d[0], d[1], d[2]) / 2;
        orientedBox(v3add(a, d, 0.5), [side[0] * hx, side[1] * hx, side[2] * hx], [up[0] * hy, up[1] * hy, up[2] * hy], [along[0] * half, along[1] * half, along[2] * half]);
        break;
      }
      const n = sidesOf(b, 3, 24, 8);
      const off = (k: number): V3 => {
        const t = (2 * Math.PI * k) / n + roundOffset(n);
        return v3add(v3add([0, 0, 0], side, hx * Math.cos(t)), up, hy * Math.sin(t));
      };
      const nrm = (k: number): V3 => {
        const t = (2 * Math.PI * k) / n + roundOffset(n);
        return v3norm(v3add(v3add([0, 0, 0], side, Math.cos(t) / Math.max(hx, 1e-6)), up, Math.sin(t) / Math.max(hy, 1e-6)));
      };
      const ra = Array.from({ length: n }, (_, k) => v3add(a, off(k))), rb = Array.from({ length: n }, (_, k) => v3add(e, off(k)));
      for (let k = 0; k < n; k++) {
        const k1 = (k + 1) % n;
        quad(ra[k]!, ra[k1]!, rb[k1]!, rb[k]!, nrm(k), nrm(k1), nrm(k1), nrm(k));
      }
      cap(ra, [-along[0], -along[1], -along[2]]);
      cap(rb, along);
      break;
    }
    case "arc": {
      const arc = b.arc ?? { rx: hx, ry: hy, a0: Math.PI, a1: 0, thick: 0.2 };
      const k = sidesOf(b, 1, 64, 8);
      const z0 = b.cz - hz, z1 = b.cz + hz;
      const ang = (i: number): number => arc.a0 + ((arc.a1 - arc.a0) * i) / k;
      const p = (i: number, off: number, z: number): V3 => [b.cx + (arc.rx + off) * Math.cos(ang(i)), b.cy + (arc.ry + off) * Math.sin(ang(i)), z];
      const out = (i: number): V3 => v3norm([Math.cos(ang(i)) / Math.max(arc.rx, 1e-6), Math.sin(ang(i)) / Math.max(arc.ry, 1e-6), 0]);
      const inw = (i: number): V3 => { const o = out(i); return [-o[0], -o[1], 0]; };
      if (arcIsSheet(b)) {
        for (let i = 0; i < k; i++) quad(p(i, 0, z0), p(i + 1, 0, z0), p(i + 1, 0, z1), p(i, 0, z1), out(i), out(i + 1), out(i + 1), out(i));
        break;
      }
      const t = arc.thick / 2;
      for (let i = 0; i < k; i++) {
        quad(p(i, t, z0), p(i + 1, t, z0), p(i + 1, t, z1), p(i, t, z1), out(i), out(i + 1), out(i + 1), out(i));
        quad(p(i, -t, z0), p(i + 1, -t, z0), p(i + 1, -t, z1), p(i, -t, z1), inw(i), inw(i + 1), inw(i + 1), inw(i));
        flatQuad(p(i, -t, z0), p(i + 1, -t, z0), p(i + 1, t, z0), p(i, t, z0), [0, 0, -1]);
        flatQuad(p(i, -t, z1), p(i + 1, -t, z1), p(i + 1, t, z1), p(i, t, z1), [0, 0, 1]);
      }
      // the two long edges, facing away along the arc
      const sgn = arc.a1 >= arc.a0 ? 1 : -1;
      const tangent = (i: number): V3 => v3norm([-arc.rx * Math.sin(ang(i)) * sgn, arc.ry * Math.cos(ang(i)) * sgn, 0]);
      const t0 = tangent(0), t1 = tangent(k);
      flatQuad(p(0, -t, z0), p(0, t, z0), p(0, t, z1), p(0, -t, z1), [-t0[0], -t0[1], 0]);
      flatQuad(p(k, -t, z0), p(k, t, z0), p(k, t, z1), p(k, -t, z1), t1);
      break;
    }
    case "ring": {
      const r = ringOf(b);
      const k = sidesOf(b, 1, 64, 16);
      const y0 = b.cy - hy, y1 = b.cy + hy;
      const ang = (i: number): number => r.a0 + ((r.a1 - r.a0) * i) / k;
      const p = (rad: number, i: number, y: number): V3 => [b.cx + rad * Math.cos(ang(i)), y, b.cz + rad * Math.sin(ang(i))];
      const radial = (i: number): V3 => [Math.cos(ang(i)), 0, Math.sin(ang(i))];
      const up: V3 = [0, 1, 0], down: V3 = [0, -1, 0];
      // the outer wall, smooth
      for (let i = 0; i < k; i++) quad(p(r.rOut, i, y0), p(r.rOut, i + 1, y0), p(r.rOut, i + 1, y1), p(r.rOut, i, y1), radial(i), radial(i + 1), radial(i + 1), radial(i));
      // the point the faces fan from: the tangents' corner of a fillet, else the centre
      const half = (r.a1 - r.a0) / 2;
      const mid = r.a0 + half;
      const apex = (y: number): V3 => r.fillet
        ? [b.cx + (r.rOut / Math.cos(half)) * Math.cos(mid), y, b.cz + (r.rOut / Math.cos(half)) * Math.sin(mid)]
        : [b.cx, y, b.cz];
      if (r.rIn > 0) {
        const inw = (i: number): V3 => { const o = radial(i); return [-o[0], 0, -o[2]]; };
        for (let i = 0; i < k; i++) {
          quad(p(r.rIn, i, y0), p(r.rIn, i + 1, y0), p(r.rIn, i + 1, y1), p(r.rIn, i, y1), inw(i), inw(i + 1), inw(i + 1), inw(i));
          flatQuad(p(r.rIn, i, y1), p(r.rIn, i + 1, y1), p(r.rOut, i + 1, y1), p(r.rOut, i, y1), up);
          flatQuad(p(r.rIn, i, y0), p(r.rIn, i + 1, y0), p(r.rOut, i + 1, y0), p(r.rOut, i, y0), down);
        }
      } else {
        for (let i = 0; i < k; i++) {
          tri(apex(y1), p(r.rOut, i, y1), p(r.rOut, i + 1, y1), up, up, up);
          tri(apex(y0), p(r.rOut, i, y0), p(r.rOut, i + 1, y0), down, down, down);
        }
      }
      if (!r.full) {
        // the two ends: radial walls, or a fillet's two straight edges to its corner
        const inner = (i: number, y: number): V3 => r.rIn > 0 ? p(r.rIn, i, y) : apex(y);
        for (const [i, sgn] of [[0, -1], [k, 1]] as const) {
          const a = ang(i);
          const n: V3 = r.fillet ? radial(i) : [-Math.sin(a) * sgn, 0, Math.cos(a) * sgn];
          flatQuad(inner(i, y0), p(r.rOut, i, y0), p(r.rOut, i, y1), inner(i, y1), n);
        }
      }
      break;
    }
    default: {
      if (isGlassPane(b)) {
        // one surface through the middle, across the pane's two larger sides
        const thin = Math.min(b.sx, b.sy, b.sz);
        const [u, v, n]: [V3, V3, V3] = thin === b.sx ? [[0, hy, 0], [0, 0, hz], [1, 0, 0]] : thin === b.sy ? [[hx, 0, 0], [0, 0, hz], [0, 1, 0]] : [[hx, 0, 0], [0, hy, 0], [0, 0, 1]];
        const p = (i: number, j: number): V3 => at([u[0] * i + v[0] * j, u[1] * i + v[1] * j, u[2] * i + v[2] * j]);
        flatQuad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), dir(n));
        break;
      }
      if (b.profile === "gable") {
        const v = [at([-hx, -hy, hz]), at([hx, -hy, hz]), at([0, hy, hz]), at([-hx, -hy, -hz]), at([hx, -hy, -hz]), at([0, hy, -hz])];
        tri(v[0]!, v[1]!, v[2]!, dir([0, 0, 1]), dir([0, 0, 1]), dir([0, 0, 1]));
        tri(v[3]!, v[4]!, v[5]!, dir([0, 0, -1]), dir([0, 0, -1]), dir([0, 0, -1]));
        flatQuad(v[0]!, v[2]!, v[5]!, v[3]!, dir([-hy * 2, hx, 0]));
        flatQuad(v[2]!, v[1]!, v[4]!, v[5]!, dir([hy * 2, hx, 0]));
        flatQuad(v[0]!, v[3]!, v[4]!, v[1]!, dir([0, -1, 0]));
        break;
      }
      orientedBox([b.cx, b.cy, b.cz], turn([hx, 0, 0]), turn([0, hy, 0]), turn([0, 0, hz]));
    }
  }
  if (b.rotY && b.shape !== "bar") {
    yawAbout(positions, b.rotY, b.cx, b.cz);
    yawAbout(normals, b.rotY, 0, 0);
  }
  return { positions, normals };
}

/** Turn flat (x, y, z, ...) points about Y by `a` (three.js sense) about (ox, oz), in place. */
function yawAbout(v: number[], a: number, ox: number, oz: number): void {
  const c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < v.length; i += 3) {
    const x = v[i]! - ox, z = v[i + 2]! - oz;
    v[i] = ox + x * c + z * s;
    v[i + 2] = oz - x * s + z * c;
  }
}

/** A plain box's eight corners in the station frame, flat (x, y, z, x, y, z, ...). */
function boxCorners(b: StationBox): number[] {
  const cz = Math.cos(b.rotZ ?? 0), sz = Math.sin(b.rotZ ?? 0);
  const cx = Math.cos(b.rotX ?? 0), sx = Math.sin(b.rotX ?? 0);
  const out: number[] = [];
  for (const dx of [-1, 1]) for (const dy of [-1, 1]) for (const dz of [-1, 1]) {
    const x0 = (dx * b.sx) / 2, y0 = (dy * b.sy) / 2, z0 = (dz * b.sz) / 2;
    const x = x0 * cz - y0 * sz, y = x0 * sz + y0 * cz;
    out.push(b.cx + x, b.cy + y * cx - z0 * sx, b.cz + y * sx + z0 * cx);
  }
  if (b.rotY) yawAbout(out, b.rotY, b.cx, b.cz);
  return out;
}

/** A box's extent in the station frame: [min, max], each [x, y, z]. */
export function stationBoxBounds(b: StationBox): [V3, V3] {
  const min: V3 = [Infinity, Infinity, Infinity], max: V3 = [-Infinity, -Infinity, -Infinity];
  // a plain box from its eight corners (the mesh's own corners), without meshing it
  const pos = b.shape || b.profile || isGlassPane(b) ? stationBoxMesh(b).positions : boxCorners(b);
  for (let i = 0; i < pos.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      min[j] = Math.min(min[j]!, pos[i + j]!);
      max[j] = Math.max(max[j]!, pos[i + j]!);
    }
  }
  return [min, max];
}

// --- layout geometry ---

function layoutWidth(layout: StationLayout): number {
  let total = 0;
  for (const r of layout.rows) total += r.width;
  return total;
}

interface StationRowSpan { type: StationRowType; width: number; index: number; minX: number; maxX: number; centerX: number }

/** Every row with its station-local X span, centred on the station. */
function rowSpans(layout: StationLayout): StationRowSpan[] {
  const half = layoutWidth(layout) / 2;
  const spans: StationRowSpan[] = [];
  let x = -half;
  for (let i = 0; i < layout.rows.length; i++) {
    const r = layout.rows[i]!;
    spans.push({ type: r.type, width: r.width, index: i, minX: x, maxX: x + r.width, centerX: x + r.width / 2 });
    x += r.width;
  }
  return spans;
}

/** The track centres, in row order. */
function railRowOffsets(layout: StationLayout): number[] {
  return rowSpans(layout).filter((s) => s.type === "rail").map((s) => s.centerX);
}

// --- colours (RGB 0-255) ---
const PLATFORM_COLOR: [number, number, number] = [180, 170, 155];
const EDGE_COLOR: [number, number, number] = [205, 198, 180];
const ROOF_COLOR: [number, number, number] = [120, 60, 40];
const COLUMN_COLOR: [number, number, number] = [160, 155, 150];
const SIGN_COLOR: [number, number, number] = [30, 50, 80];
const SAFETY_COLOR: [number, number, number] = [214, 184, 73];
const STEEL_WHITE: [number, number, number] = [228, 231, 235];
const STEEL_DARK: [number, number, number] = [56, 62, 70];
const GLASS_COLOR: [number, number, number] = [168, 205, 226];
const BRICK_COLOR: [number, number, number] = [152, 84, 68];
const TILE_COLOR: [number, number, number] = [128, 58, 46];
const WOOD_COLOR: [number, number, number] = [128, 88, 56];
const WOOD_CREAM: [number, number, number] = [226, 214, 190];
const IRON_GREEN: [number, number, number] = [74, 112, 86];
const CANOPY_GREEN: [number, number, number] = [46, 82, 62];
const LIGHT_COLOR: [number, number, number] = [255, 240, 200];
const CONCRETE_LIGHT: [number, number, number] = [200, 198, 192];
const ARMREST_COLOR: [number, number, number] = [70, 74, 80];
// the grand terminus' masonry: pale limestone ashlar and the darker plinths/statues
const STONE_LIGHT: [number, number, number] = [222, 212, 190];
const STONE_DARK: [number, number, number] = [190, 178, 156];

// --- shared layout-driven helpers ----------------------------------------

// A walkable band: a deck row plus the ballast shoulder it borrows from each
// neighbouring rail row (that shoulder is where the platform edge sits).
type DeckBand = { minX: number; maxX: number; centerX: number; row: StationRowSpan; edgeLeft: boolean; edgeRight: boolean };

// `fillBetweenRails` paves the strip between two adjacent tracks (the default deck
// keeps its continuous slab); paired types leave it bare, which is what makes a
// pair read as a pair.
function deckBands(layout: StationLayout, fillBetweenRails: boolean): DeckBand[] {
  const spans = rowSpans(layout);
  const bands: DeckBand[] = [];
  for (const span of spans) {
    if (span.type === "rail") continue;
    const left = spans[span.index - 1];
    const right = spans[span.index + 1];
    const minX = span.minX - (left && left.type === "rail" ? RAIL_SHOULDER : 0);
    const maxX = span.maxX + (right && right.type === "rail" ? RAIL_SHOULDER : 0);
    bands.push({
      minX,
      maxX,
      centerX: (minX + maxX) / 2,
      row: span,
      edgeLeft: !!left && left.type === "rail",
      edgeRight: !!right && right.type === "rail",
    });
  }
  if (fillBetweenRails) {
    // pave the gap between two adjacent tracks (two borrowed shoulders)
    for (const span of spans) {
      if (span.type !== "rail") continue;
      const right = spans[span.index + 1];
      if (!right || right.type !== "rail") continue;
      const minX = span.maxX - RAIL_SHOULDER;
      const maxX = right.minX + RAIL_SHOULDER;
      bands.push({ minX, maxX, centerX: (minX + maxX) / 2, row: span, edgeLeft: true, edgeRight: true });
    }
  }
  return bands;
}

// Groups of adjacent rail rows (a "pair" is a group of two; an odd station ends in
// a group of one), each with the deck band centre on either side. The pair-based
// types hang their superstructure off these.
type TrackGroup = { rails: StationRowSpan[]; minX: number; maxX: number; centerX: number; outerLeftX: number; outerRightX: number };

function trackGroups(layout: StationLayout): TrackGroup[] {
  const spans = rowSpans(layout);
  // the walkable band centre per deck row, so a mast or pier stands on the deck
  // rather than on the row's nominal middle
  const bandCenterByRow = new Map<number, number>();
  for (const band of deckBands(layout, false)) bandCenterByRow.set(band.row.index, band.centerX);
  const groups: TrackGroup[] = [];
  let current: StationRowSpan[] = [];
  const flush = () => {
    if (current.length === 0) return;
    const first = current[0];
    const last = current[current.length - 1];
    const left = spans[first.index - 1];
    const right = spans[last.index + 1];
    groups.push({
      rails: current,
      minX: first.minX,
      maxX: last.maxX,
      centerX: (first.minX + last.maxX) / 2,
      outerLeftX: left ? bandCenterByRow.get(left.index) ?? left.centerX : first.minX,
      outerRightX: right ? bandCenterByRow.get(right.index) ?? right.centerX : last.maxX,
    });
    current = [];
  };
  for (const span of spans) {
    if (span.type === "rail") current.push(span);
    else flush();
  }
  flush();
  return groups;
}

// Evenly spaced bay positions (columns, ribs, posts) along the platform, inset from
// both ends so nothing pokes out of the roof.
function bayPositions(length: number, spacing: number): number[] {
  const half = Math.max(1, (length - 4) / 2 - 2);
  const count = Math.max(2, Math.round((half * 2) / spacing) + 1);
  const step = (half * 2) / (count - 1);
  const out: number[] = [];
  for (let i = 0; i < count; i++) out.push(-half + i * step);
  return out;
}

// Platform end ramps: an open-ended platform runs down to the terrain over its last
// RAMP_LENGTH studs. Types whose platforms end inside a shed or under an end screen
// keep their full-height ends.
const RAMP_LENGTH = 3.5;
const RAMPED = new Set(["platforms_only", "platforms_shared", "cantilever_wings", "concourse", "village_depot", "heritage_canopy"]);
/** How far in from each end a type's furniture must stay: past its ramps. */
function endInset(type: string): number {
  return RAMPED.has(type) ? RAMP_LENGTH : 0;
}

/** How far a deck slab's sides stand back inside its band, behind the coping and the trim. */
const DECK_INSET = 0.02;
/**
 * How far one part stands off another it would otherwise end flush with: the game
 * draws a station's boxes exactly, so two faces of two colours in one plane flicker
 * (test/stationSet.test.ts, "flicker").
 */
const FLUSH = 0.02;
/** How far (radians) a vault's arc springs above its springing line. */
const ARC_SPRING_LIFT = 0.01;

/** Deck options: ramps at both ends, and stairwells or edge notches (by band index). */
interface DeckOptions { ramp?: boolean; wells?: ReadonlyMap<number, readonly DeckWell[]> }

/** The runs of [a, b] outside every hole. */
function splitRuns(a: number, b: number, holes: ReadonlyArray<readonly [number, number]>): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let z = a;
  for (const [h0, h1] of [...holes].sort((p, q) => p[0] - q[0])) {
    if (h1 <= z || h0 >= b) continue;
    if (h0 > z) out.push([z, h0]);
    z = Math.max(z, h1);
  }
  if (b > z) out.push([z, b]);
  return out.filter(([p, q]) => q - p > 0.05);
}

/** The z spans of the holes among `wells` that cut a band's edge on `side` (reaching within `reach` of it). */
function edgeHoles(band: { minX: number; maxX: number }, wells: readonly DeckWell[], side: number, reach: number): Array<[number, number]> {
  return wells.filter((wl) => (side < 0 ? wl.x0 < band.minX + reach : wl.x1 > band.maxX - reach)).map((wl) => [wl.z0 - FLUSH, wl.z1 + FLUSH]);
}

// Deck slabs + edge trim + yellow safety lines, from the layout's rows. Every type
// starts from this.
function pushDeck(boxes: StationBox[], length: number, layout: StationLayout, fillBetweenRails: boolean, opts: DeckOptions = {}): void {
  const half = layoutWidth(layout) / 2;
  const ramp = opts.ramp ? RAMP_LENGTH : 0;
  const deckLen = length - 2 * ramp;
  const slab = (x0: number, x1: number, z0: number, z1: number) => {
    if (x1 - x0 > 0.05 && z1 - z0 > 0.05) {
      boxes.push({ cx: (x0 + x1) / 2, cy: PLATFORM_HEIGHT / 2, cz: (z0 + z1) / 2, sx: x1 - x0, sy: PLATFORM_HEIGHT, sz: z1 - z0, color: PLATFORM_COLOR, material: "platform" });
    }
  };
  deckBands(layout, fillBetweenRails).forEach((band, bandIndex) => {
    const w = band.maxX - band.minX;
    if (w <= 0.1) return;
    const wells = opts.wells?.get(bandIndex) ?? [];
    // The slab stops a hair inside the band: its sides would otherwise lie in the plane
    // of the edge coping and the outer trim, two colours the game draws flush, which
    // flicker (seen from the side, along the whole platform).
    const sx0 = band.minX + DECK_INSET, sx1 = band.maxX - DECK_INSET;
    if (wells.length === 0) slab(sx0, sx1, -deckLen / 2, deckLen / 2);
    else {
      // the band round its wells: full-length strips beside them, pieces between
      const x0 = Math.max(sx0, Math.min(...wells.map((wl) => wl.x0)));
      const x1 = Math.min(sx1, Math.max(...wells.map((wl) => wl.x1)));
      slab(sx0, x0, -deckLen / 2, deckLen / 2);
      slab(x1, sx1, -deckLen / 2, deckLen / 2);
      let z = -deckLen / 2;
      for (const wl of [...wells].sort((a, b) => a.z0 - b.z0)) {
        slab(x0, x1, z, wl.z0);
        z = wl.z1;
      }
      slab(x0, x1, z, deckLen / 2);
    }
    if (ramp > 0) {
      // a sloped slab whose top runs from the deck edge down to the terrain, over a
      // stepped fill that closes the wedge beneath it: the fill steps down a third of
      // the ramp at a time, never higher than the slab's underside above it
      const angle = Math.atan2(PLATFORM_HEIGHT, ramp);
      const thick = 0.6;
      const vertical = thick / Math.cos(angle);
      for (const sgn of [-1, 1]) {
        const zTop = sgn * (length / 2 - ramp);
        const midZ = sgn * (length / 2 - ramp / 2);
        const ny = Math.cos(angle), nz = sgn * Math.sin(angle);
        boxes.push({ cx: band.centerX, cy: PLATFORM_HEIGHT / 2 - (ny * thick) / 2, cz: midZ - (nz * thick) / 2, sx: w - 2 * DECK_INSET, sy: thick, sz: Math.hypot(ramp, PLATFORM_HEIGHT), rotX: sgn * angle, color: PLATFORM_COLOR, material: "platform" });
        for (const k of [1, 2]) {
          const h = PLATFORM_HEIGHT * (1 - (k - 1) / 3) - vertical;
          if (h <= 0.1) continue;
          const zEnd = zTop + (sgn * ramp * k) / 3;
          boxes.push({ cx: band.centerX, cy: h / 2, cz: (zTop + zEnd) / 2, sx: w - 2 * DECK_INSET - 0.02 * k, sy: h, sz: Math.abs(zEnd - zTop), color: PLATFORM_COLOR, material: "platform" });
        }
      }
    }
    for (const side of [-1, 1]) {
      if (!(side < 0 ? band.edgeLeft : band.edgeRight)) continue;
      // the coping, and the safety line 0.5 studs back from every edge that faces a
      // track, both broken where a notch cuts the edge (the depot's crossing)
      const edge = side < 0 ? band.minX : band.maxX;
      for (const [z0, z1] of splitRuns(-deckLen / 2 - DECK_INSET, deckLen / 2 + DECK_INSET, edgeHoles(band, wells, side, 0.4))) {
        boxes.push({ cx: edge - side * 0.18, cy: PLATFORM_HEIGHT - 0.12, cz: (z0 + z1) / 2, sx: 0.36, sy: 0.3, sz: z1 - z0, color: EDGE_COLOR, material: "edge" });
      }
      if (w <= 1.4) continue;
      for (const [z0, z1] of splitRuns(-deckLen / 2 + 1, deckLen / 2 - 1, edgeHoles(band, wells, side, 0.7))) {
        boxes.push({ cx: edge - side * 0.5, cy: PLATFORM_HEIGHT + 0.1, cz: (z0 + z1) / 2, sx: 0.3, sy: 0.05, sz: z1 - z0, color: SAFETY_COLOR, material: "safety" });
      }
    }
  });
  // cobblestone trim down the two outer edges
  const edgeWidth = 0.5;
  const edgeHeight = PLATFORM_HEIGHT + 0.2;
  for (const sgn of [-1, 1]) {
    boxes.push({ cx: sgn * (half - edgeWidth / 2), cy: edgeHeight / 2, cz: 0, sx: edgeWidth, sy: edgeHeight, sz: deckLen + 2 * DECK_INSET, color: EDGE_COLOR, material: "edge" });
  }
}

// --- the furniture strip -----------------------------------------------------
// Everything that stands on a deck band stands inside ONE strip of it: along the back
// of a side platform, along the centreline of an island. Between the strip and every
// platform edge that faces a track runs a clear walking band, from the strip to the
// tactile strip behind the safety line: the game's crowds walk there
// (`stationWalkways`). A row of supports a type keeps where it is (a mast, a pier line)
// sets the strip's width; every other support stands on the strip's `line`.

/** How far in from a track edge the tactile strip ends: the walking band starts behind it. */
const TACTILE_IN = 1.2;
/** The narrowest walking band a strip leaves (the plain deck's 3-stud platforms leave about this). */
const WALK_MIN = 1.0;
/** Half the furniture strip of an island, and of the grand terminus' wide one. */
const ISLAND_STRIP = 2.4;
const GRAND_ISLAND_STRIP = 4.2;
/** A side platform band narrower than this (the plain deck's) takes the narrow stairwell. */
const NARROW_BAND = 6;

/**
 * A deck band's furniture strip, x0 to x1; `line` is where a row of supports stands in
 * it, and `dir` points from the back of a side platform toward its track (0 on an
 * island).
 */
interface Strip { x0: number; x1: number; line: number; dir: number }

function stripOf(type: string, band: DeckBand): Strip | null {
  if (band.row.type === "rail") return null;
  const w = band.maxX - band.minX;
  if (band.edgeLeft && band.edgeRight) {
    const want = type === "grand_terminus" ? GRAND_ISLAND_STRIP : ISLAND_STRIP;
    const half = Math.max(0.4, Math.min(want, w / 2 - TACTILE_IN - WALK_MIN));
    return { x0: band.centerX - half, x1: band.centerX + half, line: band.centerX, dir: 0 };
  }
  if (!band.edgeLeft && !band.edgeRight) return { x0: band.minX + 0.5, x1: band.maxX - 0.5, line: band.centerX, dir: 0 };
  const dir = band.edgeRight ? 1 : -1;
  const back = dir > 0 ? band.minX : band.maxX;
  // how far from the back the strip reaches, and where its supports stand
  let d1 = w - TACTILE_IN - 2.2;
  let dl = (0.5 + d1) / 2;
  // the depot's house strip: the strip is the bench row along the house's wall
  if (band.row.type === "building") { d1 = 0.3 + depotBuildingWidth(w) + 1.4; dl = d1 - 0.7; }
  else if (w < NARROW_BAND) { d1 = 2.25; dl = 1.375; }
  // the pier lines and masts stay on the band's middle (the grand terminus' a little
  // toward the back): the strip reaches past their footings
  else if (type === "arch_shed") { d1 = w / 2 + 0.9; dl = w / 2; }
  else if (type === "cantilever_wings") { d1 = w / 2 + 0.7; dl = w / 2; }
  else if (type === "grand_terminus") { d1 = w / 2 + 0.55; dl = w / 2 - 0.7; }
  else if (type === "heritage_canopy") dl = w / 2 - 0.85;
  d1 = Math.max(0.6, Math.min(d1, w - TACTILE_IN - WALK_MIN));
  const a = back + dir * 0.5, b = back + dir * d1;
  return { x0: Math.min(a, b), x1: Math.max(a, b), line: back + dir * dl, dir };
}

/** The level deck's half length: where the end ramps begin, or the shed's deck ends. */
function levelHalf(type: string, length: number): number {
  return length / 2 - endInset(type);
}

/** How far from the middle the walking lanes run along a deck. */
function laneHalf(type: string, length: number): number {
  return RAMPED.has(type) ? length / 2 - RAMP_LENGTH - 0.6 : length / 2 - 3;
}

/** Whether [z - half, z + half] stays 0.3 clear of every block. */
function clearOf(z: number, half: number, blocks: ReadonlyArray<readonly [number, number]>): boolean {
  return blocks.every(([a, b]) => z + half <= a - 0.3 || z - half >= b + 0.3);
}

/**
 * Supports along a band moved off its blocks (stairwells, towers): each to the nearer
 * side of a block it stands in, dropped when that lands in another block, outside
 * [lo, hi] or on a support already kept.
 */
function dodge(zs: readonly number[], half: number, blocks: ReadonlyArray<readonly [number, number]>, lo = -Infinity, hi = Infinity): number[] {
  const out: number[] = [];
  for (const z0 of zs) {
    let z = z0;
    for (const [a, b] of blocks) {
      if (z + half > a - 0.3 && z - half < b + 0.3) {
        const down = a - 0.3 - half, up = b + 0.3 + half;
        z = Math.abs(down - z0) <= Math.abs(up - z0) ? down : up;
      }
    }
    if (!clearOf(z, half - 0.01, blocks) || z < lo - 1e-9 || z > hi + 1e-9) continue;
    if (out.some((o) => Math.abs(o - z) < 2 * half + 1)) continue;
    out.push(z);
  }
  return out.sort((a, b) => a - b);
}

/** The nearest of `zs` to `target`. */
function nearestOf(zs: readonly number[], target: number): number {
  return zs.reduce((best, z) => (Math.abs(z - target) < Math.abs(best - target) ? z : best));
}

// --- stairwells -----------------------------------------------------------------
// Every platform and island deck is reached from below: a stairwell cut into its
// furniture strip, one on a station shorter than 100 studs, two at the quarter points
// otherwise, a flight running down from the +Z end below the terrain to a dark passage,
// a glass balustrade round the well and a small canopy over its head. The plain deck's
// 3-stud platforms take a narrow well: about 2 studs, one railing, no canopy. Its narrow
// platforms between two tracks take a narrower one down their middle, railed on both
// sides, with a lane past it either side.
const WELL_WIDTH = 3;
const NARROW_WELL_WIDTH = 1.55;
/** The well down the middle of a plain deck's narrow platform between two tracks. */
const STRIP_WELL_WIDTH = 1.0;
/** How far either side of a narrow platform's middle its two lanes run past its well. */
const STRIP_LANE = 0.94;
const WELL_LENGTH = 9;
/** The flight's run, and the passage floor's height (below the terrain). */
const FLIGHT_RUN = 5.6;
const FLIGHT_STEPS = 6;
const PASSAGE_Y = -0.9;
/** The glass lift beside a well: the gap to the well's closed end and its depth. */
const LIFT_GAP = 0.45;
const LIFT_DEPTH = 2.0;
/** What a well keeps free beyond its two ends: the lift at its closed end, the way in at its head. */
const LIFT_SPAN = LIFT_GAP + LIFT_DEPTH + 0.15;
const WELL_ENTRY = 1.6;
/** How far a well stands back from the middle of the bay it is centred in (its head's way in is longer than its back). */
const WELL_SHIFT = 0.72;
const UNDERPASS_DARK: [number, number, number] = [74, 72, 70];
const PASSAGE_DARK: [number, number, number] = [28, 30, 34];

/**
 * A stairwell cut into a deck band, on layout row `row`; a narrow well's railing faces
 * `dir` (0: the well down a narrow platform between two tracks, railed on both sides).
 */
interface DeckWell { x0: number; x1: number; z0: number; z1: number; row: number; narrow: boolean; dir: number }

/** The z centres of a deck's stairwells: one on a short station, two on a long one. */
function underpassZs(length: number): number[] {
  return length < 100 ? [0] : [-length / 4, length / 4];
}

/** The z span a well keeps clear of furniture and supports: its lift, the well and its way in. */
function wellBlock(wl: DeckWell): [number, number] {
  return [wl.z0 - (wl.narrow ? 0.3 : LIFT_SPAN), wl.z1 + WELL_ENTRY];
}

function wellBlocks(wells: readonly DeckWell[] | undefined): Array<[number, number]> {
  return (wells ?? []).map(wellBlock);
}

/** Whether a support `hx` either side of x and `hz` either side of z would stand in a well or the way in at its head. */
function wellOnLine(wells: readonly DeckWell[], x: number, hx: number, z: number, hz: number): boolean {
  return wells.some((wl) => wl.x0 - 0.3 < x + hx && wl.x1 + 0.3 > x - hx && z + hz > wl.z0 - 0.3 && z - hz < wl.z1 + WELL_ENTRY);
}

/**
 * The wells of every platform and island band (by deck band index), centred in the
 * band's furniture strip; `grid` gives a band's support positions, and each well is
 * centred in the bay nearest its quarter point.
 */
function deckWells(type: string, length: number, layout: StationLayout, grid?: (band: DeckBand) => readonly number[]): Map<number, DeckWell[]> {
  const wells = new Map<number, DeckWell[]>();
  deckBands(layout, false).forEach((band, i) => {
    if (band.row.type !== "platform" && band.row.type !== "island") return;
    if (!band.edgeLeft && !band.edgeRight) return;
    const strip = stripOf(type, band);
    if (!strip) return;
    const sw = strip.x1 - strip.x0;
    const narrow = sw < WELL_WIDTH + 0.55;
    if (narrow && (strip.dir === 0 || sw < NARROW_WELL_WIDTH + 0.15)) return;
    let x0: number, x1: number;
    if (narrow) {
      const back = strip.dir > 0 ? strip.x0 : strip.x1;
      const a = back + strip.dir * 0.05, b = back + strip.dir * (0.05 + NARROW_WELL_WIDTH);
      x0 = Math.min(a, b); x1 = Math.max(a, b);
    } else {
      const c = strip.dir === 0 ? strip.line : (strip.x0 + strip.x1) / 2;
      x0 = c - WELL_WIDTH / 2; x1 = c + WELL_WIDTH / 2;
    }
    const g = grid?.(band) ?? [];
    const mids = g.slice(1).map((z, k) => (z + g[k]!) / 2);
    const zs = [...new Set(underpassZs(length).map((z) => (mids.length ? nearestOf(mids, z) - WELL_SHIFT : z)))];
    // a well that would reach past the level deck stays out
    const room = levelHalf(type, length);
    const list = zs
      .map((zc) => ({ x0, x1, z0: zc - WELL_LENGTH / 2, z1: zc + WELL_LENGTH / 2, row: band.row.index, narrow, dir: strip.dir }))
      .filter((wl) => wl.z0 - 0.5 > -room && wl.z1 + WELL_ENTRY < room);
    if (list.length) wells.set(i, list);
  });
  return wells;
}

/**
 * The plain deck's narrow platforms between two tracks (`deckBands(layout, true)` past the
 * platform and island bands), each with the narrow wells down its middle at the same
 * points along the station as the side platforms' wells; by deck band index (with the
 * fill), and the band itself.
 */
function stripBands(layout: StationLayout): { index: number; band: DeckBand }[] {
  const base = deckBands(layout, false).length;
  return deckBands(layout, true).slice(base).map((band, k) => ({ index: base + k, band }));
}

function stripWells(length: number, layout: StationLayout): Map<number, DeckWell[]> {
  const wells = new Map<number, DeckWell[]>();
  const room = levelHalf("platforms_only", length);
  for (const { index, band } of stripBands(layout)) {
    const x0 = band.centerX - STRIP_WELL_WIDTH / 2, x1 = band.centerX + STRIP_WELL_WIDTH / 2;
    const list = underpassZs(length)
      .map((zc) => ({ x0, x1, z0: zc - WELL_LENGTH / 2, z1: zc + WELL_LENGTH / 2, row: band.row.index, narrow: true, dir: 0 }))
      .filter((wl) => wl.z0 - 0.5 > -room && wl.z1 + WELL_ENTRY < room);
    if (list.length) wells.set(index, list);
  }
  return wells;
}

/** The two lanes past a plain deck's narrow platform's well, from end to end of its level deck. */
function stripLanes(type: string, length: number, layout: StationLayout): StationWalkLane[] {
  if (type !== "platforms_only") return [];
  const half = laneHalf(type, length);
  return stripBands(layout).flatMap(({ band }) => [-1, 1].map((side) => ({ row: band.row.index, x: band.centerX + side * STRIP_LANE, z0: -half, z1: half })));
}

/** The wells each box list was cut with (pushUnderpasses), for the passenger kit's lifts. */
const WELLS = new WeakMap<StationBox[], DeckWell[]>();
/** Notches cut into a deck's track edge (the village depot's crossing), by the box list. */
const NOTCHES = new WeakMap<StationBox[], DeckWell[]>();

/**
 * How a passenger leaves a platform (`stationExits`): down a stairwell to the underpass,
 * up a footbridge's stair tower, or through a station building's door.
 */
export type StationExitKind = "stairs" | "tower" | "door";
/**
 * One way off a platform, in the station frame: `row` is the layout row whose deck the
 * passenger stands on, `at` the spot on one of its walking lanes they walk to, `via`
 * the points they then pass in turn, and `to` where they vanish (the passage at the
 * foot of a stair, inside a tower or a door). The game's crowds walk in and out
 * through these (docs/models/station-types.md, "Exits").
 */
export interface StationExit { row: number; kind: StationExitKind; at: [number, number, number]; to: [number, number, number]; via?: [number, number, number][] }

/** A clear straight walking line along a deck: x across (station frame), from z0 to z1, at PLATFORM_HEIGHT. */
export interface StationWalkLane { row: number; x: number; z0: number; z1: number }
/** A z where a figure can walk straight across a deck's furniture strip, from one lane of the row to the other. */
export interface StationStripGap { row: number; z: number }
/** A clear rectangle where waiting passengers can stand. */
export interface StationWaitZone { row: number; minX: number; maxX: number; minZ: number; maxZ: number }
export interface StationWalkways { lanes: StationWalkLane[]; gaps: StationStripGap[]; zones: StationWaitZone[] }

/**
 * A way off a deck a builder draws: `x`, `z` the spot in the furniture strip a
 * passenger walks to from the lane (at deck height), then `via` and `to` as in a
 * `StationExit`.
 */
interface Portal { row: number; kind: StationExitKind; x: number; z: number; via: V3[]; to: V3 }

/** The ways off the decks a builder recorded while it drew (a well, a tower, a door), by the box list it fills. */
const PORTALS = new WeakMap<StationBox[], Portal[]>();
function recordPortal(boxes: StationBox[], portal: Portal): void {
  const list = PORTALS.get(boxes);
  if (list) list.push(portal);
  else PORTALS.set(boxes, [portal]);
}

function pushUnderpasses(boxes: StationBox[], wells: ReadonlyMap<number, readonly DeckWell[]>, canopy = true): void {
  for (const list of wells.values()) {
    WELLS.set(boxes, [...(WELLS.get(boxes) ?? []), ...list]);
    for (const wl of list) {
      const cx = (wl.x0 + wl.x1) / 2;
      const w = wl.x1 - wl.x0;
      // the passage floor below the terrain, and the flight down to it from the +Z end
      const floorTop = PASSAGE_Y;
      boxes.push({ cx, cy: floorTop - 0.06, cz: (wl.z0 + wl.z1) / 2, sx: w, sy: 0.12, sz: wl.z1 - wl.z0, color: UNDERPASS_DARK, material: "platform" });
      for (let i = 0; i < FLIGHT_STEPS; i++) {
        const h = floorTop + (PLATFORM_HEIGHT - floorTop) * (1 - (i + 1) / (FLIGHT_STEPS + 1));
        const zFar = wl.z1 - (FLIGHT_RUN * (i + 1)) / FLIGHT_STEPS;
        boxes.push({ cx, cy: (floorTop + h) / 2, cz: (wl.z1 + zFar) / 2 - 0.01, sx: w - 0.04, sy: h - floorTop, sz: wl.z1 - zFar - 0.02, color: CONCRETE_LIGHT, material: "platform" });
        // the tread's contrasting nosing
        boxes.push({ cx, cy: h + 0.01, cz: zFar + 0.05, sx: w - 0.1, sy: 0.05, sz: 0.12, color: SAFETY_COLOR, material: "safety" });
      }
      // the landing's nosing at the head of the flight
      boxes.push({ cx, cy: PLATFORM_HEIGHT + 0.01, cz: wl.z1 - 0.06, sx: w - 0.1, sy: 0.05, sz: 0.12, color: SAFETY_COLOR, material: "safety" });
      // the handrails down the side walls (one in a narrow well, on its back wall), and
      // the lit mouth of the passage below
      const railXs = wl.narrow && wl.dir !== 0 ? [wl.dir > 0 ? wl.x0 + 0.12 : wl.x1 - 0.12] : [wl.x0 + 0.14, wl.x1 - 0.14];
      for (const x of railXs) {
        boxes.push({ shape: "bar", sides: 6, from: [x, PLATFORM_HEIGHT + 0.9, wl.z1 + 0.1], to: [x, floorTop + 0.9, wl.z1 - FLIGHT_RUN - 0.4], cx: x, cy: 1.0, cz: wl.z1 - FLIGHT_RUN / 2, sx: 0.1, sy: 0.1, sz: FLIGHT_RUN, color: STEEL_WHITE, material: "steel" });
      }
      boxes.push({ cx, cy: (floorTop + 1.36) / 2, cz: wl.z0 + 0.03, sx: w - 0.3, sy: 1.36 - floorTop, sz: 0.04, color: PASSAGE_DARK, material: "steel" });
      boxes.push({ cx, cy: 1.48, cz: wl.z0 + 0.06, sx: Math.max(0.4, w - 0.7), sy: 0.1, sz: 0.06, color: LIGHT_COLOR, material: "light" });
      // a passenger walks in at the head of the flight, down it and into the passage
      recordPortal(boxes, {
        row: wl.row, kind: "stairs", x: cx, z: wl.z1 + 0.8,
        via: [[cx, PLATFORM_HEIGHT, wl.z1 - 0.2], [cx, floorTop, wl.z1 - FLIGHT_RUN - 0.2]],
        to: [cx, floorTop, wl.z0 + 0.8],
      });
      const railY = PLATFORM_HEIGHT + 0.55;
      if (wl.narrow && wl.dir === 0) {
        // a railing on posts along both walking sides and one across the closed end
        const xs = [wl.x0 - 0.07, wl.x1 + 0.07];
        for (const rx of xs) {
          for (const z of [wl.z0 - 0.07, (wl.z0 + wl.z1) / 2, wl.z1 - 0.1]) {
            boxes.push({ cx: rx, cy: PLATFORM_HEIGHT + 0.48, cz: z, sx: 0.08, sy: 0.96, sz: 0.08, color: STEEL_DARK, material: "steel" });
          }
          boxes.push({ cx: rx, cy: PLATFORM_HEIGHT + 1.0, cz: (wl.z0 + wl.z1) / 2 - 0.085, sx: 0.1, sy: 0.08, sz: wl.z1 - wl.z0 + 0.03, color: STEEL_DARK, material: "steel" });
        }
        boxes.push({ cx, cy: PLATFORM_HEIGHT + 1.0, cz: wl.z0 - 0.07, sx: xs[1]! - xs[0]! + 0.13, sy: 0.08, sz: 0.1, color: STEEL_DARK, material: "steel" });
        continue;
      }
      if (wl.narrow) {
        // one railing on posts along the walking side and across the closed end
        const rx = (wl.dir > 0 ? wl.x1 : wl.x0) + wl.dir * 0.07;
        const bx = wl.dir > 0 ? wl.x0 : wl.x1;
        for (const z of [wl.z0 - 0.07, (wl.z0 + wl.z1) / 2, wl.z1 - 0.1]) {
          boxes.push({ cx: rx, cy: PLATFORM_HEIGHT + 0.48, cz: z, sx: 0.08, sy: 0.96, sz: 0.08, color: STEEL_DARK, material: "steel" });
        }
        boxes.push({ cx: bx - wl.dir * 0.03, cy: PLATFORM_HEIGHT + 0.48, cz: wl.z0 - 0.07, sx: 0.08, sy: 0.96, sz: 0.08, color: STEEL_DARK, material: "steel" });
        boxes.push({ cx: rx, cy: PLATFORM_HEIGHT + 1.0, cz: (wl.z0 + wl.z1) / 2 - 0.085, sx: 0.1, sy: 0.08, sz: wl.z1 - wl.z0 + 0.03, color: STEEL_DARK, material: "steel" });
        boxes.push({ cx: (rx + bx - wl.dir * 0.03) / 2, cy: PLATFORM_HEIGHT + 1.0, cz: wl.z0 - 0.07, sx: Math.abs(rx - bx) + 0.13, sy: 0.08, sz: 0.1, color: STEEL_DARK, material: "steel" });
        continue;
      }
      // glass balustrade on the two long sides and the closed (-Z) end
      for (const x of [wl.x0 - 0.1, wl.x1 + 0.1]) {
        // (the pane a hair off the rail's centre: the stair canopy's posts end in its plane)
        boxes.push({ cx: x + Math.sign(x - (wl.x0 + wl.x1) / 2) * FLUSH, cy: railY, cz: (wl.z0 + wl.z1) / 2, sx: 0.12, sy: 1.1, sz: wl.z1 - wl.z0, color: GLASS_COLOR, material: "glass" });
        boxes.push({ cx: x, cy: railY + 0.62, cz: (wl.z0 + wl.z1) / 2, sx: 0.2, sy: 0.14, sz: wl.z1 - wl.z0 + 0.2, color: STEEL_DARK, material: "steel" });
      }
      boxes.push({ cx, cy: railY, cz: wl.z0 - 0.1, sx: w, sy: 1.1, sz: 0.12, color: GLASS_COLOR, material: "glass" });
      boxes.push({ cx, cy: railY + 0.62, cz: wl.z0 - 0.1, sx: w + 0.2, sy: 0.14, sz: 0.2, color: STEEL_DARK, material: "steel" });
      // canopy over the head of the stairs, on four posts, with its sign (none under a
      // train shed's roof)
      if (!canopy) continue;
      const roofY = PLATFORM_HEIGHT + 3.3;
      const headZ = wl.z1 - 2.6;
      for (const x of [wl.x0 - 0.2, wl.x1 + 0.2]) {
        for (const z of [headZ - 2.3, wl.z1 + 0.15]) {
          boxes.push({ cx: x, cy: (PLATFORM_HEIGHT + roofY) / 2, cz: z, sx: 0.2, sy: roofY - PLATFORM_HEIGHT, sz: 0.2, color: STEEL_DARK, material: "steel" });
        }
      }
      boxes.push({ cx, cy: roofY + 0.12, cz: headZ - 0.95, sx: w + 1.0, sy: 0.24, sz: 3.9, color: GLASS_COLOR, material: "glass" });
      // the glass roof's steel rim (a frame, not a plate: the game draws glass see-through)
      for (const e of [-1, 1]) {
        boxes.push({ cx, cy: roofY - 0.02, cz: headZ - 0.95 + e * 1.98, sx: w + 1.1, sy: 0.14, sz: 0.14, color: STEEL_DARK, material: "steel" });
        boxes.push({ cx: cx + e * (w / 2 + 0.53), cy: roofY - 0.02, cz: headZ - 0.95, sx: 0.14, sy: 0.14, sz: 4.0, color: STEEL_DARK, material: "steel" });
      }
      boxes.push({ cx, cy: roofY - 0.5, cz: wl.z1 + 0.3, sx: w * 0.7, sy: 0.6, sz: 0.12, color: SIGN_COLOR, material: "sign" });
    }
  }
}

// --- walkways ---------------------------------------------------------------------

/** A deck band's walking lanes, one per track edge: in the middle of the band between its strip and the tactile strip. */
function bandLanes(type: string, length: number, band: DeckBand): StationWalkLane[] {
  if (band.row.type !== "platform" && band.row.type !== "island" && band.row.type !== "building") return [];
  const strip = stripOf(type, band);
  if (!strip) return [];
  const half = laneHalf(type, length);
  const out: StationWalkLane[] = [];
  for (const side of [-1, 1]) {
    if (!(side < 0 ? band.edgeLeft : band.edgeRight)) continue;
    const inner = side < 0 ? band.minX + TACTILE_IN : band.maxX - TACTILE_IN;
    const xs = side < 0 ? strip.x0 : strip.x1;
    if ((inner - xs) * side < 0.6) continue;
    out.push({ row: band.row.index, x: (inner + xs) / 2, z0: -half, z1: half });
  }
  return out;
}

function stationLanes(type: string, length: number, layout: StationLayout): StationWalkLane[] {
  return [...deckBands(layout, false).flatMap((band) => bandLanes(type, length, band)), ...stripLanes(type, length, layout)];
}

/** A box that stands on the deck where a passenger walks: reaching above a kerb's height and below head height. */
function standsOnDeck(min: readonly number[], max: readonly number[]): boolean {
  return max[1]! > PLATFORM_HEIGHT + 0.25 && min[1]! < PLATFORM_HEIGHT + 2;
}

/**
 * Where a station's crowds walk and wait, by layout row: a straight lane along every
 * platform edge that faces a track (one on a side platform, one either side of an
 * island's furniture strip), the z where a figure can cross an island's strip from one
 * lane to the other, and the clear rectangles beside the lanes where waiting passengers
 * stand. Lanes run in the middle of the walking band between the furniture strip and
 * the tactile strip; nothing standing on the deck comes within 0.3 studs of a lane, a
 * gap's crossing or a zone (docs/models/station-types.md, "Walkways").
 */
export function stationWalkways(type: string, length: number, layout: StationLayout): StationWalkways {
  const known = FURNISH[type] ? type : "platforms_only";
  const lanes = stationLanes(known, length, layout);
  const bands = deckBands(layout, false);
  const zones: StationWaitZone[] = [];
  for (const lane of lanes) {
    const band = bands.find((b) => b.row.index === lane.row);
    // a narrow platform between two tracks: its zones come below, between its lanes
    if (!band) continue;
    const strip = stripOf(known, band)!;
    const side = lane.x < band.centerX ? -1 : 1;
    const outer = side < 0 ? band.minX + TACTILE_IN : band.maxX - TACTILE_IN;
    const near = side < 0 ? Math.min(lane.x, strip.x0 - 0.35) : Math.max(lane.x, strip.x1 + 0.35);
    const minX = Math.min(outer, near), maxX = Math.max(outer, near);
    const n = Math.max(1, Math.round((lane.z1 - lane.z0) / 20));
    for (let i = 0; i < n; i++) {
      const z0 = lane.z0 + ((lane.z1 - lane.z0) * i) / n, z1 = lane.z0 + ((lane.z1 - lane.z0) * (i + 1)) / n;
      zones.push({ row: lane.row, minX, maxX, minZ: z0 + (i > 0 ? 0.15 : 0), maxZ: z1 - (i < n - 1 ? 0.15 : 0) });
    }
  }
  // a plain deck's narrow platform between two tracks: wait down its middle, between its
  // two lanes, clear of its wells and the way in at their heads
  if (known === "platforms_only") {
    const wells = stripWells(length, layout);
    for (const { index, band } of stripBands(layout)) {
      const own = stripLanes(known, length, layout).filter((l) => l.row === band.row.index);
      if (own.length !== 2) continue;
      const { z0: lz0, z1: lz1 } = own[0]!;
      const blocks = (wells.get(index) ?? []).map((wl) => [wl.z0 - 0.12 - 0.3, wl.z1 + WELL_ENTRY] as [number, number]);
      const minX = band.centerX - STRIP_LANE + 0.3, maxX = band.centerX + STRIP_LANE - 0.3;
      for (const [a, b] of splitRuns(lz0, lz1, blocks)) {
        const n = Math.max(1, Math.round((b - a) / 20));
        for (let i = 0; i < n; i++) {
          const z0 = a + ((b - a) * i) / n, z1 = a + ((b - a) * (i + 1)) / n;
          zones.push({ row: band.row.index, minX, maxX, minZ: z0 + (i > 0 ? 0.15 : 0), maxZ: z1 - (i < n - 1 ? 0.15 : 0) });
        }
      }
    }
  }
  // the gaps: where nothing standing in an island's strip comes within 0.3 of a straight
  // crossing between its two lanes
  const gaps: StationStripGap[] = [];
  const twoLaned = [...new Set(lanes.map((l) => l.row))].filter((row) => lanes.filter((l) => l.row === row).length === 2);
  if (twoLaned.length) {
    const boxes = furnish(known, length, layout);
    const extents = boxes.map((b) => stationBoxBounds(b)).filter(([min, max]) => standsOnDeck(min, max));
    const wells = (WELLS.get(boxes) ?? []).map((wl) => [[wl.x0, -Infinity, wl.z0], [wl.x1, Infinity, wl.z1]] as [V3, V3]);
    for (const row of twoLaned) {
      const [a, b] = lanes.filter((l) => l.row === row).sort((p, q) => p.x - q.x) as [StationWalkLane, StationWalkLane];
      const blocked: Array<[number, number]> = [];
      for (const [min, max] of [...extents, ...wells]) {
        if (max[0]! + 0.3 < a.x || min[0]! - 0.3 > b.x) continue;
        blocked.push([min[2]! - 0.3, max[2]! + 0.3]);
      }
      blocked.sort((p, q) => p[0] - q[0]);
      let z = a.z0;
      const free: Array<[number, number]> = [];
      for (const [s, e] of blocked) {
        if (s > z) free.push([z, Math.min(s, a.z1)]);
        z = Math.max(z, e);
        if (z >= a.z1) break;
      }
      if (z < a.z1) free.push([z, a.z1]);
      for (const [s, e] of free) if (e - s >= 0.6) gaps.push({ row, z: (s + e) / 2 });
    }
  }
  const order = (p: { row: number }, q: { row: number }) => p.row - q.row;
  return {
    lanes: lanes.sort((p, q) => order(p, q) || p.x - q.x),
    gaps: gaps.sort((p, q) => order(p, q) || p.z - q.z),
    zones: zones.sort((p, q) => order(p, q) || p.minX - q.minX || p.minZ - q.minZ),
  };
}

// A free-standing name board held between two slim posts, a rail along its foot. The
// posts stand past the board's ends, so nothing crosses the readable face -- the fix for
// the old center post that speared the sign. The board is thin in X, reading across the
// tracks, and runs along the platform (Z).
const NAME_BOARD_HEIGHT = 1.25;
const NAME_BOARD_THICKNESS = 0.2;
const NAME_BOARD_POST = 0.2;
/** How long a posted board is on a station `length` studs long. */
function nameBoardWidth(length: number): number {
  return Math.max(3.6, Math.min(6, length * 0.1));
}
/** Half of what a posted board takes along the platform, its posts included. */
function nameBoardHalf(width: number): number {
  return width / 2 + NAME_BOARD_POST;
}
function pushNameBoard(boxes: StationBox[], cx: number, cz: number, width: number): void {
  const foot = PLATFORM_HEIGHT + 2.0, top = foot + NAME_BOARD_HEIGHT;
  for (const e of [-1, 1]) {
    boxes.push({ cx, cy: (PLATFORM_HEIGHT + top + 0.12) / 2, cz: cz + e * (width / 2 + NAME_BOARD_POST / 2), sx: NAME_BOARD_POST, sy: top + 0.12 - PLATFORM_HEIGHT, sz: NAME_BOARD_POST, color: COLUMN_COLOR, material: "column" });
  }
  boxes.push({ cx, cy: foot - 0.05, cz, sx: 0.28, sy: 0.1, sz: width, color: STEEL_WHITE, material: "steel" });
  boxes.push({ cx, cy: (foot + top) / 2, cz, sx: NAME_BOARD_THICKNESS, sy: NAME_BOARD_HEIGHT, sz: width, color: SIGN_COLOR, material: "sign", label: true });
}

const FURNISH: Record<string, (length: number, layout: StationLayout) => StationBox[]> = {
  platforms_only: buildDefaultDeck,
  platforms_shared: buildIslandPlatforms,
  arch_shed: buildArchShed,
  cantilever_wings: buildCantileverWings,
  concourse: buildConcourse,
  village_depot: buildVillageDepot,
  heritage_canopy: buildHeritageCanopy,
  grand_terminus: buildGrandTerminus,
};

/**
 * Every local-space box of a `type` station `length` studs long over `layout`. The
 * layout supplies every lateral measurement; the type only decides what is built on
 * top of it. A type this module does not know furnishes the plain deck, which copes
 * with any layout, including row types it does not know.
 */
export function furnish(type: string, length: number, layout: StationLayout): StationBox[] {
  const boxes = (FURNISH[type] ?? buildDefaultDeck)(length, layout);
  // Every station must show its name: some builders skip their board on a station
  // too small to fit it (a short single-track shed). Fall back to a plain posted
  // board so the name is never simply absent.
  if (!boxes.some((b) => b.label)) pushFallbackNameBoards(boxes, length, layout, endInset(type));
  pushPassengerKit(boxes, FURNISH[type] ? type : "platforms_only", length, layout);
  return boxes;
}

const EXIT_KIND_ORDER: Record<StationExitKind, number> = { stairs: 0, tower: 1, door: 2 };

/**
 * Every way off the platforms of a `type` station `length` studs long over `layout`
 * (`StationExit`), in a fixed order: by row, then stairs, towers and doors, then along
 * the platform, then across it. Every stairwell is a `stairs` exit from each lane of its
 * deck to the head of its flight and down into the passage; a footbridge's stair tower
 * (the concourse) a `tower` exit at each of its ends from each lane; the village
 * depot's house door a `door` from the house's own deck, and from the far platform over
 * the barrow crossing (its `via`). The plain deck's narrow platforms between two tracks
 * are left down their own wells, from either lane past them. No platform is left by its end.
 */
export function stationExits(type: string, length: number, layout: StationLayout): StationExit[] {
  const known = FURNISH[type] ? type : "platforms_only";
  const boxes = FURNISH[known]!(length, layout);
  const lanes = stationLanes(known, length, layout);
  const out: StationExit[] = [];
  for (const p of PORTALS.get(boxes) ?? []) {
    for (const lane of lanes) {
      if (lane.row !== p.row || p.z < lane.z0 || p.z > lane.z1) continue;
      out.push({ row: p.row, kind: p.kind, at: [lane.x, PLATFORM_HEIGHT, p.z], via: [[p.x, PLATFORM_HEIGHT, p.z], ...p.via.map((v) => [...v] as V3)], to: [...p.to] });
    }
  }
  return out.sort((a, b) => a.row - b.row || EXIT_KIND_ORDER[a.kind] - EXIT_KIND_ORDER[b.kind] || a.at[2] - b.at[2] || a.at[0] - b.at[0]);
}

// A bench: three seat slats and two back rails on steel frames.
const BENCH_SEAT_Y = 0.86;
const BENCH_SLAT = 0.1;
const BENCH_BACK_YS = [1.24, 1.56] as const;
// Seats run along Z and face the nearest rail, with their backs away from it.
function pushBench(boxes: StationBox[], layout: StationLayout, x: number, z: number, width = 1.3, length = 4.5, color = WOOD_COLOR, material: StationBoxMaterial = "wood", face?: number): void {
  const tracks = railRowOffsets(layout);
  const nearestTrack = tracks.reduce((nearest, track) => Math.abs(track - x) < Math.abs(nearest - x) ? track : nearest, tracks[0] ?? x - 1);
  const facing = face ?? (nearestTrack > x ? 1 : -1);
  const slat = width / 3;
  for (const k of [-1, 0, 1]) boxes.push({ cx: x + k * slat, cy: PLATFORM_HEIGHT + BENCH_SEAT_Y, cz: z, sx: slat - 0.07, sy: BENCH_SLAT, sz: length, color, material });
  for (const y of BENCH_BACK_YS) boxes.push({ cx: x - facing * (width / 2 - 0.12), cy: PLATFORM_HEIGHT + y, cz: z, sx: 0.08, sy: 0.26, sz: length, color, material });
  // a steel frame at both ends: a back post, a front leg and the armrest on the two
  for (const at of [-1, 1]) {
    const az = z + at * (length / 2 - 0.25);
    boxes.push({ cx: x - facing * (width / 2 - 0.05), cy: PLATFORM_HEIGHT + 0.86, cz: az, sx: 0.1, sy: 1.72, sz: 0.12, color: ARMREST_COLOR, material: "steel" });
    boxes.push({ cx: x + facing * (width / 2 - 0.16), cy: PLATFORM_HEIGHT + 0.56, cz: az, sx: 0.1, sy: 1.12, sz: 0.12, color: ARMREST_COLOR, material: "steel" });
    boxes.push({ cx: x + facing * 0.03, cy: PLATFORM_HEIGHT + 1.16, cz: az, sx: width - 0.12, sy: 0.08, sz: 0.18, color: ARMREST_COLOR, material: "steel" });
  }
}

/** A round clock `size` across at z, its dial toward `facing` (+-1 in Z). */
function pushClock(boxes: StationBox[], x: number, y: number, z: number, size: number, facing: number): void {
  boxes.push({ shape: "cylinder", sides: size > 1.6 ? 20 : 12, cx: x, cy: y, cz: z, sx: size, sy: 0.4, sz: size, rotX: Math.PI / 2, color: STEEL_DARK, material: "steel" });
  pushDial(boxes, x, y, z, size, facing);
}

/** A clock's dial and hands on the `facing` side of its case. */
function pushDial(boxes: StationBox[], x: number, y: number, z: number, size: number, facing: number): void {
  boxes.push({ shape: "cylinder", sides: size > 1.6 ? 20 : 12, cx: x, cy: y, cz: z + facing * 0.23, sx: size * 0.84, sy: 0.08, sz: size * 0.84, rotX: Math.PI / 2, color: WOOD_CREAM, material: "steel" });
  const faceZ = z + facing * 0.29;
  boxes.push({ cx: x, cy: y + size * 0.13, cz: faceZ, sx: size * 0.065, sy: size * 0.32, sz: 0.04, color: STEEL_DARK, material: "steel" });
  boxes.push({ cx: x + facing * size * 0.12, cy: y, cz: faceZ, sx: size * 0.3, sy: size * 0.065, sz: 0.04, color: STEEL_DARK, material: "steel" });
}

// Posted name boards toward the outer edge of the outermost platform at both ends,
// clear of any centreline structure. Used only when a type produced no board.
function pushFallbackNameBoards(boxes: StationBox[], length: number, layout: StationLayout, inset: number): void {
  const bands = deckBands(layout, false);
  if (bands.length === 0) return;
  const band = bands[0].maxX - bands[0].minX >= bands[bands.length - 1].maxX - bands[bands.length - 1].minX ? bands[0] : bands[bands.length - 1];
  // sit it toward the edge that does not face a track, clear of a centred pier/post
  const edgeX = band.edgeLeft ? band.maxX - 1 : band.minX + 1;
  const width = nameBoardWidth(length);
  for (const sgn of [-1, 1]) pushNameBoard(boxes, edgeX, sgn * (length / 2 - inset - 0.6 - nameBoardHalf(width)), width);
}

// --- default deck ---------------------------------------------------------
// The fallback renderer: it must cope with ANY layout, including row types this
// build does not know (they are paved as deck) and structures no current type would
// produce. Nothing is built above the deck, so there is nothing to clash.
function buildDefaultDeck(length: number, layout: StationLayout): StationBox[] {
  const boxes: StationBox[] = [];
  // a narrow stairwell in every 3-stud platform (a full one in any wider deck), and one
  // down the middle of every narrow platform between two tracks
  const wells = new Map([...deckWells("platforms_only", length, layout), ...stripWells(length, layout)]);
  // (the fill between the tracks comes after the deck bands: their indices agree)
  pushDeck(boxes, length, layout, true, { ramp: true, wells });
  pushUnderpasses(boxes, wells);
  // name signs on posts at both ends of the outermost deck bands, a lamp and benches,
  // all in the furniture strip along the back, and a railing where nothing but the
  // open country lies behind.
  const bands = deckBands(layout, false);
  const boardW = nameBoardWidth(length);
  const signZ = length / 2 - RAMP_LENGTH - 0.4 - nameBoardHalf(boardW);
  for (const i of [...new Set([0, bands.length - 1])]) {
    const band = bands[i];
    const strip = band && stripOf("platforms_only", band);
    if (!band || !strip) continue;
    const blocks = wellBlocks(wells.get(i));
    if (band.maxX - band.minX >= 2.5) {
      for (const sgn of [-1, 1]) {
        if (clearOf(sgn * signZ, nameBoardHalf(boardW), blocks)) pushNameBoard(boxes, strip.line, sgn * signZ, boardW);
      }
      if (strip.dir !== 0) pushBackRailing(boxes, strip.dir > 0 ? band.minX + 0.12 : band.maxX - 0.12, length / 2 - RAMP_LENGTH - 0.15);
    }
    if (band.maxX - band.minX < 3.5) continue;
    for (const z of dodge([-length * 0.22, length * 0.22], 1.8, blocks)) pushBench(boxes, layout, strip.line, z, 1.1, 3.6);
  }
  return boxes;
}

/** A two-rail steel railing on posts along the back edge x of a platform, `half` either way. */
function pushBackRailing(boxes: StationBox[], x: number, half: number): void {
  for (const y of [0.62, 1.14]) boxes.push({ cx: x, cy: PLATFORM_HEIGHT + y, cz: 0, sx: 0.07, sy: 0.07, sz: 2 * half, color: STEEL_WHITE, material: "steel" });
  const n = Math.max(1, Math.round((2 * half) / 5));
  for (let i = 0; i <= n; i++) boxes.push({ cx: x, cy: PLATFORM_HEIGHT + 0.61, cz: (half - 0.06) * ((2 * i) / n - 1), sx: 0.1, sy: 1.22, sz: 0.1, color: STEEL_DARK, material: "steel" });
}

// --- platform furniture ----------------------------------------------------
// The fittings the roofed types share: hung boards and clocks, the island waiting
// shelter, a bench with its bin.

/** Two rods hanging `drop` down from `topY` at cx +- spread: what a board or clock hangs on. */
function pushHangers(boxes: StationBox[], cx: number, z: number, topY: number, drop: number, spread: number): void {
  for (const side of [-1, 1]) boxes.push({ cx: cx + side * spread, cy: topY - drop / 2, cz: z, sx: 0.08, sy: drop, sz: 0.08, color: STEEL_DARK, material: "steel" });
}

/** A departure board reading along the platform, lit on both faces. */
function pushDepartureBoard(boxes: StationBox[], cx: number, cy: number, z: number, width = 2.6): void {
  boxes.push({ cx, cy, cz: z, sx: width, sy: 0.9, sz: 0.24, color: STEEL_DARK, material: "steel" });
  for (const f of [-1, 1]) boxes.push({ cx, cy, cz: z + f * 0.13, sx: width - 0.3, sy: 0.65, sz: 0.04, color: LIGHT_COLOR, material: "light" });
}

/** A clock with a dial on both faces, reading along the platform. */
function pushTwoFacedClock(boxes: StationBox[], cx: number, cy: number, z: number, size: number): void {
  pushClock(boxes, cx, cy, z, size, 1);
  pushDial(boxes, cx, cy, z, size, -1);
}

/**
 * A glass waiting shelter in an island's furniture strip, 5.5 studs long, centred on
 * `cx` and open to the track on its `face` side (-1: -X).
 */
function pushShelter(boxes: StationBox[], layout: StationLayout, cx: number, z: number, face = -1): void {
  const back = cx - face * 1.3;
  const front = cx + face * 1.3;
  const len = 5.5;
  const roofY = PLATFORM_HEIGHT + 2.7;
  boxes.push({ cx: back, cy: (PLATFORM_HEIGHT + roofY) / 2, cz: z, sx: 0.12, sy: roofY - PLATFORM_HEIGHT - 0.1, sz: len, color: GLASS_COLOR, material: "glass" });
  for (const e of [-1, 1]) {
    boxes.push({ cx, cy: (PLATFORM_HEIGHT + roofY) / 2, cz: z + e * (len / 2), sx: 2.6, sy: roofY - PLATFORM_HEIGHT - 0.1, sz: 0.12, color: GLASS_COLOR, material: "glass" });
    for (const x of [back, front]) boxes.push({ cx: x, cy: (PLATFORM_HEIGHT + roofY) / 2, cz: z + e * (len / 2), sx: 0.16, sy: roofY - PLATFORM_HEIGHT, sz: 0.16, color: STEEL_DARK, material: "steel" });
  }
  boxes.push({ cx: cx + face * 0.15, cy: roofY + 0.08, cz: z, sx: 3.2, sy: 0.16, sz: len + 0.4, color: STEEL_DARK, material: "steel" });
  // the bench toward the open side, its back to the shelter's middle (away from the track it faces)
  pushBench(boxes, layout, front - face * 0.75, z, 1.1, len - 1.4, STEEL_DARK, "steel", face);
}

/** A bench in a furniture strip with a litter bin beyond its +Z end. */
function pushBenchWithBin(boxes: StationBox[], layout: StationLayout, cx: number, z: number, width = 1.6): void {
  pushBench(boxes, layout, cx, z, width);
  pushBin(boxes, cx, z + 2.9);
}

/**
 * The z slots (from `want`, nearest first) where something `half` long fits in a
 * band's strip: clear of the blocks (wells, towers) and of the supports at `posts`
 * (each `postHalf` either side), without two in one place.
 */
function freeSlots(want: readonly number[], half: number, blocks: ReadonlyArray<readonly [number, number]>, posts: readonly number[] = [], postHalf = 0): number[] {
  const all = [...blocks, ...posts.map((z) => [z - postHalf, z + postHalf] as const)];
  const out: number[] = [];
  for (const z of want) {
    if (!clearOf(z, half, all) || out.some((o) => Math.abs(o - z) < 2 * half + 0.6)) continue;
    out.push(z);
  }
  return out;
}

/** For each target, the nearest of `slots` that `freeSlots` lets something `half` long stand in (none twice). */
function pickSlots(targets: readonly number[], slots: readonly number[], half: number, blocks: ReadonlyArray<readonly [number, number]>, posts: readonly number[] = [], postHalf = 0): number[] {
  const out: number[] = [];
  for (const t of targets) {
    const order = [...slots].sort((a, b) => Math.abs(a - t) - Math.abs(b - t) || a - b);
    const z = order.find((s) => freeSlots([...out, s], half, blocks, posts, postHalf).length === out.length + 1);
    if (z !== undefined) out.push(z);
  }
  return out.sort((a, b) => a - b);
}

// --- island platforms (free, redesigned) ----------------------------------
// Tracks in pairs; every deck band carries a V-roof draining to its middle, on one
// row of columns in its furniture strip, each with a cross beam and two struts up to
// the eaves (a butterfly canopy). Each slope has a glazed skylight band; fascias
// close the eaves and the roof ends. The name board hangs at each roof end on two rods
// from the roof's underside; departure boards and a clock hang from the cross beams.
// The islands get glass waiting shelters near their stairwells.
const SHARED_FASCIA: [number, number, number] = [214, 206, 190];

function buildIslandPlatforms(length: number, layout: StationLayout): StationBox[] {
  const boxes: StationBox[] = [];
  const slopeRad = (SHARED_ROOF_SLOPE_DEG * Math.PI) / 180;
  const roofZ = length - 4;
  const bays = bayPositions(length, ROOF_COLUMN_SPACING);
  const wells = deckWells("platforms_shared", length, layout, () => bays);
  pushDeck(boxes, length, layout, false, { ramp: true, wells });
  pushUnderpasses(boxes, wells);
  const level = levelHalf("platforms_shared", length);

  deckBands(layout, false).forEach((band, bandIndex) => {
    const halfW = (band.maxX - band.minX) / 2;
    if (halfW < 1.6) return;
    const cx = band.centerX;
    const strip = stripOf("platforms_shared", band);
    const colX = strip ? strip.line : cx;
    const blocks = wellBlocks(wells.get(bandIndex));
    // the columns stand in the strip, stepping aside for the stairwells
    const cols = dodge(bays, 0.4, blocks, bays[0], bays[bays.length - 1]);
    const colMids = cols.slice(1).map((z, i) => (z + cols[i]!) / 2);
    const edgeY = PLATFORM_HEIGHT + SHARED_ROOF_HEIGHT;
    const drop = halfW * Math.tan(slopeRad);
    const vertexY = edgeY - drop;
    const slabLen = halfW / Math.cos(slopeRad);
    // the underside of the roof at x
    const under = (x: number) => vertexY + Math.abs(x - cx) * Math.tan(slopeRad) - 0.25 / Math.cos(slopeRad);
    // one piece of a slope from u0 to u1 (0 at the valley, 1 at the eave)
    const slopePiece = (sgn: number, u0: number, u1: number, thick: number, drop0: number, cz: number, sz: number, color: [number, number, number], material: StationBoxMaterial, lod?: "shell") => {
      const u = (u0 + u1) / 2;
      boxes.push({ cx: cx + sgn * u * halfW, cy: vertexY + u * drop - drop0, cz, sx: (u1 - u0) * slabLen, sy: thick, sz, rotZ: sgn * slopeRad, color, material, lod });
    };
    for (const sgn of [-1, 1]) {
      // the slope: solid, a glazed band (overlapping the solid at both edges), solid
      slopePiece(sgn, 0, 0.36, 0.5, 0, 0, roofZ, ROOF_COLOR, "roof", "shell");
      slopePiece(sgn, 0.34, 0.62, 0.3, 0, 0, roofZ, GLASS_COLOR, "glass", "shell");
      slopePiece(sgn, 0.6, 1, 0.5, 0, 0, roofZ, ROOF_COLOR, "roof", "shell");
      // the eave fascia, and the fascia across both roof ends under the slope
      boxes.push({ cx: cx + sgn * (halfW - 0.12), cy: edgeY - 0.45, cz: 0, sx: 0.14, sy: 0.7, sz: roofZ - 2 * FLUSH, color: SHARED_FASCIA, material: "column" });
      for (const end of [-1, 1]) slopePiece(sgn, 0, 0.98, 0.7, 0.4, end * (roofZ / 2 - 0.08), 0.14, SHARED_FASCIA, "column");
      // a light strip under each slope
      const lightX = cx + sgn * (halfW - 1.7);
      if (halfW > 2.6) boxes.push({ cx: lightX, cy: under(lightX) - 0.1, cz: 0, sx: 0.35, sy: 0.1, sz: Math.max(4, roofZ - 6), color: LIGHT_COLOR, material: "light" });
    }
    // the valley gutter; on every column a cross beam under the valley and two struts
    // from the column's head up to the eaves
    boxes.push({ cx, cy: vertexY + 0.16, cz: 0, sx: 0.45, sy: 0.25, sz: roofZ - 2 * FLUSH, color: COLUMN_COLOR, material: "column" });
    const beamY = vertexY - 0.3;
    for (const z of cols) {
      const top = beamY - 0.125;
      // a round column on a round base, under a capital
      boxes.push({ lod: "support", shape: "cylinder", sides: 10, cx: colX, cy: (PLATFORM_HEIGHT + top) / 2, cz: z, sx: 0.5, sy: top - PLATFORM_HEIGHT, sz: 0.5, color: COLUMN_COLOR, material: "column" });
      boxes.push({ shape: "cylinder", sides: 10, cx: colX, cy: PLATFORM_HEIGHT + 0.3, cz: z, sx: 0.8, sy: 0.6, sz: 0.8, color: STEEL_DARK, material: "steel" });
      boxes.push({ shape: "cylinder", sides: 10, cx: colX, cy: top - 0.3, cz: z, sx: 0.72, sy: 0.3, sz: 0.72, color: STEEL_DARK, material: "steel" });
      boxes.push({ cx, cy: beamY, cz: z, sx: halfW * 2 - 0.7, sy: 0.25, sz: 0.3, color: COLUMN_COLOR, material: "column" });
      if (halfW > 2.6) {
        for (const sgn of [-1, 1]) {
          const bx = cx + sgn * (halfW - 0.9);
          boxes.push({ shape: "bar", from: [colX, beamY + 0.05, z], to: [bx, under(bx) - 0.08, z], cx: (colX + bx) / 2, cy: beamY, cz: z, sx: 0.2, sy: 0.2, sz: Math.abs(bx - colX), color: COLUMN_COLOR, material: "column" });
        }
      }
    }

    // the name board at both roof ends, under the valley, on two rods from the roof
    const boardW = Math.min(halfW * 2 - 2.6, 9);
    const boardTop = vertexY - 0.45;
    const boardH = 1.3;
    if (boardW > 2) {
      for (const end of [-1, 1]) {
        const z = end * (roofZ / 2 - 0.45);
        boxes.push({ cx, cy: boardTop - boardH / 2, cz: z, sx: boardW, sy: boardH, sz: 0.3, color: SIGN_COLOR, material: "sign", label: true });
        boxes.push({ cx, cy: boardTop - boardH - 0.06, cz: z, sx: boardW + 0.2, sy: 0.12, sz: 0.38, color: STEEL_DARK, material: "steel" });
        boxes.push({ cx, cy: boardTop + 0.06, cz: z, sx: boardW + 0.2, sy: 0.12, sz: 0.38, color: STEEL_DARK, material: "steel" });
        for (const side of [-1, 1]) {
          const rx = cx + side * (boardW / 2 - 0.5);
          const topY = under(rx);
          boxes.push({ cx: rx, cy: (boardTop + 0.12 + topY) / 2, cz: z, sx: 0.1, sy: topY - boardTop - 0.12, sz: 0.1, color: STEEL_DARK, material: "steel" });
        }
      }
    }
    // a departure board and a clock hung from the cross beams
    if (halfW >= 3.5 && cols.length >= 3) {
      const beamBottom = beamY - 0.125;
      const boardZ = nearestOf(cols, length / 6);
      pushHangers(boxes, cx, boardZ, beamBottom, 0.4, 0.9);
      pushDepartureBoard(boxes, cx, beamBottom - 0.4 - 0.45, boardZ);
      const clockZ = nearestOf(cols, -length / 6);
      if (clockZ !== boardZ) {
        pushHangers(boxes, cx, clockZ, beamBottom, 0.4, 0.9);
        pushTwoFacedClock(boxes, cx, beamBottom - 0.4 - 0.55, clockZ, 1.1);
      }
    }

    // in the strip, between the columns and on the level deck: a glass waiting shelter
    // near each stairwell of an island, open to one track; benches with bins elsewhere
    if (!strip) return;
    const mids = colMids.filter((z) => Math.abs(z) <= level - 3.5);
    const island = band.row.type === "island" && halfW >= 5.5;
    const shelterZs = island ? pickSlots(underpassZs(length), mids, 2.95, blocks, cols, 0.4) : [];
    for (const z of shelterZs) pushShelter(boxes, layout, colX, z);
    if (halfW > 3) {
      const benches = freeSlots(mids.filter((z) => !shelterZs.some((s) => Math.abs(s - z) < 6)), 3.2, blocks, cols, 0.4);
      for (const z of benches) pushBenchWithBin(boxes, layout, colX, z - 0.45);
      // a short station whose stairwell fills its one bay still gets a short bench
      // beside the well, wherever the strip has room
      if (benches.length === 0 && shelterZs.length === 0) {
        const half = 1.6;
        const room = [...blocks, ...cols.map((c) => [c - 0.4, c + 0.4] as const)];
        for (let k = 0; k <= 8 * level; k++) {
          const z = (k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * 0.25;
          if (Math.abs(z) + half > level - 0.5 || !clearOf(z, half, room)) continue;
          pushBench(boxes, layout, colX, z, 1.6, 2 * half);
          break;
        }
      }
    }
  });
  return boxes;
}

// --- vaults -----------------------------------------------------------------
// Both train sheds are built from the same vault: an elliptical arch of straight
// slabs between two pier lines. The slab count follows the arc's length, so a wide
// vault keeps short chords instead of showing its facets.
const VAULT_CHORD = 2.5;
const VAULT_MIN_SEGMENTS = 18;
const VAULT_MAX_SEGMENTS = 48;
const LOUVRE_COLOR: [number, number, number] = [96, 104, 112];

interface Vault { midX: number; span: number; rise: number; springY: number; segments: number }

/**
 * A vault between the pier lines at `left` and `right`, springing at `springY`, risen
 * to `riseRatio` of its half span -- or higher, so that nothing hanging `margin`
 * below the arc dips into the gauge of a track under it.
 */
function makeVault(left: number, right: number, springY: number, riseRatio: number, rails: readonly StationRowSpan[], margin: number): Vault {
  const span = Math.max(2, (right - left) / 2);
  const midX = (left + right) / 2;
  const guess = span * riseRatio;
  const arcLength = Math.PI * Math.sqrt((span * span + guess * guess) / 2);
  const segments = Math.max(VAULT_MIN_SEGMENTS, Math.min(VAULT_MAX_SEGMENTS, Math.ceil(arcLength / VAULT_CHORD)));
  // Check the constraint one chord OUTSIDE the ballast edge: the slab whose span
  // reaches the edge has its centre further out, and it is that slab's low corner
  // that would clip a train.
  const edgeDx = rails.length
    ? Math.max(...rails.map((r) => Math.max(Math.abs(r.centerX - BALLAST_WIDTH / 2 - midX), Math.abs(r.centerX + BALLAST_WIDTH / 2 - midX))))
    : 0;
  const chord = (Math.PI * span) / (2 * segments);
  const k = Math.sqrt(Math.max(0.05, 1 - Math.min(0.99, (edgeDx + chord) / span) ** 2));
  const rise = Math.max(span * riseRatio, (PLATFORM_HEIGHT + ROOF_HEIGHT + margin - springY) / k);
  return { midX, span, rise, springY, segments };
}

/** The arc's parameter at joint `i` (-pi/2 at the left springing, +pi/2 at the right). */
function vaultT(v: Vault, i: number): number {
  return -Math.PI / 2 + (Math.PI * i) / v.segments;
}

/** A point on the arc at `t`, moved `offset` along its outward normal, in the station frame. */
function vaultPoint(v: Vault, t: number, offset = 0): { x: number; y: number } {
  const x = v.span * Math.sin(t);
  const y = v.rise * Math.cos(t);
  const n = Math.atan2(y / (v.rise * v.rise), x / (v.span * v.span));
  return { x: v.midX + x + Math.cos(n) * offset, y: v.springY + y + Math.sin(n) * offset };
}

/** The arc's height above the station's terrain level at `dx` from its middle. */
function vaultHeightAt(v: Vault, dx: number): number {
  const ratio = Math.min(1, Math.abs(dx) / v.span);
  return v.springY + v.rise * Math.sqrt(Math.max(0, 1 - ratio * ratio));
}

/**
 * The vault's arc as one curved slab (an `arc` shape), `radialOffset` out from the
 * vault's surface, `thickY` thick and `thickZ` long: the glazing (a single sheet when
 * thin glass), a rib's chord, an archivolt.
 */
function pushVaultArc(boxes: StationBox[], v: Vault, cz: number, thickZ: number, thickY: number, radialOffset: number, color: [number, number, number], material: StationBoxMaterial, lod?: "shell", lift = ARC_SPRING_LIFT): void {
  const rx = v.span + radialOffset, ry = v.rise + radialOffset;
  boxes.push({
    shape: "arc",
    sides: v.segments,
    // (springing a hair above the line, so its end faces do not lie in the
    // cornice's or the pier's plane beneath)
    arc: { rx, ry, a0: Math.PI - lift, a1: lift, thick: thickY },
    cx: v.midX, cy: v.springY, cz,
    sx: 2 * rx, sy: ry, sz: thickZ,
    color,
    material,
    lod,
  });
}

/** A lattice rib: an outer and an inner chord tied by a zigzag of diagonals. */
function pushLatticeRib(boxes: StationBox[], v: Vault, z: number): void {
  pushVaultArc(boxes, v, z, 0.5, 0.45, 0.22, STEEL_DARK, "steel");
  pushVaultArc(boxes, v, z, 0.35, 0.25, -0.55, STEEL_DARK, "steel");
  for (let i = 0; i < v.segments; i++) {
    const a = vaultPoint(v, vaultT(v, i), i % 2 === 0 ? 0.05 : -0.5);
    const b = vaultPoint(v, vaultT(v, i + 1), i % 2 === 0 ? -0.5 : 0.05);
    boxes.push({ shape: "bar", sides: 3, from: [a.x, a.y, z], to: [b.x, b.y, z], cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, cz: z, sx: 0.24, sy: 0.2, sz: Math.hypot(b.x - a.x, b.y - a.y), color: STEEL_DARK, material: "steel" });
  }
}

/** Glazing bars along the vault: one at every other joint, the full shed length. */
function pushVaultPurlins(boxes: StationBox[], v: Vault, zLen: number, size: number): void {
  for (let i = 2; i < v.segments - 1; i += 2) {
    const p = vaultPoint(v, vaultT(v, i), 0.12 + size / 2);
    boxes.push({ cx: p.x, cy: p.y, cz: 0, sx: size, sy: size, sz: zLen, color: STEEL_DARK, material: "steel" });
  }
}

/** The smoke and ventilation lantern along the crown: louvred sides under a gabled cap. */
function pushCrownLantern(boxes: StationBox[], v: Vault, zLen: number): void {
  const half = Math.min(1.6, v.span * 0.12);
  const lanternLen = zLen - 12;
  if (half < 0.8 || lanternLen < 6) return;
  const baseY = vaultHeightAt(v, half);
  const sideTop = baseY + 1.1;
  const pitch = (20 * Math.PI) / 180;
  const capHalf = half + 0.45;
  for (const side of [-1, 1]) {
    boxes.push({ cx: v.midX + side * half, cy: (baseY - 0.3 + sideTop) / 2, cz: 0, sx: 0.14, sy: sideTop - baseY + 0.3, sz: lanternLen, color: LOUVRE_COLOR, material: "steel" });
    boxes.push({
      cx: v.midX + (side * capHalf) / 2,
      cy: sideTop + (capHalf / 2) * Math.tan(pitch) + 0.08,
      cz: 0,
      sx: capHalf / Math.cos(pitch),
      sy: 0.16,
      sz: lanternLen + 0.6,
      rotZ: -side * pitch,
      color: STEEL_DARK,
      material: "steel",
      lod: "shell",
    });
  }
  for (const end of [-1, 1]) {
    boxes.push({ cx: v.midX, cy: (baseY - 0.3 + sideTop) / 2, cz: end * (lanternLen / 2 - 0.07), sx: half * 2, sy: sideTop - baseY + 0.3, sz: 0.14, color: LOUVRE_COLOR, material: "steel" });
    boxes.push({ profile: "gable", cx: v.midX, cy: sideTop + (capHalf * Math.tan(pitch)) / 2, cz: end * (lanternLen / 2 - 0.07), sx: half * 2, sy: half * Math.tan(pitch), sz: 0.14, color: LOUVRE_COLOR, material: "steel" });
  }
}

/** The rails whose centres lie between two x positions. */
function railsBetween(layout: StationLayout, left: number, right: number): StationRowSpan[] {
  return rowSpans(layout).filter((s) => s.type === "rail" && s.centerX > left && s.centerX < right);
}

/** Whether an x span overlaps the ballast bed of any track. */
function overTrackIn(layout: StationLayout): (cx: number, halfW: number) => boolean {
  const railBands = rowSpans(layout).filter((s) => s.type === "rail");
  return (cx, halfW) =>
    railBands.some((r) => Math.min(cx + halfW, r.centerX + BALLAST_WIDTH / 2) - Math.max(cx - halfW, r.centerX - BALLAST_WIDTH / 2) > 0.01);
}

// --- arched train shed ----------------------------------------------------
// One glass vault per track group on lattice ribs, springing from brick piers on the
// platforms either side of the group, with a ventilation lantern along its crown.
// Neighbouring vaults share their pier line and drain into a valley gutter there; a
// lattice girder above the gauge ties all of their mouths together at both ends and
// carries the station's name.
const ARCH_SPRING_HEIGHT = 4.8; // pier top above the deck
const ARCH_RISE_RATIO = 0.92; // crown height as a fraction of the half span
const ARCH_RIB_SPACING = 15;

function buildArchShed(length: number, layout: StationLayout): StationBox[] {
  const boxes: StationBox[] = [];
  const zLen = length - 3;
  const ribs = bayPositions(zLen + 7, ARCH_RIB_SPACING);
  // the stairwells sit between the ribs' piers, in the pier line's strip
  const wells = deckWells("arch_shed", length, layout, () => ribs);
  pushDeck(boxes, length, layout, false, { wells });
  pushUnderpasses(boxes, wells, false);
  const wellList = [...wells.values()].flat();
  const springY = PLATFORM_HEIGHT + ARCH_SPRING_HEIGHT;
  const clearY = PLATFORM_HEIGHT + ROOF_HEIGHT;
  const overTrack = overTrackIn(layout);
  // 1.7: the lattice's inner chord hangs about 0.7 below the arc
  const vaults = trackGroups(layout).map((g) => makeVault(g.outerLeftX, g.outerRightX, springY, ARCH_RISE_RATIO, g.rails, 1.7));
  const multi = vaults.length > 1;
  const girderBottom = clearY + 0.1;
  const girderTop = clearY + 1.6;
  const midRibs = ribs.slice(1).map((z, i) => (z + ribs[i]!) / 2);

  for (const v of vaults) {
    const { midX, span, rise } = v;
    pushVaultArc(boxes, v, 0, zLen, 0.28, 0, GLASS_COLOR, "glass", "shell");
    for (const z of ribs) pushLatticeRib(boxes, v, z);
    // (its inner face an odd half of the preview's coplanar step off the glazing)
    for (const z of midRibs) pushVaultArc(boxes, v, z, 0.3, 0.28, 0.14 + 4.5 * STEP, STEEL_DARK, "steel");
    pushVaultPurlins(boxes, v, zLen, 0.2);
    pushCrownLantern(boxes, v, zLen);

    // The end screens: a deep transom beam across the mouth just above the gauge
    // (with several vaults, the station-wide girder), and over it a glazed fanlight
    // filling the arch -- one sheet of glass behind a sunburst of glazing bars that
    // radiate from the clock, crossed by one concentric ring. Below the transom the
    // mouth stays open.
    const transomTop = girderTop;
    const halfAt = (y: number) => {
      const r = (y - v.springY) / rise;
      return r >= 1 ? 0 : span * Math.sqrt(Math.max(0, 1 - r * r));
    };
    const crown = vaultHeightAt(v, 0);
    const halfTop = halfAt(transomTop);
    const panelW = (span * 2) / v.segments;
    for (const sgn of [-1, 1]) {
      const zEnd = sgn * (zLen / 2 - 0.1);
      // the end arch, framing the screen
      pushVaultArc(boxes, v, zEnd + sgn * 0.12, 0.5, 0.6, 0.05, STEEL_DARK, "steel");
      if (halfTop < 1.2 || crown - transomTop < 0.8) continue;
      if (!multi) {
        boxes.push({ lod: "shell", cx: midX, cy: (girderBottom + transomTop) / 2, cz: zEnd + sgn * 0.15, sx: halfTop * 2, sy: transomTop - girderBottom, sz: 0.4, color: STEEL_DARK, material: "steel" });
        boxes.push({ cx: midX, cy: transomTop - 0.12, cz: zEnd + sgn * 0.15, sx: halfTop * 2 + 0.2, sy: 0.24, sz: 0.6, color: STEEL_DARK, material: "steel" });
        boxes.push({ cx: midX, cy: (girderBottom + transomTop) / 2, cz: zEnd + sgn * 0.48, sx: Math.min(halfTop * 2 - 1, 13), sy: transomTop - girderBottom - 0.45, sz: 0.25, color: SIGN_COLOR, material: "sign", label: true });
      }
      // the glass: edge-to-edge panes from the transom up to the arch, three to a
      // segment so their stepped tops stay hidden behind the end arch
      const paneW = panelW / 3;
      for (let i = 0; i < v.segments * 3; i++) {
        const dx = -span + (i + 0.5) * paneW;
        const top = Math.min(vaultHeightAt(v, dx - paneW / 2), vaultHeightAt(v, dx + paneW / 2)) - 0.05;
        if (top - transomTop < 0.3) continue;
        boxes.push({ cx: midX + dx, cy: (transomTop + top) / 2, cz: zEnd, sx: paneW, sy: top - transomTop, sz: 0.1, color: GLASS_COLOR, material: "glass" });
      }
      // the sunburst: glazing bars radiating from the middle of the transom to every
      // other joint of the arch, round a clock sitting on the transom when the
      // fanlight is tall enough, crossed by one concentric ring
      const fan = crown - transomTop;
      const clockH = Math.min(2.2, fan * 0.36);
      const hasClock = clockH >= 0.9;
      if (hasClock) pushClock(boxes, midX, transomTop + 0.15 + clockH / 2, zEnd + sgn * 0.35, clockH, sgn);
      const hubR = hasClock ? clockH + 0.35 : 0.4;
      const barZ = zEnd + sgn * 0.11;
      const ends: Array<{ x: number; y: number }> = [];
      for (let i = 2; i < v.segments - 1; i += 2) {
        const p = vaultPoint(v, vaultT(v, i));
        if (p.y > transomTop + 0.5 && Math.hypot(p.x - midX, p.y - transomTop) > hubR + 0.8) ends.push(p);
      }
      const along = (p: { x: number; y: number }, f: number) => {
        const len = Math.hypot(p.x - midX, p.y - transomTop);
        const r = hubR + (len - 0.25 - hubR) * f;
        return { x: midX + ((p.x - midX) / len) * r, y: transomTop + ((p.y - transomTop) / len) * r };
      };
      const bar = (a: { x: number; y: number }, b: { x: number; y: number }, w: number) => {
        boxes.push({ cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, cz: barZ, sx: Math.hypot(b.x - a.x, b.y - a.y), sy: w, sz: 0.14, rotZ: Math.atan2(b.y - a.y, b.x - a.x), color: STEEL_DARK, material: "steel" });
      };
      for (const p of ends) bar(along(p, 0), along(p, 1), 0.16);
      for (let i = 0; i + 1 < ends.length; i++) bar(along(ends[i]!, 0.5), along(ends[i + 1]!, 0.5), 0.18);
      // the hub's half ring round the clock
      if (ends.length > 1) for (let i = 0; i + 1 < ends.length; i++) bar(along(ends[i]!, 0), along(ends[i + 1]!, 0), 0.18);
    }

    // pendant lamps down the crown
    const lampH = 0.35;
    const lampBottom = Math.max(overTrack(midX, 0.9) ? clearY : springY + rise - 2.6, springY + rise - 2.6);
    const crownY = vaultHeightAt(v, 0) - 0.4;
    if (lampBottom + lampH + 0.3 <= crownY) {
      for (const z of bayPositions(length, 9)) {
        // a rod down from the crown to a domed shade, lit underneath
        boxes.push({ cx: midX, cy: (lampBottom + lampH + crownY) / 2, cz: z, sx: 0.15, sy: crownY - lampBottom - lampH, sz: 0.15, color: STEEL_DARK, material: "steel" });
        boxes.push({ shape: "dome", sides: 6, cx: midX, cy: lampBottom + lampH / 2, cz: z, sx: 1.8, sy: lampH + 0.2, sz: 1.8, color: STEEL_DARK, material: "steel" });
        boxes.push({ shape: "cylinder", sides: 6, cx: midX, cy: lampBottom - 0.06, cz: z, sx: 1.5, sy: 0.12, sz: 1.5, color: LIGHT_COLOR, material: "light" });
      }
    }
  }

  // pier lines: springing beam + brick piers, once per line; a line two vaults share
  // carries their valley gutter and the downpipes from it
  const lines = new Map<string, { x: number; shared: boolean }>();
  for (const v of vaults) {
    for (const x of [v.midX - v.span, v.midX + v.span]) {
      const key = x.toFixed(3);
      const line = lines.get(key);
      if (line) line.shared = true;
      else lines.set(key, { x, shared: false });
    }
  }
  for (const { x, shared } of lines.values()) {
    boxes.push({ lod: "shell", cx: x, cy: springY + 0.4, cz: 0, sx: shared ? 2.0 : 1.6, sy: 1.0, sz: zLen, color: STEEL_DARK, material: "steel" });
    // the low brick wall along the line of a side platform, broken where a stairwell
    // and the way into it cross it (an island's line keeps only its piers: its crowds
    // cross the strip between them)
    const onIsland = deckBands(layout, false).some((b) => b.edgeLeft && b.edgeRight && x > b.minX && x < b.maxX);
    const holes = wellList.filter((wl) => wl.x0 - 0.3 < x + 0.55 && wl.x1 + 0.3 > x - 0.55).map((wl) => [wl.z0 - 0.5, wl.z1 + WELL_ENTRY + 0.3] as [number, number]);
    for (const [z0, z1] of onIsland ? [] : splitRuns(-zLen / 2, zLen / 2, holes)) {
      boxes.push({ lod: "shell", cx: x, cy: PLATFORM_HEIGHT + 0.6, cz: (z0 + z1) / 2, sx: 1.1, sy: 1.2, sz: z1 - z0, color: BRICK_COLOR, material: "brick" });
    }
    for (const z of ribs) {
      // (a pier that would stand in a stairwell or its way in is left out: the
      // springing beam carries the rib over it)
      if (wellOnLine(wellList, x, 0.9, z, 1.05)) continue;
      boxes.push({ lod: "support", cx: x, cy: (PLATFORM_HEIGHT + springY) / 2, cz: z, sx: 1.5, sy: springY - PLATFORM_HEIGHT, sz: 1.8, color: BRICK_COLOR, material: "brick" });
      // a stone plinth at its foot and an impost under the rib
      boxes.push({ cx: x, cy: PLATFORM_HEIGHT + 0.35, cz: z, sx: 1.75, sy: 0.7, sz: 2.05, color: STONE_LIGHT, material: "brick" });
      boxes.push({ cx: x, cy: springY - 0.22, cz: z, sx: 1.8, sy: 0.32, sz: 2.1, color: STONE_LIGHT, material: "brick" });
    }
    if (shared) {
      boxes.push({ cx: x, cy: springY + 1.1, cz: 0, sx: 1.1, sy: 0.4, sz: zLen + 0.4, color: STEEL_DARK, material: "steel" });
      for (let i = 0; i < ribs.length; i += 2) {
        // on the pier's side toward the station's middle: never out in front of an end pier
        const pz = ribs[i]! + (ribs[i]! > 0 ? -1.07 : 1.07);
        if (wellOnLine(wellList, x, 0.3, pz, 0.15)) continue;
        boxes.push({ shape: "cylinder", sides: 6, cx: x, cy: (PLATFORM_HEIGHT + springY + 1.1) / 2, cz: pz, sx: 0.24, sy: springY + 1.1 - PLATFORM_HEIGHT, sz: 0.24, color: STEEL_DARK, material: "steel" });
      }
    }
  }

  // the end girders: a lattice beam above the gauge across every vault's mouth
  if (multi) {
    const xs = [...lines.values()].map((l) => l.x);
    const x0 = Math.min(...xs) - 0.6;
    const x1 = Math.max(...xs) + 0.6;
    const panels = Math.max(2, Math.round((x1 - x0) / 3));
    const step = (x1 - x0) / panels;
    for (const sgn of [-1, 1]) {
      const z = sgn * (zLen / 2 + 0.3);
      for (const y of [girderBottom + 0.18, girderTop - 0.18]) {
        boxes.push({ lod: "shell", cx: (x0 + x1) / 2, cy: y, cz: z, sx: x1 - x0, sy: 0.36, sz: 0.45, color: STEEL_DARK, material: "steel" });
      }
      for (let i = 0; i <= panels; i++) {
        boxes.push({ cx: x0 + i * step, cy: (girderBottom + girderTop) / 2, cz: z, sx: 0.24, sy: girderTop - girderBottom - 0.4, sz: 0.3, color: STEEL_DARK, material: "steel" });
        if (i < panels) {
          const h = girderTop - girderBottom - 0.72;
          boxes.push({ cx: x0 + (i + 0.5) * step, cy: (girderBottom + girderTop) / 2, cz: z, sx: Math.hypot(step, h), sy: 0.14, sz: 0.2, rotZ: (i % 2 === 0 ? 1 : -1) * Math.atan2(h, step), color: STEEL_DARK, material: "steel" });
        }
      }
      // a post from every pier line's springing beam up to the girder
      for (const x of xs) {
        boxes.push({ cx: x, cy: (springY + 0.9 + girderBottom) / 2, cz: z - sgn * 0.2, sx: 0.4, sy: girderBottom - springY - 0.9, sz: 0.4, color: STEEL_DARK, material: "steel" });
      }
      boxes.push({ cx: (x0 + x1) / 2, cy: (girderBottom + girderTop) / 2, cz: z + sgn * 0.4, sx: Math.min(24, (x1 - x0) * 0.35), sy: 1.25, sz: 0.3, color: SIGN_COLOR, material: "sign", label: true });
    }
  }
  return boxes;
}

// --- cantilever wings -----------------------------------------------------
// Masts stand on every deck band; wings sweep out over the pairs either side and
// stop short of the group centre, leaving a daylight slot over each pair.
const WING_MAST_HEIGHT = 13.2; // wing plane above the deck at the mast
const WING_MAX_TILT_DEG = 6;
const WING_SLOT_HALF = 2.6; // half width of the daylight slot over a pair

function buildCantileverWings(length: number, layout: StationLayout): StationBox[] {
  const boxes: StationBox[] = [];
  const zLen = length - 4;
  const headY = PLATFORM_HEIGHT + WING_MAST_HEIGHT;
  const clearY = PLATFORM_HEIGHT + ROOF_HEIGHT;
  // the masts stand on the level deck, their footings clear of the end ramps
  const bays = bayPositions(length - 2, 12);
  const bands = deckBands(layout, false);
  // the stairwells sit on the mast line, the masts stepping aside for them
  const wells = deckWells("cantilever_wings", length, layout, () => bays);
  pushDeck(boxes, length, layout, false, { ramp: true, wells });
  pushUnderpasses(boxes, wells);
  const mastsAt = new Map<string, number[]>();
  const level = levelHalf("cantilever_wings", length);
  const mastSplit = PLATFORM_HEIGHT + (headY - PLATFORM_HEIGHT) * 0.55;

  bands.forEach((band, bandIndex) => {
    const mastX = band.centerX;
    const halfW = (band.maxX - band.minX) / 2;
    const blocks = wellBlocks(wells.get(bandIndex));
    const masts = dodge(bays, 0.7, blocks, bays[0], bays[bays.length - 1]);
    mastsAt.set(mastX.toFixed(3), masts);
    const mastMids = masts.slice(1).map((z, i) => (z + masts[i]!) / 2);
    // tapering masts: a footing, a stout lower shaft, a collar, a slimmer upper one
    for (const z of masts) {
      boxes.push({ cx: mastX, cy: PLATFORM_HEIGHT + 0.25, cz: z, sx: 1.4, sy: 0.5, sz: 1.4, color: CONCRETE_LIGHT, material: "platform" });
      boxes.push({ lod: "support", shape: "cylinder", sides: 12, cx: mastX, cy: (PLATFORM_HEIGHT + mastSplit) / 2, cz: z, sx: 0.95, sy: mastSplit - PLATFORM_HEIGHT, sz: 0.95, color: STEEL_DARK, material: "steel" });
      boxes.push({ lod: "support", shape: "cylinder", sides: 12, cx: mastX, cy: (mastSplit + headY) / 2, cz: z, sx: 0.72, sy: headY - mastSplit, sz: 0.72, color: STEEL_DARK, material: "steel" });
      boxes.push({ shape: "cylinder", sides: 12, cx: mastX, cy: mastSplit, cz: z, sx: 1.1, sy: 0.3, sz: 1.1, color: STEEL_WHITE, material: "steel" });
    }
    boxes.push({ lod: "shell", cx: mastX, cy: headY - 0.5, cz: 0, sx: 1.2, sy: 0.9, sz: zLen, color: STEEL_DARK, material: "steel" });
    // a departure board and a clock on brackets on two masts, at eye level, read
    // along the platform
    if (halfW >= 3 && masts.length >= 3) {
      const boardZ = nearestOf(masts, length / 6);
      const clockZ = nearestOf(masts, -length / 6);
      for (const f of [-1, 1]) {
        boxes.push({ cx: mastX, cy: PLATFORM_HEIGHT + 4.35, cz: boardZ + f * 0.55, sx: 0.4, sy: 0.3, sz: 0.2, color: STEEL_WHITE, material: "steel" });
        boxes.push({ cx: mastX, cy: PLATFORM_HEIGHT + 3.75, cz: boardZ + f * 0.75, sx: 2.0, sy: 0.9, sz: 0.2, color: STEEL_DARK, material: "steel" });
        boxes.push({ cx: mastX, cy: PLATFORM_HEIGHT + 3.75, cz: boardZ + f * 0.87, sx: 1.75, sy: 0.65, sz: 0.04, color: LIGHT_COLOR, material: "light" });
      }
      if (clockZ !== boardZ) {
        for (const f of [-1, 1]) {
          boxes.push({ cx: mastX, cy: PLATFORM_HEIGHT + 4.35, cz: clockZ + f * 0.55, sx: 0.4, sy: 0.3, sz: 0.2, color: STEEL_WHITE, material: "steel" });
          pushClock(boxes, mastX, PLATFORM_HEIGHT + 3.75, clockZ + f * 0.85, 1.0, f);
        }
      }
    }
    // islands: a glass waiting shelter near each stairwell, benches with bins between
    // the masts, all on the mast line
    const island = band.row.type === "island" && halfW >= 5.5;
    const mids = mastMids.filter((z) => Math.abs(z) <= level - 3);
    const shelterZs = island ? pickSlots(underpassZs(length), mids, 2.95, blocks, masts, 0.7) : [];
    for (const z of shelterZs) pushShelter(boxes, layout, mastX, z);
    if (island) {
      for (const z of freeSlots(mids.filter((m) => !shelterZs.some((s) => Math.abs(s - m) < 5)), 2.75, blocks, masts, 0.7)) pushBenchWithBin(boxes, layout, mastX, z - 0.45, 1.3);
    }
    // the outer platforms: glass windbreaks along the back with a bench and a bin, in
    // the strip behind the masts
    const strip = stripOf("cantilever_wings", band);
    if (strip && strip.dir !== 0 && band.row.type === "platform" && band.maxX - band.minX >= 3) {
      const back = strip.dir > 0 ? band.minX : band.maxX;
      const outerX = back + strip.dir * 0.9;
      const seatX = back + strip.dir * 2.0;
      // inset by the ramps, so a shelter stands on the level deck
      for (const z of bayPositions(length - 2 * RAMP_LENGTH - 1, 24)) {
        if (!clearOf(z, 3.7, blocks)) continue;
        boxes.push({ cx: outerX, cy: PLATFORM_HEIGHT + 1.7, cz: z, sx: 0.2, sy: 3.4, sz: 7, color: GLASS_COLOR, material: "glass" });
        pushBench(boxes, layout, seatX, z, 1.1, 4.5, STEEL_DARK, "steel");
        boxes.push({ cx: seatX, cy: PLATFORM_HEIGHT + 0.45, cz: z + 3.0, sx: 0.5, sy: 0.9, sz: 0.5, color: STEEL_DARK, material: "steel" });
        boxes.push({ cx: outerX, cy: PLATFORM_HEIGHT + 3.4, cz: z, sx: 0.25, sy: 0.16, sz: 7.2, color: STEEL_DARK, material: "steel" });
        for (const end of [-1, 1]) {
          boxes.push({ cx: outerX, cy: PLATFORM_HEIGHT + 1.7, cz: z + end * 3.4, sx: 0.25, sy: 3.4, sz: 0.2, color: STEEL_DARK, material: "steel" });
        }
      }
    }
  });

  // one wing per (mast, group) pairing, sloping down towards the slot
  for (const group of trackGroups(layout)) {
    for (const sgn of [-1, 1]) {
      // sgn -1: the wing reaches in from the deck band on the group's left
      const mastX = sgn < 0 ? group.outerLeftX : group.outerRightX;
      const wingInner = group.centerX + sgn * WING_SLOT_HALF;
      const run = Math.abs(wingInner - mastX);
      if (run < 1.5) continue;
      // dir: +1 when the wing extends towards +X, so the deck falls along +X
      const dir = wingInner > mastX ? 1 : -1;
      // 0.8 = the fascia hanging under the wing tip, the lowest thing over a track
      const dropBudget = Math.max(0, WING_MAST_HEIGHT - (ROOF_HEIGHT + 0.15 + 0.8));
      const tilt = Math.min((WING_MAX_TILT_DEG * Math.PI) / 180, Math.atan(dropBudget / run));
      const wingY = (x: number) => headY + 0.5 - Math.abs(x - mastX) * Math.tan(tilt);
      const glassW = Math.min(3.4, run * 0.45);
      const solidInner = wingInner - dir * glassW;
      const solidMid = (mastX + solidInner) / 2;
      const glassMid = (solidInner + wingInner) / 2;
      boxes.push({
        cx: solidMid,
        cy: wingY(solidMid),
        cz: 0,
        sx: Math.abs(solidInner - mastX) / Math.cos(tilt),
        sy: 0.35,
        sz: zLen,
        rotZ: -dir * tilt,
        color: STEEL_WHITE,
        material: "steel",
        lod: "shell",
      });
      boxes.push({
        cx: glassMid,
        cy: wingY(glassMid),
        cz: 0,
        sx: glassW / Math.cos(tilt),
        sy: 0.2,
        sz: zLen,
        rotZ: -dir * tilt,
        color: GLASS_COLOR,
        material: "glass",
        lod: "shell",
      });
      // fascia at the wing tip, never below the clearance line
      const fasciaY = Math.max(wingY(wingInner) - 0.4, clearY + 0.45);
      boxes.push({ lod: "shell", cx: wingInner, cy: fasciaY, cz: 0, sx: 0.35, sy: 0.8, sz: zLen, color: STEEL_DARK, material: "steel" });
      // the underside of the solid wing at x
      const under = (x: number) => wingY(x) - 0.175 / Math.cos(tilt);
      // name board hung under the wing over the platform, at both ends: framed top
      // and bottom, on two rods from the wing
      const boardX = mastX + dir * 1.4;
      const masts = mastsAt.get(mastX.toFixed(3)) ?? bays;
      // midway between two masts, so no tie from the masts crosses the board
      const spans = masts.slice(1).map((z, i) => ({ mid: (z + masts[i]!) / 2, gap: z - masts[i]! }));
      for (const zs of [-1, 1]) {
        const target = zs * Math.max(2, zLen / 2 - 8);
        const side = spans.filter((s) => s.mid * zs > 0);
        const span = side.length ? side.reduce((best, s) => (Math.abs(s.mid - target) < Math.abs(best.mid - target) ? s : best)) : { mid: target, gap: length };
        const bz = span.mid;
        const boardLen = Math.min(10, length * 0.15, span.gap - 1.5);
        const top = under(boardX) - 1.5;
        boxes.push({ cx: boardX, cy: top - 0.9, cz: bz, sx: 0.35, sy: 1.8, sz: boardLen, color: SIGN_COLOR, material: "sign", label: true });
        for (const y of [top + 0.06, top - 1.86]) boxes.push({ cx: boardX, cy: y, cz: bz, sx: 0.42, sy: 0.12, sz: boardLen + 0.2, color: STEEL_DARK, material: "steel" });
        for (const e of [-1, 1]) {
          const rz = bz + e * (boardLen / 2 - 0.8);
          boxes.push({ cx: boardX, cy: (top + 0.12 + under(boardX)) / 2, cz: rz, sx: 0.1, sy: under(boardX) - top - 0.12, sz: 0.1, color: STEEL_DARK, material: "steel" });
        }
      }
      // Diagonal tie from the mast out under the wing. It hangs well below the wing
      // plane, so it stops short of the first ballast bed rather than reaching over
      // a track.
      const ballastEdges = group.rails
        .flatMap((r) => [r.centerX - BALLAST_WIDTH / 2, r.centerX + BALLAST_WIDTH / 2])
        .filter((x) => (dir > 0 ? x > mastX : x < mastX));
      const toBallast = ballastEdges.length > 0 ? Math.min(...ballastEdges.map((x) => Math.abs(x - mastX))) - 0.4 : run;
      const tieRun = Math.max(1.0, Math.min(6.4, run * 0.6, toBallast));
      // the light strip along the platform edge, fixed to the wing's underside
      const lightX = mastX + dir * Math.max(1.0, Math.min(run - 0.5, toBallast - 0.2));
      boxes.push({ cx: lightX, cy: under(lightX) - 0.08, cz: 0, sx: 0.5, sy: 0.14, sz: Math.max(4, zLen - 6), color: LIGHT_COLOR, material: "light" });
      // a tapering arm under the wing on every mast: a web that thins toward the tip over
      // a flange along its foot, as deep at the mast as the gauge at the tip allows
      const armEnd = run - 0.3, tipDepth = 0.3;
      const rootDepth = Math.min(1.7, tipDepth + Math.max(0, under(mastX + dir * armEnd) - tipDepth - clearY - 0.1) + armEnd * 0.1);
      const foot = (d: number) => under(mastX + dir * d) - (rootDepth + ((tipDepth - rootDepth) * d) / armEnd);
      for (const z of masts) {
        for (let i = 0; i < 3; i++) {
          const a = (armEnd * i) / 3, b = (armEnd * (i + 1)) / 3;
          const y0 = Math.max(foot(a), foot(b)), y1 = Math.max(under(mastX + dir * a), under(mastX + dir * b)) + 0.1;
          boxes.push({ cx: mastX + (dir * (a + b)) / 2, cy: (y0 + y1) / 2, cz: z, sx: b - a, sy: y1 - y0, sz: 0.14, color: STEEL_WHITE, material: "steel" });
        }
        const p: V3 = [mastX, foot(0) + 0.1, z], q: V3 = [mastX + dir * armEnd, foot(armEnd) + 0.1, z];
        boxes.push({ shape: "bar", from: p, to: q, cx: (p[0] + q[0]) / 2, cy: (p[1] + q[1]) / 2, cz: z, sx: 0.36, sy: 0.24, sz: armEnd, color: STEEL_DARK, material: "steel" });
        boxes.push({
          cx: mastX + dir * (tieRun / 2),
          cy: headY - 2.1,
          cz: z,
          sx: tieRun / Math.cos(0.5),
          sy: 0.35,
          sz: 0.35,
          rotZ: -dir * 0.5,
          color: STEEL_DARK,
          material: "steel",
        });
      }
    }
  }

  return boxes;
}

// --- overhead concourse ---------------------------------------------------
// Low canopies over every deck band plus a glazed footbridge across the whole
// station, landing in a stair tower on every platform it crosses.
const CONCOURSE_CANOPY_HEIGHT = 7.4;
// Deck centre above the platform. Its underside has to clear ROOF_HEIGHT and,
// on an electric station, the top of the mast standing between each track pair
// (Catenary): at the old 11.25 the mast tip pierced the footbridge by a tenth
// of a stud, since the bridge crosses over the tracks and the mast is the only
// thing a paired station puts up there.
const CONCOURSE_DECK_HEIGHT = 11.6;
const STAIR_SOFFIT: [number, number, number] = [120, 124, 130];
const STAIR_RED: [number, number, number] = [176, 58, 46];
/** Half a stair tower's length along the platform. */
const TOWER_HALF = 4.6;

function buildConcourse(length: number, layout: StationLayout): StationBox[] {
  const boxes: StationBox[] = [];
  pushDeck(boxes, length, layout, false, { ramp: true });
  const zLen = length - 4;
  const half = layoutWidth(layout) / 2;
  const canopyY = PLATFORM_HEIGHT + CONCOURSE_CANOPY_HEIGHT;
  const bands = deckBands(layout, false);
  const level = levelHalf("concourse", length);
  // every band's stair tower stands in its strip, about the bridge; nothing else may
  const towerBlock: Array<[number, number]> = [[-(TOWER_HALF + WELL_ENTRY), TOWER_HALF + WELL_ENTRY]];
  const bays = bayPositions(length, 12);
  // the canopies stop short of the towers
  const gap = TOWER_HALF + 0.6;

  // the canopy's underside, the spine beam under it and the cross beams under that
  const soffit = canopyY - 0.2;
  const spineBottom = soffit - 0.45;
  for (const band of bands) {
    const w = band.maxX - band.minX;
    if (w < 1.6) continue;
    const cx = band.centerX;
    const strip = stripOf("concourse", band);
    const colX = strip ? strip.line : cx;
    const columnZs = dodge(bays, 0.5, towerBlock, bays[0], bays[bays.length - 1]);
    for (const end of [-1, 1]) {
      const canopyZ = end * (zLen / 2 + gap) / 2;
      const canopyLength = zLen / 2 - gap;
      // the canopy: two solid strips either side of a glazed rooflight
      const glassW = w > 5 ? Math.min(2.4, w * 0.3) : 0;
      if (glassW > 0) {
        for (const sgn of [-1, 1]) {
          const x0 = cx + sgn * (glassW / 2 - 0.05);
          const x1 = cx + sgn * (w / 2);
          boxes.push({ lod: "shell", cx: (x0 + x1) / 2, cy: canopyY, cz: canopyZ, sx: Math.abs(x1 - x0), sy: 0.4, sz: canopyLength, color: STEEL_WHITE, material: "steel" });
        }
        boxes.push({ lod: "shell", cx, cy: canopyY + 0.05, cz: canopyZ, sx: glassW, sy: 0.24, sz: canopyLength - 0.1, color: GLASS_COLOR, material: "glass" });
      } else {
        boxes.push({ lod: "shell", cx, cy: canopyY, cz: canopyZ, sx: w, sy: 0.4, sz: canopyLength, color: STEEL_WHITE, material: "steel" });
      }
      // the spine beam down the middle
      boxes.push({ cx, cy: (soffit + spineBottom) / 2, cz: canopyZ, sx: 0.5, sy: soffit - spineBottom + 0.02, sz: canopyLength - 0.4, color: STEEL_DARK, material: "steel" });
      for (const sgn of [-1, 1]) {
        const edgeX = sgn < 0 ? band.minX : band.maxX;
        boxes.push({ lod: "shell", cx: edgeX - sgn * 0.2, cy: canopyY - 0.55, cz: canopyZ, sx: 0.3, sy: 0.8, sz: canopyLength - 2 * FLUSH, color: STEEL_DARK, material: "steel" });
        // the light strip, fixed to the underside
        boxes.push({ cx: edgeX - sgn * 1.2, cy: soffit - 0.07, cz: canopyZ, sx: 0.45, sy: 0.14, sz: Math.max(2, canopyLength - 2), color: LIGHT_COLOR, material: "light" });
      }
      // the name board at the canopy's far end, framed, on two rods from the spine
      const boardW = Math.min(w - 2.4, 8);
      if (boardW > 2) {
        const bz = end * (zLen / 2 - 0.6);
        const top = spineBottom - 0.35;
        boxes.push({ cx, cy: top - 0.65, cz: bz, sx: boardW, sy: 1.3, sz: 0.3, color: SIGN_COLOR, material: "sign", label: true });
        for (const y of [top + 0.06, top - 1.36]) boxes.push({ cx, cy: y, cz: bz, sx: boardW + 0.2, sy: 0.12, sz: 0.38, color: STEEL_DARK, material: "steel" });
        pushHangers(boxes, cx, bz, soffit + 0.02, soffit + 0.02 - (top + 0.1), boardW / 2 - 0.5);
      }
    }
    // the columns in the strip, with a cross beam under the canopy on each
    for (const z of columnZs) {
      boxes.push({ cx: colX, cy: PLATFORM_HEIGHT + 0.25, cz: z, sx: 1.0, sy: 0.5, sz: 1.0, color: CONCRETE_LIGHT, material: "platform" });
      boxes.push({ lod: "support", shape: "cylinder", sides: 10, cx: colX, cy: (PLATFORM_HEIGHT + spineBottom) / 2, cz: z, sx: 0.6, sy: spineBottom - PLATFORM_HEIGHT, sz: 0.6, color: STEEL_DARK, material: "steel" });
      boxes.push({ shape: "cylinder", sides: 10, cx: colX, cy: spineBottom - 0.5, cz: z, sx: 0.78, sy: 0.24, sz: 0.78, color: STEEL_WHITE, material: "steel" });
      // the cross beam on the column's head, and a brace either side
      boxes.push({ cx, cy: spineBottom - 0.14, cz: z, sx: w - 0.7, sy: 0.3, sz: 0.3, color: STEEL_DARK, material: "steel" });
      if (w > 4) {
        for (const sgn of [-1, 1]) {
          const a = { x: colX + sgn * 0.3, y: spineBottom - 1.7 };
          const b = { x: colX + sgn * 1.6, y: spineBottom - 0.3 };
          boxes.push({ cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, cz: z, sx: Math.hypot(b.x - a.x, b.y - a.y), sy: 0.18, sz: 0.18, rotZ: Math.atan2(b.y - a.y, b.x - a.x), color: STEEL_DARK, material: "steel" });
        }
      }
    }
    // a departure board and a clock hung from cross beams, toward the stairs
    if (w >= 6 && columnZs.length >= 2) {
      const beamBottom = spineBottom - 0.27;
      const boardZ = nearestOf(columnZs, length / 5);
      const clockZ = nearestOf(columnZs, -length / 5);
      pushHangers(boxes, cx, boardZ, beamBottom, 0.4, 0.9);
      pushDepartureBoard(boxes, cx, beamBottom - 0.4 - 0.45, boardZ);
      if (clockZ !== boardZ) {
        pushHangers(boxes, cx, clockZ, beamBottom, 0.4, 0.9);
        pushTwoFacedClock(boxes, cx, beamBottom - 0.4 - 0.55, clockZ, 1.1);
      }
    }
    // in the strip: a waiting shelter under each canopy of an island; benches with bins
    // between the columns, on the level deck and clear of the stair tower
    if (!strip) continue;
    const mids = columnZs.slice(1).map((z, i) => (z + columnZs[i]!) / 2).filter((z) => Math.abs(z) <= level - 3.5);
    const island = band.row.type === "island" && w >= 11;
    const shelterZs = island ? pickSlots([-length / 4, length / 4], mids, 2.95, towerBlock, columnZs, 0.5) : [];
    for (const z of shelterZs) pushShelter(boxes, layout, colX, z);
    if (w > 6) {
      for (const z of freeSlots(mids.filter((m) => !shelterZs.some((s) => Math.abs(s - m) < 5)), 2.75, towerBlock, columnZs, 0.5)) pushBenchWithBin(boxes, layout, colX, z - 0.45, 1.3);
    }
  }

  // the bridge, from the outermost tower to the other
  const deckY = PLATFORM_HEIGHT + CONCOURSE_DECK_HEIGHT;
  const towers = bands.map((band) => ({ band, strip: stripOf("concourse", band) })).filter((t) => t.strip && t.band.maxX - t.band.minX >= 3);
  const reach = Math.max(0, ...towers.map((t) => Math.abs(t.strip!.dir === 0 ? t.strip!.line : (t.strip!.x0 + t.strip!.x1) / 2) + 2.2));
  const bridgeHalf = Math.max(reach, half);
  const bridgeZ = 6;
  boxes.push({ lod: "shell", cx: 0, cy: deckY, cz: 0, sx: bridgeHalf * 2, sy: 0.7, sz: bridgeZ, color: CONCRETE_LIGHT, material: "platform" });
  for (const sgn of [-1, 1]) {
    const railZ = sgn * (bridgeZ / 2 - 0.15);
    boxes.push({ lod: "shell", cx: 0, cy: deckY + 2.1, cz: railZ, sx: bridgeHalf * 2, sy: 3.4, sz: 0.25, color: GLASS_COLOR, material: "glass" });
    boxes.push({ lod: "shell", cx: 0, cy: deckY + 0.5, cz: railZ, sx: bridgeHalf * 2 + 2 * FLUSH, sy: 0.5, sz: 0.5, color: STEEL_DARK, material: "steel" });
    boxes.push({ lod: "shell", cx: 0, cy: deckY + 3.85, cz: railZ, sx: bridgeHalf * 2 + 2 * FLUSH, sy: 0.45, sz: 0.6, color: STEEL_DARK, material: "steel" });
    const mullions = Math.max(3, Math.round(bridgeHalf / 3.6));
    for (let i = -mullions; i <= mullions; i++) {
      boxes.push({ cx: (i * bridgeHalf) / (mullions + 0.5), cy: deckY + 2.1, cz: railZ, sx: 0.3, sy: 3.4, sz: 0.4, color: STEEL_DARK, material: "steel" });
    }
  }
  boxes.push({ lod: "shell", cx: 0, cy: deckY + 4.3, cz: 0, sx: bridgeHalf * 2 + 1.2, sy: 0.35, sz: bridgeZ + 1.6, color: STEEL_WHITE, material: "steel" });
  // a name board on BOTH bridge flanks, so it reads whichever way you walk the platform
  for (const sgn of [-1, 1]) {
    const boardW = Math.min(15, half);
    boxes.push({ cx: 0, cy: deckY + 2.4, cz: sgn * (bridgeZ / 2 + 0.35), sx: boardW, sy: 2, sz: 0.3, color: SIGN_COLOR, material: "sign", label: true });
    // a clock either side of the board, on the mullions' line
    for (const side of [-1, 1]) {
      const x = side * (boardW / 2 + 1.8);
      if (Math.abs(x) + 1.2 < bridgeHalf) pushClock(boxes, x, deckY + 2.4, sgn * (bridgeZ / 2 + 0.3), 2.0, sgn);
    }
  }

  // A stair tower on EVERY deck band, not just the outer two: an island between two
  // pairs is only reachable from the bridge, so without its own stairs a 4+ track
  // station would have platforms nobody can get to. It stands in the band's strip,
  // narrow across and long along the platform, its flights running along it, and a
  // passenger walks in at either end.
  for (const { band, strip } of towers) {
    const tx = strip!.dir === 0 ? strip!.line : (strip!.x0 + strip!.x1) / 2;
    const tw = Math.max(2.2, Math.min(3.0, strip!.x1 - strip!.x0 - 0.6));
    const T = TOWER_HALF;
    const towerH = deckY + 0.6 - PLATFORM_HEIGHT;
    const towerMid = PLATFORM_HEIGHT + towerH / 2;
    boxes.push({ lod: "shell", cx: tx, cy: towerMid, cz: 0, sx: tw, sy: towerH, sz: 2 * T, color: GLASS_COLOR, material: "glass" });
    for (const dx of [-1, 1]) {
      for (const dz of [-1, 1]) {
        boxes.push({ cx: tx + (dx * tw) / 2, cy: towerMid + FLUSH, cz: dz * T, sx: 0.55, sy: towerH + 2 * FLUSH, sz: 0.55, color: STEEL_DARK, material: "steel" });
      }
    }
    // slim transoms round the glass (never a slab across the stair)
    for (const f of [0.34, 0.67]) {
      const y = PLATFORM_HEIGHT + towerH * f;
      for (const s of [-1, 1]) {
        boxes.push({ cx: tx + (s * tw) / 2, cy: y, cz: 0, sx: 0.22, sy: 0.18, sz: 2 * T - 0.5, color: STEEL_DARK, material: "steel" });
        boxes.push({ cx: tx, cy: y, cz: s * T, sx: tw - 0.5, sy: 0.18, sz: 0.22, color: STEEL_DARK, material: "steel" });
      }
    }
    boxes.push({ lod: "shell", cx: tx, cy: PLATFORM_HEIGHT + towerH + 0.35, cz: 0, sx: tw + 0.8, sy: 0.5, sz: 2 * T + 0.8, color: STEEL_WHITE, material: "steel" });
    for (const s of [-1, 1]) recordPortal(boxes, { row: band.row.index, kind: "tower", x: tx, z: s * (T + 0.8), via: [], to: [tx, PLATFORM_HEIGHT, s * (T - 1.2)] });
    // four flights along the tower, side by side in pairs, landings at both ends
    const run = 2 * T - 2.6;
    const flightW = tw / 2 - 0.2;
    const flightRise = (deckY + 0.35 - PLATFORM_HEIGHT) / 4;
    for (let flight = 0; flight < 4; flight++) {
      const dir = flight % 2 === 0 ? 1 : -1;
      const fx = tx + dir * (tw / 4);
      const bottom = PLATFORM_HEIGHT + flight * flightRise;
      const slope = Math.atan2(flightRise, run);
      boxes.push({ cx: fx, cy: bottom + flightRise / 2, cz: 0, sx: flightW - 0.12, sy: 0.22, sz: Math.hypot(run, flightRise), rotX: -dir * slope, color: STAIR_SOFFIT, material: "platform" });
      for (let step = 0; step < 6; step++) {
        const ty = bottom + flightRise * ((step + 1) / 6), tz = dir * (run * ((step + 0.5) / 6 - 0.5));
        boxes.push({ cx: fx, cy: ty, cz: tz, sx: flightW, sy: 0.12, sz: run / 6, color: CONCRETE_LIGHT, material: "platform" });
        // a yellow nosing on every tread, so the stair reads through the glass
        boxes.push({ cx: fx, cy: ty + 0.03, cz: tz - dir * (run / 12 - 0.05), sx: flightW - 0.1, sy: 0.15, sz: 0.14, color: SAFETY_COLOR, material: "safety" });
      }
      // a handrail on the flight's outer side, and a red stringer on the tower's outside,
      // so the stair's climb reads on the glass from across the station
      for (const [sx0, lift, w, d, color] of [[tx + dir * (tw / 2 + 0.09), 0.1, 0.12, 0.5, STAIR_RED], [fx + dir * (flightW / 2 - 0.06), 1.15, 0.09, 0.09, STEEL_WHITE]] as const) {
        const a: V3 = [sx0, bottom + lift, (-dir * run) / 2], b: V3 = [sx0, bottom + flightRise * 0.9 + lift, dir * run * 0.4];
        boxes.push({ shape: "bar", from: a, to: b, cx: sx0, cy: (a[1] + b[1]) / 2, cz: 0, sx: w, sy: d, sz: Math.hypot(run, flightRise), color: [...color], material: "steel" });
      }
      if (flight < 3) boxes.push({ cx: tx, cy: bottom + flightRise, cz: dir * (run / 2 + 0.55), sx: tw - 0.5, sy: 0.22, sz: 1.0, color: CONCRETE_LIGHT, material: "platform" });
    }
  }
  return boxes;
}

// --- village depot --------------------------------------------------------
// A country station on the layout's "building" row, laid out along the platform as
// far as the station's length allows, in this order of need: the stationmaster's
// two-storey house, its single-storey waiting room wing under a tiled awning, a
// timber goods shed with its loading door to the track, and a small brick privy.
const DEPOT_GROUND = 4.2; // ground storey, plinth to string course
const DEPOT_UPPER = 3.4;
const DEPOT_PITCH_DEG = 32;
const DEPOT_GAP = 1.5;
const STUCCO: [number, number, number] = [224, 202, 158];
const SHED_ROOF: [number, number, number] = [84, 82, 80];

interface DepotPiece { kind: "shed" | "house" | "wing" | "privy"; length: number; z: number }

/** The depot's buildings along Z, by priority, centred within `usable` studs. */
function depotPieces(usable: number): DepotPiece[] {
  const want: Array<{ kind: DepotPiece["kind"]; length: number }> = [
    { kind: "house", length: Math.max(10, Math.min(20, usable * 0.3)) },
    { kind: "wing", length: Math.max(6, Math.min(14, usable * 0.2)) },
    { kind: "shed", length: Math.max(7, Math.min(20, usable * 0.24)) },
    { kind: "privy", length: 3.2 },
  ];
  const chosen: Array<{ kind: DepotPiece["kind"]; length: number }> = [];
  let used = 0;
  for (const w of want) {
    const need = w.length + (chosen.length ? DEPOT_GAP : 0);
    if (used + need <= usable) {
      chosen.push(w);
      used += need;
    } else if (w.kind === "house") {
      chosen.push({ kind: "house", length: Math.max(6, usable) });
      used += Math.max(6, usable);
    }
  }
  // along the platform: shed, house, wing, privy
  const order: DepotPiece["kind"][] = ["shed", "house", "wing", "privy"];
  const pieces = order.flatMap((k) => chosen.filter((c) => c.kind === k));
  // the wing and the house touch: the gap goes elsewhere
  let total = 0;
  pieces.forEach((p, i) => { total += p.length + (i > 0 && !(p.kind === "wing" && pieces[i - 1]!.kind === "house") ? DEPOT_GAP : 0); });
  let z = -total / 2;
  return pieces.map((p, i) => {
    if (i > 0 && !(p.kind === "wing" && pieces[i - 1]!.kind === "house")) z += DEPOT_GAP;
    const piece = { kind: p.kind, length: p.length, z: z + p.length / 2 };
    z += p.length;
    return piece;
  });
}

/**
 * A framed window or door on a long wall at x = `face`, `dir` pointing out of it.
 * The pane is dark steel, not glass: the game draws glass see-through, and a glass
 * pane on the solid frame and wall would show them through it. It stands well proud of
 * the frame: the preview grows every material by its own few hundredths,
 * and a pane nearly flush with its frame is buried in it.
 */
function pushWallOpening(boxes: StationBox[], face: number, dir: number, y0: number, h: number, z: number, w: number, door: boolean): void {
  boxes.push({ cx: face + dir * 0.06, cy: y0 + h / 2, cz: z, sx: 0.16, sy: h + 0.24, sz: w + 0.24, color: WOOD_CREAM, material: "wood" });
  boxes.push({ cx: face + dir * 0.12, cy: y0 + h / 2, cz: z, sx: 0.16, sy: h - 0.12, sz: w - 0.16, color: door ? WOOD_COLOR : STEEL_DARK, material: door ? "wood" : "steel" });
  if (!door) {
    boxes.push({ cx: face + dir * 0.2, cy: y0 + h / 2, cz: z, sx: 0.06, sy: h - 0.12, sz: 0.1, color: WOOD_CREAM, material: "wood" });
    boxes.push({ cx: face + dir * 0.2, cy: y0 - 0.1, cz: z, sx: 0.34, sy: 0.14, sz: w + 0.4, color: WOOD_CREAM, material: "wood" });
  }
}

/** A gabled roof along Z over a block `w` wide: two tiled slabs and the two gable ends. */
function pushGableRoof(boxes: StationBox[], cx: number, cz: number, w: number, len: number, eaveY: number, pitchDeg: number, color: [number, number, number], material: StationBoxMaterial, gableColor: [number, number, number]): number {
  const pitch = (pitchDeg * Math.PI) / 180;
  const overhang = 0.7;
  const slope = (w / 2 + overhang) / Math.cos(pitch);
  for (const sgn of [-1, 1]) {
    boxes.push({
      cx: cx + sgn * ((w / 2 + overhang) / 2 - overhang),
      cy: eaveY + 0.15 + (w / 4 - overhang / 2) * Math.tan(pitch),
      cz,
      sx: slope,
      sy: 0.4,
      sz: len + 1.0,
      rotZ: -sgn * pitch,
      color,
      material,
      lod: "shell",
    });
  }
  const rise = (w / 2) * Math.tan(pitch);
  for (const end of [-1, 1]) {
    boxes.push({ lod: "shell", profile: "gable", cx, cy: eaveY + rise / 2, cz: cz + end * (len / 2 - 0.1), sx: w, sy: rise, sz: 0.2, color: gableColor, material: "brick" });
  }
  boxes.push({ cx, cy: eaveY + rise + 0.32, cz, sx: 0.5, sy: 0.3, sz: len + 1.1, color, material });
  return rise;
}

/** The depot's buildings' depth across a house strip `bandW` wide. */
function depotBuildingWidth(bandW: number): number {
  return Math.max(3.5, Math.min(7, bandW * 0.6));
}

// The barrow crossing: timber planks over every track opposite the house door, laid
// either side of each rail and between them (the flangeways left open), flush with
// the rail heads; the paved strips between the tracks are cut down to them, and a
// short ramp cut into each platform edge leads down to them.
const CROSSING_HALF = 1.6;
const CROSSING_RAMP = 1.3;
/** The planks' top: the rail heads (the game's running surface, 1.528 studs above the station's terrain level). */
const CROSSING_Y = 1.52;
const PLANK_COLOR: [number, number, number] = [124, 96, 66];
/** Half the distance between a track's two rail centres (the railType set's gauge). */
const RAIL_HALF_GAUGE = 1.13;

function pushBarrowCrossing(boxes: StationBox[], layout: StationLayout, cz: number, far: DeckBand, house: DeckBand, deckBandCount: number): void {
  const len = 2 * CROSSING_HALF;
  const plankY0 = 1.3;
  for (const r of rowSpans(layout)) {
    if (r.type !== "rail" || r.centerX < far.maxX || r.centerX > house.minX) continue;
    const c = r.centerX, g = RAIL_HALF_GAUGE;
    for (const [a, b] of [[c - BALLAST_WIDTH / 2 + 0.02, c - g - 0.12], [c - g + 0.14, c + g - 0.14], [c + g + 0.12, c + BALLAST_WIDTH / 2 - 0.02]] as const) {
      boxes.push({ cx: (a + b) / 2, cy: (plankY0 + CROSSING_Y) / 2, cz, sx: b - a, sy: CROSSING_Y - plankY0, sz: len, color: PLANK_COLOR, material: "wood" });
    }
  }
  // the cut through the paved strips between the tracks, filled with timber to the planks
  deckBands(layout, true).slice(deckBandCount).forEach((band) => {
    boxes.push({ cx: band.centerX, cy: CROSSING_Y / 2, cz, sx: band.maxX - band.minX - 2 * DECK_INSET, sy: CROSSING_Y, sz: len - 2 * DECK_INSET, color: PLANK_COLOR, material: "wood" });
  });
  // a ramp cut into each platform edge, from the deck down to the planks
  const drop = PLATFORM_HEIGHT - CROSSING_Y;
  const ang = Math.atan2(drop, CROSSING_RAMP);
  const t = 0.2;
  for (const [band, side] of [[far, 1], [house, -1]] as const) {
    const edge = side > 0 ? band.maxX : band.minX;
    const mx = edge - (side * CROSSING_RAMP) / 2;
    const rz = -side * ang;
    boxes.push({ cx: mx, cy: (CROSSING_Y - 0.1) / 2, cz, sx: CROSSING_RAMP - 2 * DECK_INSET, sy: CROSSING_Y - 0.1, sz: len - 2 * DECK_INSET, color: PLATFORM_COLOR, material: "platform" });
    boxes.push({ cx: mx + (Math.sin(rz) * t) / 2, cy: (PLATFORM_HEIGHT + CROSSING_Y) / 2 - (Math.cos(rz) * t) / 2, cz, sx: Math.hypot(CROSSING_RAMP, drop) - 0.04, sy: t, sz: len - 2 * DECK_INSET, rotZ: rz, color: PLATFORM_COLOR, material: "platform" });
  }
}

const FLOWERS: [number, number, number][] = [[196, 58, 62], [232, 186, 60], [214, 120, 160]];
const LEAF: [number, number, number] = [78, 118, 62];
const SOIL: [number, number, number] = [92, 70, 52];
const TANK_WOOD: [number, number, number] = [112, 78, 50];

/** The depot's lamp: a round post, a lantern globe under a domed cap. */
function pushDepotLamp(boxes: StationBox[], x: number, z: number): void {
  boxes.push({ shape: "cylinder", sides: 8, cx: x, cy: PLATFORM_HEIGHT + 2.6, cz: z, sx: 0.4, sy: 5.2, sz: 0.4, color: WOOD_COLOR, material: "wood" });
  boxes.push({ shape: "sphere", sides: 10, cx: x, cy: PLATFORM_HEIGHT + 5.25, cz: z, sx: 0.95, sy: 0.95, sz: 0.95, color: LIGHT_COLOR, material: "light" });
  boxes.push({ shape: "dome", sides: 8, cx: x, cy: PLATFORM_HEIGHT + 5.82, cz: z, sx: 1.0, sy: 0.3, sz: 1.0, color: STEEL_DARK, material: "steel" });
}

/** A water tower for the engines: a brick base, a hooped timber tank under a cap, its spout toward the track. */
function pushWaterTower(boxes: StationBox[], x: number, z: number): void {
  const y0 = PLATFORM_HEIGHT, neck = y0 + 5.2, top = neck + 2.8;
  boxes.push({ cx: x, cy: y0 + 0.35, cz: z, sx: 3.1, sy: 0.7, sz: 3.1, color: STONE_LIGHT, material: "brick" });
  boxes.push({ lod: "shell", cx: x, cy: (y0 + neck) / 2, cz: z, sx: 2.8, sy: neck - y0, sz: 2.8, color: BRICK_COLOR, material: "brick" });
  boxes.push({ cx: x - 1.45, cy: y0 + 1.1, cz: z, sx: 0.14, sy: 2.2, sz: 1.0, color: WOOD_COLOR, material: "wood" });
  for (const s of [-1, 1]) boxes.push({ cx: x, cy: y0 + 3.6, cz: z + s * 1.44, sx: 0.9, sy: 1.2, sz: 0.14, color: STEEL_DARK, material: "steel" });
  boxes.push({ cx: x, cy: neck + 0.1, cz: z, sx: 3.6, sy: 0.24, sz: 3.6, color: WOOD_COLOR, material: "wood" });
  boxes.push({ lod: "shell", shape: "cylinder", sides: 14, cx: x, cy: (neck + 0.2 + top) / 2, cz: z, sx: 3.9, sy: top - neck - 0.2, sz: 3.9, color: TANK_WOOD, material: "wood" });
  for (const f of [0.22, 0.52, 0.82]) boxes.push({ shape: "cylinder", sides: 14, cx: x, cy: neck + 0.2 + (top - neck - 0.2) * f, cz: z, sx: 4.02, sy: 0.12, sz: 4.02, color: STEEL_DARK, material: "steel" });
  boxes.push({ lod: "shell", shape: "dome", sides: 14, cx: x, cy: top + 0.55, cz: z, sx: 4.3, sy: 1.1, sz: 4.3, color: SHED_ROOF, material: "roof" });
  // the spout: out from the tank's foot and down, over the platform's back half
  const a: V3 = [x - 1.7, neck + 0.55, z], b: V3 = [x - 3.0, neck - 0.3, z];
  boxes.push({ shape: "bar", sides: 6, from: a, to: b, cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, cz: z, sx: 0.36, sy: 0.36, sz: Math.hypot(a[0] - b[0], a[1] - b[1]), color: STEEL_DARK, material: "steel" });
  boxes.push({ shape: "cylinder", sides: 6, cx: b[0], cy: b[1] - 0.45, cz: z, sx: 0.4, sy: 1.0, sz: 0.4, color: STEEL_DARK, material: "steel" });
}

/** A stone-edged flower bed, 3.6 studs along the platform. */
function pushFlowerBed(boxes: StationBox[], x: number, z: number): void {
  boxes.push({ cx: x, cy: PLATFORM_HEIGHT + 0.2, cz: z, sx: 1.5, sy: 0.4, sz: 3.6, color: STONE_LIGHT, material: "brick" });
  boxes.push({ cx: x, cy: PLATFORM_HEIGHT + 0.24, cz: z, sx: 1.2, sy: 0.4, sz: 3.3, color: SOIL, material: "wood" });
  for (let i = 0; i < 5; i++) {
    const fz = z + (i - 2) * 0.62, fx = x + (i % 2 ? 0.24 : -0.24);
    boxes.push({ shape: "dome", sides: 6, cx: fx, cy: PLATFORM_HEIGHT + 0.62, cz: fz, sx: 0.72, sy: 0.44, sz: 0.72, color: LEAF, material: "wood" });
    boxes.push({ shape: "sphere", sides: 6, cx: fx, cy: PLATFORM_HEIGHT + 0.88, cz: fz, sx: 0.4, sy: 0.34, sz: 0.4, color: FLOWERS[i % FLOWERS.length]!, material: "wood" });
  }
}

/** A luggage barrow with a trunk and suitcases on it, its handle toward -Z. */
function pushLuggageCart(boxes: StationBox[], x: number, z: number): void {
  const y = PLATFORM_HEIGHT;
  boxes.push({ cx: x, cy: y + 0.62, cz: z, sx: 1.3, sy: 0.14, sz: 2.4, color: WOOD_COLOR, material: "wood" });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    boxes.push({ shape: "cylinder", sides: 10, cx: x + sx * 0.55, cy: y + 0.28, cz: z + sz * 0.75, sx: 0.56, sy: 0.12, sz: 0.56, rotZ: Math.PI / 2, color: STEEL_DARK, material: "steel" });
  }
  for (const sz of [-1, 1]) boxes.push({ cx: x, cy: y + 0.42, cz: z + sz * 0.75, sx: 1.0, sy: 0.3, sz: 0.12, color: STEEL_DARK, material: "steel" });
  for (const sx of [-1, 1]) boxes.push({ cx: x + sx * 0.5, cy: y + 1.1, cz: z - 1.14, sx: 0.08, sy: 0.9, sz: 0.08, color: STEEL_DARK, material: "steel" });
  boxes.push({ cx: x, cy: y + 1.52, cz: z - 1.14, sx: 1.08, sy: 0.08, sz: 0.1, color: STEEL_DARK, material: "steel" });
  boxes.push({ cx: x, cy: y + 1.0, cz: z + 0.45, sx: 1.0, sy: 0.64, sz: 1.2, color: [122, 74, 46], material: "wood" });
  for (const e of [-1, 1]) boxes.push({ cx: x, cy: y + 1.0, cz: z + 0.45 + e * 0.35, sx: 1.05, sy: 0.69, sz: 0.1, color: STEEL_DARK, material: "steel" });
  boxes.push({ cx: x - 0.1, cy: y + 1.52, cz: z + 0.4, sx: 0.7, sy: 0.34, sz: 0.95, color: [64, 88, 112], material: "wood" });
  boxes.push({ cx: x + 0.1, cy: y + 0.94, cz: z - 0.55, sx: 0.8, sy: 0.5, sz: 0.4, color: [150, 112, 62], material: "wood" });
}

/**
 * The yard on the house's platform past its buildings, from `from` to `to` studs out
 * toward `sgn` Z: a picket fence along the back, and in the buildings' own depth - so the
 * crowds' lanes stay clear - a water tower (`tower`) or luggage barrows first, then lamps,
 * flower beds and benches in turn, as far as the platform runs.
 */
function pushDepotYard(boxes: StationBox[], layout: StationLayout, sgn: number, from: number, to: number, x0: number, x1: number, tower: boolean): void {
  if (to - from < 3) return;
  const mid = (x0 + x1) / 2, back = x1 + 0.05;
  const posts = Math.max(1, Math.round((to - from) / 4));
  for (let i = 0; i <= posts; i++) boxes.push({ cx: back, cy: PLATFORM_HEIGHT + 0.7, cz: sgn * (from + ((to - from) * i) / posts), sx: 0.25, sy: 1.4, sz: 0.25, color: WOOD_CREAM, material: "wood" });
  for (const y of [0.55, 1.2]) boxes.push({ cx: back, cy: PLATFORM_HEIGHT + y, cz: (sgn * (from + to)) / 2, sx: 0.12, sy: 0.16, sz: to - from, color: WOOD_CREAM, material: "wood" });
  let at = from + 0.6;
  const take = (half: number, draw: (z: number) => void): void => {
    if (at + 2 * half > to - 0.3) return;
    draw(sgn * (at + half));
    at += 2 * half + 1.1;
  };
  if (tower) take(2.2, (z) => pushWaterTower(boxes, mid, z));
  else for (const dx of [0.4, 1.4]) take(1.35, (z) => pushLuggageCart(boxes, x0 + dx, z));
  for (let turn = 0; at < to - 1; turn++) {
    const before = at;
    take(0.5, (z) => pushDepotLamp(boxes, x0 + 0.6, z));
    take(1.85, (z) => pushFlowerBed(boxes, x1 - 1.2, z));
    take(2.3, (z) => pushBench(boxes, layout, x0 + 0.2, z, 1.1));
    if (turn % 2 === 1 && tower) take(1.35, (z) => pushLuggageCart(boxes, mid, z));
    if (at === before) break;
  }
}

function buildVillageDepot(length: number, layout: StationLayout): StationBox[] {
  const boxes: StationBox[] = [];
  const spans = rowSpans(layout);
  const half = layoutWidth(layout) / 2;
  const buildingRow = spans.find((s) => s.type === "building") ?? spans[spans.length - 1]!;
  const bands = deckBands(layout, false);
  const houseIndex = Math.max(0, bands.findIndex((b) => b.row.index === buildingRow.index));
  const houseBand = bands[houseIndex] ?? bands[bands.length - 1]!;

  // the buildings take the outer part of the band, the waiting area under the
  // awning keeps the part next to the track
  const houseOuter = houseBand.maxX - 0.3;
  const bandW = houseBand.maxX - houseBand.minX;
  const buildingW = depotBuildingWidth(bandW);
  const houseInner = houseOuter - buildingW;
  const bcx = (houseInner + houseOuter) / 2;
  const base = PLATFORM_HEIGHT;
  const pieces = depotPieces(length - 2 * RAMP_LENGTH - 4);
  const windows = (len: number) => {
    const n = Math.max(1, Math.floor(len / 3.4));
    return Array.from({ length: n }, (_, i) => -len / 2 + ((i + 0.5) * len) / n);
  };
  // the house door, and the barrow crossing over every track opposite it
  const house = pieces.find((p) => p.kind === "house");
  const doorZ = house ? nearestOf(windows(house.length - 1), 0) : 0;
  const crossZ = (house?.z ?? 0) + doorZ;
  const farIndex = bands.findIndex((b) => b.row.type === "platform" && b.edgeRight && b.maxX <= houseBand.minX);
  const farBand = farIndex >= 0 ? bands[farIndex]! : undefined;
  const notches = new Map<number, DeckWell[]>();
  const cut = (x0: number, x1: number, row: number): DeckWell => ({ x0, x1, z0: crossZ - CROSSING_HALF, z1: crossZ + CROSSING_HALF, row, narrow: false, dir: 0 });
  if (farBand && houseBand.edgeLeft) {
    notches.set(farIndex, [cut(farBand.maxX - CROSSING_RAMP, farBand.maxX, farBand.row.index)]);
    notches.set(houseIndex, [cut(houseBand.minX, houseBand.minX + CROSSING_RAMP, houseBand.row.index)]);
    // the paved strips between the tracks are cut through (they follow the deck bands)
    deckBands(layout, true).forEach((band, i) => { if (i >= bands.length) notches.set(i, [cut(band.minX, band.maxX, band.row.index)]); });
  }
  pushDeck(boxes, length, layout, true, { ramp: true, wells: notches });
  if (farBand && houseBand.edgeLeft) {
    NOTCHES.set(boxes, [...notches.get(farIndex)!, ...notches.get(houseIndex)!]);
    pushBarrowCrossing(boxes, layout, crossZ, farBand, houseBand, bands.length);
    // far-platform passengers walk down the ramp at the crossing, over the tracks, up
    // onto the house's deck and in at the door; the house's own walk straight in
    const houseLane = bandLanes("village_depot", length, houseBand)[0];
    const laneX = houseLane ? houseLane.x : houseBand.minX + 2;
    recordPortal(boxes, {
      row: farBand.row.index, kind: "door", x: farBand.maxX - CROSSING_RAMP - 0.3, z: crossZ,
      via: [[farBand.maxX + 0.2, CROSSING_Y, crossZ], [houseBand.minX - 0.2, CROSSING_Y, crossZ], [houseBand.minX + CROSSING_RAMP + 0.3, PLATFORM_HEIGHT, crossZ], [laneX, PLATFORM_HEIGHT, crossZ], [houseInner - 0.3, PLATFORM_HEIGHT, crossZ]],
      to: [houseInner + 0.8, PLATFORM_HEIGHT, crossZ],
    });
  }

  for (const p of pieces) {
    if (p.kind === "house") {
      const eaveY = base + DEPOT_GROUND + DEPOT_UPPER;
      boxes.push({ cx: bcx, cy: base + 0.4, cz: p.z, sx: buildingW + 0.3, sy: 0.8, sz: p.length + 0.3, color: BRICK_COLOR, material: "brick" });
      boxes.push({ lod: "shell", cx: bcx, cy: (base + eaveY) / 2, cz: p.z, sx: buildingW, sy: eaveY - base, sz: p.length, color: STUCCO, material: "brick" });
      boxes.push({ cx: bcx, cy: base + DEPOT_GROUND, cz: p.z, sx: buildingW + 0.24, sy: 0.3, sz: p.length + 0.24, color: WOOD_CREAM, material: "brick" });
      boxes.push({ cx: bcx, cy: eaveY - 0.2 + FLUSH, cz: p.z, sx: buildingW + 0.4, sy: 0.4, sz: p.length + 0.4, color: WOOD_CREAM, material: "brick" });
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          boxes.push({ cx: bcx + sx * (buildingW / 2 - 0.2), cy: (base + 0.8 + eaveY - 0.4) / 2, cz: p.z + sz * (p.length / 2 - 0.2), sx: 0.52, sy: eaveY - base - 1.2, sz: 0.52, color: BRICK_COLOR, material: "brick" });
        }
      }
      const rise = pushGableRoof(boxes, bcx, p.z, buildingW, p.length, eaveY, DEPOT_PITCH_DEG, TILE_COLOR, "tile", STUCCO);
      for (const zc of [-p.length / 4, p.length / 4]) {
        boxes.push({ lod: "shell", cx: bcx + buildingW * 0.2, cy: eaveY + rise * 0.5 + 1.6, cz: p.z + zc, sx: 0.9, sy: rise + 1.4, sz: 1.3, color: BRICK_COLOR, material: "brick" });
        boxes.push({ cx: bcx + buildingW * 0.2, cy: eaveY + rise + 1.45, cz: p.z + zc, sx: 1.2, sy: 0.25, sz: 1.6, color: WOOD_CREAM, material: "brick" });
      }
      // windows on both long walls, the door in the middle of the platform side
      const zs = windows(p.length - 1);
      for (const [face, dir] of [[houseInner, -1], [houseOuter, 1]] as const) {
        for (const z of zs) {
          const door = dir < 0 && z === doorZ;
          pushWallOpening(boxes, face, dir, door ? base + 0.05 : base + 1.4, door ? 2.9 : 2.0, p.z + z, door ? 1.6 : 1.3, door);
          pushWallOpening(boxes, face, dir, base + DEPOT_GROUND + 0.9, 1.8, p.z + z, 1.2, false);
        }
      }
      // the door off the platform
      recordPortal(boxes, { row: houseBand.row.index, kind: "door", x: houseInner - 0.3, z: p.z + doorZ, via: [], to: [houseInner + 0.8, PLATFORM_HEIGHT, p.z + doorZ] });
      // the name over the door, under the awning's eaves
      boxes.push({ cx: houseInner - 0.32, cy: base + 3.45, cz: p.z + doorZ, sx: 0.22, sy: 0.75, sz: Math.min(6, p.length * 0.45), color: SIGN_COLOR, material: "sign", label: true });
      // an attic window in each gable
      for (const end of [-1, 1]) {
        boxes.push({ cx: bcx, cy: eaveY + rise * 0.35, cz: p.z + end * (p.length / 2 + 0.05), sx: 1.0, sy: 1.1, sz: 0.12, color: STEEL_DARK, material: "steel" });
      }
    } else if (p.kind === "wing") {
      // its eaves clear the awning that runs along its wall
      const eaveY = base + 4.9;
      boxes.push({ cx: bcx, cy: base + 0.4, cz: p.z, sx: buildingW + 0.3, sy: 0.8, sz: p.length + 0.3, color: BRICK_COLOR, material: "brick" });
      boxes.push({ lod: "shell", cx: bcx, cy: (base + eaveY) / 2, cz: p.z, sx: buildingW - 0.4, sy: eaveY - base, sz: p.length, color: STUCCO, material: "brick" });
      boxes.push({ cx: bcx, cy: eaveY - 0.18 + FLUSH, cz: p.z, sx: buildingW - 2 * FLUSH, sy: 0.36, sz: p.length + 0.2, color: WOOD_CREAM, material: "brick" });
      pushGableRoof(boxes, bcx, p.z, buildingW - 0.4, p.length, eaveY, 26, TILE_COLOR, "tile", STUCCO);
      for (const [face, dir] of [[houseInner + 0.2, -1], [houseOuter - 0.2, 1]] as const) {
        for (const z of windows(p.length)) pushWallOpening(boxes, face, dir, base + 0.9, 2.4, p.z + z, 1.3, false);
      }
    } else if (p.kind === "shed") {
      const eaveY = base + 4.4;
      const shedW = buildingW - 0.2;
      boxes.push({ lod: "shell", cx: bcx, cy: (base + eaveY) / 2, cz: p.z, sx: shedW, sy: eaveY - base, sz: p.length, color: WOOD_COLOR, material: "wood" });
      // vertical battens over the planking
      for (let z = -p.length / 2 + 0.6; z <= p.length / 2 - 0.5; z += 1.2) {
        for (const sgn of [-1, 1]) boxes.push({ cx: bcx + sgn * (shedW / 2 + 0.04), cy: (base + eaveY) / 2, cz: p.z + z, sx: 0.1, sy: eaveY - base - 0.1, sz: 0.16, color: [104, 70, 44], material: "wood" });
      }
      // the sliding door to the track, its rail, and the timber loading apron
      const doorW = Math.min(4, p.length * 0.4);
      boxes.push({ cx: houseInner + 0.1 - 0.12, cy: base + 1.6, cz: p.z, sx: 0.12, sy: 3.2, sz: doorW - 2 * FLUSH, color: [96, 64, 40], material: "wood" });
      boxes.push({ cx: houseInner + 0.1 - 0.2, cy: base + 3.35, cz: p.z, sx: 0.16, sy: 0.18, sz: doorW * 2 + 0.4, color: STEEL_DARK, material: "steel" });
      boxes.push({ cx: houseInner - 0.6, cy: base + 0.06, cz: p.z, sx: 1.4, sy: 0.12, sz: doorW * 2 + 1, color: WOOD_COLOR, material: "wood" });
      pushGableRoof(boxes, bcx, p.z, shedW, p.length, eaveY, 22, SHED_ROOF, "roof", WOOD_COLOR);
    } else {
      const h = 2.8;
      const pw = Math.min(2.8, buildingW - 1);
      const px = houseOuter - pw / 2 - 0.2;
      boxes.push({ lod: "shell", cx: px, cy: base + h / 2, cz: p.z, sx: pw, sy: h, sz: p.length, color: BRICK_COLOR, material: "brick" });
      boxes.push({ cx: px, cy: base + h + 0.25, cz: p.z, sx: pw + 0.6, sy: 0.22, sz: p.length + 0.5, rotZ: 0.12, color: SHED_ROOF, material: "roof" });
      boxes.push({ cx: px - pw / 2 - 0.05, cy: base + 1.05, cz: p.z, sx: 0.1, sy: 2.1, sz: 1.0, color: WOOD_COLOR, material: "wood" });
    }
  }

  // the awning along the house and its wing, over the waiting area
  const covered = pieces.filter((p) => p.kind === "house" || p.kind === "wing");
  const awnZ0 = Math.min(...covered.map((p) => p.z - p.length / 2)) - 1;
  const awnZ1 = Math.max(...covered.map((p) => p.z + p.length / 2)) + 1;
  const awnInner = houseBand.minX + 0.2;
  const awnSlope = 0.16;
  const awnTopY = PLATFORM_HEIGHT + 3.4;
  const awnMid = (houseInner + awnInner) / 2;
  const awnLen = awnZ1 - awnZ0;
  const awnCz = (awnZ0 + awnZ1) / 2;
  if (houseInner - awnInner > 1) {
    boxes.push({
      cx: awnMid,
      cy: awnTopY + (awnMid - awnInner) * Math.tan(awnSlope),
      cz: awnCz,
      sx: (houseInner - awnInner) / Math.cos(awnSlope),
      sy: 0.3,
      sz: awnLen,
      rotZ: awnSlope,
      color: TILE_COLOR,
      material: "tile",
      lod: "shell",
    });
    // the fretted valance and the brackets on every post
    boxes.push({ cx: awnInner + 0.15, cy: awnTopY - 0.45, cz: awnCz, sx: 0.12, sy: 0.75, sz: awnLen, color: WOOD_CREAM, material: "wood" });
    for (let z = awnZ0 + 0.5; z <= awnZ1 - 0.4; z += 1) {
      boxes.push({ rotX: Math.PI / 4, cx: awnInner + 0.15, cy: awnTopY - 0.95, cz: z, sx: 0.1, sy: 0.35, sz: 0.35, color: WOOD_CREAM, material: "wood" });
    }
    // no posts on the platform: the awning rides on brackets from the wall, over the
    // passengers' heads
    const awnUnder = (x: number) => awnTopY + (x - awnInner) * Math.tan(awnSlope) - 0.15 / Math.cos(awnSlope);
    for (const z of bayPositions(awnLen + 4, 4.5)) {
      // (none across the name board over the door)
      if (Math.abs(awnCz + z - crossZ) < 3.4) continue;
      const wall = covered.find((p) => Math.abs(awnCz + z - p.z) <= p.length / 2 - 0.1);
      if (!wall) continue;
      // (the wing's wall stands back from the house's: the bracket reaches it)
      const bx = houseInner - 2.2, foot = houseInner + (wall.kind === "wing" ? 0.2 : 0) + 0.05;
      boxes.push({ lod: "support", shape: "bar", from: [foot, PLATFORM_HEIGHT + 2.45, awnCz + z], to: [bx, awnUnder(bx) - 0.08, awnCz + z], cx: (houseInner + bx) / 2, cy: PLATFORM_HEIGHT + 3, cz: awnCz + z, sx: 0.2, sy: 0.2, sz: 2.2, color: WOOD_COLOR, material: "wood" });
    }
    for (const z of bayPositions(awnLen + 4, 9)) {
      // a lamp hung just under the awning
      const underside = awnTopY + 1.6 * Math.tan(awnSlope) - 0.15;
      boxes.push({ shape: "sphere", sides: 8, cx: awnInner + 1.6, cy: underside - 0.3, cz: awnCz + z, sx: 0.6, sy: 0.6, sz: 0.6, color: LIGHT_COLOR, material: "light" });
    }
    // benches against the wall, in the strip, clear of the door
    const seatX = houseInner - 0.85;
    const seats = [awnZ0 + awnLen / 4, awnZ1 - awnLen / 4].flatMap((z) => [z, z - 3, z + 3, z - 6, z + 6]).filter((z) => z - 2.25 >= awnZ0 && z + 2.25 <= awnZ1);
    for (const z of freeSlots(seats, 2.25, [[crossZ - 1.2, crossZ + 1.2]]).slice(0, 2)) pushBench(boxes, layout, seatX, z, 1.1);
  }

  // name boards on posts at the ends of the outer platform, like the default deck, in
  // its strip
  const outerBand = bands[0]!;
  const outerStrip = stripOf("village_depot", outerBand);
  if (outerStrip && outerBand.maxX - outerBand.minX >= 2.5) {
    const boardW = nameBoardWidth(length);
    for (const sgn of [-1, 1]) pushNameBoard(boxes, outerStrip.line, sgn * (length / 2 - RAMP_LENGTH - 0.4 - nameBoardHalf(boardW)), boardW);
  }
  // a post-and-rail fence along the far platform, and its lamps
  const fenceX = -(half - 0.9);
  const fenceHalf = length / 2 - RAMP_LENGTH - 0.5;
  const posts = Math.max(2, Math.round((fenceHalf * 2) / 4) + 1);
  for (let i = 0; i < posts; i++) {
    const z = -fenceHalf + (i * fenceHalf * 2) / (posts - 1);
    boxes.push({ cx: fenceX, cy: PLATFORM_HEIGHT + 0.7, cz: z, sx: 0.25, sy: 1.4, sz: 0.25, color: WOOD_CREAM, material: "wood" });
  }
  for (const y of [0.55, 1.2]) {
    boxes.push({ cx: fenceX, cy: PLATFORM_HEIGHT + y, cz: 0, sx: 0.12, sy: 0.16, sz: fenceHalf * 2, color: WOOD_CREAM, material: "wood" });
  }
  for (const z of bayPositions(length - 2 * RAMP_LENGTH, 22)) {
    pushDepotLamp(boxes, fenceX + 2.2, z);
  }
  // the yard past the buildings, either way along the house's platform
  const from = Math.min(...pieces.map((p) => p.z - p.length / 2)), to = Math.max(...pieces.map((p) => p.z + p.length / 2));
  const end = length / 2 - RAMP_LENGTH - 0.5;
  pushDepotYard(boxes, layout, -1, -from + 1, end, houseInner, houseOuter, true);
  pushDepotYard(boxes, layout, 1, to + 1, end, houseInner, houseOuter, false);
  return boxes;
}

// --- heritage umbrella canopy ---------------------------------------------
// A gabled timber canopy on every deck band, on a single row of cast-iron posts
// with bases, capitals and spandrel brackets; a fretted valance of dagger boards
// along both eaves, a glazed ridge lantern, lanterns hung from the brackets. The
// eaves stop at the platform edge, so the tracks stay open to the sky. The name
// board hangs at each gable end from a tie beam across it; a clock and a train
// indicator are fixed to two posts. Islands get a timber waiting room across
// from their underpass, every platform benches with bins.
const HERITAGE_EAVE_HEIGHT = 6.4;
const HERITAGE_PITCH_DEG = 24;
const HERITAGE_DAGGER_STEP = 1.6;
const HERITAGE_BRACKET = 0.5; // the spandrel brackets' slope

/** A small timber waiting room in an island's furniture strip, centred on its post line, windows to the -X track. */
function pushWaitingRoom(boxes: StationBox[], cx: number, z: number): void {
  const x0 = cx - 1.45;
  const x1 = cx + 1.45;
  const len = 6;
  const h = 3.1;
  const mx = (x0 + x1) / 2;
  boxes.push({ cx: mx, cy: PLATFORM_HEIGHT + 0.2, cz: z, sx: x1 - x0 + 0.2, sy: 0.4, sz: len + 0.2, color: WOOD_COLOR, material: "wood" });
  boxes.push({ lod: "shell", cx: mx, cy: PLATFORM_HEIGHT + 0.4 + (h - 0.4) / 2, cz: z, sx: x1 - x0, sy: h - 0.4, sz: len, color: WOOD_CREAM, material: "wood" });
  boxes.push({ cx: mx, cy: PLATFORM_HEIGHT + h + 0.12, cz: z, sx: x1 - x0 + 0.5, sy: 0.24, sz: len + 0.5, color: CANOPY_GREEN, material: "tile" });
  for (const ex of [x0, x1]) for (const ez of [-1, 1]) {
    boxes.push({ cx: ex, cy: PLATFORM_HEIGHT + h / 2 + 0.1 - FLUSH, cz: z + ez * (len / 2), sx: 0.24, sy: h - 0.2 - 2 * FLUSH, sz: 0.24, color: IRON_GREEN, material: "wood" });
  }
  // two windows to the track, a glazed door at the +Z end
  for (const wz of [-1.4, 1.4]) {
    boxes.push({ cx: x0 - 0.05, cy: PLATFORM_HEIGHT + 1.95, cz: z + wz, sx: 0.12, sy: 1.5, sz: 1.5, color: IRON_GREEN, material: "wood" });
    boxes.push({ cx: x0 - 0.13, cy: PLATFORM_HEIGHT + 1.95, cz: z + wz, sx: 0.08, sy: 1.25, sz: 1.25, color: STEEL_DARK, material: "steel" });
  }
  boxes.push({ cx: mx, cy: PLATFORM_HEIGHT + 1.45 + FLUSH, cz: z + len / 2 + 0.05, sx: 1.1, sy: 2.1 - 2 * FLUSH, sz: 0.12, color: IRON_GREEN, material: "wood" });
  boxes.push({ cx: mx, cy: PLATFORM_HEIGHT + 1.85, cz: z + len / 2 + 0.13, sx: 0.8, sy: 1.0, sz: 0.08, color: STEEL_DARK, material: "steel" });
}

function buildHeritageCanopy(length: number, layout: StationLayout): StationBox[] {
  const boxes: StationBox[] = [];
  const zLen = length - 3;
  const pitch = (HERITAGE_PITCH_DEG * Math.PI) / 180;
  const canopyBays = bayPositions(length, 10);
  // the stairwells sit on the post line, the posts stepping aside for them
  const wells = deckWells("heritage_canopy", length, layout, () => canopyBays);
  pushDeck(boxes, length, layout, false, { ramp: true, wells });
  pushUnderpasses(boxes, wells);
  const level = levelHalf("heritage_canopy", length);

  deckBands(layout, false).forEach((band, bandIndex) => {
    const inner = band.minX + (band.edgeLeft ? 0.2 : -1.5);
    const outer = band.maxX - (band.edgeRight ? 0.2 : -1.5);
    const halfW = (outer - inner) / 2;
    if (halfW < 1.4) return;
    const centerX = (inner + outer) / 2;
    const blocks = wellBlocks(wells.get(bandIndex));
    const posts = dodge(canopyBays, 0.47, blocks, canopyBays[0], canopyBays[canopyBays.length - 1]);
    const eaveY = PLATFORM_HEIGHT + HERITAGE_EAVE_HEIGHT;
    const ridgeY = eaveY + halfW * Math.tan(pitch);

    for (const side of [-1, 1]) {
      boxes.push({
        cx: centerX + (side * halfW) / 2,
        cy: (eaveY + ridgeY) / 2 + 0.2,
        cz: 0,
        sx: halfW / Math.cos(pitch),
        sy: 0.42,
        sz: zLen,
        rotZ: -side * pitch,
        color: CANOPY_GREEN,
        material: "tile",
        lod: "shell",
      });
      // the eaves board and its fretted valance: a dagger board every step
      const eaveX = centerX + side * (halfW - 0.15);
      boxes.push({ cx: eaveX, cy: eaveY - 0.35, cz: 0, sx: 0.32, sy: 1.2, sz: zLen - 2 * FLUSH, color: WOOD_CREAM, material: "wood" });
      for (let z = -zLen / 2 + 0.8; z <= zLen / 2 - 0.7; z += HERITAGE_DAGGER_STEP) {
        // a three-sided prism across the eave: a flat top under the board, the point down
        boxes.push({ shape: "cylinder", sides: 3, rotZ: Math.PI / 2, cx: eaveX, cy: eaveY - 0.95, cz: z, sx: 0.62, sy: 0.28, sz: 0.5, color: WOOD_CREAM, material: "wood" });
      }
    }
    boxes.push({ lod: "shell", cx: centerX, cy: ridgeY + 0.55, cz: 0, sx: 1.3, sy: 0.6, sz: zLen - 2 * FLUSH, color: WOOD_COLOR, material: "wood" });
    if (zLen > 16) {
      boxes.push({ cx: centerX, cy: ridgeY + 1.0, cz: 0, sx: 1.1, sy: 0.7, sz: zLen - 14, color: GLASS_COLOR, material: "glass" });
      boxes.push({ cx: centerX, cy: ridgeY + 1.48, cz: 0, sx: 1.8, sy: 0.22, sz: zLen - 13, color: CANOPY_GREEN, material: "tile" });
    }
    // the bracket arm's height at x on the +X side, where the lanterns hang
    const armY = (x: number) => eaveY - 0.6 + (x - (centerX + 1.1)) * Math.tan(HERITAGE_BRACKET);
    const lampX = centerX + Math.min(halfW * 0.25, 1.5);
    for (const z of posts) {
      boxes.push({ lod: "support", shape: "cylinder", sides: 8, cx: centerX, cy: (PLATFORM_HEIGHT + eaveY + 0.6) / 2, cz: z, sx: 0.6, sy: eaveY + 0.6 - PLATFORM_HEIGHT, sz: 0.6, color: IRON_GREEN, material: "column" });
      // the post's base and its capital under the brackets
      boxes.push({ cx: centerX, cy: PLATFORM_HEIGHT + 0.45, cz: z, sx: 0.93, sy: 0.9, sz: 0.93, color: IRON_GREEN, material: "column" });
      boxes.push({ cx: centerX, cy: PLATFORM_HEIGHT + 1.0, cz: z, sx: 0.8, sy: 0.2, sz: 0.8, color: IRON_GREEN, material: "column" });
      boxes.push({ cx: centerX, cy: eaveY - 1.25, cz: z, sx: 0.9, sy: 0.3, sz: 0.9, color: IRON_GREEN, material: "column" });
      for (const side of [-1, 1]) {
        boxes.push({ cx: centerX + side * 1.1, cy: eaveY - 0.6, cz: z, sx: 2.6, sy: 0.35, sz: 0.4, rotZ: side * HERITAGE_BRACKET, color: IRON_GREEN, material: "column" });
      }
      // a lantern hung from the bracket on a rod
      const rodTop = armY(lampX);
      const lampTop = rodTop - 0.75;
      boxes.push({ cx: lampX, cy: (lampTop + rodTop) / 2, cz: z, sx: 0.08, sy: rodTop - lampTop, sz: 0.08, color: STEEL_DARK, material: "steel" });
      boxes.push({ cx: lampX, cy: lampTop - 0.06, cz: z, sx: 0.7, sy: 0.12, sz: 0.7, color: IRON_GREEN, material: "column" });
      boxes.push({ cx: lampX, cy: lampTop - 0.5, cz: z, sx: 0.5, sy: 0.76, sz: 0.5, color: LIGHT_COLOR, material: "light" });
    }
    for (const zs of [-1, 1]) {
      boxes.push({ lod: "shell", profile: "gable", cx: centerX, cy: (eaveY + ridgeY) / 2 + 0.2, cz: zs * (zLen / 2 + 0.08), sx: halfW * 2, sy: ridgeY - eaveY, sz: 0.22, color: WOOD_CREAM, material: "wood" });
      // the tie beam across the gable end, and the name board hung from it on two
      // rods, framed top and bottom, reading along the track
      const tz = zs * (zLen / 2 - 0.1);
      boxes.push({ cx: centerX, cy: eaveY + 0.05 + FLUSH, cz: tz, sx: halfW * 2 - 0.4, sy: 0.4, sz: 0.3, color: WOOD_COLOR, material: "wood" });
      const boardW = Math.min(halfW * 2 - 2.2, 8);
      if (boardW > 1.8) {
        const top = eaveY - 0.75;
        boxes.push({ cx: centerX, cy: top - 0.65, cz: tz, sx: boardW, sy: 1.3, sz: 0.3, color: SIGN_COLOR, material: "sign", label: true });
        for (const y of [top + 0.06, top - 1.36]) boxes.push({ cx: centerX, cy: y, cz: tz, sx: boardW + 0.2, sy: 0.12, sz: 0.38, color: WOOD_COLOR, material: "wood" });
        pushHangers(boxes, centerX, tz, eaveY - 0.13, 0.52, boardW / 2 - 0.5);
      }
    }
    // a clock and a train indicator fixed to two posts, reading along the platform
    if (posts.length >= 3 && halfW >= 2.5) {
      const clockZ = nearestOf(posts, -length / 6);
      const boardZ = nearestOf(posts, length / 6);
      for (const f of [-1, 1]) {
        pushClock(boxes, centerX, PLATFORM_HEIGHT + 3.9, clockZ + f * 0.52, 1.1, f);
        if (boardZ !== clockZ) {
          boxes.push({ cx: centerX, cy: PLATFORM_HEIGHT + 3.8, cz: boardZ + f * 0.42, sx: 1.9, sy: 1.1, sz: 0.16, color: WOOD_COLOR, material: "wood" });
          boxes.push({ cx: centerX, cy: PLATFORM_HEIGHT + 3.8, cz: boardZ + f * 0.52, sx: 1.6, sy: 0.85, sz: 0.04, color: WOOD_CREAM, material: "light" });
        }
      }
    }
    // on the post line, between the posts: an island's waiting room near each
    // stairwell, benches with bins in every other bay
    const mids = posts.slice(1).map((z, i) => (z + posts[i]!) / 2).filter((z) => Math.abs(z) <= level - 3.5);
    const island = band.row.type === "island" && halfW >= 5.5;
    const roomZs = island ? pickSlots(underpassZs(length), mids, 3.3, blocks, posts, 0.47) : [];
    for (const z of roomZs) pushWaitingRoom(boxes, centerX, z);
    freeSlots(mids.filter((m) => !roomZs.some((r) => Math.abs(r - m) < 5)), 2.75, blocks, posts, 0.47)
      .forEach((z, i) => { if (i % 2 === 0) pushBenchWithBin(boxes, layout, centerX, z - 0.45, 1.3); });
  });
  return boxes;
}

// --- grand terminus -------------------------------------------------------
// Glazed vaults over the whole station on stone platform arcades. Up to two track
// groups share one great vault; a wider station gets a basilica: a tall nave over
// the middle group or two and a lower aisle vault over each other group, with a
// stone clerestory wall where an aisle meets the nave. Every vault shows a
// monumental upper facade at both ends -- the nave's with the clock, the name and
// the roof cross. Below the gauge line the platforms close with framed glass
// screens round an open passage, and the through-track openings stay clear.
const GRAND_SPRING_HEIGHT = 9.0; // the nave's springing line above the deck
const GRAND_AISLE_SPRING_HEIGHT = 7.0;
const GRAND_RISE_RATIO = 0.55; // crown height as a fraction of the half span
const GRAND_AISLE_RISE_RATIO = 0.75;
const GRAND_RIB_SPACING = 14;
const GRAND_LAMP_SPACING = 26;
const GRAND_COURSE = 0.65; // the rise of a gable's stone courses, less than its archivolt covers

type GrandVault = { v: Vault; nave: boolean };

/** The terminus' vaults: one over up to two groups, else a nave between aisles. */
function grandVaults(layout: StationLayout): GrandVault[] {
  const bands = deckBands(layout, false);
  const groups = trackGroups(layout);
  const half = layoutWidth(layout) / 2;
  // a side platform's pier line stands a little toward its back, on its strip's line,
  // leaving the walking band beside the pilasters
  const pier = (x: number): number => {
    const band = bands.find((b) => Math.abs(b.centerX - x) < 1e-6);
    const strip = band && stripOf("grand_terminus", band);
    return strip && strip.dir !== 0 ? strip.line : x;
  };
  const nave = (left: number, right: number): GrandVault =>
    ({ v: makeVault(left, right, PLATFORM_HEIGHT + GRAND_SPRING_HEIGHT, GRAND_RISE_RATIO, railsBetween(layout, left, right), 1.2), nave: true });
  if (groups.length <= 2) {
    const left = bands.length > 0 ? pier(bands[0]!.centerX) : -half;
    const right = bands.length > 0 ? pier(bands[bands.length - 1]!.centerX) : half;
    return [nave(left, right)];
  }
  const first = Math.floor((groups.length - 1) / 2);
  const last = Math.ceil((groups.length - 1) / 2);
  const out: GrandVault[] = [];
  groups.forEach((g, i) => {
    if (i === first) out.push(nave(pier(g.outerLeftX), pier(groups[last]!.outerRightX)));
    if (i >= first && i <= last) return;
    out.push({ v: makeVault(pier(g.outerLeftX), pier(g.outerRightX), PLATFORM_HEIGHT + GRAND_AISLE_SPRING_HEIGHT, GRAND_AISLE_RISE_RATIO, g.rails, 1.2), nave: false });
  });
  return out;
}

/** The railway's winged wheel on a stepped plinth, `scale` about a stud a unit: the crest of the nave's gables. */
function pushWingedWheel(boxes: StationBox[], cx: number, y: number, cz: number, scale: number): void {
  const at = { cz, color: STONE_LIGHT, material: "brick" as const, lod: "shell" as const };
  boxes.push({ ...at, color: STONE_DARK, cx, cy: y + 0.25 * scale, sx: 3.0 * scale, sy: 0.5 * scale, sz: 1.3 * scale });
  boxes.push({ ...at, color: STONE_DARK, cx, cy: y + 0.65 * scale, sx: 1.7 * scale, sy: 0.4 * scale, sz: 0.9 * scale });
  const wy = y + 1.75 * scale, r = 0.86 * scale;
  boxes.push({ ...at, shape: "arc", sides: 16, arc: { rx: r, ry: r, a0: 2 * Math.PI, a1: 0, thick: 0.26 * scale }, cx, cy: wy, sx: 2 * r, sy: 2 * r, sz: 0.4 * scale });
  boxes.push({ ...at, shape: "cylinder", sides: 10, cx, cy: wy, sx: 0.5 * scale, sy: 0.5 * scale, sz: 0.5 * scale, rotX: Math.PI / 2 });
  for (const a of [0, 1, 2]) boxes.push({ ...at, cx, cy: wy, sx: 2 * r, sy: 0.13 * scale, sz: 0.2 * scale, rotZ: Math.PI / 2 + (a * Math.PI) / 3 });
  // three feathers a side, the longest on top
  for (const side of [-1, 1]) {
    for (const [lift, len] of [[0.36, 2.3], [0.14, 1.9], [-0.08, 1.4]] as const) {
      const d = r + (len * scale) / 2 - 0.1 * scale;
      boxes.push({ ...at, cx: cx + side * d * Math.cos(lift), cy: wy + d * Math.sin(lift), sx: len * scale, sy: 0.34 * scale, sz: 0.3 * scale, rotZ: side * lift });
    }
  }
}

function buildGrandTerminus(length: number, layout: StationLayout): StationBox[] {
  const boxes: StationBox[] = [];
  const zLen = length - 3;
  const clearY = PLATFORM_HEIGHT + ROOF_HEIGHT;
  const bands = deckBands(layout, false);
  const vaults = grandVaults(layout);
  const ribs = bayPositions(zLen + 7, GRAND_RIB_SPACING);
  const midRibs = ribs.slice(1).map((z, i) => (z + ribs[i]!) / 2);
  const lampZs = bayPositions(length, GRAND_LAMP_SPACING);

  // the stairwells sit between the pilasters on a pier line, else between the
  // island's bench bays
  const pierXs = vaults.flatMap(({ v }) => [v.midX - v.span, v.midX + v.span]);
  const onPier = (band: DeckBand): boolean => pierXs.some((x) => x > band.minX && x < band.maxX);
  const wells = deckWells("grand_terminus", length, layout, (band) => (onPier(band) ? ribs : lampZs));
  pushDeck(boxes, length, layout, false, { wells });
  pushUnderpasses(boxes, wells, false);
  const wellList = [...wells.values()].flat();

  // the pier lines, each with the springing lines of the vaults that land on it
  const lines = new Map<string, { x: number; springs: number[] }>();
  for (const { v } of vaults) {
    for (const x of [v.midX - v.span, v.midX + v.span]) {
      const key = x.toFixed(3);
      const line = lines.get(key) ?? { x, springs: [] };
      line.springs.push(v.springY);
      lines.set(key, line);
    }
  }

  const stone = (cx: number, sx: number, lo: number, hi: number, cz: number, sz: number, color = STONE_LIGHT) => {
    if (hi - lo < 0.25 || sx <= 0) return;
    boxes.push({ cx, cy: (lo + hi) / 2, cz, sx, sy: hi - lo, sz, color, material: "brick", lod: "shell" });
  };

  for (const { v, nave } of vaults) {
    const { midX, span, rise, springY } = v;
    // Continuous glazing on evenly spaced ribs, including the two ends.
    pushVaultArc(boxes, v, 0, zLen, 0.3, 0, GLASS_COLOR, "glass", "shell");
    for (const z of ribs) pushVaultArc(boxes, v, z, 0.8, 0.8, 0.25, STEEL_DARK, "steel");
    for (const z of midRibs) pushVaultArc(boxes, v, z, 0.35, 0.35, 0.175 + 2.5 * STEP, STEEL_DARK, "steel");
    pushVaultPurlins(boxes, v, zLen, 0.24);
    if (nave) pushCrownLantern(boxes, v, zLen);

    // --- the vault's facades at both ends ---
    // Built panel by panel across the arc, all of it above the entablature: the facade
    // is a screen over the clearance line, never a wall across the rails.
    const panelW = (span * 2) / v.segments;
    // Glass and stone run up INTO the archivolt, which is as deep as the wall and hides
    // their stepped tops: the gable's edge is the arch itself.
    const panels = Array.from({ length: v.segments }, (_, i) => {
      const dx = -span + (i + 0.5) * panelW;
      return { dx, top: Math.max(vaultHeightAt(v, dx - panelW / 2), vaultHeightAt(v, dx + panelW / 2)) + 0.1 };
    });
    const crownY = vaultHeightAt(v, 0);
    // Scale the upper facade to the space above the loading gauge.
    const avail = Math.max(0.6, crownY - clearY);
    const bandBottom = clearY + 0.05;
    const bandTop = bandBottom + Math.max(0.8, Math.min(2.2, avail * 0.3));
    // the entablature stops where the arch drops below it, so it never juts outside
    // the vault's profile
    const bandRatio = Math.max(0, (bandTop + 0.3 - springY) / rise);
    const bandHalf = bandRatio >= 1 ? span * 0.5 : span * Math.sqrt(Math.max(0.04, 1 - bandRatio ** 2));
    const sillY = bandTop + 0.15;
    const giantHalf = Math.min(span * (nave ? 0.42 : 0.3), 16);
    const hasWindow = crownY - sillY > 3;

    for (const endSign of [-1, 1]) {
      const zOut = (offset: number) => endSign * (zLen / 2 + offset);
      // One broad fanlight in the middle, framed by solid stone side bays; its panes meet
      // edge to edge in X, narrow applied mullions frame the glass.
      const glazed = panels.filter((p) => hasWindow && Math.abs(p.dx) <= giantHalf && p.top - sillY >= 0.8);
      glazed.forEach(({ dx, top }, i) => {
        const px = midX + dx;
        stone(px, panelW, bandTop, sillY, zOut(0.55), 0.9);
        boxes.push({ cx: px, cy: (sillY + top) / 2, cz: zOut(0.55), lod: "shell", sx: panelW, sy: top - sillY, sz: 0.12, color: GLASS_COLOR, material: "glass" });
        for (const side of i === glazed.length - 1 ? [-1, 1] : [-1]) {
          const h = vaultHeightAt(v, dx + (side * panelW) / 2);
          boxes.push({ cx: px + side * (panelW / 2 - 0.09), cy: (sillY + h) / 2, cz: zOut(0.66), sx: 0.18, sy: h - sillY, sz: 0.18, color: STEEL_DARK, material: "steel" });
        }
      });
      // the stone either side: courses of equal rise, each reaching up into the archivolt
      const glassHalf = glazed.length ? Math.max(...glazed.map((p) => Math.abs(p.dx))) + panelW / 2 : 0;
      const stoneTop = vaultHeightAt(v, glassHalf);
      const courses = Math.ceil((stoneTop - bandTop) / GRAND_COURSE);
      const outAt = (y: number) => span * Math.sqrt(Math.max(0, 1 - ((y - springY) / rise) ** 2));
      for (let i = 0; i < courses; i++) {
        const y0 = bandTop + ((stoneTop - bandTop) * i) / courses, y1 = bandTop + ((stoneTop - bandTop) * (i + 1)) / courses;
        const outer = outAt(y0), inner = i === courses - 1 ? glassHalf : outAt(y1);
        for (const side of [-1, 1]) stone(midX + (side * (outer + inner)) / 2, outer - inner, bandTop - 0.1, y1, zOut(0.55), 0.9);
      }
      // stone archivolt along the arch, and the entablature
      pushVaultArc(boxes, v, zOut(0.64), 1.32, 0.95, 0.44, STONE_LIGHT, "brick", "shell", 3 * ARC_SPRING_LIFT);
      stone(midX, bandHalf * 2 + 1.6, bandBottom, bandTop, zOut(0.9), 1.1);
      const scale = Math.max(0.6, Math.min(2, span / 16));
      const crestY = crownY + 0.35;
      if (!nave) {
        // an aisle's crown carries a plain stone finial
        boxes.push({ lod: "shell", cx: midX, cy: crestY + 0.9 * scale, cz: zOut(0.85), sx: 0.9 * scale, sy: 1.8 * scale, sz: 0.9 * scale, color: STONE_DARK, material: "brick" });
        continue;
      }
      const boardH = Math.min(1.5, bandTop - bandBottom - 0.35);
      boxes.push({ cx: midX, cy: (bandBottom + bandTop) / 2, cz: zOut(1.55), sx: Math.min(bandHalf * 1.5, 22), sy: boardH, sz: 0.35, color: SIGN_COLOR, material: "sign", label: true });
      // Fit a clock above the name band even on the small, solid upper gables.
      const clock = Math.min(6, Math.max(1.1, avail * 0.28), giantHalf * 0.6, Math.max(0.4, (crownY - sillY - 0.16) * 0.8));
      const clockY = sillY + 0.08 + clock / 2;
      if (clockY + clock / 2 + 0.08 <= vaultHeightAt(v, clock / 2)) pushClock(boxes, midX, clockY, zOut(1.35), clock, endSign);
      pushWingedWheel(boxes, midX, crestY, zOut(0.85), scale);
    }
  }

  // stone arcades on the pier lines: a plinth wall, a pilaster under every rib, the
  // cornice each vault springs from, the clerestory wall between an aisle's springing
  // and the nave's, and a statue at both ends
  const statueScale = Math.max(0.6, Math.min(2, Math.max(...vaults.map((g) => g.v.span)) / 16));
  for (const { x, springs } of lines.values()) {
    const lo = Math.min(...springs);
    const hi = Math.max(...springs);
    // the plinth wall along a side platform's line, broken where a stairwell and the way
    // into it cross it (an island's arcade stands on its pilasters alone: its crowds
    // cross the strip between them)
    const onIsland = bands.some((b) => b.edgeLeft && b.edgeRight && x > b.minX && x < b.maxX);
    const holes = wellList.filter((wl) => wl.x0 - 0.3 < x + 0.8 && wl.x1 + 0.3 > x - 0.8).map((wl) => [wl.z0 - 0.5, wl.z1 + WELL_ENTRY + 0.3] as [number, number]);
    for (const [z0, z1] of onIsland ? [] : splitRuns(-zLen / 2, zLen / 2, holes)) {
      boxes.push({ lod: "shell", cx: x, cy: PLATFORM_HEIGHT + 0.9, cz: (z0 + z1) / 2, sx: 1.6, sy: 1.8, sz: z1 - z0, color: STONE_LIGHT, material: "brick" });
    }
    for (const s of new Set(springs)) {
      boxes.push({ lod: "shell", cx: x, cy: s + 0.5, cz: 0, sx: 2.8, sy: 1.0, sz: zLen, color: STONE_LIGHT, material: "brick" });
    }
    if (hi - lo > 1.2) boxes.push({ lod: "shell", cx: x, cy: (lo + 1.0 + hi) / 2 - FLUSH, cz: 0, sx: 1.4, sy: hi - lo - 1.0 - 2 * FLUSH, sz: zLen, color: STONE_DARK, material: "brick" });
    const standing: number[] = [];
    for (const z of ribs) {
      // (a pilaster that would stand in a stairwell or its way in is left out: the
      // cornice carries the rib over it)
      if (wellOnLine(wellList, x, 1.25, z, 1.25)) continue;
      standing.push(z);
      boxes.push({ lod: "support", cx: x, cy: (PLATFORM_HEIGHT + hi) / 2, cz: z, sx: 2.2, sy: hi - PLATFORM_HEIGHT, sz: 2.2, color: STONE_LIGHT, material: "brick" });
      // its moulded base and capital
      boxes.push({ cx: x, cy: PLATFORM_HEIGHT + 0.3, cz: z, sx: 2.5, sy: 0.6, sz: 2.5, color: STONE_DARK, material: "brick" });
      boxes.push({ cx: x, cy: lo - 0.25, cz: z, sx: 2.55, sy: 0.4, sz: 2.55, color: STONE_DARK, material: "brick" });
    }
    // an iron arch from pilaster to pilaster under the cornice, a ring in each spandrel
    standing.slice(1).forEach((z1, i) => {
      const z0 = standing[i]!, rx = (z1 - z0 - 2.2) / 2;
      if (z1 - z0 > GRAND_RIB_SPACING * 1.4 || rx < 2) return;
      const ry = Math.min(3, rx * 0.55), r = ry * 0.24, cz = (z0 + z1) / 2, iron = { cx: x, rotY: Math.PI / 2, color: STEEL_DARK, material: "steel" as const };
      boxes.push({ ...iron, shape: "arc", sides: 8, arc: { rx, ry, a0: Math.PI, a1: 0, thick: 0.34 }, cy: lo - ry - 0.12, cz, sx: 2 * rx, sy: ry, sz: 0.4 });
      for (const e of [-1, 1]) boxes.push({ ...iron, shape: "arc", sides: 8, arc: { rx: r, ry: r, a0: 2 * Math.PI, a1: 0, thick: 0.16 }, cy: lo - r - 0.14, cz: cz + e * (rx - r - 0.1), sx: 2 * r, sy: 2 * r, sz: 0.24 });
    });
    for (const endSign of [-1, 1]) {
      const z = endSign * (zLen / 2 + 0.85);
      boxes.push({ cx: x, cy: hi + 1.0 + 0.5 * statueScale, cz: z, sx: 2.4 * statueScale, sy: 1.0 * statueScale, sz: 2.4 * statueScale, color: STONE_DARK, material: "brick" });
      // the figure: a robe, shoulders, a head
      boxes.push({ shape: "cylinder", sides: 8, cx: x, cy: hi + 1.0 + 1.8 * statueScale, cz: z, sx: 0.95 * statueScale, sy: 1.6 * statueScale, sz: 0.95 * statueScale, color: STONE_LIGHT, material: "brick" });
      boxes.push({ shape: "sphere", sides: 8, cx: x, cy: hi + 1.0 + 2.6 * statueScale, cz: z, sx: 1.25 * statueScale, sy: 0.9 * statueScale, sz: 0.8 * statueScale, color: STONE_LIGHT, material: "brick" });
      boxes.push({ shape: "sphere", sides: 8, cx: x, cy: hi + 1.0 + 3.3 * statueScale, cz: z, sx: 0.55 * statueScale, sy: 0.7 * statueScale, sz: 0.55 * statueScale, color: STONE_LIGHT, material: "brick" });
    }
  }
  const pierX = [...lines.values()].map((l) => l.x);

  bands.forEach((band, bandIndex) => {
    const w = band.maxX - band.minX;
    const onPierLine = pierX.some((x) => Math.abs(x - band.centerX) < 0.5);
    // the islands are the concourse: lamp standards down the middle (where no pier
    // line runs), benches beside, in the wide strip, clear of the stairwells
    if (w >= 9) {
      const blocks = wellBlocks(wells.get(bandIndex));
      for (const z of lampZs) {
        if (!clearOf(z, 2.3, blocks) || Math.abs(z) > length / 2 - 3.5) continue;
        if (!onPierLine) {
          // a round standard on a moulded base, crowned by a globe
          boxes.push({ shape: "cylinder", sides: 8, cx: band.centerX, cy: PLATFORM_HEIGHT + 0.4, cz: z, sx: 0.8, sy: 0.8, sz: 0.8, color: STEEL_DARK, material: "column" });
          boxes.push({ shape: "cylinder", sides: 8, cx: band.centerX, cy: PLATFORM_HEIGHT + 2.6, cz: z, sx: 0.4, sy: 5.2, sz: 0.4, color: STEEL_DARK, material: "column" });
          boxes.push({ shape: "sphere", sides: 10, cx: band.centerX, cy: PLATFORM_HEIGHT + 5.75, cz: z, sx: 1.2, sy: 1.2, sz: 1.2, color: LIGHT_COLOR, material: "light" });
        }
        for (const sgn of [-1, 1]) pushBench(boxes, layout, band.centerX + sgn * 3.2, z);
      }
    }
    // The end screens under the gauge line: a stone lintel, jambs either side of an
    // open passage and mullioned glass round it, on every platform end.
    const sw = Math.max(0.6, w - 0.2);
    for (const endSign of [-1, 1]) {
      const zOut = (offset: number) => endSign * (zLen / 2 + offset);
      stone(band.centerX, sw + 1.2, clearY + 0.1, clearY + 1.0, zOut(0.7), 1.4);
      const passage = Math.min(4, sw - 2);
      if (passage < 1.5) {
        // too narrow for glass: a plain stone portal
        for (const sgn of [-1, 1]) stone(band.centerX + sgn * (sw / 2 - 0.3), 0.6, PLATFORM_HEIGHT, clearY + 0.1, zOut(0.7), 0.8);
        continue;
      }
      const transomY = PLATFORM_HEIGHT + 3.6;
      const gz = zOut(0.4);
      boxes.push({ cx: band.centerX, cy: (transomY + clearY + 0.1) / 2, cz: gz, sx: sw, sy: clearY + 0.1 - transomY, sz: 0.2, color: GLASS_COLOR, material: "glass" });
      const sideW = (sw - passage) / 2 - 0.5;
      for (const sgn of [-1, 1]) {
        if (sideW > 0.4) {
          boxes.push({ cx: band.centerX + sgn * (passage / 2 + 0.5 + sideW / 2), cy: (PLATFORM_HEIGHT + 0.6 + transomY) / 2, cz: gz, sx: sideW, sy: transomY - PLATFORM_HEIGHT - 0.6, sz: 0.2, color: GLASS_COLOR, material: "glass" });
          stone(band.centerX + sgn * (passage / 2 + 0.5 + sideW / 2), sideW, PLATFORM_HEIGHT, PLATFORM_HEIGHT + 0.6, gz, 0.5);
        }
        // the passage's jambs
        stone(band.centerX + sgn * (passage / 2 + 0.25), 0.5, PLATFORM_HEIGHT, transomY + 0.2, zOut(0.5), 0.7);
      }
      boxes.push({ cx: band.centerX, cy: transomY, cz: zOut(0.5), sx: sw, sy: 0.3, sz: 0.35, color: STEEL_DARK, material: "steel" });
      const mullions = Math.max(2, Math.round(sw / 2));
      for (let i = 1; i < mullions; i++) {
        const mx = band.centerX - sw / 2 + (i * sw) / mullions;
        const inPassage = Math.abs(mx - band.centerX) < passage / 2 + 0.5;
        const lo = inPassage ? transomY : PLATFORM_HEIGHT + 0.6;
        boxes.push({ cx: mx, cy: (lo + clearY + 0.1) / 2, cz: zOut(0.51), sx: 0.14, sy: clearY + 0.1 - lo, sz: 0.14, color: STEEL_DARK, material: "steel" });
      }
    }
  });
  return boxes;
}

// --- passenger detail ---------------------------------------------------------
// What a passenger standing on the platform sees, added to every type over what its
// builder made (docs/models/station-types.md, "Passenger detail"): the platform's
// surface and edges (a tactile strip behind the safety line, a raised coping,
// paving joints, drainage gratings), sector letters and track
// numbers on posts, furniture and information (ticket machines, validators, info
// pillars, timetable cases, vending machines, bins, speaker and camera poles, lamps
// on an open platform) and a glass lift beside every underpass stair. Every standing
// item looks for a free spot on its band's level deck, between the tactile strips,
// clear of whatever the type built there (`Floor`), and is left out if none is free.

const TACTILE_COLOR: [number, number, number] = [232, 230, 222];
const JOINT_COLOR: [number, number, number] = [150, 143, 132];
const MACHINE_BLUE: [number, number, number] = [40, 98, 160];
const VENDING_RED: [number, number, number] = [168, 44, 44];
const VALIDATOR_YELLOW: [number, number, number] = [230, 190, 40];
const SCREEN_COLOR: [number, number, number] = [170, 220, 255];
const POSTER_COLOR: [number, number, number] = [246, 244, 234];
const LID_COLOR: [number, number, number] = [92, 98, 106];
const CAB_COLOR: [number, number, number] = [196, 200, 204];
// How far the deck's markings stand above it, and a fitting's panels out of its body:
// odd halves of the preview's coplanar step (0.0041337, generator/previews/sketch.ts),
// so no growth of one material lays a marking's face in the deck's plane.
const STEP = 0.0041337;
const MARK_JOINT = 3.5 * STEP;
const MARK_GRATE = 4.5 * STEP;
const MARK_LIP = 7.5 * STEP;
const MARK_TACTILE = 12.5 * STEP;
const PANEL_OUT = 10.5 * STEP;
const LETTER_COLOR: [number, number, number] = [244, 246, 250];

/** A footprint on the deck, and how high above the deck its item reaches. */
interface Spot { x0: number; x1: number; z0: number; z1: number }

/**
 * The deck's occupied footprints: everything a type built that stands on the deck or
 * hangs low over it, or that opens below it (a stairwell). An item is placed only
 * where nothing reaches down to its height over its footprint.
 */
class Floor {
  private readonly taken: Array<Spot & { y: number }> = [];
  constructor(boxes: readonly StationBox[]) {
    for (const b of boxes) this.add(b);
  }
  add(b: StationBox): void {
    const [min, max] = boxExtent(b);
    if (max[1]! < 0.02) return;
    // the deck itself, its trim and painted lines: what an item stands on
    const flat = (b.material === "platform" || b.material === "edge" || b.material === "safety")
      && max[1]! >= PLATFORM_HEIGHT - 0.15 && min[1]! < PLATFORM_HEIGHT + 0.3 && !b.rotX && !b.rotZ;
    if (flat) return;
    this.taken.push({ x0: min[0]!, x1: max[0]!, z0: min[2]!, z1: max[2]!, y: min[1]! });
  }
  /** Whether a footprint across [x0, x1] has a side within `tol` of the plane z. */
  sideNear(x0: number, x1: number, z: number, tol: number): boolean {
    return this.taken.some((t) => Math.min(t.x1, x1) > Math.max(t.x0, x0) && (Math.abs(t.z0 - z) < tol || Math.abs(t.z1 - z) < tol));
  }
  /** Whether nothing reaches below `top` over the spot grown by `margin`. */
  free(s: Spot, top: number, margin = 0.25): boolean {
    return !this.taken.some((t) => t.y < top + 0.15
      && Math.min(t.x1, s.x1 + margin) > Math.max(t.x0, s.x0 - margin)
      && Math.min(t.z1, s.z1 + margin) > Math.max(t.z0, s.z0 - margin));
  }
}

/** A box's extent in the station frame (a plain box from its corners, a shape from its mesh). */
function boxExtent(b: StationBox): [number[], number[]] {
  if (b.shape) return stationBoxBounds(b);
  const cz = Math.cos(b.rotZ ?? 0), sz = Math.sin(b.rotZ ?? 0);
  const cx = Math.cos(b.rotX ?? 0), sx = Math.sin(b.rotX ?? 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const dx of [-1, 1]) for (const dy of [-1, 1]) for (const dz of [-1, 1]) {
    let x = (dx * b.sx) / 2, y = (dy * b.sy) / 2, z = (dz * b.sz) / 2;
    [x, y] = [x * cz - y * sz, x * sz + y * cz];
    [y, z] = [y * cx - z * sx, y * sx + z * cx];
    const p = [b.cx + x, b.cy + y, b.cz + z];
    for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i]!, p[i]!); max[i] = Math.max(max[i]!, p[i]!); }
  }
  return [min, max];
}

// A 3 x 5 block font for the sector letters and track numbers.
const GLYPHS: Record<string, string[]> = {
  "0": ["###", "#.#", "#.#", "#.#", "###"],
  "1": [".#.", "##.", ".#.", ".#.", "###"],
  "2": ["###", "..#", "###", "#..", "###"],
  "3": ["###", "..#", ".##", "..#", "###"],
  "4": ["#.#", "#.#", "###", "..#", "..#"],
  "5": ["###", "#..", "###", "..#", "###"],
  "6": ["###", "#..", "###", "#.#", "###"],
  "7": ["###", "..#", "..#", ".#.", ".#."],
  "8": ["###", "#.#", "###", "#.#", "###"],
  "9": ["###", "#.#", "###", "..#", "###"],
  A: [".#.", "#.#", "###", "#.#", "#.#"],
  B: ["##.", "#.#", "##.", "#.#", "##."],
  C: ["###", "#..", "#..", "#..", "###"],
  D: ["##.", "#.#", "#.#", "#.#", "##."],
};

/** A glyph's cells as rectangles (column, row from the top, width, height): runs merged across, then down. */
function glyphRects(ch: string): Array<[number, number, number, number]> {
  const rows = GLYPHS[ch] ?? GLYPHS["0"]!;
  const runs: Array<[number, number, number, number]> = [];
  rows.forEach((row, r) => {
    let c = 0;
    while (c < 3) {
      if (row[c] !== "#") { c++; continue; }
      let e = c;
      while (e + 1 < 3 && row[e + 1] === "#") e++;
      const ai = runs.findIndex((q) => q[0] === c && q[2] === e - c + 1 && q[1] + q[3] === r);
      if (ai >= 0) { const q = runs[ai]!; runs[ai] = [q[0], q[1], q[2], q[3] + 1]; }
      else runs.push([c, r, e - c + 1, 1]);
      c = e + 1;
    }
  });
  return runs;
}

/**
 * `text` in block letters on both faces of a panel thin in Z at (cx, cy, cz), `cell`
 * studs a cell, each face reading from its own side.
 */
function pushLettering(boxes: StationBox[], text: string, cx: number, cy: number, cz: number, faceHalf: number, cell: number): void {
  const chars = [...text];
  const width = chars.length * 3 * cell + (chars.length - 1) * cell;
  for (const n of [-1, 1]) {
    chars.forEach((ch, i) => {
      for (const [c, r, w, h] of glyphRects(ch)) {
        // along the reading direction: +x seen from +z, -x seen from -z
        const u = -width / 2 + i * 4 * cell + (c + w / 2) * cell;
        boxes.push({ cx: cx + n * u, cy: cy + (2.5 - r - h / 2) * cell, cz: cz + n * (faceHalf + 0.015), sx: w * cell, sy: h * cell, sz: 0.05, color: LETTER_COLOR, material: "sign" });
      }
    });
  }
}

/** A litter bin: a round body under a lid. */
function pushBin(boxes: StationBox[], x: number, z: number): void {
  boxes.push({ shape: "cylinder", sides: 6, cx: x, cy: PLATFORM_HEIGHT + 0.47, cz: z, sx: 0.55, sy: 0.94, sz: 0.55, color: STEEL_DARK, material: "steel" });
  boxes.push({ shape: "cylinder", sides: 6, cx: x, cy: PLATFORM_HEIGHT + 0.98, cz: z, sx: 0.7, sy: 0.08, sz: 0.7, color: LID_COLOR, material: "steel" });
}

/**
 * A standing item: its footprint half sizes, its height, and what it draws at (x, z)
 * facing `f` (+-1 in X); `base`, when smaller than `hx`, is the half width of what
 * stands below head height (a sign's post under its wider panel), which must stay in
 * the furniture strip.
 */
interface Item { hx: number; hz: number; top: number; base?: number; draw: (boxes: StationBox[], x: number, z: number, f: number) => void }

/** A machine's other sides: a service door on its back and a vent low in each end (`hx`, `hz`: the case's half sizes). */
function pushMachineBack(boxes: StationBox[], x: number, z: number, f: number, hx: number, hz: number): void {
  boxes.push({ cx: x - f * (hx + PANEL_OUT - 0.02), cy: PLATFORM_HEIGHT + 1.4, cz: z, sx: 0.04, sy: 1.9, sz: 2 * hz - 0.24, color: LID_COLOR, material: "steel" });
  for (const e of [-1, 1]) boxes.push({ cx: x, cy: PLATFORM_HEIGHT + 0.62, cz: z + e * (hz + PANEL_OUT - 0.02), sx: 2 * hx - 0.24, sy: 0.4, sz: 0.04, color: STEEL_DARK, material: "steel" });
}

const ITEMS: Record<string, Item> = {
  ticket: {
    hx: 0.65, hz: 0.65, top: 2.8,
    draw: (boxes, x, z, f) => {
      boxes.push({ cx: x, cy: PLATFORM_HEIGHT + 1.3, cz: z, sx: 0.75, sy: 2.6, sz: 1.2, color: MACHINE_BLUE, material: "steel" });
      boxes.push({ cx: x + f * (0.375 + PANEL_OUT - 0.02), cy: PLATFORM_HEIGHT + 1.85, cz: z, sx: 0.04, sy: 0.6, sz: 0.8, color: SCREEN_COLOR, material: "light" });
      boxes.push({ cx: x + f * 0.5, cy: PLATFORM_HEIGHT + 1.3, cz: z, sx: 0.38, sy: 0.1, sz: 0.9, color: STEEL_DARK, material: "steel" });
      boxes.push({ cx: x + f * (0.375 + PANEL_OUT - 0.02), cy: PLATFORM_HEIGHT + 2.35, cz: z, sx: 0.04, sy: 0.28, sz: 1.0, color: POSTER_COLOR, material: "light" });
      boxes.push({ cx: x + f * 0.12, cy: PLATFORM_HEIGHT + 2.66, cz: z, sx: 1.05, sy: 0.12, sz: 1.32, color: STEEL_DARK, material: "steel" });
      // a dark plinth, a keypad beside the ledge, the service door behind and vents in the sides
      boxes.push({ cx: x, cy: PLATFORM_HEIGHT + 0.12, cz: z, sx: 0.9, sy: 0.24, sz: 1.28, color: STEEL_DARK, material: "steel" });
      boxes.push({ cx: x + f * (0.375 + PANEL_OUT - 0.02), cy: PLATFORM_HEIGHT + 1.46, cz: z + 0.34, sx: 0.04, sy: 0.12, sz: 0.24, color: LID_COLOR, material: "steel" });
      pushMachineBack(boxes, x, z, f, 0.375, 0.6);
    },
  },
  validator: {
    hx: 0.25, hz: 0.25, top: 2.0,
    draw: (boxes, x, z, f) => {
      boxes.push({ shape: "cylinder", sides: 6, cx: x, cy: PLATFORM_HEIGHT + 0.8, cz: z, sx: 0.16, sy: 1.6, sz: 0.16, color: STEEL_DARK, material: "steel" });
      boxes.push({ cx: x, cy: PLATFORM_HEIGHT + 1.78, cz: z, sx: 0.3, sy: 0.42, sz: 0.28, color: VALIDATOR_YELLOW, material: "steel" });
      boxes.push({ cx: x + f * 0.16, cy: PLATFORM_HEIGHT + 1.84, cz: z, sx: 0.03, sy: 0.14, sz: 0.16, color: SCREEN_COLOR, material: "light" });
    },
  },
  pillar: {
    hx: 0.45, hz: 0.45, top: 3.3,
    draw: (boxes, x, z) => {
      boxes.push({ shape: "cylinder", sides: 12, cx: x, cy: PLATFORM_HEIGHT + 1.4, cz: z, sx: 0.8, sy: 2.8, sz: 0.8, color: STEEL_DARK, material: "steel" });
      for (const n of [-1, 1]) boxes.push({ cx: x + n * 0.41, cy: PLATFORM_HEIGHT + 1.7, cz: z, sx: 0.04, sy: 1.4, sz: 0.46, color: POSTER_COLOR, material: "light" });
      boxes.push({ shape: "dome", sides: 8, cx: x, cy: PLATFORM_HEIGHT + 3.0, cz: z, sx: 0.86, sy: 0.4, sz: 0.86, color: MACHINE_BLUE, material: "steel" });
    },
  },
  timetable: {
    hx: 0.2, hz: 0.85, top: 2.5,
    draw: (boxes, x, z) => {
      for (const e of [-1, 1]) boxes.push({ shape: "cylinder", sides: 6, cx: x, cy: PLATFORM_HEIGHT + 1.1, cz: z + e * 0.72, sx: 0.1, sy: 2.2, sz: 0.1, color: STEEL_DARK, material: "steel" });
      boxes.push({ cx: x, cy: PLATFORM_HEIGHT + 1.6, cz: z, sx: 0.2, sy: 1.3, sz: 1.34, color: STEEL_DARK, material: "steel" });
      for (const n of [-1, 1]) boxes.push({ cx: x + n * 0.105, cy: PLATFORM_HEIGHT + 1.6, cz: z, sx: 0.02, sy: 1.1, sz: 1.16, color: POSTER_COLOR, material: "light" });
    },
  },
  vending: {
    hx: 0.55, hz: 0.6, top: 2.8,
    draw: (boxes, x, z, f) => {
      boxes.push({ cx: x, cy: PLATFORM_HEIGHT + 1.3, cz: z, sx: 0.8, sy: 2.6, sz: 1.1, color: VENDING_RED, material: "steel" });
      boxes.push({ cx: x + f * (0.4 + PANEL_OUT - 0.02), cy: PLATFORM_HEIGHT + 1.6, cz: z - 0.12, sx: 0.04, sy: 1.6, sz: 0.7, color: POSTER_COLOR, material: "light" });
      boxes.push({ cx: x + f * (0.4 + 12.25 * STEP), cy: PLATFORM_HEIGHT + 0.45, cz: z - 0.12, sx: 24.5 * STEP, sy: 0.25, sz: 0.6, color: STEEL_DARK, material: "steel" });
      boxes.push({ cx: x + f * (0.4 + PANEL_OUT - 0.02), cy: PLATFORM_HEIGHT + 1.5, cz: z + 0.38, sx: 0.04, sy: 0.5, sz: 0.2, color: STEEL_DARK, material: "steel" });
      // two shelves across the lit front, the lit fascia, the plinth, and the back
      for (const y of [1.35, 1.85]) boxes.push({ cx: x + f * (0.4 + PANEL_OUT + 0.02), cy: PLATFORM_HEIGHT + y, cz: z - 0.12, sx: 0.06, sy: 0.05, sz: 0.66, color: STEEL_DARK, material: "steel" });
      boxes.push({ cx: x + f * 0.04, cy: PLATFORM_HEIGHT + 2.65, cz: z, sx: 1.02, sy: 0.14, sz: 1.2, color: STEEL_DARK, material: "steel" });
      boxes.push({ cx: x, cy: PLATFORM_HEIGHT + 0.12, cz: z, sx: 0.95, sy: 0.24, sz: 1.2, color: STEEL_DARK, material: "steel" });
      pushMachineBack(boxes, x, z, f, 0.4, 0.55);
    },
  },
  bin: {
    hx: 0.32, hz: 0.32, top: 1.1,
    draw: (boxes, x, z) => pushBin(boxes, x, z),
  },
  // a pole with a loudspeaker and a camera on a bracket
  service: {
    hx: 0.6, hz: 0.6, top: 4.3,
    draw: (boxes, x, z, f) => {
      boxes.push({ shape: "cylinder", sides: 6, cx: x, cy: PLATFORM_HEIGHT + 2.1, cz: z, sx: 0.16, sy: 4.2, sz: 0.16, color: STEEL_DARK, material: "steel" });
      boxes.push({ cx: x, cy: PLATFORM_HEIGHT + 3.55, cz: z + 0.2, sx: 0.3, sy: 0.34, sz: 0.3, color: LID_COLOR, material: "steel" });
      boxes.push({ shape: "bar", from: [x, PLATFORM_HEIGHT + 3.95, z], to: [x + f * 0.45, PLATFORM_HEIGHT + 3.95, z], cx: x + f * 0.22, cy: PLATFORM_HEIGHT + 3.95, cz: z, sx: 0.08, sy: 0.08, sz: 0.45, color: STEEL_DARK, material: "steel" });
      boxes.push({ cx: x + f * 0.5, cy: PLATFORM_HEIGHT + 3.82, cz: z, sx: 0.42, sy: 0.22, sz: 0.24, color: STEEL_WHITE, material: "steel" });
    },
  },
  // the lamp of an open platform: a round post, a bracket arm and a lantern
  lamp: {
    hx: 0.4, hz: 0.4, top: 5.6,
    draw: (boxes, x, z, f) => {
      boxes.push({ shape: "cylinder", sides: 8, cx: x, cy: PLATFORM_HEIGHT + 0.25, cz: z, sx: 0.42, sy: 0.5, sz: 0.42, color: STEEL_DARK, material: "steel" });
      boxes.push({ shape: "cylinder", sides: 8, cx: x, cy: PLATFORM_HEIGHT + 2.7, cz: z, sx: 0.2, sy: 5.4, sz: 0.2, color: STEEL_DARK, material: "steel" });
      boxes.push({ shape: "bar", from: [x, PLATFORM_HEIGHT + 5.2, z], to: [x + f * 1.1, PLATFORM_HEIGHT + 5.35, z], cx: x + f * 0.55, cy: PLATFORM_HEIGHT + 5.27, cz: z, sx: 0.1, sy: 0.1, sz: 1.1, color: STEEL_DARK, material: "steel" });
      boxes.push({ cx: x + f * 1.25, cy: PLATFORM_HEIGHT + 5.3, cz: z, sx: 0.5, sy: 0.22, sz: 0.9, color: STEEL_DARK, material: "steel" });
      boxes.push({ cx: x + f * 1.25, cy: PLATFORM_HEIGHT + 5.16, cz: z, sx: 0.4, sy: 0.06, sz: 0.78, color: LIGHT_COLOR, material: "light" });
    },
  },
};

/** The clusters of furniture along a band, in turn. */
const CLUSTERS: string[][] = [["ticket", "validator", "bin"], ["pillar", "bin"], ["timetable", "vending"], ["timetable", "bin"]];

/** A sector or track sign: a post and a panel reading along the platform, lettered on both faces. */
function signItem(text: string): Item {
  const w = Math.max(0.9, text.length * 0.55 + 0.35);
  return {
    hx: w / 2, hz: 0.2, top: 3.75, base: 0.12,
    draw: (boxes, x, z) => {
      boxes.push({ shape: "cylinder", sides: 6, cx: x, cy: PLATFORM_HEIGHT + 1.45, cz: z, sx: 0.14, sy: 2.9, sz: 0.14, color: STEEL_DARK, material: "steel" });
      boxes.push({ cx: x, cy: PLATFORM_HEIGHT + 3.3, cz: z, sx: w, sy: 0.9, sz: 0.12, color: SIGN_COLOR, material: "sign" });
      pushLettering(boxes, text, x, PLATFORM_HEIGHT + 3.3, z, 0.06, 0.13);
    },
  };
}

/**
 * A glass lift beside a stairwell: at the well's closed end, its door away from the
 * stair, or - where a pier or a support stands there - the nearest free spot further
 * along the strip, either way.
 */
function pushLift(boxes: StationBox[], floor: Floor, wl: DeckWell, zLim: number): void {
  const x0 = wl.x0, x1 = wl.x1;
  const top = 3.4;
  const d = LIFT_DEPTH;
  const ends: number[] = [wl.z0 - LIFT_GAP];
  for (let k = 1; k <= 8; k++) ends.push(wl.z0 - LIFT_GAP - k * 1.5, wl.z1 + WELL_ENTRY + 0.4 + d + (k - 1) * 1.5);
  const z1 = ends.find((e) => Math.abs(e) <= zLim && Math.abs(e - d) <= zLim && floor.free({ x0, x1, z0: e - d, z1: e }, top, 0.15));
  if (z1 === undefined) return;
  const z0 = z1 - d;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0;
  const y0 = PLATFORM_HEIGHT, y1 = PLATFORM_HEIGHT + top - 0.2, cy = (y0 + y1) / 2;
  for (const x of [x0, x1]) for (const z of [z0, z1]) boxes.push({ cx: x, cy, cz: z, sx: 0.14, sy: y1 - y0, sz: 0.14, color: STEEL_DARK, material: "steel" });
  for (const x of [x0, x1]) boxes.push({ cx: x, cy, cz, sx: 0.06, sy: y1 - y0 - 0.1, sz: d - 0.14, color: GLASS_COLOR, material: "glass" });
  for (const z of [z0, z1]) boxes.push({ cx, cy, cz: z, sx: w - 0.14, sy: y1 - y0 - 0.1, sz: 0.06, color: GLASS_COLOR, material: "glass" });
  // the door frame on the -Z face, and the call button
  for (const e of [-1, 1]) boxes.push({ cx: cx + e * 0.62, cy: y0 + 1.25, cz: z0 - 0.06, sx: 0.12, sy: 2.5, sz: 0.1, color: STEEL_WHITE, material: "steel" });
  boxes.push({ cx, cy: y0 + 2.56, cz: z0 - 0.06, sx: 1.36, sy: 0.14, sz: 0.1, color: STEEL_WHITE, material: "steel" });
  boxes.push({ cx: cx + 0.95, cy: y0 + 1.2, cz: z0 - 0.06, sx: 0.12, sy: 0.18, sz: 0.06, color: SCREEN_COLOR, material: "light" });
  // the roof and machine head, the cab inside with its ceiling light
  boxes.push({ cx, cy: y1 + 0.1, cz, sx: w + 0.2, sy: 0.2, sz: d + 0.2, color: STEEL_DARK, material: "steel" });
  boxes.push({ cx, cy: y0 + 1.15, cz, sx: Math.min(1.7, w - 0.6), sy: 2.3, sz: d - 0.5, color: CAB_COLOR, material: "steel" });
  boxes.push({ cx, cy: y0 + 2.33, cz, sx: Math.min(1.2, w - 1.0), sy: 0.06, sz: d - 1.0, color: LIGHT_COLOR, material: "light" });
  floor.add({ cx, cy: y0 + top / 2, cz, sx: w + 0.2, sy: top, sz: d + 0.2, color: STEEL_DARK, material: "steel" });
}

function pushPassengerKit(boxes: StationBox[], type: string, length: number, layout: StationLayout): void {
  const floor = new Floor(boxes);
  const ramp = RAMPED.has(type) ? RAMP_LENGTH : 0;
  const deckHalf = length / 2 - ramp;
  const zLim = length / 2 - endInset(type) - 1.2;
  const wells = WELLS.get(boxes) ?? [];
  const notches = NOTCHES.get(boxes) ?? [];
  const holes = [...wells, ...notches];
  const inWell = (x0: number, x1: number, z0: number, z1: number): boolean =>
    holes.some((w) => Math.min(w.x1 + 0.3, x1) > Math.max(w.x0 - 0.3, x0) && Math.min(w.z1 + 0.3, z1) > Math.max(w.z0 - 0.3, z0));
  const tracks = railRowOffsets(layout);
  const bands = deckBands(layout, false);
  const kit: StationBox[] = [];
  const joints: Array<() => void> = [];

  // a stairwell's opening and a crossing's notch are taken, the passage beyond a
  // flight's foot too (nothing below the deck marks it)
  for (const h of holes) floor.add({ cx: (h.x0 + h.x1) / 2, cy: PLATFORM_HEIGHT, cz: (h.z0 + h.z1) / 2, sx: h.x1 - h.x0, sy: 4, sz: h.z1 - h.z0, color: STEEL_DARK, material: "steel" });
  // keep every way in free: across the strip at the head of a stairwell and at both
  // ends of a stair tower, where a passenger walks in from the lane
  for (const p of PORTALS.get(boxes) ?? []) {
    if (p.kind === "door") continue;
    const band = bands.find((b) => b.row.index === p.row);
    const strip = band && stripOf(type, band);
    if (!strip) continue;
    floor.add({ cx: (strip.x0 + strip.x1) / 2, cy: PLATFORM_HEIGHT + 2, cz: p.z, sx: strip.x1 - strip.x0 + 0.4, sy: 4, sz: 1.3, color: STEEL_DARK, material: "steel" });
  }

  /** Places `item` near (x, z) in the strip [lo, hi] x [-zLim, zLim], facing toward the nearer track edge. */
  const place = (item: Item, x: number, z: number, lo: number, hi: number, faceTo: number): boolean => {
    const base = Math.min(item.base ?? item.hx, item.hx);
    if (hi - lo < 2 * base) return false;
    for (const dz of [0, 1.5, -1.5, 3, -3, 4.5, -4.5]) {
      for (const dx of [0, 1.2, -1.2, 2.4, -2.4]) {
        const px = Math.max(lo + base, Math.min(hi - base, x + dx)), pz = z + dz;
        if (Math.abs(pz) + item.hz > zLim) continue;
        const spot = { x0: px - item.hx, x1: px + item.hx, z0: pz - item.hz, z1: pz + item.hz };
        if (!floor.free(spot, PLATFORM_HEIGHT + item.top)) continue;
        const before = kit.length;
        item.draw(kit, px, pz, faceTo >= px ? 1 : -1);
        for (let i = before; i < kit.length; i++) floor.add(kit[i]!);
        floor.add({ cx: px, cy: PLATFORM_HEIGHT + item.top / 2, cz: pz, sx: 2 * item.hx, sy: item.top, sz: 2 * item.hz, color: STEEL_DARK, material: "steel" });
        return true;
      }
    }
    return false;
  };

  // the lifts first: they belong beside their stairs
  for (const wl of wells) if (!wl.narrow) pushLift(kit, floor, wl, zLim);

  bands.forEach((band, bandIndex) => {
    if (band.row.type !== "platform" && band.row.type !== "island") return;
    const w = band.maxX - band.minX;
    if (w < 2.4) return;
    // --- the surface and edges ---
    for (const side of [-1, 1]) {
      const track = side < 0 ? band.edgeLeft : band.edgeRight;
      const edge = side < 0 ? band.minX : band.maxX;
      if (track) {
        const cuts = edgeHoles(band, notches.filter((n) => n.row === band.row.index), side, 1.5);
        for (const [z0, z1] of splitRuns(-deckHalf + 1, deckHalf - 1, cuts)) {
          kit.push({ cx: edge - side * 0.95, cy: PLATFORM_HEIGHT + MARK_TACTILE - 0.035, cz: (z0 + z1) / 2, sx: 0.5, sy: 0.07, sz: z1 - z0, color: TACTILE_COLOR, material: "safety" });
        }
        // the raised coping along the edge (nothing may stand out over the ballast)
        for (const [z0, z1] of splitRuns(-deckHalf - DECK_INSET, deckHalf + DECK_INSET, cuts)) {
          kit.push({ cx: edge - side * 0.21, cy: PLATFORM_HEIGHT + MARK_LIP - 0.05, cz: (z0 + z1) / 2, sx: 0.42, sy: 0.1, sz: z1 - z0, color: EDGE_COLOR, material: "edge" });
        }
      } else if (w > 3) {
        // drainage gratings along the back of an outer platform
        for (let z = -deckHalf + 6; z <= deckHalf - 6; z += 12) {
          const gx = edge - side * 0.95;
          if (!inWell(gx - 0.3, gx + 0.3, z - 0.6, z + 0.6)) kit.push({ cx: gx, cy: PLATFORM_HEIGHT + MARK_GRATE - 0.015, cz: z, sx: 0.5, sy: 0.03, sz: 1.2, color: PASSAGE_DARK, material: "steel" });
        }
      }
    }
    // paving joints across the band, every 6 studs, broken at the stairwells: laid
    // when every standing item is placed, so none ends in a joint's plane
    joints.push(() => {
      // (clear of the gratings along a back edge)
      const jx0 = band.minX + (band.edgeLeft ? 1.25 : 1.4), jx1 = band.maxX - (band.edgeRight ? 1.25 : 1.4);
      if (jx1 - jx0 > 0.5) {
        for (let z0 = -Math.floor(deckHalf / 6) * 6 + 6; z0 < deckHalf - 1; z0 += 6) {
          // a joint whose sides would lie in the plane of a part standing on it moves along
          // (the game draws them flush: they would flicker)
          let z = z0;
          while (floor.sideNear(jx0, jx1, z - 0.03, 0.02) || floor.sideNear(jx0, jx1, z + 0.03, 0.02)) z += 0.05;
          if (inWell(jx0, jx1, z - 0.05, z + 0.05)) continue;
          kit.push({ cx: (jx0 + jx1) / 2, cy: PLATFORM_HEIGHT + MARK_JOINT - 0.011, cz: z, sx: jx1 - jx0, sy: 0.022, sz: 0.06, color: JOINT_COLOR, material: "edge" });
        }
      }
    });
    // --- standing items, in the furniture strip ---
    const strip = stripOf(type, band);
    if (!strip) return;
    const lo = strip.x0, hi = strip.x1;
    if (hi - lo < 0.8) return;
    const mid = strip.dir === 0 ? strip.line : (lo + hi) / 2;
    const nearestTrack = (x: number): number => tracks.reduce((a, t) => (Math.abs(t - x) < Math.abs(a - x) ? t : a), tracks[0] ?? x + 1);
    // sector letters along the platform, and the track numbers at its middle
    // (a short platform has no sectors)
    const sectors = length >= 80 ? 4 : 0;
    for (let i = 0; i < sectors; i++) {
      const z = -length / 2 + ((i + 0.5) * length) / sectors;
      place(signItem("ABCD"[i]!), mid, z, lo, hi, nearestTrack(mid));
    }
    const served = tracks.map((t, i) => ({ t, n: i + 1 })).filter(({ t }) => Math.abs(t - band.centerX) < w / 2 + RAIL_ROW_WIDTH / 2 + 0.01);
    if (served.length) place(signItem(served.map((s) => s.n).join("")), mid, length < 80 ? length / 8 : length / 16, lo, hi, nearestTrack(mid));
    // furniture clusters every 20 studs, offset per band so neighbours differ
    let slot = bandIndex;
    for (let z = -zLim + 7; z <= zLim - 4; z += 20) {
      const cluster = CLUSTERS[slot % CLUSTERS.length]!;
      let dz = 0;
      for (const name of cluster) {
        const item = ITEMS[name]!;
        place(item, mid, z + dz, lo, hi, nearestTrack(mid));
        dz += 2 * item.hz + 0.9;
      }
      slot++;
    }
    // loudspeaker and camera poles
    for (let z = -zLim + 15; z <= zLim - 2; z += 30) place(ITEMS.service!, mid, z, lo, hi, nearestTrack(mid));
    // lamps along an open platform
    if (type === "platforms_only") {
      for (let z = -zLim + 3; z <= zLim; z += 16) place(ITEMS.lamp!, mid, z, lo, hi, nearestTrack(mid));
    }
  });
  for (const lay of joints) lay();
  boxes.push(...kit);
}
