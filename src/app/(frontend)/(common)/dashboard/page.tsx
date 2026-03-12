"use client";

/**
 * Student Dashboard
 * ─────────────────
 * All field names verified against actual router source:
 *
 * GET /api/student/batches  → BatchSummary[]
 *   { id, name, subject, description, is_active, enrolled_count,
 *     published_lectures, enrollment_status, enrolled_at, start_date?, end_date? }
 *
 * GET /api/student/assignments  → Assignment[]
 *   { id, batch_id, batch_name, batch_subject?, title, assignment_type?,
 *     max_marks?, assigned_at, due_date?, allow_late_submission,
 *     my_submission: null | { id, status, submitted_at, is_late,
 *                             marks_obtained?, feedback? } }
 *
 * GET /api/student/attendance  → AttBatch[]
 *   { batch_id, batch_name, batch_subject?, is_active,
 *     total_lectures, marked_lectures, present, absent, percentage }
 *   NOTE: percentage=0.0 when marked_lectures=0, never NaN from server.
 *
 * GET /api/student/tests/my-attempts  → HistoryAttempt[]
 *   { id, test_id, test_title, total_marks, attempt_number, submitted_at?,
 *     evaluation?: { total_marks_obtained, total_marks_possible,
 *                    percentage, grade, evaluation_status } }
 *
 * GET /api/student/records  → RecordSheet[]
 *   { id, batch_id, batch_name, batch_subject?, name, type, published_at?,
 *     columns: [{id, name, data_type}], my_cells: Record<colId,string|null> }
 */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight, Award, BarChart2, BookOpen, CheckCircle,
  ChevronRight, FileText, GraduationCap,
  Layers, Loader2, RefreshCw, TrendingUp, Video,
} from "lucide-react";
import toast from "react-hot-toast";
import { useApi } from "@/utils/api";

const BASE = "http://localhost:8000/api/student";

// ─────────────────────────────────────────────────────────────────────────────
// Types — verified field-by-field against router source
// ─────────────────────────────────────────────────────────────────────────────

interface BatchSummary {
  id: string;               // batch UUID
  name: string;             // batch name
  subject: string;          // subject string
  description?: string;
  is_active: boolean;
  enrolled_count: number;
  published_lectures: number;
  enrollment_status: string; // "active" | "inactive" | "dropped"
  enrolled_at?: string;
  start_date?: string;
  end_date?: string;
}

interface Assignment {
  id: string;
  batch_id: string;
  batch_name: string;       // injected at list endpoint
  batch_subject?: string;   // injected at list endpoint
  title: string;
  assignment_type?: string;
  max_marks?: number;
  assigned_at: string;
  due_date?: string;
  allow_late_submission: boolean;
  my_submission: {
    id: string;
    status: "submitted" | "graded" | "returned";
    submitted_at: string;
    is_late: boolean;
    marks_obtained?: number;
    feedback?: string;
  } | null;
}

interface AttBatch {
  batch_id: string;
  batch_name: string;
  batch_subject?: string;
  is_active: boolean;
  total_lectures: number;   // published lectures count
  marked_lectures: number;  // how many have been marked
  present: number;
  absent: number;
  percentage: number;       // 0.0–100.0, never NaN (server guards div/0)
}

interface HistoryAttempt {
  id: string;
  test_id: string;
  test_title: string;
  total_marks: number;
  attempt_number: number;
  submitted_at?: string;
  evaluation?: {
    total_marks_obtained: number;
    total_marks_possible: number;
    percentage: number;
    grade: string;
    evaluation_status: string;
  };
}

