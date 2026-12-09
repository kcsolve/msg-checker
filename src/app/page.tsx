"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ActiveTab, Navbar } from "@/components/Navbar";
import { CheckerWorkspace } from "@/components/CheckerWorkspace";
import { LessonsView } from "@/components/LessonsView";
import { HistoryView } from "@/components/HistoryView";
import { SettingsDrawer } from "@/components/SettingsDrawer";
import { HistoryEntry } from "@/types/checky";
import { useCheckyStore } from "@/lib/storage";
import { fetchServerStatus } from "@/lib/client-engine";

export default function HomePage() {
  const activeRole = useCheckyStore((s) => s.activeRole);
  const setRole = useCheckyStore((s) => s.setRole);
  const setAudience = useCheckyStore((s) => s.setAudience);
  const setTone = useCheckyStore((s) => s.setTone);
  const settings = useCheckyStore((s) => s.settings);
  const updateSettings = useCheckyStore((s) => s.updateSettings);
  const mistakes = useCheckyStore((s) => s.mistakes);
  const history = useCheckyStore((s) => s.history);

  const [activeTab, setActiveTab] = useState<ActiveTab>("check");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  const [externalDraft, setExternalDraft] = useState<{
    text: string;
    replyContext?: string;
    nonce: number;
  } | null>(null);

  const [serverStatus, setServerStatus] = useState<{
    hasServerProvider: boolean;
    serverProviderName: string | null;
    serverModel: string | null;
  }>({
    hasServerProvider: false,
    serverProviderName: null,
    serverModel: null,
  });

  useEffect(() => {
    setMounted(true);
    fetchServerStatus().then((data) => setServerStatus(data));
  }, []);

  // Theme management
  useEffect(() => {
    if (!mounted) return;
    const prefersDark =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    const dark =
      settings.theme === "dark" ||
      (settings.theme === "system" && prefersDark);
    setIsDark(dark);
    document.documentElement.classList.toggle("dark", dark);
  }, [settings.theme, mounted]);

  const isDemoMode = useMemo(() => {
    if (settings.byok.provider !== "server") {
      if (settings.byok.provider === "custom") return false;
      return !settings.byok.apiKey.trim();
    }
    return !serverStatus.hasServerProvider;
  }, [settings.byok, serverStatus.hasServerProvider]);

  const unmasteredPersonalCount = useMemo(() => {
    return Object.values(mistakes).filter(
      (m) => m.count > 0 && m.mastery !== "mastered"
    ).length;
  }, [mistakes]);

  function handleToggleTheme() {
    updateSettings({ theme: isDark ? "light" : "dark" });
  }

  function handleLoadFromHistory(entry: HistoryEntry) {
    setRole(entry.role);
    setAudience(entry.audience);
    setTone(entry.tone);
    setExternalDraft({
      text: entry.originalText,
      replyContext: entry.replyContext,
      nonce: Date.now(),
    });
    setActiveTab("check");
  }

  return (
    <div className="min-h-screen pb-24 md:pb-12">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        activeRole={activeRole}
        onRoleChange={setRole}
        lessonBadgeCount={mounted ? unmasteredPersonalCount : 0}
        historyCount={mounted ? history.length : 0}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
        isDemoMode={isDemoMode}
      />

      <main className="mx-auto max-w-5xl px-4 pt-5 sm:px-6 sm:pt-7">
        {activeTab === "check" && (
          <CheckerWorkspace
            externalDraft={externalDraft}
            onOpenLessons={() => setActiveTab("lessons")}
            onOpenSettings={() => setSettingsOpen(true)}
            isDemoMode={isDemoMode}
          />
        )}

        {activeTab === "lessons" && <LessonsView />}

        {activeTab === "history" && (
          <HistoryView onLoadDraft={handleLoadFromHistory} />
        )}
      </main>

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        serverStatus={serverStatus}
      />
    </div>
  );
}
