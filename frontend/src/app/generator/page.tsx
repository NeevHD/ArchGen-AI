'use client';

import { useState, useEffect, Suspense, useRef } from 'react';
import { ArchitectureCanvas } from '@/components/ArchitectureCanvas';
import { ArchitectureSummary, AlternativeArchitecture, ArchitectureScores } from '@/types';
import axios from 'axios';
import { Loader2, Zap, Save, Download, FileText, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';

function GeneratorInner() {
  const searchParams = useSearchParams();
  const initialPrompt = searchParams.get('q') || '';
  
  const [prompt, setPrompt] = useState(initialPrompt);
  const [loading, setLoading] = useState(false);
  const [architecture, setArchitecture] = useState<ArchitectureSummary | null>(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'details' | 'analysis' | 'alternatives' | 'workspace'>('details');

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{text: string, type: 'info' | 'success'} | null>(null);

  const handleGenerate = async (queryOverride?: string) => {
    const textToRun = typeof queryOverride === 'string' ? queryOverride : prompt;
    if (!textToRun.trim()) return;
    
    setLoading(true);
    setError('');
    
    try {
      const res = await axios.post<ArchitectureSummary>('http://localhost:8000/api/generate', {
        prompt: textToRun
      });
      setArchitecture(res.data);
      setActiveTab('details');
    } catch (err: unknown) {
      console.error(err);
      const errorData = (err as any).response?.data;
      if (errorData?.code === 'GEMINI_UNAVAILABLE') {
        setError(errorData.message);
      } else {
        setError(errorData?.detail || errorData?.message || 'Failed to generate architecture.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialPrompt && !architecture && !loading) {
      handleGenerate(initialPrompt);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tryAlternative = (alt: AlternativeArchitecture) => {
    const newPrompt = `I want to switch to the alternative: ${alt.title}. It should be ${alt.description}. Original context: ${prompt}`;
    setPrompt(newPrompt);
    handleGenerate(newPrompt);
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await axios.post('http://localhost:8000/api/architectures', {
        name: `Architecture ${new Date().toLocaleDateString()}`,
        prompt,
        data: architecture
      });
      if (res.data.status === 'mock_success') {
        setSaveMessage({ text: 'Running in Local Demo Mode — AWS persistence is not configured.', type: 'info' });
      } else {
        setSaveMessage({ text: 'Architecture saved successfully!', type: 'success' });
      }
    } catch (err) {
      setSaveMessage({ text: 'Error saving architecture.', type: 'info' });
    }
    setSaving(false);
    setTimeout(() => setSaveMessage(null), 5000);
  };

  const generateReport = () => {
    if (!architecture) return;
    
    const reportContent = `
# Architecture Report
## Project: ArchGen AI
### Prompt:
${prompt}

### Overview:
${architecture.overview}

### Cost Analysis:
- Current Estimated Cost: $${architecture.total_monthly_cost.toFixed(2)}
- Optimized Estimated Cost: $${architecture.cost_optimization.optimized_cost.toFixed(2)}
- Potential Savings: $${architecture.cost_optimization.potential_savings.toFixed(2)}

### Architecture Scores:
- Overall: ${architecture.scores.overall}/100
- Security: ${architecture.scores.security}/100
- Scalability: ${architecture.scores.scalability}/100
- Reliability: ${architecture.scores.reliability}/100
- Performance: ${architecture.scores.performance}/100
- Cost Efficiency: ${architecture.scores.cost_efficiency}/100

### Services Used:
${architecture.nodes.map(n => `- ${n.label} (${n.type}): ${n.description}\n  Alternatives: ${n.alternatives}`).join('\n')}

### Analysis:
Validation: ${architecture.analysis.validation}
Security: ${architecture.analysis.security_analysis}
Scalability: ${architecture.analysis.scalability_analysis}

Generated at: ${new Date().toISOString()}
    `;

    const blob = new Blob([reportContent.trim()], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'architecture_report.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-full w-full bg-slate-950 text-slate-200">
      {/* Left Sidebar */}
      <div className="w-1/3 min-w-[460px] max-w-[550px] border-r border-slate-800 flex flex-col bg-slate-900 shadow-xl z-20">
        <div className="p-6 border-b border-slate-800 bg-slate-900/50">
          <h2 className="text-xl font-bold text-white mb-2">Workspace</h2>
          <p className="text-xs text-slate-400 mb-4">Refine prompt and regenerate architecture.</p>
          
          <textarea
            className="w-full h-24 p-3 border border-slate-700 rounded-xl mb-3 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-slate-100 bg-slate-950/50 shadow-inner text-sm transition-all duration-300 placeholder-slate-600"
            placeholder="E.g., I need a scalable e-commerce backend..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <button
            onClick={() => handleGenerate()}
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2 px-4 rounded-xl font-bold text-sm flex items-center justify-center transition-all duration-300 disabled:opacity-50 shadow-lg shadow-blue-900/30"
          >
            {loading ? <Loader2 className="animate-spin mr-2" size={16} /> : <Zap className="mr-2" size={16} />}
            {loading ? 'Analyzing & Generating...' : (architecture ? 'Update Architecture' : 'Generate Architecture')}
          </button>
          
          <AnimatePresence>
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mt-3 p-3 bg-red-900/20 text-red-400 text-sm rounded-lg border border-red-900/50"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Dynamic Panel below Input */}
        <div className="flex-1 flex flex-col overflow-hidden bg-slate-900">
          {architecture ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-1 flex flex-col overflow-hidden"
            >
              {/* Tabs */}
              <div className="flex border-b border-slate-800 shrink-0 bg-slate-900 text-xs overflow-x-auto custom-scrollbar">
                <button 
                  onClick={() => setActiveTab('details')}
                  className={`flex-1 min-w-[100px] py-3 font-bold border-b-2 transition-colors duration-300 ${activeTab === 'details' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                >
                  Architecture & Cost
                </button>
                <button 
                  onClick={() => setActiveTab('analysis')}
                  className={`flex-1 min-w-[100px] py-3 font-bold border-b-2 transition-colors duration-300 ${activeTab === 'analysis' ? 'border-green-500 text-green-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                >
                  Intelligence
                </button>
                <button 
                  onClick={() => setActiveTab('alternatives')}
                  className={`flex-1 min-w-[100px] py-3 font-bold border-b-2 transition-colors duration-300 ${activeTab === 'alternatives' ? 'border-purple-500 text-purple-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                >
                  Alternatives
                </button>
                <button 
                  onClick={() => setActiveTab('workspace')}
                  className={`flex-1 min-w-[100px] py-3 font-bold border-b-2 transition-colors duration-300 ${activeTab === 'workspace' ? 'border-orange-500 text-orange-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                >
                  Actions
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-5 scroll-smooth custom-scrollbar">
                <AnimatePresence mode="wait">
                  {activeTab === 'details' && (
                    <motion.div 
                      key="details"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-6"
                    >
                      {/* Overview */}
                      <div>
                        <h3 className="text-md font-bold text-slate-100 mb-2">Overview</h3>
                        <p className="text-sm text-slate-400 leading-relaxed">{architecture.overview}</p>
                      </div>

                      {/* Cost Optimization UI */}
                      <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
                         <h3 className="text-sm font-bold text-slate-200 mb-3 flex items-center gap-2"><Zap size={16} className="text-yellow-400"/> Cost Optimization</h3>
                         <div className="grid grid-cols-2 gap-4 mb-4">
                            <div className="bg-slate-900 p-3 rounded border border-slate-700">
                               <span className="block text-xs text-slate-500">Current Estimate</span>
                               <span className="text-lg font-bold text-slate-300">${architecture.total_monthly_cost.toFixed(2)}</span>
                            </div>
                            <div className="bg-slate-900 p-3 rounded border border-green-900/50">
                               <span className="block text-xs text-slate-500">Optimized Estimate</span>
                               <span className="text-lg font-bold text-green-400">${architecture.cost_optimization?.optimized_cost?.toFixed(2) || '0.00'}</span>
                            </div>
                         </div>
                         <div className="text-xs text-green-400 font-bold mb-2">
                           Potential savings: ${(architecture.cost_optimization?.potential_savings || 0).toFixed(2)}/mo
                         </div>
                         <ul className="text-xs text-slate-400 list-disc pl-4 space-y-1">
                           {(architecture.cost_optimization?.recommendations || []).map((r, i) => <li key={i}>{r}</li>)}
                         </ul>
                      </div>

                      {/* Why These Services */}
                      <div>
                        <h3 className="text-md font-bold text-slate-100 mb-4">Why These Services?</h3>
                        <div className="space-y-4">
                          {architecture.nodes.map((node, i) => (
                            <motion.div 
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: i * 0.05 }}
                              key={node.id} 
                              className="bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-700"
                            >
                              <div className="flex justify-between items-start mb-2">
                                <h4 className="font-bold text-slate-200 text-sm flex items-center gap-2"><CheckCircle size={14} className="text-blue-400"/>{node.label}</h4>
                                <span className="text-xs font-semibold bg-slate-900 text-slate-400 px-2 py-0.5 rounded border border-slate-700">
                                  {node.type}
                                </span>
                              </div>
                              <div className="space-y-2 mt-3">
                                <div>
                                  <span className="text-xs font-bold text-slate-300 block">Why:</span>
                                  <p className="text-xs text-slate-400">{node.description}</p>
                                </div>
                                {node.alternatives && (
                                  <div className="bg-slate-900/50 p-2 rounded">
                                    <span className="text-xs font-bold text-slate-300 block">Alternatives & Trade-offs:</span>
                                    <p className="text-xs text-slate-400">{node.alternatives}</p>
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
                      transition={{ duration: 0.2 }}
                      className="space-y-6"
                    >
                      {/* Overall Score */}
                      <div className="text-center p-6 bg-slate-800/80 rounded-xl border border-slate-700">
                         <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Overall Score</h3>
                         <div className="text-5xl font-black text-green-400">{architecture.scores?.overall || 85} <span className="text-2xl text-slate-600">/ 100</span></div>
                      </div>

                      {/* Detailed Scores */}
                      <div className="grid grid-cols-2 gap-3">
                         {['Security', 'Scalability', 'Reliability', 'Performance', 'Cost Efficiency'].map((metric) => {
                           const key = metric.toLowerCase().replace(' ', '_') as keyof ArchitectureScores;
                           const score = (architecture.scores as unknown as Record<string, number>)?.[key] || 0;
                           return (
                             <div key={metric} className="bg-slate-900 p-3 rounded-lg border border-slate-800 flex justify-between items-center">
                               <span className="text-xs font-medium text-slate-300">{metric}</span>
                               <span className={`text-sm font-bold ${score >= 90 ? 'text-green-400' : score >= 75 ? 'text-yellow-400' : 'text-red-400'}`}>{score}/100</span>
                             </div>
                           );
                         })}
                      </div>

                      {/* Validation & Issues */}
                      <div className="space-y-4 mt-6">
                        <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2"><AlertTriangle size={16} className="text-yellow-500"/> Architecture Audit</h3>
                        <p className="text-xs text-slate-400 italic">{architecture.analysis?.validation}</p>
                        
                        {architecture.analysis?.issues && architecture.analysis.issues.length > 0 && (
                          <div className="bg-red-900/10 border border-red-900/30 rounded-lg p-3">
                             <h4 className="text-xs font-bold text-red-400 mb-2">Potential Issues:</h4>
                             <ul className="text-xs text-slate-300 space-y-2 list-disc pl-4">
                               {architecture.analysis.issues.map((issue, idx) => <li key={idx}>{issue}</li>)}
                             </ul>
                          </div>
                        )}

                        <div className="bg-slate-800 p-3 rounded-lg border border-slate-700">
                          <h4 className="text-xs font-bold text-slate-300 mb-1">Trade-offs</h4>
                          <p className="text-xs text-slate-400">{architecture.analysis?.trade_offs}</p>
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
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      <p className="text-sm text-slate-400 mb-4">Consider these alternative architectures:</p>
                      {(!architecture.alternatives || architecture.alternatives.length === 0) ? (
                        <p className="text-sm text-slate-500 italic">No alternatives generated.</p>
                      ) : (
                        architecture.alternatives.map((alt, idx) => (
                          <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            key={idx} 
                            className="bg-slate-800/80 p-5 rounded-xl border border-purple-900/50 hover:border-purple-500/50 transition-all"
                          >
                            <div className="flex justify-between items-start mb-3">
                               <h4 className="font-bold text-purple-300 text-sm">{alt.title}</h4>
                               <span className="font-bold text-purple-300 text-xs bg-purple-900/30 px-2 py-1 rounded border border-purple-800/50">${alt.estimated_monthly_cost.toFixed(2)}/mo</span>
                            </div>
                            <p className="text-xs text-slate-300 mb-4">{alt.description}</p>
                            <div className="text-xs bg-slate-900 p-3 rounded text-slate-400 mb-4">
                              <strong className="text-slate-200">Why use this?</strong> {alt.key_differences}
                            </div>
                            <button 
                              onClick={() => tryAlternative(alt)}
                              className="w-full bg-purple-600/20 text-purple-300 py-2 rounded text-sm hover:bg-purple-600/40"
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
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      {saveMessage && (
                        <div className={`p-3 text-xs rounded border ${saveMessage.type === 'info' ? 'bg-blue-900/20 text-blue-400 border-blue-900/50' : 'bg-green-900/20 text-green-400 border-green-900/50'}`}>
                          <Info size={14} className="inline mr-1"/> {saveMessage.text}
                        </div>
                      )}
                      
                      <button 
                        onClick={handleSave}
                        disabled={saving}
                        className="w-full bg-slate-800 border border-slate-600 hover:bg-slate-700 text-slate-200 py-3 rounded-lg flex items-center justify-center text-sm font-semibold transition"
                      >
                        {saving ? <Loader2 className="animate-spin mr-2" size={16}/> : <Save className="mr-2" size={16}/>}
                        Save Architecture (Creates Version)
                      </button>

                      <button 
                        onClick={generateReport}
                        className="w-full bg-slate-800 border border-slate-600 hover:bg-slate-700 text-slate-200 py-3 rounded-lg flex items-center justify-center text-sm font-semibold transition"
                      >
                        <FileText className="mr-2" size={16}/>
                        Export Report (.md)
                      </button>

                      <div className="text-center text-xs text-slate-500 mt-6 border-t border-slate-800 pt-4">
                        <p>PNG export is available via the diagram canvas.</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-slate-600 text-center px-8 flex-col gap-4">
               <Zap size={48} className="text-slate-800" />
               <p className="max-w-xs">Fill out the prompt above to generate your architecture and unlock full analysis.</p>
            </div>
          )}
        </div>
      </div>

      {/* Right Canvas */}
      <div className="flex-1 bg-slate-950 relative z-10">
        <ArchitectureCanvas architecture={architecture} />
      </div>
    </div>
  );
}

export default function GeneratorPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-400 flex items-center justify-center h-full"><Loader2 className="animate-spin mr-2"/> Loading Generator...</div>}>
      <GeneratorInner />
    </Suspense>
  );
}
