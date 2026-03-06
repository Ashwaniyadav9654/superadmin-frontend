"use client";

import { SignIn } from "@clerk/nextjs";
import { motion } from "framer-motion";

export default function SignInPage() {
  return (
    <div className="relative w-full min-h-screen flex items-center justify-center bg-transparent m-0 p-0">
      {/* Animated blobs - keep them but constrain if needed */}
      <div className="absolute inset-0 opacity-30 pointer-events-none">
        <div className="absolute top-0 -left-4 w-96 h-96 bg-emerald-500 rounded-full mix-blend-multiply filter blur-3xl animate-blob"></div>
        <div className="absolute top-0 -right-4 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000"></div>
      </div>

      {/* Grain overlay */}
      <div className="absolute inset-0 opacity-[0.015] pointer-events-none bg-[url('data:image/svg+xml;base64,...')] m-0 p-0" />

      {/* Content – no extra padding here */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full max-w-md px-4 sm:px-6 lg:px-8" // ← only horizontal padding, adjust as needed
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
        >
          <SignIn
            appearance={{
              elements: {
                rootBox: "w-full mx-auto",
                card: "bg-transparent shadow-none border-0 m-0 p-0",
                headerTitle: "text-white",
                headerSubtitle: "text-slate-400",
                socialButtonsBlockButton:
                  "bg-slate-700/50 border-slate-600 hover:bg-slate-700 text-white",
                formButtonPrimary: "bg-emerald-500 hover:bg-emerald-600 text-white",
                footerActionLink: "text-emerald-400 hover:text-emerald-300",
                formFieldInput: "bg-slate-700/50 border-slate-600 text-white",
                formFieldLabel: "text-slate-300",
                identityPreviewText: "text-slate-300",
                identityPreviewEditButton: "text-emerald-400 hover:text-emerald-300",
                otpCodeFieldInput: "bg-slate-700/50 border-slate-600 text-white",
              },
            }}
            routing="path"
            path="/sign-in"
            // signUpUrl="/sign-up"
            afterSignInUrl="/dashboard"
          />
        </motion.div>
      </motion.div>

      <style jsx global>{`
        @keyframes blob {
          0% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
          100% {
            transform: translate(0px, 0px) scale(1);
          }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </div>
  );
}