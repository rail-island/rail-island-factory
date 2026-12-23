// The ends of the JR KiHa 40 (jrKiha40.ts), measured through the solved cameras of seven photographs
// (assets/jr-kiha40/SOURCES.md; 1.3 to 2.3 px rms, the scale set by the 20.8 m body and the 2.9 m width).
// Metres: d behind the end face (10.4 m from the middle), lat from the centre line, the viewer's right
// positive, y over the rail:
//   an upright flat face, corners rounded over 0.45 m; body foot 0.92, the sides drawn in to 1.36 there
//   windscreens lat 0.475 round the corner to d 0.33, y 2.48..3.09, a pillar at lat 1.25; on the side a
//   narrow quarter window d 0.49..0.75, and on the driver's side only a drop window d 0.82..1.17
//   forehead leaning back over the windscreens to the roof; headlamps r 0.135 at lat 1.0, y 3.337, their
//   lenses in the plane of the face; between them the destination box lat +-0.455 up to y 3.555, its
//   pane lat +-0.347, y 3.22..3.457; tail lamps r 0.10 at lat 1.147, y 1.905
//   gangway door lat +-0.305, y 1.08..2.98, in a raised surround lat +-0.46, y 1.025..3.09
//   below the foot an open frame down to y 0.345: cheeks from lat 1.17, posts at 0.53; plough to y 0.10

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import { CabNose, inRoundRect, type NoseLayer, type NoseQuery, type NoseSpec, type Pt } from "./cabNose.ts";
import { clipY } from "./dmuKit.ts";
import { centreCoupler } from "./emuParts.ts";
import { EndFrame } from "./mdmotCab.ts";
import { strokeText } from "./strokeFont.ts";

type P3 = [number, number, number];
export type PaintBand = [number, number, string];

export const KIHA40_TIP = 10.4, KIHA40_JOIN = 0.95, KIHA40_FOOT = 0.92, KIHA40_EAVE = 3.335, KIHA40_CROWN = 3.59;
/** Half width by height: drawn in below the belt, upright sides, a low round roof. */
export const KIHA40_HALF: Pt[] = [[KIHA40_FOOT, 1.36], [1.18, 1.41], [1.45, 1.437], [1.75, 1.45], [3.25, 1.45], [KIHA40_EAVE, 1.415], [3.41, 1.33], [3.48, 1.13], [3.545, 0.76], [3.58, 0.36], [KIHA40_CROWN, 0.1]];
const PROFILE: Pt[] = [[KIHA40_FOOT, 0], [3.11, 0], [3.2, 0.018], [3.3, 0.055], [3.41, 0.135], [3.48, 0.23], [3.545, 0.4], [3.58, 0.66], [KIHA40_CROWN, KIHA40_JOIN]];

/** What a livery paints differently on the ends. */
export interface KihaEndPaint {
  /** The face and the cab sides, bottom first, up to the roof. */
  bands: PaintBand[];
  /** The gangway door and its surround, where they are one colour whatever the face's bands. */
  door?: string;
  /** The rubber gangway hood left on the +X end (40 1766). */
  hood?: boolean;
  /** The windows' seals, the frame under the face, the number on the face. */
  seal: string;
  frame: string;
  ink: string;
  number: string;
  /** The jumper sockets' caps; the round brake cocks; the recess for the cables; hazard plates by the steps (40 1800). */
  caps: string;
  /** The jumper sockets' box, the folded bridge plate, the destination's lettering, the cocks' rim ("" for no cocks). */
  sockets: string;
  plate: string;
  sign: string;
  cocks: string;
  labels: boolean;
  recess: boolean;
  hazard: boolean;
}

