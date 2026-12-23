// The mine tub of the animal-drawn rail vehicles (animalRail.ts registers it;
// docs/models/animal-drawn-vehicles.md): a steel pit tub of the kind ponies hauled.
//
// Measured from assets/animal-rail-mine-tub:
//   the end (Lengede, head on; 367 px/m by the 0.9 m rim): the body 1.24 times as wide as deep, its
//   sides upright over the upper 0.65-0.7 of the depth, then turning in on a radius of about 0.26 m
//   to a bottom 0.4 m wide; a flat band 0.045 m deep round the rim; the buffer plate 0.48 m wide, its
//   top a hump 0.24 of the depth up the end, its foot arched; a ring in the draw lug, a hook in the ring;
//   the side (Bottrop, Lengede 1 and 2): the end sheet turned round a small radius to a weld seam 0.09 m
//   from the end, the frame a black plate half a wheel deep, its foot rising to the ends, three rivets at
//   each, a flange along its top; wheels 0.31 m across the flange, wheelbase a third of the length,
//   dished, ribbed, with a round boss 0.4 of the wheel; two slanting handles over dents (Bottrop).
//
// The prototype's gauge is 600 mm. The game has one track (docs/models/loading-gauge.md), so the
// frame plates are set out under the body's sides, as far as they go without showing a deck beside
// it, and stout axle housings on gussets fill the rest of the way to the standard-gauge wheels.
//
// Axes as animalRail.ts: metres, +X forward, +Y up, +Z right, the treads on y 0.

