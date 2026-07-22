import type { Env } from "../types";

export const SUMMARY_MIN_LENGTH = 300;

export async function callAnthropicSummary(env: Env, plainText: string): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: env.ANTHROPIC_MODEL,
      max_tokens: 300,
      messages: [
        {
          role: "user",
          content: `次の記事本文を日本語で3行に要約してください。前置きや見出しは不要で、要約の3行だけを出力してください。\n\n---\n${plainText.slice(0, 6000)}`,
        },
      ],
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Anthropic API error ${res.status}: ${body.slice(0, 300)}`);
  }

  const json = (await res.json()) as { content?: { type: string; text?: string }[] };
  const text = json.content?.find((c) => c.type === "text")?.text?.trim();
  if (!text) throw new Error("Anthropic API から要約テキストを取得できませんでした");
  return text;
}
