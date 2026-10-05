'use client';

import React, { useState } from 'react';
import { ArrowLeft, ArrowRightLeft, Shield, Zap, RefreshCw, DollarSign, Activity } from 'lucide-react';
import Link from 'next/link';
import axios from 'axios';

export default function ComparePage() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleCompare = async () => {
    setLoading(true);
    try {
      const res = await axios.post('http://localhost:8000/api/architectures/compare', {
        archA: "mock-id-1",
        archB: "mock-id-2"
      });
      // In local demo mode, the backend returns a mock comparison
      setResult(res.data);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  return (
    <div className="p-8 max-w-6xl mx-auto text-slate-200">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/" className="text-slate-400 hover:text-white"><ArrowLeft /></Link>
        <h1 className="text-3xl font-bold">Compare Architectures</h1>
      </div>

      <div className="bg-blue-900/20 border-l-4 border-blue-500 text-blue-300 p-4 mb-8">
        <p className="font-bold">Local Demo Mode</p>
        <p className="text-sm">Since Cloud Persistence is not configured, this page demonstrates the comparison UI using generated test data.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
        {/* Arch A */}
        <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
          <h2 className="text-xl font-bold mb-4">Architecture A (Serverless)</h2>
          <div className="space-y-3">
             <div className="flex justify-between border-b border-slate-800 pb-2">
               <span className="text-slate-400">Services</span>
               <span className="font-bold">Lambda, API Gateway, DynamoDB</span>
             </div>
             <div className="flex justify-between border-b border-slate-800 pb-2">
               <span className="text-slate-400">Cost</span>
               <span className="font-bold text-green-400">$45.00/mo</span>
             </div>
             <div className="flex justify-between border-b border-slate-800 pb-2">
               <span className="text-slate-400">Overall Score</span>
               <span className="font-bold">92/100</span>
             </div>
          </div>
        </div>

        {/* Arch B */}
        <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
          <h2 className="text-xl font-bold mb-4">Architecture B (Containers)</h2>
          <div className="space-y-3">
             <div className="flex justify-between border-b border-slate-800 pb-2">
               <span className="text-slate-400">Services</span>
               <span className="font-bold">ECS Fargate, ALB, RDS PostgreSQL</span>
             </div>
             <div className="flex justify-between border-b border-slate-800 pb-2">
               <span className="text-slate-400">Cost</span>
               <span className="font-bold text-red-400">$185.00/mo</span>
             </div>
             <div className="flex justify-between border-b border-slate-800 pb-2">
               <span className="text-slate-400">Overall Score</span>
               <span className="font-bold">88/100</span>
             </div>
          </div>
        </div>
      </div>

      <div className="flex justify-center mb-8">
        <button 
          onClick={handleCompare}
          disabled={loading}
          className="bg-purple-600 hover:bg-purple-500 px-8 py-3 rounded-lg font-bold flex items-center shadow-lg"
        >
          {loading ? 'Analyzing Differences...' : <><ArrowRightLeft className="mr-2" /> Run AI Comparison</>}
        </button>
      </div>

      {result && (
        <div className="bg-slate-800 border border-purple-500/50 rounded-xl p-6 animate-in fade-in slide-in-from-bottom-4">
           <h3 className="text-xl font-bold text-purple-300 mb-4">Comparison Results</h3>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
             <div>
                <h4 className="text-sm font-bold text-slate-400 mb-2">Advantages of A</h4>
                <ul className="list-disc pl-4 text-sm text-green-300 space-y-1">
                  <li>Significantly cheaper for variable workloads</li>
                  <li>No infrastructure management (fully serverless)</li>
                  <li>Instant scaling from zero</li>
                </ul>
             </div>
             <div>
                <h4 className="text-sm font-bold text-slate-400 mb-2">Advantages of B</h4>
                <ul className="list-disc pl-4 text-sm text-green-300 space-y-1">
                  <li>Predictable performance under sustained heavy load</li>
                  <li>Relational database provides complex querying</li>
                  <li>Easier to lift-and-shift legacy apps</li>
                </ul>
             </div>
           </div>
           
           <div className="mt-8 pt-6 border-t border-slate-700 text-center">
             <p className="text-sm text-slate-400 mb-2">AI Recommendation</p>
             <p className="text-lg font-bold text-slate-200">
               {result.recommended_option === 'Option 1' ? 'Go with Architecture A (Serverless) unless you require complex relational JOIN queries.' : 'Go with Architecture B.'}
             </p>
           </div>
        </div>
      )}
    </div>
  );
}
