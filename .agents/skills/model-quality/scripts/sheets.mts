// Judging sheets: every chosen photograph beside the model from about the same angle. Run from the repository root:
//   pnpm exec tsx .agents/skills/model-quality/scripts/sheets.mts <work> [shard/shards] [id,id,...]
// Reads <work>/triage/*.json and <work>/index/<id>.json; writes <work>/sheets/<id>.jpg and the pictures in <work>/pairs/.
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const R = process.cwd();
const [work, shard = "0/1", only] = process.argv.slice(2) as [string, string?, string?];
const [k, n] = shard.split("/").map(Number) as [number, number];
const require = createRequire(path.join(R, "package.json"));
const sharp = require("sharp");
const { PNG } = require("pngjs");
const { designGlb } = await import(path.join(R, "generator/generate.ts"));
const { readTriangles, renderGlbThumb } = await import(path.join(R, "generator/renderGlbThumb.ts"));
const { triBounds } = await import(path.join(R, "generator/glbTriangles.ts"));
for (const dir of ["sheets", "pairs"]) fs.mkdirSync(path.join(work, dir), { recursive: true });

interface Photo { n: number; role: string; yaw: number; nose: "left" | "right"; elev?: number; span?: number | null; crop?: number[]; params?: Record<string, string>; liveryMatch: boolean; end?: "+" | "-"; note?: string }
const triage: Record<string, { photos: Photo[] }> = {};
for (const f of fs.readdirSync(path.join(work, "triage")).sort()) if (f.endsWith(".json")) Object.assign(triage, JSON.parse(fs.readFileSync(path.join(work, "triage", f), "utf8")));

const BG = "#d9dde0";
const fit = (b: Buffer, w: number, h: number) => sharp(b).resize(w, h, { fit: "contain", background: BG }).flatten({ background: BG }).toBuffer();
const text = (w: number, h: number, s: string, z: number) =>
  Buffer.from(`<svg width="${w}" height="${h}"><text x="8" y="${h - 8}" font-size="${z}" font-family="sans-serif">${s.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text></svg>`);

/** Models drawn nose +Z, not +X (docs/models/aircraft.md, ships.md). */
const NOSE_Z = new Set(["aero-a10", "airbus-a380", "small-airplane", "passenger-ferry"]);

async function photo(file: string, crop?: number[]): Promise<Buffer> {
  const im = await sharp(file).rotate().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = im.info;
  let [x0, y0, x1, y1] = (crop ?? [0, 0, 1, 1]).map((v) => Math.min(1, Math.max(0, v))) as [number, number, number, number];
  if (x1 - x0 < 0.05 || y1 - y0 < 0.05) [x0, y0, x1, y1] = [0, 0, 1, 1];
  const left = Math.floor(x0 * W), top = Math.floor(y0 * H);
  return sharp(im.data).extract({ left, top, width: Math.max(8, Math.min(W - left, Math.floor((x1 - x0) * W))), height: Math.max(8, Math.min(H - top, Math.floor((y1 - y0) * H))) }).toBuffer();
}

/** The model from the photograph's angle; an oblique view is framed on the near end only, as a photograph is. */
async function render(id: string, p: Photo): Promise<Buffer> {
  const params = p.params ?? {};
  let glb: Uint8Array;
  try { glb = designGlb(`proc-vehicle-${id}`, Object.keys(params).length ? params : undefined); }
  catch (e) { console.log("bad params", id, JSON.stringify(params), String(e).slice(0, 80)); glb = designGlb(`proc-vehicle-${id}`); }
  const { min, max } = triBounds(readTriangles(glb));
  const L = max[0] - min[0], narrow = max[2] - min[2] < 6, back = p.end === "-";
  const y = (p.yaw * Math.PI) / 180, side = (p.nose === "right") !== back ? 1 : -1;
  let view = [(back ? -1 : 1) * Math.cos(y), Math.tan(((p.elev ?? 3) * Math.PI) / 180), side * Math.sin(y) + 1e-4];
  let s = p.span ?? L;
  if (NOSE_Z.has(id)) { view = [-view[2]!, view[1]!, view[0]!]; s = L; }
  if (narrow) { // not a ship or an aeroplane, which a photograph shows whole
    if (p.yaw < 20 || p.yaw > 160) s = Math.min(s, 4);
    else if (p.yaw < 62 || p.yaw > 118) s = Math.min(s, 9);
    else if (p.yaw < 75 || p.yaw > 105) s = Math.min(s, 13);
  }
  const rear = p.yaw > 118 !== back;
  const xRange = s >= L ? undefined : rear ? [min[0] - 0.1, min[0] + s] : [max[0] - s, max[0] + 0.1];
  const flat = await sharp(PNG.sync.write(renderGlbThumb(glb, 900, { view, ...(xRange ? { xRange } : {}) }))).flatten({ background: BG }).toBuffer();
  const st = await sharp(flat).greyscale().stats();
  if (st.channels[0].stdev < 2) console.log("BLANK", id, p.n);
  return sharp(flat).trim({ threshold: 4 }).toBuffer().catch(() => flat);
}

for (const id of (only ? only.split(",") : Object.keys(triage).sort()).filter((_, i) => i % n === k)) {
  const index = JSON.parse(fs.readFileSync(path.join(work, "index", `${id}.json`), "utf8"));
  const photos = triage[id]!.photos;
  if (!photos.length) { console.log("no usable photo", id); continue; }
  const w = 700, h = 440, comps: object[] = [{ input: text(1400, 40, `Sheet ${id}: ${index.title}`, 24), left: 0, top: 0 }];
  let y = 40;
  for (const [i, p] of photos.entries()) {
    comps.push({ input: text(1400, 30, `Row ${i + 1}: ${p.role}; ${p.liveryMatch ? "paint should match" : "ANOTHER LIVERY OR UNIT: judge shape only"}${p.note ? `; ${p.note}` : ""}`, 17), left: 0, top: y });
    y += 30;
    const a = await fit(await photo(index.photos[p.n - 1], p.crop), w - 6, h), b = await fit(await render(id, p), w - 6, h);
    if (i < 2) for (const [q, name] of [[a, "photo"], [b, "model"]] as const) await sharp(q).resize(480).jpeg({ quality: 76, mozjpeg: true }).toFile(path.join(work, "pairs", `${id}-${i}-${name}.jpg`));
    comps.push({ input: a, left: 0, top: y }, { input: b, left: w, top: y });
    y += h + 6;
  }
  await sharp({ create: { width: 1400, height: y, channels: 3, background: "#fff" } }).composite(comps).jpeg({ quality: 86 }).toFile(path.join(work, "sheets", `${id}.jpg`));
}
console.log("done", shard);
