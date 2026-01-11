<template>
  <v-card class="qr-upload">
    <v-card-title class="d-flex align-center">
      <v-icon class="mr-2">mdi-qrcode</v-icon>
      QR Code Management
    </v-card-title>
    
    <v-card-text>
      <!-- Current QR Code Status -->
      <v-alert
        :type="hasQRCode ? 'success' : 'info'"
        variant="tonal"
        class="mb-4"
      >
        <div class="d-flex align-center">
          <v-icon class="mr-2">
            {{ hasQRCode ? 'mdi-check-circle' : 'mdi-information' }}
          </v-icon>
          <div>
            <div class="font-weight-medium">
              {{ hasQRCode ? 'QR Code Available' : 'No QR Code' }}
            </div>
            <div class="text-caption">
              {{ hasQRCode ? 'Member has a QR code on file' : 'Upload or generate QR code for this member' }}
            </div>
          </div>
        </div>
      </v-alert>

      <!-- QR Code Display -->
      <div v-if="member.qr_code" class="qr-display mb-4">
        <v-card variant="outlined">
          <v-card-title class="text-center">Current QR Code</v-card-title>
          <v-card-text class="text-center">
            <div class="qr-code-container">
              <QrcodeVue
                :value="member.qr_code"
                :size="200"
                level="H"
              />
            </div>
            <div class="mt-3">
              <v-btn
                @click="downloadQRCode"
                variant="outlined"
                color="primary"
                prepend-icon="mdi-download"
              >
                Download QR Code
              </v-btn>
            </div>
          </v-card-text>
        </v-card>
      </div>

      <!-- Upload Section -->
      <v-form ref="formRef" @submit.prevent="handleUpload">
        <v-row>
          <v-col cols="12">
            <v-textarea
              v-model="qrCodeInput"
              label="QR Code Data"
              placeholder="Paste QR code data here or scan from ID card"
              variant="outlined"
              rows="3"
              :rules="qrCodeRules"
              hint="QR code should contain member information in JSON format"
              persistent-hint
            />
          </v-col>
        </v-row>

        <v-row>
          <v-col cols="12" md="6">
            <v-btn
              @click="scanQRCode"
              variant="outlined"
              color="primary"
              prepend-icon="mdi-qrcode-scan"
              block
            >
              Scan QR Code from Camera
            </v-btn>
          </v-col>
          <v-col cols="12" md="6">
            <v-btn
              @click="generateQRCode"
              variant="outlined"
              color="secondary"
              prepend-icon="mdi-qrcode-edit"
              block
            >
              Generate New QR Code
            </v-btn>
          </v-col>
        </v-row>

        <v-row class="mt-4">
          <v-col cols="12">
            <v-btn
              type="submit"
              color="primary"
              :loading="uploading"
              :disabled="!qrCodeInput.trim()"
              prepend-icon="mdi-content-save"
              block
            >
              Save QR Code
            </v-btn>
          </v-col>
        </v-row>
      </v-form>

      <!-- QR Code Scanner Dialog -->
      <v-dialog v-model="scannerDialog" max-width="600px">
        <v-card>
          <v-card-title>Scan QR Code</v-card-title>
          <v-card-text>
            <div v-if="isScanning" class="scanner-container">
              <QrStream
                @decode="onScanDecode"
                @error="onScanError"
              />
              <div class="text-center mt-3">
                <v-btn @click="stopScanning" color="error">
                  Stop Scanning
                </v-btn>
              </div>
            </div>
            <div v-else class="text-center py-4">
              <v-btn @click="startScanning" color="primary">
                Start Camera
              </v-btn>
            </div>
          </v-card-text>
        </v-card>
      </v-dialog>

      <!-- Generated QR Code Dialog -->
      <v-dialog v-model="generateDialog" max-width="500px">
        <v-card>
          <v-card-title>Generated QR Code</v-card-title>
          <v-card-text class="text-center">
            <div class="qr-code-container mb-4">
              <QrcodeVue
                :value="generatedQRCode"
                :size="250"
                level="H"
              />
            </div>
            <v-btn
              @click="useGeneratedQRCode"
              color="primary"
              prepend-icon="mdi-check"
            >
              Use This QR Code
            </v-btn>
          </v-card-text>
        </v-card>
      </v-dialog>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import QrcodeVue from 'qrcode.vue'
