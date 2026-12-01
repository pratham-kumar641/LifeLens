import api from './api';

export const authService = {
  register: async (userData) => {
    const res = await api.post('/auth/register', userData);
    return res.data;
  },
  login: async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    return res.data;
  },
  patientPinLogin: async (payload) => {
    const body = typeof payload === 'object' ? payload : { patientId: payload, pin: arguments[1] };
    const res = await api.post('/auth/patient-pin-login', body);
    return res.data;
  },
  getMe: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  },
  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network failure on logout
    }
  }
};
