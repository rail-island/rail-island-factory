// The Aero A.10 of 1922 as it stands in the Kbely museum, L-BALB (docs/models/aircraft.md): the deep plywood
// fuselage with its tall flat-sided cowling, the big spinner under the split radiator, three arched windows,
// the open cockpit behind the cabin, two-bay wings with horned ailerons on the upper one, and the finless rudder.
//
// Measured on the works drawing (assets/aero-a10/SOURCES.md; 36.5 px/m along, 35.5 px/m up; the length 10.23 m of
// the model it replaced) and on photographs of L-BALB through solved cameras. `d` is metres behind the
// spinner's tip, y above the ground, port is +X:
//   crankshaft 2.04; spinner 0.63 across, 0.35 long; cowling 0.91 wide and 2.85 high at d 0.36;
//   body 1.29 wide, 2.73 high on the deck, keel 1.04 at d 3.3, a vertical knife edge at d 9.38;
//   upper wing d 2.12 to 3.83, 14.17 m over the aileron horns, lower one 13.2 m, both rising 0.15 m to the tips;
//   struts 2.42 and 5.36 m out at d 2.34 and 3.25; wheels d 2.28, 2.12 m apart: 1.04 m on the drawing, 0.8 m under L-BALB, 0.84 m here;
//   tailplane d 8.18 to 9.85, 4.52 m over the horns; rudder d 9.03 to 10.23, up to 3.4.
// The colours are the museum's: every photograph of 1922 is black and white.

import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { ccw, cross3, curve, fanTris, foil, lerp, rod, skinDecal, skinY, smooth, sub3, unit, type P2, type Sec, type Station } from "./airframeShapes.ts";
import { airLod, lodAxleWheel, lodBar, type AirFinRing, type AirWingStation } from "./lodAir.ts";
import { lodPolygon } from "./lodKit.ts";
import { BLUR_MATERIAL, BLUR_SPEC, blurDisc, lodBlurDisc, turnPropellers } from "./propellers.ts";
import { strokeText } from "./strokeFont.ts";

const A10_PALETTE: Record<string, MaterialSpec> = {
  fabric: { color: "#e2d9a2", roughness: 0.75 },
  rib: { color: "#cfc58c", roughness: 0.8 },
  hinge: { color: "#a69c6c", roughness: 0.8 },
  aluminium: { color: "#b9bec3", metallic: 0.3, roughness: 0.4 },
  louvre: { color: "#d3d7da", metallic: 0.3, roughness: 0.4 },
  spinner: { color: "#a9adb1", metallic: 0.35, roughness: 0.4 },
  frame: { color: "#d5d7d3", roughness: 0.5 },
  steel: { color: "#33363a", metallic: 0.2, roughness: 0.5 },
  wire: { color: "#5b5346", metallic: 0.2, roughness: 0.6 },
  walnut: { color: "#a9793f", roughness: 0.45 },
  slot: { color: "#22262a", roughness: 0.6 },
  radiator: { color: "#17181b", roughness: 0.45 },
  letter: { color: "#17191d", roughness: 0.6 },
  leather: { color: "#4a2f22", roughness: 0.8 },
  glass: { color: "#2a2f33", metallic: 0.2, roughness: 0.15, glass: true },
  screen: { color: "#8b979c", metallic: 0.1, roughness: 0.15, glass: true },
  tyre: { color: "#1f2023", roughness: 0.95 },
};

const Z = (d: number): number => 4.64 - d;
const AXIS_Y = 2.04;
/** The works drawing's heights stand on taller wheels: everything but the gear comes down by this, to the published 3.56 m. */
const DROP = 0.07;

// --- the fuselage -------------------------------------------------------------------------

/** Half width at the widest, and the height of the side's upper edge. */
const HALF = curve([[0.36, 0.445], [0.6, 0.5], [1.06, 0.567], [1.64, 0.62], [2.1, 0.645], [3.4, 0.645], [3.83, 0.63], [4.48, 0.565], [5.17, 0.475], [6.1, 0.375], [6.95, 0.285], [8.2, 0.155], [9.38, 0.045]]);
const EDGE = curve([[0.36, 2.74], [2.0, 2.76], [3.3, 2.73], [4.1, 2.78], [4.9, 2.75], [5.7, 2.71], [9.38, 2.71]]);
/** The crown's rise over the edge, and the edge's rounding: a rolled cowling, a creased plywood deck. */
const RISE = curve([[0.36, 0.09], [2.0, 0.1], [3.3, 0.09], [4.1, 0.13], [4.9, 0.08], [5.7, 0.03], [9.38, 0.005]]);
const ROUND = curve([[0.36, 0.1], [1.9, 0.09], [2.3, 0.045], [9.38, 0.008]]);
/** The keel, and how far the belly sinks below the sides' lower edge. */
const KEEL = curve([[0.36, 1.585], [0.55, 1.56], [1.03, 1.41], [1.64, 1.24], [2.0, 1.15], [2.74, 1.056], [3.35, 1.035], [4.45, 1.056], [5.58, 1.12], [6.91, 1.29], [8.21, 1.465], [9.38, 1.67]]);
const BELLY = curve([[0.36, 0.3], [0.7, 0.24], [1.3, 0.13], [2.2, 0.045], [3.4, 0.02], [9.38, 0.005]]);
/** The sides' lean in at the foot, as a share of the half width: a round collar, then nearly upright. */
const FOOT = curve([[0.36, 0.74], [0.7, 0.82], [1.3, 0.88], [2.2, 0.9], [6.0, 0.93], [9.38, 1]]);
/** The lower edge of the aluminium cowling, a straight line, and level behind it. */
const PANEL_END = 2.0;
const panelY = (d: number): number => lerp(2.1, 2.44, Math.min(1, Math.max(0, (d - 0.55) / (PANEL_END - 0.55))));

/** The cockpit's opening in the deck: d and half width, the ends closed. */
const COCKPIT: Array<[number, number]> = [[4.24, 0.001], [4.28, 0.17], [4.38, 0.29], [4.55, 0.365], [4.8, 0.385], [5.15, 0.365], [5.32, 0.29], [5.42, 0.17], [5.46, 0.001]];
const STATIONS = [0.36, 0.43, 0.62, 0.78, 0.95, 1.12, 1.4, 1.7, PANEL_END, 2.3, 2.75, 3.3, 3.83, ...COCKPIT.map(([d]) => d), 6.1, 6.95, 8.2, 9.38];

/** The half section at d from the crown to the keel: 11 points (x, y); point 1 is the cockpit's rim. */
function halfSection(d: number): P2[] {
  const [hw, edge, rise, r, keel, sink] = [HALF(d), EDGE(d), RISE(d), ROUND(d), KEEL(d), BELLY(d)];
  const foot = hw * FOOT(d);
  const chine = keel + sink;
  const roof = (x: number): number => edge + r + (rise - r * 0.7) * (1 - (x / hw) ** 2);
  const k = COCKPIT.findIndex(([c], i) => d >= c && i + 1 < COCKPIT.length && d <= COCKPIT[i + 1]![0]);
  const cut = k < 0 ? 0.5 * hw : Math.max(0.0005, lerp(COCKPIT[k]![1], COCKPIT[k + 1]![1], (d - COCKPIT[k]![0]) / (COCKPIT[k + 1]![0] - COCKPIT[k]![0])));
  const mid = lerp(panelY(d), chine, 0.35);
  // the round collar behind the spinner turns into the creased box by d 1
  const box = smooth(d, 0.4, 1.05);
  const low = (x: number, y: number, deg: number): P2 => [lerp(0.46 * Math.cos((deg * Math.PI) / 180), x, box), lerp(2.055 - 0.475 * Math.sin((deg * Math.PI) / 180), y, box)];
  return [
    [0, roof(0)], [cut, roof(cut)], [hw - r, roof(hw - r)], [hw - r * 0.3, edge + r * 0.72], [hw, edge],
    [hw, panelY(d)], low(lerp(hw, foot, 0.12), mid, 14), low(lerp(hw, foot, 0.55), lerp(mid, chine, 0.62), 36), low(foot, chine, 58),
    low(foot * 0.6, keel + sink * 0.22, 76), [0, keel],
  ];
}
/** The whole section, for the decals' rays: starboard is mirrored. */
function section(d: number): Sec {
  const h = halfSection(d);
  return [...h.map(([x, y]): P2 => [x, y]), ...h.slice(1, -1).reverse().map(([x, y]): P2 => [-x, y])];
}
const SKIN: Station[] = STATIONS.map((d) => ({ a: Z(d), sec: section(d) }));

