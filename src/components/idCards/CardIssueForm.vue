<template>
  <v-form validate-on="blur lazy" @input="isDirty = true" @change="isDirty = true" ref="form" @submit.prevent="handleSubmit">
      <v-alert v-if="formErrorSummary" type="error" role="alert" class="mb-4">{{ formErrorSummary }}</v-alert>
    <v-row>
      <v-col cols="12" md="6">
        <v-text-field
          v-model="memberSearch"
          label="Member Search"
          placeholder="Search member"
          prepend-inner-icon="mdi-magnify"
          variant="outlined"
          density="compact"
          clearable
          :loading="loading"
          @update:model-value="searchMembers"
        >
          <template #append>
            <v-btn
              icon="mdi-qrcode-scan" aria-label="Scan QR code"
              variant="text"
              @click="showQRScanner"
            />
          </template>
        </v-text-field>
        
        <v-list v-if="searchResults.length > 0" class="mt-2" max-height="200">
          <v-list-item
            v-for="member in searchResults"
            :key="member.id"
            @click="selectMember(member)"
            class="member-item"
          >
            <v-list-item-title>
              {{ member.full_name }}
              <v-chip size="x-small" class="ml-2">{{ member.new_p_no }}</v-chip>
            </v-list-item-title>
            <v-list-item-subtitle>
              {{ member.contact_no || 'No contact' }}
            </v-list-item-subtitle>
          </v-list-item>
        </v-list>

        <IDCardPreview
          v-if="selectedMember"
          :member="selectedMember"
          :qr-value="formData.qr_code || selectedMember.qr_code || selectedMember.id"
          class="mt-4"
        />
      </v-col>
      
      <v-col cols="12" md="6">
        <v-text-field
          v-model="formData.card_number"
          label="Card Number"
          variant="outlined"
          density="compact"
          readonly
          :loading="loading"
        />
        
        <v-btn
          v-if="!formData.card_number"
          color="primary"
          variant="outlined"
          block
          class="mt-2"
          @click="generateCardNumber"
          :loading="loading"
        >
          <v-icon start>mdi-cog</v-icon>
          Generate Card Number
        </v-btn>
      </v-col>
      
      <v-col cols="12" md="6">
        <v-text-field
          v-model="formData.qr_code"
          label="QR Code"
          variant="outlined"
          density="compact"
          readonly
          :loading="loading"
        />
        
        <v-btn
          v-if="!formData.qr_code && selectedMember?.qr_code"
          color="secondary"
          variant="outlined"
          block
          class="mt-2"
          @click="useMemberQRCode"
          :loading="loading"
        >
          <v-icon start>mdi-qrcode</v-icon>
          Use Member QR Code
        </v-btn>
      </v-col>
      
      <v-col cols="12" md="6">
        <v-text-field
          v-model="formData.full_name"
          label="Full Name"
          variant="outlined"
          density="compact"
          readonly
          :loading="loading"
        />
      </v-col>
      
      <v-col cols="12" md="6">
        <v-text-field
          v-model="formData.new_p_no"
          label="P Number"
          variant="outlined"
          density="compact"
          readonly
          :loading="loading"
        />
      </v-col>
      
      <v-col cols="12" md="6">
        <v-text-field
          v-model="formData.contact_no"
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
          placeholder="Name of person collecting the card"
          :rules="[v => !!v || 'Collected by name is required']"
        />
      </v-col>
      
      <v-col cols="12" md="6">
        <v-text-field
          v-model="formData.expiry_date"
          label="Expiry Date (Optional)"
          type="date"
          variant="outlined"
          density="compact"
          :loading="loading"
        />
      </v-col>
      
      <v-col cols="12">
        <v-textarea
          v-model="formData.notes"
          label="Notes"
          variant="outlined"
          rows="3"
          placeholder="Notes (optional)"
          :loading="loading"
        />
      </v-col>
    </v-row>
    
    <v-card-actions class="mt-4">
      <v-spacer />
      <v-btn @click="$emit('cancel')">Cancel</v-btn>
      <v-btn 
        color="primary" 
        @click="handleSubmit"
        :loading="loading"
        :disabled="!isFormValid"
      >
        {{ isReplacement ? 'Replace Card' : 'Issue Card' }}
      </v-btn>
    </v-card-actions>
  </v-form>
  
  <!-- QR Scanner Dialog -->
  <QRScannerDialog 
    v-model="showQRDialog"
    @qr-scanned="handleQRScanned"
  />
