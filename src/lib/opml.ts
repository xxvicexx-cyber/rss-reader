import { XMLParser } from "fast-xml-parser";

function arr<T>(v: T | T[] | undefined | null): T[] {
  if (v == null) return [];
  return Array.isArray(v) ? v : [v];
}

function escXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function generateOpml(feeds: { url: string; title: string | null }[]): string {
  const outlines = feeds
    .map((f) => {
      const label = escXml(f.title ?? f.url);
      return `    <outline text="${label}" title="${label}" type="rss" xmlUrl="${escXml(f.url)}" />`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<opml version="2.0">\n  <head>\n    <title>RSS Reader Feeds</title>\n  </head>\n  <body>\n${outlines}\n  </body>\n</opml>\n`;
}

export function parseOpml(xml: string): { url: string; title: string | null }[] {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
  const doc = parser.parse(xml);
  const body = doc.opml?.body;
  if (!body) throw new Error("OPMLとして認識できません");

  const results: { url: string; title: string | null }[] = [];
  function walk(outline: unknown) {
    for (const o of arr(outline as Record<string, any> | Record<string, any>[])) {
      const url = o["@_xmlUrl"];
      if (url) {
        results.push({ url, title: o["@_title"] || o["@_text"] || null });
      }
      if (o.outline) walk(o.outline);
    }
  }
  walk(body.outline);
  return results;
}
