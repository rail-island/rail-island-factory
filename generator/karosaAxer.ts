// The Karosa C 956 Axer 12M (docs/models/recognisable-buses.md), the interurban coach built at Vysoke Myto
// in 2002-2006. The body of the 900 series with a face of its own: a windscreen wrapped round the corners
// over a black band, a plain white lid with two pressed slots and the K, a smooth bumper with a wide mouth
// and round lamps in pairs; a black window band whose front corner drops under the driver's window; a door
// ahead of each axle; a long air conditioner on the roof; a tail with louvres between a small window and
// the lid, tall lamps round its corners. Measured on the photographs in assets/karosa-axer/ (projective
// fits over the axles). Heights are metres above the road, u metres from the nose, d metres back from an
// end's tip, lat metres off its centre line, the viewer's right positive.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { CabNose, NoseLayer, NoseQuery, Pt } from "./cabNose.ts";
import type { DoorStyle, PaneStyle } from "./busAssembly.ts";
import type { BusFace } from "./busFace.ts";
import type { CityCtx } from "./cityBuses.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";
import { sideText } from "./busSideText.ts";
import { onSide, panel, rectangle, roofHood } from "./citybus.ts";
import { disc, letter, patch, toU, wipers } from "./facePatch.ts";
import { paintSide } from "./skoda24tr.ts";
import { block } from "./vehicleParts.ts";

/** Length, axles and width as published (Czech Wikipedia: 11 990 mm, overhangs 2 355 and 3 365, 2 500 wide). */
export const AXER = { length: 11.99, width: 2.5, axles: [2.355, 8.625] } as const;
const L = AXER.length;

/** Heights: the floor's edge, the belt line, the window band's foot, the glass, the band's head, the eave and the crown. */
const H = { floor: 0.3, belt: 1.13, band: 1.79, glass: 1.86, glassTop: 2.84, head: 2.91, eave: 2.93, crown: 3.1 } as const;
/** The front's: the bumper's head, the lid's head, the glass. */
const F = { bumper: 0.9, lid: 1.49, foot: 1.63, head: 2.84, brow: 2.98 } as const;
/** The doors: one behind the nose, one ahead of the rear axle - of two leaves, or of one where the operator chose it. */
const DOOR = [0.49, 1.46] as const;
const MIDDLE = { double: [6.34, 7.68], single: [6.58, 7.54] } as const;
const middle = (l: Livery): readonly [number, number] => MIDDLE[l.mark === "vydos" ? "single" : "double"];
/** Where the window band ends and the tail's corner begins. */
const TAIL = 11.39;

// --- the liveries ----------------------------------------------------------------------

interface Livery {
  colours: Record<string, string>;
  /** What the operator paints on the sides and the ends. */
  mark: "uherske" | "vydos" | "decin" | "kad";
}

const COMMON = {
  band: "#15171a", black: "#1c1e20", seam: "#8f9290", slot: "#c9cac7", mouth: "#1d1f22", bumper: "#26282b", lampGlass: "#dbe2e5", lens: "#dfe5e8", chromeDark: "#9da2a6",
  housing: "#35383c", line: "#3c3f42", latch: "#1f2124", grille: "#4a4d50", hatch: "#e9eae7", white: "#f6f6f3", signText: "#9be25a",
};

const LIVERIES: Record<string, Livery> = {
  // photographed at Zlin's bus station and in Prague
  uherske: { mark: "uherske", colours: { body: "#f1f1ed", belt: "#f1f1ed", ink: "#24408c", sky: "#3c9ad2", pod: "#f1f1ed" } },
  // No. 2B7 0701 of the Boskovice depot, in Olomouc
  vydos: { mark: "vydos", colours: { body: "#f1f1ed", belt: "#1668b4", ink: "#d3d9e2", zig: "#cf2533", slot: "#12579a", pod: "#f1f1ed" } },
  // No. 303, in Prague
  decin: { mark: "decin", colours: { body: "#e6d3ab", belt: "#e6d3ab", ink: "#5c1f24", crest: "#c3272f", slot: "#bfae8a", seam: "#8d8067", hatch: "#e0cda6", pod: "#e9dbbb" } },
  // in Jilemnice
  kad: { mark: "kad", colours: { body: "#eeeeea", belt: "#eeeeea", ink: "#2b3187", green: "#2c8a4d", pod: "#eeeeea" } },
};

