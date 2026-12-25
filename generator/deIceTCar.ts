// The ICE T's cars behind the nose (deIceTNose.ts): the black window bands with their panes, the plug
// doors following the side up over the roof's edge, the skirts under the sill's bright ledge with their
// slanted openings, the smooth white roof, the pantograph's well over the end car's rear bogie, the end
// walls and the bogies. See docs/models/germany-trains.md, "ICE T".
//
// Measured through the nose's cameras (assets/db-ice-t/SOURCES.md): end cars by d behind the coupling
// plane at the nose, middle cars by d behind their front wall. The bands and the door agree within
// 30 mm in two or three photographs; the bogie and the roof's well are read by eye against the wheels.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { openable, plugMove } from "./doors.ts";
import { areaOf } from "./sbbGirunoSkin.ts";
import { BAND, BODY, JOIN, NOSE_BOGIE, ROOF, SIDE, sideZ, STRIPE } from "./deIceTNose.ts";

type At = (d: number) => number;

// ---------------------------------------------------------------------------
// layout

/** The end car's and a middle car's rear wall. */
export const END_LENGTH = 27.2, MIDDLE_LENGTH = 25.4;
/** The door's sill and head, over the shoulder; its oval window: middle, half height, half width. */
export const DOOR_Y: Pt = [0.925, 3.44];
const OVAL = { y: 2.34, h: 0.49, w: 0.27 } as const;
/** The one door a side: behind the lounge, and a quarter along a middle car. */
export const END_DOOR: Pt = [7.475, 8.525], MIDDLE_DOOR: Pt = [5.93, 6.98];
/** The black bands behind the nose. */
export const END_BANDS: readonly Pt[] = [[JOIN - 0.015, 7.2], [8.775, 26.835]], MIDDLE_BANDS: readonly Pt[] = [[0.76, 5.6], [7.31, 24.75]];
const panes = (d0: number, d1: number, n: number): Pt[] => Array.from({ length: n }, (_, k): Pt => { const w = (d1 - d0) / n; return [d0 + k * w + 0.07, d0 + (k + 1) * w - (k + 1 < n ? 0.4 : 0.07)]; });
/** The windows in them: long panes between dark pillars, about 2.25 m apart. */
export const END_WINDOWS: readonly Pt[] = panes(8.775, 26.835, 8), MIDDLE_WINDOWS: readonly Pt[] = [...panes(0.76, 5.6, 2), ...panes(7.31, 24.75, 8)];
export const PANE_Y: Pt = [BAND[0] + 0.022, BAND[1] - 0.022];
/** The lowered roof the pantograph stands in, over the end car's rear bogie: from, to, its floor, the width it is cut to. */
export const WELL = { d0: 21.75, d1: 26.8, floor: 3.63 } as const;

/** The end car's roof let down into the pantograph's well. */
export function iceTBody(b: SliceBody, end: boolean): SliceBody {
  if (!end) return b;
  const at = [WELL.d0, WELL.d0 + 0.16, WELL.d1 - 0.1, WELL.d1].map((d) => d - JOIN);
  const k = (d: number): number => (d <= at[0]! || d >= at[3]! ? 0 : d < at[1]! ? (d - at[0]!) / (at[1]! - at[0]!) : d > at[2]! ? (at[3]! - d) / (at[3]! - at[2]!) : 1);
  const low = (d: number, y: number): number => y - Math.max(0, y - WELL.floor) * k(d);
  const inner = ROOF.slice(1, ROOF.length - 1);
  return { ...b, C: (d) => low(d, ROOF[ROOF.length - 1]![0]), arcProfile: (d) => inner.map((p): Pt => [p[1], low(d, p[0])]), stations: [...new Set([...b.stations, ...at])].sort((p, q) => p - q) };
}

// ---------------------------------------------------------------------------
// paint on the sides