export const KIHA40_CAB_PALETTE: Record<string, MaterialSpec> = {
  cabGlass: { color: "#2b343b", metallic: 0.2, roughness: 0.15, glass: true },
  sealDark: { color: "#33363a", roughness: 0.8 },
  sealGrey: { color: "#8d9092", metallic: 0.2, roughness: 0.5 },
  bright: { color: "#c3c7c9", metallic: 0.3, roughness: 0.35 },
  frameGrey: { color: "#a3a5a3", roughness: 0.6 },
  lampRim: { color: "#d4d6d6", metallic: 0.3, roughness: 0.35 },
  signFace: { color: "#dfe5df", roughness: 0.4 },
  signText: { color: "#2c7a52", roughness: 0.5 },
  plough: { color: "#2b2927", roughness: 0.8 },
  hazard: { color: "#dcb021", roughness: 0.5 },
  labelRed: { color: "#c4372f", roughness: 0.5 },
  bridgePlate: { color: "#8d8372", roughness: 0.8 },
  hose: { color: "#1d1d1f", roughness: 0.85 },
  cockAmber: { color: "#a8842a", roughness: 0.7 },
  cockGrey: { color: "#77787a", roughness: 0.6 },
  doorGap: { color: "#65625c", roughness: 0.9 },
  cockWhite: { color: "#dcdcd6", roughness: 0.5 },
  underGear: { color: "#383430", roughness: 0.85 },
};

/** A windscreen, measured along the skin: across the face, then on round the corner. */
const screen = (q: NoseQuery, k: number, g: number): boolean => q.lat * k > 0 && inRoundRect(q.lat * k + q.d, q.y, 1.122, 2.784, 0.648 + g, 0.303 + g, 0.075 + g);
/** One paint band of the cab, round its face, corners and sides (the last one with the forehead; also the distant model's end). */
export function kiha40CabSpec(e: number, p: KihaEndPaint, band: number): NoseSpec {
  const [lo, hi, paint] = p.bands[band]!;
  const inner = [...new Set([...KIHA40_HALF, ...PROFILE].map((q) => q[0]).concat([2.455, 3.112]))].filter((h) => h > lo + 0.05 && h < hi - 0.005 && h !== 1.45 && h !== 1.75 && h !== 3.11);
  const y: readonly [number, number] = [2.4, 3.2];
  const layers: NoseLayer[] = lo > 2 || hi < 3 ? [] : [
    ...[-1, 1].flatMap((k): NoseLayer[] => [
      { mat: p.seal, name: "windscreen seals", where: { face: true, y }, inside: (q) => screen(q, k, 0.022) },
      { mat: "cabGlass", name: `windscreen ${k < 0 ? 1 : 2}`, where: { face: true, y }, inside: (q) => screen(q, k, -0.006) },
    ]),
  ];
  return {
    e, xTip: KIHA40_TIP, dJoin: KIHA40_JOIN, dSide: 0.7, profile: PROFILE, half: KIHA40_HALF,
    corner: [[KIHA40_FOOT, 0.45], [KIHA40_CROWN, 0.45]],
    rows: [lo, ...inner.sort((a, b) => a - b), hi],
    base: paint, layers, cols: [1, 4, 1, 1], tolerance: 0.02, ...(hi === KIHA40_CROWN ? { capTop: "roof" } : {}), ...(band === 0 ? { capBottom: "underGear" } : {}),
  };
}

/** A rounded box outline, counter-clockwise, its corner radii below and above. */
const outline = (hw: number, y0: number, y1: number, rb: number, rt: number, n = 2): Ring => {
  const c: Array<[number, number, number, number]> = [[hw - rb, y0 + rb, -Math.PI / 2, rb], [hw - rt, y1 - rt, 0, rt], [-hw + rt, y1 - rt, Math.PI / 2, rt], [-hw + rb, y0 + rb, Math.PI, rb]];
  return c.flatMap(([x, y, a, r]) => Array.from({ length: n + 1 }, (_, k): [number, number] => [x + r * Math.cos(a + (k / n) * (Math.PI / 2)), y + r * Math.sin(a + (k / n) * (Math.PI / 2))]));
};
const at = (r: Ring, lat: number, y: number): Ring => r.map(([a, b]): [number, number] => [a + lat, b + y]);
const disc = (n: number, r: number, lat: number, y: number): Ring => ngon(n, r, Math.PI / n, lat, y);