function drawSkin(m: MeshBuilder): void {
  const rows = STATIONS.map((d) => ({ d, h: halfSection(d) }));
  const open = (d: number): boolean => d >= COCKPIT[0]![0] && d < COCKPIT[COCKPIT.length - 1]![0];
  for (let i = 0; i + 1 < rows.length; i++) {
    const [a, b] = [rows[i]!, rows[i + 1]!];
    for (let k = 0; k < 10; k++) {
      if (k === 0 && open(a.d)) continue;
      const mat = b.d <= 0.62 && k >= 5 ? "aluminium" : b.d <= PANEL_END && k < 5 ? (b.d <= 0.43 && k === 4 ? "walnut" : "aluminium") : "fabric";
      for (const s of [1, -1]) {
        const p = (r: { d: number; h: P2[] }, j: number): Vec3 => [s * r.h[j]![0], r.h[j]![1], Z(r.d)];
        const q = [p(a, k), p(b, k), p(b, k + 1), p(a, k + 1)];
        m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], k < 3 ? [0, 1, 0] : k < 8 ? [s, 0, 0] : [0, -1, 0]);
      }
    }
  }
  // the bulkhead behind the spinner, and the stern post
  for (const [mat, st, dir] of [["slot", SKIN[0]!, 1], ["fabric", SKIN[SKIN.length - 1]!, -1]] as Array<[string, Station, number]>) {
    m.facets(mat, fanTris(st.sec.map(([x, y]): Vec3 => [x, y, st.a])), [0, 0, dir]);
  }
}

/** Flat triangles in (u, v) cut along the lines u = c (or v = c). */
function cutAt(tris: P2[], axis: 0 | 1, cuts: readonly number[]): P2[] {
  let cur = tris;
  for (const c of cuts) {
    const next: P2[] = [];
    for (let i = 0; i + 2 < cur.length; i += 3) {
      const t = [cur[i]!, cur[i + 1]!, cur[i + 2]!];
      for (const keep of [1, -1]) {
        const poly: P2[] = [];
        for (let k = 0; k < 3; k++) {
          const [p, q] = [t[k]!, t[(k + 1) % 3]!];
          const [a, b] = [(p[axis] - c) * keep, (q[axis] - c) * keep];
          if (a >= 0) poly.push(p);
          if ((a > 0 && b < 0) || (a < 0 && b > 0)) poly.push([lerp(p[0], q[0], a / (a - b)), lerp(p[1], q[1], a / (a - b))]);
        }
        for (let k = 1; k + 1 < poly.length; k++) if (Math.abs((poly[k]![0] - poly[0]![0]) * (poly[k + 1]![1] - poly[0]![1]) - (poly[k + 1]![0] - poly[0]![0]) * (poly[k]![1] - poly[0]![1])) > 1e-7) next.push(poly[0]!, poly[k]!, poly[k + 1]!);
      }
    }
    cur = next;
  }
  return cur;
}
/** The triangles whose centre passes `f`. */
function only(tris: P2[], f: (u: number, v: number) => boolean): P2[] {
  const out: P2[] = [];
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const [a, b, c] = [tris[i]!, tris[i + 1]!, tris[i + 2]!];
    if (f((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3)) out.push(a, b, c);
  }
  return out;
}

const onSide = (d: number, y: number, s: number, off: number): Vec3 => skinY("z", SKIN, Z(d), y, s, off);

/** An arched window or panel in (d, y): a flat sill with rounded corners under a semicircular head, grown by `g`. */
function arch(d0: number, d1: number, y0: number, y1: number, g = 0): P2[] {
  const [c, r, foot] = [(d0 + d1) / 2, (d1 - d0) / 2 + g, 0.06 + g];
  const ys = y1 - (d1 - d0) / 2;
  const out: P2[] = [[c - r, y0 - g + foot], [c - r + foot * 0.3, y0 - g + foot * 0.3], [c - r + foot, y0 - g], [c + r - foot, y0 - g], [c + r - foot * 0.3, y0 - g + foot * 0.3], [c + r, y0 - g + foot]];
  for (let k = 0; k <= 8; k++) out.push([c + r * Math.cos((k * Math.PI) / 8), ys + r * Math.sin((k * Math.PI) / 8)]);
  return out;
}
const decal = (outline: P2[], s: number, off: number, bands = 4, steps = 1): Vec3[] => skinDecal("z", SKIN, outline.map(([d, y]): P2 => [Z(d), y]), s, off, bands, steps);

const WINDOWS: Array<[number, number]> = [[2.06, 2.5], [2.66, 3.09], [3.3, 3.73]];
const SILL = 2.06;
const HEAD = 2.47;

function drawCabin(m: MeshBuilder): void {
  for (const s of [-1, 1]) {
    // starboard has the door between the second and the third window
    const panes = s > 0 ? WINDOWS : [WINDOWS[0]!, WINDOWS[1]!, [3.76, 4.18] as [number, number]];
    for (const [d0, d1] of panes) {
      m.facets("frame", decal(arch(d0, d1, SILL, HEAD, 0.035), s, 0.008), [s, 0, 0]);
      m.facets("glass", decal(arch(d0, d1, SILL, HEAD), s, 0.016), [s, 0, 0]);
    }
  }
  m.scope("door", () => {
    const outline = arch(3.17, 3.67, 1.36, 2.55);
    m.facets("hinge", decal(arch(3.17, 3.67, 1.36, 2.55, 0.018), -1, 0.007, 6), [-1, 0, 0]);
    m.facets("fabric", decal(outline, -1, 0.013, 6), [-1, 0, 0]);
    m.facets("frame", decal(arch(3.24, 3.6, 2.05, 2.48, 0.03), -1, 0.02), [-1, 0, 0]);
    m.facets("glass", decal(arch(3.24, 3.6, 2.05, 2.48), -1, 0.027), [-1, 0, 0]);
    // the step under it
    for (const d of [3.3, 3.55]) rod(m, "steel", [-0.5, 1.08, Z(d)], [-0.56, 0.72, Z(d)], 0.012, 4);
    rod(m, "steel", [-0.56, 0.72, Z(3.26)], [-0.56, 0.72, Z(3.59)], 0.018, 4);
  });
}

