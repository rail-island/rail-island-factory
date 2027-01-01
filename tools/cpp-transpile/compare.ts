// The C++ transpiler's proof and timing (docs/guide/cpp-transpiler.md): every
// parameter combination the factory's tests build (coverageCombinations), at every
// level of detail the design has, is built twice - by the TypeScript builders and by
// the transpiled C++ (harness/compare_main.cpp) - and the triangle groups are
// compared exactly: materials in order, every position, normal and corner colour as
// Float32 bits, as both hand them on. Then both are timed over the same jobs.
// Writes export/cpp/report.json. Node-only; run through main.ts --compare.

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync, spawn } from "node:child_process";
import { DESIGNS } from "../../generator/generate.ts";
import { coverageCombinations, resolveParams } from "../../generator/design.ts";
import type { MeshCore } from "../../generator/meshCore.ts";
import { HERE, LEVELS } from "./common.ts";

interface Job {
  id: string;
  level: number;
  values: Record<string, string>;
}

interface Mesh {
  name: string;
  pos: Float32Array;
  nrm: Float32Array;
  col: Float32Array;
}

/** The parameter combinations the factory's tests build for a design, defaults resolved. */
export function combinations(id: string): Array<Record<string, string>> {
  const d = DESIGNS.get(id)!;
  if (!d.params?.length) return [{}];
  const all = coverageCombinations(d.params, d.finishParams ?? []);
  // CPP_COMBOS=n: the defaults (the first) and n - 1 others spread evenly, the same every run
  const n = Number(process.env.CPP_COMBOS ?? 0);
  const picked = n > 0 && all.length > n ? Array.from({ length: n }, (_, i) => all[Math.floor((i * all.length) / n)]!) : all;
  return picked.map((c) => resolveParams(d.params!, c));
}

function jobsOf(ids: string[]): Job[] {
  const jobs: Job[] = [];
  for (const id of ids) {
    const d = DESIGNS.get(id)!;
    for (const values of combinations(id)) LEVELS.forEach((l, level) => d[l] && jobs.push({ id, level, values }));
  }
  return jobs;
}

/** A TypeScript build's triangle groups, as the C++ MeshBuilder::toModel copies them. */
function tsMeshes(job: Job): Mesh[] {
  const d = DESIGNS.get(job.id)!;
  const m = d[LEVELS[job.level]!]!(job.values) as unknown as MeshCore;
  const groups = (m as unknown as { groups: Map<string, { pos: number[]; nrm: number[]; col?: number[] }> }).groups;
  return [...groups].map(([name, g]) => ({ name, pos: Float32Array.from(g.pos), nrm: Float32Array.from(g.nrm), col: Float32Array.from(g.col ?? []) }));
}

function readCpp(buf: Buffer, count: number): Array<Mesh[] | null> {
  let o = 0;
  const u32 = () => {
    const v = buf.readUInt32LE(o);
    o += 4;
    return v;
  };
  const floats = () => {
    const n = u32();
    const a = new Float32Array(n);
    for (let i = 0; i < n; i++) a[i] = buf.readFloatLE(o + i * 4);
    o += n * 4;
    return a;
  };
  const out: Array<Mesh[] | null> = [];
  for (let j = 0; j < count; j++) {
    if (u32() !== 0) {
      out.push(null);
      continue;
    }
    const meshes: Mesh[] = [];
    for (let k = u32(); k > 0; k--) {
      const len = u32();
      const name = buf.toString("utf8", o, o + len);
      o += len;
      meshes.push({ name, pos: floats(), nrm: floats(), col: floats() });
    }
    out.push(meshes);
  }
  return out;
}

/** The first difference between two builds, or null when they are identical. */
function diff(a: Mesh[], b: Mesh[]): string | null {
  if (a.length !== b.length) return `${a.length} materials vs ${b.length}`;
  for (let i = 0; i < a.length; i++) {
    const x = a[i]!, y = b[i]!;
    if (x.name !== y.name) return `material ${i}: ${x.name} vs ${y.name}`;
    for (const k of ["pos", "nrm", "col"] as const) {
      const p = x[k], q = y[k];
      if (p.length !== q.length) return `${x.name}.${k}: ${p.length} floats vs ${q.length}`;
      const pb = new Uint32Array(p.buffer, p.byteOffset, p.length), qb = new Uint32Array(q.buffer, q.byteOffset, q.length);
      for (let j = 0; j < p.length; j++) if (pb[j] !== qb[j] && !(Number.isNaN(p[j]) && Number.isNaN(q[j]))) return `${x.name}.${k}[${j}]: ${p[j]} vs ${q[j]}`;
    }
  }
  return null;
}

/**
 * Compiles the transpiled parts with the harness (g++ or $CXX), optimised as the game
 * builds it, a part per job in parallel; a part whose object is newer than it and than
 * the headers is not compiled again.
 */
