"use client";
import React, { useState, useEffect } from 'react';
import {
  Moon, Sun, Brain, ArrowRight, LogOut, Play, Shield
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Toaster, toast } from 'react-hot-toast';

// ── Swap this per frontend ──────────────────────────────────────────────────
const PORTAL_NAME = "Super Admin"; // "Admin" | "Teacher" | "Student" | "Super Admin"
// ───────────────────────────────────────────────────────────────────────────

const PORTAL_CONFIG: Record<string, { badge: string; dashboardPath: string }> = {
  "Admin":       { badge: "Admin Portal",   dashboardPath: "/dashboard" },
  "Teacher":     { badge: "Teacher Portal", dashboardPath: "/dashboard" },
  "Student":     { badge: "Student Portal", dashboardPath: "/dashboard" },
  "Super Admin": { badge: "Super Admin",    dashboardPath: "/dashboard" },
};

const COPILOT_DEMOS = [
  { cmd: "Create test for Chapter 3",                   res: "Generated 20 unique questions. Assigned to Batch B." },
  { cmd: "Send reminder to Batch A about tomorrow's test", res: "WhatsApp + Email sent to 34 students instantly." },
  { cmd: "Update midterm marks for Batch C",            res: "Gradebook updated. Analytics refreshed." },
];

const STATS = [
  { value: "70%",  label: "Admin time saved",     bg: "#EEEDFE", color: "#534AB7", sub: "#7F77DD" },
  { value: "5x",   label: "Faster grading",        bg: "#E1F5EE", color: "#0F6E56", sub: "#1D9E75" },
  { value: "0",    label: "Manual Excel work",     bg: null,      color: null,      sub: null },
  { value: "100%", label: "Student comms covered", bg: "#EAF3DE", color: "#3B6D11", sub: "#639922" },
];

const PILLARS = [
  {
    title: "AI Powered Automation",
    lightBg: "#EEEDFE", iconColor: "#7F77DD",
    items: [
      "Auto-generate tests and questions",
      "Automatic grading with instant results",
      "Lecture transcription and summaries",
      "AI created notes and homework",
      "Smart reports and analytics",
    ],
  },
  {
    title: "Complete Class Management",
    lightBg: "#E1F5EE", iconColor: "#1D9E75",
    items: [
      "Create batches and enroll students",
      "Lecture-wise attendance tracking",
      "Assignments and submissions",
      "Excel-like gradebook",
      "Record sheets with auto updates",
    ],
  },
  {
    title: "Instant Student Communication",
    lightBg: "#EAF3DE", iconColor: "#639922",
    items: [
      "WhatsApp, Telegram and Email",
      "Batch or individual messages",
      "Deadlines and reminders",
      "Personal messages",
      "Announcements in one click",
    ],
  },
];

// ── Theme tokens ────────────────────────────────────────────────────────────
function useTheme(dark: boolean) {
  return {
    page:    dark ? 'bg-[#0E0E12] text-white'          : 'bg-white text-gray-900',
    header:  dark ? 'bg-[#14141A] border-white/8'      : 'bg-gray-50 border-gray-200',
    card:    dark ? 'bg-[#18181F] border-white/10'     : 'bg-white border-gray-200',
    surface: dark ? 'bg-[#14141A] border-white/8'      : 'bg-gray-50 border-gray-200',
    text:    dark ? 'text-white'                        : 'text-gray-900',
    muted:   dark ? 'text-gray-400'                    : 'text-gray-500',
    divider: dark ? 'bg-white/8'                       : 'bg-gray-100',
    pillIcon:(color: string) => dark
      ? `rgba(255,255,255,0.06)`   // subtle in dark
      : color,                     // vivid in light
    statBg:  (bg: string | null) => dark
      ? 'bg-[#18181F] border border-white/10'
      : bg ? '' : 'bg-white border border-gray-200',
  };
}
// ───────────────────────────────────────────────────────────────────────────

