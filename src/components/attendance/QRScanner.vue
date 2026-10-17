<template>
  <v-card class="qr-scanner">
    <v-card-title class="d-flex align-center">
      <v-icon class="mr-2">mdi-qrcode-scan</v-icon>
      QR Code Attendance Scanner
    </v-card-title>
    
    <v-card-text>
      <!-- Scanner Section -->
      <div class="scanner-container">
        <v-alert
          type="info"
          variant="tonal"
          class="mb-4"
        >
          Position the QR code within the camera frame to scan automatically
        </v-alert>

        <!-- QR Scanner Component -->
        <div class="scanner-wrapper">
          <div v-if="cameraError" class="camera-error">
            <v-alert
              type="error"
              variant="tonal"
              class="mb-4"
            >
              <v-icon class="mr-2">mdi-camera-off</v-icon>
              Camera access required for QR scanning. Please enable camera permissions and try again.
            </v-alert>
            <v-btn
              @click="retryCamera"
              color="primary"
              prepend-icon="mdi-restart"
            >
              Retry Camera
            </v-btn>
          </div>
          <QrStream
            v-if="isScanning && cameraPermission && !cameraError"
            @decode="onDecode"
            @error="onError"
            :constraints="cameraConstraints"
          />
        </div>

        <!-- Scanner Controls -->
        <div v-if="isScanning" class="scanner-controls mt-4">
          <v-btn
            @click="stopScanning"
            variant="outlined"
            color="error"
          >
            <v-icon>mdi-stop</v-icon>
            Stop Scanning
          </v-btn>
        </div>

        <!-- Start Scanner Section -->
        <div v-if="!isScanning && !cameraError" class="start-scanner">
          <v-alert
            type="success"
            variant="tonal"
            class="mb-4"
          >
            Camera ready for QR code scanning
          </v-alert>

          <v-btn
            @click="startScanning"
            color="primary"
            size="large"
            block
          >
            <v-icon start>mdi-qrcode-scan</v-icon>
            Start QR Scanner
          </v-btn>
        </div>

        <!-- Scan Results -->
        <div v-if="scanResults.length > 0" class="scan-results mt-4">
        <v-divider class="mb-4"></v-divider>
        <h3 class="text-h6 mb-3">Recent Scans</h3>
        
        <v-list density="compact">
          <v-list-item
            v-for="result in scanResults.slice(-5).reverse()"
            :key="result.timestamp"
            :class="result.success ? 'text-success' : 'text-error'"
          >
            <template v-slot:prepend>
              <v-icon :color="result.success ? 'success' : 'error'">
                {{ result.success ? 'mdi-check-circle' : 'mdi-alert-circle' }}
              </v-icon>
            </template>
            
            <v-list-item-title>
              {{ result.member?.full_name || 'Unknown' }}
            </v-list-item-title>
            
            <v-list-item-subtitle>
              {{ result.message }}
            </v-list-item-subtitle>
            
            <template v-slot:append>
              <span class="text-caption text-medium-emphasis">
                {{ formatTime(result.timestamp) }}
              </span>
            </template>
          </v-list-item>
        </v-list>
      </div>
      </div>

      <!-- Statistics -->
      <div v-if="stats.totalScans > 0" class="stats mt-4">
        <v-row>
          <v-col cols="4">
            <v-card variant="outlined" class="text-center">
              <v-card-text>
                <div class="text-h4 text-primary">{{ stats.totalScans }}</div>
                <div class="text-caption">Total Scans</div>
              </v-card-text>
            </v-card>
          </v-col>
          <v-col cols="4">
            <v-card variant="outlined" class="text-center">
              <v-card-text>
                <div class="text-h4 text-success">{{ stats.successfulScans }}</div>
                <div class="text-caption">Successful</div>
              </v-card-text>
            </v-card>
          </v-col>
          <v-col cols="4">
            <v-card variant="outlined" class="text-center">
              <v-card-text>
                <div class="text-h4 text-error">{{ stats.failedScans }}</div>
                <div class="text-caption">Failed</div>
              </v-card-text>
            </v-card>
          </v-col>
        </v-row>
      </div>
    </v-card-text>

    <!-- Loading Overlay -->
    <v-overlay
      v-model="validating"
      class="align-center justify-center"
      contained
      persistent
    >
      <v-progress-circular
        indeterminate
        size="64"
      />
      <div class="mt-4 text-h6">Validating QR Code...</div>
    </v-overlay>

    <!-- Time Selection Dialog -->
    <v-dialog
      v-model="showTimeDialog"
      :max-width="$vuetify.display.smAndDown ? '100%' : '400'"
      :class="$vuetify.display.smAndDown ? 'mobile-bottom-sheet' : ''"
      persistent
    >
      <v-card>
        <div v-if="$vuetify.display.smAndDown" class="bottom-sheet-handle"></div>
        <v-card-title class="d-flex align-center">
          <v-icon class="mr-2">mdi-clock-time-eight</v-icon>
          Confirm Attendance Time
        </v-card-title>
        
        <v-card-text>
          <div class="mb-4">
            <strong>{{ selectedMember?.full_name }}</strong> scanned successfully!
          </div>
          
          <v-radio-group v-model="timeOption" class="mb-4">
            <v-radio 
              label="Use current device time" 
              value="current"
            />
            <v-radio 
              label="Set custom time" 
              value="custom"
            />
          </v-radio-group>
          
          <v-text-field
            v-if="timeOption === 'custom'"
            v-model="customTime"
            type="time"
            label="Select Time"
            variant="outlined"
            density="compact"
            prepend-inner-icon="mdi-clock"
          />
        </v-card-text>
        
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn @click="cancelTimeSelection">
            Cancel
          </v-btn>
          <v-btn 
            color="primary" 
            @click="confirmTimeSelection"
            :disabled="timeOption === 'custom' && !customTime"
          >
            <v-icon start>mdi-check</v-icon>
            Confirm Attendance
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-card>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { QrStream } from 'vue3-qr-reader'
import { QRService, type QRValidationResult } from '@/services/qrService'
import { useAttendanceStore } from '@/stores/attendance'
import { triggerHaptic } from '@/utils/haptics'