function drawCockpit(m: MeshBuilder): void {
  const FLOOR = 2.12;
  const rim = COCKPIT.map(([d, w]) => ({ d, w, y: halfSection(d)[1]![1] }));
  for (const s of [1, -1]) {
    for (let i = 0; i + 1 < rim.length; i++) {
      const [a, b] = [rim[i]!, rim[i + 1]!];
      const q: Vec3[] = [[s * a.w, a.y, Z(a.d)], [s * b.w, b.y, Z(b.d)], [s * b.w, FLOOR, Z(b.d)], [s * a.w, FLOOR, Z(a.d)]];
      m.facets("slot", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [-s * Math.abs(b.d - a.d), 0, a.w - b.w]);
      rod(m, "leather", [s * a.w, a.y + 0.012, Z(a.d)], [s * b.w, b.y + 0.012, Z(b.d)], 0.028, 5);
    }
  }
  const outline = [...rim.map((r): Vec3 => [r.w, FLOOR, Z(r.d)]), ...rim.slice(1, -1).reverse().map((r): Vec3 => [-r.w, FLOOR, Z(r.d)])];
  m.facets("slot", fanTris(outline), [0, 1, 0]);
  m.scope("seat", () => {
    m.slab("leather", [[-0.27, 2.32, Z(4.78)], [0.27, 2.32, Z(4.78)], [0.27, 2.32, Z(5.16)], [-0.27, 2.32, Z(5.16)]], [0, -0.1, 0]);
    m.slab("leather", [[-0.27, 2.32, Z(5.16)], [0.27, 2.32, Z(5.16)], [0.25, 2.75, Z(5.24)], [-0.25, 2.75, Z(5.24)]], [0, 0, -0.06]);
  });
  m.scope("instrument panel", () => m.slab("walnut", [[-0.3, 2.5, Z(4.46)], [0.3, 2.5, Z(4.46)], [0.28, 2.8, Z(4.44)], [-0.28, 2.8, Z(4.44)]], [0, 0, 0.02]));
  m.scope("windscreen", () => {
    const foot: Array<[number, number]> = [[-0.36, 4.42], [-0.2, 4.2], [0.2, 4.2], [0.36, 4.42]];
    for (let i = 0; i < 3; i++) {
      const [[x0, d0], [x1, d1]] = [foot[i]!, foot[i + 1]!];
      const y = (x: number): number => (Math.abs(x) > 0.3 ? 2.85 : 2.89);
      m.slab("screen", [[x0, y(x0), Z(d0)], [x1, y(x1), Z(d1)], [x1 * 0.9, 3.1, Z(d1 + 0.1)], [x0 * 0.9, 3.1, Z(d0 + 0.1)]], [0, 0, -0.012]);
    }
  });
}

