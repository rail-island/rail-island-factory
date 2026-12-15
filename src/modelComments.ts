// Model comments (docs/site/catalog-site.md, "Comments"): the client of the game's
// comment API. The factory stores nothing - the comments live in the game's D1 and are
// read and posted through play.railisland.com, cross-origin (rail-island-webapp
// docs/backend/model-comments.md). The shapes and limits below are a contract with that
// API (src/modelComments/types.ts there): change them only together.

/** Where the comment API lives. A local game Worker can stand in with VITE_COMMENTS_API. */
export const COMMENTS_API: string = (import.meta.env.VITE_COMMENTS_API as string | undefined) || "https://play.railisland.com";

/** Cloudflare's always-pass Turnstile site key, for a local dev server. */
export const TURNSTILE_TEST_SITE_KEY = "1x00000000000000000000AA";
/**
 * The public site key of the comments' Turnstile widget (Cloudflare dashboard,
 * hostnames factory.railisland.com and localhost); its secret is the game Worker's
 * TURNSTILE_SECRET_KEY. Empty until the widget exists: the section then lists the
 * comments and says commenting is not open yet.
 */
export const TURNSTILE_SITE_KEY: string =
  (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) || (import.meta.env.DEV ? TURNSTILE_TEST_SITE_KEY : "");

export const COMMENT_NAME_MAX = 60;
export const COMMENT_EMAIL_MAX = 200;
export const COMMENT_TEXT_MAX = 2000;

export interface CommentReply {
  id: string;
  name: string;
  text: string;
  createdAt: number;
}

export interface ModelComment {
  id: string;
  modelId: string;
  name: string;
  text: string;
  createdAt: number;
  replies: CommentReply[];
}

/** The URL of one model's comments. */
export function commentsUrl(modelId: string, base: string = COMMENTS_API): string {
  return `${base.replace(/\/+$/, "")}/api/model-comments/${encodeURIComponent(modelId)}`;
}

const str = (v: unknown): string => (typeof v === "string" ? v : "");
const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);

/** One comment from the API, rebuilt; null for anything malformed. */
function toComment(raw: unknown): ModelComment | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (!str(r.id) || !str(r.text)) return null;
  const replies = Array.isArray(r.replies) ? r.replies : [];
  return {
    id: str(r.id),
    modelId: str(r.modelId),
    name: str(r.name),
    text: str(r.text),
    createdAt: num(r.createdAt),
    replies: replies
      .map((x) => (typeof x === "object" && x !== null ? (x as Record<string, unknown>) : null))
      .filter((x): x is Record<string, unknown> => x !== null && !!str(x.id) && !!str(x.text))
      .map((x) => ({ id: str(x.id), name: str(x.name), text: str(x.text), createdAt: num(x.createdAt) })),
  };
}

/** The list response's comments, newest first as the API sends them. */
export function parseComments(body: unknown): ModelComment[] {
  const list = typeof body === "object" && body !== null ? (body as { comments?: unknown }).comments : undefined;
  if (!Array.isArray(list)) return [];
  return list.map(toComment).filter((c): c is ModelComment => c !== null);
}

/** Read one model's visible comments. Throws when the API cannot be reached or answers an error. */
export async function fetchComments(modelId: string, fetchImpl: typeof fetch = fetch): Promise<ModelComment[]> {
  const res = await fetchImpl(commentsUrl(modelId));
  if (!res.ok) throw new Error(`comments: ${res.status}`);
  return parseComments(await res.json());
}

/** What the visitor typed. */
export interface CommentDraft {
  name: string;
  email: string;
  text: string;
}

/** The first problem with a draft, worded for the form; null when it can be sent. */
export function draftProblem(d: CommentDraft): string | null {
  if (!d.name.trim()) return "Enter your name.";
  if (d.name.trim().length > COMMENT_NAME_MAX) return `The name is longer than ${COMMENT_NAME_MAX} characters.`;
  const email = d.email.trim();
  if (email && (email.length > COMMENT_EMAIL_MAX || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email))) return "The e-mail address does not look right.";
  if (!d.text.trim()) return "Write a comment.";
  if (d.text.trim().length > COMMENT_TEXT_MAX) return `The comment is longer than ${COMMENT_TEXT_MAX.toLocaleString("en")} characters.`;
  return null;
}

/** A post's outcome: the stored comment, or a message for the form. */
export type PostResult = { ok: true; comment: ModelComment } | { ok: false; message: string; resetCheck: boolean };

/** The form's words for an API refusal. */
export function postErrorMessage(status: number, error: string): { message: string; resetCheck: boolean } {
  if (status === 403 && error === "captcha failed") return { message: "The human check failed. Please try it again.", resetCheck: true };
  if (status === 429) return { message: "Too many comments from your connection. Please try again later.", resetCheck: true };
  if (status === 503) return { message: "Commenting is not available right now.", resetCheck: true };
  if (status === 400 && error) return { message: `The comment was refused: ${error}.`, resetCheck: true };
  return { message: "The comment could not be sent. Please try again.", resetCheck: true };
}

/** Post a comment with its Turnstile token. Never throws. */
export async function postComment(modelId: string, draft: CommentDraft, token: string, fetchImpl: typeof fetch = fetch): Promise<PostResult> {
  let res: Response;
  try {
    res = await fetchImpl(commentsUrl(modelId), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: draft.name.trim(), email: draft.email.trim(), text: draft.text.trim(), token }),
    });
  } catch {
    return { ok: false, message: "Could not reach the comment server. Please try again.", resetCheck: false };
  }
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (res.ok) {
    const comment = toComment((body as { comment?: unknown } | null)?.comment);
    if (comment) return { ok: true, comment };
  }
  const error = str((body as { error?: unknown } | null)?.error);
  return { ok: false, ...postErrorMessage(res.status, error) };
}

/** A comment's date as the list shows it: `2026-12-06`, the same in every browser. */
export function commentDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}
