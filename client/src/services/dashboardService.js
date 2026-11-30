import api from './api';

export const dashboardService = {
  async getSummary() {
    const res = await api.get('/dashboard/summary');
    return res.data;
  },

  async getRecent() {
    const res = await api.get('/dashboard/recent');
    return res.data;
  },
};