/** A flat convex plate facing out of the end at depth d, in the bands' paint. */
function flat(f: EndFrame, bands: readonly PaintBand[], ring: Ring, d: number): void {
  for (const [y0, y1, mat] of bands) {
    const c = clipY(ring.map(([a, b]): Pt => [a, b]), y0, y1);
    if (c.length < 3) continue;
    const pts = c.map(([lat, y]) => f.p(d, y, lat));
    const tris: P3[] = [];
    for (let i = 1; i + 1 < pts.length; i++) tris.push(pts[0]!, pts[i]!, pts[i + 1]!);
    f.m.facets(mat, tris, [f.e, 0, 0]);
  }
}

/** A raised frame between two outlines of as many points: its face at depth d, its walls back to dOut and dIn. */
function frame(f: EndFrame, bands: readonly PaintBand[], outer: Ring, inner: Ring, d: number, dOut: number, dIn: number): void {
  const n = outer.length;
  const wall = (a: readonly [number, number], b: readonly [number, number], back: number, sign: number): void => {
    for (const [y0, y1, mat] of bands) {
      const [lo, hi] = [Math.max(y0, Math.min(a[1], b[1])), Math.min(y1, Math.max(a[1], b[1]))];
      const level = Math.abs(a[1] - b[1]) < 1e-9;
      if (level ? a[1] < y0 || a[1] >= y1 : hi - lo < 1e-9) continue;
      const on = (y: number): number => a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]);
      const p: readonly [number, number] = level ? a : [on(a[1] < b[1] ? lo : hi), a[1] < b[1] ? lo : hi];
      const q: readonly [number, number] = level ? b : [on(a[1] < b[1] ? hi : lo), a[1] < b[1] ? hi : lo];
      const [A, B, C, D] = [f.p(d, p[1], p[0]), f.p(d, q[1], q[0]), f.p(back, q[1], q[0]), f.p(back, p[1], p[0])];
      f.m.facets(mat, [A, B, C, A, C, D], [0, -(q[0] - p[0]) * sign, -f.e * (q[1] - p[1]) * sign]);
    }
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    flat(f, bands, [outer[i]!, outer[j]!, inner[j]!, inner[i]!], d);
    wall(outer[i]!, outer[j]!, dOut, 1);
    wall(inner[i]!, inner[j]!, dIn, -1);
  }
}

/** Strokes of the given width along polylines of (lat, y), laid upright at depth d. */
function strokes(f: EndFrame, mat: string, lines: ReadonlyArray<ReadonlyArray<readonly [number, number]>>, w: number, d: number): void {
  const tris: P3[] = [];
  for (const line of lines)
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [nx, ny] = [(-(b[1] - a[1]) / len) * (w / 2), ((b[0] - a[0]) / len) * (w / 2)];
      const q = [f.p(d, a[1] - ny, a[0] - nx), f.p(d, b[1] - ny, b[0] - nx), f.p(d, b[1] + ny, b[0] + nx), f.p(d, a[1] + ny, a[0] + nx)];
      tris.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
    }
  f.m.facets(mat, tris, [f.e, 0, 0]);
}

/** "wanman" (driver only) in katakana, as every photographed car shows it; each sign in a unit box. */
const KANA_N: Array<Array<[number, number]>> = [[[0.1, 0.85], [0.36, 0.68]], [[0.12, 0.06], [0.55, 0.24], [0.93, 0.74]]];
const WANMAN: Array<Array<Array<[number, number]>>> = [
  [[[0.12, 0.55], [0.12, 0.9], [0.9, 0.9], [0.8, 0.45], [0.36, 0.04]]],
  KANA_N,
  [[[0.06, 0.88], [0.94, 0.88], [0.48, 0.36]], [[0.32, 0.52], [0.66, 0.12]]],
  KANA_N,
];

