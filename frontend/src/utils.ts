export function stripHtml(html: string | null): string {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

export interface GalleryImage {
  src: string;
  /** リンク先。<a href>で囲まれていればそのURL、なければ画像自体のURL */
  href: string;
}

export function extractGalleryImages(html: string | null): GalleryImage[] {
  if (!html) return [];
  const results: GalleryImage[] = [];
  const seenSrc = new Set<string>();

  const anchorImgRe =
    /<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>[\s\S]*?<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>[\s\S]*?<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = anchorImgRe.exec(html)) !== null) {
    const [, href, src] = m;
    if (!seenSrc.has(src)) {
      seenSrc.add(src);
      results.push({ src, href });
    }
  }

  const imgRe = /<img\b[^>]*\bsrc=["']([^"']+)["']/gi;
  while ((m = imgRe.exec(html)) !== null) {
    const src = m[1];
    if (!seenSrc.has(src)) {
      seenSrc.add(src);
      results.push({ src, href: src });
    }
  }

  return results;
}

export function hostname(url: string | null): string {
  if (!url) return "";
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function fmtDate(s: string | null): string {
  if (!s) return "";
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("ja-JP", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export function safeHref(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}
