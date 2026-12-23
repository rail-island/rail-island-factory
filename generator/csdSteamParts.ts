// Parts the redrawn CSD steam locomotives share (csd498.ts first; the 475.1, 477.0,
// 556.0, 456.0 and 433.0 have the same fittings): the palette, the dished smokebox
// door with its dogs and white hinge strap, the red star, the cast number plates with
// the large class and small serial figures, the big top headlight and the drum lamps
// on the beam, the white hoop handrails, the ladders up the front, the air
// reservoirs, the round domes, the sand box with its fan of pipes, the winged Skoda
// roundel and the maker's plate.
//
// Every length is in metres in source coordinates (x rearward from the unit's front
// buffer heads, y up from the rail, z to the right); e is +1 for a part facing
// forward, -1 rearward; s is +1 for the right side, -1 for the left. A part draws in
// the scope it is called in and in a scope of its own name. Measured on photographs
// (assets/steam-498-1). See docs/models/recognisable-steam.md.

import { hoop, line, lying, pipe, rounded, sheet, sideText, endText, turned, type Place } from "./fr241pParts.ts";
import { ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { strokeWidth } from "./strokeFont.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });
const metal = (hex: string, r: number, k = 0.35): MaterialSpec => ({ color: hex, metallic: k, roughness: r });

/** The paint every part here uses; a class gives its body colour and replaces what differs. */
export function csdPalette(paint: string, o: Record<string, MaterialSpec> = {}): Record<string, MaterialSpec> {
  return {
    paint: mat(paint, 0.4),
    black: mat("#1d1e21", 0.65),
    // sheet work that catches the light: the apron, frames, straps
    grey: mat("#33363a", 0.6),
    smokebox: mat("#2a2c2f", 0.6),
    door: mat("#26282b", 0.45),
    strap: mat("#3b3e43", 0.5),
    inside: mat("#121315", 0.95),
    frame: mat("#1c1d1f", 0.75),
    wheel: mat("#c02a2b", 0.5),
    // the fluted rods are red between their bright edges
    rodRed: mat("#bd2b2b", 0.45),
    cap: metal("#4a443e", 0.5),
    tyre: metal("#55585b", 0.45),
    rod: metal("#6f6e6a", 0.4),
    steel: metal("#7b7e80", 0.45),
    fitting: metal("#42464b", 0.5),
    headMetal: metal("#5b5a58", 0.6, 0.2),
    chrome: metal("#a9aeb2", 0.3, 0.5),
    brass: metal("#b8893f", 0.4),
    beam: mat("#a3262b", 0.5),
    lining: mat("#d8303a", 0.5),
    white: mat("#e6e6e1", 0.5),
    plate: mat("#cf2a2c", 0.45),
    plateFrame: metal("#b4b6b6", 0.45, 0.3),
    plateText: metal("#e4e3dc", 0.4, 0.2),
    star: mat("#d3331f", 0.45),
    starDark: mat("#a92418", 0.45),
    gilt: metal("#c79a4a", 0.4, 0.4),
    ...o,
  };
}

/** An end face's plane at source x, `off` proud of it toward e: outline points are (z, y). */
export const onEnd = (t: Steam, e: number, x: number, off = 0): Place => ([z, y]) => [t.X(x) + e * off, y, z];

/** A straight grab rail between source points a and b, its two feet reaching back by `foot`. */
export function grabRail(t: Steam, mt: string, a: Vec3, b: Vec3, foot: Vec3, r = 0.016): void {
  const at = (p: Vec3, k = 0): Vec3 => [t.X(p[0] + k * foot[0]), p[1] + k * foot[1], p[2] + k * foot[2]];
  t.m.rod(mt, at(a), at(b), r, 4);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  for (const [p, q] of [[a, b], [b, a]] as const) {
    const c = p.map((v, i) => v + ((q[i]! - v) / l) * r) as Vec3;
    t.m.rod(mt, at(c), at(c, 1), r * 0.8, 4, false);
  }
}

/** The door of a smokebox whose front ring stands at source x about height y. */
export interface SmokeboxDoor {
  x: number;
  y: number;
  /** Radius of the ring the door closes on, and of the door. */
  ring: number;
  r: number;
  /** How far the middle of the door stands ahead of the ring. */
  dish?: number;
  /** Bolts round the ring, dogs round the door's rim. */
  bolts?: number;
  dogs?: number;
  /** Closes the dogs' outer ends too; the 498.1 leaves them open. */
  dogEnds?: boolean;
  /** The grab rail's own place: how far right of the middle, its foot and head about the middle's height. */
  grab?: [number, number, number];
}

/** Source x of the door's skin at radius d from its middle. */
export function doorX(o: SmokeboxDoor, d: number): number {
  const k = Math.min(1, d / o.r);
  return o.x - 0.05 - ((o.dish ?? 0.17) - 0.05) * (1 - k * k);
}

/**
 * The ring with its bolts and the dished door: dogs round the rim, the white C-shaped
 * strap that carries the hinge on the engine's left, a white grab rail on its right.
 */
export function smokeboxDoor(t: Steam, o: SmokeboxDoor): void {
  const m = t.m;
  const { x, y, r, ring } = o;
  const c = (k: number) => ngon(24, k, 0, 0, y);
  m.scope("smokebox ring", () => {
    const rows: Pt[] = [[ring, 0.13], [ring - 0.01, 0], [r - 0.03, 0]];
    for (let i = 0; i + 1 < rows.length; i++) hoop(t, "smokebox", x + rows[i]![1], c(rows[i]![0]), x + rows[i + 1]![1], c(rows[i + 1]![0]));
    const n = o.bolts ?? 18;
    const heads: Vec3[] = [];
    const X = t.X(x);
    const mid = (ring + r) / 2 + 0.03;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      const [by, bz] = [y + mid * Math.sin(a), mid * Math.cos(a)];
      const d = 0.02;
      const q: Vec3[] = [[X - 0.002, by - d, bz - d], [X - 0.002, by - d, bz + d], [X - 0.002, by + d, bz + d], [X - 0.002, by + d, bz - d]];
      for (let k = 0; k < 4; k++) heads.push(q[k]!, q[(k + 1) % 4]!, [X + 0.02, by, bz]);
    }
    if (heads.length > 0) m.facets("strap", heads, [1, 0, 0]);
  });
  m.scope("smokebox door", () => {
    const rows = [1, 0.94, 0.7, 0.35];
    hoop(t, "door", x + 0.01, c(r), doorX(o, r), c(r));
    for (let i = 0; i + 1 < rows.length; i++) hoop(t, "door", doorX(o, rows[i]! * r), c(rows[i]! * r), doorX(o, rows[i + 1]! * r), c(rows[i + 1]! * r), i + 2 === rows.length);
    const at = (z: number, dy: number, off = 0.012): Vec3 => [t.X(doorX(o, Math.hypot(z, dy)) - off), y + dy, z];
    // the hinge strap: a white C, its bar bowed with the door, its feet reaching the hinge rod
    const k = r / 0.8;
    const arm = (p: Pt[]) => m.slab("white", p.map(([z, dy]) => at(z * k, dy * k)), [-0.03, 0, 0]);
    for (const e of [-1, 1]) {
      arm([[-0.6, 0], [-0.72, 0], [-0.68, e * 0.2], [-0.565, e * 0.2]]);
      arm([[-0.565, e * 0.2], [-0.68, e * 0.2], [-0.62, e * 0.33], [-0.49, e * 0.4]]);
      m.slab("white", ([[-0.49, e * 0.4], [-0.62, e * 0.33], [-0.86, e * 0.335], [-0.86, e * 0.4]] as Pt[]).map(([z, dy]): Vec3 => [t.X(doorX(o, 0.7 * k) - 0.02), y + dy * k, z * k]), [-0.03, 0, 0]);
      m.rod("strap", [t.X(x - 0.075), y + e * 0.17 * k, -0.7 * k], [t.X(x - 0.075), y + e * 0.17 * k, -0.93 * k], 0.022, 4);
    }
    m.rod("strap", [t.X(x - 0.05), y - 0.44 * k, -0.86 * k], [t.X(x - 0.05), y + 0.44 * k, -0.86 * k], 0.035, 6);
    // the grab rail
    const [gz, g0, g1] = o.grab ?? [0.67 * k, -0.2 * k, 0.29 * k];
    grabRail(t, "white", [x - 0.14, y + g0, gz], [x - 0.14, y + g1, gz], [0.08, 0, 0], 0.018);
    // the dogs round the rim, but where the hinge is
    const n = o.dogs ?? 11;
    for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 + ((i + 0.5) / n) * Math.PI * 2;
      if (Math.cos(a) < -0.86) continue;
      const P = (rr: number, w: number, off: number): Vec3 => [t.X(x - off), y + rr * Math.sin(a) + w * Math.cos(a), rr * Math.cos(a) - w * Math.sin(a)];
      // a clamp from the ring over the door's rim: its face and three flanks
      const q = [P(r - 0.07, -0.022, 0.085), P(r + 0.07, -0.032, 0.05), P(r + 0.07, 0.032, 0.05), P(r - 0.07, 0.022, 0.085)];
      const low = q.map((v): Vec3 => [v[0] - 0.05, v[1], v[2]]);
      const out = (dy: number, dz: number): Vec3 => [0, dy, dz];
      m.facets("strap", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [1, 0, 0]);
      for (const [i, j, n3] of [[0, 1, out(-Math.cos(a), Math.sin(a))], [2, 3, out(Math.cos(a), -Math.sin(a))], [3, 0, out(-Math.sin(a), -Math.cos(a))], ...(o.dogEnds ? [[1, 2, out(Math.sin(a), Math.cos(a))] as const] : [])] as const) m.facets("strap", [q[i]!, q[j]!, low[j]!, q[i]!, low[j]!, low[i]!], n3);
    }
  });
}

