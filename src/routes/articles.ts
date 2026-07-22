import { Hono } from "hono";
import type { ArticleView, Env } from "../types";

const articles = new Hono<{ Bindings: Env }>();

const PAGE_SIZE = 50;

articles.get("/", async (c) => {
  const view = (c.req.query("view") as ArticleView) || "all";
  const feedId = c.req.query("feed_id");
  const page = Math.max(0, Number(c.req.query("page") ?? "0") || 0);

  const conditions: string[] = [];
  const params: unknown[] = [];

  switch (view) {
    case "unread":
      conditions.push("a.is_read = 0", "a.is_muted = 0");
      break;
    case "favorite":
      conditions.push("a.is_favorite = 1");
      break;
    case "alert":
      conditions.push("a.is_alert = 1", "a.is_muted = 0");
      break;
    case "muted":
      conditions.push("a.is_muted = 1");
      break;
    case "all":
    default:
      conditions.push("a.is_muted = 0");
      break;
  }

  if (feedId) {
    conditions.push("a.feed_id = ?");
    params.push(Number(feedId));
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const sql = `SELECT a.*, f.title as feed_title FROM articles a JOIN feeds f ON f.id = a.feed_id ${where}
    ORDER BY COALESCE(a.published_at, a.created_at) DESC, a.id DESC LIMIT ? OFFSET ?`;
  params.push(PAGE_SIZE, page * PAGE_SIZE);

  const result = await c.env.DB.prepare(sql)
    .bind(...params)
    .all();
  return c.json(result.results ?? []);
});

articles.patch("/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "invalid id" }, 400);
  const body = await c.req.json<{ is_read?: boolean; is_favorite?: boolean }>().catch(() => ({}) as never);

  const sets: string[] = [];
  const params: unknown[] = [];
  if (typeof body.is_read === "boolean") {
    sets.push("is_read = ?");
    params.push(body.is_read ? 1 : 0);
  }
  if (typeof body.is_favorite === "boolean") {
    sets.push("is_favorite = ?");
    params.push(body.is_favorite ? 1 : 0);
  }
  if (sets.length === 0) return c.json({ error: "更新するフィールドがありません" }, 400);

  params.push(id);
  await c.env.DB.prepare(`UPDATE articles SET ${sets.join(", ")} WHERE id = ?`)
    .bind(...params)
    .run();
  const article = await c.env.DB.prepare("SELECT * FROM articles WHERE id = ?").bind(id).first();
  if (!article) return c.json({ error: "not found" }, 404);
  return c.json(article);
});

export default articles;
