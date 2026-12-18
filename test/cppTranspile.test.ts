// The TypeScript-to-C++ transpiler (tools/cpp-transpile): the tree designs transpile
// without an unsupported construct, and the tuple rule refuses what a value copy would
// change. The C++ build is compared with the TypeScript one in cppCompare.test.ts
// (full suite), the runtime's string-to-number conversion with Number(), and its
// regular expressions and case mapping with JavaScript's.
// Docs: docs/guide/cpp-transpiler.md.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { CppTranspiler, TranspileError } from "../tools/cpp-transpile/transpile.ts";
import { TREE_IDS, transpileDesigns } from "../tools/cpp-transpile/main.ts";

const ROOT = path.resolve(__dirname, "..");
const FIXTURES = path.join(ROOT, "test", "fixtures", "cpp");

function transpileFixtures(names: string[], source = "tuples.ts"): string {
  const t = new CppTranspiler(FIXTURES, path.join(ROOT, "tsconfig.json"));
  const r = t.transpile([{ source, names }]);
  return [r.header, ...r.parts].join("\n");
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
  it("refuses a tuple tested for truthiness, and accepts the read guarded by the array's length", () => {
    expect(() => transpileFixtures(["mergesRuns"])).toThrow(/unsupported constructs \(1\):\n.*a tuple tested for truthiness/);
    expect(transpileFixtures(["mergesRunsByLength"])).toContain("rif::Opt<rif::Tup<double, 3>> last");
  });
});

