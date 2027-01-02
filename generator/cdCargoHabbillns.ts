// The CD Habbillns(s): the bogie covered wagon with two aluminium sliding walls a side that
// OOS Ostrava and Tatravagonka Poprad built for CD in 2002 (type 9-135.0, 31 54 2780 0xx) and
// 2006 (9-135.1), on Bombardier DWA Niesky drawings; CD Cargo has run it since 2007.
//
// Measured on the type drawing (parostroj.net, 31 px/m over the 23.264 m between the buffer
// heads) and on the photographs in assets/cd-cargo-habbillns/. Lengths: both photographs' cameras solved
// together with the drawing: bogie centres 17.70 m, each wall out to 10.97 m from the middle
// with its eight posts at 1.48 + k * 1.165 m, the fishbelly deep over +-5.05 m and run out at +-6.73 m.
// Heights: the walls' foot 1.19 m, the panels 1.41 to 3.11 m, the rail 3.11 to 3.42 m with
// the bend at 3.22 m, three flat roof slopes up to 4.09 m, the fixed roof beam 4.13 to 4.27 m.
//
// Model x runs along the wagon from its centre (+x forward), y up from the rail, +z right. The wagon is
// turned symmetric about its centre, so both sides are laid out in u = s * x, left to right as
// seen from outside: the brown boards stand at the left end of either side.
// See docs/models/cd-cargo-habbillns.md.

import type { MaterialSpec, MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { resolveParams } from "./design.ts";
import { WAGON_CATALOG } from "./wagons.ts";
import { WAGON_PALETTE, Wagon } from "./wagonParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import type { Pt } from "./freightWagonParts.ts";
import { drawGearLod, freightWagonLod, platesPart, roofBoxPart, wagonBogies, wagonBox } from "./lodSteam.ts";
import type { LodPart } from "./lodKit.ts";
import { HABBILLNS_GEAR_PALETTE, bent, habbillnsBogie, habbillnsBuffers, habbillnsDrawGear } from "./cdCargoHabbillnsGear.ts";

export const HABBILLNS_PARAMS: readonly ParamSpec[] = [
  {
    name: "livery", title: "Livery", default: "cdCargo",
    values: [{ value: "cdCargo", title: "CD Cargo" }, { value: "cd", title: "CD (2002)" }],
  },
];

/** The running number: 31 54 2780 112-3, legible on Commons photograph photo-cd-hbbillnss.jpg (Szolnok, 2007). */
export const HABBILLNS_NUMBER = { type: "2780", serial: "112-3", full: "31 54 2780 112-3" } as const;
/** The CD (2002) livery's wagon, the first of the 9-135.0: photo-w2780000-3154-stat-ctrebova2006-11.jpg. */
export const HABBILLNS_NUMBER_2002 = { type: "278 0", serial: "000-0", full: "31 54 2780 000-0" } as const;

// --- dimensions (m) ----------------------------------------------------------------

/** Buffer heads, the headstock's face and its back. */
const HEAD = 11.632;
const BEAM = 11.06;
const BEAM_IN = 10.76;
/** Bogie centres (17.70 m apart, also painted on the fishbelly) and wheelbase. */
export const HABBILLNS_BOGIE = 8.85;
const WB = 1.8;
/** The wall panels' face, the walls' foot, the panels' foot and head, the bend below the roof. */
const PANEL = 1.47;
const FOOT = 1.19;
const PANEL_Y0 = 1.412;
const PANEL_Y1 = 3.11;
const SPRING = 3.22;
/** The panels' face up to the roof beam on the +z side: the wall, then three flat slopes. */
const PROFILE: readonly Pt[] = [[PANEL, FOOT], [PANEL, SPRING], [1.245, 3.62], [0.925, 3.905], [0.53, 4.085]];
/** How far the rails and the end posts, the posts, and the roof's ribs stand off the panels. */
const RAIL_OUT = 0.047;
const POST_OUT = 0.042;
const RIB_OUT = 0.034;
/** One wall: its ends, the inner edges of its end posts, and its posts' centres (from the middle outward). */
const WALL_IN = 0.1;
const WALL_OUT = 10.97;
const PORTAL = 0.12;
const END_IN = 0.3;
const END_OUT = 10.8;
export const HABBILLNS_POSTS: readonly number[] = [1.48, 2.645, 3.81, 4.975, 6.14, 7.305, 8.47, 9.635];
const POST_FOOT = 0.1;
const POST_FACE = 0.066;
/** The joints between the panels' four planks. */
const JOINTS: readonly number[] = [1.86, 2.27, 2.68];
/** The fixed roof beam's top, and the face of the end wall's plate. */
const TOP = 4.27;
const PLATE = 11.0;

/** An open polyline (z, y) moved outward by d, mitred at its corners: the wall's profile with something laid on it. */
function outset(pts: readonly Pt[], d: number): Pt[] {
  const normal = (i: number): Pt => {
    const a = pts[i]!, b = pts[i + 1]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  };
  return pts.map((p, i): Pt => {
    const n0 = normal(Math.max(i - 1, 0)), n1 = normal(Math.min(i, pts.length - 2));
    const k = d / (1 + n0[0] * n1[0] + n0[1] * n1[1]);
    return [p[0] + (n0[0] + n1[0]) * k, p[1] + (n0[1] + n1[1]) * k];
  });
}

/** A right half (z, y) closed over the centre line: a body section for a sweep along x. */
const closed = (half: readonly Pt[]): Ring => [...half.map((p): Pt => [p[0], p[1]]), ...[...half].reverse().map((p): Pt => [-p[0], p[1]])];

// --- paint ---------------------------------------------------------------------------

const BASE: Record<string, MaterialSpec> = {
  ...WAGON_PALETTE,
  ...HABBILLNS_GEAR_PALETTE,
  alu: { color: "#a9abaa", metallic: 0.3, roughness: 0.5 },
  aluRoof: { color: "#b4b2af", metallic: 0.3, roughness: 0.5 },
  aluRail: { color: "#cdccc9", metallic: 0.3, roughness: 0.42 },
  aluPost: { color: "#bcbebc", metallic: 0.3, roughness: 0.45 },
  aluShade: { color: "#858886", metallic: 0.25, roughness: 0.55 },
  gap: { color: "#1d1a1a", roughness: 0.9 },
  roofGap: { color: "#62635f", roughness: 0.7 },
  planks: { color: "#b9bab7", metallic: 0.3, roughness: 0.5 },
  stay: { color: "#7b444a", roughness: 0.6 },
  frame: { color: "#643239", roughness: 0.68 },
  frameDark: { color: "#3d2024", roughness: 0.78 },
  endWall: { color: "#54292e", roughness: 0.72 },
  board: { color: "#5e2831", roughness: 0.6 },
  boardEdge: { color: "#7d4049", roughness: 0.6 },
  boardBlue: { color: "#27305a", roughness: 0.6 },
  white: { color: "#ecebe6", roughness: 0.55 },
  whiteMark: { color: "#d9d8d2", roughness: 0.6 },
  signRed: { color: "#c3262b", roughness: 0.5 },
  yellow: { color: "#e2a91c", roughness: 0.5 },
  handbrake: { color: "#c42a24", roughness: 0.55 },
  logo: { color: "#25419f", roughness: 0.5 },
  ink: { color: "#151515", roughness: 0.6 },
};

/** The keeper marking each livery carries: CZ-CDC since 2007 (the Habbins 2770 photograph), CD as delivered. */
const KEEPER: Record<string, string> = { cdCargo: "CZ-\u010cDC", cd: "\u010cD" };

const sideName = (s: number) => (s > 0 ? "right side" : "left side");
const endName = (e: number) => (e > 0 ? "front end" : "rear end");

// --- drawing on a side: u = s * x, left to right as seen from outside ----------------

/** A flat quad on side s through (u, y, z) points, facing along n (u, y, z). */
function quad(m: MeshBuilder, mat: string, s: number, k: readonly Vec3[], n: Vec3): void {
  const p = k.map((q): Vec3 => [s * q[0], q[1], s * q[2]]);
  m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [s * n[0], n[1], s * n[2]]);
}

