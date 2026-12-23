// The two ends of the CSD M 296.1 / CD 853 / 854 (m296Shape.ts has the measurements). They differ: the
// engine end (-X) is closed, a middle windscreen between two wrapped round the corners; the other one (+X)
// has the gangway: two door leaves with tall rounded lights either side of the folded bellows, the bridge
// plate turned up below and the rubber roll over them. Both carry paired round lamps in housings that stand
// off the curved face, and the big headlight in a half-drum cowl on the roof's dome; the 854's rebuild put
// a wide box with a small lamp and the air conditioning on the engine end instead.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import { CabNose, inRoundRect, type NoseLayer, type NoseQuery, type Pt } from "./cabNose.ts";
import { emblem, emblemWidth } from "./cd163.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import {
  BEAM, CORNER_D, CORNER_R, CROWN, DOME_JOIN, FACE_JOIN, FOOT, GUTTER, HW, PANE_Y, ROOF_HALF, SKIRT, TIP, along, latOf, quad, type Livery296, type P3,
} from "./m296Shape.ts";

/** The face's columns round a corner; the front opens over the buffer beam to column 5, the skirt ends where the side begins. */
const ARC = 9;
const OPEN = 1 + 5 / ARC, BACK = 2;

const PANE_MID = (PANE_Y[0] + PANE_Y[1]) / 2, PANE_HALF = (PANE_Y[1] - PANE_Y[0]) / 2;
/** A side windscreen, g inside its rubber: from beside the middle round to the side. */
const sideScreen = (q: NoseQuery, g: number): boolean => Math.abs(q.u) < 2 && inRoundRect(along(q), q.y, 1.19, PANE_MID, 0.555 - g, PANE_HALF - g, 0.09 - g / 2);
const middleScreen = (q: NoseQuery, g: number): boolean => Math.abs(q.u) < 2 && inRoundRect(q.lat, q.y, 0, PANE_MID, 0.535 - g, PANE_HALF - g, 0.09 - g / 2);
/** A gangway leaf's light: narrow, nearly round above and below. */
const leafLight = (q: NoseQuery, g: number): boolean => Math.abs(q.u) < 2 && inRoundRect(Math.abs(q.lat), q.y, 0.368, 2.56, 0.128 - g, 0.4 - g, 0.12 - g / 2);

function layersOf(L: Livery296, e: number): NoseLayer[] {
  const y: [number, number] = [PANE_Y[0] - 0.05, PANE_Y[1] + 0.05];
  const out: NoseLayer[] = L.face.map(([y0, y1, mat]): NoseLayer => ({ mat, where: { y: [y0, y1] }, inside: (q) => q.y >= y0 && q.y <= y1 }));
  const st = L.stripe;
  if (st && st.e === e) out.push({ mat: st.mat, name: "stripe", where: { y: [st.y0, st.y1] }, inside: (q) => q.y >= st.y0 && q.y <= st.y1 });
  for (const [i, k] of [-1, 1].entries()) {
    out.push({ mat: "rubber", name: `windscreen ${i + 1} rubber`, where: { y }, inside: (q) => q.u * k > 0 && sideScreen(q, 0) });
    out.push({ mat: "glass", name: `windscreen ${i + 1} glass`, where: { y }, inside: (q) => q.u * k > 0 && sideScreen(q, 0.026) });
  }
  if (e < 0) {
    out.push({ mat: "rubber", name: "middle windscreen rubber", where: { y }, inside: (q) => middleScreen(q, 0) });
    out.push({ mat: "glass", name: "middle windscreen glass", where: { y }, inside: (q) => middleScreen(q, 0.026) });
  } else
    for (const [i, k] of [-1, 1].entries()) {
      out.push({ mat: "rubber", name: `door light ${i + 1} rubber`, where: { y }, inside: (q) => q.u * k > 0 && leafLight(q, 0) });
      out.push({ mat: "glass", name: `door light ${i + 1} glass`, where: { y }, inside: (q) => q.u * k > 0 && leafLight(q, 0.02) });
    }
  return out;
}

