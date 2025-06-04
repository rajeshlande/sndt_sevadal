<template>
  <v-dialog
    v-model="dialog"
    max-width="600px"
    persistent
  >
    <template v-slot:activator="{ props }">
      <v-btn
        color="primary"
        v-bind="props"
        prepend-icon="mdi-plus"
      >
        New Event
      </v-btn>
    </template>

    <v-card>
      <v-card-title class="text-h5">
        {{ isEditing ? 'Edit Event' : 'Create New Event' }}
      </v-card-title>

      <v-card-text>
        <v-form
          ref="form"
          v-model="isValid"
          @submit.prevent="handleSubmit"
        >
          <v-text-field
            v-model="formData.event_name"
            label="Event Name"
            :rules="[v => !!v || 'Event name is required']"
            required
          />

          <v-text-field
            v-model="formData.event_date"
            label="Event Date"
            type="date"
            :rules="[v => !!v || 'Event date is required']"
            required
          />

          <v-text-field
            v-model="formData.location"
            label="Location"
          />

          <v-textarea
            v-model="formData.remarks"
            label="Remarks"
            rows="3"
          />
        </v-form>
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn
          color="error"
          variant="text"
          @click="closeDialog"
        >
          Cancel
        </v-btn>
        <v-btn
          color="primary"
          :loading="loading"
          :disabled="!isValid"
          @click="handleSubmit"
        >
          {{ isEditing ? 'Update' : 'Create' }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useEventsStore } from '@/stores/events'
import { formatDateForInput } from '@/utils/dateUtils'

const props = defineProps<{
  isEditing?: boolean
  eventData?: any
}>()

const emit = defineEmits<{
  (e: 'success'): void
  (e: 'error', error: string): void
}>()

const dialog = ref(false)
const isValid = ref(false)
const loading = ref(false)
const form = ref()

const eventsStore = useEventsStore()

const formData = reactive({
  event_name: props.eventData?.event_name || '',
  event_date: props.eventData?.event_date ? formatDateForInput(props.eventData.event_date) : '',
  location: props.eventData?.location || '',
  remarks: props.eventData?.remarks || ''
})

const handleSubmit = async () => {
  if (!form.value?.validate()) return

  try {
    loading.value = true
    const eventData = {
      ...formData
    }

    if (props.isEditing && props.eventData) {
      await eventsStore.updateEvent(props.eventData.event_id, eventData)
    } else {
      await eventsStore.createEvent(eventData)
    }

    emit('success')
    closeDialog()
  } catch (error) {
    emit('error', error instanceof Error ? error.message : 'An error occurred')
  } finally {
    loading.value = false
  }
}

const closeDialog = () => {
  dialog.value = false
  form.value?.reset()
}
</script> 