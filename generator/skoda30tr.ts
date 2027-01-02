// The Skoda 30Tr (docs/models/recognisable-buses.md): the trolleybus Skoda Electric built in 2010-2020 on
// SOR's NB 12 body. An upright front with one big windscreen under a brow in the body's colour, a shallow
// bowl with two slots between rectangular lamps; black sides with four double doors, a stripe over the
// skirt that arches over the wheels; on the roof the traction container between two curved side boards,
// the poles behind it, an air conditioner over the driver and a rail for the poles at the tail; a tail with
// three rows of slots round its corners, square lamps in columns and a box with the ropes' two reels.
// Measured on the photographs in assets/skoda-30tr/. Heights are metres above the road, u metres from the
// nose, d metres back from an end's tip, lat metres off its centre line, the viewer's right positive.

import type { Ring } from "./meshBuilder.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import type { DoorStyle, PaneStyle } from "./busAssembly.ts";
import type { BusFace } from "./busFace.ts";
import type { CityCtx } from "./cityBuses.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";
import { archOutline } from "./busBody.ts";
import { clip, sideText } from "./busSideText.ts";
import { onSide, panel, rectangle } from "./citybus.ts";
import { disc, letter, patch, toU, wipers } from "./facePatch.ts";
import { ZLIN_MARK, badge, bars, paintSide } from "./skoda24tr.ts";
import { block } from "./vehicleParts.ts";

/** Length, axles and width as published (Czech Wikipedia: 12 180 mm, overhangs 2 470 and 3 530, 2 550 wide). */
export const SKODA30 = { length: 12.18, width: 2.55, axles: [2.47, 8.65] } as const;
const L = SKODA30.length;
const AXLES = SKODA30.axles;

/** Heights: the floor's edge, the skirt's top, the sill, the screen's black foot, the windows' head, the eave and the crown. */
const H = { floor: 0.3, skirt: 0.77, sill: 0.98, mask: 1.02, screen: 1.15, head: 2.42, eave: 2.72, crown: 2.92 } as const;
/** The doors: a narrower one at the front, two between the axles, one behind them. */
const DOORS = [[0.43, 1.53], [3.49, 4.97], [6.17, 7.61], [9.6, 11.1]] as const;
/** Where the tail's corner begins. */
const TAIL = L - 0.4;
/** Where the poles turn: metres from the nose, and above the road. */
const POLES = { at: 6.6, hinge: 3.42 } as const;

// --- the liveries ----------------------------------------------------------------------

interface Livery {
  colours: Record<string, string>;
  route: readonly [line: string, to: string];
  number: string;
  /** The display's letters: green in the older sets, amber in Hradec Kralove's. */
  mark?: "zlin" | "dp";
}

const COMMON = { band: "#15181c", bumper: "#26282b", black: "#1c1e20", seam: "#55585c", slot: "#2a2c2f", pole: "#a9afb4", tip: "#8b949c", gear: "#33363a", resistor: "#74777a", reel: "#b9bec2", rail: "#d8dadb", white: "#f6f6f3", lampGlass: "#d3dade", limit: "#c8202c", socket: "#8e9397", marker: "#f0e9c8" };

const LIVERIES: Record<string, Livery> = {
  // No. 223 and 227
  zlin: { colours: { body: "#f5a31c", skirt: "#1752a6", stripe: "#f5a31c", stripeFront: "#f5a31c", arch: "#f5a31c", mask: "#f5a31c", pillar: "#f5a31c", bowl: "#f5a31c", tailSkirt: "#1752a6", tip: "#e0b52e", pod: "#f5a31c", ac: "#f5a31c", rail: "#d8dadb", crease: "#b8740c", ink: "#1c2f63", signText: "#9be22d" }, route: ["5", "ZLIN.PODHORI"], number: "223", mark: "zlin" },
  // No. 22
  hradec: { colours: { body: "#f3f3f0", skirt: "#dc2a2c", stripe: "#f2b61c", stripeFront: "#dc2a2c", arch: "#dc2a2c", mask: "#f3f3f0", pillar: "#15181c", bowl: "#f3f3f0", tailSkirt: "#dc2a2c", pod: "#f3f3f0", ac: "#f3f3f0", rail: "#eceded", crease: "#a9abaa", ink: "#f3f3f0", signText: "#ffb32e" }, route: ["6", "SLEZSKE PR."], number: "22", mark: "dp" },
  // No. 179
  teplice: { colours: { body: "#f4d51a", skirt: "#25258a", stripe: "#f4d51a", stripeFront: "#f4d51a", arch: "#25258a", mask: "#15181c", pillar: "#15181c", bowl: "#f4d51a", tailSkirt: "#25258a", pod: "#f4d51a", ac: "#f4d51a", rail: "#f4d51a", crease: "#b39a0c", ink: "#1a1c22", signText: "#8fe36a" }, route: ["2", "NEMOCNICE"], number: "179" },
};

