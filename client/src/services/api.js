import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Handle authentication errors (auth relies on HttpOnly session cookies)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const path = window.location.pathname;
    const requestUrl = error.config?.url || '';

    const isAuthRequest =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/me') ||
      requestUrl.includes('/auth/logout');

    if (
      status === 401 &&
      !isAuthRequest &&
      path !== '/login' &&
      path !== '/register' &&
      path !== '/admin-login' &&
      path !== '/admin-register'
    ) {
      localStorage.removeItem('token');
      window.location.href = '/login?expired=true';
    }

    return Promise.reject(error);
  }
);

export default api;
