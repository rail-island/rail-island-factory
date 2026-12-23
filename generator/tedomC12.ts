// The TEDOM C 12's own shape (docs/models/recognisable-buses.md), measured on the photographs in
// assets/tedom-c12/: one huge windscreen in a dark frame with the display behind its top, a smiling
// lid with three small round lamps climbing to each corner over a two-seamed bumper; a tail whose
// dark panel holds a louvred door beside an off-centre window, four round lamps a side; the engine's
// tower louvres on the left; the gas bottles' two-stepped hood starting at the windscreen and the
// cooler's low hood at the tail. Heights are metres above the road, u metres from the nose.

import type { BusFace } from "./busFace.ts";
import type { CityCtx } from "./cityBuses.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { DoorStyle, PaneStyle } from "./busAssembly.ts";
import type { Band, WorldBusSpec } from "./worldBusKit.ts";
import { edgeAt } from "./seriesCab.ts";
import { archBand, between, boxAt, displayOn, hatchLine, hungMirror, lensOn, lineOn, louvres, parkedWiper, quadOn, rectOn, roundTop, sidePaint, sidePanel, writeOn } from "./busInk.ts";

const LENGTH = 12.03;
const FLOOR = 0.27;
const ROOF = 3.0;
/** The livery's edges along the side, and the window band. */
const LOW = 0.56;
const MID = 0.95;
const SILL = 1.23;
const HEAD = 2.5;

/** The foot of the front's lid, a smile rising to the corners, by |lat|. */
const LID: Pt[] = [[0, 0.585], [0.57, 0.6], [0.8, 0.635], [0.95, 0.7], [1.07, 0.82], [1.14, 0.93], [1.18, 1.01]];
const lidFoot = (lat: number): number => edgeAt(LID, Math.abs(lat));