export const SKODA30_LIVERIES: ReadonlyArray<[string, string]> = [["zlin", "DSZO Zl\u00edn"], ["hradec", "DPMHK Hradec"], ["teplice", "Arriva Teplice"]];

// --- the front -------------------------------------------------------------------------

const JOIN: Pt[] = [[0.3, 0.4], [2.34, 0.4], [2.5, 0.52], [H.eave, 0.86], [2.82, 1.1], [H.crown, 1.5]];

/** Both halves of an outline drawn for lat >= 0. */
const both = (pts: readonly Pt[]): Pt[][] => [pts.map((p) => [...p] as Pt), pts.map(([a, y]): Pt => [-a, y])];

/** The SOR badge: a ring between two brackets, `w` across. */
function sorBadge(n: CabNose, y: number, w: number, proud: number): void {
  const r = w * 0.28;
  n.plate("chrome", 0, y, disc(r, 10), proud, 0.03);
  n.plate("grille", 0, y, disc(r * 0.55, 8), proud + 0.004, 0.02);
  for (const s of [-1, 1]) n.plate("chrome", s * w * 0.43, y, rectangle(w * 0.1, w * 0.52), proud, 0.03);
}

/** The bowl between the lamps, lat >= 0: its edge drops from the crease in an S to a shallow foot. */
const BOWL: Pt[] = [[0, 0.64], [0.35, 0.655], [0.56, 0.695], [0.64, 0.77], [0.7, 0.87], [0.8, 0.945], [0.9, 0.96], [0, 0.96]];

