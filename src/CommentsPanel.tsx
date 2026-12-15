// The model page's Comments section (docs/site/catalog-site.md, "Comments"): the
// visible comments of the model, newest first, with the Rail Island agent's replies
// under them, and a form to add one - name, optional e-mail, text and Cloudflare's
// Turnstile human check. Everything goes through the game's API (src/modelComments.ts);
// the prerendered page carries none of it. The Turnstile script loads only when the
// visitor first touches the form.
import { For, Show, createEffect, createResource, createSignal, on, onCleanup } from "solid-js";
import {
  COMMENT_EMAIL_MAX,
  COMMENT_NAME_MAX,
  COMMENT_TEXT_MAX,
  TURNSTILE_SITE_KEY,
  commentDate,
  draftProblem,
  fetchComments,
  postComment,
  type ModelComment,
} from "./modelComments";

interface Turnstile {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  reset(id?: string): void;
  remove(id: string): void;
}

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const TURNSTILE_SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let turnstileLoad: Promise<Turnstile> | null = null;

/** Load Turnstile's script once per page. */
function loadTurnstile(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  turnstileLoad ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile missing")));
    script.onerror = () => {
      turnstileLoad = null;
      reject(new Error("turnstile failed to load"));
    };
    document.head.appendChild(script);
  });
  return turnstileLoad;
}

