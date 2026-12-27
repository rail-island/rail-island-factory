// The nose of the TRA EMU900 end car (assets/tra-emu900/SOURCES.md): a silver shell 1.76 m deep with the
// black mask across it - the raked windscreen with the destination display and two lamps behind it, the
// bonnet with the railway's letters, the two lamp panels standing out as horns, the white light strip in
// its housing like a smile - and the green stripe turning up to the horns. Under it the open coupler
// recess between the two halves of the skirt, the coupler, the hoses and the plough.
// d metres behind the tip, y above the rail, z across; paint is measured from ahead as [z, y].

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { box, cells, disc, lay, put, threes, type At, type Tri } from "./traTemu2000Skin.ts";
import { between, strip } from "./traTemu1000Skin.ts";
import { BODY, HALF, JOIN, surface } from "./traEmu900Skin.ts";

// ---------------------------------------------------------------------------
// the shell: over the recess's head one grid, under it one on each side of the recess

const HEAD = 1.27;
/** The columns as shares of the half width; the lower grid keeps those from `INNER` out. */
const COLUMNS: readonly number[] = [0, 0.17, 0.33, 0.44, 0.52, 0.59, 0.66, 0.74, 0.83, 0.92, 1];
const INNER = 2;
const ROWS: readonly number[] = [HEAD, 1.4, 1.55, 1.72, 1.9, 2.08, 2.26, 2.45, 2.65, 2.85, 3.02, ...HALF.slice(3).map((h) => h[0])];
const UPPER: Vec3[][] = COLUMNS.map((c) => ROWS.map((y): Vec3 => { const z = edgeAt(HALF, y) * c; return [c === 1 ? JOIN : surface(z, y), y, z]; }));

/** The recess's edge from its head down to the skirt's foot, and the skirt's foot from there back to the hem, [z, y]. */
const MOUTH: Pt[] = [[COLUMNS[INNER]! * BODY.W, HEAD], [0.585, 1.255], [0.645, 1.18], [0.665, 1.05], [0.675, 0.87], [0.72, 0.72]];
const FOOT: Pt[] = [[0.72, 0.72], [0.765, 0.635], [0.84, 0.567], [0.93, 0.55], [1.03, 0.578], [1.13, 0.65], [1.215, 0.74], [1.3, 0.845], [1.37, 0.93]];
const REAR: readonly number[] = [HEAD, 1.2, 1.13, 1.06, 0.995, 0.93];
/** The skirt between its four edges (a Coons patch in [z, y] laid on the surface). */
const SKIRT: Vec3[][] = FOOT.map((f, i) => {
  const u = i / (FOOT.length - 1), top: Pt = [COLUMNS[INNER + i]! * BODY.W, HEAD], last = REAR.length - 1;
  const rear = (j: number): Pt => [j === last ? FOOT[FOOT.length - 1]![0] : edgeAt(HALF, REAR[j]!), REAR[j]!];
  return REAR.map((_, j): Vec3 => {
    const v = j / last, a = MOUTH[j]!, b = rear(j);
    const at = (k: 0 | 1): number => (1 - v) * top[k] + v * f[k] + (1 - u) * a[k] + u * b[k]
      - ((1 - u) * (1 - v) * MOUTH[0]![k] + u * (1 - v) * rear(0)[k] + (1 - u) * v * FOOT[0]![k] + u * v * rear(last)[k]);
    const z = at(0), y = at(1);
    return [i === FOOT.length - 1 ? JOIN : surface(z, y), y, z];
  });
});
const SHELL: readonly Tri[] = cells(UPPER, () => "silver");
const APRON: readonly Tri[] = cells(SKIRT, () => "silver");
const SKIN: readonly Tri[] = [...SHELL, ...APRON];

const mirror = (p: readonly Pt[]): Pt[] => p.map(([z, y]): Pt => [-z, y]);
const both = (p: readonly Pt[]): Pt[][] => [p.map((q): Pt => [q[0], q[1]]), mirror(p)];

// ---------------------------------------------------------------------------
// the face's paint, [z, y] of its +Z half