import type { MeshBuilder } from "./meshBuilder.ts";
import { grow, chamferedRect, ngon, type MaterialSpec, type Ring, type Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { TAU } from "./characterKit.ts";
import { lodBlock, lodPolygon, lodWheel } from "./lodKit.ts";
import { BULK_LOOKS, LOAD_PALETTE, bulkLoads, orientedFace } from "./loadKit.ts";

export const TUB_PALETTE: Record<string, MaterialSpec> = {
  steel: { color: "#8c9198", metallic: 0.3, roughness: 0.45 },
  wheel: { color: "#242528", metallic: 0.25, roughness: 0.5 },
  tread: { color: "#323336", metallic: 0.3, roughness: 0.45 },
  iron: { color: "#212224", metallic: 0.15, roughness: 0.55 },
  rivet: { color: "#3b3c40", metallic: 0.25, roughness: 0.45 },
  tubSteel: { color: "#5e5956", metallic: 0.2, roughness: 0.55 },
  tubSeam: { color: "#403d3a", metallic: 0.15, roughness: 0.7 },
  tubDent: { color: "#4e4a46", metallic: 0.2, roughness: 0.6 },
  tubInside: { color: "#2b2a28", roughness: 0.9 },
  ...LOAD_PALETTE,
};

/** A mine tub carries what a mine or quarry sends out: coal, iron ore, stone or sand, never grain. */
const MINE_LOOKS = /* @__PURE__ */ BULK_LOOKS.filter((l) => !l.commodities.includes("grain"));

const R = 0.16;
const AXLE_X = 0.26;
const BOTTOM = 0.34;
const TOP = 1.08;
/** The body's half length and half width under the rim band, the band's own. */
const BX = 0.785;
const BZ = 0.436;
const RIM_X = 0.8;
const RIM_Z = 0.45;
const RIM_Y = 1.036;
/** The radius the sides turn in on, and the small one the end sheets turn round. */
const TURN = 0.26;
const CORNER = 0.055;
const SHEET = 0.012;
/** The frame plates, under the body's sides: z in and out; the frame's foot and its ends' foot. */
const PLATE = [0.412, 0.428] as const;
const FLANGE = 0.446;
const FOOT = 0.135;
const END_FOOT = 0.215;
const FRAME_X = 0.782;
/** The buffer plate's face and the draw lug's pin: the team is hitched here. */
const BUFFER_X = 0.842;
export const TUB_HITCH: Vec3 = [0.86, 0.27, 0];
export const TUB_WHEEL_D = 2 * R;

/** The tail of a prism's `sweep` arguments along z. */
const sweepTo = (r: Ring, [z0, z1]: [number, number]): [number, Ring, number] => [z0, r, z1];

/** The body's section (z, y), set in by d: down the right side, round the bottom and up the left. */
function section(d: number, n: number): Ring {
  const r = TURN - d;
  const cz = BZ - TURN;
  const cy = BOTTOM + TURN;
  const out: Ring = [[BZ - d, TOP]];
  for (let i = 0; i <= n; i++) {
    const a = (Math.PI / 2) * (i / n);
    out.push([cz + r * Math.cos(a), cy - r * Math.sin(a)]);
  }
  for (let i = n; i >= 0; i--) {
    const a = (Math.PI / 2) * (i / n);
    out.push([-cz - r * Math.cos(a), cy - r * Math.sin(a)]);
  }
  out.push([-BZ + d, TOP]);
  return out;
}

/** The body's shell, open at the top: the wrapper sheet, turned round `CORNER` into the two end sheets; `inner` faces in. */
function shell(m: MeshBuilder, mat: string, t: number, n: number, corners: number, inner: boolean): void {
  const sg = inner ? -1 : 1;
  const half: Array<[number, number]> = [];
  for (let i = 0; i <= corners; i++) {
    const a = (Math.PI / 2) * (i / corners);
    half.push([BX - t - CORNER + CORNER * Math.sin(a), t + CORNER * (1 - Math.cos(a))]);
  }
  const stations: Array<[number, number]> = [];
  for (let i = corners; i >= 0; i--) stations.push([-half[i]![0], half[i]![1]]);
  for (const h of half) stations.push(h);
  for (let i = 0; i + 1 < stations.length; i++) {
    const [xa, da] = stations[i]!;
    const [xb, db] = stations[i + 1]!;
    const a = section(da, n);
    const b = section(db, n);
    for (let k = 0; k + 1 < a.length; k++) {
      const [p, q, s, u] = [a[k]!, a[k + 1]!, b[k + 1]!, b[k]!];
      // out of the section across its edge, and towards the end round the corner
      const nz = p[1] - q[1];
      const ny = q[0] - p[0];
      const l = Math.hypot(nz, ny);
      orientedFace(m, mat, [xa, p[1], p[0]], [xa, q[1], q[0]], [xb, s[1], s[0]], [xb, u[1], u[0]], [(sg * (db - da)) / (xb - xa), (sg * ny) / l, (sg * nz) / l]);
    }
  }
  const end = section(t + CORNER, n);
  for (const e of [-1, 1]) lodPolygon(m, mat, end.map(([z, y]): Vec3 => [e * (BX - t), y, z]), [e * sg, 0, 0]);
}

/** A rounded rectangle in plan, wound as `ngon` winds. */
function plan(hx: number, hz: number, r: number, n: number): Ring {
  const out: Ring = [];
  const at: Array<[number, number]> = [[hx - r, -hz + r], [-hx + r, -hz + r], [-hx + r, hz - r], [hx - r, hz - r]];
  for (let c = 0; c < 4; c++) for (let i = 0; i <= n; i++) {
    const a = (Math.PI / 2) * (c + i / n);
    out.push([at[c]![0] + r * Math.cos(a), at[c]![1] - r * Math.sin(a)]);
  }
  return out;
}

/** The flat ring between two plans at the height y, facing up or down. */
function annulus(m: MeshBuilder, mat: string, outer: Ring, inner: Ring, y: number, up: number): void {
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    orientedFace(m, mat, [outer[i]![0], y, outer[i]![1]], [outer[j]![0], y, outer[j]![1]], [inner[j]![0], y, inner[j]![1]], [inner[i]![0], y, inner[i]![1]], [0, up, 0]);
  }
}

