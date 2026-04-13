"use client";

/**
 * app/superadmin/settings/page.tsx
 * Settings — manage superadmins, platform config, change password
 */

import React, { useEffect, useState } from "react";
import {
  Settings, Shield, Plus, Loader2, X, AlertCircle, CheckCircle2,
  Trash2, Lock, Eye, EyeOff, User, Key,
} from "lucide-react";
import api from "@/lib/axios";

const labelCls = "block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5";
const inputCls = "w-full border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white bg-white dark:bg-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 transition-all";

function Toast({ message, type, onDone }: { message: string; type: "success" | "error"; onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, 3500); return () => clearTimeout(t); }, []);
  return (
    <div className={`fixed bottom-6 right-6 z-[100001] flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-sm font-medium border ${type === "success" ? "bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400" : "bg-white dark:bg-slate-900 border-rose-200 dark:border-rose-800 text-rose-600"}`}>
      {type === "success" ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />} {message}
    </div>
  );
}

// ── Add SuperAdmin Modal ───────────────────────────────────────────────────

function AddSuperAdminModal({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", bootstrap_secret: "" });
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const submit = async () => {
    if (!form.name || !form.email || !form.password || !form.bootstrap_secret) { 
      setErr("All fields are required"); 
      return; 
    }
    setSaving(true);
    try {
      await api.post("/api/superadmin/auth/signup", {
        name: form.name,
        email: form.email,
        password: form.password,
        bootstrap_secret: form.bootstrap_secret,
      });
      onAdded();
    } catch (e: any) { 
      setErr(e.response?.data?.detail || e.message || "Failed to create superadmin"); 
    }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-[100001] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Add SuperAdmin</h3>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"><X size={16} /></button>
        </div>
        <div className="p-6 space-y-4">
          <div><label className={labelCls}>Full Name *</label><input value={form.name} onChange={e => set("name", e.target.value)} className={inputCls} placeholder="Jane Smith" /></div>
          <div><label className={labelCls}>Email *</label><input type="email" value={form.email} onChange={e => set("email", e.target.value)} className={inputCls} placeholder="jane@alignai.com" /></div>
          <div>
            <label className={labelCls}>Password *</label>
            <div className="relative">
              <input type={showPw ? "text" : "password"} value={form.password} onChange={e => set("password", e.target.value)} className={inputCls + " pr-10"} placeholder="Min 8 characters" />
              <button onClick={() => setShowPw(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
          <div><label className={labelCls}>Bootstrap Secret *</label><input type="password" value={form.bootstrap_secret} onChange={e => set("bootstrap_secret", e.target.value)} className={inputCls} placeholder="Server bootstrap secret" /></div>
          {err && <p className="text-xs text-rose-500 flex items-center gap-1.5"><AlertCircle size={12} />{err}</p>}
          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="flex-1 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">Cancel</button>
            <button onClick={submit} disabled={saving} className="flex-1 py-2.5 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-xl transition-colors flex items-center justify-center gap-2">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Add SuperAdmin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Change Password Section ────────────────────────────────────────────────

function ChangePasswordSection({ onSuccess }: { onSuccess: () => void }) {
  const [form, setForm] = useState({ current_password: "", new_password: "", confirm: "" });
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const submit = async () => {
    if (!form.current_password || !form.new_password) { 
      setErr("All fields required"); 
      return; 
    }
    if (form.new_password !== form.confirm) { 
      setErr("New passwords don't match"); 
      return; 
    }
    if (form.new_password.length < 8) { 
      setErr("Password must be at least 8 characters"); 
      return; 
    }
    setSaving(true);
    try {
      await api.post("/api/superadmin/auth/change-password", { 
        current_password: form.current_password, 
        new_password: form.new_password 
      });
      setForm({ current_password: "", new_password: "", confirm: "" });
      onSuccess();
    } catch (e: any) { 
      setErr(e.response?.data?.detail || e.message || "Failed to change password"); 
    }
    finally { setSaving(false); }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-9 h-9 bg-purple-50 dark:bg-purple-950/40 rounded-xl flex items-center justify-center text-purple-600 dark:text-purple-400"><Key size={16} /></div>
        <div><h3 className="text-sm font-semibold text-slate-900 dark:text-white">Change Password</h3><p className="text-xs text-slate-400">Update your SuperAdmin password</p></div>
      </div>
      <div className="space-y-4">
        <div><label className={labelCls}>Current Password</label>
          <div className="relative">
            <input type={showPw ? "text" : "password"} value={form.current_password} onChange={e => set("current_password", e.target.value)} className={inputCls + " pr-10"} placeholder="Current password" />
            <button onClick={() => setShowPw(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">{showPw ? <EyeOff size={15} /> : <Eye size={15} />}</button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className={labelCls}>New Password</label><input type="password" value={form.new_password} onChange={e => set("new_password", e.target.value)} className={inputCls} placeholder="Min 8 characters" /></div>
          <div><label className={labelCls}>Confirm Password</label><input type="password" value={form.confirm} onChange={e => set("confirm", e.target.value)} className={inputCls} placeholder="Repeat new password" /></div>
        </div>
        {err && <p className="text-xs text-rose-500 flex items-center gap-1.5"><AlertCircle size={12} />{err}</p>}
        <button onClick={submit} disabled={saving} className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-xl transition-colors">
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Lock size={14} />} Update Password
        </button>
      </div>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const [superadmins, setSuperadmins] = useState<any[]>([]);
  const [loading, setLoading]         = useState(true);
  const [showAdd, setShowAdd]         = useState(false);
  const [toast, setToast]             = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);

  const loadSuperadmins = async () => {
    setLoading(true);
    try {
      const response = await api.get("/api/superadmin/settings/superadmins");
      setSuperadmins(response.data.data);
    } catch (err) {
      console.error("Failed to load superadmins:", err);
      setToast({ message: "Failed to load superadmins", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const loadCurrentUser = async () => {
    try {
      const token = localStorage.getItem('superadmin_token');
      if (token) {
        const response = await api.get("/api/superadmin/auth/me");
        setCurrentUser(response.data.superadmin);
        // Store in localStorage for quick access
        localStorage.setItem('sa_user', JSON.stringify(response.data.superadmin));
      }
    } catch (err) {
      console.error("Failed to load current user:", err);
    }
  };

  useEffect(() => {
    loadSuperadmins();
    loadCurrentUser();
  }, []);

  const deactivate = async (id: string, name: string) => {
    if (!confirm(`Deactivate "${name}"? They will lose access immediately.`)) return;
    try {
      await api.delete(`/api/superadmin/settings/superadmins/${id}`);
      setToast({ message: "SuperAdmin deactivated", type: "success" });
      loadSuperadmins();
    } catch (e: any) { 
      setToast({ message: e.response?.data?.detail || e.message || "Failed to deactivate", type: "error" }); 
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {toast && <Toast message={toast.message} type={toast.type} onDone={() => setToast(null)} />}

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Settings</h1>
        <p className="text-sm text-slate-500 mt-0.5">Platform configuration & SuperAdmin management</p>
      </div>

      {/* Current Session */}
      {currentUser && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 bg-purple-50 dark:bg-purple-950/40 rounded-xl flex items-center justify-center text-purple-600 dark:text-purple-400"><User size={16} /></div>
            <div><h3 className="text-sm font-semibold text-slate-900 dark:text-white">Current Session</h3><p className="text-xs text-slate-400">You are logged in as</p></div>
          </div>
          <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl px-4 py-3.5">
            <div className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              {currentUser.name?.[0]?.toUpperCase() || "S"}
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{currentUser.name}</p>
              <p className="text-xs text-slate-400">{currentUser.email}</p>
            </div>
            <span className="ml-auto text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-400">SuperAdmin</span>
          </div>
        </div>
      )}

      {/* Change Password */}
      <ChangePasswordSection onSuccess={() => setToast({ message: "Password updated successfully!", type: "success" })} />

      {/* SuperAdmins List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-purple-50 dark:bg-purple-950/40 rounded-xl flex items-center justify-center text-purple-600 dark:text-purple-400"><Shield size={16} /></div>
            <div><h3 className="text-sm font-semibold text-slate-900 dark:text-white">SuperAdmins</h3><p className="text-xs text-slate-400">{superadmins.length} accounts</p></div>
          </div>
          <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-xl transition-colors">
            <Plus size={14} /> Add SuperAdmin
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-purple-500" /></div>
        ) : superadmins.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400">
            <Shield className="w-12 h-12 mb-3 opacity-30" />
            <p className="text-sm font-medium">No superadmins found</p>
          </div>
        ) : (
          superadmins.map((sa, i) => (
            <div key={sa.id} className={`flex items-center gap-4 px-6 py-4 ${i !== superadmins.length - 1 ? "border-b border-slate-50 dark:border-slate-800" : ""}`}>
              <div className="w-9 h-9 rounded-full bg-purple-100 dark:bg-purple-950/40 flex items-center justify-center text-purple-600 dark:text-purple-400 text-sm font-bold flex-shrink-0">
                {sa.name?.[0]?.toUpperCase() || "S"}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{sa.name}</p>
                  {currentUser && sa.id === currentUser.id && (
                    <span className="text-xs text-purple-500 font-medium bg-purple-50 dark:bg-purple-950/40 px-1.5 py-0.5 rounded-md">You</span>
                  )}
                </div>
                <p className="text-xs text-slate-400">{sa.email}</p>
                {sa.last_login && <p className="text-[10px] text-slate-300 dark:text-slate-600 mt-0.5">Last login: {new Date(sa.last_login).toLocaleDateString("en-IN")}</p>}
              </div>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${sa.is_active ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400" : "bg-slate-100 text-slate-400 dark:bg-slate-800"}`}>
                {sa.is_active ? "Active" : "Inactive"}
              </span>
              {currentUser && sa.id !== currentUser.id && sa.is_active && (
                <button onClick={() => deactivate(sa.id, sa.name)} className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-all">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {/* Platform info */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">Platform Information</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          {[
            { label: "Auth Provider", value: "In-house JWT (SuperAdmin) + Clerk (teachers/students/admins)" },
            { label: "Database", value: "PostgreSQL via SQLAlchemy" },
            { label: "API Framework", value: "FastAPI" },
            { label: "Frontend", value: "Next.js 14 (App Router)" },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">{label}</p>
              <p className="text-sm text-slate-700 dark:text-slate-200">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {showAdd && (
        <AddSuperAdminModal
          onClose={() => setShowAdd(false)}
          onAdded={() => { 
            setShowAdd(false); 
            setToast({ message: "SuperAdmin added!", type: "success" }); 
            loadSuperadmins(); 
          }}
        />
      )}
    </div>
  );
}