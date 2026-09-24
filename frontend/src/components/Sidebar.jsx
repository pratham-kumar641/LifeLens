import React from 'react';
import { NavLink, useParams, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UploadCloud,
  Layers,
  History,
  BotMessageSquare,
  Search,
  UserCheck,
  Sparkles,
  FolderHeart
} from 'lucide-react';

const Sidebar = ({ currentPatient }) => {
  const { id: paramId } = useParams();
  const location = useLocation();

  const activePatientId = currentPatient?._id || paramId;

  return (
    <aside className="w-64 bg-white border-r border-slate-200 min-h-[calc(100vh-4rem)] flex flex-col justify-between p-4 hidden md:flex">
      <div className="space-y-6">
        {/* Core Navigation */}
        <div>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-2">
            Caregiver Management
          </p>
          <nav className="space-y-1">
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive && location.pathname === '/dashboard'
                    ? 'bg-teal-50 text-teal-800 font-semibold shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <LayoutDashboard className="w-4 h-4 text-teal-600" />
              Dashboard
            </NavLink>

            <NavLink
              to="/patients"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive && location.pathname === '/patients'
                    ? 'bg-teal-50 text-teal-800 font-semibold shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <Users className="w-4 h-4 text-indigo-600" />
              Patient Profiles
            </NavLink>
          </nav>
        </div>

        {/* Patient-Specific Memory Engine */}
        {activePatientId && (
          <div className="pt-2 border-t border-slate-100">
            <div className="px-3 mb-2 flex items-center justify-between">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Memory Twin Engine
              </p>
              {currentPatient && (
                <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-semibold truncate max-w-[90px]">
                  {currentPatient.name.split(' ')[0]}
                </span>
              )}
            </div>

            <nav className="space-y-1">
              <NavLink
                to={`/patients/${activePatientId}`}
                end
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-teal-50 text-teal-800 font-semibold shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                <UserCheck className="w-4 h-4 text-slate-600" />
                Profile Overview
              </NavLink>

              <NavLink
                to={`/patients/${activePatientId}/upload`}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-teal-50 text-teal-800 font-semibold shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                <UploadCloud className="w-4 h-4 text-sky-600" />
                Upload Media
              </NavLink>

              <NavLink
                to={`/patients/${activePatientId}/memories`}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-teal-50 text-teal-800 font-semibold shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                <Layers className="w-4 h-4 text-amber-600" />
                Memory Builder
              </NavLink>

              <NavLink
                to={`/patients/${activePatientId}/timeline`}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-teal-50 text-teal-800 font-semibold shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                <History className="w-4 h-4 text-emerald-600" />
                Digital Memory Twin
              </NavLink>

              <NavLink
                to={`/patients/${activePatientId}/companion`}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-900 font-semibold shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                <BotMessageSquare className="w-4 h-4 text-indigo-600" />
                <span className="flex-1">AI Companion</span>
                <span className="bg-indigo-100 text-indigo-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  RAG
                </span>
              </NavLink>
            </nav>
          </div>
        )}
      </div>

      {/* Dementia Healthcare Note / Trust Footer */}
      <div className="bg-gradient-to-br from-slate-50 to-teal-50/50 p-3.5 rounded-2xl border border-teal-100 text-xs text-slate-600 space-y-1">
        <div className="flex items-center gap-1.5 font-bold text-teal-900">
          <Sparkles className="w-3.5 h-3.5 text-teal-600" />
          <span>Caregiver Safety</span>
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed">
          Confirmed memories feed the AI companion with zero hallucination guarantee.
        </p>
      </div>
    </aside>
  );
};

export default Sidebar;
