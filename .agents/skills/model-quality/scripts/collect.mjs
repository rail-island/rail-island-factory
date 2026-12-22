// Turns the judges' results into quality/scores.json. Run from the repository root:
//   node .agents/skills/model-quality/scripts/collect.mjs <work> <YYYY-MM-DD> [anchor,anchor,...]
// Prints what a reader must check: missing or broken results, judges far apart, and how strict each judge was.
import fs from "node:fs";
import path from "node:path";

export const WEIGHTS = { front: 35, proportions: 20, windowsDoors: 15, paint: 15, roofRunning: 10, rear: 5 };
const [work, date, anchorArg = ""] = process.argv.slice(2);
const anchors = new Set(anchorArg.split(",").filter(Boolean));
const FILE = "quality/scores.json";
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const round = (x) => Math.round(x * 10) / 10;

/** 0-100: the weighted mean of the parts the photographs show. */
function score(parts) {
  const known = Object.keys(WEIGHTS).filter((p) => typeof parts[p] === "number");
  return known.length ? (100 * known.reduce((s, p) => s + (WEIGHTS[p] * parts[p]) / 4, 0)) / known.reduce((s, p) => s + WEIGHTS[p], 0) : null;
}

const by = {}, seen = {};
for (const j of fs.readdirSync(path.join(work, "judge")).sort()) {
  const file = path.join(work, "judge", j, "result.json");
  if (!fs.existsSync(file)) { console.log("missing result", j); continue; }
  const want = fs.readdirSync(path.join(work, "judge", j)).filter((f) => f.endsWith(".jpg")).map((f) => f.slice(3, -4));
  const got = read(file);
  for (const id of want) {
    if (!got[id]?.scores) { console.log("no scores", j, id); continue; }
    const s = score(got[id].scores);
    if (s === null) { console.log("nothing judged", j, id); continue; }
    if (anchors.has(id)) (seen[id] ??= []).push([j, Math.round(s)]);
    else (by[id] ??= []).push({ s, r: got[id] });
  }
}
for (const [id, l] of Object.entries(seen)) console.log("anchor", id, "mean", round(mean(l.map((x) => x[1]))), l.map((x) => x.join(" ")).join(", "));

const store = fs.existsSync(FILE) ? read(FILE) : { note: "", weights: WEIGHTS, vehicles: {} };
store.note = "Likeness to photographs, 0-100 (docs/models/quality-score.md). Written by .agents/skills/model-quality; do not edit by hand.";
store.weights = WEIGHTS;
const triage = {};
for (const f of fs.readdirSync(path.join(work, "triage")).sort()) if (f.endsWith(".json")) Object.assign(triage, read(path.join(work, "triage", f)));
const gaps = [];
for (const [id, l] of Object.entries(by)) {
  const index = read(path.join(work, "index", `${id}.json`));
  const each = l.map((x) => Math.round(x.s));
  if (each.length > 1) { gaps.push(Math.abs(each[0] - each[1])); if (gaps.at(-1) > 15) console.log("judges far apart", id, each.join(" ")); }
  const parts = Object.fromEntries(Object.keys(WEIGHTS).map((p) => {
    const v = l.map((x) => x.r.scores[p]).filter((x) => typeof x === "number");
    return [p, v.length ? round(mean(v)) : null];
  }));
  const photos = triage[id]?.photos ?? [];
  store.vehicles[`proc-vehicle-${id}`] = {
    score: Math.round(mean(l.map((x) => x.s))), each, parts, faults: l.flatMap((x) => x.r.faults ?? []).map(({ part, fault }) => ({ part, fault })),
    photos: photos.map((p) => index.photos[p.n - 1]), paintSeen: photos.some((p) => p.liveryMatch), model: index.model, date,
  };
}
store.vehicles = Object.fromEntries(Object.entries(store.vehicles).sort(([a], [b]) => (a < b ? -1 : 1)));
fs.mkdirSync("quality", { recursive: true });
fs.writeFileSync(FILE, `${JSON.stringify(store, null, 1)}\n`);
if (gaps.length) console.log(`${Object.keys(by).length} scored; judges differ by ${round(mean(gaps))} on average, ${Math.max(...gaps)} at most`);
