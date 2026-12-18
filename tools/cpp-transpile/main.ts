// The C++ transpiler's driver (docs/guide/cpp-transpiler.md): transpiles the chosen
// designs' builders - every level of detail they have - into C++ (models.h and the
// parts models_NN.cpp), adds the design table the game reads (rif/model.h,
// models_api.cpp) and copies the runtime beside it, into the gitignored export/cpp/. `--compare` then compiles it and
// checks every parameter combination at every level against the TypeScript build
// (compare.ts).
//
//   pnpm cpp:transpile                       every design
//   pnpm cpp:transpile --trees               the tree designs
//   pnpm cpp:transpile --ids=proc-tree-oak   chosen designs
//   pnpm cpp:transpile --compare             and prove them
// Node-only; run with tsx.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DESIGNS, designSource } from "../../generator/generate.ts";
import type { ProceduralDesign } from "../../generator/design.ts";
import { CppTranspiler, TranspileError, type Entry } from "./transpile.ts";
import { HERE, LEVELS, OUT_DIR, ROOT } from "./common.ts";

const GENERATOR_DIR = path.join(ROOT, "generator");
const RUNTIME_FILES = ["runtime.h", "runtime.cpp", "jsmath.h", "jsmath.cpp", "model.h", "mesh_builder.h"];

/** Every design, in the catalog's order: the default selection. */
export const ALL_IDS = [...DESIGNS.keys()];
/** The tree designs (docs/models/trees.md): the first import's selection, and the quick tests'. */
export const TREE_IDS = ALL_IDS.filter((id) => id.startsWith("proc-tree-")).sort();

export interface Selected {
  design: ProceduralDesign;
  source: string;
  /** The builder's export name per level, or null where the design has none. */
  fns: Array<string | null>;
}

export function select(ids: string[]): Selected[] {
  return ids.map((id) => {
    const design = DESIGNS.get(id);
    if (!design) throw new Error(`unknown design ${id}`);
    const fns = LEVELS.map((l) => {
      const f = design[l];
      if (!f) return null;
      if (!f.name || f.name === "build" || f.name === "buildLod") throw new Error(`${id}: ${l} is not a named export (bound builders are not transpiled yet)`);
      return f.name;
    });
    return { design, source: designSource(id), fns };
  });
}

/** A C++ string literal of `s`: ASCII as it is, every other byte of its UTF-8 as an octal escape. */
const cstr = (s: string) =>
  `"${[...Buffer.from(s, "utf8")].map((b) => (b === 0x22 ? '\\"' : b === 0x5c ? "\\\\" : b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : `\\${b.toString(8).padStart(3, "0")}`)).join("")}"`;

/** The design table and `rif::models::build` (model.h) over the transpiled builders. */
function apiSource(sel: Selected[], entryNames: Map<string, string>): string {
  const lines: string[] = ["namespace rif::models {", "namespace {", ""];
  const fnName = (s: Selected, fn: string) => {
    const n = entryNames.get(`${s.source}:${fn}`);
    if (!n) throw new Error(`${s.design.id}: no transpiled ${fn}`);
    return `rif::gen::${n}`;
  };
  sel.forEach((s, i) => {
    const params = s.design.params ?? [];
    params.forEach((p, j) => {
      lines.push(`const ParamValue kValues${i}_${j}[] = {${p.values.map((v) => `{${cstr(v.value)}, ${cstr(v.title)}}`).join(", ")}};`);
    });
    if (params.length) lines.push(`const Param kParams${i}[] = {${params.map((p, j) => `{${cstr(p.name)}, ${cstr(p.title)}, kValues${i}_${j}, ${p.values.length}, ${cstr(p.default)}}`).join(", ")}};`);
  });
  lines.push("", "const Design kDesigns[] = {");
  sel.forEach((s, i) => {
    const n = s.design.params?.length ?? 0;
    lines.push(`  {${cstr(s.design.id)}, ${cstr(s.design.title)}, ${cstr(s.design.catalog?.category ?? "")}, ${n ? `kParams${i}` : "nullptr"}, ${n}, {${s.fns.map((f) => (f ? "true" : "false")).join(", ")}}},`);
  });
  lines.push("};", "", "using Builder = rif::gen::MeshBuilder* (*)(rif::Rec<rif::Str>*);", "const Builder kBuilders[][4] = {");
  for (const s of sel) {
    const fns = s.fns.map((f, l) => {
      if (!f) return "nullptr";
      // a structure page's builder is the set's, bound to the page's type (design.ts boundDesign)
      if (s.design.bound !== undefined) return `[](rif::Rec<rif::Str>* p) { return ${fnName(s, f)}(p, rif::strOf(${cstr(s.design.bound)})); }`;
      const takesParams = (s.design[LEVELS[l]!] as (...a: unknown[]) => unknown).length > 0;
      return takesParams ? `[](rif::Rec<rif::Str>* p) { return ${fnName(s, f)}(p); }` : `[](rif::Rec<rif::Str>*) { return ${fnName(s, f)}(); }`;
    });
    lines.push(`  {${fns.join(", ")}},`);
  }
  lines.push("};", "", "}  // namespace", "");
  lines.push(`const Design* designs() { return kDesigns; }
uint32_t designCount() { return ${sel.length}; }

const Design* findDesign(std::string_view id) {
  for (const auto& d : kDesigns)
    if (id == d.id) return &d;
  return nullptr;
}

ModelOut build(const Design& design, Level level, const Params& params) {
  const auto index = size_t(&design - kDesigns);
  if (index >= ${sel.length}) throw std::invalid_argument("rif::models::build: not a design of this table");
  const Builder fn = kBuilders[index][size_t(level)];
  if (!fn) throw std::invalid_argument(std::string("rif::models::build: ") + design.id + " has no such level");
  rif::gen::initModules();
  rif::BuildScope scope;
  rif::gen::resetBuildState();
  auto* values = rif::Rec<rif::Str>::make();
  for (const auto& [k, v] : params) values->set(rif::strOf(k), rif::strOf(v));
  return fn(values)->toModel();
}

}  // namespace rif::models
`);
  return lines.join("\n");
}