function front(l: Livery): BusFace {
  return {
    bands: [[H.floor, 0.745, "skirt"], [0.745, H.mask, "body"], [H.mask, H.screen, "mask"], [H.screen, 2.44, "pillar"]],
    roof: "body",
    face: {
      dJoin: 1.5, joinBack: JOIN, dSide: 0.3,
      profile: [[0.3, 0.05], [0.4, 0.01], [0.7, 0], [1.15, 0.02], [2.0, 0.11], [2.5, 0.18], [2.68, 0.215], [H.eave, 0.225], [2.79, 0.28], [2.87, 0.46], [H.crown, 0.95]],
      corner: [[0.3, 0.27], [2.3, 0.26], [H.eave, 0.3], [H.crown, 0.3]], cornerDepth: [[0.3, 0.19], [2.3, 0.15], [H.eave, 0.16], [H.crown, 0.1]],
      bulge: [[0.3, 0.08], [2.3, 0.06], [H.eave, 0.05], [H.crown, 0.02]],
      cols: [3, 2, 1, 1], tolerance: 0.035, rows: [0.4, 0.745, 1.02, 1.15, 1.9, 2.44, 2.7],
      roofFrom: 2.44, panes: [],
      layers: [
        { mat: "band", name: "screen mask", where: { face: true, y: [H.screen, 2.7] }, inside: (q) => q.y >= H.screen && q.y <= 2.7 && Math.abs(q.lat) <= 1.255 - 0.045 * (q.y - H.screen) && q.d <= 0.36 },
        { mat: "glass", name: "windscreen", where: { face: true, y: [1.25, 2.66] }, inside: (q) => q.y >= 1.25 && q.y <= 2.66 && Math.abs(q.lat) <= 1.2 - 0.045 * (q.y - H.screen) && q.d <= 0.33 },
      ],
      fittings: (m, n) => {
        m.scope("bowl", () => {
          for (const p of both(BOWL)) patch(m, n, "bowl", toU(n, p), 0.014);
          // the slot either side of the middle, its foot sloping in to the badge
          for (const p of both([[0.16, 0.85], [0.62, 0.85], [0.61, 0.835], [0.17, 0.83]])) patch(m, n, "slot", toU(n, p), 0.019);
          for (const p of both([[0.155, 0.85], [0.17, 0.83], [0.09, 0.725], [0.075, 0.74]])) patch(m, n, "crease", toU(n, p), 0.019);
        });
        // the lid's line over the bowl, and the seams down beside it
        m.scope("seams", () => {
          for (const p of both([[0, 0.962], [0.98, 0.962], [0.98, 0.974], [0, 0.974]])) patch(m, n, "seam", toU(n, p), 0.006);
        });
        m.scope("head lamps", () => {
          for (const s of [-1, 1]) {
            panel(m, n, "chrome", Math.min(s * 0.73, s * 1.16), Math.max(s * 0.73, s * 1.16), 0.575, 0.745, 0.012);
            panel(m, n, "lampAmber", Math.min(s * 1.06, s * 1.15), Math.max(s * 1.06, s * 1.15), 0.585, 0.735, 0.018);
            for (const a of [0.99, 0.83]) n.plate("lampHead", s * a, 0.66, disc(0.066, 8), 0.024, 0.04);
            // the day light and the round fog lamp under them
            n.plate("lampHead", s * 0.83, 0.43, rectangle(0.17, 0.05), 0.014, 0.04);
            n.plate("frame", s * 1.0, 0.43, disc(0.035, 8), 0.014, 0.05);
          }
        });
        m.scope("brow lamps", () => { for (const s of [-1, 1]) n.plate("marker", s * 0.98, 2.735, rectangle(0.1, 0.035), 0.014, 0.04); });
        // the plate's bare field: a trolleybus carries none
        m.scope("plate field", () => { panel(m, n, "skirtDark", -0.29, 0.29, 0.39, 0.53, 0.006); panel(m, n, "skirt", -0.275, 0.275, 0.4, 0.517, 0.011); });
        m.scope("badges", () => { badge(n, 0.062, l.mark ? 0.905 : 1.085, -0.008); sorBadge(n, 0.755, 0.13, 0.03); });
        m.scope("display", () => {
          panel(m, n, "sign", -0.96, 0.96, 2.41, 2.63, 0.006);
          letter(m, n, "signText", l.route[0], -0.82, 2.44, 0.16, 0.012);
          letter(m, n, "signText", l.route[1], 0.18, 2.445, 0.14, 0.012);
        });
        m.scope("number", () => {
          if (l.mark === "dp") {
            // the operator's letters and arrow over the kerb side's lamp; the number is on the sides
            letter(m, n, "skirt", "DP", -1.02, 0.8, 0.1, 0.006);
            patch(m, n, "skirt", toU(n, [[-0.9, 0.8], [-0.85, 0.8], [-0.79, 0.85], [-0.84, 0.85]]), 0.006);
            patch(m, n, "skirt", toU(n, [[-0.84, 0.85], [-0.79, 0.85], [-0.85, 0.9], [-0.9, 0.9]]), 0.006);
          }
          else letter(m, n, "ink", l.number, 1.0, 0.8, 0.115, 0.006);
        });
        wipers(m, n, [[[-0.72, 1.08], [0.02, 1.33]], [[0.9, 1.12], [0.12, 1.32]]]);
      },
    },
  };
}

// --- the tail --------------------------------------------------------------------------

