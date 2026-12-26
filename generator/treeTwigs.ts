// The twigs the leaf cards show (docs/models/leaf-cards.md): each drawn as geometry in
// the XY plane from its root (y -1) to its tip (y 1), nearest the viewer at the largest z.
// Whoever draws the cards renders a twig once into the cards' picture. Colours are
// multipliers round 1 of the card's own vertex colour.
//
// No `node:` imports: bundled into export/tree-cards.js (treeCardsExport.ts).

import { random } from "./treeKit.ts";
import { Vec } from "./treeVec.ts";

/** The twigs there are; several species may wear one. */
export type TwigName = "oak" | "leafy" | "willow" | "spruce" | "pine" | "pinespray" | "larch" | "frond";
export const TWIG_NAMES: readonly TwigName[] = ["oak", "leafy", "willow", "spruce", "pine", "pinespray", "larch", "frond"];

/** A picture's triangles: x, y, z and a colour multiplier per corner. */
export interface TwigPicture { position: number[]; color: number[] }

/** A pointed leaf along +Z with a raised midrib: two flat halves meeting on it. */
function blade(length: number, width: number): Vec[] {
  const base = new Vec(), tip = new Vec(0, 0, length), rib = new Vec(0, length * 0.07, length * 0.5);
  const left = new Vec(-width / 2, -length * 0.08, length * 0.4), right = new Vec(width / 2, -length * 0.08, length * 0.4);
  return [base, rib, left, left, rib, tip, tip, rib, right, right, rib, base];
}

type Rgb = readonly [number, number, number];
const X = /* @__PURE__ */ new Vec(1, 0, 0), Z = /* @__PURE__ */ new Vec(0, 0, 1);
const WOOD: Rgb = [0.55, 0.32, 0.2];

class Picture {
  private pos: number[] = [];
  private col: number[] = [];
  /** A leaf pointing `angle` from up, tilted out of the picture and rolled about its own stem. */
  leaf(at: Vec, z: number, angle: number, tilt: number, roll: number, length: number, width: number, tone: number, warm: number): void {
    // the corners are shared between triangles: move copies
    const pts = blade(length, width).map((p) => p.clone().applyAxisAngle(Z, roll).applyAxisAngle(X, tilt).applyAxisAngle(Z, angle).add(new Vec(at.x, at.y, z)));
    const n = new Vec();
    for (let i = 0; i < pts.length; i += 3) {
      const [a, b, c] = [pts[i]!, pts[i + 1]!, pts[i + 2]!];
      n.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
      if (n.z < 0) n.multiplyScalar(-1);
      const l = tone * (0.72 + 0.3 * n.z + 0.22 * n.x + 0.18 * n.y);
      for (const p of [a, b, c]) this.corner(p, [l * (1 + warm), l, l * (1 - warm)]);
    }
  }
  /** A leaf lying in the picture, pointing `angle` from up, at depth `z`. */
  flat(at: Vec, z: number, angle: number, length: number, width: number, tone: number, warm: number): void {
    this.leaf(at, z, angle, -Math.PI / 2, 0, length, width, tone, warm);
  }
  rod(a: Vec, b: Vec, r0: number, r1: number, col: Rgb): void {
    const d = b.clone().sub(a).normalize(), s = new Vec(-d.y, d.x, 0);
    const q = [a.clone().addScaledVector(s, r0), a.clone().addScaledVector(s, -r0), b.clone().addScaledVector(s, r1), b.clone().addScaledVector(s, -r1)];
    for (const i of [0, 1, 2, 2, 1, 3]) this.corner(q[i]!, col);
  }
  private corner(p: Vec, col: Rgb): void {
    this.pos.push(p.x, p.y, p.z);
    this.col.push(...col);
  }
  build(): TwigPicture {
    // Nothing may leave the frame: a leaf cut by the card's edge shows as a straight line.
    let reach = 1;
    for (let i = 0; i < this.pos.length; i += 3) reach = Math.max(reach, Math.abs(this.pos[i]!), Math.abs(this.pos[i + 1]!));
    return { position: this.pos.map((v, i) => (i % 3 === 2 ? v : v / reach)), color: this.col };
  }
}
const heading = (from: Vec, angle: number, length: number) => from.clone().add(new Vec(-Math.sin(angle) * length, Math.cos(angle) * length, 0));
const angleOf = (a: Vec, b: Vec) => Math.atan2(-(b.x - a.x), b.y - a.y);

type Broadleaf = { seed: number; side: readonly (readonly [t: number, angle: number, length: number])[]; leaves: [stem: number, side: number]; length: [base: number, range: number]; width: number; swing: [base: number, range: number] };

