// The vehicles still to redraw, worst first: confirmed, scored from <min> up to but not including <max>
// (quality/scores.json), and without any record in generator/historyTable.ts. From a checkout root:
//   pnpm exec tsx .agents/skills/detailed-vehicle/scripts/queue.mts <min> <max> [how many]
import fs from "node:fs";
import path from "node:path";
const R = process.cwd();
const [min, max, count] = process.argv.slice(2).map(Number);
const history = fs.readFileSync(path.join(R, "generator/historyTable.ts"), "utf8");
const confirmed = fs.readFileSync(path.join(R, "generator/catalogModels.json"), "utf8");
const vehicles = JSON.parse(fs.readFileSync(path.join(R, "quality/scores.json"), "utf8")).vehicles as Record<string, { score: number; faults: Array<{ fault: string }> }>;
const list = Object.entries(vehicles)
  .filter(([id, v]) => v.score >= (min ?? 0) && v.score < (max ?? 101) && confirmed.includes(`"${id}"`) && !history.includes(`"${id}": [`))
  .sort(([a, x], [b, y]) => x.score - y.score || (a < b ? -1 : 1));
console.log(`${list.length} vehicles to redraw`);
for (const [id, v] of list.slice(0, count || list.length)) console.log(`${v.score}  ${id}\n${v.faults.map((f) => `      - ${f.fault}`).join("\n")}`);
