<template>
  <v-card class="qr-code-scanner">
    <v-card-title class="d-flex align-center">
      <v-icon class="mr-2">mdi-qrcode-scan</v-icon>
      QR Code Scanner for Members
    </v-card-title>
    
    <v-card-text>
      <!-- Member Selection -->
      <v-text-field
        v-model="memberSearch"
        label="Search Member"
        variant="outlined"
        density="compact"
        clearable
        prepend-inner-icon="mdi-magnify"
        class="mb-3"
      />
      
      <v-select
        v-model="selectedMemberId"
        :items="filteredMembers"
        label="Select Member"
        item-title="full_name"
        item-value="id"
        variant="outlined"
        density="compact"
        clearable
        :loading="loading"
        :disabled="loading"
        return-object
        no-data-text="No members found"
        @update:model-value="handleMemberSelect"
      >
        <template v-slot:item="{ props, item }">
          <v-list-item v-bind="props">
            <v-list-item-title>{{ item.raw.full_name }}</v-list-item-title>
            <v-list-item-subtitle>{{ item.raw.new_p_no || 'No ID' }} | {{ item.raw.designation || 'No Designation' }}</v-list-item-subtitle>
          </v-list-item>
        </template>
      </v-select>

      <!-- Selected Member Info -->
      <v-card v-if="selectedMember" variant="outlined" class="mb-4">
        <v-card-text>
          <div class="d-flex align-center mb-2">
            <v-avatar color="primary" size="40" class="mr-3">
              <v-icon>mdi-account</v-icon>
            </v-avatar>
            <div>
              <div class="font-weight-medium">{{ selectedMember.full_name }}</div>
              <div class="text-caption text-medium-emphasis">
                ID: {{ selectedMember.new_p_no || 'No ID' }} | 
                {{ selectedMember.designation || 'No Designation' }}
              </div>
            </div>
          </div>
          
          <!-- QR Code Status -->
          <v-alert
            v-if="selectedMember.qr_code"
            type="success"
            variant="tonal"
            class="mt-3"
          >
            <v-icon class="mr-2">mdi-qrcode-check</v-icon>
            <strong>QR Code Already Assigned</strong>
            <div class="text-caption mt-1">
              Value: {{ selectedMember.qr_code }}
            </div>
            <v-btn
              size="small"
              variant="text"
              color="success"
              class="mt-2"
              @click="showReplaceQRDialog = true"
            >
              <v-icon start>mdi-refresh</v-icon>
              Replace QR Code
            </v-btn>
          </v-alert>
          
          <v-alert
            v-else
            type="info"
            variant="tonal"
            class="mt-3"
          >
            <v-icon class="mr-2">mdi-qrcode-plus</v-icon>
            <strong>No QR Code Assigned</strong>
            <div class="text-caption mt-1">
              Scan or enter a QR code to assign to this member
            </div>
          </v-alert>
        </v-card-text>
      </v-card>

      <!-- QR Scanner Section -->
      <div v-if="selectedMember && (!selectedMember.qr_code || showReplaceQRDialog)" class="scanner-container">
        <v-alert
          :type="selectedMember.qr_code ? 'warning' : 'info'"
          variant="tonal"
          class="mb-4"
        >
          <v-icon class="mr-2">{{ selectedMember.qr_code ? 'mdi-qrcode-refresh' : 'mdi-qrcode-scan' }}</v-icon>
          {{ selectedMember.qr_code ? `Replace QR code for ${selectedMember.full_name}` : `Scan QR code to assign to ${selectedMember.full_name}` }}
        </v-alert>

        <!-- Scanner Component -->
        <div class="scanner-wrapper">
          <div v-if="cameraError" class="camera-error">
            <v-alert
              type="error"
              variant="tonal"
              class="mb-4"
            >
              <v-icon class="mr-2">mdi-camera-off</v-icon>
              {{ cameraError }}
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
            v-else-if="isScanning && cameraPermission && !cameraError"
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
        <div v-else-if="!isScanning && !cameraError" class="start-scanner">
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

        <!-- Manual QR Entry -->
        <div class="manual-entry mt-4">
          <v-divider class="mb-4">
            <span class="text-caption">OR</span>
          </v-divider>
          <v-alert
            type="info"
            variant="tonal"
            class="mb-4"
          >
            <v-icon class="mr-2">mdi-keyboard</v-icon>
            Manual QR Code Entry
          </v-alert>
          
          <v-textarea
            v-model="manualQRInput"
            label="Enter QR Code Value"
            placeholder="Enter QR code value manually"
            variant="outlined"
            rows="3"
            class="mb-3"
          />
          
          <v-btn
            @click="processManualQR"
            :disabled="!manualQRInput.trim() || !selectedMember"
            color="secondary"
            prepend-icon="mdi-qrcode"
            block
          >
            Assign QR Code to Member
          </v-btn>
        </div>

        <!-- Mobile-friendly fallback -->
        <div v-if="!isScanning && (cameraPermission === false || cameraError)" class="mobile-fallback mt-4">
          <v-divider class="mb-4"></v-divider>
          <v-alert
            type="warning"
            variant="tonal"
            class="mb-4"
          >
            <v-icon class="mr-2">mdi-cellphone</v-icon>
            Camera Not Available - Use Manual Entry
          </v-alert>
          
          <v-textarea
            v-model="manualQRInput"
            label="Enter QR Code Value"
            placeholder="Enter QR code value manually"
            variant="outlined"
            rows="3"
            class="mb-3"
          />
          
          <v-btn
            @click="processManualQR"
            :disabled="!manualQRInput.trim() || !selectedMember"
            color="primary"
            prepend-icon="mdi-qrcode"
            block
          >
            Assign QR Code to Member
          </v-btn>
        </div>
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
              {{ result.memberName }}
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
      <div class="mt-4 text-h6">Processing QR Code...</div>
    </v-overlay>

    <!-- Replace QR Code Dialog -->
    <v-dialog v-model="showReplaceQRDialog" max-width="400">
      <v-card>
        <v-card-title>
          <v-icon class="mr-2">mdi-qrcode-refresh</v-icon>
          Replace QR Code
        </v-card-title>
        
        <v-card-text>
          <p class="mb-4">
            <strong>{{ selectedMember?.full_name }}</strong> already has a QR code assigned:
          </p>
          
          <v-alert type="info" variant="tonal" class="mb-4">
            <strong>Current QR Code:</strong><br>
            {{ selectedMember?.qr_code }}
          </v-alert>
          
          <p>Do you want to replace it with a new QR code?</p>
        </v-card-text>
        
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn @click="showReplaceQRDialog = false">
            Cancel
          </v-btn>
          <v-btn 
            color="primary" 
            @click="confirmReplaceQR"
          >
            <v-icon start>mdi-refresh</v-icon>
            Replace QR Code
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-card>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { QrStream } from 'vue3-qr-reader'
import { useSevadalMembersStore } from '@/stores/sevadalMembers'
import type { Member } from '@/types/sevadalMember'

