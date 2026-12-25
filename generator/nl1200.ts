// The NS class 1200 (proc-vehicle-ns-1200, Werkspoor / Heemaf 1951 - 1953 to a
// Baldwin-Westinghouse design): a Co'Co' 1,500 V DC electric with an American
// body, on the box locomotive kit (boxLocoKit.ts) for the shell and the side
// panels; the noses, windscreens and beams are nl1200Nose.ts, the cast bogies and
// the pantographs nl1200Under.ts, both with the measurements. Matched to the
// photographs in assets/ns-1200 (SOURCES.md; docs/models/netherlands-trains.md)
// and the published figures (18.086 m over the buffers, 108 t, 4.064 m high):
//
// - each side upright to 2.95 m, then leaning in to the roof; one wide cab window
//   in two panes with a slanted front edge (5.47 - 6.65 at the sill), the door
//   behind it (4.74 - 5.31) between long handrails, the machine room's louvres
//   (2.15 - 4.6: one wide field over two with a vent between), a vent in the nose;
//   the skirt between the bogies down to 0.67 m;
// - `blue`: the turquoise as delivered in 1951 (the museum's 1201 restored): the
//   navy line that runs round the nose into rings round the headlights, the red
//   buffer beam with the number, the maker's winged plate on the nose door, the
//   number roundel in the middle of each side;
// - `yellowGrey`: NS's yellow and grey of the 1970s (1220; 1205, 1206, 1208, 1210,
//   1211): the nose and cab yellow over grey sides, the yellow band broken by the
//   grey doors, the NS logo and the white number in the middle of each side, the
//   black number on the nose door, the top lamp and the paired lamps.

import type { MaterialSpec, MeshBuilder, Ring } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { boxLocoLod, buildBoxLoco, shellOf, type BogieSpec, type EndItem, type LocoSpec, type SideItem } from "./boxLocoKit.ts";
import { c, onSide, rect, surfaceDecal, surfacePanel } from "./czElectricKit.ts";
import type { Band } from "./cd163.ts";
import { block, side } from "./vehicleParts.ts";
import { enumParam } from "./emuParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { BEAM, BUF, CAB_TIP, cabPlan, LOD_TIP, lodPlan, ns1200End, W, WAIST, Y0, type Ns1200End } from "./nl1200Nose.ts";
import { AXLES, FRAME_TOP, ns1200Bogies, ns1200Pantographs, ns1200RoofLine, PIVOT, WHEEL_R } from "./nl1200Under.ts";

type Table = ReadonlyArray<readonly [number, number]>;

/** The roof's crown; its middle walkway and the gear's feet reach the published 4.064 m. */
const CROWN = 4;
/** The half width: upright to the waist, leaning in past the windows, round into the roof. */
const HW: Table = [[Y0, W], [WAIST, W], [3.08, 1.345], [3.62, 1.25], [3.76, 1.21], [3.84, 1.14], [3.88, 1.0], [3.93, 0.72], [3.98, 0.36], [CROWN, 0.15]];

// --- liveries ------------------------------------------------------------------------

interface Ns1200Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  side: readonly Band[];
  end: readonly Band[];
  roof: string;
  /** The louvres' slats. */
  slat: string;
  bogie: string;
  ends: Ns1200End;
}

/** The navy line (blue): its bottom and top. */
const LINE: readonly [number, number] = [2.04, 2.13];
/** The yellow band (yellowGrey): its top, at the roof's edge. */
const BAND_TOP = 3.68;

