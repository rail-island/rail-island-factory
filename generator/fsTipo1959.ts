// The coaches of the Treno Azzurro (fsTrenoAzzurro.ts): the FS Tipo 1959, second class Bz 45.000 and first class
// Az 23.676 - 695, in celeste over blue under a silver roof that runs on over the narrower entrances. Lengths are
// those of the FS works drawing of the 45.000 series (docs/models/fs-treno-azzurro.md, "Measurements"); x runs along
// the coach from the buffers' faces at one end.

import { ngon, type MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { Coach, type Box, type Pt, type Volume } from "./csdCoachParts.ts";

/** Over the buffers; the roof's overhang, the end walls, the full-width body, the bogies. */
export const COACH_LENGTH = 23.612;
const ROOF_END = 0.196, WALL = 0.656, TAPER = 1.66, FULL = 1.95, BOGIE = 3.521, BASE = 2.4, WHEEL = 0.5;
/** Half widths of the body and of the entrances; the foot, the waist, the eaves, the crown. */
const HALF = 1.45, NARROW = 1.1, FOOT = 0.93, WAIST = 2.0, EAVES = 3.21, CROWN = 3.996;
const far = (x: number): number => COACH_LENGTH - x;

export interface Tipo1959 { cls: "1" | "2"; number: string; wide: number }
export const TIPO_1959: Readonly<Record<string, Tipo1959>> = {
  coach: { cls: "2", number: "45724", wide: 1.13 },
  // the first class's compartments are as long, their windows wider
  firstClass: { cls: "1", number: "23694", wide: 1.4 },
};
/** The window boxes [x0, x1], frame included: a narrow one at each end, nine of the compartments between them. */
export function windowsOf(t: Tipo1959): ReadonlyArray<readonly [number, number]> {
  const mid = COACH_LENGTH / 2, row = Array.from({ length: 9 }, (_, i) => mid + (i - 4) * 1.864);
  return [[2.23, 3.09], ...row.map((c) => [c - t.wide / 2, c + t.wide / 2] as const), [far(3.09), far(2.23)]];
}
const DOOR: Box = { x0: 0.83, x1: 1.53, y0: 0.98, y1: 3.15 };
const DOORS: readonly Box[] = [DOOR, { ...DOOR, x0: far(1.53), x1: far(0.83) }];
/** The roof's section [z, y]; over the entrances its edges hang lower. */
const ROOF: Pt[] = [[HALF, EAVES], [1.42, 3.36], [1.3, 3.55], [1.08, 3.74], [0.75, 3.89], [0.38, 3.97], [0, CROWN]];
const arch = (k: number, drop = 0): Pt[] => {
  const r = ROOF.map(([z, y], i): Pt => [z * k, i ? y : y - drop]);
  return [...r, ...r.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y])];
};