/** A painted rectangle on side s at |z| = z. */
function patch(m: MeshBuilder, mat: string, s: number, z: number, u0: number, u1: number, y0: number, y1: number): void {
  quad(m, mat, s, [[u0, y0, z], [u1, y0, z], [u1, y1, z], [u0, y1, z]], [0, 0, 1]);
}

/** A painted stroke t wide from (u0, y0) to (u1, y1) on side s, run half its width over at both ends. */
function stroke(m: MeshBuilder, mat: string, s: number, z: number, u0: number, y0: number, u1: number, y1: number, t: number): void {
  const len = Math.hypot(u1 - u0, y1 - y0) || 1;
  const du = ((u1 - u0) / len) * (t / 2), dy = ((y1 - y0) / len) * (t / 2);
  quad(m, mat, s, [[u0 - du - dy, y0 - dy + du, z], [u0 - du + dy, y0 - dy - du, z], [u1 + du + dy, y1 + dy - du, z], [u1 + du - dy, y1 + dy + du, z]], [0, 0, 1]);
}

/** A closed painted outline. */
function outline(m: MeshBuilder, mat: string, s: number, z: number, pts: readonly Pt[], t: number): void {
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!, b = pts[(i + 1) % pts.length]!;
    stroke(m, mat, s, z, a[0], a[1], b[0], b[1], t);
  }
}

/** Lettering on side s: its left edge at u, its foot at y, h tall, characters w wide. */
function text(m: MeshBuilder, mat: string, s: number, z: number, u: number, y: number, line: string, h: number, w: number): void {
  m.facets(mat, strokeText(line, s * u, y, h, w, w * 0.24, s < 0, h * 0.14).map((p): Vec3 => [p[0], p[1], s * z]), [0, 0, s]);
}

/** A block on side s over u0..u1, |z| from a to b. */
function slabBox(c: Wagon, mat: string, s: number, u0: number, u1: number, y0: number, y1: number, a: number, b: number): void {
  c.sideBox(mat, s, s * u0, s * u1, y0, y1, a, b);
}

/** A strip over u0..u1 laid on the wall's profile between the lines `inner` and `outer` (z, y), closed all round, behind only when its back is seen. */
function hoop(m: MeshBuilder, mat: string, s: number, u0: number, u1: number, inner: readonly Pt[], outer: readonly Pt[], back = false): void {
  const a = Math.min(u0, u1), b = Math.max(u0, u1);
  const last = outer.length - 1;
  for (let i = 0; i < last; i++) {
    const p = outer[i]!, q = outer[i + 1]!, pi = inner[i]!, qi = inner[i + 1]!;
    quad(m, mat, s, [[a, p[1], p[0]], [b, p[1], p[0]], [b, q[1], q[0]], [a, q[1], q[0]]], [0, p[0] - q[0], q[1] - p[1]]);
    quad(m, mat, s, [[a, p[1], p[0]], [a, q[1], q[0]], [a, qi[1], qi[0]], [a, pi[1], pi[0]]], [-1, 0, 0]);
    quad(m, mat, s, [[b, p[1], p[0]], [b, q[1], q[0]], [b, qi[1], qi[0]], [b, pi[1], pi[0]]], [1, 0, 0]);
  }
  if (back) for (let i = 0; i < last; i++) {
    const p = inner[i]!, q = inner[i + 1]!;
    quad(m, mat, s, [[a, p[1], p[0]], [b, p[1], p[0]], [b, q[1], q[0]], [a, q[1], q[0]]], [0, q[0] - p[0], p[1] - q[1]]);
  }
  const f = outer[0]!, fi = inner[0]!, t = outer[last]!, ti = inner[last]!;
  quad(m, mat, s, [[a, f[1], f[0]], [b, f[1], f[0]], [b, fi[1], fi[0]], [a, fi[1], fi[0]]], [0, -1, 0]);
  quad(m, mat, s, [[a, t[1], t[0]], [b, t[1], t[0]], [b, ti[1], ti[0]], [a, ti[1], ti[0]]], [0, 1, -0.4]);
}

// --- the full model -------------------------------------------------------------------

