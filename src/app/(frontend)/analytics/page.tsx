"use client";

/**
 * app/superadmin/analytics/page.tsx
 * Analytics & Reports — platform insights, growth trends, per-org stats
 */

import React, { useEffect, useState } from "react";
import {
  BarChart3, TrendingUp, Users, Building2, Loader2, RefreshCw,
  GraduationCap, UserCheck, Download, Calendar,
  ArrowUpRight, ArrowDownRight, Minus, ChevronLeft, ChevronRight,
} from "lucide-react";
import api from "@/lib/axios";

// ── Sparkbar (lightweight bar chart using divs) ────────────────────────────

function Sparkbar({ data, color = "bg-purple-500" }: { data: number[]; color?: string }) {
  const max = Math.max(...data, 1);
  return (
    <div className="flex items-end gap-1 h-12">
      {data.map((v, i) => (
        <div key={i} className={`flex-1 ${color} rounded-sm opacity-80 hover:opacity-100 transition-opacity`} style={{ height: `${(v / max) * 100}%`, minHeight: 2 }} />
      ))}
    </div>
  );
}

// ── Metric Card ────────────────────────────────────────────────────────────

function MetricCard({ label, value, change, icon: Icon, color }: { label: string; value: string | number; change?: number; icon: React.ElementType; color: string }) {
  const TrendIcon = change == null ? Minus : change > 0 ? ArrowUpRight : ArrowDownRight;
  const trendColor = change == null ? "text-slate-400" : change > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500";
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}><Icon size={17} /></div>
        {change != null && (
          <span className={`flex items-center gap-0.5 text-xs font-semibold ${trendColor}`}>
            <TrendIcon size={13} /> {Math.abs(change)}%
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">{value}</p>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{label}</p>
    </div>
  );
}

// ── Org Table with Pagination ─────────────────────────────────────────────

