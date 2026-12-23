// The product tanker: the 50,000 dwt type of Onomichi Dockyard, 182.5 x 32.2 m, built 2010-2011, drawn from photographs
// of the sister ships (assets/ship-product-tanker/). The red and the navy paint are photographed on two of them; no
// photograph of a green one was found. The ship carries no name, port, number or mark of a company.
//
// Metres from the stern (u), over the keel (y) and to starboard (z). Measured by one fit of seven photographs (cameras and
// some 20 shared points; the length, the beam and the 19 m depth given), good to about 0.3 m:
//   transom 13.2 m wide, its lower corners at y 14.9 and its foot at 11; side deck at 19, from u 125 rising to 21.2;
//   stem upright at u 175 to a knuckle at y 16.1, over it flared 8 m forward; a bulwark 1 m high from a step at u 166;
//   anchors in round bolsters 4.2 m across at u 171.5, y 17.9;
//   house front at u 34.5, half-width 11.75, its after wall at u 13, the engine casing (half-width 5) to u 4.3;
//   decks at y 22.5 (a platform out to the ship's sides, u 25 - 39.5), 25.2, 28.1, 31.1; bridge wings to z 16.1 with
//   their bulwark at 32.4; wheelhouse half-width 7.4, u 18 - 33.3, roof 34.2;
//   funnel u 12.9 - 19 at its foot, to y 38, pipes to 40.6; radar mast at u 27.5, platform 42.4, top 47.4;
//   hose crane at u 83, its jib aft on a rest at u 61, y 26.8; deck tanks u 107.5 - 117.5 on both sides with a light mast on
//   each (top 28.7); a post at u 145; the foremast's two legs at u 168.3, platforms at 30.5 and 32.2, top 34.3.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { lerpTable, shipLod, worldShip, type HullForm, type HullSection, type Item, type ShipSpec } from "./hullKit.ts";
import { liveryParam, pick } from "./worldShips.ts";

const L = 183;
const HB = 16.1;
const DECK = 19;
const SHEER = 2.2;
const DRAFT = 12;
/** The knuckle of the bow, the stem's foot and the deck's end. */
const KNUCKLE = 16.1;

const at = (u: number, y: number, z: number): Vec3 => [u - L / 2, y, z];
const spread = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / Math.max(1, n - 1));

export const PRODUCT_PARAMS: readonly ParamSpec[] = [/* @__PURE__ */ liveryParam(["red", "Red"], ["navy", "Navy"], ["green", "Green"])];

const LIVERIES: Record<string, Record<string, string>> = {
  red: { hull: "#b83a33", bottom: "#36445c", deck: "#8a3f37", gear: "#93403a", crane: "#a8483f", rail: "#a5524a", house: "#efece3", roof: "#d9d3c7", funnel: "#ece8de", cap: "#ece8de", band: "#2c5a94", eaves: "#efece3", boat: "#dd8262", mast: "#efece3", foremast: "#8f3f3a" },
  navy: { hull: "#242c3d", bottom: "#83323a", deck: "#3a6b50", gear: "#2f6f50", crane: "#dfe1dc", rail: "#cfd3cc", house: "#efefeb", roof: "#c9cfc8", funnel: "#c49a3c", cap: "#20242c", band: "#c49a3c", eaves: "#d8402f", boat: "#dd6a2c", mast: "#ecece8", foremast: "#2c5f49" },
  green: { hull: "#2f5a3e", bottom: "#8f2a22", deck: "#6d7672", gear: "#969d9b", crane: "#cfd3d1", rail: "#b9bfbc", house: "#f0eee6", roof: "#cfcfc6", funnel: "#2f5a3e", cap: "#1f2326", band: "#2f5a3e", eaves: "#f0eee6", boat: "#dd6a2c", mast: "#f0eee6", foremast: "#969d9b" },
};
// --- triangles ---------------------------------------------------------------------

/** Triangles in their own winding, drawn as few source-tree leaves. */
class Skin {
  private readonly p: Vec3[] = [];
  private readonly n: Vec3[] = [];
  tri(a: Vec3, b: Vec3, c: Vec3): void {
    const u: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const w: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(w[0], w[1], w[2]);
    if (len < 1e-7) return;
    this.p.push(a, b, c);
    this.n.push([w[0] / len, w[1] / len, w[2] / len]);
  }
  /** a, b, c, d in order round the quad; `flip` turns it over. */
  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, flip = false): void {
    if (flip) {
      this.tri(a, c, b);
      this.tri(a, d, c);
    } else {
      this.tri(a, b, c);
      this.tri(a, c, d);
    }
  }
  draw(m: MeshBuilder, mat: string): void {
    // one leaf per main direction: every triangle under the axis it looks along most
    const dirs: Vec3[] = [[0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0]];
    const side = this.n.map((n) => {
      let best = 0;
      let top = -2;
      dirs.forEach((e, k) => {
        const v = n[0] * e[0] + n[1] * e[1] + n[2] * e[2];
        if (v > top + 1e-9) { top = v; best = k; }
      });
      return best;
    });
    dirs.forEach((d, k) => {
      const pts: Vec3[] = [];
      side.forEach((b, i) => {
        if (b === k) pts.push(this.p[i * 3]!, this.p[i * 3 + 1]!, this.p[i * 3 + 2]!);
      });
      if (pts.length) m.facets(mat, pts, d);
    });
  }
}

/** A closed box, underside included: u, y, z spans. */
function solid(m: MeshBuilder, mat: string, u0: number, u1: number, y0: number, y1: number, z0: number, z1: number): void {
  m.sweep(mat, "x", [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], u0 - L / 2, [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], u1 - L / 2);
}

/** A box standing on something: no underside. */
function block(m: MeshBuilder, mat: string, u0: number, u1: number, y0: number, y1: number, z0: number, z1: number, top = true): void {
  m.box(mat, (u0 + u1) / 2 - L / 2, (z0 + z1) / 2, u1 - u0, z1 - z0, y0, y1, 0, top);
}

function bar(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, r: number, n = 5, ends = false): void {
  m.rod(mat, at(a[0], a[1], a[2]), at(b[0], b[1], b[2]), r, n, ends);
}

/** An upright post, r0 at its foot and r1 at its head. */
function post(m: MeshBuilder, mat: string, u: number, z: number, y0: number, y1: number, r0: number, r1 = r0, n = 8, top = true): void {
  const ring = (r: number): Ring => Array.from({ length: n }, (_, k): [number, number] => {
    const a = -((k + 0.5) / n) * Math.PI * 2;
    return [u - L / 2 + Math.cos(a) * r, z + Math.sin(a) * r];
  });
  m.loft(mat, ring(r0), y0, ring(r1), y1, top);
}

/** A railing along a line of (u, z) at height y: two bars seen from both sides, posts at every point and `pitch` between. */
function rail(m: MeshBuilder, line: ReadonlyArray<readonly [number, number]>, y: number, mat = "house", h = 1.05, pitch = 2.6): void {
  const skin = new Skin();
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!;
    const b = line[i + 1]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nu = (-(b[1] - a[1]) / len) * 0.04;
    const nz = ((b[0] - a[0]) / len) * 0.04;
    for (const v of [h, h * 0.52]) {
      for (const s of [1, -1]) {
        const p = (q: readonly [number, number], dy: number): Vec3 => at(q[0] + nu * s, y + v + dy, q[1] + nz * s);
        skin.quad(p(a, -0.07), p(b, -0.07), p(b, 0), p(a, 0), s < 0);
      }
    }
    const n = Math.max(1, Math.round(len / pitch));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const pu = a[0] + ((b[0] - a[0]) * k) / n;
      const pz = a[1] + ((b[1] - a[1]) * k) / n;
      block(m, mat, pu - 0.03, pu + 0.03, y - 0.02, y + h - 0.02, pz - 0.03, pz + 0.03, false);
    }
  }
  skin.draw(m, mat);
}

/** A flat pane facing +u, -u (`face` 1, -1) at u, or +z, -z (2, -2) at z = p: centre a, y, width w, height h. */
function pane(skin: Skin, face: number, p: number, a: number, y: number, w: number, h: number): void {
  const q = (da: number, dy: number): Vec3 => (Math.abs(face) === 1 ? at(p, y + dy * h / 2, a + (da * w) / 2) : at(a + (da * w) / 2, y + (dy * h) / 2, p));
  skin.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), face === 1 || face === -2);
}

