import React, { useState } from 'react';
import {
  Calendar,
  MapPin,
  Users,
  CheckCircle2,
  Clock,
  Edit3,
  Trash2,
  Layers,
  Sparkles,
  FileText,
  Image as ImageIcon,
  Volume2,
  Video,
  ExternalLink,
  AlertTriangle
} from 'lucide-react';
import { getMediaUrl } from '../services/api';

const stageColors = {
  childhood: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  education: 'bg-sky-50 text-sky-700 border-sky-200',
  career: 'bg-blue-50 text-blue-700 border-blue-200',
  marriage: 'bg-rose-50 text-rose-700 border-rose-200',
  family: 'bg-amber-50 text-amber-700 border-amber-200',
  travel: 'bg-purple-50 text-purple-700 border-purple-200',
  achievements: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  friends: 'bg-teal-50 text-teal-700 border-teal-200',
  other: 'bg-slate-100 text-slate-700 border-slate-200'
};

const MemoryCard = ({
  memory,
  onEdit,
  onConfirm,
  onDelete,
  onViewFusion,
  showActions = true,
  highlightMode = false
}) => {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const getFileIcon = (fileType) => {
    switch (fileType) {
      case 'image': return <ImageIcon className="w-3.5 h-3.5 text-rose-500" />;
      case 'audio': return <Volume2 className="w-3.5 h-3.5 text-indigo-500" />;
      case 'video': return <Video className="w-3.5 h-3.5 text-purple-500" />;
      case 'document': return <FileText className="w-3.5 h-3.5 text-amber-500" />;
      default: return <FileText className="w-3.5 h-3.5 text-slate-500" />;
    }
  };

  const isMultiSource = memory.sourceFiles && memory.sourceFiles.length > 1;

  return (
    <div
      className={`bg-white rounded-2xl border transition-all duration-200 shadow-xs hover:shadow-md overflow-hidden ${
        memory.caregiverReviewed
          ? 'border-slate-200/90'
          : 'border-amber-300 ring-2 ring-amber-100 bg-amber-50/10'
      } ${highlightMode ? 'ring-2 ring-teal-500' : ''}`}
    >
      {/* Top Banner Status */}
      <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider ${stageColors[memory.lifeStage] || stageColors.other}`}>
            {memory.lifeStage || 'Life Event'}
          </span>

          {/* Fusion Badge if correlated from multiple files */}
          {isMultiSource && (
            <button
              onClick={() => onViewFusion && onViewFusion(memory)}
              title="Click to view multi-source correlation breakdown"
              className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-gradient-to-r from-teal-600 to-indigo-600 text-white flex items-center gap-1 shadow-xs hover:opacity-90 transition cursor-pointer"
            >
              <Layers className="w-3 h-3" />
              <span>Fused ({memory.sourceFiles.length} Sources)</span>
            </button>
          )}

          {/* AI Confidence Score */}
          {memory.confidenceScore && (
            <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5 text-teal-600" />
              {Math.round(memory.confidenceScore * 100)}% Confidence
            </span>
          )}
        </div>

        {/* Review Status Tag */}
        <div>
          {memory.caregiverReviewed ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              Twin Confirmed
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300 animate-pulse">
              <Clock className="w-3 h-3 text-amber-600" />
              Needs Caregiver Review
            </span>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="p-5 space-y-3.5">
        <div>
          <h3 className="text-lg font-bold text-slate-900 tracking-tight leading-snug">
            {memory.eventName}
          </h3>
          <div className="flex items-center gap-4 text-xs text-slate-500 mt-1 font-medium flex-wrap">
            <span className="flex items-center gap-1 text-slate-700">
              <Calendar className="w-3.5 h-3.5 text-teal-600" />
              {memory.date}
            </span>
            {memory.location && (
              <span className="flex items-center gap-1 text-slate-700">
                <MapPin className="w-3.5 h-3.5 text-rose-500" />
                {memory.location}
              </span>
            )}
          </div>
        </div>

        {/* Uncertainty / Conflict Warning */}
        {((memory.uncertainFields && memory.uncertainFields.length > 0) || (memory.conflicts && memory.conflicts.length > 0) || memory.needsVerificationReason) && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Caregiver Verification Needed</p>
              <p className="text-[11px] text-amber-800">
                {memory.needsVerificationReason || `Uncertain fields: ${(memory.uncertainFields || []).join(', ')}`}
              </p>
            </div>
          </div>
        )}

        {/* Narrative Summary */}
        <p className="text-sm text-slate-700 leading-relaxed bg-slate-50/70 p-3.5 rounded-xl border border-slate-100">
          {memory.summary}
        </p>

        {/* People Involved */}
        {memory.people && memory.people.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            <Users className="w-3.5 h-3.5 text-indigo-500 mr-0.5" />
            <span className="text-slate-400 font-medium">People:</span>
            {memory.people.map((person, idx) => (
              <span
                key={idx}
                className="bg-indigo-50 text-indigo-700 font-semibold px-2 py-0.5 rounded-md border border-indigo-100 text-[11px]"
              >
                {person}
              </span>
            ))}
          </div>
        )}

        {/* Source Files Evidence Gallery */}
        {memory.sourceFiles && memory.sourceFiles.length > 0 && (
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Traceable Evidence ({memory.sourceFiles.length} item{memory.sourceFiles.length > 1 ? 's' : ''}):</span>
              {isMultiSource && (
                <button
                  onClick={() => onViewFusion && onViewFusion(memory)}
                  className="text-teal-600 hover:text-teal-800 text-[11px] underline cursor-pointer"
                >
                  View Correlation Logic
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {memory.sourceFiles.map((file, fIdx) => (
                <div
                  key={file._id || fIdx}
                  className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className="p-1.5 bg-white rounded-lg border border-slate-200 shadow-2xs">
                      {getFileIcon(file.fileType)}
                    </span>
                    <div className="truncate">
                      <p className="font-semibold text-slate-800 truncate text-[11px]">
                        {file.title || file.originalName}
                      </p>
                      <p className="text-[10px] text-slate-500 capitalize">{file.fileType}</p>
                    </div>
                  </div>

                  {file.fileUrl && (
                    <a
                      href={getMediaUrl(file.fileUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1 text-slate-400 hover:text-teal-600 transition"
                      title="Open source file"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Action Footer for Caregiver */}
      {showActions && (
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                onClick={() => onEdit(memory)}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-100 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                <span>Edit Details</span>
              </button>
            )}

            {onDelete && (
              <button
                onClick={() => onDelete(memory._id)}
                className="text-xs font-medium text-rose-600 hover:text-rose-800 bg-white border border-rose-200 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                title="Delete memory"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {!memory.caregiverReviewed && onConfirm && (
            <button
              onClick={() => onConfirm(memory._id)}
              className="text-xs font-bold text-white bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 px-4 py-1.5 rounded-lg shadow-sm transition flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Confirm &amp; Add to Twin</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default MemoryCard;
