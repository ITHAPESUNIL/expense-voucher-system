import axios from 'axios';

const api = axios.create({
  baseURL: 'https://expense-voucher-system.onrender.com/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('evms_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('evms_token');
      localStorage.removeItem('evms_user');

      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export default api;