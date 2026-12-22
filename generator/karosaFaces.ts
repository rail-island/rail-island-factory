// The curved ends of the Karosa 700 and 900 series (docs/models/recognisable-buses.md, busFace.ts),
// measured on the photographs in assets/karosa-short/ and assets/karosa-long/. The 700: a flat,
// upright front whose one-piece windscreen stands between two quarter lights, a coloured panel over
// a black mask, a bar bumper; a full-width rear window. The 900: a windscreen wrapped round
// the corners under a domed cap, a lidded white panel over a deep moulded bumper; a small rear
// window and tall lamps round the corners. Heights are metres above the road, d metres back from
// the tip, lat metres from the centre line, the viewer's right positive.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, NoseQuery, Pt } from "./cabNose.ts";
import type { BusFace } from "./busFace.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

export type KarosaSeries = "700" | "900" | "951";

/** What the ends of one Karosa need to know of its variant. */
export interface KarosaEnd {
  value: string;
  series: KarosaSeries;
  /** The 900's bumper paint. */
  bumper: string;
}

/** Where the shell stops behind each end's tip, [y, d] from the floor to the crown. */
export const KAROSA_JOIN: Record<"front" | "rear", Record<"700" | "900", Pt[]>> = {
  front: { "700": [[0.3, 0.36], [2.9, 0.36], [3.1, 0.75]], "900": [[0.3, 0.46], [2.9, 0.46], [3.1, 1.15]] },
  rear: { "700": [[0.3, 0.12], [1.42, 0.12], [2.9, 0.36], [3.1, 0.75]], "900": [[0.3, 0.34], [1.42, 0.34], [2.9, 0.56], [3.1, 1.05]] },
};

// --- drawing on the skin ----------------------------------------------------------

const box = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const disc = (r: number, k: number): Pt[] => Array.from({ length: k }, (_, i): Pt => [r * Math.cos((2 * Math.PI * i) / k), r * Math.sin((2 * Math.PI * i) / k)]);

/** A rectangle laid flat on the skin, in `k` pieces across. */
function patch(n: CabNose, mat: string, lat0: number, lat1: number, y0: number, y1: number, proud: number, k = 1): void {
  const tris: Pt[] = [];
  for (let i = 0; i < k; i++) {
    const [a, b] = [lat0 + ((lat1 - lat0) * i) / k, lat0 + ((lat1 - lat0) * (i + 1)) / k];
    tris.push([a, y0], [b, y0], [b, y1], [a, y0], [b, y1], [a, y1]);
  }
  n.decal(mat, tris, proud);
}

const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** A straight strip from a to b, `w` wide: a low ridge `proud` high, its feet in the skin, in `k` pieces. */
function strip(n: CabNose, mat: string, a: Pt, b: Pt, w: number, proud: number, k = 2): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ox, oy] = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
  const at = (t: number, s: number, out: number): Vec3 => {
    const [lat, y] = [a[0] + (b[0] - a[0]) * t + s * ox, a[1] + (b[1] - a[1]) * t + s * oy];
    const u = n.uAt(lat, y);
    const [p, v] = [n.at(u, y).p, n.normal(u, y)];
    return [p[0] + v[0] * out, p[1] + v[1] * out, p[2] + v[2] * out];
  };
  for (let i = 0; i < k; i++) {
    const [t, u] = [i / k, (i + 1) / k];
    const mid = n.normal(n.uAt(a[0] + ((b[0] - a[0]) * (t + u)) / 2, a[1] + ((b[1] - a[1]) * (t + u)) / 2), a[1] + ((b[1] - a[1]) * (t + u)) / 2);
    for (const s of [-1, 1]) {
      const [p, q, c, d] = [at(t, s, -0.004), at(u, s, -0.004), at(u, 0, proud), at(t, 0, proud)];
      n.m.facets(mat, [p, q, c, p, c, d], mid);
    }
    // the ridge's ends
    for (const e of i === 0 ? [0] : i === k - 1 ? [1] : []) {
      n.m.facets(mat, [at(e, -1, -0.004), at(e, 1, -0.004), at(e, 0, proud)], minus(at(e, 0, 0), at(1 - e, 0, 0)));
    }
  }
}

