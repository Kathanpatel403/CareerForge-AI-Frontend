import api from './client';

export const login = async (data: any) => {
  const response = await api.post('/auth/login', data);
  return response.data;
};

export const signup = async (data: any) => {
  const response = await api.post('/auth/signup', data);
  return response.data;
};

export const forgotPassword = async (data: any) => {
  const response = await api.post('/auth/forgot-password', data);
  return response.data;
};

export const resetPassword = async (data: any) => {
  const response = await api.post('/auth/reset-password', data);
  return response.data;
};

export const getProfile = async () => {
  const response = await api.get('/auth/profile');
  return response.data;
};

export const updateProfile = async (formData: FormData) => {
  const response = await api.post('/auth/update-profile', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const changePassword = async (data: any) => {
  const response = await api.post('/auth/change-password', data);
  return response.data;
};
