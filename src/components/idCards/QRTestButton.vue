<template>
  <v-btn 
    color="primary"
    @click="testQRScanner"
    :loading="testing"
  >
    <v-icon start>mdi-qrcode-scan</v-icon>
    Test QR Scanner
  </v-btn>
</template>

<script setup lang="ts">
import { useMessageStore } from '@/stores/message'

const messageStore = useMessageStore()

import { ref } from 'vue'
import QRScannerDialog from '@/components/common/QRScannerDialog.vue'

const testing = ref(false)
const showQRDialog = ref(false)

const testQRScanner = () => {
  testing.value = true
  showQRDialog.value = true
  
  setTimeout(() => {
    testing.value = false
  }, 1000)
}

const handleQRScanned = (qrCode: string) => {
  console.log('QR Code scanned:', qrCode)
  messageStore.showMessage('QR Code scanned: ' + qrCode, 'info')
  showQRDialog.value = false
}
</script>