/** The dome's middle line [y, d behind the face], its corner's radius and depth. */
const DOME: Pt[] = [[GUTTER, 0.02], [3.1, 0.025], [3.2, 0.06], [3.35, 0.115], [3.56, 0.265], [3.72, 0.45], [3.86, 0.72], [3.98, 1.09], [4.07, 1.4], [CROWN, 1.71]];
const DOME_R: Pt[] = [[GUTTER, 1.02], [3.35, 0.98], [3.56, 0.9], [3.86, 0.62], [4.07, 0.25], [CROWN, 0.015]];
const DOME_D: Pt[] = [[GUTTER, 0.97], [3.35, 1.02], [3.56, 1.02], [3.86, 0.8], [4.07, 0.3], [CROWN, 0.01]];

const X = (e: number, d: number): number => e * (TIP - d);
/** A solid along x from d0 to d1 behind the face, its outline in (z, y). */
function bar(m: MeshBuilder, mat: string, e: number, d0: number, d1: number, r0: Ring, r1: Ring = r0, caps = true): void {
  const [a, b] = [X(e, d0), X(e, d1)];
  if (a < b) m.sweep(mat, "x", r0, a, r1, b, caps);
  else m.sweep(mat, "x", r1, b, r0, a, caps);
}
const circle = (n: number, r: number, z: number, y: number): Ring => ngon(n, r, Math.PI / n, z, y);
/** A flat round face at d. */
function disc(m: MeshBuilder, mat: string, e: number, y: number, z: number, d: number, r: number, n = 14): void {
  const ring = circle(n, r, z, y);
  const pts: P3[] = [];
  for (let i = 1; i + 1 < ring.length; i++) for (const p of [ring[0]!, ring[i]!, ring[i + 1]!]) pts.push([X(e, d), p[1], p[0]]);
  m.facets(mat, pts, [e, 0, 0]);
}
/** A lens or rim: a wall from d0 to d1 and its front disc. */
function drum(m: MeshBuilder, mat: string, e: number, y: number, z: number, d0: number, r0: number, d1: number, r1: number, n = 16): void {
  bar(m, mat, e, d0, d1, circle(n, r0, z, y), circle(n, r1, z, y), false);
  disc(m, mat, e, y, z, d1, r1, n);
}
const rect = (z0: number, z1: number, y0: number, y1: number): Ring => [[z0, y0], [z1, y0], [z1, y1], [z0, y1]];

/** A strip of paint on the skin between two points given along it. */
function line(n: CabNose, mat: string, a: Pt, b: Pt, w: number, proud = 0.004): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const k = Math.max(1, Math.ceil(Math.abs(b[0] - a[0]) / 0.2));
  const [nx, ny] = [(-(b[1] - a[1]) / len) * (w / 2), ((b[0] - a[0]) / len) * (w / 2)];
  const at = (t: number, s: number): Pt => [latOf(a[0] + (b[0] - a[0]) * t + s * nx), a[1] + (b[1] - a[1]) * t + s * ny];
  const tris: Pt[] = [];
  for (let i = 0; i < k; i++) {
    const [t, u] = [i / k, (i + 1) / k];
    tris.push(at(t, -1), at(u, -1), at(u, 1), at(t, -1), at(u, 1), at(t, 1));
  }
  n.decal(mat, tris, proud);
}

/** A point `out` off the skin, `s` along it. */
function off(n: CabNose, s: number, y: number, out: number): P3 {
  const f = n.frameAt(latOf(s), y);
  return [f.p[0] + f.n[0] * out, y, f.p[2] + f.n[2] * out];
}