/** A convex polygon [d, y] on side s, `proud` off the side, cut where the side folds. */
function flat(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number, inward = false): void {
  const pts: Vec3[] = [];
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const y0 = SIDE[i]![0], y1 = SIDE[i + 1]![0];
    let p: Pt[] = [...poly];
    for (const k of [1, -1]) {
      const lim = k > 0 ? y0 : y1, out: Pt[] = [];
      for (let j = 0; j < p.length; j++) {
        const a = p[j]!, b = p[(j + 1) % p.length]!, u = (a[1] - lim) * k, v = (b[1] - lim) * k;
        if (u >= 0) out.push(a);
        if ((u > 0 && v < 0) || (u < 0 && v > 0)) out.push([a[0] + ((b[0] - a[0]) * u) / (u - v), lim]);
      }
      p = out;
    }
    if (p.length < 3 || Math.abs(areaOf(p)) < 1e-6) continue;
    for (let j = 1; j + 1 < p.length; j++) for (const q of [p[0]!, p[j]!, p[j + 1]!]) pts.push([X(q[0]), q[1], s * (sideZ(q[1]) + proud)]);
  }
  if (pts.length) m.facets(mat, pts, [0, 0, inward ? -s : s]);
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const oval = (d: number, grow: number): Pt[] => Array.from({ length: 20 }, (_, i): Pt => { const a = (i / 20) * 2 * Math.PI; return [d + (OVAL.w + grow) * Math.cos(a), OVAL.y + (OVAL.h + grow) * Math.sin(a)]; });

/** Lettering read from the left on side s, its middle at d, its foot at y, h tall; a small z drawn here, for the stroke font has none. */
function lettering(m: MeshBuilder, X: At, s: number, text: string, d: number, y: number, h: number, mat: string, stroke: number, proud: number): void {
  const w = h * 0.52, gap = h * 0.17, u0 = -strokeWidth(text, w, gap) / 2, tris: Pt[] = strokeText(text.replace("z", " "), 0, 0, h, w, gap, false, stroke).map((t): Pt => [t[0], t[1]]);
  const i = text.indexOf("z"), t = stroke / 2;
  if (i >= 0) {
    const a = i * (w + gap) + 0.15 * w, b = a + 0.7 * w, top = 0.65 * h;
    for (const q of [rect(a, b, -t, t), rect(a, b, top - t, top + t), [[a, t], [a + 2 * t, t], [b, top - t], [b - 2 * t, top - t]] as Pt[]]) tris.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
  }
  const e = Math.sign(X(0) - X(1));
  m.facets(mat, tris.map((q): Vec3 => [X(d - s * e * (u0 + q[0])), y + q[1], s * (sideZ(y + q[1]) + proud)]), [0, 0, s]);
}

/** A plug door: its dark joint, the leaf in the side's paint bent over the roof's edge, the oval window, the slot under it (the kit's `drawDoor`). */
export function iceTDoor(m: MeshBuilder, b: SliceBody, X: At, s: number, d0: number, d1: number): boolean {
  const y0 = DOOR_Y[0], y1 = DOOR_Y[1], k = 0.02;
  m.scope("outline", () => {
    for (const r of [rect(d0, d0 + k, y0, y1), rect(d1 - k, d1, y0, y1), rect(d0 + k, d1 - k, y0, y0 + k), rect(d0 + k, d1 - k, y1 - k, y1)]) flat(m, X, s, "jointDark", r, 0.004);
  });
  const dx = X(d0 + (d1 - d0)) - X(d0);
  openable(m, (mm, o) => mm.moved(plugMove(o, s, dx), () => {
    mm.scope("leaf", () => {
      for (const p of [[y0 + k, STRIPE[0], "body"], [STRIPE[0], STRIPE[1], "stripe"], [STRIPE[1], y1 - k, "body"]] as Array<[number, number, string]>) flat(mm, X, s, p[2], rect(d0 + k, d1 - k, p[0], p[1]), 0.008);
      // the inner face, seen through the open door across the car
      flat(mm, X, s, "body", rect(d0 + k, d1 - k, y0 + k, y1 - k), 0.002, true);
      // the handle's recess at the leaf's edge
      flat(mm, X, s, "jointDark", rect(d0 + 0.08, d0 + 0.13, 1.44, 1.66), 0.011);
    });
    mm.scope("glass", () => {
      flat(mm, X, s, "mask", oval((d0 + d1) / 2, 0.028), 0.011);
      flat(mm, X, s, "glass", oval((d0 + d1) / 2, 0), 0.014);
    });
  }));
  m.scope("step", () => {
    flat(m, X, s, "slotDark", rect(d0 - 0.02, d1 + 0.02, y0 - 0.045, y0 - 0.006), 0.006);
    // the gutter over the door
    const z = side(s, sideZ(3.47) - 0.02, sideZ(3.47) + 0.018);
    block(m, "ledge", Math.min(X(d0 - 0.3), X(d1 + 0.3)), Math.max(X(d0 - 0.3), X(d1 + 0.3)), 3.462, 3.482, z[0], z[1]);
  });
  void b;
  return true;
}