/** The CD Habbillns(s), `livery` cdCargo (default, 2780 112-3) or cd (2780 000-0 as delivered in 2002). */
export function cdCargoHabbillns(params?: ParamValues): MeshBuilder {
  const livery = resolveParams(HABBILLNS_PARAMS, params).livery!;
  const c = new Wagon(BASE, 0);
  const m = c.m;

  m.scope("body", () => {
    // a little inside the rails and end posts at its foot and ends, which close it
    const shell = closed([[PANEL, FOOT + 0.006], ...PROFILE.slice(1)]);
    for (const k of [-1, 1]) m.scope(`sliding walls ${k < 0 ? 1 : 2}`, () => m.sweep("alu", "x", shell, k * WALL_IN, shell, k * (WALL_OUT - 0.008)));
    m.scope("centre portal", () => {
      const ring = closed(outset(PROFILE, 0.036));
      m.sweep("frame", "x", ring, -PORTAL, ring, PORTAL);
    });
    m.scope("roof beam", () => {
      c.box("roofGap", -10.95, 10.95, 4.06, 4.14, -0.5, 0.5);
      const ring: Ring = [[-0.58, 4.13], [0.58, 4.13], [0.58, 4.205], [0.42, TOP], [-0.42, TOP], [-0.58, 4.205]];
      for (const k of [-1, 1]) m.sweep("aluRail", "x", ring, k * 0.02, ring, k * 11.04);
    });
    m.scope("floor", () => c.box("gap", -10.95, 10.95, 1.112, FOOT + 0.005, -1.4, 1.4));
    for (const s of [1, -1])
      m.scope(sideName(s), () => {
        for (const k of [-1, 1]) m.scope(`wall ${k < 0 ? 1 : 2}`, () => slidingWall(c, s, k));
        m.scope("boards", () => boards(c, s, livery));
        m.scope("logo", () => cdLogo(m, s));
      });
    for (const e of [-1, 1]) m.scope(`${endName(e)} wall`, () => endWall(c, e));
  });

  m.scope("underframe", () => underframe(c, livery));
  for (const e of [-1, 1])
    m.scope(endName(e), () => {
      m.scope("buffer beam", () => c.box("frame", e * BEAM_IN, e * BEAM, 0.86, 1.125, -1.44, 1.44));
      m.scope("buffers", () => habbillnsBuffers(m, e, HEAD, BEAM, 1.06, "frame"));
      habbillnsDrawGear(m, e, HEAD, BEAM, 1.0);
    });
  m.scope("running gear", () => {
    m.scope("bogie 1", () => habbillnsBogie(m, -HABBILLNS_BOGIE, WB));
    m.scope("bogie 2", () => habbillnsBogie(m, HABBILLNS_BOGIE, WB));
  });
  return m;
}

/** One sliding wall on side s, in the left (k = -1) or the right half: its frame, posts, planks, roof ribs, lugs and handles. */
function slidingWall(c: Wagon, s: number, k: number): void {
  const m = c.m;
  const a = k < 0 ? -END_OUT : END_IN, b = k < 0 ? -END_IN : END_OUT;
  const inner = outset(PROFILE, -0.008);
  m.scope("end posts", () => {
    const outer = outset(PROFILE, RAIL_OUT + 0.004);
    hoop(m, "aluPost", s, k * (PORTAL + 0.006), k * END_IN, inner, outer);
    hoop(m, "aluPost", s, k * END_OUT, k * WALL_OUT, inner, outer);
  });
  // the rail below the roof: upright to the bend, then leaning back with the lowest roof slope
  m.scope("top rail", () => {
    const rail = topRail();
    hoop(m, "aluRail", s, a, b, rail.inner, rail.outer);
  });
  // the bottom rail in two steps
  m.scope("bottom rail", () => {
    hoop(m, "aluRail", s, a, b, [[PANEL - 0.01, FOOT], [PANEL - 0.01, 1.3]], [[PANEL + RAIL_OUT, FOOT], [PANEL + RAIL_OUT, 1.3]]);
    hoop(m, "aluPost", s, a, b, [[PANEL - 0.01, 1.3], [PANEL - 0.01, PANEL_Y0]], [[PANEL + 0.03, 1.3], [PANEL + 0.022, PANEL_Y0]]);
  });
  m.scope("posts", () => {
    for (const p of HABBILLNS_POSTS) {
      const u = k * p;
      const z0 = PANEL - 0.002, z1 = PANEL + POST_OUT;
      quad(m, "aluPost", s, [[u - POST_FACE, PANEL_Y0, z1], [u + POST_FACE, PANEL_Y0, z1], [u + POST_FACE, PANEL_Y1, z1], [u - POST_FACE, PANEL_Y1, z1]], [0, 0, 1]);
      for (const g of [-1, 1]) quad(m, "aluShade", s, [[u + g * POST_FOOT, PANEL_Y0, z0], [u + g * POST_FOOT, PANEL_Y1, z0], [u + g * POST_FACE, PANEL_Y1, z1], [u + g * POST_FACE, PANEL_Y0, z1]], [g, 0, 0.5]);
      quad(m, "aluPost", s, [[u - POST_FOOT, PANEL_Y0, z0], [u + POST_FOOT, PANEL_Y0, z0], [u + POST_FACE, PANEL_Y0, z1], [u - POST_FACE, PANEL_Y0, z1]], [0, -1, 0]);
    }
  });
  // the laps of the four planks: a bright edge over a dark underside
  m.scope("planks", () => {
    const split = -(HABBILLNS_POSTS[6]!);
    for (const y of JOINTS)
      for (const [u0, u1, lit] of (k < 0 ? [[a, split, "boardEdge"], [split, b, "planks"]] : [[a, b, "planks"]]) as Array<[number, number, string]>) {
        quad(m, lit, s, [[u0, y + 0.03, PANEL + 0.0045], [u1, y + 0.03, PANEL + 0.0045], [u1, y, PANEL + 0.013], [u0, y, PANEL + 0.013]], [0, 0.3, 1]);
        quad(m, "aluShade", s, [[u0, y, PANEL + 0.013], [u1, y, PANEL + 0.013], [u1, y - 0.007, PANEL - 0.002], [u0, y - 0.007, PANEL - 0.002]], [0, -1, 0.3]);
      }
  });
  // the roof's ribs, standing on the rail over the posts
  m.scope("roof ribs", () => {
    const foot: Pt = [PANEL - (0.225 * (3.4 - SPRING)) / 0.4, 3.4];
    const line: Pt[] = [foot, PROFILE[2]!, PROFILE[3]!, PROFILE[4]!];
    const lo = outset(line, -0.006), hi = outset(line, RIB_OUT);
    for (const p of HABBILLNS_POSTS) hoop(m, "aluRail", s, k * p - 0.06, k * p + 0.06, lo, hi);
  });
  // two lifting lugs under the top rail, beside the second and the second last post
  m.scope("lifting lugs", () => {
    for (const p of [2.54, 8.56]) {
      const u = k * p, g = p < 5 ? -k : k;
      const q: Ring = [[s * (u - g * 0.07), 3.13], [s * (u + g * 0.1), 3.13], [s * (u + g * 0.1), 3.08], [s * (u + g * 0.03), 2.97], [s * (u - g * 0.05), 2.97], [s * (u - g * 0.07), 3.0]];
      const z = s > 0 ? [PANEL - 0.01, PANEL + 0.062] : [-PANEL - 0.062, -PANEL + 0.01];
      m.sweep("aluPost", "z", q, z[0]!, q, z[1]!);
      patch(m, "ink", s, PANEL + 0.066, u - 0.022, u + 0.022, 3.01, 3.055);
    }
  });
  // the two bow handles on the outer end post
  m.scope("handles", () => {
    for (const y of [1.57, 2.28]) {
      const u = k * (END_OUT + 0.06), z = s * (PANEL + 0.066), z0 = s * (PANEL + 0.04);
      bent(m, "aluRail", [[s * u, y, z0], [s * u, y, z], [s * u, y + 0.24, z], [s * u, y + 0.24, z0]], 0.013, 4);
    }
  });
}

