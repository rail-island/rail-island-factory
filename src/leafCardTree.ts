// A full tree on the site (docs/models/leaf-cards.md): the design's own wood under the
// cards of export/tree-cards.js, with the twig on them rasterised here.
// The game draws the same data with its own material (wind, light through the leaves); this
// one is just enough to judge the shape and the pictures.

import { BufferAttribute, BufferGeometry, DataTexture, DoubleSide, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, RGBAFormat, SRGBColorSpace, type Object3D } from "three";
import type { TreeCards } from "../generator/treeCards";
import type { TwigPicture } from "../generator/treeTwigs";

/** What export/tree-cards.js exports (generator/treeCardsExport.ts). */
export interface TreeCardsModule {
  CARD_SPECIES: string[];
  TWIG_NAMES: string[];
  treeCards(species: string, values?: Record<string, string>): TreeCards | null;
  speciesOf(id: string, values?: Record<string, string>): string | undefined;
  twigPicture(name: string): TwigPicture;
}

const SIZE = 512;
/** Samples a pixel, along each side. */
const SUPER = 2;

const srgb = (x: number): number => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);

/**
 * A twig as RGBA bytes, row 0 at the foot of the card: the colour multipliers halved (so
 * they may reach 2) and sRGB-encoded, alpha the coverage. Where nothing is drawn the
 * colour is the picture's mean, so no dark edge bleeds in at the small mips.
 */
export function rasterTwig({ position, color }: TwigPicture, size = SIZE): Uint8Array<ArrayBuffer> {
  const n = size * SUPER, depth = new Float32Array(n * n).fill(-Infinity), rgb = new Float32Array(n * n * 3);
  const at = (i: number): [number, number, number] => [((position[i * 3]! + 1) / 2) * n, ((position[i * 3 + 1]! + 1) / 2) * n, position[i * 3 + 2]!];
  for (let i = 0; i < position.length / 3; i += 3) {
    const a = at(i), b = at(i + 1), c = at(i + 2), area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(area) < 1e-9) continue;
    const span = (k: 0 | 1): [number, number] => [Math.max(0, Math.floor(Math.min(a[k], b[k], c[k]))), Math.min(n - 1, Math.ceil(Math.max(a[k], b[k], c[k])))];
    const [x0, x1] = span(0), [y0, y1] = span(1);
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        const v = ((px - a[0]) * (c[1] - a[1]) - (py - a[1]) * (c[0] - a[0])) / area, w = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / area, u = 1 - v - w;
        if (u < 0 || v < 0 || w < 0) continue;
        const z = u * a[2] + v * b[2] + w * c[2], p = y * n + x;
        if (z <= depth[p]!) continue;
        depth[p] = z;
        for (let k = 0; k < 3; k++) rgb[p * 3 + k] = u * color[i * 3 + k]! + v * color[i * 3 + 3 + k]! + w * color[i * 3 + 6 + k]!;
      }
  }
  const out = new Uint8Array(size * size * 4), sum = [0, 0, 0, 0], cell = [0, 0, 0, 0];
  const write = (p: number, from: number[], hits: number) => {
    for (let k = 0; k < 3; k++) out[p * 4 + k] = Math.round(255 * srgb(Math.min(1, Math.max(0, from[k]! / hits / 2))));
  };
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      cell.fill(0);
      for (let s = 0; s < SUPER * SUPER; s++) {
        const p = (y * SUPER + Math.floor(s / SUPER)) * n + x * SUPER + (s % SUPER);
        if (depth[p] === -Infinity) continue;
        for (let k = 0; k < 3; k++) cell[k]! += rgb[p * 3 + k]!;
        cell[3]!++;
      }
      if (!cell[3]) continue;
      write(y * size + x, cell, cell[3]!);
      out[(y * size + x) * 4 + 3] = Math.round((255 * cell[3]!) / (SUPER * SUPER));
      for (let k = 0; k < 4; k++) sum[k]! += cell[k]!;
    }
  for (let p = 0; p < size * size; p++) if (!out[p * 4 + 3]) write(p, sum, sum[3] || 1);
  return out;
}

const pictures = new Map<string, Uint8Array<ArrayBuffer>>();

function cardMaterial(color: MeshStandardMaterial["color"], pixels: Uint8Array<ArrayBuffer>): MeshStandardMaterial {
  const map = new DataTexture(pixels, SIZE, SIZE, RGBAFormat);
  map.colorSpace = SRGBColorSpace;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  const m = new MeshStandardMaterial({ color: color, roughness: 1, vertexColors: true, map, alphaTest: 0.4, side: DoubleSide });
  m.name = "foliage";
  // both faces take the crown's outward normal, so the crown shades as one mass
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;");
  };
  m.customProgramCacheKey = () => "leaf-cards";
  m.addEventListener("dispose", () => map.dispose());
  return m;
}

const geometry = (parts: { position: number[]; normal: number[]; color: number[]; uv?: number[] }): BufferGeometry => {
  const g = new BufferGeometry();
  for (const [name, size] of [["position", 3], ["normal", 3], ["color", 3], ["uv", 2]] as const)
    if (parts[name]) g.setAttribute(name, new BufferAttribute(new Float32Array(parts[name]!), size));
  return g;
};

/** The picture holds its colours halved (rasterTwig), so the cards' own are doubled: a material's may not pass 1 in a downloaded GLB. */
const doubled = (cards: TreeCards["foliage"]): TreeCards["foliage"] => ({ ...cards, color: cards.color.map((v) => v * 2) });

/** `full`, the design's full tree, with leaves on its bare cards; as it is for a species without. */
export function leafCardTree(full: Object3D, module: TreeCardsModule, id: string, params: Record<string, string>): Object3D {
  const species = module.speciesOf(id, params);
  const cards = species ? module.treeCards(species, params) : null;
  if (!cards) return full;
  const mesh = (name: string): Mesh => {
    let found: Mesh | undefined;
    full.traverse((o) => { if ((o as Mesh).isMesh && ((o as Mesh).material as MeshStandardMaterial).name === name) found = o as Mesh; });
    if (!found) throw new Error(`${id}: no ${name} mesh`);
    return found;
  };
  const trunk = mesh("trunk"), foliage = mesh("foliage"), leaves = foliage.material as MeshStandardMaterial;
  if (!pictures.has(cards.twig)) pictures.set(cards.twig, rasterTwig(module.twigPicture(cards.twig)));
  const group = new Group();
  group.name = full.name;
  Object.assign(group.userData, full.userData);
  group.add(trunk, new Mesh(geometry(doubled(cards.foliage)), cardMaterial(leaves.color, pictures.get(cards.twig)!)));
  foliage.geometry.dispose();
  leaves.dispose();
  return group;
}
