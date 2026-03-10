"use client";

/**
 * My Attendance — Student View
 * ─────────────────────────────
 * Shows attendance across all enrolled batches.
 * Batch overview → lecture-by-lecture breakdown in a slide-in drawer.
 *
 * Backend:
 *   GET /api/student/attendance                     → batch list
 *   GET /api/student/attendance/batch/{batch_id}    → lecture list
 */

import React, { useEffect, useState, useCallback } from "react";
import {
  AlertCircle, BookOpen, Calendar, CheckCircle,
  ChevronRight, Clock, Loader2, TrendingUp,
  UserCheck, UserX, X, BarChart3, Layers,
} from "lucide-react";
import toast from "react-hot-toast";
import { useApi } from "@/utils/api";

const API = "http://localhost:8000/api/student/attendance";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface BatchSummary {
  batch_id: string;
  batch_name: string;
  batch_subject?: string;
  is_active: boolean;
  total_lectures: number;
  marked_lectures: number;
  present: number;
  absent: number;
  percentage: number;
}

interface LectureRecord {
  lecture_id: string;
  title: string;
  uploaded_at?: string;
  present: boolean | null;   // null = not yet marked
  is_marked: boolean;
  is_draft: boolean;
  notes?: string;
  marked_at?: string;
}

interface BatchDetail {
  batch: { id: string; name: string; subject?: string };
  summary: {
    total: number; marked: number;
    present: number; absent: number; percentage: number;
  };
  data: LectureRecord[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const fmt = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", {
        weekday: "short", month: "short", day: "numeric",
      })
    : "—";

const pctColor = (p: number) =>
  p >= 75
    ? "text-emerald-500"
    : p >= 50
    ? "text-amber-500"
    : "text-rose-500";

const pctBg = (p: number) =>
  p >= 75
    ? "bg-emerald-500"
    : p >= 50
    ? "bg-amber-500"
    : "bg-rose-500";

const SUBJECT_GRADIENT: Record<string, string> = {
  math:       "from-blue-500 to-indigo-600",
  maths:      "from-blue-500 to-indigo-600",
  physics:    "from-violet-500 to-purple-600",
  chemistry:  "from-teal-500 to-cyan-600",
  biology:    "from-green-500 to-emerald-600",
  english:    "from-rose-500 to-pink-600",
  history:    "from-amber-500 to-orange-600",
  geography:  "from-lime-500 to-green-600",
  computer:   "from-sky-500 to-blue-600",
  science:    "from-cyan-500 to-teal-600",
};

function subjectGradient(subject?: string) {
  if (!subject) return "from-slate-500 to-slate-600";
  const key = subject.toLowerCase().split(" ")[0];
  return SUBJECT_GRADIENT[key] ?? "from-indigo-500 to-purple-600";
}

// ─────────────────────────────────────────────────────────────────────────────
// Percentage Ring
// ─────────────────────────────────────────────────────────────────────────────

