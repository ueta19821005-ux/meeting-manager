"use client";

import { useEffect, useState } from "react";
import { format, startOfWeek, endOfWeek, subWeeks } from "date-fns";
import { ja } from "date-fns/locale";
import { getSessions, getActionItems, getWeeklyReports, createWeeklyReport } from "@/lib/firestore";
import type { MeetingSession, ActionItem, WeeklyReport } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sparkles, Download } from "lucide-react";

export default function ReportsPage() {
  const [sessions, setSessions] = useState<MeetingSession[]>([]);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [reports, setReports] = useState<WeeklyReport[]>([]);
  const [generating, setGenerating] = useState(false);
  const [selectedReport, setSelectedReport] = useState<WeeklyReport | null>(null);

  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 1 });

  useEffect(() => {
    Promise.all([getSessions(), getActionItems(), getWeeklyReports()]).then(([s, a, r]) => {
      setSessions(s);
      setActions(a);
      setReports(r);
      if (r.length > 0) setSelectedReport(r[0]);
    });
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    const ws = format(weekStart, "yyyy-MM-dd");
    const we = format(weekEnd, "yyyy-MM-dd");

    const weekSessions = sessions.filter((s) => {
      const d = new Date(s.date);
      return d >= weekStart && d <= weekEnd;
    });
    const weekActions = actions.filter((a) => {
      const session = sessions.find((s) => s.id === a.sessionId);
      if (!session) return false;
      const d = new Date(session.date);
      return d >= weekStart && d <= weekEnd;
    });

    const res = await fetch("/api/ai/weekly-report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        weekStart: ws,
        weekEnd: we,
        sessions: weekSessions.map((s) => ({ meetingName: s.meetingName, date: s.date, summary: s.summary })),
        actions: weekActions.map((a) => ({ title: a.title, assignee: a.assignee, dueDate: a.dueDate, status: a.status, meetingName: a.meetingName })),
      }),
    });
    const data = await res.json();

    const now = new Date().toISOString();
    const reportId = await createWeeklyReport({
      weekStart: ws,
      weekEnd: we,
      content: data.content,
      sessions: weekSessions,
      actions: weekActions,
      createdAt: now,
    });

    const newReport: WeeklyReport = {
      id: reportId,
      weekStart: ws,
      weekEnd: we,
      content: data.content,
      sessions: weekSessions,
      actions: weekActions,
      createdAt: now,
    };

    setReports((prev) => [newReport, ...prev]);
    setSelectedReport(newReport);
    setGenerating(false);
  };

  const handleDownload = (report: WeeklyReport) => {
    const blob = new Blob([report.content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `週報_${report.weekStart}_${report.weekEnd}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">週報</h2>
          <p className="text-slate-500 mt-1">
            今週: {format(weekStart, "M/d（E）", { locale: ja })} 〜 {format(weekEnd, "M/d（E）", { locale: ja })}
          </p>
        </div>
        <Button onClick={handleGenerate} disabled={generating}>
          <Sparkles size={16} className="mr-2" />
          {generating ? "生成中..." : "今週の週報を生成"}
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* 週報一覧 */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-3">過去の週報</p>
          {reports.length === 0 ? (
            <p className="text-sm text-slate-400">週報がありません</p>
          ) : (
            reports.map((r) => (
              <button
                key={r.id}
                onClick={() => setSelectedReport(r)}
                className={`w-full text-left px-3 py-2.5 rounded-md text-sm transition-colors ${
                  selectedReport?.id === r.id ? "bg-slate-800 text-white" : "bg-white border hover:border-slate-300 text-slate-700"
                }`}
              >
                <p className="font-medium">{format(new Date(r.weekStart), "M/d", { locale: ja })} 〜 {format(new Date(r.weekEnd), "M/d", { locale: ja })}</p>
                <p className={`text-xs mt-0.5 ${selectedReport?.id === r.id ? "text-slate-300" : "text-slate-400"}`}>
                  会議{r.sessions.length}件
                </p>
              </button>
            ))
          )}
        </div>

        {/* 週報内容 */}
        <div className="col-span-2">
          {selectedReport ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  {format(new Date(selectedReport.weekStart), "yyyy年M月d日", { locale: ja })} 〜 {format(new Date(selectedReport.weekEnd), "M月d日", { locale: ja })} 週報
                  <Button variant="outline" size="sm" onClick={() => handleDownload(selectedReport)}>
                    <Download size={14} className="mr-1.5" />Markdown
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-sm text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                  {selectedReport.content}
                </pre>
              </CardContent>
            </Card>
          ) : (
            <div className="flex items-center justify-center h-64 text-slate-400">
              <p>週報を選択するか、新しく生成してください</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