/** A block letter of the registration, w x h with bars t thick, as triangles that never overlap. */
function letter(ch: string, w: number, h: number, t: number): P2[] {
  const fan = (o: P2[]): P2[] => o.slice(1, -1).flatMap((p, i) => [o[0]!, p, o[i + 2]!]);
  const bar = (x0: number, x1: number, y0: number, y1: number): P2[] => fan([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
  if (ch === "-") return bar(w * 0.1, w * 0.9, (h - t) / 2, (h + t) / 2);
  if (ch === "L") return [...bar(0, t, 0, h), ...bar(t, w * 0.92, 0, t)];
  if (ch === "A") {
    const slope = h / ((w - t) / 2);
    const [c, y0, y1] = [w / 2, h * 0.24, h * 0.24 + t * 0.9];
    const leg: P2[] = [[0, 0], [t, 0], [c, (c - t) * slope], [c, h], [c - t / 2, h]];
    const inner = (y: number): number => t + y / slope;
    return [...fan(leg), ...fan(leg.map(([x, y]): P2 => [w - x, y])), ...fan([[inner(y0), y0], [w - inner(y0), y0], [w - inner(y1), y1], [inner(y1), y1]])];
  }
  // B: the stem, three bars and two bowls with rounded shoulders
  const m = h / 2;
  const bowl: P2[] = [[w - t, 0], [w - t * 0.4, t * 0.12], [w - t * 0.1, t * 0.4], [w, t * 0.85], [w, m - t * 0.6], [w - t * 0.3, m], [w - t, m]];
  return [
    ...bar(0, t, 0, h), ...bar(t, w - t, 0, t), ...bar(t, w - t, m - t / 2, m + t / 2), ...bar(t, w - t, h - t, h),
    ...fan(bowl), ...fan(bowl.map(([x, y]): P2 => [x, h - y])),
  ];
}
const lettering = (text: string, w: number, h: number, t: number, gap: number): P2[] =>
  [...text].flatMap((ch, i) => letter(ch, w, h, t).map(([u, v]): P2 => [u + i * (w + gap), v]));

/** L-BALB, 0.67 m high, the L towards the tail on starboard. */
const REG = { text: "L-BALB", d: 4.3, y: 1.84, h: 0.67, w: 0.48, gap: 0.13, stroke: 0.1 };

function drawLettering(m: MeshBuilder): void {
  for (const s of [1, -1]) {
    const len = 6 * REG.w + 5 * REG.gap;
    // port reads towards the tail, starboard towards the nose; there the rear window ends the space
    const from = s > 0 ? REG.d : REG.d - 0.05 + len;
    const words: P2[][] = [
      lettering(REG.text, REG.w, REG.h, REG.stroke, REG.gap).map(([u, v]): P2 => [u, v + REG.y]),
      strokeText("A10.3", s > 0 ? -0.36 : len + 0.05, 1.86, 0.1, 0.05, 0.012, false, 0.016),
    ];
    for (const w of words) {
      const flat = w.map(([u, v]): P2 => [from + s * u, v]);
      const cut = cutAt(flat, 0, STATIONS.filter((d) => d > 3.8 && d < 8.3));
      m.facets("letter", cut.map(([d, y]) => onSide(d, y, s, 0.012)), [s, 0, 0]);
    }
  }
}

// --- the nose -----------------------------------------------------------------------------

function box(m: MeshBuilder, mat: string, x: [number, number], y: [number, number], d: [number, number]): void {
  m.slab(mat, [[x[0], y[0], Z(d[0])], [x[1], y[0], Z(d[0])], [x[1], y[1], Z(d[0])], [x[0], y[1], Z(d[0])]], [0, 0, d[0] - d[1]]);
}

function drawNose(m: MeshBuilder): void {
  m.scope("nose radiator", () => {
    // two dark cores either side of a plate, under a rounded header tank, standing on the collar's shelf
    for (const s of [-1, 1]) {
      const [a, b] = [s * 0.15, s * 0.425];
      const x: [number, number] = [Math.min(a, b), Math.max(a, b)];
      box(m, "radiator", x, [2.13, 2.765], [0.3, 0.38]);
      for (let k = 1; k < 10; k++) {
        const [y, z] = [2.13 + k * 0.063, Z(0.295)];
        m.facets("steel", [[x[0], y, z], [x[1], y, z], [x[1], y + 0.012, z], [x[0], y, z], [x[1], y + 0.012, z], [x[0], y + 0.012, z]], [0, 0, 1]);
      }
    }
    m.slab("aluminium", [[-0.15, 2.2, Z(0.27)], [0.15, 2.2, Z(0.27)], [0.15, 2.79, Z(0.27)], [-0.15, 2.79, Z(0.27)]], [0, 0, -0.1]);
    box(m, "slot", [-0.02, 0.02], [2.5, 2.64], [0.262, 0.28]);
    m.slab("aluminium", [[-0.44, 2.75, Z(0.29)], [0.44, 2.75, Z(0.29)], [0.415, 2.81, Z(0.29)], [0.33, 2.85, Z(0.29)], [0, 2.865, Z(0.29)], [-0.33, 2.85, Z(0.29)], [-0.415, 2.81, Z(0.29)]], [0, 0, -0.085]);
    box(m, "aluminium", [-0.46, 0.46], [2.09, 2.125], [0.27, 0.37]);
  });
  m.scope("collar", () => {
    // the round lower cowling's lip round the spinner's back
    const n = 14;
    const p = (i: number, r: number, d: number): Vec3 => {
      const t = Math.PI * (1 + i / n);
      return [Math.cos(t) * r, AXIS_Y + 0.05 + Math.sin(t) * r * 1.09, Z(d)];
    };
    for (let i = 0; i < n; i++) {
      const out: Vec3 = [p(i, 1, 0)[0] + p(i + 1, 1, 0)[0], p(i, 1, 0)[1] + p(i + 1, 1, 0)[1] - 2 * AXIS_Y - 0.1, 0];
      m.facets("aluminium", [p(i, 0.44, 0.33), p(i + 1, 0.44, 0.33), p(i + 1, 0.455, 0.44), p(i, 0.44, 0.33), p(i + 1, 0.455, 0.44), p(i, 0.455, 0.44)], out);
      m.facets("aluminium", [p(i, 0.44, 0.33), p(i + 1, 0.44, 0.33), p(i + 1, 0.42, 0.33), p(i, 0.44, 0.33), p(i + 1, 0.42, 0.33), p(i, 0.42, 0.33)], [0, 0, 1]);
      m.facets("slot", [p(i, 0.42, 0.33), p(i + 1, 0.42, 0.33), p(i + 1, 0.42, 0.44), p(i, 0.42, 0.33), p(i + 1, 0.42, 0.44), p(i, 0.42, 0.44)], [-out[0], -out[1], 0]);
    }
  });
  m.scope("louvres", () => {
    for (const s of [-1, 1]) {
      // ten over five to port, seventeen over five to starboard
      const rows: Array<[number, number, number]> = [[s > 0 ? 10 : 17, 2.57, 0.15], [5, 2.36, 0.15]];
      for (const [n, y, h] of rows) {
        for (let i = 0; i < n; i++) {
          const d = 0.74 + i * 0.066;
          const y0 = y + (y > 2.5 ? i * 0.002 : 0);
          const pill = (g: number, e: number): P2[] => [[d - g, y0 + 0.025], [d, y0 - e], [d + g, y0 + 0.025], [d + g, y0 + h - 0.025], [d, y0 + h + e], [d - g, y0 + h - 0.025]];
          m.facets("slot", decal(pill(0.025, 0.006), s, 0.007, 1), [s, 0, 0]);
          const face = pill(0.016, -0.004).map(([a, b]) => onSide(a, b, s, 0.03));
          const foot = pill(0.02, 0).map(([a, b]) => onSide(a, b, s, 0.007));
          m.facets("louvre", fanTris(face), [s, 0, 0]);
          m.facets("louvre", face.flatMap((p, k) => { const j = (k + 1) % 6; return [p, face[j]!, foot[j]!, p, foot[j]!, foot[k]!]; }), [s, 0, 0]);
        }
      }
      // the seam of the front hoop, and the panel's screws
      m.facets("hinge", decal([[0.655, 2.16], [0.662, 2.16], [0.662, 2.74], [0.655, 2.74]], s, 0.006), [s, 0, 0]);
      for (const d of [0.7, 0.95, 1.2, 1.45, 1.7, 1.93]) {
        const y = panelY(d) + 0.03;
        m.facets("steel", decal([[d - 0.01, y], [d, y - 0.01], [d + 0.01, y], [d, y + 0.01]], s, 0.008, 2), [s, 0, 0]);
      }
    }
  });
  m.scope("side radiators", () => {
    for (const s of [-1, 1]) {
      const [d0, d1, y0, y1] = [1.28, 1.67, 1.9, 2.28];
      const root = onSide((d0 + d1) / 2, (y0 + y1) / 2, s, 0)[0] * s;
      const x = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      box(m, "radiator", x(root - 0.03, root + 0.13), [y0 + 0.012, y1 - 0.012], [d0 + 0.02, d1 - 0.02]);
      for (let k = 0; k < 13; k++) {
        const y = lerp(y0, y1 - 0.007, k / 12);
        box(m, "slot", x(root - 0.02, root + 0.14), [y, y + 0.007], [d0, d1]);
      }
      for (const d of [d0 + 0.03, d1 - 0.045]) box(m, "slot", x(root + 0.128, root + 0.138), [y0, y1], [d, d + 0.015]);
    }
  });
  m.scope("vents", () => {
    for (const s of [-1, 1]) {
      const [c, y] = [1.1, 1.82];
      const plate = (g: number): P2[] => [[c - 0.15 + g, y - 0.05], [c - 0.11 + g, y - 0.1 + g], [c + 0.11 - g, y - 0.1 + g], [c + 0.15 - g, y - 0.05], [c + 0.15 - g, y + 0.05], [c + 0.11 - g, y + 0.1 - g], [c - 0.11 + g, y + 0.1 - g], [c - 0.15 + g, y + 0.05]];
      m.facets("aluminium", decal(plate(0), s, 0.012, 3), [s, 0, 0]);
      for (let i = 0; i < 4; i++) {
        const d = c - 0.09 + i * 0.06;
        m.facets("slot", decal([[d - 0.018, y - 0.06], [d + 0.018, y - 0.06], [d + 0.018, y + 0.06], [d - 0.018, y + 0.06]], s, 0.018, 2), [s, 0, 0]);
        m.facets("louvre", decal([[d - 0.018, y - 0.055], [d + 0.006, y - 0.055], [d + 0.006, y + 0.055], [d - 0.018, y + 0.055]], s, 0.024, 2), [s, 0, 0]);
      }
    }
  });
  m.scope("pipes", () => {
    // the brass stand pipes on the header tank, the black breather to starboard, the filler under the wing
    rod(m, "walnut", [0.05, 2.84, Z(0.42)], [0.05, 3.33, Z(0.44)], 0.032, 8);
    rod(m, "frame", [0.05, 2.84, Z(0.48)], [0.05, 3.33, Z(0.5)], 0.014, 6);
    rod(m, "walnut", [-0.12, 2.84, Z(0.4)], [-0.12, 2.95, Z(0.4)], 0.03, 8);
    const neck: Vec3[] = [[-0.28, 2.82, Z(1.12)], [-0.28, 2.95, Z(1.12)], [-0.28, 3.0, Z(1.17)], [-0.28, 2.99, Z(1.24)], [-0.28, 2.93, Z(1.28)]];
    for (let i = 0; i + 1 < neck.length; i++) rod(m, "steel", neck[i]!, neck[i + 1]!, 0.06, 8);
    rod(m, "aluminium", [0, 2.8, Z(2.67)], [0, 3.36, Z(2.67)], 0.09, 12);
  });
}

const HUB_Y = AXIS_Y - DROP;
const PROP: Vec3 = [0, HUB_Y, Z(0.24)];
const PROP_R = 1.42;

/** A square section of `mat` between two outlines of equal length. */
function skinBetween(m: MeshBuilder, mat: string, a: Vec3[], b: Vec3[], centre: Vec3): void {
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length;
    const q = [a[i]!, a[j]!, b[j]!, b[i]!];
    const mid: Vec3 = [(q[0]![0] + q[2]![0]) / 2 - centre[0], (q[0]![1] + q[2]![1]) / 2 - centre[1], (q[0]![2] + q[2]![2]) / 2 - centre[2]];
    m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], mid);
  }
}

