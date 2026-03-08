"use client";

/**
 * My Assignments — Student View
 * ──────────────────────────────
 * Lists all published assignments across enrolled batches.
 * Students can view details, download teacher attachments,
 * submit text + files, and see their graded results.
 *
 * Backend: GET  /api/student/assignments
 *          GET  /api/student/assignments/{id}
 *          POST /api/student/assignments/{id}/submit   (multipart/form-data)
 *          GET  /api/student/assignments/{id}/download?url=...
 *          GET  /api/student/assignments/{id}/submission/download?url=...
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle, Award, BookOpen, Calendar, CheckCircle,
  ChevronRight, ClipboardList, Clock, Download, Eye,
  FileText, Loader2, Paperclip, Plus, RefreshCw,
  Send, Upload, X, XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { useApi } from "@/utils/api";

const API = "http://localhost:8000/api/student/assignments";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type AssignmentType = "homework" | "project" | "reading" | "practice";
type SubmissionStatus = "submitted" | "graded" | "returned";

interface AttachmentMeta {
  url: string; public_id: string; filename: string;
  size_bytes: number; resource_type: string; format: string;
}

interface Submission {
  id: string;
  submission_text?: string;
  file_urls: AttachmentMeta[];
  submitted_at: string;
  is_late: boolean;
  marks_obtained?: number;
  feedback?: string;
  graded_at?: string;
  status: SubmissionStatus;
}

interface Assignment {
  id: string; batch_id: string; batch_name: string; batch_subject?: string;
  lecture_id?: string;
  title: string; description: string;
  assignment_type?: AssignmentType;
  max_marks?: number;
  assigned_at: string; due_date?: string;
  allow_late_submission: boolean; late_penalty_percentage: number;
  attachment_urls: AttachmentMeta[];
  my_submission?: Submission | null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const fmt = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";

const fmtFull = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";

const isPastDue = (due?: string) => due ? new Date(due) < new Date() : false;

const isDueSoon = (due?: string) => {
  if (!due) return false;
  const diff = new Date(due).getTime() - Date.now();
  return diff > 0 && diff < 86400000 * 2;
};

const TYPE_COLORS: Record<string, string> = {
  homework: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  project:  "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400",
  reading:  "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  practice: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
};

function fileIcon(att: AttachmentMeta): string {
  if (att.resource_type === "image") return "🖼️";
  const fmt = (att.format || "").toLowerCase();
  if (fmt === "pdf") return "📄";
  if (["doc", "docx"].includes(fmt)) return "📝";
  if (["xls", "xlsx"].includes(fmt)) return "📊";
  if (["ppt", "pptx"].includes(fmt)) return "📑";
  if (["zip", "rar"].includes(fmt)) return "🗜️";
  return "📎";
}

// ─────────────────────────────────────────────────────────────────────────────
// FileViewer — opens or downloads a file via signed URL
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Fetch through the authenticated API (Bearer token sent automatically),
 * convert to a blob URL, then open or trigger download.
 * Plain <a href> tags don't send Authorization headers — this does.
 */
async function fetchAndOpen(
  att: AttachmentMeta,
  proxyBase: string,
  api: ReturnType<typeof useApi>,
  mode: "view" | "download"
) {
  const params = `url=${encodeURIComponent(att.url)}&inline=${mode === "view"}`;
  try {
    const res = await (api as any).get(`${proxyBase}?${params}`, { responseType: "blob" });
    const blob = res.data as Blob;
    const objectUrl = URL.createObjectURL(blob);
    if (mode === "view") {
      window.open(objectUrl, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    } else {
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = att.filename || "file";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);
    }
  } catch {
    toast.error("Could not open file — please try again");
  }
}

