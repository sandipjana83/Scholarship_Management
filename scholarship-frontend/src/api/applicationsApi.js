import axiosClient from './axiosClient';

const toList = (res) => (Array.isArray(res) ? res : res?.results ?? []);

export const applicationsApi = {
  list: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, v]) => v !== '' && v !== null && v !== undefined && v !== 'ALL'
      )
    );
    const response = await axiosClient.get('/applications/', { params: cleanParams });
    return toList(response.data ?? response);
  },

  getById: async (applicationId) => {
    const response = await axiosClient.get(`/applications/${applicationId}/`);
    return response.data ?? response;
  },

  // Creates a new DRAFT or updates an existing DRAFT for the same scheme
  saveDraft: async (payload) => {
    const body = {
      scheme: payload.scheme ?? payload.scheme_id,
      scheme_specific_data: payload.scheme_specific_data ?? payload.form_data ?? {},
    };
    const response = await axiosClient.post('/applications/', body);
    return response.data ?? response;
  },

  // Final submission (called from DocumentUploadPage after mandatory docs are uploaded)
  submit: async (applicationId) => {
    const response = await axiosClient.post(`/applications/${applicationId}/submit/`);
    return response.data ?? response;
  },
  
  sendReportEmail: async (applicationId) => {
    const response = await axiosClient.post(`/applications/${applicationId}/send-report/`);
    return response.data ?? response;
  },

  deleteApplication: async (applicationId) => {
    const response = await axiosClient.delete(`/applications/${applicationId}/`);
    return response.data ?? response;
  },
};