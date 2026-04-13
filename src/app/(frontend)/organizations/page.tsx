"use client";

/**
 * app/superadmin/organizations/page.tsx
 * Full Organizations management — list, create, detail drawer, assign subscription
 */

import React, { useEffect, useState, useCallback } from "react";
import {
  Building2, Plus, Search, Loader2, ChevronRight, Trash2,
  Users, GraduationCap, UserCheck, X, AlertCircle, CheckCircle2,
  Globe, Mail, Phone, RefreshCw, Filter, ChevronLeft, ChevronRight as ChevronRightIcon,
} from "lucide-react";
import api from "@/lib/axios";

// ── Shared UI ──────────────────────────────────────────────────────────────

function Badge({ active }: { active: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full ${active ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`} />
      {active ? "Active" : "Inactive"}
    </span>
  );
}

const inputCls = "w-full border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white bg-white dark:bg-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 transition-all";
const labelCls = "block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5";

function Toast({ message, type, onDone }: { message: string; type: "success" | "error"; onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, 3000); return () => clearTimeout(t); }, []);
  return (
    <div className={`fixed bottom-6 right-6 z-[100001] flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-sm font-medium border ${type === "success" ? "bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400" : "bg-white dark:bg-slate-900 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400"}`}>
      {type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
      {message}
    </div>
  );
}

// ── Create Org Modal ───────────────────────────────────────────────────────

function CreateOrgModal({ subscriptions, onClose, onCreated }: { subscriptions: any[]; onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ name: "", description: "", contact_email: "", contact_phone: "", domain: "", subscription_id: "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const submit = async () => {
    if (!form.name) { setErr("Organization name is required"); return; }
    setSaving(true);
    try {
      const body: any = { name: form.name, description: form.description || undefined, contact_email: form.contact_email || undefined, contact_phone: form.contact_phone || undefined, domain: form.domain || undefined };
      if (form.subscription_id) body.subscription_id = form.subscription_id;
      await api.post("/api/superadmin/organizations", body);
      onCreated();
    } catch (e: any) { 
      setErr(e.response?.data?.detail || e.message || "Failed to create organization"); 
    }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-[100001] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">New Organization</h3>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"><X size={16} /></button>
        </div>
        <div className="p-6 space-y-4">
          <div><label className={labelCls}>Name *</label><input value={form.name} onChange={e => set("name", e.target.value)} className={inputCls} placeholder="Sunrise Academy" /></div>
          <div><label className={labelCls}>Description</label><input value={form.description} onChange={e => set("description", e.target.value)} className={inputCls} placeholder="Brief description" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Contact Email</label><input type="email" value={form.contact_email} onChange={e => set("contact_email", e.target.value)} className={inputCls} placeholder="admin@school.edu" /></div>
            <div><label className={labelCls}>Phone</label><input value={form.contact_phone} onChange={e => set("contact_phone", e.target.value)} className={inputCls} placeholder="+91 98765 43210" /></div>
          </div>
          <div><label className={labelCls}>Domain</label><input value={form.domain} onChange={e => set("domain", e.target.value)} className={inputCls} placeholder="school.edu" /></div>
          <div>
            <label className={labelCls}>Subscription Plan</label>
            <select value={form.subscription_id} onChange={e => set("subscription_id", e.target.value)} className={inputCls}>
              <option value="">None (Free tier)</option>
              {subscriptions.map(s => <option key={s.id} value={s.id}>{s.name} — {s.tier}</option>)}
            </select>
          </div>
          {err && <p className="text-xs text-rose-500 flex items-center gap-1.5"><AlertCircle size={12} />{err}</p>}
          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="flex-1 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">Cancel</button>
            <button onClick={submit} disabled={saving} className="flex-1 py-2.5 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-xl transition-colors flex items-center justify-center gap-2">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Create
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Org Detail Drawer ──────────────────────────────────────────────────────

function OrgDrawer({ org, subscriptions, onClose, onUpdated }: { org: any; subscriptions: any[]; onClose: () => void; onUpdated: () => void }) {
  const [members, setMembers] = useState<any>(null);
  const [assignSub, setAssignSub] = useState(org.subscription_id || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get(`/api/superadmin/organizations/${org.id}/members`)
      .then(res => setMembers(res.data.data))
      .catch(() => {});
  }, [org.id]);

  const handleAssignSub = async () => {
    if (!assignSub) return;
    setSaving(true);
    try {
      await api.post(`/api/superadmin/subscriptions/${assignSub}/assign/${org.id}`);
      onUpdated();
    } catch (err) { 
      console.error("Assign error:", err); 
    } finally { 
      setSaving(false); 
    }
  };

  const handleDeactivate = async () => {
    if (!confirm(`Deactivate "${org.name}"?`)) return;
    try {
      await api.delete(`/api/superadmin/organizations/${org.id}`);
      onClose(); 
      onUpdated();
    } catch (err) {
      console.error("Deactivate error:", err);
    }
  };

  return (
    <div className="fixed inset-0 z-[100001] flex">
      <div className="flex-1 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">{org.name}</h3>
            <p className="text-xs text-slate-400 mt-0.5">Organization details</p>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"><X size={16} /></button>
        </div>
        <div className="p-6 flex-1 space-y-6">
          <div className="flex items-center gap-3 flex-wrap">
            <Badge active={org.is_active} />
            {org.contact_email && <span className="flex items-center gap-1 text-xs text-slate-500"><Mail size={11} />{org.contact_email}</span>}
            {org.domain && <span className="flex items-center gap-1 text-xs text-slate-500"><Globe size={11} />{org.domain}</span>}
            {org.contact_phone && <span className="flex items-center gap-1 text-xs text-slate-500"><Phone size={11} />{org.contact_phone}</span>}
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Teachers", value: org.member_counts?.teachers ?? 0, icon: UserCheck, color: "text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/40" },
              { label: "Students", value: org.member_counts?.students ?? 0, icon: GraduationCap, color: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40" },
              { label: "Admins", value: org.member_counts?.admins ?? 0, icon: Users, color: "text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40" },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3 text-center">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center mx-auto mb-1.5 ${color}`}><Icon size={14} /></div>
                <p className="text-lg font-bold text-slate-900 dark:text-white">{value}</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-wide">{label}</p>
              </div>
            ))}
          </div>

          {members && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Admins</p>
              {members.admins?.length === 0 ? <p className="text-xs text-slate-400">No admins</p> : members.admins?.map((a: any) => (
                <div key={a.id} className="flex items-center gap-2 py-2 border-b border-slate-50 dark:border-slate-800 last:border-0">
                  <div className="w-6 h-6 rounded-full bg-purple-100 dark:bg-purple-950/40 flex items-center justify-center text-purple-600 text-[10px] font-bold flex-shrink-0">{a.name[0]}</div>
                  <div className="min-w-0 flex-1"><p className="text-xs font-medium text-slate-800 dark:text-white truncate">{a.name}</p><p className="text-[10px] text-slate-400 truncate">{a.email}</p></div>
                  <Badge active={a.is_active} />
                </div>
              ))}
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Subscription Plan</p>
            <div className="flex gap-2">
              <select value={assignSub} onChange={e => setAssignSub(e.target.value)} className={inputCls + " flex-1"}>
                <option value="">None</option>
                {subscriptions.map(s => <option key={s.id} value={s.id}>{s.name} ({s.tier})</option>)}
              </select>
              <button onClick={handleAssignSub} disabled={saving} className="px-4 py-2.5 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap">
                {saving ? <Loader2 size={14} className="animate-spin" /> : "Assign"}
              </button>
            </div>
          </div>

          {org.is_active && (
            <div className="border border-rose-200 dark:border-rose-900 rounded-xl p-4">
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wide mb-1">Danger Zone</p>
              <p className="text-xs text-slate-500 mb-3">Deactivating will hide the organization from all views.</p>
              <button onClick={handleDeactivate} className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors">
                <Trash2 size={14} /> Deactivate Organization
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function OrganizationsPage() {
  const [orgs, setOrgs] = useState<any[]>([]);
  const [subs, setSubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
  const [showCreate, setShowCreate] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  
  // Pagination state
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [totalActive, setTotalActive] = useState(0);
  const PAGE_SIZE = 20;

  const showToast = (message: string, type: "success" | "error" = "success") => setToast({ message, type });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      // Build active_only parameter based on filter
      let activeOnly = true;
      if (filter === "all") activeOnly = false;
      if (filter === "inactive") activeOnly = false;
      
      const params = new URLSearchParams();
      params.set("page", page.toString());
      params.set("page_size", PAGE_SIZE.toString());
      params.set("active_only", activeOnly.toString());
      if (search) params.set("search", search);
      
      const [orgRes, subRes] = await Promise.all([
        api.get(`/api/superadmin/organizations?${params.toString()}`),
        api.get("/api/superadmin/subscriptions"),
      ]);
      
      setOrgs(orgRes.data.data || []);
      setTotal(orgRes.data.total || 0);
      setPages(orgRes.data.pages || 1);
      setSubs(subRes.data.data || []);
      
      // Get active count separately if needed
      if (filter === "all") {
        const activeRes = await api.get("/api/superadmin/organizations?active_only=true&page_size=1");
        setTotalActive(activeRes.data.total || 0);
      } else if (filter === "active") {
        setTotalActive(orgRes.data.total || 0);
      } else {
        setTotalActive(0);
      }
    } catch (err) {
      console.error("Load error:", err);
      showToast("Failed to load data", "error");
    } finally {
      setLoading(false);
    }
  }, [page, filter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pages) {
      setPage(newPage);
    }
  };

  // Reset to page 1 when filter or search changes
  useEffect(() => {
    setPage(1);
  }, [filter, search]);

  // Get display count
  const getDisplayCount = () => {
    if (filter === "all") return total;
    if (filter === "active") return totalActive;
    return total - totalActive;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {toast && <Toast message={toast.message} type={toast.type} onDone={() => setToast(null)} />}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Organizations</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {total} total · {totalActive} active
          </p>
        </div>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-xl transition-colors">
          <Plus size={15} /> New Organization
        </button>
      </div>

      {/* Controls */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
            placeholder="Search by name or email..."
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 transition-all" 
          />
        </div>
        <div className="flex bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
          {(["all", "active", "inactive"] as const).map(f => (
            <button 
              key={f} 
              onClick={() => setFilter(f)} 
              className={`px-4 py-2.5 text-sm font-medium capitalize transition-colors ${filter === f ? "bg-purple-600 text-white" : "text-slate-500 hover:text-slate-800 dark:hover:text-white"}`}
            >
              {f}
            </button>
          ))}
        </div>
        <button onClick={load} className="p-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 hover:text-slate-800 bg-white dark:bg-slate-900 dark:hover:text-white transition-colors">
          <RefreshCw size={15} />
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-7 h-7 animate-spin text-purple-500" /></div>
      ) : orgs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <Building2 className="w-14 h-14 mb-3 opacity-30" />
          <p className="text-sm font-medium">No organizations found</p>
        </div>
      ) : (
        <>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            {/* Table header */}
            <div className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
              {["Organization", "Contact", "Members", "Status", ""].map(h => (
                <p key={h} className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{h}</p>
              ))}
            </div>
            {orgs.map((org, i) => (
              <div 
                key={org.id} 
                onClick={() => setSelected(org)} 
                className={`grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 items-center px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors group ${i !== orgs.length - 1 ? "border-b border-slate-100 dark:border-slate-800" : ""}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/40 flex items-center justify-center text-purple-600 dark:text-purple-400 text-sm font-bold flex-shrink-0">
                    {org.name[0].toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{org.name}</p>
                    {org.domain && <p className="text-xs text-slate-400 truncate">{org.domain}</p>}
                  </div>
                </div>
                <p className="text-xs text-slate-500 truncate">{org.contact_email || "—"}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300">{org.member_counts.teachers}T · {org.member_counts.students}S</p>
                <Badge active={org.is_active} />
                <ChevronRight size={14} className="text-slate-300 group-hover:text-purple-500 transition-colors" />
              </div>
            ))}
          </div>

          {/* Pagination Controls */}
          {pages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">
                Showing {((page - 1) * PAGE_SIZE) + 1} - {Math.min(page * PAGE_SIZE, total)} of {total} organizations
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page === 1}
                  className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 hover:text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed bg-white dark:bg-slate-900 transition-colors"
                >
                  <ChevronLeft size={15} />
                </button>
                <div className="flex gap-1">
                  {Array.from({ length: Math.min(5, pages) }, (_, i) => {
                    let pageNum = page - 2 + i;
                    if (pageNum < 1) pageNum = 1 + i;
                    if (pageNum > pages) pageNum = pages - (4 - i);
                    if (pageNum >= 1 && pageNum <= pages) {
                      return (
                        <button
                          key={pageNum}
                          onClick={() => handlePageChange(pageNum)}
                          className={`w-9 h-9 text-sm font-medium rounded-xl transition-colors ${
                            pageNum === page
                              ? "bg-purple-600 text-white"
                              : "border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    }
                    return null;
                  })}
                </div>
                <button
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page === pages}
                  className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 hover:text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed bg-white dark:bg-slate-900 transition-colors"
                >
                  <ChevronRightIcon size={15} />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {showCreate && <CreateOrgModal subscriptions={subs} onClose={() => setShowCreate(false)} onCreated={() => { setShowCreate(false); showToast("Organization created!"); load(); }} />}
      {selected && <OrgDrawer org={selected} subscriptions={subs} onClose={() => setSelected(null)} onUpdated={() => { load(); showToast("Updated!"); }} />}
    </div>
  );
}