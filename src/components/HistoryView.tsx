"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  History,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { HistoryEntry, UserRole } from "@/types/checky";
import {
  getAudienceLabel,
  getToneLabel,
  ROLE_DEFINITIONS,
} from "@/lib/roles";
import { useCheckyStore } from "@/lib/storage";

interface HistoryViewProps {
  onLoadDraft: (entry: HistoryEntry) => void;
}

export function HistoryView({ onLoadDraft }: HistoryViewProps) {
  const history = useCheckyStore((s) => s.history);
  const toggleStar = useCheckyStore((s) => s.toggleStar);
  const deleteHistoryItem = useCheckyStore((s) => s.deleteHistoryItem);
  const clearHistory = useCheckyStore((s) => s.clearHistory);

  const [query, setQuery] = useState("");
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter((item) => {
      if (onlyStarred && !item.starred) return false;
      if (roleFilter !== "all" && item.role !== roleFilter) return false;
      if (!q) return true;
      return (
        item.originalText.toLowerCase().includes(q) ||
        item.improvedText.toLowerCase().includes(q) ||
        item.summaryNote.toLowerCase().includes(q)
      );
    });
  }, [history, query, onlyStarred, roleFilter]);

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  }

  function formatTime(ts: number): string {
    const date = new Date(ts);
    return date.toLocaleString("zh-HK", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Search & Filter Controls */}
      <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-[#14171C]">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋過往原文或改寫後英文…"
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setOnlyStarred((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              onlyStarred
                ? "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${onlyStarred ? "fill-current" : ""}`} />
            已收藏
          </button>

          <select
            aria-label="按角色篩選"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as "all" | UserRole)}
            className="rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-xs font-medium text-zinc-700 focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
          >
            <option value="all">全部角色</option>
            <option value="student">學生</option>
            <option value="worker">打工仔</option>
            <option value="manager">管理層</option>
          </select>

          {history.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm("確定要清空全部歷史紀錄嗎？")) {
                  clearHistory();
                }
              }}
              className="rounded-xl border border-zinc-200 px-2.5 py-2 text-xs font-medium text-zinc-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-700 dark:hover:border-rose-900 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
            >
              清空
            </button>
          )}
        </div>
      </div>

      {/* History List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-12 text-center dark:border-zinc-800 dark:bg-[#14171C]">
          <History className="mx-auto h-7 w-7 text-zinc-300 dark:text-zinc-600" />
          <p className="mt-2.5 text-sm font-medium text-zinc-600 dark:text-zinc-300">
            {history.length === 0 ? "暫時未有潤飾紀錄" : "搵唔到符合條件嘅紀錄"}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            所有檢查紀錄只會安全儲存於你本地瀏覽器，方便隨時回看同複製。
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-zinc-200/85 bg-white p-4 shadow-xs transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#14171C] dark:hover:border-zinc-700"
            >
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="rounded-md bg-teal-50 px-2 py-0.5 font-semibold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                    {ROLE_DEFINITIONS[item.role].label}
                  </span>
                  <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                    {getAudienceLabel(item.audience)}
                  </span>
                  <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                    {getToneLabel(item.tone)}
                  </span>
                  <span className="text-zinc-400">{formatTime(item.createdAt)}</span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleStar(item.id)}
                    aria-label="收藏"
                    className={`rounded-lg p-1.5 transition ${
                      item.starred
                        ? "text-amber-500"
                        : "text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
                    }`}
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${item.starred ? "fill-current" : ""}`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.improvedText)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-600">已複製</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>複製</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onLoadDraft(item)}
                    className="inline-flex items-center gap-0.5 rounded-lg px-2 py-1 text-xs font-medium text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/50"
                  >
                    <span>載回再改</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteHistoryItem(item.id)}
                    aria-label="刪除"
                    className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-[15px] leading-relaxed font-medium text-zinc-900 dark:text-zinc-100">
                {item.improvedText}
              </p>

              <p className="mt-2 rounded-lg bg-zinc-50 px-3 py-2 text-xs leading-relaxed text-zinc-500 dark:bg-zinc-900/70 dark:text-zinc-400">
                <span className="mr-1.5 font-medium text-zinc-400">原文：</span>
                {item.originalText}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