interface RecordSheet {
  id: string;
  batch_id: string;
  batch_name: string;
  batch_subject?: string;
  name: string;
  type: string;
  published_at?: string;
  columns: { id: string; name: string; data_type: string }[];
  my_cells: Record<string, string | null>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const fmtDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—";

const timeAgo = (iso: string) => {
  const ms = Date.now() - new Date(iso).getTime();
  const m  = Math.floor(ms / 60_000);
  if (m < 1)  return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d}d ago` : fmtDate(iso);
};

const SUBJECT_GRAD: Record<string, string> = {
  math:      "from-blue-500 to-indigo-600",
  maths:     "from-blue-500 to-indigo-600",
  physics:   "from-violet-500 to-purple-600",
  chemistry: "from-emerald-500 to-teal-600",
  biology:   "from-green-500 to-emerald-600",
  english:   "from-amber-500 to-orange-500",
  history:   "from-rose-500 to-pink-600",
  science:   "from-cyan-500 to-sky-600",
  computer:  "from-slate-500 to-slate-700",
  economics: "from-yellow-500 to-amber-600",
};
const subjectGrad = (s?: string) =>
  SUBJECT_GRAD[(s ?? "").toLowerCase()] ?? "from-indigo-500 to-purple-600";

const gradeStyle = (g?: string) => {
  if (!g) return { text: "text-slate-400", bg: "bg-slate-100 dark:bg-slate-800" };
  if (g.startsWith("A")) return { text: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-900/20" };
  if (g.startsWith("B")) return { text: "text-sky-600 dark:text-sky-400",     bg: "bg-sky-50 dark:bg-sky-900/20" };
  if (g.startsWith("C")) return { text: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/20" };
  return { text: "text-rose-600 dark:text-rose-400", bg: "bg-rose-50 dark:bg-rose-900/20" };
};

const pctRingColor = (pct: number) =>
  pct >= 75 ? "#10b981" : pct >= 60 ? "#f59e0b" : "#ef4444";

// ─────────────────────────────────────────────────────────────────────────────
// Attendance SVG Ring
// ─────────────────────────────────────────────────────────────────────────────

function AttRing({ pct, size = 52 }: { pct: number; size?: number }) {
  // Guard: clamp to 0–100, never allow NaN through
  const safePct = isNaN(pct) || pct == null ? 0 : Math.min(Math.max(Math.round(pct), 0), 100);
  const r     = size * 0.375;
  const circ  = 2 * Math.PI * r;
  const fill  = (safePct / 100) * circ;
  const sw    = size * 0.083;
  const cx    = size / 2;
  const cy    = size / 2;
  const color = pctRingColor(safePct);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="flex-shrink-0">
      {/* Track */}
      <circle cx={cx} cy={cy} r={r} fill="none"
        stroke="#e2e8f0" strokeWidth={sw}
        className="dark:stroke-slate-700" />
      {/* Fill */}
      <circle cx={cx} cy={cy} r={r} fill="none"
        stroke={color} strokeWidth={sw}
        strokeDasharray={`${fill} ${circ - fill}`}
        strokeDashoffset={circ / 4}
        strokeLinecap="round" />
      {/* Label */}
      <text
        x={cx} y={cy + size * 0.065}
        textAnchor="middle"
        fontSize={size * 0.185}
        fontWeight="800"
        fill={color}
        fontFamily="system-ui,sans-serif"
      >
        {safePct}%
      </text>
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Stat Card
// ─────────────────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, icon, color, href }: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
  color: string;
  href?: string;
}) {
  const card = (
    <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-3 overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 h-full">
      {/* Decorative bg blob */}
      <div className={`absolute -top-5 -right-5 w-20 h-20 rounded-full opacity-10 bg-gradient-to-br ${color}`} />
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center bg-gradient-to-br ${color} text-white shadow-sm`}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-black text-slate-900 dark:text-white leading-none mb-1">{value}</p>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</p>
        {sub && <p className="text-[10px] text-slate-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
  return href
    ? <Link href={href} className="block h-full">{card}</Link>
    : card;
}

// ─────────────────────────────────────────────────────────────────────────────
// Section shell
// ─────────────────────────────────────────────────────────────────────────────

