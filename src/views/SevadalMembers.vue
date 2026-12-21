<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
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
  { title: 'Group', key: 'group_local' },
  { title: 'Actions', key: 'actions', sortable: false }
]

const search = ref('')
const itemsPerPage = ref(10)
const currentPage = ref(1)
const showDeleted = ref(false)
const statusFilter = ref<string[]>(['Active', 'Inactive', 'Deleted'])
const genderFilter = ref('')
const genderOptions = ['male', 'female', 'other']

// Use storeToRefs to maintain reactivity with the store
const { members, loading, error, totalMembers } = storeToRefs(sevadalMembersStore)

// Debounce search to avoid too many API calls
let searchTimeout: ReturnType<typeof setTimeout> | null = null

// Fetch members with current filters
const fetchMembers = async () => {
  try {
    await sevadalMembersStore.fetchMembersPaginated({
      search: search.value,
      statusFilter: statusFilter.value,
      genderFilter: genderFilter.value,
      page: currentPage.value,
      itemsPerPage: itemsPerPage.value
    })
  } catch (err) {
    console.error('Error fetching members:', err)
  }
}

// Watch for filter changes and refetch
watch([search, statusFilter, genderFilter], () => {
  // Reset to page 1 when filters change
  currentPage.value = 1
  // Debounce search input
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    fetchMembers()
  }, 300) // 300ms debounce
}, { deep: true })

// Watch for page changes
watch([currentPage, itemsPerPage], () => {
  fetchMembers()
})