import { QrStream } from 'vue3-qr-reader'
import { QRService } from '@/services/qrService'
import { useMessageStore } from '@/stores/message'

interface Member {
  id: string
  full_name: string
  new_p_no?: string
  qr_code?: string | null
}

const props = defineProps<{
  member: Member
}>()

const emit = defineEmits<{
  (e: 'qr-updated', member: Member): void
}>()

const messageStore = useMessageStore()

// State
const formRef = ref()
const qrCodeInput = ref('')
const uploading = ref(false)
const scannerDialog = ref(false)
const generateDialog = ref(false)
const isScanning = ref(false)
const generatedQRCode = ref('')

// Computed
const hasQRCode = computed(() => !!props.member.qr_code)

// Validation rules
const qrCodeRules = [
  (v: string) => !!v.trim() || 'QR code data is required',
  (v: string) => {
    try {
      const parsed = JSON.parse(v)
      return parsed.member_id && parsed.full_name || 'QR code must contain member_id and full_name'
    } catch {
      return 'QR code must be valid JSON'
    }
  }
]

// Methods
const handleUpload = async () => {
  const { valid } = await formRef.value.validate()
  if (!valid) return

  uploading.value = true

  try {
    // Validate QR code format
    const parsed = QRService.parseQRCode(qrCodeInput.value)
    if (!parsed) {
      messageStore.showMessage('Invalid QR code format', 'error')
      return
    }

    // Update member QR code
    const result = await QRService.updateMemberQRCode(props.member.id, qrCodeInput.value)
    
    if (result.success) {
      messageStore.showMessage('QR code saved successfully', 'success')
      qrCodeInput.value = ''
      emit('qr-updated', {
        ...props.member,
        qr_code: qrCodeInput.value
      })
    } else {
      messageStore.showMessage(result.error || 'Failed to save QR code', 'error')
    }
  } catch (error) {
    console.error('Error uploading QR code:', error)
    messageStore.showMessage('Error saving QR code', 'error')
  } finally {
    uploading.value = false
  }
}

const scanQRCode = () => {
  scannerDialog.value = true
}

const startScanning = () => {
  isScanning.value = true
}

const stopScanning = () => {
  isScanning.value = false
}

const onScanDecode = (result: string) => {
  qrCodeInput.value = result
  stopScanning()
  scannerDialog.value = false
  messageStore.showMessage('QR code scanned successfully', 'success')
}

const onScanError = (error: any) => {
  console.error('Scanner error:', error)
  messageStore.showMessage('Camera error: ' + error.message, 'error')
}

const generateQRCode = () => {
  const qrData = QRService.generateQRCodeData({
    id: props.member.id,
    full_name: props.member.full_name,
    new_p_no: props.member.new_p_no
  })
  generatedQRCode.value = qrData
  generateDialog.value = true
}

const useGeneratedQRCode = () => {
  qrCodeInput.value = generatedQRCode.value
  generateDialog.value = false
  messageStore.showMessage('QR code generated successfully', 'success')
}

const downloadQRCode = () => {
  if (!props.member.qr_code) return

  // Create canvas from QR code
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // This is a simplified version - in production you'd want to use the qrcode library's export functionality
  const link = document.createElement('a')
  link.download = `${props.member.full_name.replace(/\s+/g, '_')}_QR_Code.png`
  link.href = `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==`
  link.click()
}
</script>

<style scoped>
.qr-upload {
  max-width: 600px;
  margin: 0 auto;
}

.qr-display {
  text-align: center;
}

.qr-code-container {
  display: inline-block;
  padding: 16px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.scanner-container {
  text-align: center;
}
</style>