interface ScanResult {
  timestamp: number
  success: boolean
  member?: {
    id: string
    full_name: string
    new_p_no?: string
    gender?: string
    designation?: string
    group_local?: string
  }
  message: string
}

interface ScanStats {
  totalScans: number
  successfulScans: number
  failedScans: number
}

const props = defineProps<{
  eventId: string
  eventDate: string
}>()

const emit = defineEmits<{
  (e: 'attendance-marked', result: {
    memberId: string
    memberName: string
    attendanceStatus: string
    attendanceTime: string
  }): void
  (e: 'error', message: string): void
}>()

// Store
const attendanceStore = useAttendanceStore()

// State
const isScanning = ref(false)
const validating = ref(false)
const scanResults = ref<ScanResult[]>([])
const lastScanTime = ref(0)
const cameraError = ref<string | null>(null)
const cameraPermission = ref<boolean | null>(null)
const showTimeDialog = ref(false)
const selectedMember = ref<any>(null)
const timeOption = ref<'current' | 'custom'>('current')
const customTime = ref('')

// Statistics
const stats = computed<ScanStats>(() => {
  const total = scanResults.value.length
  const successful = scanResults.value.filter(r => r.success).length
  const failed = total - successful

  return {
    totalScans: total,
    successfulScans: successful,
    failedScans: failed
  }
})

// Camera constraints optimized for mobile
const cameraConstraints = computed(() => ({
  facingMode: 'environment', // Use rear camera
  width: { ideal: 640, max: 1280 }, // Optimized for mobile
  height: { ideal: 480, max: 720 }
}))

// Methods
const startScanning = async () => {
  cameraError.value = null
  await requestCameraPermission()
  if (cameraPermission.value) {
    isScanning.value = true
  }
}

const stopScanning = () => {
  isScanning.value = false
}

const requestCameraPermission = async () => {
  try {
    console.log('Camera Permission Request - Starting')
    
    // Skip security check for now - let browser handle it
    cameraError.value = null
    
    // Try to get camera stream directly
    let stream: MediaStream | undefined
    
    try {
      // Try modern API first
      console.log('Trying modern getUserMedia API')
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 640 },
          height: { ideal: 480 }
        }
      })
    } catch (modernError) {
      console.log('Modern API failed, trying legacy:', modernError)
      
      // Try legacy API
      const nav = navigator as any
      if (nav.getUserMedia) {
        console.log('Trying legacy getUserMedia API')
        stream = await new Promise<MediaStream | undefined>((resolve, reject) => {
          nav.getUserMedia({
            video: {
              facingMode: 'environment',
              width: { ideal: 640 },
              height: { ideal: 480 }
            }
          }, resolve, reject)
        })
      } else {
        throw new Error('No camera API available')
      }
    }
    
    console.log('Camera Permission Request - Stream obtained:', !!stream)
    
    if (stream) {
      cameraPermission.value = true
      // Stop the stream immediately, we'll start it when user clicks start
      stream.getTracks().forEach((track: MediaStreamTrack) => track.stop())
    } else {
      cameraPermission.value = false
      cameraError.value = 'Failed to access camera'
    }
  } catch (error: any) {
    console.error('Camera permission error:', error)
    cameraPermission.value = false
    
    // Provide better error messages
    if (error.message.includes('HTTPS') || error.message.includes('secure')) {
      cameraError.value = 'Camera access requires HTTPS. Please use a secure connection.'
    } else if (error.message.includes('permission') || error.message.includes('denied')) {
      cameraError.value = 'Camera permission denied. Please allow camera access and try again.'
    } else if (error.message.includes('not found') || error.message.includes('device')) {
      cameraError.value = 'No camera found on this device.'
    } else {
      cameraError.value = 'Camera access failed: ' + error.message
    }
  }
}

