// The transpiled C++ against the TypeScript builds (tools/cpp-transpile/compare.ts): the
// trees at every parameter combination and level, and designs that once differed at their
// defaults and two other combinations; positions, normals and colours compared as Float32
// bits. Needs a C++20 compiler (g++ or $CXX); skipped without one.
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

// each found a difference between the languages once (docs/guide/cpp-transpiler.md, "What differs
// from JavaScript"): a downcast that lost its fields, a WeakMap that outlived its build's arena,
// a literal spreading a record, an absent optional array converted, an accented capital
const REGRESSIONS = [
  "proc-preview-block-houses",
  "proc-preview-station-arch-shed",
  "proc-building-hist-colosseum",
  "proc-preview-airport-grass-field",
  "proc-vehicle-vectron",
  "proc-vehicle-addis-ababa-lrt",
  "proc-vehicle-aec-mammoth-major",
  "proc-vehicle-aero-a10",
  "proc-vehicle-american-truck",
  "proc-vehicle-praga-rv",
  "proc-vehicle-us-well-car",
  "proc-woods-hazel-woodland-edge",
  "proc-vehicle-ciwl-car",
  "proc-preview-block-highrise",
  "proc-vehicle-db-642",
  "proc-vehicle-cd-812",
  "proc-vehicle-cd-640",
  "proc-vehicle-cd-169",
  "proc-vehicle-ns-ddz",
  "proc-vehicle-irisbus-citelis",
  // accepted by the transpiler, but wrong when run: a palette spread into a table without a stated type
  // lost its colours, and a tuple parameter with a null default was never null
  "proc-vehicle-cd-771",
  "proc-vehicle-hydrofoil-ferry",
  // crashed: a list of candidates downcast to the fuller type lost each one's design
  "proc-preview-block-towerblock",
  "proc-preview-block-landmark",
  // did not transpile or compile: an array's length written, `x!` of a type parameter, a spread call last
  "proc-preview-bus-stop-shelter",
  "proc-building-oldtown-gothic",
  "proc-vehicle-western-star-4900",
  // its depth cache is kept from build to build
  "proc-vehicle-cr-crh380am",
  // did not transpile: Object.create, a Record typed by its literal's number keys, module-level destructuring
  // beside other declarations, a chained flatMap, a tuple or a number tested for absence past the end
  "proc-vehicle-jnr-c57",
  "proc-vehicle-solaris-urbino-iv",
  "proc-vehicle-tra-dr2700",
  "proc-vehicle-lms-coronation",
  "proc-vehicle-tra-emu500",
  "proc-vehicle-tra-emu900",
  "proc-vehicle-nyc-hudson-j1",
  "proc-vehicle-db-silberling",
  // transpiled but did not compile: a class's getters destructured, a function with an optional last
  // parameter given as a field's value
  "proc-vehicle-hha-dt3",
  "proc-preview-metro-station-tiled-hall",
  // crashed: a table read with a key cast to one of its names
  "proc-preview-metro-station-vaulted-hall",
];

it.skipIf(!hasCompiler)("builds the designs that once differed in C++ exactly as in TypeScript", async () => {
  const dir = path.resolve(__dirname, "..", "export", "cpp-compare-regressions");
  transpileDesigns(REGRESSIONS, dir);
  process.env.CPP_ROUNDS = "0";
  process.env.CPP_COMBOS = "3";
  try {
    expect(await compareDesigns(REGRESSIONS, dir)).toBe(true);
  } finally {
    delete process.env.CPP_COMBOS;
  }
}, 1_200_000);
