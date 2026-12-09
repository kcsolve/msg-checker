import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  AIProviderTypeSchema,
  AudienceSchema,
  EnglishVariantSchema,
  ExplanationLangSchema,
  UserRoleSchema,
  VariantsPayloadSchema,
  VariantsResponse,
} from "@/types/checky";
import { buildCheckUserPrompt, buildVariantsSystemPrompt } from "@/lib/prompts";
import {
  callLLMJson,
  ProviderRateLimitError,
  resolveProvider,
} from "@/lib/llm";
import { runFreeBasicVariants } from "@/lib/free-engine";

const RequestSchema = z.object({
  text: z.string().trim().min(1).max(4000),
  role: UserRoleSchema.default("worker"),
  audience: AudienceSchema.default("general"),
  replyContext: z.string().max(3000).optional(),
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
      const freeVariants = await runFreeBasicVariants({
        text: input.text,
        role: input.role,
        audience: input.audience,
        explanationLang: input.explanationLang,
        englishVariant: input.englishVariant,
      });
      return NextResponse.json(freeVariants);
    }

    const systemPrompt = buildVariantsSystemPrompt({
      role: input.role,
      audience: input.audience,
      explanationLang: input.explanationLang,
      englishVariant: input.englishVariant,
    });

    const userPrompt = buildCheckUserPrompt({
      text: input.text,
      replyContext: input.replyContext,
    });

    const llmResult = await callLLMJson({
      provider: resolved,
      systemPrompt,
      userPrompt,
      temperature: 0.4,
    });

    const parsedJson = JSON.parse(llmResult.json);
    const validated = VariantsPayloadSchema.parse(parsedJson);

    const response: VariantsResponse = {
      variants: validated.variants,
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
      err instanceof Error ? err.message : "產生多語氣版本時發生錯誤。";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
