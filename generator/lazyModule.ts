// Lets a model's bundle leave out what its design never uses (docs/models/js-format.md).
// A source module holds a whole family: beside each design's functions stand
// tables worked out by calls (`const RAJ = wagonOf({...})`). esbuild must keep
// such a constant even when nothing reads it, as the call might do something
// else, and with it every function the call names -- so one wagon's file
// carried every wagon. Here each module-level constant whose value takes work
// is wrapped in a call marked pure, which esbuild drops when the constant is
// unused and runs exactly as before when it is not.
//
// The rule this rests on: a module-level constant's initialiser must do nothing
// but work out its value. Code that has to run is written as a statement, which
// is always kept.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "esbuild";
import ts from "typescript";

const GENERATOR_DIR = path.dirname(fileURLToPath(import.meta.url));

/** Whether evaluating `node` runs anything esbuild takes for a side effect (a function's body does not run). */
function takesWork(node: ts.Node): boolean {
  if (ts.isFunctionLike(node)) return false;
  if (
    ts.isCallExpression(node) || ts.isNewExpression(node) || ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node) ||
    ts.isSpreadElement(node) || ts.isSpreadAssignment(node) || ts.isTemplateExpression(node) || ts.isTaggedTemplateExpression(node) ||
    ts.isBinaryExpression(node) || ts.isPrefixUnaryExpression(node) || ts.isComputedPropertyName(node)
  ) return true;
  return ts.forEachChild(node, (c) => takesWork(c) || undefined) ?? false;
}

/** `source` with every module-level constant whose value takes work wrapped in a call marked pure. */
export function pureConstants(source: string, file = "module.ts"): string {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.ES2022, false, ts.ScriptKind.TS);
  let out = "";
  let at = 0;
  for (const statement of tree.statements) {
    if (!ts.isVariableStatement(statement) || !(statement.declarationList.flags & ts.NodeFlags.Const)) continue;
    for (const d of statement.declarationList.declarations) {
      if (!d.initializer || !ts.isIdentifier(d.name) || !takesWork(d.initializer)) continue;
      const start = d.initializer.getStart(tree);
      out += `${source.slice(at, start)}/* @__PURE__ */ (() => (${source.slice(start, d.initializer.end)}))()`;
      at = d.initializer.end;
    }
  }
  return out + source.slice(at);
}

const wrapped = new Map<string, { source: string; contents: string }>();

/** Loads the generator's own modules through pureConstants. */
export const lazyModules: Plugin = {
  name: "lazy-modules",
  setup(b) {
    b.onLoad({ filter: /\.ts$/, namespace: "file" }, (a) => {
      if (!a.path.startsWith(GENERATOR_DIR + path.sep)) return null;
      const source = fs.readFileSync(a.path, "utf8");
      let hit = wrapped.get(a.path);
      if (hit?.source !== source) wrapped.set(a.path, (hit = { source, contents: pureConstants(source, a.path) }));
      return { contents: hit.contents, loader: "ts", resolveDir: path.dirname(a.path) };
    });
  },
};