const LIVERIES: Record<string, Ns1200Livery> = {
  blue: {
    title: "NS blue",
    palette: {
      turq: c("#9dbcab", 0.45), turqSeam: c("#7f9c8c", 0.55), louvre: c("#6f8a7c", 0.7), navy: c("#1f2f6b", 0.5), roofT: c("#8ea698", 0.7), red: c("#cc3320", 0.55),
      brass: { color: "#a9785c", metallic: 0.4, roughness: 0.45 }, brassDark: c("#6b4636", 0.6), bogieT: c("#7b838a", 0.65), boxCover: c("#8b939a", 0.6),
      cylinder: c("#89929a", 0.55), spring: c("#838b92", 0.6), lead: c("#8c9b93", 0.6), pantograph: c("#9aa3a0", 0.55),
      // the marker lamps' clear lens, lit red at the tail
      lampMarker: { color: "#a08c86", roughness: 0.3, lamp: { role: "tail" } },
    },
    side: [[Y0, LINE[0], "turq"], [LINE[0], LINE[1], "navy"], [LINE[1], CROWN, "turq"]],
    end: [[Y0, CROWN, "turq"]],
    roof: "roofT",
    slat: "turq",
    bogie: "bogieT",
    ends: { old: true, nose: "turq", noseSide: "turq", skirt: "turq", beam: ["red", "turq"], buffer: "turq", rail: "turq", seam: "turqSeam", number: "1201", line: LINE },
  },
  yellowGrey: {
    title: "NS yellow, grey",
    palette: {
      grey: c("#56606a", 0.55), yellow: c("#ffc917", 0.5), roofG: c("#41474d", 0.7), logo: c("#1c1d20", 0.6), apron: c("#3a3e42", 0.7), bogieG: c("#2f3235", 0.7),
      boxCover: c("#3b3f42", 0.65), cylinder: c("#45494c", 0.6), spring: c("#4a4d50", 0.65), lead: c("#33373a", 0.7), seamDark: c("#3b3a30", 0.7), louvre: c("#1f2123", 0.8),
      // the upper lamp of each pair: a dark red lens
      lampTailDark: { color: "#5e1a1c", roughness: 0.25, lamp: { role: "tail" } },
    },
    side: [[Y0, WAIST, "grey"], [WAIST, BAND_TOP, "yellow"], [BAND_TOP, CROWN, "roofG"]],
    end: [[Y0, 3.92, "yellow"], [3.92, CROWN, "roofG"]],
    roof: "roofG",
    slat: "slatDark",
    bogie: "bogieG",
    ends: { old: false, nose: "yellow", noseSide: "grey", skirt: "grey", beam: ["apron", "apron"], buffer: "apron", rail: "yellow", seam: "seamDark", number: "1220", line: LINE },
  },
};

export const NS1200_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Ns1200Livery => LIVERIES[resolveParams(NS1200_PARAMS, v).livery!]!;

// --- the body on the kit ---------------------------------------------------------------

/** The cab door (front half; mirrored to the rear), its handrails. */
const DOOR: readonly [number, number] = [4.74, 5.31];
const RAILS: readonly [number, number] = [4.68, 5.37];
/** The cab window's opening: sill and head, the rear edge and the slanted front edge at each, the pillar. */
const CAB = { sill: 3.09, head: 3.61, rear: [5.47, 5.55], front: [6.65, 6.5], pillar: [6.02, 6.12] } as const;

function sideItems(l: Ns1200Livery): SideItem[] {
  const items: SideItem[] = [
    { kind: "door", name: "cab door", x: DOOR, y: [Y0 + 0.03, 3.42], mirror: true },
    { kind: "panel", name: "vent between the louvres", x: [3.54, 3.68], y: [2.67, 2.88], mat: "black", mirror: true },
  ];
  if (l.ends.old)
    // the number roundel on the line in the middle of the side
    items.push(
      { kind: "paint", name: "roundel", x: [-0.14, 0.14], y: [1.945, 2.225], mat: "rim", layer: 1, poly: ngon(16, 0.14, 0, 0, 2.085) },
      { kind: "paint", name: "roundel field", x: [-0.12, 0.12], y: [1.965, 2.205], mat: "navy", layer: 2, poly: ngon(16, 0.12, 0, 0, 2.085) },
    );
  // the doors stay grey through the yellow band
  else items.push({ kind: "paint", name: "door grey", x: [4.83, 5.43], y: [WAIST - 0.01, BAND_TOP], mat: "grey", layer: -0.25, mirror: true });
  return items;
}

