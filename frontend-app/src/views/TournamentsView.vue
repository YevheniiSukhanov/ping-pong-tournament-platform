<template>
  <div class="min-h-screen bg-gray-50 p-8">
    
    <div class="max-w-6xl mx-auto flex justify-between items-center mb-8">
      <h1 class="text-3xl font-bold text-gray-800">🏓 Ping Pong Tournaments</h1>
      
      <div class="flex items-center gap-4">
        
        <button 
          @click="router.push('/leaderboard')"
          class="text-gray-600 hover:text-blue-600 font-bold px-3 py-2 rounded-lg transition flex items-center gap-2 mr-2"
        >
          <span>🏆</span> Leaderboard
        </button>

        <button 
          v-if="canCreateTournament"
          @click="showCreateForm = !showCreateForm"
          class="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition flex items-center gap-2 shadow-sm"
        >
          <span>+</span> New Tournament
        </button>
        
        <div 
          v-if="user" 
          @click="router.push(`/profile/${user.id}`)"
          class="flex items-center gap-3 bg-white pl-2 pr-4 py-1.5 rounded-full shadow-sm border border-gray-200 cursor-pointer hover:bg-gray-50 transition"
        >
          
          <div class="w-9 h-9 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold shadow-sm">
            {{ userInitials }}
          </div>

          <div class="flex flex-col mr-2">
            <span class="text-sm font-bold text-gray-800 leading-tight">
              {{ user.firstName || 'User' }}
            </span>
            <span class="text-[10px] font-bold uppercase tracking-wider text-gray-500">
              {{ user.role }}
            </span>
          </div>

          <button 
            @click.stop="handleLogout" 
            title="Logout"
            class="text-gray-400 hover:text-red-500 transition p-1"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-5 h-5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 2.062-2.062m0 0L22.5 12m-1.688 3.375L22.5 12m0 0L20.812 8.625" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <div v-if="showCreateForm" class="max-w-6xl mx-auto mb-8 bg-white p-6 rounded-xl shadow-lg border border-green-100 animate-fade-in">
      <div class="flex justify-between items-center mb-4">
        <h3 class="text-xl font-bold text-gray-800">Create New Tournament</h3>
        <button @click="showCreateForm = false" class="text-gray-400 hover:text-gray-600">✕</button>
      </div>
      <form @submit.prevent="createTournament" class="flex flex-col md:flex-row gap-4 items-end">
        <div class="flex-1 w-full">
          <label class="block text-sm font-medium text-gray-600 mb-1">Tournament Name</label>
          <input v-model="newTournament.name" type="text" placeholder="e.g. Summer Cup 2025" class="w-full border p-2 rounded-lg focus:ring-2 focus:ring-green-500 outline-none" required />
        </div>
        <div class="flex-1 w-full">
          <label class="block text-sm font-medium text-gray-600 mb-1">Start Date</label>
          <input v-model="newTournament.startDate" type="date" class="w-full border p-2 rounded-lg focus:ring-2 focus:ring-green-500 outline-none" required />
        </div>
        <button type="submit" class="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 font-medium w-full md:w-auto">
          Create
        </button>
      </form>
    </div>

    <div v-if="loading" class="text-center py-20">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
      <p class="text-gray-500">Loading tournaments...</p>
    </div>

    <div v-else class="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      
      <div 
        v-for="t in tournaments" 
        :key="t.id" 
        class="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition border border-gray-100 flex flex-col justify-between group"
      >
        <div>
          <div class="flex justify-between items-start mb-3">
            <h2 class="text-xl font-bold text-gray-800 group-hover:text-blue-600 transition">{{ t.name }}</h2>
            <span :class="statusClass(t.status)" class="text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wide">
              {{ t.status }}
            </span>
          </div>
          <div class="flex items-center text-gray-500 text-sm mb-4 gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 9v7.5" />
            </svg>
            {{ new Date(t.startDate).toLocaleDateString() }}
          </div>
        </div>

        <div class="mt-4 pt-4 border-t border-gray-50 flex justify-between items-center">
          <span class="text-xs text-gray-400 font-mono">ID: #{{ t.id }}</span>
          
          <div class="flex gap-2">
            
            <span 
              v-if="isJoined(t)" 
              class="bg-green-100 text-green-700 px-4 py-1.5 rounded-lg text-sm font-bold border border-green-200 flex items-center gap-1"
            >
              ✓ Joined
            </span>

            <button 
              v-else-if="t.status === 'PLANNED'" 
              @click="joinTournament(t.id)"
              class="bg-blue-50 text-blue-600 px-4 py-1.5 rounded-lg text-sm font-semibold hover:bg-blue-100 transition shadow-sm border border-blue-100"
            >
              Join
            </button>

            <button 
              @click="router.push(`/tournaments/${t.id}`)"
              class="bg-gray-50 text-gray-600 px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-gray-100 transition border border-gray-200"
            >
              Details
            </button>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import api from '../services/api';
import { useAuthStore } from '../stores/auth';
import { useRouter } from 'vue-router';

const authStore = useAuthStore();
const router = useRouter();

const tournaments = ref([]);
const loading = ref(true);
const showCreateForm = ref(false);

const newTournament = ref({ name: '', startDate: '' });

// Дані користувача з Pinia Store
const user = computed(() => authStore.user);

// Перевірка ролі (для кнопки створення)
const canCreateTournament = computed(() => {
  return user.value?.role === 'ORGANIZER';
});

// Ініціали для аватарки
const userInitials = computed(() => {
  if (!user.value?.firstName) return '?';
  return user.value.firstName.charAt(0).toUpperCase();
});

// Завантаження списку
const fetchTournaments = async () => {
  try {
    const res = await api.get('/tournaments');
    tournaments.value = res.data;
  } catch (e) {
    console.error("Failed to load tournaments");
  } finally {
    loading.value = false;
  }
};

// Створення турніру
const createTournament = async () => {
  try {
    const isoDate = new Date(newTournament.value.startDate).toISOString();
    await api.post('/tournaments', {
      name: newTournament.value.name,
      startDate: isoDate, 
      description: "Created via Web"
    });
    alert('Tournament created!');
    showCreateForm.value = false;
    newTournament.value = { name: '', startDate: '' };
    fetchTournaments();
  } catch (e) {
    alert('Failed to create tournament. Are you authorized?');
  }
};

// Вхід у турнір
const joinTournament = async (id) => {
  try {
    await api.post(`/tournaments/${id}/join`);
    alert('You have joined the tournament!');
    fetchTournaments(); // Оновлюємо список, щоб з'явилася плашка Joined
  } catch (e) {
    alert(e.response?.data?.message || 'Failed to join');
  }
};

// Перевірка: "Чи я вже тут?"
const isJoined = (tournament) => {
  if (!user.value || !tournament.participants) return false;
  return tournament.participants.some(p => p.playerId === user.value.id);
};

// Вихід
const handleLogout = () => {
  authStore.logout();
  router.push('/login');
};

// Кольори статусів
const statusClass = (status) => {
  switch (status) {
    case 'PLANNED': return 'bg-blue-100 text-blue-700';
    case 'IN_PROGRESS': return 'bg-yellow-100 text-yellow-700';
    case 'FINISHED': return 'bg-green-100 text-green-700';
    default: return 'bg-gray-100 text-gray-700';
  }
};

onMounted(() => {
  fetchTournaments();
});
</script>