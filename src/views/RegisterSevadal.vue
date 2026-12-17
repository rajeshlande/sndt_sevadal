<template>
  <v-container fluid class="register-container">
    <v-row class="justify-center">
      <v-col cols="12" md="10" lg="8">
        <v-card class="registration-card" elevation="2">
          <v-card-title class="text-h4 text-center py-3">
            Sevadal Registration
          </v-card-title>
          
          <v-card-text>
            <v-form ref="form" v-model="isFormValid" @submit.prevent="handleSubmit">
              <!-- Name Field -->
              <v-text-field
                v-model="formData.full_name"
                label="Full Name"
                :rules="[v => !!v || 'Full name is required']"
                required
                density="comfortable"
                inputmode="text"
                enterkeyhint="next"
                autocomplete="name"
                variant="outlined"
              />
              
              <!-- Gender Field -->
              <v-select
                v-model="formData.gender"
                :items="['male', 'female']"
                label="Gender"
                :rules="[v => !!v || 'Gender is required']"
                required
                density="comfortable"
                variant="outlined"
              />
              
              <!-- Unit Field -->
              <v-select
                v-model="formData.unit_id"
                :items="unitsStore.units"
                item-title="name"
                item-value="id"
                label="Unit"
                :loading="unitsStore.loading"
                :disabled="unitsStore.loading"
                :rules="[v => !!v || 'Unit selection is required']"
                required
                density="comfortable"
                variant="outlined"
              >
                <template v-slot:item="{ props, item }">
                  <v-list-item v-bind="props">
                    <v-list-item-title>
                      {{ item.number && item.name ? `Unit ${item.number} - ${item.name}` : item.number ? `Unit ${item.number}` : item.name }}
                    </v-list-item-title>
                  </v-list-item>
                </template>
              </v-select>
              
              <!-- Contact Fields Row -->
              <v-row>
                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="formData.contact_no"
                    label="Contact Number"
                    density="comfortable"
                    inputmode="tel"
                    enterkeyhint="next"
                    autocomplete="tel"
                    variant="outlined"
                  />
                </v-col>
                
                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="formData.email"
                    label="Email"
                    type="email"
                    density="comfortable"
                    inputmode="email"
                    enterkeyhint="next"
                    autocomplete="email"
                    variant="outlined"
                  />
                </v-col>
              </v-row>
              
              <!-- Date Fields Row -->
              <v-row>
                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="formData.date_of_birth"
                    label="Date of Birth"
                    type="date"
                    density="comfortable"
                    variant="outlined"
                  />
                </v-col>
                
                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="formData.date_of_admission"
                    label="Date of Admission"
                    type="date"
                    density="comfortable"
                    variant="outlined"
                  />
                </v-col>
              </v-row>
              
              <!-- Basic Info Row -->
              <v-row>
                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="formData.father_name"
                    label="Father's Name"
                    density="comfortable"
                    inputmode="text"
                    enterkeyhint="next"
                    autocomplete="organization"
                    variant="outlined"
                  />
                </v-col>
                
                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="formData.qualification"
                    label="Qualification"
                    density="comfortable"
                    inputmode="text"
                    enterkeyhint="next"
                    variant="outlined"
                  />
                </v-col>
              </v-row>
              
              <!-- Occupation Row -->
              <v-row>
                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="formData.occupation"
                    label="Occupation"
                    density="comfortable"
                    inputmode="text"
                    enterkeyhint="next"
                    variant="outlined"
                  />
                </v-col>
                
                <v-col cols="12" md="6">
                  <v-select
                    v-model="formData.blood_group"
                    :items="['A+','A-','B+','B-','AB+','AB-','O+','O-']"
                    label="Blood Group"
                    density="comfortable"
                    variant="outlined"
                  />
                </v-col>
              </v-row>
              
              <!-- Status Group -->
              <v-row>
                <v-col cols="12" md="6">
                  <v-select
                    v-model="formData.status"
                    :items="['Active', 'Inactive', 'Deleted']"
                    label="Status"
                    density="comfortable"
                    variant="outlined"
                  />
                </v-col>
                
                <v-col cols="12" md="6">
                  <v-select
                    v-model="formData.group_local"
                    :items="['Group A', 'Group B']"
                    label="Seva Group"
                    density="comfortable"
                    clearable
                    variant="outlined"
                  />
                </v-col>
              </v-row>
              
              <!-- Designation Field -->
              <v-text-field
                v-model="formData.designation"
                label="Designation"
                density="comfortable"
                enterkeyhint="next"
                variant="outlined"
              />
              
              <!-- Address Field (Full Width) -->
              <v-textarea
                v-model="formData.address"
                label="Address"
                density="comfortable"
                variant="outlined"
                rows="3"
              />
              
              <!-- Additional Date Fields (Collapsible) -->
              <v-expansion-panels>
                <v-expansion-panel>
                  <v-expansion-panel-title>
                    <v-icon start>mdi-chevron-down</v-icon>
                    Additional Details
                  </v-expansion-panel-title>
                  
                  <v-expansion-panel-text>
                    <v-text-field
                      v-model="formData.new_p_no"
                      label="New P No"
                      density="comfortable"
                      inputmode="numeric"
                      enterkeyhint="next"
                      variant="outlined"
                    />
                    
                    <v-text-field
                      v-model="formData.date_of_belt_badges"
                      label="Date of Belt/Badges"
                      type="date"
                      density="comfortable"
                      variant="outlined"
                    />
                    
                    <v-text-field
                      v-model="formData.date_of_enrollment"
                      label="Date of Enrollment"
                      type="date"
                      density="comfortable"
                      variant="outlined"
                    />
                    
                    <v-text-field
                      v-model="formData.date_of_deletion"
                      label="Date of Deletion"
                      type="date"
                      density="comfortable"
                      variant="outlined"
                    />
                    
                    <v-textarea
                      v-model="formData.remarks"
                      label="Remarks"
                      density="comfortable"
                      variant="outlined"
                      rows="2"
                    />
                  </v-expansion-panel-text>
                </v-expansion-panel>
              </v-expansion-panels>
              
              <!-- Submit Buttons -->
              <div class="text-center mt-4 mb-4">
                <v-btn
                  type="submit"
                  color="primary"
                  size="large"
                  :loading="loading"
                  :disabled="!isFormValid"
                  class="register-button"
                >
                  Register Sevadal
                </v-btn>
                
                <v-btn
                  type="reset"
                  color="secondary"
                  size="large"
                  variant="outlined"
                  class="ml-2 register-button"
                  @click="handleReset"
                >
                  Reset
                </v-btn>
              </div>
            </v-form>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