</template>

<script setup lang="ts">
import { useMessageStore } from '@/stores/message'

const messageStore = useMessageStore()

import { useUnsavedGuard } from '@/composables/useUnsavedGuard'
import { ref, computed, watch, onMounted } from 'vue'
import { useSevadalMembersStore } from '@/stores/sevadalMembers'
import { useIDCardsStore } from '@/stores/idCards'
import { IDCardService } from '@/services/idCardService'
import { supabase } from '@/lib/supabase'
import { QRScanner, isCameraAvailable, isMobileDevice } from '@/utils/qrScanner'
import QRScannerDialog from '@/components/common/QRScannerDialog.vue'
import IDCardPreview from '@/components/idCards/IDCardPreview.vue'
import type { Member } from '@/types/sevadalMember'

interface Props {
  memberData?: any
  isReplacement?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  isReplacement: false
})

const emit = defineEmits<{
  'card-issued': [value: { success: boolean; data?: any; error?: string }]
  'cancel': []
  'trigger-collection': [card: any]
}>()

// Stores
const membersStore = useSevadalMembersStore()
const idCardsStore = useIDCardsStore()

// Form data
const formData = ref({
  member_id: '',
  card_number: '',
  qr_code: '',
  full_name: '',
  new_p_no: '',
  contact_no: '',
  expiry_date: '',
  notes: '',
  collected_by: ''
})
const isDirty = ref(false)
const form = ref<{ validate: () => Promise<{ valid: boolean; errors: { id?: string; errorMessages: string[] }[] }> } | null>(null)
const formErrorSummary = ref('')
useUnsavedGuard(isDirty)

const selectedMember = ref<Member | null>(null)
const searchResults = ref<Member[]>([])
const loading = ref(false)
watch(loading, (v: boolean) => { if (!v) isDirty.value = false })
const scanning = ref(false)
const memberSearch = ref('')
const showQRDialog = ref(false)

// Computed
const isFormValid = computed(() => {
  return formData.value.member_id && 
         formData.value.card_number && 
         formData.value.qr_code && 
         formData.value.full_name &&
         formData.value.collected_by
})

// Methods
const showQRScanner = () => {
  showQRDialog.value = true
}

const handleQRScanned = async (qrCode: string) => {
  showQRDialog.value = false
  await searchByQRCode(qrCode)
}

// Methods
const searchMembers = async (query: string) => {
  memberSearch.value = query
  
  // Check if query looks like a QR code (UUID format or specific pattern)
  if (query && (query.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i) || 
      query.includes('qr_code=') || 
      query.length > 20)) {
    await searchByQRCode(query)
    return
  }
  
  if (!query) {
    searchResults.value = []
    return
  }
  
  loading.value = true
  try {
    await membersStore.fetchMembersPaginated({
      search: query,
      statusFilter: ['Active', 'Inactive', 'Deleted'],
      genderFilter: '',
      page: 1,
      itemsPerPage: 10
    })
    searchResults.value = membersStore.members || []
  } catch (error) {
    console.error('Error searching members:', error)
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
    // First, search existing card by QR code (to check if card already exists)
    const { data: card, error: cardError } = await supabase
      .from('id_cards')
      .select('*')
      .eq('qr_code', qrCode)
      .maybeSingle()
    
    if (card) {
      // Card exists - check if it's already issued
      if (card.status === 'Issued' || card.status === 'Active') {
        // Card is already issued - trigger collection
        const confirmed = confirm(
          `ID Card already issued!\n\n` +
          `Card Number: ${card.card_number}\n` +
          `Holder: ${card.full_name}\n` +
          `Status: ${card.status}\n\n` +
          `Do you want to collect this card?`
        )
        
        if (confirmed) {
          // Emit event to trigger collection
          emit('trigger-collection', card)
        }
        return
      }
      
      // Card exists but not issued (collected, lost, etc.) - proceed with reissue
      const { data: cardMember } = await supabase
        .from('sevadal_members')
        .select('*')
        .eq('id', card.member_id as string)
        .single()
      
      if (cardMember) {
        searchResults.value = [cardMember as unknown as Member]
        selectMember(cardMember as unknown as Member)
        
        // Show notification that this is a reissue
        messageStore.showMessage(`Card found for ${cardMember.full_name}. This will be a reissue of existing card.`, 'info')
      }
      return
    }
    
    // No existing card found - search member by QR code
    const { data: member, error: memberError } = await supabase
      .from('sevadal_members')
      .select('*')
      .eq('qr_code', qrCode)
      .maybeSingle()
    
    if (member) {
      searchResults.value = [member as unknown as Member]
      selectMember(member as unknown as Member)
    } else {
      messageStore.showMessage('No member or card found with this QR code', 'error')
    }
  } catch (error) {
    console.error('Error searching by QR code:', error)
    messageStore.showMessage('Error searching QR code', 'error')
  } finally {
    loading.value = false
  }
}

