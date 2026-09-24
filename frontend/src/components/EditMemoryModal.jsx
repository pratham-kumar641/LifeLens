import React, { useState, useEffect } from 'react';
import { X, Save, CheckCircle2, Calendar, MapPin, Users, Tag, FileText } from 'lucide-react';

const categories = [
  'childhood',
  'education',
  'career',
  'marriage',
  'family',
  'travel',
  'achievements',
  'friends',
  'other'
];

const EditMemoryModal = ({ memory, onClose, onSave, onConfirmAndSave }) => {
  const [formData, setFormData] = useState({
    eventName: '',
    date: '',
    lifeStage: 'other',
    location: '',
    people: '',
    summary: '',
    confidenceScore: 0.90
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (memory) {
      setFormData({
        eventName: memory.eventName || '',
        date: memory.date || '',
        lifeStage: memory.lifeStage || 'other',
        location: memory.location || '',
        people: Array.isArray(memory.people) ? memory.people.join(', ') : (memory.people || ''),
        summary: memory.summary || '',
        confidenceScore: memory.confidenceScore || 0.90
      });
    }
  }, [memory]);

  const handleSubmit = async (e, shouldConfirm = false) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...formData,
        people: formData.people.split(',').map(p => p.trim()).filter(Boolean)
      };

      if (shouldConfirm && onConfirmAndSave) {
        await onConfirmAndSave(memory._id, payload);
      } else {
        await onSave(memory._id, payload);
      }
      onClose();
    } catch (err) {
      alert('Failed to save memory: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!memory) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Edit Reconstructed Memory
            </h3>
            <p className="text-xs text-slate-500">
              Refine AI-extracted narrative before adding to patient's Digital Memory Twin
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Event Title *
            </label>
            <input
              type="text"
              required
              value={formData.eventName}
              onChange={(e) => setFormData({ ...formData, eventName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm font-medium"
              placeholder="e.g., Wedding Ceremony with Sunita"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-teal-600" /> Approximate Date / Year *
              </label>
              <input
                type="text"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                placeholder="e.g., 1985-02-15 or 1985"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5 text-indigo-600" /> Life Stage Category
              </label>
              <select
                value={formData.lifeStage}
                onChange={(e) => setFormData({ ...formData, lifeStage: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm capitalize cursor-pointer"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-rose-500" /> Location
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                placeholder="e.g., Chandigarh, Sector 23"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-indigo-500" /> People Involved (comma-separated)
              </label>
              <input
                type="text"
                value={formData.people}
                onChange={(e) => setFormData({ ...formData, people: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                placeholder="e.g., Raj Kumar, Sunita Kumar, Anand"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-slate-600" /> Narrative Summary *
            </label>
            <textarea
              required
              rows={4}
              value={formData.summary}
              onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm leading-relaxed"
              placeholder="Detailed life story summary..."
            />
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={(e) => handleSubmit(e, false)}
                className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Save className="w-4 h-4 text-slate-600" />
                <span>Save Changes</span>
              </button>

              {!memory.caregiverReviewed && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={(e) => handleSubmit(e, true)}
                  className="px-4 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-bold rounded-xl transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm &amp; Publish to Twin</span>
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditMemoryModal;
