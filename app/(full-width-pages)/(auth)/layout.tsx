// AuthLayout.tsx
import GridShape from "@/components/common/GridShape";
import ThemeTogglerTwo from "@/components/common/ThemeTogglerTwo";
import { ThemeProvider } from "@/context/ThemeContext";
import Image from "next/image";
import Link from "next/link";
import React from "react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    
        <ThemeProvider>
          <div className="relative w-full min-h-screen flex flex-col lg:flex-row m-0 p-0">
            {/* Left: Auth form – full bleed, centered content */}
            <div className="w-full lg:w-1/2 flex items-center justify-center m-0 p-0">
              {children}
            </div>

            {/* Right: Branding + GridShape – make sure it's visible */}
            <div className="hidden lg:block lg:w-1/2 relative bg-brand-950 dark:bg-gray-900/50 m-0 p-0 overflow-hidden">
              {/* GridShape – position it to cover the full area */}
              <div className="absolute inset-0 z-0 pointer-events-none">
                <GridShape />
              </div>

              {/* Content on top */}
              <div className="relative z-10 flex items-center justify-center h-full w-full">
                <div className="flex flex-col items-center justify-center max-w-sm px-6 text-center">
                  <div className="flex items-center mb-6">
                    <Link href="/" className="block">
                      <Image
                        width={60}
                        height={48}
                        src="./images/logo/svg-logo.svg"
                        alt="Logo"
                      />
                    </Link>
                    <h1 className="text-white text-4xl ml-4">AlignAi</h1>
                  </div>

                  <p className="text-2xl text-gray-100 mb-3">
                    The AI assistant built for teachers
                  </p>
                  <p className="text-gray-300 dark:text-white/60">
                    Manage lectures, attendance, tests, assignments, grades, and student communication all from one intelligent platform.
                  </p>
                </div>
              </div>
            </div>

            {/* Theme togglee */}
            <div className="fixed bottom-6 right-6 z-50 hidden sm:block">
              <ThemeTogglerTwo />
            </div>
          </div>
        </ThemeProvider>
     
  );
}