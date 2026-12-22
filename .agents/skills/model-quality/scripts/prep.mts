// Photo sheets for the triage: every reference photograph of a vehicle, numbered, and below them both ends of the
// model in each of its parameter values. Run from the repository root:
//   pnpm exec tsx .agents/skills/model-quality/scripts/prep.mts <work> <id,id,...|all> [shard/shards]
// Writes <work>/photos/<id>.jpg and <work>/index/<id>.json; "all" is every confirmed vehicle whose model changed
// since quality/scores.json scored it (or has no score yet).
import crypto from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const R = process.cwd();
const [work, which, shard = "0/1"] = process.argv.slice(2) as [string, string, string?];
const require = createRequire(path.join(R, "package.json"));
const sharp = require("sharp");
const { PNG } = require("pngjs");
const { DESIGNS, designGlb } = await import(path.join(R, "generator/generate.ts"));
const { renderGlbThumb } = await import(path.join(R, "generator/renderGlbThumb.ts"));

/** Parameters that only repeat cars or size, and values that build a whole train: they show nothing new. */
const SKIP_PARAMS = new Set(["cars", "trainCars", "seats", "length"]);
const SKIP_VALUES = new Set(["train", "set"]);
const MAX_PHOTOS = 12, MAX_VALUES = 9;

const catalog = JSON.parse(fs.readFileSync("generator/catalogModels.json", "utf8"));
const confirmed = (Array.isArray(catalog) ? catalog : Object.values(catalog).flat()) as string[];
const full = (id: string) => (id.startsWith("proc-vehicle-") ? id : `proc-vehicle-${id}`);
const short = (id: string) => id.replace("proc-vehicle-", "");
const old = fs.existsSync("quality/scores.json") ? JSON.parse(fs.readFileSync("quality/scores.json", "utf8")).vehicles : {};
const ids = which === "all" ? confirmed.filter((id) => id.startsWith("proc-vehicle-") && DESIGNS.has(id)).sort() : which.split(",").map(full);
const [k, n] = shard.split("/").map(Number) as [number, number];
for (const dir of ["photos", "index"]) fs.mkdirSync(path.join(work, dir), { recursive: true });

const label = (w: number, h: number, s: string) =>
  Buffer.from(`<svg width="${w}" height="${h}"><text x="6" y="${h - 7}" font-size="18" font-family="sans-serif">${s.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text></svg>`);

for (const id of ids.filter((_, i) => i % n === k)) {
  const d = DESIGNS.get(id);
  const files: string[] = [];
  for (const f of [d.references].flat().filter(Boolean)) {
    const dir = path.join("assets", f);
    if (fs.existsSync(dir)) for (const x of fs.readdirSync(dir).sort()) if (/\.(jpe?g|png|webp)$/i.test(x)) files.push(path.join(dir, x));
  }
  files.sort((a, b) => Number(/\.png$/i.test(a)) - Number(/\.png$/i.test(b)));
  const builds: { label: string; params: Record<string, string> }[] = [{ label: "default", params: {} }];
  for (const p of d.params ?? []) if (!SKIP_PARAMS.has(p.name)) for (const v of p.values) {
    if (String(v.value) !== String(p.default) && !SKIP_VALUES.has(String(v.value))) builds.push({ label: `${p.name}=${v.value}`, params: { [p.name]: String(v.value) } });
  }
  const shown = builds.slice(0, MAX_VALUES);
  const hash = crypto.createHash("sha256");
  const glbs = shown.map((b) => { const g = designGlb(id, Object.keys(b.params).length ? b.params : undefined); hash.update(g); return g; });
  const model = hash.digest("hex").slice(0, 16);
  if (which === "all" && old[id]?.model === model) continue;
  const photos: string[] = [];
  for (const f of files) {
    if (photos.length === MAX_PHOTOS) break;
    const ok = await sharp(f).metadata().then(() => true, () => false);
    if (ok) photos.push(f); else console.log("unreadable", f);
  }
  fs.writeFileSync(path.join(work, "index", `${short(id)}.json`), JSON.stringify({
    title: d.title, model, photos, photoCount: files.length,
    params: (d.params ?? []).map((p: any) => ({ name: p.name, default: p.default, values: p.values.map((v: any) => v.value) })),
  }, null, 1));
  if (!photos.length) { console.log("no photo", id); continue; }

  const comps: object[] = [];
  const cw = 520, ch = 390, cols = 3, rows = Math.ceil(photos.length / cols);
  for (const [i, f] of photos.entries()) {
    const left = (i % cols) * cw, top = Math.floor(i / cols) * ch;
    const b = await sharp(f).rotate().resize(cw - 4, ch - 28, { fit: "contain", background: "#ddd" }).flatten({ background: "#ddd" }).toBuffer();
    comps.push({ input: b, left, top: top + 26 }, { input: label(cw, 26, `PHOTO ${i + 1}`), left, top });
  }
  const mw = 260, mh = 190, mcols = 6, y0 = rows * ch + 30;
  comps.push({ input: label(1560, 30, "THE MODEL, + end and - end of each parameter value (not photographs):"), left: 0, top: rows * ch });
  for (const [i, b] of shown.entries()) for (const [e, sx] of [["+", 1], ["-", -1]] as const) {
    const j = i * 2 + (e === "+" ? 0 : 1), left = (j % mcols) * mw, top = y0 + Math.floor(j / mcols) * mh;
    const png = PNG.sync.write(renderGlbThumb(glbs[i], 420, { view: [0.8 * sx, 0.14, 0.6], ...(glbs[i] && {}) }));
    const flat = await sharp(png).flatten({ background: "#d9dde0" }).toBuffer();
    const cut = await sharp(flat).trim({ threshold: 4 }).toBuffer().catch(() => flat);
    comps.push({ input: await sharp(cut).resize(mw - 4, mh - 24, { fit: "contain", background: "#d9dde0" }).toBuffer(), left, top: top + 22 }, { input: label(mw, 22, `${b.label} (${e})`), left, top });
  }
  const height = y0 + Math.ceil((shown.length * 2) / mcols) * mh;
  await sharp({ create: { width: cols * cw, height, channels: 3, background: "#fff" } }).composite(comps).jpeg({ quality: 84 }).toFile(path.join(work, "photos", `${short(id)}.jpg`));
}
console.log("done", shard);
