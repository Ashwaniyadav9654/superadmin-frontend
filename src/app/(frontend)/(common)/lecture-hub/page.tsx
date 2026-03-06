"use client";

/**
 * Student Lecture Hub
 * ───────────────────
 * Content-consumption only. No recording, no mic, no audio player.
 * Students browse published lectures and read AI summaries, teacher
 * notes, and full transcripts. Attendance status shown per lecture.
 */

import React, { useEffect, useState } from "react";
import {
  BookOpen, Calendar, CheckCircle, ChevronLeft,
  ChevronRight, Clock, FileText, Layers, Loader2,
  MinusCircle, Search, Sparkles, TrendingUp,
  X, XCircle, AlertCircle, BookMarked,
  ScrollText, GraduationCap, Info,
} from "lucide-react";
import toast from "react-hot-toast";
import { useApi } from "@/utils/api";

const API = "http://localhost:8000/api/student/lectures";

interface Lecture {
  id: string;
  batch_id: string;
  batch_name: string;
  batch_subject: string;
  title: string;
  description?: string;
  url: string;
  duration_seconds?: number;
  ai_summary?: string;
  transcription?: string;
  is_published: boolean;
  uploaded_at: string;
  published_at?: string;
  attendance_status: "present" | "absent" | null;
}

interface Stats {
  total: number;
  attended: number;
  absent: number;
  not_marked: number;
  attendance_pct: number;
}

const fmt = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";

