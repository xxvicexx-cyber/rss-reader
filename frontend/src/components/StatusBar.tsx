import type { Feed } from "../types";

interface Props {
  count: number;
  feeds: Feed[];
}

function lastFetchedLabel(feeds: Feed[]): string {
  const times = feeds.map((f) => f.last_fetched_at).filter((t): t is string => Boolean(t));
  if (times.length === 0) return "";
  const latest = times.sort().at(-1)!;
  const d = new Date(latest.replace(" ", "T") + "Z");
  if (Number.isNaN(d.getTime())) return "";
  return `最終更新: ${d.toLocaleTimeString("ja-JP")}`;
}

export function StatusBar({ count, feeds }: Props) {
  const errorFeeds = feeds.filter((f) => f.error_count > 0);
  return (
    <div className="statusbar">
      <span>
        <span className="accent">{count.toLocaleString("ja-JP")}</span>件 表示中
      </span>
      <span>{lastFetchedLabel(feeds)}</span>
      <div className="err-badges">
        {errorFeeds.map((f) => (
          <span key={f.id} className="err-badge" title={`${f.url}\n${f.last_error ?? ""}`}>
            ⚠ {f.title || f.url}(失敗{f.error_count}回)
          </span>
        ))}
      </div>
    </div>
  );
}