/** The red star, folded along its ridges, in a thin edge (gilt unless `rim` says otherwise): its middle at (x, y, z), radius r to the points. */
export function redStar(t: Steam, e: number, x: number, y: number, z: number, r: number, rim = "gilt"): void {
  const X = t.X(x);
  const P = (k: number, i: number, off: number): Vec3 => { const a = Math.PI / 2 + (i * Math.PI) / 5; const d = (i % 2 ? 0.4 : 1) * r * k; return [X + e * off, y + d * Math.sin(a), z + d * Math.cos(a)]; };
  const tri = (k: number, off: number, peak: number) => Array.from({ length: 10 }, (_, i): Vec3[] => [[X + e * peak, y, z], P(k, i, off), P(k, i + 1, off)]);
  t.m.scope("star", () => {
    t.m.facets(rim, tri(1.09, 0, 0.004).flat(), [e, 0, 0]);
    tri(1, 0.006, 0.05).forEach((f, i) => t.m.facets(i % 2 ? "star" : "starDark", f, [e, 0, 0]));
  });
}

/** A cast number plate, "498.106" as a large 498 and a small 106: on an end (`end`, facing e, middle at z) or a side (`side`, on the plane |z| = z, middle at source x); y is its middle. */
export function csdNumberPlate(t: Steam, on: { end: number; x: number; z?: number } | { side: number; x: number; z: number }, y: number, number: string, o: { w?: number; h?: number } = {}): void {
  const { w = 0.585, h = 0.205 } = o;
  const [big, small] = number.split(".") as [string, string];
  const [a, b] = [{ h: h * 0.66, w: w * 0.142, gap: w * 0.024, k: h * 0.13 }, { h: h * 0.47, w: w * 0.083, gap: w * 0.018, k: h * 0.085 }];
  const [wa, wb] = [strokeWidth(big, a.w, a.gap), strokeWidth(small, b.w, b.gap)];
  const total = wa + w * 0.035 + wb;
  const foot = y - a.h / 2;
  const field = (g: number): Pt[] => rounded(-w / 2 + g, w / 2 - g, y - h / 2 + g, y + h / 2 - g, 0.012, 1);
  t.m.scope("number plate", () => {
    if ("side" in on) {
      const { side: s, x, z } = on;
      const at = (off: number): Place => ([u, v]) => [t.X(x) + u, v, s * (z + off)];
      t.m.slab("plateFrame", field(0).map(at(0.014)), [0, 0, -s * 0.024]);
      sheet(t, "plate", at(0.017), field(0.012), [0, 0, s]);
      // the text runs to the reader's right: rearward on the left side, forward on the right
      const mid = (u: number) => x - s * u;
      sideText(t, "plateText", s, big, mid(-total / 2 + wa / 2), foot, a.h, a.w, a.gap, z + 0.021, a.k);
      sideText(t, "plateText", s, small, mid(total / 2 - wb / 2), foot, b.h, b.w, b.gap, z + 0.021, b.k);
    } else {
      const { end: e, x, z = 0 } = on;
      const at = (off: number): Place => ([u, v]) => [t.X(x) + e * off, v, z + u];
      t.m.slab("plateFrame", field(0).map(at(0.014)), [-e * 0.024, 0, 0]);
      sheet(t, "plate", at(0.017), field(0.012), [e, 0, 0]);
      const mid = (u: number) => z - e * u;
      endText(t, "plateText", e, big, x - e * 0.021, mid(-total / 2 + wa / 2), foot, a.h, a.w, a.gap, a.k);
      endText(t, "plateText", e, small, x - e * 0.021, mid(total / 2 - wb / 2), foot, b.h, b.w, b.gap, b.k);
    }
  });
}

