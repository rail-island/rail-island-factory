// The shape of the British Railways Mark 1 coach, measured on the photographs in assets/br-mk1-coach:
// the section, the lengths along the body and the layout of the two types. Distances d run along the
// body from one end: of the open second from the end without lavatories, of the brake second from the
// passenger end. Seen from the right (+Z) d runs to the reader's right.

import type { Pt } from "./csdCoachParts.ts";
import type { Skin } from "./coachKit.ts";

export type Mk1Unit = "tso" | "bsk";

/** The body over its bowed ends (64 ft 6 in) and the gangway's faces beyond it (66 ft 6 in over both). */
export const MK1_L = 19.66;
export const MID = MK1_L / 2;
export const REACH = 0.305;
/** The bowed end: its flat middle's half width, how far its corners stand back. */
export const BOW = { half: 0.75, back: 0.09 } as const;
/** The foot of the sides, the waist line, the line under the cantrail, the cantrail. */
export const FOOT = 1.18;
export const WAIST = 1.89;
export const LINE = 3.07;
export const CANT = 3.17;
/** The side from foot to cantrail, [half width, height]: 9 ft at the waist, 8 ft 8 in at the cantrail. */
export const FLANK: readonly Pt[] = [[1.312, FOOT], [1.346, 1.45], [1.372, WAIST], [1.362, 2.5], [1.322, CANT]];
/** The roof's right half from the cantrail to the crown. */
export const ARCH: readonly Pt[] = [[1.322, CANT], [1.285, 3.285], [1.2, 3.4], [1.05, 3.505], [0.84, 3.605], [0.58, 3.695], [0.3, 3.755], [0, 3.78]];
/** The whole section, right side up, over the roof, left side down. */
export const SECTION: Pt[] = [...FLANK, ...ARCH.slice(1), ...ARCH.slice(1, -1).reverse().map(([z, y]): Pt => [-z, y]), ...FLANK.slice().reverse().map(([z, y]): Pt => [-z, y])];
/** The sides as a skin of the coach kit. */
export const SIDE: Skin = { xs: [[0, 0]], ys: FLANK.map(([z, y]): readonly [number, number] => [y, z]) };

/** The bogies' centres (46 ft 6 in apart) and the wheels' radius (3 ft across). */
export const MK1_BOGIES: readonly [number, number] = [2.745, 16.915];
export const WHEEL_R = 0.457;

/** The windows' glass from sill to head, the bar under the ventilators, the droplights'. */
export const MK1_ROW: Pt = [1.985, 2.99];
export const BAR = 2.64;
export const DROP: Pt = [2.11, 2.85];

export interface Light { c: number; w: number; kind: "saloon" | "compartment" | "lavatory" | "van" }
/** A slam door: its leaf, what it is, and whether it opens in the game (passengers' doors). */
export interface Slam { x0: number; x1: number; kind: "passenger" | "guard" | "luggage" }

const row = (at: readonly number[], w: number, kind: Light["kind"]): Light[] => at.map((c) => ({ c, w, kind }));

export const MK1_LAYOUT: Record<Mk1Unit, { lights: { right: Light[]; left: Light[] }; doors: Slam[] }> = {
  tso: {
    lights: {
      right: [...row([1.86, 3.817, 5.772, 7.727, 10.534, 12.49, 14.445, 16.4], 1.24, "saloon"), { c: 18.86, w: 0.72, kind: "lavatory" }],
      left: [...row([1.86, 3.817, 5.772, 7.727, 10.534, 12.49, 14.445, 16.4], 1.24, "saloon"), { c: 18.86, w: 0.72, kind: "lavatory" }],
    },
    doors: [{ x0: 0.18, x1: 0.8, kind: "passenger" }, { x0: 8.82, x1: 9.44, kind: "passenger" }, { x0: 17.47, x1: 18.09, kind: "passenger" }],
  },
  bsk: {
    // the corridor on the right, the compartments with the lavatory's window on the left
    lights: {
      right: [...row([3.03, 5.0, 6.97, 8.93], 1.22, "compartment"), { c: 12.31, w: 0.58, kind: "van" }, { c: 15.77, w: 0.6, kind: "van" }],
      left: [{ c: 1.51, w: 0.68, kind: "lavatory" }, ...row([3.03, 5.0, 6.97, 8.93], 1.22, "compartment"), { c: 12.31, w: 0.58, kind: "van" }, { c: 15.77, w: 0.6, kind: "van" }],
    },
    doors: [
      { x0: 0.2, x1: 0.84, kind: "passenger" }, { x0: 9.92, x1: 10.56, kind: "passenger" }, { x0: 10.93, x1: 11.58, kind: "guard" },
      { x0: 13.62, x1: 14.87, kind: "luggage" }, { x0: 16.64, x1: 17.88, kind: "luggage" },
    ],
  },
};

/** Factory x of a distance along the body. */
export const X = (d: number): number => d - MID;
