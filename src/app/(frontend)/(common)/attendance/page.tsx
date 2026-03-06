"use client";

/**
 * Attendance Tracker — Teacher View
 * ───────────────────────────────────
 * • Select batch → see all lectures with attendance summary
 * • Click a lecture → open full attendance sheet
 * • Toggle each student present/absent with optional notes
 * • Bulk save in one click
 */

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle, BookOpen, CheckCircle, ChevronLeft, Clock,
  Loader2, Save, Users, X, CheckSquare, Square, UserCheck, 
  UserX, StickyNote, BarChart3, Calendar,
} from "lucide-react";
import toast from "react-hot-toast";
import { useApi } from "@/utils/api";

const API = "http://localhost:8000/api";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface Batch {
  id: string;
  name: string;
  subject: string;
  is_active: boolean;
}

interface LectureSummary {
  lecture_id: string;
  title: string;
  uploaded_at: string;
  is_published: boolean;
  total_students: number;
  present: number;
  absent: number;
  is_marked: boolean;
  is_draft: boolean;
}

interface AttendanceRow {
  id: string;
  name: string;
  email: string;
  roll_number?: string;
  present: boolean;
  marked_by?: string;
  is_draft: boolean;
  notes?: string;
  marked_at?: string;
}

interface AttendanceSheet {
  lecture: { id: string; title: string; uploaded_at: string; batch_id: string };
  summary: { total: number; present: number; absent: number };
  data: AttendanceRow[];
}

type NoteOption = "" | "late" | "excused" | "left early";

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });

const pct = (present: number, total: number) =>
  total === 0 ? 0 : Math.round((present / total) * 100);

const pctColor = (p: number) =>
  p >= 75 ? "text-green-600 dark:text-green-400" : p >= 50 ? "text-yellow-600 dark:text-yellow-400" : "text-red-600 dark:text-red-400";

// ─────────────────────────────────────────────────────────────────────────────
// Lecture Summary Card (in the list view)
// ─────────────────────────────────────────────────────────────────────────────

