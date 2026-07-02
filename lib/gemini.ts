import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

async function generateWithRetry(prompt: string, retries = 3): Promise<string> {
  for (let i = 0; i < retries; i++) {
    try {
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (e: any) {
      if (e?.status === 429 && i < retries - 1) {
        await new Promise((r) => setTimeout(r, 10000)); // 10秒待ってリトライ
        continue;
      }
      throw e;
    }
  }
  throw new Error("AI生成に失敗しました");
}

export async function formatMinutes(rawNotes: string, meetingName: string): Promise<{
  formatted: string;
  summary: string;
  actions: { title: string; assignee: string; dueDate: string }[];
}> {
  const prompt = `
以下は「${meetingName}」の会議メモです。これを整形して議事録にしてください。

【メモ】
${rawNotes}

以下のJSON形式で返答してください（マークダウンコードブロックなし、JSONのみ）:
{
  "formatted": "整形された議事録（マークダウン形式、## 決定事項, ## 議論内容, ## 次回持ち越し のセクション含む）",
  "summary": "3行以内の要約",
  "actions": [
    { "title": "アクション内容", "assignee": "担当者名（不明な場合は空文字）", "dueDate": "YYYY-MM-DD形式（不明な場合は空文字）" }
  ]
}
`;
  let text = (await generateWithRetry(prompt)).trim();
  // マークダウンコードブロックを除去
  text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return JSON.parse(text);
}

export async function generateAgenda(
  meetingName: string,
  lastMinutes: string,
  openActions: { title: string; assignee: string; dueDate: string; status: string }[]
): Promise<string> {
  const actionsText = openActions
    .map((a) => `- ${a.title}（担当: ${a.assignee || "未定"}、期限: ${a.dueDate || "未定"}、状態: ${a.status}）`)
    .join("\n");

  const prompt = `
「${meetingName}」の次回会議のアジェンダを作成してください。

【前回議事録】
${lastMinutes || "なし"}

【未完了アクション】
${actionsText || "なし"}

マークダウン形式で、以下を含むアジェンダを作成してください:
- 開会・前回議事録確認
- 前回アクション進捗確認
- 今回の主要議題（前回内容から推測）
- その他・次回日程確認

アジェンダのみ返答してください。
`;
  return generateWithRetry(prompt);
}

export async function generateWeeklyReport(
  weekStart: string,
  weekEnd: string,
  sessions: { meetingName: string; date: string; summary: string }[],
  actions: { title: string; assignee: string; dueDate: string; status: string; meetingName: string }[]
): Promise<string> {
  const sessionsText = sessions
    .map((s) => `### ${s.meetingName}（${s.date}）\n${s.summary}`)
    .join("\n\n");

  const openActions = actions.filter((a) => a.status !== "done");
  const doneActions = actions.filter((a) => a.status === "done");

  const prompt = `
${weekStart} 〜 ${weekEnd} の週報を作成してください。

【今週の会議】
${sessionsText || "なし"}

【完了したアクション】
${doneActions.map((a) => `- ${a.title}（${a.assignee}）`).join("\n") || "なし"}

【未完了アクション】
${openActions.map((a) => `- ${a.title}（担当: ${a.assignee}、期限: ${a.dueDate}）`).join("\n") || "なし"}

以下の形式でビジネス週報を作成してください:
- 今週の活動サマリー
- 各会議のポイント
- アクション状況
- 来週の予定・課題

マークダウン形式で作成してください。
`;
  return generateWithRetry(prompt);
}
