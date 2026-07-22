import { Hono } from "hono";
import type { Env } from "../types";
import { callAnthropicSummary, SUMMARY_MIN_LENGTH } from "../lib/anthropic";
import { stripHtml } from "../lib/keywordMatch";

const summarize = new Hono<{ Bindings: Env }>();

summarize.post("/:id/summarize", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "invalid id" }, 400);

  const article = await c.env.DB.prepare("SELECT id, content_html, summary FROM articles WHERE id = ?")
    .bind(id)
    .first<{ id: number; content_html: string | null; summary: string | null }>();
  if (!article) return c.json({ error: "not found" }, 404);

  if (article.summary) return c.json({ summary: article.summary, cached: true });

  const plainText = stripHtml(article.content_html);
  if (plainText.length < SUMMARY_MIN_LENGTH) {
    return c.json({ error: `本文が${SUMMARY_MIN_LENGTH}字未満のため要約対象外です` }, 400);
  }

  let summary: string;
  try {
    summary = await callAnthropicSummary(c.env, plainText);
  } catch (e) {
    return c.json({ error: e instanceof Error ? e.message : String(e) }, 502);
  }

  await c.env.DB.prepare("UPDATE articles SET summary = ? WHERE id = ?").bind(summary, id).run();
  return c.json({ summary, cached: false });
});

export default summarize;
