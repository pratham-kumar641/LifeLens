import React from 'react';
import { X, Layers, Sparkles, FileText, Image as ImageIcon, Volume2, ExternalLink, ShieldCheck } from 'lucide-react';
import { getMediaUrl } from '../services/api';

const MemoryFusionModal = ({ memory, onClose }) => {
  if (!memory) return null;

  const sourceFiles = memory.sourceFiles || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 space-y-6 animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-teal-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Memory Builder Fusion Engine
              </h3>
              <p className="text-xs text-slate-500">
                Stage 4 Multi-Attribute Correlation &amp; Unified Memory Synthesis
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formula Explanation Banner */}
        <div className="bg-gradient-to-r from-teal-50 via-indigo-50 to-purple-50 p-4 rounded-2xl border border-indigo-100 text-xs space-y-2">
          <div className="flex items-center gap-1.5 font-bold text-indigo-900">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span>Weighted Correlation Formula:</span>
          </div>
          <code className="block bg-white/80 p-2.5 rounded-xl border border-indigo-200 font-mono text-[11px] text-indigo-950 font-bold">
            Score = (0.45 &times; People) + (0.25 &times; Date) + (0.15 &times; Location) + (0.15 &times; Semantics)
          </code>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            When multiple uploaded files clear the fusion threshold (&ge; 0.40), the Memory Builder synthesizes them into a single coherent Memory Event while preserving all original evidence traces.
          </p>
        </div>

        {/* Multi-Source Traceability Comparison */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Correlated Evidence Sources ({sourceFiles.length})
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {sourceFiles.map((file, idx) => (
              <div
                key={file._id || idx}
                className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2 relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                      Source #{idx + 1}
                    </span>
                    <span className="text-[10px] font-bold text-indigo-600 uppercase">
                      {file.fileType}
                    </span>
                  </div>
                  <h5 className="font-bold text-xs text-slate-800 line-clamp-1">
                    {file.title || file.originalName}
                  </h5>
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-3">
                    {file.description || file.extractedText || file.transcription || 'Processed evidence'}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-200/60 text-[10px] text-slate-500 flex items-center justify-between font-medium">
                  <span>{file.approxDate || memory.date}</span>
                  <div className="flex items-center gap-2">
                    <span>{file.location || memory.location}</span>
                    {file.fileUrl && (
                      <a
                        href={getMediaUrl(file.fileUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open source file"
                        className="text-indigo-600 hover:text-indigo-800"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Synthesized Unified Memory Output */}
        <div className="bg-slate-900 text-white p-5 rounded-2xl space-y-3 shadow-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Synthesized Memory Event Result
              </span>
            </div>
            <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full font-bold border border-emerald-500/30">
              Confidence: {Math.round((memory.confidenceScore || 0.95) * 100)}%
            </span>
          </div>

          <div>
            <h4 className="text-base font-bold text-slate-100">{memory.eventName}</h4>
            <p className="text-xs text-slate-400 mt-0.5">
              {memory.date} &bull; {memory.location} &bull; {memory.people?.join(', ')}
            </p>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed bg-slate-800/80 p-3 rounded-xl border border-slate-700">
            {memory.summary}
          </p>
        </div>

        {/* Footer */}
        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition cursor-pointer"
          >
            Close Inspector
          </button>
        </div>
      </div>
    </div>
  );
};

export default MemoryFusionModal;