function drawPropeller(m: MeshBuilder): void {
  // the propeller and spinner turn (the clip `propellers`, drive time) on the crankshaft's axis
  m.spin("propeller", PROP, () => {
    blurDisc(m, "propeller-disc", PROP, [0, 0, 1], PROP_R, 0.12);
    m.scope("spinner", () => {
      const N = 20;
      const ring = (d: number, r: number): Vec3[] => Array.from({ length: N }, (_, i): Vec3 => [r * Math.cos((i / N) * 2 * Math.PI), HUB_Y + r * Math.sin((i / N) * 2 * Math.PI), Z(d)]);
      const rings: Array<[number, number]> = [[0.352, 0.3], [0.33, 0.315], [0.25, 0.31], [0.17, 0.28], [0.1, 0.226], [0.045, 0.155], [0.012, 0.078]];
      for (let i = 0; i + 1 < rings.length; i++) skinBetween(m, "spinner", ring(...rings[i]!), ring(...rings[i + 1]!), [0, HUB_Y, Z(0.5)]);
      const last = ring(...rings[rings.length - 1]!);
      m.facets("spinner", last.flatMap((p, i) => [p, last[(i + 1) % N]!, [0, HUB_Y, Z(0)] as Vec3]), [0, 0, 1]);
      m.facets("slot", fanTris(ring(...rings[0]!)), [0, 0, -1]);
    });
    m.scope("blades", () => {
      // two laminated blades: broad and swept at half radius, twisted from 40 degrees of pitch to 14
      const span: Array<[r: number, chord: number, thick: number, sweep: number]> = [[0.24, 0.13, 0.09, 0], [0.4, 0.17, 0.075, -0.01], [0.62, 0.225, 0.06, -0.025], [0.85, 0.24, 0.05, -0.02], [1.08, 0.215, 0.04, 0.01], [1.28, 0.15, 0.028, 0.05], [1.39, 0.08, 0.02, 0.08], [PROP_R, 0.03, 0.012, 0.09]];
      const [px, py, pz] = PROP;
      for (const s of [1, -1]) {
        const rings = span.map(([r, chord, thick, sweep]): { y: number; ring: Ring } => {
          const pitch = 0.7 - 0.32 * r;
          return { y: py + s * r, ring: ccw(foil(chord / 2, chord, thick, 0).map(([u, t]): [number, number] => {
            const w = u + sweep;
            return [px + s * (w * Math.cos(pitch) - t * Math.sin(pitch)), pz + w * Math.sin(pitch) + t * Math.cos(pitch)];
          })) };
        });
        if (s < 0) rings.reverse();
        for (let i = 0; i + 1 < rings.length; i++) m.loft("walnut", rings[i]!.ring, rings[i]!.y, rings[i + 1]!.ring, rings[i + 1]!.y, i + 2 === rings.length);
        m.cap("walnut", rings[0]!.ring, rings[0]!.y, false);
      }
    });
  });
}

// --- the wings ----------------------------------------------------------------------------

/** The profile: (share of the chord, height as a share of the thickness), over the top and back below. */
const TOP: P2[] = [[0, 0.1], [0.03, 0.42], [0.11, 0.74], [0.28, 0.96], [0.45, 0.93], [0.72, 0.55], [1, 0.03]];
const LOW: P2[] = [[1, 0], [0.72, -0.05], [0.28, -0.1], [0.05, -0.12]];

/** A rib: its leading edge `lead` metres behind the nose at height y; the chord drops INCIDENCE per metre. */
interface Rib { x: number; lead: number; chord: number; y: number; thick: number }
const INCIDENCE = 0.095;
interface Plane { ribs: Rib[] }

const ribSection = (r: Rib): P2[] => [...TOP, ...LOW].map(([f, h]): P2 => [Z(r.lead + f * r.chord), r.y - f * r.chord * INCIDENCE + h * r.thick]);

/** The wing panel's ribs from the root to a tip rounded off in plan. */
function panelRibs(x0: number, tip: number, lead: number, chord: number, y0: number, rise: number, full: number, round: number): Rib[] {
  const y = (x: number): number => y0 + (rise * (x - x0)) / (full - x0);
  const out: Rib[] = [{ x: x0, lead, chord, y: y(x0), thick: 0.155 }];
  for (const t of [0, 0.35, 0.62, 0.83, 0.95, 1]) {
    // the leading corner is a quarter circle, the trailing one a third of it
    const x = tip - round + t * round;
    const cut = round * (1 - Math.sqrt(Math.max(0, 1 - t * t)));
    const [f, b] = [cut * 0.95, cut * 0.3];
    out.push({ x, lead: lead + f, chord: chord - f - b, y: y(x), thick: 0.155 * (1 - 0.72 * t * t) });
  }
  return out;
}
const CENTRE = 0.655;
const RISE_TIP = 0.15;
const UPPER_Y = 3.395;
const UPPER: Plane = { ribs: panelRibs(CENTRE, 6.74, 2.12, 1.71, UPPER_Y, RISE_TIP, 7.085, 0.55) };
const LOWER: Plane = { ribs: panelRibs(0.6, 6.6, 2.1, 1.73, 1.3, RISE_TIP, 6.6, 0.6) };
/** The aileron's horn beyond the upper wing's tip, and its hinge. */
const AILERON = { x0: 3.6, tip: 7.085, lead: 2.97, trail: 3.86 };
const HORN: Rib[] = ([[6.62, 0, 0], [6.9, 0, 0], [7.02, 0.05, 0.03], [7.085, 0.16, 0.1]] as Array<[number, number, number]>).map(([x, f, b]): Rib => ({ x, lead: AILERON.lead + f, chord: AILERON.trail - AILERON.lead - f - b, y: UPPER_Y - 0.85 * INCIDENCE + (RISE_TIP * (x - CENTRE)) / (7.085 - CENTRE) + 0.01, thick: 0.07 - f * 0.2 }));

function drawPanel(m: MeshBuilder, mat: string, ribs: Rib[], s: number): void {
  for (let i = 0; i + 1 < ribs.length; i++) m.sweep(mat, "x", ribSection(ribs[i]!), s * ribs[i]!.x, ribSection(ribs[i + 1]!), s * ribs[i + 1]!.x, false);
  const cap = (r: Rib, dir: number): void => m.facets(mat, fanTris(ribSection(r).map(([z, y]): Vec3 => [s * r.x, y, z])), [dir * s, 0, 0]);
  cap(ribs[0]!, -1);
  cap(ribs[ribs.length - 1]!, 1);
}

/** The point of a plane's upper (or lower) surface at (x, d), `off` proud of it; for the part of constant chord. */
function onWing(p: Plane, x: number, d: number, up: boolean, off: number): Vec3 {
  const [a, b] = [p.ribs[0]!, p.ribs[1]!];
  const t = (Math.abs(x) - a.x) / (b.x - a.x);
  const f = (d - a.lead) / a.chord;
  const row = up ? TOP : [...LOW].reverse();
  let i = 0;
  while (i + 2 < row.length && f > row[i + 1]![0]) i++;
  const h = lerp(row[i]![1], row[i + 1]![1], (f - row[i]![0]) / (row[i + 1]![0] - row[i]![0]));
  return [x, lerp(a.y, b.y, t) - f * a.chord * INCIDENCE + h * a.thick + (up ? off : -off), Z(d)];
}
/** Flat triangles in (x, d) laid on the plane, cut at the profile's corners. */
function wingDecal(m: MeshBuilder, mat: string, p: Plane, tris: P2[], up: boolean, off: number): void {
  const a = p.ribs[0]!;
  const cuts = (up ? TOP : LOW).map(([f]) => a.lead + f * a.chord).filter((d) => d > a.lead + 0.01 && d < a.lead + a.chord - 0.01);
  m.facets(mat, cutAt(tris, 1, cuts).map(([x, d]) => onWing(p, x, d, up, off)), [0, up ? 1 : -1, 0]);
}
/** The fabric's ribs, as faint lines over the panel of constant chord. */
function ribLines(m: MeshBuilder, p: Plane, up: boolean): void {
  const [a, end] = [p.ribs[0]!, p.ribs[1]!.x];
  const ds = (up ? TOP.slice(1) : LOW.slice(0, 3)).map(([f]) => a.lead + Math.min(f, 0.99) * a.chord);
  const pts: Vec3[] = [];
  for (let k = 1; a.x + k * 0.44 < end; k++) {
    for (const s of [-1, 1]) {
      const x = s * (a.x + k * 0.44);
      for (let i = 0; i + 1 < ds.length; i++) pts.push(...quad(x - 0.009, x + 0.009, ds[i]!, ds[i + 1]!).map(([u, d]) => onWing(p, u, d, up, 0.004)));
    }
  }
  m.facets("rib", pts, [0, up ? 1 : -1, 0]);
}
const quad = (x0: number, x1: number, d0: number, d1: number): P2[] => [[x0, d0], [x1, d0], [x1, d1], [x0, d0], [x1, d1], [x0, d1]];

