import { fetchAndParseFeed } from "./feedParser";
import { matchesAnyKeyword, stripHtml } from "./keywordMatch";
import type { Env } from "../types";

export interface FetchAllResult {
  fetched: number;
  newArticles: number;
  errors: { feedId: number; url: string; message: string }[];
}

export async function fetchAllFeeds(env: Env): Promise<FetchAllResult> {
  const feedsResult = await env.DB.prepare("SELECT id, url FROM feeds").all<{ id: number; url: string }>();
  const feeds = feedsResult.results ?? [];

  const keywordsResult = await env.DB.prepare("SELECT type, word FROM keywords").all<{
    type: string;
    word: string;
  }>();
  const keywords = keywordsResult.results ?? [];
  const muteWords = keywords.filter((k) => k.type === "mute").map((k) => k.word);
  const alertWords = keywords.filter((k) => k.type === "alert").map((k) => k.word);

  let newArticles = 0;
  const errors: FetchAllResult["errors"] = [];

  for (const feed of feeds) {
    try {
      const { items } = await fetchAndParseFeed(feed.url);
      for (const item of items) {
        const matchText = `${item.title} ${stripHtml(item.contentHtml)}`;
        const isMuted = matchesAnyKeyword(matchText, muteWords) ? 1 : 0;
        const isAlert = matchesAnyKeyword(matchText, alertWords) ? 1 : 0;
        const res = await env.DB.prepare(
          `INSERT INTO articles (feed_id, guid, url, title, content_html, image_url, published_at, is_muted, is_alert)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(feed_id, guid) DO NOTHING`,
        )
          .bind(
            feed.id,
            item.guid,
            item.url,
            item.title,
            item.contentHtml,
            item.imageUrl,
            item.publishedAt,
            isMuted,
            isAlert,
          )
          .run();
        if (res.meta.changes > 0) newArticles++;
      }
      await env.DB.prepare(
        `UPDATE feeds SET error_count = 0, last_error = NULL, last_fetched_at = datetime('now') WHERE id = ?`,
      )
        .bind(feed.id)
        .run();
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      errors.push({ feedId: feed.id, url: feed.url, message });
      await env.DB.prepare(
        `UPDATE feeds SET error_count = error_count + 1, last_error = ?, last_fetched_at = datetime('now') WHERE id = ?`,
      )
        .bind(message, feed.id)
        .run();
    }
  }

  return { fetched: feeds.length, newArticles, errors };
}

/** キーワード追加・削除時に既存記事のフラグを一括再計算する。 */
export async function recomputeKeywordFlags(env: Env, type: "mute" | "alert"): Promise<void> {
  const wordsResult = await env.DB.prepare("SELECT word FROM keywords WHERE type = ?")
    .bind(type)
    .all<{ word: string }>();
  const words = (wordsResult.results ?? []).map((r) => r.word);
  const column = type === "mute" ? "is_muted" : "is_alert";

  const articlesResult = await env.DB.prepare("SELECT id, title, content_html FROM articles").all<{
    id: number;
    title: string;
    content_html: string | null;
  }>();
  const articles = articlesResult.results ?? [];
  if (articles.length === 0) return;

  const stmts = articles.map((a) => {
    const matchText = `${a.title} ${stripHtml(a.content_html)}`;
    const flag = matchesAnyKeyword(matchText, words) ? 1 : 0;
    return env.DB.prepare(`UPDATE articles SET ${column} = ? WHERE id = ?`).bind(flag, a.id);
  });
  await env.DB.batch(stmts);
}

export async function fetchFeedTitle(url: string): Promise<string | null> {
  const { title } = await fetchAndParseFeed(url);
  return title;
}
