# MSG Checker — Natural English 書寫與文法改進助手

專為香港／粵語及繁體中文寫作者打造的 Web App，參考 [Checky: Natural English](https://apps.apple.com/hk/app/checky-natural-english/id6842295571?l=en-GB) 的極簡卡片體驗，聚焦**書寫與文法改進**並新增**三大角色切換（學生／打工仔／管理層）**。

## 核心功能

- **三大角色切換（學生 / 打工仔 / 管理層）**：切換身份即時連動專屬寫作對象（如 Professor、Boss、Executive / Direct Report）、文法語氣標準與實戰示範句。
- **中英夾雜即時潤飾**：自由輸入純英文、廣東話、繁體中文或中英混打草稿，一鍵轉為自然地道英文。
- **詞級差異對照（Diff）與到肉解釋**：支援純淨／差異檢視切換，逐條拆解「原文 → 改寫」及原因（支援香港廣東話繁中／書面繁中／English）。
- **一鍵微調與三語氣並排對比**：結果卡下方提供 `再簡短啲` / `再正式啲` / `再委婉啲` / `再果斷啲` / `換種講法`，並可展開「自然地道 / 精簡直白 / 委婉得體」三版本並排對比。
- **回覆情境模式（Reply Context）**：可貼上對方訊息作為上下文，幫你回覆得更精準得體。
- **個人錯題本與 1 分鐘微學習測驗（Micro-Lessons）**：自動累計常犯語病次數（如 `discuss about`、`please kindly`、`revert back`、`I think maybe`），透過互動測驗追蹤熟練度。
- **免費基本版（免 API Key 即開即用）**：毋須輸入任何 API Key，內建 **LanguageTool 免費文法引擎 ＋ 30+ 港式英文／三角色語氣規則庫**，可直接檢查英文文法、串字、介詞、港式直譯（如 `discuss about`、`please kindly`、`revert back`、`look forward to hear`、`although ... but ...`）與英美拼寫。
- **本地隱私與 AI 進階引擎**：歷史與錯題本僅存於瀏覽器本地（支援 JSON 備份匯入／匯出）；如需任意長篇廣東話中英混打深度翻譯，可隨時於 `.env.local` 或網頁設定頁接入 Gemini / OpenAI / Anthropic / 本機 Ollama。

## 快速啟動

```bash
npm install
cp .env.example .env.local
# 於 .env.local 填入 GEMINI_API_KEY 或 OPENAI_API_KEY（不填亦可先用離線示範模式體驗）
npm run dev
```

瀏覽 `http://localhost:3000` 即可使用。
