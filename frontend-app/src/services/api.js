// src/services/api.js
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8080', // Наш Gateway
  headers: {
    'Content-Type': 'application/json',
  },
});

// Перехоплювач (Interceptor): перед кожним запитом додаємо токен
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;