/** L-B on one half and ALB on the other, read from behind on the upper wing and from below on the lower one. */
function wingLetters(m: MeshBuilder, p: Plane, up: boolean): void {
  const [h, w, gap] = [1.28, 1.12, 0.46];
  for (const [text, side] of [["L-B", up ? 1 : -1], ["ALB", up ? -1 : 1]] as Array<[string, number]>) {
    // u runs to starboard on top, to port below; the letters' feet are towards the trailing edge
    const dir = up ? -1 : 1;
    const from = side * dir > 0 ? side * 1.95 : side * (1.95 + 3 * w + 2 * gap);
    wingDecal(m, "letter", p, lettering(text, w, h, 0.2, gap).map(([u, v]): P2 => [from + dir * u, p.ribs[0]!.lead + 1.52 - v]), up, up ? 0.012 : 0.01);
  }
}

/** The interplane struts: x, and the d of the front and rear one. */
const BAYS = [2.42, 5.36];
const SPARS = [2.38, 3.28];

/** A streamlined strut: a flat hexagon along the flight direction. */
function strut(m: MeshBuilder, mat: string, p: Vec3, q: Vec3, chord: number, thick: number): void {
  const o = ([[0.5, 0.12], [0.2, 0.5], [-0.25, 0.4], [-0.5, 0.08], [-0.5, -0.08], [-0.25, -0.4], [0.2, -0.5], [0.5, -0.12]] as P2[]).map(([u, v]): Vec3 => [p[0] + v * thick, p[1], p[2] + u * chord]);
  m.slab(mat, o, sub3(q, p));
}

function drawWings(m: MeshBuilder): void {
  m.scope("lower wing", () => {
    for (const s of [-1, 1]) drawPanel(m, "fabric", LOWER.ribs, s);
    wingLetters(m, LOWER, false);
    ribLines(m, LOWER, true);
  });
  m.scope("upper wing", () => {
    for (const s of [-1, 1]) {
      drawPanel(m, "fabric", UPPER.ribs, s);
      m.scope("aileron", () => {
        drawPanel(m, "fabric", HORN, s);
        for (const up of [true, false]) {
          const q = (x0: number, x1: number, d0: number, d1: number): void => wingDecal(m, "hinge", UPPER, quad(s * x0, s * x1, d0, d1), up, 0.008);
          q(AILERON.x0, 6.18, AILERON.lead - 0.012, AILERON.lead + 0.012);
          q(AILERON.x0 - 0.02, AILERON.x0, AILERON.lead, 3.8);
        }
      });
    }
    m.scope("centre section", () => {
      const c = UPPER.ribs[0]!;
      const [a, b] = [ribSection({ ...c, x: 0 }), ribSection({ ...c, x: 0 })];
      m.sweep("aluminium", "x", a, -CENTRE, b, CENTRE, false);
    });
    wingLetters(m, UPPER, true);
    for (const up of [true, false]) ribLines(m, UPPER, up);
  });
  const foot = (x: number, d: number): number => onWing(LOWER, x, d, true, -0.02)[1];
  const head = (x: number, d: number): number => onWing(UPPER, x, d, false, -0.02)[1];
  m.scope("interplane struts", () => {
    for (const s of [-1, 1]) for (const x of BAYS) for (const d of SPARS) {
      strut(m, "fabric", [s * x, foot(x, d), Z(d)], [s * x, head(x, d), Z(d)], 0.17, 0.065);
      box(m, "steel", s > 0 ? [x - 0.045, x + 0.045] : [-x - 0.045, -x + 0.045], [foot(x, d) + 0.005, foot(x, d) + 0.05], [d - 0.1, d + 0.1]);
    }
  });
  m.scope("cabane struts", () => {
    for (const s of [-1, 1]) {
      const top = (d: number): number => UPPER_Y - (d - 2.12) * INCIDENCE;
      strut(m, "steel", [s * 0.62, 2.72, Z(2.03)], [s * 0.64, top(2.32), Z(2.32)], 0.07, 0.035);
      strut(m, "steel", [s * 0.62, 2.72, Z(3.16)], [s * 0.64, top(2.42), Z(2.42)], 0.07, 0.035);
      strut(m, "steel", [s * 0.62, 2.72, Z(3.2)], [s * 0.64, top(3.36), Z(3.36)], 0.07, 0.035);
    }
  });
  m.scope("bracing wires", () => {
    const wire = (p: Vec3, q: Vec3): void => rod(m, "wire", p, q, 0.0075, 3);
    for (const s of [-1, 1]) {
      SPARS.forEach((d, k) => {
        const at = (x: number, up: boolean, dd = d): Vec3 => [s * x, up ? head(x, dd) + 0.01 : foot(x, dd) + 0.01, Z(dd)];
        const [x1, x2] = [BAYS[0]!, BAYS[1]!];
        // the lift wires are double, from the fuselage's foot out to the strut's head
        const hull: Vec3 = [s * 0.62, k ? 1.36 : 1.42, Z(k ? 3.45 : 1.93)];
        for (const e of [-0.035, 0.035]) {
          wire([hull[0], hull[1], hull[2] + e], at(x1, true, d + e));
          wire(at(x1, false, d + e), at(x2, true, d + e));
        }
        wire([s * CENTRE, UPPER_Y - (d - 2.12) * INCIDENCE, Z(d)], at(x1, false));
        wire(at(x1, true), at(x2, false));
      });
      for (const x of BAYS) {
        wire([s * x, foot(x, SPARS[0]!), Z(SPARS[0]!)], [s * x, head(x, SPARS[1]!), Z(SPARS[1]!)]);
        wire([s * x, head(x, SPARS[0]!), Z(SPARS[0]!)], [s * x, foot(x, SPARS[1]!), Z(SPARS[1]!)]);
      }
    }
  });
}

// --- the tail -----------------------------------------------------------------------------