// --- the hull ----------------------------------------------------------------------

/** Where each waterline ends aft, where it reaches the full beam, and how full it is between. */
const AFT_END: ReadonlyArray<readonly [number, number]> = [[0, 13], [1.9, 12.4], [6, 11], [9, 9], [10, 6], [11, 0]];
const AFT_FULL: ReadonlyArray<readonly [number, number]> = [[0, 58], [4, 52], [9, 44], [12, 36], [15, 26]];
const AFT_POWER: ReadonlyArray<readonly [number, number]> = [[0, 1.3], [4, 1.6], [9, 1.9], [12, 2.2], [15, 3.2]];
/** Where the flare begins at the stem. */
const STEM_U = 175;
const TIP = 175.004;
/** The stem below the knuckle (upright but for a hand's breadth); the bilge's rounding amidships. */
const STEM: ReadonlyArray<readonly [number, number]> = [[0, 171], [1.9, 173.5], [4.5, 174.9], [DRAFT, 175], [KNUCKLE, 175]];
const BILGE: ReadonlyArray<readonly [number, number]> = [[0, 1.9], [0.5, 0.65], [1.9, 0]];
const KEEL: ReadonlyArray<readonly [number, number]> = [[0, 11], [6, 10], [9, 9], [11, 6], [12.4, 1.9], [13, 0], [171, 0], [173.5, 1.9], [174.9, 4.5], [175, DRAFT], [TIP, KNUCKLE]];
const FORE = 135;
const AFT = 60;

/** The deck edge: level to midships, then the sheer to the bow (the kit's formula). */
const deckAt = (u: number): number => DECK + SHEER * Math.pow(Math.max(0, (u - L / 2) / (L / 2)), 2);
const stemAt = (y: number, f: number): number => (y >= KNUCKLE ? TIP + (L - TIP) * f : lerpTable(STEM, y));

/** The half-breadth at u on the waterline y, `f` of the flare up from the knuckle. */
function breadth(u: number, y: number, f: number): number {
  const full = HB - lerpTable(BILGE, y);
  if (u < AFT) {
    const a = lerpTable(AFT_END, y);
    if (u < a - 1e-6) return 0;
    const z0 = y <= 11 ? 0.35 : 0.35 + (Math.min(15, y) - 11) * 1.5625;
    const t = Math.min(1, (u - a) / (lerpTable(AFT_FULL, y) - a));
    return z0 + (full - z0) * (1 - Math.pow(1 - t, lerpTable(AFT_POWER, y)));
  }
  if (u <= FORE) return full;
  const t = (u - FORE) / (stemAt(y, f) - FORE);
  if (t >= 1) return 0;
  return full * Math.pow(1 - Math.pow(t, 2.2 - 0.3 * f), 0.78 - 0.08 * f);
}

const flareAt = (u: number, y: number): number => Math.min(1, Math.max(0, (y - KNUCKLE) / (deckAt(u) - KNUCKLE)));
const sideAt = (u: number, y: number): number => breadth(u, y, flareAt(u, y));

/** The body plan for the kit: the function above read off at stations close together. */
const STATIONS = [0, 1.2, 2.6, 4.5, 6, 7.5, 9, 10, 11, 11.7, 12.4, 13, 14.5, 16, 18, 23, 28, 34, 41, 50, AFT, 97, 120, FORE, 141, 146, 151, 155.5, 159.5, 163, 166, 168.5, 170.5, 172, 173.2, 174.2, 174.9, 175, TIP, 175.7, 176.4, 177.4, 178.8, 180, 181, 181.9, 182.6, L];
const HEIGHTS = [0.5, 1.2, 1.9, 3, 4.5, 6, 7.5, 9, 10, 11, DRAFT, 13, 14, 15, KNUCKLE, 17, 18, 19, 20, DECK + SHEER];

/** The keel, then the stem, then the underside of the flare to the bow's tip. */
const keelAt = (u: number): number => (u <= TIP ? lerpTable(KEEL, u) : KNUCKLE + ((u - TIP) / (L - TIP)) * (deckAt(u) - KNUCKLE));

function sections(): HullSection[] {
  const top = DECK + SHEER;
  return STATIONS.map((u): HullSection => {
    const k = keelAt(u);
    const foot = u > 174 ? 0 : sideAt(u, k);
    const half: Array<readonly [number, number]> = [[Math.min(k, top - 0.01), foot]];
    for (const y of HEIGHTS) if (y > k + 0.02) half.push([y, u >= L ? 0 : sideAt(u, y)]);
    if (half.length === 1) half.push([top, 0]);
    return { u, half };
  });
}

/** Rows of the topsides from the waterline to the deck. The second lies on the knuckle at the stem, so the flare starts from a level edge. */
const CUTS = [0.2, (KNUCKLE - DRAFT) / (deckAt(STEM_U) - DRAFT), 0.6, 0.74, 0.88];

const HULL: HullForm = {
  length: L, beam: HB * 2, depth: DECK, draft: DRAFT, bow: "bulbous", stern: "transom", section: "round", entry: 0.262, run: 0.1, boot: 0, sheer: [0, SHEER], fine: true,
  lines: {
    keel: [...KEEL, ...STATIONS.filter((u) => u > TIP).map((u): readonly [number, number] => [u, keelAt(u)])],
    sections: sections(),
    // the kit draws up to the stem; the tip forward of it is `drawTip`'s
    stations: STATIONS.filter((u) => u <= STEM_U),
    cuts: CUTS,
    // the photographs show the bulb's mark on the bow, not the bulb: a guess
    bulb: [[165, 1.5, 2.2], [172, 2.3, 2.9], [176, 2.1, 2.6], [178.2, 1.3, 1.6], [179, 0.03, 0.03]],
    bulbY: 3.3,
  },
};

// --- the bow -----------------------------------------------------------------------

/** The overhang forward of the stem: each waterline of the flare run out to its own end. */
function drawTip(m: MeshBuilder): void {
  const levels = [...CUTS.slice(1), 1].map((k) => (k - CUTS[1]!) / (1 - CUTS[1]!));
  const along = [0, 0.18, 0.36, 0.54, 0.7, 0.83, 0.93, 0.98, 1];
  const p = (f: number, t: number, s: number): Vec3 => {
    const u = STEM_U + (stemAt(KNUCKLE, f) - STEM_U) * t;
    const y = KNUCKLE + (deckAt(u) - KNUCKLE) * f;
    return at(u, y, t === 1 || f === 0 ? 0 : s * breadth(u, y, f));
  };
  const skin = new Skin();
  const deck = new Skin();
  for (let i = 0; i + 1 < along.length; i++) {
    const [a, b] = [along[i]!, along[i + 1]!];
    for (const s of [1, -1]) for (let j = 0; j + 1 < levels.length; j++) skin.quad(p(levels[j]!, a, s), p(levels[j]!, b, s), p(levels[j + 1]!, b, s), p(levels[j + 1]!, a, s), s < 0);
    deck.quad(p(1, a, 1), p(1, b, 1), p(1, b, -1), p(1, a, -1));
  }
  skin.draw(m, "hull");
  deck.draw(m, "deck");
}

