import axiosClient from './axiosClient';

export const selectionApi = {
  updateSelection: async (applicationId, { merit_score, final_status }) => {
    const response = await axiosClient.post(`/selection/${applicationId}/decide/`, {
      merit_score: Number(merit_score),
      final_status,
    });
    return response.data ?? response;
  },
};