function frontFittings(m: MeshBuilder, n: CabNose, cng: boolean): void {
  m.scope("seams", () => {
    for (const s of [-1, 1]) lineOn(n, "seam", (s > 0 ? LID.slice(0, -1) : [...LID].reverse().slice(1)).map(([a, y]): Pt => [s * a, y]), 0.011, 0.005);
    for (const s of [-1, 1]) lineOn(n, "seam", [[s * 0.5, FLOOR + 0.03], [s * 0.57, 0.594]], 0.011, 0.006);
  });
  // the display behind the screen's top
  m.scope("display", () => {
    displayOn(n, 0, 2.61, 1.5, 0.22, [["12", -0.55, -0.065, 0.13, 0.08], ["NADRAZI", 0.17, -0.055, 0.11, 0.075]]);
  });
  m.scope("lettering", () => {
    writeOn(n, "letter", "TEDOM", 0.05, 0.775, 0.085, 0.1, 0.006, 0.02, true);
    writeOn(n, "ink", "512", 0.72, 0.85, 0.105, 0.062, 0.006, 0.02);
  });
  m.scope("signs", () => {
    n.plate("signBlue", -0.43, 0.8, boxAt(0.17, 0.17), 0.006, 0.03);
    n.decal("white", [[-0.47, 0.76], [-0.4, 0.76], [-0.45, 0.85]], 0.012);
    if (cng) n.plate("cngGreen", -0.62, 0.91, [[-0.05, 0], [0, -0.035], [0.05, 0], [0, 0.035]], 0.006, 0.03);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "left lamps" : "right lamps", () => {
    // three lenses of their own in the lid's hollow: main, dipped, and the small indicator highest
    for (const [lat, y, r, mat] of [[0.83, 0.735, 0.062, "lampHead"], [0.955, 0.785, 0.066, "lampHead"], [1.055, 0.885, 0.046, "lampAmber"]] as const) lensOn(n, mat, s * lat, y, r, "panel");
    lensOn(n, "fog", s * 0.87, 0.44, 0.055, "lampRim", 10);
    for (const [a, b] of [[0.63, 0.79], [0.95, 1.05]] as const) rectOn(n, "seam", Math.min(s * a, s * b), Math.max(s * a, s * b), 0.434, 0.446, 0.004, 2);
    n.plate("lampRim", s * 0.86, 2.885, boxAt(0.1, 0.03), 0.012, 0.04);
  });
  m.scope("plate", () => {
    n.plate("black", 0.06, 0.41, boxAt(0.56, 0.15), 0.015, 0.05);
    n.plate("plate", 0.06, 0.415, boxAt(0.52, 0.11), 0.022, 0.03);
  });
  m.scope("wipers", () => {
    parkedWiper(m, n, [-0.62, 1.08], [-0.62, 1.14], [-0.02, 1.5]);
    parkedWiper(m, n, [0.95, 1.08], [-0.1, 1.24], [0.8, 1.16]);
  });
}

const front = (cng: boolean): BusFace => ({
  bands: [[FLOOR, 1.0, "nose"], [1.0, HEAD, "mask"], [HEAD, 2.9, "cap"]],
  roof: "cap",
  face: {
    dJoin: 0.95, dSide: 0.42, joinBack: [[FLOOR, 0.49], [2.87, 0.49], [2.97, 0.62], [ROOF, 0.95]],
    profile: [[FLOOR, 0.05], [0.34, 0.01], [0.42, 0], [0.62, 0.012], [1.13, 0.035], [2.58, 0.11], [2.9, 0.16], [2.97, 0.25], [ROOF, 0.6]],
    corner: [[FLOOR, 0.36], [2.87, 0.34], [ROOF, 0.4]],
    cornerDepth: [[FLOOR, 0.29], [1.1, 0.29], [2.8, 0.22], [2.97, 0.2], [ROOF, 0.14]],
    bulge: 0.12, cols: [3, 4, 1, 1], tolerance: 0.035,
    rows: [0.42, 0.62, 1.0, 1.13, 2.58, 2.9], roofFrom: 2.9,
    panes: [],
    layers: [
      between("lid", "lid", [0.58, 1.0], lidFoot, () => 1.0, 2),
      between("glass", "windscreen", [1.13, 2.8], () => 1.13, roundTop(2.78, 1.225, 0.2), 1.9),
    ],
    fittings: (m, n) => frontFittings(m, n, cng),
  },
});

// --- the tail ---------------------------------------------------------------------------

const FLAP = 1.58;
/** The bumper's head: level under the flap, up round the lamps at the corners. */
const bumperHead = (lat: number): number => edgeAt([[0, 0.76], [1.0, 0.78], [1.1, 0.83], [1.22, 0.88]], Math.abs(lat));

function rearFittings(m: MeshBuilder, n: CabNose, cng: boolean): void {
  m.scope("seams", () => {
    for (const s of [-1, 1]) rectOn(n, "seam", s * 1.0 - 0.005, s * 1.0 + 0.005, 0.79, FLAP - 0.008, 0.005);
  });
  m.scope("louvred door", () => {
    quadOn(n, "grille", [[-0.93, 1.87], [-0.45, 1.87], [-0.45, 2.5], [-0.97, 2.5]], 0.003);
    quadOn(n, "panel", [[-0.9, 1.89], [-0.47, 1.89], [-0.47, 2.48], [-0.945, 2.48]], 0.005);
    for (let i = 0; i < 9; i++) rectOn(n, "grille", -0.84, -0.52, 1.92 + i * 0.061, 1.955 + i * 0.061, 0.007);
  });
  m.scope("rear route display", () => {
    n.plate("grille", -0.05, 2.72, boxAt(0.6, 0.27), 0.008, 0.05);
    displayOn(n, -0.05, 2.72, 0.52, 0.2, [["12", 0, -0.065, 0.13, 0.085]], 0.014);
  });
  m.scope("flap louvres", () => { for (let i = 0; i < 9; i++) rectOn(n, "slot", -0.8, -0.43, 0.95 + i * 0.053, 0.976 + i * 0.053, 0.006); });
  m.scope("lettering", () => {
    writeOn(n, "ink", cng ? "TEDOM C12 G" : "TEDOM C12 D", -0.62, 1.66, 0.055, 0.042, 0.006, 0.011);
    writeOn(n, "whiteInk", "512", 0.68, 2.67, 0.12, 0.075, 0.006, 0.024);
    if (cng) n.plate("cngGreen", 0.75, 1.69, [[-0.07, 0], [0, -0.05], [0.07, 0], [0, 0.05]], 0.006, 0.03);
  });
  m.scope("plate", () => {
    n.plate("black", 0.02, 1.02, boxAt(0.56, 0.15), 0.014, 0.05);
    n.plate("plate", 0.02, 1.02, boxAt(0.52, 0.11), 0.021, 0.03);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right lamps" : "left lamps", () => {
    for (const [y, mat] of [[1.42, "lampRed"], [1.25, "lampAmber"], [1.08, "lampHead"], [0.91, "lampRed"], [2.72, "lampRed"]] as const) lensOn(n, mat, s * 1.112, y, 0.07);
    quadOn(n, "reflector", s > 0 ? [[0.6, 0.6], [1.06, 0.625], [1.06, 0.66], [0.6, 0.635]] : [[-1.06, 0.625], [-0.6, 0.6], [-0.6, 0.635], [-1.06, 0.66]], 0.006, 2);
  });
}

const rear = (cng: boolean): BusFace => ({
  bands: [[FLOOR, 0.49, "under"], [0.49, 0.9, "nose"], [0.9, 2.9, "tail"]],
  roof: "tail",
  face: {
    dJoin: 0.7, dSide: 0.24, joinBack: [[FLOOR, 0.27], [2.87, 0.27], [2.97, 0.36], [ROOF, 0.7]],
    profile: [[FLOOR, 0.12], [0.46, 0.06], [0.5, 0.0], [2.5, 0.02], [2.9, 0.06], [2.97, 0.13], [ROOF, 0.45]],
    // the dark panel ends where the corners begin: narrower at its foot
    corner: [[FLOOR, 0.26], [1.4, 0.26], [1.82, 0.325], [2.9, 0.22], [ROOF, 0.22]], cornerDepth: [[FLOOR, 0.14], [2.87, 0.14], [ROOF, 0.12]],
    bulge: 0.02, cols: [2, 2, 1, 1], tolerance: 0.05,
    rows: [0.46, 0.5, 0.8, 1.82, 2.9], roofFrom: 2.9,
    panes: [],
    layers: [
      between("tail", "corners", [0.75, 0.92], bumperHead, () => 0.92, 2),
      { mat: "seam", name: "flap", where: { y: [FLAP - 0.006, FLAP + 0.006] }, inside: (q) => Math.abs(q.y - FLAP) <= 0.006 },
      { mat: "panel", name: "dark panel", where: { face: true, y: [1.82, 2.95] }, inside: (q) => q.y >= 1.82 && q.y <= 2.95 && Math.abs(q.u) <= 1 },
      { mat: "glassDark", name: "rear window", where: { face: true, y: [1.87, 2.5] }, inside: (q) => q.y >= 1.87 && q.y <= 2.5 && q.u >= -0.375 && q.u <= 0.96875 },
    ],
    fittings: (m, n) => rearFittings(m, n, cng),
  },
});

// --- the sides and the roof ----------------------------------------------------------------

export const PANE: PaneStyle = { glass: [SILL + 0.06, HEAD - 0.05], inset: 0.015, glassMat: "glass" };
export const DOOR: DoorStyle = { bottom: 0.32, top: 2.44, leafMat: "frame", panes: [[0.44, 2.36]], leaves: 2 };
/** The windows as photographed: the left with the driver's, the right between the doors; those with a vent's rail. */
export const LEFT: ReadonlyArray<readonly [number, number, boolean?]> = [[0.56, 1.92], [2.32, 3.53, true], [3.58, 4.93], [4.98, 6.28, true], [6.33, 7.75], [7.8, 9.15, true], [9.2, 10.5]];
export const RIGHT: ReadonlyArray<readonly [number, number, boolean?]> = [[2.05, 3.4], [3.45, 4.76, true], [6.32, 7.73], [7.78, 9.1, true], [9.15, 9.6], [11.2, 11.72]];

/** A roof hood over u0..u1: `tiers` of [half width at the foot, at the head, head height, ramp at the front, at the rear, their insets, material]. */
export type Tier = readonly [foot: number, head: number, top: number, front: number, rear: number, insetFront: number, insetRear: number, mat: string];
export function hood(c: CityCtx, group: string, u0: number, u1: number, tiers: readonly Tier[], slot: "front" | "rear"): void {
  let y0 = ROOF - 0.12;
  tiers.forEach(([foot, head, top, front, rear, insetFront, insetRear, mat], i) => {
    const [xa, xb] = [c.x(u1 - insetRear), c.x(u0 + insetFront)];
    // from afar one box in the lower step's colour, as high as both
    if (i === 0) c.d.roofItem(xa + rear * 0.5, xb - front * 0.5, -head, head, y0, tiers[tiers.length - 1]![2] - 0.03 * (tiers.length - 1), mat);
    const low = y0;
    c.d.fit(group, (c.x(u0) + c.x(u1)) / 2, () => {
      const m = c.m();
      const base = [[xa, low, -foot], [xb, low, -foot], [xb, low, foot], [xa, low, foot]] as const;
      const lid = [[xa + rear, top, -head], [xb - front, top, -head], [xb - front, top, head], [xa + rear, top, head]] as const;
      const face = (a: readonly number[], b: readonly number[], d: readonly number[], e: readonly number[], out: [number, number, number]): void =>
        m.facets(mat, [a, b, d, a, d, e].map((p) => [p[0]!, p[1]!, p[2]!]), out);
      m.scope(`tier ${i + 1}`, () => {
        face(base[0], base[1], lid[1], lid[0], [0, 0.3, -1]);
        face(base[3], base[2], lid[2], lid[3], [0, 0.3, 1]);
        face(base[1], base[2], lid[2], lid[1], [1, 0.3, 0]);
        face(base[0], base[3], lid[3], lid[0], [-1, 0.3, 0]);
        face(lid[0], lid[1], lid[2], lid[3], [0, 1, 0]);
        if (i > 0) return;
        // the black slot across the hood's sloping end
        const [x0, x1, sg, w] = slot === "front" ? [xb, xb - front, 1, 0.66] : [xa, xa + rear, -1, head - 0.08];
        const at = (t: number, z: number): [number, number, number] => [x0 + (x1 - x0) * t + sg * 0.012, low + (top - low) * t + 0.004, z];
        const [t0, t1] = slot === "front" ? [0.52, 0.86] : [0.5, 0.92];
        m.slab("grille", [at(t0, -w), at(t0, w), at(t1, w * 0.97), at(t1, -w * 0.97)], [-sg * 0.03, 0, 0]);
      });
    });
    y0 = top - 0.02;
  });
}

function sides(c: CityCtx): void {
  for (const s of [-1, 1]) {
    for (const [a, b, vent] of s > 0 ? RIGHT : LEFT) {
      c.d.pane(s, c.x(b), c.x(a), PANE);
      if (vent) sidePaint(c, "vent rails", "ventRail", s, a + 0.04, b - 0.04, 2.13, 2.15, 0.03);
    }
    for (const [u, y, w, h, q] of SQUARES) {
      if (s < 0 || u > 6.4 && u + w < 9.6 || u + w < 4.8) sidePaint(c, "squares", `sq${q}${y < LOW ? 1 : y < MID ? 2 : 3}`, s, u, u + w, y, y + h);
    }
    // the joints of the long panels over the windows, the gutter's line under them
    for (const u of [3.42, 7.75]) sidePaint(c, "panel joints", "seam", s, u - 0.006, u + 0.006, HEAD + 0.01, 2.82);
    sidePaint(c, "panel joints", "seam", s, 0.5, LENGTH - 0.28, HEAD - 0.012, HEAD);
  }
  // the driver's drop window and the hatch under it
  sidePanel(c, "driver's window", "frame", -1, 1.06, 1.09, 1.6, 2.3, 0.032);
  sidePanel(c, "driver's window", "frame", -1, 1.06, 1.88, 1.57, 1.6, 0.032);
  hatchLine(c, -1, 0.54, 1.86, 0.4, 1.02);
  // the engine's tower behind the last window: tall louvres in the band, others in the panels over and under it
  louvres(c, -1, "grille", "slat", 10.56, 11.42, SILL + 0.05, HEAD - 0.05, 16);
  louvres(c, -1, "tailWhite", "slot", 11.12, 11.7, 2.62, 2.84, 4);
  louvres(c, -1, "tailWhite", "slot", 9.62, 10.02, 1.0, 1.16, 3);
  hatchLine(c, -1, 10.62, 11.25, 0.33, 0.9);
  // the mirrors: tall heads, the door side's further ahead
  hungMirror(c, 1, { y: 2.72, from: 0.36, fwd: 0.1, w: 0.19, h: 0.46, r: 0.03 });
  hungMirror(c, -1, { y: 2.72, from: 0.36, fwd: 0.04, w: 0.19, h: 0.46, r: 0.03 });
}

/** The lettered squares of Bratislava's red buses, u, y, w, h and colour; plain on the other liveries. */
const SQUARES: ReadonlyArray<readonly [number, number, number, number, "A" | "B" | "C"]> = [
  [3.9, 0.66, 0.2, 0.2, "C"], [4.12, 0.34, 0.17, 0.2, "B"], [4.3, 0.68, 0.32, 0.25, "A"], [4.98, 0.6, 0.3, 0.3, "B"],
  [6.35, 0.64, 0.34, 0.27, "A"], [6.72, 0.98, 0.2, 0.2, "B"], [6.95, 0.6, 0.2, 0.3, "C"], [6.98, 0.32, 0.2, 0.22, "B"], [7.3, 0.98, 0.32, 0.23, "A"], [7.64, 0.62, 0.3, 0.3, "B"],
  [9.4, 0.98, 0.2, 0.22, "A"], [11.25, 0.62, 0.26, 0.26, "C"], [11.5, 0.98, 0.2, 0.22, "B"],
];

function paint(): Band[] {
  const L = LENGTH + 1;
  return [
    [-1, L, FLOOR, LOW, "skirt"], [-1, L, LOW, MID, "stripe"], [-1, L, MID, SILL, "body"], [-1, L, SILL, HEAD, "band"],
    // the post ahead of the front door and the driver's window goes with the front
    [-1, 0.53, FLOOR, 1.0, "nose"], [-1, 0.53, 1.0, HEAD, "mask"],
  ];
}

type Livery = "liberec" | "jablonec" | "bratislava";
const plain = (skirt: string, stripe: string, body: string): Record<string, string> =>
  Object.fromEntries(["A", "B", "C"].flatMap((q) => [[`sq${q}1`, skirt], [`sq${q}2`, stripe], [`sq${q}3`, body]]));
/** Each operator's colours: the side's three bands, the front's bumper and lid, the tail, the hoods' two steps. */
const LIVERIES: Record<Livery, Record<string, string>> = {
  liberec: { body: "#e9e6dc", skirt: "#0d6b4d", stripe: "#e09a1d", nose: "#474c55", lid: "#f1f1ee", tail: "#1b7f68", tailWhite: "#cfccc2", cool: "#1c8a72", pod: "#eceae4", signText: "#a9c84e", ...plain("#0d6b4d", "#e09a1d", "#e9e6dc") },
  jablonec: { body: "#f1f2f1", skirt: "#f1f2f1", stripe: "#f1f2f1", nose: "#eceded", lid: "#f1f2f1", tail: "#f1f2f1", tailWhite: "#dfe1e1", cool: "#f1f2f1", pod: "#f6f7f6", ...plain("#f1f2f1", "#f1f2f1", "#f1f2f1") },
  bratislava: {
    body: "#d3232a", skirt: "#d3232a", stripe: "#d3232a", nose: "#c91f26", lid: "#d3232a", tail: "#d3232a", tailWhite: "#a81a20", cool: "#d3232a", pod: "#eceae4",
    ...Object.fromEntries([1, 2, 3].flatMap((i) => [[`sqA${i}`, "#58a6d4"], [`sqB${i}`, "#f2f2f0"], [`sqC${i}`, "#d7a02a"]])),
  },
};

/** What the TEDOM C 12 sets over the kit's low-floor bus. */
export function tedomC12Shape(livery: string, cng: boolean): Partial<WorldBusSpec> {
  return {
    height: ROOF, floor: FLOOR, belt: 1.0, eave: 2.87, tumble: 0.03, roofEdge: 0.14,
    front: { from: 1.1, rake: 0.13, chamfer: [0.41, 0.36] }, rear: { from: 2.7, rake: 0.04, chamfer: [0.17, 0.17] },
    livery: {
      ...LIVERIES[livery as Livery], band: "#17191c", mask: "#1b1d20", cap: "#26292e", panel: "#4b4e53", ventRail: "#4a4f54", slat: "#34373b", slot: "#5a5d61",
      seam: "#6a6d70", letter: "#7c8187", ink: "#1d1f22", whiteInk: "#f4f4f2", white: "#f4f4f2", signBlue: "#1f77c0", cngGreen: "#2f9a48", lampRim: "#c4c8cc", fog: "#e3e8ea",
    },
    paint: paint(),
    doors: [[0.53, 1.86], [4.84, 6.24], [9.68, 11.12]], door: DOOR, pane: PANE, windows: [],
    screen: { y0: 1.13, y1: 2.8, half: 1.22 }, back: { window: [1.87, 2.5, 0.9], lamps: 0.85 },
    mirrors: "none", displays: false, detail: true,
    faces: { front: front(cng), rear: rear(cng) },
    extras: (c, s) => {
      c.d.endPaint(1, FLOOR, 0.62, "nose");
      c.d.endPaint(1, 0.62, 1.0, "lid");
      c.d.endPaint(-1, FLOOR, 0.76, "nose");
      c.d.endPaint(-1, 0.76, 1.84, "tail");
      sides(c);
      for (const a of s.axles) archBand(c, "archTrim", a.at, s.wheelRadius, 0.03);
      sidePanel(c, "side route display", "sign", 1, 2.1, 2.86, 2.2, 2.42, 0.034);
      sidePanel(c, "side route display", "signText", 1, 2.18, 2.78, 2.27, 2.35, 0.038);
      if (cng) hood(c, "gas bottles", 0.42, 5.75, [[1.12, 1.02, 3.19, 0.28, 0.75, 0, 0, "cool"], [0.97, 0.8, 3.354, 0.4, 0.5, 0.32, 0.8, "pod"]], "front");
      else hood(c, "air conditioning", 0.42, 2.7, [[1.12, 1.02, 3.19, 0.28, 0.5, 0, 0, "cool"]], "front");
      hood(c, "cooler", 10.1, LENGTH - 0.12, [[1.04, 0.98, 3.17, 0.6, 0.12, 0, 0, "cool"]], "rear");
    },
  };
}
