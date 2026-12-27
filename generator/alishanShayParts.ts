// The Alishan Forest Railway's 28-ton Shay No. 25 (alishanShay.ts): its measures, paints and the
// small parts the body and the running gear (alishanShayGear.ts) share.
//
// Lengths are metres d behind the front beam's face, y up from the rail top, z across (+z the
// engine's right, where the machinery is). They come from five photographs of No. 25 whose
// cameras were solved together over the Lima catalogue's wheelbases (50 in a truck, 24 ft 4 in
// over all) and the 762 mm rails (assets/alishan-shay/SOURCES.md; docs/models/recognisable-steam.md).

import { ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { annulus, disc, sidePlate } from "./deSteam01Parts.ts";

export type P3 = readonly [number, number, number];

export const SHAY_NUMBER = "25";

/** The deck's rear beam face; the couplers stand COUPLER ahead of both faces; the model's centre. */
export const REAR = 8.46;
export const COUPLER = 0.3;
export const CENTRE = REAR / 2;
/** Half the deck, its top and the beams' foot. */
export const HALF = 1.0;
export const DECK = 1.21;
export const BEAM_FOOT = 0.82;

const mat = (hex: string, r: number, metal = 0): MaterialSpec => ({ color: hex, roughness: r, ...(metal ? { metallic: metal } : {}) });

/** All black, oily rather than painted; red number plates, the red engine ends of 2023, brass and copper on the engine. */
export const SHAY_PALETTE: Record<string, MaterialSpec> = {
  paint: mat("#2d2e32", 0.42),
  sheet: mat("#35363b", 0.5),
  black: mat("#1a1b1e", 0.7),
  dark: mat("#0c0d0f", 0.95),
  smokebox: mat("#2a2b2f", 0.55),
  door: mat("#35363b", 0.45),
  edge: mat("#404348", 0.5),
  // the engine's cylinders and valve chests, greyer with oil
  chest: mat("#43464b", 0.45),
  roof: mat("#2a2b2e", 0.75),
  // the oil bunker behind the tank, a dusty grey-black
  hopper: mat("#3e4045", 0.6),
  wood: mat("#303134", 0.65),
  shaft: mat("#4a4c50", 0.4, 0.4),
  steel: mat("#7b7e82", 0.4, 0.45),
  tooth: mat("#8a8a86", 0.45, 0.4),
  toothRoot: mat("#26272a", 0.8),
  tyre: mat("#56585b", 0.45, 0.35),
  wheel: mat("#242528", 0.7),
  red: mat("#c0272c", 0.5),
  plate: mat("#c4232a", 0.45),
  white: mat("#f0ece2", 0.5),
  brass: mat("#a5843c", 0.35, 0.4),
  copper: mat("#80553a", 0.4, 0.4),
  hose: mat("#202123", 0.8),
  board: mat("#2c2b2a", 0.85),
  // the cab's window panes
  pane: { color: "#55625f", metallic: 0.2, roughness: 0.15, glass: true },
  lampHead: { color: "#f5f1e2", roughness: 0.2, lamp: { role: "head", lit: "#ffe6a8" } },
};

/** A bolt or rivet head: a low four-sided stud at (d, y, z), standing `h` off its face along the axis `n`. */
export function stud(t: Steam, material: string, d: number, y: number, z: number, n: Vec3, r = 0.016, h = 0.012): void {
  const c: Vec3 = [t.X(d), y, z];
  const u: Vec3 = Math.abs(n[1]) > 0.5 ? [1, 0, 0] : [0, 1, 0];
  const v: Vec3 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const at = (a: number, b: number, q: number): Vec3 => [c[0] + u[0] * a + v[0] * b + n[0] * q, c[1] + u[1] * a + v[1] * b + n[1] * q, c[2] + u[2] * a + v[2] * b + n[2] * q];
  const ring = [at(r, r, 0), at(-r, r, 0), at(-r, -r, 0), at(r, -r, 0)];
  const tip = at(0, 0, h);
  t.m.facets(material, [0, 1, 2, 3].flatMap((k) => [ring[k]!, ring[(k + 1) % 4]!, tip]), n);
}

/** A vertical-axis body turned through the stations [y, radius] about (d, z), closed at the top. */
export function spun(t: Steam, material: string, d: number, z: number, stations: readonly Pt[], n: number, top = true): void {
  const ring = (r: number) => ngon(n, r, 0, t.X(d), z);
  for (let i = 0; i + 1 < stations.length; i++) {
    const [a, b] = [stations[i]!, stations[i + 1]!];
    if (Math.abs(b[0] - a[0]) < 1e-6) continue;
    t.m.loft(material, ring(a[1]), a[0], ring(b[1]), b[0], top && i + 2 === stations.length);
  }
}

/** A cylinder about an axis across the engine (z), turned through the stations [z, radius] at (d, y). */
export function spunZ(t: Steam, material: string, d: number, y: number, stations: readonly Pt[], n: number, caps: boolean): void {
  const ring = (r: number) => ngon(n, r, Math.PI / n, t.X(d), y);
  for (let i = 0; i + 1 < stations.length; i++) {
    const [a, b] = [stations[i]!, stations[i + 1]!];
    t.m.sweep(material, "z", ring(a[1]), a[0], ring(b[1]), b[0], false);
  }
  if (!caps) return;
  const first = stations[0]!, last = stations[stations.length - 1]!;
  const e = Math.sign(last[0] - first[0]);
  for (const [s, k] of [[first, -e], [last, e]] as ReadonlyArray<readonly [Pt, number]>) {
    const r = ring(s[1]);
    const pts: Vec3[] = [];
    for (let i = 1; i + 1 < n; i++) for (const p of [r[0]!, r[i]!, r[i + 1]!]) pts.push([p[0], p[1], s[0]]);
    t.m.facets(material, pts, [0, 0, k]);
  }
}

/** A bent pipe through the points (d, y, z) with mitred bends and closed ends; a thin one is three-sided. */
export function pipe(t: Steam, material: string, pts: readonly P3[], r: number, sides = 6): void {
  const n = r < 0.019 ? 3 : sides;
  const V = pts.map((p): Vec3 => [t.X(p[0]), p[1], p[2]]);
  const unit = (a: Vec3, b: Vec3): Vec3 => {
    const q: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(q[0], q[1], q[2]);
    return [q[0] / l, q[1] / l, q[2] / l];
  };
  const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const first = unit(V[0]!, V[1]!);
  const u = unit([0, 0, 0], cross(first, Math.abs(first[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0]));
  const v = cross(first, u);
  let ring: Vec3[] = [];
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.5) * 2 * Math.PI) / n, [c, s] = [r * Math.cos(a), r * Math.sin(a)];
    ring.push([V[0]![0] + u[0] * c + v[0] * s, V[0]![1] + u[1] * c + v[1] * s, V[0]![2] + u[2] * c + v[2] * s]);
  }
  const lid = (q: readonly Vec3[], normal: Vec3): void => {
    const tris: Vec3[] = [];
    for (let k = 1; k + 1 < n; k++) tris.push(q[0]!, q[k]!, q[k + 1]!);
    t.m.facets(material, tris, normal);
  };
  lid(ring, [-first[0], -first[1], -first[2]]);
  for (let i = 0; i + 1 < V.length; i++) {
    const at = V[i + 1]!, along = unit(V[i]!, at);
    const on = i + 2 < V.length ? unit(at, V[i + 2]!) : along;
    const plane: Vec3 = [along[0] + on[0], along[1] + on[1], along[2] + on[2]];
    const next = ring.map((p): Vec3 => {
      const s = dot([at[0] - p[0], at[1] - p[1], at[2] - p[2]], plane) / dot(along, plane);
      return [p[0] + along[0] * s, p[1] + along[1] * s, p[2] + along[2] * s];
    });
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const mid: Vec3 = [(ring[k]![0] + ring[j]![0]) / 2 - V[i]![0], (ring[k]![1] + ring[j]![1]) / 2 - V[i]![1], (ring[k]![2] + ring[j]![2]) / 2 - V[i]![2]];
      const back = dot(mid, along);
      const out: Vec3 = [mid[0] - along[0] * back, mid[1] - along[1] * back, mid[2] - along[2] * back];
      t.m.facets(material, [ring[k]!, ring[j]!, next[j]!, ring[k]!, next[j]!, next[k]!], out);
    }
    ring = next;
  }
  lid(ring, unit(V[V.length - 2]!, V[V.length - 1]!));
}

