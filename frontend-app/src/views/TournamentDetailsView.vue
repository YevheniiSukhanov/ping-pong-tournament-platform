<template>
  <div class="min-h-screen bg-gray-50 p-8">
    
    <div class="max-w-4xl mx-auto mb-6">
      <button @click="router.push('/')" class="text-gray-500 hover:text-gray-800 flex items-center gap-2">
        ← Back to Tournaments
      </button>
    </div>

    <div v-if="loading" class="text-center py-20">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
      <p class="text-gray-500">Loading details...</p>
    </div>

    <div v-else class="max-w-4xl mx-auto space-y-8">
      
      <div class="bg-white p-8 rounded-xl shadow-sm border border-gray-100 flex justify-between items-start">
        <div>
          <h1 class="text-3xl font-bold text-gray-800 mb-2">{{ tournament.name }}</h1>
          <div class="flex gap-3 items-center">
            <span :class="statusClass(tournament.status)" class="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
              {{ tournament.status }}
            </span>
            <span class="text-gray-500 text-sm">
              {{ new Date(tournament.startDate).toLocaleDateString() }}
            </span>
          </div>
          <p class="text-gray-600 mt-4">{{ tournament.description || 'No description provided.' }}</p>
        </div>

        <button 
          v-if="canStartTournament"
          @click="startTournament"
          class="bg-green-600 text-white px-6 py-2 rounded-lg font-bold shadow-md hover:bg-green-700 transition"
        >
          ▶ Start Tournament
        </button>
      </div>

      <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h2 class="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          Participants 
          <span class="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs">
            {{ tournament.participants?.length || 0 }}
          </span>
        </h2>
        
        <div v-if="tournament.participants?.length" class="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div 
            v-for="p in tournament.participants" 
            :key="p.id"
            @click="router.push(`/profile/${p.playerId}`)" 
            class="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-blue-50 hover:shadow-sm transition border border-transparent hover:border-blue-100"
          >
            <div class="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-sm">
              {{ getInitials(p.player?.firstName) }}
            </div>
            <span class="font-medium text-gray-700">{{ p.player?.firstName }} {{ p.player?.lastName }}</span>
          </div>
        </div>
        <p v-else class="text-gray-400 italic">No participants yet.</p>
      </div>

      <div v-if="tournament.matches?.length" class="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h2 class="text-xl font-bold text-gray-800 mb-4">Matches</h2>
        
        <div class="space-y-4">
          <div 
            v-for="match in tournament.matches" 
            :key="match.id"
            class="border border-gray-200 rounded-lg p-4 flex flex-col md:flex-row items-center justify-between gap-4"
            :class="{'bg-gray-50': match.status === 'COMPLETED', 'bg-white': match.status === 'PENDING'}"
          >
            <div class="flex items-center gap-8 flex-1 justify-center md:justify-start">
              <span class="font-bold text-lg w-32 text-right truncate" :class="{'text-green-600': match.score1 > match.score2}">
                {{ match.player1?.firstName || 'Deleted' }}
              </span>
              <span class="text-gray-400 font-mono">VS</span>
              <span class="font-bold text-lg w-32 text-left truncate" :class="{'text-green-600': match.score2 > match.score1}">
                {{ match.player2?.firstName || 'Deleted' }}
              </span>
            </div>

            <div class="flex items-center gap-4 justify-end min-w-[150px]">
              
              <div v-if="match.status === 'COMPLETED'" class="flex flex-col items-center">
                <span class="text-2xl font-mono font-bold text-gray-800 tracking-widest bg-gray-100 px-3 py-1 rounded-md border border-gray-200">
                  {{ match.score1 }} : {{ match.score2 }}
                </span>
                <span class="text-[10px] text-green-600 font-bold uppercase mt-1">Final</span>
              </div>

              <div v-else-if="isReferee" class="flex items-center gap-2 bg-blue-50 p-2 rounded-lg border border-blue-100">
                <input v-model.number="match.tempScore1" type="number" placeholder="0" class="w-16 h-8 border border-blue-200 p-1 rounded text-center text-lg font-bold outline-none focus:ring-2 focus:ring-blue-500" />
                <span class="text-blue-400 font-bold">:</span>
                <input v-model.number="match.tempScore2" type="number" placeholder="0" class="w-16 h-8 border border-blue-200 p-1 rounded text-center text-lg font-bold outline-none focus:ring-2 focus:ring-blue-500" />
                
                <button 
                  @click="saveMatch(match)"
                  title="Save Result"
                  class="bg-blue-600 text-white w-8 h-8 rounded hover:bg-blue-700 flex items-center justify-center shadow-sm"
                >
                  ✓
                </button>
              </div>

              <div v-else class="flex items-center gap-2 opacity-50">
                <span class="text-3xl font-thin text-gray-300">vs</span>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router'; // Хуки для маршрутизації
import api from '../services/api';
import { useAuthStore } from '../stores/auth';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const tournament = ref({});
const loading = ref(true);

// Отримуємо ID з URL (наприклад, /tournaments/5 -> id=5)
const tournamentId = route.params.id;

// Ролі
const isOrganizer = computed(() => authStore.user?.role === 'ORGANIZER');
const isReferee = computed(() => authStore.user?.role === 'REFEREE');

// Чи можна стартанути турнір?
const canStartTournament = computed(() => {
  return isOrganizer.value && tournament.value.status === 'PLANNED' && (tournament.value.participants?.length >= 2);
});

// Завантаження даних
const fetchDetails = async () => {
  try {
    const res = await api.get(`/tournaments/${tournamentId}`);
    tournament.value = res.data;
    
    // Ініціалізуємо тимчасові поля для вводу рахунку (щоб не ламати реальні дані до збереження)
    if (tournament.value.matches) {
      tournament.value.matches.forEach(m => {
        m.tempScore1 = m.score1 || 0;
        m.tempScore2 = m.score2 || 0;
      });
    }
  } catch (e) {
    console.error("Error loading tournament", e);
    alert('Failed to load tournament details');
    router.push('/'); // Якщо помилка, повертаємо на головну
  } finally {
    loading.value = false;
  }
};

// Запуск турніру
const startTournament = async () => {
  if (!confirm('Are you sure you want to generate matches and start the tournament?')) return;
  
  try {
    await api.post(`/tournaments/${tournamentId}/start`);
    alert('Tournament started!');
    fetchDetails(); // Оновлюємо сторінку, щоб побачити матчі
  } catch (e) {
    alert(e.response?.data?.message || 'Failed to start tournament');
  }
};

// Збереження результату матчу (Суддя)
const saveMatch = async (match) => {
  try {
    await api.patch(`/matches/${match.id}`, {
      score1: match.tempScore1,
      score2: match.tempScore2
    });
    alert('Match updated!');
    fetchDetails(); // Оновлюємо, щоб побачити статус COMPLETED і зміну рейтингу
  } catch (e) {
    alert('Failed to update match');
  }
};

const statusClass = (status) => {
  switch (status) {
    case 'PLANNED': return 'bg-blue-100 text-blue-700';
    case 'IN_PROGRESS': return 'bg-yellow-100 text-yellow-700';
    case 'FINISHED': return 'bg-green-100 text-green-700';
    default: return 'bg-gray-100 text-gray-700';
  }
};

const getInitials = (name) => name ? name.charAt(0).toUpperCase() : '?';

onMounted(() => {
  fetchDetails();
});
</script>