export const AXER_LIVERIES: ReadonlyArray<[string, string]> = [["uherske", "\u010cSAD Uh.Hradi\u0161t\u011b"], ["vydos", "VYDOS BUS"], ["decin", "DP D\u011b\u010d\u00edn"], ["kad", "KAD"]];

const both = (pts: readonly Pt[]): Pt[][] => [pts.map((p) => [...p] as Pt), pts.map(([a, y]): Pt => [-a, y])];

/** The rows of diamonds CSAD Uherske Hradiste scatters: [column, row, sky blue] from the tail's end forward, the top row first. */
const DIAMONDS: ReadonlyArray<readonly [number, number, boolean]> = [0, 1, 2, 3].flatMap((r) => Array.from({ length: [7, 9, 8, 5][r]! }, (_, i): [number, number, boolean] => [i, r, i >= [5, 6, 5, 3][r]! || (i + r) % 4 === 3]));
const diamond = (a: number, y: number, r: number): Pt[] => [[a - r * 0.85, y], [a, y - r], [a + r * 0.85, y], [a, y + r]];

// --- the front -------------------------------------------------------------------------

/** The K of Karosa: an upright and two arms. */
function kBadge(n: CabNose, y: number, h: number): void {
  const k = h / 2;
  n.plate("chrome", 0, y, [[-k * 0.75, -k], [-k * 0.25, -k], [-k * 0.25, k], [-k * 0.75, k]], 0.016, 0.03);
  n.plate("chrome", 0, y, [[-k * 0.2, -0.05 * k], [k * 0.3, k], [k * 0.9, k], [k * 0.25, 0]], 0.018, 0.03);
  n.plate("chromeDark", 0, y, [[-k * 0.2, 0.0], [k * 0.3, -k], [k * 0.9, -k], [k * 0.25, 0.05 * k]], 0.014, 0.03);
}

function front(l: Livery): BusFace {
  return {
    // VYDOS's lid is in the sides' blue, over a red stripe edged in white
    bands: l.mark === "vydos" ? [[H.floor, 0.925, "body"], [0.925, 1.0, "zig"], [1.0, 1.02, "white"], [1.02, F.lid, "belt"], [F.lid, F.brow, "band"]] : [[H.floor, F.lid, "body"], [F.lid, F.brow, "band"]],
    roof: "body",
    face: {
      dJoin: 1.1, dSide: 0.4, joinBack: [[0.3, 0.46], [2.84, 0.46], [H.eave, 0.52], [3.04, 0.85], [H.crown, 1.1]],
      // the bumper stands 4 cm out of the lid over it
      profile: [[0.3, 0.1], [0.37, 0.02], [0.45, 0], [0.84, 0], [F.bumper, 0.04], [1.55, 0.05], [2.84, 0.15], [H.eave, 0.19], [F.brow, 0.26], [3.04, 0.44], [H.crown, 0.92]],
      corner: [[0.3, 0.34], [2.84, 0.34], [H.crown, 0.4]], cornerDepth: [[0.3, 0.3], [1.55, 0.29], [2.84, 0.22], [H.crown, 0.12]],
      bulge: [[0.3, 0.08], [2.84, 0.07], [H.crown, 0.03]],
      cols: [3, 3, 1, 1], tolerance: 0.035, rows: [0.37, 0.45, 0.84, F.bumper, F.lid, F.foot, 2.25, F.head, F.brow, 3.04], roofFrom: F.brow,
      panes: [],
      layers: [
        // the lid's head lifts to the corners
        { mat: l.mark === "vydos" ? "belt" : "body", name: "corner", where: { y: [F.lid, F.lid + 0.08] }, inside: (q: NoseQuery) => Math.abs(q.lat) >= 0.93 && q.y <= F.lid + 0.08 * Math.min(1, (Math.abs(q.lat) - 0.93) / 0.22) },
        { mat: "glass", name: "windscreen", where: { face: true, y: [F.foot, F.head] }, inside: (q: NoseQuery) => Math.abs(q.u) <= 1.9 && q.y >= F.foot && q.y <= F.head },
      ],
      fittings: (m, n) => frontFittings(m, n, l),
    },
  };
}

