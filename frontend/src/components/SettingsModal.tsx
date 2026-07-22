import { useRef, useState } from "react";
import { useFeeds } from "../hooks/useFeeds";
import { useKeywords } from "../hooks/useKeywords";
import { useSettings } from "../hooks/useSettings";
import { api } from "../api";
import type { Keyword } from "../types";

interface Props {
  open: boolean;
  onClose: () => void;
  onDataChanged: () => void;
}

function KeywordSection({ type, title }: { type: "mute" | "alert"; title: string }) {
  const { keywords, add, remove } = useKeywords(type);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleAdd = async () => {
    const word = input.trim();
    if (!word) return;
    setError(null);
    try {
      await add(word);
      setInput("");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div>
      <p className="section-title">{title}</p>
      {keywords.length === 0 ? (
        <p className="list-empty">登録されたキーワードがありません</p>
      ) : (
        keywords.map((k: Keyword) => (
          <div key={k.id} className="setting-item">
            <span className="setting-item-text">{k.word}</span>
            <button className="btn-icon" title="削除" onClick={() => remove(k.id)}>
              ×
            </button>
          </div>
        ))
      )}
      <div className="input-row">
        <input
          type="text"
          placeholder={type === "mute" ? "除外するキーワード" : "アラートするキーワード"}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
        />
        <button className="btn-secondary" onClick={handleAdd}>
          追加
        </button>
      </div>
      {error && <p className="setting-item-error">{error}</p>}
    </div>
  );
}

export function SettingsModal({ open, onClose, onDataChanged }: Props) {
  const { feeds, addFeed, deleteFeed } = useFeeds();
  const { settings, put } = useSettings();
  const [feedInput, setFeedInput] = useState("");
  const [feedError, setFeedError] = useState<string | null>(null);
  const [savedBadge, setSavedBadge] = useState(false);
  const [importResult, setImportResult] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddFeed = async () => {
    const url = feedInput.trim();
    if (!url) return;
    setFeedError(null);
    try {
      await addFeed(url);
      setFeedInput("");
      onDataChanged();
    } catch (e) {
      setFeedError(e instanceof Error ? e.message : String(e));
    }
  };

  const handleDeleteFeed = async (id: number) => {
    await deleteFeed(id);
    onDataChanged();
  };

  const saveSearchUrl = async (value: string) => {
    await put("search_url", value);
    setSavedBadge(true);
    setTimeout(() => setSavedBadge(false), 2000);
  };

  const handleImportFile = async (file: File) => {
    const text = await file.text();
    try {
      const result = await api.importOpml(text);
      setImportResult(`${result.imported}件インポート、${result.skipped}件は既存のためスキップ`);
      onDataChanged();
    } catch (e) {
      setImportResult(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className={`modal-overlay${open ? " open" : ""}`} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-hd">
          <h2>⚙ 設定</h2>
          <button className="btn-icon" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-body">
          <div>
            <p className="section-title">
              RSS フィード URL
              <span style={{ display: "flex", gap: 8 }}>
                <a className="btn-secondary" style={{ textDecoration: "none" }} href={api.exportOpmlUrl()} download="feeds.opml">
                  OPML出力
                </a>
                <button className="btn-secondary" onClick={() => fileInputRef.current?.click()}>
                  OPML取込
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".opml,.xml"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImportFile(file);
                    e.target.value = "";
                  }}
                />
              </span>
            </p>
            {importResult && <p className="hint">{importResult}</p>}
            {feeds.length === 0 ? (
              <p className="list-empty">登録されたフィードがありません</p>
            ) : (
              feeds.map((f) => (
                <div key={f.id} className="setting-item">
                  <span className="setting-item-text" title={f.url}>
                    {f.title || f.url}
                    {f.error_count > 0 && <span className="setting-item-error"> (失敗{f.error_count}回)</span>}
                  </span>
                  <button className="btn-icon" title="削除" onClick={() => handleDeleteFeed(f.id)}>
                    ×
                  </button>
                </div>
              ))
            )}
            <div className="input-row">
              <input
                type="url"
                placeholder="https://example.com/feed.rss"
                value={feedInput}
                onChange={(e) => setFeedInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddFeed()}
              />
              <button className="btn-secondary" onClick={handleAddFeed}>
                追加
              </button>
            </div>
            {feedError && <p className="setting-item-error">{feedError}</p>}
          </div>

          <div>
            <p className="section-title">検索テンプレート URL</p>
            <p className="hint">
              テキストを選択すると検索ボタンが表示されます。<code>{"{q}"}</code> の部分が選択テキストに置き換わります
              <br />
              例: <code>https://www.google.com/search?q={"{q}"}</code>
            </p>
            <div className="input-row">
              <input
                id="in-search"
                type="text"
                placeholder="https://www.google.com/search?q={q}"
                defaultValue={settings.search_url ?? ""}
                onBlur={(e) => saveSearchUrl(e.target.value.trim())}
                onKeyDown={(e) => e.key === "Enter" && saveSearchUrl((e.target as HTMLInputElement).value.trim())}
              />
              {savedBadge && <span className="saved-badge">✓</span>}
            </div>
          </div>

          <KeywordSection type="mute" title="ミュートワード" />
          <KeywordSection type="alert" title="アラートワード" />
        </div>
      </div>
    </div>
  );
}
