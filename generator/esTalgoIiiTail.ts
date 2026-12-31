// The Talgo III's tail (esTalgoIii.ts): a deep drum, 1.5 m from its tip to the ribbed body, under a full dome of
// smooth riveted sheets. On its centre line the red door with a flat-ringed porthole and the Talgo script, the
// coupler pocket and the heavy automatic coupler under it; either side a pair of small red lamps one over the
// other in an upright oval housing, and low down a white lamp and a red one; the buffers' wide plates bent back
// round the drum. The apron is cut away over the coupler. Read from the Granada tail car TG1-26, details from the
// Bilbao and Irun ones (assets/talgo-iii/SOURCES.md).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { NOSE_HOLE, type CabNose } from "./cabNose.ts";
import { block } from "./vehicleParts.ts";
import { roundedOutline } from "./usTransit.ts";
import { A, B, C, DOME_LINE, drumAt, HALF, halfAt, HIGH_LINE, JOIN, LOW_LINE, oval, profileAt, quad, rounded, S, talgoScript, Y } from "./esTalgoIiiShape.ts";

/** The door's leaf (half width, sill, head) and its porthole (height, outer and glass radius). */
const DOOR = { hw: 0.31, y0: 1.22, y1: 2.58 }, PORT = { y: 2.31, r: 0.225, g: 0.17 };
/** The apron's cut over the coupler: half width and top. */
const CUT = { hw: 0.76, y: 0.82 };
/** The coupler pocket under the door: half width, bottom, top, the notch in its top edge, its depth. */
const POCKET = { hw: 0.2, y0: 0.87, y1: 1.05, notch: 0.09, y2: 1.12, depth: 0.34 };
/** The dome's riveted straps: lateral places on both sides of the centre line. */
const STRAPS = [0.37, 1.08];

const ROWS = [B, 0.6, A, CUT.y, 1.0, Y, LOW_LINE[0], LOW_LINE[1], 1.8, HIGH_LINE[0], HIGH_LINE[1], DOME_LINE[0], S, ...HALF.slice(4).map((p) => p[0])];

/** Decal triangles cut into k strips up their height, so that they follow the drum. */
function strip(lat0: number, lat1: number, ys: readonly number[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < ys.length; i++) out.push([lat0, ys[i]!], [lat1, ys[i]!], [lat1, ys[i + 1]!], [lat0, ys[i]!], [lat1, ys[i + 1]!], [lat0, ys[i + 1]!]);
  return out;
}

function doorway(m: MeshBuilder, n: CabNose): void {
  const ym = (DOOR.y0 + DOOR.y1) / 2, h = (DOOR.y1 - DOOR.y0) / 2;
  m.scope("frame", () => n.plate("line", 0, ym, rounded(DOOR.hw + 0.03, h + 0.03, 0.12), 0.018, 0.03));
  m.scope("leaf", () => n.plate("red", 0, ym, rounded(DOOR.hw, h, 0.09), 0.034, 0.03));
  m.scope("porthole", () => {
    // a flat ring on the leaf, not a tube
    n.plate("frameSilver", 0, PORT.y, oval(PORT.r, PORT.r, 24), 0.046, 0.014);
    n.plate("cabGlass", 0, PORT.y, oval(PORT.g, PORT.g, 24), 0.05, 0.006);
    // its twelve bolts
    for (const [u, v] of oval((PORT.r + PORT.g) / 2, (PORT.r + PORT.g) / 2, 12)) n.plate("strap", u, PORT.y + v, oval(0.009, 0.009, 5), 0.052, 0.008, { lat: 0, y: PORT.y });
  });
  m.scope("handle", () => n.plate("frameSilver", 0.24, 2.17, roundedOutline(-0.05, 0.05, -0.012, 0.012, 0.01), 0.075, 0.045));
  // the handrails either side, their upper ends bright and bent over toward the door
  for (const s of [-1, 1]) m.scope(s < 0 ? "handrail left" : "handrail right", () => {
    const p = (lat: number, y: number): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * 0.05, f.p[1] + f.n[1] * 0.05, f.p[2] + f.n[2] * 0.05]; };
    m.rod("red", p(s * 0.385, 1.36), p(s * 0.385, 2.3), 0.016, 6);
    m.rod("frameSilver", p(s * 0.385, 2.3), p(s * 0.345, 2.53), 0.017, 6);
  });
}

