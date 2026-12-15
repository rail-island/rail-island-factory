// The model page's comments (docs/site/catalog-site.md, "Comments") and the app bar's
// links (same document, "The app bar"). The comments live in the game's API
// (rail-island-webapp docs/backend/model-comments.md); this checks the client's side
// of that contract - the URL, what a list or a post answer is rebuilt into, the form's
// checks and the words for each refusal - with a fake fetch, and that the app bar's
// logo goes home, "Play now" to the game and "Add your model" is gone.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  COMMENT_NAME_MAX,
  COMMENT_TEXT_MAX,
  COMMENTS_API,
  TURNSTILE_SITE_KEY,
  TURNSTILE_TEST_SITE_KEY,
  commentDate,
  commentsUrl,
  draftProblem,
  fetchComments,
  parseComments,
  postComment,
  postErrorMessage,
} from "../src/modelComments";

const MODEL = "proc-vehicle-tatra-t3";
const draft = { name: "Jana", email: "", text: "Lovely tram!" };

function fakeFetch(status: number, body: unknown, seen: { url?: string; init?: RequestInit } = {}): typeof fetch {
  return (async (url: string, init?: RequestInit) => {
    seen.url = url;
    seen.init = init;
    return new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  }) as unknown as typeof fetch;
}

describe("the comment API's address", () => {
  it("is the game's production host, one path per model", () => {
    expect(COMMENTS_API).toBe("https://play.railisland.com");
    expect(commentsUrl(MODEL)).toBe("https://play.railisland.com/api/model-comments/proc-vehicle-tatra-t3");
    expect(commentsUrl(MODEL, "http://localhost:5173/")).toBe("http://localhost:5173/api/model-comments/proc-vehicle-tatra-t3");
  });

  it("uses Turnstile's always-pass key on a dev server", () => {
    // vitest runs with import.meta.env.DEV; a production build without
    // VITE_TURNSTILE_SITE_KEY gets "" and shows the list without the form.
    expect(TURNSTILE_SITE_KEY).toBe(TURNSTILE_TEST_SITE_KEY);
  });
});

describe("reading", () => {
  it("rebuilds the list and drops malformed entries", () => {
    const list = parseComments({
      comments: [
        { id: "a", modelId: MODEL, name: "Jana", text: "Hi", createdAt: 5, replies: [{ id: "r", name: "Rail Island agent", text: "Thanks", createdAt: 6 }, { id: "", text: "x" }] },
        { id: "", text: "no id" },
        "junk",
        { id: "b", modelId: MODEL, name: "Petr", text: "Yo", createdAt: 4 },
      ],
    });
    expect(list.map((c) => c.id)).toEqual(["a", "b"]);
    expect(list[0].replies).toEqual([{ id: "r", name: "Rail Island agent", text: "Thanks", createdAt: 6 }]);
    expect(list[1].replies).toEqual([]);
    expect(parseComments(null)).toEqual([]);
    expect(parseComments({ comments: "x" })).toEqual([]);
  });

  it("fetches one model's comments, and throws on an error answer", async () => {
    const seen: { url?: string } = {};
    const list = await fetchComments(MODEL, fakeFetch(200, { comments: [{ id: "a", text: "Hi", name: "J", createdAt: 1 }] }, seen));
    expect(seen.url).toBe(commentsUrl(MODEL));
    expect(list).toHaveLength(1);
    await expect(fetchComments(MODEL, fakeFetch(500, { error: "x" }))).rejects.toThrow(/500/);
  });
});

describe("the form's checks", () => {
  it("needs a name and words, and an e-mail only when it looks like one", () => {
    expect(draftProblem(draft)).toBeNull();
    expect(draftProblem({ ...draft, email: "jana@example.com" })).toBeNull();
    expect(draftProblem({ ...draft, name: " " })).toMatch(/name/);
    expect(draftProblem({ ...draft, text: "" })).toMatch(/comment/);
    expect(draftProblem({ ...draft, email: "nope" })).toMatch(/e-mail/);
    expect(draftProblem({ ...draft, name: "x".repeat(COMMENT_NAME_MAX + 1) })).toMatch(/longer/);
    expect(draftProblem({ ...draft, text: "x".repeat(COMMENT_TEXT_MAX + 1) })).toMatch(/longer/);
  });
});