/** The paired lamps, the housing's front square to the track. */
function lamps(m: MeshBuilder, L: Livery296, e: number): void {
  // the 854's housings are wider and their lamps further out than the older cars'
  const [z0, z1, a, b] = L.rebuilt ? [0.665, 1.36, 0.862, 1.13] : [0.625, 1.27, 0.76, 1.025];
  const front = -0.065;
  for (const [i, s] of [1, -1].entries())
    m.scope(`lamps ${i + 1}`, () => {
      const [p, q] = side(s, z0, z1);
      m.scope("housing", () => {
        const st = L.stripe;
        const parts: Array<[number, number, string]> = L.housing !== "band" ? [[1.425, 1.725, L.housing]] : st && st.e === e ? [[1.425, st.y0, "red"], [st.y0, 1.725, st.mat]] : [[1.425, 1.725, "red"]];
        for (const [y0, y1, mat] of parts) bar(m, mat, e, 0.62, front, rect(p, q, y0, y1));
        // the small ear at the outer end
        const [u, v] = side(s, z1 - 0.01, z1 + 0.05);
        bar(m, parts[parts.length - 1]![2], e, 0.62, 0.12, rect(u, v, 1.64, 1.715));
      });
      for (const [j, z] of [a, b].entries())
        m.scope(`lamp ${j + 1}`, () => {
          m.scope("bezel", () => drum(m, L.bezel, e, 1.578, s * z, front + 0.01, 0.132, front - 0.05, 0.126, 14));
          m.scope("lens", () => disc(m, "lampWarm", e, 1.578, s * z, front - 0.054, 0.096));
          if (j === 1) m.scope("tail", () => disc(m, "lampTail", e, 1.578, s * z, front - 0.059, 0.045, 10));
        });
    });
}

/** The big round headlight in its half-drum cowl, slots either side of it. */
function cowl(m: MeshBuilder, L: Livery296, e: number): void {
  const arch = (w: number, h: number, y0: number): Ring => Array.from({ length: 15 }, (_, i): [number, number] => { const t = (Math.PI * i) / 14; return [w * Math.cos(t), y0 + h * Math.sin(t)]; });
  const [outer, inner] = [arch(0.575, 0.545, 3.375), arch(0.535, 0.505, 3.385)];
  m.scope("cowl", () => {
    for (let i = 0; i < outer.length; i++) {
      const [a, b] = [outer[i]!, outer[(i + 1) % outer.length]!];
      const [c, d] = [inner[i]!, inner[(i + 1) % inner.length]!];
      const n: P3 = i === outer.length - 1 ? [0, -1, 0] : [0, (a[1] + b[1]) / 2 - 3.375, (a[0] + b[0]) / 2];
      const P = (p: readonly [number, number], q: number): P3 => [X(e, q), p[1], p[0]];
      quad(m, L.roof, P(a, 1.12), P(b, 1.12), P(b, -0.075), P(a, -0.075), n);
      quad(m, L.roof, P(a, -0.075), P(b, -0.075), P(d, -0.075), P(c, -0.075), [e, 0, 0]);
      quad(m, L.roof, P(c, -0.075), P(d, -0.075), P(d, 0), P(c, 0), [0, -n[1], -n[2]]);
    }
  });
  m.scope("face", () => {
    const tris: P3[] = [];
    for (let i = 1; i + 1 < inner.length; i++) for (const p of [inner[0]!, inner[i]!, inner[i + 1]!]) tris.push([X(e, 0), p[1], p[0]]);
    m.facets(L.cowlFace, tris, [e, 0, 0]);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
      const [z0, z1] = side(s, 0.27, 0.45 - k * 0.022);
      const y = 3.45 + k * 0.048;
      quad(m, "black", [X(e, -0.004), y, z0], [X(e, -0.004), y, z1], [X(e, -0.004), y + 0.024, z1], [X(e, -0.004), y + 0.024, z0], [e, 0, 0]);
    }
  });
  m.scope("rim", () => drum(m, "chrome", e, 3.625, 0, 0.01, 0.245, -0.03, 0.24, 20));
  m.scope("lens", () => drum(m, "lampWarm", e, 3.625, 0, -0.025, 0.222, -0.05, 0.14, 20));
}

