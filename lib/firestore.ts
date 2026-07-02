import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import type { Meeting, MeetingSession, ActionItem, WeeklyReport } from "./types";

// --- Meetings ---
export async function getMeetings(): Promise<Meeting[]> {
  const q = query(collection(db, "meetings"), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Meeting));
}

export async function getMeeting(id: string): Promise<Meeting | null> {
  const snap = await getDoc(doc(db, "meetings", id));
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Meeting) : null;
}

export async function createMeeting(data: Omit<Meeting, "id">): Promise<string> {
  const ref = await addDoc(collection(db, "meetings"), data);
  return ref.id;
}

export async function updateMeeting(id: string, data: Partial<Meeting>): Promise<void> {
  await updateDoc(doc(db, "meetings", id), { ...data, updatedAt: new Date().toISOString() });
}

export async function deleteMeeting(id: string): Promise<void> {
  await deleteDoc(doc(db, "meetings", id));
}

// --- Sessions ---
export async function getSessions(meetingId?: string): Promise<MeetingSession[]> {
  const ref = collection(db, "sessions");
  const q = meetingId
    ? query(ref, where("meetingId", "==", meetingId), orderBy("date", "desc"))
    : query(ref, orderBy("date", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as MeetingSession));
}

export async function getSession(id: string): Promise<MeetingSession | null> {
  const snap = await getDoc(doc(db, "sessions", id));
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as MeetingSession) : null;
}

export async function createSession(data: Omit<MeetingSession, "id">): Promise<string> {
  const ref = await addDoc(collection(db, "sessions"), data);
  return ref.id;
}

export async function updateSession(id: string, data: Partial<MeetingSession>): Promise<void> {
  await updateDoc(doc(db, "sessions", id), { ...data, updatedAt: new Date().toISOString() });
}

// --- Action Items ---
export async function getActionItems(sessionId?: string, meetingId?: string): Promise<ActionItem[]> {
  const ref = collection(db, "actions");
  let q;
  if (sessionId) {
    q = query(ref, where("sessionId", "==", sessionId), orderBy("dueDate", "asc"));
  } else if (meetingId) {
    q = query(ref, where("meetingId", "==", meetingId), orderBy("dueDate", "asc"));
  } else {
    q = query(ref, orderBy("dueDate", "asc"));
  }
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as ActionItem));
}

export async function createActionItem(data: Omit<ActionItem, "id">): Promise<string> {
  const ref = await addDoc(collection(db, "actions"), data);
  return ref.id;
}

export async function updateActionItem(id: string, data: Partial<ActionItem>): Promise<void> {
  await updateDoc(doc(db, "actions", id), { ...data, updatedAt: new Date().toISOString() });
}

export async function deleteActionItem(id: string): Promise<void> {
  await deleteDoc(doc(db, "actions", id));
}

// --- Weekly Reports ---
export async function getWeeklyReports(): Promise<WeeklyReport[]> {
  const q = query(collection(db, "weeklyReports"), orderBy("weekStart", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as WeeklyReport));
}

export async function createWeeklyReport(data: Omit<WeeklyReport, "id">): Promise<string> {
  const ref = await addDoc(collection(db, "weeklyReports"), data);
  return ref.id;
}