/** The windscreen's black surround from the middle of its head round to its foot, by height from the foot up. */
const SCREEN: Pt[] = [[0.925, 2.195], [0.975, 2.27], [1.015, 2.35], [1.075, 2.5], [1.108, 2.66], [1.095, 2.8], [1.03, 2.98], [0.93, 3.125], [0.79, 3.25], [0.6, 3.365], [0.4, 3.435], [0.2, 3.472], [0, 3.484]];
/** The bonnet's with the horns of the lamp panels, from the windscreen's foot down to the middle of the chin. */
const BONNET: Pt[] = [[0.925, 2.195], [1.03, 2.1], [1.105, 2.005], [1.05, 1.86], [0.99, 1.73], [0.925, 1.62], [0.845, 1.5], [0.76, 1.42], [0.62, 1.375], [0.4, 1.35], [0, 1.335]];
/** The convex field inside an edge and its mirror image. */
const field = (edge: readonly Pt[]): Pt[] => [...edge, ...mirror(edge).reverse()];
/** The clear part of the windscreen inside its black border. */
const CLEAR: Pt[] = [[0.8, 2.255], [0.86, 2.4], [0.93, 2.62], [0.955, 2.76], [0.955, 2.9], [0.925, 2.985], [0.86, 3.03], [0, 3.045]];
/** The lamp panel's inner edge from the windscreen's foot to the light strip's housing and down to the chin. */
const PANEL: Pt[] = [[0.86, 2.19], [0.73, 1.89], [0.6, 1.635], [0.655, 1.5], [0.715, 1.4]];
/** The light strip's lower and upper edge, from the middle out. */
const STRIP_LOW: Pt[] = [[0, 1.437], [0.2, 1.441], [0.4, 1.452], [0.56, 1.47]], STRIP_HIGH: Pt[] = [[0, 1.52], [0.2, 1.524], [0.38, 1.538], [0.515, 1.563]];
/** Where its red ends begin. */
const RED = 0.3;

/** The green stripe's lower and upper edge from the horn back to the join, [z, y]. */
const GREEN_LOW: Pt[] = [[0.93, 1.628], [0.99, 1.578], [1.05, 1.54], [1.11, 1.507], [1.18, 1.48], [1.26, 1.461], [1.35, 1.45], [1.45, 1.447]];
const GREEN_HIGH: Pt[] = [[1.103, 2.0], [1.13, 1.945], [1.165, 1.893], [1.205, 1.848], [1.25, 1.808], [1.305, 1.774], [1.37, 1.753], [1.45, 1.747]];

/** The railway's letters TR on the bonnet, [u, v] read from the left. */
const LETTERS: ReadonlyArray<readonly Pt[]> = [
  [[-0.165, 0.045], [0.12, 0.045], [0.155, 0.088], [-0.148, 0.088]], [[0.12, 0.045], [0.165, 0.045], [0.172, 0.07], [0.155, 0.088]],
  [[-0.185, -0.088], [-0.128, -0.088], [-0.03, 0.045], [-0.087, 0.045]],
  [[0.108, -0.012], [0.142, -0.012], [0.165, 0.045], [0.12, 0.045]], [[-0.025, -0.012], [0.142, -0.012], [0.12, -0.026], [0.02, -0.03]], [[-0.012, 0.004], [0.115, 0.004], [0.108, -0.012], [-0.025, -0.012]],
  [[0.02, -0.03], [0.075, -0.029], [0.122, -0.088], [0.062, -0.088]],
];
/** Strokes of the display's three characters (local train), each in a unit box: [u, v] to [u, v]. */
const SIGN: ReadonlyArray<ReadonlyArray<readonly [number, number, number, number]>> = [
  [[0.04, 0.94, 0.96, 0.94], [0.08, 0.06, 0.08, 0.94], [0.08, 0.06, 0.96, 0.06], [0.34, 0.8, 0.74, 0.8], [0.34, 0.58, 0.74, 0.58], [0.34, 0.58, 0.34, 0.8], [0.74, 0.58, 0.74, 0.8], [0.2, 0.44, 0.48, 0.44], [0.2, 0.2, 0.48, 0.2], [0.2, 0.2, 0.2, 0.44], [0.48, 0.2, 0.48, 0.44], [0.6, 0.44, 0.88, 0.44], [0.6, 0.2, 0.88, 0.2], [0.6, 0.2, 0.6, 0.44], [0.88, 0.2, 0.88, 0.44]],
  [[0.08, 0.02, 0.08, 0.95], [0.92, 0.02, 0.92, 0.95], [0.08, 0.95, 0.42, 0.95], [0.58, 0.95, 0.92, 0.95], [0.08, 0.8, 0.42, 0.8], [0.58, 0.8, 0.92, 0.8], [0.08, 0.65, 0.42, 0.65], [0.58, 0.65, 0.92, 0.65], [0.42, 0.65, 0.42, 0.95], [0.58, 0.65, 0.58, 0.95], [0.3, 0.5, 0.7, 0.5], [0.3, 0.3, 0.7, 0.3], [0.3, 0.1, 0.7, 0.1], [0.3, 0.1, 0.3, 0.5], [0.7, 0.1, 0.7, 0.5]],
  [[0.08, 0.86, 0.92, 0.86], [0.2, 0.7, 0.8, 0.7], [0.2, 0.52, 0.8, 0.52], [0.2, 0.34, 0.8, 0.34], [0.2, 0.34, 0.2, 0.7], [0.8, 0.34, 0.8, 0.7], [0.03, 0.18, 0.97, 0.18], [0.5, 0, 0.5, 1]],
];

