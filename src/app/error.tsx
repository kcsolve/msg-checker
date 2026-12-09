"use client";

import React from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F7F8] px-4 dark:bg-[#0B0D10]">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 text-center shadow-xs dark:border-zinc-800 dark:bg-[#14171C]">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
          MSG Checker 載入時發生異常
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          {error?.message || "請點下方按鈕重新載入頁面。"}
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            重試
          </button>
          <button
            type="button"
            onClick={() => {
              try {
                window.localStorage.removeItem("msg-checker-storage-v1");
              } catch {}
              window.location.reload();
            }}
            className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
          >
            清除快取並重載
          </button>
        </div>
      </div>
    </div>
  );
}
