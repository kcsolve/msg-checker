"use client";

import React, { useMemo, useState } from "react";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { MasteryLevel, MistakePattern, UserRole } from "@/types/checky";
import { CATEGORY_META, ROLE_DEFINITIONS } from "@/lib/roles";
import { computeWordDiff } from "@/lib/diff";
import { useCheckyStore } from "@/lib/storage";

interface QuizQuestion {
  pattern: MistakePattern;
  mode: "fill-blank" | "sentence-pick";
  beforeBlank?: string;
  afterBlank?: string;
  options: Array<{ text: string; isNatural: boolean }>;
}

/**
 * Builds a clean full-sentence fill-in-the-blank question from a bad/good sentence pair.
 * Falls back to full-sentence comparison if multiple scattered parts changed.
 * Never produces bare 1-word choices without sentence context!
 */
function buildQuestionFromPattern(
  pattern: MistakePattern,
  idx: number
): QuizQuestion | null {
  const bad = (pattern.exampleBad || "").trim();
  const good = (pattern.exampleGood || "").trim();
  if (
    !bad ||
    !good ||
    bad === good ||
    bad.split(/\s+/).length < 3 ||
    good.split(/\s+/).length < 3
  ) {
    return null;
  }

  const flip = (pattern.patternKey.length + idx) % 2 === 0;
  const diff = computeWordDiff(bad, good);

  const firstChangeIdx = diff.findIndex((d) => d.type !== "equal");
  let lastChangeIdx = -1;
  for (let i = diff.length - 1; i >= 0; i--) {
    if (diff[i].type !== "equal") {
      lastChangeIdx = i;
      break;
    }
  }

  if (firstChangeIdx !== -1 && lastChangeIdx >= firstChangeIdx) {
    const beforeBlank = diff
      .slice(0, firstChangeIdx)
      .map((d) => d.value)
      .join("");
    const afterBlank = diff
      .slice(lastChangeIdx + 1)
      .map((d) => d.value)
      .join("");

    const midSegments = diff.slice(firstChangeIdx, lastChangeIdx + 1);
    const badChunk = midSegments
      .filter((d) => d.type !== "added")
      .map((d) => d.value)
      .join("")
      .trim();
    const goodChunk = midSegments
      .filter((d) => d.type !== "removed")
      .map((d) => d.value)
      .join("")
      .trim();

    // Use fill-in-the-blank when both options are crisp, non-empty chunks AND there is visible sentence context around the blank
    const hasContext =
      beforeBlank.trim().length > 0 || afterBlank.trim().length > 0;
    const chunksReasonable =
      badChunk.length > 0 &&
      goodChunk.length > 0 &&
      badChunk !== goodChunk &&
      badChunk.split(/\s+/).length <= 5 &&
      goodChunk.split(/\s+/).length <= 5;

    if (hasContext && chunksReasonable) {
      const goodOpt = { text: goodChunk, isNatural: true };
      const badOpt = { text: badChunk, isNatural: false };
      return {
        pattern,
        mode: "fill-blank",
        beforeBlank,
        afterBlank,
        options: flip ? [goodOpt, badOpt] : [badOpt, goodOpt],
      };
    }
  }

  // Fallback: complete full-sentence choice (never bare single words!)
  const goodSent = { text: good, isNatural: true };
  const badSent = { text: bad, isNatural: false };
  return {
    pattern,
    mode: "sentence-pick",
    options: flip ? [goodSent, badSent] : [badSent, goodSent],
  };
}

function buildQuizDeck(patterns: MistakePattern[]): QuizQuestion[] {
  const sorted = [...patterns].sort((a, b) => {
    const scoreA = (a.mastery === "mastered" ? 0 : 100) + a.count * 10;
    const scoreB = (b.mastery === "mastered" ? 0 : 100) + b.count * 10;
    return scoreB - scoreA;
  });

  const deck: QuizQuestion[] = [];
  for (const pattern of sorted) {
    const q = buildQuestionFromPattern(pattern, deck.length);
    if (q) deck.push(q);
    if (deck.length >= 5) break;
  }
  return deck;
}

const MASTERY_LABELS: Record<
  MasteryLevel,
  { label: string; badgeClass: string }
