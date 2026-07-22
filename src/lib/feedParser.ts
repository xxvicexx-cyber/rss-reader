import { XMLParser } from "fast-xml-parser";
import type { ParsedFeedItem } from "../types";

function arr<T>(v: T | T[] | undefined | null): T[] {
  if (v == null) return [];
  return Array.isArray(v) ? v : [v];
}

function textOf(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if ("#text" in o) return String(o["#text"]);
    if ("__cdata" in o) return String(o["__cdata"]);
  }
  return "";
}

function detectCharset(buffer: ArrayBuffer, contentType: string | null): string {
  if (contentType) {
    const m = /charset=([^;]+)/i.exec(contentType);
    if (m) return m[1].trim().toLowerCase();
  }
  const head = new TextDecoder("ascii").decode(buffer.slice(0, 200));
  const m2 = /encoding=["']([^"']+)["']/i.exec(head);
  if (m2) return m2[1].trim().toLowerCase();
  return "utf-8";
}

function normalizeDate(raw: string): string | null {
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function atomLink(entry: Record<string, any>): string | null {
  const links = arr(entry.link);
  if (links.length === 0) return null;
  const alt = links.find((l) => !l["@_rel"] || l["@_rel"] === "alternate");
  const chosen = alt || links[0];
  return chosen?.["@_href"] || null;
}

function extractImage(item: Record<string, any>, contentHtml: string | null): string | null {
  for (const e of arr(item.enclosure)) {
    const type = e["@_type"] || "";
    const url = e["@_url"];
    if (url && (type.startsWith("image") || /\.(jpg|jpeg|png|gif|webp)(\?|$)/i.test(url))) return url;
  }
  const mediaCandidates = [...arr(item["media:content"]), ...arr(item["media:thumbnail"])];
  for (const m of mediaCandidates) {
    const url = m["@_url"];
    const medium = m["@_medium"] || "";
    const type = m["@_type"] || "";
    if (url && (medium === "image" || type.startsWith("image") || (!medium && !type))) return url;
  }
  if (contentHtml) {
    const match = /<img[^>]+src=["']([^"']+)["']/i.exec(contentHtml);
    if (match) return match[1];
  }
  return null;
}

export function parseFeed(xml: string): { title: string | null; items: ParsedFeedItem[] } {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    textNodeName: "#text",
    cdataPropName: "__cdata",
    trimValues: true,
  });
  const doc = parser.parse(xml);

  if (doc.rss?.channel) {
    const channel = doc.rss.channel;
    const title = textOf(channel.title) || null;
    const items: ParsedFeedItem[] = arr(channel.item).map((item: Record<string, any>) => {
      const contentHtml = textOf(item["content:encoded"]) || textOf(item.description) || null;
      const link = textOf(item.link) || null;
      const guid = textOf(item.guid) || link || crypto.randomUUID();
      return {
        guid,
        url: link,
        title: textOf(item.title) || "(タイトルなし)",
        contentHtml,
        imageUrl: extractImage(item, contentHtml),
        publishedAt: normalizeDate(textOf(item.pubDate)),
      };
    });
    return { title, items };
  }

  if (doc.feed) {
    const feed = doc.feed;
    const title = textOf(feed.title) || null;
    const items: ParsedFeedItem[] = arr(feed.entry).map((entry: Record<string, any>) => {
      const contentHtml = textOf(entry.content) || textOf(entry.summary) || null;
      const link = atomLink(entry);
      const guid = textOf(entry.id) || link || crypto.randomUUID();
      return {
        guid,
        url: link,
        title: textOf(entry.title) || "(タイトルなし)",
        contentHtml,
        imageUrl: extractImage(entry, contentHtml),
        publishedAt: normalizeDate(textOf(entry.published) || textOf(entry.updated)),
      };
    });
    return { title, items };
  }

  throw new Error("rss/atom フィードとして認識できません");
}

export async function fetchAndParseFeed(
  feedUrl: string,
  timeoutMs = 15000,
): Promise<{ title: string | null; items: ParsedFeedItem[] }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(feedUrl, {
      signal: ctrl.signal,
      headers: { "User-Agent": "rss-reader/1.0 (+personal use)" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buffer = await res.arrayBuffer();
    const charset = detectCharset(buffer, res.headers.get("content-type"));
    let xml: string;
    try {
      xml = new TextDecoder(charset, { fatal: false, ignoreBOM: false }).decode(buffer);
    } catch {
      xml = new TextDecoder("utf-8", { fatal: false, ignoreBOM: false }).decode(buffer);
    }
    return parseFeed(xml);
  } finally {
    clearTimeout(timer);
  }
}
