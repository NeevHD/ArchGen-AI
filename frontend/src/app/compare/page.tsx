'use client';

import { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRightLeft, AlertTriangle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import axios from 'axios';
import { useAuth } from 'react-oidc-context';
import { useRouter } from 'next/navigation';

interface Architecture {
  id: string;
  name: string;
  scores?: { overall?: number };
  total_monthly_cost?: number;
}

interface ComparisonResult {
  error?: boolean;
  message?: string;
  differences?: string[];
  trade_offs?: string;
  recommended_option?: string;
  cost_difference?: number;
}

export default function ComparePage() {
  const auth = useAuth();
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [loadingArchitectures, setLoadingArchitectures] = useState(true);
  const [architectures, setArchitectures] = useState<Architecture[]>([]);
  const [archA, setArchA] = useState('');
  const [archB, setArchB] = useState('');
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!auth.isLoading && !auth.isAuthenticated) {
      router.replace('/login');
    }
  }, [auth.isLoading, auth.isAuthenticated, router]);

  useEffect(() => {
    if (auth.isLoading) return;

    if (!auth.isAuthenticated || !auth.user?.access_token) {
      setLoadingArchitectures(false);
      return;
    }

    let cancelled = false;

    async function loadArchitectures() {
      try {
        const response = await axios.get('/api/architectures', {
          headers: {
            Authorization: `Bearer ${auth.user!.access_token}`,
          },
        });

        if (!cancelled) {
          const items = (response.data.architectures || []).map(
            (item: Architecture & { architectureId?: string }) => ({
              ...item,
              id: item.id || item.architectureId || '',
            })
          );

          setArchitectures(items);
        }
      } catch (err) {
        console.error('Failed to load architectures:', err);
        if (!cancelled) {
          setError('Could not load your saved architectures. Please try again.');
        }
      } finally {
        if (!cancelled) {
          setLoadingArchitectures(false);
        }
      }
    }

    setLoadingArchitectures(true);
    loadArchitectures();

    return () => {
      cancelled = true;
    };
  }, [auth.isLoading, auth.isAuthenticated, auth.user?.access_token]);

  async function handleCompare() {
    if (!archA || !archB || archA === archB) {
      setError('Please select two different architectures to compare.');
      return;
    }

    if (!auth.user?.access_token) {
      setError('Please log in again before comparing architectures.');
      return;
    }

    setError('');
    setResult(null);
    setLoading(true);

    try {
      const response = await axios.post(
        '/api/architectures/compare',
        { archA, archB },
        {
          headers: {
            Authorization: `Bearer ${auth.user.access_token}`,
          },
        }
      );

      setResult(response.data);
    } catch (err) {
      console.error('Comparison failed:', err);

      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.detail ||
          err.response?.data?.message ||
          'Comparison failed. Please try again.'
        );
      } else {
        setError('Comparison failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  const selectedA = architectures.find((item) => item.id === archA);
  const selectedB = architectures.find((item) => item.id === archB);

  if (auth.isLoading) {
    return <div className="p-8 text-center text-slate-300">Checking authentication...</div>;
  }

  if (!auth.isAuthenticated) {
    return <div className="p-8 text-center text-slate-300">Redirecting to login...</div>;
  }

  return (
    <div className="p-8 max-w-6xl mx-auto text-slate-200">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/" className="text-slate-400 hover:text-white">
          <ArrowLeft />
        </Link>
        <h1 className="text-3xl font-bold">Compare Architectures</h1>
      </div>

      {error && (
        <div className="bg-red-900/20 border-l-4 border-red-500 text-red-300 p-4 mb-8 flex items-center gap-3">
          <AlertTriangle size={20} />
          <p>{error}</p>
        </div>
      )}

      {loadingArchitectures ? (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="animate-spin text-purple-400" size={32} />
          <span className="ml-3 text-slate-400">Loading your architectures...</span>
        </div>
      ) : (
        <>
          {architectures.length === 0 && !error && (
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 mb-8 text-center">
              <p className="text-slate-300 mb-4">
                You need saved architectures before you can compare them.
              </p>
              <Link
                href="/generator"
                className="inline-block bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-semibold"
              >
                Create an Architecture
              </Link>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            {[
              { label: 'Architecture A', value: archA, setValue: setArchA, selected: selectedA },
              { label: 'Architecture B', value: archB, setValue: setArchB, selected: selectedB },
            ].map((item) => (
              <div key={item.label} className="bg-slate-900 border border-slate-700 rounded-xl p-6">
                <h2 className="text-xl font-bold mb-4">{item.label}</h2>
                <select
                  className="w-full p-2 mb-4 bg-slate-800 border border-slate-700 rounded text-slate-200"
                  value={item.value}
                  onChange={(event) => {
                    item.setValue(event.target.value);
                    setResult(null);
                    setError('');
                  }}
                >
                  <option value="">Select {item.label}...</option>
                  {architectures.map((architecture) => (
                    <option key={architecture.id} value={architecture.id}>
                      {architecture.name}
                    </option>
                  ))}
                </select>

                {item.selected && (
                  <div className="space-y-3">
                    <div className="flex justify-between border-b border-slate-800 pb-2">
                      <span className="text-slate-400">Cost</span>
                      <span className="font-bold text-green-400">
                        ${Number(item.selected.total_monthly_cost || 0).toFixed(2)}/mo
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-800 pb-2">
                      <span className="text-slate-400">Overall Score</span>
                      <span className="font-bold">
                        {item.selected.scores?.overall || 0}/100
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-center mb-8">
            <button
              onClick={handleCompare}
              disabled={loading || !archA || !archB || archA === archB}
              className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 px-8 py-3 rounded-lg font-bold flex items-center shadow-lg transition-all"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 animate-spin" />
                  Analyzing Differences...
                </>
              ) : (
                <>
                  <ArrowRightLeft className="mr-2" />
                  Run AI Comparison
                </>
              )}
            </button>
          </div>
        </>
      )}

      {result && (
        <div className="bg-slate-800 border border-purple-500/50 rounded-xl p-6">
          <h3 className="text-xl font-bold text-purple-300 mb-4">
            Comparison Results
          </h3>

          {result.error ? (
            <p className="text-red-400">
              {result.message || 'The comparison could not be completed.'}
            </p>
          ) : (
            <>
              <div className="mb-6">
                <h4 className="text-sm font-bold text-slate-400 mb-2">
                  Key Differences
                </h4>
                <ul className="list-disc pl-4 text-sm text-slate-300 space-y-1">
                  {(result.differences || []).map((difference, index) => (
                    <li key={index}>{difference}</li>
                  ))}
                </ul>
              </div>

              <div className="mb-6">
                <h4 className="text-sm font-bold text-slate-400 mb-2">Trade-offs</h4>
                <p className="text-sm text-slate-300">
                  {result.trade_offs || 'No trade-off details were returned.'}
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-700 text-center">
                <p className="text-sm text-slate-400 mb-2">AI Recommendation</p>
                <p className="text-lg font-bold text-slate-200">
                  {result.recommended_option || 'No recommendation was returned.'}
                </p>
                {typeof result.cost_difference === 'number' && (
                  <p className="text-xs text-slate-500 mt-2">
                    Cost difference: ${Math.abs(result.cost_difference).toFixed(2)}/mo
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}