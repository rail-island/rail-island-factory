// The cars of the Taipei Metro C301 (taipeiC301.ts) behind the cab front (taipeiC301Face.ts): measures, paint,
// the stainless section, the outside sliding doors, the ribbed roof, the inner ends, the bogies and the cases.
//
// Measured on the photographs in assets/taipei-c301/ through cameras fitted to five fronts (cars 1034, 138 and
// 102 of the sets shown) and to the side of car 3014, scaled by the published width of 3.18 m; heights agree
// with the published 3.585 m over the rail within 3 cm. d is metres behind the front (or behind a car's
// leading end wall), y metres over the rail, s the side (+1 the +Z one).

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { drawShell, sliceCabin, type SliceBody, type SliceDoorway } from "./sliceBody.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { openable, plugMove } from "./doors.ts";
import { block, side } from "./vehicleParts.ts";

export type At = (d: number) => number;
/** The driving motor car, the trailer and the intermediate motor car, whose leading end closes the three-car set. */
export type C301Car = "dm1" | "t" | "m2";

/** The body from the front (or the leading end wall) to the rear end wall. */
export const BODY_LENGTH: Record<C301Car, number> = { dm1: 23.12, t: 22.6, m2: 22.6 };
/** Half the 0.9 m between two bodies: a car's coupling plane behind its end wall. */
export const HALF_GAP = 0.45;
/** The front coupler's face ahead of the front, and the one at the intermediate motor car's set end. */
export const FRONT_COUPLER = 0.25;
export const SET_COUPLER = 0.32;
export const COUPLER_Y = 0.69;

/** Half the 3.18 m width; the side stands upright to FOLD and leans in over it to the eaves at SHOULDER. */
export const W = 1.585;
export const BOTTOM = 0.87;
export const SILL = 0.93;
export const FOLD = 1.65;
export const SHOULDER = 3.04;
export const HEIGHT = 3.61;
const TOP_W = 1.446;
/** The roof between the eaves and the crown, [z, y]. */
export const ROOF: readonly Pt[] = [[1.45, 3.2], [1.4, 3.3], [1.27, 3.385], [1.05, 3.46], [0.75, 3.53], [0.4, 3.588]];
/** Where the front's moulding meets the car's own side. */
export const JOIN = 0.57;

/** The blue band along the car, and its lower run across the front to behind the cab door. */
export const BAND: Pt = [1.53, 1.84];
export const FRONT_BAND: Pt = [1.21, 1.53];

const DOOR_W = 1.87;
const DOOR_PITCH = 5.58;
export const DOOR_Y: Pt = [1.13, 3.045];
/** The leaves run outside the body side, this far off it. */
const LEAF_OUT = 0.055;
const WINDOW: Pt = [2.11, 2.95];
const LEAF_WINDOW: Pt = [2.1, 2.93];

export const isCab = (car: C301Car): boolean => car === "dm1";
/** Door centres behind the front of the car. */
export function doorCentres(car: C301Car): number[] {
  const first = isCab(car) ? 3.45 : 2.93;
  return [0, 1, 2, 3].map((i) => first + i * DOOR_PITCH);
}
/** The windows: two between two doors, one behind the last door, one ahead of a middle car's first. */
export function windowSpans(car: C301Car): Pt[] {
  const c = doorCentres(car), out: Pt[] = [], h = DOOR_W / 2;
  if (!isCab(car)) out.push([c[0]! - h - 1.5, c[0]! - h - 0.5]);
  for (let i = 0; i + 1 < c.length; i++) out.push([c[i]! + h + 0.52, c[i]! + h + 1.64], [c[i + 1]! - h - 1.64, c[i + 1]! - h - 0.52]);
  const last = c[c.length - 1]!;
  out.push([last + h + 0.5, last + h + 1.5]);
  return out;
}
export const WHEELBASE = 2.5;
export const WHEEL_R = 0.425;
export const BOGIE_CENTRES = 15.8;
export function bogieCentres(car: C301Car): Pt {
  const rear = BODY_LENGTH[car] - 3.4;
  return [rear - BOGIE_CENTRES, rear];
}

// ---------------------------------------------------------------------------
// paint

