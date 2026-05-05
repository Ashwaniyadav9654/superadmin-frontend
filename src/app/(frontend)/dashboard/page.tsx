// "use client";

// /**
//  * app/superadmin/dashboard/page.tsx
//  * SuperAdmin Dashboard — Overview & platform stats
//  */

// import React, { useEffect, useState } from "react";
// import {
//   Building2, Users, UserCheck, GraduationCap, CreditCard,
//   TrendingUp, ArrowUpRight, Loader2, RefreshCw, Activity,
//   ChevronRight, CheckCircle2, AlertTriangle,
// } from "lucide-react";
// import api from "@/lib/axios";

// // ─────────────────────────────────────────────────────────────
// // Sub-components
// // ─────────────────────────────────────────────────────────────

// function StatCard({
//   label, value, sub, icon: Icon, trend, color,
// }: {
//   label: string; value: string | number; sub?: string;
//   icon: React.ElementType; trend?: string; color: string;
// }) {
//   return (
//     <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-4 hover:shadow-md transition-shadow">
//       <div className="flex items-start justify-between">
//         <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
//           <Icon size={18} />
//         </div>
//         {trend && (
//           <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full">
//             <ArrowUpRight size={12} /> {trend}
//           </span>
//         )}
//       </div>
//       <div>
//         <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">{value}</p>
//         <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-0.5">{label}</p>
//         {sub && <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{sub}</p>}
//       </div>
//     </div>
//   );
// }

// function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
//   return (
//     <div className="mb-4">
//       <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h2>
//       {subtitle && <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
//     </div>
//   );
// }

// // ─────────────────────────────────────────────────────────────
// // Page
// // ─────────────────────────────────────────────────────────────

// export default function SuperAdminDashboardPage() {
//   const [data, setData]       = useState<any>(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError]     = useState("");

//   const load = async () => {
//     setLoading(true);
//     setError("");
//     try {
//       const response = await api.get("/api/superadmin/dashboard");
//       setData(response.data.data);
//     } catch (err: any) {
//       console.error("Dashboard error:", err);
//       setError(err.response?.data?.detail || "Failed to load dashboard data");
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => { load(); }, []);

//   if (loading) return (
//     <div className="flex items-center justify-center min-h-[60vh]">
//       <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
//     </div>
//   );

//   if (error) return (
//     <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-slate-500">
//       <AlertTriangle className="w-12 h-12 text-rose-400" />
//       <p>{error}</p>
//       <button onClick={load} className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-xl hover:bg-purple-700 transition-colors">
//         <RefreshCw size={14} /> Retry
//       </button>
//     </div>
//   );

//   const stats = data?.stats || {};
//   const recentOrgs = data?.recent_organizations || [];

//   return (
//     <div className="max-w-6xl mx-auto space-y-8">
//       {/* Header */}
//       <div className="flex items-center justify-between">
//         <div>
//           <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
//           <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Platform-wide overview</p>
//         </div>
//         <button onClick={load} className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
//           <RefreshCw size={14} /> Refresh
//         </button>
//       </div>

//       {/* Stats grid */}
//       <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
//         {/* <StatCard label="Total Organizations" value={stats.total_organizations ?? 0} sub={`${stats.active_organizations ?? 0} active`} icon={Building2} color="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400" trend="+2 this month" /> */}
//         <StatCard label="Total Organizations" value={stats.total_organizations ?? 0} sub={`${stats.active_organizations ?? 0} active`} icon={Building2} color="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400"  />
//         <StatCard label="Active Subscriptions" value={stats.active_subscription_plans ?? 0} icon={CreditCard} color="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400" />
//         <StatCard label="Teachers" value={stats.total_teachers ?? 0} icon={UserCheck} color="bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400" />
//         <StatCard label="Students" value={stats.total_students ?? 0} icon={GraduationCap} color="bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400" />
//         <StatCard label="Admins" value={stats.total_admins ?? 0} icon={Users} color="bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400" />
//         <StatCard label="Total Users" value={(stats.total_teachers ?? 0) + (stats.total_students ?? 0) + (stats.total_admins ?? 0)} icon={Activity} color="bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400" />
//       </div>

//       {/* Recent organizations */}
//       {recentOrgs.length > 0 && (
//         <div>
//           <SectionHeader title="Recently Joined Organizations" subtitle="Latest organizations onboarded to the platform" />
//           <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
//             {recentOrgs.map((org: any, i: number) => (
//               <div key={org.id} className={`flex items-center gap-4 px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer group ${i !== recentOrgs.length - 1 ? "border-b border-slate-100 dark:border-slate-800" : ""}`}>
//                 <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400 text-sm font-bold flex-shrink-0">
//                   {org.name[0].toUpperCase()}
//                 </div>
//                 <div className="flex-1 min-w-0">
//                   <p className="text-sm font-semibold text-slate-900 dark:text-white">{org.name}</p>
//                   <p className="text-xs text-slate-400 truncate">{org.contact_email || "—"}</p>
//                 </div>
//                 <div className="flex items-center gap-3">
//                   <span className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${org.is_active ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}>
//                     {org.is_active ? <CheckCircle2 size={11} /> : null}
//                     {org.is_active ? "Active" : "Inactive"}
//                   </span>
//                   <span className="text-xs text-slate-400">{new Date(org.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>
//                   <ChevronRight size={14} className="text-slate-300 group-hover:text-purple-500 transition-colors" />
//                 </div>
//               </div>
//             ))}
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

import React from 'react'

function page() {
  return (
    <div>Dashboard</div>
  )
}

export default page