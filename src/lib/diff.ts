import { diffWords } from "diff";

export interface DiffSegment {
  value: string;
  type: "equal" | "added" | "removed";
}

const CJK_REGEX = /[\u3400-\u9FFF\uF900-\uFAFF]/;

export function containsCJK(text: string): boolean {
  return CJK_REGEX.test(text);
}

/**
 * Computes word-level diff segments for English-to-English rewrites.
 * When input contains significant CJK text (Chinese/Cantonese mixed input),
 * callers can use `containsCJK` to display a clean bilingual comparison instead
 * of noisy word-by-word strikethroughs.
 */
export function computeWordDiff(original: string, improved: string): DiffSegment[] {
  const parts = diffWords(original.trim(), improved.trim());
  return parts.map((part) => ({
    value: part.value,
    type: part.added ? "added" : part.removed ? "removed" : "equal",
  }));
}

/**
 * Highlights improved phrases inside the final English text for mixed-language drafts
 * where word-level diff against Cantonese/Chinese is less readable.
 */
export function highlightImprovedPhrases(
  improvedText: string,
  phrases: string[]
): Array<{ text: string; highlighted: boolean }> {
  const cleanPhrases = Array.from(
    new Set(
      phrases
        .map((p) => p.trim())
        .filter((p) => p.length >= 2 && improvedText.includes(p))
    )
  ).sort((a, b) => b.length - a.length);

  if (cleanPhrases.length === 0) {
    return [{ text: improvedText, highlighted: false }];
  }

  const escaped = cleanPhrases.map((p) =>
    p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  );
  const regex = new RegExp(`(${escaped.join("|")})`, "g");
  const segments = improvedText.split(regex).filter(Boolean);

  return segments.map((seg) => ({
    text: seg,
    highlighted: cleanPhrases.includes(seg),
  }));
}
