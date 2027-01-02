// Painted skins without layers, for the JNR EF66 (jnrEf66.ts): a surface's facets are cut along the
// edges of its paint, and the pieces are joined so that two neighbours always meet in the same
// vertices. Paint laid proud of a folded surface instead opens a hairline at every fold, and a
// vertex in the middle of a neighbour's edge another one; both shimmer.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";

export type P2 = readonly [number, number];

/** A convex piece of a surface in flat coordinates, the place of a point of it and the way it faces. */
export interface Piece { mat: string; pts: readonly P2[]; place: (p: P2) => Vec3; n: Vec3 }
/** A vertex given from outside (a neighbouring surface's), at its exact place. */
export interface Pin { p: P2; at: Vec3 }
export interface SkinTri { mat: string; at: [Vec3, Vec3, Vec3]; n: Vec3 }

/** Twice the signed area. */
function area2(r: readonly P2[]): number {
  let a = 0;
  for (let i = 0; i < r.length; i++) { const p = r[i]!, q = r[(i + 1) % r.length]!; a += p[0] * q[1] - q[0] * p[1]; }
  return a;
}
const TINY = 1e-8;

/** The part of `pts` on the positive side of `side`, which is linear. */
function half(pts: readonly P2[], side: (p: P2) => number): P2[] {
  const out: P2[] = [];
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k]!, q = pts[(k + 1) % pts.length]!;
    const dp = side(p), dq = side(q);
    if (dp >= 0) out.push(p);
    if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) { const f = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); }
  }
  return out;
}

/** Paints the convex outline `field` into the pieces, cutting those it crosses; level edges cut first, so that the others stay between them. */
export function paintSkin(pieces: readonly Piece[], mat: string, field: readonly P2[]): Piece[] {
  const turn = area2(field) >= 0 ? 1 : -1;
  const edges = field.map((a, i): [P2, P2] => [a, field[(i + 1) % field.length]!]);
  const level = (e: [P2, P2]): boolean => Math.abs(e[0][1] - e[1][1]) < 1e-9;
  const order = [...edges.filter((e) => level(e)), ...edges.filter((e) => !level(e))];
  const out: Piece[] = [];
  for (const piece of pieces) {
    let inside: readonly P2[] = piece.pts;
    const rest: P2[][] = [];
    for (const [a, b] of order) {
      const side = (p: P2): number => turn * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
      const beyond = half(inside, (p) => -side(p));
      if (beyond.length >= 3 && Math.abs(area2(beyond)) > TINY) rest.push(beyond);
      inside = half(inside, side);
      if (inside.length < 3 || Math.abs(area2(inside)) <= TINY) { inside = []; break; }
    }
    if (inside.length === 0) { out.push(piece); continue; }
    out.push({ mat, pts: inside, place: piece.place, n: piece.n });
    for (const r of rest) out.push({ mat: piece.mat, pts: r, place: piece.place, n: piece.n });
  }
  return out;
}

/** The pieces as triangles, every vertex on a piece's edge taken into that edge. */
export function joinSkin(pieces: readonly Piece[], pins: readonly Pin[] = []): SkinTri[] {
  const NEAR = 2e-6;
  const ps: P2[] = [], at: Vec3[] = [];
  const index = (p: P2, place: (p: P2) => Vec3): number => {
    for (let i = 0; i < ps.length; i++) if (Math.abs(ps[i]![0] - p[0]) < NEAR && Math.abs(ps[i]![1] - p[1]) < NEAR) return i;
    ps.push(p);
    at.push(place(p));
    return ps.length - 1;
  };
  for (const pin of pins) index(pin.p, () => pin.at);
  const rings = pieces.map((piece): number[] => {
    const r: number[] = [];
    for (const p of piece.pts) { const i = index(p, piece.place); if (!r.includes(i)) r.push(i); }
    return r;
  });
  const out: SkinTri[] = [];
  for (let k = 0; k < pieces.length; k++) {
    const piece = pieces[k]!, r = rings[k]!;
    if (r.length < 3) continue;
    const ring: number[] = [];
    for (let i = 0; i < r.length; i++) {
      const a = ps[r[i]!]!, b = ps[r[(i + 1) % r.length]!]!;
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      const on: Array<[number, number]> = [];
      for (let j = 0; j < ps.length; j++) {
        const px = ps[j]![0] - a[0], py = ps[j]![1] - a[1], f = (px * dx + py * dy) / len;
        if (f > NEAR && f < len - NEAR && Math.abs(px * dy - py * dx) / len < 2 * NEAR) on.push([f, j]);
      }
      on.sort((x, y) => x[0] - y[0]);
      ring.push(r[i]!, ...on.map((o) => o[1]));
    }
    // ears, the best shaped first; never one that leaves only points of one line
    const shape = (x: readonly number[]): number => Math.abs(area2(x.map((i) => ps[i]!)));
    while (ring.length > 3) {
      let best = -1, score = 0;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[(i + ring.length - 1) % ring.length]!, b = ring[i]!, c = ring[(i + 1) % ring.length]!;
        const ear = shape([a, b, c]);
        if (ear <= TINY / 10 || shape(ring.filter((_, j) => j !== i)) <= TINY / 10) continue;
        const long = Math.max(Math.hypot(ps[a]![0] - ps[c]![0], ps[a]![1] - ps[c]![1]), Math.hypot(ps[a]![0] - ps[b]![0], ps[a]![1] - ps[b]![1]), Math.hypot(ps[b]![0] - ps[c]![0], ps[b]![1] - ps[c]![1]));
        if (ear / (long * long) > score) { score = ear / (long * long); best = i; }
      }
      if (best < 0) throw new Error(`a skin piece in ${piece.mat} has no ear`);
      const n = ring.length;
      out.push({ mat: piece.mat, at: [at[ring[(best + n - 1) % n]!]!, at[ring[best]!]!, at[ring[(best + 1) % n]!]!], n: piece.n });
      ring.splice(best, 1);
    }
    out.push({ mat: piece.mat, at: [at[ring[0]!]!, at[ring[1]!]!, at[ring[2]!]!], n: piece.n });
  }
  return out;
}

export function drawSkin(m: MeshBuilder, skin: readonly SkinTri[]): void {
  for (const t of skin) m.facets(t.mat, [t.at[0], t.at[1], t.at[2]], t.n);
}