// Computed property for filtered members (now just returns members from store)
const filteredMembers = computed(() => {
  return members.value || []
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

const formatDate = (date: string | undefined | null): string => {
  if (!date) return 'N/A'
  try {
    return new Date(date).toLocaleDateString()
  } catch {
    return 'N/A'
  }
}

const deleteMember = async (id: string) => {
  if (!confirm('Are you sure you want to delete this member?')) return
  
  try {
    await sevadalMembersStore.deleteMember(id)
    await fetchMembers() // Use the new fetch function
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
    await fetchMembers() // Refresh with current filters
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
  await fetchMembers()
})

function formatDOB(dateStr: string | null | undefined) {
  if (!dateStr) return 'N/A';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return 'N/A';
  const day = String(date.getDate()).padStart(2, '0');
  const month = date.toLocaleString('en-US', { month: 'short' });
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
}
</script>

<template>
  <v-container fluid class="pa-0">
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
    <v-row class="ma-0">
      <v-col cols="12" class="pa-4">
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

        <v-card class="table-card">
          <v-card-title class="d-flex justify-space-between align-center">
            <span>Sevadal Members</span>
            <v-text-field
              v-model="search"
              append-inner-icon="mdi-magnify"
              label="Search"
              single-line
              hide-details
              density="compact"
              class="ml-4"
              style="max-width: 300px"
              inputmode="search"
              enterkeyhint="search"
            ></v-text-field>
            <v-select
              v-model="statusFilter"
              :items="[
                { title: 'Active', value: 'Active' },
                { title: 'Inactive', value: 'Inactive' },
                { title: 'Deleted', value: 'Deleted' }
              ]"
              label="Status Filter"
              multiple
              chips
              density="compact"
              class="ml-4"
              style="max-width: 300px"
            ></v-select>
            <v-select
              v-model="genderFilter"
              :items="genderOptions"
              label="Gender Filter"
              clearable
              density="compact"
              class="ml-4"
              style="max-width: 200px"
            ></v-select>
          </v-card-title>
          <v-card-text class="pa-0">
            <!-- Desktop Data Table (mdAndUp) -->
            <div v-if="$vuetify.display.mdAndUp" class="table-scroll-container">
              <v-data-table
                :headers="headers"
                :items="filteredMembers"
                :items-per-page-options="[5, 10, 25, 50, 100]"
                :loading="loading"
                loading-text="Loading members..."
                class="elevation-1"
                item-value="id"
                :server-items-length="totalMembers"
                v-model:page="currentPage"
                v-model:items-per-page="itemsPerPage"
                :footer-props="{
                  'items-per-page-options': [5, 10, 25, 50, 100],
                  'items-per-page-text': 'Members per page',
                }"
                fixed-header
                :mobile-breakpoint="0"
               no-data-text="Nothing here yet — change filters or add data">
                <template v-slot:item.full_name="{ item }">
                  <div>
                    <div class="font-weight-medium">{{ item?.full_name || 'N/A' }}</div>
                    <div class="text-caption text-medium-emphasis">{{ item?.gender || 'N/A' }}</div>
                  </div>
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

              <template v-slot:item.group_local="{ item }">
                <v-chip
                  :color="item?.group_local === 'Group A' ? 'primary' : item?.group_local === 'Group B' ? 'secondary' : 'grey'"
                  size="small"
                >
                  {{ item?.group_local || 'N/A' }}
                </v-chip>
              </template>

              <template v-slot:item.date_of_birth="{ item }">
                  {{ formatDOB(item?.date_of_birth) }}
              </template>

              <template v-slot:item.status="{ item }">
                <v-chip
                  :color="getStatusColor(item?.status)"
                  size="small"
                >
                    {{ item?.status || 'N/A' }}
                </v-chip>
              </template>

              <template v-slot:item.actions="{ item }">
                <v-btn
                    color="primary"
                    variant="tonal"
                  size="small"
                  :to="{
                    name: 'sevadal-member-details',
                    params: { id: item.id }
                  }"
                  :disabled="loading"
                    class="text-none"
                >
                    <v-icon start size="small">mdi-eye</v-icon>
                  View
                </v-btn>
              </template>
            </v-data-table>
            </div>

            <!-- Mobile Card Stack (smAndDown) -->
            <div v-else class="pa-3">
              <div v-if="loading && filteredMembers.length === 0" class="text-center py-6">
                <v-progress-circular indeterminate color="primary" />
              </div>
              <div v-else-if="filteredMembers.length === 0" class="text-center text-medium-emphasis py-6">
                No members found
              </div>
              <div v-else>
                <v-card
                  v-for="member in filteredMembers"
                  :key="member.id"
                  variant="outlined"
                  class="mb-3 member-mobile-card"
                  :to="{ name: 'sevadal-member-details', params: { id: member.id } }"
                >
                  <v-card-text class="pa-3">
                    <div class="d-flex justify-space-between align-start mb-2">
                      <div>
                        <div class="text-subtitle-1 font-weight-bold">{{ member.full_name }}</div>
                        <div class="text-caption text-medium-emphasis">
                          P-No: {{ member.new_p_no || 'N/A' }} • {{ member.gender || 'N/A' }}
                        </div>
                      </div>
                      <v-chip :color="getStatusColor(member.status)" size="small">
                        {{ member.status || 'N/A' }}
                      </v-chip>
                    </div>

                    <div class="d-flex align-center justify-space-between pt-2 border-t">
                      <div class="d-flex align-center text-caption text-medium-emphasis">
                        <v-icon size="16" class="me-1">mdi-phone</v-icon>
                        <span>{{ member.contact_no || 'No contact' }}</span>
                      </div>
                      <div class="d-flex ga-1">
                        <v-chip
                          v-if="member.group_local"
                          size="x-small"
                          color="primary"
                          variant="tonal"
                        >
                          {{ member.group_local }}
                        </v-chip>
                        <v-chip
                          v-if="member.blood_group"
                          size="x-small"
                          color="error"
                          variant="tonal"
                        >
                          {{ member.blood_group }}
                        </v-chip>
                      </div>
                    </div>
                  </v-card-text>
                </v-card>

                <!-- Mobile pagination controls -->
                <div class="d-flex justify-center align-center pt-2">
                  <v-pagination
                    v-model="currentPage"
                    :length="Math.ceil(totalMembers / itemsPerPage) || 1"
                    :total-visible="4"
                    density="comfortable"
                    size="small"
                  />
                </div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Edit Member Dialog -->
    <v-dialog
      v-model="showEditDialog"
      :max-width="$vuetify.display.smAndDown ? '100%' : '800px'"
      :class="$vuetify.display.smAndDown ? 'mobile-bottom-sheet' : ''"
    >
      <v-card>
        <div v-if="$vuetify.display.smAndDown" class="bottom-sheet-handle"></div>
        <v-card-title>
          <span class="text-h5">{{ selectedMember ? 'Edit' : 'Add' }} Member</span>
        </v-card-title>

        <v-card-text>
          <v-form v-model="isFormValid">
            <v-text-field
              v-model="memberForm.fullName"
              label="Full Name"
              required
              inputmode="text"
              autocomplete="name"
              enterkeyhint="next"
            ></v-text-field>
            <v-text-field
              v-model="memberForm.newPNo"
              label="New P No"
              required
              inputmode="numeric"
              enterkeyhint="next"
            ></v-text-field>
            <v-text-field
              v-model="memberForm.fatherName"
              label="Father Name"
              required
              inputmode="text"
              enterkeyhint="next"
            ></v-text-field>
            <v-text-field
              v-model="memberForm.contactNo"
              label="Contact No"
              required
              type="tel"
              inputmode="tel"
              autocomplete="tel"
              enterkeyhint="next"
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
.table-card {
  width: 100%;
  overflow: hidden;
}