function PctRing({ pct: p, size = 56 }: { pct: number; size?: number }) {
  const r = (size - 8) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (p / 100) * circ;
  const color = p >= 75 ? "#10b981" : p >= 50 ? "#f59e0b" : "#f43f5e";
  return (
    <svg width={size} height={size} className="rotate-[-90deg]">
      <circle cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke="currentColor" strokeWidth={6}
        className="text-slate-200 dark:text-slate-700" />
      <circle cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke={color} strokeWidth={6}
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        style={{ transition: "stroke-dasharray .6s ease" }} />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Batch Card
// ─────────────────────────────────────────────────────────────────────────────

function BatchCard({
  batch, onClick,
}: { batch: BatchSummary; onClick: () => void }) {
  const grad = subjectGradient(batch.batch_subject);
  const pct = batch.percentage;

  return (
    <button
      onClick={onClick}
      className="w-full text-left rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group"
    >
      {/* colour stripe */}
      <div className={`h-1.5 w-full bg-gradient-to-r ${grad}`} />

      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          {/* left */}
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-0.5">
              {batch.batch_subject ?? "Subject"}
            </p>
            <h3 className="text-base font-bold text-slate-900 dark:text-white truncate leading-tight">
              {batch.batch_name}
            </h3>

            {/* stats row */}
            <div className="flex items-center gap-3 mt-3">
              <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                <UserCheck className="w-3.5 h-3.5" />
                {batch.present} present
              </span>
              <span className="flex items-center gap-1 text-xs text-rose-500 dark:text-rose-400">
                <UserX className="w-3.5 h-3.5" />
                {batch.absent} absent
              </span>
              <span className="flex items-center gap-1 text-xs text-slate-400">
                <Layers className="w-3.5 h-3.5" />
                {batch.total_lectures} lectures
              </span>
            </div>

            {/* progress bar */}
            <div className="mt-3 h-1.5 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${pctBg(pct)} transition-all duration-700`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* ring */}
          <div className="relative flex-shrink-0 flex items-center justify-center">
            <PctRing pct={pct} size={60} />
            <span className={`absolute text-xs font-bold ${pctColor(pct)}`}>
              {pct}%
            </span>
          </div>
        </div>

        {pct < 75 && (
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-rose-500 dark:text-rose-400 font-medium">
            <AlertCircle className="w-3 h-3" />
            Below 75% attendance threshold
          </div>
        )}
      </div>

      <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-700/50 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between text-xs text-slate-400">
        <span>{batch.marked_lectures} of {batch.total_lectures} lectures marked</span>
        <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
      </div>
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Lecture Row (inside the drawer)
// ─────────────────────────────────────────────────────────────────────────────

function LectureRow({ lec }: { lec: LectureRecord }) {
  const isPresent  = lec.present === true  && lec.is_marked;
  const isAbsent   = lec.present === false && lec.is_marked;
  const isUnmarked = !lec.is_marked;

  return (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-700/50 border border-slate-100 dark:border-slate-700">
      {/* status icon */}
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
        isPresent  ? "bg-emerald-100 dark:bg-emerald-900/30" :
        isAbsent   ? "bg-rose-100 dark:bg-rose-900/30" :
                     "bg-slate-100 dark:bg-slate-600"
      }`}>
        {isPresent  && <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
        {isAbsent   && <UserX     className="w-4 h-4 text-rose-500 dark:text-rose-400" />}
        {isUnmarked && <Clock     className="w-4 h-4 text-slate-400" />}
      </div>

      {/* info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-800 dark:text-white truncate leading-tight">
          {lec.title}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-[11px] text-slate-400">{fmt(lec.uploaded_at)}</span>
          {lec.notes && (
            <span className="text-[11px] px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
              {lec.notes}
            </span>
          )}
          {lec.is_draft && (
            <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-600 text-slate-500 dark:text-slate-400">
              draft
            </span>
          )}
        </div>
      </div>

      {/* badge */}
      <span className={`flex-shrink-0 text-[11px] font-bold px-2 py-1 rounded-lg ${
        isPresent  ? "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400" :
        isAbsent   ? "bg-rose-50 dark:bg-rose-900/30 text-rose-500 dark:text-rose-400" :
                     "bg-slate-100 dark:bg-slate-600 text-slate-400"
      }`}>
        {isPresent ? "Present" : isAbsent ? "Absent" : "—"}
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Detail Drawer
// ─────────────────────────────────────────────────────────────────────────────

function BatchDetailDrawer({
  detail, onClose, grad,
}: { detail: BatchDetail; onClose: () => void; grad: string }) {
  const { batch, summary, data } = detail;

  return (
    <div className="fixed inset-0 z-[100001] flex">
      {/* backdrop */}
      <div
        className="flex-1 bg-black/30 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* panel */}
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 h-full flex flex-col shadow-2xl overflow-hidden">
        {/* header */}
        <div className={`bg-gradient-to-br ${grad} p-6 flex-shrink-0`}>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-1">
                {batch.subject ?? "Attendance"}
              </p>
              <h2 className="text-white text-xl font-bold leading-tight">{batch.name}</h2>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* summary chips */}
          <div className="flex items-center gap-2 mt-4 flex-wrap">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 text-white text-xs font-semibold">
              <TrendingUp className="w-3.5 h-3.5" />
              {summary.percentage}%
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 text-white text-xs font-semibold">
              <UserCheck className="w-3.5 h-3.5" />
              {summary.present} present
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 text-white text-xs font-semibold">
              <UserX className="w-3.5 h-3.5" />
              {summary.absent} absent
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 text-white text-xs font-semibold">
              <BarChart3 className="w-3.5 h-3.5" />
              {summary.marked}/{summary.total} marked
            </div>
          </div>

          {/* threshold warning */}
          {summary.percentage < 75 && (
            <div className="mt-3 flex items-center gap-2 p-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              Your attendance is below the 75% required threshold
            </div>
          )}
        </div>

        {/* lecture list */}
        <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
          {data.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400">
              <Calendar className="w-10 h-10 mb-3 opacity-30" />
              <p className="text-sm font-medium">No lectures recorded yet</p>
            </div>
          ) : (
            data.map((lec) => (
              <LectureRow key={lec.lecture_id} lec={lec} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

export default function StudentAttendancePage() {
  const api = useApi();
  const [batches,       setBatches]       = useState<BatchSummary[]>([]);
  const [detail,        setDetail]        = useState<BatchDetail | null>(null);
  const [detailGrad,    setDetailGrad]    = useState("from-indigo-500 to-purple-600");
  const [loading,       setLoading]       = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Load all batches overview
  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(API);
        setBatches((res as any).data.data ?? []);
      } catch {
        toast.error("Failed to load attendance data");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const openBatch = useCallback(async (batch: BatchSummary) => {
    setLoadingDetail(true);
    setDetailGrad(subjectGradient(batch.batch_subject));
    try {
      const res = await api.get(`${API}/batch/${batch.batch_id}`);
      setDetail((res as any).data);
    } catch {
      toast.error("Failed to load batch attendance");
    } finally {
      setLoadingDetail(false);
    }
  }, [api]);

  // ── overall stats across all batches ──
  const overall = batches.reduce(
    (acc, b) => ({
      present: acc.present + b.present,
      absent:  acc.absent  + b.absent,
      total:   acc.total   + b.marked_lectures,
    }),
    { present: 0, absent: 0, total: 0 }
  );
  const overallPct = overall.total === 0
    ? 0
    : Math.round((overall.present / overall.total) * 100);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-5 sm:p-8">

      {/* ── Header ── */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center">
            <CheckCircle className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            My Attendance
          </h1>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400 ml-12">
          Track your attendance across all enrolled batches
        </p>
      </div>

      {batches.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-slate-400">
          <BookOpen className="w-14 h-14 mb-4 opacity-30" />
          <p className="text-base font-medium text-slate-500 dark:text-slate-400">
            No enrolled batches found
          </p>
          <p className="text-sm mt-1 opacity-70">
            Enrol in a batch to see your attendance here
          </p>
        </div>
      ) : (
        <>
          {/* ── Overall summary banner ── */}
          <div className="mb-6 p-5 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-700 text-white shadow-lg shadow-indigo-500/20">
            <p className="text-xs font-semibold uppercase tracking-widest text-white/70 mb-1">
              Overall across {batches.length} batch{batches.length !== 1 ? "es" : ""}
            </p>
            <div className="flex items-end gap-4 mt-2">
              <div>
                <span className="text-4xl font-bold">{overallPct}%</span>
                <span className="text-white/60 text-sm ml-1">attendance</span>
              </div>
              <div className="flex-1" />
              <div className="text-right text-sm">
                <p className="font-semibold">{overall.present} <span className="font-normal text-white/70">present</span></p>
                <p className="font-semibold">{overall.absent} <span className="font-normal text-white/70">absent</span></p>
              </div>
            </div>
            {/* bar */}
            <div className="mt-3 h-1.5 w-full bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-all duration-700"
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>

          {/* ── Batch cards grid ── */}
          {loadingDetail && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/20 backdrop-blur-sm">
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 flex items-center gap-3 shadow-xl">
                <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Loading lectures…
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {batches.map((b) => (
              <BatchCard key={b.batch_id} batch={b} onClick={() => openBatch(b)} />
            ))}
          </div>
        </>
      )}

      {/* ── Detail Drawer ── */}
      {detail && (
        <BatchDetailDrawer
          detail={detail}
          grad={detailGrad}
          onClose={() => setDetail(null)}
        />
      )}
    </div>
  );
}