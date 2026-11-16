import api from './api';

export const resourceService = {
  async getResources(params = {}) {
    const res = await api.get('/resources', { params });
    return res.data;
  },

  async getResource(id) {
    const res = await api.get(`/resources/${id}`);
    return res.data;
  },

  async uploadResource(formData, onUploadProgress) {
    const res = await api.post('/resources/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress,
    });

    return res.data;
  },

  async createLinkResource(data) {
    const res = await api.post('/resources/link', data);
    return res.data;
  },

  async updateResource(id, data, isFormData = false) {
    const res = await api.patch(`/resources/${id}`, data, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {},
    });

    return res.data;
  },

  async deleteResource(id) {
    const res = await api.delete(`/resources/${id}`);
    return res.data;
  },

  // Preview uses the session cookie; download=true explicitly downloads.
  getFileDownloadUrl(id, download = false) {
    const baseUrl = `/api/v1/resources/${id}/file`;

    return download ? `${baseUrl}?download=true` : baseUrl;
  },

  async markAccessed(id) {
    const res = await api.patch(`/resources/${id}/accessed`);
    return res.data;
  },
};