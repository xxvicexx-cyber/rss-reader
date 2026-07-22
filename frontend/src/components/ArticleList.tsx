import type { Article, ArticleView } from "../types";
import { ArticleCard } from "./ArticleCard";
import { api } from "../api";

interface Props {
  view: ArticleView;
  loading: boolean;
  articles: Article[];
  alertWords: string[];
  hasMore: boolean;
  hasFeeds: boolean;
  onLoadMore: () => void;
  onOpen: (article: Article) => void;
  onToggleFavorite: (id: number, next: boolean) => void;
  onSummarized: (id: number, summary: string) => void;
}

const EMPTY_MESSAGES: Record<ArticleView, string> = {
  all: "記事がありません。フィードを追加して「更新」を押してください",
  unread: "未読の記事はありません",
  favorite: "お気に入りの記事はありません",
  alert: "アラートに一致した記事はありません",
  muted: "ミュートされた記事はありません",
};

export function ArticleList({
  view,
  loading,
  articles,
  alertWords,
  hasMore,
  hasFeeds,
  onLoadMore,
  onOpen,
  onToggleFavorite,
  onSummarized,
}: Props) {
  if (loading && articles.length === 0) {
    return (
      <div className="spinner-wrap">
        <div className="spinner" />
        <span>読み込み中…</span>
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <div className="empty-state">{!hasFeeds ? "設定からフィードを登録してください" : EMPTY_MESSAGES[view]}</div>
    );
  }

  return (
    <div>
      {articles.map((a) => (
        <ArticleCard
          key={a.id}
          article={a}
          alertWords={alertWords}
          onOpen={onOpen}
          onToggleFavorite={onToggleFavorite}
          onSummarize={async (id) => {
            const result = await api.summarize(id);
            onSummarized(id, result.summary);
          }}
        />
      ))}
      {hasMore && (
        <button className="btn-secondary load-more" onClick={onLoadMore}>
          もっと読み込む
        </button>
      )}
    </div>
  );
}