/** Lettering centred on `lat`, its foot at `y`, `h` high and `w` wide a letter. */
function text(n: CabNose, mat: string, s: string, lat: number, y: number, h: number, proud: number, w = h * 0.62): void {
  const gap = w * 0.32;
  n.decal(mat, strokeText(s, lat - strokeWidth(s, w, gap) / 2, y, h, w, gap, false, h * 0.15), proud);
}

/** A small housing standing on the skin. */
const lump = (n: CabNose, mat: string, lat: number, y: number, w: number, h: number, proud: number, depth = 0.05): void => n.plate(mat, lat, y, box(w, h), proud, depth);

/** The seam round the filler's hatch in the belt. */
function hatch(n: CabNose, a: number, b: number, y0: number, y1: number): void {
  for (const y of [y0, y1]) patch(n, "seam", a, b, y - 0.006, y + 0.006, 0.003);
  for (const l of [a, b]) patch(n, "seam", l - 0.006, l + 0.006, y0, y1, 0.0045);
}

/** A wiper: its arm from the pivot to the blade's middle, the blade `half` long either side of it. */
function wiper(n: CabNose, pivot: Pt, tip: Pt, half: number, rise: number): void {
  strip(n, "frame", pivot, tip, 0.022, 0.014, 3);
  strip(n, "rubber", [tip[0] - half, tip[1] + rise], [tip[0] + half, tip[1] - rise], 0.02, 0.01, 3);
  n.plate("frame", pivot[0], pivot[1], disc(0.03, 6), 0.034, 0.05);
}

const onEnd = (q: NoseQuery): boolean => Math.abs(q.u) <= 2;

/** Paint between two heights over the face as far as u = `half` (1 the corner's start) either side; `arch` lifts the top edge in the middle. */
function pane(mat: string, y0: number, y1: number, half: number, arch = 0): NoseLayer {
  return {
    mat, name: `${mat} ${y0}`, where: { face: true, y: [y0, y1 + arch] },
    inside: (q) => Math.abs(q.u) <= half && q.y >= y0 && q.y <= y1 + arch * (1 - (q.u / half) ** 2),
  };
}

const band = (mat: string, y0: number, y1: number): NoseLayer => ({ mat, name: `${mat} ${y0}`, where: { y: [y0, y1] }, inside: (q) => q.y >= y0 && q.y <= y1 });
const rect = (mat: string, lat0: number, lat1: number, y0: number, y1: number): NoseLayer => ({ mat, name: `${mat} ${lat0} ${y0}`, where: { face: true, y: [y0, y1] }, inside: (q) => onEnd(q) && q.lat >= lat0 && q.lat <= lat1 && q.y >= y0 && q.y <= y1 });

/** A flat panel close behind the glass (`lat`, `y` its centre, `w` by `h`) and what is written on it, in the panel's own plane. */
function board(n: CabNose, mat: string, lat: number, y: number, w: number, h: number): (mat: string, tris: readonly Pt[], out?: number) => void {
  lump(n, mat, lat, y, w, h, 0.012);
  const f = n.frameAt(lat, y);
  return (ink, tris, out = 0.015) => n.m.facets(ink, tris.map(([a, b]): Vec3 => [0, 1, 2].map((k) => f.p[k]! + f.n[k]! * out + f.t[k]! * a + f.b[k]! * b) as Vec3), f.n);
}

/** Lettering for a board: centred on `a`, its foot at `b`. */
function letters(s: string, a: number, b: number, h: number, w = h * 0.62): Pt[] {
  const gap = w * 0.32;
  return strokeText(s, a - strokeWidth(s, w, gap) / 2, b, h, w, gap, false, h * 0.15);
}

