// The city wall types' site previews (docs/models/city-walls.md, docs/models/previews.md):
// one page per type, built by the cityWall set's own module - the code the game runs -
// on a fixed piece of wall over rolling ground: an L-shaped run from a free end through
// a gate where a road or railway crosses it, past an interval tower, round a corner and
// on to a second free end. Towers stand where the game would stand them from the type's
// tower rules (`towerRules`), and every stretch between them is trimmed as the game trims
// it (by the tower's half-size, by the opening and the gate's reach), so the page shows
// the type as a player meets it.

import { resolveParams, type ParamSpec, type ParamValues } from "../design.ts";
import type { MeshBuilder } from "../meshBuilder.ts";
import type { SurfaceId } from "../surfaces.ts";
import * as cityWall from "../sets/cityWall.ts";
import { Sketch, face, type Rgb, type V } from "./sketch.ts";

// The crossing the gate serves is the world's (the way a player lays through the wall),
// so it is a preview parameter: the opening's width and headroom are the game's.
const CROSSINGS: Record<string, { width: number; clearance: number; rail: number }> = {
  road: { width: 10, clearance: 9, rail: 0 },
  rail: { width: 10, clearance: 15, rail: 1 },
  double: { width: 18, clearance: 15, rail: 2 },
};
export const CITY_WALL_FIXTURE: ParamSpec[] = [
  {
    name: "crossing", title: "Gate for", default: "road", preview: true,
    values: [{ value: "road", title: "Road" }, { value: "rail", title: "Railway" }, { value: "double", title: "Two tracks" }],
  },
];

/** A type's page parameters: what a player picks for a wall of that type, then the fixture. */
export function cityWallParams(type: string): ParamSpec[] {
  return [...(cityWall.TYPE_PARAMS[type] ?? []).map((p): ParamSpec => ({ name: p.name, title: p.title, default: p.default, values: p.values.map((v) => ({ ...v })) })), ...CITY_WALL_FIXTURE];
}

// The ground: gentle rolling hills.
const groundAt = (x: number, z: number): number => 1.4 * Math.sin(x / 19) + 0.7 * Math.sin(z / 11 + 0.6);
// The wall's path: from a free end along +x, a corner, then along +z to a second free end;
// the way crosses the first leg at GATE_AT studs from the start.
const FULL_PATH: Array<[number, number]> = [[-48, 0], [40, 0], [40, 36]];
const FULL_GATE_AT = 30;
const SAMPLE = 2;

interface Stop { d: number; kind: "end" | "tower" | "gate" | "corner"; role?: cityWall.TowerRole }

// A type without towers (a low garden wall) stands on the run at half the size, so the
// page is not all grass.
interface Fix { path: Array<[number, number]>; gateAt: number; cornerAt: number; length: number }
function fixOf(type: string): Fix {
  const k = cityWall.TYPE_META[type]?.towers === false ? 0.5 : 1;
  const path = FULL_PATH.map(([x, z]): [number, number] => [x * k, z * k]);
  const legs = path.slice(1).map(([x, z], i) => Math.hypot(x - path[i]![0], z - path[i]![1]));
  return { path, gateAt: FULL_GATE_AT * k, cornerAt: legs[0]!, length: legs.reduce((a, b) => a + b, 0) };
}
function pathPoint(f: Fix, d: number): { x: number; z: number; yaw: number } {
  const PATH = f.path;
  let rest = d;
  for (let i = 0; i < PATH.length - 1; i++) {
    const [ax, az] = PATH[i]!, [bx, bz] = PATH[i + 1]!;
    const len = Math.hypot(bx - ax, bz - az);
    if (rest <= len || i === PATH.length - 2) {
      const t = Math.max(0, Math.min(1, rest / len));
      return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, yaw: Math.atan2(bx - ax, bz - az) };
    }
    rest -= len;
  }
  return { x: PATH[0]![0], z: PATH[0]![1], yaw: 0 };
}

