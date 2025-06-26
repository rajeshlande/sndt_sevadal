<template>
  <v-container fluid class="pa-4">
    <v-row justify="center">
      <v-col cols="12" md="8" lg="6">
        <v-card class="registration-card" elevation="2">
          <v-card-title class="text-h4 text-center py-4">
            Sevadal Registration
          </v-card-title>
          <v-card-text>
            <v-form ref="form" v-model="isFormValid" @submit.prevent="handleSubmit">
              <v-row>
                <v-col cols="12">
                  <v-text-field
                    v-model="formData.full_name"
                    label="Full Name"
                    :rules="[v => !!v || 'Full name is required']"
                    required
                    density="compact"
                  />
                </v-col>
                <v-col cols="12" md="6">
                  <v-select
                    v-model="formData.gender"
                    :items="['male', 'female']"
                    label="Gender"
                    :rules="[v => !!v || 'Gender is required']"
                    required
                    density="compact"
                  />
                </v-col>
                <v-col cols="12" md="6">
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
                    density="compact"
                  >
                    <template v-slot:item="{ props, item }">
                      <v-list-item v-bind="props">
                        <v-list-item-title>
                          {{ item.raw.number && item.raw.name ? `Unit ${item.raw.number} - ${item.raw.name}` : item.raw.number ? `Unit ${item.raw.number}` : item.raw.name }}
                        </v-list-item-title>
                      </v-list-item>
                    </template>
                  </v-select>
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field v-model="formData.new_p_no" label="New P No" density="compact" />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field v-model="formData.date_of_admission" label="Date of Admission" type="date" density="compact" />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field v-model="formData.father_name" label="Father's Name" density="compact" />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field v-model="formData.date_of_birth" label="Date of Birth" type="date" density="compact" />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field v-model="formData.qualification" label="Qualification" density="compact" />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field v-model="formData.occupation" label="Occupation" density="compact" />
                </v-col>
                <v-col cols="12">
                  <v-textarea v-model="formData.address" label="Address" density="compact" />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field v-model="formData.contact_no" label="Contact Number" density="compact" />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field v-model="formData.email" label="Email" type="email" density="compact" />
                </v-col>
                <v-col cols="12" md="6">
                  <v-select v-model="formData.blood_group" :items="['A+','A-','B+','B-','AB+','AB-','O+','O-']" label="Blood Group" density="compact" />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field v-model="formData.date_of_belt_badges" label="Date of Belt/Badges" type="date" density="compact" />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field v-model="formData.remarks" label="Remarks" density="compact" />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field v-model="formData.date_of_enrollment" label="Date of Enrollment" type="date" density="compact" />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field v-model="formData.date_of_deletion" label="Date of Deletion" type="date" density="compact" />
                </v-col>
                <v-col cols="12" md="6">
                  <v-select v-model="formData.status" :items="['Active', 'Inactive', 'Deleted']" label="Status" density="compact" />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field v-model="formData.designation" label="Designation" density="compact" />
                </v-col>
                <v-col cols="12" md="6">
                  <v-select v-model="formData.group_local" :items="['Group A', 'Group B']" label="Seva Group" density="compact" clearable />
                </v-col>
              </v-row>
              <div class="text-center mt-4">
                <v-btn type="submit" color="primary" size="large" :loading="loading" :disabled="!isFormValid">
                  Register Sevadal
                </v-btn>
                <v-btn type="reset" color="secondary" size="large" variant="outlined" class="ml-2" @click="handleReset">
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
  if (!dateStr) return undefined;
  // Accepts YYYY-MM-DD or similar, returns YYYYMMDD
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return undefined;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
};

const handleSubmit = async () => {
  if (!form.value?.validate()) return;
  try {
    loading.value = true;
    const payload = { ...formData.value };
    // Convert empty string date fields to undefined and format as YYYYMMDD
    const dateFields = [
      'date_of_birth',
      'date_of_admission',
      'date_of_enrollment',
      'date_of_deletion',
      'date_of_belt_badges'
    ] as const;
    dateFields.forEach(field => {
      if (!payload[field as keyof typeof payload]) {
        payload[field as keyof typeof payload] = undefined;
      } else {
        payload[field as keyof typeof payload] = formatDateYYYYMMDD(payload[field as keyof typeof payload] as string) as any;
      }
    });
    // Fix status field: use undefined if not set
    if (!payload.status) payload.status = undefined;
    const { error } = await supabase.from('sevadal_members').insert([payload]);
    if (error) throw error;
    alert('Registration successful!');
    handleReset();
  } catch (error) {
    alert('Failed to register member. Please try again.');
  } finally {
    loading.value = false;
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
  };
}
</script>

<style scoped>
.registration-card {
  border-radius: 8px;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);
}
.v-card-title {
  border-bottom: 1px solid rgba(0, 0, 0, 0.08);
  padding: 16px 24px;
  background-color: #f5f5f5;
}
.v-card-text {
  padding: 24px;
}
.v-input--density-compact .v-input__control {
  min-height: 40px;
}
.v-input--density-compact .v-field__input {
  padding-top: 8px;
  padding-bottom: 8px;
}
.v-btn.v-btn--size-large {
  padding: 12px 24px;
  font-size: 0.95rem;
  border-radius: 6px;
}
</style>