/** The railway's mark in a gap of the stripe: "DB" in its red frame, or the OBB's red letters. */
const MARK = { end: 12.87, middle: 11.2, w: 0.58 } as const;
function mark(m: MeshBuilder, X: At, s: number, d0: number, obb: boolean): void {
  const y0 = STRIPE[0], y1 = STRIPE[1], d1 = d0 + MARK.w, mid = (d0 + d1) / 2;
  flat(m, X, s, "body", rect(d0, d1, y0 - 0.002, y1 + 0.002), 0.003);
  if (obb) {
    lettering(m, X, s, "OBB", mid, y0 + 0.045, 0.13, "logoRed", 0.026, 0.006);
    const e = Math.sign(X(0) - X(1)), u = mid + s * e * 0.0897;
    for (const k of [-0.022, 0.022]) flat(m, X, s, "logoRed", rect(u + k - 0.011, u + k + 0.011, y0 + 0.2, y0 + 0.222), 0.006);
    // the owner's small grey mark under it
    lettering(m, X, s, "DB", mid, 1.27, 0.07, "nameGrey", 0.013, 0.004);
    return;
  }
  const a = mid - 0.165, b = mid + 0.165, p = y0 + 0.03, q = y1 - 0.03, w = 0.02;
  for (const r of [rect(a, a + w, p, q), rect(b - w, b, p, q), rect(a + w, b - w, p, p + w), rect(a + w, b - w, q - w, q)]) flat(m, X, s, "logoRed", r, 0.006);
  lettering(m, X, s, "DB", mid, y0 + 0.07, 0.11, "logoRed", 0.024, 0.006);
}

/** The black bands, the marks, the seams and the small lettering on one side. */
function sidePaint(m: MeshBuilder, X: At, s: number, end: boolean, length: number, obb: boolean): void {
  m.scope("window band", () => { for (const p of end ? END_BANDS : MIDDLE_BANDS) flat(m, X, s, "band", rect(p[0], p[1], BAND[0], BAND[1]), 0.003); });
  const door = end ? END_DOOR : MIDDLE_DOOR;
  if (end) m.scope("lounge", () => {
    // the pane the nose's last one runs on into, the frame, the short pane before the door
    flat(m, X, s, "loungeGlass", rect(JOIN - 0.015, 7.13, PANE_Y[0], PANE_Y[1]), 0.007);
  });
  m.scope("mark", () => mark(m, X, s, end ? MARK.end : MARK.middle, obb));
  if (end) m.scope("name", () => {
    // the city's name, its coat of arms before it
    const e = Math.sign(X(0) - X(1)), d = 9.45, u = d + s * e * 0.52;
    lettering(m, X, s, obb ? "Salzburg" : "Leipzig", d, 2.88, 0.15, "nameGrey", 0.021, 0.005);
    flat(m, X, s, obb ? "armsRed" : "armsGold", [[u - 0.045, 3.03], [u - 0.045, 2.92], [u, 2.87], [u + 0.045, 2.92], [u + 0.045, 3.03]], 0.005);
  });
  m.scope("door button", () => { flat(m, X, s, "slotDark", rect(door[1] + 0.1, door[1] + 0.15, 1.38, 1.44), 0.005); flat(m, X, s, "slotDark", rect(door[1] + 0.1, door[1] + 0.15, 1.24, 1.32), 0.005); });
  m.scope("sill", () => {
    // the bolts over the ledge, the ledge's shadow line
    const from = end ? JOIN + 0.55 : 0.1;
    flat(m, X, s, "seam", rect(from, length - 0.1, BODY.A + 0.002, BODY.A + 0.012), 0.003);
    for (let d = from + 0.35; d < length - 0.2; d += 0.58) if (d < door[0] - 0.1 || d > door[1] + 0.1) flat(m, X, s, "bolt", rect(d, d + 0.03, 1.02, 1.042), 0.003);
  });
  m.scope("small lettering", () => {
    for (const q of end ? [9.6, 14.9, 25.1] : [2.6, 8.4, 23.2]) for (let i = 0; i < 3; i++) flat(m, X, s, "lettering", rect(q, q + 0.34 - 0.07 * i, 1.24 - i * 0.045, 1.252 - i * 0.045), 0.003);
  });
}