function body(c: Coach, distant: boolean): { main: Volume; ends: Volume[] } {
  const box = (hw: number): Pt[] => [[hw, FOOT], [-hw, FOOT], [-hw, EAVES], [hw, EAVES]];
  const bands: Volume["bands"] = [[FOOT, WAIST, "blue"], [WAIST, EAVES, "celeste"]];
  const main: Volume = { name: "body", section: box(HALF), plan: [[TAPER, NARROW], [FULL, HALF], [far(FULL), HALF], [far(TAPER), NARROW]], bands };
  const ends = DOORS.map((d, i): Volume => ({
    name: "entrance", section: box(NARROW), plan: i ? [[far(TAPER), NARROW], [far(WALL), NARROW]] : [[WALL, NARROW], [TAPER, NARROW]], bands, endPaint: "blue",
    openings: [1, -1].map((s) => c.doorOpening(s, d)),
  }));
  c.m.scope("main", () => c.volume(main));
  c.m.scope("entrances", () => ends.forEach((v) => c.volume(v)));
  const m = c.m;
  const roof = (x: number): Volume => ({ name: "roof", section: [...arch(1)].reverse(), plan: [[x, HALF], [far(x), HALF]], bands: [[EAVES, CROWN + 0.01, "roof"]] });
  if (distant) { c.volume(roof(ROOF_END)); return { main, ends }; }
  m.scope("roof", () => {
    const X = (x: number): number => c.X(x);
    c.volume(roof(FULL));
    for (const e of [-1, 1]) m.scope(e > 0 ? "front overhang" : "rear overhang", () => {
      const q = (x: number): number => (e > 0 ? X(far(x)) : X(x));
      // the overhang: a shell with its edges drawn down, closed by the vestibule's ceiling and open to the gangway
      const o = arch(1, 0.14), n = o.length;
      const inner = o.map(([z, y], i): Pt => [z * 0.975, i === 0 || i === n - 1 ? y : y - 0.035]);
      const [a, b, tip] = [q(FULL + 0.005), q(0.42), q(ROOF_END)];
      const low = o.map(([z, y], i): Pt => [z * 0.985, i === 0 || i === n - 1 ? y : EAVES + (y - EAVES) * 0.93]), lowIn = inner.map(([z, y], i): Pt => [z * 0.985, i === 0 || i === n - 1 ? y : EAVES + (y - EAVES) * 0.93]);
      for (let i = 1; i < n; i++) {
        const P = (x: number, p: Pt): Vec3 => [x, p[1], p[0]], up = (p: Pt, k: Pt): Vec3 => { const z = (p[0] + k[0]) / 2, y = (p[1] + k[1]) / 2 - 2.6; return [0, y, z * 1.4]; };
        const nrm = up(o[i - 1]!, o[i]!), back: Vec3 = [0, -nrm[1], -nrm[2]];
        const quad = (p: Vec3, s: Vec3, u: Vec3, v: Vec3): Vec3[] => [p, s, u, p, u, v];
        m.facets("roof", quad(P(a, o[i - 1]!), P(b, o[i - 1]!), P(b, o[i]!), P(a, o[i]!)), nrm);
        m.facets("roof", quad(P(b, o[i - 1]!), P(tip, low[i - 1]!), P(tip, low[i]!), P(b, o[i]!)), nrm);
        m.facets("blueShade", quad(P(a, inner[i - 1]!), P(b, inner[i - 1]!), P(b, inner[i]!), P(a, inner[i]!)), back);
        m.facets("blueShade", quad(P(b, inner[i - 1]!), P(tip, lowIn[i - 1]!), P(tip, lowIn[i]!), P(b, inner[i]!)), back);
        m.facets("roof", quad(P(tip, low[i - 1]!), P(tip, lowIn[i - 1]!), P(tip, lowIn[i]!), P(tip, low[i]!)), [e, 0, 0]);
      }
      for (const [p, k] of [[0, 0], [n - 1, n - 1]] as const) {
        const f: Vec3[] = [[a, o[p]![1], o[p]![0]], [b, o[p]![1], o[p]![0]], [tip, low[k]![1], low[k]![0]], [tip, lowIn[k]![1], lowIn[k]![0]], [b, inner[k]![1], inner[k]![0]], [a, inner[k]![1], inner[k]![0]]];
        m.facets("roof", [f[0]!, f[1]!, f[4]!, f[0]!, f[4]!, f[5]!, f[1]!, f[2]!, f[3]!, f[1]!, f[3]!, f[4]!], [0, -1, 0]);
      }
      // the gangway end's ceiling, over the entrance
      const g: Ring = arch(0.97).map(([z, y]): [number, number] => [z, y - 0.05]);
      m.slab("blueShade", g.map(([z, y]): Vec3 => [q(WALL + 0.06), y, z]), [-e * 0.02, 0, 0]);
    });
    m.scope("seams", () => { for (let i = 1; i < 14; i++) { const x = X(FULL + (i * (COACH_LENGTH - 2 * FULL)) / 14); const a = arch(1.004).map(([z, y]): Pt => [z, y + 0.006]); for (let k = 1; k < a.length; k++) m.facets("roofSeam", [[x - 0.012, a[k - 1]![1], a[k - 1]![0]], [x + 0.012, a[k - 1]![1], a[k - 1]![0]], [x + 0.012, a[k]![1], a[k]![0]], [x - 0.012, a[k - 1]![1], a[k - 1]![0]], [x + 0.012, a[k]![1], a[k]![0]], [x - 0.012, a[k]![1], a[k]![0]]], [0, a[k]![1] + a[k - 1]![1] - 5.6, a[k]![0] + a[k - 1]![0]]); } });
    m.scope("ventilators", () => {
      for (let i = 0; i < 11; i++) {
        const x = X(1.75 + (i * (COACH_LENGTH - 3.5)) / 10);
        m.loft("ventilator", ngon(8, 0.07, 0, x, 0), CROWN - 0.03, ngon(8, 0.07, 0, x, 0), 4.07);
        m.loft("ventilator", ngon(10, 0.17, 0, x, 0), 4.07, ngon(10, 0.08, 0, x, 0), 4.14);
      }
    });
  });
  return { main, ends };
}