function rear(l: Livery): BusFace {
  return {
    bands: [[H.floor, H.skirt, "tailSkirt"], [H.skirt, H.sill, "stripe"], [H.sill, 2.8, "body"]],
    roof: "body",
    face: {
      dJoin: 0.5, joinBack: [[0.3, 0.34], [2.3, 0.34], [H.crown, 0.5]], dSide: 0.26,
      profile: [[0.3, 0.05], [0.4, 0.005], [0.72, 0], [0.77, 0.03], [1.8, 0.07], [2.65, 0.13], [H.eave, 0.14], [2.84, 0.19], [H.crown, 0.32]],
      corner: [[0.3, 0.2], [2.7, 0.2], [H.crown, 0.25]], cornerDepth: [[0.3, 0.15], [2.7, 0.15], [H.crown, 0.07]],
      bulge: [[0.3, 0.07], [2.7, 0.05], [H.crown, 0.02]],
      cols: [2, 2, 1, 1], tolerance: 0.05, rows: [0.4, 0.77, 0.98, 1.8, 2.66], roofFrom: 2.8, panes: [],
      layers: [{ mat: "glass", name: "rear window", where: { face: true, y: [1.84, 2.64] }, inside: (q) => Math.abs(q.lat) <= 1.06 - 0.02 * (q.y - 1.84) && q.y >= 1.84 && q.y <= 2.64 }],
      fittings: (m, n) => {
        m.scope("tail lamps", () => {
          for (const s of [-1, 1]) {
            const [a, b] = [Math.min(s * 0.94, s * 1.15), Math.max(s * 0.94, s * 1.15)];
            panel(m, n, "frame", a - 0.008, b + 0.008, 0.785, 1.355, 0.008);
            (["lampRed", "lampGlass", "lampRed", "lampAmber"] as const).forEach((mat, i) => panel(m, n, mat, a, b, 0.795 + i * 0.139, 0.795 + i * 0.139 + 0.131, 0.02));
            n.plate("lampRed", s * 1.02, 2.735, disc(0.05, 10), 0.016, 0.04);
            n.plate("lampRed", s * 0.84, 0.53, rectangle(0.12, 0.075), 0.01, 0.04);
          }
        });
        // three rows of slots each side of the reels' box
        m.scope("slots", () => {
          for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
            const y = 1.575 + i * 0.07;
            panel(m, n, "slot", Math.min(s * 0.5, s * 0.98), Math.max(s * 0.5, s * 0.98), y, y + 0.022, 0.006);
          }
        });
        m.scope("flap", () => {
          const line = (p: readonly Pt[]): void => { for (const q of both(p)) patch(m, n, "seam", toU(n, q), 0.005); };
          line([[0.37, 1.525], [0.92, 1.525], [0.92, 1.535], [0.37, 1.535]]);
          line([[0.37, 1.525], [0.37, 1.538], [0.29, 1.348], [0.3, 1.338]]);
          line([[0, 1.335], [0.3, 1.335], [0.295, 1.347], [0, 1.347]]);
          // the grip's trough and the black latch
          for (const p of both([[0, 1.02], [0.19, 1.02], [0.24, 1.2], [0, 1.2]])) patch(m, n, "crease", toU(n, p), 0.004);
          for (const p of both([[0, 1.03], [0.18, 1.03], [0.225, 1.17], [0, 1.17]])) patch(m, n, "body", toU(n, p), 0.009);
          n.plate("frame", 0.02, 0.87, [[-0.03, -0.07], [0.03, -0.07], [0.02, 0.07], [-0.02, 0.07]], 0.012, 0.03);
          for (const a of [-0.82, -0.5]) n.plate("socket", a, 0.96, rectangle(0.13, 0.11), 0.01, 0.03);
          n.plate("limit", -0.8, 1.31, disc(0.085, 12), 0.01, 0.03);
          n.plate("white", -0.8, 1.31, disc(0.065, 12), 0.014, 0.03);
        });
        // the box the two rope reels turn in
        m.scope("reels", () => {
          for (const s of [-1, 1]) n.plate("reel", s * 0.17, 1.64, disc(0.095, 8), 0.14, 0.1);
          n.plate("reelBox", 0, 1.5, [[-0.33, 0.125], [-0.33, 0], [-0.26, -0.11], [0.26, -0.11], [0.33, 0], [0.33, 0.125]], 0.2, 0.26);
        });
        m.scope("camera hood", () => n.plate("body", 0, 2.725, [[-0.14, -0.05], [0.14, -0.05], [0.11, 0.045], [-0.11, 0.045]], 0.07, 0.1));
        m.scope("number", () => letter(m, n, "signText", l.route[0], 0.62, 1.98, 0.22, 0.008));
      },
    },
  };
}

