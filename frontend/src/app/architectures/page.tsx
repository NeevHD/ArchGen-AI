"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, Zap, Loader2 } from 'lucide-react';
import { useAuth } from 'react-oidc-context';
import { useRouter } from 'next/navigation';
import axios from 'axios';

interface SavedArchitecture {
  id?: string;
  architectureId?: string;
  name: string;
  prompt: string;
  createdAt: string;
  currentVersion: number;
  scores: any;
  total_monthly_cost: number;
}

export default function ArchitecturesPage() {
  const auth = useAuth();
  const router = useRouter();

  const [architectures, setArchitectures] = useState<SavedArchitecture[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!auth.isLoading && !auth.isAuthenticated) {
      router.replace('/login');
    }
  }, [auth.isLoading, auth.isAuthenticated, router]);

  useEffect(() => {
    if (auth.isLoading) return;

    if (!auth.isAuthenticated || !auth.user?.access_token) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchArchitectures = async () => {
      setLoading(true);
      setError('');

      try {
        const res = await axios.get('/api/architectures', {
          headers: {
            Authorization: `Bearer ${auth.user!.access_token}`,
          },
        });

        if (!cancelled) {
          setArchitectures(res.data.architectures || []);
        }
      } catch (err: any) {
        if (!cancelled) {
          console.error('Failed to load architectures:', err);
          setError(
            err.response?.data?.detail ||
            'Failed to load architectures. Please try again.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchArchitectures();

    return () => {
      cancelled = true;
    };
  }, [auth.isLoading, auth.isAuthenticated, auth.user?.access_token]);

  if (auth.isLoading || (!auth.isAuthenticated && loading)) {
    return (
      <div className="p-8 max-w-7xl mx-auto text-slate-200 flex items-center justify-center min-h-[50vh]">
        <div className="text-xl font-semibold animate-pulse text-blue-500">
          Checking authentication...
        </div>
      </div>
    );
  }

  if (!auth.isAuthenticated) {
    return (
      <div className="p-8 max-w-7xl mx-auto text-slate-200 flex items-center justify-center min-h-[50vh]">
        <div className="text-slate-400">Redirecting to login...</div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto text-slate-200">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/" className="text-slate-400 hover:text-white">
          <ArrowLeft />
        </Link>
        <h1 className="text-3xl font-bold">My Architectures</h1>
      </div>

      {error && (
        <div className="bg-red-900/20 border-l-4 border-red-500 text-red-300 p-4 mb-6">
          <p className="font-bold">Error</p>
          <p className="text-sm">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center items-center h-48">
          <Loader2 className="animate-spin text-blue-500" size={32} />
        </div>
      ) : architectures.length === 0 && !error ? (
        <div className="text-center p-12 bg-slate-900 rounded-xl border border-slate-800">
          <p className="text-slate-400 mb-4">
            You haven&apos;t saved any architectures yet.
          </p>
          <Link
            href="/generator"
            className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-semibold transition"
          >
            Create One Now
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {architectures.map((arch) => {
            const architectureId = arch.architectureId || arch.id;

            return (
              <div
                key={architectureId}
                className="bg-slate-900 border border-slate-700 rounded-xl p-5 hover:border-blue-500 transition-colors cursor-pointer group"
              >
                <div className="flex justify-between items-start mb-3">
                  <h3
                    className="font-bold text-lg truncate pr-2"
                    title={arch.name}
                  >
                    {arch.name}
                  </h3>
                  <span className="bg-slate-800 text-xs px-2 py-1 rounded text-slate-300 border border-slate-700 whitespace-nowrap">
                    v{arch.currentVersion}
                  </span>
                </div>

                <p
                  className="text-xs text-slate-400 mb-4 line-clamp-2"
                  title={arch.prompt}
                >
                  {arch.prompt}
                </p>

                <div className="flex items-center gap-4 text-xs font-semibold">
                  <span className="text-green-400 flex items-center gap-1">
                    <Zap size={14} />
                    {arch.scores?.overall || 0}/100
                  </span>
                  <span className="text-slate-300">
                    ${Number(arch.total_monthly_cost || 0).toFixed(2)}/mo
                  </span>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-800 text-xs text-slate-500 flex justify-between items-center">
                  <span className="flex items-center gap-1">
                    <Clock size={12} />
                    {arch.createdAt
                      ? new Date(arch.createdAt).toLocaleDateString()
                      : 'Date unavailable'}
                  </span>

                  {architectureId ? (
                    <Link
                      href={`/generator?id=${encodeURIComponent(architectureId)}`}
                      className="text-blue-400 hover:underline flex items-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      Open in Canvas
                    </Link>
                  ) : (
                    <span className="text-slate-600">ID unavailable</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}