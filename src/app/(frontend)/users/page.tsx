// app/superadmin/users/page.tsx (with pagination)

"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Users, UserPlus, Search, Loader2, X, AlertCircle, CheckCircle2,
  GraduationCap, UserCheck, Shield, Mail, Hash, Key, Eye, EyeOff,
  ChevronLeft, ChevronRight,
} from "lucide-react";
import api from "@/lib/axios";

const labelCls = "block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5";
const inputCls = "w-full border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white bg-white dark:bg-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 transition-all";

const ROLE_META: Record<string, { color: string; bg: string; icon: React.ElementType; label: string }> = {
  teacher: { color: "text-violet-700 dark:text-violet-400", bg: "bg-violet-50 dark:bg-violet-950/40", icon: UserCheck, label: "Teacher" },
  student: { color: "text-sky-700 dark:text-sky-400", bg: "bg-sky-50 dark:bg-sky-950/40", icon: GraduationCap, label: "Student" },
  admin: { color: "text-amber-700 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-950/40", icon: Shield, label: "Admin" },
};

function formatErrorMessage(error: any): string {
  if (!error) return "An error occurred";
  if (error.detail && Array.isArray(error.detail)) {
    return error.detail.map((err: any) => {
      const field = err.loc?.join('.') || 'unknown';
      return `${field}: ${err.msg}`;
    }).join(', ');
  }
  if (typeof error.detail === 'string') return error.detail;
  if (error.message) return error.message;
  return "Request failed";
}

function Toast({ message, type, onDone }: { message: string; type: "success" | "error"; onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, 3000); return () => clearTimeout(t); }, []);
  return (
    <div className={`fixed bottom-6 right-6 z-[100001] flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-sm font-medium border ${type === "success" ? "bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400" : "bg-white dark:bg-slate-900 border-rose-200 dark:border-rose-800 text-rose-600"}`}>
      {type === "success" ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
      <span>{message}</span>
    </div>
  );
}