/** Round-headed buffers in tapered red sleeves on a beam whose face stands at source x `face`, the heads at `head`. */
export function roundBuffers(t: Steam, e: number, face: number, head: number, r = 0.215): void {
  const D = Math.abs(face - head);
  const out = (d: number) => face - e * d;
  t.m.scope("buffers", () => {
    for (const z of [-0.875, 0.875]) {
      t.box("beam", face + e * 0.01, out(0.03), 0.89, 1.23, z - 0.17, z + 0.17);
      const c = (k: number, n = 10) => ngon(n, k, 0, z, 1.06);
      hoop(t, "beam", out(0.03), c(0.145), out(D * 0.56), c(0.12), true);
      hoop(t, "black", out(D * 0.56), c(0.085, 6), out(D - 0.06), c(0.085, 6));
      hoop(t, "headMetal", out(D - 0.06), c(r * 0.8, 14), out(D - 0.035), c(r, 14), true);
      hoop(t, "headMetal", out(D - 0.035), c(r, 14), head, c(r * 0.8, 14), true);
    }
  });
}

/** The screw coupling and the brake hose with its tap in the middle of a beam. */
export function couplingAndHose(t: Steam, e: number, face: number): void {
  const m = t.m;
  const out = (d: number) => face - e * d;
  m.scope("coupling", () => {
    t.box("black", face + e * 0.01, out(0.03), 0.95, 1.15, -0.08, 0.08);
    pipe(t, "fitting", [[out(0), 1.06, 0], [out(0.14), 1.04, 0], [out(0.22), 1.1, 0], [out(0.19), 1.17, 0]], 0.04, 4);
    for (const z of [-0.06, 0.06]) m.rod("fitting", [t.X(out(0.17)), 1.08, z], [t.X(out(0.14)), 0.76, z], 0.02, 4);
    m.rod("fitting", [t.X(out(0.14)), 0.77, -0.11], [t.X(out(0.14)), 0.77, 0.11], 0.032, 6);
    m.rod("fitting", [t.X(out(0.14)), 0.78, 0], [t.X(out(0.12)), 0.42, 0], 0.03, 6);
  });
  m.scope("brake hose", () => {
    for (const k of [-1, 1]) {
      const z = k * 0.3;
      pipe(t, "black", [[out(-0.01), 1.0, z], [out(0.1), 1.0, z], [out(0.15), 0.8, z], [out(0.1), 0.55, z + 0.02 * k]], 0.035, 4);
      t.box("rodRed", out(0.02), out(0.05), 1.02, 1.12, z + 0.03, z + 0.05);
    }
  });
}

