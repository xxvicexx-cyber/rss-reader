interface Props {
  refreshing: boolean;
  onRefresh: () => void;
  onOpenSettings: () => void;
}

export function Header({ refreshing, onRefresh, onOpenSettings }: Props) {
  return (
    <header>
      <div className="header-inner">
        <h1 className="logo">⚡ RSS Reader</h1>
        <div className="header-actions">
          <button className="btn-ghost" onClick={onOpenSettings}>
            ⚙ 設定
          </button>
          <button className="btn-primary" disabled={refreshing} onClick={onRefresh}>
            {refreshing ? "取得中…" : "↻ 全フィードを取得"}
          </button>
        </div>
      </div>
    </header>
  );
}