function OrgStatsTable({ orgs, total, page, pages, onPageChange }: { 
  orgs: any[]; 
  total: number; 
  page: number; 
  pages: number;
  onPageChange: (page: number) => void;
}) {
  const startItem = total === 0 ? 0 : (page - 1) * 10 + 1;
  const endItem = Math.min(page * 10, total);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Organizations — User Breakdown</h3>
        <span className="text-xs text-slate-400">{total.toLocaleString()} total organizations</span>
      </div>
      {/* Header */}
      <div className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-4 px-5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800">
        {["Organization", "Teachers", "Students", "Admins", "Status"].map(h => (
          <p key={h} className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{h}</p>
        ))}
      </div>
      
      {/* Table Body */}
      {orgs.length === 0 ? (
        <div className="flex items-center justify-center py-12 text-slate-400">
          <p className="text-sm">No organizations found</p>
        </div>
      ) : (
        <>
          {orgs.map((org: any, i: number) => (
            <div key={org.id} className={`grid grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-4 items-center px-5 py-3.5 ${i !== orgs.length - 1 ? "border-b border-slate-50 dark:border-slate-800" : ""}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-purple-50 dark:bg-purple-950/40 flex items-center justify-center text-purple-600 dark:text-purple-400 text-xs font-bold flex-shrink-0">{org.name[0]}</div>
                <p className="text-sm font-medium text-slate-800 dark:text-white truncate">{org.name}</p>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 tabular-nums">{org.member_counts?.teachers ?? 0}</p>
              <p className="text-sm text-slate-600 dark:text-slate-300 tabular-nums">{org.member_counts?.students ?? 0}</p>
              <p className="text-sm text-slate-600 dark:text-slate-300 tabular-nums">{org.member_counts?.admins ?? 0}</p>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full w-fit ${org.is_active ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400" : "bg-slate-100 text-slate-400 dark:bg-slate-800"}`}>
                {org.is_active ? "Active" : "Off"}
              </span>
            </div>
          ))}
        </>
      )}

      {/* Pagination Controls */}
      {pages > 1 && (
        <div className="flex items-center justify-between px-5 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
          <p className="text-xs text-slate-500">
            Showing {startItem} - {endItem} of {total.toLocaleString()} organizations
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={page === 1}
              className="p-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 hover:text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed bg-white dark:bg-slate-900 transition-colors"
            >
              <ChevronLeft size={14} />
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
                      onClick={() => onPageChange(p)}
                      className={`w-7 h-7 text-xs font-medium rounded-lg transition-colors ${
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
              onClick={() => onPageChange(page + 1)}
              disabled={page === pages}
              className="p-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 hover:text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed bg-white dark:bg-slate-900 transition-colors"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function AnalyticsPage() {
  const [dashboard, setDashboard] = useState<any>(null);
  const [orgs, setOrgs]           = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  
  // Pagination state
  const [page, setPage]           = useState(1);
  const [totalOrgs, setTotalOrgs] = useState(0);
  const [pages, setPages]         = useState(1);
  const PAGE_SIZE = 10;

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch organizations with pagination
      const orgParams = new URLSearchParams();
      orgParams.set("page", page.toString());
      orgParams.set("page_size", PAGE_SIZE.toString());
      orgParams.set("active_only", "false");
      
      const [dashRes, orgRes, analyticsRes] = await Promise.allSettled([
        api.get("/api/superadmin/dashboard"),
        api.get(`/api/superadmin/organizations?${orgParams.toString()}`),
        api.get("/api/superadmin/analytics/overview")
      ]);

      // Handle dashboard data
      if (dashRes.status === 'fulfilled') {
        setDashboard(dashRes.value.data.data);
      } else {
        console.error("Dashboard fetch failed:", dashRes.reason);
        setError("Failed to load dashboard data");
      }

      // Handle organizations data with pagination
      if (orgRes.status === 'fulfilled') {
        setOrgs(orgRes.value.data.data || []);
        setTotalOrgs(orgRes.value.data.total || 0);
        setPages(orgRes.value.data.pages || 1);
      } else {
        console.error("Organizations fetch failed:", orgRes.reason);
      }

      // Handle analytics data (optional endpoint)
      if (analyticsRes.status === 'fulfilled') {
        setAnalytics(analyticsRes.value.data.data || null);
      } else {
        console.log("Analytics endpoint not available yet");
        setAnalytics(null);
      }
    } catch (err) {
      console.error("Load error:", err);
      setError("Failed to load analytics data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    load(); 
  }, [page]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pages) {
      setPage(newPage);
    }
  };

  const stats = dashboard?.stats || {};
  const total = (stats.total_teachers || 0) + (stats.total_students || 0) + (stats.total_admins || 0);

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
    </div>
  );

  if (error && !dashboard) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
      <p className="text-slate-500">{error}</p>
      <button onClick={load} className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-xl hover:bg-purple-700 transition-colors">
        <RefreshCw size={14} /> Retry
      </button>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Analytics & Reports</h1>
          <p className="text-sm text-slate-500 mt-0.5">Platform-wide insights and growth</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { setPage(1); load(); }} className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div>
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-4">Key Metrics</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard label="Total Organizations" value={stats.total_organizations || 0} change={5} icon={Building2} color="bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400" />
          <MetricCard label="Active Plans" value={stats.active_subscription_plans || 0} icon={BarChart3} color="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400" />
          <MetricCard label="Total Platform Users" value={total} change={12} icon={Users} color="bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400" />
          <MetricCard label="Active Organizations" value={stats.active_organizations || 0} icon={TrendingUp} color="bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400" />
        </div>
      </div>

      {/* User breakdown charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {[
          { label: "Teachers", value: stats.total_teachers || 0, pct: total > 0 ? Math.round(((stats.total_teachers || 0) / total) * 100) : 0, color: "bg-violet-500", icon: UserCheck },
          { label: "Students", value: stats.total_students || 0, pct: total > 0 ? Math.round(((stats.total_students || 0) / total) * 100) : 0, color: "bg-sky-500", icon: GraduationCap },
          { label: "Admins",   value: stats.total_admins || 0,   pct: total > 0 ? Math.round(((stats.total_admins || 0) / total) * 100) : 0,   color: "bg-amber-500", icon: Users },
        ].map(({ label, value, pct, color, icon: Icon }) => (
          <div key={label} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Icon size={15} className="text-slate-400" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</p>
              </div>
              <p className="text-xs font-bold text-slate-400">{pct}%</p>
            </div>
            <p className="text-3xl font-bold text-slate-900 dark:text-white mb-3">{value.toLocaleString()}</p>
            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2">
              <div className={`${color} h-2 rounded-full transition-all`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        ))}
      </div>

      {/* Mock growth chart using Sparkbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Simulated Growth Trend</h3>
            <p className="text-xs text-slate-400 mt-0.5">User registrations over last 12 months</p>
          </div>
          <span className="text-xs text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">Last 12 months</span>
        </div>
        <Sparkbar data={[12, 18, 15, 24, 30, 28, 35, 42, 38, 50, 48, total % 60 + 20]} color="bg-purple-500" />
        <div className="flex justify-between mt-2">
          {["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map(m => (
            <span key={m} className="text-[9px] text-slate-300 dark:text-slate-600">{m}</span>
          ))}
        </div>
      </div>

      {/* Org table with pagination */}
      <OrgStatsTable 
        orgs={orgs} 
        total={totalOrgs} 
        page={page} 
        pages={pages} 
        onPageChange={handlePageChange} 
      />
    </div>
  );
}