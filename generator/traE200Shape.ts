// The measured shape of Taiwan Railway's General Electric electrics E200, E300 and E400 (traE200.ts):
// every length here comes from cameras fitted to the photographs in assets/tra-e200 on the published
// 17.049 m over the couplers and 2.972 m width (docs/models/tra-e200.md, "Measurements").
// Metres, +X forward, +Y up, +Z right, the rail's top at y = 0, both cabs alike.

import type { Pt } from "./cabNose.ts";
import type { Vec3 } from "./meshCore.ts";

/** Half the length over the couplers' faces, and their height. */
export const COUPLER = { x: 17.049 / 2, y: 0.86 } as const;
/** The nose's tip on the centre line, how far behind it the face meets the cab's side, the skirt's foot. */
export const TIP = 7.97, JOIN = 1.15, FOOT = 1.155;
/** The cab's rear wall, the machine room's foot (and the skirt's behind the cab), the ledge over the skirt band. */
export const CAB_BACK = 5.1, SILL = 1.32, LEDGE = 1.59;
/** The side's paint: orange below, a cream line, a thin orange line, cream above; the belt of the face. */
export const LINE = { cream: 2.54, thin: 2.695, belt: 2.738 } as const;
/** The shoulder where the side ends, the dirt-brown roof's edge, the crown. */
export const SHOULDER = 3.44, ROOF_EDGE = 3.57, CROWN = 3.86;
/** The cab's section: half width by height. */
export const CAB: Pt[] = [[FOOT, 1.486], [LEDGE, 1.486], [LEDGE + 0.012, 1.474], [2.75, 1.474], [SHOULDER, 1.405], [ROOF_EDGE, 1.31], [3.7, 0.955], [3.8, 0.55], [CROWN, 0.16]];
/** The machine room's side above its ledge, and the gutter along its top; the roof between lies in a well. */
export const ROOM: Pt[] = [[LEDGE, 1.468], [2.75, 1.468], [3.425, 1.398]];
export const GUTTER = { y: 3.5, hw: 1.412, inner: 1.3, deck: 3.4 } as const;
/** The face's centre line, [y, d behind the tip]: upright to the belt, the raked screens, the brow. */
export const PROFILE: Pt[] = [[FOOT, 0], [LEDGE, 0.035], [LEDGE + 0.012, 0.055], [2.738, 0.07], [2.95, 0.175], [3.46, 0.4], [3.58, 0.5], [3.7, 0.62], [3.8, 0.76], [CROWN, 0.9]];
/** Two flat halves meeting in a crease: metres back per metre from the centre line, deeper over the belt. */
export const vee = (y: number): number => 0.285 + 0.045 * Math.min(1, Math.max(0, (y - 2.738) / 0.21));
/** The windscreens by the viewer's right: lateral edges at the foot and the head, heights, corner radius. */
export const SCREEN = { lat: [0.092, 1.297], head: 1.245, y: [2.968, 3.442], r: 0.085, rubber: 0.024 } as const;
/** The V: its upper and lower edge by lateral distance, level again round the corner. */
export const V_TOP: Pt[] = [[0, 1.834], [0.153, 1.974], [0.396, 2.137], [0.68, 2.325], [0.923, 2.493], [1.166, 2.605], [1.36, 2.665], [1.486, LINE.thin]];
export const V_FOOT: Pt[] = [[0, 1.6], [0.22, 1.79], [0.476, 2.0], [0.719, 2.184], [0.962, 2.345], [1.185, 2.461], [1.36, 2.518], [1.486, LINE.cream]];
/** The cab door in its recess, |x|, heights and how deep it stands; its window. */
export const DOOR = { x: [5.28, 5.99], y: [SILL, 3.4], z: 1.395, leaf: [5.36, 5.89], window: [5.44, 5.8], sill: 2.74, head: 3.185 } as const;
/** The cab side window: rear edge, front edge at the sill and the head, heights. */
export const SIDE_WINDOW = { rear: 6.085, foot: 7.12, top: 6.895, y: [2.79, 3.365] } as const;
/** The upright seams of a machine-room side, pairs of x: one side of the front cab, the middle, the rear cab. */
export const SEAMS: ReadonlyArray<readonly [number, number]> = [[4.874, 5.044], [-0.367, -0.196], [-5.044, -4.874]];
/** The inclined grilles either side of the roof: x, foot and head of the slope [|z|, y]. */
export const HUMP = { x: [-2.92, -0.55], foot: [1.33, 3.5], head: [0.84, 3.895], back: [0.56, 3.72] } as const;
/** The axles of the front bogie, unevenly spaced; the wheel's radius. */
export const AXLES = [6.233, 4.66, 2.815] as const;
export const WHEEL_R = 0.457;
/** The pantographs: the base's centre |x| and top, the arms. */
export const PANTO = { x: 3.75, base: 3.8, lower: 1.25, upper: 1.85 } as const;

/** A [y, value] table read at y, held past its ends. */
export function at(t: readonly Pt[], y: number): number {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const a = t[i - 1]!, b = t[i]!;
    if (y <= b[0]) return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return t[t.length - 1]![1];
}
/** A span |x| a..b on the front (e = 1) or rear end, ascending. */
export const along = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
/** A convex polygon as triangles. */
export function fan<T>(p: readonly T[]): T[] {
  const out: T[] = [];
  for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!);
  return out;
}
/** The part of a convex polygon where n . p <= c. */
export function cut(poly: readonly Pt[], nx: number, ny: number, c: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!;
    const da = nx * a[0] + ny * a[1] - c, db = nx * b[0] + ny * b[1] - c;
    if (da <= 0) out.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
  }
  return out;
}
export const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3[] => [a, b, c, a, c, d];

/** The plough's yellow stripes, leaning down to the middle: their lateral edges at the skirt's foot, and metres inward per metre down. */
export interface GeStripes {
  lean: number;
  yellow: ReadonlyArray<readonly [number, number]>;
}
/** One class of the family as photographed: its number, its cab side windows, jumpers and stripes. */
export interface GeClass {
  number: string;
  /** The renewed window of two panes, or the first one: a quarter light and a sliding pane. */
  window: "renewed" | "quarterLight";
  /** The material of its three-phase jumpers' plugs, or none: an E300 has no jumpers. */
  jumpers: "plugRed" | "plugWhite" | "none";
  stripes: GeStripes;
  /** The brow under a raised rim, the marker lamps in pale bezels (the E400). */
  rim: boolean;
}
