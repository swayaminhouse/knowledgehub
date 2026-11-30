import api from './api';

export const authService = {
  async register(name, email, password) {
    const res = await api.post('/auth/register', {
      name,
      email,
      password,
    });

    return res.data;
  },

  async registerAdmin(name, email, password, adminKey) {
    const res = await api.post('/auth/register-admin', {
      name,
      email,
      password,
      adminKey,
    });

    return res.data;
  },

  async login(email, password) {
    const res = await api.post('/auth/login', {
      email,
      password,
    });

    return res.data;
  },

  async logout() {
    const res = await api.post('/auth/logout');
    return res.data;
  },

  async refreshToken() {
    const res = await api.post('/auth/refresh');
    return res.data;
  },

  async getMe() {
    const res = await api.get('/auth/me');
    return res.data;
  },

  async changePassword(currentPassword, newPassword) {
    const res = await api.patch('/auth/change-password', {
      currentPassword,
      newPassword,
    });

    return res.data;
  },
};