function facePaint(m: MeshBuilder, X: At, e: number, number: string): void {
  // read from ahead: the viewer's left is the +Z side of a car facing +X
  const front = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, SHELL, e, mat, polys, proud, true);
  const read = (p: ReadonlyArray<readonly Pt[]>, u: number, v: number): Pt[][] => p.map((q) => q.map((a): Pt => [-(u + a[0]), v + a[1]]));
  m.scope("stripe", () => { const p = between(GREEN_LOW, GREEN_HIGH); front("green", [...p, ...p.map(mirror)], 0.002); });
  m.scope("mask", () => {
    front("mask", [field(SCREEN)], 0.003);
    front("bonnet", [field(BONNET)], 0.003);
  });
  m.scope("windscreen", () => {
    front("screenGlass", [field(CLEAR)], 0.006);
    // the joint of glass and bonnet, the panels' and the housing's joints
    front("joint", strip([[-0.925, 2.195], [-0.45, 2.187], [0, 2.184], [0.45, 2.187], [0.925, 2.195]], 0.012), 0.0065);
  });
  m.scope("display", () => {
    front("display", [[[-0.445, 3.115], [0.445, 3.115], [0.415, 3.36], [-0.415, 3.36]]], 0.0065);
    const h = 0.135, w = 0.13;
    SIGN.forEach((g, i) => front("displayGreen", read(g.map(([a, b, c, d]): Pt[] => { const t = 0.045; return a === c ? box(a - t, a + t, b, d) : box(a, c, b - t, b + t); }).map((q) => q.map((p): Pt => [p[0] * w, p[1] * h])), -0.225 + i * 0.16, 3.17), 0.0095));
  });
  m.scope("number", () => front("numberInk", threes(strokeText(number, 0, 0, 0.062, 0.052, 0.018, false, 0.011).map(([u, v]): Pt => [0.79 - u, 2.95 + v])), 0.0095));
  m.scope("lamp panels", () => {
    // the panels a shade deeper than the bonnet, their joints, the ring round the strip's housing
    const outer: Pt[] = [[0.925, 2.195], [1.105, 2.005], [0.925, 1.62], [0.845, 1.5], [0.76, 1.42]];
    const p = between(PANEL, outer);
    front("panel", [...p, ...p.map(mirror)], 0.0045);
    for (const q of both(PANEL)) front("joint", strip(q, 0.011), 0.0065);
    front("joint", strip([[-0.6, 1.635], [-0.3, 1.603], [0, 1.592], [0.3, 1.603], [0.6, 1.635]], 0.011), 0.0065);
    const lamp = (z: number, y: number, ring: number): void => {
      for (const k of [1, -1]) {
        front("lampWell", [disc(k * z, y, ring, ring, 14)], 0.0085);
        front("lampLens", [disc(k * z, y, ring * 0.76, ring * 0.76, 12)], 0.011);
        for (let i = 0; i < 7; i++) { const a = (i / 6) * 2 * Math.PI, r = i === 6 ? 0 : ring * 0.48; front("lampHead", [disc(k * z + r * Math.cos(a), y + r * Math.sin(a), ring * 0.19, ring * 0.19, 6)], 0.0135); }
      }
    };
    lamp(0.885, 1.895, 0.1);
    lamp(0.765, 1.665, 0.1);
  });
  m.scope("head lamps", () => {
    // four lights in a cross in each round glass beside the display
    for (const k of [1, -1]) {
      front("lampRing", [disc(k * 0.66, 3.235, 0.108, 0.1, 16)], 0.0065);
      front("lampBowl", [disc(k * 0.66, 3.235, 0.092, 0.084, 14)], 0.009);
      for (const q of [[0, 0.036], [0, -0.036], [0.038, 0], [-0.038, 0]]) front("lampHead", [disc(k * 0.66 + q[0]!, 3.235 + q[1]!, 0.028, 0.026, 8)], 0.0115);
    }
  });
  m.scope("light strip", () => {
    // white across, its ends the train's tail lights
    const cut = (p: readonly Pt[], z0: number, z1: number): Pt[] => [[z0, edgeAt(p, z0)], ...p.filter((q) => q[0] > z0 + 1e-6 && q[0] < z1 - 1e-6), [z1, edgeAt(p, z1)]];
    const piece = (z0: number, z1: number): Pt[][] => { const zs = [z0, z1]; return between(cut(STRIP_LOW, zs[0]!, zs[1]!), cut(STRIP_HIGH, zs[0]!, zs[1]!)); };
    const mid = piece(0, RED).filter((q) => q.length === 4), low = STRIP_LOW.slice(2), high = STRIP_HIGH.slice(2);
    const end: Pt[][] = [[[RED, edgeAt(STRIP_LOW, RED)], low[0]!, high[0]!, [RED, edgeAt(STRIP_HIGH, RED)]], [low[0]!, low[1]!, high[1]!, high[0]!]];
    front("stripWhite", [...mid, ...mid.map(mirror)], 0.0085);
    front("stripTail", [...end, ...end.map(mirror)], 0.0085);
  });
  m.scope("letters", () => front("letterGrey", read(LETTERS, 0, 1.955), 0.006));
  m.scope("skirt joint", () => {
    for (const q of both([[0.672, 0.94], [0.85, 0.938], [1.05, 0.935], [1.25, 0.932], [1.4, 0.93]])) lay(m, X, e, APRON, e, "jointPale", strip(q, 0.012), 0.004, true);
  });
}

