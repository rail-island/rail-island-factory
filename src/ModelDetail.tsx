// One model as a page: the interactive 3D preview and the whole spec sheet, with
// arrows stepping through the CURRENT filtered and sorted list -- so "next" means
// next in what the visitor is looking at. Escape goes back; the arrow keys step,
// unless a slider or a select has the focus (pageKey).
//
// The side panel has up to four tabs: the spec list, the procedural source tree
// (SourceTreePanel), fetched from tree/<id>.json only once that tab is open, and
// the source images the model was made from (refs/<id>/..., listed in the catalog
// record), and the history of its modifications (historyTable.ts); the last two are
// shown only for a model that has any.
//
// A rigged vehicle (steered wheels, an articulated body) gets a Pose block: a
// slider for the steering and one per hinge, which pose the preview through the
// model's own JS module -- the code the game is to call.
//
// "Add to export" puts the model, at the parameter values on screen, on the export
// list (exportList.ts, the app bar's Export panel); the same model may be listed
// once per variant. A vehicle OpenTTD can hold also gets, over the stage, a
// "3D / OpenTTD" switch (OpenttdPreview: the variant drawn into a prerendered
// OpenTTD scene) and "Download for OpenTTD", a GRF of its preset variants and
// formations in one click (docs/site/openttd-export.md).
//
// A model with sounds (a vehicle's horn and engine, a building's bell) gets a
// Sounds block (SoundsPanel) that plays the variant on screen's.
//
// A parametric model gets a Parameters block above the tabs: a <select> per enum
// parameter. Choosing a value rebuilds the preview from the model's JS module
// (ModelViewer); the source tree describes the default build, so its highlight
// and picking pause while another value is chosen.

import { CommentsPanel } from "./CommentsPanel";
import { For, Match, Show, Suspense, Switch, createEffect, createMemo, createResource, createSignal, lazy, on, onCleanup } from "solid-js";
import { Link } from "./Link";
import {
  type DetailChoice,
  previewLod,
  COLUMNS, effectiveParams, formatBytes, isDefaultParams, nonDefaultParams, offeredValues, pageKey, poseControls, poseOf,
  type DetailTab, type Stage, type PoseValues, type PreviewLod, type Row,
} from "./catalogQuery";
import { indexTree, type SourceTree } from "./sourceTreeView";
import { FileCell } from "./ModelTable";
import { VariantThumb } from "./VariantThumb";
import { SourceTreePanel } from "./SourceTreePanel";
import { SoundsPanel } from "./SoundsPanel";
import { download } from "./download";
import type { ExportProgress } from "./exportRun";
import { openttdFeature } from "./openttd/properties";
import { modelFacts, modelSummary } from "./pageMeta";

// three and OrbitControls arrive only once somebody opens a model.
const ModelViewer = lazy(() => import("./ModelViewer").then((m) => ({ default: m.ModelViewer })));
// the OpenTTD view and its sprite renderer, only once somebody switches to it
const OpenttdPreview = lazy(() => import("./OpenttdPreview").then((m) => ({ default: m.OpenttdPreview })));

/** A modification's kind as the History tab names it. */
const HISTORY_KINDS = { created: "Created", rebuilt: "Rebuilt", changed: "Changed" } as const;

async function loadTree(id: string): Promise<SourceTree> {
  const res = await fetch(`/tree/${encodeURIComponent(id)}.json`);
  // `vite` serves index.html for a missing file, so check the type as well.
  if (!res.ok || !(res.headers.get("content-type") ?? "").includes("json")) {
    throw new Error("This model has no source tree - run `pnpm build:models`.");
  }
  return (await res.json()) as SourceTree;
}

