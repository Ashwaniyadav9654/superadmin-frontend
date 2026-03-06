"use client";

/**
 * My Records — Student View
 * ──────────────────────────
 * Shows all record sheets published by teachers across the student's
 * enrolled batches. Each sheet shows only the student's own row.
 *
 * Backend: GET /api/student/records
 *          GET /api/student/records/{sheet_id}
 */

import React, { useEffect, useState } from "react";
import {
  AlertCircle, BarChart2, BookOpen, Calendar,
  ChevronRight, ClipboardList, Eye, FileText,
  Loader2, Table, TrendingUp, X,
} from "lucide-react";
import toast from "react-hot-toast";
import { useApi } from "@/utils/api";

const API = "http://localhost:8000/api/student/records";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface Column {
  id: string;
  name: string;
  order_index: number;
  data_type: "text" | "number" | "date" | "boolean";
}

interface Sheet {
  id: string;
  batch_id: string;
  batch_name: string;
  batch_subject?: string;
  name: string;
  type: "attendance" | "grades" | "progress" | "custom";
  description?: string;
  published_at?: string;
  columns: Column[];
  my_cells: Record<string, string | null>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const fmt = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : null;

const SUBJECT_COLORS: Record<string, string> = {
  math:      "from-blue-500 to-indigo-600",
  maths:     "from-blue-500 to-indigo-600",
  physics:   "from-violet-500 to-purple-600",
  chemistry: "from-emerald-500 to-teal-600",
  biology:   "from-green-500 to-emerald-600",
  english:   "from-amber-500 to-orange-600",
  history:   "from-rose-500 to-pink-600",
  science:   "from-cyan-500 to-sky-600",
  computer:  "from-slate-500 to-slate-700",
  economics: "from-yellow-500 to-amber-600",
};

const getSubjectGradient = (subject?: string) => {
  if (!subject) return "from-indigo-500 to-indigo-700";
  const key = subject.toLowerCase().split(" ")[0];
  return SUBJECT_COLORS[key] ?? "from-indigo-500 to-indigo-700";
};

const TYPE_CONFIG: Record<string, { label: string; icon: React.ReactNode; dot: string }> = {
  grades:     { label: "Grades",     icon: <BarChart2 className="w-3 h-3" />,      dot: "bg-indigo-500" },
  attendance: { label: "Attendance", icon: <Calendar className="w-3 h-3" />,        dot: "bg-emerald-500" },
  progress:   { label: "Progress",   icon: <TrendingUp className="w-3 h-3" />,      dot: "bg-violet-500" },
  custom:     { label: "Custom",     icon: <Table className="w-3 h-3" />,            dot: "bg-sky-500" },
};

function TypePill({ type }: { type: string }) {
  const cfg = TYPE_CONFIG[type] ?? TYPE_CONFIG.custom;
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-semibold">
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

function cellDisplay(value: string | null | undefined, dataType: string): React.ReactNode {
  if (value === null || value === undefined || value === "") {
    return <span className="text-slate-400 dark:text-slate-600 italic">—</span>;
  }
  if (dataType === "boolean") {
    const yes = ["true", "1", "yes"].includes(value.toLowerCase());
    return (
      <span className={`font-semibold ${yes ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500 dark:text-rose-400"}`}>
        {yes ? "✓ Yes" : "✗ No"}
      </span>
    );
  }
  return <span className="font-semibold text-slate-900 dark:text-white">{value}</span>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Sheet Detail Drawer  (slides in from right — same pattern as BatchDetail)
// ─────────────────────────────────────────────────────────────────────────────

function SheetDetail({
  sheet,
  onClose,
  api,
}: {
  sheet: Sheet;
  onClose: () => void;
  api: ReturnType<typeof useApi>;
}) {
  const [detail, setDetail] = useState<Sheet | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`${API}/${sheet.id}`)
      .then(res => setDetail((res as any).data.data))
      .catch(() => toast.error("Failed to load sheet details"))
      .finally(() => setLoading(false));
  }, [sheet.id]);

  const gradient = getSubjectGradient(sheet.batch_subject);
  const data = detail ?? sheet;
  const filledCols = data.columns.filter(
    c => data.my_cells[c.id] !== null && data.my_cells[c.id] !== undefined && data.my_cells[c.id] !== ""
  );
  const hasAnyData = filledCols.length > 0;

  return (
    <div className="fixed inset-0 z-[100001] flex">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Panel — identical structure to BatchDetail */}
      <div className="relative ml-auto w-full max-w-sm bg-white dark:bg-slate-900 h-full overflow-y-auto shadow-2xl flex flex-col">

