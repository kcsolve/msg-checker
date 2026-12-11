"use client";

import React, { useRef, useState } from "react";
import {
  Activity,
  Check,
  Download,
  KeyRound,
  RotateCcw,
  Server,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  AIProviderType,
  EnglishVariant,
  ExplanationLang,
} from "@/types/checky";
import { useCheckyStore } from "@/lib/storage";
import { UsageBar } from "./UsageBar";

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  serverStatus: {
    hasServerProvider: boolean;
    serverProviderName: string | null;
    serverModel: string | null;
  };
}

const PROVIDER_DEFAULTS: Record<
  Exclude<AIProviderType, "server">,
  { label: string; defaultModel: string; placeholderKey: string }
> = {
  gemini: {
    label: "Google Gemini",
    defaultModel: "gemini-2.5-flash",
    placeholderKey: "AIzaSy...",
  },
  openai: {
    label: "OpenAI",
    defaultModel: "gpt-4o-mini",
    placeholderKey: "sk-...",
  },
  anthropic: {
    label: "Anthropic Claude",
    defaultModel: "claude-3-5-haiku-latest",
    placeholderKey: "sk-ant-...",
  },
  custom: {
    label: "自訂相容端點（Ollama / OpenRouter）",
    defaultModel: "qwen2.5:7b",
    placeholderKey: "選填（本機 Ollama 可留空）",
  },
};

