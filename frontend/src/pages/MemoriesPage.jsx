import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Layers,
  CheckCircle2,
  Clock,
  Search,
  Filter,
  Sparkles,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  FolderHeart,
  History
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { memoryService, aiService } from '../services';
import MemoryCard from '../components/MemoryCard';
import MemoryFusionModal from '../components/MemoryFusionModal';
import EditMemoryModal from '../components/EditMemoryModal';
import { LoadingSpinner, EmptyState } from '../components/LoadingState';

const lifeStages = [
  { id: 'all', label: 'All Stages' },
  { id: 'childhood', label: 'Childhood' },
  { id: 'education', label: 'Education' },
  { id: 'career', label: 'Career' },
  { id: 'marriage', label: 'Marriage' },
  { id: 'family', label: 'Family' },
  { id: 'travel', label: 'Travel' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'friends', label: 'Friends' }
];

const MemoriesPage = () => {
  const { id: patientId } = useParams();
  const navigate = useNavigate();

  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'unreviewed' | 'confirmed'
  const [selectedStage, setSelectedStage] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const [selectedFusionMemory, setSelectedFusionMemory] = useState(null);
  const [editingMemory, setEditingMemory] = useState(null);
  const [processingAll, setProcessingAll] = useState(false);

  const fetchMemories = async () => {
    setLoading(true);
    try {
      if (searchQuery.trim()) {
        const res = await memoryService.searchMemories(
          patientId,
          searchQuery,
          selectedStage !== 'all' ? selectedStage : undefined,
          activeTab === 'confirmed'
        );
        setMemories(res.results || []);
      } else {
        const params = {};
        if (activeTab === 'unreviewed') params.reviewed = 'false';
        if (activeTab === 'confirmed') params.reviewed = 'true';
        if (selectedStage !== 'all') params.lifeStage = selectedStage;

        const res = await memoryService.getMemories(patientId, params);
        setMemories(res.memories || []);
      }
    } catch (err) {
      console.error('Failed to load memories:', err);
    } finally {
      setLoading(false);
      setIsSearching(false);
    }
  };

  useEffect(() => {
    fetchMemories();
  }, [patientId, activeTab, selectedStage]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setIsSearching(true);
    fetchMemories();
  };

  const handleConfirm = async (memoryId) => {
    try {
      await memoryService.confirmMemory(memoryId);
      // Trigger subtle celebration confetti
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 }
      });
      fetchMemories();
    } catch (err) {
      alert('Failed to confirm memory: ' + err.message);
    }
  };

  const handleSaveMemory = async (memoryId, updatedPayload) => {
    try {
      await memoryService.updateMemory(memoryId, updatedPayload);
      fetchMemories();
    } catch (err) {
      alert('Failed to update memory: ' + err.message);
    }
  };

  const handleDelete = async (memoryId) => {
    if (window.confirm('Delete this reconstructed memory event?')) {
      try {
        await memoryService.deleteMemory(memoryId);
        fetchMemories();
      } catch (err) {
        alert('Failed to delete memory: ' + err.message);
      }
    }
  };

  const handleProcessAllPending = async () => {
    setProcessingAll(true);
    try {
      await aiService.processAllForPatient(patientId);
      fetchMemories();
    } catch (err) {
      alert('Batch AI processing failed: ' + err.message);
    } finally {
      setProcessingAll(false);
    }
  };

  const unreviewedCount = memories.filter(m => !m.caregiverReviewed).length;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Memory Builder &amp; Verification Hub
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review, edit, and confirm AI-reconstructed life events into the patient's trusted Digital Memory Twin.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleProcessAllPending}
            disabled={processingAll}
            className="bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-bold text-xs px-3.5 py-2.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-teal-600 ${processingAll ? 'animate-spin' : ''}`} />
            <span>{processingAll ? 'Processing All...' : 'Re-Run Builder'}</span>
          </button>

          <Link
            to={`/patients/${patientId}/upload`}
            className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Assets</span>
          </Link>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search memories by event name, people (e.g. Sunita), place (e.g. Chandigarh), or questions..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-xs"
            />
          </div>
          <button
            type="submit"
            className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
          >
            Search
          </button>
        </form>

        {/* Life Stage Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <span className="text-slate-400 font-bold text-[11px] uppercase mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Stages:
          </span>
          {lifeStages.map((stage) => (
            <button
              key={stage.id}
              onClick={() => setSelectedStage(stage.id)}
              className={`px-3 py-1 rounded-xl font-bold text-[11px] whitespace-nowrap transition cursor-pointer ${
                selectedStage === stage.id
                  ? 'bg-teal-700 text-white shadow-2xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              {stage.label}
            </button>
          ))}
        </div>
      </div>

      {/* Review Status Filter Tabs */}
      <div className="flex border-b border-slate-200 text-xs font-bold space-x-6">
        <button
          onClick={() => setActiveTab('all')}
          className={`pb-3 border-b-2 transition cursor-pointer ${
            activeTab === 'all'
              ? 'border-teal-600 text-teal-800'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          All Memories ({memories.length})
        </button>

        <button
          onClick={() => setActiveTab('unreviewed')}
          className={`pb-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'unreviewed'
              ? 'border-amber-500 text-amber-900'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Clock className="w-3.5 h-3.5 text-amber-600" />
          <span>Needs Review</span>
          {unreviewedCount > 0 && (
            <span className="bg-amber-100 text-amber-800 text-[10px] px-1.5 py-0.2 rounded-full">
              {unreviewedCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('confirmed')}
          className={`pb-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'confirmed'
              ? 'border-emerald-600 text-emerald-800'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>Twin Confirmed</span>
        </button>
      </div>

      {/* Memories List */}
      {loading ? (
        <LoadingSpinner message="Searching &amp; organizing life memories..." />
      ) : memories.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No memory events match current filter"
          description="Try selecting 'All Stages' or uploading new photos, voice memos, and documents."
          actionLabel="Upload New Media"
          onAction={() => navigate(`/patients/${patientId}/upload`)}
        />
      ) : (
        <div className="space-y-4">
          {memories.map((memory) => (
            <MemoryCard
              key={memory._id}
              memory={memory}
              onConfirm={handleConfirm}
              onEdit={(mem) => setEditingMemory(mem)}
              onDelete={handleDelete}
              onViewFusion={(mem) => setSelectedFusionMemory(mem)}
            />
          ))}
        </div>
      )}

      {/* Modals */}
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
          onConfirmAndSave={async (id, payload) => {
            await handleSaveMemory(id, payload);
            await handleConfirm(id);
          }}
        />
      )}
    </div>
  );
};

export default MemoriesPage;