const c = (color: string, roughness = 0.45, metallic?: number): MaterialSpec => ({ color, roughness, ...(metallic !== undefined ? { metallic } : {}) });
export const PALETTE: Record<string, MaterialSpec> = {
  ...INTERIOR_PALETTE,
  // brushed stainless sides, the smoother moulding of the front, the blue band
  steelSide: c("#b1aea6", 0.38, 0.2), steelLeaf: c("#b5b2aa", 0.38, 0.2), sillGrey: c("#908d87", 0.5, 0.2), eave: c("#c2c1bc", 0.35, 0.2), ledge: c("#a9a69f", 0.45, 0.2), ledgeEnd: c("#77746e", 0.5, 0.2),
  cap: c("#c9cacb", 0.35, 0.2), capSeam: c("#6f7072", 0.6), blue: c("#2264c6", 0.4), blueSeam: c("#153f80", 0.5), blueDeep: c("#1b3a70", 0.5),
  seam: c("#7d7a74", 0.6), rubber: c("#26282b", 0.85), leafEdge: c("#2b2e33", 0.8), gasket: c("#1d1f21", 0.8), frameBright: c("#cfceca", 0.35, 0.3),
  mask: c("#474a4e", 0.45), maskSeam: c("#1f2123", 0.7), paneFrame: c("#2c2e31", 0.6),
  glass: { ...c("#30373b", 0.12, 0.2), glass: true }, cabGlass: { ...c("#5a6c75", 0.1, 0.25), glass: true }, doorGlass: { ...c("#2b3235", 0.12, 0.2), glass: true },
  blind: c("#b9b7bc", 0.4), destination: { ...c("#d8382c", 0.35), lamp: { role: "head" } }, setDigits: { ...c("#cfdc4a", 0.35), lamp: { role: "head" } },
  lampClear: { ...c("#f1efe2", 0.15), lamp: { role: "head" } }, lampRed: { ...c("#c2202c", 0.3), lamp: { role: "tail" } }, lampRing: c("#8f9296", 0.35, 0.4), lampRim: c("#c7c9cb", 0.3, 0.4), amber: { ...c("#f08a1c", 0.3) }, topLens: c("#45242a", 0.35),
  bumper: c("#3d3f42", 0.75), bumperDark: c("#232527", 0.85), handrail: c("#d6d5d1", 0.3, 0.3), wiper: c("#17181a", 0.6),
  yellow: c("#e3b22c", 0.5), yellowInk: c("#6d5722", 0.6), sticker: c("#3aa6cf", 0.5), stickerDark: c("#3a6cab", 0.5), stickerGreen: c("#2f8f77", 0.5), plate: c("#c9c4b3", 0.5), ink: c("#1f2023", 0.5),
  signalBox: c("#8d8b86", 0.5, 0.2), signalLens: c("#2b2b2e", 0.4), signalLit: c("#e2571f", 0.35),
  roof: c("#938b7f", 0.7), roofRib: c("#aca394", 0.65), roofCove: c("#b8b4ab", 0.45, 0.2), roofSeam: c("#7a6350", 0.8), vent: c("#2f2d2b", 0.9),
  endWall: c("#7f8183", 0.6), bellows: c("#2b2d2f", 0.9), bellowsTop: c("#85857f", 0.8), cable: c("#8b8a86", 0.6), endDark: c("#37393b", 0.85),
  under: c("#252628", 0.85), underframe: c("#303234", 0.85), caseGrey: c("#54565a", 0.7), caseDark: c("#3e4043", 0.75), grille: c("#26221f", 0.9), grilleBar: c("#4b443c", 0.85), tank: c("#606367", 0.6), label: c("#d9d6c8", 0.5),
  bogie: c("#4c4b49", 0.75), bogieLight: c("#6b6862", 0.7), spring: c("#6a6259", 0.8), springDark: c("#2a2927", 0.9), axleCap: c("#7a6554", 0.7), shoeBox: c("#a5835c", 0.7), hose: c("#1d1e20", 0.8),
  wheel: c("#4a4b4d", 0.6, 0.2), tread: c("#777a7d", 0.45, 0.4), coupler: c("#7b7e82", 0.5, 0.2), couplerDark: c("#2e3033", 0.7),
};

// ---------------------------------------------------------------------------
// the section and paint on it

export function section(car: C301Car): SliceBody {
  const L = BODY_LENGTH[car];
  return {
    length: L, B: () => BOTTOM, wl: () => 1.54, A: () => SILL, wa: () => W, Y: () => FOLD, w: () => W, S: () => SHOULDER, C: () => HEIGHT,
    edges: () => [], lean: TOP_W / W, arc: ROOF.length + 1, arcProfile: () => ROOF, foldLower: true, stations: [isCab(car) ? JOIN : 0, L],
  };
}
const shellMat = (k: number): string => (k === 0 ? "under" : k === 1 ? "sillGrey" : k <= 3 ? "steelSide" : k <= 6 ? "roofCove" : "roof");

const LEAN = (W - TOP_W) / (SHOULDER - FOLD);
/** The side's half width at height y. */
export const sideZ = (y: number): number => (y <= FOLD ? W : W - LEAN * (y - FOLD));

/** The part of a convex polygon [d, y] over (up 1) or under (up -1) the height h. */
function cutAt(poly: readonly Pt[], h: number, up: number): Pt[] {
  const out: Pt[] = [];
  for (let k = 0; k < poly.length; k++) {
    const a = poly[k]!, b = poly[(k + 1) % poly.length]!, f = (a[1] - h) * up, g = (b[1] - h) * up;
    if (f >= -1e-9) out.push(a);
    if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) out.push([a[0] + ((b[0] - a[0]) * f) / (f - g), h]);
  }
  return out;
}
const area2 = (a: Pt, b: Pt, e: Pt): number => Math.abs((b[0] - a[0]) * (e[1] - a[1]) - (e[0] - a[0]) * (b[1] - a[1]));

