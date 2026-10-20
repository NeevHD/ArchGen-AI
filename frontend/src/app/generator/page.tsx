'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from 'react-oidc-context';
import { ArchitectureCanvas } from '@/components/ArchitectureCanvas';
import {
  ArchitectureSummary,
  AlternativeArchitecture,
  ArchitectureScores,
} from '@/types';
import axios from 'axios';
import {
  Loader2,
  Zap,
  Save,
  FileText,
  AlertTriangle,
  CheckCircle,
  Info,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

type SaveMessage = {
  text: string;
  type: 'info' | 'success' | 'error';
};

function GeneratorInner() {
  const searchParams = useSearchParams();
  const auth = useAuth();

  const requestedId = searchParams.get('id');
  const initialPrompt = searchParams.get('q') || '';

  const [prompt, setPrompt] = useState(initialPrompt);
  const [loading, setLoading] = useState(false);
  const [architecture, setArchitecture] =
    useState<ArchitectureSummary | null>(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<
    'details' | 'analysis' | 'alternatives' | 'workspace'
  >('details');

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<SaveMessage | null>(null);
  const [currentArchId, setCurrentArchId] = useState<string | null>(null);

  const requestStarted = useRef(false);
  const messageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (messageTimer.current) {
        clearTimeout(messageTimer.current);
      }
    };
  }, []);

  function showSaveMessage(message: SaveMessage) {
    setSaveMessage(message);

    if (messageTimer.current) {
      clearTimeout(messageTimer.current);
    }

    messageTimer.current = setTimeout(() => {
      setSaveMessage(null);
    }, 5000);
  }

  async function handleGenerate(queryOverride?: string) {
    const textToRun =
      typeof queryOverride === 'string' ? queryOverride : prompt;

    if (!textToRun.trim()) {
      setError('Please describe the architecture you want to create.');
      return;
    }

    if (auth.isLoading) {
      setError('Please wait while your login session is checked.');
      return;
    }

    if (!auth.isAuthenticated || !auth.user?.access_token) {
      setError('Please sign in before generating an architecture.');
      return;
    }

    setLoading(true);
    setError('');
    setSaveMessage(null);

    try {
      const response = await axios.post<ArchitectureSummary>(
        '/api/generate',
        { prompt: textToRun.trim() },
        {
          headers: {
            Authorization: `Bearer ${auth.user.access_token}`,
          },
        }
      );

      setArchitecture(response.data);
      setPrompt(textToRun);
      setCurrentArchId(null);
      setActiveTab('details');
    } catch (err: unknown) {
      console.error('Architecture generation failed:', err);

      if (axios.isAxiosError(err)) {
        const data = err.response?.data;
        setError(
          data?.message ||
          data?.detail ||
          'Failed to generate architecture. Please try again.'
        );
      } else {
        setError('An unexpected error occurred while generating.');
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (auth.isLoading) return;
    if (!auth.isAuthenticated || !auth.user?.access_token) return;
    if (requestStarted.current) return;

    if (!requestedId && !initialPrompt.trim()) return;

    requestStarted.current = true;

    async function loadRequestedArchitecture() {
      if (requestedId) {
        setLoading(true);
        setError('');

        try {
          const response = await axios.get(
            `/api/architectures/${encodeURIComponent(requestedId)}`,
            {
              headers: {
                Authorization: `Bearer ${auth.user!.access_token}`,
              },
            }
          );

          if (!response.data?.data) {
            throw new Error('The saved architecture data was empty.');
          }

          setArchitecture(response.data.data);
          setPrompt(response.data.prompt || '');
          setCurrentArchId(requestedId);
          setActiveTab('details');
        } catch (err: unknown) {
          console.error('Failed to load saved architecture:', err);

          if (axios.isAxiosError(err)) {
            setError(
              err.response?.data?.detail ||
              'Failed to load this saved architecture.'
            );
          } else {
            setError('Failed to load this saved architecture.');
          }
        } finally {
          setLoading(false);
        }
      } else if (initialPrompt.trim()) {
        setPrompt(initialPrompt);
        await handleGenerate(initialPrompt);
      }
    }

    void loadRequestedArchitecture();
  }, [
    auth.isLoading,
    auth.isAuthenticated,
    auth.user?.access_token,
    requestedId,
    initialPrompt,
  ]);

  function tryAlternative(alt: AlternativeArchitecture) {
    const newPrompt =
      `I want to switch to the alternative: ${alt.title}. ` +
      `It should be ${alt.description}. Original context: ${prompt}`;

    setPrompt(newPrompt);
    void handleGenerate(newPrompt);
  }

  async function handleSave() {
    if (!architecture) {
      showSaveMessage({
        text: 'Generate an architecture before saving.',
        type: 'error',
      });
      return;
    }

    if (!auth.isAuthenticated || !auth.user?.access_token) {
      showSaveMessage({
        text: 'Please sign in before saving an architecture.',
        type: 'error',
      });
      return;
    }

    setSaving(true);
    setSaveMessage(null);

    try {
      const response = await axios.post(
        '/api/architectures',
        {
          architecture_id: currentArchId,
          name: `Architecture ${new Date().toLocaleDateString()}`,
          prompt,
          data: architecture,
        },
        {
          headers: {
            Authorization: `Bearer ${auth.user.access_token}`,
          },
        }
      );

      if (response.data?.status !== 'success') {
        throw new Error('The server did not confirm that the architecture was saved.');
      }

      const savedId = response.data.architecture_id;

      if (savedId) {
        setCurrentArchId(savedId);
      }

      showSaveMessage({
        text: savedId
          ? `Architecture saved successfully. ID: ${savedId} (v${response.data.version ?? 1})`
          : 'Architecture saved successfully.',
        type: 'success',
      });
    } catch (err: unknown) {
      console.error('Failed to save architecture:', err);

      const message = axios.isAxiosError(err)
        ? err.response?.data?.detail ||
        err.response?.data?.message ||
        'Error saving architecture. Please try again.'
        : err instanceof Error
          ? err.message
          : 'Error saving architecture.';

      showSaveMessage({ text: message, type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  async function generateReport() {
    if (!architecture) {
      showSaveMessage({
        text: 'Generate an architecture before exporting a report.',
        type: 'error',
      });
      return;
    }

    const cost = architecture.cost_optimization;
    const scores = architecture.scores;
    const analysis = architecture.analysis;
    const nodes = architecture.nodes || [];

    const reportContent = `
# Architecture Report

## Project: ArchGen AI

### Prompt
${prompt || 'No prompt provided.'}

### Overview
${architecture.overview || 'No overview provided.'}

### Cost Analysis
- Current estimated monthly cost: $${Number(architecture.total_monthly_cost || 0).toFixed(2)}
- Optimized estimated monthly cost: $${Number(cost?.optimized_cost || 0).toFixed(2)}
- Potential monthly savings: $${Number(cost?.potential_savings || 0).toFixed(2)}

### Architecture Scores
- Overall: ${scores?.overall ?? 'N/A'}/100
- Security: ${scores?.security ?? 'N/A'}/100
- Scalability: ${scores?.scalability ?? 'N/A'}/100
- Reliability: ${scores?.reliability ?? 'N/A'}/100
- Performance: ${scores?.performance ?? 'N/A'}/100
- Cost efficiency: ${scores?.cost_efficiency ?? 'N/A'}/100

### Services Used
${nodes.map((node) => `- ${node.label} (${node.type}): ${node.description || 'No description'}\n  Alternatives: ${node.alternatives || 'None specified'}`).join('\n') || 'No services listed.'}

### Analysis
- Validation: ${analysis?.validation || 'Not provided'}
- Security: ${analysis?.security_analysis || 'Not provided'}
- Scalability: ${analysis?.scalability_analysis || 'Not provided'}
- Trade-offs: ${analysis?.trade_offs || 'Not provided'}

### Cost Optimization Recommendations
${(cost?.recommendations || []).map((item) => `- ${item}`).join('\n') || 'No recommendations provided.'}

Generated at: ${new Date().toISOString()}
`.trim();

    const blob = new Blob([reportContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    anchor.href = url;
    anchor.download = 'architecture_report.md';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);

    if (!currentArchId) {
      showSaveMessage({
        text: 'Report downloaded. Save the architecture first if you also want to export it to S3.',
        type: 'info',
      });
      return;
    }

    if (!auth.user?.access_token) {
      showSaveMessage({
        text: 'Report downloaded, but your login session is unavailable for S3 export.',
        type: 'error',
      });
      return;
    }

    showSaveMessage({ text: 'Exporting report to S3...', type: 'info' });

    try {
      await axios.post(
        `/api/architectures/${encodeURIComponent(currentArchId)}/exports`,
        reportContent,
        {
          headers: {
            Authorization: `Bearer ${auth.user.access_token}`,
            'Content-Type': 'text/plain',
          },
        }
      );

      showSaveMessage({
        text: 'Report downloaded and exported to S3 successfully.',
        type: 'success',
      });
    } catch (err: unknown) {
      console.error('S3 export failed:', err);

      const message = axios.isAxiosError(err)
        ? err.response?.data?.detail || 'Report downloaded, but S3 export failed.'
        : 'Report downloaded, but S3 export failed.';

      showSaveMessage({ text: message, type: 'error' });
    }
  }

  if (auth.isLoading) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-950 p-8 text-slate-300">
        <Loader2 className="mr-2 animate-spin" />
        Checking login session...
      </div>
    );
  }

  if (!auth.isAuthenticated) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-950 p-8 text-slate-300">
        Please sign in to use the architecture generator.
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-[70vh] w-full flex-col bg-slate-950 text-slate-200 lg:flex-row">
      <div className="z-20 flex w-full flex-col border-r border-slate-800 bg-slate-900 shadow-xl lg:w-1/3 lg:min-w-[420px] lg:max-w-[550px]">
        <div className="border-b border-slate-800 bg-slate-900/50 p-6">
          <h2 className="mb-2 text-xl font-bold text-white">Workspace</h2>
          <p className="mb-4 text-xs text-slate-400">
            Refine your prompt and generate an architecture.
          </p>

          <textarea
            className="mb-3 h-24 w-full resize-none rounded-xl border border-slate-700 bg-slate-950/50 p-3 text-sm text-slate-100 shadow-inner transition-all placeholder-slate-600 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="E.g., I need a scalable e-commerce backend..."
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
          />

          <button
            onClick={() => void handleGenerate()}
            disabled={loading || !prompt.trim()}
            className="flex w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-blue-900/30 transition-all hover:bg-blue-500 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="mr-2 animate-spin" size={16} />
            ) : (
              <Zap className="mr-2" size={16} />
            )}
            {loading
              ? 'Analyzing & Generating...'
              : architecture
                ? 'Update Architecture'
                : 'Generate Architecture'}
          </button>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mt-3 flex items-start gap-2 rounded-lg border border-red-900/50 bg-red-900/20 p-3 text-sm text-red-400"
              >
                <AlertTriangle className="mt-0.5 shrink-0" size={16} />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex flex-1 flex-col overflow-hidden bg-slate-900">
          {architecture ? (
            <div className="flex flex-1 flex-col overflow-hidden">
              <div className="custom-scrollbar flex shrink-0 overflow-x-auto border-b border-slate-800 bg-slate-900 text-xs">
                {[
                  { id: 'details', label: 'Architecture & Cost' },
                  { id: 'analysis', label: 'Intelligence' },
                  { id: 'alternatives', label: 'Alternatives' },
                  { id: 'workspace', label: 'Actions' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() =>
                      setActiveTab(
                        tab.id as
                        | 'details'
                        | 'analysis'
                        | 'alternatives'
                        | 'workspace'
                      )
                    }
                    className={`min-w-[100px] flex-1 border-b-2 py-3 font-bold transition-colors ${activeTab === tab.id
                        ? 'border-blue-500 text-blue-400'
                        : 'border-transparent text-slate-500 hover:text-slate-300'
                      }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="custom-scrollbar flex-1 overflow-y-auto scroll-smooth p-5">
                <AnimatePresence mode="wait">
                  {activeTab === 'details' && (
                    <motion.div
                      key="details"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      className="space-y-6"
                    >
                      <div>
                        <h3 className="mb-2 text-md font-bold text-slate-100">
                          Overview
                        </h3>
                        <p className="text-sm leading-relaxed text-slate-400">
                          {architecture.overview || 'No overview available.'}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4">
                        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-200">
                          <Zap size={16} className="text-yellow-400" />
                          Cost Optimization
                        </h3>

                        <div className="mb-4 grid grid-cols-2 gap-4">
                          <div className="rounded border border-slate-700 bg-slate-900 p-3">
                            <span className="block text-xs text-slate-500">
                              Current Estimate
                            </span>
                            <span className="text-lg font-bold text-slate-300">
                              ${Number(architecture.total_monthly_cost || 0).toFixed(2)}
                            </span>
                          </div>
                          <div className="rounded border border-green-900/50 bg-slate-900 p-3">
                            <span className="block text-xs text-slate-500">
                              Optimized Estimate
                            </span>
                            <span className="text-lg font-bold text-green-400">
                              ${Number(architecture.cost_optimization?.optimized_cost || 0).toFixed(2)}
                            </span>
                          </div>
                        </div>

                        <div className="mb-2 text-xs font-bold text-green-400">
                          Potential savings: $
                          {Number(architecture.cost_optimization?.potential_savings || 0).toFixed(2)}/mo
                        </div>

                        <ul className="list-disc space-y-1 pl-4 text-xs text-slate-400">
                          {(architecture.cost_optimization?.recommendations || []).map(
                            (recommendation, index) => (
                              <li key={index}>{recommendation}</li>
                            )
                          )}
                        </ul>
                      </div>

                      <div>
                        <h3 className="mb-4 text-md font-bold text-slate-100">
                          Why These Services?
                        </h3>
                        <div className="space-y-4">
                          {(architecture.nodes || []).map((node, index) => (
                            <motion.div
                              key={node.id}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.05 }}
                              className="rounded-xl border border-slate-700 bg-slate-800 p-4 shadow-sm"
                            >
                              <div className="mb-2 flex items-start justify-between gap-2">
                                <h4 className="flex items-center gap-2 text-sm font-bold text-slate-200">
                                  <CheckCircle size={14} className="text-blue-400" />
                                  {node.label}
                                </h4>
                                <span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-xs font-semibold text-slate-400">
                                  {node.type}
                                </span>
                              </div>

                              <div className="mt-3 space-y-2">
                                <div>
                                  <span className="block text-xs font-bold text-slate-300">
                                    Why
                                  </span>
                                  <p className="text-xs text-slate-400">
                                    {node.description}
                                  </p>
                                </div>

                                {node.alternatives && (
                                  <div className="rounded bg-slate-900/50 p-2">
                                    <span className="block text-xs font-bold text-slate-300">
                                      Alternatives & Trade-offs
                                    </span>
                                    <p className="text-xs text-slate-400">
                                      {node.alternatives}
                                    </p>
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'analysis' && (
                    <motion.div
                      key="analysis"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="space-y-6"
                    >
                      <div className="rounded-xl border border-slate-700 bg-slate-800/80 p-6 text-center">
                        <h3 className="mb-2 text-sm font-bold uppercase tracking-widest text-slate-400">
                          Overall Score
                        </h3>
                        <div className="text-5xl font-black text-green-400">
                          {architecture.scores?.overall ?? 0}
                          <span className="text-2xl text-slate-600"> / 100</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {[
                          'Security',
                          'Scalability',
                          'Reliability',
                          'Performance',
                          'Cost Efficiency',
                        ].map((metric) => {
                          const key = metric
                            .toLowerCase()
                            .replace(' ', '_') as keyof ArchitectureScores;
                          const scores = architecture.scores as
                            | unknown as Record<string, number>
                            | undefined;
                          const score = scores?.[key] ?? 0;

                          return (
                            <div
                              key={metric}
                              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900 p-3"
                            >
                              <span className="text-xs font-medium text-slate-300">
                                {metric}
                              </span>
                              <span
                                className={`text-sm font-bold ${score >= 90
                                    ? 'text-green-400'
                                    : score >= 75
                                      ? 'text-yellow-400'
                                      : 'text-red-400'
                                  }`}
                              >
                                {score}/100
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-6 space-y-4">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-200">
                          <AlertTriangle size={16} className="text-yellow-500" />
                          Architecture Audit
                        </h3>

                        <p className="text-xs italic text-slate-400">
                          {architecture.analysis?.validation || 'No validation details provided.'}
                        </p>

                        {!!architecture.analysis?.issues?.length && (
                          <div className="rounded-lg border border-red-900/30 bg-red-900/10 p-3">
                            <h4 className="mb-2 text-xs font-bold text-red-400">
                              Potential Issues
                            </h4>
                            <ul className="list-disc space-y-2 pl-4 text-xs text-slate-300">
                              {architecture.analysis.issues.map((issue, index) => (
                                <li key={index}>{issue}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="rounded-lg border border-slate-700 bg-slate-800 p-3">
                          <h4 className="mb-1 text-xs font-bold text-slate-300">
                            Trade-offs
                          </h4>
                          <p className="text-xs text-slate-400">
                            {architecture.analysis?.trade_offs || 'No trade-off details provided.'}
                          </p>
                        </div>

                        <div className="rounded-lg border border-slate-700 bg-slate-800 p-3">
                          <h4 className="mb-1 text-xs font-bold text-slate-300">
                            Security Analysis
                          </h4>
                          <p className="text-xs text-slate-400">
                            {architecture.analysis?.security_analysis || 'No security analysis provided.'}
                          </p>
                        </div>

                        <div className="rounded-lg border border-slate-700 bg-slate-800 p-3">
                          <h4 className="mb-1 text-xs font-bold text-slate-300">
                            Scalability Analysis
                          </h4>
                          <p className="text-xs text-slate-400">
                            {architecture.analysis?.scalability_analysis || 'No scalability analysis provided.'}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'alternatives' && (
                    <motion.div
                      key="alternatives"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="space-y-4"
                    >
                      <p className="mb-4 text-sm text-slate-400">
                        Consider these alternative architectures:
                      </p>

                      {!architecture.alternatives?.length ? (
                        <p className="text-sm italic text-slate-500">
                          No alternatives were generated.
                        </p>
                      ) : (
                        architecture.alternatives.map((alt, index) => (
                          <motion.div
                            key={`${alt.title}-${index}`}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="rounded-xl border border-purple-900/50 bg-slate-800/80 p-5 transition-all hover:border-purple-500/50"
                          >
                            <div className="mb-3 flex items-start justify-between gap-3">
                              <h4 className="text-sm font-bold text-purple-300">
                                {alt.title}
                              </h4>
                              <span className="whitespace-nowrap rounded border border-purple-800/50 bg-purple-900/30 px-2 py-1 text-xs font-bold text-purple-300">
                                ${Number(alt.estimated_monthly_cost || 0).toFixed(2)}/mo
                              </span>
                            </div>

                            <p className="mb-4 text-xs text-slate-300">
                              {alt.description}
                            </p>

                            <div className="mb-4 rounded bg-slate-900 p-3 text-xs text-slate-400">
                              <strong className="text-slate-200">
                                Why use this?
                              </strong>{' '}
                              {alt.key_differences}
                            </div>

                            <button
                              onClick={() => tryAlternative(alt)}
                              disabled={loading}
                              className="w-full rounded bg-purple-600/20 py-2 text-sm text-purple-300 hover:bg-purple-600/40 disabled:opacity-50"
                            >
                              Generate this alternative
                            </button>
                          </motion.div>
                        ))
                      )}
                    </motion.div>
                  )}

                  {activeTab === 'workspace' && (
                    <motion.div
                      key="workspace"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="space-y-4"
                    >
                      {saveMessage && (
                        <div
                          className={`rounded border p-3 text-xs ${saveMessage.type === 'error'
                              ? 'border-red-900/50 bg-red-900/20 text-red-400'
                              : saveMessage.type === 'info'
                                ? 'border-blue-900/50 bg-blue-900/20 text-blue-400'
                                : 'border-green-900/50 bg-green-900/20 text-green-400'
                            }`}
                        >
                          <Info size={14} className="mr-1 inline" />
                          {saveMessage.text}
                        </div>
                      )}

                      <button
                        onClick={() => void handleSave()}
                        disabled={saving || loading}
                        className="flex w-full items-center justify-center rounded-lg border border-slate-600 bg-slate-800 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-700 disabled:opacity-50"
                      >
                        {saving ? (
                          <Loader2 className="mr-2 animate-spin" size={16} />
                        ) : (
                          <Save className="mr-2" size={16} />
                        )}
                        Save Architecture
                      </button>

                      <button
                        onClick={() => void generateReport()}
                        disabled={loading}
                        className="flex w-full items-center justify-center rounded-lg border border-slate-600 bg-slate-800 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-700 disabled:opacity-50"
                      >
                        <FileText className="mr-2" size={16} />
                        Export Report (.md)
                      </button>

                      <div className="mt-6 border-t border-slate-800 pt-4 text-center text-xs text-slate-500">
                        <p>PNG export is available via the diagram canvas.</p>
                        {currentArchId && (
                          <p className="mt-2 break-all">
                            Saved architecture ID: {currentArchId}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center text-sm text-slate-600">
              <Zap size={48} className="text-slate-800" />
              <p className="max-w-xs">
                Fill out the prompt above to generate your architecture and unlock its analysis.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="relative z-10 min-h-[450px] flex-1 bg-slate-950 lg:min-h-0">
        <ArchitectureCanvas architecture={architecture} />
      </div>
    </div>
  );
}

export default function GeneratorPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center p-8 text-slate-400">
          <Loader2 className="mr-2 animate-spin" />
          Loading Generator...
        </div>
      }
    >
      <GeneratorInner />
    </Suspense>
  );
}