/** A short upright cylinder closed at both ends. */
export function peg(t: Steam, material: string, d: number, z: number, y0: number, y1: number, r: number, n: number): void {
  t.cylY(material, d, z, y0, y1, r, n);
  t.m.cap(material, ngon(n, r, 0, t.X(d), z), y0, false);
}

/** The number in white on a flank (side s, face at z) or, with `end`, on an end face at d looking along `end`: (u, y) its centre. */
export function digits(t: Steam, o: { s?: number; end?: number; d: number; y: number; z: number; h: number }): void {
  const w = wordWidth(SHAY_NUMBER, o.h);
  const m = t.m;
  if (o.end) {
    // seen from ahead (+x) the figures run toward -z
    const flip = o.end > 0;
    const tris = letters(SHAY_NUMBER, o.z + (flip ? w / 2 : -w / 2), o.y - o.h / 2, o.h, flip);
    m.facets("white", tris.map(([u, v]): Vec3 => [t.X(o.d), v, u]), [o.end, 0, 0]);
    return;
  }
  const s = o.s ?? 1;
  const tris = letters(SHAY_NUMBER, t.X(o.d) + (s > 0 ? -w / 2 : w / 2), o.y - o.h / 2, o.h, s < 0);
  m.facets("white", tris.map(([u, v]): Vec3 => [u, v, o.z]), [0, 0, s]);
}

