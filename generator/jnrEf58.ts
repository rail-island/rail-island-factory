// The JNR EF58 (proc-vehicle-jnr-ef58): the 1,900 kW 2-C+C-2 express electric of 1946 - 1958 in the streamlined
// body it got from 1952, 172 built. This module holds the liveries, the sides and the distant model; the cab end is
// jnrEf58Nose.ts, running gear and roof jnrEf58Gear.ts. Each livery is one photographed locomotive:
//
// - standard is EF58 150 in JNR's blue and cream, the light panel over the faces up to the cab windows;
// - brown is EF58 122 in the grape brown every one was delivered in;
// - sleeper is EF58 91 in the blue train expresses' darker blue of 1960, the skirt cream from end to end;
// - aodaisho is EF58 93 in the pale green of the Tsubame and Hato expresses of 1956, the skirt yellow.
//
// 19.9 m over the couplers, 2.8 m wide. Both sides and both ends are alike. See docs/models/jnr-ef58.md.

import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { KIT_PALETTE, rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { ELECTRIC_LOCO_CATALOG } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { LOD_GLASS, LOD_PALETTE, fitLod, lodBogie, lodSideBox, type LodBand, type LodPart } from "./lodKit.ts";
import { drawEnd, FOOT, HALF_WIDTH, JOIN, RIB, ROWS, SECTION, SILL, SKIRT, TIP, WAIST, type EndPaint } from "./jnrEf58Nose.ts";
import { beamEnd, COUPLER, roofGear, runningGear } from "./jnrEf58Gear.ts";

const c = (color: string, roughness = 0.5): MaterialSpec => ({ color, metallic: 0.05, roughness });

interface Ef58Livery extends EndPaint {
  title: string;
  louvre: string;
  slat: string;
}

/** The keys are stored in saved maps: never rename them. */
export const EF58_LIVERIES: Record<string, Ef58Livery> = {
  standard: { title: "JNR blue, cream", number: "EF58 150", body: "blue", skirt: "blue", panel: "cream", numberMat: "figureDark", trim: "trimDull", tank: "tankGrey", louvre: "louvreBlue", slat: "slatBlue" },
  brown: { title: "JNR brown", number: "EF58 122", body: "brown", skirt: "brown", numberMat: "figureGold", trim: "trim", tank: "brown", louvre: "louvreBrown", slat: "slatBrown" },
  sleeper: { title: "Sleeper express", number: "EF58 91", body: "navy", skirt: "creamPale", numberMat: "figurePale", trim: "trim", tank: "navy", louvre: "louvreNavy", slat: "slatNavy" },
  aodaisho: { title: "Tsubame green", number: "EF58 93", body: "green", skirt: "yellow", numberMat: "figurePale", trim: "trim", tank: "green", louvre: "louvreGreen", slat: "slatGreen" },
};
export const EF58_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(EF58_LIVERIES).map(([k, l]) => [k, l.title])))];
const liveryOf = (v?: ParamValues): Ef58Livery => EF58_LIVERIES[String(resolveParams(EF58_PARAMS, v).livery)]!;

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  blue: c("#33527f", 0.42), navy: c("#213760", 0.4), creamPale: c("#e8e0bf", 0.48), louvreNavy: c("#121f38", 0.8), slatNavy: c("#2b426b", 0.6), cream: c("#e6dcae", 0.48), brown: c("#5f3029", 0.45), green: c("#4f8263", 0.42), yellow: c("#e0a416", 0.45),
  louvreBlue: c("#1b2f52", 0.8), slatBlue: c("#3c5b88", 0.6), louvreBrown: c("#35190f", 0.8), slatBrown: c("#7a4636", 0.6), louvreGreen: c("#2c4f3b", 0.8), slatGreen: c("#5d8f70", 0.6),
  trimDull: { color: "#8b887e", metallic: 0.3, roughness: 0.4 }, trim: { color: "#c3bfb2", metallic: 0.35, roughness: 0.35 }, chrome: { color: "#cfd2d2", metallic: 0.35, roughness: 0.3 },
  figureDark: c("#4b3f36", 0.5), figureGold: c("#d9c48e", 0.45), figurePale: c("#d5dad6", 0.4),
  glass: { color: "#2b353b", metallic: 0.3, roughness: 0.1, glass: true },
  lampHead: { color: "#f1eddc", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#8f1f24", roughness: 0.25, lamp: { role: "tail" } },
  rubber: c("#191b1c", 0.7), seam: c("#1f2224", 0.8), under: c("#1f2021", 0.9), plate: c("#2a2622", 0.5),
  frame: c("#2d2c2b", 0.85), box: c("#383634", 0.8), boxPale: c("#4c4946", 0.75), iron: c("#313131", 0.75), beam: c("#2b2b2c", 0.7), knuckle: c("#4d3b33", 0.75),
  tread: c("#8b8781", 0.5), wheel: c("#353331", 0.8), steel: c("#77777a", 0.5), hose: c("#1c1d1e", 0.75), post: c("#e6e5df", 0.5), tankGrey: c("#54585c", 0.6),
  funnel: c("#8f979e", 0.55), board: c("#55524d", 0.8), roofBox: c("#4a4d50", 0.75), copper: c("#8a5d3c", 0.5), pantograph: c("#4b4a47", 0.6), insulator: c("#c8c4b6", 0.4),
};