// --- the sides -------------------------------------------------------------------------

const PANE: PaneStyle = { glass: [1.48, 2.37], inset: 0.02 };
const VENT: PaneStyle = { ...PANE, vent: 2.06, surroundMat: "frame" };
const TALL: PaneStyle = { glass: [1.2, 2.37], inset: 0.02 };
/** The glazing between the black, [from, to, style], metres from the nose. */
const PANES: Record<"left" | "right", ReadonlyArray<readonly [number, number, PaneStyle]>> = {
  left: [[0.5, 1.56, TALL], [1.6, 2.36, PANE], [2.4, 3.7, VENT], [3.74, 5.0, VENT], [5.04, 6.3, VENT], [6.34, 7.55, VENT], [7.59, 8.75, VENT], [8.79, 9.9, VENT], [9.94, 11.05, VENT], [11.09, TAIL - 0.03, PANE]],
  right: [[1.6, 2.1, TALL], [2.13, 3.4, TALL], [5.07, 6.07, VENT], [7.7, 8.58, VENT], [8.62, 9.5, VENT], [11.2, TAIL - 0.03, { ...PANE, glass: [1.33, 2.37] }]],
};

/** The stripe's edge lifted over a wheel: a flare of the arch's colour outside the kit's trim round the opening, up to the sill. */
function wheelFlare(c: CityCtx, sd: number, at: number, mat: string): void {
  const r = 0.48;
  const line: Pt[] = [[-r - 0.12, H.floor + 0.03], ...archOutline({ x: 0, half: r + 0.12, side: r * 1.25, top: r * 2.17 }), [r + 0.12, H.floor + 0.03]];
  const normals = line.slice(1).map((q, i): Pt => { const [dx, dy] = [q[0] - line[i]![0], q[1] - line[i]![1]]; const l = Math.hypot(dx, dy); return [-dy / l, dx / l]; });
  // the line `w` outside the opening, mitred at its corners
  const out = (i: number, w: number): Pt => {
    const [a, b] = [normals[Math.max(0, i - 1)]!, normals[Math.min(normals.length - 1, i)]!];
    const k = w / (1 + a[0] * b[0] + a[1] * b[1]);
    return [at + line[i]![0] + (a[0] + b[0]) * k, line[i]![1] + (a[1] + b[1]) * k];
  };
  // each segment's strip from 4.5 to 13 cm outside it, cut off under the sill
  const quads = normals.map((_, i) => clip([out(i, 0.045), out(i + 1, 0.045), out(i + 1, 0.13), out(i, 0.13)], H.sill - 0.004, -1)).filter((s) => s.length > 2);
  c.d.fit("wheel flares", c.x(at), () => paintSide(c, sd, mat, quads, 0.005));
}

