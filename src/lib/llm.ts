import { BYOKConfig, TokenUsage } from "@/types/checky";

export interface ResolvedProvider {
  provider: "gemini" | "openai" | "anthropic" | "custom";
  apiKey: string;
  model: string;
  baseUrl?: string;
  source: "byok" | "server";
}

export interface LLMCallResult {
  json: string;
  usage?: TokenUsage;
}

export class ProviderRateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProviderRateLimitError";
  }
}

export function resolveProvider(byok?: BYOKConfig): ResolvedProvider | null {
  if (byok && byok.provider !== "server") {
    const apiKey = byok.apiKey?.trim() || "";
    const isCustom = byok.provider === "custom";
    if (apiKey || isCustom) {
      return {
        provider: byok.provider,
        apiKey,
        model: byok.model?.trim() || defaultModelForProvider(byok.provider),
        baseUrl: byok.baseUrl?.trim(),
        source: "byok",
      };
    }
  }

  const preferred = (
    process.env.DEFAULT_AI_PROVIDER || "gemini"
  ).toLowerCase();

  const candidates: Array<() => ResolvedProvider | null> = [
    () =>
      process.env.GEMINI_API_KEY
        ? {
            provider: "gemini",
            apiKey: process.env.GEMINI_API_KEY,
            model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
            source: "server",
          }
        : null,
    () =>
      process.env.OPENAI_API_KEY
        ? {
            provider: "openai",
            apiKey: process.env.OPENAI_API_KEY,
            model: process.env.OPENAI_MODEL || "gpt-4o-mini",
            source: "server",
          }
        : null,
    () =>
      process.env.ANTHROPIC_API_KEY
        ? {
            provider: "anthropic",
            apiKey: process.env.ANTHROPIC_API_KEY,
            model: process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest",
            source: "server",
          }
        : null,
    () =>
      process.env.CUSTOM_AI_BASE_URL && process.env.CUSTOM_AI_MODEL
        ? {
            provider: "custom",
            apiKey: process.env.CUSTOM_AI_API_KEY || "",
            model: process.env.CUSTOM_AI_MODEL,
            baseUrl: process.env.CUSTOM_AI_BASE_URL,
            source: "server",
          }
        : null,
  ];

  const orderMap: Record<string, number> = {
    gemini: 0,
    openai: 1,
    anthropic: 2,
    custom: 3,
  };
  const preferredIdx = orderMap[preferred] ?? 0;
  const preferredResolved = candidates[preferredIdx]?.();
  if (preferredResolved) return preferredResolved;

  for (const fn of candidates) {
    const res = fn();
    if (res) return res;
  }

  return null;
}

export function defaultModelForProvider(
  provider: "gemini" | "openai" | "anthropic" | "custom"
): string {
  switch (provider) {
    case "gemini":
      return "gemini-2.5-flash";
    case "openai":
      return "gpt-4o-mini";
    case "anthropic":
      return "claude-3-5-haiku-latest";
    case "custom":
      return "qwen2.5:7b";
  }
}

export function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function handleHttpError(providerLabel: string, status: number, errText: string): never {
  if (status === 429) {
    throw new ProviderRateLimitError(
      `${providerLabel} API 已達速率或免費額度上限（429），請稍候再試，或暫時切換至免費基本版繼續使用。`
    );
  }
  if (status === 401 || status === 403) {
    throw new Error(
      `${providerLabel} API Key 無效或未授權（${status}），請於右上角設定頁檢查 Key 是否正確。`
    );
  }
  throw new Error(
    `${providerLabel} API error (${status}): ${errText.slice(0, 200)}`
  );
}

export async function callLLMJson(params: {
  provider: ResolvedProvider;
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
}): Promise<LLMCallResult> {
  const { provider, systemPrompt, userPrompt, temperature = 0.35 } = params;

  if (provider.provider === "gemini") {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      provider.model
    )}:generateContent?key=${encodeURIComponent(provider.apiKey)}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      handleHttpError("Gemini", res.status, errText);
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        totalTokenCount?: number;
      };
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Gemini returned an empty response.");

    const usage: TokenUsage | undefined = data.usageMetadata
      ? {
          promptTokens: data.usageMetadata.promptTokenCount ?? 0,
          completionTokens: data.usageMetadata.candidatesTokenCount ?? 0,
          totalTokens:
            data.usageMetadata.totalTokenCount ??
            (data.usageMetadata.promptTokenCount ?? 0) +
              (data.usageMetadata.candidatesTokenCount ?? 0),
        }
      : undefined;

    return { json: extractJsonString(text), usage };
  }

  if (provider.provider === "anthropic") {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": provider.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: provider.model,
        max_tokens: 1800,
        temperature,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      handleHttpError("Anthropic", res.status, errText);
    }

    const data = (await res.json()) as {
      content?: Array<{ type: string; text?: string }>;
      usage?: { input_tokens?: number; output_tokens?: number };
    };
    const text = data.content?.find((c) => c.type === "text")?.text;
    if (!text) throw new Error("Anthropic returned an empty response.");

    const usage: TokenUsage | undefined = data.usage
      ? {
          promptTokens: data.usage.input_tokens ?? 0,
          completionTokens: data.usage.output_tokens ?? 0,
          totalTokens:
            (data.usage.input_tokens ?? 0) + (data.usage.output_tokens ?? 0),
        }
      : undefined;

    return { json: extractJsonString(text), usage };
  }

  // OpenAI or OpenAI-Compatible (Ollama, OpenRouter, DeepSeek, etc.)
  const baseUrl =
    provider.provider === "custom"
      ? (provider.baseUrl || "http://localhost:11434/v1").replace(/\/+$/, "")
      : "https://api.openai.com/v1";

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (provider.apiKey) {
    headers["Authorization"] = `Bearer ${provider.apiKey}`;
  }

  const body: Record<string, unknown> = {
    model: provider.model,
    temperature,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  };

  if (provider.provider === "openai") {
    body.response_format = { type: "json_object" };
  }

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    handleHttpError(
      provider.provider === "custom" ? "Custom AI" : "OpenAI",
      res.status,
      errText
    );
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
      total_tokens?: number;
    };
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("AI provider returned an empty response.");

  const usage: TokenUsage | undefined = data.usage
    ? {
        promptTokens: data.usage.prompt_tokens ?? 0,
        completionTokens: data.usage.completion_tokens ?? 0,
        totalTokens:
          data.usage.total_tokens ??
          (data.usage.prompt_tokens ?? 0) +
            (data.usage.completion_tokens ?? 0),
      }
    : undefined;

  return { json: extractJsonString(text), usage };
}
