<template>
  <v-container fluid class="id-card-operations">
    <v-row>
      <v-col cols="12">
        <v-card>
          <v-card-title class="d-flex align-center">
            <v-icon class="mr-2">mdi-credit-card</v-icon>
            ID Card Operations
          </v-card-title>
          
          <v-card-text>
            <!-- Search and Filter Section -->
            <v-row class="mb-4">
              <v-col cols="12" md="4">
                <v-text-field
                  v-model="idCardsStore.searchQuery"
                  label="Search Cards"
                  placeholder="Search by card number, name, P-number, or contact"
                  prepend-inner-icon="mdi-magnify"
                  variant="outlined"
                  density="compact"
                  clearable
                  @update:model-value="handleSearch"
                  :loading="idCardsStore.loading"
                />
              </v-col>
              
              <v-col cols="12" md="3">
                <v-select
                  v-model="idCardsStore.statusFilter"
                  label="Filter by Status"
                  :items="statusOptions"
                  item-title="label"
                  item-value="value"
                  variant="outlined"
                  density="compact"
                  clearable
                  @update:model-value="handleStatusFilter"
                />
              </v-col>
              
              <v-col cols="12" md="2">
                <v-select
                  v-model="idCardsStore.itemsPerPage"
                  label="Items per page"
                  :items="[5, 10, 20, 50]"
                  variant="outlined"
                  density="compact"
                  @update:model-value="handleItemsPerPageChange"
                />
              </v-col>
              
              <v-col cols="12" md="3" class="d-flex align-center justify-end">
                <v-btn
                  color="primary"
                  prepend-icon="mdi-plus"
                  @click="showIssueDialog = true"
                >
                  Issue New Card
                </v-btn>
                
                <v-btn
                  color="secondary"
                  prepend-icon="mdi-refresh"
                  class="ml-2"
                  @click="refreshData"
                  :loading="idCardsStore.loading"
                >
                  Refresh
                </v-btn>
              </v-col>
            </v-row>

            <!-- Statistics Cards -->
            <v-row class="mb-4" v-if="idCardsStore.stats">
              <v-col cols="12" sm="6" md="3">
                <v-card variant="tonal" color="primary">
                  <v-card-text class="text-center">
                    <div class="text-h4 text-primary">
                      {{ idCardsStore.stats.total_cards }}
                    </div>
                    <div class="text-caption">Total Cards</div>
                  </v-card-text>
                </v-card>
              </v-col>
              
              <v-col cols="12" sm="6" md="3">
                <v-card variant="tonal" color="success">
                  <v-card-text class="text-center">
                    <div class="text-h4 text-success">
                      {{ idCardsStore.stats.active_cards }}
                    </div>
                    <div class="text-caption">Active Cards</div>
                  </v-card-text>
                </v-card>
              </v-col>
              
              <v-col cols="12" sm="6" md="3">
                <v-card variant="tonal" color="warning">
                  <v-card-text class="text-center">
                    <div class="text-h4 text-warning">
                      {{ idCardsStore.stats.issued_cards }}
                    </div>
                    <div class="text-caption">Issued Cards</div>
                  </v-card-text>
                </v-card>
              </v-col>
              
              <v-col cols="12" sm="6" md="3">
                <v-card variant="tonal" color="error">
                  <v-card-text class="text-center">
                    <div class="text-h4 text-error">
                      {{ idCardsStore.stats.collected_cards }}
                    </div>
                    <div class="text-caption">Collected ID Cards</div>
                  </v-card-text>
                </v-card>
              </v-col>
            </v-row>

            <!-- ID Cards Table -->
            <v-data-table
              :headers="headers"
              :items="idCardsStore.cards"
              :loading="idCardsStore.loading"
              :items-per-page="idCardsStore.itemsPerPage"
              :server-items-length="idCardsStore.totalItems"
              @update:options="handleTableUpdate"
              class="elevation-1"
             no-data-text="Nothing here yet — change filters or add data">
              <!-- Card Number -->
              <template v-slot:item.card_number="{ item }">
                <v-chip
                  :color="getStatusColor(item.status)"
                  variant="flat"
                  size="small"
                >
                  {{ item.card_number }}
                </v-chip>
              </template>

              <!-- Member Name -->
              <template v-slot:item.full_name="{ item }">
                <div class="d-flex align-center">
                  <v-icon class="mr-2" size="small">mdi-account</v-icon>
                  {{ item.full_name }}
                </div>
              </template>

              <!-- P Number -->
              <template v-slot:item.new_p_no="{ item }">
                <v-chip
                  variant="outlined"
                  size="small"
                  color="grey"
                >
                  {{ item.new_p_no || 'N/A' }}
                </v-chip>
              </template>

              <!-- Contact -->
              <template v-slot:item.contact_no="{ item }">
                <div class="d-flex align-center">
                  <v-icon class="mr-2" size="small">mdi-phone</v-icon>
                  {{ item.contact_no || 'N/A' }}
                </div>
              </template>

              <!-- Status -->
              <template v-slot:item.status="{ item }">
                <v-chip
                  :color="getStatusColor(item.status)"
                  variant="flat"
                  size="small"
                >
                  <v-icon start size="small">{{ getStatusIcon(item.status) }}</v-icon>
                  {{ item.status }}
                </v-chip>
              </template>

              <!-- Issue Date -->
              <template v-slot:item.issue_date="{ item }">
                {{ formatDate(item.issue_date) }}
              </template>

              <!-- Actions -->
              <template v-slot:item.actions="{ item }">
                <div class="d-flex gap-1">
                  <v-btn
                    variant="outlined"
                    size="small"
                    color="primary"
                    @click="viewCard(item)"
                    class="action-btn"
                  >
                    <v-icon size="20">mdi-eye</v-icon>
                    <span class="ml-1">View</span>
                    <v-tooltip activator="parent">View Details</v-tooltip>
                  </v-btn>
                  
                  <v-btn
                    variant="outlined"
                    size="small"
                    color="secondary"
                    @click="viewTransactions(item)"
                    class="action-btn"
                  >
                    <v-icon size="20">mdi-history</v-icon>
                    <span class="ml-1">History</span>
                    <v-tooltip activator="parent">Transaction History</v-tooltip>
                  </v-btn>
                  
                  <v-menu v-if="item.status === 'Active' || item.status === 'Issued'">
                    <template v-slot:activator="{ props }">
                      <v-btn
                        icon="mdi-dots-vertical" aria-label="More actions"
                        variant="text"
                        size="small"
                        v-bind="props"
                      />
                    </template>
                    
                    <v-list>
                      <v-list-item
                        prepend-icon="mdi-credit-card-refresh"
                        @click="replaceCard(item)"
                      >
                        <v-list-item-title>Replace Card</v-list-item-title>
                      </v-list-item>
                      
                      <v-list-item
                        prepend-icon="mdi-credit-card-off"
                        @click="collectCard(item)"
                      >
                        <v-list-item-title>Collect Card</v-list-item-title>
                      </v-list-item>
                      
                      <v-list-item
                        prepend-icon="mdi-alert"
                        @click="reportLost(item)"
                      >
                        <v-list-item-title>Report Lost</v-list-item-title>
                      </v-list-item>
                      
                      <v-list-item
                        prepend-icon="mdi-hammer-wrench"
                        @click="reportDamaged(item)"
                      >
                        <v-list-item-title>Report Damaged</v-list-item-title>
                      </v-list-item>
                    </v-list>
                  </v-menu>
                  
                  <!-- Reissue menu for collected cards -->
                  <v-menu v-if="item.status === 'Collected'">
                    <template v-slot:activator="{ props }">
                      <v-btn
                        icon="mdi-dots-vertical" aria-label="More actions"
                        variant="text"
                        size="small"
                        v-bind="props"
                      />
                    </template>
                    
                    <v-list>
                      <v-list-item
                        prepend-icon="mdi-credit-card-refresh"
                        @click="reissueCard(item)"
                        color="success"
                      >
                        <v-list-item-title>Reissue Card</v-list-item-title>
                        <v-list-item-subtitle>Reactivate this collected card</v-list-item-subtitle>
                      </v-list-item>
                      
                      <v-list-item
                        prepend-icon="mdi-credit-card-refresh"
                        @click="replaceCard(item)"
                      >
                        <v-list-item-title>Replace Card</v-list-item-title>
                        <v-list-item-subtitle>Issue a new card with different number</v-list-item-subtitle>
                      </v-list-item>
                    </v-list>
                  </v-menu>
                </div>
              </template>
            </v-data-table>

            <!-- Pagination -->
            <v-row class="mt-4">
              <v-col cols="12" class="d-flex justify-center">
                <v-pagination
                  v-model="idCardsStore.currentPage"
                  :length="idCardsStore.totalPages"
                  :total-visible="7"
                  @update:model-value="handlePageChange"
                />
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>
        
        <!-- PDF Export Button at Bottom -->
        <v-card class="mt-4">
          <v-card-text class="text-center">
            <v-btn
              color="success"
              prepend-icon="mdi-file-pdf-box"
              size="large"
              @click="exportToPDF"
              :loading="exportingPDF"
              :disabled="idCardsStore.cards.length === 0"
            >
              Export PDF
            </v-btn>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Issue Card Dialog -->
    <v-dialog v-model="showIssueDialog" max-width="600px">
      <v-card>
        <v-card-title class="d-flex align-center">
          <v-icon class="mr-2">mdi-credit-card-plus</v-icon>
          Issue New ID Card
        </v-card-title>
        
        <v-card-text>
          <CardIssueForm
            @card-issued="handleCardIssued"
            @cancel="showIssueDialog = false"
            @trigger-collection="handleTriggerCollection"
          />
        </v-card-text>
      </v-card>
    </v-dialog>

    <!-- Card Details Dialog -->
    <v-dialog v-model="showDetailsDialog" max-width="800px">
      <v-card>
        <v-card-title class="d-flex align-center">
          <v-icon class="mr-2">mdi-credit-card</v-icon>
          ID Card Details
        </v-card-title>
        
        <v-card-text v-if="selectedCard">
          <v-row>
            <v-col cols="12" md="6">
              <v-text-field
                label="Card Number"
                :model-value="selectedCard.card_number"
                variant="outlined"
                readonly
                density="compact"
              />
            </v-col>
            
            <v-col cols="12" md="6">
              <v-text-field
                label="Status"
                :model-value="selectedCard.status"
                variant="outlined"
                readonly
                density="compact"
              >
                <template v-slot:append-inner>
                  <v-icon :color="getStatusColor(selectedCard.status)">
                    {{ getStatusIcon(selectedCard.status) }}
                  </v-icon>
                </template>
              </v-text-field>
            </v-col>
            
            <v-col cols="12" md="6">
              <v-text-field
                label="Full Name"
                :model-value="selectedCard.full_name"
                variant="outlined"
                readonly
                density="compact"
              />
            </v-col>
            
            <v-col cols="12" md="6">
              <v-text-field
                label="P Number"
                :model-value="selectedCard.new_p_no"
                variant="outlined"
                readonly
                density="compact"
              />
            </v-col>
            
            <v-col cols="12" md="6">
              <v-text-field
                label="Contact Number"
                :model-value="selectedCard.contact_no"
                variant="outlined"
                readonly
                density="compact"
              />
            </v-col>
            
            <v-col cols="12" md="6">
              <v-text-field
                label="Issue Date"
                :model-value="formatDate(selectedCard.issue_date)"
                variant="outlined"
                readonly
                density="compact"
              />
            </v-col>
            
            <v-col cols="12" md="6" v-if="selectedCard.expiry_date">
              <v-text-field
                label="Expiry Date"
                :model-value="formatDate(selectedCard.expiry_date)"
                variant="outlined"
                readonly
                density="compact"
              />
            </v-col>
            
            <v-col cols="12" v-if="selectedCard.notes">
              <v-textarea
                label="Notes"
                :model-value="selectedCard.notes"
                variant="outlined"
                readonly
                rows="3"
              />
            </v-col>
          </v-row>
        </v-card-text>
        
        <v-card-actions>
          <v-spacer />
          <v-btn @click="showDetailsDialog = false">Close</v-btn>
          <v-btn color="primary" @click="viewTransactions(selectedCard!)">
            <v-icon start>mdi-history</v-icon>
            Transaction History
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Transaction History Dialog -->
    <v-dialog v-model="showTransactionsDialog" max-width="1200px">
      <v-card>
        <v-card-title class="d-flex align-center">
          <v-icon class="mr-2">mdi-history</v-icon>
          Transaction History - {{ selectedCard?.full_name }}
        </v-card-title>
        
        <v-card-text style="max-height: 70vh; overflow-y: auto;">
          <TransactionHistory 
            v-if="selectedCard"
            :card-id="selectedCard.id"
            :member-name="selectedCard.full_name"
          />
        </v-card-text>
        
        <v-card-actions>
          <v-spacer />
          <v-btn @click="showTransactionsDialog = false">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Reissue Card Dialog -->
    <v-dialog v-model="showReissueDialog" max-width="500px">
      <v-card>
        <v-card-title class="d-flex align-center">
          <v-icon class="mr-2" color="success">mdi-credit-card-refresh</v-icon>
          Reissue ID Card
        </v-card-title>
        
        <v-card-text>
          <v-alert
            type="info"
            variant="tonal"
            class="mb-4"
            v-if="selectedCard"
          >
            <v-icon start>mdi-information</v-icon>
            Reactivate the collected card for <strong>{{ selectedCard.full_name }}</strong>
            <br>
            Card Number: <strong>{{ selectedCard.card_number }}</strong>
          </v-alert>
          
          <v-form ref="reissueForm" @submit.prevent="handleReissueSubmit">
            <v-row>
              <v-col cols="12">
                <v-text-field
                  label="New Expiry Date (Optional)"
                  type="date"
                  v-model="reissueForm.expiry_date"
                  variant="outlined"
                  density="compact"
                  :min="new Date().toISOString().split('T')[0]"
                />
              </v-col>
              
              <v-col cols="12">
                <v-textarea
                  label="Notes (Optional)"
                  v-model="reissueForm.notes"
                  variant="outlined"
                  rows="3"
                  placeholder="Reissue notes (optional)"
                />
              </v-col>
            </v-row>
          </v-form>
        </v-card-text>
        
        <v-card-actions>
          <v-spacer />
          <v-btn @click="showReissueDialog = false">Cancel</v-btn>
          <v-btn 
            color="success" 
            @click="handleReissueSubmit"
            :loading="reissueLoading"
          >
            <v-icon start>mdi-credit-card-refresh</v-icon>
            Reissue Card
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Action Confirmation Dialogs -->
    <v-dialog
      v-model="showCollectDialog"
      :max-width="$vuetify.display.smAndDown ? '100%' : '500px'"
      :class="$vuetify.display.smAndDown ? 'mobile-bottom-sheet' : ''"
    >
      <v-card>
        <div v-if="$vuetify.display.smAndDown" class="bottom-sheet-handle"></div>
        <v-card-title>Collect ID Card</v-card-title>
        <v-card-text>
          <CardCollectForm
            v-if="selectedCard"
            :card="selectedCard"
            @card-collected="handleCardCollected"
            @cancel="showCollectDialog = false"
          />
        </v-card-text>
      </v-card>
    </v-dialog>

    <v-dialog
      v-model="showReplaceDialog"
      :max-width="$vuetify.display.smAndDown ? '100%' : '600px'"
      :class="$vuetify.display.smAndDown ? 'mobile-bottom-sheet' : ''"
    >
      <v-card>
        <div v-if="$vuetify.display.smAndDown" class="bottom-sheet-handle"></div>
        <v-card-title>Replace ID Card</v-card-title>
        <v-card-text>
          <CardIssueForm
            v-if="selectedCard"
            :member-data="selectedCard"
            :is-replacement="true"
            @card-issued="handleCardReplaced"
            @cancel="showReplaceDialog = false"
          />
        </v-card-text>
      </v-card>
    </v-dialog>

    <!-- Status Update Dialogs -->
    <v-dialog
      v-model="showLostDialog"
      :max-width="$vuetify.display.smAndDown ? '100%' : '400px'"
      :class="$vuetify.display.smAndDown ? 'mobile-bottom-sheet' : ''"
    >
      <v-card>
        <div v-if="$vuetify.display.smAndDown" class="bottom-sheet-handle"></div>
        <v-card-title>Report Lost Card</v-card-title>
        <v-card-text>
          <v-textarea
            v-model="lostReason"
            label="Reason for reporting as lost"
            variant="outlined"
            rows="3"
            placeholder="How the card was lost"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="showLostDialog = false">Cancel</v-btn>
          <v-btn 
            color="error" 
            @click="confirmStatusUpdate('Lost', lostReason)"
            :loading="idCardsStore.loading"
          >
            Report Lost
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog
      v-model="showDamagedDialog"
      :max-width="$vuetify.display.smAndDown ? '100%' : '400px'"
      :class="$vuetify.display.smAndDown ? 'mobile-bottom-sheet' : ''"
    >
      <v-card>
        <div v-if="$vuetify.display.smAndDown" class="bottom-sheet-handle"></div>
        <v-card-title>Report Damaged Card</v-card-title>
        <v-card-text>
          <v-textarea
            v-model="damagedReason"
            label="Reason for reporting as damaged"
            variant="outlined"
            rows="3"
            placeholder="Describe the damage"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="showDamagedDialog = false">Cancel</v-btn>
          <v-btn 
            color="warning" 
            @click="confirmStatusUpdate('Damaged', damagedReason)"
            :loading="idCardsStore.loading"
          >
            Report Damaged
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useIDCardsStore } from '@/stores/idCards'
import { useMessageStore } from '@/stores/message'
import { useAuthStore } from '@/stores/auth'
import { IDCardService } from '@/services/idCardService'