function sides(c: Coach, t: Tipo1959, main: Volume, ends: Volume[]): void {
  const m = c.m;
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    windowsOf(t).forEach(([x0, x1], i) => m.scope(`window ${i + 1}`, () => c.window(main, s, { x0, x1, y0: 2.045, y1: 3.06 }, { fw: 0.055, round: 0.11, sash: 2.56 })));
    m.scope("mouldings", () => {
      // the bead under the windows, the sole bar's upper edge
      c.sidePanel(main, "blueMid", s, { x0: FULL + 0.02, x1: far(FULL + 0.02), y0: WAIST - 0.03, y1: WAIST + 0.002 }, 0.012, 0.03);
      c.sidePanel(main, "blueMid", s, { x0: FULL + 0.02, x1: far(FULL + 0.02), y0: 1.14, y1: 1.165 }, 0.01, 0.03);
      if (t.cls === "1") c.sidePanel(main, "yellow", s, { x0: FULL + 0.02, x1: far(FULL + 0.02), y0: 3.135, y1: 3.185 }, 0.006, 0.03);
    });
    m.scope("marks", () => {
      // near each end, between the first two windows
      for (const x of [3.42, far(3.42)]) c.numeral(main, s, t.cls, x, 1.5, 0.27, 0.005, "silver");
      c.inscription(main, s, COACH_LENGTH / 2, [{ text: `F.S. ${t.cls === "1" ? "A" : "B"} ${t.number}`, y: 1.0, h: 0.1 }], 0.006, "yellow");
      for (const x of [2.55, far(2.55)]) c.sidePanel(main, "yellow", s, { x0: x - 0.08, x1: x + 0.08, y0: 1.0, y1: 1.1 }, 0.006, 0.02);
    });
    ends.forEach((v, i) => m.scope(`entrance ${i + 1}`, () => {
      const d = DOORS[i]!, out = i ? d.x1 : d.x0;
      c.door(v, s, d, "blue", {
        opens: { kind: "swing", leaves: 1, from: i ? "low" : "high" },
        leafWork: (clip) => { const w = clip({ x0: d.x0 + 0.13, x1: d.x1 - 0.13, y0: 2.05, y1: 2.98 }); if (w) m.scope("window", () => c.window(v, s, w, { fw: 0.035 })); },
      });
      c.handrail(v, s, out + (i ? 0.07 : -0.07), 1.3, 2.35);
      // the folding steps hung under the door
      for (const [y, z] of [[0.84, 1.3], [0.56, 1.4]] as const) block(m, "stepGrey", c.X(d.x0), c.X(d.x1), y - 0.03, y, ...side(s, 0.95, z));
      for (const x of [d.x0 + 0.02, d.x1 - 0.06]) block(m, "brown", c.X(x), c.X(x + 0.04), 0.54, FOOT + 0.01, ...side(s, 0.97, 1.02));
    }));
  });
}