function spec(l: Ns1200Livery): LocoSpec {
  return {
    palette: {
      insulator: c("#6f4a39", 0.5), rim: { color: "#c3c7c9", metallic: 0.5, roughness: 0.35 }, slatDark: c("#383b3d", 0.7),
      frame: c("#25282b", 0.8), bogie: c("#3a3d40", 0.75), steel: c("#4a4d51", 0.5), wheel: c("#36383b", 0.6),
      ...l.palette,
    },
    y0: Y0,
    tip: CAB_TIP,
    hw: HW,
    endPlan: cabPlan,
    corner: "side",
    side: l.side,
    end: l.end,
    roof: l.roof,
    buffers: BUF,
    beam: BEAM,
    bareEnds: true,
    frame: { y0: Y0 - 0.05, y1: Y0 + 0.03, half: 7.86, hw: W - 0.001, mat: "frame" },
    // drawn in nl1200Under.ts, the kit's only for the distant model
    bogies: [],
    sideItems: sideItems(l),
    endItems: [],
    roofItems: [{ name: "roof hatch", x: [-3.3, 3.3], w: [0.42, 0.36], y: [CROWN - 0.06, 4.06], mat: l.roof }],
    // the tanks behind the skirt, the dark floor over the bogies
    underItems: [[-1.05, 1.05, 0.7, Y0 - 0.05, 1.3], [1.7, 7.7, 1.12, Y0 - 0.045, 0.86], [-7.7, -1.7, 1.12, Y0 - 0.045, 0.86]],
    number: l.ends.number,
  };
}

/** The NS logo's size, in the middle of the yellow band. */
const LOGO_W = 1.12;
const LOGO_H = 0.46;

/** The NS logo about its centre (u right, v up): two interlocked arrows, each the other turned half round. */
function logoTris(u0: number, v0: number, flip: boolean): Array<[number, number]> {
  // worked out narrow and stretched, which makes the uprights the heavier strokes
  const wide = 1.5, t = LOGO_H * 0.17, a = LOGO_W / 2 / wide - t / 2, b = LOGO_H / 2 - t / 2;
  // from the foot at the lower left up to the left point, over the top, down the slant to the other point
  const path: ReadonlyArray<readonly [number, number]> = [[-a * 0.78, -b - t / 2], [-a, 0.06 * b], [-a * 0.48, b], [0, b], [a * 0.26, 0.06 * b], [a, 0.06 * b]];
  // the stroke's two edges, mitred at the bends
  const edge = (h: number): Array<[number, number]> => path.map((p, i): [number, number] => {
    const p0 = path[Math.max(0, i - 1)]!, p1 = path[Math.min(path.length - 1, i + 1)]!;
    const d0: [number, number] = i > 0 ? [p[0] - p0[0], p[1] - p0[1]] : [p1[0] - p[0], p1[1] - p[1]];
    const d1: [number, number] = i < path.length - 1 ? [p1[0] - p[0], p1[1] - p[1]] : d0;
    const l0 = Math.hypot(d0[0], d0[1]), l1 = Math.hypot(d1[0], d1[1]);
    const nx = -d0[1] / l0 - d1[1] / l1, ny = d0[0] / l0 + d1[0] / l1, k = (2 * h) / (nx * nx + ny * ny);
    return i === 0 || i === path.length - 1 ? [p[0] + (nx * h) / 2, p[1] + (i === 0 ? 0 : (ny * h) / 2)] : [p[0] + nx * k, p[1] + ny * k];
  });
  const up = edge(t / 2), low = edge(-t / 2), out: Array<[number, number]> = [];
  for (const turn of [1, -1])
    for (let i = 1; i < path.length; i++) {
      const P = [low[i - 1]!, low[i]!, up[i]!, up[i - 1]!].map(([u, v]): [number, number] => [u0 + (flip ? -u : u) * turn * wide, v0 + v * turn]);
      out.push(...(flip ? [P[0]!, P[2]!, P[1]!, P[0]!, P[3]!, P[2]!] : [P[0]!, P[1]!, P[2]!, P[0]!, P[2]!, P[3]!]));
    }
  return out;
}