/** The route display behind the windscreen's head, as photographed on each type. */
function frontDisplay(n: CabNose, v: KarosaEnd): void {
  if (v.value === "c734" || v.value === "lc735") {
    // a printed board in the windscreen's upper corner
    board(n, "blind", -0.68, 2.68, 0.52, 0.2)("frame", letters("ZAJEZD", 0, -0.037, 0.075));
    return;
  }
  const write = v.series === "700" ? board(n, "sign", -0.03, 2.66, 1.58, 0.26) : board(n, "sign", 0, 2.64, 1.6, 0.24);
  if (v.value === "b731") {
    // a lit panel with dark letters
    write("signText", [[-0.68, -0.1], [0.68, -0.1], [0.68, 0.1], [-0.68, -0.1], [0.68, 0.1], [-0.68, 0.1]]);
    write("sign", letters("MANIPULACNI JIZDA", 0, -0.05, 0.1, 0.052), 0.018);
    return;
  }
  const [line, place] = v.value === "b732" ? ["232", "UHRINEVES"] : v.value === "b741" ? ["75", "DOLNE HONY"] : v.value === "b951e" ? ["269", "CAKOVICE"] : v.value === "b931" ? ["42", ""] : v.value === "b931e" ? ["207", "STAROMESTSKA"] : ["48", "PORUBA"];
  write("signText", [...letters(line!, -0.55, -0.07, 0.14), ...letters(place!, 0.17, -0.05, 0.1, place!.length > 10 ? 0.055 : undefined)]);
}

// --- the 700's front --------------------------------------------------------------

/** The 700's front: windscreen foot and head, the coloured panel, the black mask. */
const F7 = { foot: 1.6, head: 2.83, panel: [0.98, 1.42], mask: [0.64, 0.98], half: 1.1 } as const;
/** The windscreen's half width, leaning in with the sides (the skin's u = 1). */
const screen7 = (y: number): number => 1.1 - (0.05 * Math.max(0, y - 1.5)) / 1.4;

function front700(v: KarosaEnd): BusFace {
  const coach = v.value === "lc735";
  return {
    bands: [[0.3, F7.foot - 0.05, "body"], [F7.foot - 0.05, 2.93, "frame"]],
    roof: "body",
    face: {
      dJoin: 0.75, dSide: 0.3, joinBack: KAROSA_JOIN.front["700"],
      profile: [[0.3, 0.03], [0.6, 0], [1.55, 0], [2.9, 0.17], [2.955, 0.175], [3.025, 0.24], [3.1, 0.5]],
      corner: [[0.3, 0.15], [2.9, 0.15], [3.1, 0.3]], cornerDepth: [[0.3, 0.22], [1.55, 0.22], [2.9, 0.13], [3.1, 0.2]],
      bulge: 0.04, cols: [2, 3, 1, 2], tolerance: 0.05,
      rows: [0.6, 1.55, 2.2, 2.93], roofFrom: 2.93,
      panes: [],
      layers: [
        rect("stripe", -F7.half, F7.half, F7.panel[0] - 0.01, F7.panel[1]),
        rect(coach ? "maskBlack" : "maskGrey", -F7.half, F7.half, F7.mask[0], F7.mask[1]),
        rect("grille", -0.7, 0.7, F7.mask[0] + 0.03, F7.mask[1] - 0.03),
        ...(coach ? [band("frame", F7.panel[1] + 0.03, F7.foot)] : []),
        // the quarter lights, from the windscreen's posts round to the door
        { mat: "glass", name: "quarter lights", where: { y: [F7.foot + 0.02, F7.head] }, inside: (q) => Math.abs(q.u) >= 4 / 3 - 1e-6 && Math.abs(q.u) <= 3.5 && q.y >= F7.foot + 0.02 && q.y <= F7.head },
        { mat: "trim", name: "quarter light beads", where: { face: true, y: [F7.foot + 0.02, F7.head] }, inside: (q) => Math.abs(q.u) >= 1.25 && Math.abs(q.u) <= 4 / 3 - 1e-6 && q.y >= F7.foot + 0.02 && q.y <= F7.head },
        pane("glass", F7.foot, F7.head, 1, 0.03),
      ],
    },
  };
}