export interface TranspileOutput {
  dir: string;
  stats: Record<string, number>;
  modules: string[];
  selected: Selected[];
}

export function transpileDesigns(ids: string[], dir = OUT_DIR): TranspileOutput {
  const sel = select(ids);
  const bySource = new Map<string, Set<string>>();
  for (const s of sel) for (const f of s.fns) if (f) bySource.set(s.source, (bySource.get(s.source) ?? new Set()).add(f));
  const entries: Entry[] = [...bySource].sort(([a], [b]) => a.localeCompare(b)).map(([source, names]) => ({ source, names: [...names] }));
  const t = new CppTranspiler(GENERATOR_DIR, path.join(ROOT, "tsconfig.json"));
  const result = t.transpile(entries, [{ source: "meshCore.ts", cls: "MeshCore", names: ["constructor", "groups", "palette"] }]);
  fs.mkdirSync(path.join(dir, "rif"), { recursive: true });
  // a file is rewritten only when it changed, so a build reuses the parts it compiled before
  const write = (name: string, text: string) => {
    const f = path.join(dir, name);
    if (!fs.existsSync(f) || fs.readFileSync(f, "utf8") !== text) fs.writeFileSync(f, text);
  };
  const names = result.parts.map((_, i) => `models_${String(i).padStart(2, "0")}.cpp`);
  for (const f of fs.readdirSync(dir)) if (/^models.*\.cpp$/.test(f) && !names.includes(f) && f !== "models_api.cpp") fs.rmSync(path.join(dir, f));
  write("models.h", result.header);
  result.parts.forEach((p, i) => write(names[i]!, p));
  write("models_api.cpp", `// Generated by tools/cpp-transpile: the design table (rif/model.h). Do not edit.\n#include "models.h"\n\n${apiSource(sel, result.entryNames)}`);
  for (const f of RUNTIME_FILES) write(path.join("rif", f), fs.readFileSync(path.join(HERE, "runtime", "rif", f), "utf8"));
  fs.writeFileSync(path.join(dir, "MANIFEST.txt"), [
    "Generated by rail-island-factory tools/cpp-transpile (docs/guide/cpp-transpiler.md). Do not edit.",
    `designs: ${ids.join(" ")}`,
    `modules: ${result.modules.join(" ")}`,
    "",
  ].join("\n"));
  return { dir, stats: result.stats, modules: result.modules, selected: sel };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const ids = arg("ids")?.split(",") ?? (process.argv.includes("--trees") ? TREE_IDS : ALL_IDS);
  const out = arg("out") ?? OUT_DIR;
  try {
    const r = transpileDesigns(ids, path.resolve(out));
    console.log(`transpiled ${ids.length} designs from ${r.modules.length} modules: ${Object.entries(r.stats).map(([k, v]) => `${v} ${k}`).join(", ")} -> ${path.relative(ROOT, r.dir)}`);
  } catch (e) {
    if (e instanceof TranspileError) {
      console.error(e.message);
      process.exit(1);
    }
    throw e;
  }
  if (process.argv.includes("--compare")) {
    const { compareDesigns } = await import("./compare.ts");
    const ok = await compareDesigns(ids, path.resolve(out));
    if (!ok) process.exit(1);
  }
}