/** What the kit's rectangles cannot draw on a side: the cab window, the nose's vent, the door's handrails and step, the recess in the roof's shoulder. */
function sideFittings(m: MeshBuilder, l: Ns1200Livery, s: LocoSpec): void {
  const sp = shellOf(s), seam = l.ends.seam;
  for (const sd of [-1, 1])
    m.scope(sd > 0 ? "right" : "left", () => {
      const at = onSide(sp, sd), n: Vec3 = [0, 0, sd];
      for (const e of [-1, 1])
        m.scope(e > 0 ? "front" : "rear", () => {
          const X = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map(([x, y]): [number, number] => [e * x, y]);
          /** The window's outline drawn in by g between two uprights, its corners cut. */
          const pane = (g: number, x0: number, x1: number, x2: number, x3: number): Ring => {
            const k = 0.055, y0 = CAB.sill + g, y1 = CAB.head - g;
            return X([[x0 + g, y0 + k], [x0 + g + k, y0], [x1 - g - k, y0], [x1 - g, y0 + k], [x2 - g, y1 - k], [x2 - g - k, y1], [x3 + g + k, y1], [x3 + g, y1 - k]]);
          };
          const [r0, r1] = CAB.rear, [f0, f1] = CAB.front, [p0, p1] = CAB.pillar;
          m.scope("cab window", () => {
            m.scope("rim", () => surfaceDecal(m, seam, at, n, [pane(-0.035, r0, f0, f1, r1)], 0.008));
            m.scope("frame", () => surfacePanel(m, "rubber", at, n, pane(0, r0, f0, f1, r1), -0.01, 0.015));
            m.scope("glass", () => surfacePanel(m, "glass", at, n, pane(0.03, r0, f0, f1, r1), -0.005, 0.021));
            m.scope("pillar", () => surfacePanel(m, "rim", at, n, X([[p0 - 0.022, CAB.sill + 0.02], [p0 + 0.022, CAB.sill + 0.02], [p1 + 0.022, CAB.head - 0.02], [p1 - 0.022, CAB.head - 0.02]]), 0, 0.028));
          });
          const wall = (u: number, v: number, d: number): Vec3 => [u, v, sd * (W + d)];
          m.scope("nose vent", () => {
            surfacePanel(m, seam, wall, n, X([[7.355, 2.645], [7.545, 2.645], [7.545, 2.895], [7.355, 2.895]]), -0.005, 0.005);
            surfacePanel(m, "black", wall, n, X([[7.375, 2.665], [7.525, 2.665], [7.525, 2.875], [7.375, 2.875]]), -0.005, 0.009);
          });
          m.scope("door fittings", () => {
            const z = sd * (W + 0.065);
            for (const x of RAILS) {
              m.rod(l.ends.rail, [e * x, 1.24, z], [e * x, 3.34, z], 0.018, 6, false);
              m.rod(l.ends.rail, [e * x, 3.34, z], [e * x, 3.4, sd * 1.27], 0.018, 6, false);
              block(m, l.ends.rail, e * x - 0.014, e * x + 0.014, 2.2, 2.228, ...side(sd, W - 0.005, W + 0.06));
            }
            block(m, l.ends.skirt, ...(e > 0 ? [RAILS[0] - 0.03, RAILS[1] + 0.03] as [number, number] : [-RAILS[1] - 0.03, -RAILS[0] + 0.03] as [number, number]), 1.215, 1.243, ...side(sd, W - 0.12, W + 0.085));
            surfaceDecal(m, seam, wall, n, [X([[4.78, 1.69], [5.28, 1.69], [5.28, 1.72], [4.78, 1.72]])], 0.008);
            m.scope("handle", () => surfacePanel(m, "rim", wall, n, X([[5.14, 2.4], [5.26, 2.4], [5.26, 2.43], [5.14, 2.43]]), 0, 0.03));
          });
          // the frames of the louvred fields' panes
          m.scope("cab door window", () => {
            const o = (g: number): Ring => { const k = 0.035; return X([[4.98 + g, 2.8 + g + k], [4.98 + g + k, 2.8 + g], [5.265 - g - k, 2.8 + g], [5.265 - g, 2.8 + g + k], [5.265 - g, 3.29 - g - k], [5.265 - g - k, 3.29 - g], [4.98 + g + k, 3.29 - g], [4.98 + g, 3.29 - g - k]]); };
            surfacePanel(m, "rubber", at, n, o(0), -0.03, 0.012, [], [WAIST, 3.08]);
            surfacePanel(m, "glass", at, n, o(0.03), -0.005, 0.018, [], [WAIST, 3.08]);
          });
          m.scope("louvres", () => {
            // dark fields and their upright slats: a wide one under the roof, two below it
            for (const [x0, x1, y0, y1] of [[2.15, 4.6, 3.09, 3.55], [3.78, 4.67, 2.57, 2.9], [2.18, 3.44, 2.57, 2.9]] as const) {
              surfacePanel(m, "louvre", at, n, X([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]), -0.006, 0.008);
              const count = Math.round((x1 - x0 - 0.03) / 0.082), p = (x1 - x0 - 0.03) / count, q: Ring[] = [];
              for (let i = 0; i < count; i++) { const a = x0 + 0.015 + i * p; q.push(X([[a + 0.012, y0 + 0.025], [a + p - 0.012, y0 + 0.025], [a + p - 0.012, y1 - 0.025], [a + 0.012, y1 - 0.025]])); }
              surfaceDecal(m, l.slat, at, n, q, 0.012);
              // the drip rail under it
              surfacePanel(m, "louvre", at, n, X([[x0 - 0.01, y0 - 0.035], [x1 + 0.01, y0 - 0.035], [x1 + 0.01, y0 - 0.003], [x0 - 0.01, y0 - 0.003]]), 0, 0.035);
            }
          });
          m.scope("louvre bars", () => {
            const bar = (x: number, y0: number, y1: number): Ring => X([[x - 0.02, y0], [x + 0.02, y0], [x + 0.02, y1], [x - 0.02, y1]]);
            surfaceDecal(m, l.slat, at, n, [bar(2.97, 3.095, 3.54), bar(3.78, 3.095, 3.54), bar(2.82, 2.58, 2.89)], 0.017);
          });
        });
      m.scope("roof recess", () => surfacePanel(m, "lead", at, [0, 1, sd], rect(-1.3, 3.77, 1.75, 3.875), -0.004, 0.004, [], [3.84]));
      if (l.ends.old) {
        const h = 0.085, w = wordWidth(l.ends.number, h);
        m.scope("roundel number", () => m.facets("white", letters(l.ends.number, sd > 0 ? -w / 2 : w / 2, 2.085 - h / 2, h, sd < 0).map(([u, v]) => at(u, v, 0.01)), n));
      } else {
        m.scope("logo", () => m.facets("logo", logoTris(0, 3.27, sd < 0).map(([u, v]) => at(u, v, 0.006)), n));
        const h = 0.44, st = { weight: 0.19 }, w = wordWidth(l.ends.number, h, st);
        m.scope("number", () => m.facets("white", letters(l.ends.number, sd > 0 ? -w / 2 : w / 2, 1.77, h, sd < 0, st).map(([u, v]) => at(u, v, 0.005)), n));
      }
    });
}