function doorway(f: EndFrame, p: KihaEndPaint): void {
  const m = f.m;
  const top = p.bands[p.bands.length - 1]!;
  const bands: PaintBand[] = p.door ? [[0, 9, p.door]] : [...p.bands.slice(0, -1), [top[0], 9, top[2]]];
  m.scope("surround", () => frame(f, bands, outline(0.46, 1.025, 3.09, 0.07, 0.24), outline(0.335, 1.075, 3.0, 0.05, 0.14), -0.05, 0.012, 0));
  m.scope("seam", () => flat(f, [[0, 9, p.hood ? "hose" : "doorGap"]], outline(0.34, 1.07, 3.005, 0.05, 0.14), -0.004));
  m.scope("door", () => {
    flat(f, bands, outline(0.305, 1.085, 2.975, 0.03, 0.12), -0.009);
    m.scope("pane frame", () => flat(f, [[0, 9, p.seal]], outline(0.264, 2.331, 2.919, 0.09, 0.09, 3), -0.014));
    m.scope("pane", () => flat(f, [[0, 9, "cabGlass"]], outline(0.236, 2.359, 2.891, 0.07, 0.07, 3), -0.019));
    m.scope("handle", () => f.rod("bright", [-0.04, 2.225, -0.26], [-0.04, 2.215, -0.13], 0.013, 5));
  });
  // the bridge plate folded up at the door's foot, on its three hinges
  m.scope("bridge plate", () => {
    const mat = p.plate;
    f.bar(mat, -0.034, -0.012, [[-0.25, 1.1], [0.25, 1.1], [0.25, 1.2], [0.2, 1.29], [0.1, 1.335], [-0.1, 1.335], [-0.2, 1.29], [-0.25, 1.2]]);
    for (const l of [-0.17, 0, 0.17]) f.box("bridgePlate", -0.06, -0.03, 1.11, 1.17, l - 0.03, l + 0.03);
  });
  if (p.hood && f.e > 0)
    m.scope("gangway hood", () => {
      frame(f, [[0, 9, "hose"]], outline(0.475, 1.0, 3.115, 0.08, 0.25), outline(0.385, 1.07, 3.03, 0.05, 0.18), -0.16, 0.004, -0.049);
      for (const y of [1.3, 1.75, 2.3, 2.75]) for (const k of [-1, 1]) f.box("sealDark", -0.13, -0.05, y, y + 0.09, k * 0.49 - 0.02, k * 0.49 + 0.02);
    });
}

function lamps(f: EndFrame, p: KihaEndPaint): void {
  const m = f.m;
  const paintAt = (y: number): string => p.bands.find((b) => y <= b[1])?.[2] ?? p.bands[p.bands.length - 1]![2];
  m.scope("headlights", () => {
    for (const k of [-1, 1]) {
      const c = k * 1.0, y = 3.337;
      m.scope("housing", () => f.bar(paintAt(y), -0.004, 0.3, disc(14, 0.137, c, y)));
      m.scope("rim", () => flat(f, [[0, 9, "lampRim"]], disc(14, 0.121, c, y), -0.009));
      m.scope("lens", () => flat(f, [[0, 9, "lampWhite"]], disc(14, 0.1, c, y), -0.014));
    }
  });
  m.scope("tail lamps", () => {
    for (const k of [-1, 1]) {
      const c = k * 1.147, y = 1.905;
      f.bar(paintAt(1.95), -0.045, 0.06, disc(12, 0.102, c, y));
      flat(f, [[0, 9, "sealDark"]], disc(12, 0.086, c, y), -0.049);
      f.bar("lampRed", -0.06, -0.046, disc(8, 0.062, c, y));
    }
  });
  // the destination box in the forehead, between the lamps
  m.scope("destination box", () => {
    const top = paintAt(3.4);
    f.bar(top, -0.014, 0.8, [[-0.455, 3.12], [0.455, 3.12], [0.455, 3.5], [0.42, 3.556], [-0.42, 3.556], [-0.455, 3.5]]);
    m.scope("frame", () => frame(f, [[0, 9, p.seal]], at(outline(0.36, -0.13, 0.13, 0.05, 0.05), 0, 3.339), at(outline(0.334, -0.104, 0.104, 0.035, 0.035), 0, 3.339), -0.028, -0.01, -0.016));
    m.scope("face", () => flat(f, [[0, 9, "signFace"]], at(outline(0.342, -0.112, 0.112, 0.04, 0.04), 0, 3.339), -0.019));
    m.scope("text", () => WANMAN.forEach((g, i) => strokes(f, p.sign, g.map((l) => l.map(([u, v]): [number, number] => [-0.285 + i * 0.146 + u * 0.13, 3.272 + v * 0.135])), 0.017, -0.0225)));
  });
}

