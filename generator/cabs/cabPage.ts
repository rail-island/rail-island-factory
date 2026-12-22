// The cabs in the export (docs/models/cabs.md): `cabs/<id>.json`, one file per cab for the
// game, and the review page `/cabs/` with every drawing and every vehicle's assignment.

import fs from "node:fs";
import path from "node:path";
import type { CabMapping, CabRef } from "../cabMapping.ts";
import { CAB_LAYOUTS } from "./contract.ts";
import { CABS, cabFile, cabProblems } from "./index.ts";
import { previewSvg } from "./preview.ts";

/** One vehicle as the page lists it. */
export interface CabPageRow {
  id: string;
  title: string;
  /** Confirmed for the game, or still in the inbox or a draft. */
  confirmed: boolean;
  cab: CabMapping;
}

const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/** The cabs a vehicle uses anywhere along it, the default build's first. */
export function cabsUsed(m: CabMapping): { driver: CabRef | null; passenger: CabRef | null } {
  return {
    driver: m.driver ?? m.variants?.find((v) => v.driver)?.driver ?? null,
    passenger: m.passenger ?? m.variants?.find((v) => v.passenger)?.passenger ?? null,
  };
}

/** The review page's HTML. */
export function cabPageHtml(rows: readonly CabPageRow[]): string {
  const used = rows.map((r) => ({ r, ...cabsUsed(r.cab) }));
  const link = (r: CabRef | null): string => (r ? `<a href="#${r.id}">${r.id}</a> <small>${r.scheme}</small>` : "&ndash;");
  const sections = CABS.map((c) => {
    const users = used.filter((u) => u.driver?.id === c.id || u.passenger?.id === c.id);
    const first = c.schemes[0]!;
    const picture = (scheme: string, layout: string, title: string): string =>
      `<figure><img loading="lazy" class="${layout}" src="preview/${c.id}-${scheme}-${layout}.svg" alt="${esc(`${c.title}, ${title}`)}"><figcaption>${esc(title)}</figcaption></figure>`;
    return `<section id="${c.id}"><h2>${esc(c.title)} <small>${c.id} &middot; ${c.kind} &middot; ${users.length} vehicles</small></h2>
<div class="row">${CAB_LAYOUTS.map((l) => picture(first.id, l, `${first.title} (${l})`)).join("")}</div>
<div class="row small">${c.schemes.slice(1).map((s) => picture(s.id, "desktop", s.title)).join("")}</div>
<p>${users.map((u) => esc(u.r.title)).join(", ") || "No vehicle"}</p></section>`;
  }).join("\n");
  const table = used
    .map(({ r, driver, passenger }) => `<tr><td><a href="/model/${r.id}/">${esc(r.title)}</a>${r.confirmed ? "" : " <small>not in the game</small>"}</td><td>${link(driver)}</td><td>${link(passenger)}</td></tr>`)
    .join("\n");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>Vehicle cabs - Rail Island Factory</title>
<style>
body{font:15px/1.5 system-ui,sans-serif;margin:0 auto;max-width:1240px;padding:16px;color:#1c2529;background:#fff}
a{color:#1c6fa5}small{color:#5c6b72;font-weight:400}h2{margin:40px 0 10px;font-size:20px}
.row{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end}figure{margin:0}figcaption{font-size:13px;color:#5c6b72}
img{display:block;border-radius:6px;max-width:100%;height:auto}img.desktop{width:560px}img.landscape{width:400px}img.portrait{width:180px}.small img{width:270px}
table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:4px 10px 4px 0;border-bottom:1px solid #e3e8ea}
@media (prefers-color-scheme:dark){body{background:#14191c;color:#e6ecef}a{color:#7cc4f0}td,th{border-color:#2b3438}small,figcaption{color:#9aa8ae}}
</style></head><body>
<p><a href="/">Rail Island Factory</a></p><h1>Vehicle cabs</h1>
<p>${CABS.length} drawings and the ${rows.length} vehicles that use them. The numbers and texts are samples: the game writes its own.</p>
<p>${CABS.map((c) => `<a href="#${c.id}">${esc(c.title)}</a>`).join(" &middot; ")} &middot; <a href="#vehicles">Vehicles</a></p>
${sections}
<h2 id="vehicles">Vehicles</h2><table><thead><tr><th>Vehicle</th><th>Driver and Rear</th><th>Passenger</th></tr></thead><tbody>
${table}
</tbody></table></body></html>
`;
}

/** Writes `cabs/` into the export; throws when a drawing breaks the contract. */
export function generateCabs(dir: string, rows: readonly CabPageRow[]): void {
  const problems = CABS.flatMap(cabProblems);
  if (problems.length) throw new Error(`generator/cabs/: ${problems.join("; ")}`);
  const out = path.join(dir, "cabs");
  // a cab taken out leaves no file behind
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(out, "preview"), { recursive: true });
  for (const c of CABS) {
    fs.writeFileSync(path.join(out, `${c.id}.json`), `${JSON.stringify(cabFile(c))}\n`);
    c.schemes.forEach((s, i) => {
      for (const l of i === 0 ? CAB_LAYOUTS : (["desktop"] as const)) fs.writeFileSync(path.join(out, "preview", `${c.id}-${s.id}-${l}.svg`), previewSvg(c, s.id, l));
    });
  }
  fs.writeFileSync(path.join(out, "index.html"), cabPageHtml(rows));
}
