import { NextRequest, NextResponse } from "next/server";
import { generateAgenda } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  const { meetingName, lastMinutes, openActions } = await req.json();
  if (!meetingName) {
    return NextResponse.json({ error: "meetingName is required" }, { status: 400 });
  }
  const agenda = await generateAgenda(meetingName, lastMinutes ?? "", openActions ?? []);
  return NextResponse.json({ agenda });
}
