"use client";

/**
 * /my-tests — Student Test Portal
 *
 * Views:
 *   "list"    — all available tests with status
 *   "lobby"   — test info screen before starting
 *   "taking"  — full-screen MCQ test (TestTakingView component)
 *   "results" — post-submit score + answer review
 *   "history" — all past attempts
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle, AlertTriangle, ArrowLeft,
  BookOpen, Check, CheckCircle, ChevronRight, Clock,
  FileText, Flame, HelpCircle, History, Loader2,
  Lock, RefreshCw, Send, Shield, Star, Trophy,
  TrendingUp, X, Zap,
} from "lucide-react";
import toast from "react-hot-toast";
import { useApi } from "@/utils/api";
import TestTakingView from "../../../../components/test/TestTakingView";

const API = "http://localhost:8000/api/student/tests";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type View = "list" | "lobby" | "taking" | "results" | "history";
type QuestionType = "mcq" | "true_false" | "short_answer" | "essay";

interface TestSummary {
  id: string;
  title: string;
  description?: string;
  instructions?: string;
  total_marks: number;
  passing_marks?: number;
  duration_minutes?: number;
  question_count: number;
  max_attempts: number;
  attempts_used: number;
  available_from?: string;
  available_until?: string;
  show_results_immediately: boolean;
  allow_review: boolean;
  is_available: boolean;
  status: "available" | "upcoming" | "expired" | "inactive";
  attempt_status?: "submitted" | "timed_out" | "in_progress";
  can_attempt: boolean;
  has_in_progress: boolean;
  questions?: Question[];
}

interface Question {
  id: string;
  question_text: string;
  question_type: QuestionType;
  marks: number;
  order_index: number;
  options?: string[];
  is_required: boolean;
}

interface Attempt {
  id: string;
  test_id: string;
  attempt_number: number;
  started_at?: string;
  submitted_at?: string;
  time_taken_seconds?: number;
  is_submitted: boolean;
  is_timed_out: boolean;
  seconds_remaining?: number;
  answers?: Record<string, SavedAnswer>;
  evaluation?: Evaluation;
}

interface SavedAnswer {
  id: string;
  question_id: string;
  selected_option?: string;
  answer_text?: string;
  marks_obtained?: number;
  is_correct?: boolean;
  ai_feedback?: string;
  manual_feedback?: string;
  correct_answer?: string;
  model_answer?: string;
  question_text?: string;
  question_type?: string;
  marks?: number;
}

interface Evaluation {
  total_marks_obtained: number;
  total_marks_possible: number;
  percentage: number;
  grade: string;
  objective_marks: number;
  subjective_marks: number;
  evaluation_status: string;
  requires_manual_review: boolean;
}

interface HistoryAttempt {
  id: string;
  test_id: string;
  test_title: string;
  total_marks: number;
  attempt_number: number;
  submitted_at?: string;
  time_taken_seconds?: number;
  evaluation?: Evaluation;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const fmt = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—";

const fmtTime = (s?: number) => {
  if (!s) return "—";
  const m = Math.floor(s / 60), sec = s % 60;
  return `${m}m ${sec}s`;
};

const gradeInfo = (grade?: string, pct?: number) => {
  if (!grade) return { color: "text-slate-400", bg: "bg-slate-100 dark:bg-slate-800", emoji: "—" };
  if (grade.startsWith("A")) return { color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-900/20", emoji: "🏆" };
  if (grade.startsWith("B")) return { color: "text-sky-600 dark:text-sky-400", bg: "bg-sky-50 dark:bg-sky-900/20", emoji: "⭐" };
  if (grade.startsWith("C")) return { color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/20", emoji: "✅" };
  return { color: "text-rose-600 dark:text-rose-400", bg: "bg-rose-50 dark:bg-rose-900/20", emoji: "📚" };
};

const statusStyle = (s: string) => {
  switch (s) {
    case "available": return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400";
    case "upcoming":  return "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400";
    case "expired":   return "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400";
    default:          return "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400";
  }
};

const timerColor = (secs?: number) => {
  if (!secs) return "text-slate-500";
  if (secs < 60) return "text-rose-500 animate-pulse";
  if (secs < 300) return "text-amber-500";
  return "text-emerald-600 dark:text-emerald-400";
};

const fmtCountdown = (secs: number) => {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

// ─────────────────────────────────────────────────────────────────────────────
// Shared UI atoms
// ─────────────────────────────────────────────────────────────────────────────

const Pill: React.FC<{ label: string; className?: string }> = ({ label, className }) => (
  <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wide ${className}`}>{label}</span>
);

const StatBox: React.FC<{ label: string; value: React.ReactNode; sub?: string }> = ({ label, value, sub }) => (
  <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white/60 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 backdrop-blur-sm">
    <p className="text-2xl font-black text-slate-900 dark:text-white">{value}</p>
    {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mt-1">{label}</p>
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// Test List Card
// ─────────────────────────────────────────────────────────────────────────────

const TestCard: React.FC<{
  test: TestSummary;
  onOpen: () => void;
}> = ({ test, onOpen }) => {
  const attemptsLeft = test.max_attempts - (test.attempts_used ?? 0);
  const pctUsed = Math.min(100, (test.attempts_used / test.max_attempts) * 100);

  return (
    <div
      onClick={test.can_attempt || test.has_in_progress || test.attempt_status === "submitted" ? onOpen : undefined}
      className={`group relative flex flex-col gap-4 p-5 rounded-2xl border transition-all duration-200 ${
        test.can_attempt || test.has_in_progress
          ? "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-sky-400 dark:hover:border-sky-600 hover:shadow-lg hover:shadow-sky-500/10 cursor-pointer"
          : test.attempt_status === "submitted"
          ? "border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 cursor-pointer opacity-90"
          : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 opacity-60"
      }`}>

      {/* Status + type row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <Pill label={test.status} className={statusStyle(test.status)} />
          {test.has_in_progress && (
            <Pill label="In Progress" className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 animate-pulse" />
          )}
          {test.attempt_status === "submitted" && !test.can_attempt && (
            <Pill label="Completed" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" />
          )}
        </div>
        {!test.can_attempt && !test.has_in_progress && test.attempt_status !== "submitted" && (
          <Lock className="w-4 h-4 text-slate-400 flex-shrink-0" />
        )}
        {(test.can_attempt || test.has_in_progress) && (
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-sky-500 transition-colors flex-shrink-0 mt-0.5" />
        )}
      </div>

      {/* Title */}
      <div>
        <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">{test.title}</h3>
        {test.description && <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{test.description}</p>}
      </div>

      {/* Meta row */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1"><HelpCircle className="w-3.5 h-3.5" />{test.question_count} questions</span>
        <span className="flex items-center gap-1"><Star className="w-3.5 h-3.5" />{test.total_marks} marks</span>
        {test.duration_minutes && <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{test.duration_minutes} min</span>}
        {test.available_until && <span className="flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" />Due {fmt(test.available_until)}</span>}
      </div>

      {/* Attempts progress */}
      <div>
        <div className="flex justify-between text-xs text-slate-500 mb-1">
          <span>{test.attempts_used} of {test.max_attempts} attempt{test.max_attempts !== 1 ? "s" : ""} used</span>
          <span className={attemptsLeft > 0 ? "text-sky-600 dark:text-sky-400 font-medium" : "text-rose-500 font-medium"}>
            {attemptsLeft > 0 ? `${attemptsLeft} left` : "No attempts left"}
          </span>
        </div>
        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${pctUsed >= 100 ? "bg-rose-400" : "bg-sky-400"}`}
            style={{ width: `${pctUsed}%` }}
          />
        </div>
      </div>

      {/* CTA */}
      {test.has_in_progress && (
        <div className="flex items-center gap-2 text-sm font-semibold text-amber-600 dark:text-amber-400">
          <Flame className="w-4 h-4" /> Resume where you left off
        </div>
      )}
      {test.attempt_status === "submitted" && (
        <div className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
          <TrendingUp className="w-4 h-4" /> View results
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Lobby (pre-test info screen)
// ─────────────────────────────────────────────────────────────────────────────

const LobbyView: React.FC<{
  test: TestSummary;
  onBack: () => void;
  onStart: () => void;
  onViewResults: () => void;
  starting: boolean;
}> = ({ test, onBack, onStart, onViewResults, starting }) => {
  const attemptsLeft = test.max_attempts - (test.attempts_used ?? 0);

  return (
    <div className="space-y-6">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to tests
      </button>

      {/* Header card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-500 via-sky-600 to-indigo-700 p-8 text-white shadow-xl shadow-sky-500/20">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle at 70% 20%, white 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
        <div className="relative">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sky-200 text-sm font-medium">Test</p>
              <h1 className="text-2xl font-black">{test.title}</h1>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
            {[
              { label: "Questions", value: test.question_count },
              { label: "Total Marks", value: test.total_marks },
              { label: "Duration", value: test.duration_minutes ? `${test.duration_minutes}m` : "Untimed" },
              { label: "Passing", value: test.passing_marks ? `${test.passing_marks}m` : "—" },
            ].map(s => (
              <div key={s.label} className="bg-white/15 rounded-xl p-3 backdrop-blur-sm text-center">
                <p className="text-xl font-black">{s.value}</p>
                <p className="text-xs text-sky-200 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Instructions */}
      {test.instructions && (
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
            <BookOpen className="w-4 h-4" /> Instructions
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line">{test.instructions}</p>
        </div>
      )}

      {/* Rules */}
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2"><Shield className="w-4 h-4" /> Rules</p>
        {[
          test.duration_minutes ? `You have ${test.duration_minutes} minutes. Timer starts immediately when you begin.` : "This test has no time limit.",
          `You can use ${test.max_attempts} attempt${test.max_attempts !== 1 ? "s" : ""}. You have ${attemptsLeft} remaining.`,
          "Your answers are auto-saved every time you change them.",
          test.show_results_immediately ? "Results will be shown immediately after submission." : "Results will be available once your teacher evaluates the test.",
          test.allow_review ? "You can review your answers after submission." : "Answer review is not available for this test.",
        ].map((rule, i) => (
          <div key={i} className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-400">
            <div className="w-5 h-5 rounded-full bg-sky-100 dark:bg-sky-900/30 flex items-center justify-center text-sky-600 dark:text-sky-400 flex-shrink-0 mt-0.5">
              <span className="text-xs font-bold">{i + 1}</span>
            </div>
            {rule}
          </div>
        ))}
      </div>

      {/* Attempts info */}
      <div className="flex items-center gap-3 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${attemptsLeft > 0 ? "bg-sky-100 dark:bg-sky-900/30" : "bg-rose-100 dark:bg-rose-900/30"}`}>
          {attemptsLeft > 0 ? <Zap className="w-5 h-5 text-sky-600 dark:text-sky-400" /> : <Lock className="w-5 h-5 text-rose-500" />}
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-slate-800 dark:text-white">
            {attemptsLeft > 0 ? `${attemptsLeft} attempt${attemptsLeft !== 1 ? "s" : ""} remaining` : "No attempts remaining"}
          </p>
          <p className="text-xs text-slate-500">{test.attempts_used} of {test.max_attempts} submitted</p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        {(test.attempt_status === "submitted" || test.attempts_used > 0) && (
          <button onClick={onViewResults}
            className="flex-1 flex items-center justify-center gap-2 px-5 py-3 border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-400 hover:text-sky-600 text-sm font-semibold rounded-xl transition-all">
            <TrendingUp className="w-4 h-4" /> View Results
          </button>
        )}
        {test.has_in_progress && (
          <button onClick={onStart} disabled={starting}
            className="flex-1 flex items-center justify-center gap-2 px-5 py-3.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold rounded-xl shadow-lg shadow-amber-500/30 transition-all disabled:opacity-60">
            {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Flame className="w-4 h-4" />}
            {starting ? "Loading..." : "Resume Attempt"}
          </button>
        )}
        {test.can_attempt && !test.has_in_progress && (
          <button onClick={onStart} disabled={starting}
            className="flex-1 flex items-center justify-center gap-2 px-5 py-3.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold rounded-xl shadow-lg shadow-sky-500/30 transition-all disabled:opacity-60">
            {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            {starting ? "Starting..." : `Start Attempt ${test.attempts_used + 1}`}
          </button>
        )}
        {!test.can_attempt && !test.has_in_progress && test.attempt_status !== "submitted" && (
          <div className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-slate-100 dark:bg-slate-800 text-slate-500 text-sm font-semibold rounded-xl">
            <Lock className="w-4 h-4" />
            {test.status === "upcoming" ? "Not started yet" : test.status === "expired" ? "Test expired" : (test.attempts_used ?? 0) >= test.max_attempts ? "No attempts remaining" : "Test not available"}
          </div>
        )}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Results View
// ─────────────────────────────────────────────────────────────────────────────

const ResultsView: React.FC<{
  testId: string;
  testTitle: string;
  onBack: () => void;
  api: ReturnType<typeof useApi>;
}> = ({ testId, testTitle, onBack, api }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedAttempt, setSelectedAttempt] = useState(0);

  useEffect(() => {
    api.get(`${API}/${testId}/results`)
      .then(res => {
        setData((res as any).data);
      })
      .catch(() => toast.error("Failed to load results"))
      .finally(() => setLoading(false));
  }, [testId]);

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-24 gap-3">
      <Loader2 className="w-10 h-10 animate-spin text-sky-500" />
      <p className="text-slate-500 text-sm">Loading results...</p>
    </div>
  );

  if (!data || data.data.length === 0) return (
    <div className="text-center py-20 space-y-4">
      <Clock className="w-12 h-12 text-slate-300 mx-auto" />
      <p className="text-lg font-bold text-slate-700 dark:text-slate-300">Results Pending</p>
      <p className="text-sm text-slate-500">Your teacher hasn't evaluated this test yet. Check back soon.</p>
      <button onClick={onBack} className="flex items-center gap-1.5 mx-auto text-sm text-sky-600 hover:underline">
        <ArrowLeft className="w-4 h-4" /> Back to tests
      </button>
    </div>
  );

  const attempts: any[] = data.data;
  const attempt = attempts[selectedAttempt];
  const eval_ = attempt?.evaluation;
  const gi = gradeInfo(eval_?.grade, eval_?.percentage);

  return (
    <div className="space-y-6">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to tests
      </button>

      <h1 className="text-xl font-black text-slate-900 dark:text-white">{testTitle} — Results</h1>

      {/* Attempt selector */}
      {attempts.length > 1 && (
        <div className="flex gap-2">
          {attempts.map((a, i) => (
            <button key={a.id} onClick={() => setSelectedAttempt(i)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${selectedAttempt === i ? "bg-sky-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-sky-50"}`}>
              Attempt {a.attempt_number}
            </button>
          ))}
        </div>
      )}

      {/* Score card */}
      {eval_ ? (
        <div className={`p-6 rounded-3xl ${gi.bg} border border-current/10`}>
          <div className="flex items-center gap-4">
            <div className="text-5xl">{gi.emoji}</div>
            <div className="flex-1">
              <p className={`text-5xl font-black ${gi.color}`}>{eval_.grade}</p>
              <p className="text-slate-600 dark:text-slate-400 text-sm mt-1">{eval_.evaluation_status === "completed" ? "Evaluation complete" : "Awaiting manual review"}</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 mt-5">
            <StatBox label="Score" value={`${eval_.total_marks_obtained}/${eval_.total_marks_possible}`} />
            <StatBox label="Percentage" value={`${eval_.percentage}%`} />
            <StatBox label="Time" value={fmtTime(attempt.time_taken_seconds)} />
          </div>
          {eval_.requires_manual_review && (
            <div className="mt-4 flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400">
              <AlertCircle className="w-3.5 h-3.5" /> Some answers are pending manual review — your score may update.
            </div>
          )}
        </div>
      ) : (
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-center">
          <Clock className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="font-semibold text-slate-700 dark:text-slate-300">Evaluation Pending</p>
          <p className="text-sm text-slate-500 mt-1">Your teacher will evaluate and release results soon.</p>
        </div>
      )}

      {/* Answer review */}
      {data.show_results && attempt.answers && attempt.answers.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Answer Review</p>
          {attempt.answers.map((ans: any, idx: number) => (
            <div key={ans.id} className={`p-4 rounded-2xl border ${
              ans.is_correct === true ? "border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-900/10" :
              ans.is_correct === false ? "border-rose-200 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-900/10" :
              "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            }`}>
              <div className="flex items-start justify-between gap-3 mb-2">
                <p className="text-xs text-slate-500 font-semibold">Q{idx + 1} · {ans.question_type?.replace("_", " ")} · {ans.marks}m</p>
                {ans.marks_obtained != null && (
                  <span className={`text-sm font-bold ${ans.is_correct ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
                    {ans.marks_obtained}/{ans.marks}
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold text-slate-800 dark:text-white mb-3">{ans.question_text}</p>

              {/* Student answer */}
              <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 text-sm mb-2">
                <p className="text-xs text-slate-400 font-semibold mb-1">Your answer:</p>
                <p className={`font-medium ${ans.is_correct ? "text-emerald-700 dark:text-emerald-300" : "text-slate-700 dark:text-slate-300"}`}>
                  {ans.selected_option || ans.answer_text || <span className="italic text-slate-400">Not answered</span>}
                </p>
              </div>

              {/* Correct answer */}
              {ans.correct_answer && ans.is_correct === false && (
                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl border border-emerald-200 dark:border-emerald-800 text-sm mb-2">
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mb-1">Correct answer:</p>
                  <p className="text-emerald-700 dark:text-emerald-300 font-medium">{ans.correct_answer}</p>
                </div>
              )}

              {/* Model answer for essay/short */}
              {ans.model_answer && (
                <div className="p-2.5 bg-sky-50 dark:bg-sky-900/20 rounded-xl border border-sky-200 dark:border-sky-800 text-sm mb-2">
                  <p className="text-xs text-sky-600 dark:text-sky-400 font-semibold mb-1">Model answer:</p>
                  <p className="text-sky-700 dark:text-sky-300 text-xs leading-relaxed">{ans.model_answer}</p>
                </div>
              )}

              {/* AI feedback */}
              {ans.ai_feedback && (
                <div className="flex gap-2 text-xs text-slate-600 dark:text-slate-400 mt-2">
                  <Zap className="w-3.5 h-3.5 text-violet-400 flex-shrink-0 mt-0.5" />
                  {ans.ai_feedback}
                </div>
              )}
              {ans.manual_feedback && (
                <div className="flex gap-2 text-xs text-slate-600 dark:text-slate-400 mt-1">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0 mt-0.5" />
                  Teacher: {ans.manual_feedback}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {!data.show_results && (
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-center">
          <Lock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-500">Answer review is not enabled for this test.</p>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// History View
// ─────────────────────────────────────────────────────────────────────────────

const HistoryView: React.FC<{
  onBack: () => void;
  api: ReturnType<typeof useApi>;
}> = ({ onBack, api }) => {
  const [attempts, setAttempts] = useState<HistoryAttempt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`${API}/my-attempts`)
      .then(res => setAttempts((res as any).data.data ?? []))
      .catch(() => toast.error("Failed to load history"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
        <History className="w-5 h-5 text-sky-500" /> My Attempt History
      </h1>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-sky-500" /></div>
      ) : attempts.length === 0 ? (
        <div className="flex flex-col items-center py-20 text-slate-400 gap-3">
          <FileText className="w-12 h-12 opacity-30" />
          <p>No submitted attempts yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {attempts.map(a => {
            const gi = gradeInfo(a.evaluation?.grade, a.evaluation?.percentage);
            return (
              <div key={a.id} className="flex items-center gap-4 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl ${gi.bg} flex-shrink-0`}>
                  {gi.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{a.test_title}</p>
                  <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                    <span>Attempt {a.attempt_number}</span>
                    <span>{fmt(a.submitted_at)}</span>
                    <span>{fmtTime(a.time_taken_seconds)}</span>
                  </div>
                </div>
                {a.evaluation ? (
                  <div className="text-right flex-shrink-0">
                    <p className={`text-lg font-black ${gi.color}`}>{a.evaluation.grade}</p>
                    <p className="text-xs text-slate-500">{a.evaluation.percentage}%</p>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg flex-shrink-0">Pending</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

export default function MyTestsPage() {
  const api = useApi();
  const [view, setView] = useState<View>("list");
  const [tests, setTests] = useState<TestSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTest, setSelectedTest] = useState<TestSummary | null>(null);
  const [currentAttempt, setCurrentAttempt] = useState<Attempt | null>(null);
  const [starting, setStarting] = useState(false);

  const loadTests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(API);
      setTests((res as any).data.data ?? []);
    } catch {
      toast.error("Failed to load tests");
    } finally { setLoading(false); }
  }, [api]);

  useEffect(() => { loadTests(); }, []);

  const openTest = async (test: TestSummary) => {
    // Show lobby immediately with list-level data (has can_attempt etc)
    setSelectedTest(test);
    setView("lobby");
    // Then enrich with full details (questions) in background
    try {
      const res = await api.get(`${API}/${test.id}`);
      const detail = (res as any).data.data as TestSummary;
      // Merge: prefer detail fields but keep list-level attempt state if detail is missing
      setSelectedTest(prev => ({
        ...prev!,
        ...detail,
        can_attempt: detail.can_attempt ?? prev!.can_attempt,
        has_in_progress: detail.has_in_progress ?? prev!.has_in_progress,
        attempts_used: detail.attempts_used ?? prev!.attempts_used,
        attempt_status: detail.attempt_status ?? prev!.attempt_status,
      }));
    } catch {
      // keep list-level data already set
    }
  };

  const startTest = async () => {
    if (!selectedTest) return;
    setStarting(true);
    try {
      const res = await api.post(`${API}/${selectedTest.id}/start`, {});
      const attempt = (res as any).data.data as Attempt;
      setCurrentAttempt(attempt);

      // If test has in-progress answers, load them
      if ((res as any).data.resumed) {
        try {
          const saved = await api.get(`${API}/${selectedTest.id}/attempt`);
          setCurrentAttempt((saved as any).data.data as Attempt);
        } catch {}
      }

      setView("taking");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail ?? "Failed to start test");
    } finally { setStarting(false); }
  };

  const onSubmitted = async () => {
    setView("results");
    // Refresh test list in background
    loadTests();
  };

  // Group tests
  const available = tests.filter(t => t.is_available || t.has_in_progress);
  const completed = tests.filter(t => t.attempt_status === "submitted" && !t.can_attempt && !t.has_in_progress);
  const other = tests.filter(t => !t.is_available && !t.has_in_progress && t.attempt_status !== "submitted");

  if (view === "taking" && selectedTest && currentAttempt) {
    return (
      <TestTakingView
        test={{
          id: selectedTest.id,
          title: selectedTest.title,
          total_marks: selectedTest.total_marks,
          duration_minutes: selectedTest.duration_minutes,
          questions: (selectedTest.questions ?? []).map(q => ({
            id: q.id,
            question_text: q.question_text,
            question_type: q.question_type ?? "mcq",
            marks: q.marks,
            options: q.options,
            order_index: q.order_index ?? 0,
            is_required: q.is_required ?? true,
          })),
        }}
        attempt={{
          id: currentAttempt.id,
          test_id: currentAttempt.test_id,
          attempt_number: currentAttempt.attempt_number,
          seconds_remaining: currentAttempt.seconds_remaining,
          answers: currentAttempt.answers
            ? Object.fromEntries(
                Object.entries(currentAttempt.answers).map(([k, v]: [string, any]) => [
                  k,
                  { selected_option: v.selected_option, answer_text: v.answer_text },
                ])
              )
            : {},
        }}
        onSubmitted={onSubmitted}
        onExit={() => setView("lobby")}
        api={api}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="px-6 py-6">

        {view === "lobby" && selectedTest ? (
          <LobbyView
            test={selectedTest}
            onBack={() => { setView("list"); setSelectedTest(null); }}
            onStart={startTest}
            onViewResults={() => setView("results")}
            starting={starting}
          />
        ) : view === "results" && selectedTest ? (
          <ResultsView
            testId={selectedTest.id}
            testTitle={selectedTest.title}
            onBack={() => { setView("list"); loadTests(); }}
            api={api}
          />
        ) : view === "history" ? (
          <HistoryView
            onBack={() => setView("list")}
            api={api}
          />
        ) : (
          /* LIST VIEW */
          <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-black text-slate-900 dark:text-white">My Tests</h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">View and take tests from your enrolled batches</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setView("history")}
                  className="flex items-center gap-1.5 px-3 py-2 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl transition-all">
                  <History className="w-4 h-4" /> History
                </button>
                <button onClick={loadTests}
                  className="flex items-center gap-1.5 px-3 py-2 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl transition-all">
                  <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
                </button>
              </div>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-24 gap-3">
                <Loader2 className="w-10 h-10 animate-spin text-sky-500" />
                <p className="text-slate-500 text-sm">Loading your tests...</p>
              </div>
            ) : tests.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 gap-4 text-slate-400">
                <BookOpen className="w-14 h-14 opacity-30" />
                <p className="text-lg font-semibold">No tests yet</p>
                <p className="text-sm">Your teacher hasn't assigned any tests to your batch.</p>
              </div>
            ) : (
              <>
                {/* Available / In Progress */}
                {available.length > 0 && (
                  <section className="space-y-3">
                    <h2 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Available Now ({available.length})
                    </h2>
                    {available.map(t => <TestCard key={t.id} test={t} onOpen={() => openTest(t)} />)}
                  </section>
                )}

                {/* Completed */}
                {completed.length > 0 && (
                  <section className="space-y-3">
                    <h2 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <Trophy className="w-3.5 h-3.5 text-amber-400" /> Completed ({completed.length})
                    </h2>
                    {completed.map(t => <TestCard key={t.id} test={t} onOpen={() => { setSelectedTest(t); setView("results"); }} />)}
                  </section>
                )}

                {/* Other (upcoming / expired / inactive) */}
                {other.length > 0 && (
                  <section className="space-y-3">
                    <h2 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Other ({other.length})</h2>
                    {other.map(t => <TestCard key={t.id} test={t} onOpen={() => openTest(t)} />)}
                  </section>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}