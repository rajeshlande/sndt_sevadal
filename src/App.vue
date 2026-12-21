<script setup lang="ts">
import { useTheme } from 'vuetify'
const theme = useTheme()
const savedTheme = localStorage.getItem('sevadal-theme')
if (savedTheme === 'dark' || savedTheme === 'light') theme.global.name.value = savedTheme

import { watch } from 'vue'
import { i18n } from './i18n'
watch(() => i18n.global.locale.value, (l) => { document.documentElement.lang = String(l) }, { immediate: true })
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
