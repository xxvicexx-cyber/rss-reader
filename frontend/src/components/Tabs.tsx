import type { ArticleView } from "../types";

const TABS: { view: ArticleView; label: string }[] = [
  { view: "all", label: "すべて" },
  { view: "unread", label: "未読" },
  { view: "favorite", label: "お気に入り" },
  { view: "alert", label: "アラート" },
  { view: "muted", label: "ミュート確認" },
];

interface Props {
  active: ArticleView;
  onChange: (view: ArticleView) => void;
}

export function Tabs({ active, onChange }: Props) {
  return (
    <div className="tabs">
      {TABS.map((t) => (
        <button
          key={t.view}
          className={`tab${t.view === active ? " active" : ""}`}
          onClick={() => onChange(t.view)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