/** The 854's headlight: a wide box out of the dome, two dark fields and a small lamp between them. */
function lampBox(m: MeshBuilder, L: Livery296, e: number): void {
  const ring = (w: number, y0: number, y1: number, r: number): Ring => [[-w + r, y0], [w - r, y0], [w, y0 + r], [w, y1 - r], [w - r, y1], [-w + r, y1], [-w, y1 - r], [-w, y0 + r]];
  const [f, g] = [ring(0.52, 3.355, 3.735, 0.045), ring(0.485, 3.39, 3.7, 0.03)];
  const front = -0.1;
  m.scope("box", () => {
    bar(m, L.roof, e, 0.85, front, ring(0.47, 3.4, 3.72, 0.045), f, false);
    for (let i = 0; i < f.length; i++) {
      const j = (i + 1) % f.length;
      const P = (p: readonly [number, number], d: number): P3 => [X(e, d), p[1], p[0]];
      quad(m, L.roof, P(f[i]!, front), P(f[j]!, front), P(g[j]!, front), P(g[i]!, front), [e, 0, 0]);
      const mid: P3 = [0, 3.545 - (g[i]![1] + g[j]![1]) / 2, -(g[i]![0] + g[j]![0]) / 2];
      quad(m, "black", P(g[i]!, front), P(g[j]!, front), P(g[j]!, 0.02), P(g[i]!, 0.02), mid);
    }
  });
  m.scope("fields", () => block(m, "black", Math.min(X(e, 0.03), X(e, 0.015)), Math.max(X(e, 0.03), X(e, 0.015)), 3.385, 3.705, -0.49, 0.49));
  m.scope("middle", () => bar(m, L.roof, e, 0.025, front + 0.012, rect(-0.175, 0.175, 3.392, 3.698)));
  m.scope("rim", () => drum(m, "bufferBlack", e, 3.55, 0, front + 0.02, 0.118, front - 0.03, 0.112));
  m.scope("lens", () => drum(m, "lampWarm", e, 3.55, 0, front - 0.02, 0.09, front - 0.038, 0.075));
}

/** The 854's air conditioning behind the lamp box: a base on the dome, the cap with its slotted front. */
function airConditioning(m: MeshBuilder, e: number): void {
  const plan = (d0: number, d1: number, w: number): Array<[number, number]> => [[X(e, d0), -w], [X(e, d0), w], [X(e, d1), w], [X(e, d1), -w]];
  m.scope("base", () => m.loft("unitGrey", plan(0.92, 1.76, 0.57), 3.72, plan(0.92, 1.76, 0.57), 3.985));
  const [b, t] = [plan(0.88, 1.8, 0.61), plan(1.03, 1.72, 0.54)];
  m.scope("cap", () => { m.facets("unitGrey", [b[0]!, b[1]!, b[2]!, b[0]!, b[2]!, b[3]!].map(([x, z]): P3 => [x, 3.98, z]), [0, -1, 0]); m.loft("unitGrey", b, 3.98, b, 4.02, false); m.loft("unitGrey", b, 4.02, t, 4.18); });
  m.scope("slots", () => {
    // on the cap's sloped front
    const P = (k: number, z: number): P3 => [X(e, 0.88 + 0.15 * k - 0.003), 4.02 + 0.16 * k + 0.004, z];
    for (let i = 0; i < 14; i++) {
      const z = -0.468 + (i * 0.936) / 13;
      quad(m, "black", P(0.22, z - 0.024), P(0.22, z + 0.024), P(0.9, z + 0.024), P(0.9, z - 0.024), [e, 0.9, 0]);
    }
  });
}

