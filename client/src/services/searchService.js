import api from './api';

export const searchService = {
  async search(params = {}) {
    const res = await api.get('/search', { params });
    return res.data;
  },
};