/** The lowest ground under a square `half` either side of (x, z), turned `yaw`. */
function lowUnder(x: number, z: number, yaw: number, half: number, across = half): number {
  let low = groundAt(x, z);
  for (const a of [-half, 0, half]) for (const u of [-across, 0, across]) {
    low = Math.min(low, groundAt(x + a * Math.sin(yaw) + u * Math.cos(yaw), z + a * Math.cos(yaw) - u * Math.sin(yaw)));
  }
  return low;
}

/** Every piece the module draws for the fixture, at one level of detail. */
function fixture(values: ParamValues | undefined, type: string, detail: cityWall.WallDetail): cityWall.WallBox[] {
  const p = resolveParams(cityWallParams(type), values) as Record<string, string>;
  const params = Object.fromEntries((cityWall.TYPE_PARAMS[type] ?? []).map((q) => [q.name, p[q.name]!]));
  const meta = cityWall.TYPE_META[type]!;
  const rules = cityWall.towerRules(type, params);
  const crossing = CROSSINGS[p.crossing!]!;
  const width = Math.min(crossing.width, meta.gateMaxWidth);
  const f = fixOf(type), GATE_AT = f.gateAt, CORNER_AT = f.cornerAt, LENGTH = f.length;
  // the fixed points the game stops a run at, then interval towers so no gap exceeds the spacing
  const fixed: Stop[] = [
    { d: 0, kind: rules.endTowers ? "tower" : "end", role: "end" },
    { d: GATE_AT, kind: "gate" },
    { d: CORNER_AT, kind: rules.junctionTowers ? "tower" : "corner", role: "corner" },
    { d: LENGTH, kind: rules.endTowers ? "tower" : "end", role: "end" },
  ];
  const stops: Stop[] = [];
  const isFixed = (s: Stop): boolean => s.kind !== "corner";
  const anchors = fixed.filter(isFixed);
  anchors.forEach((s, i) => {
    stops.push(s);
    const next = anchors[i + 1];
    if (!next || rules.spacing === null) return;
    const n = Math.ceil((next.d - s.d) / rules.spacing);
    for (let k = 1; k < n; k++) stops.push({ d: s.d + ((next.d - s.d) * k) / n, kind: "tower", role: "interval" });
  });
  const out: cityWall.WallBox[] = [];
  const reach = (s: Stop): number => (s.kind === "tower" ? meta.towerHalf : s.kind === "gate" ? width / 2 + meta.gateExtra : 0);
  for (let i = 0; i + 1 < stops.length; i++) {
    const a = stops[i]!, b = stops[i + 1]!;
    const from = a.d + reach(a), to = b.d - reach(b);
    if (to - from < 0.1) continue;
    const ds: number[] = [];
    for (let d = from; d < to - 0.5; d += SAMPLE) ds.push(d);
    if (CORNER_AT > from && CORNER_AT < to) ds.push(CORNER_AT);
    ds.push(to);
    ds.sort((x, y) => x - y);
    const stations = ds.map((d): cityWall.WallStation => {
      const q = pathPoint(f, d);
      return { x: q.x, z: q.z, ground: groundAt(q.x, q.z), low: lowUnder(q.x, q.z, q.yaw, 0.5, meta.thickness / 2) };
    });
    out.push(...cityWall.buildCurtain(type, params, stations, { start: a.kind === "end", end: b.kind === "end" }, detail));
  }
  for (const s of stops) {
    if (s.kind === "tower") {
      const q = pathPoint(f, s.d);
      // a corner tower faces along the bend's bisector
      const yaw = s.role === "corner" ? Math.atan2(1, 1) : q.yaw;
      const half = meta.towerHalf;
      out.push(...cityWall.buildTower(type, params, { x: q.x, z: q.z, ground: groundAt(q.x, q.z), low: lowUnder(q.x, q.z, yaw, half), yaw }, s.role!, detail));
    } else if (s.kind === "gate") {
      const q = pathPoint(f, s.d);
      const reachAlong = width / 2 + meta.gateExtra;
      out.push(...cityWall.buildGate(type, params, { x: q.x, z: q.z, ground: groundAt(q.x, q.z), low: lowUnder(q.x, q.z, q.yaw, reachAlong, meta.thickness / 2 + 1.5), yaw: q.yaw }, { width, clearance: crossing.clearance }, detail));
    }
  }
  return out;
}