function sides(c: CityCtx, l: Livery): void {
  for (const sd of [-1, 1]) {
    for (const [a, b, style] of PANES[sd > 0 ? "right" : "left"]) c.d.pane(sd, c.x(b), c.x(a), style);
    AXLES.forEach((at, i) => wheelFlare(c, sd, at, i === 0 && l.mark === "dp" ? "stripeFront" : "arch"));
    // the joint behind the front dome, and the three slots round the tail's corner
    onSide(c, "roof joint", "seam", sd, 1.57, 1.582, H.head + 0.01, 2.56, 0.004);
    for (let i = 0; i < 3; i++) onSide(c, "corner slots", "slot", sd, TAIL + 0.03, L - 0.36, 1.575 + i * 0.07, 1.597 + i * 0.07, 0.006);
  }
  // the last pane stands higher on the door side
  onSide(c, "tail panel", "body", 1, DOORS[3][1] + 0.06, TAIL, H.sill, 1.28, 0.005);
  c.d.sideShape(1, "body", [[c.x(TAIL), H.sill], [c.x(DOORS[3][1] + 0.06), H.sill], [c.x(DOORS[3][1] + 0.06), 1.28], [c.x(TAIL), 1.28]]);
  // the side display behind the first door, a lamp over each door
  c.d.fit("side route display", c.x(2.7), () => {
    onSide(c, "side route display", "sign", 1, 2.2, 3.33, 2.13, 2.35, 0.03);
    sideText(c, 1, "signText", `${l.route[0]} ${l.route[1].split(".")[0]}`, 2.77, 2.18, 0.12, 0.075, 0.034);
  });
  for (const [a, b] of DOORS) onSide(c, "door lamps", "rubber", 1, (a + b) / 2 - 0.17, (a + b) / 2 + 0.17, 2.335, 2.385, 0.03);
  for (const sd of [-1, 1]) {
    const at = sd > 0 ? 1.72 : 0.72;
    if (l.mark === "dp") {
      // the operator's letters and arrow on the white corner, by the lamps
      if (sd < 0) c.d.fit("side number", c.x(at), () => sideText(c, sd, "ink", l.number, at, 0.5, 0.13, 0.08, 0.007));
    } else c.d.fit("side number", c.x(at), () => sideText(c, sd, "ink", l.number, at, 0.825, 0.1, 0.06, 0.007));
    if (l.mark === "zlin") {
      const u = sd > 0 ? 5.55 : 5.6;
      if (sd > 0) c.d.fit("side mark", c.x(u), () => paintSide(c, sd, "stripe", bars(ZLIN_MARK, 0.017, 0.9).map((q) => q.map(([a, y]): Pt => [u - sd * a, y + 1.25])), 0.006));
      else c.d.fit("operator's name", c.x(u), () => sideText(c, sd, "stripe", "DOPRAVNI SPOLECNOST ZLIN-OTROKOVICE", u, 0.6, 0.095, 0.05, 0.006));
    }
  }
}

// --- the roof --------------------------------------------------------------------------

const FOOT = 2.84;
const BOARD = { from: 3.7, to: 7.35, top: 3.37 } as const;

/** A box's outline [z, y] about `mid`, its shoulders cut off by `cut`. */
const boxRing = (mid: number, half: number, top: number, cut: number): Ring => [[mid - half, FOOT], [mid + half, FOOT], [mid + half, top - cut], [mid + half - cut, top], [mid - half + cut, top], [mid - half, top - cut]];

