import { NextRequest, NextResponse } from "next/server";
import { formatMinutes } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  const { rawNotes, meetingName } = await req.json();
  if (!rawNotes || !meetingName) {
    return NextResponse.json({ error: "rawNotes and meetingName are required" }, { status: 400 });
  }
  try {
    const result = await formatMinutes(rawNotes, meetingName);
    return NextResponse.json(result);
  } catch (e: any) {
    console.error("Gemini error:", JSON.stringify(e, null, 2));
    console.error("Gemini error message:", e.message);
    console.error("Gemini error status:", e.status);
    return NextResponse.json({ error: e.message ?? "AI生成に失敗しました", status: e.status }, { status: 500 });
  }
}