// ---------------------------------------------------------------------------
// the roof

const roofY = (z: number): number => { for (let i = 0; i + 1 < ROOF.length; i++) { const p = ROOF[i]!, q = ROOF[i + 1]!; if (z >= q[1]) return q[0] + ((p[0] - q[0]) * (z - q[1])) / (p[1] - q[1]); } return ROOF[ROOF.length - 1]![0]; };
/** Paint on the roof between two half widths, cut where the roof folds. */
function onRoof(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, zLow: number, zHigh: number, proud: number): void {
  const cuts = [zLow, ...ROOF.map((p) => p[1]).filter((z) => z < zLow - 1e-4 && z > zHigh + 1e-4), zHigh];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i]!, b = cuts[i + 1]!, ya = roofY(a), yb = roofY(b), l = Math.hypot(yb - ya, a - b), ny = (a - b) / l, nz = (yb - ya) / l;
    const p = (d: number, z: number, y: number): Vec3 => [X(d), y + ny * proud, s * (z + nz * proud)];
    m.facets(mat, [p(d0, a, ya), p(d1, a, ya), p(d1, b, yb), p(d0, a, ya), p(d1, b, yb), p(d0, b, yb)], [0, ny, s * nz]);
  }
}

function roof(m: MeshBuilder, X: At, end: boolean, length: number): void {
  const from = end ? JOIN : 0, to = end ? WELL.d0 : length;
  for (const s of [1, -1]) m.scope(s > 0 ? "roof right" : "roof left", () => {
    // the joints along the roof and across it
    for (const z of [0.22, 0.75]) onRoof(m, X, s, "seam", from, to, z + 0.006, z - 0.006, 0.003);
    for (const d of end ? [9.6, 13.0, 15.4, 19.2] : [0.9, 4.9, 9.4, 13.4, 17.6, 22.2]) onRoof(m, X, s, "seam", d, d + 0.012, 0.744, 0, 0.003);
    // the slots beside the ventilation's covers
    for (const d of end ? [13.7, 17.2] : [2.6, 10.6, 19.0]) onRoof(m, X, s, "slotDark", d, d + 1.1, 0.64, 0.57, 0.004);
    if (!end) for (const d of [3.2, 20.4]) {
      onRoof(m, X, s, "grille", d, d + 0.95, 0.7, 0, 0.005);
      for (const z of [0.16, 0.34, 0.52]) onRoof(m, X, s, "seam", d, d + 0.95, z + 0.012, z - 0.012, 0.009);
    }
    if (end) m.scope("cable", () => onRoof(m, X, s, "seam", 6.5, 6.51, 0.64, 0.5, 0.003));
  });
  m.scope("aerials", () => {
    for (const d of end ? [11.2, 18.3] : [7.4]) { block(m, "ledge", Math.min(X(d - 0.12), X(d + 0.12)), Math.max(X(d - 0.12), X(d + 0.12)), 3.86, 3.9, -0.07, 0.07); m.rod("ledge", [X(d), 3.88, 0], [X(d + 0.06), 3.99, 0], 0.02, 5); }
  });
  if (end) m.scope("well", () => well(m, X));
}
/** The pantograph low in its well (the kit's `drawPantograph`). */
export function iceTPantograph(m: MeshBuilder, x: number, _roofY: number, raised: boolean): void {
  singleArm(m, { xc: x, roofY: WELL.floor + 0.02, baseY: WELL.floor + 0.24, h: 1, raised });
}
/** The dark air conditioning's grille across the roof behind the cab, laid over the nose's rear. */
function cabGrille(m: MeshBuilder, X: At): void {
  m.scope("cab grille", () => {
    // on the nose's own flat facets the roof lies a little lower than the cars'
    for (const s of [1, -1]) {
      const y = (z: number): number => roofY(z) - 0.012;
      const zs: readonly number[] = [0, 0.2, 0.42, 0.7];
      for (let i = 0; i + 1 < zs.length; i++) {
        const a = zs[i]!, b = zs[i + 1]!, g = 0.012;
        const p = (d: number, z: number): Vec3 => [X(d), y(z) + 0.018, s * z];
        m.facets("grille", [p(5.45, a + g), p(6.4, a + g), p(6.4, b - g), p(5.45, a + g), p(6.4, b - g), p(5.45, b - g)], [0, 1, 0]);
      }
    }
  });
}