function frontFittings(m: MeshBuilder, n: CabNose, l: Livery): void {
  m.scope("lid", () => {
    for (const s of [-1, 1]) panel(m, n, "seam", s * 0.935 - 0.006, s * 0.935 + 0.006, F.bumper + 0.01, F.lid - 0.01, 0.004);
    // the pressed slots either side of the K
    for (const p of both([[0.13, 0.985], [0.84, 0.985], [0.87, 1.055], [0.2, 1.055]])) patch(m, n, "slot", toU(n, p), 0.004);
    kBadge(n, 1.02, 0.12);
  });
  m.scope("bumper", () => {
    for (const p of both([[0, 0.69], [0.42, 0.69], [0.55, 0.83], [0, 0.83]])) patch(m, n, "mouth", toU(n, p), 0.005);
    for (const p of both([[0, 0.43], [0.24, 0.445], [0.345, 0.5], [0.345, 0.515], [0, 0.515]])) patch(m, n, "mouth", toU(n, p), 0.005);
    n.plate("frame", 0, 0.59, rectangle(0.55, 0.14), 0.014, 0.04);
    n.plate("plate", 0, 0.59, rectangle(0.52, 0.11), 0.02, 0.03);
  });
  m.scope("head lamps", () => {
    for (const s of [-1, 1]) {
      // the dipped beam outside and higher, the main beam inside it
      for (const [lat, y] of [[1.02, 0.735], [0.82, 0.68]] as const) {
        n.plate("housing", s * lat, y, disc(0.083, 12), 0.014, 0.06);
        n.plate("lens", s * lat, y, disc(0.073, 12), 0.02, 0.05);
        n.plate("lampHead", s * lat, y, disc(0.042, 8), 0.026, 0.04);
      }
      n.plate("chromeDark", s * 0.84, 0.47, disc(0.045, 10), 0.014, 0.05);
      n.plate("lampAmber", s * 1.01, 0.5, disc(0.032, 8), 0.014, 0.05);
    }
  });
  m.scope("brow lamps", () => { for (const s of [-1, 1]) n.plate("lens", s * 0.84, 2.925, rectangle(0.13, 0.035), 0.016, 0.04); });
  wipers(m, n, [[[-0.95, 1.53], [-0.45, 1.74]], [[0.72, 1.52], [0.28, 1.8]]]);
  m.scope("wiper blades", () => wipers(m, n, [[[-0.72, 1.75], [0.0, 1.71]], [[-0.28, 1.815], [0.6, 1.785]]]));
  if (l.mark === "kad") m.scope("operator's name", () => {
    letter(m, n, "ink", "KAD", 0.0, 1.17, 0.18, 0.006);
    for (const [mat, y, a] of [["ink", 1.25, 0.3], ["green", 1.19, 0.36]] as const) patch(m, n, mat, toU(n, [[a, y], [a + 0.24, y - 0.008], [a + 0.3, y - 0.03], [a + 0.06, y - 0.022]]), 0.004, false);
  });
  if (l.mark === "vydos") {
    m.scope("display", () => { panel(m, n, "sign", -0.62, 0.62, 2.52, 2.76, 0.008); letter(m, n, "signText", "BOSKOVICE", 0, 2.57, 0.14, 0.013); });
    m.scope("operator's name", () => letter(m, n, "white", "VYDOS BUS A.S.", 0.1, 1.54, 0.05, 0.005));
  }
  if (l.mark === "decin") m.scope("display", () => {
    panel(m, n, "sign", -0.98, 0.2, 2.5, 2.76, 0.008);
    letter(m, n, "signText", "38", -0.78, 2.555, 0.15, 0.013);
    letter(m, n, "signText", "ZAJEZD", -0.22, 2.565, 0.13, 0.013);
  });
  if (l.mark === "uherske") m.scope("diamonds", () => {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - Math.floor(r / 2); i++) n.decal((i + r) % 3 === 0 || i < 2 ? "sky" : "ink", ((p: Pt[]): Pt[] => [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!])(diamond(-0.33 - (6 - i) * 0.082 + (r % 2) * 0.041 + 0.05, 1.42 - r * 0.055, 0.026)), 0.006);
  });
}