/** A forking twig of broad leaves: the oak's, the small leaves', the willow's. */
function broadleafTwig(o: Broadleaf): TwigPicture {
  const out = new Picture(), rng = random(o.seed), root = new Vec(0, -0.98, -0.3);
  const twigs: [Vec, Vec][] = [[root, new Vec(0.02, 0.5, 0)]];
  for (const [t, a, l] of o.side) {
    const from = root.clone().lerp(twigs[0]![1], t);
    twigs.push([from, heading(from, a, l)]);
  }
  for (const [a, b] of twigs) out.rod(a, b, 0.022, 0.008, WOOD);
  twigs.forEach(([a, b], i) => {
    const n = o.leaves[i ? 1 : 0]!, dir = angleOf(a, b);
    for (let k = 0; k < n; k++) {
      const start = i ? 0.25 : 0.3, t = start + (k / (n - 1)) * (1 - start), last = k === n - 1;
      const swing = last ? 0 : (k % 2 ? 1 : -1) * (o.swing[0] + rng() * o.swing[1]);
      const at = a.clone().lerp(b, t), length = (o.length[0] + rng() * o.length[1]) * (last ? 1.05 : 1), tone = 0.62 + 0.45 * t + (rng() - 0.5) * 0.3;
      out.leaf(at, rng() * 0.6, dir + swing, -Math.PI / 2 + (rng() - 0.5) * 0.7, (rng() - 0.5) * 0.9, length, length * o.width, tone, (rng() - 0.45) * 0.16);
    }
  });
  return out.build();
}

/** The spruce's flat spray: a dense comb of short needles on every shoot. */
function spruceTwig(): TwigPicture {
  const out = new Picture(), rng = random(9);
  const twig = (a: Vec, b: Vec, needle: number, tone: number) => {
    out.rod(a, b, 0.016, 0.006, [1.1, 0.5, 0.45]);
    const d = b.clone().sub(a), dir = angleOf(a, b), n = Math.round(d.length() * 52);
    for (let k = 0; k <= n; k++)
      for (const side of [-1, 1, 0]) {
        const t = k / n, at = a.clone().lerp(b, t), length = needle * (0.8 + rng() * 0.4) * (1 - 0.35 * t);
        const swing = side * (0.75 - 0.3 * t + rng() * 0.25) + (side ? 0 : (rng() - 0.5) * 0.6);
        out.flat(at, rng() * 0.1 + t * 0.05, dir + swing, length, 0.03, (tone + 0.55 * t) * (0.8 + rng() * 0.4), (rng() - 0.5) * 0.12);
      }
  };
  const inside = (p: Vec) => p.set(Math.max(-0.92, Math.min(0.92, p.x)), Math.min(0.9, p.y), p.z);
  const root = new Vec(0, -1, 0), tip = new Vec(0, 0.86, 0);
  twig(root, tip, 0.15, 0.6);
  for (let k = 0; k < 14; k++) {
    const t = 0.08 + k * 0.062, side = k % 2 ? 1 : -1, a = side * (0.95 - 0.25 * t);
    const l = 0.98 * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.8)) ** 0.8 * (0.85 + rng() * 0.2);
    const from = root.clone().lerp(tip, t), end = inside(heading(from, a, l));
    twig(from, end, 0.14, 0.55);
    if (l <= 0.55) continue;
    for (const q of [0.45, 0.68]) {
      const f = from.clone().lerp(end, q);
      twig(f, inside(heading(f, a + (q < 0.5 ? -0.7 : 0.7) * side, l * 0.3)), 0.11, 0.6);
    }
  }
  return out.build();
}

/** The Scots pine's tuft: long needles fanning off one shoot. */
function pineTwig(): TwigPicture {
  const out = new Picture(), rng = random(21), root = new Vec(0, -1, 0), tip = new Vec(0, 0.35, 0);
  out.rod(root, tip, 0.035, 0.015, [0.9, 0.5, 0.35]);
  const n = 95;
  for (let k = 0; k <= n; k++)
    for (const side of [-1, 1, 0]) {
      const t = k / n, at = root.clone().lerp(tip, 0.08 + 0.92 * t);
      const swing = side * (1.15 - 0.7 * t + (rng() - 0.5) * 0.35) + (side ? 0 : (rng() - 0.5) * 0.9);
      out.flat(at, rng() * 0.4 + t * 0.2, swing, 0.62 * (0.8 + rng() * 0.35), 0.034, (0.6 + 0.5 * t) * (0.75 + rng() * 0.5), (rng() - 0.5) * 0.14);
    }
  return out.build();
}