.table-scroll-container {
  width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  position: relative;
  margin: 0 -16px;
  padding: 0 16px;
}

.v-data-table {
  width: 100%;
  min-width: 800px;
}

/* Ensure the table header stays fixed */
.v-data-table__wrapper {
  overflow-x: auto !important;
  overflow-y: hidden !important;
  -webkit-overflow-scrolling: touch;
}

/* Make sure the table cells don't wrap */
.v-data-table__wrapper table {
  width: 100%;
  table-layout: fixed;
}

.v-data-table__wrapper th,
.v-data-table__wrapper td {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding: 8px 16px;
}

/* Custom scrollbar styling */
.table-scroll-container::-webkit-scrollbar {
  height: 8px;
  width: 8px;
}

.table-scroll-container::-webkit-scrollbar-track {
  background: var(--color-scrollbar-track);
  border-radius: 4px;
}

.table-scroll-container::-webkit-scrollbar-thumb {
  background: var(--color-scrollbar-thumb);
  border-radius: 4px;
}

@media (hover: hover) and (pointer: fine) {
  .table-scroll-container::-webkit-scrollbar-thumb:hover {
    background: var(--color-scrollbar-thumb-hover);
  }
}

/* Responsive adjustments */
@media (max-width: 600px) {
  .v-card-title {
    flex-direction: column;
    align-items: flex-start !important;
    padding: 16px;
  }

  .v-text-field {
    margin-top: 8px;
    margin-left: 0 !important;
    max-width: 100% !important;
    width: 100% !important;
  }

  .v-select {
    margin-top: 8px;
    margin-left: 0 !important;
    max-width: 100% !important;
    width: 100% !important;
  }
}

/* Mobile responsive filters (max-width: 768px) */
@media (max-width: 768px) {
  .v-card-title {
    flex-direction: column !important;
    align-items: flex-start !important;
    padding: 12px !important;
  }
  
  .v-card-title .d-flex {
    width: 100% !important;
    flex-direction: column !important;
    gap: 8px !important;
  }
  
  .v-text-field,
  .v-select {
    margin: 0 !important;
    margin-top: 8px !important;
    margin-left: 0 !important;
    max-width: 100% !important;
    width: 100% !important;
    min-width: unset !important;
  }
  
  /* Ensure no horizontal scrolling on mobile */
  .v-card-title {
    overflow-x: hidden !important;
  }
  
  /* Keep input fields at 16px on mobile to prevent iOS auto-zoom */
  .v-text-field :deep(input),
  .v-select :deep(.v-field__input) {
    font-size: 16px !important;
  }
  
  /* Make chips smaller on mobile for status filter */
  .v-chip {
    font-size: 12px !important;
    height: 20px !important;
  }
}

/* Table responsive styles */
@media (max-width: 600px) {
  .table-scroll-container {
    margin: 0 -8px;
    padding: 0 8px;
  }

  .v-data-table {
    min-width: 800px;
  }

  .v-data-table__wrapper th,
  .v-data-table__wrapper td {
    padding: 8px;
  }

  /* Improve touch scrolling on mobile */
  .table-scroll-container {
    -webkit-overflow-scrolling: touch;
    scrollbar-width: thin;
    scrollbar-color: var(--color-scrollbar-thumb) var(--color-scrollbar-track);
  }
}
</style>