/** The top rail's two lines (z, y): on the panel up to the bend and on up the first roof slope. */
function topRail(): { inner: Pt[]; outer: Pt[] } {
  const line: Pt[] = [[PANEL, PANEL_Y1], [PANEL, SPRING], [PANEL - (0.225 * (3.41 - SPRING)) / 0.4, 3.41]];
  return { inner: outset(line, -0.008), outer: outset(line, RAIL_OUT) };
}

/** A filled disc of n corners about (u, y), or the ring left when `hole` is given. */
function disc(m: MeshBuilder, mat: string, s: number, z: number, u: number, y: number, r: number, n: number, hole = 0): void {
  const at = (i: number, q: number): Vec3 => [u + q * Math.cos((i / n) * 2 * Math.PI), y + q * Math.sin((i / n) * 2 * Math.PI), z];
  for (let i = 0; i < n; i++) {
    if (hole > 0) quad(m, mat, s, [at(i, hole), at(i, r), at(i + 1, r), at(i + 1, hole)], [0, 0, 1]);
    else if (i % 2 === 0) quad(m, mat, s, [[u, y, z], at(i, r), at(i + 1, r), at(i + 2, r)], [0, 0, 1]);
  }
}

/** The "do not hump" sign about (u, y): a red ring round a white field, the wagon in black, the bar across. */
function humpSign(m: MeshBuilder, s: number, z: number, u: number, y: number): void {
  disc(m, "white", s, z, u, y, 0.205, 20);
  disc(m, "signRed", s, z + 0.003, u, y, 0.19, 20, 0.15);
  patch(m, "ink", s, z + 0.003, u - 0.09, u - 0.01, y - 0.03, y + 0.045);
  patch(m, "ink", s, z + 0.003, u - 0.01, u + 0.1, y - 0.03, y - 0.015);
  stroke(m, "signRed", s, z + 0.006, u - 0.11, y + 0.11, u + 0.11, y - 0.11, 0.035);
}

/** The lettering, signs and tables on the brown boards of side s, and the signs at its other end. */
function boards(c: Wagon, s: number, livery: string): void {
  const m = c.m;
  const old = livery === "cd";
  const z = PANEL + 0.004, ink = PANEL + 0.0165;
  // the first two bays at the left end: between the end post and the first two posts
  const A: Pt = [-END_OUT, -HABBILLNS_POSTS[7]! - POST_FOOT], B: Pt = [-HABBILLNS_POSTS[7]! + POST_FOOT, -HABBILLNS_POSTS[6]! - POST_FOOT];
  m.scope("fields", () => {
    patch(m, "board", s, z, A[0], A[1], PANEL_Y0, PANEL_Y1);
    patch(m, "board", s, z, B[0], B[1], old ? 1.79 : PANEL_Y0, PANEL_Y1);
    // the dark blue field round the card holder, as delivered in 2002
    if (old) patch(m, "boardBlue", s, z, B[0], B[1], PANEL_Y0, 1.79);
  });
  m.scope("running number", () => {
    const n = old ? HABBILLNS_NUMBER_2002 : HABBILLNS_NUMBER;
    const u = A[0] + 0.1, h = old ? 0.12 : 0.115, w = old ? 0.066 : 0.061;
    const lines = [old ? "31  RIV" : "31 RIV", `54 ${old ? " " : ""}${KEEPER[livery]!}`, `${n.type} ${n.serial}`, old ? "Habbillns" : "Habbillnss"];
    const foot = old ? [2.81, 2.655, 2.5, 2.345] : [2.05, 1.9, 1.745, 1.585];
    lines.forEach((line, i) => text(m, "white", s, ink, u, foot[i]!, line, h, w));
    // the country code is underlined
    if (!old) {
      const u0 = u + 3 * w * 1.24;
      patch(m, "white", s, ink, u0, u0 + 2 * w * 1.24 - w * 0.24, 1.872, 1.884);
    }
    // the type's small suffix: 135.0 and 135.1
    const us = u + strokeWidth(lines[3]!, w, w * 0.24) + 0.03;
    text(m, "white", s, ink, us, foot[3]! + h * 0.55, old ? "135.0" : "135.1", 0.042, 0.02);
  });
  m.scope("signs", () => {
    humpSign(m, s, ink, (A[0] + A[1]) / 2 + (old ? -0.13 : 0), old ? 1.64 : 2.46);
    humpSign(m, s, ink, 10.27, old ? 1.66 : 2.46);
    if (old) patch(m, "white", s, ink, 10.2, 10.33, 1.95, 2.11);
  });
  m.scope("data tables", () => dataTables(m, s, ink, B));
}