function drawBow(m: MeshBuilder): void {
  m.scope("bow tip", () => drawTip(m));
  for (const s of [1, -1]) {
    m.scope(s > 0 ? "anchor S" : "anchor P", () => {
      // the bolster: a drum out of the flare, its face turned forward and down, the hawse in its middle, the anchor's flukes on it
      const z = sideAt(171.5, 17.9);
      const d: Vec3 = [0.5, -0.36, 0.788 * s];
      const o = (k: number): Vec3 => [171.5 + d[0] * k, 17.9 + d[1] * k, z * s + d[2] * k];
      bar(m, "hull", o(-2.6), o(0.9), 2.1, 18, true);
      bar(m, "hull", o(0.8), o(1.5), 0.85, 10, true);
      bar(m, "black", o(1.4), o(1.56), 0.6, 8, true);
      const f = o(1.75);
      bar(m, "black", [f[0] - 0.1, f[1] + 0.5, f[2]], [f[0] + 0.1, f[1] - 1.5, f[2] + 0.1 * s], 0.26, 5, true);
      bar(m, "black", [f[0] - 0.95, f[1] - 1.5, f[2] - 0.5 * s], [f[0] + 0.95, f[1] - 1.55, f[2] - 0.7 * s], 0.34, 5, true);
      for (const k of [1, -1]) bar(m, "black", [f[0] + 0.85 * k, f[1] - 1.5, f[2] - (0.6 + 0.1 * k) * s], [f[0] + 1.05 * k, f[1] + 0.35, f[2] + 0.1 * s - 0.1 * k * s], 0.24, 4, true);
    });
    // the mooring pipes through the bulwark, the draught marks and the tugs' marks
    m.scope("mooring pipes", () => {
      const skin = new Skin();
      const white = new Skin();
      for (const u of [167.6, 169, 173.5, 179.5]) {
        const y = deckAt(u) + 0.45;
        const q = (du: number, dy: number): Vec3 => at(u + du, y + dy, s * (sideAt(u + du, deckAt(u + du)) + (y + dy - deckAt(u + du)) * 0.42 * Math.min(1, sideAt(u + du, deckAt(u + du)) / 3) + 0.07));
        skin.quad(q(-0.38, -0.2), q(0.38, -0.2), q(0.38, 0.2), q(-0.38, 0.2), s < 0);
      }
      const q = (u: number, y: number): Vec3 => at(u, y, s * (sideAt(u, y) + 0.09));
      const mark = (u0: number, u1: number, y0: number, y1: number): void => white.quad(q(u0, y0), q(u1, y0), q(u1, y1), q(u0, y1), s < 0);
      for (const u of [128, 96, 64]) mark(u - 0.1, u + 0.1, 14.4, 16.2);
      for (const u of [112, 80, 48]) mark(u - 0.07, u + 0.07, 14.9, 15.7);
      for (const u of [165, 91.5]) for (let y = 8; y < 14.6; y += 0.8) mark(u - 0.14, u + 0.14, y, y + 0.22);
      skin.draw(m, "black");
      white.draw(m, "white");
    });
  }
  m.scope("bulwark", () => {
    // it carries the flare on: leaning out, its after end cut down to the deck
    const us = [165.2, 166.3, ...STATIONS.filter((u) => u > 167 && u !== 175)];
    for (const s of [1, -1]) {
      const out = new Skin();
      const inn = new Skin();
      const cap = new Skin();
      for (let i = 0; i + 1 < us.length; i++) {
        const p = (u: number, up: number, off: number): Vec3 => {
          const z = sideAt(u, deckAt(u));
          const h = u < 166 ? 0.05 : 1.05;
          return at(u, deckAt(u) - (off > 0 && up === 0 ? 0.05 : 0) + up * h, s * Math.max(0, z + up * h * 0.42 * Math.min(1, z / 3) - off));
        };
        const [a, b] = [us[i]!, us[i + 1]!];
        out.quad(p(a, 0, 0), p(b, 0, 0), p(b, 1, 0), p(a, 1, 0), s < 0);
        inn.quad(p(a, 0, 0.2), p(b, 0, 0.2), p(b, 1, 0.2), p(a, 1, 0.2), s > 0);
        cap.quad(p(a, 1, 0), p(b, 1, 0), p(b, 1, 0.2), p(a, 1, 0.2), s < 0);
      }
      out.draw(m, "hull");
      inn.draw(m, "deck");
      cap.draw(m, "hull");
    }
  });
  m.scope("windlasses", () => {
    for (const s of [1, -1]) {
      const y = deckAt(172);
      block(m, "gear", 171.2, 173.4, y - 0.05, y + 0.7, s * 3.6 - 1.7, s * 3.6 + 1.7);
      bar(m, "gear", [172.3, y + 1.35, s * 1.6], [172.3, y + 1.35, s * 5.8], 0.32, 6, true);
      for (const z of [2, 3.5, 5.4]) bar(m, "gear", [172.3, y + 1.35, s * z], [172.3, y + 1.35, s * (z + 0.2)], 1, 10, true);
      bar(m, "rope", [172.3, y + 1.35, s * 3.7], [172.3, y + 1.35, s * 5.4], 0.72, 8);
      bar(m, "black", [172.5, y + 0.9, s * 2.6], [176.4, y + 0.05, s * 2.6], 0.17, 4);
      post(m, "gear", 176.4, s * 2.6, deckAt(176) - 0.05, deckAt(176) + 0.5, 0.5, 0.42);
    }
    const y = deckAt(181);
    post(m, "foremast", 180.6, 0, y - 0.05, y + 4.4, 0.09, 0.05, 5);
  });
  m.scope("foremast", () => {
    const u = 168.3;
    const y0 = deckAt(u) - 0.05;
    for (const s of [1, -1]) {
      bar(m, "foremast", [u, y0, s * 2.45], [u, 30.4, s * 0.55], 0.36, 8);
      // the ladder up its after side, its stays forward and aft
      bar(m, "foremast", [u - 0.65, y0, s * 0.28 + 2.35], [u - 0.65, 30.3, s * 0.28 + 0.7], 0.06, 4);
      bar(m, "rope", [u, 30.2, s * 0.8], [s > 0 ? 182.2 : 160.5, s > 0 ? 22.1 : 20.6, s > 0 ? 0 : 3], 0.045, 3);
    }
    bar(m, "foremast", [u, 23.6, -2], [u, 23.6, 2], 0.2, 6);
    bar(m, "foremast", [u, 28.1, -1.1], [u, 28.1, 1.1], 0.2, 6);
    solid(m, "foremast", u - 0.7, u + 0.7, 28.25, 28.4, -1.15, 1.15);
    lamps(m, "foremast", u, 0, 30.4, 1.75);
    post(m, "foremast", u, 0, 30.4, 32.2, 0.5, 0.42);
    solid(m, "foremast", u - 1, u + 1, 32.2, 32.36, -1, 1);
    rail(m, [[u - 0.95, -0.95], [u + 0.95, -0.95], [u + 0.95, 0.95], [u - 0.95, 0.95], [u - 0.95, -0.95]], 32.36, "foremast", 1, 2);
    post(m, "foremast", u, 0, 32.36, 33.7, 0.36, 0.3);
    block(m, "black", u - 0.35, u + 0.35, 33.7, 34, -0.35, 0.35);
    post(m, "foremast", u, 0, 34, 34.4, 0.16, 0.1, 6);
    // the small store at its foot
    block(m, "gear", 165, 167, deckAt(166) - 0.05, 22.7, -4.6, -2.7);
  });
}

/** A platform of floodlights, its floor at y: the lamps outside its railing. */
function lamps(m: MeshBuilder, mat: string, u: number, z: number, y: number, r: number): void {
  solid(m, mat, u - r * 0.8, u + r * 0.8, y - 0.15, y, z - r, z + r);
  rail(m, [[u - r * 0.75, z - r + 0.05], [u + r * 0.75, z - r + 0.05], [u + r * 0.75, z + r - 0.05], [u - r * 0.75, z + r - 0.05], [u - r * 0.75, z - r + 0.05]], y, mat, 1, 3);
  for (const s of [1, -1]) {
    for (const k of [1, -1]) {
      const a: Vec3 = [u + k * r * 0.62, y + 0.62, z + s * r * 0.75];
      bar(m, "lamp", a, [a[0] + k * 0.4, a[1] - 0.12, a[2] + s * 0.5], 0.3, 6, true);
    }
  }
}

// --- the cargo deck ----------------------------------------------------------------

/** A lattice light mast on three legs from y0 to its lamps at y1. */
function lightMast(m: MeshBuilder, u: number, z: number, y0: number, y1: number): void {
  const legs: Array<[number, number]> = [[-1, -0.8], [-1, 0.8], [1, 0]];
  const p = (k: number, f: number): Vec3 => {
    const l = legs[k % 3]!;
    const r = 1.05 - 0.6 * f;
    return [u + l[0] * r, y0 + (y1 - y0) * f, z + l[1] * r];
  };
  for (let k = 0; k < 3; k++) {
    bar(m, "gear", p(k, 0), p(k, 0.99), 0.11, 4);
    for (const f of [0.22, 0.46, 0.7]) {
      bar(m, "gear", p(k, f), p(k + 1, f), 0.06, 3);
      bar(m, "gear", p(k, f), p(k + 1, f + 0.23), 0.05, 3);
    }
  }
  lamps(m, "gear", u, z, y1, 1.15);
}

