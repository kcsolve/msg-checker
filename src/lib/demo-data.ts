import {
  Audience,
  ChangeItem,
  CheckResponse,
  ExplanationLang,
  MistakePattern,
  ToneStyle,
  UserRole,
  VariantsResponse,
} from "@/types/checky";
import { containsCJK } from "./diff";

/**
 * Curated Hong Kong / Cantonese-English high-frequency grammar & Chinglish traps
 * seeded into the Lessons library so users can learn immediately and also track
 * their own real mistakes alongside these patterns.
 */
export const SEEDED_MISTAKE_PATTERNS: MistakePattern[] = [
  {
    patternKey: "discuss-about",
    title: "discuss 後面唔使加 about",
    category: "preposition",
    roleTags: ["student", "worker", "manager"],
    count: 0,
    correctQuizCount: 0,
    mastery: "new",
    exampleBad: "Can we discuss about the presentation slides tonight?",
    exampleGood: "Can we discuss the presentation slides tonight?",
    explanation:
      "discuss 本身已經係及物動詞（已經包含「關於」嘅意思），直接加受詞就得，唔好受中文「討論關於」影響加 about。",
    recentSamples: [],
    lastSeenAt: 0,
    isSeeded: true,
  },
  {
    patternKey: "please-kindly",
    title: "please 同 kindly 唔好一齊用",
    category: "conciseness",
    roleTags: ["worker", "manager"],
    count: 0,
    correctQuizCount: 0,
    mastery: "new",
    exampleBad: "Please kindly review the attached report before 5pm.",
    exampleGood: "Could you please review the attached report before 5pm?",
    explanation:
      "please 同 kindly 意思重複（屬於典型港式商務冗詞）。用 Could you / Please 單獨一個已經夠禮貌自然。",
    recentSamples: [],
    lastSeenAt: 0,
    isSeeded: true,
  },
  {
    patternKey: "revert-back",
    title: "revert 唔等於「回覆」，亦唔使加 back",
    category: "chinglish",
    roleTags: ["worker", "manager"],
    count: 0,
    correctQuizCount: 0,
    mastery: "new",
    exampleBad: "Please revert back to me as soon as possible.",
    exampleGood: "Please get back to me as soon as you can.",
    explanation:
      "標準英文中 revert 係指「回復原狀」，想講「覆我」用 get back to me / reply to me 更地道自然。",
    recentSamples: [],
    lastSeenAt: 0,
    isSeeded: true,
  },
  {
    patternKey: "very-plus-verb",
    title: "唔好用 very 直接修飾動詞（如 very like / very appreciate）",
    category: "grammar",
    roleTags: ["student", "worker", "manager"],
    count: 0,
    correctQuizCount: 0,
    mastery: "new",
    exampleBad: "I very appreciate your patience and help.",
    exampleGood: "I really appreciate your patience and help.",
    explanation:
      "very 通常修飾形容詞或副詞，修飾 appreciate / like 等動詞應該用 really 或 greatly。",
    recentSamples: [],
    lastSeenAt: 0,
    isSeeded: true,
  },
  {
    patternKey: "although-but",
    title: "Although 同 but 唔可以同時出現喺同一句",
    category: "grammar",
    roleTags: ["student", "worker"],
    count: 0,
    correctQuizCount: 0,
    mastery: "new",
    exampleBad: "Although social media is convenient, but it distracts students.",
    exampleGood: "Although social media is convenient, it often distracts students.",
    explanation:
      "中文會講「雖然⋯⋯但係⋯⋯」，但英文入面 although 同 but 只可以二選一，唔好兩邊都寫。",
    recentSamples: [],
    lastSeenAt: 0,
    isSeeded: true,
  },
  {
    patternKey: "hedging-i-think-maybe",
    title: "避免疊用猶豫字眼（I think maybe / just）",
    category: "tone",
    roleTags: ["manager", "worker"],
    count: 0,
    correctQuizCount: 0,
    mastery: "new",
    exampleBad: "I think maybe we should push the launch date by one week.",
    exampleGood: "I recommend pushing the launch date by one week.",
    explanation:
      "管理層或匯報場合疊用 I think maybe 會顯得冇信心，改用 I recommend / We should 會更果斷清晰。",
    recentSamples: [],
    lastSeenAt: 0,
    isSeeded: true,
  },
];