/** The pantograph's well: its dark floor, the frame on red insulators, the coils and cables that fill it. */
function well(m: MeshBuilder, X: At): void {
  const y = WELL.floor, a = WELL.d0 + 0.2, b = WELL.d1 - 0.14;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  cube("wellFloor", a, b, y - 0.03, y + 0.012, -0.9, 0.9);
  for (const s of [1, -1]) {
    // the frame's long tubes, the insulators under them
    for (const z of [0.52, 0.8]) m.rod(z < 0.6 ? "insulatorRed" : "steelDark", [X(a + 0.25), y + 0.17, s * z], [X(b - 0.3), y + 0.17, s * z], z < 0.6 ? 0.035 : 0.026, 6);
    for (const d of [a + 0.5, NOSE_BOGIE + 18.4, NOSE_BOGIE + 19.8, b - 0.55]) m.prism("insulatorRed", ngon(8, 0.06, 0, X(d), s * 0.66), y, y + 0.17);
    // coils of cable looping between the frame and the roof's edge
    for (let i = 0; i < 6; i++) {
      const d = a + 0.3 + i * 0.7, p: Vec3[] = [[X(d), y + 0.05, s * 0.88], [X(d + 0.14), y + 0.2, s * 0.8], [X(d + 0.34), y + 0.22, s * 0.62], [X(d + 0.46), y + 0.1, s * 0.4]];
      for (let k = 0; k < 3; k++) m.rod(i % 3 === 1 ? "cableGrey" : "cable", p[k]!, p[k + 1]!, 0.024, 4);
    }
  }
  // the breaker ahead of the pantograph, the arrester behind it, the line on to the joint
  cube("steelDark", a + 0.1, a + 0.75, y, y + 0.16, -0.42, 0.42);
  for (const z of [-0.26, 0.26]) m.rod("insulatorRed", [X(a + 0.15), y + 0.24, z], [X(a + 0.95), y + 0.24, z], 0.055, 8);
  cube("caseGrey", b - 0.95, b - 0.45, y, y + 0.14, -0.3, 0.3);
  m.rod("cable", [X(b - 0.7), y + 0.2, 0.12], [X(END_LENGTH - 0.02), 3.93, 0.12], 0.026, 6);
}

/** A car's square end closed up to the roof, dark, with the rubbing frame's plates and the cables at its corners. */
function endWall(m: MeshBuilder, X: At, d: number, out: number): void {
  const e = Math.sign(X(0) - X(1)), x = X(d + out * 0.0015);
  const half: Pt[] = [[BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], ...ROOF], ring: Pt[] = [...half];
  for (let i = half.length - 2; i >= 0; i--) ring.push([half[i]![0], -half[i]![1]]);
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < ring.length; i++) for (const q of [ring[0]!, ring[i]!, ring[i + 1]!]) pts.push([x, q[0], q[1]]);
  m.facets("endDark", pts, [-out * e, 0, 0]);
  const cube = (mat: string, k0: number, k1: number, y0: number, y1: number, z0: number, z1: number): void => { const p = X(d + out * k0), q = X(d + out * k1); block(m, mat, Math.min(p, q), Math.max(p, q), y0, y1, z0, z1); };
  const plate = (mat: string, poly: readonly Pt[], proud: number): void => {
    const q: Vec3[] = [];
    for (let i = 1; i + 1 < poly.length; i++) for (const p of [poly[0]!, poly[i]!, poly[i + 1]!]) q.push([X(d + out * proud), p[1], p[0]]);
    m.facets(mat, q, [-out * e, 0, 0]);
  };
  // the grey gangway frame, its chamfered corners at the foot, the pair of glass doors in it
  plate("gangway", [[-0.5, 0.83], [0.5, 0.83], [0.77, 1.1], [0.77, 3.3], [0.6, 3.5], [-0.6, 3.5], [-0.77, 3.3], [-0.77, 1.1]], 0.006);
  plate("rail", rect(-0.55, 0.55, 1.26, 3.26), 0.01);
  for (const s of [1, -1]) plate("glass", rect(s > 0 ? 0.02 : -0.51, s > 0 ? 0.51 : -0.02, 1.3, 3.22), 0.014);
  for (const s of [1, -1]) {
    const z = side(s, 1.2, 1.31);
    cube("rubber", -0.02, 0.09, 0.84, 2.95, z[0], z[1]);
    for (const h of [2.5, 1.7, 1.0]) m.rod("cable", [X(d + out * 0.05), h, s * 1.12], [X(d + out * 0.11), h - 0.42, s * 1.14], 0.03, 6);
  }
}

