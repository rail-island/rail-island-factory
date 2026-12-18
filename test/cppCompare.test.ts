// The transpiled C++ trees against the TypeScript builds (tools/cpp-transpile/compare.ts):
// every parameter combination at every level, positions, normals and colours compared
// as Float32 bits. Needs a C++20 compiler (g++ or $CXX); skipped without one.
// Full suite only (vite.config.ts). Docs: docs/guide/cpp-transpiler.md.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { expect, it } from "vitest";
import { TREE_IDS, transpileDesigns } from "../tools/cpp-transpile/main.ts";
import { compareDesigns } from "../tools/cpp-transpile/compare.ts";

const hasCompiler = (() => {
  try {
    execFileSync(process.env.CXX ?? "g++", ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

it.skipIf(!hasCompiler)("builds every tree in C++ exactly as in TypeScript", async () => {
  const dir = path.resolve(__dirname, "..", "export", "cpp-compare");
  transpileDesigns(TREE_IDS, dir);
  process.env.CPP_ROUNDS = "0";
  expect(await compareDesigns(TREE_IDS, dir)).toBe(true);
}, 600_000);