> = {
  new: {
    label: "未練習",
    badgeClass:
      "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
  },
  practicing: {
    label: "練習中",
    badgeClass:
      "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
  },
  mastered: {
    label: "已掌握",
    badgeClass:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
};

export function LessonsView() {
  const activeRole = useCheckyStore((s) => s.activeRole);
  const mistakes = useCheckyStore((s) => s.mistakes);
  const totalChecks = useCheckyStore((s) => s.totalChecks);
  const recordQuizAnswer = useCheckyStore((s) => s.recordQuizAnswer);
  const setPatternMastery = useCheckyStore((s) => s.setPatternMastery);

  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const [onlyMyMistakes, setOnlyMyMistakes] = useState(false);

  const [quizDeck, setQuizDeck] = useState<QuizQuestion[] | null>(null);
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedOptIdx, setSelectedOptIdx] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);

  const allPatterns = useMemo(
    () =>
      Object.values(mistakes).filter(
        (p) =>
          p.exampleBad?.trim().split(/\s+/).length >= 3 &&
          p.exampleGood?.trim().split(/\s+/).length >= 3
      ),
    [mistakes]
  );

  const personalMistakes = useMemo(
    () => allPatterns.filter((p) => p.count > 0),
    [allPatterns]
  );

  const masteredCount = useMemo(
    () => allPatterns.filter((p) => p.mastery === "mastered").length,
    [allPatterns]
  );

  const filteredPatterns = useMemo(() => {
    return allPatterns
      .filter((p) => {
        if (onlyMyMistakes && p.count === 0) return false;
        if (roleFilter !== "all" && !p.roleTags.includes(roleFilter))
          return false;
        return true;
      })
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return b.lastSeenAt - a.lastSeenAt;
      });
  }, [allPatterns, onlyMyMistakes, roleFilter]);

  function startQuiz() {
    const deck = buildQuizDeck(
      filteredPatterns.length > 0 ? filteredPatterns : allPatterns
    );
    if (deck.length === 0) return;
    setQuizDeck(deck);
    setQuizIdx(0);
    setSelectedOptIdx(null);
    setQuizScore(0);
  }

  function handleAnswer(optIdx: number) {
    if (!quizDeck || selectedOptIdx !== null) return;
    const question = quizDeck[quizIdx];
    const isCorrect = question.options[optIdx]?.isNatural ?? false;
    setSelectedOptIdx(optIdx);
    if (isCorrect) setQuizScore((s) => s + 1);
    recordQuizAnswer(question.pattern.patternKey, isCorrect);
  }

  function handleNextQuestion() {
    if (!quizDeck) return;
    if (quizIdx + 1 < quizDeck.length) {
      setQuizIdx((i) => i + 1);
      setSelectedOptIdx(null);
    } else {
      setQuizIdx(quizDeck.length);
    }
  }

  const currentQuestion =
    quizDeck && quizIdx < quizDeck.length ? quizDeck[quizIdx] : null;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-[#14171C]">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            累計檢查次數
          </p>
          <p className="mt-1 text-2xl font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
            {totalChecks}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-[#14171C]">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            已捕捉個人語病
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-600 tabular-nums dark:text-amber-400">
            {personalMistakes.length}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-[#14171C]">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            已掌握規則
          </p>
          <p className="mt-1 text-2xl font-bold text-teal-700 tabular-nums dark:text-teal-400">
            {masteredCount}
            <span className="ml-1 text-xs font-normal text-zinc-400">
              / {allPatterns.length}
            </span>
          </p>
        </div>
      </div>

      {/* Interactive 1-Minute Quick Quiz Panel */}
      <section className="overflow-hidden rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/80 via-white to-white p-5 shadow-xs dark:border-teal-900/60 dark:from-teal-950/40 dark:via-[#14171C] dark:to-[#14171C]">
        {!quizDeck ? (
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 dark:bg-teal-900/60 dark:text-teal-300">
                <Sparkles className="h-3 w-3" />
                Micro-Lessons 成句填空練習
              </div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                1 分鐘語病成句快問快答
              </h2>
              <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                優先抽出你最常犯同未掌握嘅文法盲點，以完整句子填空形式練習，答對兩次即升級「已掌握」。
              </p>
            </div>
            <button
              type="button"
              onClick={startQuiz}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800 dark:bg-teal-500 dark:text-zinc-950 dark:hover:bg-teal-400"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              開始練習（5 題）
            </button>
          </div>
        ) : !currentQuestion ? (
          <div className="space-y-3 py-3 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 dark:bg-teal-900/60 dark:text-teal-300">
              <Award className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
              完成今輪微學習！答對 {quizScore} / {quizDeck.length} 題
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              你嘅熟練度已經自動更新，平時檢查英文時會持續將真實語病收入題庫。
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={startQuiz}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-zinc-950"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                再練一輪
              </button>
              <button
                type="button"
                onClick={() => setQuizDeck(null)}
                className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
              >
                返回卡片庫
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                第 {quizIdx + 1} / {quizDeck.length} 題 —{" "}
                {currentQuestion.mode === "fill-blank"
                  ? "揀出最自然正確嘅詞組填入空格："
                  : "邊一句英文更自然正確？"}
              </span>
              <button
                type="button"
                onClick={() => setQuizDeck(null)}
                className="text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                結束測驗
              </button>
            </div>

            {/* Full Sentence Stem for Fill-in-the-Blank Mode */}
            {currentQuestion.mode === "fill-blank" && (
              <div className="rounded-xl border border-zinc-200/80 bg-white px-4 py-3.5 text-[15.5px] leading-relaxed font-medium text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-50">
                <span>{currentQuestion.beforeBlank}</span>
                <span className="mx-1 inline-block rounded-lg border border-dashed border-teal-500 bg-teal-50/70 px-3 py-0.5 text-sm font-semibold text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                  {selectedOptIdx !== null
                    ? currentQuestion.options.find((o) => o.isNatural)?.text
                    : "______"}
                </span>
                <span>{currentQuestion.afterBlank}</span>
              </div>
            )}

            <div
              className={
                currentQuestion.mode === "fill-blank"
                  ? "grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                  : "space-y-2.5"
              }
            >
              {currentQuestion.options.map((opt, idx) => {
                const answered = selectedOptIdx !== null;
                const isPicked = selectedOptIdx === idx;
                let borderStyle =
                  "border-zinc-200 bg-white hover:border-teal-400 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-teal-600";

                if (answered) {
                  if (opt.isNatural) {
                    borderStyle =
                      "border-emerald-500 bg-emerald-50/70 dark:border-emerald-600 dark:bg-emerald-950/50";
                  } else if (isPicked) {
                    borderStyle =
                      "border-rose-400 bg-rose-50/70 dark:border-rose-700 dark:bg-rose-950/50";
                  } else {
                    borderStyle =
                      "border-zinc-200/70 bg-white/50 opacity-60 dark:border-zinc-800 dark:bg-zinc-900/50";
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => handleAnswer(idx)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left text-[14.5px] leading-relaxed font-medium text-zinc-900 transition dark:text-zinc-100 ${borderStyle}`}
                  >
                    <span>{opt.text}</span>
                    {answered && opt.isNatural && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    )}
                    {answered && isPicked && !opt.isNatural && (
                      <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOptIdx !== null && (
              <div className="animate-fade-slide-up flex flex-col justify-between gap-3 rounded-xl bg-zinc-50 p-3.5 sm:flex-row sm:items-center dark:bg-zinc-900">
                <div className="space-y-0.5 text-xs">
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {currentQuestion.pattern.title}
                  </p>
                  <p className="leading-relaxed text-zinc-600 dark:text-zinc-300">
                    {currentQuestion.pattern.explanation}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="shrink-0 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                >
                  {quizIdx + 1 < quizDeck.length ? "下一題" : "睇成績"}
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRoleFilter("all")}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              roleFilter === "all"
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-50 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800"
            }`}
          >
            全部角色
          </button>
          {(["student", "worker", "manager"] as UserRole[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                roleFilter === r
                  ? "bg-teal-700 text-white dark:bg-teal-500 dark:text-zinc-950"
                  : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-50 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800"
              }`}
            >
              {ROLE_DEFINITIONS[r].label}
              {r === activeRole ? "（目前）" : ""}
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
          <input
            type="checkbox"
            checked={onlyMyMistakes}
            onChange={(e) => setOnlyMyMistakes(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-zinc-300 accent-teal-700"
          />
          只顯示我觸發過的錯題
        </label>
      </div>

      {/* Micro-Lesson Cards Grid */}
      {filteredPatterns.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-10 text-center dark:border-zinc-800 dark:bg-[#14171C]">
          <BookOpen className="mx-auto h-7 w-7 text-zinc-300 dark:text-zinc-600" />
          <p className="mt-2 text-sm font-medium text-zinc-600 dark:text-zinc-300">
            未有符合條件的錯題紀錄
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            去「潤飾 Check」改寫幾句英文，系統就會自動歸納你常犯嘅語病！
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredPatterns.map((item) => {
            const cat =
              CATEGORY_META[item.category] ?? CATEGORY_META["word-choice"];
            const mastery = MASTERY_LABELS[item.mastery];

            return (
              <article
                key={item.patternKey}
                className="flex flex-col justify-between rounded-2xl border border-zinc-200/85 bg-white p-4 shadow-xs transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#14171C] dark:hover:border-zinc-700"
              >
                <div>
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${cat.colorClass}`}
                      >
                        {cat.label}
                      </span>
                      {item.count > 0 ? (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800 tabular-nums dark:bg-amber-950/70 dark:text-amber-300">
                          <Flame className="h-3 w-3" />
                          遇到 ×{item.count}
                        </span>
                      ) : (
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10.5px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                          香港常見地雷
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setPatternMastery(
                          item.patternKey,
                          item.mastery === "mastered"
                            ? "practicing"
                            : "mastered"
                        )
                      }
                      title="點此切換掌握狀態"
                      className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold transition ${mastery.badgeClass}`}
                    >
                      {mastery.label}
                    </button>
                  </div>

                  <h3 className="text-[14.5px] font-semibold text-zinc-900 dark:text-zinc-100">
                    {item.title}
                  </h3>

                  <div className="mt-2.5 space-y-1.5 rounded-xl bg-zinc-50 p-3 text-[13px] dark:bg-zinc-900/70">
                    <p className="text-rose-700 line-through decoration-rose-400/70 dark:text-rose-300">
                      {item.exampleBad}
                    </p>
                    <p className="font-medium text-emerald-800 dark:text-emerald-300">
                      {item.exampleGood}
                    </p>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {item.explanation}
                  </p>
                </div>

                <div className="mt-3 flex items-center gap-1.5 border-t border-zinc-100 pt-2.5 dark:border-zinc-800/80">
                  {item.roleTags.map((r) => (
                    <span
                      key={r}
                      className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                    >
                      {ROLE_DEFINITIONS[r].label}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
