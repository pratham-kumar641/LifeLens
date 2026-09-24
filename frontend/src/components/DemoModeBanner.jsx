import React, { useState, useEffect } from 'react';
import { Sparkles, Info, ShieldCheck, Cpu } from 'lucide-react';
import { aiService } from '../services';

const DemoModeBanner = () => {
  const [aiConfig, setAiConfig] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const data = await aiService.getAiStatus();
        setAiConfig(data);
      } catch (e) {
        setAiConfig({ isMockMode: true, providers: { vision: 'mock', speech: 'mock', ocr: 'mock', llm: 'mock', embedding: 'mock' } });
      }
    };
    fetchStatus();
  }, []);

  if (!aiConfig) return null;

  return (
    <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-indigo-950 text-white text-xs px-4 py-1.5 border-b border-teal-500/20 shadow-sm flex items-center justify-between">
      <div className="flex items-center space-x-2">
        <span className="flex h-2 w-2 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        <span className="font-semibold text-emerald-300 flex items-center gap-1.5">
          <Cpu className="w-3.5 h-3.5" />
          LifeLens AI Engine:
        </span>
        <span className="text-slate-200">
          {aiConfig.isMockMode ? (
            <span className="inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-200 px-2 py-0.5 rounded-full border border-emerald-500/30">
              <Sparkles className="w-3 h-3 text-emerald-400" />
              Demo AI Mode (Deterministic Pipeline Active)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 bg-indigo-500/20 text-indigo-200 px-2 py-0.5 rounded-full border border-indigo-500/30">
              <ShieldCheck className="w-3 h-3 text-indigo-400" />
              Live AI Provider Active
            </span>
          )}
        </span>
      </div>

      <div className="flex items-center space-x-3">
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="text-slate-300 hover:text-white flex items-center gap-1 underline underline-offset-2 transition-colors cursor-pointer"
        >
          <Info className="w-3 h-3" />
          {showDetails ? 'Hide Provider Config' : 'View AI Providers'}
        </button>

        {showDetails && (
          <div className="absolute top-8 right-4 bg-slate-900 text-slate-100 p-4 rounded-xl border border-slate-700 shadow-2xl z-50 w-80 text-left">
            <h4 className="font-bold text-sm text-emerald-400 mb-2 flex items-center gap-1.5">
              <Cpu className="w-4 h-4" /> Configured AI Capabilities
            </h4>
            <div className="space-y-1.5 text-xs text-slate-300">
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span>Vision AI (Images):</span>
                <span className="font-mono text-emerald-300">{aiConfig.providers?.vision || 'mock'}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span>Speech-to-Text (Audio):</span>
                <span className="font-mono text-emerald-300">{aiConfig.providers?.speech || 'mock'}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span>OCR (Documents):</span>
                <span className="font-mono text-emerald-300">{aiConfig.providers?.ocr || 'mock'}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span>LLM (Extraction &amp; RAG):</span>
                <span className="font-mono text-emerald-300">{aiConfig.providers?.llm || 'mock'}</span>
              </div>
              <div className="flex justify-between">
                <span>Vector Embeddings:</span>
                <span className="font-mono text-emerald-300">{aiConfig.providers?.embedding || 'mock'}</span>
              </div>
            </div>
            <p className="mt-3 text-[10px] text-slate-400 leading-tight">
              Switch provider at runtime via backend <code className="bg-slate-800 px-1 py-0.5 rounded text-slate-200">.env</code> variables (OpenAI / Gemini / Mock).
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DemoModeBanner;
