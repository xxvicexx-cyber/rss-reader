import { Hono } from "hono";
import type { Env } from "../types";
import { recomputeKeywordFlags } from "../lib/feedFetch";

const keywords = new Hono<{ Bindings: Env }>();

function parseType(v: string | undefined): "mute" | "alert" | null {
  return v === "mute" || v === "alert" ? v : null;
}

keywords.get("/", async (c) => {
  const type = parseType(c.req.query("type"));
  const sql = type
    ? "SELECT * FROM keywords WHERE type = ? ORDER BY created_at ASC"
    : "SELECT * FROM keywords ORDER BY created_at ASC";
  const stmt = type ? c.env.DB.prepare(sql).bind(type) : c.env.DB.prepare(sql);
  const result = await stmt.all();
  return c.json(result.results ?? []);
});

keywords.post("/", async (c) => {
  const body = await c.req.json<{ type?: string; word?: string }>().catch(() => ({}) as never);
  const type = parseType(body.type);
  const word = body.word?.trim();
  if (!type) return c.json({ error: "typeはmuteかalertを指定してください" }, 400);
  if (!word) return c.json({ error: "wordは必須です" }, 400);

  const existing = await c.env.DB.prepare("SELECT id FROM keywords WHERE type = ? AND word = ?")
    .bind(type, word)
    .first();
  if (existing) return c.json({ error: "このキーワードはすでに登録されています" }, 409);

  const res = await c.env.DB.prepare("INSERT INTO keywords (type, word) VALUES (?, ?)").bind(type, word).run();
  await recomputeKeywordFlags(c.env, type);
  const keyword = await c.env.DB.prepare("SELECT * FROM keywords WHERE id = ?").bind(res.meta.last_row_id).first();
  return c.json(keyword, 201);
});

keywords.delete("/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "invalid id" }, 400);

  const existing = await c.env.DB.prepare("SELECT type FROM keywords WHERE id = ?").bind(id).first<{
    type: "mute" | "alert";
  }>();
  if (!existing) return c.json({ error: "not found" }, 404);

  await c.env.DB.prepare("DELETE FROM keywords WHERE id = ?").bind(id).run();
  await recomputeKeywordFlags(c.env, existing.type);
  return c.json({ ok: true });
});

export default keywords;
