import axiosClient from './axiosClient';

export const authApi = {
  login: async (credentials) => {
    const response = await axiosClient.post('/auth/login/', credentials);
    const data = response.data ?? response;

    // Guard in case the backend doesn't include `user` in the login response
    if (!data?.user && data?.access) {
      const meResponse = await axiosClient.get('/auth/me/', {
        headers: { Authorization: `Bearer ${data.access}` },
      });
      return {
        ...data,
        user: meResponse.data ?? meResponse,
      };
    }

    return data;
  },

  registerStudent: async (payload) => {
    const response = await axiosClient.post('/auth/register/', payload);
    const data = response.data ?? response;

    if (!data?.user && data?.access) {
      const meResponse = await axiosClient.get('/auth/me/', {
        headers: { Authorization: `Bearer ${data.access}` },
      });
      return {
        ...data,
        user: meResponse.data ?? meResponse,
      };
    }

    return data;
  },

  getCurrentUser: async () => {
    const response = await axiosClient.get('/auth/me/');
    return response.data ?? response;
  },

  changePassword: async ({ current_password, new_password, confirm_password }) => {
    const response = await axiosClient.post('/auth/change-password/', {
      current_password,
      new_password,
      confirm_password,
    });
    return response.data ?? response;
  },
  
  logout: async (refreshToken) => {
    const response = await axiosClient.post('/auth/logout/', {
      refresh: refreshToken,
    });
    return response.data ?? response;
  },

  requestPasswordReset: async (email, portal = 'student') => {
    const response = await axiosClient.post('/auth/password-reset/', { email, portal });
    return response.data ?? response;
  },

  confirmPasswordReset: async ({ uid, token, new_password, confirm_password }) => {
    const response = await axiosClient.post('/auth/password-reset-confirm/', {
      uid,
      token,
      new_password,
      confirm_password,
    });
    return response.data ?? response;
  },
};