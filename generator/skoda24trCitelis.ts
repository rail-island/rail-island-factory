// The Skoda 24Tr with the Irisbus Citelis 12M's body (docs/models/recognisable-buses.md): the trolleybus
// Skoda Electric built from the end of 2005 to 2014, after the first 22 on the Citybus (skoda24tr.ts).
// The Citelis's ends, windows and doors (irisbusCitelis.ts) with the Skoda badge on a bare bumper, and two
// roofs: the 1A's boxy traction container behind an air conditioner, as on the Citybus one, and the 1B's
// hood over the whole roof, rising from over the windscreen like the articulated 25Tr's (skoda25tr.ts),
// with the poles in a well ahead of a gap across it, wide on Plzen's. Measured on the photographs in
// assets/skoda-24tr-citelis/. Heights are metres above the road, u metres from the nose.

import type { Ring } from "./meshBuilder.ts";
import type { Pt } from "./cabNose.ts";
import type { CityCtx } from "./cityBuses.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";
import { onSide } from "./citybus.ts";
import { sideText } from "./busSideText.ts";
import { CITELIS_PAINT, citelisExtras, citelisFront, citelisRear, type CitelisDress } from "./irisbusCitelis.ts";
import { POLES as POLES_1A, ZLIN_MARK, bars, paintSide, poleGear as poleGear1A, roof as roof1A } from "./skoda24tr.ts";
import { COMMON, FOOT, HALF, LIVERIES as SKODA25, cornerLouvres, frontMarks, hood, rearMarks, seam, shoulder, type Livery } from "./skoda25tr.ts";
import { block } from "./vehicleParts.ts";

const LENGTH = 11.99;

export type Skoda24Version = "1a" | "1b";

// --- the liveries ----------------------------------------------------------------------

/** A livery, with the running number each version carried; `module` is the tail's and its corners' colour; `gap` the 1B hood's, metres from the nose. */
type Livery24 = Omit<Livery, "number"> & { numbers: Record<Skoda24Version, string>; gap?: readonly [number, number] };

const LIVERIES: Record<string, Livery24> = {
  zlin: { ...SKODA25.zlin!, colours: { ...SKODA25.zlin!.colours, module: "#f6a81f" }, route: "10 MALENOVICE", numbers: { "1a": "214", "1b": "220" } },
  plzen: { ...SKODA25.plzen!, colours: { ...SKODA25.plzen!.colours, module: "#eff0ec" }, route: "16 BORY", numbers: { "1a": "509", "1b": "511" }, gap: [6.6, 8.1] },
  // white over blue under a yellow roof, the tail and the strip between the lamps yellow too
  teplice: { colours: { body: "#f3f4f1", skirt: "#2338a0", skirtDark: "#182770", stripe: "#f2cf1d", edge: "#f5d80f", rail: "#f5d80f", pod: "#f5d80f", module: "#f5d80f", ink: "#1a1c22" }, route: "3 RETENICE", numbers: { "1a": "167", "1b": "171" } },
};

export const SKODA24_CITELIS_LIVERIES: ReadonlyArray<[string, string]> = [["zlin", "DSZO Zl\u00edn"], ["plzen", "PMDP Plze\u0148"], ["teplice", "Arriva Teplice"]];

// --- the sides -------------------------------------------------------------------------

function sideMarks(c: CityCtx, sd: number, l: Livery): void {
  onSide(c, "roof rail", "rail", sd, 0.55, LENGTH - 0.9, 2.825, 2.862, 0.02);
  if (sd > 0) {
    cornerLouvres(c, LENGTH);
    for (let i = 0; i < 7; i++) onSide(c, "corner louvres", "grille", sd, LENGTH - 0.74, LENGTH - 0.42, 1.04 + i * 0.085, 1.075 + i * 0.085, 0.01);
  }
  // Plzen's on a yellow plate over the front wheel, clear of the arch
  const at = l.plated ? (sd > 0 ? 3.3 : 2.75) : sd > 0 ? 2.12 : 0.95;
  if (l.plated) onSide(c, "side number", "plateYellow", sd, at - 0.17, at + 0.17, 1.1, 1.24, 0.005);
  c.d.fit("side number", c.x(at), () => sideText(c, sd, l.plated ? "black" : "ink", l.number, at, l.plated ? 1.12 : sd > 0 ? 1.12 : 1.06, 0.1, 0.06, l.plated ? 0.011 : 0.007));
  const u = sd > 0 ? 4.1 : 5.7;
  if (l.mark === "zlin") c.d.fit("side mark", c.x(u), () => paintSide(c, sd, "ink", bars(ZLIN_MARK, 0.017, 1.1).map((q) => q.map(([a, y]): Pt => [u - sd * a, y + 1.07])), 0.006));
}

// --- the 1B's roof ---------------------------------------------------------------------

/** Where the 1B's poles turn: metres from the nose, and above the road. */
const POLES_1B = { at: 5.75, hinge: 3.53 } as const;
const TOP = 3.46;
/** The well the poles stand in between the front hood's side boards; behind it a gap, then the rear hood. */
const WELL = 5.0;
const GAP = [6.22, 6.7] as const;
const TAIL = LENGTH - 0.66;

