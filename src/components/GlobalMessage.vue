<template>
  <v-snackbar
    v-model="messageStore.show"
    :color="getColor"
    :timeout="messageStore.message.timeout"
    location="center"
    class="global-message"
  >
    <!-- skills audit MW-2: announce toast content to screen readers -->
    <div class="d-flex align-center" role="status" aria-live="polite">
      <v-icon
        :icon="getIcon"
        class="me-2"
      />
      {{ messageStore.message.text }}
    </div>
  </v-snackbar>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useMessageStore } from '@/stores/message'
import type { MessageType } from '@/stores/message'

const messageStore = useMessageStore()

const getColor = computed(() => {
  switch (messageStore.message.type) {
    case 'success':
      return 'success'
    case 'error':
      return 'error'
    case 'warning':
      return 'warning'
    default:
      return 'info'
  }
})

const getIcon = computed(() => {
  switch (messageStore.message.type) {
    case 'success':
      return 'mdi-check-circle'
    case 'error':
      return 'mdi-alert-circle'
    case 'warning':
      return 'mdi-alert'
    default:
      return 'mdi-information'
  }
})
</script>

<style scoped>
.global-message {
  z-index: 9999;
}

.global-message :deep(.v-snackbar__content) {
  justify-content: center;
  text-align: center;
  font-size: 1.1rem;
  padding: 12px 24px;
}
</style> 