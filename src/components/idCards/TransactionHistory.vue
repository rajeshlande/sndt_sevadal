<template>
  <div>
    <!-- Loading State -->
    <v-alert
      v-if="loading"
      type="info"
      variant="tonal"
      class="mb-4"
    >
      <div class="d-flex align-center">
        <v-progress-circular
          indeterminate
          size="20"
          class="mr-2"
        />
        Loading transaction history...
      </div>
    </v-alert>

    <!-- Empty State -->
    <v-alert
      v-else-if="!loading && transactions.length === 0"
      type="info"
      variant="tonal"
      class="mb-4"
    >
      <div class="d-flex align-center">
        <v-icon class="mr-2">mdi-information</v-icon>
        No transactions found for this card.
      </div>
    </v-alert>

    <!-- Transaction Summary -->
    <v-row class="mb-4" v-if="!loading && transactions.length > 0">
      <v-col cols="12" sm="6" md="3">
        <v-card variant="tonal" color="success" elevation="2">
          <v-card-text class="text-center">
            <div class="text-h6 text-success font-weight-bold">{{ getTransactionCount('Issued') }}</div>
            <div class="text-caption">Issued</div>
          </v-card-text>
        </v-card>
      </v-col>
      
      <v-col cols="12" sm="6" md="3">
        <v-card variant="tonal" color="info" elevation="2">
          <v-card-text class="text-center">
            <div class="text-h6 text-info font-weight-bold">{{ getTransactionCount('Collected') }}</div>
            <div class="text-caption">Collected</div>
          </v-card-text>
        </v-card>
      </v-col>
      
      <v-col cols="12" sm="6" md="3">
        <v-card variant="tonal" color="warning" elevation="2">
          <v-card-text class="text-center">
            <div class="text-h6 text-warning font-weight-bold">{{ getTransactionCount('Replaced') }}</div>
            <div class="text-caption">Replaced</div>
          </v-card-text>
        </v-card>
      </v-col>
      
      <v-col cols="12" sm="6" md="3">
        <v-card variant="tonal" color="error" elevation="2">
          <v-card-text class="text-center">
            <div class="text-h6 text-error font-weight-bold">{{ getTransactionCount('Lost') + getTransactionCount('Damaged') }}</div>
            <div class="text-caption">Lost/Damaged</div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Transactions List -->
    <v-card elevation="2" v-if="!loading && transactions.length > 0">
      <v-card-title class="d-flex align-center bg-grey-lighten-4">
        <v-icon class="mr-2">mdi-list-box</v-icon>
        All Transactions
        <v-spacer />
        <v-chip size="small" color="primary" variant="elevated">
          {{ transactions.length }} total
        </v-chip>
      </v-card-title>
      
      <v-data-table
        :headers="headers"
        :items="transactions"
        :loading="loading"
        class="elevation-0"
        :sort-by="[{ key: 'created_at', order: 'desc' }]"
        :items-per-page="10"
        :items-per-page-options="[5, 10, 25, 50]"
        density="comfortable"
        no-data-text="No transactions available"
      >
        <!-- Transaction Type -->
        <template v-slot:item.transaction_type="{ item }">
          <v-chip
            :color="getTransactionTypeColor(item.transaction_type)"
            variant="flat"
            size="small"
          >
            <v-icon start size="small">{{ getTransactionTypeIcon(item.transaction_type) }}</v-icon>
            {{ item.transaction_type }}
          </v-chip>
        </template>

        <!-- Transaction Date -->
        <template v-slot:item.transaction_date="{ item }">
          {{ formatDate(item.transaction_date) }}
        </template>

        <!-- Performed By -->
        <template v-slot:item.performed_by="{ item }">
          <div class="d-flex align-center">
            <v-icon class="mr-2" size="small">mdi-account</v-icon>
            {{ item.full_name }}
          </div>
        </template>

        <!-- Notes -->
        <template v-slot:item.notes="{ item }">
          <div class="text-truncate" style="max-width: 200px;">
            {{ item.notes || 'No notes' }}
          </div>
        </template>

        <!-- Status Change -->
        <template v-slot:item.status_change="{ item }">
          <div v-if="item.old_status && item.new_status">
            <v-chip
              :color="getStatusColor(item.old_status)"
              variant="outlined"
              size="x-small"
              class="mr-1"
            >
              {{ item.old_status }}
            </v-chip>
            <v-icon class="mx-1" size="small">mdi-arrow-right</v-icon>
            <v-chip
              :color="getStatusColor(item.new_status)"
              variant="flat"
              size="x-small"
            >
              {{ item.new_status }}
            </v-chip>
          </div>
          <div v-else>
            <v-chip
              :color="getStatusColor(item.new_status || '')"
              variant="flat"
              size="small"
            >
              {{ item.new_status }}
            </v-chip>
          </div>
        </template>

        <!-- Created At -->
        <template v-slot:item.created_at="{ item }">
          {{ formatDateTime(item.created_at || '') }}
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { useIDCardsStore } from '@/stores/idCards'
import { format } from 'date-fns'
import type { IDCardTransaction } from '@/types/idCard'