const fmtDur = (s?: number) => {
  if (!s) return null;
  const m = Math.floor(s / 60);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`;
};

const parseSummary = (text: string) => {
  const lines = text.split("\n").filter(l => l.trim());
  const sections: { heading?: string; body: string }[] = [];
  let cur: { heading?: string; body: string } | null = null;
  for (const line of lines) {
    const isHead = /^(\d+[\.\)]|[-•*])\s/.test(line.trim()) && line.length < 80;
    if (isHead) {
      if (cur) sections.push(cur);
      cur = { heading: line.trim().replace(/^[\d\.\)\-•*]+\s*/, ""), body: "" };
    } else {
      if (!cur) cur = { body: "" };
      cur.body += (cur.body ? " " : "") + line.trim();
    }
  }
  if (cur) sections.push(cur);
  return sections.length > 1 ? sections : [{ body: text }];
};

const AttBadge = ({ status, size = "sm" }: { status: Lecture["attendance_status"]; size?: "sm" | "lg" }) => {
  const base = size === "lg" ? "px-3 py-1.5 text-sm" : "px-2 py-0.5 text-xs";
  if (status === "present")
    return <span className={`inline-flex items-center gap-1.5 font-semibold rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 ${base}`}><CheckCircle className="w-3.5 h-3.5" />Present</span>;
  if (status === "absent")
    return <span className={`inline-flex items-center gap-1.5 font-semibold rounded-full bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 ${base}`}><XCircle className="w-3.5 h-3.5" />Absent</span>;
  return <span className={`inline-flex items-center gap-1.5 font-semibold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 ${base}`}><MinusCircle className="w-3.5 h-3.5" />Not marked</span>;
};

function AttendanceCard({ stats }: { stats: Stats }) {
  const pct = stats.attendance_pct;
  const barColor = pct >= 75 ? "bg-emerald-500" : pct >= 50 ? "bg-amber-400" : "bg-rose-500";
  const pctColor = pct >= 75 ? "text-emerald-600 dark:text-emerald-400" : pct >= 50 ? "text-amber-600 dark:text-amber-400" : "text-rose-500";

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-indigo-500" />
          <span className="text-sm font-bold text-slate-700 dark:text-slate-200">Attendance</span>
        </div>
        <span className={`text-2xl font-black ${pctColor}`}>{pct}%</span>
      </div>
      {pct < 75 && (
        <p className="text-xs text-amber-600 dark:text-amber-400 mb-2 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" />Below 75% — you may be at risk of falling short
        </p>
      )}
      <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-4">
        <div className={`h-full rounded-full transition-all duration-700 ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="grid grid-cols-4 divide-x divide-slate-100 dark:divide-slate-800">
        {[
          { label: "Total", value: stats.total, cls: "text-slate-900 dark:text-white" },
          { label: "Present", value: stats.attended, cls: "text-emerald-600 dark:text-emerald-400" },
          { label: "Absent", value: stats.absent, cls: "text-rose-500" },
          { label: "Unmarked", value: stats.not_marked, cls: "text-slate-400" },
        ].map(s => (
          <div key={s.label} className="text-center px-2">
            <p className={`text-lg font-black ${s.cls}`}>{s.value}</p>
            <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wide">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function LectureCard({ lecture, onOpen }: { lecture: Lecture; onOpen: () => void }) {
  const hasContent = !!(lecture.ai_summary || lecture.transcription || lecture.description);

  return (
    <button
      onClick={onOpen}
      className="group w-full text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 hover:border-indigo-400 dark:hover:border-indigo-600 hover:shadow-md hover:shadow-indigo-500/5 transition-all duration-200"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center flex-shrink-0">
          <BookMarked className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate leading-snug">{lecture.title}</p>
              <p className="text-xs text-indigo-500 font-medium mt-0.5">{lecture.batch_name} · {lecture.batch_subject}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 flex-shrink-0 mt-1 group-hover:text-indigo-500 transition-colors" />
          </div>

          {lecture.description && (
            <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">{lecture.description}</p>
          )}

          <div className="flex items-center gap-2 mt-2.5 flex-wrap">
            <span className="flex items-center gap-1 text-xs text-slate-400"><Calendar className="w-3 h-3" />{fmt(lecture.published_at || lecture.uploaded_at)}</span>
            {lecture.duration_seconds && <span className="flex items-center gap-1 text-xs text-slate-400"><Clock className="w-3 h-3" />{fmtDur(lecture.duration_seconds)}</span>}
            <div className="flex items-center gap-1">
              {lecture.ai_summary && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-900/30 text-indigo-500 border border-indigo-100 dark:border-indigo-800">Summary</span>}
              {lecture.description && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-violet-50 dark:bg-violet-900/20 text-violet-500 border border-violet-100 dark:border-violet-800">Notes</span>}
              {lecture.transcription && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-50 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">Transcript</span>}
              {!hasContent && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-900/20 text-amber-500 border border-amber-100 dark:border-amber-800">Processing…</span>}
            </div>
            <div className="ml-auto"><AttBadge status={lecture.attendance_status} /></div>
          </div>
        </div>
      </div>
    </button>
  );
}

type DetailTab = "summary" | "notes" | "transcript";

function DetailView({ lecture, onBack }: { lecture: Lecture; onBack: () => void }) {
  const tabs = [
    { id: "summary" as DetailTab, label: "Summary", icon: <Sparkles className="w-3.5 h-3.5" />, available: !!lecture.ai_summary },
    { id: "notes" as DetailTab, label: "Notes", icon: <ScrollText className="w-3.5 h-3.5" />, available: !!lecture.description },
    { id: "transcript" as DetailTab, label: "Transcript", icon: <FileText className="w-3.5 h-3.5" />, available: !!lecture.transcription },
  ];
  const firstAvailable = tabs.find(t => t.available)?.id ?? "summary";
  const [activeTab, setActiveTab] = useState<DetailTab>(firstAvailable);
  const hasAny = tabs.some(t => t.available);
  const summaryPoints = lecture.ai_summary ? parseSummary(lecture.ai_summary) : [];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="px-6 py-3 flex items-center gap-3">
          <button onClick={onBack} className="flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-indigo-600 transition-colors flex-shrink-0">
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-slate-900 dark:text-white truncate leading-tight">{lecture.title}</p>
            <p className="text-xs text-indigo-500 truncate">{lecture.batch_name} · {lecture.batch_subject}</p>
          </div>
          <AttBadge status={lecture.attendance_status} />
        </div>

        {hasAny && (
          <div className="px-6 flex gap-0 border-t border-slate-100 dark:border-slate-800/60">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => tab.available && setActiveTab(tab.id)}
                disabled={!tab.available}
                className={`flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold border-b-2 transition-all ${
                  activeTab === tab.id && tab.available
                    ? "border-indigo-500 text-indigo-600 dark:text-indigo-400"
                    : tab.available
                    ? "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                    : "border-transparent text-slate-300 dark:text-slate-700 cursor-not-allowed"
                }`}
              >
                {tab.icon}{tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="px-6 py-6 space-y-5">
        <div className="flex items-center gap-4 flex-wrap text-xs text-slate-400">
          <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />Published {fmt(lecture.published_at || lecture.uploaded_at)}</span>
          {lecture.duration_seconds && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{fmtDur(lecture.duration_seconds)}</span>}
          <span className="flex items-center gap-1"><GraduationCap className="w-3 h-3" />{lecture.batch_subject}</span>
        </div>

        {!hasAny && (
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-6 flex flex-col items-center text-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-amber-500" />
            </div>
            <div>
              <p className="font-semibold text-amber-800 dark:text-amber-300 text-sm">Content being processed</p>
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-1 max-w-xs">Your teacher is still processing this lecture. Summary, notes and transcript will appear once ready.</p>
            </div>
          </div>
        )}

        {/* SUMMARY */}
        {activeTab === "summary" && lecture.ai_summary && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 px-1">
              <div className="w-6 h-6 rounded-lg bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              </div>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">AI-Generated Summary</span>
            </div>

            {summaryPoints.length > 1 ? (
              <div className="space-y-2.5">
                {summaryPoints.map((pt, i) => (
                  <div key={i} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
                    {pt.heading && (
                      <p className="text-sm font-bold text-slate-900 dark:text-white mb-2 flex items-start gap-2">
                        <span className="flex-shrink-0 w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 text-xs font-black flex items-center justify-center mt-0.5">{i + 1}</span>
                        {pt.heading}
                      </p>
                    )}
                    {pt.body && <p className={`text-sm text-slate-600 dark:text-slate-400 leading-relaxed ${pt.heading ? "ml-7" : ""}`}>{pt.body}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{lecture.ai_summary}</p>
              </div>
            )}
            <p className="text-[10px] text-slate-400 flex items-center gap-1 px-1"><Info className="w-3 h-3" />Auto-generated from the lecture. May not capture every detail.</p>
          </div>
        )}

        {/* NOTES */}
        {activeTab === "notes" && lecture.description && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 px-1">
              <div className="w-6 h-6 rounded-lg bg-violet-100 dark:bg-violet-900/40 flex items-center justify-center">
                <ScrollText className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
              </div>
              <span className="text-xs font-bold text-violet-600 dark:text-violet-400 uppercase tracking-wider">Teacher Notes</span>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              {lecture.description.split("\n").map((line, i) => {
                if (!line.trim()) return <div key={i} className="h-3" />;
                if (/^#+\s/.test(line)) return <p key={i} className="text-base font-bold text-slate-900 dark:text-white mb-2 mt-4 first:mt-0">{line.replace(/^#+\s/, "")}</p>;
                if (/^[-•*]\s/.test(line.trim())) return (
                  <div key={i} className="flex items-start gap-2 mb-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-violet-400 flex-shrink-0 mt-2" />
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{line.trim().replace(/^[-•*]\s/, "")}</p>
                  </div>
                );
                return <p key={i} className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-1.5">{line}</p>;
              })}
            </div>
          </div>
        )}

        {/* TRANSCRIPT */}
        {activeTab === "transcript" && lecture.transcription && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 px-1">
              <div className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                <FileText className="w-3.5 h-3.5 text-slate-500" />
              </div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Full Transcript</span>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="flex items-center gap-2 px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs text-slate-500">{lecture.transcription.split(" ").length.toLocaleString()} words</span>
              </div>
              <div className="p-5 max-h-[60vh] overflow-y-auto">
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-loose whitespace-pre-wrap">{lecture.transcription}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function StudentLectureHubPage() {
  const api = useApi();
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState("all");
  const [attFilter, setAttFilter] = useState<"all" | "present" | "absent" | "unmarked">("all");
  const [selected, setSelected] = useState<Lecture | null>(null);

  useEffect(() => {
    api.get(API)
      .then(res => { const d = (res as any).data; setLectures(d.data ?? []); setStats(d.stats ?? null); })
      .catch(() => toast.error("Failed to load lectures"))
      .finally(() => setLoading(false));
  }, []);

  const batches = Array.from(new Map(lectures.map(l => [l.batch_id, { id: l.batch_id, name: l.batch_name }])).values());

  const filtered = lectures.filter(l => {
    const q = search.toLowerCase();
    return (
      (!search || l.title.toLowerCase().includes(q) || l.batch_name.toLowerCase().includes(q) || l.description?.toLowerCase().includes(q)) &&
      (batchFilter === "all" || l.batch_id === batchFilter) &&
      (attFilter === "all" || (attFilter === "present" && l.attendance_status === "present") || (attFilter === "absent" && l.attendance_status === "absent") || (attFilter === "unmarked" && !l.attendance_status))
    );
  });

  if (selected) return <DetailView lecture={selected} onBack={() => setSelected(null)} />;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/25 flex-shrink-0">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">Lecture Hub</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              {loading ? "Loading…" : `${lectures.length} lecture${lectures.length !== 1 ? "s" : ""} · summaries, notes & transcripts`}
            </p>
          </div>
        </div>
      </div>

      <div className="px-6 py-6 space-y-5">
        {stats && !loading && lectures.length > 0 && <AttendanceCard stats={stats} />}

        <div className="space-y-2.5">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text" placeholder="Search by title, subject, notes…"
              value={search} onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm placeholder-slate-400 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
            />
            {search && <button onClick={() => setSearch("")} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {batches.length > 1 && (
              <div className="relative">
                <select value={batchFilter} onChange={e => setBatchFilter(e.target.value)}
                  className="appearance-none pl-3 pr-7 py-1.5 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-600 dark:text-slate-400 focus:outline-none cursor-pointer">
                  <option value="all">All Batches</option>
                  {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
                <Layers className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none" />
              </div>
            )}
            {(["all", "present", "absent", "unmarked"] as const).map(f => (
              <button key={f} onClick={() => setAttFilter(f)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${attFilter === f
                  ? f === "present" ? "bg-emerald-600 border-emerald-600 text-white"
                    : f === "absent" ? "bg-rose-500 border-rose-500 text-white"
                    : f === "unmarked" ? "bg-slate-600 border-slate-600 text-white"
                    : "bg-indigo-600 border-indigo-600 text-white"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 hover:border-slate-300"}`}>
                {f === "all" ? "All" : f === "present" ? "✓ Present" : f === "absent" ? "✗ Absent" : "— Unmarked"}
              </button>
            ))}
            {(search || batchFilter !== "all" || attFilter !== "all") && (
              <span className="ml-auto text-xs text-slate-400">{filtered.length} result{filtered.length !== 1 ? "s" : ""}</span>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
            <p className="text-sm text-slate-400">Loading your lectures…</p>
          </div>
        ) : lectures.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-400">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-1">
              <BookOpen className="w-8 h-8 opacity-30" />
            </div>
            <p className="font-semibold text-slate-500">No lectures published yet</p>
            <p className="text-sm text-center max-w-xs">Your teacher hasn't shared any lectures yet. Check back after your next class.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-400">
            <Search className="w-8 h-8 opacity-30" />
            <p className="text-sm">No lectures match your filters.</p>
            <button onClick={() => { setSearch(""); setBatchFilter("all"); setAttFilter("all"); }} className="text-xs text-indigo-500 hover:underline">Clear filters</button>
          </div>
        ) : batches.length > 1 && batchFilter === "all" ? (
          <div className="space-y-6">
            {batches.map(batch => {
              const bl = filtered.filter(l => l.batch_id === batch.id);
              if (!bl.length) return null;
              return (
                <div key={batch.id}>
                  <div className="flex items-center gap-2 mb-2.5 px-1">
                    <Layers className="w-3.5 h-3.5 text-indigo-400" />
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{batch.name}</span>
                    <span className="text-xs text-slate-400">({bl.length})</span>
                  </div>
                  <div className="space-y-2.5">{bl.map(l => <LectureCard key={l.id} lecture={l} onOpen={() => setSelected(l)} />)}</div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2.5">{filtered.map(l => <LectureCard key={l.id} lecture={l} onOpen={() => setSelected(l)} />)}</div>
        )}
      </div>
    </div>
  );
}