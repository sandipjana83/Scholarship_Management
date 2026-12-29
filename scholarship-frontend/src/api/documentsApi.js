import axiosClient from './axiosClient';

const toList = (res) => (Array.isArray(res) ? res : res?.results ?? []);

export const documentsApi = {
  list: async (applicationId = null) => {
    const params = applicationId ? { application_id: applicationId } : {};
    const response = await axiosClient.get('/documents/', { params });
    return toList(response.data ?? response);
  },

  upload: async ({ application_id, requirement_id, file }) => {
    const formData = new FormData();
    formData.append('application', application_id);
    formData.append('requirement', requirement_id);
    formData.append('file', file);

    const response = await axiosClient.post('/documents/upload/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data ?? response;
  },

  getOcrResult: async (documentId) => {
    const response = await axiosClient.get(`/documents/${documentId}/ocr/`);
    return response.data ?? response;
  },

  triggerOcr: async (documentId) => {
    const response = await axiosClient.post(`/documents/${documentId}/ocr/trigger/`);
    return response.data ?? response;
  },
};