/** The large headlight over the smokebox door: lens at source x, middle (y, z), radius r; the drum behind it with the lit number windows, on a bracket. */
export function topHeadlight(t: Steam, e: number, x: number, y: number, z = 0, r = 0.2): void {
  const m = t.m;
  m.scope("top headlight", () => {
    const back = (d: number) => x + e * d;
    const c = (k: number) => ngon(14, k, 0, z, y);
    hoop(t, "black", back(0), c(r), back(0.1), c(r));
    hoop(t, "black", back(0.1), c(r), back(0.2), c(r * 0.8));
    hoop(t, "black", back(0.2), c(r * 0.8), back(0.42), c(r * 0.72), true);
    line(t, "strap", onEnd(t, e, x), [e, 0, 0], ngon(14, r * 0.93, 0, z, y) as Pt[], r * 0.15, { closed: true });
    sheet(t, "chrome", onEnd(t, e, x, -0.012), ngon(14, r * 0.88, 0, z, y) as Pt[], [e, 0, 0]);
    sheet(t, "lampHead", onEnd(t, e, x, -0.006), ngon(14, r * 0.74, 0, z, y) as Pt[], [e, 0, 0]);
    // the housing's windows at both sides, their bracket and shelf
    t.box("black", back(0.17), back(0.4), y - r * 0.5, y + r * 0.5, z - r * 0.98, z + r * 0.98);
    for (const s of [-1, 1]) sheet(t, "glass", ([u, v]) => [t.X(u), v, z + s * (r * 0.98 + 0.004)], rounded(Math.min(back(0.2), back(0.37)), Math.max(back(0.2), back(0.37)), y - r * 0.36, y + r * 0.36, 0.01, 1), [0, 0, s]);
    t.box("black", back(0.06), back(0.5), y - r - 0.05, y - r + 0.02, z - 0.15, z + 0.15);
    m.slab("black", [[t.X(back(0.12)), y - r - 0.04, z - 0.09], [t.X(back(0.46)), y - r - 0.04, z - 0.09], [t.X(back(0.46)), y - r - 0.24, z - 0.09]], [0, 0, 0.18]);
  });
}