// --- the tail --------------------------------------------------------------------------

/** The tall lamps round the corner, from the bottom: a reflector, white, two red, amber. */
const LAMPS: ReadonlyArray<readonly [string, number, number]> = [["reflector", 0.69, 0.815], ["lampGlass", 0.83, 0.955], ["lampRed", 0.97, 1.105], ["lampRed", 1.12, 1.26], ["lampAmber", 1.275, 1.415]];
const inLamp = (q: NoseQuery, pad: number): boolean => { const u = Math.abs(q.u); return u >= 1.125 - pad && u <= 1.75 + pad; };
/** The window's black field, heights. */
const REAR = { foot: 2.03, glass: 2.13, head: 2.9 } as const;

function rear(l: Livery): BusFace {
  return {
    bands: [[H.floor, H.belt, "body"], [H.belt, H.band, "belt"], [H.band, 2.95, "body"]],
    roof: "body",
    face: {
      dJoin: 1.05, dSide: 0.3, joinBack: [[0.3, 0.36], [1.42, 0.36], [H.eave, 0.56], [H.crown, 1.05]],
      profile: [[0.3, 0.1], [0.37, 0.02], [0.43, 0], [0.62, 0], [0.655, 0.04], [1.42, 0.04], [H.eave, 0.27], [3.02, 0.42], [H.crown, 0.85]],
      corner: [[0.3, 0.3], [H.eave, 0.3], [H.crown, 0.35]], cornerDepth: [[0.3, 0.24], [H.eave, 0.22], [H.crown, 0.12]],
      bulge: 0.04, cols: [2, 4, 1, 1], tolerance: 0.035,
      rows: [0.43, 0.62, 0.655, H.belt, 1.42, H.band, 2.3, 2.95], roofFrom: 2.95, panes: [],
      layers: [
        ...[-1, 1].flatMap((s): NoseLayer[] => [
          { mat: "frame", name: "lamp housing", where: { face: true, y: [0.675, 1.43] }, inside: (q) => q.u * s > 0 && inLamp(q, 0.0625) && q.y >= 0.675 && q.y <= 1.43 },
          ...LAMPS.map(([mat, y0, y1]): NoseLayer => ({ mat, name: `lamp ${y0}`, where: { face: true, y: [y0, y1] }, inside: (q) => q.u * s > 0 && inLamp(q, 0) && q.y >= y0 && q.y <= y1 })),
        ]),
        { mat: "band", name: "rear window field", where: { face: true, y: [REAR.foot, REAR.head] }, inside: (q) => Math.abs(q.u) <= 0.97 && q.y >= REAR.foot && q.y <= REAR.head },
        { mat: "glass", name: "rear window", where: { face: true, y: [REAR.glass, 2.72] }, inside: (q) => Math.abs(q.u) <= 0.94 && q.y >= REAR.glass && q.y <= 2.72 },
      ],
      fittings: (m, n) => {
        m.scope("engine flap", () => {
          for (const s of [-1, 1]) panel(m, n, "seam", s * 0.91 - 0.006, s * 0.91 + 0.006, 0.67, 1.7, 0.004);
          panel(m, n, "seam", -0.9, 0.9, 1.515, 1.525, 0.005);
          // the louvres between the lid and the window, parted in the middle
          for (const y of [1.7, 1.77, 1.84, 1.91]) for (const [a, b] of [[-0.91, -0.02], [0.02, 0.91]] as const) panel(m, n, "grille", a, b, y, y + 0.022, 0.012);
          n.plate("frame", -0.03, 0.965, rectangle(0.55, 0.15), 0.014, 0.04);
          n.plate("plate", -0.03, 0.965, rectangle(0.52, 0.115), 0.02, 0.03);
          for (const a of [-0.17, 0.11]) n.plate("frame", a, 1.065, rectangle(0.08, 0.035), 0.035, 0.05);
          n.plate("frame", -0.03, 0.845, rectangle(0.22, 0.025), 0.03, 0.05);
          for (const s of [-1, 1]) n.plate("reflector", s * 0.985, 0.74, rectangle(0.07, 0.035), 0.01, 0.03);
          n.plate("frame", 0.15, 0.48, rectangle(0.07, 0.1), 0.008, 0.04);
        });
        m.scope("high lamps", () => {
          for (const s of [-1, 1]) {
            n.plate("reflector", s * 1.03, 2.6, rectangle(0.08, 0.1), 0.025, 0.05);
            n.plate("marker", s * 1.03, 2.705, rectangle(0.08, 0.1), 0.025, 0.05);
          }
        });
        m.scope("names", () => { letter(m, n, "white", "KAROSA", 0.6, 2.055, 0.055, 0.005); letter(m, n, "white", "IRISBUS", -0.65, 2.055, 0.055, 0.005); });
        if (l.mark === "vydos") {
          m.scope("display", () => { panel(m, n, "sign", 0.28, 0.82, 2.36, 2.64, 0.008); letter(m, n, "signText", "261", 0.53, 2.41, 0.17, 0.013); });
          // the strip of the coach's fittings over the glass
          m.scope("head strip", () => {
            panel(m, n, "belt", -0.88, 0.88, 2.735, 2.88, 0.006);
            letter(m, n, "white", "ABS", -0.6, 2.765, 0.075, 0.011);
            letter(m, n, "white", "ASR", -0.1, 2.765, 0.075, 0.011);
          });
          m.scope("operator's name", () => letter(m, n, "ink", "BODOS", -0.6, 1.56, 0.1, 0.006));
        }
      },
    },
  };
}