/** The gangway: the leaves' joints, the folded bellows, the bridge plate turned up, the rubber roll over them. */
function gangway(m: MeshBuilder, n: CabNose, L: Livery296, e: number): void {
  m.scope("gangway door", () => {
    for (const s of [-1, 1]) {
      line(n, "seam", [s * 0.592, BEAM + 0.01], [s * 0.592, GUTTER - 0.01], 0.012);
      for (const y of [2.27, 2.9]) block(m, "rail", Math.min(X(e, -0.022), X(e, 0.01)), Math.max(X(e, -0.022), X(e, 0.01)), y - 0.05, y + 0.05, ...side(s, 0.58, 0.604));
      m.rod(L.sideInk === "navy" ? "navy" : "red", [X(e, -0.03), 1.75, s * 0.44], [X(e, -0.045), 1.62, s * 0.27], 0.018, 4);
    }
    m.scope("bellows", () => {
      for (const z of [-0.09, 0.09]) {
        const fold: Pt[] = [[0.002, z - 0.09], [-0.05, z - 0.06], [-0.05, z + 0.06], [0.002, z + 0.09]];
        for (let i = 0; i < 3; i++) {
          const [a, b] = [fold[i]!, fold[i + 1]!];
          quad(m, "bellows", [X(e, a[0]), 1.6, a[1]], [X(e, b[0]), 1.6, b[1]], [X(e, b[0]), 3.12, b[1]], [X(e, a[0]), 3.12, a[1]], [e, 0, i === 0 ? -0.6 : i === 2 ? 0.6 : 0]);
        }
      }
    });
  });
  m.scope("bridge plate", () => {
    const [w, y0, y1] = [0.49, 1.185, 1.655];
    const mat = L.base;
    const plate = (g: number): Ring => [[-w + g, y0 + g], [w - g, y0 + g], [w - g, y1 - 0.09], [w - 0.09, y1 - g], [-w + 0.09, y1 - g], [-w + g, y1 - 0.09]];
    bar(m, "seam", e, 0.01, -0.07, plate(0));
    bar(m, mat, e, 0, -0.082, plate(0.012));
    // the light strip under the lamps runs across the plate
    const st = L.stripe;
    if (st && st.e === e) quad(m, st.mat, [X(e, -0.086), y0 + 0.02, -w + 0.02], [X(e, -0.086), y0 + 0.02, w - 0.02], [X(e, -0.086), st.y1, w - 0.02], [X(e, -0.086), st.y1, -w + 0.02], [e, 0, 0]);
    for (const s of [-1, 1]) block(m, "steelDark", Math.min(X(e, 0), X(e, -0.11)), Math.max(X(e, 0), X(e, -0.11)), 1.17, 1.2, ...side(s, 0.3, 0.42));
  });
  m.scope("rain roll", () => {
    // the roll's section: a sheet from the dome out to the roll, open at its ends
    const [cx, cy, r] = [0.235, 3.225, 0.125];
    const roll = ngon(12, r, Math.PI / 12, X(e, -cx), cy);
    m.sweep("rollGrey", "z", roll, -0.95, roll, 0.95);
    for (const s of [-1, 1]) { const bore = ngon(10, 0.085, 0, X(e, -cx), cy); const [a, b] = side(s, 0.945, 0.953); m.sweep("black", "z", bore, a, bore, b); }
    m.sweep(L.roof, "z", [[X(e, 0.3), 3.355], [X(e, -cx), 3.335], [X(e, -cx), 3.352], [X(e, 0.3), 3.41]], -0.93, [[X(e, 0.3), 3.355], [X(e, -cx), 3.335], [X(e, -cx), 3.352], [X(e, 0.3), 3.41]], 0.93);
    m.sweep("rollGrey", "z", [[X(e, 0.3), 3.1], [X(e, -cx), 3.1], [X(e, -cx), 3.115], [X(e, 0.3), 3.16]], -0.895, [[X(e, 0.3), 3.1], [X(e, -cx), 3.1], [X(e, -cx), 3.115], [X(e, 0.3), 3.16]], 0.895);
    for (const s of [-1, 1]) { const [a, b] = side(s, 0.88, 0.9); const cheek: Ring = [[X(e, 0.3), 3.15], [X(e, -cx), 3.11], [X(e, -cx), 3.34], [X(e, 0.3), 3.36]]; m.sweep(L.roof, "z", cheek, a, cheek, b); }
  });
}

/** The rounded apron under the buffer beam: [y, half width, d of its front, corner radius, corner depth]. */
const APRON: ReadonlyArray<readonly number[]> = [[0.335, 1.03, 0.3, 0.45, 0.2], [0.475, 1.25, 0.265, 0.7, 0.38], [0.67, 1.385, 0.23, 0.9, 0.52], [0.838, 1.425, 0.2, 1.0, 0.61], [1.16, 1.405, 0.2, 1.0, 0.61]];