function roof1B(c: CityCtx, gap: readonly [number, number]): void {
  // the dome over the windscreen, then level to the well
  hood(c, "front hood", [[0.42, 1.12, 3.02], [0.5, 1.14, 3.1], [0.8, 1.14, 3.24], [1.3, 1.16, 3.37], [2.1, HALF, TOP], [WELL, HALF, TOP]], [0.9, WELL], TOP);
  for (const u of [2.5, 4.0]) seam(c, u, TOP);
  c.d.roofItem(c.x(gap[0]), c.x(WELL), -HALF + 0.06, HALF - 0.06, FOOT, TOP - 0.1, "pod");
  for (const s of [-1, 1]) c.d.fit("well boards", c.x((WELL + gap[0]) / 2), () => {
    const ring: Ring = ([...shoulder(HALF, TOP).slice(0, 4), [HALF - 0.24, FOOT + 0.45], [HALF - 0.24, FOOT]] as Pt[]).map(([z, y]) => [s * z, y]);
    c.m().sweep("pod", "x", ring, c.x(gap[0]), ring, c.x(WELL - 0.01));
  });
  // the rear hood, rounded down to the tail
  const [r0, r1] = [gap[1], TAIL];
  hood(c, "rear hood", [[r0, HALF, TOP - 0.03], [r1 - 1.0, HALF, TOP - 0.03], [r1 - 0.35, 1.16, TOP - 0.12], [r1, 1.13, 3.12]], [r0, r1 - 0.2], TOP - 0.03);
  for (const u of [9.6]) seam(c, u, TOP - 0.03);
  // the brake resistor lies in the gap, where that is wide enough to show it
  if (gap[1] - gap[0] > 1) c.d.fit("brake resistor", c.x((gap[0] + gap[1]) / 2), () => block(c.m(), "resistor", c.x(gap[1] - 0.25), c.x(gap[0] + 0.25), FOOT, 3.16, -0.5, 0.5));
}

/** The poles' gear in the well, and the hooks they are tied under. */
function poleGear1B(c: CityCtx): void {
  const { at, hinge } = POLES_1B;
  c.d.fit("pole base", c.x(at), () => {
    const m = c.m();
    const x = c.x(at);
    block(m, "gear", x - 0.4, x + 0.42, 2.94, 3.2, -0.62, 0.62);
    for (const s of [-1, 1]) {
      const z = s * 0.3;
      block(m, "gear", x - 0.1, x + 0.1, 3.18, hinge - 0.045, z - 0.09, z + 0.09);
      for (const k of [-1, 1]) m.rod("gear", [x + 0.24, hinge - 0.1, z + k * 0.13], [x - 0.6, hinge - 0.01, z + k * 0.13], 0.03, 4);
      m.rod("gear", [x - 0.58, hinge - 0.012, z - 0.16], [x - 0.58, hinge - 0.012, z + 0.16], 0.022, 4);
      m.rod("gear", [x + 0.22, hinge - 0.1, z - 0.16], [x + 0.22, hinge - 0.1, z + 0.16], 0.022, 4);
    }
  });
  const xh = c.x(10.9);
  c.d.fit("pole hooks", xh, () => {
    for (const s of [-1, 1]) {
      const pts: Pt[] = [[0.44, 3.25], [0.44, 3.72], [0.2, 3.76]];
      for (let i = 0; i + 1 < pts.length; i++) c.m().rod("frameSilver", [xh, pts[i]![1], s * pts[i]![0]], [xh, pts[i + 1]![1], s * pts[i + 1]![0]], 0.016, 4);
    }
  });
}

// --- the whole -------------------------------------------------------------------------

/** What the Citelis-bodied 24Tr sets over the Citelis 12M (worldBuses2.ts skoda24trCitelisSpec). */
export function skoda24trCitelisShape(version: Skoda24Version, livery: string): Partial<WorldBusSpec> {
  const { numbers, gap = GAP, ...rest } = LIVERIES[livery]!;
  const l: Livery = { ...rest, number: numbers[version] };
  const old = version === "1a";
  const own: CitelisDress = {
    route: l.route, lampSides: 10,
    front: (m, n) => frontMarks(m, n, l), rear: (m, n) => rearMarks(m, n, l), side: (c, sd) => sideMarks(c, sd, l),
    roof: (c) => { if (old) { roof1A(c, 0.12); poleGear1A(c); } else { roof1B(c, gap); poleGear1B(c); } },
  };
  const [front, rear] = [citelisFront(own), citelisRear(own)];
  // the rows within a straight stretch of the profile left out
  const thin = (rows: readonly number[], drop: number): number[] => rows.filter((y) => y !== drop);
  return {
    livery: { ...COMMON, ac: "#eef0ee", ...l.colours },
    // no stripe along the side; the tail's corners in a colour of their own
    paint: [...CITELIS_PAINT(LENGTH)!.filter((p) => p[4] !== "stripe"), [LENGTH - 0.8, LENGTH + 1, 0.8, 2.2, "module"]],
    trolley: { ...(old ? POLES_1A : POLES_1B), tip: "tip" },
    faces: { front: { ...front, face: { ...front.face, rows: thin(front.face.rows!, 2.0) } }, rear: { ...rear, face: { ...rear.face, rows: thin(rear.face.rows!, 1.5) }, bands: rear.bands.map(([a, b, mat]) => [a, b, mat === "body" ? "module" : mat] as const) } },
    extras: (c, s) => {
      citelisExtras(c, s, { long: false, cng: false, own });
      // the distant model's tail
      c.d.endPaint(-1, 0.67, 2.2, "module");
    },
  };
}