const onSide = (s: number): Place => (x, y, d) => [x, y, s * (HALF_WIDTH + d)];
/** Side s read by a viewer beside it. */
const readSide = (s: number): Place => (u, y, d) => [s * u, y, s * (HALF_WIDTH + d)];

/** Where the skirt under the cabs starts to drop and where it is down. */
const DROP = [4.668, 6.235] as const;

/** The plain body between the two cab ends. */
function shell(m: MeshBuilder, l: Ef58Livery): void {
  const J = JOIN;
  for (const s of [-1, 1]) m.scope(s > 0 ? "right wall" : "left wall", () => {
    const P = (x: number, y: number): Vec3 => [x, y, s * HALF_WIDTH];
    for (let i = 1; i < ROWS.length; i++) {
      const [a, b] = [ROWS[i - 1]!, ROWS[i]!], mat = b <= SKIRT ? l.skirt : l.body;
      if (b <= SILL) {
        // the skirts under the two cabs
        for (const e of [-1, 1]) m.facets(mat, [P(e * DROP[0], b), P(e * DROP[1], a), P(e * J, a), P(e * DROP[0], b), P(e * J, a), P(e * J, b)], [0, 0, s]);
        continue;
      }
      const wa = half(a), wb = half(b);
      m.facets(mat, [[-J, a, s * wa], [J, a, s * wa], [J, b, s * wb], [-J, a, s * wa], [J, b, s * wb], [-J, b, s * wb]], [0, wa - wb, s * (b - a)]);
    }
  });
  m.scope("crown", () => { const w = half(ROWS[ROWS.length - 1]!); m.cap(l.body, [[J, w], [J, -w], [-J, -w], [-J, w]], ROWS[ROWS.length - 1]!); });
  m.scope("floor", () => {
    const at = (x: number, y: number): [Vec3, Vec3] => [[x, y, -HALF_WIDTH], [x, y, HALF_WIDTH]];
    const q = [at(-J, FOOT), at(-DROP[1], FOOT), at(-DROP[0], SILL), at(DROP[0], SILL), at(DROP[1], FOOT), at(J, FOOT)];
    for (let i = 1; i < q.length; i++) { const [a, b] = q[i - 1]!, [d, e] = q[i]!; m.facets("under", [a, b, e, a, e, d], [0, -1, 0]); }
  });
}
function half(y: number): number {
  for (let i = 1; i < SECTION.length; i++) { const a = SECTION[i - 1]!, b = SECTION[i]!; if (y <= b[0] + 1e-9) return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); }
  return SECTION[SECTION.length - 1]![1];
}

/** Window x ranges from the middle, one half (the other is its mirror), and the louvres under the outer ones. */
const WINDOWS = [[2.136, 2.815], [4.405, 5.037]] as const, LOUVRES = [[2.972, 3.871], [4.099, 5.032]] as const;