// ---------------------------------------------------------------------------
// under the floor

/** The skirt's section under its ledge [y, half width]; how far its slanted ends reach forward at the foot. */
const SKIRT: readonly Pt[] = [[BODY.B, 1.35], [0.555, 1.24], [0.4, 1.09], [0.3, 0.95]];
const SLANT = 0.42;
/** Half the kit's opening in the skirts over a bogie. */
const OPENING = 1.35 + 0.445 + 0.25;
/** A piece of the lower skirt between two bogies or behind the last: its sides, its pan, its slanted end walls. */
function lowerSkirt(m: MeshBuilder, X: At, d0: number, d1: number, k0: number, k1: number): void {
  const e = Math.sign(X(0) - X(1)), shift = (y: number): number => (SLANT * (BODY.B - y)) / (BODY.B - 0.3);
  const row = SKIRT.map((p): readonly [number, number, number, number] => [p[0], p[1], d0 - k0 * shift(p[0]), d1 - k1 * shift(p[0])]);
  for (let i = 0; i + 1 < row.length; i++) {
    const a = row[i]!, b = row[i + 1]!;
    for (const s of [1, -1]) {
      const p: Vec3 = [X(a[2]), a[0], s * a[1]], q: Vec3 = [X(a[3]), a[0], s * a[1]], r: Vec3 = [X(b[3]), b[0], s * b[1]], t: Vec3 = [X(b[2]), b[0], s * b[1]];
      m.facets("skirtG", [p, q, r, p, r, t], [0, b[1] - a[1], s * (a[0] - b[0])]);
    }
    for (const j of [2, 3] as const) {
      const p: Vec3 = [X(a[j]), a[0], a[1]], q: Vec3 = [X(b[j]), b[0], b[1]], r: Vec3 = [X(b[j]), b[0], -b[1]], t: Vec3 = [X(a[j]), a[0], -a[1]];
      m.facets("under", [p, q, r, p, r, t], [j === 2 ? e : -e, 0, 0]);
    }
  }
  const f = row[row.length - 1]!;
  m.facets("under", [[X(f[2]), f[0], f[1]], [X(f[3]), f[0], f[1]], [X(f[3]), f[0], -f[1]], [X(f[2]), f[0], f[1]], [X(f[3]), f[0], -f[1]], [X(f[2]), f[0], -f[1]]], [0, -1, 0]);
}

/** The slanted dark openings in the skirt, by their heads, d behind the first bogie; they lean toward the nose at the foot. The right side by the Frankfurt photograph (the last three guessed), the left by Kinding's. */
const VENTS_RIGHT: readonly Pt[] = [[5.95, 6.35], [6.75, 7.15], [7.45, 8.65], [10.0, 11.15], [12.0, 12.45], [13.3, 14.4]];
const VENTS_LEFT: readonly Pt[] = [[5.2, 6.3], [7.2, 7.85], [9.0, 10.15], [10.5, 10.85], [11.85, 12.35], [13.4, 14.55]];