const WALK = 22.45;
const LINES_Z = [-7.4, -6.5, -5.6, -4.7, -3.4, -2.6, 2.6, 3.4, 4.7, 5.6, 6.5];

function drawDeck(m: MeshBuilder): void {
  m.scope("catwalk", () => {
    // from the house's platform to the foremast: a grating on trestles, a railing each side
    solid(m, "gear", 39.4, 160, WALK - 0.18, WALK, -0.95, 0.95);
    for (const s of [1, -1]) {
      rail(m, [[39.6, s * 0.9], [80.8, s * 0.9]], WALK, "rail", 1.1, 3);
      rail(m, [[85.2, s * 0.9], [160, s * 0.9]], WALK, "rail", 1.1, 3);
      for (const u of spread(45, 158, 20)) block(m, "gear", u - 0.12, u + 0.12, deckAt(u) - 0.05, WALK - 0.17, s * 0.75 - 0.12, s * 0.75 + 0.12, false);
    }
    // the stairs down to the deck
    for (const [u, s] of [[52, 1], [70, -1], [104, 1], [122, -1], [150, 1]] as Array<[number, number]>) {
      const d = deckAt(u);
      for (const k of [0, 0.9]) bar(m, "rail", [u + k, WALK - 0.1, s * 1.05], [u + k, d, s * 3.6], 0.09, 4);
      for (const f of [0.2, 0.4, 0.6, 0.8]) solid(m, "gear", u + 0.05, u + 0.85, d + (WALK - d) * f, d + (WALK - d) * f + 0.06, s > 0 ? 3.45 - 2.4 * f : -3.75 + 2.4 * f, s > 0 ? 3.75 - 2.4 * f : -3.45 + 2.4 * f);
    }
    // the lockers and the foam monitors beside it
    for (const u of [58, 97, 133]) {
      block(m, "gear", u - 0.9, u + 0.9, deckAt(u) - 0.05, 25, 1.25, 2.55);
      solid(m, "gear", u + 3, u + 4.6, WALK - 0.1, WALK + 0.1, -2.3, -0.9);
      post(m, "gear", u + 3.8, -1.6, deckAt(u) - 0.05, WALK + 0.9, 0.13, 0.13, 6);
      bar(m, "red", [u + 3.4, WALK + 0.9, -1.6], [u + 5.2, WALK + 1.7, -1.6], 0.13, 5, true);
    }
  });
  m.scope("cargo lines", () => {
    // one line of its own to each tank: they end one after another going forward
    LINES_Z.forEach((z, i) => {
      const end = [148, 140, 132, 124, 156, 116, 156, 118, 126, 142, 150][i]!;
      const y = 20.35 + (i % 2) * 0.5 + (Math.abs(z) < 4 ? 0.25 : 0);
      const r = Math.abs(z) < 4 ? 0.3 : 0.23;
      bar(m, "pipe", [43, y, z], [end, y + deckAt(end) - DECK, z], r, 6, true);
      bar(m, "pipe", [end - r, y + deckAt(end) - DECK, z], [end - r, deckAt(end) - 0.05, z], r, 6);
      // the expansion loop
      const ul = 66 + (i % 3) * 1.4;
      const out = z + Math.sign(z) * 0.02;
      bar(m, "pipe", [ul, y, out], [ul, y + 1.1, out], r * 0.9, 5, true);
      bar(m, "pipe", [ul + 4, y, out], [ul + 4, y + 1.1, out], r * 0.9, 5, true);
      bar(m, "pipe", [ul - r, y + 1.1, out], [ul + 4 + r, y + 1.1, out], r * 0.9, 5, true);
    });
    for (const u of spread(47, 153, 20)) {
      const d = deckAt(u);
      for (const s of [1, -1]) {
        solid(m, "gear", u - 0.12, u + 0.12, 19.85 + d - DECK, 20.05 + d - DECK, s > 0 ? 2.1 : -7.9, s > 0 ? 7 : -2.1);
        for (const z of s > 0 ? [2.2, 6.9] : [-7.8, -2.2]) block(m, "gear", u - 0.12, u + 0.12, d - 0.05, 19.86 + d - DECK, z - 0.12, z + 0.12, false);
      }
    }
    bar(m, "red", [43, 19.75, 9.2], [163, 20.9, 9.2], 0.16, 5, true);
    // the inert gas main from the house, its bend by the starboard corner
    bar(m, "pipe", [35, 23.1, -8.6], [41.6, 23.1, -8.6], 0.5, 8, true);
    bar(m, "pipe", [41.3, 23.5, -8.6], [41.3, 20.3, -8.6], 0.5, 8);
    bar(m, "pipe", [41, 20.35, -8.6], [130, 20.55, -8.6], 0.42, 8, true);
  });
  m.scope("manifold", () => {
    for (const s of [1, -1]) {
      const z = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      const tray = z(12.2, 15.3);
      block(m, "gear", 85.5, 98.5, DECK - 0.05, 19.75, tray[0], tray[1]);
      const stage = z(9.6, 12.1);
      solid(m, "gear", 85.5, 98.5, 20.3, 20.45, stage[0], stage[1]);
      for (const u of [86, 92, 98]) block(m, "gear", u - 0.1, u + 0.1, DECK - 0.05, 20.31, s * 10 - 0.1, s * 10 + 0.1, false);
      spread(87, 97, 6).forEach((u, i) => {
        const y = 21.05;
        bar(m, "pipe", [u, y, s * (1.6 + (i % 3) * 1.2)], [u, y, s * 14.2], 0.24, 6, true);
        bar(m, "steel", [u, y, s * 14.1], [u, y, s * 14.35], 0.45, 8, true);
        bar(m, "steel", [u, y, s * 12.7], [u, y, s * 12.95], 0.42, 8, true);
        block(m, i % 2 ? "red" : "yellow", u - 0.22, u + 0.22, y + 0.2, y + 0.95, s * 13.3 - 0.22, s * 13.3 + 0.22);
        block(m, "gear", u - 0.1, u + 0.1, 19.7, y - 0.1, s * 13.6 - 0.1, s * 13.6 + 0.1, false);
      });
    }
  });
  m.scope("deck tanks", () => {
    for (const s of [1, -1]) {
      block(m, "gear", 107.5, 117.5, DECK - 0.05, 22.4, s * 11.4 - 1.75, s * 11.4 + 1.75);
      lightMast(m, 112.5, s * 11.4, 22.38, 28.1);
    }
  });
  m.scope("hose crane", () => {
    const u = 83;
    post(m, "gear", u, 0, DECK - 0.05, 24.2, 1.3, 1.15, 12);
    post(m, "gear", u, 0, 24.2, 24.55, 1.75, 1.75, 12);
    rail(m, [[u - 1.2, -1.75], [u + 1.7, -1.75], [u + 1.7, 1.75], [u - 1.2, 1.75]], 24.5, "rail", 1, 2);
    // the column with its winches, the jib box tapering aft to its rest, the ram under it
    m.slab("crane", [at(u - 0.9, 24.5, -0.85), at(u + 1.3, 24.5, -0.85), at(u + 0.9, 27.5, -0.85), at(u - 0.7, 27.5, -0.85)], [0, 0, 1.7]);
    solid(m, "black", u + 0.2, u + 1.6, 26.9, 27.7, -0.95, 0.95);
    m.slab("crane", [at(u + 0.4, 27.45, -0.45), at(u + 0.4, 26.4, -0.45), at(u - 7, 25.75, -0.45), at(u - 22.6, 26.5, -0.45), at(u - 22.6, 27.05, -0.45)], [0, 0, 0.9]);
    bar(m, "steel", [u - 0.7, 25, 0], [u - 6.6, 25.95, 0], 0.24, 6);
    m.slab("crane", [at(u - 22.4, 27, -0.3), at(u - 23.3, 26.6, -0.3), at(u - 23.2, 25.6, -0.3), at(u - 22.4, 26.3, -0.3)], [0, 0, 0.6]);
    bar(m, "black", [u - 23, 25.7, 0], [u - 23, 24.7, 0], 0.22, 6, true);
    for (const s of [1, -1]) bar(m, "gear", [60.9, DECK, s * 1.5], [60.9, 26.3, s * 0.5], 0.24, 6);
    solid(m, "gear", 60.3, 61.5, 26.25, 26.52, -0.85, 0.85);
    solid(m, "gear", 60, 61.8, 24.3, 24.42, -1.2, 1.2);
  });
  m.scope("vent post", () => {
    const d = deckAt(145);
    post(m, "gear", 145, 4.2, d - 0.05, 26, 0.42, 0.42);
    solid(m, "gear", 143.9, 146.1, 24.2, 24.35, 3.1, 5.3);
    rail(m, [[143.95, 3.15], [146.05, 3.15], [146.05, 5.25], [143.95, 5.25], [143.95, 3.15]], 24.35, "gear", 1, 3);
    post(m, "gear", 145, 4.2, 26, 26.6, 0.6, 0.6);
  });
  m.scope("tank fittings", () => {
    // the hatches, the pressure valves, the pump heads and the tank cleaning lids of twelve tanks
    for (const u of [50, 74, 99.7, 124, 135.5, 147]) {
      const d = deckAt(u) - 0.05;
      const room = Math.min(11.6, sideAt(u, deckAt(u)) - 4);
      for (const s of [1, -1]) {
        post(m, "gear", u, s * room, d, d + 1.05, 0.62, 0.62, 10);
        post(m, "yellow", u, s * room, d + 1.04, d + 1.2, 0.72, 0.72, 10);
        post(m, "gear", u + 2.6, s * (room - 1), d, d + 2.5, 0.16, 0.16, 6);
        post(m, "red", u + 2.6, s * (room - 1), d + 2.5, d + 2.95, 0.34, 0.26, 6);
        post(m, "steel", u - 3, s * (room - 1.4), d, d + 1.5, 0.4, 0.32, 8);
        post(m, "gear", u + 5.2, s * (room + 0.6), d, d + 0.5, 0.4, 0.4, 8);
        block(m, "gear", u - 6, u - 5.2, d, d + 1.5, s * (room + 0.4) - 0.3, s * (room + 0.4) + 0.3);
      }
    }
    // the cross pipes from the lines out to the tanks
    for (const u of [54.5, 78.6, 119, 134.5]) for (const s of [1, -1]) bar(m, "pipe", [u, 20.2 + deckAt(u) - DECK, s * 7], [u, 20.2 + deckAt(u) - DECK, s * (sideAt(u, DECK) - 3)], 0.2, 5, true);
  });
  m.scope("mooring", () => {
    // the winches on the main deck, the fairleads and the bollards along its edge
    for (const [u, z] of [[156.5, 6], [156.5, -6], [47.5, 11], [47.5, -11]] as Array<[number, number]>) {
      const d = deckAt(u);
      block(m, "gear", u - 1, u + 1, d - 0.05, d + 0.6, z - 1.9, z + 1.9);
      for (const k of [-1.8, -0.1, 1.6]) bar(m, "gear", [u, d + 1.2, z + k], [u, d + 1.2, z + k + 0.18], 0.95, 10, true);
      bar(m, "rope", [u, d + 1.2, z - 1.7], [u, d + 1.2, z + 1.6], 0.65, 8);
    }
    for (const u of spread(44, 160, 16)) {
      const d = deckAt(u) - 0.05;
      const e = sideAt(u, deckAt(u));
      for (const s of [1, -1]) {
        block(m, "gear", u - 0.45, u + 0.45, d, d + 0.85, s * (e - 0.75) - 0.25, s * (e - 0.75) + 0.25);
        if (u > 82 && u < 119) continue;
        for (const k of [1.4, 2.3]) post(m, "gear", u + k, s * (e - 2), d, d + 0.8, 0.24, 0.24, 8);
      }
    }
  });
  m.scope("accommodation ladders", () => {
    for (const s of [1, -1]) {
      const z = s * (HB + 0.45);
      m.slab("steel", [at(57.5, 17, z), at(71.5, 19.3, z), at(71.5, 19.75, z), at(57.5, 17.45, z)], [0, 0, -0.8 * s]);
      solid(m, "steel", 71.3, 73, 19.1, 19.25, s > 0 ? HB - 0.6 : -HB - 0.9, s > 0 ? HB + 0.9 : -HB + 0.6);
      bar(m, "rail", [57.5, 18.4, z], [71.5, 20.7, z], 0.05, 4);
      for (const u of [57.6, 62, 67, 71.4]) bar(m, "rail", [u, 17.2 + (u - 57.5) * 0.164, z], [u, 18.4 + (u - 57.5) * 0.164, z], 0.04, 4);
    }
  });
}