function tub(m: MeshBuilder): void {
  m.scope("sheets", () => shell(m, "tubSteel", 0, 7, 3, false));
  m.scope("inside", () => shell(m, "tubInside", SHEET, 4, 1, true));
  m.scope("rim band", () => {
    const outer = plan(RIM_X, RIM_Z, 0.07, 4);
    m.loft("tubSteel", outer, RIM_Y, outer, TOP + 0.002, false);
    annulus(m, "tubSteel", outer, plan(BX - 0.01, BZ - 0.01, 0.06, 4), RIM_Y, -1);
    annulus(m, "tubSteel", outer, plan(BX - 0.03, BZ - SHEET - 0.004, 0.05, 4), TOP + 0.002, 1);
  });
  m.scope("weld seams", () => {
    // where the wrapper meets the end sheets, down each side and round to the frame
    const line = section(-0.001, 7).slice(1, 8);
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      const x = e * (BX - 0.09);
      const pts: Vec3[] = [[x, RIM_Y, s * (BZ + 0.001)]];
      for (const [z, y] of line) pts.push([x, y, s * z]);
      for (let i = 0; i + 1 < pts.length; i++) m.rod("tubSeam", pts[i]!, pts[i + 1]!, 0.005, 4, false);
    }
  });
  m.scope("front handles", () => handles(m));
  m.scope("rear handles", () => m.turned(0, () => handles(m)));
}

/** The two slanting grips of one end, drawn at +x, each over a dent for the knuckles. */
function handles(m: MeshBuilder): void {
  for (const s of [-1, 1]) {
    const lo: [number, number] = [0.32, 0.785];
    const hi: [number, number] = [0.145, 0.925];
    // the dent: two shades of ellipse on the sheet
    const cz = (lo[0] + hi[0]) / 2 - 0.012;
    const cy = (lo[1] + hi[1]) / 2 - 0.012;
    for (const [mat, a, b, d] of [["tubDent", 0.066, 0.092, 0.0015], ["tubSeam", 0.044, 0.066, 0.003]] as Array<[string, number, number, number]>) {
      const pts = ngon(16, 1, 0, 0, 0).map(([u, v]): Vec3 => [BX + d, cy + b * v, s * (cz + a * u)]);
      lodPolygon(m, mat, pts, [1, 0, 0]);
    }
    const x = BX + 0.017;
    m.rod("tubSteel", [x, lo[1], s * lo[0]], [x, hi[1], s * hi[0]], 0.012, 8);
    for (const p of [lo, hi]) m.rod("tubSteel", [BX - 0.004, p[1], s * p[0]], [x + 0.004, p[1], s * p[0]], 0.014, 8);
  }
}

/** One wheel on the side s: the flange, the tread, the dished centre with its ribs and holes, the boss. */
function wheel(m: MeshBuilder, x: number, s: number): void {
  const n = 20;
  const rot = Math.PI / n;
  // the flange no deeper than the tread, a groove telling them apart: nothing below the rail head;
  // the tread reaches past the outer edge of the game's rail head
  const rings: Array<[string, number, number, number]> = [["wheel", R, 0.664, 0.686], ["wheel", R - 0.014, 0.686, 0.698], ["tread", R, 0.698, 0.7925]];
  for (const [mat, ro, a, b] of rings) m.tube(mat, "z", x, R, ro, 0.131, ...side(s, a, b), n, rot);
  const [w0, w1] = side(s, 0.69, 0.708);
  m.scope("centre", () => {
    // the disc: a ring in the tyre, a ring round the boss, webs between the holes, a rib on each web
    m.tube("wheel", "z", x, R, 0.134, 0.114, w0, w1, n, rot);
    m.tube("wheel", "z", x, R, 0.074, 0.05, w0, w1, 12, Math.PI / 12);
    for (let k = 0; k < 8; k++) {
      const a = (TAU * (k + 0.5)) / 8;
      const at = (r: number, h: number): [number, number] => [x + r * Math.cos(a) - h * Math.sin(a), R + r * Math.sin(a) + h * Math.cos(a)];
      const web: Ring = [at(0.07, -0.02), at(0.118, -0.027), at(0.118, 0.027), at(0.07, 0.02)];
      m.sweep("wheel", "z", web, ...sweepTo(web, [w0, w1]));
      // the rib falls from the boss to the tyre
      const foot: Ring = [at(0.05, -0.007), at(0.133, -0.007), at(0.133, 0.007), at(0.05, 0.007)];
      m.sweep("tread", "z", foot, ...sweepTo(foot, side(s, 0.706, 0.75)));
    }
  });
  m.scope("boss", () => {
    const wide = ngon(12, 0.06, 0, x, R);
    m.sweep("wheel", "z", wide, ...sweepTo(wide, side(s, 0.662, 0.7925)));
    const cap = ngon(12, 0.044, 0, x, R);
    const [z0, z1] = side(s, 0.7925, 0.8125);
    m.sweep("wheel", "z", s > 0 ? wide : cap, z0, s > 0 ? cap : wide, z1);
  });
}

