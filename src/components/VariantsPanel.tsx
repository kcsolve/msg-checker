"use client";

import React, { useState } from "react";
import { Check, Copy, Layers, Loader2 } from "lucide-react";
import { VariantItem } from "@/types/checky";

interface VariantsPanelProps {
  variants: VariantItem[] | null;
  isLoading: boolean;
  onSelectVariant: (text: string) => void;
}

const STYLE_ACCENTS: Record<VariantItem["style"], string> = {
  natural:
    "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800",
  concise:
    "bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800",
  polite:
    "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
};

export function VariantsPanel({
  variants,
  isLoading,
  onSelectVariant,
}: VariantsPanelProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  async function copyText(text: string, idx: number) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1600);
    } catch {
      // ignore
    }
  }

  return (
    <section className="animate-fade-slide-up rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xs sm:p-5 dark:border-zinc-800 dark:bg-[#14171C]">
      <div className="mb-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-teal-700 dark:text-teal-400" />
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            三種語氣並排對比
          </h2>
        </div>
        {isLoading && (
          <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600" />
            生成中…
          </span>
        )}
      </div>

      {isLoading && !variants ? (
        <div className="grid gap-3 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-xl border border-zinc-100 bg-zinc-50 p-3.5 dark:border-zinc-800 dark:bg-zinc-900"
            />
          ))}
        </div>
      ) : variants && variants.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-3">
          {variants.map((item, idx) => (
            <div
              key={item.style}
              className="flex flex-col justify-between rounded-xl border border-zinc-200/80 bg-zinc-50/60 p-3.5 transition hover:border-teal-300 dark:border-zinc-800 dark:bg-zinc-900/50 dark:hover:border-teal-800"
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                      STYLE_ACCENTS[item.style]
                    }`}
                  >
                    {item.label}
                  </span>

                  <button
                    type="button"
                    onClick={() => copyText(item.text, idx)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  >
                    {copiedIdx === idx ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" />
                        <span className="text-emerald-600">已複製</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>複製</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="text-[14px] leading-relaxed text-zinc-900 dark:text-zinc-100">
                  {item.text}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-200/60 pt-2.5 dark:border-zinc-800">
                <p className="text-[11.5px] leading-snug text-zinc-500 dark:text-zinc-400">
                  {item.note}
                </p>
                <button
                  type="button"
                  onClick={() => onSelectVariant(item.text)}
                  className="shrink-0 text-[11px] font-semibold text-teal-700 hover:underline dark:text-teal-400"
                >
                  採用
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