function fit700front(m: MeshBuilder, n: CabNose, v: KarosaEnd): void {
  const coach = v.value === "lc735";
  const p0 = F7.panel[0];
  m.scope("panel", () => {
    if (coach) {
      // two pairs of slots
      for (const [a, b] of [[-0.78, -0.4], [-0.34, 0.02]] as const) for (const y of [1.17, 1.28]) patch(n, "grille", a, b, y, y + 0.045, 0.006, 2);
    } else {
      patch(n, "grille", -0.9, 0.36, 1.15, 1.36, 0.003, 4);
      for (let i = 0; i < 25; i++) patch(n, "stripe", -0.885 + i * 0.05, -0.857 + i * 0.05, 1.15, 1.36, 0.0045);
      n.plate(v.value === "c734" ? "frame" : "body", 0, 1.06, disc(0.055, 12), 0.01, 0.04);
      if (v.value === "c734") n.plate("trim", 0, 1.06, disc(0.038, 8), 0.016, 0.03);
    }
    for (const s of [-1, 1]) {
      lump(n, "frame", s * 1.01, 1.27, 0.115, 0.235, 0.01);
      lump(n, "lampAmber", s * 1.01, 1.27, 0.09, 0.21, 0.02);
      // the windscreen's catches over the panel's head
      lump(n, "trimGrey", s * 0.7 + 0.03, 1.47, 0.04, 0.15, 0.025);
    }
    patch(n, "frame", 0.52, 0.92, 1.14, 1.19, 0.003);
    text(n, "trim", "KAROSA", 0.72, 1.15, 0.03, 0.006, 0.034);
    patch(n, "frame", -F7.half, F7.half, p0 - 0.006, p0 + 0.008, 0.004, 4);
  });
  m.scope("mask", () => {
    for (let i = 1; i < 6; i++) patch(n, "meshBar", -0.69, 0.69, 0.665 + i * 0.047, 0.675 + i * 0.047, 0.003, 4);
    for (let i = 1; i < 14; i++) patch(n, "meshBar", -0.7 + i * 0.1 - 0.005, -0.7 + i * 0.1 + 0.005, 0.68, 0.94, 0.005);
    for (const s of [-1, 1]) {
      if (coach) {
        lump(n, "frame", s * 0.9, 0.81, 0.27, 0.19, 0.012);
        lump(n, "lampHead", s * 0.9, 0.81, 0.235, 0.155, 0.02);
      } else n.lamp(s * 0.9, 0.81, 0.125, "lampHead", "rubber", 14);
    }
  });
  m.scope("wipers", () => {
    // the bright beads of the windscreen's rubber (the quarter lights' are painted)
    for (const s of [-1, 1]) strip(n, "trim", [s * (screen7(F7.foot) + 0.012), F7.foot], [s * (screen7(F7.head) + 0.012), F7.head], 0.013, 0.006);
    strip(n, "trim", [-1.1, F7.foot - 0.012], [1.1, F7.foot - 0.012], 0.013, 0.006, 4);
    // all three rest leaning to the door side
    for (const [p, t] of [[-0.18, -0.6], [0.45, 0.02], [1.02, 0.55]] as const) wiper(n, [p, F7.foot - 0.03], [t, F7.foot + 0.19], 0.3, 0.025);
  });
  m.scope("display", () => frontDisplay(n, v));
}

