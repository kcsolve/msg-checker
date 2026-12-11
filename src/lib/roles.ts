import { Audience, ToneStyle, UserRole } from "@/types/checky";

export interface AudienceOption {
  id: Audience;
  label: string;
  enLabel: string;
  hint: string;
}

export interface RoleExample {
  label: string;
  audience: Audience;
  tone: ToneStyle;
  text: string;
  replyContext?: string;
}

export interface RoleDefinition {
  id: UserRole;
  label: string;
  enLabel: string;
  tagline: string;
  description: string;
  defaultAudience: Audience;
  audiences: AudienceOption[];
  promptGuidance: string;
  basicExamples: RoleExample[];
  examples: RoleExample[];
}

export const ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  student: {
    id: "student",
    label: "學生",
    enLabel: "Student",
    tagline: "學術寫作・教授溝通・實習求職",
    description:
      "針對功課 Essay、Email 教授／助教、Group Project 討論與求職面試，強化學術準確度與禮貌自然表達。",
    defaultAudience: "professor",
    audiences: [
      { id: "general", label: "一般", enLabel: "General", hint: "通用自然英文" },
      {
        id: "professor",
        label: "教授 / TA",
        enLabel: "Professor",
        hint: "尊重有禮、清晰簡明",
      },
      {
        id: "groupmate",
        label: "組員",
        enLabel: "Groupmate",
        hint: "友善合作、清楚分工",
      },
      {
        id: "interviewer",
        label: "面試官 / HR",
        enLabel: "Interviewer",
        hint: "專業得體、展現誠意",
      },
      { id: "friend", label: "朋友", enLabel: "Friend", hint: "輕鬆地道口語" },
    ],
    promptGuidance:
      "The writer is a UNIVERSITY / SECONDARY STUDENT (學生). Prioritize grammatical precision, clean sentence structure, appropriate academic/respectful register (e.g., addressing professors politely without sounding stiff or archaic, avoiding Chinglish and overly casual slang in academic or internship contexts, while staying friendly and natural with groupmates/friends).",
    basicExamples: [
      {
        label: "問教授延交功課",
        audience: "general",
        tone: "natural",
        text: "Hi Prof, because I was sick yesterday, so I did a mistake on the essay and I look forward to hear from you.",
      },
      {
        label: "組員討論功課",
        audience: "general",
        tone: "natural",
        text: "Hey guys, can we discuss about the presentation slides tonight? We has too much questions to review.",
      },
      {
        label: "學術寫作改錯",
        audience: "general",
        tone: "natural",
        text: "Although social media brings many convenience to students, but it also makes them lose focus.",
      },
    ],
    examples: [
      {
        label: "問教授延交功課",
        audience: "general",
        tone: "formal",
        text: "Hi Prof, 我呢兩日病咗唔舒服，可唔可以 extend 個 essay deadline 兩日？I will submit it as soon as possible, thank you very much.",
      },
      {
        label: "同組員分組分工",
        audience: "general",
        tone: "casual",
        text: "Hey guys, I finish my part already, can we discuss about the presentation slides tonight? 我覺得仲要加多啲 data 比較好。",
      },
      {
        label: "學術寫作潤飾",
        audience: "general",
        tone: "formal",
        text: "Although social media bring many convenience to students, but it also make them very easy to lose focus during study.",
      },
    ],
  },
  worker: {
    id: "worker",
    label: "打工仔",
    enLabel: "Office Worker",
    tagline: "日常職場・Email 跟進・客戶溝通",
    description:
      "針對日常 Slack / Teams / Email 溝通、向 Boss 匯報、跨組協作與回覆客戶，精簡港式職場冗詞，禮貌又不卑微。",
    defaultAudience: "colleague",
    audiences: [
      { id: "general", label: "一般", enLabel: "General", hint: "通用自然英文" },
      { id: "boss", label: "上司", enLabel: "Boss", hint: "清晰重點、有條理" },
      {
        id: "colleague",
        label: "同事",
        enLabel: "Colleague",
        hint: "友善高效、自然協作",
      },
      { id: "client", label: "客戶", enLabel: "Client", hint: "專業得體、周到有禮" },
      {
        id: "vendor",
        label: "合作夥伴",
        enLabel: "Vendor",
        hint: "明確需求、專業跟進",
      },
      { id: "friend", label: "朋友", enLabel: "Friend", hint: "輕鬆自然" },
    ],
    promptGuidance:
      "The writer is an OFFICE WORKER / WORKING PROFESSIONAL (打工仔) in Hong Kong / APAC. Prioritize clear, natural, modern workplace English (Slack, Teams, email). Eliminate classic Hong Kong office Chinglish and redundant business clichés (e.g., 'please kindly', 'revert back', 'discuss about', 'do the needful', 'I very agree', 'back to office' used unnaturally). Keep tone polite yet confident, never overly submissive.",
    basicExamples: [
      {
        label: "跟進報告 Email",
        audience: "general",
        tone: "natural",
        text: "Hi Amy, please kindly revert back to me before 5pm so we can discuss about the next step. Thx!",
      },
      {
        label: "向 Boss 改期",
        audience: "general",
        tone: "natural",
        text: "Hi Boss, I cannot attend to the meeting tomorrow. I very appreciate your understanding and look forward to hear from you.",
      },
      {
        label: "聯絡客戶修改",
        audience: "general",
        tone: "natural",
        text: "Thanks for your kindly help! We received many feedback and wanna organize the color layout today.",
      },
    ],
    examples: [
      {
        label: "向 Boss 改會議時間",
        audience: "general",
        tone: "formal",
        text: "Hi Boss, 聽日個 meeting 可唔可以 push back 去 3pm? Because I need to finish the client deck first, sorry for the inconvenience.",
      },
      {
        label: "同同事 Follow up",
        audience: "general",
        tone: "natural",
        text: "Hi Amy, 想問下份 report 睇完未？Please kindly revert back to me before 5pm so we can discuss about the next step.",
      },
      {
        label: "回覆客戶查詢",
        audience: "general",
        tone: "formal",
        text: "Thanks for your email. We already receive your feedback and I very appreciate your patience. 我哋會喺星期五前 update 你個最新版本。",
        replyContext:
          "Hi team, just checking if you had a chance to review our latest comments on the Q3 proposal. When can we expect the revised deck?",
      },
    ],
  },
  manager: {
    id: "manager",
    label: "管理層",
    enLabel: "Manager",
    tagline: "高層匯報・團隊回饋・決策協商",
    description:
      "針對 Board / Stakeholder 匯報、跨部門對齊、下屬回饋與策略婉拒，強化 Executive Presence、果斷度與清晰行動呼籲。",
    defaultAudience: "executive",
    audiences: [
      { id: "general", label: "一般", enLabel: "General", hint: "精煉有力表達" },
      {
        id: "executive",
        label: "高層 / Board",
        enLabel: "Executive",
        hint: "結論先行、精準俐落",
      },
      {
        id: "direct-report",
        label: "下屬 / 團隊",
        enLabel: "Team",
        hint: "清晰引導、具同理心",
      },
      {
        id: "cross-team",
        label: "跨部門主管",
        enLabel: "Cross-team",
        hint: "對齊目標、果斷協商",
      },
      {
        id: "client",
        label: "大客 / 夥伴",
        enLabel: "Partner",
        hint: "穩健自信、掌控節奏",
      },
    ],
    promptGuidance:
      "The writer is a MANAGER / EXECUTIVE LEADER (管理層). Prioritize executive presence, crisp active voice, bottom-line-up-front (BLUF) clarity, persuasive framing, and clear ownership/CTAs. Remove weak hedging words ('just', 'actually', 'maybe', 'I think perhaps') unless tactful softening is specifically requested for constructive feedback or diplomatic pushback.",
    basicExamples: [
      {
        label: "高層進度匯報",
        audience: "general",
        tone: "natural",
        text: "Hi all, I just wanted to share an update. I think maybe we need to do a decision on the launch date and emphasize on quality.",
      },
      {
        label: "團隊專案建議",
        audience: "general",
        tone: "natural",
        text: "I suggest you to review the Q3 metrics before Friday. According to my opinion, this plan is more better for our team.",
      },
      {
        label: "跨部門協調",
        audience: "general",
        tone: "natural",
        text: "I concern about the current workload because there are too much tasks in this sprint. Please contact with me to align priorities.",
      },
    ],
    examples: [
      {
        label: "向高層匯報延期風險",
        audience: "general",
        tone: "shorter",
        text: "Hi all, 我覺得個 launch date 可能有啲緊，because engineering team 仲有兩個 blocker 未解決。I think maybe we should push it by one week to make sure quality is okay.",
      },
      {
        label: "俾下屬建設性 Feedback",
        audience: "general",
        tone: "natural",
        text: "Good job on the demo today! 不過 presentation 入面啲數據講得太細，next time 記得先講重點結論，咁 stakeholders 會易跟好多。",
      },
      {
        label: "跨部門禮貌婉拒加需求",
        audience: "general",
        tone: "formal",
        text: "Thanks for raising this request. 我哋呢個 sprint 已經 full 咗，唔可以再塞多一個 feature 入去。Can we review it again in next quarter planning?",
      },
    ],
  },
};