/** The second board: the load table, the floor area and loading length, the tare, the volume and the card holder. */
function dataTables(m: MeshBuilder, s: number, z: number, bay: Pt): void {
  const t = 0.011, u0 = bay[0] + 0.1, u1 = bay[1] - 0.09;
  // the load table: A B C D over their figures, the speed in front
  const w = (u1 - u0) / 5, y0 = 2.76, r = 0.088;
  outline(m, "white", s, z, [[u0 + w, y0], [u1, y0], [u1, y0 + 3 * r], [u0 + w, y0 + 3 * r]], t);
  outline(m, "white", s, z, [[u0, y0], [u0 + w, y0], [u0 + w, y0 + 2 * r], [u0, y0 + 2 * r]], t);
  for (const k of [1, 2]) stroke(m, "white", s, z, u0, y0 + k * r, u1, y0 + k * r, t);
  for (const k of [2, 3, 4]) stroke(m, "white", s, z, u0 + k * w, y0 + r, u0 + k * w, y0 + 3 * r, t);
  ["A", "B", "C", "D"].forEach((ch, i) => text(m, "white", s, z + 0.002, u0 + (i + 1.33) * w, y0 + 2 * r + 0.018, ch, 0.052, 0.045));
  text(m, "white", s, z + 0.002, u0 + 0.33 * w, y0 + r + 0.018, "S", 0.052, 0.045);
  text(m, "white", s, z + 0.002, u0 + 0.12 * w, y0 + 0.018, "120", 0.052, 0.03);
  ["34", "42", "52", "60"].forEach((f, i) => text(m, "white", s, z + 0.002, u0 + (i + 1.2) * w, y0 + r + 0.018, f, 0.052, 0.034));
  text(m, "white", s, z + 0.002, u0 + 2.75 * w, y0 + 0.018, "00.0", 0.052, 0.03);
  // the floor area between two points, the loading length between two bars
  const y1 = 2.5, h = 0.1, um = (u0 + u1) / 2;
  outline(m, "white", s, z, [[u0, y1 + h / 2], [u0 + 0.05, y1], [um - 0.1, y1], [um - 0.05, y1 + h / 2], [um - 0.1, y1 + h], [u0 + 0.05, y1 + h]], t);
  text(m, "white", s, z + 0.002, u0 + 0.06, y1 + 0.024, "60.1", 0.052, 0.032);
  for (const u of [um + 0.06, u1 - 0.04]) stroke(m, "white", s, z, u, y1 - 0.01, u, y1 + h, t);
  stroke(m, "white", s, z, um + 0.06, y1 + 0.005, u1 - 0.04, y1 + 0.005, t);
  text(m, "white", s, z + 0.002, um + 0.09, y1 + 0.03, "21.2", 0.052, 0.032);
  // the line of small print and the length over buffers
  patch(m, "white", s, z, u0, um - 0.06, 2.365, 2.38);
  text(m, "white", s, z, um + 0.02, 2.345, "23.26 M", 0.045, 0.028);
  // tare and hand brake weight, the volume's box in perspective
  outline(m, "white", s, z, [[u0, 2.1], [um - 0.08, 2.1], [um - 0.08, 2.21], [u0, 2.21]], t);
  text(m, "white", s, z + 0.002, u0 + 0.025, 2.128, "29830", 0.055, 0.034);
  text(m, "white", s, z, u0 + 0.04, 2.005, "20.0 T", 0.06, 0.032);
  const ub = um + 0.01, fw = 0.25, fh = 0.11, d = 0.09;
  outline(m, "white", s, z, [[ub, 2.01], [ub + fw, 2.01], [ub + fw, 2.01 + fh], [ub, 2.01 + fh]], t);
  stroke(m, "white", s, z, ub, 2.01 + fh, ub + d, 2.01 + fh + d, t);
  stroke(m, "white", s, z, ub + fw, 2.01 + fh, ub + fw + d, 2.01 + fh + d, t);
  stroke(m, "white", s, z, ub + fw, 2.01, ub + fw + d, 2.01 + d, t);
  stroke(m, "white", s, z, ub + d, 2.01 + fh + d, ub + fw + d, 2.01 + fh + d, t);
  stroke(m, "white", s, z, ub + fw + d, 2.01 + d, ub + fw + d, 2.01 + fh + d, t);
  text(m, "white", s, z + 0.002, ub + 0.025, 2.035, "161.4", 0.055, 0.032);
  // the card behind its wire grid
  const k0 = u0 - 0.03, k1 = u0 + 0.28;
  patch(m, "white", s, z, k0, k1, 1.5, 1.76);
  for (const k of [1, 2, 3]) stroke(m, "aluShade", s, z + 0.003, k0 + ((k1 - k0) * k) / 4, 1.505, k0 + ((k1 - k0) * k) / 4, 1.755, 0.008);
  for (const y of [1.565, 1.63, 1.695]) stroke(m, "aluShade", s, z + 0.005, k0 + 0.005, y, k1 - 0.005, y, 0.008);
}

// --- the CD logo -----------------------------------------------------------------------

/** A rounded path: each corner (x, y, r) replaced by an arc of `n` steps and radius r (0 keeps it sharp). */
function rounded(pts: ReadonlyArray<readonly [number, number, number]>, n: number): Pt[] {
  const out: Pt[] = [];
  pts.forEach((p, i) => {
    if (p[2] === 0 || i === 0 || i === pts.length - 1) {
      out.push([p[0], p[1]]);
      return;
    }
    const a = pts[i - 1]!, b = pts[i + 1]!;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ua: Pt = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], ub: Pt = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb];
    // all its rounded corners are square
    const cx = p[0] + (ua[0] + ub[0]) * p[2], cy = p[1] + (ua[1] + ub[1]) * p[2];
    for (let k = 0; k <= n; k++) {
      const f = (k / n) * (Math.PI / 2);
      out.push([cx - ub[0] * p[2] * Math.cos(f) - ua[0] * p[2] * Math.sin(f), cy - ub[1] * p[2] * Math.cos(f) - ua[1] * p[2] * Math.sin(f)]);
    }
  });
  return out;
}

/**
 * The CD logo (1994) as quads in (u, y), m from its left foot, traced on photo-cd-hbbillnss.jpg enlarged (242 px/m along,
 * 236 up): the caron's bar over the C, and the outer and the inner band, each running from the
 * C's head round the foot and up the right side to the top of the D and down its leaning stem.
 */
function logoQuads(): Pt[][] {
  const P = (x: number, y: number): Pt => [(x - 865) / 242, (668 - y) / 236];
  const out: Pt[][] = [[P(945, 315), P(1122, 315), P(1110, 357), P(943, 357)]];
  const band = (w: number, path: Pt[]) => {
    const edge = (d: number) => {
      const o = outset(path, d);
      return o;
    };
    const a = edge(w / 2), b = edge(-w / 2);
    for (let i = 0; i + 1 < path.length; i++) out.push([a[i]!, a[i + 1]!, b[i + 1]!, b[i]!]);
  };
  const line = (corners: ReadonlyArray<readonly [number, number, number]>, n: number) => rounded(corners.map((q): [number, number, number] => [P(q[0], q[1])[0], P(q[0], q[1])[1], q[2] / 239]), n);
  band(0.174, line([[1106, 400, 0], [885, 400, 105], [885, 647, 100], [1372, 647, 100], [1372, 336, 95], [1163, 336, 0], [1118, 548, 0]], 5));
  band(0.17, line([[1094, 457, 0], [940, 457, 45], [940, 589, 42], [1322, 589, 42], [1322, 396, 45], [1206, 396, 0], [1174, 548, 0]], 4));
  return out;
}

/** How far the wall's surface stands out at u: the panel, a post's slope or its face, as straight pieces. */
function wallPieces(): Array<{ u0: number; u1: number; z0: number; z1: number }> {
  const out: Array<{ u0: number; u1: number; z0: number; z1: number }> = [];
  const lo = PANEL + 0.015, hi = PANEL + POST_OUT + 0.003;
  let at = END_IN;
  for (const p of HABBILLNS_POSTS) {
    out.push({ u0: at, u1: p - POST_FOOT, z0: lo, z1: lo });
    out.push({ u0: p - POST_FOOT, u1: p - POST_FACE - 0.001, z0: lo, z1: hi });
    out.push({ u0: p - POST_FACE - 0.001, u1: p + POST_FACE + 0.001, z0: hi, z1: hi });
    out.push({ u0: p + POST_FACE + 0.001, u1: p + POST_FOOT, z0: hi, z1: lo });
    at = p + POST_FOOT;
  }
  return out;
}