function underfloor(m: MeshBuilder, X: At, end: boolean, trucks: readonly number[], length: number): void {
  const t0 = trucks[0]!, t1 = trucks[1]!, a = t0 + OPENING, b = t1 - OPENING;
  m.scope("skirts", () => {
    lowerSkirt(m, X, a, b, 1, 1);
    lowerSkirt(m, X, t1 + OPENING, length - 0.02, 0, 0);
    if (!end) lowerSkirt(m, X, 0.02, t0 - OPENING, 0, 1);
  });
  for (const s of [1, -1]) m.scope("skirt details", () => {
    const lean = (d: number, w: number, y0: number, y1: number): Pt[] => [[d - 1.85 * (0.77 - y0), y0], [d + w - 1.85 * (0.77 - y0), y0], [d + w - 1.85 * (0.77 - y1), y1], [d - 1.85 * (0.77 - y1), y1]];
    for (const v of s > 0 ? VENTS_RIGHT : VENTS_LEFT) flat(m, X, s, "slotDark", lean(t0 + v[0], v[1] - v[0], 0.44, 0.75), 0.004);
    // the panels' joints, the step under the door
    for (const d of [4.4, 8.95, 13.95]) flat(m, X, s, "seam", lean(t0 + d, 0.012, 0.31, 0.975), 0.003);
    const q = t0 + 3.4;
    flat(m, X, s, "slotDark", rect(q, q + 0.42, 0.6, 0.66), 0.004);
    flat(m, X, s, "ledge", rect(q - 0.14, q + 0.55, 0.57, 0.6), 0.02);
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, end: boolean, bodyLength: number, trucks: readonly number[], obb: boolean): void {
  const from = end ? JOIN : 0, length = bodyLength + from, X: At = (d) => XB(d - from);
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, s, end, length, obb)); });
  m.scope("roof", () => { roof(m, X, end, length); if (end) cabGrille(m, X); });
  for (const d of end ? [length] : [0, length]) m.scope("end wall", () => endWall(m, X, d, d === 0 ? -1 : 1));
  m.scope("underfloor", () => underfloor(m, X, end, trucks.map((d) => d + from), length));
}

// ---------------------------------------------------------------------------
// the bogies: 2.7 m between the axles, 890 mm wheels, the tilting bolster on tall coil springs

export const BOGIE = { half: 1.35, r: 0.445 } as const;
function wheelset(m: MeshBuilder, x: number): void {
  const N = 18, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.085, 0, x, ay);
    m.sweep("steel", "z", axle, -0.92, axle, 0.92);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheelPlate", "z", ngon(14, r * 0.8, 0, x, ay), side(s, 0.8, 0.818));
      extrude(m, "wheel", "z", ngon(8, 0.12, 0, x, ay), side(s, 0.818, 0.855));
      extrude(m, "damper", "z", ngon(10, 0.29, 0, x, ay), side(s, 0.3, 0.4));
    }
  });
}

