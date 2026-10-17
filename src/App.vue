<script setup lang="ts">
import { onMounted } from 'vue'
import { useAuthStore } from './stores/auth'
import GlobalMessage from '@/components/GlobalMessage.vue'

const authStore = useAuthStore()

onMounted(async () => {
  await authStore.initialize()
})
</script>

<template>
  <v-app class="app-shell">
    <router-view />
    <GlobalMessage />
  </v-app>
</template>

<style>
#app {
  min-height: 100dvh;
}

.app-shell {
  min-height: 100dvh;
}

/* Dark mode styles */
:root {
  color-scheme: light;
}

:root.dark {
  color-scheme: dark;
}
</style>
