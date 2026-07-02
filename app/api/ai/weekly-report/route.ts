import { NextRequest, NextResponse } from "next/server";
import { generateWeeklyReport } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  const { weekStart, weekEnd, sessions, actions } = await req.json();
  if (!weekStart || !weekEnd) {
    return NextResponse.json({ error: "weekStart and weekEnd are required" }, { status: 400 });
  }
  const content = await generateWeeklyReport(weekStart, weekEnd, sessions ?? [], actions ?? []);
  return NextResponse.json({ content });
}
