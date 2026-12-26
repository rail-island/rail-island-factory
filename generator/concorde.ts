// Concorde (docs/models/world-aircraft.md), measured on photographs (assets/concorde/SOURCES.md).
//
// `d` is metres behind the nose tip, y above the ground, z across. Along the side: G-BOAB
// parked at Heathrow, 17.37 px/m (the 61.66 m from the nose to the tail cone). In plan: the
// aircraft from below, both wings averaged:
//   fuselage 2.88 m wide, 3.32 m deep, the keel at 3.41 and the crown at 6.73; the nose tip at
//   3.85, the crown 4.95 at d 4.9 (the visor's foot), 5.52 at 6.6, full height only at 18.7;
//   the keel rises from d 47 to the tail cone's tip at 6.56, the crown stays level;
//   cabin windows 0.5 m apart, tiny, at 5.75; doors at d 11.8, 27.2 and 45.5;
//   wing: an ogee leading edge from d 17.2 at the fuselage to 45.6 at the tip, almost straight
//   trailing edge at d 47; engines paired in boxes from z 3.95 to 6.7, the raked intakes at
//   d 34.2, dark nozzles from 41.4 to 47.2;
//   fin: a long low fillet from d 43.9, then the steep leading edge to d 53.2 at 12.2 m;
//   nose wheels d 18.7, the four-wheel main bogies d 36.9 at z 3.86 (18.19 m, 7.72 m).
//   the Air France scheme: F-BVFB at Paris, 19.98 px/m.
//
// The nose ahead of the windscreen, visor included, is the part `nose`, which the clip `nose`
// turns down 12.5 degrees, the landing setting; the flat windscreen shows behind it then.
//
// Axes: nose at +X, +Y up, wings along Z, wheels on y = 0.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { PALETTE, axleY, body, curve, fan, fanTris, gridTris, lerp, oval, ovalOutline, rod, skinAng, skinDecal, skinY, splitLong, wheel, type P2, type Station } from "./airframeShapes.ts";
import { airLod } from "./lodAir.ts";
import { lodPolygon } from "./lodKit.ts";
import { axisQuat } from "./propellers.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

const HALF = 30.83;
const x = (d: number): number => HALF - d;
const at = (d: number, y: number, z: number): Vec3 => [x(d), y, z];
const SIDES = [-1, 1];

const MATS: Record<string, MaterialSpec> = {
  ...PALETTE,
  door: { color: "#eeedea", roughness: 0.4 },
  under: { color: "#dcdee0", roughness: 0.45 },
  seam: { color: "#b4b8bd", roughness: 0.5 },
  nozzle: { color: "#3a3a3c", metallic: 0.3, roughness: 0.5 },
  bore: { color: "#17181a", roughness: 0.8 },
  title: { color: "#0f1e50", roughness: 0.4 },
};
/** Each livery's own colours. */
const PAINT: Record<string, Record<string, MaterialSpec>> = {
  britishAirways: { baRed: { color: "#d8202f", roughness: 0.4 }, baBlue: { color: "#14235c", roughness: 0.4 } },
  airFrance: { afBlue: { color: "#1f1c70", roughness: 0.4 }, afRed: { color: "#d5101c", roughness: 0.4 }, afStar: { color: "#e8c64a", roughness: 0.5 } },
};
const paletteOf = (livery: string): Record<string, MaterialSpec> => ({ ...MATS, ...PAINT[livery] });

// --- the fuselage --------------------------------------------------------------------------

const crown = /* @__PURE__ */ curve([[0, 3.87], [1.44, 4.2], [2.6, 4.49], [3.74, 4.74], [4.9, 4.97], [5.75, 5.22], [6.6, 5.53], [7.2, 5.69], [8.35, 5.88], [9.5, 6.12], [10.65, 6.3], [13, 6.5], [15.25, 6.62], [18.7, 6.73], [55, 6.73], [59, 6.68], [61.64, 6.6]]);
const keel = /* @__PURE__ */ curve([[0, 3.83], [1.44, 3.76], [2.6, 3.66], [3.74, 3.58], [6, 3.48], [9.5, 3.42], [13, 3.41], [44, 3.41], [47, 3.57], [50, 4.02], [52.1, 4.43], [53.25, 4.6], [55.55, 5.05], [57.9, 5.73], [59, 6.02], [61.64, 6.53]]);
const halfWidth = /* @__PURE__ */ curve([[0, 0.02], [1.44, 0.33], [2.6, 0.55], [3.74, 0.73], [5.5, 0.94], [7.2, 1.09], [9.5, 1.25], [12, 1.37], [15.25, 1.44], [46, 1.44], [50, 1.32], [53.25, 1.06], [56, 0.75], [59, 0.38], [61.64, 0.035]]);
const HINGE = 6.85;
const DROOP = 12.5;
const DS = [0.08, 0.7, 1.44, 2.6, 3.74, 4.9, 5.75, 6.4, HINGE, 7.5, 8.35, 9.5, 10.65, 13, 15.25, 18.7, 31, 44, 45.5, 47, 48.5, 50, 52.1, 53.25, 55.55, 57.2, 59, 60.4, 61.64];
const section = (d: number, f = 1): Station => {
  const [t, b] = [crown(d), keel(d)];
  return { a: x(d), sec: oval(30, 0, (t + b) / 2, halfWidth(d) * f, ((t - b) / 2) * f, ((t - b) / 2) * f) };
};
/** The stations from d0 to d1, tail first (rising x). */
const stations = (d0: number, d1: number): Station[] => DS.filter((d) => d >= d0 && d <= d1).reverse().map((d) => section(d));
const HULL = /* @__PURE__ */ stations(0, 62);

