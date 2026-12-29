import axiosClient from './axiosClient';

export const studentApi = {
  getProfile: async () => {
    const response = await axiosClient.get('/students/me/profile/');
    return response.data ?? response;
  },

  updateProfile: async (payload) => {
    const response = await axiosClient.patch('/students/me/profile/', payload);
    return response.data ?? response;
  },
};