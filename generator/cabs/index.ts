// Every cab the factory draws (docs/models/cabs.md), and what is checked on them.

import { AIR_CABS, OTHER_CABS, WATER_CABS } from "./airWater.ts";
import { CITY_CABS, TRUCK_CABS } from "./city.ts";
import { CAB_FORMAT, CAB_LAYOUTS, CAB_TOKENS, type CabDesign, type CabFile, type CabSlot } from "./contract.ts";
import { INTERIORS } from "./interiors.ts";
import { RAIL_CABS } from "./rail.ts";

export const CABS: readonly CabDesign[] = [...RAIL_CABS, ...CITY_CABS, ...TRUCK_CABS, ...AIR_CABS, ...WATER_CABS, ...OTHER_CABS, ...INTERIORS];
export const CAB_BY_ID: ReadonlyMap<string, CabDesign> = new Map(CABS.map((c) => [c.id, c]));

/** The file the game reads: everything but the English title. */
export function cabFile(c: CabDesign): CabFile {
  return { format: CAB_FORMAT, id: c.id, kind: c.kind, schemes: c.schemes, layouts: c.layouts };
}

/** The box a slot takes up on the desk; null for a moving piece, which may hang over the edge. */
export function slotBox(s: CabSlot): { x: number; y: number; w: number; h: number } | null {
  switch (s.kind) {
    case "mover": return null;
    case "dial": return { x: s.x - s.r, y: s.y - s.r, w: 2 * s.r, h: 2 * s.r };
    case "horn": return { x: s.x, y: s.y, w: s.size, h: s.size };
    case "lamps": return { x: s.x - s.r, y: s.y - s.r, w: 2 * s.gap + 2 * s.r, h: 2 * s.r };
    default: return { x: s.x, y: s.y, w: s.w, h: s.h };
  }
}

/** Everything wrong with a cab; empty when the game can draw it. */
export function cabProblems(c: CabDesign): string[] {
  const out: string[] = [];
  if (c.schemes.length < 3 || c.schemes.length > 5) out.push(`${c.id}: ${c.schemes.length} colour schemes, not 3 to 5`);
  if (new Set(c.schemes.map((s) => s.id)).size !== c.schemes.length) out.push(`${c.id}: a scheme id twice`);
  for (const s of c.schemes) for (const t of CAB_TOKENS) if (!/^#[0-9a-f]{6}$/.test(s.colours[t] ?? "")) out.push(`${c.id}/${s.id}: no colour for ${t}`);
  const tokens = new Set<string>(CAB_TOKENS);
  for (const name of CAB_LAYOUTS) {
    const l = c.layouts[name];
    const where = `${c.id} ${name}`;
    const art = [l.frame, l.surface, l.fittings, ...l.slots.map((s) => (s.kind === "mover" ? s.svg : ""))].join("");
    for (const m of art.matchAll(/\{(\w+)\}/g)) if (!tokens.has(m[1]!)) out.push(`${where}: unknown colour {${m[1]}}`);
    if (/NaN|undefined|Infinity/.test(art)) out.push(`${where}: a broken number in the artwork`);
    if (/<text|<script|<image|<foreignObject|\bon\w+=|href=/.test(art)) out.push(`${where}: only plain shapes belong in the artwork`);
    for (const kind of ["info", "cameras", "horn"] as const) if (l.slots.filter((s) => s.kind === kind).length !== 1) out.push(`${where}: not exactly one ${kind} slot`);
    if (!l.slots.some((s) => (s.kind === "dial" || s.kind === "digits") && s.value === "speed")) out.push(`${where}: no speed`);
    const boxes = l.slots.flatMap((s) => { const b = slotBox(s); return b ? [{ s, b }] : []; });
    for (const { s, b } of boxes) {
      const top = s.kind === "dial" ? -60 : 0;
      if (b.x < 0 || b.x + b.w > l.width || b.y < top || b.y + b.h > l.desk) out.push(`${where}: the ${s.kind} slot leaves the desk`);
    }
    boxes.forEach(({ s, b }, i) => {
      for (const o of boxes.slice(i + 1)) {
        if (b.x < o.b.x + o.b.w && o.b.x < b.x + b.w && b.y < o.b.y + o.b.h && o.b.y < b.y + b.h) {
          const round = s.kind === "dial" && o.s.kind === "dial" && Math.hypot(s.x - o.s.x, s.y - o.s.y) >= s.r + o.s.r;
          if (!round) out.push(`${where}: ${s.kind} and ${o.s.kind} overlap`);
        }
      }
    });
  }
  return out;
}
