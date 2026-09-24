import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  User,
  Calendar,
  Heart,
  MapPin,
  Users,
  Shield,
  FileText,
  Edit,
  Trash2,
  UploadCloud,
  Layers,
  History,
  BotMessageSquare,
  KeyRound,
  ExternalLink,
  Sparkles
} from 'lucide-react';
import { patientService } from '../services';
import PatientModal from '../components/PatientModal';
import { LoadingSpinner } from '../components/LoadingState';

const PatientDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const fetchPatient = async () => {
    setLoading(true);
    try {
      const res = await patientService.getPatientById(id);
      setPatient(res.patient);
    } catch (err) {
      console.error('Failed to load patient:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatient();
  }, [id]);

  const handleUpdate = async (payload) => {
    await patientService.updatePatient(id, payload);
    fetchPatient();
  };

  const handleDelete = async () => {
    if (window.confirm(`Are you sure you want to delete ${patient.name}'s profile and all associated memories? This cannot be undone.`)) {
      try {
        await patientService.deletePatient(id);
        navigate('/patients');
      } catch (err) {
        alert('Failed to delete: ' + err.message);
      }
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading patient profile..." />;
  }

  if (!patient) {
    return (
      <div className="text-center py-12">
        <h2 className="text-lg font-bold text-slate-800">Patient not found</h2>
        <Link to="/patients" className="text-teal-600 text-xs font-bold underline mt-2 inline-block">
          Return to Patient List
        </Link>
      </div>
    );
  }

  const birthDate = patient.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : 'Unknown';
  const stats = patient.stats || {};

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Profile Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center space-x-5">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-tr from-teal-500 to-indigo-600 p-1 shadow-lg shrink-0">
              {patient.profilePhoto ? (
                <img
                  src={patient.profilePhoto}
                  alt={patient.name}
                  className="w-full h-full object-cover rounded-3xl"
                />
              ) : (
                <div className="w-full h-full bg-teal-50 text-teal-800 rounded-3xl flex items-center justify-center font-extrabold text-2xl">
                  {patient.name.charAt(0)}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {patient.name}
                </h1>
                <span className="text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200 px-2.5 py-0.5 rounded-full">
                  {patient.relationship || 'Patient'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Born: {birthDate} &bull; Gender: {patient.gender}
              </p>
              <div className="pt-1 flex items-center gap-2">
                <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200 flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5 text-amber-600" /> Patient PIN: {patient.patientPin || '1234'}
                </span>
                <Link
                  to={`/patient-view/${patient._id}`}
                  className="text-xs font-bold text-teal-700 hover:text-teal-900 underline flex items-center gap-1"
                >
                  <span>Launch Simple Patient View</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-bold text-xs px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Edit className="w-3.5 h-3.5 text-slate-500" />
              <span>Edit Profile</span>
            </button>

            <button
              onClick={handleDelete}
              className="bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 font-bold text-xs px-3 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
              title="Delete patient profile"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Quick Launchpad Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-100">
          <Link
            to={`/patients/${patient._id}/upload`}
            className="p-4 bg-slate-50 hover:bg-teal-50/50 border border-slate-200 hover:border-teal-200 rounded-2xl transition text-center space-y-1 group"
          >
            <UploadCloud className="w-5 h-5 text-sky-600 mx-auto group-hover:scale-110 transition-transform" />
            <p className="font-bold text-xs text-slate-900">Upload Media</p>
            <p className="text-[10px] text-slate-500">{stats.totalFiles || 0} files</p>
          </Link>

          <Link
            to={`/patients/${patient._id}/memories`}
            className="p-4 bg-slate-50 hover:bg-amber-50/50 border border-slate-200 hover:border-amber-200 rounded-2xl transition text-center space-y-1 group"
          >
            <Layers className="w-5 h-5 text-amber-600 mx-auto group-hover:scale-110 transition-transform" />
            <p className="font-bold text-xs text-slate-900">Memory Builder</p>
            <p className="text-[10px] text-slate-500">{stats.pendingReviewMemories || 0} review</p>
          </Link>

          <Link
            to={`/patients/${patient._id}/timeline`}
            className="p-4 bg-slate-50 hover:bg-emerald-50/50 border border-slate-200 hover:border-emerald-200 rounded-2xl transition text-center space-y-1 group"
          >
            <History className="w-5 h-5 text-emerald-600 mx-auto group-hover:scale-110 transition-transform" />
            <p className="font-bold text-xs text-slate-900">Digital Memory Twin</p>
            <p className="text-[10px] text-slate-500">{stats.confirmedMemories || 0} timeline events</p>
          </Link>

          <Link
            to={`/patients/${patient._id}/companion`}
            className="p-4 bg-slate-50 hover:bg-indigo-50/50 border border-slate-200 hover:border-indigo-200 rounded-2xl transition text-center space-y-1 group"
          >
            <BotMessageSquare className="w-5 h-5 text-indigo-600 mx-auto group-hover:scale-110 transition-transform" />
            <p className="font-bold text-xs text-slate-900">AI Companion</p>
            <p className="text-[10px] text-slate-500">RAG Powered</p>
          </Link>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Medical & Cognitive Memory Notes */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-xs">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-teal-600" />
            Dementia Care &amp; Clinical Notes
          </h3>
          <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-100">
            {patient.medicalNotes || 'No specific clinical notes entered yet.'}
          </p>

          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 pt-2">
            <FileText className="w-4 h-4 text-indigo-600" />
            Personal Background &amp; Passions
          </h3>
          <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-100">
            {patient.additionalInfo || 'No additional personal background recorded.'}
          </p>
        </div>

        {/* Anchors: Important People & Places */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-6 shadow-xs">
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-4 h-4 text-indigo-600" />
              Core Memory People (Anchors)
            </h3>
            <div className="flex flex-wrap gap-2">
              {patient.importantPeople && patient.importantPeople.length > 0 ? (
                patient.importantPeople.map((p, i) => (
                  <span
                    key={i}
                    className="bg-indigo-50 text-indigo-800 text-xs font-bold px-3 py-1.5 rounded-xl border border-indigo-100"
                  >
                    {p}
                  </span>
                ))
              ) : (
                <p className="text-xs text-slate-400">None specified.</p>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-rose-500" />
              Significant Geographic Places
            </h3>
            <div className="flex flex-wrap gap-2">
              {patient.importantPlaces && patient.importantPlaces.length > 0 ? (
                patient.importantPlaces.map((pl, i) => (
                  <span
                    key={i}
                    className="bg-rose-50 text-rose-800 text-xs font-bold px-3 py-1.5 rounded-xl border border-rose-100"
                  >
                    {pl}
                  </span>
                ))
              ) : (
                <p className="text-xs text-slate-400">None specified.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <PatientModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleUpdate}
        patientToEdit={patient}
      />
    </div>
  );
};

export default PatientDetailPage;