/** Decals mirrored to both sides, each corner laid on the skin. */
function onSides(m: MeshBuilder, mat: string, polys: P2[][], off: number, bands = 3, steps = 1): void {
  for (const s of SIDES) for (const poly of polys) m.facets(mat, skinDecal("x", HULL, poly.map(([d, y]): P2 => [x(d), y]), s, off, bands, steps), [0, 0, s]);
}

/** A strip between two polylines of the same length in (d, y), as convex quads. */
const strip = (a: P2[], b: P2[]): P2[][] => a.slice(1).map((_, i) => [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!]);

const rect = (d0: number, d1: number, y0: number, y1: number): P2[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const DOORS: Array<[number, number, number, number]> = [[11.4, 12.2, 4.3, 5.6], [26.7, 27.6, 4.65, 5.93], [45.1, 45.9, 4.66, 6.0]];

function nose(m: MeshBuilder): void {
  const st = stations(0, HINGE);
  m.scope("skin", () => {
    body(m, "white", "x", st);
    fan(m, "white", "x", st[st.length - 1]!.sec, st[st.length - 1]!.a, 1, at(0, 3.85, 0));
  });
  // the visor: two panes a side over the crown, foot at d 5.05
  m.scope("visor", () => {
    const pane = (s: number, a0: number, a1: number, head: [number, number], foot: [number, number]): void => {
      m.facets("glass", gridTris((u, v) => {
        const ang = lerp(a0, a1, u);
        return skinAng("x", HULL, x(lerp(lerp(foot[0], foot[1], u), lerp(head[0], head[1], u), v)), s > 0 ? ang : Math.PI - ang, 0.02);
      }, 4, 5), [0.4, 1, s * 0.5]);
    };
    const rad = Math.PI / 180;
    for (const s of SIDES) {
      pane(s, 88.5 * rad, 66 * rad, [6.62, 6.68], [5.05, 5.3]);
      pane(s, 62.5 * rad, 43 * rad, [6.68, 6.74], [5.36, 5.85]);
    }
  });
}

function fuselage(m: MeshBuilder, livery: string): void {
  m.scope("skin", () => {
    const st = stations(HINGE, 62);
    body(m, "white", "x", st);
    fan(m, "darkGrey", "x", st[0]!.sec, st[0]!.a, -1, at(61.66, 6.565, 0));
  });
  // the flight deck's front inside the visor, seen with the nose down: dark glass over a white bulkhead
  m.scope("windscreen", () => {
    const st = [section(6.0, 0.88), section(6.4, 0.92), section(HINGE + 0.3, 0.95)].reverse();
    body(m, "white", "x", st);
    fan(m, "white", "x", st[2]!.sec, st[2]!.a, 1);
    for (const s of SIDES) m.facets("glass", gridTris((u, v) => {
      const ang = lerp(87, 40, u) * (Math.PI / 180);
      return skinAng("x", st, x(lerp(6.05, 6.8, v)), s > 0 ? ang : Math.PI - ang, 0.02);
    }, 4, 2), [0.4, 1, s * 0.5]);
  });
  m.spin("nose", at(HINGE, keel(HINGE) + 0.05, 0), () => nose(m));
  m.scope("cockpit side windows", () => onSides(m, "glass", [
    [[7.02, 5.13], [7.42, 5.14], [7.2, 5.5], [7.05, 5.5]], [[7.5, 5.13], [7.93, 5.17], [7.76, 5.53], [7.44, 5.51]],
  ], 0.025, 3));
  m.scope("cabin windows", () => {
    const polys: P2[][] = [];
    for (let i = 0; i <= 57; i++) {
      const d = 15.3 + i * 0.5;
      if (DOORS.some(([a, b]) => d > a - 0.2 && d < b + 0.2)) continue;
      polys.push(ovalOutline(d, 5.75, 0.085, 0.12, 6));
    }
    onSides(m, "glass", polys, 0.02, 1);
  });
  m.scope("doors", () => {
    for (const [d0, d1, y0, y1] of DOORS) {
      // the leaf: the game boards by the panels named `door` (boardingDoor.ts)
      onSides(m, "door", [rect(d0, d1, y0, y1)], 0.012, 4);
      onSides(m, "seam", [rect(d0 - 0.05, d0, y0, y1), rect(d1, d1 + 0.05, y0, y1), rect(d0 - 0.05, d1 + 0.05, y1, y1 + 0.05), rect(d0 - 0.05, d1 + 0.05, y0 - 0.05, y0)], 0.02, 4);
      onSides(m, "glass", [ovalOutline((d0 + d1) / 2, 5.45, 0.07, 0.1, 6)], 0.03, 1);
    }
  });
  // the strakes behind the nose, thin plates standing out of the skin
  m.scope("strakes", () => {
    for (const s of SIDES) {
      const z = (d: number): number => halfWidth(d) * 0.94;
      m.slab("white", [at(6.95, 4.2, s * z(6.95)), at(7.3, 4.2, s * (z(7.3) + 0.36)), at(8.7, 4.2, s * (z(8.7) + 0.36)), at(8.8, 4.2, s * z(8.8))], [0, 0.05, 0]);
    }
  });
  m.scope("vents", () => onSides(m, "darkGrey", [ovalOutline(11.9, 3.98, 0.22, 0.09, 8), ovalOutline(12.85, 3.98, 0.27, 0.09, 8)], 0.02, 2));
  m.scope("titles", () => {
    const ba = livery !== "airFrance";
    const [text, h, y, c] = ba ? ["BRITISH AIRWAYS", 0.46, 4.72, 16.4] as const : ["AIR FRANCE", 0.6, 4.78, 17.9] as const;
    const [w, gap] = ba ? [0.27, 0.09] : [0.72, 0.16];
    const width = strokeWidth(text, w, gap);
    for (const s of SIDES) {
      const uv = strokeText(text, s > 0 ? x(c) - width / 2 : x(c) + width / 2, y, h, w, gap, s < 0, ba ? 0.075 : 0.17);
      m.facets("title", splitLong(uv, 0.5).map(([u, v]) => skinY("x", HULL, u, v, s, 0.03)), [0, 0, s]);
    }
  });
  if (livery === "britishAirways") m.scope("speedmarque", () => {
    // the ribbon over the front door, laid over the door's outline
    onSides(m, "baRed", strip(
      [[14.3, 5.66], [13.2, 5.68], [12, 5.68], [10.9, 5.66], [10.35, 5.58], [9.95, 5.4], [9.8, 5.18]],
      [[14.3, 5.64], [13.2, 5.46], [12, 5.38], [10.9, 5.34], [10.6, 5.3], [10.35, 5.24], [9.95, 5.12]]), 0.055, 2, 2);
    onSides(m, "baBlue", strip([[11.4, 4.68], [10.7, 4.92], [10.25, 5.12], [9.8, 5.18]], [[11.4, 4.66], [10.7, 4.54], [10.25, 4.54], [9.86, 4.84]]), 0.055, 3, 2);
  });
  m.scope("beacon", () => rod(m, "white", at(17.6, 6.6, 0), at(17.9, 7.05, 0), 0.05, 6));
}

// --- the wing ------------------------------------------------------------------------------

/** Half-span position, leading and trailing edges (d), their heights, thickness. */
type Rib = [s: number, lead: number, trail: number, yl: number, yt: number, thick: number];
const RIBS: Rib[] = [
  [0.95, 16.4, 47.2, 4.36, 4.3, 0.8], [1.3, 17.2, 47.2, 4.36, 4.27, 0.78], [2.13, 20.6, 47.15, 4.27, 4.18, 0.7], [3.05, 24.3, 47.1, 4.14, 4.1, 0.62], [4.0, 27.2, 47, 4.0, 4.02, 0.55],
  [4.95, 29.5, 46.95, 3.87, 3.94, 0.49], [7, 33.8, 46.8, 3.62, 3.76, 0.37], [8.5, 35.8, 46.65, 3.5, 3.64, 0.3], [9.6, 37.4, 46.5, 3.42, 3.54, 0.25], [10.7, 39.3, 46.35, 3.35, 3.46, 0.19],
  [11.6, 41, 46.25, 3.31, 3.4, 0.14], [12.4, 43.1, 46.15, 3.29, 3.35, 0.09], [12.8, 45.5, 46.1, 3.3, 3.32, 0.03],
];
const FOIL: P2[] = [[0, 0], [0.03, 0.3], [0.18, 0.5], [0.5, 0.42], [0.88, 0.14], [1, 0.03], [1, -0.03], [0.88, -0.14], [0.5, -0.42], [0.18, -0.5], [0.03, -0.3]];
const UPPER = 5;
const onRib = (r: Rib, f: number, t: number, s: number): Vec3 => at(lerp(r[1], r[2], f), lerp(r[3], r[4], f) + t * r[5], s * r[0]);
/** The rib at half-span position z. */
function ribAt(z: number): Rib {
  let i = 0;
  while (i + 2 < RIBS.length && z > RIBS[i + 1]![0]) i++;
  const [a, b] = [RIBS[i]!, RIBS[i + 1]!];
  const t = (z - a[0]) / (b[0] - a[0]);
  return a.map((v, k) => lerp(v, b[k]!, t)) as Rib;
}
/** The foil's half thickness at chord fraction f, as a fraction of the thickness. */
function half(f: number): number {
  let i = 0;
  while (i + 1 < UPPER && f > FOIL[i + 1]![0]) i++;
  return lerp(FOIL[i]![1], FOIL[i + 1]![1], (f - FOIL[i]![0]) / (FOIL[i + 1]![0] - FOIL[i]![0]));
}
/** The height of the wing's skin at (d, z), up or down side. */
const wingY = (d: number, z: number, up: number): number => {
  const r = ribAt(z);
  const f = Math.min(1, Math.max(0, (d - r[1]) / (r[2] - r[1])));
  return lerp(r[3], r[4], f) + up * half(f) * r[5];
};

function wing(m: MeshBuilder, s: number): void {
  const n = FOIL.length;
  m.scope("skin", () => {
    for (let i = 0; i + 1 < RIBS.length; i++) for (let k = 0; k < n; k++) {
      const [p, q] = [FOIL[k]!, FOIL[(k + 1) % n]!];
      const [a, b] = [RIBS[i]!, RIBS[i + 1]!];
      const quad = [onRib(a, p[0], p[1], s), onRib(a, q[0], q[1], s), onRib(b, q[0], q[1], s), onRib(b, p[0], p[1], s)];
      m.facets(k < UPPER ? "white" : k === n - 1 ? "darkGrey" : "under", fanTris(quad), k === UPPER ? [-1, 0, 0] : [0, k < UPPER ? 1 : -1, 0]);
    }
    m.facets("white", fanTris(FOIL.map(([f, t]) => onRib(RIBS[RIBS.length - 1]!, f, t, s))), [0, 0, s]);
  });
  // the elevons' hinge line and the gaps between the three pairs
  m.scope("elevons", () => {
    const zs = [1.7, 2.8, 3.8, 4.9, 6, 7, 8.5, 9.6, 10.7, 11.6, 12.2];
    const hinge = (z: number): number => ribAt(z)[2] - Math.min(2.1, (ribAt(z)[2] - ribAt(z)[1]) * 0.45);
    for (let i = 0; i + 1 < zs.length; i++) {
      const [a, b] = [zs[i]!, zs[i + 1]!];
      const p = (z: number, dd: number): Vec3 => at(hinge(z) + dd, wingY(hinge(z) + dd, z, 1) + 0.015, s * z);
      m.facets("seam", fanTris([p(a, 0), p(b, 0), p(b, 0.05), p(a, 0.05)]), [0, 1, 0]);
    }
    for (const z of [3.9, 6.8, 9.3]) {
      const p = (f: number, dz: number): Vec3 => { const d = lerp(hinge(z) + 0.06, ribAt(z)[2] - 0.02, f); return at(d, wingY(d, z + dz, 1) + 0.015, s * (z + dz)); };
      m.facets("seam", [...fanTris([p(0, 0), p(0.5, 0), p(0.5, 0.05), p(0, 0.05)]), ...fanTris([p(0.5, 0), p(1, 0), p(1, 0.05), p(0.5, 0.05)])], [0, 1, 0]);
    }
  });
}

// --- the engines ---------------------------------------------------------------------------

const [ZI, ZO] = [3.95, 6.7];
const ZM = (ZI + ZO) / 2;
const FLOOR = /* @__PURE__ */ curve([[35.0, 2.02], [36.5, 1.78], [38.5, 1.66], [41.4, 1.66], [44.5, 1.86], [46.5, 2.12]]);
const LIP = 35.0;
const RAKE = 34.15;
const REAR = 46.5;

/** One pair of engines: a box under the wing, raked intakes with a splitter, the dark nozzle bay and two round nozzles. */
function engines(m: MeshBuilder, s: number): void {
  const roof = (d: number, z: number): number => wingY(d, z, -1) + 0.05;
  const T = 0.07;
  // the walls: outer skin along z = const, from the raked lip to the rear
  const wall = (mat: string, z: number, out: number, ds: number[]): void => {
    for (let i = 0; i + 1 < ds.length; i++) {
      const [a, b] = [ds[i]!, ds[i + 1]!];
      m.facets(mat, fanTris([at(a, FLOOR(a) + 0.22, s * z), at(b, FLOOR(b) + 0.22, s * z), at(b, roof(b, z), s * z), at(a, roof(a, z), s * z)]), [0, 0, s * out]);
    }
  };
  const under = (mat: string, ds: number[]): void => {
    for (let i = 0; i + 1 < ds.length; i++) {
      const [a, b] = [ds[i]!, ds[i + 1]!];
      const strips: Array<[P2, P2, Vec3]> = [[[ZI, 0.22], [ZI + 0.2, 0], [0, -1, -s]], [[ZI + 0.2, 0], [ZO - 0.2, 0], [0, -1, 0]], [[ZO - 0.2, 0], [ZO, 0.22], [0, -1, s]]];
      for (const [p, q, n] of strips) m.facets(mat, fanTris([at(a, FLOOR(a) + p[1], s * p[0]), at(b, FLOOR(b) + p[1], s * p[0]), at(b, FLOOR(b) + q[1], s * q[0]), at(a, FLOOR(a) + q[1], s * q[0])]), n);
    }
  };
  m.scope("cowl", () => {
    const ds = [LIP, 36.5, 38.5, 41.4];
    wall("under", ZI, -1, ds);
    wall("under", ZO, 1, ds);
    under("under", ds);
  });
  m.scope("nozzle bay", () => {
    const ds = [41.4, 44.5, REAR];
    wall("nozzle", ZI, -1, ds);
    wall("nozzle", ZO, 1, ds);
    under("nozzle", ds);
    const f = FLOOR(REAR);
    m.facets("bore", fanTris([at(REAR, f + 0.22, s * ZI), at(REAR, f, s * (ZI + 0.2)), at(REAR, f, s * (ZO - 0.2)), at(REAR, f + 0.22, s * ZO), at(REAR, roof(REAR, ZO), s * ZO), at(REAR, roof(REAR, ZI), s * ZI)]), [-1, 0, 0]);
    // the auxiliary doors' slots under the cowl
    for (const z of [ZI + 0.7, ZO - 0.7]) m.facets("darkGrey", fanTris([at(37.0, FLOOR(37) - 0.015, s * (z - 0.4)), at(37.0, FLOOR(37) - 0.015, s * (z + 0.4)), at(37.35, FLOOR(37.35) - 0.015, s * (z + 0.4)), at(37.35, FLOOR(37.35) - 0.015, s * (z - 0.4))]), [0, -1, 0]);
  });
  m.scope("intakes", () => {
    // raked cheeks and the splitter, plates ahead of the lower lip
    for (const [z, t] of [[ZI, T], [ZM - T / 2, T], [ZO - T, T]] as const) {
      const yb = FLOOR(LIP) + (z === ZM - T / 2 ? 0.04 : 0.22);
      m.slab("under", [at(LIP, yb, s * z), at(LIP, roof(LIP, z) + 0.05, s * z), at(RAKE, roof(RAKE, Math.min(z, 6.4)) + 0.05, s * z)], [0, 0, s * t]);
    }
    for (const [a, b] of [[ZI + T, ZM - T / 2], [ZM + T / 2, ZO - T]] as const) {
      const back = LIP + 1.5;
      const [y0, y1] = [FLOOR(LIP) + 0.08, roof(LIP, (a + b) / 2)];
      // the throat: dark walls, a light ramp overhead
      m.facets("bore", fanTris([at(back, y0, s * a), at(back, y0, s * b), at(back, y1, s * b), at(back, y1, s * a)]), [1, 0, 0]);
      m.facets("darkGrey", fanTris([at(LIP, y0, s * a), at(back, y0, s * a), at(back, y1, s * a), at(LIP, y1, s * a)]), [0, 0, s]);
      m.facets("darkGrey", fanTris([at(LIP, y0, s * b), at(back, y0, s * b), at(back, y1, s * b), at(LIP, y1, s * b)]), [0, 0, -s]);
      m.facets("darkGrey", fanTris([at(LIP, y0, s * a), at(back, y0, s * a), at(back, y0, s * b), at(LIP, y0, s * b)]), [0, 1, 0]);
      m.facets("metalGrey", fanTris([at(RAKE + 0.35, y1 - 0.03, s * a), at(back, y0 + 0.75, s * a), at(back, y0 + 0.75, s * b), at(RAKE + 0.35, y1 - 0.03, s * b)]), [0.3, -1, 0]);
    }
    // the lip's front edges
    const f = FLOOR(LIP);
    const face = (o: P2[]): void => m.facets("alloy", fanTris(o.map(([z, y]) => at(LIP, y, s * z))), [1, 0, 0]);
    face([[ZI, f + 0.22], [ZI + 0.2, f], [ZI + 0.2, f + 0.08], [ZI + T, f + 0.22]]);
    face([[ZO, f + 0.22], [ZO - 0.2, f], [ZO - 0.2, f + 0.08], [ZO - T, f + 0.22]]);
    face([[ZI + 0.2, f], [ZO - 0.2, f], [ZO - 0.2, f + 0.08], [ZI + 0.2, f + 0.08]]);
  });
  m.scope("nozzles", () => {
    for (const z of [ZI + 0.7, ZO - 0.7]) {
      const c = 2.86;
      const ring = (d: number, r: number): Station => ({ a: x(d), sec: oval(16, s * z, c, r, r, r) });
      body(m, "nozzle", "x", [ring(47.2, 0.55), ring(REAR, 0.64)]);
      m.tube("metalGrey", "x", s * z, c, 0.552, 0.47, x(47.24), x(47.05), 16);
      fan(m, "bore", "x", ring(47.06, 0.47).sec, x(47.06), -1);
    }
  });
}

// --- the fin -------------------------------------------------------------------------------

const FIN_TOP = 12.2;
/** Height, leading and trailing edge, thickness. */
const FIN: Array<[y: number, lead: number, trail: number, thick: number]> = [
  [6.6, 43.2, 57.35, 0.3], [6.8, 43.9, 57.3, 0.34], [7.15, 45.1, 57.24, 0.35], [7.54, 46.3, 57.17, 0.35], [8.46, 48.6, 57, 0.33], [8.8, 49.2, 56.94, 0.32], [9.26, 49.8, 56.85, 0.3], [10.33, 50.95, 56.64, 0.25], [FIN_TOP, 53.2, 56.3, 0.14],
];
const FIN_FOIL: P2[] = [[0, 0], [0.06, 0.22], [0.3, 0.5], [0.7, 0.32], [1, 0.04]];
function finRing(y: number): [number, number, number, number] {
  let i = 0;
  while (i + 2 < FIN.length && y > FIN[i + 1]![0]) i++;
  const [a, b] = [FIN[i]!, FIN[i + 1]!];
  const t = (y - a[0]) / (b[0] - a[0]);
  return a.map((v, k) => lerp(v, b[k]!, t)) as [number, number, number, number];
}
/** The fin's half thickness at (d, y). */
function finZ(d: number, y: number): number {
  const r = finRing(y);
  const f = Math.min(1, Math.max(0, (d - r[1]) / (r[2] - r[1])));
  let i = 0;
  while (i + 2 < FIN_FOIL.length && f > FIN_FOIL[i + 1]![0]) i++;
  const [a, b] = [FIN_FOIL[i]!, FIN_FOIL[i + 1]!];
  return lerp(a[1], b[1], (f - a[0]) / (b[0] - a[0])) * r[3];
}
/** The point of the strip at u along, v across, kept inside the fin. */
const across = (a: P2[], b: P2[], u: number, v: number): P2 => {
  const k = Math.min(a.length - 2, Math.floor(u * (a.length - 1)));
  const t = u * (a.length - 1) - k;
  const [p, q] = [a, b].map((l): P2 => [lerp(l[k]![0], l[k + 1]![0], t), lerp(l[k]![1], l[k + 1]![1], t)]) as [P2, P2];
  const y = lerp(p[1], q[1], v);
  const r = finRing(y);
  return [Math.min(r[2] - 0.02, Math.max(r[1] + 0.05, lerp(p[0], q[0], v))), y];
};

interface FinField { mat: string; top: P2[]; bot: P2[]; nv: number }
/** Four points along the line from p to q. */
const spread = (p: P2, q: P2): P2[] => [0, 1 / 3, 2 / 3, 1].map((u): P2 => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)]);
/** The fin's fields, each a strip between two edges in (d, y), trailing edge first. */
const FIN_ART: Record<string, FinField[]> = {
  // "Chatham Dockyard", the wavy Union Flag, off G-BOAB
  britishAirways: [
    { mat: "baRed", nv: 2, top: [[56.62, 10.56], [55.55, 10.41], [54.1, 10.33], [53, 10.36], [51.93, 10.39]], bot: [[56.85, 9.35], [55.55, 9.58], [54.1, 9.61], [52.7, 9.55], [51.0, 9.55]] },
    { mat: "baBlue", nv: 3, top: [[56.95, 8.98], [56.13, 9.12], [55.27, 9.32], [54.4, 9.38], [53.37, 9.32], [52.33, 9.21]], bot: [[57.03, 8.52], [56.42, 8.29], [55.78, 8.17], [55.15, 8.4], [54.29, 8.86], [52.33, 9.19]] },
    { mat: "baRed", nv: 3, top: [[57.17, 7.88], [56.42, 7.71], [55.55, 7.82], [54.69, 8.23], [53.71, 8.66], [52.1, 8.89], [50.78, 9.38]], bot: [[57.26, 6.95], [56.42, 7.31], [55.27, 7.45], [54.23, 7.31], [53.25, 7.82], [52.39, 8.31], [50.03, 8.63]] },
  ],
  // the scheme of 1976 off F-BVFB: four blue stripes narrowing aft, then the red one, all cut level at the foot
  airFrance: ([
    ["afBlue", [54.25, 12.20], [48.20, 7.25], [56.01, 12.10], [49.85, 7.25]],
    ["afBlue", [56.01, 11.85], [50.20, 7.25], [56.11, 11.22], [51.10, 7.25]],
    ["afBlue", [56.18, 10.92], [51.60, 7.25], [56.21, 10.65], [52.00, 7.25]],
    ["afBlue", [56.33, 10.22], [52.66, 7.25], [56.34, 10.15], [52.76, 7.25]],
    ["afRed", [56.41, 9.57], [53.60, 7.25], [56.61, 8.35], [55.36, 7.25]],
  ] as Array<[string, P2, P2, P2, P2]>).map(([mat, a0, a1, b0, b1]) => ({ mat, nv: mat === "afRed" ? 2 : 1, top: spread(a0, a1), bot: spread(b0, b1) })),
};

