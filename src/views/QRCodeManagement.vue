<template>
  <div class="qr-code-management">
    <v-container fluid>
      <v-row>
        <v-col cols="12">
          <v-card>
            <v-card-title class="d-flex align-center justify-space-between">
              <div class="d-flex align-center">
                <v-icon class="mr-2">mdi-qrcode</v-icon>
                QR Code Management
              </div>
              <v-btn
                color="primary"
                prepend-icon="mdi-refresh"
                @click="refreshData"
                :loading="loading"
              >
                Refresh
              </v-btn>
            </v-card-title>
            
            <v-card-text>
              <v-row>
                <v-col cols="12" md="6">
                  <QRCodeScanner
                    @qr-assigned="handleQRAssigned"
                    @error="handleError"
                  />
                </v-col>
                
                <v-col cols="12" md="6">
                  <v-card variant="outlined">
                    <v-card-title>
                      <v-icon class="mr-2">mdi-qrcode-edit</v-icon>
                      QR Code Statistics
                    </v-card-title>
                    
                    <v-card-text>
                      <v-row>
                        <v-col cols="4">
                          <v-card variant="outlined" class="text-center">
                            <v-card-text>
                              <div class="text-h4 text-primary">{{ stats.totalMembers }}</div>
                              <div class="text-caption">Total Members</div>
                            </v-card-text>
                          </v-card>
                        </v-col>
                        <v-col cols="4">
                          <v-card variant="outlined" class="text-center">
                            <v-card-text>
                              <div class="text-h4 text-success">{{ stats.withQRCode }}</div>
                              <div class="text-caption">With QR Code</div>
                            </v-card-text>
                          </v-card>
                        </v-col>
                        <v-col cols="4">
                          <v-card variant="outlined" class="text-center">
                            <v-card-text>
                              <div class="text-h4 text-warning">{{ stats.withoutQRCode }}</div>
                              <div class="text-caption">Without QR Code</div>
                            </v-card-text>
                          </v-card>
                        </v-col>
                      </v-row>
                    </v-card-text>
                  </v-card>

                  <v-card variant="outlined" class="mt-4">
                    <v-card-title>
                      <v-icon class="mr-2">mdi-account-group</v-icon>
                      Recent QR Code Assignments
                    </v-card-title>
                    
                    <v-card-text>
                      <v-list density="compact">
                        <v-list-item
                          v-for="member in recentAssignments"
                          :key="member.id"
                        >
                          <template v-slot:prepend>
                            <v-avatar color="primary" size="32">
                              <v-icon size="20">mdi-account</v-icon>
                            </v-avatar>
                          </template>
                          
                          <v-list-item-title>{{ member.full_name }}</v-list-item-title>
                          <v-list-item-subtitle>
                            {{ member.new_p_no || 'No ID' }} | 
                            <span class="text-success">{{ member.qr_code }}</span>
                          </v-list-item-subtitle>
                          
                          <template v-slot:append>
                            <v-chip
                              size="small"
                              color="success"
                              variant="tonal"
                            >
                              QR Assigned
                            </v-chip>
                          </template>
                        </v-list-item>
                      </v-list>
                    </v-card-text>
                  </v-card>
                </v-col>
              </v-row>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </v-container>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useSevadalMembersStore } from '@/stores/sevadalMembers'
import { useMessageStore } from '@/stores/message'
import QRCodeScanner from '@/components/members/QRCodeScanner.vue'
import type { Member } from '@/types/sevadalMember'

// Stores
const membersStore = useSevadalMembersStore()
const messageStore = useMessageStore()

// State
const loading = ref(false)
const recentAssignments = ref<Member[]>([])

// Computed
const stats = computed(() => {
  const members = membersStore.members || []
  const total = members.length
  const withQR = members.filter(m => m.qr_code).length
  const withoutQR = total - withQR
  
  return {
    totalMembers: total,
    withQRCode: withQR,
    withoutQRCode: withoutQR
  }
})

// Methods
const handleQRAssigned = (memberId: string, qrCode: string) => {
  const member = membersStore.members.find(m => m.id === memberId)
  if (member) {
    messageStore.showMessage(`QR code assigned to ${member.full_name}`, 'success')
    
    // Update recent assignments
    const existingIndex = recentAssignments.value.findIndex(m => m.id === memberId)
    if (existingIndex !== -1) {
      recentAssignments.value.splice(existingIndex, 1)
    }
    recentAssignments.value.unshift(member)
    
    // Keep only last 10 assignments
    if (recentAssignments.value.length > 10) {
      recentAssignments.value = recentAssignments.value.slice(0, 10)
    }
  }
}

const handleError = (message: string) => {
  messageStore.showMessage(message, 'error')
}

const refreshData = async () => {
  loading.value = true
  try {
    await membersStore.fetchMembers()
    
    // Update recent assignments with members who have QR codes
    recentAssignments.value = membersStore.members
      .filter(m => m.qr_code)
      .slice(0, 10)
  } catch (error) {
    console.error('Error refreshing data:', error)
    messageStore.showMessage('Failed to refresh data', 'error')
  } finally {
    loading.value = false
  }
}

// Initialize
onMounted(async () => {
  await refreshData()
})
</script>

<style scoped>
.qr-code-management {
  min-height: 100dvh;
  background-color: var(--color-background);
}

.text-primary {
  color: rgb(var(--v-theme-primary)) !important;
}

.text-success {
  color: rgb(var(--v-theme-success)) !important;
}

.text-warning {
  color: rgb(var(--v-theme-warning)) !important;
}
</style>