function AttachmentPill({
  att,
  proxyBase,
  api,
  variant = "default",
}: {
  att: AttachmentMeta;
  proxyBase: string;
  api: ReturnType<typeof useApi>;
  variant?: "default" | "submission";
}) {
  const [busy, setBusy] = useState(false);
  const kb = att.size_bytes ? (att.size_bytes / 1024).toFixed(0) : null;
  const bg = variant === "submission"
    ? "bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800"
    : "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700";

  const handle = async (mode: "view" | "download") => {
    setBusy(true);
    await fetchAndOpen(att, proxyBase, api, mode);
    setBusy(false);
  };

  return (
    <div className={`flex items-center gap-2 pl-3 pr-2 py-2 rounded-xl border ${bg} group`}>
      <span className="text-base flex-shrink-0">{fileIcon(att)}</span>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-gray-900 dark:text-white truncate">{att.filename || "File"}</p>
        {kb && <p className="text-[10px] text-gray-400">{kb} KB</p>}
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        <button
          onClick={() => handle("view")}
          disabled={busy}
          title="Open"
          className="p-1.5 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-lg transition-all disabled:opacity-50"
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
        </button>
        <button
          onClick={() => handle("download")}
          disabled={busy}
          title="Download"
          className="p-1.5 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-lg transition-all disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SubmitForm — text + file upload
// ─────────────────────────────────────────────────────────────────────────────

function SubmitForm({
  assignment,
  onSubmitted,
  api,
}: {
  assignment: Assignment;
  onSubmitted: (sub: Submission) => void;
  api: ReturnType<typeof useApi>;
}) {
  const [text,       setText]       = useState(assignment.my_submission?.submission_text ?? "");
  const [files,      setFiles]      = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const inputRef                    = useRef<HTMLInputElement>(null);

  const hasExistingFiles = (assignment.my_submission?.file_urls ?? []).length > 0;
  const isResubmit       = !!assignment.my_submission;

  const addFiles = (fl: FileList | null) => {
    if (!fl) return;
    setFiles(prev => [...prev, ...Array.from(fl)].slice(0, 5));
  };

  const submit = async () => {
    if (!text.trim() && files.length === 0 && !hasExistingFiles) {
      toast.error("Add some text or attach a file before submitting");
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      if (text.trim()) fd.append("submission_text", text.trim());
      files.forEach(f => fd.append("files", f));

      const res = await api.post(`${API}/${assignment.id}/submit`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success((res as any).data.message ?? "Submitted!");
      onSubmitted((res as any).data.data);
      setFiles([]);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail ?? "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Text answer */}
      <div>
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
          Your Answer <span className="normal-case font-normal">(optional if attaching files)</span>
        </label>
        <textarea
          rows={4}
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Write your answer here…"
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all placeholder-slate-400"
        />
      </div>

      {/* File picker */}
      <div>
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
          Attach Files <span className="normal-case font-normal">(max 5 · 25 MB each)</span>
        </label>
        <button
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-2 px-4 py-2 border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-600 rounded-xl text-sm text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all w-full justify-center"
        >
          <Upload className="w-4 h-4" /> Browse files
        </button>
        <input
          ref={inputRef} type="file" multiple className="hidden"
          accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.png,.jpg,.jpeg,.gif,.webp"
          onChange={e => addFiles(e.target.files)}
        />

        {files.length > 0 && (
          <div className="mt-2 space-y-1.5">
            {files.map((f, i) => (
              <div key={i} className="flex items-center justify-between px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg border border-indigo-200 dark:border-indigo-800">
                <span className="text-xs text-indigo-700 dark:text-indigo-300 truncate">{f.name}</span>
                <button onClick={() => setFiles(prev => prev.filter((_, j) => j !== i))} className="text-indigo-400 hover:text-rose-500 ml-2 flex-shrink-0">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        onClick={submit}
        disabled={submitting}
        className="flex items-center justify-center gap-2 w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-all"
      >
        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        {submitting ? "Submitting…" : isResubmit ? "Re-submit" : "Submit Assignment"}
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Assignment Detail Drawer
// ─────────────────────────────────────────────────────────────────────────────

function AssignmentDrawer({
  assignment: initialAssignment,
  onClose,
  api,
}: {
  assignment: Assignment;
  onClose: () => void;
  api: ReturnType<typeof useApi>;
}) {
  const [assignment, setAssignment] = useState(initialAssignment);

  const sub    = assignment.my_submission;
  const past   = isPastDue(assignment.due_date);
  const canSubmit = !sub || sub.status !== "graded";

  // Signed URL base paths
  const teacherDownloadBase = `${API}/${assignment.id}/download`;
  const subDownloadBase     = `${API}/${assignment.id}/submission/download`;

  const pct = sub?.marks_obtained != null && assignment.max_marks
    ? Math.round((sub.marks_obtained / assignment.max_marks) * 100)
    : null;

  return (
    <div className="fixed inset-0 z-[100001] flex">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative ml-auto w-full max-w-md bg-white dark:bg-slate-900 h-full overflow-y-auto shadow-2xl flex flex-col">

        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex-shrink-0">
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-xs font-semibold mb-3 flex items-center gap-1">
            ← Back
          </button>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-violet-700 flex items-center justify-center flex-shrink-0">
              <ClipboardList className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-black text-slate-900 dark:text-white text-base leading-tight">{assignment.title}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{assignment.batch_name}</p>
            </div>
          </div>

          {/* Meta pills */}
          <div className="flex items-center gap-2 mt-3 flex-wrap">
            {assignment.assignment_type && (
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${TYPE_COLORS[assignment.assignment_type] ?? "bg-gray-100 text-gray-600"}`}>
                {assignment.assignment_type}
              </span>
            )}
            {assignment.max_marks != null && (
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                {assignment.max_marks} marks
              </span>
            )}
            {assignment.due_date && (
              <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                past
                  ? "bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400"
                  : isDueSoon(assignment.due_date)
                  ? "bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-500"
              }`}>
                <Clock className="w-3 h-3" />
                Due {fmt(assignment.due_date)}
                {past && !sub && " · Overdue"}
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 p-6 space-y-6 overflow-y-auto">

          {/* Description */}
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Instructions</p>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{assignment.description}</p>
          </div>

          {/* Teacher attachments */}
          {assignment.attachment_urls.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Resources ({assignment.attachment_urls.length})
              </p>
              <div className="space-y-2">
                {assignment.attachment_urls.map((att, i) => (
                  <AttachmentPill
                    key={i} att={att}
                    proxyBase={teacherDownloadBase}
                  api={api}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ── Submission section ── */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-5">

            {/* Already graded */}
            {sub?.status === "graded" && (
              <div className="mb-5 p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-2xl space-y-3">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <p className="font-bold text-emerald-700 dark:text-emerald-300">Graded</p>
                  {sub.marks_obtained != null && (
                    <span className="ml-auto text-xl font-black text-emerald-700 dark:text-emerald-300">
                      {sub.marks_obtained}{assignment.max_marks != null ? `/${assignment.max_marks}` : ""}
                      {pct != null && <span className="text-sm font-semibold ml-1">({pct}%)</span>}
                    </span>
                  )}
                </div>
                {sub.feedback && (
                  <div className="pt-2 border-t border-emerald-200 dark:border-emerald-800">
                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-1">Teacher Feedback</p>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{sub.feedback}</p>
                  </div>
                )}
              </div>
            )}

            {/* Submitted but not yet graded */}
            {sub && sub.status !== "graded" && (
              <div className="mb-5 p-3 bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-xl flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500 flex-shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">Submitted — awaiting grading</p>
                  <p className="text-[11px] text-amber-600/70 dark:text-amber-400/70">{fmtFull(sub.submitted_at)}{sub.is_late ? " · Late" : ""}</p>
                </div>
              </div>
            )}

            {/* Previously submitted answer + files */}
            {sub && (
              <div className="mb-5 space-y-3">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Your Submission</p>

                {sub.submission_text && (
                  <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">
                    {sub.submission_text}
                  </div>
                )}

                {sub.file_urls.length > 0 && (
                  <div className="space-y-2">
                    {sub.file_urls.map((f, i) => (
                      <AttachmentPill
                        key={i} att={f}
                        proxyBase={subDownloadBase}
                        api={api}
                        variant="submission"
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Submit / Re-submit form */}
            {canSubmit && (
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                  {sub ? "Update Submission" : "Submit"}
                </p>
                <SubmitForm
                  assignment={assignment}
                  api={api}
                  onSubmitted={newSub => setAssignment(a => ({ ...a, my_submission: newSub }))}
                />
              </div>
            )}

            {/* Deadline passed, no late allowed, no submission */}
            {!sub && past && !assignment.allow_late_submission && (
              <div className="flex items-center gap-2.5 p-3 bg-rose-50 dark:bg-rose-900/10 border border-rose-200 dark:border-rose-800 rounded-xl">
                <XCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
                <p className="text-xs text-rose-600 dark:text-rose-400">
                  Deadline has passed and late submissions are not allowed.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Assignment Card
// ─────────────────────────────────────────────────────────────────────────────

function AssignmentCard({ assignment, onClick }: { assignment: Assignment; onClick: () => void }) {
  const sub  = assignment.my_submission;
  const past = isPastDue(assignment.due_date);
  const soon = isDueSoon(assignment.due_date);

  const statusEl = sub?.status === "graded"
    ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"><CheckCircle className="w-3 h-3" />Graded</span>
    : sub
    ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"><Clock className="w-3 h-3" />Submitted</span>
    : past && !assignment.allow_late_submission
    ? <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400">Missed</span>
    : <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">Pending</span>;

  return (
    <div
      onClick={onClick}
      className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden cursor-pointer hover:shadow-lg hover:shadow-indigo-500/8 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all duration-200"
    >
      {/* Colour bar */}
      <div className={`h-1 w-full ${
        sub?.status === "graded" ? "bg-emerald-400" :
        sub ? "bg-amber-400" :
        past ? "bg-rose-400" :
        soon ? "bg-amber-300" :
        "bg-indigo-400"
      }`} />

      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-violet-700 flex items-center justify-center flex-shrink-0">
            <ClipboardList className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">{assignment.title}</h3>
              {statusEl}
            </div>
            <p className="text-xs text-slate-500 mb-2 truncate">{assignment.batch_name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">{assignment.description}</p>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 flex-shrink-0 mt-0.5 transition-colors" />
        </div>

        <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex-wrap">
          {assignment.max_marks != null && (
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <Award className="w-3 h-3" /> {assignment.max_marks} marks
            </span>
          )}
          {assignment.due_date && (
            <span className={`flex items-center gap-1 text-xs ${past && !sub ? "text-rose-500" : soon ? "text-amber-500" : "text-slate-400"}`}>
              <Clock className="w-3 h-3" /> Due {fmt(assignment.due_date)}
            </span>
          )}
          {assignment.attachment_urls.length > 0 && (
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <Paperclip className="w-3 h-3" /> {assignment.attachment_urls.length} file{assignment.attachment_urls.length !== 1 ? "s" : ""}
            </span>
          )}
          {sub?.status === "graded" && sub.marks_obtained != null && assignment.max_marks != null && (
            <span className="ml-auto text-xs font-bold text-emerald-600 dark:text-emerald-400">
              {sub.marks_obtained}/{assignment.max_marks} ({Math.round((sub.marks_obtained / assignment.max_marks) * 100)}%)
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

type FilterTab = "all" | "pending" | "submitted" | "graded";

export default function StudentAssignmentsPage() {
  const api = useApi();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [selected,    setSelected]    = useState<Assignment | null>(null);
  const [filter,      setFilter]      = useState<FilterTab>("all");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(API);
      setAssignments((res as any).data.data ?? []);
    } catch { toast.error("Failed to load assignments"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, []);

  const filtered = assignments.filter(a => {
    if (filter === "pending")   return !a.my_submission;
    if (filter === "submitted") return a.my_submission && a.my_submission.status !== "graded";
    if (filter === "graded")    return a.my_submission?.status === "graded";
    return true;
  });

  const pendingCount   = assignments.filter(a => !a.my_submission).length;
  const submittedCount = assignments.filter(a => a.my_submission && a.my_submission.status !== "graded").length;
  const gradedCount    = assignments.filter(a => a.my_submission?.status === "graded").length;

  // Sync selected assignment when list updates (e.g. after submission)
  const handleUpdate = (updated: Assignment) => {
    setAssignments(prev => prev.map(a => a.id === updated.id ? updated : a));
    setSelected(updated);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-5">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-md shadow-indigo-500/30">
            <ClipboardList className="w-4.5 h-4.5 text-white" />
          </div>
          <h1 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">My Assignments</h1>
        </div>
        {!loading && assignments.length > 0 && (
          <p className="text-xs text-slate-400 ml-12">
            {assignments.length} total · {pendingCount} pending · {submittedCount} awaiting grade · {gradedCount} graded
          </p>
        )}
      </div>

      <div className="px-6 py-6">

        {/* Filter tabs */}
        {!loading && assignments.length > 0 && (
          <div className="flex items-center gap-2 mb-5 overflow-x-auto pb-1">
            {([
              { id: "all",       label: `All (${assignments.length})` },
              { id: "pending",   label: `Pending (${pendingCount})` },
              { id: "submitted", label: `Submitted (${submittedCount})` },
              { id: "graded",    label: `Graded (${gradedCount})` },
            ] as { id: FilterTab; label: string }[]).map(t => (
              <button
                key={t.id}
                onClick={() => setFilter(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition-all ${
                  filter === t.id
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-indigo-300"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
            <p className="text-sm text-slate-400">Loading assignments…</p>
          </div>

        ) : assignments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-400">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-1">
              <ClipboardList className="w-8 h-8 opacity-30" />
            </div>
            <p className="font-semibold text-slate-500">No assignments yet</p>
            <p className="text-sm text-center max-w-xs">
              Your teachers haven't published any assignments yet. Check back later.
            </p>
          </div>

        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-2 text-slate-400">
            <FileText className="w-8 h-8 opacity-30" />
            <p className="text-sm">No assignments in this category.</p>
          </div>

        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filtered.map(a => (
              <AssignmentCard
                key={a.id}
                assignment={a}
                onClick={() => setSelected(a)}
              />
            ))}
          </div>
        )}
      </div>

      {selected && (
        <AssignmentDrawer
          assignment={selected}
          onClose={() => setSelected(null)}
          api={api}
        />
      )}
    </div>
  );
}