function fin(m: MeshBuilder, livery: string): void {
  m.scope("skin", () => {
    for (const s of SIDES) for (let i = 0; i + 1 < FIN.length; i++) for (let k = 0; k + 1 < FIN_FOIL.length; k++) {
      const p = (r: typeof FIN[number], q: P2): Vec3 => at(lerp(r[1], r[2], q[0]), r[0], s * q[1] * r[3]);
      const [a, b] = [FIN[i]!, FIN[i + 1]!];
      m.facets("white", fanTris([p(a, FIN_FOIL[k]!), p(a, FIN_FOIL[k + 1]!), p(b, FIN_FOIL[k + 1]!), p(b, FIN_FOIL[k]!)]), [0, 0.1, s]);
    }
    for (let i = 0; i + 1 < FIN.length; i++) {
      const [a, b] = [FIN[i]!, FIN[i + 1]!];
      m.facets("white", fanTris([at(a[2], a[0], a[3] * 0.04), at(b[2], b[0], b[3] * 0.04), at(b[2], b[0], -b[3] * 0.04), at(a[2], a[0], -a[3] * 0.04)]), [-1, 0, 0]);
    }
    const t = FIN[FIN.length - 1]!;
    const row = FIN_FOIL.map((q): P2 => [lerp(t[1], t[2], q[0]), q[1] * t[3]]);
    m.facets("white", fanTris([...row.map(([d, z]) => at(d, t[0], z)), ...row.slice(1).reverse().map(([d, z]) => at(d, t[0], -z))]), [0, 1, 0]);
  });
  m.scope("rudder", () => {
    // the hinge line and the split between the two rudders
    const line = (p: P2, q: P2, w: P2, n: number): void => {
      for (const s of SIDES) m.facets("seam", gridTris((u, v) => { const [d, y] = [lerp(p[0], q[0], u) + v * w[0], lerp(p[1], q[1], u) + v * w[1]]; return at(d, y, s * (finZ(d, y) + 0.012)); }, n, 1), [0, 0, s]);
    };
    line([55.2, 7.0], [54.95, 12.0], [0.05, 0], 5);
    line([55.2, 9.46], [56.75, 9.46], [0, 0.05], 2);
  });
  m.scope("fin art", () => {
    for (const s of SIDES) for (const f of FIN_ART[livery]!) m.facets(f.mat, gridTris((u, v) => {
      const [d, y] = across(f.top, f.bot, u, v);
      return at(d, y, s * (finZ(d, y) + 0.035));
    }, (f.top.length - 1) * 2, f.nv), [0, 0, s]);
    // the ring of European stars on Air France's widest stripe
    if (livery === "airFrance") for (const s of SIDES) for (let i = 0; i < 12; i++) {
      const [d, y] = [53.7 + 0.4 * Math.cos((i * Math.PI) / 6), 11.05 + 0.4 * Math.sin((i * Math.PI) / 6)];
      m.facets("afStar", fanTris([[d - 0.055, y], [d, y - 0.055], [d + 0.055, y], [d, y + 0.055]].map(([a, b]) => at(a!, b!, s * (finZ(a!, b!) + 0.05)))), [0, 0, s]);
    }
  });
}