/** Both wipers parked across the foot of the glass, their pivots on the bonnet. */
function wipers(m: MeshBuilder, X: At, e: number): void {
  const on = (lat: number, y: number, off: number): Vec3 => [X(surface(Math.abs(lat), y) - off * 0.8), y + off * 0.6, e * lat];
  const rod = (a: Pt, b: Pt, off0: number, off1: number, r: number, n: number): void => {
    for (let i = 0; i < n; i++) {
      const p = (k: number): Vec3 => on(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, off0 + ((off1 - off0) * k) / n);
      m.rod("wiper", p(i), p(i + 1), r, 4);
    }
  };
  m.scope("wipers", () => {
    for (const z of [0, -0.66]) {
      m.rod("wiper", on(z, 2.125, -0.01), on(z, 2.125, 0.07), 0.034, 7);
      rod([z, 2.125], [z + 0.3, 2.265], 0.06, 0.06, 0.026, 2);
      rod([z + 0.3, 2.265], [z + 0.55, 2.335], 0.06, 0.045, 0.019, 2);
      rod([z + 0.82, 2.315], [z + 0.1, 2.215], 0.024, 0.024, 0.016, 3);
    }
  });
}

/** Behind the shell: the recess's walls, the inner faces of the skirt, the floor over the bogie. */
function inside(m: MeshBuilder, X: At, e: number): void {
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  m.scope("skirt inside", () => {
    // the skirt's plate 25 mm thick
    const skin = new Map<string, Vec3>(), key = (p: Vec3): string => p.map((v) => v.toFixed(5)).join(",");
    for (const t of APRON) t.p.forEach((p, i) => skin.set(key(p), t.at[i]!));
    const deep = (p: Vec3, s: number): Vec3 => { const n = skin.get(key(p))!; return [X(p[0] - n[0] * 0.025), p[1] - n[1] * 0.025, s * (p[2] - n[2] * 0.025)]; };
    for (const s of [1, -1]) {
      for (const t of APRON) m.facets("recess", t.p.map((p) => deep(p, s)), [e * t.n[0], -t.n[1], -s * t.n[2]]);
      // its rear edge at the join
      const rear = SKIRT[SKIRT.length - 1]!;
      for (let j = 0; j + 1 < rear.length; j++) { const a = rear[j]!, b = rear[j + 1]!; quad("silver", [X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], deep(b, s), deep(a, s), [-e, 0, 0]); }
      // its edge along the recess and the foot
      const edge: Vec3[] = [...SKIRT[0]!, ...SKIRT.slice(1).map((c) => c[c.length - 1]!)];
      for (let i = 0; i + 1 < edge.length; i++) {
        const a = edge[i]!, b = edge[i + 1]!, down = i >= REAR.length - 1;
        quad("silver", [X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], deep(b, s), deep(a, s), down ? [-e * 0.3, -1, -s * 0.2] : [0, -0.3, -s]);
      }
    }
  });
  m.scope("recess", () => {
    const back = 0.95, hw = 0.66, top = HEAD - 0.012;
    // the head, following the shell's lip, the back wall with the pale beam, the cheeks
    const lip = COLUMNS.slice(0, INNER + 1).map((c): Pt => [surface(c * BODY.W, HEAD), c * BODY.W]);
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < lip.length; i++) quad("recessPale", [X(lip[i]![0]), HEAD, s * lip[i]![1]], [X(lip[i + 1]![0]), HEAD, s * lip[i + 1]![1]], [X(0.3), top, s * lip[i + 1]![1]], [X(0.3), top, s * lip[i]![1]], [0, -1, 0]);
      quad("recess", [X(0.3), 1.0, s * hw], [X(back), 1.0, s * hw], [X(back), top, s * hw], [X(0.3), top, s * hw], [0, 0, -s]);
      quad("recess", [X(0.2), top, s * lip[INNER]![1]], [X(back), top, s * lip[INNER]![1]], [X(back), top, s * (hw + 0.02)], [X(0.2), top, s * (hw + 0.02)], [0, -1, 0]);
    }
    quad("recess", [X(0.3), top, -lip[INNER]![1]], [X(back), top, -lip[INNER]![1]], [X(back), top, lip[INNER]![1]], [X(0.3), top, lip[INNER]![1]], [0, -1, 0]);
    block(m, "recess", Math.min(X(back), X(back + 0.06)), Math.max(X(back), X(back + 0.06)), 0.5, top, -0.86, 0.86);
    block(m, "beam", Math.min(X(0.5), X(back)), Math.max(X(0.5), X(back)), 1.03, 1.2, -hw + 0.01, hw - 0.01);
    block(m, "recessPale", Math.min(X(0.36), X(0.5)), Math.max(X(0.36), X(0.5)), 1.2, top - 0.004, -hw + 0.03, hw - 0.03);
  });
  m.scope("floor", () => {
    // a plate across the shell over the skirt, open round the recess
    const y = 1.0, zs = [0.66, 0.8, 0.95, 1.1, 1.25, 1.36];
    for (const s of [1, -1]) for (let i = 0; i + 1 < zs.length; i++) {
      const a = zs[i]!, b = zs[i + 1]!;
      quad("recess", [X(surface(a, y) + 0.07), y, s * a], [X(surface(b, y) + 0.07), y, s * b], [X(JOIN + 0.02), y, s * b], [X(JOIN + 0.02), y, s * a], [0, -1, 0]);
    }
    quad("recess", [X(0.95), y, -0.66], [X(0.95), y, 0.66], [X(JOIN + 0.02), y, 0.66], [X(JOIN + 0.02), y, -0.66], [0, -1, 0]);
  });
}

