import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HeartHandshake, Sparkles, KeyRound, ArrowRight, ShieldCheck, UserCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const [activeTab, setActiveTab] = useState('caregiver'); // 'caregiver' | 'patient_pin'
  const [email, setEmail] = useState('caregiver@lifelens.health');
  const [password, setPassword] = useState('Lifelens123!');
  const [patientLookup, setPatientLookup] = useState('caregiver@lifelens.health');
  const [pin, setPin] = useState('1234');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, quickDemoLogin, quickDemoPatientLogin, enterPatientPinMode } = useAuth();
  const navigate = useNavigate();

  const handleCaregiverLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handlePatientPinSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const trimmed = patientLookup.trim();
      const payload = trimmed.includes('@')
        ? { caregiverEmail: trimmed, pin }
        : { patientId: trimmed, pin };

      const data = await enterPatientPinMode(payload);
      const targetId = data?.patient?.id || data?.patient?._id;
      navigate(`/patient-view/${targetId}`);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Invalid Patient ID / Caregiver Email or PIN.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoPatient = async () => {
    setError('');
    setLoading(true);
    try {
      const data = await quickDemoPatientLogin('1234');
      const targetId = data?.patient?.id || data?.patient?._id;
      navigate(`/patient-view/${targetId}`);
    } catch (err) {
      setError('Demo patient login failed: ' + (err.response?.data?.error?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async () => {
    setError('');
    setLoading(true);
    try {
      await quickDemoLogin();
      navigate('/dashboard');
    } catch (err) {
      setError('Quick demo login failed: ' + (err.response?.data?.error?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-teal-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 px-4 text-white">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-3">
        <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-teal-400 to-indigo-500 mx-auto flex items-center justify-center text-slate-950 shadow-2xl shadow-teal-500/20">
          <HeartHandshake className="w-10 h-10 text-white" />
        </div>
        <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-teal-200 via-white to-indigo-200 bg-clip-text text-transparent">
          LifeLens
        </h2>
        <p className="text-xs text-slate-300 font-medium">
          An Intelligent Digital Memory Twin for Dementia &amp; Alzheimer's Care
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white/95 backdrop-blur-md py-8 px-6 sm:px-10 rounded-3xl shadow-2xl border border-white/20 text-slate-900 space-y-6">
          {/* Role Tabs */}
          <div className="flex bg-slate-100 p-1 rounded-2xl">
            <button
              onClick={() => setActiveTab('caregiver')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'caregiver'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              Caregiver Portal
            </button>
            <button
              onClick={() => setActiveTab('patient_pin')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'patient_pin'
                  ? 'bg-white text-indigo-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              Patient PIN Access
            </button>
          </div>

          {/* Quick Demo Access One-Click Button */}
          <div className="bg-gradient-to-r from-teal-50 to-indigo-50 p-4 rounded-2xl border border-teal-200/80 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-teal-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-teal-600" />
                Instant Prototype Demo
              </span>
              <span className="text-[10px] font-bold bg-teal-200/70 text-teal-900 px-2 py-0.5 rounded-full">
                Zero Config
              </span>
            </div>
            <p className="text-[11px] text-slate-600 leading-snug">
              Pre-loaded with patient <strong>Raj Kumar</strong> &amp; multi-source memory events.
            </p>
            <button
              type="button"
              onClick={handleQuickDemo}
              disabled={loading}
              className="w-full mt-1 bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-700 hover:to-indigo-700 text-white font-extrabold py-2 px-4 rounded-xl text-xs shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>{loading ? 'Initializing Demo...' : 'Enter Live Demo as Caregiver'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {activeTab === 'caregiver' ? (
            <form onSubmit={handleCaregiverLogin} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                  placeholder="caregiver@lifelens.health"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                  placeholder="••••••••"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {loading ? 'Signing in...' : 'Sign In as Caregiver'}
              </button>

              <div className="text-center pt-2">
                <span className="text-slate-500 text-xs">Don't have an account? </span>
                <Link to="/register" className="text-teal-700 font-bold hover:underline">
                  Register Caregiver
                </Link>
              </div>
            </form>
          ) : (
            <form onSubmit={handlePatientPinSubmit} className="space-y-4 text-xs">
              <p className="text-slate-600 text-xs leading-relaxed">
                Patients can access their personal Digital Memory Twin using their Caregiver&apos;s Email (or Patient ID) and 4-digit PIN.
              </p>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Caregiver Email or Patient ID *</label>
                <input
                  type="text"
                  required
                  value={patientLookup}
                  onChange={(e) => setPatientLookup(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                  placeholder="caregiver@lifelens.health or Patient ID"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">4-Digit Patient PIN *</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  className="w-full text-center tracking-widest text-2xl font-mono font-bold px-3.5 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="1234"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-700 hover:bg-indigo-800 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                {loading ? 'Verifying PIN...' : 'Access My Memories'}
              </button>

              <button
                type="button"
                onClick={handleDemoPatient}
                disabled={loading}
                className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold py-2 px-4 rounded-xl text-xs transition cursor-pointer"
              >
                Demo Patient Access (Raj Kumar • PIN: 1234)
              </button>

              <p className="text-[11px] text-slate-400 text-center pt-1">
                Face Recognition login is planned for a future release; caregiver-assisted PIN access is active.
              </p>
            </form>
          )}
        </div>

        {/* Security / Privacy Trust Pill */}
        <div className="mt-6 text-center text-slate-400 text-xs flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-teal-400" />
          <span>HIPAA-aligned &bull; End-to-end memory encryption &bull; Zero external leakage</span>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