function localized(
  lang: ExplanationLang,
  zhHK: string,
  zhTW: string,
  en: string
): string {
  if (lang === "zh-HK") return zhHK;
  if (lang === "zh-TW") return zhTW;
  return en;
}

/**
 * Smart rule-based + curated Demo fallback when no AI API key is configured yet.
 * Lets users immediately test all 3 roles, diff highlighting, tone switching,
 * and mistake tracking before adding an API key.
 */
export function buildDemoCheckResponse(params: {
  text: string;
  role: UserRole;
  audience: Audience;
  tone: ToneStyle;
  replyContext?: string;
  refineInstruction?: string;
  explanationLang: ExplanationLang;
}): CheckResponse {
  const raw = params.text.trim();
  const lower = raw.toLowerCase();
  const lang = params.explanationLang;
  const isMixed = containsCJK(raw);

  // Curated scenario matches for the role examples
  if (raw.includes("extend 個 essay deadline") || raw.includes("病咗唔舒服")) {
    const toneText: Record<ToneStyle, string> = {
      natural:
        "Dear Professor, I've been feeling unwell over the past couple of days. Would it be possible to request a two-day extension on the essay deadline? I'll make sure to submit it as soon as I can. Thank you very much for your understanding.",
      shorter:
        "Dear Professor, I've been unwell the past two days—would it be possible to extend my essay deadline by two days? I'll submit it as soon as possible. Thank you.",
      formal:
        "Dear Professor, I am writing to kindly request a two-day extension on the upcoming essay deadline, as I have been unwell over the past two days. I will submit the completed work promptly. Thank you very much for your consideration.",
      casual:
        "Hi Prof, I've been feeling pretty unwell the last couple of days—any chance I could get a two-day extension on the essay? I'll turn it in as soon as possible. Thanks so much!",
      softer:
        "Dear Professor, I hope you're doing well. I've been feeling quite unwell over the past couple of days, and I was wondering if it might be possible to have a two-day extension on the essay deadline? I'll submit it as soon as I'm able. Thank you so much for your understanding.",
      sharper:
        "Dear Professor, due to illness over the past two days, I would like to request a two-day extension on the essay deadline. I will submit the essay promptly once completed. Thank you.",
      poetic:
        "Dear Professor, I hope this message finds you well. Having been under the weather these past two days, I was hoping you might kindly grant me a brief two-day extension on the essay. I will submit my best work as soon as I recover. Thank you sincerely for your understanding.",
    };

    return {
      improvedText: toneText[params.tone],
      isMixedLanguage: true,
      naturalnessScore: 46,
      improvedScore: 96,
      summaryNote: localized(
        lang,
        "已將中英夾雜草稿轉為尊重有禮、適合學生寫畀教授嘅地道英文 Email。",
        "已將中英夾雜草稿轉換為尊重有禮、適合學生寄給教授的自然英文信件。",
        "Converted your mixed draft into a polite, natural student email suited for a professor."
      ),
      changes: [
        {
          original: "Hi Prof",
          improved: "Dear Professor",
          reason: localized(
            lang,
            "請假或申請延期屬於正式請求，用 Dear Professor 比 Hi Prof 更顯尊重。",
            "請假或申請延期屬於正式請求，使用 Dear Professor 比 Hi Prof 更有禮貌。",
            "For an extension request, 'Dear Professor' feels more respectful than 'Hi Prof'."
          ),
          category: "tone",
          patternKey: "student-email-greeting",
          patternTitle: localized(
            lang,
            "寫 Email 畀教授請求幫忙，用 Dear Professor 更得體",
            "寫信向教授請求協助時，使用 Dear Professor 更得體",
            "Use 'Dear Professor' for formal academic requests"
          ),
          exampleBad: "Hi Prof, can I submit my assignment late?",
          exampleGood: "Dear Professor, would it be possible to request an extension?",
        },
        {
          original: "我呢兩日病咗唔舒服",
          improved: "I've been feeling unwell over the past couple of days",
          reason: localized(
            lang,
            "由過去兩日持續到而家用現在完成進行式（have been feeling unwell），比直譯 I sick 更自然。",
            "從前兩天持續至今適合使用現在完成進行式（have been feeling unwell），比直譯更地道。",
            "Use present perfect continuous ('have been feeling unwell') for an ongoing illness."
          ),
          category: "translation",
        },
        {
          original: "可唔可以 extend 個 essay deadline 兩日",
          improved: "Would it be possible to request a two-day extension on the essay deadline?",
          reason: localized(
            lang,
            "用 Would it be possible to... 提出延期請求，語氣客氣得體，教授更易接受。",
            "以 Would it be possible to... 提出延期請求，語氣委婉且專業。",
            "'Would it be possible to...' softens an extension request naturally."
          ),
          category: "word-choice",
        },
      ],
      providerUsed: "demo-mode",
      isDemo: true,
    };
  }

  if (raw.includes("push back 去 3pm") || raw.includes("client deck first")) {
    const toneText: Record<ToneStyle, string> = {
      natural:
        "Hi [Name], would it be possible to push tomorrow's meeting back to 3pm? I need to wrap up the client deck first. Thanks for understanding!",
      shorter:
        "Hi [Name], could we move tomorrow's meeting to 3pm so I can finish the client deck first? Thanks!",
      formal:
        "Hi [Name], would you mind if we rescheduled tomorrow's meeting to 3:00 pm? I would like to finalise the client deck beforehand. Apologies for any inconvenience caused.",
      casual:
        "Hey [Name], mind if we push tomorrow's meeting to 3pm? Just want to finish up the client deck first. Thanks!",
      softer:
        "Hi [Name], hope you're having a good day! Would it be alright if we moved tomorrow's meeting to 3pm so I can wrap up the client deck first? Sorry for the last-minute change, and thanks so much for your flexibility.",
      sharper:
        "Hi [Name], can we move tomorrow's meeting to 3pm? That will let me finish the client deck first. Let me know if 3pm works.",
      poetic:
        "Hi [Name], would it be possible to shift tomorrow's meeting to 3pm? That would give me the space to put the finishing touches on the client deck. Truly appreciate your flexibility.",
    };

    return {
      improvedText: toneText[params.tone],
      isMixedLanguage: true,
      naturalnessScore: 52,
      improvedScore: 96,
      summaryNote: localized(
        lang,
        "保留你原本嘅職場語氣，將廣東話混打轉為清晰有禮嘅改期訊息。",
        "保留原本的職場語氣，將混打草稿轉換為清晰有禮的改期訊息。",
        "Turned your mixed draft into a clear, considerate rescheduling message for your boss."
      ),
      changes: [
        {
          original: "Hi Boss",
          improved: "Hi [Name]",
          reason: localized(
            lang,
            "英文職場好少直呼 'Hi Boss'（聽落有啲怪或太生硬），直接叫上司英文名最自然。",
            "英文職場很少直稱 'Hi Boss'，直接稱呼主管的名字最自然。",
            "Native English workplaces rarely say 'Hi Boss' — use their first name instead."
          ),
          category: "chinglish",
          patternKey: "hi-boss-salutation",
          patternTitle: localized(
            lang,
            "英文職場唔好叫 'Hi Boss'，直接稱呼英文名",
            "英文職場不稱呼 'Hi Boss'，直接叫名字更自然",
            "Avoid 'Hi Boss' — use your manager's first name"
          ),
          exampleBad: "Hi Boss, can we reschedule our meeting?",
          exampleGood: "Hi David, could we reschedule our meeting?",
        },
        {
          original: "聽日個 meeting 可唔可以 push back 去 3pm",
          improved: "would it be possible to push tomorrow's meeting back to 3pm?",
          reason: localized(
            lang,
            "push back 係可拆短語動詞，中間放入 tomorrow's meeting（push ... back to 3pm）更順口。",
            "將 tomorrow's meeting 放在 push 與 back 中間（push ... back to 3pm）更符合母語語序。",
            "Splitting 'push [meeting] back to 3pm' sounds much more idiomatic."
          ),
          category: "word-choice",
        },
        {
          original: "Because I need to finish...",
          improved: "I need to wrap up the client deck first.",
          reason: localized(
            lang,
            "獨立句子避免以 Because 開頭變成不完整句（fragment），直接陳述原因再加 Thanks for understanding 更利落。",
            "避免獨立句以 Because 開頭形成殘缺句，直接說明原因更簡潔專業。",
            "Avoid starting a standalone sentence fragment with 'Because'; state the reason directly."
          ),
          category: "grammar",
        },
      ],
      providerUsed: "demo-mode",
      isDemo: true,
    };
  }

  if (raw.includes("launch date") && (raw.includes("blocker") || raw.includes("one week"))) {
    const toneText: Record<ToneStyle, string> = {
      natural:
        "Hi all, our current launch date is looking tight as Engineering still has two unresolved blockers. I recommend pushing the launch by one week to protect release quality.",
      shorter:
        "Hi all, Engineering still has two open blockers. I recommend moving the launch back by one week to ensure quality.",
      formal:
        "Hi everyone, given two remaining engineering blockers, the current launch timeline carries material risk. I recommend deferring the launch by one week to safeguard release quality.",
      casual:
        "Hi all, the launch date is looking pretty tight with two engineering blockers still open—let's push it by a week so quality doesn't take a hit.",
      softer:
        "Hi everyone, I wanted to flag a quick heads-up on our launch timeline: Engineering is still working through two blockers. To make sure we ship at the quality bar we want, I'd recommend giving ourselves an extra week.",
      sharper:
        "Hi all, due to two unresolved engineering blockers, our current launch date is at risk. I recommend moving the launch by one week to protect release quality. Please let me know by EOD if you have any concerns.",
      poetic:
        "Hi everyone, with two critical engineering blockers still in flight, our current launch window has tightened. Shifting our release by one week will ensure we launch with the craftsmanship and reliability our users expect.",
    };

    return {
      improvedText: toneText[params.tone],
      isMixedLanguage: true,
      naturalnessScore: 54,
      improvedScore: 97,
      summaryNote: localized(
        lang,
        "以管理層 Executive Presence 語氣改寫：去除猶豫字眼，結論先行並點出風險與建議。",
        "以管理層高階溝通語氣改寫：移除猶豫措辭，結論先行並明確提出建議。",
        "Upgraded to executive-ready communication: cut hesitant hedging and framed a clear recommendation."
      ),
      changes: [
        {
          original: "I think maybe we should push it by one week",
          improved: "I recommend pushing the launch by one week",
          reason: localized(
            lang,
            "管理層向高層匯報時，I think maybe 太過猶豫；改用 I recommend 更果斷有承擔。",
            "向高層匯報時 I think maybe 過於猶豫，改用 I recommend 更具領導力與說服力。",
            "Replace weak hedging ('I think maybe') with decisive leadership language ('I recommend')."
          ),
          category: "tone",
          patternKey: "hedging-i-think-maybe",
          patternTitle: localized(
            lang,
            "避免疊用猶豫字眼（I think maybe / just）",
            "避免疊用猶豫字眼（I think maybe / just）",
            "Cut stacked hedging words like 'I think maybe'"
          ),
          exampleBad: "I think maybe we should delay the launch.",
          exampleGood: "I recommend delaying the launch by one week.",
        },
        {
          original: "make sure quality is okay",
          improved: "protect release quality",
          reason: localized(
            lang,
            "quality is okay 過於口語，喺管理層匯報用 protect release quality 或 ensure quality 顯得專業得多。",
            "quality is okay 過於口語，在管理層匯報中使用 protect release quality 更專業精準。",
            "'protect release quality' is sharper and more executive than 'make sure quality is okay'."
          ),
          category: "word-choice",
        },
      ],
      providerUsed: "demo-mode",
      isDemo: true,
    };
  }

  // Generic smart rule-based cleanup for any English / mixed draft in Demo Mode
  let improved = raw;
  const changes: ChangeItem[] = [];

  if (/discuss about\b/i.test(improved)) {
    improved = improved.replace(/discuss about\b/gi, "discuss");
    changes.push({
      original: "discuss about",
      improved: "discuss",
      reason: localized(
        lang,
        "discuss 已經係及物動詞，後面直接加受詞，唔使再加 about。",
        "discuss 本身即為及物動詞，後面不需加上 about。",
        "'discuss' is transitive and does not take 'about'."
      ),
      category: "preposition",
      patternKey: "discuss-about",
      patternTitle: localized(
        lang,
        "discuss 後面唔使加 about",
        "discuss 後面不需加 about",
        "Never use 'about' after 'discuss'"
      ),
      exampleBad: "Let's discuss about the next step.",
      exampleGood: "Let's discuss the next step.",
    });
  }

  if (/please kindly\b/i.test(improved)) {
    improved = improved.replace(/please kindly\b/gi, "please");
    changes.push({
      original: "please kindly",
      improved: "please",
      reason: localized(
        lang,
        "please 同 kindly 意思重疊，係常見港式商務冗詞，留返一個就更自然。",
        "please 與 kindly 語意重複，保留其中一個即可更自然簡潔。",
        "'please kindly' is redundant — use 'please' or 'could you' on its own."
      ),
      category: "conciseness",
      patternKey: "please-kindly",
      patternTitle: localized(
        lang,
        "please 同 kindly 唔好一齊用",
        "避免同時使用 please 與 kindly",
        "Avoid the redundant phrase 'please kindly'"
      ),
      exampleBad: "Please kindly review the file.",
      exampleGood: "Please review the file.",
    });
  }

  if (/revert back\b/i.test(improved)) {
    improved = improved.replace(/revert back\b/gi, "get back");
    changes.push({
      original: "revert back",
      improved: "get back",
      reason: localized(
        lang,
        "revert 唔係「回覆」嘅意思而且同 back 重複，用 get back to me 最地道。",
        "revert 並非「回覆」之意且與 back 重複，改用 get back to me 更地道。",
        "Use 'get back to me' or 'reply' instead of 'revert back'."
      ),
      category: "chinglish",
      patternKey: "revert-back",
      patternTitle: localized(
        lang,
        "revert 唔等於「回覆」，亦唔使加 back",
        "revert 不等於回覆，也不要加 back",
        "Use 'get back to me' instead of 'revert back'"
      ),
      exampleBad: "Please revert back to me before 5pm.",
      exampleGood: "Please get back to me before 5pm.",
    });
  }

  if (/\bvery (like|appreciate|agree|enjoy)\b/i.test(improved)) {
    improved = improved.replace(/\bvery (like|appreciate|agree|enjoy)\b/gi, "really $1");
    changes.push({
      original: "very + verb",
      improved: "really + verb",
      reason: localized(
        lang,
        "英文唔會用 very 直接修飾 like / appreciate 等動詞，改用 really 先自然。",
        "英文不用 very 直接修飾動詞，應改用 really 或 greatly。",
        "Use 'really' (not 'very') before verbs like 'like' or 'appreciate'."
      ),
      category: "grammar",
      patternKey: "very-plus-verb",
      patternTitle: localized(
        lang,
        "唔好用 very 直接修飾動詞（如 very like / very appreciate）",
        "不要用 very 直接修飾動詞",
        "Use 'really' instead of 'very' before verbs"
      ),
      exampleBad: "I very appreciate your help.",
      exampleGood: "I really appreciate your help.",
    });
  }

  if (/although\b[\s\S]*?\bbut\b/i.test(improved)) {
    improved = improved.replace(/,?\s*\bbut\b\s+/i, ", ");
    changes.push({
      original: "Although ..., but ...",
      improved: "Although ..., ...",
      reason: localized(
        lang,
        "英文入面 although 同 but 唔可以同時用，刪去 but 句式即刻變正確。",
        "英文中 although 與 but 不可同時使用，移除 but 即可。",
        "In English, never pair 'although' with 'but' in the same sentence."
      ),
      category: "grammar",
      patternKey: "although-but",
      patternTitle: localized(
        lang,
        "Although 同 but 唔可以同時出現喺同一句",
        "Although 與 but 不可同時出現",
        "Never use both 'although' and 'but' together"
      ),
      exampleBad: "Although it is convenient, but it distracts students.",
      exampleGood: "Although it is convenient, it distracts students.",
    });
  }

  // Additional curated matches for the remaining role examples
  if (lower.includes("presentation slides tonight") && raw.includes("加多啲 data")) {
    improved =
      params.tone === "shorter"
        ? "Hey everyone, I've finished my part. Can we discuss the slides tonight? I think we should add a bit more data."
        : "Hey everyone, I've already finished my part. Can we discuss the presentation slides tonight? I think it would be stronger if we added a bit more data.";
    if (changes.length < 2) {
      changes.push({
        original: "I finish my part already",
        improved: "I've already finished my part",
        reason: localized(
          lang,
          "講「已經完成咗」用現在完成式（I've already finished），避免將廣東話「咗」直譯放尾做 already。",
          "表達已完成事項使用現在完成式（I've already finished）更自然。",
          "Use present perfect ('I've already finished') rather than placing 'already' at the end."
        ),
        category: "grammar",
        patternKey: "present-perfect-already",
        patternTitle: localized(
          lang,
          "「已經做完」用 have already + p.p.，唔好句尾放 already",
          "「已經完成」使用 have already + 過去分詞",
          "Use 'have already + past participle' instead of ending with 'already'"
        ),
        exampleBad: "I finish my part already.",
        exampleGood: "I've already finished my part.",
      });
    }
  } else if (lower.includes("social media bring many convenience")) {
    improved =
      params.tone === "shorter"
        ? "Although social media brings students great convenience, it also makes it easy to lose focus while studying."
        : "Although social media brings great convenience to students, it can also easily distract them from their studies.";
    changes.push(
      {
        original: "bring many convenience",
        improved: "brings great convenience",
        reason: localized(
          lang,
          "social media 視作單數動詞用 brings；convenience 係不可數名詞，唔用 many，改用 great / much。",
          "convenience 為不可數名詞，不可與 many 搭配，並注意主詞單數動詞 brings。",
          "'convenience' is uncountable here (use 'great convenience'), and add third-person '-s' to 'brings'."
        ),
        category: "grammar",
        patternKey: "uncountable-convenience",
        patternTitle: localized(
          lang,
          "convenience 作「便利」解時係不可數名詞，唔用 many",
          "convenience 表示便利時為不可數名詞",
          "Use 'great convenience' rather than 'many convenience'"
        ),
        exampleBad: "Technology brings many convenience to our lives.",
        exampleGood: "Technology brings great convenience to our lives.",
      }
    );
  } else if (lower.includes("amy") && raw.includes("睇完未")) {
    improved =
      params.tone === "shorter"
        ? "Hi Amy, have you had a chance to review the report? Please get back to me by 5pm so we can discuss next steps."
        : "Hi Amy, just checking if you've had a chance to review the report. Could you get back to me before 5pm so we can discuss the next steps?";
  } else if (lower.includes("feedback") && raw.includes("星期五前")) {
    improved =
      params.tone === "shorter"
        ? "Thank you for your email and feedback. We really appreciate your patience and will send the revised version by Friday."
        : "Thank you for your email. We have received your feedback and truly appreciate your patience. We will share the updated version with you by Friday.";
  } else if (lower.includes("demo today") && raw.includes("重點結論")) {
    improved =
      params.tone === "shorter"
        ? "Great job on the demo today! Next time, try leading with the key takeaways before diving into the data so stakeholders can follow more easily."
        : "Great job on the demo today! One small suggestion for next time: the data section got a bit detailed, so leading with the key takeaways upfront will make it much easier for stakeholders to follow.";
  } else if (lower.includes("sprint") && raw.includes("feature")) {
    improved =
      params.tone === "shorter"
        ? "Thanks for raising this. Our current sprint is at full capacity, so we can't take on an extra feature right now. Shall we revisit it during next quarter's planning?"
        : "Thank you for bringing this request forward. Our team is currently at full capacity for this sprint and unable to accommodate an additional feature. Could we revisit and prioritise it during next quarter's planning?";
  }

  if (changes.length === 0) {
    changes.push({
      original: raw.slice(0, 60),
      improved: improved.slice(0, 80),
      reason: localized(
        lang,
        "目前為「離線示範模式」。請喺右上角 ⚙️ 設定填入 Gemini / OpenAI API Key（或於 .env.local 設定），即可解鎖完整即時 AI 改寫與深度文法拆解！",
        "目前為「離線示範模式」。請於右上角 ⚙️ 設定輸入 Gemini / OpenAI API Key（或設定 .env.local），即可啟用完整 AI 改寫與文法拆解。",
        "Currently running in Demo Mode. Add a Gemini / OpenAI API key in ⚙️ Settings (or .env.local) for full AI-powered rewrites on any custom text."
      ),
      category: "tone",
    });
  }

  return {
    improvedText: improved,
    isMixedLanguage: isMixed,
    naturalnessScore: isMixed ? 50 : Math.max(58, 86 - changes.length * 10),
    improvedScore: 95,
    summaryNote: localized(
      lang,
      "示範模式已套用基礎港式語病修正；接上 AI Key 後可對任意中英長短句進行精準角色潤飾。",
      "示範模式已套用常見語病修正；接上 AI Key 後可針對任意草稿進行深度改寫。",
      "Demo mode applied common Chinglish & grammar checks; add an API key in Settings for full AI rewrites."
    ),
    changes,
    providerUsed: "demo-mode",
    isDemo: true,
  };
}

