// A full tree for a picture (docs/models/leaf-cards.md, "Pictures"): its design's own GLB
// holds the leaf cards as bare quads, which a consumer draws with the twig on them. The
// thumbnail renderer knows no textures, so here every card is replaced by the twig's own
// triangles, laid over it: the same leaves, as geometry. For rendering only -- far too many
// triangles for a model, and nothing exported holds it.

import type { ParamValues } from "./design.ts";
import { treeCards, type TreeCards } from "./treeCards.ts";
import { treeModelOf, treeOptions, treeParts, SPECIES, TREE_COLORS } from "./trees.ts";
import { twigPicture, type TwigPicture } from "./treeTwigs.ts";

type P3 = [number, number, number];
/** A twig's corner on a card: u, v (0..1), depth, and its colour multiplier. */
type Point = number[];
interface Soup { position: number[]; normal: number[]; color: number[] }

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** The part of a convex polygon where `side * (p[axis] - limit) >= 0`. */
function clip(poly: Point[], axis: number, limit: number, side: number): Point[] {
  const out: Point[] = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]!, a = side * (p[axis]! - limit), b = side * (q[axis]! - limit);
    if (a >= 0) out.push(p);
    if (a * b < 0) out.push(p.map((v, k) => lerp(v, q[k]!, a / (a - b))));
  });
  return out;
}

/** The card's leaves: the twig's triangles inside the card's stretch of the picture, laid on its four corners. */
function dress({ foliage: f }: TreeCards, twig: TwigPicture): Soup {
  const out: Soup = { position: [], normal: [], color: [] };
  const points: Point[] = Array.from({ length: twig.position.length / 3 }, (_, i) =>
    [(twig.position[i * 3]! + 1) / 2, (twig.position[i * 3 + 1]! + 1) / 2, twig.position[i * 3 + 2]!, ...twig.color.slice(i * 3, i * 3 + 3)]);
  // a card is two triangles, a b c and c b d (cardFoliage.ts CardFoliage.quad)
  for (let q = 0; q < f.position.length / 3; q += 6) {
    const corners = [q, q + 1, q + 2, q + 5], [a, b, c] = corners as [number, number, number, number];
    const u0 = f.uv[a * 2]!, u1 = f.uv[b * 2]!, v0 = f.uv[a * 2 + 1]!, v1 = f.uv[c * 2 + 1]!;
    if (u0 === u1 || v0 === v1) continue;
    const at = (list: number[], u: number, v: number): P3 => [0, 1, 2].map((k) => {
      const [A, B, C, D] = corners.map((i) => list[i * 3 + k]!) as [number, number, number, number];
      return lerp(lerp(A, B, u), lerp(C, D, u), v);
    }) as P3;
    const e1 = [0, 1, 2].map((k) => f.position[b * 3 + k]! - f.position[a * 3 + k]!), e2 = [0, 1, 2].map((k) => f.position[c * 3 + k]! - f.position[a * 3 + k]!);
    const face = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!], size = Math.sqrt(Math.hypot(...face)) || 1;
    for (let i = 0; i < points.length; i += 3) {
      let poly = points.slice(i, i + 3);
      for (const [axis, lo, hi] of [[0, Math.min(u0, u1), Math.max(u0, u1)], [1, Math.min(v0, v1), Math.max(v0, v1)]] as const)
        poly = clip(clip(poly, axis, lo, 1), axis, hi, -1);
      for (let k = 1; k + 1 < poly.length; k++)
        for (const p of [poly[0]!, poly[k]!, poly[k + 1]!]) {
          const u = (p[0]! - u0) / (u1 - u0), v = (p[1]! - v0) / (v1 - v0);
          // the leaves of one twig lie over each other: a hair of its depth keeps them apart
          out.position.push(...at(f.position, u, v).map((x, j) => x + (face[j]! / size) * 0.03 * p[2]!));
          out.normal.push(...at(f.normal, u, v));
          out.color.push(...at(f.color, u, v).map((x, j) => x * p[3 + j]!));
        }
    }
  }
  return out;
}

const linear = (hex: string): P3 => [1, 3, 5].map((i) => {
  const x = parseInt(hex.slice(i, i + 2), 16) / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
}) as P3;

/** Two materials of triangles as a GLB, with the normals they are given (MeshBuilder's are each face's own). */
function glbOf(parts: ReadonlyArray<{ name: string; color: string; soup: Soup }>): Uint8Array {
  const chunks: Buffer[] = [], accessors: unknown[] = [], bufferViews: unknown[] = [];
  let length = 0;
  const accessor = (data: number[]): number => {
    const bytes = Buffer.from(new Float32Array(data).buffer);
    bufferViews.push({ buffer: 0, byteOffset: length, byteLength: bytes.length });
    accessors.push({ bufferView: bufferViews.length - 1, componentType: 5126, count: data.length / 3, type: "VEC3" });
    chunks.push(bytes);
    length += bytes.length;
    return accessors.length - 1;
  };
  const primitives = parts.map(({ soup }, material) => ({
    attributes: { POSITION: accessor(soup.position), NORMAL: accessor(soup.normal), COLOR_0: accessor(soup.color) }, material,
  }));
  const json = {
    asset: { version: "2.0" }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives }],
    materials: parts.map(({ name, color }) => ({ name, doubleSided: true, pbrMetallicRoughness: { baseColorFactor: [...linear(color), 1], metallicFactor: 0, roughnessFactor: 1 } })),
    accessors, bufferViews, buffers: [{ byteLength: length }],
  };
  const text = Buffer.from(JSON.stringify(json)), padded = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]);
  const head = (words: number[]) => { const b = Buffer.alloc(words.length * 4); words.forEach((w, i) => b.writeUInt32LE(w, i * 4)); return b; };
  return new Uint8Array(Buffer.concat([
    head([0x46546c67, 2, 12 + 8 + padded.length + 8 + length]), head([padded.length, 0x4e4f534a]), padded, head([length, 0x004e4942]), ...chunks,
  ]));
}

/** A tree design's full tree with its leaves drawn out, as GLB bytes for a renderer; null for any other design, and for a tree without leaves. */
export function leafyGlb(id: string, params?: ParamValues): Uint8Array | null {
  const wanted = id === treeModelOf("autumnlarch").id && params?.season === "autumn" ? "autumnlarch" : SPECIES.find((s) => s !== "autumnlarch" && treeModelOf(s).id === id);
  const cards = wanted ? treeCards(wanted, params) : null;
  if (!wanted || !cards) return null;
  const wood: Soup = { position: [], normal: [], color: [] };
  for (const g of treeParts(wanted, "high", treeOptions(wanted, params)).trunk) {
    wood.position.push(...g.pos);
    wood.color.push(...g.col!);
    for (let i = 0; i < g.pos.length; i += 9) {
      const p = g.pos, e = [3, 4, 5].map((k) => p[i + k]! - p[i + k - 3]!), f = [6, 7, 8].map((k) => p[i + k]! - p[i + k - 6]!);
      const n = [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!], l = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) wood.normal.push(n[0]! / l, n[1]! / l, n[2]! / l);
    }
  }
  const colors = TREE_COLORS[wanted];
  return glbOf([{ name: "trunk", color: colors.trunk, soup: wood }, { name: "foliage", color: colors.foliage, soup: dress(cards, twigPicture(cards.twig)) }]);
}