export function SettingsDrawer({
  open,
  onClose,
  serverStatus,
}: SettingsDrawerProps) {
  const settings = useCheckyStore((s) => s.settings);
  const dailyUsage = useCheckyStore((s) => s.dailyUsage);
  const updateSettings = useCheckyStore((s) => s.updateSettings);
  const updateBYOK = useCheckyStore((s) => s.updateBYOK);
  const resetDailyUsage = useCheckyStore((s) => s.resetDailyUsage);
  const exportData = useCheckyStore((s) => s.exportData);
  const importData = useCheckyStore((s) => s.importData);
  const resetAllData = useCheckyStore((s) => s.resetAllData);

  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  function showTempNotice(msg: string) {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2600);
  }

  function handleExport() {
    const json = exportData();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `msg-checker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showTempNotice("已匯出本地備份檔（不含 API Key）。");
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importData(text);
    if (res.ok) {
      showTempNotice("已成功匯入歷史紀錄與錯題進度！");
    } else {
      showTempNotice(res.error || "匯入失敗");
    }
    e.target.value = "";
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[2px]">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-[#111318]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
              偏好、AI 引擎與私隱設定
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              歷史與設定存於本機；提交檢查嘅文字會送往所選外部服務
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉設定"
            className="rounded-xl p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {notice && (
            <div className="flex items-center gap-2 rounded-xl bg-teal-50 px-3.5 py-2.5 text-xs font-medium text-teal-800 dark:bg-teal-950/70 dark:text-teal-200">
              <Check className="h-4 w-4 shrink-0" />
              {notice}
            </div>
          )}

          {/* Explanation Language */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              文法解釋語言
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "zh-HK", label: "香港廣東話繁中" },
                  { id: "zh-TW", label: "書面繁體中文" },
                  { id: "en", label: "English" },
                ] as Array<{ id: ExplanationLang; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateSettings({ explanationLang: opt.id })}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition ${
                    settings.explanationLang === opt.id
                      ? "border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-950/60 dark:text-teal-200"
                      : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* UK vs US English */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              英文拼寫標準
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "UK", label: "UK English（香港常用）" },
                  { id: "US", label: "US English（美式拼寫）" },
                ] as Array<{ id: EnglishVariant; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateSettings({ englishVariant: opt.id })}
                  className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                    settings.englishVariant === opt.id
                      ? "border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-950/60 dark:text-teal-200"
                      : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* AI Provider Configuration */}
          <div className="space-y-3 rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                <KeyRound className="h-3.5 w-3.5 text-teal-600" />
                AI 改寫引擎（Server / 自帶 API Key）
              </div>
            </div>

            <select
              value={settings.byok.provider}
              onChange={(e) => {
                const next = e.target.value as AIProviderType;
                if (next === "server") {
                  updateBYOK({ provider: "server" });
                } else {
                  updateBYOK({
                    provider: next,
                    model: PROVIDER_DEFAULTS[next].defaultModel,
                  });
                }
              }}
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-800 focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            >
              <option value="server">
                預設模式（
                {serverStatus.hasServerProvider
                  ? `已連線伺服器 ${serverStatus.serverProviderName}`
                  : "免費基本版・免 API Key"}
                ）
              </option>
              <option value="gemini">自帶 Key：Google Gemini（推薦）</option>
              <option value="openai">自帶 Key：OpenAI</option>
              <option value="anthropic">自帶 Key：Anthropic Claude</option>
              <option value="custom">自帶端點：Ollama / OpenAI 相容</option>
            </select>

            {settings.byok.provider === "server" ? (
              <div className="flex items-start gap-2 rounded-xl bg-white p-3 text-xs text-zinc-600 ring-1 ring-zinc-200/70 dark:bg-zinc-950 dark:text-zinc-400 dark:ring-zinc-800">
                <Server className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                {serverStatus.hasServerProvider ? (
                  <span>
                    已偵測到伺服器端{" "}
                    <strong className="text-zinc-900 dark:text-zinc-100">
                      {serverStatus.serverProviderName} ({serverStatus.serverModel})
                    </strong>
                    ，可直接即時改寫。
                  </span>
                ) : (
                  <span>
                    目前使用<strong className="text-zinc-900 dark:text-zinc-100">免費基本版（免 API Key）</strong>：只支援<strong>純英文文法與港式語病改錯</strong>（透過外部 LanguageTool 公開 API ＋ 本地規則庫），不支援中文翻譯或語氣改寫。想解鎖完整中英翻譯、四種語氣與回覆情境，請於上方選擇 <strong>Google Gemini</strong> 並填入自己的免費 API Key。
                  </span>
                )}
              </div>
            ) : (
              <div className="space-y-2.5 pt-1">
                {settings.byok.provider === "custom" && (
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                      Base URL
                    </label>
                    <input
                      type="url"
                      value={settings.byok.baseUrl || ""}
                      onChange={(e) => updateBYOK({ baseUrl: e.target.value })}
                      placeholder="http://localhost:11434/v1"
                      className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                    API Key（僅儲存在本機瀏覽器）
                  </label>
                  <input
                    type="password"
                    value={settings.byok.apiKey}
                    onChange={(e) => updateBYOK({ apiKey: e.target.value })}
                    placeholder={
                      PROVIDER_DEFAULTS[settings.byok.provider].placeholderKey
                    }
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                    模型名稱（Model ID）
                  </label>
                  <input
                    type="text"
                    value={settings.byok.model}
                    onChange={(e) => updateBYOK({ model: e.target.value })}
                    placeholder={
                      PROVIDER_DEFAULTS[settings.byok.provider].defaultModel
                    }
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-teal-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Usage Progress & Daily Limit */}
          <div className="space-y-3 rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                <Activity className="h-3.5 w-3.5 text-teal-600" />
                今日用量進度與提醒上限
              </div>
              <button
                type="button"
                onClick={() => {
                  resetDailyUsage();
                  showTempNotice("已歸零今日用量計數。");
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                <RotateCcw className="h-3 w-3" />
                歸零
              </button>
            </div>

            <UsageBar
              dailyUsage={dailyUsage}
              dailyLimit={settings.dailyLimit}
              isBasicFree={
                settings.byok.provider === "server"
                  ? !serverStatus.hasServerProvider
                  : settings.byok.provider !== "custom" &&
                    !settings.byok.apiKey.trim()
              }
              onClickSettings={() => {}}
            />

            <div className="space-y-1.5 pt-1">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                每日提醒上限（次數，達 70% 轉黃、90% 轉紅提醒）
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[20, 50, 100, 250, 0].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => updateSettings({ dailyLimit: val })}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                      settings.dailyLimit === val
                        ? "border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-950/60 dark:text-teal-200"
                        : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                    }`}
                  >
                    {val === 0 ? "不設限" : `${val} 次`}
                  </button>
                ))}
              </div>
              <p className="text-[11px] leading-relaxed text-zinc-400">
                提示：免費基本版（LanguageTool）約限 20 次/分鐘；Gemini 免費 Key 有每日請求數限制；OpenAI / Claude 按用量計費。系統亦會自動攔截 429 限流錯誤並提供一鍵轉回免費基本版。
              </p>
            </div>
          </div>

          {/* Honest Privacy & Data Flow Notice */}
          <div className="space-y-2 rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4 text-[11.5px] leading-relaxed text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
              私隱與資料傳送說明
            </div>
            <ul className="list-disc space-y-1 pl-4">
              <li>
                <strong className="text-zinc-800 dark:text-zinc-200">本機儲存</strong>：你的歷史紀錄、錯題本、設定與自帶 API Key 只存於此瀏覽器本地（`localStorage`），本網站不設後端資料庫、無需註冊帳號。
              </li>
              <li>
                <strong className="text-zinc-800 dark:text-zinc-200">免費基本版（外部服務）</strong>：送出檢查的<strong>純英文句子</strong>會傳送至外部 <strong>LanguageTool 公開 API</strong> 作免費文法檢查（請勿輸入機密密碼或個人私隱資料）。
              </li>
              <li>
                <strong className="text-zinc-800 dark:text-zinc-200">完整 AI 模式</strong>：如需中文／中英夾雜成句翻譯與語氣重寫，請自行填入 <strong>Google Gemini API Key</strong>（或 OpenAI / 本機 Ollama），文字會直接送往你選定的供應商。
              </li>
            </ul>
          </div>

          {/* Local Backup & Reset */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              本地資料備份與管理
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              >
                <Download className="h-3.5 w-3.5" />
                匯出 JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              >
                <Upload className="h-3.5 w-3.5" />
                匯入備份
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImport}
                className="hidden"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    "確定要重設所有歷史紀錄、錯題頻率與微學習進度嗎？"
                  )
                ) {
                  resetAllData();
                  showTempNotice("已重設所有本地資料。");
                }
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200/80 bg-rose-50/50 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              重設本地學習與歷史資料
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