/** A convex polygon [d, y] laid on side s, `proud` off it, folding with the side; with `deep`, its edges run that far back in `edge`. */
export function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number, deep = 0, edge = mat): void {
  const at = (q: Pt, off: number): Vec3 => [X(q[0]), q[1], s * (sideZ(q[1]) + off)];
  for (const up of [1, -1]) {
    const p = cutAt(poly, FOLD, up);
    if (p.length < 3) continue;
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (area2(p[0]!, p[k]!, p[k + 1]!) > 1e-7) pts.push(at(p[0]!, proud), at(p[k]!, proud), at(p[k + 1]!, proud));
    if (pts.length) m.facets(mat, pts, [0, up > 0 ? LEAN : 0, s]);
  }
  if (deep <= 0) return;
  // the edges, a whole ring of the outline cut at the fold too
  const ring: Pt[] = [];
  for (let k = 0; k < poly.length; k++) {
    const a = poly[k]!, b = poly[(k + 1) % poly.length]!;
    ring.push(a);
    if ((a[1] - FOLD) * (b[1] - FOLD) < -1e-9) ring.push([a[0] + ((b[0] - a[0]) * (FOLD - a[1])) / (b[1] - a[1]), FOLD]);
  }
  const mid: Pt = [ring.reduce((t, q) => t + q[0], 0) / ring.length, ring.reduce((t, q) => t + q[1], 0) / ring.length];
  for (let k = 0; k < ring.length; k++) {
    const a = ring[k]!, b = ring[(k + 1) % ring.length]!;
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6) continue;
    let n: Pt = [b[1] - a[1], a[0] - b[0]];
    if (n[0] * ((a[0] + b[0]) / 2 - mid[0]) + n[1] * ((a[1] + b[1]) / 2 - mid[1]) < 0) n = [-n[0], -n[1]];
    m.facets(edge, [at(a, proud), at(b, proud), at(b, proud - deep), at(a, proud), at(b, proud - deep), at(a, proud - deep)], [-n[0], n[1], 0]);
  }
}
export const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
/** A rectangle with rounded corners, `k` pieces each. */
export function rounded(d0: number, d1: number, y0: number, y1: number, r: number, k = 4): Pt[] {
  const out: Pt[] = [];
  const at: ReadonlyArray<readonly [number, number, number]> = [[d1 - r, y1 - r, 0], [d0 + r, y1 - r, 1], [d0 + r, y0 + r, 2], [d1 - r, y0 + r, 3]];
  for (const [cd, cy, a] of at) for (let i = 0; i <= k; i++) { const t = ((a + i / k) * Math.PI) / 2; out.push([cd + r * Math.cos(t), cy + r * Math.sin(t)]); }
  return out;
}
/** Loose triangles [u, v] read from the left on side s, about (d, y). */
function read(m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud: number): void {
  if (tris.length) m.facets(mat, tris.map(([u, v]): Vec3 => [X(d - s * u), y + v, s * (sideZ(y + v) + proud)]), [0, 0, s]);
}
/** A box on side s, `z0` to `z1` off the side at its foot's height. */
function boxOn(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void {
  const z = sideZ((y0 + y1) / 2);
  block(m, mat, X(d1), X(d0), y0, y1, ...side(s, z + z0, z + z1));
}
/** A round bar along the side at half widths off it, from (d, y0) to (d, y1), on two feet. */
function handrail(m: MeshBuilder, X: At, s: number, d: number, y0: number, y1: number): void {
  const off = 0.044;
  m.rod("handrail", [X(d), y0, s * (sideZ(y0) + off)], [X(d), y1, s * (sideZ(y1) + off)], 0.016, 6);
  for (const y of [y0 + 0.02, y1 - 0.02]) m.rod("handrail", [X(d), y, s * (sideZ(y) - 0.01)], [X(d), y, s * (sideZ(y) + off)], 0.014, 5, false);
}

// ---------------------------------------------------------------------------
// the sides

/** The metro's emblem: two interlocked hooks, each the other turned half round; [u, v] in metres about its middle. */
function emblem(): Pt[] {
  const px: ReadonlyArray<ReadonlyArray<Pt>> = [
    [[90, 472], [170, 295], [425, 310], [340, 495]],
    [[270, 300], [355, 92], [430, 160], [355, 308]],
    [[355, 92], [575, 100], [590, 168], [430, 160]],
    [[465, 190], [630, 195], [660, 308], [410, 300]],
  ];
  const at = (p: Pt): Pt => [(p[0] - 455) * 0.00097, -(p[1] - 417 - 0.035 * (p[0] - 455)) * 0.00058], out: Pt[] = [];
  for (const q of px) for (const e of [1, -1]) for (let k = 1; k + 1 < q.length; k++) for (const p of [q[0]!, q[k]!, q[k + 1]!]) { const a = at(p); out.push([e * a[0], e * a[1]]); }
  return out;
}
/** A double door: two leaves sliding on the outside of the body, dark rubber on their edges, the yellow notice over the tall panes. */
function sideDoor(m: MeshBuilder, X: At, s: number, centre: number, front: boolean): void {
  const h = DOOR_W / 2, [y0, y1] = DOOR_Y;
  m.scope("doorway", () => {
    // the frame round the opening, under the leaves' edges
    for (const e of [-1, 1]) paint(m, X, s, "rubber", rect(centre + e * (h - 0.03) - 0.028, centre + e * (h - 0.03) + 0.028, y0 - 0.005, y1 - 0.03), 0.004);
  });
  openable(m, (mm, o) => {
    for (const e of [-1, 1]) {
      // the two rubber edges meet
      const d0 = e < 0 ? centre - h : centre, d1 = d0 + h, mid = (d0 + d1) / 2;
      mm.moved(plugMove(o, s, -e * (h - 0.02), 0.012), () => {
        mm.scope("leaf", () => {
          paint(mm, X, s, "steelLeaf", rect(d0 + 0.02, d1 - 0.02, y0, BAND[0]), LEAF_OUT);
          paint(mm, X, s, "blue", rect(d0 + 0.02, d1 - 0.02, BAND[0], BAND[1]), LEAF_OUT);
          paint(mm, X, s, "steelLeaf", rect(d0 + 0.02, d1 - 0.02, BAND[1], y1 - 0.105), LEAF_OUT);
          paint(mm, X, s, "yellow", rect(d0 + 0.02, d1 - 0.02, y1 - 0.105, y1 - 0.01), LEAF_OUT);
          paint(mm, X, s, "steelLeaf", rect(d0 + 0.02, d1 - 0.02, y1 - 0.01, y1), LEAF_OUT);
          // the rubber edges, wrapping to the body, and the leaf's back
          for (const [a, b] of [[d0, d0 + 0.02], [d1 - 0.02, d1]] as Pt[]) paint(mm, X, s, "leafEdge", rect(a, b, y0, y1), LEAF_OUT);
          rim(mm, X, s, rect(d0, d1, y0, y1), LEAF_OUT, LEAF_OUT - 0.006);
          back(mm, X, s, d0, d1);
        });
        mm.scope("notice", () => { for (const v of [y1 - 0.052, y1 - 0.075]) paint(mm, X, s, "yellowInk", rect(mid - 0.3, mid - 0.02, v, v + 0.012), LEAF_OUT + 0.004); });
        const w = 0.23, at = mid;
        mm.scope("rim", () => paint(mm, X, s, "gasket", rounded(at - w - 0.03, at + w + 0.03, LEAF_WINDOW[0] - 0.03, LEAF_WINDOW[1] + 0.03, 0.13, 3), LEAF_OUT + 0.004));
        mm.scope("glass", () => paint(mm, X, s, "doorGlass", rounded(at - w, at + w, LEAF_WINDOW[0], LEAF_WINDOW[1], 0.1, 3), LEAF_OUT + 0.008));
        mm.scope("grip", () => paint(mm, X, s, "gasket", rect(centre + e * 0.07 - 0.008, centre + e * 0.07 + 0.008, 1.27, 1.36), LEAF_OUT + 0.004));
        // the wheelchair signs on the first door
        if (front) mm.scope("sign", () => paint(mm, X, s, e * s > 0 ? "sticker" : "stickerDark", rect(centre + e * 0.095 - 0.055, centre + e * 0.095 + 0.055, 2.42, 2.57), LEAF_OUT + 0.005));
      });
    }
  });
}
/** The four edges of a leaf down toward the body. */
function rim(m: MeshBuilder, X: At, s: number, box: readonly Pt[], proud: number, deep: number): void {
  const at = (q: Pt, off: number): Vec3 => [X(q[0]), q[1], s * (sideZ(q[1]) + off)];
  const d0 = box[0]![0], d1 = box[1]![0], y0 = box[0]![1], y1 = box[2]![1], lo = proud - deep;
  for (const [d, e] of [[d0, 1], [d1, -1]] as Pt[]) for (const [a, b] of [[y0, FOLD], [FOLD, y1]] as Pt[])
    m.facets("leafEdge", [at([d, a], proud), at([d, b], proud), at([d, b], lo), at([d, a], proud), at([d, b], lo), at([d, a], lo)], [e, 0, 0]);
  for (const [y, e] of [[y0, -1], [y1, 1]] as Pt[])
    m.facets("leafEdge", [at([d0, y], proud), at([d1, y], proud), at([d1, y], lo), at([d0, y], proud), at([d1, y], lo), at([d0, y], lo)], [0, e, 0]);
}
/** A leaf's inner face. */
function back(m: MeshBuilder, X: At, s: number, d0: number, d1: number): void {
  const at = (d: number, y: number): Vec3 => [X(d), y, s * (sideZ(y) + 0.006)];
  for (const [a, b] of [[DOOR_Y[0], FOLD], [FOLD, DOOR_Y[1]]] as Pt[]) m.facets("steelLeaf", [at(d0, a), at(d1, a), at(d1, b), at(d0, a), at(d1, b), at(d0, b)], [0, 0, -s]);
}

function sideWindow(m: MeshBuilder, X: At, s: number, d0: number, d1: number): void {
  m.scope("frame", () => paint(m, X, s, "frameBright", rounded(d0 - 0.035, d1 + 0.035, WINDOW[0] - 0.035, WINDOW[1] + 0.035, 0.14, 3), 0.006));
  m.scope("rim", () => paint(m, X, s, "gasket", rounded(d0 - 0.015, d1 + 0.015, WINDOW[0] - 0.015, WINDOW[1] + 0.015, 0.12, 3), 0.01));
  m.scope("glass", () => paint(m, X, s, "glass", rounded(d0 + 0.015, d1 - 0.015, WINDOW[0] + 0.015, WINDOW[1] - 0.015, 0.095, 3), 0.014));
}

/** The driver's door in its bright frame, a rail on either side, its tall pane and the step under it. */
function cabDoor(m: MeshBuilder, X: At, s: number): void {
  m.scope("frame", () => {
    paint(m, X, s, "seam", rect(0.655, 1.36, 1.03, 3.03), 0.004);
    paint(m, X, s, "eave", rect(0.67, 1.345, 1.045, 3.018), 0.007);
    paint(m, X, s, "seam", rounded(0.71, 1.305, 1.08, 2.985, 0.05, 2), 0.011);
  });
  m.scope("leaf", () => {
    const [a, b] = [0.725, 1.29];
    paint(m, X, s, "steelLeaf", rect(a, b, 1.095, FRONT_BAND[0]), 0.015);
    paint(m, X, s, "blue", rect(a, b, FRONT_BAND[0], FRONT_BAND[1]), 0.015);
    paint(m, X, s, "steelLeaf", rect(a, b, FRONT_BAND[1], 2.97), 0.015);
    paint(m, X, s, "gasket", rect(0.83, 1.22, 2.01, 2.9), 0.02);
    paint(m, X, s, "glass", rect(0.865, 1.185, 2.045, 2.865), 0.024);
    boxOn(m, X, s, "handrail", 0.76, 0.795, 1.72, 1.86, 0, 0.035);
  });
  m.scope("rails", () => { handrail(m, X, s, 0.69, 1.16, 2.22); handrail(m, X, s, 1.4, 1.18, 2.22); });
  // the foot plate on its two legs under the sill
  m.scope("step", () => {
    for (const d of [0.98, 1.38]) block(m, "caseGrey", X(d + 0.03), X(d - 0.03), 0.52, BOTTOM + 0.01, ...side(s, 1.355, 1.495));
    block(m, "caseGrey", X(1.41), X(0.95), 0.49, 0.53, ...side(s, 1.36, 1.53));
  });
}

const digits = (text: string, h: number): Pt[] => {
  const w = h * 0.56, g = h * 0.24;
  return strokeText(text, -strokeWidth(text, w, g) / 2, 0, h, w, g, false, h * 0.15).map(([u, v]): Pt => [u, v]);
};
function numberPlate(m: MeshBuilder, X: At, s: number, text: string, d: number): void {
  paint(m, X, s, "plate", rect(d - 0.215, d + 0.215, 1.105, 1.24), 0.004);
  read(m, X, s, "ink", digits(text, 0.1), d, 1.122, 0.009);
}

/** One side of a car. */
function drawSide(m: MeshBuilder, X: At, s: number, car: C301Car, number: string): void {
  const L = BODY_LENGTH[car], cab = isCab(car), centres = doorCentres(car), windows = windowSpans(car);
  const from = cab ? JOIN : 0;
  m.scope("doors", () => centres.forEach((d, i) => m.scope(`door ${i + 1}`, () => sideDoor(m, X, s, d, cab && i === 0))));
  m.scope("windows", () => windows.forEach((w, i) => m.scope(`window ${i + 1}`, () => sideWindow(m, X, s, w[0], w[1]))));
  m.scope("band", () => {
    const stops = [from, ...centres.flatMap((d) => [d - DOOR_W / 2, d + DOOR_W / 2]), L];
    for (let i = cab ? 2 : 0; i + 1 < stops.length; i += 2) paint(m, X, s, "blue", rect(stops[i]!, stops[i + 1]!, BAND[0], BAND[1]), 0.004);
    if (!cab) return;
    // behind the cab door the band climbs to the saloon's height
    const [f0, f1] = FRONT_BAND, end = stops[1]!;
    paint(m, X, s, "blue", rect(JOIN, 0.655, f0, f1), 0.004);
    const top: Pt[] = [[1.36, f1], [1.46, 1.545], [2.08, 1.79], [2.24, 1.83], [2.36, BAND[1]], [end, BAND[1]]], low: Pt[] = [[1.36, f0], [1.5, f0 + 0.015], [2.17, 1.485], [2.3, 1.52], [2.4, BAND[0]], [end, BAND[0]]];
    for (let k = 0; k + 1 < top.length; k++) paint(m, X, s, "blue", [low[k]!, low[k + 1]!, top[k + 1]!, top[k]!], 0.004);
  });
  m.scope("panel seam", () => {
    const stops = [cab ? 1.42 : 0.03, ...centres.flatMap((d) => [d - DOOR_W / 2, d + DOOR_W / 2]), L - 0.03];
    for (let i = 0; i + 1 < stops.length; i += 2) paint(m, X, s, "seam", rect(stops[i]!, stops[i + 1]!, 1.905, 1.912), 0.003);
  });
  if (cab) {
    m.scope("cab door", () => cabDoor(m, X, s));
    m.scope("emblem", () => read(m, X, s, "blue", emblem(), 1.96, 2.21, 0.005));
    m.scope("door signal", () => {
      boxOn(m, X, s, "signalBox", 1.55, 1.73, 2.76, 3.0, -0.02, 0.1);
      for (const [y, lit] of [[2.93, 0], [2.88, 0], [2.82, 1]] as Pt[]) {
        const z = sideZ(2.88) + 0.1, lens = (r: number): Pt[] => ngon(8, r, 0, X(1.64), y).map((p): Pt => [p[0], p[1]]);
        m.sweep(lit ? "signalLit" : "signalLens", "z", lens(0.024), s > 0 ? z - 0.01 : -z - 0.012, lens(0.024), s > 0 ? z + 0.012 : -z + 0.01);
      }
      // its lamps show forward too
      for (const [y, lit] of [[2.93, 0], [2.88, 0], [2.82, 1]] as Pt[]) block(m, lit ? "signalLit" : "signalLens", X(1.55), X(1.54), y - 0.018, y + 0.018, ...side(s, sideZ(2.88) + 0.03, sideZ(2.88) + 0.07));
    });
  }
  m.scope("side lamp", () => {
    // the door lamp between the windows amidships, the green notice under the band
    const d = (centres[1]! + centres[2]!) / 2;
    boxOn(m, X, s, "gasket", d - 0.05, d + 0.05, 2.84, 2.93, -0.01, 0.06);
    boxOn(m, X, s, "signalLit", d - 0.025, d + 0.025, 2.86, 2.91, 0.05, 0.075);
    paint(m, X, s, "stickerGreen", rect(d - 0.6, d - 0.46, 1.3, 1.45), 0.005);
  });
  m.scope("running number", () => {
    if (cab) numberPlate(m, X, s, number, 1.69);
    else numberPlate(m, X, s, number, 0.6);
    numberPlate(m, X, s, number, L - 0.6);
  });
  // the eaves over the doors with the rounded gutter, and the ledge under every door
  m.scope("eaves", () => {
    const g: Pt[] = [[s * 1.43, 3.03], [s * 1.5, 3.03], [s * 1.51, 3.05], [s * 1.51, 3.2], [s * 1.485, 3.26], [s * 1.43, 3.29], [s * 1.38, 3.3]];
    m.sweep("eave", "x", g, X(L - 0.004), g, X(cab ? 0.5 : 0.004));
    for (let d = from + 3.3; d < L - 1; d += 5.58) paint(m, X, s, "seam", [[d, 3.05], [d + 0.008, 3.05], [d + 0.008, 3.2], [d, 3.2]], 1.513 - sideZ(3.125) + 0.008);
  });
  m.scope("ledges", () => centres.forEach((d) => {
    const g = (dy: number, o: number): Pt[] => [[s * 1.57, 0.935 + dy], [s * (1.6 - o), 0.94 + dy], [s * (1.645 - o), 1.075], [s * (1.645 - o), 1.115], [s * 1.57, 1.12]];
    m.sweep("ledge", "x", g(0, 0), X(d + 1.75), g(0, 0), X(d - 1.75));
    for (const e of [-1, 1]) {
      const a = X(d + e * 1.75), b = X(d + e * 1.8);
      m.sweep("ledgeEnd", "x", g(0, 0.002), a, g(0.07, 0.012), b);
    }
  }));
}

// ---------------------------------------------------------------------------
// the roof

/** The roof's height at half width z. */
export function roofY(z: number): number {
  const p: Pt[] = [...ROOF.map((q): Pt => [q[0], q[1]]), [0, HEIGHT]];
  for (let i = 0; i + 1 < p.length; i++) { const a = p[i]!, b = p[i + 1]!; if (z <= a[0] && z >= b[0]) return a[1] + ((b[1] - a[1]) * (a[0] - z)) / (a[0] - b[0]); }
  return ROOF[0]![1];
}
/** The lengthwise ribs of the roof sheets, the rusty joint along the crown and the air-conditioning grilles at both ends. */
function drawRoof(m: MeshBuilder, X: At, car: C301Car): void {
  const L = BODY_LENGTH[car], d0 = isCab(car) ? JOIN + 0.02 : 0.03, d1 = L - 0.03;
  m.scope("ribs", () => {
    for (const s of [1, -1]) for (let i = 0; i < 12; i++) {
      const z = 0.09 + i * 0.098, w = 0.027, up = 0.016;
      const P = (d: number, u: number, y: number): Vec3 => [X(d), roofY(z + u) + y, s * (z + u)];
      const strip = (u0: number, v0: number, u1: number, v1: number, n: Vec3): void => m.facets("roofRib", [P(d0, u0, v0), P(d1, u0, v0), P(d1, u1, v1), P(d0, u0, v0), P(d1, u1, v1), P(d0, u1, v1)], n);
      strip(-w, up, w, up, [0, 1, s * 0.1]);
      strip(-w - 0.008, 0, -w, up, [0, 0.3, -s]);
      strip(w, up, w + 0.008, 0, [0, 0.3, s]);
      for (const [d, e] of [[d0, 1], [d1, -1]] as Pt[]) m.facets("roofRib", [P(d, -w, 0), P(d, w, 0), P(d, w, up), P(d, -w, 0), P(d, w, up), P(d, -w, up)], [e, 0, 0]);
    }
  });
  m.scope("joint", () => { for (const s of [1, -1]) m.facets("roofSeam", [[X(d0), HEIGHT + 0.004, 0], [X(d1), HEIGHT + 0.004, 0], [X(d1), roofY(0.03) + 0.004, s * 0.03], [X(d0), HEIGHT + 0.004, 0], [X(d1), roofY(0.03) + 0.004, s * 0.03], [X(d0), roofY(0.03) + 0.004, s * 0.03]], [0, 1, 0]); });
  m.scope("grilles", () => {
    const patch = (s: number, mat: string, a: number, b: number, z0: number, z1: number, off: number): void => {
      m.facets(mat, [[X(a), roofY(z0) + off, s * z0], [X(b), roofY(z0) + off, s * z0], [X(b), roofY(z1) + off, s * z1], [X(a), roofY(z0) + off, s * z0], [X(b), roofY(z1) + off, s * z1], [X(a), roofY(z1) + off, s * z1]], [0, 1, s * 0.3]);
    };
    // from each end wall inward: two open wells, then three rows of four slots
    const ends: ReadonlyArray<readonly [number, number]> = [[isCab(car) ? 1.0 : 0.43, 1], [L - 0.43, -1]];
    for (const [at, e] of ends) for (const s of [1, -1]) {
      const d = (q: number): number => at + e * q;
      const p = (q: number, z: number): Vec3 => [X(d(q)), roofY(z) + 0.022, s * z];
      m.slab("roof", [p(-0.06, 0.88), p(1.72, 0.88), p(1.72, 1.24), p(-0.06, 1.24)], [0, -0.07, 0]);
      for (const q of [0.02, 0.5]) {
        patch(s, "vent", d(q), d(q + 0.37), 0.93, 1.19, 0.026);
        patch(s, "roof", d(q + 0.16), d(q + 0.2), 0.93, 1.19, 0.03);
      }
      for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) patch(s, "vent", d(1.04 + i * 0.17), d(1.12 + i * 0.17), 0.93 + k * 0.095, 1.0 + k * 0.095, 0.026);
    }
  });
}

