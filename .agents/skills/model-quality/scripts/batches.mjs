// Deals the judging sheets into batches: every vehicle goes to two judges, with other neighbours each time, and
// every batch holds the same anchor sheets, which show whether a judge is stricter than the others.
//   node .agents/skills/model-quality/scripts/batches.mjs <work> [size] [anchor,anchor,...]
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const [work, size = "20", anchors = ""] = process.argv.slice(2);
const here = path.dirname(new URL(import.meta.url).pathname);
const fixed = anchors.split(",").filter(Boolean);
const ids = fs.readdirSync(path.join(work, "sheets")).filter((f) => f.endsWith(".jpg")).map((f) => f.slice(0, -4)).filter((id) => !fixed.includes(id));
const order = (salt, list) => [...list].sort((a, b) => {
  const h = (x) => crypto.createHash("md5").update(salt + x).digest("hex");
  return h(a) < h(b) ? -1 : 1;
});
const n = Math.max(1, Math.ceil(ids.length / Number(size)));
let made = 0;
for (const round of ["a", "b"]) for (let i = 0; i < n; i++) {
  const dir = path.join(work, "judge", `${round}${String(i + 1).padStart(2, "0")}`);
  fs.mkdirSync(dir, { recursive: true });
  const mine = order(dir.slice(-3), [...order(round, ids).filter((_, j) => j % n === i), ...fixed]);
  mine.forEach((id, j) => fs.copyFileSync(path.join(work, "sheets", `${id}.jpg`), path.join(dir, `${String(j + 1).padStart(2, "0")}-${id}.jpg`)));
  fs.copyFileSync(path.join(here, "../JUDGE.md"), path.join(dir, "RULES.md"));
  made++;
}
console.log(`${ids.length} vehicles, ${made} batches`);