function lamps(m: MeshBuilder, n: CabNose): void {
  for (const s of [-1, 1]) m.scope(s < 0 ? "marker lamps left" : "marker lamps right", () => {
    n.plate("housing", s * 0.73, 2.45, oval(0.08, 0.158, 14), 0.045, 0.07);
    for (const dy of [-0.068, 0.068]) {
      n.plate("frameSilver", s * 0.73, 2.45 + dy, oval(0.054, 0.054, 12), 0.054, 0.012, { lat: s * 0.73, y: 2.45 });
      n.plate("lampRed", s * 0.73, 2.45 + dy, oval(0.043, 0.043, 12), 0.06, 0.008, { lat: s * 0.73, y: 2.45 });
    }
  });
  for (const s of [-1, 1]) m.scope(s < 0 ? "white lamp" : "red lamp", () => {
    n.plate("housing", s * 0.53, 1.175, oval(0.125, 0.125, 16), 0.03, 0.05);
    n.plate("frameSilver", s * 0.53, 1.175, oval(0.113, 0.113, 16), 0.05, 0.03);
    n.plate(s < 0 ? "lampHead" : "lampRed", s * 0.53, 1.175, oval(0.09, 0.09, 16), 0.057, 0.01);
  });
}

/** The dome's height at (lat, d behind the tip): `drumAt` solved for y. */
function domeY(lat: number, d: number): number {
  let lo = S, hi = C;
  for (let i = 0; i < 40; i++) { const y = (lo + hi) / 2; if (halfAt(y) > Math.abs(lat) && drumAt(lat, y) < d) lo = y; else hi = y; }
  return lo;
}

/** A riveted strap over the dome from its foot back to the ribbed body, with the rivets in two rows on it. */
function domeStrap(m: MeshBuilder, x: (d: number) => number, lat: number): void {
  const w = 0.028, k = 16, foot = drumAt(lat, S), rail = (z: number, up: number): Vec3[] => {
    const out: Vec3[] = [];
    for (let i = 0; i <= k; i++) {
      const d = i ? foot + (JOIN - 0.01 - foot) * (i / k) ** 2 : drumAt(z, DOME_LINE[1]);
      const y = i ? domeY(z, d) : DOME_LINE[1];
      // proud of the dome along its slope at this place
      const e = 0.01, sx = (domeY(z, Math.min(JOIN, d + e)) - domeY(z, d)) / e, sz = (domeY(z + e, d + 1e-3) - domeY(z - e, d + 1e-3)) / (2 * e);
      const steep = i ? sx : 1e3, l = Math.hypot(steep, 1, i ? sz : 0);
      out.push([x(d - (up * steep) / l), y + (i ? up / l : 0), z - (i ? (up * sz) / l : 0)]);
    }
    return out;
  };
  const a = rail(lat - w, 0.009), b = rail(lat + w, 0.009);
  for (let i = 0; i < k; i++) m.facets("strap", quad(a[i]!, b[i]!, b[i + 1]!, a[i + 1]!), [k - i, i + 1, 0]);
  for (const z of [lat - 0.016, lat + 0.016]) {
    const p = rail(z, 0.013);
    for (let i = 1; i < k; i++) {
      const c = p[i]!, q = p[i + 1]!, l = Math.hypot(q[0] - c[0], q[1] - c[1]), u: Vec3 = [((q[0] - c[0]) / l) * 0.007, ((q[1] - c[1]) / l) * 0.007, 0];
      m.facets("rivet", quad([c[0] - u[0], c[1] - u[1], z], [c[0], c[1], z - 0.007], [c[0] + u[0], c[1] + u[1], z], [c[0], c[1], z + 0.007]), [k - i, i + 1, 0]);
    }
  }
}

