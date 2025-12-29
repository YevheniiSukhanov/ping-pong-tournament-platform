<template>
  <div class="min-h-screen bg-gray-50 p-8">
    
    <div class="max-w-4xl mx-auto mb-6">
      <button @click="router.back()" class="text-gray-500 hover:text-gray-800 flex items-center gap-2 font-medium">
        ← Back
      </button>
    </div>

    <div v-if="loading" class="text-center py-20">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
      <p class="text-gray-500">Loading profile...</p>
    </div>

    <div v-else class="max-w-4xl mx-auto space-y-6">
      
      <div class="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row items-center gap-8">
        <div class="w-32 h-32 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white text-5xl font-bold shadow-lg">
          {{ getInitials(profile.info?.firstName) }}
        </div>
        
        <div class="text-center md:text-left flex-1">
          <h1 class="text-3xl font-bold text-gray-800">{{ profile.info?.firstName }} {{ profile.info?.lastName }}</h1>
          <p class="text-gray-500 mb-2">{{ profile.info?.email }}</p>
          <span class="bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
            {{ profile.info?.role }}
          </span>
        </div>

        <div class="text-center px-8 py-4 bg-yellow-50 rounded-xl border border-yellow-100">
          <p class="text-xs text-yellow-600 font-bold uppercase tracking-wider mb-1">Current Rating</p>
          <p class="text-4xl font-mono font-bold text-yellow-700">{{ profile.stats?.rating || 1000 }}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div class="w-12 h-12 bg-green-100 text-green-600 rounded-lg flex items-center justify-center text-2xl">🏆</div>
          <div>
            <p class="text-2xl font-bold text-gray-800">{{ profile.stats?.wins || 0 }}</p>
            <p class="text-xs text-gray-500 font-bold uppercase">Wins</p>
          </div>
        </div>

        <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div class="w-12 h-12 bg-red-100 text-red-500 rounded-lg flex items-center justify-center text-2xl">📉</div>
          <div>
            <p class="text-2xl font-bold text-gray-800">{{ profile.stats?.losses || 0 }}</p>
            <p class="text-xs text-gray-500 font-bold uppercase">Losses</p>
          </div>
        </div>

        <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div class="w-12 h-12 bg-blue-100 text-blue-500 rounded-lg flex items-center justify-center text-2xl">📈</div>
          <div>
            <p class="text-2xl font-bold text-gray-800">{{ winRate }}%</p>
            <p class="text-xs text-gray-500 font-bold uppercase">Win Rate</p>
          </div>
        </div>
      </div>

      <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h2 class="text-xl font-bold text-gray-800 mb-6">Match History</h2>
        
        <div v-if="profile.history?.length" class="space-y-3">
          <div 
            v-for="match in profile.history" 
            :key="match.id"
            class="flex justify-between items-center p-4 rounded-lg border-l-4 transition hover:bg-gray-50"
            :class="isWinner(match) ? 'border-green-500 bg-green-50/30' : 'border-red-500 bg-red-50/30'"
          >
            <div class="flex items-center gap-4">
              <span 
                class="font-bold text-sm uppercase w-12"
                :class="isWinner(match) ? 'text-green-600' : 'text-red-500'"
              >
                {{ isWinner(match) ? 'WIN' : 'LOSS' }}
              </span>
              <span class="text-gray-400 text-sm">vs</span>
              <span class="font-bold text-gray-700">Opponent ID: #{{ getOpponentId(match) }}</span>
            </div>

            <div class="flex items-center gap-3">
              <span class="text-xs text-gray-400">
                {{ new Date(match.playedAt).toLocaleDateString() }}
              </span>
              <span class="font-mono font-bold text-lg text-gray-800 bg-white px-3 py-1 rounded shadow-sm">
                {{ match.scoreWinner }} : {{ match.scoreLoser }}
              </span>
            </div>
          </div>
        </div>

        <p v-else class="text-gray-400 text-center py-6">No matches played yet.</p>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '../services/api';

const route = useRoute();
const router = useRouter();

const profile = ref({});
const loading = ref(true);

// Завантаження профілю
const fetchProfile = async () => {
  loading.value = true;
  try {
    // Беремо ID з URL (наприклад, /profile/5 -> id=5)
    const userId = route.params.id;
    const res = await api.get(`/users/${userId}/full-profile`);
    profile.value = res.data;
  } catch (e) {
    console.error("Failed to load profile", e);
    alert("User not found");
    router.push('/');
  } finally {
    loading.value = false;
  }
};

// Обчислення WinRate
const winRate = computed(() => {
  const wins = profile.value.stats?.wins || 0;
  const losses = profile.value.stats?.losses || 0;
  const total = wins + losses;
  if (total === 0) return 0;
  return Math.round((wins / total) * 100);
});

// Хелпери
const getInitials = (name) => name ? name.charAt(0).toUpperCase() : '?';

const isWinner = (match) => {
  // У історії (з Results Service) ми отримуємо winnerId
  return match.winnerId === profile.value.info.id;
};

const getOpponentId = (match) => {
  return match.winnerId === profile.value.info.id ? match.loserId : match.winnerId;
};

// Слідкуємо за зміною ID в URL (якщо перейшли з профілю на профіль)
watch(() => route.params.id, () => {
  fetchProfile();
});

onMounted(() => {
  fetchProfile();
});
</script>