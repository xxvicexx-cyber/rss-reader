import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import type { Article, ArticleView } from "../types";

export function useArticles(view: ArticleView, feedId?: number) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    setPage(0);
    try {
      const rows = await api.getArticles(view, feedId, 0);
      setArticles(rows);
      setHasMore(rows.length > 0);
    } finally {
      setLoading(false);
    }
  }, [view, feedId]);

  useEffect(() => {
    reload();
  }, [reload]);

  const loadMore = useCallback(async () => {
    const nextPage = page + 1;
    const rows = await api.getArticles(view, feedId, nextPage);
    setArticles((prev) => [...prev, ...rows]);
    setHasMore(rows.length > 0);
    setPage(nextPage);
  }, [view, feedId, page]);

  const markRead = useCallback(async (id: number) => {
    setArticles((prev) => prev.map((a) => (a.id === id ? { ...a, is_read: 1 } : a)));
    try {
      await api.patchArticle(id, { is_read: true });
    } catch {
      /* 楽観更新のロールバックは行わず、次回reloadで整合を取る */
    }
  }, []);

  const toggleFavorite = useCallback(async (id: number, next: boolean) => {
    setArticles((prev) => prev.map((a) => (a.id === id ? { ...a, is_favorite: next ? 1 : 0 } : a)));
    await api.patchArticle(id, { is_favorite: next });
  }, []);

  const setSummary = useCallback((id: number, summary: string) => {
    setArticles((prev) => prev.map((a) => (a.id === id ? { ...a, summary } : a)));
  }, []);

  return { articles, loading, hasMore, reload, loadMore, markRead, toggleFavorite, setSummary };
}
