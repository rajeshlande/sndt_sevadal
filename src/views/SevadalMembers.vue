<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useSevadalMembersStore } from '@/stores/sevadalMembers'
import { storeToRefs } from 'pinia'
import type { Member } from '../types/sevadalMember'

const sevadalMembersStore = useSevadalMembersStore()

const headers = [
  { title: 'Full Name', key: 'full_name' },
  { title: 'P.No', key: 'new_p_no' },
  { title: "Father's Name", key: 'father_name' },
  { title: 'Contact No', key: 'contact_no' },
  { title: 'Blood Group', key: 'blood_group' },
  { title: 'Gender', key: 'gender' },
  { title: 'Date of Birth', key: 'date_of_birth' },
  { title: 'Status', key: 'status' },
  { title: 'Actions', key: 'actions', sortable: false }
]

const search = ref('')
const itemsPerPage = ref(10)
const showDeleted = ref(false)
const options = ref({
  page: 1,
  itemsPerPage: 10,
  sortBy: [],
  sortDesc: []
})

// Use storeToRefs to maintain reactivity with the store
const { members, loading, error } = storeToRefs(sevadalMembersStore)

// Computed property to filter members based on search and deleted status
const filteredMembers = computed(() => {
  if (!members.value) return []
  
  let result = [...members.value]
  
  // Filter out deleted members if showDeleted is false
  if (!showDeleted.value) {
    result = result.filter(member => member?.status !== 'Deleted')
  }
  
  // Apply search filter
  if (search.value) {
    const searchTerm = search.value.toLowerCase()
    result = result.filter(member => 
      Object.values(member).some(
        val => val && String(val).toLowerCase().includes(searchTerm)
      )
    )
  }
  
  return result
})

const getStatusColor = (status: string) => {
  if (!status) return 'grey'
  switch (status.toLowerCase()) {
    case 'active':
      return 'success'
    case 'inactive':
      return 'warning'
    case 'deleted':
      return 'error'
    default:
      return 'grey'
  }
}

const formatDate = (dateString: string | undefined) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

const deleteMember = async (id: string) => {
  if (!confirm('Are you sure you want to delete this member?')) return
  
  try {
    await sevadalMembersStore.deleteMember(id)
    await sevadalMembersStore.fetchMembers()
  } catch (err) {
    console.error('Error deleting member:', err)
  }
}

const memberForm = ref({
  fullName: '',
  newPNo: '',
  fatherName: '',
  contactNo: '',
  dateOfBirth: '',
  dateOfAdmission: '',
  qualification: '',
  occupation: '',
  address: '',
  bloodGroup: '',
  dateOfBeltBadges: '',
  remarks: '',
  dateOfEnrollment: '',
  gender: '',
  email: '',
  designation: ''
})

const editMember = (member: Member) => {
  Object.assign(memberForm.value, member)
  showEditDialog.value = true
}

const saveMember = async () => {
  if (!isFormValid.value) return

  try {
    if (selectedMember.value) {
      await sevadalMembersStore.updateMember(selectedMember.value.id, memberForm.value)
    } else {
      await sevadalMembersStore.createMember(memberForm.value)
    }
    showEditDialog.value = false
  } catch (err) {
    console.error('Error saving member:', err)
  }
}

const resetForm = () => {
  memberForm.value = {
    fullName: '',
    newPNo: '',
    fatherName: '',
    contactNo: '',
    dateOfBirth: '',
    dateOfAdmission: '',
    qualification: '',
    occupation: '',
    address: '',
    bloodGroup: '',
    dateOfBeltBadges: '',
    remarks: '',
    dateOfEnrollment: '',
    gender: '',
    email: '',
    designation: ''
  }
  selectedMember.value = null
  isFormValid.value = false
}

const closeDialog = () => {
  showEditDialog.value = false
  resetForm()
}

const showEditDialog = ref(false)
const isFormValid = ref(false)
const selectedMember = ref<Member | null>(null)

onMounted(async () => {
  await sevadalMembersStore.fetchMembers()
})
</script>