function flank(m: MeshBuilder, s: number, l: Ef58Livery): void {
  const on = onSide(s), n: Vec3 = [0, 0, s];
  const pane = (x0: number, x1: number, y0: number, y1: number, r: number): void => {
    surfacePanel(m, "seam", on, n, roundRect(x0, x1, y0, y1, r, 2), -0.01, 0.006);
    surfaceDecal(m, "glass", on, n, [roundRect(x0 + 0.022, x1 - 0.022, y0 + 0.022, y1 - 0.022, r * 0.8, 2)], 0.01);
  };
  m.scope("windows", () => { pane(-0.33, 0.33, 2.538, 3.152, 0.05); for (const e of [-1, 1]) for (const [a, b] of WINDOWS) pane(Math.min(e * a, e * b), Math.max(e * a, e * b), 2.538, 3.152, 0.05); });
  m.scope("louvres", () => {
    for (const e of [-1, 1]) for (const [a, b] of LOUVRES) {
      const x0 = Math.min(e * a, e * b), x1 = Math.max(e * a, e * b), N = 14, w = (x1 - x0 - 0.06) / N;
      surfacePanel(m, l.louvre, on, n, roundRect(x0, x1, 1.654, 2.38, 0.045, 2), -0.01, 0.005);
      for (let i = 0; i < N; i++) { const u = x0 + 0.03 + (i + 0.5) * w; m.facets(l.slat, ridge(on, u - w * 0.36, u + w * 0.36, 1.69, 2.345), n); }
    }
  });
  m.scope("plates", () => {
    const R = readSide(s), h = 0.12, ink = { width: 0.55, weight: 0.17, gap: 0.18 };
    surfacePanel(m, "plate", on, n, rect(-0.38, 2.17, 0.38, 2.36), -0.01, 0.014);
    m.facets("trim", letters(l.number, -wordWidth(l.number, h, ink) / 2, 2.205, h, false, ink).map(([u, v]) => R(u, v, 0.02)), n);
    surfacePanel(m, "trim", on, n, [[-0.1, 1.86], [-0.06, 1.81], [0.06, 1.81], [0.1, 1.86], [0.1, 1.99], [0.06, 2.04], [-0.06, 2.04], [-0.1, 1.99]], -0.01, 0.012);
  });
  // a lip under the eaves and the moulding over the skirt
  m.scope("mouldings", () => { for (const e of [-1, 1]) m.rod(l.skirt, [e * DROP[0], RIB, s * (HALF_WIDTH + 0.002)], [e * 8.9, RIB, s * (HALF_WIDTH + 0.002)], 0.014, 4); });
}
/** One louvre blade, its middle standing out. */
function ridge(on: Place, a: number, b: number, y0: number, y1: number): Vec3[] {
  const u = (a + b) / 2, A = on(a, y0, 0.008), B = on(a, y1, 0.008), C = on(u, y0, 0.02), D = on(u, y1, 0.02), E = on(b, y0, 0.008), F = on(b, y1, 0.008);
  return [A, C, D, A, D, B, C, E, F, C, F, D];
}

/** The cab door, its handrails and the cab window on side s at end e. */
function cabSide(m: MeshBuilder, s: number, e: number, l: Ef58Livery): void {
  const on = onSide(s), n: Vec3 = [0, 0, s];
  const X = (q: ReadonlyArray<readonly [number, number]>): Ring => { const r = q.map(([x, y]): [number, number] => [e * x, y]); return e > 0 ? r : r.reverse(); };
  m.scope("door", () => {
    const [a, b, y0, y1, t] = [7.19, 7.76, 1.57, 3.21, 0.022];
    surfaceDecal(m, "seam", on, n, [X(rect(a, y0, a + t, y1)), X(rect(b - t, y0, b, y1)), X(rect(a + t, y1 - t, b - t, y1)), X(rect(a + t, y0, b - t, y0 + t))], 0.004);
    surfacePanel(m, "seam", on, n, X(roundRect(7.4, 7.7, 2.52, 3.12, 0.06, 2)), -0.01, 0.006);
    surfaceDecal(m, "glass", on, n, [X(roundRect(7.42, 7.68, 2.54, 3.1, 0.05, 2))], 0.01);
    m.rod("steel", on(e * 7.27, 2.28, 0.035), on(e * 7.37, 2.28, 0.035), 0.013, 5);
    // the tread and the foothold let into the skirt
    surfacePanel(m, "steel", on, n, X(rect(a, 1.525, b, 1.565)), -0.01, 0.045);
    surfaceDecal(m, "seam", on, n, [X(rect(7.27, 1.225, 7.68, 1.43))], 0.005);
  });
  m.scope("handrails", () => {
    for (const [x, top] of [[7.07, 3.16], [7.88, 2.68]] as const) {
      m.rod(l.body, on(e * x, SKIRT, 0.065), on(e * x, top, 0.065), 0.019, 5);
      m.rod(l.skirt, on(e * x, 1.24, 0.065), on(e * x, SKIRT, 0.065), 0.019, 5);
      m.rod(l.skirt, on(e * x, 1.245, 0.065), on(e * (x - 0.03), 1.14, 0.13), 0.019, 5);
      for (const y of [1.6, 2.05, top - 0.04]) m.rod(l.body, on(e * x, y, -0.01), on(e * x, y, 0.07), 0.014, 4, false);
    }
    // the rungs that make the long one a ladder to the roof
    for (const y of [1.72, 2.12, 2.52, 2.92]) m.rod(l.body, on(e * 6.95, y, 0.06), on(e * 7.07, y, 0.06), 0.014, 4);
  });
  m.scope("cab window", () => {
    surfacePanel(m, l.body, on, n, X([[7.97, 2.45], [8.95, 2.45], [8.78, 3.16], [8.72, 3.2], [8.05, 3.2], [7.97, 3.12]]), -0.01, 0.022);
    surfaceDecal(m, "seam", on, n, [X([[8.04, 2.5], [8.885, 2.5], [8.735, 3.12], [8.7, 3.15], [8.09, 3.15], [8.04, 3.1]])], 0.026);
    surfaceDecal(m, "glass", on, n, [X([[8.07, 2.53], [8.4, 2.53], [8.4, 3.12], [8.11, 3.12], [8.07, 3.09]]), X([[8.44, 2.53], [8.845, 2.53], [8.705, 3.11], [8.69, 3.12], [8.44, 3.12]])], 0.03);
  });
  // the depot's two plate boxes ahead of the door
  m.scope("plate boxes", () => { for (const x of [8.32, 8.5]) { surfacePanel(m, "seam", on, n, X(rect(x, 2.2, x + 0.13, 2.4)), -0.01, 0.008); surfaceDecal(m, x < 8.4 ? "post" : l.body, on, n, [X(rect(x + 0.02, 2.22, x + 0.11, 2.38))], 0.012); } });
}

