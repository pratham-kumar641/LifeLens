import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { statsService } from '../services';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [patientModeData, setPatientModeData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('lifelens_token');
      const storedUser = localStorage.getItem('lifelens_user');
      const storedPatientMode = localStorage.getItem('lifelens_patient_mode');

      if (storedPatientMode) {
        try {
          setPatientModeData(JSON.parse(storedPatientMode));
        } catch {
          localStorage.removeItem('lifelens_patient_mode');
        }
      }

      if (storedToken && storedUser) {
        try {
          setUser(JSON.parse(storedUser));
          // Verify token is still valid with backend
          const meRes = await authService.getMe();
          if (meRes?.user) {
            setUser(meRes.user);
            localStorage.setItem('lifelens_user', JSON.stringify(meRes.user));
          }
        } catch {
          localStorage.removeItem('lifelens_token');
          localStorage.removeItem('lifelens_user');
          setUser(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const data = await authService.login({ email, password });
      localStorage.setItem('lifelens_token', data.token);
      localStorage.setItem('lifelens_user', JSON.stringify(data.user));
      localStorage.removeItem('lifelens_patient_mode');
      setUser(data.user);
      setPatientModeData(null);
      return data;
    } catch (err) {
      throw err;
    }
  };

  const register = async (userData) => {
    const data = await authService.register(userData);
    localStorage.setItem('lifelens_token', data.token);
    localStorage.setItem('lifelens_user', JSON.stringify(data.user));
    localStorage.removeItem('lifelens_patient_mode');
    setUser(data.user);
    setPatientModeData(null);
    return data;
  };

  const quickDemoLogin = async () => {
    try {
      // First ensure database has seed data
      try {
        await statsService.runSeed();
      } catch (seedErr) {
        console.warn('Seed endpoint notice:', seedErr.message);
      }

      return await login('caregiver@lifelens.health', 'Lifelens123!');
    } catch (err) {
      throw err;
    }
  };

  const enterPatientPinMode = async (payloadOrPatientId, pin = '1234') => {
    const payload = typeof payloadOrPatientId === 'object'
      ? payloadOrPatientId
      : { patientId: payloadOrPatientId, pin };
    const data = await authService.patientPinLogin(payload);
    localStorage.setItem('lifelens_token', data.token);
    localStorage.setItem('lifelens_patient_mode', JSON.stringify(data.patient));
    localStorage.removeItem('lifelens_user');
    setUser(null);
    setPatientModeData(data.patient);
    return data;
  };

  const quickDemoPatientLogin = async (pin = '1234') => {
    try {
      await statsService.runSeed();
    } catch (seedErr) {
      console.warn('Seed endpoint notice:', seedErr.message);
    }
    return await enterPatientPinMode({ caregiverEmail: 'caregiver@lifelens.health', pin });
  };

  const logout = async () => {
    await authService.logout();
    localStorage.removeItem('lifelens_token');
    localStorage.removeItem('lifelens_user');
    localStorage.removeItem('lifelens_patient_mode');
    setUser(null);
    setPatientModeData(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      patientModeData,
      loading,
      login,
      register,
      quickDemoLogin,
      quickDemoPatientLogin,
      enterPatientPinMode,
      logout,
      isAuthenticated: !!user || !!patientModeData,
      isPatientMode: !!patientModeData
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