function wheelset(m: MeshBuilder, name: string, x: number): void {
  m.spin(name, [x, R, 0], () => m.scope("wheelset", () => {
    const axle = ngon(8, 0.028, 0, x, R);
    m.sweep("steel", "z", axle, -0.68, axle, 0.68);
    for (const s of [-1, 1]) m.scope(s > 0 ? "right wheel" : "left wheel", () => wheel(m, x, s));
  }));
}

/** The frame: a deep plate behind the wheels of each side, its flanges, the deck the body lies on, cross bars, bearings. */
function frame(m: MeshBuilder): void {
  const [p0, p1] = PLATE;
  const top = BOTTOM - 0.004;
  for (const s of [-1, 1]) m.scope(s > 0 ? "right plate" : "left plate", () => {
    const outline: Ring = [[-0.5, FOOT], [0.5, FOOT], [FRAME_X, END_FOOT], [FRAME_X, top - 0.016], [-FRAME_X, top - 0.016], [-FRAME_X, END_FOOT]];
    m.sweep("iron", "z", outline, ...sweepTo(outline, side(s, p0, p1)));
    // the flange along the top and the step under it
    block(m, "iron", -FRAME_X, FRAME_X, top - 0.016, top, ...side(s, p0, FLANGE));
    block(m, "rivet", -FRAME_X + 0.01, FRAME_X - 0.01, top - 0.03, top - 0.016, ...side(s, p1, p1 + 0.008));
    m.scope("rivets", () => {
      for (const e of [-1, 1]) for (const x of [0.6, 0.665, 0.73]) {
        const [a, b] = [ngon(8, 0.014, 0, e * x, 0.258), ngon(8, 0.008, 0, e * x, 0.258)];
        const [z0, z1] = side(s, p1, p1 + 0.011);
        m.sweep("rivet", "z", s > 0 ? a : b, z0, s > 0 ? b : a, z1);
      }
    });
    // the axle housings out to the wheels, thick at the plate, a collar at the wheel, a gusset over each
    m.scope("axle housings", () => {
      for (const x of [-AXLE_X, AXLE_X]) {
        const [thick, thin, collar] = [ngon(12, 0.085, 0, x, R), ngon(12, 0.062, 0, x, R), ngon(12, 0.074, 0, x, R)];
        const [z0, z1] = side(s, p1, 0.62);
        m.sweep("iron", "z", s > 0 ? thick : thin, z0, s > 0 ? thin : thick, z1);
        m.sweep("wheel", "z", collar, ...sweepTo(collar, side(s, 0.62, 0.656)));
        const rib: Vec3[] = [[x + 0.02, 0.19, s * p1], [x + 0.02, top - 0.03, s * p1], [x + 0.02, top - 0.03, s * 0.47], [x + 0.02, 0.205, s * 0.64], [x + 0.02, 0.19, s * 0.64]];
        m.slab("iron", rib, [-0.04, 0, 0]);
      }
    });
  });
  m.scope("deck", () => {
    block(m, "iron", -FRAME_X, FRAME_X, top - 0.016, top, -p0, p0);
    for (const e of [-1, 1]) block(m, "iron", ...side(e, FRAME_X - 0.018, FRAME_X), END_FOOT, top - 0.016, -p0, p0);
    // the prototype's own bars under the body
    for (const s of [-1, 1]) block(m, "iron", -FRAME_X + 0.018, FRAME_X - 0.018, 0.2, top - 0.016, ...side(s, 0.225, 0.24));
  });
}