// --- the house ---------------------------------------------------------------------

const FRONT = 34.5;
const WALL = 11.75;
const PLATFORM = 22.5;
const C_DECK = 28.1;
const BRIDGE = 31.1;
const BULWARK = 32.4;

/** A plan with rounded corners, wound for a prism: u0..u1, half-width hw, radii of the after and forward corners. */
function plan(u0: number, u1: number, hw: number, ra: number, rf: number): Ring {
  const out: Array<[number, number]> = [];
  const corner = (u: number, z: number, r: number, a0: number): void => {
    for (const k of [0, 1, 2, 3]) {
      const a = a0 - (k / 3) * (Math.PI / 2);
      out.push([u - L / 2 + Math.cos(a) * r, z + Math.sin(a) * r]);
    }
  };
  corner(u1 - rf, hw - rf, rf, Math.PI / 2);
  corner(u1 - rf, -hw + rf, rf, 0);
  corner(u0 + ra, -hw + ra, ra, -Math.PI / 2);
  corner(u0 + ra, hw - ra, ra, -Math.PI);
  return out;
}

function drawHouse(m: MeshBuilder): void {
  m.scope("accommodation", () => {
    m.prism("house", plan(13, FRONT, WALL, 1.1, 1), DECK - 0.1, C_DECK, false);
    m.cap("roof", plan(13, FRONT, WALL, 1.1, 1), C_DECK);
    // the cabin deck under the bridge: full width forward, narrower aft with its doors
    m.prism("house", plan(20, FRONT, WALL, 0.3, 1), C_DECK - 0.05, BRIDGE, false);
    m.cap("roof", plan(20, FRONT, WALL, 0.3, 1), BRIDGE);
    block(m, "house", 13.9, 20.1, C_DECK - 0.05, BRIDGE - 0.1, -9.2, 9.2, false);
    solid(m, "house", 13.4, 20.05, BRIDGE - 0.1, BRIDGE + 0.05, -9.7, 9.7);
    for (const s of [1, -1]) m.slab("house", [at(20.1, BRIDGE - 0.03, s * WALL), at(18.2, BRIDGE - 0.03, s * WALL), at(20.1, C_DECK + 0.6, s * WALL)], [0, 0, -0.2 * s]);
    rail(m, [[19.9, 11.5], [13.3, 11.5], [13.3, 5.2]], C_DECK, "house");
    rail(m, [[19.9, -11.5], [13.3, -11.5], [13.3, -5.2]], C_DECK, "house");
    rail(m, [[20.2, 9.5], [13.6, 9.5], [13.6, 3.4]], BRIDGE + 0.05, "house");
    rail(m, [[20.2, -9.5], [13.6, -9.5], [13.6, -3.4]], BRIDGE + 0.05, "house");
  });
  m.scope("engine casing", () => {
    block(m, "house", 7, 13.1, DECK - 0.1, C_DECK - 0.2, -4.9, 4.9, false);
    solid(m, "house", 4.3, 13.05, C_DECK - 0.24, C_DECK - 0.02, -5.2, 5.2);
    solid(m, "house", 4.3, 7.1, 24.95, 25.2, -5.2, 5.2);
    for (const s of [1, -1]) {
      m.slab("house", [at(4.4, 25.15, s * 5.15), at(7.1, 25.15, s * 5.15), at(7.1, C_DECK - 0.2, s * 5.15), at(4.4, C_DECK - 0.2, s * 5.15), at(4.4, 26.9, s * 5.15), at(4.4, 26.3, s * 5.15)], [0, 0, -0.18 * s]);
      bar(m, "house", [7.1, 22.6, s * 4.6], [4.6, 25, s * 4.6], 0.14, 5);
      const cor: Array<[number, number]> = [[12.9, s * 5.1], [4.4, s * 5.1], [4.4, s * 0.02]];
      rail(m, cor, C_DECK - 0.02, "house");
    }
    rail(m, [[4.4, -5], [4.4, 5]], 25.2, "house");
    const dark = new Skin();
    for (const s of [1, -1]) {
      pane(dark, -1, 6.96, s * 3.9, 26.45, 1.7, 2.1);
      pane(dark, -1, 6.96, s * 2.4, 20.3, 1, 2.1);
    }
    pane(dark, -1, 6.96, 0.8, 23.8, 0.6, 0.6);
    dark.draw(m, "black");
  });
  m.scope("bridge wings", () => {
    for (const s of [1, -1]) {
      // a box girder out to the ship's side, its underside sweeping down into the wall
      const sec: Array<[number, number]> = [[WALL - 0.1, 27.7], [WALL + 0.35, 28.6], [WALL + 1.1, 29.3], [HB, 30.3], [HB, BRIDGE - 0.02], [WALL - 0.1, BRIDGE - 0.02]];
      for (let k = 1; k + 1 < sec.length; k++) {
        // convex pieces from the root corner on the deck
        if (k + 2 > sec.length - 1) break;
        const a = sec[sec.length - 1]!;
        const b = sec[k - 1]!;
        const d = sec[k]!;
        const e = sec[k + 1]!;
        if (k === 1) m.slab("house", [at(FRONT - 0.03, a[1], s * a[0]), at(FRONT - 0.03, b[1], s * b[0]), at(FRONT - 0.03, d[1], s * d[0]), at(FRONT - 0.03, e[1], s * e[0]), at(FRONT - 0.03, sec[3]![1], s * sec[3]![0]), at(FRONT - 0.03, sec[4]![1], s * sec[4]![0])], [-3.4, 0, 0]);
      }
      // the bulwark forward and round the end, the wing's shelter frame, the search light
      m.slab("house", [at(FRONT - 0.04, BRIDGE - 0.05, s * (WALL - 0.4)), at(FRONT - 0.04, BRIDGE - 0.05, s * HB), at(FRONT - 0.04, BULWARK, s * HB), at(FRONT - 0.04, BULWARK, s * (WALL - 0.4))], [-0.15, 0, 0]);
      m.slab("house", [at(31.12, BRIDGE - 0.05, s * (HB - 0.01)), at(FRONT - 0.2, BRIDGE - 0.05, s * (HB - 0.01)), at(FRONT - 0.2, BULWARK, s * (HB - 0.01)), at(31.12, BULWARK, s * (HB - 0.01))], [0, 0, -0.15 * s]);
      rail(m, [[31.2, s * 15.9], [31.2, s * 11.6], [21, s * 11.6], [20.3, s * 9.6]], BRIDGE, "house");
      const a = s * (HB - 0.15);
      const b = s * (HB - 1.8);
      for (const u of [32.2, 34.2]) for (const z of [a, b]) bar(m, "house", [u, BRIDGE, z], [u, 33.9, z], 0.05, 4);
      solid(m, "house", 32.1, 34.3, 33.9, 33.98, s > 0 ? b : a, s > 0 ? a : b);
      bar(m, "lamp", [FRONT - 0.2, BULWARK - 0.2, s * (HB + 0.1)], [FRONT + 0.3, BULWARK - 0.3, s * (HB + 0.55)], 0.27, 6, true);
      const ring = new Skin();
      pane(ring, 2 * s, s * (HB + 0.03), 32.3, 31.6, 0.75, 0.75);
      ring.draw(m, "red");
    }
    // the front's bulwark, cut down with sloped shoulders before the wheelhouse
    const f = FRONT + 0.02;
    m.slab("house", [at(f, BRIDGE - 0.4, WALL - 0.38), at(f, BULWARK, WALL - 0.38), at(f, BULWARK, 7.4), at(f, BRIDGE + 0.45, 5.2), at(f, BRIDGE - 0.4, 5.2)], [-0.18, 0, 0]);
    m.slab("house", [at(f, BRIDGE - 0.4, -WALL + 0.38), at(f, BULWARK, -WALL + 0.38), at(f, BULWARK, -7.4), at(f, BRIDGE + 0.45, -5.2), at(f, BRIDGE - 0.4, -5.2)], [-0.18, 0, 0]);
    solid(m, "house", FRONT - 0.17, f, BRIDGE - 0.4, BRIDGE + 0.45, -5.2, 5.2);
    solid(m, "house", FRONT - 0.1, FRONT + 0.7, BRIDGE - 0.52, BRIDGE - 0.4, -5.2, 5.2);
  });
  m.scope("house windows", () => {
    const glass = new Skin();
    const f = FRONT + 0.03;
    for (const z of [9.3, 6.3, 2.7, 0.2, -2.4, -6.1, -9.2]) pane(glass, 1, f, z, 29.9, 1.15, 0.55);
    for (const z of [8.5, 6.1, 3.7, 1.3, -1.1, -3.5, -5.9, -8.3]) pane(glass, 1, f, z, 27.05, 0.85, 0.55);
    for (const z of [8.6, 2.2, -1.1, -5.9, -8.2]) pane(glass, 1, f, z, 24.15, 1, 0.55);
    for (const s of [1, -1]) {
      const w = s * (WALL + 0.03);
      for (const u of [23.9, 28.3]) pane(glass, 2 * s, w, u, 29.4, 0.75, 0.55);
      for (const u of [21.8, 23.9, 26, 28.2, 15.9, 14.8]) pane(glass, 2 * s, w, u, 26.4, 0.7, 0.55);
      for (const u of [16.8, 20, 22, 24.3, 26.3]) pane(glass, 2 * s, w, u, 23.55, 0.95, 0.5);
      for (const z of [10, 7.2]) pane(glass, -1, 12.97, s * z, 23.7, 1.1, 0.55);
      for (const z of s > 0 ? [6.3, 8.3] : [9.6]) pane(glass, -1, 12.97, s * z, 26.55, 0.75, 0.55);
      for (const z of [8, 6.2]) pane(glass, -1, 13.87, s * z, 29.55, 0.8, 0.55);
    }
    for (const z of [6.3, -6.3]) pane(glass, -1, 17.97, z, 32.75, 1.5, 0.95);
    glass.draw(m, "glass");
    const doors = new Skin();
    for (const s of [1, -1]) {
      for (const u of [29.6, 31.8]) pane(doors, 2 * s, s * (WALL + 0.03), u, 23.6, 0.8, 2);
      for (const u of [16, 27.5]) pane(doors, 2 * s, s * (WALL + 0.03), u, 20.1, 0.95, 2);
      pane(doors, -1, 12.97, s * 9.6, 20.1, 1, 2);
      pane(doors, -1, 19.97, s * 10.5, 29.3, 1.3, 2.1);
    }
    doors.draw(m, "houseTrim");
  });
  m.scope("side platforms", () => {
    // the deck round the house front out to the ship's sides, on its pillars
    solid(m, "house", FRONT - 0.05, 39.6, PLATFORM - 0.3, PLATFORM, -HB + 0.1, HB - 0.1);
    for (const s of [1, -1]) {
      const z = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      const side = z(WALL - 0.05, HB - 0.1);
      solid(m, "house", 25.5, FRONT, PLATFORM - 0.3, PLATFORM, side[0], side[1]);
      const leg = z(HB - 0.75, HB - 0.2);
      block(m, "house", 30.2, 31.2, DECK - 0.05, PLATFORM - 0.29, leg[0], leg[1], false);
      block(m, "house", 32.3, 33.9, DECK - 0.05, PLATFORM - 0.29, leg[0], leg[1], false);
      block(m, "house", 38.4, 38.8, DECK - 0.05, PLATFORM - 0.29, leg[0], leg[1], false);
      rail(m, [[25.6, s * 12], [25.6, s * 15.9], [39.5, s * 15.9], [39.5, s * 1.05]], PLATFORM, "house");
      // the mushroom vents of the pump room
      const v = s > 0 ? 5.2 : -4.3;
      post(m, "house", 36.2, v, PLATFORM - 0.05, 24.2, 0.62, 0.62, 10, false);
      post(m, "vent", 36.2, v, 24.1, 25.1, 1.05, 1.05, 12, false);
      post(m, "vent", 36.2, v, 25.1, 25.8, 1.05, 0.72, 12);
      // rafts in their canisters, the stores crane
      for (const u of [27, 28.6]) bar(m, "white", [u - 0.65, PLATFORM + 0.75, s * 14.9], [u + 0.65, PLATFORM + 0.75, s * 14.9], 0.42, 8, true);
      block(m, "steel", 26.3, 29.3, PLATFORM - 0.05, PLATFORM + 0.36, s * 14.9 - 0.3, s * 14.9 + 0.3);
      post(m, "house", 37.8, s * 13.2, PLATFORM - 0.05, 24.6, 0.32, 0.28, 8);
      bar(m, "house", [38.2, 24.4, s * 13.2], [33.6, 26.2, s * 14.4], 0.2, 6, true);
    }
    // the rescue boat to starboard
    spindle(m, "boat", 35.6, PLATFORM + 1.15, 14.9, 4.4, 0.85, 0.72);
    for (const u of [34.4, 36.8]) block(m, "steel", u - 0.12, u + 0.12, PLATFORM - 0.05, PLATFORM + 0.75, 14.2, 15.6);
  });
}

