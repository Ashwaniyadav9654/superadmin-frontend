"use client";

/**
 * app/superadmin/subscriptions/page.tsx
 * Subscription plans management — create, update, assign to orgs
 */

import React, { useEffect, useState } from "react";
import {
  CreditCard, Plus, Loader2, X, CheckCircle2, AlertCircle,
  Building2, Users, GraduationCap, Zap, Star, Crown, Package,
  Edit3, Check,
} from "lucide-react";
import api from "@/lib/axios";

// ── Constants ──────────────────────────────────────────────────────────────

const TIER_META: Record<string, { icon: React.ElementType; color: string; bg: string; border: string; label: string }> = {
  free:       { icon: Package, color: "text-slate-600 dark:text-slate-300",  bg: "bg-slate-100 dark:bg-slate-800",       border: "border-slate-200 dark:border-slate-700", label: "Free" },
  basic:      { icon: Zap,     color: "text-blue-600 dark:text-blue-400",    bg: "bg-blue-50 dark:bg-blue-950/40",        border: "border-blue-200 dark:border-blue-800", label: "Basic" },
  premium:    { icon: Star,    color: "text-violet-600 dark:text-violet-400", bg: "bg-violet-50 dark:bg-violet-950/40",   border: "border-violet-200 dark:border-violet-800", label: "Premium" },
  enterprise: { icon: Crown,   color: "text-amber-600 dark:text-amber-400",  bg: "bg-amber-50 dark:bg-amber-950/40",     border: "border-amber-200 dark:border-amber-800", label: "Enterprise" },
};

const labelCls = "block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5";
const inputCls = "w-full border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white bg-white dark:bg-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 transition-all";

function Toast({ message, type, onDone }: { message: string; type: "success" | "error"; onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, 3000); return () => clearTimeout(t); }, []);
  return (
    <div className={`fixed bottom-6 right-6 z-[100001] flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-sm font-medium border ${type === "success" ? "bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400" : "bg-white dark:bg-slate-900 border-rose-200 dark:border-rose-800 text-rose-600"}`}>
      {type === "success" ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />} {message}
    </div>
  );
}

// ── Create / Edit Modal ────────────────────────────────────────────────────

