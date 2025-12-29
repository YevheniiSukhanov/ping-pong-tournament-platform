// src/stores/auth.js
import { defineStore } from 'pinia';
import api from '../services/api';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    token: localStorage.getItem('token') || null,
  }),
  
  getters: {
    isAuthenticated: (state) => !!state.token,
  },

  actions: {
    async login(email, password) {
      try {
        console.log("1. Sending login request...");
        const response = await api.post('/auth/login', { email, password });

        console.log("Server response:", response.data); 

        // Шукаємо access_token АБО accessToken
        this.token = response.data.access_token || response.data.accessToken; 
        
        console.log("2. Login success, token received:", this.token);
        
        if (!this.token) throw new Error("Token is missing in response!");

        localStorage.setItem('token', this.token);
        
        console.log("3. Fetching user profile...");
        await this.fetchUser();
        
        return true; 
      } catch (error) {
        console.error("LOGIN FAILED:", error);
        throw error;
      }
    },

    async register(userData) {
      await api.post('/auth/register', userData);
    },

    async fetchUser() {
      if (!this.token) return;
      try {
        const response = await api.get('/users/profile');
        console.log("User profile loaded:", response.data);
        this.user = response.data;
      } catch (error) {
        console.error("FETCH USER FAILED:", error);
        this.logout();
      }
    },

    logout() {
      this.token = null;
      this.user = null;
      localStorage.removeItem('token');
    }
  }
});