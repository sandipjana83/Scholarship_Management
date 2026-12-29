import axiosClient from './axiosClient';

const toList = (res) => (Array.isArray(res) ? res : res?.results ?? []);

export const scrutinyApi = {
  // POST /api/v1/verification/documents/<document_id>/verify/
  verifyDocument: async (documentId, payload) => {
    const response = await axiosClient.post(
      `/verification/documents/${documentId}/verify/`,
      payload
    );
    return response.data ?? response;
  },

  // POST /api/v1/verification/applications/<application_id>/decision/
  submitApplicationDecision: async (applicationId, payload) => {
    const response = await axiosClient.post(
      `/verification/applications/${applicationId}/decision/`,
      payload
    );
    return response.data ?? response;
  },

  // GET /api/v1/verification/deficiencies/
  listDeficiencies: async (params = {}) => {
    const response = await axiosClient.get('/verification/deficiencies/', { params });
    return toList(response.data ?? response);
  },

  // POST /api/v1/verification/deficiencies/
  createDeficiency: async (payload) => {
    const response = await axiosClient.post('/verification/deficiencies/', payload);
    return response.data ?? response;
  },

  // POST /api/v1/verification/deficiencies/<id>/resubmit/
  respondToDeficiency: async (deficiencyId, payload) => {
    let body = payload;
    if (!(payload instanceof FormData)) {
      body = new FormData();
      Object.entries(payload || {}).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          body.append(key, value);
        }
      });
    }

    const response = await axiosClient.post(
      `/verification/deficiencies/${deficiencyId}/resubmit/`,
      body
    );
    return response.data ?? response;
  },

  // POST /api/v1/verification/deficiencies/<id>/resolve/
  resolveDeficiency: async (deficiencyId) => {
    const response = await axiosClient.post(
      `/verification/deficiencies/${deficiencyId}/resolve/`
    );
    return response.data ?? response;
  },
};