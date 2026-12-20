// The world truck kit's flat loads (docs/models/loads.md): what a flatbed or a low
// loader's deck shows beside the kit's lumber and cement - logs between stakes
// (wood), steel tubes on bearers (steel) and crates (goods) - each a stepped load
// part of its own, an item a step, the bottom layer first. The low detail keeps
// each as one mass.

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { LOAD_BOXES } from "./loadKit.ts";
import type { Kit } from "./truckKit.ts";
import type { Step } from "./loadPart.ts";

/** Logs lying along the deck between pairs of stakes, rows of `r` 0.2 m logs, the bottom row first. */
export function flatLogs(k: Kit, x0: number, x1: number, hw: number, floor: number, high = 1.1): void {
  const r = 0.2;
  const rows = Math.max(1, Math.round(high / (2 * r * 0.88)));
  const perRow = Array.from({ length: rows }, (_, row) => Math.max(2, Math.floor((2 * hw - 0.1) / (2 * r)) - (row % 2)));
  // a long deck carries two bunches of shorter logs, the front bunch first
  const bunches: Array<[number, number]> = x1 - x0 > 9 ? [[(x0 + x1) / 2 + 0.15, x1], [x0, (x0 + x1) / 2 - 0.15]] : [[x0, x1]];
  const count = perRow.reduce((a, n) => a + n, 0) * bunches.length;
  const top = floor + r + (rows - 1) * 2 * r * 0.88 + r;
  const stakes = Math.max(2, Math.round((x1 - x0) / 3.2) + 1);
  k.itemLoad(["wood"], (x0 + x1) / 2, floor, count, (item) => k.m.scope("logs", () => {
    let n = 0;
    bunches.forEach(([ba, bb], bunch) => perRow.forEach((across, row) => {
      const w = across * 2 * r;
      for (let i = 0; i < across; i++) item(n++, () => {
        if (bunch === 0 && row === 0 && i === 0) {
          // the stakes come with the first log: a pair across the deck every 3 m or so
          for (let j = 0; j < stakes; j++) {
            const x = x0 + 0.25 + ((x1 - x0 - 0.5) * j) / (stakes - 1);
            k.pair("loadDark", x - 0.05, x + 0.05, floor + 0.001, top + 0.05, hw - 0.02, hw + 0.06);
          }
        }
        const z = -w / 2 + r + i * 2 * r;
        const y = floor + r + row * 2 * r * 0.88;
        const xa = ba + ((i + row) % 3) * 0.12;
        const xb = bb - ((i * 2 + row) % 3) * 0.1;
        k.cylX((i + row) % 2 ? "loadBark" : "loadBarkDark", xa, xb, y, z, r * 0.97, 8);
        k.slab("loadLogEnd", ngon(8, r * 0.8, Math.PI / 8, z, y).map(([zz, yy]): Vec3 => [xa - 0.005, yy, zz]), [0.02, 0, 0]);
        k.slab("loadLogEnd", ngon(8, r * 0.8, Math.PI / 8, z, y).map(([zz, yy]): Vec3 => [xb + 0.005, yy, zz]), [-0.02, 0, 0]);
      });
    }));
    k.keep("loadBark", x0, x1, floor, top, -hw, hw);
  }));
}

/** Steel tubes on bearers: a bottom row across the deck and a nested row on it, a tube a step. */
export function flatTubes(k: Kit, x0: number, x1: number, hw: number, floor: number): void {
  const r = 0.27;
  const bear = 0.12;
  const across = Math.max(2, Math.floor((2 * hw - 0.1) / (2 * r)));
  const rows = [across, across - 1];
  const count = rows[0]! + rows[1]!;
  const len = Math.min(x1 - x0, 12.2);
  const a = (x0 + x1) / 2 - len / 2;
  const b = a + len;
  const nb = Math.max(2, Math.round(len / 3.5) + 1);
  const top = floor + bear + 2 * r + 2 * r * 0.87;
  k.itemLoad(["steel"], (x0 + x1) / 2, floor, count, (item) => k.m.scope("tubes", () => {
    let n = 0;
    rows.forEach((m, row) => {
      for (let i = 0; i < m; i++) {
        const idx = n++;
        item(idx, () => {
        if (idx === 0) for (let j = 0; j < nb; j++) {
          const x = a + 0.4 + ((len - 0.8) * j) / (nb - 1);
          k.blk("loadPallet", x - 0.07, x + 0.07, floor + 0.001, floor + bear, -hw + 0.04, hw - 0.04);
        }
        const z = -(m - 1) * r + i * 2 * r;
        const y = floor + bear + r + row * 2 * r * 0.87;
        const xa = a + (row % 2) * 0.15;
        const xb = b - ((i + row) % 2) * 0.12;
        k.cylX("loadSteel", xa, xb, y, z, r * 0.98, 10);
        // the bores at both ends, dark discs just proud of the tube's ends
        k.slab("loadDark", ngon(10, r * 0.8, Math.PI / 10, z, y).map(([zz, yy]): Vec3 => [xa - 0.006, yy, zz]), [0.02, 0, 0]);
        k.slab("loadDark", ngon(10, r * 0.8, Math.PI / 10, z, y).map(([zz, yy]): Vec3 => [xb + 0.006, yy, zz]), [-0.02, 0, 0]);
        });
      }
    });
    k.keep("loadSteel", a, b, floor, top, -hw, hw);
  }));
}

/** Crates of goods two across, in the load palette's box colours, each with a strap over it: a crate a step. */
export function flatCrates(k: Kit, x0: number, x1: number, hw: number, floor: number, maxHigh = 1.5): void {
  const pitch = 1.6;
  const rowsAlong = Math.max(1, Math.floor((x1 - x0 + 0.1) / pitch));
  const gap = 0.06;
  const w = hw - gap / 2;
  const items: Array<() => void> = [];
  let top = floor;
  for (let i = 0; i < rowsAlong; i++) for (let s = 0; s < 2; s++) {
    const c = i * 2 + s;
    const xa = x1 - i * pitch - (pitch - 0.08) - (c % 3) * 0.03;
    const xb = x1 - i * pitch - (c % 2) * 0.04;
    const h = maxHigh - ((c * 7) % 4) * 0.12;
    const [za, zb] = s === 0 ? [-w, -gap / 2] : [gap / 2, w];
    const mat = LOAD_BOXES[(c * 3 + i) % LOAD_BOXES.length]!;
    top = Math.max(top, floor + h);
    items.push(() => {
      k.blk(mat, xa, xb, floor + 0.001, floor + h, za + 0.02, zb - 0.02);
      // a strap over the crate, down both its long sides
      const xm = (xa + xb) / 2;
      k.blk("loadStrap", xm - 0.04, xm + 0.04, floor + h - 0.01, floor + h + 0.012, za + 0.008, zb - 0.008);
      k.blk("loadStrap", xm - 0.04, xm + 0.04, floor + 0.04, floor + h - 0.01, za + 0.008, za + 0.03);
      k.blk("loadStrap", xm - 0.04, xm + 0.04, floor + 0.04, floor + h - 0.01, zb - 0.03, zb - 0.008);
    });
  }
  k.itemLoad(["goods"], (x0 + x1) / 2, floor, items.length, (item: Step) => k.m.scope("crates", () => {
    items.forEach((draw, i) => item(i, draw));
    k.keep(LOAD_BOXES[0], x1 - rowsAlong * pitch, x1, floor, top, -hw, hw);
  }));
}
