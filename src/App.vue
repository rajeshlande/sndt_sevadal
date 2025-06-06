<script setup lang="ts">
import { onMounted } from 'vue'
import { useAuthStore } from './stores/auth'
import GlobalMessage from '@/components/GlobalMessage.vue'

const authStore = useAuthStore()

onMounted(async () => {
  console.log('Initializing auth store...')
  await authStore.initialize()
  console.log('Auth store initialized:', {
    isAuthenticated: authStore.isAuthenticated,
    user: authStore.currentUser,
    role: authStore.currentUser?.role
  })
})
</script>

<template>
  <v-app>
    <v-main>
      <router-view />
    </v-main>
    <GlobalMessage />
  </v-app>
</template>

<style>
#app {
  height: 100vh;
}

/* Dark mode styles */
:root {
  color-scheme: light;
}

:root.dark {
  color-scheme: dark;
}
</style>