import { format } from 'date-fns'
import { supabase } from '@/lib/supabase'
import CardIssueForm from '@/components/idCards/CardIssueForm.vue'
import CardCollectForm from '@/components/idCards/CardCollectForm.vue'
import TransactionHistory from '@/components/idCards/TransactionHistory.vue'
import type { IDCard } from '@/types/idCard'

// Stores
const idCardsStore = useIDCardsStore()
const messageStore = useMessageStore()

// Dialog states
const showIssueDialog = ref(false)
const showDetailsDialog = ref(false)
const showTransactionsDialog = ref(false)
const showCollectDialog = ref(false)
const showReplaceDialog = ref(false)
const showReissueDialog = ref(false)
const showLostDialog = ref(false)
const showDamagedDialog = ref(false)

// Export state
const exportingPDF = ref(false)

// Selected card
const selectedCard = ref<IDCard | null>(null)

// Form data
const lostReason = ref('')
const damagedReason = ref('')
const reissueForm = ref({
  expiry_date: '',
  notes: 'Card reissued'
})
const reissueLoading = ref(false)

// Table headers
const headers = [
  { title: 'Card Number', key: 'card_number', sortable: true },
  { title: 'Member Name', key: 'full_name', sortable: true },
  { title: 'P Number', key: 'new_p_no', sortable: true },
  { title: 'Contact', key: 'contact_no', sortable: true },
  { title: 'Status', key: 'status', sortable: true },
  { title: 'Issue Date', key: 'issue_date', sortable: true },
  { title: 'Actions', key: 'actions', sortable: false, width: 120 }
]