// --- drawing ---------------------------------------------------------------------------

const KIND: Record<cityWall.WallMaterial, string> = { masonry: "stone", timber: "timber", plaster: "plaster", roof: "roof", metal: "steel", dark: "dark" };
const v3 = (p: cityWall.Vec3): V => [p.x, p.y, p.z];

/** An upright prism or cone (cityWall's `prism`): vertex k at yaw + 2 PI k / sides, at (sin, cos). */
function prism(s: Sketch, mat: string, b: Extract<cityWall.WallBox, { shape: "prism" }>): void {
  s.draw((m) => {
    const e = s.grow(mat);
    const ring = (r: number, y: number): V[] => Array.from({ length: b.sides }, (_, k) => {
      const a = b.yaw + (2 * Math.PI * k) / b.sides;
      return [b.center.x + Math.sin(a) * r, y, b.center.z + Math.cos(a) * r];
    });
    const y0 = b.center.y - e, y1 = b.center.y + b.height + e;
    const lo = ring(b.radius + e, y0);
    const inside: V = [b.center.x, (y0 + y1) / 2, b.center.z];
    const tri = (a: V, c: V, d: V): void => {
      const n = [(c[1] - a[1]) * (d[2] - a[2]) - (c[2] - a[2]) * (d[1] - a[1]), (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]), (c[0] - a[0]) * (d[1] - a[1]) - (c[1] - a[1]) * (d[0] - a[0])];
      const mid = [(a[0] + c[0] + d[0]) / 3 - inside[0], (a[1] + c[1] + d[1]) / 3 - inside[1], (a[2] + c[2] + d[2]) / 3 - inside[2]];
      if (n[0]! * mid[0]! + n[1]! * mid[1]! + n[2]! * mid[2]! >= 0) m.tri(mat, a, c, d);
      else m.tri(mat, d, c, a);
    };
    const fan = (r: V[], centre: V): void => { for (let k = 0; k < r.length; k++) tri(centre, r[k]!, r[(k + 1) % r.length]!); };
    if (b.topRadius > 1e-6) {
      const hi = ring(b.topRadius + e, y1);
      for (let k = 0; k < b.sides; k++) face(m, mat, lo[k]!, lo[(k + 1) % b.sides]!, hi[(k + 1) % b.sides]!, hi[k]!, inside);
      fan(hi, [b.center.x, y1, b.center.z]);
    } else {
      const apex: V = [b.center.x, y1, b.center.z];
      for (let k = 0; k < b.sides; k++) tri(lo[k]!, lo[(k + 1) % b.sides]!, apex);
    }
    fan(lo, [b.center.x, y0, b.center.z]);
  });
}

function draw(s: Sketch, list: readonly cityWall.WallBox[]): void {
  for (const b of list) {
    const mat = s.mat(KIND[b.material], b.color, b.surface as SurfaceId | undefined);
    if (b.shape === "box") s.box(mat, { cx: b.center.x, cy: b.center.y, cz: b.center.z, sx: b.size.x, sy: b.size.y, sz: b.size.z, yaw: b.yaw, topScale: b.topScale });
    else if (b.shape === "span") s.span(mat, v3(b.a), v3(b.b), b.w, b.h);
    // the module's walls span along the game's perpendicular (tz, -tx); the sketch sweeps
    // along (-tz, tx), so the lateral offsets flip on the way in (as the bridges' do)
    else if (b.shape === "wall") s.wall(mat, b.points.map(v3), -b.u1, -b.u0, b.bottoms, b.tops);
    else prism(s, mat, b);
  }
}

const GRASS: Rgb = [118, 142, 86], ROAD: Rgb = [70, 70, 74], BALLAST: Rgb = [150, 142, 128], RAIL: Rgb = [110, 110, 116];
const CELL = 4;