/** The JNR EF58 in a livery. */
export function jnrEf58(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), m = new MeshBuilder(PALETTE);
  m.scope("body", () => {
    shell(m, l);
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
      flank(m, s, l);
      for (const e of [1, -1]) m.scope(e > 0 ? "front cab" : "rear cab", () => cabSide(m, s, e, l));
    });
  });
  const end = (): void => { drawEnd(m, l); beamEnd(m); };
  m.scope("front end", end);
  m.scope("rear end", () => m.turned(0, end));
  roofGear(m);
  runningGear(m, l.tank);
  return m;
}

/** From far off: the vee of both faces with the light panel, the window rows, the dropped skirts and four dark trucks. */
export function jnrEf58Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const side: LodBand[] = [[SILL, SKIRT, l.skirt], [SKIRT, 3.61, l.body]];
  const end: LodBand[] = l.panel ? [[SILL, WAIST, l.panel], [WAIST, 3.61, l.body]] : side;
  const parts: LodPart[] = [
    ...[1, -1].map((e): LodPart => ({ draw: (m) => m.scope("skirt", () => lodSideBox(m, l.skirt, [[e * DROP[0], SILL], [e * DROP[1], FOOT], [e * 9.1, FOOT], [e * 9.1, SILL]], -1.39, 1.39)) })),
    ...[1, -1].map((e): LodPart => ({ draw: (m) => m.scope("headlamp", () => lodSideBox(m, l.body, [[e * 8.7, 3.45], [e * 9.35, 3.4], [e * 9.35, 3.74], [e * 8.7, 3.68]], -0.17, 0.17)) })),
    ...[2.75, -2.75].map((x): LodPart => ({ draw: (m) => m.scope("driving frame", () => lodBogie(m, x, 2.45, SILL - 0.01, 1.1, "frame")) })),
    ...[7.55, -7.55].map((x): LodPart => ({ draw: (m) => m.scope("leading truck", () => lodBogie(m, x, 1.5, FOOT - 0.01, 1.05, "frame")) })),
    ...[1, -1].map((e): LodPart => ({ optional: 5, draw: (m) => m.scope("buffer beam", () => lodSideBox(m, "beam", [[e * 9.1, 0.3], [e * COUPLER, 0.69], [e * COUPLER, 1.0], [e * 9.1, 1.07]], -0.8, 0.8)) })),
  ];
  return fitLod({
    palette: { ...PALETTE, ...LOD_PALETTE },
    shells: [{
      y0: SILL, hw: [[SILL, 1.4], [3.22, 1.4], [3.61, 0.8]], tip: [[SILL, TIP - 0.04], [WAIST, TIP], [3.22, 9.33], [3.61, 8.6]], setback: [[SILL, 0.42], [3.61, 0.3]],
      side, end, roof: l.body,
      sideWindows: [{ u: [-5.04, 5.04], y: [2.54, 3.15], mat: LOD_GLASS, optional: 20 }, { u: [8.07, 8.85], y: [2.54, 3.15], mat: LOD_GLASS, mirror: true, optional: 30 }],
      endWindows: [{ u: [-1.02, 1.02], y: [2.69, 3.16], mat: LOD_GLASS }],
    }],
    parts,
  }, 200);
}

export const JNR_EF58_DESIGNS: ProceduralDesign[] = [
  {
    id: "proc-vehicle-jnr-ef58", title: "JNR EF58", build: jnrEf58, buildLod: jnrEf58Lod, lodTriangles: 200, params: EF58_PARAMS,
    game: { weight: 115, power: 1900, maxspeed: 100, accel: null }, catalog: ELECTRIC_LOCO_CATALOG, references: "jnr-ef58",
  },
];