// --- the sides -------------------------------------------------------------------------

const PANE: PaneStyle = { glass: [H.glass, H.glassTop], inset: 0.015, round: 0.03 };
/** The panes in the band, metres from the nose; the left's first is the driver's. */
const PANES: Record<"left" | "right", ReadonlyArray<readonly [number, number]>> = {
  left: [[0.5, 1.33], [1.6, 3.39], [3.44, 5.16], [5.21, 6.93], [6.97, 8.5], [8.54, 10.1], [10.16, 11.35]],
  right: [[1.6, 3.26], [3.31, 5.13], [5.18, 6.28], [7.74, 8.56], [8.61, 10.2], [10.25, 11.35]],
};
/** The front door: glass in the window band, a low light at the knee, the rest in the body's colour. */
const FRONT_DOOR: DoorStyle = { bottom: 0.36, top: 2.8, leafMat: "body", panes: [[1.82, 2.72], [0.94, 1.28]], leaves: 1, bands: [[0.88, 1.34, "band"], [1.34, 1.72, "belt"], [1.72, 2.79, "band"]] };

/** The middle door: glass in the window band, the livery carried over the leaf under it. */
function middleDoor(c: CityCtx, l: Livery): void {
  const belt: NonNullable<DoorStyle["bands"]> = l.mark === "vydos"
    ? [[H.belt, 1.208, "belt"], [1.208, 1.23, "white"], [1.23, 1.35, "zig"], [1.35, 1.372, "white"], [1.372, H.band, "belt"]]
    : [[H.belt, H.band, "belt"]];
  c.d.door(c.x(middle(l)[1]), c.x(middle(l)[0]), { ...FRONT_DOOR, leaves: l.mark === "vydos" ? 1 : 2, panes: [[H.glass, 2.72]], bands: [...belt, [H.band, 2.79, "band"]] });
  // from afar only their glass is dark
  c.d.lod.doors.forEach((d) => { d.y[0] = H.glass; });
}

/** The locker doors' joints under the belt line, clear of the arches. */
const JOINTS: Record<"left" | "right", readonly number[]> = { left: [3.42, 5.18, 6.95, 7.58, 9.45, 10.14, 11.3], right: [3.3, 5.1, 10.05, 11.2] };
const LATCHES: Record<"left" | "right", readonly number[]> = { left: [4.3, 6.05, 7.27, 9.8, 10.72], right: [4.2, 5.85, 9.7] };

