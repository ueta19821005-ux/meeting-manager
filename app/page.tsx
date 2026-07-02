"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { format, startOfWeek, endOfWeek } from "date-fns";
import { ja } from "date-fns/locale";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CalendarDays, ListChecks, FileText } from "lucide-react";
import { getSessions, getActionItems, getMeetings } from "@/lib/firestore";
import type { MeetingSession, ActionItem, Meeting } from "@/lib/types";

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

export default function Dashboard() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [sessions, setSessions] = useState<MeetingSession[]>([]);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getMeetings(), getSessions(), getActionItems()]).then(([m, s, a]) => {
      setMeetings(m);
      setSessions(s);
      setActions(a);
      setLoading(false);
    });
  }, []);

  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 1 });

  const thisWeekSessions = sessions.filter((s) => {
    const d = new Date(s.date);
    return d >= weekStart && d <= weekEnd;
  });
  const openActions = actions.filter((a) => a.status !== "done");

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-800">ダッシュボード</h2>
        <p className="text-slate-500 mt-1">
          {format(today, "yyyy年M月d日（E）", { locale: ja })}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <CalendarDays className="text-blue-500" size={28} />
            <div>
              <p className="text-2xl font-bold">{meetings.length}</p>
              <p className="text-sm text-slate-500">登録会議数</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <ListChecks className="text-orange-500" size={28} />
            <div>
              <p className="text-2xl font-bold">{openActions.length}</p>
              <p className="text-sm text-slate-500">未完了アクション</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <FileText className="text-green-500" size={28} />
            <div>
              <p className="text-2xl font-bold">{thisWeekSessions.length}</p>
              <p className="text-sm text-slate-500">今週の会議</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center justify-between">
              今週の会議
              <Link href="/meetings">
                <Button variant="ghost" size="sm">すべて見る</Button>
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-slate-400">読み込み中...</p>
            ) : thisWeekSessions.length === 0 ? (
              <p className="text-sm text-slate-400">今週の会議はありません</p>
            ) : (
              <ul className="space-y-2">
                {thisWeekSessions.map((s) => (
                  <li key={s.id}>
                    <Link href={`/sessions/${s.id}`} className="flex items-center justify-between p-2 rounded hover:bg-slate-50">
                      <div>
                        <p className="text-sm font-medium">{s.meetingName}</p>
                        <p className="text-xs text-slate-400">{format(new Date(s.date), "M/d（E）", { locale: ja })}</p>
                      </div>
                      <Badge variant="outline" className="text-xs">{s.status === "completed" ? "完了" : "予定"}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center justify-between">
              未完了アクション
              <Link href="/actions">
                <Button variant="ghost" size="sm">すべて見る</Button>
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-slate-400">読み込み中...</p>
            ) : openActions.length === 0 ? (
              <p className="text-sm text-slate-400">未完了のアクションはありません</p>
            ) : (
              <ul className="space-y-2">
                {openActions.slice(0, 5).map((a) => (
                  <li key={a.id} className="p-2 rounded hover:bg-slate-50">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium truncate flex-1 mr-2">{a.title}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${statusColors[a.status]}`}>
                        {statusLabels[a.status]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {a.assignee && `${a.assignee}・`}{a.dueDate && `期限: ${a.dueDate}`}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <Link href="/reports">
          <Button className="w-full" variant="outline">
            <FileText size={16} className="mr-2" />
            週報を生成する（{format(weekStart, "M/d", { locale: ja })} 〜 {format(weekEnd, "M/d", { locale: ja })}）
          </Button>
        </Link>
      </div>
    </div>
  );
}
