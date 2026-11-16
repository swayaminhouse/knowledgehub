import axios from 'axios';

const api = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Handle authentication errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const path = window.location.pathname;
    const requestUrl = error.config?.url || '';

    // These authentication endpoints may return 401 when
    // the user is not logged in. AuthContext handles /auth/me.
    const isAuthRequest =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/me') ||
      requestUrl.includes('/auth/logout');

    // Redirect only when a protected API request reports
    // an unauthenticated or expired session.
    if (
      status === 401 &&
      !isAuthRequest &&
      path !== '/login' &&
      path !== '/register'
    ) {
      window.location.href = '/login?expired=true';
    }

    return Promise.reject(error);
  }
);

export default api;