/** A drum lamp standing on the beam at height `foot`: the lens at source x, its middle at (y, z), a broad ring ("white" on the running engines) round it. */
export function beamLamp(t: Steam, e: number, x: number, y: number, z: number, foot: number, o: { r?: number; ring?: string; body?: string } = {}): void {
  const m = t.m;
  const { r = 0.12, ring = "white", body = "black" } = o;
  m.scope("beam lamp", () => {
    const rows: Pt[] = [[r, x + e * 0.02], [r, x + e * 0.17], [r * 0.7, x + e * 0.2]];
    lying(t, body, z, y, e > 0 ? rows : rows.reverse(), 10);
    line(t, ring, onEnd(t, e, x, -0.004), [e, 0, 0], ngon(12, r * 0.84, 0, z, y) as Pt[], r * 0.32, { closed: true });
    hoop(t, ring, x, ngon(12, r, 0, z, y), x + e * 0.03, ngon(12, r * 1.03, 0, z, y));
    sheet(t, "lampHead", onEnd(t, e, x, -0.001), ngon(10, r * 0.66, 0, z, y) as Pt[], [e, 0, 0]);
    sheet(t, "chrome", onEnd(t, e, x, 0.002), ngon(6, r * 0.24, 0, z, y) as Pt[], [e, 0, 0]);
    pipe(t, "fitting", [[x + e * 0.1, y + r * 0.9, z - 0.05], [x + e * 0.1, y + r + 0.035, z], [x + e * 0.1, y + r * 0.9, z + 0.05]], 0.012, 3);
    for (const s of [-1, 1]) m.slab("fitting", [[t.X(x + e * 0.07), y - r * 0.5, z + s * r * 0.62], [t.X(x + e * 0.07), y - r * 0.5, z + s * r * 0.92], [t.X(x + e * 0.07), foot, z + s * r * 1.0], [t.X(x + e * 0.07), foot, z + s * r * 0.68]], [-e * 0.05, 0, 0]);
  });
}

/** The white hoop handrail at a corner of the front platform: two uprights `w` apart about z, the outer one running down past the platform to `low`. */
export function hoopRail(t: Steam, x: number, z: number, foot: number, top: number, low: number, w = 0.2): void {
  const s = Math.sign(z);
  const [a, b] = [Math.abs(z) - w / 2, Math.abs(z) + w / 2];
  const R = w / 2;
  const arc = [20, 60, 120, 160].map((d): [number, number, number] => { const k = (d * Math.PI) / 180; return [x, top - R + R * Math.sin(k), s * (Math.abs(z) - R * Math.cos(k))]; });
  t.m.scope("hoop rail", () => pipe(t, "white", [[x, foot, s * a], [x, top - R, s * a], ...arc, [x, top - R, s * b], [x, low, s * b], [x + 0.05, low - 0.02, s * (b - 0.02)]], 0.02, 4));
}

