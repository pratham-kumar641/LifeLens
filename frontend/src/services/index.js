import api from './api';
export { authService } from './authService';
export { patientService } from './patientService';
export { uploadService } from './uploadService';

export const aiService = {
  getAiStatus: async () => {
    const res = await api.get('/ai/status');
    return res.data;
  },
  processMediaFile: async (mediaFileId) => {
    const res = await api.post(`/ai/${mediaFileId}/process`);
    return res.data;
  },
  processAllForPatient: async (patientId) => {
    const res = await api.post(`/ai/patient/${patientId}/process-all`);
    return res.data;
  }
};

export const memoryService = {
  getMemories: async (patientId, params = {}) => {
    const res = await api.get(`/memories/${patientId}`, { params });
    return res.data;
  },
  getMemoryById: async (id) => {
    const res = await api.get(`/memories/detail/${id}`);
    return res.data;
  },
  updateMemory: async (id, data) => {
    const res = await api.put(`/memories/${id}`, data);
    return res.data;
  },
  confirmMemory: async (id) => {
    const res = await api.post(`/memories/${id}/confirm`);
    return res.data;
  },
  deleteMemory: async (id) => {
    const res = await api.delete(`/memories/${id}`);
    return res.data;
  },
  searchMemories: async (patientId, query, category, onlyConfirmed = false) => {
    const res = await api.get(`/memories/${patientId}/search`, {
      params: { q: query, category, onlyConfirmed }
    });
    return res.data;
  }
};

export const timelineService = {
  getTimeline: async (patientId, includeUnreviewed = false) => {
    const res = await api.get(`/timeline/${patientId}`, {
      params: { includeUnreviewed }
    });
    return res.data;
  }
};

export const chatService = {
  queryCompanion: async (patientId, question, sender = 'patient', language = 'en') => {
    const res = await api.post(`/chat/${patientId}`, { question, sender, language });
    return res.data;
  },
  getChatHistory: async (patientId) => {
    const res = await api.get(`/chat/${patientId}/history`);
    return res.data;
  },
  clearChatHistory: async (patientId) => {
    const res = await api.delete(`/chat/${patientId}/history`);
    return res.data;
  }
};

export const statsService = {
  getDashboardStats: async () => {
    const res = await api.get('/stats/dashboard');
    return res.data;
  },
  runSeed: async () => {
    const res = await api.post('/seed/run');
    return res.data;
  }
};