/** Rows of rivets on the drum's upright sheets, as small lozenges at (lat, y). */
function rivets(n: CabNose, mat: string, at: readonly Pt[]): void {
  const r = 0.007, out: Pt[] = [];
  for (const [l, y] of at) out.push([l - r, y], [l, y - r], [l + r, y], [l - r, y], [l + r, y], [l, y + r]);
  n.decal(mat, out, 0.007);
}

/** The dark pocket under the door with the end of the emergency drawgear in it. */
function pocket(m: MeshBuilder, x: (d: number) => number): void {
  const t = 0.02, { hw, y0, y2, depth } = POCKET, x0 = x(depth), x1 = x(0.012);
  block(m, "recess", x0 - t, x0, y0 - t, y2 + t, -hw - t, hw + t);
  block(m, "recess", x0, x1, y0 - t, y0, -hw - t, hw + t);
  block(m, "recess", x0, x1, y2, y2 + t, -hw - t, hw + t);
  for (const s of [-1, 1]) block(m, "recess", x0, x1, y0, y2, s < 0 ? -hw - t : hw, s < 0 ? -hw : hw + t);
  const disc = oval(0.045, 0.085, 10).map(([a, b]): [number, number] => [a - 0.05, b + 0.965]);
  m.sweep("drawgear", "x", disc, x0, disc, x(0.1));
}

/** What the cut-away apron leaves open: the recess's ceiling, back and cheeks, and the bottom of the drum's two corners. */
function recess(m: MeshBuilder, x: (d: number) => number): void {
  const back = 0.95, k = 6;
  const lats = Array.from({ length: k + 1 }, (_, i) => (CUT.hw * i) / k);
  // the ceiling just behind the skin's lower edge
  const edge: Pt[] = lats.map((z): Pt => [drumAt(z, CUT.y) + 0.004, z]);
  const top: Vec3[] = [[x(back), CUT.y, -CUT.hw], ...edge.slice(1).reverse().map(([d, z]): Vec3 => [x(d), CUT.y, -z]), ...edge.map(([d, z]): Vec3 => [x(d), CUT.y, z]), [x(back), CUT.y, CUT.hw]];
  m.facets("recess", fan3(top), [0, -1, 0]);
  block(m, "recess", x(JOIN) + 0.004, x(back), B, CUT.y, -CUT.hw, CUT.hw);
  for (const s of [-1, 1]) m.scope(s < 0 ? "corner left" : "corner right", () => {
    const z = s * CUT.hw, lo = halfAt(B) - 1e-4;
    const cheek: Vec3[] = [];
    const ys = [B, 0.6, A, CUT.y];
    for (let i = 0; i + 1 < ys.length; i++) {
      const [ya, yb] = [ys[i]!, ys[i + 1]!];
      cheek.push([x(drumAt(CUT.hw, ya)), ya, z], [x(back), ya, z], [x(back), yb, z], [x(drumAt(CUT.hw, ya)), ya, z], [x(back), yb, z], [x(drumAt(CUT.hw, yb)), yb, z]);
    }
    m.facets("silver", cheek, [0, 0, -s]);
    const rim: Vec3[] = [[x(JOIN), B, z]];
    for (let i = 0; i <= 10; i++) { const q = CUT.hw + (lo - CUT.hw) * Math.sin((i / 10) * (Math.PI / 2)); rim.push([x(drumAt(q, B)), B, s * q]); }
    m.facets("under", fan3(rim), [0, -1, 0]);
  });
}
const fan3 = (o: readonly Vec3[]): Vec3[] => { const out: Vec3[] = []; for (let i = 1; i + 1 < o.length; i++) out.push(o[0]!, o[i]!, o[i + 1]!); return out; };

