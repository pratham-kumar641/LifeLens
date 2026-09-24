import React, { useState, useEffect } from 'react';
import { X, Save, User, Calendar, Heart, Shield, MapPin, Users, FileText, KeyRound } from 'lucide-react';

const PatientModal = ({ isOpen, onClose, onSave, patientToEdit }) => {
  const [formData, setFormData] = useState({
    name: '',
    dateOfBirth: '',
    gender: 'Male',
    relationship: 'Father',
    profilePhoto: '',
    medicalNotes: '',
    importantPeople: '',
    importantPlaces: '',
    additionalInfo: '',
    patientPin: '1234'
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (patientToEdit) {
      setFormData({
        name: patientToEdit.name || '',
        dateOfBirth: patientToEdit.dateOfBirth ? patientToEdit.dateOfBirth.split('T')[0] : '',
        gender: patientToEdit.gender || 'Male',
        relationship: patientToEdit.relationship || 'Father',
        profilePhoto: patientToEdit.profilePhoto || '',
        medicalNotes: patientToEdit.medicalNotes || '',
        importantPeople: Array.isArray(patientToEdit.importantPeople) ? patientToEdit.importantPeople.join(', ') : '',
        importantPlaces: Array.isArray(patientToEdit.importantPlaces) ? patientToEdit.importantPlaces.join(', ') : '',
        additionalInfo: patientToEdit.additionalInfo || '',
        patientPin: patientToEdit.patientPin || '1234'
      });
    } else {
      setFormData({
        name: '',
        dateOfBirth: '1955-06-12',
        gender: 'Male',
        relationship: 'Father',
        profilePhoto: '',
        medicalNotes: '',
        importantPeople: '',
        importantPlaces: '',
        additionalInfo: '',
        patientPin: '1234'
      });
    }
  }, [patientToEdit, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...formData,
        importantPeople: formData.importantPeople.split(',').map(s => s.trim()).filter(Boolean),
        importantPlaces: formData.importantPlaces.split(',').map(s => s.trim()).filter(Boolean)
      };
      await onSave(payload, patientToEdit?._id);
      onClose();
    } catch (err) {
      alert('Failed to save patient profile: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {patientToEdit ? 'Edit Patient Profile' : 'Create New Patient Profile'}
              </h3>
              <p className="text-xs text-slate-500">
                LifeLens memory twin configuration for dementia care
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

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm font-semibold"
                placeholder="e.g., Raj Kumar"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-teal-600" /> Date of Birth *
              </label>
              <input
                type="date"
                required
                value={formData.dateOfBirth}
                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Gender</label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm cursor-pointer"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Heart className="w-3.5 h-3.5 text-rose-500" /> Relationship
              </label>
              <input
                type="text"
                value={formData.relationship}
                onChange={(e) => setFormData({ ...formData, relationship: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                placeholder="e.g., Father, Mother, Spouse"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5 text-amber-500" /> Simple Patient PIN
              </label>
              <input
                type="text"
                maxLength={4}
                value={formData.patientPin}
                onChange={(e) => setFormData({ ...formData, patientPin: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm font-mono text-center tracking-widest font-bold"
                placeholder="1234"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Profile Photo URL (Optional)
            </label>
            <input
              type="url"
              value={formData.profilePhoto}
              onChange={(e) => setFormData({ ...formData, profilePhoto: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
              placeholder="https://images.unsplash.com/..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-indigo-500" /> Important People (comma-separated)
              </label>
              <input
                type="text"
                value={formData.importantPeople}
                onChange={(e) => setFormData({ ...formData, importantPeople: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                placeholder="Sunita (Wife), Rahul (Son), Anand (Friend)"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-rose-500" /> Important Places (comma-separated)
              </label>
              <input
                type="text"
                value={formData.importantPlaces}
                onChange={(e) => setFormData({ ...formData, importantPlaces: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                placeholder="Chandigarh, Sector 17, Shimla"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-teal-600" /> Dementia Care / Medical Notes
            </label>
            <textarea
              rows={2}
              value={formData.medicalNotes}
              onChange={(e) => setFormData({ ...formData, medicalNotes: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
              placeholder="e.g., Mild Alzheimer's diagnosed in 2023. Positive emotional response to wedding photos and classical music."
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-slate-600" /> Additional Background Information
            </label>
            <textarea
              rows={2}
              value={formData.additionalInfo}
              onChange={(e) => setFormData({ ...formData, additionalInfo: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
              placeholder="e.g., Retired Superintending Engineer at PSEB. Loves evening walks in Rose Garden."
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-sm transition flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{patientToEdit ? 'Save Changes' : 'Create Patient Profile'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PatientModal;
