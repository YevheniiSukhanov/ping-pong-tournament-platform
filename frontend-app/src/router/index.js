// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router';
import LoginView from '../views/LoginView.vue';
import TournamentsView from '../views/TournamentsView.vue';
import { useAuthStore } from '../stores/auth';
import TournamentDetailsView from '../views/TournamentDetailsView.vue';
import LeaderboardView from '../views/LeaderboardView.vue';
import ProfileView from '../views/ProfileView.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: LoginView },
    { path: '/', component: TournamentsView },
    { path: '/tournaments/:id', component: TournamentDetailsView },
    { path: '/leaderboard', component: LeaderboardView },
    { path: '/profile/:id', component: ProfileView },
  ]
});

// Захист роутів (якщо нема токена -> на логін)
router.beforeEach((to, from, next) => {
  const authStore = useAuthStore();
  if (to.path !== '/login' && !authStore.token) {
    next('/login');
  } else {
    next();
  }
});

export default router;