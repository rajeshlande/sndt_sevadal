<template>
  <v-dialog
    v-model="isOpen"
    :max-width="smAndDown ? undefined : '600px'"
    :class="{ 'mobile-bottom-sheet': smAndDown }"
    persistent
  >
    <v-card>
      <div v-if="smAndDown" class="bottom-sheet-handle"></div>
      <v-card-title class="d-flex align-center pa-4">
        <v-icon class="mr-3">mdi-qrcode-scan</v-icon>
        Scan QR Code
      </v-card-title>
      
      <v-card-text>
        <!-- Camera View -->
        <div v-if="scanning" class="camera-container">
          <div id="qr-scanner-video-container" class="video-wrapper">
            <!-- Video element will be created by QRScanner utility -->
            <div class="camera-feed-placeholder">
              <v-progress-circular
                v-if="scanning"
                indeterminate
                color="primary"
                size="48"
              />
              <p class="mt-2 text-center">Initializing camera...</p>
            </div>
          </div>
          <canvas ref="canvasElement" class="hidden-canvas" />
          
          <div class="scan-overlay">
            <div class="scan-frame"></div>
          </div>
        </div>
        
        <!-- Manual Entry Fallback -->
        <div v-else-if="!cameraAvailable" class="manual-entry">
          <v-alert type="info" class="mb-4">
            <v-icon class="mr-2">mdi-information</v-icon>
            Camera not available. Please enter QR code manually.
          </v-alert>
          
          <v-text-field
            v-model="manualQRCode"
            label="Enter QR Code"
            variant="outlined"
            density="comfortable"
            inputmode="text"
            enterkeyhint="done"
            placeholder="Scan QR or enter code"
            @keyup.enter="submitManualCode"
          />
        </div>
        
        <!-- Error Display -->
        <v-alert v-if="error" type="error" class="mt-4">
          <v-icon class="mr-2">mdi-alert-circle</v-icon>
          {{ error }}
        </v-alert>
      </v-card-text>
      
      <v-card-actions>
        <v-spacer />
        <v-btn @click="closeDialog">Cancel</v-btn>
        <v-btn 
          v-if="scanning"
          color="error"
          @click="stopScanning"
        >
          <v-icon start>mdi-stop</v-icon>
          Stop Scanning
        </v-btn>
        <v-btn 
          v-if="!scanning && cameraAvailable"
          color="primary"
          @click="startCameraScan"
        >
          <v-icon start>mdi-camera</v-icon>
          Start Camera
        </v-btn>
        <v-btn 
          v-if="!scanning && manualQRCode"
          color="success"
          @click="submitManualCode"
          :disabled="!manualQRCode"
        >
          <v-icon start>mdi-check</v-icon>
          Submit
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { ref, computed, onUnmounted, watch, nextTick } from 'vue'
import { useDisplay } from 'vuetify'
import { QRScanner, isCameraAvailable } from '@/utils/qrScanner'
import { hapticSuccess, hapticError } from '@/utils/haptics'

interface Props {
  modelValue: boolean
}

interface Emits {
  'update:modelValue': [value: boolean]
  'qr-scanned': [value: string]
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const { smAndDown } = useDisplay()

// Local state
const isOpen = computed({
  get: (): boolean => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
})

const scanning = ref(false)
const error = ref('')
const manualQRCode = ref('')
const cameraAvailable = ref(isCameraAvailable())

// Refs for camera elements
const videoElement = ref<HTMLVideoElement>()
const canvasElement = ref<HTMLCanvasElement>()

let scanner: QRScanner | null = null

// Watch for dialog opening to auto-start camera
watch(isOpen, (newValue) => {
  if (newValue && cameraAvailable.value && !scanning.value) {
    // Auto-start camera when dialog opens
    nextTick(() => {
      startCameraScan()
    })
  }
})

// Methods
const startCameraScan = async () => {
  if (!cameraAvailable.value) return
  
  scanning.value = true
  error.value = ''
  
  try {
    scanner = new QRScanner()
    
    // Override the scanner's video/canvas creation to use our refs
    const result = await scanner.startScanning()
    
    if (result.success && result.data) {
      hapticSuccess()
      emit('qr-scanned', result.data)
      closeDialog()
    } else {
      hapticError()
      error.value = result.error || 'Failed to scan QR code'
    }
  } catch (err) {
    hapticError()
    error.value = 'Camera access denied or error'
    console.error('Camera error:', err)
  } finally {
    scanning.value = false
  }
}

const stopScanning = () => {
  if (scanner) {
    scanner.stopScanning()
  }
  scanning.value = false
}

const submitManualCode = () => {
  if (manualQRCode.value.trim()) {
    hapticSuccess()
    emit('qr-scanned', manualQRCode.value.trim())
    closeDialog()
  }
}

const closeDialog = () => {
  stopScanning()
  isOpen.value = false
  error.value = ''
  manualQRCode.value = ''
}

// Cleanup on unmount
onUnmounted(() => {
  stopScanning()
})
</script>

<style scoped>
.camera-container {
  position: relative;
  width: 100%;
  height: 300px;
  background: var(--color-camera-bg);
  border-radius: 8px;
  overflow: hidden;
}

.camera-feed {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.hidden-canvas {
  display: none;
}

.scan-overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 200px;
  height: 200px;
  border: 2px solid var(--color-success);
  border-radius: 8px;
  background: rgba(76, 175, 80, 0.1);
}

.manual-entry {
  padding: 20px;
  text-align: center;
}
</style>
