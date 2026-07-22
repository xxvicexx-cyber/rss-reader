import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import type { Feed } from "../types";

export function useFeeds() {
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setFeeds(await api.getFeeds());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const addFeed = useCallback(
    async (url: string) => {
      await api.addFeed(url);
      await reload();
    },
    [reload],
  );

  const deleteFeed = useCallback(
    async (id: number) => {
      await api.deleteFeed(id);
      await reload();
    },
    [reload],
  );

  return { feeds, loading, reload, addFeed, deleteFeed };
}