const LectureRow: React.FC<{ lecture: LectureSummary; onClick: () => void }> = ({ lecture, onClick }) => {
  const p = pct(lecture.present, lecture.total_students);
  return (
    <button
      onClick={onClick}
      className="w-full text-left flex items-center gap-4 p-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl hover:border-purple-300 dark:hover:border-purple-700 transition-all group"
    >
      {/* Status indicator */}
      <div className={`w-2 h-10 rounded-full flex-shrink-0 ${
        lecture.is_draft ? "bg-gray-300 dark:bg-gray-600" : lecture.is_marked ? "bg-green-400" : "bg-yellow-400"
      }`} />

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{lecture.title}</p>
        <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-500 dark:text-gray-400">
          <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{fmt(lecture.uploaded_at)}</span>
          <span className="flex items-center gap-1"><Users className="w-3 h-3" />{lecture.total_students} students</span>
        </div>
      </div>

      {/* Attendance status */}
      <div className="text-right flex-shrink-0">
        {lecture.is_draft ? (
          <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400">
            Not marked
          </span>
        ) : (
          <>
            <span className={`text-lg font-bold ${pctColor(p)}`}>{p}%</span>
            <p className="text-xs text-gray-400">{lecture.present}/{lecture.total_students} present</p>
          </>
        )}
      </div>

      {/* Arrow */}
      <ChevronLeft className="w-4 h-4 text-gray-400 rotate-180 group-hover:text-purple-500 transition-colors flex-shrink-0" />
    </button>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Attendance Sheet (full view for one lecture)
// ─────────────────────────────────────────────────────────────────────────────

const AttendanceSheetView: React.FC<{
  sheet: AttendanceSheet;
  onBack: () => void;
  onSaved: () => void;
  api: ReturnType<typeof useApi>;
}> = ({ sheet, onBack, onSaved, api }) => {
  // Local editable state — copy from sheet.data
  const [rows, setRows] = useState<AttendanceRow[]>(sheet.data);
  const [saving, setSaving] = useState(false);
  const [noteFor, setNoteFor] = useState<string | null>(null); // student id

  const present = rows.filter((r) => r.present).length;
  const total = rows.length;
  const p = pct(present, total);

  const togglePresent = (id: string) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, present: !r.present } : r))
    );
  };

  const setNote = (id: string, note: NoteOption) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, notes: note || undefined } : r))
    );
    setNoteFor(null);
  };

  const markAll = (present: boolean) => {
    setRows((prev) => prev.map((r) => ({ ...r, present })));
  };

  const save = async () => {
    setSaving(true);
    try {
      const records = rows.map((r) => ({
        student_id: r.id,
        present: r.present,
        notes: r.notes ?? null,
      }));
      await api.post(`${API}/attendance/lecture/${sheet.lecture.id}/mark-bulk`, { records });
      toast.success("Attendance saved!");
      onSaved();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail ?? "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      {/* Sub-header */}
      <div className="flex items-center gap-3 mb-5">
        <button onClick={onBack} className="p-2 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-all">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white truncate">{sheet.lecture.title}</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">{fmt(sheet.lecture.uploaded_at)}</p>
        </div>
        <button
          onClick={save}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-all"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? "Saving..." : "Save Attendance"}
        </button>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-3 text-center">
          <p className={`text-2xl font-bold ${pctColor(p)}`}>{p}%</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Attendance</p>
        </div>
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-3 text-center">
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">{present}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Present</p>
        </div>
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-3 text-center">
          <p className="text-2xl font-bold text-red-500 dark:text-red-400">{total - present}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Absent</p>
        </div>
      </div>

      {/* Bulk actions */}
      <div className="flex items-center gap-2 mb-4">
        <button
          onClick={() => markAll(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/20 hover:bg-green-100 dark:hover:bg-green-900/30 rounded-xl border border-green-200 dark:border-green-800 transition-all"
        >
          <UserCheck className="w-3.5 h-3.5" /> Mark All Present
        </button>
        <button
          onClick={() => markAll(false)}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-xl border border-red-200 dark:border-red-800 transition-all"
        >
          <UserX className="w-3.5 h-3.5" /> Mark All Absent
        </button>
      </div>

      {/* Student list */}
      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl text-gray-400">
          <Users className="w-12 h-12 mb-3 opacity-30" />
          <p className="text-sm">No students enrolled in this batch</p>
        </div>
      ) : (
        <div className="space-y-2">
          {rows.map((student) => (
            <div
              key={student.id}
              className={`flex items-center gap-3 p-3.5 rounded-2xl border transition-all ${
                student.present
                  ? "border-green-200 dark:border-green-800 bg-green-50/50 dark:bg-green-900/10"
                  : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900"
              }`}
            >
              {/* Toggle button */}
              <button
                onClick={() => togglePresent(student.id)}
                className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all border-2 ${
                  student.present
                    ? "bg-green-500 border-green-500 text-white"
                    : "bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-400 hover:border-green-400"
                }`}
              >
                {student.present ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
              </button>

              {/* Avatar + info */}
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold flex-shrink-0 ${
                  student.present ? "bg-gradient-to-br from-green-400 to-green-600" : "bg-gradient-to-br from-gray-400 to-gray-600"
                }`}>
                  {student.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{student.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {student.roll_number ? `#${student.roll_number} · ` : ""}{student.email}
                  </p>
                </div>
              </div>

              {/* Note badge */}
              {student.notes && (
                <span className="flex-shrink-0 px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400 capitalize">
                  {student.notes}
                </span>
              )}

              {/* Note picker */}
              <div className="relative flex-shrink-0">
                <button
                  onClick={() => setNoteFor(noteFor === student.id ? null : student.id)}
                  className={`p-2 rounded-lg transition-all ${
                    student.notes
                      ? "text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20"
                      : "text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                  }`}
                  title="Add note"
                >
                  <StickyNote className="w-4 h-4" />
                </button>

                {noteFor === student.id && (
                  <div className="absolute right-0 bottom-10 z-20 w-40 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl overflow-hidden">
                    {(["", "late", "excused", "left early"] as NoteOption[]).map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setNote(student.id, opt)}
                        className={`w-full text-left px-3.5 py-2 text-sm capitalize transition-colors ${
                          student.notes === opt || (!student.notes && opt === "")
                            ? "bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 font-medium"
                            : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                        }`}
                      >
                        {opt === "" ? "No note" : opt}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Present/Absent label */}
              <span className={`flex-shrink-0 text-xs font-semibold w-12 text-right ${
                student.present ? "text-green-600 dark:text-green-400" : "text-red-500 dark:text-red-400"
              }`}>
                {student.present ? "Present" : "Absent"}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Floating save button for long lists */}
      {rows.length > 8 && (
        <div className="sticky bottom-6 flex justify-center mt-6">
          <button
            onClick={save}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white text-sm font-semibold rounded-2xl shadow-xl shadow-purple-200 dark:shadow-purple-900/30 transition-all"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? "Saving..." : "Save Attendance"}
          </button>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

export default function AttendanceTrackerPage() {
  const api = useApi();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [lectures, setLectures] = useState<LectureSummary[]>([]);
  const [activeSheet, setActiveSheet] = useState<AttendanceSheet | null>(null);
  const [loadingBatches, setLoadingBatches] = useState(true);
  const [loadingLectures, setLoadingLectures] = useState(false);
  const [loadingSheet, setLoadingSheet] = useState(false);

  // Load batches
  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`${API}/batches?limit=100`);
        const data = (res as any).data.data ?? [];
        setBatches(data);
        if (data.length > 0) setSelectedBatch(data[0]);
      } catch { toast.error("Failed to load batches"); }
      finally { setLoadingBatches(false); }
    })();
  }, []);

  // Load attendance overview for selected batch
  const loadLectures = useCallback(async (batchId: string) => {
    setLoadingLectures(true);
    try {
      const res = await api.get(`${API}/attendance/batch/${batchId}`);
      setLectures((res as any).data.data ?? []);
    } catch { toast.error("Failed to load attendance data"); }
    finally { setLoadingLectures(false); }
  }, [api]);

  useEffect(() => {
    if (selectedBatch) {
      setActiveSheet(null);
      loadLectures(selectedBatch.id);
    }
  }, [selectedBatch?.id]);

  // Open a lecture's attendance sheet
  const openSheet = async (lectureId: string) => {
    setLoadingSheet(true);
    try {
      const res = await api.get(`${API}/attendance/lecture/${lectureId}`);
      setActiveSheet((res as any).data);
    } catch { toast.error("Failed to load attendance sheet"); }
    finally { setLoadingSheet(false); }
  };

  if (loadingBatches) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-purple-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Attendance Tracker</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Mark and review attendance per lecture
        </p>
      </div>

      {batches.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <BookOpen className="w-14 h-14 mb-4 opacity-30" />
          <p className="text-base font-medium">No batches found</p>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Batch selector */}
          <div className="lg:w-64 flex-shrink-0 space-y-2">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
              Batches
            </p>
            {batches.map((b) => (
              <button
                key={b.id}
                onClick={() => setSelectedBatch(b)}
                className={`w-full text-left px-4 py-3 rounded-xl border transition-all ${
                  selectedBatch?.id === b.id
                    ? "border-purple-400 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300"
                    : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:border-purple-300 dark:hover:border-purple-700"
                }`}
              >
                <p className="text-sm font-semibold truncate">{b.name}</p>
                <p className="text-xs mt-0.5 opacity-60">{b.subject}</p>
              </button>
            ))}
          </div>

          {/* Main panel */}
          <div className="flex-1">
            {loadingSheet ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
              </div>
            ) : activeSheet ? (
              <AttendanceSheetView
                sheet={activeSheet}
                api={api}
                onBack={() => {
                  setActiveSheet(null);
                  if (selectedBatch) loadLectures(selectedBatch.id);
                }}
                onSaved={() => {
                  if (selectedBatch) loadLectures(selectedBatch.id);
                }}
              />
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                    {selectedBatch?.name}
                  </h2>
                  <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-400" />Marked</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-gray-300 dark:bg-gray-600" />Draft</span>
                  </div>
                </div>

                {loadingLectures ? (
                  <div className="flex items-center justify-center py-16">
                    <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
                  </div>
                ) : lectures.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl text-gray-400">
                    <BarChart3 className="w-12 h-12 mb-3 opacity-30" />
                    <p className="text-sm font-medium">No lectures yet for this batch</p>
                    <p className="text-xs mt-1">Record a lecture from Lecture Hub to get started</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {lectures.map((l) => (
                      <LectureRow key={l.lecture_id} lecture={l} onClick={() => openSheet(l.lecture_id)} />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}