/** The part of a convex polygon (u, y) right of (keep = 1) or left of (-1) the upright at u. */
function cut(poly: readonly Pt[], u: number, keep: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!;
    const dp = (p[0] - u) * keep, dq = (q[0] - u) * keep;
    if (dp >= 0) out.push(p);
    if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) {
      const f = dp / (dp - dq);
      out.push([u, p[1] + (q[1] - p[1]) * f]);
    }
  }
  return out;
}

/** The logo painted over the right wall's third to fifth bay, across panels and posts: 2.18 m wide from u = 3.27, 1.50 m tall from 1.48 m. */
function cdLogo(m: MeshBuilder, s: number): void {
  const pieces = wallPieces();
  for (const q of logoQuads()) {
    const poly = q.map((p): Pt => [p[0] + 3.27, p[1] + 1.48]);
    for (const w of pieces) {
      const part = cut(cut(poly, w.u0, 1), w.u1, -1);
      if (part.length < 3) continue;
      const P = (p: Pt): Vec3 => [s * p[0], p[1], s * (w.z0 + ((w.z1 - w.z0) * (p[0] - w.u0)) / (w.u1 - w.u0))];
      const pts: Vec3[] = [];
      for (let i = 1; i + 1 < part.length; i++) {
        const a = part[0]!, b = part[i]!, d = part[i + 1]!;
        if (Math.abs((b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])) > 1e-7) pts.push(P(a), P(b), P(d));
      }
      m.facets("logo", pts, [0, 0, s]);
    }
  }
}

// --- the ends and the underframe -------------------------------------------------------

/**
 * The end wall at end e, after the works photographs of 2780 001 and photo-w2780000-3154: the plate with its
 * raised rim, two deep posts, three beams, the roof beam's hood standing out over it, the two stays, and the
 * shunter's fittings, which stand on one side of each end (turned symmetric).
 */
function endWall(c: Wagon, e: number): void {
  const m = c.m;
  const X = (x: number) => e * x;
  const low: Pt[] = [[PANEL, 1.1], ...PROFILE.slice(1)];
  m.scope("plate", () => {
    const ring = closed(outset([[PANEL, 1.105], ...PROFILE.slice(1)], -0.05));
    m.sweep("endWall", "x", ring, X(10.85), ring, X(PLATE));
    for (const s of [1, -1]) hoop(m, "frame", s, s * X(10.95), s * X(11.07), outset(low, -0.075), outset(low, -0.042), true);
  });
  m.scope("posts", () => {
    for (const s of [1, -1]) {
      const ring: Ring = [[s * 0.46, 0.9], [s * 0.69, 0.9], [s * 0.69, 3.35], [s * 0.6, 3.98], [s * 0.46, 3.98]];
      m.sweep("frame", "x", ring, X(11.03), ring, X(11.2));
    }
  });
  m.scope("beams", () => {
    // three across, as deep as the rim at the sides and deeper toward the posts
    for (const y of [3.1, 2.7, 2.02]) {
      const ring: Ring = [[X(10.98), -1.41], [X(11.05), -1.41], [X(11.12), -0.68], [X(11.12), 0.68], [X(11.05), 1.41], [X(10.98), 1.41]];
      if (e < 0) ring.reverse();
      ring.reverse();
      const top = y + (y > 3 ? 0.12 : 0.07);
      m.prism("frame", ring, y, top);
      m.cap("frame", ring, y, false);
    }
    c.box("frame", X(11.03), X(11.16), 3.74, 3.99, -0.47, 0.47);
    c.box("frame", X(11.03), X(11.075), 1.55, 1.58, -0.47, 0.47);
  });
  m.scope("hood", () => {
    const ring: Ring = [[-0.61, 3.95], [0.61, 3.95], [0.61, 4.19], [0.41, TOP + 0.005], [-0.41, TOP + 0.005], [-0.61, 4.19]];
    m.sweep("frame", "x", ring, X(11.025), ring, X(11.31));
  });
  m.scope("stays", () => {
    for (const s of [1, -1]) bent(m, "stay", [[X(11.25), 3.97, s * 0.2], [X(11.25), 2.47, s * 0.8], [X(11.1), 2.08, s * 0.72]], 0.032, 6);
  });
  // the yellow locking handles of the sliding walls and their cranks down to the rod under the wall
  m.scope("wall locks", () => {
    for (const s of [1, -1]) {
      bent(m, "yellow", [[X(11.18), 1.5, s * 0.95], [X(11.24), 1.52, s * 0.95], [X(11.24), 1.95, s * 0.93], [X(11.24), 1.99, s * 0.8], [X(11.24), 1.6, s * 0.77]], 0.022, 5);
      bent(m, "frame", [[X(11.15), 1.9, s * 1.0], [X(11.15), 1.6, s * 1.1], [X(11.15), 1.42, s * 1.24], [X(11.13), 0.95, s * 1.44]], 0.035, 5);
      // the arc of the handle's way, painted beside it
      const way: Pt[] = [[1.19, 2.0], [1.3, 1.88], [1.32, 1.76], [1.3, 1.68]];
      for (let i = 1; i < way.length; i++) {
        const a = way[i - 1]!, b = way[i]!;
        m.facets("white", [[X(PLATE + 0.005), a[1], s * a[0]], [X(PLATE + 0.005), a[1], s * (a[0] + 0.02)], [X(PLATE + 0.005), b[1], s * (b[0] + 0.02)], [X(PLATE + 0.005), a[1], s * a[0]], [X(PLATE + 0.005), b[1], s * (b[0] + 0.02)], [X(PLATE + 0.005), b[1], s * b[0]]], [e, 0, 0]);
      }
    }
  });
  const g = e; // the side of this end the shunter's fittings stand on
  m.scope("handrails", () => {
    bent(m, "yellow", [[X(11.1), 1.42, g * 1.4], [X(11.15), 1.42, g * 1.43], [X(11.15), 2.43, g * 1.43], [X(11.1), 2.43, g * 1.4]], 0.018, 6);
    bent(m, "frame", [[X(11.06), 2.3, g * 0.97], [X(11.17), 2.33, g * 0.88], [X(11.17), 1.64, g * 0.86], [X(11.17), 1.58, g * 0.68]], 0.018, 6);
  });
  m.scope("step", () => {
    c.box("whiteMark", X(11.02), X(11.28), 0.43, 0.465, g * 0.72, g * 1.4);
    for (const z of [0.78, 1.34]) c.box("whiteMark", X(11.02), X(11.055), 0.45, 0.88, g * (z - 0.02), g * (z + 0.02));
  });
  m.scope("tail lamp brackets", () => {
    for (const s of [1, -1]) c.box("signRed", X(11.19), X(11.25), 1.47, 1.52, s * 0.53, s * 0.64);
  });
  m.scope("lettering", () => {
    const x = X(PLATE + 0.005);
    const bar = (mat: string, z0: number, z1: number, y0: number, y1: number) => m.facets(mat, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y0, z0], [x, y1, z1], [x, y1, z0]], [e, 0, 0]);
    // the inspection table: a name and a date a line
    for (let i = 0; i < 6; i++) {
      bar("white", g * 1.35, g * (i === 0 ? 1.08 : 1.17), 3.015 - i * 0.042, 3.035 - i * 0.042);
      if (i > 0) bar("white", g * 1.05, g * 0.96, 3.015 - i * 0.042, 3.035 - i * 0.042);
    }
    // the overhead line's warning
    m.facets("yellow", [[x, 3.5, -0.11], [x, 3.5, 0.11], [x, 3.69, 0]], [e, 0, 0]);
    m.facets("ink", [[x + e * 0.003, 3.62, -0.005], [x + e * 0.003, 3.57, -0.03], [x + e * 0.003, 3.575, 0.015], [x + e * 0.003, 3.585, 0.03], [x + e * 0.003, 3.58, -0.015], [x + e * 0.003, 3.525, 0]], [e, 0, 0]);
  });
}