// Status options
const statusOptions = [
  { label: 'All Status', value: '' },
  { label: 'Issued', value: 'Issued' },
  { label: 'Active', value: 'Active' },
  { label: 'Collected', value: 'Collected' },
  { label: 'Lost', value: 'Lost' },
  { label: 'Damaged', value: 'Damaged' },
  { label: 'Expired', value: 'Expired' },
  { label: 'Replaced', value: 'Replaced' }
]

// Methods
const formatDate = (date: string) => {
  return format(new Date(date), 'dd/MM/yyyy')
}

const getStatusColor = (status: string) => {
  const colors = {
    'Issued': 'warning',
    'Active': 'success',
    'Collected': 'info',
    'Lost': 'error',
    'Damaged': 'warning',
    'Expired': 'error',
    'Replaced': 'grey'
  }
  return colors[status as keyof typeof colors] || 'grey'
}

const getStatusIcon = (status: string) => {
  const icons = {
    'Issued': 'mdi-clock',
    'Active': 'mdi-check-circle',
    'Collected': 'mdi-archive',
    'Lost': 'mdi-alert-circle',
    'Damaged': 'mdi-hammer-wrench',
    'Expired': 'mdi-timer-off',
    'Replaced': 'mdi-swap-horizontal'
  }
  return icons[status as keyof typeof icons] || 'mdi-help-circle'
}