function apron(m: MeshBuilder, L: Livery296, e: number): void {
  const col = (k: number): Pt[] => APRON.map((r): Pt => [r[0]!, r[k]!]);
  const n = new CabNose(m, {
    e, xTip: TIP, dJoin: 0.81, joinBack: APRON.map((r): Pt => [r[0]!, r[2]! + r[4]!]), dSide: 0, profile: col(2), half: col(1), corner: col(3), cornerDepth: col(4),
    rows: APRON.map((r) => r[0]!), base: L.apron, layers: [], cols: [1, 6, 1, 1], capTop: "underframe", capBottom: "underframe",
  });
  m.scope("skin", () => n.draw());
  m.scope("back", () => {
    for (let j = 0; j + 1 < APRON.length; j++) {
      const [y0, y1] = [APRON[j]![0]!, APRON[j + 1]![0]!];
      quad(m, "underframe", n.at(-4, y0).p, n.at(4, y0).p, n.at(4, y1).p, n.at(-4, y1).p, [-e, 0, 0]);
    }
  });
  // the footholds cut in at the corners
  m.scope("footholds", () => { for (const s of [-1, 1]) n.plate("black", s * 1.08, 0.61, [[-0.09, -0.035], [0.09, -0.035], [0.09, 0.035], [-0.09, 0.035]], 0.012, 0.03); });
  m.scope("rail guards", () => {
    // one bent plate: a lobe over each rail, cut up between them
    const front = 0.29, bent = 0.42;
    const P = (d: number, y: number, z: number): P3 => [X(e, d), y, z];
    m.slab(L.guard, [P(front, 0.19, -0.33), P(front, 0.19, 0.33), P(front, 0.36, 0.33), P(front, 0.36, -0.33)], [-e * 0.025, 0, 0]);
    for (const s of [-1, 1]) {
      m.slab(L.guard, [P(front, 0.19, s * 0.33), P(front, 0.105, s * 0.4), P(front - 0.02, 0.36, s * 0.4), P(front, 0.36, s * 0.33)], [-e * 0.025, 0, 0]);
      m.slab(L.guard, [P(front, 0.105, s * 0.4), P(bent, 0.1, s * 1.0), P(bent, 0.355, s * 1.06), P(front - 0.02, 0.36, s * 0.4)], [-e * 0.025, 0, 0]);
    }
  });
}

/** Buffers, coupling, hoses and the steps' loops. */
function endGear(m: MeshBuilder, e: number): void {
  m.scope("buffers", () => {
    for (const [i, s] of [1, -1].entries())
      m.scope(`buffer ${i + 1}`, () => {
        const box = (z0: number, z1: number, y0: number, y1: number): Ring => rect(...side(s, z0, z1), y0, y1);
        m.scope("stock", () => {
          bar(m, "black", e, 0.21, 0.19, box(0.64, 1.15, 0.85, 1.155));
          bar(m, "bufferBlack", e, 0.2, -0.12, box(0.74, 1.04, 0.875, 1.13));
          bar(m, "steelDark", e, -0.12, -0.34, box(0.79, 0.99, 0.9, 1.1));
          // the footplate over it
          bar(m, "steelDark", e, 0.1, -0.2, box(0.66, 1.16, 1.135, 1.16));
        });
        // the wide head, its corners cut
        const head = (g: number): Ring => ([[0.6 + g, 0.835 + g], [1.17 - g, 0.835 + g], [1.215 - g, 0.88 + g], [1.215 - g, 1.13 - g], [1.18 - g, 1.17 - g], [0.68 + g, 1.17 - g], [0.575 + g, 1.03], [0.575 + g, 0.86 + g]] as Pt[]).map(([z, y]): [number, number] => [s * z, y]);
        m.scope("head", () => { bar(m, "bufferBlack", e, -0.33, -0.365, head(0)); bar(m, "bufferBlack", e, -0.36, -0.375, head(0.004), head(0.05)); });
      });
  });
  const P = (d: number, y: number, z: number): P3 => [X(e, d), y, z];
  m.scope("coupling", () => {
    bar(m, "black", e, 0.21, 0.185, rect(-0.14, 0.14, 0.8, 1.13));
    bar(m, "steelDark", e, 0.2, -0.24, rect(-0.04, 0.04, 0.93, 1.07));
    bar(m, "steelDark", e, -0.15, -0.24, rect(-0.04, 0.04, 1.05, 1.15));
    for (const z of [-0.065, 0.065]) m.rod("steelDark", P(-0.16, 1.02, z), P(-0.1, 0.74, z), 0.022, 4);
    m.rod("steelDark", P(-0.1, 0.72, -0.11), P(-0.1, 0.72, 0.11), 0.034, 6);
    m.rod("steelDark", P(-0.1, 0.72, 0), P(-0.02, 0.5, 0), 0.03, 6);
    for (const z of [-0.06, 0.06]) m.rod("steelDark", P(-0.06, 0.6, z), P(0.02, 0.4, z * 0.8), 0.02, 4);
    m.rod("steelDark", P(0.02, 0.4, -0.07), P(0.02, 0.4, 0.07), 0.024, 4);
    bar(m, "bufferBlack", e, 0.31, 0.2, rect(-0.15, 0.15, 0.27, 0.6));
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) for (const [z, mat, dz] of [[0.36, "cockRed", 0.02], [0.52, "cockYellow", 0.06]] as Array<[number, string, number]>) {
      m.rod(mat, P(0.21, 0.79, s * z), P(-0.04, 0.79, s * z), 0.032, 4);
      m.rod(mat, P(-0.01, 0.8, s * z), P(-0.05, 0.94, s * (z + 0.01)), 0.014, 4);
      const run = [P(-0.03, 0.79, s * z), P(-0.13, 0.66, s * (z + dz)), P(-0.13, 0.42, s * (z + dz)), P(0.05, 0.22, s * (z - 0.02))];
      for (let i = 0; i + 1 < run.length; i++) m.rod("hose", run[i]!, run[i + 1]!, 0.029, 4, i === 2);
    }
  });
  m.scope("shunter's rails", () => {
    for (const s of [-1, 1]) {
      m.rod("rail", P(0.2, 0.83, s * 1.22), P(-0.05, 0.62, s * 1.2), 0.013, 4);
      m.rod("rail", P(-0.05, 0.62, s * 1.2), P(-0.05, 0.62, s * 0.64), 0.013, 4);
      m.rod("rail", P(-0.05, 0.62, s * 0.64), P(0.21, 0.7, s * 0.62), 0.013, 4);
    }
  });
}