const retryCamera = () => {
  cameraError.value = null
  cameraPermission.value = false
  requestCameraPermission()
}

const onDecode = async (result: string) => {
  // Prevent duplicate scans within 2 seconds
  const now = Date.now()
  if (now - lastScanTime.value < 2000) {
    return
  }
  lastScanTime.value = now

  validating.value = true

  try {
    // Validate QR code
    const validation = await QRService.validateQRCode(result)
    
    if (validation.success && validation.member) {
      // Store member data and show time dialog
      selectedMember.value = validation.member
      timeOption.value = 'current'
      customTime.value = ''
      showTimeDialog.value = true
      triggerHaptic('light')
    } else {
      // Add failed scan result
      scanResults.value.push({
        timestamp: now,
        success: false,
        message: validation.error || 'Validation failed'
      })

      triggerHaptic('error')
      emit('error', validation.error || 'QR code validation failed')
    }
  } catch (error) {
    console.error('Error processing QR code:', error)
    
    scanResults.value.push({
      timestamp: now,
      success: false,
      message: 'Error processing QR code'
    })

    triggerHaptic('error')
    emit('error', 'Error processing QR code')
  } finally {
    validating.value = false
  }
}

const onError = (error: any) => {
  console.error('QR Scanner error:', error)
  triggerHaptic('error')
  emit('error', 'Camera error: ' + error.message)
}

const markAttendance = async (member: any, attendanceTime: string) => {
  try {
    // Use the attendance store to mark QR attendance with custom time
    const result = await attendanceStore.markQRAttendance(member.id, 'Present on Vardi', attendanceTime)
    
    if (result.success) {
      triggerHaptic('success')
      // Add successful scan result
      scanResults.value.push({
        timestamp: Date.now(),
        success: true,
        member: member,
        message: `Attendance marked for ${member.full_name}`
      })

      emit('attendance-marked', {
        memberId: member.id,
        memberName: member.full_name,
        attendanceStatus: 'Present on Vardi',
        attendanceTime: attendanceTime
      })
    } else {
      triggerHaptic('error')
      emit('error', result.message || 'Failed to mark attendance')
    }
  } catch (error) {
    console.error('Error marking attendance:', error)
    emit('error', 'Error marking attendance')
  }
}

const cancelTimeSelection = () => {
  showTimeDialog.value = false
  selectedMember.value = null
  timeOption.value = 'current'
  customTime.value = ''
}

const confirmTimeSelection = async () => {
  if (!selectedMember.value) return
  
  let finalTime: string
  if (timeOption.value === 'current') {
    finalTime = new Date().toLocaleTimeString('en-IN', { 
      hour12: false,
      hour: '2-digit',
      minute: '2-digit'
    })
  } else {
    finalTime = customTime.value
  }
  
  await markAttendance(selectedMember.value, finalTime)
  
  showTimeDialog.value = false
  selectedMember.value = null
  timeOption.value = 'current'
  customTime.value = ''
}

const formatTime = (timestamp: number): string => {
  return new Date(timestamp).toLocaleTimeString('en-IN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

// Initialize camera permission on mount
onMounted(() => {
  // Skip initial detection - let user try directly
  console.log('QR Scanner mounted - ready to try camera access')
  cameraPermission.value = null
})
</script>

<style scoped>
.qr-scanner {
  max-width: 600px;
  margin: 0 auto;
}

.scanner-container {
  text-align: center;
}

.scanner-wrapper {
  position: relative;
  width: 100%;
  max-width: 400px;
  margin: 0 auto;
  border-radius: 8px;
  overflow: hidden;
}

.scanner-controls {
  display: flex;
  justify-content: center;
  gap: 8px;
}

.start-scanner {
  text-align: center;
  padding: 2rem 0;
}

.scan-results {
  max-height: 200px;
  overflow-y: auto;
}

.stats .v-card {
  height: 100%;
}
</style>
