// The open hopper wagons transferred from vlakosimdb (listed with the other
// freight wagons in freightWagons.ts): the older Wap (the CSD name of the Falls type); the
// Faccs ballast hopper and the Falls coal hopper are re-exported from their own modules,
// faccsHopper.ts and fallsHopper.ts. The Wap's body is the JT7 clip solid of its XML
// `base` shapes (freightWagonParts.ts clipSolid), open at the top over an
// inner tub, and its loads -- a heap of coal, iron ore, grain, stone or sand -- are hidden
// load parts on the tub's floor (loadKit.ts, docs/models/loads.md). Source coordinates as in freightWagons.ts. See docs/models/freight-wagons.md.

import { type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { WAGON_PALETTE, Wagon } from "./wagonParts.ts";
import { blockPart, clipShell, drawGearLod, freightWagonLod, roofBoxPart, wagonBogies } from "./lodSteam.ts";
import { FREIGHT_NUMBERS, clipSolid, numberLines, type Clip, type Pt } from "./freightWagonParts.ts";
import { BULK_LOOKS, LOAD_PALETTE, bulkLoads, loadLodPart } from "./loadKit.ts";

const sideName = (s: number) => (s > 0 ? "right side" : "left side");
const endName = (e: number) => (e > 0 ? "front end" : "rear end");

const lerp = (pts: Pt[], x: number): number => {
  if (x <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const [xa, ya] = pts[i - 1]!;
    const [xb, yb] = pts[i]!;
    if (x <= xb) return ya + ((x - xa) / (xb - xa)) * (yb - ya);
  }
  return pts[pts.length - 1]![1];
};

/** The hoppers' shared materials; a livery adds `upper`, `lower`, `shade` and `frame`. */
const HOPPER_PALETTE: Record<string, MaterialSpec> = {
  ballast: { color: "#6f6c66", roughness: 0.95 },
  ballastDark: { color: "#4a4844", roughness: 0.95 },
  coal: { color: "#1e1d22", roughness: 0.95 },
  ink: { color: "#141414", roughness: 0.6 },
  yellowInk: { color: "#e8e000", roughness: 0.5 },
  handrail: { color: "#d8c838", roughness: 0.5 },
  steelwork: { color: "#3a3a3c", roughness: 0.7 },
  inside: { color: "#3b3631", roughness: 0.9 },
  ...LOAD_PALETTE,
};

/** A livery of a hopper: its parameter value, title, vlakosimdb folder and paints. */
export interface HopperLivery {
  value: string;
  title: string;
  source: string;
  paint: Record<string, MaterialSpec>;
}

/** An open-topped body: the faces of `clip` but its top, which the load fills. */
function openTop(c: Wagon, mat: string, clip: Clip): void {
  clipSolid(c, mat, clip, (n) => n[1] < 0.999);
}

/** An open top's inner tub: where the top's opening and the tub run. */
interface Tub {
  /** The opening in the body's top: source x0..x1, half width, at height y. */
  top: readonly [number, number, number, number];
  /** The tub: source x0..x1, half width, its floor's height (below the top). */
  tub: readonly [number, number, number, number];
}

/**
 * What an empty hopper shows through its open top: the rim from the opening in
 * to the tub (facing up), the tub's walls facing in and its floor facing up --
 * so the hollow body is never seen into. The loads stand on that floor.
 */
function hopperTub(c: Wagon, mat: string, rimMat: string, t: Tub): void {
  const m = c.m;
  const [a0, a1, ah, y] = t.top;
  const [b0, b1, bh, f] = t.tub;
  const P = (x: number, yy: number, z: number): Vec3 => [c.X(x), yy, z];
  // the rim 6 mm under the opening's edge, so a heap's flat edge facets never lie on it
  const r = y - 0.006;
  m.scope("rim", () => {
    m.facets(rimMat, [P(a0, r, -ah), P(a1, r, -ah), P(b1, r, -bh), P(a0, r, -ah), P(b1, r, -bh), P(b0, r, -bh)], [0, 1, 0]);
    m.facets(rimMat, [P(a0, r, ah), P(b0, r, bh), P(b1, r, bh), P(a0, r, ah), P(b1, r, bh), P(a1, r, ah)], [0, 1, 0]);
    m.facets(rimMat, [P(a0, r, -ah), P(b0, r, -bh), P(b0, r, bh), P(a0, r, -ah), P(b0, r, bh), P(a0, r, ah)], [0, 1, 0]);
    m.facets(rimMat, [P(a1, r, -ah), P(a1, r, ah), P(b1, r, bh), P(a1, r, -ah), P(b1, r, bh), P(b1, r, -bh)], [0, 1, 0]);
  });
  m.scope("tub", () => {
    for (const s of [-1, 1]) m.facets(mat, [P(b0, f, s * bh), P(b1, f, s * bh), P(b1, r, s * bh), P(b0, f, s * bh), P(b1, r, s * bh), P(b0, r, s * bh)], [0, 0, -s]);
    for (const [x, s] of [[b0, 1], [b1, -1]] as const) m.facets(mat, [P(x, f, -bh), P(x, f, bh), P(x, r, bh), P(x, f, -bh), P(x, r, bh), P(x, r, -bh)], [s, 0, 0]);
    m.facets(mat, [P(b0, f, -bh), P(b1, f, -bh), P(b1, f, bh), P(b0, f, -bh), P(b1, f, bh), P(b0, f, bh)], [0, 1, 0]);
  });
}

/** A hopper LOD's loads: a hipped roof box per bulk look over the opening, pivoted on the tub's floor. */
function hopperLodLoads(C: number, t: Tub, rise: number, optional?: number) {
  const [x0, x1, half, f] = t.tub;
  return BULK_LOOKS.map((look) => loadLodPart(look.commodities, f, roofBoxPart(C, look.mat, x0, x1, half, half * 0.4, t.top[3], t.top[3] + rise, optional)));
}

// --- the Faccs ballast hopper: its own module, drawn from photographs --------------------

export { FACCS_LIVERIES, FACCS_PARAMS, faccsHopperWagon, faccsHopperWagonLod } from "./faccsHopper.ts";

// --- the Falls coal hopper: its own module, drawn from photographs ------------------------

export { FALLS_LIVERIES, FALLS_PARAMS, fallsHopperWagon, fallsHopperWagonLod } from "./fallsHopper.ts";

// --- the Wap -----------------------------------------------------------------------

const WAP_PALETTE: Record<string, MaterialSpec> = {
  ...HOPPER_PALETTE,
  upper: { color: "#b9c0a0", roughness: 0.65 },
  shade: { color: "#6f7a6f", roughness: 0.7 },
  lower: { color: "#a3a68b", roughness: 0.65 },
  frame: { color: "#33363a", roughness: 0.8 },
  letter2: { color: "#ecece4", roughness: 0.6 },
};

/** The Wap body: the lower box and the upper bulge (XML `base`). */
const WAP_LOWER: Clip = {
  section: [[-1.4, 1.2], [-1.4, 3.0], [1.4, 3.0], [1.4, 1.2], [1.2, 0.8], [-1.2, 0.8]],
  elevation: [[1.4, 0.8], [12.8, 0.8], [12.8, 3.0], [1.4, 3.0]],
};
const WAP_UPPER: Clip = {
  section: [[1.4, 3.0], [1.5, 3.2], [1.5, 3.4], [1.4, 3.7], [1.1, 4.1], [-1.1, 4.1], [-1.4, 3.7], [-1.5, 3.4], [-1.5, 3.2], [-1.4, 3.0]],
  elevation: [[0.9, 3.5], [1.4, 3.0], [12.8, 3.0], [13.3, 3.5], [13.3, 4.1], [0.9, 4.1]],
};

/** The Wap's open top over x 0.9..13.3, |z| 1.1 at 4.1 m, and its tub down to 3.1 m. */
const WAP_TUB: Tub = { top: [0.9, 13.3, 1.1, 4.1], tub: [1.4, 12.8, 1.05, 3.1] };

/** The Wap self-discharging hopper (vlakosimdb n_wap-full#2), its loads hidden load parts. */
export function wapHopperWagon(): MeshBuilder {
  const c = new Wagon(WAP_PALETTE, 6.75);
  const m = c.m;
  m.scope("body", () => {
    m.scope("lower", () => clipSolid(c, "lower", WAP_LOWER));
    m.scope("upper", () => openTop(c, "upper", WAP_UPPER));
    // the side flaps (XML `door` 1.4..6.8 and 7.4..12.8, 0.8..2.7 m, 0.1 m proud) and the post between them
    for (const s of [-1, 1])
      m.scope(`${sideName(s)} flaps`, () => {
        ([[1.5, 6.75], [7.45, 12.7]] as Pt[]).forEach(([x0, x1], i) => m.scope(`flap ${i + 1}`, () => c.sideBox("lower", s, x0, x1, 1.2, 2.6, 1.4, 1.5)));
        m.scope("post", () => c.sideBox("shade", s, 6.8, 7.4, 0.9, 3.0, 1.4, 1.48));
        m.scope("rail", () => c.sideBox("shade", s, 1.4, 12.8, 2.95, 3.02, 1.4, 1.46));
      });
    hopperTub(c, "inside", "upper", WAP_TUB);
    // the loads heaped above the rim (XML `load`: up to 4.5 m), on the tub's floor
    bulkLoads(m, [c.X(7.1), WAP_TUB.tub[3], 0], (mat) => m.scope("heap", () => {
      const elev: Pt[] = [[1.4, 4.1], [3.2, 4.5], [5.2, 4.1], [6.1, 4.4], [9.1, 4.5], [12.8, 4.1]];
      const sect: Pt[] = [[-1.1, 4.1], [-0.9, 4.1], [-0.1, 4.5], [0.5, 4.4], [0.9, 4.1], [1.1, 4.1]];
      c.heap(mat, 0.9, 13.3, 1.1, 24, 8, (x, z) => Math.max(4.1, Math.min(lerp(elev, x), lerp(sect, z))));
    }));
  });
  m.scope("underframe", () => {
    m.scope("frame", () => c.box("frame", 0.5, 13.0, 0.78, 1.2, -1.3, 1.3));
  });
  // the brake platform at the -x end (XML `front` 0.5..1.4) with its railing and the ladder (`ladder`)
  m.scope("brake platform", () => {
    c.box("frame", 0.5, 1.4, 1.2, 1.3, -1.4, 1.4);
    for (const s of [-1, 1]) {
      c.sideBox("shade", s, 0.5, 0.6, 1.3, 2.3, 1.3, 1.4);
      c.sideBox("shade", s, 0.5, 0.6, 1.8, 1.9, 0.5, 1.3);
    }
    c.box("shade", 0.5, 0.6, 2.2, 2.3, -1.3, 1.3);
    for (const z of [-0.25, 0.25]) c.sideSweep("shade", [[0.5, 1.3], [0.6, 1.3], [0.9, 4.0], [0.8, 4.0]], z - 0.05, z + 0.05);
    for (const y of [1.85, 2.45, 3.05, 3.65]) {
      const x = 0.55 + ((y - 1.3) / 2.7) * 0.3;
      c.box("shade", x, x + 0.06, y, y + 0.06, -0.2, 0.2);
    }
  });
  for (const s of [1, -1])
    m.scope(`${sideName(s)} number`, () => c.letters(s, 1.506, s > 0 ? 2.8 : 10.7, numberLines(FREIGHT_NUMBERS.wap.number, "\u010cSD", 1.6, 0.09), "letter2"));
  for (const e of [-1, 1])
    m.scope(endName(e), () => (e < 0 ? c.drawGear(-1, 0, 0.5, 0.6, 0.8, 1.2, 1.4, "frame") : c.drawGear(1, 13.5, 13.0, 12.8, 0.8, 1.2, 1.4, "frame")));
  m.scope("running gear", () => {
    m.scope("bogie 1", () => c.freightBogie(3.55, 2.0));
    m.scope("bogie 2", () => c.freightBogie(10.65, 2.0));
  });
  return m;
}


/** The Wap from afar (lodSteam.ts): the lower box and upper bulge, the loads heaped above the rim, the brake platform and bogies. */
export function wapHopperWagonLod(): MeshBuilder {
  const C = 6.75;
  // the post between the side flaps
  const shells = [{ ...clipShell(C, [WAP_LOWER, WAP_UPPER], [[0.8, 3.0, "lower"], [3.0, 4.1, "upper"]], { roof: "inside" }), sideWindows: [{ u: [6.8 - C, 7.4 - C] as const, y: [0.9, 3.0] as const, mat: "shade", optional: 35 }] }];
  const parts = [
    blockPart(C, "shade", 0.5, 1.4, 1.2, 1.3, 1.4, 15),
    drawGearLod(C, [[0.5, 0.6], [12.8, 13.0]], 0.8, 1.2, 1.4, "frame"),
    wagonBogies(C, [[3.55, 2.0], [10.65, 2.0]], 0.8),
  ];
  // the heaps above the rim, hidden load parts
  parts.push(...hopperLodLoads(C, WAP_TUB, 0.4));
  return freightWagonLod({ palette: { ...WAGON_PALETTE, ...WAP_PALETTE }, shells, parts });
}
