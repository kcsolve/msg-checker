"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  Copy,
  GitCompareArrows,
  KeyRound,
  Loader2,
  RefreshCw,
  Sparkles,
  Star,
} from "lucide-react";
import { CheckResponse, ToneStyle } from "@/types/checky";
import {
  computeWordDiff,
  containsCJK,
  highlightImprovedPhrases,
} from "@/lib/diff";

interface ResultCardProps {
  originalText: string;
  result: CheckResponse;
  starred: boolean;
  isRefining: boolean;
  isBasicFree: boolean;
  activeTone: ToneStyle;
  onToggleStar: () => void;
  onQuickRefine: (tone: ToneStyle, instruction?: string) => void;
  onOpenSettings: () => void;
  onUseAsDraft: (text: string) => void;
}

const QUICK_REFINE_ACTIONS: Array<{
  label: string;
  tone: ToneStyle;
  instruction?: string;
}> = [
  { label: "更簡短", tone: "shorter" },
  { label: "正式委婉", tone: "formal" },
  { label: "輕鬆親切", tone: "casual" },
  {
    label: "換種講法",
    tone: "natural",
    instruction:
      "Give a fresh, alternative natural phrasing with different sentence structure while keeping the exact same meaning.",
  },
];

export function ResultCard({
  originalText,
  result,
  starred,
  isRefining,
  isBasicFree,
  activeTone,
  onToggleStar,
  onQuickRefine,
  onOpenSettings,
  onUseAsDraft,
}: ResultCardProps) {
  const [showDiff, setShowDiff] = useState(true);
  const [copied, setCopied] = useState(false);

  const isUnchanged = useMemo(
    () => originalText.trim() === result.improvedText.trim(),
    [originalText, result.improvedText]
  );

  const isMixed = useMemo(
    () => result.isMixedLanguage || containsCJK(originalText),
    [result.isMixedLanguage, originalText]
  );

  const wordDiffSegments = useMemo(() => {
    if (isMixed) return [];
    return computeWordDiff(originalText, result.improvedText);
  }, [isMixed, originalText, result.improvedText]);

  const highlightedMixedSegments = useMemo(() => {
    if (!isMixed) return [];
    const improvedPhrases = result.changes
      .map((c) => c.improved)
      .filter(Boolean);
    return highlightImprovedPhrases(result.improvedText, improvedPhrases);
  }, [isMixed, result.improvedText, result.changes]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(result.improvedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback
    }
  }

  return (
    <section className="animate-fade-slide-up overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-xs dark:border-zinc-800 dark:bg-[#14171C]">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-4 py-3 sm:px-5 dark:border-zinc-800/80">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
            <Sparkles className="h-3 w-3" />
            {isUnchanged
              ? "原文無需修改"
              : isBasicFree
                ? "文法修正結果"
                : "地道自然英文"}
          </span>

          {/* Naturalness Meter — never show a fake score jump when text is unchanged */}
          <span
            title={
              isUnchanged
                ? "原文文法自然，未作任何改動"
                : "原文自然度 → 改寫後自然度"
            }
            className="inline-flex items-center gap-1 rounded-full border border-zinc-200/80 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 tabular-nums dark:border-zinc-700/80 dark:bg-zinc-900 dark:text-zinc-300"
          >
            {isUnchanged || result.improvedScore <= result.naturalnessScore ? (
              <>
                <span>自然度</span>
                <span className="font-semibold text-teal-700 dark:text-teal-400">
                  {result.naturalnessScore}
                </span>
                <span className="text-zinc-400">· 無變動</span>
              </>
            ) : (
              <>
                <span>自然度</span>
                <span className="text-zinc-400">{result.naturalnessScore}</span>
                <span>→</span>
                <span className="font-semibold text-teal-700 dark:text-teal-400">
                  {result.improvedScore}
                </span>
              </>
            )}
          </span>

          {(result.engineMode === "basic-free" || result.isDemo) && (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              免費基本版
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {/* Diff View Toggle — only show when there are actual changes */}
          {!isUnchanged && (
            <button
              type="button"
              onClick={() => setShowDiff((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                showDiff
                  ? "border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
                  : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400"
              }`}
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
              <span>{showDiff ? "對照中" : "差異對照"}</span>
            </button>
          )}

          {/* Star / Save */}
          <button
            type="button"
            onClick={onToggleStar}
            aria-label={starred ? "取消收藏" : "收藏這句"}
            title={starred ? "取消收藏" : "收藏佳句"}
            className={`flex h-7.5 w-7.5 items-center justify-center rounded-lg border transition ${
              starred
                ? "border-amber-300 bg-amber-50 text-amber-500 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
                : "border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400"
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${starred ? "fill-current" : ""}`} />
          </button>

          {/* Copy Button */}
          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
              copied
                ? "bg-emerald-600 text-white"
                : "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>已複製</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>複製</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Output Text Body */}
      <div className="relative px-4 py-5 sm:px-5">
        {isRefining && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/75 backdrop-blur-[1px] dark:bg-[#14171C]/75">
            <div className="flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 shadow-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600" />
              正在微調語氣與用字…
            </div>
          </div>
        )}

        <div className="text-[17px] leading-[1.7] font-normal tracking-[-0.005em] text-zinc-900 whitespace-pre-wrap dark:text-zinc-50">
          {!showDiff ? (
            result.improvedText
          ) : !isMixed ? (
            <span>
              {wordDiffSegments.map((seg, idx) => {
                if (seg.type === "removed") {
                  return (
                    <del
                      key={idx}
                      className="mx-0.5 rounded bg-rose-50 px-1 py-0.5 text-rose-600 line-through decoration-rose-400/80 dark:bg-rose-950/60 dark:text-rose-300"
                    >
                      {seg.value}
                    </del>
                  );
                }
                if (seg.type === "added") {
                  return (
                    <ins
                      key={idx}
                      className="mx-0.5 rounded bg-emerald-50 px-1 py-0.5 font-medium text-emerald-800 no-underline dark:bg-emerald-950/60 dark:text-emerald-300"
                    >
                      {seg.value}
                    </ins>
                  );
                }
                return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
              })}
            </span>
          ) : (
            <span>
              {highlightedMixedSegments.map((seg, idx) =>
                seg.highlighted ? (
                  <mark
                    key={idx}
                    className="rounded bg-emerald-50 px-1 py-0.5 font-medium text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
                  >
                    {seg.text}
                  </mark>
                ) : (
                  <React.Fragment key={idx}>{seg.text}</React.Fragment>
                )
              )}
            </span>
          )}
        </div>

        {/* Summary Note */}
        {result.summaryNote && (
          <p className="mt-3.5 rounded-xl bg-zinc-50 px-3.5 py-2.5 text-[13px] leading-relaxed text-zinc-600 dark:bg-zinc-900/80 dark:text-zinc-300">
            <span className="mr-1.5 font-semibold text-teal-700 dark:text-teal-400">
              重點：
            </span>
            {result.summaryNote}
          </p>
        )}
      </div>

      {/* Footer: Honest Basic Notice OR AI One-Tap Refine Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 bg-zinc-50/70 px-4 py-2.5 sm:px-5 dark:border-zinc-800/80 dark:bg-zinc-900/40">
        {isBasicFree ? (
          <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-zinc-500 dark:text-zinc-400">
            <span>免費版只修正文法、唔改語氣；</span>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              <KeyRound className="h-3 w-3" />
              加入免費 Gemini Key 解鎖語氣改寫
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              title="每次微調會消耗 1 次額度，並直接更新同一筆紀錄"
              className="mr-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400"
            >
              微調（每次耗 1 次）
            </span>
            {QUICK_REFINE_ACTIONS.map((action) => {
              const isCurrent =
                !action.instruction && activeTone === action.tone;
              return (
                <button
                  key={action.label}
                  type="button"
                  disabled={isRefining}
                  onClick={() =>
                    onQuickRefine(action.tone, action.instruction)
                  }
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition disabled:opacity-50 ${
                    isCurrent
                      ? "border-teal-600 bg-teal-600 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-zinc-950"
                      : "border-zinc-200 bg-white text-zinc-700 hover:border-teal-300 hover:text-teal-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-teal-700 dark:hover:text-teal-300"
                  }`}
                >
                  {action.instruction && <RefreshCw className="h-3 w-3" />}
                  {action.label}
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={() => onUseAsDraft(result.improvedText)}
          className="text-[11px] font-medium text-zinc-500 underline decoration-zinc-300 underline-offset-2 transition hover:text-teal-700 dark:text-zinc-400 dark:hover:text-teal-400"
        >
          帶入輸入框繼續改
        </button>
      </div>
    </section>
  );
}