// ---------------------------------------------------------------------------
// the inner ends

/** The bellows across an inner end, [z, y]. */
export const BELLOWS_WALL: Pt[] = [[-1.28, 1.03], [1.28, 1.03], [1.28, 3.08], [1.02, 3.33], [0.5, 3.45], [-0.5, 3.45], [-1.02, 3.33], [-1.28, 3.08]];
/** An inner end at the wall `wall`, looking toward e (+1 the leading end), up to the coupling plane at `face`. */
function innerEnd(m: MeshBuilder, X: At, e: number, wall: number, face: number, gangway: boolean): void {
  const span = (a: number, b: number): Pt => (a < b ? [a, b] : [b, a]);
  const at = (d: number): number => X(wall - e * d);
  m.scope("end wall", () => {
    const [a, b] = span(at(-0.01), at(0.02));
    // the dark field round the wide gangway, jumper sockets, the posts at the corners
    block(m, "endDark", a, b, 1.005, 3.3, -1.3, 1.3);
    for (const s of [-1, 1]) {
      block(m, "sillGrey", ...span(at(-0.012), at(0.045)), 1.01, 2.98, ...side(s, 1.36, 1.42));
      for (const y of [1.35, 1.8, 2.25, 2.7]) block(m, "caseDark", ...span(at(0), at(0.07)), y - 0.05, y + 0.05, ...side(s, 1.31, 1.35));
    }
    block(m, "bumper", ...span(at(-0.014), at(0.09)), 0.88, 1.0, -1.42, 1.42);
  });
  // the wide bellows, open toward the next car, its top a grey sheet
  if (gangway) m.scope("gangway", () => {
    const depth = Math.abs(X(face) - X(wall)) - 0.01, folds = 6;
    const walls = (g: number): ReadonlyArray<Pt> => BELLOWS_WALL.map(([z, y]): Pt => [z - Math.sign(z) * g, y - (y > 2 ? g : -g)]);
    // the four cables hanging on either side, half of each loop
    for (const s of [-1, 1]) for (const y of [2.72, 2.27, 1.82, 1.37]) {
      const p = (u: number, v: number): Vec3 => [at(u), v, s * 1.335];
      const loop = [p(0.06, y), p(0.17, y - 0.09), p(0.3, y - 0.15), p(depth, y - 0.18)];
      for (let i = 0; i + 1 < loop.length; i++) m.rod("cable", loop[i]!, loop[i + 1]!, 0.014, 5);
    }
    for (let k = 0; k < folds; k++) {
      const [a, b] = span(at(0.015 + ((depth - 0.015) * k) / folds), at(0.015 + ((depth - 0.015) * (k + 1)) / folds)), out = walls(k % 2 ? 0.04 : 0), inn = walls(0.13);
      for (let i = 0; i < out.length; i++) {
        const n = (i + 1) % out.length, quad: Pt[] = [out[i]!, out[n]!, inn[n]!, inn[i]!];
        m.sweep(out[i]![1] > 3 && out[n]![1] > 3 ? "bellowsTop" : "bellows", "x", quad, a, quad, b);
      }
    }
  });
  m.scope("coupler", () => {
    const bar = ngon(8, 0.075, Math.PI / 8, 0, COUPLER_Y);
    const [a, b] = span(at(-1.0), X(face) + (X(wall) - X(face)) * 0.02);
    m.sweep("couplerDark", "x", bar, a, bar, b);
    block(m, "coupler", ...span(at(0.24), X(face)), COUPLER_Y - 0.12, COUPLER_Y + 0.12, -0.15, 0.15);
  });
}

