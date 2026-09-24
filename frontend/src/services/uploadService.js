import api from './api';

export const uploadService = {
  uploadFiles: async (patientId, formData, onUploadProgress) => {
    const res = await api.post(`/uploads/${patientId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      onUploadProgress
    });
    return res.data;
  },
  getPatientFiles: async (patientId) => {
    const res = await api.get(`/uploads/${patientId}/files`);
    return res.data;
  }
};