/** The 700's front bumper: a bar bent round the corners, its rubber blocks, plate and tow slot. */
export function karosaBumper(m: MeshBuilder, nose: number, v: KarosaEnd): void {
  const half: Pt[] = [[0.35, 1.262], [0.12, 1.262], [0.0, 1.215], [-0.09, 1.1]];
  const ring = [...half.map(([d, z]): Pt => [nose - d, z]), ...[...half].reverse().map(([d, z]): Pt => [nose - d, -z])];
  m.prism("stripe", ring, 0.34, 0.6);
  m.cap("stripe", ring, 0.34, false);
  const face = nose + 0.09;
  const on = (mat: string, z: number, y: number, w: number, h: number, proud: number): void => {
    m.slab(mat, [[face + proud, y - h / 2, z - w / 2], [face + proud, y - h / 2, z + w / 2], [face + proud, y + h / 2, z + w / 2], [face + proud, y + h / 2, z - w / 2]], [-0.02 - proud, 0, 0]);
  };
  // z is the viewer's left positive
  for (const z of [0.62, -0.66]) on("rubber", z, 0.47, 0.095, 0.23, 0.03);
  on("plateYellow", 0.08, 0.48, 0.48, 0.13, 0.012);
  on("frame", -0.37, 0.51, 0.2, 0.055, 0.008);
  if (v.value === "b731" || v.value === "b732" || v.value === "b741") for (const s of [-1, 1]) {
    m.scope("fog lamp", () => {
      m.slab("chrome", [[nose + 0.05, 0.235, s * 0.9 - 0.08], [nose + 0.05, 0.235, s * 0.9 + 0.08], [nose + 0.05, 0.345, s * 0.9 + 0.08], [nose + 0.05, 0.345, s * 0.9 - 0.08]], [-0.07, 0, 0]);
      m.slab("fogGlass", [[nose + 0.056, 0.25, s * 0.9 - 0.065], [nose + 0.056, 0.25, s * 0.9 + 0.065], [nose + 0.056, 0.33, s * 0.9 + 0.065], [nose + 0.056, 0.33, s * 0.9 - 0.065]], [-0.02, 0, 0]);
    });
  }
}

// --- the 900's front --------------------------------------------------------------

const F9 = { bumper: 0.9, foot: 1.62, head: 2.8 } as const;

function front900(v: KarosaEnd): BusFace {
  return {
    bands: [[0.3, F9.bumper, v.bumper], [F9.bumper, 1.42, "body"], [1.42, F9.foot - 0.05, v.value === "b931" ? "body" : "stripe"], [F9.foot - 0.05, 2.9, "frame"]],
    roof: "roofCap",
    face: {
      dJoin: 1.15, dSide: 0.42, joinBack: KAROSA_JOIN.front["900"],
      // the bumper stands 5 cm out of the mask over it
      profile: [[0.3, 0.12], [0.36, 0.02], [0.42, 0], [0.86, 0], [F9.bumper, 0.05], [1.57, 0.05], [2.9, 0.15], [2.955, 0.21], [3.025, 0.4], [3.07, 0.62], [3.1, 0.95]],
      corner: [[0.3, 0.32], [2.9, 0.34], [3.1, 0.4]], cornerDepth: [[0.3, 0.31], [1.57, 0.3], [2.9, 0.22], [3.1, 0.12]],
      bulge: 0.08, cols: [2, 4, 1, 1], tolerance: 0.035,
      rows: [0.36, 0.42, 0.86, F9.bumper, 1.57, 2.25, 2.9, 3.07], roofFrom: 2.9,
      panes: [],
      layers: [
        { mat: "glass", name: "windscreen", where: { face: true, y: [F9.foot, F9.head + 0.04] }, inside: (q) => Math.abs(q.u) <= 1.875 && q.y >= F9.foot && q.y <= F9.head + 0.04 * (1 - q.lat * q.lat) },
      ],
    },
  };
}