// ---------------------------------------------------------------------------
// the running gear

function wheelset(m: MeshBuilder, x: number): void {
  const y = WHEEL_R * Math.cos(Math.PI / 24), axle = ngon(10, 0.08, 0, x, y);
  m.sweep("wheel", "z", axle, -1.0, axle, 1.0);
  for (const s of [-1, 1]) {
    const tyre = ngon(24, WHEEL_R, Math.PI / 24, x, y), disc = ngon(16, WHEEL_R * 0.8, 0, x, y);
    m.sweep("tread", "z", tyre, side(s, 0.665, 0.8)[0], tyre, side(s, 0.665, 0.8)[1]);
    m.sweep("wheel", "z", disc, side(s, 0.79, 0.815)[0], disc, side(s, 0.79, 0.815)[1]);
  }
}
/** The bolsterless bogie: a straight box frame outside the wheels, a pair of cone-shaped rubber springs at each axle box, the air springs, and the collector shoe amidships. */
export function drawBogie(m: MeshBuilder, x: number, motor: boolean): void {
  const h = WHEELBASE / 2, ay = WHEEL_R * Math.cos(Math.PI / 24);
  m.bogie(() => {
    for (const e of [-1, 1]) m.scope("wheelset", () => wheelset(m, x + e * h));
    for (const s of [-1, 1]) m.scope(s > 0 ? "right frame" : "left frame", () => {
      const [z0, z1] = side(s, 0.96, 1.2);
      const beam: Pt[] = [[x - 0.78, 0.4], [x + 0.78, 0.4], [x + 0.95, 0.6], [x + 0.95, 0.74], [x - 0.95, 0.74], [x - 0.95, 0.6]];
      m.sweep("bogie", "z", beam, z0, beam, z1);
      for (const e of [-1, 1]) {
        const X1 = (u: number): number => x + e * u;
        const arm: Pt[] = [[X1(0.9), 0.61], [X1(1.72), 0.63], [X1(1.72), 0.75], [X1(0.9), 0.73]];
        m.sweep("bogie", "z", arm, z0, arm, z1);
        // the axle box between its two springs
        for (const g of [-1, 1]) {
          const at = (r: number): Pt[] => ngon(9, r, 0, X1(h + g * 0.29), s * 1.12);
          m.loft("spring", at(0.12), 0.17, at(0.165), 0.22, false);
          m.loft("spring", at(0.165), 0.22, at(0.165), 0.36, false);
          m.loft("spring", at(0.165), 0.36, at(0.12), 0.43, false);
          m.loft("springDark", at(0.12), 0.43, at(0.1), 0.64, false);
          m.cap("spring", at(0.12), 0.17, false);
        }
        block(m, "bogieLight", X1(h) - 0.34, X1(h) + 0.34, 0.25, 0.32, ...side(s, 1.04, 1.19));
        block(m, "bogie", X1(h) - 0.13, X1(h) + 0.13, 0.3, 0.6, ...side(s, 0.9, 1.2));
        const cover = ngon(12, 0.13, 0, X1(h), ay), nut = ngon(8, 0.05, 0, X1(h), ay);
        m.sweep("axleCap", "z", cover, side(s, 1.19, 1.25)[0], cover, side(s, 1.19, 1.25)[1]);
        m.sweep("springDark", "z", nut, side(s, 1.245, 1.265)[0], nut, side(s, 1.245, 1.265)[1]);
      }
      m.scope("collector shoe", () => {
        block(m, "shoeBox", x - 0.24, x + 0.24, 0.38, 0.56, ...side(s, 1.19, 1.34));
        block(m, "caseDark", x - 0.08, x + 0.08, 0.27, 0.38, ...side(s, 1.23, 1.3));
        block(m, "caseDark", x - 0.13, x + 0.13, 0.235, 0.275, ...side(s, 1.2, 1.46));
        m.rod("hose", [x + 0.2, 0.52, s * 1.35], [x + 0.42, 0.33, s * 1.27], 0.016, 5);
        m.rod("hose", [x + 0.42, 0.33, s * 1.27], [x + 0.56, 0.66, s * 1.21], 0.016, 5);
      });
      m.scope("air spring", () => {
        const at = (r: number): Pt[] => ngon(12, r, 0, x, s * 0.98);
        m.cap("springDark", at(0.27), 0.735, false);
        m.loft("springDark", at(0.27), 0.735, at(0.3), 0.8, false);
        m.loft("springDark", at(0.3), 0.8, at(0.27), BOTTOM + 0.005, false);
      });
      m.rod("bogieLight", [x - 0.62, 0.79, s * 1.24], [x + 0.2, 0.79, s * 1.24], 0.03, 6);
      block(m, "bogie", x - 0.7, x - 0.6, 0.7, 0.83, ...side(s, 1.15, 1.28));
      block(m, "bogie", x + 0.18, x + 0.27, 0.75, BOTTOM + 0.01, ...side(s, 1.15, 1.28));
    });
    m.scope("transom", () => { for (const e of [-1, 1]) block(m, "bogie", x + e * 0.26 - 0.1, x + e * 0.26 + 0.1, 0.46, 0.66, -0.94, 0.94); });
    m.scope("drive", () => { for (const e of [-1, 1]) {
      if (motor) { const c0 = ngon(10, 0.2, 0, x + e * (h - 0.56), ay + 0.02); m.sweep("caseDark", "z", c0, -0.55, c0, 0.55); }
      const disc = ngon(14, 0.26, 0, x + e * h, ay);
      for (const z of motor ? [0.4] : [-0.35, 0.35]) m.sweep("bogieLight", "z", disc, z - 0.05, disc, z + 0.05);
    } });
  });
}