/** A small boat's hull along the ship: centre, length, half-width and half-height. */
function spindle(m: MeshBuilder, mat: string, u: number, y: number, z: number, len: number, rz: number, ry: number): void {
  const st: Array<[number, number]> = [[-0.5, 0.3], [-0.38, 0.85], [0, 1], [0.32, 0.85], [0.5, 0.12]];
  const ring = (f: number): Ring => Array.from({ length: 8 }, (_, k): [number, number] => [z + Math.cos((k / 8) * Math.PI * 2) * rz * f, y + Math.sin((k / 8) * Math.PI * 2) * ry * f]);
  for (let i = 0; i + 1 < st.length; i++) {
    const a = st[i]!;
    const b = st[i + 1]!;
    m.sweep(mat, "x", ring(a[1]), u + a[0] * len - L / 2, ring(b[1]), u + b[0] * len - L / 2, i === 0 || i + 2 === st.length);
  }
}

function drawFunnel(m: MeshBuilder): void {
  const y0 = C_DECK - 0.05;
  const y1 = 38;
  const mid = 36.2;
  // the after face upright, the forward one and the sides leaning in
  const front = (y: number): number => 19 - ((y - y0) / (y1 - y0)) * 1.6;
  const half = (y: number): number => 2.9 - ((y - y0) / (y1 - y0)) * 0.55;
  const ring = (y: number): Ring => {
    const f = front(y) - L / 2;
    const a = 13.1 - L / 2;
    const h = half(y);
    return [[a, -h + 0.35], [a, h - 0.35], [a + 0.35, h], [f - 0.6, h], [f, h - 0.6], [f, -h + 0.6], [f - 0.6, -h], [a + 0.35, -h]];
  };
  m.scope("funnel", () => {
    m.loft("funnel", ring(y0), y0, ring(mid), mid, false);
    m.loft("cap", ring(mid), mid, ring(y1), y1, false);
    m.cap("black", ring(y1), y1);
    // the louvres of the after face and of the sides' tops, the coloured panel
    const dark = new Skin();
    for (let k = 0; k < 8; k++) pane(dark, -1, 13.06, -1.65 + k * 0.471, 37.2, 0.26, 1.1);
    for (let k = 0; k < 6; k++) for (const y of [35.75, 34.35]) pane(dark, -1, 13.06, -1.25 + k * 0.5, y, 0.27, 1.15);
    for (const z of [-0.5, 0.5]) pane(dark, -1, 13.06, z, 33, 0.55, 0.6);
    const band = new Skin();
    for (const s of [1, -1]) {
      const p = (u: number, y: number): Vec3 => at(u, y, s * (half(y) + 0.04));
      for (let k = 0; k < 5; k++) dark.quad(p(14 + k * 0.55, 36.7), p(14.26 + k * 0.55, 36.7), p(14.26 + k * 0.55, 37.7), p(14 + k * 0.55, 37.7), s < 0);
      band.quad(p(15.3, 33), p(17, 33), p(17, 35.8), p(15.3, 35.8), s < 0);
    }
    dark.draw(m, "black");
    band.draw(m, "band");
    // the two uptakes bent aft, the small pipes behind them
    for (const z of [-0.95, 0.95]) {
      post(m, "black", 15.9, z, y1 - 0.05, 39.7, 0.58, 0.58, 10, false);
      bar(m, "black", [15.95, 39.55, z], [15.2, 40.25, z], 0.62, 10, true);
      bar(m, "black", [15.35, 40.15, z], [14.2, 40.1, z], 0.56, 10, true);
      post(m, "black", 14, z * 1.4, y1 - 0.05, 38.8, 0.2, 0.2, 6, false);
      bar(m, "black", [14.05, 38.75, z * 1.4], [13.5, 38.9, z * 1.4], 0.22, 6, true);
    }
    m.emit("smoke", at(14.4, 40.4, 0), 0.7);
  });
}