export interface ToneOption {
  id: ToneStyle;
  label: string;
  enLabel: string;
  shortDesc: string;
}

export const TONE_OPTIONS: ToneOption[] = [
  { id: "natural", label: "自然地道", enLabel: "Natural", shortDesc: "保留原意，最順口自然" },
  { id: "shorter", label: "更簡短", enLabel: "Shorter", shortDesc: "去蕪存菁，直奔重點" },
  { id: "formal", label: "正式委婉", enLabel: "Formal", shortDesc: "專業得體、客氣有禮" },
  { id: "casual", label: "輕鬆親切", enLabel: "Casual", shortDesc: "自然友善、無距離感" },
];

export const CATEGORY_META: Record<
  string,
  { label: string; enLabel: string; colorClass: string }
> = {
  chinglish: {
    label: "港式直譯",
    enLabel: "Chinglish",
    colorClass:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60",
  },
  grammar: {
    label: "文法結構",
    enLabel: "Grammar",
    colorClass:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60",
  },
  preposition: {
    label: "介詞搭配",
    enLabel: "Preposition",
    colorClass:
      "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800/60",
  },
  "word-choice": {
    label: "地道用字",
    enLabel: "Word Choice",
    colorClass:
      "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60",
  },
  tone: {
    label: "語氣調整",
    enLabel: "Tone",
    colorClass:
      "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/60",
  },
  conciseness: {
    label: "精簡冗詞",
    enLabel: "Conciseness",
    colorClass:
      "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60",
  },
  translation: {
    label: "中英轉譯",
    enLabel: "Translation",
    colorClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60",
  },
};

export function getAudienceLabel(audience: Audience): string {
  for (const role of Object.values(ROLE_DEFINITIONS)) {
    const found = role.audiences.find((a) => a.id === audience);
    if (found) return found.label;
  }
  return audience;
}

export function getToneLabel(tone: ToneStyle): string {
  const legacy: Partial<Record<ToneStyle, string>> = {
    softer: "正式委婉",
    sharper: "更簡短",
    poetic: "正式委婉",
  };
  return TONE_OPTIONS.find((t) => t.id === tone)?.label ?? legacy[tone] ?? tone;
}
