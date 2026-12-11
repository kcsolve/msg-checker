"use client";

import { create } from "zustand";
import { createJSONStorage, persist, StateStorage } from "zustand/middleware";

const safeLocalStorage: StateStorage = {
  getItem: (name) => {
    try {
      if (typeof window === "undefined") return null;
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      if (typeof window === "undefined") return;
      window.localStorage.setItem(name, value);
    } catch {
      // Ignore storage quota or private-mode security errors on iOS standalone WebView
    }
  },
  removeItem: (name) => {
    try {
      if (typeof window === "undefined") return;
      window.localStorage.removeItem(name);
    } catch {
      // Ignore
    }
  },
};
import {
  AppSettings,
  Audience,
  ChangeItem,
  DailyUsage,
  HistoryEntry,
  MasteryLevel,
  MistakePattern,
  TokenUsage,
  ToneStyle,
  UserRole,
} from "@/types/checky";
import { SEEDED_MISTAKE_PATTERNS } from "./demo-data";
import { ROLE_DEFINITIONS } from "./roles";

function todayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function emptyDailyUsage(): DailyUsage {
  return {
    date: todayDateKey(),
    requests: 0,
    aiRequests: 0,
    basicRequests: 0,
    totalTokens: 0,
  };
}

export interface CheckyStoreState {
  activeRole: UserRole;
  activeAudience: Audience;
  activeTone: ToneStyle;
  settings: AppSettings;
  history: HistoryEntry[];
  mistakes: Record<string, MistakePattern>;
  totalChecks: number;
  dailyUsage: DailyUsage;

  setRole: (role: UserRole) => void;
  setAudience: (audience: Audience) => void;
  setTone: (tone: ToneStyle) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  updateBYOK: (partial: Partial<AppSettings["byok"]>) => void;

  recordCheck: (
    entry: Omit<HistoryEntry, "id" | "starred" | "createdAt">,
    usageMeta?: { engineMode?: "basic-free" | "ai"; usage?: TokenUsage }
  ) => HistoryEntry;
  updateHistoryEntry: (
    id: string,
    updates: Partial<
      Pick<
        HistoryEntry,
        | "improvedText"
        | "tone"
        | "changes"
        | "summaryNote"
        | "naturalnessScore"
        | "improvedScore"
        | "providerUsed"
      >
    >,
    usageMeta?: { engineMode?: "basic-free" | "ai"; usage?: TokenUsage }
  ) => void;
  recordExtraUsage: (meta: {
    engineMode?: "basic-free" | "ai";
    usage?: TokenUsage;
  }) => void;
  resetDailyUsage: () => void;

  toggleStar: (id: string) => void;
  deleteHistoryItem: (id: string) => void;
  clearHistory: () => void;

  recordQuizAnswer: (patternKey: string, isCorrect: boolean) => void;
  setPatternMastery: (patternKey: string, mastery: MasteryLevel) => void;

  exportData: () => string;
  importData: (jsonText: string) => { ok: boolean; error?: string };
  resetAllData: () => void;
}

function buildInitialMistakes(): Record<string, MistakePattern> {
  const map: Record<string, MistakePattern> = {};
  for (const item of SEEDED_MISTAKE_PATTERNS) {
    map[item.patternKey] = { ...item };
  }
  return map;
}

const DEFAULT_SETTINGS: AppSettings = {
  explanationLang: "zh-HK",
  englishVariant: "UK",
  theme: "system",
  dailyLimit: 50,
  byok: {
    provider: "server",
    apiKey: "",
    model: "gemini-2.5-flash",
    baseUrl: "http://localhost:11434/v1",
  },
};

function accumulateUsage(
  current: DailyUsage,
  meta?: { engineMode?: "basic-free" | "ai"; usage?: TokenUsage }
): DailyUsage {
  const today = todayDateKey();
  const base = current.date === today ? current : emptyDailyUsage();
  const isAI = meta?.engineMode === "ai";
  return {
    date: today,
    requests: base.requests + 1,
    aiRequests: base.aiRequests + (isAI ? 1 : 0),
    basicRequests: base.basicRequests + (isAI ? 0 : 1),
    totalTokens: base.totalTokens + (meta?.usage?.totalTokens ?? 0),
  };
}

function isValidSentenceExample(bad?: string, good?: string): boolean {
  const b = (bad || "").trim();
  const g = (good || "").trim();
  if (!b || !g || b === g) return false;
  // Require at least 3 words so bare 1-word fragments (like "has" vs "have") or blanks never enter the notebook
  return b.split(/\s+/).length >= 3 && g.split(/\s+/).length >= 3;
}