function drawMast(m: MeshBuilder): void {
  const roof = 34.2;
  m.scope("radar mast", () => {
    // a plated mast, wide at its foot, its platform, the topmast aft of it, the scanners
    const ring = (u0: number, u1: number, h: number): Ring => [[u0 - L / 2, -h], [u0 - L / 2, h], [u1 - 0.35 - L / 2, h], [u1 - L / 2, h * 0.4], [u1 - L / 2, -h * 0.4], [u1 - 0.35 - L / 2, -h]];
    m.loft("mast", ring(25.7, 29.2, 1), roof - 0.02, ring(26.2, 28.5, 0.8), 36.2, false);
    m.loft("mast", ring(26.2, 28.5, 0.8), 36.2, ring(26.55, 27.9, 0.62), 41.3, false);
    m.loft("mast", ring(26.55, 27.9, 0.62), 41.3, ring(25.6, 29, 1.3), 42.2, false);
    solid(m, "mast", 24.8, 30.1, 42.2, 42.4, -2.45, 2.45);
    rail(m, [[24.85, -2.4], [30.05, -2.4], [30.05, 2.4], [24.85, 2.4], [24.85, -2.4]], 42.4, "mast", 1.05, 2.7);
    for (const y of [36.9, 38.2, 39.5, 40.6]) {
      solid(m, "mast", 26.8, 27.5, y - 0.1, y, -1.9, 1.9);
      for (const s of [1, -1]) block(m, "white", 26.97, 27.33, y, y + 0.35, s * 1.65 - 0.16, s * 1.65 + 0.16);
      solid(m, "mast", 28, 29.6, y - 0.55, y - 0.45, -0.5, 0.5);
    }
    post(m, "mast", 28.7, 0, 42.4, 43.7, 0.35, 0.3, 8);
    solid(m, "radar", 28.5, 28.9, 43.8, 44.1, -2, 2);
    post(m, "mast", 26.6, 0.5, 42.4, 44.5, 0.13, 0.13, 6);
    dome(m, 26.6, 0.5, 45, 0.5);
    for (const [du, dz] of [[-0.35, -0.35], [-0.35, 0.35], [0.4, 0]] as Array<[number, number]>) bar(m, "mast", [25.4 + du, 42.35, dz], [25.4 + du * 0.3, 46.2, dz * 0.3], 0.08, 4);
    solid(m, "mast", 25.2, 25.6, 45.1, 45.2, -0.8, 0.8);
    solid(m, "mast", 25.25, 25.55, 46.2, 46.32, -1.1, 1.1);
    for (const [u, z] of [[32.4, 6.6], [32.4, -6.6], [19, 6.6], [19, -6.6]] as Array<[number, number]>) bar(m, "rope", [27.3, 42.2, Math.sign(z) * 2], [u, roof + 0.1, z], 0.035, 3);
  });
  m.scope("wheelhouse roof", () => {
    rail(m, [[18, -7.6], [18, 7.6], [33.5, 7.6], [33.5, -7.6], [18, -7.6]], roof, "house");
    solid(m, "eaves", 33.35, 33.95, roof - 0.42, roof + 0.05, -6.2, 6.2);
    // the satellite dome to port, the small domes and the whip aerials
    post(m, "mast", 30.6, -5.2, roof - 0.05, 36.1, 0.28, 0.2, 8);
    dome(m, 30.6, -5.2, 36.75, 0.85);
    post(m, "mast", 22, 5.6, roof - 0.05, 35.6, 0.12, 0.12, 6);
    dome(m, 22, 5.6, 35.85, 0.38);
    for (const z of [6.8, -6.8]) post(m, "mast", 20.4, z, roof - 0.05, 39.6, 0.06, 0.03, 4);
    block(m, "houseTrim", 31.2, 32, roof - 0.05, roof + 1.1, 1.6, 2.2);
  });
}