type CaseKind = "grille" | "box" | "plate" | "gear" | "tank";
/** The cases between the bogies, metres behind the first one's place, foot, kind; as seen on car 3014's left side for the motor cars. */
const MOTOR_CASES: ReadonlyArray<readonly [number, number, number, CaseKind]> = [[0, 1.0, 0.33, "grille"], [1.1, 1.75, 0.38, "plate"], [1.95, 2.55, 0.4, "box"], [2.8, 3.55, 0.45, "gear"], [3.75, 6.0, 0.34, "box"], [6.2, 7.7, 0.36, "grille"], [7.9, 9.0, 0.42, "plate"], [9.2, 10.9, 0.36, "box"]];
const TRAILER_CASES: ReadonlyArray<readonly [number, number, number, CaseKind]> = [[0, 1.5, 0.42, "tank"], [1.8, 2.7, 0.46, "gear"], [3.1, 5.2, 0.36, "box"], [5.5, 6.3, 0.42, "plate"], [6.6, 8.3, 0.34, "grille"], [8.7, 10.6, 0.44, "tank"]];

function underframe(m: MeshBuilder, X: At, car: C301Car): void {
  const [b1, b2] = bogieCentres(car), L = BODY_LENGTH[car], a = b1 + 2.4, len = b2 - b1 - 4.8;
  m.scope("floor beams", () => {
    block(m, "underframe", X(b2 - 2.1), X(b1 + 2.1), 0.62, BOTTOM + 0.01, -0.75, 0.75);
    for (const s of [-1, 1]) block(m, "underframe", X(L - 0.12), X(isCab(car) ? 0.62 : 0.12), BOTTOM - 0.05, BOTTOM + 0.004, ...side(s, 1.36, 1.5));
  });
  const row = car === "t" ? TRAILER_CASES : MOTOR_CASES;
  m.scope("cases", () => { for (const s of [-1, 1]) for (const [p, q, foot, kind] of row) {
    // the right side carries the same row the other way round
    const d0 = a + (s > 0 ? p : len - q), d1 = a + (s > 0 ? q : len - p);
    if (kind === "tank") {
      const r = 0.2, ring = ngon(12, r, 0, s * 1.18, 0.66);
      m.sweep("tank", "x", ring, X(d1), ring, X(d0));
      for (const d of [d0 + 0.25, d1 - 0.25]) block(m, "underframe", X(d + 0.03), X(d - 0.03), 0.6, BOTTOM + 0.005, ...side(s, 0.96, 1.4));
      continue;
    }
    block(m, kind === "box" ? "caseGrey" : "caseDark", X(d1), X(d0), foot, BOTTOM - 0.002, ...side(s, 0.72, kind === "gear" ? 1.24 : 1.36));
    if (kind === "grille") for (let k = 0; k < 7; k++) block(m, k % 2 ? "grilleBar" : "grille", X(d1 - 0.05), X(d0 + 0.05), foot + 0.03 + k * 0.062, foot + 0.085 + k * 0.062, ...side(s, 1.35, k % 2 ? 1.38 : 1.365));
    if (kind === "box") {
      const n = Math.max(1, Math.round((d1 - d0) / 0.75));
      for (let k = 0; k < n; k++) { const u = d0 + ((d1 - d0) * (k + 0.5)) / n, w = (d1 - d0) / n / 2 - 0.04; block(m, "caseDark", X(u + w), X(u - w), foot + 0.05, 0.8, ...side(s, 1.35, 1.375)); }
    }
    if (kind === "plate") block(m, "label", X((d0 + d1) / 2 + 0.1), X((d0 + d1) / 2 - 0.1), foot + 0.08, foot + 0.28, ...side(s, 1.35, 1.366));
    if (kind === "gear") for (const u of [0.28, 0.72]) { const g = ngon(10, 0.13, 0, X(d0 + (d1 - d0) * u), 0.64); m.sweep("tank", "z", g, side(s, 1.2, 1.33)[0], g, side(s, 1.2, 1.33)[1]); }
  } });
  // the long air tanks lying beside the couplers
  m.scope("end tanks", () => { for (const s of [-1, 1]) for (const [d0, d1] of (isCab(car) ? [[0.3, 1.25], [L - 1.2, L - 0.1]] : [[0.1, 1.2], [L - 1.2, L - 0.1]]) as Pt[]) {
    const ring = ngon(12, 0.155, 0, s * 1.2, 0.675), small = ngon(12, 0.09, 0, s * 1.2, 0.675);
    m.sweep("tank", "x", ring, X(d1), ring, X(d0));
    m.sweep("caseDark", "x", small, X(d0), small, X(d0 - 0.06));
    for (const d of [d0 + 0.2, d1 - 0.2]) block(m, "underframe", X(d + 0.025), X(d - 0.025), 0.68, BOTTOM + 0.005, ...side(s, 1.05, 1.35));
  } });
}