/** One end: -1 the engine end, +1 the gangway end; `text` its number. */
export function m296End(m: MeshBuilder, L: Livery296, e: number, text: string): void {
  const n = new CabNose(m, {
    e, xTip: TIP, dJoin: FACE_JOIN, dSide: FACE_JOIN, profile: [[SKIRT, 0], [GUTTER, 0]], half: [[SKIRT, HW], [GUTTER, HW]],
    corner: [[SKIRT, CORNER_R], [GUTTER, CORNER_R]], cornerDepth: [[SKIRT, CORNER_D], [GUTTER, CORNER_D]],
    rows: [BEAM, GUTTER], base: L.base, layers: layersOf(L, e), cols: [2, ARC, 1, 1], tolerance: 0.01, noBottomCap: true, capTop: L.roof,
  });
  m.scope("skin", () => {
    n.draw();
    // the corners under the front's edge: down to the skirt beside the buffer beam, to the side's foot behind
    m.scope("skirt", () => {
      const us = [...Array.from({ length: ARC - 4 }, (_, i) => 1 + (5 + i) / ARC), 4];
      for (const s of [-1, 1]) for (let i = 0; i + 1 < us.length; i++) {
        const [u, v] = [s * us[i]!, s * us[i + 1]!];
        const y = us[i]! < BACK - 1e-6 ? SKIRT : FOOT;
        const [a, b] = [n.at(u, y).p, n.at(v, y).p];
        quad(m, L.base, a, b, [b[0], BEAM, b[2]], [a[0], BEAM, a[2]], n.normal((u + v) / 2, 2));
      }
    });
  });
  // the front's underside over the buffer beam, the cheeks of the opening and the floor behind the skirts
  m.scope("beam opening", () => {
    const under = (y: number, us: number[], d: number): void => {
      const ring = us.map((u) => n.at(u, y).p);
      const last = ring[ring.length - 1]![2];
      ring.push([X(e, d), y, last], [X(e, d), y, ring[0]![2]]);
      const tris: P3[] = [];
      for (let i = 1; i + 1 < ring.length; i++) tris.push(ring[0]!, ring[i]!, ring[i + 1]!);
      m.facets("underframe", tris, [0, -1, 0]);
    };
    const arc = (to: number): number[] => { const h = [0.5, 1]; for (let i = 1; i <= to; i++) h.push(1 + i / ARC); return [...h.map((u) => -u).reverse(), 0, ...h]; };
    under(BEAM, arc(5), 0.6);
    under(FOOT, arc(9), FACE_JOIN);
    for (const s of [-1, 1]) {
      const a = n.at(s * OPEN, SKIRT).p;
      quad(m, L.apron, [a[0], SKIRT, a[2]], [a[0], BEAM, a[2]], [X(e, 0.58), BEAM, a[2]], [X(e, 0.58), SKIRT, a[2]], [0, 0, -a[2]]);
    }
  });
  m.scope("apron", () => apron(m, L, e));

  m.scope("roof dome", () => {
    const band = L.domeBand;
    const layers: NoseLayer[] = band ? [{ mat: band, name: "light band", where: { y: [GUTTER, 3.27] }, inside: (q) => q.y <= 3.2 + 0.06 * Math.max(0, 1 - q.d / DOME_JOIN) }] : [];
    new CabNose(m, {
      e, xTip: TIP, dJoin: DOME_JOIN, dSide: 1.0, profile: DOME, half: ROOF_HALF, corner: DOME_R, cornerDepth: DOME_D,
      rows: ROOF_HALF.map(([y]) => y), base: L.roof, layers, cols: [2, 8, 1, 1], capBottom: "underframe",
    }).draw();
  });

  if (e > 0) gangway(m, n, L, e);
  m.scope("top lamp", () => (L.rebuilt && e < 0 ? lampBox(m, L, e) : cowl(m, L, e)));
  if (L.rebuilt && e < 0) m.scope("air conditioning", () => airConditioning(m, e));
  m.scope("lamps", () => lamps(m, L, e));

  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      const pts = [0.72, 0.93, 1.14, 1.38].map((t) => off(n, s * t, 2.075, 0.045));
      for (let i = 0; i + 1 < pts.length; i++) m.rod("rail", pts[i]!, pts[i + 1]!, 0.016, 4, false);
      for (const t of [0.72, 1.38]) m.rod("rail", off(n, s * t, 2.075, -0.005), off(n, s * t, 2.075, 0.05), 0.022, 4);
    }
  });
  m.scope("wipers", () => {
    const wiper = (s0: number, s1: number): void => {
      m.rod("black", off(n, s0, 3.025, -0.005), off(n, s0, 3.025, 0.055), 0.024, 6);
      m.rod("black", off(n, s0, 3.025, 0.045), off(n, s1, 2.63, 0.035), 0.011, 4);
      m.rod("black", off(n, s1 + 0.01, 2.8, 0.02), off(n, s1 - 0.01, 2.36, 0.02), 0.011, 4);
    };
    for (const s of [-1, 1]) wiper(s * 0.98, s * 0.72);
    if (e < 0) wiper(-0.12, 0.3);
  });
  m.scope("front number", () => {
    const N = L.number;
    // the CSD number: the class large, the car's own number small
    const [cls, no] = text.startsWith("M ") ? [text.slice(0, 5).replace(" ", ""), text.slice(6)] : [text, ""];
    const put = (t: string, at: number, h: number): void => {
      if (t) n.decal(N.mat, strokeText(t, at, N.y, h, h * 0.56, h * 0.17, false, h * 0.17).map(([s, y]): Pt => [latOf(s), y]), 0.005);
    };
    const at = no && e < 0 ? -0.33 : N.at;
    put(cls, at, N.h);
    put(no, at + 0.43, N.h * 0.66);
  });
  const E = L.emblem;
  if (E && E.ends.includes(e)) m.scope("front emblem", () => n.decal(E.mat, emblem(-emblemWidth(E.h) / 2, E.y, E.h, false), 0.005));
  if (e < 0 && L.rebuilt) m.scope("socket cover", () => {
    // the cover of the control cable's socket, a hairline frame
    for (const [a, b] of [[[-0.065, 1.62], [0.065, 1.62]], [[-0.065, 1.82], [0.065, 1.82]], [[-0.065, 1.626], [-0.065, 1.814]], [[0.065, 1.626], [0.065, 1.814]]] as Array<[Pt, Pt]>) line(n, "seam", a, b, 0.006, 0.006);
  });
  m.scope("end gear", () => endGear(m, e));
}