/** The rolling ground under the fixture: a height field, with skirts down to a flat floor. */
function groundExtent(type: string): { GROUND_X: [number, number]; GROUND_Z: [number, number] } {
  const k = cityWall.TYPE_META[type]?.towers === false ? 0.5 : 1;
  return { GROUND_X: [-56 * k, 48 * k], GROUND_Z: [-16 * k, 48 * k] };
}
function drawGround(s: Sketch, type: string): void {
  const { GROUND_X, GROUND_Z } = groundExtent(type);
  const mat = s.mat("ground", GRASS);
  const nx = (GROUND_X[1]! - GROUND_X[0]!) / CELL, nz = (GROUND_Z[1]! - GROUND_Z[0]!) / CELL;
  const at = (i: number, k: number): V => { const x = GROUND_X[0]! + i * CELL, z = GROUND_Z[0]! + k * CELL; return [x, groundAt(x, z) - 0.05, z]; };
  const floor = cityWall.TYPE_META[type]?.towers === false ? -2.5 : -4;
  s.draw((m) => {
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const a = at(i, k), b = at(i + 1, k), c = at(i + 1, k + 1), d = at(i, k + 1);
      face(m, mat, a, b, c, d, [(a[0] + c[0]) / 2, floor, (a[2] + c[2]) / 2]);
    }
    // the skirts round the edge, so the block reads as a slice of land
    const centre: V = [(GROUND_X[0]! + GROUND_X[1]!) / 2, floor + 1, (GROUND_Z[0]! + GROUND_Z[1]!) / 2];
    const edge = (p: V, q: V): void => face(m, mat, p, q, [q[0], floor, q[2]], [p[0], floor, p[2]], centre);
    for (let i = 0; i < nx; i++) { edge(at(i, 0), at(i + 1, 0)); edge(at(i, nz), at(i + 1, nz)); }
    for (let k = 0; k < nz; k++) { edge(at(0, k), at(0, k + 1)); edge(at(nx, k), at(nx, k + 1)); }
  });
}

/** The way through the gate: a road, or one or two tracks on ballast, running across the wall. */
function drawCrossing(s: Sketch, values: ParamValues | undefined, type: string): void {
  const p = resolveParams(cityWallParams(type), values) as Record<string, string>;
  const crossing = CROSSINGS[p.crossing!]!;
  const { GROUND_Z } = groundExtent(type);
  const f = fixOf(type);
  const x = pathPoint(f, f.gateAt).x;
  const zs: number[] = [];
  for (let z = GROUND_Z[0]!; z <= GROUND_Z[1]! + 1e-9; z += SAMPLE) zs.push(z);
  const path = zs.map((z): V => [x, groundAt(x, z), z]);
  const along = (lift0: number, lift1: number): [number[], number[]] => [path.map((q) => q[1] + lift0), path.map((q) => q[1] + lift1)];
  if (!crossing.rail) {
    const [b, t] = along(-0.2, 0.15);
    s.wall(s.mat("pavement", ROAD, "road-asphalt"), path, -4, 4, b, t);
    return;
  }
  const tracks = crossing.rail === 2 ? [-4, 4] : [0];
  const [b, t] = along(-0.2, 0.5);
  s.wall(s.mat("ballast", BALLAST, "rail-ballast"), path, Math.min(...tracks) - 3, Math.max(...tracks) + 3, b, t);
  const rail = s.mat("steel", RAIL);
  for (const c of tracks) for (const side of [-1, 1]) {
    const [rb, rt] = along(0.5, 0.75);
    s.wall(rail, path, c + side * 0.75 - 0.06, c + side * 0.75 + 0.06, rb, rt);
  }
}

export function cityWallPreview(values: ParamValues | undefined, type: string): MeshBuilder {
  const s = new Sketch();
  drawGround(s, type);
  drawCrossing(s, values, type);
  draw(s, fixture(values, type, "high"));
  return s.build("wall");
}
export function cityWallPreviewLod(values: ParamValues | undefined, type: string): MeshBuilder {
  const s = new Sketch();
  draw(s, fixture(values, type, "low"));
  return s.build("wall");
}
/** Any list of wall pieces drawn as the previews draw them. */
export function cityWallMesh(list: readonly cityWall.WallBox[]): MeshBuilder {
  const s = new Sketch();
  draw(s, list);
  return s.build("wall");
}
