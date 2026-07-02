export type MeetingFrequency = "weekly" | "biweekly" | "monthly" | "adhoc";

export interface Meeting {
  id: string;
  name: string;
  description: string;
  frequency: MeetingFrequency;
  participants: string[];
  location: string;
  createdAt: string;
  updatedAt: string;
}

export type SessionStatus = "scheduled" | "completed" | "cancelled";

export interface MeetingSession {
  id: string;
  meetingId: string;
  meetingName: string;
  date: string;
  status: SessionStatus;
  rawNotes: string;
  formattedMinutes: string;
  summary: string;
  agenda: string;
  createdAt: string;
  updatedAt: string;
}

export type ActionStatus = "open" | "in_progress" | "done";

export interface ActionItem {
  id: string;
  sessionId: string;
  meetingId: string;
  meetingName: string;
  title: string;
  assignee: string;
  dueDate: string;
  status: ActionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyReport {
  id: string;
  weekStart: string;
  weekEnd: string;
  content: string;
  sessions: MeetingSession[];
  actions: ActionItem[];
  createdAt: string;
}
