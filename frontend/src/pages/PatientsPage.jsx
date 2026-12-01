import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Plus,
  UserCheck,
  Calendar,
  Layers,
  History,
  BotMessageSquare,
  UploadCloud,
  ChevronRight,
  Shield,
  KeyRound,
  Edit,
  Trash2
} from 'lucide-react';
import { patientService } from '../services';
import PatientModal from '../components/PatientModal';
import { LoadingSpinner, EmptyState } from '../components/LoadingState';

const PatientsPage = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [patientToEdit, setPatientToEdit] = useState(null);

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const res = await patientService.getPatients();
      setPatients(res.patients || []);
    } catch (err) {
      console.error('Failed to load patients:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const handleSavePatient = async (payload, existingId) => {
    if (existingId) {
      await patientService.updatePatient(existingId, payload);
    } else {
      await patientService.createPatient(payload);
    }
    fetchPatients();
  };

  const handleDeletePatient = async (patient) => {
    if (window.confirm(`Delete ${patient.name}'s profile and all associated memories?`)) {
      try {
        await patientService.deletePatient(patient._id);
        fetchPatients();
      } catch (err) {
        alert('Failed to delete patient: ' + err.message);
      }
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading patient profiles..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Dementia Patient Profiles
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Personalized memory twin environments and autobiographical timelines
          </p>
        </div>

        <button
          onClick={() => {
            setPatientToEdit(null);
            setIsModalOpen(true);
          }}
          className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Patient</span>
        </button>
      </div>

      {patients.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No patient profiles registered"
          description="Create your first patient profile to begin correlating and reconstructing their life memories."
          actionLabel="Create Patient"
          onAction={() => {
            setPatientToEdit(null);
            setIsModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {patients.map((patient) => {
            const stats = patient.stats || {};
            const birthYear = patient.dateOfBirth ? new Date(patient.dateOfBirth).getFullYear() : '1955';

            return (
              <div
                key={patient._id}
                className="bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-md transition duration-200 overflow-hidden flex flex-col justify-between"
              >
                <div className="p-6 space-y-4">
                  {/* Header info */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3.5">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-teal-500 to-indigo-600 p-0.5 shadow-md">
                        {patient.profilePhoto ? (
                          <img
                            src={patient.profilePhoto}
                            alt={patient.name}
                            className="w-full h-full object-cover rounded-2xl"
                          />
                        ) : (
                          <div className="w-full h-full bg-teal-50 text-teal-800 rounded-2xl flex items-center justify-center font-extrabold text-lg">
                            {patient.name.charAt(0)}
                          </div>
                        )}
                      </div>

                      <div>
                        <h3 className="font-extrabold text-base text-slate-900 leading-tight">
                          {patient.name}
                        </h3>
                        <p className="text-xs text-slate-500 font-medium">
                          {patient.relationship || 'Family'} &bull; Born {birthYear}
                        </p>
                        <span className="inline-block text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100 mt-1">
                          PIN: {patient.patientPin || '1234'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Medical Notes preview */}
                  {patient.medicalNotes && (
                    <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 line-clamp-2 leading-relaxed">
                      {patient.medicalNotes}
                    </p>
                  )}

                  {/* Metrics */}
                  <div className="grid grid-cols-2 gap-2 text-center text-xs pt-2">
                    <div className="bg-teal-50/60 p-2.5 rounded-xl border border-teal-100">
                      <p className="font-extrabold text-teal-800 text-lg leading-none">
                        {stats.confirmedMemories || 0}
                      </p>
                      <p className="text-[10px] text-teal-600 font-bold mt-0.5 uppercase tracking-wide">
                        Twin Events
                      </p>
                    </div>

                    <div className="bg-indigo-50/60 p-2.5 rounded-xl border border-indigo-100">
                      <p className="font-extrabold text-indigo-800 text-lg leading-none">
                        {stats.totalFiles || 0}
                      </p>
                      <p className="text-[10px] text-indigo-600 font-bold mt-0.5 uppercase tracking-wide">
                        Media Assets
                      </p>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs font-bold">
                  <Link
                    to={`/patients/${patient._id}`}
                    className="text-slate-700 hover:text-slate-900 flex items-center gap-1"
                  >
                    <span>Overview</span>
                  </Link>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setPatientToEdit(patient);
                        setIsModalOpen(true);
                      }}
                      title="Edit patient"
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded-lg transition cursor-pointer"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeletePatient(patient)}
                      title="Delete patient"
                      className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <Link
                      to={`/patients/${patient._id}/timeline`}
                      className="text-teal-700 hover:text-teal-900 bg-teal-100/60 px-2.5 py-1 rounded-lg flex items-center gap-1"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>Twin</span>
                    </Link>

                    <Link
                      to={`/patients/${patient._id}/companion`}
                      className="text-indigo-700 hover:text-indigo-900 bg-indigo-100/60 px-2.5 py-1 rounded-lg flex items-center gap-1"
                    >
                      <BotMessageSquare className="w-3.5 h-3.5" />
                      <span>Chat</span>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PatientModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSavePatient}
        patientToEdit={patientToEdit}
      />
    </div>
  );
};

export default PatientsPage;