/** The gangway between its rubbing plates, the end door, buffers and coupling. */
function endOf(c: Coach, v: Volume, e: number): void {
  const m = c.m, q = (x: number): number => (e > 0 ? c.X(far(x)) : c.X(x)), at = (x: number): number => (e > 0 ? far(x) : x);
  const slab = (mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(q(x0), q(x1)), Math.max(q(x0), q(x1)), y0, y1, z0, z1);
  m.scope("end door", () => {
    c.endPanel(v, "blueMid", e, { x0: -0.4, x1: 0.4, y0: 1.05, y1: 3.0 }, 0.016);
    c.endPanel(v, "glass", e, { x0: -0.2, x1: 0.2, y0: 2.05, y1: 2.75 }, 0.024);
  });
  m.scope("gangway", () => {
    for (const s of [-1, 1]) slab("bellows", ROOF_END - 0.08, WALL - 0.01, 1.06, 3.1, ...side(s, 0.52, 0.66));
    slab("bellows", ROOF_END - 0.08, WALL - 0.01, 3.1, 3.24, -0.66, 0.66);
    slab("steel", ROOF_END - 0.08, WALL - 0.01, 0.99, 1.05, -0.62, 0.62);
  });
  m.scope("tail lamps", () => {
    for (const s of [-1, 1]) { const o = ngon(10, 0.06, 0, s * 0.88, 2.15); m.sweep("lampRed", "x", o, Math.min(q(WALL), q(WALL - 0.06)), o, Math.max(q(WALL), q(WALL - 0.06))); }
  });
  m.scope("headstock", () => slab("blue", WALL - 0.03, WALL + 0.2, 0.84, FOOT - 0.004, -1.06, 1.06));
  m.scope("buffers", () => c.buffers(e, at(0), at(WALL), 1.06));
  m.scope("coupling", () => c.coupling(e, at(0.05), at(WALL), 1.06));
}

/** The bogie's outer face over the kit's wheelsets: the long beam with its spring nests and the brake cylinder. */
function underneath(c: Coach): void {
  const m = c.m;
  m.scope("underframe", () => {
    block(m, "under", c.X(WALL + 0.2), c.X(far(WALL + 0.2)), 0.8, FOOT + 0.01, -0.95, 0.95);
    for (const s of [-1, 1]) {
      const box = (mat: string, x0: number, x1: number, y0: number): void => block(m, mat, c.X(x0), c.X(x1), y0, FOOT + 0.005, ...side(s, 0.7, 1.3));
      box("brown", 6.95, 7.35, 0.24); box("brown", 7.6, 8.05, 0.4); box("brown", 9.5, 10.05, 0.5);
      box("brown", 10.7, 11.9, 0.42); box("brown", 12.45, 13.2, 0.36); box("brown", 13.4, 17.05, 0.36);
      for (const x of [14.2, 15.0, 16.0, 16.6]) m.scope("lids", () => block(m, "stepGrey", c.X(x), c.X(x + 0.22), 0.55, 0.68, ...side(s, 1.28, 1.306)));
    }
  });
}

export const TIPO_1959_PALETTE: Record<string, MaterialSpec> = {
  blue: { color: "#2b4670", roughness: 0.42 }, blueMid: { color: "#3a5783", roughness: 0.45 }, blueShade: { color: "#1f3352", roughness: 0.65 }, steel: { color: "#77736e", metallic: 0.2, roughness: 0.55 }, celeste: { color: "#b2d2cf", roughness: 0.45 },
  roof: { color: "#c3c8ca", metallic: 0.2, roughness: 0.5 }, roofSeam: { color: "#9ea4a7", roughness: 0.6 }, ventilator: { color: "#8f9598", roughness: 0.6 },
  frame: { color: "#d5d8d8", metallic: 0.2, roughness: 0.4 }, silver: { color: "#d9dbda", metallic: 0.2, roughness: 0.4 }, yellow: { color: "#e0b72a", roughness: 0.5 },
  brown: { color: "#5d3a2a", roughness: 0.75 }, bogie: { color: "#593829", roughness: 0.8 }, spring: { color: "#6d4938", roughness: 0.7 }, wheel: { color: "#4a3229", roughness: 0.7 },
  under: { color: "#2e2724", roughness: 0.85 }, stepGrey: { color: "#a7abab", roughness: 0.55 }, bellows: { color: "#2b2724", roughness: 0.9 },
};

/** The coach; `distant` with its roof as one plain volume, for the distant model. */
export function tipo1959(t: Tipo1959, distant = false): MeshBuilder {
  const c = new Coach(TIPO_1959_PALETTE, COACH_LENGTH / 2), m = c.m;
  m.scope("body", () => {
    const { main, ends } = body(c, distant);
    sides(c, t, main, ends);
    ends.forEach((v, i) => m.scope(i ? "front end" : "rear end", () => endOf(c, v, i ? 1 : -1)));
  });
  underneath(c);
  m.scope("running gear", () => { c.bogie(BOGIE, BASE, WHEEL, 0.85); c.bogie(far(BOGIE), BASE, WHEEL, 0.85); });
  return m;
}
