import { z } from "zod";

export const UserRoleSchema = z.enum(["student", "worker", "manager"]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const AudienceSchema = z.enum([
  "general",
  "professor",
  "groupmate",
  "interviewer",
  "boss",
  "colleague",
  "client",
  "vendor",
  "executive",
  "direct-report",
  "cross-team",
  "friend",
]);
export type Audience = z.infer<typeof AudienceSchema>;

export const ToneStyleSchema = z.enum([
  "natural",
  "shorter",
  "formal",
  "casual",
  "softer",
  "sharper",
  "poetic",
]);
export type ToneStyle = z.infer<typeof ToneStyleSchema>;

export const ExplanationLangSchema = z.enum(["zh-HK", "zh-TW", "en"]);
export type ExplanationLang = z.infer<typeof ExplanationLangSchema>;

export const EnglishVariantSchema = z.enum(["UK", "US"]);
export type EnglishVariant = z.infer<typeof EnglishVariantSchema>;

export const ChangeCategorySchema = z.enum([
  "chinglish",
  "grammar",
  "preposition",
  "word-choice",
  "tone",
  "conciseness",
  "translation",
]);
export type ChangeCategory = z.infer<typeof ChangeCategorySchema>;

export const AIProviderTypeSchema = z.enum([
  "server",
  "gemini",
  "openai",
  "anthropic",
  "custom",
]);
export type AIProviderType = z.infer<typeof AIProviderTypeSchema>;

export const ChangeItemSchema = z.object({
  original: z.string().default(""),
  improved: z.string().default(""),
  reason: z.string().default(""),
  category: ChangeCategorySchema.catch("word-choice"),
  patternKey: z.string().optional(),
  patternTitle: z.string().optional(),
  exampleBad: z.string().optional(),
  exampleGood: z.string().optional(),
});
export type ChangeItem = z.infer<typeof ChangeItemSchema>;

export const CheckResultPayloadSchema = z.object({
  improvedText: z.string().min(1),
  isMixedLanguage: z.boolean().default(false),
  naturalnessScore: z.number().min(0).max(100).catch(70),
  improvedScore: z.number().min(0).max(100).catch(95),
  summaryNote: z.string().default(""),
  changes: z.array(ChangeItemSchema).default([]),
});

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface CheckResponse {
  improvedText: string;
  isMixedLanguage: boolean;
  naturalnessScore: number;
  improvedScore: number;
  summaryNote: string;
  changes: ChangeItem[];
  providerUsed: string;
  engineMode?: "basic-free" | "ai";
  needsAIForChinese?: boolean;
  usage?: TokenUsage;
  isDemo?: boolean;
}

export const VariantItemSchema = z.object({
  style: z.enum(["natural", "concise", "polite"]),
  label: z.string(),
  text: z.string().min(1),
  note: z.string().default(""),
});
export type VariantItem = z.infer<typeof VariantItemSchema>;

export const VariantsPayloadSchema = z.object({
  variants: z.array(VariantItemSchema).min(1),
});

export interface VariantsResponse {
  variants: VariantItem[];
  providerUsed: string;
  engineMode?: "basic-free" | "ai";
  usage?: TokenUsage;
  isDemo?: boolean;
}

export interface BYOKConfig {
  provider: AIProviderType;
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export interface CheckRequestBody {
  text: string;
  role: UserRole;
  audience: Audience;
  tone: ToneStyle;
  replyContext?: string;
  refineInstruction?: string;
  explanationLang: ExplanationLang;
  englishVariant: EnglishVariant;
  byok?: BYOKConfig;
}

export type MasteryLevel = "new" | "practicing" | "mastered";

export interface MistakePattern {
  patternKey: string;
  title: string;
  category: ChangeCategory;
  roleTags: UserRole[];
  count: number;
  correctQuizCount: number;
  mastery: MasteryLevel;
  exampleBad: string;
  exampleGood: string;
  explanation: string;
  recentSamples: Array<{
    original: string;
    improved: string;
    timestamp: number;
  }>;
  lastSeenAt: number;
  isSeeded?: boolean;
}

export interface HistoryEntry {
  id: string;
  originalText: string;
  improvedText: string;
  replyContext?: string;
  role: UserRole;
  audience: Audience;
  tone: ToneStyle;
  isMixedLanguage: boolean;
  naturalnessScore: number;
  improvedScore: number;
  summaryNote: string;
  changes: ChangeItem[];
  starred: boolean;
  createdAt: number;
  providerUsed: string;
  isDemo?: boolean;
}

export interface DailyUsage {
  date: string; // YYYY-MM-DD
  requests: number;
  aiRequests: number;
  basicRequests: number;
  totalTokens: number;
}

export interface AppSettings {
  explanationLang: ExplanationLang;
  englishVariant: EnglishVariant;
  theme: "light" | "dark" | "system";
  dailyLimit: number; // 0 means unlimited / hide bar warning
  byok: BYOKConfig;
}