/** The buffers: a wide flat plate either side, its outer half bent back round the drum, on a stub out of the apron. */
function plates(m: MeshBuilder, x: (d: number) => number, front: number): void {
  for (const s of [-1, 1]) m.scope(s < 0 ? "buffer left" : "buffer right", () => {
    const z = (a: number) => s * a;
    m.slab("drawgear", [[x(-front), 0.78, z(0.75)], [x(-front), 0.78, z(1.2)], [x(-front), 1.07, z(1.2)], [x(-front), 1.07, z(0.75)]], [-0.05, 0, 0]);
    // the bent wing, lower at its lower edge
    const a: Pt = [-front, 1.2], b: Pt = [0.5, 1.5], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
    m.slab("drawgear", [[x(a[0]), 0.83, z(a[1])], [x(b[0]), 0.85, z(b[1])], [x(b[0]), 1.06, z(b[1])], [x(a[0]), 1.07, z(a[1])]], [-nx * 0.05, 0, -s * nz * 0.05]);
    m.scope("stub", () => {
      block(m, "drawgear", x(0.35), x(-front + 0.05), 0.84, 1.02, ...(s > 0 ? [0.84, 1.12] : [-1.12, -0.84]) as [number, number]);
      // the lifting eye on top, the bracket below
      block(m, "drawgear", x(0.06), x(-front + 0.06), 1.07, 1.115, ...(s > 0 ? [0.95, 1.03] : [-1.03, -0.95]) as [number, number]);
    });
  });
}

/** The heavy automatic coupler in the cut under the door: its shelf, the head with cone and cup, the connector box, the crank handle and hoses. */
function coupler(m: MeshBuilder, x: (d: number) => number): void {
  const f = -0.045;
  m.scope("shelf", () => m.slab("drawgear", [[x(f), 0.7, -0.5], [x(f), 0.68, 0.5], [x(f), 0.755, 0.5], [x(f), 0.785, -0.5]], [-0.42, 0, 0]));
  m.scope("head", () => {
    block(m, "drawgear", x(0.36), x(f + 0.03), 0.4, 0.68, -0.27, 0.2);
    block(m, "recess", x(0.3), x(f + 0.02), 0.45, 0.66, -0.45, -0.27);
    const cone = (r: number): [number, number][] => oval(r, r, 12).map(([a, b]): [number, number] => [a + 0.14, b + 0.54]);
    m.sweep("coupling", "x", cone(0.105), x(f + 0.03), cone(0.05), x(f - 0.05));
    const cup = (r: number): [number, number][] => oval(r, r, 12).map(([a, b]): [number, number] => [a - 0.11, b + 0.54]);
    m.sweep("coupling", "x", cup(0.115), x(f + 0.03), cup(0.115), x(f + 0.005));
    m.sweep("recess", "x", cup(0.085), x(f + 0.01), cup(0.085), x(f));
  });
  m.scope("connector", () => { block(m, "housing", x(0.2), x(f + 0.03), 0.42, 0.67, 0.27, 0.47); block(m, "drawgear", x(0.24), x(0.0), 0.5, 0.62, 0.2, 0.27); });
  m.scope("crank", () => { m.rod("drawgear", [x(0.02), 0.41, 0.03], [x(-0.03), 0.3, 0.06], 0.018, 6); m.rod("drawgear", [x(-0.03), 0.3, 0.06], [x(-0.05), 0.2, -0.02], 0.018, 6); });
  m.scope("draft gear", () => block(m, "drawgear", x(0.96), x(0.34), 0.46, 0.64, -0.14, 0.14));
  m.scope("hoses", () => { for (const [z, dz] of [[0.6, 0.02], [-0.6, -0.02], [0.67, 0.0]] as const) { m.rod("recess", [x(0.2), 0.82, z], [x(0.1), 0.55, z + dz], 0.02, 6); m.rod("recess", [x(0.1), 0.55, z + dz], [x(0.22), 0.38, z - dz * 6], 0.02, 6); } });
}

