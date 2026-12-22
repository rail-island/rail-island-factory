// pnpm models:older-than <version> [<text in the id>]: the models last created or rebuilt
// by an AI model older than the version (docs/site/model-history.md), e.g.
//   pnpm models:older-than 5.6 vehicle

import { DESIGNS } from "./generate.ts";
import { modelsOlderThan } from "./historyTable.ts";

const [arg, text = ""] = process.argv.slice(2);
const m = /^(\d+)(?:\.(\d+))?$/.exec(arg ?? "");
if (!m) {
  console.error("usage: pnpm models:older-than <version> [<text in the id>], e.g. 5.6 vehicle");
  process.exit(1);
}
const { older, unrecorded } = modelsOlderThan([...DESIGNS.keys()].filter((id) => id.includes(text)).sort(), [Number(m[1]), Number(m[2] ?? 0)]);
console.log(`made by a version older than ${arg}: ${older.length}`);
for (const id of older) console.log(`  ${id}`);
console.log(`no making recorded (made before 2026-12-22): ${unrecorded.length}`);
for (const id of unrecorded) console.log(`  ${id}`);
