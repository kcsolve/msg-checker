"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ClipboardPaste,
  CornerDownLeft,
  Layers,
  Loader2,
  MessageSquareQuote,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  CheckResponse,
  ToneStyle,
  VariantItem,
} from "@/types/checky";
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
  const activeAudience = useCheckyStore((s) => s.activeAudience);
  const activeTone = useCheckyStore((s) => s.activeTone);
  const settings = useCheckyStore((s) => s.settings);
  const mistakes = useCheckyStore((s) => s.mistakes);
  const history = useCheckyStore((s) => s.history);
  const dailyUsage = useCheckyStore((s) => s.dailyUsage);

  const setAudience = useCheckyStore((s) => s.setAudience);
  const setTone = useCheckyStore((s) => s.setTone);
  const recordCheck = useCheckyStore((s) => s.recordCheck);
  const recordExtraUsage = useCheckyStore((s) => s.recordExtraUsage);
  const updateBYOK = useCheckyStore((s) => s.updateBYOK);
  const toggleStar = useCheckyStore((s) => s.toggleStar);

  const roleDef = ROLE_DEFINITIONS[activeRole];

  const [draft, setDraft] = useState("");
  const [replyContext, setReplyContext] = useState("");
  const [showReplyContext, setShowReplyContext] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRateLimited, setIsRateLimited] = useState(false);

  const [result, setResult] = useState<CheckResponse | null>(null);
  const [lastCheckedText, setLastCheckedText] = useState("");
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);

  const [showVariants, setShowVariants] = useState(false);
  const [variants, setVariants] = useState<VariantItem[] | null>(null);
  const [isLoadingVariants, setIsLoadingVariants] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync external draft loaded from History tab
  useEffect(() => {
    if (!externalDraft) return;
    setDraft(externalDraft.text);
    if (externalDraft.replyContext) {
      setReplyContext(externalDraft.replyContext);
      setShowReplyContext(true);
    }
    textareaRef.current?.focus();
  }, [externalDraft]);

  // Global keyboard shortcut: Cmd/Ctrl + Shift + C copies latest result
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "c") {
        if (result?.improvedText) {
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
    overrideAudience?: typeof activeAudience;
    refineInstruction?: string;
    isRefine?: boolean;
  }) {
    const textToUse = (opts?.overrideText ?? draft).trim();
    if (!textToUse) {
      setError("請先輸入英文、中文或中英夾雜草稿。");
      textareaRef.current?.focus();
      return;
    }

    const toneToUse = opts?.overrideTone ?? activeTone;
    const audienceToUse = opts?.overrideAudience ?? activeAudience;

    setError(null);
    setIsRateLimited(false);
    if (opts?.isRefine) {
      setIsRefining(true);
    } else {
      setIsLoading(true);
    }

    try {
      const checkRes = await executeCheck({
        text: textToUse,
        role: activeRole,
        audience: audienceToUse,
        tone: toneToUse,
        replyContext: showReplyContext ? replyContext.trim() : undefined,
        refineInstruction: opts?.refineInstruction,
        explanationLang: settings.explanationLang,
        englishVariant: settings.englishVariant,
        byok: settings.byok.provider !== "server" ? settings.byok : undefined,
      });

      setResult(checkRes);
      setLastCheckedText(textToUse);

      const saved = recordCheck(
        {
          originalText: textToUse,
          improvedText: checkRes.improvedText,
          replyContext: showReplyContext ? replyContext.trim() : undefined,
          role: activeRole,
          audience: audienceToUse,
          tone: toneToUse,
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

      // If 3-tone compare panel is already open, refresh variants too
      if (showVariants && !opts?.isRefine) {
        void fetchVariants(textToUse, audienceToUse);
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

  async function fetchVariants(
    textInput?: string,
    audienceInput?: typeof activeAudience
  ) {
    const textToUse = (textInput ?? draft).trim();
    if (!textToUse) return;
    setIsLoadingVariants(true);
    try {
      const varRes = await executeVariants({
        text: textToUse,
        role: activeRole,
        audience: audienceInput ?? activeAudience,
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
    } catch {
      // Non-blocking
    } finally {
      setIsLoadingVariants(false);
    }
  }

  function handleToggleVariants() {
    const next = !showVariants;
    setShowVariants(next);
    if (next && draft.trim()) {
      void fetchVariants();
    }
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
    const ex = roleDef.examples[exampleIdx];
    if (!ex) return;
    setDraft(ex.text);
    setAudience(ex.audience);
    setTone(ex.tone);
    if (ex.replyContext) {
      setReplyContext(ex.replyContext);
      setShowReplyContext(true);
    } else {
      setReplyContext("");
      setShowReplyContext(false);
    }
    setError(null);
    void runCheck({
      overrideText: ex.text,
      overrideAudience: ex.audience,
      overrideTone: ex.tone,
    });
  }

  function handleQuickRefine(tone: ToneStyle, instruction?: string) {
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
      {/* Subtle Active Role Context & Usage Progress Strip */}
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
          isBasicFree={isDemoMode}
          onClickSettings={onOpenSettings}
          compact
        />
      </div>

      {/* Main Checky-Style Input Card */}
      <section className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-xs transition focus-within:border-teal-600/60 focus-within:ring-2 focus-within:ring-teal-500/10 dark:border-zinc-800 dark:bg-[#14171C] dark:focus-within:border-teal-500/60">
        {/* Audience & Tone Pill Controls */}
        <div className="space-y-2 border-b border-zinc-100 bg-zinc-50/60 px-4 py-3 sm:px-5 dark:border-zinc-800/80 dark:bg-zinc-900/40">
          {/* Audience Row */}
          <div className="flex items-center gap-2">
            <span className="w-9 shrink-0 text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
              對象
            </span>
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-0.5">
              {roleDef.audiences.map((aud) => {
                const active = activeAudience === aud.id;
                return (
                  <button
                    key={aud.id}
                    type="button"
                    title={aud.hint}
                    onClick={() => setAudience(aud.id)}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-zinc-900 text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-900"
                        : "bg-white text-zinc-600 ring-1 ring-zinc-200/80 hover:bg-zinc-100 hover:text-zinc-900 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700/80 dark:hover:bg-zinc-800"
                    }`}
                  >
                    {aud.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tone Row */}
          <div className="flex items-center gap-2">
            <span className="w-9 shrink-0 text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
              語氣
            </span>
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-0.5">
              {TONE_OPTIONS.map((t) => {
                const active = activeTone === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    title={t.shortDesc}
                    onClick={() => setTone(t.id)}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition ${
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
        </div>

        {/* Optional Collapsible Reply Context */}
        {showReplyContext && (
          <div className="border-b border-zinc-100 bg-teal-50/35 px-4 py-3 sm:px-5 dark:border-zinc-800/80 dark:bg-teal-950/20">
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="reply-context"
                className="flex items-center gap-1.5 text-xs font-medium text-teal-800 dark:text-teal-300"
              >
                <MessageSquareQuote className="h-3.5 w-3.5" />
                對方傳來的訊息（作為回覆上下文，唔會被改寫）
              </label>
              <button
                type="button"
                onClick={() => {
                  setShowReplyContext(false);
                  setReplyContext("");
                }}
                className="rounded-md p-0.5 text-zinc-400 hover:bg-zinc-200/60 hover:text-zinc-700 dark:hover:bg-zinc-800"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <textarea
              id="reply-context"
              rows={2}
              value={replyContext}
              onChange={(e) => setReplyContext(e.target.value)}
              placeholder="貼上對方嘅 Email、Slack 或 WhatsApp 訊息，幫你回覆得更貼題…"
              className="w-full resize-none rounded-xl border border-teal-200/70 bg-white px-3 py-2 text-[13.5px] leading-relaxed text-zinc-800 placeholder:text-zinc-400 focus:border-teal-500 focus:outline-none dark:border-teal-900/60 dark:bg-zinc-950/70 dark:text-zinc-100"
            />
          </div>
        )}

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
            placeholder="照你平時諗法打字就得 — 純英文、廣東話、繁體中文或中英夾雜都可以…（按 ⌘ / Ctrl + Enter 即刻改寫）"
            className="w-full resize-none bg-transparent text-[16px] leading-[1.7] text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-50 dark:placeholder:text-zinc-500"
          />

          {/* Role-Specific Quick Examples (Shown when input is empty or compact strip) */}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-zinc-400">
              {roleDef.label}實戰範例：
            </span>
            {roleDef.examples.map((ex, idx) => (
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

        {/* Bottom Action Bar */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 px-4 py-2.5 sm:px-5 dark:border-zinc-800/80">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowReplyContext((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                showReplyContext
                  ? "bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
                  : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              <MessageSquareQuote className="h-3.5 w-3.5" />
              <span>回覆情境</span>
            </button>

            <button
              type="button"
              onClick={handleToggleVariants}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                showVariants
                  ? "bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
                  : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>三語氣對比</span>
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
                  <span>檢查潤飾中…</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Check &amp; Polish</span>
                  <kbd className="hidden items-center gap-0.5 rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-medium sm:inline-flex dark:bg-black/15">
                    ⌘<CornerDownLeft className="h-2.5 w-2.5" />
                  </kbd>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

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

      {/* Natural English Result Card */}
      {result && (
        <ResultCard
          originalText={lastCheckedText}
          result={result}
          starred={Boolean(activeHistoryItem?.starred)}
          isRefining={isRefining}
          activeTone={activeTone}
          onToggleStar={() => {
            if (activeHistoryId) toggleStar(activeHistoryId);
          }}
          onQuickRefine={handleQuickRefine}
          onUseAsDraft={(text) => {
            setDraft(text);
            textareaRef.current?.focus();
          }}
        />
      )}

      {/* Optional 3-Tone Comparison Panel */}
      {showVariants && (variants || isLoadingVariants) && (
        <VariantsPanel
          variants={variants}
          isLoading={isLoadingVariants}
          onSelectVariant={(text) => {
            if (result) {
              setResult({ ...result, improvedText: text });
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
    </div>
  );
}
