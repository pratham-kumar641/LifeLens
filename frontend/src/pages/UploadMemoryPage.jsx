import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  Volume2,
  Video,
  Sparkles,
  Layers,
  CheckCircle2,
  Calendar,
  MapPin,
  Users,
  Tag,
  ArrowRight,
  Loader2,
  AlertCircle,
  Eye
} from 'lucide-react';
import { uploadService } from '../services';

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

const UploadMemoryPage = () => {
  const { id: patientId } = useParams();
  const navigate = useNavigate();

  const [files, setFiles] = useState([]);
  const [title, setTitle] = useState('');
  const [approxDate, setApproxDate] = useState('');
  const [location, setLocation] = useState('');
  const [people, setPeople] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('marriage');
  const [autoProcess, setAutoProcess] = useState(true);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [pipelineResults, setPipelineResults] = useState(null);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      setFiles(Array.from(e.target.files));
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (files.length === 0) {
      setError('Please select at least one media file.');
      return;
    }

    setError('');
    setUploading(true);
    setUploadProgress(15);
    setPipelineResults(null);

    const formData = new FormData();
    files.forEach((f) => formData.append('files', f));
    formData.append('title', title);
    formData.append('approxDate', approxDate);
    formData.append('location', location);
    formData.append('people', people);
    formData.append('description', description);
    formData.append('category', category);
    formData.append('autoProcess', autoProcess.toString());

    try {
      const res = await uploadService.uploadFiles(patientId, formData, (progressEvent) => {
        const percentCompleted = Math.round((progressEvent.loaded * 80) / progressEvent.total);
        setUploadProgress(percentCompleted);
      });

      setUploadProgress(100);
      setPipelineResults(res);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Upload & processing failed: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Multimedia Memory Ingestion &amp; AI Pipeline
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Upload photographs, documents, audio recordings, or videos. The 4-Stage AI Pipeline extracts evidence and correlates them into unified life memories.
        </p>
      </div>

      {/* 4-Stage Pipeline Visualizer */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-teal-600" />
          LifeLens 4-Stage Memory Pipeline
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
            <span className="text-[10px] font-bold text-sky-700 bg-sky-100 px-2 py-0.5 rounded-full">
              Stage 1
            </span>
            <p className="font-bold text-slate-800">Media Upload</p>
            <p className="text-[11px] text-slate-500">Image, Audio, Video, or Document asset storage</p>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
            <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-full">
              Stage 2
            </span>
            <p className="font-bold text-slate-800">AI Extraction</p>
            <p className="text-[11px] text-slate-500">Vision AI, Whisper STT, or PaddleOCR</p>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
            <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">
              Stage 3
            </span>
            <p className="font-bold text-slate-800">LLM Structuring</p>
            <p className="text-[11px] text-slate-500">JSON extraction (Date, People, Location, Summary)</p>
          </div>

          <div className="p-3.5 bg-teal-50 rounded-2xl border border-teal-200 space-y-1">
            <span className="text-[10px] font-bold text-teal-800 bg-teal-200 px-2 py-0.5 rounded-full">
              Stage 4
            </span>
            <p className="font-bold text-teal-950">Memory Builder</p>
            <p className="text-[11px] text-teal-700">Multi-source correlation &amp; unified event fusion</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-4 rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Upload Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-xs text-xs">
        {/* Drag & Drop Area */}
        <div
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className="border-2 border-dashed border-slate-300 hover:border-teal-500 rounded-3xl p-8 text-center bg-slate-50/50 hover:bg-teal-50/20 transition cursor-pointer relative"
        >
          <input
            type="file"
            multiple
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            accept="image/*,audio/*,video/*,.pdf,.doc,.docx,.txt"
          />

          <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto mb-3 shadow-xs">
            <UploadCloud className="w-7 h-7" />
          </div>

          <h3 className="font-bold text-sm text-slate-800">
            Drag and drop multimedia memory files here, or browse
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Supports Photographs (JPG, PNG, WebP), Audio Recollections (MP3, WAV), Documents (PDF), and Videos (MP4)
          </p>

          {files.length > 0 && (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {files.map((f, idx) => (
                <span
                  key={idx}
                  className="bg-white px-3 py-1.5 rounded-xl border border-slate-200 text-slate-800 font-bold text-xs shadow-2xs"
                >
                  {f.name} ({(f.size / 1024).toFixed(1)} KB)
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Metadata Inputs */}
        <div className="space-y-4 pt-2">
          <h4 className="font-bold text-slate-800 text-sm border-b border-slate-100 pb-2">
            Optional Context &amp; Memory Clues
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Memory Title / Clue
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                placeholder="e.g., Wedding in Chandigarh or School Days"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5 text-indigo-600" /> Life Stage Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-teal-600" /> Approximate Date / Year
              </label>
              <input
                type="text"
                value={approxDate}
                onChange={(e) => setApproxDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                placeholder="e.g., 1985-02-15 or 1985"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-rose-500" /> Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                placeholder="e.g., Sector 23, Chandigarh"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-indigo-500" /> People Involved (comma-separated)
              </label>
              <input
                type="text"
                value={people}
                onChange={(e) => setPeople(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                placeholder="e.g., Raj Kumar, Sunita Kumar"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-slate-500" /> Caregiver Description / Notes
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
              placeholder="e.g., Audio note from Sunita recounting the sunny morning at the marriage registrar office..."
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="autoProcess"
              checked={autoProcess}
              onChange={(e) => setAutoProcess(e.target.checked)}
              className="rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
            />
            <label htmlFor="autoProcess" className="font-bold text-slate-700 cursor-pointer">
              Automatically trigger AI Pipeline &amp; Memory Builder fusion immediately
            </label>
          </div>
        </div>

        {/* Submit & Progress */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          {uploading ? (
            <div className="w-full sm:w-1/2 space-y-1.5">
              <div className="flex justify-between text-xs font-bold text-slate-600">
                <span>Executing AI Pipeline...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-teal-500 to-indigo-600 h-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-400">
              Files are processed securely and added to the memory twin queue.
            </div>
          )}

          <button
            type="submit"
            disabled={uploading || files.length === 0}
            className="w-full sm:w-auto bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-700 hover:to-indigo-700 text-white font-extrabold px-6 py-3 rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing Pipeline...</span>
              </>
            ) : (
              <>
                <UploadCloud className="w-4 h-4" />
                <span>Upload &amp; Build Memory</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Live Pipeline Results Feedback */}
      {pipelineResults && (
        <div className="bg-white rounded-3xl border border-teal-200 p-6 sm:p-8 space-y-6 shadow-md animate-in fade-in duration-300">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  AI Pipeline Successfully Executed!
                </h3>
                <p className="text-xs text-slate-500">
                  {pipelineResults.count} media asset{pipelineResults.count > 1 ? 's' : ''} ingested and structured.
                </p>
              </div>
            </div>

            <Link
              to={`/patients/${patientId}/memories`}
              className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition flex items-center gap-1.5 shadow-sm"
            >
              <span>Review Memories Queue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Results Breakdown */}
          {pipelineResults.processResults && pipelineResults.processResults.length > 0 && (
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Stage 4 Memory Builder Fusion Summary
              </h4>

              <div className="space-y-3">
                {pipelineResults.processResults.map((proc, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-700 uppercase bg-indigo-50 px-2 py-0.5 rounded-md">
                        {proc.stage4?.action === 'merged' ? 'Fused into Existing Event' : 'Created New Memory Event'}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {proc.stage4?.reason}
                      </span>
                    </div>

                    <p className="text-xs font-bold text-slate-900">
                      {proc.stage3?.eventName}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {proc.stage3?.summary}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default UploadMemoryPage;
