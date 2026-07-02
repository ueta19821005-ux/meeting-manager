"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import { getSession, updateSession, getActionItems, createActionItem, updateActionItem, deleteActionItem } from "@/lib/firestore";
import type { MeetingSession, ActionItem } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Sparkles, Plus, Trash2, Check } from "lucide-react";

const statusColors: Record<string, string> = {
  open: "bg-red-100 text-red-700",
  in_progress: "bg-yellow-100 text-yellow-700",
  done: "bg-green-100 text-green-700",
};
const statusLabels: Record<string, string> = {
  open: "未着手",
  in_progress: "進行中",
  done: "完了",
};
const nextStatus: Record<string, string> = {
  open: "in_progress",
  in_progress: "done",
  done: "open",
};

export default function SessionPage() {
  const { id } = useParams<{ id: string }>();
  const [session, setSession] = useState<MeetingSession | null>(null);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [rawNotes, setRawNotes] = useState("");
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newAction, setNewAction] = useState({ title: "", assignee: "", dueDate: "" });

  const loadActions = () => getActionItems(id).then(setActions);

  useEffect(() => {
    if (!id) return;
    getSession(id).then((s) => {
      if (s) { setSession(s); setRawNotes(s.rawNotes); }
    });
    loadActions();
  }, [id]);

  const handleGenerateMinutes = async () => {
    if (!rawNotes.trim() || !session) return;
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/minutes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawNotes, meetingName: session.meetingName }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(`AI生成エラー: ${data.error ?? res.statusText}`);
        setGenerating(false);
        return;
      }

      await updateSession(id, {
        rawNotes,
        formattedMinutes: data.formatted ?? "",
        summary: data.summary ?? "",
        status: "completed",
      });

    // アクションを自動登録
    const now = new Date().toISOString();
    for (const a of data.actions ?? []) {
      if (a.title) {
        await createActionItem({
          sessionId: id,
          meetingId: session.meetingId,
          meetingName: session.meetingName,
          title: a.title,
          assignee: a.assignee ?? "",
          dueDate: a.dueDate ?? "",
          status: "open",
          createdAt: now,
          updatedAt: now,
        });
      }
    }

      setSession((prev) => prev ? { ...prev, formattedMinutes: data.formatted, summary: data.summary, status: "completed" } : prev);
      await loadActions();
    } catch (e: any) {
      alert(`エラーが発生しました: ${e.message}`);
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveNotes = async () => {
    setSaving(true);
    await updateSession(id, { rawNotes });
    setSaving(false);
  };

  const handleAddAction = async () => {
    if (!newAction.title.trim() || !session) return;
    const now = new Date().toISOString();
    await createActionItem({
      sessionId: id,
      meetingId: session.meetingId,
      meetingName: session.meetingName,
      title: newAction.title,
      assignee: newAction.assignee,
      dueDate: newAction.dueDate,
      status: "open",
      createdAt: now,
      updatedAt: now,
    });
    setNewAction({ title: "", assignee: "", dueDate: "" });
    loadActions();
  };

  const handleCycleStatus = async (a: ActionItem) => {
    await updateActionItem(a.id, { status: nextStatus[a.status] as any });
    loadActions();
  };

  const handleDeleteAction = async (actionId: string) => {
    await deleteActionItem(actionId);
    loadActions();
  };

  if (!session) return <div className="p-8 text-slate-400">読み込み中...</div>;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <Link href={`/meetings/${session.meetingId}`} className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 mb-6">
        <ArrowLeft size={14} />{session.meetingName}
      </Link>

      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-800">{session.meetingName}</h2>
        <p className="text-slate-500 mt-1">{format(new Date(session.date), "yyyy年M月d日（E）", { locale: ja })}</p>
      </div>

      <Tabs defaultValue="notes">
        <TabsList className="mb-6">
          <TabsTrigger value="notes">メモ・議事録</TabsTrigger>
          <TabsTrigger value="actions">アクション ({actions.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="notes">
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">会議メモ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  placeholder="会議のメモをここに入力してください。箇条書きでもOK。AIが議事録に整形します。"
                  value={rawNotes}
                  onChange={(e) => setRawNotes(e.target.value)}
                  rows={10}
                  className="font-mono text-sm"
                />
                <div className="flex gap-2">
                  <Button onClick={handleGenerateMinutes} disabled={generating || !rawNotes.trim()}>
                    <Sparkles size={14} className="mr-2" />
                    {generating ? "AI生成中..." : "AIで議事録を生成"}
                  </Button>
                  <Button variant="outline" onClick={handleSaveNotes} disabled={saving}>
                    {saving ? "保存中..." : "メモを保存"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {session.formattedMinutes && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">整形済み議事録</CardTitle>
                </CardHeader>
                <CardContent>
                  {session.summary && (
                    <div className="bg-blue-50 rounded-md p-3 mb-4 text-sm text-blue-800">
                      <strong>要約: </strong>{session.summary}
                    </div>
                  )}
                  <pre className="text-sm text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                    {session.formattedMinutes}
                  </pre>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="actions">
          <div className="space-y-4">
            {/* アクション追加 */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">アクションを追加</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Input placeholder="アクション内容" value={newAction.title} onChange={(e) => setNewAction({ ...newAction, title: e.target.value })} className="flex-1" />
                  <Input placeholder="担当者" value={newAction.assignee} onChange={(e) => setNewAction({ ...newAction, assignee: e.target.value })} className="w-28" />
                  <Input type="date" value={newAction.dueDate} onChange={(e) => setNewAction({ ...newAction, dueDate: e.target.value })} className="w-36" />
                  <Button onClick={handleAddAction} disabled={!newAction.title.trim()}>
                    <Plus size={14} />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* アクション一覧 */}
            <Card>
              <CardContent className="p-4">
                {actions.length === 0 ? (
                  <p className="text-sm text-slate-400 py-4 text-center">アクションがありません（AI議事録生成で自動追加されます）</p>
                ) : (
                  <ul className="space-y-2">
                    {actions.map((a) => (
                      <li key={a.id} className="flex items-center gap-3 p-2 rounded hover:bg-slate-50">
                        <button
                          onClick={() => handleCycleStatus(a)}
                          className={`text-xs px-2 py-1 rounded-full cursor-pointer shrink-0 ${statusColors[a.status]}`}
                        >
                          {statusLabels[a.status]}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm ${a.status === "done" ? "line-through text-slate-400" : "text-slate-700"}`}>{a.title}</p>
                          <p className="text-xs text-slate-400">
                            {a.assignee || "担当未定"}{a.dueDate ? ` ・ 期限: ${a.dueDate}` : ""}
                          </p>
                        </div>
                        <Button variant="ghost" size="sm" className="text-red-400 hover:text-red-600" onClick={() => handleDeleteAction(a.id)}>
                          <Trash2 size={12} />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