function fit900front(m: MeshBuilder, n: CabNose, v: KarosaEnd): void {
  // the B 931 E already has the 951's two single slots
  const slatted = v.series === "900" && v.value !== "b931e";
  const early = v.value === "b931";
  m.scope("panel", () => {
    // the lid's seams
    for (const s of [-1, 1]) patch(n, "seam", s * 0.93 - 0.006, s * 0.93 + 0.006, F9.bumper + 0.01, 1.41, 0.004);
    if (slatted) {
      // a short and a long pair of slots on the door side, the maker's name pressed on the other
      for (const y of [1.03, 1.14]) for (const [a, b] of [[-0.86, -0.56], [-0.5, 0.26]] as const) patch(n, "grille", a, b, y, y + 0.045, 0.006, 2);
      text(n, early ? "frame" : "seam", "KAROSA", 0.68, 0.98, 0.055, 0.005, 0.05);
    } else {
      // two long slots either side of the badge
      for (const s of [-1, 1]) patch(n, "grille", s > 0 ? 0.12 : -0.85, s > 0 ? 0.85 : -0.12, 1.02, 1.075, 0.006, 3);
      n.plate("trim", 0, 1.05, disc(0.05, 6), 0.012, 0.04);
    }
  });
  m.scope("bumper", () => {
    // the mouth, wider at its top; below it the plate and the lower slot
    const mouth: Pt[] = [];
    for (let i = 0; i < 8; i++) {
      const [a, b] = [i / 4 - 1, (i + 1) / 4 - 1];
      mouth.push([a * 0.5, 0.67], [b * 0.5, 0.67], [b * 0.62, 0.8], [a * 0.5, 0.67], [b * 0.62, 0.8], [a * 0.62, 0.8]);
    }
    n.decal("grille", mouth, 0.004);
    if (early) lump(n, "chrome", 0, 0.745, 0.08, 0.08, 0.02);
    for (const l of [-0.31, 0.31]) lump(n, "grille", l, 0.465, 0.61, 0.05, 0.008);
    lump(n, "plateYellow", 0, 0.555, 0.52, 0.12, 0.022);
    for (const s of [-1, 1]) {
      lump(n, "frame", s * 0.845, 0.73, 0.235, 0.155, 0.01);
      lump(n, "lampHead", s * 0.845, 0.73, 0.205, 0.125, 0.02);
      lump(n, "lampAmber", s * 1.085, 0.73, 0.2, 0.125, 0.022, 0.09);
      lump(n, "frame", s * 0.88, 0.488, 0.24, 0.085, 0.006);
      if (early || v.series === "951") lump(n, "fogGlass", s * 0.88, 0.488, 0.15, 0.065, 0.014);
    }
  });
  if (v.series === "951") m.scope("roof lamps", () => { for (const s of [-1, 1]) lump(n, "marker", s * 0.82, 2.965, 0.13, 0.03, 0.03); });
  m.scope("wipers", () => {
    wiper(n, [-0.9, F9.foot - 0.08], [-0.4, F9.foot + 0.17], 0.42, -0.02);
    wiper(n, [0.86, F9.foot - 0.08], [0.45, F9.foot + 0.23], 0.4, -0.01);
  });
  m.scope("display", () => frontDisplay(n, v));
}

// --- the tails --------------------------------------------------------------------

function rear700(): BusFace {
  return {
    bands: [[0.3, 0.56, "stripe"], [0.56, 1.4, "body"], [1.4, 1.95, "stripe"], [1.95, 2.93, "body"]],
    roof: "body",
    face: {
      dJoin: 0.75, dSide: 0.08, joinBack: KAROSA_JOIN.rear["700"],
      profile: [[0.3, 0.03], [0.4, 0], [1.42, 0], [2.9, 0.24], [2.955, 0.255], [3.025, 0.33], [3.1, 0.6]],
      corner: [[0.3, 0.07], [2.9, 0.07], [3.1, 0.2]], cornerDepth: [[0.3, 0.07], [2.9, 0.07], [3.1, 0.12]],
      bulge: 0.03, cols: [2, 1, 1, 1], tolerance: 0.05,
      rows: [0.56, 1.42, 2.2, 2.93], roofFrom: 2.93,
      panes: [],
      layers: [
        band("frame", 1.39, 1.43),
        pane("frame", 1.88, 2.86, 0.9922, 0.055),
        pane("glass", 1.92, 2.81, 0.9531, 0.055),
      ],
    },
  };
}