/** The buffer plate's outline (z, y), its right half from the middle of the hump to the middle of the foot. */
const HUMP: ReadonlyArray<readonly [number, number, number]> = [
  // z, the top and the foot there
  [0, 0.438, 0.2], [0.05, 0.43, 0.198], [0.13, 0.372, 0.178], [0.205, 0.306, 0.142], [0.24, 0.27, 0.15],
];

/** One end, drawn at +x: the humped buffer plate, the draw lug with its pin, the ring and the hook. */
function end(m: MeshBuilder): void {
  m.scope("buffer plate", () => {
    const back = FRAME_X - 0.006;
    const face = BUFFER_X;
    const edge = face - 0.014;
    for (const s of [-1, 1]) for (let i = 0; i + 1 < HUMP.length; i++) {
      const [za, ta, fa] = HUMP[i]!;
      const [zb, tb, fb] = HUMP[i + 1]!;
      const b = 0.012;
      // the top slopes back up to the body, a bevel, the face, the foot
      orientedFace(m, "iron", [back, ta + 0.022, s * za], [back, tb + 0.022, s * zb], [edge, tb, s * zb], [edge, ta, s * za], [0.3, zb - za, s * (ta - tb)]);
      orientedFace(m, "rivet", [edge, ta, s * za], [edge, tb, s * zb], [face, tb - b, s * zb], [face, ta - b, s * za], [0.7 * (zb - za), zb - za, s * (ta - tb)]);
      orientedFace(m, "iron", [face, fa, s * za], [face, fb, s * zb], [face, tb - b, s * zb], [face, ta - b, s * za], [1, 0, 0]);
      orientedFace(m, "iron", [back, fa, s * za], [back, fb, s * zb], [face, fb, s * zb], [face, fa, s * za], [0, -1, 0]);
      orientedFace(m, "iron", [back, fa, s * za], [back, fb, s * zb], [back, tb + 0.022, s * zb], [back, ta + 0.022, s * za], [-1, 0, 0]);
    }
    const [z, t, f] = HUMP[HUMP.length - 1]!;
    for (const s of [-1, 1]) lodPolygon(m, "iron", [[back, f, s * z], [face, f, s * z], [face, t - 0.012, s * z], [edge, t, s * z], [back, t + 0.022, s * z]], [0, 0, s]);
  });
  m.scope("coupling", () => {
    const [px, py] = TUB_HITCH;
    // the lug the ring hangs in and the pin the traces hook on
    block(m, "iron", BUFFER_X - 0.01, px + 0.014, py - 0.045, py + 0.02, -0.013, 0.013);
    m.rod("iron", [px, py + 0.035, 0], [px, py - 0.03, 0], 0.016, 8);
    const ring = 0.04;
    const cy = py - 0.028 - ring;
    loop(m, px, cy, ring, 0, TAU, 12);
    // the hook: its eye in the ring, the shank, the open bend
    const ey = cy - ring - 0.004;
    m.rod("rivet", [px - 0.01, ey + 0.012, 0], [px - 0.01, 0.074, 0], 0.01, 6);
    loop(m, px - 0.01, 0.06, 0.026, 0.5 * Math.PI, 1.95 * Math.PI, 7);
  });
}