/** The fishbelly's lower edge from end to end (x, y): level under the flange, sloping down to the deep middle. */
const BELLY: Ring = [[-6.73, 0.92], [-5.05, 0.385], [5.05, 0.385], [6.73, 0.92]];

/** The underframe: the sole bar's flange in the shade of the walls, their rollers, the fishbelly with its fittings, the brake gear. */
function underframe(c: Wagon, livery: string): void {
  const m = c.m;
  m.scope("centre sill", () => c.box("frameDark", -BEAM_IN - 0.015, BEAM_IN + 0.015, 0.94, 1.12, -0.2, 0.2));
  m.scope("bolsters", () => {
    for (const x of [-HABBILLNS_BOGIE, HABBILLNS_BOGIE]) c.box("frameDark", x - 0.24, x + 0.24, 0.93, 1.12, -1.32, 1.32);
  });
  m.scope("cross members", () => {
    for (const x of [-5.6, -2.8, 0, 2.8, 5.6]) c.box("frameDark", x - 0.06, x + 0.06, 0.6, 1.12, -1.28, 1.28);
  });
  for (const s of [1, -1])
    m.scope(sideName(s), () => {
      m.scope("sole bar", () => {
        slabBox(c, "frameDark", s, -BEAM_IN - 0.015, BEAM_IN + 0.015, 0.92, 1.12, 1.3, 1.36);
        slabBox(c, "frame", s, -BEAM_IN - 0.01, BEAM_IN + 0.01, 0.925, 0.985, 1.34, 1.46);
      });
      m.scope("fishbelly", () => {
        const [z0, z1] = s > 0 ? [1.26, 1.31] : [-1.31, -1.26];
        m.sweep("frame", "z", BELLY, z0!, BELLY, z1!);
        // the flange along its foot, out from the web on both sides
        for (let i = 0; i < 3; i++) {
          const p = BELLY[i]!, q = BELLY[i + 1]!;
          const P = (k: [number, number], dy: number, z: number): Vec3 => [k[0], k[1] + dy, z];
          for (const [dy, n] of [[0.014, 1], [-0.02, -1]] as const) quad(m, "frame", s, [P(p, dy, 1.19), P(q, dy, 1.19), P(q, dy, 1.4), P(p, dy, 1.4)], [0, n, 0]);
          quad(m, "frame", s, [P(p, -0.02, 1.4), P(q, -0.02, 1.4), P(q, 0.014, 1.4), P(p, 0.014, 1.4)], [0, 0, 1]);
          quad(m, "frame", s, [P(p, -0.02, 1.19), P(q, -0.02, 1.19), P(q, 0.014, 1.19), P(p, 0.014, 1.19)], [0, 0, -1]);
        }
        for (const g of [-1, 1]) quad(m, "frame", s, [[g * 6.73, 0.9, 1.19], [g * 6.73, 0.9, 1.4], [g * 6.73, 0.934, 1.4], [g * 6.73, 0.934, 1.19]], [g, 0, 0]);
      });
      // the rollers' brackets under the walls: folded wide ones and small ones between (the drawing's places)
      m.scope("brackets", () => {
        for (const g of [-1, 1]) {
          for (const u of [1.98, 8.87]) slabBox(c, "frame", s, g * u - 0.155, g * u + 0.155, 0.985, 1.215, 1.34, 1.535);
          for (const u of [0.79, 3.93, 6.72, 9.95]) slabBox(c, "frame", s, g * u - 0.1, g * u + 0.1, 1.08, 1.21, 1.34, 1.53);
          slabBox(c, "whiteMark", s, g * 6.97 - 0.12, g * 6.97 + 0.12, 0.8, 0.926, 1.32, 1.42);
        }
      });
      // the cross members' ends in the shade between the walls' foot and the sole bar
      m.scope("cross member ends", () => {
        for (let i = -8; i <= 8; i++) {
          const u = i * 1.165 + (i < 0 ? 0.42 : i > 0 ? -0.42 : 0);
          patch(m, "frame", s, 1.43, u - 0.11, u + 0.11, 1.0, 1.085);
          quad(m, "frame", s, [[u - 0.11, 1.085, 1.43], [u + 0.11, 1.085, 1.43], [u + 0.11, 1.085, 1.35], [u - 0.11, 1.085, 1.35]], [0, 1, 0]);
          for (const g of [-1, 1]) quad(m, "frame", s, [[u + g * 0.11, 1.0, 1.43], [u + g * 0.11, 1.085, 1.43], [u + g * 0.11, 1.085, 1.35], [u + g * 0.11, 1.0, 1.35]], [g, 0, 0]);
          quad(m, "frame", s, [[u - 0.11, 1.0, 1.43], [u + 0.11, 1.0, 1.43], [u + 0.11, 1.0, 1.35], [u - 0.11, 1.0, 1.35]], [0, -1, 0]);
        }
      });
      // the rods that lift the walls off their seats, from the locking handles to the middle
      m.scope("lifting rods", () => {
        for (const g of [-1, 1]) {
          m.rod("frame", [g * 1.35, 0.885, s * 1.47], [g * 11.0, 0.885, s * 1.47], 0.03, 7);
          for (const u of [1.6, 4.3, 7.0, 9.6]) c.sideBox("frameDark", s, g * u - 0.02, g * u + 0.02, 0.85, 0.93, 1.43, 1.505);
        }
      });
      m.scope("rope hooks", () => {
        for (const g of [-1, 1]) {
          const u = g * 10.32;
          slabBox(c, "yellow", s, u - 0.07, u + 0.07, 0.87, 1.13, 1.505, 1.53);
          bent(m, "yellow", [[s * (u - 0.13), 0.9, s * 1.525], [s * (u - 0.1), 0.845, s * 1.525], [s * u, 0.875, s * 1.525], [s * (u + 0.1), 0.845, s * 1.525], [s * (u + 0.13), 0.9, s * 1.525]], 0.018, 5);
        }
      });
      m.scope("handbrake", () => {
        const x = s * 3.1, y = 0.63;
        m.tube("handbrake", "z", x, y, 0.2, 0.165, s * 1.4 - 0.016, s * 1.4 + 0.016, 16);
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + 0.35;
          m.rod("handbrake", [x, y, s * 1.4], [x + Math.cos(a) * 0.18, y + Math.sin(a) * 0.18, s * 1.398], 0.016, 4, false);
        }
        m.rod("handbrake", [x, y, s * 1.3], [x, y, s * 1.43], 0.032, 6);
      });
      m.scope("fittings", () => {
        // the openings in the web, the long grab bar and the white plate of the test dates
        const z = 1.314;
        for (const u of [-5.0, 1.06, 3.9]) {
          const k = (i: number): Vec3 => [u + 0.075 * Math.cos((i / 8) * 2 * Math.PI), 0.72 + 0.05 * Math.sin((i / 8) * 2 * Math.PI), z];
          for (const i of [0, 2, 4]) quad(m, "gap", s, [k(0), k(i), k(i + 1), k(i + 2)], [0, 0, 1]);
        }
        bent(m, "tread", [[s * -0.36, 0.66, s * 1.3], [s * -0.34, 0.66, s * 1.37], [s * 0.6, 0.66, s * 1.37], [s * 0.62, 0.66, s * 1.3]], 0.016, 5);
        patch(m, "white", s, z, 1.3, 1.6, 0.44, 0.84);
        for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) patch(m, "board", s, z + 0.003, 1.318 + i * 0.094, 1.394 + i * 0.094, 0.458 + j * 0.076, 0.516 + j * 0.076);
      });
      m.scope("sill lettering", () => {
        const z = 1.314;
        text(m, "white", s, z, -6.0 + 0.2, 0.74, livery === "cd" ? HABBILLNS_NUMBER_2002.full : HABBILLNS_NUMBER.full, 0.06, 0.034);
        outline(m, "white", s, z, [[-4.72, 0.7], [-4.38, 0.7], [-4.38, 0.8], [-4.72, 0.8]], 0.01);
        text(m, "white", s, z, -4.68, 0.722, "R 35 M", 0.055, 0.036);
        text(m, "white", s, z, 4.42, 0.63, "17.70 M", 0.06, 0.036);
        outline(m, "white", s, z, [[4.86, 0.58], [5.14, 0.58], [5.14, 0.71], [4.86, 0.71]], 0.01);
        stroke(m, "white", s, z, 5.0, 0.585, 5.0, 0.705, 0.01);
        patch(m, "whiteMark", s, z, 5.25, 5.6, 0.62, 0.68);
      });
    });
  m.scope("brake gear", () => {
    // two 16 in. brake cylinders, the distributor and the load sensor, the reservoir and the brake pipe
    for (const z of [-0.55, 0.55]) c.logX("underframe", -1.6, -0.9, z, 0.7, 0.2, 10);
    c.box("underframe", 0.6, 1.2, 0.52, 0.95, 0.3, 0.7);
    c.box("underframe", 1.5, 1.8, 0.6, 0.95, -0.8, -0.5);
    c.logX("underframe", 2.0, 3.6, -0.75, 0.66, 0.22, 10);
    c.logX("underframe", -10.7, 10.7, 0.32, 0.98, 0.035, 6);
  });
}

