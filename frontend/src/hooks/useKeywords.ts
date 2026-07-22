import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import type { Keyword } from "../types";

export function useKeywords(type: "mute" | "alert") {
  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setKeywords(await api.getKeywords(type));
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    reload();
  }, [reload]);

  const add = useCallback(
    async (word: string) => {
      await api.addKeyword(type, word);
      await reload();
    },
    [type, reload],
  );

  const remove = useCallback(
    async (id: number) => {
      await api.deleteKeyword(id);
      await reload();
    },
    [reload],
  );

  return { keywords, loading, reload, add, remove };
}
