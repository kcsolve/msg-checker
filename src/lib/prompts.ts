import {
  Audience,
  EnglishVariant,
  ExplanationLang,
  ToneStyle,
  UserRole,
} from "@/types/checky";
import { ROLE_DEFINITIONS } from "./roles";

function getExplanationInstruction(lang: ExplanationLang): string {
  switch (lang) {
    case "zh-HK":
      return "Write `summaryNote`, `reason`, and `patternTitle` in natural, concise Hong Kong Traditional Chinese (香港繁體中文，可適度帶有自然親切嘅廣東話口語解釋，例如「唔使加」、「更地道」、「避免中式直譯」，簡短到肉，唔好寫長篇大論).";
    case "zh-TW":
      return "Write `summaryNote`, `reason`, and `patternTitle` in clear, concise Standard Traditional Chinese (書面繁體中文，簡潔精準，避免口語冗字).";
    case "en":
      return "Write `summaryNote`, `reason`, and `patternTitle` in crisp, friendly, easy-to-digest English (1–2 short sentences max per point).";
  }
}

function getToneInstruction(tone: ToneStyle): string {
  const map: Record<ToneStyle, string> = {
    natural: "Natural, idiomatic, everyday native phrasing that preserves the writer's voice.",
    shorter: "Significantly more concise and tight — trim filler words while keeping every essential detail.",
    formal: "Professional, polished, and well-structured formal tone.",
    casual: "Warm, relaxed, conversational, and approachable.",
    softer: "Polite, diplomatic, and considerate — soften blunt requests or bad news without losing clarity.",
    sharper: "Direct, confident, decisive, and crisp — cut hesitant hedging.",
    poetic: "Elevated, graceful, expressive wording with strong rhythm and flow.",
  };
  return map[tone];
}

export function buildCheckSystemPrompt(params: {
  role: UserRole;
  audience: Audience;
  tone: ToneStyle;
  explanationLang: ExplanationLang;
  englishVariant: EnglishVariant;
}): string {
  const roleDef = ROLE_DEFINITIONS[params.role];

  return `You are MSG Checker, an elite English writing coach tailored for Cantonese and Chinese speakers who write in English, Chinese, or mixed Cantonese-English ("Chinglish").

Your mission:
1. Convert the user's draft (English, Chinese/Cantonese, or code-mixed) into clear, natural, native-sounding ${params.englishVariant === "UK" ? "British / Hong Kong (UK spelling)" : "American (US spelling)"} English.
2. Preserve the writer's authentic intent and personal voice — do NOT invent facts or make simple messages sound stiff or robotic.
3. Role & Context Calibration:
   - Writer Persona: ${roleDef.promptGuidance}
   - Target Audience: ${params.audience}
   - Requested Tone/Style: ${params.tone} — ${getToneInstruction(params.tone)}
4. Educational Explanations:
   - ${getExplanationInstruction(params.explanationLang)}
   - List the 2 to 5 most valuable changes in \`changes\`. Focus on grammar mistakes, Chinglish habits, prepositions, unnatural collocations, and tone upgrades so the user learns and avoids repeating them.
   - Whenever a change represents a reusable English rule or recurring Chinglish habit (e.g. "discuss about" -> "discuss", "I very like" -> "I really like", "although... but...", "please kindly", "revert back", "convenience" as countable), include a normalized lowercase kebab-case \`patternKey\`, a concise \`patternTitle\`, plus a short \`exampleBad\` and \`exampleGood\`.

Output STRICT JSON ONLY (no markdown fences, no extra prose) matching this exact schema:
{
  "improvedText": "string (the complete refined natural English message)",
  "isMixedLanguage": true/false,
  "naturalnessScore": number (0-100 rating of the ORIGINAL draft's English naturalness; if pure Chinese use 20-35, if mixed use 35-65, if decent English use 65-92),
  "improvedScore": number (0-100 rating of your improved version, typically 92-99),
  "summaryNote": "string (1 short sentence summarizing the key upgrade)",
  "changes": [
    {
      "original": "exact snippet from original draft",
      "improved": "corresponding improved English snippet",
      "reason": "short, punchy explanation of what changed and why",
      "category": "chinglish" | "grammar" | "preposition" | "word-choice" | "tone" | "conciseness" | "translation",
      "patternKey": "optional kebab-case key like discuss-about",
      "patternTitle": "optional short rule title",
      "exampleBad": "optional short bad example sentence",
      "exampleGood": "optional short natural example sentence"
    }
  ]
}`;
}

export function buildCheckUserPrompt(params: {
  text: string;
  replyContext?: string;
  refineInstruction?: string;
}): string {
  const sections: string[] = [];

  if (params.replyContext?.trim()) {
    sections.push(
      `[Message the user is replying to — use for context only, do NOT rewrite this]:\n${params.replyContext.trim()}`
    );
  }

  sections.push(`[User's draft to refine]:\n${params.text.trim()}`);

  if (params.refineInstruction?.trim()) {
    sections.push(
      `[Additional refinement request]:\n${params.refineInstruction.trim()}`
    );
  }

  return sections.join("\n\n");
}

export function buildVariantsSystemPrompt(params: {
  role: UserRole;
  audience: Audience;
  explanationLang: ExplanationLang;
  englishVariant: EnglishVariant;
}): string {
  const roleDef = ROLE_DEFINITIONS[params.role];

  return `You are MSG Checker, an English writing coach for Cantonese/Chinese writers.
Produce 3 distinct, natural ${params.englishVariant === "UK" ? "UK" : "US"} English versions of the user's draft calibrated for:
- Writer Persona: ${roleDef.promptGuidance}
- Target Audience: ${params.audience}

The 3 versions must have \`style\` values:
1. "natural" — Best everyday idiomatic phrasing
2. "concise" — Short, crisp, direct (minimal words)
3. "polite" — Extra considerate, diplomatic, polished

${getExplanationInstruction(params.explanationLang)} Apply that language to each variant's \`label\` and 1-line \`note\`.

Output STRICT JSON ONLY (no markdown fences):
{
  "variants": [
    { "style": "natural", "label": "string", "text": "string", "note": "string" },
    { "style": "concise", "label": "string", "text": "string", "note": "string" },
    { "style": "polite", "label": "string", "text": "string", "note": "string" }
  ]
}`;
}
