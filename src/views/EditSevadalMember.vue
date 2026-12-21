<template>
  <v-container fluid class="pa-4">
    <v-card>
      <v-card-title class="d-flex justify-space-between align-center">
        <span class="text-h5">Edit Member</span>
        <v-spacer></v-spacer>
        <v-btn icon @click="$router.back()">
          <v-icon>mdi-close</v-icon>
        </v-btn>
      </v-card-title>

      <v-card-text>
        <v-form ref="form" v-model="isFormValid" @submit.prevent="saveMember" validate-on="blur lazy" @input="isDirty = true" @change="isDirty = true">
      <v-alert v-if="formErrorSummary" type="error" role="alert" class="mb-4">{{ formErrorSummary }}</v-alert>
          <v-row>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="memberForm.full_name"
                label="Full Name"
                required
                variant="outlined"
                inputmode="text"
                autocomplete="name"
                enterkeyhint="next"
              ></v-text-field>
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="memberForm.new_p_no"
                label="New P No"
                required
                variant="outlined"
                inputmode="numeric"
                enterkeyhint="next"
              ></v-text-field>
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="memberForm.father_name"
                label="Father's Name"
                required
                variant="outlined"
                inputmode="text"
                enterkeyhint="next"
              ></v-text-field>
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="memberForm.contact_no"
                label="Contact Number"
                required
                variant="outlined"
                type="tel"
                inputmode="tel"
                autocomplete="tel"
                enterkeyhint="next"
              ></v-text-field>
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="memberForm.date_of_birth"
                label="Date of Birth"
                type="date"
                required
                variant="outlined"
              ></v-text-field>
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="memberForm.date_of_admission"
                label="Date of Admission"
                type="date"
                required
                variant="outlined"
              ></v-text-field>
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="memberForm.qualification"
                label="Qualification"
                variant="outlined"
              ></v-text-field>
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="memberForm.occupation"
                label="Occupation"
                variant="outlined"
              ></v-text-field>
            </v-col>
            <v-col cols="12" md="6">
              <v-textarea
                v-model="memberForm.address"
                label="Address"
                rows="2"
                variant="outlined"
              ></v-textarea>
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="memberForm.blood_group"
                label="Blood Group"
                variant="outlined"
              ></v-text-field>
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="memberForm.date_of_belt_badges"
                label="Date of Belt Badges"
                type="date"
                variant="outlined"
              ></v-text-field>
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="memberForm.remarks"
                label="Remarks"
                variant="outlined"
              ></v-text-field>
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="memberForm.date_of_enrollment"
                label="Date of Enrollment"
                type="date"
                variant="outlined"
              ></v-text-field>
            </v-col>
            <v-col cols="12" md="6">
              <v-select
                v-model="memberForm.gender"
                :items="['male', 'female', 'other']"
                label="Gender"
                variant="outlined"
              ></v-select>
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="memberForm.email"
                label="Email"
                type="email"
                variant="outlined"
              ></v-text-field>
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="memberForm.designation"
                label="Designation"
                variant="outlined"
              ></v-text-field>
            </v-col>
            <v-col cols="12" md="6">
              <v-select
                v-model="memberForm.status"
                :items="['Active', 'Inactive', 'Deleted']"
                label="Status"
                variant="outlined"
              ></v-select>
            </v-col>
            <v-col cols="12" md="6">
              <v-select
                v-model="memberForm.unit_id"
                :items="unitsStore.units"
                item-title="name"
                item-value="id"
                label="Unit"
                variant="outlined"
                :loading="unitsStore.loading"
                :disabled="unitsStore.loading"
              >
                <template v-slot:item="{ props, item }">
                  <v-list-item v-bind="props">
                    <v-list-item-title>
                      {{ item.name ? `Unit ${item.number} - ${item.name}` : `Unit ${item.number}` }}
                    </v-list-item-title>
                  </v-list-item>
                </template>
              </v-select>
            </v-col>
            <v-col cols="12" md="6">
              <v-select
                v-model="memberForm.group_local"
                :items="['Group A', 'Group B']"
                label="Seva Group"
                variant="outlined"
                clearable
              ></v-select>
            </v-col>
          </v-row>
        </v-form>
      </v-card-text>

      <v-card-actions class="justify-end">
        <v-btn color="primary" @click="$router.back()">Cancel</v-btn>
        <v-btn
          color="success"
          @click="saveMember"
          :loading="loading"
          :disabled="!isFormValid"
        >
          Save Changes
        </v-btn>
      </v-card-actions>
    </v-card>

    <!-- Snackbar for messages -->
    <v-snackbar
      v-model="snackbar.show"
      :color="snackbar.color"
      :timeout="3000"
    >
      {{ snackbar.text }}
    </v-snackbar>
  </v-container>