function sanitizeMistakesMap(
  raw: Record<string, MistakePattern>
): Record<string, MistakePattern> {
  const clean: Record<string, MistakePattern> = {};
  for (const [k, item] of Object.entries(raw)) {
    if (!item || !isValidSentenceExample(item.exampleBad, item.exampleGood)) {
      continue;
    }
    clean[k] = item;
  }
  return clean;
}

function mergeChangesIntoMistakes(
  current: Record<string, MistakePattern>,
  changes: ChangeItem[],
  role: UserRole,
  now: number
): Record<string, MistakePattern> {
  const next = { ...current };

  for (const ch of changes) {
    const key = ch.patternKey?.trim().toLowerCase();
    const orig = ch.original?.trim() || "";
    const imp = ch.improved?.trim() || "";
    if (!key || !orig || !imp || orig === imp) continue;

    const existing = next[key];
    const exBad = (ch.exampleBad || existing?.exampleBad || "").trim();
    const exGood = (ch.exampleGood || existing?.exampleGood || "").trim();
    if (!isValidSentenceExample(exBad, exGood)) continue;

    const sample = {
      original: orig,
      improved: imp,
      timestamp: now,
    };

    if (existing) {
      const roleTags = existing.roleTags.includes(role)
        ? existing.roleTags
        : [...existing.roleTags, role];
      next[key] = {
        ...existing,
        count: existing.count + 1,
        roleTags,
        explanation: ch.reason || existing.explanation,
        title: ch.patternTitle || existing.title,
        exampleBad: exBad,
        exampleGood: exGood,
        recentSamples: [sample, ...existing.recentSamples].slice(0, 5),
        lastSeenAt: now,
        isSeeded: false,
        mastery:
          existing.mastery === "mastered" ? "practicing" : existing.mastery,
      };
    } else {
      next[key] = {
        patternKey: key,
        title: ch.patternTitle || `${orig} → ${imp}`,
        category: ch.category,
        roleTags: [role],
        count: 1,
        correctQuizCount: 0,
        mastery: "new",
        exampleBad: exBad,
        exampleGood: exGood,
        explanation: ch.reason,
        recentSamples: [sample],
        lastSeenAt: now,
        isSeeded: false,
      };
    }
  }

  return next;
}

