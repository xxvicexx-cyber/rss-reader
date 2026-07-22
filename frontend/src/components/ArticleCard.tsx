import { Fragment, useState } from "react";
import type { Article } from "../types";
import { extractGalleryImages, fmtDate, hostname, safeHref, stripHtml } from "../utils";

const SUMMARY_MIN_LENGTH = 300;

function highlight(text: string, words: string[]) {
  const valid = words.map((w) => w.trim()).filter(Boolean);
  if (valid.length === 0) return text;
  const escaped = valid.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(re);
  return parts.map((part, i) => (i % 2 === 1 ? <mark key={i}>{part}</mark> : <Fragment key={i}>{part}</Fragment>));
}

interface Props {
  article: Article;
  alertWords: string[];
  onOpen: (article: Article) => void;
  onToggleFavorite: (id: number, next: boolean) => void;
  onSummarize: (id: number) => Promise<void>;
}

export function ArticleCard({ article, alertWords, onOpen, onToggleFavorite, onSummarize }: Props) {
  const [summarizing, setSummarizing] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  const href = safeHref(article.url);
  const fullText = stripHtml(article.content_html);
  const canSummarize = fullText.length >= SUMMARY_MIN_LENGTH;
  const galleryImages = extractGalleryImages(article.content_html).filter((img) => img.src !== article.image_url);

  const handleSummarize = async () => {
    setSummarizing(true);
    setSummaryError(null);
    try {
      await onSummarize(article.id);
    } catch (e) {
      setSummaryError(e instanceof Error ? e.message : String(e));
    } finally {
      setSummarizing(false);
    }
  };

  const openOriginal = () => onOpen(article);

  return (
    <div className={`card${article.is_alert ? " is-alert" : ""}${article.is_read ? " is-read" : ""}`}>
      <div className="card-main">
        {article.image_url &&
          (href ? (
            <a href={href} target="_blank" rel="noopener noreferrer" onClick={openOriginal}>
              <img className="card-thumb" src={article.image_url} alt="" loading="lazy" />
            </a>
          ) : (
            <img className="card-thumb" src={article.image_url} alt="" loading="lazy" />
          ))}
        <div className="card-body">
          <div className="card-meta">
            <span className="feed-badge" title={article.feed_title ?? ""}>
              {article.feed_title || hostname(article.url)}
            </span>
            <span className="card-date">{fmtDate(article.published_at)}</span>
          </div>
          <div
            className="card-title"
            style={{ cursor: fullText ? "pointer" : "default" }}
            onClick={() => fullText && setExpanded((e) => !e)}
          >
            {fullText && <span className="card-expand-icon">{expanded ? "▾" : "▸"}</span>}
            {highlight(article.title, alertWords)}
          </div>
          {expanded && fullText && <div className="card-full">{fullText}</div>}
          {expanded && galleryImages.length > 0 && (
            <div className="card-gallery">
              {galleryImages.map((img, i) => {
                const linkHref = safeHref(img.href);
                return linkHref ? (
                  <a key={i} href={linkHref} target="_blank" rel="noopener noreferrer" title="画像を開く">
                    <img className="card-gallery-img" src={img.src} alt="" loading="lazy" />
                  </a>
                ) : (
                  <img key={i} className="card-gallery-img" src={img.src} alt="" loading="lazy" />
                );
              })}
            </div>
          )}
        </div>
      </div>
      <div className="card-actions">
        <button
          className={`card-star${article.is_favorite ? " active" : ""}`}
          title="お気に入り"
          onClick={() => onToggleFavorite(article.id, !article.is_favorite)}
        >
          {article.is_favorite ? "★" : "☆"}
        </button>
        {canSummarize && !article.summary && (
          <button className="card-summary-btn" disabled={summarizing} onClick={handleSummarize}>
            {summarizing ? "要約中…" : "要約"}
          </button>
        )}
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className="card-link" title="元記事を開く" onClick={openOriginal}>
            {"↗"}
          </a>
        ) : (
          <span className="card-link" style={{ opacity: 0.2 }}>
            {"↗"}
          </span>
        )}
      </div>
      {article.summary && <div className="card-summary">{article.summary}</div>}
      {summaryError && (
        <div className="card-summary" style={{ color: "var(--error)" }}>
          {summaryError}
        </div>
      )}
    </div>
  );
}