import { useMessageStore } from '@/stores/message'

const messageStore = useMessageStore()

import { ref, onMounted } from 'vue'
import { useUnitsStore } from '../stores/units'
import type { Member } from '../types/sevadalMember'
import { supabase } from '../lib/supabase'

const unitsStore = useUnitsStore()
const form = ref<{ validate: () => boolean } | null>(null)
const isFormValid = ref(false)
const loading = ref(false)

const formData = ref<Partial<Member>>({
  full_name: '',
  gender: '',
  unit_id: '',
  new_p_no: '',
  date_of_admission: '',
  father_name: '',
  date_of_birth: '',
  qualification: '',
  occupation: '',
  address: '',
  contact_no: '',
  blood_group: '',
  date_of_belt_badges: '',
  remarks: '',
  date_of_enrollment: '',
  date_of_deletion: '',
  email: '',
  status: undefined,
  designation: '',
  group_local: undefined,
  created_by: undefined,
  updated_by: undefined
})

onMounted(async () => {
  await unitsStore.fetchUnits()
})

const formatDateYYYYMMDD = (dateStr: string | undefined) => {
  if (!dateStr) return undefined
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return undefined
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}${month}${day}`
}

const handleSubmit = async () => {
  if (!form.value?.validate()) return
  try {
    loading.value = true
    const payload = { ...formData.value }
    const dateFields = [
      'date_of_birth',
      'date_of_admission',
      'date_of_enrollment',
      'date_of_deletion',
      'date_of_belt_badges'
    ] as const
    dateFields.forEach(field => {
      if (!payload[field as keyof typeof payload]) {
        payload[field as keyof typeof payload] = undefined
      } else {
        payload[field as keyof typeof payload] = formatDateYYYYMMDD(payload[field as keyof typeof payload] as string) as any
      }
    })
    if (!payload.status) payload.status = undefined
    const { error } = await supabase.from('sevadal_members').insert([payload])
    if (error) throw error
    messageStore.showMessage('Registration successful!', 'success')
    handleReset()
  } catch (error) {
    messageStore.showMessage('Failed to register member. Please try again.', 'error')
  } finally {
    loading.value = false
  }
}

const handleReset = () => {
  formData.value = {
    full_name: '',
    gender: '',
    unit_id: '',
    new_p_no: '',
    date_of_admission: '',
    father_name: '',
    date_of_birth: '',
    qualification: '',
    occupation: '',
    address: '',
    contact_no: '',
    blood_group: '',
    date_of_belt_badges: '',
    remarks: '',
    date_of_enrollment: '',
    date_of_deletion: '',
    email: '',
    status: undefined,
    designation: '',
    group_local: undefined,
    created_by: undefined,
    updated_by: undefined
  }
}
</script>

<style scoped>
.register-container {
  min-height: 100dvh;
  padding: 16px;
  padding-top: env(safe-area-inset-top, 16px);
  padding-bottom: env(safe-area-inset-bottom, 16px);
}

.registration-card {
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.v-card-title {
  border-bottom: 1px solid rgba(0, 0, 0, 0.08);
  background-color: var(--v-surface-color);
}

.register-button {
  min-height: 48px;
  margin: 8px;
}

/* Mobile adjustments */
@media (max-width: 600px) {
  .register-container {
    padding: 8px;
  }
  
  .registration-card {
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  }
  
  .v-card-title {
    padding: 12px 16px;
  }
  
  .v-card-text {
    padding: 16px;
  }
  
  .register-button {
    min-height: 44px;
    margin: 4px;
  }
}
</style>