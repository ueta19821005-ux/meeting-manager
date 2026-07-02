"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMeetings, deleteMeeting } from "@/lib/firestore";
import type { Meeting } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, ChevronRight } from "lucide-react";

const freqLabels: Record<string, string> = {
  weekly: "毎週",
  biweekly: "隔週",
  monthly: "毎月",
  adhoc: "随時",
};

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => getMeetings().then((m) => { setMeetings(m); setLoading(false); });
  useEffect(() => { load(); }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("この会議を削除しますか？")) return;
    await deleteMeeting(id);
    load();
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-bold text-slate-800">会議一覧</h2>
        <Link href="/meetings/new">
          <Button><Plus size={16} className="mr-2" />会議を追加</Button>
        </Link>
      </div>

      {loading ? (
        <p className="text-slate-400">読み込み中...</p>
      ) : meetings.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <p className="mb-4">会議が登録されていません</p>
          <Link href="/meetings/new">
            <Button variant="outline"><Plus size={16} className="mr-2" />最初の会議を追加</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {meetings.map((m) => (
            <Card key={m.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex items-center justify-between">
                <Link href={`/meetings/${m.id}`} className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-800">{m.name}</p>
                      {m.description && (
                        <p className="text-sm text-slate-500 truncate">{m.description}</p>
                      )}
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="secondary" className="text-xs">{freqLabels[m.frequency]}</Badge>
                        {m.location && <span className="text-xs text-slate-400">{m.location}</span>}
                        {m.participants.length > 0 && (
                          <span className="text-xs text-slate-400">{m.participants.join(", ")}</span>
                        )}
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-slate-400 flex-shrink-0" />
                  </div>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-2 text-red-400 hover:text-red-600"
                  onClick={() => handleDelete(m.id)}
                >
                  <Trash2 size={14} />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