interface ScanResult {
  timestamp: number
  success: boolean
  memberName: string
  message: string
}

const emit = defineEmits<{
  (e: 'qr-assigned', memberId: string, qrCode: string): void
  (e: 'error', message: string): void
}>()

// Store
const membersStore = useSevadalMembersStore()

// State
const loading = ref(false)
const selectedMember = ref<Member | null>(null)
const selectedMemberId = ref<Member | null>(null)
const memberSearch = ref('')
const isScanning = ref(false)
const validating = ref(false)
const scanResults = ref<ScanResult[]>([])
const lastScanTime = ref(0)
const cameraError = ref<string | null>(null)
const cameraPermission = ref<boolean | null>(null)
const manualQRInput = ref('')
const showReplaceQRDialog = ref(false)

// Computed
const members = computed(() => membersStore.members || [])

const filteredMembers = computed(() => {
  if (!memberSearch.value) {
    return members.value
  }
  
  const searchLower = memberSearch.value.toLowerCase()
  return members.value.filter(member => 
    member.full_name.toLowerCase().includes(searchLower) ||
    (member.new_p_no && member.new_p_no.toLowerCase().includes(searchLower)) ||
    (member.designation && member.designation.toLowerCase().includes(searchLower))
  )
})

// Camera constraints optimized for mobile
const cameraConstraints = computed(() => ({
  facingMode: 'environment',
  width: { ideal: 640, max: 1280 },
  height: { ideal: 480, max: 720 }
}))

