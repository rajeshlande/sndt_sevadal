<template>
  <v-container fluid class="pa-4">
    <!-- Unauthorized Message -->
    <v-card v-if="!canView && !loading" class="mb-4">
      <v-card-text class="text-center">
        <v-icon
          icon="mdi-shield-lock"
          size="64"
          color="warning"
          class="mb-4"
        ></v-icon>
        <h2 class="text-h5 mb-2">Access Restricted</h2>
        <p class="text-body-1 mb-4">
          Please log in to view member details.
        </p>
        <v-btn
          color="primary"
          @click="$router.push('/login')"
        >
          Go to Login
        </v-btn>
      </v-card-text>
    </v-card>

    <!-- Member Details Card -->
    <v-card v-if="!loading && canView">
      <v-card-title class="d-flex justify-space-between align-center">
        <span class="text-h5">Member Details</span>
        <v-spacer></v-spacer>
        <v-btn icon @click="$router.back()">
          <v-icon>mdi-close</v-icon>
        </v-btn>
      </v-card-title>

      <v-card-text>
        <v-row>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.full_name"
              label="Full Name"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.new_p_no"
              label="New P No"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.father_name"
              label="Father's Name"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.contact_no"
              label="Contact Number"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.date_of_birth"
              label="Date of Birth"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.date_of_admission"
              label="Date of Admission"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.qualification"
              label="Qualification"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.occupation"
              label="Occupation"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.address"
              label="Address"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.blood_group"
              label="Blood Group"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.date_of_belt_badges"
              label="Date of Belt Badges"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.remarks"
              label="Remarks"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.date_of_enrollment"
              label="Date of Enrollment"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.gender"
              label="Gender"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.email"
              label="Email"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.status"
              label="Status"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.designation"
              label="Designation"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="unitsStore.getUnitName(member?.unit_id || '')"
              label="Unit"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.group_local || 'Not specified'"
              label="Seva Group"
              readonly
              variant="outlined"
            ></v-text-field>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              :model-value="member?.qr_code || 'Not assigned'"
              label="QR Code"
              readonly
              variant="outlined"
              :append-inner-icon="member?.qr_code ? 'mdi-qrcode' : 'mdi-qrcode-off'"
            >
              <template v-slot:append-inner>
                <v-icon 
                  v-if="member?.qr_code"
                  color="success"
                  @click="copyQRCode"
                  class="cursor-pointer"
                >
                  mdi-content-copy
                </v-icon>
              </template>
            </v-text-field>
          </v-col>
        </v-row>
      </v-card-text>

      <v-card-actions class="justify-end">
        <v-btn color="primary" @click="$router.back()">Back</v-btn>
        <v-btn
          v-if="canEdit"
          color="secondary"
          @click="editMember"
        >
          Edit
        </v-btn>
      </v-card-actions>
    </v-card>

    <!-- Loading State -->
    <v-row v-if="loading" justify="center" align="center" class="fill-height">
      <v-col cols="12" class="text-center">
        <v-progress-circular
          indeterminate
          color="primary"
          size="64"
        ></v-progress-circular>
      </v-col>
    </v-row>

    <!-- Snackbar -->
    <v-snackbar
      v-model="snackbar.show"
      :color="snackbar.color"
      :timeout="6000"
    >
      {{ snackbar.text }}
      <template v-slot:actions>
        <v-btn
          variant="text"
          @click="snackbar.show = false"
        >
          Close
        </v-btn>
      </template>
    </v-snackbar>
  </v-container>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSevadalMembersStore } from '@/stores/sevadalMembers'
import { useAuthStore } from '@/stores/auth'
import { useUnitsStore } from '@/stores/units'
import { supabase } from '@/lib/supabase'
import type { Member } from '@/types/sevadalMember'

const route = useRoute()
const router = useRouter()
const store = useSevadalMembersStore()
const authStore = useAuthStore()
const unitsStore = useUnitsStore()
const member = ref<Member | null>(null)
const loading = ref(true)
const canEdit = ref(false)
const canView = ref(false)
const snackbar = ref({
  show: false,
  text: '',
  color: 'error'
})

const showError = (message: string) => {
  snackbar.value = {
    show: true,
    text: message,
    color: 'error'
  }
}

const checkUserPermissions = async () => {
  try {
    const user = authStore.user
    if (!user?.id) {
      showError('Please log in to view member details')
      return false
    }

    const { data: userData, error } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single()

    if (error) throw error

    // All authenticated users can view
    canView.value = true

    // Only admin and sevadal_adhikari can edit
    const allowedRoles = ['admin', 'sevadal_adhikari']
    const userRole = userData?.role as string
    canEdit.value = Boolean(userRole && allowedRoles.includes(userRole))
    
    return true
  } catch (error) {
    console.error('Error checking user permissions:', error)
    showError('Failed to verify permissions')
    return false
  }
}

const isMember = (data: unknown): data is Member => {
  if (!data || typeof data !== 'object') return false
  const member = data as Member
  return (
    typeof member.id === 'string' &&
    typeof member.full_name === 'string' &&
    typeof member.created_at === 'string' &&
    typeof member.updated_at === 'string' &&
    typeof member.status === 'string'
  )
}

const loadMemberDetails = async (id: string) => {
  try {
    const { data: foundMember, error } = await supabase
      .from('sevadal_members')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error

    if (foundMember && isMember(foundMember)) {
      member.value = foundMember
    } else {
      member.value = null
    }
  } catch (err) {
    console.error('Error loading member details:', err)
    // Handle error appropriately
  }
}

// Get member details using the ID
onMounted(async () => {
  try {
    // First check if user has permission to view
    const hasPermission = await checkUserPermissions()
    if (!hasPermission) {
      loading.value = false
      return
    }

    const memberId = route.params.id as string
    await store.fetchMembers() // Ensure we have the latest data
    await unitsStore.fetchUnits() // Fetch units data
    await loadMemberDetails(memberId)
  } catch (error) {
    console.error('Error loading member details:', error)
    showError('Failed to load member details')
    router.push('/sevadal-members')
  } finally {
    loading.value = false
  }
})

const editMember = () => {
  if (member.value && canEdit.value) {
    router.push({ name: 'edit-sevadal-member', params: { id: member.value.id } })
  }
}

const copyQRCode = async () => {
  if (member.value?.qr_code) {
    try {
      await navigator.clipboard.writeText(member.value.qr_code)
      // Show success message
      snackbar.value = {
        show: true,
        text: 'QR Code copied to clipboard!',
        color: 'success'
      }
    } catch (error) {
      console.error('Failed to copy QR code:', error)
      showError('Failed to copy QR code')
    }
  }
}
</script>

<style scoped>
.v-card {
  margin-bottom: 24px;
}
</style>
