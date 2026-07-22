# SPEC.md — RSSリーダーアプリ(Web版 Phase 1)

## 概要
自分用RSSリーダー。まずWebで運用し、確認後にスマホアプリ化(PWA→Capacitor)を想定。
Twitter購読はPhase 2(本SPECのスコープ外。ただしデータ設計は拡張可能にしておく)。

## 技術スタック
- フロント: React + Vite + TypeScript(PWA対応: manifest + service worker)
- バックエンド: Cloudflare Workers(Hono推奨)
- DB: Cloudflare D1
- フィード定期取得: Workers Cron Trigger(15分間隔目安)
- AI要約: Anthropic API(claude-sonnet 系。要約はコスト次第で Haiku 検討)
- ホスティング: フロントは Cloudflare Pages 可。ただし **Cron が必要な処理はすべて Workers 側に置くこと**(Pages は Cron 非対応)

## 機能要件

### 1. フィード管理
- RSS/Atom フィードのURL登録・削除・一覧
- 登録時にフィードを検証(タイトル自動取得)
- フォルダ/タグ分けは Phase 1 では任意(できれば)
- OPML インポート/エクスポート(優先度: 中)

### 2. 記事取得・表示
- Cron で全フィードを巡回し、新着記事を D1 に保存(GUID/リンクで重複排除)
- 画像取得: `enclosure` / `media:content` / 本文HTML内 `<img>` の順で抽出し、記事ごとに画像URLを保存
- 画像タップで記事URLを新規タブで開く
- 既読/未読管理、フィードごとの未読数バッジ

### 3. お気に入り
- 記事単位のお気に入りフラグ(トグル)
- お気に入り一覧ビュー

### 4. 文字列→検索クエリ
- 記事本文のテキスト選択時に検索ボタンをポップアップ表示
- 検索先は設定で切替可能: Google / X検索 / メルカリ / カスタムURL(`{q}` プレースホルダ方式)
- `encodeURIComponent` でエンコードして新規タブで開く

### 5. ミュートキーワード
- キーワード登録(複数、部分一致)
- タイトル+本文にマッチした記事は一覧から非表示(D1 には保存し、フラグで除外)
- ミュート済み記事の確認ビュー(誤爆チェック用)

### 6. キーワードアラート
- アラートキーワード登録(複数)
- Cron 取得時にマッチ判定 → 記事に `alert` フラグ
- UI 上でハイライト表示 + アラート専用ビュー
- 通知: Phase 1 では Web Push まで(実装コスト高ければアプリ内バッジのみで可)

### 7. AI要約
- 記事詳細で「要約」ボタン → Workers 経由で Anthropic API 呼び出し → 3行要約を表示
- 生成した要約は D1 にキャッシュ(同一記事の再生成を防ぐ)
- 本文が短い(例: 300字未満)場合は要約ボタン非表示

## データ設計(概略)
- `feeds`: id, url, title, folder, created_at
- `articles`: id, feed_id, guid, url, title, content_html, image_url, published_at, is_read, is_favorite, is_muted, is_alert, summary, created_at
- `keywords`: id, type('mute'|'alert'), word
- `settings`: key, value(検索先URL等)
- ※ Phase 2 の Twitter 対応を見据え、`feeds` に `source_type`('rss' 固定でよい)を持たせておく

## 非機能・注意点
- フィード取得は Worker 側で行う(ブラウザ直 fetch は CORS で不可)
- 文字コード対応(日本語フィードの Shift_JIS 等に注意)
- 取得失敗フィードはエラー回数を記録し、UI に表示
- Anthropic API キーは Workers の secret で管理

## 実装メモ
- 推奨モデル: **Sonnet**
- 理由: ファイル数は中規模、外部連携は Anthropic API と Cron のみでOAuth等の複雑な認証なし、仕様の曖昧さも低い。要約プロンプトのチューニングのみ人手レビュー推奨。
