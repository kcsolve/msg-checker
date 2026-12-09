import {
  Audience,
  ChangeCategory,
  ChangeItem,
  CheckResponse,
  EnglishVariant,
  ExplanationLang,
  ToneStyle,
  UserRole,
  VariantsResponse,
} from "@/types/checky";
import { containsCJK } from "./diff";
import { buildDemoCheckResponse } from "./demo-data";

interface LocalRule {
  regex: RegExp;
  replacement: string | ((...args: string[]) => string);
  category: ChangeCategory;
  patternKey?: string;
  titleHK: string;
  titleTW: string;
  titleEN: string;
  reasonHK: string;
  reasonTW: string;
  reasonEN: string;
  exampleBad?: string;
  exampleGood?: string;
  roles?: UserRole[];
  tones?: ToneStyle[];
}

function pickLang(
  lang: ExplanationLang,
  hk: string,
  tw: string,
  en: string
): string {
  if (lang === "zh-HK") return hk;
  if (lang === "zh-TW") return tw;
  return en;
}

/**
 * Comprehensive built-in Hong Kong / Cantonese Chinglish, grammar, preposition,
 * redundancy, and register rules that work 100% locally with ZERO API key.
 */
const LOCAL_GRAMMAR_AND_CHINGLISH_RULES: LocalRule[] = [
  {
    regex: /\bdiscuss about\b/gi,
    replacement: "discuss",
    category: "preposition",
    patternKey: "discuss-about",
    titleHK: "discuss 後面唔使加 about",
    titleTW: "discuss 後面不需加 about",
    titleEN: "Never use 'about' after 'discuss'",
    reasonHK: "discuss 本身已經包含「關於」嘅意思，直接加名詞就得。",
    reasonTW: "discuss 為及物動詞，直接接名詞受詞即可，不需加 about。",
    reasonEN: "'discuss' is transitive and does not take 'about'.",
    exampleBad: "Let's discuss about the budget tomorrow.",
    exampleGood: "Let's discuss the budget tomorrow.",
  },
  {
    regex: /\b(emphasize|emphasise|stress) on\b/gi,
    replacement: "$1",
    category: "preposition",
    patternKey: "emphasize-on",
    titleHK: "emphasize / stress 動詞後面唔使加 on",
    titleTW: "emphasize / stress 作為動詞後面不加 on",
    titleEN: "Omit 'on' after the verb 'emphasize' or 'stress'",
    reasonHK: "作動詞用時直接加重點事項（emphasize the importance），唔使加 on。",
    reasonTW: "作為動詞時為及物動詞，直接接受詞，不需加 on。",
    reasonEN: "Use 'emphasize/stress something' directly without 'on'.",
    exampleBad: "We should emphasize on user experience.",
    exampleGood: "We should emphasize user experience.",
  },
  {
    regex: /\bmention about\b/gi,
    replacement: "mention",
    category: "preposition",
    patternKey: "mention-about",
    titleHK: "mention 後面唔使加 about",
    titleTW: "mention 後面不需加 about",
    titleEN: "Omit 'about' after 'mention'",
    reasonHK: "mention 係及物動詞，直接講 mention the issue 就最自然。",
    reasonTW: "mention 為及物動詞，直接接受詞即可。",
    reasonEN: "'mention' takes a direct object without 'about'.",
    exampleBad: "He mentioned about the delay in the meeting.",
    exampleGood: "He mentioned the delay in the meeting.",
  },
  {
    regex: /\bcontact with (me|us|him|her|them|you|the team)\b/gi,
    replacement: "contact $1",
    category: "preposition",
    patternKey: "contact-with",
    titleHK: "contact 作動詞時唔使加 with",
    titleTW: "contact 當動詞使用時不加 with",
    titleEN: "Omit 'with' after the verb 'contact'",
    reasonHK: "想講「聯絡我」直接用 contact me，唔好受中文「同⋯⋯聯絡」影響加 with。",
    reasonTW: "contact 為及物動詞，直接用 contact me 即可。",
    reasonEN: "Use 'contact someone' directly without 'with'.",
    exampleBad: "Please contact with me if you have questions.",
    exampleGood: "Please contact me if you have questions.",
  },
  {
    regex: /\battend to (the |this |our |tomorrow's )?(meeting|class|lecture|workshop|seminar|interview)\b/gi,
    replacement: "attend $1$2",
    category: "preposition",
    patternKey: "attend-to-meeting",
    titleHK: "「出席會議／上堂」用 attend，唔係 attend to",
    titleTW: "「出席會議／課程」用 attend，不加 to",
    titleEN: "Use 'attend' (not 'attend to') for meetings and classes",
    reasonHK: "attend to 係「處理／照顧」，出席會議或上堂直接用 attend the meeting。",
    reasonTW: "attend to 表示「處理」，出席場合應直接用 attend。",
    reasonEN: "'attend to' means deal with; use 'attend' for being present at an event.",
    exampleBad: "I cannot attend to the meeting tomorrow.",
    exampleGood: "I cannot attend the meeting tomorrow.",
  },
  {
    regex: /\bplease kindly\b/gi,
    replacement: "please",
    category: "conciseness",
    patternKey: "please-kindly",
    titleHK: "please 同 kindly 唔好一齊用",
    titleTW: "避免同時使用 please 與 kindly",
    titleEN: "Avoid the redundant phrase 'please kindly'",
    reasonHK: "please 同 kindly 語氣重複（經典港式商務冗詞），用一個就夠自然禮貌。",
    reasonTW: "please 與 kindly 語意重疊，保留其中一個即可。",
    reasonEN: "'please kindly' is redundant; use 'please' or 'could you' alone.",
    exampleBad: "Please kindly check the attached document.",
    exampleGood: "Please check the attached document.",
  },
  {
    regex: /\bkindly note that\b/gi,
    replacement: "please note that",
    category: "word-choice",
    patternKey: "kindly-note",
    titleHK: "用 please note that 比 kindly note that 更自然",
    titleTW: "使用 please note that 比 kindly note that 更自然",
    titleEN: "Prefer 'please note that' over 'kindly note that'",
    reasonHK: "現代母語職場較少用 kindly note，改用 please note 更自然唔老套。",
    reasonTW: "現代商務英文慣用 please note，較不生硬。",
    reasonEN: "'please note that' sounds more modern and natural than 'kindly note'.",
    exampleBad: "Kindly note that the deadline has changed.",
    exampleGood: "Please note that the deadline has changed.",
  },
  {
    regex: /\brevert back\b/gi,
    replacement: "get back",
    category: "chinglish",
    patternKey: "revert-back",
    titleHK: "revert 唔等於「回覆」，亦唔使加 back",
    titleTW: "revert 不等於「回覆」，且不加 back",
    titleEN: "Use 'get back to me' instead of 'revert back'",
    reasonHK: "標準英文 revert 係「回復原狀」，想講「覆我」用 get back to me 最地道。",
    reasonTW: "revert 意為回復原狀，表達回覆請用 get back to me 或 reply。",
    reasonEN: "'revert' means return to a previous state; use 'get back to me' or 'reply'.",
    exampleBad: "Please revert back to me by Friday.",
    exampleGood: "Please get back to me by Friday.",
  },
  {
    regex: /\b(reply|return) back\b/gi,
    replacement: "$1",
    category: "conciseness",
    patternKey: "reply-return-back",
    titleHK: "reply / return 已經有「回」嘅意思，唔使加 back",
    titleTW: "reply / return 已包含「回」之意，不需加 back",
    titleEN: "Omit redundant 'back' after 'reply' or 'return'",
    reasonHK: "reply 同 return 本身已經包含「返／回」，加 back 屬於重複用詞。",
    reasonTW: "reply 與 return 皆隱含返回之意，不需再接 back。",
    reasonEN: "'reply' and 'return' already mean 'back', so drop the extra 'back'.",
    exampleBad: "I will reply back to you soon.",
    exampleGood: "I will reply to you soon.",
  },
  {
    regex: /\brepeat again\b/gi,
    replacement: "repeat",
    category: "conciseness",
    patternKey: "repeat-again",
    titleHK: "repeat 唔使再加 again",
    titleTW: "repeat 不需再加 again",
    titleEN: "Omit 'again' after 'repeat'",
    reasonHK: "repeat 已經係「再做一次」，加 again 語意重複。",
    reasonTW: "repeat 本身即為重複，不需再加 again。",
    reasonEN: "'repeat' already means 'say/do again'.",
    exampleBad: "Could you repeat that again?",
    exampleGood: "Could you repeat that?",
  },
  {
    regex: /\bvery (like|appreciate|agree|enjoy|hope|miss|recommend)\b/gi,
    replacement: "really $1",
    category: "grammar",
    patternKey: "very-plus-verb",
    titleHK: "唔好用 very 直接修飾動詞（如 very like / very appreciate）",
    titleTW: "不要用 very 直接修飾動詞",
    titleEN: "Use 'really' (not 'very') before verbs",
    reasonHK: "英文 very 係修飾形容詞／副詞，修飾 like / appreciate 等動詞要用 really。",
    reasonTW: "very 修飾形容詞或副詞，動詞前應使用 really 或 greatly。",
    reasonEN: "Modify verbs like 'like' or 'appreciate' with 'really', not 'very'.",
    exampleBad: "I very appreciate your support.",
    exampleGood: "I really appreciate your support.",
  },
  {
    regex: /\bmore (better|easier|faster|cheaper|clearer|simpler|stronger|harder)\b/gi,
    replacement: "$1",
    category: "grammar",
    patternKey: "double-comparative",
    titleHK: "比較級（better / easier）前面唔好再加 more",
    titleTW: "比較級前不可再加 more",
    titleEN: "Avoid double comparatives like 'more better'",
    reasonHK: "better / easier 本身已經係比較級，加多一個 more 屬於重複比較級錯誤（想加強語氣可用 much better）。",
    reasonTW: "better / easier 已是比較級，不可疊加 more（加強程度請用 much）。",
    reasonEN: "Drop 'more' before comparative adjectives (or use 'much better').",
    exampleBad: "This version is more better than the old one.",
    exampleGood: "This version is much better than the old one.",
  },
  {
    regex: /\b(can|could|will|would) able to\b/gi,
    replacement: "$1",
    category: "grammar",
    patternKey: "can-able-to",
    titleHK: "can 同 able to 唔可以疊用",
    titleTW: "can 與 able to 不可同時使用",
    titleEN: "Do not combine 'can' and 'able to'",
    reasonHK: "can 同 be able to 意思重複，留返 can 或者改用 will be able to。",
    reasonTW: "can 與 be able to 語意重複，擇一使用即可。",
    reasonEN: "'can' and 'able to' overlap — use 'can' or 'will be able to'.",
    exampleBad: "I hope I can able to join the call.",
    exampleGood: "I hope I can join the call.",
  },
  {
    regex: /\blook(ing)? forward to (see|hear|meet|work|receive|speak|talk)\b/gi,
    replacement: (_m, ing, verb) => {
      const gerundMap: Record<string, string> = {
        see: "seeing",
        hear: "hearing",
        meet: "meeting",
        work: "working",
        receive: "receiving",
        speak: "speaking",
        talk: "talking",
      };
      return `look${ing || ""} forward to ${gerundMap[verb.toLowerCase()] || verb + "ing"}`;
    },
    category: "grammar",
    patternKey: "look-forward-to-ving",
    titleHK: "look forward to 後面要接 V-ing（動名詞）",
    titleTW: "look forward to 後面須接 V-ing",
    titleEN: "Use verb + -ing after 'look forward to'",
    reasonHK: "呢度嘅 to 係介詞而唔係不定詞，所以後面動詞要加 -ing（如 hearing / seeing）。",
    reasonTW: "此處的 to 為介系詞，後方動詞須改為動名詞（V-ing）。",
    reasonEN: "'to' in 'look forward to' is a preposition, so follow it with a gerund (-ing).",
    exampleBad: "I look forward to hear from you soon.",
    exampleGood: "I look forward to hearing from you soon.",
  },
  {
    regex: /\bsuggest you to\b/gi,
    replacement: "suggest that you",
    category: "grammar",
    patternKey: "suggest-you-to",
    titleHK: "英文無 'suggest someone to do' 嘅講法",
    titleTW: "suggest 不可接 someone to do",
    titleEN: "Avoid 'suggest you to' — use 'suggest that you'",
    reasonHK: "suggest 後面唔可以接人再加 to V，要改用 suggest that you + 原形動詞 或 suggest + V-ing。",
    reasonTW: "suggest 後不接人稱 + to V，應改為 suggest that you + 原形動詞。",
    reasonEN: "Use 'suggest that you [verb]' or 'suggest [verb]-ing' instead of 'suggest you to'.",
    exampleBad: "I suggest you to double-check the figures.",
    exampleGood: "I suggest that you double-check the figures.",
  },
  {
    regex: /\b(do|did|doing|make|made) a mistake\b/gi,
    replacement: (m) => m.replace(/^do\b/i, "make").replace(/^did\b/i, "made").replace(/^doing\b/i, "making"),
    category: "word-choice",
    patternKey: "make-a-mistake",
    titleHK: "「犯錯」固定搭配係 make a mistake，唔係 do a mistake",
    titleTW: "「犯錯」固定搭配為 make a mistake",
    titleEN: "Use 'make a mistake' (not 'do a mistake')",
    reasonHK: "英文習慣搭配係 make a mistake / make a decision，唔好用 do。",
    reasonTW: "英文固定搭配為 make a mistake，而非 do a mistake。",
    reasonEN: "The natural collocation is 'make a mistake', not 'do a mistake'.",
    exampleBad: "Sorry, I did a mistake in the spreadsheet.",
    exampleGood: "Sorry, I made a mistake in the spreadsheet.",
  },
  {
    regex: /\b(do|did|doing) a decision\b/gi,
    replacement: (m) => m.replace(/^do\b/i, "make").replace(/^did\b/i, "made").replace(/^doing\b/i, "making"),
    category: "word-choice",
    patternKey: "make-a-decision",
    titleHK: "「作決定」固定搭配係 make a decision",
    titleTW: "「作決定」固定搭配為 make a decision",
    titleEN: "Use 'make a decision' (not 'do a decision')",
    reasonHK: "「做決定」係中文直譯，地道英文要用 make a decision。",
    reasonTW: "英文固定搭配為 make a decision。",
    reasonEN: "Say 'make a decision' rather than 'do a decision'.",
    exampleBad: "We need to do a decision by Friday.",
    exampleGood: "We need to make a decision by Friday.",
  },
  {
    regex: /\b(open|close) the (light|lights|air conditioner|ac|tv|computer|fan)\b/gi,
    replacement: (_m, verb, obj) =>
      `${verb.toLowerCase() === "open" ? "turn on" : "turn off"} the ${obj}`,
    category: "chinglish",
    patternKey: "turn-on-off-appliance",
    titleHK: "開關電器用 turn on / turn off，唔係 open / close",
    titleTW: "開關電器使用 turn on / turn off",
    titleEN: "Use 'turn on / turn off' for lights and electronics",
    reasonHK: "廣東話講「開燈／閂冷氣」，但英文電器要用 turn on / turn off。",
    reasonTW: "電器與燈光的開關英文固定用 turn on / turn off。",
    reasonEN: "For lights and devices, use 'turn on' / 'turn off' instead of 'open' / 'close'.",
    exampleBad: "Please close the light before leaving the office.",
    exampleGood: "Please turn off the light before leaving the office.",
  },
  {
    regex: /\bmany (information|advice|feedback|convenience|equipment|homework|research|progress|work)\b/gi,
    replacement: "a lot of $1",
    category: "grammar",
    patternKey: "uncountable-many",
    titleHK: "不可數名詞（information / feedback / convenience 等）唔用 many",
    titleTW: "不可數名詞前不可用 many",
    titleEN: "Do not use 'many' with uncountable nouns",
    reasonHK: "information、feedback、advice、convenience 等係不可數名詞，唔可以用 many，改用 a lot of / much / great。",
    reasonTW: "此類名詞為不可數名詞，應改用 a lot of 或 much。",
    reasonEN: "Uncountable nouns take 'a lot of' or 'much', never 'many'.",
    exampleBad: "Thanks for giving me many useful feedback.",
    exampleGood: "Thanks for giving me a lot of useful feedback.",
  },
  {
    regex: /\btoo much (people|students|emails|tasks|meetings|questions|items|friends)\b/gi,
    replacement: "too many $1",
    category: "grammar",
    patternKey: "too-many-countable",
    titleHK: "可數複數名詞用 too many，唔係 too much",
    titleTW: "可數複數名詞前使用 too many",
    titleEN: "Use 'too many' before countable plural nouns",
    reasonHK: "people / emails / tasks 係可數複數名詞，要用 too many。",
    reasonTW: "可數複數名詞應搭配 too many 而非 too much。",
    reasonEN: "Use 'too many' with countable plurals like 'people' or 'emails'.",
    exampleBad: "There are too much meetings this week.",
    exampleGood: "There are too many meetings this week.",
  },
  {
    regex: /\baccording to my opinion\b/gi,
    replacement: "in my opinion",
    category: "chinglish",
    patternKey: "in-my-opinion",
    titleHK: "「以我嘅意見」係 in my opinion，唔係 according to my opinion",
    titleTW: "表達個人看法用 in my opinion",
    titleEN: "Use 'in my opinion' (not 'according to my opinion')",
    reasonHK: "according to 通常用嚟引用其他人或報告，講自己意見要用 in my opinion。",
    reasonTW: "according to 用於引用他人或資料來源，表達己見請用 in my opinion。",
    reasonEN: "Use 'according to' for external sources; say 'in my opinion' for your own view.",
    exampleBad: "According to my opinion, we should launch next week.",
    exampleGood: "In my opinion, we should launch next week.",
  },
  {
    regex: /\bin the other hand\b/gi,
    replacement: "on the other hand",
    category: "preposition",
    patternKey: "on-the-other-hand",
    titleHK: "「另一方面」固定寫法係 on the other hand",
    titleTW: "「另一方面」固定寫法為 on the other hand",
    titleEN: "Use 'on the other hand' (not 'in the other hand')",
    reasonHK: "慣用語固定配介詞 on（on the other hand）。",
    reasonTW: "固定慣用語搭配介系詞 on。",
    reasonEN: "The idiom is always 'on the other hand'.",
    exampleBad: "In the other hand, the cost is much lower.",
    exampleGood: "On the other hand, the cost is much lower.",
  },
  {
    regex: /\b(I|We) concern about\b/gi,
    replacement: (_m, subj) =>
      `${subj} ${subj.toLowerCase() === "i" ? "am" : "are"} concerned about`,
    category: "grammar",
    patternKey: "be-concerned-about",
    titleHK: "「擔心／關注」要用 be concerned about",
    titleTW: "表達「擔心／關注」使用 be concerned about",
    titleEN: "Use 'be concerned about' (not 'concern about')",
    reasonHK: "表達「我擔心⋯⋯」要用形容詞態 I am concerned about，唔好直接寫 I concern about。",
    reasonTW: "表達擔心時應使用 be concerned about。",
    reasonEN: "Say 'I am concerned about...' rather than 'I concern about...'.",
    exampleBad: "I concern about the project timeline.",
    exampleGood: "I am concerned about the project timeline.",
  },
  {
    regex: /\bhi boss\b/gi,
    replacement: "Hi [Name]",
    category: "chinglish",
    patternKey: "hi-boss-salutation",
    titleHK: "英文職場唔好叫 'Hi Boss'，直接稱呼英文名",
    titleTW: "英文職場不直稱 'Hi Boss'，直接叫名字最自然",
    titleEN: "Avoid 'Hi Boss' — use your manager's first name",
    reasonHK: "英文職場直接叫上司英文名最自然禮貌，講 'Hi Boss' 聽落好港式同生硬。",
    reasonTW: "英文職場慣用名字稱呼主管，'Hi Boss' 較不自然。",
    reasonEN: "Native English workplaces use first names rather than 'Hi Boss'.",
    exampleBad: "Hi Boss, can we reschedule our 1-on-1?",
    exampleGood: "Hi Alex, could we reschedule our 1-on-1?",
  },
  {
    regex: /\bthanks for your kindly\b/gi,
    replacement: "thank you for your kind",
    category: "grammar",
    patternKey: "kind-vs-kindly",
    titleHK: "名詞前面用形容詞 kind，唔係副詞 kindly",
    titleTW: "名詞前使用形容詞 kind，而非副詞 kindly",
    titleEN: "Use adjective 'kind' (not adverb 'kindly') before a noun",
    reasonHK: "help / support / reminder 係名詞，前面要配形容詞 kind（your kind help）。",
    reasonTW: "修飾名詞應使用形容詞 kind。",
    reasonEN: "Before nouns like 'help' or 'support', use the adjective 'kind'.",
    exampleBad: "Thanks for your kindly help!",
    exampleGood: "Thank you for your kind help!",
  },
  {
    regex: /\balthough\b([^.!?\n]+?),?\s+\bbut\b\s+/gi,
    replacement: "Although$1, ",
    category: "grammar",
    patternKey: "although-but",
    titleHK: "Although 同 but 唔可以同時出現喺同一句",
    titleTW: "Although 與 but 不可同時出現於同一句",
    titleEN: "Never pair 'although' with 'but'",
    reasonHK: "中文會講「雖然⋯⋯但係⋯⋯」，但英文入面 although 同 but 只可以留一個。",
    reasonTW: "英文連接詞不可重複，使用 although 時須省略 but。",
    reasonEN: "In English, omit 'but' when the clause starts with 'although'.",
    exampleBad: "Although it was raining, but we still went out.",
    exampleGood: "Although it was raining, we still went out.",
  },
  {
    regex: /\bbecause\b([^.!?\n]+?),?\s+\bso\b\s+/gi,
    replacement: "Because$1, ",
    category: "grammar",
    patternKey: "because-so",
    titleHK: "Because 同 so 唔可以同時出現喺同一句",
    titleTW: "Because 與 so 不可同時出現於同一句",
    titleEN: "Never pair 'because' with 'so'",
    reasonHK: "同「雖然⋯⋯但係」一樣，「因為⋯⋯所以」喺英文只可以用 because 或者 so 其中一個。",
    reasonTW: "英文中 because 與 so 只能擇一使用。",
    reasonEN: "Use either 'because' or 'so' — never both in the same sentence.",
    exampleBad: "Because I was sick, so I stayed at home.",
    exampleGood: "Because I was sick, I stayed at home.",
  },
  {
    regex: /\bi think maybe\b/gi,
    replacement: "I recommend",
    category: "tone",
    patternKey: "hedging-i-think-maybe",
    titleHK: "避免疊用猶豫字眼（I think maybe）",
    titleTW: "避免疊用猶豫措辭（I think maybe）",
    titleEN: "Replace hesitant hedging ('I think maybe') with confident phrasing",
    reasonHK: "疊用 I think maybe 會顯得冇信心，職場或管理匯報用 I recommend / I suggest 更有說服力。",
    reasonTW: "疊用猶豫詞會削弱說服力，改用 I recommend 更具專業度。",
    reasonEN: "Stacked hedges weaken your message; 'I recommend' sounds clearer and more confident.",
    exampleBad: "I think maybe we should postpone the release.",
    exampleGood: "I recommend postponing the release.",
    roles: ["manager", "worker"],
  },
  {
    regex: /\b(pls|plz)\b/gi,
    replacement: "please",
    category: "tone",
    patternKey: "text-slang-pls",
    titleHK: "正式或職場訊息寫全寫 please，避免用 pls",
    titleTW: "正式場合避免縮寫 pls，請拼寫完整 please",
    titleEN: "Spell out 'please' instead of 'pls'",
    reasonHK: "pls 屬於聊天縮寫，喺 Email 或對上司／教授使用會顯得太隨便。",
    reasonTW: "pls 過於口語簡略，正式溝通宜拼寫完整 please。",
    reasonEN: "Use the full word 'please' for a cleaner, more professional tone.",
  },
  {
    regex: /\bthx\b/gi,
    replacement: "thanks",
    category: "tone",
    titleHK: "用 thanks / thank you 取代縮寫 thx",
    titleTW: "使用 thanks 或 thank you 取代縮寫 thx",
    titleEN: "Spell out 'thanks' instead of 'thx'",
    reasonHK: "寫完整 thanks 或 thank you 會顯得更有誠意同專業。",
    reasonTW: "拼寫完整單字更能展現禮貌與專業度。",
    reasonEN: "Spelling out 'thanks' reads much more politely than 'thx'.",
  },
  {
    regex: /\b(wanna)\b/gi,
    replacement: "want to",
    category: "tone",
    titleHK: "書寫時將口語縮寫 wanna 改為 want to",
    titleTW: "書寫時將口語縮寫 wanna 改為 want to",
    titleEN: "Use 'want to' instead of spoken slang 'wanna'",
    reasonHK: "wanna 屬於非常口語嘅拼法，書寫 Email 或功課應該用 want to / would like to。",
    reasonTW: "wanna 過於口語，正式書寫應改用 want to。",
    reasonEN: "Replace casual 'wanna' with 'want to' in written communication.",
    tones: ["natural", "formal", "softer", "sharper", "shorter", "poetic"],
  },
  {
    regex: /\b(gonna)\b/gi,
    replacement: "going to",
    category: "tone",
    titleHK: "書寫時將口語縮寫 gonna 改為 going to",
    titleTW: "書寫時將 gonna 改為 going to",
    titleEN: "Use 'going to' instead of 'gonna'",
    reasonHK: "gonna 適合朋友閒聊，職場或學術寫作改用 going to 更得體。",
    reasonTW: "書面語宜改用 going to。",
    reasonEN: "Replace informal 'gonna' with 'going to'.",
    tones: ["natural", "formal", "softer", "sharper", "shorter", "poetic"],
  },
];

/**
 * Common Hong Kong Cantonese/Chinese mixed-draft phrase replacements
 * for the zero-API-key Basic Edition.
 */
const CANTONESE_MIXED_REPLACEMENTS: Array<{
  regex: RegExp;
  replacement: string;
  originalLabel: string;
  reasonHK: string;
  reasonTW: string;
  reasonEN: string;
}> = [
  {
    regex: /聽日個\s*meeting/gi,
    replacement: "tomorrow's meeting",
    originalLabel: "聽日個 meeting",
    reasonHK: "將廣東話時間＋名詞轉為自然所有格 tomorrow's meeting。",
    reasonTW: "將混打詞組轉換為自然所有格 tomorrow's meeting。",
    reasonEN: "Translated mixed phrase into natural possessive 'tomorrow's meeting'.",
  },
  {
    regex: /可唔可以/g,
    replacement: "could we",
    originalLabel: "可唔可以",
    reasonHK: "用 could we / would it be possible to 提出請求更有禮貌。",
    reasonTW: "使用 could we 表達請求更自然委婉。",
    reasonEN: "Translated '可唔可以' into a polite English request.",
  },
  {
    regex: /唔好意思/g,
    replacement: "sorry",
    originalLabel: "唔好意思",
    reasonHK: "轉譯為自然道歉／客氣開頭。",
    reasonTW: "轉譯為自然的致歉用語。",
    reasonEN: "Translated Cantonese polite apology.",
  },
  {
    regex: /幫手睇睇/g,
    replacement: "help take a look at",
    originalLabel: "幫手睇睇",
    reasonHK: "「幫手睇睇」地道英文係 help take a look at / review。",
    reasonTW: "轉換為地道片語 help take a look at。",
    reasonEN: "Translated into idiomatic 'help take a look at'.",
  },
  {
    regex: /跟進下/g,
    replacement: "follow up on",
    originalLabel: "跟進下",
    reasonHK: "職場「跟進」固定用 follow up on。",
    reasonTW: "職場「跟進」慣用片語為 follow up on。",
    reasonEN: "Translated into standard workplace phrasal verb 'follow up on'.",
  },
  {
    regex: /份\s*report/gi,
    replacement: "the report",
    originalLabel: "份 report",
    reasonHK: "英文唔使量詞，補返定冠詞 the report。",
    reasonTW: "英文不需中文量詞，加上定冠詞 the report。",
    reasonEN: "Replaced Chinese classifier with definite article 'the report'.",
  },
  {
    regex: /聽日/g,
    replacement: "tomorrow",
    originalLabel: "聽日",
    reasonHK: "轉譯為英文時間詞 tomorrow。",
    reasonTW: "轉譯為 tomorrow。",
    reasonEN: "Translated '聽日' to 'tomorrow'.",
  },
  {
    regex: /今日/g,
    replacement: "today",
    originalLabel: "今日",
    reasonHK: "轉譯為 today。",
    reasonTW: "轉譯為 today。",
    reasonEN: "Translated '今日' to 'today'.",
  },
  {
    regex: /尋日|琴日/g,
    replacement: "yesterday",
    originalLabel: "尋日",
    reasonHK: "轉譯為 yesterday。",
    reasonTW: "轉譯為 yesterday。",
    reasonEN: "Translated to 'yesterday'.",
  },
  {
    regex: /盡快/g,
    replacement: "as soon as possible",
    originalLabel: "盡快",
    reasonHK: "轉譯為 as soon as possible。",
    reasonTW: "轉譯為 as soon as possible。",
    reasonEN: "Translated to 'as soon as possible'.",
  },
];

const UK_US_SPELLING_PAIRS: Array<[string, string]> = [
  ["colour", "color"],
  ["favour", "favor"],
  ["behaviour", "behavior"],
  ["organise", "organize"],
  ["finalise", "finalize"],
  ["prioritise", "prioritize"],
  ["apologise", "apologize"],
  ["analyse", "analyze"],
  ["centre", "center"],
  ["programme", "program"],
];

function applySpellingVariant(
  text: string,
  variant: EnglishVariant,
  lang: ExplanationLang,
  changes: ChangeItem[]
): string {
  let out = text;
  for (const [uk, us] of UK_US_SPELLING_PAIRS) {
    const source = variant === "UK" ? us : uk;
    const target = variant === "UK" ? uk : us;
    const regex = new RegExp(`\\b${source}\\b`, "gi");
    if (regex.test(out)) {
      out = out.replace(regex, (m) =>
        m[0] === m[0].toUpperCase()
          ? target[0].toUpperCase() + target.slice(1)
          : target
      );
      changes.push({
        original: source,
        improved: target,
        reason: pickLang(
          lang,
          `已按你的拼寫偏好調整為 ${variant === "UK" ? "英式（香港常用）" : "美式"} 拼法。`,
          `已依你的設定調整為 ${variant === "UK" ? "英式" : "美式"} 拼寫。`,
          `Adjusted spelling to match your ${variant} English preference.`
        ),
        category: "word-choice",
      });
    }
  }
  return out;
}

function applyRoleAndTonePolish(params: {
  text: string;
  role: UserRole;
  audience: Audience;
  tone: ToneStyle;
  lang: ExplanationLang;
  changes: ChangeItem[];
}): string {
  let out = params.text;

  // Student addressing professor
  if (
    params.role === "student" &&
    params.audience === "professor" &&
    /^hi prof\b/i.test(out)
  ) {
    out = out.replace(/^hi prof\b/i, "Dear Professor");
    params.changes.push({
      original: "Hi Prof",
      improved: "Dear Professor",
      reason: pickLang(
        params.lang,
        "學生寫 Email 畀教授用 Dear Professor 比 Hi Prof 更有禮得體。",
        "學生寫信給教授時，使用 Dear Professor 較為尊重得體。",
        "'Dear Professor' is more respectful when writing to a professor."
      ),
      category: "tone",
      patternKey: "student-email-greeting",
      patternTitle: pickLang(
        params.lang,
        "寫 Email 畀教授用 Dear Professor 更得體",
        "寄信給教授宜用 Dear Professor",
        "Use 'Dear Professor' when emailing faculty"
      ),
      exampleBad: "Hi Prof, could I ask a question about the essay?",
      exampleGood: "Dear Professor, may I ask a question about the essay?",
    });
  }

  // Manager / Sharper tone: strip weak hedging fillers
  if (params.role === "manager" || params.tone === "sharper") {
    if (/\bI just wanted to\b/i.test(out)) {
      out = out.replace(/\bI just wanted to\b/gi, "I would like to");
      params.changes.push({
        original: "I just wanted to",
        improved: "I would like to",
        reason: pickLang(
          params.lang,
          "刪去弱化字眼 just，令管理層／果斷語氣更有份量。",
          "移除弱化語氣的 just，使表達更具自信與份量。",
          "Dropping 'just' gives your statement stronger executive presence."
        ),
        category: "tone",
      });
    }
    if (/\bmake sure quality is okay\b/i.test(out)) {
      out = out.replace(/\bmake sure quality is okay\b/gi, "protect release quality");
      params.changes.push({
        original: "make sure quality is okay",
        improved: "protect release quality",
        reason: pickLang(
          params.lang,
          "用 protect release quality 取代口語化嘅 quality is okay，更切合管理層匯報。",
          "使用 protect release quality 更符合高階商務表達。",
          "'protect release quality' is sharper and more executive."
        ),
        category: "word-choice",
      });
    }
  }

  // Shorter tone: trim verbose business openings
  if (params.tone === "shorter") {
    const conciseSwaps: Array<[RegExp, string, string]> = [
      [/\bI am writing to let you know that\s+/gi, "", "I am writing to let you know that"],
      [/\bin order to\b/gi, "to", "in order to"],
      [/\bat this point in time\b/gi, "now", "at this point in time"],
      [/\bdue to the fact that\b/gi, "because", "due to the fact that"],
      [/\bthank you very much for your understanding\b/gi, "Thanks for understanding", "thank you very much for your understanding"],
    ];
    for (const [re, rep, origLabel] of conciseSwaps) {
      if (re.test(out)) {
        out = out.replace(re, rep);
        params.changes.push({
          original: origLabel,
          improved: rep || "(刪去冗長開頭)",
          reason: pickLang(
            params.lang,
            "精簡冗長字組，直奔主題更易讀。",
            "精簡冗詞，讓重點更明確。",
            "Trimmed wordy phrasing to make your message tighter."
          ),
          category: "conciseness",
        });
      }
    }
  }

  // Softer / Formal tone: upgrade blunt "Can you (please)" -> "Could you please"
  if (
    (params.tone === "softer" || params.tone === "formal") &&
    /\bCan you(?:\s+please)?\b/.test(out)
  ) {
    out = out.replace(/\bCan you(?:\s+please)?\b/g, "Could you please");
    params.changes.push({
      original: "Can you",
      improved: "Could you please",
      reason: pickLang(
        params.lang,
        "用 Could you please 取代直接嘅 Can you，語氣柔和客氣好多。",
        "改用 Could you please 使請求語氣更委婉有禮。",
        "'Could you please' softens a direct request politely."
      ),
      category: "tone",
    });
  }

  // Formal tone: expand common contractions
  if (params.tone === "formal") {
    const contractions: Array<[RegExp, string]> = [
      [/\bcan't\b/g, "cannot"],
      [/\bwon't\b/g, "will not"],
      [/\bdon't\b/g, "do not"],
      [/\bI'm\b/g, "I am"],
      [/\bI'll\b/g, "I will"],
      [/\bI've\b/g, "I have"],
    ];
    let expandedAny = false;
    for (const [re, rep] of contractions) {
      if (re.test(out)) {
        out = out.replace(re, rep);
        expandedAny = true;
      }
    }
    if (expandedAny) {
      params.changes.push({
        original: "縮寫（I'm / can't 等）",
        improved: "完整寫法（I am / cannot 等）",
        reason: pickLang(
          params.lang,
          "正式場合展開縮寫會顯得更嚴謹專業。",
          "正式書寫展開縮寫更顯專業嚴謹。",
          "Expanded contractions for a cleaner formal register."
        ),
        category: "tone",
      });
    }
  }

  // Clean up spacing & leading capitalization
  out = out.replace(/\s{2,}/g, " ").trim();
  if (out.length > 0 && /^[a-z]/.test(out)) {
    out = out[0].toUpperCase() + out.slice(1);
  }

  return out;
}

interface LTMatch {
  message: string;
  shortMessage?: string;
  offset: number;
  length: number;
  replacements: Array<{ value: string }>;
  rule?: {
    id?: string;
    category?: { id?: string; name?: string };
  };
}

function mapLTCategory(catId?: string): ChangeCategory {
  const id = (catId || "").toUpperCase();
  if (id.includes("TYPO") || id.includes("GRAMMAR") || id.includes("AGREEMENT")) {
    return "grammar";
  }
  if (id.includes("REDUNDANCY") || id.includes("STYLE")) {
    return "conciseness";
  }
  return "word-choice";
}

function localizeLTReason(
  match: LTMatch,
  original: string,
  improved: string,
  lang: ExplanationLang
): string {
  if (lang === "en") {
    return match.shortMessage || match.message;
  }
  const cat = (match.rule?.category?.id || "").toUpperCase();
  const baseMsg = match.shortMessage || match.message;
  if (cat.includes("TYPO")) {
    return lang === "zh-HK"
      ? `串字可能有誤，建議改為「${improved}」（${baseMsg}）。`
      : `拼字可能有誤，建議修正為「${improved}」（${baseMsg}）。`;
  }
  if (cat.includes("GRAMMAR")) {
    return lang === "zh-HK"
      ? `文法修正：「${original}」改為「${improved}」（${baseMsg}）。`
      : `文法建議：將「${original}」改為「${improved}」（${baseMsg}）。`;
  }
  return lang === "zh-HK"
    ? `建議改用「${improved}」更自然準確（${baseMsg}）。`
    : `建議改寫為「${improved}」更自然準確（${baseMsg}）。`;
}

/**
 * Calls the official free LanguageTool public API (no API key needed)
 * with a strict timeout so offline/rate-limited environments gracefully fall back
 * to our local rule engine.
 */
async function enhanceWithFreeLanguageTool(params: {
  text: string;
  englishVariant: EnglishVariant;
  lang: ExplanationLang;
}): Promise<{ text: string; changes: ChangeItem[]; usedLT: boolean }> {
  // Skip calling LanguageTool if text is predominantly CJK
  const cjkChars = (params.text.match(/[\u3400-\u9FFF]/g) || []).length;
  if (cjkChars > params.text.length * 0.4) {
    return { text: params.text, changes: [], usedLT: false };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const form = new URLSearchParams();
    form.set("text", params.text);
    form.set("language", params.englishVariant === "UK" ? "en-GB" : "en-US");
    form.set("disabledRules", "WHITESPACE_RULE");

    const res = await fetch("https://api.languagetool.org/v2/check", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: form.toString(),
      signal: controller.signal,
    });

    if (!res.ok) {
      return { text: params.text, changes: [], usedLT: false };
    }

    const data = (await res.json()) as { matches?: LTMatch[] };
    const matches = (data.matches || [])
      .filter(
        (m) =>
          m.replacements &&
          m.replacements.length > 0 &&
          m.length > 0 &&
          m.offset >= 0
      )
      // Sort descending by offset so replacements don't shift earlier indices
      .sort((a, b) => b.offset - a.offset);

    let updated = params.text;
    const changes: ChangeItem[] = [];
    let lastStart = Number.POSITIVE_INFINITY;

    for (const m of matches.slice(0, 8)) {
      if (m.offset + m.length > lastStart) continue; // avoid overlapping edits
      const original = updated.slice(m.offset, m.offset + m.length);
      const improved = m.replacements[0].value;
      if (!improved || original === improved) continue;
      // Do not overwrite placeholder like [Name]
      if (original.includes("[") || original.includes("]")) continue;

      updated =
        updated.slice(0, m.offset) + improved + updated.slice(m.offset + m.length);
      lastStart = m.offset;

      changes.unshift({
        original,
        improved,
        reason: localizeLTReason(m, original, improved, params.lang),
        category: mapLTCategory(m.rule?.category?.id),
        patternKey: m.rule?.id
          ? `lt-${m.rule.id.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 36)}`
          : undefined,
        patternTitle:
          m.shortMessage || `${original} → ${improved}`,
        exampleBad: original,
        exampleGood: improved,
      });
    }

    return { text: updated, changes, usedLT: true };
  } catch {
    return { text: params.text, changes: [], usedLT: false };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Full Free Basic Edition engine (Zero API Key required):
 * 1. Curated role examples (instant rich HK mixed-language handling)
 * 2. Built-in 30+ HK Chinglish, grammar, preposition & role/tone engine
 * 3. Free LanguageTool Public API for general English grammar & spelling
 */
export async function runFreeBasicCheck(params: {
  text: string;
  role: UserRole;
  audience: Audience;
  tone: ToneStyle;
  replyContext?: string;
  refineInstruction?: string;
  explanationLang: ExplanationLang;
  englishVariant: EnglishVariant;
}): Promise<CheckResponse> {
  const raw = params.text.trim();
  const lang = params.explanationLang;
  const isMixed = containsCJK(raw);

  // If this matches one of our rich curated Hong Kong mixed-language examples,
  // use the curated response so Cantonese mixed examples shine immediately
  const curatedTriggers = [
    "extend 個 essay deadline",
    "病咗唔舒服",
    "push back 去 3pm",
    "client deck first",
    "launch date",
    "presentation slides tonight",
    "social media bring many convenience",
    "睇完未",
    "星期五前",
    "重點結論",
    "呢個 sprint",
  ];
  if (curatedTriggers.some((t) => raw.toLowerCase().includes(t.toLowerCase()))) {
    const curated = buildDemoCheckResponse(params);
    return {
      ...curated,
      providerUsed: "basic-free:hk-rules",
      engineMode: "basic-free",
      isDemo: true,
    };
  }

  let working = raw;
  const changes: ChangeItem[] = [];

  // Step 1: Common Cantonese mixed-draft phrase translations
  if (isMixed) {
    for (const item of CANTONESE_MIXED_REPLACEMENTS) {
      if (item.regex.test(working)) {
        working = working.replace(item.regex, ` ${item.replacement} `);
        changes.push({
          original: item.originalLabel,
          improved: item.replacement,
          reason: pickLang(lang, item.reasonHK, item.reasonTW, item.reasonEN),
          category: "translation",
        });
      }
    }
  }

  // Step 2: Built-in Hong Kong Chinglish & Grammar Rules
  for (const rule of LOCAL_GRAMMAR_AND_CHINGLISH_RULES) {
    if (rule.roles && !rule.roles.includes(params.role)) continue;
    if (rule.tones && !rule.tones.includes(params.tone)) continue;

    const match = working.match(rule.regex);
    if (!match) continue;

    const originalMatched = match[0];
    const before = working;
    working =
      typeof rule.replacement === "function"
        ? working.replace(rule.regex, rule.replacement)
        : working.replace(rule.regex, rule.replacement);

    if (working !== before) {
      const improvedSample =
        typeof rule.replacement === "function"
          ? originalMatched.replace(rule.regex, rule.replacement)
          : originalMatched.replace(rule.regex, rule.replacement);

      changes.push({
        original: originalMatched,
        improved: improvedSample.trim(),
        reason: pickLang(lang, rule.reasonHK, rule.reasonTW, rule.reasonEN),
        category: rule.category,
        patternKey: rule.patternKey,
        patternTitle: pickLang(lang, rule.titleHK, rule.titleTW, rule.titleEN),
        exampleBad: rule.exampleBad,
        exampleGood: rule.exampleGood,
      });
    }
  }

  // Step 3: Free LanguageTool public grammar & spelling engine (no API key!)
  const ltRes = await enhanceWithFreeLanguageTool({
    text: working,
    englishVariant: params.englishVariant,
    lang,
  });
  working = ltRes.text;
  changes.push(...ltRes.changes);

  // Step 4: UK / US spelling normalization + Role & Tone polish
  working = applySpellingVariant(working, params.englishVariant, lang, changes);
  working = applyRoleAndTonePolish({
    text: working,
    role: params.role,
    audience: params.audience,
    tone: params.tone,
    lang,
    changes,
  });

  // Deduplicate similar change entries
  const seen = new Set<string>();
  const dedupedChanges = changes.filter((c) => {
    const k = `${c.original.toLowerCase()}->${c.improved.toLowerCase()}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  const stillHasCJK = containsCJK(working);
  const engineLabel = ltRes.usedLT
    ? "basic-free:languagetool+hk-rules"
    : "basic-free:hk-rules";

  let summaryNote: string;
  if (stillHasCJK) {
    summaryNote = pickLang(
      lang,
      "免費基本版已修正當中嘅英文文法與港式語病；長句中英翻譯建議於右上角設定接入免費 Gemini Key 解鎖完整 AI 改寫。",
      "免費基本版已修正其中的英文文法與常見語病；完整中文長句翻譯可於設定加入免費 Gemini API Key。",
      "Free Basic mode fixed the English grammar and Chinglish patterns; add a free Gemini API key in Settings for full Chinese-to-English rewriting."
    );
  } else if (dedupedChanges.length > 0) {
    summaryNote = pickLang(
      lang,
      `免費基本版（${ltRes.usedLT ? "LanguageTool 文法引擎＋港式規則庫" : "本地港式規則庫"}）共搵出並修正 ${dedupedChanges.length} 項文法或語氣細節。`,
      `免費基本版（${ltRes.usedLT ? "LanguageTool 文法引擎＋規則庫" : "本地規則庫"}）共修正 ${dedupedChanges.length} 項文法與用字細節。`,
      `Free Basic mode (${ltRes.usedLT ? "LanguageTool + HK rules" : "local rules"}) spotted and refined ${dedupedChanges.length} grammar & phrasing points.`
    );
  } else {
    summaryNote = pickLang(
      lang,
      "呢句英文文法同串字已經好自然清晰，未發現明顯語病！（如需更深度語氣重寫可於設定接入 AI Key）",
      "這句英文文法與拼字已相當自然正確，未發現明顯錯誤！",
      "Your English already looks clean and grammatically solid — no obvious issues found!"
    );
  }

  const naturalnessScore = stillHasCJK
    ? 48
    : dedupedChanges.length === 0
      ? 92
      : Math.max(52, 88 - dedupedChanges.length * 8);

  return {
    improvedText: working,
    isMixedLanguage: isMixed,
    naturalnessScore,
    improvedScore: stillHasCJK ? 74 : Math.min(97, Math.max(92, naturalnessScore + 12)),
    summaryNote,
    changes: dedupedChanges,
    providerUsed: engineLabel,
    engineMode: "basic-free",
    isDemo: false,
  };
}

export async function runFreeBasicVariants(params: {
  text: string;
  role: UserRole;
  audience: Audience;
  explanationLang: ExplanationLang;
  englishVariant: EnglishVariant;
}): Promise<VariantsResponse> {
  const [natural, concise, polite] = await Promise.all([
    runFreeBasicCheck({ ...params, tone: "natural" }),
    runFreeBasicCheck({ ...params, tone: "shorter" }),
    runFreeBasicCheck({ ...params, tone: "softer" }),
  ]);

  const lang = params.explanationLang;

  return {
    variants: [
      {
        style: "natural",
        label: pickLang(lang, "自然地道", "自然地道", "Natural"),
        text: natural.improvedText,
        note: pickLang(
          lang,
          "免費基本版：修正文法與港式語病，保留原本語氣。",
          "免費基本版：修正文法與常見語病，自然順口。",
          "Free Basic: grammar & Chinglish refined while keeping your voice."
        ),
      },
      {
        style: "concise",
        label: pickLang(lang, "精簡直白", "精簡直白", "Concise"),
        text: concise.improvedText,
        note: pickLang(
          lang,
          "免費基本版：去除冗長字句，更適合即時訊息。",
          "免費基本版：精簡冗詞，直奔重點。",
          "Free Basic: trimmed filler words for quicker reading."
        ),
      },
      {
        style: "polite",
        label: pickLang(lang, "委婉得體", "委婉得體", "Polite"),
        text: polite.improvedText,
        note: pickLang(
          lang,
          "免費基本版：語氣更柔和禮貌，適合正式請求。",
          "免費基本版：語氣委婉有禮，適合正式溝通。",
          "Free Basic: softened phrasing for polite requests."
        ),
      },
    ],
    providerUsed: natural.providerUsed,
    isDemo: false,
  };
}