// --- the distant model -----------------------------------------------------------------

/** The Habbillns from afar: the aluminium walls and the bright rail under the roof over the brown frame, boards, logo, portal, bogies. */
export function cdCargoHabbillnsLod(params?: ParamValues): MeshBuilder {
  resolveParams(HABBILLNS_PARAMS, params);
  const z = PANEL + 0.03;
  const hw: Array<readonly [number, number]> = [[0.9, 1.44], [FOOT, z], [SPRING, z], [3.64, 1.27], [4.1, 0.56], [TOP, 0.5]];
  const sides: Array<[number, number, string]> = [[0.9, FOOT, "frame"], [FOOT, SPRING, "alu"], [SPRING, TOP, "aluRoof"]];
  const board = (s: number) => ({ u: (s > 0 ? [-10.85, -8.5] : [8.5, 10.85]) as readonly [number, number], y: [PANEL_Y0, PANEL_Y1] as const, mat: "board", sides: [s], optional: 30 });
  // the logo as one field, its blue thinned by the aluminium between its bands
  const mark: LodPart = { optional: 50, draw: (m) => m.scope("emblem", () => { for (const s of [1, -1]) patch(m, "emblem", s, z + 0.01, 3.3, 5.42, 1.52, 2.94); }) };
  return freightWagonLod({
    palette: { ...BASE, bogie: BASE.bogieFrame!, emblem: { color: "#5668a8", roughness: 0.5 } },
    shells: [wagonBox(0, -PLATE, PLATE, hw, sides, { end: [[0.9, TOP, "endWall"]], roof: "aluRail", sideWindows: [board(1), board(-1)] })],
    parts: [
      mark,
      platesPart(0, "frame", [[-6.73, 0.9], [-5.05, 0.385], [5.05, 0.385], [6.73, 0.9]], 1.31),
      wagonBogies(0, [[-HABBILLNS_BOGIE, WB], [HABBILLNS_BOGIE, WB]], 0.88),
      drawGearLod(0, [[-HEAD, -PLATE], [PLATE, HEAD]], 0.9, 1.2, 1.1, "frame"),
      roofBoxPart(0, "frame", -PORTAL, PORTAL, z + 0.03, z + 0.03, FOOT, SPRING, 40),
    ],
  });
}

/** The design. */
export const CD_CARGO_HABBILLNS: ProceduralDesign = {
  id: "proc-vehicle-cd-cargo-habbillns",
  title: "CD Cargo Habbillns",
  build: cdCargoHabbillns,
  buildLod: cdCargoHabbillnsLod,
  params: HABBILLNS_PARAMS,
  // tare 29.84 t (the load adds in the game); 120 km/h empty, 100 km/h at 22.5 t axle load
  game: { weight: 30, power: 0, maxspeed: 120, accel: null },
  catalog: WAGON_CATALOG,
  references: "cd-cargo-habbillns",
};