const handleSearch = (query: string) => {
  idCardsStore.searchCards(query)
}

const handleStatusFilter = (status: string) => {
  idCardsStore.filterByStatus(status)
}

const handleItemsPerPageChange = (items: number) => {
  idCardsStore.setItemsPerPage(items)
}

const handleTableUpdate = (options: any) => {
  if (options.page !== idCardsStore.currentPage) {
    idCardsStore.changePage(options.page)
  }
  if (options.itemsPerPage !== idCardsStore.itemsPerPage) {
    idCardsStore.setItemsPerPage(options.itemsPerPage)
  }
}

const handlePageChange = (page: number) => {
  idCardsStore.changePage(page)
}

const refreshData = async () => {
  await idCardsStore.fetchCards()
  await idCardsStore.fetchStats()
}

const viewCard = (card: IDCard) => {
  selectedCard.value = card
  showDetailsDialog.value = true
}

const viewTransactions = (card: IDCard) => {
  selectedCard.value = card
  showTransactionsDialog.value = true
}

const replaceCard = (card: IDCard) => {
  selectedCard.value = card
  showReplaceDialog.value = true
}

const collectCard = (card: IDCard) => {
  selectedCard.value = card
  showCollectDialog.value = true
}

const reissueCard = (card: IDCard) => {
  selectedCard.value = card
  showReissueDialog.value = true
}

