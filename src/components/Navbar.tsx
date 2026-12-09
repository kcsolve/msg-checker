"use client";

import React from "react";
import {
  BookOpen,
  Briefcase,
  Check,
  Crown,
  GraduationCap,
  History,
  Moon,
  Settings,
  Sparkles,
  Sun,
} from "lucide-react";
import { UserRole } from "@/types/checky";
import { ROLE_DEFINITIONS } from "@/lib/roles";

export type ActiveTab = "check" | "lessons" | "history";

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  activeRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  lessonBadgeCount: number;
  historyCount: number;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  isDemoMode: boolean;
}

const ROLE_ICONS: Record<UserRole, React.ComponentType<{ className?: string }>> = {
  student: GraduationCap,
  worker: Briefcase,
  manager: Crown,
};

export function Navbar({
  activeTab,
  onTabChange,
  activeRole,
  onRoleChange,
  lessonBadgeCount,
  historyCount,
  isDark,
  onToggleTheme,
  onOpenSettings,
  isDemoMode,
}: NavbarProps) {
  const tabs: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "check", label: "潤飾 Check", icon: Sparkles },
    {
      id: "lessons",
      label: "微學習",
      icon: BookOpen,
      badge: lessonBadgeCount > 0 ? lessonBadgeCount : undefined,
    },
    {
      id: "history",
      label: "紀錄",
      icon: History,
      badge: historyCount > 0 ? historyCount : undefined,
    },
  ];

  const roles: UserRole[] = ["student", "worker", "manager"];

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/85 pt-[env(safe-area-inset-top)] backdrop-blur-md dark:border-zinc-800/80 dark:bg-[#0F1115]/85">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onTabChange("check")}
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm dark:bg-teal-500 dark:text-zinc-950">
              <Check className="h-4.5 w-4.5 stroke-[2.75]" />
            </span>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-[15px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                  MSG Checker
                </span>
                <span className="hidden rounded-full bg-teal-50 px-1.5 py-0.5 text-[10px] font-medium text-teal-700 sm:inline-block dark:bg-teal-950/70 dark:text-teal-300">
                  Natural English
                </span>
              </div>
              <p className="hidden text-[11px] text-zinc-500 sm:block dark:text-zinc-400">
                書寫文法改進助手
              </p>
            </div>
          </button>

          {/* Desktop Segmented Navigation */}
          <nav
            aria-label="Primary"
            className="hidden items-center rounded-xl bg-zinc-100/90 p-1 md:flex dark:bg-zinc-900"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-all ${
                    isActive
                      ? "bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span
                      className={`ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-semibold tabular-nums ${
                        isActive
                          ? "bg-teal-100 text-teal-800 dark:bg-teal-900/70 dark:text-teal-200"
                          : "bg-zinc-200/80 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Role Pill + Theme + Settings */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Compact Role Switcher (Desktop & Tablet) */}
            <div
              role="group"
              aria-label="選擇身份角色"
              className="hidden items-center rounded-xl border border-zinc-200/90 bg-zinc-50 p-0.5 sm:flex dark:border-zinc-800 dark:bg-zinc-900/90"
            >
              {roles.map((roleId) => {
                const Icon = ROLE_ICONS[roleId];
                const active = activeRole === roleId;
                return (
                  <button
                    key={roleId}
                    type="button"
                    onClick={() => onRoleChange(roleId)}
                    title={ROLE_DEFINITIONS[roleId].tagline}
                    className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                      active
                        ? "bg-teal-700 text-white shadow-xs dark:bg-teal-500 dark:text-zinc-950"
                        : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{ROLE_DEFINITIONS[roleId].label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="切換深淺色模式"
              className="flex h-8.5 w-8.5 items-center justify-center rounded-xl border border-zinc-200/80 bg-white text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="開啟設定"
              className="relative flex h-8.5 items-center gap-1.5 rounded-xl border border-zinc-200/80 bg-white px-2.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            >
              <Settings className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">設定</span>
              {isDemoMode && (
                <span
                  title="目前使用免費基本版（免 API Key），點此可升級接入 AI Key"
                  className="h-2 w-2 rounded-full bg-emerald-500"
                />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Role Switcher Strip */}
        <div className="border-t border-zinc-100 bg-zinc-50/70 px-4 py-2 sm:hidden dark:border-zinc-800/70 dark:bg-zinc-900/50">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-zinc-200/60 p-0.5 dark:bg-zinc-900">
            {roles.map((roleId) => {
              const Icon = ROLE_ICONS[roleId];
              const active = activeRole === roleId;
              return (
                <button
                  key={roleId}
                  type="button"
                  onClick={() => onRoleChange(roleId)}
                  className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-medium transition-all ${
                    active
                      ? "bg-teal-700 text-white shadow-xs dark:bg-teal-500 dark:text-zinc-950"
                      : "text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{ROLE_DEFINITIONS[roleId].label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar (Checky iOS-inspired) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200/90 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden dark:border-zinc-800 dark:bg-[#0F1115]/95"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 py-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition ${
                  isActive
                    ? "text-teal-700 dark:text-teal-400"
                    : "text-zinc-500 dark:text-zinc-400"
                }`}
              >
                <div className="relative">
                  <Icon className="h-4.5 w-4.5" />
                  {tab.badge !== undefined && (
                    <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-600 px-1 text-[9px] font-semibold text-white">
                      {tab.badge > 99 ? "99+" : tab.badge}
                    </span>
                  )}
                </div>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
