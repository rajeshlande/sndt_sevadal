<template>
  <v-card>
    <v-form ref="form" @submit.prevent="handleSubmit">
    <v-row>
      <v-col cols="12">
        <v-alert
          type="info"
          variant="tonal"
          class="mb-4"
        >
          <v-icon class="mr-2">mdi-information</v-icon>
          Collecting ID Card: {{ card.full_name }}
        </v-alert>
      </v-col>
      
      <v-col cols="12" md="6">
        <v-text-field
          v-model="cardSearch"
          label="Card Search"
          placeholder="Search by card number or scan QR code..."
          prepend-inner-icon="mdi-magnify"
          variant="outlined"
          density="compact"
          clearable
          :loading="loading"
          @update:model-value="searchCard"
        >
          <template #append>
            <v-btn
              icon="mdi-qrcode-scan"
              variant="text"
              @click="showQRScanner"
            />
          </template>
        </v-text-field>
      </v-col>
      
      <v-col cols="12" md="6">
        <v-text-field
          v-model="card.full_name"
          label="Member Name"
          variant="outlined"
          density="compact"
          readonly
        />
      </v-col>
      
      <v-col cols="12" md="6">
        <v-text-field
          v-model="card.new_p_no"
          label="P Number"
          variant="outlined"
          density="compact"
          readonly
        />
      </v-col>
      
      <v-col cols="12" md="6">
        <v-text-field
          v-model="card.contact_no"
          label="Contact Number"
          variant="outlined"
          density="compact"
          readonly
        />
      </v-col>
      
      <v-col cols="12" md="6">
        <v-text-field
          v-model="formData.collected_by"
          label="Collected By"
          variant="outlined"
          density="compact"
          placeholder="Name of person who collected the card"
          :rules="[v => !!v || 'Collected by name is required']"
        />
      </v-col>
      
      <v-col cols="12">
        <v-select
          v-model="formData.collection_reason"
          label="Collection Reason"
          :items="collectionReasons"
          item-title="label"
          item-value="value"
          variant="outlined"
          density="compact"
          :rules="[v => !!v || 'Collection reason is required']"
        />
      </v-col>
      
      <v-col cols="12">
        <v-textarea
          v-model="formData.notes"
          label="Additional Notes"
          variant="outlined"
          rows="3"
          placeholder="Any additional information about the card collection..."
        />
      </v-col>
    </v-row>
    
    <v-card-actions class="mt-4">
      <v-spacer />
      <v-btn @click="$emit('cancel')">Cancel</v-btn>
      <v-btn 
        color="warning" 
        @click="handleSubmit"
        :loading="loading"
        :disabled="!formData.collection_reason"
      >
        Collect Card
      </v-btn>
    </v-card-actions>
  </v-form>
  
  <!-- QR Scanner Dialog -->
  <QRScannerDialog 
    v-model="showQRDialog"
    @qr-scanned="handleQRScanned"
  />
  </v-card>
</template>

<script setup lang="ts">
import { useMessageStore } from '@/stores/message'
import { getTodayIST } from '@/utils/dateUtils'

const messageStore = useMessageStore()

import { ref, onMounted } from 'vue'
import { useIDCardsStore } from '@/stores/idCards'
import { supabase } from '@/lib/supabase'
import { QRScanner, isCameraAvailable } from '@/utils/qrScanner'
import QRScannerDialog from '@/components/common/QRScannerDialog.vue'
import type { IDCard } from '@/types/idCard'

interface Props {
  card: IDCard
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'card-collected': [value: { success: boolean; data?: any; error?: string }]
  'cancel': []
}>()

// Store
const idCardsStore = useIDCardsStore()

// Form data
const formData = ref({
  collection_reason: '',
  collected_by: '',
  notes: ''
})

const loading = ref(false)
const scanning = ref(false)
const cardSearch = ref('')
const showQRDialog = ref(false)

// Collection reasons
const collectionReasons = [
  { label: 'Member Left Organization', value: 'Member Left Organization' },
  { label: 'Card Replacement', value: 'Card Replacement' },
  { label: 'Card Damaged', value: 'Card Damaged' },
  { label: 'Card Lost', value: 'Card Lost' },
  { label: 'Membership Expired', value: 'Membership Expired' },
  { label: 'Other', value: 'Other' }
]

// Methods
const searchCard = async (query: string) => {
  cardSearch.value = query
  
  // Check if query looks like a QR code
  if (query && (query.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i) || 
      query.includes('qr_code=') || 
      query.length > 20)) {
    await searchByQRCode(query)
    return
  }
  
  if (!query) {
    return
  }
  
  loading.value = true
  try {
    // Search by card number
    const { data: card } = await supabase
      .from('id_cards')
      .select('*')
      .eq('card_number', query)
      .single()
    
    if (card) {
      // Update the card prop to trigger reactivity
      Object.assign(props.card, card)
    }
  } catch (error) {
    console.error('Error searching card:', error)
  } finally {
    loading.value = false
  }
}

const startQRScan = async () => {
  if (!isCameraAvailable()) {
    // Fallback to manual entry
    const result = await QRScanner.requestManualQRCode()
    if (result.success && result.data) {
      await searchByQRCode(result.data)
    }
    return
  }

  scanning.value = true
  try {
    // Create scanner instance
    const scanner = new QRScanner()
    
    // Start scanning
    const result = await scanner.startScanning()
    
    if (result.success && result.data) {
      await searchByQRCode(result.data)
    } else {
      messageStore.showMessage(result.error || 'QR scan failed', 'error')
    }
  } catch (error) {
    console.error('Error scanning QR:', error)
    messageStore.showMessage('Error accessing camera', 'error')
  } finally {
    scanning.value = false
  }
}

const searchByQRCode = async (qrCode: string) => {
  loading.value = true
  try {
    // Search card by QR code
    const { data: card } = await supabase
      .from('id_cards')
      .select('*')
      .eq('qr_code', qrCode)
      .single()
    
    if (card) {
      // Update the card prop to trigger reactivity
      Object.assign(props.card, card)
    } else {
      messageStore.showMessage('Card not found with this QR code', 'error')
    }
  } catch (error) {
    console.error('Error searching by QR code:', error)
    messageStore.showMessage('Error searching for card', 'error')
  } finally {
    loading.value = false
  }
}

const showQRScanner = () => {
  showQRDialog.value = true
}

const handleQRScanned = async (qrCode: string) => {
  showQRDialog.value = false
  await searchByQRCode(qrCode)
}

const handleSubmit = async () => {
  if (!formData.value.collection_reason || !formData.value.collected_by) {
    return
  }
  
  loading.value = true
  
  try {
    const result = await idCardsStore.updateCardStatus(props.card.id, {
      status: 'Collected',
      collection_reason: formData.value.collection_reason,
      collected_by: formData.value.collected_by,
      collected_date: getTodayIST(), // Today's date (IST — skills audit MW-1)
      notes: formData.value.notes
    })
    
    emit('card-collected', result)
    
    if (result.success) {
      resetForm()
    }
  } catch (error) {
    console.error('Error collecting card:', error)
  } finally {
    loading.value = false
  }
}

const resetForm = () => {
  formData.value = {
    collection_reason: '',
    collected_by: '',
    notes: ''
  }
}

onMounted(() => {
  // Pre-fill collected_by with card holder's name
  if (props.card) {
    formData.value.collected_by = props.card.full_name
  }
})
</script>

<style scoped>
.v-alert {
  border-radius: 8px;
}
</style>