function PlanModal({ existing, onClose, onSaved }: { existing?: any; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    name: existing?.name || "",
    tier: existing?.tier || "basic",
    description: existing?.description || "",
    max_teachers: existing?.max_teachers || 10,
    max_students: existing?.max_students || 500,
    max_batches_per_teacher: existing?.max_batches_per_teacher || 10,
    monthly_price: existing?.monthly_price || "",
    yearly_price: existing?.yearly_price || "",
    features: existing?.features ? JSON.stringify(existing.features, null, 2) : '{\n  "telegram": true,\n  "ai_grading": true\n}',
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const set = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }));

  const submit = async () => {
    if (!form.name) { setErr("Plan name is required"); return; }
    setSaving(true);
    try {
      let features: any = null;
      try { features = JSON.parse(form.features); } catch { setErr("Features JSON is invalid"); setSaving(false); return; }
      const body = {
        name: form.name, tier: form.tier, description: form.description || undefined,
        max_teachers: Number(form.max_teachers), max_students: Number(form.max_students),
        max_batches_per_teacher: Number(form.max_batches_per_teacher),
        monthly_price: form.monthly_price ? Number(form.monthly_price) : null,
        yearly_price: form.yearly_price ? Number(form.yearly_price) : null,
        features,
      };
      if (existing) {
        await api.patch(`/api/superadmin/subscriptions/${existing.id}`, body);
      } else {
        await api.post("/api/superadmin/subscriptions", body);
      }
      onSaved();
    } catch (e: any) { 
      setErr(e.response?.data?.detail || e.message || "Failed to save plan"); 
    }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-[100001] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">{existing ? "Edit Plan" : "New Subscription Plan"}</h3>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"><X size={16} /></button>
        </div>
        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div><label className={labelCls}>Plan Name *</label><input value={form.name} onChange={e => set("name", e.target.value)} className={inputCls} placeholder="Premium" /></div>
            <div>
              <label className={labelCls}>Tier</label>
              <select value={form.tier} onChange={e => set("tier", e.target.value)} className={inputCls}>
                {["free", "basic", "premium", "enterprise"].map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
              </select>
            </div>
          </div>
          <div><label className={labelCls}>Description</label><input value={form.description} onChange={e => set("description", e.target.value)} className={inputCls} placeholder="What's included..." /></div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className={labelCls}>Max Teachers</label><input type="number" min={1} value={form.max_teachers} onChange={e => set("max_teachers", e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Max Students</label><input type="number" min={1} value={form.max_students} onChange={e => set("max_students", e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Batches/Teacher</label><input type="number" min={1} value={form.max_batches_per_teacher} onChange={e => set("max_batches_per_teacher", e.target.value)} className={inputCls} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Monthly Price (₹)</label><input type="number" value={form.monthly_price} onChange={e => set("monthly_price", e.target.value)} className={inputCls} placeholder="999" /></div>
            <div><label className={labelCls}>Yearly Price (₹)</label><input type="number" value={form.yearly_price} onChange={e => set("yearly_price", e.target.value)} className={inputCls} placeholder="9999" /></div>
          </div>
          <div><label className={labelCls}>Features (JSON)</label><textarea value={form.features} onChange={e => set("features", e.target.value)} rows={5} className={inputCls + " font-mono text-xs resize-none"} /></div>
          {err && <p className="text-xs text-rose-500 flex items-center gap-1.5"><AlertCircle size={12} />{err}</p>}
          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="flex-1 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">Cancel</button>
            <button onClick={submit} disabled={saving} className="flex-1 py-2.5 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-xl transition-colors flex items-center justify-center gap-2">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} {existing ? "Save Changes" : "Create Plan"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Plan Card ──────────────────────────────────────────────────────────────

function PlanCard({ plan, onEdit }: { plan: any; onEdit: () => void }) {
  const meta = TIER_META[plan.tier] || TIER_META.basic;
  const Icon = meta.icon;
  return (
    <div className={`bg-white dark:bg-slate-900 border ${meta.border} rounded-2xl p-6 hover:shadow-lg transition-all flex flex-col gap-5`}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl ${meta.bg} ${meta.color} flex items-center justify-center`}><Icon size={18} /></div>
          <div>
            <p className="text-base font-bold text-slate-900 dark:text-white">{plan.name}</p>
            <span className={`text-[11px] font-bold uppercase tracking-widest ${meta.color}`}>{meta.label}</span>
          </div>
        </div>
        <button onClick={onEdit} className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"><Edit3 size={14} /></button>
      </div>

      {plan.description && <p className="text-sm text-slate-500 dark:text-slate-400">{plan.description}</p>}

      <div className="flex items-end gap-1">
        {plan.monthly_price ? (
          <>
            <span className="text-2xl font-bold text-slate-900 dark:text-white">₹{plan.monthly_price.toLocaleString()}</span>
            <span className="text-sm text-slate-400 mb-0.5">/month</span>
            {plan.yearly_price && <span className="text-xs text-slate-400 mb-0.5 ml-2">· ₹{plan.yearly_price.toLocaleString()}/yr</span>}
          </>
        ) : <span className="text-xl font-bold text-slate-500">Free</span>}
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          { label: "Teachers", value: plan.max_teachers, icon: Users },
          { label: "Students", value: plan.max_students, icon: GraduationCap },
          { label: "Orgs", value: plan.organizations_count, icon: Building2 },
        ].map(({ label, value, icon: I }) => (
          <div key={label} className="bg-slate-50 dark:bg-slate-800/60 rounded-xl py-2">
            <p className="text-sm font-bold text-slate-900 dark:text-white">{value}</p>
            <p className="text-[10px] text-slate-400 uppercase tracking-wide">{label}</p>
          </div>
        ))}
      </div>

      {plan.features && (
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(plan.features).filter(([, v]) => v === true).map(([k]) => (
            <span key={k} className="flex items-center gap-1 text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-md font-medium">
              <Check size={9} className="text-emerald-500" /> {k.replace(/_/g, " ")}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
        <span className={`w-2 h-2 rounded-full ${plan.is_active ? "bg-emerald-500" : "bg-slate-300"}`} />
        <span className="text-xs text-slate-400">{plan.is_active ? "Active" : "Inactive"} · {plan.organizations_count} organizations</span>
      </div>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function SubscriptionsPage() {
  const [plans, setPlans]   = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing]   = useState<any>(null);
  const [toast, setToast]   = useState<{ message: string; type: "success" | "error" } | null>(null);

  const load = () => {
    setLoading(true);
    api.get("/api/superadmin/subscriptions")
      .then(res => setPlans(res.data.data))
      .catch(err => console.error("Load error:", err))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const TIER_ORDER = ["free", "basic", "premium", "enterprise"];
  const sorted = [...plans].sort((a, b) => TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier));

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {toast && <Toast message={toast.message} type={toast.type} onDone={() => setToast(null)} />}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Subscriptions & Billing</h1>
          <p className="text-sm text-slate-500 mt-0.5">{plans.length} plans configured</p>
        </div>
        <button onClick={() => { setEditing(null); setShowModal(true); }} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-xl transition-colors">
          <Plus size={15} /> New Plan
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-7 h-7 animate-spin text-purple-500" /></div>
      ) : plans.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <CreditCard className="w-14 h-14 mb-3 opacity-30" />
          <p className="text-sm font-medium">No subscription plans yet</p>
          <button onClick={() => setShowModal(true)} className="mt-3 text-purple-600 dark:text-purple-400 text-sm font-medium hover:underline">Create your first plan</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-5">
          {sorted.map(plan => (
            <PlanCard key={plan.id} plan={plan} onEdit={() => { setEditing(plan); setShowModal(true); }} />
          ))}
        </div>
      )}

      {showModal && (
        <PlanModal
          existing={editing}
          onClose={() => { setShowModal(false); setEditing(null); }}
          onSaved={() => { setShowModal(false); setEditing(null); setToast({ message: editing ? "Plan updated!" : "Plan created!", type: "success" }); load(); }}
        />
      )}
    </div>
  );
}