// The TypeScript-to-C++ transpiler (tools/cpp-transpile): the tree designs transpile
// without an unsupported construct, and the tuple rule refuses what a value copy would
// change. The C++ build is compared with the TypeScript one in cppCompare.test.ts
// (full suite), and the runtime's string-to-number conversion with Number().
// Docs: docs/guide/cpp-transpiler.md.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { CppTranspiler, TranspileError } from "../tools/cpp-transpile/transpile.ts";
import { TREE_IDS, transpileDesigns } from "../tools/cpp-transpile/main.ts";

const ROOT = path.resolve(__dirname, "..");
const FIXTURES = path.join(ROOT, "test", "fixtures", "cpp");

function transpileFixtures(names: string[]): string {
  const t = new CppTranspiler(FIXTURES, path.join(ROOT, "tsconfig.json"));
  return t.transpile([{ source: "tuples.ts", names }]).source;
}

// one program per test: building the checker is most of a fixture's time
describe("cpp transpiler: tuples are values", () => {
  it("writes a fresh local tuple in place, and one declared in the loop that writes it", () => {
    const src = transpileFixtures(["freshLocal", "perPass"]);
    expect(src).toContain("rif::Tup<double, 3> v = rif::Tup<double, 3>{{0.0, 0.0, 0.0}};");
  });
  it("refuses writes into a parameter or shared tuple, and a whole use before the writes end", () => {
    let error: unknown;
    try {
      transpileFixtures(["writesParam", "writesShared", "escapesThenWrites"]);
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(TranspileError);
    const lines = (error as Error).message.split("\n").slice(1);
    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain("not a fresh local"); // writesParam
    expect(lines[1]).toContain("not a fresh local"); // writesShared
    expect(lines[2]).toContain("used whole before its element writes end"); // escapesThenWrites
  });
});

describe("cpp transpiler: the tree designs", () => {
  it("transpiles every tree design at every level", () => {
    const out = transpileDesigns(TREE_IDS, path.join(ROOT, "export", "cpp-test"));
    expect(TREE_IDS.length).toBe(13);
    expect(out.modules).toContain("treeKit.ts");
    expect(out.modules).not.toContain("meshBuilder.ts");
    for (const s of out.selected) expect(s.fns.every((f) => f !== null)).toBe(true);
  });
});

const hasCompiler = (() => {
  try {
    execFileSync(process.env.CXX ?? "g++", ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

describe("cpp runtime: rif::toNumber is Number()", () => {
  // strtod, not std::from_chars (absent from Apple's libc++ before macOS 26): a sign
  // after a leading plus, a partial parse, overflow and underflow as JavaScript has them
  const cases = ["0", "-0", "5", "5.", ".5", "-.5", "+1.5", "1e3", "1E-3", "1e", "1e+", "--1", "-+1", "++1", "+-1", "+",
    "1-2", "1.2.3", ".", "-", "e5", "5.e3", "1e400", "-1e400", "1e-400", "-1e-320", "0.1", "123456789012345678901234",
    "  42  ", "", "Infinity", "-Infinity", "0x1f", "0b101", "1_000", "NaN"];
  it.skipIf(!hasCompiler)("converts every case to the same double as Number()", () => {
    const dir = path.join(ROOT, "export", "cpp-runtime-test");
    fs.mkdirSync(dir, { recursive: true });
    const exe = path.join(dir, "to_number");
    const runtime = path.join(ROOT, "tools", "cpp-transpile", "runtime");
    execFileSync(process.env.CXX ?? "g++", ["-std=c++20", "-O0", "-ffp-contract=off", "-fno-fast-math", "-Wall", "-Wextra", "-I", runtime,
      "-o", exe, path.join(FIXTURES, "toNumber_main.cpp"), path.join(runtime, "rif", "runtime.cpp"), path.join(runtime, "rif", "jsmath.cpp")]);
    const out = execFileSync(exe, { input: cases.join("\n") + "\n", encoding: "utf8" }).trim().split("\n");
    expect(out).toHaveLength(cases.length);
    const bits = (d: number) => {
      const v = new DataView(new ArrayBuffer(8));
      v.setFloat64(0, d);
      return v.getBigUint64(0).toString(16).padStart(16, "0");
    };
    cases.forEach((s, i) => {
      const js = Number(s);
      const view = new DataView(new ArrayBuffer(8));
      view.setBigUint64(0, BigInt(`0x${out[i]}`));
      const cpp = view.getFloat64(0);
      if (Number.isNaN(js)) expect(cpp, JSON.stringify(s)).toBeNaN();
      else expect(out[i], JSON.stringify(s)).toBe(bits(js));
    });
  }, 120_000);
});