/** The tail's face; `reach` the coupling plane's distance ahead of the tip. */
export const tailFace = (reach: number): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.3, roofFrom: DOME_LINE[1], openBottom: true, wrap: true,
  profile: ROWS.map((y): Pt => [y, profileAt(y)]), rows: ROWS,
  // the drum's plan is `reshape`'s; the kit's corner only spreads the columns over it
  corner: [[B, 9], [C, 9]], cols: [1, 22, 1, 1], tolerance: 0.02,
  reshape: (lat, y) => drumAt(lat, y),
  bands: (l) => [...l.bands.filter(([, top]) => top <= HIGH_LINE[1]), [HIGH_LINE[1], DOME_LINE[0], "silver"], [DOME_LINE[0], DOME_LINE[1], "line"]],
  lod: { profile: [[B, 0], [S, 0], [3.03, 0.21], [3.23, 0.62], [C, JOIN]], corner: [[B, 0.9], [S, 0.9], [3.03, 0.8], [3.23, 0.6], [C, 0.02]], cornerDepth: [[B, 1.4], [S, 1.4], [3.03, 1.2], [3.23, 0.85], [C, 0.02]], rows: ROWS },
  // the door's red runs up through both dark lines and the silver between them
  masks: [{ lat: [-0.4, 0.4], y: [LOW_LINE[1], HIGH_LINE[1] + 0.02], r: 0.01, mat: "red" }], panes: [],
  layers: [
    { mat: NOSE_HOLE, name: "apron cut", where: { face: true, y: [0, CUT.y] }, inside: (q) => Math.abs(q.lat) <= CUT.hw && q.y <= CUT.y },
    { mat: NOSE_HOLE, name: "pocket", where: { face: true, y: [POCKET.y0, POCKET.y2] }, inside: (q) => Math.abs(q.lat) <= POCKET.hw && q.y >= POCKET.y0 && q.y <= (Math.abs(q.lat) <= POCKET.notch ? POCKET.y2 : POCKET.y1) },
  ],
  fittings: (m, n) => {
    const x = (d: number) => n.s.xTip - d;
    m.scope("door", () => doorway(m, n));
    m.scope("script", () => n.decal("white", talgoScript(0.56).map(([u, v]): Pt => [u - 0.28, v + 1.49]), 0.04));
    lamps(m, n);
    m.scope("straps", () => {
      for (const l of STRAPS) for (const e of [-1, 1]) domeStrap(m, x, e * l);
      // the sheets' riveted joints under it, hairlines in a darker shade
      for (const s of [-1, 1]) { n.decal("strap", strip(s * STRAPS[1]! - 0.006, s * STRAPS[1]! + 0.006, [HIGH_LINE[1], DOME_LINE[0]]), 0.005); n.decal("strap", strip(s * STRAPS[1]! - 0.006, s * STRAPS[1]! + 0.006, [CUT.y + 0.26, LOW_LINE[0]]), 0.005); n.decal("redSeam", strip(s * STRAPS[1]! - 0.006, s * STRAPS[1]! + 0.006, [LOW_LINE[1], 1.8, HIGH_LINE[0]]), 0.005); }
    });
    m.scope("rivets", () => {
      const col = (l: number, y0: number, y1: number): Pt[] => { const c = Math.round((y1 - y0) / 0.09), out: Pt[] = []; for (let i = 0; i <= c; i++) out.push([l, y0 + ((y1 - y0) * i) / c]); return out; };
      for (const e of [-1, 1]) for (const l of [0.45, 0.9, STRAPS[1]! - 0.025, STRAPS[1]! + 0.025, 1.36]) {
        rivets(n, "redSeam", col(e * l, 1.4, 2.17));
        if (l !== 0.45) { rivets(n, "strap", col(e * l, 2.36, 2.56)); rivets(n, "strap", l > 0.9 ? [[e * l, 1.14], [e * l, 1.22]] : [[e * l, 1.12], [e * l, 1.2]]); }
      }
    });
    m.scope("brackets", () => {
      for (const s of [-1, 1]) {
        n.plate("strap", s * 1.27, 2.54, [[-0.05, 0.05], [0, -0.07], [0.05, 0.05]], 0.05, 0.06);
        n.plate("red", s * 1.29, 1.86, [[-0.03, -0.1], [0.03, -0.1], [0.03, 0.1], [-0.03, 0.1]], 0.04, 0.05);
      }
    });
    m.scope("coupler pocket", () => pocket(m, x));
    m.scope("apron recess", () => recess(m, x));
    m.scope("buffers", () => plates(m, x, reach));
    m.scope("coupler", () => coupler(m, x));
  },
});
