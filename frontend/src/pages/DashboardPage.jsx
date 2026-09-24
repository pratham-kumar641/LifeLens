import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Layers,
  CheckCircle2,
  Clock,
  UploadCloud,
  History,
  BotMessageSquare,
  Sparkles,
  ArrowRight,
  Plus,
  AlertTriangle,
  Brain,
  FileCheck
} from 'lucide-react';
import { statsService, memoryService, patientService } from '../services';
import MemoryCard from '../components/MemoryCard';
import MemoryFusionModal from '../components/MemoryFusionModal';
import EditMemoryModal from '../components/EditMemoryModal';
import PatientModal from '../components/PatientModal';
import { LoadingSpinner, EmptyState } from '../components/LoadingState';

const DashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedFusionMemory, setSelectedFusionMemory] = useState(null);
  const [editingMemory, setEditingMemory] = useState(null);
  const [isPatientModalOpen, setIsPatientModalOpen] = useState(false);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const res = await statsService.getDashboardStats();
      setData(res);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleConfirmMemory = async (memoryId) => {
    try {
      await memoryService.confirmMemory(memoryId);
      fetchDashboardData();
    } catch (err) {
      alert('Failed to confirm memory: ' + err.message);
    }
  };

  const handleSaveMemory = async (memoryId, updatedPayload) => {
    try {
      await memoryService.updateMemory(memoryId, updatedPayload);
      fetchDashboardData();
    } catch (err) {
      alert('Failed to update memory: ' + err.message);
    }
  };

  const handleCreatePatient = async (patientPayload) => {
    try {
      await patientService.createPatient(patientPayload);
      fetchDashboardData();
    } catch (err) {
      alert('Failed to create patient: ' + err.message);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading caregiver dashboard &amp; memory metrics..." />;
  }

  const stats = data?.stats || {};
  const recentMemories = data?.recentMemories || [];
  const recentFiles = data?.recentFiles || [];
  const primaryPatientId = recentMemories[0]?.patientId?._id || recentFiles[0]?.patientId?._id;

  return (
    <div className="space-y-8">
      {/* Welcome & Quick Action Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-teal-900 via-slate-900 to-indigo-950 p-6 sm:p-8 rounded-3xl text-white shadow-xl">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="bg-teal-500/20 text-teal-300 border border-teal-500/30 text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
              <Brain className="w-3.5 h-3.5" /> Dementia Care Hub
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Caregiver Control Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
            Manage patient profiles, upload multimedia life assets, verify AI memory fusion, and power the patient's Digital Memory Twin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setIsPatientModalOpen(true)}
            className="bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Patient</span>
          </button>

          {primaryPatientId && (
            <>
              <Link
                to={`/patients/${primaryPatientId}/upload`}
                className="bg-teal-500 hover:bg-teal-600 text-slate-950 font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer"
              >
                <UploadCloud className="w-4 h-4 text-slate-950" />
                <span>Quick Upload</span>
              </Link>

              <Link
                to={`/patients/${primaryPatientId}/timeline`}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer"
              >
                <History className="w-4 h-4" />
                <span>Memory Twin</span>
              </Link>

              <Link
                to={`/patients/${primaryPatientId}/companion`}
                className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer"
              >
                <BotMessageSquare className="w-4 h-4" />
                <span>AI Companion</span>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Analytics Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Patients</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{stats.totalPatients || 0}</p>
          <p className="text-[11px] text-slate-500">Active care profiles</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Total Memories</span>
            <Layers className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{stats.totalMemories || 0}</p>
          <p className="text-[11px] text-slate-500">Reconstructed events</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Twin Confirmed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-700">{stats.confirmedMemories || 0}</p>
          <p className="text-[11px] text-emerald-600 font-medium">Published &amp; searchable</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-amber-200 bg-amber-50/20 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-amber-700">
            <span className="text-xs font-bold uppercase tracking-wider">Needs Review</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-extrabold text-amber-800">{stats.pendingReviewMemories || 0}</p>
          <p className="text-[11px] text-amber-700 font-semibold">Stage 5 verification</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-1 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">AI Pipeline</span>
            <Sparkles className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{stats.pendingAiFiles || 0}</p>
          <p className="text-[11px] text-slate-500">Pending AI extraction</p>
        </div>
      </div>

      {/* Main Grid: Recent Reconstructed Memories + Upload Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Reconstructed Memories */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Layers className="w-5 h-5 text-teal-600" />
              <h2 className="text-lg font-bold text-slate-900">
                Recent Reconstructed Memories
              </h2>
            </div>
            {primaryPatientId && (
              <Link
                to={`/patients/${primaryPatientId}/memories`}
                className="text-xs font-bold text-teal-700 hover:text-teal-900 flex items-center gap-1"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          {recentMemories.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No memories recorded yet"
              description="Upload photos, documents, or voice recordings to start building the patient's Digital Memory Twin."
              actionLabel="Add Patient Profile"
              onAction={() => setIsPatientModalOpen(true)}
            />
          ) : (
            <div className="space-y-4">
              {recentMemories.map((memory) => (
                <MemoryCard
                  key={memory._id}
                  memory={memory}
                  onConfirm={handleConfirmMemory}
                  onEdit={(mem) => setEditingMemory(mem)}
                  onViewFusion={(mem) => setSelectedFusionMemory(mem)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right Col: Media Upload Stream & Caregiver Insights */}
        <div className="space-y-6">
          {/* Quick Dementia Memory Tip */}
          <div className="bg-gradient-to-br from-indigo-50 via-teal-50 to-white p-5 rounded-3xl border border-indigo-100/80 shadow-xs space-y-3">
            <h3 className="text-xs font-extrabold text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
              <Brain className="w-4 h-4 text-indigo-600" />
              Cognitive Stimulation Tip
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Combining a visual photograph with an official document (e.g. marriage certificate) and a voice recording achieves the highest autobiographical recall in Alzheimer's patients.
            </p>
          </div>

          {/* Recent Raw Files Activity */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center justify-between">
              <span>Recent Uploaded Assets</span>
              <span className="text-[11px] font-bold text-slate-400">
                {recentFiles.length} file{recentFiles.length > 1 ? 's' : ''}
              </span>
            </h3>

            {recentFiles.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No uploads yet.</p>
            ) : (
              <div className="space-y-2.5">
                {recentFiles.map((file) => (
                  <div
                    key={file._id}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs"
                  >
                    <div className="truncate pr-2">
                      <p className="font-bold text-slate-800 truncate">{file.title || file.originalName}</p>
                      <p className="text-[10px] text-slate-500 capitalize">
                        {file.fileType} &bull; {file.patientId?.name || 'Patient'}
                      </p>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                        file.processingStatus === 'processed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : file.processingStatus === 'processing'
                          ? 'bg-indigo-100 text-indigo-800 animate-pulse'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {file.processingStatus}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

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
            await handleConfirmMemory(id);
          }}
        />
      )}

      <PatientModal
        isOpen={isPatientModalOpen}
        onClose={() => setIsPatientModalOpen(false)}
        onSave={handleCreatePatient}
      />
    </div>
  );
};

export default DashboardPage;
