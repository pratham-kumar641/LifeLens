import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import { LoadingSpinner } from './components/LoadingState';

// Pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import PatientsPage from './pages/PatientsPage';
import PatientDetailPage from './pages/PatientDetailPage';
import UploadMemoryPage from './pages/UploadMemoryPage';
import MemoriesPage from './pages/MemoriesPage';
import TimelinePage from './pages/TimelinePage';
import AICompanionPage from './pages/AICompanionPage';
import PatientViewPage from './pages/PatientViewPage';

// Protected Caregiver Route Guard (blocks patient_mode sessions from caregiver portal)
const ProtectedRoute = ({ children }) => {
  const { user, patientModeData, isPatientMode, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <LoadingSpinner message="Authenticating LifeLens session..." />
      </div>
    );
  }

  if (isPatientMode && patientModeData) {
    return <Navigate to={`/patient-view/${patientModeData.id || patientModeData._id}`} replace />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Patient View Route Guard (requires either caregiver session or matching patient_mode session)
const PatientRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-amber-50/40">
        <LoadingSpinner message="Opening your memories..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

function AppRoutes() {
  return (
    <Routes>
      {/* Public / Auth Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Patient Direct Simplified View (Accessible with PIN or Caregiver Preview) */}
      <Route
        path="/patient-view/:id"
        element={
          <PatientRoute>
            <PatientViewPage />
          </PatientRoute>
        }
      />

      {/* Protected Caregiver App */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="patients" element={<PatientsPage />} />
        <Route path="patients/:id" element={<PatientDetailPage />} />
        <Route path="patients/:id/upload" element={<UploadMemoryPage />} />
        <Route path="patients/:id/memories" element={<MemoriesPage />} />
        <Route path="patients/:id/timeline" element={<TimelinePage />} />
        <Route path="patients/:id/companion" element={<AICompanionPage />} />
      </Route>

      {/* Catch-all fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}
