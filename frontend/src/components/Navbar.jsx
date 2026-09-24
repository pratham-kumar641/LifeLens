import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { HeartHandshake, User, LogOut, Sparkles, Eye, ChevronDown, Activity, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { patientService, statsService } from '../services';

const Navbar = () => {
  const { user, logout, isPatientMode, patientModeData } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { id: paramPatientId } = useParams();

  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    const fetchPatients = async () => {
      if (user && !isPatientMode) {
        try {
          const res = await patientService.getPatients();
          setPatients(res.patients || []);
          if (paramPatientId) {
            setSelectedPatientId(paramPatientId);
          } else if (res.patients && res.patients.length > 0) {
            setSelectedPatientId(res.patients[0]._id);
          }
        } catch (e) {
          console.error('Failed to load patients for navbar:', e);
        }
      }
    };
    fetchPatients();
  }, [user, isPatientMode, paramPatientId]);

  const handlePatientChange = (e) => {
    const newId = e.target.value;
    setSelectedPatientId(newId);
    if (newId) {
      // If we are on a patient subpage, maintain subpage
      if (location.pathname.includes('/timeline')) {
        navigate(`/patients/${newId}/timeline`);
      } else if (location.pathname.includes('/companion')) {
        navigate(`/patients/${newId}/companion`);
      } else if (location.pathname.includes('/upload')) {
        navigate(`/patients/${newId}/upload`);
      } else if (location.pathname.includes('/memories')) {
        navigate(`/patients/${newId}/memories`);
      } else {
        navigate(`/patients/${newId}`);
      }
    }
  };

  const handleResetDemoData = async () => {
    if (window.confirm('Reset demo dataset with Raj Kumar and default memories?')) {
      setIsResetting(true);
      try {
        await statsService.runSeed();
        window.location.reload();
      } catch (err) {
        alert('Reset failed: ' + err.message);
      } finally {
        setIsResetting(false);
      }
    }
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo */}
          <div className="flex items-center space-x-3">
            <Link to="/dashboard" className="flex items-center space-x-2.5 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-600 to-indigo-600 flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
                <HeartHandshake className="w-6 h-6" />
              </div>
              <div>
                <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-teal-700 to-indigo-800 bg-clip-text text-transparent">
                  LifeLens
                </span>
                <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold tracking-wider uppercase text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                  Memory Twin
                </span>
              </div>
            </Link>
          </div>

          {/* Active Patient Switcher & Actions */}
          <div className="flex items-center space-x-3 sm:space-x-4">
            {!isPatientMode && patients.length > 0 && (
              <div className="hidden md:flex items-center space-x-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
                <User className="w-4 h-4 text-slate-500" />
                <span className="text-xs font-medium text-slate-500">Active Patient:</span>
                <select
                  value={selectedPatientId}
                  onChange={handlePatientChange}
                  className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
                >
                  {patients.map(p => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.relationship || 'Patient'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Quick Demo Reset */}
            <button
              onClick={handleResetDemoData}
              disabled={isResetting}
              title="Reset Demo Dataset (Raj Kumar)"
              className="text-xs text-slate-600 hover:text-indigo-600 bg-slate-100 hover:bg-indigo-50 border border-slate-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>

            {/* Switch to Patient View */}
            {selectedPatientId && (
              <Link
                to={`/patient-view/${selectedPatientId}`}
                className="bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition shadow-xs cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-teal-600" />
                <span className="hidden sm:inline">Patient Simple View</span>
              </Link>
            )}

            {/* User Profile / Logout */}
            <div className="flex items-center space-x-2 border-l border-slate-200 pl-3">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-slate-800">{user?.name || patientModeData?.name || 'Caregiver'}</p>
                <p className="text-[10px] text-slate-500 capitalize">{user?.role || 'Patient Mode'}</p>
              </div>

              <button
                onClick={logout}
                title="Logout"
                className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