// --- the undercarriage ---------------------------------------------------------------------

function gear(m: MeshBuilder): void {
  m.scope("nose gear", () => {
    const [d, r] = [18.7, 0.39];
    const y = axleY(0, r, 16);
    rod(m, "metalGrey", at(d, 3.6, 0), at(d, y, 0), 0.11, 8);
    rod(m, "metalGrey", at(d, 1.9, 0), at(d - 1.35, 3.55, 0), 0.07, 6);
    rod(m, "alloy", at(d, y, -0.36), at(d, y, 0.36), 0.06, 6);
    for (const s of SIDES) wheel(m, "z", s * 0.3 - 0.11, s * 0.3 + 0.11, [x(d), y], r, r * 0.5, "alloy", 16);
    m.slab("darkGrey", [at(d - 0.22, 1.05, -0.36), at(d - 0.22, 1.05, 0.36), at(d - 0.22, 1.4, 0.36), at(d - 0.22, 1.4, -0.36)], [0.04, 0, 0]);
    for (const s of SIDES) m.slab("white", [at(17.5, 3.5, s * 0.5), at(20.3, 3.5, s * 0.5), at(20.1, 2.75, s * 0.62), at(17.7, 2.75, s * 0.62)], [0, 0, s * 0.04]);
  });
  for (const s of SIDES) m.scope(`${s > 0 ? "right" : "left"} main gear`, () => {
    const [d, z, r, pitch] = [36.9, 3.86, 0.6, 1.67];
    const y = axleY(0, r, 16);
    // the leg stands just inboard of the engines
    const zt = 3.3;
    rod(m, "metalGrey", at(d, 3.9, s * zt), at(d, y + 0.1, s * z * 0.97), 0.17, 10);
    rod(m, "metalGrey", at(d, 2.0, s * lerp(zt, z, 0.55)), at(d - 2.2, 3.75, s * (zt - 0.5)), 0.09, 6);
    rod(m, "metalGrey", at(d, 2.2, s * lerp(zt, z, 0.5)), at(d + 0.2, 3.75, s * 1.7), 0.09, 6);
    rod(m, "steel", at(d - pitch / 2 - 0.15, y, s * z), at(d + pitch / 2 + 0.15, y, s * z), 0.13, 8);
    for (const e of [-1, 1]) {
      const dd = d + (e * pitch) / 2;
      rod(m, "alloy", at(dd, y, s * z - 0.48), at(dd, y, s * z + 0.48), 0.08, 6);
      for (const w of SIDES) wheel(m, "z", s * z + w * 0.34 - 0.17, s * z + w * 0.34 + 0.17, [x(dd), y], r, r * 0.48, "alloy", 16);
    }
    m.slab("under", [at(35.6, 3.55, s * 1.75), at(38.3, 3.55, s * 1.75), at(38.1, 2.5, s * 1.62), at(35.8, 2.5, s * 1.62)], [0, 0, s * 0.05]);
  });
  // the tail bumper's little twin wheels
  m.scope("tail gear", () => {
    rod(m, "metalGrey", at(51.6, 4.6, 0), at(52.1, 3.85, 0), 0.07, 6);
    rod(m, "alloy", at(52.1, 3.85, -0.2), at(52.1, 3.85, 0.2), 0.04, 6);
    for (const s of SIDES) wheel(m, "z", s * 0.15 - 0.06, s * 0.15 + 0.06, [x(52.1), 3.85], 0.18, 0.09, "alloy", 10);
  });
}

