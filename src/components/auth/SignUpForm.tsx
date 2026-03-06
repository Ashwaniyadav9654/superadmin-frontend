// app/sign-up/page.tsx
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeftIcon } from "@/icons"; // Adjust path to your icon component
import { toast } from "sonner";

type UserRole = "student" | "teacher" | null;

export default function CustomSignUpPage() {
  const router = useRouter();

  const [step, setStep] = useState<"role" | "form">("role");
  const [selectedRole, setSelectedRole] = useState<UserRole>(null);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRoleSelect = (role: UserRole) => {
    setSelectedRole(role);
    setStep("form");
    setError(null);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (!selectedRole) {
      toast.error("Please select a role");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("http://localhost:8000/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email.trim(),
          password: formData.password,
          firstName: formData.firstName.trim() || undefined,
          lastName: formData.lastName.trim() || undefined,
          role: selectedRole,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "Sign up failed");
      }

      // ── Success handling ────────────────────────────────────────────────
      if (data.status === "success_pending_verification") {
        toast.success("Account created!", {
          description:
            "Please check your email and click the verification link before signing in.",
          duration: 9000,
          action: {
            label: "Go to sign in",
            onClick: () => router.push("/sign-in?verify=pending"),
          },
        });
      } else {
        toast.success("Account created successfully!", {
          description: "You can now sign in.",
          duration: 5000,
        });
        router.push("/sign-in");
      }
    } catch (err: any) {
      const message = err.message || "Something went wrong. Please try again.";

      toast.error("Sign up failed", {
        description:
          message.includes("already in use") || message.includes("409")
            ? "This email is already registered."
            : message,
        duration: 6000,
      });

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (step === "form") {
      setStep("role");
      setError(null);
    } else {
      router.back();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4 py-12">
      <div className="w-full max-w-md">
        {/* Back button */}
        <button
          onClick={handleBack}
          className="mb-8 inline-flex items-center text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
        >
          <ChevronLeftIcon className="w-5 h-5 mr-1.5" />
          Back
        </button>

        <AnimatePresence mode="wait">
          {step === "role" ? (
            <motion.div
              key="role-selection"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.35 }}
              className="text-center"
            >
              <h1 className="text-3xl sm:text-4xl font-bold mb-5 text-gray-900 dark:text-white">
                Who are you?
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mb-10 text-lg">
                Choose your role to continue
              </p>

              <div className="grid gap-6 sm:grid-cols-2">
                <button
                  onClick={() => handleRoleSelect("student")}
                  className="group relative p-8 border rounded-2xl bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-emerald-500 hover:shadow-xl transition-all duration-300"
                >
                  <div className="text-6xl mb-6">🎓</div>
                  <h2 className="text-2xl font-bold mb-3 group-hover:text-emerald-600 transition-colors">
                    Student
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400 text-sm">
                    Learn from courses and track your progress
                  </p>
                </button>

                <button
                  onClick={() => handleRoleSelect("teacher")}
                  className="group relative p-8 border rounded-2xl bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-blue-500 hover:shadow-xl transition-all duration-300"
                >
                  <div className="text-6xl mb-6">👨‍🏫</div>
                  <h2 className="text-2xl font-bold mb-3 group-hover:text-blue-600 transition-colors">
                    Teacher
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400 text-sm">
                    Create courses and manage students
                  </p>
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="signup-form"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.35 }}
            >
              <h1 className="text-3xl font-bold text-center mb-2 text-gray-900 dark:text-white">
                Create your account
              </h1>
              <p className="text-center text-gray-600 dark:text-gray-400 mb-8">
                Signing up as <strong className="capitalize">{selectedRole}</strong>
              </p>

              {error && (
                <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-xl text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    Email address
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                    autoComplete="email"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                    placeholder="you@example.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                    placeholder="At least 8 characters"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      First name
                    </label>
                    <input
                      type="text"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleInputChange}
                      autoComplete="given-name"
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      Last name
                    </label>
                    <input
                      type="text"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleInputChange}
                      autoComplete="family-name"
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full py-3.5 px-6 rounded-xl font-medium text-white transition-all duration-200 flex items-center justify-center gap-2
                    ${selectedRole === "teacher" 
                      ? "bg-blue-600 hover:bg-blue-700" 
                      : "bg-emerald-600 hover:bg-emerald-700"}
                    disabled:opacity-60 disabled:cursor-not-allowed shadow-sm hover:shadow-md`}
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                      </svg>
                      Creating...
                    </>
                  ) : (
                    "Create account"
                  )}
                </button>
              </form>

              <p className="mt-8 text-center text-sm text-gray-600 dark:text-gray-400">
                Already have an account?{" "}
                <a
                  href="/sign-in"
                  className="text-emerald-600 dark:text-emerald-500 hover:underline font-medium"
                >
                  Sign in
                </a>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}