export async function compileHarness(dir: string): Promise<string> {
  const exe = path.join(dir, "compare_main");
  const cxx = process.env.CXX ?? "g++";
  const flags = ["-std=c++20", "-O2", "-ffp-contract=off", "-fno-fast-math", "-Wall", "-Wextra", "-Wno-misleading-indentation", "-I", dir];
  const objDir = path.join(dir, "obj");
  fs.mkdirSync(objDir, { recursive: true });
  const mtime = (f: string) => (fs.existsSync(f) ? fs.statSync(f).mtimeMs : 0);
  const headers = Math.max(mtime(path.join(dir, "models.h")), ...fs.readdirSync(path.join(dir, "rif")).filter((f) => f.endsWith(".h")).map((f) => mtime(path.join(dir, "rif", f))));
  const sources = [
    path.join(HERE, "harness", "compare_main.cpp"),
    ...fs.readdirSync(dir).filter((f) => /^models.*\.cpp$/.test(f)).sort().map((f) => path.join(dir, f)),
    path.join(dir, "rif", "runtime.cpp"),
    path.join(dir, "rif", "jsmath.cpp"),
  ];
  const objects = sources.map((f) => path.join(objDir, `${path.basename(f, ".cpp")}.o`));
  const todo = sources.map((_, i) => i).filter((i) => mtime(objects[i]!) <= Math.max(mtime(sources[i]!), headers));
  const failed: string[] = [];
  const jobs = Number(process.env.CPP_JOBS ?? os.availableParallelism());
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(jobs, todo.length) }, async () => {
    while (next < todo.length) {
      const i = todo[next++]!;
      await new Promise<void>((done) => {
        const p = spawn(cxx, [...flags, "-c", "-o", objects[i]!, sources[i]!], { stdio: "inherit" });
        p.on("close", (code) => {
          if (code !== 0) {
            failed.push(path.basename(sources[i]!));
            fs.rmSync(objects[i]!, { force: true });
          }
          done();
        });
      });
    }
  }));
  if (failed.length) throw new Error(`C++ compilation failed: ${failed.join(", ")}`);
  execFileSync(cxx, ["-o", exe, ...objects], { stdio: "inherit" });
  return exe;
}

export async function compareDesigns(ids: string[], dir: string): Promise<boolean> {
  const jobs = jobsOf(ids);
  const exe = await compileHarness(dir);
  const jobsFile = path.join(dir, "jobs.txt");
  fs.writeFileSync(jobsFile, jobs.map((j) => `${j.id}\t${j.level}\t${Object.entries(j.values).map(([k, v]) => `${k}=${v}`).join(";")}`).join("\n") + "\n");
  const rounds = Number(process.env.CPP_ROUNDS ?? 5);
  const binFile = path.join(dir, "builds.bin");
  const printed = execFileSync(exe, [jobsFile, binFile, String(rounds)], { encoding: "utf8", maxBuffer: 1 << 26 });
  const timing = (rounds > 0 ? JSON.parse(printed) : { ms: 0, rounds: 0, triangles: 0 }) as { ms: number; rounds: number; triangles: number };
  const cpp = readCpp(fs.readFileSync(binFile), jobs.length);

  let failed = 0;
  const failures: string[] = [];
  for (const [i, job] of jobs.entries()) {
    // give the event loop a turn: a test runner's messages time out after a minute without one
    await new Promise((r) => setImmediate(r));
    let ts: Mesh[] | null = null;
    try {
      ts = tsMeshes(job);
    } catch {
      ts = null;
    }
    const c = cpp[i]!;
    const what = `${job.id} ${LEVELS[job.level]} ${JSON.stringify(job.values)}`;
    if (!ts || !c) {
      if (!ts !== !c) {
        failed++;
        failures.push(`${what}: ${!ts ? "TS threw, C++ built" : "C++ threw, TS built"}`);
      }
      continue;
    }
    const d = diff(ts, c);
    if (d) {
      failed++;
      failures.push(`${what}: ${d}`);
    }
  }

  // TypeScript timing over the same jobs (warm: one round first)
  if (rounds > 0) for (const job of jobs) tsMeshes(job);
  const t0 = performance.now();
  for (let r = 0; r < rounds; r++) for (const job of jobs) tsMeshes(job);
  const tsMs = performance.now() - t0;

  const report = {
    designs: ids.length,
    jobs: jobs.length,
    identical: jobs.length - failed,
    failures,
    timing: rounds > 0 ? { rounds, tsMs: Math.round(tsMs), cppMs: Math.round(timing.ms), speedup: Math.round((tsMs / timing.ms) * 10) / 10, triangles: timing.triangles / rounds } : null,
  };
  fs.writeFileSync(path.join(dir, "report.json"), JSON.stringify(report, null, 2) + "\n");
  const t = report.timing;
  console.log(`compare: ${report.identical}/${report.jobs} builds identical${t ? `; ${rounds} rounds: TypeScript ${t.tsMs} ms, C++ ${t.cppMs} ms (${t.speedup}x)` : ""}`);
  for (const f of failures.slice(0, 20)) console.log(`  ${f}`);
  return failed === 0;
}
