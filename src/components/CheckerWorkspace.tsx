"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ClipboardPaste,
  CornerDownLeft,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  MessageSquareQuote,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { CheckResponse, ToneStyle, VariantItem } from "@/types/checky";
import { ROLE_DEFINITIONS, TONE_OPTIONS } from "@/lib/roles";
import { useCheckyStore } from "@/lib/storage";
import {
  ClientCheckError,
  executeCheck,
  executeVariants,
} from "@/lib/client-engine";
import { ResultCard } from "./ResultCard";
import { ExplanationList } from "./ExplanationList";
import { VariantsPanel } from "./VariantsPanel";
import { UsageBar } from "./UsageBar";

interface CheckerWorkspaceProps {
  externalDraft?: {
    text: string;
    replyContext?: string;
    nonce: number;
  } | null;
  onOpenLessons: () => void;
  onOpenSettings: () => void;
  isDemoMode: boolean;
}

export function CheckerWorkspace({
  externalDraft,
  onOpenLessons,
  onOpenSettings,
  isDemoMode,
}: CheckerWorkspaceProps) {
  const activeRole = useCheckyStore((s) => s.activeRole);
  const activeTone = useCheckyStore((s) => s.activeTone);
  const settings = useCheckyStore((s) => s.settings);
  const mistakes = useCheckyStore((s) => s.mistakes);
  const history = useCheckyStore((s) => s.history);
  const dailyUsage = useCheckyStore((s) => s.dailyUsage);

  const setTone = useCheckyStore((s) => s.setTone);
  const recordCheck = useCheckyStore((s) => s.recordCheck);
  const updateHistoryEntry = useCheckyStore((s) => s.updateHistoryEntry);
  const recordExtraUsage = useCheckyStore((s) => s.recordExtraUsage);
  const updateBYOK = useCheckyStore((s) => s.updateBYOK);
  const toggleStar = useCheckyStore((s) => s.toggleStar);

  const roleDef = ROLE_DEFINITIONS[activeRole];
  const isBasicFree = isDemoMode;
  const activeExamples = isBasicFree ? roleDef.basicExamples : roleDef.examples;

  const [draft, setDraft] = useState("");
  const [replyContext, setReplyContext] = useState("");
  const [showReplyContext, setShowReplyContext] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiFeatureNotice, setAiFeatureNotice] = useState<string | null>(null);
  const [isRateLimited, setIsRateLimited] = useState(false);

  const [result, setResult] = useState<CheckResponse | null>(null);
  const [lastCheckedText, setLastCheckedText] = useState("");
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);

  const [variants, setVariants] = useState<VariantItem[] | null>(null);
  const [isLoadingVariants, setIsLoadingVariants] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const replyContextRef = useRef<HTMLTextAreaElement>(null);

  // Sync external draft loaded from History tab
  useEffect(() => {
    if (!externalDraft) return;
    setDraft(externalDraft.text);
    if (externalDraft.replyContext && !isBasicFree) {
      setReplyContext(externalDraft.replyContext);
      setShowReplyContext(true);
    }
    textareaRef.current?.focus();
  }, [externalDraft, isBasicFree]);

  // Global keyboard shortcut: Cmd/Ctrl + Shift + C copies latest result
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === "c"
      ) {
        if (result?.improvedText && !result.needsAIForChinese) {
          e.preventDefault();
          navigator.clipboard?.writeText(result.improvedText).catch(() => {});
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [result]);

  const activeHistoryItem = activeHistoryId
    ? history.find((h) => h.id === activeHistoryId)
    : null;

  async function runCheck(opts?: {
    overrideText?: string;
    overrideTone?: ToneStyle;
    refineInstruction?: string;
    isRefine?: boolean;
  }) {
    const textToUse = (opts?.overrideText ?? draft).trim();
    if (!textToUse) {
      setError(
        isBasicFree
          ? "請先輸入英文草稿以檢查文法與港式語病。"
          : "請先輸入英文、中文或中英夾雜草稿。"
      );
      textareaRef.current?.focus();
      return;
    }

    const toneToUse = opts?.overrideTone ?? activeTone;
    const audienceToUse = "general" as const;

    setError(null);
    setAiFeatureNotice(null);
    setIsRateLimited(false);
    if (opts?.isRefine) {
      setIsRefining(true);
    } else {
      setIsLoading(true);
      setVariants(null); // Clear old variants on new check; never silently auto-fire a 2nd request
    }

    try {
      const checkRes = await executeCheck({
        text: textToUse,
        role: activeRole,
        audience: audienceToUse,
        tone: isBasicFree ? "natural" : toneToUse,
        replyContext:
          !isBasicFree && showReplyContext ? replyContext.trim() : undefined,
        refineInstruction: opts?.refineInstruction,
        explanationLang: settings.explanationLang,
        englishVariant: settings.englishVariant,
        byok: settings.byok.provider !== "server" ? settings.byok : undefined,
      });

      setResult(checkRes);
      setLastCheckedText(textToUse);

      // Do NOT record history or deduct quota if Free Basic Mode rejected Chinese text upfront
      if (checkRes.needsAIForChinese) {
        return;
      }

      if (opts?.isRefine && activeHistoryId) {
        // Refine/tone switch updates the existing record in place — NO duplicate history rows!
        updateHistoryEntry(
          activeHistoryId,
          {
            improvedText: checkRes.improvedText,
            tone: toneToUse,
            changes: checkRes.changes,
            summaryNote: checkRes.summaryNote,
            naturalnessScore: checkRes.naturalnessScore,
            improvedScore: checkRes.improvedScore,
            providerUsed: checkRes.providerUsed,
          },
          {
            engineMode: checkRes.engineMode,
            usage: checkRes.usage,
          }
        );
      } else {
        const saved = recordCheck(
          {
            originalText: textToUse,
            improvedText: checkRes.improvedText,
            replyContext:
              !isBasicFree && showReplyContext
                ? replyContext.trim()
                : undefined,
            role: activeRole,
            audience: audienceToUse,
            tone: isBasicFree ? "natural" : toneToUse,
            isMixedLanguage: checkRes.isMixedLanguage,
            naturalnessScore: checkRes.naturalnessScore,
            improvedScore: checkRes.improvedScore,
            summaryNote: checkRes.summaryNote,
            changes: checkRes.changes,
            providerUsed: checkRes.providerUsed,
            isDemo: checkRes.isDemo,
          },
          {
            engineMode: checkRes.engineMode,
            usage: checkRes.usage,
          }
        );
        setActiveHistoryId(saved.id);
      }
    } catch (err) {
      if (err instanceof ClientCheckError && err.rateLimited) {
        setIsRateLimited(true);
      }
      setError(err instanceof Error ? err.message : "連線失敗，請稍後再試。");
    } finally {
      setIsLoading(false);
      setIsRefining(false);
    }
  }

  async function handleRequestVariants() {
    if (isBasicFree) {
      setAiFeatureNotice(
        "「三語氣對比」需要 AI 引擎才能生成三種唔同語氣版本。免費基本版只負責英文文法改錯；點右側按鈕即可設定免費 Gemini Key 解鎖。"
      );
      return;
    }
    const textToUse = draft.trim();
    if (!textToUse) {
      setError("請先輸入草稿再生成三語氣對比。");
      textareaRef.current?.focus();
      return;
    }
    setError(null);
    setAiFeatureNotice(null);
    setIsLoadingVariants(true);
    try {
      const varRes = await executeVariants({
        text: textToUse,
        role: activeRole,
        audience: "general",
        replyContext: showReplyContext ? replyContext.trim() : undefined,
        explanationLang: settings.explanationLang,
        englishVariant: settings.englishVariant,
        byok: settings.byok.provider !== "server" ? settings.byok : undefined,
      });
      setVariants(varRes.variants);
      recordExtraUsage({
        engineMode: varRes.engineMode,
        usage: varRes.usage,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "生成三語氣對比失敗，請稍後再試。"
      );
    } finally {
      setIsLoadingVariants(false);
    }
  }

  function handleToggleReplyContext() {
    if (isBasicFree) {
      setAiFeatureNotice(
        "「回覆情境」需要 AI 理解對方訊息上下文才能幫你度身草擬回覆；免費基本版只檢查純英文文法。點右側設定加入免費 Gemini Key 即可啟用。"
      );
      return;
    }
    setAiFeatureNotice(null);
    setShowReplyContext((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => {
          replyContextRef.current?.focus();
          replyContextRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
          });
        }, 40);
      }
      return next;
    });
  }

  async function handlePaste() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        setDraft(clip);
        setError(null);
      }
    } catch {
      textareaRef.current?.focus();
    }
  }

  function handleApplyExample(exampleIdx: number) {
    const ex = activeExamples[exampleIdx];
    if (!ex) return;
    setDraft(ex.text);
    setTone(isBasicFree ? "natural" : ex.tone);
    if (!isBasicFree && ex.replyContext) {
      setReplyContext(ex.replyContext);
      setShowReplyContext(true);
    } else {
      setReplyContext("");
      setShowReplyContext(false);
    }
    setError(null);
    setAiFeatureNotice(null);
    void runCheck({
      overrideText: ex.text,
      overrideTone: isBasicFree ? "natural" : ex.tone,
    });
  }

  function handleQuickRefine(tone: ToneStyle, instruction?: string) {
    if (isBasicFree) {
      setAiFeatureNotice(
        "免費基本版只改英文文法、唔會改寫語氣；於設定加入免費 Gemini Key 即可一鍵切換語氣與換種講法。"
      );
      return;
    }
    setTone(tone);
    void runCheck({
      overrideText: lastCheckedText || draft,
      overrideTone: tone,
      refineInstruction: instruction,
      isRefine: true,
    });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      void runCheck();
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Active Role Context & Usage Progress Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-200/80 bg-white/80 px-4 py-2.5 text-xs dark:border-zinc-800/80 dark:bg-[#14171C]/80">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-md bg-teal-50 px-2 py-0.5 font-semibold text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
            當前角色：{roleDef.label}
          </span>
          <span className="text-zinc-500 dark:text-zinc-400">
            {roleDef.tagline}
          </span>
        </div>

        <UsageBar
          dailyUsage={dailyUsage}
          dailyLimit={settings.dailyLimit}
          isBasicFree={isBasicFree}
          onClickSettings={onOpenSettings}
          compact
        />
      </div>

      {/* Main Input Card */}
      <section className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-xs transition focus-within:border-teal-600/60 focus-within:ring-2 focus-within:ring-teal-500/10 dark:border-zinc-800 dark:bg-[#14171C] dark:focus-within:border-teal-500/60">
        {/* Tone Bar (Honest Mode Distinction) */}
        <div className="border-b border-zinc-100 bg-zinc-50/60 px-4 py-2.5 sm:px-5 dark:border-zinc-800/80 dark:bg-zinc-900/40">
          {isBasicFree ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-3 py-1 text-xs font-medium text-white dark:bg-teal-500 dark:text-zinc-950">
                  <Check className="h-3 w-3" />
                  純英文文法與港式改錯
                </span>
                {TONE_OPTIONS.filter((t) => t.id !== "natural").map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      setAiFeatureNotice(
                        `「${t.label}」語氣改寫需要 AI 引擎；免費基本版只檢查純英文文法、唔改語氣。點右側設定填入免費 Gemini Key 即可解鎖。`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-[11.5px] font-medium text-zinc-400 transition hover:bg-zinc-200/70 hover:text-zinc-600 dark:bg-zinc-800/80 dark:text-zinc-500 dark:hover:text-zinc-300"
                  >
                    <Lock className="h-2.5 w-2.5" />
                    {t.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onOpenSettings}
                className="text-[11px] font-medium text-teal-700 hover:underline dark:text-teal-400"
              >
                接 Gemini Key 解鎖中英翻譯與語氣
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-[11px] font-semibold tracking-wide text-zinc-400">
                語氣
              </span>
              <div className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
                {TONE_OPTIONS.map((t) => {
                  const active = activeTone === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      title={t.shortDesc}
                      onClick={() => setTone(t.id)}
                      className={`shrink-0 rounded-full px-3.5 py-1 text-xs font-medium transition ${
                        active
                          ? "bg-teal-700 text-white shadow-xs dark:bg-teal-500 dark:text-zinc-950"
                          : "bg-white text-zinc-600 ring-1 ring-zinc-200/80 hover:bg-zinc-100 hover:text-zinc-900 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700/80 dark:hover:bg-zinc-800"
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Text Input Area */}
        <div className="px-4 pt-4 pb-2 sm:px-5">
          <textarea
            ref={textareaRef}
            rows={4}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              isBasicFree
                ? "請輸入英文草稿即時檢查文法、串字與港式語病（免費基本版不翻譯中文；如需中英夾雜翻譯請於設定加入免費 Gemini Key）"
                : "照你平時諗法打字就得 — 純英文、廣東話、繁體中文或中英夾雜都可以…（按 ⌘ / Ctrl + Enter 即刻改寫）"
            }
            className="w-full resize-none bg-transparent text-[16px] leading-[1.7] text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-50 dark:placeholder:text-zinc-500"
          />

          {/* Role-Specific Quick Examples */}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-zinc-400">
              {roleDef.label}
              {isBasicFree ? "英文改錯範例：" : "實戰範例："}
            </span>
            {activeExamples.map((ex, idx) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => handleApplyExample(idx)}
                className="rounded-lg border border-zinc-200/80 bg-zinc-50 px-2.5 py-1 text-[11.5px] font-medium text-zinc-600 transition hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-teal-800 dark:hover:text-teal-300"
              >
                {ex.label}
              </button>
            ))}
          </div>
        </div>

        {/* Collapsible Reply Context — placed directly above the action bar so tapping is instantly visible! */}
        {!isBasicFree && showReplyContext && (
          <div className="animate-fade-slide-up mx-4 mb-2 rounded-xl border border-teal-200/80 bg-teal-50/45 p-3 sm:mx-5 dark:border-teal-900/60 dark:bg-teal-950/25">
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="reply-context"
                className="flex items-center gap-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300"
              >
                <MessageSquareQuote className="h-3.5 w-3.5" />
                回覆情境：貼上對方傳來的訊息（作為上下文）
              </label>
              <button
                type="button"
                onClick={() => {
                  setShowReplyContext(false);
                  setReplyContext("");
                }}
                aria-label="關閉回覆情境"
                className="rounded-md p-0.5 text-zinc-400 hover:bg-zinc-200/60 hover:text-zinc-700 dark:hover:bg-zinc-800"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <textarea
              ref={replyContextRef}
              id="reply-context"
              rows={2}
              value={replyContext}
              onChange={(e) => setReplyContext(e.target.value)}
              placeholder="貼上對方嘅 Email、Slack 或 WhatsApp 訊息，AI 會按上下文幫你草擬更貼題嘅回覆…"
              className="w-full resize-none rounded-lg border border-teal-200/70 bg-white px-3 py-2 text-[14px] leading-relaxed text-zinc-800 placeholder:text-zinc-400 focus:border-teal-500 focus:outline-none dark:border-teal-900/60 dark:bg-zinc-950/70 dark:text-zinc-100"
            />
          </div>
        )}

        {/* Bottom Action Bar */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 px-4 py-2.5 sm:px-5 dark:border-zinc-800/80">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleReplyContext}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                !isBasicFree && showReplyContext
                  ? "bg-teal-50 text-teal-800 ring-1 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800"
                  : isBasicFree
                    ? "text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:text-zinc-500 dark:hover:bg-zinc-800"
                    : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              {isBasicFree ? (
                <Lock className="h-3 w-3" />
              ) : (
                <MessageSquareQuote className="h-3.5 w-3.5" />
              )}
              <span>
                回覆情境
                {!isBasicFree && showReplyContext ? " ✓" : isBasicFree ? " (AI)" : ""}
              </span>
            </button>

            <button
              type="button"
              disabled={isLoadingVariants}
              onClick={() => void handleRequestVariants()}
              title={
                isBasicFree
                  ? "需加入 AI Key 才可使用三語氣對比"
                  : "額外消耗 1 次額度，一次比較自然／精簡／委婉三種版本"
              }
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                variants
                  ? "bg-teal-50 text-teal-800 ring-1 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800"
                  : isBasicFree
                    ? "text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:text-zinc-500 dark:hover:bg-zinc-800"
                    : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              {isBasicFree ? (
                <Lock className="h-3 w-3" />
              ) : (
                <Layers className="h-3.5 w-3.5" />
              )}
              <span>
                {isBasicFree ? "三語氣對比 (AI)" : "三語氣對比 · 1次"}
              </span>
            </button>

            <button
              type="button"
              onClick={handlePaste}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">貼上</span>
            </button>

            {draft && (
              <button
                type="button"
                onClick={() => {
                  setDraft("");
                  setError(null);
                  setAiFeatureNotice(null);
                  textareaRef.current?.focus();
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-zinc-400 transition hover:bg-zinc-100 hover:text-rose-600 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
                title="清空輸入"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] text-zinc-400 tabular-nums">
              {draft.length} 字
            </span>

            <button
              type="button"
              disabled={isLoading || !draft.trim()}
              onClick={() => void runCheck()}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-[13px] font-semibold text-white shadow-xs transition hover:bg-teal-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-teal-500 dark:text-zinc-950 dark:hover:bg-teal-400"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>檢查中…</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>{isBasicFree ? "檢查英文文法" : "Check & Polish"}</span>
                  <kbd className="hidden items-center gap-0.5 rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-medium sm:inline-flex dark:bg-black/15">
                    ⌘<CornerDownLeft className="h-2.5 w-2.5" />
                  </kbd>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Friendly Inline Notice for AI-only Features */}
      {aiFeatureNotice && (
        <div className="animate-fade-slide-up flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/90 bg-amber-50/90 px-4 py-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200">
          <div className="flex items-start gap-2">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{aiFeatureNotice}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAiFeatureNotice(null);
                onOpenSettings();
              }}
              className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 dark:bg-amber-500 dark:text-zinc-950"
            >
              去設定 Gemini Key
            </button>
            <button
              type="button"
              onClick={() => setAiFeatureNotice(null)}
              aria-label="關閉提示"
              className="rounded-md p-1 text-amber-700/70 hover:bg-amber-100 dark:text-amber-300/70"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>{error}</div>
          </div>
          {isRateLimited && settings.byok.provider !== "server" && (
            <button
              type="button"
              onClick={() => {
                updateBYOK({ provider: "server" });
                setError(null);
                setIsRateLimited(false);
              }}
              className="shrink-0 rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 dark:bg-rose-500 dark:text-zinc-950"
            >
              切換至免費基本版
            </button>
          )}
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && !result && (
        <div className="space-y-3 rounded-2xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-[#14171C]">
          <div className="h-5 w-36 animate-pulse rounded-full bg-zinc-100 dark:bg-zinc-800" />
          <div className="space-y-2 pt-2">
            <div className="h-4 w-full animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
          </div>
        </div>
      )}

      {/* Honest CJK Guard Card in Free Basic Mode (NO half-baked mixed output!) */}
      {result?.needsAIForChinese ? (
        <section className="animate-fade-slide-up rounded-2xl border border-amber-200/90 bg-white p-5 shadow-xs dark:border-amber-900/60 dark:bg-[#14171C]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                <KeyRound className="h-3 w-3" />
                偵測到中文／中英夾雜內容（本次唔會扣額度）
              </div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                免費基本版只支援純英文文法改錯，唔會勉強輸出半成品翻譯
              </h3>
              <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {result.summaryNote}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800 dark:bg-teal-500 dark:text-zinc-950"
            >
              <KeyRound className="h-3.5 w-3.5" />
              設定免費 Gemini Key
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Natural English Result Card */}
          {result && (
            <ResultCard
              originalText={lastCheckedText}
              result={result}
              starred={Boolean(activeHistoryItem?.starred)}
              isRefining={isRefining}
              isBasicFree={isBasicFree}
              activeTone={activeTone}
              onToggleStar={() => {
                if (activeHistoryId) toggleStar(activeHistoryId);
              }}
              onQuickRefine={handleQuickRefine}
              onOpenSettings={onOpenSettings}
              onUseAsDraft={(text) => {
                setDraft(text);
                textareaRef.current?.focus();
              }}
            />
          )}

          {/* On-Demand 3-Tone Comparison Panel */}
          {(variants || isLoadingVariants) && (
            <VariantsPanel
              variants={variants}
              isLoading={isLoadingVariants}
              onSelectVariant={(text) => {
                if (result) {
                  setResult({ ...result, improvedText: text });
                  if (activeHistoryId) {
                    updateHistoryEntry(activeHistoryId, { improvedText: text });
                  }
                } else {
                  setDraft(text);
                }
              }}
            />
          )}

          {/* Why It Changed Breakdown */}
          {result && (
            <ExplanationList
              changes={result.changes}
              mistakes={mistakes}
              onOpenLessons={onOpenLessons}
            />
          )}
        </>
      )}
    </div>
  );
}