function dome(m: MeshBuilder, u: number, z: number, y: number, r: number): void {
  const n = 10;
  const ring = (f: number): Ring => Array.from({ length: n }, (_, k): [number, number] => {
    const a = -(k / n) * Math.PI * 2;
    return [u - L / 2 + Math.cos(a) * r * f, z + Math.sin(a) * r * f];
  });
  m.loft("white", ring(0.62), y - r * 0.85, ring(1), y - r * 0.1, false);
  m.loft("white", ring(1), y - r * 0.1, ring(0.78), y + r * 0.6, false);
  m.loft("white", ring(0.78), y + r * 0.6, ring(0.2), y + r, true);
}

// --- the stern ---------------------------------------------------------------------

function drawStern(m: MeshBuilder): void {
  m.scope("freefall lifeboat", () => {
    // the boat hangs nose down on its ramp, to port of the centre line
    const z = -2.5;
    const a: Vec3 = [5.6, 27.1, z];
    const b: Vec3 = [1.7, 21.5, z];
    const len = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const d: Vec3 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len, 0];
    const n: Vec3 = [-d[1], d[0], 0];
    const st: Array<[number, number, number]> = [[0, 0.75, 0.85], [0.08, 1.05, 1.15], [0.3, 1.2, 1.25], [0.68, 1.2, 1.15], [0.86, 0.85, 0.85], [1, 0.12, 0.15]];
    const rings = st.map((s) => Array.from({ length: 10 }, (_, k): Vec3 => {
      const f = (k / 10) * Math.PI * 2;
      const o = Math.sin(f) * s[2];
      return at(a[0] + d[0] * len * s[0] + n[0] * o, a[1] + d[1] * len * s[0] + n[1] * o, z + Math.cos(f) * s[1]);
    }));
    const skin = new Skin();
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < 10; k++) skin.quad(rings[i]![k]!, rings[i]![(k + 1) % 10]!, rings[i + 1]![(k + 1) % 10]!, rings[i + 1]![k]!, true);
    for (let k = 1; k + 1 < 10; k++) skin.tri(rings[0]![0]!, rings[0]![k]!, rings[0]![k + 1]!);
    skin.draw(m, "boat");
    // the helmsman's cabin on its back, with its windows
    const at2 = (t: number, h: number, dz: number): Vec3 => at(a[0] + d[0] * t + n[0] * h * -1, a[1] + d[1] * t + n[1] * h * -1, z + dz);
    m.slab("boat", [at2(0.6, 1.65, -0.6), at2(2, 1.6, -0.6), at2(2, 1.6, 0.6), at2(0.6, 1.65, 0.6)], [n[0] * 0.8, n[1] * 0.8, 0]);
    const g = new Skin();
    for (const s of [1, -1]) g.quad(at2(1.1, 1.67, s * 0.28 - 0.2), at2(1.6, 1.66, s * 0.28 - 0.2), at2(1.6, 1.66, s * 0.28 + 0.2), at2(1.1, 1.67, s * 0.28 + 0.2));
    g.draw(m, "glass");
    // the ramp's frame: two rails from the deck over a knee up to the head's cross beam
    for (const s of [1, -1]) {
      const zr = z + s * 1.55;
      bar(m, "house", [1.4, DECK - 0.05, zr], [1.2, 22.1, zr], 0.26, 6);
      bar(m, "house", [1.2, 21.9, zr], [5.8, 28.35, zr], 0.26, 6, true);
      bar(m, "house", [4.7, 25.1, zr], [3.9, 25.7, zr], 0.16, 5);
      bar(m, "house", [2.2, 23.2, zr], [4.6, DECK, zr], 0.14, 5);
    }
    bar(m, "house", [5.8, 28.35, z - 1.75], [5.8, 28.35, z + 1.75], 0.24, 6, true);
  });
  m.scope("after deck", () => {
    for (const [u, z] of [[5, 3.6], [5, 8], [6.5, -8]] as Array<[number, number]>) {
      block(m, "gear", u - 1, u + 1, DECK - 0.05, DECK + 0.6, z - 1.6, z + 1.6);
      for (const k of [-1.5, 0, 1.4]) bar(m, "gear", [u, DECK + 1.2, z + k], [u, DECK + 1.2, z + k + 0.18], 0.95, 10, true);
      bar(m, "rope", [u, DECK + 1.2, z - 1.4], [u, DECK + 1.2, z + 1.4], 0.65, 8);
    }
    for (const z of [-5.4, -0.2, 2.4, 5.4]) block(m, "gear", 0.35, 1, DECK - 0.05, DECK + 0.95, z - 0.55, z + 0.55);
    for (const s of [1, -1]) for (const u of [9.5, 17, 24]) for (const k of [0, 0.9]) post(m, "gear", u + k, s * (sideAt(u, DECK) - 1.4), DECK - 0.05, DECK + 0.8, 0.26, 0.26, 8);
    rail(m, [[0.2, -6.4], [0.2, 6.4]], DECK, "rail", 1.1, 2.6);
    post(m, "rail", 0.45, 1.2, DECK - 0.05, 23.4, 0.06, 0.04, 5);
  });
}

// --- the spec ----------------------------------------------------------------------

const WHEELHOUSE: Item = {
  k: "tier", u: [18, 33.3], y: [BRIDGE - 0.02, 34.2], hw: 7.4, lip: 0.45, name: "wheelhouse",
  windows: [{ y: 1.3, h: 0.95, w: 1.7, pitch: 2.5, from: 27, to: 31.9 }, { y: 1.4, h: 0.75, w: 0.8, pitch: 3, from: 20.5, to: 23.5 }],
  front: { y: 1.3, h: 0.95, w: 1.6, n: 8 },
};

export function productTankerSpec(p?: ParamValues): ShipSpec {
  const livery = pick(PRODUCT_PARAMS, p, "livery");
  const own = LIVERIES[livery]!;
  return {
    kind: "cargo",
    hull: HULL,
    livery: { ...own, pipe: livery === "red" ? "#a65a4e" : own.gear!, vent: livery === "navy" ? own.gear! : own.house!, lamp: "#b9c4c2", radar: livery === "red" ? "#f0f0ec" : "#4c5f7c" },
    items: [
      { k: "mooring", at: [168, 178.6], hw: 9, s: 0.9, mat: "gear", name: "forecastle bollards" },
      { k: "edgeRail", u: [0.6, 165.6], h: 1.1, pitch: 3, mat: "rail" },
      WHEELHOUSE,
      // the ship's highest point: the game's draftFrac is measured on this list
      { k: "mast", u: 25.4, y: [46.25, 47.4], r: 0.09, mat: "mast", name: "topmast" },
    ],
  };
}

export function shipProductTanker(p?: ParamValues): MeshBuilder {
  const m = worldShip(productTankerSpec(p));
  m.scope("bow", () => drawBow(m));
  m.scope("cargo deck", () => drawDeck(m));
  m.scope("house", () => drawHouse(m));
  m.scope("funnel and masts", () => {
    drawFunnel(m);
    drawMast(m);
  });
  m.scope("stern", () => drawStern(m));
  return m;
}

/** The distant model's blocks: the pipes along the deck, the house, its bridge wings, the casing, the funnel and the mast. */
export function shipProductTankerLod(p?: ParamValues): MeshBuilder {
  const box = (u0: number, u1: number, z: number, y0: number, y1: number, mat: string): Item => ({ k: "box", u: [u0, u1], z: [-z, z], y: [y0, y1], mat });
  return shipLod({
    ...productTankerSpec(p),
    items: [
      box(13, FRONT, WALL, DECK, BRIDGE, "house"),
      box(18, 33.4, 7.5, BRIDGE, 34.2, "house"),
      box(31, FRONT, HB, 29.8, BULWARK, "house"),
      box(13.1, 18.2, 2.7, C_DECK, 38, "funnel"),
      box(44, 156, 7.4, DECK, 21.6, "gear"),
      { k: "mast", u: 27.4, y: [34, 47.4], r: 0.6, mat: "mast" },
    ],
  });
}
