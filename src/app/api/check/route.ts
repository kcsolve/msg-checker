import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  AIProviderTypeSchema,
  AudienceSchema,
  CheckResponse,
  CheckResultPayloadSchema,
  EnglishVariantSchema,
  ExplanationLangSchema,
  ToneStyleSchema,
  UserRoleSchema,
} from "@/types/checky";
import { buildCheckSystemPrompt, buildCheckUserPrompt } from "@/lib/prompts";
import {
  callLLMJson,
  ProviderRateLimitError,
  resolveProvider,
} from "@/lib/llm";
import { runFreeBasicCheck } from "@/lib/free-engine";
import { containsCJK } from "@/lib/diff";

const RequestSchema = z.object({
  text: z.string().trim().min(1, "請先輸入想檢查或改寫的內容").max(4000),
  role: UserRoleSchema.default("worker"),
  audience: AudienceSchema.default("general"),
  tone: ToneStyleSchema.default("natural"),
  replyContext: z.string().max(3000).optional(),
  refineInstruction: z.string().max(400).optional(),
  explanationLang: ExplanationLangSchema.default("zh-HK"),
  englishVariant: EnglishVariantSchema.default("UK"),
  byok: z
    .object({
      provider: AIProviderTypeSchema,
      apiKey: z.string().default(""),
      model: z.string().default(""),
      baseUrl: z.string().optional(),
    })
    .optional(),
});

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const parsedReq = RequestSchema.safeParse(rawBody);

    if (!parsedReq.success) {
      return NextResponse.json(
        { error: parsedReq.error.issues[0]?.message || "Invalid request body" },
        { status: 400 }
      );
    }

    const input = parsedReq.data;
    const resolved = resolveProvider(input.byok);

    if (!resolved) {
      const freeRes = await runFreeBasicCheck({
        text: input.text,
        role: input.role,
        audience: input.audience,
        tone: input.tone,
        replyContext: input.replyContext,
        refineInstruction: input.refineInstruction,
        explanationLang: input.explanationLang,
        englishVariant: input.englishVariant,
      });
      return NextResponse.json(freeRes);
    }

    const systemPrompt = buildCheckSystemPrompt({
      role: input.role,
      audience: input.audience,
      tone: input.tone,
      explanationLang: input.explanationLang,
      englishVariant: input.englishVariant,
    });

    const userPrompt = buildCheckUserPrompt({
      text: input.text,
      replyContext: input.replyContext,
      refineInstruction: input.refineInstruction,
    });

    const llmResult = await callLLMJson({
      provider: resolved,
      systemPrompt,
      userPrompt,
      temperature: input.tone === "poetic" ? 0.55 : 0.3,
    });

    const parsedJson = JSON.parse(llmResult.json);
    const validated = CheckResultPayloadSchema.parse(parsedJson);

    const unchanged =
      validated.improvedText.trim() === input.text.trim() ||
      validated.changes.length === 0;

    const response: CheckResponse = {
      ...validated,
      improvedScore: unchanged
        ? validated.naturalnessScore
        : Math.max(validated.naturalnessScore, validated.improvedScore),
      isMixedLanguage: validated.isMixedLanguage || containsCJK(input.text),
      providerUsed: `${resolved.provider}:${resolved.model}`,
      engineMode: "ai",
      usage: llmResult.usage,
      isDemo: false,
    };

    return NextResponse.json(response);
  } catch (err) {
    if (err instanceof ProviderRateLimitError) {
      return NextResponse.json(
        { error: err.message, rateLimited: true },
        { status: 429 }
      );
    }
    const message =
      err instanceof Error ? err.message : "改寫時發生未知錯誤，請稍後再試。";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
