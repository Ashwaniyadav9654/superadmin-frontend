import { type Metadata } from 'next'
import { UserRoleProvider } from "@/context/UserRoleContext";
import { SidebarProvider } from '@/context/SidebarContext';
import { ThemeProvider } from '@/context/ThemeContext';
import {
  ClerkProvider,
} from '@clerk/nextjs'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { Toaster } from 'react-hot-toast';
import { DepartmentProvider } from '@/context/DepartmentContext';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})


export const metadata: Metadata = {
  title: 'AlignAi ',
  description: 'AlignAi Dashboard built with Next.js and Tailwind CSS',
  icons: {
    icon: "/favicon.ico",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {


  return (
    
    
    <ThemeProvider>
      <ClerkProvider>
        <UserRoleProvider>
      <SidebarProvider>
        <DepartmentProvider>
        <header>
          <link rel="icon" href="/favicon.ico" />
        </header>
        <html lang="en">
        <body className={`${geistSans.variable} ${geistMono.variable} dark:bg-gray-900 bg-white antialiased`}>        
          {children}
          {/* Enhanced Toaster with custom styling and maximum z-index */}
      <Toaster 
        position="top-right"
        gutter={8}
        containerClassName=""
        containerStyle={{
          zIndex: 999999,
        }}
        toastOptions={{ 
          // Default options
          duration: 3000, 
          style: {
            background: '#363636',
            color: '#fff',
            fontSize: '14px',
            fontWeight: '500',
            borderRadius: '8px',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
            maxWidth: '350px',
            zIndex: 999999,
          },
          // Different styles for different toast types
          success: {
            duration: 4000,
            iconTheme: {
              primary: '#10b981',
              secondary: '#fff',
            },
          },
          error: {
            duration: 5000,
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
          loading: {
            iconTheme: {
              primary: '#3b82f6',
              secondary: '#fff',
            },
          },
        }}
      />
        </body>
        </html>
      </DepartmentProvider>
      </SidebarProvider>
      </UserRoleProvider>
      </ClerkProvider>
      </ThemeProvider>
    
    
  )
}