const TAIL_Y = 2.22;
/** A convex outline with its corners rounded: (u, v, radius) to three points a corner. */
function rounded(o: Array<[number, number, number]>): P2[] {
  return o.flatMap(([u, v, r], i): P2[] => {
    if (r === 0) return [[u, v]];
    const [p, q] = [o[(i + o.length - 1) % o.length]!, o[(i + 1) % o.length]!];
    const [lp, lq] = [Math.hypot(p[0] - u, p[1] - v), Math.hypot(q[0] - u, q[1] - v)];
    const [a, b]: P2[] = [[u + ((p[0] - u) * r) / lp, v + ((p[1] - v) * r) / lp], [u + ((q[0] - u) * r) / lq, v + ((q[1] - v) * r) / lq]];
    // a quadratic curve through the corner's two ends
    return [0, 0.25, 0.5, 0.75, 1].map((t): P2 => [
      (1 - t) ** 2 * a![0] + 2 * t * (1 - t) * u + t * t * b![0], (1 - t) ** 2 * a![1] + 2 * t * (1 - t) * v + t * t * b![1],
    ]);
  });
}
/** The tailplane and the elevator half as convex plates in (x, d). */
const STAB = rounded([[0.02, 8.18, 0], [2.0, 8.18, 0.2], [2.0, 9.27, 0], [0.02, 9.27, 0]]);
const ELEVATOR = rounded([[0.06, 9.29, 0], [2.26, 9.29, 0.06], [2.26, 9.86, 0.16], [0.33, 9.86, 0.1]]);
const HORN_TAIL = rounded([[2.02, 9.16, 0], [2.26, 9.16, 0.12], [2.26, 9.4, 0], [2.02, 9.4, 0]]);
/** The rudder in (d, y): the blade behind the post and the balance over the deck. */
const RUDDER = rounded([[9.4, 1.68, 0], [10.14, 1.8, 0.3], [10.235, 2.5, 0.02], [10.23, 3.41, 0.2], [9.4, 3.3, 0]]);
const BALANCE = rounded([[9.03, 2.77, 0], [9.4, 2.77, 0], [9.4, 3.3, 0], [9.03, 3.24, 0.17]]);
const RUDDER_T = 0.02;

function drawTail(m: MeshBuilder): void {
  m.scope("tailplane", () => {
    for (const s of [-1, 1]) {
      const plate = (o: P2[], t: number): void => m.slab("fabric", o.map(([x, d]): Vec3 => [s * x, TAIL_Y + t, Z(d)]), [0, -2 * t, 0]);
      plate(STAB, 0.028);
      plate(ELEVATOR, 0.02);
      plate(HORN_TAIL, 0.016);
      m.facets("hinge", quad(0.05, 2, 9.268, 9.292).map(([x, d]): Vec3 => [s * x, TAIL_Y + 0.031, Z(d)]), [0, 1, 0]);
      // the control horn
      rod(m, "steel", [s * 0.36, TAIL_Y + 0.02, Z(9.3)], [s * 0.36, TAIL_Y + 0.17, Z(9.3)], 0.014, 4);
      rod(m, "wire", [s * 0.36, TAIL_Y + 0.16, Z(9.3)], [s * 0.3, TAIL_Y + 0.26, Z(7.0)], 0.007, 3);
      // an L on the port half and a B on starboard, read from behind
      const [text, from] = s > 0 ? ["L", 1.62] : ["B", -0.72];
      m.facets("letter", letter(text as string, 0.9, 1.12, 0.2).map(([u, v]): Vec3 => [(from as number) - u, TAIL_Y + 0.037, Z(9.66 - v)]), [0, 1, 0]);
    }
  });
  m.scope("rudder", () => {
    for (const o of [RUDDER, BALANCE]) m.slab("fabric", o.map(([d, y]): Vec3 => [RUDDER_T, y, Z(d)]), [-2 * RUDDER_T, 0, 0]);
    rod(m, "steel", [0, 1.7, Z(9.39)], [0, 2.75, Z(9.39)], 0.02, 6);
    for (const s of [-1, 1]) {
      // L-B across the rudder and the fuselage's end
      const flat = lettering("L-B", 0.34, 0.68, 0.1, 0.05).map(([u, v]): P2 => [s > 0 ? 9.0 + u : 10.16 - u, v + 2.5]);
      const cut = cutAt(cutAt(flat, 0, [9.03, 9.4]), 1, [2.71, 2.775]);
      const hull = (d: number, y: number): boolean => d < 9.4 && y < 2.71;
      m.facets("letter", only(cut, (d, y) => d > 9.4 || (d > 9.03 && y > 2.775)).map(([d, y]): Vec3 => [s * (RUDDER_T + 0.008), y, Z(d)]), [s, 0, 0]);
      m.facets("letter", only(cut, hull).map(([d, y]) => onSide(Math.min(d, 9.38), y, s, 0.012)), [s, 0, 0]);
    }
  });
  m.scope("tail bracing", () => {
    for (const s of [-1, 1]) {
      strut(m, "steel", [s * 1.42, TAIL_Y - 0.03, Z(8.8)], [s * 0.07, 1.76, Z(8.8)], 0.06, 0.025);
      rod(m, "wire", [s * 1.42, TAIL_Y + 0.03, Z(9.25)], [s * 0.03, 2.72, Z(9.36)], 0.009, 3);
      rod(m, "wire", [s * 1.42, TAIL_Y - 0.03, Z(9.2)], [s * 0.04, 1.72, Z(9.3)], 0.009, 3);
    }
  });
  m.scope("tail skid", () => {
    rod(m, "walnut", [0, 1.62, Z(8.15)], [0, 1.22, Z(8.78)], 0.04, 6);
    rod(m, "steel", [0, 1.26, Z(8.66)], [0, 1.19, Z(8.84)], 0.05, 6);
    rod(m, "steel", [0, 1.55, Z(8.62)], [0, 1.33, Z(8.6)], 0.018, 5);
  });
}

// --- the undercarriage --------------------------------------------------------------------

const WHEEL = { d: 2.28, x: 1.06, r: 0.42, half: 0.09 };

/** A web standing on the axle beam: a narrow head on the fuselage, a broad foot along the flight direction. */
function web(m: MeshBuilder, head: Vec3, foot: Vec3, wide: number): void {
  const o: Vec3[] = [[head[0], head[1], head[2] + 0.03], [foot[0], foot[1], foot[2] + wide / 2], [foot[0], foot[1], foot[2] - wide / 2], [head[0], head[1], head[2] - 0.03]];
  const n = unit(cross3(sub3(o[1]!, o[0]!), sub3(o[2]!, o[0]!)));
  m.slab("fabric", o, [n[0] * 0.022, n[1] * 0.022, n[2] * 0.022]);
}

