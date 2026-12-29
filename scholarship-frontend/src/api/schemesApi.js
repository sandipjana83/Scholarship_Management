import axiosClient from './axiosClient';

const toList = (res) => (Array.isArray(res) ? res : res?.results ?? []);

export const schemesApi = {
  list: async (params = {}) => {
    const response = await axiosClient.get('/schemes/', { params });
    return toList(response.data ?? response);
  },

  getById: async (schemeId) => {
    const response = await axiosClient.get(`/schemes/${schemeId}/`);
    return response.data ?? response;
  },

  create: async (payload) => {
    const response = await axiosClient.post('/schemes/', payload);
    return response.data ?? response;
  },

  update: async (schemeId, payload) => {
    const response = await axiosClient.patch(`/schemes/${schemeId}/`, payload);
    return response.data ?? response;
  },

  updateRules: async (schemeId, rules, requiredDocuments) => {
    const response = await axiosClient.put(`/schemes/${schemeId}/rules/`, {
      rules,
      required_documents: requiredDocuments,
    });
    return response.data ?? response;
  },

  toggleActive: async (schemeId, currentIsActive) => {
    const response = await axiosClient.patch(`/schemes/${schemeId}/`, {
      is_active: !currentIsActive,
    });
    return response.data ?? response;
  },
};