/** A bent pipe, open at its ends: they stand in other parts. */
function bent(f: EndFrame, mat: string, pts: P3[], r: number, n: number): void {
  for (let i = 0; i + 1 < pts.length; i++) f.rod(mat, pts[i]!, pts[i + 1]!, r, n, r > 0.02);
}

/** Rails, steps, wipers, cocks, sockets and the painted number. */
function fittings(f: EndFrame, n: CabNose, p: KihaEndPaint): void {
  const m = f.m;
  const rail = (mat: string, y: number, l0: number, l1: number, out: number): void => {
    f.rod(mat, [-out, y, l0], [-out, y, l1], 0.014, 5);
    for (const l of [l0, l1]) f.rod(mat, [-out, y, l], [0.03, y, l], 0.012, 3, false);
  };
  const body = p.bands.find((b) => b[1] > 2.3)![2];
  const lowPaint = p.bands[0]![2];
  for (const k of [-1, 1]) {
    m.scope("pillars", () => n.plate("bright", k * 1.25, 2.784, [[-0.02, -0.297], [0.02, -0.297], [0.02, 0.297], [-0.02, 0.297]], 0.014, 0.03));
    m.scope("wipers", () => {
      for (const l of [0.87, 0.835]) f.rod("sealGrey", [-0.035, 2.425, k * l], [-0.045, 2.74, k * (l - 0.255)], 0.008, 3, false);
      f.rod("sealDark", [-0.03, 2.56, k * 0.61], [-0.03, 2.96, k * 0.605], 0.013, 3);
      f.bar("sealDark", -0.045, 0.004, disc(6, 0.034, k * 0.85, 2.42));
    });
    m.scope("rails", () => {
      rail(body, 2.335, k * 0.6, k * 1.06, 0.06);
      for (const y of [1.88, 1.235]) rail(y < p.bands[0]![1] ? lowPaint : body, y, k * 0.55, k * 0.72, 0.08);
      bent(f, p.bands[p.bands.length - 1]![2], [[-0.01, 3.31, k * 0.44], [-0.07, 3.31, k * 0.44], [-0.07, 3.19, k * 0.44], [-0.01, 3.19, k * 0.44]], 0.012, 4);
    });
    if (p.labels) m.scope("warning labels", () => {
      const label = (mat: string, y0: number, y1: number, w: number, d: number): void => flat(f, [[0, 9, mat]], [[k * 0.7 - w, y0], [k * 0.7 + w, y0], [k * 0.7 + w, y1], [k * 0.7 - w, y1]], d);
      label("labelRed", 3.148, 3.202, 0.095, -0.006);
      label("cockWhite", 3.157, 3.193, 0.084, -0.009);
      strokes(f, "labelRed", [[[k * 0.7 - 0.06, 3.175], [k * 0.7 + 0.06, 3.175]]], 0.016, -0.012);
    });
    if (p.hazard)
      m.scope("hazard plates", () => {
        for (const y of [1.94, 1.23]) {
          f.box("hazard", -0.075, 0.004, y - 0.065, y + 0.065, k * 0.59 - 0.057, k * 0.59 + 0.057);
          for (const o of [-0.045, -0.005, 0.035]) strokes(f, "hose", [[[k * 0.59 + o - 0.012, y - 0.055], [k * 0.59 + o + 0.028, y + 0.055]]], 0.016, -0.0785);
        }
      });
    if (p.cocks !== "")
      m.scope("brake cocks", () => {
        const [c, y] = [k * 1.15, 1.5];
        f.bar(p.cocks, -0.02, 0.06, disc(12, 0.117, c, y));
        for (const [y0, y1, mat] of p.bands) {
          const r = clipY(disc(12, 0.109, c, y).map(([a, b]): Pt => [a, b]), y0, y1);
          if (r.length > 2) flat(f, [[0, 9, mat]], r, -0.026);
        }
        strokes(f, p.cocks, [[[c, y - 0.1], [c, y + 0.1]], [[c, y - 0.03], [c + 0.07, y - 0.075]]], 0.016, -0.03);
        f.box(p.bands[p.bands.length > 2 ? 2 : 0]![2], -0.03, 0.05, y + 0.115, y + 0.18, c - 0.06, c + 0.06);
      });
  }
  m.scope("front number", () => strokeFront(f, p));
  m.scope("jumper sockets", () => {
    f.box(p.sockets, -0.006, 0.01, 1.1, 1.38, 0.7, 1.09);
    for (const l of [0.8, 0.98]) {
      f.bar(p.caps, -0.05, -0.004, disc(8, 0.08, l, 1.215));
      f.box(p.caps, -0.04, -0.004, 1.28, 1.34, l - 0.05, l + 0.05);
    }
  });
  if (p.recess) m.scope("cable recess", () => { f.box("recessShade", -0.004, 0.01, 1.11, 1.66, -0.955, -0.665); f.box(lowPaint, -0.012, 0.004, 1.105, 1.17, -0.96, -0.66); });
  // the end cocks' cables beside the corners
  for (const k of [-1, 1])
    m.scope("cables", () => {
      f.bar(k > 0 ? "labelRed" : "cockWhite", -0.05, 0.05, disc(6, 0.036, k * 1.17, 1.31));
      bent(f, k > 0 ? "labelRed" : "sealGrey", [[-0.04, 1.29, k * 1.17], [-0.03, 1.16, k * 1.2], [0.0, 1.0, k * 1.13], [0.08, 0.86, k * 1.08]], 0.008, 3);
    });
}

