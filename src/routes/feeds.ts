import { Hono } from "hono";
import type { Env } from "../types";
import { fetchAllFeeds, fetchFeedTitle } from "../lib/feedFetch";
import { generateOpml, parseOpml } from "../lib/opml";

const feeds = new Hono<{ Bindings: Env }>();

feeds.get("/", async (c) => {
  const result = await c.env.DB.prepare("SELECT * FROM feeds ORDER BY created_at ASC").all();
  return c.json(result.results ?? []);
});

feeds.get("/export", async (c) => {
  const result = await c.env.DB.prepare("SELECT url, title FROM feeds ORDER BY created_at ASC").all<{
    url: string;
    title: string | null;
  }>();
  const opml = generateOpml(result.results ?? []);
  return new Response(opml, {
    headers: {
      "Content-Type": "text/x-opml; charset=utf-8",
      "Content-Disposition": 'attachment; filename="feeds.opml"',
    },
  });
});

feeds.post("/import", async (c) => {
  const text = await c.req.text();
  let parsed: { url: string; title: string | null }[];
  try {
    parsed = parseOpml(text);
  } catch (e) {
    return c.json({ error: e instanceof Error ? e.message : String(e) }, 400);
  }

  let imported = 0;
  let skipped = 0;
  for (const f of parsed) {
    const existing = await c.env.DB.prepare("SELECT id FROM feeds WHERE url = ?").bind(f.url).first();
    if (existing) {
      skipped++;
      continue;
    }
    await c.env.DB.prepare("INSERT INTO feeds (url, title) VALUES (?, ?)").bind(f.url, f.title).run();
    imported++;
  }
  return c.json({ imported, skipped });
});

feeds.post("/refresh", async (c) => {
  const result = await fetchAllFeeds(c.env);
  return c.json(result);
});

feeds.post("/", async (c) => {
  const body = await c.req.json<{ url?: string }>().catch(() => ({}) as never);
  const url = body?.url?.trim();
  if (!url) return c.json({ error: "urlは必須です" }, 400);
  try {
    new URL(url);
  } catch {
    return c.json({ error: "有効なURLを入力してください" }, 400);
  }

  const existing = await c.env.DB.prepare("SELECT id FROM feeds WHERE url = ?").bind(url).first();
  if (existing) return c.json({ error: "このURLはすでに登録されています" }, 409);

  let title: string | null = null;
  try {
    title = await fetchFeedTitle(url);
  } catch (e) {
    return c.json({ error: `フィードの検証に失敗しました: ${e instanceof Error ? e.message : String(e)}` }, 422);
  }

  const res = await c.env.DB.prepare("INSERT INTO feeds (url, title) VALUES (?, ?)").bind(url, title).run();
  const feed = await c.env.DB.prepare("SELECT * FROM feeds WHERE id = ?").bind(res.meta.last_row_id).first();
  return c.json(feed, 201);
});

feeds.delete("/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "invalid id" }, 400);
  await c.env.DB.prepare("DELETE FROM feeds WHERE id = ?").bind(id).run();
  return c.json({ ok: true });
});

export default feeds;