const reportLost = (card: IDCard) => {
  selectedCard.value = card
  lostReason.value = ''
  showLostDialog.value = true
}

const reportDamaged = (card: IDCard) => {
  selectedCard.value = card
  damagedReason.value = ''
  showDamagedDialog.value = true
}

const handleCardIssued = async (result: any) => {
  if (result.success) {
    showIssueDialog.value = false
    messageStore.showMessage('ID card issued successfully', 'success')
    await refreshData()
  } else {
    messageStore.showMessage(result.error || 'Failed to issue card', 'error')
  }
}

const handleCardCollected = async (result: any) => {
  if (result.success) {
    showCollectDialog.value = false
    messageStore.showMessage('ID card collected successfully', 'success')
    await refreshData()
  } else {
    messageStore.showMessage(result.error || 'Failed to collect card', 'error')
  }
}

const handleCardReplaced = async (result: any) => {
  if (result.success) {
    showReplaceDialog.value = false
    messageStore.showMessage('ID card replaced successfully', 'success')
    await refreshData()
  } else {
    messageStore.showMessage(result.error || 'Failed to replace card', 'error')
  }
}

const handleTriggerCollection = async (card: any) => {
  // Close the issue dialog
  showIssueDialog.value = false
  
  // Set the selected card
  selectedCard.value = card
  
  // Open the collect dialog
  showCollectDialog.value = true
  
  // Show message to user
  messageStore.showMessage('Card detected as already issued. Switching to collection mode.', 'info')
}

