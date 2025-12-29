<template>
  <div class="min-h-screen bg-gray-50 p-8">
    
    <div class="max-w-4xl mx-auto flex justify-between items-center mb-8">
      <h1 class="text-3xl font-bold text-gray-800 flex items-center gap-2">
        🏆 Leaderboard
      </h1>
      
      <button 
        @click="router.push('/')"
        class="bg-white text-gray-600 px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition shadow-sm"
      >
        To Tournaments
      </button>
    </div>

    <div v-if="loading" class="text-center py-20">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500 mx-auto mb-4"></div>
      <p class="text-gray-500">Calculating ratings...</p>
    </div>

    <div v-else class="max-w-4xl mx-auto">
      
      <div class="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100">
        <div class="grid grid-cols-12 bg-gray-100 p-4 text-xs font-bold text-gray-500 uppercase tracking-wider">
          <div class="col-span-2 text-center">Rank</div>
          <div class="col-span-6">Player</div>
          <div class="col-span-2 text-center">Rating</div>
          <div class="col-span-2 text-center">W / L</div>
        </div>

        <div 
          v-for="(player, index) in leaderboard" 
          :key="player.playerId"
          @click="router.push(`/profile/${player.playerId}`)"
          class="grid grid-cols-12 p-4 items-center border-b border-gray-50 hover:bg-gray-50 transition group cursor-pointer"
          :class="getRowClass(index)"
        >
          
          <div class="col-span-2 flex justify-center">
            <div 
              class="w-8 h-8 flex items-center justify-center rounded-full font-bold text-sm"
              :class="getRankBadgeClass(index)"
            >
              {{ index + 1 }}
            </div>
          </div>

          <div class="col-span-6 flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center font-bold text-sm">
              {{ getInitials(player.player?.firstName) }}
            </div>
            <div class="flex flex-col">
              <span class="font-bold text-gray-800 text-lg group-hover:text-blue-600 transition">
                {{ player.player?.firstName || 'Unknown' }} {{ player.player?.lastName || '' }}
              </span>
              <span class="text-xs text-gray-400">ID: #{{ player.playerId }}</span>
            </div>
          </div>

          <div class="col-span-2 text-center">
            <span class="font-mono font-bold text-xl text-gray-800">
              {{ player.rating }}
            </span>
          </div>

          <div class="col-span-2 text-center text-sm font-medium">
            <span class="text-green-600">{{ player.wins }}W</span>
            <span class="text-gray-300 mx-1">/</span>
            <span class="text-red-500">{{ player.losses }}L</span>
          </div>

        </div>

        <div v-if="leaderboard.length === 0" class="p-8 text-center text-gray-500">
          No matches played yet. Be the first to win!
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import api from '../services/api';
import { useRouter } from 'vue-router';

const router = useRouter();
const leaderboard = ref([]);
const loading = ref(true);

const fetchLeaderboard = async () => {
  try {
    const res = await api.get('/leaderboard');
    leaderboard.value = res.data;
  } catch (e) {
    console.error("Failed to load leaderboard");
  } finally {
    loading.value = false;
  }
};

const getInitials = (name) => name ? name.charAt(0).toUpperCase() : '?';

// Стилі фону для Топ-3
const getRowClass = (index) => {
  if (index === 0) return 'bg-yellow-50/50'; // Легкий золотий
  if (index === 1) return 'bg-gray-50/50';   // Легкий срібний
  if (index === 2) return 'bg-orange-50/50'; // Легкий бронзовий
  return '';
};

// Стилі кружечків з номерами
const getRankBadgeClass = (index) => {
  switch (index) {
    case 0: return 'bg-yellow-400 text-white shadow-md shadow-yellow-200'; // 🥇
    case 1: return 'bg-gray-400 text-white shadow-md shadow-gray-200';     // 🥈
    case 2: return 'bg-orange-400 text-white shadow-md shadow-orange-200'; // 🥉
    default: return 'text-gray-400 font-mono';
  }
};

onMounted(() => {
  fetchLeaderboard();
});
</script>