        {/* Gradient header */}
        <div className={`bg-gradient-to-br ${gradient} px-6 py-8 flex-shrink-0`}>
          <button
            onClick={onClose}
            className="text-white/70 hover:text-white text-xs font-semibold mb-4 flex items-center gap-1"
          >
            ← Back
          </button>
          <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center mb-3">
            <ClipboardList className="w-7 h-7 text-white" />
          </div>
          <h2 className="text-white font-black text-xl leading-tight">{data.name}</h2>
          <p className="text-white/70 text-sm mt-1">{data.batch_name}</p>
          {data.published_at && (
            <span className="inline-flex items-center gap-1.5 mt-3 px-3 py-1 bg-white/20 rounded-full text-white text-xs font-semibold">
              <Eye className="w-3 h-3" /> Published {fmt(data.published_at)}
            </span>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 p-6 space-y-5">

          {/* Type + description */}
          <div className="flex items-center gap-2 flex-wrap">
            <TypePill type={data.type} />
            {data.description && (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{data.description}</p>
            )}
          </div>

          {/* Loading */}
          {loading && (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
            </div>
          )}

          {/* No data notice */}
          {!loading && !hasAnyData && (
            <div className="flex items-start gap-2.5 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl">
              <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                Your teacher hasn't filled in your data for this sheet yet. Check back later.
              </p>
            </div>
          )}

          {/* Cells table */}
          {!loading && data.columns.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                Your Records
              </p>
              <div className="space-y-2">
                {data.columns.map(col => (
                  <div
                    key={col.id}
                    className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl"
                  >
                    <span className="text-sm text-slate-600 dark:text-slate-400 truncate max-w-[55%]">
                      {col.name}
                    </span>
                    <span className="text-sm ml-2 text-right">
                      {cellDisplay(data.my_cells[col.id], col.data_type)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* No columns */}
          {!loading && data.columns.length === 0 && (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-slate-400">
              <Table className="w-8 h-8 opacity-20" />
              <p className="text-sm">No columns in this sheet yet.</p>
            </div>
          )}

          {/* Summary stats */}
          {!loading && data.columns.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Summary</p>
              <div className="space-y-2">
                {[
                  { label: "Total fields",  value: data.columns.length },
                  { label: "Fields filled", value: filledCols.length },
                ].map(s => (
                  <div key={s.label} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                    <span className="text-sm text-slate-600 dark:text-slate-400">{s.label}</span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{s.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sheet Card  (mirrors BatchCard structure exactly)
// ─────────────────────────────────────────────────────────────────────────────

function SheetCard({ sheet, onClick }: { sheet: Sheet; onClick: () => void }) {
  const gradient = getSubjectGradient(sheet.batch_subject);

  // Preview: first 3 columns that have values
  const filledCols = sheet.columns.filter(
    c => sheet.my_cells[c.id] !== null && sheet.my_cells[c.id] !== undefined && sheet.my_cells[c.id] !== ""
  );
  const preview = filledCols.slice(0, 3);
  const hasData = filledCols.length > 0;

  return (
    <div
      onClick={onClick}
      className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden cursor-pointer hover:shadow-lg hover:shadow-indigo-500/8 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all duration-200"
    >
      {/* Colour stripe header — same as BatchCard */}
      <div className={`bg-gradient-to-r ${gradient} px-5 py-4 flex items-center justify-between`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
            <ClipboardList className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-tight truncate max-w-[160px]">{sheet.name}</p>
            <p className="text-white/70 text-xs mt-0.5 truncate max-w-[160px]">{sheet.batch_name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <TypePill type={sheet.type} />
          <ChevronRight className="w-4 h-4 text-white/60 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
        </div>
      </div>

      {/* Body */}
      <div className="p-4">
        {sheet.description && (
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 line-clamp-2 leading-relaxed">
            {sheet.description}
          </p>
        )}

        {/* Cell preview */}
        {preview.length > 0 ? (
          <div className="space-y-1.5 mb-3">
            {preview.map(col => (
              <div key={col.id} className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400 truncate max-w-[55%]">{col.name}</span>
                {cellDisplay(sheet.my_cells[col.id], col.data_type)}
              </div>
            ))}
            {filledCols.length > 3 && (
              <p className="text-[10px] text-slate-400">+{filledCols.length - 3} more fields</p>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 mb-3 p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
            <AlertCircle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
            <p className="text-xs text-slate-400 italic">No data filled yet</p>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
          <span className="text-[11px] text-slate-400">
            {sheet.columns.length} field{sheet.columns.length !== 1 ? "s" : ""}
          </span>
          {sheet.published_at && (
            <span className="flex items-center gap-1 text-[11px] text-slate-400">
              <Eye className="w-3 h-3" /> {fmt(sheet.published_at)}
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

export default function StudentRecordsPage() {
  const api = useApi();
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Sheet | null>(null);

  useEffect(() => {
    api.get(API)
      .then(res => setSheets((res as any).data.data ?? []))
      .catch(() => toast.error("Failed to load records"))
      .finally(() => setLoading(false));
  }, []);

  const totalSheets  = sheets.length;
  const sheetsWithData = sheets.filter(s =>
    s.columns.some(c => s.my_cells[c.id] !== null && s.my_cells[c.id] !== undefined && s.my_cells[c.id] !== "")
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">

      {/* Header — identical structure to StudentBatchesPage */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-5">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-md shadow-indigo-500/30">
            <ClipboardList className="w-4.5 h-4.5 text-white" />
          </div>
          <h1 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">My Records</h1>
        </div>
        {!loading && totalSheets > 0 && (
          <p className="text-xs text-slate-400 ml-12">
            {totalSheets} sheet{totalSheets !== 1 ? "s" : ""} · {sheetsWithData} with data
          </p>
        )}
      </div>

      <div className="px-6 py-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
            <p className="text-sm text-slate-400">Loading your records...</p>
          </div>

        ) : sheets.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-400">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-1">
              <FileText className="w-8 h-8 opacity-30" />
            </div>
            <p className="font-semibold text-slate-500">No records published yet</p>
            <p className="text-sm text-center max-w-xs text-slate-400">
              Your teachers haven't published any record sheets for you yet. Check back later.
            </p>
            <div className="mt-2 flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl max-w-xs text-xs text-amber-700 dark:text-amber-300">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              Record sheets are published by your teacher from the Gradebook section.
            </div>
          </div>

        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {sheets.map(s => (
              <SheetCard key={s.id} sheet={s} onClick={() => setSelected(s)} />
            ))}
          </div>
        )}
      </div>

      {/* Detail drawer */}
      {selected && (
        <SheetDetail
          sheet={selected}
          onClose={() => setSelected(null)}
          api={api}
        />
      )}
    </div>
  );
}