describe("posting", () => {
  it("sends the trimmed draft with the token and returns the stored comment", async () => {
    const seen: { url?: string; init?: RequestInit } = {};
    const res = await postComment(
      MODEL,
      { name: " Jana ", email: " j@x.cz ", text: " Hi \n" },
      "tok",
      fakeFetch(201, { comment: { id: "a", modelId: MODEL, name: "Jana", text: "Hi", createdAt: 1, replies: [] } }, seen),
    );
    expect(res).toEqual({ ok: true, comment: { id: "a", modelId: MODEL, name: "Jana", text: "Hi", createdAt: 1, replies: [] } });
    expect(seen.init?.method).toBe("POST");
    expect(seen.init?.credentials).toBeUndefined();
    expect(JSON.parse(String(seen.init?.body))).toEqual({ name: "Jana", email: "j@x.cz", text: "Hi", token: "tok" });
  });

  it("words every refusal for the form, and survives a network failure", async () => {
    expect(await postComment(MODEL, draft, "t", fakeFetch(403, { error: "captcha failed" }))).toMatchObject({ ok: false, message: /human check/ });
    expect(await postComment(MODEL, draft, "t", fakeFetch(429, { error: "too many comments" }))).toMatchObject({ ok: false, message: /Too many/ });
    expect(await postComment(MODEL, draft, "t", fakeFetch(503, { error: "x" }))).toMatchObject({ ok: false, message: /not available/ });
    expect(await postComment(MODEL, draft, "t", fakeFetch(400, { error: "invalid email" }))).toMatchObject({ ok: false, message: /invalid email/ });
    expect(await postComment(MODEL, draft, "t", fakeFetch(500, "not json"))).toMatchObject({ ok: false, message: /could not be sent/ });
    const offline = (async () => {
      throw new TypeError("Failed to fetch");
    }) as unknown as typeof fetch;
    expect(await postComment(MODEL, draft, "t", offline)).toEqual({ ok: false, message: expect.stringMatching(/reach/), resetCheck: false });
    expect(postErrorMessage(403, "origin not allowed").resetCheck).toBe(true);
  });

  it("dates a comment the same way in every browser", () => {
    expect(commentDate(Date.UTC(2026, 11, 6, 23, 59))).toBe("2026-12-06");
  });
});

describe("the app bar (src/App.tsx)", () => {
  const app = readFileSync("src/App.tsx", "utf8");

  it("sends the logo to the factory's home in the page and Play now to the game in a new tab", () => {
    expect(app).toMatch(/const HOME_URL = "https:\/\/www\.railisland\.com";/);
    expect(app).toMatch(/const PLAY_URL = "https:\/\/play\.railisland\.com";/);
    expect(app).toMatch(/<Link class="factory-bar__logo" href="\/" onNavigate=\{\(\) => goPath\("\/"\)\}/);
    expect(app).not.toMatch(/factory-bar__logo"[^>]*HOME_URL/);
    expect(app).toMatch(/class="factory-bar__play"\s+classList=\{\{ "factory-bar__play--compact": exportShown\(\) \}\}\s+href=\{PLAY_URL\}\s+target="_blank"[^>]*>\s*<PlayIcon \/>\s*<span class="factory-bar__label">Play now<\/span>/);
  });

  it("shows the Export button only while the export list holds something, Play now turning compact beside it", () => {
    expect(app).toContain("const exportShown = () => exportLoaded() && (exportState().entries.length > 0 || exportOpen());");
    expect(app).toMatch(/<Show when=\{exportShown\(\)\}>\s*<button\s+type="button"\s+class="factory-bar__export"/);
  });

  it("has no Add your model button: the footer's GitHub link is the way to the repository", () => {
    expect(app).not.toContain("Add your model");
    expect(app).not.toContain("factory-bar__add");
    expect(app).toMatch(/<a href=\{REPO_URL\} target="_blank" rel="noopener">\s*Rail Island Factory on GitHub/);
  });

  it("ends the model page with the comments", () => {
    expect(readFileSync("src/ModelDetail.tsx", "utf8")).toContain("<CommentsPanel modelId={props.record.id} />");
  });
});
