"use client";

import React, { useMemo } from "react";
import { Activity, AlertTriangle } from "lucide-react";
import { DailyUsage } from "@/types/checky";

interface UsageBarProps {
  dailyUsage: DailyUsage;
  dailyLimit: number;
  isBasicFree: boolean;
  onClickSettings: () => void;
  compact?: boolean;
}

function formatTokens(tokens: number): string {
  if (tokens >= 1000000) return `${(tokens / 1000000).toFixed(1)}M`;
  if (tokens >= 1000) return `${(tokens / 1000).toFixed(1)}k`;
  return String(tokens);
}

function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function UsageBar({
  dailyUsage,
  dailyLimit,
  isBasicFree,
  onClickSettings,
  compact = false,
}: UsageBarProps) {
  const todayStats = useMemo(() => {
    const isToday = Boolean(dailyUsage?.date) && dailyUsage.date === getTodayKey();
    return {
      requests: isToday ? dailyUsage.requests || 0 : 0,
      aiRequests: isToday ? dailyUsage.aiRequests || 0 : 0,
      basicRequests: isToday ? dailyUsage.basicRequests || 0 : 0,
      totalTokens: isToday ? dailyUsage.totalTokens || 0 : 0,
    };
  }, [dailyUsage]);

  const hasLimit = dailyLimit > 0;
  const pct = hasLimit
    ? Math.min(100, Math.round((todayStats.requests / dailyLimit) * 100))
    : 0;

  const isWarning = hasLimit && pct >= 70 && pct < 90;
  const isCritical = hasLimit && pct >= 90;

  const barColor = isCritical
    ? "bg-rose-500 dark:bg-rose-400"
    : isWarning
      ? "bg-amber-500 dark:bg-amber-400"
      : "bg-teal-600 dark:bg-teal-400";

  const textTone = isCritical
    ? "text-rose-700 dark:text-rose-300"
    : isWarning
      ? "text-amber-700 dark:text-amber-300"
      : "text-zinc-600 dark:text-zinc-300";

  if (compact) {
    return (
      <button
        type="button"
        onClick={onClickSettings}
        title="點擊調整每日用量提醒上限或切換 AI 引擎"
        className="group flex items-center gap-2.5 rounded-xl border border-zinc-200/80 bg-zinc-50/90 px-2.5 py-1 text-left transition hover:border-teal-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-teal-800"
      >
        <div className="flex items-center gap-1.5 text-[11px] font-medium">
          {isCritical ? (
            <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
          ) : (
            <Activity className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
          )}
          <span className={`tabular-nums ${textTone}`}>
            今日 {todayStats.requests}
            {hasLimit ? ` / ${dailyLimit}` : " 次"}
          </span>
          {todayStats.totalTokens > 0 && (
            <span className="hidden text-zinc-400 sm:inline tabular-nums">
              · {formatTokens(todayStats.totalTokens)} tok
            </span>
          )}
        </div>

        {hasLimit && (
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-zinc-200/90 sm:w-20 dark:bg-zinc-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${barColor}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        )}

        <span
          className={`hidden rounded-full px-1.5 py-0.5 text-[10px] font-medium md:inline-block ${
            isBasicFree
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"
          }`}
        >
          {isBasicFree ? "免費基本版" : "AI 模式"}
        </span>
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className={`font-semibold tabular-nums ${textTone}`}>
          今日已用：{todayStats.requests}
          {hasLimit ? ` / ${dailyLimit} 次（${pct}%）` : " 次（不設提醒上限）"}
        </span>
        {todayStats.totalTokens > 0 && (
          <span className="text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
            累計 {formatTokens(todayStats.totalTokens)} tokens
          </span>
        )}
      </div>

      {hasLimit && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200/90 dark:bg-zinc-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
        <span>
          AI 呼叫 {todayStats.aiRequests} 次 · 免費基本版 {todayStats.basicRequests} 次
        </span>
        {isCritical && (
          <span className="font-medium text-rose-600 dark:text-rose-400">
            已達今日提醒上限
          </span>
        )}
        {isWarning && (
          <span className="font-medium text-amber-600 dark:text-amber-400">
            接近今日提醒上限
          </span>
        )}
      </div>
    </div>
  );
}
