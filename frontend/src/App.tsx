import { useState } from "react";
import { Header } from "./components/Header";
import { Tabs } from "./components/Tabs";
import { StatusBar } from "./components/StatusBar";
import { ArticleList } from "./components/ArticleList";
import { SettingsModal } from "./components/SettingsModal";
import { SelectionSearchPopup } from "./components/SelectionSearchPopup";
import { useFeeds } from "./hooks/useFeeds";
import { useArticles } from "./hooks/useArticles";
import { useKeywords } from "./hooks/useKeywords";
import { useSettings } from "./hooks/useSettings";
import { api } from "./api";
import type { Article, ArticleView } from "./types";

export default function App() {
  const [view, setView] = useState<ArticleView>("all");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const { feeds, reload: reloadFeeds } = useFeeds();
  const { articles, loading, hasMore, reload: reloadArticles, loadMore, markRead, toggleFavorite, setSummary } =
    useArticles(view);
  const { keywords: alertKeywords } = useKeywords("alert");
  const { settings } = useSettings();

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await api.refreshFeeds();
      await Promise.all([reloadFeeds(), reloadArticles()]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleOpen = (article: Article) => {
    if (!article.is_read) markRead(article.id);
  };

  const closeSettings = () => {
    setSettingsOpen(false);
    reloadFeeds();
    reloadArticles();
  };

  return (
    <>
      <Header refreshing={refreshing} onRefresh={handleRefresh} onOpenSettings={() => setSettingsOpen(true)} />
      <Tabs active={view} onChange={setView} />
      <StatusBar count={articles.length} feeds={feeds} />
      <main>
        <ArticleList
          view={view}
          loading={loading}
          articles={articles}
          alertWords={alertKeywords.map((k) => k.word)}
          hasMore={hasMore}
          hasFeeds={feeds.length > 0}
          onLoadMore={loadMore}
          onOpen={handleOpen}
          onToggleFavorite={toggleFavorite}
          onSummarized={setSummary}
        />
      </main>
      <SettingsModal open={settingsOpen} onClose={closeSettings} onDataChanged={reloadArticles} />
      <SelectionSearchPopup searchUrl={settings.search_url ?? null} />
    </>
  );
}