// --- the exported builders -----------------------------------------------------------------

const SAMPLES = 8;

/** The aircraft in the livery `britishAirways` or `airFrance`. */
export function concordeModel(livery: string): MeshBuilder {
  const m = new MeshBuilder(paletteOf(livery));
  m.part("airframe", [0, 0, 0], () => {
    m.scope("fuselage", () => fuselage(m, livery));
    m.scope("wings", () => {
      for (const s of SIDES) m.scope(s > 0 ? "right wing" : "left wing", () => {
        m.scope("wing", () => wing(m, s));
        m.scope("engines", () => engines(m, s));
      });
    });
    m.scope("tail", () => m.scope("fin", () => fin(m, livery)));
  });
  m.part("gear", [0, 0, 0], () => gear(m));
  const times = Array.from({ length: SAMPLES + 1 }, (_, i) => i / SAMPLES);
  m.animate({
    name: "nose", times, drive: { drive: "droop" },
    tracks: [{ node: "nose", path: "rotation", values: times.flatMap((u) => axisQuat([0, 0, 1], ((-DROOP * Math.PI) / 180) * u * u * (3 - 2 * u))) }],
  });
  return m;
}

/** The distant model: the ogee wing, the engine boxes and the fin with its fields. */
export function concordeModelLod(livery: string): MeshBuilder {
  const far = [1, 3, 6, 8, 10, 12].map((i) => RIBS[i]!);
  return airLod({
    palette: paletteOf(livery), axis: "x", fuselage: HULL, nose: at(0, 3.85, 0), tail: at(61.66, 6.565, 0), paint: () => "white",
    windscreen: { a0: x(6.7), a1: x(5.05), s: 0.6 },
    wings: [{ axis: "z", mirror: true, mat: "white", stations: far.map(([s, lead, trail, yl, yt, thick]) => ({ s, lead: x(lead), chord: trail - lead, thick: Math.max(0.05, thick), mid: (yl + yt) / 2 })) }],
    fins: [{ chordAxis: "x", rings: [FIN[1]!, FIN[4]!, FIN[8]!].map(([y, lead, trail, thick]) => [y, x(lead), trail - lead, thick, 0] as const), bands: [[-1e3, "white"]] }],
    engines: [],
    parts: [{ draw: (m) => {
      for (const s of SIDES) {
        const box = (mat: string, d0: number, d1: number, b0: number, b1: number): void => {
          for (const [z, o] of [[ZI, -1], [ZO, 1]] as const) lodPolygon(m, mat, [at(d0, b0, s * z), at(d1, b1, s * z), at(d1, 3.7, s * z), at(d0, 3.7, s * z)], [0, 0, s * o]);
          lodPolygon(m, mat, [at(d0, b0, s * ZI), at(d1, b1, s * ZI), at(d1, b1, s * ZO), at(d0, b0, s * ZO)], [0, -1, 0]);
        };
        box("under", 34.6, 41.4, 1.85, 1.66);
        box("nozzle", 41.4, 47, 1.66, 2.15);
        lodPolygon(m, "bore", [at(34.6, 1.85, s * ZI), at(34.6, 1.85, s * ZO), at(34.6, 3.7, s * ZO), at(34.6, 3.7, s * ZI)], [1, 0, 0]);
        lodPolygon(m, "bore", [at(47, 2.15, s * ZI), at(47, 2.15, s * ZO), at(47, 3.7, s * ZO), at(47, 3.7, s * ZI)], [-1, 0, 0]);
      }
    } }, { optional: 1, draw: (m) => {
      for (const s of SIDES) for (const f of FIN_ART[livery]!) {
        const q = [across(f.top, f.bot, 0, 0), across(f.top, f.bot, 1, 0), across(f.top, f.bot, 1, 1), across(f.top, f.bot, 0, 1)];
        lodPolygon(m, f.mat, q.map(([d, y]) => at(d, y, s * 0.2)), [0, 0, s]);
      }
    } }],
  });
}