/** The ladder on side s between two flat stiles at |z| = z0 and z1, from (x0, y0) up to (x1, y1): `steps` treads. */
export function frontLadder(t: Steam, s: number, o: { x0: number; y0: number; x1: number; y1: number; z0: number; z1: number; steps: number; stile?: string }): void {
  const m = t.m;
  m.scope("front ladder", () => {
    const l = Math.hypot(o.x1 - o.x0, o.y1 - o.y0);
    const [nx, ny] = [(o.y1 - o.y0) / l, -(o.x1 - o.x0) / l];
    const W = 0.055;
    for (const z of [o.z0, o.z1]) m.slab(o.stile ?? "black", ([[o.x0 - nx * W, o.y0], [o.x0 + nx * W, o.y0], [o.x1 + nx * W, o.y1 + ny * W], [o.x1 - nx * W, o.y1 - ny * W]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, s * z]), [0, 0, -s * 0.02]);
    for (let i = 1; i <= o.steps; i++) {
      const k = i / (o.steps + 0.35);
      const [x, y] = [o.x0 + k * (o.x1 - o.x0), o.y0 + k * (o.y1 - o.y0)];
      t.sideBox("strap", s, x - 0.09, x + 0.07, y - 0.012, y + 0.012, o.z0 - 0.018, o.z1 - 0.021);
    }
  });
}

/** An air reservoir slung along the engine: domed ends, two hanger straps up to `hang`. */
export function airReservoir(t: Steam, mt: string, z: number, y: number, r: number, x0: number, x1: number, hang?: number): void {
  t.m.scope("air reservoir", () => {
    lying(t, mt, z, y, [[r * 0.6, x0], [r, x0 + r * 0.4], [r, x1 - r * 0.4], [r * 0.6, x1]], 10);
    if (hang === undefined) return;
    for (const x of [x0 + (x1 - x0) * 0.18, x0 + (x1 - x0) * 0.82]) {
      hoop(t, "fitting", x - 0.025, ngon(10, r + 0.014, Math.PI / 10, z, y), x + 0.025, ngon(10, r + 0.014, Math.PI / 10, z, y));
      t.box("fitting", x - 0.024, x + 0.024, y + r * 0.7, hang, z - 0.05, z + 0.05);
    }
  });
}

/** A low round dome: a flared skirt from `foot` (inside the boiler), a short wall and a flat crown at `top`. */
export function roundDome(t: Steam, mt: string, x: number, foot: number, top: number, r: number): void {
  const h = top - foot;
  turned(t, mt, x, 0, [[r * 1.04, foot - r * 0.4], [r * 0.95, foot + h * 0.34], [r * 0.9, foot + h * 0.62], [r * 0.7, foot + h * 0.9], [r * 0.2, top]], 14);
}

/**
 * The angular sand box astride the boiler, x0 to x1, with a fan of sand pipes down
 * each flank to the running board: `feet` are the pipes' source x at height `down`,
 * `skin(x, y)` the boiler's half width there.
 */
export function sandBox(t: Steam, mt: string, o: { x0: number; x1: number; foot: number; top: number; half: number; feet: readonly number[]; down: number; skin: (x: number, y: number) => number; pipe?: string }): void {
  const m = t.m;
  const { x0, x1, foot, top, half } = o;
  const h = top - foot;
  m.scope("sand box", () => {
    const sec = (k: number, u: number): Pt[] => [[half * u, foot], [half * u, foot + h * 0.62 * k], [half * 0.78 * u, foot + h * 0.9 * k], [half * 0.5 * u, foot + h * k], [-half * 0.5 * u, foot + h * k], [-half * 0.78 * u, foot + h * 0.9 * k], [-half * u, foot + h * 0.62 * k], [-half * u, foot]];
    hoop(t, mt, x0, sec(0.7, 0.9), x0 + 0.17, sec(1, 1), true);
    hoop(t, mt, x0 + 0.17, sec(1, 1), x1 - 0.17, sec(1, 1));
    hoop(t, mt, x1 - 0.17, sec(1, 1), x1, sec(0.7, 0.9), true);
    const mid = (x0 + x1) / 2;
    t.box("fitting", mid - 0.27, mid + 0.27, top - 0.01, top + 0.022, -half * 0.42, half * 0.42);
  });
  m.scope("sand pipes", () => {
    const mid = (x0 + x1) / 2;
    for (const s of [-1, 1]) {
      const n = o.feet.length;
      t.sideBox("fitting", s, mid - 0.24, mid + 0.24, foot + h * 0.1, foot + h * 0.4, half - 0.02, half + 0.05);
      o.feet.forEach((fx, i) => {
        const a = mid + ((i - (n - 1) / 2) / n) * 0.4;
        const run: Array<[number, number, number]> = [[a, foot + h * 0.2, s * (half + 0.03)]];
        const y0 = foot - 0.08;
        for (const k of [0.04, 0.4, 0.72, 1]) {
          const y = y0 + (o.down - y0) * k;
          const x = a + (fx - a) * k;
          run.push([x, y, s * (o.skin(x, y) + 0.035)]);
        }
        pipe(t, o.pipe ?? mt, run, 0.032, 3);
      });
    }
  });
}