/** The square red plate with its white edge on a flank: centre (d, y), half sizes, on the face at |z| = face. */
export function flankPlate(t: Steam, s: number, d: number, y: number, face: number): void {
  t.sideBox("white", s, d - 0.12, d + 0.12, y - 0.135, y + 0.135, face - 0.004, face + 0.01);
  t.sideBox("plate", s, d - 0.105, d + 0.105, y - 0.12, y + 0.12, face, face + 0.014);
  digits(t, { s, d, y, z: s * (face + 0.018), h: 0.15 });
}

/** The round plate on the smokebox door: red, three white rings cut by four gaps, the figures. */
export function roundPlate(t: Steam, d: number, y: number, z: number, r: number): void {
  t.cylX("plate", d, d + 0.018, z, y, r, 20);
  for (const [a, b] of [[1, 0.93], [0.87, 0.81], [0.75, 0.7]] as ReadonlyArray<readonly [number, number]>) annulus(t, "white", d - 0.003, z, y, r * a, r * b, 20, 1);
  // the gaps: red bars over the rings
  const bar = (dz: number, dy: number) => t.box("plate", d - 0.006, d + 0.004, y - dy, y + dy, z - dz, z + dz);
  for (const k of [-1, 1]) {
    t.box("plate", d - 0.006, d + 0.004, y + k * r * 0.85 - r * 0.14, y + k * r * 0.85 + r * 0.14, z - 0.007, z + 0.007);
    t.box("plate", d - 0.006, d + 0.004, y - 0.007, y + 0.007, z + k * r * 0.85 - r * 0.14, z + k * r * 0.85 + r * 0.14);
  }
  bar(r * 0.02, r * 0.02);
  digits(t, { end: 1, d: d - 0.009, y, z, h: r * 0.98 });
}

/** A chain of `n` links hanging from (d, y, z). */
export function chain(t: Steam, d: number, y: number, z: number, n: number): void {
  const [w, h, r] = [0.035, 0.135, 0.012];
  for (let i = 0; i < n; i++) {
    const top = y - i * (h - 0.03);
    // every other link turned a quarter
    const k = i % 2;
    const P = (a: number, v: number): P3 => (k ? [d + a, v, z] : [d, v, z + a]);
    pipe(t, "shaft", [P(-w, top), P(w, top), P(w, top - h), P(-w, top - h), P(-w, top)], r, 4);
  }
}

/** The cast link-and-pin pocket at an end's face `face`, looking along e: a rounded frame round a dark slot, with its head COUPLER out. */
export function pocket(t: Steam, e: number, face: number): void {
  const at = (k: number) => face - e * k;
  const m = t.m;
  m.scope("coupler", () => {
    const o: Pt[] = [[-0.13, 0.4], [0.13, 0.4], [0.175, 0.445], [0.175, 0.625], [0.13, 0.67], [-0.13, 0.67], [-0.175, 0.625], [-0.175, 0.445]];
    const i: Pt[] = [[-0.09, 0.47], [0.09, 0.47], [0.1, 0.48], [0.1, 0.59], [0.09, 0.6], [-0.09, 0.6], [-0.1, 0.59], [-0.1, 0.48]];
    const [a, b] = [t.X(at(COUPLER)), t.X(at(0.16))];
    m.sweep("door", "x", o, a, o, b, false);
    const V = (p: Pt, x: number): Vec3 => [x, p[1], p[0]];
    const rim: Vec3[] = [], bore: Vec3[] = [], back: Vec3[] = [];
    for (let k = 0; k < 8; k++) {
      const j = (k + 1) % 8;
      rim.push(V(o[k]!, a), V(o[j]!, a), V(i[j]!, a), V(o[k]!, a), V(i[j]!, a), V(i[k]!, a));
      const deep = t.X(at(0.18));
      const mid: Vec3 = [0, 0.535 - (i[k]![1] + i[j]![1]) / 2, -(i[k]![0] + i[j]![0]) / 2];
      m.facets("dark", [V(i[k]!, a), V(i[j]!, a), V(i[j]!, deep), V(i[k]!, a), V(i[j]!, deep), V(i[k]!, deep)], mid);
      if (k > 0 && k < 7) back.push(V(i[0]!, deep), V(i[k]!, deep), V(i[k + 1]!, deep));
      if (k > 0 && k < 7) bore.push(V(o[0]!, b), V(o[k]!, b), V(o[k + 1]!, b));
    }
    m.facets("door", rim, [e, 0, 0]);
    m.facets("dark", back, [e, 0, 0]);
    m.facets("door", bore, [-e, 0, 0]);
    // the pin and the shank back to the beam's plate
    t.cylY("shaft", at(0.24), 0, 0.46, 0.72, 0.018, 6);
    t.box("black", at(0.17), at(-0.02), 0.44, 0.63, -0.12, 0.12);
  });
}

/** `n` studs in a ring of radius r about (z, y), facing e at d. */
export function studRing(t: Steam, material: string, d: number, y: number, z: number, r: number, n: number, size: number, e = 1, a0 = 0): void {
  for (let k = 0; k < n; k++) {
    const a = a0 + (k / n) * 2 * Math.PI;
    stud(t, material, d, y + r * Math.sin(a), z + r * Math.cos(a), [e, 0, 0], size, size * 1.4);
  }
}

export { annulus, disc, sidePlate };