// ---------------------------------------------------------------------------

/** A car's body, sides, roof, inner ends and running gear; the front is drawn apart. */
export function drawCar(m: MeshBuilder, X: At, car: C301Car, number: string, gangway: boolean): void {
  const p = section(car), L = p.length, cab = isCab(car);
  const h = DOOR_W / 2 - 0.05;
  const ways = [1, -1].flatMap((s) => doorCentres(car).map((d): SliceDoorway => ({ s, d0: d - h, d1: d + h, y0: DOOR_Y[0] + 0.01, y1: DOOR_Y[1] - 0.04 })));
  m.scope("body", () => {
    m.scope("shell", () => drawShell(m, p, X, (_d, k) => shellMat(k), (d) => [[BOTTOM, HEIGHT, car === "m2" && d < 1 ? "cap" : "endWall"]], ways));
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => drawSide(m, X, s, car, number));
    const panes = [1, -1].flatMap((s) => windowSpans(car).map((w): SliceDoorway => ({ s, d0: w[0], d1: w[1], y0: WINDOW[0], y1: WINDOW[1] })));
    sliceCabin(m, p, X, cab ? 1.55 : 0, L, ways, panes);
  });
  m.scope("roof equipment", () => drawRoof(m, X, car));
  if (car === "t") m.scope("front end", () => innerEnd(m, X, 1, 0, -HALF_GAP, gangway));
  m.scope("rear end", () => innerEnd(m, X, -1, L, L + HALF_GAP, gangway));
  m.scope("running gear", () => {
    bogieCentres(car).forEach((d, i) => m.scope(`bogie ${i + 1}`, () => drawBogie(m, X(d), car !== "t")));
    m.scope("underframe", () => underframe(m, X, car));
  });
}