function CreateUserModal({ orgs, onClose, onCreated }: { orgs: any[]; onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ 
    role: "teacher", 
    email: "", 
    password: "", 
    name: "",
    first_name: "",
    last_name: "",
    roll_number: "", 
    organization_id: "", 
    student_limit: "100" 
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const submit = async () => {
    if (!form.email || !form.password) { setErr("Email and password are required"); return; }
    if (!form.first_name && !form.last_name && !form.name) { setErr("At least first name or full name is required"); return; }
    if (form.role === "student" && !form.roll_number) { setErr("Roll number is required for students"); return; }
    if ((form.role === "admin" || form.role === "teacher") && !form.organization_id) {
      setErr("Organization is required for teachers and admins");
      return;
    }

    setSaving(true);
    setErr("");
    try {
      const body: any = {
        role: form.role,
        email: form.email,
        password: form.password,
        name: form.name || `${form.first_name} ${form.last_name}`.trim(),
        first_name: form.first_name || null,
        last_name: form.last_name || null,
      };
      if (form.role === "student") {
        body.roll_number = form.roll_number;
        if (form.organization_id) body.organization_id = form.organization_id;
      }
      if (form.role === "admin") {
        body.organization_id = form.organization_id;
      }
      if (form.role === "teacher") {
        body.organization_id = form.organization_id;
        body.student_limit = Number(form.student_limit);
      }
      await api.post("/api/superadmin/users/create", body);
      onCreated();
    } catch (e: any) {
      const errorMessage = formatErrorMessage(e.response?.data || e);
      setErr(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100001] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Create User Account</h3>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"><X size={16} /></button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className={labelCls}>Role</label>
            <div className="grid grid-cols-3 gap-2">
              {(["teacher", "student", "admin"] as const).map(r => {
                const meta = ROLE_META[r];
                const Icon = meta.icon;
                return (
                  <button key={r} onClick={() => set("role", r)} className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border-2 transition-all text-sm font-semibold ${form.role === r ? `border-purple-500 ${meta.bg} ${meta.color}` : "border-slate-200 dark:border-slate-700 text-slate-400 hover:border-slate-300"}`}>
                    <Icon size={16} /> {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>First Name *</label><input value={form.first_name} onChange={e => set("first_name", e.target.value)} className={inputCls} placeholder="Jane" required /></div>
            <div><label className={labelCls}>Last Name</label><input value={form.last_name} onChange={e => set("last_name", e.target.value)} className={inputCls} placeholder="Doe" /></div>
          </div>
          
          <div><label className={labelCls}>Full Name (Optional)</label><input value={form.name} onChange={e => set("name", e.target.value)} className={inputCls} placeholder="Full name (if different from first+last)" /><p className="text-xs text-slate-400 mt-1">Leave blank to use first + last name</p></div>
          <div><label className={labelCls}>Email *</label><input type="email" value={form.email} onChange={e => set("email", e.target.value)} className={inputCls} placeholder="user@school.edu" /></div>
          <div><label className={labelCls}>Password *</label><input type="password" value={form.password} onChange={e => set("password", e.target.value)} className={inputCls} placeholder="Min 8 characters" /></div>

          {form.role === "student" && (
            <>
              <div><label className={labelCls}>Roll Number *</label><input value={form.roll_number} onChange={e => set("roll_number", e.target.value)} className={inputCls} placeholder="STU2024001" /></div>
              <div><label className={labelCls}>Organization (Optional)</label><select value={form.organization_id} onChange={e => set("organization_id", e.target.value)} className={inputCls}><option value="">Select an organization</option>{orgs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></div>
            </>
          )}

          {(form.role === "teacher" || form.role === "admin") && (
            <div><label className={labelCls}>Organization *</label><select value={form.organization_id} onChange={e => set("organization_id", e.target.value)} className={inputCls}><option value="">Select an organization</option>{orgs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></div>
          )}

          {form.role === "teacher" && <div><label className={labelCls}>Student Limit</label><input type="number" value={form.student_limit} onChange={e => set("student_limit", e.target.value)} className={inputCls} /></div>}

          {err && <p className="text-xs text-rose-500 flex items-center gap-1.5"><AlertCircle size={12} />{err}</p>}

          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="flex-1 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">Cancel</button>
            <button onClick={submit} disabled={saving} className="flex-1 py-2.5 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-xl transition-colors flex items-center justify-center gap-2">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />} Create Account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ResetPasswordModal({ user, userType, onClose, onReset }: { user: any; userType: string; onClose: () => void; onReset: () => void }) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [err, setErr] = useState("");

  const meta = ROLE_META[userType] || ROLE_META.teacher;
  const RoleIcon = meta.icon;

  const submit = async () => {
    if (!newPassword || !confirmPassword) {
      setErr("Both password fields are required");
      return;
    }
    if (newPassword.length < 8) {
      setErr("Password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErr("Passwords do not match");
      return;
    }

    setResetting(true);
    setErr("");
    try {
      await api.post("/api/superadmin/users/reset-password", {
        user_id: user.id,
        user_type: userType,
        new_password: newPassword,
      });
      onReset();
    } catch (e: any) {
      const errorMessage = formatErrorMessage(e.response?.data || e);
      setErr(errorMessage);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100001] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Reset Password</h3>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"><X size={16} /></button>
        </div>
        <div className="p-6 space-y-4">
          <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3">
            <p className="text-sm font-medium text-slate-900 dark:text-white">{user.name}</p>
            <p className="text-xs text-slate-500">{user.email}</p>
            <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full mt-1 ${meta.bg} ${meta.color}`}>
              <RoleIcon size={10} />
              {meta.label}
            </span>
          </div>

          <div>
            <label className={labelCls}>New Password</label>
            <div className="relative">
              <input type={showPassword ? "text" : "password"} value={newPassword} onChange={e => setNewPassword(e.target.value)} className={inputCls + " pr-10"} placeholder="Min 8 characters" />
              <button onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div>
            <label className={labelCls}>Confirm Password</label>
            <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className={inputCls} placeholder="Confirm new password" />
          </div>

          {err && <p className="text-xs text-rose-500 flex items-center gap-1.5"><AlertCircle size={12} />{err}</p>}

          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="flex-1 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">Cancel</button>
            <button onClick={submit} disabled={resetting} className="flex-1 py-2.5 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-xl transition-colors flex items-center justify-center gap-2">
              {resetting ? <Loader2 size={14} className="animate-spin" /> : <Key size={14} />} Reset Password
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function UserRow({ user, isLast, onResetPassword }: { user: any; isLast: boolean; onResetPassword: (user: any, role: string) => void }) {
  const meta = ROLE_META[user.role] || ROLE_META.teacher;
  const Icon = meta.icon;
  return (
    <div className={`flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${!isLast ? "border-b border-slate-100 dark:border-slate-800" : ""}`}>
      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${meta.bg} ${meta.color}`}>
        {user.name?.[0]?.toUpperCase() || "?"}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{user.name || "—"}</p>
        <p className="text-xs text-slate-400 flex items-center gap-1 truncate"><Mail size={10} />{user.email}</p>
      </div>
      {user.roll_number && <p className="text-xs text-slate-400 hidden sm:flex items-center gap-1"><Hash size={10} />{user.roll_number}</p>}
      <span className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${meta.bg} ${meta.color}`}><Icon size={11} /> {meta.label}</span>
      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${user.is_active ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400" : "bg-slate-100 text-slate-400 dark:bg-slate-800"}`}>
        {user.is_active ? "Active" : "Inactive"}
      </span>
      <button
        onClick={() => onResetPassword(user, user.role)}
        className="p-1.5 text-slate-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/40 rounded-lg transition-all"
        title="Reset Password"
      >
        <Key size={14} />
      </button>
    </div>
  );
}

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [orgs, setOrgs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [resetUser, setResetUser] = useState<{ user: any; role: string } | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Pagination state
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const PAGE_SIZE = 25;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("page", page.toString());
      params.set("page_size", PAGE_SIZE.toString());
      if (roleFilter) params.set("role", roleFilter);
      if (search) params.set("search", search);

      const [usersRes, orgsRes] = await Promise.all([
        api.get(`/api/superadmin/users?${params.toString()}`),
        api.get("/api/superadmin/organizations?active_only=true&page_size=100")
      ]);

      setUsers(usersRes.data.data || []);
      setTotal(usersRes.data.total || 0);
      setPages(usersRes.data.pages || 1);
      setOrgs(orgsRes.data.data || []);
    } catch (err: any) {
      console.error("Load error:", err);
      const errorMessage = formatErrorMessage(err.response?.data || err);
      setError(errorMessage);
      setToast({ message: errorMessage, type: "error" });
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (page !== 1) setPage(1);
      else load();
    }, 300);
    return () => clearTimeout(timer);
  }, [roleFilter, search]);

  useEffect(() => {
    load();
  }, [page]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pages) {
      setPage(newPage);
    }
  };

  const counts = {
    all: total,
    teacher: users.filter(u => u.role === "teacher").length,
    student: users.filter(u => u.role === "student").length,
    admin: users.filter(u => u.role === "admin").length
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {toast && <Toast message={toast.message} type={toast.type} onDone={() => setToast(null)} />}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Users</h1>
          <p className="text-sm text-slate-500 mt-0.5">Global user management · {total} total users</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-xl transition-colors">
          <UserPlus size={15} /> Create User
        </button>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "All Users", value: counts.all, icon: Users, color: "text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800" },
          { label: "Teachers", value: counts.teacher, icon: UserCheck, color: "text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/40" },
          { label: "Students", value: counts.student, icon: GraduationCap, color: "text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40" },
          { label: "Admins", value: counts.admin, icon: Shield, color: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}><Icon size={16} /></div>
            <div><p className="text-xl font-bold text-slate-900 dark:text-white">{value.toLocaleString()}</p><p className="text-xs text-slate-400">{label}</p></div>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            value={search} 
            onChange={e => { setSearch(e.target.value); setPage(1); }} 
            placeholder="Search by name or email..." 
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 transition-all" 
          />
        </div>
        <div className="flex bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
          {[
            { value: "", label: "All" },
            { value: "teacher", label: "Teachers" },
            { value: "student", label: "Students" },
            { value: "admin", label: "Admins" }
          ].map(({ value, label }) => (
            <button 
              key={value} 
              onClick={() => { setRoleFilter(value); setPage(1); }} 
              className={`px-4 py-2.5 text-sm font-medium transition-colors ${roleFilter === value ? "bg-purple-600 text-white" : "text-slate-500 hover:text-slate-800 dark:hover:text-white"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex flex-col items-center justify-center py-20 text-slate-500">
          <AlertCircle className="w-12 h-12 text-rose-400 mb-3" />
          <p className="text-sm font-medium">{error}</p>
          <button onClick={load} className="mt-3 flex items-center gap-2 px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-xl hover:bg-purple-700 transition-colors">Retry</button>
        </div>
      )}

      {!error && loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-7 h-7 animate-spin text-purple-500" /></div>
      ) : !error && users.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <Users className="w-14 h-14 mb-3 opacity-30" />
          <p className="text-sm font-medium">No users found</p>
        </div>
      ) : !error && users.length > 0 ? (
        <>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                Showing {((page - 1) * PAGE_SIZE) + 1} - {Math.min(page * PAGE_SIZE, total)} of {total} users
              </p>
            </div>
            {users.map((user, i) => (
              <UserRow key={user.id} user={user} isLast={i === users.length - 1} onResetPassword={(u, role) => setResetUser({ user: u, role })} />
            ))}
          </div>

          {/* Pagination Controls */}
          {pages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">Page {page} of {pages}</p>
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
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </>
      ) : null}

      {showCreate && <CreateUserModal orgs={orgs} onClose={() => setShowCreate(false)} onCreated={() => { setShowCreate(false); setToast({ message: "User account created!", type: "success" }); load(); }} />}
      {resetUser && <ResetPasswordModal user={resetUser.user} userType={resetUser.role} onClose={() => setResetUser(null)} onReset={() => { setResetUser(null); setToast({ message: `Password reset successfully for ${resetUser.user.name}`, type: "success" }); load(); }} />}
    </div>
  );
}