/** A bent round bar in the plane x: an arc about (y, z 0) from a0 to a1. */
function loop(m: MeshBuilder, x: number, y: number, r: number, a0: number, a1: number, n: number): void {
  const at = (i: number): Vec3 => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [x, y + r * Math.sin(a), r * Math.cos(a)];
  };
  for (let i = 0; i < n; i++) m.rod("rivet", at(i), at(i + 1), 0.009, 6);
}

/** The load's heap: its foot just inside the rim, its flat top; from afar a four-sided mound. */
const HEAP_FOOT: Ring = /* @__PURE__ */ grow(chamferedRect(1.6, 0.9, 0.14), -0.035);
const HEAP_TOP: Ring = /* @__PURE__ */ HEAP_FOOT.map(([x, z]) => [x * 0.45, z * 0.4]);
const HEAP_FOOT_LOD: Ring = [[-0.76, 0.4], [0.76, 0.4], [0.76, -0.4], [-0.76, -0.4]];
const HEAP_TOP_LOD: Ring = [[-0.34, 0.16], [0.34, 0.16], [0.34, -0.16], [-0.34, -0.16]];
const FLOOR: Vec3 = [0, BOTTOM + 0.04, 0];

export function mineTubBody(m: MeshBuilder): void {
  m.scope("running gear", () => {
    wheelset(m, "wheelset-1", AXLE_X);
    wheelset(m, "wheelset-2", -AXLE_X);
    m.scope("frame", () => frame(m));
    m.scope("front end", () => end(m));
    m.scope("rear end", () => m.turned(0, () => end(m)));
  });
  m.scope("tub", () => tub(m));
  // the loads on its floor (docs/models/loads.md): a mound of coal or ore heaped over the rim
  bulkLoads(m, FLOOR, (mat) => m.scope("heap", () => m.loft(mat, HEAP_FOOT, TOP - 0.03, HEAP_TOP, TOP + 0.18)), MINE_LOOKS);
}

export function mineTubLod(m: MeshBuilder): void {
  // the body: the sides upright, turned in below, the ends flat
  const sec: Array<[number, number]> = [[RIM_Z, TOP], [BZ, 0.6], [0.36, 0.416], [0.176, BOTTOM]];
  for (const s of [-1, 1]) for (let i = 0; i + 1 < sec.length; i++) {
    const [a, b] = [sec[i]!, sec[i + 1]!];
    lodPolygon(m, "tubSteel", [[-RIM_X, a[1], s * a[0]], [RIM_X, a[1], s * a[0]], [RIM_X, b[1], s * b[0]], [-RIM_X, b[1], s * b[0]]], [0, b[0] - a[0], s * (a[1] - b[1])]);
  }
  const outline: Array<[number, number]> = [];
  for (const q of sec) outline.push(q);
  for (let i = sec.length - 1; i >= 0; i--) outline.push([-sec[i]![0], sec[i]![1]]);
  for (const e of [-1, 1]) lodPolygon(m, "tubSteel", outline.map(([z, y]): Vec3 => [e * RIM_X, y, z]), [e, 0, 0]);
  lodBlock(m, -RIM_X, RIM_X, TOP - 0.001, TOP, -RIM_Z, RIM_Z, { side: false, top: "tubInside" });
  lodBlock(m, -FRAME_X, FRAME_X, 0.16, BOTTOM - 0.004, -FLANGE, FLANGE, { side: "iron", bottom: "iron" });
  for (const e of [-1, 1]) lodBlock(m, ...side(e, FRAME_X, BUFFER_X), 0.16, 0.39, -0.2, 0.2, { side: "iron" });
  for (const x of [-AXLE_X, AXLE_X]) for (const s of [-1, 1]) lodWheel(m, "wheel", x, R, ...side(s, 0.664, 0.7925), 8);
  // the heaps over the rim, hidden load parts (docs/models/loads.md)
  bulkLoads(m, FLOOR, (mat) => m.scope("heap", () => m.loft(mat, HEAP_FOOT_LOD, TOP, HEAP_TOP_LOD, TOP + 0.18)), MINE_LOOKS);
}