export const useCheckyStore = create<CheckyStoreState>()(
  persist(
    (set, get) => ({
      activeRole: "worker",
      activeAudience: "colleague",
      activeTone: "natural",
      settings: DEFAULT_SETTINGS,
      history: [],
      mistakes: buildInitialMistakes(),
      totalChecks: 0,
      dailyUsage: emptyDailyUsage(),

      setRole: (role) =>
        set((state) => {
          const roleDef = ROLE_DEFINITIONS[role];
          const audienceStillValid = roleDef.audiences.some(
            (a) => a.id === state.activeAudience
          );
          return {
            activeRole: role,
            activeAudience: audienceStillValid
              ? state.activeAudience
              : roleDef.defaultAudience,
          };
        }),

      setAudience: (audience) => set({ activeAudience: audience }),
      setTone: (tone) => set({ activeTone: tone }),

      updateSettings: (partial) =>
        set((state) => ({
          settings: { ...state.settings, ...partial },
        })),

      updateBYOK: (partial) =>
        set((state) => ({
          settings: {
            ...state.settings,
            byok: { ...state.settings.byok, ...partial },
          },
        })),

      recordCheck: (entryInput, usageMeta) => {
        const now = Date.now();
        const entry: HistoryEntry = {
          ...entryInput,
          id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
          starred: false,
          createdAt: now,
        };

        set((state) => ({
          history: [entry, ...state.history].slice(0, 100),
          mistakes: mergeChangesIntoMistakes(
            state.mistakes,
            entry.changes,
            entry.role,
            now
          ),
          totalChecks: state.totalChecks + 1,
          dailyUsage: accumulateUsage(state.dailyUsage, usageMeta),
        }));

        return entry;
      },

      updateHistoryEntry: (id, updates, usageMeta) =>
        set((state) => {
          const now = Date.now();
          const target = state.history.find((h) => h.id === id);
          return {
            history: state.history.map((item) =>
              item.id === id ? { ...item, ...updates } : item
            ),
            mistakes:
              updates.changes && target
                ? mergeChangesIntoMistakes(
                    state.mistakes,
                    updates.changes,
                    target.role,
                    now
                  )
                : state.mistakes,
            dailyUsage: usageMeta
              ? accumulateUsage(state.dailyUsage, usageMeta)
              : state.dailyUsage,
          };
        }),

      recordExtraUsage: (meta) =>
        set((state) => ({
          dailyUsage: accumulateUsage(state.dailyUsage, meta),
        })),

      resetDailyUsage: () => set({ dailyUsage: emptyDailyUsage() }),

      toggleStar: (id) =>
        set((state) => ({
          history: state.history.map((item) =>
            item.id === id ? { ...item, starred: !item.starred } : item
          ),
        })),

      deleteHistoryItem: (id) =>
        set((state) => ({
          history: state.history.filter((item) => item.id !== id),
        })),

      clearHistory: () => set({ history: [] }),

      recordQuizAnswer: (patternKey, isCorrect) =>
        set((state) => {
          const existing = state.mistakes[patternKey];
          if (!existing) return state;

          const correctQuizCount = isCorrect
            ? existing.correctQuizCount + 1
            : Math.max(0, existing.correctQuizCount - 1);

          let mastery: MasteryLevel = existing.mastery;
          if (correctQuizCount >= 2) {
            mastery = "mastered";
          } else if (correctQuizCount === 1 || !isCorrect) {
            mastery = "practicing";
          }

          return {
            mistakes: {
              ...state.mistakes,
              [patternKey]: {
                ...existing,
                correctQuizCount,
                mastery,
              },
            },
          };
        }),

      setPatternMastery: (patternKey, mastery) =>
        set((state) => {
          const existing = state.mistakes[patternKey];
          if (!existing) return state;
          return {
            mistakes: {
              ...state.mistakes,
              [patternKey]: { ...existing, mastery },
            },
          };
        }),

      exportData: () => {
        const state = get();
        return JSON.stringify(
          {
            version: 1,
            exportedAt: new Date().toISOString(),
            activeRole: state.activeRole,
            settings: {
              ...state.settings,
              byok: { ...state.settings.byok, apiKey: "" },
            },
            history: state.history,
            mistakes: state.mistakes,
            totalChecks: state.totalChecks,
          },
          null,
          2
        );
      },

      importData: (jsonText) => {
        try {
          const parsed = JSON.parse(jsonText);
          if (!parsed || typeof parsed !== "object") {
            return { ok: false, error: "無效的備份 JSON 格式。" };
          }
          set((state) => ({
            activeRole: parsed.activeRole || state.activeRole,
            history: Array.isArray(parsed.history) ? parsed.history : state.history,
            mistakes:
              parsed.mistakes && typeof parsed.mistakes === "object"
                ? { ...buildInitialMistakes(), ...parsed.mistakes }
                : state.mistakes,
            totalChecks:
              typeof parsed.totalChecks === "number"
                ? parsed.totalChecks
                : state.totalChecks,
          }));
          return { ok: true };
        } catch {
          return { ok: false, error: "JSON 解析失敗，請確認檔案格式正確。" };
        }
      },

      resetAllData: () =>
        set({
          activeRole: "worker",
          activeAudience: "colleague",
          activeTone: "natural",
          history: [],
          mistakes: buildInitialMistakes(),
          totalChecks: 0,
          dailyUsage: emptyDailyUsage(),
        }),
    }),
    {
      name: "msg-checker-storage-v1",
      storage: createJSONStorage(() => safeLocalStorage),
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<CheckyStoreState>;
        const normalizeTone = (t?: ToneStyle): ToneStyle => {
          if (t === "softer" || t === "poetic") return "formal";
          if (t === "sharper") return "shorter";
          if (t === "natural" || t === "shorter" || t === "formal" || t === "casual") {
            return t;
          }
          return currentState.activeTone;
        };
        return {
          ...currentState,
          ...persisted,
          activeTone: normalizeTone(persisted.activeTone),
          settings: {
            ...currentState.settings,
            ...(persisted.settings ?? {}),
            dailyLimit:
              typeof persisted.settings?.dailyLimit === "number"
                ? persisted.settings.dailyLimit
                : currentState.settings.dailyLimit,
            byok: {
              ...currentState.settings.byok,
              ...(persisted.settings?.byok ?? {}),
            },
          },
          dailyUsage:
            persisted.dailyUsage && typeof persisted.dailyUsage.date === "string"
              ? persisted.dailyUsage
              : currentState.dailyUsage,
          mistakes:
            persisted.mistakes && typeof persisted.mistakes === "object"
              ? sanitizeMistakesMap({
                  ...currentState.mistakes,
                  ...persisted.mistakes,
                })
              : currentState.mistakes,
          history: Array.isArray(persisted.history)
            ? persisted.history
            : currentState.history,
        };
      },
      partialize: (state) => ({
        activeRole: state.activeRole,
        activeAudience: state.activeAudience,
        activeTone: state.activeTone,
        settings: state.settings,
        history: state.history,
        mistakes: state.mistakes,
        totalChecks: state.totalChecks,
        dailyUsage: state.dailyUsage,
      }),
    }
  )
);
