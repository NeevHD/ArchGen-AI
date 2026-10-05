"use client";

import React, { useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, Zap, CheckCircle } from 'lucide-react';
import { useAuth } from 'react-oidc-context';
import { useRouter } from 'next/navigation';

export default function ArchitecturesPage() {
  const auth = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!auth.isLoading && !auth.isAuthenticated) {
      router.push('/login');
    }
  }, [auth.isLoading, auth.isAuthenticated, router]);

  const isCloud = process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID;

  if (auth.isLoading || !auth.isAuthenticated) {
    return (
      <div className="p-8 max-w-7xl mx-auto text-slate-200 flex items-center justify-center min-h-[50vh]">
        <div className="text-xl font-semibold animate-pulse text-blue-500">Checking authentication...</div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto text-slate-200">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/" className="text-slate-400 hover:text-white"><ArrowLeft /></Link>
        <h1 className="text-3xl font-bold">My Architectures</h1>
      </div>
      
      {!isCloud && (
        <div className="bg-yellow-900/20 border-l-4 border-yellow-500 text-yellow-300 p-4 mb-6">
          <p className="font-bold">Local Demo Mode</p>
          <p className="text-sm">Cloud persistence is not configured. Displaying local demo data only. Connect DynamoDB to persist real architectures.</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Dummy Card 1 */}
        <div className="bg-slate-900 border border-slate-700 rounded-xl p-5 hover:border-blue-500 transition-colors cursor-pointer">
           <div className="flex justify-between items-start mb-3">
             <h3 className="font-bold text-lg">E-Commerce Backend</h3>
             <span className="bg-slate-800 text-xs px-2 py-1 rounded text-slate-300 border border-slate-700">v2</span>
           </div>
           <p className="text-xs text-slate-400 mb-4 line-clamp-2">A scalable microservices backend utilizing API Gateway, Lambda, and DynamoDB for processing high volume orders.</p>
           <div className="flex items-center gap-4 text-xs font-semibold">
             <span className="text-green-400 flex items-center gap-1"><Zap size={14}/> 92/100</span>
             <span className="text-slate-300">$45.00/mo</span>
           </div>
           <div className="mt-4 pt-4 border-t border-slate-800 text-xs text-slate-500 flex justify-between">
             <span className="flex items-center gap-1"><Clock size={12}/> 2 days ago</span>
             <Link href="/generator" className="text-blue-400 hover:underline">Open in Canvas</Link>
           </div>
        </div>

        {/* Dummy Card 2 */}
        <div className="bg-slate-900 border border-slate-700 rounded-xl p-5 hover:border-blue-500 transition-colors cursor-pointer">
           <div className="flex justify-between items-start mb-3">
             <h3 className="font-bold text-lg">Analytics Pipeline</h3>
             <span className="bg-slate-800 text-xs px-2 py-1 rounded text-slate-300 border border-slate-700">v1</span>
           </div>
           <p className="text-xs text-slate-400 mb-4 line-clamp-2">Real-time event streaming pipeline using Kinesis, Firehose, and S3 for long term durable storage.</p>
           <div className="flex items-center gap-4 text-xs font-semibold">
             <span className="text-green-400 flex items-center gap-1"><Zap size={14}/> 88/100</span>
             <span className="text-slate-300">$120.50/mo</span>
           </div>
           <div className="mt-4 pt-4 border-t border-slate-800 text-xs text-slate-500 flex justify-between">
             <span className="flex items-center gap-1"><Clock size={12}/> 5 days ago</span>
             <Link href="/generator" className="text-blue-400 hover:underline">Open in Canvas</Link>
           </div>
        </div>
      </div>
    </div>
  );
}
