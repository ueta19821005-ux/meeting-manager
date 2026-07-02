"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getActionItems, updateActionItem, deleteActionItem } from "@/lib/firestore";
import type { ActionItem } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";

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

export default function ActionsPage() {
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "open" | "in_progress" | "done">("all");

  const load = () => getActionItems().then((a) => { setActions(a); setLoading(false); });
  useEffect(() => { load(); }, []);

  const handleCycleStatus = async (a: ActionItem) => {
    await updateActionItem(a.id, { status: nextStatus[a.status] as any });
    load();
  };

  const handleDelete = async (id: string) => {
    await deleteActionItem(id);
    load();
  };

  const filtered = filter === "all" ? actions : actions.filter((a) => a.status === filter);
  const counts = {
    all: actions.length,
    open: actions.filter((a) => a.status === "open").length,
    in_progress: actions.filter((a) => a.status === "in_progress").length,
    done: actions.filter((a) => a.status === "done").length,
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold text-slate-800 mb-6">アクション一覧</h2>

      {/* フィルター */}
      <div className="flex gap-2 mb-6">
        {(["all", "open", "in_progress", "done"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-4 py-1.5 rounded-full text-sm transition-colors ${
              filter === s ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {s === "all" ? `すべて (${counts.all})` : `${statusLabels[s]} (${counts[s]})`}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-slate-400">読み込み中...</p>
      ) : filtered.length === 0 ? (
        <p className="text-center py-12 text-slate-400">アクションがありません</p>
      ) : (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y divide-slate-100">
              {filtered.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
                  <button
                    onClick={() => handleCycleStatus(a)}
                    className={`text-xs px-2 py-1 rounded-full cursor-pointer shrink-0 ${statusColors[a.status]}`}
                  >
                    {statusLabels[a.status]}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${a.status === "done" ? "line-through text-slate-400" : "text-slate-700"}`}>
                      {a.title}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      <Link href={`/meetings/${a.meetingId}`} className="hover:underline">{a.meetingName}</Link>
                      {a.assignee && ` ・ ${a.assignee}`}
                      {a.dueDate && ` ・ 期限: ${a.dueDate}`}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" className="text-red-400 hover:text-red-600 shrink-0" onClick={() => handleDelete(a.id)}>
                    <Trash2 size={13} />
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
