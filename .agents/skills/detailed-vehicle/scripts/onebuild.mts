// The real export with all its checks (overlaps with each load, the distant model's limit, OpenTTD facts) for
// single models, in a scratch folder. From a checkout root:
//   pnpm exec tsx .agents/skills/detailed-vehicle/scripts/onebuild.mts <id or name>...
// Prints "OK <name>" or "BAD <name> <reason>".
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
const { buildExport, DESIGNS } = await import(path.join(process.cwd(), "generator/generate.ts"));
for (const n of process.argv.slice(2)) {
  const id = n.startsWith("proc-") ? n : "proc-vehicle-" + n;
  const d = DESIGNS.get(id);
  if (!d) { console.log("BAD", n, "no such design"); process.exitCode = 1; continue; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "onebuild-"));
  try { await buildExport(dir, [d]); console.log("OK", n); } catch (e: any) { console.log("BAD", n, String(e.message).slice(0, 700)); process.exitCode = 1; }
  fs.rmSync(dir, { recursive: true, force: true });
}