function roof(c: CityCtx): void {
  const loft = (group: string, mat: string, stations: ReadonlyArray<readonly [number, Ring]>): void => c.d.fit(group, c.x((stations[0]![0] + stations[stations.length - 1]![0]) / 2), () => {
    for (let i = 0; i + 1 < stations.length; i++) c.m().sweep(mat, "x", stations[i + 1]![1], c.x(stations[i + 1]![0]), stations[i]![1], c.x(stations[i]![0]));
  });
  // the air conditioner over the driver, off the middle
  c.d.roofItem(c.x(1.42), c.x(0.72), -0.7, 0.24, FOOT, 3.08, "ac");
  loft("air conditioning", "ac", [[0.72, boxRing(-0.23, 0.38, 2.93, 0.03)], [0.9, boxRing(-0.23, 0.46, 3.07, 0.09)], [1.3, boxRing(-0.23, 0.46, 3.08, 0.09)], [1.44, boxRing(-0.23, 0.42, 3.0, 0.05)]]);
  c.d.fit("roof hatch", c.x(2.35), () => block(c.m(), "gear", c.x(2.7), c.x(2.0), FOOT - 0.01, 2.97, -0.4, 0.4));
  // the traction container between the boards, its front box standing ahead of them
  c.d.roofItem(c.x(BOARD.to - 0.15), c.x(3.1), -1.1, 1.1, FOOT, 3.34, "pod");
  loft("traction container", "pod", [[3.05, boxRing(0, 0.6, 3.34, 0.04)], [6.0, boxRing(0, 0.6, 3.34, 0.04)]]);
  c.d.fit("container front", c.x(3.05), () => {
    const m = c.m();
    const x = c.x(3.05);
    block(m, "gear", x - 0.02, x + 0.012, 3.05, 3.22, -0.42, 0.1);
    block(m, "socket", x - 0.02, x + 0.016, 3.0, 3.2, 0.26, 0.46);
    for (const s of [-1, 1]) block(m, "gear", c.x(3.68), c.x(3.3), FOOT - 0.01, 3.12, s > 0 ? 0.58 : -0.86, s > 0 ? 0.86 : -0.58);
  });
  // the boards: curved in to their tops, the front end upright, the back one sloping down
  for (const s of [-1, 1]) {
    const ring = (top: number): Ring => {
      const h = top - FOOT;
      return ([[1.2, FOOT], [1.165, FOOT + h * 0.55], [1.09, FOOT + h * 0.9], [1.02, top], [0.97, top], [0.97, FOOT]] as Pt[]).map(([z, y]): [number, number] => [s * z, y]);
    };
    loft("side boards", "pod", [[BOARD.from, ring(3.2)], [BOARD.from + 0.1, ring(3.34)], [BOARD.from + 0.25, ring(BOARD.top)], [6.95, ring(BOARD.top)], [7.1, ring(3.3)], [BOARD.to, ring(2.93)]]);
  }
  // behind the poles: the vent's hump, then the resistors' rack
  loft("vent", "pod", [[7.85, boxRing(0, 0.24, 2.95, 0.03)], [8.02, boxRing(0, 0.34, 3.06, 0.06)], [8.3, boxRing(0, 0.34, 3.06, 0.06)], [8.5, boxRing(0, 0.24, 2.95, 0.03)]]);
  c.d.roofItem(c.x(10.55), c.x(9.35), -0.6, 0.6, FOOT, 3.08, "resistor");
  c.d.fit("resistors", c.x(9.95), () => {
    const m = c.m();
    block(m, "resistor", c.x(10.55), c.x(9.35), 2.98, 3.09, -0.6, 0.6);
    for (const u of [9.45, 10.45]) for (const s of [-1, 1]) block(m, "gear", c.x(u) - 0.03, c.x(u) + 0.03, FOOT - 0.01, 2.99, s * 0.5 - 0.03, s * 0.5 + 0.03);
    for (let i = 0; i < 5; i++) block(m, "gear", c.x(9.55 + i * 0.2) - 0.02, c.x(9.55 + i * 0.2) + 0.02, 3.08, 3.105, -0.56, 0.56);
  });
}

/** The poles' gear between the boards: a base, a turntable and springs to each pole. */
function poleGear(c: CityCtx): void {
  const { at, hinge } = POLES;
  c.d.fit("pole base", c.x(at), () => {
    const m = c.m();
    const x = c.x(at);
    block(m, "gear", x - 0.4, x + 0.42, FOOT - 0.01, 3.14, -0.6, 0.6);
    for (const s of [-1, 1]) {
      const z = s * 0.3;
      block(m, "gear", x - 0.1, x + 0.1, 3.12, hinge - 0.045, z - 0.09, z + 0.09);
      for (const k of [-1, 1]) m.rod("gear", [x + 0.24, hinge - 0.1, z + k * 0.13], [x - 0.62, hinge - 0.01, z + k * 0.13], 0.03, 4);
      m.rod("gear", [x - 0.6, hinge - 0.012, z - 0.16], [x - 0.6, hinge - 0.012, z + 0.16], 0.022, 4);
      m.rod("gear", [x + 0.22, hinge - 0.1, z - 0.16], [x + 0.22, hinge - 0.1, z + 0.16], 0.022, 4);
    }
  });
  // the rail round the tail the lowered poles are tied to
  c.d.fit("pole rail", c.x(11.3), () => {
    const m = c.m();
    const [x0, x1, y] = [c.x(10.85), c.x(11.72), 3.24];
    for (const s of [-1, 1]) {
      const z = s * 0.72;
      m.rod("rail", [x0, 2.84, z], [x0 - 0.06, y, z], 0.02, 4);
      m.rod("rail", [x1, 2.84, z], [x1, y - 0.03, z], 0.02, 4);
      m.rod("rail", [x0 - 0.05, y, z], [x1 - 0.01, y - 0.03, z], 0.02, 4);
    }
    m.rod("rail", [x1, y - 0.03, -0.72], [x1, y - 0.03, 0.72], 0.02, 4);
  });
}

