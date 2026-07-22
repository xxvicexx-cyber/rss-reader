import type { Article, ArticleView, Feed, Keyword, RefreshResult } from "./types";

const BASE = "/api";

async function request<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(opts?.headers ?? {}) },
    ...opts,
  });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      /* ignore parse failure */
    }
    throw new Error(message);
  }
  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) return res.json();
  return (await res.text()) as unknown as T;
}

export const api = {
  getFeeds: () => request<Feed[]>("/feeds"),
  addFeed: (url: string) => request<Feed>("/feeds", { method: "POST", body: JSON.stringify({ url }) }),
  deleteFeed: (id: number) => request<{ ok: boolean }>(`/feeds/${id}`, { method: "DELETE" }),
  refreshFeeds: () => request<RefreshResult>("/feeds/refresh", { method: "POST" }),
  exportOpmlUrl: () => `${BASE}/feeds/export`,
  importOpml: (opmlText: string) =>
    request<{ imported: number; skipped: number }>("/feeds/import", {
      method: "POST",
      headers: { "Content-Type": "text/xml" },
      body: opmlText,
    }),

  getArticles: (view: ArticleView, feedId?: number, page = 0) => {
    const params = new URLSearchParams({ view, page: String(page) });
    if (feedId) params.set("feed_id", String(feedId));
    return request<Article[]>(`/articles?${params.toString()}`);
  },
  patchArticle: (id: number, patch: { is_read?: boolean; is_favorite?: boolean }) =>
    request<Article>(`/articles/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),
  summarize: (id: number) => request<{ summary: string; cached: boolean }>(`/articles/${id}/summarize`, { method: "POST" }),

  getKeywords: (type: "mute" | "alert") => request<Keyword[]>(`/keywords?type=${type}`),
  addKeyword: (type: "mute" | "alert", word: string) =>
    request<Keyword>("/keywords", { method: "POST", body: JSON.stringify({ type, word }) }),
  deleteKeyword: (id: number) => request<{ ok: boolean }>(`/keywords/${id}`, { method: "DELETE" }),

  getSettings: () => request<Record<string, string | null>>("/settings"),
  putSetting: (key: string, value: string) =>
    request<{ ok: boolean }>("/settings", { method: "PUT", body: JSON.stringify({ key, value }) }),
};