</template>

<script setup lang="ts">
import { useUnsavedGuard } from '@/composables/useUnsavedGuard'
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
const loading = ref(false)
const isDirty = ref(false)
const form = ref<{ validate: () => Promise<{ valid: boolean; errors: { id?: string; errorMessages: string[] }[] }> } | null>(null)
const formErrorSummary = ref('')
useUnsavedGuard(isDirty)
const isFormValid = ref(false)
const snackbar = ref({
  show: false,
  text: '',
  color: 'success'
})

const memberForm = ref<Partial<Member>>({
  id: '',
  full_name: '',
  status: 'Active' as const,
  new_p_no: '',
  father_name: '',
  contact_no: '',
  date_of_birth: '',
  date_of_admission: '',
  qualification: '',
  occupation: '',
  address: '',
  blood_group: '',
  date_of_belt_badges: '',
  remarks: '',
  date_of_enrollment: '',
  gender: '',
  email: '',
  designation: '',
  unit_id: ''
})

const showError = (message: string) => {
  snackbar.value = {
    show: true,
    text: message,
    color: 'error'
  }
}

const showSuccess = (message: string) => {
  snackbar.value = {
    show: true,
    text: message,
    color: 'success'
  }
}

const checkUserRole = async () => {
  try {
    const user = authStore.user
    if (!user?.id) {
      showError('Please log in to edit members')
      router.push('/sevadal-members')
      return false
    }

    const { data: userData, error } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single()

    if (error) throw error

    const allowedRoles = ['admin', 'sevadal_adhikari']
    const userRole = userData?.role as string
    if (!userRole || !allowedRoles.includes(userRole)) {
      showError('You do not have permission to edit members. Please contact your Sevadal Adhikari.')
      router.push('/sevadal-members')
      return false
    }
    return true
  } catch (error) {
    console.error('Error checking user role:', error)
    showError('Failed to verify permissions')
    router.push('/sevadal-members')
    return false
  }
}

onMounted(async () => {
  try {
    // First check if user has permission
    const hasPermission = await checkUserRole()
    if (!hasPermission) return

    const memberId = route.params.id as string
    await store.fetchMembers()
    await unitsStore.fetchUnits()
    const foundMember = store.members.find(m => m.id === memberId)
    
    if (foundMember) {
      setMemberData(foundMember)
    } else {
      showError('Member not found')
      router.push('/sevadal-members')
    }
  } catch (error) {
    console.error('Error loading member:', error)
    showError('Failed to load member details')
    router.push('/sevadal-members')
  }
})

const setMemberData = (foundMember: Member) => {
  memberForm.value = {
    id: foundMember.id,
    full_name: foundMember.full_name,
    status: foundMember.status as 'Active' | 'Inactive' | 'Deleted',
    new_p_no: foundMember.new_p_no,
    father_name: foundMember.father_name,
    contact_no: foundMember.contact_no,
    date_of_birth: foundMember.date_of_birth,
    date_of_admission: foundMember.date_of_admission,
    qualification: foundMember.qualification,
    occupation: foundMember.occupation,
    address: foundMember.address,
    blood_group: foundMember.blood_group,
    date_of_belt_badges: foundMember.date_of_belt_badges,
    remarks: foundMember.remarks,
    date_of_enrollment: foundMember.date_of_enrollment,
    gender: foundMember.gender,
    email: foundMember.email,
    designation: foundMember.designation,
    unit_id: foundMember.unit_id
  }
}

const saveMember = async () => {
  if (!isFormValid.value) {
    const { errors } = await form.value!.validate()
    formErrorSummary.value = (errors ?? []).flatMap((e: { errorMessages?: string[] }) => e.errorMessages ?? []).join(' ')
    const firstId = (errors ?? [])[0]?.id
    if (firstId) document.getElementById(firstId)?.focus()
    return
  }
  formErrorSummary.value = ''

  try {
    // Check permission again before saving
    const hasPermission = await checkUserRole()
    if (!hasPermission) return

    loading.value = true
    const memberId = route.params.id as string
    await store.updateMember(memberId, memberForm.value)
    showSuccess('Member updated successfully')
    isDirty.value = false
    router.push('/sevadal-members')
  } catch (error) {
    console.error('Error updating member:', error)
    showError('Failed to update member')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.v-card {
  margin-bottom: 24px;
}
</style> 