<template>
  <v-container fluid>
    <!-- Loading State -->
    <v-overlay v-model="loading" class="align-center justify-center">
      <v-progress-circular indeterminate size="64"></v-progress-circular>
    </v-overlay>

    <!-- Error Message -->
    <v-alert
      v-if="error"
      type="error"
      class="mb-6"
      density="compact"
      closable
      @click:close="error = null"
    >
      {{ error }}
    </v-alert>

    <!-- Header Section -->
    <div class="d-flex align-center mb-6">
      <div class="pa-4">
        <div class="d-flex align-center mb-4">
          <v-btn
            color="primary"
            prepend-icon="mdi-plus"
            :to="{ name: 'register-sevadal' }"
            :disabled="loading"
          >
            Add New Member
          </v-btn>
        </div>

        <v-card class="full-width">
          <v-card-text class="full-width">
            <v-data-table
              :headers="headers"
              :items="filteredMembers"
              :items-per-page="itemsPerPage"
              :items-per-page-options="[5, 10, 25, 50, 100]"
              :loading="loading"
              loading-text="Loading members..."
              class="elevation-1 full-width"
              item-value="id"
              :footer-props="{
                'items-per-page-options': [5, 10, 25, 50, 100],
                'items-per-page-text': 'Members per page',
              }"
            >
              <template v-slot:top>
                <v-toolbar flat>
                  <v-toolbar-title>Sevadal Members</v-toolbar-title>
                  <v-spacer></v-spacer>
                  <v-text-field
                    v-model="search"
                    append-inner-icon="mdi-magnify"
                    label="Search"
                    single-line
                    hide-details
                    class="mr-4"
                    density="compact"
                  ></v-text-field>
                  <v-switch
                    v-model="showDeleted"
                    label="Show Deleted"
                    density="compact"
                    hide-details
                    class="mt-2"
                  ></v-switch>
                </v-toolbar>
              </template>

              <template v-slot:item.full_name="{ item }">
                {{ item?.full_name || 'N/A' }}
              </template>
              <template v-slot:item.new_p_no="{ item }">
                {{ item?.new_p_no || 'N/A' }}
              </template>
              <template v-slot:item.father_name="{ item }">
                {{ item?.father_name || 'N/A' }}
              </template>
              <template v-slot:item.contact_no="{ item }">
                {{ item?.contact_no || 'N/A' }}
              </template>
              <template v-slot:item.blood_group="{ item }">
                {{ item?.blood_group || 'N/A' }}
              </template>

              <template v-slot:item.gender="{ item }">
                {{ item?.gender || 'N/A' }}
              </template>

              <template v-slot:item.date_of_birth="{ item }">
                {{ formatDate(item?.date_of_birth) || 'N/A' }}
              </template>

              <template v-slot:item.status="{ item }">
                <v-chip
                  v-if="item?.status"
                  :color="getStatusColor(item?.status)"
                  size="small"
                  class="text-capitalize"
                >
                  {{ item?.status || 'Unknown' }}
                </v-chip>
                <v-chip v-else color="grey" size="small" class="text-capitalize">
                  Unknown
                </v-chip>
              </template>
              <template v-slot:item.actions="{ item }">
                <v-btn
                  v-if="item?.id"
                  variant="text"
                  size="small"
                  :to="{
                    name: 'sevadal-member-details',
                    params: { id: item.id }
                  }"
                  :disabled="loading"
                >
                  <v-icon class="me-1">mdi-eye</v-icon>
                  View
                </v-btn>
              </template>
              <template v-slot:no-data>
                <v-alert type="info" class="mt-4">
                  {{ loading ? 'Loading...' : error ? error : 'No members found' }}
                </v-alert>
              </template>
            </v-data-table>
          </v-card-text>
        </v-card>
      </div>
    </div>

    <!-- Edit Member Dialog -->
    <v-dialog v-model="showEditDialog" max-width="800px">
      <v-card>
        <v-card-title>
          <span class="text-h5">{{ selectedMember ? 'Edit' : 'Add' }} Member</span>
        </v-card-title>

        <v-card-text>
          <v-form v-model="isFormValid">
            <v-text-field
              v-model="memberForm.fullName"
              label="Full Name"
              required
            ></v-text-field>
            <v-text-field
              v-model="memberForm.newPNo"
              label="New P No"
              required
            ></v-text-field>
            <v-text-field
              v-model="memberForm.fatherName"
              label="Father Name"
              required
            ></v-text-field>
            <v-text-field
              v-model="memberForm.contactNo"
              label="Contact No"
              required
            ></v-text-field>
            <v-text-field
              v-model="memberForm.dateOfBirth"
              label="Date of Birth"
              type="date"
              required
            ></v-text-field>
            <v-text-field
              v-model="memberForm.dateOfAdmission"
              label="Date of Admission"
              type="date"
              required
            ></v-text-field>
            <v-text-field
              v-model="memberForm.qualification"
              label="Qualification"
            ></v-text-field>
            <v-text-field
              v-model="memberForm.occupation"
              label="Occupation"
            ></v-text-field>
            <v-textarea
              v-model="memberForm.address"
              label="Address"
              rows="2"
            ></v-textarea>
            <v-text-field
              v-model="memberForm.bloodGroup"
              label="Blood Group"
            ></v-text-field>
            <v-text-field
              v-model="memberForm.dateOfBeltBadges"
              label="Date of Belt Badges"
              type="date"
            ></v-text-field>
            <v-text-field
              v-model="memberForm.remarks"
              label="Remarks"
            ></v-text-field>
            <v-text-field
              v-model="memberForm.dateOfEnrollment"
              label="Date of Enrollment"
              type="date"
            ></v-text-field>
            <v-select
              v-model="memberForm.gender"
              :items="['Male', 'Female', 'Other']"
              label="Gender"
            ></v-select>
            <v-text-field
              v-model="memberForm.email"
              label="Email"
              type="email"
            ></v-text-field>
            <v-text-field
              v-model="memberForm.designation"
              label="Designation"
            ></v-text-field>
          </v-form>
        </v-card-text>

        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="blue-darken-1" variant="text" @click="closeDialog">
            Cancel
          </v-btn>
          <v-btn
            color="blue-darken-1"
            variant="text"
            @click="saveMember"
            :disabled="!isFormValid"
            :loading="loading"
          >
            Save
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<style scoped>
.v-data-table {
  background: #fff;
}

.v-chip {
  text-transform: capitalize;
}

.cursor-pointer {
  cursor: pointer;
}
</style>