function strokeFront(f: EndFrame, p: KihaEndPaint): void {
  const tris = strokeText(p.number, -1.12, 2.16, 0.105, 0.068, 0.027, false, 0.021);
  f.m.facets(p.ink, tris.map(([u, v]) => f.p(-0.005 + Math.max(0, Math.abs(u) - 1) ** 2, v, u)), [f.e, 0, 0]);
}

/** The open frame below the face, what shows through it, and the plough under it. */
function apron(f: EndFrame, p: KihaEndPaint): void {
  const m = f.m, mat = p.frame;
  m.scope("frame", () => {
    f.box(mat, 0.0, 0.05, 0.345, 0.45, -1.2, 1.2);
    for (const k of [-1, 1]) {
      const r = (q: Ring): Ring => (k < 0 ? q.map(([a, b]): [number, number] => [-a, b]).reverse() : q);
      f.bar(mat, 0.0, 0.05, r([[0.94, 0.45], [1.2, 0.45], [1.2, 0.67], [1.17, 0.67]]));
      f.bar(mat, 0.0, 0.05, r([[1.165, 0.67], [1.2, 0.67], [1.2, 0.917], [1.165, 0.917]]));
      f.box(mat, 0.004, 0.09, 0.45, 0.917, k * 0.53 - 0.035, k * 0.53 + 0.035);
      // the cheek, round the corner and back along the side, narrower at its foot
      const plan: Array<[number, number, number]> = [[1.2, 0.0, 0.0], [1.285, 0.05, 0.05], [1.33, 0.16, 0.15], [1.342, 0.55, 0.38]];
      for (let i = 0; i + 1 < plan.length; i++) {
        const [a, b] = [plan[i]!, plan[i + 1]!];
        const foot = (l: number): number => l - 0.03 * Math.max(0, (l - 1.2) / 0.142);
        const pts: P3[] = [f.p(a[1], 0.917, k * a[0]), f.p(b[1], 0.917, k * b[0]), f.p(b[2], 0.345, k * foot(b[0])), f.p(a[2], 0.345, k * foot(a[0]))];
        m.slab(mat, pts, i === 0 ? [-f.e * 0.04, 0, 0] : [0, 0, f.e * k * 0.04]);
      }
      m.scope("steps", () => f.rod(mat, [-0.05, 0.49, k * 1.03], [-0.05, 0.49, k * 1.17], 0.013, 4));
    }
  });
  m.scope("equipment", () => {
    // the dark gear behind the openings: headstock, cocks and connectors
    f.box("underGear", 0.4, 0.5, 0.4, 0.915, -1.1, 1.1);
    f.box("underGear", 0.12, 0.42, 0.74, 0.91, -0.95, -0.6);
    f.box("underGear", 0.12, 0.42, 0.74, 0.91, 0.6, 0.95);
    for (const k of [-1, 1]) {
      f.box("underGear", 0.14, 0.42, 0.55, 0.9, k * 0.34 - 0.09, k * 0.34 + 0.09);
      f.bar("cockGrey", 0.08, 0.3, disc(8, 0.068, k * 0.97, 0.655));
      f.bar("cockAmber", 0.08, 0.3, disc(8, 0.068, k * 0.81, 0.655));
      f.rod("labelRed", [0.06, 0.84, k * 0.92], [0.13, 0.84, k * 0.92], 0.035, 5);
    }
  });
  m.scope("brake hoses", () => {
    bent(f, "hose", [[0.03, 0.72, -0.62], [-0.09, 0.66, -0.6], [-0.12, 0.42, -0.49], [-0.12, 0.29, -0.2], [-0.12, 0.29, 0.1], [-0.12, 0.38, 0.33], [-0.04, 0.62, 0.53]], 0.03, 5);
    f.box("cockWhite", -0.05, 0.06, 0.69, 0.79, -0.68, -0.58);
    f.box("cockWhite", -0.04, 0.06, 0.57, 0.67, 0.65, 0.74);
    f.box("labelRed", -0.075, -0.02, 0.58, 0.63, 0.49, 0.55);
  });
  m.scope("snow plough", () => {
    // a bent plate: the middle ahead, the wings swept back to the wheels
    const rows: Array<[number, number, number, number]> = [[-1.24, 0.75, 1.0, 0.7], [-0.75, 0.32, 0.75, 0.2], [0.75, 0.32, 0.75, 0.2], [1.24, 0.75, 1.0, 0.7]];
    for (let i = 0; i + 1 < rows.length; i++) {
      const [a, b] = [rows[i]!, rows[i + 1]!];
      const foot = (r: [number, number, number, number]): number => Math.sign(r[0]) * Math.min(Math.abs(r[0]), 1.1);
      m.slab("plough", [f.p(a[1], 0.36, a[0]), f.p(b[1], 0.36, b[0]), f.p(b[3], 0.1, foot(b)), f.p(a[3], 0.1, foot(a))], [-f.e * 0.035, 0, 0]);
    }
    for (const k of [-1, 1]) f.box("underGear", 0.4, 0.5, 0.25, 0.42, k * 0.8 - 0.05, k * 0.8 + 0.05);
  });
}

/** One whole end: +1 the +X end. */
export function kiha40End(m: MeshBuilder, e: number, p: KihaEndPaint, over: number): void {
  const f = new EndFrame(m, e, KIHA40_TIP);
  const slices = p.bands.map((_, i) => new CabNose(m, kiha40CabSpec(e, p, i)));
  m.scope("skin", () => { for (const n of slices) n.draw(); });
  m.scope("gangway door", () => doorway(f, p));
  lamps(f, p);
  fittings(f, slices[p.bands.findIndex((b) => b[1] > 3.1)]!, p);
  apron(f, p);
  m.scope("coupler", () => centreCoupler(m, e, e * (KIHA40_TIP - 1.2), e * over, 0.88));
}
