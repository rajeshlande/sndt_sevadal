<template>
  <v-dialog
    v-model="dialog"
    :max-width="smAndDown ? '100%' : '600px'"
    :class="{ 'mobile-bottom-sheet': smAndDown }"
    :transition="smAndDown ? 'dialog-bottom-transition' : 'dialog-transition'"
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
      <div v-if="smAndDown" class="bottom-sheet-handle"></div>
      <v-card-title class="text-h5">
        {{ isEditing ? 'Edit Event' : 'Create New Event' }}
      </v-card-title>

      <v-card-text>
        <v-form validate-on="blur lazy" @input="isDirty = true" @change="isDirty = true"
          ref="form"
          v-model="isValid"
          @submit.prevent="handleSubmit"
        >
      <v-alert v-if="formErrorSummary" type="error" role="alert" class="mb-4">{{ formErrorSummary }}</v-alert>
          <v-text-field
            v-model="formData.event_name"
            label="Event Name"
            :rules="[v => !!v || 'Event name is required']"
            required
            inputmode="text"
            enterkeyhint="next"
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
            inputmode="text"
            enterkeyhint="next"
          />

          <v-select
            v-model="formData.category"
            label="Category"
            :items="[
              { title: 'Satsang', value: 'Satsang' },
              { title: 'Morning Satsang', value: 'Morning Satsang' },
              { title: 'Sevadal Training Camp', value: 'Sevadal Training Camp' },
              { title: 'Samagam', value: 'Samagam' },
              { title: 'Blood Donation Camp', value: 'Blood Donation Camp' },
              { title: 'Swatchata Abhiyan', value: 'Swatchata Abhiyan' },
              { title: 'Nari Satsang', value: 'Nari Satsang' },
              { title: 'Annual Satsang Program', value: 'Annual Satsang Program' },
              { title: 'Other', value: 'other' }
            ]"
            item-title="title"
            item-value="value"
            required
          />

          <v-select
            v-model="formData.participation_gender"
            label="Sevadal Participation"
            :items="[
              { title: 'Both', value: 'both' },
              { title: 'Male', value: 'male' },
              { title: 'Female', value: 'female' }
            ]"
            item-title="title"
            item-value="value"
            :rules="[v => !!v || 'Participation is required']"
            required
          />

          <v-textarea
            v-model="formData.remarks"
            label="Remarks"
            rows="3"
          />

          <!-- Additional fields for edit mode -->
          <template v-if="isEditing">
            <v-divider class="my-4"></v-divider>
            <div class="text-subtitle-1 mb-2">Additional Information</div>
            
            <v-text-field
              v-model="formData.created_by"
              label="Created By"
              readonly
              variant="outlined"
            />

            <v-text-field
              v-model="formData.created_at"
              label="Created At"
              readonly
              variant="outlined"
            />

            <v-text-field
              v-model="formData.updated_at"
              label="Last Updated"
              readonly
              variant="outlined"
            />
          </template>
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
import { useUnsavedGuard } from '@/composables/useUnsavedGuard'
import { ref, watch, reactive, computed } from 'vue'
import { useDisplay } from 'vuetify'
import { useEventsStore } from '@/stores/events'
import { formatDateForInput } from '@/utils/dateUtils'
import type { EventWithMetadata } from '@/types/event'

const { smAndDown } = useDisplay()

const props = defineProps<{
  isEditing?: boolean
  eventData?: EventWithMetadata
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
  remarks: props.eventData?.remarks || '',
  category: props.eventData?.category || 'other',
  participation_gender: (props.eventData as any)?.participation_gender || 'both',
  created_by: props.eventData?.created_by || '',
  created_at: props.eventData?.created_at || '',
  updated_at: props.eventData?.updated_at || ''
})
const isDirty = ref(false)
const formErrorSummary = ref('')
useUnsavedGuard(isDirty)
watch(loading, v => { if (!v) isDirty.value = false })

const isEditing = computed(() => !!props.eventData)

const handleSubmit = async () => {
  const { valid, errors } = await form.value!.validate()
  if (!valid) {
    formErrorSummary.value = (errors ?? []).flatMap((e: { errorMessages?: string[] }) => e.errorMessages ?? []).join(' ')
    const firstId = (errors ?? [])[0]?.id
    if (firstId) document.getElementById(firstId)?.focus()
    return
  }
  formErrorSummary.value = ''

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