function drawGear(m: MeshBuilder): void {
  const N = 20;
  const y = WHEEL.r * Math.cos(Math.PI / N);
  const z = Z(WHEEL.d);
  m.scope("axle beam", () => {
    // two spreader tubes with the sprung axle between them
    for (const d of [-0.14, 0.14]) rod(m, "fabric", [-0.93, y - 0.03, z - d], [0.93, y - 0.03, z - d], 0.032, 8);
    rod(m, "steel", [-1.17, y, z], [1.17, y, z], 0.038, 8);
    m.slab("fabric", [[-0.86, y - 0.045, z + 0.12], [0.86, y - 0.045, z + 0.12], [0.86, y - 0.045, z - 0.12], [-0.86, y - 0.045, z - 0.12]], [0, -0.012, 0]);
    rod(m, "steel", [-0.9, y - 0.13, z - 0.1], [0.9, y - 0.13, z - 0.1], 0.02, 5);
  });
  for (const s of [-1, 1]) {
    m.scope(s > 0 ? "left leg" : "right leg", () => {
      // the front leg of tube from its bracket on the chine, the broad webs, the dark drag strut to the rear
      rod(m, "fabric", [s * 0.57, 1.34 - DROP, Z(1.66)], [s * 0.91, y - 0.02, z + 0.14], 0.036, 8);
      box(m, "steel", s > 0 ? [0.54, 0.6] : [-0.6, -0.54], [1.29 - DROP, 1.4 - DROP], [1.6, 1.68]);
      web(m, [s * 0.5, 1.12 - DROP, Z(2.32)], [s * 0.88, y - 0.02, z], 0.3);
      web(m, [s * 0.46, 1.12 - DROP, Z(2.32)], [s * 0.14, y - 0.02, z], 0.3);
      strut(m, "steel", [s * 0.55, 1.08 - DROP, Z(3.25)], [s * 0.9, y, z - 0.1], 0.07, 0.04);
      box(m, "steel", s > 0 ? [0.88, 0.96] : [-0.96, -0.88], [y - 0.1, y + 0.1], [WHEEL.d - 0.18, WHEEL.d + 0.18]);
    });
    m.scope(s > 0 ? "left wheel" : "right wheel", () => {
      const ring = (r: number, dx: number, n = N): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => {
        const t = ((i + 0.5) / n) * 2 * Math.PI;
        return [s * WHEEL.x + dx, y + r * Math.sin(t), z + r * Math.cos(t)];
      });
      const tread: Array<[number, number]> = [[0.27, -0.05], [0.34, -WHEEL.half], [0.397, -0.065], [WHEEL.r, -0.025], [WHEEL.r, 0.025], [0.397, 0.065], [0.34, WHEEL.half], [0.27, 0.05]];
      for (let i = 0; i + 1 < tread.length; i++) {
        const [[r0, x0], [r1, x1]] = [tread[i]!, tread[i + 1]!];
        const [a, b] = [ring(r0, x0), ring(r1, x1)];
        a.forEach((p, k) => {
          const [j, t] = [(k + 1) % N, ((k + 1) / N) * 2 * Math.PI];
          m.facets("tyre", [p, a[j]!, b[j]!, p, b[j]!, b[k]!], [r0 - r1, (x1 - x0) * Math.sin(t), (x1 - x0) * Math.cos(t)]);
        });
      }
      // a canvas disc, slightly coned, with the hub's cap
      for (const o of [-1, 1]) {
        const [rim, hub] = [ring(0.273, o * 0.05), ring(0.05, o * 0.09)];
        rim.forEach((p, i) => { const j = (i + 1) % N; m.facets("fabric", [p, rim[j]!, hub[j]!, p, hub[j]!, hub[i]!], [o, 0, 0]); });
      }
      rod(m, "steel", [s * (WHEEL.x - 0.12), y, z], [s * (WHEEL.x + 0.125), y, z], 0.05, 10);
    });
  }
}

export function a10(): MeshBuilder {
  const m = new MeshBuilder({ ...A10_PALETTE, [BLUR_MATERIAL]: BLUR_SPEC });
  const body = (fn: () => void): void => m.moved(([x, y, z]) => [x, y - DROP, z], fn);
  body(() => m.scope("fuselage", () => {
    m.scope("skin", () => drawSkin(m));
    m.scope("cabin", () => drawCabin(m));
    m.scope("cockpit", () => drawCockpit(m));
    m.scope("registration", () => drawLettering(m));
  }));
  body(() => m.scope("engine", () => drawNose(m)));
  drawPropeller(m);
  body(() => m.scope("wings", () => drawWings(m)));
  body(() => m.scope("tail", () => drawTail(m)));
  m.scope("undercarriage", () => drawGear(m));
  turnPropellers(m, [{ node: "propeller", axis: [0, 0, 1], dir: 1, disc: "propeller-disc" }]);
  return m;
}

/** The distant model: the same stations, wings and rudder within the aircraft budget. */
export function a10Lod(): MeshBuilder {
  const half = (ribs: Rib[], s: number): AirWingStation[] => ribs.map((r): AirWingStation => ({ s: s * r.x, lead: Z(r.lead), chord: r.chord, thick: r.thick, mid: r.y - DROP + r.thick * 0.4 - r.chord * INCIDENCE * 0.4 }));
  const ends = (p: Plane): Rib[] => [p.ribs[0]!, p.ribs[1]!, p.ribs[p.ribs.length - 2]!];
  const across = (p: Plane): AirWingStation[] => [...half(ends(p), -1).reverse(), ...half(ends(p), 1)];
  const flat = (x: number, lead: number, chord: number): AirWingStation => ({ s: x, lead: Z(lead), chord, thick: 0.07, mid: TAIL_Y - DROP });
  const fin: AirFinRing[] = [[1.72 - DROP, Z(9.38), 0.62, 0.06, 0], [2.74 - DROP, Z(9.2), 1.02, 0.06, 0], [3.38 - DROP, Z(9.1), 1.05, 0.05, 0]];
  return airLod({
    palette: { ...A10_PALETTE, [BLUR_MATERIAL]: BLUR_SPEC }, axis: "z", fuselage: [...SKIN].reverse().map((st): Station => ({ a: st.a, sec: st.sec.map(([x, y]): P2 => [x, y - DROP]) })),
    nose: [0, HUB_Y, Z(0)], noseMat: "spinner", tailMat: "fabric",
    paint: (s, a) => (a > Z(0.62) || (a > Z(PANEL_END) && s > 0.1) ? "aluminium" : "fabric"),
    keep: [Z(0.62), Z(PANEL_END)],
    // the open cockpit behind the cabin, a dark opening in the deck
    windscreen: { a0: Z(5.4), a1: Z(4.3), s: 0.85 },
    wings: [
      { axis: "x", stations: across(LOWER), mirror: false, mat: "fabric" },
      { axis: "x", stations: across(UPPER), mirror: false, mat: "fabric" },
      { axis: "x", stations: [flat(-2.24, 8.3, 1.5), flat(2.24, 8.3, 1.5)], mirror: false, mat: "fabric" },
    ],
    fins: [{ chordAxis: "z", rings: fin, bands: [[0, "fabric"]] }],
    engines: [],
    parts: [
      { draw: (m) => {
        for (const s of [-1, 1]) {
          lodAxleWheel(m, "slot", "x", Z(WHEEL.d), WHEEL.r, WHEEL.r, s * (WHEEL.x - 0.08), s * (WHEEL.x + 0.08), 6);
          lodBar(m, "fabric", [s * 0.5, 1.2, Z(WHEEL.d)], [s * 0.93, WHEEL.r, Z(WHEEL.d)], 0.08, 3);
        }
      } },
      // the interplane struts, one post a bay
      { optional: 2, draw: (m) => {
        for (const s of [-1, 1]) for (const x of BAYS) for (const n of [1, -1]) {
          // a thin plate facing outward and ahead, so it shows from the front and from the side
          lodPolygon(m, "fabric", [[s * (x - 0.06), 1.25, Z(2.77)], [s * (x + 0.06), 1.25, Z(2.89)], [s * (x + 0.06), 3.3, Z(2.89)], [s * (x - 0.06), 3.3, Z(2.77)]], [n * s, 0, n]);
        }
      } },
      // the propeller standing still: a blade up and down, a thin slab
      { optional: 3, draw: (m) => {
        const [px, py, pz] = PROP;
        for (const [z, nz] of [[pz + 0.03, 1], [pz - 0.03, -1]] as const) {
          lodPolygon(m, "walnut", [[px - 0.11, py - PROP_R, z], [px + 0.11, py - PROP_R, z], [px + 0.11, py + PROP_R, z], [px - 0.11, py + PROP_R, z]], [0, 0, nz]);
        }
      } },
      // its blur disc (the full model's at full speed)
      { optional: 4, draw: (m) => lodBlurDisc(m, PROP, [0, 0, 1], PROP_R, 0.12) },
    ],
  });
}