/** The coupling plane ahead of the tip and the coupler's height. */
export const REACH = 0.38, COUPLER = 0.92;
function coupler(m: MeshBuilder, X: At, e: number): void {
  const span = (a: number, b: number): Pt => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  const bar = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => { const x = span(d0, d1); block(m, mat, x[0], x[1], y0, y1, Math.min(z0, z1), Math.max(z0, z1)); };
  m.scope("coupler", () => {
    // the shank, the cast head with its guard arm and knuckle
    const y = COUPLER;
    bar("couplerDark", -0.02, 0.95, y - 0.09, y + 0.09, -0.09, 0.09);
    bar("couplerGrey", -0.2, 0.0, y - 0.15, y + 0.15, -0.16, 0.16);
    const plan = (p: ReadonlyArray<Pt>): Ring => { const q = p.map(([d, z]): [number, number] => [X(d), e * z]); let t = 0; q.forEach((a, i) => { const b = q[(i + 1) % q.length]!; t += a[0] * b[1] - b[0] * a[1]; }); return t < 0 ? q : q.slice().reverse(); };
    const cast = (p: ReadonlyArray<Pt>, y0: number, y1: number): void => { m.cap("couplerGrey", plan(p), y0, false); m.prism("couplerGrey", plan(p), y0, y1); };
    cast([[-0.2, 0.16], [-0.2, 0.03], [-0.27, 0.05], [-REACH, 0.13], [-0.36, 0.19]], y - 0.14, y + 0.14);
    cast([[-0.2, -0.02], [-0.2, -0.16], [-0.3, -0.17], [-REACH, -0.1], [-0.37, -0.03], [-0.28, 0.0]], y - 0.13, y + 0.13);
    m.rod("couplerDark", [X(-0.27), y + 0.13, e * -0.09], [X(-0.27), y + 0.2, e * -0.09], 0.025, 6);
    m.rod("couplerDark", [X(-0.1), y - 0.15, e * -0.02], [X(-0.02), y - 0.26, e * -0.3], 0.014, 5);
  });
  m.scope("hoses", () => {
    for (const s of [1, -1]) {
      const red = s === e;
      m.rod("couplerGrey", [X(0.55), 1.0, s * 0.46], [X(0.2), 1.0, s * 0.45], 0.036, 6);
      m.rod(red ? "cockRed" : "couplerGrey", [X(0.24), 1.01, s * 0.45], [X(0.1), 1.01, s * 0.445], 0.05, 7);
      const p: Vec3[] = [[X(0.12), 0.99, s * 0.445], [X(0.08), 0.82, s * 0.44], [X(0.12), 0.64, s * 0.5], [X(0.25), 0.54, s * 0.62], [X(0.45), 0.55, s * 0.74], [X(0.7), 0.66, s * 0.8]];
      for (let i = 0; i + 1 < p.length; i++) m.rod("hose", p[i]!, p[i + 1]!, 0.026, 5);
    }
  });
  m.scope("plough", () => {
    bar("plough", 1.14, 1.19, 0.15, 0.51, -0.98, 0.98);
    for (const s of [1, -1]) {
      bar("under", 1.19, 1.6, 0.46, 0.52, ...side(s, 0.5, 0.62));
      bar("under", 1.3, 1.42, 0.5, 0.99, ...side(s, 0.5, 0.62));
    }
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawEmu900Nose(m: MeshBuilder, X: At, number: string): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    m.scope("skin", () => { for (const s of [1, -1]) put(m, X, e, SKIN, s); });
    facePaint(m, X, e, number);
    wipers(m, X, e);
    inside(m, X, e);
    coupler(m, X, e);
  });
}
