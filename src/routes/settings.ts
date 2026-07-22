import { Hono } from "hono";
import type { Env } from "../types";

const settings = new Hono<{ Bindings: Env }>();

settings.get("/", async (c) => {
  const result = await c.env.DB.prepare("SELECT key, value FROM settings").all<{
    key: string;
    value: string | null;
  }>();
  const map: Record<string, string | null> = {};
  for (const row of result.results ?? []) map[row.key] = row.value;
  return c.json(map);
});

settings.put("/", async (c) => {
  const body = await c.req.json<{ key?: string; value?: string }>().catch(() => ({}) as never);
  if (!body.key) return c.json({ error: "keyは必須です" }, 400);

  await c.env.DB.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
  )
    .bind(body.key, body.value ?? null)
    .run();
  return c.json({ ok: true });
});

export default settings;