interface Props {
  cardId: string
  memberName: string
}

const props = defineProps<Props>()

// Store
const idCardsStore = useIDCardsStore()

// Local state
const transactions = ref<IDCardTransaction[]>([])
const loading = ref(false)

// Table headers
const headers = [
  { title: 'Transaction Type', key: 'transaction_type', sortable: true },
  { title: 'Transaction Date', key: 'transaction_date', sortable: true },
  { title: 'Performed By', key: 'performed_by', sortable: true },
  { title: 'Notes', key: 'notes', sortable: false },
  { title: 'Status Change', key: 'status_change', sortable: true },
  { title: 'Created At', key: 'created_at', sortable: true }
]

// Computed
const getTransactionCount = computed(() => (type: string) => {
  return transactions.value.filter(t => t.transaction_type === type).length
})

// Methods
const formatDate = (date: string) => {
  return format(new Date(date), 'dd/MM/yyyy')
}

const formatDateTime = (dateTime: string) => {
  return format(new Date(dateTime), 'dd/MM/yyyy HH:mm')
}

const getTransactionTypeColor = (type: string) => {
  const colors = {
    'Issued': 'success',
    'Collected': 'info',
    'Lost': 'error',
    'Damaged': 'warning',
    'Replaced': 'grey',
    'Renewed': 'primary'
  }
  return colors[type as keyof typeof colors] || 'grey'
}

const getTransactionTypeIcon = (type: string) => {
  const icons = {
    'Issued': 'mdi-credit-card-plus',
    'Collected': 'mdi-credit-card-off',
    'Lost': 'mdi-credit-card-remove',
    'Damaged': 'mdi-credit-card-alert',
    'Replaced': 'mdi-credit-card-refresh',
    'Renewed': 'mdi-credit-card-refresh'
  }
  return icons[type as keyof typeof icons] || 'mdi-help-circle'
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

// Load transactions function
const loadTransactions = async () => {
  if (!props.cardId) {
    return
  }
  
  loading.value = true
  try {
    const data = await idCardsStore.fetchTransactions(props.cardId)
    transactions.value = (data as any) || []
  } catch (error) {
    console.error('Error loading transactions:', error)
    transactions.value = []
  } finally {
    loading.value = false
  }
}

// Load transactions
onMounted(async () => {
  await loadTransactions()
})

// Watch for cardId changes
watch(() => props.cardId, async (newCardId) => {
  if (newCardId) {
    await loadTransactions()
  }
}, { immediate: true })
</script>

<style scoped>
.text-truncate {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.v-data-table {
  border-radius: 8px;
}

.v-chip {
  font-weight: 500;
}
</style>