/** Skoda's winged arrow in a roundel on side s, its beak forward: on the plane |z| = z about (x, y), radius r; `metalMat` its rim and wing. */
export function skodaRoundel(t: Steam, s: number, x: number, y: number, z: number, r: number, metalMat = "plateFrame"): void {
  const at = (off: number): Place => ([u, v]) => [t.X(x - u * r), y + v * r, s * (z + off)];
  const put = (mt: string, off: number, o: readonly Pt[]) => sheet(t, mt, at(off), o, [0, 0, s]);
  t.m.scope("roundel", () => {
    const rim = ngon(16, 1, 0, 0, 0) as Pt[];
    t.m.slab(metalMat, rim.map(at(0.012)), [0, 0, -s * 0.03]);
    put("plate", 0.016, ngon(16, 0.8, 0, 0, 0) as Pt[]);
    // the wing, its feathers cut by two red strokes, the body with the eye, the shaft
    put(metalMat, 0.02, [[0.28, 0.74], [-0.25, 0.75], [-0.62, 0.48], [-0.78, 0.12], [-0.45, 0.02], [-0.3, -0.26], [0.44, -0.24], [0.42, 0.3]]);
    put(metalMat, 0.02, [[0.74, -0.24], [0.44, -0.24], [-0.3, -0.26], [-0.7, -0.32], [-0.62, -0.5], [-0.2, -0.36], [0.35, -0.36], [0.6, -0.5]]);
    put("plate", 0.024, ngon(8, 0.1, 0, 0.2, -0.08) as Pt[]);
    line(t, "plate", at(0.024), [0, 0, s], [[-0.1, 0.42], [-0.3, 0.66]], 0.05);
    line(t, "plate", at(0.024), [0, 0, s], [[-0.3, 0.2], [-0.64, 0.42]], 0.05);
  });
}

/** The maker's red plate in its hinged steel frame on the plane |z| = z of side s, its middle at (x, y). */
export function makersPlate(t: Steam, s: number, x: number, y: number, z: number, w: number, h: number): void {
  const at = (off: number): Place => ([u, v]) => [t.X(x) + u, y + v, s * (z + off)];
  t.m.scope("maker's plate", () => {
    t.m.slab("steel", rounded(-w / 2, w / 2, -h / 2, h / 2, 0.02, 1).map(at(0.012)), [0, 0, -s * 0.03]);
    const [a, b] = [w * 0.355, h * 0.27];
    sheet(t, "plate", at(0.016), [[-a, -b - h * 0.02], [a, -b - h * 0.02], [a, b - h * 0.02], [-a, b - h * 0.02]], [0, 0, s]);
    // the maker's name, too small to read: a bar a letter group
    for (const [u, v] of [[-a * 0.85, -a * 0.1], [a * 0.06, a * 0.85]]) line(t, "plateText", at(0.02), [0, 0, s], [[u!, h * 0.12], [v!, h * 0.12]], h * 0.1);
    line(t, "plateText", at(0.02), [0, 0, s], [[-a * 0.4, -h * 0.03], [a * 0.4, -h * 0.03]], h * 0.03);
    line(t, "plateText", at(0.02), [0, 0, s], [[-a * 0.85, -h * 0.2], [a * 0.85, -h * 0.2]], h * 0.03);
  });
}

/** The turbo generator beside the smokebox: a round casing with a narrower dynamo behind it. */
export function turboGenerator(t: Steam, x: number, y: number, z: number, r = 0.14): void {
  t.m.scope("turbo generator", () => lying(t, "black", z, y, [[r * 0.4, x], [r * 0.85, x + 0.03], [r, x + 0.08], [r, x + 0.2], [r * 0.72, x + 0.22], [r * 0.72, x + 0.48], [r * 0.4, x + 0.5]], 8));
}

