/**
 * Unified AI client — supports Claude (Anthropic), OpenAI, and Kimi (Moonshot AI).
 * Switch providers by setting AI_PROVIDER=claude|openai|kimi in your .env.local.
 */
import Anthropic from "@anthropic-ai/sdk";

export type AIProvider = "claude" | "openai" | "kimi";

export const AI_PROVIDER: AIProvider =
  (process.env.AI_PROVIDER as AIProvider) || "claude";

export const AI_MODEL: string = (() => {
  if (AI_PROVIDER === "openai") {
    return process.env.OPENAI_MODEL || "gpt-4o-mini";
  }
  if (AI_PROVIDER === "kimi") {
    return process.env.KIMI_MODEL || "moonshot-v1-8k";
  }
  return process.env.CLAUDE_MODEL || "claude-sonnet-4-6";
})();

// ── Claude ────────────────────────────────────────────────────────────────────

let claudeClient: Anthropic | null = null;

function getClaudeClient(): Anthropic {
  if (!claudeClient) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");
    claudeClient = new Anthropic({ apiKey });
  }
  return claudeClient;
}

async function callClaude(prompt: string, maxTokens: number): Promise<string> {
  const client = getClaudeClient();
  const response = await client.messages.create({
    model: AI_MODEL,
    max_tokens: maxTokens,
    messages: [{ role: "user", content: prompt }],
  });
  return response.content[0].type === "text" ? response.content[0].text : "";
}

// ── Kimi (Moonshot AI — OpenAI-compatible) ────────────────────────────────────

async function callKimi(prompt: string, maxTokens: number): Promise<string> {
  const apiKey = process.env.KIMI_API_KEY;
  if (!apiKey) throw new Error("KIMI_API_KEY is not set");

  const res = await fetch("https://api.moonshot.cn/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: AI_MODEL,
      max_tokens: maxTokens,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Kimi API error ${res.status}: ${err}`);
  }

  const data = (await res.json()) as {
    choices: { message: { content: string } }[];
  };
  return data.choices[0]?.message?.content ?? "";
}

// ── OpenAI ────────────────────────────────────────────────────────────────────

async function callOpenAI(prompt: string, maxTokens: number): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not set");

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: AI_MODEL,
      max_tokens: maxTokens,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI API error ${res.status}: ${err}`);
  }

  const data = (await res.json()) as {
    choices: { message: { content: string } }[];
  };
  return data.choices[0]?.message?.content ?? "";
}

// ── Unified entry point ───────────────────────────────────────────────────────

export async function callAI(prompt: string, maxTokens: number): Promise<string> {
  if (AI_PROVIDER === "openai") return callOpenAI(prompt, maxTokens);
  if (AI_PROVIDER === "kimi") return callKimi(prompt, maxTokens);
  return callClaude(prompt, maxTokens);
}