function Section({ title, icon, href, linkLabel, loading, children }: {
  title: string;
  icon: React.ReactNode;
  href?: string;
  linkLabel?: string;
  loading?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className="text-slate-400 dark:text-slate-500">{icon}</span>
          <h2 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">{title}</h2>
        </div>
        {href && linkLabel && (
          <Link href={href}>
            <span className="flex items-center gap-1 text-[11px] font-semibold text-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors">
              {linkLabel} <ArrowRight className="w-3 h-3" />
            </span>
          </Link>
        )}
      </div>
      {/* Body */}
      {loading
        ? <div className="flex items-center justify-center p-10"><Loader2 className="w-5 h-5 animate-spin text-slate-300" /></div>
        : children
      }
    </div>
  );
}

function EmptyState({ icon, label, cta, href }: {
  icon: React.ReactNode; label: string; cta?: string; href?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-slate-400">
      <div className="opacity-20 mb-2">{icon}</div>
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
      {cta && href && (
        <Link href={href}><span className="mt-1.5 block text-xs text-indigo-500 hover:underline">{cta}</span></Link>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────

export default function StudentDashboard() {
  const api = useApi();

  const [batches,   setBatches]   = useState<BatchSummary[]>([]);
  const [asgns,     setAsgns]     = useState<Assignment[]>([]);
  const [attendance,setAttendance]= useState<AttBatch[]>([]);
  const [attempts,  setAttempts]  = useState<HistoryAttempt[]>([]);
  const [records,   setRecords]   = useState<RecordSheet[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [refreshing,setRefreshing]= useState(false);

  const loadAll = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    else        setRefreshing(true);

    const safe = async <T,>(p: Promise<any>, key = "data"): Promise<T[]> => {
      try {
        const res = await p;
        return (res as any)?.data?.[key] ?? (res as any)?.data ?? [];
      } catch { return []; }
    };

    const [b, a, att, r] = await Promise.all([
      safe<BatchSummary>(api.get(`${BASE}/batches`)),
      safe<Assignment>  (api.get(`${BASE}/assignments`)),
      safe<AttBatch>    (api.get(`${BASE}/attendance`)),
      safe<RecordSheet> (api.get(`${BASE}/records`)),
    ]);

    // Test attempts have their own nested shape
    let atts: HistoryAttempt[] = [];
    try {
      const res = await api.get(`${BASE}/tests/my-attempts`);
      atts = (res as any)?.data?.data ?? (res as any)?.data ?? [];
    } catch {}

    setBatches(b);
    setAsgns(a);
    setAttendance(att);
    setRecords(r);
    setAttempts(atts);

    setLoading(false);
    setRefreshing(false);
  }, [api]);

  useEffect(() => { loadAll(); }, []); // eslint-disable-line

  // ── Derived stats ──────────────────────────────────────────────────────────

  const stats = useMemo(() => {
    // Active batches — enrollment_status === "active"
    const activeBatches = batches.filter(b => b.enrollment_status === "active").length;

    // Pending assignments — those with no submission yet
    const pending = asgns.filter(a => !a.my_submission).length;

    // Avg attendance — use server-computed "percentage" field directly
    // Filter batches that have at least 1 marked lecture so we don't include 0/0
    const attWithData = attendance.filter(a => a.marked_lectures > 0);
    const avgAtt = attWithData.length > 0
      ? Math.round(attWithData.reduce((s, a) => s + a.percentage, 0) / attWithData.length)
      : null;

    // Tests
    const testsDone = attempts.filter(a => !!a.evaluation).length;
    const gradedArr  = attempts.filter(a => a.evaluation?.percentage != null);
    const avgScore   = gradedArr.length > 0
      ? Math.round(gradedArr.reduce((s, a) => s + a.evaluation!.percentage, 0) / gradedArr.length)
      : null;

    return { activeBatches, pending, avgAtt, testsDone, avgScore };
  }, [batches, asgns, attendance, attempts]);

  // Upcoming (unsubmitted) assignments sorted by due date
  const upcoming = useMemo(() =>
    asgns
      .filter(a => !a.my_submission)
      .sort((a, b) => {
        if (!a.due_date && !b.due_date) return 0;
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
      })
      .slice(0, 5),
    [asgns]
  );

  // Recent graded test attempts
  const recentTests = useMemo(() =>
    [...attempts]
      .filter(a => !!a.evaluation)
      .sort((a, b) =>
        new Date(b.submitted_at ?? 0).getTime() - new Date(a.submitted_at ?? 0).getTime()
      )
      .slice(0, 4),
    [attempts]
  );

  // Batches with at least 1 lecture (for attendance ring display)
  const attWithLectures  = useMemo(() => attendance.filter(a => a.total_lectures > 0), [attendance]);
  const attWithoutLectures = useMemo(() => attendance.filter(a => a.total_lectures === 0), [attendance]);

  // Active enrolled batches
  const activeBatches = useMemo(() =>
    batches.filter(b => b.enrollment_status === "active").slice(0, 3),
    [batches]
  );

  // Grade records with actual number values
  const gradeRecords = useMemo(() =>
    records
      .filter(s => s.columns.some(c => c.data_type === "number" && s.my_cells[c.id] != null))
      .slice(0, 4),
    [records]
  );

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-12">

      {/* ── Top bar ── */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-md shadow-violet-500/20 flex-shrink-0">
              <GraduationCap className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-black text-slate-900 dark:text-white tracking-tight leading-none">
                {greeting} 👋
              </h1>
              <p className="text-[11px] text-slate-400 mt-0.5">Here's a summary of your learning progress.</p>
            </div>
          </div>
          <button
            onClick={() => loadAll(true)}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all disabled:opacity-50 flex-shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-6 space-y-6">

        {/* ── Stat Cards ── */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-[108px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <StatCard
              label="My Batches" value={stats.activeBatches}
              sub="enrolled & active"
              icon={<Layers className="w-4 h-4" />}
              color="from-violet-500 to-purple-600"
              href="/my-batches"
            />
            <StatCard
              label="Due Soon" value={stats.pending}
              sub={stats.pending === 1 ? "assignment pending" : "assignments pending"}
              icon={<FileText className="w-4 h-4" />}
              color={stats.pending > 0 ? "from-rose-500 to-pink-600" : "from-emerald-500 to-teal-600"}
              href="/assignments"
            />
            <StatCard
              label="Avg Attendance"
              value={stats.avgAtt != null ? `${stats.avgAtt}%` : "—"}
              sub={stats.avgAtt == null ? "no lectures marked yet" : "across all batches"}
              icon={<CheckCircle className="w-4 h-4" />}
              color={
                stats.avgAtt == null ? "from-slate-400 to-slate-500"
                : stats.avgAtt >= 75 ? "from-emerald-500 to-teal-600"
                : stats.avgAtt >= 60 ? "from-amber-500 to-orange-500"
                :                      "from-rose-500 to-pink-600"
              }
              href="/attendance"
            />
            <StatCard
              label="Tests Taken" value={stats.testsDone}
              sub="completed"
              icon={<Award className="w-4 h-4" />}
              color="from-amber-500 to-orange-600"
              href="/tests"
            />
            <StatCard
              label="Avg Score"
              value={stats.avgScore != null ? `${stats.avgScore}%` : "—"}
              sub={stats.avgScore == null ? "no results yet" : "across all tests"}
              icon={<TrendingUp className="w-4 h-4" />}
              color={
                stats.avgScore == null ? "from-slate-400 to-slate-500"
                : stats.avgScore >= 75 ? "from-emerald-500 to-teal-600"
                : stats.avgScore >= 50 ? "from-blue-500 to-indigo-600"
                :                        "from-rose-500 to-pink-600"
              }
              href="/tests"
            />
          </div>
        )}

        {/* ── Attendance rings (only batches with lectures) ── */}
        {!loading && attWithLectures.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <CheckCircle className="w-3.5 h-3.5" /> Attendance by Batch
              </h2>
              <Link href="/attendance">
                <span className="flex items-center gap-1 text-[11px] font-semibold text-indigo-500 hover:underline">
                  View all <ArrowRight className="w-3 h-3" />
                </span>
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {attWithLectures.slice(0, 4).map(a => (
                <Link key={a.batch_id} href="/attendance">
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3 hover:shadow-sm hover:-translate-y-0.5 transition-all cursor-pointer">
                    {/* Ring uses server-computed percentage directly */}
                    <AttRing pct={a.percentage} size={52} />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate leading-tight">
                        {a.batch_name}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {a.present}/{a.total_lectures} attended
                      </p>
                      {a.batch_subject && (
                        <p className="text-[10px] text-slate-400">{a.batch_subject}</p>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Batches enrolled but no lectures yet — shown as small info pills */}
            {attWithoutLectures.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {attWithoutLectures.map(a => (
                  <div key={a.batch_id}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 text-[11px] text-slate-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                    {a.batch_name} — no lectures yet
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* No attendance data at all but batches exist — show a friendly note */}
        {!loading && attendance.length === 0 && batches.length > 0 && (
          <div className="flex items-center gap-3 px-4 py-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-2xl text-xs text-blue-700 dark:text-blue-300">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            Attendance data will appear here once your teacher starts marking lectures.
          </div>
        )}

        {/* ── Assignments + Tests ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* Upcoming Assignments */}
          <Section
            title="Upcoming Assignments"
            icon={<FileText className="w-3.5 h-3.5" />}
            href="/assignments"
            linkLabel="View all"
            loading={loading}
          >
            {upcoming.length === 0 ? (
              <EmptyState
                icon={<FileText className="w-8 h-8" />}
                label="No pending assignments"
                cta="Browse assignments →"
                href="/assignments"
              />
            ) : (
              <div className="py-1">
                {upcoming.map(a => {
                  const now     = Date.now();
                  const dueMs   = a.due_date ? new Date(a.due_date).getTime() : null;
                  const overdue = dueMs !== null && dueMs < now;
                  const soon    = dueMs !== null && dueMs > now && dueMs - now < 2 * 86_400_000;
                  return (
                    <Link key={a.id} href="/assignments">
                      <div className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          overdue ? "bg-rose-100 dark:bg-rose-900/20"
                          : soon  ? "bg-amber-100 dark:bg-amber-900/20"
                                  : "bg-violet-100 dark:bg-violet-900/20"
                        }`}>
                          <FileText className={`w-3.5 h-3.5 ${
                            overdue ? "text-rose-600" : soon ? "text-amber-600" : "text-violet-600"
                          }`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{a.title}</p>
                          <p className="text-[10px] text-slate-400 leading-snug">
                            {a.batch_name}
                            {a.max_marks ? ` · ${a.max_marks} marks` : ""}
                            {a.due_date && (
                              <span className={`ml-1.5 font-semibold ${overdue ? "text-rose-500" : soon ? "text-amber-500" : ""}`}>
                                {overdue ? `· Overdue (${fmtDate(a.due_date)})` : `· Due ${fmtDate(a.due_date)}`}
                              </span>
                            )}
                          </p>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 transition-colors flex-shrink-0" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </Section>

          {/* Recent Test Results */}
          <Section
            title="Recent Test Results"
            icon={<Award className="w-3.5 h-3.5" />}
            href="/tests"
            linkLabel="View all"
            loading={loading}
          >
            {recentTests.length === 0 ? (
              <EmptyState
                icon={<Award className="w-8 h-8" />}
                label="No test results yet"
                cta="View tests →"
                href="/tests"
              />
            ) : (
              <div className="py-1">
                {recentTests.map(attempt => {
                  const ev = attempt.evaluation!;
                  const gs = gradeStyle(ev.grade);
                  return (
                    <Link key={attempt.id} href="/tests">
                      <div className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${gs.bg}`}>
                          <Award className={`w-3.5 h-3.5 ${gs.text}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{attempt.test_title}</p>
                          <p className="text-[10px] text-slate-400">
                            {ev.total_marks_obtained}/{ev.total_marks_possible} marks
                            {attempt.submitted_at && ` · ${timeAgo(attempt.submitted_at)}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{ev.percentage}%</span>
                          <span className={`text-sm font-black ${gs.text}`}>{ev.grade}</span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </Section>
        </div>

        {/* ── My Batches ── */}
        {!loading && activeBatches.length > 0 && (
          <Section
            title="My Batches"
            icon={<Layers className="w-3.5 h-3.5" />}
            href="/my-batches"
            linkLabel={
              batches.filter(b => b.enrollment_status === "active").length > 3
                ? `View all (${batches.filter(b => b.enrollment_status === "active").length})`
                : "View all"
            }
            loading={loading}
          >
            {/* Uses "name" and "subject" — the real field names from /api/student/batches */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeBatches.map(b => (
                <Link key={b.id} href="/my-batches">
                  <div className="flex items-center gap-3 px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${subjectGrad(b.subject)} flex items-center justify-center flex-shrink-0 shadow-sm`}>
                      <span className="text-white text-[11px] font-black uppercase tracking-widest leading-none">
                        {(b.subject ?? "?").slice(0, 2)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{b.name}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{b.subject}</p>
                    </div>
                    <div className="flex items-center gap-4 text-right flex-shrink-0">
                      <div>
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{b.published_lectures}</p>
                        <p className="text-[10px] text-slate-400">lectures</p>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 transition-colors" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </Section>
        )}

        {/* ── Grade Snapshot ── */}
        {!loading && gradeRecords.length > 0 && (
          <Section
            title="My Grades"
            icon={<BarChart2 className="w-3.5 h-3.5" />}
            href="/my-records"
            linkLabel="View all"
            loading={loading}
          >
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {gradeRecords.map(sheet => {
                const numCols = sheet.columns
                  .filter(c => c.data_type === "number" && sheet.my_cells[c.id] != null)
                  .slice(0, 2);
                return (
                  <Link key={sheet.id} href="/my-records">
                    <div className="flex items-center gap-3 p-3 border border-slate-100 dark:border-slate-800 rounded-xl hover:border-indigo-200 dark:hover:border-indigo-800 hover:bg-indigo-50/30 dark:hover:bg-indigo-900/10 transition-all cursor-pointer">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{sheet.name}</p>
                        <p className="text-[10px] text-slate-400">{sheet.batch_name}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        {numCols.map(col => (
                          <div key={col.id} className="text-right">
                            <p className="text-base font-black text-indigo-600 dark:text-indigo-400">{sheet.my_cells[col.id]}</p>
                            <p className="text-[9px] text-slate-400 truncate max-w-[64px]">{col.name}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </Section>
        )}

        {/* ── Quick Links ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {([
            { label: "My Batches",  icon: <Layers      className="w-5 h-5" />, href: "/my-batches",  color: "from-violet-500 to-purple-600" },
            { label: "Assignments", icon: <FileText    className="w-5 h-5" />, href: "/assignments", color: "from-rose-500 to-pink-600" },
            { label: "Lecture Hub", icon: <Video       className="w-5 h-5" />, href: "/lecture-hub", color: "from-blue-500 to-indigo-600" },
            { label: "My Records",  icon: <BarChart2   className="w-5 h-5" />, href: "/my-records",  color: "from-teal-500 to-emerald-500" },
          ] as const).map(q => (
            <Link key={q.href} href={q.href}>
              <div className={`flex items-center gap-3 px-4 py-3.5 bg-gradient-to-br ${q.color} rounded-2xl text-white hover:opacity-90 hover:-translate-y-0.5 transition-all duration-150 shadow-sm`}>
                {q.icon}
                <span className="text-xs font-bold">{q.label}</span>
              </div>
            </Link>
          ))}
        </div>

      </div>
    </div>
  );
}