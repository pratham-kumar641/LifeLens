import React, { useState, useEffect } from 'react';
import { Outlet, useParams, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import DemoModeBanner from './DemoModeBanner';
import { patientService } from '../services';

const Layout = () => {
  const { id } = useParams();
  const location = useLocation();
  const [currentPatient, setCurrentPatient] = useState(null);

  useEffect(() => {
    const loadPatient = async () => {
      if (id) {
        try {
          const res = await patientService.getPatientById(id);
          setCurrentPatient(res.patient);
        } catch (e) {
          console.error('Failed to load patient in Layout:', e);
        }
      } else {
        setCurrentPatient(null);
      }
    };
    loadPatient();
  }, [id, location.pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/80">
      <DemoModeBanner />
      <Navbar />
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar currentPatient={currentPatient} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-full overflow-x-hidden">
          <Outlet context={{ currentPatient, setCurrentPatient }} />
        </main>
      </div>
    </div>
  );
};

export default Layout;