/** VYDOS's red band: its zigzag ahead of the tail, then a stripe along the coach to the nose; the convex pieces of it, [u, y]. */
const ZIGZAG: ReadonlyArray<readonly Pt[]> = [
  [[11.24, 1.69], [9.87, 1.69], [10.24, 1.55], [11.13, 1.55]],
  [[10.24, 1.55], [9.87, 1.69], [9.74, 1.56], [9.99, 1.24]],
  [[9.94, 1.22], [9.63, 1.69], [8.84, 1.69], [9.15, 1.22]],
  [[9.05, 1.37], [8.82, 1.67], [8.44, 1.35], [8.93, 1.23]],
  [[8.93, 1.23], [8.44, 1.35], [1.45, 1.35], [1.45, 1.23]],
];
/** A convex outline grown by `w` about its middle: the white edge under a red piece. */
const grown = (p: readonly Pt[], w: number): Pt[] => {
  const [a0, a1, y0, y1] = [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))];
  const [ca, cy, ka, ky] = [(a0 + a1) / 2, (y0 + y1) / 2, 1 + (2 * w) / (a1 - a0), 1 + (2 * w) / (y1 - y0)];
  return p.map(([a, y]): Pt => [ca + (a - ca) * ka, cy + (y - cy) * ky]);
};

function sides(c: CityCtx, l: Livery): void {
  for (const sd of [-1, 1]) {
    const side = sd > 0 ? "right" : "left";
    for (const [a, b] of PANES[side]) c.d.pane(sd, c.x(b), c.x(a), PANE);
    // the band's foot rail and the belt line, broken by the doors
    const runs = sd > 0 ? [[DOOR[1] + 0.02, middle(l)[0] - 0.02], [middle(l)[1] + 0.02, TAIL]] : [[1.38, TAIL]];
    for (const [a, b] of runs as Array<[number, number]>) {
      onSide(c, "belt line", "line", sd, a, b, H.belt - 0.008, H.belt + 0.008, 0.008);
      onSide(c, "band rail", "frame", sd, a, b, H.band - 0.015, H.band + 0.025, 0.012);
    }
    for (const u of JOINTS[side]) onSide(c, "locker joints", "seam", sd, u - 0.006, u + 0.006, H.floor + 0.03, H.belt - 0.012, 0.004);
    for (const u of LATCHES[side]) onSide(c, "latches", "latch", sd, u - 0.07, u + 0.07, 0.48, 0.56, 0.01);
    for (const u of sd > 0 ? [1.62, 2.9, 5.5, 8.6, 11.1] : [1.5, 2.6, 5.7, 8.6, 11.1]) onSide(c, "side markers", "marker", sd, u - 0.05, u + 0.05, 1.47, 1.505, 0.018);
    // the seam where the tail's corner begins
    onSide(c, "tail joint", "seam", sd, TAIL + 0.005, TAIL + 0.017, H.floor + 0.05, H.head, 0.004);
  }
  // the band's corner dropping to the nose under the driver's window, and his two lockers
  c.d.fit("driver's corner", c.x(0.9), () => paintSide(c, -1, "band", [[[0.48, 1.58], [1.45, H.band + 0.005], [0.48, H.band + 0.005]]], 0.005));
  c.d.sideShape(-1, "band", [[c.x(0.48), 1.58], [c.x(1.45), H.band], [c.x(0.48), H.band]]);
  for (const y of [0.87, 1.53]) onSide(c, "driver's lockers", "frame", -1, 0.48, 1.31, y, y + 0.035, 0.012);
  for (const u of [1.31, 0.475]) onSide(c, "driver's lockers", "seam", -1, u - 0.006, u + 0.006, H.floor + 0.03, 1.53, 0.005);
  for (const y of [0.45, 1.05]) onSide(c, "latches", "latch", -1, 0.86, 0.96, y, y + 0.07, 0.01);
  // the short louvre at the left's end, and the engine's tall one at the right's
  for (let i = 0; i < 4; i++) onSide(c, "louvres", "grille", -1, 11.0, 11.34, 1.17 + i * 0.05, 1.195 + i * 0.05, 0.01);
  for (let i = 0; i < 11; i++) onSide(c, "louvres", "grille", 1, 10.12, 11.14, 0.43 + i * 0.053, 0.452 + i * 0.053, 0.01);
  marks(c, l);
}