const selectMember = (member: Member) => {
  selectedMember.value = member
  formData.value.member_id = member.id
  formData.value.full_name = member.full_name
  formData.value.new_p_no = member.new_p_no || ''
  formData.value.contact_no = member.contact_no || ''
  
  // Use member's P-number as card number
  if (member.new_p_no) {
    formData.value.card_number = member.new_p_no
  }
  
  // Use member's QR code if available
  if (member.qr_code) {
    formData.value.qr_code = member.qr_code
  }
  
  // Default collected_by to member's name
  formData.value.collected_by = member.full_name
  
  searchResults.value = []
}

const generateCardNumber = () => {
  formData.value.card_number = IDCardService.generateCardNumber()
}

const useMemberQRCode = () => {
  if (selectedMember.value?.qr_code) {
    formData.value.qr_code = selectedMember.value.qr_code
  }
}

const handleSubmit = async () => {
  if (!isFormValid.value) {
    const { errors } = await form.value!.validate()
    formErrorSummary.value = (errors ?? []).flatMap((e: { errorMessages?: string[] }) => e.errorMessages ?? []).join(' ')
    const firstId = (errors ?? [])[0]?.id
    if (firstId) document.getElementById(firstId)?.focus()
    return
  }
  formErrorSummary.value = ''
  
  loading.value = true
  
  try {
    const result = await idCardsStore.issueCard({
      member_id: formData.value.member_id,
      card_number: formData.value.card_number,
      qr_code: formData.value.qr_code,
      full_name: formData.value.full_name,
      new_p_no: formData.value.new_p_no,
      contact_no: formData.value.contact_no,
      expiry_date: formData.value.expiry_date || undefined,
      notes: formData.value.notes,
      collected_by: formData.value.collected_by
    })
    
    emit('card-issued', result)
    
    if (result.success) {
      resetForm()
    }
  } catch (error) {
    console.error('Error issuing card:', error)
  } finally {
    loading.value = false
  }
}

const resetForm = () => {
  formData.value = {
    member_id: '',
    card_number: '',
    qr_code: '',
    full_name: '',
    new_p_no: '',
    contact_no: '',
    expiry_date: '',
    notes: '',
    collected_by: ''
  }
  selectedMember.value = null
  searchResults.value = []
}

// Initialize with member data if provided
watch(() => props.memberData, (newData) => {
  if (newData) {
    formData.value.member_id = newData.member_id
    formData.value.full_name = newData.full_name
    formData.value.new_p_no = newData.new_p_no || ''
    formData.value.contact_no = newData.contact_no || ''
    
    // Generate new card number for replacement
    formData.value.card_number = IDCardService.generateCardNumber()
    
    // Use member's QR code if available
    if (newData.qr_code) {
      formData.value.qr_code = newData.qr_code
    }
  }
}, { immediate: true })

onMounted(() => {
  // Generate initial card number if not replacement
  if (!props.isReplacement) {
    formData.value.card_number = IDCardService.generateCardNumber()
  }
})
</script>

<style scoped>
.member-item {
  cursor: pointer;
}

@media (hover: hover) and (pointer: fine) {
  .member-item:hover {
    background-color: var(--color-background);
  }
}

.member-item:active {
  background-color: var(--color-surface-muted);
}

.v-list {
  border: 1px solid var(--color-border);
  border-radius: 4px;
}
</style>
