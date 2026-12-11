import {
  CheckRequestBody,
  CheckResponse,
  CheckResultPayloadSchema,
  VariantsPayloadSchema,
  VariantsResponse,
} from "@/types/checky";
import {
  callLLMJson,
  defaultModelForProvider,
  ProviderRateLimitError,
  ResolvedProvider,
} from "./llm";
import { buildCheckSystemPrompt, buildCheckUserPrompt, buildVariantsSystemPrompt } from "./prompts";
import { runFreeBasicCheck, runFreeBasicVariants } from "./free-engine";
import { containsCJK } from "./diff";

export const IS_STATIC_EXPORT =
  process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";

export class ClientCheckError extends Error {
  rateLimited: boolean;
  constructor(message: string, rateLimited = false) {
    super(message);
    this.rateLimited = rateLimited;
  }
}

function resolveClientBYOK(
  byok?: CheckRequestBody["byok"]
): ResolvedProvider | null {
  if (!byok || byok.provider === "server") return null;
  const apiKey = byok.apiKey?.trim() || "";
  if (!apiKey && byok.provider !== "custom") return null;
  return {
    provider: byok.provider,
    apiKey,
    model: byok.model?.trim() || defaultModelForProvider(byok.provider),
    baseUrl: byok.baseUrl?.trim(),
    source: "byok",
  };
}

export async function fetchServerStatus(): Promise<{
  hasServerProvider: boolean;
  serverProviderName: string | null;
  serverModel: string | null;
}> {
  if (IS_STATIC_EXPORT) {
    return {
      hasServerProvider: false,
      serverProviderName: null,
      serverModel: null,
    };
  }
  try {
    const res = await fetch("/api/status");
    if (!res.ok) throw new Error("status failed");
    return (await res.json()) as {
      hasServerProvider: boolean;
      serverProviderName: string | null;
      serverModel: string | null;
    };
  } catch {
    return {
      hasServerProvider: false,
      serverProviderName: null,
      serverModel: null,
    };
  }
}

export async function executeCheck(
  body: CheckRequestBody
): Promise<CheckResponse> {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new ClientCheckError(
        data.error || "改寫失敗，請檢查設定或稍後再試。",
        res.status === 429 || Boolean(data.rateLimited)
      );
    }
    return data as CheckResponse;
  }

  // Static deployment (GitHub Pages): run directly in browser
  const resolved = resolveClientBYOK(body.byok);
  if (!resolved) {
    return runFreeBasicCheck({
      text: body.text,
      role: body.role,
      audience: body.audience,
      tone: body.tone,
      replyContext: body.replyContext,
      refineInstruction: body.refineInstruction,
      explanationLang: body.explanationLang,
      englishVariant: body.englishVariant,
    });
  }

  try {
    const systemPrompt = buildCheckSystemPrompt({
      role: body.role,
      audience: body.audience,
      tone: body.tone,
      explanationLang: body.explanationLang,
      englishVariant: body.englishVariant,
    });
    const userPrompt = buildCheckUserPrompt({
      text: body.text,
      replyContext: body.replyContext,
      refineInstruction: body.refineInstruction,
    });
    const llmResult = await callLLMJson({
      provider: resolved,
      systemPrompt,
      userPrompt,
      temperature: body.tone === "poetic" ? 0.55 : 0.3,
    });
    const validated = CheckResultPayloadSchema.parse(JSON.parse(llmResult.json));
    const unchanged =
      validated.improvedText.trim() === body.text.trim() ||
      validated.changes.length === 0;
    return {
      ...validated,
      improvedScore: unchanged
        ? validated.naturalnessScore
        : Math.max(validated.naturalnessScore, validated.improvedScore),
      isMixedLanguage: validated.isMixedLanguage || containsCJK(body.text),
      providerUsed: `${resolved.provider}:${resolved.model}`,
      engineMode: "ai",
      usage: llmResult.usage,
      isDemo: false,
    };
  } catch (err) {
    if (err instanceof ProviderRateLimitError) {
      throw new ClientCheckError(err.message, true);
    }
    throw new ClientCheckError(
      err instanceof Error
        ? err.message
        : "AI 呼叫失敗（若使用瀏覽器直連，推薦使用 Gemini 或 OpenAI Key）。"
    );
  }
}

export async function executeVariants(
  body: Omit<CheckRequestBody, "tone" | "refineInstruction">
): Promise<VariantsResponse> {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/variants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new ClientCheckError(
        data.error || "產生多語氣版本失敗。",
        res.status === 429 || Boolean(data.rateLimited)
      );
    }
    return data as VariantsResponse;
  }

  const resolved = resolveClientBYOK(body.byok);
  if (!resolved) {
    return runFreeBasicVariants({
      text: body.text,
      role: body.role,
      audience: body.audience,
      explanationLang: body.explanationLang,
      englishVariant: body.englishVariant,
    });
  }

  const systemPrompt = buildVariantsSystemPrompt({
    role: body.role,
    audience: body.audience,
    explanationLang: body.explanationLang,
    englishVariant: body.englishVariant,
  });
  const userPrompt = buildCheckUserPrompt({
    text: body.text,
    replyContext: body.replyContext,
  });
  const llmResult = await callLLMJson({
    provider: resolved,
    systemPrompt,
    userPrompt,
    temperature: 0.4,
  });
  const validated = VariantsPayloadSchema.parse(JSON.parse(llmResult.json));
  return {
    variants: validated.variants,
    providerUsed: `${resolved.provider}:${resolved.model}`,
    engineMode: "ai",
    usage: llmResult.usage,
    isDemo: false,
  };
}
