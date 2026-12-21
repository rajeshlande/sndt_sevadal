<template>
  <v-form @input="isDirty = true" @change="isDirty = true" ref="form" v-model="isValid" @submit.prevent="onSubmit" validate-on="blur lazy">
      <v-alert v-if="formErrorSummary" type="error" role="alert" class="mb-4">{{ formErrorSummary }}</v-alert>
    <v-card>
      <v-card-title>{{ isEdit ? 'Edit Event' : 'Create Event' }}</v-card-title>
      <v-card-text>
        <v-row>
          <v-col cols="12">
            <v-text-field
              v-model="formData.event_name"
              label="Event Name"
              :rules="[v => !!v || 'Event name is required']"
              required
              variant="outlined"
            />
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              v-model="formData.event_date"
              label="Event Date"
              type="date"
              :rules="[v => !!v || 'Event date is required']"
              required
              variant="outlined"
            />
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              v-model="formData.location"
              label="Location"
              variant="outlined"
            />
          </v-col>
          <v-col cols="12">
            <v-textarea
              v-model="formData.remarks"
              label="Remarks"
              variant="outlined"
              rows="3"
              auto-grow
              counter
              maxlength="500"
              hint="Add any additional notes or information about the event"
              persistent-hint
            />
          </v-col>
        </v-row>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn
          color="error"
          variant="text"
          @click="$emit('cancel')"
        >
          Cancel
        </v-btn>
        <v-btn
          color="primary"
          type="submit"
          :loading="loading"
          :disabled="!isValid"
        >
          {{ isEdit ? 'Update' : 'Create' }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-form>
</template>

<script setup lang="ts">
import { useUnsavedGuard } from '@/composables/useUnsavedGuard'
import { ref, reactive, computed } from 'vue'
import type { Event, CreateEvent } from '@/types/event'

const props = defineProps<{
  event?: Event
  loading?: boolean
}>()

const emit = defineEmits<{
  (e: 'submit', data: CreateEvent): void
  (e: 'cancel'): void
}>()

const form = ref()
const isValid = ref(false)

const formData = reactive<CreateEvent>({
  event_name: props.event?.event_name || '',
  event_date: props.event?.event_date ? new Date(props.event.event_date).toISOString().split('T')[0] : '',
  location: props.event?.location || '',
  remarks: props.event?.remarks || ''
})
const isDirty = ref(false)
const formErrorSummary = ref('')
useUnsavedGuard(isDirty)

const isEdit = computed(() => !!props.event)

const onSubmit = async () => {
  const { valid, errors } = await form.value!.validate()
  if (!valid) {
    formErrorSummary.value = (errors ?? []).flatMap((e: { errorMessages?: string[] }) => e.errorMessages ?? []).join(' ')
    const firstId = (errors ?? [])[0]?.id
    if (firstId) document.getElementById(firstId)?.focus()
    return
  }
  formErrorSummary.value = ''
  
  emit('submit', { ...formData })
}
</script> 