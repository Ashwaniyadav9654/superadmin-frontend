"use client";

/**
 * app/superadmin/audit/page.tsx
 * Audit & Logs — full platform activity trail with filters
 */

import React, { useEffect, useState, useCallback } from "react";
import {
  Shield, Search, Loader2, RefreshCw, ChevronLeft, ChevronRight,
  AlertCircle, Filter, X, Eye, Clock,
} from "lucide-react";
import api from "@/lib/axios";

// ── Constants ──────────────────────────────────────────────────────────────

const ACTION_COLORS: Record<string, string> = {
  create:         "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-950/40 dark:border-emerald-800",
  update:         "text-blue-700 bg-blue-50 border-blue-200 dark:text-blue-400 dark:bg-blue-950/40 dark:border-blue-800",
  delete:         "text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-950/40 dark:border-rose-800",
  publish:        "text-violet-700 bg-violet-50 border-violet-200 dark:text-violet-400 dark:bg-violet-950/40 dark:border-violet-800",
  grade:          "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-950/40 dark:border-amber-800",
  activate:       "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-950/40 dark:border-emerald-800",
  bulk_edit:      "text-purple-700 bg-purple-50 border-purple-200 dark:text-purple-400 dark:bg-purple-950/40 dark:border-purple-800",
  revert_version: "text-slate-700 bg-slate-100 border-slate-200 dark:text-slate-300 dark:bg-slate-800 dark:border-slate-700",
  login:          "text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-400 dark:bg-indigo-950/40 dark:border-indigo-800",
  logout:         "text-slate-700 bg-slate-100 border-slate-200 dark:text-slate-300 dark:bg-slate-800 dark:border-slate-700",
};

const ROLE_COLORS: Record<string, string> = {
  teacher:    "text-violet-600 bg-violet-50 dark:text-violet-400 dark:bg-violet-950/40",
  student:    "text-sky-600 bg-sky-50 dark:text-sky-400 dark:bg-sky-950/40",
  admin:      "text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-950/40",
  superadmin: "text-purple-600 bg-purple-50 dark:text-purple-400 dark:bg-purple-950/40",
};

// ── Log Detail Drawer ──────────────────────────────────────────────────────