/** One bogie at xc: closed side beams, axle boxes on their arms, the coil springs and the slanting damper on its grey bracket outside. */
export function iceTBogie(m: MeshBuilder, xc: number): void {
  const { half, r } = BOGIE, top = 0.79, under = BODY.A - 0.01, ay = r * Math.cos(Math.PI / 18);
  for (const k of [-1, 1]) wheelset(m, xc + k * half);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const hi: readonly Pt[] = [[0, 0.56], [0.46, 0.56], [0.74, top], [half + 0.34, top]], lo: readonly Pt[] = [[half + 0.34, top - 0.17], [half - 0.22, top - 0.2], [0.6, 0.24], [0, 0.24]];
      for (const k of [-1, 1]) {
        const p = [...hi, ...lo].map((q): [number, number] => [xc + k * q[0], q[1]]);
        extrude(m, "bogieFrame", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.88, 1.09));
        const x = xc + k * half;
        // the axle box, its arm in to the frame, the spring on it, the upright damper beside it
        extrude(m, "bogieLight", "z", ngon(10, 0.17, 0, x, ay), side(s, 0.86, 1.14));
        extrude(m, "bogieFrame", "z", ngon(8, 0.1, 0, x, ay), side(s, 1.14, 1.19));
        const arm: Array<[number, number]> = [[x - k * 0.1, ay - 0.1], [x - k * 0.1, ay + 0.1], [x - k * 0.72, 0.5], [x - k * 0.72, 0.33]];
        extrude(m, "bogieLight", "z", k > 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 0.93, 1.13));
        m.prism("spring", ngon(10, 0.12, 0, x, s * 0.99), ay + 0.12, top - 0.14, false);
        m.rod("damper", [x + k * 0.26, 0.34, s * 1.14], [x + k * 0.26, 0.76, s * 1.14], 0.042, 8);
        block(m, "bogieLight", Math.min(x, x + k * 0.3), Math.max(x, x + k * 0.3), 0.3, 0.37, ...side(s, 1.0, 1.2));
        // the brake's calliper, the sand pipe and guard ahead of the wheel, a cable's loop
        block(m, "caseDark", xc + k * (half - 0.64) - 0.09, xc + k * (half - 0.64) + 0.09, 0.3, 0.64, ...side(s, 0.54, 0.872));
        m.rod("caseGrey", [xc + k * (half + 0.3), 0.68, s * 0.94], [xc + k * (half + 0.47), 0.2, s * 0.76], 0.024, 6);
        const loop: Vec3[] = [[x - k * 0.2, top + 0.02, s * 1.12], [x - k * 0.02, 0.6, s * 1.2], [x + k * 0.16, 0.44, s * 1.2], [x + k * 0.3, 0.6, s * 1.17]];
        for (let i = 0; i < 3; i++) m.rod("cable", loop[i]!, loop[i + 1]!, 0.018, 4);
        // the bolster's tall coils between the beam and the body, wound in turns
        const cx = xc + k * 0.25;
        m.prism("springCore", ngon(8, 0.11, 0, cx, s * 0.98), 0.56, under - 0.03);
        for (let i = 0; i < 4; i++) m.rod("spring", [cx, 0.58 + i * 0.09, s * 0.98], [cx, 0.635 + i * 0.09, s * 0.98], 0.165, 8);
        m.rod("bogieLight", [cx, under - 0.06, s * 0.98], [cx, under, s * 0.98], 0.19, 8);
      }
      // the grey bracket hanging from the body, the damper slanting down from it to the beam
      const plate: Array<[number, number]> = [[xc - 0.95, 0.76], [xc - 0.2, 0.76], [xc - 0.13, under], [xc - 1.02, under]];
      extrude(m, "bracket", "z", plate, side(s, 1.2, 1.25));
      m.rod("damper", [xc - 0.86, 0.72, s * 1.17], [xc - 0.1, 0.48, s * 1.19], 0.06, 8);
      m.rod("rail", [xc - 0.1, 0.48, s * 1.19], [xc + 0.42, 0.33, s * 1.18], 0.032, 8);
      block(m, "bogieLight", xc + 0.34, xc + 0.52, 0.22, 0.44, ...side(s, 1.07, 1.24));
      // the equipment box beside the outer wheel
      block(m, "caseGrey", xc + 0.72, xc + 1.12, 0.52, 0.76, ...side(s, 1.1, 1.3));
      block(m, "caseDark", xc + 0.78, xc + 1.06, 0.76, 0.86, ...side(s, 1.1, 1.26));
      // the rail brake between the wheels on its hangers
      block(m, "caseDark", xc - 0.58, xc + 0.58, 0.07, 0.17, ...side(s, 0.68, 0.8));
      for (const k of [-0.46, 0.4]) block(m, "bogieFrame", xc + k, xc + k + 0.06, 0.17, 0.3, ...side(s, 0.7, 0.9));
    }
    // the bolster, the gear on the inner axles and the cross beams fill the frame
    block(m, "caseDark", xc - 0.82, xc + 0.82, 0.52, 0.9, -0.72, 0.72);
    block(m, "bogieFrame", xc - 0.34, xc + 0.34, 0.8, under - 0.02, -0.86, 0.86);
    for (const x of [-0.3, 0.3]) block(m, "bogieFrame", xc + x - 0.13, xc + x + 0.13, 0.28, 0.5, -0.88, 0.88);
    for (const k of [-1, 1]) block(m, "bogieFrame", xc + k * (half + 0.29) - 0.04, xc + k * (half + 0.29) + 0.04, top - 0.15, top - 0.02, -0.88, 0.88);
  });
}