/** A small red hand wheel on side s, the plane |z| = z. */
export function handWheel(t: Steam, s: number, x: number, y: number, z: number, r = 0.07): void {
  const at: Place = ([u, v]) => [t.X(x) + u, y + v, s * z];
  line(t, "rodRed", at, [0, 0, s], ngon(10, r, 0, 0, 0) as Pt[], r * 0.3, { closed: true });
  line(t, "rodRed", at, [0, 0, s], [[-r, 0], [r, 0]], r * 0.25);
  t.m.rod("fitting", [t.X(x), y, s * (z - 0.25)], [t.X(x), y, s * (z - 0.004)], 0.014, 4);
}

// --- parts of the freight engines (csd556.ts) and of the tender behind them ---------------------

/** Wide flat-sided buffers with rounded corners on a beam whose face stands at source x `face`, the heads at `head`: a stepped black sleeve, the head's worn round middle. */
export function wideBuffers(t: Steam, e: number, face: number, head: number, o: { w?: number; h?: number; y?: number; sleeve?: string } = {}): void {
  const { w = 0.45, h = 0.355, y = 1.055, sleeve = "black" } = o;
  const D = Math.abs(face - head);
  const out = (d: number) => face - e * d;
  t.m.scope("buffers", () => {
    for (const z of [-0.875, 0.875]) {
      t.box(sleeve, face + e * 0.01, out(0.035), y - 0.16, y + 0.16, z - 0.17, z + 0.17);
      const c = (k: number, n = 10) => ngon(n, k, 0, z, y);
      hoop(t, sleeve, out(0.035), c(0.135), out(D * 0.55), c(0.115));
      sheet(t, sleeve, onEnd(t, e, out(D * 0.55)), c(0.115).map(([u, v]): Pt => [u, v]), [e, 0, 0]);
      hoop(t, "black", out(D * 0.55), c(0.08, 6), out(D - 0.07), c(0.08, 6));
      // [z, y] rings: a rectangle whose corners are cut twice, its face a little crowned
      const plate = (k: number): Pt[] => {
        const [a, b, q] = [(w / 2) * k, (h / 2) * k, 0.09 * k];
        const one: Pt[] = [[a, b - q], [a - q * 0.3, b - q * 0.3], [a - q, b]];
        const up: Pt[] = [...one, ...one.map(([u, v]): Pt => [-u, v]).reverse()];
        return [...up, ...up.map(([u, v]): Pt => [-u, -v])].map(([u, v]): Pt => [z + u, y + v]);
      };
      hoop(t, "headMetal", out(D - 0.075), plate(0.93), out(D - 0.03), plate(1));
      hoop(t, "headMetal", out(D - 0.03), plate(1), head, plate(0.86));
      sheet(t, "headMetal", onEnd(t, e, out(D - 0.075)), plate(0.93), [-e, 0, 0]);
      sheet(t, "headMetal", onEnd(t, e, head), plate(0.86), [e, 0, 0]);
      sheet(t, "steel", onEnd(t, e, head, 0.003), ngon(12, h * 0.3, 0, z, y) as Pt[], [e, 0, 0]);
    }
  });
}

/** The railwaymen's winged emblem, gilt, on a face looking along e at source x `at(z)`: `w` across the wings about (y, z). */
export function wingedEmblem(t: Steam, e: number, at: (z: number) => number, y: number, z: number, w: number): void {
  const P: Place = ([u, v]) => [t.X(at(z + u * w)) + e * 0.012, y + v * w, z + u * w];
  t.m.scope("winged emblem", () => {
    for (const s of [-1, 1]) sheet(t, "gilt", P, ([[0, -0.03], [0.1, 0.05], [0.5, 0.13], [0.42, -0.05], [0.2, -0.13], [0, -0.3]] as Pt[]).map(([u, v]): Pt => [s * u, v]), [e, 0, 0]);
  });
}

/** An air reservoir lying across the engine, its domed end seen from the side: middle at source x and y, reaching |z| = `half`. */
export function crossReservoir(t: Steam, mt: string, x: number, y: number, r: number, half: number): void {
  t.m.scope("cross reservoir", () => {
    const c = (k: number) => ngon(12, k, 0, t.X(x), y);
    t.m.sweep(mt, "z", c(r), -half + 0.07, c(r), half - 0.07, false);
    for (const s of [-1, 1]) t.m.sweep(mt, "z", c(r), s * (half - 0.07), c(r * 0.72), s * half, false);
    for (const s of [-1, 1]) sheet(t, mt, ([u, v]) => [u, v, s * half], c(r * 0.72).map(([u, v]): Pt => [u, v]), [0, 0, s]);
  });
}