describe("cpp transpiler: module rules", () => {
  it("makes module state a build writes per thread and resets it per build; keeps read-only tables shared", () => {
    const src = transpileFixtures(["cached", "paletteSize", "view"], "modules.ts");
    // written by cached(): a cache, a WeakMap and a counter
    expect(src).toContain("extern thread_local rif::Map<rif::Str, rif::Arr<double>*>* CACHE;");
    expect(src).toMatch(/extern thread_local rif::Map<[^>]+>\* SEEN;/);
    expect(src).toContain("extern thread_local double calls;");
    expect(src).toMatch(/void resetState\(\) \{\n {2}CACHE = /);
    expect(src).toContain("void resetBuildState() {\n  m_modules::resetState();\n}");
    // only read: built once and shared
    expect(src).toContain("extern rif::Map<rif::Str, double>* TABLE;");
    expect(src).toContain("extern rif::Rec<Spec*>* BASE;");
  });
  it("keeps a literal that spreads a record a record, and converts an absent array to null", () => {
    const src = transpileFixtures(["cached", "paletteSize", "view"], "modules.ts");
    expect(src).toContain("extern rif::Rec<Spec*>* palette;");
    expect(src).toContain("rif::convArr<Narrow*>(s->list,");
  });
  it("spreads a Partial of the same shape field by field, keeping the literal's value where a field is absent", () => {
    const src = transpileFixtures(["withLivery"], "modules.ts");
    expect(src).toMatch(/if \(!rif::isNullish\((_s\d+)->colour\)\) _obj\d+->colour = \1->colour;/);
    expect(src).not.toMatch(/\*_obj\d+ = \*_s\d+;/);
  });
  it("stops an optional chain at its first nullish link, the links after it included", () => {
    const src = transpileFixtures(["firstTrailerKind"], "modules.ts");
    expect(src).toMatch(/if \(rif::isNullish\((_o\d+)\)\) return \{\}; return \1->kind; \}\(\) == rif::Str\("logs"\)/);
  });
  it("refuses `this` cast to a structural type, which C++ would copy", () => {
    expect(() => transpileFixtures(["castsThis"], "modules.ts")).toThrow(/unsupported constructs \(1\):\n.*`this` cast to a structural type: C\+\+ copies the object/);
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

describe("cpp runtime: rif regular expressions and case mapping are JavaScript's", () => {
  // the models' own patterns first, then the engine's corners: alternation, lazy and
  // bounded repeats, classes, anchors, word boundaries, groups, backreferences, case
  type Case = [op: "test" | "search" | "match" | "split" | "replace" | "upper" | "upcase" | "downcase", body: string, flags: string, subject: string, by?: string];
  const cases: Case[] = [
    ["replace", " ", "g", "a b  c", "_"],
    ["replace", "-\\d$", "", "proc-tree-oak-3", ""],
    ["replace", "\\D", "g", "a1b22c333", ""],
    ["replace", "^(proc-vehicle-|veh-)", "", "proc-vehicle-bus-12", ""],
    ["replace", "^(proc-vehicle-|veh-)", "", "veh-cart", "$1|$&|$$"],
    ["replace", "^bld-", "", "bld-house-bld-", ""],
    ["upper", "-([a-z0-9])", "g", "steam-loco-4-car"],
    ["upper", "_([a-z0-9])", "g", "top_speed_x"],
    ["test", "[A-Z]", "", "abcD"],
    ["test", "[A-Z]", "", "abcd"],
    ["test", "[\\s.:/\\[\\]]", "", "a[b"],
    ["test", "[\\s.:/\\[\\]]", "", "ab-c"],
    ["test", "^(left|right)", "", "rightDoor"],
    ["test", "^(time|state|motion|flaps|droop|spin)", "", "droopNose"],
    ["test", "^[a-z0-9-]+$", "", "proc-tree-1"],
    ["test", "^[a-z0-9-]+$", "", "proc_tree"],
    ["test", "^proc-(building|vehicle|tree|woods|prop|preview|char|animal)", "", "proc-woods-x"],
    ["test", "glass", "", "frosted-glass"],
    ["test", "glass|frosted", "i", "FROSTED"],
    ["test", "power-plant|chemical-factory", "", "big-chemical-factory-2"],
    ["match", "(a+?)(b*)", "", "aaabbb"],
    ["match", "a{2,3}", "g", "aaaaaaa"],
    ["match", "(x)?y", "", "y"],
    ["match", "(\\w)\\1", "g", "aabbcd ee"],
    ["match", "\\bfo\\w*", "gi", "Foo food afoot fo"],
    ["match", "[^a-c]+", "g", "abxyzcab12"],
    ["match", "(?:ab)+c", "", "xxababcab"],
    ["match", ".*?(\\d+)$", "", "abc 123"],
    ["match", "z", "", "abc"],
    ["search", "\\d", "", "abc4d"],
    ["search", "q", "", "abc"],
    ["split", "\\s*,\\s*", "", "a , b,c ,d"],
    ["split", "(-)", "", "a-b-c"],
    ["split", "", "", "abc"],
    ["replace", "(\\d+)-(\\d+)", "g", "1-2 and 30-40", "$2:$1"],
    ["replace", "x*", "g", "abc", "-"],
    ["replace", "^|$", "g", "mid", "|"],
    // the lettering's titles: Czech, German, French, Greek and Cyrillic, and the specials
    ["upcase", "", "", "\u010Cesk\u00E9 dr\u00E1hy, \u017Elu\u0165ou\u010Dk\u00FD k\u016F\u0148 \u00FAp\u011Bl \u010F\u00E1belsk\u00E9 \u00F3dy"],
    ["downcase", "", "", "\u010CESK\u00C9 DR\u00C1HY, \u017DLU\u0164OU\u010CK\u00DD K\u016E\u0147 \u00DAP\u011AL \u010E\u00C1BELSK\u00C9 \u00D3DY"],
    ["upcase", "", "", "Stra\u00DFe Soci\u00E9t\u00E9 \u0141\u00F3d\u017A \u00FF \u0149 \u0131 \u017F \u00B5"],
    ["downcase", "", "", "STRASSE SOCI\u00C9T\u00C9 \u0141\u00D3D\u0179 \u0178 \u0130"],
    ["upcase", "", "", "\u03B1\u03B2\u03B3 \u03C2 \u03AC\u03AD\u03AE\u03AF\u03CC\u03CD\u03CE \u0436\u0451\u043B\u0442\u044B\u0439"],
    ["downcase", "", "", "\u0391\u0392\u0393 \u0386\u0388\u0389\u038A\u038C\u038E\u038F \u0416\u0401\u041B\u0422\u042B\u0419 \u0402"],
  ];
  it.skipIf(!hasCompiler)("gives the same result as JavaScript for every case", () => {
    const dir = path.join(ROOT, "export", "cpp-runtime-test");
    fs.mkdirSync(dir, { recursive: true });
    const exe = path.join(dir, "strings");
    const runtime = path.join(ROOT, "tools", "cpp-transpile", "runtime");
    execFileSync(process.env.CXX ?? "g++", ["-std=c++20", "-O0", "-ffp-contract=off", "-fno-fast-math", "-Wall", "-Wextra", "-I", runtime,
      "-o", exe, path.join(FIXTURES, "strings_main.cpp"), path.join(runtime, "rif", "runtime.cpp"), path.join(runtime, "rif", "jsmath.cpp")]);
    const input = cases.map((c) => c.filter((x) => x !== undefined).join("\t")).join("\n") + "\n";
    const out = execFileSync(exe, { input, encoding: "utf8" }).split("\n").slice(0, cases.length);
    const list = (a: (string | undefined)[] | null) => (a ? a.map((x) => x ?? "").join("\x1f") : "null");
    cases.forEach(([op, body, flags, s, by], i) => {
      const re = new RegExp(body, flags);
      const js =
        op === "test" ? String(re.test(s))
        : op === "search" ? String(s.search(re))
        : op === "match" ? list(s.match(re))
        : op === "split" ? list(s.split(re))
        : op === "replace" ? s.replace(re, by!)
        : op === "upcase" ? s.toUpperCase()
        : op === "downcase" ? s.toLowerCase()
        : s.replace(re, (_m: string, g?: string) => (g ?? "").toUpperCase());
      expect(out[i], JSON.stringify(cases[i])).toBe(js);
    });
  }, 120_000);
});
