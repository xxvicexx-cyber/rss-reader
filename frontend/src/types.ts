export interface Feed {
  id: number;
  url: string;
  title: string | null;
  folder: string | null;
  source_type: string;
  error_count: number;
  last_error: string | null;
  last_fetched_at: string | null;
  created_at: string;
}

export interface Article {
  id: number;
  feed_id: number;
  guid: string;
  url: string | null;
  title: string;
  content_html: string | null;
  image_url: string | null;
  published_at: string | null;
  is_read: number;
  is_favorite: number;
  is_muted: number;
  is_alert: number;
  summary: string | null;
  created_at: string;
  feed_title?: string | null;
}

export interface Keyword {
  id: number;
  type: "mute" | "alert";
  word: string;
  created_at: string;
}

export type ArticleView = "all" | "unread" | "favorite" | "alert" | "muted";

export interface RefreshResult {
  fetched: number;
  newArticles: number;
  errors: { feedId: number; url: string; message: string }[];
}
