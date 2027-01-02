// A model's history of modifications (docs/site/model-history.md): the table's checks,
// the record the site reads, and finding the models an older AI model made.

import { describe, expect, it } from "vitest";
import { MODEL_HISTORY, historyOf, historyTableProblems, modelsOlderThan, type HistoryEntry } from "../generator/historyTable";
import { catalogRecord, metaEntry } from "../generator/catalog";
import { DESIGNS } from "../generator/generate";

const entry = (over: Partial<HistoryEntry> = {}): HistoryEntry => ({ date: "2027-01-02", kind: "created", by: "Claude Opus 5.6", prompt: "Build it.", ...over });

describe("a model's history", () => {
  it("names existing models with dated, versioned, brief entries", () => {
    expect(historyTableProblems(DESIGNS.keys())).toEqual([]);
    expect(historyOf("proc-vehicle-no-such")).toEqual([]);
    expect(historyOf("constructor")).toEqual([]);
  });

  it("reports a bad table", () => {
    const bad = {
      "proc-x": [entry({ date: "2027-02-30", budget: 10_000 }), entry({ date: "2027-01-01", kind: "changed", by: "Claude Opus", prompt: " " }), entry({ prompt: "a".repeat(241) })],
      "proc-y": [],
    };
    expect(historyTableProblems(["proc-y"], bad)).toEqual([
      "proc-x: no such model",
      "proc-x 2027-02-30: not a YYYY-MM-DD date",
      "proc-x 2027-01-01: older than the entry before it",
      'proc-x 2027-01-01: "Claude Opus" is not a model name with its version, nor "manual"',
      "proc-x 2027-01-01: no prompt",
      "proc-x 2027-01-02: created after an earlier entry",
      "proc-x 2027-01-02: a prompt over 240 characters",
      "proc-y: an empty history",
    ]);
  });

  it("wants the triangle budget of every model made from 2027-01-03 on", () => {
    const made = (over: Partial<HistoryEntry>) => historyTableProblems(["proc-x"], { "proc-x": [entry(over)] });
    expect(made({ date: "2027-01-02" })).toEqual([]);
    expect(made({ date: "2027-01-03" })).toEqual(["proc-x 2027-01-03: no triangle budget"]);
    expect(made({ date: "2027-02-01", kind: "rebuilt" })).toEqual(["proc-x 2027-02-01: no triangle budget"]);
    expect(made({ date: "2027-02-01", kind: "changed" })).toEqual([]);
    expect(made({ date: "2027-01-03", budget: 12_000 })).toEqual([]);
    for (const budget of [0, -1, 1.5, NaN]) expect(made({ kind: "changed", budget })).toEqual(["proc-x 2027-01-02: the triangle budget is not a positive whole number"]);
  });

  it("reaches the catalog record and no game meta entry", () => {
    const facts = { jsBytes: 1, jsGzipBytes: 1, thumbBytes: 1, triangles: 1, vertices: 1, primitives: 1, materials: 1, min: [0, 0, 0] as [number, number, number], max: [1, 1, 1] as [number, number, number] };
    const id = "proc-vehicle-skoda-706-rto";
    const meta = metaEntry(DESIGNS.get(id)!);
    expect("history" in meta).toBe(false);
    expect(catalogRecord(meta, facts).history).toEqual(MODEL_HISTORY[id]);
    // any model without an entry: a named one would gain its history one day
    const bare = [...DESIGNS.values()].find((d) => !(d.id in MODEL_HISTORY))!;
    expect("history" in catalogRecord(metaEntry(bare), facts)).toBe(false);
  });

  it("finds the models an older version made, a repair not making one newer", () => {
    const table = {
      old: [entry({ by: "Claude Sonnet 5" })],
      repaired: [entry({ by: "Claude Opus 5.5" }), entry({ kind: "changed", by: "Claude Opus 6" })],
      rebuilt: [entry({ by: "Claude Opus 5.5" }), entry({ kind: "rebuilt" })],
      later: [entry({ by: "Claude Opus 5.10" })],
      hand: [entry({ by: "manual" })],
      patched: [entry({ kind: "changed" })],
    };
    expect(modelsOlderThan([...Object.keys(table), "none"], [5, 6], table)).toEqual({ older: ["old", "repaired"], unrecorded: ["patched", "none"] });
  });
});