/** The skirt between the bogies, hanging from the sides with rounded corners. */
function middleSkirt(m: MeshBuilder, l: Ns1200Livery): void {
  // half of the outline from the middle: down the slanted end with a round foot
  const half: ReadonlyArray<readonly [number, number]> = [[0.62, 0.67], [0.73, 0.69], [0.82, 0.75], [0.88, 0.84], [1.14, 1.2], [1.21, Y0 + 0.02]];
  const q: Array<[number, number]> = [];
  for (const [x, y] of half) q.push([x, y]);
  for (let i = half.length - 1; i >= 0; i--) q.push([-half[i]![0], half[i]![1]]);
  m.scope("skirts", () => { for (const s of [-1, 1]) m.sweep(l.ends.skirt, "z", q, s * (W - 0.05), q, s * (W + 0.003)); });
}

/** The NS 1200 in a livery. */
export function ns1200(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const s = spec(l);
  const m = buildBoxLoco(s);
  for (const e of [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => ns1200End(m, l.ends, shellOf(s), e));
  m.scope("side fittings", () => sideFittings(m, l, s));
  m.scope("body", () => middleSkirt(m, l));
  m.scope("bogies", () => ns1200Bogies(m, l.bogie));
  m.scope("roof equipment", () => {
    ns1200Pantographs(m, CROWN);
    ns1200RoofLine(m, CROWN);
  });
  return m;
}

/** The distant model: the kit's box locomotive with the nose in its profile, the same paint and running gear. */
export function ns1200Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const s = spec(l);
  const bogies: BogieSpec[] = [-1, 1].map((e) => ({ xc: e * PIVOT, axles: AXLES.map((a) => e * a), wheelR: WHEEL_R, frameTop: FRAME_TOP }));
  const endItems: EndItem[] = [{ kind: "window", name: "windscreens", z: [-1.05, 1.05], y: [3.52, 3.78] }];
  const windows: SideItem[] = [{ kind: "window", name: "cab window", x: [5.5, 6.55], y: [CAB.sill, CAB.head], mirror: true }];
  const under: LocoSpec["underItems"] = [[-1.0, 1.0, 0.67, Y0, W - 0.02]];
  return boxLocoLod({ ...s, tip: LOD_TIP, endPlan: lodPlan, bogies, endItems, sideItems: windows, underItems: under, frame: { ...s.frame, y0: 0.98 } });
}