export function ModelDetail(props: {
  record: Row;
  /** Position within the current list, 1-based; 0 when the model is filtered out. */
  index: number;
  total: number;
  onStep: (delta: number) => void;
  /** The URL the previous (-1) or next (1) model's page has: the step buttons are links to it. */
  stepHref: (delta: number) => string;
  onClose: () => void;
  tab: DetailTab;
  /** The selected source-tree node, or null. */
  node: string | null;
  onTab: (tab: DetailTab) => void;
  onNode: (id: string | null) => void;
  /** The stage on screen (from the URL, `#stage=openttd`), and the setter. Kept while stepping. */
  stage: Stage;
  onStage: (stage: Stage) => void;
  /** The chosen parameter values (from the URL), and the setter, which keeps only non-defaults. */
  params: Record<string, string>;
  onParams: (params: Record<string, string>) => void;
  /** The load the viewer shows (`?load=`, a Chains card's commodity), or null for the model's first. */
  load?: string | null;
  /** The viewer's Load select changed (a commodity, or `empty`). */
  onLoad?: (load: string) => void;
  /** Whether the variant on screen is already in the export list. */
  exported: boolean;
  /** Add the variant on screen (the chosen parameter values) to the export list. */
  onAddExport: () => void;
  /** Open another page of the site by its path (a fact's link: the maker's, the country's, the OpenTTD page). */
  onGo: (path: string) => void;
}) {
  // Keep the chosen level while stepping between models. Unsupported Max detail
  // falls back to full; unsupported coarse detail falls back to low.
  const [detail, setDetail] = createSignal<DetailChoice>("full");
  const lod = createMemo<PreviewLod>(() => previewLod(props.record, detail()));
  const [triangles, setTriangles] = createSignal<number>();
  const values = createMemo(() => effectiveParams(props.record, props.params));
  const atDefaults = createMemo(() => isDefaultParams(props.record, values()));
  const choose = (name: string, value: string) => props.onParams(nonDefaultParams(props.record, { ...values(), [name]: value }));
  // A rigged model's pose: slider values in degrees, back to rest for every new model.
  const controls = createMemo(() => poseControls(props.record));
  const [pose, setPose] = createSignal<PoseValues>({});
  createEffect(on(() => props.record.id, () => setPose({})));
  const posed = createMemo(() => (controls().length ? poseOf(props.record, pose()) : null));
  // the stage: the 3D viewer or the OpenTTD view (OpenttdPreview), for a vehicle OpenTTD can hold
  const exportable = createMemo(() => openttdFeature(props.record) !== null);
  // a model without an OpenTTD view drops a `#stage=openttd` it was linked or stepped to
  const stage = createMemo<Stage>(() => (exportable() ? props.stage : "3d"));
  createEffect(() => !exportable() && props.stage !== "3d" && props.onStage("3d"));
  // the one-click download (exportRun.ts exportModelGrf): the model's presets and formations
  const [grfProgress, setGrfProgress] = createSignal<ExportProgress | null>(null);
  const [grfError, setGrfError] = createSignal<string | null>(null);
  let grfAbort: AbortController | null = null;
  onCleanup(() => grfAbort?.abort());
  const downloadGrf = async () => {
    setGrfError(null);
    grfAbort = new AbortController();
    const signal = grfAbort.signal;
    const record = props.record;
    setGrfProgress({ done: 0, total: 1, label: "Loading the exporter" });
    try {
      const { exportModelGrf } = await import("./exportRun");
      const result = await exportModelGrf(record, setGrfProgress, signal);
      download(result.blob, result.fileName);
    } catch (e) {
      if (!signal.aborted) setGrfError((e as Error).message);
    } finally {
      setGrfProgress(null);
    }
  };
  const [tree] = createResource(() => (props.tab === "source" ? props.record.id : false), loadTree);
  // Only this model's tree: after a step the previous one lingers until the next lands.
  const index = createMemo(() => {
    const t = tree.error ? undefined : tree();
    return t && t.id === props.record.id ? indexTree(t) : null;
  });

  createEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const action = pageKey(e.key, e.target);
      if (action === "close") props.onClose();
      else if (action !== null) props.onStep(action);
    };
    window.addEventListener("keydown", onKey);
    onCleanup(() => window.removeEventListener("keydown", onKey));
  });

  const specs = () => COLUMNS.filter((c) => c.key !== "title" && (!c.only || c.only(props.record)));
  // An export built before source images existed has no list.
  const references = () => props.record.references ?? [];
  const links = () => props.record.links ?? [];
  /** What was done to the model, newest first. */
  const history = () => [...(props.record.history ?? [])].reverse();
  const tabs = () =>
    ([["specs", "Specs"], ["source", "Source"], ["references", "Sources"], ["history", "History"]] as const).filter(
      ([tab]) =>
        (tab !== "references" || references().length > 0 || links().length > 0 || props.tab === "references") &&
        // a city block ships no source tree (docs/models/source-tree.md)
        (tab !== "history" || history().length > 0 || props.tab === "history") &&
        (tab !== "source" || !props.record.noSourceTree || props.tab === "source"),
    );

  return (
    <section class="factory-detail" aria-label={props.record.title}>
      <div class="factory-detail__stage">
        <Show when={exportable()}>
          <div class="factory-stage__bar">
            <div class="factory-segmented" role="tablist" aria-label="View">
              <For each={[["3d", "3D model"], ["openttd", "OpenTTD"]] as const}>
                {([key, label]) => (
                  <button
                    type="button"
                    role="tab"
                    class="factory-segmented__item"
                    classList={{ "factory-segmented__item--active": stage() === key }}
                    aria-selected={stage() === key}
                    onClick={() => props.onStage(key)}
                  >
                    {label}
                  </button>
                )}
              </For>
            </div>
            <Show
              when={grfProgress()}
              fallback={
                <button
                  type="button"
                  class="factory-btn factory-stage__download"
                  classList={{ "factory-stage__download--primary": stage() === "openttd" }}
                  onClick={() => void downloadGrf()}
                  title="A GRF of this model's preset variants and formations"
                  aria-label="Download for OpenTTD"
                >
                  <svg class="factory-stage__icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 4v11m0 0-5-5m5 5 5-5M5 19h14" />
                  </svg>
                  <span><span class="factory-stage__long">Download for </span>OpenTTD</span>
                </button>
              }
            >
              {(p) => (
                <span class="factory-stage__progress" aria-live="polite">
                  <progress max={p().total || 1} value={p().done} /> {p().label}
                  <button type="button" class="factory-btn" onClick={() => grfAbort?.abort()}>Cancel</button>
                </span>
              )}
            </Show>
          </div>
        </Show>
        <Show when={grfError()}>
          <p class="factory-error factory-stage__error">{grfError()}</p>
        </Show>
        <Suspense fallback={<div class="factory-viewer factory-viewer--pending" />}>
          <Show
            when={stage() === "openttd"}
            fallback={
              <ModelViewer
                record={props.record}
                lod={lod()}
                onTriangles={setTriangles}
                params={values()}
                tree={props.tab === "source" && atDefaults() && !lod() ? index() : null}
                selected={props.node}
                onPick={props.onNode}
                pose={posed()}
                load={props.load}
                onLoad={props.onLoad}
              />
            }
          >
            <OpenttdPreview record={props.record} />
          </Show>
        </Suspense>
      </div>
      <div class="factory-detail__specs">
        <div class="factory-detail__nav">
          <StepLink delta={-1} total={props.total} href={props.stepHref(-1)} onStep={props.onStep} />
          <span class="factory-muted">{props.index > 0 ? `${props.index} of ${props.total}` : `not in the current list`}</span>
          <StepLink delta={1} total={props.total} href={props.stepHref(1)} onStep={props.onStep} />
        </div>
        <Show when={props.record.draft}>
          <span class="factory-draft" title="Not yet confirmed into the catalog: not exported to the game">
            {props.record.inbox ? "Inbox" : "Draft"}
          </span>
        </Show>
        {/* what the model shows: the blurb, the real-world facts (linked to their pages) and the generated summary; the prerendered page carries the same */}
        <section class="factory-about" aria-label="About this model">
          <Show when={props.record.blurb}>{(b) => <p class="factory-about__blurb">{b()}</p>}</Show>
          <Show when={modelFacts(props.record).length > 0}>
            <dl class="factory-about__facts">
              <For each={modelFacts(props.record)}>
                {(f) => (
                  <div class="factory-spec">
                    <dt>{f.label}</dt>
                    <dd>
                      <Show when={f.path} fallback={f.value}>
                        {(path) => (
                          <Link class="factory-link" href={path()} onNavigate={() => props.onGo(path())}>
                            {f.value}
                          </Link>
                        )}
                      </Show>
                    </dd>
                  </div>
                )}
              </For>
            </dl>
          </Show>
          <p class="factory-muted factory-about__summary">{modelSummary(props.record)}</p>
        </section>
        {/* a site preview (proc-preview-*) is a drawing of what the game builds, not a model to take away */}
        <Show when={!props.record.id.startsWith("proc-preview-")}>
          <button type="button" class="factory-btn factory-detail__export" disabled={props.exported} onClick={() => props.onAddExport()}>
            {props.exported ? "In the export" : "Add to export"}
          </button>
        </Show>
        <label class="factory-param">
          <span>Level of detail</span>
          <select aria-label="Level of detail" value={typeof lod() === "string" ? (lod() as DetailChoice) : lod() ? "low" : "full"} onChange={(e) => setDetail(e.currentTarget.value as DetailChoice)}>
            <Show when={props.record.maxDetail}>
              <option value="max">Max detail</option>
            </Show>
            <option value="full">Full detail</option>
            <option value="low">Low (LOD)</option>
            <Show when={props.record.coarse}>
              <option value="coarse">Coarse (distant forest)</option>
            </Show>
          </select>
        </label>
        <p class="factory-muted" aria-live="polite">
          Preview: {triangles() ?? "..."} triangles{lod() === "max" ? " (max detail)" : lod() === "coarse" ? " (coarse)" : lod() ? " (LOD)" : " (full detail)"}
        </p>
        {/* the model's own parameters, then the fixtures its site preview is drawn at */}
        <For each={[{ legend: "Parameters", preview: false }, { legend: "Preview parameters", preview: true }]}>
          {(section) => (
            <Show when={(props.record.params ?? []).some((p) => !!p.preview === section.preview)}>
              <fieldset class="factory-params">
                <legend>{section.legend}</legend>
                <For each={(props.record.params ?? []).filter((p) => !!p.preview === section.preview && values()[p.name] !== undefined)}>
                  {(p) => (
                    <label class="factory-param">
                      <span>{p.title}</span>
                      <select id={`param-${p.name}`} value={values()[p.name]} onChange={(e) => choose(p.name, e.currentTarget.value)}>
                        <For each={offeredValues(p, values())}>{(v) => <option value={v.value}>{v.value === p.default ? `${v.title} (default)` : v.title}</option>}</For>
                      </select>
                    </label>
                  )}
                </For>
                <Show when={section.preview}>
                  <p class="factory-muted factory-params__note">The game sets these from the world it builds in.</p>
                </Show>
                <Show when={!section.preview && !atDefaults()}>
                  <p class="factory-muted factory-params__note">The thumbnail and source tree show the defaults.</p>
                </Show>
              </fieldset>
            </Show>
          )}
        </For>
        <Show when={controls().length > 0 && !lod()}>
          <fieldset class="factory-params factory-pose">
            <legend>Pose</legend>
            <For each={controls()}>
              {(c) => (
                <label class="factory-param factory-pose__row">
                  <span>{c.label}</span>
                  <input
                    type="range"
                    id={`pose-${c.key}`}
                    min={-c.max}
                    max={c.max}
                    step="1"
                    value={pose()[c.key] ?? 0}
                    onInput={(e) => setPose({ ...pose(), [c.key]: Number(e.currentTarget.value) })}
                  />
                  <output for={`pose-${c.key}`} class="factory-pose__value">{`${pose()[c.key] ?? 0}\u00b0`}</output>
                </label>
              )}
            </For>
            <div class="factory-pose__foot">
              <p class="factory-muted factory-params__note">Posed by the model's JS module (pose, renderJoint), as the game would; + turns counter-clockwise seen from above.</p>
              <button type="button" class="factory-btn" onClick={() => setPose({})} disabled={Object.values(pose()).every((v) => v === 0)}>
                Reset
              </button>
            </div>
          </fieldset>
        </Show>
        <SoundsPanel id={props.record.id} game={props.record.game} nonDefault={nonDefaultParams(props.record, values())} />
        <div class="factory-tabs" role="tablist">
          <For each={tabs()}>
            {([tab, label]) => (
              <button
                type="button"
                role="tab"
                class="factory-tab"
                classList={{ "factory-tab--active": props.tab === tab }}
                aria-selected={props.tab === tab}
                onClick={() => props.onTab(tab)}
              >
                {label}
              </button>
            )}
          </For>
        </div>
        <Switch>
          <Match when={props.tab === "specs"}>
            {/* A side view at 16 px per metre (half its pixels), so vehicles compare by length. */}
            {import.meta.env.DEV || props.record.draft ? (
              // `pnpm dev` writes no thumbnails, nor does the build for a draft: the browser renders the default (VariantThumb)
              <VariantThumb record={props.record} params={{}} size="large" title={`${props.record.title} thumbnail`} />
            ) : (
              <img
                class="factory-detail__thumb"
                src={`/${props.record.thumbUrl}`}
                alt={`${props.record.title} thumbnail`}
                width={props.record.thumbSide ? Math.round(props.record.thumbSide.widthM * 16) : 160}
                height={props.record.thumbSide ? Math.round(props.record.thumbSide.heightM * 16) : 160}
              />
            )}
            <dl class="factory-specs">
              <For each={specs()}>
                {(c) => (
                  <div class="factory-spec">
                    <dt>{c.label}</dt>
                    <dd>
                      <FileCell row={props.record} col={c} />
                      {c.unit ? ` ${c.unit}` : ""}
                    </dd>
                  </div>
                )}
              </For>
            </dl>
          </Match>
          <Match when={props.tab === "history"}>
            <Show when={history().length > 0} fallback={<p class="factory-muted">No modifications are recorded for this model.</p>}>
              <ol class="factory-history">
                <For each={history()}>
                  {(h) => (
                    <li>
                      <p class="factory-history__head">
                        <time dateTime={h.date}>{h.date}</time>
                        <span class="factory-history__kind">{HISTORY_KINDS[h.kind]}</span>
                        <span class="factory-muted">{h.by === "manual" ? "by hand" : h.by}</span>
                        <Show when={h.budget}>
                          {(budget) => <span class="factory-muted">budget {budget().toLocaleString("en-US")} triangles</span>}
                        </Show>
                      </p>
                      <p class="factory-history__prompt">{h.prompt}</p>
                    </li>
                  )}
                </For>
              </ol>
            </Show>
          </Match>
          <Match when={props.tab === "references"}>
            <Show when={links().length > 0}>
              <ul class="factory-links">
                <For each={links()}>
                  {(l) => (
                    <li>
                      <a href={l.url} target="_blank" rel="noopener">
                        {l.title}
                      </a>
                      <span class="factory-muted factory-links__host">{hostOf(l.url)}</span>
                    </li>
                  )}
                </For>
              </ul>
            </Show>
            <Show when={references().length > 0} fallback={<Show when={links().length === 0}><p class="factory-muted">This model has no source images or links.</p></Show>}>
              <ul class="factory-refs">
                <For each={references()}>
                  {(ref) => (
                    <li class="factory-ref">
                      <a href={`/${ref.url}`} target="_blank" rel="noopener" title="Open full size">
                        <img
                          src={`/${ref.url}`}
                          alt={ref.name}
                          loading="lazy"
                          class={/\.(bmp|gif)$/i.test(ref.name) ? "factory-ref__img factory-ref__img--pixel" : "factory-ref__img"}
                        />
                      </a>
                      <span class="factory-ref__name">{ref.name}</span>
                      <span class="factory-muted">{formatBytes(ref.bytes)}</span>
                    </li>
                  )}
                </For>
              </ul>
            </Show>
          </Match>
          <Match when={tree.error}>
            <p class="factory-error">{(tree.error as Error).message}</p>
          </Match>
          <Match when={index()}>
            {(ix) => (
              <>
                <Show when={!atDefaults() || lod()}>
                  <p class="factory-muted">The source tree is the default build's; highlight and picking return with the default parameters and full detail.</p>
                </Show>
                <SourceTreePanel index={ix()} selected={props.node} onSelect={props.onNode} />
              </>
            )}
          </Match>
          <Match when={true}>
            <p class="factory-muted">Loading the source tree...</p>
          </Match>
        </Switch>
        <CommentsPanel modelId={props.record.id} />
      </div>
    </section>
  );
}

/** A link's host name, shown beside its title ("en.wikipedia.org"). */
function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

/** The previous or next model: a link to its page, or a disabled button when the list has no other model. */
function StepLink(props: { delta: -1 | 1; total: number; href: string; onStep: (delta: number) => void }) {
  const label = () => (props.delta < 0 ? "Previous model" : "Next model");
  const arrow = () => (props.delta < 0 ? "\u2190" : "\u2192");
  return (
    <Show
      when={props.total >= 2}
      fallback={
        <button type="button" class="factory-btn" disabled aria-label={label()}>
          {arrow()}
        </button>
      }
    >
      <Link class="factory-btn" href={props.href} onNavigate={() => props.onStep(props.delta)} aria-label={label()}>
        {arrow()}
      </Link>
    </Show>
  );
}