function LogDrawer({ log, onClose }: { log: any; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100001] flex">
      <div className="flex-1 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Log Detail</h3>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"><X size={16} /></button>
        </div>
        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <InfoBlock label="Action" value={<span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold uppercase border ${ACTION_COLORS[log.action] || ACTION_COLORS.update}`}>{log.action}</span>} />
            <InfoBlock label="Entity Type" value={<span className="text-sm font-semibold text-slate-800 dark:text-white">{log.entity_type}</span>} />
            <InfoBlock label="Actor" value={<span className="text-sm text-slate-700 dark:text-slate-200">{log.actor_name || "System"}</span>} />
            <InfoBlock label="Role" value={log.actor_role ? <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${ROLE_COLORS[log.actor_role] || ""}`}>{log.actor_role}</span> : <span className="text-xs text-slate-400">—</span>} />
            <InfoBlock label="Timestamp" value={<span className="text-xs text-slate-500 font-mono">{new Date(log.created_at).toLocaleString("en-IN")}</span>} />
            <InfoBlock label="IP Address" value={<span className="text-xs text-slate-500 font-mono">{log.ip_address || "—"}</span>} />
          </div>

          <div><p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">Entity ID</p><p className="text-xs font-mono text-slate-500 bg-slate-50 dark:bg-slate-800 px-3 py-2 rounded-lg break-all">{log.entity_id}</p></div>

          {log.meta && Object.keys(log.meta).length > 0 && (
            <div><p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">Metadata</p>
              <pre className="text-xs font-mono text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 px-4 py-3 rounded-xl overflow-x-auto leading-relaxed">{JSON.stringify(log.meta, null, 2)}</pre>
            </div>
          )}
          {log.before_data && (
            <div><p className="text-xs font-semibold text-rose-500 uppercase tracking-wide mb-1">Before</p>
              <pre className="text-xs font-mono text-slate-600 dark:text-slate-300 bg-rose-50 dark:bg-rose-950/20 px-4 py-3 rounded-xl overflow-x-auto leading-relaxed border border-rose-100 dark:border-rose-900">{JSON.stringify(log.before_data, null, 2)}</pre>
            </div>
          )}
          {log.after_data && (
            <div><p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide mb-1">After</p>
              <pre className="text-xs font-mono text-slate-600 dark:text-slate-300 bg-emerald-50 dark:bg-emerald-950/20 px-4 py-3 rounded-xl overflow-x-auto leading-relaxed border border-emerald-100 dark:border-emerald-900">{JSON.stringify(log.after_data, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoBlock({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div><p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1">{label}</p>{value}</div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function AuditPage() {
  const [logs, setLogs]     = useState<any[]>([]);
  const [total, setTotal]   = useState(0);
  const [page, setPage]     = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState<string | null>(null);
  const [selected, setSelected] = useState<any>(null);

  // Filters
  const [entityType, setEntityType] = useState("");
  const [action, setAction]         = useState("");
  const [actorRole, setActorRole]   = useState("");
  const [fromDate, setFromDate]     = useState("");
  const [toDate, setToDate]         = useState("");

  const PAGE_SIZE = 50;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ 
        page: String(page), 
        page_size: String(PAGE_SIZE) 
      });
      if (entityType) params.set("entity_type", entityType);
      if (action) params.set("action", action);
      if (actorRole) params.set("actor_role", actorRole);
      if (fromDate) params.set("from_date", fromDate);
      if (toDate) params.set("to_date", toDate);

      const response = await api.get(`/api/superadmin/audit-logs?${params}`);
      setLogs(response.data.data);
      setTotal(response.data.total);
    } catch (err: any) {
      console.error("Audit load error:", err);
      setError(err.response?.data?.detail || "Failed to load audit logs");
    } finally {
      setLoading(false);
    }
  }, [page, entityType, action, actorRole, fromDate, toDate]);

  useEffect(() => { load(); }, [load]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const clearFilters = () => { 
    setEntityType(""); 
    setAction(""); 
    setActorRole(""); 
    setFromDate(""); 
    setToDate(""); 
    setPage(1); 
  };

  const hasFilters = entityType || action || actorRole || fromDate || toDate;

  const selectCls = "border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 transition-all";

  // Calculate current range
  const startItem = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Audit & Logs</h1>
          <p className="text-sm text-slate-500 mt-0.5">{total.toLocaleString()} total events logged</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 transition-colors">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
        <div className="flex items-center gap-2 mb-3">
          <Filter size={13} className="text-slate-400" />
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Filters</p>
          {hasFilters && <button onClick={clearFilters} className="ml-auto text-xs text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1"><X size={11} /> Clear all</button>}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <select value={entityType} onChange={e => { setEntityType(e.target.value); setPage(1); }} className={selectCls}>
            <option value="">All entities</option>
            {["batch","lecture","test","assignment","attendance","gradebook","enrollment","question","organization","user","subscription","superadmin"].map(e => <option key={e} value={e}>{e}</option>)}
          </select>
          <select value={action} onChange={e => { setAction(e.target.value); setPage(1); }} className={selectCls}>
            <option value="">All actions</option>
            {["create","update","delete","publish","activate","grade","bulk_edit","revert_version","login","logout","change_password","assign_organization","deactivate","reset_password"].map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <select value={actorRole} onChange={e => { setActorRole(e.target.value); setPage(1); }} className={selectCls}>
            <option value="">All roles</option>
            {["teacher","student","admin","superadmin"].map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <input type="date" value={fromDate} onChange={e => { setFromDate(e.target.value); setPage(1); }} className={selectCls} placeholder="From date" />
          <input type="date" value={toDate} onChange={e => { setToDate(e.target.value); setPage(1); }} className={selectCls} placeholder="To date" />
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="flex flex-col items-center justify-center py-20 text-slate-500">
          <AlertCircle className="w-12 h-12 text-rose-400 mb-3" />
          <p className="text-sm font-medium">{error}</p>
          <button onClick={load} className="mt-3 flex items-center gap-2 px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-xl hover:bg-purple-700 transition-colors">
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {/* Log list */}
      {!error && loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-7 h-7 animate-spin text-purple-500" /></div>
      ) : !error && logs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <Shield className="w-14 h-14 mb-3 opacity-30" />
          <p className="text-sm font-medium">No audit logs found</p>
          {hasFilters && <p className="text-xs mt-1">Try clearing your filters</p>}
        </div>
      ) : !error && logs.length > 0 ? (
        <>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            {/* Table header */}
            <div className="grid grid-cols-[1fr_1fr_1.5fr_1fr_auto] gap-4 px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
              {["Action", "Entity", "Actor", "Time", ""].map(h => (
                <p key={h} className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{h}</p>
              ))}
            </div>

            {logs.map((log, i) => (
              <div key={log.id} className={`grid grid-cols-[1fr_1fr_1.5fr_1fr_auto] gap-4 items-center px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors ${i !== logs.length - 1 ? "border-b border-slate-50 dark:border-slate-800" : ""}`}
                onClick={() => setSelected(log)}>
                <span className={`inline-flex items-center text-xs font-semibold uppercase px-2.5 py-1 rounded-lg border w-fit ${ACTION_COLORS[log.action] || ACTION_COLORS.update}`}>{log.action}</span>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-mono truncate">{log.entity_type}<span className="text-slate-300 dark:text-slate-600"> · {log.entity_id?.slice(0,8)}…</span></p>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-800 dark:text-white truncate">{log.actor_name || "System"}</p>
                  {log.actor_role && <span className={`inline-flex text-[10px] font-semibold capitalize px-1.5 py-0.5 rounded-full ${ROLE_COLORS[log.actor_role] || ""}`}>{log.actor_role}</span>}
                </div>
                <p className="text-xs text-slate-400 flex items-center gap-1"><Clock size={10} />{new Date(log.created_at).toLocaleString("en-IN", { day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit" })}</p>
                <button className="p-1.5 text-slate-300 hover:text-purple-500 hover:bg-purple-50 dark:hover:bg-purple-950/40 rounded-lg transition-all"><Eye size={13} /></button>
              </div>
            ))}
          </div>

          {/* Enhanced Pagination */}
          {pages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">
                Showing {startItem} - {endItem} of {total.toLocaleString()} events
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 hover:text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed bg-white dark:bg-slate-900 transition-colors"
                >
                  <ChevronLeft size={15} />
                </button>
                <div className="flex gap-1">
                  {Array.from({ length: Math.min(5, pages) }, (_, i) => {
                    let p = page - 2 + i;
                    if (p < 1) p = 1 + i;
                    if (p > pages) p = pages - (4 - i);
                    if (p >= 1 && p <= pages) {
                      return (
                        <button
                          key={p}
                          onClick={() => setPage(p)}
                          className={`w-9 h-9 text-sm font-medium rounded-xl transition-colors ${
                            p === page
                              ? "bg-purple-600 text-white"
                              : "border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
                          }`}
                        >
                          {p}
                        </button>
                      );
                    }
                    return null;
                  })}
                </div>
                <button
                  onClick={() => setPage(p => Math.min(pages, p + 1))}
                  disabled={page === pages}
                  className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 hover:text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed bg-white dark:bg-slate-900 transition-colors"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </>
      ) : null}

      {selected && <LogDrawer log={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}