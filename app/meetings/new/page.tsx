"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createMeeting } from "@/lib/firestore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function NewMeetingPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    frequency: "weekly",
    participants: "",
    location: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    const now = new Date().toISOString();
    await createMeeting({
      name: form.name.trim(),
      description: form.description.trim(),
      frequency: form.frequency as any,
      participants: form.participants.split(/[,、\n]/).map((p) => p.trim()).filter(Boolean),
      location: form.location.trim(),
      createdAt: now,
      updatedAt: now,
    });
    router.push("/meetings");
  };

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <Link href="/meetings" className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 mb-6">
        <ArrowLeft size={14} />戻る
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>会議を追加</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="name">会議名 *</Label>
              <Input id="name" placeholder="週次定例ミーティング" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="description">説明</Label>
              <Textarea id="description" placeholder="この会議の目的・概要" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
            </div>
            <div className="space-y-1.5">
              <Label>開催頻度</Label>
              <Select value={form.frequency} onValueChange={(v) => v && setForm({ ...form, frequency: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly">毎週</SelectItem>
                  <SelectItem value="biweekly">隔週</SelectItem>
                  <SelectItem value="monthly">毎月</SelectItem>
                  <SelectItem value="adhoc">随時</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="participants">参加者</Label>
              <Input id="participants" placeholder="田中, 鈴木, 佐藤（カンマ区切り）" value={form.participants} onChange={(e) => setForm({ ...form, participants: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="location">場所・URL</Label>
              <Input id="location" placeholder="会議室A / Zoom URL" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={saving}>{saving ? "保存中..." : "保存する"}</Button>
              <Link href="/meetings"><Button type="button" variant="outline">キャンセル</Button></Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
