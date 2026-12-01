import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  History,
  Calendar,
  MapPin,
  Users,
  Layers,
  Volume2,
  Image as ImageIcon,
  FileText,
  BotMessageSquare,
  Eye,
  CheckCircle2,
  ExternalLink,
  Search,
  Edit3
} from 'lucide-react';
import { timelineService, memoryService } from '../services';
import { getMediaUrl } from '../services/api';
import MemoryFusionModal from '../components/MemoryFusionModal';
import EditMemoryModal from '../components/EditMemoryModal';
import { LoadingSpinner, EmptyState } from '../components/LoadingState';

const stageColors = {
  childhood: { bg: 'bg-emerald-500', light: 'bg-emerald-50', text: 'text-emerald-800', border: 'border-emerald-200' },
  education: { bg: 'bg-sky-500', light: 'bg-sky-50', text: 'text-sky-800', border: 'border-sky-200' },
  career: { bg: 'bg-blue-600', light: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-200' },
  marriage: { bg: 'bg-rose-500', light: 'bg-rose-50', text: 'text-rose-800', border: 'border-rose-200' },
  family: { bg: 'bg-amber-500', light: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200' },
  travel: { bg: 'bg-purple-500', light: 'bg-purple-50', text: 'text-purple-800', border: 'border-purple-200' },
  achievements: { bg: 'bg-indigo-600', light: 'bg-indigo-50', text: 'text-indigo-800', border: 'border-indigo-200' },
  friends: { bg: 'bg-teal-500', light: 'bg-teal-50', text: 'text-teal-800', border: 'border-teal-200' },
  other: { bg: 'bg-slate-500', light: 'bg-slate-100', text: 'text-slate-800', border: 'border-slate-200' }
};

const TimelinePage = () => {
  const { id: patientId } = useParams();
  const navigate = useNavigate();

  const [timeline, setTimeline] = useState([]);
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedFusionMemory, setSelectedFusionMemory] = useState(null);
  const [editingMemory, setEditingMemory] = useState(null);
  const [highContrastMode, setHighContrastMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [stageFilter, setStageFilter] = useState('all');

  const fetchTimeline = async () => {
    setLoading(true);
    try {
      const res = await timelineService.getTimeline(patientId, false);
      setTimeline(res.timeline || []);
      setPatient(res.patient);
    } catch (err) {
      console.error('Failed to load timeline:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimeline();
  }, [patientId]);

  const handleSaveMemory = async (memoryId, payload) => {
    await memoryService.updateMemory(memoryId, payload);
    fetchTimeline();
  };

  const filteredTimeline = timeline.filter((evt) => {
    const matchesStage = stageFilter === 'all' || evt.lifeStage === stageFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch = !q ||
      evt.eventName?.toLowerCase().includes(q) ||
      evt.summary?.toLowerCase().includes(q) ||
      evt.location?.toLowerCase().includes(q) ||
      evt.date?.toLowerCase().includes(q) ||
      (evt.people || []).some((p) => p.toLowerCase().includes(q));
    return matchesStage && matchesSearch;
  });

  if (loading) {
    return <LoadingSpinner message="Constructing patient Digital Memory Twin..." />;
  }

  return (
    <div className={`space-y-8 max-w-5xl mx-auto pb-12 ${highContrastMode ? 'elderly-mode' : ''}`}>
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-indigo-950 p-6 sm:p-8 rounded-3xl text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Verified Digital Memory Twin
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {patient?.name || 'Patient'}&apos;s Chronological Life Journey
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
            A continuous, calm chronological timeline of verified personal memories, milestones, and family relationships.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setHighContrastMode(!highContrastMode)}
            className={`text-xs font-bold px-3.5 py-2 rounded-xl border transition cursor-pointer flex items-center gap-1.5 ${
              highContrastMode
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
            }`}
          >
            <Eye className="w-4 h-4" />
            <span>{highContrastMode ? 'Standard Text' : 'Elderly Large Text'}</span>
          </button>

          <Link
            to={`/patients/${patientId}/companion`}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer"
          >
            <BotMessageSquare className="w-4 h-4" />
            <span>Ask Memory Companion</span>
          </Link>
        </div>
      </div>

      {/* Search & Life Stage Filter */}
      {timeline.length > 0 && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search timeline by event, person, place, or year..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-xs"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {['all', 'childhood', 'education', 'career', 'marriage', 'family', 'travel', 'achievements', 'friends'].map((st) => (
              <button
                key={st}
                onClick={() => setStageFilter(st)}
                className={`px-3 py-1 rounded-xl text-[11px] font-bold capitalize whitespace-nowrap transition cursor-pointer ${
                  stageFilter === st
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Visual Chronological Spine */}
      {filteredTimeline.length === 0 ? (
        <EmptyState
          icon={History}
          title={timeline.length === 0 ? 'Digital Memory Twin is Empty' : 'No matching memories'}
          description={timeline.length === 0
            ? "Caregivers need to review and confirm memories before they appear on the patient's chronological timeline."
            : 'Try clearing your search or selecting a different life stage.'}
          actionLabel={timeline.length === 0 ? 'Go to Memory Builder' : 'Clear Filters'}
          onAction={() => timeline.length === 0 ? navigate(`/patients/${patientId}/memories`) : (setSearchTerm(''), setStageFilter('all'))}
        />
      ) : (
        <div className="relative pl-6 sm:pl-10 space-y-8 before:absolute before:left-3.5 sm:before:left-5 before:top-4 before:bottom-4 before:w-1 before:bg-gradient-to-b before:from-teal-500 before:via-indigo-500 before:to-purple-500 before:rounded-full">
          {filteredTimeline.map((event, index) => {
            const stageStyle = stageColors[event.lifeStage] || stageColors.other;
            const isMultiSource = event.sourceFiles && event.sourceFiles.length > 1;

            return (
              <div key={event._id || index} className="relative group">
                {/* Timeline Spine Dot */}
                <div className={`absolute -left-6 sm:-left-10 top-6 w-8 h-8 rounded-full ${stageStyle.bg} text-white flex items-center justify-center font-extrabold text-xs shadow-md ring-4 ring-white z-10`}>
                  {index + 1}
                </div>

                {/* Memory Card */}
                <div className={`bg-white rounded-3xl border ${stageStyle.border} p-6 sm:p-7 shadow-xs hover:shadow-lg transition duration-200 space-y-4`}>
                  {/* Top Bar: Era Year & Life Stage */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-teal-600" />
                        {event.date}
                      </span>
                      <span className={`text-[11px] font-bold px-3 py-0.5 rounded-full uppercase tracking-wider ${stageStyle.light} ${stageStyle.text}`}>
                        {event.lifeStage}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {isMultiSource && (
                        <button
                          onClick={() => setSelectedFusionMemory(event)}
                          className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1 hover:bg-indigo-100 transition cursor-pointer"
                        >
                          <Layers className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Fused Multi-Source ({event.sourceFiles.length})</span>
                        </button>
                      )}

                      {event.location && (
                        <span className="text-xs font-semibold text-slate-600 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-rose-500" />
                          {event.location}
                        </span>
                      )}

                      <button
                        onClick={() => setEditingMemory(event)}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 flex items-center gap-1 cursor-pointer"
                        title="Edit memory details"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </div>
                  </div>

                  {/* Title & Narrative */}
                  <div className="space-y-2">
                    <h3 className="text-xl font-extrabold text-slate-900 tracking-tight leading-snug">
                      {event.eventName}
                    </h3>
                    <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-normal">
                      {event.summary}
                    </p>
                  </div>

                  {/* People Anchors */}
                  {event.people && event.people.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap text-xs pt-1">
                      <Users className="w-4 h-4 text-indigo-500 mr-1" />
                      <span className="text-slate-400 font-bold">Loved Ones:</span>
                      {event.people.map((p, pIdx) => (
                        <span
                          key={pIdx}
                          className="bg-indigo-50 text-indigo-900 font-bold px-2.5 py-1 rounded-lg border border-indigo-100 text-xs"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Multimedia Evidence Thumbnails */}
                  {event.sourceFiles && event.sourceFiles.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Reconstruction Artifacts &amp; Media:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {event.sourceFiles.map((file, fIdx) => (
                          <div
                            key={file._id || fIdx}
                            className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                          >
                            <div className="flex items-center gap-2 truncate">
                              {file.fileType === 'image' && <ImageIcon className="w-4 h-4 text-rose-500 shrink-0" />}
                              {file.fileType === 'audio' && <Volume2 className="w-4 h-4 text-indigo-500 shrink-0" />}
                              {file.fileType === 'document' && <FileText className="w-4 h-4 text-amber-500 shrink-0" />}
                              <span className="font-semibold text-slate-800 truncate text-xs">
                                {file.title || file.originalName}
                              </span>
                            </div>
                            {file.fileUrl && (
                              <a
                                href={getMediaUrl(file.fileUrl)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-teal-600 hover:text-teal-800 p-1"
                                title="View artifact"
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
              </div>
            );
          })}
        </div>
      )}

      {selectedFusionMemory && (
        <MemoryFusionModal
          memory={selectedFusionMemory}
          onClose={() => setSelectedFusionMemory(null)}
        />
      )}

      {editingMemory && (
        <EditMemoryModal
          memory={editingMemory}
          onClose={() => setEditingMemory(null)}
          onSave={handleSaveMemory}
        />
      )}
    </div>
  );
};

export default TimelinePage;
