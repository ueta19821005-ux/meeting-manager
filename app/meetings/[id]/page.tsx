"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import { getMeeting, getSessions, getActionItems, createSession } from "@/lib/firestore";
import type { Meeting, MeetingSession, ActionItem } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Plus, Sparkles, ChevronRight } from "lucide-react";

export default function MeetingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [sessions, setSessions] = useState<MeetingSession[]>([]);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [agenda, setAgenda] = useState("");
  const [generatingAgenda, setGeneratingAgenda] = useState(false);
  const [addingSession, setAddingSession] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([getMeeting(id), getSessions(id), getActionItems(undefined, id)]).then(
      ([m, s, a]) => {
        setMeeting(m);
        setSessions(s);
        setActions(a);
      }
    );
  }, [id]);

  const handleAddSession = async () => {
    if (!meeting) return;
    setAddingSession(true);
    const now = new Date().toISOString();
    const sessionId = await createSession({
      meetingId: id,
      meetingName: meeting.name,
      date: new Date().toISOString().split("T")[0],
      status: "scheduled",
      rawNotes: "",
      formattedMinutes: "",
      summary: "",
      agenda: "",
      createdAt: now,
      updatedAt: now,
    });
    router.push(`/sessions/${sessionId}`);
  };

  const handleGenerateAgenda = async () => {
    if (!meeting) return;
    setGeneratingAgenda(true);
    const lastSession = sessions[0];
    const openActions = actions.filter((a) => a.status !== "done").map((a) => ({
      title: a.title,
      assignee: a.assignee,
      dueDate: a.dueDate,
      status: a.status,
    }));
    const res = await fetch("/api/ai/agenda", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        meetingName: meeting.name,
        lastMinutes: lastSession?.formattedMinutes ?? "",
        openActions,
      }),
    });
    const data = await res.json();
    setAgenda(data.agenda);
    setGeneratingAgenda(false);
  };

  if (!meeting) return <div className="p-8 text-slate-400">読み込み中...</div>;

  const openActions = actions.filter((a) => a.status !== "done");

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <Link href="/meetings" className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 mb-6">
        <ArrowLeft size={14} />会議一覧
      </Link>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">{meeting.name}</h2>
          {meeting.description && <p className="text-slate-500 mt-1">{meeting.description}</p>}
          <div className="flex items-center gap-2 mt-2">
            {meeting.participants.map((p) => (
              <Badge key={p} variant="secondary" className="text-xs">{p}</Badge>
            ))}
          </div>
        </div>
        <Button onClick={handleAddSession} disabled={addingSession}>
          <Plus size={16} className="mr-2" />{addingSession ? "作成中..." : "会議を記録"}
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          {/* 過去の会議 */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">会議履歴</CardTitle>
            </CardHeader>
            <CardContent>
              {sessions.length === 0 ? (
                <p className="text-sm text-slate-400">まだ会議が記録されていません</p>
              ) : (
                <ul className="space-y-2">
                  {sessions.map((s) => (
                    <li key={s.id}>
                      <Link href={`/sessions/${s.id}`} className="flex items-center justify-between p-2 rounded hover:bg-slate-50">
                        <div>
                          <p className="text-sm font-medium">{format(new Date(s.date), "yyyy年M月d日（E）", { locale: ja })}</p>
                          {s.summary && <p className="text-xs text-slate-400 truncate max-w-xs">{s.summary}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">{s.status === "completed" ? "完了" : "予定"}</Badge>
                          <ChevronRight size={14} className="text-slate-400" />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* アジェンダ生成 */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center justify-between">
                次回アジェンダ (AI生成)
                <Button size="sm" variant="outline" onClick={handleGenerateAgenda} disabled={generatingAgenda}>
                  <Sparkles size={14} className="mr-1.5" />
                  {generatingAgenda ? "生成中..." : "アジェンダを生成"}
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {agenda ? (
                <pre className="text-sm text-slate-700 whitespace-pre-wrap font-sans">{agenda}</pre>
              ) : (
                <p className="text-sm text-slate-400">「アジェンダを生成」ボタンで前回議事録・未完了アクションをもとにAIが生成します</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* 未完了アクション */}
        <div>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">未完了アクション ({openActions.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {openActions.length === 0 ? (
                <p className="text-xs text-slate-400">なし</p>
              ) : (
                <ul className="space-y-2">
                  {openActions.map((a) => (
                    <li key={a.id} className="text-sm border-l-2 border-orange-300 pl-2">
                      <p className="font-medium text-slate-700">{a.title}</p>
                      <p className="text-xs text-slate-400">{a.assignee || "担当未定"}{a.dueDate ? ` ・ ${a.dueDate}` : ""}</p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
