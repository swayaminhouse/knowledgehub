import api from './api';

export const noteService = {
  async getNotes(params = {}) {
    const res = await api.get('/notes', { params });
    return res.data;
  },

  async createNote(data) {
    const res = await api.post('/notes', data);
    return res.data;
  },

  async getNote(id) {
    const res = await api.get(`/notes/${id}`);
    return res.data;
  },

  async updateNote(id, data) {
    const res = await api.patch(`/notes/${id}`, data);
    return res.data;
  },

  async deleteNote(id) {
    const res = await api.delete(`/notes/${id}`);
    return res.data;
  },
};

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

export const searchService = {
  async search(params = {}) {
    const res = await api.get('/search', { params });
    return res.data;
  },
};
