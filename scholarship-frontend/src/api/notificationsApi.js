import axiosClient from './axiosClient';

const toList = (res) => (Array.isArray(res) ? res : res?.results ?? []);

export const notificationsApi = {
  list: async () => {
    const response = await axiosClient.get('/notifications/');
    return toList(response.data ?? response);
  },

  markAsRead: async (notificationId) => {
    const response = await axiosClient.patch(`/notifications/${notificationId}/read/`);
    return response.data ?? response;
  },
};