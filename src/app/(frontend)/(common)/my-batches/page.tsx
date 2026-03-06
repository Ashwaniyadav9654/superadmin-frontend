"use client";

/**
 * My Batches — Student View
 * ─────────────────────────
 * Shows all batches the student is enrolled in with lecture and attendance stats.
 * Backend: GET /api/student/batches
 */

import React, { useEffect, useState } from "react";
import {
  BookOpen, Calendar, ChevronRight, Clock,
  GraduationCap, Layers, Loader2, Mic,
  TrendingUp, Users, AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { useApi } from "@/utils/api";

const API = "http://localhost:8000/api/student/batches";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface Batch {
  id: string;
  name: string;
  subject: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  is_active: boolean;
  enrolled_count: number;
  published_lectures: number;
  enrollment_status: string;
  enrolled_at?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const fmt = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : null;

const SUBJECT_COLORS: Record<string, string> = {
  math: "from-blue-500 to-indigo-600",
  maths: "from-blue-500 to-indigo-600",
  physics: "from-violet-500 to-purple-600",
  chemistry: "from-emerald-500 to-teal-600",
  biology: "from-green-500 to-emerald-600",
  english: "from-amber-500 to-orange-600",
  history: "from-rose-500 to-pink-600",
  science: "from-cyan-500 to-sky-600",
  computer: "from-slate-500 to-slate-700",
  economics: "from-yellow-500 to-amber-600",
};

const getSubjectGradient = (subject: string) => {
  const key = subject.toLowerCase().split(" ")[0];
  return SUBJECT_COLORS[key] ?? "from-indigo-500 to-indigo-700";
};

const getInitials = (name: string) =>
  name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

// ─────────────────────────────────────────────────────────────────────────────
// Batch Card
// ─────────────────────────────────────────────────────────────────────────────

function BatchCard({ batch, onClick }: { batch: Batch; onClick: () => void }) {
  const gradient = getSubjectGradient(batch.subject);

  return (
    <div
      onClick={onClick}
      className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden cursor-pointer hover:shadow-lg hover:shadow-indigo-500/8 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all duration-200"
    >
      {/* Colour stripe header */}
      <div className={`bg-gradient-to-r ${gradient} px-5 py-4 flex items-center justify-between`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center text-white font-black text-sm">
            {getInitials(batch.name)}
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-tight">{batch.name}</p>
            <p className="text-white/70 text-xs mt-0.5">{batch.subject}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {batch.is_active ? (
            <span className="px-2.5 py-1 rounded-full bg-white/20 text-white text-xs font-semibold backdrop-blur">
              Active
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-full bg-black/20 text-white/70 text-xs font-semibold">
              Inactive
            </span>
          )}
          <ChevronRight className="w-4 h-4 text-white/60 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
        </div>
      </div>

      {/* Body */}
      <div className="p-4">
        {batch.description && (
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 line-clamp-2 leading-relaxed">
            {batch.description}
          </p>
        )}

        {/* Stats grid */}
        <div className="grid grid-cols-3 gap-2 mb-3">
          <div className="flex flex-col items-center p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
            <Mic className="w-3.5 h-3.5 text-indigo-400 mb-1" />
            <span className="text-base font-black text-slate-900 dark:text-white">{batch.published_lectures}</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Lectures</span>
          </div>
          <div className="flex flex-col items-center p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
            <Users className="w-3.5 h-3.5 text-indigo-400 mb-1" />
            <span className="text-base font-black text-slate-900 dark:text-white">{batch.enrolled_count}</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Students</span>
          </div>
          <div className="flex flex-col items-center p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
            <GraduationCap className="w-3.5 h-3.5 text-emerald-400 mb-1" />
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 capitalize">{batch.enrollment_status}</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Status</span>
          </div>
        </div>

        {/* Dates */}
        <div className="flex items-center gap-4 text-xs text-slate-400 flex-wrap">
          {batch.enrolled_at && (
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              Joined {fmt(batch.enrolled_at)}
            </span>
          )}
          {batch.start_date && (
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {fmt(batch.start_date)}
              {batch.end_date ? ` → ${fmt(batch.end_date)}` : ""}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Batch Detail Drawer (slide-in panel)
// ─────────────────────────────────────────────────────────────────────────────

function BatchDetail({ batch, onClose }: { batch: Batch; onClose: () => void }) {
  const gradient = getSubjectGradient(batch.subject);

  return (
    <div className="fixed inset-0 z-[10000] flex">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="relative ml-auto w-full max-w-sm bg-white dark:bg-slate-900 h-full overflow-y-auto shadow-2xl flex flex-col">
        {/* Header */}
        <div className={`bg-gradient-to-br ${gradient} px-6 py-8 flex-shrink-0`}>
          <button
            onClick={onClose}
            className="text-white/70 hover:text-white text-xs font-semibold mb-4 flex items-center gap-1"
          >
            ← Back
          </button>
          <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-white font-black text-lg mb-3">
            {getInitials(batch.name)}
          </div>
          <h2 className="text-white font-black text-xl leading-tight">{batch.name}</h2>
          <p className="text-white/70 text-sm mt-1">{batch.subject}</p>
          {batch.is_active ? (
            <span className="inline-block mt-3 px-3 py-1 bg-white/20 rounded-full text-white text-xs font-semibold">
              ✓ Active Batch
            </span>
          ) : (
            <span className="inline-block mt-3 px-3 py-1 bg-black/20 rounded-full text-white/60 text-xs font-semibold">
              Inactive
            </span>
          )}
        </div>

        <div className="flex-1 p-6 space-y-5">
          {/* Description */}
          {batch.description && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">About</p>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{batch.description}</p>
            </div>
          )}

          {/* Stats */}
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Stats</p>
            <div className="space-y-2.5">
              {[
                { icon: <Mic className="w-4 h-4 text-indigo-400" />, label: "Published Lectures", value: batch.published_lectures },
                { icon: <Users className="w-4 h-4 text-sky-400" />, label: "Students Enrolled", value: batch.enrolled_count },
              ].map(s => (
                <div key={s.label} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                  <div className="flex items-center gap-2.5">
                    {s.icon}
                    <span className="text-sm text-slate-600 dark:text-slate-400">{s.label}</span>
                  </div>
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{s.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Enrollment info */}
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Your Enrollment</p>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <span className="text-sm text-slate-600 dark:text-slate-400">Status</span>
                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 capitalize">
                  {batch.enrollment_status}
                </span>
              </div>
              {batch.enrolled_at && (
                <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                  <span className="text-sm text-slate-600 dark:text-slate-400">Joined</span>
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">{fmt(batch.enrolled_at)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Date range */}
          {(batch.start_date || batch.end_date) && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Schedule</p>
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl space-y-1.5">
                {batch.start_date && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Start</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{fmt(batch.start_date)}</span>
                  </div>
                )}
                {batch.end_date && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">End</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{fmt(batch.end_date)}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

export default function StudentBatchesPage() {
  const api = useApi();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Batch | null>(null);

  useEffect(() => {
    api.get(API)
      .then(res => setBatches((res as any).data.data ?? []))
      .catch(() => toast.error("Failed to load batches"))
      .finally(() => setLoading(false));
  }, []);

  const totalLectures = batches.reduce((s, b) => s + b.published_lectures, 0);
  const activeBatches = batches.filter(b => b.is_active).length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-5">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-md shadow-indigo-500/30">
              <Layers className="w-4.5 h-4.5 text-white" />
            </div>
            <h1 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">My Batches</h1>
          </div>
          {!loading && batches.length > 0 && (
            <p className="text-xs text-slate-400 ml-12">
              {batches.length} batch{batches.length !== 1 ? "es" : ""} · {activeBatches} active · {totalLectures} lecture{totalLectures !== 1 ? "s" : ""}
            </p>
          )}
        </div>
      </div>

      <div className="px-6 py-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
            <p className="text-sm text-slate-400">Loading your batches...</p>
          </div>
        ) : batches.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-400">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-1">
              <BookOpen className="w-8 h-8 opacity-30" />
            </div>
            <p className="font-semibold text-slate-500">Not enrolled in any batches yet</p>
            <p className="text-sm text-center max-w-xs text-slate-400">
              Your teacher needs to enroll you in a batch before you can see it here.
            </p>
            <div className="mt-2 flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl max-w-xs text-xs text-amber-700 dark:text-amber-300">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              Contact your teacher and ask them to enroll you using your registered email address.
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {batches.map(b => (
              <BatchCard key={b.id} batch={b} onClick={() => setSelected(b)} />
            ))}
          </div>
        )}
      </div>

      {/* Detail drawer */}
      {selected && <BatchDetail batch={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}