const handleCardReissued = async (result: any) => {
  if (result.success) {
    showReissueDialog.value = false
    messageStore.showMessage('ID card reissued successfully', 'success')
    await refreshData()
  } else {
    messageStore.showMessage('Failed to reissue ID card', 'error')
  }
}

const handleReissueSubmit = async () => {
  if (!selectedCard.value) return
  
  reissueLoading.value = true
  
  try {
    // Get current user from auth store
    const authStore = useAuthStore()
    const currentUserId = authStore.user?.id
    
    // Use the reissueCard method from the service
    const { data, error } = await IDCardService.reissueCard(selectedCard.value.id, {
      new_expiry_date: reissueForm.value.expiry_date || undefined,
      notes: reissueForm.value.notes || 'Card reissued',
      issued_by: currentUserId || undefined
    })
    
    if (error) {
      messageStore.showMessage(`Failed to reissue card: ${error.message}`, 'error')
    } else {
      messageStore.showMessage('Card reissued successfully', 'success')
      showReissueDialog.value = false
      await refreshData()
    }
  } catch (err) {
    messageStore.showMessage('An error occurred while reissuing the card', 'error')
  } finally {
    reissueLoading.value = false
  }
}

const confirmStatusUpdate = async (status: string, reason: string) => {
  if (!selectedCard.value) return
  
  const result = await idCardsStore.updateCardStatus(selectedCard.value.id, {
    status: status as any,
    collection_reason: reason
  })
  
  if (result.success) {
    if (status === 'Lost') {
      showLostDialog.value = false
      messageStore.showMessage('Card reported as lost', 'warning')
    } else if (status === 'Damaged') {
      showDamagedDialog.value = false
      messageStore.showMessage('Card reported as damaged', 'warning')
    }
    await refreshData()
  } else {
    messageStore.showMessage(result.error || 'Failed to update card status', 'error')
  }
}