/** The pine's spray: a branching shoot, every shoot a brush of many short fine needles, palest at its tip. */
function pineSpray(): TwigPicture {
  const out = new Picture(), rng = random(57), root = new Vec(0, -1, 0), tip = new Vec(0, 0.74, 0);
  const brush = (a: Vec, b: Vec, needle: number, bare: number) => {
    out.rod(a, b, 0.018, 0.007, [0.9, 0.5, 0.35]);
    const dir = angleOf(a, b), n = Math.round(a.distanceTo(b) * 62);
    for (let k = Math.round(n * bare); k <= n; k++)
      for (const side of [-1, 1, 0]) {
        const t = k / n, swing = side * (1.05 - 0.6 * t + (rng() - 0.5) * 0.4) + (side ? 0 : (rng() - 0.5) * 0.9);
        out.flat(a.clone().lerp(b, t), rng() * 0.3 + t * 0.2, dir + swing, needle * (0.75 + rng() * 0.4), 0.02, (0.42 + 0.78 * t) * (0.75 + rng() * 0.5), (rng() - 0.5) * 0.14);
      }
  };
  brush(root, tip, 0.2, 0.04);
  for (let k = 0; k < 9; k++) {
    const t = 0.08 + k * 0.095, side = k % 2 ? 1 : -1, from = root.clone().lerp(tip, t);
    brush(from, heading(from, side * (0.95 - 0.35 * t), (0.74 - 0.42 * t) * (0.88 + rng() * 0.22)), 0.18, 0.12);
  }
  return out.build();
}

/** The larch's feather: thin shoots set with little rosettes of soft needles. */
function larchTwig(): TwigPicture {
  const out = new Picture(), rng = random(33), root = new Vec(0, -1, 0), tip = new Vec(0, 0.88, 0);
  const twig = (a: Vec, b: Vec) => {
    out.rod(a, b, 0.016, 0.007, [0.8, 0.5, 0.35]);
    const n = Math.max(3, Math.round(a.distanceTo(b) / 0.13));
    for (let k = 1; k <= n; k++) {
      const t = k / n, at = a.clone().lerp(b, t), spin = rng() * 6.28, tone = (0.68 + 0.4 * t) * (0.85 + rng() * 0.3);
      for (let j = 0; j < 10; j++)
        out.flat(at, rng() * 0.3, spin + (j * 6.283) / 10 + (rng() - 0.5) * 0.3, 0.135 * (0.75 + rng() * 0.5), 0.026, tone * (0.85 + rng() * 0.3), (rng() - 0.5) * 0.12);
    }
  };
  twig(root, tip);
  for (let k = 0; k < 11; k++) {
    const t = 0.06 + k * 0.082, side = k % 2 ? 1 : -1, from = root.clone().lerp(tip, t);
    twig(from, heading(from, side * (0.95 - 0.3 * t), 0.95 * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.72)) ** 0.8 * (0.8 + rng() * 0.25)));
  }
  return out.build();
}

/** A palm frond from above: leaflets swept off one midrib. */
function frondTwig(): TwigPicture {
  const out = new Picture(), rng = random(45), n = 26;
  out.rod(new Vec(0, -1, 0.4), new Vec(0, 0.9, 0.4), 0.028, 0.008, [1.15, 1.05, 0.6]);
  for (let k = 0; k < n; k++)
    for (const side of [-1, 1]) {
      const t = (k + 0.5 + (rng() - 0.5) * 0.3) / n, at = new Vec(0, -0.93 + 1.75 * t, 0);
      const length = 0.22 + 1.0 * Math.sin(Math.PI * (0.1 + 0.88 * t)) ** 0.8;
      out.flat(at, rng() * 0.3, side * (1.05 - 0.62 * t + (rng() - 0.5) * 0.1), length * (0.92 + rng() * 0.12), 0.075, (0.85 + 0.25 * t) * (0.85 + rng() * 0.3), (rng() - 0.5) * 0.1);
    }
  return out.build();
}

export function twigPicture(name: TwigName): TwigPicture {
  switch (name) {
    case "oak":
      return broadleafTwig({ seed: 5, side: [[0.3, 0.95, 0.75], [0.38, -0.9, 0.8], [0.6, 0.75, 0.62], [0.68, -0.7, 0.6]], leaves: [12, 9], length: [0.36, 0.1], width: 0.6, swing: [0.65, 0.5] });
    case "leafy":
      return broadleafTwig({ seed: 12, side: [[0.2, 1.05, 0.72], [0.28, -1.0, 0.78], [0.46, 0.85, 0.74], [0.54, -0.8, 0.72], [0.74, 0.62, 0.58], [0.8, -0.58, 0.56]], leaves: [15, 12], length: [0.26, 0.08], width: 0.74, swing: [0.7, 0.55] });
    case "willow":
      return broadleafTwig({ seed: 27, side: [[0.08, 0.5, 0.8], [0.14, -0.48, 0.85], [0.34, 0.42, 0.85], [0.42, -0.4, 0.85], [0.66, 0.3, 0.7], [0.72, -0.28, 0.7]], leaves: [18, 14], length: [0.36, 0.12], width: 0.24, swing: [0.35, 0.35] });
    case "spruce": return spruceTwig();
    case "pine": return pineTwig();
    case "pinespray": return pineSpray();
    case "larch": return larchTwig();
    case "frond": return frondTwig();
  }
}
