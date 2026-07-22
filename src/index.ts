import { Hono } from "hono";
import type { Env } from "./types";
import feeds from "./routes/feeds";
import articles from "./routes/articles";
import keywords from "./routes/keywords";
import settings from "./routes/settings";
import summarize from "./routes/summarize";
import { fetchAllFeeds } from "./lib/feedFetch";

const app = new Hono<{ Bindings: Env }>();

app.route("/api/feeds", feeds);
app.route("/api/articles", articles);
app.route("/api/articles", summarize);
app.route("/api/keywords", keywords);
app.route("/api/settings", settings);

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: err instanceof Error ? err.message : "internal error" }, 500);
});

// /api/* にマッチしなかったリクエストは静的アセット(SPAフォールバック)へ委譲
app.get("*", (c) => c.env.ASSETS.fetch(c.req.raw));

export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(
      fetchAllFeeds(env).then((result) => {
        console.log(`cron fetch: ${result.fetched} feeds, ${result.newArticles} new articles, ${result.errors.length} errors`);
      }),
    );
  },
};