function marks(c: CityCtx, l: Livery): void {
  for (const sd of [-1, 1]) {
    if (l.mark === "uherske") {
      // on the door side the name stands ahead of the middle door
      const [mid, w] = sd > 0 ? [3.95, 0.112] : [5.95, 0.14];
      c.d.fit("operator's name", c.x(mid), () => sideText(c, sd, "ink", "\u010cSAD UHERSKE HRADISTE A.S.", mid, 1.27, 0.22, w, 0.006));
      c.d.fit("diamonds", c.x(10.7), () => {
        for (const sky of [false, true]) paintSide(c, sd, sky ? "sky" : "ink", DIAMONDS.filter((q) => q[2] === sky).map(([i, r]) => diamond(11.3 - i * 0.135 - (r % 2) * 0.067, 1.7 - r * 0.075, 0.036)), 0.006);
      });
    } else if (l.mark === "decin") {
      const [mid, w] = sd > 0 ? [3.95, 0.092] : [6.1, 0.13];
      c.d.fit("operator's name", c.x(mid), () => sideText(c, sd, "ink", "DOPRAVNI PODNIK MESTA DECINA A.S.", mid, 1.33, 0.19, w, 0.006));
      // the town's arms on the driver's locker
      if (sd < 0) c.d.fit("arms", c.x(0.7), () => paintSide(c, sd, "crest", [[[0.6, 1.42], [0.6, 1.24], [0.7, 1.15], [0.8, 1.24], [0.8, 1.42]]], 0.006));
    } else if (l.mark === "kad") {
      c.d.fit("operator's name", c.x(4.26), () => {
        sideText(c, sd, "ink", "KAD", 4.26, 1.37, 0.3, 0.33, 0.006, 0.24);
        paintSide(c, sd, "ink", [[[3.9, 1.29], [4.84, 1.29], [4.84, 1.33], [3.9, 1.33]]], 0.006);
        // the green slash through the K, [metres to the reader's right of the middle, y]
        const slash: Pt[][] = [[[-0.58, 1.29], [-0.4, 1.29], [-0.28, 1.41], [-0.4, 1.41]], [[-0.3, 1.5], [-0.2, 1.5], [-0.06, 1.67], [-0.18, 1.67]]];
        paintSide(c, sd, "green", slash.map((q) => q.map(([a, y]): Pt => [4.26 - sd * a, y])), 0.011);
      });
      c.d.fit("rear marks", c.x(9.67), () => {
        for (const [mat, y, k] of [["ink", 1.49, 0], ["green", 1.43, 0.06]] as const) paintSide(c, sd, mat, [[[9.5 + k, y], [9.78 + k, y - 0.005], [9.84 + k, y - 0.025], [9.56 + k, y - 0.02]]], 0.006);
      });
    } else {
      const doors = sd > 0 ? [[DOOR[1] + 0.03, middle(l)[0] - 0.02], [middle(l)[1] + 0.02, 8.44]] : [[1.45, 8.44]];
      const pieces: Pt[][] = [...ZIGZAG.slice(0, 4).map((p) => [...p]), [[8.93, 1.23], [8.44, 1.35], [doors[doors.length - 1]![0]!, 1.35], [doors[doors.length - 1]![0]!, 1.23]], ...(sd > 0 ? [[[doors[0]![1]!, 1.23], [doors[0]![1]!, 1.35], [doors[0]![0]!, 1.35], [doors[0]![0]!, 1.23]] as Pt[]] : [])];
      c.d.fit("zigzag", c.x(6), () => {
        // the white edges under the red
        pieces.forEach((p, i) => paintSide(c, sd, "white", [i < 4 ? grown(p, 0.022) : p.map(([u, y]): Pt => [u, y + (y > 1.3 ? 0.022 : -0.022)])], 0.004 + i * 0.0008));
        pieces.forEach((p, i) => paintSide(c, sd, "zig", [p], 0.0105 + i * 0.0008));
      });
      c.d.fit("operator's name", c.x(3.9), () => sideText(c, sd, "ink", "BODOS", 3.9, 1.46, 0.2, 0.17, 0.006, 0.26));
      c.d.sidePaint(sd, "zig", [c.x(9.9), c.x(1.45)], [1.23, 1.37]);
    }
  }
}

