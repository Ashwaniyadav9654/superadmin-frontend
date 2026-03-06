"use client";

/**
 * TestTakingView.tsx
 * Full-screen MCQ test taking component.
 * Used by /my-tests when a student starts or resumes an attempt.
 *
 * Props:
 *   test         — test details including questions array
 *   attempt      — the in-progress attempt (with seconds_remaining)
 *   onSubmitted  — called after successful submission
 *   onExit       — called if student exits before submitting
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle, ArrowLeft, ArrowRight, Check,
  CheckCircle, Clock, Loader2, Send, X, Zap,
} from "lucide-react";
import toast from "react-hot-toast";

const API = "http://localhost:8000/api/student/tests";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface TakingQuestion {
  id: string;
  question_text: string;
  question_type: string;
  marks: number;
  options?: string[] | null;
  order_index: number;
  is_required: boolean;
}

export interface TakingAttempt {
  id: string;
  test_id: string;
  attempt_number: number;
  seconds_remaining?: number;
  answers?: Record<string, { selected_option?: string; answer_text?: string }>;
}

export interface TakingTest {
  id: string;
  title: string;
  total_marks: number;
  duration_minutes?: number;
  questions: TakingQuestion[];
}

interface Props {
  test: TakingTest;
  attempt: TakingAttempt;
  onSubmitted: () => void;
  onExit: () => void;
  api: {
    post: (url: string, body: any) => Promise<any>;
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const fmtCountdown = (secs: number): string => {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

// MCQ letter options
const LETTERS = ["A", "B", "C", "D", "E"];

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export default function TestTakingView({ test, attempt, onSubmitted, onExit, api }: Props) {
  const questions = test.questions ?? [];
  const totalQ = questions.length;

  // ── State ──────────────────────────────────────────────────────────────────
  const [currentIdx, setCurrentIdx] = useState(0);

  // answers: questionId → selected letter (A/B/C/D)
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    if (attempt.answers) {
      Object.entries(attempt.answers).forEach(([qid, a]) => {
        if (a.selected_option) init[qid] = a.selected_option;
      });
    }
    return init;
  });

  const [secondsLeft, setSecondsLeft] = useState<number | undefined>(
    attempt.seconds_remaining !== undefined && attempt.seconds_remaining !== null
      ? attempt.seconds_remaining
      : test.duration_minutes
      ? test.duration_minutes * 60
      : undefined
  );

  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("saved");
  const [submitting, setSubmitting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showNav, setShowNav] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasAutoSubmitted = useRef(false);

  const currentQ = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const unanswered = totalQ - answeredCount;

  // ── Timer ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (secondsLeft === undefined) return;
    if (secondsLeft <= 0) {
      if (!hasAutoSubmitted.current) {
        hasAutoSubmitted.current = true;
        toast.error("Time's up! Submitting...");
        doSubmit(true);
      }
      return;
    }
    const t = setTimeout(() => setSecondsLeft(s => (s !== undefined ? s - 1 : s)), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  // ── Auto-save ──────────────────────────────────────────────────────────────
  const saveAnswer = useCallback(
    (qid: string, option: string) => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      setSaveState("saving");
      saveTimer.current = setTimeout(async () => {
        try {
          await api.post(`${API}/${test.id}/attempt/save`, {
            answers: [{ question_id: qid, selected_option: option }],
          });
          setSaveState("saved");
        } catch {
          setSaveState("idle"); // will retry on next change
        }
      }, 500);
    },
    [api, test.id]
  );

  const pickAnswer = (qid: string, letter: string) => {
    setAnswers(prev => ({ ...prev, [qid]: letter }));
    saveAnswer(qid, letter);
  };

  // ── Submit ─────────────────────────────────────────────────────────────────
  const doSubmit = async (auto = false) => {
    setSubmitting(true);
    try {
      const res = await api.post(`${API}/${test.id}/attempt/submit`, {});
      const d = (res as any).data;
      if (d?.evaluation) {
        // show_results_immediately: server evaluated on the spot — show score right away
        const ev = d.evaluation;
        toast.success(
          `Submitted! Score: ${ev.total_marks_obtained}/${ev.total_marks_possible} · ${ev.percentage}% · Grade ${ev.grade}`,
          { duration: 8000 }
        );
      } else if (!auto) {
        toast.success("Test submitted!");
      }
      onSubmitted();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail ?? "Submit failed");
      setSubmitting(false);
    }
  };

  // ── Timer colour ───────────────────────────────────────────────────────────
  const timerCls =
    secondsLeft === undefined
      ? "bg-slate-100 text-slate-600"
      : secondsLeft < 60
      ? "bg-rose-100 text-rose-600 animate-pulse"
      : secondsLeft < 300
      ? "bg-amber-100 text-amber-700"
      : "bg-emerald-100 text-emerald-700";

  // ── Progress ───────────────────────────────────────────────────────────────
  const pct = totalQ > 0 ? Math.round((answeredCount / totalQ) * 100) : 0;

  // ── Render ─────────────────────────────────────────────────────────────────
  if (totalQ === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 gap-4 text-slate-500">
        <AlertTriangle className="w-10 h-10 text-amber-400" />
        <p className="font-semibold">No questions found for this test.</p>
        <button onClick={onExit} className="text-sky-600 hover:underline text-sm">Go back</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen max-h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 select-none">

      {/* ── Top bar ─────────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 flex items-center gap-3 px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm">

        {/* Exit */}
        <button
          onClick={onExit}
          className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors flex-shrink-0"
        >
          <X className="w-4 h-4" /> Exit
        </button>

        {/* Title + progress */}
        <div className="flex-1 min-w-0 mx-2">
          <p className="text-sm font-bold text-slate-900 dark:text-white truncate leading-tight">{test.title}</p>
          <div className="flex items-center gap-2 mt-1">
            <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-500 rounded-full transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-xs text-slate-400 flex-shrink-0">{answeredCount}/{totalQ}</span>
          </div>
        </div>

        {/* Save state */}
        <div className={`flex items-center gap-1 text-xs flex-shrink-0 transition-all ${saveState === "saving" ? "text-amber-500" : "text-emerald-500"}`}>
          {saveState === "saving"
            ? <><Loader2 className="w-3 h-3 animate-spin" />Saving</>
            : <><Check className="w-3 h-3" />Saved</>
          }
        </div>

        {/* Timer */}
        {secondsLeft !== undefined && (
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono font-bold text-sm flex-shrink-0 ${timerCls}`}>
            <Clock className="w-3.5 h-3.5" />
            {fmtCountdown(secondsLeft)}
          </div>
        )}

        {/* Submit */}
        <button
          onClick={() => setShowConfirm(true)}
          disabled={submitting}
          className="flex items-center gap-1.5 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold rounded-xl transition-all disabled:opacity-60 flex-shrink-0 shadow-sm"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          Submit
        </button>
      </div>

      {/* ── Main layout ─────────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── Sidebar: question grid ─────────────────────────────────────────── */}
        <aside className="hidden md:flex flex-col w-52 flex-shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 overflow-y-auto">
          <div className="p-3 border-b border-slate-100 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Questions</p>
          </div>
          <div className="p-3 grid grid-cols-4 gap-1.5">
            {questions.map((q, i) => {
              const done = !!answers[q.id];
              const active = i === currentIdx;
              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentIdx(i)}
                  className={`aspect-square rounded-lg text-xs font-bold transition-all ${
                    active
                      ? "bg-sky-600 text-white shadow"
                      : done
                      ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-sky-50 hover:text-sky-600"
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="mt-auto p-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <div className="w-3 h-3 rounded bg-emerald-200 dark:bg-emerald-900 flex-shrink-0" />
              Answered ({answeredCount})
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <div className="w-3 h-3 rounded bg-slate-200 dark:bg-slate-700 flex-shrink-0" />
              Pending ({unanswered})
            </div>
          </div>
        </aside>

        {/* ── Question panel ─────────────────────────────────────────────────── */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">

            {/* Question card */}
            {currentQ && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">

                {/* Question header */}
                <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-sky-600 text-white text-sm font-black flex items-center justify-center flex-shrink-0">
                      {currentIdx + 1}
                    </span>
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-semibold">
                        MCQ
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span className="font-semibold">{currentQ.marks}</span> mark{currentQ.marks !== 1 ? "s" : ""}
                    <span className="text-slate-300 mx-1">·</span>
                    <span>{currentIdx + 1} of {totalQ}</span>
                  </div>
                </div>

                {/* Question text */}
                <div className="px-6 py-5">
                  <p className="text-base font-semibold text-slate-900 dark:text-white leading-relaxed">
                    {currentQ.question_text}
                  </p>
                </div>

                {/* Options */}
                <div className="px-6 pb-6 space-y-2.5">
                  {(currentQ.options && currentQ.options.length > 0
                    ? currentQ.options
                    : []
                  ).map((opt, oi) => {
                    const letter = LETTERS[oi] ?? String(oi + 1);
                    const selected = answers[currentQ.id] === letter;
                    return (
                      <button
                        key={oi}
                        onClick={() => pickAnswer(currentQ.id, letter)}
                        className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl border-2 text-left transition-all duration-150 ${
                          selected
                            ? "border-sky-500 bg-sky-50 dark:bg-sky-900/25 shadow-sm"
                            : "border-slate-200 dark:border-slate-700 hover:border-sky-300 dark:hover:border-sky-700 hover:bg-sky-50/50 dark:hover:bg-sky-900/10"
                        }`}
                      >
                        {/* Letter badge */}
                        <span
                          className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-black flex-shrink-0 transition-all ${
                            selected
                              ? "border-sky-500 bg-sky-500 text-white"
                              : "border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          {letter}
                        </span>
                        {/* Option text */}
                        <span
                          className={`text-sm leading-snug transition-colors ${
                            selected
                              ? "text-sky-800 dark:text-sky-200 font-medium"
                              : "text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {opt}
                        </span>
                        {/* Check icon */}
                        {selected && (
                          <CheckCircle className="w-4 h-4 text-sky-500 ml-auto flex-shrink-0" />
                        )}
                      </button>
                    );
                  })}

                  {/* Fallback: no options */}
                  {(!currentQ.options || currentQ.options.length === 0) && (
                    <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 text-sm">
                      ⚠️ No options available for this question. Please contact your teacher.
                    </div>
                  )}
                </div>

                {/* Nav footer */}
                <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                  <button
                    onClick={() => setCurrentIdx(i => Math.max(0, i - 1))}
                    disabled={currentIdx === 0}
                    className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-sky-400 hover:text-sky-600 disabled:opacity-30 transition-all"
                  >
                    <ArrowLeft className="w-4 h-4" /> Prev
                  </button>

                  {/* Mobile: current question indicator */}
                  <span className="text-xs text-slate-400 md:hidden">
                    {currentIdx + 1} / {totalQ}
                  </span>

                  {currentIdx < totalQ - 1 ? (
                    <button
                      onClick={() => setCurrentIdx(i => Math.min(totalQ - 1, i + 1))}
                      className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-sky-600 dark:text-sky-400 border border-sky-300 dark:border-sky-700 rounded-xl hover:bg-sky-50 dark:hover:bg-sky-900/20 transition-all"
                    >
                      Next <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={() => setShowConfirm(true)}
                      className="flex items-center gap-1.5 px-5 py-2 text-sm font-bold bg-sky-600 hover:bg-sky-700 text-white rounded-xl shadow-sm transition-all"
                    >
                      <Send className="w-4 h-4" /> Submit Test
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Mobile question grid */}
            <div className="md:hidden">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Jump to question</p>
              <div className="flex flex-wrap gap-1.5">
                {questions.map((q, i) => {
                  const done = !!answers[q.id];
                  const active = i === currentIdx;
                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentIdx(i)}
                      className={`w-9 h-9 rounded-lg text-xs font-bold transition-all ${
                        active
                          ? "bg-sky-600 text-white"
                          : done
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            </div>

          </div>
        </main>
      </div>

      {/* ── Submit confirmation modal ──────────────────────────────────────── */}
      {showConfirm && (
        <div className="fixed inset-0 z-[100001] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => !submitting && setShowConfirm(false)}
          />
          <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">

            {/* Header */}
            <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-100 dark:border-slate-800">
              <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">Submit Test?</p>
                <p className="text-xs text-slate-500 mt-0.5">You can't change answers after submitting.</p>
              </div>
            </div>

            {/* Body */}
            <div className="px-6 py-5 space-y-3">
              {/* Summary */}
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col items-center p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl">
                  <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">{answeredCount}</span>
                  <span className="text-xs text-emerald-700 dark:text-emerald-500 mt-0.5">Answered</span>
                </div>
                <div className={`flex flex-col items-center p-3 rounded-xl ${unanswered > 0 ? "bg-rose-50 dark:bg-rose-900/20" : "bg-slate-50 dark:bg-slate-800"}`}>
                  <span className={`text-xl font-black ${unanswered > 0 ? "text-rose-500" : "text-slate-400"}`}>{unanswered}</span>
                  <span className={`text-xs mt-0.5 ${unanswered > 0 ? "text-rose-600 dark:text-rose-400" : "text-slate-400"}`}>Unanswered</span>
                </div>
              </div>

              {unanswered > 0 && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-xs text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                  {unanswered} unanswered question{unanswered !== 1 ? "s" : ""} will score zero.
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-2 px-6 pb-5">
              <button
                onClick={() => setShowConfirm(false)}
                disabled={submitting}
                className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-sm font-semibold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all disabled:opacity-60"
              >
                Review
              </button>
              <button
                onClick={() => { setShowConfirm(false); doSubmit(); }}
                disabled={submitting}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold rounded-xl transition-all disabled:opacity-60 shadow-sm"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {submitting ? "Submitting..." : "Submit"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}