// Methods
const handleMemberSelect = (member: Member | null) => {
  selectedMember.value = member
  manualQRInput.value = member?.qr_code || ''
  showReplaceQRDialog.value = false
}

const confirmReplaceQR = () => {
  showReplaceQRDialog.value = false
  // Allow scanning to replace QR code
}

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
    cameraError.value = null
    
    let stream: MediaStream | undefined
    
    try {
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
      stream.getTracks().forEach((track: MediaStreamTrack) => track.stop())
    } else {
      cameraPermission.value = false
      cameraError.value = 'Failed to access camera'
    }
  } catch (error: any) {
    console.error('Camera permission error:', error)
    cameraPermission.value = false
    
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

const processManualQR = async () => {
  if (!manualQRInput.value.trim() || !selectedMember.value) return
  
  validating.value = true
  
  try {
    await assignQRCodeToMember(selectedMember.value.id, manualQRInput.value.trim())
  } catch (error) {
    console.error('Error processing manual QR:', error)
    scanResults.value.push({
      timestamp: Date.now(),
      success: false,
      memberName: selectedMember.value?.full_name || 'Unknown',
      message: 'Error processing QR code'
    })
  } finally {
    validating.value = false
  }
}

const onDecode = async (result: string) => {
  const now = Date.now()
  if (now - lastScanTime.value < 2000) return
  lastScanTime.value = now

  validating.value = true

  try {
    await assignQRCodeToMember(selectedMember.value?.id || '', result)
  } catch (error) {
    console.error('Error processing QR code:', error)
    scanResults.value.push({
      timestamp: now,
      success: false,
      memberName: selectedMember.value?.full_name || 'Unknown',
      message: 'Error processing QR code'
    })
  } finally {
    validating.value = false
  }
}

const onError = (error: any) => {
  console.error('QR Scanner error:', error)
  emit('error', 'Camera error: ' + error.message)
}

const assignQRCodeToMember = async (memberId: string, qrCode: string) => {
  if (!selectedMember.value) return
  
  try {
    // For QR code assignment, we accept any QR code format
    // No validation needed - just store the raw QR code value
    const result = await membersStore.updateMemberQRCode(memberId, qrCode)
    
    if (result.success) {
      // Update local member data
      selectedMember.value.qr_code = qrCode
      
      // Add successful scan result
      scanResults.value.push({
        timestamp: Date.now(),
        success: true,
        memberName: selectedMember.value.full_name,
        message: `QR Code assigned: ${qrCode}`
      })

      emit('qr-assigned', memberId, qrCode)
      
      // Clear manual input
      manualQRInput.value = ''
      
      // Stop scanning
      stopScanning()
    } else {
      scanResults.value.push({
        timestamp: Date.now(),
        success: false,
        memberName: selectedMember.value.full_name,
        message: result.message || 'Failed to assign QR code'
      })
    }
  } catch (error) {
    console.error('Error assigning QR code:', error)
    scanResults.value.push({
      timestamp: Date.now(),
      success: false,
      memberName: selectedMember.value.full_name,
      message: 'Error assigning QR code'
    })
  }
}

const formatTime = (timestamp: number): string => {
  return new Date(timestamp).toLocaleTimeString('en-IN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

// Initialize
onMounted(async () => {
  console.log('QR Scanner mounted - ready to try camera access')
  cameraPermission.value = null
  
  // Load members
  loading.value = true
  try {
    await membersStore.fetchMembers()
  } catch (error) {
    console.error('Error loading members:', error)
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.qr-code-scanner {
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
  text-align: center;
}

.manual-entry {
  text-align: left;
}

.mobile-fallback {
  text-align: left;
}

.scan-results {
  text-align: left;
}
</style>
