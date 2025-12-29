<template>
  <div v-if="isLoading" class="flex h-screen items-center justify-center bg-gray-50">
    <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
  </div>
  
  <router-view v-else />
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useAuthStore } from './stores/auth';

const authStore = useAuthStore();
const isLoading = ref(true);

onMounted(async () => {
  // Якщо у нас є токен, але немає юзера — завантажуємо його
  if (authStore.token && !authStore.user) {
    try {
      await authStore.fetchUser();
    } catch (e) {
      console.error("Failed to restore session");
    }
  }
  isLoading.value = false;
});
</script>