export function buildDemoVariantsResponse(params: {
  text: string;
  role: UserRole;
  audience: Audience;
  explanationLang: ExplanationLang;
}): VariantsResponse {
  const lang = params.explanationLang;
  const natural = buildDemoCheckResponse({
    ...params,
    tone: "natural",
  });
  const concise = buildDemoCheckResponse({
    ...params,
    tone: "shorter",
  });
  const polite = buildDemoCheckResponse({
    ...params,
    tone: "softer",
  });

  return {
    variants: [
      {
        style: "natural",
        label: localized(lang, "自然地道", "自然地道", "Natural"),
        text: natural.improvedText,
        note: localized(
          lang,
          "最貼近母語者日常寫法，保留你原本語氣。",
          "最接近母語者的日常表達，自然順口。",
          "Most natural everyday phrasing while keeping your voice."
        ),
      },
      {
        style: "concise",
        label: localized(lang, "精簡直白", "精簡直白", "Concise"),
        text: concise.improvedText,
        note: localized(
          lang,
          "縮減冗詞，適合 Slack / WhatsApp 快速回覆。",
          "去除冗字直奔重點，適合即時訊息。",
          "Tight and direct — ideal for quick Slack or chat messages."
        ),
      },
      {
        style: "polite",
        label: localized(lang, "委婉得體", "委婉得體", "Polite"),
        text: polite.improvedText,
        note: localized(
          lang,
          "多一份體貼緩衝，適合正式場合或請求協助。",
          "語氣更溫和周到，適合正式請求與重要對象。",
          "Extra courteous and diplomatic for sensitive requests."
        ),
      },
    ],
    providerUsed: "demo-mode",
    isDemo: true,
  };
}
