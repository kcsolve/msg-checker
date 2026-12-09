"use client";

import React from "react";
import { ArrowRight, BookMarked, Flame } from "lucide-react";
import { ChangeItem, MistakePattern } from "@/types/checky";
import { CATEGORY_META } from "@/lib/roles";

interface ExplanationListProps {
  changes: ChangeItem[];
  mistakes: Record<string, MistakePattern>;
  onOpenLessons: () => void;
}

export function ExplanationList({
  changes,
  mistakes,
  onOpenLessons,
}: ExplanationListProps) {
  if (!changes || changes.length === 0) return null;

  return (
    <section className="animate-fade-slide-up rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xs sm:p-5 dark:border-zinc-800 dark:bg-[#14171C]">
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            點解咁改？（Why it changed）
          </h2>
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 tabular-nums dark:bg-zinc-800 dark:text-zinc-300">
            {changes.length} 項重點
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenLessons}
          className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 transition hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
        >
          <BookMarked className="h-3.5 w-3.5" />
          <span>去微學習錯題本</span>
        </button>
      </div>

      <div className="space-y-2.5">
        {changes.map((item, idx) => {
          const cat = CATEGORY_META[item.category] ?? CATEGORY_META["word-choice"];
          const patternCount = item.patternKey
            ? mistakes[item.patternKey.toLowerCase()]?.count ?? 0
            : 0;

          return (
            <div
              key={`${item.original}-${idx}`}
              className="rounded-xl border border-zinc-100 bg-zinc-50/75 p-3.5 transition hover:border-zinc-200 dark:border-zinc-800/80 dark:bg-zinc-900/50 dark:hover:border-zinc-700"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[13.5px] leading-snug">
                  {item.original && (
                    <span className="rounded-md bg-rose-50 px-2 py-0.5 font-medium text-rose-700 line-through decoration-rose-400/70 dark:bg-rose-950/60 dark:text-rose-300">
                      {item.original}
                    </span>
                  )}
                  {item.original && item.improved && (
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  )}
                  {item.improved && (
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {item.improved}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${cat.colorClass}`}
                  >
                    {cat.label}
                  </span>

                  {patternCount > 0 && (
                    <span
                      title="此語病已收入你的個人微學習錯題本"
                      className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800 tabular-nums dark:bg-amber-950/70 dark:text-amber-300"
                    >
                      <Flame className="h-3 w-3" />
                      {patternCount >= 2 ? `常犯 ×${patternCount}` : "已收錄"}
                    </span>
                  )}
                </div>
              </div>

              <p className="mt-2 text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                {item.reason}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