export default function SuperAdminLanding() {
  const router = useRouter();
  const [darkMode, setDarkMode] = useState(false);
  const [copilotStep, setCopilotStep] = useState(0);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminName, setAdminName] = useState<string | null>(null);

  const tk = useTheme(darkMode);
  const { badge, dashboardPath } = PORTAL_CONFIG[PORTAL_NAME] ?? PORTAL_CONFIG["Super Admin"];

  // Check authentication on mount
  useEffect(() => {
    const token = localStorage.getItem('superadmin_token');
    const name = localStorage.getItem('superadmin_name');
    
    if (token) {
      setIsAuthenticated(true);
      setAdminName(name);
      
      // Optional: Validate token with backend
      validateToken(token);
    } else {
      setIsAuthenticated(false);
      setAdminName(null);
    }
  }, []);

  // Validate token with backend
  const validateToken = async (token: string) => {
    try {
      const response = await fetch('http://localhost:8000/api/superadmin/auth/verify', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        // Token is invalid, clear storage
        localStorage.removeItem('superadmin_token');
        localStorage.removeItem('superadmin_name');
        localStorage.removeItem('superadmin_email');
        setIsAuthenticated(false);
        setAdminName(null);
        toast.error('Session expired. Please sign in again.');
      }
    } catch (error) {
      console.error('Token validation error:', error);
      // Don't logout on network errors, let the user try actions
    }
  };

  const handleSignOut = async () => {
    try {
      const token = localStorage.getItem('superadmin_token');
      
      // Optional: Call logout endpoint
      if (token) {
        await fetch('http://localhost:8000/api/superadmin/auth/logout', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear local storage regardless of API response
      localStorage.removeItem('superadmin_token');
      localStorage.removeItem('superadmin_name');
      localStorage.removeItem('superadmin_email');
      setIsAuthenticated(false);
      setAdminName(null);
      toast.success('Signed out successfully');
      router.push('/sign-in');
    }
  };

  const handleSignIn = () => {
    router.push('/sign-in');
  };

  const handleDashboard = () => {
    router.push(dashboardPath);
  };

  const PrimaryCTA = () => isAuthenticated ? (
    <button
      onClick={handleDashboard}
      className="inline-flex items-center gap-2 px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium transition-colors"
    >
      Go to Dashboard <ArrowRight size={14} />
    </button>
  ) : (
    <button
      onClick={handleSignIn}
      className="inline-flex items-center gap-2 px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium transition-colors"
    >
      Sign In <ArrowRight size={14} />
    </button>
  );

  return (
    <div className={`min-h-screen transition-colors duration-300 ${tk.page}`}>

      {/* ── Header ───────────────────────────────────────────────────── */}
      <header className={`sticky top-0 z-30 border-b backdrop-blur-sm ${tk.header}`}>
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">

          {/* Logo + badge */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center">
              <Image src="/images/logo/svg-logo.svg" alt="AlignAI" width={16} height={16} />
            </div>
            <span className={`font-medium text-[15px] ${tk.text}`}>
              Align<span className="text-purple-500">AI</span>
            </span>
            <span className="text-[11px] bg-purple-100 text-purple-700 font-medium px-2 py-0.5 rounded-full flex items-center gap-1">
              <Shield size={10} />
              {badge}
            </span>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {isAuthenticated && (
              <>
                <span className={`text-sm hidden sm:inline-block ${tk.muted}`}>
                  👋 {adminName || 'Super Admin'}
                </span>
                <button
                  onClick={handleSignOut}
                  className="text-sm px-3 py-1.5 rounded-lg text-red-500 border border-red-200 hover:bg-red-50 transition-colors flex items-center gap-1.5"
                >
                  <LogOut size={13} /> Sign out
                </button>
              </>
            )}

            <PrimaryCTA />

            {/* Theme toggle */}
            <button
              onClick={() => setDarkMode(d => !d)}
              className={`p-2 rounded-lg border transition-colors ${
                darkMode
                  ? 'border-white/10 text-gray-300 hover:bg-white/5'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-100'
              }`}
            >
              {darkMode ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-16">

        {/* ── Welcome banner (signed in only) ──────────────────────── */}
        {isAuthenticated && adminName && (
          <div className="mb-10 px-4 py-3 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 text-sm text-center">
            Welcome back, {adminName}! Ready to manage your platform?
          </div>
        )}

        {/* ── Hero ─────────────────────────────────────────────────── */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium mb-6 ${
            darkMode
              ? 'bg-purple-900/40 border border-purple-700/50 text-purple-300'
              : 'bg-purple-50 border border-purple-200 text-purple-600'
          }`}>
            <span className="w-1.5 h-1.5 bg-purple-500 rounded-full" />
            Super Admin Dashboard · Platform Control
          </div>

          <h1 className={`text-5xl font-medium leading-tight mb-5 ${tk.text}`}>
            Complete platform control.<br />
            <span className="text-purple-500">For enterprise oversight.</span>
          </h1>

          <p className={`text-lg leading-relaxed mb-8 ${tk.muted}`}>
            Manage organizations, monitor all activities, configure system settings,
            and get insights across your entire platform.{' '}
            <span className={tk.text}>Centralized control for maximum efficiency.</span>
          </p>

          {/* ← Single adaptive CTA */}
          <PrimaryCTA />
        </div>

        {/* ── Copilot demo card ─────────────────────────────────────── */}
        <div className={`max-w-xl mx-auto border rounded-xl p-5 mb-16 ${tk.card}`}>
          <p className={`text-xs font-medium mb-4 uppercase tracking-wide ${tk.muted}`}>
            Super Admin Actions — just type a command
          </p>
          <div className="flex flex-col gap-3">
            <div className="flex gap-2 items-start">
              <span className="text-purple-500 text-xs font-medium mt-0.5 shrink-0">you ›</span>
              <span className={`text-sm ${tk.text}`}>{COPILOT_DEMOS[copilotStep].cmd}</span>
            </div>
            <div className="flex gap-2 items-start">
              <span className="text-green-500 text-xs font-medium mt-0.5 shrink-0">✓</span>
              <span className={`text-sm ${tk.muted}`}>{COPILOT_DEMOS[copilotStep].res}</span>
            </div>
            <div className={`h-px my-1 ${tk.divider}`} />
            <div className="flex gap-2 items-center">
              <span className={`text-xs font-medium shrink-0 ${tk.muted}`}>you ›</span>
              <span className={`text-sm animate-pulse ${tk.muted}`}>|</span>
            </div>
          </div>
        </div>

        {/* ── Stats ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-16">
          {STATS.map((s, i) => (
            <div
              key={i}
              className={`rounded-xl p-5 text-center ${tk.statBg(s.bg)}`}
              style={!darkMode && s.bg ? { background: s.bg } : {}}
            >
              <div
                className={`text-3xl font-medium mb-1 ${!s.color || darkMode ? tk.text : ''}`}
                style={!darkMode && s.color ? { color: s.color } : {}}
              >
                {s.value}
              </div>
              <div
                className={`text-xs ${!s.sub || darkMode ? tk.muted : ''}`}
                style={!darkMode && s.sub ? { color: s.sub } : {}}
              >
                {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* ── Three pillars ─────────────────────────────────────────── */}
        <div className="mb-16">
          <div className="text-center mb-8">
            <h2 className={`text-2xl font-medium mb-2 ${tk.text}`}>Complete platform management</h2>
            <p className={`text-sm ${tk.muted}`}>Everything you need to manage your educational platform.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {PILLARS.map((p, i) => (
              <div key={i} className={`border rounded-xl p-6 ${tk.card}`}>
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center mb-4"
                  style={{ background: tk.pillIcon(p.lightBg) }}
                >
                  <Brain size={16} color={darkMode ? p.iconColor : p.iconColor} />
                </div>
                <div className={`font-medium text-sm mb-3 ${tk.text}`}>{p.title}</div>
                <ul className="space-y-1.5">
                  {p.items.map((item, j) => (
                    <li key={j} className={`text-xs ${tk.muted}`}>→ {item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* ── Footer CTA ────────────────────────────────────────────── */}
        <div className={`border rounded-xl px-8 py-10 text-center ${tk.surface}`}>
          <p className={`text-xs uppercase tracking-wider font-medium mb-2 ${tk.muted}`}>
            Full platform access · Enterprise ready
          </p>
          <h2 className={`text-xl font-medium mb-2 ${tk.text}`}>
            Ready to manage your platform?
          </h2>
          <p className={`text-sm mb-6 ${tk.muted}`}>
            Get complete visibility and control over all organizations and activities.
          </p>
          <PrimaryCTA />
        </div>

      </div>
      <Toaster position="top-right" />
    </div>
  );
}