export function CommentsPanel(props: { modelId: string }) {
  const [comments, { mutate }] = createResource(() => props.modelId, (id) => fetchComments(id));

  const [name, setName] = createSignal("");
  const [email, setEmail] = createSignal("");
  const [text, setText] = createSignal("");
  const [token, setToken] = createSignal("");
  const [checkFailed, setCheckFailed] = createSignal(false);
  const [sending, setSending] = createSignal(false);
  const [message, setMessage] = createSignal<{ kind: "error" | "done"; text: string } | null>(null);
  const [tried, setTried] = createSignal(false);

  let widgetBox: HTMLDivElement | undefined;
  let widgetId: string | null = null;
  let started = false;

  // Render the human check the first time the visitor touches the form.
  async function startCheck(): Promise<void> {
    if (started || !widgetBox || !TURNSTILE_SITE_KEY) return;
    started = true;
    try {
      const turnstile = await loadTurnstile();
      widgetId = turnstile.render(widgetBox, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: "dark",
        action: "model-comment",
        callback: (t: string) => {
          setToken(t);
          setCheckFailed(false);
        },
        "expired-callback": () => setToken(""),
        "error-callback": () => {
          setToken("");
          setCheckFailed(true);
        },
      });
    } catch {
      started = false;
      setCheckFailed(true);
    }
  }

  function resetCheck(): void {
    setToken("");
    if (widgetId !== null) window.turnstile?.reset(widgetId);
  }

  onCleanup(() => {
    if (widgetId !== null) window.turnstile?.remove(widgetId);
  });

  // Another model's page: a fresh form.
  createEffect(
    on(
      () => props.modelId,
      () => {
        setText("");
        setMessage(null);
        setTried(false);
      },
      { defer: true },
    ),
  );

  const problem = () => draftProblem({ name: name(), email: email(), text: text() });

  async function submit(e: Event): Promise<void> {
    e.preventDefault();
    setTried(true);
    setMessage(null);
    void startCheck();
    const p = problem();
    if (p) {
      setMessage({ kind: "error", text: p });
      return;
    }
    if (!token()) {
      setMessage({ kind: "error", text: "Please complete the human check first." });
      return;
    }
    setSending(true);
    const res = await postComment(props.modelId, { name: name(), email: email(), text: text() }, token());
    setSending(false);
    if (res.ok) {
      mutate((list) => [res.comment, ...(list ?? [])]);
      setText("");
      setTried(false);
      setMessage({ kind: "done", text: "Thank you - your comment is posted." });
      resetCheck();
    } else {
      setMessage({ kind: "error", text: res.message });
      if (res.resetCheck) resetCheck();
    }
  }

  const count = () => (comments.state === "ready" ? comments()!.length : null);

  return (
    <section class="factory-comments" aria-label="Comments">
      <h2 class="factory-comments__title">
        Comments
        <Show when={count() !== null}>
          {" "}
          <span class="factory-muted">({count()})</span>
        </Show>
      </h2>
      <Show
        when={!comments.error}
        fallback={<p class="factory-muted">Comments are unavailable right now.</p>}
      >
        <Show when={comments.state === "ready"} fallback={<p class="factory-muted">Loading the comments...</p>}>
          <Show when={(comments() ?? []).length > 0} fallback={<p class="factory-muted">No comments yet. Be the first.</p>}>
            <ol class="factory-comments__list">
              <For each={comments()}>{(c) => <CommentItem comment={c} />}</For>
            </ol>
          </Show>
        </Show>
        <Show
          when={TURNSTILE_SITE_KEY}
          fallback={<p class="factory-muted">Commenting is not open yet.</p>}
        >
          <form class="factory-comments__form" onSubmit={submit} onFocusIn={() => void startCheck()} noValidate>
            <div class="factory-comments__row">
              <label class="factory-comments__field">
                <span>Name</span>
                <input
                  type="text"
                  autocomplete="nickname"
                  maxLength={COMMENT_NAME_MAX}
                  value={name()}
                  onInput={(e) => setName(e.currentTarget.value)}
                  required
                />
              </label>
              <label class="factory-comments__field">
                <span>
                  E-mail <span class="factory-muted">(optional, never shown - only to mail you a reply)</span>
                </span>
                <input
                  type="email"
                  autocomplete="email"
                  maxLength={COMMENT_EMAIL_MAX}
                  value={email()}
                  onInput={(e) => setEmail(e.currentTarget.value)}
                />
              </label>
            </div>
            <label class="factory-comments__field">
              <span>Comment</span>
              <textarea rows={4} maxLength={COMMENT_TEXT_MAX} value={text()} onInput={(e) => setText(e.currentTarget.value)} required />
              <span class="factory-muted factory-comments__counter">
                {text().length} / {COMMENT_TEXT_MAX.toLocaleString("en")}
              </span>
            </label>
            <div class="factory-comments__check" ref={widgetBox} />
            <Show when={checkFailed()}>
              <p class="factory-error">The human check could not load. Reload the page to try again.</p>
            </Show>
            <Show when={message()}>
              {(m) => (
                <p class={m().kind === "error" ? "factory-error" : "factory-comments__done"} role={m().kind === "error" ? "alert" : "status"}>
                  {m().text}
                </p>
              )}
            </Show>
            <div class="factory-comments__actions">
              <button type="submit" class="factory-comments__send" disabled={sending() || (tried() && !!problem())}>
                {sending() ? "Sending..." : "Post comment"}
              </button>
              <span class="factory-muted">Comments are public. Please be kind.</span>
            </div>
          </form>
        </Show>
      </Show>
    </section>
  );
}

function CommentItem(props: { comment: ModelComment }) {
  return (
    <li class="factory-comment">
      <div class="factory-comment__head">
        <span class="factory-comment__name">{props.comment.name}</span>
        <span class="factory-muted">{commentDate(props.comment.createdAt)}</span>
      </div>
      <p class="factory-comment__text">{props.comment.text}</p>
      <Show when={props.comment.replies.length > 0}>
        <ol class="factory-comment__replies">
          <For each={props.comment.replies}>
            {(r) => (
              <li class="factory-comment factory-comment--reply">
                <div class="factory-comment__head">
                  <span class="factory-comment__name">{r.name}</span>
                  <span class="factory-comment__badge">AI agent</span>
                  <span class="factory-muted">{commentDate(r.createdAt)}</span>
                </div>
                <p class="factory-comment__text">{r.text}</p>
              </li>
            )}
          </For>
        </ol>
      </Show>
    </li>
  );
}