function fit700rear(m: MeshBuilder, n: CabNose, v: KarosaEnd): void {
  // the line number low in the window's corner: a card on the solo buses, lit figures on the B 741
  if (v.value === "b741") m.scope("rear route display", () => board(n, "sign", 0.72, 2.08, 0.34, 0.22)("signText", letters("75", 0, -0.07, 0.14)));
  else if (v.value !== "c734" && v.value !== "lc735") m.scope("rear route display", () => board(n, "blind", 0.72, 2.07, 0.2, 0.22)("frame", letters("X", 0, -0.06, 0.12)));
  m.scope("engine flap", () => {
    for (const s of [-1, 1]) patch(n, "seam", s * 0.87 - 0.007, s * 0.87 + 0.007, 0.57, 1.39, 0.004);
    lump(n, "body", 0, 1.17, 0.36, 0.05, 0.05);
    lump(n, "plateYellow", 0, 1.02, 0.32, 0.2, 0.014);
    lump(n, "frame", 0, 0.8, 0.035, 0.09, 0.03);
  });
  m.scope("belt", () => {
    if (v.value === "c734" || v.value === "lc735") {
      const plain = v.value === "c734";
      if (plain) {
        // the grey name strip across the belt
        patch(n, "trimGrey", -0.98, 0.72, 1.64, 1.72, 0.003, 3);
        text(n, "frame", "KAROSA", -0.78, 1.655, 0.05, 0.006);
        text(n, "frame", "C734", 0.56, 1.655, 0.05, 0.006);
      } else {
        for (let i = 0; i < 6; i++) patch(n, "grille", -0.62, -0.12, 1.48 + i * 0.062, 1.505 + i * 0.062, 0.004, 2);
        text(n, "frame", "KAROSA", -0.86, 1.66, 0.065, 0.004);
        text(n, "frame", "LC735", 0.12, 1.66, 0.065, 0.004);
      }
    } else if (v.value === "b741") {
      // a vent of upright bars in the middle, the grey name strip either side of it
      patch(n, "trimGrey", -0.98, 0.72, 1.56, 1.62, 0.003, 3);
      lump(n, "grille", 0, 1.66, 0.46, 0.2, 0.012);
      for (let i = 0; i < 9; i++) lump(n, "stripe", -0.2 + i * 0.05, 1.66, 0.018, 0.17, 0.018, 0.02);
    } else patch(n, "rub", -0.98, 0.62, 1.63, 1.64, 0.005, 3);
    hatch(n, 0.8, 1.0, 1.56, 1.76);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      lump(n, "frame", s * 1.06, 0.9, 0.2, 0.47, 0.012);
      ["lampHead", "lampRed", "lampRed", "lampAmber"].forEach((mat, i) => lump(n, mat, s * 1.06, 0.73 + i * 0.113, 0.18, 0.095, 0.022));
    }
  });
}

/** The tall lamps of the 900, round the corner: from the bottom red, white, red, red, amber. */
const LAMPS9: ReadonlyArray<readonly [string, number, number]> = [["reflector", 0.6, 0.72], ["lampHead", 0.735, 0.86], ["lampRed", 0.875, 1.01], ["lampRed", 1.025, 1.17], ["lampAmber", 1.185, 1.33]];
const inLamp = (q: NoseQuery, pad: number): boolean => { const u = Math.abs(q.u); return u >= 1.125 - pad && u <= 1.625 + pad; };