// --- the roof and the mirrors ----------------------------------------------------------

function roof(c: CityCtx): void {
  const foot = 3.04;
  roofHood(c, "air conditioning", "pod", foot, [[4.69, 0.72, 3.14], [4.85, 0.8, 3.27], [5.1, 0.82, 3.3], [7.75, 0.82, 3.3], [7.98, 0.8, 3.26], [8.05, 0.74, 3.16]], [4.75, 8.0]);
  c.d.fit("condenser grille", c.x(5.75), () => block(c.m(), "grille", c.x(6.5), c.x(5.0), 3.28, 3.312, -0.45, 0.45));
  for (const [a, b] of [[2.1, 2.95], [9.28, 10.02], [10.42, 10.86]] as const) c.d.fit("roof hatches", c.x((a + b) / 2), () => {
    block(c.m(), "hatch", c.x(b) - 0.03, c.x(a) + 0.03, foot, 3.125, -0.43, 0.43);
    block(c.m(), "hatch", c.x(b), c.x(a), foot + 0.01, 3.165, -0.4, 0.4);
  });
}

/** The kerb side's mirror hangs ahead of the nose on a bent arm, the driver's stands beside the pillar. */
function mirrors(c: CityCtx): void {
  c.d.fit("mirrors", c.nose, () => {
    const m = c.m();
    m.scope("right", () => {
      const arm: Array<readonly [number, number, number]> = [[0.36, 2.74, 1.1], [0.1, 2.79, 1.2], [-0.1, 2.72, 1.24], [-0.12, 2.55, 1.24]];
      for (let i = 0; i + 1 < arm.length; i++) m.rod("frame", [c.x(arm[i]![0]), arm[i]![1], arm[i]![2]], [c.x(arm[i + 1]![0]), arm[i + 1]![1], arm[i + 1]![2]], 0.032, 6);
      const x = c.x(-0.12);
      block(m, "frame", x - 0.045, x + 0.075, 2.14, 2.6, 1.13, 1.335);
      block(m, "glass", x - 0.057, x - 0.04, 2.17, 2.57, 1.15, 1.315);
    });
    m.scope("left", () => {
      const x = c.x(0.16);
      for (const y of [2.68, 2.32]) m.rod("frame", [c.x(0.34), y, -1.08], [x, y, -1.2], 0.02, 5);
      block(m, "frame", x - 0.045, x + 0.075, 2.26, 2.74, -1.335, -1.13);
      block(m, "glass", x - 0.057, x - 0.04, 2.29, 2.71, -1.315, -1.15);
    });
  });
}

// --- the whole -------------------------------------------------------------------------

/** What the Axer sets over the kit's bus (worldBuses2.ts axerSpec). */
export function axerShape(livery: string): Partial<WorldBusSpec> {
  const l = LIVERIES[livery]!;
  return {
    kind: "coach", length: L, width: AXER.width, height: H.crown, floor: H.floor, belt: 1.5, eave: H.eave, tumble: 0.05, roofEdge: 0.17,
    axles: [{ at: AXER.axles[0] }, { at: AXER.axles[1], drive: true }], wheelRadius: 0.522,
    front: { from: 1.55, rake: 0.16, chamfer: [0.25, 0.25] }, rear: { from: 1.42, rake: 0.25, chamfer: [0.2, 0.2] },
    livery: { ...COMMON, ...l.colours },
    paint: [[0.49, L + 1, H.belt, H.band, "belt"], [0.4, TAIL, H.band, H.head, "band"]],
    pane: PANE, windows: [], door: FRONT_DOOR, doors: [[...DOOR] as const],
    screen: { y0: F.foot, y1: F.head, half: 1.15 }, back: { window: [REAR.glass, 2.72, 0.9], lamps: 0.69 },
    detail: true, displays: false, mirrors: "none",
    faces: { front: front(l), rear: rear(l) },
    extras: (c) => { middleDoor(c, l); sides(c, l); roof(c); mirrors(c); },
  };
}