/** The mirrors: a bracket from the roof's corner, an arm bent forward, and a tall two-part head hanging from it. */
function mirrors(c: CityCtx): void {
  c.d.fit("mirrors", c.nose, () => {
    const m = c.m();
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const [za, zb] = s > 0 ? [1.13, 1.33] : [-1.33, -1.13];
      block(m, "frame", c.x(0.52), c.x(0.38), 2.53, 2.66, s > 0 ? 1.18 : -1.27, s > 0 ? 1.27 : -1.18);
      const line: Array<readonly [number, number, number]> = [[0.42, 2.63, 1.24], [0.08, 2.66, 1.25], [0.0, 2.58, 1.24], [0.0, 2.48, 1.24]];
      for (let i = 0; i + 1 < line.length; i++) m.rod("frame", [c.x(line[i]![0]), line[i]![1], s * line[i]![2]], [c.x(line[i + 1]![0]), line[i + 1]![1], s * line[i + 1]![2]], 0.018, 4);
      const x = c.x(0);
      block(m, "frame", x - 0.04, x + 0.07, 2.18, 2.5, za, zb);
      block(m, "rubber", x - 0.04, x + 0.055, 2.0, 2.165, za + 0.008, zb - 0.008);
      block(m, "glass", x - 0.052, x - 0.035, 2.02, 2.47, za + 0.018, zb - 0.018);
    });
  });
}

// --- the whole -------------------------------------------------------------------------

/** What the 30Tr sets over the kit's low-floor city bus (worldBuses2.ts skoda30trSpec). */
export function skoda30trShape(livery: string): Partial<WorldBusSpec> {
  const l = LIVERIES[livery]!;
  const door: DoorStyle = { bottom: 0.33, top: 2.31, leafMat: "frame", panes: [[0.44, 2.22]], leaves: 2 };
  const dark = l.colours.skirt!.replace(/[0-9a-f]{2}/g, (h) => Math.round(parseInt(h, 16) * 0.7).toString(16).padStart(2, "0"));
  return {
    length: L, width: SKODA30.width, height: H.crown, floor: H.floor, belt: H.sill, eave: H.eave, tumble: 0.045, roofEdge: 0.17,
    axles: [{ at: AXLES[0] }, { at: AXLES[1], drive: true }], wheelRadius: 0.48,
    front: { from: 1.1, rake: 0.2, chamfer: [0.25, 0.25] }, rear: { from: 1.8, rake: 0.1, chamfer: [0.18, 0.18] },
    livery: { ...COMMON, skirtDark: dark, ...l.colours, archTrim: l.colours.arch!, reelBox: l.colours.body! },
    paint: [
      [-1, L + 1, H.floor, H.skirt, "skirt"], [0.4, 3.6, H.skirt, H.sill, "stripeFront"], [3.6, L + 1, H.skirt, H.sill, "stripe"],
      [0.3, 0.42, H.screen, H.head, "pillar"], [0.42, TAIL, H.sill, H.head, "band"],
    ],
    pane: PANE, windows: [], door, doors: DOORS.map(([a, b]) => [a, b] as const),
    screen: { y0: 1.2, y1: 2.66, half: 1.18 }, back: { window: [1.84, 2.64, 1.05], lamps: 0.79 },
    trolley: { ...POLES, tip: "tip" },
    detail: true, displays: false, mirrors: "none",
    faces: { front: front(l), rear: rear(l) },
    extras: (c) => { sides(c, l); roof(c); poleGear(c); mirrors(c); },
  };
}