// PDF Export function
const exportToPDF = async () => {
  try {
    exportingPDF.value = true
    
    // Get current cards data
    const cards = idCardsStore.cards
    
    if (cards.length === 0) {
      messageStore.showMessage('No data to export', 'warning')
      return
    }
    
    // Load PDF libraries at action time (keeps them out of the route chunk)
    const { default: jsPDF } = await import('jspdf')
    const { default: autoTable } = await import('jspdf-autotable')

    // Initialize PDF document
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    })
    
    // Add title
    doc.setFontSize(16)
    doc.setFont('helvetica', 'bold')
    doc.text('Unit 1853 Sevadal ID Cards Report', 148, 20, { align: 'center' })
    
    // Add generation date
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.text(`Generated on: ${format(new Date(), 'dd MMM yyyy, HH:mm')}`, 148, 30, { align: 'center' })
    
    
    // Get only the latest status for each member
    const latestCardsByMember: Record<string, IDCard> = {}
    cards.forEach(card => {
      const memberId = card.member_id
      if (!latestCardsByMember[memberId] || 
          new Date(card.created_at) > new Date(latestCardsByMember[memberId].created_at)) {
        latestCardsByMember[memberId] = card
      }
    })
    
    const latestCards = Object.values(latestCardsByMember)
    
    // Prepare table data - separate by gender (gender is now included in card data)
    const maleCards = latestCards.filter((card: IDCard) => card.gender?.toLowerCase() === 'male')
    const femaleCards = latestCards.filter((card: IDCard) => card.gender?.toLowerCase() === 'female')
    const unknownGenderCards = latestCards.filter((card: IDCard) => !card.gender || card.gender?.toLowerCase() === 'unknown')
    
    
    // If no gender data, use all cards
    const allCardsForTable = maleCards.length > 0 || femaleCards.length > 0 
      ? [...maleCards, ...femaleCards] 
      : latestCards
    
    // Prepare male table data with serial numbers
    const maleTableData = maleCards.map((card: IDCard, index) => [
      index + 1, // Serial Number
      card.new_p_no || 'N/A', // P Number
      card.full_name || 'N/A', // Member Name
      card.contact_no || 'N/A', // Contact No.
      card.status || 'N/A', // Status
      formatDate(card.issue_date) || 'N/A', // Date
      card.collected_by || card.full_name || 'N/A', // Received By / Handover By (member name)
      '' // Remark - always empty
    ])
    
    // Prepare female table data with serial numbers
    const femaleTableData = femaleCards.map((card: IDCard, index) => [
      index + 1, // Serial Number
      card.new_p_no || 'N/A', // P Number
      card.full_name || 'N/A', // Member Name
      card.contact_no || 'N/A', // Contact No.
      card.status || 'N/A', // Status
      formatDate(card.issue_date) || 'N/A', // Date
      card.collected_by || card.full_name || 'N/A', // Received By / Handover By (member name)
      '' // Remark - always empty
    ])
    
    // Always create two separate tables for male and female
    // Add male table
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text('Male ID Cards Details', 20, 50)
    
    autoTable(doc, {
      head: [
        ['Sr No', 'P Number', 'Member Name', 'Contact No.', 'Status', 'Date', 'Received By / Handover By', 'Remark']
      ],
      body: maleTableData,
      startY: 60,
      theme: 'grid',
      styles: {
        fontSize: 9,
        cellPadding: 3,
        font: 'helvetica'
      },
      headStyles: {
        fillColor: [66, 66, 66],
        textColor: 255,
        fontStyle: 'bold'
      },
      alternateRowStyles: {
        fillColor: [245, 245, 245]
      },
      columnStyles: {
        0: { cellWidth: 15 }, // Sr No - fixed width
        1: { cellWidth: 'auto' }, // P Number - auto width
        2: { cellWidth: 'auto' }, // Member Name - auto width
        3: { cellWidth: 'auto' }, // Contact No. - auto width
        4: { cellWidth: 'auto' }, // Status - auto width
        5: { cellWidth: 'auto' }, // Date - auto width
        6: { cellWidth: 'auto' }, // Received By / Handover By - auto width
        7: { cellWidth: 60 }  // Remark - increased width for manual entry
      }
    })
    
    // Add female table
    const maleTableY = (doc as any).lastAutoTable?.finalY || 100
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text('Female ID Cards Details', 20, maleTableY + 20)
    
    autoTable(doc, {
      head: [
        ['Sr No', 'P Number', 'Member Name', 'Contact No.', 'Status', 'Date', 'Received By / Handover By', 'Remark']
      ],
      body: femaleTableData,
      startY: maleTableY + 30,
      theme: 'grid',
      styles: {
        fontSize: 9,
        cellPadding: 3,
        font: 'helvetica'
      },
      headStyles: {
        fillColor: [180, 66, 66], // Different color for female table
        textColor: 255,
        fontStyle: 'bold'
      },
      alternateRowStyles: {
        fillColor: [245, 235, 235] // Light red tint for female table
      },
      columnStyles: {
        0: { cellWidth: 15 }, // Sr No - fixed width
        1: { cellWidth: 'auto' }, // P Number - auto width
        2: { cellWidth: 'auto' }, // Member Name - auto width
        3: { cellWidth: 'auto' }, // Contact No. - auto width
        4: { cellWidth: 'auto' }, // Status - auto width
        5: { cellWidth: 'auto' }, // Date - auto width
        6: { cellWidth: 'auto' }, // Received By / Handover By - auto width
        7: { cellWidth: 60 }  // Remark - increased width for manual entry
      }
    })
    
    // Add footer
    const pageHeight = doc.internal.pageSize.height
    const footerY = pageHeight - 20
    doc.setFontSize(8)
    doc.setFont('helvetica', 'italic')
    doc.text('Generated by Sevadal Member Management System', 148, footerY, { align: 'center' })
    
    // Save PDF
    const filename = `Unit_1853_Sevadal_ID_Cards_Report_${format(new Date(), 'yyyy-MM-dd_HH-mm-ss')}.pdf`
    doc.save(filename)
    
    messageStore.showMessage('PDF exported successfully', 'success')
  } catch (error) {
    console.error('Error exporting PDF:', error)
    messageStore.showMessage('Failed to export PDF', 'error')
  } finally {
    exportingPDF.value = false
  }
}

// Initialize
onMounted(async () => {
  await Promise.all([
    idCardsStore.fetchCards(),
    idCardsStore.fetchStats()
  ])
})
</script>

<style scoped>
.id-card-operations {
  min-height: 100dvh;
  background-color: var(--color-background);
}

.text-primary {
  color: rgb(var(--v-theme-primary));
}

.text-success {
  color: rgb(var(--v-theme-success));
}

.text-warning {
  color: rgb(var(--v-theme-warning));
}

.text-error {
  color: rgb(var(--v-theme-error));
}

.v-data-table {
  border-radius: 8px;
}

.v-chip {
  font-weight: 500;
}

.gap-1 {
  gap: 4px;
}

.action-btn {
  min-width: 40px !important;
  height: 40px !important;
  border-width: 2px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
}

.action-btn .v-icon {
  font-size: 20px !important;
  opacity: 1 !important;
}

@media (hover: hover) and (pointer: fine) {
  .action-btn:hover {
    transform: scale(1.05);
    transition: transform 0.2s ease-in-out;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  }
}

.action-btn:active {
  transform: scale(0.97);
  transition: transform 100ms ease-out;
}
</style>
