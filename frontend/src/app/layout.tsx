import type { Metadata } from 'next';
import './globals.css';
import Link from 'next/link';
import { Cloud, Zap, LayoutTemplate } from 'lucide-react';
import AuthProvider from '@/components/AuthProvider';
import Navigation from '@/components/Navigation';

export const metadata: Metadata = {
  title: 'AWS ArchGen AI',
  description: 'AI-Powered AWS Architecture Generator',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-slate-950 text-slate-100 flex flex-col h-screen overflow-hidden selection:bg-blue-500/30">
        <AuthProvider>
          <header className="h-16 border-b border-slate-800 flex items-center justify-between px-6 shrink-0 bg-slate-900/80 backdrop-blur-md shadow-sm z-50 transition-all duration-300">
             <Link href="/" className="flex items-center gap-2 font-bold text-xl text-blue-500 hover:text-blue-400 transition-colors">
               <Cloud className="animate-pulse-slow" /> ArchGen AI
             </Link>
             <Navigation />
          </header>
          <div className="flex-1 overflow-auto bg-slate-950 flex flex-col relative">
             {children}
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