function rear900(v: KarosaEnd): BusFace {
  return {
    bands: [[0.3, 0.575, v.bumper], [0.575, 1.4, "body"], [1.4, 1.93, "stripe"], [1.93, 2.93, "body"]],
    roof: "roofCap",
    face: {
      dJoin: 1.05, dSide: 0.3, joinBack: KAROSA_JOIN.rear["900"],
      profile: [[0.3, 0.1], [0.36, 0.02], [0.42, 0], [0.54, 0], [0.575, 0.035], [1.42, 0.035], [2.9, 0.27], [2.955, 0.3], [3.025, 0.42], [3.07, 0.6], [3.1, 0.85]],
      corner: [[0.3, 0.28], [2.9, 0.28], [3.1, 0.35]], cornerDepth: [[0.3, 0.24], [2.9, 0.22], [3.1, 0.12]],
      bulge: 0.03, cols: [2, 4, 1, 1], tolerance: 0.035,
      rows: [0.42, 0.54, 0.575, 1.42, 2.2, 2.93], roofFrom: 2.93,
      panes: [],
      layers: [
        ...[-1, 1].flatMap((s): NoseLayer[] => [
          { mat: "frame", name: "lamp housing", where: { face: true, y: [0.585, 1.345] }, inside: (q) => q.u * s > 0 && inLamp(q, 0.0625) && q.y >= 0.585 && q.y <= 1.345 },
          ...LAMPS9.map(([mat, y0, y1]): NoseLayer => ({ mat, name: `lamp ${y0}`, where: { face: true, y: [y0, y1] }, inside: (q) => q.u * s > 0 && inLamp(q, 0) && q.y >= y0 && q.y <= y1 })),
        ]),
        pane("frame", 2.08, 2.85, 0.9531),
        pane("glass", 2.13, 2.8, 0.8906),
      ],
    },
  };
}

function fit900rear(m: MeshBuilder, n: CabNose, v: KarosaEnd): void {
  m.scope("engine flap", () => {
    for (const s of [-1, 1]) patch(n, "seam", s * 0.89 - 0.007, s * 0.89 + 0.007, 0.59, 1.39, 0.004);
    patch(n, "seam", -0.89, 0.89, 1.385, 1.399, 0.006, 3);
    lump(n, "plateYellow", 0, 0.98, 0.5, 0.13, 0.014);
    for (const s of [-1, 1]) lump(n, "frame", s * 0.13, 1.065, 0.09, 0.03, 0.035);
    lump(n, "frame", 0, 0.86, 0.16, 0.03, 0.035);
  });
  if (v.series === "951") {
    // the later tail (a B 941 in Zlin): louvres across the belt, the high lamps upright beside the window
    m.scope("louvres", () => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) lump(n, "grille", s * 0.45, 1.565 + i * 0.085, 0.86, 0.03, 0.01); });
    text(n, "frame", "KAROSA", -0.7, 1.975, 0.065, 0.004);
    m.scope("high lamps", () => {
      for (const s of [-1, 1]) {
        lump(n, "reflector", s * 1.03, 2.66, 0.075, 0.09, 0.025);
        lump(n, "marker", s * 1.03, 2.755, 0.075, 0.09, 0.025);
      }
    });
  } else {
    // the earlier one (a Prague B 941): a plain belt with the filler's hatch
    hatch(n, 0.55, 0.8, 1.56, 1.76);
    if (v.value.startsWith("b941")) m.scope("high lamps", () => {
      for (const s of [-1, 1]) {
        lump(n, "frame", s * 0.83, 2.895, 0.26, 0.075, 0.035);
        lump(n, "marker", s * 0.89, 2.895, 0.09, 0.045, 0.045);
        lump(n, "reflector", s * 0.78, 2.895, 0.09, 0.045, 0.045);
      }
    });
  }
  m.scope("reflectors", () => { for (const s of [-1, 1]) n.plate("reflector", s * 0.86, 0.48, disc(0.045, 8), 0.01, 0.04); });
  m.scope("rear route display", () => {
    board(n, "sign", 0.53, 2.62, 0.5, 0.24)("signText", letters("48", 0, -0.06, 0.12));
  });
}

/** The face of one end of a Karosa (`end` +1 the front). */
export function karosaFace(v: KarosaEnd, end: 1 | -1): BusFace {
  if (v.series === "700") return end > 0 ? front700(v) : rear700();
  return end > 0 ? front900(v) : rear900(v);
}

/** The fittings standing on that face, drawn with its nose. */
export function karosaFittings(m: MeshBuilder, n: CabNose, v: KarosaEnd, end: 1 | -1): void {
  if (v.series === "700") (end > 0 ? fit700front : fit700rear)(m, n, v);
  else (end > 0 ? fit900front : fit900rear)(m, n, v);
}
